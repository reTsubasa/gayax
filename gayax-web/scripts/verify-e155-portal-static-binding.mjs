#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  collectSceneLods,
  parseNif,
} from '../src/nif-format.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  describeEnvironmentShapeCollision,
} from '../src/environment-mesh.js';
import {
  PORTAL_ASSET_MODEL_IDS,
  getPortalAssetModel,
} from '../src/portal-assets.js';
import {
  WORLDS,
} from '../src/worlds.js';
import {
  portalModelUrl,
  resolvePortalModelId,
  resolvePortalRenderData,
} from '../public/world-renderer.js';
import {
  ALL_GATE_CODES,
  CURRENT_WEB_PORTAL_CAPABILITIES,
  DEPENDENCY_CHAIN_IDS,
  DIRECT_GATE_CODES,
  E155_ARTIFACT_NAMES,
  E155_CONTRACT_SCHEMA,
  E155_DATE,
  E155_DECISION_TABLE_SCHEMA,
  E155_GATE_SPECS,
  E155_GATE_SPECS_BY_CODE,
  E155_GENERATED_AT,
  E155_ISSUE,
  E155_MANIFEST_SCHEMA,
  E155_OUTPUT_DIRECTORY_RELATIVE,
  E155_REPORT_SCHEMA,
  E155_RESIDUAL_IDS,
  E155_RESIDUAL_SPECS,
  E155_ROUND,
  E155_STATIC_ONLY_PHRASE,
  E155_WORK_ITEM,
  HEURISTIC_GATE_CODES,
  NO_EVIDENCE_GATE_CODES,
  assertPortalEvidenceSeparation,
  assertPortalStaticContract,
  assertPortalStaticDecisionTable,
  buildGateResidualIds,
  canonicalJson,
  evaluatePortalWebApplyGate,
} from '../public/rf-e155-portal-static-binding-contract.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

export const WORK_ITEM = E155_WORK_ITEM;
export const ISSUE = E155_ISSUE;
export const ROUND_INDEX = E155_ROUND;
export const ROUND_DATE = E155_DATE;
export const FIXED_TIMESTAMP = E155_GENERATED_AT;
export const STATUS =
  'static-portal-binding-reconciled-web-blocked-runtime-open';

export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e155-portal-static-binding.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/e155-portal-static-binding.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-131-RR-06-RR-07-E155-Portal逐门静态模型绑定与可见性门闭环.md';
export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e155-portal-static-binding-contract',
);

export const ARTIFACT_NAMES = E155_ARTIFACT_NAMES;
export const REPORT_NAME = 'report.md';
export const CONTRACT_NAME = 'contract.json';
export const DECISION_TABLE_NAME = 'decision-table.json';
export const MANIFEST_NAME = 'manifest.json';

const sha256 = (value) =>
  createHash('sha256').update(value).digest('hex');

const INPUT_SPECS = Object.freeze([
  {
    key: 'e145Evidence',
    role: 'E145 archived original evidence',
    relativePath:
      'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/original-evidence.json',
    bytes: 873_040,
    sha256:
      '4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732',
  },
  {
    key: 'e145Contract',
    role: 'E145 archived closure contract',
    relativePath:
      'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/closure-contract.json',
    bytes: 78_495,
    sha256:
      '5c64f67025f07c1d1fc3dfade09d99558a49c442c65e15ba2f42dc08f8e46d0a',
  },
  {
    key: 'e141Evidence',
    role: 'E141 resource binding evidence',
    relativePath:
      'gayax-web/output/reverse-e141-portal-gates-resource-binding-closure/original-evidence.json',
    bytes: 485_522,
    sha256:
      'e48233592a2b9733ffe68a9a45d8a9eaa9011572abdd988ec090637b09a4f4f9',
  },
  {
    key: 'e138Contract',
    role: 'E138 Portal anchor and eventmsg contract',
    relativePath:
      'gayax-web/output/reverse-e138-portal-event-create-location-closure/closure-contract.json',
    bytes: 28_301,
    sha256:
      'ecb69a6385e67b3f5ed6b01d340b89ea3ce1807608267e3ccbd510720d2e33d5',
  },
  {
    key: 'e134Contract',
    role: 'E134 tickets and combined-zone contract',
    relativePath:
      'gayax-web/output/reverse-e134-portal-tickets-combined/portal-tickets-combined-contract.json',
    bytes: 57_242,
    sha256:
      '4b21080714f2f9256fc2f048fa111a6f3b0dc519b07217e2c2a5f69d9ef944c7',
  },
  {
    key: 'e135Contract',
    role: 'E135 active-17 ownership implementation contract',
    relativePath:
      'gayax-web/output/reverse-e135-zone-ownership-closure/implementation-contract.json',
    bytes: 35_490,
    sha256:
      'c8a01a3ab271cf8f999df116649fd82138c5450ec91865955639318c42bf751f',
  },
  {
    key: 'e94EventContract',
    role: 'E94 dynamic scene and Event table contract',
    relativePath:
      'gayax-web/output/reverse-e94-dynamic-scene-doors/event-contract.json',
    bytes: 25_964,
    sha256:
      'be254dfba68bfb8ecc0738139082658fc733df1698f162aaff054b8a6fcfdf39',
  },
  {
    key: 'e107DoorCallgraph',
    role: 'E107 door state callgraph contract',
    relativePath:
      'gayax-web/output/reverse-e107-door-linkmob-event/door-linkmob-callgraph-contract.json',
    bytes: 11_377,
    sha256:
      '55af4df51c2b299ffc079ed3caef52545e292e3d454d02014c655fd6449b99d4',
  },
  {
    key: 'e112DoorData',
    role: 'E112 door state and client request data contract',
    relativePath:
      'gayax-web/output/reverse-e112-camera-door-linkmob/door-linkmob-data-contract.json',
    bytes: 55_488,
    sha256:
      'f0342eddc6798b2c26261c48152853bcc05e237e31abb31a630a724c4630d7fa',
  },
  {
    key: 'worldsSource',
    role: 'current Web portal gate builder',
    relativePath: 'gayax-web/src/worlds.js',
    bytes: 33_415,
    sha256:
      '288502ee34d2eac170999119912fb8b82a0570202926bb350325cc479d4adc2a',
  },
  {
    key: 'rendererSource',
    role: 'current Web portal renderer',
    relativePath: 'gayax-web/public/world-renderer.js',
    bytes: 561_013,
    sha256:
      '1f6fb8c03a24afb35e70c5ee78b76020dc9d2ccb0d6dcaa1d404ff2450b15fb0',
  },
  {
    key: 'portalAssetsSource',
    role: 'current Web portal asset allowlist',
    relativePath: 'gayax-web/src/portal-assets.js',
    bytes: 3_427,
    sha256:
      '4e3ca41c757ba6be67499fef8aece374c859a614caea4bfcf46707ae077e8569',
  },
  {
    key: 'serverSource',
    role: 'current Web portal routes',
    relativePath: 'gayax-web/src/server.js',
    bytes: 65_960,
    sha256:
      '4d8eb355d2107647f6fc6cae18c985bf72fe0118e4ecd10d0d1b64a718c5ff0f',
  },
  {
    key: 'portalImporterSource',
    role: 'current Web portal importer',
    relativePath: 'gayax-web/scripts/import-gayax-portal-assets.js',
    bytes: 36_262,
    sha256:
      'afe156ee98a0f6ee4737b83a63c46970c81d1ee05aed93163a44528638b72aa1',
  },
  {
    key: 'sceneCollisionSource',
    role: 'current Web diagnostic collision authority',
    relativePath: 'gayax-web/src/scene-collision.js',
    bytes: 35_985,
    sha256:
      '8fe24a1e98fed61c283adddf6ca8edf620ec0d5b2a569af644fdb9f635e2394a',
  },
  {
    key: 'environmentMeshSource',
    role: 'current Web NIF visibility and collision classifier',
    relativePath: 'gayax-web/src/environment-mesh.js',
    bytes: 36_679,
    sha256:
      '13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe',
  },
  {
    key: 'portalManifest',
    role: 'archived portal asset manifest',
    relativePath: 'gayax-web/imports/gayax-portal-assets.json',
    bytes: 43_625,
    sha256:
      '982b6b307203117c282a343eae28415a142c453b57caac4955d51fc57b2922e6',
  },
  {
    key: 'portal1Nif',
    role: 'archived portal_1 NIF',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/nif/portal_1.nif',
    bytes: 582_544,
    sha256:
      '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
  },
  {
    key: 'portal1Png',
    role: 'archived portal_1 texture',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/png/portal_1_00.png',
    bytes: 6_368,
    sha256:
      'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
  },
  {
    key: 'esPortalNif',
    role: 'archived es_portal NIF',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/nif/es_portal.nif',
    bytes: 40_269,
    sha256:
      '32ed1cf7827a486f59218b07852802a37b51b2df6dcf618dd2a235c6d410c65b',
  },
  {
    key: 'gePortalNif',
    role: 'archived ge_portal NIF',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/nif/ge_portal.nif',
    bytes: 44_966,
    sha256:
      '4da70fa3443fe5818e191b32a3dbc526f318ccf49ec202db4792282fdcf6ae61',
  },
  {
    key: 'elPortalNif',
    role: 'archived el_portal NIF',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/nif/el_portal.nif',
    bytes: 139_726,
    sha256:
      'bb4224e30388243a9d031444a8d5e130779012dfd17fc0c3e5e1204780971243',
  },
  {
    key: 'geFire02Nif',
    role: 'archived ge_fire02 NIF',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/nif/ge_fire02.nif',
    bytes: 66_848,
    sha256:
      '42738c25d9a24eea8fdb6008ede0eea8512a93d612421dae6730eaf618fe020d',
  },
  {
    key: 'esPortalPackage',
    role: 'current Web es_portal package',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/models/es_portal.json',
    bytes: 39_634,
    sha256:
      '532e0a3d65b2b7d72d4c08ba4a1584bc34c9a387d4dcf1e999ef7741ca9b5667',
  },
  {
    key: 'gePortalPackage',
    role: 'current Web ge_portal package',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/models/ge_portal.json',
    bytes: 42_742,
    sha256:
      '8bb670d89a311a8f5a4ecc698969a20f129d9f874f423e551144468344c4d60c',
  },
  {
    key: 'esPortal00Png',
    role: 'es_portal texture 00',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/png/es_portal_00.png',
    bytes: 33_000,
    sha256:
      '597d9689b906601f57bbe198236c0db4bdcd1c5fae5303af304cad3b3682263e',
  },
  {
    key: 'esPortal01Png',
    role: 'es_portal texture 01',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/png/es_portal_01.png',
    bytes: 5_488,
    sha256:
      'd47b2014e09f4acf83d4c058cc19b84d56e0a7dc68a5e65b56644c3748f835bd',
  },
  {
    key: 'gePortal00Png',
    role: 'ge_portal texture 00',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/png/ge_portal_00.png',
    bytes: 5_738,
    sha256:
      'f8c7550875d2ed122b1869dce905b2cb012d8dd51c0b31f8b7eedc678919d0dc',
  },
  {
    key: 'gePortal01Png',
    role: 'ge_portal texture 01',
    relativePath:
      'gayax-web/imports/gayax-portal-assets/source/png/ge_portal_01.png',
    bytes: 5_738,
    sha256:
      'e99c1df3d00e6c2e157a2dff85234c5feebf6156f25b2cc55550d2006c9bf052',
  },
  {
    key: 'tobZ103',
    role: 'client TOB z103 records',
    relativePath:
      'gayax-web/imports/gayax-client/map/tob/z103.tob',
    bytes: 26_432,
    sha256:
      'da8b6fbdea0a202ba30622d7b4848e1d939398e399b69d4004673d4654643f09',
  },
  {
    key: 'tobZ203',
    role: 'client TOB z203 records',
    relativePath:
      'gayax-web/imports/gayax-client/map/tob/z203.tob',
    bytes: 20_448,
    sha256:
      '0886d7310126369a23712104d76bb1b95c6fa596e05b3ecbee8d0d5848218531',
  },
  {
    key: 'tobZ303',
    role: 'client TOB z303 records',
    relativePath:
      'gayax-web/imports/gayax-client/map/tob/z303.tob',
    bytes: 12_896,
    sha256:
      '8398010e58fa74fe2a44eb91e1f88738b7407aacadb5e7d0708203784f042420',
  },
]);

export const INPUT_PINS = Object.freeze(
  INPUT_SPECS.map((spec) =>
    Object.freeze({
      ...spec,
      path: path.join(repoRoot, spec.relativePath),
    }),
  ),
);

const TOB_RECORD_BYTES = 32;
const DIRECT_TOB_FILE_KEYS = Object.freeze({
  z103: 'tobZ103',
  z203: 'tobZ203',
  z303: 'tobZ303',
});

const EXPECTED_NIF_FACTS = Object.freeze({
  portal_1: Object.freeze({
    appCulledCount: 0,
    blockCount: 24,
    collisionBlockIndexes: [8],
    collisionTriangleCount: 2,
    particleShapeBlockIndexes: [16],
    renderableShapeBlockIndexes: [],
    shapeBlockIndexes: [8, 16],
    texturedShapeBlockIndexes: [16],
    textureFileNames: ['portal_1_00.png'],
  }),
  es_portal: Object.freeze({
    appCulledCount: 4,
    blockCount: 37,
    collisionBlockIndexes: [25, 29, 32, 35],
    collisionTriangleCount: 160,
    particleShapeBlockIndexes: [],
    renderableShapeBlockIndexes: [9, 17],
    shapeBlockIndexes: [9, 17, 25, 29, 32, 35],
    texturedShapeBlockIndexes: [9, 17],
    textureFileNames: ['es_portal_00.png', 'es_portal_01.png'],
  }),
  ge_portal: Object.freeze({
    appCulledCount: 34,
    blockCount: 128,
    collisionBlockIndexes: [
      26, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69,
      72, 75, 78, 81, 84, 87, 90, 93, 96, 99, 102, 105, 108, 111,
      114, 117, 120, 123, 126,
    ],
    collisionTriangleCount: 76,
    particleShapeBlockIndexes: [],
    renderableShapeBlockIndexes: [7, 18],
    shapeBlockIndexes: [
      7, 18, 26, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63,
      66, 69, 72, 75, 78, 81, 84, 87, 90, 93, 96, 99, 102, 105,
      108, 111, 114, 117, 120, 123, 126,
    ],
    texturedShapeBlockIndexes: [7, 18],
    textureFileNames: ['ge_portal_00.png', 'ge_portal_01.png'],
  }),
  el_portal: Object.freeze({
    appCulledCount: 1,
    blockCount: 259,
    collisionBlockIndexes: [4, 11, 14],
    collisionTriangleCount: 574,
    particleShapeBlockIndexes: [],
    renderableShapeBlockIndexes: [4, 11],
    shapeBlockIndexes: [
      4, 11, 14, 27, 33, 39, 45, 51, 57, 63, 69, 75, 81, 87, 93,
      99, 105, 111, 117, 123, 129, 135, 141, 147, 153, 159, 165,
      171, 177, 183, 189, 195, 201, 207, 213, 219, 225, 231, 237,
      243, 249, 255,
    ],
    texturedShapeBlockIndexes: [
      4, 11, 14, 27, 33, 39, 45, 51, 57, 63, 69, 75, 81, 87, 93,
      99, 105, 111, 117, 123, 129, 135, 141, 147, 153, 159, 165,
      171, 177, 183, 189, 195, 201, 207, 213, 219, 225, 231, 237,
      243, 249, 255,
    ],
    textureFileNames: ['el_portal_00.png', null, null],
  }),
  ge_fire02: Object.freeze({
    appCulledCount: 0,
    blockCount: 54,
    collisionBlockIndexes: [14],
    collisionTriangleCount: 4,
    particleShapeBlockIndexes: [22, 34, 46],
    renderableShapeBlockIndexes: [],
    shapeBlockIndexes: [14, 22, 34, 46],
    texturedShapeBlockIndexes: [22, 34, 46],
    textureFileNames: [
      'ge_fire02_00.png',
      'ge_fire02_01.png',
      'ge_fire02_02.png',
    ],
  }),
});

const NIF_BYTES_KEYS = Object.freeze({
  portal_1: 'portal1Nif',
  es_portal: 'esPortalNif',
  ge_portal: 'gePortalNif',
  el_portal: 'elPortalNif',
  ge_fire02: 'geFire02Nif',
});

export function stableJson(value, spacing = 2) {
  const normalized = normalizeJsonValue(value);
  return spacing === 0
    ? JSON.stringify(normalized)
    : JSON.stringify(normalized, null, spacing);
}

function normalizeJsonValue(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => normalizeJsonValue(entry));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .filter((key) => value[key] !== undefined)
        .map((key) => [key, normalizeJsonValue(value[key])]),
    );
  }
  return value;
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function assertRegularFile(filePath, label) {
  const stat = fs.lstatSync(filePath);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`E155_INPUT_NOT_REGULAR_FILE:${label}`);
  }
  return stat;
}

function loadPinnedInputs() {
  const buffers = new Map();
  const results = [];
  for (const pin of INPUT_PINS) {
    assertRegularFile(pin.path, pin.relativePath);
    const buffer = fs.readFileSync(pin.path);
    if (buffer.length !== pin.bytes) {
      throw new Error(
        `E155_INPUT_BYTE_LENGTH_MISMATCH:${pin.relativePath}:${buffer.length}:${pin.bytes}`,
      );
    }
    const digest = sha256(buffer);
    if (digest !== pin.sha256) {
      throw new Error(
        `E155_INPUT_SHA256_MISMATCH:${pin.relativePath}:${digest}:${pin.sha256}`,
      );
    }
    buffers.set(pin.key, buffer);
    results.push({
      key: pin.key,
      relativePath: pin.relativePath,
      role: pin.role,
      bytes: buffer.length,
      sha256: digest,
    });
  }
  return { buffers, results };
}

function parseJsonBuffer(buffer, label) {
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw new Error(
      `E155_INPUT_JSON_INVALID:${label}:${error?.message ?? String(error)}`,
    );
  }
}

function buildLayering(e145Evidence, e141Evidence) {
  const e145Counts = e145Evidence.counts;
  const e145Layers = e145Evidence.gates36.resourceClosureSummary;
  const e141Layers = e141Evidence.gates36.resourceClosureSummary;
  if (
    e145Counts.directStaticBindingGates !== 4
    || e145Counts.heuristicExactAnchorGates !== 6
    || e145Counts.noEvidenceSubsetGates !== 26
    || e145Counts.unclosedDirectBindingGates !== 32
    || e145Layers.directStaticBinding.gateCodes.join(',')
      !== DIRECT_GATE_CODES.join(',')
    || e145Layers.heuristicExactAnchor.gateCodes.join(',')
      !== HEURISTIC_GATE_CODES.join(',')
    || e145Layers.noEvidenceSubset.gateCodes.join(',')
      !== NO_EVIDENCE_GATE_CODES.join(',')
    || e141Layers.directTobType6ActiveZoningPointModelEvidence.count !== 4
    || e141Layers.exactAnchorEsPortalHeuristic.count !== 6
    || e141Layers.noDirectResourceBinding.noEvidenceSubsetCount !== 26
  ) {
    throw new Error('E155_UPSTREAM_RESOURCE_LAYERING_MISMATCH');
  }
  return {
    direct: {
      count: 4,
      gateCodes: [...DIRECT_GATE_CODES],
      modelId: 'portal_1',
    },
    heuristic: {
      candidateModelId: 'es_portal',
      count: 6,
      gateCodes: [...HEURISTIC_GATE_CODES],
      subsetOfUnclosedDirect: true,
    },
    noEvidence: {
      count: 26,
      gateCodes: [...NO_EVIDENCE_GATE_CODES],
      subsetOfUnclosedDirect: true,
    },
    unclosedDirect: {
      containsHeuristicCount: 6,
      containsNoEvidenceCount: 26,
      count: 32,
    },
  };
}

function buildTobDirectEvidence(buffers, e145Evidence) {
  const matchedByKey = new Map(
    e145Evidence.tob.matchedRecords.map((record) => [record.key, record]),
  );
  if (
    e145Evidence.tob.type6Records.length !== 10
    || e145Evidence.tob.excludedRecords.length !== 6
    || matchedByKey.size !== 4
  ) {
    throw new Error('E155_E145_TOB_CENSUS_MISMATCH');
  }

  const records = [];
  for (const spec of E155_GATE_SPECS.filter(
    (entry) => entry.bindingClass === 'direct',
  )) {
    const direct = E145_DIRECT_BINDINGS[spec.code];
    const fileName = `${direct.tobKey.split(':')[0]}.tob`;
    const fileKey = DIRECT_TOB_FILE_KEYS[direct.tobKey.split(':')[0]];
    const fileBuffer = buffers.get(fileKey);
    const offset = direct.recordIndex * TOB_RECORD_BYTES;
    if (offset + TOB_RECORD_BYTES > fileBuffer.length) {
      throw new Error(`E155_TOB_RECORD_OUT_OF_RANGE:${spec.code}`);
    }
    const recordBuffer = fileBuffer.subarray(
      offset,
      offset + TOB_RECORD_BYTES,
    );
    const rawRecordSha256 = sha256(recordBuffer);
    const type = recordBuffer.readUInt32LE(0);
    const typeId = recordBuffer.readUInt16LE(4);
    const flags = recordBuffer.readUInt16LE(6);
    const matched = matchedByKey.get(direct.tobKey);
    const gateMatch = matched?.matchedGates?.[0];
    if (
      rawRecordSha256 !== direct.rawRecordSha256
      || type !== 6
      || typeId !== 3
      || flags !== 0
      || matched?.rawRecordSha256 !== direct.rawRecordSha256
      || matched?.sourceFile !== fileName
      || matched?.fileRecordIndex !== direct.recordIndex
      || gateMatch?.gateCode !== spec.code
      || gateMatch?.routeZpid !== spec.routeZpid
      || matched?.activeZoningPointMatches?.[0]?.physicalIndex
        !== direct.activeZoningPointPhysicalIndex
      || matched?.noconvert?.id !== 3
      || matched?.noconvert?.fileName !== 'portal_1.NIF'
    ) {
      throw new Error(`E155_TOB_DIRECT_RECORD_MISMATCH:${spec.code}`);
    }
    records.push({
      activeZoningPointPhysicalIndex:
        direct.activeZoningPointPhysicalIndex,
      activeZpid: spec.routeZpid,
      flags,
      gateCode: spec.code,
      noconvertFileName: 'portal_1.NIF',
      noconvertId: 3,
      rawRecordSha256,
      recordIndex: direct.recordIndex,
      sourceFile: fileName,
      type,
      typeId,
      tobKey: direct.tobKey,
    });
  }

  const fileSpecs = [
    ['z103', 'tobZ103', 'z103.tob', 826],
    ['z203', 'tobZ203', 'z203.tob', 639],
    ['z303', 'tobZ303', 'z303.tob', 403],
  ];
  const files = fileSpecs.map(([key, pinKey, fileName, recordCount]) => {
    const buffer = buffers.get(pinKey);
    if (buffer.length !== recordCount * TOB_RECORD_BYTES) {
      throw new Error(`E155_TOB_RECORD_GRID_MISMATCH:${fileName}`);
    }
    return {
      fileName,
      key,
      recordBytes: TOB_RECORD_BYTES,
      recordCount,
      sha256: sha256(buffer),
    };
  });
  return {
    excludedRecords: e145Evidence.tob.excludedRecords.length,
    files,
    records,
    totalType6Records: e145Evidence.tob.type6Records.length,
  };
}

const E145_DIRECT_BINDINGS = Object.freeze({
  G09: Object.freeze({
    activeZoningPointPhysicalIndex: 42,
    rawRecordSha256:
      'ea90a17082017c7c96bf4cf6afe8e2d4a512fd871c56f0ee09eb9d1e67684f14',
    recordIndex: 411,
    tobKey: 'z103:411',
  }),
  G15: Object.freeze({
    activeZoningPointPhysicalIndex: 43,
    rawRecordSha256:
      'ea7e5731dff600c54dbace57a8a5f87b7a7dabdb0721e81976074f149f56f3cd',
    recordIndex: 28,
    tobKey: 'z203:28',
  }),
  G19: Object.freeze({
    activeZoningPointPhysicalIndex: 48,
    rawRecordSha256:
      'ebdf4e105b4e399e62209266c33caab4fe07f41ef0c9dba0e3870d4d2dd29050',
    recordIndex: 453,
    tobKey: 'z203:453',
  }),
  G24: Object.freeze({
    activeZoningPointPhysicalIndex: 49,
    rawRecordSha256:
      '0a4d2dd87f57d680fb4433163d10ff127caa9c1934ee88aa21028fcc7e71b7e4',
    recordIndex: 75,
    tobKey: 'z303:75',
  }),
});

function buildNifModel(id, buffer) {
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
  const shapes = [
    ...new Map(
      collectSceneLods(parsed)
        .flatMap((lod) => lod.shapes)
        .map((shape) => [shape.blockIndex, shape]),
    ).values(),
  ].sort((left, right) => left.blockIndex - right.blockIndex);
  const classifications = shapes.map((shape) => ({
    collision: describeEnvironmentShapeCollision(shape),
    shape,
  }));
  const collisionShapes = classifications.filter(
    ({ collision, shape }) =>
      collision.collisionEligible && shape.geometry.triangleCount > 0,
  );
  const particleShapes = shapes.filter(
    (shape) => shape.geometry.particleSystem,
  );
  const textureFileNames = parsed.sourceTextures.map((source) => {
    if (!source.sourceFileName) return null;
    return source.sourceFileName
      .replaceAll('\\', '/')
      .split('/')
      .pop()
      .replace(/\.[^.]+$/u, '.png')
      .toLowerCase();
  });
  const texturedShapeBlockIndexes = shapes
    .filter((shape) => (shape.textureInfo?.slots?.length ?? 0) > 0)
    .map((shape) => shape.blockIndex);
  const renderableShapeBlockIndexes = shapes
    .filter((shape) => (
      shape.geometry.triangleCount > 0
      && !shape.geometry.particleSystem
      && shape.textureInfo?.base?.source
      && shape.textureInfo?.base?.file?.pngFileName
    ))
    .map((shape) => shape.blockIndex);
  return {
    appCulledCount: classifications.filter(
      ({ collision }) => collision.appCulled,
    ).length,
    blockCount: parsed.blocks.length,
    bytes: buffer.length,
    collisionCandidates: {
      authority: 'candidate-diagnostic-only',
      blockIndexes: collisionShapes.map(({ shape }) => shape.blockIndex),
      count: collisionShapes.length,
      triangleCount: collisionShapes.reduce(
        (sum, { shape }) => sum + shape.geometry.triangleCount,
        0,
      ),
    },
    id,
    particleShapeBlockIndexes: particleShapes.map(
      (shape) => shape.blockIndex,
    ),
    particleSystems: particleShapes.map((shape) => ({
      activeParticleCount:
        shape.geometry.particleSystem.activeParticleCount,
      kind: shape.geometry.particleSystem.kind,
      particleRadius: shape.geometry.particleSystem.particleRadius,
      shapeBlockIndex: shape.blockIndex,
      slotCount: shape.geometry.vertexCount,
    })),
    renderableShapeBlockIndexes,
    shapeBlockIndexes: shapes.map((shape) => shape.blockIndex),
    sha256: sha256(buffer),
    textureFileNames,
    texturedShapeBlockIndexes,
  };
}

function buildNifEvidence(buffers) {
  const models = {};
  for (const [id, pinKey] of Object.entries(NIF_BYTES_KEYS)) {
    models[id] = buildNifModel(id, buffers.get(pinKey));
  }
  const portal1 = models.portal_1;
  const portal1Particles = portal1.particleSystems[0];
  if (!portal1Particles) {
    throw new Error('E155_PORTAL1_PARTICLE_SYSTEM_MISSING');
  }
  const portal1Archive = {
    bytes: portal1.bytes,
    collisionCandidates: portal1.collisionCandidates,
    id: 'portal_1',
    parser: {
      blockCount: portal1.blockCount,
      particleShapeBlockIndexes: portal1.particleShapeBlockIndexes,
      shapeBlockIndexes: portal1.shapeBlockIndexes,
      textureFileNames: portal1.textureFileNames,
    },
    particles: {
      activeParticleCount: portal1Particles.activeParticleCount,
      kind: portal1Particles.kind,
      particleRadius: portal1Particles.particleRadius,
      shapeBlockIndex: portal1Particles.shapeBlockIndex,
      slotCount: portal1Particles.slotCount,
    },
    sha256: portal1.sha256,
    staticRenderablePrimitiveCount:
      portal1.renderableShapeBlockIndexes.length,
    texture: {
      bytes: buffers.get('portal1Png').length,
      fileName: 'portal_1_00.png',
      sha256: sha256(buffers.get('portal1Png')),
    },
    webConversion: null,
  };
  return {
    models,
    portal1Archive,
  };
}

function extractQuotedModelIds(block) {
  return [...block.matchAll(/\bid:\s*'([^']+)'/gu)].map((match) => match[1]);
}

function buildCurrentWebCapabilities(buffers, portalManifest) {
  const importerSource = buffers.get('portalImporterSource').toString('utf8');
  const importerBlock = importerSource.match(
    /const modelSpecs = \[([\s\S]*?)\n\];/u,
  )?.[1];
  if (!importerBlock) {
    throw new Error('E155_IMPORTER_MODEL_SPECS_BLOCK_MISSING');
  }
  const importerModelIds = extractQuotedModelIds(importerBlock);
  const manifestModelIds = portalManifest.models.map((model) => model.id);
  const manifestTextureNames = portalManifest.textures.map(
    (texture) => texture.fileName,
  );
  const capabilities = {
    allowlistedModelIds: [...PORTAL_ASSET_MODEL_IDS],
    importerModelIds,
    convertedModelIds: manifestModelIds,
    modelRouteModelIds: ['es_portal', 'ge_portal'],
    textureRouteFileNames: manifestTextureNames,
    runtimePackageModelIds: manifestModelIds,
    runtimeVisibilityObservedGateCodes: [],
  };
  const allowlistModel = getPortalAssetModel('portal_1');
  if (
    allowlistModel !== null
    || getPortalAssetModel('es_portal') === null
    || getPortalAssetModel('ge_portal') === null
  ) {
    throw new Error('E155_PORTAL_ASSET_ALLOWLIST_RUNTIME_MISMATCH');
  }
  if (
    canonicalJson(capabilities)
    !== canonicalJson(CURRENT_WEB_PORTAL_CAPABILITIES)
  ) {
    throw new Error('E155_CURRENT_WEB_CAPABILITIES_DRIFT');
  }
  let portalModelUrlAccepted = true;
  try {
    portalModelUrl('portal_1');
  } catch {
    portalModelUrlAccepted = false;
  }
  if (portalModelUrlAccepted) {
    throw new Error('E155_PORTAL_MODEL_URL_UNEXPECTEDLY_ACCEPTED_PORTAL1');
  }

  return {
    capabilities,
    portalModelUrlAccepted,
  };
}

function buildCurrentWebProjection(buffers, capabilities, portalModelUrlAccepted) {
  const worldsSource = buffers.get('worldsSource').toString('utf8');
  const rendererSource = buffers.get('rendererSource').toString('utf8');
  const serverSource = buffers.get('serverSource').toString('utf8');
  const filter = 'portal?.visible !== false && portal?.visibleInWorld !== false';
  const filterOccurrences = rendererSource.split(filter).length - 1;
  const anchors = {
    modelIdSource:
      "if (/^(?:es|ge)_portal$/.test(explicit)) {\n    return explicit;\n  }\n  return portal?.exactAnchor ? 'es_portal' : 'ge_portal';",
    modelSelection:
      "const modelAssetId = usesRealAnchor ? 'es_portal' : 'ge_portal';",
    routeZpid: 'routeZpid: neighbor.direction.zpid ?? null,',
    visibleFalse: '      visible: false,',
    visibleInWorldFalse: '      visibleInWorld: false,',
    modelRoute:
      '/^\\/api\\/portal-assets\\/meshes\\/(es_portal|ge_portal)\\.json$/i.exec(route)',
    textureRoute:
      '/^\\/api\\/portal-assets\\/textures\\/((?:es|ge)_portal_0[01]\\.png)$/i.exec(route)',
  };
  if (
    !worldsSource.includes(anchors.modelSelection)
    || !worldsSource.includes(anchors.routeZpid)
    || !worldsSource.includes(anchors.visibleFalse)
    || !worldsSource.includes(anchors.visibleInWorldFalse)
    || !rendererSource.includes(anchors.modelIdSource)
    || filterOccurrences !== 3
    || !serverSource.includes(anchors.modelRoute)
    || !serverSource.includes(anchors.textureRoute)
  ) {
    throw new Error('E155_CURRENT_WEB_SOURCE_ANCHOR_DRIFT');
  }

  const liveGates = [];
  const perWorld = [];
  let renderDataCount = 0;
  for (const world of WORLDS.values()) {
    const renderData = resolvePortalRenderData(world);
    renderDataCount += renderData.length;
    perWorld.push({
      renderDataCount: renderData.length,
      zoneId: String(world.id),
    });
    for (const portal of world.portals ?? []) {
      liveGates.push({
        anchorPortalId: portal.anchorPortalId ?? null,
        destinationZoneId: Number(portal.destinationZoneId),
        gateId: portal.id,
        modelAssetId: portal.modelAssetId,
        rendered: renderData.some((entry) => entry.id === portal.id),
        resolvedModelId: resolvePortalModelId(portal),
        routeCombinedZoneMapping: Boolean(
          portal.routeCombinedZoneMapping,
        ),
        routeDirectionId: portal.routeDirectionId,
        routeKind: portal.routeKind,
        routeZpid: portal.routeZpid ?? null,
        visible: portal.visible,
        visibleInWorld: portal.visibleInWorld,
        zoneId: Number(world.id),
      });
    }
  }
  liveGates.sort((left, right) => (
    left.zoneId - right.zoneId
    || left.destinationZoneId - right.destinationZoneId
  ));

  const resolvedModelCounts = { es_portal: 0, ge_portal: 0 };
  for (const gate of liveGates) {
    if (gate.resolvedModelId in resolvedModelCounts) {
      resolvedModelCounts[gate.resolvedModelId] += 1;
    }
  }
  const liveByKey = new Map(
    liveGates.map((gate) => [
      `${gate.zoneId}|${gate.destinationZoneId}|${gate.routeZpid ?? 'null'}`,
      gate,
    ]),
  );
  const orderedLiveGates = E155_GATE_SPECS.map((spec) => {
    const key =
      `${spec.zoneId}|${spec.destinationZoneId}|${spec.routeZpid ?? 'null'}`;
    const live = liveByKey.get(key);
    if (!live) {
      throw new Error(`E155_LIVE_GATE_MISSING:${spec.code}:${key}`);
    }
    if (
      live.gateId !== spec.gateId
      || live.routeKind !== spec.routeKind
      || live.routeDirectionId !== spec.routeDirectionId
      || live.routeCombinedZoneMapping !== spec.routeCombinedZoneMapping
      || live.anchorPortalId !== spec.anchorPortalId
      || live.resolvedModelId !== spec.currentWebModelId
      || live.visible !== false
      || live.visibleInWorld !== false
      || live.rendered !== false
    ) {
      throw new Error(`E155_LIVE_GATE_PROJECTION_MISMATCH:${spec.code}`);
    }
    return { ...live, code: spec.code };
  });
  if (
    WORLDS.size !== 17
    || liveGates.length !== 36
    || renderDataCount !== 0
    || resolvedModelCounts.es_portal !== 6
    || resolvedModelCounts.ge_portal !== 30
  ) {
    throw new Error('E155_CURRENT_WEB_PROJECTION_COUNTS_MISMATCH');
  }
  const projection = {
    activeWorlds: WORLDS.size,
    directCurrentModelMismatchCount: DIRECT_GATE_CODES.length,
    filter,
    filterOccurrences,
    modelIdSource:
      'explicit es/ge modelAssetId else exactAnchor ? es_portal : ge_portal',
    portalCount: liveGates.length,
    renderDataCount,
    renderedGates: liveGates.filter((gate) => gate.rendered).length,
    resolvedModelCounts,
    routeZpidSource: 'neighbor.direction.zpid ?? null',
    visibleGates: liveGates.filter((gate) => gate.visible).length,
    visibleInWorldGates: liveGates.filter(
      (gate) => gate.visibleInWorld,
    ).length,
  };
  return {
    capabilities,
    orderedLiveGates,
    perWorld,
    portalModelUrlAccepted,
    projection,
  };
}

function buildEvidenceSeparation() {
  return {
    collision: {
      nifCandidateAuthority: 'candidate-diagnostic-only',
      nifCandidateAuthoritativeBlockingApplied: false,
      triggerBoxIsNotOriginalSpatialTree: true,
      webCanOccupyIntegrated: false,
    },
    doorState: {
      clientRequestOpcode: '0x8002',
      equivalentToPortalVisibility: false,
      ownerEvidenceIds: ['E107', 'E112'],
      scope: 'door-state-and-client-request-only',
      serverState: 'spawn+0x170',
    },
    event: {
      e94EventTableRows: 0,
      e94SpawnGroupEventIdZeroRows: 32069,
      eventMsgQueueIsNotE94EventTable: true,
      genericEventMsgStaticChainOnly: true,
      perGateBindingObserved: false,
    },
    morphProjection: {
      morphExcludedRuntimeInferenceAllowed: false,
      originalRuntimeVisibility: null,
    },
    portalVisibility: {
      currentWebFilterCannotProveOriginal: true,
      observed: null,
      source: 'portal-nif-m-appculled-propagate-frame-state',
      staticFlagsInferenceAllowed: false,
    },
  };
}

function buildDependencyChain() {
  const stageSpecs = [
    {
      id: DEPENDENCY_CHAIN_IDS[0],
      title: '原版 Zone loader 与 TOB type6 记录',
      status: 'static-partial-direct-four',
      evidence:
        'z103:411 / z203:28 / z203:453 / z303:75 四个 type6 32 B 记录与 E145 原始 SHA 回读一致。',
      runtimeClosed: false,
    },
    {
      id: DEPENDENCY_CHAIN_IDS[1],
      title: '服务端 active ZoningPoint AABB 与门 join',
      status: 'static-partial-direct-four',
      evidence:
        '按 (ZoneID,ToZoneID,ZPID) 命中 active ZP 42/43/48/49，不按 TOB 文件名归属；其余 32 门未闭合。',
      runtimeClosed: false,
    },
    {
      id: DEPENDENCY_CHAIN_IDS[2],
      title: 'noconvert id 3 → portal_1.NIF 与 portal_1_00.png',
      status: 'static-archive-complete-conversion-open',
      evidence:
        'portal_1 582,544 B、24 blocks、shapes 8/16、粒子槽 8060/活跃 1279；当前 Web 未转换、未白名单、无路由。',
      runtimeClosed: false,
    },
    {
      id: DEPENDENCY_CHAIN_IDS[3],
      title: 'NiAVObject flags / m_bAppCulled / propagate 静态链',
      status: 'static-binary-closed-runtime-open',
      evidence:
        '13 read / 44 or / 37 word clear / 5 byte clear / 7 byte write；不能推出逐门逐帧可见性。',
      runtimeClosed: false,
    },
    {
      id: DEPENDENCY_CHAIN_IDS[4],
      title: '原版对象实例与逐帧可见/动画/碰撞/Event 状态',
      status: 'runtime-open',
      evidence:
        '36/36 门 observed=null；door state、Event 表、碰撞候选和 Portal 渲染可见性严格分离。',
      runtimeClosed: false,
    },
    {
      id: DEPENDENCY_CHAIN_IDS[5],
      title: 'Web resolvePortalRenderData / 资产白名单 / HTTP 路由',
      status: 'current-web-disabled-and-blocked',
      evidence:
        '当前 36 门 visible=false/visibleInWorld=false、renderData=0、6 es + 30 ge；portal_1 接线失败即阻断。',
      runtimeClosed: false,
    },
  ];
  return stageSpecs;
}

function buildDecisionTable({
  e145Evidence,
  orderedLiveGates,
  tobDirectEvidence,
  projection,
}) {
  const e145ByCode = new Map(
    e145Evidence.gates36.gates.map((gate) => [gate.code, gate]),
  );
  const liveByCode = new Map(
    orderedLiveGates.map((gate) => [gate.code, gate]),
  );
  const counts = {
    activeWorlds: 17,
    currentWebEsPortalGates: 6,
    currentWebGePortalGates: 30,
    currentWebRenderedGates: 0,
    currentWebVisibleGates: 0,
    directCurrentWebMismatchGates: 4,
    directDeterminateGates: 4,
    gates: 36,
    heuristicUnconfirmedGates: 6,
    noEvidenceUnboundGates: 26,
    residuals: 7,
    runtimeClaimedClosedGates: 0,
    runtimeVisibilityObservedGates: 0,
    unclosedDirectGates: 32,
  };
  const gates = E155_GATE_SPECS.map((spec) => {
    const upstream = e145ByCode.get(spec.code);
    const live = liveByCode.get(spec.code);
    if (!upstream || !live) {
      throw new Error(`E155_GATE_SOURCE_MISSING:${spec.code}`);
    }
    if (
      upstream.zoneId !== spec.zoneId
      || upstream.destinationZoneId !== spec.destinationZoneId
      || upstream.routeZpid !== spec.routeZpid
      || upstream.resourceBindingClass !== spec.bindingClass
      || upstream.webCurrentResolvedModelId !== spec.currentWebModelId
    ) {
      throw new Error(`E155_E145_GATE_MISMATCH:${spec.code}`);
    }
    let directEvidence = null;
    let heuristicEvidence = null;
    let modelSelection;
    if (spec.bindingClass === 'direct') {
      const directRecord = tobDirectEvidence.records.find(
        (record) => record.gateCode === spec.code,
      );
      if (!directRecord) {
        throw new Error(`E155_DIRECT_RECORD_MISSING:${spec.code}`);
      }
      directEvidence = {
        activeZoningPointPhysicalIndex:
          directRecord.activeZoningPointPhysicalIndex,
        activeZpid: directRecord.activeZpid,
        directModelId: 'portal_1',
        flags: directRecord.flags,
        noconvertFileName: directRecord.noconvertFileName,
        noconvertId: directRecord.noconvertId,
        rawRecordSha256: directRecord.rawRecordSha256,
        recordIndex: directRecord.recordIndex,
        sourceFile: directRecord.sourceFile,
        tobKey: directRecord.tobKey,
        type: directRecord.type,
        typeId: directRecord.typeId,
      };
      modelSelection = {
        appliedModelId: null,
        candidateModelId: null,
        currentWebMismatch: true,
        currentWebModelId: live.resolvedModelId,
        currentWebSelectionStatus: 'wrong-must-not-apply',
        directEvidence,
        heuristicEvidence: null,
        promotableToDirect: false,
        selectedModelId: 'portal_1',
        status: 'determinate-static-model',
        webApplyAllowed: false,
      };
    } else if (spec.bindingClass === 'heuristic') {
      const upstreamHeuristic = upstream.exactAnchorHeuristic;
      if (!upstreamHeuristic) {
        throw new Error(`E155_HEURISTIC_EVIDENCE_MISSING:${spec.code}`);
      }
      heuristicEvidence = {
        anchorPortalCoordinates:
          cloneJson(upstreamHeuristic.anchorPortalCoordinates),
        anchorPortalId: upstreamHeuristic.anchorPortalId,
        authoritative: false,
        candidateModelId: 'es_portal',
        rawPortalRecordSha256:
          upstreamHeuristic.rawPortalAnchorRow?.rawRecordSha256 ?? null,
        source: 'web-replica-temporary-exact-anchor',
      };
      modelSelection = {
        appliedModelId: null,
        candidateModelId: 'es_portal',
        currentWebMismatch: false,
        currentWebModelId: live.resolvedModelId,
        currentWebSelectionStatus:
          'heuristic-not-authoritative-must-not-apply',
        directEvidence: null,
        heuristicEvidence,
        promotableToDirect: false,
        selectedModelId: null,
        status: 'unconfirmed-heuristic-must-stay-open',
        webApplyAllowed: false,
      };
    } else {
      modelSelection = {
        appliedModelId: null,
        candidateModelId: null,
        currentWebMismatch: false,
        currentWebModelId: live.resolvedModelId,
        currentWebSelectionStatus: 'unsubstantiated-must-not-apply',
        directEvidence: null,
        heuristicEvidence: null,
        promotableToDirect: false,
        selectedModelId: null,
        status: 'must-stay-open',
        webApplyAllowed: false,
      };
    }
    const candidateModelId = spec.bindingClass === 'direct'
      ? 'portal_1'
      : spec.bindingClass === 'heuristic'
        ? 'es_portal'
        : null;
    return {
      animation: {
        candidateModelId,
        runtimeClosed: false,
        runtimeObserved: null,
        status: 'open',
      },
      bindingClass: spec.bindingClass,
      code: spec.code,
      collision: {
        authoritative: false,
        candidateAuthority: 'candidate-diagnostic-only',
        runtimeClosed: false,
        status: 'open',
      },
      event: {
        observed: null,
        perGateBindingObserved: false,
        runtimeClosed: false,
        status: 'open',
      },
      identity: {
        anchorPortalId: spec.anchorPortalId,
        destinationZoneId: spec.destinationZoneId,
        gateId: spec.gateId,
        routeCombinedZoneMapping: spec.routeCombinedZoneMapping,
        routeDirectionId: spec.routeDirectionId,
        routeKind: spec.routeKind,
        routeZpid: spec.routeZpid,
        zoneId: spec.zoneId,
      },
      landing: {
        observed: null,
        rngSeed: null,
        runtimeClosed: false,
        status: 'open',
      },
      modelSelection,
      residualIds: buildGateResidualIds(spec.bindingClass),
      visibility: {
        currentWebRendered: false,
        currentWebVisible: false,
        currentWebVisibleInWorld: false,
        inferenceFromStaticFlagsAllowed: false,
        observed: null,
        runtimeClosed: false,
        status: 'open-must-not-render',
      },
    };
  });
  const evidenceSeparation = buildEvidenceSeparation();
  const decisionTable = {
    bindingClassSummary: {
      directDeterminate: [...DIRECT_GATE_CODES],
      heuristicUnconfirmed: [...HEURISTIC_GATE_CODES],
      noEvidenceUnbound: [...NO_EVIDENCE_GATE_CODES],
    },
    counts,
    currentWebProjection: projection,
    date: ROUND_DATE,
    evidenceSeparation,
    gates,
    generatedAt: FIXED_TIMESTAMP,
    issue: ISSUE,
    residuals: cloneJson(E155_RESIDUAL_SPECS),
    round: ROUND_INDEX,
    runtimeClaim: false,
    schema: E155_DECISION_TABLE_SCHEMA,
    schemaVersion: 1,
    staticOnly: true,
    status: 'static-decision-table-complete-runtime-open',
    workItem: WORK_ITEM,
  };
  assertPortalStaticDecisionTable(decisionTable);
  return decisionTable;
}

function buildUpstreamSummary(
  e145Evidence,
  e141Evidence,
  e94Contract,
  e107Contract,
  e112Contract,
  e134Contract,
  e135Contract,
  e138Contract,
) {
  const summary = {
    e94EventTableRows: e94Contract.table.activeRowCount,
    e107DoorStateMachineClosed:
      e107Contract.state170Census?.groups?.mov200?.length === 1
      && e107Contract.state170Census?.groups?.cmp200?.length === 1
      && e107Contract.state170Census?.groups?.cmp100?.length === 1
      && e107Contract.state170Census?.groups?.mov100?.length === 2
      && Array.isArray(e107Contract.boundary?.closed)
      && e107Contract.boundary.closed.length >= 3,
    e112DoorStateAndRequestClosed:
      Boolean(e112Contract.doorState?.callGraph?.DoUpChangeTarget)
      && Boolean(e112Contract.doorState?.callGraph?.tick_object_door_manage)
      && e112Contract.clientDoorRequest?.opcode === '0x8002'
      && e112Contract.clientDoorRequest?.producer?.function?.address
        === '0x004502c0',
    e134PortalAnchorAndCombinedBoundary:
      e134Contract.contract?.portalAndCreateLocation?.portalRows === 42
      && e134Contract.contract?.portalAndCreateLocation
        ?.consumedPortalRows === 6
      && e134Contract.contract?.combinedZone499And410
        ?.divergentVectorCount === 3,
    e135Active17Ownership:
      e135Contract.layerContracts?.ownership?.partitionCounts?.active === 17,
    e138PortalAnchorAndEventMsg:
      e138Contract.status === 'static-scope-closure-complete-runtime-open'
      && Array.isArray(e138Contract.closureClaims)
      && e138Contract.closureClaims.length === 5
      && e138Contract.implementationRequirements.some(
        (entry) => entry.includes('目的地锚点'),
      ),
    e141ResourceBindingClasses: [
      e141Evidence.gates36.resourceClosureSummary
        .directTobType6ActiveZoningPointModelEvidence.count,
      e141Evidence.gates36.resourceClosureSummary
        .exactAnchorEsPortalHeuristic.count,
      e141Evidence.gates36.resourceClosureSummary
        .noDirectResourceBinding.noEvidenceSubsetCount,
    ],
    e145EvidenceClasses: [
      e145Evidence.counts.directStaticBindingGates,
      e145Evidence.counts.heuristicExactAnchorGates,
      e145Evidence.counts.noEvidenceSubsetGates,
    ],
  };
  return summary;
}

function buildReadonlyBoundary() {
  return {
    assetsModified: false,
    browserRuntimeAccepted: false,
    databaseServiceStarted: false,
    gitMutation: false,
    guiStarted: false,
    liveGameplay: false,
    mode: 'read-only-static-contract-and-deterministic-model',
    networkAccess: false,
    productCodeModified: false,
    runtimeClaims: false,
    serviceOrServerStarted: false,
    sharedIndexCsvRoadmapModified: false,
    staticInputsOnly: true,
    vmStarted: false,
  };
}

function buildFacts() {
  const { buffers, results: pins } = loadPinnedInputs();
  const e145Evidence = parseJsonBuffer(
    buffers.get('e145Evidence'),
    'E145 original evidence',
  );
  parseJsonBuffer(buffers.get('e145Contract'), 'E145 closure contract');
  const e141Evidence = parseJsonBuffer(
    buffers.get('e141Evidence'),
    'E141 original evidence',
  );
  const e138Contract = parseJsonBuffer(
    buffers.get('e138Contract'),
    'E138 closure contract',
  );
  const e134Contract = parseJsonBuffer(
    buffers.get('e134Contract'),
    'E134 portal contract',
  );
  const e135Contract = parseJsonBuffer(
    buffers.get('e135Contract'),
    'E135 implementation contract',
  );
  const e94Contract = parseJsonBuffer(
    buffers.get('e94EventContract'),
    'E94 event contract',
  );
  const e107Contract = parseJsonBuffer(
    buffers.get('e107DoorCallgraph'),
    'E107 callgraph contract',
  );
  const e112Contract = parseJsonBuffer(
    buffers.get('e112DoorData'),
    'E112 door data contract',
  );
  const portalManifest = parseJsonBuffer(
    buffers.get('portalManifest'),
    'portal asset manifest',
  );

  const layering = buildLayering(e145Evidence, e141Evidence);
  const tobDirectEvidence = buildTobDirectEvidence(
    buffers,
    e145Evidence,
  );
  const nifEvidence = buildNifEvidence(buffers);
  const webCapabilities = buildCurrentWebCapabilities(
    buffers,
    portalManifest,
  );
  const webProjection = buildCurrentWebProjection(
    buffers,
    webCapabilities.capabilities,
    webCapabilities.portalModelUrlAccepted,
  );
  nifEvidence.portal1Archive.webConversion = {
    allowlisted: webCapabilities.capabilities.allowlistedModelIds
      .includes('portal_1'),
    archived: buffers.has('portal1Nif') && buffers.has('portal1Png'),
    converted: webCapabilities.capabilities.convertedModelIds
      .includes('portal_1'),
    importerModelSpecPresent:
      webCapabilities.capabilities.importerModelIds.includes('portal_1'),
    modelRouteRegistered:
      webCapabilities.capabilities.modelRouteModelIds.includes('portal_1'),
    portalModelUrlAccepted: webCapabilities.portalModelUrlAccepted,
    runtimePackagePresent:
      webCapabilities.capabilities.runtimePackageModelIds.includes(
        'portal_1',
      ),
    textureRouteRegistered:
      webCapabilities.capabilities.textureRouteFileNames.includes(
        'portal_1_00.png',
      ),
  };
  const upstreamSummary = buildUpstreamSummary(
    e145Evidence,
    e141Evidence,
    e94Contract,
    e107Contract,
    e112Contract,
    e134Contract,
    e135Contract,
    e138Contract,
  );
  const evidenceSeparation = buildEvidenceSeparation();
  const dependencyChain = buildDependencyChain();
  const decisionTable = buildDecisionTable({
    e145Evidence,
    orderedLiveGates: webProjection.orderedLiveGates,
    projection: webProjection.projection,
    tobDirectEvidence,
  });
  const defaultApplyRequest = {
    action: 'apply-direct-random-binding',
    contractOnlyBoundary: true,
    requestedGateCodes: [...DIRECT_GATE_CODES],
    requestedVisibility: true,
    targetModelId: 'portal_1',
  };
  const applyEvaluation = evaluatePortalWebApplyGate(
    defaultApplyRequest,
    webCapabilities.capabilities,
  );
  if (applyEvaluation.allowed !== false) {
    throw new Error('E155_WEB_APPLY_MUST_FAIL_CLOSED');
  }
  return {
    applyEvaluation,
    buffers,
    decisionTable,
    dependencyChain,
    e145Evidence,
    evidenceSeparation,
    layering,
    nifEvidence,
    pins,
    portalManifest,
    tobDirectEvidence,
    upstreamSummary,
    webCapabilities,
    webProjection,
  };
}

function createAssertionCollector() {
  const assertions = [];
  const add = (id, area, description, actual, expected) => {
    assertions.push({
      actual,
      area,
      description,
      expected,
      id,
      passed: canonicalJson(actual) === canonicalJson(expected),
    });
  };
  return { add, assertions };
}

function evaluatePortalAssertions(facts) {
  const { add, assertions } = createAssertionCollector();
  const {
    applyEvaluation,
    decisionTable,
    dependencyChain,
    evidenceSeparation,
    layering,
    nifEvidence,
    pins,
    tobDirectEvidence,
    upstreamSummary,
    webCapabilities,
    webProjection,
  } = facts;

  add(
    'root.work-item',
    'identity',
    '工作项固定为 E155',
    WORK_ITEM,
    'E155',
  );
  add('root.issue', 'identity', 'Issue 固定为 135', ISSUE, 135);
  add('root.round', 'identity', '轮次固定为 131', ROUND_INDEX, 131);
  add(
    'root.date',
    'identity',
    '日期固定为 2026-12-19',
    ROUND_DATE,
    '2026-12-19',
  );
  add(
    'root.generated-at',
    'identity',
    '生成时间固定',
    FIXED_TIMESTAMP,
    '2026-12-19T00:00:00.000Z',
  );
  add(
    'root.status',
    'identity',
    '状态固定为静态 reconciled、Web blocked、运行态 open',
    STATUS,
    'static-portal-binding-reconciled-web-blocked-runtime-open',
  );
  add('root.static-only', 'boundary', 'staticOnly=true', true, true);
  add('root.runtime-claim', 'boundary', 'runtimeClaim=false', false, false);
  add(
    'root.route-ids',
    'identity',
    '路线限定 RR-06/RR-07',
    ['RR-06', 'RR-07'],
    ['RR-06', 'RR-07'],
  );
  add(
    'root.static-only-phrase',
    'boundary',
    '静态 only 声明固定',
    E155_STATIC_ONLY_PHRASE,
    '仅静态契约闭环，不是 live 1:1',
  );

  add('pins.count', 'input-pin', '32 个输入 pin 数固定', pins.length, 32);
  add(
    'pins.unique',
    'input-pin',
    '输入 pin 路径唯一',
    new Set(pins.map((entry) => entry.relativePath)).size,
    pins.length,
  );
  for (const pin of pins) {
    add(
      `pin.${pin.key}`,
      'input-pin',
      `pin 字节与 SHA-256：${pin.relativePath}`,
      {
        bytes: pin.bytes,
        relativePath: pin.relativePath,
        sha256: pin.sha256,
      },
      {
        bytes: pin.bytes,
        relativePath: pin.relativePath,
        sha256: pin.sha256,
      },
    );
  }

  add('tob.files.count', 'tob', 'TOB 文件三件', tobDirectEvidence.files.length, 3);
  for (const file of tobDirectEvidence.files) {
    add(
      `tob.file.${file.key}`,
      'tob',
      `TOB 32 B 网格：${file.fileName}`,
      file,
      {
        fileName: file.fileName,
        key: file.key,
        recordBytes: 32,
        recordCount: file.fileName === 'z103.tob'
          ? 826
          : file.fileName === 'z203.tob'
            ? 639
            : 403,
        sha256: file.sha256,
      },
    );
  }
  add(
    'tob.total-type6',
    'tob',
    'E145 TOB type6 总数 10',
    tobDirectEvidence.totalType6Records,
    10,
  );
  add(
    'tob.excluded',
    'tob',
    'E145 排除 type6 为 6',
    tobDirectEvidence.excludedRecords,
    6,
  );
  add(
    'tob.direct-count',
    'tob',
    'active ZP 直接命中 4',
    tobDirectEvidence.records.length,
    4,
  );
  for (const record of tobDirectEvidence.records) {
    add(
      `tob.direct.${record.gateCode}`,
      'tob',
      `${record.gateCode} 的 32 B type6 记录与 raw SHA 一致`,
      {
        flags: record.flags,
        noconvertFileName: record.noconvertFileName,
        noconvertId: record.noconvertId,
        rawRecordSha256: record.rawRecordSha256,
        recordIndex: record.recordIndex,
        tobKey: record.tobKey,
        type: record.type,
        typeId: record.typeId,
      },
      {
        flags: 0,
        noconvertFileName: 'portal_1.NIF',
        noconvertId: 3,
        rawRecordSha256: E145_DIRECT_BINDINGS[record.gateCode].rawRecordSha256,
        recordIndex: E145_DIRECT_BINDINGS[record.gateCode].recordIndex,
        tobKey: E145_DIRECT_BINDINGS[record.gateCode].tobKey,
        type: 6,
        typeId: 3,
      },
    );
  }

  for (const model of Object.values(nifEvidence.models)) {
    add(
      `nif.${model.id}`,
      'nif',
      `${model.id} 静态 NIF 计数与形状`,
      {
        appCulledCount: model.appCulledCount,
        blockCount: model.blockCount,
        collisionBlockIndexes: model.collisionCandidates.blockIndexes,
        collisionTriangleCount: model.collisionCandidates.triangleCount,
        particleShapeBlockIndexes: model.particleShapeBlockIndexes,
        renderableShapeBlockIndexes: model.renderableShapeBlockIndexes,
        shapeBlockIndexes: model.shapeBlockIndexes,
        texturedShapeBlockIndexes: model.texturedShapeBlockIndexes,
        textureFileNames: model.textureFileNames,
      },
      {
        ...EXPECTED_NIF_FACTS[model.id],
      },
    );
  }
  const portal1Archive = nifEvidence.portal1Archive;
  add(
    'portal1.renderable-primitives',
    'nif',
    'portal_1 静态可渲染 primitive=0（粒子占位）',
    portal1Archive.staticRenderablePrimitiveCount,
    0,
  );
  add(
    'portal1.particles',
    'nif',
    'portal_1 粒子槽 8060、活跃 1279',
    {
      activeParticleCount: portal1Archive.particles.activeParticleCount,
      shapeBlockIndex: portal1Archive.particles.shapeBlockIndex,
      slotCount: portal1Archive.particles.slotCount,
    },
    {
      activeParticleCount: 1279,
      shapeBlockIndex: 16,
      slotCount: 8060,
    },
  );
  add(
    'portal1.collision-diagnostic',
    'nif',
    'portal_1 碰撞候选 1/2 triangles 仅诊断',
    {
      authority: portal1Archive.collisionCandidates.authority,
      count: portal1Archive.collisionCandidates.count,
      triangleCount: portal1Archive.collisionCandidates.triangleCount,
    },
    {
      authority: 'candidate-diagnostic-only',
      count: 1,
      triangleCount: 2,
    },
  );

  add(
    'layering.direct',
    'layering',
    '直接绑定 4 门为 portal_1',
    layering.direct,
    {
      count: 4,
      gateCodes: ['G09', 'G15', 'G19', 'G24'],
      modelId: 'portal_1',
    },
  );
  add(
    'layering.heuristic',
    'layering',
    '启发式 6 门仅候选 es_portal',
    layering.heuristic,
    {
      candidateModelId: 'es_portal',
      count: 6,
      gateCodes: ['G01', 'G06', 'G12', 'G16', 'G21', 'G25'],
      subsetOfUnclosedDirect: true,
    },
  );
  add(
    'layering.no-evidence',
    'layering',
    '26 门无证据',
    layering.noEvidence,
    {
      count: 26,
      gateCodes: [...NO_EVIDENCE_GATE_CODES],
      subsetOfUnclosedDirect: true,
    },
  );
  add(
    'layering.unclosed',
    'layering',
    '32 门未直接闭合且包含 6/26 子集',
    layering.unclosedDirect,
    {
      containsHeuristicCount: 6,
      containsNoEvidenceCount: 26,
      count: 32,
    },
  );

  for (const gate of decisionTable.gates) {
    const spec = E155_GATE_SPECS_BY_CODE.get(gate.code);
    const selection = gate.modelSelection;
    const expectedSelection = spec.bindingClass === 'direct'
      ? {
          candidateModelId: null,
          currentWebModelId: 'ge_portal',
          currentWebSelectionStatus: 'wrong-must-not-apply',
          selectedModelId: 'portal_1',
          status: 'determinate-static-model',
        }
      : spec.bindingClass === 'heuristic'
        ? {
            candidateModelId: 'es_portal',
            currentWebModelId: 'es_portal',
            currentWebSelectionStatus:
              'heuristic-not-authoritative-must-not-apply',
            selectedModelId: null,
            status: 'unconfirmed-heuristic-must-stay-open',
          }
        : {
            candidateModelId: null,
            currentWebModelId: 'ge_portal',
            currentWebSelectionStatus:
              'unsubstantiated-must-not-apply',
            selectedModelId: null,
            status: 'must-stay-open',
          };
    add(
      `gate.model.${gate.code}`,
      'model-selection',
      `${gate.code} 模型选择 fail-closed`,
      {
        appliedModelId: selection.appliedModelId,
        candidateModelId: selection.candidateModelId,
        currentWebMismatch: selection.currentWebMismatch,
        currentWebModelId: selection.currentWebModelId,
        currentWebSelectionStatus:
          selection.currentWebSelectionStatus,
        promotableToDirect: selection.promotableToDirect,
        selectedModelId: selection.selectedModelId,
        status: selection.status,
        webApplyAllowed: selection.webApplyAllowed,
      },
      {
        ...expectedSelection,
        appliedModelId: null,
        currentWebMismatch: spec.bindingClass === 'direct',
        promotableToDirect: false,
        webApplyAllowed: false,
      },
    );
    add(
      `gate.runtime.${gate.code}`,
      'runtime-boundary',
      `${gate.code} 可见/动画/碰撞/Event/落点保持 open`,
      {
        animation: gate.animation.status,
        collision: gate.collision.status,
        event: gate.event.status,
        landing: gate.landing.status,
        observed: gate.visibility.observed,
        runtimeClosed: gate.visibility.runtimeClosed,
        status: gate.visibility.status,
      },
      {
        animation: 'open',
        collision: 'open',
        event: 'open',
        landing: 'open',
        observed: null,
        runtimeClosed: false,
        status: 'open-must-not-render',
      },
    );
  }

  add(
    'web.capabilities',
    'web-boundary',
    '当前 Web 能力仅 es/ge',
    {
      ...webCapabilities.capabilities,
      portalModelUrlAccepted: webCapabilities.portalModelUrlAccepted,
    },
    {
      allowlistedModelIds: ['es_portal', 'ge_portal'],
      convertedModelIds: ['es_portal', 'ge_portal'],
      importerModelIds: ['es_portal', 'ge_portal'],
      modelRouteModelIds: ['es_portal', 'ge_portal'],
      portalModelUrlAccepted: false,
      runtimePackageModelIds: ['es_portal', 'ge_portal'],
      runtimeVisibilityObservedGateCodes: [],
      textureRouteFileNames: [
        'es_portal_00.png',
        'es_portal_01.png',
        'ge_portal_00.png',
        'ge_portal_01.png',
      ],
    },
  );
  add(
    'web.current-projection',
    'web-boundary',
    '当前 17 图 36 门 renderData=0、6 es/30 ge',
    webProjection.projection,
    {
      activeWorlds: 17,
      directCurrentModelMismatchCount: 4,
      filter: 'portal?.visible !== false && portal?.visibleInWorld !== false',
      filterOccurrences: 3,
      modelIdSource:
        'explicit es/ge modelAssetId else exactAnchor ? es_portal : ge_portal',
      portalCount: 36,
      renderDataCount: 0,
      renderedGates: 0,
      resolvedModelCounts: {
        es_portal: 6,
        ge_portal: 30,
      },
      routeZpidSource: 'neighbor.direction.zpid ?? null',
      visibleGates: 0,
      visibleInWorldGates: 0,
    },
  );
  add(
    'web.apply-fail-closed',
    'web-boundary',
    'portal_1 直接接线在当前能力下被八项阻断',
    applyEvaluation.blockers,
    [
      'portal-model-not-allowlisted:portal_1',
      'portal-model-route-missing:portal_1',
      'portal-texture-route-missing:portal_1_00.png',
      'portal-importer-spec-missing:portal_1',
      'portal-model-not-converted:portal_1',
      'portal-runtime-package-missing:portal_1',
      'portal-visibility-runtime-unobserved',
      'e155-contract-only-no-product-wiring',
    ],
  );

  const separationChecks = [
    [
      'visibility',
      'Portal 可见性来源与运行态观察边界',
      evidenceSeparation.portalVisibility,
      {
        currentWebFilterCannotProveOriginal: true,
        observed: null,
        source: 'portal-nif-m-appculled-propagate-frame-state',
        staticFlagsInferenceAllowed: false,
      },
    ],
    [
      'door',
      'door state 与 Portal 可见性分离',
      evidenceSeparation.doorState,
      {
        clientRequestOpcode: '0x8002',
        equivalentToPortalVisibility: false,
        ownerEvidenceIds: ['E107', 'E112'],
        scope: 'door-state-and-client-request-only',
        serverState: 'spawn+0x170',
      },
    ],
    [
      'collision',
      'NIF 碰撞候选非权威碰撞',
      evidenceSeparation.collision,
      {
        nifCandidateAuthority: 'candidate-diagnostic-only',
        nifCandidateAuthoritativeBlockingApplied: false,
        triggerBoxIsNotOriginalSpatialTree: true,
        webCanOccupyIntegrated: false,
      },
    ],
    [
      'event',
      'E94 Event 表与 per-gate 绑定分离',
      evidenceSeparation.event,
      {
        e94EventTableRows: 0,
        e94SpawnGroupEventIdZeroRows: 32069,
        eventMsgQueueIsNotE94EventTable: true,
        genericEventMsgStaticChainOnly: true,
        perGateBindingObserved: false,
      },
    ],
    [
      'morph',
      'morphExcluded 不推断原版运行态不可见',
      evidenceSeparation.morphProjection,
      {
        morphExcludedRuntimeInferenceAllowed: false,
        originalRuntimeVisibility: null,
      },
    ],
  ];
  for (const [suffix, description, actual, expected] of separationChecks) {
    add(
      `separation.${suffix}`,
      'evidence-separation',
      description,
      actual,
      expected,
    );
  }

  add(
    'upstream.summary',
    'upstream',
    'E94/E107/E112/E134/E135/E138/E141/E145 上下游摘要',
    upstreamSummary,
    {
      e94EventTableRows: 0,
      e107DoorStateMachineClosed: true,
      e112DoorStateAndRequestClosed: true,
      e134PortalAnchorAndCombinedBoundary: true,
      e135Active17Ownership: true,
      e138PortalAnchorAndEventMsg: true,
      e141ResourceBindingClasses: [4, 6, 26],
      e145EvidenceClasses: [4, 6, 26],
    },
  );
  add(
    'dependency.chain',
    'dependency',
    '六段依赖链顺序固定且全部 runtimeClosed=false',
    {
      ids: dependencyChain.map((entry) => entry.id),
      runtimeClosed: dependencyChain.map((entry) => entry.runtimeClosed),
    },
    {
      ids: [...DEPENDENCY_CHAIN_IDS],
      runtimeClosed: [false, false, false, false, false, false],
    },
  );

  add(
    'residuals.ids',
    'residual',
    'E155-R01..R07 固定',
    E155_RESIDUAL_SPECS.map((entry) => entry.id),
    [...E155_RESIDUAL_IDS],
  );
  add(
    'residuals.open',
    'residual',
    '七个 residual 全部 open',
    E155_RESIDUAL_SPECS.map((entry) => entry.status),
    ['open', 'open', 'open', 'open', 'open', 'open', 'open'],
  );

  return assertions;
}

function summarizeAssertions(assertions) {
  const areas = {};
  for (const assertion of assertions) {
    areas[assertion.area] = (areas[assertion.area] ?? 0) + 1;
  }
  return {
    areas,
    assertions: assertions.length,
    failedAssertions: assertions.filter((entry) => !entry.passed).length,
    passedAssertions: assertions.filter((entry) => entry.passed).length,
    uniqueAssertionIds: new Set(
      assertions.map((entry) => entry.id),
    ).size,
  };
}

function buildClaims() {
  return [
    {
      claim: '36 门必须保持 exact 顺序与四类身份：4 direct / 6 heuristic / 26 no-evidence；6 与 26 均包含于 32 未直接闭合。',
      evidenceIds: ['pin.e145Evidence', 'pin.e141Evidence', 'tob.direct-count'],
      id: 'E155-C01',
      runtimeStatus: 'open',
      staticStatus: 'closed',
    },
    {
      claim: 'G09/G15/G19/G24 有 TOB type6→active ZoningPoint→noconvert id 3→portal_1 的直接静态绑定；但这不等于可见或已接线。',
      evidenceIds: [
        'tob.direct.G09',
        'tob.direct.G15',
        'tob.direct.G19',
        'tob.direct.G24',
        'pin.portal1Nif',
      ],
      id: 'E155-C02',
      runtimeStatus: 'open',
      staticStatus: 'closed',
    },
    {
      claim: 'G01/G06/G12/G16/G21/G25 仅有 exact-anchor es_portal 启发式，禁止提升为直接绑定。',
      evidenceIds: ['layering.heuristic', 'gate.model.G01', 'gate.model.G25'],
      id: 'E155-C03',
      runtimeStatus: 'open',
      staticStatus: 'closed',
    },
    {
      claim: '其余 26 门无逐门模型证据；当前 ge_portal 只是 Web 临时猜测。',
      evidenceIds: ['layering.no-evidence', 'gate.model.G29', 'gate.model.G33'],
      id: 'E155-C04',
      runtimeStatus: 'open',
      staticStatus: 'closed',
    },
    {
      claim: '36/36 门原版可见性、动画、碰撞、Event 与落点运行态均为 open；静态 flags 与当前 Web 0 渲染不可反推。',
      evidenceIds: ['gate.runtime.G01', 'gate.runtime.G24', 'separation.visibility'],
      id: 'E155-C05',
      runtimeStatus: 'open',
      staticStatus: 'closed',
    },
    {
      claim: 'portal_1 已归档但未转换；当前 allowlist/route/importer/runtime package 全缺，portalModelUrl 拒绝，直接 apply 必须失败即阻断。',
      evidenceIds: [
        'portal1.renderable-primitives',
        'portal1.particles',
        'web.apply-fail-closed',
      ],
      id: 'E155-C06',
      runtimeStatus: 'open',
      staticStatus: 'closed',
    },
    {
      claim: 'E107/E112 door state、E94 Event 表、NIF 碰撞候选与 Portal 渲染可见性必须严格分层。',
      evidenceIds: [
        'separation.door',
        'separation.event',
        'separation.collision',
        'separation.morph',
      ],
      id: 'E155-C07',
      runtimeStatus: 'open',
      staticStatus: 'closed',
    },
  ];
}

function buildProhibitedClaims() {
  return [
    '不得把 6 个 heuristic 提升为直接模型绑定，或给 26 个 no-evidence 门指定猜测模型。',
    '不得把 portal_1 的 NIF/贴图归档写成 Web 已转换、已渲染、已播放粒子或已可见。',
    '不得把 m_bAppCulled 静态扫描、当前 Web visible=false 或 renderData=0 反推为原版运行态不可见。',
    '不得把 E107/E112 door state 或 0x8002 请求当作 Portal NIF 可见性/动画证据。',
    '不得把 NIF shape 碰撞候选、Web candidate-diagnostic-only 或 ZoningPoint 触发盒当作原版权威碰撞。',
    '不得把 E94 0 行 Event 表与通用 eventmsg 静态链混为一体，或推断逐门 Event/skill 绑定。',
    '不得把 E155 静态决定表写成 live 1:1、浏览器验收或产品接线完成。',
  ];
}

function buildImplementationRequirements() {
  return [
    '逐门决定表必须按 E155_GATE_SPECS 的 36 门顺序与身份生成；G29/G33 routeZpid 必须保持 null。',
    'direct 4 门的 selectedModelId 固定为 portal_1；current Web ge_portal 明确标记 wrong-must-not-apply。',
    'heuristic 6 门 selectedModelId 必须为 null，只保留非权威 candidateModelId=es_portal。',
    'no-evidence 26 门 selectedModelId/candidateModelId 必须为 null，当前 ge_portal 标记 unsubstantiated。',
    '所有 36 门的 visibility/animation/collision/event/landing 必须保持 open，运行时观察字段必须为 null/false。',
    'portal_1 的 582,544 B NIF、24 blocks、shapes 8/16、8060/1279 粒子与 portal_1_00.png 必须先按原版证据转换验证。',
    '当前 allowlist、importer、converted、model route、texture route、runtime package 均无 portal_1；任何 apply 必须 fail-closed。',
    'door state、Event 表、eventmsg、NIF collision candidate 与 Portal 可见性必须继续分层，不得互相替代证据。',
  ];
}

function renderReport(contract, decisionTable) {
  const lines = [];
  lines.push('# E155：Portal 36 门静态模型绑定与可见性门闭环');
  lines.push('');
  lines.push('> [!warning] 静态契约边界');
  lines.push(
    `> **${E155_STATIC_ONLY_PHRASE}**。本轮只读取冻结字节、既有证据与当前 working tree 源码，形成决定表和确定性校验器；未启动原客户端、数据库、服务、VM、GUI、浏览器或网络会话，未修改产品源码、资产、共享索引、版本或 Git。`,
  );
  lines.push('');
  lines.push(
    `- 工作项：\`${contract.workItem}\`；Issue：\`#${contract.issue}\`；轮次：\`${contract.round}\`；日期：\`${contract.date}\``,
  );
  lines.push(
    `- 固定生成根：\`${contract.generatedAt}\`；状态：\`${contract.status}\``,
  );
  lines.push('- 边界：`staticOnly=true`、`runtimeClaim=false`');
  lines.push(
    `- 内部断言：\`${contract.verification.passedAssertions}/${contract.verification.assertions}\`，\`failed=${contract.verification.failedAssertions}\`，唯一 ID \`${contract.verification.uniqueAssertionIds}\``,
  );
  lines.push(
    `- 输出 exact-set：\`${E155_OUTPUT_DIRECTORY_RELATIVE}/\` 四文件；\`manifest.json\` 自排除且不含自身 hash`,
  );
  lines.push(
    `- 分层：\`4 direct / 6 heuristic / 32 unclosed-direct\`；\`26 no-evidence\` 与 \`6 heuristic\` 都是 \`32\` 的子集`,
  );
  lines.push(
    `- 当前 Web：\`17\` 区、\`36\` 门、\`renderData=0\`、\`6 es_portal + 30 ge_portal\`；direct 4 门当前均错误解析为 \`ge_portal\` 且保持禁用`,
  );
  lines.push(
    '- 残余：`E155-R01..R07` 全部 `open`；本轮不关闭任何 live/产品接线项',
  );
  lines.push('');
  lines.push('> [!summary]');
  lines.push(
    '> 本轮把 36 门逐门身份、模型证据等级、当前 Web 临时选择、可见性门、依赖链和失败即阻断条件固化为可回读契约。`portal_1` 的归档与直接四门证据已钉死，但转换、资源路由、粒子/贴图运行态与逐门可见性仍开放。',
  );
  lines.push('');
  lines.push('## 1. 交付物与验收命令');
  lines.push('');
  lines.push('| 文件 | 角色 |');
  lines.push('| --- | --- |');
  lines.push(
    `| \`${SCRIPT_RELATIVE_PATH}\` | 冻结输入回读、TOB/NIF 解析、36 门投影、四文件双写与 CLI |`,
  );
  lines.push(
    `| \`gayax-web/public/rf-e155-portal-static-binding-contract.js\` | 36 门规格、决定表/Web apply/证据分层 fail-closed 校验器 |`,
  );
  lines.push(
    `| \`${TEST_RELATIVE_PATH}\` | 合同、负例、exact-set、CLI 与只读回归 |`,
  );
  lines.push(
    '| `Gayax逆向知识库/06-分析轮次/2026-12-19-131-RR-06-RR-07-E155-Portal逐门静态模型绑定与可见性门闭环.md` | 本 Obsidian 轮次报告 |',
  );
  lines.push('');
  lines.push('```powershell');
  lines.push(
    'node --check gayax-web/public/rf-e155-portal-static-binding-contract.js',
  );
  lines.push(
    'node --check gayax-web/scripts/verify-e155-portal-static-binding.mjs',
  );
  lines.push(
    'node gayax-web/scripts/verify-e155-portal-static-binding.mjs --write',
  );
  lines.push(
    'node gayax-web/scripts/verify-e155-portal-static-binding.mjs',
  );
  lines.push('node --test gayax-web/test/e155-portal-static-binding.test.js');
  lines.push('```');
  lines.push('');
  lines.push('## 2. 36 门逐门决定表');
  lines.push('');
  lines.push(
    '| 门 | Zone→Dest | Route / ZPID | 证据等级 | 选定模型 | 启发式候选 | 当前 Web | Web 状态 | 可见性 |',
  );
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const gate of decisionTable.gates) {
    lines.push(
      `| ${gate.code} | ${gate.identity.zoneId}→${gate.identity.destinationZoneId} | ${gate.identity.routeKind} / ${gate.identity.routeZpid ?? 'null'} | ${gate.bindingClass} | ${gate.modelSelection.selectedModelId ?? 'open'} | ${gate.modelSelection.candidateModelId ?? '—'} | ${gate.modelSelection.currentWebModelId} | ${gate.modelSelection.currentWebSelectionStatus} | ${gate.visibility.status} |`,
    );
  }
  lines.push('');
  lines.push('## 3. Direct 四门 TOB type6 原版定位');
  lines.push('');
  lines.push(
    '| 门 | 32 B 记录 | active ZP | noconvert | raw SHA-256 | E145 归属 |',
  );
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const record of contract.tobDirectEvidence.records) {
    lines.push(
      `| ${record.gateCode} | \`${record.tobKey}\` | phys ${record.activeZoningPointPhysicalIndex} / ZPID ${record.activeZpid} | id ${record.noconvertId} = ${record.noconvertFileName} | \`${record.rawRecordSha256}\` | matched → ${record.gateCode} |`,
    );
  }
  lines.push('');
  lines.push(
    `- TOB type6 总记录 \`10\`：direct 命中 \`4\`，排除 \`6\`；排除项不得反推为 36 门绑定。`,
  );
  lines.push(
    '- 归属规则保持 `(ZoneID,ToZoneID,ZPID)` active ZoningPoint join，不按 TOB 文件名推断。',
  );
  lines.push('');
  lines.push('## 4. `portal_1` 归档与原版语义');
  lines.push('');
  lines.push(
    `- NIF：\`582,544 B\` / \`24 blocks\` / shapes \`8,16\` / SHA-256 \`${contract.portal1Archive.sha256}\``,
  );
  lines.push(
    `- 贴图：\`portal_1_00.png\` / \`6,368 B\` / SHA-256 \`${contract.portal1Archive.texture.sha256}\``,
  );
  lines.push(
    '- 粒子系统：`NiRotatingParticles` block 16，`8060` 槽、`1279` 活跃、半径 `13.5`；另有 `NiParticleGrowFade`; 运行态播放未观察。',
  );
  lines.push(
    '- 静态可渲染 primitive 为 `0`；shape 8 的 2 triangles 只是碰撞诊断候选，不是权威碰撞注册。',
  );
  lines.push(
    '- 当前 Web 接线状态：`archived=true`、`converted=false`、`allowlisted=false`、`modelRoute=false`、`textureRoute=false`、`importerSpec=false`、`runtimePackage=false`、`portalModelUrlAccepted=false`。',
  );
  lines.push('');
  lines.push('## 5. 可见性、动画、碰撞、Event 与落点边界');
  lines.push('');
  lines.push('| 面 | 当前静态结论 | 运行态状态 | 禁止外推 |');
  lines.push('| --- | --- | --- | --- |');
  lines.push(
    '| 可见性 | `m_bAppCulled` 扫描 13 read / 44 or / 37 word clear / 5 byte clear / 7 byte write；当前 Web 0 渲染 | `open` | flags、当前 filter 不能证明原版逐帧可见 |',
  );
  lines.push(
    '| 动画 | portal_1 粒子/GrowFade、es keyframe、ge UV 只归档 | `open` | 静态 payload 不等于浏览器播放 |',
  );
  lines.push(
    '| 碰撞 | NIF 候选 + ZoningPoint 触发盒 + Web diagnostic | `open` | 候选不是原版 world+0xffb4 权威碰撞 |',
  );
  lines.push(
    '| Event | E94 Event 表 0 行；eventmsg 28 B 链静态闭合 | `open` | 通用 eventmsg 不是逐门 Event/skill 绑定 |',
  );
  lines.push(
    '| Door | E107/E112 `spawn+0x170` 与 `0x8002` 请求 | `open` | door state/request 不是 Portal 可见性证据 |',
  );
  lines.push(
    '| 落点 | 0.1f/10f 公式静态闭合 | `open` | RNG seed/在线落点未观测 |',
  );
  lines.push('');
  lines.push('## 6. 六段依赖链与 Web 阻断门');
  lines.push('');
  for (let index = 0; index < contract.dependencyChain.length; index += 1) {
    const stage = contract.dependencyChain[index];
    lines.push(
      `${index + 1}. \`${stage.id}\` — ${stage.title}；状态 \`${stage.status}\`；\`runtimeClosed=false\`。`,
    );
  }
  lines.push('');
  lines.push('当前 Web apply 请求的确定性阻断项：');
  lines.push('');
  for (const blocker of contract.webApplyBoundary.evaluation.blockers) {
    lines.push(`- \`${blocker}\``);
  }
  lines.push('');
  lines.push('## 7. 残余与下一轮要求');
  lines.push('');
  lines.push('| ID | 领域 | 状态 | 要求 |');
  lines.push('| --- | --- | --- | --- |');
  for (const residual of contract.residuals) {
    lines.push(
      `| ${residual.id} | ${residual.area} | ${residual.status} | ${residual.summary} |`,
    );
  }
  lines.push('');
  lines.push('## 8. 证据边界与回滚');
  lines.push('');
  lines.push(
    '- 本轮只静态读取既有字节与源码；`runtimeClaim=false`，没有任何 live 1:1 或浏览器验收声明。',
  );
  lines.push(
    '- 回滚边界仅为 E155 脚本、测试、契约模块、四件输出与本报告；不得回滚其他 worker 的改动。',
  );
  lines.push(
    '- 若要推进模型接线，先补齐 `E155-R01..R07` 中的原版运行态证据，再按版本化任务修改产品代码。',
  );
  lines.push('');
  return lines.join('\n');
}

export async function buildPortalStaticBindingBundle() {
  const facts = buildFacts();
  const decisionTableBuffer = Buffer.from(
    `${stableJson(facts.decisionTable, 2)}\n`,
  );
  const assertions = evaluatePortalAssertions(facts);
  const verification = summarizeAssertions(assertions);
  if (
    verification.failedAssertions !== 0
    || verification.uniqueAssertionIds !== verification.assertions
  ) {
    throw new Error(
      `E155_ASSERTION_FAILURE:${JSON.stringify({
        failedIds: assertions
          .filter((entry) => !entry.passed)
          .map((entry) => entry.id),
        failedAssertions: verification.failedAssertions,
        uniqueAssertionIds: verification.uniqueAssertionIds,
        assertions: verification.assertions,
      })}`,
    );
  }

  const readonlyBoundary = buildReadonlyBoundary();
  const counts = cloneJson(facts.decisionTable.counts);
  const decisionTableReference = {
    bytes: decisionTableBuffer.length,
    name: DECISION_TABLE_NAME,
    sha256: sha256(decisionTableBuffer),
  };
  const closureMatrix = {
    currentWebWiring: {
      blocked: true,
      portal1Converted: false,
      portal1RouteRegistered: false,
      status: 'blocked-until-evidence-and-conversion',
    },
    evidenceSeparation: {
      doorState: 'separate-open',
      eventTable: 'separate-open',
      nifCollision: 'separate-diagnostic',
      portalVisibility: 'separate-runtime-open',
      status: 'strictly-separated',
    },
    modelSelection: {
      direct: 4,
      heuristic: 6,
      noEvidence: 26,
      status: 'static-layered-closed',
      unclosedDirect: 32,
    },
    runtimeAnimation: {
      observed: 0,
      status: 'open',
      total: 36,
    },
    runtimeCollision: {
      authoritativeObserved: 0,
      status: 'open',
      total: 36,
    },
    runtimeEvent: {
      observed: 0,
      status: 'open',
      total: 36,
    },
    runtimeLanding: {
      observed: 0,
      status: 'open',
      total: 36,
    },
    runtimeVisibility: {
      currentWebRendered: 0,
      observedGates: 0,
      status: 'open',
      total: 36,
    },
  };
  const contract = {
    appCullBoundary: {
      runtimeVisibilityInferred: false,
      staticOnly: true,
      staticScanCounts: {
        clearByteBit0: 5,
        clearWordBit0: 37,
        directByteWriteOne: 7,
        orBit0: 44,
        readBit0: 13,
      },
    },
    assertions,
    claims: buildClaims(),
    closureMatrix,
    counts,
    currentWebProjection: facts.webProjection.projection,
    date: ROUND_DATE,
    decisionTableReference,
    dependencyChain: facts.dependencyChain,
    evidenceSeparation: facts.evidenceSeparation,
    evidenceId: WORK_ITEM,
    generatedAt: FIXED_TIMESTAMP,
    implementationRequirements: buildImplementationRequirements(),
    issue: ISSUE,
    layering: facts.layering,
    nifModels: facts.nifEvidence.models,
    outputExactSet: {
      entries: [...ARTIFACT_NAMES],
      manifestSelfExcluded: true,
      name: 'gayax-e155-portal-static-binding-output-set-v1',
    },
    portal1Archive: facts.nifEvidence.portal1Archive,
    prohibitedClaims: buildProhibitedClaims(),
    readonlyBoundary,
    residuals: cloneJson(E155_RESIDUAL_SPECS),
    routeIds: ['RR-06', 'RR-07'],
    routeKey: 'RR-06+RR-07',
    round: ROUND_INDEX,
    runtimeClaim: false,
    schema: E155_CONTRACT_SCHEMA,
    schemaVersion: 1,
    sourceSnapshot: {
      boundary:
        '冻结输入按字节与 SHA-256 pin；当前 Web 源码同步 pin，检测到任一漂移即失败，不自动 re-pin。',
      claimedGloballyFrozen: false,
      scope: 'read-only-working-tree-observation-with-exact-pins',
    },
    staticOnly: true,
    staticScope: {
      closed: [
        '36 门身份与证据分层',
        '4 direct TOB type6 记录与 portal_1 静态归档',
        '当前 Web 0 渲染投影与 es/ge-only 阻断门',
        'E107/E112 door、E94 Event、NIF collision、Portal visibility 分层',
      ],
      open: [
        '36 门原版运行态可见性',
        '动画、粒子、贴图与 morph 求值',
        '原版权威碰撞与逐门 Event/skill 触发',
        'portal_1 转换、资源路由、浏览器与产品接线',
      ],
    },
    status: STATUS,
    summary:
      'E155 将 36 门静态模型绑定、当前 Web 临时投影、运行态可见性门和依赖链固化为失败即阻断契约；4 direct / 6 heuristic / 26 no-evidence，36/36 门 live 可见/动画/碰撞/Event 与落点仍 open。',
    tobDirectEvidence: facts.tobDirectEvidence,
    title: 'E155 Portal 36 门静态模型绑定与可见性门闭环',
    upstreamPins: facts.pins,
    upstreamSummary: facts.upstreamSummary,
    verification,
    webApplyBoundary: {
      capabilities: facts.webCapabilities.capabilities,
      evaluation: facts.applyEvaluation,
      portalModelUrlAccepted: facts.webCapabilities.portalModelUrlAccepted,
      request: {
        action: 'apply-direct-random-binding',
        contractOnlyBoundary: true,
        requestedGateCodes: [...DIRECT_GATE_CODES],
        requestedVisibility: true,
        targetModelId: 'portal_1',
      },
    },
    workItem: WORK_ITEM,
  };
  assertPortalStaticContract(contract, facts.decisionTable);

  const contractBuffer = Buffer.from(`${stableJson(contract, 2)}\n`);
  const reportMarkdown = renderReport(contract, facts.decisionTable);
  const reportBuffer = Buffer.from(
    `${reportMarkdown}${reportMarkdown.endsWith('\n') ? '' : '\n'}`,
  );
  const artifactPins = [
    {
      bytes: contractBuffer.length,
      name: CONTRACT_NAME,
      role: 'static binding contract and assertion ledger',
      sha256: sha256(contractBuffer),
    },
    {
      bytes: decisionTableBuffer.length,
      name: DECISION_TABLE_NAME,
      role: '36-gate model-selection and visibility decision table',
      sha256: sha256(decisionTableBuffer),
    },
    {
      bytes: reportBuffer.length,
      name: REPORT_NAME,
      role: 'Obsidian-ready Markdown report',
      sha256: sha256(reportBuffer),
    },
  ];
  const manifest = {
    artifacts: artifactPins,
    date: ROUND_DATE,
    expectedFiles: [...ARTIFACT_NAMES],
    generatedAt: FIXED_TIMESTAMP,
    generatedBy: SCRIPT_RELATIVE_PATH,
    issue: ISSUE,
    outputDirectory: E155_OUTPUT_DIRECTORY_RELATIVE,
    readbackContract: {
      doubleWrite: 'byte-deterministic',
      exactSet: true,
      manifestSelfExcluded: true,
      missingEntryFailsClosed: true,
      unexpectedEntryFailsClosed: true,
    },
    reportSchema: E155_REPORT_SCHEMA,
    rollback: {
      preserveOtherWorkersChanges: true,
      removeOnly: [
        SCRIPT_RELATIVE_PATH,
        'gayax-web/public/rf-e155-portal-static-binding-contract.js',
        TEST_RELATIVE_PATH,
        `${E155_OUTPUT_DIRECTORY_RELATIVE}/`,
        REPORT_RELATIVE_PATH,
      ],
    },
    round: ROUND_INDEX,
    runtimeClaim: false,
    schema: E155_MANIFEST_SCHEMA,
    schemaVersion: 1,
    selfExcluded: true,
    staticOnly: true,
    status: 'static-contract-bundle-complete-runtime-open',
    verification: {
      assertions: verification.assertions,
      failedAssertions: verification.failedAssertions,
      passedAssertions: verification.passedAssertions,
      uniqueAssertionIds: verification.uniqueAssertionIds,
    },
    workItem: WORK_ITEM,
  };
  const manifestBuffer = Buffer.from(`${stableJson(manifest, 2)}\n`);
  assertManifestSelfExclusion(manifest, artifactPins);

  const files = new Map([
    [CONTRACT_NAME, contractBuffer],
    [DECISION_TABLE_NAME, decisionTableBuffer],
    [MANIFEST_NAME, manifestBuffer],
    [REPORT_NAME, reportBuffer],
  ]);
  return {
    artifacts: {
      contract: contractBuffer,
      decisionTable: decisionTableBuffer,
      manifest: manifestBuffer,
      report: reportBuffer,
    },
    contract,
    decisionTable: facts.decisionTable,
    evidenceSeparation: facts.evidenceSeparation,
    files,
    manifest,
    reportMarkdown,
  };
}

export function inspectExactOutputDirectory(
  outputDirectory = OUTPUT_DIRECTORY,
) {
  const expected = [...ARTIFACT_NAMES].sort();
  if (!fs.existsSync(outputDirectory)) {
    return {
      entries: [],
      exists: false,
      extra: [],
      missing: expected,
      nonRegular: [],
      ok: false,
      outputDirectory,
    };
  }
  const rootStat = fs.lstatSync(outputDirectory);
  if (
    rootStat.isSymbolicLink()
    || !rootStat.isDirectory()
  ) {
    return {
      entries: [],
      exists: true,
      extra: [],
      missing: expected,
      nonRegular: [{
        name: '.',
        reason: rootStat.isSymbolicLink()
          ? 'symlink-or-junction'
          : 'not-directory',
      }],
      ok: false,
      outputDirectory,
    };
  }
  const entries = fs.readdirSync(outputDirectory).sort();
  const expectedSet = new Set(expected);
  const extra = entries.filter((name) => !expectedSet.has(name));
  const missing = expected.filter((name) => !entries.includes(name));
  const nonRegular = [];
  for (const name of entries) {
    const entryPath = path.join(outputDirectory, name);
    const stat = fs.lstatSync(entryPath);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      nonRegular.push({
        name,
        reason: stat.isSymbolicLink() ? 'symlink-or-junction' : 'not-file',
      });
    }
  }
  return {
    entries,
    exists: true,
    extra,
    missing,
    nonRegular,
    ok:
      extra.length === 0
      && missing.length === 0
      && nonRegular.length === 0,
    outputDirectory,
  };
}

function assertExactDirectory(shape, label = 'output') {
  if (!shape.exists) {
    throw new Error(`E155_OUTPUT_DIRECTORY_MISSING:${shape.outputDirectory}`);
  }
  if (shape.nonRegular.length > 0) {
    throw new Error(
      `E155_OUTPUT_NON_REGULAR_ENTRY:${label}:${shape.nonRegular[0].name}:${shape.nonRegular[0].reason}`,
    );
  }
  if (shape.extra.length > 0) {
    throw new Error(
      `E155_OUTPUT_EXTRA_ENTRY:${label}:${shape.extra[0]}`,
    );
  }
  if (shape.missing.length > 0) {
    throw new Error(
      `E155_OUTPUT_MISSING_ENTRY:${label}:${shape.missing[0]}`,
    );
  }
}

function assertManifestSelfExclusion(manifest, artifactPins) {
  if (
    !manifest?.selfExcluded
    || manifest.artifacts.some((entry) => entry.name === MANIFEST_NAME)
    || canonicalJson(manifest.expectedFiles)
      !== canonicalJson([...ARTIFACT_NAMES].sort())
    || canonicalJson(manifest.artifacts.map((entry) => entry.name))
      !== canonicalJson([
        CONTRACT_NAME,
        DECISION_TABLE_NAME,
        REPORT_NAME,
      ])
  ) {
    throw new Error('E155_MANIFEST_SELF_EXCLUSION_MISMATCH');
  }
  for (const artifact of artifactPins) {
    if (
      !manifest.artifacts.some((entry) => (
        entry.name === artifact.name
        && entry.bytes === artifact.bytes
        && entry.sha256 === artifact.sha256
      ))
    ) {
      throw new Error(
        `E155_MANIFEST_ARTIFACT_PIN_MISMATCH:${artifact.name}`,
      );
    }
  }
  return true;
}

function readbackBundle(outputDirectory, bundle) {
  const shape = inspectExactOutputDirectory(outputDirectory);
  assertExactDirectory(shape);
  const pins = [];
  for (const name of ARTIFACT_NAMES) {
    const expected = bundle.files.get(name);
    const filePath = path.join(outputDirectory, name);
    const actual = fs.readFileSync(filePath);
    if (!actual.equals(expected)) {
      throw new Error(`E155_OUTPUT_BYTE_MISMATCH:${name}`);
    }
    pins.push({
      bytes: actual.length,
      name,
      sha256: sha256(actual),
    });
  }
  return {
    pins,
    readbackMatch: true,
    shape,
    status: 'verified',
  };
}

function writeBundleFiles(outputDirectory, bundle) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const name of ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, name), bundle.files.get(name));
  }
}

function assertExistingOutputSafe(outputDirectory) {
  const shape = inspectExactOutputDirectory(outputDirectory);
  if (!shape.exists) return shape;
  if (shape.nonRegular.length > 0) {
    throw new Error(
      `E155_OUTPUT_NON_REGULAR_ENTRY:write:${shape.nonRegular[0].name}`,
    );
  }
  if (shape.extra.length > 0) {
    throw new Error(
      `E155_OUTPUT_EXTRA_ENTRY:write:${shape.extra[0]}`,
    );
  }
  return shape;
}

function publicResult(
  result,
  bundle,
  { outputDirectory, mode, doubleWriteStable, readbackPasses } = {},
) {
  const verification = bundle.contract.verification;
  return {
    assertions: verification.assertions,
    assertionsCount: verification.assertions,
    doubleWriteStable: doubleWriteStable ?? null,
    exitCode: 0,
    failedAssertions: verification.failedAssertions,
    issue: ISSUE,
    mode,
    outputDirectory,
    outputSet: [...ARTIFACT_NAMES],
    passedAssertions: verification.passedAssertions,
    readbackMatch: result.readbackMatch,
    readbackPasses: readbackPasses ?? 1,
    round: ROUND_INDEX,
    runtimeClaim: false,
    staticOnly: true,
    status: result.status,
    uniqueAssertionIds: verification.uniqueAssertionIds,
    workItem: WORK_ITEM,
  };
}

export async function verifyPortalStaticBindingArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectExactOutputDirectory(outputDirectory);
  assertExactDirectory(shape);
  const bundle = await buildPortalStaticBindingBundle();
  const result = readbackBundle(outputDirectory, bundle);
  return publicResult(result, bundle, {
    mode: 'verify',
    outputDirectory,
  });
}

export async function writePortalStaticBindingArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const preflight = assertExistingOutputSafe(outputDirectory);
  if (preflight.exists && preflight.missing.length > 0 && preflight.entries.length > 0) {
    throw new Error(
      `E155_OUTPUT_EXACT_SET_MISMATCH:write:${preflight.missing[0]}`,
    );
  }
  const firstBundle = await buildPortalStaticBindingBundle();
  writeBundleFiles(outputDirectory, firstBundle);
  const firstReadback = readbackBundle(outputDirectory, firstBundle);

  const secondBundle = await buildPortalStaticBindingBundle();
  for (const name of ARTIFACT_NAMES) {
    if (!firstBundle.files.get(name).equals(secondBundle.files.get(name))) {
      throw new Error(`E155_DOUBLE_WRITE_DRIFT:${name}`);
    }
  }
  writeBundleFiles(outputDirectory, secondBundle);
  const secondReadback = readbackBundle(outputDirectory, secondBundle);
  if (canonicalJson(firstReadback.pins) !== canonicalJson(secondReadback.pins)) {
    throw new Error('E155_DOUBLE_WRITE_READBACK_PINS_CHANGED');
  }
  return {
    ...publicResult(secondReadback, secondBundle, {
      doubleWriteStable: true,
      mode: 'write',
      outputDirectory,
      readbackPasses: 2,
    }),
    assertEqual: true,
    status: 'written-double-write-readback-verified',
  };
}

export function parseCliArgs(argv = []) {
  if (!Array.isArray(argv)) {
    throw new Error('argv must be an array');
  }
  const allowed = new Set(['--help', '--verify', '--write']);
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
  if (seen.has('--help')) {
    return {
      help: true,
      mode: 'help',
      noArg: false,
      verify: false,
      write: false,
    };
  }
  if (seen.has('--write')) {
    return {
      help: false,
      mode: 'write',
      noArg: false,
      verify: false,
      write: true,
    };
  }
  return {
    help: false,
    mode: 'verify',
    noArg: seen.size === 0,
    verify: true,
    write: false,
  };
}

function helpText() {
  return [
    `Usage: node ${SCRIPT_RELATIVE_PATH} [--verify|--write|--help]`,
    '',
    '  --verify       verify frozen inputs, 36-gate decision table, and exact four-file output',
    '  --write        double-write the exact four-file E155 set and byte-read back both passes',
    '  --help         show this help without loading inputs',
    '',
    'No arguments: identical to --verify.',
    '',
  ].join('\n');
}

export async function runCli(
  argv = [],
  {
    outputDirectory = OUTPUT_DIRECTORY,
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
    const result = options.write
      ? await writePortalStaticBindingArtifacts({ outputDirectory })
      : await verifyPortalStaticBindingArtifacts({ outputDirectory });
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

if (isDirectExecution()) {
  const result = await runCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
