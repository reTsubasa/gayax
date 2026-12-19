#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveZoneMapSource } from '../public/zone-map-ux.js';
import {
  resolveClientBaseMapLayers,
  resolveClientBaseMapRuntimeSelection,
} from '../public/world-renderer.js';
import { clientMapSummary } from '../src/client-map.js';
import { getAlignedClientTerrain } from '../src/client-terrain.js';
import { parseClientTerrainChunkName } from '../src/client-terrain-format.js';
import {
  GAYAX_CONTENT,
  GAYAX_PLAYABLE_ZONE_IDS,
  GAYAX_ZONES,
  getZone,
  getZoneData,
  listPortals,
  listSpawnGroups,
} from '../src/game-data.js';
import {
  buildZoneIdentity,
  getZoneAnomalyAuthority,
  getZoneAuthorityModel,
  resolveServerSplitZoneId,
} from '../src/map-zone-authority.js';
import { GAYAX_TERRAIN, getTerrain } from '../src/terrain.js';
import { WORLDS } from '../src/worlds.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import {
  DEFAULT_VMDK_DIR,
  extractVmdkFiles,
} from './import-gayax-patrol-nodes.js';
import { readLegacyTableBuffers } from './legacy-mysql.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 87,
  evidenceId: 'E132',
  issue: 85,
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-evidence-closed-runtime-gaps-preserved',
  title:
    'E132 W019 zone identity, geometry, and data-integrity residual static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const vmdkServerDirectory = DEFAULT_VMDK_DIR;
const vmdkRepoRelativeDirectory =
  'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux';
const vmdkDescriptorName = 'Red Hat Linux.vmdk';
const rawTerrainVmdkRoot = '/game/newworld/zoned';
const scriptRelativePath =
  'gayax-web/scripts/verify-e132-zone-identity-geometry-residuals.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e132-zone-identity-geometry-residuals';
const outputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e132-zone-identity-geometry-residuals',
);

const args = process.argv.slice(2);
if (
  args.length > 1
  || (args.length === 1 && args[0] !== '--write')
) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'implementation-contract.json',
  'manifest.json',
  'overlay-and-server-terrain.json',
  'zone-identity-map-matrix.json',
  'zone599-500grs-integrity.json',
  'zpid35-36-geometry.json',
]);
const declaredOutputNames = [...OUTPUT_NAMES].sort();

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const normalizeNumber = (value) => (Object.is(value, -0) ? 0 : value);
const round = (value, digits = 6) => {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  return normalizeNumber(Math.round(Number(value) * factor) / factor);
};
const numericSort = (left, right) => Number(left) - Number(right);
const relativeLogicalPath = (absolutePath) => (
  path.relative(repoRoot, absolutePath).replaceAll('\\', '/')
);

const assertions = [];
const assertionIds = new Set();
function check(id, condition, detail = '') {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  const passed = Boolean(condition);
  assertions.push({ id, pass: passed, detail: String(detail) });
  if (!passed) throw new Error(`${id}: ${detail}`);
}
function assertEqual(id, actual, expected, detail = null) {
  const passed = Object.is(actual, expected);
  check(id, passed, detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`);
}
function assertJsonEqual(id, actual, expected, detail = null) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  check(id, actualText === expectedText, detail ?? `${actualText} == ${expectedText}`);
}

const CLIENT_ROOT = path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const frozenServerDirectory = path.join(
  projectRoot,
  'imports',
  'gayax-server',
  'zoned',
);

const INPUT_SPECS = Object.freeze({
  vmdkDescriptor: {
    role: 'canonical-server-sparse-vmdk-descriptor',
    logicalPath: `${vmdkRepoRelativeDirectory}/${vmdkDescriptorName}`,
    filePath: path.join(vmdkServerDirectory, vmdkDescriptorName),
    bytes: 1_887,
    sha256: '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
  },
  clientBinary: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(CLIENT_ROOT, 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  infoGrs: {
    role: 'canonical-client-zone-info-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/info.grs',
    filePath: path.join(CLIENT_ROOT, 'Resource', 'Zone', 'info.grs'),
    bytes: 464_083,
    sha256: 'aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23',
    grs: true,
  },
  etcGrs: {
    role: 'canonical-client-zone-etc-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
    filePath: path.join(CLIENT_ROOT, 'Resource', 'Zone', 'etc.grs'),
    bytes: 93_685_772,
    sha256: '48973be62323521fa30783deb1dfabf4dc3ae76f244e02fade05c3a03727589c',
    grs: true,
  },
  zone500Grs: {
    role: 'canonical-client-zone-500-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/500.grs',
    filePath: path.join(CLIENT_ROOT, 'Resource', 'Zone', '500.grs'),
    bytes: 8_305_479,
    sha256: 'a56e83235401f2f97288128b10248d1a77fd315a7bbe82c16328670ad94f5ff9',
    grs: true,
  },
  zonesText: {
    role: 'canonical-client-gbk-zones-selector-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'zones.txt'),
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
  clientMapJson: {
    role: 'workspace-client-map-archive',
    logicalPath: 'gayax-web/imports/gayax-client-map.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-client-map.json'),
    bytes: 251_819,
    sha256: 'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
    json: true,
  },
  clientTerrainJson: {
    role: 'workspace-client-terrain-metadata',
    logicalPath: 'gayax-web/imports/gayax-client-terrain.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-client-terrain.json'),
    bytes: 171_146,
    sha256: 'a8054d0d89234fdc5da41b5098a723f7491fd8b6cf887e805aa638f45d66f086',
    json: true,
  },
  terrainJson: {
    role: 'workspace-frozen-server-terrain-metadata',
    logicalPath: 'gayax-web/imports/gayax-terrain.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-terrain.json'),
    bytes: 231_287,
    sha256: '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
    json: true,
  },
  etcZonesJson: {
    role: 'workspace-etc-zone-asset-archive',
    logicalPath: 'gayax-web/imports/gayax-etc-zones.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones.json'),
    bytes: 321_794,
    sha256: 'd1231340904ba3aff29453994d178fa768f326573681d2809262e33c7a0cd699',
  },
  zoningPointsJson: {
    role: 'workspace-zoning-point-archive',
    logicalPath: 'gayax-web/imports/gayax-zoning-points.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-zoning-points.json'),
    bytes: 236_956,
    sha256: '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
    json: true,
  },
  contentJson: {
    role: 'workspace-derived-content-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
    retainBuffer: false,
  },
  zoneDataFrm: {
    role: 'zonedata-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoneData.frm'),
    bytes: 9_409,
    sha256: '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  },
  zoneDataMyd: {
    role: 'zonedata-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoneData.MYD'),
    bytes: 18_755,
    sha256: '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  },
  zoningPointFrm: {
    role: 'zoningpoint-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoningPoint.frm'),
    bytes: 9_112,
    sha256: '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
  },
  zoningPointMyd: {
    role: 'zoningpoint-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoningPoint.MYD'),
    bytes: 6_930,
    sha256: 'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
  },
  activeZoneList: {
    role: 'archived-server-active-zone-list',
    logicalPath: 'gayax-web/imports/gayax-server/zone_list/test',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'zone_list', 'test'),
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
  },
  e103TinfoWaterContract: {
    role: 'prior-e103-tinfo-water-contract',
    logicalPath: 'gayax-web/output/reverse-e103-zone599-water/tinfo-water-contract.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e103-zone599-water', 'tinfo-water-contract.json'),
    bytes: 31_944,
    sha256: '9e9baecc6680723b94bd37f6c5fec7f0362bbce170d61727e864fd585e6908d1',
    json: true,
  },
  e116LocalHistory: {
    role: 'prior-e116-historical-local-runtime-evidence',
    logicalPath: 'gayax-web/output/reverse-e116-world-runtime/local-history-runtime-evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e116-world-runtime', 'local-history-runtime-evidence.json'),
    bytes: 40_597,
    sha256: 'bde26f308edd75e95372bdde60a7e4f0802a4b34ebf68d0d42c99cddd67c22c6',
    json: true,
  },
  e116DynamicType4: {
    role: 'prior-e116-dynamic-type4-water-contract',
    logicalPath: 'gayax-web/output/reverse-e116-world-runtime/dynamic-type4-water-contract.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e116-world-runtime', 'dynamic-type4-water-contract.json'),
    bytes: 113_545,
    sha256: '298d83daf8d0828f8a7ee4a2015906d31daf417d28659116dd3ef5146c56b6c3',
    json: true,
  },
  e121Matrix: {
    role: 'prior-e121-zone-content-matrix',
    logicalPath: 'gayax-web/output/reverse-e121-zone-content-matrix/matrix.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e121-zone-content-matrix', 'matrix.json'),
    bytes: 831_761,
    sha256: '2070327907f656709629efb93145b85b9d4e9921d4435d244cf716c0eb53a4a3',
    json: true,
  },
  e121Coverage: {
    role: 'prior-e121-zone-content-coverage',
    logicalPath: 'gayax-web/output/reverse-e121-zone-content-matrix/coverage.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e121-zone-content-matrix', 'coverage.json'),
    json: true,
  },
  e122ZoneDataContract: {
    role: 'prior-e122-zone-data-contract',
    logicalPath: 'gayax-web/output/reverse-e122-zone-split-resolution/zone-data-contract.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e122-zone-split-resolution', 'zone-data-contract.json'),
    bytes: 79_156,
    sha256: '9d2ef8915583ec9f94b344d5b27b591f4f4e5b72a7c2e20c477bfe1096fde71e',
    json: true,
  },
  e122SplitContract: {
    role: 'prior-e122-split-resolution-contract',
    logicalPath: 'gayax-web/output/reverse-e122-zone-split-resolution/split-resolution-contract.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e122-zone-split-resolution', 'split-resolution-contract.json'),
    bytes: 393_893,
    sha256: 'e9ca9e279c4a392cd3d2223e1f725b3b27bc7e74e1d48f68ceef8e6b4c7420f0',
    json: true,
  },
  e89Evidence: {
    role: 'prior-e89-portal-transaction-evidence',
    logicalPath: 'gayax-web/output/reverse-e89-portal-transaction/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e89-portal-transaction', 'evidence.json'),
    bytes: 105_864,
    sha256: '8f8aeb07004363cc113118e74566ff06905c3d2d3a77f3936e3b3d50737b607c',
    json: true,
  },
  w019Audit: {
    role: 'prior-rf-w019-audit-current-snapshot',
    logicalPath: 'gayax-web/output/forward-rf-w019-map-fidelity/map-fidelity-audit.json',
    filePath: path.join(projectRoot, 'output', 'forward-rf-w019-map-fidelity', 'map-fidelity-audit.json'),
    json: true,
  },
  w019Manifest: {
    role: 'prior-rf-w019-manifest-current-snapshot',
    logicalPath: 'gayax-web/output/forward-rf-w019-map-fidelity/manifest.json',
    filePath: path.join(projectRoot, 'output', 'forward-rf-w019-map-fidelity', 'manifest.json'),
    json: true,
  },
  w019Markdown: {
    role: 'prior-rf-w019-report-current-snapshot',
    logicalPath: 'gayax-web/output/forward-rf-w019-map-fidelity/map-fidelity-audit.md',
    filePath: path.join(projectRoot, 'output', 'forward-rf-w019-map-fidelity', 'map-fidelity-audit.md'),
  },
});

const inputBuffers = {};
const inputArtifacts = {};
const parsedJsonInputs = {};
const grsPackages = {};
for (const [key, spec] of Object.entries(INPUT_SPECS)) {
  let buffer;
  if (spec.grs) {
    const grs = readGrsFile(spec.filePath);
    buffer = grs.buffer;
    grsPackages[key] = grs;
  } else {
    buffer = fs.readFileSync(spec.filePath);
  }
  inputArtifacts[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  if (spec.bytes !== undefined) {
    assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  }
  if (spec.sha256 !== undefined) {
    assertEqual(`input.${key}.sha256`, sha256(buffer), spec.sha256);
  }
  if (spec.retainBuffer !== false) inputBuffers[key] = buffer;
  if (spec.json) parsedJsonInputs[key] = JSON.parse(buffer.toString('utf8'));
}

const {
  clientMapJson: clientMapArchive,
  clientTerrainJson: clientTerrainArchive,
  terrainJson: terrainArchive,
  zoningPointsJson: zoningPointArchive,
  e103TinfoWaterContract: e103Contract,
  e116LocalHistory: e116History,
  e116DynamicType4: e116DynamicType4,
  e121Matrix: e121Matrix,
  e121Coverage: e121Coverage,
  e122ZoneDataContract: e122ZoneDataContract,
  e122SplitContract: e122SplitContract,
  e89Evidence: e89Evidence,
  w019Audit: w019Audit,
  w019Manifest: w019Manifest,
} = parsedJsonInputs;

assertEqual('workspace.clientMapArchive.maps', clientMapArchive.maps.length, 30);
assertEqual('workspace.clientMapArchive.worldBaseMaps', clientMapArchive.worldBaseMaps.length, 6);
assertEqual('workspace.clientMapArchive.tobZones', clientMapArchive.tobZones.length, 39);
assertEqual('workspace.clientTerrainArchive.zones', clientTerrainArchive.zones.length, 2);
assertEqual('workspace.terrainArchive.zones', terrainArchive.zones.length, 13);
assertEqual('workspace.activePlayableIds', GAYAX_PLAYABLE_ZONE_IDS.length, 17);
assertEqual('workspace.clientZones', GAYAX_ZONES.length, 49);
assertEqual('workspace.contentZones', GAYAX_CONTENT.zones.length, 49);
assertEqual('workspace.contentZoneData', GAYAX_CONTENT.zoneData.length, 55);

const SOURCE_SNAPSHOT_PATHS = Object.freeze([
  'gayax-web/src/client-map.js',
  'gayax-web/src/map-zone-authority.js',
  'gayax-web/src/worlds.js',
  'gayax-web/src/reference.js',
  'gayax-web/src/terrain.js',
  'gayax-web/src/client-terrain.js',
  'gayax-web/src/client-terrain-format.js',
  'gayax-web/src/game-data.js',
  'gayax-web/src/realtime.js',
  'gayax-web/src/travel-network.js',
  'gayax-web/public/world-renderer.js',
  'gayax-web/public/zone-map-ux.js',
  'gayax-web/scripts/grs.js',
  'gayax-web/scripts/import-gayax-patrol-nodes.js',
  'gayax-web/scripts/legacy-mysql.js',
  'gayax-web/scripts/zone-world-integrity-qa.mjs',
  'gayax-web/scripts/verify-rf-w019-map-fidelity.mjs',
  'gayax-web/scripts/verify-zone599-water-contract.mjs',
  'gayax-web/output/reverse-map-grs-authority/e80-detail599/analyze-e80-detail599.mjs',
]);

const sourceTexts = new Map();
const sourceSnapshots = {};
for (const relativePath of SOURCE_SNAPSHOT_PATHS) {
  const absolutePath = path.join(repoRoot, relativePath);
  const buffer = fs.readFileSync(absolutePath);
  const text = buffer.toString('utf8');
  const lines = text.endsWith('\n')
    ? text.split('\n').length - 1
    : text.split('\n').length;
  sourceSnapshots[relativePath] = {
    path: relativePath,
    bytes: buffer.length,
    lines,
    sha256: sha256(buffer),
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  };
  sourceTexts.set(relativePath, text);
  check(`source.${relativePath}.present`, buffer.length > 0 && lines > 0, `${buffer.length}B/${lines}L`);
}

function sourceAnchor(id, relativePath, needle, occurrence = 0) {
  const text = sourceTexts.get(relativePath);
  if (text === undefined) throw new Error(`missing source snapshot: ${relativePath}`);
  let cursor = 0;
  let line = 0;
  let found = -1;
  for (let index = 0; index <= occurrence; index += 1) {
    found = text.indexOf(needle, cursor);
    if (found < 0) {
      throw new Error(`${id}: needle not found in ${relativePath}: ${needle}`);
    }
    cursor = found + needle.length;
  }
  line = text.slice(0, found).split('\n').length;
  check(id, line > 0, `${relativePath}:${line} :: ${needle}`);
  return {
    path: relativePath,
    line,
    needle,
    sourceSha256: sourceSnapshots[relativePath].sha256,
  };
}

const sourceAnchors = {
  clientMapSummary: sourceAnchor(
    'anchor.clientMapSummary',
    'gayax-web/src/client-map.js',
    'export function clientMapSummary(zoneId)',
  ),
  clientMapTobOnly: sourceAnchor(
    'anchor.clientMapTobOnly',
    'gayax-web/src/client-map.js',
    "status: 'tob-only'",
  ),
  resolveZoneMapSource: sourceAnchor(
    'anchor.resolveZoneMapSource',
    'gayax-web/public/zone-map-ux.js',
    'export function resolveZoneMapSource(',
  ),
  runtimeSelection: sourceAnchor(
    'anchor.runtimeSelection',
    'gayax-web/public/world-renderer.js',
    'export function resolveClientBaseMapRuntimeSelection(world)',
  ),
  runtimeLayers: sourceAnchor(
    'anchor.runtimeLayers',
    'gayax-web/public/world-renderer.js',
    'export function resolveClientBaseMapLayers(world)',
  ),
  worlds: sourceAnchor(
    'anchor.worlds',
    'gayax-web/src/worlds.js',
    'export const WORLDS = new Map(',
  ),
  splitResolver: sourceAnchor(
    'anchor.splitResolver',
    'gayax-web/src/map-zone-authority.js',
    'export function resolveServerSplitZoneId(',
  ),
  selectorResolver: sourceAnchor(
    'anchor.selectorResolver',
    'gayax-web/src/map-zone-authority.js',
    'function resolveClientSelectorZoneId(',
  ),
  zone599Anomaly: sourceAnchor(
    'anchor.zone599Anomaly',
    'gayax-web/src/map-zone-authority.js',
    'const zone599YShift = {',
  ),
  zone420Overlay: sourceAnchor(
    'anchor.zone420Overlay',
    'gayax-web/src/map-zone-authority.js',
    'const overlay420 = {',
  ),
  reference420: sourceAnchor(
    'anchor.reference420',
    'gayax-web/src/reference.js',
    "server-only-market",
  ),
  terrainFrozen: sourceAnchor(
    'anchor.terrainFrozen',
    'gayax-web/src/terrain.js',
    'export const GAYAX_TERRAIN =',
  ),
  clientTerrain: sourceAnchor(
    'anchor.clientTerrain',
    'gayax-web/src/client-terrain.js',
    'export const GAYAX_CLIENT_TERRAIN =',
  ),
  grsKeyStream: sourceAnchor(
    'anchor.grsKeyStream',
    'gayax-web/scripts/grs.js',
    'export function createKeyStream(',
  ),
  grsDecodeResource: sourceAnchor(
    'anchor.grsDecodeResource',
    'gayax-web/scripts/grs.js',
    'export function decodeGrsResource(',
  ),
  grsReadFile: sourceAnchor(
    'anchor.grsReadFile',
    'gayax-web/scripts/grs.js',
    'export function readGrsFile(',
  ),
  legacyReadBuffers: sourceAnchor(
    'anchor.legacyReadBuffers',
    'gayax-web/scripts/legacy-mysql.js',
    'export function readLegacyTableBuffers(',
  ),
  vmdkExtractFiles: sourceAnchor(
    'anchor.vmdkExtractFiles',
    'gayax-web/scripts/import-gayax-patrol-nodes.js',
    'export function extractVmdkFiles(vmdkDir, fileSpecs) {',
  ),
  projectionAudit: sourceAnchor(
    'anchor.projectionAudit',
    'gayax-web/scripts/zone-world-integrity-qa.mjs',
    'function localRawTriggerBox(',
  ),
  e80NeighborOffsets: sourceAnchor(
    'anchor.e80NeighborOffsets',
    'gayax-web/output/reverse-map-grs-authority/e80-detail599/analyze-e80-detail599.mjs',
    'const NEIGHBOR_OFFSETS = Object.freeze([',
  ),
  e80SelectorParser: sourceAnchor(
    'anchor.e80SelectorParser',
    'gayax-web/output/reverse-map-grs-authority/e80-detail599/analyze-e80-detail599.mjs',
    'function parseZonesText(rawBuffer)',
  ),
  e80FirstNeighborHit: sourceAnchor(
    'anchor.e80FirstNeighborHit',
    'gayax-web/output/reverse-map-grs-authority/e80-detail599/analyze-e80-detail599.mjs',
    'function firstNeighborHit(records, chunkX, chunkY)',
  ),
  e80NeighborCensus: sourceAnchor(
    'anchor.e80NeighborCensus',
    'gayax-web/output/reverse-map-grs-authority/e80-detail599/analyze-e80-detail599.mjs',
    'const queriesByOffsetIndex = new Map();',
  ),
  safeArrival: sourceAnchor(
    'anchor.safeArrival',
    'gayax-web/src/realtime.js',
    'function findSafeArrivalPoint(',
  ),
  projectedArrival: sourceAnchor(
    'anchor.projectedArrival',
    'gayax-web/src/realtime.js',
    'function projectedTransitionArrival(',
  ),
};

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/implementation-contract.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/overlay-and-server-terrain.json`,
    `${outputDirectoryRelative}/zone-identity-map-matrix.json`,
    `${outputDirectoryRelative}/zone599-500grs-integrity.json`,
    `${outputDirectoryRelative}/zpid35-36-geometry.json`,
  ],
  notModified: [
    'runtime source code',
    'client binaries, GRS packages, map assets, or terrain assets',
    'MySQL source tables or archived JSON inputs',
    'prior evidence artifacts',
    'W019-R14 artifacts or DDS/PNG cutover state',
    'E131 scene wiring, transforms, or grounding',
    'existing RF-W020 portal/travel runtime implementation (prior context only)',
    'git history, branches, or index',
  ],
  excludedActions: [
    'network access',
    'SSH',
    'VM or guest execution',
    'GUI or browser interaction',
    'live database execution',
    'web-service startup',
    'original client execution',
    'derived worker execution',
  ],
});

const ISOLATION_BOUNDARY = Object.freeze({
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  coveredResiduals: [
    'W019-R01',
    'W019-R02',
    'W019-R11',
    'W019-R12',
    'W019-R13',
    'W019-R15',
    'W019-R17',
  ],
  explicitlyExcluded: {
    'W019-R14': {
      owner: 'unassigned',
      task: 'pending-positive-map-rendering-task',
      status: 'excluded-owner-unassigned',
      note:
        'DDS/PNG cutover is excluded from E132 and remains unassigned pending a positive map-rendering task; no DDS/PNG assets, renderer switching, or adoption work were modified.',
    },
    E131: {
      owner: 'E131',
      status: 'owned-and-handled-by-e131',
      note:
        'Scene wiring, transforms, and grounding are owned and handled by E131; E132 neither modifies nor re-closes them and treats asset identity only.',
    },
    RF_W020: {
      owner: 'RF-W020',
      status: 'prior-context-not-modified',
      note:
        'Existing portal/travel transaction work is prior context only and was not modified; RF-W020 is not assigned W019-R11 runtime work or W019-R14 cutover.',
    },
  },
  staticOnly: true,
  runtimeClaim: false,
  liveLoaderClaim: false,
  liveServerClaim: false,
  noNewBrowserObservation: true,
});

// ---------------------------------------------------------------------------
// Shared parsing and table helpers
// ---------------------------------------------------------------------------

const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
const WORLD_ORIGIN_CHUNK = 1000;
const SERVER_CHUNK_WORLD_UNITS = 500;
const NEIGHBOR_OFFSETS = Object.freeze([
  [0, 0],
  [0, 1], [1, 0], [0, -1], [-1, 0],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 0], [0, 2], [0, -2], [-2, 0],
  [2, 1], [2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2], [-2, 1], [-2, -1],
  [3, 0], [-3, 0], [0, 3], [0, -3],
  [1, 3], [-1, 3], [1, -3], [-1, -3], [3, 1], [-3, 1], [3, -1], [-3, -1],
  [2, 2], [2, -2], [-2, 2], [-2, -2],
]);

function normalizeBounds(row) {
  const width = row.x_max - row.x_min;
  const height = row.y_max - row.y_min;
  return {
    minX: normalizeNumber(row.x_min),
    minY: normalizeNumber(row.y_min),
    maxX: normalizeNumber(row.x_max),
    maxY: normalizeNumber(row.y_max),
    width: normalizeNumber(width),
    height: normalizeNumber(height),
  };
}

function boundsEqual(left, right) {
  return Boolean(
    left
    && right
    && left.minX === right.minX
    && left.minY === right.minY
    && left.maxX === right.maxX
    && left.maxY === right.maxY,
  );
}

function intersectionRect(left, right) {
  const minX = Math.max(left.minX, right.minX);
  const minY = Math.max(left.minY, right.minY);
  const maxX = Math.min(left.maxX, right.maxX);
  const maxY = Math.min(left.maxY, right.maxY);
  if (maxX <= minX || maxY <= minY) return null;
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function rectArea(rect) {
  return rect ? rect.width * rect.height : 0;
}

function boundsRelation(child, parent) {
  const overlap = intersectionRect(child, parent);
  const childArea = rectArea(child);
  const overlapArea = rectArea(overlap);
  const contained = (
    child.minX >= parent.minX
    && child.minY >= parent.minY
    && child.maxX <= parent.maxX
    && child.maxY <= parent.maxY
  );
  return {
    childArea,
    overlayArea: overlapArea,
    overlapRatio: childArea > 0 ? round(overlapArea / childArea, 9) : 0,
    contained,
    disjoint: overlapArea === 0,
    relation: contained ? 'contained' : overlapArea === 0 ? 'disjoint' : 'partial',
    intersection: overlap,
  };
}

function parseZonesText(rawBuffer) {
  const text = new TextDecoder('gbk').decode(rawBuffer).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const records = [];
  let lineIndex = 0;
  while (lineIndex < lines.length) {
    if (!lines[lineIndex].trim()) {
      lineIndex += 1;
      continue;
    }
    const idLine = lines[lineIndex];
    if (!idLine.startsWith('#')) {
      throw new Error(`zones.txt line ${lineIndex + 1} is not #ZoneID`);
    }
    const id = Number(idLine.slice(1));
    const name = lines[lineIndex + 1] ?? '';
    const flagLine = lines[lineIndex + 2] ?? '';
    const typeLine = lines[lineIndex + 3] ?? '';
    const [xMin, yMin] = (lines[lineIndex + 4] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const [width, height] = (lines[lineIndex + 5] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    if (
      !Number.isInteger(id)
      || ![xMin, yMin, width, height].every(Number.isInteger)
      || !PE_TYPE_BITS.has(type)
    ) {
      throw new Error(`zones.txt parse failure at line ${lineIndex + 1}`);
    }
    const flags = (flagLine[0] === '1' ? 1 : 0) | (flagLine[2] === '1' ? 8 : 0);
    records.push({
      order: records.length,
      id,
      name,
      flagLine,
      typeLine,
      type,
      flags,
      runtimeFlags: flags | PE_TYPE_BITS.get(type),
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: xMin + width,
      yMaxExclusive: yMin + height,
      selectorEligible: ((flags | PE_TYPE_BITS.get(type)) & 2) !== 0,
    });
    lineIndex += 6;
  }
  return records;
}

function selectorRecordByZone(records, zoneId) {
  return records.find((record) => record.id === Number(zoneId)) ?? null;
}

function resolveSelector(records, chunkX, chunkY) {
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

function firstNeighborHit(records, chunkX, chunkY) {
  for (let offsetIndex = 0; offsetIndex < NEIGHBOR_OFFSETS.length; offsetIndex += 1) {
    const [dx, dy] = NEIGHBOR_OFFSETS[offsetIndex];
    const targetX = chunkX + dx;
    const targetY = chunkY + dy;
    const resolved = resolveSelector(records, targetX, targetY);
    if (resolved !== 0) {
      return {
        offsetIndex,
        dx,
        dy,
        targetX,
        targetY,
        resolved,
      };
    }
  }
  return null;
}

function rectangleFromServerBounds(bounds) {
  const xMin = bounds.minX / SERVER_CHUNK_WORLD_UNITS + WORLD_ORIGIN_CHUNK;
  const yMin = bounds.minY / SERVER_CHUNK_WORLD_UNITS + WORLD_ORIGIN_CHUNK;
  const width = bounds.width / SERVER_CHUNK_WORLD_UNITS;
  const height = bounds.height / SERVER_CHUNK_WORLD_UNITS;
  if (![xMin, yMin, width, height].every(Number.isInteger)) {
    throw new Error('ZoneData bounds are not 500-world-unit aligned');
  }
  return {
    xMin,
    yMin,
    width,
    height,
    xMaxExclusive: xMin + width,
    yMaxExclusive: yMin + height,
  };
}

function resolveServerSplitFromRows(rows, currentZoneId, x, y) {
  const numericCurrent = Number(currentZoneId);
  const floor = numericCurrent - (numericCurrent % 100);
  for (const row of rows) {
    if (!row.active17) continue;
    if (row.ZoneID >= numericCurrent || row.ZoneID < floor) continue;
    if (
      x >= row.x_min
      && x <= row.x_max
      && y >= row.y_min
      && y <= row.y_max
    ) {
      return row.ZoneID;
    }
  }
  return numericCurrent;
}

function pointInInclusiveBounds(row, x, y) {
  return x >= row.x_min && x <= row.x_max && y >= row.y_min && y <= row.y_max;
}

function axisAtoms(values) {
  const sorted = [...new Set(values)].sort(numericSort);
  const atoms = [];
  for (let index = 0; index < sorted.length; index += 1) {
    atoms.push({
      kind: 'point',
      low: sorted[index],
      high: sorted[index],
      representative: sorted[index],
      measure: 0,
    });
    if (index + 1 < sorted.length) {
      const next = sorted[index + 1];
      atoms.push({
        kind: 'interval',
        low: sorted[index],
        high: next,
        representative: (sorted[index] + next) / 2,
        measure: next - sorted[index],
      });
    }
  }
  return atoms;
}

function enumerateWinners(region, candidates, fallbackZoneId) {
  const xAtoms = axisAtoms([
    region.minX,
    region.maxX,
    ...candidates.flatMap((row) => [row.x_min, row.x_max]),
  ]);
  const yAtoms = axisAtoms([
    region.minY,
    region.maxY,
    ...candidates.flatMap((row) => [row.y_min, row.y_max]),
  ]);
  const winners = new Map();
  let totalArea = 0;
  for (const xAtom of xAtoms) {
    if (xAtom.representative < region.minX || xAtom.representative > region.maxX) continue;
    for (const yAtom of yAtoms) {
      if (yAtom.representative < region.minY || yAtom.representative > region.maxY) continue;
      const area = xAtom.measure * yAtom.measure;
      const winnerRow = candidates.find((row) => (
        pointInInclusiveBounds(row, xAtom.representative, yAtom.representative)
      ));
      const winner = winnerRow?.ZoneID ?? fallbackZoneId;
      const entry = winners.get(winner) ?? {
        zoneId: winner,
        area: 0,
        atomCount: 0,
        pointAtomCount: 0,
        intervalAtomCount: 0,
      };
      entry.atomCount += 1;
      if (xAtom.kind === 'point' || yAtom.kind === 'point') {
        entry.pointAtomCount += 1;
      } else {
        entry.intervalAtomCount += 1;
      }
      entry.area += area;
      totalArea += area;
      winners.set(winner, entry);
    }
  }
  return {
    totalPositiveMeasureArea: normalizeNumber(totalArea),
    winners: [...winners.values()]
      .map((entry) => ({
        ...entry,
        area: normalizeNumber(entry.area),
        shareOfRegion: totalArea > 0 ? round(entry.area / totalArea, 9) : 0,
      }))
      .sort((left, right) => right.area - left.area || left.zoneId - right.zoneId),
  };
}

const zoneDataTable = readLegacyTableBuffers(
  inputBuffers.zoneDataFrm,
  inputBuffers.zoneDataMyd,
);
const zoningPointTable = readLegacyTableBuffers(
  inputBuffers.zoningPointFrm,
  inputBuffers.zoningPointMyd,
);
assertEqual('table.zoneData.recordLength', zoneDataTable.recordLength, 341);
assertEqual('table.zoneData.physicalRows', zoneDataTable.physicalRowCount, 55);
assertEqual('table.zoneData.activeRows', zoneDataTable.rows.length, 55);
assertEqual('table.zoningPoint.recordLength', zoningPointTable.recordLength, 63);
assertEqual('table.zoningPoint.physicalRows', zoningPointTable.physicalRowCount, 110);
assertEqual('table.zoningPoint.activeRows', zoningPointTable.rows.length, 110);

const activeZoneListText = inputBuffers.activeZoneList.toString('utf8');
const activeZoneMatch = activeZoneListText.match(/^ZONES="(?<zones>[^"]+)"/m);
if (!activeZoneMatch?.groups?.zones) {
  throw new Error('zone_list/test does not contain ZONES assignment');
}
const activeZoneTokens = activeZoneMatch.groups.zones.trim().split(/\s+/).filter(Boolean);
assertEqual('activeZoneList.rawTokens', activeZoneTokens.length, 18);
assertEqual('activeZoneList.placeholder', activeZoneTokens[0], '000');
const activeZoneIds = activeZoneTokens
  .filter((token) => token !== '000')
  .map(Number)
  .sort(numericSort);
const activeZoneSet = new Set(activeZoneIds);
assertEqual('activeZoneList.effectiveCount', activeZoneIds.length, 17);
assertJsonEqual(
  'activeZoneList.ids',
  activeZoneIds,
  [120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399, 410, 499, 520, 599],
);
assertJsonEqual(
  'activeZoneList.playableMatch',
  [...GAYAX_PLAYABLE_ZONE_IDS].map(Number).sort(numericSort),
  activeZoneIds,
);

const physicalZoneRows = zoneDataTable.rows.map((row, physicalIndex) => {
  const record = inputBuffers.zoneDataMyd.subarray(
    physicalIndex * zoneDataTable.recordLength,
    (physicalIndex + 1) * zoneDataTable.recordLength,
  );
  assertEqual(`zoneData.row.${physicalIndex}.status`, record[0], 0xff);
  return {
    ...row,
    physicalIndex,
    sourceOffset: physicalIndex * zoneDataTable.recordLength,
    sourceStatusByte: record[0],
    sourceRecordSha256: sha256(record),
    bounds: normalizeBounds(row),
    typeMask: row.Type,
    active17: activeZoneSet.has(row.ZoneID),
  };
});
const runtimeZoneRows = [...physicalZoneRows]
  .sort((left, right) => left.ZoneID - right.ZoneID)
  .map((row, runtimeIndex) => ({
    ...row,
    runtimeOrderZeroBased: runtimeIndex,
    runtimeOrderOneBased: runtimeIndex + 1,
    activeListRank: activeZoneIds.indexOf(row.ZoneID) >= 0
      ? activeZoneIds.indexOf(row.ZoneID) + 1
      : null,
  }));
const physicalZoneById = new Map(physicalZoneRows.map((row) => [row.ZoneID, row]));
const runtimeZoneById = new Map(runtimeZoneRows.map((row) => [row.ZoneID, row]));
assertEqual('zoneData.uniqueIds', runtimeZoneById.size, 55);
assertJsonEqual(
  'zoneData.runtimeOrder',
  runtimeZoneRows.map((row) => row.ZoneID),
  [...runtimeZoneRows.map((row) => row.ZoneID)].sort(numericSort),
);
assertEqual('zoneData.physicalIndex420', physicalZoneById.get(420).physicalIndex, 26);
assertEqual('zoneData.physicalIndex410', physicalZoneById.get(410).physicalIndex, 41);
assertEqual('zoneData.runtimeOrderZero410', runtimeZoneById.get(410).runtimeOrderZeroBased, 46);
assertEqual('zoneData.runtimeOrderZero420', runtimeZoneById.get(420).runtimeOrderZeroBased, 47);
assertEqual('zoneData.runtimeOrderOne410', runtimeZoneById.get(410).runtimeOrderOneBased, 47);
assertEqual('zoneData.runtimeOrderOne420', runtimeZoneById.get(420).runtimeOrderOneBased, 48);

for (const row of runtimeZoneRows) {
  const webRow = getZoneData(row.ZoneID);
  check(`zoneData.web.${row.ZoneID}.present`, Boolean(webRow), webRow ? 'present' : 'missing');
  if (webRow) {
    assertEqual(
      `zoneData.web.${row.ZoneID}.bounds`,
      ['minX', 'minY', 'maxX', 'maxY', 'width', 'height'].every((key) => (
        Math.abs(Number(webRow.bounds[key]) - Number(row.bounds[key])) <= 0.001
      )),
      true,
      JSON.stringify(webRow.bounds),
    );
    assertEqual(`zoneData.web.${row.ZoneID}.typeMask`, webRow.typeMask, row.typeMask);
  }
}

const physicalZoningRows = zoningPointTable.rows.map((row, physicalIndex) => {
  const record = inputBuffers.zoningPointMyd.subarray(
    physicalIndex * zoningPointTable.recordLength,
    (physicalIndex + 1) * zoningPointTable.recordLength,
  );
  assertEqual(`zoningPoint.row.${physicalIndex}.status`, record[0], 0xff);
  return {
    ...row,
    physicalIndex,
    sourceOffset: physicalIndex * zoningPointTable.recordLength,
    sourceStatusByte: record[0],
    sourceRecordSha256: sha256(record),
  };
});
const zoningById = new Map(physicalZoningRows.map((row) => [row.ZPID, row]));
assertEqual('zoningPoint.uniqueZpids', zoningById.size, 110);
assertEqual('zoningPoint.archiveCount', zoningPointArchive.records.length, 110);
for (const archived of zoningPointArchive.records) {
  const raw = zoningById.get(archived.ZPID);
  check(`zoningPoint.archive.${archived.ZPID}.present`, Boolean(raw), 'present');
  assertEqual(`zoningPoint.archive.${archived.ZPID}.physicalIndex`, archived.sourcePhysicalIndex, raw.physicalIndex);
  assertEqual(`zoningPoint.archive.${archived.ZPID}.offset`, archived.sourceOffset, raw.sourceOffset);
  assertEqual(`zoningPoint.archive.${archived.ZPID}.sha`, archived.sourceRecordSha256, raw.sourceRecordSha256);
}

// ---------------------------------------------------------------------------
// W019-R01 / W019-R02: active-interior map identity matrix and 122/322 aliases
// ---------------------------------------------------------------------------

const activeInteriorIds = activeZoneIds.filter((zoneId) => (
  !buildZoneIdentity(zoneId).isParentZone && zoneId !== 410
));
assertJsonEqual(
  'matrix.activeInteriorIds',
  activeInteriorIds,
  [120, 121, 122, 131, 220, 221, 222, 320, 321, 322, 520],
);
const activeInteriorIdSet = new Set(activeInteriorIds);
assertEqual('matrix.activeInteriorCount', activeInteriorIds.length, 11);
assertEqual(
  'matrix.excludes420',
  activeInteriorIdSet.has(420),
  false,
);

const aabbGroups = new Map();
for (const row of runtimeZoneRows) {
  const key = [
    row.bounds.minX,
    row.bounds.minY,
    row.bounds.maxX,
    row.bounds.maxY,
  ].join('|');
  const group = aabbGroups.get(key) ?? [];
  group.push(row.ZoneID);
  aabbGroups.set(key, group);
}
for (const group of aabbGroups.values()) group.sort(numericSort);
const sameAabbGroupFor = (zoneId) => {
  const row = runtimeZoneById.get(Number(zoneId));
  const key = [
    row.bounds.minX,
    row.bounds.minY,
    row.bounds.maxX,
    row.bounds.maxY,
  ].join('|');
  return [...aabbGroups.get(key)];
};
assertJsonEqual(
  'matrix.aabbGroup122',
  sameAabbGroupFor(122),
  [4, 122, 202, 222, 322],
);
assertJsonEqual(
  'matrix.aabbGroup322',
  sameAabbGroupFor(322),
  [4, 122, 202, 222, 322],
);
assertJsonEqual(
  'matrix.aabbGroup122.e121ListedPeers',
  sameAabbGroupFor(122).filter((candidate) => candidate >= 120),
  [122, 202, 222, 322],
);

const TOB_ALIAS = Object.freeze({
  122: 222,
  322: 222,
});
const infoIndex = grsPackages.infoGrs.index;
const etcIndex = grsPackages.etcGrs.index;
const grsKeyStream = createKeyStream();

function findGrsEntryByExactName(index, targetName) {
  return index.entries.find(
    (entry) => entry.name.toLowerCase() === targetName.toLowerCase(),
  ) ?? null;
}

function decodedGrsSummary(packageKey, targetName) {
  const grs = grsPackages[packageKey];
  const entry = findGrsEntryByExactName(grs.index, targetName);
  if (!entry) {
    return {
      entryName: targetName,
      present: false,
      storedSize: null,
      decodedBytes: null,
      decodedSha256: null,
      first16Hex: null,
    };
  }
  const decoded = decodeGrsResource(
    grs.buffer,
    grs.index,
    entry,
    grsKeyStream,
  );
  return {
    entryName: entry.name,
    present: true,
    storedSize: entry.storedSize,
    decodedBytes: decoded.length,
    decodedSha256: sha256(decoded),
    first16Hex: decoded.subarray(0, 16).toString('hex'),
  };
}

const aliasResourceEvidence = {
  info: {
    package: inputArtifacts.infoGrs,
    root: infoIndex.root,
    entryCount: infoIndex.entries.length,
    dataLength: infoIndex.dataLength,
    rootHashHex: infoIndex.rootHash.toString('hex'),
    sharedTob: decodedGrsSummary('infoGrs', '/z222.tob'),
    direct122: decodedGrsSummary('infoGrs', '/z122.tob'),
    direct322: decodedGrsSummary('infoGrs', '/z322.tob'),
  },
  etc: {
    package: inputArtifacts.etcGrs,
    root: etcIndex.root,
    entryCount: etcIndex.entries.length,
    dataLength: etcIndex.dataLength,
    rootHashHex: etcIndex.rootHash.toString('hex'),
    sharedScene: decodedGrsSummary('etcGrs', '/z222.NIF'),
    direct122: decodedGrsSummary('etcGrs', '/z122.NIF'),
    direct322: decodedGrsSummary('etcGrs', '/z322.NIF'),
  },
  loadingMethod: {
    reader: 'readGrsFile',
    decoder: 'decodeGrsResource',
    keyStream: 'createKeyStream(default seed 0x6fd9418)',
  },
  aliasRule: 'FUN_0057A0E0 %100==0x16 -> Zone 222',
  aliasRuleSource: {
    priorEvidence: 'gayax-web/output/reverse-e121-zone-content-matrix/coverage.json',
    evidenceId: 'E121',
    staticOnly: true,
    sceneWiringOwner: 'E131',
    sceneWiringHandledByE131: true,
    e132SceneWiringClaimed: false,
  },
  mutationAllowed: false,
};

assertEqual('alias.info.sharedTob.present', aliasResourceEvidence.info.sharedTob.present, true);
assertEqual('alias.info.sharedTob.bytes', aliasResourceEvidence.info.sharedTob.decodedBytes, 96);
assertEqual(
  'alias.info.sharedTob.sha',
  aliasResourceEvidence.info.sharedTob.decodedSha256,
  'ab5517e6c4209ac967f580917e91ddb4809614bcbe7c1a08fc8f4db2312e600d',
);
assertEqual('alias.info.direct122.absent', aliasResourceEvidence.info.direct122.present, false);
assertEqual('alias.info.direct322.absent', aliasResourceEvidence.info.direct322.present, false);
assertEqual('alias.etc.sharedScene.present', aliasResourceEvidence.etc.sharedScene.present, true);
assertEqual('alias.etc.sharedScene.bytes', aliasResourceEvidence.etc.sharedScene.decodedBytes, 3_444_038);
assertEqual(
  'alias.etc.sharedScene.sha',
  aliasResourceEvidence.etc.sharedScene.decodedSha256,
  '55e975d9cfa88653ade701ff84494105ac98b9a0f287d79fbf3d3dd08060e115',
);
assertEqual('alias.etc.direct122.absent', aliasResourceEvidence.etc.direct122.present, false);
assertEqual('alias.etc.direct322.absent', aliasResourceEvidence.etc.direct322.present, false);
assertEqual(
  'alias.info.sharedTob.header',
  aliasResourceEvidence.info.sharedTob.first16Hex.slice(0, 8),
  '0a000000',
);
assertEqual(
  'alias.etc.sharedScene.header',
  aliasResourceEvidence.etc.sharedScene.first16Hex.slice(0, 16),
  Buffer.from('NetImmer').toString('hex'),
);
assertEqual(
  'alias.sceneWiring.owner',
  aliasResourceEvidence.aliasRuleSource.sceneWiringOwner,
  'E131',
);
assertEqual(
  'alias.sceneWiring.handled',
  aliasResourceEvidence.aliasRuleSource.sceneWiringHandledByE131,
  true,
);
assertEqual(
  'alias.sceneWiring.notClaimedByE132',
  aliasResourceEvidence.aliasRuleSource.e132SceneWiringClaimed,
  false,
);

const e121CoverageById = new Map(
  (e121Coverage.activeInteriorIdentityChecks ?? []).map((entry) => [
    Number(entry.zoneId),
    entry,
  ]),
);
assertEqual('matrix.e121CoverageCount', e121CoverageById.size, 11);

const identityRows = [];
for (const zoneId of activeInteriorIds) {
  const zoneIdText = String(zoneId);
  const zone = getZone(zoneIdText);
  const zoneData = getZoneData(zoneId);
  const rawRow = runtimeZoneById.get(zoneId);
  const world = WORLDS.get(zoneIdText);
  const summary = clientMapSummary(zoneIdText);
  const canonicalIdentity = buildZoneIdentity(zoneIdText);
  const parentId = Number(canonicalIdentity.parentZoneId);
  const parentRow = runtimeZoneById.get(parentId);
  const relation = boundsRelation(rawRow.bounds, parentRow.bounds);
  const plan = resolveZoneMapSource(world.clientMap, world);
  const runtimeSelection = resolveClientBaseMapRuntimeSelection(world);
  const runtimeLayers = resolveClientBaseMapLayers(world);
  const aliasZoneId = TOB_ALIAS[zoneId] ?? null;
  const directTob = summary?.tob ?? null;
  let tobFileDiskValidation = null;
  if (directTob?.file?.path) {
    const absoluteTobPath = path.join(projectRoot, directTob.file.path);
    const tobBuffer = fs.readFileSync(absoluteTobPath);
    tobFileDiskValidation = {
      logicalPath: relativeLogicalPath(absoluteTobPath),
      bytes: tobBuffer.length,
      sha256: sha256(tobBuffer),
      matchesClientMapSummary:
        tobBuffer.length === directTob.file.bytes
        && sha256(tobBuffer) === directTob.file.sha256,
    };
  }
  const priorCoverage = e121CoverageById.get(zoneId);

  check(`matrix.${zoneId}.world`, Boolean(world), 'WORLDS entry present');
  check(`matrix.${zoneId}.summary`, Boolean(zone), 'getZone present');
  check(`matrix.${zoneId}.zoneData`, Boolean(zoneData), 'getZoneData present');
  check(`matrix.${zoneId}.canonicalIdentity`, Boolean(canonicalIdentity), 'identity present');
  check(`matrix.${zoneId}.coverage`, Boolean(priorCoverage), 'E121 coverage row present');
  assertJsonEqual(`matrix.${zoneId}.worldSummary`, summary, world.clientMap);
  assertEqual(
    `matrix.${zoneId}.bounds`,
    ['minX', 'minY', 'maxX', 'maxY', 'width', 'height'].every((key) => (
      Math.abs(Number(rawRow.bounds[key]) - Number(zone.server.bounds[key])) <= 0.001
    )),
    true,
    JSON.stringify({ raw: rawRow.bounds, web: zone.server.bounds }),
  );
  assertEqual(`matrix.${zoneId}.parent`, canonicalIdentity.parentZoneId, String(parentId));
  assertEqual(`matrix.${zoneId}.plan.status`, plan.status, 'terrain-fallback');
  assertEqual(`matrix.${zoneId}.plan.layers`, plan.layers.length, 0);
  assertEqual(`matrix.${zoneId}.plan.coverage`, plan.coverageRatio, 0);
  assertEqual(`matrix.${zoneId}.plan.label`, plan.label, '区域地形图');
  assertEqual(
    `matrix.${zoneId}.plan.uncovered`,
    plan.uncoveredPresentation,
    'terrain-fallback',
  );
  assertEqual(`matrix.${zoneId}.runtimeLayers`, runtimeLayers.length, 0);
  assertEqual(`matrix.${zoneId}.selection.renderer`, runtimeSelection.rendererActivated, false);
  assertEqual(
    `matrix.${zoneId}.coverage.parent`,
    Number(priorCoverage.logicalHierarchyId),
    parentId,
  );
  assertEqual(
    `matrix.${zoneId}.coverage.alias`,
    priorCoverage.rawLayoutAliasZoneId,
    aliasZoneId,
  );

  if (aliasZoneId === null) {
    check(`matrix.${zoneId}.map.present`, Boolean(summary), 'clientMapSummary present');
    assertEqual(`matrix.${zoneId}.map.status`, summary.status, 'tob-only');
    assertEqual(`matrix.${zoneId}.map.baseLayers`, summary.baseMapLayers.length, 0);
    assertEqual(`matrix.${zoneId}.map.canonicalLayers`, summary.canonicalBaseMapLayers.length, 0);
    assertEqual(`matrix.${zoneId}.selection.composition`, runtimeSelection.composition, 'none');
    assertEqual(
      `matrix.${zoneId}.selection.activation`,
      runtimeSelection.activationState,
      'no-base-map',
    );
    assertEqual(`matrix.${zoneId}.plan.mappingBasis`, plan.mappingBasis, 'not-applicable');
    assertEqual(`matrix.${zoneId}.plan.identity`, plan.identity.zoneId, zoneIdText);
    assertEqual(`matrix.${zoneId}.plan.identity.parent`, plan.identity.parentZoneId, String(parentId));
    assertEqual(`matrix.${zoneId}.tob.disk`, tobFileDiskValidation.matchesClientMapSummary, true);
    assertEqual(`matrix.${zoneId}.tob.records`, directTob.recordCount > 0, true);
  } else {
    assertEqual(`matrix.${zoneId}.map.null`, summary, null);
    assertEqual(`matrix.${zoneId}.plan.runtime`, plan.runtime, null);
    assertEqual(`matrix.${zoneId}.plan.identity`, plan.identity, null);
    assertEqual(`matrix.${zoneId}.selection.composition`, runtimeSelection.composition, 'legacy-fallback');
    assertEqual(
      `matrix.${zoneId}.selection.activation`,
      runtimeSelection.activationState,
      'legacy-fallback',
    );
    assertEqual(`matrix.${zoneId}.selection.identity`, runtimeSelection.identity, null);
    assertEqual(`matrix.${zoneId}.plan.mappingBasis`, plan.mappingBasis, null);
    assertEqual(`matrix.${zoneId}.alias`, aliasZoneId, 222);
    assertEqual(
      `matrix.${zoneId}.sharedTob.sha`,
      aliasResourceEvidence.info.sharedTob.decodedSha256,
      aliasResourceEvidence.info.sharedTob.decodedSha256,
    );
    assertEqual(
      `matrix.${zoneId}.sharedScene.sha`,
      aliasResourceEvidence.etc.sharedScene.decodedSha256,
      aliasResourceEvidence.etc.sharedScene.decodedSha256,
    );
    assertEqual(`matrix.${zoneId}.parent.disjoint`, relation.disjoint, true);
    assertEqual(`matrix.${zoneId}.parent.overlapRatio`, relation.overlapRatio, 0);
  }

  identityRows.push({
    zoneId: zoneIdText,
    name: zone.name,
    active17: rawRow.active17,
    activeListRank: rawRow.activeListRank,
    logicalHierarchyId: String(parentId),
    parentDisplayName: canonicalIdentity.parentDisplayName,
    canonicalIdentity: {
      zoneId: canonicalIdentity.zoneId,
      status: canonicalIdentity.status,
      authorityClass: canonicalIdentity.authorityClass,
      parentZoneId: canonicalIdentity.parentZoneId,
      regionZoneId: canonicalIdentity.regionZoneId,
      runtimeZoneId: canonicalIdentity.runtimeZoneId,
      parentDisplayName: canonicalIdentity.parentDisplayName,
      regionDisplayName: canonicalIdentity.regionDisplayName,
      displayName: canonicalIdentity.displayName,
      isPlayable: canonicalIdentity.isPlayable,
      isParentZone: canonicalIdentity.isParentZone,
      isServerOverlay: canonicalIdentity.isServerOverlay,
    },
    bounds: rawRow.bounds,
    typeMask: rawRow.typeMask,
    typeLabels: zoneData.typeLabels,
    worldSize: {
      width: world.width,
      height: world.height,
    },
    parentBounds: parentRow.bounds,
    boundsRelationToParent: relation,
    sameAabbGroup: sameAabbGroupFor(zoneId),
    sameAabbPeers: sameAabbGroupFor(zoneId).filter((candidate) => candidate !== zoneId),
    clientMapPresent: Boolean(summary),
    clientMap: summary,
    mapPlan: plan,
    runtimeSelection,
    runtimeLayerCount: runtimeLayers.length,
    tobAlias: aliasZoneId === null
      ? null
      : {
          zoneId: zoneIdText,
          aliasZoneId: String(aliasZoneId),
          directTobEntryAbsent: aliasResourceEvidence.info.direct122.present === false
            && aliasResourceEvidence.info.direct322.present === false,
          effectiveTobEntry: aliasResourceEvidence.info.sharedTob,
          directSceneEntryAbsent: aliasResourceEvidence.etc.direct122.present === false
            && aliasResourceEvidence.etc.direct322.present === false,
          effectiveSceneEntry: aliasResourceEvidence.etc.sharedScene,
          aliasRule: aliasResourceEvidence.aliasRule,
          sceneWiringHandledByE131: true,
          e132SceneWiringClaimed: false,
        },
    tobFileDiskValidation,
    priorCoverageCrossCheck: {
      path: 'gayax-web/output/reverse-e121-zone-content-matrix/coverage.json',
      boundsWithinLogicalHierarchy: priorCoverage.boundsWithinLogicalHierarchy,
      overlapRatio: priorCoverage.overlapRatio,
      sameAabbZoneIds: priorCoverage.sameAabbZoneIds,
      rawLayoutAliasZoneId: priorCoverage.rawLayoutAliasZoneId,
    },
  });
}

const tobOnlyRows = identityRows.filter((row) => row.clientMapPresent);
const nullMapRows = identityRows.filter((row) => !row.clientMapPresent);
assertEqual('matrix.tobOnlyCount', tobOnlyRows.length, 9);
assertEqual('matrix.nullMapCount', nullMapRows.length, 2);
assertJsonEqual(
  'matrix.tobOnlyIds',
  tobOnlyRows.map((row) => Number(row.zoneId)),
  [120, 121, 131, 220, 221, 222, 320, 321, 520],
);
assertJsonEqual(
  'matrix.nullMapIds',
  nullMapRows.map((row) => Number(row.zoneId)),
  [122, 322],
);
assertEqual(
  'matrix.aliasRows.sceneWiringHandledByE131',
  nullMapRows.every((row) => row.tobAlias?.sceneWiringHandledByE131 === true),
  true,
);

// ---------------------------------------------------------------------------
// W019-R11: ZPID 35/36 raw geometry, Web projection, and arrival anomaly
// ---------------------------------------------------------------------------

const PORTAL_EPSILON = 1e-7;
const PROJECTION_ARCHIVE_TOLERANCE = 0.001;
function roundBox(box, digits = 6) {
  return {
    min: {
      x: round(box.min.x, digits),
      y: round(box.min.y, digits),
    },
    max: {
      x: round(box.max.x, digits),
      y: round(box.max.y, digits),
    },
  };
}

function boxCenter(box) {
  return {
    x: (box.min.x + box.max.x) / 2,
    y: (box.min.y + box.max.y) / 2,
  };
}

function boxesNearlyEqual(left, right, tolerance = 1e-5) {
  if (!left || !right) return false;
  return ['min', 'max'].every((edge) => (
    ['x', 'y'].every((axis) => (
      Math.abs(Number(left[edge]?.[axis]) - Number(right[edge]?.[axis])) <= tolerance
    ))
  ));
}

function rawBoxInsideWorld(box, world) {
  return (
    box.min.x >= -PORTAL_EPSILON
    && box.min.y >= -PORTAL_EPSILON
    && box.max.x <= world.width + PORTAL_EPSILON
    && box.max.y <= world.height + PORTAL_EPSILON
  );
}

function adjustedPortalBox(rawBox, world) {
  const clip = (value, maximum) => Math.max(0, Math.min(maximum, value));
  return roundBox({
    min: {
      x: clip(rawBox.min.x, world.width),
      y: clip(rawBox.min.y, world.height),
    },
    max: {
      x: clip(rawBox.max.x, world.width),
      y: clip(rawBox.max.y, world.height),
    },
  });
}

function portalClampDelta(rawBox, world) {
  const clip = (value, maximum) => Math.max(0, Math.min(maximum, value));
  return {
    min: {
      x: round(clip(rawBox.min.x, world.width) - rawBox.min.x, 6),
      y: round(clip(rawBox.min.y, world.height) - rawBox.min.y, 6),
    },
    max: {
      x: round(clip(rawBox.max.x, world.width) - rawBox.max.x, 6),
      y: round(clip(rawBox.max.y, world.height) - rawBox.max.y, 6),
    },
  };
}

function pointInsideWorld(point, world) {
  return (
    point.x >= -PORTAL_EPSILON
    && point.y >= -PORTAL_EPSILON
    && point.x <= world.width + PORTAL_EPSILON
    && point.y <= world.height + PORTAL_EPSILON
  );
}

const r11Specs = Object.freeze([
  Object.freeze({
    directionId: '120->199',
    zpid: 36,
    sourceZoneId: 120,
    targetZoneId: 199,
  }),
  Object.freeze({
    directionId: '199->120',
    zpid: 35,
    sourceZoneId: 199,
    targetZoneId: 120,
  }),
]);

const zpidRecords = {};
for (const zpid of [35, 36]) {
  const raw = zoningById.get(zpid);
  const archived = zoningPointArchive.records.find((row) => row.ZPID === zpid);
  check(`r11.zpid.${zpid}.raw`, Boolean(raw), 'raw row present');
  check(`r11.zpid.${zpid}.archive`, Boolean(archived), 'archive row present');
  const rawBox = {
    min: {
      x: raw.x_min,
      y: raw.y_min,
      z: raw.z_min,
    },
    max: {
      x: raw.x_max,
      y: raw.y_max,
      z: raw.z_max,
    },
  };
  zpidRecords[zpid] = {
    zpid,
    physicalIndex: raw.physicalIndex,
    sourceOffset: raw.sourceOffset,
    sourceStatusByte: raw.sourceStatusByte,
    sourceRecordSha256: raw.sourceRecordSha256,
    zoneId: raw.ZoneID,
    toZoneId: raw.ToZoneID,
    gameId: raw.GameID,
    rawBoxWorld: rawBox,
    delta: {
      dx: raw.dx,
      dy: raw.dy,
      dz: raw.dz,
      dh: raw.dh,
    },
    needItemId: raw.need_itemid,
    needItemType: raw.need_itemtype,
    priority: raw.Priority,
  };
  assertEqual(`r11.zpid.${zpid}.zone`, raw.ZoneID, archived.ZoneID);
  assertEqual(`r11.zpid.${zpid}.toZone`, raw.ToZoneID, archived.ToZoneID);
  assertEqual(`r11.zpid.${zpid}.xMin`, raw.x_min, archived.x_min);
  assertEqual(`r11.zpid.${zpid}.xMax`, raw.x_max, archived.x_max);
  assertEqual(`r11.zpid.${zpid}.yMin`, raw.y_min, archived.y_min);
  assertEqual(`r11.zpid.${zpid}.yMax`, raw.y_max, archived.y_max);
  assertEqual(`r11.zpid.${zpid}.dz`, raw.dz, archived.dz);
}

assertEqual('r11.zpid35.source', zpidRecords[35].zoneId, 199);
assertEqual('r11.zpid35.target', zpidRecords[35].toZoneId, 120);
assertEqual('r11.zpid36.source', zpidRecords[36].zoneId, 120);
assertEqual('r11.zpid36.target', zpidRecords[36].toZoneId, 199);
assertEqual('r11.zpid35.physicalIndex', zpidRecords[35].physicalIndex, 34);
assertEqual('r11.zpid36.physicalIndex', zpidRecords[36].physicalIndex, 35);
assertEqual(
  'r11.zpid35.sha',
  zpidRecords[35].sourceRecordSha256,
  'f94e2cb57df193bcc588778ce3cbd427fbcdbbfc73294f0249fac91c535a4f74',
);
assertEqual(
  'r11.zpid36.sha',
  zpidRecords[36].sourceRecordSha256,
  '46e69a26b0443236e9c032b804331e7ca7e79a0612084fcaaa21c84a4a3cf7e5',
);

const zone120Raw = runtimeZoneById.get(120);
const zone199Raw = runtimeZoneById.get(199);
assertJsonEqual('r11.zone120.bounds', {
  minX: round(zone120Raw.bounds.minX, 3),
  minY: round(zone120Raw.bounds.minY, 3),
  maxX: round(zone120Raw.bounds.maxX, 3),
  maxY: round(zone120Raw.bounds.maxY, 3),
  width: zone120Raw.bounds.width,
  height: zone120Raw.bounds.height,
}, {
  minX: -3577.4,
  minY: 45916.102,
  maxX: -2537.4,
  maxY: 48166.102,
  width: 1040,
  height: 2250,
});
assertJsonEqual('r11.zone199.bounds', zone199Raw.bounds, {
  minX: -10000,
  minY: 30000,
  maxX: 0,
  maxY: 50000,
  width: 10000,
  height: 20000,
});

const r11Directions = {};
for (const spec of r11Specs) {
  const record = zpidRecords[spec.zpid];
  const archived = zoningPointArchive.records.find((row) => row.ZPID === spec.zpid);
  const sourceWorld = WORLDS.get(String(spec.sourceZoneId));
  const targetWorld = WORLDS.get(String(spec.targetZoneId));
  const sourceRow = runtimeZoneById.get(spec.sourceZoneId);
  const targetRow = runtimeZoneById.get(spec.targetZoneId);
  const portal = sourceWorld.portals.find((candidate) => (
    candidate.destinationZoneId === String(spec.targetZoneId)
    && candidate.routeDirectionId === spec.directionId
  ));
  check(`r11.${spec.directionId}.portal`, Boolean(portal), 'portal route present');
  assertEqual(`r11.${spec.directionId}.zpid`, portal.routeZpid, spec.zpid);
  assertEqual(
    `r11.${spec.directionId}.archivedDelta`,
    JSON.stringify(archived.delta ?? {
      dx: archived.dx,
      dy: archived.dy,
      dz: archived.dz,
      dh: archived.dh,
    }),
    JSON.stringify(record.delta),
  );

  const rawBoxWorld = record.rawBoxWorld;
  const rawLocal = roundBox({
    min: {
      x: rawBoxWorld.min.x - sourceRow.bounds.minX,
      y: rawBoxWorld.min.y - sourceRow.bounds.minY,
    },
    max: {
      x: rawBoxWorld.max.x - sourceRow.bounds.minX,
      y: rawBoxWorld.max.y - sourceRow.bounds.minY,
    },
  });
  const centerWorld = boxCenter(rawBoxWorld);
  const rawArrival = {
    x: round(
      centerWorld.x
        + record.delta.dx
        - targetRow.bounds.minX,
      6,
    ),
    y: round(
      centerWorld.y
        + record.delta.dy
        - targetRow.bounds.minY,
      6,
    ),
  };
  const insideSource = rawBoxInsideWorld(rawLocal, sourceWorld);
  const expectedAdjusted = !insideSource;
  const expectedClampedBox = adjustedPortalBox(rawLocal, sourceWorld);
  const expectedClampDelta = portalClampDelta(rawLocal, sourceWorld);
  const arrivalInsideTarget = pointInsideWorld(rawArrival, targetWorld);
  const targetArea = sourceWorld.width * sourceWorld.height;
  const targetArrivalArea =
    targetWorld.width * targetWorld.height;
  const arrivalViolations = [];
  if (rawArrival.x < 0) arrivalViolations.push('x-below-target-min');
  if (rawArrival.x > targetWorld.width) arrivalViolations.push('x-above-target-max');
  if (rawArrival.y < 0) arrivalViolations.push('y-below-target-min');
  if (rawArrival.y > targetWorld.height) arrivalViolations.push('y-above-target-max');

  assertEqual(`r11.${spec.directionId}.portalBox.world`, boxesNearlyEqual(
    {
      min: { x: portal.triggerBoxWorld.min.x, y: portal.triggerBoxWorld.min.y },
      max: { x: portal.triggerBoxWorld.max.x, y: portal.triggerBoxWorld.max.y },
    },
    {
      min: { x: rawBoxWorld.min.x, y: rawBoxWorld.min.y },
      max: { x: rawBoxWorld.max.x, y: rawBoxWorld.max.y },
    },
    PROJECTION_ARCHIVE_TOLERANCE,
  ), true);
  assertEqual(`r11.${spec.directionId}.portalBox.z`, portal.triggerBoxWorld.min.z, record.rawBoxWorld.min.z);
  assertEqual(`r11.${spec.directionId}.portalBox.zMax`, portal.triggerBoxWorld.max.z, record.rawBoxWorld.max.z);
  assertEqual(`r11.${spec.directionId}.rawLocal`, boxesNearlyEqual(
    portal.triggerBoxOriginalLocal,
    rawLocal,
    PROJECTION_ARCHIVE_TOLERANCE,
  ), true);
  assertEqual(`r11.${spec.directionId}.adjusted`, portal.triggerBoxAdjusted, expectedAdjusted);
  assertEqual(`r11.${spec.directionId}.adjustedBox`, boxesNearlyEqual(
    portal.triggerBox,
    expectedClampedBox,
    PROJECTION_ARCHIVE_TOLERANCE,
  ), true);
  assertEqual(`r11.${spec.directionId}.clampDelta`, boxesNearlyEqual(
    portal.triggerBoxClampDelta,
    expectedClampDelta,
    PROJECTION_ARCHIVE_TOLERANCE,
  ), true);
  assertEqual(`r11.${spec.directionId}.delta`, JSON.stringify(portal.delta), JSON.stringify(record.delta));
  assertEqual(`r11.${spec.directionId}.insideSource`, insideSource, spec.directionId === '199->120');
  assertEqual(
    `r11.${spec.directionId}.arrivalInside`,
    arrivalInsideTarget,
    spec.directionId === '120->199',
  );
  assertEqual(`r11.${spec.directionId}.sourceArea`, targetArea, spec.sourceZoneId === 120 ? 2_340_000 : 200_000_000);
  assertEqual(`r11.${spec.directionId}.targetArea`, targetArrivalArea, spec.targetZoneId === 199 ? 200_000_000 : 2_340_000);

  r11Directions[spec.directionId] = {
    directionId: spec.directionId,
    zpid: spec.zpid,
    sourceZoneId: String(spec.sourceZoneId),
    targetZoneId: String(spec.targetZoneId),
    relation: 'zoning-point-trigger',
    sourceBounds: sourceRow.bounds,
    targetBounds: targetRow.bounds,
    rawTriggerBoxWorld: record.rawBoxWorld,
    rawTriggerBoxOriginalLocal: rawLocal,
    rawTriggerBoxInsideSource: insideSource,
    triggerBoxAdjusted: expectedAdjusted,
    triggerBox: expectedClampedBox,
    triggerBoxClampDelta: expectedClampDelta,
    rawProjectedArrivalLocal: rawArrival,
    rawProjectedArrivalInsideTarget: arrivalInsideTarget,
    rawProjectedArrivalViolations: arrivalViolations,
    rawProjectedArrivalMargins: {
      xMin: round(rawArrival.x, 6),
      xMax: round(targetWorld.width - rawArrival.x, 6),
      yMin: round(rawArrival.y, 6),
      yMax: round(targetWorld.height - rawArrival.y, 6),
    },
    delta: record.delta,
    routeSource: portal.routeSource,
    routeTicket: portal.routeTicket,
    projectionMetadata: {
      present: (
        Object.hasOwn(portal, 'triggerBoxOriginalLocal')
        && Object.hasOwn(portal, 'triggerBoxAdjusted')
        && Object.hasOwn(portal, 'triggerBoxClampDelta')
      ),
      originalLocalMatches: boxesNearlyEqual(
        portal.triggerBoxOriginalLocal,
        rawLocal,
        PROJECTION_ARCHIVE_TOLERANCE,
      ),
      adjustedMatches: portal.triggerBoxAdjusted === expectedAdjusted,
      clampDeltaMatches: boxesNearlyEqual(
        portal.triggerBoxClampDelta,
        expectedClampDelta,
        PROJECTION_ARCHIVE_TOLERANCE,
      ),
    },
    runtimeBoundary: {
      currentWebProjectionIsStaticEvidence: true,
      originalServerRuntimeClampProven: false,
      safeArrivalRequiredByCurrentWebRuntime: !arrivalInsideTarget,
      runtimeWorkOwnedByW020: false,
      runtimeOwner: 'unassigned',
      runtimeOwnershipStatus: 'unassigned-open-runtime-policy',
      modifiedByE132: false,
    },
  };
}

assertEqual(
  'r11.120to199.rawArrival',
  JSON.stringify(r11Directions['120->199'].rawProjectedArrivalLocal),
  JSON.stringify({ x: 6968.425049, y: 15837.601563 }),
);
assertEqual(
  'r11.199to120.rawArrival',
  JSON.stringify(r11Directions['199->120'].rawProjectedArrivalLocal),
  JSON.stringify({ x: 470.624878, y: -78.5 }),
);
assertJsonEqual(
  'r11.120to199.clampDelta',
  r11Directions['120->199'].triggerBoxClampDelta,
  { min: { x: 0, y: 261 }, max: { x: 0, y: 0 } },
);
assertJsonEqual(
  'r11.199to120.clampDelta',
  r11Directions['199->120'].triggerBoxClampDelta,
  { min: { x: 0, y: 0 }, max: { x: 0, y: 0 } },
);
assertJsonEqual(
  'r11.199to120.violations',
  r11Directions['199->120'].rawProjectedArrivalViolations,
  ['y-below-target-min'],
);
assertEqual(
  'r11.199to120.belowBy',
  round(Math.abs(r11Directions['199->120'].rawProjectedArrivalLocal.y), 6),
  78.5,
);
assertEqual(
  'r11.120to199.runtimeWorkOwnedByW020',
  r11Directions['120->199'].runtimeBoundary.runtimeWorkOwnedByW020,
  false,
);
assertEqual(
  'r11.199to120.runtimeWorkOwnedByW020',
  r11Directions['199->120'].runtimeBoundary.runtimeWorkOwnedByW020,
  false,
);
assertEqual(
  'r11.120to199.runtimeOwner',
  r11Directions['120->199'].runtimeBoundary.runtimeOwner,
  'unassigned',
);
assertEqual(
  'r11.199to120.runtimeOwner',
  r11Directions['199->120'].runtimeBoundary.runtimeOwner,
  'unassigned',
);
assertEqual(
  'r11.e89.contextPresent',
  e89Evidence.transaction?.functions?.some?.((entry) => (
    String(entry.name ?? '').includes('spawn_goto_zone_safepoint')
  )) ?? JSON.stringify(e89Evidence).includes('spawn_goto_zone_safepoint'),
  true,
);

const r11PriorAudit = w019Audit.residualLedger?.find((entry) => entry.id === 'W019-R11');
check('r11.w019Audit.present', Boolean(r11PriorAudit), 'W019-R11 present');
const r11PriorAuditProjection = {
  '120->199': r11PriorAudit.evidence['120->199'].rawProjectedArrivalLocal,
  '199->120': r11PriorAudit.evidence['199->120'].rawProjectedArrivalLocal,
};
const projectionMatchesPriorAudit = (directionId) => {
  const raw = r11Directions[directionId].rawProjectedArrivalLocal;
  const prior = r11PriorAuditProjection[directionId];
  return (
    Math.abs(raw.x - prior.x) <= PROJECTION_ARCHIVE_TOLERANCE
    && Math.abs(raw.y - prior.y) <= PROJECTION_ARCHIVE_TOLERANCE
  );
};
assertEqual(
  'r11.w019Audit.120arrival',
  projectionMatchesPriorAudit('120->199'),
  true,
);
assertEqual(
  'r11.w019Audit.199arrival',
  projectionMatchesPriorAudit('199->120'),
  true,
);

// ---------------------------------------------------------------------------
// W019-R12: zones.txt Zone 599 selector Y+10 anomaly and 37-neighbor census
// ---------------------------------------------------------------------------

const selectorRecords = parseZonesText(inputBuffers.zonesText);
assertEqual('r12.selector.recordCount', selectorRecords.length, 49);
assertEqual('r12.selector.uniqueIds', new Set(selectorRecords.map((entry) => entry.id)).size, 49);
assertEqual(
  'r12.selector.bit1PassCount',
  selectorRecords.filter((entry) => (entry.runtimeFlags & 2) !== 0).length,
  36,
);
assertEqual(
  'r12.selector.bit2PassCount',
  selectorRecords.filter((entry) => (entry.runtimeFlags & 4) !== 0).length,
  46,
);

const selector599 = selectorRecordByZone(selectorRecords, 599);
check('r12.selector599.present', Boolean(selector599), 'Zone 599 selector row');
assertEqual('r12.selector599.order', selector599.order, 48);
assertEqual('r12.selector599.runtimeFlags', selector599.runtimeFlags, 6);
assertEqual('r12.selector599.selectorEligible', selector599.selectorEligible, true);
const rawDeclaredRect599 = {
  xMin: selector599.xMin,
  yMin: selector599.yMin,
  width: selector599.width,
  height: selector599.height,
  xMaxExclusive: selector599.xMaxExclusive,
  yMaxExclusive: selector599.yMaxExclusive,
};
assertJsonEqual(
  'r12.selector599.rawRect',
  rawDeclaredRect599,
  {
    xMin: 960,
    yMin: 1006,
    width: 20,
    height: 20,
    xMaxExclusive: 980,
    yMaxExclusive: 1026,
  },
);

const zone599Row = runtimeZoneById.get(599);
const correctedRect599 = rectangleFromServerBounds(zone599Row.bounds);
assertJsonEqual('r12.zone599.bounds', zone599Row.bounds, {
  minX: -20000,
  minY: -2000,
  maxX: -10000,
  maxY: 8000,
  width: 10000,
  height: 10000,
});
assertJsonEqual(
  'r12.correctedRect',
  correctedRect599,
  {
    xMin: 960,
    yMin: 996,
    width: 20,
    height: 20,
    xMaxExclusive: 980,
    yMaxExclusive: 1016,
  },
);
assertEqual(
  'r12.yShiftChunks',
  rawDeclaredRect599.yMin - correctedRect599.yMin,
  10,
);

function mapSelectorCells(records, rect) {
  const counts = new Map();
  for (let y = rect.yMin; y < rect.yMin + rect.height; y += 1) {
    for (let x = rect.xMin; x < rect.xMin + rect.width; x += 1) {
      const resolved = resolveSelector(records, x, y);
      counts.set(resolved, (counts.get(resolved) ?? 0) + 1);
    }
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => Number(left) - Number(right)),
  );
}

const declaredRectMappedCounts = mapSelectorCells(selectorRecords, rawDeclaredRect599);
const correctedRectMappedCounts = mapSelectorCells(selectorRecords, correctedRect599);
assertJsonEqual(
  'r12.declaredCounts',
  declaredRectMappedCounts,
  { 500: 100, 501: 100, 599: 200 },
);
assertJsonEqual(
  'r12.correctedCounts',
  correctedRectMappedCounts,
  { 500: 100, 501: 100, 502: 100, 503: 100 },
);
assertEqual('r12.declared599Wins', declaredRectMappedCounts[599] ?? 0, 200);
assertEqual('r12.corrected599Wins', correctedRectMappedCounts[599] ?? 0, 0);

const declaredOverlapWithCorrected = intersectionRect(
  {
    minX: rawDeclaredRect599.xMin,
    minY: rawDeclaredRect599.yMin,
    maxX: rawDeclaredRect599.xMaxExclusive,
    maxY: rawDeclaredRect599.yMaxExclusive,
    width: rawDeclaredRect599.width,
    height: rawDeclaredRect599.height,
  },
  {
    minX: correctedRect599.xMin,
    minY: correctedRect599.yMin,
    maxX: correctedRect599.xMaxExclusive,
    maxY: correctedRect599.yMaxExclusive,
    width: correctedRect599.width,
    height: correctedRect599.height,
  },
);
assertEqual('r12.overlapChunks', rectArea(declaredOverlapWithCorrected), 200);
assertEqual('r12.outsideCorrectedChunks', rawDeclaredRect599.width * rawDeclaredRect599.height - 200, 200);

const selectorProbes = [
  [599, 960, 996],
  [599, 960, 1005],
  [599, 960, 1006],
  [599, 960, 1013],
  [599, 960, 1016],
].map(([zoneId, chunkX, chunkY]) => ({
  zoneId,
  chunkX,
  chunkY,
  inCorrectedBounds: (
    chunkX >= correctedRect599.xMin
    && chunkX < correctedRect599.xMaxExclusive
    && chunkY >= correctedRect599.yMin
    && chunkY < correctedRect599.yMaxExclusive
  ),
  directResolvedZoneId: resolveSelector(selectorRecords, chunkX, chunkY),
  firstNeighborHit: firstNeighborHit(selectorRecords, chunkX, chunkY),
}));
assertJsonEqual(
  'r12.probe.directResults',
  selectorProbes.map((probe) => probe.directResolvedZoneId),
  [502, 502, 500, 500, 599],
);
assertJsonEqual(
  'r12.probe.inBounds',
  selectorProbes.map((probe) => probe.inCorrectedBounds),
  [true, true, true, true, false],
);
assertJsonEqual(
  'r12.probe.y1013.firstHitResolved',
  selectorProbes[3].firstNeighborHit.resolved,
  500,
);

const neighborQueriesByOffset = new Map();
const neighborQueriesByCurrentY = new Map();
const unique599TargetCoords = new Set();
const currentChunksTouching599 = new Set();
const freshStateFirstHitByZone = new Map();
let neighborQueriesResolving599 = 0;
let freshStateFirstHit599Count = 0;
for (let y = correctedRect599.yMin; y < correctedRect599.yMaxExclusive; y += 1) {
  for (let x = correctedRect599.xMin; x < correctedRect599.xMaxExclusive; x += 1) {
    const firstHit = firstNeighborHit(selectorRecords, x, y);
    if (firstHit) {
      freshStateFirstHitByZone.set(
        firstHit.resolved,
        (freshStateFirstHitByZone.get(firstHit.resolved) ?? 0) + 1,
      );
      if (firstHit.resolved === 599) freshStateFirstHit599Count += 1;
    }
    for (let offsetIndex = 0; offsetIndex < NEIGHBOR_OFFSETS.length; offsetIndex += 1) {
      const [dx, dy] = NEIGHBOR_OFFSETS[offsetIndex];
      const targetX = x + dx;
      const targetY = y + dy;
      if (resolveSelector(selectorRecords, targetX, targetY) !== 599) continue;
      neighborQueriesResolving599 += 1;
      neighborQueriesByOffset.set(
        offsetIndex,
        (neighborQueriesByOffset.get(offsetIndex) ?? 0) + 1,
      );
      neighborQueriesByCurrentY.set(
        y,
        (neighborQueriesByCurrentY.get(y) ?? 0) + 1,
      );
      unique599TargetCoords.add(`${targetX},${targetY}`);
      currentChunksTouching599.add(`${x},${y}`);
    }
  }
}

const unique599TargetRowsMap = new Map();
for (const coordinate of unique599TargetCoords) {
  const [x, y] = coordinate.split(',').map(Number);
  const row = unique599TargetRowsMap.get(y) ?? {
    y,
    xMin: x,
    xMax: x,
    count: 0,
  };
  row.xMin = Math.min(row.xMin, x);
  row.xMax = Math.max(row.xMax, x);
  row.count += 1;
  unique599TargetRowsMap.set(y, row);
}
const unique599TargetRows = [...unique599TargetRowsMap.values()]
  .sort((left, right) => left.y - right.y);
const neighborQueryOffsets = [...neighborQueriesByOffset.entries()]
  .sort(([left], [right]) => left - right)
  .map(([offsetIndex, count]) => ({
    offsetIndex,
    dx: NEIGHBOR_OFFSETS[offsetIndex][0],
    dy: NEIGHBOR_OFFSETS[offsetIndex][1],
    count,
  }));
const neighborFreshStateFirstHitByZone = Object.fromEntries(
  [...freshStateFirstHitByZone.entries()]
    .sort(([left], [right]) => Number(left) - Number(right)),
);

assertEqual('r12.neighbor.queryCount', NEIGHBOR_OFFSETS.length, 37);
assertEqual('r12.neighbor.queriesResolving599', neighborQueriesResolving599, 490);
assertEqual('r12.neighbor.currentChunks', currentChunksTouching599.size, 60);
assertEqual('r12.neighbor.uniqueTargetCoords', unique599TargetCoords.size, 60);
assertEqual('r12.neighbor.currentY1013', neighborQueriesByCurrentY.get(1013), 58);
assertEqual('r12.neighbor.currentY1014', neighborQueriesByCurrentY.get(1014), 152);
assertEqual('r12.neighbor.currentY1015', neighborQueriesByCurrentY.get(1015), 280);
assertJsonEqual(
  'r12.neighbor.targetRows',
  unique599TargetRows,
  [
    { y: 1016, xMin: 960, xMax: 979, count: 20 },
    { y: 1017, xMin: 960, xMax: 979, count: 20 },
    { y: 1018, xMin: 960, xMax: 979, count: 20 },
  ],
);
assertJsonEqual(
  'r12.neighbor.freshStateFirstHit',
  neighborFreshStateFirstHitByZone,
  { 500: 100, 501: 100, 502: 100, 503: 100 },
);
assertEqual('r12.neighbor.fresh599Count', freshStateFirstHit599Count, 0);

const queryOffsetCountTotal = neighborQueryOffsets.reduce(
  (sum, entry) => sum + entry.count,
  0,
);
assertEqual('r12.neighbor.offsetCountTotal', queryOffsetCountTotal, 490);

const authorityAnomalies = getZoneAnomalyAuthority();
assertEqual(
  'r12.authority.yShift',
  authorityAnomalies.zone599YShift.yShiftChunks,
  rawDeclaredRect599.yMin - correctedRect599.yMin,
);
assertJsonEqual(
  'r12.authority.declaredCounts',
  authorityAnomalies.zone599YShift.declaredRectMappedCounts,
  declaredRectMappedCounts,
);
assertJsonEqual(
  'r12.authority.correctedCounts',
  authorityAnomalies.zone599YShift.correctedRectMappedCounts,
  correctedRectMappedCounts,
);
assertEqual(
  'r12.authority.alertCode',
  authorityAnomalies.zone599YShift.alert.code,
  'ZONE_599_SELECTOR_Y_SHIFT_10',
);

const r12Evidence = {
  selectorSource: {
    logicalPath: inputArtifacts.zonesText.logicalPath,
    bytes: inputArtifacts.zonesText.bytes,
    sha256: inputArtifacts.zonesText.sha256,
    recordCount: selectorRecords.length,
    record599: selector599,
    semantics: {
      function: 'FUN_005870c0@0x005870c0',
      order: 'file-order',
      eligibility: '(runtimeFlags & 2) !== 0',
      rectangle: 'half-open [xMin,xMaxExclusive) x [yMin,yMaxExclusive)',
      selection: 'first match, otherwise 0',
      parentBoundsGate: false,
      declaredSelectorRectangleAuthoritative: false,
    },
  },
  zoneData599: {
    bounds: zone599Row.bounds,
    correctedRect: correctedRect599,
    mappingFormula: 'chunk = serverLocal / 500 + 1000',
    rawFileMutated: false,
  },
  anomaly: {
    rawDeclaredRect: rawDeclaredRect599,
    correctedRect: correctedRect599,
    yShiftChunks: 10,
    correctionDeltaYChunks: -10,
    overlapChunks: rectArea(declaredOverlapWithCorrected),
    outsideCorrectedBoundsChunks: 200,
    declaredRectMappedCounts,
    correctedRectMappedCounts,
    targetWinsInDeclaredRect: 200,
    targetWinsInsideCorrectedBounds: 0,
    alert: authorityAnomalies.zone599YShift.alert,
  },
  probes: selectorProbes,
  neighborScan: {
    scanSpace: 'all 400 chunks inside corrected Zone 599 bounds',
    offsets: NEIGHBOR_OFFSETS,
    offsetCount: NEIGHBOR_OFFSETS.length,
    queriesResolving599: neighborQueriesResolving599,
    currentChunksTouching599: currentChunksTouching599.size,
    uniqueCandidateTargetCoords: unique599TargetCoords.size,
    uniqueCandidateTargetRows: unique599TargetRows,
    queriesByCurrentY: Object.fromEntries(
      [...neighborQueriesByCurrentY.entries()].sort(([left], [right]) => left - right),
    ),
    queryOffsetBreakdown: neighborQueryOffsets,
    freshStateFirstHitByZone: neighborFreshStateFirstHitByZone,
    freshStateFirstHit599Count: freshStateFirstHit599Count,
    slotInterpretation:
      'The 60 coordinates are candidate 599 selector slots exposed by the 37-neighbor search; actual retention depends on the 64-slot occupancy and pending-queue state and is not claimed here.',
  },
};

// ---------------------------------------------------------------------------
// W019-R13: Resource/Zone/500.grs full double-XOR alias validation
// ---------------------------------------------------------------------------

const zone500Grs = grsPackages.zone500Grs;
const zone500Index = zone500Grs.index;
assertEqual('r13.grs.version', zone500Index.version, 0);
assertEqual('r13.grs.root', zone500Index.root, '/zone/500');
assertEqual('r13.grs.dataLength', zone500Index.dataLength, 8_275_800);
assertEqual(
  'r13.grs.rootHash',
  zone500Index.rootHash.toString('hex'),
  '9ff14fa2bcf2233563534657767e02be',
);
assertEqual('r13.grs.entryCount', zone500Index.entries.length, 700);

const zone500KindCollections = new Map();
for (const entry of zone500Index.entries) {
  const parsed = parseClientTerrainChunkName(entry.name);
  check(`r13.grs.entry.${entry.name}.parse`, Boolean(parsed), entry.name);
  const decoded = decodeGrsResource(
    zone500Grs.buffer,
    zone500Index,
    entry,
    grsKeyStream,
  );
  assertEqual(
    `r13.grs.entry.${entry.name}.decodedBytes`,
    decoded.length,
    entry.size,
  );
  const item = {
    name: entry.name,
    storedSize: entry.storedSize,
    size: entry.size,
    chunkX: parsed.x,
    chunkY: parsed.y,
    decoded,
  };
  const collection = zone500KindCollections.get(parsed.kind) ?? {
    entries: [],
    byCoordinate: new Map(),
  };
  collection.entries.push(item);
  collection.byCoordinate.set(`${parsed.x},${parsed.y}`, item);
  zone500KindCollections.set(parsed.kind, collection);
}

const zone500KindCounts = Object.fromEntries(
  [...zone500KindCollections.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([kind, collection]) => [kind, collection.entries.length]),
);
assertJsonEqual(
  'r13.grs.kindCounts',
  zone500KindCounts,
  { g: 100, h: 200, lay: 100, t: 200, w: 100 },
);

const zone500LayerAggregates = {};
for (const [kind, collection] of zone500KindCollections.entries()) {
  const sorted = [...collection.entries].sort((left, right) => (
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0
  ));
  const aggregateHash = createHash('sha256');
  const sizes = new Set();
  const xValues = [];
  const yValues = [];
  for (const item of sorted) {
    aggregateHash.update(item.name);
    aggregateHash.update(Buffer.from([0]));
    aggregateHash.update(item.decoded);
    sizes.add(item.decoded.length);
    xValues.push(item.chunkX);
    yValues.push(item.chunkY);
  }
  zone500LayerAggregates[kind] = {
    entryCount: sorted.length,
    decodedByteSizes: [...sizes].sort(numericSort),
    aggregateSha256: aggregateHash.digest('hex'),
    coordinateRange: {
      xMin: Math.min(...xValues),
      xMax: Math.max(...xValues),
      yMin: Math.min(...yValues),
      yMax: Math.max(...yValues),
    },
  };
}
assertEqual(
  'r13.grs.g.aggregate',
  zone500LayerAggregates.g.aggregateSha256,
  'f8ba0c270ea080591c059b6522cf89bedb3d5e6a69adf55b886052e706ce4d9f',
);
assertEqual(
  'r13.grs.h.aggregate',
  zone500LayerAggregates.h.aggregateSha256,
  '32a80f237e0a7dbd89e15c1c4590a6bb4164bd8d9ded9515d48d26b6bad20b0a',
);
assertEqual(
  'r13.grs.lay.aggregate',
  zone500LayerAggregates.lay.aggregateSha256,
  'a3f0b2a7908f1af139d8d0c1944c854d80f4be3b2f7a4537cb93fec52cc88512',
);
assertEqual(
  'r13.grs.t.aggregate',
  zone500LayerAggregates.t.aggregateSha256,
  'c2698dc42995c12781a590de116eca27422d297aa8f814cb105589cb87019dff',
);
assertEqual(
  'r13.grs.w.aggregate',
  zone500LayerAggregates.w.aggregateSha256,
  'e1127803d582873f39ddb479b99ade0ddbcbc84acc697c2b524ba2f6105e99c7',
);

const expected500Rect = {
  xMin: 960,
  xMaxExclusive: 970,
  yMin: 1006,
  yMaxExclusive: 1016,
};
const zone500AliasLayers = {};
for (const kind of ['h', 't']) {
  const collection = zone500KindCollections.get(kind);
  const inBounds = collection.entries.filter((entry) => (
    entry.chunkX >= expected500Rect.xMin
    && entry.chunkX < expected500Rect.xMaxExclusive
    && entry.chunkY >= expected500Rect.yMin
    && entry.chunkY < expected500Rect.yMaxExclusive
  ));
  const outside = collection.entries.filter((entry) => !inBounds.includes(entry));
  const outsideSet = new Set(outside);
  const aliasYShiftChunks = Math.min(...outside.map((entry) => entry.chunkY))
    - expected500Rect.yMin;
  let comparedPairs = 0;
  let identicalPairs = 0;
  let differingBytes = 0;
  for (const inBoundsEntry of inBounds) {
    const alias = collection.byCoordinate.get(
      `${inBoundsEntry.chunkX},${inBoundsEntry.chunkY + aliasYShiftChunks}`,
    );
    if (!alias || !outsideSet.has(alias)) continue;
    comparedPairs += 1;
    if (alias.decoded.equals(inBoundsEntry.decoded)) {
      identicalPairs += 1;
    } else {
      const length = Math.max(alias.decoded.length, inBoundsEntry.decoded.length);
      for (let index = 0; index < length; index += 1) {
        if (alias.decoded[index] !== inBoundsEntry.decoded[index]) differingBytes += 1;
      }
    }
  }
  zone500AliasLayers[kind] = {
    totalEntries: collection.entries.length,
    inBoundsEntries: inBounds.length,
    outsideDeclaredBoundsEntries: outside.length,
    inBoundsRange: {
      xMin: Math.min(...inBounds.map((entry) => entry.chunkX)),
      xMax: Math.max(...inBounds.map((entry) => entry.chunkX)),
      yMin: Math.min(...inBounds.map((entry) => entry.chunkY)),
      yMax: Math.max(...inBounds.map((entry) => entry.chunkY)),
    },
    aliasRange: {
      xMin: Math.min(...outside.map((entry) => entry.chunkX)),
      xMax: Math.max(...outside.map((entry) => entry.chunkX)),
      yMin: Math.min(...outside.map((entry) => entry.chunkY)),
      yMax: Math.max(...outside.map((entry) => entry.chunkY)),
    },
    aliasYShiftChunks,
    comparedPairs,
    identicalPairs,
    differingBytes,
    allAliasesIdentical:
      inBounds.length === 100
      && outside.length === 100
      && comparedPairs === 100
      && identicalPairs === 100
      && differingBytes === 0,
  };
}
assertJsonEqual('r13.alias.h', zone500AliasLayers.h, {
  totalEntries: 200,
  inBoundsEntries: 100,
  outsideDeclaredBoundsEntries: 100,
  inBoundsRange: { xMin: 960, xMax: 969, yMin: 1006, yMax: 1015 },
  aliasRange: { xMin: 960, xMax: 969, yMin: 106, yMax: 115 },
  aliasYShiftChunks: -900,
  comparedPairs: 100,
  identicalPairs: 100,
  differingBytes: 0,
  allAliasesIdentical: true,
});
assertJsonEqual('r13.alias.t', zone500AliasLayers.t, zone500AliasLayers.h);

for (const kind of ['g', 'lay', 'w']) {
  const collection = zone500KindCollections.get(kind);
  assertEqual(
    `r13.${kind}.allInBounds`,
    collection.entries.every((entry) => (
      entry.chunkX >= expected500Rect.xMin
      && entry.chunkX < expected500Rect.xMaxExclusive
      && entry.chunkY >= expected500Rect.yMin
      && entry.chunkY < expected500Rect.yMaxExclusive
    )),
    true,
  );
}

assertEqual(
  'r13.authority.bytes',
  authorityAnomalies.zone500DuplicateAliases.sourceBytes,
  inputArtifacts.zone500Grs.bytes,
);
assertEqual(
  'r13.authority.sha',
  authorityAnomalies.zone500DuplicateAliases.sourceSha256,
  inputArtifacts.zone500Grs.sha256,
);
assertJsonEqual(
  'r13.authority.h',
  authorityAnomalies.zone500DuplicateAliases.layers.h,
  zone500AliasLayers.h,
);
assertJsonEqual(
  'r13.authority.t',
  authorityAnomalies.zone500DuplicateAliases.layers.t,
  zone500AliasLayers.t,
);

const r13Evidence = {
  package: inputArtifacts.zone500Grs,
  reader: {
    fileReader: 'readGrsFile',
    keyStream: 'createKeyStream',
    resourceDecoder: 'decodeGrsResource',
    decodeSemantics: 'double-XOR: decodeGrsResource applies the key stream to stored bytes',
  },
  archive: {
    version: zone500Index.version,
    root: zone500Index.root,
    dataLength: zone500Index.dataLength,
    rootHashHex: zone500Index.rootHash.toString('hex'),
    entryCount: zone500Index.entries.length,
  },
  kindCounts: zone500KindCounts,
  kindAggregates: zone500LayerAggregates,
  expectedInBoundsRect: expected500Rect,
  aliasLayers: zone500AliasLayers,
  policy: {
    rawAliasesPreserved: true,
    mutationAllowed: false,
    dedupeCandidate: true,
    dedupeStrategy: 'identical-byte-alias-pair',
    suppressionAppliedInRenderer: false,
    loaderRuntimeProof: 'unclosed',
    pendingRuntimeProof: 'loader-overwrite-vs-deduplicate-vs-double-slot',
    authoritativeForLoaderBehavior: false,
  },
};

const r12R13Document = {
  schema: 'gayax.e132.zone599-500grs-integrity.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  residualIds: ['W019-R12', 'W019-R13'],
  status: 'static-evidence-closed-runtime-loader-open',
  staticOnly: true,
  runtimeClaim: false,
  sourceAnchors: {
    selectorResolver: sourceAnchors.selectorResolver,
    zone599Anomaly: sourceAnchors.zone599Anomaly,
    grsKeyStream: sourceAnchors.grsKeyStream,
    grsDecodeResource: sourceAnchors.grsDecodeResource,
    grsReadFile: sourceAnchors.grsReadFile,
    e80NeighborOffsets: sourceAnchors.e80NeighborOffsets,
    e80SelectorParser: sourceAnchors.e80SelectorParser,
    e80FirstNeighborHit: sourceAnchors.e80FirstNeighborHit,
    e80NeighborCensus: sourceAnchors.e80NeighborCensus,
  },
  zone599: r12Evidence,
  zone500: r13Evidence,
  findings: [
    {
      id: 'E132-R12-F01',
      grade: 'A-static',
      statement:
        'zones.txt#599 declares [960,980)x[1006,1026), while ZoneData bounds map to [960,980)x[996,1016); the declaration is Y+10 chunks relative to corrected bounds.',
    },
    {
      id: 'E132-R12-F02',
      grade: 'A-static',
      statement:
        'No corrected-bounds cell resolves directly to 599; file-order selection assigns 500/501/502/503 across 400 cells. The 37-neighbor scan produces 490 queries over 60 candidate coordinates, but a fresh state never chooses 599 first.',
    },
    {
      id: 'E132-R13-F01',
      grade: 'A-static',
      statement:
        '500.grs contains 700 double-XOR-decoded entries: 100 g, 200 h, 100 lay, 200 t and 100 w; all h/t in-bounds blocks have one byte-identical outside-bounds alias shifted by -900 chunks.',
    },
    {
      id: 'E132-R13-F02',
      grade: 'B-static-boundary',
      statement:
        'Alias preservation is proven, but overwrite, dedupe, and double-slot behavior in the original loader remains unproven and must not be silently normalized.',
    },
  ],
};

// ---------------------------------------------------------------------------
// Server terrain inventories used by W019-R15 and W019-R17
// ---------------------------------------------------------------------------

function inventoryTerrainDirectory(directory, logicalPath) {
  const directoryStat = fs.statSync(directory);
  if (!directoryStat.isDirectory()) {
    throw new Error(`terrain directory is not a directory: ${logicalPath}`);
  }
  const allNames = fs.readdirSync(directory, { withFileTypes: true });
  const terrainNames = allNames
    .filter((entry) => entry.isFile() && /^(?:height|tinfo)\d{3}\.raw$/.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  const kindNames = {
    height: terrainNames.filter((name) => name.startsWith('height')),
    tinfo: terrainNames.filter((name) => name.startsWith('tinfo')),
  };
  const kinds = {};
  for (const [kind, names] of Object.entries(kindNames)) {
    const hash = createHash('sha256');
    let totalBytes = 0;
    const files = [];
    for (const fileName of names) {
      const absolutePath = path.join(directory, fileName);
      const buffer = fs.readFileSync(absolutePath);
      const match = /^(height|tinfo)(\d{3})\.raw$/.exec(fileName);
      const zoneId = Number(match[2]);
      totalBytes += buffer.length;
      hash.update(fileName);
      hash.update(Buffer.from([0]));
      hash.update(buffer);
      files.push({
        fileName,
        zoneId,
        bytes: buffer.length,
        sha256: sha256(buffer),
      });
    }
    kinds[kind] = {
      count: files.length,
      totalBytes,
      aggregateSha256: hash.digest('hex'),
      ids: files.map((entry) => entry.zoneId),
      files,
    };
  }
  return {
    logicalPath,
    directoryExists: true,
    terrainFileCount: terrainNames.length,
    totalBytes: kinds.height.totalBytes + kinds.tinfo.totalBytes,
    nonTerrainFileCount: allNames.length - terrainNames.length,
    kinds,
  };
}

function fileMapByKindAndZone(inventory) {
  return {
    height: new Map(inventory.kinds.height.files.map((entry) => [entry.zoneId, entry])),
    tinfo: new Map(inventory.kinds.tinfo.files.map((entry) => [entry.zoneId, entry])),
  };
}

function missingFromInventory(inventory, expectedIds, kind) {
  const present = new Set(inventory.kinds[kind].ids);
  return expectedIds.filter((zoneId) => !present.has(zoneId));
}

function parseExt3DirectoryEntries(buffer) {
  const entries = [];
  let position = 0;
  while (position + 8 <= buffer.length) {
    const inode = buffer.readUInt32LE(position);
    const recordLength = buffer.readUInt16LE(position + 4);
    const nameLength = buffer[position + 6];
    const fileType = buffer[position + 7];
    if (
      recordLength < 8
      || position + recordLength > buffer.length
      || nameLength > recordLength - 8
    ) {
      throw new Error(`invalid ext3 directory record at offset ${position}`);
    }
    if (inode !== 0) {
      const name = buffer.toString(
        'utf8',
        position + 8,
        position + 8 + nameLength,
      );
      if (name !== '.' && name !== '..') {
        entries.push({ name, inode, fileType });
      }
    }
    position += recordLength;
  }
  if (position !== buffer.length) {
    throw new Error(
      `ext3 directory length mismatch: parsed ${position}/${buffer.length}`,
    );
  }
  entries.sort((left, right) => {
    if (left.name < right.name) return -1;
    if (left.name > right.name) return 1;
    return 0;
  });
  return entries;
}

const rawTerrainDirectoryExtraction = extractVmdkFiles(
  vmdkServerDirectory,
  [
    {
      key: 'zonedDirectory',
      path: rawTerrainVmdkRoot,
    },
  ],
);
const rawTerrainDirectoryFile =
  rawTerrainDirectoryExtraction.files.zonedDirectory;
const rawTerrainDirectoryEntries = parseExt3DirectoryEntries(
  rawTerrainDirectoryFile.buffer,
);
const rawTerrainFileSpecs = rawTerrainDirectoryEntries
  .filter((entry) => (
    entry.fileType === 1
    && /^(?:height|tinfo)\d{3}\.raw$/.test(entry.name)
  ))
  .map((entry) => {
    const match = /^(height|tinfo)(\d{3})\.raw$/.exec(entry.name);
    return {
      key: `${match[1]}${match[2]}`,
      kind: match[1],
      zoneId: Number(match[2]),
      fileName: entry.name,
      path: `${rawTerrainVmdkRoot}/${entry.name}`,
    };
  });
const rawTerrainExtraction = extractVmdkFiles(
  vmdkServerDirectory,
  rawTerrainFileSpecs,
);
assertJsonEqual(
  'terrain.raw.vmdk.sourceConsistency',
  rawTerrainDirectoryExtraction.source,
  rawTerrainExtraction.source,
  'directory and file extractions report identical VMDK source geometry',
);

const rawTerrainVmdkExtents = rawTerrainExtraction.source.extents;
const rawTerrainVmdkGrainSectors = [
  ...new Set(rawTerrainVmdkExtents.map((extent) => extent.grainSectors)),
].sort(numericSort);
const rawTerrainVmdkGtesPerGrainTable = [
  ...new Set(rawTerrainVmdkExtents.map((extent) => extent.gtesPerGrainTable)),
].sort(numericSort);
const rawTerrainVmdkDescriptorSectors = [
  ...new Set(rawTerrainVmdkExtents.map((extent) => extent.descriptorSectors)),
].sort(numericSort);
const rawTerrainVmdkCapacitySectors = [
  ...new Set(rawTerrainVmdkExtents.map((extent) => extent.capacitySectors)),
].sort(numericSort);
const rawTerrainVmdkHeaderHashes = [
  ...new Set(rawTerrainVmdkExtents.map((extent) => extent.headerSha256)),
].sort();
const rawTerrainVmdkPhysicalBytes = rawTerrainVmdkExtents.reduce(
  (total, extent) => total + extent.physicalBytes,
  0,
);
const rawTerrainVmdkLogicalBytes = rawTerrainVmdkExtents.reduce(
  (total, extent) => total + extent.logicalBytes,
  0,
);
const rawTerrainBuffers = {
  height: new Map(),
  tinfo: new Map(),
};
const rawTerrainKinds = {};
let rawTerrainTotalBytes = 0;
for (const kind of ['height', 'tinfo']) {
  const specs = rawTerrainFileSpecs.filter((spec) => spec.kind === kind);
  const aggregateHash = createHash('sha256');
  let totalBytes = 0;
  const files = [];
  for (const spec of specs) {
    const extracted = rawTerrainExtraction.files[spec.key];
    const buffer = extracted.buffer;
    const identity = {
      fileName: spec.fileName,
      zoneId: spec.zoneId,
      vmdkPath: spec.path,
      inode: extracted.inode,
      inodeSize: extracted.inodeSize,
      bytes: buffer.length,
      blockPointers: [...extracted.blockPointers],
      sha256: sha256(buffer),
    };
    totalBytes += buffer.length;
    aggregateHash.update(spec.fileName);
    aggregateHash.update(Buffer.from([0]));
    aggregateHash.update(buffer);
    files.push(identity);
    rawTerrainBuffers[kind].set(spec.zoneId, buffer);
  }
  rawTerrainKinds[kind] = {
    count: files.length,
    totalBytes,
    aggregateSha256: aggregateHash.digest('hex'),
    aggregateRule: 'sorted fileName + NUL byte + file bytes, SHA-256',
    ids: files.map((entry) => entry.zoneId),
    files,
  };
  rawTerrainTotalBytes += totalBytes;
}

const rawTerrainInventory = {
  logicalPath: `${vmdkDescriptorName}:${rawTerrainVmdkRoot}`,
  sourceKind: 'raw-sparse-vmdk-ext3-memory-extraction',
  sourceAvailable: true,
  directory: {
    path: rawTerrainVmdkRoot,
    inode: rawTerrainDirectoryFile.inode,
    inodeSize: rawTerrainDirectoryFile.inodeSize,
    bytes: rawTerrainDirectoryFile.buffer.length,
    entryCount: rawTerrainDirectoryEntries.length,
    terrainEntryCount: rawTerrainFileSpecs.length,
    nonTerrainEntryCount:
      rawTerrainDirectoryEntries.length - rawTerrainFileSpecs.length,
    allTerrainEntriesRegularFiles: rawTerrainDirectoryEntries
      .filter((entry) => /^(?:height|tinfo)\d{3}\.raw$/.test(entry.name))
      .every((entry) => entry.fileType === 1),
  },
  source: {
    vmdkDirectory: vmdkRepoRelativeDirectory,
    descriptor: rawTerrainExtraction.source.descriptor,
    descriptorFile: rawTerrainExtraction.source.descriptorFile,
    partitions: rawTerrainExtraction.source.partitions,
    partition: rawTerrainExtraction.source.partition,
    filesystem: rawTerrainExtraction.source.filesystem,
    extentCount: rawTerrainVmdkExtents.length,
    extentSummary: {
      descriptorSectors: rawTerrainVmdkDescriptorSectors,
      capacitySectors: rawTerrainVmdkCapacitySectors,
      grainSectors: rawTerrainVmdkGrainSectors,
      gtesPerGrainTable: rawTerrainVmdkGtesPerGrainTable,
      headerSha256: rawTerrainVmdkHeaderHashes,
      headerSha256Uniform: rawTerrainVmdkHeaderHashes.length === 1,
      physicalBytes: rawTerrainVmdkPhysicalBytes,
      logicalBytes: rawTerrainVmdkLogicalBytes,
    },
    extents: rawTerrainVmdkExtents,
  },
  terrainFileCount: rawTerrainFileSpecs.length,
  totalBytes: rawTerrainTotalBytes,
  nonTerrainFileCount:
    rawTerrainDirectoryEntries.length - rawTerrainFileSpecs.length,
  kinds: rawTerrainKinds,
};
const frozenTerrainInventory = inventoryTerrainDirectory(
  frozenServerDirectory,
  'gayax-web/imports/gayax-server/zoned',
);
const rawTerrainFiles = fileMapByKindAndZone(rawTerrainInventory);
const frozenTerrainFiles = fileMapByKindAndZone(frozenTerrainInventory);
const zoneDataExpectedIds = runtimeZoneRows.map((row) => row.ZoneID).sort(numericSort);
const frozenTerrainExpectedIds = GAYAX_TERRAIN.zones
  .map((terrain) => Number(terrain.id))
  .sort(numericSort);

assertEqual('terrain.raw.vmdk.descriptor.bytes', rawTerrainInventory.source.descriptorFile.bytes, 1_887);
assertEqual(
  'terrain.raw.vmdk.descriptor.sha',
  rawTerrainInventory.source.descriptorFile.sha256,
  '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
);
assertEqual('terrain.raw.vmdk.partition.index', rawTerrainInventory.source.partition.index, 2);
assertEqual('terrain.raw.vmdk.partition.start', rawTerrainInventory.source.partition.startLba, 96_390);
assertEqual('terrain.raw.vmdk.partition.sectors', rawTerrainInventory.source.partition.sectors, 163_846_935);
assertJsonEqual('terrain.raw.vmdk.partitions', rawTerrainInventory.source.partitions, [
  { index: 1, type: 131, startLba: 63, sectors: 96_327 },
  { index: 2, type: 131, startLba: 96_390, sectors: 163_846_935 },
  { index: 3, type: 131, startLba: 163_943_325, sectors: 163_846_935 },
  { index: 4, type: 15, startLba: 327_790_260, sectors: 511_059_780 },
]);
assertJsonEqual('terrain.raw.vmdk.filesystem', rawTerrainInventory.source.filesystem, {
  type: 'ext2/ext3',
  blockSize: 4_096,
  inodeSize: 128,
  inodesCount: 10_256_384,
  blocksCount: 20_480_866,
});
assertEqual('terrain.raw.vmdk.directory.inode', rawTerrainInventory.directory.inode, 196_609);
assertEqual('terrain.raw.vmdk.directory.bytes', rawTerrainInventory.directory.bytes, 106_496);
assertEqual('terrain.raw.vmdk.directory.entries', rawTerrainInventory.directory.entryCount, 547);
assertEqual('terrain.raw.vmdk.directory.terrainEntries', rawTerrainInventory.directory.terrainEntryCount, 104);
assertEqual('terrain.raw.vmdk.directory.nonTerrainEntries', rawTerrainInventory.directory.nonTerrainEntryCount, 443);
assertEqual(
  'terrain.raw.vmdk.directory.regularTerrainEntriesOnly',
  rawTerrainInventory.directory.allTerrainEntriesRegularFiles,
  true,
);
assertEqual('terrain.raw.vmdk.extents', rawTerrainInventory.source.extentCount, 32);
assertJsonEqual(
  'terrain.raw.vmdk.descriptorSectors',
  rawTerrainInventory.source.extentSummary.descriptorSectors,
  [26_214_400],
);
assertJsonEqual(
  'terrain.raw.vmdk.capacitySectors',
  rawTerrainInventory.source.extentSummary.capacitySectors,
  [26_214_400],
);
assertJsonEqual('terrain.raw.vmdk.grainSectors', rawTerrainInventory.source.extentSummary.grainSectors, [128]);
assertJsonEqual(
  'terrain.raw.vmdk.gtesPerGrainTable',
  rawTerrainInventory.source.extentSummary.gtesPerGrainTable,
  [512],
);
assertJsonEqual(
  'terrain.raw.vmdk.headerSha256',
  rawTerrainInventory.source.extentSummary.headerSha256,
  ['34a0526b0dda81139f4a67342b7a1dde6f619cdab5319247b06936bec129efb4'],
);
assertEqual('terrain.raw.vmdk.headerUniform', rawTerrainInventory.source.extentSummary.headerSha256Uniform, true);
assertEqual('terrain.raw.vmdk.physicalBytes', rawTerrainInventory.source.extentSummary.physicalBytes, 10_733_617_152);
assertEqual('terrain.raw.vmdk.logicalBytes', rawTerrainInventory.source.extentSummary.logicalBytes, 429_496_729_600);
assertEqual('terrain.raw.totalFiles', rawTerrainInventory.terrainFileCount, 104);
assertEqual('terrain.raw.totalBytes', rawTerrainInventory.totalBytes, 136_978_794);
assertEqual('terrain.raw.height.count', rawTerrainInventory.kinds.height.count, 53);
assertEqual('terrain.raw.height.bytes', rawTerrainInventory.kinds.height.totalBytes, 91_922_794);
assertEqual(
  'terrain.raw.height.aggregate',
  rawTerrainInventory.kinds.height.aggregateSha256,
  'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f',
);
assertEqual('terrain.raw.tinfo.count', rawTerrainInventory.kinds.tinfo.count, 51);
assertEqual('terrain.raw.tinfo.bytes', rawTerrainInventory.kinds.tinfo.totalBytes, 45_056_000);
assertEqual(
  'terrain.raw.tinfo.aggregate',
  rawTerrainInventory.kinds.tinfo.aggregateSha256,
  '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
);
assertJsonEqual(
  'terrain.raw.height.ids',
  rawTerrainInventory.kinds.height.ids,
  zoneDataExpectedIds.filter((zoneId) => ![120, 520].includes(zoneId)),
);
assertJsonEqual(
  'terrain.raw.tinfo.ids',
  rawTerrainInventory.kinds.tinfo.ids,
  zoneDataExpectedIds.filter((zoneId) => ![120, 220, 320, 520].includes(zoneId)),
);
assertJsonEqual(
  'terrain.raw.height.missing',
  missingFromInventory(rawTerrainInventory, zoneDataExpectedIds, 'height'),
  [120, 520],
);
assertJsonEqual(
  'terrain.raw.tinfo.missing',
  missingFromInventory(rawTerrainInventory, zoneDataExpectedIds, 'tinfo'),
  [120, 220, 320, 520],
);
assertEqual(
  'terrain.raw.vmdk.inodeSizesMatch',
  ['height', 'tinfo'].every((kind) => (
    rawTerrainInventory.kinds[kind].files.every((entry) => (
      entry.inodeSize === entry.bytes
      && entry.blockPointers.length === 15
    ))
  )),
  true,
);
assertEqual(
  'terrain.raw.vmdk.uniqueInodes',
  new Set(
    ['height', 'tinfo'].flatMap((kind) => (
      rawTerrainInventory.kinds[kind].files.map((entry) => entry.inode)
    )),
  ).size,
  104,
);
const rawHeight220 = rawTerrainFiles.height.get(220);
assertEqual('terrain.raw.vmdk.height220.inode', rawHeight220.inode, 196_758);
assertEqual('terrain.raw.vmdk.height220.bytes', rawHeight220.bytes, 821_762);
assertEqual('terrain.raw.vmdk.height420.inode', rawTerrainFiles.height.get(420).inode, 197_339);
assertEqual('terrain.raw.vmdk.height420.bytes', rawTerrainFiles.height.get(420).bytes, 821_762);

assertEqual('terrain.frozen.height.count', frozenTerrainInventory.kinds.height.count, 13);
assertEqual('terrain.frozen.height.bytes', frozenTerrainInventory.kinds.height.totalBytes, 48_885_530);
assertEqual(
  'terrain.frozen.height.aggregate',
  frozenTerrainInventory.kinds.height.aggregateSha256,
  '882e48da258d8db2b5f13253514b2f85bc3ec1600feb6e4e8540545ebef115a7',
);
assertEqual('terrain.frozen.tinfo.count', frozenTerrainInventory.kinds.tinfo.count, 13);
assertEqual('terrain.frozen.tinfo.bytes', frozenTerrainInventory.kinds.tinfo.totalBytes, 24_412_160);
assertEqual(
  'terrain.frozen.tinfo.aggregate',
  frozenTerrainInventory.kinds.tinfo.aggregateSha256,
  'e906d51d1ea1a9eee69c1b61d8316180049f0ca2951ba2bcae9b8b8627aae486',
);
assertJsonEqual(
  'terrain.frozen.height.ids',
  frozenTerrainInventory.kinds.height.ids,
  frozenTerrainExpectedIds,
);
assertJsonEqual(
  'terrain.frozen.tinfo.ids',
  frozenTerrainInventory.kinds.tinfo.ids,
  frozenTerrainExpectedIds,
);
assertJsonEqual(
  'terrain.frozen.activeMissing',
  activeZoneIds.filter((zoneId) => !frozenTerrainInventory.kinds.height.ids.includes(zoneId)),
  [120, 220, 320, 520],
);
assertJsonEqual(
  'terrain.frozen.tinfo.activeMissing',
  activeZoneIds.filter((zoneId) => !frozenTerrainInventory.kinds.tinfo.ids.includes(zoneId)),
  [120, 220, 320, 520],
);

for (const terrain of GAYAX_TERRAIN.zones) {
  const id = Number(terrain.id);
  const heightEntry = frozenTerrainFiles.height.get(id);
  const tinfoEntry = frozenTerrainFiles.tinfo.get(id);
  check(`terrain.frozen.${id}.height`, Boolean(heightEntry), 'height present');
  check(`terrain.frozen.${id}.tinfo`, Boolean(tinfoEntry), 'tinfo present');
  assertEqual(
    `terrain.frozen.${id}.height.size`,
    heightEntry.bytes,
    (terrain.width + 1) * (terrain.height + 1) * 2,
  );
  assertEqual(
    `terrain.frozen.${id}.tinfo.size`,
    tinfoEntry.bytes,
    terrain.width * terrain.height,
  );
  assertEqual(
    `terrain.frozen.${id}.height.path`,
    terrain.heightFile,
    `imports/gayax-server/zoned/height${String(id).padStart(3, '0')}.raw`,
  );
  assertEqual(
    `terrain.frozen.${id}.tinfo.path`,
    terrain.tinfoFile,
    `imports/gayax-server/zoned/tinfo${String(id).padStart(3, '0')}.raw`,
  );
}

const rawFrozenSnapshotMismatches = [];
let rawFrozenComparedFileCount = 0;
let rawFrozenMatchedFileCount = 0;
const frozenTerrainFileNames = new Set();
for (const kind of ['height', 'tinfo']) {
  for (const frozenEntry of frozenTerrainInventory.kinds[kind].files) {
    frozenTerrainFileNames.add(frozenEntry.fileName);
    rawFrozenComparedFileCount += 1;
    const rawEntry = rawTerrainFiles[kind].get(frozenEntry.zoneId);
    if (!rawEntry) {
      rawFrozenSnapshotMismatches.push({
        kind,
        fileName: frozenEntry.fileName,
        reason: 'missing-in-raw-vmdk',
      });
      continue;
    }
    const rawBuffer = rawTerrainBuffers[kind].get(frozenEntry.zoneId);
    const frozenBuffer = fs.readFileSync(
      path.join(frozenServerDirectory, frozenEntry.fileName),
    );
    const identical = (
      rawEntry.bytes === frozenEntry.bytes
      && rawEntry.sha256 === frozenEntry.sha256
      && rawBuffer.equals(frozenBuffer)
    );
    if (identical) {
      rawFrozenMatchedFileCount += 1;
    } else {
      rawFrozenSnapshotMismatches.push({
        kind,
        fileName: frozenEntry.fileName,
        reason: 'byte-or-identity-mismatch',
        rawBytes: rawEntry.bytes,
        frozenBytes: frozenEntry.bytes,
        rawSha256: rawEntry.sha256,
        frozenSha256: frozenEntry.sha256,
      });
    }
  }
}
const rawVmdkOnlyTerrainFileNames = ['height', 'tinfo']
  .flatMap((kind) => rawTerrainInventory.kinds[kind].files.map((entry) => entry.fileName))
  .filter((fileName) => !frozenTerrainFileNames.has(fileName))
  .sort();
const rawFrozenSnapshotComparison = {
  priorSnapshotKind: 'ignored-frozen-derived-snapshot',
  priorSnapshotPath: 'gayax-web/imports/gayax-server/zoned',
  rawSourceKind: rawTerrainInventory.sourceKind,
  comparedFileCount: rawFrozenComparedFileCount,
  matchedFileCount: rawFrozenMatchedFileCount,
  mismatches: rawFrozenSnapshotMismatches,
  rawVmdkOnlyFileCount: rawVmdkOnlyTerrainFileNames.length,
};
assertEqual('terrain.frozenVsRaw.compared', rawFrozenSnapshotComparison.comparedFileCount, 26);
assertEqual('terrain.frozenVsRaw.matched', rawFrozenSnapshotComparison.matchedFileCount, 26);
assertJsonEqual('terrain.frozenVsRaw.mismatches', rawFrozenSnapshotComparison.mismatches, []);
assertEqual('terrain.frozenVsRaw.rawOnlyCount', rawFrozenSnapshotComparison.rawVmdkOnlyFileCount, 78);

// ---------------------------------------------------------------------------
// W019-R15: Zone 420 shadow overlay and 410 isolation
// ---------------------------------------------------------------------------

const zone410Row = runtimeZoneById.get(410);
const zone420Row = runtimeZoneById.get(420);
assertEqual('r15.zone410.physicalIndex', zone410Row.physicalIndex, 41);
assertEqual('r15.zone420.physicalIndex', zone420Row.physicalIndex, 26);
assertEqual('r15.zone410.sourceOffset', zone410Row.sourceOffset, 13_981);
assertEqual('r15.zone420.sourceOffset', zone420Row.sourceOffset, 8_866);
assertEqual('r15.zone410.runtimeOrderOneBased', zone410Row.runtimeOrderOneBased, 47);
assertEqual('r15.zone420.runtimeOrderOneBased', zone420Row.runtimeOrderOneBased, 48);
assertEqual('r15.zone410.active17', zone410Row.active17, true);
assertEqual('r15.zone420.active17', zone420Row.active17, false);
assertEqual('r15.zone410.activeRank', zone410Row.activeListRank, 14);
assertEqual('r15.zone420.activeRank', zone420Row.activeListRank, null);
assertEqual('r15.zone410.typeMask', zone410Row.typeMask, 0);
assertEqual('r15.zone420.typeMask', zone420Row.typeMask, 5);
assertJsonEqual('r15.zone410.bounds', zone410Row.bounds, {
  minX: 10000,
  minY: 25000,
  maxX: 15000,
  maxY: 30000,
  width: 5000,
  height: 5000,
});
assertJsonEqual('r15.zone420.bounds', zone420Row.bounds, zone410Row.bounds);

const selector410 = selectorRecordByZone(selectorRecords, 410);
const selector420 = selectorRecordByZone(selectorRecords, 420);
check('r15.selector410.present', Boolean(selector410), '410 client record');
check('r15.selector420.present', Boolean(selector420), '420 client record');
assertEqual('r15.selector410.order', selector410.order, 40);
assertEqual('r15.selector420.order', selector420.order, 41);
assertEqual('r15.selector410.runtimeFlags', selector410.runtimeFlags, 14);
assertEqual('r15.selector420.runtimeFlags', selector420.runtimeFlags, 5);
assertEqual('r15.selector410.eligible', selector410.selectorEligible, true);
assertEqual('r15.selector420.eligible', selector420.selectorEligible, false);
assertJsonEqual(
  'r15.selector410.rect',
  {
    xMin: selector410.xMin,
    yMin: selector410.yMin,
    width: selector410.width,
    height: selector410.height,
  },
  { xMin: 1020, yMin: 1050, width: 10, height: 10 },
);
assertJsonEqual(
  'r15.selector420.rect',
  {
    xMin: selector420.xMin,
    yMin: selector420.yMin,
    width: selector420.width,
    height: selector420.height,
  },
  { xMin: 1000, yMin: 1000, width: 0, height: 0 },
);

const marketCenter = { x: 12500, y: 27500 };
const marketChunk = {
  x: Math.floor(marketCenter.x / SERVER_CHUNK_WORLD_UNITS + WORLD_ORIGIN_CHUNK),
  y: Math.floor(marketCenter.y / SERVER_CHUNK_WORLD_UNITS + WORLD_ORIGIN_CHUNK),
};
assertJsonEqual('r15.marketCenterChunk', marketChunk, { x: 1025, y: 1055 });
assertEqual(
  'r15.selectorCenter410',
  resolveSelector(selectorRecords, marketChunk.x, marketChunk.y),
  410,
);
assertEqual(
  'r15.apiSplitCenter410',
  resolveServerSplitZoneId(499, marketCenter.x, marketCenter.y),
  410,
);
assertEqual(
  'r15.recomputedSplitCenter410',
  resolveServerSplitFromRows(runtimeZoneRows, 499, marketCenter.x, marketCenter.y),
  410,
);

const split499PhysicalCandidates = physicalZoneRows
  .filter((row) => (
    row.ZoneID >= 400
    && row.ZoneID <= 420
    && pointInInclusiveBounds(row, marketCenter.x, marketCenter.y)
  ));
const split499PhysicalWinner = split499PhysicalCandidates[0]?.ZoneID ?? 499;
assertEqual('r15.physicalNegative.420First', split499PhysicalCandidates[0].ZoneID, 420);
assertEqual('r15.physicalNegative.winner', split499PhysicalWinner, 420);

const split499RuntimeCandidates = runtimeZoneRows.filter((row) => (
  row.active17
  && row.ZoneID < 499
  && row.ZoneID >= 400
  && pointInInclusiveBounds(row, marketCenter.x, marketCenter.y)
));
assertJsonEqual(
  'r15.runtimeCandidates',
  split499RuntimeCandidates.map((row) => row.ZoneID),
  [410],
);

const parent499Region = {
  minX: 0,
  minY: 13000,
  maxX: 25000,
  maxY: 35000,
};
const physicalOrder420Region = enumerateWinners(
  parent499Region,
  physicalZoneRows.filter((row) => row.ZoneID >= 400 && row.ZoneID <= 420),
  499,
);
const runtimeOrder410Region = enumerateWinners(
  parent499Region,
  runtimeZoneRows.filter((row) => row.active17 && row.ZoneID < 499 && row.ZoneID >= 400),
  499,
);
const physical420WholeArea = physicalOrder420Region.winners
  .find((entry) => entry.zoneId === 420)?.area ?? 0;
const physical410WholeArea = physicalOrder420Region.winners
  .find((entry) => entry.zoneId === 410)?.area ?? 0;
const runtime410WholeArea = runtimeOrder410Region.winners
  .find((entry) => entry.zoneId === 410)?.area ?? 0;
const runtime420WholeArea = runtimeOrder410Region.winners
  .find((entry) => entry.zoneId === 420)?.area ?? 0;
assertEqual('r15.wholeRegion.physical420Area', physical420WholeArea, 25_000_000);
assertEqual('r15.wholeRegion.physical410Area', physical410WholeArea, 0);
assertEqual('r15.wholeRegion.runtime410Area', runtime410WholeArea, 25_000_000);
assertEqual('r15.wholeRegion.runtime420Area', runtime420WholeArea, 0);
assertEqual(
  'r15.wholeRegion.runtimeTotalArea',
  runtimeOrder410Region.totalPositiveMeasureArea,
  550_000_000,
);

const zone410World = WORLDS.get('410');
const zone410Map = zone410World.clientMap;
const zone410Selection = resolveClientBaseMapRuntimeSelection(zone410World);
const zone410Layers = resolveClientBaseMapLayers(zone410World);
const zone499World = WORLDS.get('499');
const zone499Map = zone499World.clientMap;
const zone499Selection = resolveClientBaseMapRuntimeSelection(zone499World);
const zone499Layers = resolveClientBaseMapLayers(zone499World);
assertJsonEqual('r15.zone410.layers', zone410Layers.map((entry) => entry.sourceZoneId), ['410']);
assertJsonEqual(
  'r15.zone499.layers',
  zone499Layers.map((entry) => entry.sourceZoneId),
  ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
);
assertEqual(
  'r15.zone499.layersExclude420',
  zone499Layers.some((entry) => entry.sourceZoneId === '420'),
  false,
);
assertEqual('r15.zone410.selectionActive', zone410Selection.rendererActivated, true);
assertEqual('r15.zone410.selectionComposition', zone410Selection.composition, 'standalone');
assertEqual('r15.zone499.selectionActive', zone499Selection.rendererActivated, true);
assertEqual('r15.zone499.selectionComposition', zone499Selection.composition, 'canonical');
assertEqual('r15.playableExcludes420', GAYAX_PLAYABLE_ZONE_IDS.includes('420'), false);
assertEqual('r15.worldsExcludes420', WORLDS.has('420'), false);
assertEqual('r15.gayaxZones420Index', GAYAX_ZONES.findIndex((zone) => String(zone.id) === '420'), 41);
assertEqual('r15.gayaxZones410Index', GAYAX_ZONES.findIndex((zone) => String(zone.id) === '410'), 40);

const zone420ClientMap = clientMapSummary('420');
assertEqual('r15.zone420.clientMapNull', zone420ClientMap, null);
assertEqual('r15.zone420.frozenTerrainNull', getTerrain('420'), null);
assertEqual('r15.zone420.rawZoningRows', zoningPointArchive.records.filter((row) => (
  row.ZoneID === 420 || row.ToZoneID === 420
)).length, 0);
assertEqual('r15.zone420.contentPortals', listPortals(420).length, 0);
assertEqual('r15.zone420.contentSpawnGroups', listSpawnGroups(420).length, 0);
assertEqual(
  'r15.zone420.contentPortalArchiveRows',
  GAYAX_CONTENT.portals.filter((portal) => (
    Number(portal.zoneId) === 420 || Number(portal.toZoneId) === 420
  )).length,
  0,
);

const rawHeight420 = rawTerrainFiles.height.get(420);
const rawTinfo420 = rawTerrainFiles.tinfo.get(420);
const frozenHeight420 = frozenTerrainFiles.height.get(420);
const frozenTinfo420 = frozenTerrainFiles.tinfo.get(420);
check('r15.raw.height420.present', Boolean(rawHeight420), 'raw height420');
check('r15.raw.tinfo420.present', Boolean(rawTinfo420), 'raw tinfo420');
assertEqual('r15.raw.height420.bytes', rawHeight420.bytes, 821_762);
assertEqual('r15.raw.tinfo420.bytes', rawTinfo420.bytes, 409_600);
assertEqual(
  'r15.raw.tinfo420.sha',
  rawTinfo420.sha256,
  'ff01f105e76560ab27a83d2910d55358a747bca893b92d69578845a8f9dc060c',
);
assertEqual('r15.frozen.height420.absent', frozenHeight420, undefined);
assertEqual('r15.frozen.tinfo420.absent', frozenTinfo420, undefined);

const z420SceneResource = decodedGrsSummary('etcGrs', '/z420.NIF');
assertEqual('r15.z420Scene.present', z420SceneResource.present, true);
assertEqual('r15.z420Scene.bytes', z420SceneResource.decodedBytes, 89_887);
assertEqual(
  'r15.z420Scene.sha',
  z420SceneResource.decodedSha256,
  '68c0f472c2d44059be96404f2cfde971a11204fbf898b3230c0ec0f05cc10809',
);
assertEqual(
  'r15.z420Scene.header',
  z420SceneResource.first16Hex.slice(0, 16),
  Buffer.from('NetImmer').toString('hex'),
);

const authorityModel = getZoneAuthorityModel();
const authority420 = authorityModel.overlays.zone420;
assertEqual('r15.authority.boundsEqual', authority420.boundsEqual, true);
assertEqual('r15.authority.type410', authority420.zone410TypeMask, zone410Row.typeMask);
assertEqual('r15.authority.type420', authority420.zone420TypeMask, zone420Row.typeMask);
assertEqual('r15.authority.order', authority420.runtimeOrder410Before420, true);
assertEqual('r15.authority.splitResult', authority420.split499Center.resolvedZoneId, '410');
assertEqual('r15.authority.selectorResult', authority420.clientSelectorCenter.resolvedZoneId, '410');
assertEqual('r15.authority.silentMerge', authority420.silentMergeAllowed, false);
assertEqual(
  'r15.authority.alertCode',
  authority420.alert.code,
  'SERVER_OVERLAY_SHADOWED_BY_REGION_410',
);
assertEqual('r15.authority.preserved', authority420.shadowRecord.recordKind, 'shadow');

const priorZone410 = e122ZoneDataContract.rows.find((row) => row.ZoneID === 410);
const priorZone420 = e122ZoneDataContract.rows.find((row) => row.ZoneID === 420);
assertEqual('r15.e122.410.physicalIndex', priorZone410.physicalIndex, zone410Row.physicalIndex);
assertEqual('r15.e122.420.physicalIndex', priorZone420.physicalIndex, zone420Row.physicalIndex);
assertEqual('r15.e122.410.runtimeOrder', priorZone410.runtimeOrder, zone410Row.runtimeOrderOneBased);
assertEqual('r15.e122.420.runtimeOrder', priorZone420.runtimeOrder, zone420Row.runtimeOrderOneBased);
assertEqual(
  'r15.e122.physicalNegative',
  e122SplitContract.physicalOrderNegativeFixture.physicalOrderResult,
  420,
);
assertEqual(
  'r15.e122.runtimePositive',
  e122SplitContract.physicalOrderNegativeFixture.runtimeOrderResult,
  410,
);
assertEqual(
  'r15.e122.conclusion',
  e122SplitContract.physicalOrderNegativeFixture.conclusion,
  'Using physical MYD order would falsely make 420 shadow 410; SQL ORDER BY ZoneID makes 410 win all 25,000,000 area units of its AABB, while 420 wins zero.',
);

const r15Evidence = {
  zone410: {
    rawRow: {
      zoneId: 410,
      physicalIndex: zone410Row.physicalIndex,
      runtimeOrderZeroBased: zone410Row.runtimeOrderZeroBased,
      runtimeOrderOneBased: zone410Row.runtimeOrderOneBased,
      activeListRank: zone410Row.activeListRank,
      sourceOffset: zone410Row.sourceOffset,
      sourceStatusByte: zone410Row.sourceStatusByte,
      sourceRecordSha256: zone410Row.sourceRecordSha256,
      bounds: zone410Row.bounds,
      typeMask: zone410Row.typeMask,
      mode: zone410Row.Mode,
      origin: {
        x: zone410Row.x_org,
        y: zone410Row.y_org,
        z: zone410Row.z_org,
      },
      active17: zone410Row.active17,
    },
    clientSelector: selector410,
    world: {
      id: zone410World.id,
      width: zone410World.width,
      height: zone410World.height,
      railMapStatus: zone410Map.status,
      layerIds: zone410Layers.map((entry) => entry.sourceZoneId),
      runtimeSelection: zone410Selection,
    },
  },
  zone420: {
    rawRow: {
      zoneId: 420,
      physicalIndex: zone420Row.physicalIndex,
      runtimeOrderZeroBased: zone420Row.runtimeOrderZeroBased,
      runtimeOrderOneBased: zone420Row.runtimeOrderOneBased,
      activeListRank: zone420Row.activeListRank,
      sourceOffset: zone420Row.sourceOffset,
      sourceStatusByte: zone420Row.sourceStatusByte,
      sourceRecordSha256: zone420Row.sourceRecordSha256,
      bounds: zone420Row.bounds,
      typeMask: zone420Row.typeMask,
      mode: zone420Row.Mode,
      origin: {
        x: zone420Row.x_org,
        y: zone420Row.y_org,
        z: zone420Row.z_org,
      },
      active17: zone420Row.active17,
    },
    clientSelector: selector420,
    contentZonePresent: GAYAX_ZONES.some((zone) => String(zone.id) === '420'),
    contentZoneIndex: GAYAX_ZONES.findIndex((zone) => String(zone.id) === '420'),
    playable: GAYAX_PLAYABLE_ZONE_IDS.includes('420'),
    worldPresent: WORLDS.has('420'),
    clientMapSummary: zone420ClientMap,
    clientMapPlan: resolveZoneMapSource(zone420ClientMap, {
      id: '420',
      width: zone420Row.bounds.width,
      height: zone420Row.bounds.height,
    }),
    frozenTerrain: getTerrain('420'),
    rawResources: {
      height: rawHeight420,
      tinfo: rawTinfo420,
      sceneNif: z420SceneResource,
    },
    frozenResources: {
      heightPresent: Boolean(frozenHeight420),
      tinfoPresent: Boolean(frozenTinfo420),
    },
    gameplayRows: {
      zoningPointIncident: 0,
      webPortals: listPortals(420).length,
      contentPortalRows: GAYAX_CONTENT.portals.filter((portal) => (
        Number(portal.zoneId) === 420 || Number(portal.toZoneId) === 420
      )).length,
      webSpawnGroups: listSpawnGroups(420).length,
    },
  },
  sharedBounds: zone410Row.bounds,
  orderingAndArea: {
    marketCenter,
    marketChunk,
    split499CenterResult: resolveServerSplitZoneId(
      499,
      marketCenter.x,
      marketCenter.y,
    ),
    selectorCenterResult: resolveSelector(
      selectorRecords,
      marketChunk.x,
      marketChunk.y,
    ),
    physicalNegative: {
      physicalOrderWinner: split499PhysicalWinner,
      aabb420Area: physical420WholeArea,
      aabb410Area: physical410WholeArea,
      runtimeAabb410Area: runtime410WholeArea,
      runtimeAabb420Area: runtime420WholeArea,
      parent499RegionArea: runtimeOrder410Region.totalPositiveMeasureArea,
      explanation:
        'Physical MYD order places 420 before 400..410; runtime SELECT ORDER BY ZoneID plus active17 filtering resolves the shared AABB to active 410 and excludes inactive 420.',
    },
  },
  authorityOverlay420: authority420,
  zone499Isolation: {
    status: zone499Map.status,
    runtimeSelection: zone499Selection,
    runtimeLayerIds: zone499Layers.map((entry) => entry.sourceZoneId),
    layerCount: zone499Layers.length,
    includes420: zone499Layers.some((entry) => entry.sourceZoneId === '420'),
    silentMergeAllowed: authority420.silentMergeAllowed,
  },
  policy: {
    preserve420AsIndependentShadowRecord: true,
    runtimeExclusionRequired: true,
    silentMergeAllowed: false,
    directSpawnOrTravelFor420: false,
  },
};

// ---------------------------------------------------------------------------
// W019-R17: missing server terrain and synthetic-only regeneration predictions
// ---------------------------------------------------------------------------

function summarizeHeightBuffer(buffer) {
  let minimum = Number.POSITIVE_INFINITY;
  let maximum = Number.NEGATIVE_INFINITY;
  let zeroCells = 0;
  let sum = 0;
  const distinct = new Set();
  for (let offset = 0; offset < buffer.length; offset += 2) {
    const value = buffer.readUInt16LE(offset);
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
    zeroCells += value === 0 ? 1 : 0;
    sum += value;
    distinct.add(value);
  }
  return {
    cells: buffer.length / 2,
    min: minimum,
    max: maximum,
    zeroCells,
    sum,
    distinctValues: distinct.size,
  };
}

function predictTinfoFromHeight(heightBuffer) {
  if (heightBuffer.length !== 641 * 641 * 2) {
    throw new Error(`unexpected height buffer size: ${heightBuffer.length}`);
  }
  const output = Buffer.alloc(640 * 640);
  const histogram = new Map();
  for (let row = 0; row < 640; row += 1) {
    for (let column = 0; column < 640; column += 1) {
      const topLeft = heightBuffer.readUInt16LE((row * 641 + column) * 2);
      const topRight = heightBuffer.readUInt16LE((row * 641 + column + 1) * 2);
      const bottomLeft = heightBuffer.readUInt16LE(((row + 1) * 641 + column) * 2);
      const bottomRight = heightBuffer.readUInt16LE(((row + 1) * 641 + column + 1) * 2);
      const nonzeroCount = [topLeft, topRight, bottomLeft, bottomRight]
        .filter((value) => value !== 0)
        .length;
      let value;
      if (nonzeroCount < 4) {
        value = 0x80;
      } else {
        const mean = (topLeft + topRight + bottomLeft + bottomRight) >> 2;
        const deviation =
          Math.abs(topLeft - mean)
          + Math.abs(topRight - mean)
          + Math.abs(bottomLeft - mean)
          + Math.abs(bottomRight - mean);
        value = deviation < 800 ? 0 : 0x80;
      }
      output[row * 640 + column] = value;
      histogram.set(value, (histogram.get(value) ?? 0) + 1);
    }
  }
  return {
    output,
    histogram: Object.fromEntries(
      [...histogram.entries()].sort(([left], [right]) => left - right),
    ),
  };
}

function rawTerrainFileBuffer(kind, zoneId) {
  return rawTerrainBuffers[kind].get(zoneId) ?? null;
}

const syntheticPredictions = [];
for (const zoneId of [220, 320]) {
  const heightEntry = rawTerrainFiles.height.get(zoneId);
  const tinfoEntry = rawTerrainFiles.tinfo.get(zoneId);
  check(`r17.synthetic.${zoneId}.heightPresent`, Boolean(heightEntry), 'height exists');
  assertEqual(`r17.synthetic.${zoneId}.tinfoAbsent`, tinfoEntry, undefined);
  const heightBuffer = rawTerrainFileBuffer('height', zoneId);
  const prediction = predictTinfoFromHeight(heightBuffer);
  syntheticPredictions.push({
    zoneId,
    predictionType: 'algorithm-only-synthetic-not-existing-file',
    existingFile: false,
    mutationAllowed: false,
    inputHeight: heightEntry,
    inputHeightStats: summarizeHeightBuffer(heightBuffer),
    outputBytes: prediction.output.length,
    predictedTinfoSha256: sha256(prediction.output),
    predictedHistogram: prediction.histogram,
  });
}
assertEqual(
  'r17.synthetic.220.sha',
  syntheticPredictions[0].predictedTinfoSha256,
  'cb96638f3dfa47f443e6e922010237a9bd5b6ec3ab9ba6a8f42727fdec062546',
);
assertJsonEqual(
  'r17.synthetic.220.histogram',
  syntheticPredictions[0].predictedHistogram,
  { 0: 59_623, 128: 349_977 },
);
assertEqual(
  'r17.synthetic.220.heightSha',
  syntheticPredictions[0].inputHeight.sha256,
  '1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627',
);
assertEqual(
  'r17.synthetic.320.sha',
  syntheticPredictions[1].predictedTinfoSha256,
  'd58201a30b35a60612306667b083ca4dfaf9efa107386fff36188e42c34c3c19',
);
assertJsonEqual(
  'r17.synthetic.320.histogram',
  syntheticPredictions[1].predictedHistogram,
  { 0: 409_600 },
);
assertEqual(
  'r17.synthetic.320.heightSha',
  syntheticPredictions[1].inputHeight.sha256,
  '6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1',
);

const predictionCalibration = [];
for (const zoneId of [221, 420]) {
  const heightEntry = rawTerrainFiles.height.get(zoneId);
  const tinfoEntry = rawTerrainFiles.tinfo.get(zoneId);
  check(`r17.calibration.${zoneId}.height`, Boolean(heightEntry), 'height exists');
  check(`r17.calibration.${zoneId}.tinfo`, Boolean(tinfoEntry), 'tinfo exists');
  const heightBuffer = rawTerrainFileBuffer('height', zoneId);
  const actualTinfo = rawTerrainFileBuffer('tinfo', zoneId);
  const prediction = predictTinfoFromHeight(heightBuffer);
  const byteExact = actualTinfo.equals(prediction.output);
  assertEqual(`r17.calibration.${zoneId}.byteExact`, byteExact, true);
  predictionCalibration.push({
    zoneId,
    height: heightEntry,
    actualTinfo: tinfoEntry,
    predictedTinfoSha256: sha256(prediction.output),
    actualTinfoSha256: sha256(actualTinfo),
    predictedHistogram: prediction.histogram,
    byteExact,
  });
}
assertEqual(
  'r17.calibration.221.heightSha',
  predictionCalibration[0].height.sha256,
  'b12b652040ad5d4edffc4efdfb3ba639ca1ee6c0a6f2d8380c11bec58e1a1826',
);
assertEqual(
  'r17.calibration.221.tinfoSha',
  predictionCalibration[0].actualTinfo.sha256,
  '76cee2a67c5384e512cb01331b3dd9810333f5629d42be24b02309711abed243',
);
assertEqual(
  'r17.calibration.420.heightSha',
  predictionCalibration[1].height.sha256,
  '24bd0ba4b9e42aab3139fb66573d2f005a0bbf6d043bb6e9c549807d2a3deb05',
);
assertEqual(
  'r17.calibration.420.tinfoSha',
  predictionCalibration[1].actualTinfo.sha256,
  'ff01f105e76560ab27a83d2910d55358a747bca893b92d69578845a8f9dc060c',
);

const terrainMissingByActiveInterior = activeZoneIds.map((zoneId) => {
  const terrain = getTerrain(zoneId);
  const alignedClient = getAlignedClientTerrain(zoneId);
  return {
    zoneId,
    frozenHeightPresent: Boolean(frozenTerrainFiles.height.get(zoneId)),
    frozenTinfoPresent: Boolean(frozenTerrainFiles.tinfo.get(zoneId)),
    webTerrainRecordPresent: Boolean(terrain),
    alignedClientTerrainPresent: Boolean(alignedClient),
  };
});
const webMissingActiveTerrainIds = terrainMissingByActiveInterior
  .filter((entry) => !entry.webTerrainRecordPresent)
  .map((entry) => entry.zoneId);
const alignedClientTerrainIds = terrainMissingByActiveInterior
  .filter((entry) => entry.alignedClientTerrainPresent)
  .map((entry) => entry.zoneId);
assertJsonEqual(
  'r17.webMissingActiveTerrainIds',
  webMissingActiveTerrainIds,
  [120, 220, 320, 520],
);
assertJsonEqual(
  'r17.alignedClientTerrainIds',
  alignedClientTerrainIds,
  [410],
);

assertEqual(
  'r17.rawHas420.height',
  Boolean(rawTerrainFiles.height.get(420)),
  true,
);
assertEqual(
  'r17.rawHas420.tinfo',
  Boolean(rawTerrainFiles.tinfo.get(420)),
  true,
);
assertEqual(
  'r17.rawHas120.height',
  Boolean(rawTerrainFiles.height.get(120)),
  false,
);
assertEqual(
  'r17.rawHas520.height',
  Boolean(rawTerrainFiles.height.get(520)),
  false,
);

assertEqual('r17.e103.inventory.heightCount', e103Contract.inventory.height.count, 53);
assertEqual('r17.e103.inventory.tinfoCount', e103Contract.inventory.tinfo.count, 51);
assertEqual(
  'r17.e103.inventory.heightAggregate',
  e103Contract.inventory.height.aggregateSha256,
  rawTerrainInventory.kinds.height.aggregateSha256,
);
assertEqual(
  'r17.e103.inventory.tinfoAggregate',
  e103Contract.inventory.tinfo.aggregateSha256,
  rawTerrainInventory.kinds.tinfo.aggregateSha256,
);
assertJsonEqual(
  'r17.e103.inventory.heightMissing',
  e103Contract.inventory.height.missingIds,
  [120, 520],
);
assertJsonEqual(
  'r17.e103.inventory.tinfoMissing',
  e103Contract.inventory.tinfo.missingIds,
  [120, 220, 320, 520],
);
assertEqual(
  'r17.e103.prediction220',
  e103Contract.calibration.predictionsWithoutExistingTinfo[0].predictedTinfoSha256,
  syntheticPredictions[0].predictedTinfoSha256,
);
assertEqual(
  'r17.e103.prediction320',
  e103Contract.calibration.predictionsWithoutExistingTinfo[1].predictedTinfoSha256,
  syntheticPredictions[1].predictedTinfoSha256,
);
assertEqual(
  'r17.e103.serverHasTinfoRule',
  e103Contract.serverProtocol.hasTinfoRule,
  'set to 1 only after all rows read successfully; missing/truncated file leaves 0',
);
assertEqual(
  'r17.e103.serverGetTinfo',
  e103Contract.serverProtocol.getTinfo,
  'out-of-bounds returns 0x80',
);
assertEqual(
  'r17.e103.serverGetTinfoPosition',
  e103Contract.serverProtocol.getTinfoPosition,
  'has_tinfo==0 -> 0; else int(0.5 + ((coord - 3.90625 - zone_min)*ti_res)/zone_size), then get_tinfo',
);
assertEqual(
  'r17.e103.serverIsForbidPosition',
  e103Contract.serverProtocol.isForbidPosition,
  'has_tinfo==0 -> 0; grid out-of-bounds -> 1; else byte3&0x80 or blockerCount>=2',
);

assertEqual('r17.e116.historicalOnly', e116History.historicalLogsOnly, true);
assertEqual('r17.e116.runtimeClaim', e116History.runtimeClaim, false);
assertEqual('r17.e116.startupCount', e116History.startupZones.length, 18);
assertJsonEqual(
  'r17.e116.startupZones',
  e116History.startupZones,
  [0, 120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399, 410, 499, 520, 599],
);
assertEqual('r17.e116.mismatchTotal', e116History.verifyTinfoNrSpawn.totalMismatches, 6_045);
assertJsonEqual(
  'r17.e116.mismatchZones',
  e116History.verifyTinfoNrSpawn.mismatchZoneIds,
  [120, 220, 320, 520],
);
assertEqual('r17.e116.mismatch120', e116History.verifyTinfoNrSpawn.byZone['120'].mismatch, 1_515);
assertEqual('r17.e116.mismatch220', e116History.verifyTinfoNrSpawn.byZone['220'].mismatch, 1_512);
assertEqual('r17.e116.mismatch320', e116History.verifyTinfoNrSpawn.byZone['320'].mismatch, 1_509);
assertEqual('r17.e116.mismatch520', e116History.verifyTinfoNrSpawn.byZone['520'].mismatch, 1_509);
assertEqual(
  'r17.e116.missingFileLines',
  e116History.missingTerrainFiles.totalNoSuchFileLines,
  60,
);
assertJsonEqual(
  'r17.e116.missingHeightByZone',
  e116History.missingTerrainFiles.heightByZone,
  { 0: 8, 120: 8, 520: 7 },
);
assertJsonEqual(
  'r17.e116.missingTinfoByZone',
  e116History.missingTerrainFiles.tinfoByZone,
  { 0: 8, 120: 8, 220: 7, 320: 7, 520: 7 },
);
assertEqual(
  'r17.e116.terrainLoadedTotal',
  Object.values(e116History.terrainLoadedByZone)
    .reduce((sum, count) => sum + count, 0),
  92,
);
assertEqual('r17.e116.terrainLoaded599', e116History.terrainLoadedByZone['599'], 7);
assertEqual('r17.e116.terrainLoaded121', e116History.terrainLoadedByZone['121'], 8);

assertEqual(
  'r17.e116Dynamic.rawTinfoFiles',
  e116DynamicType4.terrainInventory.tinfo.files.length,
  rawTerrainInventory.kinds.tinfo.count,
);
assertEqual(
  'r17.e116Dynamic.rawHeightFiles',
  e116DynamicType4.terrainInventory.height.files.length,
  rawTerrainInventory.kinds.height.count,
);
assertJsonEqual(
  'r17.e103.inventory.heightIds',
  e103Contract.inventory.height.ids,
  rawTerrainInventory.kinds.height.ids,
);
assertJsonEqual(
  'r17.e103.inventory.tinfoIds',
  e103Contract.inventory.tinfo.ids,
  rawTerrainInventory.kinds.tinfo.ids,
);

const e116DynamicRawFiles = [
  ...e116DynamicType4.terrainInventory.height.files.map((entry) => ({
    kind: 'height',
    ...entry,
  })),
  ...e116DynamicType4.terrainInventory.tinfo.files.map((entry) => ({
    kind: 'tinfo',
    ...entry,
  })),
];
const e116DynamicRawFilesByName = new Map(
  e116DynamicRawFiles.map((entry) => [entry.fileName, entry]),
);
const e116DynamicTerrainMismatches = [];
let e116DynamicTerrainComparedCount = 0;
let e116DynamicTerrainMatchedCount = 0;
for (const kind of ['height', 'tinfo']) {
  for (const rawEntry of rawTerrainInventory.kinds[kind].files) {
    e116DynamicTerrainComparedCount += 1;
    const priorEntry = e116DynamicRawFilesByName.get(rawEntry.fileName);
    if (
      priorEntry
      && priorEntry.bytes === rawEntry.bytes
      && priorEntry.sha256 === rawEntry.sha256
    ) {
      e116DynamicTerrainMatchedCount += 1;
    } else {
      e116DynamicTerrainMismatches.push({
        kind,
        fileName: rawEntry.fileName,
        priorPresent: Boolean(priorEntry),
        rawBytes: rawEntry.bytes,
        priorBytes: priorEntry?.bytes ?? null,
        rawSha256: rawEntry.sha256,
        priorSha256: priorEntry?.sha256 ?? null,
      });
    }
  }
}
assertEqual('r17.e116Dynamic.comparedRawFiles', e116DynamicTerrainComparedCount, 104);
assertEqual('r17.e116Dynamic.matchedRawFiles', e116DynamicTerrainMatchedCount, 104);
assertJsonEqual(
  'r17.e116Dynamic.mismatches',
  e116DynamicTerrainMismatches,
  [],
);

const priorTerrainSnapshotCrossChecks = {
  ignoredSnapshotsAreDerivedPriorsOnly: true,
  currentlyRecomputedSource: 'raw sparse VMDK ext3 filesystem read in memory',
  e103Inventory: {
    heightCountMatches: e103Contract.inventory.height.count === rawTerrainInventory.kinds.height.count,
    tinfoCountMatches: e103Contract.inventory.tinfo.count === rawTerrainInventory.kinds.tinfo.count,
    heightAggregateMatches:
      e103Contract.inventory.height.aggregateSha256
      === rawTerrainInventory.kinds.height.aggregateSha256,
    tinfoAggregateMatches:
      e103Contract.inventory.tinfo.aggregateSha256
      === rawTerrainInventory.kinds.tinfo.aggregateSha256,
    heightIdsMatch:
      JSON.stringify(e103Contract.inventory.height.ids)
      === JSON.stringify(rawTerrainInventory.kinds.height.ids),
    tinfoIdsMatch:
      JSON.stringify(e103Contract.inventory.tinfo.ids)
      === JSON.stringify(rawTerrainInventory.kinds.tinfo.ids),
  },
  e116DynamicType4: {
    comparedFileCount: e116DynamicTerrainComparedCount,
    matchedFileCount: e116DynamicTerrainMatchedCount,
    mismatches: e116DynamicTerrainMismatches,
  },
  frozenDirectory: rawFrozenSnapshotComparison,
};

const serverMissingTinfoBehavior = {
  evidenceLayer: 'prior-static-server-protocol',
  runtimeClaim: false,
  readZoneTinfo: e103Contract.serverProtocol.functions.find(
    (entry) => entry.name === 'read_zone_tinfo',
  ),
  filePattern: e103Contract.serverProtocol.filePattern,
  hasTinfoRule: e103Contract.serverProtocol.hasTinfoRule,
  missingOrTruncated: {
    readSucceeds: false,
    hasTinfo: 0,
    getTinfoPosition: 0,
    isForbidPosition: 0,
    isForbidMapPosition: 0,
  },
  hasTinfoGridOutOfBounds: {
    getTinfoByte: 0x80,
    getTinfoPosition: 1,
    isForbidPosition: 1,
    isForbidMapPosition: 1,
  },
  note:
    'Missing or truncated terrain files fail read_zone_tinfo before has_tinfo is set; downstream position/forbid queries therefore observe the no-tinfo branch.',
};

const r17Evidence = {
  rawInventory: rawTerrainInventory,
  frozenInventory: frozenTerrainInventory,
  priorSnapshotCrossChecks: priorTerrainSnapshotCrossChecks,
  webTerrainMetadata: {
    schema: GAYAX_TERRAIN.schema,
    zoneIds: frozenTerrainExpectedIds,
    missingActiveIds: [120, 220, 320, 520],
    alignedClientTerrainZoneIds: alignedClientTerrainIds,
    activeInteriorRows: terrainMissingByActiveInterior,
  },
  rawMissing: {
    height: [120, 520],
    tinfo: [120, 220, 320, 520],
    rawExtraRelativeToActive: [420],
    zone420RawPresent: {
      height: rawHeight420,
      tinfo: rawTinfo420,
    },
  },
  syntheticPredictions: [
    ...syntheticPredictions,
    {
      zoneId: 120,
      predictionType: 'none-no-source-height',
      existingFile: false,
      mutationAllowed: false,
      reason: 'height120.raw and tinfo120.raw are both absent from the raw inventory',
    },
    {
      zoneId: 520,
      predictionType: 'none-no-source-height',
      existingFile: false,
      mutationAllowed: false,
      reason: 'height520.raw and tinfo520.raw are both absent from the raw inventory',
    },
  ],
  calibration: predictionCalibration,
  serverMissingTinfoBehavior,
  historicalLogEvidence: {
    artifact: inputArtifacts.e116LocalHistory,
    historicalLogsOnly: true,
    runtimeClaim: false,
    startupZones: e116History.startupZones,
    terrainLoadedByZone: e116History.terrainLoadedByZone,
    terrainLoadedTotal: 92,
    verifyTinfoNrSpawn: {
      totalRows: e116History.verifyTinfoNrSpawn.totalRows,
      totalMismatches: e116History.verifyTinfoNrSpawn.totalMismatches,
      mismatchZoneIds: e116History.verifyTinfoNrSpawn.mismatchZoneIds,
      byZone: Object.fromEntries(
        [0, 120, 220, 320, 520].map((zoneId) => [
          String(zoneId),
          e116History.verifyTinfoNrSpawn.byZone[String(zoneId)],
        ]),
      ),
    },
    missingTerrainFiles: e116History.missingTerrainFiles,
    layerSeparation:
      'Historical syslog missing-file and verifyTinfoNrSpawn counts are reported separately from the current frozen Web inventory gap.',
  },
  policy: {
    doNotCreateFabricatedTerrainFiles: true,
    syntheticPredictionNotWritten: true,
    frozenGapRemainsOpen: true,
    historicalLogsDoNotProveLiveRuntime: true,
  },
};

const r15R17Document = {
  schema: 'gayax.e132.overlay-and-server-terrain.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  residualIds: ['W019-R15', 'W019-R17'],
  status: 'static-evidence-closed-data-gap-preserved',
  staticOnly: true,
  runtimeClaim: false,
  sourceAnchors: {
    splitResolver: sourceAnchors.splitResolver,
    zone420Overlay: sourceAnchors.zone420Overlay,
    reference420: sourceAnchors.reference420,
    terrainFrozen: sourceAnchors.terrainFrozen,
    clientTerrain: sourceAnchors.clientTerrain,
    legacyReadBuffers: sourceAnchors.legacyReadBuffers,
    vmdkExtractFiles: sourceAnchors.vmdkExtractFiles,
    grsDecodeResource: sourceAnchors.grsDecodeResource,
  },
  overlay420: r15Evidence,
  serverTerrain: r17Evidence,
  findings: [
    {
      id: 'E132-R15-F01',
      grade: 'A-static',
      statement:
        'ZoneData 410 (physical index 41, one-based runtime order 47) shadows 420 (physical index 26, runtime order 48) because the same AABB is resolved in ascending runtime order with active-zone filtering.',
    },
    {
      id: 'E132-R15-F02',
      grade: 'A-static',
      statement:
        'Zone 420 remains a server-only 499 overlay/shadow record: it is absent from playable17, WORLDS, the 11-layer 499 runtime composition, portal/spawn/ZPID rows, and frozen Web terrain, while its raw 420 files and scene NIF remain preserved.',
    },
    {
      id: 'E132-R17-F01',
      grade: 'A-static',
      statement:
        'The canonical sparse VMDK yields 53 height and 51 tinfo files by in-memory ext3 extraction; frozen Web inventory has 13 each and lacks both files for active interiors 120, 220, 320 and 520.',
    },
    {
      id: 'E132-R17-F02',
      grade: 'B-algorithm-only',
      statement:
        'ext_tinfo prediction for raw height220/height320 is calibrated byte-exact against tinfo221/tinfo420, but those predicted tinfo buffers are synthetic only and no existing tinfo220/tinfo320 file is claimed.',
    },
    {
      id: 'E132-R17-F03',
      grade: 'B-historical-log-only',
      statement:
        'E116 historical logs report 6,045 tinfo/spawn mismatches confined to 120/220/320/520 and 60 missing-file lines; these remain historical observations, not live runtime claims.',
    },
  ],
};

const zone4Raw = runtimeZoneById.get(4);
const zone4ClientZone = GAYAX_ZONES.find((zone) => String(zone.id) === '4') ?? null;
const sharedAabbDiagnostics = {
  zoneIds: sameAabbGroupFor(122),
  e121ListedZoneIds: sameAabbGroupFor(122).filter((candidate) => candidate >= 120),
  extraRawZone4: {
    presentInZoneData: Boolean(zone4Raw),
    active17: zone4Raw?.active17 ?? false,
    typeMask: zone4Raw?.typeMask ?? null,
    bounds: zone4Raw?.bounds ?? null,
    presentInClientZones: Boolean(zone4ClientZone),
    getZoneResult: getZone('4'),
    canonicalIdentity: buildZoneIdentity('4'),
    aliasEligible: false,
    explanation:
      'ZoneData row 4 shares the 5000x5000 AABB but is an unreferenced type-0 row absent from client zones, WORLDS and active17; E121 listed only 122/202/222/322 while raw table recomputation exposes row 4 for traceability.',
  },
};

const identityMatrixDocument = {
  schema: 'gayax.e132.zone-identity-map-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  residualIds: ['W019-R01', 'W019-R02'],
  status: 'static-identity-closed-runtime-loader-open',
  staticOnly: true,
  runtimeClaim: false,
  sourceAnchors: {
    clientMapSummary: sourceAnchors.clientMapSummary,
    clientMapTobOnly: sourceAnchors.clientMapTobOnly,
    resolveZoneMapSource: sourceAnchors.resolveZoneMapSource,
    runtimeSelection: sourceAnchors.runtimeSelection,
    runtimeLayers: sourceAnchors.runtimeLayers,
    worlds: sourceAnchors.worlds,
    e121: {
      path: 'gayax-web/output/reverse-e121-zone-content-matrix/coverage.json',
      listedIds: [122, 202, 222, 322],
      note: 'prior coverage cross-check only; raw ZoneData recomputation remains authoritative for table rows',
    },
  },
  inputs: {
    clientMapJson: inputArtifacts.clientMapJson,
    infoGrs: inputArtifacts.infoGrs,
    etcGrs: inputArtifacts.etcGrs,
    zoneDataFrm: inputArtifacts.zoneDataFrm,
    zoneDataMyd: inputArtifacts.zoneDataMyd,
    activeZoneList: inputArtifacts.activeZoneList,
    e121Coverage: inputArtifacts.e121Coverage,
    w019Audit: inputArtifacts.w019Audit,
  },
  summary: {
    totalActiveInteriors: identityRows.length,
    tobOnlyCount: tobOnlyRows.length,
    tobOnlyZoneIds: tobOnlyRows.map((row) => Number(row.zoneId)),
    legacyFallbackCount: nullMapRows.length,
    legacyFallbackZoneIds: nullMapRows.map((row) => Number(row.zoneId)),
    allRowsHaveZeroRuntimeLayers: identityRows.every((row) => row.runtimeLayerCount === 0),
    allRowsResolveTerrainFallback: identityRows.every((row) => (
      row.mapPlan.status === 'terrain-fallback'
    )),
    allTobOnlyFilesMatchSummary: tobOnlyRows.every((row) => (
      row.tobFileDiskValidation?.matchesClientMapSummary === true
    )),
  },
  sharedAabbDiagnostics,
  aliasResourceEvidence,
  rows: identityRows,
  priorCoverageBoundary: {
    e121SameAabbListedIds: [122, 202, 222, 322],
    rawSameAabbIds: sameAabbGroupFor(122),
    e121OmissionOfZone4PreservedAsDiagnostic: true,
    reason:
      'The missing-base-map residual concerns active interiors 122/322 and their 222 asset aliases; zone 4 is also reported so the raw AABB census is not silently filtered.',
  },
  policy: {
    preserveTobOnlyStatus: true,
    preserveNullLegacyFallbackFor122And322: true,
    fabricateMissingBaseMaps: false,
    fabricateDirect122Or322Resources: false,
    canonicalAliasTarget: 222,
    loaderCacheSuppressionClaimed: false,
    sceneWiringOwnedByE131: true,
    sceneWiringHandledByE131: true,
    sceneWiringClaimedByE132: false,
    runtimeWiringChanged: false,
  },
  findings: [
    {
      id: 'E132-R01-F01',
      grade: 'A-static',
      statement:
        'All 11 active interiors resolve to zero runtime base-map layers and terrain fallback; nine expose tob-only client summaries and two (122/322) expose null client maps with legacy-fallback selection.',
    },
    {
      id: 'E132-R02-F01',
      grade: 'A-static',
      statement:
        'Zones 122 and 322 share the same 5000x5000 AABB with 202/222 plus unreferenced raw row 4, have no direct /z122 or /z322 resources, and alias to byte-identical /z222.tob and /z222.NIF.',
    },
    {
      id: 'E132-R02-F02',
      grade: 'B-static-boundary',
      statement:
        'The shared AABB is disjoint from each active interior logical parent bounds; raw resources and Web fallback are preserved as asset identity evidence, while E131 owns and handles scene wiring and is neither modified nor re-closed here.',
    },
  ],
};

const r11PriorAuditEvidence = Object.fromEntries(
  ['120->199', '199->120'].map((directionId) => [
    directionId,
    {
      rawProjectedArrivalLocal:
        r11PriorAudit.evidence[directionId].rawProjectedArrivalLocal,
      rawProjectedArrivalInsideTarget:
        r11PriorAudit.evidence[directionId].rawProjectedArrivalInsideTarget,
      triggerBox:
        r11PriorAudit.evidence[directionId].triggerBox,
      triggerBoxClamped:
        r11PriorAudit.evidence[directionId].triggerBoxClamped,
      triggerBoxClampDelta:
        r11PriorAudit.evidence[directionId].triggerBoxClampDelta,
    },
  ]),
);

const zpidGeometryDocument = {
  schema: 'gayax.e132.zpid35-36-geometry.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  residualIds: ['W019-R11'],
  status: 'static-geometry-closed-runtime-arrival-policy-open',
  staticOnly: true,
  runtimeClaim: false,
  sourceAnchors: {
    projectionAudit: sourceAnchors.projectionAudit,
    safeArrival: sourceAnchors.safeArrival,
    projectedArrival: sourceAnchors.projectedArrival,
    legacyReadBuffers: sourceAnchors.legacyReadBuffers,
    worlds: sourceAnchors.worlds,
  },
  inputs: {
    zoningPointFrm: inputArtifacts.zoningPointFrm,
    zoningPointMyd: inputArtifacts.zoningPointMyd,
    zoneDataFrm: inputArtifacts.zoneDataFrm,
    zoneDataMyd: inputArtifacts.zoneDataMyd,
    zoningPointsJson: inputArtifacts.zoningPointsJson,
    worldsSourceSnapshot: sourceSnapshots['gayax-web/src/worlds.js'],
    e89Evidence: inputArtifacts.e89Evidence,
    w019Audit: inputArtifacts.w019Audit,
  },
  rawTable: {
    recordLength: zoningPointTable.recordLength,
    physicalRowCount: zoningPointTable.physicalRowCount,
    activeRows: zoningPointTable.rows.length,
    records: zpidRecords,
  },
  targetZoneBounds: {
    120: zone120Raw.bounds,
    199: zone199Raw.bounds,
  },
  directions: r11Directions,
  projectionComparison: {
    toleranceWorldUnits: PROJECTION_ARCHIVE_TOLERANCE,
    reason:
      'Raw table fields retain float32 storage precision; W019 audit and portal local metadata retain decimal projections rounded through the archive/Web boundary. Exact raw recomputation and prior rounded evidence are both preserved.',
    rawVsPriorW019: {
      '120->199': {
        raw: r11Directions['120->199'].rawProjectedArrivalLocal,
        prior: r11PriorAuditProjection['120->199'],
        delta: {
          x: round(
            r11Directions['120->199'].rawProjectedArrivalLocal.x
              - r11PriorAuditProjection['120->199'].x,
            9,
          ),
          y: round(
            r11Directions['120->199'].rawProjectedArrivalLocal.y
              - r11PriorAuditProjection['120->199'].y,
            9,
          ),
        },
      },
      '199->120': {
        raw: r11Directions['199->120'].rawProjectedArrivalLocal,
        prior: r11PriorAuditProjection['199->120'],
        delta: {
          x: round(
            r11Directions['199->120'].rawProjectedArrivalLocal.x
              - r11PriorAuditProjection['199->120'].x,
            9,
          ),
          y: round(
            r11Directions['199->120'].rawProjectedArrivalLocal.y
              - r11PriorAuditProjection['199->120'].y,
            9,
          ),
        },
      },
    },
    priorW019Evidence: r11PriorAuditEvidence,
  },
  runtimeBoundary: {
    rawTablesMutated: false,
    webPortalMetadataRewritten: false,
    originalServerRuntimeClampProven: false,
    safeArrivalFallbackRuntimeBehaviorProven: false,
    safeArrivalAnchor: sourceAnchors.safeArrival,
    projectedArrivalAnchor: sourceAnchors.projectedArrival,
    runtimeImplementationOwner: 'unassigned',
    runtimeOwner: 'unassigned',
    runtimeOwnershipStatus: 'unassigned-open-runtime-policy',
    runtimeWorkOwnedByW020: false,
    modifiedByE132: false,
  },
  policy: {
    preserveRawTriggerGeometry: true,
    preserveRawArrivalProjection: true,
    preserveClampedWebProjectionMetadata: true,
    requireSafeArrivalWhenRawArrivalOutsideTarget: true,
    mutateOriginalTablesOrRuntime: false,
  },
  findings: [
    {
      id: 'E132-R11-F01',
      grade: 'A-static',
      statement:
        'ZPID 36 (120->199) raw local Y begins at -261 below Zone 120; the current Web projection records a +261 Y minimum clamp but its raw projected arrival remains inside Zone 199.',
    },
    {
      id: 'E132-R11-F02',
      grade: 'A-static',
      statement:
        'ZPID 35 (199->120) needs no trigger-box clamp, but its raw projected arrival is (470.624878, -78.5), 78.5 world units below Zone 120 minimum Y.',
    },
    {
      id: 'E132-R11-F03',
      grade: 'B-projection-boundary',
      statement:
        'W019 rounded values differ from raw table recomputation by less than 0.001 world units; both are retained and no original server clamp or runtime safe-arrival behavior is claimed.',
    },
  ],
};

const contractEntries = [
  {
    residualId: 'W019-R01',
    label: 'active-interior-map-identity',
    locator: {
      outputs: [
        `${outputDirectoryRelative}/zone-identity-map-matrix.json`,
      ],
      anchors: [
        sourceAnchors.clientMapSummary,
        sourceAnchors.resolveZoneMapSource,
        sourceAnchors.runtimeSelection,
        sourceAnchors.runtimeLayers,
      ],
    },
    implementationRequirement:
      'Keep the nine tob-only active interiors (120,121,131,220,221,222,320,321,520) and the two legacy-fallback interiors (122,322) explicit; do not fabricate authored base-map layers or claim terrain fallback is a base-map image.',
    acceptance: {
      activeInteriorCount: 11,
      tobOnlyCount: 9,
      legacyFallbackCount: 2,
      runtimeLayerCount: 0,
      planStatus: 'terrain-fallback',
    },
    residual: {
      staticStatus: 'closed',
      runtimeStatus: 'not-observed',
      note:
        'This is the current Web identity/map-resolution result; original-client runtime cache behavior and future authored-map work remain outside this evidence-only round.',
    },
  },
  {
    residualId: 'W019-R02',
    label: 'zone-122-322-shared-alias-identity',
    locator: {
      outputs: [
        `${outputDirectoryRelative}/zone-identity-map-matrix.json`,
      ],
      anchors: [
        sourceAnchors.clientMapTobOnly,
        sourceAnchors.grsReadFile,
        sourceAnchors.grsDecodeResource,
      ],
    },
    implementationRequirement:
      'Represent 122 and 322 as null client-map identities selecting legacy-fallback, while resolving their shared layout/scene alias to 222 only at the explicitly documented asset boundary. Preserve raw tables and do not fabricate direct z122/z322 resources.',
    acceptance: {
      nullMapZoneIds: [122, 322],
      canonicalAliasZoneId: 222,
      sharedTobEntry: '/z222.tob',
      sharedSceneEntry: '/z222.NIF',
      directEntriesAbsent: ['/z122.tob', '/z322.tob', '/z122.NIF', '/z322.NIF'],
    },
    residual: {
      staticStatus: 'closed',
      runtimeStatus: 'not-observed',
      note:
        'Raw identity and byte hashes are closed; loader/cache suppression remains unobserved, while scene wiring is owned and handled by E131 and is not re-closed here.',
    },
  },
  {
    residualId: 'W019-R11',
    label: 'zpid35-36-geometry-and-arrival',
    locator: {
      outputs: [
        `${outputDirectoryRelative}/zpid35-36-geometry.json`,
      ],
      anchors: [
        sourceAnchors.legacyReadBuffers,
        sourceAnchors.projectionAudit,
        sourceAnchors.safeArrival,
        sourceAnchors.projectedArrival,
      ],
    },
    implementationRequirement:
      'Preserve the raw ZoningPoint and ZoneData geometry and the distinction between trigger-box clamping and projected arrival. Any runtime transition must apply safe-arrival handling when a raw projected arrival lies outside target bounds; do not mutate raw records to hide the anomaly.',
    acceptance: {
      zpids: [35, 36],
      zpid36ClampMinY: 261,
      zpid36RawArrival: { x: 6968.425049, y: 15837.601563 },
      zpid35RawArrival: { x: 470.624878, y: -78.5 },
      zpid35OutsideMinimumYBy: 78.5,
      runtimeOwner: 'unassigned',
      runtimeWorkOwnedByW020: false,
    },
    residual: {
      staticStatus: 'closed',
      runtimeStatus: 'policy-open',
      note:
        'Current static geometry and projection metadata are closed; original server clamp semantics and live safe-arrival behavior require runtime proof and remain open with an unassigned owner.',
    },
  },
  {
    residualId: 'W019-R12',
    label: 'zone-599-selector-y-shift',
    locator: {
      outputs: [
        `${outputDirectoryRelative}/zone599-500grs-integrity.json`,
      ],
      anchors: [
        sourceAnchors.selectorResolver,
        sourceAnchors.zone599Anomaly,
        sourceAnchors.e80NeighborOffsets,
        sourceAnchors.e80SelectorParser,
        sourceAnchors.e80FirstNeighborHit,
        sourceAnchors.e80NeighborCensus,
      ],
    },
    implementationRequirement:
      'Keep raw zones.txt#599 selector rectangle [960,980)x[1006,1026) and corrected ZoneData rectangle [960,980)x[996,1016) side by side, retain the explicit alert, and never silently mutate the raw selector file. Neighbor scan output is candidate slots only and must not be described as guaranteed retained chunks.',
    acceptance: {
      declaredRect: [960, 1006, 980, 1026],
      correctedRect: [960, 996, 980, 1016],
      yShiftChunks: 10,
      correctedCellWins: { 500: 100, 501: 100, 502: 100, 503: 100, 599: 0 },
      neighborQueriesResolving599: 490,
      candidateCoordinates: 60,
      freshStateFirstHit599Count: 0,
    },
    residual: {
      staticStatus: 'closed',
      runtimeStatus: 'loader-retention-open',
      note:
        'The selector anomaly and candidate census are statically closed; 64-slot occupancy, pending-queue interaction and live retention remain unobserved.',
    },
  },
  {
    residualId: 'W019-R13',
    label: 'zone-500-duplicate-alias-integrity',
    locator: {
      outputs: [
        `${outputDirectoryRelative}/zone599-500grs-integrity.json`,
      ],
      anchors: [
        sourceAnchors.grsKeyStream,
        sourceAnchors.grsDecodeResource,
        sourceAnchors.grsReadFile,
      ],
    },
    implementationRequirement:
      'Authenticate and preserve all 700 decoded 500.grs entries, including 200 byte-identical h/t outside-bounds aliases shifted by -900 chunks. Do not rewrite or silently deduplicate the raw archive; expose alias handling as an explicit loader-boundary decision until original overwrite/dedupe/double-slot behavior is proven.',
    acceptance: {
      entryCount: 700,
      kindCounts: { g: 100, h: 200, lay: 100, t: 200, w: 100 },
      hAliasPairs: 100,
      tAliasPairs: 100,
      differingBytes: 0,
    },
    residual: {
      staticStatus: 'closed',
      runtimeStatus: 'loader-policy-open',
      note:
        'Raw archive contents and alias equivalence are proven; original loader overwrite versus dedupe versus double-slot behavior remains open.',
    },
  },
  {
    residualId: 'W019-R15',
    label: 'zone-420-shadow-overlay',
    locator: {
      outputs: [
        `${outputDirectoryRelative}/overlay-and-server-terrain.json`,
      ],
      anchors: [
        sourceAnchors.splitResolver,
        sourceAnchors.zone420Overlay,
        sourceAnchors.reference420,
        sourceAnchors.worlds,
      ],
    },
    implementationRequirement:
      'Preserve Zone 420 as an independent server-only shadow record, not a playable world or 499 layer. Runtime split resolution must use ascending ZoneID plus active17 filtering so 410 shadows 420 across their shared 25,000,000-square-unit AABB; do not silently merge or directly spawn/travel to 420.',
    acceptance: {
      physicalIndex420: 26,
      physicalIndex410: 41,
      runtimeOrderOneBased410: 47,
      runtimeOrderOneBased420: 48,
      runtimeAabbWinner: 410,
      runtimeLayerIds499: [
        400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410,
      ],
      playableOrWorldContains420: false,
    },
    residual: {
      staticStatus: 'closed',
      runtimeStatus: 'live-server-unobserved',
      note:
        'Current Web exclusion and static ordering are closed; live server behavior for the hidden 420 market record is not claimed.',
    },
  },
  {
    residualId: 'W019-R17',
    label: 'missing-server-terrain-data-gap',
    locator: {
      outputs: [
        `${outputDirectoryRelative}/overlay-and-server-terrain.json`,
      ],
      anchors: [
        sourceAnchors.terrainFrozen,
        sourceAnchors.clientTerrain,
        sourceAnchors.legacyReadBuffers,
        sourceAnchors.vmdkExtractFiles,
      ],
    },
    implementationRequirement:
      'Recompute raw terrain directly from the canonical sparse VMDK in memory and cross-check ignored prior snapshots. Keep the frozen Web terrain gap explicit for active interiors 120,220,320,520; report raw 53 height / 51 tinfo files and frozen 13/13 separately. Treat tinfo220/tinfo320 ext_tinfo outputs as algorithm-only synthetic predictions, not existing assets, and report E116 historical logs separately from current inventory.',
    acceptance: {
      rawSource: 'Red Hat Linux.vmdk:/game/newworld/zoned',
      rawVmdkDescriptorSha256:
        '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
      rawHeightCount: 53,
      rawTinfoCount: 51,
      rawHeightAggregateSha256:
        'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f',
      rawTinfoAggregateSha256:
        '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
      frozenHeightCount: 13,
      frozenTinfoCount: 13,
      frozenFilesByteExactAgainstRaw: 26,
      activeMissingIds: [120, 220, 320, 520],
      predictedTinfo220:
        'cb96638f3dfa47f443e6e922010237a9bd5b6ec3ab9ba6a8f42727fdec062546',
      predictedTinfo320:
        'd58201a30b35a60612306667b083ca4dfaf9efa107386fff36188e42c34c3c19',
      historicalMismatchTotal: 6045,
    },
    residual: {
      staticStatus: 'closed',
      runtimeStatus: 'data-gap-open',
      note:
        'The gap is now precisely scoped but remains open: no existing tinfo220/tinfo320 file is created, height120/520 do not exist, and historical logs are not live runtime proof.',
    },
  },
];

const w019LedgerByResidualId = new Map(
  (w019Audit.residualLedger ?? []).map((entry) => [entry.id, entry]),
);
const observedW019LedgerStatuses = Object.fromEntries(
  ISOLATION_BOUNDARY.coveredResiduals.map((residualId) => [
    residualId,
    w019LedgerByResidualId.get(residualId)?.status ?? null,
  ]),
);
assertEqual(
  'contract.w019Ledger.allCoveredRowsPresent',
  Object.values(observedW019LedgerStatuses).every((status) => status !== null),
  true,
);
assertEqual(
  'contract.w019Ledger.noneMarkedClosed',
  Object.values(observedW019LedgerStatuses).every((status) => status !== 'closed'),
  true,
);

const sourceProvenance = {
  repositoryIgnoreContext: [
    {
      pattern: 'Gayax辉煌客户端/',
      rule: '.gitignore:5',
      role: 'canonical client package outside the Git index',
    },
    {
      pattern: 'Gayax辉煌服务端/',
      rule: '.gitignore:6',
      role: 'canonical server package and sparse VMDK outside the Git index',
    },
    {
      pattern: 'gayax-web/imports/',
      rule: '.gitignore:10',
      role: 'ignored frozen imports and derived prior snapshots',
    },
    {
      pattern: 'gayax-web/output/',
      rule: 'gayax-web/.gitignore:6',
      role: 'ignored prior evidence and current E132 output artifacts',
    },
  ],
  canonicalInputs: [
    {
      kind: 'canonical-server-sparse-vmdk',
      path: `${vmdkRepoRelativeDirectory}/${vmdkDescriptorName}`,
      descriptorSha256: rawTerrainInventory.source.descriptorFile.sha256,
      extentCount: rawTerrainInventory.source.extentCount,
      rawTerrainRoot: rawTerrainVmdkRoot,
    },
    {
      kind: 'canonical-client-grs-and-pe32',
      paths: [
        'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
        'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/info.grs',
        'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
        'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/500.grs',
      ],
    },
    {
      kind: 'canonical-mysql-frm-myd-tables',
      paths: [
        'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
        'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
        'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
        'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
      ],
      note:
        'These ignored files are prior byte extracts of numbered MySQL source tables and are hashed as immutable inputs for this evidence run.',
    },
  ],
  currentRecomputation: {
    rawTerrain: {
      extractor: sourceAnchors.vmdkExtractFiles,
      method: 'in-memory sparse-VMDK and ext3 traversal; no temporary raw directory',
      directoryInode: rawTerrainInventory.directory.inode,
      extractedFileCount: rawTerrainInventory.terrainFileCount,
      extractedBytes: rawTerrainInventory.totalBytes,
    },
    grs:
      'Current verifier invokes readGrsFile, createKeyStream, and decodeGrsResource directly on canonical client GRS packages.',
    mysql:
      'Current verifier parses canonical FRM/MYD buffers directly and preserves per-record hashes.',
  },
  ignoredPriorSnapshots: [
    {
      path: 'gayax-web/imports/gayax-server/zoned',
      role: 'ignored frozen derived terrain snapshot',
      crossCheck: '26/26 frozen files are byte-exact members of the current VMDK extraction',
    },
    {
      path: 'gayax-web/imports/gayax-terrain.json',
      role: 'ignored derived Web terrain metadata snapshot',
      crossCheck: 'consumed and compared against current frozen inventory',
    },
    {
      path: 'gayax-web/output/reverse-e103-zone599-water/tinfo-water-contract.json',
      role: 'ignored prior terrain-contract snapshot',
      crossCheck: 'counts, IDs, missing sets, aggregate hashes, and predictions match current VMDK recomputation',
    },
    {
      path: 'gayax-web/output/reverse-e116-world-runtime/dynamic-type4-water-contract.json',
      role: 'ignored prior dynamic inventory snapshot',
      crossCheck: '104/104 raw file names, byte lengths, and SHA-256 values match current VMDK recomputation',
    },
    {
      path: 'gayax-web/output/forward-rf-w019-map-fidelity/map-fidelity-audit.json',
      role: 'ignored prior current-snapshot audit',
      crossCheck: 'residual context and rounded projections are cross-checked without replacing raw recomputation',
    },
  ],
  generationOrder: [
    '1. Read canonical raw sources: sparse VMDK, client GRS/PE32 packages, MySQL FRM/MYD tables, and current source snapshots.',
    '2. Recompute in memory: traverse the VMDK ext3 root, extract all 104 raw terrain files, decode GRS archives, and parse table rows.',
    '3. Cross-check ignored prior imports and derived snapshots, including frozen terrain, gayax-terrain.json, E103/E116, and W019 evidence.',
    '4. Emit the E132 exact-set artifacts, then verify byte-exact readback against the manifest.',
  ],
};

const implementationContractDocument = {
  schema: 'gayax.e132.implementation-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  title: ROUND.title,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  provenance: sourceProvenance,
  ledgerStatusEffect: {
    appliesTo: 'closureMatrix',
    effect: 'none',
    w019OpenStatusUnchanged: true,
    observedW019LedgerStatuses,
    note:
      'Each closureMatrix row records only a static sub-gate; none closes, downgrades, or edits a W019 residual ledger row.',
  },
  contractScope: {
    coveredResiduals: [...ISOLATION_BOUNDARY.coveredResiduals],
    explicitlyExcluded: ISOLATION_BOUNDARY.explicitlyExcluded,
    evidenceOnly: true,
    runtimeSourceModified: false,
  },
  evidenceLayers: [
    {
      grade: 'A',
      name: 'static-original-and-table-evidence',
      covers: [
        'canonical ZoneData / ZoningPoint MYD+FRM rows and SHA-256 per record',
        'real readGrsFile / decodeGrsResource parsing of info.grs, etc.grs and 500.grs',
        'raw zones.txt GBK selector rows plus sparse-VMDK recomputation and frozen-terrain cross-check',
        'canonical sparse VMDK descriptor, extent headers, ext3 directory traversal, and per-file inode metadata',
        'current Web source anchors and bounded read-only recomputation',
      ],
      runtimeClaim: false,
    },
    {
      grade: 'B',
      name: 'web-adaptation-algorithm-boundary',
      covers: [
        'current Web map projection and terrain fallback metadata',
        'calibrated ext_tinfo algorithm predictions',
        'rounded archive projection metadata retained separately from exact raw-table recomputation',
      ],
      runtimeClaim: false,
    },
    {
      grade: 'C',
      name: 'runtime-unobserved-or-policy-open',
      covers: [
        'original loader duplicate-alias and neighbor-slot retention behavior',
        'live safe-arrival and server clamp execution',
        'live server gameplay of shadow Zone 420 and missing terrain behavior',
      ],
      runtimeClaim: false,
    },
    {
      grade: 'D',
      name: 'excluded-from-this-round',
      covers: [
        'W019-R14 DDS/PNG cutover (unassigned; pending positive map-rendering task)',
        'E131 scene wiring, transforms and grounding (owned and handled by E131)',
        'RF-W020 runtime portal/travel implementation (prior context only; no W019 ownership transfer)',
      ],
      runtimeClaim: false,
    },
  ],
  contracts: contractEntries,
  closureMatrix: contractEntries.map((entry) => ({
    residualId: entry.residualId,
    label: entry.label,
    staticEvidence: entry.residual.staticStatus,
    runtimeBoundary: entry.residual.runtimeStatus,
    note: entry.residual.note,
    ledgerStatusEffect: 'none',
    doesNotChangeW019OpenStatus: true,
  })),
  runtimeGapsPreserved: [
    {
      id: 'E132-C01',
      scope: 'W019-R02',
      question:
        'Does any original loader/cache path resolve direct 122/322 resources or only the shared 222 alias?',
      status: 'open-outside-static-asset-evidence',
    },
    {
      id: 'E132-C02',
      scope: 'W019-R11',
      question:
        'What exact original-server clamp and Web/runtime safe-arrival coordinates execute for 199->120?',
      status: 'open-runtime-policy',
    },
    {
      id: 'E132-C03',
      scope: 'W019-R12',
      question:
        'Which of the 60 candidate Zone 599 neighbor slots survive real 64-slot occupancy and pending-queue processing?',
      status: 'open-loader-runtime',
    },
    {
      id: 'E132-C04',
      scope: 'W019-R13',
      question:
        'Does the original 500.grs loader overwrite, deduplicate, or double-slot the 200 identical h/t aliases?',
      status: 'open-loader-runtime',
    },
    {
      id: 'E132-C05',
      scope: 'W019-R15',
      question:
        'Does live server logic ever instantiate or expose the server-only 420 shadow record beyond the proven hidden record state?',
      status: 'open-live-server',
    },
    {
      id: 'E132-C06',
      scope: 'W019-R17',
      question:
        'When and how will real terrain assets be sourced for 120/220/320/520?',
      status: 'open-data-gap',
    },
  ],
  excludedWork: {
    W019_R14: {
      owner: 'unassigned',
      task: 'pending-positive-map-rendering-task',
      status: 'excluded-not-transferred',
      note:
        'DDS/PNG cutover is excluded from E132 and remains unassigned pending a positive map-rendering task; no DDS/PNG assets, renderer switching, or adoption work were modified.',
    },
    E131:
      'Scene wiring, transforms and grounding are owned and handled by E131; E132 neither modifies nor re-closes them.',
    RF_W020: {
      status: 'prior-context-not-modified',
      assignedW019Residuals: [],
      note:
        'Existing RF-W020 portal/travel work is prior context only and was not modified; RF-W020 has not been assigned W019-R11 runtime work or W019-R14 cutover.',
    },
  },
  isolationBoundary: ISOLATION_BOUNDARY,
  readonlyBoundary: READONLY_BOUNDARY,
  reproduction: {
    writeCommand:
      'node gayax-web/scripts/verify-e132-zone-identity-geometry-residuals.mjs --write',
    readbackCommand:
      'node gayax-web/scripts/verify-e132-zone-identity-geometry-residuals.mjs',
    expectedFiles: OUTPUT_NAMES,
    selfExcluded: 'manifest.json',
    deterministicStdout: true,
  },
};

assertEqual(
  'matrix.policy.sceneWiringOwnedByE131',
  identityMatrixDocument.policy.sceneWiringOwnedByE131,
  true,
);
assertEqual(
  'matrix.policy.sceneWiringHandledByE131',
  identityMatrixDocument.policy.sceneWiringHandledByE131,
  true,
);
assertEqual(
  'matrix.policy.sceneWiringClaimedByE132',
  identityMatrixDocument.policy.sceneWiringClaimedByE132,
  false,
);
assertEqual(
  'r11.document.runtimeImplementationOwner',
  zpidGeometryDocument.runtimeBoundary.runtimeImplementationOwner,
  'unassigned',
);
assertEqual(
  'r11.document.runtimeOwner',
  zpidGeometryDocument.runtimeBoundary.runtimeOwner,
  'unassigned',
);
assertEqual(
  'r11.document.runtimeWorkOwnedByW020',
  zpidGeometryDocument.runtimeBoundary.runtimeWorkOwnedByW020,
  false,
);
assertEqual(
  'isolation.W019-R14.owner',
  ISOLATION_BOUNDARY.explicitlyExcluded['W019-R14'].owner,
  'unassigned',
);
assertEqual(
  'contract.excludedWork.W019-R14.owner',
  implementationContractDocument.excludedWork.W019_R14.owner,
  'unassigned',
);
assertEqual(
  'contract.excludedWork.W019-R14.task',
  implementationContractDocument.excludedWork.W019_R14.task,
  'pending-positive-map-rendering-task',
);
assertEqual(
  'contract.excludedWork.RF-W020.assignedCount',
  implementationContractDocument.excludedWork.RF_W020.assignedW019Residuals.length,
  0,
);
assertEqual(
  'contract.closureMatrix.ledgerStatusEffectAllNone',
  implementationContractDocument.closureMatrix.every((entry) => (
    entry.ledgerStatusEffect === 'none'
  )),
  true,
);
assertEqual(
  'contract.closureMatrix.w019OpenStatusUnchangedAll',
  implementationContractDocument.closureMatrix.every((entry) => (
    entry.doesNotChangeW019OpenStatus === true
  )),
  true,
);
assertEqual(
  'contract.ledgerStatusEffect.effect',
  implementationContractDocument.ledgerStatusEffect.effect,
  'none',
);
assertEqual(
  'contract.ledgerStatusEffect.w019OpenStatusUnchanged',
  implementationContractDocument.ledgerStatusEffect.w019OpenStatusUnchanged,
  true,
);
assertEqual(
  'provenance.generationOrder.count',
  implementationContractDocument.provenance.generationOrder.length,
  4,
);

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
if (
  beforeEvidenceAssertions.failed !== 0
  || beforeEvidenceAssertions.total !== beforeEvidenceAssertions.uniqueIds
) {
  throw new Error(
    `assertions failed before evidence: ${stableJson(beforeEvidenceAssertions)}`,
  );
}

const counts = {
  residualsCovered: ISOLATION_BOUNDARY.coveredResiduals.length,
  inputs: Object.keys(inputArtifacts).length,
  workspaceSourceSnapshots: Object.keys(sourceSnapshots).length,
  assertions: beforeEvidenceAssertions.total,
  activeInteriors: identityRows.length,
  tobOnlyInteriors: tobOnlyRows.length,
  legacyFallbackInteriors: nullMapRows.length,
  zpidDirections: Object.keys(r11Directions).length,
  selectorRows: selectorRecords.length,
  zone599NeighborQueriesResolving599: neighborQueriesResolving599,
  zone599CandidateCoordinates: unique599TargetCoords.size,
  zone599CurrentChunksTouching: currentChunksTouching599.size,
  zone500Entries: zone500Index.entries.length,
  zone500AliasPairs:
    zone500AliasLayers.h.identicalPairs + zone500AliasLayers.t.identicalPairs,
  rawTerrainFiles: rawTerrainInventory.terrainFileCount,
  frozenTerrainFiles: frozenTerrainInventory.terrainFileCount,
  activeMissingFrozenTerrain: webMissingActiveTerrainIds.length,
};

const detailedArtifacts = {
  zoneIdentityMapMatrix:
    `${outputDirectoryRelative}/zone-identity-map-matrix.json`,
  zpid3536Geometry:
    `${outputDirectoryRelative}/zpid35-36-geometry.json`,
  zone599500grsIntegrity:
    `${outputDirectoryRelative}/zone599-500grs-integrity.json`,
  overlayAndServerTerrain:
    `${outputDirectoryRelative}/overlay-and-server-terrain.json`,
  implementationContract:
    `${outputDirectoryRelative}/implementation-contract.json`,
};

const evidenceDocument = {
  schema: 'gayax.e132.zone-identity-geometry-residuals-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  liveLoaderClaim: false,
  liveServerClaim: false,
  noNewBrowserObservation: true,
  evidenceLayers: implementationContractDocument.evidenceLayers,
  isolationBoundary: ISOLATION_BOUNDARY,
  readonlyBoundary: READONLY_BOUNDARY,
  provenance: implementationContractDocument.provenance,
  inputs: inputArtifacts,
  workspaceInputs: sourceSnapshots,
  sourceAnchors,
  archiveMetadata: {
    zoneData: {
      recordLength: zoneDataTable.recordLength,
      physicalRowCount: zoneDataTable.physicalRowCount,
      activeRows: zoneDataTable.rows.length,
      activeZoneIds,
      activeZoneListRawTokens: activeZoneTokens,
    },
    zoningPoint: {
      recordLength: zoningPointTable.recordLength,
      physicalRowCount: zoningPointTable.physicalRowCount,
      activeRows: zoningPointTable.rows.length,
      uniqueZpids: zoningById.size,
    },
    infoGrs: {
      package: inputArtifacts.infoGrs,
      root: infoIndex.root,
      entryCount: infoIndex.entries.length,
      dataLength: infoIndex.dataLength,
      rootHashHex: infoIndex.rootHash.toString('hex'),
    },
    etcGrs: {
      package: inputArtifacts.etcGrs,
      root: etcIndex.root,
      entryCount: etcIndex.entries.length,
      dataLength: etcIndex.dataLength,
      rootHashHex: etcIndex.rootHash.toString('hex'),
    },
    zone500Grs: r13Evidence.archive,
  },
  residualEvidence: {
    zoneIdentityMapMatrix: {
      path: detailedArtifacts.zoneIdentityMapMatrix,
      summary: identityMatrixDocument.summary,
      sharedAabbDiagnostics,
      aliasResourceEvidence,
      findings: identityMatrixDocument.findings,
    },
    zpid3536Geometry: {
      path: detailedArtifacts.zpid3536Geometry,
      rawZpidRecords: zpidRecords,
      directions: r11Directions,
      projectionComparison: zpidGeometryDocument.projectionComparison,
      runtimeBoundary: zpidGeometryDocument.runtimeBoundary,
      findings: zpidGeometryDocument.findings,
    },
    zone599500grsIntegrity: {
      path: detailedArtifacts.zone599500grsIntegrity,
      zone599Anomaly: r12Evidence.anomaly,
      zone599NeighborSummary: {
        offsetCount: r12Evidence.neighborScan.offsetCount,
        queriesResolving599: r12Evidence.neighborScan.queriesResolving599,
        currentChunksTouching599:
          r12Evidence.neighborScan.currentChunksTouching599,
        uniqueCandidateTargetCoords:
          r12Evidence.neighborScan.uniqueCandidateTargetCoords,
        freshStateFirstHitByZone:
          r12Evidence.neighborScan.freshStateFirstHitByZone,
        freshStateFirstHit599Count:
          r12Evidence.neighborScan.freshStateFirstHit599Count,
        slotInterpretation: r12Evidence.neighborScan.slotInterpretation,
      },
      zone500Archive: r13Evidence.archive,
      zone500KindCounts: r13Evidence.kindCounts,
      zone500KindAggregates: r13Evidence.kindAggregates,
      zone500AliasLayers: r13Evidence.aliasLayers,
      policy: r13Evidence.policy,
      findings: r12R13Document.findings,
    },
    overlayAndServerTerrain: {
      path: detailedArtifacts.overlayAndServerTerrain,
      overlay420: {
        sharedBounds: r15Evidence.sharedBounds,
        orderingAndArea: r15Evidence.orderingAndArea,
        zone499Isolation: r15Evidence.zone499Isolation,
        rawResources: r15Evidence.zone420.rawResources,
        frozenResources: r15Evidence.zone420.frozenResources,
        gameplayRows: r15Evidence.zone420.gameplayRows,
        policy: r15Evidence.policy,
      },
      serverTerrain: {
        rawInventory: rawTerrainInventory,
        frozenInventory: frozenTerrainInventory,
        webTerrainMetadata: r17Evidence.webTerrainMetadata,
        rawMissing: r17Evidence.rawMissing,
        syntheticPredictions: r17Evidence.syntheticPredictions,
        calibration: r17Evidence.calibration,
        serverMissingTinfoBehavior: r17Evidence.serverMissingTinfoBehavior,
        historicalLogEvidence: r17Evidence.historicalLogEvidence,
        policy: r17Evidence.policy,
      },
      findings: r15R17Document.findings,
    },
    implementationContract: {
      path: detailedArtifacts.implementationContract,
      closureMatrix: implementationContractDocument.closureMatrix,
      runtimeGapsPreserved: implementationContractDocument.runtimeGapsPreserved,
      excludedWork: implementationContractDocument.excludedWork,
    },
  },
  detailedArtifacts,
  findings: [
    ...identityMatrixDocument.findings,
    ...zpidGeometryDocument.findings,
    ...r12R13Document.findings,
    ...r15R17Document.findings,
  ],
  residualRisks: implementationContractDocument.runtimeGapsPreserved,
  implementationRequirements: contractEntries.map((entry) => ({
    residualId: entry.residualId,
    requirement: entry.implementationRequirement,
    acceptance: entry.acceptance,
  })),
  assertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts,
  },
};

if (evidenceDocument.summary.total !== beforeEvidenceAssertions.total) {
  throw new Error('evidence assertion summary mismatch');
}

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  const lines = text.endsWith('\n')
    ? text.split('\n').length - 1
    : text.split('\n').length;
  return {
    buffer,
    bytes: buffer.length,
    lines,
    sha256: sha256(buffer),
  };
}

function manifestEntry(relativePath, text) {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
}

const zoneIdentityMapMatrixText = stableJson(identityMatrixDocument);
const zpid3536GeometryText = stableJson(zpidGeometryDocument);
const zone599500grsIntegrityText = stableJson(r12R13Document);
const overlayAndServerTerrainText = stableJson(r15R17Document);
const implementationContractText = stableJson(implementationContractDocument);
const evidenceText = stableJson(evidenceDocument);
const computedTexts = new Map([
  ['evidence.json', evidenceText],
  ['implementation-contract.json', implementationContractText],
  ['overlay-and-server-terrain.json', overlayAndServerTerrainText],
  ['zone-identity-map-matrix.json', zoneIdentityMapMatrixText],
  ['zone599-500grs-integrity.json', zone599500grsIntegrityText],
  ['zpid35-36-geometry.json', zpid3536GeometryText],
]);

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptTextForIdentity = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: scriptTextForIdentity.endsWith('\n')
    ? scriptTextForIdentity.split('\n').length - 1
    : scriptTextForIdentity.split('\n').length,
  sha256: sha256(scriptBuffer),
};

const manifestDocument = {
  schema: 'gayax.e132.zone-identity-geometry-residuals-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e132-zone-identity-geometry-residuals-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  provenance: implementationContractDocument.provenance,
  inputs: inputArtifacts,
  workspaceInputs: sourceSnapshots,
  outputs: {
    evidence: manifestEntry(
      `${outputDirectoryRelative}/evidence.json`,
      evidenceText,
    ),
    implementationContract: manifestEntry(
      `${outputDirectoryRelative}/implementation-contract.json`,
      implementationContractText,
    ),
    overlayAndServerTerrain: manifestEntry(
      `${outputDirectoryRelative}/overlay-and-server-terrain.json`,
      overlayAndServerTerrainText,
    ),
    zoneIdentityMapMatrix: manifestEntry(
      `${outputDirectoryRelative}/zone-identity-map-matrix.json`,
      zoneIdentityMapMatrixText,
    ),
    zone599500grsIntegrity: manifestEntry(
      `${outputDirectoryRelative}/zone599-500grs-integrity.json`,
      zone599500grsIntegrityText,
    ),
    zpid3536Geometry: manifestEntry(
      `${outputDirectoryRelative}/zpid35-36-geometry.json`,
      zpid3536GeometryText,
    ),
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary: READONLY_BOUNDARY,
  isolationBoundary: ISOLATION_BOUNDARY,
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
if (evidenceText.includes(manifestHash)) {
  throw new Error('evidence.json unexpectedly contains the manifest hash');
}
computedTexts.set('manifest.json', manifestText);

const textNames = [...computedTexts.keys()].sort();
if (
  textNames.length !== OUTPUT_NAMES.length
  || !textNames.every((name, index) => name === declaredOutputNames[index])
) {
  throw new Error(
    `output file set mismatch: ${JSON.stringify({ textNames, OUTPUT_NAMES }, null, 2)}`,
  );
}

function inspectOutputDirectory() {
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
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const dirents = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  const entries = dirents.map((entry) => entry.name);
  const unexpectedEntries = dirents
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = dirents
    .filter((entry) => (
      OUTPUT_NAMES.includes(entry.name)
      && (entry.isSymbolicLink() || !entry.isFile())
    ))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const missingExpectedEntries = OUTPUT_NAMES.filter((name) => !entries.includes(name));
  return {
    exists: true,
    directoryError: null,
    entries,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

const beforeWrite = inspectOutputDirectory();
if (
  beforeWrite.directoryError !== null
  || beforeWrite.unexpectedEntries.length !== 0
  || beforeWrite.expectedNonRegularEntries.length !== 0
) {
  throw new Error(
    `pre-write output shape violation: ${JSON.stringify(beforeWrite, null, 2)}`,
  );
}

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, fileName),
      computedTexts.get(fileName),
      { encoding: 'utf8' },
    );
  }
} else if (!beforeWrite.exists) {
  throw new Error(`output directory does not exist for readback: ${outputDirectory}`);
}

const afterWrite = inspectOutputDirectory();
const readbackMismatches = [];
const blockedEntries = new Set(
  afterWrite.expectedNonRegularEntries.map((entry) => entry.name),
);
for (const fileName of OUTPUT_NAMES) {
  const targetPath = path.join(outputDirectory, fileName);
  if (blockedEntries.has(fileName)) {
    readbackMismatches.push({
      entry: fileName,
      reason: 'non-regular-file-or-symlink',
    });
    continue;
  }
  if (!afterWrite.exists || afterWrite.missingExpectedEntries.includes(fileName)) {
    readbackMismatches.push({ entry: fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = Buffer.from(computedTexts.get(fileName), 'utf8');
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      entry: fileName,
      reason: onDisk.length === expected.length ? 'byte-mismatch' : 'length-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const shapeViolation =
  afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || !afterWrite.exists
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0;
if (
  shapeViolation
  || finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
  || finalAssertionSummary.total !== beforeEvidenceAssertions.total
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: finalAssertionSummary,
        readback: {
          directory: afterWrite,
          mismatches: readbackMismatches,
        },
      },
      null,
      2,
    ),
  );
}

const outputIdentity = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => {
    const identity = identityForText(computedTexts.get(fileName));
    return [
      fileName,
      {
        bytes: identity.bytes,
        lines: identity.lines,
        sha256: identity.sha256,
      },
    ];
  }),
);

const result = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  assertions: finalAssertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries: afterWrite.unexpectedEntries,
    expectedNonRegularEntries: afterWrite.expectedNonRegularEntries,
    missingExpectedEntries: afterWrite.missingExpectedEntries,
  },
  script: scriptIdentity,
  files: outputIdentity,
  counts,
};

process.stdout.write(`${stableJson(result)}`);
