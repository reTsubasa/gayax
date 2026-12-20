#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readLegacyTableBuffers } from './legacy-mysql.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);

export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e205-zone299-spawn-grounding',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/'
  + '2026-12-20-197-RR-06-RR-07-RR-02-E205-'
  + 'Zone299出生Z与落地语义静态合同.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e205-zone299-spawn-grounding';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'spawn-grounding-contract.json',
  'implementation-contract.json',
  'report.md',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e205.evidence.v1',
  'spawn-grounding-contract.json':
    'gayax.e205.spawn-grounding-contract.v1',
  'implementation-contract.json':
    'gayax.e205.implementation-contract.v1',
  'report.md': 'text/markdown',
  'manifest.json': 'gayax.e205.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const ISSUE_MAPPING_STATUS =
  'provisional-reused-rr06-rr07-tracking-issue-root-mapping-pending';
export const PARENT_ZONE_ID = 299;
export const CHILD_ZONE_IDS = Object.freeze([200, 201, 202, 203, 204]);
export const PARENT_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});
export const TILE_WORLD_SIZE = 7.8125;
export const PARENT_GRID = Object.freeze({
  heightColumns: 2561,
  heightRows: 1537,
  heightLastRow: 1536,
  tinfoColumns: 2560,
  tinfoRows: 1536,
  tinfoLastRow: 1535,
  cells: 2560 * 1536,
});
export const DEFAULT_SERVER_BINARY = process.env.GAYAX_E205_SERVER_BINARY
  ? path.resolve(process.env.GAYAX_E205_SERVER_BINARY)
  : path.join(
    os.tmpdir(),
    'gayax-re',
    'server',
    'home',
    'game',
    'newworld',
    'zoned',
    'zoned',
  );

export const ROUND = Object.freeze({
  evidenceId: 'E205',
  parentEvidenceIds: Object.freeze(['E199', 'E201', 'E202', 'E203']),
  round: 197,
  issue: 201,
  issueMappingStatus: ISSUE_MAPPING_STATUS,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-zone299-spawn-grounding-semantics-runtime-open',
  title:
    'E205 Zone 299 spawn Z and grounding semantics static contract',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  originalParityClaimed: false,
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  verifierServiceStartStop: false,
  verifierDatabaseUsed: false,
  verifierGuiUsed: false,
  verifierBrowserUsed: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  verifierBinaryExecuted: false,
  productCodeModifiedByVerifier: false,
  existingEvidenceModifiedByVerifier: false,
  sharedLedgerModifiedByVerifier: false,
  versionModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalArchivesReadOnly: true,
});

export const E205_ERROR_CODES = Object.freeze({
  INPUT_MISSING: 'input-missing',
  INPUT_PIN_MISMATCH: 'input-pin-mismatch',
  BINARY_STRUCTURE_INVALID: 'binary-structure-invalid',
  MODEL_INVARIANT: 'model-invariant',
  OUTPUT_DIRECTORY_INVALID: 'output-directory-invalid',
  OUTPUT_SHAPE_VIOLATION: 'output-shape-violation',
  OUTPUT_CONTENT_MISMATCH: 'output-content-mismatch',
  READBACK_INCOMPLETE: 'readback-incomplete',
  REPORT_MISSING: 'report-missing',
  REPORT_MISMATCH: 'report-mismatch',
  UNSUPPORTED_ARGUMENTS: 'unsupported-arguments',
});

export class E205Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E205Error';
    this.code = code;
  }
}

function requireCondition(condition, code, message) {
  if (!condition) {
    throw new E205Error(code, message);
  }
}

export const sha256 = (value) => createHash('sha256')
  .update(value)
  .digest('hex');

export function lineCount(input) {
  if (input.length === 0) return 0;
  const text = Buffer.isBuffer(input) ? input.toString('latin1') : String(input);
  if (text.length === 0) return 0;
  const lines = text.split(/\r\n|\r|\n/u);
  return lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
}

export function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export const stableJson = (value) => `${JSON.stringify(
  canonicalize(value),
  null,
  2,
)}\n`;

export const round = (value, digits = 6) => {
  const scale = 10 ** digits;
  return Math.round((value + Number.EPSILON) * scale) / scale;
};

export const hex = (buffer) => Buffer.from(buffer).toString('hex');

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/u,
  /\bAKIA[0-9A-Z]{16}\b/u,
  /\bgh[pousr]_[A-Za-z0-9_]{36,}\b/u,
  /\bsk-[A-Za-z0-9_-]{24,}\b/u,
  /\bpassword\s*[:=]\s*["'][^"']{6,}["']/iu,
]);

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(String(text))) {
      throw new E205Error(
        E205_ERROR_CODES.MODEL_INVARIANT,
        `${label} contains a secret-like pattern`,
      );
    }
  }
}

export const REPO_INPUT_PINS = Object.freeze([
  Object.freeze({
    id: 'client-binary',
    role: 'original Gayax client PE32/i386 binary',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4337664,
    lines: 31097,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'spawngroup-frm',
    role: 'SpawnGroup legacy MySQL FRM schema',
    path:
      'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.frm',
    bytes: 9184,
    lines: 16,
    sha256:
      '105a5835b950b7918be8c88208f86450bc3e23d046c3f6d77032d4efb34178de',
  }),
  Object.freeze({
    id: 'spawngroup-myd',
    role: 'SpawnGroup legacy MySQL MYD rows',
    path:
      'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.MYD',
    bytes: 1475174,
    lines: 3408,
    sha256:
      'd2f5380256936696e06230e32092728e446af177709b658d51000e2457b27a24',
  }),
  Object.freeze({
    id: 'objectspawn-frm',
    role: 'ObjectSpawn legacy MySQL FRM schema',
    path:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ObjectSpawn.frm',
    bytes: 8700,
    lines: 13,
    sha256:
      '9e7af6657e4ecde6097dde505a34b67996bab9a884a1f3018d77f2875b9615b4',
  }),
  Object.freeze({
    id: 'objectspawn-myd',
    role: 'ObjectSpawn legacy MySQL MYD rows',
    path:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ObjectSpawn.MYD',
    bytes: 40426,
    lines: 69,
    sha256:
      '11ce368cc907ed3d66c4cdb0b60ea502ff3c9fb3993f9a58befbdc959f745418',
  }),
  Object.freeze({
    id: 'height299-raw',
    role: 'archived server parent Zone 299 height grid',
    path: 'gayax-web/imports/gayax-server/zoned/height299.raw',
    bytes: 7872514,
    lines: 15815,
    sha256:
      '4ca3dd51963ec822e74e7a856a2a38d0e6b9a489bdd79a7a2c0d3b8145a7e968',
  }),
  Object.freeze({
    id: 'tinfo299-raw',
    role: 'archived server parent Zone 299 terrain-type grid',
    path: 'gayax-web/imports/gayax-server/zoned/tinfo299.raw',
    bytes: 3932160,
    lines: 1664,
    sha256:
      '670fe17232af8aecba5f92ef839de11b41b0908c51c4e00857ef1455c4a33c71',
  }),
  Object.freeze({
    id: 'e201-travel-objects-water',
    role: 'E201 frozen Zone 299 spawn/door cross-evidence input',
    path:
      'gayax-web/output/reverse-e201-zone299-scene-authority/'
      + 'travel-objects-water.json',
    bytes: 656733,
    lines: 22235,
    sha256:
      '4717d57838abb4c56b66dee423c1610dc57aba6c66e9a0dd226f71a676b8ce51',
  }),
]);

export const SERVER_BINARY_PIN = Object.freeze({
  id: 'zoned-server-binary',
  role: 'original zoned ELF32/i386 server binary snapshot',
  path: '$TEMP/gayax-re/server/home/game/newworld/zoned/zoned',
  bytes: 3380823,
  lines: 15225,
  sha256:
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
});

export const EXPECTED_CHILD_SPECS = Object.freeze([
  Object.freeze({
    zoneId: 200,
    localRect: Object.freeze({ x: 0, y: 4500, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([0, 576]),
  }),
  Object.freeze({
    zoneId: 201,
    localRect: Object.freeze({ x: 15000, y: 7000, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([1920, 896]),
  }),
  Object.freeze({
    zoneId: 202,
    localRect: Object.freeze({ x: 15000, y: 2000, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([1920, 256]),
  }),
  Object.freeze({
    zoneId: 203,
    localRect: Object.freeze({ x: 10000, y: 0, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([1280, 0]),
  }),
  Object.freeze({
    zoneId: 204,
    localRect: Object.freeze({ x: 5000, y: 2000, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([640, 256]),
  }),
]);

export const SPAWN_TYPE_NAMES = Object.freeze({
  1: 'SPAWN_PLAYER',
  2: 'SPAWN_NPC',
  3: 'SPAWN_PLAYER_CORPSE',
  4: 'SPAWN_NPC_CORPSE',
  5: 'SPAWN_ITEM',
  6: 'SPAWN_WAYPOINT',
  7: 'SPAWN_EDGE',
  8: 'SPAWN_OBJECT',
  9: 'SPAWN_MONEY',
  10: 'SPAWN_NEW',
});

export const EXPECTED_TABLE_SCHEMAS = Object.freeze({
  SpawnGroup: Object.freeze({
    recordLength: 46,
    rows: 32069,
    columns: Object.freeze([
      ['SpawnGroupID', 'int', 1, 4, 2],
      ['ZoneID', 'smallint', 5, 2, 6],
      ['EventID', 'smallint', 7, 2, 8],
      ['x', 'float', 9, 4, 10],
      ['y', 'float', 13, 4, 14],
      ['z', 'float', 17, 4, 18],
      ['radius', 'float', 21, 4, 22],
      ['respawnsec', 'int', 25, 4, 26],
      ['type', 'enum', 29, 1, 30],
      ['PatrolPathID', 'int', 30, 4, 31],
      ['heading', 'smallint', 34, 2, 35],
      ['LinkMobFlag', 'smallint', 36, 2, 37],
      ['LinkMobRadius', 'float', 38, 4, 39],
      ['TerritoryRadius', 'float', 42, 4, 43],
    ]),
  }),
  ObjectSpawn: Object.freeze({
    recordLength: 17,
    rows: 2378,
    columns: Object.freeze([
      ['ObjectSpawnId', 'int', 1, 4, 2],
      ['SpawnGroupId', 'int', 5, 4, 6],
      ['ObjectId', 'int', 9, 4, 10],
      ['CastleId', 'int', 13, 4, 14],
    ]),
  }),
});

export const EXPECTED_CENSUS = Object.freeze({
  spawnGroupRows: 32069,
  objectSpawnRows: 2378,
  zone299SpawnGroups: 3865,
  zone299SpawnTypeCounts: Object.freeze({
    SPAWN_NPC: 3472,
    SPAWN_ITEM: 6,
    SPAWN_OBJECT: 387,
  }),
  zone299RadiusZeroGroups: 546,
  zone299RadiusPositiveGroups: 3319,
  zone299RadiusNegativeGroups: 0,
  zone299JoinedObjectSpawns: 390,
  zone299JoinedObjectSpawnTypeCounts: Object.freeze({
    SPAWN_NPC: 3,
    SPAWN_OBJECT: 387,
  }),
  zone299DoorObjectSpawns: 3,
});

export const SAMPLE_SPECS = Object.freeze([
  Object.freeze({
    id: 2991921,
    kind: 'spawn-group',
    expectedGroup: Object.freeze({
      x: 11308.5,
      y: 6569.91015625,
      z: -110.4530029296875,
      radius: 150,
    }),
  }),
  Object.freeze({
    id: 2993594,
    kind: 'spawn-group',
    expectedGroup: Object.freeze({
      x: 2138.2900390625,
      y: 7284.41015625,
      z: -126.375,
      radius: 0,
    }),
  }),
  Object.freeze({
    id: 2990000,
    kind: 'spawn-group',
    expectedGroup: Object.freeze({
      x: -2253.719970703125,
      y: 6073.08984375,
      z: 158.48899841308594,
      radius: 100,
    }),
  }),
  Object.freeze({
    id: 2993318,
    kind: 'object-spawn',
    objectSpawnId: 29933180,
    objectId: 204000,
    objectModel: 2001,
    objectName: '人类',
    heading: 56,
    expectedGroup: Object.freeze({
      x: 3848.929931640625,
      y: 3402,
      z: 0,
      radius: 60,
    }),
  }),
  Object.freeze({
    id: 2993357,
    kind: 'object-spawn',
    objectSpawnId: 29933570,
    objectId: 204001,
    objectModel: 2001,
    objectName: '其他国家5',
    heading: 104,
    expectedGroup: Object.freeze({
      x: 5778.75,
      y: 4427.81982421875,
      z: 0,
      radius: 50,
    }),
  }),
  Object.freeze({
    id: 2993358,
    kind: 'object-spawn',
    objectSpawnId: 29933580,
    objectId: 204002,
    objectModel: 2001,
    objectName: '人类',
    heading: 104,
    expectedGroup: Object.freeze({
      x: 5804.7001953125,
      y: 4387.31005859375,
      z: 0,
      radius: 50,
    }),
  }),
]);

export const EXPECTED_SAMPLE_POINTS = Object.freeze({
  2991921: Object.freeze({
    childZoneId: 202,
    gridX: 39.488,
    gridY: 456.9485,
    corners: Object.freeze([16170, 16308, 16168, 16304]),
    interpolatedRaw: 16234.521264,
    terrainZ: 311.7260632,
    deltaTerrainMinusTableZ: 422.17906613,
    tileX: 1959,
    tileY: 712,
    tinfoOffset: 2108839,
    tinfoByte: 255,
  }),
  2993594: Object.freeze({
    childZoneId: 204,
    gridX: 145.701125,
    gridY: 548.4045,
    corners: Object.freeze([4922, 4922, 4922, 4922]),
    interpolatedRaw: 4922,
    terrainZ: -253.9,
    deltaTerrainMinusTableZ: -127.525,
    tileX: 785,
    tileY: 804,
    tinfoOffset: 1872145,
    tinfoByte: 16,
  }),
  2990000: Object.freeze({
    childZoneId: 200,
    gridX: 223.52384375,
    gridY: 73.3555,
    corners: Object.freeze([13178, 13180, 13154, 13152]),
    interpolatedRaw: 13169.7707816875,
    terrainZ: 158.488539084375,
    deltaTerrainMinusTableZ: -0.000459328711,
    tileX: 223,
    tileY: 649,
    tinfoOffset: 2268383,
    tinfoByte: 0,
  }),
  2993318: Object.freeze({
    childZoneId: 204,
    gridX: 364.66303125,
    gridY: 51.456,
    corners: Object.freeze([10000, 10000, 10000, 10000]),
    interpolatedRaw: 10000,
    terrainZ: 0,
    deltaTerrainMinusTableZ: 0,
    tileX: 1004,
    tileY: 307,
    tinfoOffset: 3144684,
    tinfoByte: 0,
  }),
  2993357: Object.freeze({
    childZoneId: 204,
    gridX: 611.68,
    gridY: 182.7609375,
    corners: Object.freeze([10000, 10000, 10000, 10000]),
    interpolatedRaw: 10000,
    terrainZ: 0,
    deltaTerrainMinusTableZ: 0,
    tileX: 1251,
    tileY: 438,
    tinfoOffset: 2809571,
    tinfoByte: 0,
  }),
  2993358: Object.freeze({
    childZoneId: 204,
    gridX: 615.001625,
    gridY: 177.5756875,
    corners: Object.freeze([10000, 10000, 10000, 10000]),
    interpolatedRaw: 10000,
    terrainZ: 0,
    deltaTerrainMinusTableZ: 0,
    tileX: 1255,
    tileY: 433,
    tinfoOffset: 2822375,
    tinfoByte: 0,
  }),
});

export const CLIENT_IMAGE_BASE = 0x00400000;
export const SERVER_IMAGE_BASE = 0x08048000;

export const EXPECTED_CLIENT_FUNCTION_SPANS = Object.freeze([
  Object.freeze({
    id: 'entity-spawn-ingest',
    name: 'FUN_00446ec0',
    startVa: 0x00446ec0,
    bytes: 2512,
    sha256:
      '1b12baa20ca5eba21fe0f900b900515c71a520f6be530c1e1e55daae34230723',
  }),
  Object.freeze({
    id: 'entity-name-model-ingest',
    name: 'FUN_00408ed0',
    startVa: 0x00408ed0,
    bytes: 2608,
    sha256:
      '4a4f810d7cd1f2c693603ada92e1320ff06c773bb9c29527588bd375fa910972',
  }),
  Object.freeze({
    id: 'entity-object-resolver',
    name: 'FUN_0040b530',
    startVa: 0x0040b530,
    bytes: 336,
    sha256:
      '24f1870ece4c53d64d00f8faddb13cea4de3bd850b6e072ec227536fe4b7a713',
  }),
  Object.freeze({
    id: 'entity-presentation-transform',
    name: 'FUN_0040bef0',
    startVa: 0x0040bef0,
    bytes: 2560,
    sha256:
      '3179f0a50aa9717aba56ca2fc528f457f1c03fdeeb82ce895955543dadf9d4f4',
  }),
]);

export const EXPECTED_SERVER_FUNCTION_SPANS = Object.freeze([
  Object.freeze({
    id: 'read-spawngroup-table',
    name: 'read_spawngroup_table',
    startVa: 0x08056d4c,
    bytes: 1502,
    sha256:
      '18e8d0abf8e440b32ab3a9813114aa3e6c218b8451f69a968b1186f682f814bc',
  }),
  Object.freeze({
    id: 'make-spawn-npc',
    name: 'make_spawn_npc',
    startVa: 0x08089e24,
    bytes: 1316,
    sha256:
      '282191ecec44f9a8378ce0975f00f39d27254cc4e9a953e470bd7f46724d9e8f',
  }),
  Object.freeze({
    id: 'make-spawn-object',
    name: 'make_spawn_object',
    startVa: 0x0808aa4c,
    bytes: 575,
    sha256:
      '095c85ebb9e78421699bc619e04c0027147ef0b5991263167e8e003eb7483281',
  }),
  Object.freeze({
    id: 'make-npc',
    name: 'make_npc',
    startVa: 0x0809a76c,
    bytes: 5040,
    sha256:
      'e3d36ebfd930fce0a6295d73cd3ae7f0e7bbc7f025c3c70b37b232a1b8effc3e',
  }),
  Object.freeze({
    id: 'send-zone-spawn-single',
    name: 'send_zone_spawn_single',
    startVa: 0x0808cda4,
    bytes: 2449,
    sha256:
      'd2b944b24061a618db5a27fdb218e984b527726da0fa1fd4c0b0bb24300d3fbf',
  }),
  Object.freeze({
    id: 'do-zone-spawn-98',
    name: 'DoZoneSpawn98',
    startVa: 0x0808de1c,
    bytes: 144,
    sha256:
      'a2e060452fd2863f856b9102fecc1f91da075767b33575ceacee2b67e9b860d4',
  }),
  Object.freeze({
    id: 'progress-path-traversal',
    name: 'progress_path_traversal',
    startVa: 0x080a7fb8,
    bytes: 503,
    sha256:
      '018162fedc815ba8d124d2a20ab1bec5e61e507588911de479d00e08bf17459e',
  }),
  Object.freeze({
    id: 'get-zpos-on-path',
    name: 'get_zPos_on_path',
    startVa: 0x080a81b0,
    bytes: 1664,
    sha256:
      '5ea3f70787b59e0a7be019894b220fe918fa71dcfe68087ce08f3280378ef04e',
  }),
  Object.freeze({
    id: 'get-zpos-on-map-position',
    name: 'get_zPos_on_map_position',
    startVa: 0x080fa7e8,
    bytes: 524,
    sha256:
      'd0a569b026d0204121be1b2e81f39d8e5aa1ee63e9b9080383fb7afc35543d4f',
  }),
  Object.freeze({
    id: 'relocate-spawn-on-tinfo',
    name: 'relocate_spawn_on_tinfo',
    startVa: 0x080fafe0,
    bytes: 284,
    sha256:
      'f2c193f1cf99e4ca971e353bb0f5244768332ca7d43b217bb290082af611f8dc',
  }),
  Object.freeze({
    id: 'is-blocking-spawn',
    name: 'is_blocking_spawn',
    startVa: 0x080fae70,
    bytes: 52,
    sha256:
      '898f6659bbb70973c5e4e7e67b0af19e65882b768b221fc1b80695c0018db94e',
  }),
  Object.freeze({
    id: 'is-spawn-in-water',
    name: 'is_spawn_in_water',
    startVa: 0x080fb400,
    bytes: 256,
    sha256:
      '8308e2786bc815844eaef35618ceb0dde310a4a01d6e78f12638aba4dd58855c',
  }),
  Object.freeze({
    id: 'is-point-in-water',
    name: 'is_point_in_water',
    startVa: 0x080fb500,
    bytes: 252,
    sha256:
      '70d69edbf516bf748b4ab35925346bebfd74b45337317ca690069b88d209878a',
  }),
]);

export const EXPECTED_CLIENT_DATA_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'client-position-scale-20',
    va: 0x0066ea40,
    bytes: 4,
    bytesHex: '0000a041',
    float32: 20,
  }),
]);

export const EXPECTED_SERVER_DATA_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'height-offset-10000',
    va: 0x08159b00,
    bytes: 4,
    bytesHex: '00401c46',
    float32: 10000,
  }),
  Object.freeze({
    id: 'height-divisor-axis-scale',
    va: 0x08159b04,
    bytes: 4,
    bytesHex: '0000a041',
    float32: 20,
  }),
  Object.freeze({
    id: 'tile-center-3-90625',
    va: 0x08159c9c,
    bytes: 4,
    bytesHex: '00007a40',
    float32: 3.90625,
  }),
  Object.freeze({
    id: 'tile-round-0-5',
    va: 0x08159ca0,
    bytes: 4,
    bytesHex: '0000003f',
    float32: 0.5,
  }),
  Object.freeze({
    id: 'grid-origin-min-x',
    va: 0x08167a20,
    bytes: 4,
    bytesHex: '00409cc5',
    float32: -5000,
  }),
  Object.freeze({
    id: 'grid-origin-max-x',
    va: 0x08167a24,
    bytes: 4,
    bytesHex: '00409c45',
    float32: 5000,
  }),
  Object.freeze({
    id: 'grid-origin-offset',
    va: 0x08167a30,
    bytes: 4,
    bytesHex: '00401c46',
    float32: 10000,
  }),
]);

export const EXPECTED_CLIENT_INSTRUCTION_ANCHORS = Object.freeze([
  ['entity_ingest_calls_name_model', 0x00446fa7, 'e8241ffcff'],
  ['spawn_x_load', 0x00446fdb, 'd9460c'],
  ['spawn_x_scale_20', 0x00446fe1, 'd80d40ea6600'],
  ['spawn_y_load', 0x00446feb, 'd94610'],
  ['spawn_y_scale_20', 0x00446fee, 'd80d40ea6600'],
  ['spawn_z_load', 0x0044700f, 'd94614'],
  ['spawn_z_scale_20', 0x00447014, 'd80d40ea6600'],
  ['state_position_lea', 0x00447008, '8d500c'],
  ['state_position_store_x', 0x00447012, '890a'],
  ['state_position_store_y', 0x0044701e, '894a04'],
  ['state_position_store_z', 0x00447029, '894a08'],
  ['renderer_calls_object_resolver', 0x0040c602, 'e829efffff'],
  ['renderer_copies_state_xyz', 0x0040c787,
    '8b530c8d4e5089118b43108941048b5314895108'],
  ['renderer_forwards_orientation', 0x0040c79b,
    '8b431c8b4b208b5318505152'],
  ['object_resolver_calls_lookup', 0x0040b563, 'e8b86c0200'],
  ['object_resolver_loads_mob_model', 0x0040b55b, '668bbeea000000'],
  ['object_resolver_stores_entity_object', 0x0040b57a, '899ea4050000'],
].map(([id, va, bytesHex]) => Object.freeze({ id, va, bytesHex })));

export const EXPECTED_SERVER_INSTRUCTION_ANCHORS = Object.freeze([
  ['spawn_table_store_x', 0x08056ece, 'd95c1014'],
  ['spawn_table_store_y', 0x08056ef0, 'd95c1018'],
  ['spawn_table_store_z', 0x08056f12, 'd95c101c'],
  ['spawn_table_store_radius', 0x08056f5b, 'd95c1020'],
  ['spawn_npc_group_calls_make_npc', 0x0808b9d6, 'e849e4ffff'],
  ['make_npc_radius_zero_branch', 0x0809b982, '837dc4007514'],
  ['make_npc_radius_zero_copy', 0x0809b988,
    '8b45dc8b550c8b521c8990a0060000'],
  ['make_npc_heightmap_gate', 0x0809b99c, '833d2080160800742f'],
  ['make_npc_calls_is_point_in_water', 0x0809b9ac, 'e84ffb0500'],
  ['make_npc_water_reject_branch', 0x0809b9b4, '85c0751c'],
  ['make_npc_calls_get_zpos_on_map_position', 0x0809b9bf, 'e824ee0500'],
  ['make_npc_store_sampled_terrain_z', 0x0809b9ca, 'd998a0060000'],
  ['make_npc_fallback_copy', 0x0809b9d4,
    '8b45dc8b550c8b521c8990a0060000'],
  ['make_spawn_npc_copy_x', 0x0808a143,
    '8b55fc8b45088b8098060000898254010000'],
  ['make_spawn_npc_copy_y', 0x0808a155,
    '8b55fc8b45088b809c060000898258010000'],
  ['make_spawn_npc_copy_z', 0x0808a167,
    '8b55fc8b45088b80a006000089825c010000'],
  ['make_spawn_npc_mirror_x', 0x0808a185,
    '8b55fc8b4508d98098060000dd9a54120000'],
  ['make_spawn_npc_mirror_y', 0x0808a197,
    '8b55fc8b4508d9809c060000dd9a5c120000'],
  ['make_spawn_npc_mirror_z', 0x0808a1a9,
    '8b55fc8b4508d980a0060000dd9a64120000'],
  ['make_spawn_object_copy_x', 0x0808ab0d,
    '8b55fc8b45088b4030898254010000'],
  ['make_spawn_object_copy_y', 0x0808ab1c,
    '8b55fc8b45088b4034898258010000'],
  ['make_spawn_object_copy_z', 0x0808ab2b,
    '8b55fc8b45088b403889825c010000'],
  ['send_zone_spawn_single_copy_x', 0x0808ce3f,
    '8b450c8b80540100008985c4feffff'],
  ['send_zone_spawn_single_copy_y', 0x0808ce4e,
    '8b450c8b80580100008985c8feffff'],
  ['send_zone_spawn_single_copy_z', 0x0808ce5d,
    '8b450c8b805c0100008985ccfeffff'],
  ['do_zone_spawn98_header', 0x0808de75,
    '66c740048cb38b45fc66c7400628018b45fc66c74008b101'],
  ['get_zpos_heightmap_gate', 0x080fa7f3, '833d20801608007508'],
  ['get_zpos_calls_bilinear', 0x080fa9ce, 'e8f522fbff83c430d95dec'],
  ['get_zpos_10000_then_divide_20', 0x080fa9dc,
    'd905009b1508dee9d905049b1508def9'],
  ['is_blocking_spawn_shift_and_range', 0x080fae82,
    '66d1f8988945fc837dfc027f0d'],
  ['is_blocking_spawn_return_true', 0x080fae95, 'b801000000eb05'],
  ['relocate_spawn_head', 0x080fafe0, '5589e55383ec14e8b4eaf4'],
  ['relocate_spawn_calls_blocking_test', 0x080fb00a,
    'e861feffff83c41085c07506'],
  ['relocate_spawn_index_and_increment', 0x080fb0de,
    '8b45f46bd8048b0d140919088b45f86bd0048b0419fe441002'],
  ['relocate_spawn_increments_cell_plus_2', 0x080fb0f3, 'fe441002'],
  ['progress_path_calls_get_zpos_on_path', 0x080a8082, 'e829010000'],
].map(([id, va, bytesHex]) => Object.freeze({ id, va, bytesHex })));

export const ASSERTION_IDS = Object.freeze([
  'E205-A01-input-pins-match',
  'E205-A02-client-spans-anchors-match',
  'E205-A03-server-spans-anchors-match',
  'E205-A04-table-schema-and-census-match',
  'E205-A05-six-samples-raw-db-exact',
  'E205-A06-terrain-and-tinfo-coordinate-math-match',
  'E205-A07-six-samples-terrain-and-tinfo-exact',
  'E205-A08-radius-positive-sample-conditional-branch',
  'E205-A09-radius-zero-sample-preserves-table-z',
  'E205-A10-radius-positive-land-center-matches-table-z',
  'E205-A11-object-doors-preserve-table-z',
  'E205-A12-make-npc-branch-order-and-binary-anchors',
  'E205-A13-spawn-builders-and-wire-copy-without-grounding',
  'E205-A14-client-scale-20-and-presentation-copy',
  'E205-A15-blocker-water-forbid-predicates-are-distinct',
  'E205-A16-e201-cross-evidence-closes-raw-join',
  'E205-A17-runtime-residuals-explicitly-open',
  'E205-A18-path-traversal-grounding-is-separate-from-initial-spawn',
]);

export function artifactIdentity(logicalPath, buffer) {
  return {
    path: logicalPath,
    bytes: buffer.length,
    lines: lineCount(buffer),
    sha256: sha256(buffer),
  };
}

function readRepoAbsolute(rootDirectory, relativePath) {
  return fs.readFileSync(
    path.join(path.resolve(rootDirectory), ...relativePath.split('/')),
  );
}

function readPinnedFiles(
  rootDirectory = REPO_ROOT,
  serverBinaryPath = DEFAULT_SERVER_BINARY,
) {
  const resolvedRoot = path.resolve(rootDirectory);
  const pins = [];
  const buffers = {};
  for (const pin of REPO_INPUT_PINS) {
    const absolutePath = path.join(resolvedRoot, ...pin.path.split('/'));
    requireCondition(
      fs.existsSync(absolutePath) && fs.statSync(absolutePath).isFile(),
      E205_ERROR_CODES.INPUT_MISSING,
      `${pin.id}: ${pin.path}`,
    );
    const buffer = fs.readFileSync(absolutePath);
    const identity = artifactIdentity(pin.path, buffer);
    requireCondition(
      identity.bytes === pin.bytes
        && identity.lines === pin.lines
        && identity.sha256 === pin.sha256,
      E205_ERROR_CODES.INPUT_PIN_MISMATCH,
      `${pin.id} drifted: expected ${pin.bytes}/${pin.lines}/${pin.sha256}; `
        + `got ${identity.bytes}/${identity.lines}/${identity.sha256}`,
    );
    pins.push({
      id: pin.id,
      role: pin.role,
      ...identity,
      matched: true,
    });
    buffers[pin.id] = buffer;
  }
  const resolvedServer = path.resolve(serverBinaryPath);
  requireCondition(
    fs.existsSync(resolvedServer) && fs.statSync(resolvedServer).isFile(),
    E205_ERROR_CODES.INPUT_MISSING,
    `${SERVER_BINARY_PIN.id}: ${resolvedServer}`,
  );
  const serverBuffer = fs.readFileSync(resolvedServer);
  const serverIdentity = artifactIdentity(
    SERVER_BINARY_PIN.path,
    serverBuffer,
  );
  requireCondition(
    serverIdentity.bytes === SERVER_BINARY_PIN.bytes
      && serverIdentity.lines === SERVER_BINARY_PIN.lines
      && serverIdentity.sha256 === SERVER_BINARY_PIN.sha256,
    E205_ERROR_CODES.INPUT_PIN_MISMATCH,
    `${SERVER_BINARY_PIN.id} drifted: expected `
      + `${SERVER_BINARY_PIN.bytes}/${SERVER_BINARY_PIN.lines}/`
      + `${SERVER_BINARY_PIN.sha256}; got ${serverIdentity.bytes}/`
      + `${serverIdentity.lines}/${serverIdentity.sha256}`,
  );
  pins.push({
    id: SERVER_BINARY_PIN.id,
    role: SERVER_BINARY_PIN.role,
    ...serverIdentity,
    matched: true,
  });
  buffers[SERVER_BINARY_PIN.id] = serverBuffer;
  return { pins, buffers };
}

export function verifyPinnedFiles(
  rootDirectory = REPO_ROOT,
  serverBinaryPath = DEFAULT_SERVER_BINARY,
) {
  return readPinnedFiles(rootDirectory, serverBinaryPath).pins;
}

function parsePe(buffer) {
  requireCondition(
    Buffer.isBuffer(buffer) && buffer.length > 0x100,
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'client binary is truncated',
  );
  requireCondition(
    buffer.toString('ascii', 0, 2) === 'MZ',
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'MZ signature missing',
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  requireCondition(
    peOffset >= 0x40 && peOffset + 0xf8 <= buffer.length,
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'PE offset out of range',
  );
  requireCondition(
    buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\u0000\u0000',
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'PE signature missing',
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  requireCondition(
    machine === 0x014c && magic === 0x010b,
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    `expected PE32/i386, got machine=0x${machine.toString(16)} `
      + `magic=0x${magic.toString(16)}`,
  );
  const sectionTable = optionalOffset + optionalSize;
  requireCondition(
    sectionTable + sectionCount * 40 <= buffer.length,
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'PE section table out of range',
  );
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTable + index * 40;
    sections.push({
      name: buffer
        .subarray(offset, offset + 8)
        .toString('ascii')
        .replace(/\u0000.*$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  const vaToOffset = (va) => {
    const relative = va - imageBase;
    const section = sections.find((candidate) => (
      relative >= candidate.virtualAddress
      && relative < candidate.virtualAddress + candidate.rawSize
    ));
    requireCondition(
      Boolean(section),
      E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `client VA 0x${va.toString(16)} is outside raw sections`,
    );
    return section.rawOffset + relative - section.virtualAddress;
  };
  return {
    format: 'PE32/i386',
    imageBase,
    peOffset,
    sections,
    vaToOffset,
  };
}

function parseElf32(buffer) {
  requireCondition(
    Buffer.isBuffer(buffer) && buffer.length > 0x100,
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'server binary is truncated',
  );
  requireCondition(
    buffer.readUInt32BE(0) === 0x7f454c46,
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'ELF signature missing',
  );
  requireCondition(
    buffer[4] === 1 && buffer[5] === 1,
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'expected ELF32 little-endian',
  );
  const type = buffer.readUInt16LE(16);
  const machine = buffer.readUInt16LE(18);
  requireCondition(
    type === 2 && machine === 3,
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    `expected ET_EXEC/i386, got type=${type} machine=${machine}`,
  );
  const sectionOffset = buffer.readUInt32LE(32);
  const sectionEntrySize = buffer.readUInt16LE(46);
  const sectionCount = buffer.readUInt16LE(48);
  requireCondition(
    sectionEntrySize >= 40
      && sectionOffset + sectionEntrySize * sectionCount <= buffer.length,
    E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'ELF section table out of range',
  );
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionOffset + index * sectionEntrySize;
    sections.push({
      type: buffer.readUInt32LE(offset + 4),
      fileOffset: buffer.readUInt32LE(offset + 16),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      fileSize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 8),
    });
  }
  const vaToOffset = (va) => {
    const section = sections.find((candidate) => (
      candidate.type === 1
      && va >= candidate.virtualAddress
      && va < candidate.virtualAddress + candidate.fileSize
    ));
    requireCondition(
      Boolean(section),
      E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `server VA 0x${va.toString(16)} is outside PT_LOAD sections`,
    );
    return section.fileOffset + va - section.virtualAddress;
  };
  return {
    format: 'ELF32/i386',
    imageBase: 0x08048000,
    sections,
    vaToOffset,
  };
}

function analyzeSpans(image, expectedSpans) {
  return expectedSpans.map((span) => {
    const offset = image.vaToOffset(span.startVa);
    const endOffset = offset + span.bytes;
    requireCondition(
      endOffset <= image.buffer.length,
      E205_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `${span.name} span exceeds binary`,
    );
    const slice = image.buffer.subarray(offset, endOffset);
    return {
      ...span,
      endExclusiveVa: span.startVa + span.bytes,
      actualSha256: sha256(slice),
      matched: sha256(slice) === span.sha256,
    };
  });
}

function analyzeByteAnchors(image, expectedAnchors, dataAnchors = false) {
  return expectedAnchors.map((anchor) => {
    const offset = image.vaToOffset(anchor.va);
    const bytes = anchor.bytes ?? anchor.bytesHex.length / 2;
    const slice = image.buffer.subarray(offset, offset + bytes);
    const actualBytesHex = hex(slice);
    const base = {
      id: anchor.id,
      va: `0x${anchor.va.toString(16).padStart(8, '0')}`,
      bytes,
      bytesHex: actualBytesHex,
      matched: actualBytesHex === anchor.bytesHex,
    };
    if (dataAnchors) {
      base.float32 = slice.readFloatLE(0);
      base.expectedFloat32 = anchor.float32;
      base.float32Matched = Math.abs(base.float32 - anchor.float32) < 1e-9;
    }
    return base;
  });
}

export function analyzeClientBinary(buffer) {
  const image = parsePe(buffer);
  image.buffer = buffer;
  const spans = analyzeSpans(image, EXPECTED_CLIENT_FUNCTION_SPANS);
  const dataAnchors = analyzeByteAnchors(
    image,
    EXPECTED_CLIENT_DATA_ANCHORS,
    true,
  );
  const anchors = analyzeByteAnchors(
    image,
    EXPECTED_CLIENT_INSTRUCTION_ANCHORS,
  );
  return {
    format: image.format,
    imageBase: image.imageBase,
    sections: image.sections,
    spans,
    dataAnchors,
    anchors,
  };
}

export function analyzeServerBinary(buffer) {
  const image = parseElf32(buffer);
  image.buffer = buffer;
  const spans = analyzeSpans(image, EXPECTED_SERVER_FUNCTION_SPANS);
  const dataAnchors = analyzeByteAnchors(
    image,
    EXPECTED_SERVER_DATA_ANCHORS,
    true,
  );
  const anchors = analyzeByteAnchors(
    image,
    EXPECTED_SERVER_INSTRUCTION_ANCHORS,
  );
  return {
    format: image.format,
    imageBase: image.imageBase,
    sectionCount: image.sections.length,
    spans,
    dataAnchors,
    anchors,
  };
}

function expectedColumnsMatch(actual, expected) {
  return actual.length === expected.length && actual.every((column, index) => {
    const [name, type, dataOffset, recordWidth, recordPosition] =
      expected[index];
    return column.name === name
      && column.type === type
      && column.dataOffset === dataOffset
      && column.recordWidth === recordWidth
      && column.recordPosition === recordPosition;
  });
}

function analyzeTable(table, expected, label) {
  requireCondition(
    table.recordLength === expected.recordLength
      && table.rows.length === expected.rows
      && expectedColumnsMatch(table.columns, expected.columns),
    E205_ERROR_CODES.MODEL_INVARIANT,
    `${label} schema or census drifted`,
  );
  return {
    recordLength: table.recordLength,
    rowCount: table.rows.length,
    physicalRowCount: table.physicalRowCount,
    columns: table.columns.map((column) => ({
      name: column.name,
      type: column.type,
      dataOffset: column.dataOffset,
      recordWidth: column.recordWidth,
      recordPosition: column.recordPosition,
      intervalLabels: column.intervalLabels,
    })),
  };
}

function countValues(rows, selector) {
  return Object.fromEntries(
    [...rows.reduce((accumulator, row) => {
      const key = selector(row);
      accumulator.set(key, (accumulator.get(key) ?? 0) + 1);
      return accumulator;
    }, new Map())]
      .sort(([left], [right]) => left.localeCompare(right)),
  );
}

function findExactlyOne(rows, key, value, label) {
  const matches = rows.filter((row) => Number(row[key]) === Number(value));
  requireCondition(
    matches.length === 1,
    E205_ERROR_CODES.MODEL_INVARIANT,
    `${label}: expected one row for ${key}=${value}, got ${matches.length}`,
  );
  return matches[0];
}

function childForParentLocal(parentLocalX, parentLocalY) {
  return EXPECTED_CHILD_SPECS.find((spec) => (
    parentLocalX >= spec.localRect.x
    && parentLocalX <= spec.localRect.x + spec.localRect.width
    && parentLocalY >= spec.localRect.y
    && parentLocalY <= spec.localRect.y + spec.localRect.height
  )) ?? null;
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function sampleParentTerrain(
  heightBuffer,
  tinfoBuffer,
  worldX,
  worldY,
) {
  requireCondition(
    heightBuffer.length === PARENT_GRID.heightColumns
      * PARENT_GRID.heightRows * 2,
    E205_ERROR_CODES.MODEL_INVARIANT,
    'height299.raw length drifted',
  );
  requireCondition(
    tinfoBuffer.length === PARENT_GRID.tinfoColumns * PARENT_GRID.tinfoRows,
    E205_ERROR_CODES.MODEL_INVARIANT,
    'tinfo299.raw length drifted',
  );
  const parentLocalX = worldX - PARENT_BOUNDS.minX;
  const parentLocalY = worldY - PARENT_BOUNDS.minY;
  requireCondition(
    parentLocalX >= 0 && parentLocalX <= PARENT_BOUNDS.width
      && parentLocalY >= 0 && parentLocalY <= PARENT_BOUNDS.height,
    E205_ERROR_CODES.MODEL_INVARIANT,
    `point (${worldX},${worldY}) is outside parent bounds`,
  );
  const child = childForParentLocal(parentLocalX, parentLocalY);
  requireCondition(
    Boolean(child),
    E205_ERROR_CODES.MODEL_INVARIANT,
    `point (${worldX},${worldY}) is outside child rects`,
  );
  const childLocalX = parentLocalX - child.localRect.x;
  const childLocalY = parentLocalY - child.localRect.y;
  const gridX = childLocalX / TILE_WORLD_SIZE;
  const gridY = childLocalY / TILE_WORLD_SIZE;
  const x0 = clamp(Math.floor(gridX), 0, 640);
  const y0 = clamp(Math.floor(gridY), 0, 640);
  const x1 = clamp(x0 + 1, 0, 640);
  const y1 = clamp(y0 + 1, 0, 640);
  const fractionX = gridX - x0;
  const fractionY = gridY - y0;
  const readHeight = (vertexX, vertexY) => {
    const parentTileX = child.baseParentTile[0] + vertexX;
    const parentTileY = child.baseParentTile[1] + vertexY;
    const rawRow = PARENT_GRID.heightLastRow - parentTileY;
    const offset = (rawRow * PARENT_GRID.heightColumns + parentTileX) * 2;
    return heightBuffer.readUInt16LE(offset);
  };
  const h00 = readHeight(x0, y0);
  const h10 = readHeight(x1, y0);
  const h01 = readHeight(x0, y1);
  const h11 = readHeight(x1, y1);
  const interpolatedRaw = h00 * (1 - fractionX) * (1 - fractionY)
    + h10 * fractionX * (1 - fractionY)
    + h01 * (1 - fractionX) * fractionY
    + h11 * fractionX * fractionY;
  const terrainZ = (interpolatedRaw - 10000) / 20;
  const tileX = clamp(
    Math.trunc(0.5 + (parentLocalX - 3.90625) / TILE_WORLD_SIZE),
    0,
    PARENT_GRID.tinfoColumns - 1,
  );
  const tileY = clamp(
    Math.trunc(0.5 + (parentLocalY - 3.90625) / TILE_WORLD_SIZE),
    0,
    PARENT_GRID.tinfoRows - 1,
  );
  const tinfoRow = PARENT_GRID.tinfoLastRow - tileY;
  const tinfoOffset = tinfoRow * PARENT_GRID.tinfoColumns + tileX;
  const tinfoByte = tinfoBuffer.readUInt8(tinfoOffset);
  const tinfo = {
    tileX,
    tileY,
    rawRow: tinfoRow,
    rawColumn: tileX,
    offset: tinfoOffset,
    byte: tinfoByte,
    lowThreeBits: tinfoByte & 7,
    isWater: (tinfoByte & 7) === 5,
    isForbidden: (tinfoByte & 0x80) !== 0,
  };
  return {
    world: { x: worldX, y: worldY },
    parentLocal: { x: parentLocalX, y: parentLocalY },
    childZoneId: child.zoneId,
    childLocal: { x: childLocalX, y: childLocalY },
    grid: {
      x: gridX,
      y: gridY,
      x0,
      y0,
      x1,
      y1,
      fractionX,
      fractionY,
    },
    corners: [h00, h10, h01, h11],
    interpolatedRaw,
    terrainZ,
    tinfo,
  };
}

export function evaluateMobSpawnGrounding({
  storedZ,
  roundedRadius,
  hasHeightmap,
  finalXY = null,
  isPointInWater = () => false,
  sampleTerrainZ = () => storedZ,
}) {
  requireCondition(
    Number.isFinite(storedZ) && Number.isFinite(roundedRadius),
    E205_ERROR_CODES.MODEL_INVARIANT,
    'storedZ and roundedRadius must be finite',
  );
  if (roundedRadius <= 0) {
    return {
      z: storedZ,
      branch: 'radius-zero-preserve-table-z',
      radiusPositive: false,
      heightmapTested: false,
      waterTested: false,
      terrainSampled: false,
      finalXY: null,
    };
  }
  requireCondition(
    Array.isArray(finalXY) && finalXY.length === 2,
    E205_ERROR_CODES.MODEL_INVARIANT,
    'radius-positive mob grounding requires finalXY',
  );
  if (!hasHeightmap) {
    return {
      z: storedZ,
      branch: 'radius-positive-no-heightmap-preserve-table-z',
      radiusPositive: true,
      heightmapTested: true,
      waterTested: false,
      terrainSampled: false,
      finalXY: [...finalXY],
    };
  }
  if (isPointInWater(finalXY)) {
    return {
      z: storedZ,
      branch: 'radius-positive-water-preserve-table-z',
      radiusPositive: true,
      heightmapTested: true,
      waterTested: true,
      terrainSampled: false,
      finalXY: [...finalXY],
    };
  }
  return {
    z: sampleTerrainZ(finalXY),
    branch: 'radius-positive-land-sample-terrain-z',
    radiusPositive: true,
    heightmapTested: true,
    waterTested: true,
    terrainSampled: true,
    finalXY: [...finalXY],
  };
}

export function evaluateObjectSpawnGrounding({ storedZ }) {
  return {
    z: storedZ,
    branch: 'object-path-preserve-table-z',
    radiusTested: false,
    heightmapTested: false,
    waterTested: false,
    terrainSampled: false,
  };
}

export function clientWirePosition(position, scale = 20) {
  requireCondition(
    Array.isArray(position) && position.length === 3,
    E205_ERROR_CODES.MODEL_INVARIANT,
    'client position requires three coordinates',
  );
  return position.map((value) => value * scale);
}

export function isBlockingSpawnFlags(flagsWord) {
  requireCondition(
    Number.isInteger(flagsWord),
    E205_ERROR_CODES.MODEL_INVARIANT,
    'flagsWord must be an integer',
  );
  const signed16 = (flagsWord << 16) >> 16;
  const shifted = signed16 >> 1;
  return shifted === 1 || shifted === 2;
}

export function applyRelocateSpawnOnTinfo({
  hasTinfo,
  spawnFlags,
  blockerCount = 0,
}) {
  requireCondition(
    Number.isInteger(blockerCount)
      && blockerCount >= 0
      && blockerCount <= 255,
    E205_ERROR_CODES.MODEL_INVARIANT,
    'blockerCount must be a uint8',
  );
  if (!hasTinfo || !isBlockingSpawnFlags(spawnFlags)) {
    return {
      increment: 0,
      blockerCountBefore: blockerCount,
      blockerCountAfter: blockerCount,
      branch: hasTinfo
        ? 'non-blocking-spawn-no-increment'
        : 'no-tinfo-no-increment',
    };
  }
  return {
    increment: 1,
    blockerCountBefore: blockerCount,
    blockerCountAfter: (blockerCount + 1) & 0xff,
    branch: 'blocking-spawn-increment-runtime-tinfo-cell-plus-2',
  };
}

export function classifyTinfoByte(value) {
  requireCondition(
    Number.isInteger(value) && value >= 0 && value <= 255,
    E205_ERROR_CODES.MODEL_INVARIANT,
    'tinfo byte must be a uint8',
  );
  return {
    byte: value,
    lowThreeBits: value & 7,
    isWater: (value & 7) === 5,
    isForbidden: (value & 0x80) !== 0,
  };
}

function analyzeTables(buffers) {
  const spawnGroupTable = readLegacyTableBuffers(
    buffers['spawngroup-frm'],
    buffers['spawngroup-myd'],
  );
  const objectSpawnTable = readLegacyTableBuffers(
    buffers['objectspawn-frm'],
    buffers['objectspawn-myd'],
  );
  const spawnGroupsSchema = analyzeTable(
    spawnGroupTable,
    EXPECTED_TABLE_SCHEMAS.SpawnGroup,
    'SpawnGroup',
  );
  const objectSpawnsSchema = analyzeTable(
    objectSpawnTable,
    EXPECTED_TABLE_SCHEMAS.ObjectSpawn,
    'ObjectSpawn',
  );
  const zone299Groups = spawnGroupTable.rows.filter(
    (row) => Number(row.ZoneID) === PARENT_ZONE_ID,
  );
  const zone299GroupIds = new Set(
    zone299Groups.map((row) => Number(row.SpawnGroupID)),
  );
  const groupById = new Map(
    zone299Groups.map((row) => [Number(row.SpawnGroupID), row]),
  );
  const zone299ObjectSpawns = objectSpawnTable.rows.filter(
    (row) => zone299GroupIds.has(Number(row.SpawnGroupId)),
  );
  const objectSpawnsByGroupId = new Map();
  for (const row of zone299ObjectSpawns) {
    const key = Number(row.SpawnGroupId);
    const list = objectSpawnsByGroupId.get(key) ?? [];
    list.push(row);
    objectSpawnsByGroupId.set(key, list);
  }
  const spawnTypeCounts = countValues(
    zone299Groups,
    (row) => SPAWN_TYPE_NAMES[Number(row.type)] ?? `UNKNOWN_${row.type}`,
  );
  const joinedTypeCounts = countValues(
    zone299ObjectSpawns,
    (row) => SPAWN_TYPE_NAMES[
      Number(groupById.get(Number(row.SpawnGroupId)).type)
    ],
  );
  const doorObjectSpawns = zone299ObjectSpawns.filter(
    (row) => Number(row.ObjectId) >= 204000 && Number(row.ObjectId) <= 204002,
  );
  return {
    spawnGroupTable,
    objectSpawnTable,
    schemas: {
      SpawnGroup: spawnGroupsSchema,
      ObjectSpawn: objectSpawnsSchema,
    },
    zone299Groups,
    groupById,
    zone299ObjectSpawns,
    objectSpawnsByGroupId,
    doorObjectSpawns,
    stats: {
      spawnGroupRows: spawnGroupTable.rows.length,
      objectSpawnRows: objectSpawnTable.rows.length,
      zone299SpawnGroups: zone299Groups.length,
      zone299SpawnTypeCounts: spawnTypeCounts,
      zone299RadiusZeroGroups: zone299Groups.filter(
        (row) => Number(row.radius) === 0,
      ).length,
      zone299RadiusPositiveGroups: zone299Groups.filter(
        (row) => Number(row.radius) > 0,
      ).length,
      zone299RadiusNegativeGroups: zone299Groups.filter(
        (row) => Number(row.radius) < 0,
      ).length,
      zone299JoinedObjectSpawns: zone299ObjectSpawns.length,
      zone299JoinedObjectSpawnTypeCounts: joinedTypeCounts,
      zone299DoorObjectSpawns: doorObjectSpawns.length,
    },
  };
}

function analyzeE201CrossEvidence(buffer, tables, samples) {
  const document = JSON.parse(buffer.toString('utf8'));
  const spawnAudit = document.spawnsAndObjects;
  const npcGrounding = document.layoutAndGrounding.npcGrounding;
  const doorRows = spawnAudit.objectSpawns.doors.map((row) => ({
    objectSpawnId: row.ObjectSpawnId,
    spawnGroupId: row.SpawnGroupId,
    objectId: row.ObjectId,
    childZoneId: row.childZoneId,
    category: row.object.category,
    model: row.object.model,
    name: row.object.name,
    x: row.spawnGroup.x,
    y: row.spawnGroup.y,
    z: row.spawnGroup.z,
    radius: row.spawnGroup.radius,
    heading: row.spawnGroup.heading,
  }));
  const doorSamples = samples.filter((sample) => sample.kind === 'object-spawn');
  return {
    evidenceId: document.evidenceId,
    round: document.round,
    schema: document.schema,
    sourcePath:
      'gayax-web/output/reverse-e201-zone299-scene-authority/'
      + 'travel-objects-water.json',
    rawJoinChecks: {
      spawnGroupCount: {
        raw: tables.stats.zone299SpawnGroups,
        e201: spawnAudit.spawnGroups.count,
        matched: tables.stats.zone299SpawnGroups
          === spawnAudit.spawnGroups.count,
      },
      spawnGroupTypeCounts: {
        raw: tables.stats.zone299SpawnTypeCounts,
        e201: spawnAudit.spawnGroups.byType,
        matched: stableJson(tables.stats.zone299SpawnTypeCounts)
          === stableJson(spawnAudit.spawnGroups.byType),
      },
      objectSpawnCount: {
        raw: tables.stats.zone299JoinedObjectSpawns,
        e201: spawnAudit.objectSpawns.count,
        matched: tables.stats.zone299JoinedObjectSpawns
          === spawnAudit.objectSpawns.count,
      },
      objectSpawnCategoryCounts: {
        raw: Object.fromEntries(
          doorRows.map((row) => [row.category, doorRows.length]),
        ),
        e201: spawnAudit.objectSpawns.categoryCounts,
        matched: spawnAudit.objectSpawns.categoryCounts.door === 3
          && tables.doorObjectSpawns.length === 3,
      },
      objectSpawnGroupTypeCounts: {
        raw: tables.stats.zone299JoinedObjectSpawnTypeCounts,
        e201: spawnAudit.objectSpawns.spawnGroupTypeCounts,
        matched:
          stableJson(tables.stats.zone299JoinedObjectSpawnTypeCounts)
          === stableJson(spawnAudit.objectSpawns.spawnGroupTypeCounts),
      },
    },
    doors: {
      e201: doorRows,
      raw: tables.doorObjectSpawns.map((row) => ({
        objectSpawnId: Number(row.ObjectSpawnId),
        spawnGroupId: Number(row.SpawnGroupId),
        objectId: Number(row.ObjectId),
        rawObjectRecord: row,
      })),
      matched: doorSamples.length === 3 && doorRows.length === 3
        && doorSamples.every((sample) => {
          const cross = doorRows.find(
            (row) => row.objectSpawnId === sample.objectSpawnId,
          );
          return cross
            && cross.spawnGroupId === sample.spawnGroupId
            && cross.objectId === sample.objectId
            && cross.childZoneId === 204
            && cross.category === 'door'
            && cross.model === sample.objectModel
            && cross.name === sample.objectName
            && cross.x === sample.spawnGroup.x
            && cross.y === sample.spawnGroup.y
            && cross.z === sample.spawnGroup.z
            && cross.radius === sample.spawnGroup.radius
            && cross.heading === sample.spawnGroup.heading;
        }),
    },
    diagnosticSamples: {
      embeddedTop: {
        groupId: npcGrounding.topOutliers[0].groupId,
        tableZ: npcGrounding.topOutliers[0].tableZ,
        terrainZ: npcGrounding.topOutliers[0].terrainZ,
        matched:
          npcGrounding.topOutliers[0].groupId === 2991921
          && Math.abs(npcGrounding.topOutliers[0].tableZ - (-110.453)) < 0.001
          && Math.abs(npcGrounding.topOutliers[0].terrainZ - 311.7261)
            < 0.001,
      },
      floatingTop: {
        groupId: npcGrounding.floatingWitnesses[0].groupId,
        tableZ: npcGrounding.floatingWitnesses[0].tableZ,
        terrainZ: npcGrounding.floatingWitnesses[0].terrainZ,
        matched:
          npcGrounding.floatingWitnesses[0].groupId === 2993594
          && npcGrounding.floatingWitnesses[0].tableZ === -126.375
          && npcGrounding.floatingWitnesses[0].terrainZ === -253.9,
      },
    },
    note:
      'E201 center-table diagnostics are preserved as inputs, not runtime truth; '
      + 'E205 binary semantics distinguish radius-zero preservation, randomized '
      + 'radius-positive terrain sampling, object Z preservation and client '
      + 'scale-20 presentation.',
  };
}

function analyzeSamples(buffers, tables) {
  const height = buffers['height299-raw'];
  const tinfo = buffers['tinfo299-raw'];
  return SAMPLE_SPECS.map((spec) => {
    const group = findExactlyOne(
      tables.zone299Groups,
      'SpawnGroupID',
      spec.id,
      'SpawnGroup',
    );
    let objectRow = null;
    if (spec.kind === 'object-spawn') {
      objectRow = findExactlyOne(
        tables.zone299ObjectSpawns,
        'ObjectSpawnId',
        spec.objectSpawnId,
        'ObjectSpawn',
      );
      requireCondition(
        Number(objectRow.SpawnGroupId) === spec.id
          && Number(objectRow.ObjectId) === spec.objectId,
        E205_ERROR_CODES.MODEL_INVARIANT,
        `sample ${spec.id} object join drifted`,
      );
    }
    const terrain = sampleParentTerrain(
      height,
      tinfo,
      Number(group.x),
      Number(group.y),
    );
    const groupSummary = {
      spawnGroupId: Number(group.SpawnGroupID),
      zoneId: Number(group.ZoneID),
      eventId: Number(group.EventID),
      x: Number(group.x),
      y: Number(group.y),
      z: Number(group.z),
      radius: Number(group.radius),
      respawnSeconds: Number(group.respawnsec),
      typeCode: Number(group.type),
      typeName: SPAWN_TYPE_NAMES[Number(group.type)],
      patrolPathId: Number(group.PatrolPathID),
      heading: Number(group.heading),
      linkMobFlag: Number(group.LinkMobFlag),
      linkMobRadius: Number(group.LinkMobRadius),
      territoryRadius: Number(group.TerritoryRadius),
    };
    const objectSummary = objectRow
      ? {
        objectSpawnId: Number(objectRow.ObjectSpawnId),
        spawnGroupId: Number(objectRow.SpawnGroupId),
        objectId: Number(objectRow.ObjectId),
        castleId: Number(objectRow.CastleId),
      }
      : null;
    const radiusRoundedForSample = groupSummary.radius;
    const conditionalLandModel = evaluateMobSpawnGrounding({
      storedZ: groupSummary.z,
      roundedRadius: radiusRoundedForSample,
      hasHeightmap: true,
      finalXY: [groupSummary.x, groupSummary.y],
      isPointInWater: () => terrain.tinfo.isWater,
      sampleTerrainZ: () => terrain.terrainZ,
    });
    const objectModel = objectRow
      ? evaluateObjectSpawnGrounding({ storedZ: groupSummary.z })
      : null;
    const conditionallyFinalAtCenter = objectRow
      ? objectModel
      : conditionalLandModel;
    const wirePositionAtStoredCoordinatesOnly = objectRow
      || groupSummary.radius === 0
      ? clientWirePosition([
        groupSummary.x,
        groupSummary.y,
        conditionallyFinalAtCenter.z,
      ])
      : null;
    return {
      sampleId: spec.id,
      kind: spec.kind,
      spawnGroupId: Number(group.SpawnGroupID),
      objectSpawnId: spec.objectSpawnId ?? null,
      objectId: spec.objectId ?? null,
      objectModel: spec.objectModel ?? null,
      objectName: spec.objectName ?? null,
      path:
        spec.kind === 'object-spawn'
          ? 'ObjectSpawn -> SpawnGroup coords -> make_spawn_object -> send_zone_spawn_single'
          : 'SpawnGroup coords -> make_npc -> send_zone_spawn_single',
      spawnGroup: groupSummary,
      objectSpawn: objectSummary,
      terrainAtStoredCenter: {
        childZoneId: terrain.childZoneId,
        parentLocal: terrain.parentLocal,
        childLocal: terrain.childLocal,
        grid: terrain.grid,
        corners: terrain.corners,
        interpolatedRaw: terrain.interpolatedRaw,
        terrainZ: terrain.terrainZ,
        deltaTerrainMinusTableZ: terrain.terrainZ - groupSummary.z,
        tinfo: terrain.tinfo,
      },
      model: {
        storedZ: groupSummary.z,
        radiusRoundedInput: radiusRoundedForSample,
        finalXyKnownStatically:
          spec.kind === 'object-spawn' || groupSummary.radius === 0,
        pathPreservesStoredZ:
          spec.kind === 'object-spawn' || groupSummary.radius === 0,
        branchIfObjectPath: objectModel?.branch ?? null,
        branchIfFinalXyEqualsStoredCenter:
          conditionallyFinalAtCenter.branch,
        zIfFinalXyEqualsStoredCenter:
          conditionallyFinalAtCenter.z,
        finalXyResidual:
          spec.kind === 'object-spawn' || groupSummary.radius === 0
            ? null
            : 'runtime rejection-sampler RNG and exact final XY are not '
              + 'present in static archives',
        clientWirePositionAtStoredCoordinates:
          wirePositionAtStoredCoordinatesOnly,
      },
    };
  });
}

function analyzeE201AndSamples(buffers, tables) {
  const samples = analyzeSamples(buffers, tables);
  const crossEvidence = analyzeE201CrossEvidence(
    buffers['e201-travel-objects-water'],
    tables,
    samples,
  );
  return { samples, crossEvidence };
}

function buildAssertions({
  pins,
  client,
  server,
  tables,
  samples,
  crossEvidence,
}) {
  const records = [];
  const check = (index, condition, detail) => {
    const id = ASSERTION_IDS[index];
    if (!condition) {
      throw new E205Error(
        E205_ERROR_CODES.MODEL_INVARIANT,
        `${id}: ${stableJson(detail)}`,
      );
    }
    records.push({ id, passed: true });
  };

  check(0,
    pins.length === REPO_INPUT_PINS.length + 1
      && pins.every((pin) => pin.matched),
    { count: pins.length });
  check(1,
    client.spans.length === 4
      && client.spans.every((span) => span.matched)
      && client.dataAnchors.length === 1
      && client.dataAnchors.every(
        (anchor) => anchor.matched && anchor.float32Matched,
      )
      && client.anchors.length
        === EXPECTED_CLIENT_INSTRUCTION_ANCHORS.length
      && client.anchors.every((anchor) => anchor.matched),
    {
      spans: client.spans.map((span) => span.matched),
      anchors: client.anchors.filter((anchor) => !anchor.matched),
    });
  check(2,
    server.spans.length === EXPECTED_SERVER_FUNCTION_SPANS.length
      && server.spans.every((span) => span.matched)
      && server.dataAnchors.length
        === EXPECTED_SERVER_DATA_ANCHORS.length
      && server.dataAnchors.every(
        (anchor) => anchor.matched && anchor.float32Matched,
      )
      && server.anchors.length
        === EXPECTED_SERVER_INSTRUCTION_ANCHORS.length
      && server.anchors.every((anchor) => anchor.matched),
    {
      spans: server.spans.filter((span) => !span.matched),
      anchors: server.anchors.filter((anchor) => !anchor.matched),
      dataAnchors: server.dataAnchors.filter(
        (anchor) => !anchor.matched || !anchor.float32Matched,
      ),
    });
  check(3,
    stableJson(tables.stats) === stableJson(EXPECTED_CENSUS),
    tables.stats);
  check(4,
    SAMPLE_SPECS.every((spec) => {
      const sample = samples.find((row) => row.sampleId === spec.id);
      const expected = spec.expectedGroup;
      return sample
        && sample.spawnGroup.x === expected.x
        && sample.spawnGroup.y === expected.y
        && sample.spawnGroup.z === expected.z
        && sample.spawnGroup.radius === expected.radius
        && (
          spec.kind === 'spawn-group'
          || (
            sample.objectSpawn.objectSpawnId === spec.objectSpawnId
            && sample.objectSpawn.objectId === spec.objectId
            && sample.spawnGroup.heading === spec.heading
          )
        );
    }),
    samples.map((sample) => ({
      id: sample.sampleId,
      x: sample.spawnGroup.x,
      y: sample.spawnGroup.y,
      z: sample.spawnGroup.z,
      radius: sample.spawnGroup.radius,
    })));
  check(5,
    EXPECTED_CHILD_SPECS.every((child) => (
      child.zoneId >= 200 && child.zoneId <= 204
    ))
      && PARENT_BOUNDS.width
        === PARENT_GRID.tinfoColumns * TILE_WORLD_SIZE
      && PARENT_BOUNDS.height
        === PARENT_GRID.tinfoRows * TILE_WORLD_SIZE
      && PARENT_GRID.heightColumns === PARENT_GRID.tinfoColumns + 1
      && PARENT_GRID.heightRows === PARENT_GRID.tinfoRows + 1,
    {
      parentBounds: PARENT_BOUNDS,
      parentGrid: PARENT_GRID,
    });
  check(6,
    samples.every((sample) => {
      const expected = EXPECTED_SAMPLE_POINTS[sample.sampleId];
      const terrain = sample.terrainAtStoredCenter;
      return terrain.childZoneId === expected.childZoneId
        && Math.abs(terrain.grid.x - expected.gridX) < 1e-10
        && Math.abs(terrain.grid.y - expected.gridY) < 1e-10
        && stableJson(terrain.corners) === stableJson(expected.corners)
        && Math.abs(terrain.interpolatedRaw - expected.interpolatedRaw)
          < 1e-7
        && Math.abs(terrain.terrainZ - expected.terrainZ) < 1e-7
        && Math.abs(
          terrain.deltaTerrainMinusTableZ
            - expected.deltaTerrainMinusTableZ,
        ) < 1e-7
        && terrain.tinfo.tileX === expected.tileX
        && terrain.tinfo.tileY === expected.tileY
        && terrain.tinfo.offset === expected.tinfoOffset
        && terrain.tinfo.byte === expected.tinfoByte;
    }),
    samples.map((sample) => ({
      id: sample.sampleId,
      terrain: sample.terrainAtStoredCenter.terrainZ,
      delta: sample.terrainAtStoredCenter.deltaTerrainMinusTableZ,
      tinfoByte: sample.terrainAtStoredCenter.tinfo.byte,
    })));
  const sample2991921 = samples.find((row) => row.sampleId === 2991921);
  check(7,
    sample2991921.spawnGroup.radius === 150
      && sample2991921.terrainAtStoredCenter.tinfo.byte === 255
      && sample2991921.terrainAtStoredCenter.tinfo.lowThreeBits === 7
      && sample2991921.terrainAtStoredCenter.tinfo.isWater === false
      && sample2991921.terrainAtStoredCenter.tinfo.isForbidden === true
      && sample2991921.model.finalXyKnownStatically === false
      && sample2991921.model.branchIfFinalXyEqualsStoredCenter
        === 'radius-positive-land-sample-terrain-z'
      && Math.abs(
        sample2991921.model.zIfFinalXyEqualsStoredCenter
          - 311.7260632,
      ) < 1e-7,
    sample2991921.model);
  const sample2993594 = samples.find((row) => row.sampleId === 2993594);
  check(8,
    sample2993594.spawnGroup.radius === 0
      && sample2993594.model.finalXyKnownStatically === true
      && sample2993594.model.pathPreservesStoredZ === true
      && sample2993594.model.zIfFinalXyEqualsStoredCenter === -126.375
      && sample2993594.model.branchIfFinalXyEqualsStoredCenter
        === 'radius-zero-preserve-table-z'
      && Math.abs(
        sample2993594.terrainAtStoredCenter.deltaTerrainMinusTableZ
          - (-127.525),
      ) < 1e-9,
    sample2993594.model);
  const sample2990000 = samples.find((row) => row.sampleId === 2990000);
  check(9,
    sample2990000.spawnGroup.radius === 100
      && Math.abs(
        sample2990000.terrainAtStoredCenter.deltaTerrainMinusTableZ,
      ) < 0.001
      && Math.abs(
        sample2990000.model.zIfFinalXyEqualsStoredCenter
          - sample2990000.spawnGroup.z,
      ) < 0.001,
    sample2990000.model);
  const doorSamples = samples.filter((row) => row.kind === 'object-spawn');
  check(10,
    doorSamples.length === 3
      && doorSamples.every((sample) => (
        sample.spawnGroup.z === 0
        && sample.objectSpawn !== null
        && sample.model.finalXyKnownStatically === true
        && sample.model.pathPreservesStoredZ === true
        && sample.model.branchIfObjectPath
          === 'object-path-preserve-table-z'
        && sample.model.zIfFinalXyEqualsStoredCenter === 0
        && sample.terrainAtStoredCenter.terrainZ >= -1e-9
        && sample.terrainAtStoredCenter.terrainZ <= 1e-9
      )),
    doorSamples.map((sample) => sample.model));
  check(11,
    server.spans.find((span) => span.id === 'make-npc').matched
      && server.anchors.find(
        (anchor) => anchor.id === 'make_npc_radius_zero_branch',
      ).matched
      && server.anchors.find(
        (anchor) => anchor.id === 'make_npc_heightmap_gate',
      ).matched
      && server.anchors.find(
        (anchor) => anchor.id
          === 'make_npc_calls_is_point_in_water',
      ).matched
      && server.anchors.find(
        (anchor) => anchor.id
          === 'make_npc_calls_get_zpos_on_map_position',
      ).matched
      && server.anchors.find(
        (anchor) => anchor.id === 'make_npc_store_sampled_terrain_z',
      ).matched
      && server.anchors.find(
        (anchor) => anchor.id === 'make_npc_fallback_copy',
      ).matched,
    server.anchors.filter((anchor) => anchor.id.startsWith('make_npc_')));
  check(12,
    ['make-spawn-npc', 'make-spawn-object', 'send-zone-spawn-single',
      'do-zone-spawn-98', 'make-npc'].every((id) => (
      server.spans.find((span) => span.id === id).matched
    ))
      && server.anchors.filter((anchor) => (
        anchor.id.startsWith('make_spawn_npc_copy_')
        || anchor.id.startsWith('make_spawn_npc_mirror_')
        || anchor.id.startsWith('make_spawn_object_copy_')
        || anchor.id.startsWith('send_zone_spawn_single_copy_')
        || anchor.id === 'do_zone_spawn98_header'
      )).every((anchor) => anchor.matched),
    'make_spawn_npc/object and wire copy preserve XYZ without grounding call');
  check(13,
    client.dataAnchors[0].matched
      && client.dataAnchors[0].float32 === 20
      && client.anchors.filter((anchor) => (
        anchor.id.startsWith('spawn_')
        || anchor.id.startsWith('renderer_copies_')
      )).every((anchor) => anchor.matched)
      && stableJson(clientWirePosition([1.25, -2.5, 0.5]))
        === stableJson([25, -50, 10]),
    {
      scale: client.dataAnchors[0],
      model: clientWirePosition([1.25, -2.5, 0.5]),
    });
  const classificationControls = [
    classifyTinfoByte(0),
    classifyTinfoByte(5),
    classifyTinfoByte(7),
    classifyTinfoByte(128),
    classifyTinfoByte(255),
  ];
  check(14,
    isBlockingSpawnFlags(0) === false
      && isBlockingSpawnFlags(1) === false
      && isBlockingSpawnFlags(2) === true
      && isBlockingSpawnFlags(3) === true
      && isBlockingSpawnFlags(4) === true
      && isBlockingSpawnFlags(5) === true
      && isBlockingSpawnFlags(6) === false
      && applyRelocateSpawnOnTinfo({
        hasTinfo: true,
        spawnFlags: 4,
        blockerCount: 255,
      }).blockerCountAfter === 0
      && applyRelocateSpawnOnTinfo({
        hasTinfo: false,
        spawnFlags: 4,
        blockerCount: 7,
      }).increment === 0
      && classificationControls[0].isWater === false
      && classificationControls[1].isWater === true
      && classificationControls[2].isForbidden === false
      && classificationControls[3].isForbidden === true
      && classificationControls[4].isForbidden === true
      && classificationControls[4].isWater === false,
    {
      classificationControls,
      blockingFlags: [0, 1, 2, 3, 4, 5, 6].map(isBlockingSpawnFlags),
    });
  check(15,
    crossEvidence.rawJoinChecks.spawnGroupCount.matched
      && crossEvidence.rawJoinChecks.spawnGroupTypeCounts.matched
      && crossEvidence.rawJoinChecks.objectSpawnCount.matched
      && crossEvidence.rawJoinChecks.objectSpawnCategoryCounts.matched
      && crossEvidence.rawJoinChecks.objectSpawnGroupTypeCounts.matched
      && crossEvidence.doors.matched
      && crossEvidence.diagnosticSamples.embeddedTop.matched
      && crossEvidence.diagnosticSamples.floatingTop.matched,
    crossEvidence.rawJoinChecks);
  const residuals = buildResiduals();
  const prohibitedClaims = buildProhibitedClaims();
  check(16,
    residuals.length === 6
      && residuals.every((entry) => entry.status === 'open')
      && prohibitedClaims.length === 7,
    { residuals: residuals.length, prohibitedClaims });
  check(17,
    server.spans.find((span) => span.id === 'progress-path-traversal')
      .matched
      && server.spans.find((span) => span.id === 'get-zpos-on-path').matched
      && server.anchors.find(
        (anchor) => anchor.id === 'progress_path_calls_get_zpos_on_path',
      ).matched,
    {
      call: server.anchors.find(
        (anchor) => anchor.id === 'progress_path_calls_get_zpos_on_path',
      ),
    });

  return {
    total: records.length,
    passed: records.length,
    failed: 0,
    ids: records.map((record) => record.id),
    entries: records,
  };
}

function buildResiduals() {
  return [
    {
      id: 'E205-RES-01',
      severity: 'P0',
      status: 'open',
      issue:
        'Radius-positive final XY rejection sampler, RNG seed/order and exact '
        + 'chosen coordinates are absent from static archives.',
    },
    {
      id: 'E205-RES-02',
      severity: 'P0',
      status: 'open',
      issue:
        'ROUND implementation uses x87 conversion around make_npc radius; '
        + 'half-tie, negative and FPU control-word behavior is not closed by '
        + 'integer-radius fixtures.',
    },
    {
      id: 'E205-RES-03',
      severity: 'P1',
      status: 'open',
      issue:
        'Double-to-wire/float rounding at send_zone_spawn_single and the '
        + 'client *20 state/renderer path is not captured from live D3D8.',
    },
    {
      id: 'E205-RES-04',
      severity: 'P0',
      status: 'open',
      issue:
        'Three ObjectSpawn doors join raw SPAWN_NPC groups; Event-to-door '
        + 'runtime conversion, collision and visibility remain unobserved.',
    },
    {
      id: 'E205-RES-05',
      severity: 'P1',
      status: 'open',
      issue:
        'Runtime tinfo cell +2 blocker-count lifecycle, readers and '
        + 'relationship to archived one-byte tinfo299.raw remain open.',
    },
    {
      id: 'E205-RES-06',
      severity: 'P0',
      status: 'open',
      issue:
        'No original server trace or client frame captures the final spawn '
        + 'wire XYZ, terrain/water branch selection, or rendered Y.',
    },
  ];
}

function buildProhibitedClaims() {
  return [
    'Do not blindly snap every SpawnGroup Z to terrain; radius-zero and water/no-heightmap paths preserve stored Z.',
    'Do not treat E201 center diagnostics as the stochastic final XY of radius-positive spawns.',
    'Do not equate ObjectSpawn Z=0 with grounding proof; make_spawn_object preserves object/group Z verbatim.',
    'Do not label the three raw SPAWN_NPC door rows as proven runtime door conversion.',
    'Do not equate tinfo bit7 forbid, low3=5 water and runtime cell +2 blocker count.',
    'Do not add client-side spawn-time terrain snapping; FUN_00446ec0 scales wire XYZ by 20 directly.',
    'Do not claim original runtime parity before RNG, rounding, Event and live trace residuals close.',
  ];
}

function buildRequirements() {
  return [
    {
      id: 'E205-R01',
      priority: 'P0',
      requirement:
        'Preserve stored SpawnGroup XYZ through read_spawngroup_table; do not '
        + 'apply terrain Z during table import.',
    },
    {
      id: 'E205-R02',
      priority: 'P0',
      requirement:
        'For initial NPC spawn, radius==0 preserves stored Z; radius>0 first '
        + 'chooses final XY in the disk, then preserves stored Z when no '
        + 'heightmap or final XY is water, otherwise stores bilinear terrain Z '
        + 'at final XY.',
    },
    {
      id: 'E205-R03',
      priority: 'P0',
      requirement:
        'Join ObjectSpawn to SpawnGroup for coordinates and keep Z verbatim in '
        + 'make_spawn_object; gate door/Event runtime conversion separately.',
    },
    {
      id: 'E205-R04',
      priority: 'P0',
      requirement:
        'Treat tinfo low3==5 water classification, bit7 forbidden, and the '
        + 'runtime blocker count at tinfo cell +2 as distinct contracts.',
    },
    {
      id: 'E205-R05',
      priority: 'P0',
      requirement:
        'Copy final spawn XYZ unchanged into wire record +0x0c/+0x10/+0x14; '
        + 'client state and presentation multiply by exactly 20 with no '
        + 'spawn-time terrain query.',
    },
    {
      id: 'E205-R06',
      priority: 'P1',
      requirement:
        'Keep progress_path_traversal/get_zPos_on_path separate from initial '
        + 'make_npc grounding; reproduce path traversal only from its own '
        + 'evidence chain.',
    },
    {
      id: 'E205-R07',
      priority: 'P1',
      requirement:
        'When dynamic RNG evidence arrives, replay the exact rejection loop, '
        + 'ROUND/FPU behavior and final XY so visual placement can be compared '
        + 'byte-for-byte.',
    },
    {
      id: 'E205-R08',
      priority: 'P0',
      requirement:
        'Do not change product spawn grounding from this static contract alone; '
        + 'first bind the implementation to these branches and frozen samples.',
    },
  ];
}

function buildDependencyOrder() {
  return [
    'freeze client/server binaries, DB tables, terrain grids and E201 input',
    'decode SpawnGroup/ObjectSpawn schemas and validate raw joins',
    'reconstruct parent height and tinfo samples for the six fixtures',
    'bind make_npc radius/heightmap/water/terrain branch order',
    'bind make_spawn_npc and make_spawn_object XYZ preservation',
    'bind wire copy, DoZoneSpawn98 header and client *20 presentation',
    'separate blocker count from water/forbid predicates',
    'capture RNG, ROUND/FPU, door Event and live wire/D3D8 frames',
  ];
}

function buildOpenBoundary() {
  return [
    'exact final XY and RNG sequence for radius-positive spawns',
    'platform/x87 ROUND half-tie and FPU control-word semantics',
    'door/Event runtime conversion for raw SPAWN_NPC object joins',
    'runtime tinfo cell +2 blocker count lifecycle and readers',
    'live wire rounding and client D3D8 rendered transform',
    'server/client runtime capture for all six fixtures',
  ];
}

function artifactBase(fileName, artifact, purpose) {
  return {
    schema: OUTPUT_SCHEMAS[fileName],
    schemaVersion: SCHEMA_VERSION,
    artifact,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    issueMappingStatus: ROUND.issueMappingStatus,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    purpose,
  };
}

function summarizeSamples(samples) {
  return samples.map((sample) => ({
    sampleId: sample.sampleId,
    kind: sample.kind,
    childZoneId: sample.terrainAtStoredCenter.childZoneId,
    storedZ: sample.spawnGroup.z,
    radius: sample.spawnGroup.radius,
    terrainZAtStoredCenter: round(
      sample.terrainAtStoredCenter.terrainZ,
      9,
    ),
    deltaTerrainMinusTableZ: round(
      sample.terrainAtStoredCenter.deltaTerrainMinusTableZ,
      9,
    ),
    tinfoByte: sample.terrainAtStoredCenter.tinfo.byte,
    branchIfObjectPath: sample.model.branchIfObjectPath,
    branchIfFinalXyEqualsStoredCenter:
      sample.model.branchIfFinalXyEqualsStoredCenter,
    finalXyKnownStatically: sample.model.finalXyKnownStatically,
  }));
}

function renderReport({
  pins,
  client,
  server,
  tables,
  samples,
  crossEvidence,
  assertions,
}) {
  const lines = [];
  const sampleSummary = summarizeSamples(samples);
  lines.push('---');
  lines.push('title: RR-06/RR-07/RR-02 E205 Zone299 出生Z与落地语义静态合同');
  lines.push('date: 2026-12-20');
  lines.push('round: 197');
  lines.push('issue: 201');
  lines.push('work_item: E205');
  lines.push('evidence_id: E205');
  lines.push('route_key: RR-06+RR-07+RR-02');
  lines.push(`status: ${ROUND.status}`);
  lines.push('static_only: true');
  lines.push('runtime_claim: false');
  lines.push('original_parity_claimed: false');
  lines.push('product_changes_applied: false');
  lines.push('tags:');
  lines.push('  - gayax');
  lines.push('  - reverse-track');
  lines.push('  - map');
  lines.push('  - zone299');
  lines.push('  - spawn');
  lines.push('  - terrain');
  lines.push('  - static-contract');
  lines.push('---');
  lines.push('');
  lines.push('# E205：Zone 299 出生 Z 与落地语义静态合同');
  lines.push('');
  lines.push('> [!important] 裁决');
  lines.push(
    `> E205 对原版 \`zoned\` 服务端、\`gayax.bin\` 客户端、`
      + `\`SpawnGroup\`/\`ObjectSpawn\` 原始表、父区 \`height299.raw\`/`
      + `\`tinfo299.raw\` 与 E201 交叉证据完成只读静态闭环。`
      + `验证器内置 **${assertions.passed}/${assertions.total}** 条断言全部通过，`
      + `${pins.length} 个输入按字节、行数与 SHA-256 冻结。`,
  );
  lines.push('>');
  lines.push(
    '> - 初始 NPC 路径在 `make_npc` 内按半径分支：`radius` 取整为 0 时直接'
      + '保留表内 Z；半径大于 0 时先在圆盘内随机最终 XY，再看 heightmap 与'
      + '最终 XY 水体分类。无 heightmap 或最终 XY 为水的分支仍保留表内 Z，'
      + '仅最终 XY 为陆地时用 `get_zPos_on_map_position` 双线性地形 Z。',
  );
  lines.push(
    '> - `2993594` 的半径是 0，表内 `Z=-126.375`、中心地形 `Z=-253.9`，'
      + '原版服务端初始路径会保留 `-126.375`；不能为了“贴地”把它盲吸附到'
      + ' `-253.9`。',
  );
  lines.push(
    '> - `2991921` 半径为 150，中心 tinfo 字节 `255` 只说明 bit7 禁止位与'
      + ' low3=7；它既不是水体 `low3=5`，也不能冻结随机最终 XY。若最终 XY 是'
      + '陆地，服务端会写入最终 XY 的地形 Z；中心诊断地形为 `311.7260632`。',
  );
  lines.push(
    '> - `2993318/2993357/2993358` 三条 ObjectSpawn 门记录加入的是 raw '
      + '`SPAWN_NPC` 组，但静态对象路径 `make_spawn_object` 原样复制坐标并保留'
      + ' `Z=0`；Event 到 door 的运行态转换与碰撞仍未观测。',
  );
  lines.push(
    '> - 客户端 `FUN_00446ec0` 把 wire XYZ 直接乘 `20.0` 写入实体状态，'
      + '`FUN_0040bef0` 再把状态 XYZ 原样复制到渲染变换；初始出生链路没有'
      + '客户端地形吸附。',
  );
  lines.push(
    '> - 运行态仍保持 open：半径随机最终 XY/RNG、x87 `ROUND` 半值语义、'
      + '门 Event 转换、tinfo cell `+2` blocker 生命周期、live wire 舍入与'
      + ' D3D8 最终帧。',
  );
  lines.push('');
  lines.push('## 1. 轮次、范围与冻结输入');
  lines.push('');
  lines.push('| 项 | 值 |');
  lines.push('| --- | --- |');
  lines.push('| Evidence / Round | `E205` / `197` |');
  lines.push('| Route | `RR-06+RR-07+RR-02` |');
  lines.push('| Issue | `#201`（沿用 tracking 映射，root 待统一） |');
  lines.push('| Parent evidence | `E199`、`E201`、`E202`、`E203` |');
  lines.push(`| Status | \`${ROUND.status}\` |`);
  lines.push('| Runtime claim | `false` |');
  lines.push('| Original parity claimed | `false` |');
  lines.push('| Product / ledger / version / Git write | `false` |');
  lines.push('');
  lines.push('| ID | 字节 | 行数 | SHA-256 |');
  lines.push('| --- | ---: | ---: | --- |');
  for (const pin of pins) {
    lines.push(
      `| \`${pin.id}\` | ${pin.bytes.toLocaleString('en-US')} | `
        + `${pin.lines.toLocaleString('en-US')} | \`${pin.sha256}\` |`,
    );
  }
  lines.push('');
  lines.push('## 2. 服务端出生与线协议证据');
  lines.push('');
  lines.push('### 2.1 二进制固定范围');
  lines.push('');
  lines.push('| 函数 | VA | 字节 | SHA-256 |');
  lines.push('| --- | --- | ---: | --- |');
  for (const span of server.spans) {
    lines.push(
      `| \`${span.name}\` | \`0x${span.startVa
        .toString(16)
        .padStart(8, '0')}\` | ${span.bytes.toLocaleString('en-US')} | `
        + `\`${span.sha256}\` |`,
    );
  }
  lines.push('');
  lines.push(
    `服务端二进制共固定 ${server.spans.length} 个函数 span、`
      + `${server.anchors.length} 个指令锚点与 `
      + `${server.dataAnchors.length} 个数据常量。关键分支如下：`,
  );
  lines.push('');
  lines.push('1. `read_spawngroup_table` 读取原始表记录，把 x/y/z/radius 直接'
    + '写到运行表 `+0x14/+0x18/+0x1c/+0x20`，不在表加载阶段求地形高度。');
  lines.push('2. `spawn_npc_in_group` 经加权选怪后调用 `make_npc`；`make_npc` '
    + '对半径取整并在圆盘内拒绝采样最终 XY。');
  lines.push('3. 半径取整为 0：`0x0809b982` 分支后直接复制表内 Z。半径大于 0：'
    + '`0x0809b99c` 先检查 heightmap；缺失则回退表内 Z。`0x0809b9ac` 调 '
    + '`is_point_in_water(finalXY)`；为真则回退表内 Z。否则 `0x0809b9bf` '
    + '调 `get_zPos_on_map_position`，把双线性地形写入 NPC `+0x6a0`。');
  lines.push('4. `make_spawn_npc` 与 `make_spawn_object` 只复制坐标；'
    + '`send_zone_spawn_single` 将 XYZ 写入 300 B scratch record '
    + '`+0x0c/+0x10/+0x14`；`DoZoneSpawn98` 写入 magic `0xB38C`、'
    + ' declared `0x128`、opcode `0x01b1`。');
  lines.push('5. `get_zPos_on_map_position` 使用 row-flipped 父区高度网格，'
    + '双线性插值后执行 `(raw-10000)/20`；常量 `10000` 与 `20` 分别在 '
    + '`0x08159b00/0x08159b04`。');
  lines.push('');
  lines.push('### 2.2 客户端消费链');
  lines.push('');
  lines.push('| 函数 | VA | 字节 | 作用 |');
  lines.push('| --- | --- | ---: | --- |');
  const clientRoles = {
    'entity-spawn-ingest': '读取 wire XYZ，乘 `20.0` 并写实体状态',
    'entity-name-model-ingest': '实体名称/模型消费',
    'entity-object-resolver': '解析实体对象并挂接',
    'entity-presentation-transform': '将实体状态 XYZ/朝向复制到渲染变换',
  };
  for (const span of client.spans) {
    lines.push(
      `| \`${span.name}\` | \`0x${span.startVa
        .toString(16)
        .padStart(8, '0')}\` | ${span.bytes.toLocaleString('en-US')} | `
        + `${clientRoles[span.id]} |`,
    );
  }
  lines.push('');
  lines.push(
    '`FUN_00446ec0` 在 `0x00446fdb/0x00446feb/0x0044700f` 读取 XYZ，'
      + '三处 `0x00446fe1/0x00446fee/0x00447014` 乘常量 `20.0`，随后在 '
      + '`0x00447008..0x0044702b` 直接写状态 `+0x0c/+0x10/+0x14`。'
      + '`FUN_0040bef0` 在 `0x0040c787` 把状态 XYZ 原样复制到变换对象 '
      + '`+0x50/+0x54/+0x58`。两条路径中均无地形/水体吸附查询。',
  );
  lines.push('');
  lines.push('## 3. 原始表结构与 Census');
  lines.push('');
  lines.push('| 表 | 记录宽 | 物理行 | Zone 299 / join |');
  lines.push('| --- | ---: | ---: | --- |');
  lines.push(
    '| `SpawnGroup` | 46 B | 32,069 | Zone 299 共 3,865 行：'
      + ' `SPAWN_NPC` 3,472、`SPAWN_ITEM` 6、`SPAWN_OBJECT` 387；'
      + ' radius=0 546、radius>0 3,319 |',
  );
  lines.push(
    '| `ObjectSpawn` | 17 B | 2,378 | 与 Zone 299 组 join 390 行：'
      + ' `SPAWN_OBJECT` 387、`SPAWN_NPC` 3；三行 door 为 '
      + '`ObjectSpawnId 29933180/29933570/29933580` |',
  );
  lines.push('');
  lines.push(
    '`ObjectSpawn` 原始表只有 `ObjectSpawnId, SpawnGroupId, ObjectId, '
      + 'CastleId`，没有 XYZ；运行坐标来自 join 到的 `SpawnGroup`。',
  );
  lines.push('');
  lines.push('## 4. 坐标公式与六个冻结样本');
  lines.push('');
  lines.push('父区世界包围盒为 `(-4000,1000)..(16000,13000)`，'
    + '父区局部坐标 `(worldX+4000, worldY-1000)`，tile 世界尺寸 '
    + '`7.8125`。高度文件为 `2561×1537 uint16 LE`，`rawRow = 1536 - '
    + '(baseParentTileY + childVertexY)`；tinfo 为 `2560×1536 uint8`，'
    + '`tile = clamp(trunc(0.5 + (local - 3.90625)/7.8125))`，'
    + '`rawRow = 1535 - tileY`。');
  lines.push('');
  lines.push('| ID | 路径 | 半径 | 子区 | 表内 Z | 中心地形 Z | delta | tinfo | 语义 |');
  lines.push('| ---: | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |');
  for (const row of sampleSummary) {
    const semantics = row.branchIfObjectPath
      ? '对象路径保留表内 Z'
      : row.finalXyKnownStatically
        ? '半径 0 保留表内 Z'
        : '最终 XY 随机；仅陆地分支写地形 Z';
    lines.push(
      `| \`${row.sampleId}\` | ${row.kind === 'object-spawn'
        ? 'ObjectSpawn'
        : 'SpawnGroup'} | ${row.radius} | ${row.childZoneId} | `
        + `${row.storedZ} | ${row.terrainZAtStoredCenter} | `
        + `${row.deltaTerrainMinusTableZ} | `
        + `\`${row.tinfoByte}\` | ${semantics} |`,
    );
  }
  lines.push('');
  lines.push(
    '- `2991921`：中心地形 `311.7260632`，表内 Z `-110.4530029`，'
      + '差值 `422.1790661`；tinfo offset `2,108,839`、byte `255`。'
      + '只有最终随机 XY 落在陆地时，wire Z 才会变为最终 XY 的地形 Z。',
  );
  lines.push(
    '- `2993594`：radius=0，中心地形 `-253.9`，表内 Z `-126.375`，'
      + '差值 `-127.525`；原版初始路径确定保留 `-126.375`。',
  );
  lines.push(
    '- `2990000`：中心差值仅 `-0.000459329`；仍为 radius>0，'
      + '因此“中心恰好贴地”不能替代最终随机 XY 证据。',
  );
  lines.push(
    '- 三行 door：`2993318→29933180/204000`、'
      + '`2993357→29933570/204001`、'
      + '`2993358→29933580/204002`，model 均为 `2001`，表内 Z 均为 `0`；'
      + '对象路径确定保留 `0`。',
  );
  lines.push('');
  lines.push('## 5. 分支模型与 E201 交叉证据');
  lines.push('');
  lines.push('| 分支 | 条件 | Z 结果 |');
  lines.push('| --- | --- | --- |');
  lines.push('| `radius-zero-preserve-table-z` | `roundedRadius <= 0` | 表内 Z |');
  lines.push('| `radius-positive-no-heightmap-preserve-table-z` | 半径 > 0 且无 heightmap | 表内 Z |');
  lines.push('| `radius-positive-water-preserve-table-z` | 半径 > 0 且 finalXY 为水（low3=5） | 表内 Z |');
  lines.push('| `radius-positive-land-sample-terrain-z` | 半径 > 0、有 heightmap、finalXY 非水 | finalXY 双线性地形 Z |');
  lines.push('| `object-path-preserve-table-z` | `make_spawn_object` | 表内/对象 Z 原样 |');
  lines.push('');
  lines.push(
    `E201 的 raw join 计数与 E205 复算一致：SpawnGroup `
      + `${crossEvidence.rawJoinChecks.spawnGroupCount.raw}，ObjectSpawn `
      + `${crossEvidence.rawJoinChecks.objectSpawnCount.raw}；`
      + 'E201 的 `2991921` embedded 与 `2993594` floating 诊断样本也匹配。'
      + '这些中心诊断只保留为输入，不能越过 E205 的服务端分支和随机 XY 结论。',
  );
  lines.push('');
  lines.push('### Blocker、水体与禁止位边界');
  lines.push('');
  lines.push(
    '- `is_point_in_water` / `is_spawn_in_water` 对应 tinfo `(byte & 7) == 5`；'
      + '`is_forbid_map_position` 是独立 bit7 `(byte & 0x80) != 0`。',
  );
  lines.push(
    '- `is_blocking_spawn` 只检查 spawn flags word `(flags >> 1)` 是否为 '
      + '`1` 或 `2`；`relocate_spawn_on_tinfo` 命中后仅对运行态 tinfo cell '
      + '`+2` 的字节计数加 1，不修改 XYZ。',
  );
  lines.push(
    '- 因而不是同一谓词：`2991921` 中心 byte `255` 是 forbid，'
      + '不是 water；raw `tinfo299.raw` 的一字节不能替代运行态 cell `+2`。',
  );
  lines.push('');
  lines.push('## 6. 实现要求与验收');
  lines.push('');
  for (const requirement of buildRequirements()) {
    lines.push(
      `- **${requirement.id} (${requirement.priority})**：`
        + `${requirement.requirement}`,
    );
  }
  lines.push('');
  lines.push('验收命令：');
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check gayax-web/scripts/verify-e205-zone299-spawn-grounding.mjs');
  lines.push('node gayax-web/scripts/verify-e205-zone299-spawn-grounding.mjs --write');
  lines.push('node gayax-web/scripts/verify-e205-zone299-spawn-grounding.mjs --verify');
  lines.push('node gayax-web/scripts/verify-e205-zone299-spawn-grounding.mjs');
  lines.push('node --test --test-reporter=spec gayax-web/test/e205-zone299-spawn-grounding.test.js');
  lines.push('```');
  lines.push('');
  lines.push(`断言行：\`${assertions.ids.join('`, `')}\`。`);
  lines.push('');
  lines.push('## 7. 未闭合残项与禁止结论');
  lines.push('');
  for (const residual of buildResiduals()) {
    lines.push(
      `- **${residual.id} (${residual.severity}, open)**：${residual.issue}`,
    );
  }
  lines.push('');
  for (const claim of buildProhibitedClaims()) {
    lines.push(`- ${claim}`);
  }
  lines.push('');
  lines.push(
    `- 可读报告：\`${OUTPUT_LOGICAL_ROOT}/report.md\` 与 `
      + `\`${REPORT_RELATIVE_PATH}\` 逐字节一致。`,
  );
  lines.push('');
  return `${lines.join('\n')}`;
}

export function buildArtifacts(
  rootDirectory = REPO_ROOT,
  serverBinaryPath = DEFAULT_SERVER_BINARY,
) {
  const root = path.resolve(rootDirectory);
  const { pins, buffers } = readPinnedFiles(root, serverBinaryPath);
  const client = analyzeClientBinary(buffers['client-binary']);
  const server = analyzeServerBinary(buffers[SERVER_BINARY_PIN.id]);
  const tables = analyzeTables(buffers);
  const { samples, crossEvidence } = analyzeE201AndSamples(buffers, tables);
  const assertions = buildAssertions({
    pins,
    client,
    server,
    tables,
    samples,
    crossEvidence,
  });
  const requirements = buildRequirements();
  const dependencyOrder = buildDependencyOrder();
  const residuals = buildResiduals();
  const prohibitedClaims = buildProhibitedClaims();
  const openBoundary = buildOpenBoundary();
  const sampleSummary = summarizeSamples(samples);
  const totals = {
    inputPins: pins.length,
    clientFunctionSpans: client.spans.length,
    clientInstructionAnchors: client.anchors.length,
    serverFunctionSpans: server.spans.length,
    serverInstructionAnchors: server.anchors.length,
    samples: samples.length,
    objectSpawnSamples: samples.filter(
      (sample) => sample.kind === 'object-spawn',
    ).length,
    openResiduals: residuals.length,
    assertions: assertions.total,
  };
  const evidence = {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Freeze E205 binary/DB/terrain inputs, anchors, raw joins, six samples '
        + 'and E201 cross-evidence.',
    ),
    evidenceGrade: 'A-static-binary-db-grid; C-runtime-open',
    readonlyBoundary: READONLY_BOUNDARY,
    inputPins: pins,
    inputPinCount: pins.length,
    clientBinary: client,
    serverBinary: server,
    tables: {
      schemas: tables.schemas,
      census: tables.stats,
      zone299DoorObjectSpawns: tables.doorObjectSpawns.map((row) => ({
        objectSpawnId: Number(row.ObjectSpawnId),
        spawnGroupId: Number(row.SpawnGroupId),
        objectId: Number(row.ObjectId),
        castleId: Number(row.CastleId),
      })),
    },
    samples,
    sampleSummary,
    crossEvidence,
    assertions: {
      total: assertions.total,
      passed: assertions.passed,
      failed: assertions.failed,
      ids: assertions.ids,
    },
    openBoundary,
    totals,
  };
  const spawnGroundingContract = {
    ...artifactBase(
      'spawn-grounding-contract.json',
      'spawn-grounding-contract',
      'Define original server/client spawn Z, wire and presentation branches '
        + 'without runtime overclaim.',
    ),
    evidenceGrade: 'A-for-static-branches; C-for-runtime-selection',
    coordinateContract: {
      parentWorldBounds: PARENT_BOUNDS,
      parentLocal:
        'localX=worldX-(-4000); localY=worldY-1000',
      tileWorldSize: TILE_WORLD_SIZE,
      childSpecs: EXPECTED_CHILD_SPECS,
      heightFormula:
        'rawRow=1536-(baseParentTileY+childVertexY); bilinear(raw); '
        + 'serverWorldZ=(bilinearRaw-10000)/20',
      tinfoFormula:
        'tileX=clamp(trunc(0.5+(parentLocalX-3.90625)/7.8125),0,2559); '
        + 'tileY=clamp(trunc(0.5+(parentLocalY-3.90625)/7.8125),0,1535); '
        + 'rawRow=1535-tileY; offset=rawRow*2560+tileX',
      constants: {
        client: client.dataAnchors,
        server: server.dataAnchors,
      },
    },
    tableContract: {
      SpawnGroup: EXPECTED_TABLE_SCHEMAS.SpawnGroup,
      ObjectSpawn: EXPECTED_TABLE_SCHEMAS.ObjectSpawn,
      objectSpawnHasNoXyz: true,
      runtimeObjectCoordinateSource:
        'SpawnGroup join via SpawnGroupId -> SpawnGroupID',
      census: tables.stats,
    },
    makeNpcContract: {
      function: 'make_npc',
      span: server.spans.find((span) => span.id === 'make-npc'),
      order: [
        'compute rounded radius input',
        'if roundedRadius <= 0 preserve stored table Z',
        'if roundedRadius > 0 choose final XY by rejection sampling in disk',
        'if no heightmap preserve stored table Z',
        'if is_point_in_water(finalXY) preserve stored table Z',
        'otherwise sample bilinear terrain Z at finalXY and store into NPC +0x6a0',
      ],
      radiusZeroBranch: {
        condition: 'roundedRadius <= 0',
        result: 'stored table Z',
        anchors: ['make_npc_radius_zero_branch', 'make_npc_radius_zero_copy'],
      },
      radiusPositiveBranches: {
        noHeightmap: 'stored table Z',
        waterAtFinalXy: 'stored table Z',
        landAtFinalXy: 'bilinear terrain Z at final XY',
      },
      waterPredicate: 'is_point_in_water(finalXY)',
      terrainFunction: 'get_zPos_on_map_position',
      anchors: server.anchors.filter((anchor) => (
        anchor.id.startsWith('make_npc_')
      )),
      roundingBoundary:
        'x87 ROUND half-tie, negative radius and FPU control-word semantics '
        + 'remain open; pure model takes roundedRadius explicitly.',
    },
    spawnBuildContract: {
      makeSpawnNpc: {
        span: server.spans.find((span) => span.id === 'make-spawn-npc'),
        copiesXyzFrom: 'NPC +0x698/+0x69c/+0x6a0',
        copiesXyzTo: 'spawn +0x154/+0x158/+0x15c',
        mirrorsDoublesTo: 'spawn +0x1254/+0x125c/+0x1264',
        additionalGroundingQuery: false,
      },
      makeSpawnObject: {
        span: server.spans.find((span) => span.id === 'make-spawn-object'),
        copiesXyzFrom: 'object +0x30/+0x34/+0x38',
        copiesXyzTo: 'spawn +0x154/+0x158/+0x15c',
        additionalGroundingQuery: false,
      },
      sendZoneSpawnSingle: {
        span: server.spans.find(
          (span) => span.id === 'send-zone-spawn-single',
        ),
        scratchBytes: 300,
        xyzWireOffsets: ['+0x0c', '+0x10', '+0x14'],
        copiesSpawnOffsets: ['+0x154', '+0x158', '+0x15c'],
        doZoneSpawn: server.spans.find(
          (span) => span.id === 'do-zone-spawn-98',
        ),
        magic: '0xb38c',
        declaredLength: '0x128',
        opcode: '0x01b1',
      },
    },
    objectSpawnContract: {
      model: 'object-path-preserve-table-z',
      xyzSource:
        'ObjectSpawn -> SpawnGroupId join -> SpawnGroup x/y/z',
      runtimeCopy: 'make_spawn_object copies x/y/z verbatim',
      zZeroFixtures: sampleSummary.filter(
        (row) => row.kind === 'object-spawn',
      ),
      doorRuntimeBoundary:
        '3 raw SPAWN_NPC groups join door ObjectIds 204000..204002; '
        + 'Event-to-door conversion and collision/visibility remain open.',
    },
    blockerContract: {
      isBlockingSpawn: {
        function: 'is_blocking_spawn',
        span: server.spans.find((span) => span.id === 'is-blocking-spawn'),
        rule:
          'signed16(spawnFlagsWord) >> 1 is 1 or 2',
        flagExamples: Object.fromEntries(
          [0, 1, 2, 3, 4, 5, 6].map((value) => [
            String(value),
            isBlockingSpawnFlags(value),
          ]),
        ),
      },
      relocateSpawnOnTinfo: {
        function: 'relocate_spawn_on_tinfo',
        span: server.spans.find(
          (span) => span.id === 'relocate-spawn-on-tinfo',
        ),
        xyzMutation: false,
        effect:
          'if has_tinfo and blocking, inc byte at runtime tinfo cell +2',
      },
      separatePredicates: {
        water: '(tinfoByte & 7) === 5',
        forbidden: '(tinfoByte & 0x80) !== 0',
        rawTinfoVsRuntimeCell:
          'archived tinfo299.raw is one byte/tile; runtime cell +2 count '
          + 'lifecycle is not represented by that byte.',
      },
    },
    pathTraversalContract: {
      progressPathTraversal: server.spans.find(
        (span) => span.id === 'progress-path-traversal',
      ),
      getZPosOnPath: server.spans.find(
        (span) => span.id === 'get-zpos-on-path',
      ),
      callAnchor: server.anchors.find(
        (anchor) => anchor.id === 'progress_path_calls_get_zpos_on_path',
      ),
      separation:
        'progress_path_traversal calls get_zPos_on_path at 0x080a8082; '
        + 'initial make_npc does not call get_zPos_on_path.',
    },
    clientPresentationContract: {
      entityIngest: client.spans.find(
        (span) => span.id === 'entity-spawn-ingest',
      ),
      presentationTransform: client.spans.find(
        (span) => span.id === 'entity-presentation-transform',
      ),
      scaleConstant: client.dataAnchors[0],
      wireXyzScale: 20,
      wireXyzToState:
        'stateX=wireX*20; stateY=wireY*20; stateZ=wireZ*20',
      stateToRenderer:
        'renderer +0x50/+0x54/+0x58 = state +0x0c/+0x10/+0x14',
      spawnTimeTerrainGrounding: false,
      anchors: client.anchors.filter((anchor) => (
        anchor.id.startsWith('spawn_')
        || anchor.id.startsWith('state_')
        || anchor.id.startsWith('renderer_')
        || anchor.id.startsWith('entity_')
      )),
    },
    samples,
    crossEvidence,
    evidenceGrades: {
      serverClientStaticBranches: 'A-byte-pinned',
      tableSchemaAndRawJoin: 'A-byte-pinned',
      terrainTinfoMath: 'A-byte-pinned',
      runtimeFinalXyAndDoors: 'C-open',
      liveWireAndD3D8: 'C-open',
    },
    runtimeBoundary: {
      staticOnly: true,
      runtimeClaim: false,
      originalParityClaimed: false,
      open: openBoundary,
    },
  };
  const implementation = {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Define evidence-gated spawn grounding requirements, residual ownership '
        + 'and acceptance gates.',
    ),
    requirements,
    dependencyOrder,
    residuals,
    prohibitedClaims,
    acceptance: {
      commands: [
        'node --check gayax-web/scripts/verify-e205-zone299-spawn-grounding.mjs',
        'node gayax-web/scripts/verify-e205-zone299-spawn-grounding.mjs --write',
        'node gayax-web/scripts/verify-e205-zone299-spawn-grounding.mjs --verify',
        'node gayax-web/scripts/verify-e205-zone299-spawn-grounding.mjs',
        'node --test --test-reporter=spec gayax-web/test/e205-zone299-spawn-grounding.test.js',
      ],
      requiredFixtures: [
        'radius=0 preserves stored Z',
        'radius>0 land at finalXY samples terrain Z',
        'radius>0 water at finalXY preserves stored Z',
        'radius>0 no-heightmap preserves stored Z',
        'object path preserves Z=0',
        'blocker flags 1..2 increment runtime cell +2',
        'water low3=5 differs from forbid bit7',
      ],
    },
    assertionSummary: {
      total: assertions.total,
      passed: assertions.passed,
      failed: assertions.failed,
      ids: assertions.ids,
    },
    totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputName: 'report.md',
      outputSetMember: true,
      externalCopyByteIdentical: true,
    },
  };
  const reportText = renderReport({
    pins,
    client,
    server,
    tables,
    samples,
    crossEvidence,
    assertions,
  });
  const contentDocuments = {
    'evidence.json': evidence,
    'spawn-grounding-contract.json': spawnGroundingContract,
    'implementation-contract.json': implementation,
  };
  const expectedTexts = {};
  const expectedBuffers = {};
  const files = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = name === 'report.md'
      ? reportText
      : stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, `output/${name}`);
    const buffer = Buffer.from(text, 'utf8');
    expectedTexts[name] = text;
    expectedBuffers[name] = buffer;
    const identity = artifactIdentity(`${OUTPUT_LOGICAL_ROOT}/${name}`, buffer);
    files[name] = {
      kind: name.endsWith('.md') ? 'report-markdown' : 'content-json',
      bytes: identity.bytes,
      lines: identity.lines,
      sha256: identity.sha256,
    };
  }
  const manifest = {
    schema: OUTPUT_SCHEMAS['manifest.json'],
    schemaVersion: SCHEMA_VERSION,
    artifact: 'manifest',
    evidenceId: ROUND.evidenceId,
    evidenceGrade: 'A-static-binary-db-grid; C-runtime-open',
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    issueMappingStatus: ROUND.issueMappingStatus,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    productChangesApplied: false,
    generatedAt: GENERATED_AT,
    hashAlgorithm: 'sha256',
    inputPinCount: pins.length,
    outputLogicalRoot: OUTPUT_LOGICAL_ROOT,
    expectedFiles: [...OUTPUT_NAMES],
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    files,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    purpose:
      'Bind four E205 peer artifacts including report.md by bytes, lines and '
        + 'SHA-256 while excluding manifest.json from its own content hash.',
    assertions: {
      total: assertions.total,
      passed: assertions.passed,
      failed: assertions.failed,
      ids: assertions.ids,
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputName: 'report.md',
      outputSetMember: true,
      externalCopyByteIdentical: true,
    },
    totals,
  };
  const manifestText = stableJson(manifest);
  assertNoSecretPatterns(manifestText, 'manifest.json');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = Buffer.from(manifestText, 'utf8');
  return {
    expectedTexts,
    expectedBuffers,
    documents: {
      ...contentDocuments,
      'report.md': reportText,
      'manifest.json': manifest,
    },
    invariants: {
      assertions,
      totals,
      totalOutputBytes: OUTPUT_NAMES.reduce(
        (sum, name) => sum + expectedBuffers[name].length,
        0,
      ),
    },
    totals,
  };
}

export function inspectOutputDirectory(outputDirectory) {
  const resolved = path.resolve(outputDirectory);
  if (!fs.existsSync(resolved)) {
    return {
      exists: false,
      directoryError: null,
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!stat.isDirectory()) {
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
    .readdirSync(resolved, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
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
    throw new E205Error(
      shape.directoryError ?? E205_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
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
    throw new E205Error(
      E205_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
      JSON.stringify(shape),
    );
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E205Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E205Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E205Error(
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
    if (name.endsWith('.json')) {
      try {
        stable = stableJson(JSON.parse(text)) === expectedTexts[name];
      } catch {
        stable = false;
      }
    }
    return {
      name,
      bytes: buffer.length,
      lines: lineCount(buffer),
      sha256: sha256(buffer),
      matched: buffer.equals(expectedBuffer) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E205Error(
      E205_ERROR_CODES.OUTPUT_CONTENT_MISMATCH,
      JSON.stringify(mismatches),
    );
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
  };
}

function assertManagedSibling(targetPath, parentDirectory, prefix) {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedParent = path.resolve(parentDirectory);
  requireCondition(
    path.dirname(resolvedTarget) === resolvedParent
      && path.basename(resolvedTarget).startsWith(prefix),
    'unsafe-temp-path',
    resolvedTarget,
  );
}

function safeRemoveManagedDirectory(targetPath, parentDirectory, prefix) {
  if (!fs.existsSync(targetPath)) return;
  assertManagedSibling(targetPath, parentDirectory, prefix);
  fs.rmSync(targetPath, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}

function safeRemoveManagedFile(targetPath, parentDirectory, prefix) {
  if (!fs.existsSync(targetPath)) return;
  assertManagedSibling(targetPath, parentDirectory, prefix);
  fs.rmSync(targetPath, {
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}

function uniqueSiblingPath(parentDirectory, baseName, marker) {
  const token = `${process.pid}-${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}`;
  return path.join(parentDirectory, `${baseName}${marker}${token}`);
}

export function writeArtifactsAtomically(outputDirectory, built) {
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  const stagePrefix = '.gayax-e205-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e205-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e205-backup-',
  );
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  try {
    for (const name of OUTPUT_NAMES) {
      fs.writeFileSync(
        path.join(stageDirectory, name),
        built.expectedBuffers[name],
      );
    }
    verifyExpectedOutputs(
      stageDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
    const initialShape = inspectOutputDirectory(resolvedOutput);
    rejectUnsafeOutputShape(initialShape);
    if (initialShape.exists) {
      requireCondition(
        !fs.existsSync(backupDirectory),
        'backup-path-collision',
        backupDirectory,
      );
      fs.renameSync(resolvedOutput, backupDirectory);
      movedExisting = true;
    }
    fs.renameSync(stageDirectory, resolvedOutput);
    movedStage = true;
    verifyExpectedOutputs(
      resolvedOutput,
      built.expectedTexts,
      built.expectedBuffers,
    );
    committed = true;
    if (movedExisting) {
      assertManagedSibling(backupDirectory, parentDirectory, backupPrefix);
      fs.rmSync(backupDirectory, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
    }
  } catch (error) {
    if (movedStage && fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(resolvedOutput, stageDirectory);
        movedStage = false;
      } catch {
        committed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedOutput)) {
      fs.renameSync(backupDirectory, resolvedOutput);
      movedExisting = false;
    }
    throw error;
  } finally {
    safeRemoveManagedDirectory(stageDirectory, parentDirectory, stagePrefix);
    if (committed && movedExisting) {
      safeRemoveManagedDirectory(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
    }
  }
}

export function writeObsidianReportAtomically(reportPath, built) {
  const resolvedReport = path.resolve(reportPath);
  const parentDirectory = path.dirname(resolvedReport);
  const reportBaseName = path.basename(resolvedReport);
  const stagePrefix = `${reportBaseName}.gayax-e205-report-stage-`;
  const backupPrefix = `${reportBaseName}.gayax-e205-report-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stagePath = uniqueSiblingPath(
    parentDirectory,
    reportBaseName,
    '.gayax-e205-report-stage-',
  );
  const backupPath = uniqueSiblingPath(
    parentDirectory,
    reportBaseName,
    '.gayax-e205-report-backup-',
  );
  const expectedBuffer = built.expectedBuffers['report.md'];
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  try {
    fs.writeFileSync(stagePath, expectedBuffer);
    requireCondition(
      fs.readFileSync(stagePath).equals(expectedBuffer),
      'report-stage-mismatch',
      stagePath,
    );
    if (fs.existsSync(resolvedReport)) {
      const stat = fs.lstatSync(resolvedReport);
      requireCondition(
        stat.isFile() && !stat.isSymbolicLink(),
        'unsafe-report-path',
        resolvedReport,
      );
      requireCondition(
        !fs.existsSync(backupPath),
        'report-backup-path-collision',
        backupPath,
      );
      fs.renameSync(resolvedReport, backupPath);
      movedExisting = true;
    }
    fs.renameSync(stagePath, resolvedReport);
    movedStage = true;
    requireCondition(
      fs.readFileSync(resolvedReport).equals(expectedBuffer),
      'report-readback-mismatch',
      resolvedReport,
    );
    committed = true;
    if (movedExisting) {
      assertManagedSibling(backupPath, parentDirectory, backupPrefix);
      fs.rmSync(backupPath, {
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
    }
  } catch (error) {
    if (movedStage && fs.existsSync(resolvedReport)) {
      try {
        fs.renameSync(resolvedReport, stagePath);
        movedStage = false;
      } catch {
        committed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedReport)) {
      fs.renameSync(backupPath, resolvedReport);
      movedExisting = false;
    }
    throw error;
  } finally {
    safeRemoveManagedFile(stagePath, parentDirectory, stagePrefix);
    if (committed && movedExisting) {
      safeRemoveManagedFile(backupPath, parentDirectory, backupPrefix);
    }
  }
}

export function verifyObsidianReport(reportPath, built) {
  const resolved = path.resolve(reportPath);
  requireCondition(
    fs.existsSync(resolved),
    E205_ERROR_CODES.REPORT_MISSING,
    resolved,
  );
  const stat = fs.lstatSync(resolved);
  requireCondition(
    stat.isFile() && !stat.isSymbolicLink(),
    'unsafe-report-path',
    resolved,
  );
  const buffer = fs.readFileSync(resolved);
  const expected = built.expectedBuffers['report.md'];
  assertNoSecretPatterns(buffer.toString('utf8'), 'readback/report.md');
  requireCondition(
    buffer.equals(expected),
    E205_ERROR_CODES.REPORT_MISMATCH,
    resolved,
  );
  return artifactIdentity(REPORT_RELATIVE_PATH, buffer);
}

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E205Error(
    E205_ERROR_CODES.UNSUPPORTED_ARGUMENTS,
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function rootPath(relativePath) {
  return path.join(REPO_ROOT, ...relativePath.split('/'));
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E205_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E205_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const reportPath = process.env.GAYAX_E205_REPORT_PATH
      ? path.resolve(process.env.GAYAX_E205_REPORT_PATH)
      : rootPath(REPORT_RELATIVE_PATH);
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E205Error(
        E205_ERROR_CODES.READBACK_INCOMPLETE,
        JSON.stringify(initialShape),
      );
    }
    if (!writeMode && !fs.existsSync(reportPath)) {
      throw new E205Error(E205_ERROR_CODES.REPORT_MISSING, reportPath);
    }
    const built = buildArtifacts();
    if (writeMode) {
      writeArtifactsAtomically(outputDirectory, built);
      writeObsidianReportAtomically(reportPath, built);
    }
    const readback = verifyExpectedOutputs(
      outputDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
    const reportIdentity = verifyObsidianReport(reportPath, built);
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
      issueMappingStatus: ROUND.issueMappingStatus,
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
      obsidianReport: {
        path: REPORT_RELATIVE_PATH,
        bytes: reportIdentity.bytes,
        lines: reportIdentity.lines,
        sha256: reportIdentity.sha256,
        matched: true,
      },
      files: outputIdentity,
      manifest: {
        bytes: manifestIdentity.bytes,
        lines: manifestIdentity.lines,
        sha256: manifestIdentity.sha256,
      },
      totals: built.totals,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: true,
        externalCopyByteIdentical: true,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E205Error) {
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
