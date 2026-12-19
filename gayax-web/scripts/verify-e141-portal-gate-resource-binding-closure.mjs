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
  getPortalAssetTexture,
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
  round: 103,
  evidenceId: 'E141',
  issue: 106,
  routeKey: 'RR-06+RR-07+RR-16',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-16']),
  title: 'E141 Portal 36 门逐门资源绑定静态闭环',
  status: 'static-resource-binding-closure-complete-runtime-open',
  timestamp: '2026-12-19T00:00:00.000Z',
});

export const EVIDENCE_SCHEMA =
  'gayax-e141-portal-gate-resource-binding-closure-evidence-v1';
export const CONTRACT_SCHEMA =
  'gayax-e141-portal-gate-resource-binding-closure-contract-v1';
export const MANIFEST_SCHEMA =
  'gayax-e141-portal-gate-resource-binding-closure-manifest-v1';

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
  'gayax-web/output/reverse-e141-portal-gates-resource-binding-closure';
export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e141-portal-gates-resource-binding-closure',
);
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e141-portal-gate-resource-binding-closure.mjs';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-103-RR-06-RR-07-RR-16-E141-Portal36门逐门资源绑定静态闭环.md';
export const STATIC_ONLY_PHRASE = '仅静态闭环，不是 live 1:1';

const ZONED_EXTRACTION_PATH = process.env.GAYAX_E141_ZONED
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

export const ZONED_FUNCTION_SPECS = Object.freeze([
  {
    id: 'read_portal_table',
    name: 'read_portal_table',
    address: 0x08052854,
    size: 575,
    sha256:
      '010a7caab895cc1da7e02769a1442bb2f2672147d7643c7a5b1a178ab149a19f',
  },
  {
    id: 'do_event_teleport',
    name: 'do_event_teleport',
    address: 0x08114894,
    size: 559,
    sha256:
      'b219e2060ff70b2bf3567d7d09aa32d7dae5d943d5473d7f3911baabf293e8ff',
  },
  {
    id: 'number',
    name: 'number',
    address: 0x08064f94,
    size: 105,
    sha256:
      '3f1a36636f47eeea45c0d55d675273cd197e2186fa83388b0a6c7a02f0292f50',
  },
  {
    id: 'find_spawn',
    name: 'find_spawn',
    address: 0x08088454,
    size: 55,
    sha256:
      'f61be3a20fd0e0149d22931c0284208693e55aad3a42f11023cae1a099e03afe',
  },
  {
    id: 'find_portal',
    name: 'find_portal',
    address: 0x080e6c24,
    size: 159,
    sha256:
      'b06c680c78b938da08a8040da86c125c0e1e108f771c4690c9213608923ff420',
  },
  {
    id: 'locate_player_zoneid_area',
    name: 'locate_player_zoneid_area',
    address: 0x081146e0,
    size: 433,
    sha256:
      'ffa454a8920f7da2ff6ee891c42a14dd381e163fee2d776d56416461f217bb11',
  },
  {
    id: 'gsend_up_leave_zone',
    name: 'gsend_up_leave_zone',
    address: 0x080705ec,
    size: 76,
    sha256:
      '4f1355521a8f2877f7d89d2de80745fac4c326bc4e5475ff8fdbc28c603bbcb4',
  },
]);

export const CLIENT_FUNCTION_SPECS = Object.freeze([
  {
    id: 'FUN_00568290',
    name: 'FUN_00568290',
    address: 0x00568290,
    size: 211,
    sha256:
      '4cda620351c532dfa5a0b9e2ccfb4fc58f1cd25ca9a6ec112f374ea918ba4900',
  },
  {
    id: 'FUN_005834d0',
    name: 'FUN_005834d0',
    address: 0x005834d0,
    size: 1_883,
    sha256:
      'eb8b8b2009e578d8265f767f79c5e5420a83f9942ed67ddbb68a7ec82d8358ee',
  },
  {
    id: 'FUN_00584670',
    name: 'FUN_00584670',
    address: 0x00584670,
    size: 449,
    sha256:
      '6303e0f978a2287dd6b3ca6253fdcd5bd8f4e7a2f8bbe2b5da8aa3526c82ecd1',
  },
  {
    id: 'FUN_00584880',
    name: 'FUN_00584880',
    address: 0x00584880,
    size: 199,
    sha256:
      'e59a20459889ceccaccc491663076aee52798e991a5f484400498f07fbb8d715',
  },
]);

export const ZONED_TELEPORT_CALL_SPECS = Object.freeze([
  {
    id: 'find_spawn',
    site: 0x081148a9,
    targetName: 'find_spawn',
    targetAddress: 0x08088454,
  },
  {
    id: 'find_portal',
    site: 0x08114937,
    targetName: 'find_portal',
    targetAddress: 0x080e6c24,
  },
  {
    id: 'distance_number',
    site: 0x0811497b,
    targetName: 'number',
    targetAddress: 0x08064f94,
  },
  {
    id: 'angle_number',
    site: 0x081149d6,
    targetName: 'number',
    targetAddress: 0x08064f94,
  },
  {
    id: 'sin_plt',
    site: 0x081149fc,
    targetName: 'sin@PLT',
    targetAddress: 0x08049a20,
  },
  {
    id: 'cos_plt',
    site: 0x08114a3b,
    targetName: 'cos@PLT',
    targetAddress: 0x0804a1c0,
  },
  {
    id: 'locate_player_zoneid_area',
    site: 0x08114a8c,
    targetName: 'locate_player_zoneid_area',
    targetAddress: 0x081146e0,
  },
  {
    id: 'gsend_up_leave_zone',
    site: 0x08114a9e,
    targetName: 'gsend_up_leave_zone',
    targetAddress: 0x080705ec,
  },
]);

const CLIENT_ANCHOR_SPECS = Object.freeze([
  {
    id: 'type6.lookupCall',
    address: 0x00583a07,
    bytes: 'e8640c00008b0085',
  },
  {
    id: 'type6.cacheTest',
    address: 0x005847c9,
    bytes: '8a8424c802000084',
  },
  {
    id: 'type6.zeroBranch',
    address: 0x005847d0,
    bytes: '84c0740956e8b63a',
  },
  {
    id: 'type6.loadCall',
    address: 0x005847d5,
    bytes: 'e8b63afeff83c404',
  },
  {
    id: 'type6.releaseCall',
    address: 0x005847e0,
    bytes: 'e89b0000006a00',
  },
]);

const CLIENT_CALL_SPECS = Object.freeze([
  {
    id: 'type6.lookup',
    site: 0x00583a07,
    targetName: 'FUN_00584670',
    targetAddress: 0x00584670,
  },
  {
    id: 'type6.load',
    site: 0x005847d5,
    targetName: 'FUN_00568290',
    targetAddress: 0x00568290,
  },
  {
    id: 'type6.release',
    site: 0x005847e0,
    targetName: 'FUN_00584880',
    targetAddress: 0x00584880,
  },
]);

export const TOB_RECORD_BYTES = 32;
export const TELECOM_FLOAT_CONSTANT_ADDRESS = 0x081606c0;
const TELECOM_FLOAT_CONSTANT_BYTES = 'cdcccc3d00002041';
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

function roundedBounds(bounds, digits = 6) {
  if (!bounds) return null;
  return {
    min: roundPoint(bounds.min, digits),
    max: roundPoint(bounds.max, digits),
  };
}

function lineNumberForNeedle(sourceText, needle) {
  const index = sourceText.indexOf(needle);
  if (index < 0) return null;
  return sourceText.slice(0, index).split('\n').length;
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

export function computeTeleportOffset(distanceSample, angleSample) {
  const sample = Number(distanceSample);
  const angle = Number(angleSample);
  if (!Number.isFinite(sample) || !Number.isFinite(angle)) {
    throw new RangeError('teleport samples must be finite numbers');
  }
  const distance = sample * 0.1;
  const angleRadians = angle * 0.1;
  return {
    distance,
    angleRadians,
    x: distance * Math.sin(angleRadians),
    y: distance * Math.cos(angleRadians),
    z: 10,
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

function sourceSnapshot(spec) {
  const buffer = fs.readFileSync(spec.filePath);
  return {
    buffer,
    text: buffer.toString('utf8'),
    meta: fileIdentity(buffer, spec.logicalPath, spec.role),
  };
}

const ACTIVE_ZONE_IDS = Object.freeze([
  120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399, 410,
  499, 520, 599,
]);
const PORTAL_ANCHOR_IDS = Object.freeze([
  10101, 12001, 20101, 22001, 30101, 32001,
]);
const EXACT_ANCHOR_GATE_SPECS = Object.freeze([
  {
    code: 'G01',
    zoneId: 120,
    destinationZoneId: 199,
    anchorPortalId: 12001,
    anchorDestinationZoneId: 120,
    modelAssetId: 'es_portal',
  },
  {
    code: 'G06',
    zoneId: 199,
    destinationZoneId: 120,
    anchorPortalId: 10101,
    anchorDestinationZoneId: 101,
    modelAssetId: 'es_portal',
  },
  {
    code: 'G12',
    zoneId: 220,
    destinationZoneId: 299,
    anchorPortalId: 22001,
    anchorDestinationZoneId: 220,
    modelAssetId: 'es_portal',
  },
  {
    code: 'G16',
    zoneId: 299,
    destinationZoneId: 220,
    anchorPortalId: 20101,
    anchorDestinationZoneId: 201,
    modelAssetId: 'es_portal',
  },
  {
    code: 'G21',
    zoneId: 320,
    destinationZoneId: 399,
    anchorPortalId: 32001,
    anchorDestinationZoneId: 320,
    modelAssetId: 'es_portal',
  },
  {
    code: 'G25',
    zoneId: 399,
    destinationZoneId: 320,
    anchorPortalId: 30101,
    anchorDestinationZoneId: 301,
    modelAssetId: 'es_portal',
  },
]);
const DIRECT_PORTAL1_GATE_SPECS = Object.freeze([
  {
    code: 'G09',
    zoneId: 199,
    destinationZoneId: 299,
    routeZpid: 43,
    tobKey: 'z103:411',
  },
  {
    code: 'G15',
    zoneId: 299,
    destinationZoneId: 199,
    routeZpid: 44,
    tobKey: 'z203:28',
  },
  {
    code: 'G19',
    zoneId: 299,
    destinationZoneId: 399,
    routeZpid: 49,
    tobKey: 'z203:453',
  },
  {
    code: 'G24',
    zoneId: 399,
    destinationZoneId: 299,
    routeZpid: 50,
    tobKey: 'z303:75',
  },
]);
const EXCLUDED_TOB_SPECS = Object.freeze([
  {
    key: 'z102:856',
    noconvertId: 2,
    oldZoningPointIds: [16, 18, 22],
    nearestPortalId: 1,
    nearestPortalDistance: 30.129097,
  },
  {
    key: 'z104:389',
    noconvertId: 2,
    oldZoningPointIds: [23],
    nearestPortalId: 2,
    nearestPortalDistance: 26.186313,
  },
  {
    key: 'z201:604',
    noconvertId: 1,
    oldZoningPointIds: [4, 13],
    nearestPortalId: 3,
    nearestPortalDistance: 1.272792,
  },
  {
    key: 'z204:1124',
    noconvertId: 1,
    oldZoningPointIds: [7, 102],
    nearestPortalId: 4,
    nearestPortalDistance: 0.705767,
  },
  {
    key: 'z301:473',
    noconvertId: 0,
    oldZoningPointIds: [25, 30],
    nearestPortalId: 5,
    nearestPortalDistance: 6.302579,
  },
  {
    key: 'z303:246',
    noconvertId: 0,
    oldZoningPointIds: [31, 34],
    nearestPortalId: 6,
    nearestPortalDistance: 17.240142,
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
    id: 'E141-R01',
    status: 'open',
    owner: 'RR-06+RR-07',
    detail:
      '36 门中仅 4 门具备 TOB type6→active ZoningPoint→gate→noconvert id=3→portal_1.NIF 的静态直接证据；另 6 门仅为 Web exact-anchor 的 es_portal 启发式，32/36 （6 启发式+26 无证据）仍无直接模型资源绑定。',
  },
  {
    id: 'E141-R02',
    status: 'open',
    owner: 'RR-07+RR-16',
    detail:
      'portal_1、el_portal、ge_fire02 已归档原 NIF，但当前导入器、资源白名单、路由和 Web 渲染器均只接入 es_portal/ge_portal，尚未转换或接线三模型。',
  },
  {
    id: 'E141-R03',
    status: 'open',
    owner: 'RR-07+RR-16',
    detail:
      'NiKeyframeData、morph/UV、particle controller/growfade 与 el_portal 内嵌 NiPixelData 已完成静态负载识别；浏览器动画、粒子播放、贴图解码/合成与运行态求值未验证。',
  },
  {
    id: 'E141-R04',
    status: 'open',
    owner: 'RR-06+RR-16',
    detail:
      'NIF 碰撞候选仅按 propagate=4/nocollision 诊断标记归类，scene-collision 权威为 candidate-diagnostic-only；原权威碰撞、连续触发、逐门 Event/技能及在线落地仍未闭合。',
  },
  {
    id: 'E141-R05',
    status: 'open',
    owner: 'RR-06+RR-07+RR-16',
    detail:
      '本轮未启动原客户端、zoned、数据库、GUI、服务或网络会话；运行态 1:1、浏览器验收与人工观察全部保持开放。',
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
    expectedLine: 3586,
    expectedOccurrences: 1,
  },
  {
    id: 'source.renderer.renderData',
    key: 'worldRenderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    needle: 'export function resolvePortalRenderData(world)',
    expectedLine: 3786,
    expectedOccurrences: 1,
  },
  {
    id: 'source.renderer.renderDataFilter',
    key: 'worldRenderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    needle:
      'portal?.visible !== false && portal?.visibleInWorld !== false',
    expectedLine: 3791,
    expectedOccurrences: 3,
    occurrenceIndex: 0,
  },
  {
    id: 'source.renderer.preloadFilter',
    key: 'worldRenderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    needle:
      'portal?.visible !== false && portal?.visibleInWorld !== false',
    expectedLine: 11823,
    expectedOccurrences: 3,
    occurrenceIndex: 1,
  },
  {
    id: 'source.renderer.drawFilter',
    key: 'worldRenderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    needle:
      'portal?.visible !== false && portal?.visibleInWorld !== false',
    expectedLine: 15006,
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

function roundArray(values, digits = 6) {
  return values.map((value) => roundNumber(value, digits));
}

function roundBounds(bounds, digits = 6) {
  return {
    min: roundPoint(bounds.min, digits),
    max: roundPoint(bounds.max, digits),
  };
}

function projectSceneBoundsToWeb(sceneBounds, digits = 6) {
  return {
    min: roundPoint(
      [
        sceneBounds.min[0],
        sceneBounds.min[2],
        -sceneBounds.max[1],
      ],
      digits,
    ),
    max: roundPoint(
      [
        sceneBounds.max[0],
        sceneBounds.max[2],
        -sceneBounds.min[1],
      ],
      digits,
    ),
  };
}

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
  const records = [];
  for (const name of names) {
    const filePath = path.join(spec.filePath, name);
    const buffer = fs.readFileSync(filePath);
    if (buffer.length % TOB_RECORD_BYTES !== 0) {
      throw new Error(`${name} is not aligned to ${TOB_RECORD_BYTES} B`);
    }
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
      const type = buffer.readUInt32LE(offset);
      records.push({
        directoryKey: spec.key,
        key: `${baseName}:${offset / TOB_RECORD_BYTES}`,
        sourceFile: name,
        fileRecordIndex: offset / TOB_RECORD_BYTES,
        offset,
        type,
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
  const aggregateHash = sha256(
    Buffer.concat(files.map((entry) => fs.readFileSync(
      path.join(repoRoot, entry.path),
    ))),
  );
  return {
    key: spec.key,
    logicalPath: spec.logicalPath,
    fileCount: files.length,
    bytes: files.reduce((sum, entry) => sum + entry.bytes, 0),
    recordCount: records.length,
    records,
    files,
    aggregateHash,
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
        webDerived: portal.webDerived,
        routeSource: portal.routeSource,
        routeEvidence: portal.routeEvidence,
        routeDirectionId: portal.routeDirectionId,
        routeCombinedZoneMapping: portal.routeCombinedZoneMapping,
        combinedZoneBoundaryExit: portal.combinedZoneBoundaryExit,
        combinedZoneExitBand: portal.combinedZoneExitBand,
        routeTicketRequired: portal.routeTicketRequired,
        routeTicket: portal.routeTicket,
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
        visualSource: portal.visualSource,
        proceduralFallbackVisualSource:
          portal.proceduralFallbackVisualSource,
        modelAssetId: portal.modelAssetId,
        modelPath: portal.modelPath,
        modelSelectionSource: portal.modelSelectionSource,
        modelSelectionPolicy: portal.modelSelectionPolicy,
        modelVisualSource: portal.modelVisualSource,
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

function tobToGateMatches(type6Record, activeZoningPoints, gates) {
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

function buildNifEvidence(modelSpec, buffer, recorder) {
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
      visible: !collision.appCulled && !morphExcluded,
    };
  });
  const visibleShapes = shapeClassifications
    .filter((entry) => entry.visible)
    .map((entry) => entry.shape);
  const appCulledShapes = shapeClassifications
    .filter((entry) => entry.collision.appCulled)
    .map((entry) => entry.shape);
  const morphExcludedShapes = shapeClassifications
    .filter((entry) => entry.morphExcluded)
    .map((entry) => entry.shape);
  const collisionShapes = shapeClassifications
    .filter((entry) => (
      entry.collision.collisionEligible
      && entry.shape.geometry.triangleCount > 0
    ))
    .map((entry) => entry.shape);

  const localBounds = mergeGeometryBounds(
    visibleShapes.map((shape) => (
      computeGeometryBounds(Array.from(shape.geometry.positions))
    )),
  );
  const sceneBounds = mergeGeometryBounds(
    visibleShapes.map((shape) => {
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
  const webBounds = projectSceneBoundsToWeb(sceneBounds);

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
      sourceFileNameHex: source.sourceFileName
        ? Buffer.from(source.sourceFileName, 'latin1').toString('hex')
        : null,
    };
  });

  const particleSystems = visibleShapes
    .filter((shape) => shape.geometry.particleSystem)
    .map((shape) => ({
      shapeBlockIndex: shape.blockIndex,
      shapeType: parsed.blocks[shape.blockIndex].type,
      controllerBlockIndex: shape.controllerRef,
      controllerType:
        parsed.blocks[shape.controllerRef]?.type ?? null,
      kind: shape.geometry.particleSystem.kind,
      particleRadius: shape.geometry.particleSystem.particleRadius,
      activeParticleCount:
        shape.geometry.particleSystem.activeParticleCount,
      hasSizes: Boolean(shape.geometry.particleSystem.sizes),
      hasRotations: Boolean(shape.geometry.particleSystem.rotations),
      sourceSlotCount: shape.geometry.vertexCount,
      summaryBoundary:
        'sizes/rotations 数组很大，仅记录存在性与计数；不整对象进入证据 JSON。',
    }));

  const peakControllerEntries = [];
  const particleControllerEntries = [];
  const particleGrowFadeEntries = [];
  const pixelDataEntries = [];
  const keyframeEntries = [];
  for (const block of parsed.blocks) {
    if (![
      'NiKeyframeData',
      'NiParticleSystemController',
      'NiParticleGrowFade',
      'NiPixelData',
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
      const translationTimes = decoded.translationKeys.map((key) => key.time);
      const translationDeltaMin = translationTimes.length > 1
        ? Math.min(
          ...translationTimes.slice(1)
            .map((time, index) => time - translationTimes[index]),
        )
        : null;
      const translationDeltaMax = translationTimes.length > 1
        ? Math.max(
          ...translationTimes.slice(1)
            .map((time, index) => time - translationTimes[index]),
        )
        : null;
      const firstTranslation = decoded.translationKeys[0] ?? null;
      const constantTranslation = decoded.translationKeys.length === 0
        ? null
        : decoded.translationKeys.every((key) => (
          isDeepStrictEqual(key.value, firstTranslation.value)
        ));
      keyframeEntries.push({
        dataBlockIndex: block.index,
        controllerBlockIndex: controller?.index ?? null,
        controllerNextRef: controller?.nextControllerRef ?? null,
        controllerTargetRef: controller?.targetRef ?? null,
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
        translationKeys: decoded.translationKeys.length === 0
          ? []
          : [
              decoded.translationKeys[0],
              decoded.translationKeys.at(-1),
            ].map((key) => ({
              index: key.index,
              time: key.time,
              value: roundArray(key.value, 9),
            })),
        translationTimeMin: translationTimes.length
          ? translationTimes[0]
          : null,
        translationTimeMax: translationTimes.length
          ? translationTimes.at(-1)
          : null,
        translationTimeDeltaMin: translationDeltaMin,
        translationTimeDeltaMax: translationDeltaMax,
        translationValuesConstant: constantTranslation,
        scaleKeyCount: decoded.scaleKeyCount,
        scaleType: decoded.scaleType,
      });
    } else if (block.type === 'NiParticleSystemController') {
      particleControllerEntries.push({
        blockIndex: block.index,
        ...parseParticleSystemControllerPayload(payload),
      });
    } else if (block.type === 'NiParticleGrowFade') {
      particleGrowFadeEntries.push({
        blockIndex: block.index,
        ...parseParticleGrowFadePayload(payload),
      });
    } else {
      pixelDataEntries.push({
        blockIndex: block.index,
        ...parseNiPixelDataPayload(payload),
      });
    }
  }
  peakControllerEntries.push(
    ...particleControllerEntries,
    ...particleGrowFadeEntries,
  );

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
        visibleShapeBlockIndexes: visibleShapes.map((shape) => shape.blockIndex),
        visibleShapeCount: visibleShapes.length,
        appCulledShapeBlockIndexes: appCulledShapes.map(
          (shape) => shape.blockIndex,
        ),
        appCulledShapeCount: appCulledShapes.length,
        morphExcludedShapeBlockIndexes: morphExcludedShapes.map(
          (shape) => shape.blockIndex,
        ),
        morphExcludedShapeCount: morphExcludedShapes.length,
        rule:
          'visible = !appCulled && !(ancestorNocollision && shape.controller is NiGeomMorpherController)',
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
      payloads: {
        keyframes: keyframeEntries,
        particleSystemControllers: particleControllerEntries,
        particleGrowFades: particleGrowFadeEntries,
        pixelData: pixelDataEntries,
      },
    },
    analysis: {
      parsed,
      sceneShapes,
      visibleShapes,
      appCulledShapes,
      morphExcludedShapes,
      collisionShapes,
      localBounds,
      sceneBounds,
      webBounds,
      textureBindings,
      particleSystems,
      keyframeEntries,
      particleControllerEntries,
      particleGrowFadeEntries,
      pixelDataEntries,
      peakControllerEntries,
    },
  };
}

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
    const functionEvidence = {
      id: spec.id,
      name: spec.name,
      address: hex(spec.address),
      virtualAddress: spec.address,
      size: bytes.length,
      fileOffset,
      sha256: sha256(bytes),
      symbolMatchCount: matches.length,
    };
    recorder.check(
      `evidence.elf.function.${spec.id}.symbol`,
      'binary',
      `${spec.name} ELF 符号唯一`,
      functionEvidence.symbolMatchCount,
      1,
    );
    recorder.check(
      `evidence.elf.function.${spec.id}.size`,
      'binary',
      `${spec.name} 字节数`,
      functionEvidence.size,
      spec.size,
    );
    recorder.check(
      `evidence.elf.function.${spec.id}.sha256`,
      'binary',
      `${spec.name} SHA-256`,
      functionEvidence.sha256,
      spec.sha256,
    );
    return functionEvidence;
  });

  const teleportCallEdges = ZONED_TELEPORT_CALL_SPECS.map((spec) => {
    const directCall = readDirectCall(zoned, zonedElf, spec.site);
    const symbols = zonedElf.symbols.filter(
      (symbol) => symbol.value === spec.targetAddress,
    );
    const edge = {
      id: spec.id,
      caller: 'do_event_teleport',
      targetName: spec.targetName,
      callSite: directCall.siteHex,
      fileOffset: directCall.fileOffset,
      bytesHex: directCall.bytesHex,
      opcode: `0x${directCall.opcode.toString(16).padStart(2, '0')}`,
      target: directCall.targetHex,
      targetSymbolNames: symbols.map((symbol) => symbol.name).sort(),
    };
    recorder.check(
      `evidence.call.teleport.${spec.id}.opcode`,
      'binary',
      `${spec.id} 为直接 e8 call`,
      edge.opcode,
      '0xe8',
    );
    recorder.check(
      `evidence.call.teleport.${spec.id}.target`,
      'binary',
      `${spec.id} 直接调用目标`,
      edge.target,
      hex(spec.targetAddress),
    );
    return edge;
  });

  const teleportConstantOffset = zonedElf.virtualAddressToFileOffset(
    TELECOM_FLOAT_CONSTANT_ADDRESS,
    TELECOM_FLOAT_CONSTANT_BYTES.length / 2,
  );
  const teleportConstantBytes = zoned
    .subarray(
      teleportConstantOffset,
      teleportConstantOffset + TELECOM_FLOAT_CONSTANT_BYTES.length / 2,
    )
    .toString('hex');
  const teleportConstantBuffer = Buffer.from(
    TELECOM_FLOAT_CONSTANT_BYTES,
    'hex',
  );
  const teleportConstant = {
    address: hex(TELECOM_FLOAT_CONSTANT_ADDRESS),
    fileOffset: teleportConstantOffset,
    bytesHex: teleportConstantBytes,
    values: [
      teleportConstantBuffer.readFloatLE(0),
      teleportConstantBuffer.readFloatLE(4),
    ],
  };
  recorder.check(
    'evidence.zoned.teleportConstant.bytes',
    'binary',
    'teleport 常量 0.1/10.0 原始字节',
    teleportConstantBytes,
    TELECOM_FLOAT_CONSTANT_BYTES,
  );
  recorder.check(
    'evidence.zoned.teleportConstant.values',
    'binary',
    'teleport 常量数字值',
    teleportConstant.values,
    [0.10000000149011612, 10],
  );
  const teleportFormulaSamples = [
    {
      distanceSample: 75,
      angleSample: 0,
      expected: { distance: 7.5, angleRadians: 0, x: 0, y: 7.5, z: 10 },
    },
    {
      distanceSample: -20,
      angleSample: 157,
      expected: computeTeleportOffset(-20, 157),
    },
  ];
  recorder.check(
    'evidence.zoned.teleportFormula.samples',
    'binary',
    'distance=number(radius,area)*0.1; angle=number(0,628)*0.1; (x+d*sin, y+d*cos, z+10)',
    teleportFormulaSamples.map((sample) => ({
      distanceSample: sample.distanceSample,
      angleSample: sample.angleSample,
      value: computeTeleportOffset(
        sample.distanceSample,
        sample.angleSample,
      ),
    })),
    teleportFormulaSamples.map((sample) => ({
      distanceSample: sample.distanceSample,
      angleSample: sample.angleSample,
      value: sample.expected,
    })),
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
      id: spec.id,
      name: spec.name,
      address: hex(spec.address),
      virtualAddress: spec.address,
      size: bytes.length,
      fileOffset,
      sha256: sha256(bytes),
    };
    recorder.check(
      `evidence.pe.function.${spec.id}.size`,
      'binary',
      `${spec.name} 字节数`,
      entry.size,
      spec.size,
    );
    recorder.check(
      `evidence.pe.function.${spec.id}.sha256`,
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
    const actualBytes = client
      .subarray(fileOffset, fileOffset + expectedBytes.length)
      .toString('hex');
    const anchor = {
      id: spec.id,
      address: hex(spec.address),
      fileOffset,
      bytesHex: actualBytes,
      expectedBytesHex: spec.bytes,
    };
    recorder.check(
      `evidence.pe.anchor.${spec.id}.bytes`,
      'binary',
      `${spec.id} 原始锚点字节`,
      anchor.bytesHex,
      anchor.expectedBytesHex,
    );
    return anchor;
  });
  const clientType6Calls = CLIENT_CALL_SPECS.map((spec) => {
    const directCall = readDirectCall(client, clientPe, spec.site);
    const call = {
      id: spec.id,
      caller: 'FUN_005834d0',
      targetName: spec.targetName,
      callSite: directCall.siteHex,
      fileOffset: directCall.fileOffset,
      bytesHex: directCall.bytesHex,
      target: directCall.targetHex,
    };
    recorder.check(
      `evidence.pe.call.${spec.id}.target`,
      'binary',
      `${spec.id} 直接调用目标`,
      call.target,
      hex(spec.targetAddress),
    );
    return call;
  });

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
  recorder.check(
    'evidence.portal.anchorRadiusArea',
    'portal',
    '六个 Portal 锚点 radius=5/area=15',
    portalAnchors.map((row) => [row.radius, row.area]),
    Array.from({ length: 6 }, () => [5, 15]),
  );
  const portal100 = portalRows.find((row) => Number(row.portalID) === 100);
  recorder.check(
    'evidence.portal.zeroRadiusSentinel',
    'portal',
    'Portal 100 radius/area=0/0',
    portal100
      ? [portal100.portalID, portal100.radius, portal100.area]
      : null,
    [100, 0, 0],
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
    const matchedGates = tobToGateMatches(
      record,
      activeZoningPoints,
      gates,
    );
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
    '10 条 type6 的稳定 key 与 flags=0',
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
  recorder.check(
    'evidence.tob.type6.activeWorldBoundsOverlap',
    'tob',
    'type6 服务端坐标与 active world ZoneData 边界重叠（仅诊断，不代替 active ZP）',
    type6Records.map((record) => [
      record.key,
      record.activeWorldBoundsOverlap,
    ]),
    [
      ['z102:856', [199]],
      ['z103:411', [199]],
      ['z104:389', [199]],
      ['z201:604', [299]],
      ['z203:28', [299]],
      ['z203:453', [299]],
      ['z204:1124', [299]],
      ['z301:473', [399]],
      ['z303:75', [321, 399]],
      ['z303:246', [321, 399]],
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
    '6 条无 active ZP 命中的 type6 仅保留旧表重叠与最近 Portal 距离',
    excludedType6Records.map((record) => [
      record.key,
      record.noconvert.id,
      record.oldZoningPointOverlaps.map((entry) => entry.zpid),
      record.nearestPortalAnchor.portalId,
      record.nearestPortalAnchor.distance,
    ]),
    EXCLUDED_TOB_SPECS.map((spec) => [
      spec.key,
      spec.noconvertId,
      spec.oldZoningPointIds,
      spec.nearestPortalId,
      spec.nearestPortalDistance,
    ]),
  );

  const nifEvidenceEntries = PORTAL_NIF_SPECS.map((spec) => ({
    spec,
    result: buildNifEvidence(
      spec,
      canonicalBuffers.get(`nif:${spec.id}`),
      recorder,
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
      visible: {
        visibleShapeBlockIndexes: [9, 17],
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
      visible: {
        visibleShapeBlockIndexes: [7, 18],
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
      visible: {
        visibleShapeBlockIndexes: [8, 16],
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
      visible: {
        visibleShapeBlockIndexes: [4, 11],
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
      visible: {
        visibleShapeBlockIndexes: [14, 22, 34, 46],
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
    const parserSummary = {
      blockCount: model.parser.blockCount,
      shapeBlockCount: model.parser.shapeBlockCount,
      sceneShapeCount: model.parser.sceneShapeCount,
      lodCount: model.parser.lodCount,
      keyframeData: model.parser.typeCounts.NiKeyframeData ?? 0,
      particleSystemController:
        model.parser.typeCounts.NiParticleSystemController ?? 0,
      particleGrowFade: model.parser.typeCounts.NiParticleGrowFade ?? 0,
      pixelData: model.parser.typeCounts.NiPixelData ?? 0,
      rotatingParticles:
        model.parser.typeCounts.NiRotatingParticles ?? 0,
    };
    recorder.check(
      `evidence.nif.${spec.id}.parser`,
      'nif',
      `${spec.id} NIF 静态块/形状计数`,
      parserSummary,
      expected.parser,
    );
    recorder.check(
      `evidence.nif.${spec.id}.visibility`,
      'nif',
      `${spec.id} 可见 shape 与排除计数`,
      {
        visibleShapeBlockIndexes: model.visibility.visibleShapeBlockIndexes,
        appCulledShapeCount: model.visibility.appCulledShapeCount,
        morphExcludedShapeCount: model.visibility.morphExcludedShapeCount,
      },
      expected.visible,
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
      },
      expected.collision,
    );
    recorder.check(
      `evidence.nif.${spec.id}.textures`,
      'nif',
      `${spec.id} 外部/内嵌贴图绑定`,
      {
        externalPngs: model.textures.externalPngs,
        embeddedPixelDataRefs: model.textures.embeddedPixelDataRefs,
        texturedShapeBlockIndexes: model.textures.texturedShapeBlockIndexes,
      },
      expected.textures,
    );
    recorder.check(
      `evidence.nif.${spec.id}.bounds`,
      'nif',
      `${spec.id} local/scene/web 可见 bounds`,
      model.bounds,
      {
        ...expected.bounds,
        coordinateProjection: 'web=(scene.x, scene.z, -scene.y)',
      },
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

  const keyframeEs = nifByModelId.get('es_portal').result.model.payloads
    .keyframes[0];
  recorder.check(
    'evidence.nif.es_portal.keyframePayload',
    'payloads',
    'es_portal NiKeyframeData 4 rotation + 271 translation keys',
    {
      dataBlockIndex: keyframeEs.dataBlockIndex,
      controllerBlockIndex: keyframeEs.controllerBlockIndex,
      controllerNextRef: keyframeEs.controllerNextRef,
      controllerTargetRef: keyframeEs.controllerTargetRef,
      payloadBytes: keyframeEs.payloadBytes,
      payloadSha256: keyframeEs.payloadSha256,
      consumedBytes: keyframeEs.consumedBytes,
      trailingBytes: keyframeEs.trailingBytes,
      rotationKeyCount: keyframeEs.rotationKeyCount,
      rotationType: keyframeEs.rotationType,
      rotationTimes: keyframeEs.rotationKeys.map((key) => key.time),
      firstRotation: keyframeEs.rotationKeys[0].quaternionWxyz,
      translationKeyCount: keyframeEs.translationKeyCount,
      translationType: keyframeEs.translationType,
      translationTimes: [
        keyframeEs.translationTimeMin,
        keyframeEs.translationTimeMax,
      ],
      firstTranslation: keyframeEs.translationKeys[0],
      lastTranslation: keyframeEs.translationKeys[1],
      translationValuesConstant: keyframeEs.translationValuesConstant,
      scaleKeyCount: keyframeEs.scaleKeyCount,
      scaleType: keyframeEs.scaleType,
    },
    {
      dataBlockIndex: 8,
      controllerBlockIndex: 7,
      controllerNextRef: -1,
      controllerTargetRef: 5,
      payloadBytes: 4436,
      payloadSha256:
        '84ad30c2e69790598c8e35c538b67f69b4de2dbf087a67e5243a5e163f99b2cd',
      consumedBytes: 4436,
      trailingBytes: 0,
      rotationKeyCount: 4,
      rotationType: 1,
      rotationTimes: [0, 3, 6, 9],
      firstRotation: [
        0.664462984, 0.664462984, -0.241845027, 0.24184458,
      ],
      translationKeyCount: 271,
      translationType: 1,
      translationTimes: [0, 9],
      firstTranslation: {
        index: 0,
        time: 0,
        value: [-0.104904294, 0.000045168, -15.190551758],
      },
      lastTranslation: {
        index: 270,
        time: 9,
        value: [-0.104904294, 0.000045168, -15.190551758],
      },
      translationValuesConstant: true,
      scaleKeyCount: 0,
      scaleType: null,
    },
  );

  const portal1Particle = nifByModelId.get('portal_1').result.model
    .payloads;
  const portal1Controller = portal1Particle.particleSystemControllers[0];
  const portal1GrowFade = portal1Particle.particleGrowFades[0];
  recorder.check(
    'evidence.nif.portal_1.particlePayloads',
    'payloads',
    'portal_1 粒子系统/GrowFade 负载与控制器引用',
    {
      controller: {
        blockIndex: portal1Controller.blockIndex,
        payloadBytes: portal1Controller.payloadBytes,
        payloadSha256: portal1Controller.payloadSha256,
        header: portal1Controller.header,
        tailBytes: portal1Controller.tailBytes,
        tailSha256: portal1Controller.tailSha256,
      },
      growFade: {
        blockIndex: portal1GrowFade.blockIndex,
        payloadBytes: portal1GrowFade.payloadBytes,
        payloadSha256: portal1GrowFade.payloadSha256,
        nextControllerRef: portal1GrowFade.nextControllerRef,
        targetRef: portal1GrowFade.targetRef,
        grow: roundNumber(portal1GrowFade.grow, 9),
        fade: roundNumber(portal1GrowFade.fade, 9),
        trailingBytes: portal1GrowFade.trailingBytes,
      },
    },
    {
      controller: {
        blockIndex: 17,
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
      },
      growFade: {
        blockIndex: 18,
        payloadBytes: 16,
        payloadSha256:
          'baf065e33702fd71e5c0f7a7d63dc5c35bb8474b88c6ff243a2de6640d032561',
        nextControllerRef: -1,
        targetRef: 17,
        grow: 0.333333343,
        fade: 0.333333343,
        trailingBytes: 0,
      },
    },
  );

  const elPixels = nifByModelId.get('el_portal').result.model.payloads
    .pixelData;
  recorder.check(
    'evidence.nif.el_portal.pixelPayloads',
    'payloads',
    'el_portal 两个 NiPixelData 144 B metadata + pixels',
    elPixels.map((entry) => ({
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

  const firePayloads = nifByModelId.get('ge_fire02').result.model.payloads;
  recorder.check(
    'evidence.nif.ge_fire02.particlePayloads',
    'payloads',
    'ge_fire02 三组粒子系统/GrowFade 静态负载',
    {
      controllers: firePayloads.particleSystemControllers.map((entry) => ({
        blockIndex: entry.blockIndex,
        payloadBytes: entry.payloadBytes,
        payloadSha256: entry.payloadSha256,
        header: entry.header,
        tailBytes: entry.tailBytes,
        tailSha256: entry.tailSha256,
      })),
      growFades: firePayloads.particleGrowFades.map((entry) => ({
        blockIndex: entry.blockIndex,
        payloadBytes: entry.payloadBytes,
        payloadSha256: entry.payloadSha256,
        nextControllerRef: entry.nextControllerRef,
        targetRef: entry.targetRef,
        grow: roundNumber(entry.grow, 9),
        fade: roundNumber(entry.fade, 9),
        trailingBytes: entry.trailingBytes,
      })),
    },
    {
      controllers: [
        {
          blockIndex: 23,
          payloadBytes: 1_394,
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
          tailBytes: 1_368,
          tailSha256:
            'b34f334095830238a8c9a1be312130911bc2e6dc560c3a4b377dbfe502bf67bc',
        },
        {
          blockIndex: 35,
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
        },
        {
          blockIndex: 47,
          payloadBytes: 1_874,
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
          tailBytes: 1_848,
          tailSha256:
            '0cb3e17826c72f996b0e95a879d389d0392c5c9ae7be49723172c704e030c15d',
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
          grow: 0.06666667,
          fade: 0.666666687,
          trailingBytes: 0,
        },
        {
          blockIndex: 36,
          payloadBytes: 16,
          payloadSha256:
            '86a952ee7e71ad69376e86debcf723c3a5d2aa746772934b610a875a1c2f595c',
          nextControllerRef: -1,
          targetRef: 35,
          grow: 0.06666667,
          fade: 0.400000006,
          trailingBytes: 0,
        },
        {
          blockIndex: 48,
          payloadBytes: 16,
          payloadSha256:
            'e00bc9d929c5b73d1f0a21c9dc8837fe9f06a1d60804b2ce4d0ba7fcd05f5c04',
          nextControllerRef: -1,
          targetRef: 47,
          grow: 0.06666667,
          fade: 0.733333349,
          trailingBytes: 0,
        },
      ],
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
      `Zone ${zoneId} 的 resolvePortalRenderData 数量`,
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

  const gates36 = gates.map((gate) => {
    const directType6Matches = directType6ByGateCode.get(gate.code) ?? [];
    const directModelId = directType6Matches.length > 0
      ? 'portal_1'
      : null;
    const webCurrentRendered = renderedPortalsByZone
      .get(gate.zoneId)
      ?.has(gate.gateId) ?? false;
    const webCurrentResolvedModelId = resolvePortalModelId(gate);
    const resourceEvidenceClass = directType6Matches.length > 0
      ? 'tob-type6-active-zp-direct-model-evidence'
      : gate.exactAnchor
        ? 'web-exact-anchor-heuristic-no-direct-resource-binding'
        : 'no-direct-model-resource-binding';
    const directResourceBinding = directType6Matches.length > 0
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
          };
    return {
      ...gate,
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
      resourceEvidenceClass,
      directResourceBinding,
      directModelMismatch: Boolean(
        directModelId && directModelId !== gate.modelAssetId
      ),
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
      .filter((gate) => gate.exactAnchor)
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
      [ 'G01', 120, 199, 12001, 120, -3048, 47858, 45, 529.4, 1941.898, 'es_portal' ],
      [ 'G06', 199, 120, 10101, 101, -8967, 42998, 15, 1033, 12998, 'es_portal' ],
      [ 'G12', 220, 299, 22001, 220, -2513, 9066, 257, 1487, 3566, 'es_portal' ],
      [ 'G16', 299, 220, 20101, 201, 14685, 9149, 186, 18685, 8149, 'es_portal' ],
      [ 'G21', 320, 399, 32001, 320, 27312, 27968, 362, 2312, 2968, 'es_portal' ],
      [ 'G25', 399, 320, 30101, 301, 28803, 21386, 327, 3803, 1386, 'es_portal' ],
    ],
  );
  recorder.check(
    'evidence.gates.directTobPortal1Set',
    'gates',
    '4 个 TOB type6→active ZP 直接 portal_1 门',
    gates36
      .filter((gate) => gate.directTobEvidence.matched)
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
    DIRECT_PORTAL1_GATE_SPECS.map((spec) => [
      spec.code,
      spec.zoneId,
      spec.destinationZoneId,
      spec.routeZpid,
      'portal_1',
      [spec.tobKey],
      'ge_portal',
      true,
    ]),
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
  const adjustedGates = gates36.filter((gate) => gate.triggerBoxAdjusted);
  recorder.check(
    'evidence.gates.clampOnlyG01',
    'gates',
    '仅 G01 trigger box 被 active world bounds 裁剪',
    {
      adjustedCodes: adjustedGates.map((gate) => gate.code),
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
    '36 门当前 visible=false 且 visibleInWorld=false',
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
    (gate) => (
      gate.resourceEvidenceClass
        === 'tob-type6-active-zp-direct-model-evidence'
    ),
  );
  const exactHeuristicGates = gates36.filter(
    (gate) => (
      gate.resourceEvidenceClass
        === 'web-exact-anchor-heuristic-no-direct-resource-binding'
    ),
  );
  const noResourceEvidenceGates = gates36.filter(
    (gate) => (
      gate.resourceEvidenceClass === 'no-direct-model-resource-binding'
    ),
  );
  const resourceClosureSummary = {
    currentWebVisibleAndRendered: {
      count: gates36.filter((gate) => gate.webCurrentRendered).length,
      ratio: '0/36',
      basis:
        '36 门 visible=false/visibleInWorld=false；17 区 resolvePortalRenderData 合计 0；preload/draw 同样先过滤。',
    },
    directTobType6ActiveZoningPointModelEvidence: {
      count: directResourceGates.length,
      ratio: '4/36',
      gateCodes: directResourceGates.map((gate) => gate.code),
      modelId: 'portal_1',
      currentWebModelMismatchCount:
        directResourceGates.filter((gate) => gate.directModelMismatch).length,
      basis:
        'TOB type6 id=3 与 noconvert id=3=portal_1.NIF；按当前 active ZP (ZoneID,ToZoneID,ZPID) join 至门，不使用 TOB 文件名归属。',
    },
    exactAnchorEsPortalHeuristic: {
      count: exactHeuristicGates.length,
      ratio: '6/36',
      gateCodes: exactHeuristicGates.map((gate) => gate.code),
      modelId: 'es_portal',
      basis:
        'worlds.js 依 preferred anchor 选择 es_portal；MySQL Portal 表无 NIF 字段，不是 TOB 直接 join。',
    },
    noDirectResourceBinding: {
      count: gates36.length - directResourceGates.length,
      ratio: '32/36',
      heuristicSubsetCount: exactHeuristicGates.length,
      noEvidenceSubsetCount: noResourceEvidenceGates.length,
      noEvidenceGateCodes: noResourceEvidenceGates.map((gate) => gate.code),
    },
    tobType6Excluded: {
      count: excludedType6Records.length,
      ratio: '6/10',
      boundary:
        '仅与旧 inactive ZoningPoint overlap 或落在 active ZoneData bounds；未命中 active ZP，不得外推为门模型绑定。',
    },
    runtimeTexturesAnimationsAuthority: {
      verifiedGateCount: 0,
      ratio: '0/36',
      boundary:
        '贴图/动画/粒子/权威碰撞/逐门 Event 与在线触发均未进行运行态验证。',
    },
  };
  recorder.check(
    'evidence.resourceClosure.summary',
    'closure',
    '四层口径严格分开：0 当前渲染 / 4 TOB 直接 / 6 锚点启发式 / 32 无直接绑定',
    {
      currentRendered: resourceClosureSummary.currentWebVisibleAndRendered
        .count,
      directTob: resourceClosureSummary
        .directTobType6ActiveZoningPointModelEvidence.count,
      exactHeuristic: resourceClosureSummary
        .exactAnchorEsPortalHeuristic.count,
      noDirect: resourceClosureSummary.noDirectResourceBinding.count,
      heuristicSubset: resourceClosureSummary.noDirectResourceBinding
        .heuristicSubsetCount,
      noEvidenceSubset: resourceClosureSummary.noDirectResourceBinding
        .noEvidenceSubsetCount,
      mismatchedDirectGates: resourceClosureSummary
        .directTobType6ActiveZoningPointModelEvidence
        .currentWebModelMismatchCount,
    },
    {
      currentRendered: 0,
      directTob: 4,
      exactHeuristic: 6,
      noDirect: 32,
      heuristicSubset: 6,
      noEvidenceSubset: 26,
      mismatchedDirectGates: 4,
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
    'evidence.web.portalAssetRuntimeIdentities',
    'web',
    '已接入模型包静态身份与归档边界',
    currentPortalAssets.runtimeModels.map((model) => [
      model.id,
      model.bytes,
      model.sha256,
      model.sourceEntryName,
      model.animationStatus,
      model.dynamicAnimationStatus,
      model.originalJoinStatus,
    ]),
    [
      [
        'es_portal',
        39_634,
        '532e0a3d65b2b7d72d4c08ba4a1584bc34c9a387d4dcf1e999ef7741ca9b5667',
        '/es_portal.NIF',
        'static-only',
        'unresolved',
        'not-evidenced',
      ],
      [
        'ge_portal',
        42_742,
        '8bb670d89a311a8f5a4ecc698969a20f129d9f874f423e551144468344c4d60c',
        '/ge_portal.NIF',
        'static-only',
        'unresolved',
        'not-evidenced',
      ],
    ],
  );
  recorder.check(
    'evidence.web.collisionAuthority',
    'web',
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
  recorder.check(
    'evidence.web.rendererFilters',
    'web',
    'renderData/preload/draw 三处均以 visible 标志先过滤',
    {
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
    { renderDataFilterLine: 3791, preloadFilterLine: 11823, drawFilterLine: 15006 },
  );

  const counts = {
    canonicalInputs: canonicalArtifacts.length,
    workspaceInputs: workspaceArtifacts.length,
    zonedFunctions: zonedFunctions.length,
    zonedTeleportCallEdges: teleportCallEdges.length,
    clientFunctions: clientFunctions.length,
    clientAnchors: clientAnchors.length,
    clientType6Calls: clientType6Calls.length,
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
    tobDirectPortal1Gates: directResourceGates.length,
    exactAnchorHeuristicGates: exactHeuristicGates.length,
    noDirectResourceBindingGates:
      gates36.length - directResourceGates.length,
    noResourceEvidenceGates: noResourceEvidenceGates.length,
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
        'canonical 二进制/数据库字节按 pin 校验；源码/导入元数据仅记录当前 working tree 观察快照，不宣称全局冻结。',
    },
    evidenceLevels: {
      A: 'canonical binary/MySQL bytes, hashes, ELF/PE anchors, raw TOB/Frm/Myd/NIF payload bytes',
      B: 'static joins and classifications over verified fingerprints',
      C: 'runtime client/zoned/DB/render/animation/collision/event behavior remains unobserved',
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
        },
        teleportCallEdges,
        teleportConstant,
        teleportFormula: {
          distance:
            'distance = number(radius, area) * 0.1',
          angle:
            'angleRadians = number(0, 628) * 0.1',
          position:
            '(x + distance*sin(angleRadians), y + distance*cos(angleRadians), z + 10)',
          boundary:
            '常量与调用/算术路径静态闭合；number() 的随机分布、调用频率与运行态触发未恢复。',
        },
      },
      client: {
        pe: {
          functions: clientFunctions,
          anchors: clientAnchors,
          calls: clientType6Calls,
        },
        type6ControlBoundary: {
          observed:
            'FUN_005834d0 的 type6 分支经 FUN_00584670 查询、FUN_00568290 加载、FUN_00584880 释放控制引用。',
          limitation:
            '只作为 TOB type6 控制路径证据；不宣称客户端粒子求值、动画播放或浏览器接线已经实现。',
        },
      },
    },
    tables: {
      mysql: mysqlShapeEvidence,
      portalAnchors,
      portalAnchorSemantics:
        'Portal.zoneID 是目的地锚点语义；anchor 仅用于静态资源/触发投影，不等同来源 gate 定义。',
      portalRadiusAreaCounts: {
        rowsWithRadius5Area15: portalRows.filter((row) => (
          row.radius === 5 && row.area === 15
        )).length,
        zeroRadiusRows: portalRows
          .filter((row) => row.radius === 0 && row.area === 0)
          .map((row) => row.portalID),
      },
      activeWorldBounds: activeZoneRowsWithBytes.map((row) => ({
        zoneId: row.zoneId,
        bounds: row.bounds,
        physicalIndex: row.physicalIndex,
        sourceOffset: row.sourceOffset,
        rawRecordSha256: row.rawRecordSha256,
      })),
      zoningPointRowsAvailable: zoningPointRows.length,
      activeZoningPointRowCount: activeZoningPointRows.length,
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
        '可见性仅按 appCulled 与 ancestorNocollision+NiGeomMorpherController 规则静态归类。',
        'bounds 为可见 shape 几何的 local/scene/web 投影；web=(x,z,-y)。',
        '粒子 sizes/rotations 数组只保留存在性/计数，不整对象序列化。',
        'NiPixelData 仅确认 144 B 前置 metadata 与后续 pixel bytes，不猜测其余未知字段。',
      ],
    },
    gates36: {
      sortingPolicy:
        'Enumerate 17 WORLDS in Map order, then sort by numeric (zoneId,destinationZoneId).',
      routeKindCounts,
      gates: gates36,
      resourceClosureSummary,
      currentWebRenderData: {
        perWorld: [...renderedPortalsByZone.entries()].map((
          [zoneId, ids],
        ) => ({ zoneId, visibleRenderCount: ids.size })),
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
        preloadFilterLine: 11823,
        drawFilterLine: 15006,
      },
      serverRoutes: {
        modelRoutePattern:
          '/^\\/api\\/portal-assets\\/meshes\\/(es_portal|ge_portal)\\.json$/i',
        textureRoutePattern:
          '/^\\/api\\/portal-assets\\/textures\\/((?:es|ge)_portal_0[01]\\.png)$/i',
        modelRouteLine: 814,
        textureRouteLine: 834,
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
        canOccupySourceLine: 968,
        boundary:
          'scene-collision 只产生诊断候选；canOccupy/moveWithCollision 未接入权威 NIF 碰撞。',
      },
      sourceAnchors,
    },
    implementationContract: {
      requiredStaticBehavior: [
        '保持 36 门稳定编号与 (zoneId,destinationZoneId) 数值排序；routeZpid 只能来自 active ZoningPoint join。',
        'TOB type6 仅在 server coords 命中 active ZoningPoint 后按 (ZoneID,ToZoneID,ZPID) 映射到门；不得按 TOB 文件名归属。',
        '4 个 portal_1 直接证据门与 6 个 exact-anchor es_portal 启发式门必须分开口径，32/36 无直接资源绑定不得抹平。',
        '当前 Web visible=false/visibleInWorld=false 导致 0/36 渲染；只允许 es_portal/ge_portal，三份归档模型不得宣称已接入。',
        '碰撞候选只保留 candidate-diagnostic-only；不得宣称权威碰撞、触发或逐门 Event 已闭合。',
        '动画/粒子/pixel payload 只作为静态归档解释，不得宣称浏览器已播放、解码或运行态验证。',
      ],
      prohibitedClaims: [
        '不得宣称 36 门都已有原版直接模型资源绑定。',
        '不得宣称 4 个 portal_1 门已在 Web 使用 portal_1 渲染或播放粒子。',
        '不得宣称 el_portal/ge_fire02/portal_1 已完成浏览器转换、贴图合成或动画接线。',
        '不得宣称当前 Web 有 6 或 36 个可见门；当前实际渲染为 0。',
        '不得宣称 scene-collision 候选、静态 bounds 或 noconvert 标记等价于运行态碰撞/在线 1:1。',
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
      'E141-C01',
      'zoned 读取 Portal 表、do_event_teleport 直接调用链与 0.1/10.0 偏移公式静态闭合；number() 随机分布与运行态触发保持开放。',
      [
        'evidence.elf.function.read_portal_table.sha256',
        'evidence.call.teleport.find_portal.target',
        'evidence.call.teleport.distance_number.target',
        'evidence.call.teleport.angle_number.target',
        'evidence.zoned.teleportConstant.values',
        'evidence.zoned.teleportFormula.samples',
      ],
    ),
    claim(
      'E141-C02',
      'Portal/ZoningPoint/ZoneData 三表固定记录宽度、六锚点与 17 active world bounds 已按原始字节闭合。',
      [
        'evidence.mysql.portal.shape',
        'evidence.mysql.zoningpoint.shape',
        'evidence.mysql.zonedata.shape',
        'evidence.portal.anchorSet',
        'evidence.zoneData.activeBounds',
      ],
    ),
    claim(
      'E141-C03',
      'TOB type6 经 client/20 投影与 active ZoningPoint containment 后，4 条直接映射到 4 个门及 portal_1.NIF；6 条排除。',
      [
        'evidence.tob.type6.count',
        'evidence.tob.type6.directMatches',
        'evidence.tob.type6.excluded',
        'evidence.tob.directoryCopiesIdentical',
      ],
    ),
    claim(
      'E141-C04',
      '36 门按 (zoneId,destinationZoneId) 排序，34 direct ZP + 2 combined、6 exact-anchor 启发式、G01 裁剪与 G11/G35 ticket 已闭合。',
      [
        'evidence.gates.sortedSequence',
        'evidence.gates.routeKindCounts',
        'evidence.gates.exactAnchorHeuristicSet',
        'evidence.gates.directTobPortal1Set',
        'evidence.gates.combinedZone',
        'evidence.gates.clampOnlyG01',
        'evidence.gates.ticketRequired',
      ],
    ),
    claim(
      'E141-C05',
      '当前 Web 36 门全部 visible=false/visibleInWorld=false，resolvePortalRenderData 合计 0；资源白名单仅 es_portal/ge_portal。',
      [
        'evidence.gates.webVisibilityFlags',
        'evidence.resourceClosure.summary',
        'evidence.web.portalAssetAllowlist',
        'evidence.web.rendererFilters',
        'evidence.web.renderData.zone120',
      ],
    ),
    claim(
      'E141-C06',
      '五份 NIF 的可见/碰撞候选、bounds、贴图绑定、keyframe/particle/GrowFade/NiPixelData 负载均保留静态证据；浏览器播放/解码开放。',
      [
        'evidence.nif.es_portal.parser',
        'evidence.nif.ge_portal.bounds',
        'evidence.nif.portal_1.particlePayloads',
        'evidence.nif.el_portal.pixelPayloads',
        'evidence.nif.ge_fire02.particlePayloads',
      ],
    ),
    claim(
      'E141-C07',
      'scene-collision 权威为 candidate-diagnostic-only；不接入 canOccupy/moveWithCollision，不宣称原权威碰撞或逐门 Event 已恢复。',
      [
        'evidence.web.collisionAuthority',
        'evidence.source.sceneCollision.authority.occurrences',
        'evidence.source.sceneCollision.boundary.occurrences',
        'evidence.source.worlds.authoritativeCanOccupy.occurrences',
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
    expectedWebModel: gate.webCurrentResolvedModelId,
    resourceEvidenceClass: gate.resourceEvidenceClass,
    directModelId: gate.directTobEvidence.modelId,
    rendered: gate.webCurrentRendered,
  }));
  const closureMatrix = {
    serverPortalReadAndTeleport: {
      status: 'closed-static',
      boundary:
        'Portal 表读取、find_spawn/find_portal/number/sin/cos/locate/gsend 调用与偏移公式闭合；RNG 分布和运行态触发开放。',
    },
    tobDirectModelBinding: {
      status: 'partial-static',
      directPortal1: 4,
      exactAnchorEsHeuristic: 6,
      noDirectBinding: 32,
      noEvidence: 26,
      boundary:
        '仅 4 门有 TOB type6 直接证据；6 门为锚点启发式，32/36 仍无直接模型资源绑定。',
    },
    gatesProjection: {
      status: 'closed-static',
      total: 36,
      directZoningPoint: 34,
      combinedZone: 2,
      clamped: 1,
      ticketRequired: 2,
      boundary:
        '36 门排序、direct/combined、6 锚点、G01 裁剪、G11/G35 ticket 均按当前源码与原始表投影。',
    },
    currentWebRendering: {
      status: 'closed-static-zero',
      visibleRenderCount: 0,
      total: 36,
      boundary:
        '36 门 visible/visibleInWorld 均为 false，17 区 renderData=0；该结论只描述当前 Web 接线。',
    },
    modelImportWiring: {
      status: 'partial-static',
      converted: ['es_portal', 'ge_portal'],
      archivedUnconverted: ['portal_1', 'el_portal', 'ge_fire02'],
      boundary:
        '仅 es_portal/ge_portal 转换与路由；三份归档 NIF 尚无浏览器模型包或播放接线。',
    },
    animationTextureParticles: {
      status: 'static-payload-only',
      browserRuntime: 'open',
      boundary:
        'keyframe/particle/GrowFade/NiPixelData 仅静态解析与摘要；未验证浏览器求值、解码、贴图合成或粒子播放。',
    },
    collisionTriggerEvent: {
      status: 'diagnostic-only',
      authority: SCENE_COLLISION_AUTHORITY,
      runtime: 'open',
      boundary:
        'NIF 候选仅诊断归类，scene-collision= candidate-diagnostic-only；未接入 canOccupy/权威碰撞、连续触发或逐门 Event。',
    },
    liveParity: {
      status: 'open',
      boundary:
        '未启动原客户端、zoned、数据库、服务、GUI 或网络会话，运行态 1:1 与浏览器验收保持开放。',
    },
  };
  const acceptanceVectors = {
    serverTeleportCallSites:
      resolvedEvidence.binaries.zoned.teleportCallEdges.map((entry) => [
        entry.id,
        entry.callSite,
        entry.target,
      ]),
    clientType6CallSites:
      resolvedEvidence.binaries.client.pe.calls.map((entry) => [
        entry.id,
        entry.callSite,
        entry.target,
      ]),
    portalAnchors: resolvedEvidence.tables.portalAnchors.map((row) => ({
      portalId: row.portalId,
      destinationZoneId: row.destinationZoneId,
      x: row.x,
      y: row.y,
      z: row.z,
      physicalIndex: row.physicalIndex,
    })),
    tobMatches: resolvedEvidence.tob.matchedRecords.map((record) => ({
      key: record.key,
      id: record.noconvert.id,
      file: record.noconvert.fileName,
      gates: record.matchedGates.map((entry) => entry.gateCode),
    })),
    tobExcluded: resolvedEvidence.tob.excludedRecords.map((record) => ({
      key: record.key,
      id: record.noconvert.id,
      oldZpids: record.oldZoningPointOverlaps.map((entry) => entry.zpid),
      nearestPortalId: record.nearestPortalAnchor.portalId,
      nearestPortalDistance: record.nearestPortalAnchor.distance,
    })),
    gates: gateSequence,
    resourceClosure: resolvedEvidence.gates36.resourceClosureSummary,
    nifModels: resolvedEvidence.nifs.models.map((model) => ({
      id: model.id,
      blocks: model.parser.blockCount,
      visibleShapes: model.visibility.visibleShapeCount,
      collisionCandidates: model.collisionCandidates.count,
      externalPngs: model.textures.externalPngs,
      embeddedPixelDataRefs: model.textures.embeddedPixelDataRefs,
      keyframes: model.payloads.keyframes.length,
      particleSystemControllers:
        model.payloads.particleSystemControllers.length,
      particleGrowFades: model.payloads.particleGrowFades.length,
      pixelData: model.payloads.pixelData.length,
    })),
    residualIds: resolvedEvidence.residuals.map((entry) => entry.id),
  };
  const counts = {
    canonicalInputs: resolvedEvidence.counts.canonicalInputs,
    workspaceInputs: resolvedEvidence.counts.workspaceInputs,
    portalAnchors: resolvedEvidence.counts.portalAnchors,
    activeWorlds: resolvedEvidence.counts.activeWorlds,
    tobType6Records: resolvedEvidence.counts.tobType6Records,
    tobDirectPortal1Gates: resolvedEvidence.counts.tobDirectPortal1Gates,
    exactAnchorHeuristicGates:
      resolvedEvidence.counts.exactAnchorHeuristicGates,
    noDirectResourceBindingGates:
      resolvedEvidence.counts.noDirectResourceBindingGates,
    noResourceEvidenceGates:
      resolvedEvidence.counts.noResourceEvidenceGates,
    nifModels: resolvedEvidence.counts.nifModels,
    gates: resolvedEvidence.counts.gates,
    currentWebRenderedGates:
      resolvedEvidence.counts.currentWebRenderedGates,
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
    {
      bytes: evidenceIdentity.bytes,
      lines: evidenceIdentity.lines,
      sha256: evidenceIdentity.sha256,
    },
    {
      bytes: evidenceIdentity.bytes,
      lines: evidenceIdentity.lines,
      sha256: evidenceIdentity.sha256,
    },
  );
  recorder.check(
    'contract.claimEvidenceReferences',
    'reference',
    '所有合同 claim 均指向存在的证据断言',
    unknownEvidenceReferences,
    [],
  );
  recorder.check(
    'contract.inputCounts',
    'scope',
    '输入集合规模',
    {
      canonical: counts.canonicalInputs,
      workspace: counts.workspaceInputs,
      tobDirectories: resolvedEvidence.inputs.tobDirectories.length,
    },
    { canonical: 17, workspace: 9, tobDirectories: 2 },
  );
  recorder.check(
    'contract.serverTeleportCallSites',
    'binary',
    'do_event_teleport 8 个直接调用边',
    acceptanceVectors.serverTeleportCallSites,
    [
      ['find_spawn', '0x081148a9', '0x08088454'],
      ['find_portal', '0x08114937', '0x080e6c24'],
      ['distance_number', '0x0811497b', '0x08064f94'],
      ['angle_number', '0x081149d6', '0x08064f94'],
      ['sin_plt', '0x081149fc', '0x08049a20'],
      ['cos_plt', '0x08114a3b', '0x0804a1c0'],
      ['locate_player_zoneid_area', '0x08114a8c', '0x081146e0'],
      ['gsend_up_leave_zone', '0x08114a9e', '0x080705ec'],
    ],
  );
  recorder.check(
    'contract.clientType6CallSites',
    'binary',
    '客户端 type6 三控制调用边',
    acceptanceVectors.clientType6CallSites,
    [
      ['type6.lookup', '0x00583a07', '0x00584670'],
      ['type6.load', '0x005847d5', '0x00568290'],
      ['type6.release', '0x005847e0', '0x00584880'],
    ],
  );
  recorder.check(
    'contract.portalAnchors',
    'portal',
    '六个 Portal 目的地锚点原始坐标/物理行',
    acceptanceVectors.portalAnchors,
    [
      { portalId: 10101, destinationZoneId: 101, x: -8967, y: 42998, z: 15, physicalIndex: 8 },
      { portalId: 12001, destinationZoneId: 120, x: -3048, y: 47858, z: 45, physicalIndex: 15 },
      { portalId: 20101, destinationZoneId: 201, x: 14685, y: 9149, z: 186, physicalIndex: 20 },
      { portalId: 22001, destinationZoneId: 220, x: -2513, y: 9066, z: 257, physicalIndex: 26 },
      { portalId: 30101, destinationZoneId: 301, x: 28803, y: 21386, z: 327, physicalIndex: 31 },
      { portalId: 32001, destinationZoneId: 320, x: 27312, y: 27968, z: 362, physicalIndex: 37 },
    ],
  );
  recorder.check(
    'contract.tobDirectMatches',
    'tob',
    '4 条直接 TOB→gate→portal_1 映射',
    acceptanceVectors.tobMatches,
    [
      { key: 'z103:411', id: 3, file: 'portal_1.NIF', gates: ['G09'] },
      { key: 'z203:28', id: 3, file: 'portal_1.NIF', gates: ['G15'] },
      { key: 'z203:453', id: 3, file: 'portal_1.NIF', gates: ['G19'] },
      { key: 'z303:75', id: 3, file: 'portal_1.NIF', gates: ['G24'] },
    ],
  );
  recorder.check(
    'contract.tobExcluded',
    'tob',
    '6 条排除记录及旧 ZP/最近 Portal 距离',
    acceptanceVectors.tobExcluded,
    EXCLUDED_TOB_SPECS.map((spec) => ({
      key: spec.key,
      id: spec.noconvertId,
      oldZpids: spec.oldZoningPointIds,
      nearestPortalId: spec.nearestPortalId,
      nearestPortalDistance: spec.nearestPortalDistance,
    })),
  );
  recorder.check(
    'contract.gates.codeSequence',
    'gates',
    'G01..G36 与 route 序列',
    acceptanceVectors.gates.map((gate) => [gate.code, gate.route]),
    [
      ['G01', '120->199'],
      ['G02', '121->131'],
      ['G03', '121->199'],
      ['G04', '122->199'],
      ['G05', '131->121'],
      ['G06', '199->120'],
      ['G07', '199->121'],
      ['G08', '199->122'],
      ['G09', '199->299'],
      ['G10', '199->499'],
      ['G11', '199->599'],
      ['G12', '220->299'],
      ['G13', '221->299'],
      ['G14', '222->299'],
      ['G15', '299->199'],
      ['G16', '299->220'],
      ['G17', '299->221'],
      ['G18', '299->222'],
      ['G19', '299->399'],
      ['G20', '299->499'],
      ['G21', '320->399'],
      ['G22', '321->399'],
      ['G23', '322->399'],
      ['G24', '399->299'],
      ['G25', '399->320'],
      ['G26', '399->321'],
      ['G27', '399->322'],
      ['G28', '399->499'],
      ['G29', '410->499'],
      ['G30', '499->199'],
      ['G31', '499->299'],
      ['G32', '499->399'],
      ['G33', '499->410'],
      ['G34', '520->599'],
      ['G35', '599->199'],
      ['G36', '599->520'],
    ],
  );
  recorder.check(
    'contract.resourceClosureMatrix',
    'closure',
    '模型资源绑定四层口径',
    {
      currentWebRendered: counts.currentWebRenderedGates,
      directPortal1: counts.tobDirectPortal1Gates,
      exactAnchorHeuristic: counts.exactAnchorHeuristicGates,
      noDirectBinding:
        counts.noDirectResourceBindingGates,
      noEvidence: counts.noResourceEvidenceGates,
      mismatchedDirectWebModels: resolvedEvidence.gates36.gates
        .filter((gate) => gate.directModelMismatch).length,
    },
    {
      currentWebRendered: 0,
      directPortal1: 4,
      exactAnchorHeuristic: 6,
      noDirectBinding: 32,
      noEvidence: 26,
      mismatchedDirectWebModels: 4,
    },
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
      allGatesHidden: resolvedEvidence.gates36.gates.every((gate) => (
        gate.visible === false
        && gate.visibleInWorld === false
        && gate.webCurrentRendered === false
      )),
    },
    {
      total: 0,
      perWorldCounts: Array.from({ length: 17 }, () => 0),
      allGatesHidden: true,
    },
  );
  recorder.check(
    'contract.webAssetWiring',
    'web',
    '当前模型/贴图白名单与三个归档未转换模型',
    {
      allowlist:
        resolvedEvidence.web.portalAssets.allowlistedModelIds,
      converted:
        resolvedEvidence.web.importer.convertedModelIds,
      archived:
        resolvedEvidence.web.importer.archivedUnconvertedModelIds,
      textureFiles: resolvedEvidence.web.portalAssets.runtimeTextures
        .map((texture) => texture.fileName),
    },
    {
      allowlist: ['es_portal', 'ge_portal'],
      converted: ['es_portal', 'ge_portal'],
      archived: ['portal_1', 'el_portal', 'ge_fire02'],
      textureFiles: [
        'es_portal_00.png',
        'es_portal_01.png',
        'ge_portal_00.png',
        'ge_portal_01.png',
      ],
    },
  );
  recorder.check(
    'contract.nifPayloadMatrix',
    'nif',
    '五 NIF 静态负载类型计数',
    acceptanceVectors.nifModels,
    [
      {
        id: 'es_portal',
        blocks: 37,
        visibleShapes: 2,
        collisionCandidates: 4,
        externalPngs: ['es_portal_00.png', 'es_portal_01.png'],
        embeddedPixelDataRefs: [],
        keyframes: 1,
        particleSystemControllers: 0,
        particleGrowFades: 0,
        pixelData: 0,
      },
      {
        id: 'ge_portal',
        blocks: 128,
        visibleShapes: 2,
        collisionCandidates: 34,
        externalPngs: ['ge_portal_00.png', 'ge_portal_01.png'],
        embeddedPixelDataRefs: [],
        keyframes: 0,
        particleSystemControllers: 0,
        particleGrowFades: 0,
        pixelData: 0,
      },
      {
        id: 'portal_1',
        blocks: 24,
        visibleShapes: 2,
        collisionCandidates: 1,
        externalPngs: ['portal_1_00.png'],
        embeddedPixelDataRefs: [],
        keyframes: 0,
        particleSystemControllers: 1,
        particleGrowFades: 1,
        pixelData: 0,
      },
      {
        id: 'el_portal',
        blocks: 259,
        visibleShapes: 2,
        collisionCandidates: 3,
        externalPngs: ['el_portal_00.png'],
        embeddedPixelDataRefs: [18, 20],
        keyframes: 0,
        particleSystemControllers: 0,
        particleGrowFades: 0,
        pixelData: 2,
      },
      {
        id: 'ge_fire02',
        blocks: 54,
        visibleShapes: 4,
        collisionCandidates: 1,
        externalPngs: [
          'ge_fire02_00.png',
          'ge_fire02_01.png',
          'ge_fire02_02.png',
        ],
        embeddedPixelDataRefs: [],
        keyframes: 0,
        particleSystemControllers: 3,
        particleGrowFades: 3,
        pixelData: 0,
      },
    ],
  );
  recorder.check(
    'contract.collisionAuthority',
    'collision',
    '碰撞权威边界',
    {
      authority: SCENE_COLLISION_AUTHORITY,
      authoritativeBlockingApplied:
        SCENE_COLLISION_CANDIDATE_INDEX_POLICY
          .authoritativeBlockingApplied,
      canOccupySourceLine: resolvedEvidence.web.collision.canOccupySourceLine,
    },
    {
      authority: 'candidate-diagnostic-only',
      authoritativeBlockingApplied: false,
      canOccupySourceLine: 968,
    },
  );
  recorder.check(
    'contract.residuals',
    'residuals',
    'E141-R01..R05 具名残余保持 open',
    resolvedEvidence.residuals.map((entry) => [entry.id, entry.status]),
    [
      ['E141-R01', 'open'],
      ['E141-R02', 'open'],
      ['E141-R03', 'open'],
      ['E141-R04', 'open'],
      ['E141-R05', 'open'],
    ],
  );
  recorder.check(
    'contract.closureMatrix',
    'closure',
    '总闭环矩阵状态分层',
    {
      serverPortalReadAndTeleport:
        closureMatrix.serverPortalReadAndTeleport.status,
      tobDirectModelBinding: closureMatrix.tobDirectModelBinding.status,
      gatesProjection: closureMatrix.gatesProjection.status,
      currentWebRendering: closureMatrix.currentWebRendering.status,
      modelImportWiring: closureMatrix.modelImportWiring.status,
      animationTextureParticles:
        closureMatrix.animationTextureParticles.status,
      collisionTriggerEvent: closureMatrix.collisionTriggerEvent.status,
      liveParity: closureMatrix.liveParity.status,
    },
    {
      serverPortalReadAndTeleport: 'closed-static',
      tobDirectModelBinding: 'partial-static',
      gatesProjection: 'closed-static',
      currentWebRendering: 'closed-static-zero',
      modelImportWiring: 'partial-static',
      animationTextureParticles: 'static-payload-only',
      collisionTriggerEvent: 'diagnostic-only',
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
        'canonical 输入身份、ELF/PE 函数与锚点、8 条服务端 teleport 直接调用和偏移公式',
        'Portal/ZoningPoint/ZoneData 三表形状、6 anchors、17 active world bounds',
        '双 TOB 目录一致性与 10 条 type6 的 active ZP 映射/排除',
        '36 门稳定排序、routeKind、34 direct ZP + 2 combined、6 exact-anchor、G01 clamp、G11/G35 ticket',
        '当前 Web visible 过滤、0/36 renderData、资源白名单与未转换模型边界',
        '五 NIF 可见性/碰撞候选/bounds 与 keyframe/particle/pixel 静态负载摘要',
        'scene-collision candidate-diagnostic-only 边界',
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

  add('# E141 Portal 36 门逐门资源绑定静态闭环');
  add('');
  add('> [!warning] 证据边界');
  add(`> **${STATIC_ONLY_PHRASE}**。本轮仅静态读取已归档字节与当前 working tree 源码；未启动原客户端、zoned、数据库、GUI、服务或网络会话，也未修改产品代码、资源、Git 或共享索引。`);
  add('');
  add(`- 轮次：\`${ROUND.round}\` / 日期：\`${ROUND.date}\` / Issue：\`#${ROUND.issue}\` / 路线：\`${ROUND.routeKey}\``);
  add(`- 证据根：\`${ROUND.timestamp}\`，\`staticOnly=true\`，\`runtimeClaim=false\`。`);
  add(`- 断言：原始证据 \`${evidence.summary.assertions}/${evidence.summary.assertions}\`，合同 \`${contract.summary.assertions}/${contract.summary.assertions}\`，失败 \`0\`。`);
  add(`- 源码输入仅代表 \`observed-current-working-tree\`，\`claimedGloballyFrozen=false\`。`);
  add('');
  add('## 1. 结论口径');
  add('');
  add('- 当前 Web 实际可见/渲染门：**`0/36`**；36 门均为 `visible=false`、`visibleInWorld=false`，`resolvePortalRenderData` 17 区合计 `0`。');
  add('- TOB `type6` + active `ZoningPoint` 直接资源证据：**`4/36 -> portal_1.NIF`**，对应 `G09/G15/G19/G24`，但当前 Web 仍均误标 `ge_portal`。');
  add('- 仅 Web exact-anchor 的 `es_portal` 启发式：**`6/36`**，不是 TOB 直接 join。');
  add('- 无直接模型资源绑定：**`32/36`**（其中 6 门为上述启发式，26 门无模型资源证据）。');
  add('- Web 导入/白名单仅接入 `es_portal`、`ge_portal`；`portal_1`、`el_portal`、`ge_fire02` 仅归档，尚未转换或播放动画/粒子。');
  add('');
  add('| 闭环层 | 状态 | 边界 |');
  add('| --- | --- | --- |');
  for (const [key, entry] of Object.entries(contract.closureMatrix)) {
    add(`| \`${key}\` | \`${entry.status}\` | ${markdownCell(entry.boundary ?? entry.reason ?? '明细见证据 JSON')} |`);
  }
  add('');
  add('## 2. 二进制静态链');
  add('');
  add('- `zoned` 的 `read_portal_table` 与 `do_event_teleport` 函数边界、8 条直接调用及常量 `0x081606c0 = {0.1f, 10.0f}` 均按字节校验。');
  add('- 公式：`d=number(radius,area)*0.1`，`angle=number(0,628)*0.1`，落点 `(x+d*sin(angle), y+d*cos(angle), z+10)`。');
  add('- `number()` 的随机分布、调用时机、事件触发与实际运行态落点未被观测。');
  add('');
  add('| 函数 | 地址 | 字节 | SHA-256 |');
  add('| --- | ---: | ---: | --- |');
  for (const entry of evidence.binaries.zoned.elf.functions) {
    add(`| \`${entry.name}\` | \`${entry.address}\` | ${entry.size} | \`${entry.sha256}\` |`);
  }
  add('');
  add('| Teleport 直接调用 | call site | target |');
  add('| --- | --- | --- |');
  for (const entry of evidence.binaries.zoned.teleportCallEdges) {
    add(`| ${entry.id} | \`${entry.callSite}\` | \`${entry.target}\` |`);
  }
  add('');
  add('- 客户端 `FUN_005834d0` type6 分支只作为控制路径证据：`FUN_00584670` 查询、`FUN_00568290` 加载、`FUN_00584880` 释放；不外推为粒子求值或动画播放。');
  add('');
  add('| 客户端函数 | 地址 | 字节 | SHA-256 |');
  add('| --- | ---: | ---: | --- |');
  for (const entry of evidence.binaries.client.pe.functions) {
    add(`| \`${entry.name}\` | \`${entry.address}\` | ${entry.size} | \`${entry.sha256}\` |`);
  }
  add('');
  add('## 3. MySQL 表、Portal 锚点与 active world bounds');
  add('');
  add('| 表 | recordLength | 物理行 | active 行 | 列 | active byte |');
  add('| --- | ---: | ---: | ---: | ---: | --- |');
  for (const table of evidence.tables.mysql) {
    add(`| \`${table.name}\` | ${table.recordLength} | ${table.physicalRowCount} | ${table.activeRowCount} | ${table.columnCount} | \`${table.activeStateBytes.map((value) => hex(value, 2)).join(', ')}\` |`);
  }
  add('');
  add('| Portal | 目的地 Zone | x | y | z | radius/area | 物理行 |');
  add('| ---: | ---: | ---: | ---: | ---: | --- | ---: |');
  for (const row of evidence.tables.portalAnchors) {
    add(`| ${row.portalId} | ${row.destinationZoneId} | ${row.x} | ${row.y} | ${row.z} | ${row.radius}/${row.area} | ${row.physicalIndex} |`);
  }
  add('');
  add('- `Portal` 42 行中 41 行为 `radius=5/area=15`，唯一零值哨兵为 Portal `100`；`zoneID` 保持目的地锚点语义。');
  add('- 17 个 active world 的 ZoneData bounds 与 `WORLDS` 键集合逐项一致；详细原始记录哈希见 `original-evidence.json`。');
  add('');
  add('## 4. 36 门逐门投影');
  add('');
  add(`- routeKind：\`${Object.entries(evidence.gates36.routeKindCounts).map(([key, value]) => `${key}=${value}`).join(', ')}\`。`);
  add('- 34 门为 direct ZoningPoint（`routeZpid != null`）；`G29 410→499`、`G33 499→410` 为 combined zone 且 `routeZpid=null`。');
  add('- 仅 `G01` 的 local trigger box 被边界裁剪为 `[511.75,0]..[579.9,104]`；仅 `G11`（item `2031`）与 `G35`（item `2030`）要求 disappear ticket。');
  add('');
  add('| 门 | Route | Kind | ZPID | 当前 Web 模型 | 渲染 | TOB 直接模型 | 资源证据类 | Anchor | 裁剪/Ticket |');
  add('| --- | --- | --- | ---: | --- | --- | --- | --- | --- | --- |');
  for (const gate of evidence.gates36.gates) {
    const notes = [
      gate.triggerBoxAdjusted ? 'clamp' : null,
      gate.routeTicketRequired ? `ticket:${gate.routeTicket.needItemId}` : null,
    ].filter(Boolean).join(' / ') || '—';
    add(`| \`${gate.code}\` | ${gate.zoneId}→${gate.destinationZoneId} | ${gate.routeKind} | ${gate.routeZpid ?? '—'} | \`${gate.webCurrentResolvedModelId}\` | ${gate.webCurrentRendered ? 'yes' : 'no'} | ${gate.directTobEvidence.modelId ? `\`${gate.directTobEvidence.modelId}\`` : '—'} | \`${gate.resourceEvidenceClass}\` | ${gate.exactAnchor ? `\`${gate.anchorPortalId}\`` : '—'} | ${notes} |`);
  }
  add('');
  add('### 4.1 资源闭环分层');
  add('');
  add('| 口径 | 数量 | 门/说明 |');
  add('| --- | ---: | --- |');
  add(`| 当前 Web visible+rendered | ${resource.currentWebVisibleAndRendered.count}/36 | ${markdownCell(resource.currentWebVisibleAndRendered.basis)} |`);
  add(`| TOB type6+active ZP 直接证据 | ${resource.directTobType6ActiveZoningPointModelEvidence.count}/36 | 门：${resource.directTobType6ActiveZoningPointModelEvidence.gateCodes.join(', ')}；模型 \`portal_1\`；与当前 Web 不符 ${resource.directTobType6ActiveZoningPointModelEvidence.currentWebModelMismatchCount} 门 |`);
  add(`| exact-anchor `+`es_portal`+` 启发式 | ${resource.exactAnchorEsPortalHeuristic.count}/36 | 门：${resource.exactAnchorEsPortalHeuristic.gateCodes.join(', ')}；来源为 \`web-replica-temporary\` |`);
  add(`| 无直接模型资源绑定 | ${resource.noDirectResourceBinding.count}/36 | 其中启发式 ${resource.noDirectResourceBinding.heuristicSubsetCount} 门、无证据 ${resource.noDirectResourceBinding.noEvidenceSubsetCount} 门 |`);
  add(`| TOB type6 排除 | ${resource.tobType6Excluded.count}/10 | ${markdownCell(resource.tobType6Excluded.boundary)} |`);
  add(`| 运行态贴图/动画/权威碰撞/逐门 Event | ${resource.runtimeTexturesAnimationsAuthority.verifiedGateCount}/36 | ${markdownCell(resource.runtimeTexturesAnimationsAuthority.boundary)} |`);
  add('');
  add('## 5. TOB type6 动态匹配与排除');
  add('');
  add('- `map/tob` 与 `zone/info` 各 39 个文件、462,560 B、14,455 条记录；排序文件名后原字节拼接 SHA-256 均为 `053fa24191f64dccdb2e414756b3629643ce9bf39d38fabf418d11a3207a1ae4`。');
  add('- 投影：`server=(clientX/20, clientY/20)`；仅按当前 active `ZoningPoint` 的 AABB containment，再以 `(ZoneID,ToZoneID,ZPID)` join 当前门；不使用 TOB 文件名归属。');
  add('');
  add('| TOB | typeId → noconvert | server x,y | active ZP | 门 | 分类 | 旧 ZP 重叠 | 最近 Portal / 距离 |');
  add('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const record of evidence.tob.type6Records) {
    const matches = record.matchedGates.map((entry) => entry.gateCode).join(', ') || '—';
    const active = record.activeZoningPointMatches.length
      ? record.activeZoningPointMatches.map((entry) => `ZPID${entry.zpid}`).join(', ')
      : '—';
    const old = record.oldZoningPointOverlaps.map((entry) => entry.zpid).join(', ') || '—';
    add(`| \`${record.key}\` | ${record.typeId} → \`${record.noconvert.fileName}\` | ${roundNumber(record.server.x, 6)}, ${roundNumber(record.server.y, 6)} | ${active} | ${matches} | \`${record.classification}\` | ${old} | Portal ${record.nearestPortalAnchor.portalId} / ${record.nearestPortalAnchor.distance} |`);
  }
  add('');
  add('- 4 条直接匹配均映射到 `noconvert.id=3` 的 `portal_1.NIF`；6 条排除记录虽可能与旧 inactive ZoningPoint 或 active world bounds 重叠，但未命中 active ZP，故不产生门资源绑定。');
  add('');
  add('## 6. 五份 NIF 静态解析与负载');
  add('');
  add('| NIF | blocks | 可见 shape | 碰撞候选 | 外部 PNG | 内嵌 NiPixelData | 负载 |');
  add('| --- | ---: | --- | --- | --- | --- | --- |');
  for (const model of evidence.nifs.models) {
    const payloadNotes = [
      model.payloads.keyframes.length ? `keyframe×${model.payloads.keyframes.length}` : null,
      model.payloads.particleSystemControllers.length
        ? `particle×${model.payloads.particleSystemControllers.length}`
        : null,
      model.payloads.particleGrowFades.length
        ? `growfade×${model.payloads.particleGrowFades.length}`
        : null,
      model.payloads.pixelData.length
        ? `NiPixelData×${model.payloads.pixelData.length}`
        : null,
    ].filter(Boolean).join(', ') || '—';
    add(`| \`${model.id}\` | ${model.parser.blockCount} | blocks ${model.visibility.visibleShapeBlockIndexes.join(', ')} | ${model.collisionCandidates.count} 个 / ${model.collisionCandidates.triangleCount} tri / ${model.collisionCandidates.vertexCount} vert | ${model.textures.externalPngs.join(', ') || '—'} | ${model.textures.embeddedPixelDataRefs.join(', ') || '—'} | ${payloadNotes} |`);
  }
  add('');
  add('| NIF | local min..max | scene min..max | web=(x,z,-y) min..max |');
  add('| --- | --- | --- | --- |');
  for (const model of evidence.nifs.models) {
    const formatBounds = (bounds) => `[${bounds.min.join(', ')}]..[${bounds.max.join(', ')}]`;
    add(`| \`${model.id}\` | ${formatBounds(model.bounds.local)} | ${formatBounds(model.bounds.scene)} | ${formatBounds(model.bounds.web)} |`);
  }
  add('');
  add('- `es_portal`：`NiKeyframeData` 4 rotation keys（t=0/3/6/9）+ 271 translation keys（t=0..9，值恒定）+ 0 scale keys；单次消费 4,436 B。');
  add('- `portal_1`：`NiRotatingParticles` radius `13.5`、active `1279`；controller 指向 block17，GrowFade block18 指向 controller17；`sizes/rotations` 数组只记录存在性。');
  add('- `el_portal`：39 个 morph shape 因 ancestor nocollision + `NiGeomMorpherController` 排除；block18/20 为 21,996 B `NiPixelData`（144 B metadata + 21,852 B pixels，8 mip，4 bpp，32×128），block17/19 为内嵌贴图源。');
  add('- `ge_fire02`：三组粒子 radius/active 为 `10/5`、`50/38`、`150/16`，对应 controller/GrowFade blocks `23/24`、`35/36`、`47/48`。');
  add('- 所有 NIF 碰撞候选均仅按 `describeEnvironmentShapeCollision` 诊断归类；不得把候选数当权威碰撞 shape 数。');
  add('');
  add('## 7. 当前 Web 接线边界');
  add('');
  add('- 资源白名单：`es_portal`、`ge_portal`；四张运行贴图：`es_portal_00/01.png`、`ge_portal_00/01.png`。');
  add('- `getPortalAssetModel("portal_1" | "el_portal" | "ge_fire02") === null`；导入器只把 `es_portal/ge_portal` 转换进 models，其余三份 NIF 仅归档。');
  add('- 服务端模型路由仅接受 `es_portal|ge_portal`，贴图路由仅接受 `(es|ge)_portal_0[01].png`。');
  add('- `worlds.js:556` 用 exact anchor 选择 `es_portal`，否则 `ge_portal`；`worlds.js:580` 固定 `visible=false`；`world-renderer.js:3791/11823/15006` 三处均先过滤 `visible/visibleInWorld`。');
  add('- `scene-collision.js` 权威为 `candidate-diagnostic-only`；`canOccupy` 位于 `worlds.js:968`，未接入该诊断候选索引。');
  add('');
  add('## 8. 具名残余');
  add('');
  add('| 残余 | 状态 | 责任路线 | 内容 |');
  add('| --- | --- | --- | --- |');
  for (const residual of evidence.residuals) {
    add(`| \`${residual.id}\` | \`${residual.status}\` | \`${residual.owner}\` | ${markdownCell(residual.detail)} |`);
  }
  add('');
  add('## 9. 复算与精确集合门禁');
  add('');
  add('- `--write` 写四件 exact-set 后 live 重算并逐字节读回；`--verify` 与无参运行只读重算。');
  add('- manifest 自排除且不含自身 hash；额外项、缺项、目录、非普通文件与 symlink/junction 均拒绝。');
  add('');
  add('```powershell');
  add(`node ${SCRIPT_RELATIVE_PATH} --write`);
  add(`node ${SCRIPT_RELATIVE_PATH} --verify`);
  add('node --test gayax-web/test/e141-portal-gate-resource-binding-closure.test.js');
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

export async function verifyPortalGateResourceBindingArtifacts({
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

export async function writePortalGateResourceBindingArtifacts({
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

export function parsePortalGateResourceBindingCliArgs(argv = []) {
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
    '  --write   write the exact four-file E141 artifact set, then live-recompute and byte-verify it',
    '  --verify  live-recompute and byte-verify the exact four-file artifact set',
    '  --help    show this help without loading project inputs',
    '',
    'No arguments: readback-only live verification, identical to --verify.',
    '',
  ].join('\n');
}

export async function runPortalGateResourceBindingCli(
  argv = [],
  {
    outputDirectory = OUTPUT_DIRECTORY,
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parsePortalGateResourceBindingCliArgs(argv);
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
      ? await writePortalGateResourceBindingArtifacts({ outputDirectory })
      : await verifyPortalGateResourceBindingArtifacts({ outputDirectory });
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
  const result = await runPortalGateResourceBindingCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
