#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { readLegacyTableBuffers } from './legacy-mysql.js';
import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  collectSceneLods,
  computeGeometryBounds,
  mergeGeometryBounds,
  parseNif,
  transformPoint,
} from '../src/nif-format.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  describeEnvironmentShapeCollision,
} from '../src/environment-mesh.js';
import { WORLDS } from '../src/worlds.js';
import {
  PORTAL_ASSET_MODEL_IDS,
  getPortalAssetManifest,
  getPortalAssetModel,
  portalAssetSummary,
} from '../src/portal-assets.js';
import {
  resolvePortalModelId,
  resolvePortalRenderData,
} from '../public/world-renderer.js';
import {
  SCENE_COLLISION_AUTHORITY,
  SCENE_COLLISION_CANDIDATE_INDEX_POLICY,
} from '../src/scene-collision.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

export const ROUND = Object.freeze({
  date: '2026-12-19',
  round: 107,
  evidenceId: 'E145',
  issue: 114,
  routeKey: 'RR-06+RR-07+RR-16',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-16']),
  title: 'E145 Portal 36 门模型可见、动画、碰撞与 Event 运行态证据闭环',
  status: 'static-runtime-evidence-closure-complete-live-open',
  timestamp: '2026-12-19T00:00:00.000Z',
});

export const EVIDENCE_SCHEMA =
  'gayax-e145-portal-runtime-evidence-closure-evidence-v1';
export const CONTRACT_SCHEMA =
  'gayax-e145-portal-runtime-evidence-closure-contract-v1';
export const MANIFEST_SCHEMA =
  'gayax-e145-portal-runtime-evidence-closure-manifest-v1';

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
  'gayax-web/output/reverse-e145-portal-runtime-evidence-closure';
export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e145-portal-runtime-evidence-closure',
);
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e145-portal-runtime-evidence-closure.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/e145-portal-runtime-evidence-closure.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-107-RR-06-RR-07-RR-16-E145-Portal运行态可见动画碰撞与Event触发证据闭环.md';
export const STATIC_ONLY_PHRASE = '仅静态闭环，不是 live 1:1';

const ZONED_EXTRACTION_PATH = process.env.GAYAX_E145_ZONED
  || process.env.GAYAX_E141_ZONED
  || process.env.GAYAX_E138_ZONED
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

export const PORTAL_NIF_SPECS = Object.freeze([
  Object.freeze({
    id: 'es_portal',
    fileName: 'es_portal.nif',
    role: 'portal-model-es-portal',
    bytes: 40_269,
    sha256:
      '32ed1cf7827a486f59218b07852802a37b51b2df6dcf618dd2a235c6d410c65b',
  }),
  Object.freeze({
    id: 'ge_portal',
    fileName: 'ge_portal.nif',
    role: 'portal-model-ge-portal',
    bytes: 44_966,
    sha256:
      '4da70fa3443fe5818e191b32a3dbc526f318ccf49ec202db4792282fdcf6ae61',
  }),
  Object.freeze({
    id: 'portal_1',
    fileName: 'portal_1.nif',
    role: 'portal-model-portal-1-animated-archived',
    bytes: 582_544,
    sha256:
      '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
  }),
  Object.freeze({
    id: 'el_portal',
    fileName: 'el_portal.nif',
    role: 'portal-model-el-portal-animated-archived',
    bytes: 139_726,
    sha256:
      'bb4224e30388243a9d031444a8d5e130779012dfd17fc0c3e5e1204780971243',
  }),
  Object.freeze({
    id: 'ge_fire02',
    fileName: 'ge_fire02.nif',
    role: 'portal-model-ge-fire02-animated-archived',
    bytes: 66_848,
    sha256:
      '42738c25d9a24eea8fdb6008ede0eea8512a93d612421dae6730eaf618fe020d',
  }),
]);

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
    key: 'zoningPointFrm',
    role: 'zoningpoint-mysql-frm',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoningPoint.frm',
    ),
    pin: {
      bytes: 9_112,
      sha256:
        '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
    },
  },
  {
    key: 'zoningPointMyd',
    role: 'zoningpoint-mysql-myd',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoningPoint.MYD',
    ),
    pin: {
      bytes: 6_930,
      sha256:
        'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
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
    key: 'spawnGroupFrm',
    role: 'spawngroup-mysql-frm',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.frm',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'SpawnGroup.frm',
    ),
    pin: {
      bytes: 9_184,
      sha256:
        '105a5835b950b7918be8c88208f86450bc3e23d046c3f6d77032d4efb34178de',
    },
  },
  {
    key: 'spawnGroupMyd',
    role: 'spawngroup-mysql-myd',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.MYD',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'SpawnGroup.MYD',
    ),
    pin: {
      bytes: 1_475_174,
      sha256:
        'd2f5380256936696e06230e32092728e446af177709b658d51000e2457b27a24',
    },
  },
  {
    key: 'contentJson',
    role: 'imported-content-spawngroup-events',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    pin: {
      bytes: 31_018_491,
      sha256:
        'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
    },
  },
  {
    key: 'objectsJson',
    role: 'imported-objects-spawngroup-events',
    logicalPath: 'gayax-web/imports/gayax-objects.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-objects.json'),
    pin: {
      bytes: 15_076_639,
      sha256:
        '1824ec66563bd57c6f783f5472a30922107ba42a85ec934b141d2b03be9369ca',
    },
  },
  {
    key: 'eventContractE94',
    role: 'pinned-historical-event-table-contract',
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
    key: 'noconvertArchive',
    role: 'portal-noconvert-table-archive-copy',
    logicalPath: 'gayax-web/imports/gayax-portal-assets/source/noconvert.txt',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-portal-assets',
      'source',
      'noconvert.txt',
    ),
    pin: {
      bytes: 105,
      sha256:
        '8dc9998bcdccba93111472dcd877c2d54d3fd742f349844870d4aed8520f9010',
    },
  },
  {
    key: 'noconvertTobjects',
    role: 'portal-noconvert-table-tobjects-copy',
    logicalPath:
      'gayax-web/imports/gayax-tobjects/text/noconvert/noconvert.txt',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-tobjects',
      'text',
      'noconvert',
      'noconvert.txt',
    ),
    pin: {
      bytes: 105,
      sha256:
        '8dc9998bcdccba93111472dcd877c2d54d3fd742f349844870d4aed8520f9010',
    },
  },
  {
    key: 'portalAssets',
    role: 'portal-assets-import-metadata',
    logicalPath: 'gayax-web/imports/gayax-portal-assets.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-portal-assets.json'),
    pin: {
      bytes: 43_625,
      sha256:
        '982b6b307203117c282a343eae28415a142c453b57caac4955d51fc57b2922e6',
    },
  },
  {
    key: 'portalAssetsManifest',
    role: 'portal-assets-import-manifest',
    logicalPath: 'gayax-web/imports/gayax-portal-assets.manifest.json',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-portal-assets.manifest.json',
    ),
    pin: {
      bytes: 12_847,
      sha256:
        '5684f6f1c529f63785baabbd520c033d2a339464748eb70a60791f421e1dd107',
    },
  },
  ...PORTAL_NIF_SPECS.map((spec) => ({
    key: `nif:${spec.id}`,
    role: spec.role,
    logicalPath:
      `gayax-web/imports/gayax-portal-assets/source/nif/${spec.fileName}`,
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-portal-assets',
      'source',
      'nif',
      spec.fileName,
    ),
    pin: {
      bytes: spec.bytes,
      sha256: spec.sha256,
    },
  })),
]);

const WORKSPACE_INPUT_SPECS = Object.freeze([
  {
    key: 'worlds',
    role: 'current-web-36-portal-gate-projection',
    logicalPath: 'gayax-web/src/worlds.js',
    filePath: path.join(projectRoot, 'src', 'worlds.js'),
  },
  {
    key: 'worldRenderer',
    role: 'current-web-portal-render-preload-draw-filters',
    logicalPath: 'gayax-web/public/world-renderer.js',
    filePath: path.join(projectRoot, 'public', 'world-renderer.js'),
  },
  {
    key: 'portalAssets',
    role: 'current-web-portal-asset-allowlist',
    logicalPath: 'gayax-web/src/portal-assets.js',
    filePath: path.join(projectRoot, 'src', 'portal-assets.js'),
  },
  {
    key: 'server',
    role: 'current-web-portal-routes',
    logicalPath: 'gayax-web/src/server.js',
    filePath: path.join(projectRoot, 'src', 'server.js'),
  },
  {
    key: 'portalImporter',
    role: 'current-portal-nif-importer',
    logicalPath: 'gayax-web/scripts/import-gayax-portal-assets.js',
    filePath: path.join(
      projectRoot,
      'scripts',
      'import-gayax-portal-assets.js',
    ),
  },
  {
    key: 'sceneCollision',
    role: 'current-scene-collision-diagnostic-boundary',
    logicalPath: 'gayax-web/src/scene-collision.js',
    filePath: path.join(projectRoot, 'src', 'scene-collision.js'),
  },
  {
    key: 'environmentMesh',
    role: 'current-nif-collision-attribution',
    logicalPath: 'gayax-web/src/environment-mesh.js',
    filePath: path.join(projectRoot, 'src', 'environment-mesh.js'),
  },
  {
    key: 'nifFormat',
    role: 'current-nif-parser',
    logicalPath: 'gayax-web/src/nif-format.js',
    filePath: path.join(projectRoot, 'src', 'nif-format.js'),
  },
  {
    key: 'legacyMysql',
    role: 'current-frm-myd-reader',
    logicalPath: 'gayax-web/scripts/legacy-mysql.js',
    filePath: path.join(projectRoot, 'scripts', 'legacy-mysql.js'),
  },
]);

const READONLY_BOUNDARY = Object.freeze({
  mode: 'read-only-static-analysis',
  staticInputsOnly: true,
  runtimeClaims: false,
  networkAccess: false,
  serviceOrServerStarted: false,
  databaseServiceStarted: false,
  vmStarted: false,
  guiStarted: false,
  liveGameplay: false,
  browserRuntimeAccepted: false,
  productCodeModified: false,
  assetsModified: false,
  gitMutation: false,
  sharedIndexCsvRoadmapModified: false,
});

const RESIDUALS = Object.freeze([
  {
    id: 'E145-R01',
    status: 'open',
    owner: 'RR-06+RR-07',
    detail:
      '36 门仅 4 门具有 TOB type6→active ZoningPoint→portal_1.NIF 直接静态绑定；6 门为 exact-anchor es_portal 启发式；32 门无直接模型绑定（含上述 6 门启发式子集与 26 门无证据子集），且 4 个直接门当前 Web 仍解析为 ge_portal。',
  },
  {
    id: 'E145-R02',
    status: 'open',
    owner: 'RR-07+RR-16',
    detail:
      '36/36 门的原版运行态可见性未观察；当前 Web 36 门均 visible=false/visibleInWorld=false，17 区 resolvePortalRenderData=0，不能把静态位语义或 E141 的 morphExcluded 投影写为 live 可见性。',
  },
  {
    id: 'E145-R03',
    status: 'open',
    owner: 'RR-07+RR-16',
    detail:
      'es_portal keyframe、ge_portal UV、portal_1/ge_fire02 particles+GrowFade、el_portal flip+morph+NiPixelData 只有静态负载与候选 40 B 状态布局证据；动画播放、粒子仿真、morph 求值及贴图合成运行态均未观测，el_portal 39 shapes 的 bit0 为 0，morphExcluded 仅是验证投影规则而非原版不可见证明。',
  },
  {
    id: 'E145-R04',
    status: 'open',
    owner: 'RR-07+RR-16',
    detail:
      'm_bAppCulled 的 13 读、44 置位、37 word 清位、5 byte 清位及 collector/enqueue/loader/场景邻域读写链已静态闭合，但真实帧时序、对象实例状态及逐门可见性仍未知。',
  },
  {
    id: 'E145-R05',
    status: 'open',
    owner: 'RR-06+RR-16',
    detail:
      'ZoningPoint AABB/combined exit band、Portal NIF 静态 shape/flags/propagate、原版 world+0xffb4/TOB 空间树分派与 Web canOccupy 必须分层；逐门权威碰撞/接触命中、DOP 与空间树运行态查询均未闭合。',
  },
  {
    id: 'E145-R06',
    status: 'open',
    owner: 'RR-06+RR-07',
    detail:
      'Event 表归档为 0 行且 SpawnGroup/content/objects 的 EventID 全为 0；逐门 Event/skill 绑定、触发频率、事件队列实际泵出、number() RNG seed/样本与落点仍未观测。',
  },
  {
    id: 'E145-R07',
    status: 'open',
    owner: 'RR-06+RR-07+RR-16',
    detail:
      '本轮未启动原客户端、zoned、数据库、GUI、服务、VM 或网络会话，也未运行浏览器验收；live 1:1、在线落点、碰撞命中与人工观察全部开放。',
  },
]);

export const TOB_RECORD_BYTES = 32;
export const NUMBER_DOUBLE_CONSTANT_ADDRESS = 0x081462c8;
export const TELEPORT_FLOAT_CONSTANT_ADDRESS = 0x081606c0;
export const EVENT_MESSAGE_BYTES = 28;
export const PARTICLE_STATE_RECORD_BYTES = 40;
export const PARTICLE_STATE_RECORD_OFFSET = 141;
const NIF_PIXEL_METADATA_BYTES = 144;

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

function sameArray(left, right) {
  return isDeepStrictEqual(left, right);
}

function roundNumber(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundPoint(point, digits = 6) {
  return point.map((value) => roundNumber(value, digits));
}

function roundBounds(bounds, digits = 6) {
  return {
    min: roundPoint(bounds.min, digits),
    max: roundPoint(bounds.max, digits),
  };
}

function roundArray(values, digits = 6) {
  return Array.from(values, (value) => roundNumber(value, digits));
}

function occurrencesForNeedle(sourceText, needle) {
  const positions = [];
  let cursor = 0;
  while (cursor <= sourceText.length - needle.length) {
    const found = sourceText.indexOf(needle, cursor);
    if (found < 0) break;
    positions.push(found);
    cursor = found + 1;
  }
  return positions;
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

function rawBlockPayload(buffer, block) {
  if (!block || !Number.isInteger(block.offset)) {
    throw new TypeError('NIF block is required');
  }
  const typeStringLength = buffer.readUInt32LE(block.offset);
  const start = block.offset + 4 + typeStringLength;
  if (start < block.offset || start > block.endOffset) {
    throw new Error(`NIF block #${block.index} payload offset out of range`);
  }
  return buffer.subarray(start, block.endOffset);
}

export function evaluateNumberRange(first, second, randomSample) {
  if (
    !Number.isSafeInteger(first)
    || !Number.isSafeInteger(second)
    || !Number.isSafeInteger(randomSample)
  ) {
    throw new TypeError('number range operands must be safe integers');
  }
  if (randomSample < 0 || randomSample >= 2 ** 31) {
    throw new RangeError('number range random sample must be in [0, 2^31)');
  }
  const low = Math.min(first, second);
  const high = Math.max(first, second);
  const denominator = 1n << 31n;
  const count = BigInt(high - low + 1);
  const offset = (count * BigInt(randomSample)) / denominator;
  return low + Number(offset);
}

export function computeTeleportLanding({
  radius,
  area,
  distanceSample,
  angleSample,
}) {
  const distanceRaw = evaluateNumberRange(radius, area, distanceSample);
  const angleRaw = evaluateNumberRange(0, 628, angleSample);
  const scale = Math.fround(0.1);
  const distance = distanceRaw * scale;
  const angleRadians = angleRaw * scale;
  return {
    distanceRaw,
    angleRaw,
    scale,
    distance,
    angleRadians,
    offset: {
      x: distance * Math.sin(angleRadians),
      y: distance * Math.cos(angleRadians),
      z: 10,
    },
  };
}

export function evaluateTeleportGates({
  spawnFound,
  spawnState,
  recordKind,
  recordFlags,
  eventType,
  portalId,
}) {
  if (
    !Number.isSafeInteger(spawnState)
    || !Number.isSafeInteger(recordKind)
    || !Number.isSafeInteger(recordFlags)
    || !Number.isSafeInteger(eventType)
    || !Number.isSafeInteger(portalId)
  ) {
    throw new TypeError('teleport gate operands must be safe integers');
  }
  const checks = {
    spawnFound: spawnFound === true,
    spawnStateMask: (spawnState & 0xfffe) === 2,
    recordKindNotExcluded: ![4, 5, 6].includes(recordKind),
    recordFlag200Clear: (recordFlags & 0x200) === 0,
    eventTypeTeleport: eventType === 0x0e,
    portalIdNonZero16Bit: portalId > 0 && portalId <= 0xffff,
  };
  const failedGates = Object.entries(checks)
    .filter(([, passed]) => !passed)
    .map(([name]) => name);
  const allowed = failedGates.length === 0;
  return {
    allowed,
    portalId: allowed ? portalId : null,
    checks,
    failedGates,
    status: allowed
      ? 'static-gates-pass-runtime-unobserved'
      : 'static-gates-reject',
  };
}

export function encodeEventMessage({
  actorId,
  targetId,
  type,
  duePulse,
  paramWords,
  next = 0,
}) {
  const integers = [actorId, targetId, type, duePulse, next];
  if (
    integers.some((value) => (
      !Number.isInteger(value) || value < 0 || value > 0xffffffff
    ))
    || !Array.isArray(paramWords)
    || paramWords.length !== 4
    || paramWords.some((value) => (
      !Number.isInteger(value) || value < 0 || value > 0xffff
    ))
  ) {
    throw new RangeError('eventmsg fields out of range');
  }
  const buffer = Buffer.alloc(EVENT_MESSAGE_BYTES);
  buffer.writeUInt32LE(actorId, 0);
  buffer.writeUInt32LE(targetId, 4);
  buffer.writeUInt32LE(type, 8);
  buffer.writeUInt32LE(duePulse, 12);
  for (let index = 0; index < 4; index += 1) {
    buffer.writeUInt16LE(paramWords[index], 16 + index * 2);
  }
  buffer.writeUInt32LE(next, 24);
  return buffer;
}

export function decodeEventMessage(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('eventmsg payload must be a Buffer');
  }
  if (buffer.length !== EVENT_MESSAGE_BYTES) {
    throw new RangeError(
      `eventmsg payload must be exactly ${EVENT_MESSAGE_BYTES} B`,
    );
  }
  const paramWords = [];
  for (let index = 0; index < 4; index += 1) {
    paramWords.push(buffer.readUInt16LE(16 + index * 2));
  }
  return {
    actorId: buffer.readUInt32LE(0),
    targetId: buffer.readUInt32LE(4),
    type: buffer.readUInt32LE(8),
    duePulse: buffer.readUInt32LE(12),
    paramWords,
    portalId: paramWords[1],
    portalWordHex: buffer.subarray(18, 20).toString('hex'),
    packedLowWordHex: buffer.subarray(16, 20).toString('hex'),
    next: buffer.readUInt32LE(24),
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

export function insertEventMessage(queue, message) {
  if (!Array.isArray(queue)) {
    throw new TypeError('eventmsg queue must be an array');
  }
  if (!Number.isSafeInteger(message?.duePulse) || message.duePulse < 0) {
    throw new RangeError('eventmsg duePulse must be a non-negative integer');
  }
  const output = [...queue];
  const index = output.findIndex(
    (entry) => entry.duePulse > message.duePulse,
  );
  if (index < 0) {
    output.push(message);
  } else {
    output.splice(index, 0, message);
  }
  return output;
}

export function pumpEventMessages(queue, currentPulse) {
  if (!Array.isArray(queue)) {
    throw new TypeError('eventmsg queue must be an array');
  }
  if (!Number.isSafeInteger(currentPulse) || currentPulse < 0) {
    throw new RangeError('currentPulse must be a non-negative integer');
  }
  const processed = [];
  const remaining = [];
  for (const message of queue) {
    if (message.duePulse <= currentPulse) {
      processed.push(message);
    } else {
      remaining.push(message);
    }
  }
  return { processed, remaining };
}

export function parseKeyframeDataPayload(payload) {
  if (!Buffer.isBuffer(payload)) {
    throw new TypeError('NiKeyframeData payload must be a Buffer');
  }
  let cursor = 0;
  const requireBytes = (count, label) => {
    if (cursor + count > payload.length) {
      throw new RangeError(`NiKeyframeData ${label} out of range`);
    }
  };
  const readU32 = (label) => {
    requireBytes(4, label);
    const value = payload.readUInt32LE(cursor);
    cursor += 4;
    return value;
  };
  const readF32 = (label) => {
    requireBytes(4, label);
    const value = payload.readFloatLE(cursor);
    cursor += 4;
    return value;
  };
  const rotationKeyCount = readU32('rotationKeyCount');
  const rotationType = rotationKeyCount > 0
    ? readU32('rotationType')
    : null;
  const rotationKeys = [];
  for (let index = 0; index < rotationKeyCount; index += 1) {
    rotationKeys.push({
      index,
      time: readF32(`rotationKey[${index}].time`),
      quaternionWxyz: [
        readF32(`rotationKey[${index}].w`),
        readF32(`rotationKey[${index}].x`),
        readF32(`rotationKey[${index}].y`),
        readF32(`rotationKey[${index}].z`),
      ],
    });
  }
  const translationKeyCount = readU32('translationKeyCount');
  const translationType = translationKeyCount > 0
    ? readU32('translationType')
    : null;
  const translationKeys = [];
  for (let index = 0; index < translationKeyCount; index += 1) {
    translationKeys.push({
      index,
      time: readF32(`translationKey[${index}].time`),
      value: [
        readF32(`translationKey[${index}].x`),
        readF32(`translationKey[${index}].y`),
        readF32(`translationKey[${index}].z`),
      ],
    });
  }
  const scaleKeyCount = readU32('scaleKeyCount');
  const scaleType = scaleKeyCount > 0 ? readU32('scaleType') : null;
  const scaleKeys = [];
  for (let index = 0; index < scaleKeyCount; index += 1) {
    scaleKeys.push({
      index,
      time: readF32(`scaleKey[${index}].time`),
      value: readF32(`scaleKey[${index}].value`),
    });
  }
  return {
    payloadBytes: payload.length,
    payloadSha256: sha256(payload),
    consumedBytes: cursor,
    trailingBytes: payload.length - cursor,
    rotationKeyCount,
    rotationType,
    rotationKeys,
    translationKeyCount,
    translationType,
    translationKeys,
    scaleKeyCount,
    scaleType,
    scaleKeys,
  };
}

export function parseParticleSystemControllerPayload(payload) {
  if (!Buffer.isBuffer(payload)) {
    throw new TypeError(
      'NiParticleSystemController payload must be a Buffer',
    );
  }
  if (payload.length < 26) {
    throw new RangeError('NiParticleSystemController payload shorter than 26 B');
  }
  const header = {
    nextControllerRef: payload.readInt32LE(0),
    flags: payload.readUInt16LE(4),
    frequency: payload.readFloatLE(6),
    phase: payload.readFloatLE(10),
    startTime: payload.readFloatLE(14),
    endTime: payload.readFloatLE(18),
    targetRef: payload.readInt32LE(22),
  };
  const tail = payload.subarray(26);
  return {
    payloadBytes: payload.length,
    payloadSha256: sha256(payload),
    headerBytes: 26,
    header,
    tailBytes: tail.length,
    tailSha256: sha256(tail),
  };
}

export function parseParticleGrowFadePayload(payload) {
  if (!Buffer.isBuffer(payload)) {
    throw new TypeError('NiParticleGrowFade payload must be a Buffer');
  }
  if (payload.length < 16) {
    throw new RangeError('NiParticleGrowFade payload shorter than 16 B');
  }
  return {
    payloadBytes: payload.length,
    payloadSha256: sha256(payload),
    nextControllerRef: payload.readInt32LE(0),
    targetRef: payload.readInt32LE(4),
    grow: payload.readFloatLE(8),
    fade: payload.readFloatLE(12),
    trailingBytes: payload.length - 16,
  };
}

export function parseNiPixelDataPayload(payload) {
  if (!Buffer.isBuffer(payload)) {
    throw new TypeError('NiPixelData payload must be a Buffer');
  }
  if (payload.length < NIF_PIXEL_METADATA_BYTES) {
    throw new RangeError('NiPixelData payload shorter than 144 B');
  }
  const metadata = payload.subarray(0, NIF_PIXEL_METADATA_BYTES);
  const pixels = payload.subarray(NIF_PIXEL_METADATA_BYTES);
  return {
    payloadBytes: payload.length,
    payloadSha256: sha256(payload),
    metadataBytes: NIF_PIXEL_METADATA_BYTES,
    metadataSha256: sha256(metadata),
    pixelOffset: NIF_PIXEL_METADATA_BYTES,
    pixelBytes: pixels.length,
    pixelSha256: sha256(pixels),
    mipmapCount: payload.readUInt32LE(36),
    bytesPerPixel: payload.readUInt32LE(40),
    width: payload.readUInt32LE(44),
    height: payload.readUInt32LE(48),
  };
}

export function parseParticleStateRecord(record) {
  if (!Buffer.isBuffer(record)) {
    throw new TypeError('particle state record must be a Buffer');
  }
  if (record.length !== PARTICLE_STATE_RECORD_BYTES) {
    throw new RangeError(
      `particle state record must be ${PARTICLE_STATE_RECORD_BYTES} B`,
    );
  }
  return {
    bytes: record.length,
    sha256: sha256(record),
    positionCandidate: [
      record.readFloatLE(0),
      record.readFloatLE(4),
      record.readFloatLE(8),
    ],
    vectorCandidate: [
      record.readFloatLE(12),
      record.readFloatLE(16),
      record.readFloatLE(20),
    ],
    scalarCandidateA: record.readFloatLE(24),
    scalarCandidateB: record.readFloatLE(28),
    flagsU32: record.readUInt32LE(32),
    reservedU16: record.readUInt16LE(36),
    slotIndex: record.readUInt16LE(38),
    semantics: 'candidate-layout-not-full-particle-simulator',
  };
}

export function parseParticleStateTailPayload(
  payload,
  {
    initialPositions = null,
    activeParticleCount = null,
  } = {},
) {
  if (!Buffer.isBuffer(payload)) {
    throw new TypeError('particle controller payload must be a Buffer');
  }
  if (payload.length < 141) {
    throw new RangeError(
      'particle controller payload shorter than 141 B state header',
    );
  }
  const header = parseParticleSystemControllerPayload(payload);
  const slotCount = payload.readUInt16LE(137);
  const activeCount = payload.readUInt16LE(139);
  if (activeCount > slotCount) {
    throw new RangeError('particle activeCount exceeds slotCount');
  }
  const expectedLength = PARTICLE_STATE_RECORD_OFFSET
    + slotCount * PARTICLE_STATE_RECORD_BYTES
    + 13;
  if (payload.length !== expectedLength) {
    throw new RangeError(
      `particle controller payload length ${payload.length} != ${expectedLength}`,
    );
  }
  const firstRecordBuffer = payload.subarray(
    PARTICLE_STATE_RECORD_OFFSET,
    PARTICLE_STATE_RECORD_OFFSET + PARTICLE_STATE_RECORD_BYTES,
  );
  let consecutiveSlotIndexPrefix = 0;
  let matchingSlotIndexCount = 0;
  for (let index = 0; index < slotCount; index += 1) {
    const offset = PARTICLE_STATE_RECORD_OFFSET
      + index * PARTICLE_STATE_RECORD_BYTES;
    const slotIndex = payload.readUInt16LE(offset + 38);
    if (slotIndex === index) {
      matchingSlotIndexCount += 1;
      if (matchingSlotIndexCount === index + 1) {
        consecutiveSlotIndexPrefix += 1;
      }
    }
  }
  let initialPositionCorrelation = null;
  if (initialPositions !== null) {
    if (
      !(initialPositions instanceof Float32Array)
      && !Array.isArray(initialPositions)
    ) {
      throw new TypeError('initialPositions must be a Float32Array or array');
    }
    const activeLimit = activeParticleCount === null
      ? activeCount
      : activeParticleCount;
    if (!Number.isSafeInteger(activeLimit) || activeLimit < 0) {
      throw new RangeError('activeParticleCount must be non-negative');
    }
    let closest = null;
    for (let index = 0; index < Math.min(activeLimit, slotCount); index += 1) {
      if (index * 3 + 2 >= initialPositions.length) break;
      const offset = PARTICLE_STATE_RECORD_OFFSET
        + index * PARTICLE_STATE_RECORD_BYTES;
      const difference = Math.max(
        Math.abs(payload.readFloatLE(offset) - initialPositions[index * 3]),
        Math.abs(
          payload.readFloatLE(offset + 4)
            - initialPositions[index * 3 + 1],
        ),
        Math.abs(
          payload.readFloatLE(offset + 8)
            - initialPositions[index * 3 + 2],
        ),
      );
      if (!closest || difference < closest.maxAbsDifference) {
        closest = {
          slotIndex: index,
          maxAbsDifference: difference,
        };
      }
    }
    initialPositionCorrelation = closest;
  }
  const preStateBlock = payload.subarray(26, 137);
  const trailing = payload.subarray(payload.length - 13);
  return {
    ...header,
    stateHeaderOffset: 137,
    slotCount,
    activeCount,
    activeCountWithinSlots: activeCount <= slotCount,
    preStateBlockBytes: preStateBlock.length,
    preStateBlockSha256: sha256(preStateBlock),
    recordOffset: PARTICLE_STATE_RECORD_OFFSET,
    recordBytes: PARTICLE_STATE_RECORD_BYTES,
    recordCount: slotCount,
    firstRecord: parseParticleStateRecord(firstRecordBuffer),
    firstRecordBytesHex: firstRecordBuffer.toString('hex'),
    consecutiveSlotIndexPrefix,
    matchingSlotIndexCount,
    trailingBytes: trailing.length,
    trailingSha256: sha256(trailing),
    trailingBytesHex: trailing.toString('hex'),
    initialPositionCorrelation,
    semantics: 'candidate-layout-not-full-particle-simulator',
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
    const offset = symbolSection.fileOffset
      + index * symbolSection.entrySize;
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
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    magic,
    imageBase,
    sections,
    virtualAddressToFileOffset,
  };
}

function readDirectCall(buffer, image, site) {
  const fileOffset = image.virtualAddressToFileOffset(site, 5);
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

function scanPePattern(buffer, image, pattern, label) {
  const section = image.sections.find((entry) => entry.name === '.text');
  if (!section) throw new Error('PE .text section missing');
  const text = buffer.subarray(section.rawOffset, section.rawOffset + section.rawSize);
  const matches = [];
  outer: for (
    let index = 0;
    index <= text.length - pattern.length;
    index += 1
  ) {
    for (let byteIndex = 0; byteIndex < pattern.length; byteIndex += 1) {
      const expected = pattern[byteIndex];
      const actual = text[index + byteIndex];
      if (Array.isArray(expected)) {
        if (actual < expected[0] || actual > expected[1]) continue outer;
      } else if (actual !== expected) {
        continue outer;
      }
    }
    const virtualAddress = image.imageBase + section.virtualAddress + index;
    matches.push({
      address: hex(virtualAddress),
      virtualAddress,
      fileOffset: section.rawOffset + index,
      bytesHex: text
        .subarray(index, index + pattern.length)
        .toString('hex'),
      label,
    });
  }
  return matches;
}

function sourceSnapshot(spec) {
  const buffer = fs.readFileSync(spec.filePath);
  return {
    buffer,
    text: buffer.toString('utf8'),
    meta: fileIdentity(buffer, spec.logicalPath, spec.role),
  };
}

export const ZONED_FUNCTION_SPECS = Object.freeze([
  {
    name: 'read_portal_table',
    address: 0x08052854,
    size: 575,
    sha256:
      '010a7caab895cc1da7e02769a1442bb2f2672147d7643c7a5b1a178ab149a19f',
  },
  {
    name: 'do_event_teleport',
    address: 0x08114894,
    size: 559,
    sha256:
      'b219e2060ff70b2bf3567d7d09aa32d7dae5d943d5473d7f3911baabf293e8ff',
  },
  {
    name: 'number',
    address: 0x08064f94,
    size: 105,
    sha256:
      '3f1a36636f47eeea45c0d55d675273cd197e2186fa83388b0a6c7a02f0292f50',
  },
  {
    name: 'find_spawn',
    address: 0x08088454,
    size: 55,
    sha256:
      'f61be3a20fd0e0149d22931c0284208693e55aad3a42f11023cae1a099e03afe',
  },
  {
    name: 'find_portal',
    address: 0x080e6c24,
    size: 159,
    sha256:
      'b06c680c78b938da08a8040da86c125c0e1e108f771c4690c9213608923ff420',
  },
  {
    name: 'locate_player_zoneid_area',
    address: 0x081146e0,
    size: 433,
    sha256:
      'ffa454a8920f7da2ff6ee891c42a14dd381e163fee2d776d56416461f217bb11',
  },
  {
    name: 'gsend_up_leave_zone',
    address: 0x080705ec,
    size: 76,
    sha256:
      '4f1355521a8f2877f7d89d2de80745fac4c326bc4e5475ff8fdbc28c603bbcb4',
  },
  {
    name: 'cast_art',
    address: 0x0809fc54,
    size: 1_665,
    sha256:
      '98e243d39bac5144e7c93b6e69d82c0772948d992ef1e1c9381d390d71cf4906',
  },
  {
    name: 'do_event_effect',
    address: 0x08113bec,
    size: 323,
    sha256:
      '17c30960ac1c8ecb8be8b22fc2aff83f921ed9b5a8920436dbeafdb5798da06f',
  },
  {
    name: 'do_direct_effect',
    address: 0x080eeab0,
    size: 1_296,
    sha256:
      'c84fde9c54cc1999e3689a5ee776c6693f925888daa354f6e76a8826ce360149',
  },
  {
    name: 'do_direct_effect_teleport',
    address: 0x080ebcd0,
    size: 275,
    sha256:
      '72166f8d01e698c4a72a705769244886e59cfcce406140064bbaa4b927354f54',
  },
  {
    name: 'process_player_zoneid_area',
    address: 0x080ebc60,
    size: 110,
    sha256:
      '973b6271cbac5f5f9fab7d8e26c0d237d932f0a39d3c6bc3c3a50a738b6f3afa',
  },
  {
    name: 'make_eventmsg',
    address: 0x08112754,
    size: 196,
    sha256:
      'd5382d861c86d907fcf55ede9b10202020acde5a62ce3e2aa34fbc1e565f9954',
  },
  {
    name: 'send_eventmsg',
    address: 0x08112818,
    size: 200,
    sha256:
      'cfa75694bea9e36ed12675fa17ed1dc4fe205185805996b44a24cf3b9c5fda3b',
  },
  {
    name: 'heartbeat',
    address: 0x080632b0,
    size: 419,
    sha256:
      'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa',
  },
  {
    name: 'perform_eventcheck',
    address: 0x08115394,
    size: 98,
    sha256:
      '8fd64d00d692c1f6398952b3fe7247104525d46c48ae21b8857411bf2849ed38',
  },
  {
    name: 'do_event_process',
    address: 0x081151fc,
    size: 408,
    sha256:
      'd7b0539b9bdb01e1ab93e82e79f9183739ba773576c30951549fae875f511955',
  },
  {
    name: 'get_current_pulse',
    address: 0x08063940,
    size: 17,
    sha256:
      '641fbf5a7dde9d6d7a40d49576f79c71f79856be6033ff8717faa6d96d228e49',
  },
  {
    name: 'delete_eventmsg',
    address: 0x081128e0,
    size: 147,
    sha256:
      '801f6eacaaa99c027c37ca6ac6926dc67dc781f0a833ff198689519a3394ba34',
  },
]);

export const ZONED_CALL_SPECS = Object.freeze([
  {
    id: 'cast_art.to_direct_effect',
    caller: 'cast_art',
    site: 0x080a024e,
    targetName: 'do_direct_effect',
    targetAddress: 0x080eeab0,
  },
  {
    id: 'do_event_effect.to_direct_effect',
    caller: 'do_event_effect',
    site: 0x08113d01,
    targetName: 'do_direct_effect',
    targetAddress: 0x080eeab0,
  },
  {
    id: 'direct_effect.to_teleport',
    caller: 'do_direct_effect',
    site: 0x080eeb26,
    targetName: 'do_direct_effect_teleport',
    targetAddress: 0x080ebcd0,
  },
  {
    id: 'direct_teleport.find_portal',
    caller: 'do_direct_effect_teleport',
    site: 0x080ebd82,
    targetName: 'find_portal',
    targetAddress: 0x080e6c24,
  },
  {
    id: 'direct_teleport.process_zone',
    caller: 'do_direct_effect_teleport',
    site: 0x080ebdd9,
    targetName: 'process_player_zoneid_area',
    targetAddress: 0x080ebc60,
  },
  {
    id: 'process_zone.make_eventmsg',
    caller: 'process_player_zoneid_area',
    site: 0x080ebca8,
    targetName: 'make_eventmsg',
    targetAddress: 0x08112754,
  },
  {
    id: 'process_zone.send_eventmsg',
    caller: 'process_player_zoneid_area',
    site: 0x080ebcc1,
    targetName: 'send_eventmsg',
    targetAddress: 0x08112818,
  },
  {
    id: 'heartbeat.perform_eventcheck',
    caller: 'heartbeat',
    site: 0x080633e3,
    targetName: 'perform_eventcheck',
    targetAddress: 0x08115394,
  },
  {
    id: 'perform_eventcheck.get_current_pulse',
    caller: 'perform_eventcheck',
    site: 0x081153a7,
    targetName: 'get_current_pulse',
    targetAddress: 0x08063940,
  },
  {
    id: 'perform_eventcheck.do_event_process',
    caller: 'perform_eventcheck',
    site: 0x081153cd,
    targetName: 'do_event_process',
    targetAddress: 0x081151fc,
  },
  {
    id: 'perform_eventcheck.delete_eventmsg',
    caller: 'perform_eventcheck',
    site: 0x081153e4,
    targetName: 'delete_eventmsg',
    targetAddress: 0x081128e0,
  },
  {
    id: 'event_process.do_event_teleport',
    caller: 'do_event_process',
    site: 0x0811532a,
    targetName: 'do_event_teleport',
    targetAddress: 0x08114894,
  },
  {
    id: 'teleport.find_spawn',
    caller: 'do_event_teleport',
    site: 0x081148a9,
    targetName: 'find_spawn',
    targetAddress: 0x08088454,
  },
  {
    id: 'teleport.find_portal',
    caller: 'do_event_teleport',
    site: 0x08114937,
    targetName: 'find_portal',
    targetAddress: 0x080e6c24,
  },
  {
    id: 'teleport.angle_number',
    caller: 'do_event_teleport',
    site: 0x0811497b,
    targetName: 'number',
    targetAddress: 0x08064f94,
  },
  {
    id: 'teleport.distance_number',
    caller: 'do_event_teleport',
    site: 0x081149d6,
    targetName: 'number',
    targetAddress: 0x08064f94,
  },
  {
    id: 'teleport.sin_plt',
    caller: 'do_event_teleport',
    site: 0x081149fc,
    targetName: 'sin@PLT',
    targetAddress: 0x08049a20,
  },
  {
    id: 'teleport.cos_plt',
    caller: 'do_event_teleport',
    site: 0x08114a3b,
    targetName: 'cos@PLT',
    targetAddress: 0x0804a1c0,
  },
  {
    id: 'teleport.locate_player_zoneid_area',
    caller: 'do_event_teleport',
    site: 0x08114a8c,
    targetName: 'locate_player_zoneid_area',
    targetAddress: 0x081146e0,
  },
  {
    id: 'teleport.gsend_up_leave_zone',
    caller: 'do_event_teleport',
    site: 0x08114a9e,
    targetName: 'gsend_up_leave_zone',
    targetAddress: 0x080705ec,
  },
]);

const ZONED_NUMBER_CALL_SPECS = Object.freeze([
  {
    id: 'number.mcount',
    site: 0x08064f9a,
    targetName: 'mcount',
    targetAddress: 0x08049aa0,
  },
  {
    id: 'number.random',
    site: 0x08064fb9,
    targetName: 'random',
    targetAddress: 0x08049cb0,
  },
]);

const ZONED_ANCHOR_SPECS = Object.freeze([
  {
    id: 'number.rangeOrder',
    address: 0x08064f9f,
    bytes: '8b45083b450c7e128b45088945fc8b450c8945088b45fc89450c',
  },
  {
    id: 'number.doubleConstantReference',
    address: 0x08064fd8,
    bytes: 'dd05c8621408',
  },
  {
    id: 'number.x87ControlWord',
    address: 0x08064fe5,
    bytes: '8b55f8c645f90c',
  },
  {
    id: 'teleport.spawnNullSkip',
    address: 0x081148b4,
    bytes: '837dec007506',
  },
  {
    id: 'teleport.spawnStateMask',
    address: 0x081148c3,
    bytes: '668b400425feff00006683f802',
  },
  {
    id: 'teleport.recordKind4',
    address: 0x081148db,
    bytes: '83b88401000004',
  },
  {
    id: 'teleport.recordKind5',
    address: 0x081148eb,
    bytes: '83b88401000005',
  },
  {
    id: 'teleport.recordKind6',
    address: 0x081148fb,
    bytes: '83b88401000006',
  },
  {
    id: 'teleport.recordFlag200',
    address: 0x0811490b,
    bytes: '8b80700100002500020000',
  },
  {
    id: 'teleport.portalIdHigh16',
    address: 0x08114920,
    bytes: '8b45088b4010c1e8100fb7c0',
  },
  {
    id: 'teleport.angleRange628',
    address: 0x08114974,
    bytes: '68740200006a00',
  },
  {
    id: 'teleport.areaField',
    address: 0x08114996,
    bytes: '8b45e4d9401c',
  },
  {
    id: 'teleport.radiusField',
    address: 0x081149b6,
    bytes: '8b45e4d94018',
  },
  {
    id: 'teleport.pointOneConstant',
    address: 0x08114988,
    bytes: 'd905c0061608',
  },
  {
    id: 'teleport.tenConstant',
    address: 0x08114a6a,
    bytes: 'd905c4061608',
  },
  {
    id: 'teleport.locateWordArg',
    address: 0x08114a81,
    bytes: '8b45e40fb74008',
  },
  {
    id: 'makeEventmsg.argWords',
    address: 0x0811276c,
    bytes: '668945fa668955f866894df666895df4',
  },
  {
    id: 'makeEventmsg.alloc28',
    address: 0x0811277f,
    bytes: '6a1c',
  },
  {
    id: 'makeEventmsg.actorId',
    address: 0x081127c1,
    bytes: '8b45088902',
  },
  {
    id: 'makeEventmsg.targetId',
    address: 0x081127c9,
    bytes: '8b450c894204',
  },
  {
    id: 'makeEventmsg.type',
    address: 0x081127d2,
    bytes: '8b4510894208',
  },
  {
    id: 'makeEventmsg.portalParamHigh16',
    address: 0x081127db,
    bytes: '0fb755f80fb745fac1e01009d0894110',
  },
  {
    id: 'makeEventmsg.duePulse',
    address: 0x0811280b,
    bytes: '89420c',
  },
  {
    id: 'sendEventmsg.head',
    address: 0x08112823,
    bytes: 'a1a05bda1f',
  },
  {
    id: 'sendEventmsg.nextZero',
    address: 0x08112857,
    bytes: 'c7401800000000',
  },
  {
    id: 'sendEventmsg.duePulseOrder',
    address: 0x08112876,
    bytes: '8b400c3b420c',
  },
  {
    id: 'sendEventmsg.followNext',
    address: 0x08112887,
    bytes: '8b4018',
  },
  {
    id: 'sendEventmsg.linkNext',
    address: 0x0811289c,
    bytes: '894218',
  },
  {
    id: 'performEventcheck.head',
    address: 0x0811539f,
    bytes: 'a1a05bda1f',
  },
  {
    id: 'performEventcheck.duePulseCompare',
    address: 0x081153c2,
    bytes: '3b420c',
  },
  {
    id: 'performEventcheck.nextPointer',
    address: 0x081153d8,
    bytes: '8b4018',
  },
]);

export const CLIENT_FUNCTION_SPECS = Object.freeze([
  {
    name: 'FUN_0043bb40',
    address: 0x0043bb40,
    size: 276,
    sha256:
      'c3426762b66839b09416ddf4ac2032609a75505623ac699442219b8ef29e7ff1',
  },
  {
    name: 'FUN_006087d0',
    address: 0x006087d0,
    size: 297,
    sha256:
      '925d600a74dbc0ccc43c4d95789835c53320d68b99f08d5b0ea019184f1fd73a',
  },
  {
    name: 'FUN_0056bed0',
    address: 0x0056bed0,
    size: 255,
    sha256:
      'ea949cabd4b858ee458d7670f82ea5afd906ba9b2368dc40d0bdbd23e460ca0f',
  },
  {
    name: 'FUN_0056bfe0',
    address: 0x0056bfe0,
    size: 669,
    sha256:
      'e9f673fd95b7b79baa437397fbf569bd8c2b87a5a4c9bfcde88dce362f9e7ad1',
  },
  {
    name: 'FUN_0056f0f0',
    address: 0x0056f0f0,
    size: 879,
    sha256:
      '442f3e8ec4257c69577a86c3d9db41c385d1c25db5016b5d90d769632f5691dc',
  },
  {
    name: 'FUN_0056f530',
    address: 0x0056f530,
    size: 672,
    sha256:
      '324654db72f2dca1eb968660f6c1b1344171b1c8f9c4efde44a095b6ad4cfe38',
  },
  {
    name: 'FUN_00568290',
    address: 0x00568290,
    size: 211,
    sha256:
      '4cda620351c532dfa5a0b9e2ccfb4fc58f1cd25ca9a6ec112f374ea918ba4900',
  },
  {
    name: 'FUN_005834d0',
    address: 0x005834d0,
    size: 1_883,
    sha256:
      'eb8b8b2009e578d8265f767f79c5e5420a83f9942ed67ddbb68a7ec82d8358ee',
  },
  {
    name: 'FUN_00584670',
    address: 0x00584670,
    size: 449,
    sha256:
      '6303e0f978a2287dd6b3ca6253fdcd5bd8f4e7a2f8bbe2b5da8aa3526c82ecd1',
  },
  {
    name: 'FUN_00584880',
    address: 0x00584880,
    size: 199,
    sha256:
      'e59a20459889ceccaccc491663076aee52798e991a5f484400498f07fbb8d715',
  },
  {
    name: 'FUN_004a4140',
    address: 0x004a4140,
    size: 176,
    sha256:
      'd645e75dc0e11c6b57c533bff811eeb997cd883678f8a93a92d53a73f8e96b62',
  },
  {
    name: 'FUN_004a4cd0',
    address: 0x004a4cd0,
    size: 697,
    sha256:
      '43cff2a0ae5fd0245a9f863fa914577ca79ae166e206ddd424f3a0c4539080b9',
  },
  {
    name: 'FUN_0056f7d0',
    address: 0x0056f7d0,
    size: 228,
    sha256:
      '4ea03d26c42ab0bff4dbb1a0f7be442c45b1afc74180d6f83e46ecfc63332bf7',
  },
  {
    name: 'FUN_00579690',
    address: 0x00579690,
    size: 1_826,
    sha256:
      '0a262f09b206ef39da13c3bdc0ce7bd9beb783350e4b71590c3dc6da4b1bb4de',
  },
]);

const CLIENT_ANCHOR_SPECS = Object.freeze([
  {
    id: 'flag.serializeBit0',
    address: 0x005b9781,
    bytes: '8a43142401506878aa8000',
  },
  {
    id: 'collector.appCullTest',
    address: 0x0043bb58,
    bytes: 'f6401401',
  },
  {
    id: 'collector.skipBranch',
    address: 0x0043bb5c,
    bytes: '0f84ec000000',
  },
  {
    id: 'enqueue.rendererReady',
    address: 0x006087d6,
    bytes: '8a87ec03000084c0',
  },
  {
    id: 'enqueue.vtableDispatch',
    address: 0x006087e8,
    bytes: '8bcb8b03ff50306685c00f84',
  },
  {
    id: 'scene.collisionSet',
    address: 0x0056beea,
    bytes: '80481401',
  },
  {
    id: 'scene.nocollisionGroupSet',
    address: 0x0056bf90,
    bytes: '804e1401',
  },
  {
    id: 'scheduler.setOldOrOverflow',
    address: 0x0056c22e,
    bytes: '80481401',
  },
  {
    id: 'loaderBudget.callInstall',
    address: 0x0056f2c5,
    bytes: 'e8063c0100',
  },
  {
    id: 'loaderBudget.clearBefore',
    address: 0x0056f2ea,
    bytes: '66816714feff',
  },
  {
    id: 'loaderBudget.testAfter',
    address: 0x0056f3bf,
    bytes: 'f6471401',
  },
  {
    id: 'loaderBudget.clearAfter',
    address: 0x0056f3c5,
    bytes: '66216f14',
  },
  {
    id: 'loaderAll.callInstall',
    address: 0x0056f63b,
    bytes: 'e890380100',
  },
  {
    id: 'loaderAll.testAfter',
    address: 0x0056f77b,
    bytes: 'f6461401',
  },
  {
    id: 'loaderAll.clearAfter',
    address: 0x0056f781,
    bytes: '66216e14',
  },
  {
    id: 'world.clearBit0',
    address: 0x0057aba9,
    bytes: '66816014feff',
  },
  {
    id: 'collision.clearMaskLow',
    address: 0x005682a1,
    bytes: 'b9f9ff000066214808',
  },
  {
    id: 'collision.nocollisionRtti',
    address: 0x005848aa,
    bytes: '3dd4098c00745d',
  },
  {
    id: 'collision.nocollisionString',
    address: 0x005848cb,
    bytes: '68906a800050',
  },
  {
    id: 'spatial.entryDispatch',
    address: 0x004a4192,
    bytes: 'e8390b0000',
  },
  {
    id: 'spatial.worldInit',
    address: 0x0057879e,
    bytes: '8d8eb4ff0000',
  },
  {
    id: 'spatial.worldDestroy',
    address: 0x00579c71,
    bytes: '8d8fb4ff0000',
  },
  {
    id: 'spatial.worldRebuild',
    address: 0x0057a489,
    bytes: '8d8db4ff0000',
  },
  {
    id: 'spatial.worldFrame',
    address: 0x0057daec,
    bytes: '8daeb4ff0000',
  },
  {
    id: 'spatial.worldReset',
    address: 0x0057e4bc,
    bytes: '8d8eb4ff0000',
  },
]);

const CLIENT_CALL_SPECS = Object.freeze([
  {
    id: 'scene.caller.bed0',
    caller: 'FUN_0056b980-range',
    site: 0x0056bcb2,
    targetName: 'FUN_0056bed0',
    targetAddress: 0x0056bed0,
  },
  {
    id: 'scene.caller.bfe0',
    caller: 'FUN_0057d700-range',
    site: 0x0057dbea,
    targetName: 'FUN_0056bfe0',
    targetAddress: 0x0056bfe0,
  },
  {
    id: 'scene.caller.loaderAll',
    caller: 'FUN_0057d700-range',
    site: 0x0057db11,
    targetName: 'FUN_0056f530',
    targetAddress: 0x0056f530,
  },
  {
    id: 'loaderBudget.install',
    caller: 'FUN_0056f0f0',
    site: 0x0056f2c5,
    targetName: 'FUN_00582ed0',
    targetAddress: 0x00582ed0,
  },
  {
    id: 'loaderAll.install',
    caller: 'FUN_0056f530',
    site: 0x0056f63b,
    targetName: 'FUN_00582ed0',
    targetAddress: 0x00582ed0,
  },
  {
    id: 'type6.lookup',
    caller: 'FUN_005834d0',
    site: 0x00583a07,
    targetName: 'FUN_00584670',
    targetAddress: 0x00584670,
  },
  {
    id: 'type6.load',
    caller: 'FUN_005834d0',
    site: 0x005847d5,
    targetName: 'FUN_00568290',
    targetAddress: 0x00568290,
  },
  {
    id: 'type6.release',
    caller: 'FUN_005834d0',
    site: 0x005847e0,
    targetName: 'FUN_00584880',
    targetAddress: 0x00584880,
  },
  {
    id: 'loaderMask.helper1',
    caller: 'FUN_00568290',
    site: 0x00568298,
    targetName: 'FUN_005fc230',
    targetAddress: 0x005fc230,
  },
  {
    id: 'loaderMask.helper2',
    caller: 'FUN_00568290',
    site: 0x005682f9,
    targetName: 'FUN_005fc230',
    targetAddress: 0x005fc230,
  },
  {
    id: 'loaderMask.self1',
    caller: 'FUN_00568290',
    site: 0x00568303,
    targetName: 'FUN_00568290',
    targetAddress: 0x00568290,
  },
  {
    id: 'loaderMask.self2',
    caller: 'FUN_00568290',
    site: 0x0056834d,
    targetName: 'FUN_00568290',
    targetAddress: 0x00568290,
  },
  {
    id: 'nocollision.lookup',
    caller: 'FUN_00584880',
    site: 0x0058488c,
    targetName: 'FUN_0058cc40',
    targetAddress: 0x0058cc40,
  },
  {
    id: 'nocollision.setPropagate4',
    caller: 'FUN_00584880',
    site: 0x005848de,
    targetName: 'FUN_005b9a90',
    targetAddress: 0x005b9a90,
  },
  {
    id: 'nocollision.recurse',
    caller: 'FUN_00584880',
    site: 0x00584936,
    targetName: 'FUN_00584880',
    targetAddress: 0x00584880,
  },
  {
    id: 'spatial.dispatch',
    caller: 'FUN_004a4140',
    site: 0x004a4192,
    targetName: 'FUN_004a4cd0',
    targetAddress: 0x004a4cd0,
  },
]);

const SOURCE_ANCHOR_SPECS = Object.freeze([
  {
    id: 'source.worlds.modelSelection',
    key: 'worlds',
    logicalPath: 'gayax-web/src/worlds.js',
    needle: "const modelAssetId = usesRealAnchor ? 'es_portal' : 'ge_portal';",
    expectedLine: 556,
    expectedOccurrences: 1,
  },
  {
    id: 'source.worlds.routeZpid',
    key: 'worlds',
    logicalPath: 'gayax-web/src/worlds.js',
    needle: 'routeZpid: neighbor.direction.zpid ?? null,',
    expectedLine: 568,
    expectedOccurrences: 1,
  },
  {
    id: 'source.worlds.visibleFalse',
    key: 'worlds',
    logicalPath: 'gayax-web/src/worlds.js',
    needle: '      visible: false,',
    expectedLine: 580,
    expectedOccurrences: 1,
  },
  {
    id: 'source.worlds.authoritativeCanOccupy',
    key: 'worlds',
    logicalPath: 'gayax-web/src/worlds.js',
    needle: 'export function canOccupy(world, x, y, radius)',
    expectedLine: 968,
    expectedOccurrences: 1,
  },
  {
    id: 'source.renderer.modelId',
    key: 'worldRenderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    needle: 'export function resolvePortalModelId(portal)',
    expectedLine: 4015,
    expectedOccurrences: 1,
  },
  {
    id: 'source.renderer.renderData',
    key: 'worldRenderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    needle: 'export function resolvePortalRenderData(world)',
    expectedLine: 4215,
    expectedOccurrences: 1,
  },
  {
    id: 'source.renderer.renderDataFilter',
    key: 'worldRenderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    needle:
      'portal?.visible !== false && portal?.visibleInWorld !== false',
    expectedLine: 4220,
    expectedOccurrences: 3,
    occurrenceIndex: 0,
  },
  {
    id: 'source.renderer.preloadFilter',
    key: 'worldRenderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    needle:
      'portal?.visible !== false && portal?.visibleInWorld !== false',
    expectedLine: 12285,
    expectedOccurrences: 3,
    occurrenceIndex: 1,
  },
  {
    id: 'source.renderer.drawFilter',
    key: 'worldRenderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    needle:
      'portal?.visible !== false && portal?.visibleInWorld !== false',
    expectedLine: 15468,
    expectedOccurrences: 3,
    occurrenceIndex: 2,
  },
  {
    id: 'source.portalAssets.allowlist',
    key: 'portalAssets',
    logicalPath: 'gayax-web/src/portal-assets.js',
    needle:
      "export const PORTAL_ASSET_MODEL_IDS = Object.freeze(['es_portal', 'ge_portal']);",
    expectedLine: 11,
    expectedOccurrences: 1,
  },
  {
    id: 'source.server.modelRoute',
    key: 'server',
    logicalPath: 'gayax-web/src/server.js',
    needle:
      '/^\\/api\\/portal-assets\\/meshes\\/(es_portal|ge_portal)\\.json$/i.exec(route)',
    expectedLine: 814,
    expectedOccurrences: 1,
  },
  {
    id: 'source.server.textureRoute',
    key: 'server',
    logicalPath: 'gayax-web/src/server.js',
    needle:
      '/^\\/api\\/portal-assets\\/textures\\/((?:es|ge)_portal_0[01]\\.png)$/i.exec(route)',
    expectedLine: 834,
    expectedOccurrences: 1,
  },
  {
    id: 'source.importer.esPortalSpec',
    key: 'portalImporter',
    logicalPath: 'gayax-web/scripts/import-gayax-portal-assets.js',
    needle: "id: 'es_portal',",
    expectedLine: 56,
    expectedOccurrences: 1,
  },
  {
    id: 'source.importer.gePortalSpec',
    key: 'portalImporter',
    logicalPath: 'gayax-web/scripts/import-gayax-portal-assets.js',
    needle: "id: 'ge_portal',",
    expectedLine: 69,
    expectedOccurrences: 1,
  },
  {
    id: 'source.importer.archiveLimitation',
    key: 'portalImporter',
    logicalPath: 'gayax-web/scripts/import-gayax-portal-assets.js',
    needle:
      '只转换 noconvert.grs 中 es_portal/ge_portal 两个静态视觉门；el_portal、portal_1、ge_fire02 原样归档但尚未转换成可渲染模型。',
    expectedLine: 1011,
    expectedOccurrences: 1,
  },
  {
    id: 'source.sceneCollision.authority',
    key: 'sceneCollision',
    logicalPath: 'gayax-web/src/scene-collision.js',
    needle:
      "export const SCENE_COLLISION_AUTHORITY = 'candidate-diagnostic-only';",
    expectedLine: 21,
    expectedOccurrences: 1,
  },
  {
    id: 'source.sceneCollision.boundary',
    key: 'sceneCollision',
    logicalPath: 'gayax-web/src/scene-collision.js',
    needle:
      "'未接入权威移动阻挡；本模块只输出空间候选过滤后的诊断命中，明确不参与 canOccupy/moveWithCollision'",
    expectedLine: 51,
    expectedOccurrences: 1,
  },
  {
    id: 'source.environmentMesh.appCullMask',
    key: 'environmentMesh',
    logicalPath: 'gayax-web/src/environment-mesh.js',
    needle: 'export const NIF_AV_OBJECT_APP_CULLED_MASK = 0x0001;',
    expectedLine: 21,
    expectedOccurrences: 1,
  },
  {
    id: 'source.environmentMesh.propagateSkip',
    key: 'environmentMesh',
    logicalPath: 'gayax-web/src/environment-mesh.js',
    needle: 'export const NIF_PROPAGATE_SKIP_COLLISION = 4;',
    expectedLine: 29,
    expectedOccurrences: 1,
  },
  {
    id: 'source.environmentMesh.visibilityClassifier',
    key: 'environmentMesh',
    logicalPath: 'gayax-web/src/environment-mesh.js',
    needle: 'export function classifyEnvironmentShapeVisibility(shape)',
    expectedLine: 521,
    expectedOccurrences: 1,
  },
  {
    id: 'source.environmentMesh.appCulledReturn',
    key: 'environmentMesh',
    logicalPath: 'gayax-web/src/environment-mesh.js',
    needle: "    return 'ni-av-object-app-culled';",
    expectedLine: 524,
    expectedOccurrences: 1,
  },
  {
    id: 'source.environmentMesh.noMorphExcludedProductRule',
    key: 'environmentMesh',
    logicalPath: 'gayax-web/src/environment-mesh.js',
    needle: 'morphExcluded',
    expectedLine: null,
    expectedOccurrences: 0,
  },
  {
    id: 'source.environmentMesh.bitSemantics',
    key: 'environmentMesh',
    logicalPath: 'gayax-web/src/environment-mesh.js',
    needle:
      'NiAVObject flags 位 0x0001 为 m_bAppCulled，仅用于渲染可见性过滤；位 1–3 为 m_ePropagate',
    expectedLine: 1022,
    expectedOccurrences: 1,
  },
]);

const TOB_DIRECTORIES = Object.freeze([
  {
    key: 'mapTob',
    logicalPath: 'gayax-web/imports/gayax-client/map/tob',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'map',
      'tob',
    ),
  },
  {
    key: 'zoneInfo',
    logicalPath: 'gayax-web/imports/gayax-client/zone/info',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'zone',
      'info',
    ),
  },
]);

const ACTIVE_ZONE_IDS = Object.freeze([
  120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399, 410,
  499, 520, 599,
]);
const PORTAL_ANCHOR_IDS = Object.freeze([
  10101, 12001, 20101, 22001, 30101, 32001,
]);

function normalizeZoneBounds(row) {
  return {
    minX: Number(row.x_min),
    minY: Number(row.y_min),
    maxX: Number(row.x_max),
    maxY: Number(row.y_max),
  };
}

function containsXy(bounds, x, y) {
  return (
    x >= bounds.minX
    && x <= bounds.maxX
    && y >= bounds.minY
    && y <= bounds.maxY
  );
}

function stableByteList(buffer, recordLength) {
  const states = new Set();
  for (let offset = 0; offset < buffer.length; offset += recordLength) {
    states.add(buffer[offset]);
  }
  return [...states].sort((left, right) => left - right);
}

function readTobDirectory(spec) {
  const names = fs.readdirSync(spec.filePath)
    .filter((name) => name.endsWith('.tob'))
    .sort();
  const files = [];
  const buffers = [];
  const records = [];
  for (const name of names) {
    const filePath = path.join(spec.filePath, name);
    const buffer = fs.readFileSync(filePath);
    if (buffer.length % TOB_RECORD_BYTES !== 0) {
      throw new Error(`${name} is not aligned to ${TOB_RECORD_BYTES} B`);
    }
    buffers.push(buffer);
    const baseName = name.replace(/\.tob$/u, '');
    files.push(
      fileIdentity(
        buffer,
        `${spec.logicalPath}/${name}`,
        'client-tob-zone-records',
        { recordCount: buffer.length / TOB_RECORD_BYTES },
      ),
    );
    for (
      let offset = 0;
      offset < buffer.length;
      offset += TOB_RECORD_BYTES
    ) {
      records.push({
        directoryKey: spec.key,
        key: `${baseName}:${offset / TOB_RECORD_BYTES}`,
        sourceFile: name,
        fileRecordIndex: offset / TOB_RECORD_BYTES,
        offset,
        type: buffer.readUInt32LE(offset),
        typeId: buffer.readUInt16LE(offset + 4),
        flags: buffer.readUInt16LE(offset + 6),
        client: {
          x: buffer.readFloatLE(offset + 8),
          y: buffer.readFloatLE(offset + 12),
          z: buffer.readFloatLE(offset + 16),
          transformA: buffer.readFloatLE(offset + 20),
          transformB: buffer.readFloatLE(offset + 24),
          boundExtent: buffer.readFloatLE(offset + 28),
        },
        rawRecordSha256: sha256(
          buffer.subarray(offset, offset + TOB_RECORD_BYTES),
        ),
      });
    }
  }
  return {
    key: spec.key,
    logicalPath: spec.logicalPath,
    fileCount: files.length,
    bytes: files.reduce((sum, entry) => sum + entry.bytes, 0),
    recordCount: records.length,
    records,
    files,
    aggregateHash: sha256(Buffer.concat(buffers)),
    aggregateHashBasis: 'Sorted filenames; raw file bytes concatenated directly',
  };
}

function parseNoconvert(buffer) {
  return buffer
    .toString('utf8')
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const match = /^(\d+)\s+(\S+)\s+(\S+)$/u.exec(line);
      if (!match) throw new Error(`invalid noconvert line: ${line}`);
      return {
        id: Number(match[1]),
        fileName: match[2],
        normalizedFileName: match[2].toLowerCase(),
        animationMarker: match[3],
      };
    })
    .sort((left, right) => left.id - right.id);
}

function sortedGateProjection() {
  const gates = [];
  for (const [worldKey, world] of WORLDS.entries()) {
    const zoneId = Number(worldKey);
    for (const portal of world.portals) {
      gates.push({
        zoneId,
        gateId: portal.id,
        destinationZoneId: Number(portal.destinationZoneId),
        destinationName: portal.destinationName,
        routeKind: portal.routeKind,
        routeZpid: portal.routeZpid,
        routeSource: portal.routeSource,
        routeEvidence: portal.routeEvidence,
        routeDirectionId: portal.routeDirectionId,
        routeCombinedZoneMapping: portal.routeCombinedZoneMapping,
        combinedZoneBoundaryExit: portal.combinedZoneBoundaryExit,
        combinedZoneExitBand:
          portal.combinedZoneExitBand
            ? structuredClone(portal.combinedZoneExitBand)
            : null,
        combinedZoneExitBandSource: portal.combinedZoneExitBandSource,
        routeTicketRequired: portal.routeTicketRequired,
        routeTicket: structuredClone(portal.routeTicket),
        routeRuntimePolicy: portal.routeRuntimePolicy,
        x: portal.x,
        y: portal.y,
        visible: portal.visible,
        visibleInWorld: portal.visibleInWorld,
        transitionMode: portal.transitionMode,
        triggerBox: structuredClone(portal.triggerBox),
        triggerBoxes: structuredClone(portal.triggerBoxes),
        triggerBoxWorld: structuredClone(portal.triggerBoxWorld),
        triggerBoxOriginalLocal:
          portal.triggerBoxOriginalLocal
            ? structuredClone(portal.triggerBoxOriginalLocal)
            : null,
        triggerBoxAdjusted: portal.triggerBoxAdjusted,
        triggerBoxClampDelta:
          portal.triggerBoxClampDelta
            ? structuredClone(portal.triggerBoxClampDelta)
            : null,
        exactAnchor: Boolean(portal.exactAnchor),
        preferredAnchor: Boolean(portal.preferredAnchor),
        anchorPortalId: portal.anchorPortalId,
        anchorPortalCoordinates:
          portal.anchorPortalCoordinates
            ? structuredClone(portal.anchorPortalCoordinates)
            : null,
        anchorPortalSource: portal.anchorPortalSource,
        portalAnchorUsedForTransition: portal.portalAnchorUsedForTransition,
        positionSource: portal.positionSource,
        modelAssetId: portal.modelAssetId,
        modelSelectionSource: portal.modelSelectionSource,
        animationStatus: portal.animationStatus,
        originalJoinStatus: portal.originalJoinStatus,
      });
    }
  }
  gates.sort((left, right) => (
    left.zoneId - right.zoneId
    || left.destinationZoneId - right.destinationZoneId
  ));
  return gates.map((gate, index) => ({
    code: `G${String(index + 1).padStart(2, '0')}`,
    ...gate,
  }));
}

function tobToGateMatches(activeZoningPoints, gates) {
  const matches = [];
  for (const zoningPoint of activeZoningPoints) {
    for (const gate of gates) {
      if (
        gate.zoneId === Number(zoningPoint.ZoneID)
        && gate.destinationZoneId === Number(zoningPoint.ToZoneID)
        && gate.routeZpid === Number(zoningPoint.ZPID)
      ) {
        matches.push({
          gateCode: gate.code,
          gateId: gate.gateId,
          zoneId: gate.zoneId,
          destinationZoneId: gate.destinationZoneId,
          routeZpid: gate.routeZpid,
          zoningPointPhysicalIndex: zoningPoint.physicalIndex,
          zoningPointZoneId: Number(zoningPoint.ZoneID),
          zoningPointToZoneId: Number(zoningPoint.ToZoneID),
        });
      }
    }
  }
  return matches.sort((left, right) => (
    left.gateCode.localeCompare(right.gateCode)
    || left.zoningPointPhysicalIndex - right.zoningPointPhysicalIndex
  ));
}

export function buildNifEvidence(modelSpec, buffer) {
  const parsed = parseNif(buffer, {
    extraBlockTypes: [
      ...ENVIRONMENT_EXTRA_BLOCK_TYPES,
      ...NIF_MAGIC_BLOCK_TYPES,
    ],
    parsedExtraBlockTypes: [
      ...ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
      ...NIF_MAGIC_PARSED_BLOCK_TYPES,
    ],
  });
  const sceneShapes = [
    ...new Map(
      collectSceneLods(parsed)
        .flatMap((lod) => lod.shapes)
        .map((shape) => [shape.blockIndex, shape]),
    ).values(),
  ].sort((left, right) => left.blockIndex - right.blockIndex);
  const shapeClassifications = sceneShapes.map((shape) => {
    const collision = describeEnvironmentShapeCollision(shape);
    const controllerType = parsed.blocks[shape.controllerRef]?.type ?? null;
    const morphExcluded = Boolean(
      collision.ancestorNocollision
      && controllerType === 'NiGeomMorpherController',
    );
    return {
      shape,
      collision,
      controllerType,
      morphExcluded,
      survivingProjection: !collision.appCulled && !morphExcluded,
    };
  });
  const projectionShapes = shapeClassifications
    .filter((entry) => entry.survivingProjection)
    .map((entry) => entry.shape);
  const appCulledShapes = shapeClassifications
    .filter((entry) => entry.collision.appCulled)
    .map((entry) => entry.shape);
  const morphShapes = shapeClassifications.filter(
    (entry) => entry.morphExcluded,
  );
  const collisionShapes = shapeClassifications
    .filter((entry) => (
      entry.collision.collisionEligible
      && entry.shape.geometry.triangleCount > 0
    ))
    .map((entry) => entry.shape);
  const localBounds = mergeGeometryBounds(
    projectionShapes.map((shape) => (
      computeGeometryBounds(Array.from(shape.geometry.positions))
    )),
  );
  const sceneBounds = mergeGeometryBounds(
    projectionShapes.map((shape) => {
      const positions = Array.from(shape.geometry.positions);
      const transformed = [];
      for (let index = 0; index + 2 < positions.length; index += 3) {
        transformed.push(
          ...transformPoint(
            shape.worldMatrix,
            positions.slice(index, index + 3),
          ),
        );
      }
      return computeGeometryBounds(transformed);
    }),
  );
  const webBounds = {
    min: roundPoint(
      [
        sceneBounds.min[0],
        sceneBounds.min[2],
        -sceneBounds.max[1],
      ],
      6,
    ),
    max: roundPoint(
      [
        sceneBounds.max[0],
        sceneBounds.max[2],
        -sceneBounds.min[1],
      ],
      6,
    ),
  };
  const textureBindings = parsed.sourceTextures.map((source) => {
    const externalFileName = source.sourceFileName
      ? source.sourceFileName
        .replaceAll('\\', '/')
        .split('/')
        .pop()
        .replace(/\.[^.]+$/u, '.png')
        .toLowerCase()
      : null;
    return {
      blockIndex: source.index,
      sourceFileName: source.sourceFileName ?? null,
      externalPng: externalFileName,
      embeddedPixelDataRef:
        source.pixelDataRef === -1 ? null : source.pixelDataRef,
    };
  });
  const particleSystems = projectionShapes
    .filter((shape) => shape.geometry.particleSystem)
    .map((shape) => {
      const shapeBlock = parsed.blocks[shape.blockIndex];
      const dataBlock = parsed.blocks[shapeBlock.dataRef];
      const dataPayload = rawBlockPayload(buffer, dataBlock);
      return {
        shapeBlockIndex: shape.blockIndex,
        shapeType: shapeBlock.type,
        shapeFlags: shapeBlock.flags,
        controllerBlockIndex: shape.controllerRef,
        controllerType:
          parsed.blocks[shape.controllerRef]?.type ?? null,
        kind: shape.geometry.particleSystem.kind,
        particleRadius: shape.geometry.particleSystem.particleRadius,
        activeParticleCount:
          shape.geometry.particleSystem.activeParticleCount,
        slotCount: shape.geometry.vertexCount,
        hasSizes: Boolean(shape.geometry.particleSystem.sizes),
        hasRotations: Boolean(shape.geometry.particleSystem.rotations),
        dataBlockIndex: dataBlock.index,
        dataPayloadBytes: dataPayload.length,
        dataPayloadSha256: sha256(dataPayload),
        fullArraysSerialized: false,
      };
    });

  const keyframeEntries = [];
  const uvControllerEntries = [];
  const particleControllerEntries = [];
  const particleGrowFadeEntries = [];
  const pixelDataEntries = [];
  const flipControllerEntries = [];
  const morphControllers = [];
  const morphDataEntries = [];

  for (const block of parsed.blocks) {
    if (![
      'NiKeyframeData',
      'NiUVController',
      'NiParticleSystemController',
      'NiParticleGrowFade',
      'NiPixelData',
      'NiFlipController',
      'NiGeomMorpherController',
      'NiMorphData',
    ].includes(block.type)) {
      continue;
    }
    const payload = rawBlockPayload(buffer, block);
    if (block.type === 'NiKeyframeData') {
      const decoded = parseKeyframeDataPayload(payload);
      const controller = parsed.blocks.find((candidate) => (
        candidate.type === 'NiKeyframeController'
        && candidate.dataRef === block.index
      ));
      const controllerPayload = controller
        ? rawBlockPayload(buffer, controller)
        : Buffer.alloc(0);
      const translationTimes = decoded.translationKeys.map((key) => key.time);
      const firstTranslation = decoded.translationKeys[0] ?? null;
      keyframeEntries.push({
        dataBlockIndex: block.index,
        controllerBlockIndex: controller?.index ?? null,
        controllerPayloadBytes: controllerPayload.length,
        controllerPayloadSha256: sha256(controllerPayload),
        controller: controller
          ? {
              nextControllerRef: controller.nextControllerRef,
              flags: controller.flags,
              frequency: controller.frequency,
              startTime: controller.startTime,
              endTime: controller.endTime,
              targetRef: controller.targetRef,
              dataRef: controller.dataRef,
            }
          : null,
        payloadBytes: decoded.payloadBytes,
        payloadSha256: decoded.payloadSha256,
        consumedBytes: decoded.consumedBytes,
        trailingBytes: decoded.trailingBytes,
        rotationKeyCount: decoded.rotationKeyCount,
        rotationType: decoded.rotationType,
        rotationKeys: decoded.rotationKeys.map((key) => ({
          index: key.index,
          time: key.time,
          quaternionWxyz: roundArray(key.quaternionWxyz, 9),
        })),
        translationKeyCount: decoded.translationKeyCount,
        translationType: decoded.translationType,
        translationTimeRange: translationTimes.length
          ? [translationTimes[0], translationTimes.at(-1)]
          : null,
        translationFirst: decoded.translationKeys.length
          ? {
              index: decoded.translationKeys[0].index,
              time: decoded.translationKeys[0].time,
              value: roundArray(decoded.translationKeys[0].value, 9),
            }
          : null,
        translationLast: decoded.translationKeys.length
          ? {
              index: decoded.translationKeys.at(-1).index,
              time: decoded.translationKeys.at(-1).time,
              value: roundArray(decoded.translationKeys.at(-1).value, 9),
            }
          : null,
        translationValuesConstant: decoded.translationKeys.length === 0
          ? null
          : decoded.translationKeys.every((key) => (
            isDeepStrictEqual(key.value, firstTranslation.value)
          )),
        scaleKeyCount: decoded.scaleKeyCount,
        scaleType: decoded.scaleType,
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
      });
    } else if (block.type === 'NiUVController') {
      const dataBlock = parsed.blocks[block.dataRef] ?? null;
      const dataPayload = dataBlock
        ? rawBlockPayload(buffer, dataBlock)
        : Buffer.alloc(0);
      uvControllerEntries.push({
        controllerBlockIndex: block.index,
        dataBlockIndex: dataBlock?.index ?? null,
        controllerPayloadBytes: payload.length,
        controllerPayloadSha256: sha256(payload),
        controller: {
          nextControllerRef: block.nextControllerRef,
          flags: block.flags,
          frequency: block.frequency,
          phase: block.phase,
          startTime: block.startTime,
          endTime: block.endTime,
          targetRef: block.targetRef,
          uvFlags: block.uvFlags,
          dataRef: block.dataRef,
        },
        dataPayloadBytes: dataPayload.length,
        dataPayloadSha256: sha256(dataPayload),
        keyGroupCount: dataBlock?.keyGroupCount ?? null,
        nonEmptyKeyGroupCount: dataBlock?.nonEmptyKeyGroupCount ?? null,
        totalKeyCount: dataBlock?.totalKeyCount ?? null,
        keyGroups: (dataBlock?.keyGroups ?? []).map((group) => ({
          index: group.index,
          numKeys: group.numKeys,
          interpolation: group.interpolation,
          interpolationKind: group.numKeys > 0
            ? group.interpolationKind
            : null,
          values: group.values.map((row) => roundArray(row, 9)),
        })),
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
      });
    } else if (block.type === 'NiParticleSystemController') {
      const decodedHeader = parseParticleSystemControllerPayload(payload);
      const target = parsed.blocks[decodedHeader.header.targetRef] ?? null;
      const dataBlock = target?.dataRef === undefined
        ? null
        : (parsed.blocks[target.dataRef] ?? null);
      const initialPositions = dataBlock?.positions?.length
        ? dataBlock.positions
        : null;
      const state = parseParticleStateTailPayload(payload, {
        initialPositions,
        activeParticleCount: dataBlock?.particleSystem
          ?.activeParticleCount ?? null,
      });
      particleControllerEntries.push({
        blockIndex: block.index,
        targetBlockIndex: decodedHeader.header.targetRef,
        targetType: target?.type ?? null,
        dataBlockIndex: dataBlock?.index ?? null,
        dataSlotCount: dataBlock?.vertexCount ?? null,
        dataActiveCount:
          dataBlock?.particleSystem?.activeParticleCount ?? null,
        ...state,
      });
    } else if (block.type === 'NiParticleGrowFade') {
      particleGrowFadeEntries.push({
        blockIndex: block.index,
        ...parseParticleGrowFadePayload(payload),
      });
    } else if (block.type === 'NiPixelData') {
      pixelDataEntries.push({
        blockIndex: block.index,
        ...parseNiPixelDataPayload(payload),
      });
    } else if (block.type === 'NiFlipController') {
      flipControllerEntries.push({
        blockIndex: block.index,
        controllerPayloadBytes: payload.length,
        controllerPayloadSha256: sha256(payload),
        controller: {
          nextControllerRef: block.nextControllerRef,
          flags: block.flags,
          frequency: block.frequency,
          phase: block.phase,
          startTime: block.startTime,
          endTime: block.endTime,
          targetRef: block.targetRef,
          textureSlot: block.textureSlot,
          delta: block.delta,
          sourceCount: block.sourceCount,
          textureRefs: [...block.textureRefs],
        },
        resolvedSourceTextures: [...new Set(block.textureRefs)]
          .map((ref) => parsed.blocks[ref])
          .filter(Boolean)
          .map((source) => ({
            blockIndex: source.index,
            pixelDataRef: source.pixelDataRef,
          })),
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
      });
    } else if (block.type === 'NiGeomMorpherController') {
      const dataBlock = parsed.blocks[block.dataRef] ?? null;
      morphControllers.push({
        blockIndex: block.index,
        targetBlockIndex: block.targetRef,
        dataBlockIndex: block.dataRef,
        payloadBytes: payload.length,
        payloadSha256: sha256(payload),
        nextControllerRef: block.nextControllerRef,
        flags: block.flags,
        frequency: block.frequency,
        startTime: block.startTime,
        endTime: block.endTime,
        alwaysUpdate: block.alwaysUpdate,
        data: dataBlock
          ? {
              morphCount: dataBlock.morphCount,
              vertexCount: dataBlock.vertexCount,
              relativeTargets: dataBlock.relativeTargets,
              totalKeyCount: dataBlock.totalKeyCount,
              keyTimes: dataBlock.morphs[2]?.keys.map((key) => key.time)
                ?? [],
              keyValues: dataBlock.morphs[2]?.keys.map((key) => key.value)
                ?? [],
            }
          : null,
      });
    } else if (block.type === 'NiMorphData') {
      morphDataEntries.push({
        blockIndex: block.index,
        payloadBytes: payload.length,
        payloadSha256: sha256(payload),
        morphCount: block.morphCount,
        vertexCount: block.vertexCount,
        relativeTargets: block.relativeTargets,
        totalKeyCount: block.totalKeyCount,
        keyTimes: block.morphs[2]?.keys.map((key) => key.time) ?? [],
        keyValues: block.morphs[2]?.keys.map((key) => key.value) ?? [],
      });
    }
  }

  const morphControllerTargets = morphControllers.map(
    (entry) => entry.targetBlockIndex,
  );
  const morphUniform = morphControllers.every((entry) => (
    entry.flags === 12
    && entry.frequency === 1
    && entry.startTime === 0
    && entry.endTime === 0.3333333432674408
    && entry.alwaysUpdate === false
    && entry.nextControllerRef === -1
  ));
  const morphDataUniform = morphDataEntries.every((entry) => (
    entry.payloadBytes === 425
    && entry.morphCount === 3
    && entry.vertexCount === 10
    && entry.relativeTargets === true
    && entry.totalKeyCount === 2
    && sameArray(entry.keyTimes, [0, 0.3333333432674408])
    && sameArray(entry.keyValues, [0, 1])
  ));
  const morphShapeBit0ClearCount = morphShapes.filter((entry) => (
    (Number(entry.shape.flags) & 1) === 0
  )).length;

  return {
    model: {
      id: modelSpec.id,
      fileName: modelSpec.fileName,
      bytes: buffer.length,
      sha256: sha256(buffer),
      parser: {
        version: parsed.format.version,
        format: parsed.format.header,
        blockCount: parsed.blockCount,
        declaredBlockCount: parsed.format.blockCount,
        shapeBlockCount: parsed.shapes.length,
        sceneShapeCount: sceneShapes.length,
        lodCount: collectSceneLods(parsed).length,
        typeCounts: parsed.typeCounts,
      },
      visibility: {
        survivingShapeBlockIndexes:
          projectionShapes.map((shape) => shape.blockIndex),
        survivingShapeCount: projectionShapes.length,
        appCulledShapeBlockIndexes:
          appCulledShapes.map((shape) => shape.blockIndex),
        appCulledShapeCount: appCulledShapes.length,
        morphExcludedShapeBlockIndexes:
          morphShapes.map((entry) => entry.shape.blockIndex),
        morphExcludedShapeCount: morphShapes.length,
        morphExcludedShapeFlags: [
          ...new Set(morphShapes.map((entry) => entry.shape.flags)),
        ].sort((left, right) => left - right),
        morphExcludedShapesWithBit0ClearCount: morphShapeBit0ClearCount,
        projectionRule:
          'surviving = !(flags&1) && !(ancestorNocollision && controllerType===NiGeomMorpherController)',
        projectionBoundary:
          'morphExcluded 为验证侧静态投影规则，不是原版运行态不可见证明；el_portal 39 个 morph shapes 的 bit0 均为 0。',
        originalRuntimeVisibility: null,
        runtimeVisibilityStatus: 'open',
      },
      collisionCandidates: {
        blockIndexes: collisionShapes.map((shape) => shape.blockIndex),
        count: collisionShapes.length,
        triangleCount: collisionShapes.reduce(
          (sum, shape) => sum + shape.geometry.triangleCount,
          0,
        ),
        vertexCount: collisionShapes.reduce(
          (sum, shape) => sum + shape.geometry.vertexCount,
          0,
        ),
        rule:
          'describeEnvironmentShapeCollision(shape).collisionEligible && geometry.triangleCount > 0',
        authorityBoundary:
          'diagnostic-candidate-only; not authoritative collision registration',
      },
      textures: {
        bindings: textureBindings,
        externalPngs: [
          ...new Set(
            textureBindings
              .map((binding) => binding.externalPng)
              .filter(Boolean),
          ),
        ].sort(),
        embeddedPixelDataRefs: textureBindings
          .map((binding) => binding.embeddedPixelDataRef)
          .filter((value) => Number.isInteger(value))
          .sort((left, right) => left - right),
        texturedShapeBlockIndexes: sceneShapes
          .filter((shape) => shape.textureInfo.slots.length > 0)
          .map((shape) => shape.blockIndex),
      },
      bounds: {
        local: roundBounds(localBounds, 6),
        scene: roundBounds(sceneBounds, 6),
        web: webBounds,
        coordinateProjection: 'web=(scene.x, scene.z, -scene.y)',
      },
      particleSystems,
      morphProjectionCorrection: {
        productEnvironmentMeshContainsMorphExcludedRule: false,
        sharedMorphShapeCount: morphShapes.length,
        sharedMorphShapesWithBit0ClearCount: morphShapeBit0ClearCount,
        originalRuntimeVisibility: null,
        runtimeVisibilityStatus: 'open',
      },
      payloads: {
        keyframes: keyframeEntries,
        uvControllers: uvControllerEntries,
        particleSystemControllers: particleControllerEntries,
        particleGrowFades: particleGrowFadeEntries,
        pixelData: pixelDataEntries,
        flipControllers: flipControllerEntries,
        morphControllers: {
          count: morphControllers.length,
          controllerBlockIndexes: morphControllers.map((entry) => entry.blockIndex),
          dataBlockIndexes: morphControllers.map((entry) => entry.dataBlockIndex),
          targetShapeBlockIndexes: morphControllerTargets,
          allControllersUniform: morphUniform,
          uniqueControllerSummary: morphControllers.length
            ? {
                nextControllerRef: -1,
                flags: 12,
                frequency: 1,
                startTime: 0,
                endTime: 0.3333333432674408,
                alwaysUpdate: false,
              }
            : null,
          firstController: morphControllers[0] ?? null,
          lastController: morphControllers.at(-1) ?? null,
          dataCount: morphDataEntries.length,
          allDataUniform: morphDataUniform,
          payloadBytesPerData: [...new Set(
            morphDataEntries.map((entry) => entry.payloadBytes),
          )],
          dataAggregateSha256: sha256(Buffer.concat(
            morphDataEntries.map((entry) => {
              const block = parsed.blocks[entry.blockIndex];
              return rawBlockPayload(buffer, block);
            }),
          )),
          controllerAggregateSha256: sha256(Buffer.concat(
            morphControllers.map((entry) => {
              const block = parsed.blocks[entry.blockIndex];
              return rawBlockPayload(buffer, block);
            }),
          )),
          dataPayloadSha256s: morphDataEntries.map(
            (entry) => entry.payloadSha256,
          ),
          keyTimes: [0, 0.3333333432674408],
          keyValues: [0, 1],
          runtimeEvaluationObserved: null,
          runtimeStatus: 'open',
        },
      },
      staticAnimationSummary: {
        kinds: [
          keyframeEntries.length ? 'NiKeyframeController/NiKeyframeData' : null,
          uvControllerEntries.length ? 'NiUVController/NiUVData' : null,
          particleControllerEntries.length
            ? 'NiParticleSystemController/NiRotatingParticlesData'
            : null,
          particleGrowFadeEntries.length ? 'NiParticleGrowFade' : null,
          flipControllerEntries.length ? 'NiFlipController' : null,
          morphControllers.length ? 'NiGeomMorpherController/NiMorphData' : null,
          pixelDataEntries.length ? 'NiPixelData' : null,
        ].filter(Boolean),
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
      },
    },
    analysis: {
      parsed,
      sceneShapes,
      projectionShapes,
      appCulledShapes,
      morphShapes,
      collisionShapes,
    },
  };
}

const APP_CULL_SCAN_SPECS = Object.freeze([
  {
    id: 'readBit0',
    label: 'test byte [reg+0x14],1',
    pattern: [0xf6, [0x40, 0x47], 0x14, 0x01],
    expectedCount: 13,
  },
  {
    id: 'orBit0',
    label: 'or byte [reg+0x14],1',
    pattern: [0x80, [0x48, 0x4f], 0x14, 0x01],
    expectedCount: 44,
  },
  {
    id: 'clearWordBit0',
    label: 'and word [reg+0x14],0xfffe',
    pattern: [0x66, 0x81, [0x60, 0x67], 0x14, 0xfe, 0xff],
    expectedCount: 37,
  },
  {
    id: 'clearByteBit0',
    label: 'and byte [reg+0x14],0xfe',
    pattern: [0x80, [0x60, 0x67], 0x14, 0xfe],
    expectedCount: 5,
  },
  {
    id: 'directByteWriteOne',
    label: 'mov byte [reg+0x14],1',
    pattern: [0xc6, [0x40, 0x47], 0x14, 0x01],
    expectedCount: 7,
  },
]);

export async function buildOriginalEvidence() {
  const recorder = createRecorder();
  const canonicalBuffers = new Map();
  const canonicalArtifacts = [];
  const canonicalByKey = new Map();
  for (const spec of CANONICAL_INPUT_SPECS) {
    const buffer = fs.readFileSync(spec.filePath);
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
    canonicalBuffers.set(spec.key, buffer);
    canonicalArtifacts.push(artifact);
    canonicalByKey.set(spec.key, { buffer, artifact, spec });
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
    workspaceArtifacts.push(snapshot.meta);
    workspaceByKey.set(spec.key, snapshot);
    recorder.check(
      `evidence.workspace.${spec.key}.nonEmpty`,
      'workspace-inputs',
      `${spec.logicalPath} 非空`,
      snapshot.buffer.length > 0,
      true,
    );
    recorder.check(
      `evidence.workspace.${spec.key}.snapshotScope`,
      'workspace-inputs',
      `${spec.logicalPath} 快照边界`,
      snapshot.meta.snapshotScope,
      'observed-current-working-tree',
    );
    recorder.check(
      `evidence.workspace.${spec.key}.notClaimedFrozen`,
      'workspace-inputs',
      `${spec.logicalPath} 不宣称全局冻结`,
      snapshot.meta.claimedGloballyFrozen,
      false,
    );
  }

  const sourceAnchors = SOURCE_ANCHOR_SPECS.map((spec) => {
    const snapshot = workspaceByKey.get(spec.key);
    if (!snapshot) throw new Error(`missing workspace snapshot: ${spec.key}`);
    const positions = occurrencesForNeedle(snapshot.text, spec.needle);
    const occurrenceIndex = spec.occurrenceIndex ?? 0;
    const selected = positions[occurrenceIndex] ?? null;
    const line = selected === null
      ? null
      : snapshot.text.slice(0, selected).split('\n').length;
    const anchor = {
      id: spec.id,
      path: spec.logicalPath,
      needle: spec.needle,
      expectedOccurrences: spec.expectedOccurrences,
      actualOccurrences: positions.length,
      occurrenceIndex,
      line,
      expectedLine: spec.expectedLine,
      fileSha256: snapshot.meta.sha256,
      snapshotScope: snapshot.meta.snapshotScope,
      claimedGloballyFrozen: snapshot.meta.claimedGloballyFrozen,
    };
    recorder.check(
      `evidence.${spec.id}.occurrences`,
      'source-anchors',
      `${spec.id} 出现次数`,
      anchor.actualOccurrences,
      spec.expectedOccurrences,
    );
    recorder.check(
      `evidence.${spec.id}.line`,
      'source-anchors',
      `${spec.id} 行号`,
      anchor.line,
      spec.expectedLine,
    );
    return anchor;
  });

  const zoned = canonicalBuffers.get('zoned');
  const client = canonicalBuffers.get('clientBin');
  const zonedElf = parseElf32(zoned);
  const clientPe = parsePe32(client);
  const zonedLoadCount = zonedElf.programHeaders.filter(
    (header) => header.type === 1,
  ).length;
  recorder.check(
    'evidence.elf.header',
    'binary',
    'zoned ELF32 头',
    {
      magic: zoned.subarray(0, 4).toString('hex'),
      class: zoned[4],
      data: zoned[5],
      machine: zoned.readUInt16LE(18),
      loadSegmentCount: zonedLoadCount,
      symbolCountPositive: zonedElf.symbolCount > 0,
    },
    {
      magic: '7f454c46',
      class: 1,
      data: 1,
      machine: 3,
      loadSegmentCount: 2,
      symbolCountPositive: true,
    },
  );

  const zonedFunctions = ZONED_FUNCTION_SPECS.map((spec) => {
    const matches = zonedElf.symbols.filter((symbol) => (
      symbol.name === spec.name
      && symbol.value === spec.address
      && symbol.size === spec.size
    ));
    const fileOffset = zonedElf.virtualAddressToFileOffset(
      spec.address,
      spec.size,
    );
    const bytes = zoned.subarray(fileOffset, fileOffset + spec.size);
    const entry = {
      name: spec.name,
      address: hex(spec.address),
      virtualAddress: spec.address,
      size: bytes.length,
      fileOffset,
      sha256: sha256(bytes),
      symbolMatchCount: matches.length,
    };
    recorder.check(
      `evidence.elf.function.${spec.name}.symbol`,
      'binary',
      `${spec.name} ELF 符号唯一`,
      entry.symbolMatchCount,
      1,
    );
    recorder.check(
      `evidence.elf.function.${spec.name}.size`,
      'binary',
      `${spec.name} 字节数`,
      entry.size,
      spec.size,
    );
    recorder.check(
      `evidence.elf.function.${spec.name}.sha256`,
      'binary',
      `${spec.name} SHA-256`,
      entry.sha256,
      spec.sha256,
    );
    return entry;
  });

  const zonedCallEdges = ZONED_CALL_SPECS.map((spec) => {
    const directCall = readDirectCall(zoned, zonedElf, spec.site);
    const symbols = zonedElf.symbols.filter(
      (symbol) => symbol.value === spec.targetAddress,
    );
    const edge = {
      id: spec.id,
      caller: spec.caller,
      targetName: spec.targetName,
      callSite: directCall.siteHex,
      fileOffset: directCall.fileOffset,
      bytesHex: directCall.bytesHex,
      opcode: `0x${directCall.opcode.toString(16).padStart(2, '0')}`,
      target: directCall.targetHex,
      targetSymbolNames: symbols.map((symbol) => symbol.name).sort(),
    };
    recorder.check(
      `evidence.zoned.call.${spec.id}.opcode`,
      'binary',
      `${spec.id} 为直接 e8 call`,
      edge.opcode,
      '0xe8',
    );
    recorder.check(
      `evidence.zoned.call.${spec.id}.target`,
      'binary',
      `${spec.id} 直接调用目标`,
      edge.target,
      hex(spec.targetAddress),
    );
    return edge;
  });

  const numberCallEdges = ZONED_NUMBER_CALL_SPECS.map((spec) => {
    const directCall = readDirectCall(zoned, zonedElf, spec.site);
    const symbols = zonedElf.symbols.filter(
      (symbol) => symbol.value === spec.targetAddress,
    );
    const edge = {
      id: spec.id,
      caller: 'number',
      targetName: spec.targetName,
      callSite: directCall.siteHex,
      fileOffset: directCall.fileOffset,
      bytesHex: directCall.bytesHex,
      target: directCall.targetHex,
      targetSymbolNames: symbols.map((symbol) => symbol.name).sort(),
    };
    recorder.check(
      `evidence.zoned.numberCall.${spec.id}.opcode`,
      'binary',
      `${spec.id} 为直接 e8 call`,
      directCall.opcode,
      0xe8,
    );
    recorder.check(
      `evidence.zoned.numberCall.${spec.id}.target`,
      'binary',
      `${spec.id} 直接调用目标`,
      edge.target,
      hex(spec.targetAddress),
    );
    return edge;
  });

  const zonedAnchors = ZONED_ANCHOR_SPECS.map((spec) => {
    const expectedLength = spec.bytes.length / 2;
    const fileOffset = zonedElf.virtualAddressToFileOffset(
      spec.address,
      expectedLength,
    );
    const bytesHex = zoned
      .subarray(fileOffset, fileOffset + expectedLength)
      .toString('hex');
    const anchor = {
      id: spec.id,
      address: hex(spec.address),
      fileOffset,
      bytesHex,
      expectedBytesHex: spec.bytes,
    };
    recorder.check(
      `evidence.zoned.anchor.${spec.id}`,
      'binary',
      `${spec.id} 原始字节锚点`,
      bytesHex,
      spec.bytes,
    );
    return anchor;
  });

  const numberDoubleOffset = zonedElf.virtualAddressToFileOffset(
    NUMBER_DOUBLE_CONSTANT_ADDRESS,
    8,
  );
  const numberDoubleBytesHex = zoned
    .subarray(numberDoubleOffset, numberDoubleOffset + 8)
    .toString('hex');
  const numberDoubleValue = zoned.readDoubleLE(numberDoubleOffset);
  recorder.check(
    'evidence.zoned.numberDoubleConstant',
    'binary',
    'number() 2^31 double 常量',
    {
      bytesHex: numberDoubleBytesHex,
      value: numberDoubleValue,
    },
    {
      bytesHex: '000000000000e041',
      value: 2 ** 31,
    },
  );

  const teleportConstantOffset = zonedElf.virtualAddressToFileOffset(
    TELEPORT_FLOAT_CONSTANT_ADDRESS,
    8,
  );
  const teleportConstantBytes = zoned
    .subarray(teleportConstantOffset, teleportConstantOffset + 8);
  const teleportConstant = {
    address: hex(TELEPORT_FLOAT_CONSTANT_ADDRESS),
    fileOffset: teleportConstantOffset,
    bytesHex: teleportConstantBytes.toString('hex'),
    values: [
      teleportConstantBytes.readFloatLE(0),
      teleportConstantBytes.readFloatLE(4),
    ],
  };
  recorder.check(
    'evidence.zoned.teleportConstant.bytes',
    'binary',
    'teleport 常量 0.1f/10f 原始字节',
    teleportConstant.bytesHex,
    'cdcccc3d00002041',
  );
  recorder.check(
    'evidence.zoned.teleportConstant.values',
    'binary',
    'teleport 常量数字值',
    teleportConstant.values,
    [0.10000000149011612, 10],
  );

  const numberRangeFixtures = [
    { first: 5, second: 15, randomSample: 0 },
    { first: 5, second: 15, randomSample: 1_073_741_824 },
    { first: 5, second: 15, randomSample: 2 ** 31 - 1 },
    { first: 15, second: 5, randomSample: 1_234_567_890 },
    { first: -5, second: -1, randomSample: 1 },
    { first: -5, second: -1, randomSample: 1_000_000_000 },
    { first: -5, second: -1, randomSample: 2 ** 31 - 1 },
  ].map((fixture) => ({
    ...fixture,
    value: evaluateNumberRange(
      fixture.first,
      fixture.second,
      fixture.randomSample,
    ),
  }));
  recorder.check(
    'evidence.zoned.numberRange.fixtures',
    'binary',
    'number() 正/反序/负数区间的静态截断夹具',
    numberRangeFixtures.map((fixture) => [
      fixture.first,
      fixture.second,
      fixture.randomSample,
      fixture.value,
    ]),
    [
      [5, 15, 0, 5],
      [5, 15, 1_073_741_824, 10],
      [5, 15, 2 ** 31 - 1, 15],
      [15, 5, 1_234_567_890, 11],
      [-5, -1, 1, -5],
      [-5, -1, 1_000_000_000, -3],
      [-5, -1, 2 ** 31 - 1, -1],
    ],
  );

  const teleportLandingFixtures = [
    {
      radius: 5,
      area: 15,
      distanceSample: 0,
      angleSample: 0,
    },
    {
      radius: 5,
      area: 15,
      distanceSample: 2 ** 31 - 1,
      angleSample: 2 ** 31 - 1,
    },
  ].map((fixture) => ({
    ...fixture,
    result: computeTeleportLanding(fixture),
  }));
  recorder.check(
    'evidence.zoned.teleportLanding.fixtures',
    'binary',
    'distance/angle 区间与 0.1f/10f 落点公式夹具',
    teleportLandingFixtures.map((fixture) => ({
      radius: fixture.radius,
      area: fixture.area,
      distanceSample: fixture.distanceSample,
      angleSample: fixture.angleSample,
      distanceRaw: fixture.result.distanceRaw,
      angleRaw: fixture.result.angleRaw,
      scale: fixture.result.scale,
      z: fixture.result.offset.z,
      x: roundNumber(fixture.result.offset.x, 9),
      y: roundNumber(fixture.result.offset.y, 9),
    })),
    [
      {
        radius: 5,
        area: 15,
        distanceSample: 0,
        angleSample: 0,
        distanceRaw: 5,
        angleRaw: 0,
        scale: 0.10000000149011612,
        z: 10,
        x: 0,
        y: 0.500000007,
      },
      {
        radius: 5,
        area: 15,
        distanceSample: 2 ** 31 - 1,
        angleSample: 2 ** 31 - 1,
        distanceRaw: 15,
        angleRaw: 628,
        scale: 0.10000000149011612,
        z: 10,
        x: roundNumber(
          (15 * Math.fround(0.1)) * Math.sin(628 * Math.fround(0.1)),
          9,
        ),
        y: roundNumber(
          (15 * Math.fround(0.1)) * Math.cos(628 * Math.fround(0.1)),
          9,
        ),
      },
    ],
  );

  const teleportGateFixtures = [
    {
      name: 'pass',
      input: {
        spawnFound: true,
        spawnState: 3,
        recordKind: 7,
        recordFlags: 0,
        eventType: 0x0e,
        portalId: 10101,
      },
    },
    {
      name: 'reject-all',
      input: {
        spawnFound: false,
        spawnState: 0,
        recordKind: 4,
        recordFlags: 0x200,
        eventType: 0x0f,
        portalId: 0,
      },
    },
  ].map((fixture) => ({
    name: fixture.name,
    result: evaluateTeleportGates(fixture.input),
  }));
  recorder.check(
    'evidence.zoned.teleportGates.fixtures',
    'binary',
    'do_event_teleport 静态拒绝/通过门控夹具',
    teleportGateFixtures.map((fixture) => ({
      name: fixture.name,
      allowed: fixture.result.allowed,
      portalId: fixture.result.portalId,
      failedGates: fixture.result.failedGates,
    })),
    [
      { name: 'pass', allowed: true, portalId: 10101, failedGates: [] },
      {
        name: 'reject-all',
        allowed: false,
        portalId: null,
        failedGates: [
          'spawnFound',
          'spawnStateMask',
          'recordKindNotExcluded',
          'recordFlag200Clear',
          'eventTypeTeleport',
          'portalIdNonZero16Bit',
        ],
      },
    ],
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

  const clientFunctions = CLIENT_FUNCTION_SPECS.map((spec) => {
    const fileOffset = clientPe.virtualAddressToFileOffset(
      spec.address,
      spec.size,
    );
    const bytes = client.subarray(fileOffset, fileOffset + spec.size);
    const entry = {
      name: spec.name,
      address: hex(spec.address),
      virtualAddress: spec.address,
      size: bytes.length,
      fileOffset,
      sha256: sha256(bytes),
    };
    recorder.check(
      `evidence.pe.function.${spec.name}.size`,
      'binary',
      `${spec.name} 字节数`,
      entry.size,
      spec.size,
    );
    recorder.check(
      `evidence.pe.function.${spec.name}.sha256`,
      'binary',
      `${spec.name} SHA-256`,
      entry.sha256,
      spec.sha256,
    );
    return entry;
  });

  const clientAnchors = CLIENT_ANCHOR_SPECS.map((spec) => {
    const expectedBytes = Buffer.from(spec.bytes, 'hex');
    const fileOffset = clientPe.virtualAddressToFileOffset(
      spec.address,
      expectedBytes.length,
    );
    const bytesHex = client
      .subarray(fileOffset, fileOffset + expectedBytes.length)
      .toString('hex');
    const anchor = {
      id: spec.id,
      address: hex(spec.address),
      fileOffset,
      bytesHex,
      expectedBytesHex: spec.bytes,
    };
    recorder.check(
      `evidence.pe.anchor.${spec.id}`,
      'binary',
      `${spec.id} 原始锚点字节`,
      bytesHex,
      spec.bytes,
    );
    return anchor;
  });

  const clientCalls = CLIENT_CALL_SPECS.map((spec) => {
    const directCall = readDirectCall(client, clientPe, spec.site);
    const call = {
      id: spec.id,
      caller: spec.caller,
      targetName: spec.targetName,
      callSite: directCall.siteHex,
      fileOffset: directCall.fileOffset,
      bytesHex: directCall.bytesHex,
      opcode: `0x${directCall.opcode.toString(16).padStart(2, '0')}`,
      target: directCall.targetHex,
    };
    recorder.check(
      `evidence.pe.call.${spec.id}.opcode`,
      'binary',
      `${spec.id} 为直接 e8 call`,
      call.opcode,
      '0xe8',
    );
    recorder.check(
      `evidence.pe.call.${spec.id}.target`,
      'binary',
      `${spec.id} 直接调用目标`,
      call.target,
      hex(spec.targetAddress),
    );
    return call;
  });

  const appCullScans = APP_CULL_SCAN_SPECS.map((spec) => {
    const matches = scanPePattern(client, clientPe, spec.pattern, spec.label);
    const record = {
      id: spec.id,
      label: spec.label,
      pattern: spec.pattern,
      matchCount: matches.length,
      matches,
      scanScope: 'whole-PE-.text-section',
      registerBytePattern:
        'ModRM register-family byte pattern; counts are static opcode hits, not runtime access events',
    };
    recorder.check(
      `evidence.pe.appCullScan.${spec.id}.count`,
      'app-cull',
      `${spec.label} 全 .text 命中数`,
      record.matchCount,
      spec.expectedCount,
    );
    return record;
  });
  const appCullScanById = new Map(
    appCullScans.map((entry) => [entry.id, entry]),
  );
  recorder.check(
    'evidence.pe.appCullScan.clearByteAddresses',
    'app-cull',
    'and byte [reg+0x14],0xfe 的 5 个精确地址',
    appCullScanById.get('clearByteBit0').matches.map(
      (entry) => entry.address,
    ),
    [
      '0x005f89bb',
      '0x00611766',
      '0x006118e5',
      '0x00611a39',
      '0x00611ba2',
    ],
  );
  recorder.check(
    'evidence.pe.appCullScan.directWriteOneAddresses',
    'app-cull',
    'mov byte [reg+0x14],1 的 7 个精确地址',
    appCullScanById.get('directByteWriteOne').matches.map(
      (entry) => entry.address,
    ),
    [
      '0x00592ab8',
      '0x00592af8',
      '0x005ca5fe',
      '0x005ca61d',
      '0x005ca63b',
      '0x005ca65d',
      '0x00650870',
    ],
  );

  const portalTable = readLegacyTableBuffers(
    canonicalBuffers.get('portalFrm'),
    canonicalBuffers.get('portalMyd'),
    { activeStates: [0xff, 0xfe, 0xfd] },
  );
  const zoningPointTable = readLegacyTableBuffers(
    canonicalBuffers.get('zoningPointFrm'),
    canonicalBuffers.get('zoningPointMyd'),
    { activeStates: [0xff, 0xfe, 0xfd] },
  );
  const zoneDataTable = readLegacyTableBuffers(
    canonicalBuffers.get('zoneDataFrm'),
    canonicalBuffers.get('zoneDataMyd'),
    { activeStates: [0xff, 0xfe, 0xfd] },
  );
  const spawnGroupTable = readLegacyTableBuffers(
    canonicalBuffers.get('spawnGroupFrm'),
    canonicalBuffers.get('spawnGroupMyd'),
    { activeStates: [0xff, 0xfe, 0xfd] },
  );
  const mysqlTables = [
    {
      name: 'Portal',
      table: portalTable,
      expectedRecordLength: 31,
      expectedPhysicalRows: 42,
      expectedActiveRows: 42,
      expectedColumns: [
        'portalID', 'name', 'zoneID', 'x', 'y', 'z', 'radius', 'area',
      ],
      myd: canonicalBuffers.get('portalMyd'),
    },
    {
      name: 'ZoningPoint',
      table: zoningPointTable,
      expectedRecordLength: 63,
      expectedPhysicalRows: 110,
      expectedActiveRows: 110,
      expectedColumns: [
        'ZoneID', 'GameID', 'ToZoneID', 'x_min', 'y_min', 'z_min',
        'x_max', 'y_max', 'z_max', 'dx', 'dy', 'dz', 'dh', 'ZPID',
        'need_itemid', 'need_itemtype', 'Priority',
      ],
      myd: canonicalBuffers.get('zoningPointMyd'),
    },
    {
      name: 'ZoneData',
      table: zoneDataTable,
      expectedRecordLength: 341,
      expectedPhysicalRows: 55,
      expectedActiveRows: 55,
      expectedColumns: null,
      myd: canonicalBuffers.get('zoneDataMyd'),
    },
    {
      name: 'SpawnGroup',
      table: spawnGroupTable,
      expectedRecordLength: 46,
      expectedPhysicalRows: 32_069,
      expectedActiveRows: 32_069,
      expectedColumns: [
        'SpawnGroupID', 'ZoneID', 'EventID', 'x', 'y', 'z', 'radius',
        'respawnsec', 'type', 'PatrolPathID', 'heading', 'LinkMobFlag',
        'LinkMobRadius', 'TerritoryRadius',
      ],
      myd: canonicalBuffers.get('spawnGroupMyd'),
    },
  ];
  const mysqlShapeEvidence = mysqlTables.map((entry) => {
    const columns = entry.table.columns.map((column) => column.name);
    const stateBytes = stableByteList(entry.myd, entry.table.recordLength);
    const shape = {
      recordLength: entry.table.recordLength,
      physicalRowCount: entry.table.physicalRowCount,
      activeRowCount: entry.table.rows.length,
      columnNames: columns,
      columnCount: columns.length,
      activeStateBytes: stateBytes,
    };
    recorder.check(
      `evidence.mysql.${entry.name.toLowerCase()}.shape`,
      'mysql',
      `${entry.name} FRM/MYD 形状`,
      {
        recordLength: shape.recordLength,
        physicalRowCount: shape.physicalRowCount,
        activeRowCount: shape.activeRowCount,
        ...(entry.expectedColumns
          ? { columnNames: shape.columnNames }
          : { columnCount: shape.columnCount }),
      },
      {
        recordLength: entry.expectedRecordLength,
        physicalRowCount: entry.expectedPhysicalRows,
        activeRowCount: entry.expectedActiveRows,
        ...(entry.expectedColumns
          ? { columnNames: entry.expectedColumns }
          : { columnCount: 23 }),
      },
    );
    recorder.check(
      `evidence.mysql.${entry.name.toLowerCase()}.activeStateBytes`,
      'mysql',
      `${entry.name} MYD 行首 active byte`,
      stateBytes,
      [0xff],
    );
    return { name: entry.name, ...shape };
  });

  const portalRows = portalTable.rows.map((row, physicalIndex) => {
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
  const portalAnchors = portalRows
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
    portalAnchors.map((row) => [
      row.portalId,
      row.destinationZoneId,
      row.x,
      row.y,
      row.z,
      row.physicalIndex,
    ]),
    [
      [10101, 101, -8967, 42998, 15, 8],
      [12001, 120, -3048, 47858, 45, 15],
      [20101, 201, 14685, 9149, 186, 20],
      [22001, 220, -2513, 9066, 257, 26],
      [30101, 301, 28803, 21386, 327, 31],
      [32001, 320, 27312, 27968, 362, 37],
    ],
  );

  const activeZoneRowsWithBytes = [];
  for (const zoneId of ACTIVE_ZONE_IDS) {
    const physicalIndex = zoneDataTable.rows.findIndex(
      (row) => Number(row.ZoneID) === zoneId,
    );
    if (physicalIndex < 0) {
      throw new Error(`ZoneData missing active ZoneID ${zoneId}`);
    }
    const row = zoneDataTable.rows[physicalIndex];
    const bounds = normalizeZoneBounds(row);
    const start = physicalIndex * zoneDataTable.recordLength;
    const rawRecord = canonicalBuffers
      .get('zoneDataMyd')
      .subarray(start, start + zoneDataTable.recordLength);
    activeZoneRowsWithBytes.push({
      zoneId,
      bounds: {
        minX: roundNumber(bounds.minX, 6),
        minY: roundNumber(bounds.minY, 6),
        maxX: roundNumber(bounds.maxX, 6),
        maxY: roundNumber(bounds.maxY, 6),
      },
      rawBounds: bounds,
      physicalIndex,
      sourceOffset: start,
      rawRecordSha256: sha256(rawRecord),
    });
  }
  const activeWorldIdsFromMap = [...WORLDS.keys()]
    .map(Number)
    .sort((left, right) => left - right);
  recorder.check(
    'evidence.worlds.active17',
    'worlds',
    'WORLDS active17 集合',
    activeWorldIdsFromMap,
    [...ACTIVE_ZONE_IDS],
  );
  recorder.check(
    'evidence.zoneData.activeBounds',
    'mysql',
    '17 active worlds ZoneData bounds',
    activeZoneRowsWithBytes.map((row) => [
      row.zoneId,
      row.bounds.minX,
      row.bounds.minY,
      row.bounds.maxX,
      row.bounds.maxY,
    ]),
    [
      [120, -3577.399902, 45916.101563, -2537.399902, 48166.101563],
      [121, -10000, 42500, -5000, 47500],
      [122, 11000, 3000, 16000, 8000],
      [131, -10000, 45000, -5000, 50000],
      [199, -10000, 30000, 0, 50000],
      [220, -4000, 5500, 1000, 10500],
      [221, 3500, 3000, 8500, 8000],
      [222, 11000, 3000, 16000, 8000],
      [299, -4000, 1000, 16000, 13000],
      [320, 25000, 25000, 30000, 30000],
      [321, 35000, 19000, 40000, 24000],
      [322, 11000, 3000, 16000, 8000],
      [399, 25000, 20000, 45000, 30000],
      [410, 10000, 25000, 15000, 30000],
      [499, 0, 13000, 25000, 35000],
      [520, -13000, 2000, -8000, 7000],
      [599, -20000, -2000, -10000, 8000],
    ],
  );

  const zoningPointRows = zoningPointTable.rows.map((row, physicalIndex) => ({
    ...row,
    physicalIndex,
    bounds: normalizeZoneBounds(row),
  }));
  const activeZoneIdSet = new Set(ACTIVE_ZONE_IDS);
  const activeZoningPointRows = zoningPointRows.filter((row) => (
    activeZoneIdSet.has(Number(row.ZoneID))
  ));

  const spawnGroupEventIds = spawnGroupTable.rows.map(
    (row) => Number(row.EventID),
  );
  const spawnGroupEventIdZeroRows = spawnGroupEventIds.filter(
    (value) => value === 0,
  ).length;
  const spawnGroupEvidence = {
    physicalRowCount: spawnGroupTable.physicalRowCount,
    activeRowCount: spawnGroupTable.rows.length,
    recordLength: spawnGroupTable.recordLength,
    eventIdColumnOffset: spawnGroupTable.columns.find(
      (column) => column.name === 'EventID',
    ).dataOffset,
    eventIdZeroRows: spawnGroupEventIdZeroRows,
    eventIdNonZeroRows: spawnGroupEventIds.length - spawnGroupEventIdZeroRows,
    distinctEventIds: [...new Set(spawnGroupEventIds)].sort(
      (left, right) => left - right,
    ),
    firstRecord: spawnGroupTable.rows[0],
    lastRecord: spawnGroupTable.rows.at(-1),
  };
  recorder.check(
    'evidence.spawnGroup.eventIdZero',
    'events',
    'SpawnGroup 表 32,069 行 EventID 全为 0',
    {
      physicalRowCount: spawnGroupEvidence.physicalRowCount,
      activeRowCount: spawnGroupEvidence.activeRowCount,
      recordLength: spawnGroupEvidence.recordLength,
      eventIdZeroRows: spawnGroupEvidence.eventIdZeroRows,
      eventIdNonZeroRows: spawnGroupEvidence.eventIdNonZeroRows,
      distinctEventIds: spawnGroupEvidence.distinctEventIds,
    },
    {
      physicalRowCount: 32_069,
      activeRowCount: 32_069,
      recordLength: 46,
      eventIdZeroRows: 32_069,
      eventIdNonZeroRows: 0,
      distinctEventIds: [0],
    },
  );

  const contentJson = JSON.parse(
    canonicalBuffers.get('contentJson').toString('utf8'),
  );
  const objectsJson = JSON.parse(
    canonicalBuffers.get('objectsJson').toString('utf8'),
  );
  const contentSpawnGroups = contentJson.spawnGroups ?? [];
  const objectSpawnGroups = objectsJson.spawnGroups ?? [];
  const contentEventIdRows = {
    rowCount: contentSpawnGroups.length,
    field: 'eventId',
    zeroRows: contentSpawnGroups.filter(
      (row) => Number(row.eventId) === 0,
    ).length,
    nonZeroRows: contentSpawnGroups.filter(
      (row) => Number(row.eventId) !== 0,
    ).length,
  };
  const objectEventIdRows = {
    rowCount: objectSpawnGroups.length,
    field: 'EventID',
    zeroRows: objectSpawnGroups.filter(
      (row) => Number(row.EventID) === 0,
    ).length,
    nonZeroRows: objectSpawnGroups.filter(
      (row) => Number(row.EventID) !== 0,
    ).length,
  };
  recorder.check(
    'evidence.eventIdImports.zero',
    'events',
    'content/objects 导入 SpawnGroup 的 EventID 全为 0',
    {
      content: contentEventIdRows,
      objects: objectEventIdRows,
    },
    {
      content: {
        rowCount: 16_629,
        field: 'eventId',
        zeroRows: 16_629,
        nonZeroRows: 0,
      },
      objects: {
        rowCount: 32_069,
        field: 'EventID',
        zeroRows: 32_069,
        nonZeroRows: 0,
      },
    },
  );

  const eventContractE94 = JSON.parse(
    canonicalBuffers.get('eventContractE94').toString('utf8'),
  );
  const eventContractSummary = {
    schema: eventContractE94.schema,
    round: eventContractE94.round,
    evidenceId: eventContractE94.evidenceId,
    table: {
      recordLength: eventContractE94.table.recordLength,
      physicalRowCount: eventContractE94.table.physicalRowCount,
      activeRowCount: eventContractE94.table.activeRowCount,
      columns: eventContractE94.table.columns.map((column) => ({
        name: column.name,
        type: column.type,
        recordWidth: column.recordWidth,
        dataOffset: column.dataOffset,
      })),
      objectEventIdZeroRows:
        eventContractE94.table.objectEventIdZeroRows,
      objectSpawnGroupRows:
        eventContractE94.table.objectSpawnGroupRows,
      contentEventIdZeroRows:
        eventContractE94.table.contentEventIdZeroRows,
      contentSpawnGroupRows:
        eventContractE94.table.contentSpawnGroupRows,
    },
    heartbeat: eventContractE94.heartbeat,
    queue: eventContractE94.queue,
    causeTypes: eventContractE94.causes.map((cause) => cause.type),
    boundary:
      'E94 Event 表/effect slot 是独立周期/条件效果队列；与 zoned 28 B eventmsg 链式队列分层，不得混同。',
  };
  recorder.check(
    'evidence.eventContractE94.separation',
    'events',
    'E94 Event 表 0 行与 32×16 B effect queue 摘要',
    {
      schema: eventContractSummary.schema,
      evidenceId: eventContractSummary.evidenceId,
      tableRecordLength: eventContractSummary.table.recordLength,
      tablePhysicalRows: eventContractSummary.table.physicalRowCount,
      tableActiveRows: eventContractSummary.table.activeRowCount,
      queueSlotCount: eventContractSummary.queue.slotCount,
      queueSlotBytes: eventContractSummary.queue.slotBytes,
      causeTypes: eventContractSummary.causeTypes,
    },
    {
      schema: 'gayax-e94-event-contract-v1',
      evidenceId: 'E94',
      tableRecordLength: 39,
      tablePhysicalRows: 0,
      tableActiveRows: 0,
      queueSlotCount: 32,
      queueSlotBytes: 16,
      causeTypes: [1, 2, 3, 4, 5, 6],
    },
  );

  const noconvertArchive = parseNoconvert(
    canonicalBuffers.get('noconvertArchive'),
  );
  const noconvertTobjects = parseNoconvert(
    canonicalBuffers.get('noconvertTobjects'),
  );
  recorder.check(
    'evidence.noconvert.content',
    'tob',
    'noconvert.txt 五模型 ani 标记',
    noconvertArchive.map((row) => [
      row.id,
      row.normalizedFileName,
      row.animationMarker,
    ]),
    [
      [0, 'el_portal.nif', 'ani'],
      [1, 'es_portal.nif', 'ani'],
      [2, 'ge_portal.nif', 'ani'],
      [3, 'portal_1.nif', 'ani'],
      [4, 'ge_fire02.nif', 'ani'],
    ],
  );
  recorder.check(
    'evidence.noconvert.duplicateCopies',
    'tob',
    '两份 noconvert.txt 内容一致且 Pinned SHA 相同',
    {
      equal: isDeepStrictEqual(noconvertArchive, noconvertTobjects),
      archiveSha: canonicalByKey.get('noconvertArchive').artifact.sha256,
      tobjectsSha: canonicalByKey.get('noconvertTobjects').artifact.sha256,
    },
    {
      equal: true,
      archiveSha:
        '8dc9998bcdccba93111472dcd877c2d54d3fd742f349844870d4aed8520f9010',
      tobjectsSha:
        '8dc9998bcdccba93111472dcd877c2d54d3fd742f349844870d4aed8520f9010',
    },
  );

  const tobDirectoryEvidence = TOB_DIRECTORIES.map((spec) => {
    const directory = readTobDirectory(spec);
    recorder.check(
      `evidence.tob.${spec.key}.archive`,
      'tob',
      `${spec.logicalPath} 文件/记录/聚合摘要`,
      {
        fileCount: directory.fileCount,
        bytes: directory.bytes,
        recordCount: directory.recordCount,
        aggregateHash: directory.aggregateHash,
      },
      {
        fileCount: 39,
        bytes: 462_560,
        recordCount: 14_455,
        aggregateHash:
          '053fa24191f64dccdb2e414756b3629643ce9bf39d38fabf418d11a3207a1ae4',
      },
    );
    return directory;
  });
  const mapTob = tobDirectoryEvidence[0];
  const zoneInfo = tobDirectoryEvidence[1];
  recorder.check(
    'evidence.tob.directoryCopiesIdentical',
    'tob',
    'map/tob 与 zone/info 39 文件逐字节一致',
    {
      basenamesEqual: sameArray(
        mapTob.files.map((entry) => path.posix.basename(entry.path)),
        zoneInfo.files.map((entry) => path.posix.basename(entry.path)),
      ),
      equalHashes: mapTob.files.every((entry, index) => (
        entry.sha256 === zoneInfo.files[index]?.sha256
      )),
      aggregateEqual: mapTob.aggregateHash === zoneInfo.aggregateHash,
    },
    {
      basenamesEqual: true,
      equalHashes: true,
      aggregateEqual: true,
    },
  );

  const gates = sortedGateProjection();
  recorder.check(
    'evidence.gates.count36',
    'gates',
    '17 active worlds 合计 36 门',
    {
      worldCount: WORLDS.size,
      gateCount: gates.length,
    },
    { worldCount: 17, gateCount: 36 },
  );
  recorder.check(
    'evidence.gates.sortedSequence',
    'gates',
    '36 门按 (zoneId,destinationZoneId) 数值升序编号 G01..G36',
    gates.map((gate) => [
      gate.code,
      `${gate.zoneId}->${gate.destinationZoneId}`,
      gate.routeZpid,
    ]),
    [
      ['G01', '120->199', 36],
      ['G02', '121->131', 103],
      ['G03', '121->199', 37],
      ['G04', '122->199', 90],
      ['G05', '131->121', 104],
      ['G06', '199->120', 35],
      ['G07', '199->121', 38],
      ['G08', '199->122', 89],
      ['G09', '199->299', 43],
      ['G10', '199->499', 53],
      ['G11', '199->599', 112],
      ['G12', '220->299', 40],
      ['G13', '221->299', 42],
      ['G14', '222->299', 52],
      ['G15', '299->199', 44],
      ['G16', '299->220', 39],
      ['G17', '299->221', 41],
      ['G18', '299->222', 51],
      ['G19', '299->399', 49],
      ['G20', '299->499', 72],
      ['G21', '320->399', 48],
      ['G22', '321->399', 46],
      ['G23', '322->399', 92],
      ['G24', '399->299', 50],
      ['G25', '399->320', 47],
      ['G26', '399->321', 45],
      ['G27', '399->322', 91],
      ['G28', '399->499', 80],
      ['G29', '410->499', null],
      ['G30', '499->199', 54],
      ['G31', '499->299', 71],
      ['G32', '499->399', 79],
      ['G33', '499->410', null],
      ['G34', '520->599', 107],
      ['G35', '599->199', 111],
      ['G36', '599->520', 106],
    ],
  );

  const type6ByDirectory = new Map(
    tobDirectoryEvidence.map((directory) => [
      directory.key,
      directory.records.filter((record) => record.type === 6),
    ]),
  );
  recorder.check(
    'evidence.tob.type6.count',
    'tob',
    '双目录均恰有 10 条 type6 记录',
    [...type6ByDirectory.entries()].map(([key, records]) => [
      key,
      records.length,
    ]),
    [['mapTob', 10], ['zoneInfo', 10]],
  );
  recorder.check(
    'evidence.tob.type6.copiesEqual',
    'tob',
    'map/tob 与 zone/info 的 10 条 type6 逐记录一致',
    type6ByDirectory.get('mapTob').map((record) => (
      record.rawRecordSha256
    )),
    type6ByDirectory.get('zoneInfo').map((record) => (
      record.rawRecordSha256
    )),
  );

  const noconvertById = new Map(
    noconvertArchive.map((entry) => [entry.id, entry]),
  );
  const type6Records = type6ByDirectory.get('mapTob').map((record) => {
    const serverX = record.client.x / 20;
    const serverY = record.client.y / 20;
    const oldZoningPointOverlaps = zoningPointRows
      .filter((row) => containsXy(row.bounds, serverX, serverY))
      .map((row) => ({
        physicalIndex: row.physicalIndex,
        zoneId: Number(row.ZoneID),
        toZoneId: Number(row.ToZoneID),
        zpid: Number(row.ZPID),
      }));
    const activeZoningPoints = activeZoningPointRows
      .filter((row) => containsXy(row.bounds, serverX, serverY));
    const matchedGates = tobToGateMatches(activeZoningPoints, gates);
    const activeWorldBoundsOverlap = activeZoneRowsWithBytes
      .filter((row) => containsXy(row.rawBounds, serverX, serverY))
      .map((row) => row.zoneId);
    const nearestPortalAnchor = portalRows
      .map((row) => ({
        portalId: Number(row.portalID),
        destinationZoneId: Number(row.zoneID),
        physicalIndex: row.physicalIndex,
        distance: Math.hypot(serverX - row.x, serverY - row.y),
        x: row.x,
        y: row.y,
        z: row.z,
      }))
      .sort((left, right) => (
        left.distance - right.distance
        || left.portalId - right.portalId
      ))[0];
    const noconvert = noconvertById.get(record.typeId);
    return {
      key: record.key,
      sourceFile: record.sourceFile,
      fileRecordIndex: record.fileRecordIndex,
      type: record.type,
      typeId: record.typeId,
      flags: record.flags,
      rawRecordSha256: record.rawRecordSha256,
      client: {
        x: record.client.x,
        y: record.client.y,
        z: record.client.z,
        transformA: record.client.transformA,
        transformB: record.client.transformB,
        boundExtent: record.client.boundExtent,
      },
      server: {
        x: serverX,
        y: serverY,
        projection: 'serverX=clientX/20; serverY=clientY/20; z not converted',
      },
      activeWorldBoundsOverlap,
      oldZoningPointOverlaps,
      activeZoningPointMatches: activeZoningPoints.map((row) => ({
        physicalIndex: row.physicalIndex,
        zoneId: Number(row.ZoneID),
        toZoneId: Number(row.ToZoneID),
        zpid: Number(row.ZPID),
        bounds: row.bounds,
      })),
      matchedGates,
      noconvert: noconvert
        ? {
            id: noconvert.id,
            fileName: noconvert.fileName,
            normalizedFileName: noconvert.normalizedFileName,
            animationMarker: noconvert.animationMarker,
          }
        : null,
      classification: matchedGates.length > 0
        ? 'active-zp-direct-gate-match'
        : 'excluded-no-active-zp-match',
      exclusionReason: matchedGates.length > 0
        ? null
        : 'no-active-zoningpoint-containment; old inactive overlaps do not map to active Web gates',
      nearestPortalAnchor: {
        portalId: nearestPortalAnchor.portalId,
        destinationZoneId: nearestPortalAnchor.destinationZoneId,
        x: nearestPortalAnchor.x,
        y: nearestPortalAnchor.y,
        z: nearestPortalAnchor.z,
        distance: roundNumber(nearestPortalAnchor.distance, 6),
      },
    };
  });
  recorder.check(
    'evidence.tob.type6.keys',
    'tob',
    '10 条 type6 的稳定 key、typeId 与 flags=0',
    type6Records.map((record) => [
      record.key,
      record.typeId,
      record.flags,
    ]),
    [
      ['z102:856', 2, 0],
      ['z103:411', 3, 0],
      ['z104:389', 2, 0],
      ['z201:604', 1, 0],
      ['z203:28', 3, 0],
      ['z203:453', 3, 0],
      ['z204:1124', 1, 0],
      ['z301:473', 0, 0],
      ['z303:75', 3, 0],
      ['z303:246', 0, 0],
    ],
  );
  const matchedType6Records = type6Records.filter(
    (record) => record.matchedGates.length > 0,
  );
  const excludedType6Records = type6Records.filter(
    (record) => record.matchedGates.length === 0,
  );
  recorder.check(
    'evidence.tob.type6.directMatches',
    'tob',
    'type6→active ZoningPoint→门→noconvert 直接匹配 4/10',
    matchedType6Records.map((record) => [
      record.key,
      record.noconvert.id,
      record.noconvert.fileName,
      record.activeZoningPointMatches.map((entry) => entry.zpid),
      record.matchedGates.map((entry) => entry.gateCode),
    ]),
    [
      ['z103:411', 3, 'portal_1.NIF', [43], ['G09']],
      ['z203:28', 3, 'portal_1.NIF', [44], ['G15']],
      ['z203:453', 3, 'portal_1.NIF', [49], ['G19']],
      ['z303:75', 3, 'portal_1.NIF', [50], ['G24']],
    ],
  );
  recorder.check(
    'evidence.tob.type6.excluded',
    'tob',
    '6 条无 active ZP 命中的 type6 保留旧表重叠与最近 Portal 距离',
    excludedType6Records.map((record) => [
      record.key,
      record.noconvert.id,
      record.oldZoningPointOverlaps.map((entry) => entry.zpid),
      record.nearestPortalAnchor.portalId,
      record.nearestPortalAnchor.distance,
    ]),
    [
      ['z102:856', 2, [16, 18, 22], 1, 30.129097],
      ['z104:389', 2, [23], 2, 26.186313],
      ['z201:604', 1, [4, 13], 3, 1.272792],
      ['z204:1124', 1, [7, 102], 4, 0.705767],
      ['z301:473', 0, [25, 30], 5, 6.302579],
      ['z303:246', 0, [31, 34], 6, 17.240142],
    ],
  );

  const nifEvidenceEntries = PORTAL_NIF_SPECS.map((spec) => ({
    spec,
    result: buildNifEvidence(
      spec,
      canonicalBuffers.get(`nif:${spec.id}`),
    ),
  }));
  const nifByModelId = new Map(
    nifEvidenceEntries.map((entry) => [entry.spec.id, entry]),
  );
  const nifExpectations = {
    es_portal: {
      parser: {
        blockCount: 37,
        shapeBlockCount: 6,
        sceneShapeCount: 6,
        lodCount: 1,
        keyframeData: 1,
        particleSystemController: 0,
        particleGrowFade: 0,
        pixelData: 0,
        rotatingParticles: 0,
      },
      visibility: {
        survivingShapeBlockIndexes: [9, 17],
        appCulledShapeCount: 4,
        morphExcludedShapeCount: 0,
      },
      collision: {
        blockIndexes: [25, 29, 32, 35],
        count: 4,
        triangleCount: 160,
        vertexCount: 102,
      },
      textures: {
        externalPngs: ['es_portal_00.png', 'es_portal_01.png'],
        embeddedPixelDataRefs: [],
        texturedShapeBlockIndexes: [9, 17],
      },
      bounds: {
        local: {
          min: [-1200.915771, -1180.44397, -102.857208],
          max: [1200.915405, 1200.914673, 102.857162],
        },
        scene: {
          min: [-1200.915771, -102.857166, -92.817261],
          max: [1200.915405, 102.857106, 2288.541384],
        },
        web: {
          min: [-1200.915771, -92.817261, -102.857106],
          max: [1200.915405, 2288.541384, 102.857166],
        },
        coordinateProjection: 'web=(scene.x, scene.z, -scene.y)',
      },
      particles: [],
    },
    ge_portal: {
      parser: {
        blockCount: 128,
        shapeBlockCount: 36,
        sceneShapeCount: 36,
        lodCount: 1,
        keyframeData: 0,
        particleSystemController: 0,
        particleGrowFade: 0,
        pixelData: 0,
        rotatingParticles: 0,
      },
      visibility: {
        survivingShapeBlockIndexes: [7, 18],
        appCulledShapeCount: 34,
        morphExcludedShapeCount: 0,
      },
      collision: {
        blockIndexes: [
          26,
          ...Array.from({ length: 33 }, (_, index) => 30 + index * 3),
        ],
        count: 34,
        triangleCount: 76,
        vertexCount: 144,
      },
      textures: {
        externalPngs: ['ge_portal_00.png', 'ge_portal_01.png'],
        embeddedPixelDataRefs: [],
        texturedShapeBlockIndexes: [7, 18],
      },
      bounds: {
        local: {
          min: [-1660.535522, -1660.535889, -4462.531738],
          max: [1660.535522, 14340.079102, 444.162506],
        },
        scene: {
          min: [-634.069741, -2453.985719, -577.082406],
          max: [634.078818, 2452.708525, 2989.623779],
        },
        web: {
          min: [-634.069741, -577.082406, -2452.708525],
          max: [634.078818, 2989.623779, 2453.985719],
        },
        coordinateProjection: 'web=(scene.x, scene.z, -scene.y)',
      },
      particles: [],
    },
    portal_1: {
      parser: {
        blockCount: 24,
        shapeBlockCount: 2,
        sceneShapeCount: 2,
        lodCount: 1,
        keyframeData: 0,
        particleSystemController: 1,
        particleGrowFade: 1,
        pixelData: 0,
        rotatingParticles: 1,
      },
      visibility: {
        survivingShapeBlockIndexes: [8, 16],
        appCulledShapeCount: 0,
        morphExcludedShapeCount: 0,
      },
      collision: {
        blockIndexes: [8],
        count: 1,
        triangleCount: 2,
        vertexCount: 4,
      },
      textures: {
        externalPngs: ['portal_1_00.png'],
        embeddedPixelDataRefs: [],
        texturedShapeBlockIndexes: [16],
      },
      bounds: {
        local: {
          min: [-749.954224, -749.816895, -979.324341],
          max: [747.34491, 750, 0],
        },
        scene: {
          min: [-747.344935, -749.723363, 10.010666],
          max: [749.95422, 750.093564, 1146.913212],
        },
        web: {
          min: [-747.344935, 10.010666, -750.093564],
          max: [749.95422, 1146.913212, 749.723363],
        },
        coordinateProjection: 'web=(scene.x, scene.z, -scene.y)',
      },
      particles: [
        {
          shapeBlockIndex: 16,
          shapeType: 'NiRotatingParticles',
          controllerBlockIndex: 17,
          controllerType: 'NiParticleSystemController',
          kind: 'rotating-particles',
          particleRadius: 13.5,
          activeParticleCount: 1279,
          hasSizes: true,
          hasRotations: true,
        },
      ],
    },
    el_portal: {
      parser: {
        blockCount: 259,
        shapeBlockCount: 42,
        sceneShapeCount: 42,
        lodCount: 1,
        keyframeData: 0,
        particleSystemController: 0,
        particleGrowFade: 0,
        pixelData: 2,
        rotatingParticles: 0,
      },
      visibility: {
        survivingShapeBlockIndexes: [4, 11],
        appCulledShapeCount: 1,
        morphExcludedShapeCount: 39,
      },
      collision: {
        blockIndexes: [4, 11, 14],
        count: 3,
        triangleCount: 574,
        vertexCount: 807,
      },
      textures: {
        externalPngs: ['el_portal_00.png'],
        embeddedPixelDataRefs: [18, 20],
        texturedShapeBlockIndexes: [
          4,
          11,
          14,
          ...Array.from({ length: 39 }, (_, index) => 27 + index * 6),
        ],
      },
      bounds: {
        local: {
          min: [-716.52417, -1265.382446, -2048.918945],
          max: [3188.333984, 1029.675293, 1953.959351],
        },
        scene: {
          min: [-1952.854202, -1952.429077, -19.222957],
          max: [1952.003954, 1952.428847, 2312.401184],
        },
        web: {
          min: [-1952.854202, -19.222957, -1952.428847],
          max: [1952.003954, 2312.401184, 1952.429077],
        },
        coordinateProjection: 'web=(scene.x, scene.z, -scene.y)',
      },
      particles: [],
    },
    ge_fire02: {
      parser: {
        blockCount: 54,
        shapeBlockCount: 4,
        sceneShapeCount: 4,
        lodCount: 1,
        keyframeData: 0,
        particleSystemController: 3,
        particleGrowFade: 3,
        pixelData: 0,
        rotatingParticles: 3,
      },
      visibility: {
        survivingShapeBlockIndexes: [14, 22, 34, 46],
        appCulledShapeCount: 0,
        morphExcludedShapeCount: 0,
      },
      collision: {
        blockIndexes: [14],
        count: 1,
        triangleCount: 4,
        vertexCount: 5,
      },
      textures: {
        externalPngs: [
          'ge_fire02_00.png',
          'ge_fire02_01.png',
          'ge_fire02_02.png',
        ],
        embeddedPixelDataRefs: [],
        texturedShapeBlockIndexes: [22, 34, 46],
      },
      bounds: {
        local: {
          min: [-308.830688, -111.07795, -0.000001],
          max: [153.50325, 137.147949, 613.664612],
        },
        scene: {
          min: [-306.311069, -115.131985, -69.644013],
          max: [155.671612, 133.26408, 928.32666],
        },
        web: {
          min: [-306.311069, -69.644013, -133.26408],
          max: [155.671612, 928.32666, 115.131985],
        },
        coordinateProjection: 'web=(scene.x, scene.z, -scene.y)',
      },
      particles: [
        {
          shapeBlockIndex: 22,
          shapeType: 'NiRotatingParticles',
          controllerBlockIndex: 23,
          controllerType: 'NiParticleSystemController',
          kind: 'rotating-particles',
          particleRadius: 10,
          activeParticleCount: 5,
          hasSizes: true,
          hasRotations: true,
        },
        {
          shapeBlockIndex: 34,
          shapeType: 'NiRotatingParticles',
          controllerBlockIndex: 35,
          controllerType: 'NiParticleSystemController',
          kind: 'rotating-particles',
          particleRadius: 50,
          activeParticleCount: 38,
          hasSizes: true,
          hasRotations: true,
        },
        {
          shapeBlockIndex: 46,
          shapeType: 'NiRotatingParticles',
          controllerBlockIndex: 47,
          controllerType: 'NiParticleSystemController',
          kind: 'rotating-particles',
          particleRadius: 150,
          activeParticleCount: 16,
          hasSizes: true,
          hasRotations: true,
        },
      ],
    },
  };

  for (const { spec, result } of nifEvidenceEntries) {
    const expected = nifExpectations[spec.id];
    const { model } = result;
    recorder.check(
      `evidence.nif.${spec.id}.identity`,
      'nif',
      `${spec.id} NIF 原始身份`,
      {
        bytes: model.bytes,
        sha256: model.sha256,
      },
      {
        bytes: spec.bytes,
        sha256: spec.sha256,
      },
    );
    recorder.check(
      `evidence.nif.${spec.id}.parser`,
      'nif',
      `${spec.id} NIF 静态块/形状计数`,
      {
        blockCount: model.parser.blockCount,
        shapeBlockCount: model.parser.shapeBlockCount,
        sceneShapeCount: model.parser.sceneShapeCount,
        lodCount: model.parser.lodCount,
        keyframeData: model.parser.typeCounts.NiKeyframeData ?? 0,
        particleSystemController:
          model.parser.typeCounts.NiParticleSystemController ?? 0,
        particleGrowFade:
          model.parser.typeCounts.NiParticleGrowFade ?? 0,
        pixelData: model.parser.typeCounts.NiPixelData ?? 0,
        rotatingParticles:
          model.parser.typeCounts.NiRotatingParticles ?? 0,
      },
      expected.parser,
    );
    recorder.check(
      `evidence.nif.${spec.id}.visibility`,
      'nif',
      `${spec.id} 静态可见投影与排除计数`,
      {
        survivingShapeBlockIndexes:
          model.visibility.survivingShapeBlockIndexes,
        appCulledShapeCount: model.visibility.appCulledShapeCount,
        morphExcludedShapeCount: model.visibility.morphExcludedShapeCount,
        originalRuntimeVisibility:
          model.visibility.originalRuntimeVisibility,
        runtimeVisibilityStatus:
          model.visibility.runtimeVisibilityStatus,
      },
      {
        ...expected.visibility,
        originalRuntimeVisibility: null,
        runtimeVisibilityStatus: 'open',
      },
    );
    recorder.check(
      `evidence.nif.${spec.id}.collisionCandidates`,
      'nif',
      `${spec.id} 碰撞候选诊断`,
      {
        blockIndexes: model.collisionCandidates.blockIndexes,
        count: model.collisionCandidates.count,
        triangleCount: model.collisionCandidates.triangleCount,
        vertexCount: model.collisionCandidates.vertexCount,
        authorityBoundary:
          model.collisionCandidates.authorityBoundary,
      },
      {
        ...expected.collision,
        authorityBoundary:
          'diagnostic-candidate-only; not authoritative collision registration',
      },
    );
    recorder.check(
      `evidence.nif.${spec.id}.textures`,
      'nif',
      `${spec.id} 外部/内嵌贴图绑定`,
      {
        externalPngs: model.textures.externalPngs,
        embeddedPixelDataRefs: model.textures.embeddedPixelDataRefs,
        texturedShapeBlockIndexes:
          model.textures.texturedShapeBlockIndexes,
      },
      expected.textures,
    );
    recorder.check(
      `evidence.nif.${spec.id}.bounds`,
      'nif',
      `${spec.id} local/scene/web 可见 bounds`,
      model.bounds,
      expected.bounds,
    );
    recorder.check(
      `evidence.nif.${spec.id}.particleSystems`,
      'nif',
      `${spec.id} rotating particle 摘要（不序列化大数组）`,
      model.particleSystems.map((entry) => ({
        shapeBlockIndex: entry.shapeBlockIndex,
        shapeType: entry.shapeType,
        controllerBlockIndex: entry.controllerBlockIndex,
        controllerType: entry.controllerType,
        kind: entry.kind,
        particleRadius: entry.particleRadius,
        activeParticleCount: entry.activeParticleCount,
        hasSizes: entry.hasSizes,
        hasRotations: entry.hasRotations,
      })),
      expected.particles,
    );
  }

  const esModel = nifByModelId.get('es_portal').result.model;
  const geModel = nifByModelId.get('ge_portal').result.model;
  const portal1Model = nifByModelId.get('portal_1').result.model;
  const elModel = nifByModelId.get('el_portal').result.model;
  const fireModel = nifByModelId.get('ge_fire02').result.model;

  const esKeyframe = esModel.payloads.keyframes[0];
  recorder.check(
    'evidence.nif.es_portal.keyframePayload',
    'animation',
    'es_portal NiKeyframeData 4 rotation + 271 translation keys',
    {
      dataBlockIndex: esKeyframe.dataBlockIndex,
      controllerBlockIndex: esKeyframe.controllerBlockIndex,
      controllerPayloadBytes: esKeyframe.controllerPayloadBytes,
      controllerPayloadSha256: esKeyframe.controllerPayloadSha256,
      payloadBytes: esKeyframe.payloadBytes,
      payloadSha256: esKeyframe.payloadSha256,
      consumedBytes: esKeyframe.consumedBytes,
      trailingBytes: esKeyframe.trailingBytes,
      rotationKeyCount: esKeyframe.rotationKeyCount,
      rotationType: esKeyframe.rotationType,
      rotationTimes: esKeyframe.rotationKeys.map((key) => key.time),
      translationKeyCount: esKeyframe.translationKeyCount,
      translationType: esKeyframe.translationType,
      translationTimeRange: esKeyframe.translationTimeRange,
      translationFirst: esKeyframe.translationFirst,
      translationLast: esKeyframe.translationLast,
      translationValuesConstant: esKeyframe.translationValuesConstant,
      scaleKeyCount: esKeyframe.scaleKeyCount,
      runtimePlaybackObserved: esKeyframe.runtimePlaybackObserved,
      runtimeStatus: esKeyframe.runtimeStatus,
    },
    {
      dataBlockIndex: 8,
      controllerBlockIndex: 7,
      controllerPayloadBytes: 30,
      controllerPayloadSha256:
        '4ab89220625f3a0b886974b77b38b60d9711138decfce2de23d0c07d7c4803d4',
      payloadBytes: 4436,
      payloadSha256:
        '84ad30c2e69790598c8e35c538b67f69b4de2dbf087a67e5243a5e163f99b2cd',
      consumedBytes: 4436,
      trailingBytes: 0,
      rotationKeyCount: 4,
      rotationType: 1,
      rotationTimes: [0, 3, 6, 9],
      translationKeyCount: 271,
      translationType: 1,
      translationTimeRange: [0, 9],
      translationFirst: {
        index: 0,
        time: 0,
        value: [-0.104904294, 0.000045168, -15.190551758],
      },
      translationLast: {
        index: 270,
        time: 9,
        value: [-0.104904294, 0.000045168, -15.190551758],
      },
      translationValuesConstant: true,
      scaleKeyCount: 0,
      runtimePlaybackObserved: null,
      runtimeStatus: 'open',
    },
  );

  const geUv = geModel.payloads.uvControllers[0];
  recorder.check(
    'evidence.nif.ge_portal.uvPayload',
    'animation',
    'ge_portal NiUVController/NiUVData 4 keys (2 non-empty groups)',
    {
      controllerBlockIndex: geUv.controllerBlockIndex,
      dataBlockIndex: geUv.dataBlockIndex,
      controllerPayloadBytes: geUv.controllerPayloadBytes,
      controllerPayloadSha256: geUv.controllerPayloadSha256,
      controller: geUv.controller,
      dataPayloadBytes: geUv.dataPayloadBytes,
      dataPayloadSha256: geUv.dataPayloadSha256,
      keyGroupCount: geUv.keyGroupCount,
      nonEmptyKeyGroupCount: geUv.nonEmptyKeyGroupCount,
      totalKeyCount: geUv.totalKeyCount,
      keyGroups: geUv.keyGroups,
      runtimePlaybackObserved: geUv.runtimePlaybackObserved,
      runtimeStatus: geUv.runtimeStatus,
    },
    {
      controllerBlockIndex: 8,
      dataBlockIndex: 9,
      controllerPayloadBytes: 32,
      controllerPayloadSha256:
        '92b5a3f5b3cf5a4be5ba2169bf24945a1a27aa9e8a9eb0da945fa1ab5aa0d595',
      controller: {
        nextControllerRef: -1,
        flags: 12,
        frequency: 1,
        phase: 0,
        startTime: 0,
        endTime: 3.3333334922790527,
        targetRef: 7,
        uvFlags: 0,
        dataRef: 9,
      },
      dataPayloadBytes: 88,
      dataPayloadSha256:
        'f8eb3f723302d9562c66596061526b092c6ac03909d6bc961f62617d00b8957f',
      keyGroupCount: 4,
      nonEmptyKeyGroupCount: 2,
      totalKeyCount: 4,
      keyGroups: [
        {
          index: 0,
          numKeys: 2,
          interpolation: 2,
          interpolationKind: 'quadratic',
          values: [
            [0, -1.050000191, 0, -0.949999809],
            [3.333333492, -2, -0.949999869, 0],
          ],
        },
        {
          index: 1,
          numKeys: 2,
          interpolation: 2,
          interpolationKind: 'quadratic',
          values: [
            [0, -1.050000191, 0, -0.949999809],
            [3.333333492, -2, -0.949999869, 0],
          ],
        },
        {
          index: 2,
          numKeys: 0,
          interpolation: null,
          interpolationKind: null,
          values: [],
        },
        {
          index: 3,
          numKeys: 0,
          interpolation: null,
          interpolationKind: null,
          values: [],
        },
      ],
      runtimePlaybackObserved: null,
      runtimeStatus: 'open',
    },
  );

  const portal1Controller =
    portal1Model.payloads.particleSystemControllers[0];
  const portal1GrowFade = portal1Model.payloads.particleGrowFades[0];
  recorder.check(
    'evidence.nif.portal_1.particleAndStatePayload',
    'animation',
    'portal_1 粒子系统、40 B 候选状态与 GrowFade',
    {
      controller: {
        blockIndex: portal1Controller.blockIndex,
        targetBlockIndex: portal1Controller.targetBlockIndex,
        targetType: portal1Controller.targetType,
        dataBlockIndex: portal1Controller.dataBlockIndex,
        payloadBytes: portal1Controller.payloadBytes,
        payloadSha256: portal1Controller.payloadSha256,
        header: portal1Controller.header,
        tailBytes: portal1Controller.tailBytes,
        tailSha256: portal1Controller.tailSha256,
        stateHeaderOffset: portal1Controller.stateHeaderOffset,
        slotCount: portal1Controller.slotCount,
        activeCount: portal1Controller.activeCount,
        preStateBlockBytes: portal1Controller.preStateBlockBytes,
        preStateBlockSha256: portal1Controller.preStateBlockSha256,
        recordOffset: portal1Controller.recordOffset,
        recordBytes: portal1Controller.recordBytes,
        firstRecordBytesHex:
          portal1Controller.firstRecordBytesHex,
        consecutiveSlotIndexPrefix:
          portal1Controller.consecutiveSlotIndexPrefix,
        matchingSlotIndexCount:
          portal1Controller.matchingSlotIndexCount,
        trailingBytes: portal1Controller.trailingBytes,
        trailingBytesHex: portal1Controller.trailingBytesHex,
        initialPositionCorrelation: {
          slotIndex:
            portal1Controller.initialPositionCorrelation.slotIndex,
          maxAbsDifference: roundNumber(
            portal1Controller.initialPositionCorrelation
              .maxAbsDifference,
            6,
          ),
        },
        semantics: portal1Controller.semantics,
      },
      growFade: {
        blockIndex: portal1GrowFade.blockIndex,
        payloadBytes: portal1GrowFade.payloadBytes,
        payloadSha256: portal1GrowFade.payloadSha256,
        nextControllerRef: portal1GrowFade.nextControllerRef,
        targetRef: portal1GrowFade.targetRef,
        grow: portal1GrowFade.grow,
        fade: portal1GrowFade.fade,
        trailingBytes: portal1GrowFade.trailingBytes,
      },
    },
    {
      controller: {
        blockIndex: 17,
        targetBlockIndex: 16,
        targetType: 'NiRotatingParticles',
        dataBlockIndex: 23,
        payloadBytes: 322_554,
        payloadSha256:
          'f7ac57fc88a35f55de89855c448d48c69b0a229747800be570b896da8f52df4d',
        header: {
          nextControllerRef: -1,
          flags: 8,
          frequency: 1,
          phase: 0,
          startTime: 0,
          endTime: 16.666667938232422,
          targetRef: 16,
        },
        tailBytes: 322_528,
        tailSha256:
          '883a7f6d25f5b01b0806cc1627f0feeead1cf424c05dc4c664234bc9d64f3d1b',
        stateHeaderOffset: 137,
        slotCount: 8060,
        activeCount: 1279,
        preStateBlockBytes: 111,
        preStateBlockSha256:
          '6ff3718cedc0d6faa389cd32fd510442ecb7965207bd95c2c3b49890f6eda57c',
        recordOffset: 141,
        recordBytes: 40,
        firstRecordBytesHex:
          '29d994b7c4919e1f05f84ac30000803f0000000000000000535a634049018f400000000000000000',
        consecutiveSlotIndexPrefix: 1315,
        matchingSlotIndexCount: 1315,
        trailingBytes: 13,
        trailingBytesHex: 'ffffffff12000000ffffffff01',
        initialPositionCorrelation: {
          slotIndex: 1100,
          maxAbsDifference: 68.735313,
        },
        semantics: 'candidate-layout-not-full-particle-simulator',
      },
      growFade: {
        blockIndex: 18,
        payloadBytes: 16,
        payloadSha256:
          'baf065e33702fd71e5c0f7a7d63dc5c35bb8474b88c6ff243a2de6640d032561',
        nextControllerRef: -1,
        targetRef: 17,
        grow: 0.3333333432674408,
        fade: 0.3333333432674408,
        trailingBytes: 0,
      },
    },
  );

  const elFlip = elModel.payloads.flipControllers[0];
  const elMorph = elModel.payloads.morphControllers;
  recorder.check(
    'evidence.nif.el_portal.flipPayload',
    'animation',
    'el_portal NiFlipController 6 refs / 2 embedded textures',
    {
      blockIndex: elFlip.blockIndex,
      controllerPayloadBytes: elFlip.controllerPayloadBytes,
      controllerPayloadSha256: elFlip.controllerPayloadSha256,
      controller: elFlip.controller,
      resolvedSourceTextures: elFlip.resolvedSourceTextures,
      runtimePlaybackObserved: elFlip.runtimePlaybackObserved,
      runtimeStatus: elFlip.runtimeStatus,
    },
    {
      blockIndex: 16,
      controllerPayloadBytes: 66,
      controllerPayloadSha256:
        'e156446e72aeaaa840d41a481f60006dab66bb7af0503e352e8cc517206e6c82',
      controller: {
        nextControllerRef: -1,
        flags: 8,
        frequency: 1,
        phase: 0,
        startTime: 0,
        endTime: 0.20000001788139343,
        targetRef: 15,
        textureSlot: 0,
        delta: 0.03333333507180214,
        sourceCount: 6,
        textureRefs: [17, 17, 17, 19, 19, 19],
      },
      resolvedSourceTextures: [
        { blockIndex: 17, pixelDataRef: 18 },
        { blockIndex: 19, pixelDataRef: 20 },
      ],
      runtimePlaybackObserved: null,
      runtimeStatus: 'open',
    },
  );
  recorder.check(
    'evidence.nif.el_portal.morphPayloads',
    'animation',
    'el_portal 39 个 morph controllers/data 统一布局与静态投影边界',
    {
      visibility: {
        morphExcludedShapeCount:
          elModel.visibility.morphExcludedShapeCount,
        morphExcludedShapeFlags:
          elModel.visibility.morphExcludedShapeFlags,
        morphExcludedShapesWithBit0ClearCount:
          elModel.visibility.morphExcludedShapesWithBit0ClearCount,
      },
      controllerCount: elMorph.count,
      allControllersUniform: elMorph.allControllersUniform,
      uniqueControllerSummary: elMorph.uniqueControllerSummary,
      dataCount: elMorph.dataCount,
      allDataUniform: elMorph.allDataUniform,
      payloadBytesPerData: elMorph.payloadBytesPerData,
      dataAggregateSha256: elMorph.dataAggregateSha256,
      controllerAggregateSha256: elMorph.controllerAggregateSha256,
      keyTimes: elMorph.keyTimes,
      keyValues: elMorph.keyValues,
      runtimeEvaluationObserved: elMorph.runtimeEvaluationObserved,
      runtimeStatus: elMorph.runtimeStatus,
      correction: elModel.morphProjectionCorrection,
    },
    {
      visibility: {
        morphExcludedShapeCount: 39,
        morphExcludedShapeFlags: [212],
        morphExcludedShapesWithBit0ClearCount: 39,
      },
      controllerCount: 39,
      allControllersUniform: true,
      uniqueControllerSummary: {
        nextControllerRef: -1,
        flags: 12,
        frequency: 1,
        startTime: 0,
        endTime: 0.3333333432674408,
        alwaysUpdate: false,
      },
      dataCount: 39,
      allDataUniform: true,
      payloadBytesPerData: [425],
      dataAggregateSha256:
        '056c0126a0efce78d99ef90dbbca2bf985026ed83d20ac8288b9b69cce883606',
      controllerAggregateSha256:
        'e9625b60cd1af06126f501d7b530e36bcf3be1af30b4b166c1667899d4dd959a',
      keyTimes: [0, 0.3333333432674408],
      keyValues: [0, 1],
      runtimeEvaluationObserved: null,
      runtimeStatus: 'open',
      correction: {
        productEnvironmentMeshContainsMorphExcludedRule: false,
        sharedMorphShapeCount: 39,
        sharedMorphShapesWithBit0ClearCount: 39,
        originalRuntimeVisibility: null,
        runtimeVisibilityStatus: 'open',
      },
    },
  );

  recorder.check(
    'evidence.nif.el_portal.pixelPayloads',
    'texture',
    'el_portal 两个 NiPixelData 144 B metadata + pixels',
    elModel.payloads.pixelData.map((entry) => ({
      blockIndex: entry.blockIndex,
      payloadBytes: entry.payloadBytes,
      payloadSha256: entry.payloadSha256,
      metadataBytes: entry.metadataBytes,
      metadataSha256: entry.metadataSha256,
      pixelOffset: entry.pixelOffset,
      pixelBytes: entry.pixelBytes,
      pixelSha256: entry.pixelSha256,
      mipmapCount: entry.mipmapCount,
      bytesPerPixel: entry.bytesPerPixel,
      width: entry.width,
      height: entry.height,
    })),
    [
      {
        blockIndex: 18,
        payloadBytes: 21_996,
        payloadSha256:
          'ce7f461abef2362fd6ca856c544bef9fb9627a520a45dab1295363790350505a',
        metadataBytes: 144,
        metadataSha256:
          '7dcc1cfda29867aeed01e9b1d33ee8295e5b14122e57607c5018792b5c14f129',
        pixelOffset: 144,
        pixelBytes: 21_852,
        pixelSha256:
          'd05ded4f163a8060f8508c62b1c59b5eef7c1d33e4a31b91eb508aa749d428ec',
        mipmapCount: 8,
        bytesPerPixel: 4,
        width: 32,
        height: 128,
      },
      {
        blockIndex: 20,
        payloadBytes: 21_996,
        payloadSha256:
          'dc413cda2180a6379e2a2f94047393d003459584f221cba926e192b6d7c3aacb',
        metadataBytes: 144,
        metadataSha256:
          '7dcc1cfda29867aeed01e9b1d33ee8295e5b14122e57607c5018792b5c14f129',
        pixelOffset: 144,
        pixelBytes: 21_852,
        pixelSha256:
          '031e18a5c1b809fa19019011ee7e50c13736cd4e9c10aaccdeb16440259cf294',
        mipmapCount: 8,
        bytesPerPixel: 4,
        width: 32,
        height: 128,
      },
    ],
  );

  const fireControllers =
    fireModel.payloads.particleSystemControllers;
  const fireGrowFades = fireModel.payloads.particleGrowFades;
  recorder.check(
    'evidence.nif.ge_fire02.particlePayloads',
    'animation',
    'ge_fire02 三组粒子系统/40 B 状态候选/GrowFade 静态负载',
    {
      controllers: fireControllers.map((entry) => ({
        blockIndex: entry.blockIndex,
        targetBlockIndex: entry.targetBlockIndex,
        targetType: entry.targetType,
        dataBlockIndex: entry.dataBlockIndex,
        payloadBytes: entry.payloadBytes,
        payloadSha256: entry.payloadSha256,
        header: entry.header,
        tailBytes: entry.tailBytes,
        tailSha256: entry.tailSha256,
        slotCount: entry.slotCount,
        activeCount: entry.activeCount,
        recordBytes: entry.recordBytes,
        firstRecordBytesHex: entry.firstRecordBytesHex,
        consecutiveSlotIndexPrefix: entry.consecutiveSlotIndexPrefix,
        matchingSlotIndexCount: entry.matchingSlotIndexCount,
        trailingBytesHex: entry.trailingBytesHex,
        initialPositionCorrelation: {
          slotIndex: entry.initialPositionCorrelation.slotIndex,
          maxAbsDifference: roundNumber(
            entry.initialPositionCorrelation.maxAbsDifference,
            6,
          ),
        },
      })),
      growFades: fireGrowFades.map((entry) => ({
        blockIndex: entry.blockIndex,
        payloadBytes: entry.payloadBytes,
        payloadSha256: entry.payloadSha256,
        nextControllerRef: entry.nextControllerRef,
        targetRef: entry.targetRef,
        grow: entry.grow,
        fade: entry.fade,
        trailingBytes: entry.trailingBytes,
      })),
    },
    {
      controllers: [
        {
          blockIndex: 23,
          targetBlockIndex: 22,
          targetType: 'NiRotatingParticles',
          dataBlockIndex: 29,
          payloadBytes: 1394,
          payloadSha256:
            '7f7d2047e93f7345fce5681ddce2959ed6949c4248a6123802fb9f03b71f67fd',
          header: {
            nextControllerRef: -1,
            flags: 8,
            frequency: 1,
            phase: 0,
            startTime: 0,
            endTime: 3.3333334922790527,
            targetRef: 22,
          },
          tailBytes: 1368,
          tailSha256:
            'b34f334095830238a8c9a1be312130911bc2e6dc560c3a4b377dbfe502bf67bc',
          slotCount: 31,
          activeCount: 5,
          recordBytes: 40,
          firstRecordBytesHex:
            '8bc2dfc2cd544b4257eaa342bbfb643fdf4bf13dc6d7dc3e06a4e63e11ac52400000000000000000',
          consecutiveSlotIndexPrefix: 7,
          matchingSlotIndexCount: 7,
          trailingBytesHex: 'ffffffff18000000ffffffff01',
          initialPositionCorrelation: {
            slotIndex: 2,
            maxAbsDifference: 0.000031,
          },
        },
        {
          blockIndex: 35,
          targetBlockIndex: 34,
          targetType: 'NiRotatingParticles',
          dataBlockIndex: 41,
          payloadBytes: 31_914,
          payloadSha256:
            'd19126c40b5d439a21539d10840d4a505801c1eed4fa2be7de8ea1dd8a2e9bb0',
          header: {
            nextControllerRef: -1,
            flags: 8,
            frequency: 1,
            phase: 0,
            startTime: 0,
            endTime: 3.3333334922790527,
            targetRef: 34,
          },
          tailBytes: 31_888,
          tailSha256:
            '05c34d4b5a056a32f092479cf27847cc0add5c268766c7a12956bcfb816e1c41',
          slotCount: 794,
          activeCount: 38,
          recordBytes: 40,
          firstRecordBytesHex:
            '4ff35bc2326c51c2b7869d43d0d51f3e25aac9bd419a7b3f75be573f5e18993f0000000000000000',
          consecutiveSlotIndexPrefix: 41,
          matchingSlotIndexCount: 41,
          trailingBytesHex: 'ffffffff24000000ffffffff01',
          initialPositionCorrelation: {
            slotIndex: 6,
            maxAbsDifference: 0.00029,
          },
        },
        {
          blockIndex: 47,
          targetBlockIndex: 46,
          targetType: 'NiRotatingParticles',
          dataBlockIndex: 53,
          payloadBytes: 1874,
          payloadSha256:
            'f9ec340cbed4afb46661b49ea237f7a7680c18e069abc641d72480787dfb768a',
          header: {
            nextControllerRef: -1,
            flags: 8,
            frequency: 1,
            phase: 0,
            startTime: 0,
            endTime: 3.3333334922790527,
            targetRef: 46,
          },
          tailBytes: 1848,
          tailSha256:
            '0cb3e17826c72f996b0e95a879d389d0392c5c9ae7be49723172c704e030c15d',
          slotCount: 43,
          activeCount: 16,
          recordBytes: 40,
          firstRecordBytesHex:
            '8098fe40fbb5f0bec2c915430b85513e3bfcf73cd2767a3f106ef33eed1016400000000000000000',
          consecutiveSlotIndexPrefix: 17,
          matchingSlotIndexCount: 17,
          trailingBytesHex: 'ffffffff30000000ffffffff01',
          initialPositionCorrelation: {
            slotIndex: 4,
            maxAbsDifference: 9.627411,
          },
        },
      ],
      growFades: [
        {
          blockIndex: 24,
          payloadBytes: 16,
          payloadSha256:
            '4d13463f1e32d619b3fa9d71c417f2b92bbeec86f8f6a069436d995459cea54d',
          nextControllerRef: -1,
          targetRef: 23,
          grow: 0.06666667014360428,
          fade: 0.6666666865348816,
          trailingBytes: 0,
        },
        {
          blockIndex: 36,
          payloadBytes: 16,
          payloadSha256:
            '86a952ee7e71ad69376e86debcf723c3a5d2aa746772934b610a875a1c2f595c',
          nextControllerRef: -1,
          targetRef: 35,
          grow: 0.06666667014360428,
          fade: 0.4000000059604645,
          trailingBytes: 0,
        },
        {
          blockIndex: 48,
          payloadBytes: 16,
          payloadSha256:
            'e00bc9d929c5b73d1f0a21c9dc8837fe9f06a1d60804b2ce4d0ba7fcd05f5c04',
          nextControllerRef: -1,
          targetRef: 47,
          grow: 0.06666667014360428,
          fade: 0.7333333492279053,
          trailingBytes: 0,
        },
      ],
    },
  );

  recorder.check(
    'evidence.nif.runtimeBoundary',
    'animation',
    '五 NIF 动画/粒子/morph/pixel 均未观测运行态且未知字段显式 open/null',
    nifEvidenceEntries.map(({ result }) => ({
      id: result.model.id,
      kinds: result.model.staticAnimationSummary.kinds,
      runtimePlaybackObserved:
        result.model.staticAnimationSummary.runtimePlaybackObserved,
      runtimeStatus: result.model.staticAnimationSummary.runtimeStatus,
      originalRuntimeVisibility:
        result.model.visibility.originalRuntimeVisibility,
      runtimeVisibilityStatus: result.model.visibility.runtimeVisibilityStatus,
    })),
    [
      {
        id: 'es_portal',
        kinds: ['NiKeyframeController/NiKeyframeData'],
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
        originalRuntimeVisibility: null,
        runtimeVisibilityStatus: 'open',
      },
      {
        id: 'ge_portal',
        kinds: ['NiUVController/NiUVData'],
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
        originalRuntimeVisibility: null,
        runtimeVisibilityStatus: 'open',
      },
      {
        id: 'portal_1',
        kinds: [
          'NiParticleSystemController/NiRotatingParticlesData',
          'NiParticleGrowFade',
        ],
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
        originalRuntimeVisibility: null,
        runtimeVisibilityStatus: 'open',
      },
      {
        id: 'el_portal',
        kinds: [
          'NiFlipController',
          'NiGeomMorpherController/NiMorphData',
          'NiPixelData',
        ],
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
        originalRuntimeVisibility: null,
        runtimeVisibilityStatus: 'open',
      },
      {
        id: 'ge_fire02',
        kinds: [
          'NiParticleSystemController/NiRotatingParticlesData',
          'NiParticleGrowFade',
        ],
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
        originalRuntimeVisibility: null,
        runtimeVisibilityStatus: 'open',
      },
    ],
  );

  const portalMessageParams = [0x1234, 10101, 0x5678, 0x9abc];
  const encodedPortalMessage = encodeEventMessage({
    actorId: 11,
    targetId: 22,
    type: 0x0e,
    duePulse: 70,
    paramWords: portalMessageParams,
    next: 0,
  });
  const decodedPortalMessage = decodeEventMessage(encodedPortalMessage);
  recorder.check(
    'evidence.eventMessage.portalHigh16',
    'events',
    'eventmsg 28 B: portalID 存于 +0x12 高 16 位，初始 next=0',
    {
      bytes: decodedPortalMessage.bytes,
      actorId: decodedPortalMessage.actorId,
      targetId: decodedPortalMessage.targetId,
      type: decodedPortalMessage.type,
      duePulse: decodedPortalMessage.duePulse,
      paramWords: decodedPortalMessage.paramWords,
      portalId: decodedPortalMessage.portalId,
      portalWordHex: decodedPortalMessage.portalWordHex,
      packedLowWordHex: decodedPortalMessage.packedLowWordHex,
      next: decodedPortalMessage.next,
      sha256: decodedPortalMessage.sha256,
    },
    {
      bytes: 28,
      actorId: 11,
      targetId: 22,
      type: 14,
      duePulse: 70,
      paramWords: portalMessageParams,
      portalId: 10101,
      portalWordHex: '7527',
      packedLowWordHex: '34127527',
      next: 0,
      sha256: sha256(encodedPortalMessage),
    },
  );

  let eventQueue = [];
  for (const entry of [
    { id: 'due30', duePulse: 30 },
    { id: 'due10a', duePulse: 10 },
    { id: 'due20', duePulse: 20 },
    { id: 'due10b', duePulse: 10 },
  ]) {
    eventQueue = insertEventMessage(eventQueue, entry);
  }
  const eventPump = pumpEventMessages(eventQueue, 20);
  recorder.check(
    'evidence.eventMessage.queue',
    'events',
    'duePulse 升序、相同 duePulse 后插、<= currentPulse 泵出',
    {
      queue: eventQueue,
      pump: eventPump,
    },
    {
      queue: [
        { id: 'due10a', duePulse: 10 },
        { id: 'due10b', duePulse: 10 },
        { id: 'due20', duePulse: 20 },
        { id: 'due30', duePulse: 30 },
      ],
      pump: {
        processed: [
          { id: 'due10a', duePulse: 10 },
          { id: 'due10b', duePulse: 10 },
          { id: 'due20', duePulse: 20 },
        ],
        remaining: [{ id: 'due30', duePulse: 30 }],
      },
    },
  );

  const renderedPortalsByZone = new Map();
  for (const [zoneKey, world] of WORLDS.entries()) {
    const zoneId = Number(zoneKey);
    const renderData = resolvePortalRenderData(world);
    renderedPortalsByZone.set(
      zoneId,
      new Set(renderData.map((entry) => entry.id)),
    );
    recorder.check(
      `evidence.web.renderData.zone${zoneId}`,
      'web',
      `Zone ${zoneId} resolvePortalRenderData 数量`,
      renderData.length,
      0,
    );
  }

  const directType6ByGateCode = new Map();
  const portalAnchorRowById = new Map(
    portalAnchors.map((row) => [row.portalId, row]),
  );
  for (const record of matchedType6Records) {
    for (const matchedGate of record.matchedGates) {
      const list = directType6ByGateCode.get(matchedGate.gateCode) ?? [];
      list.push({
        tobKey: record.key,
        typeId: record.typeId,
        flags: record.flags,
        noconvertId: record.noconvert.id,
        noconvertFileName: record.noconvert.fileName,
        activeZpid: matchedGate.routeZpid,
        activeZoningPointPhysicalIndex:
          matchedGate.zoningPointPhysicalIndex,
      });
      directType6ByGateCode.set(matchedGate.gateCode, list);
    }
  }

  const commonImplementationRequirement = {
    resource:
      '保留直接/启发式/未闭合三层；只有 TOB type6→active ZoningPoint 直接证据才能标记 direct。',
    visibility:
      '原版逐门运行态可见性必须保持 null/open；不得从静态 flags 或当前 Web visible=false 反推。',
    animation:
      'NIF keyframe/UV/flip/morph/particle/GrowFade/pixel payload 只作静态归档；运行态播放与合成保持 open。',
    collision:
      'ZoningPoint AABB/trigger、NIF 候选、原版 world+0xffb4 空间树查询、Web canOccupy 必须分层。',
    event:
      'eventmsg 代表链为静态闭合；逐门 Event/skill 绑定、触发频率与真实泵出不闭合。',
    landing:
      '0.1f/10f 偏移公式静态闭合；RNG seed、样本与运行态落点保持 open。',
  };
  const commonFailureAssertions = [
    '不得宣称 36 门均已拥有原版直接模型绑定。',
    '不得宣称 6 个启发式或 26 个无证据门已直接闭合；它们包含于 32 个未直接闭合门。',
    '不得把当前 Web 0/36 渲染或静态 m_bAppCulled 写成原版运行态可见性。',
    '不得把 morphExcluded 静态投影规则写成原版不可见证明。',
    '不得把 NIF 碰撞候选、Web candidate-diagnostic-only 或触发盒写成原版权威碰撞。',
    '不得把 E94 0 行 Event 表与 zoned 28 B eventmsg 队列混为一体。',
    '不得宣称 live 1:1、RNG seed、在线落点或原版运行态已观测。',
  ];

  const gates36 = gates.map((gate) => {
    const directType6Matches = directType6ByGateCode.get(gate.code) ?? [];
    const directModelId = directType6Matches.length > 0
      ? 'portal_1'
      : null;
    const webCurrentRendered = renderedPortalsByZone
      .get(gate.zoneId)
      ?.has(gate.gateId) ?? false;
    const webCurrentResolvedModelId = resolvePortalModelId(gate);
    const resourceBindingClass = directType6Matches.length > 0
      ? 'direct'
      : gate.exactAnchor
        ? 'heuristic'
        : 'no-evidence';
    const unclosedDirectResourceBinding = resourceBindingClass !== 'direct';
    const directPortal1 = resourceBindingClass === 'direct'
      ? portal1Model
      : null;
    const heuristicEsPortal = resourceBindingClass === 'heuristic'
      ? esModel
      : null;
    const collisionModel = directPortal1 ?? heuristicEsPortal ?? null;
    const currentWebAnimationKinds = webCurrentResolvedModelId === 'es_portal'
      ? esModel.staticAnimationSummary.kinds
      : geModel.staticAnimationSummary.kinds;
    const bindingStaticCandidates = directPortal1
      ? [
          {
            modelId: 'portal_1',
            source: 'tob-type6+noconvert-id3',
            kinds: portal1Model.staticAnimationSummary.kinds,
            particleSystems: portal1Model.particleSystems.map((entry) => ({
              shapeBlockIndex: entry.shapeBlockIndex,
              particleRadius: entry.particleRadius,
              activeParticleCount: entry.activeParticleCount,
              slotCount: entry.slotCount,
              stateCandidateLayout:
                '40-B candidate records after 141-B state header + 13-B tail; semantics open',
              dataPayloadSha256: entry.dataPayloadSha256,
            })),
          },
        ]
      : heuristicEsPortal
        ? [
            {
              modelId: 'es_portal',
              source: 'web-replica-temporary-exact-anchor',
              kinds: heuristicEsPortal.staticAnimationSummary.kinds,
              keyframePayloadSha256:
                heuristicEsPortal.payloads.keyframes[0].payloadSha256,
              runtimeStatus: 'open',
            },
          ]
        : [];
    return {
      ...gate,
      directResourceBinding: directType6Matches.length > 0
        ? {
            status: 'closed-static-direct',
            modelId: 'portal_1',
            source: 'tob-type6+noconvert-id3',
            tobType6Matches: directType6Matches,
          }
        : gate.exactAnchor
          ? {
              status: 'open-heuristic-only',
              modelId: 'es_portal',
              source: 'web-replica-temporary-exact-anchor',
              anchorPortalId: gate.anchorPortalId,
            }
          : {
              status: 'open-no-direct-evidence',
              modelId: null,
              source: null,
            },
      resourceBindingClass,
      unclosedDirectResourceBinding,
      webCurrentResolvedModelId,
      webCurrentRendered,
      directTobEvidence: {
        matched: directType6Matches.length > 0,
        modelId: directModelId,
        type6Records: directType6Matches,
      },
      exactAnchorHeuristic: gate.exactAnchor
        ? {
            modelId: 'es_portal',
            anchorPortalId: gate.anchorPortalId,
            anchorPortalCoordinates: gate.anchorPortalCoordinates,
            rawPortalAnchorRow:
              portalAnchorRowById.get(gate.anchorPortalId) ?? null,
            source: 'web-replica-temporary',
          }
        : null,
      directModelMismatch: Boolean(
        directModelId && directModelId !== gate.modelAssetId
      ),
      runtimeVisibility: {
        observed: null,
        status: 'open',
        currentWebVisible: gate.visible,
        currentWebVisibleInWorld: gate.visibleInWorld,
        currentWebRendered: webCurrentRendered,
        boundary:
          '静态 flags/当前 Web 过滤结果不能替代原版逐帧 m_bAppCulled 与对象实例状态。',
      },
      animationEvidence: {
        currentWebModelStaticKinds: currentWebAnimationKinds,
        bindingClass: resourceBindingClass,
        bindingStaticCandidates,
        runtimePlaybackObserved: null,
        runtimeStatus: 'open',
        boundary:
          '当前 Web 模型静态负载、直接/启发式绑定与运行态播放三层分开；36 门播放均未观测。',
      },
      collisionEvidence: {
        layers: {
          zoningPointAabbAndTrigger: {
            status: 'closed-static',
            routeZpid: gate.routeZpid,
            routeCombinedZoneMapping: gate.routeCombinedZoneMapping,
            triggerBox: gate.triggerBox,
            triggerBoxWorld: gate.triggerBoxWorld,
            triggerBoxAdjusted: gate.triggerBoxAdjusted,
            boundary:
              '仅服务端/当前 Web 门触发盒投影；不等同原版空间树接触命中。',
          },
          portalNifShapeFlagsPropagate: {
            status: collisionModel
              ? 'closed-static-diagnostic'
              : 'open-no-direct-model-evidence',
            modelId: collisionModel?.id ?? null,
            candidateCount:
              collisionModel?.collisionCandidates.count ?? null,
            candidateTriangleCount:
              collisionModel?.collisionCandidates.triangleCount ?? null,
            authority: 'candidate-diagnostic-only',
            boundary:
              '只序列化 shape flags/propagate/collisionEligible 候选；不是权威碰撞注册。',
          },
          originalWorldSpatialTreeQuery: {
            status: 'open',
            observed: null,
            worldField: 'world+0xffb4',
            relevantClientFunctions: [
              'FUN_004a4140',
              'FUN_004a4cd0',
              'FUN_0056f7d0',
              'FUN_00579690',
            ],
            boundary:
              '仅静态调用/LEA 锚点；逐门运行态树查询、DOP 与接触结果未观测。',
          },
          webCanOccupyIntegration: {
            status: 'candidate-diagnostic-not-integrated',
            authority: SCENE_COLLISION_AUTHORITY,
            integrated: false,
            authoritativeBlockingApplied:
              SCENE_COLLISION_CANDIDATE_INDEX_POLICY
                .authoritativeBlockingApplied,
            boundary:
              'Web canOccupy 未接入场景碰撞候选；不参与本轮权威阻挡判定。',
          },
        },
      },
      eventBinding: {
        status: 'open',
        eventId: null,
        skillOrEffectId: null,
        triggerFrequency: null,
        observed: null,
        chainStatus:
          'generic-portal-to-eventmsg-chain-closed-static; per-gate data binding unobserved',
        boundary:
          'SpawnGroup/EventID 全 0，E94 Event 表 0 行；通用 eventmsg 链不能外推为逐门触发绑定。',
      },
      runtimeEventTriggered: {
        observed: null,
        status: 'open',
      },
      runtimeLanding: {
        observed: null,
        rngSeed: null,
        sampleTrace: null,
        status: 'open',
        staticFormula:
          'distance=number(radius,area)*float32(0.1); angle=number(0,628)*float32(0.1); offset=(d*sin(angle),d*cos(angle),10)',
        boundary:
          '仅公式与常量静态闭合；逐门 seed、样本、在线落点与客户端一致性未观测。',
      },
      implementationRequirement: commonImplementationRequirement,
      failureAssertions: commonFailureAssertions,
      rollbackBoundary:
        '仅移除 E145 脚本、测试、四件输出与报告；不得回滚无关产品改动或宣称运行态接线。',
    };
  });

  const gatesByCode = new Map(gates36.map((gate) => [gate.code, gate]));
  const routeKindCounts = {};
  for (const gate of gates36) {
    routeKindCounts[gate.routeKind] =
      (routeKindCounts[gate.routeKind] ?? 0) + 1;
  }
  recorder.check(
    'evidence.gates.routeKindCounts',
    'gates',
    '36 门 routeKind 计数',
    routeKindCounts,
    { gateway: 16, dungeon: 16, island: 2, hub: 2 },
  );
  recorder.check(
    'evidence.gates.exactAnchorHeuristicSet',
    'gates',
    '6 个 Web exact-anchor es_portal 启发式门',
    gates36
      .filter((gate) => gate.resourceBindingClass === 'heuristic')
      .map((gate) => [
        gate.code,
        gate.zoneId,
        gate.destinationZoneId,
        gate.anchorPortalId,
        gate.exactAnchorHeuristic.rawPortalAnchorRow?.destinationZoneId,
        gate.exactAnchorHeuristic.rawPortalAnchorRow?.x,
        gate.exactAnchorHeuristic.rawPortalAnchorRow?.y,
        gate.exactAnchorHeuristic.rawPortalAnchorRow?.z,
        gate.anchorPortalCoordinates?.x,
        gate.anchorPortalCoordinates?.y,
        gate.modelAssetId,
      ]),
    [
      ['G01', 120, 199, 12001, 120, -3048, 47858, 45, 529.4, 1941.898, 'es_portal'],
      ['G06', 199, 120, 10101, 101, -8967, 42998, 15, 1033, 12998, 'es_portal'],
      ['G12', 220, 299, 22001, 220, -2513, 9066, 257, 1487, 3566, 'es_portal'],
      ['G16', 299, 220, 20101, 201, 14685, 9149, 186, 18685, 8149, 'es_portal'],
      ['G21', 320, 399, 32001, 320, 27312, 27968, 362, 2312, 2968, 'es_portal'],
      ['G25', 399, 320, 30101, 301, 28803, 21386, 327, 3803, 1386, 'es_portal'],
    ],
  );
  recorder.check(
    'evidence.gates.directTobPortal1Set',
    'gates',
    '4 个 TOB type6→active ZP 直接 portal_1 门',
    gates36
      .filter((gate) => gate.resourceBindingClass === 'direct')
      .map((gate) => [
        gate.code,
        gate.zoneId,
        gate.destinationZoneId,
        gate.routeZpid,
        gate.directTobEvidence.modelId,
        gate.directTobEvidence.type6Records.map((entry) => entry.tobKey),
        gate.modelAssetId,
        gate.directModelMismatch,
      ]),
    [
      ['G09', 199, 299, 43, 'portal_1', ['z103:411'], 'ge_portal', true],
      ['G15', 299, 199, 44, 'portal_1', ['z203:28'], 'ge_portal', true],
      ['G19', 299, 399, 49, 'portal_1', ['z203:453'], 'ge_portal', true],
      ['G24', 399, 299, 50, 'portal_1', ['z303:75'], 'ge_portal', true],
    ],
  );
  recorder.check(
    'evidence.gates.combinedZone',
    'gates',
    '34 门 direct ZoningPoint；2 门 combined zone routeZpid=null',
    {
      directZpidCount: gates36.filter(
        (gate) => Number.isInteger(gate.routeZpid),
      ).length,
      combinedCodes: gates36
        .filter((gate) => gate.routeCombinedZoneMapping)
        .map((gate) => gate.code),
      nullZpidCodes: gates36
        .filter((gate) => gate.routeZpid === null)
        .map((gate) => gate.code),
    },
    {
      directZpidCount: 34,
      combinedCodes: ['G29', 'G33'],
      nullZpidCodes: ['G29', 'G33'],
    },
  );
  recorder.check(
    'evidence.gates.ticketRequired',
    'gates',
    '仅 G11/G35 要求 disappear item ticket',
    gates36
      .filter((gate) => gate.routeTicketRequired)
      .map((gate) => [
        gate.code,
        gate.zoneId,
        gate.destinationZoneId,
        gate.routeZpid,
        gate.routeTicket.needItemId,
        gate.routeTicket.needItemTypeLabel,
        gate.routeTicket.runtimePolicy,
      ]),
    [
      [
        'G11',
        199,
        599,
        112,
        2031,
        'disappear',
        'server-zoning-point-enforce-and-consume-ticket-v1',
      ],
      [
        'G35',
        599,
        199,
        111,
        2030,
        'disappear',
        'server-zoning-point-enforce-and-consume-ticket-v1',
      ],
    ],
  );
  const g01 = gatesByCode.get('G01');
  recorder.check(
    'evidence.gates.clampOnlyG01',
    'gates',
    '仅 G01 trigger box 被 active world bounds 裁剪',
    {
      adjustedCodes: gates36
        .filter((gate) => gate.triggerBoxAdjusted)
        .map((gate) => gate.code),
      originalLocal: g01.triggerBoxOriginalLocal,
      finalBox: g01.triggerBox,
      clampDelta: g01.triggerBoxClampDelta,
      center: {
        x: roundNumber((g01.triggerBox.min.x + g01.triggerBox.max.x) / 2),
        y: roundNumber((g01.triggerBox.min.y + g01.triggerBox.max.y) / 2),
      },
    },
    {
      adjustedCodes: ['G01'],
      originalLocal: {
        min: { x: 511.750098, y: -261.000437 },
        max: { x: 579.9, y: 103.999563 },
      },
      finalBox: {
        min: { x: 511.75, y: 0 },
        max: { x: 579.9, y: 104 },
      },
      clampDelta: {
        min: { x: 0, y: 261.000437 },
        max: { x: 0, y: 0 },
      },
      center: { x: 545.825, y: 52 },
    },
  );
  recorder.check(
    'evidence.gates.webVisibilityFlags',
    'gates',
    '36 门当前 visible=false/visibleInWorld=false 且 0 渲染',
    {
      visibleTrue: gates36.filter((gate) => gate.visible !== false).length,
      visibleInWorldTrue: gates36.filter(
        (gate) => gate.visibleInWorld !== false,
      ).length,
      webCurrentRendered: gates36.filter(
        (gate) => gate.webCurrentRendered,
      ).length,
    },
    { visibleTrue: 0, visibleInWorldTrue: 0, webCurrentRendered: 0 },
  );
  recorder.check(
    'evidence.gates.currentWebModelCounts',
    'gates',
    '当前 Web 模型投影 es_portal=6 / ge_portal=30（均不渲染）',
    {
      resolvedModelCounts: {
        es_portal: gates36.filter(
          (gate) => gate.webCurrentResolvedModelId === 'es_portal',
        ).length,
        ge_portal: gates36.filter(
          (gate) => gate.webCurrentResolvedModelId === 'ge_portal',
        ).length,
      },
      renderedCount: gates36.filter(
        (gate) => gate.webCurrentRendered,
      ).length,
    },
    {
      resolvedModelCounts: { es_portal: 6, ge_portal: 30 },
      renderedCount: 0,
    },
  );

  const directResourceGates = gates36.filter(
    (gate) => gate.resourceBindingClass === 'direct',
  );
  const heuristicResourceGates = gates36.filter(
    (gate) => gate.resourceBindingClass === 'heuristic',
  );
  const noEvidenceResourceGates = gates36.filter(
    (gate) => gate.resourceBindingClass === 'no-evidence',
  );
  const unclosedDirectGates = gates36.filter(
    (gate) => gate.unclosedDirectResourceBinding,
  );
  const resourceClosureSummary = {
    directStaticBinding: {
      count: directResourceGates.length,
      ratio: '4/36',
      gateCodes: directResourceGates.map((gate) => gate.code),
      modelId: 'portal_1',
      source: 'tob-type6-active-zoningpoint+noconvert-id3',
      currentWebModelMismatchCount:
        directResourceGates.filter((gate) => gate.directModelMismatch).length,
    },
    heuristicExactAnchor: {
      count: heuristicResourceGates.length,
      ratio: '6/36',
      gateCodes: heuristicResourceGates.map((gate) => gate.code),
      modelId: 'es_portal',
      source: 'web-replica-temporary-exact-anchor',
      subsetOfUnclosedDirectBinding: true,
    },
    unclosedDirectBinding: {
      count: unclosedDirectGates.length,
      ratio: '32/36',
      containsHeuristicSubsetCount: heuristicResourceGates.length,
      containsNoEvidenceSubsetCount: noEvidenceResourceGates.length,
      gateCodes: unclosedDirectGates.map((gate) => gate.code),
    },
    noEvidenceSubset: {
      count: noEvidenceResourceGates.length,
      gateCodes: noEvidenceResourceGates.map((gate) => gate.code),
      subsetOfUnclosedDirectBinding: true,
    },
    currentWebVisibleAndRendered: {
      count: gates36.filter((gate) => gate.webCurrentRendered).length,
      ratio: '0/36',
      basis:
        '36 门 visible=false/visibleInWorld=false；17 区 resolvePortalRenderData 合计 0。',
    },
    runtimeObserved: {
      visibilityObserved: 0,
      animationPlaybackObserved: 0,
      collisionAuthoritativeObserved: 0,
      eventTriggerObserved: 0,
      landingObserved: 0,
      anyRuntimeClosedGateCount: 0,
    },
    layeringNote:
      '主口径为 4 direct / 6 heuristic / 32 unclosed-direct；6 heuristic 是 32 unclosed 的子集，26 no-evidence 也是 32 unclosed 的子集。',
  };
  recorder.check(
    'evidence.resourceClosure.summary',
    'closure',
    '主口径严格为 4 direct / 6 heuristic / 32 unclosed-direct，并保留 26 no-evidence 子集',
    {
      direct: resourceClosureSummary.directStaticBinding.count,
      heuristic: resourceClosureSummary.heuristicExactAnchor.count,
      unclosedDirect: resourceClosureSummary.unclosedDirectBinding.count,
      heuristicSubset:
        resourceClosureSummary.unclosedDirectBinding
          .containsHeuristicSubsetCount,
      noEvidenceSubset:
        resourceClosureSummary.unclosedDirectBinding
          .containsNoEvidenceSubsetCount,
      currentWebRendered:
        resourceClosureSummary.currentWebVisibleAndRendered.count,
      runtimeObserved: resourceClosureSummary.runtimeObserved,
    },
    {
      direct: 4,
      heuristic: 6,
      unclosedDirect: 32,
      heuristicSubset: 6,
      noEvidenceSubset: 26,
      currentWebRendered: 0,
      runtimeObserved: {
        visibilityObserved: 0,
        animationPlaybackObserved: 0,
        collisionAuthoritativeObserved: 0,
        eventTriggerObserved: 0,
        landingObserved: 0,
        anyRuntimeClosedGateCount: 0,
      },
    },
  );

  const portalManifest = getPortalAssetManifest();
  const portalAssetsSummary = portalAssetSummary();
  const importerText = workspaceByKey.get('portalImporter').text;
  const modelSpecStart = importerText.indexOf('const modelSpecs = [');
  const modelSpecEnd = importerText.indexOf('\nfunction sha256', modelSpecStart);
  const modelSpecsText = importerText.slice(modelSpecStart, modelSpecEnd);
  const importerModelSpecIds = [
    ...modelSpecsText.matchAll(/id:\s*'([^']+)'/gu),
  ].map((match) => match[1]);
  const archivedModelAvailability = Object.fromEntries(
    ['portal_1', 'el_portal', 'ge_fire02'].map((id) => [
      id,
      getPortalAssetModel(id),
    ]),
  );
  const currentPortalAssets = {
    allowlistedModelIds: [...PORTAL_ASSET_MODEL_IDS],
    manifestSource: portalManifest.source,
    manifestSummary: portalManifest.summary,
    runtimeModels: portalAssetsSummary.models.map((model) => ({
      id: model.id,
      bytes: model.bytes,
      sha256: model.sha256,
      sourceEntryName: model.sourceEntryName,
      animationStatus: model.animationStatus,
      dynamicAnimationStatus: model.dynamicAnimationStatus,
      originalJoinStatus: model.originalJoinStatus,
      selectionPolicy: model.selectionPolicy,
      textureFiles: model.textureFiles,
    })),
    runtimeTextures: portalAssetsSummary.textures.map((texture) => ({
      fileName: texture.fileName,
      width: texture.width,
      height: texture.height,
      bytes: texture.bytes,
      sha256: texture.sha256,
    })),
    importerModelSpecIds,
    archivedModelAvailability,
    limitations: portalManifest.limitations,
  };
  recorder.check(
    'evidence.web.portalAssetAllowlist',
    'web',
    'Portal 资源白名单仅接入 es_portal/ge_portal 两模型和四 PNG',
    {
      allowlistedModelIds: currentPortalAssets.allowlistedModelIds,
      runtimeModelIds:
        currentPortalAssets.runtimeModels.map((model) => model.id),
      runtimeTextureFiles:
        currentPortalAssets.runtimeTextures.map((texture) => texture.fileName),
      importerModelSpecIds,
      archivedModels:
        Object.fromEntries(
          Object.entries(archivedModelAvailability)
            .map(([id, value]) => [id, value === null ? null : 'available']),
        ),
      manifestCounts: {
        sourceNifs: portalManifest.summary.sourceNifs,
        parsedModelNifs: portalManifest.summary.parsedModelNifs,
        models: portalManifest.summary.models,
        textures: portalManifest.summary.textures,
        primitives: portalManifest.summary.primitives,
      },
    },
    {
      allowlistedModelIds: ['es_portal', 'ge_portal'],
      runtimeModelIds: ['es_portal', 'ge_portal'],
      runtimeTextureFiles: [
        'es_portal_00.png',
        'es_portal_01.png',
        'ge_portal_00.png',
        'ge_portal_01.png',
      ],
      importerModelSpecIds: ['es_portal', 'ge_portal'],
      archivedModels: {
        portal_1: null,
        el_portal: null,
        ge_fire02: null,
      },
      manifestCounts: {
        sourceNifs: 5,
        parsedModelNifs: 2,
        models: 2,
        textures: 4,
        primitives: 4,
      },
    },
  );
  recorder.check(
    'evidence.web.collisionAuthority',
    'collision',
    '碰撞模块权威候选仅诊断，不接入 canOccupy',
    {
      authority: SCENE_COLLISION_AUTHORITY,
      candidateIndexPolicy: SCENE_COLLISION_CANDIDATE_INDEX_POLICY,
      authoritativeBlockingApplied:
        SCENE_COLLISION_CANDIDATE_INDEX_POLICY
          .authoritativeBlockingApplied,
    },
    {
      authority: 'candidate-diagnostic-only',
      candidateIndexPolicy: {
        status: 'candidate-diagnostic-index-applied',
        authority: 'candidate-diagnostic-only',
        candidateIndexApplied: true,
        authoritativeBlockingApplied: false,
        spatialQueryHalfExtentClientUnits: 500,
        spatialQueryHalfExtentWorldUnits: 25,
      },
      authoritativeBlockingApplied: false,
    },
  );

  const counts = {
    canonicalInputs: canonicalArtifacts.length,
    workspaceInputs: workspaceArtifacts.length,
    zonedFunctions: zonedFunctions.length,
    zonedCallEdges: zonedCallEdges.length,
    zonedNumberCallEdges: numberCallEdges.length,
    zonedAnchors: zonedAnchors.length,
    clientFunctions: clientFunctions.length,
    clientAnchors: clientAnchors.length,
    clientCalls: clientCalls.length,
    appCullScans: appCullScans.length,
    portalAnchors: portalAnchors.length,
    activeWorlds: activeZoneRowsWithBytes.length,
    mysqlTables: mysqlShapeEvidence.length,
    tobType6Records: type6Records.length,
    tobMatchedType6Records: matchedType6Records.length,
    tobExcludedType6Records: excludedType6Records.length,
    nifModels: nifEvidenceEntries.length,
    gates: gates36.length,
    directZoningPointGates: gates36.filter(
      (gate) => Number.isInteger(gate.routeZpid),
    ).length,
    combinedZoneGates: gates36.filter(
      (gate) => gate.routeCombinedZoneMapping,
    ).length,
    currentWebEsPortalModelGates: gates36.filter(
      (gate) => gate.webCurrentResolvedModelId === 'es_portal',
    ).length,
    currentWebGePortalModelGates: gates36.filter(
      (gate) => gate.webCurrentResolvedModelId === 'ge_portal',
    ).length,
    currentWebRenderedGates: gates36.filter(
      (gate) => gate.webCurrentRendered,
    ).length,
    directStaticBindingGates: directResourceGates.length,
    heuristicExactAnchorGates: heuristicResourceGates.length,
    unclosedDirectBindingGates: unclosedDirectGates.length,
    noEvidenceSubsetGates: noEvidenceResourceGates.length,
    residuals: RESIDUALS.length,
  };
  counts.assertions = recorder.entries.length;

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
    sourceSnapshot: {
      scope: 'observed-current-working-tree',
      claimedGloballyFrozen: false,
      boundary:
        'canonical 二进制/数据库/NIF 字节按 pin 校验；当前源码与导入元数据仅记录 working tree 观察快照，不宣称全局冻结。',
    },
    evidenceLevels: {
      A:
        'canonical binary/MySQL bytes, hashes, ELF/PE anchors, raw TOB/Frm/Myd/NIF payload bytes',
      B:
        'static joins, per-gate projections, collision/animation/event classifications over verified fingerprints',
      C:
        'runtime client/zoned/DB/render/animation/collision/event/landing behavior remains unobserved',
    },
    readonlyBoundary: READONLY_BOUNDARY,
    inputs: {
      canonical: canonicalArtifacts,
      workspace: workspaceArtifacts,
      tobDirectories: tobDirectoryEvidence.map((directory) => ({
        key: directory.key,
        logicalPath: directory.logicalPath,
        fileCount: directory.fileCount,
        bytes: directory.bytes,
        recordCount: directory.recordCount,
        aggregateHash: directory.aggregateHash,
        files: directory.files,
      })),
    },
    binaries: {
      zoned: {
        elf: {
          symbolCount: zonedElf.symbolCount,
          loadSegmentCount: zonedLoadCount,
          functions: zonedFunctions,
          callEdges: zonedCallEdges,
          numberCallEdges,
          anchors: zonedAnchors,
          numberDoubleConstant: {
            address: hex(NUMBER_DOUBLE_CONSTANT_ADDRESS),
            fileOffset: numberDoubleOffset,
            bytesHex: numberDoubleBytesHex,
            value: numberDoubleValue,
          },
          teleportFloatConstant: teleportConstant,
        },
        numberRange: {
          formula:
            'low + trunc((high-low+1) * randomSample / 2^31), operands swapped when first>second',
          range: 'low..high inclusive',
          randomSampleRange: '[0, 2^31)',
          x87ControlWordAnchor: '0x08064fe5: mov byte [ebp-7],0x0c',
          fixtures: numberRangeFixtures,
          boundary:
            '静态整数区间/截断夹具闭合；随机源状态、采样时刻与 x87 极端边界未运行态观测。',
        },
        teleportFormula: {
          distance: 'distance = number(radius, area) * float32(0.1)',
          angle: 'angleRadians = number(0, 628) * float32(0.1)',
          position:
            '(x + distance*sin(angleRadians), y + distance*cos(angleRadians), z + 10)',
          fixtures: teleportLandingFixtures,
          gateFixtures: teleportGateFixtures,
          boundary:
            '常量、调用与算术路径静态闭合；number() RNG seed/样本、调用频率与运行态落点保持 open。',
        },
      },
      client: {
        pe: {
          functions: clientFunctions,
          anchors: clientAnchors,
          calls: clientCalls,
          appCullScans,
        },
        appCullControlBoundary: {
          scans:
            '全 PE .text 静态扫描：13 read-bit0 / 44 or-bit0 / 37 word-clear / 5 byte-clear / 7 direct-write-one。',
          collector:
            'FUN_0043bb40 在 0x0043bb58 test bit0，位为 1 直接跳到返回 0（跳过收集）。',
          enqueue:
            'FUN_006087d0 在 renderer ready 后直接 vtable+0x30，自身无 bit0 测试。',
          scene:
            'FUN_0056bed0/0056bfe0 设置 collision/nocollision-group/scheduler bit0；loader FUN_0056f0f0/0056f530 在安装前后读写/清位；world 0x0057aba9 清位。',
          nocollision:
            'FUN_00584880 读取 NiStringExtraData RTTI/字符串 nocollision，调用 set propagate=4，并递归自身。',
          collisionMask:
            'FUN_00568290 在 0x005682a1 对 object+8 清 0xfff9，不直接写 world+0xffb4。',
          spatialTree:
            'world+0xffb4 五处 LEA（0x57879e/0x579c71/0x57a489/0x57daec/0x57e4bc）及 FUN_004a4140→FUN_004a4cd0 静态分派锚点闭合；运行态逐对象分派与碰撞结果 open。',
          serialization:
            '0x005b9781 锚点为 m_bAppCulled serialization bit0。',
          boundary:
            '以上为静态字节/控制流证据；真实帧时序、对象实例状态、逐门可见性与接触结果未观测。',
        },
      },
    },
    tables: {
      mysql: mysqlShapeEvidence,
      portalAnchors,
      portalAnchorSemantics:
        'Portal.zoneID 是目的地锚点语义；anchor 仅用于静态资源/触发投影，不等同来源 gate 定义。',
      activeWorldBounds: activeZoneRowsWithBytes.map((row) => ({
        zoneId: row.zoneId,
        bounds: row.bounds,
        physicalIndex: row.physicalIndex,
        sourceOffset: row.sourceOffset,
        rawRecordSha256: row.rawRecordSha256,
      })),
      zoningPointRowsAvailable: zoningPointRows.length,
      activeZoningPointRowCount: activeZoningPointRows.length,
      spawnGroup: spawnGroupEvidence,
      eventIdImports: {
        content: contentEventIdRows,
        objects: objectEventIdRows,
      },
    },
    events: {
      eventContractE94: eventContractSummary,
      spawnGroup: spawnGroupEvidence,
      contentAndObjects: {
        content: contentEventIdRows,
        objects: objectEventIdRows,
      },
      eventMessageModel: {
        nodeBytes: EVENT_MESSAGE_BYTES,
        offsets: {
          actorId: '0x00',
          targetId: '0x04',
          type: '0x08',
          duePulse: '0x0c',
          param5Low16: '0x10',
          portalIdParam4High16: '0x12',
          param7Low16: '0x14',
          param6High16: '0x16',
          next: '0x18',
        },
        packing:
          'word[0x10]=param5|(param4<<16); word[0x14]=param7|(param6<<16)',
        portalId: 'high16@0x12 decoded as unsigned 16-bit',
        duePulseFormula: 'get_current_pulse()+delay',
        queueOrder:
          'ascending duePulse; equal duePulse appended after existing',
        pumpCondition: 'head.duePulse <= get_current_pulse()',
        syntheticPortalAndQueue: {
          message: decodedPortalMessage,
          queue: eventQueue,
          pump: eventPump,
        },
        callChainEdgeIds: zonedCallEdges.map((entry) => entry.id),
        boundary:
          '代表调用链与 28 B 队列静态闭合；Event.frm/MYD 为独立 0 行表，逐门 Event/skill 绑定与运行态泵出 open。',
      },
    },
    tob: {
      recordBytes: TOB_RECORD_BYTES,
      layout: {
        type: 'u32@0',
        typeId: 'u16@4',
        flags: 'u16@6',
        clientX: 'f32@8',
        clientY: 'f32@12',
        elevation: 'f32@16',
        transformA: 'f32@20',
        transformB: 'f32@24',
        boundExtent: 'f32@28',
      },
      directories: tobDirectoryEvidence.map((directory) => ({
        key: directory.key,
        logicalPath: directory.logicalPath,
        fileCount: directory.fileCount,
        bytes: directory.bytes,
        recordCount: directory.recordCount,
        aggregateHash: directory.aggregateHash,
        aggregateHashBasis: directory.aggregateHashBasis,
        files: directory.files,
      })),
      noconvert: noconvertArchive,
      type6Records,
      matchedRecords: matchedType6Records,
      excludedRecords: excludedType6Records,
      matchingPolicy: [
        'serverX=clientX/20; serverY=clientY/20',
        'containment only against ZoningPoint rows whose ZoneID is in active17',
        'join to Web gate by (ZoneID,ToZoneID,ZPID), never by TOB filename ownership',
        'noconvert typeId maps byte-id directly to NIF fileName',
      ],
    },
    nifs: {
      parserOptions: {
        extraBlockTypes: [
          ...ENVIRONMENT_EXTRA_BLOCK_TYPES,
          ...NIF_MAGIC_BLOCK_TYPES,
        ],
        parsedExtraBlockTypes: [
          ...ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
          ...NIF_MAGIC_PARSED_BLOCK_TYPES,
        ],
      },
      models: nifEvidenceEntries.map(({ result }) => result.model),
      boundaries: [
        '可见性 appCulled 为静态 flags 投影；morphExcluded 仅有验证侧规则，不是原版不可见证明。',
        'bounds 为可见 shape 几何的 local/scene/web 投影；web=(x,z,-y)。',
        '粒子仅保留候选 40 B 状态布局、计数与哈希；不是完整粒子模拟器。',
        'NiPixelData 仅确认 144 B 前置 metadata 与后续 pixel bytes，不猜测其余未知字段。',
        '所有动画/粒子/morph/贴图运行态字段显式 null/open。',
      ],
    },
    gates36: {
      sortingPolicy:
        'Enumerate 17 WORLDS in Map order, then sort by numeric (zoneId,destinationZoneId).',
      routeKindCounts,
      gates: gates36,
      resourceClosureSummary,
      currentWebRenderData: {
        perWorld: [...renderedPortalsByZone.entries()].map(
          ([zoneId, ids]) => ({ zoneId, visibleRenderCount: ids.size }),
        ),
        totalVisibleRenderCount: [...renderedPortalsByZone.values()]
          .reduce((sum, ids) => sum + ids.size, 0),
      },
    },
    web: {
      portalAssets: currentPortalAssets,
      renderer: {
        resolvePortalModelIdSource:
          'explicit es/ge modelAssetId else exactAnchor ? es_portal : ge_portal',
        resolvePortalRenderDataTotal: 0,
        filters:
          'portal?.visible !== false && portal?.visibleInWorld !== false',
        renderDataFilterLine: sourceAnchors.find(
          (entry) => entry.id === 'source.renderer.renderDataFilter',
        ).line,
        preloadFilterLine: sourceAnchors.find(
          (entry) => entry.id === 'source.renderer.preloadFilter',
        ).line,
        drawFilterLine: sourceAnchors.find(
          (entry) => entry.id === 'source.renderer.drawFilter',
        ).line,
      },
      serverRoutes: {
        modelRoutePattern:
          '/^\\/api\\/portal-assets\\/meshes\\/(es_portal|ge_portal)\\.json$/i',
        textureRoutePattern:
          '/^\\/api\\/portal-assets\\/textures\\/((?:es|ge)_portal_0[01]\\.png)$/i',
        modelRouteLine: sourceAnchors.find(
          (entry) => entry.id === 'source.server.modelRoute',
        ).line,
        textureRouteLine: sourceAnchors.find(
          (entry) => entry.id === 'source.server.textureRoute',
        ).line,
      },
      importer: {
        modelSpecIds: importerModelSpecIds,
        convertedModelIds: ['es_portal', 'ge_portal'],
        archivedUnconvertedModelIds: [
          'portal_1', 'el_portal', 'ge_fire02',
        ],
      },
      collision: {
        authority: SCENE_COLLISION_AUTHORITY,
        candidateIndexPolicy: SCENE_COLLISION_CANDIDATE_INDEX_POLICY,
        canOccupySourceLine: sourceAnchors.find(
          (entry) => entry.id === 'source.worlds.authoritativeCanOccupy',
        ).line,
        layers: [
          'ZoningPoint/ZoneData AABB 与当前 Web trigger/combined exit band',
          'Portal NIF shape flags/propagate 静态诊断候选',
          '原版 world+0xffb4/TOB 空间树运行态查询（open）',
          'Web scene-collision/canOccupy（candidate-diagnostic-only，未接入）',
        ],
      },
      sourceAnchors,
    },
    implementationContract: {
      requiredStaticBehavior: [
        '保持 36 门稳定编号与 (zoneId,destinationZoneId) 数值排序；routeZpid 只能来自 active ZoningPoint join。',
        'TOB type6 仅在 server coords 命中 active ZoningPoint 后按 (ZoneID,ToZoneID,ZPID) 映射到门；不得按 TOB 文件名归属。',
        '严格使用 4 direct / 6 heuristic / 32 unclosed-direct 主口径；6 heuristic 与 26 no-evidence 都是 32 unclosed-direct 的子集。',
        '当前 Web visible=false/visibleInWorld=false 导致 0/36 渲染；只允许 es_portal/ge_portal，三份归档模型不得宣称已接入。',
        'morphExcluded 仅为验证侧静态投影规则；el_portal 39 shapes bit0 均为 0，不得写成原版不可见。',
        'NIF keyframe/UV/flip/morph/particle/GrowFade/pixel payload 只作静态归档解释，不得宣称运行态播放或合成。',
        '碰撞四层必须分开：ZoningPoint/trigger、NIF 候选、world+0xffb4 原版空间树、Web canOccupy 诊断边界。',
        'eventmsg 28 B 代表链与 E94 0 行 Event 表分层；不得外推逐门 Event/skill 绑定或在线触发。',
      ],
      prohibitedClaims: [
        '不得宣称 36 门都已有原版直接模型资源绑定。',
        '不得把 6 heuristic 写成独立已闭合资源，或将 26 no-evidence 与 32 unclosed 混为互斥口径。',
        '不得宣称 4 个 portal_1 门已在 Web 使用 portal_1 渲染或播放粒子。',
        '不得宣称 el_portal/ge_fire02/portal_1 已完成浏览器转换、贴图合成或动画接线。',
        '不得宣称当前 Web 有可见门；当前实际渲染为 0/36。',
        '不得宣称 morphExcluded、scene-collision 候选、静态 flags/bounds 等价于原版运行态不可见/碰撞。',
        '不得宣称 E145 已达 live 1:1。',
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

function outputEntry(value) {
  const buffer = Buffer.from(value, 'utf8');
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

export async function buildClosureContract({ evidence } = {}) {
  const resolvedEvidence = evidence ?? await buildOriginalEvidence();
  validateDocument(resolvedEvidence, EVIDENCE_SCHEMA, EVIDENCE_NAME);
  const evidenceText = stableJson(resolvedEvidence);
  const evidenceIdentity = outputEntry(evidenceText);
  const evidenceAssertionIds = new Set(
    resolvedEvidence.assertions.map((entry) => entry.id),
  );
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
      'E145-C01',
      '36 门与 17 active zones 稳定投影闭合；资源主口径严格为 4 direct / 6 heuristic / 32 unclosed-direct，6 heuristic 与 26 no-evidence 均位于 32 unclosed-direct 内。',
      [
        'evidence.input.zoned.sha256',
        'evidence.gates.count36',
        'evidence.gates.sortedSequence',
        'evidence.gates.directTobPortal1Set',
        'evidence.gates.exactAnchorHeuristicSet',
        'evidence.resourceClosure.summary',
      ],
    ),
    claim(
      'E145-C02',
      '当前 Web 36 门 visible=false/visibleInWorld=false，17 区 resolvePortalRenderData 合计 0；原版逐门运行态可见性保持 null/open。',
      [
        'evidence.gates.webVisibilityFlags',
        'evidence.web.renderData.zone120',
        'evidence.nif.runtimeBoundary',
        'evidence.source.renderer.renderDataFilter.occurrences',
      ],
    ),
    claim(
      'E145-C03',
      '五份 NIF 的 keyframe/UV/flip/morph/particle/GrowFade/NiPixelData 静态负载、40 B 状态候选与哈希闭合；运行态播放、仿真、morph 求值与贴图合成保持 open。',
      [
        'evidence.nif.es_portal.keyframePayload',
        'evidence.nif.ge_portal.uvPayload',
        'evidence.nif.portal_1.particleAndStatePayload',
        'evidence.nif.el_portal.flipPayload',
        'evidence.nif.el_portal.morphPayloads',
        'evidence.nif.el_portal.pixelPayloads',
        'evidence.nif.ge_fire02.particlePayloads',
      ],
    ),
    claim(
      'E145-C04',
      'el_portal 的 39 个 morph shapes 为验证侧 morphExcluded 静态投影，39/39 bit0=0；产品 environment-mesh 不含该规则，不得写成原版不可见。',
      [
        'evidence.nif.el_portal.morphPayloads',
        'evidence.source.environmentMesh.noMorphExcludedProductRule.occurrences',
        'evidence.source.environmentMesh.bitSemantics.occurrences',
      ],
    ),
    claim(
      'E145-C05',
      '客户端 .text 全扫描 13 read-bit0 / 44 or-bit0 / 37 word-clear / 5 byte-clear / 7 direct-write-one，并闭合 collector/enqueue/loader/world/nocollision/空间树静态控制流。',
      [
        'evidence.pe.appCullScan.readBit0.count',
        'evidence.pe.appCullScan.orBit0.count',
        'evidence.pe.appCullScan.clearWordBit0.count',
        'evidence.pe.appCullScan.clearByteBit0.count',
        'evidence.pe.appCullScan.directByteWriteOne.count',
        'evidence.pe.appCullScan.clearByteAddresses',
        'evidence.pe.appCullScan.directWriteOneAddresses',
        'evidence.pe.anchor.collector.skipBranch',
        'evidence.pe.anchor.collision.nocollisionRtti',
      ],
    ),
    claim(
      'E145-C06',
      '碰撞四层严格分开：ZoningPoint/trigger 静态投影、Portal NIF 诊断候选、原版 world+0xffb4 空间树查询 open、Web canOccupy candidate-diagnostic-only。',
      [
        'evidence.gates.clampOnlyG01',
        'evidence.web.collisionAuthority',
        'evidence.source.sceneCollision.authority.occurrences',
        'evidence.source.worlds.authoritativeCanOccupy.occurrences',
        'evidence.pe.anchor.collision.clearMaskLow',
        'evidence.pe.call.spatial.dispatch.target',
      ],
    ),
    claim(
      'E145-C07',
      'zoned Portal→eventmsg→teleport 的 20 条代表直接调用边、28 B 节点与 duePulse 队列语义闭合；E94 Event 表 0 行、SpawnGroup 32,069 行 EventID 全 0，逐门 Event/skill 绑定 open。',
      [
        'evidence.zoned.call.process_zone.make_eventmsg.target',
        'evidence.zoned.call.event_process.do_event_teleport.target',
        'evidence.eventMessage.portalHigh16',
        'evidence.eventMessage.queue',
        'evidence.eventContractE94.separation',
        'evidence.spawnGroup.eventIdZero',
        'evidence.eventIdImports.zero',
      ],
    ),
    claim(
      'E145-C08',
      'number() 区间截断、0.1f/10f 常量与 teleport 落点公式/静态门控闭合；RNG seed、样本、调用时机与在线落点保持 open。',
      [
        'evidence.zoned.numberDoubleConstant',
        'evidence.zoned.teleportConstant.values',
        'evidence.zoned.numberRange.fixtures',
        'evidence.zoned.teleportLanding.fixtures',
        'evidence.zoned.teleportGates.fixtures',
      ],
    ),
  ];
  const unknownEvidenceReferences = claims.flatMap((entry) => (
    entry.evidenceIds
      .filter((id) => !evidenceAssertionIds.has(id))
      .map((id) => `${entry.id}:${id}`)
  ));

  const gateSequence = resolvedEvidence.gates36.gates.map((gate) => ({
    code: gate.code,
    route: `${gate.zoneId}->${gate.destinationZoneId}`,
    routeZpid: gate.routeZpid,
    resourceBindingClass: gate.resourceBindingClass,
    unclosedDirectResourceBinding: gate.unclosedDirectResourceBinding,
    webCurrentResolvedModelId: gate.webCurrentResolvedModelId,
    webCurrentRendered: gate.webCurrentRendered,
    runtimeVisibilityStatus: gate.runtimeVisibility.status,
    runtimeAnimationStatus: gate.animationEvidence.runtimeStatus,
    runtimeEventStatus: gate.runtimeEventTriggered.status,
    runtimeLandingStatus: gate.runtimeLanding.status,
  }));
  const closureMatrix = {
    resourceBinding: {
      status: 'static-layered-closed-partial',
      direct: 4,
      heuristic: 6,
      unclosedDirect: 32,
      heuristicSubset: 6,
      noEvidenceSubset: 26,
      boundary:
        '主口径 4 direct / 6 heuristic / 32 unclosed-direct；6 heuristic 与 26 no-evidence 是 32 的子集，4 个 direct 当前 Web 仍均解析为 ge_portal。',
    },
    runtimeVisibility: {
      status: 'open',
      observedGates: 0,
      currentWebRendered: 0,
      boundary:
        '当前 Web 0/36 渲染只是当前源码可见标志投影；原版逐帧 m_bAppCulled/对象实例状态未观测。',
    },
    staticAnimationPayloads: {
      status: 'static-closed-runtime-open',
      models: 5,
      boundary:
        '五 NIF 的 keyframe/UV/flip/morph/particle/GrowFade/pixel 静态 payload 与候选 40 B 记录已归档；播放/仿真/求值/合成 open。',
    },
    appCullControl: {
      status: 'static-binary-closed-runtime-open',
      scans: '13/44/37/5/7',
      boundary:
        '全 .text opcode 命中与 collector/enqueue/loader/world/nocollision/空间树锚点闭合；真实帧时序和逐门状态 open。',
    },
    collision: {
      status: 'four-layer-static-diagnostic-runtime-open',
      layers: 4,
      boundary:
        'ZoningPoint/trigger、Portal NIF 诊断候选、world+0xffb4 原版空间树、Web canOccupy(candidate-diagnostic-only) 严格分层。',
    },
    eventDispatch: {
      status: 'generic-static-closed-per-gate-open',
      callEdges: 20,
      eventTableRows: 0,
      spawnGroupEventIdZeroRows: 32_069,
      boundary:
        'Portal→eventmsg→teleport 代表链与 28 B 队列闭合；E94 Event 0 行、SpawnGroup/content/objects EventID 全 0，逐门 event/skill 与运行态泵出 open。',
    },
    teleportLanding: {
      status: 'formula-static-closed-runtime-open',
      boundary:
        'number() 区间截断、0.1f/10f 常量与落点公式静态闭合；RNG seed、样本、在线落点 open。',
    },
    liveParity: {
      status: 'open',
      boundary:
        '仅静态闭环，不是 live 1:1；未启动原客户端、zoned、数据库、服务、VM、GUI 或网络会话。',
    },
  };
  const nifModels = resolvedEvidence.nifs.models.map((model) => ({
    id: model.id,
    blocks: model.parser.blockCount,
    survivingShapes: model.visibility.survivingShapeCount,
    appCulledShapes: model.visibility.appCulledShapeCount,
    morphExcludedShapes: model.visibility.morphExcludedShapeCount,
    collisionCandidates: model.collisionCandidates.count,
    staticKinds: model.staticAnimationSummary.kinds,
    keyframes: model.payloads.keyframes.length,
    uvControllers: model.payloads.uvControllers.length,
    particleControllers:
      model.payloads.particleSystemControllers.length,
    growFades: model.payloads.particleGrowFades.length,
    flipControllers: model.payloads.flipControllers.length,
    morphControllers: model.payloads.morphControllers.count,
    pixelData: model.payloads.pixelData.length,
  }));
  const appCullCounts = Object.fromEntries(
    resolvedEvidence.binaries.client.pe.appCullScans.map((entry) => [
      entry.id,
      entry.matchCount,
    ]),
  );
  const acceptanceVectors = {
    gateSequence,
    resourceClosure: resolvedEvidence.gates36.resourceClosureSummary,
    appCullCounts,
    appCullClearByteAddresses:
      resolvedEvidence.binaries.client.pe.appCullScans.find(
        (entry) => entry.id === 'clearByteBit0',
      ).matches.map((entry) => entry.address),
    appCullDirectWriteOneAddresses:
      resolvedEvidence.binaries.client.pe.appCullScans.find(
        (entry) => entry.id === 'directByteWriteOne',
      ).matches.map((entry) => entry.address),
    nifModels,
    eventCallSites: resolvedEvidence.binaries.zoned.elf.callEdges.map(
      (entry) => [entry.id, entry.callSite, entry.target],
    ),
    eventTables: {
      e94RecordLength:
        resolvedEvidence.events.eventContractE94.table.recordLength,
      e94PhysicalRows:
        resolvedEvidence.events.eventContractE94.table.physicalRowCount,
      e94ActiveRows:
        resolvedEvidence.events.eventContractE94.table.activeRowCount,
      spawnGroupRows: resolvedEvidence.events.spawnGroup.physicalRowCount,
      spawnGroupEventIdZeroRows:
        resolvedEvidence.events.spawnGroup.eventIdZeroRows,
      spawnGroupEventIdNonZeroRows:
        resolvedEvidence.events.spawnGroup.eventIdNonZeroRows,
      contentRows:
        resolvedEvidence.events.contentAndObjects.content.rowCount,
      contentEventIdZeroRows:
        resolvedEvidence.events.contentAndObjects.content.zeroRows,
      objectRows:
        resolvedEvidence.events.contentAndObjects.objects.rowCount,
      objectEventIdZeroRows:
        resolvedEvidence.events.contentAndObjects.objects.zeroRows,
    },
    eventMessage: {
      message:
        resolvedEvidence.events.eventMessageModel
          .syntheticPortalAndQueue.message,
      queue:
        resolvedEvidence.events.eventMessageModel
          .syntheticPortalAndQueue.queue,
      pump:
        resolvedEvidence.events.eventMessageModel
          .syntheticPortalAndQueue.pump,
    },
    teleportConstants: {
      numberDouble:
        resolvedEvidence.binaries.zoned.elf.numberDoubleConstant,
      teleportFloat:
        resolvedEvidence.binaries.zoned.elf.teleportFloatConstant,
    },
    teleportLandingFixtures:
      resolvedEvidence.binaries.zoned.teleportFormula.fixtures.map(
        (fixture) => ({
          distanceRaw: fixture.result.distanceRaw,
          angleRaw: fixture.result.angleRaw,
          scale: fixture.result.scale,
          z: fixture.result.offset.z,
        }),
      ),
    numberRangeFixtures:
      resolvedEvidence.binaries.zoned.numberRange.fixtures.map(
        (fixture) => [
          fixture.first,
          fixture.second,
          fixture.randomSample,
          fixture.value,
        ],
      ),
    sourceAnchorCounts: resolvedEvidence.web.sourceAnchors.map(
      (entry) => [
        entry.id,
        entry.actualOccurrences,
        entry.line,
      ],
    ),
    residualIds: resolvedEvidence.residuals.map((entry) => entry.id),
  };
  const counts = {
    canonicalInputs: resolvedEvidence.counts.canonicalInputs,
    workspaceInputs: resolvedEvidence.counts.workspaceInputs,
    gates: resolvedEvidence.counts.gates,
    activeWorlds: resolvedEvidence.counts.activeWorlds,
    nifModels: resolvedEvidence.counts.nifModels,
    directStaticBindingGates:
      resolvedEvidence.counts.directStaticBindingGates,
    heuristicExactAnchorGates:
      resolvedEvidence.counts.heuristicExactAnchorGates,
    unclosedDirectBindingGates:
      resolvedEvidence.counts.unclosedDirectBindingGates,
    noEvidenceSubsetGates:
      resolvedEvidence.counts.noEvidenceSubsetGates,
    zonedFunctions: resolvedEvidence.counts.zonedFunctions,
    zonedCallEdges: resolvedEvidence.counts.zonedCallEdges,
    zonedNumberCallEdges:
      resolvedEvidence.counts.zonedNumberCallEdges,
    zonedAnchors: resolvedEvidence.counts.zonedAnchors,
    clientFunctions: resolvedEvidence.counts.clientFunctions,
    clientAnchors: resolvedEvidence.counts.clientAnchors,
    clientCalls: resolvedEvidence.counts.clientCalls,
    residuals: resolvedEvidence.counts.residuals,
  };

  recorder.check(
    'contract.staticBoundary',
    'boundary',
    '静态边界与只读声明',
    {
      staticOnly: resolvedEvidence.staticOnly,
      runtimeClaim: resolvedEvidence.runtimeClaim,
      mode: resolvedEvidence.readonlyBoundary.mode,
      networkAccess: resolvedEvidence.readonlyBoundary.networkAccess,
      serviceOrServerStarted:
        resolvedEvidence.readonlyBoundary.serviceOrServerStarted,
      databaseServiceStarted:
        resolvedEvidence.readonlyBoundary.databaseServiceStarted,
      vmStarted: resolvedEvidence.readonlyBoundary.vmStarted,
      guiStarted: resolvedEvidence.readonlyBoundary.guiStarted,
      liveGameplay: resolvedEvidence.readonlyBoundary.liveGameplay,
      browserRuntimeAccepted:
        resolvedEvidence.readonlyBoundary.browserRuntimeAccepted,
      productCodeModified:
        resolvedEvidence.readonlyBoundary.productCodeModified,
      assetsModified: resolvedEvidence.readonlyBoundary.assetsModified,
      gitMutation: resolvedEvidence.readonlyBoundary.gitMutation,
      sharedIndexCsvRoadmapModified:
        resolvedEvidence.readonlyBoundary.sharedIndexCsvRoadmapModified,
    },
    {
      staticOnly: true,
      runtimeClaim: false,
      mode: 'read-only-static-analysis',
      networkAccess: false,
      serviceOrServerStarted: false,
      databaseServiceStarted: false,
      vmStarted: false,
      guiStarted: false,
      liveGameplay: false,
      browserRuntimeAccepted: false,
      productCodeModified: false,
      assetsModified: false,
      gitMutation: false,
      sharedIndexCsvRoadmapModified: false,
    },
  );
  recorder.check(
    'contract.evidenceReference',
    'reference',
    'contract 引用 original-evidence canonical 文本身份',
    evidenceIdentity,
    evidenceIdentity,
  );
  recorder.check(
    'contract.claimEvidenceReferences',
    'reference',
    '所有合同 claim 均指向存在的证据断言',
    unknownEvidenceReferences,
    [],
  );
  recorder.check(
    'contract.scopeCounts',
    'scope',
    '输入、二进制锚点、门与模型规模',
    counts,
    {
      canonicalInputs: 22,
      workspaceInputs: 9,
      gates: 36,
      activeWorlds: 17,
      nifModels: 5,
      directStaticBindingGates: 4,
      heuristicExactAnchorGates: 6,
      unclosedDirectBindingGates: 32,
      noEvidenceSubsetGates: 26,
      zonedFunctions: 19,
      zonedCallEdges: 20,
      zonedNumberCallEdges: 2,
      zonedAnchors: 31,
      clientFunctions: 14,
      clientAnchors: 25,
      clientCalls: 16,
      residuals: 7,
    },
  );
  recorder.check(
    'contract.resourceBindingHierarchy',
    'resource',
    '主口径 4 direct / 6 heuristic / 32 unclosed-direct 与 26 no-evidence 子集',
    {
      direct: resolvedEvidence.gates36.resourceClosureSummary
        .directStaticBinding.count,
      heuristic: resolvedEvidence.gates36.resourceClosureSummary
        .heuristicExactAnchor.count,
      unclosedDirect: resolvedEvidence.gates36.resourceClosureSummary
        .unclosedDirectBinding.count,
      heuristicSubset: resolvedEvidence.gates36.resourceClosureSummary
        .unclosedDirectBinding.containsHeuristicSubsetCount,
      noEvidenceSubset: resolvedEvidence.gates36.resourceClosureSummary
        .unclosedDirectBinding.containsNoEvidenceSubsetCount,
      noEvidenceOverlap:
        resolvedEvidence.gates36.gates.filter(
          (gate) => (
            gate.resourceBindingClass === 'heuristic'
            && gate.resourceBindingClass === 'no-evidence'
          ),
        ).length,
      directGates: resolvedEvidence.gates36.gates
        .filter((gate) => gate.resourceBindingClass === 'direct')
        .map((gate) => gate.code),
      heuristicGates: resolvedEvidence.gates36.gates
        .filter((gate) => gate.resourceBindingClass === 'heuristic')
        .map((gate) => gate.code),
    },
    {
      direct: 4,
      heuristic: 6,
      unclosedDirect: 32,
      heuristicSubset: 6,
      noEvidenceSubset: 26,
      noEvidenceOverlap: 0,
      directGates: ['G09', 'G15', 'G19', 'G24'],
      heuristicGates: ['G01', 'G06', 'G12', 'G16', 'G21', 'G25'],
    },
  );
  recorder.check(
    'contract.perGateLayerIntegrity',
    'gates',
    '36 门逐门三层一致性、隐藏标志与运行态 open/null',
    {
      count: resolvedEvidence.gates36.gates.length,
      unclosedMatchesNonDirect:
        resolvedEvidence.gates36.gates.every((gate) => (
          gate.unclosedDirectResourceBinding
            === (gate.resourceBindingClass !== 'direct')
        )),
      allHidden:
        resolvedEvidence.gates36.gates.every((gate) => (
          gate.visible === false
          && gate.visibleInWorld === false
          && gate.webCurrentRendered === false
        )),
      allRuntimeOpen:
        resolvedEvidence.gates36.gates.every((gate) => (
          gate.runtimeVisibility.status === 'open'
          && gate.runtimeVisibility.observed === null
          && gate.animationEvidence.runtimeStatus === 'open'
          && gate.animationEvidence.runtimePlaybackObserved === null
          && gate.collisionEvidence.layers.originalWorldSpatialTreeQuery
            .status === 'open'
          && gate.eventBinding.status === 'open'
          && gate.eventBinding.observed === null
          && gate.runtimeEventTriggered.status === 'open'
          && gate.runtimeEventTriggered.observed === null
          && gate.runtimeLanding.status === 'open'
          && gate.runtimeLanding.observed === null
          && gate.runtimeLanding.rngSeed === null
          && gate.runtimeLanding.sampleTrace === null
        )),
      mismatchDirectModelCount:
        resolvedEvidence.gates36.gates.filter(
          (gate) => gate.directModelMismatch,
        ).length,
    },
    {
      count: 36,
      unclosedMatchesNonDirect: true,
      allHidden: true,
      allRuntimeOpen: true,
      mismatchDirectModelCount: 4,
    },
  );
  recorder.check(
    'contract.gatesCodeSequence',
    'gates',
    'G01..G36 与 route 序列',
    acceptanceVectors.gateSequence.map((gate) => [
      gate.code,
      gate.route,
    ]),
    [
      ['G01', '120->199'], ['G02', '121->131'], ['G03', '121->199'],
      ['G04', '122->199'], ['G05', '131->121'], ['G06', '199->120'],
      ['G07', '199->121'], ['G08', '199->122'], ['G09', '199->299'],
      ['G10', '199->499'], ['G11', '199->599'], ['G12', '220->299'],
      ['G13', '221->299'], ['G14', '222->299'], ['G15', '299->199'],
      ['G16', '299->220'], ['G17', '299->221'], ['G18', '299->222'],
      ['G19', '299->399'], ['G20', '299->499'], ['G21', '320->399'],
      ['G22', '321->399'], ['G23', '322->399'], ['G24', '399->299'],
      ['G25', '399->320'], ['G26', '399->321'], ['G27', '399->322'],
      ['G28', '399->499'], ['G29', '410->499'], ['G30', '499->199'],
      ['G31', '499->299'], ['G32', '499->399'], ['G33', '499->410'],
      ['G34', '520->599'], ['G35', '599->199'], ['G36', '599->520'],
    ],
  );
  recorder.check(
    'contract.webRenderDataZero',
    'web',
    '17 区 resolvePortalRenderData 全为 0',
    {
      total: resolvedEvidence.gates36.currentWebRenderData
        .totalVisibleRenderCount,
      perWorldCounts:
        resolvedEvidence.gates36.currentWebRenderData.perWorld
          .map((entry) => entry.visibleRenderCount),
      worldCount:
        resolvedEvidence.gates36.currentWebRenderData.perWorld.length,
    },
    {
      total: 0,
      perWorldCounts: Array.from({ length: 17 }, () => 0),
      worldCount: 17,
    },
  );
  recorder.check(
    'contract.webAssetWiring',
    'web',
    '当前模型/贴图白名单、三个归档未转换模型与路由过滤',
    {
      allowlist:
        resolvedEvidence.web.portalAssets.allowlistedModelIds,
      runtimeModelIds:
        resolvedEvidence.web.portalAssets.runtimeModels.map(
          (model) => model.id,
        ),
      converted: resolvedEvidence.web.importer.convertedModelIds,
      archived: resolvedEvidence.web.importer
        .archivedUnconvertedModelIds,
      textureFiles: resolvedEvidence.web.portalAssets.runtimeTextures
        .map((texture) => texture.fileName),
      rendererFilters: [
        resolvedEvidence.web.renderer.renderDataFilterLine,
        resolvedEvidence.web.renderer.preloadFilterLine,
        resolvedEvidence.web.renderer.drawFilterLine,
      ],
    },
    {
      allowlist: ['es_portal', 'ge_portal'],
      runtimeModelIds: ['es_portal', 'ge_portal'],
      converted: ['es_portal', 'ge_portal'],
      archived: ['portal_1', 'el_portal', 'ge_fire02'],
      textureFiles: [
        'es_portal_00.png',
        'es_portal_01.png',
        'ge_portal_00.png',
        'ge_portal_01.png',
      ],
      rendererFilters: [4220, 12285, 15468],
    },
  );
  recorder.check(
    'contract.appCullScanCounts',
    'app-cull',
    'app-cull 五类全 .text 命中数',
    appCullCounts,
    {
      readBit0: 13,
      orBit0: 44,
      clearWordBit0: 37,
      clearByteBit0: 5,
      directByteWriteOne: 7,
    },
  );
  recorder.check(
    'contract.appCullExactAddresses',
    'app-cull',
    'byte clear 与 direct write 的精确地址集合',
    {
      clearByte: acceptanceVectors.appCullClearByteAddresses,
      directWrite:
        acceptanceVectors.appCullDirectWriteOneAddresses,
    },
    {
      clearByte: [
        '0x005f89bb',
        '0x00611766',
        '0x006118e5',
        '0x00611a39',
        '0x00611ba2',
      ],
      directWrite: [
        '0x00592ab8',
        '0x00592af8',
        '0x005ca5fe',
        '0x005ca61d',
        '0x005ca63b',
        '0x005ca65d',
        '0x00650870',
      ],
    },
  );
  recorder.check(
    'contract.appCullControlAnchors',
    'app-cull',
    'collector/enqueue/nocollision/loader 关键原始锚点地址',
    {
      collectorSkip: resolvedEvidence.binaries.client.pe.anchors
        .find((entry) => entry.id === 'collector.skipBranch').address,
      enqueueDispatch: resolvedEvidence.binaries.client.pe.anchors
        .find((entry) => entry.id === 'enqueue.vtableDispatch').address,
      loaderBudgetClear: resolvedEvidence.binaries.client.pe.anchors
        .find((entry) => entry.id === 'loaderBudget.clearBefore').address,
      nocollisionRecurseCall:
        resolvedEvidence.binaries.client.pe.calls
          .find((entry) => entry.id === 'nocollision.recurse').callSite,
      collisionMaskClear: resolvedEvidence.binaries.client.pe.anchors
        .find((entry) => entry.id === 'collision.clearMaskLow').address,
      spatialWorldInit: resolvedEvidence.binaries.client.pe.anchors
        .find((entry) => entry.id === 'spatial.worldInit').address,
    },
    {
      collectorSkip: '0x0043bb5c',
      enqueueDispatch: '0x006087e8',
      loaderBudgetClear: '0x0056f2ea',
      nocollisionRecurseCall: '0x00584936',
      collisionMaskClear: '0x005682a1',
      spatialWorldInit: '0x0057879e',
    },
  );
  recorder.check(
    'contract.nifPayloadMatrix',
    'nif',
    '五 NIF 静态解析、可见投影与动画 payload 计数',
    nifModels,
    [
      {
        id: 'es_portal',
        blocks: 37,
        survivingShapes: 2,
        appCulledShapes: 4,
        morphExcludedShapes: 0,
        collisionCandidates: 4,
        staticKinds: ['NiKeyframeController/NiKeyframeData'],
        keyframes: 1,
        uvControllers: 0,
        particleControllers: 0,
        growFades: 0,
        flipControllers: 0,
        morphControllers: 0,
        pixelData: 0,
      },
      {
        id: 'ge_portal',
        blocks: 128,
        survivingShapes: 2,
        appCulledShapes: 34,
        morphExcludedShapes: 0,
        collisionCandidates: 34,
        staticKinds: ['NiUVController/NiUVData'],
        keyframes: 0,
        uvControllers: 1,
        particleControllers: 0,
        growFades: 0,
        flipControllers: 0,
        morphControllers: 0,
        pixelData: 0,
      },
      {
        id: 'portal_1',
        blocks: 24,
        survivingShapes: 2,
        appCulledShapes: 0,
        morphExcludedShapes: 0,
        collisionCandidates: 1,
        staticKinds: [
          'NiParticleSystemController/NiRotatingParticlesData',
          'NiParticleGrowFade',
        ],
        keyframes: 0,
        uvControllers: 0,
        particleControllers: 1,
        growFades: 1,
        flipControllers: 0,
        morphControllers: 0,
        pixelData: 0,
      },
      {
        id: 'el_portal',
        blocks: 259,
        survivingShapes: 2,
        appCulledShapes: 1,
        morphExcludedShapes: 39,
        collisionCandidates: 3,
        staticKinds: [
          'NiFlipController',
          'NiGeomMorpherController/NiMorphData',
          'NiPixelData',
        ],
        keyframes: 0,
        uvControllers: 0,
        particleControllers: 0,
        growFades: 0,
        flipControllers: 1,
        morphControllers: 39,
        pixelData: 2,
      },
      {
        id: 'ge_fire02',
        blocks: 54,
        survivingShapes: 4,
        appCulledShapes: 0,
        morphExcludedShapes: 0,
        collisionCandidates: 1,
        staticKinds: [
          'NiParticleSystemController/NiRotatingParticlesData',
          'NiParticleGrowFade',
        ],
        keyframes: 0,
        uvControllers: 0,
        particleControllers: 3,
        growFades: 3,
        flipControllers: 0,
        morphControllers: 0,
        pixelData: 0,
      },
    ],
  );
  recorder.check(
    'contract.morphCorrectionBoundary',
    'nif',
    'morphExcluded 是验证侧规则：39 bit0=0、产品无该规则、运行态可见性 open',
    {
      productRulePresent:
        resolvedEvidence.nifs.models.find(
          (model) => model.id === 'el_portal',
        ).morphProjectionCorrection
          .productEnvironmentMeshContainsMorphExcludedRule,
      sharedMorphShapeCount:
        resolvedEvidence.nifs.models.find(
          (model) => model.id === 'el_portal',
        ).morphProjectionCorrection.sharedMorphShapeCount,
      sharedMorphShapesWithBit0ClearCount:
        resolvedEvidence.nifs.models.find(
          (model) => model.id === 'el_portal',
        ).morphProjectionCorrection
          .sharedMorphShapesWithBit0ClearCount,
      originalRuntimeVisibility:
        resolvedEvidence.nifs.models.find(
          (model) => model.id === 'el_portal',
        ).morphProjectionCorrection.originalRuntimeVisibility,
      runtimeVisibilityStatus:
        resolvedEvidence.nifs.models.find(
          (model) => model.id === 'el_portal',
        ).morphProjectionCorrection.runtimeVisibilityStatus,
    },
    {
      productRulePresent: false,
      sharedMorphShapeCount: 39,
      sharedMorphShapesWithBit0ClearCount: 39,
      originalRuntimeVisibility: null,
      runtimeVisibilityStatus: 'open',
    },
  );
  recorder.check(
    'contract.collisionLayerSeparation',
    'collision',
    '四层碰撞边界与 Web 诊断候选未接入',
    {
      authority: resolvedEvidence.web.collision.authority,
      authoritativeBlockingApplied:
        resolvedEvidence.web.collision.candidateIndexPolicy
          .authoritativeBlockingApplied,
      canOccupySourceLine:
        resolvedEvidence.web.collision.canOccupySourceLine,
      sourceLayers: resolvedEvidence.web.collision.layers,
      allGateOriginalTreeOpen:
        resolvedEvidence.gates36.gates.every((gate) => (
          gate.collisionEvidence.layers.originalWorldSpatialTreeQuery
            .status === 'open'
          && gate.collisionEvidence.layers.originalWorldSpatialTreeQuery
            .observed === null
        )),
      allGateNifDiagnosticOnly:
        resolvedEvidence.gates36.gates.every((gate) => (
          gate.collisionEvidence.layers.portalNifShapeFlagsPropagate
            .authority === 'candidate-diagnostic-only'
        )),
    },
    {
      authority: 'candidate-diagnostic-only',
      authoritativeBlockingApplied: false,
      canOccupySourceLine: 968,
      sourceLayers: [
        'ZoningPoint/ZoneData AABB 与当前 Web trigger/combined exit band',
        'Portal NIF shape flags/propagate 静态诊断候选',
        '原版 world+0xffb4/TOB 空间树运行态查询（open）',
        'Web scene-collision/canOccupy（candidate-diagnostic-only，未接入）',
      ],
      allGateOriginalTreeOpen: true,
      allGateNifDiagnosticOnly: true,
    },
  );
  recorder.check(
    'contract.eventCallChain',
    'events',
    'Portal→eventmsg→teleport 20 条直接调用边',
    acceptanceVectors.eventCallSites,
    [
      ['cast_art.to_direct_effect', '0x080a024e', '0x080eeab0'],
      ['do_event_effect.to_direct_effect', '0x08113d01', '0x080eeab0'],
      ['direct_effect.to_teleport', '0x080eeb26', '0x080ebcd0'],
      ['direct_teleport.find_portal', '0x080ebd82', '0x080e6c24'],
      ['direct_teleport.process_zone', '0x080ebdd9', '0x080ebc60'],
      ['process_zone.make_eventmsg', '0x080ebca8', '0x08112754'],
      ['process_zone.send_eventmsg', '0x080ebcc1', '0x08112818'],
      ['heartbeat.perform_eventcheck', '0x080633e3', '0x08115394'],
      ['perform_eventcheck.get_current_pulse', '0x081153a7', '0x08063940'],
      ['perform_eventcheck.do_event_process', '0x081153cd', '0x081151fc'],
      ['perform_eventcheck.delete_eventmsg', '0x081153e4', '0x081128e0'],
      ['event_process.do_event_teleport', '0x0811532a', '0x08114894'],
      ['teleport.find_spawn', '0x081148a9', '0x08088454'],
      ['teleport.find_portal', '0x08114937', '0x080e6c24'],
      ['teleport.angle_number', '0x0811497b', '0x08064f94'],
      ['teleport.distance_number', '0x081149d6', '0x08064f94'],
      ['teleport.sin_plt', '0x081149fc', '0x08049a20'],
      ['teleport.cos_plt', '0x08114a3b', '0x0804a1c0'],
      ['teleport.locate_player_zoneid_area', '0x08114a8c', '0x081146e0'],
      ['teleport.gsend_up_leave_zone', '0x08114a9e', '0x080705ec'],
    ],
  );
  recorder.check(
    'contract.eventDataSeparation',
    'events',
    'E94 Event 0 行、SpawnGroup/content/objects EventID 全 0 与 eventmsg 分层',
    acceptanceVectors.eventTables,
    {
      e94RecordLength: 39,
      e94PhysicalRows: 0,
      e94ActiveRows: 0,
      spawnGroupRows: 32_069,
      spawnGroupEventIdZeroRows: 32_069,
      spawnGroupEventIdNonZeroRows: 0,
      contentRows: 16_629,
      contentEventIdZeroRows: 16_629,
      objectRows: 32_069,
      objectEventIdZeroRows: 32_069,
    },
  );
  recorder.check(
    'contract.eventMessageQueue',
    'events',
    '28 B eventmsg、portalID@+0x12、稳定 duePulse 顺序与 <= currentPulse 泵',
    {
      bytes: acceptanceVectors.eventMessage.message.bytes,
      portalId: acceptanceVectors.eventMessage.message.portalId,
      portalWordHex: acceptanceVectors.eventMessage.message.portalWordHex,
      packedLowWordHex:
        acceptanceVectors.eventMessage.message.packedLowWordHex,
      next: acceptanceVectors.eventMessage.message.next,
      queue: acceptanceVectors.eventMessage.queue,
      pump: acceptanceVectors.eventMessage.pump,
    },
    {
      bytes: 28,
      portalId: 10101,
      portalWordHex: '7527',
      packedLowWordHex: '34127527',
      next: 0,
      queue: [
        { id: 'due10a', duePulse: 10 },
        { id: 'due10b', duePulse: 10 },
        { id: 'due20', duePulse: 20 },
        { id: 'due30', duePulse: 30 },
      ],
      pump: {
        processed: [
          { id: 'due10a', duePulse: 10 },
          { id: 'due10b', duePulse: 10 },
          { id: 'due20', duePulse: 20 },
        ],
        remaining: [{ id: 'due30', duePulse: 30 }],
      },
    },
  );
  recorder.check(
    'contract.teleportFormula',
    'teleport',
    'number 2^31 与 0.1f/10f 常量及落点区间夹具',
    {
      numberDoubleAddress:
        acceptanceVectors.teleportConstants.numberDouble.address,
      numberDoubleHex:
        acceptanceVectors.teleportConstants.numberDouble.bytesHex,
      numberDoubleValue:
        acceptanceVectors.teleportConstants.numberDouble.value,
      teleportFloatAddress:
        acceptanceVectors.teleportConstants.teleportFloat.address,
      teleportFloatHex:
        acceptanceVectors.teleportConstants.teleportFloat.bytesHex,
      teleportFloatValues:
        acceptanceVectors.teleportConstants.teleportFloat.values,
      landing:
        acceptanceVectors.teleportLandingFixtures,
    },
    {
      numberDoubleAddress: '0x081462c8',
      numberDoubleHex: '000000000000e041',
      numberDoubleValue: 2 ** 31,
      teleportFloatAddress: '0x081606c0',
      teleportFloatHex: 'cdcccc3d00002041',
      teleportFloatValues: [0.10000000149011612, 10],
      landing: [
        {
          distanceRaw: 5,
          angleRaw: 0,
          scale: 0.10000000149011612,
          z: 10,
        },
        {
          distanceRaw: 15,
          angleRaw: 628,
          scale: 0.10000000149011612,
          z: 10,
        },
      ],
    },
  );
  recorder.check(
    'contract.numberRangeFixtures',
    'teleport',
    'number() 正序/反序/负数区间截断夹具',
    acceptanceVectors.numberRangeFixtures,
    [
      [5, 15, 0, 5],
      [5, 15, 1_073_741_824, 10],
      [5, 15, 2 ** 31 - 1, 15],
      [15, 5, 1_234_567_890, 11],
      [-5, -1, 1, -5],
      [-5, -1, 1_000_000_000, -3],
      [-5, -1, 2 ** 31 - 1, -1],
    ],
  );
  recorder.check(
    'contract.sourceAnchors',
    'source',
    '23 个当前源码观察锚点均满足唯一行号与出现次数',
    {
      count: acceptanceVectors.sourceAnchorCounts.length,
      allOccurrencesMatch:
        resolvedEvidence.web.sourceAnchors.every((entry) => (
          entry.actualOccurrences === entry.expectedOccurrences
        )),
      allLinesMatch:
        resolvedEvidence.web.sourceAnchors.every((entry) => (
          entry.line === entry.expectedLine
        )),
      noMorphRule:
        resolvedEvidence.web.sourceAnchors.find(
          (entry) => entry.id
            === 'source.environmentMesh.noMorphExcludedProductRule',
        ).actualOccurrences,
    },
    {
      count: 23,
      allOccurrencesMatch: true,
      allLinesMatch: true,
      noMorphRule: 0,
    },
  );
  recorder.check(
    'contract.residuals',
    'residuals',
    'E145-R01..R07 具名残余保持 open',
    resolvedEvidence.residuals.map((entry) => [
      entry.id,
      entry.status,
    ]),
    [
      ['E145-R01', 'open'],
      ['E145-R02', 'open'],
      ['E145-R03', 'open'],
      ['E145-R04', 'open'],
      ['E145-R05', 'open'],
      ['E145-R06', 'open'],
      ['E145-R07', 'open'],
    ],
  );
  recorder.check(
    'contract.closureMatrix',
    'closure',
    '总闭环矩阵状态与主分层口径',
    Object.fromEntries(
      Object.entries(closureMatrix).map(([key, entry]) => [
        key,
        entry.status,
      ]),
    ),
    {
      resourceBinding: 'static-layered-closed-partial',
      runtimeVisibility: 'open',
      staticAnimationPayloads: 'static-closed-runtime-open',
      appCullControl: 'static-binary-closed-runtime-open',
      collision: 'four-layer-static-diagnostic-runtime-open',
      eventDispatch: 'generic-static-closed-per-gate-open',
      teleportLanding: 'formula-static-closed-runtime-open',
      liveParity: 'open',
    },
  );
  counts.assertions = recorder.entries.length;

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
    claims,
    closureMatrix,
    acceptanceVectors,
    staticScope: {
      closed: [
        '22 个 canonical 输入 pin、9 个当前源码观察快照与 23 个源码锚点',
        'zoned 19 函数/20 代表调用边/31 锚点、number 公式与 teleport 常量/门控/落点夹具',
        'PE 14 函数/25 锚点/16 调用边及 app-cull 13/44/37/5/7 全 .text 扫描',
        'Portal/ZoningPoint/ZoneData/SpawnGroup 表形状与 17 active bounds',
        '36 门稳定排序、34 direct ZP + 2 combined、G01 clamp、G11/G35 ticket',
        '资源主口径 4 direct / 6 heuristic / 32 unclosed-direct 与 26 no-evidence 子集',
        '当前 Web 36 门隐藏、17 区 renderData=0、两模型白名单与四 PNG',
        '五 NIF 静态 visibility/collision 候选/bounds 与 animation/particle/morph/pixel 负载',
        'Event 代表链、28 B eventmsg 与 32×16 B E94 effect queue 分层',
      ],
      open: RESIDUALS.map((entry) => `${entry.id}: ${entry.detail}`),
    },
    implementationContract: resolvedEvidence.implementationContract,
    counts,
    assertions: recorder.entries,
    summary: recorder.summary(),
    residuals: RESIDUALS.map((residual) => ({ ...residual })),
  };
}

function markdownCell(value) {
  return String(value ?? '—')
    .replaceAll('|', '\\|')
    .replaceAll('\r', '')
    .replaceAll('\n', '<br>');
}

export function renderClosureContractMarkdown(evidence, contract) {
  const lines = [];
  const add = (...values) => lines.push(...values);
  const resource = evidence.gates36.resourceClosureSummary;
  const appCullById = new Map(
    evidence.binaries.client.pe.appCullScans.map(
      (entry) => [entry.id, entry],
    ),
  );
  const nifById = new Map(
    evidence.nifs.models.map((model) => [model.id, model]),
  );

  add('# E145 Portal 36 门模型可见、动画碰撞与 Event 运行态证据闭环');
  add('');
  add('> [!warning] 证据边界');
  add(`> **${STATIC_ONLY_PHRASE}**。本轮仅静态读取已归档字节与当前 working tree 源码；未启动原客户端、zoned、数据库、GUI、服务、VM 或网络会话，也未修改产品、资源、Git 或共享索引。`);
  add('');
  add(`- 轮次：\`${ROUND.round}\` / 日期：\`${ROUND.date}\` / Issue：\`#${ROUND.issue}\` / 路线：\`${ROUND.routeKey}\``);
  add(`- 证据根：\`${ROUND.timestamp}\`，\`staticOnly=true\`，\`runtimeClaim=false\`。`);
  add(`- 断言：原始证据 \`${evidence.summary.assertions}/${evidence.summary.assertions}\`，合同 \`${contract.summary.assertions}/${contract.summary.assertions}\`，失败 \`0\`。`);
  add(`- 输入：canonical \`${evidence.inputs.canonical.length}\`，workspace 快照 \`${evidence.inputs.workspace.length}\`，TOB 双目录 \`${evidence.inputs.tobDirectories.length}\`；源码输入仅为 \`observed-current-working-tree\`。`);
  add('');
  add('## 1. 结论口径');
  add('');
  add('- 资源主口径严格保持 **`4 direct / 6 heuristic / 32 unclosed-direct`**。其中 `6 heuristic` 是 `32 unclosed-direct` 的子集；`26 no-evidence` 也是 `32 unclosed-direct` 的子集，不另造互斥替代口径。');
  add('- 直接绑定：`G09/G15/G19/G24` 经 TOB `type6` + active `ZoningPoint` 映射到 `portal_1.NIF`；4 门当前 Web 仍均解析为 `ge_portal` 且不渲染。');
  add('- 当前 Web 可见/渲染门：**`0/36`**；36 门均 `visible=false`、`visibleInWorld=false`，17 区 `resolvePortalRenderData` 合计 `0`。');
  add('- 原版逐门运行态可见性、动画播放、权威碰撞、Event 触发与在线落点均为 `null/open`；运行态闭合门数为 **`0/36`**。');
  add('- 五份 NIF 的 keyframe/UV/flip/morph/particle/GrowFade/NiPixelData 只有静态负载与候选布局证据；`el_portal` 39 个 morph shapes 的 `bit0` 全为 0，`morphExcluded` 只是验证侧投影规则。');
  add('- Event 表归档 0 行、`SpawnGroup` 32,069 行 `EventID` 全 0、content 16,629/objects 32,069 的 EventID 全 0；zoned 的 28 B `eventmsg` 链式队列是独立静态机制。');
  add('');
  add('| 闭环层 | 状态 | 边界 |');
  add('| --- | --- | --- |');
  for (const [key, entry] of Object.entries(contract.closureMatrix)) {
    add(`| \`${key}\` | \`${entry.status}\` | ${markdownCell(entry.boundary ?? '明细见证据 JSON')} |`);
  }
  add('');
  add('## 2. 36 门逐门投影');
  add('');
  add(`- routeKind：\`${Object.entries(evidence.gates36.routeKindCounts).map(([key, value]) => `${key}=${value}`).join(', ')}\`；34 门为 direct ZoningPoint，` + '`G29/G33` 为 combined zone 且 `routeZpid=null`。');
  add('- 仅 `G01` 被 active world bounds 裁剪；仅 `G11/G35` 要求 disappear ticket；详情见原始证据与合同 acceptance vectors。');
  add('');
  add('| 门 | Route | Kind | 类 | 未直接闭合 | ZPID | 当前 Web 模型 | 渲染 | 当前模型静态动画 | 绑定模型静态证据 | NIF 碰撞候选 | Event | 落点 |');
  add('| --- | --- | --- | --- | --- | ---: | --- | --- | --- | --- | ---: | --- | --- |');
  for (const gate of evidence.gates36.gates) {
    const bindingKinds = gate.animationEvidence.bindingStaticCandidates
      .flatMap((entry) => entry.kinds)
      .join(', ') || '—';
    const currentKinds = gate.animationEvidence.currentWebModelStaticKinds
      .join(', ');
    const nifCandidate = gate.collisionEvidence.layers
      .portalNifShapeFlagsPropagate.candidateCount;
    add(`| \`${gate.code}\` | ${gate.zoneId}→${gate.destinationZoneId} | ${gate.routeKind} | \`${gate.resourceBindingClass}\` | ${gate.unclosedDirectResourceBinding ? 'yes' : 'no'} | ${gate.routeZpid ?? '—'} | \`${gate.webCurrentResolvedModelId}\` | ${gate.webCurrentRendered ? 'yes' : 'no'} | ${markdownCell(currentKinds)} | ${markdownCell(bindingKinds)} | ${nifCandidate ?? '—'} | \`open\` | \`open\` |`);
  }
  add('');
  add('### 2.1 资源闭环主分层');
  add('');
  add('| 层 | 数量 | 门/说明 |');
  add('| --- | ---: | --- |');
  add(`| 直接静态绑定（direct） | ${resource.directStaticBinding.count}/36 | 门：${resource.directStaticBinding.gateCodes.join(', ')}；模型 \`${resource.directStaticBinding.modelId}\`；当前 Web 模型不符 ${resource.directStaticBinding.currentWebModelMismatchCount} 门 |`);
  add(`| exact-anchor 启发式（heuristic） | ${resource.heuristicExactAnchor.count}/36 | 门：${resource.heuristicExactAnchor.gateCodes.join(', ')}；\`subsetOfUnclosedDirectBinding=true\` |`);
  add(`| 未直接闭合（unclosed-direct） | ${resource.unclosedDirectBinding.count}/36 | 含启发式子集 ${resource.unclosedDirectBinding.containsHeuristicSubsetCount} 门与无证据子集 ${resource.unclosedDirectBinding.containsNoEvidenceSubsetCount} 门 |`);
  add(`| 无证据子集（no-evidence） | ${resource.noEvidenceSubset.count}/36 | 门：${resource.noEvidenceSubset.gateCodes.join(', ')}；\`subsetOfUnclosedDirectBinding=true\`，不是与 heuristic 并列的第四主层 |`);
  add(`| 当前 Web 实际渲染 | ${resource.currentWebVisibleAndRendered.count}/36 | 36 门 visible/visibleInWorld 均 false；17 区 renderData=0 |`);
  add(`| 运行态闭合 | ${resource.runtimeObserved.anyRuntimeClosedGateCount}/36 | visible/animation/collision/event/landing 观测均为 0 |`);
  add('');
  add('## 3. 静态可见性与 app-cull 链');
  add('');
  add('- 客户端 PE `.text` 全扫描：`test byte [reg+0x14],1` 13 处、`or byte [reg+0x14],1` 44 处、`and word [reg+0x14],0xfffe` 37 处、`and byte [reg+0x14],0xfe` 5 处、`mov byte [reg+0x14],1` 7 处。');
  add('- 扫描计数是寄存器族字节模式命中数，不是运行态访问次数；`m_bAppCulled` 静态语义为 render visibility bit0，不替代对象实例状态。');
  add('');
  add('| 模式 | 全 .text 命中 | 地址（clear/direct 全列，其余首末） |');
  add('| --- | ---: | --- |');
  for (const scan of evidence.binaries.client.pe.appCullScans) {
    const addresses = scan.matches.map((entry) => entry.address);
    const display = ['clearByteBit0', 'directByteWriteOne'].includes(scan.id)
      ? addresses.join(', ')
      : (`${addresses[0]} … ${addresses.at(-1)}`);
    add(`| ${markdownCell(scan.label)} | ${scan.matchCount} | ${markdownCell(display)} |`);
  }
  add('');
  add('- `FUN_0043bb40` collector 读到 bit0=1 直接跳到返回 0；`FUN_006087d0` enqueue 自身无 bit0 测试；`FUN_0056bed0/0056bfe0` 置位；loader `FUN_0056f0f0/0056f530` 安装前后读写/清位；world `0x0057aba9` 清位。');
  add('- `FUN_00584880` 查 `nocollision` 并设置 `propagate=4`，且于 `0x00584936` 递归自身；`FUN_00568290` 于 `0x005682a1` 清 `0xfff9`，不写 `world+0xffb4`。');
  add('- `world+0xffb4` 五处 LEA 与 `FUN_004a4140→FUN_004a4cd0` 分派锚点闭合；真实帧时序、实例状态、空间树查询和接触命中保持 open。');
  add('');
  add('## 4. 五份 NIF 静态负载与候选状态');
  add('');
  add('| NIF | blocks | 静态投影 shapes | appCulled | morphExcluded | 碰撞候选 | 静态动画/负载 |');
  add('| --- | ---: | --- | ---: | ---: | ---: | --- |');
  for (const model of evidence.nifs.models) {
    add(`| \`${model.id}\` | ${model.parser.blockCount} | ${model.visibility.survivingShapeCount}（[${model.visibility.survivingShapeBlockIndexes.join(', ')}]） | ${model.visibility.appCulledShapeCount} | ${model.visibility.morphExcludedShapeCount} | ${model.collisionCandidates.count} / ${model.collisionCandidates.triangleCount} tri | ${markdownCell(model.staticAnimationSummary.kinds.join(', '))} |`);
  }
  add('');
  add('- `es_portal`：`NiKeyframeData` 4 rotation + 271 translation keys（段内值恒定）+ 0 scale；payload 4,436 B，`runtimeStatus=open`。');
  add('- `ge_portal`：`NiUVController/NiUVData` 4 key groups（2 non-empty、总 4 keys）；payload 88 B，`runtimeStatus=open`。');
  add('- `portal_1`：`NiParticleSystemController` 322,554 B，state header `@137`、40 B candidate records `@141`、`8060` slots / `1279` active，尾部固定 `ffffffff12000000ffffffff01`；GrowFade `grow=fade=0.333333343`；仅候选布局，不是完整粒子模拟器。');
  add('- `el_portal`：`NiFlipController` 66 B / 6 refs；39 个 `NiGeomMorpherController` + 39×425 B `NiMorphData`，统一 `flags=12,end=0.333333343,alwaysUpdate=false`；2 个 `NiPixelData` 各 21,996 B（144 B metadata + 21,852 B pixels，8 mip，4 bpp，32×128）。');
  add('- `el_portal` 的 39 个 `morphExcluded` shapes 的 bit0 全为 0；产品 `environment-mesh.js` 无该规则，原版运行态可见性为 `null/open`。');
  add('- `ge_fire02`：3 组粒子系统/GrowFade，slot/active 为 `31/5`、`794/38`、`43/16`；尾巴分别 `ffffffff18000000ffffffff01`、`ffffffff24000000ffffffff01`、`ffffffff30000000ffffffff01`。');
  add('');
  add('### 4.1 40 B 候选状态摘要');
  add('');
  add('| 模型 / controller | slots / active | 连续 slot prefix | 首记录 SHA-256 | 末 13 B |');
  add('| --- | --- | ---: | --- | --- |');
  const portal1Ctl =
    nifById.get('portal_1').payloads.particleSystemControllers[0];
  add(`| \`portal_1\` / 17 | ${portal1Ctl.slotCount} / ${portal1Ctl.activeCount} | ${portal1Ctl.consecutiveSlotIndexPrefix} | \`${portal1Ctl.firstRecord.sha256}\` | \`${portal1Ctl.trailingBytesHex}\` |`);
  for (const entry of nifById.get('ge_fire02').payloads
    .particleSystemControllers) {
    add(`| \`ge_fire02\` / ${entry.blockIndex} | ${entry.slotCount} / ${entry.activeCount} | ${entry.consecutiveSlotIndexPrefix} | \`${entry.firstRecord.sha256}\` | \`${entry.trailingBytesHex}\` |`);
  }
  add('');
  add('候选记录固定 40 B：`positionCandidate f32×3@0`、`vectorCandidate f32×3@12`、`scalarA@24`、`scalarB@28`、`flagsU32@32`、`reservedU16@36`、`slotIndex@38`；该布局只作为候选证据，不恢复完整粒子公式。');
  add('');
  add('## 5. 碰撞四层边界');
  add('');
  add('| 层 | 状态 | 证据边界 |');
  add('| --- | --- | --- |');
  add('| 1. ZoningPoint/ZoneData AABB + Web trigger/combined exit band | `closed-static` | 仅表/源码投影，不等于原版空间树接触命中 |');
  add('| 2. Portal NIF shape flags/propagate 候选 | `closed-static-diagnostic` | `candidate-diagnostic-only`；共有 `es_portal=4`、`ge_portal=34`、`portal_1=1`、`el_portal=3`、`ge_fire02=1` 候选 |');
  add('| 3. 原版 `world+0xffb4`/TOB 空间树运行态查询 | `open/null` | 五处 LEA 与 `FUN_004a4140→FUN_004a4cd0` 为静态锚点；逐门 DOP/接触结果未观测 |');
  add('| 4. Web `scene-collision` / `canOccupy` | `candidate-diagnostic-not-integrated` | 权威 `candidate-diagnostic-only`；`canOccupy` 在 `worlds.js:968`，未接入该候选索引 |');
  add('');
  add('## 6. Event 触发链、eventmsg 与数据表分层');
  add('');
  add('- `zoned` 19 函数、20 条代表直接调用边与 31 个原始字节锚点闭合：`cast_art/do_event_effect → do_direct_effect → ... → process_player_zoneid_area → make_eventmsg → send_eventmsg → heartbeat/perform_eventcheck → do_event_process → do_event_teleport → ... → gsend_up_leave_zone`。');
  add('- `eventmsg` 节点 28 B：`actor@0x00`、`target@0x04`、`type@0x08`、`duePulse@0x0c`、`portalID=param4 high16@0x12`、`next@0x18`；duePulse 升序且相同值后插，`<= currentPulse` 泵出。');
  add('- `E94 Event` 表：39 B/行、0 物理行、0 active 行，含独立 `32×16 B` effect slots；不得与 28 B `eventmsg` 节点混同。');
  add('- `SpawnGroup` 表：46 B/行、32,069 行、`EventID` 全 0；`gayax-content.json` 16,629 行 `eventId` 全 0；`gayax-objects.json` 32,069 行 `EventID` 全 0。');
  add('');
  add('| 直接调用边 | call site | target |');
  add('| --- | --- | --- |');
  for (const edge of evidence.binaries.zoned.elf.callEdges) {
    add(`| \`${edge.id}\` | \`${edge.callSite}\` | \`${edge.target}\` |`);
  }
  add('');
  add('## 7. Teleport / number 静态公式与开放项');
  add('');
  add('- `number()`：`low + trunc((high-low+1)*randomSample/2^31)`，操作数反序交换；常量 `2^31` 位于 `0x081462c8`（`000000000000e041`），x87 控制字 `0x0c` 锚点在 `0x08064fe5`。');
  add('- `do_event_teleport`：`distance=number(radius,area)*float32(0.1)`、`angle=number(0,628)*float32(0.1)`、落点 `(x+d*sin, y+d*cos, z+10)`；`0.1f/10f` 位于 `0x081606c0`（`cdcccc3d00002041`）。');
  add('- 夹具覆盖正序、反序、负数区间、区间端点、0.1f 精度、spawn state/kind/flags/type/portalID 门控；RNG seed、样本、调用时机和在线落点保持 `null/open`。');
  add('');
  add('## 8. 当前 Web 接线边界');
  add('');
  add('- 白名单仅 `es_portal/ge_portal`，四张 PNG：`es_portal_00/01.png`、`ge_portal_00/01.png`；`portal_1/el_portal/ge_fire02` 仅归档、未转换。');
  add('- `worlds.js` 的 exact-anchor 选择与 `visible=false`、renderer 的 renderData/preload/draw 三处过滤、服务端模型/贴图路由与 importer 限制均由源码锚点校验。');
  add('- `scene-collision.js` 为 `candidate-diagnostic-only`；`canOccupy` 未接入 NIF 候选，不构成权威阻挡。');
  add('');
  add('## 9. 具名残余');
  add('');
  add('| 残余 | 状态 | 责任路线 | 内容 |');
  add('| --- | --- | --- | --- |');
  for (const residual of evidence.residuals) {
    add(`| \`${residual.id}\` | \`${residual.status}\` | \`${residual.owner}\` | ${markdownCell(residual.detail)} |`);
  }
  add('');
  add('## 10. 复算与精确集合门禁');
  add('');
  add('- `--write` 双写唯一四件 exact-set 后 live 重算并逐字节读回；`--verify` 与无参只读回读。');
  add('- manifest 自排除且不含自身 hash；额外项、缺项、目录、非普通文件与 symlink/junction 均拒绝；JSON/Markdown 均为 LF。');
  add('');
  add('```powershell');
  add(`node ${SCRIPT_RELATIVE_PATH} --write`);
  add(`node ${SCRIPT_RELATIVE_PATH} --verify`);
  add(`node --test ${TEST_RELATIVE_PATH}`);
  add('```');
  add('');
  return lines.join('\n');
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
  const nonManifestNames = expectedFiles.filter(
    (name) => name !== MANIFEST_NAME,
  );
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
      const text = Buffer.isBuffer(value)
        ? value.toString('utf8')
        : String(value ?? '');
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
    throw new Error(
      `assertion IDs repeat across documents: ${duplicateIds.join(', ')}`,
    );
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
  const contractIdentity = outputEntry(contractText);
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
    expectedFiles: [...ARTIFACT_NAMES].sort(),
    inputs: {
      canonical: evidence.inputs.canonical,
      workspace: evidence.inputs.workspace,
      tobDirectories: evidence.inputs.tobDirectories.map((directory) => ({
        key: directory.key,
        logicalPath: directory.logicalPath,
        fileCount: directory.fileCount,
        bytes: directory.bytes,
        recordCount: directory.recordCount,
        aggregateHash: directory.aggregateHash,
      })),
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
        ...contractIdentity,
        assertionCount: contract.summary.assertions,
      },
      [MARKDOWN_NAME]: {
        path: `${OUTPUT_DIRECTORY_RELATIVE}/${MARKDOWN_NAME}`,
        ...markdownIdentity,
        assertionCount:
          evidence.summary.assertions + contract.summary.assertions,
      },
    },
    deliverables: {
      script: {
        logicalPath: SCRIPT_RELATIVE_PATH,
        outputSetMember: false,
      },
      test: {
        logicalPath: TEST_RELATIVE_PATH,
        outputSetMember: false,
      },
      report: {
        logicalPath: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: ROUND.timestamp,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingLf: true,
      markdownLfOnly: true,
      exactSet: [...ARTIFACT_NAMES].sort(),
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
  const evidenceIdentity = outputEntry(evidenceText);
  if (
    contract.evidenceReference?.bytes !== evidenceIdentity.bytes
    || contract.evidenceReference?.lines !== evidenceIdentity.lines
    || contract.evidenceReference?.sha256 !== evidenceIdentity.sha256
  ) {
    throw new Error('contract evidenceReference mismatch');
  }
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
    || manifest.assertionCounts.originalEvidence !==
      evidence.assertions.length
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
      throw new Error(
        `output directory missing: ${outputDirectory}; run --write first`,
      );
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
  const unexpectedEntries = entryNames.filter(
    (name) => !expectedSet.has(name),
  );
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
    throw new Error(
      `unexpected output entries: ${shape.unexpectedEntries.join(', ')}`,
    );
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

export async function verifyPortalRuntimeEvidenceClosureArtifacts({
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

export async function writePortalRuntimeEvidenceClosureArtifacts({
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

export function parsePortalRuntimeEvidenceClosureCliArgs(argv = []) {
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
    return {
      mode: 'help',
      help: true,
      write: false,
      verify: false,
      noArg: false,
    };
  }
  if (seen.has('--write')) {
    return {
      mode: 'write',
      help: false,
      write: true,
      verify: false,
      noArg: false,
    };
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
    '  --write   write the exact four-file E145 artifact set, then live-recompute and byte-verify it',
    '  --verify  live-recompute and byte-verify the exact four-file artifact set',
    '  --help    show this help without loading project inputs',
    '',
    'No arguments: readback-only live verification, identical to --verify.',
    '',
  ].join('\n');
}

export async function runPortalRuntimeEvidenceClosureCli(
  argv = [],
  {
    outputDirectory = OUTPUT_DIRECTORY,
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parsePortalRuntimeEvidenceClosureCliArgs(argv);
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
      ? await writePortalRuntimeEvidenceClosureArtifacts({ outputDirectory })
      : await verifyPortalRuntimeEvidenceClosureArtifacts({ outputDirectory });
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
  const result = await runPortalRuntimeEvidenceClosureCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
