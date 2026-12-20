#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  parseNif,
} from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsIndex,
} from './grs.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);

export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e203-zone299-water-semantics',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/'
  + '2026-12-20-195-RR-06-RR-07-RR-02-E203-'
  + 'Zone299水体语义辅助高度NIF管线与边界静态闭环.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e203-zone299-water-semantics';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'zone299-water-semantics-contract.json',
  'fixed-function-water-contract.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e203.evidence.v1',
  'zone299-water-semantics-contract.json':
    'gayax.e203.zone299-water-semantics-contract.v1',
  'fixed-function-water-contract.json':
    'gayax.e203.fixed-function-water-contract.v1',
  'implementation-contract.json':
    'gayax.e203.implementation-contract.v1',
  'manifest.json': 'gayax.e203.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const ISSUE_MAPPING_STATUS =
  'provisional-reused-rr06-rr07-tracking-issue-root-mapping-pending';
export const PARENT_ZONE_ID = 299;
export const PARENT_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});
export const TERRAIN_TILE_WORLD_SIZE = 7.8125;
export const SERVER_HEIGHT_GRID = Object.freeze({
  tileWidth: 2560,
  tileHeight: 1536,
  vertexWidth: 2561,
  vertexHeight: 1537,
  childWidth: 640,
  childHeight: 640,
  childPointWidth: 641,
  childPointHeight: 641,
});

export const ROUND = Object.freeze({
  evidenceId: 'E203',
  parentEvidenceIds: Object.freeze(['E184', 'E199', 'E103', 'E162']),
  round: 195,
  issue: 201,
  issueMappingStatus: ISSUE_MAPPING_STATUS,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status:
    'static-zone299-water-semantics-auxiliary-height-nif-pipeline-runtime-open',
  title:
    'E203 Zone 299 water semantics, auxiliary height, NIF pipeline and boundary closure',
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

export const E203_ERROR_CODES = Object.freeze({
  INPUT_MISSING: 'input-missing',
  INPUT_PIN_MISMATCH: 'input-pin-mismatch',
  MODEL_INVARIANT: 'model-invariant',
  OUTPUT_DIRECTORY_INVALID: 'output-directory-invalid',
  OUTPUT_SHAPE_VIOLATION: 'output-shape-violation',
  OUTPUT_CONTENT_MISMATCH: 'output-content-mismatch',
  READBACK_INCOMPLETE: 'readback-incomplete',
  UNSUPPORTED_ARGUMENTS: 'unsupported-arguments',
});

export class E203Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E203Error';
    this.code = code;
  }
}

function requireCondition(condition, code, message) {
  if (!condition) {
    throw new E203Error(code, message);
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
      throw new E203Error(
        E203_ERROR_CODES.MODEL_INVARIANT,
        `${label} contains a secret-like pattern`,
      );
    }
  }
}

export const ZONE_SPECS = Object.freeze([
  Object.freeze({
    id: 200,
    name: '威灵山脉',
    bounds: Object.freeze({
      minX: -4000, minY: 5500, maxX: 1000, maxY: 10500,
    }),
    zonesText: Object.freeze({ xMin: 992, yMin: 1011 }),
    tileOrigin: Object.freeze({ x: 0, y: 576 }),
    grs: Object.freeze({
      bytes: 4996219,
      sha256:
        '33d470e63e14df350cab49febbc7c02e2fbc3f2e8025a321b28b77948407271c',
      entries: Object.freeze({ grass: 98, h: 200, lay: 100, t: 200, w: 100 }),
      alias: Object.freeze({
        hCount: 100,
        tCount: 100,
        shiftX: 20,
        shiftY: 1,
      }),
    }),
    nif: Object.freeze({
      bytes: 124388,
      sha256:
        '08f75bdf590b53b76f15e62cdd18c6b7f5008d8ec4511429938645576f82b19c',
    }),
    scene: Object.freeze({
      bytes: 15009,
      sha256:
        'cf72731633208c0032247a95587df8b93bb78943b61d18c0efd22e1e7be80268',
    }),
    waterBounds: Object.freeze({
      min: Object.freeze([-3400.0003906250004, 6250, 102.03685302734375]),
      max: Object.freeze([-100.00039062500001, 10100, 102.03685302734375]),
    }),
    containment: Object.freeze({
      own: Object.freeze([1, 0, 0]),
      parent: Object.freeze([1, 0, 0]),
    }),
  }),
  Object.freeze({
    id: 201,
    name: '戈兰蒂峡谷',
    bounds: Object.freeze({
      minX: 11000, minY: 8000, maxX: 16000, maxY: 13000,
    }),
    zonesText: Object.freeze({ xMin: 1022, yMin: 1016 }),
    tileOrigin: Object.freeze({ x: 1920, y: 896 }),
    grs: Object.freeze({
      bytes: 3733219,
      sha256:
        '354449ff5da1813c90ba8524f3b9e5564ef1be62447021edfc65b3b54fb75ef1',
      entries: Object.freeze({ grass: 98, h: 100, lay: 100, t: 100, w: 100 }),
    }),
    nif: Object.freeze({
      bytes: 585104,
      sha256:
        '4f4b2b266601798363cff237c3a40e05026ae89cd8a192118d252143e616af3b',
    }),
    scene: Object.freeze({
      bytes: 191712,
      sha256:
        '6efe8af05082d82f54878f4cc599fb992b214922cb94d68d59548f5920c4593a',
    }),
    waterBounds: Object.freeze({
      min: Object.freeze([12300, 8000, -50.33996238706625]),
      max: Object.freeze([15950, 13000, 151.989599609375]),
    }),
    containment: Object.freeze({
      own: Object.freeze([16, 0, 0]),
      parent: Object.freeze([16, 0, 0]),
    }),
  }),
  Object.freeze({
    id: 202,
    name: '梅萨海岸',
    bounds: Object.freeze({
      minX: 11000, minY: 3000, maxX: 16000, maxY: 8000,
    }),
    zonesText: Object.freeze({ xMin: 1022, yMin: 1006 }),
    tileOrigin: Object.freeze({ x: 1920, y: 256 }),
    grs: Object.freeze({
      bytes: 3651069,
      sha256:
        '794055a151335f82d94738c4e613aef4d3ffd886843194e0451d0774e4940ab8',
      entries: Object.freeze({ grass: 93, h: 100, lay: 100, t: 100, w: 100 }),
    }),
    nif: Object.freeze({
      bytes: 577290,
      sha256:
        '7e8095611eae667af131a4258632b59286b9e0517d42af8fb9309273ae8969e0',
    }),
    scene: Object.freeze({
      bytes: 290485,
      sha256:
        '368bb43b126bd0989ef08e44b43f1207a98f54b3b5869eacffc279c4e3350135',
    }),
    waterBounds: Object.freeze({
      min: Object.freeze([11000, 0, -52.522988891601564]),
      max: Object.freeze([16000, 8000.000390625, -2.302146148681641]),
    }),
    containment: Object.freeze({
      own: Object.freeze([17, 3, 13]),
      parent: Object.freeze([28, 0, 5]),
    }),
  }),
  Object.freeze({
    id: 203,
    name: '格拉泰平野',
    bounds: Object.freeze({
      minX: 6000, minY: 1000, maxX: 11000, maxY: 6000,
    }),
    zonesText: Object.freeze({ xMin: 1012, yMin: 1002 }),
    tileOrigin: Object.freeze({ x: 1280, y: 0 }),
    grs: Object.freeze({
      bytes: 3651069,
      sha256:
        '5bb0c69b995dd33f9e825d8c26c6eb232c365ff1f58ff56c97a337c4976acf3e',
      entries: Object.freeze({ grass: 93, h: 100, lay: 100, t: 100, w: 100 }),
    }),
    nif: Object.freeze({
      bytes: 313221,
      sha256:
        '8786f81ebdd620312227b20c431e824349882f0b762b79e94d4282c92e6c9299',
    }),
    scene: Object.freeze({
      bytes: 172135,
      sha256:
        '266b2352845795d5e9ef08a6f17509e969bdbe62f8daa0e34c56c34d7682dddd',
    }),
    waterBounds: Object.freeze({
      min: Object.freeze([6000, 0, -46.599865722656254]),
      max: Object.freeze([11000, 5200, -11.4368408203125]),
    }),
    containment: Object.freeze({
      own: Object.freeze([15, 5, 0]),
      parent: Object.freeze([15, 5, 0]),
    }),
  }),
  Object.freeze({
    id: 204,
    name: '阿尔凯高原',
    bounds: Object.freeze({
      minX: 1000, minY: 3000, maxX: 6000, maxY: 8000,
    }),
    zonesText: Object.freeze({ xMin: 1002, yMin: 1006 }),
    tileOrigin: Object.freeze({ x: 640, y: 256 }),
    grs: Object.freeze({
      bytes: 3733219,
      sha256:
        'c281e34a1d64b33578bb8e488261b68f6c5addfc836a18626a6d2247f8048371',
      entries: Object.freeze({ grass: 98, h: 100, lay: 100, t: 100, w: 100 }),
    }),
    nif: Object.freeze({
      bytes: 74190,
      sha256:
        'fbe291e0b8c5779431cdcbf846af9217d9a3a939fcde9309c731b79002531ae5',
    }),
    scene: Object.freeze({
      bytes: 95073,
      sha256:
        '90c75cc8b0ebd9e244d87025cf42186ff2f3fe1e17ac626b8b438461888f058b',
    }),
    waterBounds: Object.freeze({
      min: Object.freeze([1000, 3000, -35.599865722656254]),
      max: Object.freeze([6000, 8000, -6.8666259765625]),
    }),
    containment: Object.freeze({
      own: Object.freeze([11, 0, 0]),
      parent: Object.freeze([11, 0, 0]),
    }),
  }),
]);

export const ZONE_IDS = Object.freeze(ZONE_SPECS.map((spec) => spec.id));

export const WATER_TEXTURE_PINS = Object.freeze([
  Object.freeze({
    id: 'water-texture-w200-00',
    path: 'gayax-web/imports/gayax-water-assets/textures/w200_00.png',
    bytes: 5328,
    lines: 29,
    sha256:
      '5164c83dcef9249a208949b2a734f7a499767a90e310bf6a3d3944c374514276',
  }),
  Object.freeze({
    id: 'water-texture-w201-00',
    path: 'gayax-web/imports/gayax-water-assets/textures/w201_00.png',
    bytes: 5349,
    lines: 29,
    sha256:
      '43291fd85761a75d08c0b087bf1337702a83eba3de56d9d1d84c084505f8a392',
  }),
  Object.freeze({
    id: 'water-texture-w201-01',
    path: 'gayax-web/imports/gayax-water-assets/textures/w201_01.png',
    bytes: 8379,
    lines: 80,
    sha256:
      '867fa45b8fe67cf3bbb16e0505d442df1a64e230affb290c4d01b7354b303e82',
  }),
  Object.freeze({
    id: 'water-texture-w201-02',
    path: 'gayax-web/imports/gayax-water-assets/textures/w201_02.png',
    bytes: 8285,
    lines: 75,
    sha256:
      'a8f337318676a411561b65b2574a0a1373b2885794055be3016187a049abfe2e',
  }),
  Object.freeze({
    id: 'water-texture-w202-00',
    path: 'gayax-web/imports/gayax-water-assets/textures/w202_00.png',
    bytes: 5349,
    lines: 29,
    sha256:
      '43291fd85761a75d08c0b087bf1337702a83eba3de56d9d1d84c084505f8a392',
  }),
  Object.freeze({
    id: 'water-texture-w203-00',
    path: 'gayax-web/imports/gayax-water-assets/textures/w203_00.png',
    bytes: 5349,
    lines: 29,
    sha256:
      '43291fd85761a75d08c0b087bf1337702a83eba3de56d9d1d84c084505f8a392',
  }),
  Object.freeze({
    id: 'water-texture-w204-00',
    path: 'gayax-web/imports/gayax-water-assets/textures/w204_00.png',
    bytes: 5349,
    lines: 29,
    sha256:
      '43291fd85761a75d08c0b087bf1337702a83eba3de56d9d1d84c084505f8a392',
  }),
]);

export const CORE_INPUT_PINS = Object.freeze([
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
    id: 'water-grs',
    role: 'original client water NIF GRS archive',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water.grs',
    bytes: 7199268,
    lines: 11078,
    sha256:
      '974c48e96d30ef51f86f9cc0d9c27946c4128f6cf8990597c2685c321aa3c910',
  }),
  Object.freeze({
    id: 'water-png-grs',
    role: 'original client water PNG GRS archive',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water_png.grs',
    bytes: 266894,
    lines: 2145,
    sha256:
      'd68b4fcad1a4b2c230c3acc045f9b7a89aa0f9d618a52f8fbf1cca121c8e4093',
  }),
  Object.freeze({
    id: 'water-dds-grs',
    role: 'original client water DDS GRS archive',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water_dds.grs',
    bytes: 821146,
    lines: 4176,
    sha256:
      '59948b4f59e5aed0ddeb25a8370171c0fc1463b12e4432e0e9a0574a517d0e23',
  }),
  Object.freeze({
    id: 'water-assets-json',
    role: 'imported water metadata and placement ledger',
    path: 'gayax-web/imports/gayax-water-assets.json',
    bytes: 521273,
    lines: 17532,
    sha256:
      '06778b75bac027b3abc39881716bd01bbb8bbadc9ffef8c3732f8998f6b787f6',
  }),
  Object.freeze({
    id: 'water-assets-manifest',
    role: 'imported water archive manifest',
    path: 'gayax-web/imports/gayax-water-assets.manifest.json',
    bytes: 326880,
    lines: 10014,
    sha256:
      'f7c89bb67573a403ba6b33287ae17c317d1c9cb1846869ea6880d03f1f003c17',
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
  ...ZONE_SPECS.map((spec) => Object.freeze({
    id: `zone-${spec.id}-grs`,
    role: `original child Zone ${spec.id} GRS terrain archive`,
    path:
      `Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/${spec.id}.grs`,
    bytes: spec.grs.bytes,
    lines: {
      200: 6199,
      201: 3480,
      202: 4038,
      203: 5327,
      204: 3815,
    }[spec.id],
    sha256: spec.grs.sha256,
  })),
  ...ZONE_SPECS.map((spec) => Object.freeze({
    id: `w${spec.id}-nif`,
    role: `imported original water NIF for child Zone ${spec.id}`,
    path: `gayax-web/imports/gayax-water-assets/source/nif/w${spec.id}.nif`,
    bytes: spec.nif.bytes,
    lines: {
      200: 407,
      201: 786,
      202: 910,
      203: 750,
      204: 252,
    }[spec.id],
    sha256: spec.nif.sha256,
  })),
  ...ZONE_SPECS.map((spec) => Object.freeze({
    id: `w${spec.id}-scene`,
    role: `imported water scene summary for child Zone ${spec.id}`,
    path: `gayax-web/imports/gayax-water-assets/scenes/w${spec.id}.json`,
    bytes: spec.scene.bytes,
    lines: {
      200: 638,
      201: 8352,
      202: 13132,
      203: 7826,
      204: 4328,
    }[spec.id],
    sha256: spec.scene.sha256,
  })),
  ...WATER_TEXTURE_PINS,
]);

export const CLIENT_IMAGE_BASE = 0x400000;

export const EXPECTED_FUNCTION_SPANS = Object.freeze([
  Object.freeze({
    id: 'chunk-file-loader',
    name: 'FUN_0057b460',
    startVa: 0x0057b460,
    endExclusiveVa: 0x0057b520,
    bytes: 192,
    sha256:
      '4a33ec4bd16ebbde7bb9713e48a88fd7f740765309eda3fe1c58537e4ae7beb7',
  }),
  Object.freeze({
    id: 'zone-layer-loader',
    name: 'FUN_0057b520',
    startVa: 0x0057b520,
    endExclusiveVa: 0x0057b9a0,
    bytes: 1152,
    sha256:
      'abde9df5422496fa091285ae9c9376673a8c9b4237441beb59dd3b2d92dcd757',
  }),
  Object.freeze({
    id: 'terrain-detail-grid-loader',
    name: 'FUN_0057fd30',
    startVa: 0x0057fd30,
    endExclusiveVa: 0x00580c8d,
    bytes: 3933,
    sha256:
      'c10aa79dac2a28596fd0bc7293a786631d4d96de30943eebb89226e07ea97303',
  }),
  Object.freeze({
    id: 'support-height-f',
    name: 'FUN_00581480',
    startVa: 0x00581480,
    endExclusiveVa: 0x00581672,
    bytes: 498,
    sha256:
      '03a81561aac7e25d04ee39550aea9b10d3d44f180cfc50ab3747f95e0c63988a',
  }),
  Object.freeze({
    id: 'support-height-w',
    name: 'FUN_00581680',
    startVa: 0x00581680,
    endExclusiveVa: 0x00581843,
    bytes: 451,
    sha256:
      'd2891cb1515eff5b585430940dd4b99b68cc259bb58bd05a5f1b090492d0f1cb',
  }),
  Object.freeze({
    id: 'support-branch',
    name: 'FUN_004a41f0',
    startVa: 0x004a41f0,
    endExclusiveVa: 0x004a45c0,
    bytes: 976,
    sha256:
      '2957f3ec2de9d9fadc1e3ff04fba0d269075a038508c6b0834e5ba77cbb60f75',
  }),
]);

export const EXPECTED_DATA_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'height-sentinel',
    va: 0x0066f470,
    bytes: 4,
    float32: -10000,
  }),
  Object.freeze({
    id: 'height-offset',
    va: 0x0066e990,
    bytes: 4,
    float32: 10000,
  }),
  Object.freeze({
    id: 'bilinear-one',
    va: 0x0066e918,
    bytes: 4,
    float32: 1,
  }),
  Object.freeze({
    id: 'grid-unit-scale',
    va: 0x0066ec78,
    bytes: 4,
    float32: 0.006399999838322401,
  }),
]);

export const EXPECTED_ZONE_METRICS = Object.freeze({
  200: Object.freeze({
    payloadNonzero: 87472,
    wUnique: 2,
    wNonzero: 84792,
    wMin: 12040,
    wMax: 12040,
    wCorrelationNonzero: null,
    tinfoWaterCells: 0,
    tinfoWaterAnyW: 0,
    tinfoWaterAllW: 0,
    serverHeightEqualsClientH: 410881,
    serverHeightEqualsMaxHW: 362918,
    alignment: Object.freeze({
      inclusiveBoundsVertices: 2341,
      sampledVertices: 2341,
      nonzeroWVertices: 2341,
      normal: 1895,
      flipY: 790,
      flipX: 598,
      both: 961,
    }),
  }),
  201: Object.freeze({
    payloadNonzero: 75441,
    wUnique: 263,
    wNonzero: 73256,
    wMin: 9288,
    wMax: 13039,
    wCorrelationNonzero: 0.699183,
    tinfoWaterCells: 55411,
    tinfoWaterAnyW: 54639,
    tinfoWaterAllW: 54160,
    serverHeightEqualsClientH: 410881,
    serverHeightEqualsMaxHW: 375402,
    alignment: Object.freeze({
      inclusiveBoundsVertices: 2270,
      sampledVertices: 2263,
      nonzeroWVertices: 2222,
      normal: 1683,
      flipY: 334,
      flipX: 55,
      both: 0,
    }),
  }),
  202: Object.freeze({
    payloadNonzero: 106203,
    wUnique: 23,
    wNonzero: 103726,
    wMin: 8968,
    wMax: 9953,
    wCorrelationNonzero: 0.067563,
    tinfoWaterCells: 69011,
    tinfoWaterAnyW: 49097,
    tinfoWaterAllW: 48332,
    serverHeightEqualsClientH: 410881,
    serverHeightEqualsMaxHW: 347744,
    alignment: Object.freeze({
      inclusiveBoundsVertices: 3185,
      sampledVertices: 3182,
      nonzeroWVertices: 2635,
      normal: 2229,
      flipY: 805,
      flipX: 1130,
      both: 716,
    }),
  }),
  203: Object.freeze({
    payloadNonzero: 123104,
    wUnique: 302,
    wNonzero: 119695,
    wMin: 9068,
    wMax: 9771,
    wCorrelationNonzero: 0.071683,
    tinfoWaterCells: 65025,
    tinfoWaterAnyW: 60815,
    tinfoWaterAllW: 59385,
    serverHeightEqualsClientH: 410881,
    serverHeightEqualsMaxHW: 319758,
    alignment: Object.freeze({
      inclusiveBoundsVertices: 3538,
      sampledVertices: 3467,
      nonzeroWVertices: 3467,
      normal: 2943,
      flipY: 755,
      flipX: 745,
      both: 562,
    }),
  }),
  204: Object.freeze({
    payloadNonzero: 44990,
    wUnique: 5,
    wNonzero: 43645,
    wMin: 9288,
    wMax: 9862,
    wCorrelationNonzero: 0.161683,
    tinfoWaterCells: 33237,
    tinfoWaterAnyW: 30203,
    tinfoWaterAllW: 29077,
    serverHeightEqualsClientH: 410881,
    serverHeightEqualsMaxHW: 382202,
    alignment: Object.freeze({
      inclusiveBoundsVertices: 1353,
      sampledVertices: 1340,
      nonzeroWVertices: 1293,
      normal: 936,
      flipY: 202,
      flipX: 41,
      both: 0,
    }),
  }),
});

export const EXPECTED_FIXED_FUNCTION_CENSUS = Object.freeze({
  200: Object.freeze({
    blocks: 16,
    parsedBlocks: 16,
    unresolvedBlocks: 0,
    unresolvedTypes: Object.freeze({}),
    shapes: 1,
    meshShapes: 1,
    particleShapes: 0,
    vertices: 2341,
    meshVertices: 2341,
    particleVertices: 0,
    triangles: 4134,
    materials: Object.freeze({ avartron_water: 1 }),
    alphaBlocks: 1,
    alphaFlags: Object.freeze({ 4333: 1 }),
    zBufferBlocks: 1,
    zBufferFlags: Object.freeze({ 3: 1 }),
    zBufferFunctions: Object.freeze({ 3: 1 }),
    vertexColorBlocks: 1,
    vertexColorFlags: Object.freeze({ 0: 1 }),
    vertexColorModes: Object.freeze({ 0: 1 }),
    vertexColorLightingModes: Object.freeze({ 1: 1 }),
    texturingBlocks: 1,
    texturingFlags: Object.freeze({ 0: 1 }),
    texturingApplyModes: Object.freeze({ 2: 1 }),
    baseUvSets: Object.freeze({ 0: 1 }),
    detailUvSets: Object.freeze({ 1: 1 }),
    detailShapeCount: 1,
    sourceTextureBlocks: 2,
    uvControllers: 2,
    uvFlags: Object.freeze({ 0: 1, 1: 1 }),
    keyframeControllers: 0,
    keyframeData: 0,
    morphControllers: 0,
    particleControllers: 0,
    growFadeBlocks: 0,
  }),
  201: Object.freeze({
    blocks: 170,
    parsedBlocks: 156,
    unresolvedBlocks: 14,
    unresolvedTypes: Object.freeze({
      NiKeyframeData: 12,
      NiParticleGrowFade: 1,
      NiParticleSystemController: 1,
    }),
    shapes: 16,
    meshShapes: 15,
    particleShapes: 1,
    vertices: 7270,
    meshVertices: 2270,
    particleVertices: 5000,
    triangles: 3614,
    materials: Object.freeze({
      avartron_water: 1,
      big_waterfall: 1,
      water_fall_particle: 1,
    }),
    alphaBlocks: 2,
    alphaFlags: Object.freeze({ 4333: 2 }),
    zBufferBlocks: 1,
    zBufferFlags: Object.freeze({ 3: 1 }),
    zBufferFunctions: Object.freeze({ 3: 1 }),
    vertexColorBlocks: 2,
    vertexColorFlags: Object.freeze({ 0: 2 }),
    vertexColorModes: Object.freeze({ 0: 1, 2: 1 }),
    vertexColorLightingModes: Object.freeze({ 1: 2 }),
    texturingBlocks: 3,
    texturingFlags: Object.freeze({ 0: 3 }),
    texturingApplyModes: Object.freeze({ 2: 3 }),
    baseUvSets: Object.freeze({ 0: 16 }),
    detailUvSets: Object.freeze({ 1: 14 }),
    detailShapeCount: 14,
    sourceTextureBlocks: 4,
    uvControllers: 29,
    uvFlags: Object.freeze({ 0: 15, 1: 14 }),
    keyframeControllers: 12,
    keyframeData: 12,
    morphControllers: 1,
    particleControllers: 1,
    growFadeBlocks: 1,
  }),
  202: Object.freeze({
    blocks: 288,
    parsedBlocks: 280,
    unresolvedBlocks: 8,
    unresolvedTypes: Object.freeze({ NiKeyframeData: 8 }),
    shapes: 33,
    meshShapes: 33,
    particleShapes: 0,
    vertices: 9705,
    meshVertices: 9705,
    particleVertices: 0,
    triangles: 17203,
    materials: Object.freeze({ avartron_water: 1 }),
    alphaBlocks: 1,
    alphaFlags: Object.freeze({ 4333: 1 }),
    zBufferBlocks: 1,
    zBufferFlags: Object.freeze({ 3: 1 }),
    zBufferFunctions: Object.freeze({ 3: 1 }),
    vertexColorBlocks: 1,
    vertexColorFlags: Object.freeze({ 0: 1 }),
    vertexColorModes: Object.freeze({ 0: 1 }),
    vertexColorLightingModes: Object.freeze({ 1: 1 }),
    texturingBlocks: 1,
    texturingFlags: Object.freeze({ 0: 1 }),
    texturingApplyModes: Object.freeze({ 2: 1 }),
    baseUvSets: Object.freeze({ 0: 33 }),
    detailUvSets: Object.freeze({ 1: 33 }),
    detailShapeCount: 33,
    sourceTextureBlocks: 2,
    uvControllers: 66,
    uvFlags: Object.freeze({ 0: 33, 1: 33 }),
    keyframeControllers: 8,
    keyframeData: 8,
    morphControllers: 0,
    particleControllers: 0,
    growFadeBlocks: 0,
  }),
  203: Object.freeze({
    blocks: 172,
    parsedBlocks: 170,
    unresolvedBlocks: 2,
    unresolvedTypes: Object.freeze({ NiKeyframeData: 2 }),
    shapes: 20,
    meshShapes: 20,
    particleShapes: 0,
    vertices: 5638,
    meshVertices: 5638,
    particleVertices: 0,
    triangles: 9790,
    materials: Object.freeze({ avartron_water: 1 }),
    alphaBlocks: 1,
    alphaFlags: Object.freeze({ 4333: 1 }),
    zBufferBlocks: 1,
    zBufferFlags: Object.freeze({ 3: 1 }),
    zBufferFunctions: Object.freeze({ 3: 1 }),
    vertexColorBlocks: 1,
    vertexColorFlags: Object.freeze({ 0: 1 }),
    vertexColorModes: Object.freeze({ 0: 1 }),
    vertexColorLightingModes: Object.freeze({ 1: 1 }),
    texturingBlocks: 1,
    texturingFlags: Object.freeze({ 0: 1 }),
    texturingApplyModes: Object.freeze({ 2: 1 }),
    baseUvSets: Object.freeze({ 0: 20 }),
    detailUvSets: Object.freeze({ 1: 20 }),
    detailShapeCount: 20,
    sourceTextureBlocks: 2,
    uvControllers: 40,
    uvFlags: Object.freeze({ 0: 20, 1: 20 }),
    keyframeControllers: 2,
    keyframeData: 2,
    morphControllers: 0,
    particleControllers: 0,
    growFadeBlocks: 0,
  }),
  204: Object.freeze({
    blocks: 96,
    parsedBlocks: 96,
    unresolvedBlocks: 0,
    unresolvedTypes: Object.freeze({}),
    shapes: 11,
    meshShapes: 11,
    particleShapes: 0,
    vertices: 1353,
    meshVertices: 1353,
    particleVertices: 0,
    triangles: 2130,
    materials: Object.freeze({ avartron_water: 1 }),
    alphaBlocks: 1,
    alphaFlags: Object.freeze({ 4333: 1 }),
    zBufferBlocks: 1,
    zBufferFlags: Object.freeze({ 3: 1 }),
    zBufferFunctions: Object.freeze({ 3: 1 }),
    vertexColorBlocks: 1,
    vertexColorFlags: Object.freeze({ 0: 1 }),
    vertexColorModes: Object.freeze({ 0: 1 }),
    vertexColorLightingModes: Object.freeze({ 1: 1 }),
    texturingBlocks: 1,
    texturingFlags: Object.freeze({ 0: 1 }),
    texturingApplyModes: Object.freeze({ 2: 1 }),
    baseUvSets: Object.freeze({ 0: 11 }),
    detailUvSets: Object.freeze({ 1: 11 }),
    detailShapeCount: 11,
    sourceTextureBlocks: 2,
    uvControllers: 22,
    uvFlags: Object.freeze({ 0: 11, 1: 11 }),
    keyframeControllers: 0,
    keyframeData: 0,
    morphControllers: 0,
    particleControllers: 0,
    growFadeBlocks: 0,
  }),
});

export const ASSERTION_IDS = Object.freeze([
  'E203-A01-input-pins-matched',
  'E203-A02-client-spans-and-anchors',
  'E203-A03-client-sampling-and-fallback-chain',
  'E203-A04-grs-entry-seam-integrity',
  'E203-A05-terrain-grid-census-and-correlation',
  'E203-A06-tinfo-water-mask-boundary',
  'E203-A07-add-watermap-server-height-relation',
  'E203-A08-no-f-slot-means-w-fallback',
  'E203-A09-water-grs-imported-asset-closure',
  'E203-A10-native-water-nif-census',
  'E203-A11-fixed-function-water-state',
  'E203-A12-morph-and-particle-controllers',
  'E203-A13-parent-local-bounds-containment',
  'E203-A14-height-alignment-positive-negative-controls',
  'E203-A15-runtime-claim-boundary',
  'E203-A16-output-shape-and-manifest-contract',
]);

const WATER_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_BLOCK_TYPES,
  'NiTriStrips',
  'NiTriStripsData',
]);
const WATER_PARSED_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_PARSED_BLOCK_TYPES,
  'NiUVController',
  'NiUVData',
  'NiRotatingParticles',
  'NiRotatingParticlesData',
]);

function readRelative(rootDirectory, relativePath) {
  return fs.readFileSync(path.join(rootDirectory, ...relativePath.split('/')));
}

function artifactIdentity(logicalPath, buffer) {
  return {
    path: logicalPath,
    bytes: buffer.length,
    lines: lineCount(buffer),
    sha256: sha256(buffer),
  };
}

export function verifyPinnedFiles(rootDirectory = REPO_ROOT) {
  const root = path.resolve(rootDirectory);
  return CORE_INPUT_PINS.map((pin) => {
    const absolutePath = path.join(root, ...pin.path.split('/'));
    requireCondition(
      fs.existsSync(absolutePath)
        && fs.statSync(absolutePath).isFile(),
      E203_ERROR_CODES.INPUT_MISSING,
      `${pin.id}: ${pin.path}`,
    );
    const buffer = readRelative(root, pin.path);
    const actual = artifactIdentity(pin.path, buffer);
    requireCondition(
      actual.bytes === pin.bytes
        && actual.lines === pin.lines
        && actual.sha256 === pin.sha256,
      E203_ERROR_CODES.INPUT_PIN_MISMATCH,
      `${pin.id} drifted: expected ${pin.bytes}/${pin.lines}/${pin.sha256}; `
      + `got ${actual.bytes}/${actual.lines}/${actual.sha256}`,
    );
    return {
      id: pin.id,
      role: pin.role,
      ...actual,
      matched: true,
    };
  });
}

function loadPinnedBufferSet(rootDirectory) {
  const entries = CORE_INPUT_PINS.map((pin) => ({
    pin,
    buffer: readRelative(rootDirectory, pin.path),
  }));
  return {
    entries,
    byId: Object.fromEntries(entries.map((entry) => [entry.pin.id, entry])),
  };
}

function peImageBase(buffer) {
  requireCondition(
    buffer.length > 0x40
      && buffer.toString('latin1', 0, 2) === 'MZ',
    E203_ERROR_CODES.MODEL_INVARIANT,
    'client binary is not MZ/PE',
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  requireCondition(
    peOffset + 0x38 <= buffer.length
      && buffer.toString('latin1', peOffset, peOffset + 4) === 'PE\u0000\u0000',
    E203_ERROR_CODES.MODEL_INVARIANT,
    'client binary PE header invalid',
  );
  return buffer.readUInt32LE(peOffset + 0x34);
}

function spanBytes(buffer, imageBase, span) {
  const startOffset = span.startVa - imageBase;
  const endOffset = span.endExclusiveVa - imageBase;
  requireCondition(
    startOffset >= 0 && endOffset <= buffer.length,
    E203_ERROR_CODES.MODEL_INVARIANT,
    `${span.name} span is outside client binary`,
  );
  return buffer.subarray(startOffset, endOffset);
}

export function analyzeClientBinary(binaryBuffer) {
  const imageBase = peImageBase(binaryBuffer);
  requireCondition(
    imageBase === CLIENT_IMAGE_BASE,
    E203_ERROR_CODES.MODEL_INVARIANT,
    `unexpected PE image base ${imageBase}`,
  );
  const spans = EXPECTED_FUNCTION_SPANS.map((span) => {
    const bytes = spanBytes(binaryBuffer, imageBase, span);
    const actualSha256 = sha256(bytes);
    requireCondition(
      bytes.length === span.bytes && actualSha256 === span.sha256,
      E203_ERROR_CODES.MODEL_INVARIANT,
      `${span.name} span drifted: ${bytes.length}/${actualSha256}`,
    );
    return {
      ...span,
      rawOffset: span.startVa - imageBase,
      matched: true,
    };
  });
  const anchors = EXPECTED_DATA_ANCHORS.map((anchor) => {
    const rawOffset = anchor.va - imageBase;
    const bytes = binaryBuffer.subarray(
      rawOffset,
      rawOffset + anchor.bytes,
    );
    const float32 = bytes.readFloatLE(0);
    requireCondition(
      bytes.length === anchor.bytes && float32 === anchor.float32,
      E203_ERROR_CODES.MODEL_INVARIANT,
      `${anchor.id} drifted: ${float32}`,
    );
    return {
      ...anchor,
      rawOffset,
      bytesHex: bytes.toString('hex'),
      sha256: sha256(bytes),
      matched: true,
    };
  });
  const stringTokens = [
    'Data/zone/%03d/%c%04d%04d.raw',
    '/zone/%03d/%c%04d%04d.raw',
    '/zone/%03d/t%04d%04d.raw',
  ];
  const strings = stringTokens.map((value) => {
    const needle = Buffer.from(`${value}\u0000`, 'latin1');
    const rawOffset = binaryBuffer.indexOf(needle);
    requireCondition(
      rawOffset >= 0,
      E203_ERROR_CODES.MODEL_INVARIANT,
      `client string anchor missing: ${value}`,
    );
    return {
      value,
      rawOffset,
      va: imageBase + rawOffset,
      bytes: needle.length - 1,
    };
  });
  return {
    imageBase,
    spans,
    anchors,
    strings,
    loaderContract: {
      recordsScannedMaximum: 64,
      recordStride: 0x74b0,
      chunkBytes: 0x2102,
      chunkGrid: 65,
      chunkChannels: 1,
      chunkElementBytes: 2,
      hOffset: 0x10,
      tOffset: 0x2112,
      wOffset: 0x32aa,
      fOffset: 0x53ac,
      fValidityByteOffset: 0x74ae,
      slotMarks: {
        h: '0x68',
        w: '0x77',
        f: '0x66',
      },
      dataFirstLoader: 'FUN_0057b460',
      grsLoader: 'FUN_0057b520',
      detailGridConsumer: 'FUN_0057fd30',
      detailGridConsumes: ['/h', '/tinfo'],
      detailGridDoesNotConsume: ['/w', '/f'],
      detailGridEvidenceGrade:
        'A-static-upstream-E173/E198R-span-call-chain',
      supportFunctions: {
        fHeight: {
          name: 'FUN_00581480',
          checksValidityByte: true,
          quadOffsets: [0x53ac, 0x53ae, 0x542e, 0x5430],
          weightedThenSubtract: 10000,
          sentinel: -10000,
        },
        wHeight: {
          name: 'FUN_00581680',
          checksValidityByte: false,
          quadOffsets: [0x32aa, 0x32ac, 0x332c, 0x332e],
          weightedThenSubtract: 10000,
          sentinel: -10000,
        },
        branch: {
          name: 'FUN_004a41f0',
          first: 'FUN_00581850',
          tryFunction: 'FUN_00581480',
          fallbackFunction: 'FUN_00581680',
          fallbackTrigger: 'f-result-equals-minus-10000',
          returnCodeFValid: 4,
          returnCodeWFallback: 1,
          unitConversion: 'serverWorldHeight=(clientHeight)/20',
        },
      },
    },
    evidenceGrade:
      'A-static-PE-spans/constants/strings; B-static-decompile-branch-labels',
  };
}

function parseEntryCoordinate(name) {
  const match = /^\/([htw])(\d{4})(\d{4})\.raw$/u.exec(name);
  if (!match) return null;
  return {
    kind: match[1],
    x: Number(match[2]),
    y: Number(match[3]),
  };
}

function countEntries(index) {
  const counts = { f: 0, grass: 0, h: 0, lay: 0, t: 0, w: 0, other: 0 };
  for (const entry of index.entries) {
    const coordinate = parseEntryCoordinate(entry.name);
    if (coordinate) {
      counts[coordinate.kind] += 1;
    } else if (/^\/lay\d{8}\.raw$/u.test(entry.name)) {
      counts.lay += 1;
    } else if (/^\/grass\d{8}\.raw$/u.test(entry.name)) {
      counts.grass += 1;
    } else if (/^\/f\d{8}\.raw$/u.test(entry.name)) {
      counts.f += 1;
    } else {
      counts.other += 1;
    }
  }
  return counts;
}

function entryCoordinateBounds(entries) {
  if (entries.length === 0) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const entry of entries) {
    const coordinate = parseEntryCoordinate(entry.name);
    minX = Math.min(minX, coordinate.x);
    maxX = Math.max(maxX, coordinate.x);
    minY = Math.min(minY, coordinate.y);
    maxY = Math.max(maxY, coordinate.y);
  }
  return { minX, maxX, minY, maxY };
}

function analyzeZoneEntryInventory(grs, spec) {
  const window = {
    minX: spec.zonesText.xMin,
    maxX: spec.zonesText.xMin + 9,
    minY: spec.zonesText.yMin,
    maxY: spec.zonesText.yMin + 9,
    width: 10,
    height: 10,
  };
  const entriesByKind = { h: [], t: [], w: [] };
  for (const entry of grs.index.entries) {
    const coordinate = parseEntryCoordinate(entry.name);
    if (coordinate) entriesByKind[coordinate.kind].push(entry);
  }
  const inWindow = (coordinate) => (
    coordinate.x >= window.minX && coordinate.x <= window.maxX
    && coordinate.y >= window.minY && coordinate.y <= window.maxY
  );
  const kinds = {};
  for (const kind of ['h', 't', 'w']) {
    const entries = entriesByKind[kind];
    const windowEntries = [];
    const outOfWindowEntries = [];
    for (const entry of entries) {
      const coordinate = parseEntryCoordinate(entry.name);
      if (inWindow(coordinate)) {
        windowEntries.push(entry);
      } else {
        outOfWindowEntries.push(entry);
      }
    }
    const actualNames = new Set(entries.map((entry) => entry.name));
    let missingCanonical = 0;
    for (let y = window.minY; y <= window.maxY; y += 1) {
      for (let x = window.minX; x <= window.maxX; x += 1) {
        const name = `/${kind}${String(x).padStart(4, '0')}${
          String(y).padStart(4, '0')
        }.raw`;
        if (!actualNames.has(name)) missingCanonical += 1;
      }
    }
    kinds[kind] = {
      entries: entries.length,
      inWindow: windowEntries.length,
      outOfWindow: outOfWindowEntries.length,
      missingCanonical,
      outOfWindowBounds: entryCoordinateBounds(outOfWindowEntries),
    };
  }
  let alias = null;
  if (spec.grs.alias) {
    const aliasKinds = {};
    for (const kind of ['h', 't']) {
      const extraEntries = entriesByKind[kind].filter(
        (entry) => !inWindow(parseEntryCoordinate(entry.name)),
      );
      let paired = 0;
      let identical = 0;
      let mismatched = 0;
      let orphan = 0;
      for (const entry of extraEntries) {
        const coordinate = parseEntryCoordinate(entry.name);
        const canonicalCoordinate = {
          x: coordinate.x - spec.grs.alias.shiftX,
          y: coordinate.y - spec.grs.alias.shiftY,
        };
        if (!inWindow(canonicalCoordinate)) {
          orphan += 1;
          continue;
        }
        const canonicalName =
          `/${kind}${String(canonicalCoordinate.x).padStart(4, '0')}${
            String(canonicalCoordinate.y).padStart(4, '0')
          }.raw`;
        const canonical = grs.index.entries.find(
          (candidate) => candidate.name === canonicalName,
        );
        if (!canonical) {
          orphan += 1;
          continue;
        }
        paired += 1;
        const aliasBytes = decodeGrsResource(
          grs.buffer,
          grs.index,
          entry,
          grs.keyStream,
        );
        const canonicalBytes = decodeGrsResource(
          grs.buffer,
          grs.index,
          canonical,
          grs.keyStream,
        );
        if (aliasBytes.equals(canonicalBytes)) {
          identical += 1;
        } else {
          mismatched += 1;
        }
      }
      aliasKinds[kind] = {
        aliasEntries: extraEntries.length,
        paired,
        identical,
        mismatched,
        orphan,
        aliasBounds: entryCoordinateBounds(extraEntries),
      };
    }
    alias = {
      shiftX: spec.grs.alias.shiftX,
      shiftY: spec.grs.alias.shiftY,
      kinds: aliasKinds,
      totalAliases: Object.values(aliasKinds).reduce(
        (sum, row) => sum + row.aliasEntries,
        0,
      ),
      totalIdentical: Object.values(aliasKinds).reduce(
        (sum, row) => sum + row.identical,
        0,
      ),
      totalOrphan: Object.values(aliasKinds).reduce(
        (sum, row) => sum + row.orphan,
        0,
      ),
    };
  }
  return { window, kinds, alias };
}

function decodeZoneLayer(grs, spec, kind) {
  const pointGrid = kind === 'h' || kind === 'w';
  const chunkSize = pointGrid ? 65 : 64;
  const targetSize = pointGrid ? 641 : 641;
  const output = pointGrid
    ? new Uint16Array(targetSize * targetSize)
    : new Uint8Array(targetSize * targetSize);
  const seen = new Uint8Array(targetSize * targetSize);
  let decodedChunks = 0;
  let duplicateWrites = 0;
  let seamConflicts = 0;
  let payloadNonzero = 0;
  let payloadBytes = 0;
  for (let localChunkY = 0; localChunkY < 10; localChunkY += 1) {
    for (let localChunkX = 0; localChunkX < 10; localChunkX += 1) {
      const chunkX = spec.zonesText.xMin + localChunkX;
      const chunkY = spec.zonesText.yMin + localChunkY;
      const entryName =
        `/${kind}${String(chunkX).padStart(4, '0')}`
        + `${String(chunkY).padStart(4, '0')}.raw`;
      const entry = grs.index.entries.find(
        (candidate) => candidate.name === entryName,
      );
      const expectedBytes = pointGrid ? 8450 : 4096;
      requireCondition(
        entry && entry.size === expectedBytes,
        E203_ERROR_CODES.MODEL_INVARIANT,
        `Zone ${spec.id} missing canonical ${entryName}`,
      );
      const decoded = decodeGrsResource(
        grs.buffer,
        grs.index,
        entry,
        grs.keyStream,
      );
      decodedChunks += 1;
      payloadBytes += decoded.length;
      for (let row = 0; row < chunkSize; row += 1) {
        for (let column = 0; column < chunkSize; column += 1) {
          const gridRow = localChunkY * 64 + row;
          const gridColumn = localChunkX * 64 + column;
          const gridIndex = gridRow * targetSize + gridColumn;
          const value = pointGrid
            ? decoded.readUInt16LE((row * chunkSize + column) * 2)
            : decoded[row * chunkSize + column];
          if (value !== 0) payloadNonzero += 1;
          if (seen[gridIndex] !== 0) {
            duplicateWrites += 1;
            if (output[gridIndex] !== value) seamConflicts += 1;
          }
          output[gridIndex] = value;
          seen[gridIndex] = 1;
        }
      }
    }
  }
  return {
    output,
    decodedChunks,
    duplicateWrites,
    seamConflicts,
    payloadNonzero,
    payloadBytes,
  };
}

function gridValueSummary(values) {
  const counts = new Map();
  let nonzero = 0;
  let minimumNonzero = 65535;
  let maximumNonzero = 0;
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    counts.set(value, (counts.get(value) ?? 0) + 1);
    if (value !== 0) {
      nonzero += 1;
      minimumNonzero = Math.min(minimumNonzero, value);
      maximumNonzero = Math.max(maximumNonzero, value);
    }
  }
  const valueCounts = Object.fromEntries(
    [...counts.entries()]
      .sort(([left], [right]) => left - right)
      .map(([value, count]) => [String(value), count]),
  );
  return {
    cells: values.length,
    uniqueValueCount: counts.size,
    valueCounts,
    nonzeroCells: nonzero,
    minimumNonzero: nonzero === 0 ? null : minimumNonzero,
    maximumNonzero: nonzero === 0 ? null : maximumNonzero,
  };
}

function pearsonNonzero(height, water) {
  let count = 0;
  let sumH = 0;
  let sumW = 0;
  let sumHH = 0;
  let sumWW = 0;
  let sumHW = 0;
  for (let index = 0; index < water.length; index += 1) {
    if (water[index] === 0) continue;
    const h = height[index];
    const w = water[index];
    count += 1;
    sumH += h;
    sumW += w;
    sumHH += h * h;
    sumWW += w * w;
    sumHW += h * w;
  }
  if (count === 0) return null;
  const numerator = count * sumHW - sumH * sumW;
  const denominator = Math.sqrt(
    (count * sumHH - sumH * sumH) * (count * sumWW - sumW * sumW),
  );
  if (denominator === 0) return null;
  return numerator / denominator;
}

function analyzeWaterSurfaceMask(height, water, tinfo) {
  let waterCells = 0;
  let anyW = 0;
  let allW = 0;
  let forbiddenBit7Cells = 0;
  for (let index = 0; index < tinfo.length; index += 1) {
    if ((tinfo[index] & 128) !== 0) forbiddenBit7Cells += 1;
  }
  for (let row = 0; row < 640; row += 1) {
    for (let column = 0; column < 640; column += 1) {
      if ((tinfo[row * 641 + column] & 7) !== 5) continue;
      waterCells += 1;
      const corners = [
        water[row * 641 + column],
        water[row * 641 + column + 1],
        water[(row + 1) * 641 + column],
        water[(row + 1) * 641 + column + 1],
      ];
      if (corners.some((value) => value !== 0)) anyW += 1;
      if (corners.every((value) => value !== 0)) allW += 1;
    }
  }
  return {
    classificationRule: '(tinfoByte & 7) === 5',
    forbiddenBitMask: 128,
    forbiddenBit7Cells,
    waterCells,
    cornersAnyWNonzeroCells: anyW,
    cornersAllWNonzeroCells: allW,
    semanticGrade:
      'B/C-static-E103-label-no-original-runtime-confirmation',
    semantics:
      'tinfo water-cell classification is independent from /w payload equality',
  };
}

function compareServerHeight(zone, height, water) {
  const server = zone.serverHeight;
  let equalsClientH = 0;
  let equalsMaxHW = 0;
  let hLessThanW = 0;
  let hGreaterThanW = 0;
  let equalHW = 0;
  for (let row = 0; row < 641; row += 1) {
    const fileRow = 1536 - zone.spec.tileOrigin.y - row;
    for (let column = 0; column < 641; column += 1) {
      const offset = (
        (fileRow * 2561 + zone.spec.tileOrigin.x + column) * 2
      );
      const serverValue = server.readUInt16LE(offset);
      const h = height[row * 641 + column];
      const w = water[row * 641 + column];
      if (serverValue === h) equalsClientH += 1;
      if (serverValue === Math.max(h, w)) equalsMaxHW += 1;
      if (h < w) hLessThanW += 1;
      if (h > w) hGreaterThanW += 1;
      if (h === w) equalHW += 1;
    }
  }
  return {
    comparedCells: 410881,
    equalsClientH,
    equalsMaxHW,
    maxHWMatchRatio: round(equalsMaxHW / 410881, 6),
    hLessThanW,
    hGreaterThanW,
    equalHW,
    addWatermapRule: 'for each cell: if height < water then height = water',
    serverWriteErrorStringMismatch: 'tinfo write error??',
    canonicalServerHeightContainsW: false,
    interpretation:
      'Archived height299.raw equals client /h and is not the result of '
      + 'running add_watermap with the archived /w grids.',
  };
}

function openZoneGrs(rootDirectory, spec) {
  const relativePath =
    `Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/${spec.id}.grs`;
  const buffer = readRelative(rootDirectory, relativePath);
  requireCondition(
    buffer.length === spec.grs.bytes && sha256(buffer) === spec.grs.sha256,
    E203_ERROR_CODES.INPUT_PIN_MISMATCH,
    `Zone ${spec.id} GRS drifted`,
  );
  const index = readGrsIndex(buffer);
  return {
    relativePath,
    buffer,
    index,
    keyStream: createKeyStream(),
  };
}

function analyzeZoneTerrain(rootDirectory, spec, parentHeight) {
  const grs = openZoneGrs(rootDirectory, spec);
  const counts = countEntries(grs.index);
  requireCondition(
    counts.other === 0 && counts.f === 0
      && Object.entries(spec.grs.entries).every(
        ([kind, expected]) => counts[kind] === expected,
      ),
    E203_ERROR_CODES.MODEL_INVARIANT,
    `Zone ${spec.id} GRS entry counts drifted: ${JSON.stringify(counts)}`,
  );
  const inventory = analyzeZoneEntryInventory(grs, spec);
  requireCondition(
    ['h', 't', 'w'].every((kind) => (
      inventory.kinds[kind].inWindow === 100
        && inventory.kinds[kind].missingCanonical === 0
    ))
      && (
        spec.grs.alias
          ? (
            inventory.alias?.kinds.h.aliasEntries === 100
            && inventory.alias?.kinds.h.identical === 100
            && inventory.alias?.kinds.h.mismatched === 0
            && inventory.alias?.kinds.h.orphan === 0
            && inventory.alias?.kinds.t.aliasEntries === 100
            && inventory.alias?.kinds.t.identical === 100
            && inventory.alias?.kinds.t.mismatched === 0
            && inventory.alias?.kinds.t.orphan === 0
            && inventory.kinds.h.outOfWindow === 100
            && inventory.kinds.t.outOfWindow === 100
            && inventory.kinds.w.outOfWindow === 0
          )
          : (
            inventory.alias === null
              && inventory.kinds.h.outOfWindow === 0
              && inventory.kinds.t.outOfWindow === 0
              && inventory.kinds.w.outOfWindow === 0
          )
      ),
    E203_ERROR_CODES.MODEL_INVARIANT,
    `Zone ${spec.id} GRS window or alias inventory drifted`,
  );
  const h = decodeZoneLayer(grs, spec, 'h');
  const t = decodeZoneLayer(grs, spec, 't');
  const w = decodeZoneLayer(grs, spec, 'w');
  requireCondition(
    h.duplicateWrites === 11619 && h.seamConflicts === 0
      && t.duplicateWrites === 0 && t.seamConflicts === 0
      && w.duplicateWrites === 11619 && w.seamConflicts === 0
      && h.payloadBytes === 845000 && t.payloadBytes === 409600
      && w.payloadBytes === 845000,
    E203_ERROR_CODES.MODEL_INVARIANT,
    `Zone ${spec.id} chunk seam or payload size drifted: ${
      JSON.stringify({
        h: {
          duplicateWrites: h.duplicateWrites,
          seamConflicts: h.seamConflicts,
          payloadBytes: h.payloadBytes,
        },
        t: {
          duplicateWrites: t.duplicateWrites,
          seamConflicts: t.seamConflicts,
          payloadBytes: t.payloadBytes,
        },
        w: {
          duplicateWrites: w.duplicateWrites,
          seamConflicts: w.seamConflicts,
          payloadBytes: w.payloadBytes,
        },
      })
    }`,
  );
  const hSummary = gridValueSummary(h.output);
  const wSummary = gridValueSummary(w.output);
  const correlation = pearsonNonzero(h.output, w.output);
  const tinfoWater = analyzeWaterSurfaceMask(h.output, w.output, t.output);
  const zone = {
    spec,
    grs,
    serverHeight: parentHeight,
    inventory,
    h,
    t,
    w,
    hSummary,
    wSummary,
    correlation,
    tinfoWater,
  };
  zone.serverHeightRelation = compareServerHeight(zone, h.output, w.output);
  return zone;
}

function countBy(rows, selector) {
  return Object.fromEntries(
    Object.entries(
      rows.reduce((accumulator, row) => {
        const key = String(selector(row));
        accumulator[key] = (accumulator[key] ?? 0) + 1;
        return accumulator;
      }, {}),
    ).sort(([left], [right]) => left.localeCompare(right)),
  );
}

function payloadForBlock(buffer, block) {
  const typeLength = buffer.readUInt32LE(block.offset);
  const payloadOffset = block.offset + 4 + typeLength;
  requireCondition(
    typeLength > 0 && payloadOffset > block.offset
      && payloadOffset <= block.endOffset,
    E203_ERROR_CODES.MODEL_INVARIANT,
    `block #${block.index} has invalid payload offset`,
  );
  return buffer.subarray(payloadOffset, block.endOffset);
}

function classifyShapeBounds(shapeBounds, zoneBounds) {
  const width = Math.max(0, shapeBounds.maxX - shapeBounds.minX);
  const height = Math.max(0, shapeBounds.maxY - shapeBounds.minY);
  const area = width * height;
  const overlapWidth = Math.max(
    0,
    Math.min(shapeBounds.maxX, zoneBounds.maxX)
      - Math.max(shapeBounds.minX, zoneBounds.minX),
  );
  const overlapHeight = Math.max(
    0,
    Math.min(shapeBounds.maxY, zoneBounds.maxY)
      - Math.max(shapeBounds.minY, zoneBounds.minY),
  );
  const overlapArea = overlapWidth * overlapHeight;
  if (overlapArea <= 0) return 'outside';
  if (area > 0 && overlapArea >= area - 1e-6) return 'inside';
  return 'partial';
}

function transformPoint(matrix, x, y, z) {
  return [
    (matrix[0] * x + matrix[1] * y + matrix[2] * z + matrix[3]) * 0.05,
    (matrix[4] * x + matrix[5] * y + matrix[6] * z + matrix[7]) * 0.05,
    (matrix[8] * x + matrix[9] * y + matrix[10] * z + matrix[11]) * 0.05,
  ];
}

function shapeVertexBounds(shape, geometry) {
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index < geometry.positions.length; index += 3) {
    const point = transformPoint(
      shape.worldMatrix,
      geometry.positions[index],
      geometry.positions[index + 1],
      geometry.positions[index + 2],
    );
    for (let axis = 0; axis < 3; axis += 1) {
      minimum[axis] = Math.min(minimum[axis], point[axis]);
      maximum[axis] = Math.max(maximum[axis], point[axis]);
    }
  }
  return { min: minimum, max: maximum };
}

function overallBounds(shapes) {
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  for (const shape of shapes) {
    for (let axis = 0; axis < 3; axis += 1) {
      minimum[axis] = Math.min(minimum[axis], shape.vertexBounds.min[axis]);
      maximum[axis] = Math.max(maximum[axis], shape.vertexBounds.max[axis]);
    }
  }
  return { min: minimum, max: maximum };
}

function boundsClassification(shapes, bounds) {
  const counts = { inside: 0, partial: 0, outside: 0 };
  for (const shape of shapes) {
    const shapeBounds = {
      minX: shape.vertexBounds.min[0],
      minY: shape.vertexBounds.min[1],
      maxX: shape.vertexBounds.max[0],
      maxY: shape.vertexBounds.max[1],
    };
    counts[classifyShapeBounds(shapeBounds, bounds)] += 1;
  }
  return counts;
}

function arrayEquals(left, right, epsilon = 1e-9) {
  return left.length === right.length
    && left.every((value, index) => Math.abs(value - right[index]) <= epsilon);
}

function boundsTuple(shapes, zoneBounds) {
  return {
    own: boundsClassification(shapes, zoneBounds),
    parent: boundsClassification(shapes, PARENT_BOUNDS),
  };
}

function containmentTuple(classification) {
  return [
    classification.inside,
    classification.partial,
    classification.outside,
  ];
}

function buildMorphContract(nif) {
  const shape = nif.blocks[39];
  const controller = nif.blocks[40];
  const data = nif.blocks[43];
  requireCondition(
    shape?.type === 'NiTriShape'
      && shape.controllerRef === 40
      && controller?.type === 'NiGeomMorpherController'
      && controller.nextControllerRef === 41
      && controller.flags === 24
      && controller.frequency === 1
      && controller.phase === 0
      && controller.startTime === 0
      && controller.endTime === 1.6666667461395264
      && controller.targetRef === 39
      && controller.dataRef === 43
      && data?.type === 'NiMorphData'
      && data.morphCount === 6
      && data.vertexCount === 30
      && data.relativeTargets === false
      && data.totalKeyCount === 36
      && data.morphs.length === 6,
    E203_ERROR_CODES.MODEL_INVARIANT,
    'w201 morph controller contract drifted',
  );
  const times = [
    0,
    0.3333333432674408,
    0.6666666865348816,
    1,
    1.3333333730697632,
    1.6666667461395264,
  ];
  const oneHot = data.morphs.every((morph, morphIndex) => (
    morph.keyCount === 6
      && morph.interpolation === 3
      && morph.vertexCount === 30
      && morph.keys.length === 6
      && morph.keys.every((key, keyIndex) => (
        key.time === times[keyIndex]
          && key.value === (keyIndex === morphIndex ? 1 : 0)
          && Array.isArray(key.tensionBiasContinuity)
          && key.tensionBiasContinuity.length === 3
          && key.tensionBiasContinuity.every((value) => value === 0)
      ))
  ));
  requireCondition(
    oneHot,
    E203_ERROR_CODES.MODEL_INVARIANT,
    'w201 morph keys are not the expected one-hot TBC-zero table',
  );
  return {
    nifId: 'w201',
    shapeBlockIndex: 39,
    shapeName: shape.name,
    controllerBlockIndex: 40,
    dataBlockIndex: 43,
    flags: controller.flags,
    frequency: controller.frequency,
    phase: controller.phase,
    startTime: controller.startTime,
    endTime: controller.endTime,
    morphCount: data.morphCount,
    vertexCount: data.vertexCount,
    relativeTargets: data.relativeTargets,
    keyCountPerMorph: 6,
    totalKeyCount: data.totalKeyCount,
    interpolation: 3,
    keyTimes: times,
    oneHotWeights: true,
    tbcAllZero: true,
    runtimeEvaluationClosed: false,
  };
}

function buildParticleContract(nifBuffer, nif) {
  const shape = nif.blocks[162];
  const controller = nif.blocks[163];
  const growFade = nif.blocks[164];
  const data = nif.blocks[169];
  requireCondition(
    shape?.type === 'NiRotatingParticles'
      && shape.controllerRef === 163
      && shape.dataRef === 169
      && controller?.type === 'NiParticleSystemController'
      && growFade?.type === 'NiParticleGrowFade'
      && data?.type === 'NiRotatingParticlesData'
      && data.particleSystem?.kind === 'rotating-particles',
    E203_ERROR_CODES.MODEL_INVARIANT,
    'w201 particle chain drifted',
  );
  const controllerPayload = payloadForBlock(nifBuffer, controller);
  const growFadePayload = payloadForBlock(nifBuffer, growFade);
  const tail = controllerPayload.subarray(-9);
  const header = {
    nextControllerRef: controllerPayload.readInt32LE(0),
    flags: controllerPayload.readUInt16LE(4),
    frequency: controllerPayload.readFloatLE(6),
    phase: controllerPayload.readFloatLE(10),
    startTime: controllerPayload.readFloatLE(14),
    endTime: controllerPayload.readFloatLE(18),
    targetRef: controllerPayload.readInt32LE(22),
  };
  const tailFields = {
    growFadeRef: tail.readUInt32LE(0),
    sentinel: tail.readInt32LE(4),
    terminalFlag: tail.readUInt8(8),
  };
  const growFadeFields = {
    nextControllerRef: growFadePayload.readInt32LE(0),
    targetRef: growFadePayload.readInt32LE(4),
    grow: growFadePayload.readFloatLE(8),
    fade: growFadePayload.readFloatLE(12),
  };
  const particleSystem = data.particleSystem;
  requireCondition(
    controllerPayload.length === 200154
      && growFadePayload.length === 16
      && controller.byteLength === 200184
      && growFade.byteLength === 38
      && header.nextControllerRef === -1
      && header.flags === 8
      && header.frequency === 1
      && header.phase === 0
      && header.startTime === 0
      && header.endTime === 16.666667938232422
      && header.targetRef === 162
      && tail.toString('hex') === 'a4000000ffffffff01'
      && tailFields.growFadeRef === 164
      && tailFields.sentinel === -1
      && tailFields.terminalFlag === 1
      && growFadeFields.nextControllerRef === -1
      && growFadeFields.targetRef === 163
      && growFadeFields.grow === 1
      && growFadeFields.fade === 0.3333333432674408
      && data.vertexCount === 5000
      && particleSystem.particleRadius === 500
      && particleSystem.activeParticleCount === 201
      && particleSystem.sizes.length === data.vertexCount
      && particleSystem.rotations.length === data.vertexCount * 4,
    E203_ERROR_CODES.MODEL_INVARIANT,
    'w201 particle payload or parser values drifted',
  );
  return {
    nifId: 'w201',
    shapeBlockIndex: 162,
    shapeName: shape.name,
    controllerBlockIndex: 163,
    growFadeBlockIndex: 164,
    dataBlockIndex: 169,
    controllerBlockBytes: controller.byteLength,
    controllerPayloadBytes: controllerPayload.length,
    controllerHeader: header,
    controllerTailHex: tail.toString('hex'),
    controllerTail: tailFields,
    growFadeBlockBytes: growFade.byteLength,
    growFadePayloadBytes: growFadePayload.length,
    growFade: growFadeFields,
    particleData: {
      vertexCount: data.vertexCount,
      triangleCount: data.triangleCount,
      particleRadius: particleSystem.particleRadius,
      activeParticleCount: particleSystem.activeParticleCount,
      hasParticleSizes: particleSystem.hasParticleSizes,
      sizeCount: particleSystem.sizes.length,
      hasParticleRotations: particleSystem.hasParticleRotations,
      rotationFloatCount: particleSystem.rotations.length,
    },
    lifetimeSeconds: [header.startTime, header.endTime],
    runtimeEmissionLifetimeMotionClosed: false,
  };
}

function analyzeWaterNif(rootDirectory, spec) {
  const nifPath =
    `gayax-web/imports/gayax-water-assets/source/nif/w${spec.id}.nif`;
  const scenePath =
    `gayax-web/imports/gayax-water-assets/scenes/w${spec.id}.json`;
  const nifBuffer = readRelative(rootDirectory, nifPath);
  const sceneBuffer = readRelative(rootDirectory, scenePath);
  requireCondition(
    nifBuffer.length === spec.nif.bytes
      && sha256(nifBuffer) === spec.nif.sha256
      && sceneBuffer.length === spec.scene.bytes
      && sha256(sceneBuffer) === spec.scene.sha256,
    E203_ERROR_CODES.INPUT_PIN_MISMATCH,
    `w${spec.id} NIF/scene identity drifted`,
  );
  const scene = JSON.parse(sceneBuffer.toString('utf8'));
  requireCondition(
    scene.source?.bufferBytes === nifBuffer.length
      && scene.source?.sha256 === sha256(nifBuffer)
      && scene.id === `w${spec.id}`,
    E203_ERROR_CODES.MODEL_INVARIANT,
    `w${spec.id} scene source linkage drifted`,
  );
  const nif = parseNif(nifBuffer, {
    extraBlockTypes: WATER_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: WATER_PARSED_EXTRA_BLOCK_TYPES,
  });
  requireCondition(
    nif.blockCount === scene.summary?.blockCount
      && nif.shapes.length === scene.summary?.shapeCount,
    E203_ERROR_CODES.MODEL_INVARIANT,
    `w${spec.id} native NIF and scene counts disagree`,
  );
  const blocks = nif.blocks;
  const unresolved = blocks.filter((block) => !block.parsed);
  const shapes = nif.shapes.map((shape) => {
    const sceneShape = scene.shapes.find(
      (candidate) => candidate.blockIndex === shape.index,
    );
    requireCondition(
      sceneShape !== undefined,
      E203_ERROR_CODES.MODEL_INVARIANT,
      `w${spec.id} scene is missing shape #${shape.index}`,
    );
    const geometry = blocks[shape.dataRef];
    requireCondition(
      geometry !== undefined,
      E203_ERROR_CODES.MODEL_INVARIANT,
      `w${spec.id} shape #${shape.index} has no geometry`,
    );
    const particle = shape.type === 'NiRotatingParticles';
    return {
      index: shape.index,
      type: shape.type,
      particle,
      sceneShape,
      geometry,
      vertexCount: geometry.vertexCount ?? 0,
      triangleCount: particle ? 0 : geometry.triangleCount ?? 0,
      vertexBounds: shapeVertexBounds(sceneShape, geometry),
    };
  });
  const allShapes = shapes.map((shape) => ({
    blockIndex: shape.index,
    type: shape.type,
    particle: shape.particle,
    vertexBounds: shape.vertexBounds,
  }));
  const bounds = overallBounds(allShapes);
  const ownBounds = { ...spec.bounds, width: 5000, height: 5000 };
  const classification = boundsTuple(allShapes, ownBounds);
  const alphaBlocks = blocks.filter((block) => block.type === 'NiAlphaProperty');
  const zBlocks = blocks.filter((block) => block.type === 'NiZBufferProperty');
  const vertexColorBlocks = blocks.filter(
    (block) => block.type === 'NiVertexColorProperty',
  );
  const texturingBlocks = blocks.filter(
    (block) => block.type === 'NiTexturingProperty',
  );
  const materialBlocks = blocks.filter(
    (block) => block.type === 'NiMaterialProperty',
  );
  const sourceTextureBlocks = blocks.filter(
    (block) => block.type === 'NiSourceTexture',
  );
  const uvControllers = blocks.filter(
    (block) => block.type === 'NiUVController',
  );
  const keyframeControllers = blocks.filter(
    (block) => block.type === 'NiKeyframeController',
  );
  const keyframeData = blocks.filter(
    (block) => block.type === 'NiKeyframeData',
  );
  const alphaShapes = shapes.filter((shape) => shape.sceneShape.alpha);
  const decodeSpecificAlphaStates = alphaShapes.map((shape) => shape.sceneShape.alpha);
  const referencedAlphaBlockIndices = [
    ...new Set(
      decodeSpecificAlphaStates.map((alpha) => alpha.blockIndex),
    ),
  ].sort((left, right) => left - right);
  const alphaStateMatches = (shape) => (
    shape.sceneShape.alpha.blend === true
      && shape.sceneShape.alpha.sourceBlend === 6
      && shape.sceneShape.alpha.destinationBlend === 7
      && shape.sceneShape.alpha.test === false
      && shape.sceneShape.alpha.testFunction === 4
      && shape.sceneShape.alpha.threshold === (shape.particle ? 2 : 0)
      && shape.sceneShape.alpha.noSorter === false
  );
  requireCondition(
    alphaBlocks.length === referencedAlphaBlockIndices.length
      && alphaBlocks.every((block) => block.flags === 4333)
      && alphaBlocks.every(
        (block, index) => block.index === referencedAlphaBlockIndices[index],
      )
      && alphaShapes.every(alphaStateMatches),
    E203_ERROR_CODES.MODEL_INVARIANT,
    `w${spec.id} alpha state drifted`,
  );
  const baseUvSets = countBy(
    scene.shapes
      .map((shape) => (
        shape.texturing?.slots.find((slot) => slot.slot === 'base')
      ))
      .filter(Boolean),
    (slot) => slot.uvSet,
  );
  const detailSlots = scene.shapes
    .map((shape) => (
      shape.texturing?.slots.find((slot) => slot.slot === 'detail')
    ))
    .filter(Boolean);
  const keyframeRows = scene.keyframeData.map((keyframe) => {
    const block = blocks[keyframe.blockIndex];
    requireCondition(
      block?.type === 'NiKeyframeData'
        && keyframe.animated === false
        && keyframe.consumedBytes === keyframe.byteLength
        && keyframe.remainingBytes === 0,
      E203_ERROR_CODES.MODEL_INVARIANT,
      `w${spec.id} keyframe #${keyframe.blockIndex} drifted`,
    );
    const payload = payloadForBlock(nifBuffer, block);
    const nonEmptyKeys = keyframe.rotationKeyCount
      + keyframe.translationKeyCount
      + keyframe.scaleKeyCount;
    const maxUniqueStates = Math.max(
      keyframe.rotationUniqueStateCount,
      keyframe.translationUniqueStateCount,
      keyframe.scaleUniqueStateCount,
    );
    const allZero = payload.every((byte) => byte === 0);
    requireCondition(
      nonEmptyKeys > 0 && maxUniqueStates === 1,
      E203_ERROR_CODES.MODEL_INVARIANT,
      `w${spec.id} keyframe #${keyframe.blockIndex} is not one static state`,
    );
    return {
      blockIndex: keyframe.blockIndex,
      payloadBytes: payload.length,
      classification: allZero ? 'exact-zero' : 'repeated-constant-transform',
      animated: false,
    };
  });
  const sceneTextureIds = [
    ...new Set(
      scene.shapes.flatMap((shape) => (
        shape.texturing?.slots ?? []
      )).map((slot) => slot.textureId).filter(Boolean),
    ),
  ].sort();
  const census = {
    blocks: blocks.length,
    parsedBlocks: blocks.length - unresolved.length,
    unresolvedBlocks: unresolved.length,
    unresolvedTypes: countBy(unresolved, (block) => block.type),
    shapes: shapes.length,
    meshShapes: shapes.filter((shape) => !shape.particle).length,
    particleShapes: shapes.filter((shape) => shape.particle).length,
    vertices: shapes.reduce((sum, shape) => sum + shape.vertexCount, 0),
    meshVertices: shapes
      .filter((shape) => !shape.particle)
      .reduce((sum, shape) => sum + shape.vertexCount, 0),
    particleVertices: shapes
      .filter((shape) => shape.particle)
      .reduce((sum, shape) => sum + shape.vertexCount, 0),
    triangles: shapes.reduce((sum, shape) => sum + shape.triangleCount, 0),
    materials: countBy(materialBlocks, (block) => block.name),
    alphaBlocks: alphaBlocks.length,
    alphaFlags: countBy(alphaBlocks, (block) => block.flags),
    zBufferBlocks: zBlocks.length,
    zBufferFlags: countBy(zBlocks, (block) => block.flags),
    zBufferFunctions: countBy(zBlocks, (block) => block.function),
    vertexColorBlocks: vertexColorBlocks.length,
    vertexColorFlags: countBy(vertexColorBlocks, (block) => block.flags),
    vertexColorModes: countBy(vertexColorBlocks, (block) => block.vertexMode),
    vertexColorLightingModes: countBy(
      vertexColorBlocks,
      (block) => block.lightingMode,
    ),
    texturingBlocks: texturingBlocks.length,
    texturingFlags: countBy(texturingBlocks, (block) => block.flags),
    texturingApplyModes: countBy(texturingBlocks, (block) => block.applyMode),
    baseUvSets,
    detailUvSets: countBy(detailSlots, (slot) => slot.uvSet),
    detailShapeCount: detailSlots.length,
    sourceTextureBlocks: sourceTextureBlocks.length,
    uvControllers: uvControllers.length,
    uvFlags: countBy(uvControllers, (block) => block.uvFlags),
    keyframeControllers: keyframeControllers.length,
    keyframeData: keyframeData.length,
    morphControllers: blocks.filter(
      (block) => block.type === 'NiGeomMorpherController',
    ).length,
    particleControllers: blocks.filter(
      (block) => block.type === 'NiParticleSystemController',
    ).length,
    growFadeBlocks: blocks.filter(
      (block) => block.type === 'NiParticleGrowFade',
    ).length,
  };
  const sceneAlphaExact = alphaShapes.every(alphaStateMatches);
  return {
    spec,
    nifBuffer,
    scene,
    nif,
    shapes,
    census,
    bounds,
    classification,
    keyframeRows,
    keyframeTargetTypes: countBy(
      keyframeControllers,
      (block) => blocks[block.targetRef]?.type ?? 'out-of-range',
    ),
    sceneTextureIds,
    sceneAlphaExact,
    controllerDetails: spec.id === 201 ? {
      morph: buildMorphContract(nif),
      particle: buildParticleContract(nifBuffer, nif),
    } : null,
  };
}

function gridSample(rawGrid, worldX, worldY, spec, flipX = false, flipY = false) {
  let gridX = ((worldX - spec.bounds.minX) / 5000) * 640;
  let gridY = ((worldY - spec.bounds.minY) / 5000) * 640;
  if (flipX) gridX = 640 - gridX;
  if (flipY) gridY = 640 - gridY;
  if (gridX < 0 || gridY < 0 || gridX > 640 || gridY > 640) return 0;
  const x0 = Math.min(639, Math.floor(gridX));
  const y0 = Math.min(639, Math.floor(gridY));
  const tx = gridX - x0;
  const ty = gridY - y0;
  const a = rawGrid[y0 * 641 + x0];
  const b = rawGrid[y0 * 641 + x0 + 1];
  const c = rawGrid[(y0 + 1) * 641 + x0];
  const d = rawGrid[(y0 + 1) * 641 + x0 + 1];
  return a * (1 - tx) * (1 - ty)
    + b * tx * (1 - ty)
    + c * (1 - tx) * ty
    + d * tx * ty;
}

function analyzeHeightAlignment(zone, nifAnalysis) {
  const result = {
    inclusiveBoundsVertices: 0,
    sampledVertices: 0,
    nonzeroWVertices: 0,
    normal: 0,
    flipY: 0,
    flipX: 0,
    both: 0,
  };
  const bounds = zone.spec.bounds;
  for (const shape of nifAnalysis.shapes) {
    if (shape.particle) continue;
    for (let index = 0; index < shape.geometry.positions.length; index += 3) {
      const point = transformPoint(
        shape.sceneShape.worldMatrix,
        shape.geometry.positions[index],
        shape.geometry.positions[index + 1],
        shape.geometry.positions[index + 2],
      );
      const [worldX, worldY, worldZ] = point;
      if (
        worldX < bounds.minX || worldX > bounds.maxX
        || worldY < bounds.minY || worldY > bounds.maxY
      ) {
        continue;
      }
      result.inclusiveBoundsVertices += 1;
      if (
        worldX >= bounds.maxX || worldY >= bounds.maxY
      ) {
        continue;
      }
      result.sampledVertices += 1;
      const base = gridSample(
        zone.w.output,
        worldX,
        worldY,
        zone.spec,
      );
      if (base !== 0) {
        result.nonzeroWVertices += 1;
      }
      const normalHeight = (base - 10000) / 20;
      if (base !== 0 && Math.abs(worldZ - normalHeight) <= 0.5) {
        result.normal += 1;
      }
      const flipYHeight = (
        gridSample(zone.w.output, worldX, worldY, zone.spec, false, true)
        - 10000
      ) / 20;
      if (
        gridSample(zone.w.output, worldX, worldY, zone.spec, false, true) !== 0
        && Math.abs(worldZ - flipYHeight) <= 0.5
      ) {
        result.flipY += 1;
      }
      const flipXHeight = (
        gridSample(zone.w.output, worldX, worldY, zone.spec, true, false)
        - 10000
      ) / 20;
      if (
        gridSample(zone.w.output, worldX, worldY, zone.spec, true, false) !== 0
        && Math.abs(worldZ - flipXHeight) <= 0.5
      ) {
        result.flipX += 1;
      }
      const bothRaw = gridSample(
        zone.w.output,
        worldX,
        worldY,
        zone.spec,
        true,
        true,
      );
      const bothHeight = (bothRaw - 10000) / 20;
      if (
        bothRaw !== 0 && Math.abs(worldZ - bothHeight) <= 0.5
      ) {
        result.both += 1;
      }
    }
  }
  return result;
}

function analyzeWaterArchives(pinned) {
  const decodeTargetSet = (pinId, expectedNames) => {
    const entry = pinned.byId[pinId];
    const index = readGrsIndex(entry.buffer);
    requireCondition(
      Array.isArray(index.entries) && index.entries.length > 0,
      E203_ERROR_CODES.MODEL_INVARIANT,
      'unexpected GRS index shape',
    );
    const keyStream = createKeyStream();
    const names = index.entries.map((item) => item.name.toLowerCase());
    requireCondition(
      expectedNames.every((name) => names.includes(name.toLowerCase())),
      E203_ERROR_CODES.MODEL_INVARIANT,
      `${pinId} is missing an expected target entry`,
    );
    return { entry, index, keyStream };
  };
  const nifArchive = decodeTargetSet(
    'water-grs',
    ZONE_IDS.map((id) => `/w${id}.nif`),
  );
  const pngArchive = decodeTargetSet(
    'water-png-grs',
    WATER_TEXTURE_PINS.map(
      (pin) => `/${path.basename(pin.path)}`,
    ),
  );
  const ddsArchive = decodeTargetSet(
    'water-dds-grs',
    WATER_TEXTURE_PINS.map(
      (pin) => `/${path.basename(pin.path).replace(/\.png$/u, '.dds')}`,
    ),
  );
  requireCondition(
    nifArchive.index.entries.length === 27
      && pngArchive.index.entries.length === 38
      && ddsArchive.index.entries.length === 38,
    E203_ERROR_CODES.MODEL_INVARIANT,
    'original water GRS package entry counts drifted',
  );
  const decodedNifMatches = ZONE_IDS.map((id) => {
    const name = `/w${id}.nif`;
    const entryIndex = nifArchive.index.entries.findIndex(
      (entry) => entry.name.toLowerCase() === name,
    );
    const item = nifArchive.index.entries[entryIndex];
    const decoded = decodeGrsResource(
      nifArchive.entry.buffer,
      nifArchive.index,
      item,
      nifArchive.keyStream,
    );
    const imported = pinned.byId[`w${id}-nif`].buffer;
    requireCondition(
      decoded.equals(imported),
      E203_ERROR_CODES.MODEL_INVARIANT,
      `decoded ${name} differs from imported NIF`,
    );
    return {
      name,
      bytes: decoded.length,
      sha256: sha256(decoded),
      importedMatched: true,
    };
  });
  return {
    packages: {
      nif: {
        path: CORE_INPUT_PINS.find((pin) => pin.id === 'water-grs').path,
        entries: nifArchive.index.entries.length,
      },
      png: {
        path: CORE_INPUT_PINS.find((pin) => pin.id === 'water-png-grs').path,
        entries: pngArchive.index.entries.length,
      },
      dds: {
        path: CORE_INPUT_PINS.find((pin) => pin.id === 'water-dds-grs').path,
        entries: ddsArchive.index.entries.length,
      },
    },
    decodedChildNifs: decodedNifMatches,
    textureFiles: WATER_TEXTURE_PINS.map((pin) => path.basename(pin.path)),
  };
}

function analyzeWaterMetadata(rootDirectory, pinned) {
  const metadata = JSON.parse(pinned.byId['water-assets-json'].buffer.toString(
    'utf8',
  ));
  const manifest = JSON.parse(
    pinned.byId['water-assets-manifest'].buffer.toString('utf8'),
  );
  requireCondition(
    metadata.schema === 2
      && metadata.status === 'ready'
      && metadata.nifs?.length === 27
      && metadata.scenes?.length === 27
      && metadata.textures?.length === 38
      && manifest.counts?.nifs === 27
      && manifest.counts?.scenes === 27
      && manifest.counts?.sourcePngs === 38
      && manifest.counts?.sourceDds === 38,
    E203_ERROR_CODES.MODEL_INVARIANT,
    'water metadata or manifest shape drifted',
  );
  const childNifs = metadata.nifs.filter((entry) => (
    ZONE_IDS.includes(Number(String(entry.id).replace(/^w/u, '')))
  ));
  requireCondition(
    childNifs.length === 5,
    E203_ERROR_CODES.MODEL_INVARIANT,
    'water metadata child NIF set drifted',
  );
  return {
    schema: metadata.schema,
    status: metadata.status,
    counts: manifest.counts,
    childNifIds: childNifs.map((entry) => entry.id).sort(),
    childNifPlacement: childNifs.map((entry) => ({
      id: entry.id,
      sourceCoordinates: entry.placement?.sourceCoordinates,
      modernZoneCandidates:
        entry.placement?.modernZoneCandidates?.map(
          (candidate) => candidate.modernZoneId,
        ) ?? [],
      modernZoneId: entry.placement?.modernZoneId ?? null,
      placementStatus: entry.placement?.placementStatus,
      runtimePlacementStatus: entry.placement?.runtimePlacementStatus,
      runtimeReadiness: entry.placement?.runtimeReadiness,
      serverEntityJoin:
        entry.placement?.evidence?.serverEntityJoin?.status ?? null,
    })),
  };
}

function summarizeFixedFunctionProfiles(nifAnalyses) {
  const alphaBlockRows = [];
  const alphaSurfaceRows = [];
  const uvRows = [];
  const materialRows = [];
  const sourceTextureRows = [];
  for (const analysis of nifAnalyses) {
    const zoneId = analysis.spec.id;
    const nifId = `w${zoneId}`;
    const blocks = analysis.nif.blocks;
    for (const block of blocks) {
      if (block.type === 'NiAlphaProperty') {
        alphaBlockRows.push({
          zoneId,
          nifId,
          blockIndex: block.index,
          flags: block.flags,
          threshold: block.threshold,
          decoded: block.decoded,
        });
      } else if (block.type === 'NiMaterialProperty') {
        materialRows.push({
          zoneId,
          blockIndex: block.index,
          name: block.name,
          flags: block.flags,
          ambient: block.ambient,
          diffuse: block.diffuse,
          specular: block.specular,
          emissive: block.emissive,
          glossiness: block.glossiness,
          alpha: block.alpha,
        });
      } else if (block.type === 'NiSourceTexture') {
        sourceTextureRows.push({
          zoneId,
          blockIndex: block.index,
          fileName: block.sourceFileName,
          formatPrefs: block.formatPrefs,
          useExternal: block.useExternal,
          useInternal: block.useInternal,
          isStatic: block.isStatic,
        });
      } else if (block.type === 'NiUVController') {
        const data = blocks[block.dataRef];
        const target = blocks[block.targetRef];
        requireCondition(
          data?.type === 'NiUVData' && Array.isArray(data.keyGroups),
          E203_ERROR_CODES.MODEL_INVARIANT,
          `${nifId} UV controller #${block.index} has no NiUVData`,
        );
        uvRows.push({
          zoneId,
          nifId,
          profile: {
            flags: block.flags,
            frequency: block.frequency,
            phase: block.phase,
            startTime: block.startTime,
            endTime: block.endTime,
            uvFlags: block.uvFlags,
            keyGroupCount: data.keyGroupCount,
            nonEmptyKeyGroupCount: data.nonEmptyKeyGroupCount,
            totalKeyCount: data.totalKeyCount,
            keyGroups: data.keyGroups
              .filter((group) => group.numKeys > 0)
              .map((group) => ({
                index: group.index,
                numKeys: group.numKeys,
                interpolation: group.interpolation,
                interpolationKind: group.interpolationKind,
                values: group.values,
              })),
          },
          target: {
            nifId,
            controllerBlockIndex: block.index,
            targetBlockIndex: block.targetRef,
            targetType: target?.type ?? 'unresolved',
            dataBlockIndex: block.dataRef,
          },
        });
      }
    }
    for (const shape of analysis.scene.shapes) {
      if (!shape.alpha) continue;
      const shapeBlock = blocks[shape.blockIndex];
      const particle = shapeBlock?.type === 'NiRotatingParticles';
      alphaSurfaceRows.push({
        zoneId,
        nifId,
        shapeBlockIndex: shape.blockIndex,
        shapeType: shapeBlock?.type ?? 'unresolved',
        particle,
        alphaBlockIndex: shape.alpha.blockIndex,
        flags: shape.alpha.flags,
        threshold: shape.alpha.threshold,
      });
    }
  }

  const alphaDecodedKeys = new Set();
  for (const row of alphaBlockRows) {
    alphaDecodedKeys.add(stableJson(row.decoded));
  }
  const alphaDecoded = alphaDecodedKeys.size === 1
    ? alphaBlockRows[0].decoded
    : null;
  const alphaFlagValues = [...new Set(alphaBlockRows.map((row) => row.flags))];
  const alphaThresholds = countBy(alphaBlockRows, (row) => row.threshold);
  const alphaProfiles = [];
  const alphaProfileMap = new Map();
  for (const row of alphaBlockRows) {
    const profile = {
      flags: row.flags,
      threshold: row.threshold,
      decoded: row.decoded,
    };
    const key = stableJson(profile);
    if (!alphaProfileMap.has(key)) {
      alphaProfileMap.set(key, {
        count: 0,
        profile,
        blockRefs: [],
        zoneIds: new Set(),
      });
    }
    const entry = alphaProfileMap.get(key);
    entry.count += 1;
    entry.blockRefs.push(`${row.nifId}#${row.blockIndex}`);
    entry.zoneIds.add(row.zoneId);
  }
  alphaProfiles.push(...[...alphaProfileMap.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, entry]) => ({
      count: entry.count,
      flags: entry.profile.flags,
      threshold: entry.profile.threshold,
      thresholdNormalized: entry.profile.threshold / 255,
      decoded: entry.profile.decoded,
      blockRefs: entry.blockRefs.sort(),
      zoneIds: [...entry.zoneIds].sort((left, right) => left - right),
    })));
  const meshSurfaceRows = alphaSurfaceRows.filter((row) => !row.particle);
  const particleSurfaceRows = alphaSurfaceRows.filter((row) => row.particle);
  const alpha = {
    blocks: alphaBlockRows.length,
    rawFlags: countBy(alphaBlockRows, (row) => row.flags),
    rawFlagsHex: alphaFlagValues.length === 1
      ? `0x${alphaFlagValues[0].toString(16).padStart(4, '0')}`
      : null,
    thresholds: alphaThresholds,
    thresholdsHex: Object.fromEntries(
      Object.entries(alphaThresholds).map(([threshold, count]) => [
        `0x${Number(threshold).toString(16).padStart(4, '0')}`,
        count,
      ]),
    ),
    thresholdNormalized: Object.fromEntries(
      Object.entries(alphaThresholds).map(([threshold, count]) => [
        String(Number(threshold) / 255),
        count,
      ]),
    ),
    decoded: alphaDecoded,
    decodedVariantCount: alphaDecodedKeys.size,
    surfaceThresholds: {
      mesh: countBy(meshSurfaceRows, (row) => row.threshold),
      particle: countBy(particleSurfaceRows, (row) => row.threshold),
    },
    surfaceThresholdsNormalized: {
      mesh: Object.fromEntries(
        Object.entries(countBy(meshSurfaceRows, (row) => row.threshold))
          .map(([threshold, count]) => [String(Number(threshold) / 255), count]),
      ),
      particle: Object.fromEntries(
        Object.entries(countBy(particleSurfaceRows, (row) => row.threshold))
          .map(([threshold, count]) => [String(Number(threshold) / 255), count]),
      ),
    },
    surfaceBlocks: {
      mesh: meshSurfaceRows.length,
      particle: particleSurfaceRows.length,
    },
    profiles: alphaProfiles,
  };

  const uvProfileMap = new Map();
  for (const row of uvRows) {
    const key = stableJson(row.profile);
    if (!uvProfileMap.has(key)) {
      uvProfileMap.set(key, {
        profile: row.profile,
        count: 0,
        zoneIds: new Set(),
        nifIds: new Set(),
        targets: [],
        targetCounts: {},
      });
    }
    const entry = uvProfileMap.get(key);
    entry.count += 1;
    entry.zoneIds.add(row.zoneId);
    entry.nifIds.add(row.nifId);
    entry.targetCounts[row.target.targetType] = (
      entry.targetCounts[row.target.targetType] ?? 0
    ) + 1;
    if (entry.targets.length < 2) entry.targets.push(row.target);
  }
  const uvProfiles = [...uvProfileMap.entries()]
    .sort(([leftKey, left], [rightKey, right]) => (
      right.count - left.count || leftKey.localeCompare(rightKey)
    ))
    .map(([, entry]) => ({
      count: entry.count,
      ...entry.profile,
      targetTypes: entry.targetCounts,
      examples: entry.targets,
      zoneIds: [...entry.zoneIds].sort((left, right) => left - right),
      nifIds: [...entry.nifIds].sort(),
    }));
  const uv = {
    count: uvRows.length,
    uvFlags: countBy(uvRows, (row) => row.profile.uvFlags),
    controllerFlags: countBy(uvRows, (row) => row.profile.flags),
    endTimes: countBy(uvRows, (row) => row.profile.endTime),
    frequencies: countBy(uvRows, (row) => row.profile.frequency),
    phases: countBy(uvRows, (row) => row.profile.phase),
    startTimes: countBy(uvRows, (row) => row.profile.startTime),
    profiles: uvProfiles,
    runtimeEvaluationClosed: false,
  };

  const materialProfileMap = new Map();
  for (const row of materialRows) {
    const profile = {
      flags: row.flags,
      ambient: row.ambient,
      diffuse: row.diffuse,
      specular: row.specular,
      emissive: row.emissive,
      glossiness: row.glossiness,
      alpha: row.alpha,
    };
    const key = stableJson(profile);
    if (!materialProfileMap.has(key)) {
      materialProfileMap.set(key, {
        profile,
        names: new Set(),
        zoneIds: new Set(),
        blockRefs: [],
      });
    }
    const entry = materialProfileMap.get(key);
    entry.names.add(row.name);
    entry.zoneIds.add(row.zoneId);
    entry.blockRefs.push(`${nifIdForZone(row.zoneId)}#${row.blockIndex}`);
  }
  const materialProfiles = [...materialProfileMap.values()]
    .map((entry) => ({
      count: entry.blockRefs.length,
      names: [...entry.names].sort(),
      ...entry.profile,
      blockRefs: entry.blockRefs.sort(),
      zoneIds: [...entry.zoneIds].sort((left, right) => left - right),
    }))
    .sort((left, right) => (
      right.count - left.count
        || left.names.join(',').localeCompare(right.names.join(','))
    ));
  const materials = {
    blockCount: materialRows.length,
    uniqueNameCount: new Set(materialRows.map((row) => row.name)).size,
    names: countBy(materialRows, (row) => row.name),
    profiles: materialProfiles,
  };

  const sourceTextureProfileMap = new Map();
  for (const row of sourceTextureRows) {
    const profile = {
      formatPrefs: row.formatPrefs,
      useExternal: row.useExternal,
      useInternal: row.useInternal,
      isStatic: row.isStatic,
    };
    const key = stableJson(profile);
    if (!sourceTextureProfileMap.has(key)) {
      sourceTextureProfileMap.set(key, {
        profile,
        files: new Set(),
        zoneIds: new Set(),
        blockRefs: [],
      });
    }
    const entry = sourceTextureProfileMap.get(key);
    entry.files.add(row.fileName);
    entry.zoneIds.add(row.zoneId);
    entry.blockRefs.push(`${nifIdForZone(row.zoneId)}#${row.blockIndex}`);
  }
  const sourceTextureProfiles = [...sourceTextureProfileMap.values()]
    .map((entry) => ({
      count: entry.blockRefs.length,
      ...entry.profile,
      files: [...entry.files].sort(),
      blockRefs: entry.blockRefs.sort(),
      zoneIds: [...entry.zoneIds].sort((left, right) => left - right),
    }))
    .sort((left, right) => right.count - left.count);
  const formatPrefsValues = [...new Set(
    sourceTextureRows.map((row) => stableJson(row.formatPrefs)),
  )];
  const sourceTextures = {
    blockCount: sourceTextureRows.length,
    uniqueFileCount: new Set(
      sourceTextureRows.map((row) => row.fileName),
    ).size,
    files: [...new Set(
      sourceTextureRows.map((row) => row.fileName),
    )].sort(),
    formatPreferences: formatPrefsValues.length === 1
      ? JSON.parse(formatPrefsValues[0])
      : null,
    allStatic: sourceTextureRows.every((row) => row.isStatic === true),
    allExternal: sourceTextureRows.every((row) => row.useExternal === true),
    noInternal: sourceTextureRows.every((row) => row.useInternal === null),
    profiles: sourceTextureProfiles,
  };

  return { alpha, uv, materials, sourceTextures };
}

function nifIdForZone(zoneId) {
  return `w${zoneId}`;
}

function buildAssertions({
  pins,
  clientAnalysis,
  zoneAnalyses,
  waterArchives,
  waterMetadata,
  nifAnalyses,
  fixedFunctionProfiles,
  alignmentByZone,
}) {
  const records = [];
  const check = (id, condition, detail) => {
    if (!condition) {
      throw new E203Error(
        E203_ERROR_CODES.MODEL_INVARIANT,
        `${id}: ${stableJson(detail)}`,
      );
    }
    records.push({ id, passed: true });
  };
  const zoneMetrics = Object.fromEntries(zoneAnalyses.map((zone) => [
    zone.spec.id,
    {
      payloadNonzero: zone.w.payloadNonzero,
      wUnique: zone.wSummary.uniqueValueCount,
      wNonzero: zone.wSummary.nonzeroCells,
      wMin: zone.wSummary.minimumNonzero,
      wMax: zone.wSummary.maximumNonzero,
      wCorrelationNonzero:
        zone.correlation === null ? null : round(zone.correlation, 6),
      tinfoWaterCells: zone.tinfoWater.waterCells,
      tinfoWaterAnyW: zone.tinfoWater.cornersAnyWNonzeroCells,
      tinfoWaterAllW: zone.tinfoWater.cornersAllWNonzeroCells,
      serverHeightEqualsClientH: zone.serverHeightRelation.equalsClientH,
      serverHeightEqualsMaxHW: zone.serverHeightRelation.equalsMaxHW,
      alignment: alignmentByZone[zone.spec.id],
    },
  ]));
  check(
    ASSERTION_IDS[0],
    pins.length === CORE_INPUT_PINS.length
      && pins.every((pin) => pin.matched),
    { pinCount: pins.length },
  );
  check(
    ASSERTION_IDS[1],
    clientAnalysis.imageBase === 0x400000
      && clientAnalysis.spans.length === 6
      && clientAnalysis.spans.every((span) => span.matched)
      && clientAnalysis.anchors.length === 4
      && clientAnalysis.anchors.every((anchor) => anchor.matched)
      && clientAnalysis.strings.every((anchor) => anchor.rawOffset >= 0),
    {
      spans: clientAnalysis.spans.map((span) => span.name),
      anchors: clientAnalysis.anchors.map((anchor) => anchor.id),
    },
  );
  check(
    ASSERTION_IDS[2],
    stableJson(clientAnalysis.loaderContract.supportFunctions)
      === stableJson({
        fHeight: {
          name: 'FUN_00581480',
          checksValidityByte: true,
          quadOffsets: [0x53ac, 0x53ae, 0x542e, 0x5430],
          weightedThenSubtract: 10000,
          sentinel: -10000,
        },
        wHeight: {
          name: 'FUN_00581680',
          checksValidityByte: false,
          quadOffsets: [0x32aa, 0x32ac, 0x332c, 0x332e],
          weightedThenSubtract: 10000,
          sentinel: -10000,
        },
        branch: {
          name: 'FUN_004a41f0',
          first: 'FUN_00581850',
          tryFunction: 'FUN_00581480',
          fallbackFunction: 'FUN_00581680',
          fallbackTrigger: 'f-result-equals-minus-10000',
          returnCodeFValid: 4,
          returnCodeWFallback: 1,
          unitConversion: 'serverWorldHeight=(clientHeight)/20',
        },
      }),
    clientAnalysis.loaderContract.supportFunctions,
  );
  check(
    ASSERTION_IDS[3],
    zoneAnalyses.every((zone) => (
      zone.h.decodedChunks === 100
        && zone.t.decodedChunks === 100
        && zone.w.decodedChunks === 100
        && zone.inventory.kinds.h.inWindow === 100
        && zone.inventory.kinds.t.inWindow === 100
        && zone.inventory.kinds.w.inWindow === 100
        && zone.inventory.kinds.h.missingCanonical === 0
        && zone.inventory.kinds.t.missingCanonical === 0
        && zone.inventory.kinds.w.missingCanonical === 0
        && zone.h.duplicateWrites === 11619
        && zone.t.duplicateWrites === 0
        && zone.w.duplicateWrites === 11619
        && zone.h.seamConflicts === 0
        && zone.t.seamConflicts === 0
        && zone.w.seamConflicts === 0
    )),
    zoneAnalyses.map((zone) => ({
      zone: zone.spec.id,
      h: zone.h.decodedChunks,
      t: zone.t.decodedChunks,
      w: zone.w.decodedChunks,
      inventory: zone.inventory,
      conflicts: [
        zone.h.seamConflicts,
        zone.t.seamConflicts,
        zone.w.seamConflicts,
      ],
    })),
  );
  check(
    ASSERTION_IDS[4],
    stableJson(zoneMetrics) === stableJson({
      200: EXPECTED_ZONE_METRICS[200],
      201: EXPECTED_ZONE_METRICS[201],
      202: EXPECTED_ZONE_METRICS[202],
      203: EXPECTED_ZONE_METRICS[203],
      204: EXPECTED_ZONE_METRICS[204],
    }),
    zoneMetrics,
  );
  check(
    ASSERTION_IDS[5],
    zoneAnalyses.every((zone) => (
      zone.tinfoWater.classificationRule === '(tinfoByte & 7) === 5'
        && zone.tinfoWater.forbiddenBitMask === 128
        && zone.tinfoWater.cornersAnyWNonzeroCells
          >= zone.tinfoWater.cornersAllWNonzeroCells
    ))
      && zoneAnalyses[0].wSummary.nonzeroCells > 0
      && zoneAnalyses[0].tinfoWater.waterCells === 0,
    zoneAnalyses.map((zone) => ({
      zone: zone.spec.id,
      wNonzero: zone.wSummary.nonzeroCells,
      tinfoWater: zone.tinfoWater,
    })),
  );
  check(
    ASSERTION_IDS[6],
    zoneAnalyses.every((zone) => (
      zone.serverHeightRelation.comparedCells === 410881
        && zone.serverHeightRelation.equalsClientH === 410881
        && zone.serverHeightRelation.canonicalServerHeightContainsW === false
    )),
    zoneAnalyses.map((zone) => ({
      zone: zone.spec.id,
      ...zone.serverHeightRelation,
    })),
  );
  check(
    ASSERTION_IDS[7],
    zoneAnalyses.every((zone) => countEntries(zone.grs.index).f === 0)
      && clientAnalysis.loaderContract.supportFunctions.branch
        .fallbackTrigger === 'f-result-equals-minus-10000',
    zoneAnalyses.map((zone) => ({
      zone: zone.spec.id,
      fEntries: countEntries(zone.grs.index).f,
    })),
  );
  check(
    ASSERTION_IDS[8],
    waterArchives.packages.nif.entries === 27
      && waterArchives.packages.png.entries === 38
      && waterArchives.packages.dds.entries === 38
      && waterArchives.decodedChildNifs.length === 5
      && waterArchives.decodedChildNifs.every((row) => row.importedMatched)
      && waterMetadata.childNifIds.length === 5
      && waterMetadata.childNifPlacement.every((row) => (
        row.sourceCoordinates === 'nif-world-space-preplaced'
          && row.modernZoneCandidates.includes(299)
          && row.modernZoneId === null
          && row.runtimeReadiness === 'manifest-ready-renderer-not-wired'
          && row.serverEntityJoin === 'no-water-entity-in-archived-server-data'
      )),
    {
      packages: waterArchives.packages,
      placement: waterMetadata.childNifPlacement,
    },
  );
  check(
    ASSERTION_IDS[9],
    stableJson(Object.fromEntries(nifAnalyses.map((analysis) => [
      analysis.spec.id,
      analysis.census,
    ]))) === stableJson(EXPECTED_FIXED_FUNCTION_CENSUS),
    Object.fromEntries(nifAnalyses.map((analysis) => [
      analysis.spec.id,
      analysis.census,
    ])),
  );
  const aggregateFixed = {
    blocks: nifAnalyses.reduce((sum, row) => sum + row.census.blocks, 0),
    parsedBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.parsedBlocks,
      0,
    ),
    unresolvedBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.unresolvedBlocks,
      0,
    ),
    shapes: nifAnalyses.reduce((sum, row) => sum + row.census.shapes, 0),
    meshShapes: nifAnalyses.reduce(
      (sum, row) => sum + row.census.meshShapes,
      0,
    ),
    particleShapes: nifAnalyses.reduce(
      (sum, row) => sum + row.census.particleShapes,
      0,
    ),
    vertices: nifAnalyses.reduce(
      (sum, row) => sum + row.census.vertices,
      0,
    ),
    triangles: nifAnalyses.reduce(
      (sum, row) => sum + row.census.triangles,
      0,
    ),
    alphaBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.alphaBlocks,
      0,
    ),
    zBufferBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.zBufferBlocks,
      0,
    ),
    vertexColorBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.vertexColorBlocks,
      0,
    ),
    texturingBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.texturingBlocks,
      0,
    ),
    uvControllers: nifAnalyses.reduce(
      (sum, row) => sum + row.census.uvControllers,
      0,
    ),
    keyframeControllers: nifAnalyses.reduce(
      (sum, row) => sum + row.census.keyframeControllers,
      0,
    ),
    keyframeData: nifAnalyses.reduce(
      (sum, row) => sum + row.census.keyframeData,
      0,
    ),
    morphControllers: nifAnalyses.reduce(
      (sum, row) => sum + row.census.morphControllers,
      0,
    ),
    particleControllers: nifAnalyses.reduce(
      (sum, row) => sum + row.census.particleControllers,
      0,
    ),
    growFadeBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.growFadeBlocks,
      0,
    ),
    materialBlocks: nifAnalyses.reduce(
      (sum, row) => sum + Object.values(row.census.materials).reduce(
        (materialSum, count) => materialSum + count,
        0,
      ),
      0,
    ),
    sourceTextureBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.sourceTextureBlocks,
      0,
    ),
  };
  const aggregateExpected = {
    blocks: 742,
    parsedBlocks: 718,
    unresolvedBlocks: 24,
    shapes: 81,
    meshShapes: 80,
    particleShapes: 1,
    vertices: 26307,
    triangles: 36871,
    alphaBlocks: 6,
    zBufferBlocks: 5,
    vertexColorBlocks: 6,
    texturingBlocks: 7,
    uvControllers: 159,
    keyframeControllers: 22,
    keyframeData: 22,
    morphControllers: 1,
    particleControllers: 1,
    growFadeBlocks: 1,
    materialBlocks: 7,
    sourceTextureBlocks: 12,
  };
  const alphaProfilesByThreshold = Object.fromEntries(
    fixedFunctionProfiles.alpha.profiles.map((row) => [
      row.threshold,
      row.count,
    ]),
  );
  const uvProfilesByCount = Object.fromEntries(
    fixedFunctionProfiles.uv.profiles.map((row) => [
      `${row.flags}:${row.endTime}:${row.uvFlags}`,
      row.count,
    ]),
  );
  const exceptionalUvProfile = fixedFunctionProfiles.uv.profiles.find(
    (row) => row.flags === 8 && row.endTime === 1.6666667461395264,
  );
  const materialProfilesByName = Object.fromEntries(
    fixedFunctionProfiles.materials.profiles.map((row) => [
      row.names.join(','),
      row,
    ]),
  );
  check(
    ASSERTION_IDS[10],
    stableJson(aggregateFixed) === stableJson(aggregateExpected)
      && nifAnalyses.every((row) => row.sceneAlphaExact)
      && fixedFunctionProfiles.alpha.blocks === 6
      && fixedFunctionProfiles.alpha.decodedVariantCount === 1
      && stableJson(fixedFunctionProfiles.alpha.rawFlags)
        === stableJson({ 4333: 6 })
      && fixedFunctionProfiles.alpha.rawFlagsHex === '0x10ed'
      && stableJson(fixedFunctionProfiles.alpha.thresholds)
        === stableJson({ 0: 5, 2: 1 })
      && stableJson(alphaProfilesByThreshold)
        === stableJson({ 0: 5, 2: 1 })
      && stableJson(fixedFunctionProfiles.alpha.surfaceThresholds)
        === stableJson({ mesh: { 0: 80 }, particle: { 2: 1 } })
      && fixedFunctionProfiles.uv.count === 159
      && stableJson(fixedFunctionProfiles.uv.uvFlags)
        === stableJson({ 0: 80, 1: 79 })
      && stableJson(fixedFunctionProfiles.uv.controllerFlags)
        === stableJson({ 8: 1, 12: 158 })
      && stableJson(fixedFunctionProfiles.uv.endTimes)
        === stableJson({
          1.6666667461395264: 1,
          33.333335876464844: 158,
        })
      && stableJson(uvProfilesByCount)
        === stableJson({
          '8:1.6666667461395264:0': 1,
          '12:33.333335876464844:0': 79,
          '12:33.333335876464844:1': 79,
        })
      && exceptionalUvProfile?.keyGroupCount === 4
      && exceptionalUvProfile?.nonEmptyKeyGroupCount === 1
      && exceptionalUvProfile?.totalKeyCount === 2
      && stableJson(exceptionalUvProfile?.keyGroups)
        === stableJson([
          {
            index: 1,
            numKeys: 2,
            interpolation: 1,
            interpolationKind: 'linear',
            values: [
              [0, 0],
              [1.6666667461395264, 2],
            ],
          },
        ])
      && stableJson(exceptionalUvProfile?.examples)
        === stableJson([
          {
            nifId: 'w201',
            controllerBlockIndex: 41,
            targetBlockIndex: 39,
            targetType: 'NiTriShape',
            dataBlockIndex: 42,
          },
        ])
      && fixedFunctionProfiles.materials.blockCount === 7
      && fixedFunctionProfiles.materials.uniqueNameCount === 3
      && stableJson(fixedFunctionProfiles.materials.names)
        === stableJson({
          avartron_water: 5,
          big_waterfall: 1,
          water_fall_particle: 1,
        })
      && round(materialProfilesByName.avartron_water?.alpha ?? -1, 6) === 0.4
      && round(materialProfilesByName.big_waterfall?.alpha ?? -1, 6) === 0.9
      && round(
        materialProfilesByName.water_fall_particle?.alpha ?? -1,
        6,
      ) === 0.3
      && fixedFunctionProfiles.sourceTextures.blockCount === 12
      && fixedFunctionProfiles.sourceTextures.uniqueFileCount === 7
      && fixedFunctionProfiles.sourceTextures.allStatic === true
      && fixedFunctionProfiles.sourceTextures.allExternal === true
      && fixedFunctionProfiles.sourceTextures.noInternal === true
      && stableJson(fixedFunctionProfiles.sourceTextures.formatPreferences)
        === stableJson({
          pixelLayout: 5,
          useMipmaps: 2,
          alphaFormat: 3,
        }),
    {
      aggregateFixed,
      alphaExact: nifAnalyses.map((row) => row.sceneAlphaExact),
      alpha: fixedFunctionProfiles.alpha,
      uv: fixedFunctionProfiles.uv,
      materials: fixedFunctionProfiles.materials,
      sourceTextures: fixedFunctionProfiles.sourceTextures,
    },
  );
  const w201 = nifAnalyses.find((row) => row.spec.id === 201);
  const keyframeRows = nifAnalyses.flatMap((row) => row.keyframeRows);
  check(
    ASSERTION_IDS[11],
    w201.controllerDetails?.morph?.oneHotWeights === true
      && w201.controllerDetails?.morph?.runtimeEvaluationClosed === false
      && w201.controllerDetails?.particle?.particleData.activeParticleCount === 201
      && w201.controllerDetails?.particle?.runtimeEmissionLifetimeMotionClosed
        === false
      && keyframeRows.length === 22
      && keyframeRows.every((row) => row.animated === false)
      && keyframeRows.filter(
        (row) => row.classification === 'repeated-constant-transform',
      ).length === 22,
    {
      morph: w201.controllerDetails?.morph,
      particle: w201.controllerDetails?.particle,
      keyframeRows,
    },
  );
  const boundaryRows = nifAnalyses.map((analysis) => {
    const localMin = [
      analysis.bounds.min[0] - PARENT_BOUNDS.minX,
      analysis.bounds.min[1] - PARENT_BOUNDS.minY,
      analysis.bounds.min[2],
    ];
    const localMax = [
      analysis.bounds.max[0] - PARENT_BOUNDS.minX,
      analysis.bounds.max[1] - PARENT_BOUNDS.minY,
      analysis.bounds.max[2],
    ];
    return {
      zoneId: analysis.spec.id,
      serverWorldBounds: analysis.bounds,
      parentLocalBounds: { min: localMin, max: localMax },
      containment: {
        own: containmentTuple(analysis.classification.own),
        parent: containmentTuple(analysis.classification.parent),
      },
    };
  });
  check(
    ASSERTION_IDS[12],
    boundaryRows.every((row) => {
      const expected = ZONE_SPECS.find((spec) => spec.id === row.zoneId);
      return arrayEquals(row.serverWorldBounds.min, expected.waterBounds.min)
        && arrayEquals(row.serverWorldBounds.max, expected.waterBounds.max)
        && stableJson(row.containment.own)
          === stableJson(expected.containment.own)
        && stableJson(row.containment.parent)
          === stableJson(expected.containment.parent)
        && row.parentLocalBounds.min[0]
          === row.serverWorldBounds.min[0] + 4000
        && row.parentLocalBounds.min[1]
          === row.serverWorldBounds.min[1] - 1000
        && row.parentLocalBounds.min[2]
          === row.serverWorldBounds.min[2];
    }),
    boundaryRows,
  );
  const alignmentTotals = Object.fromEntries(
    [
      'inclusiveBoundsVertices',
      'sampledVertices',
      'nonzeroWVertices',
      'normal',
      'flipY',
      'flipX',
      'both',
    ].map((key) => [
      key,
      Object.values(alignmentByZone).reduce(
        (sum, row) => sum + row[key],
        0,
      ),
    ]),
  );
  check(
    ASSERTION_IDS[13],
    alignmentTotals.inclusiveBoundsVertices === 12687
      && alignmentTotals.sampledVertices === 12593
      && alignmentTotals.normal === 9686
      && Object.values(alignmentByZone).every((row) => (
        row.normal > row.flipY
          && row.normal > row.flipX
          && row.normal > row.both
      ))
      && stableJson([
        ((12040 - 10000) / 20),
        ((9288 - 10000) / 20),
        ((9771 - 10000) / 20),
        ((9822 - 10000) / 20),
        ((9953 - 10000) / 20),
        ((13039 - 10000) / 20),
      ]) === stableJson([
        102,
        -35.6,
        -11.45,
        -8.9,
        -2.35,
        151.95,
      ]),
    { alignmentByZone, alignmentTotals },
  );
  check(
    ASSERTION_IDS[14],
    READONLY_BOUNDARY.verifierStaticOnly === true
      && READONLY_BOUNDARY.runtimeClaim === false
      && READONLY_BOUNDARY.originalParityClaimed === false
      && READONLY_BOUNDARY.verifierNetworkUsed === false
      && READONLY_BOUNDARY.verifierSshUsed === false
      && READONLY_BOUNDARY.verifierServiceStartStop === false
      && READONLY_BOUNDARY.verifierDatabaseUsed === false
      && READONLY_BOUNDARY.verifierGuiUsed === false
      && READONLY_BOUNDARY.verifierBrowserUsed === false
      && READONLY_BOUNDARY.verifierClientExecuted === false
      && READONLY_BOUNDARY.verifierServerExecuted === false
      && READONLY_BOUNDARY.verifierBinaryExecuted === false
      && READONLY_BOUNDARY.productCodeModifiedByVerifier === false
      && READONLY_BOUNDARY.existingEvidenceModifiedByVerifier === false
      && READONLY_BOUNDARY.sharedLedgerModifiedByVerifier === false
      && READONLY_BOUNDARY.versionModifiedByVerifier === false
      && READONLY_BOUNDARY.gitWritePerformedByVerifier === false
      && READONLY_BOUNDARY.githubWritePerformedByVerifier === false
      && READONLY_BOUNDARY.originalArchivesReadOnly === true,
    READONLY_BOUNDARY,
  );
  check(
    ASSERTION_IDS[15],
    OUTPUT_NAMES.length === 5
      && CONTENT_OUTPUT_NAMES.length === 4
      && !OUTPUT_NAMES.includes('README.md')
      && !OUTPUT_NAMES.includes('report.md')
      && Object.keys(OUTPUT_SCHEMAS).length === 5,
    {
      outputNames: OUTPUT_NAMES,
      contentNames: CONTENT_OUTPUT_NAMES,
      schemas: OUTPUT_SCHEMAS,
    },
  );
  return {
    total: records.length,
    passed: records.length,
    failed: 0,
    ids: records.map((record) => record.id),
    rows: records,
  };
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

export function buildArtifacts(rootDirectory = REPO_ROOT) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const pins = verifyPinnedFiles(rootDirectory);
  const pinnedById = pinned.byId;
  const clientAnalysis = analyzeClientBinary(
    pinnedById['client-binary'].buffer,
  );
  const parentHeight = pinnedById['height299-raw'].buffer;
  const parentTinfo = pinnedById['tinfo299-raw'].buffer;
  const zoneAnalyses = ZONE_SPECS.map((spec) => (
    analyzeZoneTerrain(rootDirectory, spec, parentHeight)
  ));
  const serverPins = {
    height: artifactIdentity(
      'gayax-web/imports/gayax-server/zoned/height299.raw',
      parentHeight,
    ),
    tinfo: artifactIdentity(
      'gayax-web/imports/gayax-server/zoned/tinfo299.raw',
      parentTinfo,
    ),
  };
  const waterArchives = analyzeWaterArchives(pinned);
  const waterMetadata = analyzeWaterMetadata(rootDirectory, pinned);
  const nifAnalyses = ZONE_SPECS.map((spec) => (
    analyzeWaterNif(rootDirectory, spec)
  ));
  const alignmentByZone = Object.fromEntries(zoneAnalyses.map((zone) => {
    const nifAnalysis = nifAnalyses.find(
      (candidate) => candidate.spec.id === zone.spec.id,
    );
    return [zone.spec.id, analyzeHeightAlignment(zone, nifAnalysis)];
  }));
  const fixedFunctionProfiles = summarizeFixedFunctionProfiles(nifAnalyses);
  const assertions = buildAssertions({
    pins,
    clientAnalysis,
    zoneAnalyses,
    waterArchives,
    waterMetadata,
    nifAnalyses,
    fixedFunctionProfiles,
    alignmentByZone,
  });
  const zoneContracts = zoneAnalyses.map((zone) => {
    const analysis = nifAnalyses.find(
      (candidate) => candidate.spec.id === zone.spec.id,
    );
    return {
      zoneId: zone.spec.id,
      name: zone.spec.name,
      serverBounds: zone.spec.bounds,
      zonesTextOrigin: zone.spec.zonesText,
      parentTileOrigin: zone.spec.tileOrigin,
      grs: {
        ...artifactIdentity(zone.grs.relativePath, zone.grs.buffer),
        entries: countEntries(zone.grs.index),
        inventory: zone.inventory,
        canonicalChunks: {
          h: zone.h.decodedChunks,
          t: zone.t.decodedChunks,
          w: zone.w.decodedChunks,
          f: 0,
        },
        decodedPayloadBytes: {
          h: zone.h.payloadBytes,
          t: zone.t.payloadBytes,
          w: zone.w.payloadBytes,
        },
        duplicateSeamWrites: {
          h: zone.h.duplicateWrites,
          t: zone.t.duplicateWrites,
          w: zone.w.duplicateWrites,
        },
        seamConflicts: {
          h: zone.h.seamConflicts,
          t: zone.t.seamConflicts,
          w: zone.w.seamConflicts,
        },
      },
      grid: {
        width: 641,
        height: 641,
        pointCount: 410881,
        tileCount: 409600,
        h: zone.hSummary,
        w: {
          ...zone.wSummary,
          payloadNonzeroCellsIncludingSeams: zone.w.payloadNonzero,
          correlationWithHOnNonzeroW:
            zone.correlation === null ? null : round(zone.correlation, 6),
        },
        tinfoWater: zone.tinfoWater,
      },
      serverHeightRelation: zone.serverHeightRelation,
      waterNif: {
        nif: artifactIdentity(
          `gayax-web/imports/gayax-water-assets/source/nif/w${zone.spec.id}.nif`,
          analysis.nifBuffer,
        ),
        scene: artifactIdentity(
          `gayax-web/imports/gayax-water-assets/scenes/w${zone.spec.id}.json`,
          readRelative(
            rootDirectory,
            `gayax-web/imports/gayax-water-assets/scenes/w${zone.spec.id}.json`,
          ),
        ),
        serverWorldBounds: analysis.bounds,
        parentLocalBounds: {
          min: [
            analysis.bounds.min[0] + 4000,
            analysis.bounds.min[1] - 1000,
            analysis.bounds.min[2],
          ],
          max: [
            analysis.bounds.max[0] + 4000,
            analysis.bounds.max[1] - 1000,
            analysis.bounds.max[2],
          ],
        },
        containment: analysis.classification,
        textures: analysis.sceneTextureIds,
        heightAlignment: alignmentByZone[zone.spec.id],
      },
    };
  });
  const aggregateFixed = {
    blocks: nifAnalyses.reduce((sum, row) => sum + row.census.blocks, 0),
    parsedBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.parsedBlocks,
      0,
    ),
    unresolvedBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.unresolvedBlocks,
      0,
    ),
    unresolvedTypes: countBy(
      nifAnalyses.flatMap((row) => row.nif.blocks).filter(
        (block) => !block.parsed,
      ),
      (block) => block.type,
    ),
    shapes: nifAnalyses.reduce((sum, row) => sum + row.census.shapes, 0),
    meshShapes: nifAnalyses.reduce(
      (sum, row) => sum + row.census.meshShapes,
      0,
    ),
    particleShapes: nifAnalyses.reduce(
      (sum, row) => sum + row.census.particleShapes,
      0,
    ),
    vertices: nifAnalyses.reduce(
      (sum, row) => sum + row.census.vertices,
      0,
    ),
    meshVertices: nifAnalyses.reduce(
      (sum, row) => sum + row.census.meshVertices,
      0,
    ),
    particleVertices: nifAnalyses.reduce(
      (sum, row) => sum + row.census.particleVertices,
      0,
    ),
    triangles: nifAnalyses.reduce(
      (sum, row) => sum + row.census.triangles,
      0,
    ),
    alphaBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.alphaBlocks,
      0,
    ),
    zBufferBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.zBufferBlocks,
      0,
    ),
    vertexColorBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.vertexColorBlocks,
      0,
    ),
    texturingBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.texturingBlocks,
      0,
    ),
    uvControllers: nifAnalyses.reduce(
      (sum, row) => sum + row.census.uvControllers,
      0,
    ),
    keyframeControllers: nifAnalyses.reduce(
      (sum, row) => sum + row.census.keyframeControllers,
      0,
    ),
    keyframeData: nifAnalyses.reduce(
      (sum, row) => sum + row.census.keyframeData,
      0,
    ),
    morphControllers: nifAnalyses.reduce(
      (sum, row) => sum + row.census.morphControllers,
      0,
    ),
    particleControllers: nifAnalyses.reduce(
      (sum, row) => sum + row.census.particleControllers,
      0,
    ),
    growFadeBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.growFadeBlocks,
      0,
    ),
    sourceTextureBlocks: nifAnalyses.reduce(
      (sum, row) => sum + row.census.sourceTextureBlocks,
      0,
    ),
  };
  const alignmentTotals = Object.fromEntries(
    Object.keys(alignmentByZone[200]).map((key) => [
      key,
      Object.values(alignmentByZone).reduce(
        (sum, row) => sum + row[key],
        0,
      ),
    ]),
  );
  const keyframeSummary = {
    controllers: aggregateFixed.keyframeControllers,
    dataBlocks: aggregateFixed.keyframeData,
    targetTypes: Object.fromEntries(
      Object.entries(
        nifAnalyses.reduce((accumulator, row) => {
          for (const [type, count] of Object.entries(row.keyframeTargetTypes)) {
            accumulator[type] = (accumulator[type] ?? 0) + count;
          }
          return accumulator;
        }, {}),
      ).sort(([left], [right]) => left.localeCompare(right)),
    ),
    staticCount: nifAnalyses.flatMap((row) => row.keyframeRows).length,
    exactZeroCount: nifAnalyses.flatMap((row) => row.keyframeRows).filter(
      (keyframe) => keyframe.classification === 'exact-zero',
    ).length,
    repeatedConstantCount: nifAnalyses.flatMap(
      (row) => row.keyframeRows.filter(
        (keyframe) => keyframe.classification
          === 'repeated-constant-transform',
      ),
    ).length,
    animatedCount: nifAnalyses.flatMap((row) => row.keyframeRows).filter(
      (keyframe) => keyframe.animated === true,
    ).length,
    payloadByteLengths: countBy(
      nifAnalyses.flatMap((row) => row.keyframeRows),
      (row) => row.payloadBytes,
    ),
  };
  const evidence = {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Freeze E203 canonical inputs, client span/constant proof, terrain-grid '
      + 'census, server height relation and water asset linkage.',
    ),
    inputPins: pins,
    inputPinCount: pins.length,
    readonlyBoundary: READONLY_BOUNDARY,
    clientBinary: clientAnalysis,
    serverRaw: serverPins,
    originalWaterArchives: waterArchives,
    importedWaterMetadata: waterMetadata,
    zones: zoneContracts,
    aggregate: {
      zoneCount: 5,
      terrainPointCellsPerZone: 410881,
      terrainTileCellsPerZone: 409600,
      totalTerrainPointSamples: 2054405,
      totalTerrainTileSamples: 2048000,
      heightAlignment: alignmentByZone,
      heightAlignmentTotals: alignmentTotals,
      nativeNif: aggregateFixed,
      keyframes: keyframeSummary,
    },
    evidenceGrades: {
      binarySpansConstantsStrings: 'A-static-PE',
      grsAndGridReconstruction: 'A-static-byte-pinned',
      nifNativeCensus: 'A-static-byte-pinned',
      tinfoWaterSemanticLabel: 'B/C-static-E103-no-runtime-confirmation',
      nifFixedFunctionRuntimePixels: 'C-open',
    },
  };
  const semantics = {
    ...artifactBase(
      'zone299-water-semantics-contract.json',
      'zone299-water-semantics-contract',
      'Separate /w auxiliary support height, /f validity, /h terrain height, '
      + '/tinfo water-cell classification and archived server add_watermap effects.',
    ),
    coordinateContract: {
      serverWorldToParentLocal:
        'localX=serverWorldX+4000; localY=serverWorldY-1000; localZ=serverWorldZ',
      clientHeightToServerWorld:
        'serverWorldZ=(weightedClientRawUint16-10000)/20',
      clientGridMapping:
        'gridX=((serverWorldX-minX)/5000)*640; '
        + 'gridY=((serverWorldY-minY)/5000)*640',
      bilinear:
        'a*(1-tx)*(1-ty)+b*tx*(1-ty)+c*(1-tx)*ty+d*tx*ty',
      constants: clientAnalysis.anchors,
    },
    grsArchiveContract: {
      canonicalWindow: '10x10 chunks per child zone for /h, /t and /w',
      canonicalChunksPerZone: { h: 100, t: 100, w: 100, f: 0 },
      zone200ShiftedAliases: zoneAnalyses[0].inventory.alias,
      interpretation:
        'Zone 200 extra /h and /t entries are (+20,+1) shifted byte-identical '
        + 'aliases of the canonical 10x10 window and are never decoded twice.',
    },
    layerSemantics: {
      h: {
        role: 'base terrain height input consumed by FUN_0057b520/FUN_0057fd30',
        chunk: '65x65 uint16 little-endian',
        grid: '641x641',
        evidenceGrade: 'A-static-client-binary-and-grid',
      },
      tinfo: {
        role: 'terrain-type mask consumed by FUN_0057fd30',
        chunk: '64x64 uint8',
        grid: '640x640',
        waterLowBitsCondition: '(byte & 7) === 5',
        independentForbiddenBit: 'byte & 128',
        runtimeMeaning: 'B/C-static-label-runtime-open',
      },
      w: {
        role:
          'second auxiliary support height / fallback bilinear plane; '
          + 'strongly aligned to original water NIF vertices',
        chunk: '65x65 uint16 little-endian',
        grid: '641x641',
        decodedPayloadCellsIncludingSeams: 422500,
        uniqueGridCells: 410881,
        seamDuplicatesPerLayer: 11619,
        heightFormula: 'weightedRaw-10000 client units; *0.05 serverWorld',
        semanticBoundary:
          'not proven to be collision, swimming, oxygen, gameplay water '
          + 'state, or the exact visual water-surface renderer input',
        evidenceGrade: 'A-static-grid-plus-B/C-runtime-meaning',
      },
      f: {
        role: 'first auxiliary support height with explicit validity flag',
        presentInChildZones: false,
        fallbackBehavior:
          'FUN_004a41f0 calls FUN_00581480; when sentinel -10000, calls '
          + 'FUN_00581680 and returns code 1; valid f path returns code 4',
      },
    },
    tinfoWaterBoundary:
      '200 has 84,792 nonzero /w grid cells but zero low3=5 water cells; '
      + '/w nonzero and /tinfo water classification are not equivalent.',
    serverWatermapMergeContract: {
      utility: 'add_watermap',
      algorithm:
        'read 410881 uint16 height and water; height[i]=max(height[i],water[i]); '
        + 'write back in place',
      writeErrorStringBug: 'tinfo write error??',
      archivedHeightMatchesClientH: true,
      archivedHeightEqualsMaxHW: false,
      relationByZone: Object.fromEntries(zoneAnalyses.map((zone) => [
        zone.spec.id,
        {
          equalsClientH: zone.serverHeightRelation.equalsClientH,
          equalsMaxHW: zone.serverHeightRelation.equalsMaxHW,
          maxHWMatchRatio: zone.serverHeightRelation.maxHWMatchRatio,
        },
      ])),
      conclusion:
        'add_watermap is a static utility clue; archived height299.raw does not '
        + 'contain the merged max(h,w) result.',
    },
    zones: zoneContracts,
    heightAlignment: {
      method:
        'mesh shapes only; original serverWorld coordinates; half-open '
        + '[min,max) zone filter for normalized sampling; inclusive totals '
        + 'reported separately; raw-10000/20 compared within +/-0.5 world units',
      byZone: alignmentByZone,
      totals: alignmentTotals,
      interpretation:
        'normal axis reaches 9,686/12,687 inclusive in-bounds mesh vertices '
        + '(9,686/12,593 half-open sampled vertices) and dominates all flipped '
        + 'controls in every child zone.',
    },
    runtimeBoundary: {
      staticOnly: true,
      runtimeClaim: false,
      originalParityClaimed: false,
      open: [
        'original runtime business name and exact dynamic consumers of /w and /f',
        'collision, support sweeps, swimming, oxygen and server water entities',
        'true surface visibility, wave/morph/particle timing and transparency order',
        'pixel-equivalent D3D8 fixed-function execution',
      ],
    },
  };
  const fixedFunction = {
    ...artifactBase(
      'fixed-function-water-contract.json',
      'fixed-function-water-contract',
      'Freeze native NIF state, material/texture closure, static keyframes, '
      + 'w201 morph and particle payloads, and explicit runtime gaps.',
    ),
    aggregate: aggregateFixed,
    materials: {
      blockCount: fixedFunctionProfiles.materials.blockCount,
      uniqueNameCount: fixedFunctionProfiles.materials.uniqueNameCount,
      names: fixedFunctionProfiles.materials.names,
      profiles: fixedFunctionProfiles.materials.profiles,
      textures: waterArchives.textureFiles,
      sourceTextureBlocks: fixedFunctionProfiles.sourceTextures.blockCount,
      sourceTextureFiles: fixedFunctionProfiles.sourceTextures.files,
      sourceTextureProfiles: fixedFunctionProfiles.sourceTextures.profiles,
      sourceTextureStatic: fixedFunctionProfiles.sourceTextures.allStatic,
      sourceTextureExternal: fixedFunctionProfiles.sourceTextures.allExternal,
      sourceTextureInternalAbsent:
        fixedFunctionProfiles.sourceTextures.noInternal,
      formatPreferences:
        fixedFunctionProfiles.sourceTextures.formatPreferences,
    },
    fixedFunctionState: {
      alpha: {
        ...fixedFunctionProfiles.alpha,
        semanticLabels: {
          source: 'SRC_ALPHA',
          destination: 'ONE_MINUS_SRC_ALPHA',
          grade: 'B-D3D8-enum-label',
        },
      },
      zBuffer: {
        blocks: 5,
        rawFlags: { 3: 5 },
        rawFunctions: { 3: 5 },
        enumLabelGrade: 'B-not-runtime-GPU-proof',
      },
      vertexColor: {
        blocks: 6,
        rawFlags: { 0: 6 },
        vertexModes: { 0: 5, 2: 1 },
        lightingModes: { 1: 6 },
      },
      texturing: {
        blocks: 7,
        rawFlags: { 0: 7 },
        applyModes: { 2: 7 },
        baseSlotShapes: 81,
        baseUvSets: { 0: 81 },
        detailSlotShapes: 79,
        detailUvSets: { 1: 79 },
      },
      upstreamLookupTables: {
        blendAlpha: [2, 1, 3, 4, 9, 10, 5, 6, 7, 8, 11],
        alphaTestZFunction: [8, 2, 3, 4, 5, 6, 7, 1],
        sourceEvidenceId: 'E184',
        grade: 'B-static-table-labeling',
      },
      runtimePixelEquivalentClosed: false,
    },
    controllers: {
      uv: fixedFunctionProfiles.uv,
      keyframes: keyframeSummary,
      morph: nifAnalyses.find((row) => row.spec.id === 201)
        .controllerDetails.morph,
      particle: nifAnalyses.find((row) => row.spec.id === 201)
        .controllerDetails.particle,
    },
    perNif: nifAnalyses.map((analysis) => ({
      zoneId: analysis.spec.id,
      nif: artifactIdentity(
        `gayax-web/imports/gayax-water-assets/source/nif/w${analysis.spec.id}.nif`,
        analysis.nifBuffer,
      ),
      census: analysis.census,
      serverWorldBounds: analysis.bounds,
      containment: analysis.classification,
      textures: analysis.sceneTextureIds,
      sceneAlphaExact: analysis.sceneAlphaExact,
    })),
    runtimeBoundary: {
      runtimeClaim: false,
      originalParityClaimed: false,
      pixelEquivalentClosed: false,
      open: [
        'D3D8 raw state to renderer mapping and final pixels',
        'UV controller time evaluation and texture transform order',
        'morph target runtime evaluation',
        'particle emission, lifetime, motion and sort behavior',
        'alpha sorting, depth-write interaction and waterfall/particle occlusion',
      ],
    },
  };
  const implementation = {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Define evidence-gated implementation requirements, dependency order, '
      + 'residual accounting and prohibited claims for Zone 299 water.',
    ),
    requirements: [
      {
        id: 'E203-R01',
        priority: 'P0',
        requirement:
          'Keep /w as auxiliary support/fallback height, never substitute it '
          + 'wholesale for /h or /tinfo water classification.',
      },
      {
        id: 'E203-R02',
        priority: 'P0',
        requirement:
          'Preserve per-child server bounds, parent-local +4000/-1000 shift, '
          + 'and the declared outside/partial water geometry rather than clipping it.',
      },
      {
        id: 'E203-R03',
        priority: 'P0',
        requirement:
          'Apply row-major NIF worldMatrix then *0.05; validate any water '
          + 'placement/runtime transform against the 9,686-vertex /w alignment.',
      },
      {
        id: 'E203-R04',
        priority: 'P0',
        requirement:
          'If reproducing client support sampling, implement f validity + '
          + 'w fallback and test code 4/1 behavior with sentinel -10000.',
      },
      {
        id: 'E203-R05',
        priority: 'P1',
        requirement:
          'Implement and validate fixed-function alpha/z/vertex-color/texturing '
          + 'state in exact source order, including mesh alpha threshold 0 vs '
          + 'particle threshold 2/255; do not label B-tier enums as pixel proof.',
      },
      {
        id: 'E203-R06',
        priority: 'P1',
        requirement:
          'Implement UV, keyframe no-op, w201 morph/UV linear 1.6667s timeline '
          + 'and particle lifetime only after runtime evidence or an explicit '
          + 'parity harness.',
      },
      {
        id: 'E203-R07',
        priority: 'P0',
        requirement:
          'Do not treat add_watermap as applied to archived height299.raw; it '
          + 'matches /h exactly and only 77.8%-93.0% of max(h,w) cells.',
      },
      {
        id: 'E203-R08',
        priority: 'P0',
        requirement:
          'Before product changes, preserve source coordinates and static '
          + 'evidence; after changes, compare against original client behavior.',
      },
    ],
    dependencyOrder: [
      'freeze canonical inputs and hashes',
      'reconstruct /h,/tinfo,/w 641/640 grids with seam conflict checks',
      'resolve /f absence and support fallback',
      'bind water NIFs to parent-local bounds and /w alignment',
      'implement fixed-function material state and texture slots',
      'implement UV/keyframe/morph/particle evaluation',
      'capture original-client runtime frames and gameplay behavior',
      'wire authoritative collision/swimming/visual water only after runtime proof',
    ],
    residuals: [
      {
        id: 'E203-RES-01',
        severity: 'P0',
        status: 'open',
        issue:
          'Business name and dynamic consumers of /w and /f remain proven '
          + 'statically only; collision/swimming/oxygen not closed.',
      },
      {
        id: 'E203-RES-02',
        severity: 'P0',
        status: 'open',
        issue:
          'No original runtime capture proves exact water visibility, movement '
          + 'speed interaction or terrain collision on Zone 299.',
      },
      {
        id: 'E203-RES-03',
        severity: 'P1',
        status: 'open',
        issue:
          'D3D8 raw state to WebGPU/WebGL output, alpha sort/depth-write and '
          + 'texture stage pixel equivalence remain open.',
      },
      {
        id: 'E203-RES-04',
        severity: 'P1',
        status: 'open',
        issue:
          'w201 morph and particle controller runtime evaluation, timing, '
          + 'emission and visibility are not closed.',
      },
      {
        id: 'E203-RES-05',
        severity: 'P1',
        status: 'open',
        issue:
          'Original server water entity and gameplay semantics are absent '
          + 'from archived server data.',
      },
    ],
    prohibitedClaims: [
      'Do not claim /w is the complete visual water surface renderer input.',
      'Do not claim /w nonzero equals /tinfo water cells.',
      'Do not claim archived height299.raw already includes add_watermap.',
      'Do not claim static NIF states are runtime pixel-equivalent.',
      'Do not claim water collision, swimming, oxygen or server water entities are closed.',
      'Do not claim original runtime parity or gameplay 1:1 from this static evidence.',
    ],
    acceptanceCommands: [
      'node --check gayax-web/scripts/verify-e203-zone299-water-semantics.mjs',
      'node gayax-web/scripts/verify-e203-zone299-water-semantics.mjs --write',
      'node gayax-web/scripts/verify-e203-zone299-water-semantics.mjs --verify',
      'node gayax-web/scripts/verify-e203-zone299-water-semantics.mjs',
      'node --test --test-reporter=spec gayax-web/test/e203-zone299-water-semantics.test.js',
    ],
    assertionSummary: {
      total: assertions.total,
      passed: assertions.passed,
      failed: assertions.failed,
      ids: assertions.ids,
    },
    totals: {
      inputPins: pins.length,
      zones: 5,
      waterNifs: nifAnalyses.length,
      waterShapes: aggregateFixed.shapes,
      textureFiles: waterArchives.textureFiles.length,
      openResiduals: 5,
    },
  };
  for (const [name, document] of Object.entries({
    'evidence.json': evidence,
    'zone299-water-semantics-contract.json': semantics,
    'fixed-function-water-contract.json': fixedFunction,
    'implementation-contract.json': implementation,
  })) {
    const text = stableJson(document);
    assertNoSecretPatterns(text, `output/${name}`);
  }
  const expectedTexts = {};
  const expectedBuffers = {};
  const files = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const document = {
      'evidence.json': evidence,
      'zone299-water-semantics-contract.json': semantics,
      'fixed-function-water-contract.json': fixedFunction,
      'implementation-contract.json': implementation,
    }[name];
    const text = stableJson(document);
    const buffer = Buffer.from(text, 'utf8');
    expectedTexts[name] = text;
    expectedBuffers[name] = buffer;
    files[name] = {
      kind: 'content-json',
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    };
  }
  const manifest = {
    schema: OUTPUT_SCHEMAS['manifest.json'],
    schemaVersion: SCHEMA_VERSION,
    artifact: 'manifest',
    evidenceId: ROUND.evidenceId,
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
    generatedAt: GENERATED_AT,
    hashAlgorithm: 'sha256',
    inputPinCount: pins.length,
    expectedFiles: [...OUTPUT_NAMES],
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    files,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    purpose:
      'Bind four E203 content artifacts by bytes, lines and SHA-256 while '
      + 'excluding this manifest from its own content hash.',
    assertions: {
      total: assertions.total,
      passed: assertions.passed,
      failed: assertions.failed,
      ids: [...assertions.ids],
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    totals: implementation.totals,
  };
  const manifestText = stableJson(manifest);
  assertNoSecretPatterns(manifestText, 'manifest.json');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = Buffer.from(manifestText, 'utf8');
  return {
    expectedTexts,
    expectedBuffers,
    documents: {
      'evidence.json': evidence,
      'zone299-water-semantics-contract.json': semantics,
      'fixed-function-water-contract.json': fixedFunction,
      'implementation-contract.json': implementation,
      'manifest.json': manifest,
    },
    invariants: {
      assertions,
      totals: implementation.totals,
      alignmentTotals,
      aggregateFixed,
      keyframeSummary,
      totalOutputBytes: OUTPUT_NAMES.reduce(
        (total, name) => total + expectedBuffers[name].length,
        0,
      ),
    },
    totals: implementation.totals,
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
    throw new E203Error(
      shape.directoryError ?? E203_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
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
    throw new E203Error(
      E203_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
      JSON.stringify(shape),
    );
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E203Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E203Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E203Error(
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
    try {
      stable = stableJson(JSON.parse(text)) === expectedTexts[name];
    } catch {
      stable = false;
    }
    return {
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
      matched: buffer.equals(expectedBuffer) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E203Error(
      E203_ERROR_CODES.OUTPUT_CONTENT_MISMATCH,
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
  const stagePrefix = '.gayax-e203-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e203-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e203-backup-',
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
      assertManagedSibling(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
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
    safeRemoveManagedDirectory(
      stageDirectory,
      parentDirectory,
      stagePrefix,
    );
    if (committed && movedExisting) {
      safeRemoveManagedDirectory(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
    }
  }
}

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E203Error(
    E203_ERROR_CODES.UNSUPPORTED_ARGUMENTS,
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E203_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E203_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E203Error(
        E203_ERROR_CODES.READBACK_INCOMPLETE,
        JSON.stringify(initialShape),
      );
    }
    const built = buildArtifacts();
    if (writeMode) {
      writeArtifactsAtomically(outputDirectory, built);
    }
    const readback = verifyExpectedOutputs(
      outputDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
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
      files: outputIdentity,
      manifest: {
        bytes: manifestIdentity.bytes,
        lines: manifestIdentity.lines,
        sha256: manifestIdentity.sha256,
      },
      totals: built.totals,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E203Error) {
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
