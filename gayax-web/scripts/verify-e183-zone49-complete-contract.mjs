#!/usr/bin/env node

import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { decodeGrsResource, readGrsIndex } from './grs.js';
import {
  HISTORICAL_MAP_SOURCE_SNAPSHOT,
  loadHistoricalMapSourceSnapshot,
} from '../src/historical-map-source-snapshot.js';
import { parseLegacyFrm, readLegacyTableBuffers } from './legacy-mysql.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e183-zone49-complete-contract',
);
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e183-zone49-complete-contract';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-171-RR-06-RR-07-E183-49-Zone完整身份资源入口与大区分片传送图静态闭环.md';
export const VERIFIER_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e183-zone49-complete-contract.mjs';
export const VERIFIER_TEST_RELATIVE_PATH =
  'gayax-web/test/e183-zone49-complete-contract.test.js';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'zone49-master-matrix.json',
  'large-zone-composition.json',
  'teleport-interaction-layer-graph.json',
  'reachability-and-orientation-audit.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const JSON_OUTPUT_NAMES = OUTPUT_NAMES;
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e183.evidence.v1',
  'zone49-master-matrix.json': 'gayax.e183.zone49-master-matrix.v1',
  'large-zone-composition.json': 'gayax.e183.large-zone-composition.v1',
  'teleport-interaction-layer-graph.json':
    'gayax.e183.teleport-interaction-layer-graph.v1',
  'reachability-and-orientation-audit.json':
    'gayax.e183.reachability-and-orientation-audit.v1',
  'implementation-contract.json':
    'gayax.e183.implementation-contract.v1',
  'manifest.json': 'gayax.e183.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E183',
  parentEvidenceIds: Object.freeze([
    'E165',
    'E177',
    'E144',
    'E94',
    'E135',
    'E140',
  ]),
  round: 171,
  issue: 181,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07',
  routeIds: Object.freeze(['RR-06', 'RR-07']),
  status: 'static-closure-complete-runtime-residuals-open',
  title:
    'E183 Zone 49 complete identity, resources, entrances and large-zone slice teleport graph static closure',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  verifierNetworkUsed: false,
  verifierServiceStartStop: false,
  verifierDatabaseUsed: false,
  verifierGuiUsed: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  verifierCompilerExecuted: false,
  verifierBinaryExecuted: false,
  productCodeModifiedByVerifier: false,
  sharedLedgerModifiedByVerifier: false,
  upstreamArtifactsModifiedByVerifier: false,
  originalArchivesReadOnly: true,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
});

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);

export class E183Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E183Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const roundTo = (value, digits = 9) => {
  if (!Number.isFinite(value)) return value;
  const rounded = Number(value.toFixed(digits));
  return Object.is(rounded, -0) ? 0 : rounded;
};
export const lineCount = (text) => {
  if (text.length === 0) return 0;
  const normalized = text.endsWith('\r\n')
    ? text.slice(0, -2)
    : text.endsWith('\n')
      ? text.slice(0, -1)
      : text;
  return normalized.split(/\r?\n/u).length;
};

export function canonicalize(value) {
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

export const stableJson = (value) =>
  `${JSON.stringify(canonicalize(value), null, 2)}\n`;

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E183Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

export const ACTIVE_ZONE_IDS = Object.freeze([
  120, 121, 122, 131, 199, 220, 221, 222, 299,
  320, 321, 322, 399, 410, 499, 520, 599,
]);
export const PARENT_ZONE_IDS = Object.freeze([199, 299, 399, 499, 599]);
export const ACTIVE_INTERIOR_ZONE_IDS = Object.freeze([
  120, 121, 122, 131, 220, 221, 222, 320, 321, 322, 520,
]);
export const ACTIVE_STANDALONE_ZONE_IDS = Object.freeze([410]);
export const LEGACY_SPLIT_ZONE_IDS = Object.freeze([
  100, 101, 102, 103, 104,
  200, 201, 202, 203, 204,
  300, 301, 302, 303, 304,
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409,
  500, 501, 502, 503,
]);
export const SHADOW_ZONE_IDS = Object.freeze([420]);
export const PLACEHOLDER_ZONE_IDS = Object.freeze([1, 107]);
export const EXTERNAL_RAW_ZONE_IDS = Object.freeze([3, 4, 5, 6, 7]);
export const PLACEHOLDER_RAW_ZONE_IDS = Object.freeze([1, 2]);

export const INPUT_PINS = Object.freeze([
  {
    id: 'client-zones-text',
    role: 'GBK client zone selector table',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    bytes: 2090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
  {
    id: 'client-indoor-text',
    role: 'client interior range table',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-client/lang/936/indoor.txt',
    bytes: 320,
    sha256: '06212a6ea4641c0a864b2449e8950204146c7e94d3e4c2b9b543c1ccaf030903',
  },
  {
    id: 'deployment-zone-list-test',
    role: 'frozen deployment allowlist candidate',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/zone_list/test',
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
  },
  {
    id: 'table-ZoneData-frm',
    role: 'ZoneData MySQL FRM schema',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    bytes: 9409,
    sha256: '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  },
  {
    id: 'table-ZoneData-myd',
    role: 'ZoneData MySQL MYD physical rows',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    bytes: 18755,
    sha256: '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  },
  {
    id: 'table-ZoningPoint-frm',
    role: 'ZoningPoint MySQL FRM schema',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
    bytes: 9112,
    sha256: '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
  },
  {
    id: 'table-ZoningPoint-myd',
    role: 'ZoningPoint MySQL MYD physical rows',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
    bytes: 6930,
    sha256: 'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
  },
  {
    id: 'table-Portal-frm',
    role: 'Portal MySQL FRM schema',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/Portal.frm',
    bytes: 8768,
    sha256: '6d677fc7e64340df1ebbcc77115cf753cd3f7e26154a1b62c867e9323a0637bf',
  },
  {
    id: 'table-Portal-myd',
    role: 'Portal MySQL MYD physical rows',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/Portal.MYD',
    bytes: 1302,
    sha256: '01af9350bea75f334620416bfc3a6000e74d81ea08b0c3120da18f2e24527794',
  },
  {
    id: 'table-SpawnGroup-frm',
    role: 'SpawnGroup MySQL FRM schema',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.frm',
    bytes: 9184,
    sha256: '105a5835b950b7918be8c88208f86450bc3e23d046c3f6d77032d4efb34178de',
  },
  {
    id: 'table-SpawnGroup-myd',
    role: 'SpawnGroup MySQL MYD physical rows',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.MYD',
    bytes: 1475174,
    sha256: 'd2f5380256936696e06230e32092728e446af177709b658d51000e2457b27a24',
  },
  {
    id: 'table-ObjectSpawn-frm',
    role: 'ObjectSpawn MySQL FRM schema',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/ObjectSpawn.frm',
    bytes: 8700,
    sha256: '9e7af6657e4ecde6097dde505a34b67996bab9a884a1f3018d77f2875b9615b4',
  },
  {
    id: 'table-ObjectSpawn-myd',
    role: 'ObjectSpawn MySQL MYD physical rows',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/ObjectSpawn.MYD',
    bytes: 40426,
    sha256: '11ce368cc907ed3d66c4cdb0b60ea502ff3c9fb3993f9a58befbdc959f745418',
  },
  {
    id: 'archive-info-grs',
    role: 'client TOB zone archive',
    evidenceGrade: 'A',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/info.grs',
    bytes: 464083,
    sha256: 'aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23',
  },
  {
    id: 'archive-etc-grs',
    role: 'client etc scene and raw terrain archive',
    evidenceGrade: 'A',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
    bytes: 93685772,
    sha256: '48973be62323521fa30783deb1dfabf4dc3ae76f244e02fade05c3a03727589c',
  },
  {
    id: 'import-content',
    role: 'frozen content archive',
    evidenceGrade: 'B',
    path: 'gayax-web/imports/gayax-content.json',
    bytes: 31018491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  {
    id: 'import-client-map',
    role: 'client base-map composition archive',
    evidenceGrade: 'B',
    path: 'gayax-web/imports/gayax-client-map.json',
    bytes: 251819,
    sha256: 'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
  },
  {
    id: 'import-client-terrain',
    role: 'client terrain comparison archive',
    evidenceGrade: 'B',
    path: 'gayax-web/imports/gayax-client-terrain.json',
    bytes: 171146,
    sha256: 'a8054d0d89234fdc5da41b5098a723f7491fd8b6cf887e805aa638f45d66f086',
  },
  {
    id: 'import-server-terrain',
    role: 'frozen server terrain archive',
    evidenceGrade: 'B',
    path: 'gayax-web/imports/gayax-terrain.json',
    bytes: 231287,
    sha256: '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  },
  {
    id: 'import-zoning-points',
    role: 'frozen ZoningPoint active-graph archive',
    evidenceGrade: 'B',
    path: 'gayax-web/imports/gayax-zoning-points.json',
    bytes: 236956,
    sha256: '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
  },
  {
    id: 'import-etc-zones',
    role: 'frozen etc-zone scene export archive',
    evidenceGrade: 'B',
    path: 'gayax-web/imports/gayax-etc-zones.json',
    bytes: 737790,
    sha256: '37dad360ca606391d9ef2f116ab91f0ead2ea9b032b608a2d232f9c004410177',
  },
  {
    id: 'terrain-client-410-raw',
    role: 'client Zone 410 height grid',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-client/terrain/z410/h.raw',
    bytes: 821762,
    sha256: '81475c4db54fdb8456056b329b1701ead2e565a38f24c3d59728c8116ca36733',
  },
  {
    id: 'terrain-server-410-raw',
    role: 'server Zone 410 height grid',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/zoned/height410.raw',
    bytes: 821762,
    sha256: '450e0f8037d28192ab614a87bf3944f63f3e70ace9fc6afbcb673be8115146e1',
  },
  {
    id: 'terrain-server-499-raw',
    role: 'server Zone 499 height grid',
    evidenceGrade: 'A',
    path: 'gayax-web/imports/gayax-server/zoned/height499.raw',
    bytes: 18034434,
    sha256: '95198fb3c8f956bc386cd881139d66952802fc8fa7a8fbc641fa3de7977a8b5e',
  },
  {
    id: 'upstream-e165-gates',
    role: 'E165 36-gate matrix',
    evidenceGrade: 'B',
    path: 'gayax-web/output/e165-reverse-portal-gate-matrix/e165-portal-36-gate-matrix.json',
    bytes: 609087,
    sha256: 'e16cbb1462580487d4d6d5a458dbdf45f01681353e19f9dd69e073e746bd9156',
  },
  {
    id: 'upstream-e177-qst',
    role: 'E177 QST and event replay input',
    evidenceGrade: 'B',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/qst-db-replay-input.json',
    bytes: 67781,
    sha256: '2e95b47b3636590ba1a6f7b60f5c10e088906fd45b4af02f72ea870dea341781',
  },
  {
    id: 'upstream-e177-events',
    role: 'E177 event, door and camera matrix',
    evidenceGrade: 'B',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/event-door-camera-matrix.json',
    bytes: 14002,
    sha256: '84e890ee17201c67e1be8e2144df6578f06a10cb8f8f63bf29de368c5a3e5ab6',
  },
  {
    id: 'upstream-e144-transform',
    role: 'E144 interior grounding source-transform contract',
    evidenceGrade: 'B',
    path: 'gayax-web/output/reverse-e144-active-interior-grounding-baseline/source-transform-contract.json',
    bytes: 87801,
    sha256: '8e77779db26c66e8cd35c9f3711cfdef80e84389e83964a1223cab1d9e467dd1',
  },
  {
    id: 'upstream-orientation-qa',
    role: 'map orientation QA report',
    evidenceGrade: 'B',
    path: 'gayax-web/output/playwright/map-orientation-qa-report.json',
    bytes: 135553,
    sha256: '2e1d453d23ff7dc85c0e500b169aa66d1e8a3a3c1f60bbd9c2dd8ba220c82b25',
  },
  {
    id: 'upstream-e94-objects',
    role: 'E94 object catalog and door runtime census',
    evidenceGrade: 'B',
    path: 'gayax-web/output/reverse-e94-dynamic-scene-doors/object-catalog-census.json',
    bytes: 6593,
    sha256: '2d41943fd452d7619e57ed56efb34691ccc6846313a9d88a982c07fbef614851',
  },
  {
    id: 'upstream-e135-ownership',
    role: 'E135 49-zone ownership closure matrix',
    evidenceGrade: 'B',
    path: 'gayax-web/output/reverse-e135-zone-ownership-closure/zone-ownership-matrix.json',
    bytes: 394855,
    sha256: '727b12fc03a1e401faf9d398be2a5e1a3c3271cca04881f1bff87f0787849e86',
  },
  {
    id: 'upstream-e140-seam',
    role: 'E140 499/410 composition seam decision matrix',
    evidenceGrade: 'B',
    path: 'gayax-web/output/reverse-e140-499-410-authority-composition-seam-closure/seam-decision-matrix.json',
    bytes: 12691,
    sha256: '5e447b8f0b8e216d3d076fbe96eb2356f397b666a0158946dbd03afa7050166c',
  },
  {
    id: 'source-map-zone-authority',
    role: 'current Web zone authority source snapshot',
    evidenceGrade: 'B',
    path: 'gayax-web/src/map-zone-authority.js',
    snapshotPath:
      'gayax-web/fixtures/map-source-observation-v1/source/e183/gayax-web/src/map-zone-authority.js',
    originCommit: HISTORICAL_MAP_SOURCE_SNAPSHOT.originCommits.E183,
    bytes: 44004,
    sha256: 'ad00aa2defd8c56b75a6e53fef86b364b88939d37da42db4202a0c29371564b2',
  },
  {
    id: 'source-travel-network',
    role: 'current Web travel and ticket source snapshot',
    evidenceGrade: 'B',
    path: 'gayax-web/src/travel-network.js',
    bytes: 43152,
    sha256: '9b2b21fc7bf0f75d3579b6b33b4b3dab14dd066eb1ae688286af616c04074bd9',
  },
  {
    id: 'source-environment-mesh',
    role: 'current Web environment mesh coordinate snapshot',
    evidenceGrade: 'B',
    path: 'gayax-web/src/environment-mesh.js',
    bytes: 38148,
    sha256: '3c19c814ec9699172302f8e5285d137863620691f09f7c6ac123330f2166c117',
  },
  {
    id: 'source-environment-layout',
    role: 'current Web modern composition snapshot',
    evidenceGrade: 'B',
    path: 'gayax-web/src/environment-layout.js',
    bytes: 82187,
    sha256: '63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0',
  },
  {
    id: 'source-character-mesh-format',
    role: 'current Web character and object NIF transform snapshot',
    evidenceGrade: 'B',
    path: 'gayax-web/public/character-mesh-format.js',
    bytes: 8671,
    sha256: 'e2fc63ab59f6e8015e8d6c23e2e152a08f67b442c25a3aaa1245120b22db6130',
  },
  {
    id: 'source-zone-map-ux',
    role: 'current Web map arrow orientation snapshot',
    evidenceGrade: 'B',
    path: 'gayax-web/public/zone-map-ux.js',
    bytes: 11654,
    sha256: 'a6b488b788151274a6930a6f3df958ffe0939736ec44225663f1fd99097f302f',
  },
  {
    id: 'source-etc-zone-identity',
    role: 'current Web interior identity and alias snapshot',
    evidenceGrade: 'B',
    path: 'gayax-web/public/etc-zone-identity.js',
    bytes: 2695,
    sha256: 'd18743b29ca48b7488cc5eb04a1203e5310d1392175a1cd82de30eb733e78b50',
  },
  {
    id: 'source-etc-zone-assets',
    role: 'current Web etc-zone asset server snapshot',
    evidenceGrade: 'B',
    path: 'gayax-web/src/etc-zone-assets.js',
    bytes: 7512,
    sha256: 'a8c7ad7c2e145015fb7e0ba30ef401c0d8af1291f7cea620ed81283e40c8f9c6',
  },
]);

export const SOURCE_ANCHOR_SPECS = Object.freeze({
  'source-map-zone-authority': Object.freeze([
    ['parent-region-definitions', 'export const PARENT_REGION_DEFINITIONS'],
    ['canonical-member-410', '400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410'],
    ['active-zone-ids', 'export const ACTIVE_ZONE_IDS'],
    ['combined-zone-modulo', 'numericZoneId % 100 > 89'],
    ['active-only-split-filter', 'if (!ACTIVE_ZONE_ID_SET.has(String(row.zoneId))) continue;'],
    ['client-selector-flag-gate', 'if ((record.runtimeFlags & 2) === 0) continue;'],
    ['starter-portal-ids', 'const CONSUMED_STARTER_PORTAL_IDS = Object.freeze([10101, 20101, 30101]);'],
    ['portal-consumption', 'const consumedPortalIds = [...new Set(['],
  ]),
  'source-travel-network': Object.freeze([
    ['ticket-runtime-policy', "'server-zoning-point-enforce-and-consume-ticket-v1'"],
    ['combined-spec-legacy-zpids', 'legacySplitZpids: Object.freeze([61, 62, 81, 82, 85, 86])'],
    ['combined-explicit-gate', 'combinedZoneMapping: true'],
    ['combined-web-derived-false', 'webDerived: false'],
    ['combined-exit-band', 'exitBand: COMBINED_ZONE_EXIT_BAND'],
    ['portal-destination-caveat', '原 MySQL Portal 表仍只是目的地落点表'],
  ]),
  'source-environment-mesh': Object.freeze([
    ['nif-y-up-transform', "transform: '(x, y, z) -> (x, z, y)'"],
    ['nif-reflection-determinant', 'determinant: -1'],
    ['nif-winding-reversed', "winding: 'reversed-to-compensate-reflection'"],
  ]),
  'source-environment-layout': Object.freeze([
    ['modern-compositions', 'export const MODERN_ZONE_COMPOSITIONS'],
    ['standalone-410', '410: Object.freeze([410])'],
    ['legacy-499-ten-members', '499: Object.freeze([400, 401, 402, 403, 404, 405, 406, 407, 408, 409])'],
  ]),
  'source-character-mesh-format': Object.freeze([
    ['character-point-transform', 'export function transformNifPointToYUp(point)'],
    ['character-y-up-formula', 'return [x, z, -y];'],
  ]),
  'source-zone-map-ux': Object.freeze([
    ['arrow-atan2-formula', 'rotation: Math.atan2(normalizedX, -normalizedY)'],
  ]),
  'source-etc-zone-identity': Object.freeze([
    ['canonical-scene-ids', 'export const ETC_ZONE_CANONICAL_SCENE_IDS'],
    ['active-interior-ids', 'export const ETC_ZONE_ACTIVE_INTERIOR_IDS'],
    ['alias-122-322', '122: \'222\''],
    ['alias-322-222', '322: \'222\''],
    ['server-only-shadow', "export const ETC_ZONE_SERVER_ONLY_SHADOW_IDS = Object.freeze(['420']);"],
    ['raw-export-names', 'export const ETC_ZONE_RAW_NAMES'],
    ['auxiliary-export-names', 'export const ETC_ZONE_AUXILIARY_NIF_NAMES'],
  ]),
  'source-etc-zone-assets': Object.freeze([
    ['manifest-read', 'function readMetadata()'],
    ['zone-route', 'export function getEtcZoneScene(zoneId)'],
    ['raw-route', 'export function getEtcZoneRaw(fileName)'],
  ]),
});

export const HISTORICAL_DEPLOYMENT_CANDIDATES = Object.freeze([
  {
    logicalName: 'zoned/zonelist',
    bytes: 918,
    sha256: '12af4d62a5d170a908c0dc9e89df4c2068e4645532cf190a472b0dbb19cf2ee6',
    tokenOrLinkCount: 43,
    contentSummary: '43 zoned* symlink links',
  },
  {
    logicalName: 'zoned/zone_list/beta1',
    bytes: 69,
    sha256: '08397be9fe28e771f1f1c0ae3983f1335fd1f3c40c86ac6a5210853b4aa5b17a',
    tokenOrLinkCount: 12,
    contentSummary: 'ZONES list includes 000',
  },
  {
    logicalName: 'zoned/zone_list/beta2',
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
    tokenOrLinkCount: 18,
    contentSummary: 'same bytes as pinned test list',
  },
  {
    logicalName: 'zoned/zone_list/sap1',
    bytes: 190,
    sha256: '5f8d2e5c608e43475142ed3fba932218a7128cd8eedd4723ba975aab284c73b8',
    tokenOrLinkCount: 42,
    contentSummary: 'wide legacy deployment candidate',
  },
  {
    logicalName: 'zoned/zone_list/test',
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
    tokenOrLinkCount: 18,
    contentSummary: 'pinned input; 000 plus active17',
  },
  {
    logicalName: 'zoned/zone_list/www.gayax.com',
    bytes: 57,
    sha256: '2864cbc3ff5e2bb6936158c336ecce445726a4090eedc49bbd759730f801e5cd',
    tokenOrLinkCount: 9,
    contentSummary: 'historical www deployment candidate',
  },
]);

export const RESIDUAL_SPECS = Object.freeze([
  {
    id: 'E183-R01',
    area: 'active17-runtime-admission-and-legacy-split-policy',
    layer: 'product-policy/runtime',
    staticClosure:
      'The client table contains 49 zones; current Web admits 17 active zones and excludes 29 legacy split rows plus 1 shadow and 2 placeholders.',
    unresolvedQuestion:
      'Is the active17 allowlist an intentional product policy for every runtime path, or must original full-table admission be reproduced for legacy split zones?',
    acceptance:
      'Provide authoritative runtime traffic or an approved product-policy decision covering login, split resolution, portals, spawns and live zonestatus for all 49 identities.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/zone49-master-matrix.json',
      'gayax-web/output/reverse-e183-zone49-complete-contract/large-zone-composition.json',
    ],
  },
  {
    id: 'E183-R02',
    area: 'full-table-versus-active-only-split-resolver',
    layer: 'runtime',
    staticClosure:
      'At 47 ZoneData bounds-bearing centers, original full-table resolution and current Web active-only resolution agree on 4 rows and diverge on 43 rows: 25 parent fallbacks plus 18 active-candidate reroutes.',
    unresolvedQuestion:
      'Which resolver result is authoritative for live WHO zone metadata and position streaming when legacy split zones are present?',
    acceptance:
      'Capture a synchronized original server request/response corpus and compare full-table versus active-only resolution for all 43 divergent centers, including boundary-inclusive cases.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/large-zone-composition.json',
    ],
  },
  {
    id: 'E183-R03',
    area: 'client-selector-rectangle-mapping-and-precedence',
    layer: 'client-runtime/coordinate-mapping',
    staticClosure:
      'The client selector uses half-open integer rectangles, runtime flag bit 2 and first-match file order; 599 declares Y+10 chunks versus ZoneData, 499 is shadowed by earlier 400, and 120/122/322/420 are ineligible.',
    unresolvedQuestion:
      'How does the live client map a server position onto the selector rectangle, and were the raw 599 and legacy-shadow rows intentional runtime data?',
    acceptance:
      'Trace live chunk selection and screenshot/state evidence for 599, 499/400, 122/322 and the 1/107 placeholders, including boundary coordinates.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/large-zone-composition.json',
      'gayax-web/output/reverse-e183-zone49-complete-contract/reachability-and-orientation-audit.json',
    ],
  },
  {
    id: 'E183-R04',
    area: 'shadow-zone-420-resource-and-terrain-ownership',
    layer: 'runtime/resource-policy',
    staticClosure:
      'Zone 420 is selector-ineligible but present in zones.txt, ZoneData bounds, indoor.txt and etc.grs /z420.NIF, /v420.NIF and /v420.raw; it has no TOB, spawn rows, frozen server terrain, client terrain registration, world-map layer or scene-export entry, and /v420.raw matches 0/410,881 samples against 410.',
    unresolvedQuestion:
      'What original process consumes Zone 420 assets or /v420.raw, and are they active server-only content, abandoned market remnants, or another coordinate space?',
    acceptance:
      'Capture an original runtime pack/load or scene activation proving whether 420 or /v420.raw is referenced, with terrain ownership and byte-level alignment evidence.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/zone49-master-matrix.json',
      'gayax-web/output/reverse-e183-zone49-complete-contract/reachability-and-orientation-audit.json',
    ],
  },
  {
    id: 'E183-R05',
    area: 'portal-destination-runtime-consumption',
    layer: 'runtime/server-ui',
    staticClosure:
      'Portal has 42 unique rows over 25 destination zones: 3 rows target active zones and 39 target legacy zones. Current Web consumes 6 rows (3 active plus 3 starter anchors), leaving 36 unconsumed; Portal rows are destination anchors, not cross-zone edges.',
    unresolvedQuestion:
      'Which original runtime handlers create, show, trigger, animate or route players to the 36 unconsumed portal records?',
    acceptance:
      'Capture original Portal insertion, visibility, interaction and server travel routes for the 6 consumed and 36 unconsumed rows, including radius-0 portal 100.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/teleport-interaction-layer-graph.json',
    ],
  },
  {
    id: 'E183-R06',
    area: 'zoning-point-ticket-enforcement-and-rollback',
    layer: 'runtime/server-economy',
    staticClosure:
      'Only ZPID 111 and 112 require items: 599->199 consumes item 2030 and 199->599 consumes item 2031, both with enum type 2 (disappear). Current Web declares enforcement/consumption and removes the fictitious 1500 ms timer cooldown in favor of an in-flight lock, but original success, failure, rollback and reconnect ordering are not captured.',
    unresolvedQuestion:
      'Does the original server consume, reject, restore or retry ticket 2030/2031 under every failure and reconnect path?',
    acceptance:
      'Run isolated original and Web ticket transitions for success, absent item, wrong item, full inventory, disconnect and reconnect, comparing item counts and error outcomes.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/teleport-interaction-layer-graph.json',
    ],
  },
  {
    id: 'E183-R07',
    area: 'terrain-row-alignment-and-v420-ownership',
    layer: 'runtime/terrain',
    staticClosure:
      'height410 and client z410 are 641x641 uint16; Y-down row-flipped matching reaches 404,694/410,881 exact samples, server row 640 leaves 109 edge differences, height499 row 1280 matches only at column offset 1280, and /v420.raw matches 0/410,881 samples against 410.',
    unresolvedQuestion:
      'What original sampler, row convention and source archive drives live ground height near the 410 boundary and what owns /v420.raw?',
    acceptance:
      'Capture original terrain-grid reads at interior, row 0/640 and 499 seam coordinates, plus ownership proof for /v420.raw, then validate Web sampler parity.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/reachability-and-orientation-audit.json',
    ],
  },
  {
    id: 'E183-R08',
    area: 'door-event-zoning-point-cross-zone-trigger',
    layer: 'runtime/server-event',
    staticClosure:
      'The deployed static corpus has 5 door objects, 8 door ObjectSpawn rows, 6 barrier objects, 2 failed join rows with 3 missing join edges, 0 Event rows and all 32,069 SpawnGroup EventIDs equal 0; no static chain proves a door or barrier creates a ZoningPoint cross-zone entry.',
    unresolvedQuestion:
      'Can a live door/barrier EventID or quest/event script invoke a cross-zone transition through any ZoningPoint path?',
    acceptance:
      'Capture a synchronized original server event trace around door/barrier state changes and failed joins, with an authoritative non-empty Event/SpawnGroup corpus if such a route exists.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/teleport-interaction-layer-graph.json',
    ],
  },
  {
    id: 'E183-R09',
    area: 'gate-runtime-binding-visibility-and-direct-model-mismatch',
    layer: 'runtime/client-render',
    staticClosure:
      'E165 36 gates contain 4 direct, 6 heuristic and 26 no-evidence bindings; Web renders 0/36 and uses 30 ge_portal plus 6 es_portal, with direct gates G09/G15/G19/G24 mismatched and six runtime components at 216 open/null entries.',
    unresolvedQuestion:
      'Which original portal_1 assets, transforms, animations, collision and Event bindings make each of the 36 gates visible and interactive?',
    acceptance:
      'Provide original per-gate static resource identities and synchronized runtime visibility, animation, collision and Event captures; fail closed on heuristic or no-evidence bindings.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/teleport-interaction-layer-graph.json',
    ],
  },
  {
    id: 'E183-R10',
    area: 'handedness-composition-seam-and-collision-authority',
    layer: 'runtime/render-collision',
    staticClosure:
      'Outdoor NIF conversion reflects Y/Z (determinant -1) and reverses winding; character/object conversion keeps determinant +1; E144 indoor transforms are presentation-only; canonical 499 adds 410 to 10 legacy layers, creating 3 new seams with 407/410 PNG/DDS mismatch ratios 2.35/2.47.',
    unresolvedQuestion:
      'Do live winding, culling, collision, lighting and presentation fit match the original client after all handedness and 499/410 composition changes?',
    acceptance:
      'Capture synchronized original/Web geometry, collision, lighting and pixels across all 11 canonical 499 layers, both determinants and the three new seams, then resolve all visual/collision mismatches.',
    artifactRefs: [
      'gayax-web/output/reverse-e183-zone49-complete-contract/reachability-and-orientation-audit.json',
      'gayax-web/output/reverse-e183-zone49-complete-contract/large-zone-composition.json',
    ],
  },
]);

function requireCondition(condition, code, message) {
  if (!condition) throw new E183Error(code, message);
}

function toPosix(value) {
  return value.split(path.sep).join('/');
}

function identityOfBuffer(relativePath, buffer) {
  return {
    path: toPosix(relativePath),
    bytes: buffer.length,
    sha256: sha256(buffer),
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
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    purpose,
  };
}

function validateRelativePinPath(relativePath) {
  requireCondition(
    typeof relativePath === 'string'
      && relativePath.length > 0
      && !path.isAbsolute(relativePath)
      && !relativePath.split(/[\\/]/u).includes('..'),
    'unsafe-input-pin-path',
    String(relativePath),
  );
}

function pinIdentity(pin) {
  return {
    id: pin.id,
    role: pin.role,
    evidenceGrade: pin.evidenceGrade,
    path: pin.path,
    bytes: pin.bytes,
    sha256: pin.sha256,
  };
}

function loadSnapshotPinBuffers(rootDirectory, pins) {
  const snapshotPins = pins.filter((pin) => pin.snapshotPath);
  if (snapshotPins.length === 0) {
    return { buffers: new Map(), metadata: null };
  }
  let snapshot;
  try {
    snapshot = loadHistoricalMapSourceSnapshot({ rootDirectory });
  } catch (error) {
    throw new E183Error(
      'input-pin-mismatch',
      `${error?.code ?? 'historical-snapshot-error'}: ${error?.message ?? String(error)}`,
    );
  }
  const entries = snapshot.getSources('e183');
  const buffers = new Map();
  for (const pin of snapshotPins) {
    validateRelativePinPath(pin.snapshotPath);
    const entry = entries.find((candidate) => (
      candidate.logicalPath === pin.path
    ));
    const expectedSnapshotPath = entry
      ? `${HISTORICAL_MAP_SOURCE_SNAPSHOT.fixtureRelativeRoot}/${entry.fixturePath}`
      : null;
    const matched = (
      entry
      && pin.snapshotPath === expectedSnapshotPath
      && pin.originCommit === entry.originCommit
      && pin.bytes === entry.bytes
      && pin.sha256 === entry.sha256
    );
    if (!matched) {
      throw new E183Error(
        'input-pin-mismatch',
        JSON.stringify({
          id: pin.id,
          path: pin.path,
          snapshotPath: pin.snapshotPath,
          expectedSnapshotPath,
          originCommit: pin.originCommit,
          expectedOriginCommit: entry?.originCommit ?? null,
          expectedBytes: pin.bytes,
          snapshotBytes: entry?.bytes ?? null,
          expectedSha256: pin.sha256,
          snapshotSha256: entry?.sha256 ?? null,
        }),
      );
    }
    buffers.set(pin.id, entry.buffer);
  }
  return { buffers, metadata: snapshot.manifestMetadata };
}

export function verifyPinnedFiles(
  rootDirectory = REPO_ROOT,
  pins = INPUT_PINS,
  { readFile = fs.readFileSync } = {},
) {
  const snapshotBuffers = loadSnapshotPinBuffers(rootDirectory, pins);
  const identities = [];
  const mismatches = [];
  for (const pin of pins) {
    validateRelativePinPath(pin.path);
    if (pin.snapshotPath) validateRelativePinPath(pin.snapshotPath);
    const absolutePath = path.resolve(rootDirectory, ...pin.path.split('/'));
    let buffer;
    try {
      buffer = snapshotBuffers.buffers.has(pin.id)
        ? snapshotBuffers.buffers.get(pin.id)
        : readFile(absolutePath);
    } catch (error) {
      mismatches.push({
        id: pin.id,
        path: pin.path,
        code: error?.code ?? 'read-failed',
      });
      continue;
    }
    const actualBytes = buffer.length;
    const actualSha256 = sha256(buffer);
    const identity = {
      id: pin.id,
      role: pin.role,
      evidenceGrade: pin.evidenceGrade,
      path: pin.path,
      expectedBytes: pin.bytes,
      expectedSha256: pin.sha256,
      bytes: actualBytes,
      sha256: actualSha256,
      matched: actualBytes === pin.bytes && actualSha256 === pin.sha256,
    };
    identities.push(identity);
    if (!identity.matched) mismatches.push(identity);
  }
  if (mismatches.length > 0) {
    throw new E183Error('input-pin-mismatch', JSON.stringify(mismatches));
  }
  return identities;
}

export function loadPinnedBufferSet(
  rootDirectory = REPO_ROOT,
  pins = INPUT_PINS,
) {
  const snapshotBuffers = loadSnapshotPinBuffers(rootDirectory, pins);
  const entries = [];
  const byId = {};
  for (const pin of pins) {
    validateRelativePinPath(pin.path);
    if (pin.snapshotPath) validateRelativePinPath(pin.snapshotPath);
    const absolutePath = path.resolve(rootDirectory, ...pin.path.split('/'));
    const buffer = snapshotBuffers.buffers.has(pin.id)
      ? snapshotBuffers.buffers.get(pin.id)
      : fs.readFileSync(absolutePath);
    const actualBytes = buffer.length;
    const actualSha256 = sha256(buffer);
    if (actualBytes !== pin.bytes || actualSha256 !== pin.sha256) {
      throw new E183Error(
        'input-pin-mismatch',
        JSON.stringify({
          id: pin.id,
          path: pin.path,
          expectedBytes: pin.bytes,
          expectedSha256: pin.sha256,
          bytes: actualBytes,
          sha256: actualSha256,
        }),
      );
    }
    const entry = {
      pin,
      buffer,
      identity: {
        id: pin.id,
        role: pin.role,
        evidenceGrade: pin.evidenceGrade,
        path: pin.path,
        bytes: actualBytes,
        sha256: actualSha256,
      },
    };
    entries.push(entry);
    byId[pin.id] = entry;
  }
  return {
    entries,
    byId,
    historicalSnapshotMetadata: snapshotBuffers.metadata,
  };
}

export const PE_TYPE_BITS = Object.freeze(new Map([
  [0, 0],
  [1, 2],
  [2, 6],
  [3, 4],
]));
export const CLIENT_POINT_TO_CHUNK_DIVISOR = 500;
export const CHUNK_GRID_ORIGIN = 1000;
export const CHUNK_WORLD_SIZE = 500;
export const AREA_PER_CHUNK = CHUNK_WORLD_SIZE * CHUNK_WORLD_SIZE;

export function worldPointToClientChunk(x, y) {
  return {
    chunkX: Math.floor(x / CLIENT_POINT_TO_CHUNK_DIVISOR) + CHUNK_GRID_ORIGIN,
    chunkY: Math.floor(y / CLIENT_POINT_TO_CHUNK_DIVISOR) + CHUNK_GRID_ORIGIN,
  };
}

export function parseClientZonesText(buffer) {
  const decoded = new TextDecoder('gbk')
    .decode(buffer)
    .replace(/^\uFEFF/u, '');
  const lines = decoded.split(/\r?\n/u);
  const records = [];
  let lineIndex = 0;
  while (lineIndex < lines.length) {
    if (!lines[lineIndex].trim()) {
      lineIndex += 1;
      continue;
    }
    const idLine = lines[lineIndex];
    if (!idLine.startsWith('#')) {
      throw new E183Error(
        'client-zones-parse-error',
        `line ${lineIndex + 1} is not #ZoneID`,
      );
    }
    const id = Number(idLine.slice(1));
    const name = lines[lineIndex + 1] ?? '';
    const flagLine = lines[lineIndex + 2] ?? '';
    const typeLine = lines[lineIndex + 3] ?? '';
    const coordinateFields = (lines[lineIndex + 4] ?? '').trim().split(/\s+/u);
    const sizeFields = (lines[lineIndex + 5] ?? '').trim().split(/\s+/u);
    const [xMin, yMin] = coordinateFields.map(Number);
    const [width, height] = sizeFields.map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    if (
      !Number.isInteger(id)
      || ![xMin, yMin, width, height].every(Number.isInteger)
      || !PE_TYPE_BITS.has(type)
    ) {
      throw new E183Error(
        'client-zones-parse-error',
        `record at line ${lineIndex + 1} failed`,
      );
    }
    const flags = (flagLine[0] === '1' ? 1 : 0)
      | (flagLine[2] === '1' ? 8 : 0);
    const typeBits = PE_TYPE_BITS.get(type);
    const runtimeFlags = flags | typeBits;
    records.push({
      order: records.length,
      orderOneBased: records.length + 1,
      sourceLineOneBased: lineIndex + 1,
      id,
      zoneId: String(id),
      name,
      flagLine,
      typeLine,
      flags,
      typeBits,
      type,
      runtimeFlags,
      selectorEligible: (runtimeFlags & 2) !== 0,
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: xMin + width,
      yMaxExclusive: yMin + height,
      zeroArea: width === 0 || height === 0,
    });
    lineIndex += 6;
  }
  return records;
}

export function parseIndoorText(buffer) {
  const decoded = new TextDecoder('gbk')
    .decode(buffer)
    .replace(/^\uFEFF/u, '');
  const lines = decoded.split(/\r?\n/u).filter((line) => line.trim());
  const rows = lines.map((line, index) => {
    const fields = line.trim().split(/\s+/u).map(Number);
    if (fields.length !== 6 || fields.some((value) => !Number.isFinite(value))) {
      throw new E183Error(
        'indoor-table-parse-error',
        `line ${index + 1}: ${line}`,
      );
    }
    return {
      lineNumber: index + 1,
      rawFields: fields,
      zoneId: String(fields[0]),
      minX: fields[1],
      minY: fields[2],
      maxX: fields[3],
      maxY: fields[4],
      sixthField: fields[5],
    };
  });
  return {
    rows,
    rowCount: rows.length,
    zoneIds: rows.map((row) => row.zoneId),
  };
}

function rowsByZone(records) {
  return new Map(records.map((record) => [record.id, record]));
}

function decodeEnumLabel(column, value) {
  return column?.intervalLabels?.[value - 1] ?? null;
}

export function normalizeZoneDataRows(table) {
  const physical = table.rows.map((row, index) => ({
    zoneId: row.ZoneID,
    gameId: row.GameID,
    name: row.Name,
    shortName: row.ShortName,
    modeRaw: row.Mode,
    mode: decodeEnumLabel(
      table.columns.find((column) => column.name === 'Mode'),
      row.Mode,
    ),
    typeMask: row.Type,
    typeLabels: table.columns
      .find((column) => column.name === 'Type')
      .intervalLabels.filter((_, bit) => (row.Type & (1 << bit)) !== 0),
    nationRaw: row.Nation,
    nation: decodeEnumLabel(
      table.columns.find((column) => column.name === 'Nation'),
      row.Nation,
    ),
    isBelong: row.is_belong,
    bounds: {
      minX: row.x_min,
      minY: row.y_min,
      maxX: row.x_max,
      maxY: row.y_max,
      width: row.x_max - row.x_min,
      height: row.y_max - row.y_min,
      area: (row.x_max - row.x_min) * (row.y_max - row.y_min),
    },
    origin: {
      x: row.x_org,
      y: row.y_org,
      z: row.z_org,
    },
    physicalIndex: index,
    physicalRowOneBased: index + 1,
  }));
  const runtime = [...physical]
    .sort((left, right) => left.zoneId - right.zoneId)
    .map((row, index) => ({
      ...row,
      runtimeIndex: index,
      runtimeRowOneBased: index + 1,
    }));
  return { physical, runtime };
}

function splitBounds(row) {
  if (row.bounds) return row.bounds;
  return {
    minX: row.x_min,
    minY: row.y_min,
    maxX: row.x_max,
    maxY: row.y_max,
  };
}

function splitZoneId(row) {
  return row.zoneId ?? row.ZoneID;
}

export function isCombinedZone(zoneId) {
  const numericZoneId = Number(zoneId);
  return Number.isInteger(numericZoneId)
    && numericZoneId > 0
    && numericZoneId % 100 > 89;
}

export function resolveServerSplitZoneId(rows, currentZoneId, x, y) {
  const numericCurrentZoneId = Number(currentZoneId);
  if (
    !Number.isInteger(numericCurrentZoneId)
    || numericCurrentZoneId <= 0
    || !Number.isFinite(x)
    || !Number.isFinite(y)
  ) {
    return numericCurrentZoneId;
  }
  const floor = numericCurrentZoneId - (numericCurrentZoneId % 100);
  for (const row of rows) {
    const candidateZoneId = splitZoneId(row);
    if (candidateZoneId >= numericCurrentZoneId || candidateZoneId < floor) continue;
    const bounds = splitBounds(row);
    if (
      x >= bounds.minX
      && x <= bounds.maxX
      && y >= bounds.minY
      && y <= bounds.maxY
    ) {
      return candidateZoneId;
    }
  }
  return numericCurrentZoneId;
}

export function resolveWebActiveSplitZoneId(
  rows,
  currentZoneId,
  x,
  y,
  activeZoneIds = ACTIVE_ZONE_IDS,
) {
  const numericCurrentZoneId = Number(currentZoneId);
  if (
    !Number.isInteger(numericCurrentZoneId)
    || numericCurrentZoneId <= 0
    || !Number.isFinite(x)
    || !Number.isFinite(y)
  ) {
    return numericCurrentZoneId;
  }
  const activeSet = activeZoneIds instanceof Set
    ? activeZoneIds
    : new Set([...activeZoneIds].map(Number));
  const floor = numericCurrentZoneId - (numericCurrentZoneId % 100);
  for (const row of rows) {
    const candidateZoneId = splitZoneId(row);
    if (!activeSet.has(candidateZoneId)) continue;
    if (candidateZoneId >= numericCurrentZoneId || candidateZoneId < floor) continue;
    const bounds = splitBounds(row);
    if (
      x >= bounds.minX
      && x <= bounds.maxX
      && y >= bounds.minY
      && y <= bounds.maxY
    ) {
      return candidateZoneId;
    }
  }
  return numericCurrentZoneId;
}

export function getPlayerSplitZoneId(rows, currentZoneId, x, y) {
  return isCombinedZone(currentZoneId)
    ? resolveServerSplitZoneId(rows, currentZoneId, x, y)
    : Number(currentZoneId);
}

export function resolveServerPositionZoneId(rows, currentZoneId, x, y) {
  const current = rows.find((row) => splitZoneId(row) === currentZoneId);
  if ((current?.typeMask ?? current?.type ?? 0) !== 0) return currentZoneId;
  const currentBucket = Math.trunc(currentZoneId / 100);
  for (const row of rows) {
    const candidateZoneId = splitZoneId(row);
    if (Math.trunc(candidateZoneId / 100) !== currentBucket) continue;
    if (candidateZoneId % 100 === 99) continue;
    const bounds = splitBounds(row);
    if (
      x >= bounds.minX
      && x <= bounds.maxX
      && y >= bounds.minY
      && y <= bounds.maxY
    ) {
      return candidateZoneId;
    }
  }
  return currentZoneId;
}

export function resolveClientSelectorZoneId(records, chunkX, chunkY) {
  for (const record of records) {
    if ((record.runtimeFlags & 2) === 0) continue;
    if (
      chunkX >= record.xMin
      && chunkX < record.xMaxExclusive
      && chunkY >= record.yMin
      && chunkY < record.yMaxExclusive
    ) {
      return record.id;
    }
  }
  return 0;
}

function familyParentForZone(zoneId) {
  const numericId = Number(zoneId);
  if (numericId === 1) return 199;
  if (numericId === 107) return 599;
  if (numericId >= 100 && numericId <= 599) {
    const prefix = Math.trunc(numericId / 100);
    if (prefix >= 1 && prefix <= 5) return prefix * 100 + 99;
  }
  return null;
}

function zoneClassName(zoneId) {
  if (ACTIVE_ZONE_IDS.includes(zoneId)) return 'active';
  if (LEGACY_SPLIT_ZONE_IDS.includes(zoneId)) return 'legacy-split';
  if (SHADOW_ZONE_IDS.includes(zoneId)) return 'server-only-shadow';
  if (PLACEHOLDER_ZONE_IDS.includes(zoneId)) return 'client-name-only-placeholder';
  return 'unclassified';
}

function activeRole(zoneId) {
  if (PARENT_ZONE_IDS.includes(zoneId)) return 'active-parent';
  if (ACTIVE_STANDALONE_ZONE_IDS.includes(zoneId)) return 'active-standalone';
  if (ACTIVE_INTERIOR_ZONE_IDS.includes(zoneId)) return 'active-interior';
  return null;
}

function mappedClientRectFromZoneData(row) {
  if (!row) return null;
  const xMin = row.bounds.minX / CLIENT_POINT_TO_CHUNK_DIVISOR + CHUNK_GRID_ORIGIN;
  const yMin = row.bounds.minY / CLIENT_POINT_TO_CHUNK_DIVISOR + CHUNK_GRID_ORIGIN;
  const xMax = row.bounds.maxX / CLIENT_POINT_TO_CHUNK_DIVISOR + CHUNK_GRID_ORIGIN;
  const yMax = row.bounds.maxY / CLIENT_POINT_TO_CHUNK_DIVISOR + CHUNK_GRID_ORIGIN;
  return {
    xMin,
    yMin,
    width: xMax - xMin,
    height: yMax - yMin,
    xMaxExclusive: xMax,
    yMaxExclusive: yMax,
  };
}

function normalizeName(name) {
  return name.toLowerCase();
}

export function buildResourceCatalog(infoBuffer, etcBuffer) {
  const info = readGrsIndex(infoBuffer);
  const etc = readGrsIndex(etcBuffer);
  const infoEntries = info.entries.map((entry) => ({
    name: entry.name,
    normalizedName: normalizeName(entry.name),
    bytes: entry.size,
    storedBytes: entry.storedSize,
    offset: entry.offset,
    timestamp: entry.timestamp,
  }));
  const etcEntries = etc.entries.map((entry) => ({
    name: entry.name,
    normalizedName: normalizeName(entry.name),
    bytes: entry.size,
    storedBytes: entry.storedSize,
    offset: entry.offset,
    timestamp: entry.timestamp,
  }));
  const tobEntries = infoEntries.filter((entry) => /^\/z\d+\.tob$/u.test(entry.normalizedName));
  const mainNifEntries = etcEntries.filter((entry) => /^\/z\d+\.nif$/u.test(entry.normalizedName));
  const auxiliaryNifEntries = etcEntries.filter((entry) => /^\/v.+\.nif$/u.test(entry.normalizedName));
  const rawEntries = etcEntries.filter((entry) => /^\/v.+\.raw$/u.test(entry.normalizedName));
  const worldNifEntries = etcEntries.filter((entry) => /^\/w\d+\.nif$/u.test(entry.normalizedName));
  const waterNifEntries = etcEntries.filter((entry) => ['/el_water.nif', '/sea_all.nif'].includes(entry.normalizedName));
  const v420 = etc.entries.find((entry) => entry.name === '/v420.raw');
  if (!v420) throw new E183Error('v420-raw-missing', 'etc.grs lacks /v420.raw');
  const v420Raw = decodeGrsResource(etcBuffer, etc, v420);
  return {
    info: {
      entryCount: infoEntries.length,
      tobCount: tobEntries.length,
      tobZoneIds: tobEntries
        .map((entry) => Number(/^\/z(\d+)\.tob$/u.exec(entry.normalizedName)[1]))
        .sort((left, right) => left - right),
      entries: infoEntries,
    },
    etc: {
      entryCount: etcEntries.length,
      mainNifCount: mainNifEntries.length,
      auxiliaryNifCount: auxiliaryNifEntries.length,
      rawCount: rawEntries.length,
      worldNifCount: worldNifEntries.length,
      waterNifCount: waterNifEntries.length,
      mainNifZoneIds: mainNifEntries
        .map((entry) => Number(/^\/z(\d+)\.nif$/u.exec(entry.normalizedName)[1]))
        .sort((left, right) => left - right),
      auxiliaryNifNames: auxiliaryNifEntries.map((entry) => entry.name),
      rawNames: rawEntries.map((entry) => entry.name),
      worldNifNames: worldNifEntries.map((entry) => entry.name),
      waterNifNames: waterNifEntries.map((entry) => entry.name),
      entries: etcEntries,
    },
    nameSets: {
      tob: new Set(tobEntries.map((entry) => entry.normalizedName)),
      mainNif: new Set(mainNifEntries.map((entry) => entry.normalizedName)),
      auxiliaryNif: new Set(auxiliaryNifEntries.map((entry) => entry.normalizedName)),
      raw: new Set(rawEntries.map((entry) => entry.normalizedName)),
    },
    v420Raw: {
      entryName: v420.name,
      bytes: v420Raw.length,
      sha256: sha256(v420Raw),
    },
    v420Decoded: v420Raw,
  };
}

export function extractSourceAnchors(pinned) {
  return Object.entries(SOURCE_ANCHOR_SPECS).map(([pinId, specs]) => {
    const entry = pinned.byId[pinId];
    const text = entry.buffer.toString('utf8');
    const lines = text.split(/\r?\n/u);
    const anchors = specs.map(([id, needle]) => {
      const index = lines.findIndex((line) => line.includes(needle));
      if (index < 0) {
        throw new E183Error(
          'source-anchor-missing',
          `${entry.pin.path}: ${id}`,
        );
      }
      return {
        id,
        line: index + 1,
        text: lines[index],
      };
    });
    return {
      id: pinId,
      path: entry.pin.path,
      bytes: entry.buffer.length,
      sha256: sha256(entry.buffer),
      anchors,
    };
  });
}

function buildDirectedGraph(nodes, rows) {
  const sortedNodes = [...new Set(nodes)].sort((left, right) => left - right);
  const nodeSet = new Set(sortedNodes);
  const outgoing = new Map(sortedNodes.map((node) => [node, new Set()]));
  const undirected = new Map(sortedNodes.map((node) => [node, new Set()]));
  for (const row of rows) {
    if (!nodeSet.has(row.ZoneID) || !nodeSet.has(row.ToZoneID)) continue;
    outgoing.get(row.ZoneID).add(row.ToZoneID);
    undirected.get(row.ZoneID).add(row.ToZoneID);
    undirected.get(row.ToZoneID).add(row.ZoneID);
  }
  const visited = new Set();
  const components = [];
  for (const start of sortedNodes) {
    if (visited.has(start)) continue;
    const queue = [start];
    const component = [];
    visited.add(start);
    while (queue.length > 0) {
      const current = queue.shift();
      component.push(current);
      for (const neighbor of [...undirected.get(current)].sort((left, right) => left - right)) {
        if (visited.has(neighbor)) continue;
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
    components.push(component.sort((left, right) => left - right));
  }
  return { nodes: sortedNodes, outgoing, undirected, components };
}

function directedReachable(graph, start) {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const neighbor of [...(graph.outgoing.get(current) ?? [])].sort((left, right) => left - right)) {
      if (seen.has(neighbor)) continue;
      seen.add(neighbor);
      queue.push(neighbor);
    }
  }
  return [...seen].sort((left, right) => left - right);
}

function countBy(rows, selector) {
  const counts = new Map();
  for (const row of rows) {
    const key = selector(row);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function sampledAreaPartition(rows, currentZoneId, bounds, activeOnly = false) {
  const firstGridCenter = (minimum) => (
    Math.ceil((minimum - CHUNK_WORLD_SIZE / 2) / CHUNK_WORLD_SIZE)
    * CHUNK_WORLD_SIZE
    + CHUNK_WORLD_SIZE / 2
  );
  const counts = new Map();
  let totalCells = 0;
  for (
    let y = firstGridCenter(bounds.minY);
    y < bounds.maxY;
    y += CHUNK_WORLD_SIZE
  ) {
    for (
      let x = firstGridCenter(bounds.minX);
      x < bounds.maxX;
      x += CHUNK_WORLD_SIZE
    ) {
      const resolved = activeOnly
        ? resolveWebActiveSplitZoneId(rows, currentZoneId, x, y)
        : resolveServerSplitZoneId(rows, currentZoneId, x, y);
      counts.set(resolved, (counts.get(resolved) ?? 0) + 1);
      totalCells += 1;
    }
  }
  return {
    totalCells,
    totalArea: totalCells * AREA_PER_CHUNK,
    cellArea: AREA_PER_CHUNK,
    counts: Object.fromEntries(
      [...counts.entries()].sort(([left], [right]) => Number(left) - Number(right)),
    ),
    areas: Object.fromEntries(
      [...counts.entries()]
        .sort(([left], [right]) => Number(left) - Number(right))
        .map(([zoneId, count]) => [zoneId, count * AREA_PER_CHUNK]),
    ),
  };
}

export function buildSplitResolverComparison({
  clientRecords,
  zoneDataRuntime,
}) {
  const runtimeById = new Map(
    zoneDataRuntime.map((row) => [row.zoneId, row]),
  );
  const rows = clientRecords.map((record) => {
    const familyParentZoneId = familyParentForZone(record.id);
    const zoneData = runtimeById.get(record.id) ?? null;
    if (!familyParentZoneId || !zoneData) {
      return {
        zoneId: record.id,
        familyParentZoneId,
        center: null,
        originalFullSplit: null,
        webActiveSplit: null,
        parity: null,
        divergenceKind: 'not-applicable',
      };
    }
    const center = {
      x: (zoneData.bounds.minX + zoneData.bounds.maxX) / 2,
      y: (zoneData.bounds.minY + zoneData.bounds.maxY) / 2,
    };
    const originalFullSplit = resolveServerSplitZoneId(
      zoneDataRuntime,
      familyParentZoneId,
      center.x,
      center.y,
    );
    const webActiveSplit = resolveWebActiveSplitZoneId(
      zoneDataRuntime,
      familyParentZoneId,
      center.x,
      center.y,
    );
    let divergenceKind = 'other';
    if (originalFullSplit === webActiveSplit) {
      divergenceKind = 'parity';
    } else if (webActiveSplit === familyParentZoneId) {
      divergenceKind = 'active-only-falls-back-to-family-parent';
    } else if (ACTIVE_ZONE_IDS.includes(webActiveSplit)) {
      divergenceKind = 'active-only-selects-active-candidate';
    }
    return {
      zoneId: record.id,
      familyParentZoneId,
      center,
      originalFullSplit,
      webActiveSplit,
      parity: originalFullSplit === webActiveSplit,
      divergenceKind,
    };
  });
  const comparable = rows.filter((row) => row.parity !== null);
  const parity = comparable.filter((row) => row.parity);
  const divergent = comparable.filter((row) => !row.parity);
  const parentFallback = divergent.filter(
    (row) => row.divergenceKind === 'active-only-falls-back-to-family-parent',
  );
  const activeCandidate = divergent.filter(
    (row) => row.divergenceKind === 'active-only-selects-active-candidate',
  );
  return {
    rule:
      'Compare full ZoneData original split resolution at each bounds-bearing row center against current Web active-only split resolution from its family parent.',
    originalCandidateTableRows: zoneDataRuntime.length,
    currentWebAdmittedCandidateRows: zoneDataRuntime.filter((row) => (
      ACTIVE_ZONE_IDS.includes(row.zoneId)
    )).length,
    currentWebExcludedCandidateRows: zoneDataRuntime.filter((row) => (
      !ACTIVE_ZONE_IDS.includes(row.zoneId)
    )).length,
    currentWebExcludedLegacySplitRows: zoneDataRuntime.filter((row) => (
      LEGACY_SPLIT_ZONE_IDS.includes(row.zoneId)
    )).length,
    comparedRowCount: comparable.length,
    notApplicableRowCount: rows.length - comparable.length,
    notApplicableZoneIds: rows
      .filter((row) => row.parity === null)
      .map((row) => row.zoneId),
    parityRowCount: parity.length,
    divergentRowCount: divergent.length,
    parityZoneIds: parity.map((row) => row.zoneId),
    parentFallbackRowCount: parentFallback.length,
    parentFallbackZoneIds: parentFallback.map((row) => row.zoneId),
    activeCandidateRowCount: activeCandidate.length,
    activeCandidateZoneIds: activeCandidate.map((row) => row.zoneId),
    otherDivergentRowCount: divergent.length - parentFallback.length - activeCandidate.length,
    divergenceKindCounts: countBy(rows, (row) => row.divergenceKind),
    rows,
  };
}

function selectorRegionCounts(clientRecords, rect) {
  const counts = new Map();
  for (let y = rect.yMin; y < rect.yMaxExclusive; y += 1) {
    for (let x = rect.xMin; x < rect.xMaxExclusive; x += 1) {
      const resolved = resolveClientSelectorZoneId(clientRecords, x, y);
      counts.set(resolved, (counts.get(resolved) ?? 0) + 1);
    }
  }
  return Object.fromEntries(
    [...counts.entries()]
      .sort(([left], [right]) => Number(left) - Number(right)),
  );
}

export function buildSelectorFixtures(clientRecords, zoneDataRuntime) {
  const definitions = [
    ['499.center410', 499, 12500, 27500, 'full-410-web-410-parity'],
    ['499.lowerBand400Shadow', 499, 12500, 24000, 'full-400-web-499-divergence'],
    ['499.inclusiveBoundary400V410', 499, 10000, 25000, 'full-400-web-410-divergence'],
    ['199.legacy100Shadow', 199, -3106.775, 45837.602, 'full-100-web-199-divergence'],
    ['199.legacy101VActive121', 199, -7418.125, 46131, 'full-101-web-121-divergence'],
    ['599.legacy500Shadow', 599, -15000, 3000, 'full-500-web-599-divergence'],
    ['599.active520OutsideParity', 599, -9999, 3000, 'full-520-web-520-parity'],
  ];
  return definitions.map(([id, currentZoneId, x, y, note]) => {
    const chunk = worldPointToClientChunk(x, y);
    return {
      id,
      currentZoneId,
      x,
      y,
      clientChunk: chunk,
      originalFullSplit: resolveServerSplitZoneId(
        zoneDataRuntime,
        currentZoneId,
        x,
        y,
      ),
      webActiveSplit: resolveWebActiveSplitZoneId(
        zoneDataRuntime,
        currentZoneId,
        x,
        y,
      ),
      clientSelectorZoneId: resolveClientSelectorZoneId(
        clientRecords,
        chunk.chunkX,
        chunk.chunkY,
      ),
      note,
    };
  });
}

export function buildLargeZoneFamilies(clientRecords, zoneDataRuntime) {
  const runtimeById = new Map(zoneDataRuntime.map((row) => [row.zoneId, row]));
  const clientById = new Map(clientRecords.map((row) => [row.id, row]));
  return PARENT_ZONE_IDS.map((parentZoneId) => {
    const parent = runtimeById.get(parentZoneId);
    const memberIds = clientRecords
      .filter((record) => familyParentForZone(record.id) === parentZoneId)
      .map((record) => record.id);
    const withinParent = sampledAreaPartition(
      zoneDataRuntime,
      parentZoneId,
      parent.bounds,
    );
    const candidateAudit = memberIds.map((zoneId) => {
      const row = runtimeById.get(zoneId);
      if (!row) return { zoneId, zoneDataPresent: false };
      const ownership = sampledAreaPartition(
        zoneDataRuntime,
        parentZoneId,
        row.bounds,
      );
      const ownArea = ownership.areas[zoneId] ?? 0;
      let ownInsideParentCells = 0;
      const firstGridCenter = (minimum) => (
        Math.ceil((minimum - CHUNK_WORLD_SIZE / 2) / CHUNK_WORLD_SIZE)
        * CHUNK_WORLD_SIZE
        + CHUNK_WORLD_SIZE / 2
      );
      for (
        let y = firstGridCenter(row.bounds.minY);
        y < row.bounds.maxY;
        y += CHUNK_WORLD_SIZE
      ) {
        for (
          let x = firstGridCenter(row.bounds.minX);
          x < row.bounds.maxX;
          x += CHUNK_WORLD_SIZE
        ) {
          const inside = x > parent.bounds.minX && x < parent.bounds.maxX
            && y > parent.bounds.minY && y < parent.bounds.maxY;
          if (
            inside
            && resolveServerSplitZoneId(zoneDataRuntime, parentZoneId, x, y) === zoneId
          ) {
            ownInsideParentCells += 1;
          }
        }
      }
      const geometricOverlap = {
        width: Math.max(
          0,
          Math.min(row.bounds.maxX, parent.bounds.maxX)
            - Math.max(row.bounds.minX, parent.bounds.minX),
        ),
        height: Math.max(
          0,
          Math.min(row.bounds.maxY, parent.bounds.maxY)
            - Math.max(row.bounds.minY, parent.bounds.minY),
        ),
      };
      return {
        zoneId,
        classification: zoneClassName(zoneId),
        bounds: row.bounds,
        candidateBoundsArea: row.bounds.area,
        geometricOverlapWithParentArea:
          geometricOverlap.width * geometricOverlap.height,
        winningOwnArea: ownArea,
        winningOwnAreaInsideParent: ownInsideParentCells * AREA_PER_CHUNK,
        winningOwnAreaOutsideParent:
          ownArea - ownInsideParentCells * AREA_PER_CHUNK,
        winnerAreaDistribution: ownership.areas,
      };
    });
    const legacyMemberIds = memberIds.filter((id) => (
      LEGACY_SPLIT_ZONE_IDS.includes(id)
    ));
    const activeMemberIds = memberIds.filter((id) => ACTIVE_ZONE_IDS.includes(id));
    return {
      parentZoneId,
      parentZoneName: clientById.get(parentZoneId)?.name ?? null,
      parentBounds: parent.bounds,
      parentArea: parent.bounds.area,
      familyMemberZoneIds: memberIds,
      legacyMemberZoneIds: legacyMemberIds,
      activeMemberZoneIds: activeMemberIds,
      withinParentSplitPartition: withinParent,
      candidateOwnershipAudit: candidateAudit,
    };
  });
}

export function buildSpawnSummary(spawnRows, clientById) {
  const countsByZone = new Map();
  for (const row of spawnRows) {
    countsByZone.set(row.ZoneID, (countsByZone.get(row.ZoneID) ?? 0) + 1);
  }
  const count = (zoneId) => countsByZone.get(zoneId) ?? 0;
  const activeCounts = Object.fromEntries(
    ACTIVE_ZONE_IDS.map((zoneId) => [zoneId, count(zoneId)]),
  );
  const legacyCounts = Object.fromEntries(
    LEGACY_SPLIT_ZONE_IDS.map((zoneId) => [zoneId, count(zoneId)]),
  );
  const activeTotal = Object.values(activeCounts)
    .reduce((total, value) => total + value, 0);
  const legacyTotal = Object.values(legacyCounts)
    .reduce((total, value) => total + value, 0);
  const familyRows = PARENT_ZONE_IDS.map((parentZoneId) => {
    const legacyIds = LEGACY_SPLIT_ZONE_IDS.filter((zoneId) => (
      Math.trunc(zoneId / 100) === Math.trunc(parentZoneId / 100)
    ));
    const parentCount = count(parentZoneId);
    const legacySum = legacyIds.reduce((total, zoneId) => total + count(zoneId), 0);
    return {
      parentZoneId,
      parentName: clientById.get(parentZoneId)?.name ?? null,
      parentRawSpawnCount: parentCount,
      legacyRows: legacyIds.map((zoneId) => ({
        zoneId,
        spawnGroupCount: count(zoneId),
      })),
      legacySum,
      legacyMinusParent: legacySum - parentCount,
      modernFamilyTotal: parentCount + legacySum,
    };
  });
  return {
    totalRows: spawnRows.length,
    activeTotal,
    legacyTotal,
    activeCounts,
    legacyCounts,
    familyRows,
    eventIdNonZeroRows: spawnRows.filter((row) => row.EventID !== 0).length,
    allEventIdZero: spawnRows.every((row) => row.EventID === 0),
    types: countBy(spawnRows, (row) => row.type),
    shadowAndPlaceholderCounts: {
      420: count(420),
      1: count(1),
      107: count(107),
    },
  };
}

function compareHeightGrids({
  leftName,
  leftBuffer,
  leftAt,
  rightName,
  rightBuffer,
  rightAt,
  width,
  height,
}) {
  let exactCount = 0;
  let differingCount = 0;
  let serverMinusClientSignedSum = 0;
  let absoluteDifferenceSum = 0;
  let minAbsoluteDifference = null;
  let maxAbsoluteDifference = 0;
  let serverGreaterClientCount = 0;
  let clientGreaterServerCount = 0;
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      const serverValue = leftAt(row, column);
      const clientValue = rightAt(row, column);
      const difference = serverValue - clientValue;
      if (difference === 0) {
        exactCount += 1;
        continue;
      }
      differingCount += 1;
      serverMinusClientSignedSum += difference;
      const absoluteDifference = Math.abs(difference);
      absoluteDifferenceSum += absoluteDifference;
      minAbsoluteDifference = minAbsoluteDifference === null
        ? absoluteDifference
        : Math.min(minAbsoluteDifference, absoluteDifference);
      maxAbsoluteDifference = Math.max(maxAbsoluteDifference, absoluteDifference);
      if (serverValue > clientValue) serverGreaterClientCount += 1;
      else clientGreaterServerCount += 1;
    }
  }
  const totalSamples = width * height;
  return {
    leftName,
    rightName,
    leftBytes: leftBuffer.length,
    rightBytes: rightBuffer.length,
    width,
    height,
    totalSamples,
    exactCount,
    differingCount,
    serverMinusClientSignedSum,
    absoluteDifferenceSum,
    meanAbsoluteDifferenceAllSamples: roundTo(
      absoluteDifferenceSum / totalSamples,
      12,
    ),
    meanAbsoluteDifferenceDifferingSamples: roundTo(
      absoluteDifferenceSum / differingCount,
      12,
    ),
    minAbsoluteDifference,
    maxAbsoluteDifference,
    serverGreaterClientCount,
    clientGreaterServerCount,
  };
}

export function buildHeightAudit({
  server410Buffer,
  client410Buffer,
  server499Buffer,
  v420Decoded,
}) {
  const width410 = 641;
  const height410 = 641;
  const clientAt = (row, column) =>
    client410Buffer.readUInt16LE((row * width410 + column) * 2);
  const serverAt = (row, column) =>
    server410Buffer.readUInt16LE((row * width410 + column) * 2);
  const v420At = (row, column) =>
    v420Decoded.readUInt16LE((row * width410 + column) * 2);
  const edgeDifferingColumns = [];
  for (let column = 0; column < width410; column += 1) {
    if (serverAt(height410 - 1, column) !== clientAt(0, column)) {
      edgeDifferingColumns.push(column);
    }
  }
  const serverRow0ClientRow640Exact = Array.from(
    { length: width410 },
    (_, column) => serverAt(0, column) === clientAt(height410 - 1, column),
  ).filter(Boolean).length;
  const edgeComparison = compareHeightGrids({
    leftName: 'server-height410-row640',
    leftBuffer: server410Buffer,
    leftAt: (_, column) => serverAt(height410 - 1, column),
    rightName: 'client-z410-row0',
    rightBuffer: client410Buffer,
    rightAt: (_, column) => clientAt(0, column),
    width: width410,
    height: 1,
  });
  const rowFlippedComparison = compareHeightGrids({
    leftName: 'server-height410-natural',
    leftBuffer: server410Buffer,
    leftAt: serverAt,
    rightName: 'client-z410-row-flipped',
    rightBuffer: client410Buffer,
    rightAt: (row, column) => clientAt(height410 - 1 - row, column),
    width: width410,
    height: height410,
  });
  const unflippedComparison = compareHeightGrids({
    leftName: 'server-height410-natural',
    leftBuffer: server410Buffer,
    leftAt: serverAt,
    rightName: 'client-z410-natural',
    rightBuffer: client410Buffer,
    rightAt: clientAt,
    width: width410,
    height: height410,
  });
  const v420ServerComparison = compareHeightGrids({
    leftName: 'server-height410',
    leftBuffer: server410Buffer,
    leftAt: serverAt,
    rightName: 'archive-v420-raw',
    rightBuffer: v420Decoded,
    rightAt: v420At,
    width: width410,
    height: height410,
  });
  const v420ClientComparison = compareHeightGrids({
    leftName: 'client-z410',
    leftBuffer: client410Buffer,
    leftAt: clientAt,
    rightName: 'archive-v420-raw',
    rightBuffer: v420Decoded,
    rightAt: v420At,
    width: width410,
    height: height410,
  });
  const width499 = 3201;
  const height499 = 2817;
  const offset0Exact = [];
  const offset1280Exact = [];
  for (let column = 0; column < width410; column += 1) {
    const sliceValue = server499Buffer.readUInt16LE(
      (1280 * width499 + column) * 2,
    );
    offset0Exact.push(sliceValue === serverAt(height410 - 1, column));
    const shiftedValue = server499Buffer.readUInt16LE(
      (1280 * width499 + 1280 + column) * 2,
    );
    offset1280Exact.push(shiftedValue === serverAt(height410 - 1, column));
  }
  return {
    formats: {
      height410: {
        width: width410,
        height: height410,
        sampleType: 'uint16le',
        serverBytes: server410Buffer.length,
        serverSha256: sha256(server410Buffer),
        clientBytes: client410Buffer.length,
        clientSha256: sha256(client410Buffer),
      },
      height499: {
        width: width499,
        height: height499,
        sampleType: 'uint16le',
        serverBytes: server499Buffer.length,
        serverSha256: sha256(server499Buffer),
      },
      v420Raw: {
        width: width410,
        height: height410,
        sampleType: 'uint16le',
        bytes: v420Decoded.length,
        sha256: sha256(v420Decoded),
      },
    },
    edgeRowServer640Client0: {
      ...edgeComparison,
      differingColumnMin: edgeDifferingColumns[0] ?? null,
      differingColumnMax: edgeDifferingColumns.at(-1) ?? null,
      differingColumns: edgeDifferingColumns,
    },
    serverRow0ClientRow640ExactCount: serverRow0ClientRow640Exact,
    serverNaturalClientRowFlipped: rowFlippedComparison,
    serverNaturalClientNatural: unflippedComparison,
    v420RawVsServer410Uint16: v420ServerComparison,
    v420RawVsClient410Uint16: v420ClientComparison,
    zone499SliceAgainstServer410Row640: {
      server499Row: 1280,
      columnRange: {
        startInclusive: 1280,
        endInclusive: 1920,
        width: 641,
      },
      offset1280ExactCount: offset1280Exact.filter(Boolean).length,
      offset0ExactCount: offset0Exact.filter(Boolean).length,
      rowLength: 641,
    },
    interpretation: {
      rowOrder:
        'server Row 0 corresponds to client Row 640 exactly; server Row 640 is shifted relative to client Row 0.',
      yDownAlignment:
        'Row-flipped comparison matches 404,694 of 410,881 samples; unflipped matches only 223,539.',
      ownershipOf420:
        'Archive /v420.raw has 0/410,881 equal uint16 samples against either Zone 410 grid; its terrain ownership remains open.',
      residualId: 'E183-R07',
    },
  };
}

function resourceForZone(resources, zoneId) {
  return {
    tobEntryName: `/z${zoneId}.tob`,
    tobPresent: resources.nameSets.tob.has(`/z${zoneId}.tob`),
    mainNifEntryName: `/z${zoneId}.NIF`,
    mainNifPresent: resources.nameSets.mainNif.has(`/z${zoneId}.nif`),
    auxiliaryNifEntryName: `/v${zoneId}.NIF`,
    auxiliaryNifPresent: resources.nameSets.auxiliaryNif.has(`/v${zoneId}.nif`),
    rawEntryName: `/v${zoneId}.raw`,
    rawPresent: resources.nameSets.raw.has(`/v${zoneId}.raw`),
  };
}

export function buildPortalAnalysis({ pinned, table, content }) {
  const myd = pinned.byId['table-Portal-myd'].buffer;
  const consumedStarterIds = [10101, 20101, 30101];
  const contentById = new Map(content.portals.map((portal) => [portal.id, portal]));
  const rows = table.rows.map((row, index) => {
    const contentRow = contentById.get(row.portalID) ?? null;
    const activeDestination = ACTIVE_ZONE_IDS.includes(row.zoneID);
    const consumed = activeDestination || consumedStarterIds.includes(row.portalID);
    const rawRecord = myd.subarray(
      index * table.recordLength,
      (index + 1) * table.recordLength,
    );
    return {
      physicalIndex: index,
      physicalRowOneBased: index + 1,
      recordSha256: sha256(rawRecord),
      portalId: row.portalID,
      nameId: row.name,
      portalName: contentRow?.name ?? null,
      destinationZoneId: row.zoneID,
      contentArchiveMatched:
        Boolean(contentRow)
        && contentRow.zoneId === row.zoneID
        && contentRow.x === row.x
        && contentRow.y === row.y
        && contentRow.z === row.z,
      x: row.x,
      y: row.y,
      z: row.z,
      radius: row.radius,
      area: row.area,
      activeDestination,
      destinationClassification: zoneClassName(row.zoneID),
      consumedByCurrentWeb: consumed,
      consumedBy: activeDestination
        ? 'travel-network-node'
        : consumed
          ? 'starter-village-anchor'
          : null,
      semantics: 'destination-anchor-not-source-zone',
      runtimeTriggerClosed: false,
    };
  });
  const destinationZoneIds = [...new Set(rows.map((row) => row.destinationZoneId))]
    .sort((left, right) => left - right);
  return {
    rawRowCount: rows.length,
    uniquePortalIdCount: new Set(rows.map((row) => row.portalId)).size,
    destinationZoneCount: destinationZoneIds.length,
    destinationZoneIds,
    activeDestinationRowCount: rows.filter((row) => row.activeDestination).length,
    activeDestinationPortalIds: rows
      .filter((row) => row.activeDestination)
      .map((row) => row.portalId),
    legacyDestinationRowCount: rows.filter((row) => !row.activeDestination).length,
    consumedStarterPortalIds: consumedStarterIds,
    consumedPortalIds: rows
      .filter((row) => row.consumedByCurrentWeb)
      .map((row) => row.portalId)
      .sort((left, right) => left - right),
    consumedRowCount: rows.filter((row) => row.consumedByCurrentWeb).length,
    unconsumedRowCount: rows.filter((row) => !row.consumedByCurrentWeb).length,
    radiusCounts: countBy(rows, (row) => row.radius),
    radiusZeroRows: rows
      .filter((row) => row.radius === 0)
      .map((row) => ({
        portalId: row.portalId,
        destinationZoneId: row.destinationZoneId,
        area: row.area,
      })),
    coverageComplete: rows.every((row) => row.consumedByCurrentWeb),
    rows,
  };
}

function runtimeOpenCount(runtime) {
  return Object.values(runtime).filter(
    (component) => component?.runtimeClosed === false && component?.status === 'open',
  ).length;
}

export function buildGateAnalysis(e165, rawZoningPointRows) {
  const rawByZpid = new Map(rawZoningPointRows.map((row) => [row.ZPID, row]));
  const rows = e165.gates.map((gate) => {
    const zpid = gate.identity.routeZpid ?? null;
    const rawRow = zpid === null ? null : rawByZpid.get(zpid) ?? null;
    const openComponentCount = runtimeOpenCount(gate.runtime);
    return {
      code: gate.code,
      zoneId: gate.identity.zoneId,
      destinationZoneId: gate.identity.destinationZoneId,
      zpid,
      routeDirectionId: gate.identity.routeDirectionId,
      anchorPortalId: gate.identity.anchorPortalId,
      routeCombinedZoneMapping: gate.identity.routeCombinedZoneMapping,
      webDerived: gate.identity.webDerived,
      evidenceClass: gate.binding.evidenceClass,
      currentWebModelId: gate.binding.currentWebModelId,
      currentWebMismatch: gate.binding.currentWebMismatch,
      visible: gate.currentWeb.visible,
      visibleInWorld: gate.currentWeb.visibleInWorld,
      rendered: gate.currentWeb.rendered,
      exactAnchor: gate.currentWeb.exactAnchor,
      runtimeOpenComponentCount: openComponentCount,
      runtimeClosedComponentCount: Object.keys(gate.runtime).length - openComponentCount,
      runtimeClosed: gate.runtimeClosed,
      serviceStatus: gate.serviceStatus,
      ticket: {
        required: gate.routeTicket.runtimeRequired,
        webRequired: gate.routeTicket.webRequired,
        runtimeEnforcementStatus: gate.routeTicket.runtimeEnforcementStatus,
        rawNeedItemId: rawRow?.need_itemid ?? null,
        rawNeedItemType: rawRow?.need_itemtype ?? null,
      },
    };
  });
  const codesFor = (predicate) => rows.filter(predicate).map((row) => row.code);
  return {
    gateCount: rows.length,
    bindingClassCounts: countBy(rows, (row) => row.evidenceClass),
    directGateCodes: codesFor((row) => row.evidenceClass === 'direct'),
    heuristicGateCodes: codesFor((row) => row.evidenceClass === 'heuristic'),
    noEvidenceGateCodes: codesFor((row) => row.evidenceClass === 'no-evidence'),
    currentWebModelCounts: countBy(rows, (row) => row.currentWebModelId),
    currentWebMismatchGateCodes: codesFor((row) => row.currentWebMismatch),
    combinedZoneGateCodes: codesFor((row) => row.routeCombinedZoneMapping),
    ticketGateCodes: codesFor((row) => row.ticket.required),
    visibleCount: rows.filter((row) => row.visible).length,
    visibleInWorldCount: rows.filter((row) => row.visibleInWorld).length,
    renderedCount: rows.filter((row) => row.rendered).length,
    runtimeOpenComponentCount: rows.reduce(
      (total, row) => total + row.runtimeOpenComponentCount,
      0,
    ),
    runtimeClosedComponentCount: rows.reduce(
      (total, row) => total + row.runtimeClosedComponentCount,
      0,
    ),
    runtimeClosedGateCount: rows.filter((row) => row.runtimeClosed).length,
    runtimeComponentNames: Object.keys(e165.gates[0]?.runtime ?? {}),
    runtimeClaim: false,
    rows,
  };
}

export function buildDoorEventAnalysis({
  e94,
  e177Event,
  e177Qst,
  spawnGroupTable,
  objectSpawnTable,
}) {
  const spawnById = new Map(
    spawnGroupTable.rows.map((row) => [row.SpawnGroupID, row]),
  );
  const objectSpawnRows = objectSpawnTable.rows;
  const doorIds = new Set(e94.doors.objects.map((row) => row.id));
  const barrierIds = new Set(e94.barriers.objects.map((row) => row.id));
  const joinRow = (row) => {
    const spawnGroup = spawnById.get(row.SpawnGroupId) ?? null;
    return {
      objectSpawnId: row.ObjectSpawnId,
      objectId: row.ObjectId,
      spawnGroupId: row.SpawnGroupId,
      castleId: row.CastleId,
      spawnGroupPresent: Boolean(spawnGroup),
      spawnGroupZoneId: spawnGroup?.ZoneID ?? null,
      spawnGroupEventId: spawnGroup?.EventID ?? null,
      spawnGroupType: spawnGroup?.type ?? null,
    };
  };
  const doorSpawns = objectSpawnRows
    .filter((row) => doorIds.has(row.ObjectId))
    .map(joinRow);
  const barrierSpawns = objectSpawnRows
    .filter((row) => barrierIds.has(row.ObjectId))
    .map(joinRow);
  const knownOrphanBarrierId = e94.type8Join?.orphanBarrierId ?? null;
  const missingSpawnGroupRows = objectSpawnRows
    .filter((row) => (
      !spawnById.has(row.SpawnGroupId)
      && (
        doorIds.has(row.ObjectId)
        || barrierIds.has(row.ObjectId)
        || (knownOrphanBarrierId !== null && row.ObjectId === knownOrphanBarrierId)
      )
    ))
    .map(joinRow);
  const missingObjectRows = objectSpawnRows
    .filter((row) => (
      !spawnById.has(row.SpawnGroupId)
      && !missingSpawnGroupRows.some(
        (matched) => matched.objectSpawnId === row.ObjectSpawnId,
      )
    ))
    .map(joinRow);
  return {
    objectCatalogRows: e94.summary.objectRows,
    objectSpawnsRows: e94.summary.objectSpawnRows,
    spawnGroupRows: e94.summary.spawnGroupRows,
    doorObjectCount: e94.doors.count,
    barrierObjectCount: e94.barriers.count,
    doorObjects: e94.doors.objects,
    barrierObjects: e94.barriers.objects,
    doorSpawns,
    doorSpawnCount: doorSpawns.length,
    doorSpawnZoneCounts: countBy(
      doorSpawns.filter((row) => row.spawnGroupPresent),
      (row) => row.spawnGroupZoneId,
    ),
    barrierSpawns,
    barrierSpawnCount: barrierSpawns.length,
    barrierSpawnsWithValidGroupCount: barrierSpawns
      .filter((row) => row.spawnGroupPresent).length,
    barrierSpawnsMissingGroupCount: barrierSpawns
      .filter((row) => !row.spawnGroupPresent).length,
    failedJoinRows: [...missingSpawnGroupRows, ...missingObjectRows],
    failedJoinRowCount: missingSpawnGroupRows.length + missingObjectRows.length,
    missingJoinEvidence: [
      ...missingSpawnGroupRows.map((row) => ({
        kind: 'spawn-group-missing',
        objectSpawnId: row.objectSpawnId,
        spawnGroupId: row.spawnGroupId,
        objectPresentInE94Catalog: doorIds.has(row.objectId) || barrierIds.has(row.objectId),
      })),
      ...missingObjectRows.map((row) => ({
        kind: 'object-and-spawn-group-missing',
        objectSpawnId: row.objectSpawnId,
        objectId: row.objectId,
        spawnGroupId: row.spawnGroupId,
      })),
    ],
    missingJoinEdgeCount:
      missingSpawnGroupRows.length + missingObjectRows.length * 2,
    fullyMatchedObjectSpawnRows: e94.summary.objectSpawnFullyMatchedRows,
    objectSpawnObjectJoin: {
      matched: e94.summary.objectSpawnMatchedObjectRows,
      missing: e94.summary.objectSpawnMissingObjectRows,
    },
    objectSpawnSpawnGroupJoin: {
      matched: e94.summary.objectSpawnMatchedSpawnGroupRows,
      missing: e94.summary.objectSpawnMissingSpawnGroupRows,
    },
    eventRuntime: {
      e177EventTableRows: e177Qst.counts?.['NewWorld.Event'] ?? null,
      e177SpawnGroupRows: e177Qst.counts?.['NewWorld.SpawnGroup'] ?? null,
      e177DoorEventLiveReadOnlyDelta:
        e177Event.domainMatrix
          ?.find((row) => row.domain === 'door-event')
          ?.liveReadOnlyDelta ?? null,
      allSpawnGroupEventIdZero:
        spawnGroupTable.rows.every((row) => row.EventID === 0),
      spawnGroupEventIdZeroRows:
        spawnGroupTable.rows.filter((row) => row.EventID === 0).length,
      spawnGroupEventIdNonZeroRows:
        spawnGroupTable.rows.filter((row) => row.EventID !== 0).length,
      doorCategoryOneBased: e94.runtimeContract.doorCategory,
      barrierCategoryOneBased: e94.runtimeContract.barrierCategory,
      attackableObjectCategories: e94.runtimeContract.attackableObjectCategories,
      doorCategoryAttackable:
        e94.runtimeContract.attackableObjectCategories.includes(
          e94.runtimeContract.doorCategory,
        ),
      staticDoorCrossZoneEvidence: false,
      residualId: 'E183-R08',
    },
  };
}

export function buildMapComposition(clientMap) {
  const worldRows = clientMap.worldBaseMaps.map((world) => ({
    worldZoneId: world.worldZoneId,
    worldZoneName: world.worldZoneName,
    kind: world.kind,
    mappingBasis: world.mappingBasis,
    worldBounds: world.worldBounds,
    expectedMemberZoneIds: world.expectedMemberZoneIds,
    layerCount: world.layers.length,
    layerZoneIds: world.layers.map((layer) => layer.sourceZoneId ?? layer.id),
    layerAssetNames: world.layers.map((layer) => layer.entryName),
    coverage: world.coverage,
  }));
  const legacy499 = worldRows.find((world) => world.worldZoneId === '499');
  const standalone410 = worldRows.find((world) => world.worldZoneId === '410');
  const zone410Layer = clientMap.worldBaseMaps
    .find((world) => world.worldZoneId === '410')
    ?.layers.find((layer) => String(layer.sourceZoneId ?? layer.id) === '410');
  const canonical499LayerIds = [
    ...legacy499.layerZoneIds,
    ...(legacy499.layerZoneIds.includes('410') || !zone410Layer ? [] : ['410']),
  ];
  const canonical499LayerCount = canonical499LayerIds.length;
  const legacyLayerArea = legacy499.layerCount > 0
    ? legacy499.coverage.coveredArea / legacy499.layerCount
    : 0;
  const canonical499CoveredArea = legacy499.coverage.coveredArea
    + (legacy499.layerZoneIds.includes('410') || !zone410Layer
      ? 0
      : legacyLayerArea);
  const canonical499WorldArea =
    legacy499.worldBounds.width * legacy499.worldBounds.height;
  return {
    legacyWorldCount: worldRows.length,
    legacyWorldBaseMapLayerCount: worldRows
      .reduce((total, world) => total + world.layerCount, 0),
    worldRows,
    canonical499: {
      legacyLayerZoneIds: legacy499.layerZoneIds,
      canonicalLayerZoneIds: canonical499LayerIds,
      legacyLayerCount: legacy499.layerCount,
      canonicalLayerCount: canonical499LayerCount,
      legacyCoveredArea: legacy499.coverage.coveredArea,
      canonicalCoveredArea: canonical499CoveredArea,
      worldArea: canonical499WorldArea,
      legacyCoverageRatio: roundTo(legacy499.coverage.coverageRatio, 12),
      canonicalCoverageRatio: roundTo(
        canonical499CoveredArea / canonical499WorldArea,
        12,
      ),
      addsZone410Layer: !legacy499.layerZoneIds.includes('410'),
      standalone410RemainsSeparate: Boolean(standalone410),
      policy: 'web-combined-parent-composition-policy',
      evidenceGrade: 'B-inferred-runtime-policy',
      runtimeClaim: false,
    },
  };
}

export function buildTerrainArchiveAudit({
  clientTerrain,
  serverTerrain,
  e144,
}) {
  const serverZones = serverTerrain.zones.map((zone) => ({
    zoneId: String(zone.id),
    width: zone.width,
    height: zone.height,
    mapWidth: zone.mapWidth,
    mapHeight: zone.mapHeight,
    tileWorldSize: zone.tileWorldSize,
    forbiddenCount: zone.forbiddenCount,
    heightSha256: zone.heightSha256,
    heightFile: zone.heightFile,
  }));
  const clientZones = clientTerrain.zones.map((zone) => ({
    zoneId: String(zone.id),
    verticesWidth: zone.vertices.width,
    verticesHeight: zone.vertices.height,
    tilesWidth: zone.tiles.width,
    tilesHeight: zone.tiles.height,
    rowOrder: zone.rowOrder,
    axisOrder: zone.axisOrder,
    sourcePackage: zone.sourcePackage,
    sourcePackageSha256: zone.sourcePackageSha256,
  }));
  const serverIds = serverZones.map((zone) => Number(zone.zoneId)).sort((a, b) => a - b);
  const clientIds = clientZones.map((zone) => Number(zone.zoneId)).sort((a, b) => a - b);
  const activeServerIds = serverIds.filter((zoneId) => ACTIVE_ZONE_IDS.includes(zoneId));
  const activeMissingServerIds = ACTIVE_ZONE_IDS.filter(
    (zoneId) => !activeServerIds.includes(zoneId),
  );
  return {
    serverFrozenTerrainCount: serverZones.length,
    serverFrozenTerrainZoneIds: serverIds,
    activeZonesWithServerTerrainIds: activeServerIds,
    activeZonesMissingServerTerrainIds: activeMissingServerIds,
    clientRegisteredTerrainCount: clientZones.length,
    clientRegisteredTerrainZoneIds: clientIds,
    activeZonesWithClientTerrainIds: clientIds.filter((zoneId) => (
      ACTIVE_ZONE_IDS.includes(zoneId)
    )),
    activeInteriorsWithClientTerrainIds: ACTIVE_INTERIOR_ZONE_IDS.filter(
      (zoneId) => clientIds.includes(zoneId),
    ),
    serverZones,
    clientZones,
    upstreamE144CrossCheck: {
      serverTerrainMissingIds:
        e144.terrain?.serverTerrainMissingIds ?? null,
      clientTerrainRegisteredIds:
        e144.terrain?.clientTerrainRegisteredIds ?? null,
      interiorTransformCount:
        e144.transform?.perZone?.length ?? null,
    },
  };
}

export function buildIndoorContract(indoor) {
  return {
    path: 'gayax-web/imports/gayax-client/lang/936/indoor.txt',
    rowCount: indoor.rowCount,
    zoneIds: indoor.zoneIds,
    activeInteriorIdsMissing: ACTIVE_INTERIOR_ZONE_IDS
      .map(String)
      .filter((zoneId) => !indoor.zoneIds.includes(zoneId)),
    includesShadow420: indoor.zoneIds.includes('420'),
    rows: indoor.rows,
  };
}

export function buildSeamAudit(e140) {
  const png407 = e140.seamRuns.png.added.find((row) => row.layers.includes('407') && row.layers.includes('410'));
  const dds407 = e140.seamRuns.dds.added.find((row) => row.layers.includes('407') && row.layers.includes('410'));
  const pngAdded = e140.seamRuns.png.added;
  const ddsAdded = e140.seamRuns.dds.added;
  return {
    canonical499LayerCount: 11,
    canonical499Layers: [
      400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410,
    ],
    legacy499LayerCount: 10,
    legacy499CoveredArea: 250000000,
    canonical499CoveredArea: 275000000,
    legacy499CoverageRatio: roundTo(250000000 / 550000000, 12),
    canonical499CoverageRatio: 0.5,
    base410: {
      dimensions: e140.base410.dimensions,
      dds: e140.base410.dds,
      png: e140.base410.png,
      comparison: e140.base410.comparison,
      runtimeAlignment: e140.base410.runtimeAlignment,
    },
    pngSeamAugmentation: {
      legacySeams: e140.seamRuns.png.legacySummary.seams,
      canonicalSeams: e140.seamRuns.png.canonical499Summary.seams,
      addedSeams: pngAdded,
      highContrastAddedCount: pngAdded.filter((row) => row.highContrast).length,
    },
    ddsSeamAugmentation: {
      legacySeams: e140.seamRuns.dds.legacySummary.seams,
      canonicalSeams: e140.seamRuns.dds.canonical499Summary.seams,
      addedSeams: ddsAdded,
      highContrastAddedCount: ddsAdded.filter((row) => row.highContrast).length,
    },
    seam407To410: {
      png: png407,
      dds: dds407,
      classification: 'web-composite-only-seam',
      runtimeClosed: false,
    },
    staticQaGaps: e140.seamQa,
    openResidualIds: e140.residuals
      .filter((row) => row.status === 'open')
      .map((row) => row.id),
    runtimeClaim: false,
  };
}

export function buildOutputRows({
  e94,
  e135,
  e140,
  e144,
  e165,
  e177Event,
  e177Qst,
  doorEvent,
  seamAudit,
  orientation,
}) {
  return {
    E165: {
      gateCount: e165.summary?.gateCount ?? null,
      directGateCodes: e165.summary?.directGateCodes ?? null,
      heuristicGateCodes: e165.summary?.heuristicGateCodes ?? null,
      runtimeOpenComponentCount:
        e165.summary?.runtimeOpenComponentCount ?? null,
      runtimeClosedGateCount:
        e165.summary?.runtimeClosedGateCount ?? null,
    },
    E177: {
      eventTableRows: e177Qst.counts?.['NewWorld.Event'] ?? null,
      spawnGroupRows: e177Qst.counts?.['NewWorld.SpawnGroup'] ?? null,
      recomputedSpawnGroupRows: doorEvent.spawnGroupRows,
      spawnGroupEventIdZeroRows:
        doorEvent.eventRuntime.spawnGroupEventIdZeroRows,
      spawnGroupEventIdNonZeroRows:
        doorEvent.eventRuntime.spawnGroupEventIdNonZeroRows,
      doorJoinCounts: {
        doorObjectCount: doorEvent.doorObjectCount,
        doorSpawnCount: doorEvent.doorSpawnCount,
        barrierObjectCount: doorEvent.barrierObjectCount,
        barrierSpawnCount: doorEvent.barrierSpawnCount,
        failedJoinRowCount: doorEvent.failedJoinRowCount,
      },
      liveReadOnlyDelta:
        doorEvent.eventRuntime.e177DoorEventLiveReadOnlyDelta,
    },
    E144: {
      indoorRowCount: e144.indoorContract?.rowCount ?? null,
      missingActiveInteriorIds:
        e144.indoorContract?.missingActiveInteriorIds ?? null,
      transformAxisSigns: e144.transform?.axisSigns ?? null,
      transformDeterminantSign:
        e144.transform?.determinantSign ?? null,
      serverTerrainMissingIds:
        e144.terrain?.serverTerrainMissingIds ?? null,
      canonicalSceneCount:
        e144.resources?.canonicalSceneCount ?? null,
      activeRouteAliasCount:
        e144.resources?.activeRouteTotals?.aliasRouteCount ?? null,
    },
    orientation: {
      summary: orientation.summary ?? null,
      expectedOrientation: orientation.expectedOrientation ?? null,
      renderChainPassed: orientation.renderChain?.passed ?? false,
    },
    E94: {
      objectRows: e94.summary?.objectRows ?? null,
      doorCount: e94.summary?.objectCategoryCounts?.door ?? null,
      barrierCount: e94.summary?.objectCategoryCounts?.barrier ?? null,
      fullyMatchedObjectSpawnRows:
        e94.summary?.objectSpawnFullyMatchedRows ?? null,
      attackableObjectCategories:
        e94.runtimeContract?.attackableObjectCategories ?? null,
    },
    E135: {
      classification: e135.summary?.partition ?? null,
      activeRoles: e135.summary?.activeRoles ?? null,
      splitResolverComparison: {
        comparedRowCount:
          e135.summary?.splitResolverComparison?.comparedRowCount ?? null,
        divergentRowCount:
          e135.summary?.splitResolverComparison?.divergentRowCount ?? null,
        parityRowCount:
          e135.summary?.splitResolverComparison?.parityRowCount ?? null,
        parentFallbackRowCount:
          e135.summary?.splitResolverComparison?.parentFallbackRowCount ?? null,
        activeCandidateRowCount:
          e135.summary?.splitResolverComparison?.activeCandidateRowCount ?? null,
      },
    },
    E140: {
      canonical499Layers: seamAudit?.canonical499LayerCount ?? null,
      canonical499CoverageRatio:
        seamAudit?.canonical499CoverageRatio ?? null,
      base410Dimensions: e140.base410?.dimensions ?? null,
      base410ExactRgbPixels:
        e140.base410?.comparison?.exactRgbPixels ?? null,
      base410TotalPixels:
        e140.base410?.comparison?.totalPixels ?? null,
      seam407To410PngMismatchRatio:
        seamAudit?.seam407To410?.png?.mismatchRatio ?? null,
      seam407To410DdsMismatchRatio:
        seamAudit?.seam407To410?.dds?.mismatchRatio ?? null,
      openResidualIds: e140.residuals
        ?.filter((row) => row.status === 'open')
        .map((row) => row.id) ?? null,
    },
  };
}

function parsePinnedJson(pinned, id) {
  const entry = pinned.byId[id];
  if (!entry) {
    throw new E183Error('pinned-input-missing', id);
  }
  try {
    return JSON.parse(entry.buffer.toString('utf8'));
  } catch (error) {
    throw new E183Error(
      'pinned-json-invalid',
      `${id}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

function sourceAnchorLine(sourceAnchors, pinId, anchorId) {
  const source = sourceAnchors.find((entry) => entry.id === pinId);
  const anchor = source?.anchors.find((entry) => entry.id === anchorId);
  if (!anchor) {
    throw new E183Error('source-anchor-lookup-failed', `${pinId}/${anchorId}`);
  }
  return anchor;
}

function clientSelectorAnomaly(record, mappedRect, matchesMapped) {
  if (record.id === 1) return 'eligible-placeholder-with-no-zonedata';
  if (record.id === 499) {
    return 'eligible-rectangle-shadowed-by-earlier-400';
  }
  if (record.id === 599) {
    return 'raw-declared-y-is-plus-10-chunks-vs-zonedata-mapped-rect';
  }
  if (record.id === 420) return 'ineligible-shadow-zero-size-rect';
  if (!mappedRect) return null;
  if (record.zeroArea && record.id !== 107) return 'ineligible-zero-size-rect';
  return matchesMapped ? null : 'declared-rectangle-differs-from-zonedata-mapped-rect';
}

export function buildClientSelectorAudit(
  clientRecords,
  zoneDataRuntime,
) {
  const runtimeById = new Map(zoneDataRuntime.map((row) => [row.zoneId, row]));
  const rows = clientRecords.map((record) => {
    const mappedRect = mappedClientRectFromZoneData(runtimeById.get(record.id));
    const matchesMapped = mappedRect
      ? (
          record.xMin === mappedRect.xMin
          && record.yMin === mappedRect.yMin
          && record.width === mappedRect.width
          && record.height === mappedRect.height
        )
      : null;
    const correctedSelectorRect = mappedRect && !record.zeroArea
      ? {
          xMin: mappedRect.xMin,
          yMin: mappedRect.yMin,
          xMaxExclusive: mappedRect.xMaxExclusive,
          yMaxExclusive: mappedRect.yMaxExclusive,
        }
      : null;
    const ownCenterProbe = !record.zeroArea
      ? {
          chunkX: record.xMin + Math.floor(record.width / 2),
          chunkY: record.yMin + Math.floor(record.height / 2),
          result: resolveClientSelectorZoneId(
            clientRecords,
            record.xMin + Math.floor(record.width / 2),
            record.yMin + Math.floor(record.height / 2),
          ),
        }
      : null;
    return {
      zoneId: record.id,
      orderOneBased: record.orderOneBased,
      selectorEligible: record.selectorEligible,
      runtimeFlags: record.runtimeFlags,
      flags: record.flags,
      typeBits: record.typeBits,
      type: record.type,
      declaredRect: {
        xMin: record.xMin,
        yMin: record.yMin,
        width: record.width,
        height: record.height,
        xMaxExclusive: record.xMaxExclusive,
        yMaxExclusive: record.yMaxExclusive,
        zeroArea: record.zeroArea,
      },
      mappedZoneDataRect: mappedRect,
      rawRectMatchesMappedZoneData: matchesMapped,
      correctedSelectorRect,
      ownCenterProbe,
      anomaly: clientSelectorAnomaly(record, mappedRect, matchesMapped),
    };
  });

  const eligibleNonZero = clientRecords.filter(
    (record) => record.selectorEligible && !record.zeroArea,
  );
  const rectGroups = new Map();
  for (const record of eligibleNonZero) {
    const key = [
      record.xMin,
      record.yMin,
      record.width,
      record.height,
    ].join(',');
    if (!rectGroups.has(key)) rectGroups.set(key, []);
    rectGroups.get(key).push(record.id);
  }
  const sharedRectCollisions = [...rectGroups.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([rect, zoneIds]) => ({ rect, zoneIds }));

  const ownRawRectPresence = eligibleNonZero.map((record) => {
    const counts = selectorRegionCounts(clientRecords, {
      xMin: record.xMin,
      yMin: record.yMin,
      xMaxExclusive: record.xMaxExclusive,
      yMaxExclusive: record.yMaxExclusive,
    });
    return {
      zoneId: record.id,
      ownHitCount: counts[record.id] ?? 0,
      counts,
    };
  });
  const selectedProbeIds = Object.freeze([
    1, 107, 400, 410, 420, 499, 599,
  ]);
  const probes = selectedProbeIds.map((zoneId) => {
    const record = clientRecords.find((entry) => entry.id === zoneId);
    const row = rows.find((entry) => entry.zoneId === zoneId);
    const rawCounts = !record.zeroArea
      ? selectorRegionCounts(clientRecords, {
          xMin: record.xMin,
          yMin: record.yMin,
          xMaxExclusive: record.xMaxExclusive,
          yMaxExclusive: record.yMaxExclusive,
        })
      : {};
    const correctedCounts = row.correctedSelectorRect
      ? selectorRegionCounts(clientRecords, {
          xMin: Math.floor(row.correctedSelectorRect.xMin),
          yMin: Math.floor(row.correctedSelectorRect.yMin),
          xMaxExclusive: Math.ceil(row.correctedSelectorRect.xMaxExclusive),
          yMaxExclusive: Math.ceil(row.correctedSelectorRect.yMaxExclusive),
        })
      : {};
    return {
      zoneId,
      rawDeclaredRegionCounts: rawCounts,
      mappedRegionIntegerCounts: correctedCounts,
    };
  });
  const raw599 = rows.find((row) => row.zoneId === 599);
  const corrected599Counts = raw599.correctedSelectorRect
    ? selectorRegionCounts(clientRecords, {
        xMin: raw599.correctedSelectorRect.xMin,
        yMin: raw599.correctedSelectorRect.yMin,
        xMaxExclusive: raw599.correctedSelectorRect.xMaxExclusive,
        yMaxExclusive: raw599.correctedSelectorRect.yMaxExclusive,
      })
    : {};
  return {
    rule: {
      rectangleConvention: 'half-open integer chunk rectangle',
      flagGate: '(runtimeFlags & 2) !== 0',
      typeBits: Object.fromEntries(PE_TYPE_BITS),
      precedence: 'first matching selector-eligible record in zones.txt file order',
      outsideResult: 0,
    },
    selectorEligibleCount: rows.filter((row) => row.selectorEligible).length,
    selectorIneligibleCount: rows.filter((row) => !row.selectorEligible).length,
    ineligibleZoneIds: rows
      .filter((row) => !row.selectorEligible)
      .map((row) => row.zoneId),
    sharedRectCollisions,
    unreachableEligibleZoneIds: ownRawRectPresence
      .filter((row) => row.ownHitCount === 0)
      .map((row) => row.zoneId),
    ownRawRectPresence,
    probes,
    zone599Correction: {
      declaredYMin: 1006,
      mappedYMin: 996,
      deltaChunks: -10,
      rawRegionCounts: probes.find((row) => row.zoneId === 599)
        .rawDeclaredRegionCounts,
      correctedRegionCounts: corrected599Counts,
    },
    rows,
  };
}

function zoningCategory(zoneId) {
  if (ACTIVE_ZONE_IDS.includes(zoneId)) return 'active';
  if (LEGACY_SPLIT_ZONE_IDS.includes(zoneId)) return 'legacy';
  if (PLACEHOLDER_ZONE_IDS.includes(zoneId)) return 'placeholder';
  return 'external';
}

function zoningEdgeClass(sourceClass, targetClass) {
  if (sourceClass === 'active' && targetClass === 'active') return 'active-to-active';
  if (sourceClass === 'legacy' && targetClass === 'legacy') return 'legacy-to-legacy';
  if (sourceClass === 'active' && targetClass === 'legacy') return 'active-to-legacy';
  if (sourceClass === 'legacy' && targetClass === 'active') return 'legacy-to-active';
  if (sourceClass === 'placeholder' && targetClass === 'external') {
    return 'placeholder-to-external';
  }
  if (sourceClass === 'external' && targetClass === 'placeholder') {
    return 'external-to-placeholder';
  }
  if (sourceClass === 'external' && targetClass === 'external') {
    return 'external-to-external';
  }
  return `${sourceClass}-to-${targetClass}`;
}

export function buildZoningPointAnalysis({
  zoningPointTable,
}) {
  const needItemTypeColumn = zoningPointTable.columns.find(
    (column) => column.name === 'need_itemtype',
  );
  const rows = zoningPointTable.rows.map((row, index) => ({
    ...row,
    physicalIndex: index,
    physicalRowOneBased: index + 1,
    sourceClass: zoningCategory(row.ZoneID),
    targetClass: zoningCategory(row.ToZoneID),
    edgeClass: zoningEdgeClass(
      zoningCategory(row.ZoneID),
      zoningCategory(row.ToZoneID),
    ),
    needItemTypeLabel: decodeEnumLabel(
      needItemTypeColumn,
      row.need_itemtype,
    ),
    ticketRequired: row.need_itemid !== 0,
  }));
  const edgeClassCounts = countBy(rows, (row) => row.edgeClass);
  const allNodes = [
    ...new Set(rows.flatMap((row) => [row.ZoneID, row.ToZoneID])),
  ];
  const rawGraph = buildDirectedGraph(allNodes, rows);
  const reachableByStart = Object.fromEntries(
    rawGraph.nodes.map((start) => {
      const reachable = directedReachable(rawGraph, start);
      return [start, { count: reachable.length, zoneIds: reachable }];
    }),
  );
  const activeRows = rows.filter((row) => row.edgeClass === 'active-to-active');
  const rawActiveGraph = buildDirectedGraph(ACTIVE_ZONE_IDS, activeRows);
  const combinedLegacyZpids = Object.freeze([61, 62, 81, 82, 85, 86]);
  const combinedRows = rows.filter(
    (row) => combinedLegacyZpids.includes(row.ZPID),
  );
  const syntheticCombinedRows = [
    {
      ZoneID: 499,
      ToZoneID: 410,
      ZPID: null,
      edgeClass: 'active-to-active',
      synthetic: true,
      mappingPolicy: 'combined-explicit-gate',
      webDerived: false,
    },
    {
      ZoneID: 410,
      ToZoneID: 499,
      ZPID: null,
      edgeClass: 'active-to-active',
      synthetic: true,
      mappingPolicy: 'combined-explicit-gate',
      webDerived: false,
    },
  ];
  const webGraphRows = [...activeRows, ...syntheticCombinedRows];
  const webGraph = buildDirectedGraph(ACTIVE_ZONE_IDS, webGraphRows);
  const rawUndirectedEdgeCount = rawGraph.nodes.reduce(
    (total, node) => total + rawGraph.undirected.get(node).size,
    0,
  ) / 2;
  const activeRawUndirectedEdgeCount = rawActiveGraph.nodes.reduce(
    (total, node) => total + rawActiveGraph.undirected.get(node).size,
    0,
  ) / 2;
  const webUndirectedEdgeCount = webGraph.nodes.reduce(
    (total, node) => total + webGraph.undirected.get(node).size,
    0,
  ) / 2;
  const rawDirectedEdgeCount = rows.filter(
    (row) => allNodes.includes(row.ZoneID) && allNodes.includes(row.ToZoneID),
  ).length;
  const webDirectedEdgeCount = activeRows.length + syntheticCombinedRows.length;
  const tickets = rows
    .filter((row) => row.ticketRequired)
    .map((row) => ({
      zpid: row.ZPID,
      sourceZoneId: row.ZoneID,
      targetZoneId: row.ToZoneID,
      needItemId: row.need_itemid,
      needItemTypeRaw: row.need_itemtype,
      needItemTypeLabel: row.needItemTypeLabel,
      priority: row.Priority,
    }));
  const zpid107 = rows.find((row) => row.ZPID === 107);
  const reachable301 = reachableByStart[301];
  return {
    rows,
    rawRows: rows.map((row) => ({
      zpid: row.ZPID,
      sourceZoneId: row.ZoneID,
      targetZoneId: row.ToZoneID,
      sourceClass: row.sourceClass,
      targetClass: row.targetClass,
      edgeClass: row.edgeClass,
      needItemId: row.need_itemid,
      needItemTypeRaw: row.need_itemtype,
      needItemTypeLabel: row.needItemTypeLabel,
      ticketRequired: row.ticketRequired,
      priority: row.Priority,
      sourceBounds: {
        minX: row.x_min,
        minY: row.y_min,
        minZ: row.z_min,
        maxX: row.x_max,
        maxY: row.y_max,
        maxZ: row.z_max,
      },
      destinationOffset: {
        x: row.dx,
        y: row.dy,
        z: row.dz,
        heading: row.dh,
      },
    })),
    rawRowCount: rows.length,
    uniqueZpidCount: new Set(rows.map((row) => row.ZPID)).size,
    nodeCount: rawGraph.nodes.length,
    nodeZoneIds: rawGraph.nodes,
    edgeClassCounts,
    directedEdgeCount: rawDirectedEdgeCount,
    undirectedEdgeCount: rawUndirectedEdgeCount,
    components: rawGraph.components,
    componentCount: rawGraph.components.length,
    activeRawGraph: {
      nodeCount: rawActiveGraph.nodes.length,
      nodeZoneIds: rawActiveGraph.nodes,
      directedEdgeCount: activeRows.length,
      undirectedEdgeCount: activeRawUndirectedEdgeCount,
      components: rawActiveGraph.components,
      componentCount: rawActiveGraph.components.length,
      isolatedZoneIds: rawActiveGraph.components
        .filter((component) => component.length === 1)
        .flat(),
    },
    combinedZoneMapping: {
      legacySplitZpids: [...combinedLegacyZpids],
      rawRows: combinedRows.map((row) => ({
        zpid: row.ZPID,
        sourceZoneId: row.ZoneID,
        targetZoneId: row.ToZoneID,
        edgeClass: row.edgeClass,
      })),
      mappedActivePair: [499, 410],
      syntheticRows: syntheticCombinedRows,
      policy: 'combined-explicit-gate',
      webDerived: false,
    },
    webActiveGraph: {
      nodeCount: webGraph.nodes.length,
      nodeZoneIds: webGraph.nodes,
      directedEdgeCount: webDirectedEdgeCount,
      undirectedEdgeCount: webUndirectedEdgeCount,
      components: webGraph.components,
      componentCount: webGraph.components.length,
      rawActiveDirectedEdges: activeRows.length,
      syntheticCombinedDirectedEdges: syntheticCombinedRows.length,
      webDerivedEdges: webGraphRows.filter((row) => row.webDerived === true).length,
      declaredCombinedPolicy: 'combined-explicit-gate',
    },
    directedReachabilityByStart: reachableByStart,
    reachabilitySpotlights: {
      101: reachableByStart[101]
        ? { ...reachableByStart[101], rawGraphNode: true }
        : { count: 0, zoneIds: [], rawGraphNode: false },
      201: reachableByStart[201]
        ? { ...reachableByStart[201], rawGraphNode: true }
        : { count: 0, zoneIds: [], rawGraphNode: false },
      301: reachableByStart[301]
        ? { ...reachableByStart[301], rawGraphNode: true }
        : { count: 0, zoneIds: [], rawGraphNode: false },
    },
    legacyClaimAudit: {
      historicalClaim:
        'Zone 301 is a starter whose raw directed ZoningPoint reachability covers 19 nodes.',
      startZoneId: 301,
      recomputedReachableCount: reachable301.count,
      recomputedZoneIds: reachable301.zoneIds,
      claimAccepted: false,
      disposition:
        'Rejected: raw graph traversal from 301 reaches exactly 16 nodes; no 19-node set is reproducible from the pinned ZoningPoint table.',
    },
    tickets,
    ticketRowCount: tickets.length,
    zpid107NoTicket: {
      zpid: zpid107.ZPID,
      sourceZoneId: zpid107.ZoneID,
      targetZoneId: zpid107.ToZoneID,
      needItemId: zpid107.need_itemid,
      needItemTypeRaw: zpid107.need_itemtype,
      ticketRequired: zpid107.ticketRequired,
    },
    crossParentLegacyRows: rows
      .filter((row) => [77, 78].includes(row.ZPID))
      .map((row) => ({
        zpid: row.ZPID,
        sourceZoneId: row.ZoneID,
        targetZoneId: row.ToZoneID,
        sourceClass: row.sourceClass,
        targetClass: row.targetClass,
      })),
    externalRows: rows
      .filter((row) => (
        row.sourceClass === 'external' || row.targetClass === 'external'
      ))
      .map((row) => ({
        zpid: row.ZPID,
        sourceZoneId: row.ZoneID,
        targetZoneId: row.ToZoneID,
        edgeClass: row.edgeClass,
      })),
  };
}

export const RESOURCE_ALIAS_ZONE_IDS = Object.freeze({
  122: 222,
  322: 222,
});

export function buildResourceAudit({
  resources,
  etcZones,
  clientRecords,
}) {
  const sceneByZoneId = new Map(
    etcZones.zones.map((zone) => [String(zone.zoneId), zone]),
  );
  const perZone = clientRecords.map((record) => {
    const direct = resourceForZone(resources, record.id);
    const aliasAssetZoneId = RESOURCE_ALIAS_ZONE_IDS[record.id] ?? null;
    const alias = aliasAssetZoneId === null
      ? null
      : resourceForZone(resources, aliasAssetZoneId);
    const resolve = (directPresent, aliasPresent, directName, aliasName) => {
      if (directPresent) {
        return { status: 'direct', entryName: directName };
      }
      if (aliasPresent) {
        return {
          status: 'alias',
          entryName: aliasName,
          assetZoneId: aliasAssetZoneId,
        };
      }
      return { status: 'missing', entryName: null };
    };
    const directScene = sceneByZoneId.get(String(record.id)) ?? null;
    const aliasScene = aliasAssetZoneId === null
      ? null
      : sceneByZoneId.get(String(aliasAssetZoneId)) ?? null;
    return {
      zoneId: record.id,
      direct,
      aliasAssetZoneId,
      effective: {
        tob: resolve(
          direct.tobPresent,
          alias?.tobPresent ?? false,
          direct.tobEntryName,
          alias?.tobEntryName ?? null,
        ),
        mainNif: resolve(
          direct.mainNifPresent,
          alias?.mainNifPresent ?? false,
          direct.mainNifEntryName,
          alias?.mainNifEntryName ?? null,
        ),
        auxiliaryNif: resolve(
          direct.auxiliaryNifPresent,
          alias?.auxiliaryNifPresent ?? false,
          direct.auxiliaryNifEntryName,
          alias?.auxiliaryNifEntryName ?? null,
        ),
        raw: resolve(
          direct.rawPresent,
          alias?.rawPresent ?? false,
          direct.rawEntryName,
          alias?.rawEntryName ?? null,
        ),
        etcZoneScene: directScene
          ? { status: 'direct', assetZoneId: record.id, sourceEntryName: directScene.sourceEntryName }
          : aliasScene
            ? {
                status: 'alias',
                assetZoneId: aliasAssetZoneId,
                sourceEntryName: aliasScene.sourceEntryName,
              }
            : { status: 'missing', assetZoneId: null, sourceEntryName: null },
      },
    };
  });
  const activeInteriorRows = perZone.filter(
    (row) => ACTIVE_INTERIOR_ZONE_IDS.includes(row.zoneId),
  );
  return {
    infoArchive: {
      path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/info.grs',
      entryCount: resources.info.entryCount,
      tobCount: resources.info.tobCount,
      allEntriesAreTob: resources.info.entryCount === resources.info.tobCount,
      tobZoneIds: resources.info.tobZoneIds,
    },
    etcArchive: {
      path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
      entryCount: resources.etc.entryCount,
      mainNifCount: resources.etc.mainNifCount,
      auxiliaryNifCount: resources.etc.auxiliaryNifCount,
      rawCount: resources.etc.rawCount,
      worldNifCount: resources.etc.worldNifCount,
      waterNifCount: resources.etc.waterNifCount,
      mainNifZoneIds: resources.etc.mainNifZoneIds,
      auxiliaryNifNames: resources.etc.auxiliaryNifNames,
      rawNames: resources.etc.rawNames,
      worldNifNames: resources.etc.worldNifNames,
      waterNifNames: resources.etc.waterNifNames,
      classificationSum:
        resources.etc.mainNifCount
        + resources.etc.auxiliaryNifCount
        + resources.etc.rawCount
        + resources.etc.worldNifCount
        + resources.etc.waterNifCount,
    },
    v420Raw: {
      ...resources.v420Raw,
      decodedHashAlgorithm: 'sha256',
      uint16Samples: resources.v420Decoded.length / 2,
      gridWidth: 641,
      gridHeight: 641,
      ownershipStatus: 'unproven',
      residualId: 'E183-R04',
    },
    aliasContract: {
      sourceAnchor:
        'source-etc-zone-identity alias declarations resolve 122 and 322 to asset scene 222.',
      aliasMap: { ...RESOURCE_ALIAS_ZONE_IDS },
      directMissingEvidence: {
        122: ['/z122.NIF', '/z122.tob', '/v122.raw'],
        322: ['/z322.NIF', '/z322.tob', '/v322.raw'],
      },
    },
    shadow420: {
      resources: perZone.find((row) => row.zoneId === 420),
      hasTob: resources.nameSets.tob.has('/z420.tob'),
      hasMainNif: resources.nameSets.mainNif.has('/z420.nif'),
      hasAuxiliaryNif: resources.nameSets.auxiliaryNif.has('/v420.nif'),
      hasRaw: resources.nameSets.raw.has('/v420.raw'),
      inSceneExport: sceneByZoneId.has('420'),
      inIndoorTable: true,
    },
    etcZoneArchive: {
      summary: etcZones.summary,
      directSceneZoneIds: etcZones.zones.map((zone) => Number(zone.zoneId)),
      directSceneCount: etcZones.zones.length,
      aliasSceneRows: [
        { zoneId: 122, assetZoneId: 222 },
        { zoneId: 322, assetZoneId: 222 },
      ],
      activeInteriorSceneRows: activeInteriorRows.map((row) => ({
        zoneId: row.zoneId,
        status: row.effective.etcZoneScene.status,
        assetZoneId: row.effective.etcZoneScene.assetZoneId,
        sourceEntryName: row.effective.etcZoneScene.sourceEntryName,
      })),
      activeInteriorCoverageCount: activeInteriorRows.filter(
        (row) => row.effective.etcZoneScene.status !== 'missing',
      ).length,
      activeInteriorMissingZoneIds: activeInteriorRows
        .filter((row) => row.effective.etcZoneScene.status === 'missing')
        .map((row) => row.zoneId),
      missing: {
        sourceEntries: etcZones.missing.sourceEntries,
        originalPngEntryCount: etcZones.missing.originalPngEntries.length,
        originalPngEntriesResolvedByDds: etcZones.missing.originalPngEntries.every(
          (row) => typeof row.resolvedBy === 'string' && row.resolvedBy.length > 0,
        ),
        unresolvedTextureCount: etcZones.missing.unresolvedTextures.length,
      },
      limitations: etcZones.limitations,
    },
    perZone,
  };
}

export function buildOrientationAudit({
  orientation,
  e144,
  sourceAnchors,
}) {
  const arrowCase = (dirX, dirY) => {
    const length = Math.hypot(dirX, dirY);
    const normalizedX = dirX / length;
    const normalizedY = dirY / length;
    return {
      dirX,
      dirY,
      normalizedX,
      normalizedY,
      rotationRadians: Math.atan2(normalizedX, -normalizedY),
    };
  };
  const environmentTransformAnchor = sourceAnchorLine(
    sourceAnchors,
    'source-environment-mesh',
    'nif-y-up-transform',
  );
  const environmentDetAnchor = sourceAnchorLine(
    sourceAnchors,
    'source-environment-mesh',
    'nif-reflection-determinant',
  );
  const environmentWindingAnchor = sourceAnchorLine(
    sourceAnchors,
    'source-environment-mesh',
    'nif-winding-reversed',
  );
  const characterTransformAnchor = sourceAnchorLine(
    sourceAnchors,
    'source-character-mesh-format',
    'character-y-up-formula',
  );
  const arrowAnchor = sourceAnchorLine(
    sourceAnchors,
    'source-zone-map-ux',
    'arrow-atan2-formula',
  );
  const maps = orientation.maps.map((row) => ({
    sourceZoneId: row.sourceZoneId,
    worldZoneId: row.worldZoneId,
    name: row.name,
    imageSize: row.imageSize,
    orientation: row.orientation,
    policy: row.policy,
    metadataPass: row.metadataPass,
    warmthAdvantage: row.warmthAdvantage,
    rawWarmthDirection: row.rawWarmthDirection,
    legacyYUpSampleAccepted: row.legacyYUpSample?.accepted ?? null,
  }));
  const villageAnchors = orientation.villageAnchorAlignment.map((row) => ({
    zoneId: row.zoneId,
    mapId: row.mapId,
    villageName: row.villageName,
    spawn: row.spawn,
    portal: row.portal,
    spawnPortalDistanceWorld: row.spawnPortalDistanceWorld,
    nearbyBuildingCount: row.nearbyBuildingCount,
    anchorCount: row.anchorCount,
    clusterRadiusWorld: row.clusterRadiusWorld,
    clusterRadiusPx: row.clusterRadiusPx,
    warmthAdvantage: row.warmthAdvantage,
  }));
  const indoorPerZone = e144.transform.perZone.map((row) => ({
    zoneId: row.zoneId,
    assetZoneId: row.assetZoneId,
    isAlias: row.isAlias,
    placementSource: row.placementSource,
    precision: row.precision,
    authoritativeCollision: row.authoritativeCollision,
    boundsOverflow: row.boundsOverflow,
    transform: {
      scale: row.transform.scale,
      sourceToWorldRatio: row.transform.sourceToWorldRatio,
      axisSigns: row.transform.axisSigns,
      reflectionAxis: row.transform.reflectionAxis,
      determinantSign: row.transform.determinantSign,
    },
  }));
  return {
    expectedOrientation: orientation.expectedOrientation,
    legacyOrientationRejected: orientation.legacyOrientationRejected,
    qaSummary: orientation.summary,
    qaChecks: orientation.checks,
    methodology: orientation.methodology,
    renderChain: orientation.renderChain,
    mapCount: maps.length,
    maps,
    villageAnchorCount: villageAnchors.length,
    villageAnchors,
    mapArrowContract: {
      formula: 'Math.atan2(normalizedX, -normalizedY)',
      sourceAnchor: arrowAnchor,
      cases: {
        W: arrowCase(0, -1),
        S: arrowCase(0, 1),
        E: arrowCase(1, 0),
        A: arrowCase(-1, 0),
      },
    },
    indoorTransformContract: {
      presentationOnly: e144.transform.presentationOnly,
      placementSource: e144.transform.placementSource,
      precision: e144.transform.precision,
      authoritativeCollision: e144.transform.authoritativeCollision,
      scale: e144.transform.scale,
      sourceToWorldRatio: e144.transform.sourceToWorldRatio,
      axisSigns: e144.transform.axisSigns,
      reflectionAxis: e144.transform.reflectionAxis,
      determinantSign: e144.transform.determinantSign,
      yawRadians: e144.transform.yawRadians,
      translationFormula: e144.transform.translationFormula,
      modelMatrixFormula: e144.transform.modelMatrixFormula,
      boundsOverflowOnlyZoneId: e144.transform.boundsOverflowOnlyZoneId,
      perZone: indoorPerZone,
    },
    nifCoordinateContracts: {
      outdoorEnvironment: {
        transformFormula: '(x, y, z) -> (x, z, y)',
        determinant: -1,
        winding: 'reversed-to-compensate-reflection',
        sourceAnchors: {
          transform: environmentTransformAnchor,
          determinant: environmentDetAnchor,
          winding: environmentWindingAnchor,
        },
      },
      characterAndObject: {
        transformFormula: '(x, y, z) -> (x, z, -y)',
        determinant: 1,
        headingFormula: 'yawRadians or heading-derived actor frame',
        sourceAnchor: characterTransformAnchor,
      },
      runtimeChiralityStatus: 'open',
      residualId: 'E183-R10',
    },
    runtimeClaim: false,
  };
}

export function buildResidualContract({
  residualSpecs = RESIDUAL_SPECS,
  reportPath = REPORT_RELATIVE_PATH,
} = {}) {
  const residuals = residualSpecs.map((row) => ({
    ...row,
    status: 'open',
    owner: 'unassigned',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
  }));
  return {
    residualCount: residuals.length,
    runtimeOpenCount: residuals.filter(
      (row) => row.status === 'open' && row.runtimeClosed === false,
    ).length,
    runtimeClosedCount: residuals.filter(
      (row) => row.runtimeClosed === true,
    ).length,
    allResidualsOpen: residuals.every((row) => (
      row.status === 'open' && row.runtimeClosed === false
    )),
    residualIds: residuals.map((row) => row.id),
    residuals,
    implementationRequirements: residuals.map((row) => ({
      residualId: row.id,
      area: row.area,
      implementationStatus: 'open-needs-runtime-evidence',
      staticPreconditionReady: true,
      runtimeAcceptanceRequired: true,
      requirement: row.acceptance,
    })),
    staticOnlyBoundary: {
      productCodeModified: false,
      runtimeClaim: false,
      networkUsed: false,
      databaseUsed: false,
      serviceStarted: false,
      clientOrServerExecuted: false,
    },
    prohibitedClaims: [
      'Do not report static graph closure as live portal, gate, door or ticket parity.',
      'Do not describe the 43 split-resolver divergences as 43 proven runtime misroutes.',
      'Do not describe the 17-zone Web allowlist as a proven original binary whitelist without live evidence.',
      'Do not treat MySQL Portal rows as directed ZoningPoint source edges.',
      'Do not promote presentation-only interior transforms to authoritative collision.',
      'Do not treat /v420.raw ownership or Zone 420 runtime activation as proven.',
    ],
    artifactOrdering: [
      'evidence.json',
      'zone49-master-matrix.json',
      'large-zone-composition.json',
      'teleport-interaction-layer-graph.json',
      'reachability-and-orientation-audit.json',
      'implementation-contract.json',
      'manifest.json',
    ],
    report: {
      path: reportPath,
      outputSetMember: false,
    },
  };
}

function describeLegacyTable(name, table) {
  return {
    name,
    recordLength: table.recordLength,
    physicalRowCount: table.physicalRowCount,
    activeRowCount: table.rows.length,
    columnCount: table.columns.length,
    columns: table.columns.map((column) => ({
      name: column.name,
      type: column.type,
      recordPosition: column.recordPosition,
      dataOffset: column.dataOffset,
      recordWidth: column.recordWidth,
      intervalLabels: column.intervalLabels,
    })),
  };
}

export function buildDeploymentAllowlistAudit(pinned) {
  const buffer = pinned.byId['deployment-zone-list-test'].buffer;
  const text = buffer.toString('utf8');
  const match = /ZONES="([^"]*)"/u.exec(text);
  if (!match) {
    throw new E183Error(
      'deployment-allowlist-parse-error',
      'pinned zone_list/test has no ZONES assignment',
    );
  }
  const tokens = match[1].trim().split(/\s+/u);
  const numericTokens = tokens
    .filter((token) => token !== '000')
    .map(Number);
  const expectedActive = [...ACTIVE_ZONE_IDS];
  const sameSet = (
    numericTokens.length === expectedActive.length
    && expectedActive.every((zoneId) => numericTokens.includes(zoneId))
  );
  return {
    path: 'gayax-web/imports/gayax-server/zone_list/test',
    bytes: buffer.length,
    sha256: sha256(buffer),
    containsExportZones: /\bexport ZONES\b/u.test(text),
    rawTokens: tokens,
    tokenCount: tokens.length,
    containsZeroSlot: tokens.includes('000'),
    numericZoneIds: numericTokens,
    numericZoneCount: numericTokens.length,
    numericSetEqualsActive17: sameSet,
    active17OrderMatchesClientActiveSet: sameSet,
    historicalCandidates: HISTORICAL_DEPLOYMENT_CANDIDATES,
    candidateContinuity: {
      beta2AndTestShareSha256:
        HISTORICAL_DEPLOYMENT_CANDIDATES.find(
          (row) => row.logicalName === 'zoned/zone_list/beta2',
        )?.sha256
        === sha256(buffer),
      candidateCount: HISTORICAL_DEPLOYMENT_CANDIDATES.length,
      absolutePathsIncluded: false,
    },
  };
}

export function buildZone49MasterMatrix({
  clientRecords,
  zoneData,
  zoneDataRecordSha256ByZone,
  resourcesAudit,
  clientSelectorAudit,
  spawnGroupTable,
  zoningPointTable,
  portalTable,
  serverTerrain,
  clientTerrain,
  indoor,
  clientMap,
}) {
  const runtimeById = new Map(zoneData.runtime.map((row) => [row.zoneId, row]));
  const serverTerrainById = new Map(
    serverTerrain.zones.map((row) => [Number(row.id), row]),
  );
  const clientTerrainById = new Map(
    clientTerrain.zones.map((row) => [Number(row.id), row]),
  );
  const indoorByZone = new Map(
    indoor.rows.map((row) => [Number(row.zoneId), row]),
  );
  const resourceByZone = new Map(
    resourcesAudit.perZone.map((row) => [row.zoneId, row]),
  );
  const selectorByZone = new Map(
    clientSelectorAudit.rows.map((row) => [row.zoneId, row]),
  );
  const spawnCountByZone = new Map();
  for (const row of spawnGroupTable.rows) {
    spawnCountByZone.set(
      row.ZoneID,
      (spawnCountByZone.get(row.ZoneID) ?? 0) + 1,
    );
  }
  const portalCountByZone = new Map();
  for (const row of portalTable.rows) {
    portalCountByZone.set(
      row.zoneID,
      (portalCountByZone.get(row.zoneID) ?? 0) + 1,
    );
  }
  const outboundByZone = new Map();
  const inboundByZone = new Map();
  for (const row of zoningPointTable.rows) {
    if (!outboundByZone.has(row.ZoneID)) outboundByZone.set(row.ZoneID, []);
    if (!inboundByZone.has(row.ToZoneID)) inboundByZone.set(row.ToZoneID, []);
    outboundByZone.get(row.ZoneID).push(row);
    inboundByZone.get(row.ToZoneID).push(row);
  }
  const layerWorldsByZone = new Map();
  for (const world of clientMap.worldBaseMaps) {
    for (const layer of world.layers) {
      const layerZoneId = Number(layer.sourceZoneId ?? layer.id);
      if (!layerWorldsByZone.has(layerZoneId)) {
        layerWorldsByZone.set(layerZoneId, []);
      }
      layerWorldsByZone.get(layerZoneId).push({
        worldZoneId: world.worldZoneId,
        entryName: layer.entryName,
      });
    }
  }
  const rows = clientRecords.map((record) => {
    const zoneDataRow = runtimeById.get(record.id) ?? null;
    const classification = zoneClassName(record.id);
    const role = activeRole(record.id);
    const selector = selectorByZone.get(record.id);
    const resources = resourceByZone.get(record.id);
    const familyParentZoneId = familyParentForZone(record.id);
    const ownershipHostZoneId = classification === 'client-name-only-placeholder'
      ? null
      : familyParentZoneId;
    const outbound = outboundByZone.get(record.id) ?? [];
    const inbound = inboundByZone.get(record.id) ?? [];
    const neighbors = [
      ...new Set([
        ...outbound.map((row) => row.ToZoneID),
        ...inbound.map((row) => row.ZoneID),
      ]),
    ].sort((left, right) => left - right);
    const serverTerrainRow = serverTerrainById.get(record.id) ?? null;
    const clientTerrainRow = clientTerrainById.get(record.id) ?? null;
    const worldRootIds = clientMap.worldBaseMaps
      .filter((world) => Number(world.worldZoneId) === record.id)
      .map((world) => Number(world.worldZoneId));
    const legacyLayerRefs = layerWorldsByZone.get(record.id) ?? [];
    const indoorRow = indoorByZone.get(record.id) ?? null;
    const aliasAssetZoneId = RESOURCE_ALIAS_ZONE_IDS[record.id] ?? null;
    return {
      order: record.order,
      orderOneBased: record.orderOneBased,
      sourceLineOneBased: record.sourceLineOneBased,
      zoneId: record.zoneId,
      numericId: record.id,
      name: record.name,
      nameTrailingWhitespaceCount:
        record.name.length - record.name.trimEnd().length,
      classification,
      active17: ACTIVE_ZONE_IDS.includes(record.id),
      activeRole: role,
      owner: {
        ownershipHostZoneId,
        familyParentZoneId,
        runtimeIdentityZoneId: record.id,
        assetZoneId: aliasAssetZoneId ?? record.id,
        aliasOf: aliasAssetZoneId,
        ownershipDecision: classification === 'active'
          ? role === 'active-parent'
            ? 'active-parent-and-source-region-host'
            : role === 'active-standalone'
              ? 'active-standalone-assets-with-499-combined-membership'
              : 'active-interior'
          : classification === 'legacy-split'
            ? 'legacy-split-owned-by-modern-family-parent'
            : classification === 'server-only-shadow'
              ? 'server-only-shadow-without-playable-admission'
              : 'client-name-only-placeholder-without-ownership',
      },
      clientSelector: selector,
      zoneData: zoneDataRow
        ? {
            present: true,
            physicalIndex: zoneDataRow.physicalIndex,
            physicalRowOneBased: zoneDataRow.physicalRowOneBased,
            runtimeIndex: zoneDataRow.runtimeIndex,
            runtimeRowOneBased: zoneDataRow.runtimeRowOneBased,
            sourceRecordSha256:
              zoneDataRecordSha256ByZone.get(record.id) ?? null,
            gameId: zoneDataRow.gameId,
            modeRaw: zoneDataRow.modeRaw,
            mode: zoneDataRow.mode,
            typeMask: zoneDataRow.typeMask,
            typeLabels: zoneDataRow.typeLabels,
            nationRaw: zoneDataRow.nationRaw,
            nation: zoneDataRow.nation,
            isBelong: zoneDataRow.isBelong,
            bounds: zoneDataRow.bounds,
            origin: zoneDataRow.origin,
            isCombinedZone: isCombinedZone(record.id),
          }
        : {
            present: false,
            physicalIndex: null,
            physicalRowOneBased: null,
            runtimeIndex: null,
            runtimeRowOneBased: null,
            sourceRecordSha256: null,
          },
      resources,
      terrain: {
        serverFrozenPresent: Boolean(serverTerrainRow),
        serverTerrain: serverTerrainRow
          ? {
              width: serverTerrainRow.width,
              height: serverTerrainRow.height,
              mapWidth: serverTerrainRow.mapWidth,
              mapHeight: serverTerrainRow.mapHeight,
              tileWorldSize: serverTerrainRow.tileWorldSize,
              forbiddenCount: serverTerrainRow.forbiddenCount,
              heightFile: serverTerrainRow.heightFile,
              heightSha256: serverTerrainRow.heightSha256,
            }
          : null,
        clientRegisteredPresent: Boolean(clientTerrainRow),
        clientTerrain: clientTerrainRow
          ? {
              vertices: clientTerrainRow.vertices,
              tiles: clientTerrainRow.tiles,
              chunkWorldSize: clientTerrainRow.chunkWorldSize,
              tileWorldSize: clientTerrainRow.tileWorldSize,
              rowOrder: clientTerrainRow.rowOrder,
              axisOrder: clientTerrainRow.axisOrder,
              sourcePackage: clientTerrainRow.sourcePackage,
              sourcePackageSha256: clientTerrainRow.sourcePackageSha256,
            }
          : null,
      },
      map: {
        isWorldRoot: worldRootIds.length > 0,
        worldRootZoneIds: worldRootIds,
        legacyBaseMapWorldLayerRefs: legacyLayerRefs,
        legacyBaseMapLayerCount: legacyLayerRefs.length,
        canonical499LayerAddition:
          record.id === 410
            ? { worldZoneId: 499, policy: 'web-combined-parent-composition-policy' }
            : null,
      },
      indoor: indoorRow,
      spawnGroups: {
        rawCount: spawnCountByZone.get(record.id) ?? 0,
      },
      zoningPoints: {
        outboundCount: outbound.length,
        inboundCount: inbound.length,
        neighborZoneIds: neighbors,
        outboundZpids: outbound.map((row) => row.ZPID),
        inboundZpids: inbound.map((row) => row.ZPID),
      },
      portals: {
        destinationRowCount: portalCountByZone.get(record.id) ?? 0,
      },
    };
  });
  const partition = {
    active: rows.filter((row) => row.classification === 'active').length,
    legacySplit: rows.filter((row) => row.classification === 'legacy-split').length,
    serverOnlyShadow: rows.filter(
      (row) => row.classification === 'server-only-shadow',
    ).length,
    clientNameOnlyPlaceholder: rows.filter(
      (row) => row.classification === 'client-name-only-placeholder',
    ).length,
  };
  const activeRoles = {
    parents: rows.filter((row) => row.activeRole === 'active-parent').length,
    interiors: rows.filter((row) => row.activeRole === 'active-interior').length,
    standalone: rows.filter((row) => row.activeRole === 'active-standalone').length,
  };
  return {
    matrixRowCount: rows.length,
    uniqueZoneIdCount: new Set(rows.map((row) => row.numericId)).size,
    partition,
    activeRoles,
    activeZoneIds: rows.filter((row) => row.active17).map((row) => row.numericId),
    legacySplitZoneIds: rows
      .filter((row) => row.classification === 'legacy-split')
      .map((row) => row.numericId),
    shadowZoneIds: rows
      .filter((row) => row.classification === 'server-only-shadow')
      .map((row) => row.numericId),
    placeholderZoneIds: rows
      .filter((row) => row.classification === 'client-name-only-placeholder')
      .map((row) => row.numericId),
    trailingWhitespaceRows: rows
      .filter((row) => row.nameTrailingWhitespaceCount > 0)
      .map((row) => ({
        zoneId: row.numericId,
        count: row.nameTrailingWhitespaceCount,
        encodedIn: 'zones.txt',
      })),
    zoneDataCoverage: {
      tableRowCount: zoneData.runtime.length,
      coveredClientCount: rows.filter((row) => row.zoneData.present).length,
      missingClientZoneIds: rows
        .filter((row) => !row.zoneData.present)
        .map((row) => row.numericId),
      extraServerZoneIds: zoneData.runtime
        .map((row) => row.zoneId)
        .filter((zoneId) => !clientRecords.some((record) => record.id === zoneId))
        .sort((left, right) => left - right),
    },
    resourceSummary: {
      infoEntryCount: resourcesAudit.infoArchive.entryCount,
      etcEntryCount: resourcesAudit.etcArchive.entryCount,
      directMainNifZoneIds: resourcesAudit.etcArchive.mainNifZoneIds,
      directSceneZoneIds: resourcesAudit.etcZoneArchive.directSceneZoneIds,
      activeInteriorSceneCoverageCount:
        resourcesAudit.etcZoneArchive.activeInteriorCoverageCount,
      aliasPairs: resourcesAudit.etcZoneArchive.aliasSceneRows,
      v420Raw: resourcesAudit.v420Raw,
    },
    rows,
  };
}

function buildTableCatalog(zoneDataTable, zoningPointTable, portalTable, spawnGroupTable, objectSpawnTable) {
  return {
    zoneData: describeLegacyTable('NewWorld.ZoneData', zoneDataTable),
    zoningPoint: describeLegacyTable('NewWorld.ZoningPoint', zoningPointTable),
    portal: describeLegacyTable('NewWorld.Portal', portalTable),
    spawnGroup: describeLegacyTable('NewWorld.SpawnGroup', spawnGroupTable),
    objectSpawn: describeLegacyTable('NewWorld.ObjectSpawn', objectSpawnTable),
  };
}

export function buildZoningPointArchiveCrossCheck({
  archive,
  zoningPointTable,
}) {
  const rawRows = zoningPointTable.rows;
  const archiveRows = archive.records ?? [];
  let shaMatches = 0;
  for (let index = 0; index < Math.min(rawRows.length, archiveRows.length); index += 1) {
    const raw = rawRows[index];
    const archived = archiveRows[index];
    if (
      raw.ZoneID === archived.ZoneID
      && raw.ToZoneID === archived.ToZoneID
      && raw.ZPID === archived.ZPID
      && raw.need_itemid === archived.need_itemid
      && raw.need_itemtype === archived.need_itemtype
    ) {
      shaMatches += 1;
    }
  }
  const archiveEdges = archive.graph?.directedEdges ?? [];
  const archiveTickets = archive.graph?.ticketConditions?.directions ?? [];
  return {
    format: archive.format,
    archiveRecordCount: archiveRows.length,
    rawRecordCount: rawRows.length,
    rowIdentityMatches: shaMatches,
    archiveDirectedEdgeCount: archiveEdges.length,
    archiveUndirectedEdgeCount: archive.graph?.undirectedEdges?.length ?? null,
    archiveActiveZoneCount: archive.graph?.coverage?.activeZoneCount ?? null,
    archiveConnectedZoneCount: archive.graph?.coverage?.connectedZoneCount ?? null,
    archiveIsolatedZoneIds: archive.graph?.coverage?.isolatedZoneIds ?? null,
    archiveTicketZpids: archiveTickets
      .map((row) => row.zpid)
      .sort((left, right) => left - right),
    archiveCombinedLegacyZpids:
      archive.evidence?.combinedZoneResolution?.legacySplitRowsTouching410 ?? null,
    limitations: archive.evidence?.limitations ?? [],
    staticClaim: archive.evidence?.recordSemantics?.portal,
  };
}

export function buildPortalInteractionDocumentContents({
  zoningPointAnalysis,
  zoningPointArchiveCrossCheck,
  portalAnalysis,
  gateAnalysis,
  doorEventAnalysis,
  content,
  sourceAnchors,
}) {
  const itemById = new Map(
    (content.itemDefinitions ?? []).map((row) => [row.id, row]),
  );
  const ticketRows = zoningPointAnalysis.tickets.map((row) => {
    const item = itemById.get(row.needItemId) ?? null;
    return {
      ...row,
      item: item
        ? {
            id: item.id,
            localizedName: item.localizedName,
            sourceName: item.sourceName,
            englishName: item.englishName,
            category: item.category,
            level: item.level,
          }
        : null,
    };
  });
  return {
    zoningPointTable: {
      rawRowCount: zoningPointAnalysis.rawRowCount,
      uniqueZpidCount: zoningPointAnalysis.uniqueZpidCount,
      nodeCount: zoningPointAnalysis.nodeCount,
      edgeClassCounts: zoningPointAnalysis.edgeClassCounts,
      directedEdgeCount: zoningPointAnalysis.directedEdgeCount,
      undirectedEdgeCount: zoningPointAnalysis.undirectedEdgeCount,
      componentCount: zoningPointAnalysis.componentCount,
      components: zoningPointAnalysis.components,
      rows: zoningPointAnalysis.rawRows,
    },
    zoningPointArchiveCrossCheck,
    tickets: {
      count: ticketRows.length,
      rows: ticketRows,
      zpid107NoTicket: zoningPointAnalysis.zpid107NoTicket,
      webTicketPolicy: {
        sourceAnchor: sourceAnchorLine(
          sourceAnchors,
          'source-travel-network',
          'ticket-runtime-policy',
        ),
        declaredBehavior:
          'Current Web declares server-side enforce-and-consume-ticket-v1 behavior and removes the fictitious 1500 ms timer cooldown in favor of an in-flight translocate lock.',
        originalRuntimeOrderingClosed: false,
        residualId: 'E183-R06',
      },
    },
    portal: {
      ...portalAnalysis,
      destinationAnchorOnly: true,
      formsCrossZoneEdge: false,
      portalConsumptionSourceAnchor: sourceAnchorLine(
        sourceAnchors,
        'source-map-zone-authority',
        'portal-consumption',
      ),
      destinationCaveatAnchor: sourceAnchorLine(
        sourceAnchors,
        'source-travel-network',
        'portal-destination-caveat',
      ),
      residualId: 'E183-R05',
    },
    gates: gateAnalysis,
    doorEvent: doorEventAnalysis,
    crossLayerBoundary: {
      portalRowsAreDestinationAnchors: true,
      portalRowCount: portalAnalysis.rawRowCount,
      portalUnconsumedCount: portalAnalysis.unconsumedRowCount,
      rawZoningPointRowCount: zoningPointAnalysis.rawRowCount,
      rawZoningPointTicketRows: ticketRows.length,
      gateCount: gateAnalysis.gateCount,
      doorObjectCount: doorEventAnalysis.doorObjectCount,
      barrierObjectCount: doorEventAnalysis.barrierObjectCount,
      staticDoorCrossZoneEvidence: false,
      runtimeOpenResidualIds: [
        'E183-R05',
        'E183-R06',
        'E183-R08',
        'E183-R09',
      ],
      prohibition:
        'Portal destination rows, door joins, gate candidates and combined-zone mapping are separate interaction layers and are not merged into invented ZoningPoint edges.',
    },
  };
}

export function buildEvidenceDocument({
  pinnedIdentities,
  sourceAnchors,
  deploymentAllowlist,
  tableCatalog,
  totals,
  outputRows,
  resourceAudit,
  upstreamCrossCheck,
}) {
  return {
    readonlyBoundary: { ...READONLY_BOUNDARY },
    inputPins: pinnedIdentities,
    sourceAnchors,
    historicalDeploymentCandidates: HISTORICAL_DEPLOYMENT_CANDIDATES,
    deploymentAllowlist,
    tableCatalog,
    totals,
    outputRows,
    resourceArchiveSummary: {
      infoEntryCount: resourceAudit.infoArchive.entryCount,
      etcEntryCount: resourceAudit.etcArchive.entryCount,
      directMainNifZoneIds: resourceAudit.etcArchive.mainNifZoneIds,
      v420Raw: resourceAudit.v420Raw,
      etcZoneDirectSceneZoneIds: resourceAudit.etcZoneArchive.directSceneZoneIds,
      activeInteriorSceneCoverageCount:
        resourceAudit.etcZoneArchive.activeInteriorCoverageCount,
    },
    upstreamCrossCheck,
    closureSummary: {
      staticallyClosed: [
        '49 client zone identities and client-selector records',
        '17 active, 29 legacy split, 1 shadow and 2 placeholder partition',
        '47 bounds-bearing centers and 43 full-table-versus-active-only divergences',
        '5 large-zone families, 30 legacy world base-map layers and canonical 499 11-layer composition',
        '110 raw ZoningPoint rows, 7 raw components, active graph 16+1 and Web graph 18 undirected edges',
        '42 Portal destination rows, 36 unconsumed and 3 active destinations',
        '36 gate matrix bindings, 5 doors, 6 barriers, 2 failed ObjectSpawn joins with 3 missing edges and empty Event corpus',
        'resource archive 39 TOB + 66 etc entries, aliases 122/322->222 and shadow 420 assets',
        '641x641 height grids, row-flip alignment and 499/410 seam measurements',
      ],
      notClosed: RESIDUAL_SPECS.map((row) => row.id),
      runtimeClaim: false,
    },
    outputSet: {
      expectedFiles: [...OUTPUT_NAMES],
      contentFiles: [...CONTENT_OUTPUT_NAMES],
      schemas: { ...OUTPUT_SCHEMAS },
      reportPath: REPORT_RELATIVE_PATH,
      reportIsOutputSetMember: false,
    },
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const pinnedIdentities = pinned.entries.map((entry) => ({
    ...entry.identity,
    matched: true,
  }));
  const clientRecords = parseClientZonesText(
    pinned.byId['client-zones-text'].buffer,
  );
  const indoor = parseIndoorText(pinned.byId['client-indoor-text'].buffer);
  const zoneDataTable = readLegacyTableBuffers(
    pinned.byId['table-ZoneData-frm'].buffer,
    pinned.byId['table-ZoneData-myd'].buffer,
  );
  const zoningPointTable = readLegacyTableBuffers(
    pinned.byId['table-ZoningPoint-frm'].buffer,
    pinned.byId['table-ZoningPoint-myd'].buffer,
  );
  const portalTable = readLegacyTableBuffers(
    pinned.byId['table-Portal-frm'].buffer,
    pinned.byId['table-Portal-myd'].buffer,
  );
  const spawnGroupTable = readLegacyTableBuffers(
    pinned.byId['table-SpawnGroup-frm'].buffer,
    pinned.byId['table-SpawnGroup-myd'].buffer,
  );
  const objectSpawnTable = readLegacyTableBuffers(
    pinned.byId['table-ObjectSpawn-frm'].buffer,
    pinned.byId['table-ObjectSpawn-myd'].buffer,
  );
  const zoneData = normalizeZoneDataRows(zoneDataTable);
  const zoneDataMyd = pinned.byId['table-ZoneData-myd'].buffer;
  const zoneDataRecordSha256ByZone = new Map(
    zoneData.physical.map((row) => [
      row.zoneId,
      sha256(
        zoneDataMyd.subarray(
          row.physicalIndex * zoneDataTable.recordLength,
          (row.physicalIndex + 1) * zoneDataTable.recordLength,
        ),
      ),
    ]),
  );
  const sourceAnchors = extractSourceAnchors(pinned);
  const resources = buildResourceCatalog(
    pinned.byId['archive-info-grs'].buffer,
    pinned.byId['archive-etc-grs'].buffer,
  );
  const content = parsePinnedJson(pinned, 'import-content');
  const clientMapArchive = parsePinnedJson(pinned, 'import-client-map');
  const clientTerrainArchive = parsePinnedJson(pinned, 'import-client-terrain');
  const serverTerrainArchive = parsePinnedJson(pinned, 'import-server-terrain');
  const zoningPointsArchive = parsePinnedJson(pinned, 'import-zoning-points');
  const etcZonesArchive = parsePinnedJson(pinned, 'import-etc-zones');
  const e165 = parsePinnedJson(pinned, 'upstream-e165-gates');
  const e177Qst = parsePinnedJson(pinned, 'upstream-e177-qst');
  const e177Event = parsePinnedJson(pinned, 'upstream-e177-events');
  const e144 = parsePinnedJson(pinned, 'upstream-e144-transform');
  const orientationArchive = parsePinnedJson(pinned, 'upstream-orientation-qa');
  const e94 = parsePinnedJson(pinned, 'upstream-e94-objects');
  const e135 = parsePinnedJson(pinned, 'upstream-e135-ownership');
  const e140 = parsePinnedJson(pinned, 'upstream-e140-seam');

  const deploymentAllowlist = buildDeploymentAllowlistAudit(pinned);
  const tableCatalog = buildTableCatalog(
    zoneDataTable,
    zoningPointTable,
    portalTable,
    spawnGroupTable,
    objectSpawnTable,
  );
  const resourceAudit = buildResourceAudit({
    resources,
    etcZones: etcZonesArchive,
    clientRecords,
  });
  const clientSelectorAudit = buildClientSelectorAudit(
    clientRecords,
    zoneData.runtime,
  );
  const splitResolverComparison = buildSplitResolverComparison({
    clientRecords,
    zoneDataRuntime: zoneData.runtime,
  });
  const selectorFixtures = buildSelectorFixtures(
    clientRecords,
    zoneData.runtime,
  );
  const largeZoneFamilies = buildLargeZoneFamilies(
    clientRecords,
    zoneData.runtime,
  );
  const spawnSummary = buildSpawnSummary(
    spawnGroupTable.rows,
    new Map(clientRecords.map((row) => [row.id, row])),
  );
  const heightAudit = buildHeightAudit({
    server410Buffer: pinned.byId['terrain-server-410-raw'].buffer,
    client410Buffer: pinned.byId['terrain-client-410-raw'].buffer,
    server499Buffer: pinned.byId['terrain-server-499-raw'].buffer,
    v420Decoded: resources.v420Decoded,
  });
  const portalAnalysis = buildPortalAnalysis({
    pinned,
    table: portalTable,
    content,
  });
  const gateAnalysis = buildGateAnalysis(e165, zoningPointTable.rows);
  const doorEventAnalysis = buildDoorEventAnalysis({
    e94,
    e177Event,
    e177Qst,
    spawnGroupTable,
    objectSpawnTable,
  });
  const zoningPointAnalysis = buildZoningPointAnalysis({ zoningPointTable });
  const zoningPointArchiveCrossCheck = buildZoningPointArchiveCrossCheck({
    archive: zoningPointsArchive,
    zoningPointTable,
  });
  const mapComposition = buildMapComposition(clientMapArchive);
  const terrainArchiveAudit = buildTerrainArchiveAudit({
    clientTerrain: clientTerrainArchive,
    serverTerrain: serverTerrainArchive,
    e144,
  });
  const indoorContract = buildIndoorContract(indoor);
  const seamAudit = buildSeamAudit(e140);
  const orientationAudit = buildOrientationAudit({
    orientation: orientationArchive,
    e144,
    sourceAnchors,
  });
  const masterMatrix = buildZone49MasterMatrix({
    clientRecords,
    zoneData,
    zoneDataRecordSha256ByZone,
    resourcesAudit: resourceAudit,
    clientSelectorAudit,
    spawnGroupTable,
    zoningPointTable,
    portalTable,
    serverTerrain: serverTerrainArchive,
    clientTerrain: clientTerrainArchive,
    indoor,
    clientMap: clientMapArchive,
  });
  const outputRows = buildOutputRows({
    e94,
    e135,
    e140,
    e144,
    e165,
    e177Event,
    e177Qst,
    doorEvent: doorEventAnalysis,
    seamAudit,
    orientation: orientationArchive,
  });

  const totals = {
    inputPinCount: pinnedIdentities.length,
    sourceAnchorSourceCount: sourceAnchors.length,
    sourceAnchorCount: sourceAnchors.reduce(
      (total, entry) => total + entry.anchors.length,
      0,
    ),
    clientZoneCount: clientRecords.length,
    activeZoneCount: masterMatrix.partition.active,
    legacySplitZoneCount: masterMatrix.partition.legacySplit,
    shadowZoneCount: masterMatrix.partition.serverOnlyShadow,
    placeholderZoneCount: masterMatrix.partition.clientNameOnlyPlaceholder,
    activeParentCount: masterMatrix.activeRoles.parents,
    activeInteriorCount: masterMatrix.activeRoles.interiors,
    activeStandaloneCount: masterMatrix.activeRoles.standalone,
    zoneDataRowCount: zoneDataTable.rows.length,
    zoningPointRowCount: zoningPointTable.rows.length,
    portalRowCount: portalTable.rows.length,
    spawnGroupRowCount: spawnGroupTable.rows.length,
    objectSpawnRowCount: objectSpawnTable.rows.length,
    splitResolverComparedCount: splitResolverComparison.comparedRowCount,
    splitResolverParityCount: splitResolverComparison.parityRowCount,
    splitResolverDivergentCount: splitResolverComparison.divergentRowCount,
    selectorFixtureCount: selectorFixtures.length,
    largeZoneFamilyCount: largeZoneFamilies.length,
    rawZoningPointComponentCount: zoningPointAnalysis.componentCount,
    rawZoningPointEdgeCount: zoningPointAnalysis.directedEdgeCount,
    activeRawGraphComponentCount:
      zoningPointAnalysis.activeRawGraph.componentCount,
    webActiveGraphUndirectedEdgeCount:
      zoningPointAnalysis.webActiveGraph.undirectedEdgeCount,
    ticketCount: zoningPointAnalysis.ticketRowCount,
    portalDestinationZoneCount: portalAnalysis.destinationZoneCount,
    portalUnconsumedRowCount: portalAnalysis.unconsumedRowCount,
    gateCount: gateAnalysis.gateCount,
    gateRuntimeOpenComponentCount: gateAnalysis.runtimeOpenComponentCount,
    doorObjectCount: doorEventAnalysis.doorObjectCount,
    barrierObjectCount: doorEventAnalysis.barrierObjectCount,
    failedObjectSpawnJoinRowCount: doorEventAnalysis.failedJoinRowCount,
    serverFrozenTerrainCount: terrainArchiveAudit.serverFrozenTerrainCount,
    clientRegisteredTerrainCount: terrainArchiveAudit.clientRegisteredTerrainCount,
    legacyWorldBaseMapCount: mapComposition.legacyWorldCount,
    legacyWorldBaseMapLayerCount: mapComposition.legacyWorldBaseMapLayerCount,
    base410ExactRgbPixels:
      seamAudit.base410.comparison.exactRgbPixels,
    height410Samples: heightAudit.formats.height410.width
      * heightAudit.formats.height410.height,
    height410RowFlippedExact:
      heightAudit.serverNaturalClientRowFlipped.exactCount,
    runtimeOpenResidualCount: RESIDUAL_SPECS.length,
    runtimeClosedResidualCount: 0,
    outputFileCount: OUTPUT_NAMES.length,
  };

  const upstreamCrossCheck = {
    E135: {
      summary: outputRows.E135,
      matrixRowCount: e135.rows?.length ?? null,
      openResidualCount: e135.residuals?.filter((row) => row.status === 'open').length ?? null,
      staticParityWithRecomputation: (
        e135.summary?.rowCount === masterMatrix.matrixRowCount
        && e135.summary?.splitResolverComparison?.divergentRowCount
          === splitResolverComparison.divergentRowCount
        && e135.summary?.splitResolverComparison?.parentFallbackRowCount
          === splitResolverComparison.parentFallbackRowCount
        && e135.summary?.splitResolverComparison?.activeCandidateRowCount
          === splitResolverComparison.activeCandidateRowCount
      ),
    },
    E140: {
      summary: outputRows.E140,
      canonical499LayerCount: seamAudit.canonical499LayerCount,
      canonical499CoverageRatio: seamAudit.canonical499CoverageRatio,
      pngSeams: seamAudit.pngSeamAugmentation,
      ddsSeams: seamAudit.ddsSeamAugmentation,
      staticParityWithRecomputation: (
        e140.base410?.comparison?.exactRgbPixels
          === seamAudit.base410.comparison.exactRgbPixels
        && e140.base410?.comparison?.totalPixels
          === seamAudit.base410.comparison.totalPixels
        && seamAudit.pngSeamAugmentation.legacySeams === 29
        && seamAudit.pngSeamAugmentation.canonicalSeams === 32
      ),
    },
    E144: {
      summary: outputRows.E144,
      indoorRowCountMatches: e144.indoorContract?.rowCount === indoor.rowCount,
      missingInteriorIdsMatch: (
        [...(e144.indoorContract?.missingActiveInteriorIds ?? [])]
          .sort()
          .join(',')
        === [...indoorContract.activeInteriorIdsMissing].sort().join(',')
      ),
      serverTerrainMissingIdsMatch: (
        [...(e144.terrain?.serverTerrainMissingIds ?? [])]
          .sort()
          .join(',')
        === [...terrainArchiveAudit.activeZonesMissingServerTerrainIds]
          .map(String)
          .sort()
          .join(',')
      ),
    },
    E165: {
      summary: outputRows.E165,
      gateCountMatches: e165.gates?.length === gateAnalysis.gateCount,
      bindingCountsMatch: e165.summary?.bindingClassCounts?.direct
        === gateAnalysis.bindingClassCounts.direct
        && e165.summary?.bindingClassCounts?.heuristic
          === gateAnalysis.bindingClassCounts.heuristic
        && e165.summary?.bindingClassCounts?.['no-evidence']
          === gateAnalysis.bindingClassCounts['no-evidence'],
      runtimeOpenCountMatches:
        e165.summary?.runtimeOpenComponentCount
          === gateAnalysis.runtimeOpenComponentCount,
    },
    E177: {
      summary: outputRows.E177,
      eventRowsZero: e177Qst.counts?.['NewWorld.Event'] === 0,
      spawnGroupCountMatches:
        e177Qst.counts?.['NewWorld.SpawnGroup'] === spawnGroupTable.rows.length,
    },
    E94: {
      summary: outputRows.E94,
      doorCountMatches: e94.doors?.count === doorEventAnalysis.doorObjectCount,
      barrierCountMatches:
        e94.barriers?.count === doorEventAnalysis.barrierObjectCount,
      spawnCountMatches:
        e94.summary?.objectSpawnRows === objectSpawnTable.rows.length,
    },
    orientation: outputRows.orientation,
    zoningPointArchive: zoningPointArchiveCrossCheck,
  };

  const evidenceDocument = buildEvidenceDocument({
    pinnedIdentities,
    sourceAnchors,
    deploymentAllowlist,
    tableCatalog,
    totals,
    outputRows,
    resourceAudit,
    upstreamCrossCheck,
  });
  const largeZoneContents = {
    familyCount: largeZoneFamilies.length,
    families: largeZoneFamilies,
    splitResolverComparison,
    selectorFixtures,
    selectorAudit: {
      rule: clientSelectorAudit.rule,
      selectorEligibleCount: clientSelectorAudit.selectorEligibleCount,
      selectorIneligibleCount: clientSelectorAudit.selectorIneligibleCount,
      ineligibleZoneIds: clientSelectorAudit.ineligibleZoneIds,
      sharedRectCollisions: clientSelectorAudit.sharedRectCollisions,
      unreachableEligibleZoneIds: clientSelectorAudit.unreachableEligibleZoneIds,
      zone599Correction: clientSelectorAudit.zone599Correction,
      probes: clientSelectorAudit.probes,
    },
    mapComposition,
    terrainArchiveAudit,
    indoorContract,
    seamAudit,
    residualIds: ['E183-R01', 'E183-R02', 'E183-R03', 'E183-R07', 'E183-R10'],
  };
  const teleportContents = buildPortalInteractionDocumentContents({
    zoningPointAnalysis,
    zoningPointArchiveCrossCheck,
    portalAnalysis,
    gateAnalysis,
    doorEventAnalysis,
    content,
    sourceAnchors,
  });
  const reachabilityContents = {
    graphReachability: {
      rawGraph: {
        nodeCount: zoningPointAnalysis.nodeCount,
        nodeZoneIds: zoningPointAnalysis.nodeZoneIds,
        directedEdgeCount: zoningPointAnalysis.directedEdgeCount,
        undirectedEdgeCount: zoningPointAnalysis.undirectedEdgeCount,
        componentCount: zoningPointAnalysis.componentCount,
        components: zoningPointAnalysis.components,
      },
      activeRawGraph: zoningPointAnalysis.activeRawGraph,
      combinedZoneMapping: zoningPointAnalysis.combinedZoneMapping,
      webActiveGraph: zoningPointAnalysis.webActiveGraph,
      reachabilitySpotlights: zoningPointAnalysis.reachabilitySpotlights,
      legacyClaimAudit: zoningPointAnalysis.legacyClaimAudit,
      crossParentLegacyRows: zoningPointAnalysis.crossParentLegacyRows,
      directedReachabilityByStart:
        zoningPointAnalysis.directedReachabilityByStart,
    },
    resourceCatalog: resourceAudit,
    selectorGeometryAudit: {
      rule: clientSelectorAudit.rule,
      selectorEligibleCount: clientSelectorAudit.selectorEligibleCount,
      selectorIneligibleCount: clientSelectorAudit.selectorIneligibleCount,
      ineligibleZoneIds: clientSelectorAudit.ineligibleZoneIds,
      sharedRectCollisions: clientSelectorAudit.sharedRectCollisions,
      unreachableEligibleZoneIds: clientSelectorAudit.unreachableEligibleZoneIds,
      zone599Correction: clientSelectorAudit.zone599Correction,
      probes: clientSelectorAudit.probes,
    },
    heightAudit,
    orientationAudit,
    spawnSummary,
    seamAndCompositionCrossCheck: {
      canonical499LayerCount: seamAudit.canonical499LayerCount,
      canonical499CoverageRatio: seamAudit.canonical499CoverageRatio,
      base410ExactRgbPixels:
        seamAudit.base410.comparison.exactRgbPixels,
      base410TotalPixels:
        seamAudit.base410.comparison.totalPixels,
      seam407To410PngMismatchRatio:
        seamAudit.seam407To410.png.mismatchRatio,
      seam407To410DdsMismatchRatio:
        seamAudit.seam407To410.dds.mismatchRatio,
      classification: seamAudit.seam407To410.classification,
      runtimeClosed: false,
    },
    runtimeClaim: false,
    residualIds: ['E183-R03', 'E183-R04', 'E183-R07', 'E183-R10'],
  };
  const implementationContents = buildResidualContract();

  const contentDocuments = {
    'evidence.json': {
      ...artifactBase(
        'evidence.json',
        'evidence',
        'Bind E183 read-only inputs, source anchors, table dimensions, recomputation totals, upstream cross-checks and output exact-set.',
      ),
      ...evidenceDocument,
    },
    'zone49-master-matrix.json': {
      ...artifactBase(
        'zone49-master-matrix.json',
        'zone49-master-matrix',
        'Freeze all 49 client zone identities, ownership, selector records, ZoneData, resources, terrain, maps, spawns and contact counts.',
      ),
      ...masterMatrix,
    },
    'large-zone-composition.json': {
      ...artifactBase(
        'large-zone-composition.json',
        'large-zone-composition',
        'Recompute five family partitions, 47 split-resolver centers, selector fixtures, 30 legacy map layers, terrain and 499/410 seams.',
      ),
      ...largeZoneContents,
    },
    'teleport-interaction-layer-graph.json': {
      ...artifactBase(
        'teleport-interaction-layer-graph.json',
        'teleport-interaction-layer-graph',
        'Bind raw ZoningPoint rows, tickets, portals, gates and door/event joins without inventing cross-layer edges.',
      ),
      ...teleportContents,
    },
    'reachability-and-orientation-audit.json': {
      ...artifactBase(
        'reachability-and-orientation-audit.json',
        'reachability-and-orientation-audit',
        'Audit raw/Web graph reachability, resources, selectors, height grids, map-arrow and NIF handedness.',
      ),
      ...reachabilityContents,
    },
    'implementation-contract.json': {
      ...artifactBase(
        'implementation-contract.json',
        'implementation-contract',
        'Hold E183-R01 through E183-R10 open with explicit runtime acceptance, ordering and prohibited claims.',
      ),
      ...implementationContents,
    },
  };
  const invariants = verifyArtifactInvariants({
    evidence: contentDocuments['evidence.json'],
    zone49MasterMatrix: contentDocuments['zone49-master-matrix.json'],
    largeZoneComposition: contentDocuments['large-zone-composition.json'],
    teleportInteractionLayerGraph:
      contentDocuments['teleport-interaction-layer-graph.json'],
    reachabilityOrientationAudit:
      contentDocuments['reachability-and-orientation-audit.json'],
    implementationContract: contentDocuments['implementation-contract.json'],
  });
  const expectedTexts = {};
  const expectedBuffers = {};
  const nonManifestIdentities = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, `output/${name}`);
    const buffer = Buffer.from(text, 'utf8');
    expectedTexts[name] = text;
    expectedBuffers[name] = buffer;
    nonManifestIdentities[name] = {
      kind: 'content-json',
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    };
  }
  const manifestDocument = buildManifestDocument({
    files: nonManifestIdentities,
    invariants,
    totals,
    inputPins: pinnedIdentities,
  });
  const manifestText = stableJson(manifestDocument);
  assertNoSecretPatterns(manifestText, 'output/manifest.json');
  const manifestBuffer = Buffer.from(manifestText, 'utf8');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = manifestBuffer;
  verifyManifestDocument(manifestDocument, contentDocuments, invariants);
  return {
    expectedTexts,
    expectedBuffers,
    contentDocuments,
    manifestDocument,
    invariants,
    inputPins: pinnedIdentities,
    totals,
    derived: {
      matrixRows: masterMatrix.matrixRowCount,
      largeZoneFamilies: largeZoneFamilies.length,
      zoningPointRows: zoningPointAnalysis.rawRowCount,
      portalRows: portalAnalysis.rawRowCount,
      gateRows: gateAnalysis.gateCount,
      openResiduals: implementationContents.runtimeOpenCount,
      exactSetFiles: OUTPUT_NAMES.length,
    },
  };
}

function sameJson(left, right) {
  return stableJson(left) === stableJson(right);
}

function expectCheck(checks, id, condition, detail = '') {
  checks.push({
    id,
    pass: Boolean(condition),
    detail: condition ? '' : detail,
  });
}

function arrayOf(value) {
  return Array.isArray(value) ? value : [];
}

function sortedNumbers(values) {
  return arrayOf(values)
    .map(Number)
    .filter(Number.isFinite)
    .sort((left, right) => left - right);
}

export function verifyArtifactInvariants({
  evidence,
  zone49MasterMatrix,
  largeZoneComposition,
  teleportInteractionLayerGraph,
  reachabilityOrientationAudit,
  implementationContract,
}) {
  const checks = [];
  const expectedMetadata = (document, fileName) => (
    document?.schema === OUTPUT_SCHEMAS[fileName]
      && document?.schemaVersion === SCHEMA_VERSION
      && document?.evidenceId === ROUND.evidenceId
      && sameJson(document?.parentEvidenceIds, ROUND.parentEvidenceIds)
      && document?.round === ROUND.round
      && document?.issue === ROUND.issue
      && document?.date === ROUND.date
      && document?.routeKey === ROUND.routeKey
      && sameJson(document?.routeIds, ROUND.routeIds)
      && document?.status === ROUND.status
      && document?.title === ROUND.title
      && document?.generatedAt === GENERATED_AT
      && document?.staticOnly === true
      && document?.runtimeClaim === false
      && typeof document?.purpose === 'string'
      && document.purpose.length > 0
  );

  expectCheck(
    checks,
    'E183-A001-evidence-metadata',
    expectedMetadata(evidence, 'evidence.json'),
    'evidence metadata drift',
  );
  expectCheck(
    checks,
    'E183-A002-readonly-boundary',
    sameJson(evidence?.readonlyBoundary, READONLY_BOUNDARY),
    JSON.stringify(evidence?.readonlyBoundary),
  );
  expectCheck(
    checks,
    'E183-A003-input-pins',
    arrayOf(evidence?.inputPins).length === INPUT_PINS.length
      && new Set(arrayOf(evidence?.inputPins).map((pin) => pin.id)).size
        === INPUT_PINS.length
      && new Set(arrayOf(evidence?.inputPins).map((pin) => pin.path)).size
        === INPUT_PINS.length
      && arrayOf(evidence?.inputPins).every((pin) => pin.matched === true)
      && sameJson(
        evidence?.inputPins,
        INPUT_PINS.map((pin) => ({ ...pinIdentity(pin), matched: true })),
      ),
    'input pin identity drift',
  );

  const sourceAnchors = arrayOf(evidence?.sourceAnchors);
  const expectedSourceAnchorIds = Object.entries(SOURCE_ANCHOR_SPECS);
  const expectedAnchorCount = expectedSourceAnchorIds.reduce(
    (total, [, specs]) => total + specs.length,
    0,
  );
  const sourceAnchorsValid = (
    sourceAnchors.length === expectedSourceAnchorIds.length
    && sourceAnchors.reduce(
      (total, entry) => total + arrayOf(entry.anchors).length,
      0,
    ) === expectedAnchorCount
    && expectedSourceAnchorIds.every(([pinId, specs], index) => {
      const actual = sourceAnchors[index];
      const pin = INPUT_PINS.find((entry) => entry.id === pinId);
      return actual?.id === pinId
        && actual?.path === pin?.path
        && actual?.bytes === pin?.bytes
        && actual?.sha256 === pin?.sha256
        && sameJson(
          arrayOf(actual?.anchors).map((anchor) => anchor.id),
          specs.map(([anchorId]) => anchorId),
        )
        && arrayOf(actual?.anchors).every((anchor) => (
          Number.isInteger(anchor.line)
          && anchor.line > 0
          && typeof anchor.text === 'string'
          && anchor.text.length > 0
        ));
    })
  );
  expectCheck(
    checks,
    'E183-A004-source-anchors',
    sourceAnchorsValid,
    JSON.stringify({
      expectedSources: expectedSourceAnchorIds.length,
      expectedAnchors: expectedAnchorCount,
      actualSources: sourceAnchors.length,
      actualAnchors: sourceAnchors.reduce(
        (total, entry) => total + arrayOf(entry.anchors).length,
        0,
      ),
    }),
  );
  expectCheck(
    checks,
    'E183-A005-deployment-allowlist',
    evidence?.deploymentAllowlist?.numericZoneCount === 17
      && sortedNumbers(evidence?.deploymentAllowlist?.numericZoneIds).join(',')
        === [...ACTIVE_ZONE_IDS].join(',')
      && evidence?.deploymentAllowlist?.numericSetEqualsActive17 === true
      && evidence?.deploymentAllowlist?.active17OrderMatchesClientActiveSet
        === true
      && evidence?.deploymentAllowlist?.containsZeroSlot === true
      && evidence?.deploymentAllowlist?.rawTokens?.length === 18
      && evidence?.deploymentAllowlist?.tokenCount === 18
      && arrayOf(evidence?.historicalDeploymentCandidates).length === 6
      && evidence?.deploymentAllowlist?.candidateContinuity
        ?.beta2AndTestShareSha256 === true,
    JSON.stringify(evidence?.deploymentAllowlist),
  );

  const tables = evidence?.tableCatalog ?? {};
  const expectedTables = {
    zoneData: [341, 55, 55, 23],
    zoningPoint: [63, 110, 110, 17],
    portal: [31, 42, 42, 8],
    spawnGroup: [46, 32069, 32069, 14],
    objectSpawn: [17, 2378, 2378, 4],
  };
  expectCheck(
    checks,
    'E183-A006-legacy-table-dimensions',
    Object.entries(expectedTables).every(([name, dimensions]) => {
      const table = tables[name];
      return table?.recordLength === dimensions[0]
        && table?.physicalRowCount === dimensions[1]
        && table?.activeRowCount === dimensions[2]
        && table?.columnCount === dimensions[3]
        && arrayOf(table?.columns).length === dimensions[3];
    }),
    JSON.stringify(
      Object.fromEntries(
        Object.keys(expectedTables).map((name) => [
          name,
          [
            tables[name]?.recordLength,
            tables[name]?.physicalRowCount,
            tables[name]?.activeRowCount,
            tables[name]?.columnCount,
          ],
        ]),
      ),
    ),
  );
  expectCheck(
    checks,
    'E183-A007-upstream-output-rows',
    evidence?.outputRows?.E165?.gateCount === 36
      && evidence?.outputRows?.E165?.runtimeOpenComponentCount === 216
      && evidence?.outputRows?.E177?.eventTableRows === 0
      && evidence?.outputRows?.E177?.spawnGroupRows === 32069
      && evidence?.outputRows?.E177?.doorJoinCounts?.doorObjectCount === 5
      && evidence?.outputRows?.E177?.doorJoinCounts?.barrierObjectCount === 6
      && evidence?.outputRows?.E177?.doorJoinCounts?.failedJoinRowCount === 2
      && evidence?.outputRows?.E144?.indoorRowCount === 10
      && sameJson(
        evidence?.outputRows?.E144?.missingActiveInteriorIds,
        ['120', '520'],
      )
      && sameJson(
        evidence?.outputRows?.E144?.serverTerrainMissingIds,
        ['120', '220', '320', '520'],
      )
      && evidence?.outputRows?.orientation?.expectedOrientation
        === 'world-y-down'
      && evidence?.outputRows?.orientation?.renderChainPassed === true
      && evidence?.outputRows?.E94?.objectRows === 1204
      && evidence?.outputRows?.E94?.doorCount === 5
      && evidence?.outputRows?.E94?.barrierCount === 6
      && evidence?.outputRows?.E94?.fullyMatchedObjectSpawnRows === 2376
      && evidence?.outputRows?.E135?.splitResolverComparison
        ?.comparedRowCount === 47
      && evidence?.outputRows?.E140?.canonical499Layers === 11
      && evidence?.outputRows?.E140?.canonical499CoverageRatio === 0.5
      && evidence?.outputRows?.E140?.seam407To410PngMismatchRatio === 2.35
      && evidence?.outputRows?.E140?.seam407To410DdsMismatchRatio === 2.47,
    JSON.stringify(evidence?.outputRows),
  );
  expectCheck(
    checks,
    'E183-A008-output-set-contract',
    sameJson(evidence?.outputSet?.expectedFiles, OUTPUT_NAMES)
      && sameJson(evidence?.outputSet?.contentFiles, CONTENT_OUTPUT_NAMES)
      && sameJson(evidence?.outputSet?.schemas, OUTPUT_SCHEMAS)
      && evidence?.outputSet?.reportPath === REPORT_RELATIVE_PATH
      && evidence?.outputSet?.reportIsOutputSetMember === false,
    JSON.stringify(evidence?.outputSet),
  );

  expectCheck(
    checks,
    'E183-A009-master-metadata',
    expectedMetadata(zone49MasterMatrix, 'zone49-master-matrix.json'),
    'master matrix metadata drift',
  );
  const masterRows = arrayOf(zone49MasterMatrix?.rows);
  expectCheck(
    checks,
    'E183-A010-zone49-partition',
    zone49MasterMatrix?.matrixRowCount === 49
      && zone49MasterMatrix?.uniqueZoneIdCount === 49
      && masterRows.length === 49
      && sameJson(zone49MasterMatrix?.partition, {
        active: 17,
        clientNameOnlyPlaceholder: 2,
        legacySplit: 29,
        serverOnlyShadow: 1,
      })
      && sameJson(zone49MasterMatrix?.activeRoles, {
        interiors: 11,
        parents: 5,
        standalone: 1,
      }),
    JSON.stringify({
      matrixRowCount: zone49MasterMatrix?.matrixRowCount,
      uniqueZoneIdCount: zone49MasterMatrix?.uniqueZoneIdCount,
      partition: zone49MasterMatrix?.partition,
      activeRoles: zone49MasterMatrix?.activeRoles,
    }),
  );
  expectCheck(
    checks,
    'E183-A011-zone-identity-sets',
    sameJson(sortedNumbers(zone49MasterMatrix?.activeZoneIds), ACTIVE_ZONE_IDS)
      && sameJson(
        sortedNumbers(zone49MasterMatrix?.legacySplitZoneIds),
        [...LEGACY_SPLIT_ZONE_IDS].sort((left, right) => left - right),
      )
      && sameJson(zone49MasterMatrix?.shadowZoneIds, SHADOW_ZONE_IDS)
      && sameJson(
        sortedNumbers(zone49MasterMatrix?.placeholderZoneIds),
        [...PLACEHOLDER_ZONE_IDS].sort((left, right) => left - right),
      ),
    JSON.stringify({
      active: zone49MasterMatrix?.activeZoneIds,
      legacy: zone49MasterMatrix?.legacySplitZoneIds,
      shadow: zone49MasterMatrix?.shadowZoneIds,
      placeholders: zone49MasterMatrix?.placeholderZoneIds,
    }),
  );
  const row410 = masterRows.find((row) => row.numericId === 410);
  const row420 = masterRows.find((row) => row.numericId === 420);
  const row599 = masterRows.find((row) => row.numericId === 599);
  expectCheck(
    checks,
    'E183-A012-master-row-order-and-ownership',
    masterRows.every((row, index) => (
      row.order === index
        && row.orderOneBased === index + 1
        && Number.isInteger(row.sourceLineOneBased)
        && row.sourceLineOneBased > 0
        && row.zoneId === String(row.numericId)
        && row.active17 === ACTIVE_ZONE_IDS.includes(row.numericId)
    ))
      && row410?.owner?.ownershipHostZoneId === 499
      && row410?.activeRole === 'active-standalone'
      && row410?.map?.canonical499LayerAddition?.worldZoneId === 499
      && row420?.zoneData?.present === true
      && row420?.indoor?.zoneId === '420'
      && row599?.owner?.familyParentZoneId === 599,
    JSON.stringify({
      row410Owner: row410?.owner,
      row420ZoneDataPresent: row420?.zoneData?.present,
      row599Owner: row599?.owner,
    }),
  );
  expectCheck(
    checks,
    'E183-A013-zonedata-coverage',
    sameJson(zone49MasterMatrix?.zoneDataCoverage, {
      coveredClientCount: 47,
      extraServerZoneIds: [3, 4, 5, 6, 7, 8, 99, 205],
      missingClientZoneIds: [1, 107],
      tableRowCount: 55,
    }),
    JSON.stringify(zone49MasterMatrix?.zoneDataCoverage),
  );
  expectCheck(
    checks,
    'E183-A014-master-shadow-and-content-bounds',
    row420?.zoneData?.bounds?.width === 5000
      && row420?.zoneData?.bounds?.height === 5000
      && row420?.zoneData?.bounds?.area === 25000000
      && row420?.zoneData?.typeLabels?.includes('indoor') === true
      && row420?.zoneData?.typeLabels?.includes('height') === true
      && sameJson(row420?.resources?.direct, {
        auxiliaryNifEntryName: '/v420.NIF',
        auxiliaryNifPresent: true,
        mainNifEntryName: '/z420.NIF',
        mainNifPresent: true,
        rawEntryName: '/v420.raw',
        rawPresent: true,
        tobEntryName: '/z420.tob',
        tobPresent: false,
      })
      && sameJson(row420?.spawnGroups, { rawCount: 0 })
      && sameJson(row420?.portals, { destinationRowCount: 0 }),
    JSON.stringify({
      bounds: row420?.zoneData?.bounds,
      resources: row420?.resources?.direct,
      spawnGroups: row420?.spawnGroups,
      portals: row420?.portals,
    }),
  );
  expectCheck(
    checks,
    'E183-A015-master-static-boundary',
    zone49MasterMatrix?.runtimeClaim === false
      && row410?.owner?.ownershipDecision
        === 'active-standalone-assets-with-499-combined-membership',
    JSON.stringify(row410?.owner),
  );

  expectCheck(
    checks,
    'E183-A016-large-zone-metadata',
    expectedMetadata(largeZoneComposition, 'large-zone-composition.json'),
    'large-zone metadata drift',
  );
  const split = largeZoneComposition?.splitResolverComparison;
  expectCheck(
    checks,
    'E183-A017-split-resolver-comparison',
    split?.comparedRowCount === 47
      && split?.notApplicableRowCount === 2
      && sameJson(split?.notApplicableZoneIds, [1, 107])
      && split?.parityRowCount === 4
      && sameJson(split?.parityZoneIds, [122, 322, 410, 420])
      && split?.divergentRowCount === 43
      && split?.parentFallbackRowCount === 25
      && split?.activeCandidateRowCount === 18
      && split?.otherDivergentRowCount === 0
      && sameJson(
        split?.rows?.filter((row) => row.parity !== null).length,
        47,
      ),
    JSON.stringify({
      compared: split?.comparedRowCount,
      parity: split?.parityZoneIds,
      divergent: split?.divergentRowCount,
      fallback: split?.parentFallbackRowCount,
      candidate: split?.activeCandidateRowCount,
      other: split?.otherDivergentRowCount,
    }),
  );
  const familyAreas = Object.fromEntries(
    arrayOf(largeZoneComposition?.families).map((family) => [
      family.parentZoneId,
      {
        areas: family.withinParentSplitPartition?.areas,
        parentArea: family.parentArea,
        totalArea: family.withinParentSplitPartition?.totalArea,
      },
    ]),
  );
  expectCheck(
    checks,
    'E183-A018-family-area-partitions',
    largeZoneComposition?.familyCount === 5
      && sameJson(familyAreas, {
        199: {
          areas: {
            100: 25000000,
            101: 25000000,
            102: 25000000,
            103: 25000000,
            104: 25000000,
            131: 12500000,
            199: 62500000,
          },
          parentArea: 200000000,
          totalArea: 200000000,
        },
        299: {
          areas: {
            200: 25000000,
            201: 25000000,
            202: 25000000,
            203: 25000000,
            204: 25000000,
            221: 5000000,
            299: 110000000,
          },
          parentArea: 240000000,
          totalArea: 240000000,
        },
        399: {
          areas: {
            300: 25000000,
            301: 25000000,
            302: 25000000,
            303: 25000000,
            304: 25000000,
            399: 75000000,
          },
          parentArea: 200000000,
          totalArea: 200000000,
        },
        499: {
          areas: {
            400: 25000000,
            401: 25000000,
            402: 25000000,
            403: 25000000,
            404: 25000000,
            405: 25000000,
            406: 25000000,
            407: 25000000,
            408: 25000000,
            409: 25000000,
            410: 25000000,
            499: 275000000,
          },
          parentArea: 550000000,
          totalArea: 550000000,
        },
        599: {
          areas: {
            500: 25000000,
            501: 25000000,
            502: 25000000,
            503: 25000000,
          },
          parentArea: 100000000,
          totalArea: 100000000,
        },
      }),
    JSON.stringify(familyAreas),
  );
  const fixtures = arrayOf(largeZoneComposition?.selectorFixtures);
  expectCheck(
    checks,
    'E183-A019-selector-fixtures',
    fixtures.length === 7
      && sameJson(
        fixtures.map((row) => [
          row.id,
          row.originalFullSplit,
          row.webActiveSplit,
          row.clientSelectorZoneId,
        ]),
        [
          ['499.center410', 410, 410, 410],
          ['499.lowerBand400Shadow', 400, 499, 400],
          ['499.inclusiveBoundary400V410', 400, 410, 410],
          ['199.legacy100Shadow', 100, 199, 100],
          ['199.legacy101VActive121', 101, 121, 101],
          ['599.legacy500Shadow', 500, 599, 501],
          ['599.active520OutsideParity', 520, 520, 0],
        ],
      ),
    JSON.stringify(
      fixtures.map((row) => ({
        id: row.id,
        originalFullSplit: row.originalFullSplit,
        webActiveSplit: row.webActiveSplit,
        clientSelectorZoneId: row.clientSelectorZoneId,
      })),
    ),
  );
  const selectorAudit = largeZoneComposition?.selectorAudit;
  expectCheck(
    checks,
    'E183-A020-selector-geometry-audit',
    selectorAudit?.rule?.rectangleConvention === 'half-open integer chunk rectangle'
      && selectorAudit?.rule?.flagGate === '(runtimeFlags & 2) !== 0'
      && selectorAudit?.rule?.precedence
        === 'first matching selector-eligible record in zones.txt file order'
      && selectorAudit?.rule?.outsideResult === 0
      && selectorAudit?.selectorEligibleCount === 36
      && selectorAudit?.selectorIneligibleCount === 13
      && sameJson(selectorAudit?.ineligibleZoneIds, [
        107, 120, 121, 131, 122, 220, 221, 222,
        320, 321, 322, 420, 520,
      ])
      && selectorAudit?.sharedRectCollisions?.length === 4
      && selectorAudit?.sharedRectCollisions?.some((row) => (
        row.rect === '1020,1040,10,10'
        && sameJson(row.zoneIds, [400, 499])
      ))
      && sameJson(
        selectorAudit?.unreachableEligibleZoneIds,
        [199, 299, 399, 499],
      )
      && sameJson(selectorAudit?.zone599Correction, {
        correctedRegionCounts: {
          500: 100,
          501: 100,
          502: 100,
          503: 100,
        },
        declaredYMin: 1006,
        deltaChunks: -10,
        mappedYMin: 996,
        rawRegionCounts: {
          500: 100,
          501: 100,
          599: 200,
        },
      }),
    JSON.stringify(selectorAudit),
  );
  const mapComposition = largeZoneComposition?.mapComposition;
  expectCheck(
    checks,
    'E183-A021-map-composition',
    mapComposition?.legacyWorldCount === 6
      && mapComposition?.legacyWorldBaseMapLayerCount === 30
      && sameJson(
        arrayOf(mapComposition?.worldRows).map((world) => ({
          coverageRatio: roundTo(world.coverage?.coverageRatio, 12),
          layerCount: world.layerCount,
          worldZoneId: world.worldZoneId,
        })),
        [
          { coverageRatio: 0.625, layerCount: 5, worldZoneId: '199' },
          {
            coverageRatio: 0.520833333333,
            layerCount: 5,
            worldZoneId: '299',
          },
          { coverageRatio: 0.625, layerCount: 5, worldZoneId: '399' },
          { coverageRatio: 1, layerCount: 1, worldZoneId: '410' },
          {
            coverageRatio: 0.454545454545,
            layerCount: 10,
            worldZoneId: '499',
          },
          { coverageRatio: 1, layerCount: 4, worldZoneId: '599' },
        ],
      ),
    JSON.stringify(mapComposition?.worldRows),
  );
  expectCheck(
    checks,
    'E183-A022-canonical-499-composition',
    sameJson(mapComposition?.canonical499, {
      addsZone410Layer: true,
      canonicalCoverageRatio: 0.5,
      canonicalCoveredArea: 275000000,
      canonicalLayerCount: 11,
      canonicalLayerZoneIds: [
        '400', '401', '402', '403', '404', '405',
        '406', '407', '408', '409', '410',
      ],
      evidenceGrade: 'B-inferred-runtime-policy',
      legacyCoverageRatio: 0.454545454545,
      legacyCoveredArea: 250000000,
      legacyLayerCount: 10,
      legacyLayerZoneIds: [
        '400', '401', '402', '403', '404', '405', '406', '407', '408', '409',
      ],
      policy: 'web-combined-parent-composition-policy',
      runtimeClaim: false,
      standalone410RemainsSeparate: true,
      worldArea: 550000000,
    }),
    JSON.stringify(mapComposition?.canonical499),
  );
  const terrainArchive = largeZoneComposition?.terrainArchiveAudit;
  expectCheck(
    checks,
    'E183-A023-terrain-archive-registration',
    terrainArchive?.serverFrozenTerrainCount === 13
      && sameJson(terrainArchive?.serverFrozenTerrainZoneIds, [
        121, 122, 131, 199, 221, 222, 299, 321, 322, 399, 410, 499, 599,
      ])
      && sameJson(
        terrainArchive?.activeZonesMissingServerTerrainIds,
        [120, 220, 320, 520],
      )
      && terrainArchive?.clientRegisteredTerrainCount === 2
      && sameJson(terrainArchive?.clientRegisteredTerrainZoneIds, [100, 410])
      && sameJson(terrainArchive?.activeInteriorsWithClientTerrainIds, []),
    JSON.stringify({
      serverFrozenTerrainCount: terrainArchive?.serverFrozenTerrainCount,
      serverIds: terrainArchive?.serverFrozenTerrainZoneIds,
      clientRegisteredTerrainCount:
        terrainArchive?.clientRegisteredTerrainCount,
      clientIds: terrainArchive?.clientRegisteredTerrainZoneIds,
    }),
  );
  expectCheck(
    checks,
    'E183-A024-indoor-contract',
    largeZoneComposition?.indoorContract?.rowCount === 10
      && sameJson(largeZoneComposition?.indoorContract?.zoneIds, [
        '121', '131', '122', '221', '220',
        '320', '222', '321', '322', '420',
      ])
      && sameJson(
        largeZoneComposition?.indoorContract?.activeInteriorIdsMissing,
        ['120', '520'],
      )
      && largeZoneComposition?.indoorContract?.includesShadow420 === true,
    JSON.stringify(largeZoneComposition?.indoorContract),
  );
  const seamAudit = largeZoneComposition?.seamAudit;
  expectCheck(
    checks,
    'E183-A025-seam-audit',
    seamAudit?.canonical499LayerCount === 11
      && seamAudit?.legacy499LayerCount === 10
      && seamAudit?.legacy499CoveredArea === 250000000
      && seamAudit?.canonical499CoveredArea === 275000000
      && seamAudit?.legacy499CoverageRatio === 0.454545454545
      && seamAudit?.canonical499CoverageRatio === 0.5
      && seamAudit?.base410?.dimensions?.width === 1024
      && seamAudit?.base410?.dimensions?.height === 1024
      && seamAudit?.base410?.comparison?.exactRgbPixels === 4672
      && seamAudit?.base410?.comparison?.totalPixels === 1048576
      && seamAudit?.pngSeamAugmentation?.legacySeams === 29
      && seamAudit?.pngSeamAugmentation?.canonicalSeams === 32
      && seamAudit?.pngSeamAugmentation?.highContrastAddedCount === 1
      && seamAudit?.ddsSeamAugmentation?.legacySeams === 29
      && seamAudit?.ddsSeamAugmentation?.canonicalSeams === 32
      && seamAudit?.ddsSeamAugmentation?.highContrastAddedCount === 1
      && seamAudit?.seam407To410?.png?.mismatchRatio === 2.35
      && seamAudit?.seam407To410?.dds?.mismatchRatio === 2.47
      && seamAudit?.seam407To410?.classification
        === 'web-composite-only-seam'
      && seamAudit?.seam407To410?.runtimeClosed === false,
    JSON.stringify({
      canonical499LayerCount: seamAudit?.canonical499LayerCount,
      canonical499CoverageRatio: seamAudit?.canonical499CoverageRatio,
      base410: seamAudit?.base410?.comparison,
      png: seamAudit?.pngSeamAugmentation,
      dds: seamAudit?.ddsSeamAugmentation,
      seam407To410: seamAudit?.seam407To410,
    }),
  );
  expectCheck(
    checks,
    'E183-A026-large-zone-boundary',
    largeZoneComposition?.runtimeClaim === false
      && sameJson(largeZoneComposition?.residualIds, [
        'E183-R01', 'E183-R02', 'E183-R03', 'E183-R07', 'E183-R10',
      ])
      && seamAudit?.runtimeClaim === false,
    JSON.stringify(largeZoneComposition?.residualIds),
  );

  expectCheck(
    checks,
    'E183-A027-teleport-metadata',
    expectedMetadata(
      teleportInteractionLayerGraph,
      'teleport-interaction-layer-graph.json',
    ),
    'teleport graph metadata drift',
  );
  const zoningPointTable = teleportInteractionLayerGraph?.zoningPointTable;
  const zoningPointArchive =
    teleportInteractionLayerGraph?.zoningPointArchiveCrossCheck;
  expectCheck(
    checks,
    'E183-A028-zoning-point-table',
    zoningPointTable?.rawRowCount === 110
      && zoningPointTable?.uniqueZpidCount === 110
      && zoningPointTable?.nodeCount === 50
      && arrayOf(zoningPointTable?.rows).length === 110
      && sameJson(zoningPointTable?.edgeClassCounts, {
        'active-to-active': 34,
        'active-to-legacy': 3,
        'external-to-external': 12,
        'external-to-placeholder': 1,
        'legacy-to-active': 3,
        'legacy-to-legacy': 56,
        'placeholder-to-external': 1,
      })
      && zoningPointTable?.directedEdgeCount === 110
      && zoningPointTable?.undirectedEdgeCount === 54
      && zoningPointTable?.componentCount === 7,
    JSON.stringify({
      rawRowCount: zoningPointTable?.rawRowCount,
      uniqueZpidCount: zoningPointTable?.uniqueZpidCount,
      edgeClassCounts: zoningPointTable?.edgeClassCounts,
      directedEdgeCount: zoningPointTable?.directedEdgeCount,
      undirectedEdgeCount: zoningPointTable?.undirectedEdgeCount,
      componentCount: zoningPointTable?.componentCount,
    }),
  );
  expectCheck(
    checks,
    'E183-A029-zoning-point-components',
    sameJson(zoningPointTable?.components, [
      [1, 2],
      [3, 4, 5, 6, 7],
      [100, 101, 102, 103, 104],
      [
        120, 121, 122, 131, 199, 220, 221, 222,
        299, 320, 321, 322, 399, 499, 520, 599,
      ],
      [200, 204],
      [
        300, 301, 302, 303, 304, 400, 401, 402, 403, 404,
        405, 406, 407, 408, 409, 410,
      ],
      [500, 501, 502, 503],
    ]),
    JSON.stringify(zoningPointTable?.components),
  );
  expectCheck(
    checks,
    'E183-A030-zoning-point-archive-cross-check',
    zoningPointArchive?.archiveRecordCount === 110
      && zoningPointArchive?.rawRecordCount === 110
      && zoningPointArchive?.rowIdentityMatches === 110
      && zoningPointArchive?.archiveDirectedEdgeCount === 34
      && zoningPointArchive?.archiveUndirectedEdgeCount === 17
      && zoningPointArchive?.archiveActiveZoneCount === 17
      && zoningPointArchive?.archiveConnectedZoneCount === 16
      && sameJson(zoningPointArchive?.archiveIsolatedZoneIds, ['410'])
      && sameJson(zoningPointArchive?.archiveTicketZpids, [111, 112])
      && sameJson(zoningPointArchive?.archiveCombinedLegacyZpids, [
        61, 62, 81, 82, 85, 86,
      ]),
    JSON.stringify(zoningPointArchive),
  );
  const rawNodeIds = sortedNumbers(
    arrayOf(reachabilityOrientationAudit?.graphReachability?.rawGraph
      ?.nodeZoneIds),
  );
  const rawNodeIdSet = new Set(rawNodeIds);
  const rawDirectedReachability =
    reachabilityOrientationAudit?.graphReachability
      ?.directedReachabilityByStart ?? {};
  const recomputedReachability = Object.fromEntries(
    rawNodeIds.map((zoneId) => [
      zoneId,
      rawDirectedReachability[zoneId]?.count,
    ]),
  );
  expectCheck(
    checks,
    'E183-A031-direct-reachability-recomputed',
    rawNodeIds.length === 50
      && !rawNodeIdSet.has(201)
      && Object.keys(rawDirectedReachability).length === 50
      && rawDirectedReachability[101]?.count === 5
      && rawDirectedReachability[301]?.count === 16
      && rawDirectedReachability[599] !== undefined
      && rawDirectedReachability[599]?.zoneIds?.length
        === rawDirectedReachability[599]?.count
      && Object.values(rawDirectedReachability).every((entry) => (
        arrayOf(entry?.zoneIds).length === entry?.count
        && arrayOf(entry?.zoneIds).every((zoneId) => rawNodeIdSet.has(zoneId))
      ))
      && Object.values(recomputedReachability).every(Number.isFinite),
    JSON.stringify({
      rawNodeCount: rawNodeIds.length,
      reachabilityKeys: Object.keys(rawDirectedReachability).length,
      zone201Present: rawNodeIdSet.has(201),
      spotlight101: rawDirectedReachability[101],
      spotlight301: rawDirectedReachability[301],
    }),
  );
  const reachability = reachabilityOrientationAudit?.graphReachability;
  expectCheck(
    checks,
    'E183-A032-active-and-web-graphs',
    sameJson(reachability?.activeRawGraph?.components, [
      [
        120, 121, 122, 131, 199, 220, 221, 222,
        299, 320, 321, 322, 399, 499, 520, 599,
      ],
      [410],
    ])
      && reachability?.activeRawGraph?.componentCount === 2
      && reachability?.activeRawGraph?.directedEdgeCount === 34
      && reachability?.activeRawGraph?.undirectedEdgeCount === 17
      && sameJson(reachability?.activeRawGraph?.isolatedZoneIds, [410])
      && reachability?.webActiveGraph?.nodeCount === 17
      && reachability?.webActiveGraph?.directedEdgeCount === 36
      && reachability?.webActiveGraph?.undirectedEdgeCount === 18
      && reachability?.webActiveGraph?.componentCount === 1
      && reachability?.webActiveGraph?.rawActiveDirectedEdges === 34
      && reachability?.webActiveGraph?.syntheticCombinedDirectedEdges === 2
      && reachability?.webActiveGraph?.webDerivedEdges === 0,
    JSON.stringify({
      activeRawGraph: reachability?.activeRawGraph,
      webActiveGraph: reachability?.webActiveGraph,
    }),
  );
  expectCheck(
    checks,
    'E183-A033-reachability-spotlights-and-legacy-claim',
    reachability?.reachabilitySpotlights?.[101]?.count === 5
      && reachability?.reachabilitySpotlights?.[101]?.rawGraphNode === true
      && reachability?.reachabilitySpotlights?.[201]?.count === 0
      && sameJson(
        reachability?.reachabilitySpotlights?.[201]?.zoneIds,
        [],
      )
      && reachability?.reachabilitySpotlights?.[201]?.rawGraphNode === false
      && reachability?.reachabilitySpotlights?.[301]?.count === 16
      && reachability?.reachabilitySpotlights?.[301]?.rawGraphNode === true
      && reachability?.legacyClaimAudit?.startZoneId === 301
      && reachability?.legacyClaimAudit?.recomputedReachableCount === 16
      && reachability?.legacyClaimAudit?.claimAccepted === false
      && reachability?.legacyClaimAudit?.recomputedZoneIds?.length === 16
      && sameJson(
        reachability?.crossParentLegacyRows,
        [
          {
            sourceClass: 'legacy',
            sourceZoneId: 408,
            targetClass: 'legacy',
            targetZoneId: 300,
            zpid: 77,
          },
          {
            sourceClass: 'legacy',
            sourceZoneId: 300,
            targetClass: 'legacy',
            targetZoneId: 408,
            zpid: 78,
          },
        ],
      ),
    JSON.stringify({
      spotlights: reachability?.reachabilitySpotlights,
      legacyClaimAudit: reachability?.legacyClaimAudit,
      crossParentLegacyRows: reachability?.crossParentLegacyRows,
    }),
  );
  const combinedMapping = reachability?.combinedZoneMapping;
  expectCheck(
    checks,
    'E183-A034-combined-zone-explicit-mapping',
    combinedMapping?.policy === 'combined-explicit-gate'
      && combinedMapping?.webDerived === false
      && sameJson(combinedMapping?.mappedActivePair, [499, 410])
      && sameJson(combinedMapping?.legacySplitZpids, [
        61, 62, 81, 82, 85, 86,
      ])
      && combinedMapping?.rawRows?.length === 6
      && combinedMapping?.syntheticRows?.length === 2
      && combinedMapping.syntheticRows.every((row) => (
        row.synthetic === true
        && row.mappingPolicy === 'combined-explicit-gate'
        && row.webDerived === false
      )),
    JSON.stringify(combinedMapping),
  );
  const ticketRows = arrayOf(
    teleportInteractionLayerGraph?.tickets?.rows,
  );
  const ticketsByZpid = Object.fromEntries(
    ticketRows.map((row) => [row.zpid, row]),
  );
  expectCheck(
    checks,
    'E183-A035-ticket-contract',
    teleportInteractionLayerGraph?.tickets?.count === 2
      && ticketRows.length === 2
      && sameJson(
        sortedNumbers(ticketRows.map((row) => row.zpid)),
        [111, 112],
      )
      && ticketsByZpid[111]?.sourceZoneId === 599
      && ticketsByZpid[111]?.targetZoneId === 199
      && ticketsByZpid[111]?.needItemId === 2030
      && ticketsByZpid[111]?.needItemTypeRaw === 2
      && ticketsByZpid[111]?.needItemTypeLabel === 'disappear'
      && ticketsByZpid[111]?.item?.id === 2030
      && ticketsByZpid[112]?.sourceZoneId === 199
      && ticketsByZpid[112]?.targetZoneId === 599
      && ticketsByZpid[112]?.needItemId === 2031
      && ticketsByZpid[112]?.needItemTypeRaw === 2
      && ticketsByZpid[112]?.needItemTypeLabel === 'disappear'
      && ticketsByZpid[112]?.item?.id === 2031
      && sameJson(teleportInteractionLayerGraph?.tickets?.zpid107NoTicket, {
        needItemId: 0,
        needItemTypeRaw: 1,
        sourceZoneId: 520,
        targetZoneId: 599,
        ticketRequired: false,
        zpid: 107,
      })
      && teleportInteractionLayerGraph?.tickets?.webTicketPolicy
        ?.originalRuntimeOrderingClosed === false
      && teleportInteractionLayerGraph?.tickets?.webTicketPolicy
        ?.residualId === 'E183-R06',
    JSON.stringify(teleportInteractionLayerGraph?.tickets),
  );
  const portal = teleportInteractionLayerGraph?.portal;
  expectCheck(
    checks,
    'E183-A036-portal-destination-anchors',
    portal?.rawRowCount === 42
      && portal?.uniquePortalIdCount === 42
      && portal?.destinationZoneCount === 25
      && portal?.activeDestinationRowCount === 3
      && sameJson(
        portal?.activeDestinationPortalIds,
        [12001, 22001, 32001],
      )
      && portal?.legacyDestinationRowCount === 39
      && portal?.consumedRowCount === 6
      && portal?.unconsumedRowCount === 36
      && sameJson(
        portal?.consumedPortalIds,
        [10101, 12001, 20101, 22001, 30101, 32001],
      )
      && sameJson(portal?.radiusZeroRows, [
        { area: 0, destinationZoneId: 100, portalId: 100 },
      ])
      && portal?.coverageComplete === false
      && portal?.destinationAnchorOnly === true
      && portal?.formsCrossZoneEdge === false
      && portal?.residualId === 'E183-R05',
    JSON.stringify({
      rawRowCount: portal?.rawRowCount,
      destinationZoneCount: portal?.destinationZoneCount,
      activeDestinationPortalIds: portal?.activeDestinationPortalIds,
      consumedPortalIds: portal?.consumedPortalIds,
      unconsumedRowCount: portal?.unconsumedRowCount,
      radiusZeroRows: portal?.radiusZeroRows,
    }),
  );
  const gates = teleportInteractionLayerGraph?.gates;
  expectCheck(
    checks,
    'E183-A037-gate-binding-matrix',
    gates?.gateCount === 36
      && sameJson(gates?.bindingClassCounts, {
        direct: 4,
        heuristic: 6,
        'no-evidence': 26,
      })
      && sameJson(gates?.directGateCodes, ['G09', 'G15', 'G19', 'G24'])
      && sameJson(
        gates?.heuristicGateCodes,
        ['G01', 'G06', 'G12', 'G16', 'G21', 'G25'],
      )
      && sameJson(gates?.currentWebModelCounts, {
        es_portal: 6,
        ge_portal: 30,
      })
      && sameJson(
        gates?.currentWebMismatchGateCodes,
        ['G09', 'G15', 'G19', 'G24'],
      )
      && sameJson(gates?.combinedZoneGateCodes, ['G29', 'G33'])
      && sameJson(gates?.ticketGateCodes, ['G11', 'G35']),
    JSON.stringify({
      gateCount: gates?.gateCount,
      bindingClassCounts: gates?.bindingClassCounts,
      models: gates?.currentWebModelCounts,
      direct: gates?.directGateCodes,
      heuristic: gates?.heuristicGateCodes,
    }),
  );
  expectCheck(
    checks,
    'E183-A038-gate-runtime-and-visibility',
    gates?.visibleCount === 0
      && gates?.visibleInWorldCount === 0
      && gates?.renderedCount === 0
      && gates?.runtimeOpenComponentCount === 216
      && gates?.runtimeClosedComponentCount === 0
      && gates?.runtimeClosedGateCount === 0
      && sameJson(gates?.runtimeComponentNames, [
        'animation', 'collision', 'event', 'landing', 'reconnect', 'visibility',
      ])
      && gates?.runtimeClaim === false,
    JSON.stringify({
      visibleCount: gates?.visibleCount,
      renderedCount: gates?.renderedCount,
      runtimeOpenComponentCount: gates?.runtimeOpenComponentCount,
      runtimeComponentNames: gates?.runtimeComponentNames,
    }),
  );
  const doorEvent = teleportInteractionLayerGraph?.doorEvent;
  expectCheck(
    checks,
    'E183-A039-door-event-join-contract',
    doorEvent?.objectCatalogRows === 1204
      && doorEvent?.objectSpawnsRows === 2378
      && doorEvent?.spawnGroupRows === 32069
      && doorEvent?.doorObjectCount === 5
      && doorEvent?.barrierObjectCount === 6
      && doorEvent?.doorSpawnCount === 8
      && sameJson(doorEvent?.doorSpawnZoneCounts, {
        100: 2,
        204: 3,
        299: 3,
      })
      && doorEvent?.barrierSpawnCount === 6
      && doorEvent?.barrierSpawnsWithValidGroupCount === 5
      && doorEvent?.barrierSpawnsMissingGroupCount === 1
      && doorEvent?.failedJoinRowCount === 2
      && doorEvent?.failedJoinRows?.length === 2
      && doorEvent?.missingJoinEdgeCount === 3
      && doorEvent?.fullyMatchedObjectSpawnRows === 2376
      && sameJson(doorEvent?.objectSpawnObjectJoin, {
        matched: 2377,
        missing: 1,
      })
      && sameJson(doorEvent?.objectSpawnSpawnGroupJoin, {
        matched: 2376,
        missing: 2,
      })
      && sameJson(
        doorEvent?.missingJoinEvidence?.map((row) => [
          row.kind,
          row.objectSpawnId,
          row.spawnGroupId,
        ]),
        [
          ['spawn-group-missing', 520002, 5200809],
          ['object-and-spawn-group-missing', 9900000, 990000],
        ],
      )
      && doorEvent?.eventRuntime?.e177EventTableRows === 0
      && doorEvent?.eventRuntime?.e177SpawnGroupRows === 32069
      && doorEvent?.eventRuntime?.allSpawnGroupEventIdZero === true
      && doorEvent?.eventRuntime?.spawnGroupEventIdZeroRows === 32069
      && doorEvent?.eventRuntime?.spawnGroupEventIdNonZeroRows === 0
      && doorEvent?.eventRuntime?.doorCategoryAttackable === false
      && doorEvent?.eventRuntime?.staticDoorCrossZoneEvidence === false
      && doorEvent?.eventRuntime?.residualId === 'E183-R08',
    JSON.stringify({
      failedJoinRowCount: doorEvent?.failedJoinRowCount,
      failedJoinRows: doorEvent?.failedJoinRows,
      missingJoinEdgeCount: doorEvent?.missingJoinEdgeCount,
      eventRuntime: doorEvent?.eventRuntime,
    }),
  );
  expectCheck(
    checks,
    'E183-A040-cross-layer-boundary',
    teleportInteractionLayerGraph?.crossLayerBoundary
      ?.portalRowsAreDestinationAnchors === true
      && teleportInteractionLayerGraph?.crossLayerBoundary?.portalRowCount === 42
      && teleportInteractionLayerGraph?.crossLayerBoundary
        ?.portalUnconsumedCount === 36
      && teleportInteractionLayerGraph?.crossLayerBoundary
        ?.rawZoningPointRowCount === 110
      && teleportInteractionLayerGraph?.crossLayerBoundary
        ?.rawZoningPointTicketRows === 2
      && teleportInteractionLayerGraph?.crossLayerBoundary?.gateCount === 36
      && teleportInteractionLayerGraph?.crossLayerBoundary
        ?.doorObjectCount === 5
      && teleportInteractionLayerGraph?.crossLayerBoundary
        ?.barrierObjectCount === 6
      && teleportInteractionLayerGraph?.crossLayerBoundary
        ?.staticDoorCrossZoneEvidence === false
      && sameJson(
        teleportInteractionLayerGraph?.crossLayerBoundary
          ?.runtimeOpenResidualIds,
        ['E183-R05', 'E183-R06', 'E183-R08', 'E183-R09'],
      ),
    JSON.stringify(teleportInteractionLayerGraph?.crossLayerBoundary),
  );

  expectCheck(
    checks,
    'E183-A041-reachability-audit-metadata',
    expectedMetadata(
      reachabilityOrientationAudit,
      'reachability-and-orientation-audit.json',
    ),
    'reachability audit metadata drift',
  );
  const resourceCatalog = reachabilityOrientationAudit?.resourceCatalog;
  expectCheck(
    checks,
    'E183-A042-resource-archive-census',
    resourceCatalog?.infoArchive?.entryCount === 39
      && resourceCatalog?.infoArchive?.tobCount === 39
      && resourceCatalog?.infoArchive?.allEntriesAreTob === true
      && resourceCatalog?.infoArchive?.tobZoneIds?.length === 39
      && resourceCatalog?.etcArchive?.entryCount === 66
      && resourceCatalog?.etcArchive?.mainNifCount === 10
      && resourceCatalog?.etcArchive?.auxiliaryNifCount === 10
      && resourceCatalog?.etcArchive?.rawCount === 13
      && resourceCatalog?.etcArchive?.worldNifCount === 31
      && resourceCatalog?.etcArchive?.waterNifCount === 2
      && resourceCatalog?.etcArchive?.classificationSum === 66
      && sameJson(resourceCatalog?.etcArchive?.mainNifZoneIds, [
        120, 121, 131, 220, 221, 222, 320, 321, 420, 520,
      ]),
    JSON.stringify({
      info: resourceCatalog?.infoArchive,
      etc: {
        entryCount: resourceCatalog?.etcArchive?.entryCount,
        mainNifCount: resourceCatalog?.etcArchive?.mainNifCount,
        auxiliaryNifCount: resourceCatalog?.etcArchive?.auxiliaryNifCount,
        rawCount: resourceCatalog?.etcArchive?.rawCount,
        worldNifCount: resourceCatalog?.etcArchive?.worldNifCount,
        waterNifCount: resourceCatalog?.etcArchive?.waterNifCount,
        classificationSum: resourceCatalog?.etcArchive?.classificationSum,
      },
    }),
  );
  expectCheck(
    checks,
    'E183-A043-v420-and-shadow-resource-contract',
    resourceCatalog?.v420Raw?.entryName === '/v420.raw'
      && resourceCatalog?.v420Raw?.bytes === 821762
      && resourceCatalog?.v420Raw?.sha256
        === '24bd0ba4b9e42aab3139fb66573d2f005a0bbf6d043bb6e9c549807d2a3deb05'
      && resourceCatalog?.v420Raw?.uint16Samples === 410881
      && resourceCatalog?.v420Raw?.ownershipStatus === 'unproven'
      && resourceCatalog?.v420Raw?.residualId === 'E183-R04'
      && resourceCatalog?.shadow420?.hasTob === false
      && resourceCatalog?.shadow420?.hasMainNif === true
      && resourceCatalog?.shadow420?.hasAuxiliaryNif === true
      && resourceCatalog?.shadow420?.hasRaw === true
      && resourceCatalog?.shadow420?.inSceneExport === false
      && resourceCatalog?.shadow420?.inIndoorTable === true
      && sameJson(resourceCatalog?.aliasContract?.aliasMap, {
        122: 222,
        322: 222,
      })
      && sameJson(resourceCatalog?.etcZoneArchive?.aliasSceneRows, [
        { assetZoneId: 222, zoneId: 122 },
        { assetZoneId: 222, zoneId: 322 },
      ]),
    JSON.stringify({
      v420Raw: resourceCatalog?.v420Raw,
      shadow420: resourceCatalog?.shadow420,
      aliases: resourceCatalog?.aliasContract,
    }),
  );
  expectCheck(
    checks,
    'E183-A044-etc-zone-scene-coverage',
    sameJson(resourceCatalog?.etcZoneArchive?.directSceneZoneIds, [
      120, 121, 131, 220, 221, 222, 320, 321, 520,
    ])
      && resourceCatalog?.etcZoneArchive?.directSceneCount === 9
      && resourceCatalog?.etcZoneArchive?.activeInteriorCoverageCount === 11
      && sameJson(
        resourceCatalog?.etcZoneArchive?.activeInteriorMissingZoneIds,
        [],
      )
      && resourceCatalog?.etcZoneArchive?.missing?.originalPngEntryCount === 7
      && resourceCatalog?.etcZoneArchive?.missing
        ?.originalPngEntriesResolvedByDds === true
      && resourceCatalog?.etcZoneArchive?.missing?.unresolvedTextureCount === 0
      && sameJson(resourceCatalog?.etcZoneArchive?.missing?.sourceEntries, [
        {
          entryName: '/v120.raw',
          reason: 'not-present-in-etc.grs',
          role: 'zone-raw',
          zoneId: '120',
        },
      ]),
    JSON.stringify(resourceCatalog?.etcZoneArchive),
  );
  const heightAudit = reachabilityOrientationAudit?.heightAudit;
  expectCheck(
    checks,
    'E183-A045-height-grid-identities',
    heightAudit?.formats?.height410?.width === 641
      && heightAudit?.formats?.height410?.height === 641
      && heightAudit?.formats?.height410?.sampleType === 'uint16le'
      && heightAudit?.formats?.height410?.serverBytes === 821762
      && heightAudit?.formats?.height410?.clientBytes === 821762
      && heightAudit?.formats?.height499?.width === 3201
      && heightAudit?.formats?.height499?.height === 2817
      && heightAudit?.formats?.height499?.serverBytes === 18034434
      && heightAudit?.formats?.v420Raw?.width === 641
      && heightAudit?.formats?.v420Raw?.height === 641
      && heightAudit?.formats?.v420Raw?.bytes === 821762
      && heightAudit?.formats?.v420Raw?.sha256
        === '24bd0ba4b9e42aab3139fb66573d2f005a0bbf6d043bb6e9c549807d2a3deb05',
    JSON.stringify(heightAudit?.formats),
  );
  expectCheck(
    checks,
    'E183-A046-height410-alignment',
    heightAudit?.formats?.height410
      && heightAudit?.serverNaturalClientRowFlipped?.exactCount === 404694
      && heightAudit?.serverNaturalClientRowFlipped?.differingCount === 6187
      && heightAudit?.serverNaturalClientRowFlipped?.totalSamples === 410881
      && heightAudit?.serverNaturalClientNatural?.exactCount === 223539
      && heightAudit?.serverRow0ClientRow640ExactCount === 641
      && heightAudit?.edgeRowServer640Client0?.exactCount === 532
      && heightAudit?.edgeRowServer640Client0?.differingCount === 109
      && heightAudit?.edgeRowServer640Client0?.differingColumnMin === 514
      && heightAudit?.edgeRowServer640Client0?.differingColumnMax === 632
      && heightAudit?.edgeRowServer640Client0?.absoluteDifferenceSum === 7542
      && heightAudit?.edgeRowServer640Client0?.serverMinusClientSignedSum
        === 1598,
    JSON.stringify({
      flipped: heightAudit?.serverNaturalClientRowFlipped,
      natural: heightAudit?.serverNaturalClientNatural,
      edge: heightAudit?.edgeRowServer640Client0,
    }),
  );
  expectCheck(
    checks,
    'E183-A047-height499-and-v420-alignment',
    heightAudit?.zone499SliceAgainstServer410Row640?.server499Row === 1280
      && sameJson(
        heightAudit?.zone499SliceAgainstServer410Row640?.columnRange,
        { endInclusive: 1920, startInclusive: 1280, width: 641 },
      )
      && heightAudit?.zone499SliceAgainstServer410Row640
        ?.offset1280ExactCount === 641
      && heightAudit?.zone499SliceAgainstServer410Row640
        ?.offset0ExactCount === 0
      && heightAudit?.v420RawVsServer410Uint16?.exactCount === 0
      && heightAudit?.v420RawVsClient410Uint16?.exactCount === 0
      && heightAudit?.interpretation?.residualId === 'E183-R07',
    JSON.stringify({
      slice: heightAudit?.zone499SliceAgainstServer410Row640,
      v420Server: heightAudit?.v420RawVsServer410Uint16,
      v420Client: heightAudit?.v420RawVsClient410Uint16,
    }),
  );
  const orientationAudit = reachabilityOrientationAudit?.orientationAudit;
  expectCheck(
    checks,
    'E183-A048-orientation-qa',
    orientationAudit?.expectedOrientation === 'world-y-down'
      && orientationAudit?.legacyOrientationRejected === 'north-up'
      && sameJson(orientationAudit?.qaSummary, {
        legacyYUpSamplesRejected: 30,
        maps: 30,
        metadataAligned: 30,
        renderChainChecksPassed: 5,
        renderChainChecksTotal: 5,
        status: 'passed',
        villageAnchorsPassed: 3,
        warmthInconclusive: 13,
        warmthSupportingYDown: 17,
      })
      && orientationAudit?.qaChecks?.mapCount === true
      && orientationAudit?.qaChecks?.allMapMetadataAligned === true
      && orientationAudit?.qaChecks?.renderChainConsistent === true
      && orientationAudit?.qaChecks?.allVillagesAligned === true
      && orientationAudit?.qaChecks?.allLegacyYUpSamplesRejected === true
      && orientationAudit?.mapCount === 30
      && orientationAudit?.villageAnchorCount === 3
      && orientationAudit?.runtimeClaim === false,
    JSON.stringify({
      expectedOrientation: orientationAudit?.expectedOrientation,
      qaSummary: orientationAudit?.qaSummary,
      qaChecks: orientationAudit?.qaChecks,
      mapCount: orientationAudit?.mapCount,
      villageAnchorCount: orientationAudit?.villageAnchorCount,
    }),
  );
  expectCheck(
    checks,
    'E183-A049-nif-handedness-contract',
    orientationAudit?.nifCoordinateContracts?.outdoorEnvironment
      ?.transformFormula === '(x, y, z) -> (x, z, y)'
      && orientationAudit?.nifCoordinateContracts?.outdoorEnvironment
        ?.determinant === -1
      && orientationAudit?.nifCoordinateContracts?.outdoorEnvironment
        ?.winding === 'reversed-to-compensate-reflection'
      && orientationAudit?.nifCoordinateContracts?.characterAndObject
        ?.transformFormula === '(x, y, z) -> (x, z, -y)'
      && orientationAudit?.nifCoordinateContracts?.characterAndObject
        ?.determinant === 1
      && orientationAudit?.nifCoordinateContracts?.runtimeChiralityStatus
        === 'open'
      && orientationAudit?.nifCoordinateContracts?.residualId === 'E183-R10'
      && orientationAudit?.mapArrowContract?.formula
        === 'Math.atan2(normalizedX, -normalizedY)',
    JSON.stringify(orientationAudit?.nifCoordinateContracts),
  );
  expectCheck(
    checks,
    'E183-A050-indoor-presentation-fit',
    orientationAudit?.indoorTransformContract?.presentationOnly === true
      && orientationAudit?.indoorTransformContract?.placementSource
        === 'web-replica-presentation-fit'
      && orientationAudit?.indoorTransformContract?.precision
        === 'B-inferred/presentation-only'
      && orientationAudit?.indoorTransformContract?.authoritativeCollision
        === false
      && orientationAudit?.indoorTransformContract?.determinantSign === -1
      && orientationAudit?.indoorTransformContract?.boundsOverflowOnlyZoneId
        === '120'
      && orientationAudit?.indoorTransformContract?.perZone?.length === 11,
    JSON.stringify(orientationAudit?.indoorTransformContract),
  );
  const spawnSummary = reachabilityOrientationAudit?.spawnSummary;
  expectCheck(
    checks,
    'E183-A051-spawn-census',
    spawnSummary?.totalRows === 32069
      && spawnSummary?.activeTotal === 16629
      && spawnSummary?.legacyTotal === 15440
      && spawnSummary?.eventIdNonZeroRows === 0
      && spawnSummary?.allEventIdZero === true
      && sameJson(spawnSummary?.shadowAndPlaceholderCounts, {
        1: 0,
        107: 0,
        420: 0,
      })
      && spawnSummary?.familyRows?.length === 5,
    JSON.stringify({
      totalRows: spawnSummary?.totalRows,
      activeTotal: spawnSummary?.activeTotal,
      legacyTotal: spawnSummary?.legacyTotal,
      eventIdNonZeroRows: spawnSummary?.eventIdNonZeroRows,
      shadowAndPlaceholderCounts: spawnSummary?.shadowAndPlaceholderCounts,
    }),
  );
  expectCheck(
    checks,
    'E183-A052-reachability-audit-boundary',
    reachabilityOrientationAudit?.runtimeClaim === false
      && sameJson(reachabilityOrientationAudit?.residualIds, [
        'E183-R03', 'E183-R04', 'E183-R07', 'E183-R10',
      ])
      && reachabilityOrientationAudit?.seamAndCompositionCrossCheck
        ?.canonical499LayerCount === 11
      && reachabilityOrientationAudit?.seamAndCompositionCrossCheck
        ?.canonical499CoverageRatio === 0.5
      && reachabilityOrientationAudit?.seamAndCompositionCrossCheck
        ?.base410ExactRgbPixels === 4672
      && reachabilityOrientationAudit?.seamAndCompositionCrossCheck
        ?.base410TotalPixels === 1048576
      && reachabilityOrientationAudit?.seamAndCompositionCrossCheck
        ?.seam407To410PngMismatchRatio === 2.35
      && reachabilityOrientationAudit?.seamAndCompositionCrossCheck
        ?.seam407To410DdsMismatchRatio === 2.47
      && reachabilityOrientationAudit?.seamAndCompositionCrossCheck
        ?.runtimeClosed === false,
    JSON.stringify({
      residualIds: reachabilityOrientationAudit?.residualIds,
      seam: reachabilityOrientationAudit?.seamAndCompositionCrossCheck,
    }),
  );

  expectCheck(
    checks,
    'E183-A053-implementation-metadata',
    expectedMetadata(implementationContract, 'implementation-contract.json'),
    'implementation metadata drift',
  );
  const residuals = arrayOf(implementationContract?.residuals);
  const residualIds = residuals.map((row) => row.id);
  expectCheck(
    checks,
    'E183-A054-open-residual-contract',
    implementationContract?.residualCount === 10
      && implementationContract?.runtimeOpenCount === 10
      && implementationContract?.runtimeClosedCount === 0
      && implementationContract?.allResidualsOpen === true
      && residuals.length === 10
      && sameJson(
        residualIds,
        Array.from({ length: 10 }, (_, index) => `E183-R${String(index + 1).padStart(2, '0')}`),
      )
      && residuals.every((row) => (
        row.status === 'open'
        && row.runtimeClosed === false
        && row.acceptanceStatus === 'not-accepted'
        && row.evidenceGrade === 'C'
        && typeof row.unresolvedQuestion === 'string'
        && row.unresolvedQuestion.length > 20
        && arrayOf(row.artifactRefs).length > 0
      ))
      && sameJson(
        implementationContract?.runtimeOpenCount,
        residuals.filter((row) => (
          row.status === 'open' && row.runtimeClosed === false
        )).length,
      ),
    JSON.stringify({
      residualCount: implementationContract?.residualCount,
      runtimeOpenCount: implementationContract?.runtimeOpenCount,
      residualIds,
    }),
  );
  expectCheck(
    checks,
    'E183-A055-implementation-requirements',
    implementationContract?.implementationRequirements?.length === 10
      && implementationContract?.implementationRequirements?.every((row, index) => (
        row.residualId === `E183-R${String(index + 1).padStart(2, '0')}`
        && row.staticPreconditionReady === true
        && row.runtimeAcceptanceRequired === true
        && row.implementationStatus === 'open-needs-runtime-evidence'
      ))
      && implementationContract?.prohibitedClaims?.length === 6
      && sameJson(implementationContract?.artifactOrdering, OUTPUT_NAMES)
      && sameJson(implementationContract?.staticOnlyBoundary, {
        clientOrServerExecuted: false,
        databaseUsed: false,
        networkUsed: false,
        productCodeModified: false,
        runtimeClaim: false,
        serviceStarted: false,
      })
      && implementationContract?.report?.path === REPORT_RELATIVE_PATH
      && implementationContract?.report?.outputSetMember === false,
    JSON.stringify({
      residualCount: implementationContract?.residualCount,
      implementationRequirements:
        implementationContract?.implementationRequirements?.length,
      prohibitedClaims: implementationContract?.prohibitedClaims?.length,
      artifactOrdering: implementationContract?.artifactOrdering,
    }),
  );

  const totals = evidence?.totals;
  expectCheck(
    checks,
    'E183-A056-cross-document-totals',
    totals?.inputPinCount === INPUT_PINS.length
      && totals?.sourceAnchorSourceCount === sourceAnchors.length
      && totals?.sourceAnchorCount === expectedAnchorCount
      && totals?.clientZoneCount === zone49MasterMatrix?.matrixRowCount
      && totals?.activeZoneCount === zone49MasterMatrix?.partition?.active
      && totals?.legacySplitZoneCount
        === zone49MasterMatrix?.partition?.legacySplit
      && totals?.shadowZoneCount
        === zone49MasterMatrix?.partition?.serverOnlyShadow
      && totals?.placeholderZoneCount
        === zone49MasterMatrix?.partition?.clientNameOnlyPlaceholder
      && totals?.activeParentCount === zone49MasterMatrix?.activeRoles?.parents
      && totals?.activeInteriorCount
        === zone49MasterMatrix?.activeRoles?.interiors
      && totals?.activeStandaloneCount
        === zone49MasterMatrix?.activeRoles?.standalone
      && totals?.zoneDataRowCount === tables?.zoneData?.activeRowCount
      && totals?.zoningPointRowCount
        === teleportInteractionLayerGraph?.zoningPointTable?.rawRowCount
      && totals?.portalRowCount === teleportInteractionLayerGraph?.portal?.rawRowCount
      && totals?.spawnGroupRowCount === tables?.spawnGroup?.activeRowCount
      && totals?.objectSpawnRowCount === tables?.objectSpawn?.activeRowCount
      && totals?.splitResolverComparedCount === split?.comparedRowCount
      && totals?.splitResolverParityCount === split?.parityRowCount
      && totals?.splitResolverDivergentCount === split?.divergentRowCount
      && totals?.selectorFixtureCount === fixtures.length
      && totals?.largeZoneFamilyCount === largeZoneComposition?.familyCount
      && totals?.rawZoningPointComponentCount === zoningPointTable?.componentCount
      && totals?.rawZoningPointEdgeCount === zoningPointTable?.directedEdgeCount
      && totals?.activeRawGraphComponentCount
        === reachability?.activeRawGraph?.componentCount
      && totals?.webActiveGraphUndirectedEdgeCount
        === reachability?.webActiveGraph?.undirectedEdgeCount
      && totals?.ticketCount === teleportInteractionLayerGraph?.tickets?.count
      && totals?.portalDestinationZoneCount === portal?.destinationZoneCount
      && totals?.portalUnconsumedRowCount === portal?.unconsumedRowCount
      && totals?.gateCount === gates?.gateCount
      && totals?.gateRuntimeOpenComponentCount
        === gates?.runtimeOpenComponentCount
      && totals?.doorObjectCount === doorEvent?.doorObjectCount
      && totals?.barrierObjectCount === doorEvent?.barrierObjectCount
      && totals?.failedObjectSpawnJoinRowCount
        === doorEvent?.failedJoinRowCount
      && totals?.serverFrozenTerrainCount
        === terrainArchive?.serverFrozenTerrainCount
      && totals?.clientRegisteredTerrainCount
        === terrainArchive?.clientRegisteredTerrainCount
      && totals?.legacyWorldBaseMapCount
        === mapComposition?.legacyWorldCount
      && totals?.legacyWorldBaseMapLayerCount
        === mapComposition?.legacyWorldBaseMapLayerCount
      && totals?.base410ExactRgbPixels
        === seamAudit?.base410?.comparison?.exactRgbPixels
      && totals?.height410Samples === 410881
      && totals?.height410RowFlippedExact === 404694
      && totals?.runtimeOpenResidualCount
        === implementationContract?.runtimeOpenCount
      && totals?.runtimeClosedResidualCount
        === implementationContract?.runtimeClosedCount
      && totals?.outputFileCount === OUTPUT_NAMES.length,
    JSON.stringify(totals),
  );
  expectCheck(
    checks,
    'E183-A057-resource-summary-cross-check',
    sameJson(evidence?.resourceArchiveSummary, {
      activeInteriorSceneCoverageCount: 11,
      directMainNifZoneIds: [
        120, 121, 131, 220, 221, 222, 320, 321, 420, 520,
      ],
      etcEntryCount: 66,
      etcZoneDirectSceneZoneIds: [
        120, 121, 131, 220, 221, 222, 320, 321, 520,
      ],
      infoEntryCount: 39,
      v420Raw: resourceCatalog?.v420Raw,
    }),
    JSON.stringify(evidence?.resourceArchiveSummary),
  );
  const upstreamCrossCheck = evidence?.upstreamCrossCheck;
  expectCheck(
    checks,
    'E183-A058-upstream-cross-check-parity',
    upstreamCrossCheck?.E135?.staticParityWithRecomputation === true
      && upstreamCrossCheck?.E135?.matrixRowCount === 49
      && upstreamCrossCheck?.E135?.openResidualCount === 11
      && upstreamCrossCheck?.E140?.staticParityWithRecomputation === true
      && upstreamCrossCheck?.E144?.indoorRowCountMatches === true
      && upstreamCrossCheck?.E144?.missingInteriorIdsMatch === true
      && upstreamCrossCheck?.E144?.serverTerrainMissingIdsMatch === true
      && upstreamCrossCheck?.E165?.gateCountMatches === true
      && upstreamCrossCheck?.E165?.bindingCountsMatch === true
      && upstreamCrossCheck?.E165?.runtimeOpenCountMatches === true
      && upstreamCrossCheck?.E177?.eventRowsZero === true
      && upstreamCrossCheck?.E177?.spawnGroupCountMatches === true
      && upstreamCrossCheck?.E94?.doorCountMatches === true
      && upstreamCrossCheck?.E94?.barrierCountMatches === true
      && upstreamCrossCheck?.E94?.spawnCountMatches === true
      && upstreamCrossCheck?.orientation?.renderChainPassed === true
      && upstreamCrossCheck?.zoningPointArchive?.rowIdentityMatches === 110,
    JSON.stringify(upstreamCrossCheck),
  );
  expectCheck(
    checks,
    'E183-A059-evidence-closure-boundary',
    sameJson(evidence?.closureSummary?.notClosed, residuals.map((row) => row.id))
      && evidence?.closureSummary?.runtimeClaim === false
      && sameJson(evidence?.upstreamCrossCheck?.E135?.summary, evidence?.outputRows?.E135)
      && sameJson(evidence?.upstreamCrossCheck?.E140?.summary, evidence?.outputRows?.E140)
      && sameJson(evidence?.upstreamCrossCheck?.E144?.summary, evidence?.outputRows?.E144)
      && sameJson(evidence?.upstreamCrossCheck?.E165?.summary, evidence?.outputRows?.E165)
      && sameJson(evidence?.upstreamCrossCheck?.E177?.summary, evidence?.outputRows?.E177)
      && sameJson(evidence?.upstreamCrossCheck?.E94?.summary, evidence?.outputRows?.E94)
      && evidence?.outputRows?.E144?.canonicalSceneCount === 9
      && evidence?.outputRows?.E144?.activeRouteAliasCount === 2,
    JSON.stringify({
      notClosed: evidence?.closureSummary?.notClosed,
      outputRows: evidence?.outputRows,
    }),
  );

  const expectedIdPattern = /^E183-A\d{3}-[a-z0-9-]+$/u;
  const duplicateIds = checks
    .map((check) => check.id)
    .filter((id, index, allIds) => allIds.indexOf(id) !== index);
  checks.push({
    id: 'E183-A060-unique-assertion-identifiers',
    pass: (
      duplicateIds.length === 0
      && checks.every((check) => expectedIdPattern.test(check.id))
    ),
    detail: duplicateIds.length === 0
      ? ''
      : JSON.stringify([...new Set(duplicateIds)]),
  });
  const failed = checks.filter((check) => !check.pass);
  if (failed.length > 0) {
    throw new E183Error('artifact-invariant-failed', JSON.stringify(failed));
  }
  const uniqueIds = new Set(checks.map((check) => check.id)).size;
  return {
    assertions: {
      total: checks.length,
      passed: checks.length - failed.length,
      failed: failed.length,
      uniqueIds,
    },
    results: checks,
  };
}

export function artifactIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: toPosix(relativePath),
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function buildManifestDocument({
  files,
  invariants,
  totals,
  inputPins,
}) {
  return {
    ...artifactBase(
      'manifest.json',
      'manifest',
      'Bind the six non-manifest E183 content artifacts, assertion ledger, totals and 40 input pins while excluding the manifest hash from itself.',
    ),
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    files,
    inputPinCount: inputPins.length,
    inputPinsSha256: sha256(stableJson(inputPins)),
    assertionIds: invariants.results.map((row) => row.id),
    assertions: invariants.assertions,
    totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

export function verifyManifestDocument(
  manifestDocument,
  contentDocuments,
  invariants,
) {
  const mismatches = [];
  const check = (id, condition, detail = '') => {
    if (!condition) mismatches.push({ id, detail });
  };
  check(
    'manifest-metadata',
    manifestDocument?.schema === OUTPUT_SCHEMAS['manifest.json']
      && manifestDocument?.schemaVersion === SCHEMA_VERSION
      && manifestDocument?.evidenceId === ROUND.evidenceId
      && sameJson(manifestDocument?.parentEvidenceIds, ROUND.parentEvidenceIds)
      && manifestDocument?.round === ROUND.round
      && manifestDocument?.issue === ROUND.issue
      && manifestDocument?.date === ROUND.date
      && manifestDocument?.routeKey === ROUND.routeKey
      && sameJson(manifestDocument?.routeIds, ROUND.routeIds)
      && manifestDocument?.status === ROUND.status
      && manifestDocument?.title === ROUND.title
      && manifestDocument?.generatedAt === GENERATED_AT
      && manifestDocument?.staticOnly === true
      && manifestDocument?.runtimeClaim === false,
    JSON.stringify(manifestDocument),
  );
  check(
    'manifest-exact-set',
    sameJson(manifestDocument?.expectedFiles, OUTPUT_NAMES)
      && sameJson(manifestDocument?.contentFiles, CONTENT_OUTPUT_NAMES)
      && manifestDocument?.fileCount === OUTPUT_NAMES.length
      && manifestDocument?.selfExcluded === true
      && manifestDocument?.manifestSelfHashIncluded === false
      && manifestDocument?.hashAlgorithm === 'sha256'
      && manifestDocument?.report?.path === REPORT_RELATIVE_PATH
      && manifestDocument?.report?.outputSetMember === false,
    JSON.stringify({
      expectedFiles: manifestDocument?.expectedFiles,
      contentFiles: manifestDocument?.contentFiles,
      fileCount: manifestDocument?.fileCount,
      selfExcluded: manifestDocument?.selfExcluded,
    }),
  );
  const files = manifestDocument?.files ?? {};
  check(
    'manifest-files-exact-set',
    sameJson(Object.keys(files).sort(), [...CONTENT_OUTPUT_NAMES].sort()),
    JSON.stringify(Object.keys(files).sort()),
  );
  for (const name of CONTENT_OUTPUT_NAMES) {
    const document = contentDocuments?.[name];
    let expected;
    try {
      const text = stableJson(document);
      const buffer = Buffer.from(text, 'utf8');
      expected = {
        kind: 'content-json',
        bytes: buffer.length,
        lines: lineCount(text),
        sha256: sha256(buffer),
      };
    } catch {
      expected = null;
    }
    check(
      `manifest-file-${name}`,
      expected !== null && sameJson(files[name], expected),
      JSON.stringify({ actual: files[name], expected }),
    );
  }
  const evidencePins = contentDocuments?.['evidence.json']?.inputPins;
  check(
    'manifest-input-pins',
    Array.isArray(evidencePins)
      && manifestDocument?.inputPinCount === evidencePins.length
      && manifestDocument?.inputPinsSha256
        === sha256(stableJson(evidencePins)),
    JSON.stringify({
      actualCount: manifestDocument?.inputPinCount,
      expectedCount: evidencePins?.length,
      actualSha256: manifestDocument?.inputPinsSha256,
    }),
  );
  check(
    'manifest-assertions',
    sameJson(manifestDocument?.assertions, invariants?.assertions)
      && sameJson(
        manifestDocument?.assertionIds,
        invariants?.results?.map((row) => row.id),
      )
      && manifestDocument?.assertions?.total === invariants?.results?.length
      && manifestDocument?.assertions?.uniqueIds
        === manifestDocument?.assertions?.total
      && manifestDocument?.assertions?.failed === 0
      && manifestDocument?.assertions?.passed
        === manifestDocument?.assertions?.total,
    JSON.stringify({
      actual: manifestDocument?.assertions,
      expected: invariants?.assertions,
    }),
  );
  check(
    'manifest-totals',
    sameJson(
      manifestDocument?.totals,
      contentDocuments?.['evidence.json']?.totals,
    ),
    JSON.stringify({
      actual: manifestDocument?.totals,
      expected: contentDocuments?.['evidence.json']?.totals,
    }),
  );
  if (mismatches.length > 0) {
    throw new E183Error('manifest-mismatch', JSON.stringify(mismatches));
  }
  return {
    matched: true,
    contentFileCount: CONTENT_OUTPUT_NAMES.length,
    assertionCount: manifestDocument.assertions.total,
    inputPinCount: manifestDocument.inputPinCount,
  };
}

export function inspectOutputDirectory(outputDirectory) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: null,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        expectedNonRegularEntryDetails: [],
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      expectedNonRegularEntryDetails: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-a-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      expectedNonRegularEntryDetails: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const expectedNonRegularEntryDetails = [];
  for (const entry of directoryEntries) {
    if (!OUTPUT_NAMES.includes(entry.name)) continue;
    const entryPath = path.join(outputDirectory, entry.name);
    const stat = fs.lstatSync(entryPath);
    if (stat.isSymbolicLink()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'symlink-or-junction',
      });
    } else if (stat.isDirectory()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'directory',
      });
    } else if (!stat.isFile()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'non-regular',
      });
    }
  }
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: expectedNonRegularEntryDetails.map(
      (entry) => entry.name,
    ),
    expectedNonRegularEntryDetails,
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
    throw new E183Error(
      shape.directoryError ?? 'output-shape-violation',
      JSON.stringify(shape),
    );
  }
}

function validateExpectedOutputBundle(expectedTexts, expectedBuffers) {
  for (const name of OUTPUT_NAMES) {
    requireCondition(
      typeof expectedTexts?.[name] === 'string',
      'expected-bundle-invalid',
      `${name}: expected text is missing`,
    );
    requireCondition(
      Buffer.isBuffer(expectedBuffers?.[name]),
      'expected-bundle-invalid',
      `${name}: expected buffer is missing`,
    );
    requireCondition(
      expectedBuffers[name].equals(Buffer.from(expectedTexts[name], 'utf8')),
      'expected-bundle-invalid',
      `${name}: expected text and bytes differ`,
    );
  }
}

export function verifyExpectedOutputs(
  outputDirectory,
  expectedTexts,
  expectedBuffers,
) {
  const resolvedExpectedBuffers = expectedBuffers ?? Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      Buffer.from(expectedTexts?.[name] ?? '', 'utf8'),
    ]),
  );
  validateExpectedOutputBundle(expectedTexts, resolvedExpectedBuffers);
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new E183Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E183Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E183Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntryDetails),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E183Error(
      'missing-output-entries',
      JSON.stringify(shape.missingExpectedEntries),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    let buffer;
    try {
      buffer = fs.readFileSync(path.join(outputDirectory, name));
    } catch (error) {
      throw new E183Error(
        'output-read-failed',
        `${name}: ${error?.code ?? error?.message ?? String(error)}`,
      );
    }
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    let stable = false;
    try {
      const parsed = JSON.parse(text);
      stable = (
        stableJson(parsed) === text
        && text === expectedTexts[name]
      );
    } catch {
      stable = false;
    }
    return {
      name,
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
      matched: buffer.equals(resolvedExpectedBuffers[name]) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E183Error('output-content-mismatch', JSON.stringify(mismatches));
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
  const token = `${process.pid}-${Date.now()}-${randomBytes(8).toString('hex')}`;
  return path.join(parentDirectory, `${baseName}${marker}${token}`);
}

const WRITE_FAILPOINTS = Object.freeze(new Set([
  'after-stage-ready',
  'after-backup',
  'after-switch',
  'after-verify',
]));

export function writeArtifactsAtomically(
  outputDirectory,
  built,
  { failpoint = null, hooks = {} } = {},
) {
  validateExpectedOutputBundle(
    built?.expectedTexts,
    built?.expectedBuffers,
  );
  requireCondition(
    failpoint === null || WRITE_FAILPOINTS.has(failpoint),
    'unsupported-write-failpoint',
    String(failpoint),
  );
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  requireCondition(
    resolvedOutput !== parentDirectory
      && outputBaseName.length > 0
      && outputBaseName !== '.'
      && outputBaseName !== '..',
    'unsafe-output-directory',
    resolvedOutput,
  );
  const trigger = (name) => {
    const hook = hooks?.[name];
    if (hook !== undefined) {
      requireCondition(
        typeof hook === 'function',
        'invalid-write-hook',
        name,
      );
      hook();
    }
    if (failpoint === name) {
      throw new E183Error('injected-write-failure', name);
    }
  };
  const stagePrefix = '.gayax-e183-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e183-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e183-backup-',
  );
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  let rollbackFailed = false;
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
    trigger('after-stage-ready');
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
    trigger('after-backup');
    fs.renameSync(stageDirectory, resolvedOutput);
    movedStage = true;
    trigger('after-switch');
    verifyExpectedOutputs(
      resolvedOutput,
      built.expectedTexts,
      built.expectedBuffers,
    );
    trigger('after-verify');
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
      movedExisting = false;
    }
  } catch (error) {
    let rollbackError = null;
    if (movedStage && fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(resolvedOutput, stageDirectory);
        movedStage = false;
      } catch (rollbackFailure) {
        rollbackError = rollbackFailure;
        rollbackFailed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(backupDirectory, resolvedOutput);
        movedExisting = false;
      } catch (rollbackFailure) {
        rollbackError ??= rollbackFailure;
        rollbackFailed = true;
      }
    }
    if (rollbackError !== null) {
      throw new E183Error(
        'atomic-rollback-failed',
        `${error?.message ?? String(error)}; rollback=${
          rollbackError?.message ?? String(rollbackError)
        }`,
      );
    }
    throw error;
  } finally {
    safeRemoveManagedDirectory(
      stageDirectory,
      parentDirectory,
      stagePrefix,
    );
    if (committed && movedExisting && !rollbackFailed) {
      safeRemoveManagedDirectory(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
    }
  }
}

export function parseCliArguments(
  args,
  environment = process.env,
  { defaultOutputDirectory = DEFAULT_OUTPUT_DIRECTORY } = {},
) {
  requireCondition(Array.isArray(args), 'unsupported-arguments', 'args array');
  let mode;
  let explicitDirectory = null;
  if (args.length === 0) {
    mode = '--verify';
  } else {
    mode = args[0];
    requireCondition(
      mode === '--verify' || mode === '--write',
      'unsupported-arguments',
      `expected --verify or --write; got ${JSON.stringify(args)}`,
    );
    requireCondition(
      args.length <= 2,
      'unsupported-arguments',
      `unexpected trailing arguments: ${JSON.stringify(args.slice(2))}`,
    );
    if (args.length === 2) {
      explicitDirectory = args[1];
      requireCondition(
        typeof explicitDirectory === 'string'
          && explicitDirectory.trim().length > 0
          && !explicitDirectory.startsWith('-')
          && !explicitDirectory.includes('\0'),
        'unsupported-arguments',
        `invalid output directory argument: ${JSON.stringify(explicitDirectory)}`,
      );
    }
  }
  const environmentDirectory = (
    typeof environment?.GAYAX_E183_OUTPUT_DIR === 'string'
    && environment.GAYAX_E183_OUTPUT_DIR.trim().length > 0
  )
    ? environment.GAYAX_E183_OUTPUT_DIR
    : null;
  const resolvedOutputDirectory = explicitDirectory !== null
    ? path.resolve(explicitDirectory)
    : environmentDirectory !== null
      ? path.resolve(environmentDirectory)
      : path.resolve(defaultOutputDirectory);
  return {
    mode,
    outputDirectory: resolvedOutputDirectory,
    outputSource: explicitDirectory !== null
      ? 'argument'
      : environmentDirectory !== null
        ? 'environment'
        : 'default',
  };
}

export function assertSupportedArguments(args) {
  return parseCliArguments(args, {}).mode;
}

function runMain() {
  try {
    const parsedArguments = parseCliArguments(process.argv.slice(2));
    const writeMode = parsedArguments.mode === '--write';
    const outputDirectory = parsedArguments.outputDirectory;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E183Error('readback-incomplete', JSON.stringify(initialShape));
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
      date: ROUND.date,
      routeKey: ROUND.routeKey,
      routeIds: [...ROUND.routeIds],
      status: ROUND.status,
      title: ROUND.title,
      outputSource: parsedArguments.outputSource,
      assertions: built.invariants.assertions,
      assertionIds: built.manifestDocument.assertionIds,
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
      derived: built.derived,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E183Error) {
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


