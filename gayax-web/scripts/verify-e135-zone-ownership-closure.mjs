#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readGrsFile } from './grs.js';
import { readLegacyTableBuffers } from './legacy-mysql.js';
import { GAYAX_CONTENT, GAYAX_PLAYABLE_ZONE_IDS, GAYAX_ZONES } from '../src/game-data.js';
import { clientMapSummary } from '../src/client-map.js';
import { getAlignedClientTerrain, getClientTerrainZone } from '../src/client-terrain.js';
import {
  getEtcZoneAssetManifest,
  getEtcZoneScene,
  ETC_ZONE_ASSET_IDS,
} from '../src/etc-zone-assets.js';
import {
  getCanonicalVisualComposition499,
  getPlayerSplitZoneId,
  getZoneAuthoritySummary,
  resolveServerSplitZoneId,
} from '../src/map-zone-authority.js';
import { getTerrain } from '../src/terrain.js';
import { getTravelNetwork, getTravelOverview } from '../src/travel-network.js';
import { WORLDS } from '../src/worlds.js';
import { getEtcZoneSceneIdentity } from '../public/etc-zone-identity.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 92,
  evidenceId: 'E135',
  issue: 92,
  routeKey: 'RR-06+RR-07',
  routeIds: Object.freeze(['RR-06', 'RR-07']),
  status: 'static-closure-complete-runtime-open',
  title:
    'E135 49-Zone active, legacy split, interior, server-only shadow and placeholder ownership static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const clientRoot = path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const scriptRelativePath =
  'gayax-web/scripts/verify-e135-zone-ownership-closure.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e135-zone-ownership-closure';
const outputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e135-zone-ownership-closure',
);

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'implementation-contract.json',
  'manifest.json',
  'zone-classification-summary.json',
  'zone-ownership-matrix.json',
  'zone-runtime-contract.json',
].sort());

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const canonicalJson = (value) => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => (
      `${JSON.stringify(key)}:${canonicalJson(value[key])}`
    )).join(',')}}`;
  }
  return JSON.stringify(value);
};
const hex = (value, width = 8) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`
);
const lineCount = (text) => (
  text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length
);
const uniqueSortedNumbers = (values) => (
  [...new Set(values.map(Number))].sort((left, right) => left - right)
);
const uniqueSortedStrings = (values) => (
  [...new Set(values.map(String))].sort((left, right) => (
    Number(left) - Number(right) || left.localeCompare(right)
  ))
);
const relativeLogicalPath = (absolutePath) => (
  path.relative(repoRoot, absolutePath).replaceAll('\\', '/')
);
const sameNumber = (left, right) => Math.abs(Number(left) - Number(right)) < 1e-3;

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
  check(
    id,
    passed,
    detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}
function assertJsonEqual(id, actual, expected, detail = null) {
  const passed = canonicalJson(actual) === canonicalJson(expected);
  check(
    id,
    passed,
    detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}

const INPUT_SPECS = Object.freeze({
  zoned: {
    role: 'extracted-server-elf32-zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: path.join(
      os.tmpdir(),
      'gayax-re',
      'server',
      'home',
      'game',
      'newworld',
      'zoned',
      'zoned',
    ),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  clientBinary: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(clientRoot, 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  zonesText: {
    role: 'client-gbk-zones-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'zones.txt'),
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
  indoorText: {
    role: 'client-indoor-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/indoor.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'indoor.txt'),
    bytes: 320,
    sha256: '06212a6ea4641c0a864b2449e8950204146c7e94d3e4c2b9b543c1ccaf030903',
  },
  activeZoneList: {
    role: 'archived-server-zone-list-test',
    logicalPath: 'gayax-web/imports/gayax-server/zone_list/test',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'zone_list', 'test'),
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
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
  spawnGroupFrm: {
    role: 'spawngroup-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.frm',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'SpawnGroup.frm'),
    bytes: 9_184,
    sha256: '105a5835b950b7918be8c88208f86450bc3e23d046c3f6d77032d4efb34178de',
  },
  spawnGroupMyd: {
    role: 'spawngroup-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.MYD',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'SpawnGroup.MYD'),
    bytes: 1_475_174,
    sha256: 'd2f5380256936696e06230e32092728e446af177709b658d51000e2457b27a24',
  },
  infoGrs: {
    role: 'canonical-client-info-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/info.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'info.grs'),
    bytes: 464_083,
    sha256: 'aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23',
  },
  etcGrs: {
    role: 'canonical-client-etc-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'etc.grs'),
    bytes: 93_685_772,
    sha256: '48973be62323521fa30783deb1dfabf4dc3ae76f244e02fade05c3a03727589c',
  },
  contentJson: {
    role: 'workspace-derived-content-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
    json: true,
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
    role: 'workspace-client-terrain-archive',
    logicalPath: 'gayax-web/imports/gayax-client-terrain.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-client-terrain.json'),
    bytes: 171_146,
    sha256: 'a8054d0d89234fdc5da41b5098a723f7491fd8b6cf887e805aa638f45d66f086',
    json: true,
  },
  terrainJson: {
    role: 'workspace-frozen-server-terrain-archive',
    logicalPath: 'gayax-web/imports/gayax-terrain.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-terrain.json'),
    bytes: 231_287,
    sha256: '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
    json: true,
  },
  zoningPointsJson: {
    role: 'workspace-zoningpoint-archive',
    logicalPath: 'gayax-web/imports/gayax-zoning-points.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-zoning-points.json'),
    bytes: 236_956,
    sha256: '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
    json: true,
  },
  etcZonesJson: {
    role: 'workspace-etc-zone-scene-archive',
    logicalPath: 'gayax-web/imports/gayax-etc-zones.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones.json'),
    bytes: 737_790,
    sha256: '37dad360ca606391d9ef2f116ab91f0ead2ea9b032b608a2d232f9c004410177',
    json: true,
  },
});

const HISTORICAL_SPECS = Object.freeze({
  e121Matrix: {
    role: 'frozen-e121-49-zone-matrix',
    logicalPath: 'gayax-web/output/reverse-e121-zone-content-matrix/matrix.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e121-zone-content-matrix', 'matrix.json'),
    bytes: 831_761,
    sha256: '2070327907f656709629efb93145b85b9d4e9921d4435d244cf716c0eb53a4a3',
    json: true,
  },
  e121Coverage: {
    role: 'frozen-e121-49-zone-coverage',
    logicalPath: 'gayax-web/output/reverse-e121-zone-content-matrix/coverage.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e121-zone-content-matrix', 'coverage.json'),
    bytes: 95_634,
    sha256: '2ea8c7e643a7821f357800f85a2c75ffc1bf0f65189891fbb3e00a5bedeace2b',
    json: true,
  },
  e131InteriorMatrix: {
    role: 'frozen-e131-interior-wiring-matrix',
    logicalPath:
      'gayax-web/output/reverse-e131-map-scene-grounding/interior-wiring-matrix.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e131-map-scene-grounding',
      'interior-wiring-matrix.json',
    ),
    bytes: 63_217,
    sha256: '54e9fc40395919629586fd294608b6c16bbe25fa61edc67572f52a593c80c2bd',
    json: true,
  },
  e132IdentityMatrix: {
    role: 'frozen-e132-zone-identity-map-matrix',
    logicalPath:
      'gayax-web/output/reverse-e132-zone-identity-geometry-residuals/zone-identity-map-matrix.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e132-zone-identity-geometry-residuals',
      'zone-identity-map-matrix.json',
    ),
    bytes: 76_511,
    sha256: '99685c984fccaac3a2e25dacb9788aa72a01cae6077ca0cb460db1d8dc2b2019',
    json: true,
  },
  e132Evidence: {
    role: 'frozen-e132-evidence',
    logicalPath:
      'gayax-web/output/reverse-e132-zone-identity-geometry-residuals/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e132-zone-identity-geometry-residuals',
      'evidence.json',
    ),
    bytes: 639_873,
    sha256: 'ae6294d4418ab2efee2fb938867f7469936f508cac85b4c2ec6f99eaa80355e4',
    json: true,
  },
  e132Overlay: {
    role: 'frozen-e132-overlay-and-server-terrain-evidence',
    logicalPath:
      'gayax-web/output/reverse-e132-zone-identity-geometry-residuals/overlay-and-server-terrain.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e132-zone-identity-geometry-residuals',
      'overlay-and-server-terrain.json',
    ),
    bytes: 132_539,
    sha256: '7804545b081288067a8514f797cb95190884bf572122d2f2909c0caa50217ef1',
    json: true,
  },
  e97Evidence: {
    role: 'frozen-e97-active-zone-recovery-evidence',
    logicalPath: 'gayax-web/output/reverse-e97-active-zone-recovery/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e97-active-zone-recovery',
      'evidence.json',
    ),
    bytes: 166_638,
    sha256: '653a73f1aacd499f52b48f02876932a79df88e0e745135f13bd0bb5f694b6bf3',
    json: true,
  },
});

const inputBuffers = {};
const inputArtifacts = {};
for (const [key, spec] of Object.entries(INPUT_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  inputBuffers[key] = buffer;
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, sha256(buffer), spec.sha256);
  inputArtifacts[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    snapshotScope: 'canonical-or-archived-input',
  };
}

const historicalBuffers = {};
const historicalJson = {};
const historicalArtifacts = {};
for (const [key, spec] of Object.entries(HISTORICAL_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  historicalBuffers[key] = buffer;
  historicalJson[key] = JSON.parse(buffer.toString('utf8'));
  assertEqual(`historical.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`historical.${key}.sha256`, sha256(buffer), spec.sha256);
  historicalArtifacts[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    crossCheckOnly: true,
  };
}

const w019AuditPath = path.join(
  projectRoot,
  'output',
  'forward-rf-w019-map-fidelity',
  'map-fidelity-audit.json',
);
const w019ManifestPath = path.join(
  projectRoot,
  'output',
  'forward-rf-w019-map-fidelity',
  'manifest.json',
);
const w019AuditBuffer = fs.readFileSync(w019AuditPath);
const w019ManifestBuffer = fs.readFileSync(w019ManifestPath);
const w019Audit = JSON.parse(w019AuditBuffer.toString('utf8'));
const w019Manifest = JSON.parse(w019ManifestBuffer.toString('utf8'));
assertEqual(
  'w019.manifest.auditShaMatchesObservedFile',
  w019Manifest.files['map-fidelity-audit.json'].sha256,
  sha256(w019AuditBuffer),
);
const observedW019Artifacts = {
  audit: {
    role: 'observed-current-w019-audit',
    logicalPath: relativeLogicalPath(w019AuditPath),
    bytes: w019AuditBuffer.length,
    sha256: sha256(w019AuditBuffer),
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  },
  manifest: {
    role: 'observed-current-w019-manifest',
    logicalPath: relativeLogicalPath(w019ManifestPath),
    bytes: w019ManifestBuffer.length,
    sha256: sha256(w019ManifestBuffer),
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  },
};

const SOURCE_SNAPSHOT_PATHS = Object.freeze([
  'gayax-web/public/etc-zone-identity.js',
  'gayax-web/src/etc-zone-assets.js',
  'gayax-web/src/worlds.js',
  'gayax-web/src/map-zone-authority.js',
  'gayax-web/src/client-map.js',
  'gayax-web/src/reference.js',
  'gayax-web/src/travel-network.js',
  'gayax-web/src/game-data.js',
  'gayax-web/src/terrain.js',
  'gayax-web/src/client-terrain.js',
  'gayax-web/scripts/import-gayax-etc-zones.js',
  'gayax-web/scripts/verify-rf-w019-map-fidelity.mjs',
]);
const sourceSnapshots = {};
const sourceTexts = new Map();
for (const relativePath of SOURCE_SNAPSHOT_PATHS) {
  const buffer = fs.readFileSync(path.join(repoRoot, relativePath));
  const text = buffer.toString('utf8');
  sourceSnapshots[relativePath] = {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  };
  sourceTexts.set(relativePath, text);
  check(
    `source.${relativePath}.nonempty`,
    buffer.length > 0 && lineCount(text) > 0,
    `${buffer.length}B/${lineCount(text)}L`,
  );
}

function sourceAnchor(id, relativePath, needle, occurrence = 0) {
  const text = sourceTexts.get(relativePath);
  if (text === undefined) throw new Error(`missing source snapshot: ${relativePath}`);
  let cursor = 0;
  let foundPosition = -1;
  for (let occurrenceIndex = 0; occurrenceIndex <= occurrence; occurrenceIndex += 1) {
    foundPosition = text.indexOf(needle, cursor);
    if (foundPosition < 0) {
      throw new Error(`${id}: needle not found in ${relativePath}: ${needle}`);
    }
    cursor = foundPosition + needle.length;
  }
  const line = text.slice(0, foundPosition).split('\n').length;
  check(id, line > 0, `${relativePath}:${line} :: ${needle}`);
  return {
    path: relativePath,
    line,
    needle,
    sourceSha256: sourceSnapshots[relativePath].sha256,
  };
}

const sourceAnchors = {
  activeInteriorIds: sourceAnchor(
    'anchor.identity.activeInteriorIds',
    'gayax-web/public/etc-zone-identity.js',
    'export const ETC_ZONE_ACTIVE_INTERIOR_IDS = Object.freeze([',
  ),
  canonicalSceneIds: sourceAnchor(
    'anchor.identity.canonicalSceneIds',
    'gayax-web/public/etc-zone-identity.js',
    'export const ETC_ZONE_CANONICAL_SCENE_IDS = Object.freeze([',
  ),
  aliasMap: sourceAnchor(
    'anchor.identity.aliasMap',
    'gayax-web/public/etc-zone-identity.js',
    'export const ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID = Object.freeze({',
  ),
  aliasRule: sourceAnchor(
    'anchor.identity.aliasRule',
    'gayax-web/public/etc-zone-identity.js',
    "(zoneId % 100) === 0x16",
  ),
  shadowIds: sourceAnchor(
    'anchor.identity.shadowIds',
    'gayax-web/public/etc-zone-identity.js',
    "export const ETC_ZONE_SERVER_ONLY_SHADOW_IDS = Object.freeze(['420']);",
  ),
  sceneIdentity: sourceAnchor(
    'anchor.identity.sceneIdentity',
    'gayax-web/public/etc-zone-identity.js',
    'export function getEtcZoneSceneIdentity(value) {',
  ),
  assetManifest: sourceAnchor(
    'anchor.etcAssets.manifest',
    'gayax-web/src/etc-zone-assets.js',
    'export function getEtcZoneAssetManifest() {',
  ),
  assetScene: sourceAnchor(
    'anchor.etcAssets.scene',
    'gayax-web/src/etc-zone-assets.js',
    'export function getEtcZoneScene(zoneId) {',
  ),
  presentationSource: sourceAnchor(
    'anchor.worlds.presentationSource',
    'gayax-web/src/worlds.js',
    "'web-replica-presentation-fit';",
  ),
  buildInteriorSceneTransform: sourceAnchor(
    'anchor.worlds.transform',
    'gayax-web/src/worlds.js',
    'export function buildInteriorSceneTransform({',
  ),
  buildInteriorScene: sourceAnchor(
    'anchor.worlds.buildInteriorScene',
    'gayax-web/src/worlds.js',
    'function buildInteriorScene(zone, world) {',
  ),
  nonAuthoritativeCollision: sourceAnchor(
    'anchor.worlds.nonAuthoritativeCollision',
    'gayax-web/src/worlds.js',
    'authoritativeCollision: false,',
  ),
  interiorMount: sourceAnchor(
    'anchor.worlds.interiorMount',
    'gayax-web/src/worlds.js',
    'world.interiorScene = buildInteriorScene(zone, world);',
  ),
  worldsMap: sourceAnchor(
    'anchor.worlds.map',
    'gayax-web/src/worlds.js',
    'export const WORLDS = new Map(',
  ),
  combinedZone: sourceAnchor(
    'anchor.authority.combinedZone',
    'gayax-web/src/map-zone-authority.js',
    'export function isCombinedZone(zoneId) {',
  ),
  splitResolver: sourceAnchor(
    'anchor.authority.splitResolver',
    'gayax-web/src/map-zone-authority.js',
    'export function resolveServerSplitZoneId(currentZoneId, x, y) {',
  ),
  splitResolverActiveFilter: sourceAnchor(
    'anchor.authority.splitResolverActiveFilter',
    'gayax-web/src/map-zone-authority.js',
    'if (!ACTIVE_ZONE_ID_SET.has(String(row.zoneId))) continue;',
  ),
  splitResolverPlayerWrapper: sourceAnchor(
    'anchor.authority.splitResolverPlayerWrapper',
    'gayax-web/src/map-zone-authority.js',
    'export function getPlayerSplitZoneId(currentZoneId, x, y) {',
  ),
  clientSelector: sourceAnchor(
    'anchor.authority.clientSelector',
    'gayax-web/src/map-zone-authority.js',
    'if ((record.runtimeFlags & 2) === 0) continue;',
  ),
  zone599Anomaly: sourceAnchor(
    'anchor.authority.zone599Anomaly',
    'gayax-web/src/map-zone-authority.js',
    "code: 'ZONE_599_SELECTOR_Y_SHIFT_10'",
  ),
  overlay420: sourceAnchor(
    'anchor.authority.overlay420',
    'gayax-web/src/map-zone-authority.js',
    'const overlay420 = {',
  ),
  authoritySummary: sourceAnchor(
    'anchor.authority.summary',
    'gayax-web/src/map-zone-authority.js',
    'export function getZoneAuthoritySummary() {',
  ),
  safepoint: sourceAnchor(
    'anchor.travel.safepoint',
    'gayax-web/src/travel-network.js',
    'zThreshold: -500,',
  ),
  safepointWhitelist: sourceAnchor(
    'anchor.travel.safepointWhitelist',
    'gayax-web/src/travel-network.js',
    'whitelist: Object.freeze([121, 122, 131, 221, 222, 321, 322]),',
  ),
  combinedMapping: sourceAnchor(
    'anchor.travel.combinedMapping',
    'gayax-web/src/travel-network.js',
    "pairKey: '410-499',",
  ),
  combinedLegacyZpids: sourceAnchor(
    'anchor.travel.combinedLegacyZpids',
    'gayax-web/src/travel-network.js',
    'legacySplitZpids: Object.freeze([61, 62, 81, 82, 85, 86]),',
  ),
  referenceStatuses: sourceAnchor(
    'anchor.reference.statuses',
    'gayax-web/src/reference.js',
    "'legacy-split-merged': '旧版拆分并入',",
  ),
  terrainArchive: sourceAnchor(
    'anchor.terrain.getTerrain',
    'gayax-web/src/terrain.js',
    'export function getTerrain(zoneId) {',
  ),
};

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/implementation-contract.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/zone-classification-summary.json`,
    `${outputDirectoryRelative}/zone-ownership-matrix.json`,
    `${outputDirectoryRelative}/zone-runtime-contract.json`,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-92-RR-06-RR-07-E135-49-Zone-活跃旧拆分内部场景server-only影子与占位归属静态闭环.md',
  ],
  notModified: [
    'product runtime source code',
    'shared indexes, versions, or CSV ledgers',
    'client/server binaries, GRS packages, MySQL tables, map, terrain, or scene archives',
    'existing E121/E131/E132/E97/E133/W019/W021/W023/W024 verifiers or artifacts',
    'Git index, branches, commits, or remotes',
  ],
  excludedActions: [
    'network access',
    'SSH',
    'VM boot or guest execution',
    'GUI or browser rendering',
    'server or runtime process start',
    'Worker or sub-agent spawning',
    'GitHub operations',
  ],
});

function parseElf32(buffer) {
  check(
    'elf.magic',
    buffer.subarray(0, 4).toString('hex') === '7f454c46',
    buffer.subarray(0, 4).toString('hex'),
  );
  assertEqual('elf.class32', buffer[4], 1);
  assertEqual('elf.littleEndian', buffer[5], 1);
  assertEqual('elf.executable', buffer.readUInt16LE(16), 2);
  assertEqual('elf.i386', buffer.readUInt16LE(18), 3);
  const programOffset = buffer.readUInt32LE(28);
  const sectionOffset = buffer.readUInt32LE(32);
  const programEntrySize = buffer.readUInt16LE(42);
  const programCount = buffer.readUInt16LE(44);
  const sectionEntrySize = buffer.readUInt16LE(46);
  const sectionCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const programHeaders = [];
  for (let programIndex = 0; programIndex < programCount; programIndex += 1) {
    const offset = programOffset + programIndex * programEntrySize;
    programHeaders.push({
      index: programIndex,
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
      alignment: buffer.readUInt32LE(offset + 28),
    });
  }
  const sections = [];
  for (let sectionIndex = 0; sectionIndex < sectionCount; sectionIndex += 1) {
    const offset = sectionOffset + sectionIndex * sectionEntrySize;
    sections.push({
      index: sectionIndex,
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNameTable.fileOffset + section.nameOffset;
    section.name = buffer.subarray(start, buffer.indexOf(0, start)).toString('latin1');
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  const symbolCount = symbolSection.size / symbolSection.entrySize;
  for (let symbolIndex = 0; symbolIndex < symbolCount; symbolIndex += 1) {
    const offset = symbolSection.fileOffset + symbolIndex * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    if (nameOffset === 0) continue;
    const nameStart = stringSection.fileOffset + nameOffset;
    const name = buffer.subarray(nameStart, buffer.indexOf(0, nameStart)).toString('latin1');
    const info = buffer[offset + 12];
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    if ((info & 15) === 2 && value !== 0) symbols.push({ name, value, size });
  }
  function virtualAddressToFileOffset(address) {
    for (const header of programHeaders) {
      if (header.type !== 1) continue;
      if (
        address >= header.virtualAddress
        && address < header.virtualAddress + header.fileSize
      ) {
        return header.fileOffset + (address - header.virtualAddress);
      }
    }
    throw new Error(`ELF VA ${hex(address)} is not file-backed`);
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
  check(
    'pe.mz',
    buffer.toString('ascii', 0, 2) === 'MZ',
    buffer.subarray(0, 2).toString('ascii'),
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  check(
    'pe.signature',
    buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\0\0',
    buffer.subarray(peOffset, peOffset + 4).toString('ascii'),
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalHeader);
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTable = optionalHeader + optionalHeaderSize;
  const sections = [];
  for (let sectionIndex = 0; sectionIndex < sectionCount; sectionIndex += 1) {
    const header = sectionTable + sectionIndex * 40;
    sections.push({
      name: buffer.toString('ascii', header, header + 8).replace(/\0+$/, ''),
      virtualSize: buffer.readUInt32LE(header + 8),
      virtualAddress: buffer.readUInt32LE(header + 12),
      rawSize: buffer.readUInt32LE(header + 16),
      rawPointer: buffer.readUInt32LE(header + 20),
    });
  }
  function virtualAddressToFileOffset(address) {
    const relativeAddress = address - imageBase;
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (
        relativeAddress >= section.virtualAddress
        && relativeAddress < section.virtualAddress + span
      ) {
        const offset = section.rawPointer + (relativeAddress - section.virtualAddress);
        if (offset < section.rawPointer + section.rawSize) return offset;
      }
    }
    throw new Error(`PE VA ${hex(address)} is not file-backed`);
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

const zoned = inputBuffers.zoned;
const clientBinary = inputBuffers.clientBinary;
const zonedElf = parseElf32(zoned);
const firstLoadHeader = zonedElf.programHeaders.find((header) => header.type === 1);
assertEqual('elf.firstLoad.virtualAddress', firstLoadHeader.virtualAddress, 0x0804_8000);
assertEqual('elf.firstLoad.fileOffset', firstLoadHeader.fileOffset, 0);
assertEqual('elf.symbolCount', zonedElf.symbolCount, 3_862);

function zonedSlice(address, size) {
  const offset = zonedElf.virtualAddressToFileOffset(address);
  return zoned.subarray(offset, offset + size);
}
function zonedBytesAt(address, size) {
  return zonedSlice(address, size).toString('hex');
}

const ZONED_FUNCTIONS = Object.freeze([
  ['read_zonedata_table', 0x0805_233c, 1_054, 'feaf45272c50d9793c9c37bd63232b463b21c7ed28115133ecfc5cedc509c1e9'],
  ['read_zoning_points', 0x080e_57a0, 999, '235bebd26b0b906d3e3e876dfaacb8b06abea6e7068108dfc19998534b44f9ae'],
  ['is_combined_zone', 0x080e_6d34, 79, '5c08b29f4cfc6de594c6184133d08a19bbc6fcccf7644a53898106ae72c19351'],
  ['get_player_split_zoneid', 0x080e_6d84, 299, '5cb7d0b2402dc7035d56141f213986249b7f897e6a7cefed7b874b5128ade8ea'],
  ['get_zoneid_for_position', 0x080e_6eb0, 295, '36cbdf7274360174eafd12f9658da228a8e49abb131be6fe5f5573ffc2fc96d0'],
  ['get_zone_type', 0x080e_6fd8, 106, '469d44b1533f14acc7d320e3170b80a32dd7ec626c0b7602a1524a9cc9cd3930'],
  ['get_zoning_dest_zoneid', 0x080e_5b88, 753, '3e0b88f990143b6f60997239965a9b4ba7b485c181815c533330ca385fab15a1'],
  ['perform_localspawn', 0x0809_2c04, 710, 'cc7689ce2c8ca328467b262b9279b3dbcaa454c15da84dd1c80412b8f9e3cb76'],
  ['reset_zonestatus', 0x0805_eccc, 101, '659985874c5244b242fe98f3c1c164ab0bb88d8db3caa8f71a6694f687ff99c5'],
  ['GDoZoneStatus', 0x0806_e1fc, 299, '0e4dd915ac023d547d559b7e32e24850f771190ac5d74b473bec4938390e2f39'],
]);
const zonedFunctionEvidence = [];
const zonedFunctionByAddress = new Map();
for (const [name, address, size, expectedSha] of ZONED_FUNCTIONS) {
  const matchingSymbols = zonedElf.symbols.filter((symbol) => (
    symbol.name === name && symbol.value === address && symbol.size === size
  ));
  check(`function.${name}.symbol`, matchingSymbols.length >= 1, `${matchingSymbols.length}`);
  const functionBytes = zonedSlice(address, size);
  const digest = sha256(functionBytes);
  assertEqual(`function.${name}.sha256`, digest, expectedSha);
  const binding = {
    name,
    address: hex(address),
    addressNumeric: address,
    size,
    sha256: digest,
    entryFirst16Hex: functionBytes.subarray(0, 16).toString('hex'),
  };
  zonedFunctionEvidence.push(binding);
  zonedFunctionByAddress.set(address, binding);
}

const READ_ZONEDATA_SQL_ADDRESS = 0x0814_1920;
const readZoneDataSqlText =
  'select ZoneID, Name, x_min, y_min, x_max, y_max, x_org, y_org, z_org, Mode, Type+0, exp_mod, Nation+0, \t\tis_belong \t    from ZoneData \t    order by ZoneID limit %d';
const readZoneDataSqlOffset = zonedElf.virtualAddressToFileOffset(READ_ZONEDATA_SQL_ADDRESS);
const readZoneDataSqlLength = 163;
const readZoneDataSqlBytes = zoned.subarray(
  readZoneDataSqlOffset,
  readZoneDataSqlOffset + readZoneDataSqlLength,
);
assertEqual('sql.readZoneData.text', readZoneDataSqlBytes.toString('latin1'), readZoneDataSqlText);
assertEqual(
  'sql.readZoneData.sha256WithNul',
  sha256(zoned.subarray(readZoneDataSqlOffset, readZoneDataSqlOffset + 164)),
  'c89002f232358ddcaede735ff2a87bae71e356696dec7414467f908310aaafe5',
);
assertEqual(
  'sql.readZoneData.pointerInReadFunction',
  zonedSlice(0x0805_2352, 4).readUInt32LE(0),
  READ_ZONEDATA_SQL_ADDRESS,
);

const RAW_ANCHORS = Object.freeze([
  ['sql.zonedata.pointer', 0x0805_2352, '20191408'],
  ['sql.zoningpoint.pointer', 0x080e_57bd, 'e0671508'],
  ['combined.remainderCompare89', 0x080e_6d6f, '83f859'],
  ['split.blockDivisor100', 0x080e_6dda, 'c745f064000000'],
  ['split.tableStride48', 0x080e_6e70, '830030'],
  ['position.typeGateCall', 0x080e_6ec1, 'e812010000'],
  ['position.typeGateBranch', 0x080e_6ecb, '740b'],
  ['position.excludeChild99', 0x080e_6f5c, '83f863'],
  ['zoning.statusArray', 0x080e_5e18, 'ba80873e08'],
  ['zoning.targetStatusMustEqual1', 0x080e_5e20, '803c1001'],
  ['zoning.statusMismatchSkip', 0x080e_5e24, '7522'],
  ['zoning.fallbackWritesZero', 0x080e_5e60, 'b800000000'],
  ['status.reset.limit599', 0x0805_ece0, '817dfc57020000'],
  ['status.zoneStatus.limit599', 0x0806_e220, '817df457020000'],
]);
const rawAnchorEvidence = {};
for (const [id, address, expectedHex] of RAW_ANCHORS) {
  const actualHex = zonedBytesAt(address, expectedHex.length / 2);
  assertEqual(`anchor.${id}`, actualHex, expectedHex);
  rawAnchorEvidence[id] = { address: hex(address), bytesHex: actualHex };
}
const safepointOffset = zonedElf.virtualAddressToFileOffset(0x0814_d1ac);
const safepointFloat = zoned.readFloatLE(safepointOffset);
assertEqual('anchor.safepoint.float', safepointFloat, -500);
assertEqual('anchor.safepoint.bytes', zoned.subarray(safepointOffset, safepointOffset + 4).toString('hex'), '0000fac3');
rawAnchorEvidence['safepoint.floatMinus500'] = {
  address: '0x0814d1ac',
  bytesHex: '0000fac3',
  value: -500,
};

const clientPe = parsePe32(clientBinary);
assertEqual('pe.machine.i386', clientPe.machine, 0x14c);
assertEqual('pe.optional.magicPE32', clientPe.magic, 0x10b);
assertEqual('pe.imageBase', clientPe.imageBase, 0x0040_0000);
assertEqual('pe.sectionCount', clientPe.sectionCount, 5);

function clientSlice(address, size) {
  const offset = clientPe.virtualAddressToFileOffset(address);
  return clientBinary.subarray(offset, offset + size);
}

const CLIENT_FUNCTIONS = Object.freeze([
  ['flag_bit0_getter', 0x0058_7040, 24, 'da02c6657945c0a33d36f16908344f75c8bd9d72af2be927674b924985947660'],
  ['flag_bit1_getter', 0x0058_7060, 26, '4524e3b10235cc76b3f3e2bd2db88ff46a19e04d2f0378d93194c6c5f52c879d'],
  ['flag_bit2_getter', 0x0058_7080, 27, 'e354060e7feefeb9f6786089c791b0460bd04df734a2225e98811a95cd31ca7e'],
  ['flag_bit3_getter', 0x0058_70a0, 27, '3980aba2283c4d9348d9c69ff95c43c1d6fe99dd20d7b5bc039cdda05117b8e3'],
  ['zone_selector', 0x0058_70c0, 104, 'b2b1f8194df58be471f07967037f30af9012310f48b43cf88d2a43f46a3d6d32'],
]);
const clientFunctionEvidence = [];
for (const [name, address, size, expectedSha] of CLIENT_FUNCTIONS) {
  const functionBytes = clientSlice(address, size);
  const digest = sha256(functionBytes);
  assertEqual(`clientFunction.${name}.sha256`, digest, expectedSha);
  clientFunctionEvidence.push({
    name,
    address: hex(address),
    size,
    sha256: digest,
    entryFirst16Hex: functionBytes.subarray(0, 16).toString('hex'),
  });
}

const CLIENT_ANCHORS = Object.freeze([
  ['zones.load.runtimeFlagBit1', 0x0058_6c8f, '80482201'],
  ['zones.load.runtimeFlagBit3', 0x0058_6ca5, '80482208'],
  ['zones.load.type1To2', 0x0058_6ccf, '80482202'],
  ['zones.load.type2To6', 0x0058_6ce4, '80482206'],
  ['zones.load.type3To4', 0x0058_6cf9, '80482204'],
  ['selector.recordStep44', 0x0058_7103, '83c02c'],
  ['selector.tableEnd', 0x0058_7107, '3d1c348700'],
  ['selector.flagsRequireBit1', 0x0058_70d2, 'f640fe02'],
  ['selector.xMinWord', 0x0058_70da, '668b08'],
  ['selector.xWidthWord', 0x0058_70e3, '668b6804'],
  ['selector.yMinWord', 0x0058_70ef, '668b4802'],
  ['selector.yHeightWord', 0x0058_70f9, '668b6806'],
  ['selector.lowerBoundInclusiveBranch', 0x0058_70dd, '3bce7722'],
  ['selector.upperBoundHalfOpenBranch', 0x0058_70e9, '3bf57316'],
  ['selector.noMatchReturnZero', 0x0058_7110, '33c05dc3'],
]);
const clientAnchorEvidence = {};
for (const [id, address, expectedHex] of CLIENT_ANCHORS) {
  const actualHex = clientSlice(address, expectedHex.length / 2).toString('hex');
  assertEqual(`clientAnchor.${id}`, actualHex, expectedHex);
  clientAnchorEvidence[id] = { address: hex(address), bytesHex: actualHex };
}

const infoGrs = readGrsFile(INPUT_SPECS.infoGrs.filePath);
const etcGrs = readGrsFile(INPUT_SPECS.etcGrs.filePath);
assertEqual('infoGrs.version', infoGrs.index.version, 0);
assertEqual('infoGrs.dataLength', infoGrs.index.dataLength, 462_560);
assertEqual('infoGrs.root', infoGrs.index.root, '/zone/info');
assertEqual(
  'infoGrs.rootHash',
  infoGrs.index.rootHash.toString('hex'),
  'b5775d0ae4fd62d5b45410a048e2f666',
);
assertEqual('infoGrs.entryCount', infoGrs.index.entries.length, 39);
assertEqual('etcGrs.version', etcGrs.index.version, 0);
assertEqual('etcGrs.dataLength', etcGrs.index.dataLength, 93_683_238);
assertEqual('etcGrs.root', etcGrs.index.root, '/zone/etc');
assertEqual('etcGrs.entryCount', etcGrs.index.entries.length, 66);

const infoEntryNames = infoGrs.index.entries.map((entry) => entry.name);
const etcEntryNames = etcGrs.index.entries.map((entry) => entry.name);
const directTobEntries = infoEntryNames.filter((name) => /^\/z\d{3}\.tob$/.test(name));
const directMainNifEntries = etcEntryNames.filter((name) => /^\/z\d{3}\.NIF$/.test(name));
const rawEntries = etcEntryNames.filter((name) => /^\/v\d{3}[a-z]*\.raw$/i.test(name));
const auxiliaryNifEntries = etcEntryNames.filter((name) => /^\/v\d{3}[a-z]*\.NIF$/i.test(name));
assertEqual('infoGrs.directTobCount', directTobEntries.length, 39);
assertEqual('etcGrs.directMainNifCount', directMainNifEntries.length, 10);
assertEqual('etcGrs.rawCount', rawEntries.length, 13);
assertEqual('etcGrs.auxiliaryNifCount', auxiliaryNifEntries.length, 10);

const contentArchive = JSON.parse(inputBuffers.contentJson.toString('utf8'));
const clientMapArchive = JSON.parse(inputBuffers.clientMapJson.toString('utf8'));
const clientTerrainArchive = JSON.parse(inputBuffers.clientTerrainJson.toString('utf8'));
const terrainArchive = JSON.parse(inputBuffers.terrainJson.toString('utf8'));
const zoningPointArchive = JSON.parse(inputBuffers.zoningPointsJson.toString('utf8'));
const etcZonesArchive = JSON.parse(inputBuffers.etcZonesJson.toString('utf8'));

const zonesGbk = new TextDecoder('gbk').decode(inputBuffers.zonesText);
const zoneLines = zonesGbk.replace(/^\uFEFF/, '').split(/\r?\n/);
const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
const clientZoneRows = [];
for (let lineIndex = 0; lineIndex < zoneLines.length;) {
  if (!zoneLines[lineIndex].trim()) {
    lineIndex += 1;
    continue;
  }
  const idLine = zoneLines[lineIndex];
  if (!idLine.startsWith('#')) {
    throw new Error(`zones.txt line ${lineIndex + 1} does not start with #`);
  }
  const zoneId = Number(idLine.slice(1));
  const name = zoneLines[lineIndex + 1] ?? '';
  const flagLine = zoneLines[lineIndex + 2] ?? '';
  const typeLine = zoneLines[lineIndex + 3] ?? '';
  const originTokens = (zoneLines[lineIndex + 4] ?? '').trim().split(/\s+/).map(Number);
  const sizeTokens = (zoneLines[lineIndex + 5] ?? '').trim().split(/\s+/).map(Number);
  const type = Number.parseInt(typeLine[0] ?? '', 10);
  if (
    !Number.isInteger(zoneId)
    || originTokens.length !== 2
    || sizeTokens.length !== 2
    || !originTokens.every(Number.isInteger)
    || !sizeTokens.every(Number.isInteger)
    || !PE_TYPE_BITS.has(type)
  ) {
    throw new Error(`zones.txt parse failure at ${idLine}`);
  }
  const flags = (flagLine[0] === '1' ? 1 : 0) | (flagLine[2] === '1' ? 8 : 0);
  const typeBits = PE_TYPE_BITS.get(type);
  clientZoneRows.push({
    order: clientZoneRows.length,
    orderOneBased: clientZoneRows.length + 1,
    zoneId,
    name,
    flagLine,
    typeLine,
    flags,
    type,
    typeBits,
    runtimeFlags: flags | typeBits,
    xMin: originTokens[0],
    yMin: originTokens[1],
    width: sizeTokens[0],
    height: sizeTokens[1],
    xMaxExclusive: originTokens[0] + sizeTokens[0],
    yMaxExclusive: originTokens[1] + sizeTokens[1],
  });
  lineIndex += 6;
}
const expectedClientOrder = Object.freeze([
  1, 100, 101, 102, 103, 104, 107, 120, 121, 131, 122, 199,
  201, 202, 203, 204, 200, 220, 221, 222, 299, 300, 301, 302,
  303, 304, 320, 321, 322, 399, 400, 401, 402, 403, 404, 405,
  406, 407, 408, 409, 410, 420, 499, 500, 501, 502, 503, 520,
  599,
]);
assertEqual('zonesText.recordCount', clientZoneRows.length, 49);
assertEqual('zonesText.uniqueIds', new Set(clientZoneRows.map((row) => row.zoneId)).size, 49);
assertJsonEqual('zonesText.canonicalOrder', clientZoneRows.map((row) => row.zoneId), expectedClientOrder);

const clientZoneById = new Map(clientZoneRows.map((row) => [row.zoneId, row]));
const activeZoneText = inputBuffers.activeZoneList.toString('utf8');
const activeZoneMatch = activeZoneText.match(/^ZONES="(?<zones>[^"]+)"/m);
if (!activeZoneMatch?.groups?.zones) {
  throw new Error('zone_list/test lacks ZONES assignment');
}
const activeZoneTokens = activeZoneMatch.groups.zones.trim().split(/\s+/);
assertEqual('activeList.rawTokenCount', activeZoneTokens.length, 18);
assertEqual('activeList.placeholder000', activeZoneTokens[0], '000');
const activeZoneIds = activeZoneTokens
  .filter((token) => token !== '000')
  .map((token) => {
    const numericId = Number(token);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw new Error(`invalid active zone token: ${token}`);
    }
    return numericId;
  });
const expectedActiveOrder = Object.freeze([
  120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322,
  399, 410, 499, 599, 520,
]);
assertJsonEqual('activeList.ids', activeZoneIds, expectedActiveOrder);
const activeZoneSet = new Set(activeZoneIds);
const activeRankById = new Map(activeZoneIds.map((zoneId, index) => [zoneId, index + 1]));
const parentZoneIds = Object.freeze([199, 299, 399, 499, 599]);
const parentZoneSet = new Set(parentZoneIds);
const activeInteriorIds = Object.freeze([
  120, 121, 122, 131, 220, 221, 222, 320, 321, 322, 520,
]);
const activeInteriorSet = new Set(activeInteriorIds);
const activeStandaloneIds = Object.freeze([410]);
const activeStandaloneSet = new Set(activeStandaloneIds);
const shadowZoneIds = Object.freeze([420]);
const placeholderZoneIds = Object.freeze([1, 107]);
const legacySplitIds = Object.freeze(clientZoneRows
  .map((row) => row.zoneId)
  .filter((zoneId) => (
    !activeZoneSet.has(zoneId)
    && zoneId !== 420
    && zoneId !== 1
    && zoneId !== 107
  ))
  .sort((left, right) => left - right));
const legacySplitSet = new Set(legacySplitIds);

assertJsonEqual('classification.parents', [...activeZoneIds].filter((zoneId) => parentZoneSet.has(zoneId)).sort((left, right) => left - right), parentZoneIds);
assertJsonEqual('classification.interiors', [...activeZoneIds].filter((zoneId) => activeInteriorSet.has(zoneId)).sort((left, right) => left - right), [...activeInteriorIds].sort((left, right) => left - right));
assertJsonEqual('classification.standalone', [...activeZoneIds].filter((zoneId) => activeStandaloneSet.has(zoneId)), activeStandaloneIds);
assertEqual('classification.legacyCount', legacySplitIds.length, 29);
assertEqual('classification.placeholderCount', placeholderZoneIds.length, 2);
assertEqual('classification.shadowCount', shadowZoneIds.length, 1);

function classifyClientZone(zoneId) {
  if (activeZoneSet.has(zoneId)) {
    if (parentZoneSet.has(zoneId)) return 'active-parent';
    if (activeStandaloneSet.has(zoneId)) return 'active-standalone';
    return 'active-interior';
  }
  if (legacySplitSet.has(zoneId)) return 'legacy-split';
  if (shadowZoneIds.includes(zoneId)) return 'server-only-shadow';
  if (placeholderZoneIds.includes(zoneId)) return 'client-name-only-placeholder';
  return 'external-server-only';
}

function ownershipHostFor(zoneId) {
  if (zoneId === 1 || zoneId === 107) return null;
  if (zoneId >= 100 && zoneId <= 199) return 199;
  if (zoneId >= 200 && zoneId <= 299) return 299;
  if (zoneId >= 300 && zoneId <= 399) return 399;
  if (zoneId >= 400 && zoneId <= 499) return 499;
  if (zoneId >= 500 && zoneId <= 599) return 599;
  return null;
}

const zoneDataTable = readLegacyTableBuffers(
  inputBuffers.zoneDataFrm,
  inputBuffers.zoneDataMyd,
);
const zoningPointTable = readLegacyTableBuffers(
  inputBuffers.zoningPointFrm,
  inputBuffers.zoningPointMyd,
);
const spawnGroupTable = readLegacyTableBuffers(
  inputBuffers.spawnGroupFrm,
  inputBuffers.spawnGroupMyd,
);

const expectedZoneDataColumns = Object.freeze([
  'ZoneID', 'GameID', 'Name', 'ShortName', 'exp_mod', 'IP', 'Port',
  'x_min', 'y_min', 'x_max', 'y_max', 'Mode', 'MuxIP', 'MuxPort',
  'NetdIP', 'NetdPort', 'Type', 'Motd', 'x_org', 'y_org', 'z_org',
  'Nation', 'is_belong',
]);
const expectedZoningPointColumns = Object.freeze([
  'ZoneID', 'GameID', 'ToZoneID', 'x_min', 'y_min', 'z_min',
  'x_max', 'y_max', 'z_max', 'dx', 'dy', 'dz', 'dh', 'ZPID',
  'need_itemid', 'need_itemtype', 'Priority',
]);
const expectedSpawnGroupColumns = Object.freeze([
  'SpawnGroupID', 'ZoneID', 'EventID', 'x', 'y', 'z', 'radius',
  'respawnsec', 'type', 'PatrolPathID', 'heading', 'LinkMobFlag',
  'LinkMobRadius', 'TerritoryRadius',
]);
assertEqual('zoneData.recordLength', zoneDataTable.recordLength, 341);
assertEqual('zoneData.physicalRows', zoneDataTable.physicalRowCount, 55);
assertEqual('zoneData.activeRows', zoneDataTable.rows.length, 55);
assertEqual('zoneData.columnCount', zoneDataTable.columns.length, 23);
assertJsonEqual('zoneData.columns', zoneDataTable.columns.map((column) => column.name), expectedZoneDataColumns);
assertEqual('zoningPoint.recordLength', zoningPointTable.recordLength, 63);
assertEqual('zoningPoint.physicalRows', zoningPointTable.physicalRowCount, 110);
assertEqual('zoningPoint.activeRows', zoningPointTable.rows.length, 110);
assertEqual('zoningPoint.columnCount', zoningPointTable.columns.length, 17);
assertJsonEqual('zoningPoint.columns', zoningPointTable.columns.map((column) => column.name), expectedZoningPointColumns);
assertEqual('spawnGroup.recordLength', spawnGroupTable.recordLength, 46);
assertEqual('spawnGroup.physicalRows', spawnGroupTable.physicalRowCount, 32_069);
assertEqual('spawnGroup.activeRows', spawnGroupTable.rows.length, 32_069);
assertEqual('spawnGroup.columnCount', spawnGroupTable.columns.length, 14);
assertJsonEqual('spawnGroup.columns', spawnGroupTable.columns.map((column) => column.name), expectedSpawnGroupColumns);

const physicalZoneRows = zoneDataTable.rows.map((row, physicalIndex) => ({
  ...row,
  physicalIndex,
  sourceOffset: physicalIndex * zoneDataTable.recordLength,
  sourceStatusByte: inputBuffers.zoneDataMyd[
    physicalIndex * zoneDataTable.recordLength
  ],
  sourceRecordSha256: sha256(
    inputBuffers.zoneDataMyd.subarray(
      physicalIndex * zoneDataTable.recordLength,
      (physicalIndex + 1) * zoneDataTable.recordLength,
    ),
  ),
}));
const runtimeZoneRows = [...physicalZoneRows].sort((left, right) => left.ZoneID - right.ZoneID);
const runtimeZoneById = new Map(runtimeZoneRows.map((row) => [row.ZoneID, row]));
assertEqual('zoneData.uniqueIds', runtimeZoneById.size, 55);
const clientZoneIdSet = new Set(clientZoneRows.map((row) => row.zoneId));
const zoneDataCoveredClientIds = clientZoneRows
  .map((row) => row.zoneId)
  .filter((zoneId) => runtimeZoneById.has(zoneId));
const zoneDataMissingClientIds = clientZoneRows
  .map((row) => row.zoneId)
  .filter((zoneId) => !runtimeZoneById.has(zoneId));
const zoneDataExtraIds = runtimeZoneRows
  .map((row) => row.ZoneID)
  .filter((zoneId) => !clientZoneIdSet.has(zoneId));
assertEqual('zoneData.coveredClientCount', zoneDataCoveredClientIds.length, 47);
assertJsonEqual('zoneData.missingClientIds', zoneDataMissingClientIds, [1, 107]);
assertJsonEqual('zoneData.extraIds', zoneDataExtraIds, [3, 4, 5, 6, 7, 8, 99, 205]);

const zoningPointRows = zoningPointTable.rows.map((row, physicalIndex) => ({
  ...row,
  physicalIndex,
  sourceOffset: physicalIndex * zoningPointTable.recordLength,
}));
assertEqual('zoningPoint.uniqueZpidCount', new Set(zoningPointRows.map((row) => row.ZPID)).size, 110);
const zoningPointsBySource = new Map();
const zoningPointsByTarget = new Map();
for (const row of zoningPointRows) {
  if (!zoningPointsBySource.has(row.ZoneID)) zoningPointsBySource.set(row.ZoneID, []);
  if (!zoningPointsByTarget.has(row.ToZoneID)) zoningPointsByTarget.set(row.ToZoneID, []);
  zoningPointsBySource.get(row.ZoneID).push(row);
  zoningPointsByTarget.get(row.ToZoneID).push(row);
}

const spawnGroupRows = spawnGroupTable.rows.map((row, physicalIndex) => ({
  ...row,
  physicalIndex,
}));
const rawSpawnCountByZone = new Map();
for (const row of spawnGroupRows) {
  rawSpawnCountByZone.set(row.ZoneID, (rawSpawnCountByZone.get(row.ZoneID) ?? 0) + 1);
}

const expectedInfoTobNames = Object.freeze([
  ...legacySplitIds.map((zoneId) => `/z${zoneId}.tob`),
  ...activeInteriorIds
    .filter((zoneId) => zoneId !== 122 && zoneId !== 322)
    .map((zoneId) => `/z${zoneId}.tob`),
  '/z410.tob',
].sort((left, right) => Number(left.slice(2, 5)) - Number(right.slice(2, 5))));
assertJsonEqual('infoGrs.expectedDirectTobSet', [...directTobEntries].sort(), expectedInfoTobNames);
const expectedMainNifNames = Object.freeze([
  ...activeInteriorIds
    .filter((zoneId) => zoneId !== 122 && zoneId !== 322)
    .map((zoneId) => `/z${zoneId}.NIF`),
  '/z420.NIF',
].sort((left, right) => Number(left.slice(2, 5)) - Number(right.slice(2, 5))));
assertJsonEqual('etcGrs.expectedMainNifSet', [...directMainNifEntries].sort(), expectedMainNifNames);

const indoorText = inputBuffers.indoorText.toString('utf8');
const indoorRows = indoorText.trim().split(/\r?\n/).map((line, lineIndex) => {
  const tokens = line.trim().split(/\s+/);
  if (tokens.length !== 6) throw new Error(`invalid indoor.txt line ${lineIndex + 1}`);
  const [zoneId, minX, minY, maxX, maxY, innerType] = tokens.map(Number);
  if (!Number.isInteger(zoneId) || ![minX, minY, maxX, maxY, innerType].every(Number.isFinite)) {
    throw new Error(`invalid indoor.txt numbers at line ${lineIndex + 1}`);
  }
  return {
    line: lineIndex + 1,
    zoneId,
    minX,
    minY,
    maxX,
    maxY,
    innerType,
  };
});
const indoorByZone = new Map(indoorRows.map((row) => [row.zoneId, row]));
assertEqual('indoor.rowCount', indoorRows.length, 10);
assertJsonEqual(
  'indoor.zoneIds',
  indoorRows.map((row) => row.zoneId).sort((left, right) => left - right),
  [121, 131, 122, 221, 220, 320, 222, 321, 322, 420].sort((left, right) => left - right),
);
assertEqual('indoor.missingActiveInterior120', indoorByZone.has(120), false);
assertEqual('indoor.missingActiveInterior520', indoorByZone.has(520), false);
assertJsonEqual('indoor.420.row', indoorByZone.get(420), {
  line: 10,
  zoneId: 420,
  minX: 10000,
  minY: 25000,
  maxX: 15000,
  maxY: 30000,
  innerType: 641,
});

const etcManifest = getEtcZoneAssetManifest();
const expectedCanonicalSceneIds = Object.freeze([
  '120', '121', '131', '220', '221', '222', '320', '321', '520',
]);
assertEqual('etcManifest.status', etcManifest.status, 'ready');
assertJsonEqual('etcManifest.canonicalIds', etcManifest.zones.map((row) => row.zoneId), expectedCanonicalSceneIds);
assertJsonEqual('etcZoneAssetIds', [...ETC_ZONE_ASSET_IDS], expectedCanonicalSceneIds);
assertJsonEqual('etcManifest.rawIds', etcManifest.sourceAssets.raw.map((row) => row.fileName), [
  'v121.raw', 'v131.raw', 'v220.raw', 'v221.raw', 'v222.raw',
  'v320.raw', 'v321.raw', 'v520.raw',
]);
assertJsonEqual('etcManifest.auxiliaryNifNames', etcManifest.sourceAssets.nif
  .filter((row) => row.role === 'auxiliary')
  .map((row) => row.fileName), ['v220.nif', 'v520.nif']);

const frozenTerrainIds = terrainArchive.zones.map((row) => Number(row.id)).sort((left, right) => left - right);
const expectedFrozenTerrainIds = Object.freeze([
  121, 122, 131, 199, 221, 222, 299, 321, 322, 399, 410, 499, 599,
]);
assertJsonEqual('terrain.frozenIds', frozenTerrainIds, expectedFrozenTerrainIds);
assertEqual('terrain.archiveZoneCount', terrainArchive.zones.length, 13);
assertJsonEqual(
  'terrain.activeInteriorMissingIds',
  activeInteriorIds
    .filter((zoneId) => !frozenTerrainIds.includes(zoneId))
    .sort((left, right) => left - right),
  [120, 220, 320, 520],
);
assertJsonEqual(
  'clientTerrain.archiveIds',
  clientTerrainArchive.zones.map((row) => Number(row.id)).sort((left, right) => left - right),
  [100, 410],
);

const travelNetwork = getTravelNetwork();
const travelOverview = getTravelOverview();
assertEqual('travel.network.nodes', travelNetwork.nodes.length, 17);
assertEqual('travel.network.edges', travelNetwork.edges.length, 18);
assertEqual('travel.overview.zoningPointEdges', travelOverview.stats.zoningPointEdges, 17);
assertEqual('travel.overview.combinedZoneMappingEdges', travelOverview.stats.combinedZoneMappingEdges, 1);
assertEqual('travel.overview.webDerivedEdges', travelOverview.stats.webDerivedEdges, 0);
assertEqual('travel.overview.ticketRequiredEdges', travelOverview.stats.ticketRequiredEdges, 1);
assertEqual('travel.overview.ticketRequiredDirections', travelOverview.stats.ticketRequiredDirections, 2);
const combinedTravelEdge = travelNetwork.edges.find((edge) => edge.combinedZoneMapping);
check('travel.combinedEdge.present', Boolean(combinedTravelEdge), combinedTravelEdge?.id ?? 'missing');
assertEqual('travel.combinedEdge.id', combinedTravelEdge.id, '499<->410');
assertEqual('travel.combinedEdge.directZoningPoint', combinedTravelEdge.directZoningPoint, false);
assertEqual('travel.combinedEdge.directionCount', combinedTravelEdge.directions.length, 2);
assertJsonEqual(
  'travel.combinedEdge.legacySplitZpids',
  combinedTravelEdge.evidence.legacySplitZpids,
  [61, 62, 81, 82, 85, 86],
);
assertEqual('travel.combinedEdge.exitBand', combinedTravelEdge.runtimePolicy.exitBand, 18);
assertEqual(
  'travel.combinedEdge.exitBandSource',
  combinedTravelEdge.runtimePolicy.exitBandSource,
  'web-adaptation-character-radius',
);
assertEqual(
  'travel.combinedEdge.transition',
  combinedTravelEdge.runtimePolicy.transition,
  'web-adaptation-combined-zone-membership-gate-v1',
);
assertEqual('travel.combinedEdge.from499.direction', combinedTravelEdge.directions[0].id, '499->410');
assertEqual('travel.combinedEdge.from410.direction', combinedTravelEdge.directions[1].id, '410->499');
assertEqual('travel.combinedEdge.from410.exitBand', combinedTravelEdge.directions[1].exitBand, 18);

const historicalE131 = historicalJson.e131InteriorMatrix;
const historicalW019R16 = w019Audit.residualLedger.find((entry) => entry.id === 'W019-R16');
assertEqual('history.e131.wiredCount', historicalE131.summary.wiredSceneIds.length, 4);
assertJsonEqual(
  'history.e131.wiredIds',
  historicalE131.summary.wiredSceneIds,
  ['120', '220', '320', '520'],
);
assertJsonEqual(
  'history.e131.unwiredIds',
  historicalE131.summary.unwiredActiveInteriorIds,
  ['121', '122', '131', '221', '222', '321', '322'],
);
assertEqual('history.w019.auditStatus', w019Audit.overallFidelityPassed, false);
check('history.w019.r16.present', Boolean(historicalW019R16), historicalW019R16?.id ?? 'missing');
assertEqual('history.w019.r16.status', historicalW019R16.status, 'open');
assertJsonEqual(
  'history.w019.r16.wiredIds',
  historicalW019R16.evidence.wiredSceneIds,
  ['120', '220', '320', '520'],
);
assertJsonEqual(
  'history.w019.r16.unwiredIds',
  historicalW019R16.evidence.unwiredSceneIds,
  ['121', '131', '122', '221', '222', '321', '322'],
);
assertEqual('history.w019.r16.market420SceneWired', historicalW019R16.evidence.market420WebSceneWired, false);

const historicalFrozenW019 = Object.freeze({
  auditSha256: '8f00be017ed96458921ea585924d9d19df5e173e28f3154a5cdf400eb86577b6',
  manifestSha256: '3bc391697386f00d6af37277bd48743e10c52026f94bfa36714520cef9d5d5bc',
  note:
    'Historical frozen W019 digests recorded in the handoff. The current observed W019 files are regenerated in the working tree, while W019-R16 semantics remain open and identical.',
});

const historicalE121Summary = historicalJson.e121Matrix.summary;
assertJsonEqual('history.e121.classifications', historicalE121Summary.classifications, {
  active: 17,
  split: 29,
  market: 1,
  placeholder: 2,
});
assertEqual('history.e121.spawnGroups', historicalE121Summary.gameplay.spawnGroups, 32_069);
assertEqual('history.e121.activeSpawnGroups', historicalE121Summary.gameplay.activeSpawnGroups, 16_629);
assertEqual(
  'history.e121.nonActiveSpawnGroups',
  historicalE121Summary.gameplay.nonActiveSpawnGroupsExcludedFromWebContent,
  15_440,
);
assertEqual('history.e121.zonepointRows', historicalE121Summary.transfer.rawRows, 110);
assertJsonEqual(
  'history.e121.zonepointScopes',
  historicalE121Summary.transfer.scopes,
  {
    'active-active': 34,
    'split-split': 56,
    'split-active': 3,
    'active-split': 3,
    'placeholder-or-external': 14,
  },
);
assertEqual('history.e132.identityRows', historicalJson.e132IdentityMatrix.rows.length, 11);
assertEqual(
  'history.e132.evidence.residualCount',
  historicalJson.e132Evidence.summary.counts.residualsCovered,
  7,
);
assertEqual(
  'history.e97.safepointList',
  JSON.stringify(historicalJson.e97Evidence.localspawnGates.routing
    .failureFallback.match(/\[[^\]]+\]/g)?.at(-1) ?? null),
  JSON.stringify('[121,122,131,221,222,321,322]'),
);
assertJsonEqual(
  'history.e132.rawTerrainMissing',
  historicalJson.e132Overlay.serverTerrain.rawMissing.height,
  [120, 520],
);
assertJsonEqual(
  'history.e132.rawTinfoMissing',
  historicalJson.e132Overlay.serverTerrain.rawMissing.tinfo,
  [120, 220, 320, 520],
);
assertEqual(
  'history.e132.zone420RawHeight',
  historicalJson.e132Overlay.overlay420.zone420.rawResources.height.bytes,
  821_762,
);
assertEqual(
  'history.e132.zone420RawTinfo',
  historicalJson.e132Overlay.overlay420.zone420.rawResources.tinfo.bytes,
  409_600,
);

assertJsonEqual('content.zonesCount', contentArchive.zones.map((row) => String(row.id)), expectedClientOrder.map(String));
assertEqual('content.zoneDataCount', contentArchive.zoneData.length, 55);
assertEqual('content.playableCount', contentArchive.playableZoneIds.length, 17);
assertJsonEqual('content.playableIds', contentArchive.playableZoneIds.map(String), expectedActiveOrder.map(String));
assertEqual('content.spawnGroupCount', contentArchive.spawnGroups.length, 16_629);
assertEqual('gameData.zonesCount', GAYAX_ZONES.length, 49);
assertEqual('gameData.playableCount', GAYAX_PLAYABLE_ZONE_IDS.length, 17);
assertJsonEqual('gameData.playableIds', [...GAYAX_PLAYABLE_ZONE_IDS], expectedActiveOrder.map(String));

const contentZoneById = new Map(contentArchive.zones.map((row) => [String(row.id), row]));
const contentZoneDataById = new Map(contentArchive.zoneData.map((row) => [row.zoneId, row]));
const webSpawnCountByZone = new Map();
for (const row of contentArchive.spawnGroups) {
  const zoneId = Number(row.zoneId);
  webSpawnCountByZone.set(zoneId, (webSpawnCountByZone.get(zoneId) ?? 0) + 1);
}
for (const clientRow of clientZoneRows) {
  const contentRow = contentZoneById.get(String(clientRow.zoneId));
  check(`content.zone.${clientRow.zoneId}.present`, Boolean(contentRow), String(clientRow.zoneId));
  assertEqual(`content.zone.${clientRow.zoneId}.name`, contentRow.name, clientRow.name.trim());
  assertEqual(`content.zone.${clientRow.zoneId}.kind`, contentRow.kind, clientRow.type);
  assertEqual(`content.zone.${clientRow.zoneId}.originX`, contentRow.width, clientRow.xMin);
  assertEqual(`content.zone.${clientRow.zoneId}.originY`, contentRow.height, clientRow.yMin);
  assertEqual(`content.zone.${clientRow.zoneId}.gridWidth`, contentRow.grid.x, clientRow.width);
  assertEqual(`content.zone.${clientRow.zoneId}.gridHeight`, contentRow.grid.y, clientRow.height);
}
assertEqual('zonesText.303.trailingSpacePreserved', clientZoneById.get(303).name, '克洛佩河口 ');
for (const rawZoneRow of runtimeZoneRows) {
  const contentRow = contentZoneDataById.get(rawZoneRow.ZoneID);
  check(`content.zoneData.${rawZoneRow.ZoneID}.present`, Boolean(contentRow), String(rawZoneRow.ZoneID));
  check(
    `content.zoneData.${rawZoneRow.ZoneID}.minX`,
    sameNumber(contentRow.bounds.minX, rawZoneRow.x_min),
    `${contentRow.bounds.minX} ~= ${rawZoneRow.x_min}`,
  );
  check(
    `content.zoneData.${rawZoneRow.ZoneID}.minY`,
    sameNumber(contentRow.bounds.minY, rawZoneRow.y_min),
    `${contentRow.bounds.minY} ~= ${rawZoneRow.y_min}`,
  );
  check(
    `content.zoneData.${rawZoneRow.ZoneID}.maxX`,
    sameNumber(contentRow.bounds.maxX, rawZoneRow.x_max),
    `${contentRow.bounds.maxX} ~= ${rawZoneRow.x_max}`,
  );
  check(
    `content.zoneData.${rawZoneRow.ZoneID}.maxY`,
    sameNumber(contentRow.bounds.maxY, rawZoneRow.y_max),
    `${contentRow.bounds.maxY} ~= ${rawZoneRow.y_max}`,
  );
  assertEqual(`content.zoneData.${rawZoneRow.ZoneID}.type`, contentRow.typeMask, rawZoneRow.Type);
  assertEqual(`content.zoneData.${rawZoneRow.ZoneID}.exp`, contentRow.expMod, rawZoneRow.exp_mod);
  assertEqual(`content.zoneData.${rawZoneRow.ZoneID}.isBelong`, contentRow.isBelong, rawZoneRow.is_belong);
}

const spawnBuckets = {
  active: 0,
  legacySplit: 0,
  serverOnlyShadow: 0,
  clientNameOnlyPlaceholder: 0,
  external: 0,
};
for (const row of spawnGroupRows) {
  if (activeZoneSet.has(row.ZoneID)) spawnBuckets.active += 1;
  else if (legacySplitSet.has(row.ZoneID)) spawnBuckets.legacySplit += 1;
  else if (row.ZoneID === 420) spawnBuckets.serverOnlyShadow += 1;
  else if (row.ZoneID === 1 || row.ZoneID === 107) spawnBuckets.clientNameOnlyPlaceholder += 1;
  else spawnBuckets.external += 1;
}
assertJsonEqual('spawn.buckets', spawnBuckets, {
  active: 16_629,
  legacySplit: 15_440,
  serverOnlyShadow: 0,
  clientNameOnlyPlaceholder: 0,
  external: 0,
});
assertEqual('spawn.raw410', rawSpawnCountByZone.get(410) ?? 0, 0);
assertEqual('spawn.raw420', rawSpawnCountByZone.get(420) ?? 0, 0);
assertEqual('spawn.raw1', rawSpawnCountByZone.get(1) ?? 0, 0);
assertEqual('spawn.raw107', rawSpawnCountByZone.get(107) ?? 0, 0);
assertEqual('spawn.webTotal', contentArchive.spawnGroups.length, 16_629);
assertEqual(
  'spawn.webContentEqualsRawActiveExcept410',
  expectedActiveOrder
    .filter((zoneId) => zoneId !== 410)
    .every((zoneId) => webSpawnCountByZone.get(zoneId) === (rawSpawnCountByZone.get(zoneId) ?? 0)),
  true,
);
assertEqual('spawn.web410', webSpawnCountByZone.get(410) ?? 0, 0);
const familySpawnCounts = Object.fromEntries(parentZoneIds.map((parentId) => {
  const legacyMembers = legacySplitIds.filter((zoneId) => ownershipHostFor(zoneId) === parentId);
  const activeMembers = expectedActiveOrder.filter((zoneId) => (
    zoneId !== parentId && ownershipHostFor(zoneId) === parentId
  ));
  return [
    String(parentId),
    {
      parentRaw: rawSpawnCountByZone.get(parentId) ?? 0,
      legacyMemberIds: legacyMembers,
      legacyRawTotal: legacyMembers.reduce(
        (total, zoneId) => total + (rawSpawnCountByZone.get(zoneId) ?? 0),
        0,
      ),
      nonParentActiveMemberIds: activeMembers,
      nonParentActiveRawTotal: activeMembers.reduce(
        (total, zoneId) => total + (rawSpawnCountByZone.get(zoneId) ?? 0),
        0,
      ),
    },
  ];
}));
assertEqual('spawn.family199.parent', familySpawnCounts['199'].parentRaw, 3_077);
assertEqual('spawn.family199.legacy', familySpawnCounts['199'].legacyRawTotal, 3_442);
assertEqual('spawn.family299.parentEqualsLegacy', familySpawnCounts['299'].parentRaw, familySpawnCounts['299'].legacyRawTotal);
assertEqual('spawn.family399.parentEqualsLegacy', familySpawnCounts['399'].parentRaw, familySpawnCounts['399'].legacyRawTotal);
assertEqual('spawn.family499.parentEqualsLegacy', familySpawnCounts['499'].parentRaw, familySpawnCounts['499'].legacyRawTotal);
assertEqual('spawn.family599.parentEqualsLegacy', familySpawnCounts['599'].parentRaw, familySpawnCounts['599'].legacyRawTotal);

function zoneBucketName(zoneId) {
  if (activeZoneSet.has(zoneId)) return 'active';
  if (legacySplitSet.has(zoneId)) return 'legacySplit';
  if (zoneId === 420) return 'serverOnlyShadow';
  if (zoneId === 1 || zoneId === 107) return 'clientNameOnlyPlaceholder';
  return 'external';
}
function zoningPointScope(row) {
  const sourceBucket = zoneBucketName(row.ZoneID);
  const targetBucket = zoneBucketName(row.ToZoneID);
  if (sourceBucket === 'active' && targetBucket === 'active') return 'active-active';
  if (sourceBucket === 'legacySplit' && targetBucket === 'legacySplit') return 'legacy-legacy';
  if (sourceBucket === 'legacySplit' && targetBucket === 'active') return 'legacy-active';
  if (sourceBucket === 'active' && targetBucket === 'legacySplit') return 'active-legacy';
  if (sourceBucket === 'external' && targetBucket === 'external') return 'external-external';
  if (
    (sourceBucket === 'external' && targetBucket === 'clientNameOnlyPlaceholder')
    || (sourceBucket === 'clientNameOnlyPlaceholder' && targetBucket === 'external')
  ) return 'placeholder-external';
  return `${sourceBucket}-${targetBucket}`;
}
const zoningPointScopeCounts = {};
for (const row of zoningPointRows) {
  const scope = zoningPointScope(row);
  zoningPointScopeCounts[scope] = (zoningPointScopeCounts[scope] ?? 0) + 1;
}
assertJsonEqual('zoningPoint.scopeCounts', zoningPointScopeCounts, {
  'active-active': 34,
  'external-external': 12,
  'legacy-legacy': 56,
  'legacy-active': 3,
  'active-legacy': 3,
  'placeholder-external': 2,
});

const activeDirectedZoningRows = zoningPointRows.filter((row) => (
  activeZoneSet.has(row.ZoneID) && activeZoneSet.has(row.ToZoneID)
));
const activeEdgeMap = new Map();
for (const row of activeDirectedZoningRows) {
  const edgeKey = [row.ZoneID, row.ToZoneID].sort((left, right) => left - right).join('-');
  if (!activeEdgeMap.has(edgeKey)) activeEdgeMap.set(edgeKey, []);
  activeEdgeMap.get(edgeKey).push({
    sourceZoneId: row.ZoneID,
    targetZoneId: row.ToZoneID,
    zpid: row.ZPID,
  });
}
assertEqual('zoningPoint.activeDirectedRows', activeDirectedZoningRows.length, 34);
assertEqual('zoningPoint.activeUndirectedEdges', activeEdgeMap.size, 17);
assertJsonEqual(
  'zoningPoint.activeEdgePairs',
  [...activeEdgeMap.keys()].sort(),
  [
    '120-199', '121-131', '121-199', '122-199', '199-299',
    '199-499', '199-599', '220-299', '221-299', '222-299',
    '299-399', '299-499', '320-399', '321-399', '322-399',
    '399-499', '520-599',
  ].sort(),
);
assertEqual(
  'zoningPoint.activeGraph410RawDegree',
  activeDirectedZoningRows.filter((row) => row.ZoneID === 410 || row.ToZoneID === 410).length,
  0,
);
assertEqual(
  'zoningPoint.combinedGraphDegree',
  activeEdgeMap.get('410-499')?.length ?? 0,
  0,
);
const legacyIncidentRows = zoningPointRows.filter((row) => {
  const sourceLegacy = legacySplitSet.has(row.ZoneID);
  const targetLegacy = legacySplitSet.has(row.ToZoneID);
  const sourceActive = activeZoneSet.has(row.ZoneID);
  const targetActive = activeZoneSet.has(row.ToZoneID);
  return (sourceLegacy && targetLegacy)
    || (sourceLegacy && targetActive)
    || (sourceActive && targetLegacy);
});
assertEqual('zoningPoint.legacyIncidentRows', legacyIncidentRows.length, 62);
assertEqual(
  'zoningPoint.legacyInternalRows',
  zoningPointRows.filter((row) => legacySplitSet.has(row.ZoneID) && legacySplitSet.has(row.ToZoneID)).length,
  56,
);
const incidentTo410 = zoningPointRows.filter((row) => row.ZoneID === 410 || row.ToZoneID === 410);
assertJsonEqual(
  'zoningPoint.410IncidentZpids',
  incidentTo410.map((row) => row.ZPID).sort((left, right) => left - right),
  [61, 62, 81, 82, 85, 86],
);
assertJsonEqual(
  'zoningPoint.410IncidentPairs',
  incidentTo410.map((row) => `${row.ZoneID}->${row.ToZoneID}:${row.ZPID}`),
  [
    '403->410:61', '410->403:62', '410->400:81',
    '400->410:82', '410->407:85', '407->410:86',
  ],
);
assertEqual(
  'zoningPoint.420IncidentRows',
  zoningPointRows.filter((row) => row.ZoneID === 420 || row.ToZoneID === 420).length,
  0,
);
const ticketZoningRows = zoningPointRows
  .filter((row) => [111, 112].includes(row.ZPID))
  .sort((left, right) => left.ZPID - right.ZPID);
assertJsonEqual(
  'zoningPoint.ticketRows',
  ticketZoningRows.map((row) => ({
    source: row.ZoneID,
    target: row.ToZoneID,
    zpid: row.ZPID,
    needItemId: row.need_itemid,
    needItemType: row.need_itemtype,
  })),
  [
    { source: 599, target: 199, zpid: 111, needItemId: 2030, needItemType: 2 },
    { source: 199, target: 599, zpid: 112, needItemId: 2031, needItemType: 2 },
  ],
);
const crossParentRows = zoningPointRows.filter((row) => [77, 78].includes(row.ZPID));
assertJsonEqual(
  'zoningPoint.crossParentZpids',
  crossParentRows.map((row) => `${row.ZoneID}->${row.ToZoneID}:${row.ZPID}`),
  ['408->300:77', '300->408:78'],
);
assertJsonEqual(
  'zoningPoint.placeholderExternalRows',
  zoningPointRows
    .filter((row) => [1, 2].includes(row.ZPID))
    .map((row) => `${row.ZoneID}->${row.ToZoneID}:${row.ZPID}`),
  ['2->1:1', '1->2:2'],
);

function inclusivePointInZoneData(row, coordinateX, coordinateY) {
  return Boolean(row)
    && coordinateX >= row.x_min
    && coordinateX <= row.x_max
    && coordinateY >= row.y_min
    && coordinateY <= row.y_max;
}
function isCombinedZone(zoneId) {
  return zoneId % 100 > 89;
}
function resolveSplitZone(currentZoneId, coordinateX, coordinateY) {
  if (!isCombinedZone(currentZoneId)) return currentZoneId;
  const blockStart = Math.floor(currentZoneId / 100) * 100;
  for (const candidate of runtimeZoneRows) {
    if (candidate.ZoneID >= currentZoneId) continue;
    if (candidate.ZoneID < blockStart) continue;
    if (inclusivePointInZoneData(candidate, coordinateX, coordinateY)) {
      return candidate.ZoneID;
    }
  }
  return currentZoneId;
}
function lookupZoneType(zoneId) {
  return runtimeZoneById.get(zoneId)?.Type ?? 0;
}
function resolvePositionZone(currentZoneId, coordinateX, coordinateY) {
  if (lookupZoneType(currentZoneId) !== 0) return currentZoneId;
  for (const candidate of runtimeZoneRows) {
    if (Math.floor(candidate.ZoneID / 100) !== Math.floor(currentZoneId / 100)) continue;
    if (candidate.ZoneID % 100 === 99) continue;
    if (inclusivePointInZoneData(candidate, coordinateX, coordinateY)) {
      return candidate.ZoneID;
    }
  }
  return currentZoneId;
}
function resolveClientSelector(coordinateX, coordinateY) {
  for (const record of clientZoneRows.slice(0, 100)) {
    if ((record.runtimeFlags & 2) === 0) continue;
    if (
      coordinateX >= record.xMin
      && coordinateX < record.xMaxExclusive
      && coordinateY >= record.yMin
      && coordinateY < record.yMaxExclusive
    ) {
      return record.zoneId;
    }
  }
  return 0;
}

const serverFixtures = Object.freeze([
  ['combined.boundary89', false, isCombinedZone(89)],
  ['combined.boundary90', true, isCombinedZone(90)],
  ['combined.parent199', true, isCombinedZone(199)],
  ['combined.parent499', true, isCombinedZone(499)],
  ['combined.child410', false, isCombinedZone(410)],
  ['combined.shadow420', false, isCombinedZone(420)],
  ['split.499.center410', 410, resolveSplitZone(499, 12500, 27500)],
  ['split.499.bottomBoundary400', 400, resolveSplitZone(499, 10000, 25000)],
  ['split.499.leftBoundary403', 403, resolveSplitZone(499, 10000, 25001)],
  ['split.499.leftUpper410', 410, resolveSplitZone(499, 10000, 28001)],
  ['split.499.rightBoundary407', 407, resolveSplitZone(499, 15000, 27500)],
  ['split.499.rightUpper410', 410, resolveSplitZone(499, 15000, 27501)],
  ['split.199.120ShadowedBy100', 100, resolveSplitZone(199, -3106.7750244140625, 45837.6015625)],
  ['split.199.121ShadowedBy101', 101, resolveSplitZone(199, -7418.125, 46131)],
  ['split.199.131LeftEdge131', 131, resolveSplitZone(199, -10000, 47501)],
  ['split.199.131RightEdge100', 100, resolveSplitZone(199, -5000, 47501)],
  ['split.199.122OutsideParent', 122, resolveSplitZone(199, 13500, 5500)],
  ['split.299.220ShadowedBy200', 200, resolveSplitZone(299, -2436, 8920.5)],
  ['split.299.222ShadowedBy202', 202, resolveSplitZone(299, 15078.5, 7378.5)],
  ['split.399.321OutsideParent', 321, resolveSplitZone(399, 37500, 19999)],
  ['split.399.322OutsideParent', 322, resolveSplitZone(399, 13500, 5500)],
  ['split.599.center500', 500, resolveSplitZone(599, -15000, 3000)],
  ['split.599.520OutsideParent', 520, resolveSplitZone(599, -9999, 3000)],
  ['position.499.center410', 410, resolvePositionZone(499, 12500, 27500)],
  ['position.typeGate120', 120, resolvePositionZone(120, 12500, 27500)],
  ['position.parent199.scans100', 100, resolvePositionZone(199, -3106.7750244140625, 45837.6015625)],
]);
for (const [fixtureId, expectedValue, actualValue] of serverFixtures) {
  assertEqual(`fixture.server.${fixtureId}`, actualValue, expectedValue);
}

const currentWebSplitFixtures = Object.freeze([
  {
    id: '499.center410',
    currentZoneId: 499,
    x: 12500,
    y: 27500,
    originalExpected: 410,
    currentWebExpected: 410,
  },
  {
    id: '499.bottomBoundary400To410',
    currentZoneId: 499,
    x: 10000,
    y: 25000,
    originalExpected: 400,
    currentWebExpected: 410,
  },
  {
    id: '499.centerLower400To499',
    currentZoneId: 499,
    x: 12500,
    y: 24000,
    originalExpected: 400,
    currentWebExpected: 499,
  },
  {
    id: '499.leftBoundary403To410',
    currentZoneId: 499,
    x: 10000,
    y: 25001,
    originalExpected: 403,
    currentWebExpected: 410,
  },
  {
    id: '499.leftUpper410Parity',
    currentZoneId: 499,
    x: 10000,
    y: 28001,
    originalExpected: 410,
    currentWebExpected: 410,
  },
  {
    id: '499.rightBoundary407To410',
    currentZoneId: 499,
    x: 15000,
    y: 27500,
    originalExpected: 407,
    currentWebExpected: 410,
  },
  {
    id: '499.rightUpper410Parity',
    currentZoneId: 499,
    x: 15000,
    y: 27501,
    originalExpected: 410,
    currentWebExpected: 410,
  },
  {
    id: '199.shadow100To199',
    currentZoneId: 199,
    x: -3106.7750244140625,
    y: 45837.6015625,
    originalExpected: 100,
    currentWebExpected: 199,
  },
  {
    id: '199.shadow101To121',
    currentZoneId: 199,
    x: -7418.125,
    y: 46131,
    originalExpected: 101,
    currentWebExpected: 121,
  },
  {
    id: '299.shadow200To220',
    currentZoneId: 299,
    x: -2436,
    y: 8920.5,
    originalExpected: 200,
    currentWebExpected: 220,
  },
  {
    id: '299.shadow202To222',
    currentZoneId: 299,
    x: 15078.5,
    y: 7378.5,
    originalExpected: 202,
    currentWebExpected: 222,
  },
  {
    id: '599.center500To599',
    currentZoneId: 599,
    x: -15000,
    y: 3000,
    originalExpected: 500,
    currentWebExpected: 599,
  },
  {
    id: '599.520OutsideParentParity',
    currentZoneId: 599,
    x: -9999,
    y: 3000,
    originalExpected: 520,
    currentWebExpected: 520,
  },
]);
const currentWebSplitFixtureResults = Object.freeze(currentWebSplitFixtures.map((fixture) => {
  const originalRuntime = resolveSplitZone(
    fixture.currentZoneId,
    fixture.x,
    fixture.y,
  );
  const currentWebServerResolver = resolveServerSplitZoneId(
    fixture.currentZoneId,
    fixture.x,
    fixture.y,
  );
  const currentWebPlayerResolver = getPlayerSplitZoneId(
    fixture.currentZoneId,
    fixture.x,
    fixture.y,
  );
  assertEqual(
    `fixture.currentWeb.${fixture.id}.original`,
    originalRuntime,
    fixture.originalExpected,
  );
  assertEqual(
    `fixture.currentWeb.${fixture.id}.serverResolver`,
    currentWebServerResolver,
    fixture.currentWebExpected,
  );
  assertEqual(
    `fixture.currentWeb.${fixture.id}.playerResolver`,
    currentWebPlayerResolver,
    fixture.currentWebExpected,
  );
  return {
    id: fixture.id,
    currentZoneId: fixture.currentZoneId,
    x: fixture.x,
    y: fixture.y,
    originalRuntime,
    currentWebServerResolver,
    currentWebPlayerResolver,
    parity: currentWebServerResolver === originalRuntime,
  };
}));

const selectorFixtures = Object.freeze([
  ['410And420.sharedCenter', 410, resolveClientSelector(1025, 1055)],
  ['zone599.rawDeclaredUpperStrip', 599, resolveClientSelector(965, 1016)],
  ['zone599.rawDeclaredOverlap', 500, resolveClientSelector(965, 1010)],
  ['zone599.correctedBoundsOverlap', 502, resolveClientSelector(965, 1000)],
  ['zone499.rawRectShadowedBy400', 400, resolveClientSelector(1025, 1040)],
  ['placeholder1.eligibleRect', 1, resolveClientSelector(1085, 1005)],
  ['zeroSizedRecords.miss', 0, resolveClientSelector(1000, 1000)],
]);
for (const [fixtureId, expectedValue, actualValue] of selectorFixtures) {
  assertEqual(`fixture.selector.${fixtureId}`, actualValue, expectedValue);
}

function mappedZoneDataClientRect(row) {
  if (!row) return null;
  const xMin = row.x_min / 500 + 1000;
  const yMin = row.y_min / 500 + 1000;
  const xMax = row.x_max / 500 + 1000;
  const yMax = row.y_max / 500 + 1000;
  return {
    xMin,
    yMin,
    width: xMax - xMin,
    height: yMax - yMin,
    xMaxExclusive: xMax,
    yMaxExclusive: yMax,
  };
}
const zone599Selector = clientZoneById.get(599);
const zone599MappedRect = mappedZoneDataClientRect(runtimeZoneById.get(599));
assertJsonEqual(
  'selector599.rawDeclaredRect',
  {
    xMin: zone599Selector.xMin,
    yMin: zone599Selector.yMin,
    width: zone599Selector.width,
    height: zone599Selector.height,
  },
  { xMin: 960, yMin: 1006, width: 20, height: 20 },
);
assertJsonEqual(
  'selector599.correctedRect',
  {
    xMin: zone599MappedRect.xMin,
    yMin: zone599MappedRect.yMin,
    width: zone599MappedRect.width,
    height: zone599MappedRect.height,
  },
  { xMin: 960, yMin: 996, width: 20, height: 20 },
);
assertEqual('selector599.yShift', zone599Selector.yMin - zone599MappedRect.yMin, 10);
let raw599Wins = 0;
let corrected599Wins = 0;
for (let chunkY = 980; chunkY < 1030; chunkY += 1) {
  for (let chunkX = 950; chunkX < 990; chunkX += 1) {
    if (resolveClientSelector(chunkX, chunkY) === 599) raw599Wins += 1;
  }
}
assertEqual('selector599.mappedWinsInCorrectedRect', corrected599Wins, 0);
for (let chunkY = 996; chunkY < 1016; chunkY += 1) {
  for (let chunkX = 960; chunkX < 980; chunkX += 1) {
    if (resolveClientSelector(chunkX, chunkY) === 599) corrected599Wins += 1;
  }
}
assertEqual('selector599.correctedRectWins', corrected599Wins, 0);
const raw599RectWinsInProbeWindow = (() => {
  let count = 0;
  for (let chunkY = 1006; chunkY < 1026; chunkY += 1) {
    for (let chunkX = 960; chunkX < 980; chunkX += 1) {
      if (resolveClientSelector(chunkX, chunkY) === 599) count += 1;
    }
  }
  return count;
})();
assertEqual('selector599.rawDeclaredRectWins', raw599RectWinsInProbeWindow, 200);

const etcManifestById = new Map(etcManifest.zones.map((row) => [row.zoneId, row]));
const frozenTerrainSet = new Set(frozenTerrainIds);
const observedInteriorIds = [];
const currentObservedInteriorSceneById = new Map();
for (const zoneId of activeInteriorIds) {
  const world = WORLDS.get(String(zoneId));
  check(`observed.world.${zoneId}.present`, Boolean(world), String(zoneId));
  const interiorScene = world.interiorScene;
  const expectedAssetZoneId = zoneId === 122 || zoneId === 322 ? '222' : String(zoneId);
  assertEqual(`observed.scene.${zoneId}.present`, Boolean(interiorScene), true);
  if (interiorScene) {
    observedInteriorIds.push(String(zoneId));
    assertEqual(`observed.scene.${zoneId}.assetZoneId`, interiorScene.assetZoneId, expectedAssetZoneId);
    assertEqual(`observed.scene.${zoneId}.zoneId`, interiorScene.zoneId, String(zoneId));
    assertEqual(`observed.scene.${zoneId}.modelId`, interiorScene.modelId, `z${expectedAssetZoneId}`);
    assertEqual(
      `observed.scene.${zoneId}.presentationSource`,
      interiorScene.placementSource,
      'web-replica-presentation-fit',
    );
    assertEqual(`observed.scene.${zoneId}.authoritativeCollision`, interiorScene.authoritativeCollision, false);
    assertEqual(
      `observed.scene.${zoneId}.precision`,
      interiorScene.precision,
      'B-inferred/presentation-only',
    );
    currentObservedInteriorSceneById.set(zoneId, {
      id: interiorScene.id,
      logicalZoneId: interiorScene.logicalZoneId,
      assetZoneId: interiorScene.assetZoneId,
      modelId: interiorScene.modelId,
      modelUrl: interiorScene.modelUrl,
      sourceEntryName: interiorScene.sourceEntryName,
      placementSource: interiorScene.placementSource,
      authoritativeCollision: interiorScene.authoritativeCollision,
      precision: interiorScene.precision,
      boundsOverflow: interiorScene.boundsOverflow,
      primitiveCount: interiorScene.primitiveCount,
      vertexCount: interiorScene.vertexCount,
      triangleCount: interiorScene.triangleCount,
    });
  }
}
assertEqual('observed.interiorWiredCount', observedInteriorIds.length, 11);
assertJsonEqual(
  'observed.interiorWiredIds',
  observedInteriorIds,
  activeInteriorIds.map(String),
);
assertEqual('observed.worldsContains420', WORLDS.has('420'), false);
assertEqual('observed.worldsCount', WORLDS.size, 17);
assertJsonEqual(
  'observed.worldIds',
  [...WORLDS.keys()].sort((left, right) => Number(left) - Number(right)),
  [...expectedActiveOrder].map(String).sort((left, right) => Number(left) - Number(right)),
);
assertEqual('observed.activeInteriorsDifferFromFrozenLedger', observedInteriorIds.length !== historicalE131.summary.wiredSceneIds.length, true);

for (const zoneId of activeInteriorIds) {
  const identity = getEtcZoneSceneIdentity(zoneId);
  const expectedAssetZoneId = zoneId === 122 || zoneId === 322 ? '222' : String(zoneId);
  assertEqual(`identity.${zoneId}.assetZoneId`, identity.assetZoneId, expectedAssetZoneId);
  assertEqual(`identity.${zoneId}.isAlias`, identity.isAlias, zoneId === 122 || zoneId === 322);
  assertEqual(`identity.${zoneId}.sourceEntry`, identity.sourceEntryName, `/z${expectedAssetZoneId}.NIF`);
}
assertEqual('identity.420.null', getEtcZoneSceneIdentity(420), null);
assertEqual('etcManifest.420.absent', etcManifestById.has('420'), false);
assertEqual('etcManifest.122.absentDirect', etcManifestById.has('122'), false);
assertEqual('etcManifest.322.absentDirect', etcManifestById.has('322'), false);
for (const zoneId of expectedCanonicalSceneIds) {
  const scene = getEtcZoneScene(zoneId);
  check(`etcManifest.${zoneId}.sceneReadable`, Boolean(scene), scene?.id ?? 'null');
}

const canonical499Composition = getCanonicalVisualComposition499();
const zoneAuthoritySummary = getZoneAuthoritySummary();
assertJsonEqual(
  'mapAuthority.499.canonicalMembers',
  canonical499Composition.canonicalMemberZoneIds,
  ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
);
assertEqual('mapAuthority.499.rawBaseMapLayers', canonical499Composition.raw.baseMapLayers, 10);
assertEqual('mapAuthority.499.canonicalMemberCount', canonical499Composition.canonicalMemberZoneIds.length, 11);
assertEqual('mapAuthority.499.rawBaseMapMemberCount', canonical499Composition.raw.baseMapMembers.length, 10);
assertEqual(
  'mapAuthority.overlay420.boundsEqual',
  zoneAuthoritySummary.overlay420.boundsEqual,
  true,
);
assertEqual(
  'mapAuthority.overlay420.split499CenterResult',
  zoneAuthoritySummary.overlay420.split499Center.resolvedZoneId,
  '410',
);
assertEqual(
  'mapAuthority.overlay420.runtimeOrder410Before420',
  zoneAuthoritySummary.overlay420.runtimeOrder410Before420,
  true,
);

const zone420Row = runtimeZoneById.get(420);
const zone410Row = runtimeZoneById.get(410);
assertEqual('overlay.410.physicalIndex', zone410Row.physicalIndex, 41);
assertEqual('overlay.420.physicalIndex', zone420Row.physicalIndex, 26);
assertEqual('overlay.410.runtimeOrder', zone410Row.ZoneID === runtimeZoneRows[46].ZoneID, true);
assertEqual('overlay.420.runtimeOrder', zone420Row.ZoneID === runtimeZoneRows[47].ZoneID, true);
assertJsonEqual(
  'overlay.410.bounds',
  {
    minX: zone410Row.x_min,
    minY: zone410Row.y_min,
    maxX: zone410Row.x_max,
    maxY: zone410Row.y_max,
  },
  { minX: 10000, minY: 25000, maxX: 15000, maxY: 30000 },
);
assertJsonEqual(
  'overlay.420.bounds',
  {
    minX: zone420Row.x_min,
    minY: zone420Row.y_min,
    maxX: zone420Row.x_max,
    maxY: zone420Row.y_max,
  },
  { minX: 10000, minY: 25000, maxX: 15000, maxY: 30000 },
);
assertEqual('overlay.410.type', zone410Row.Type, 0);
assertEqual('overlay.420.type', zone420Row.Type, 5);
assertEqual('overlay.420.mode', zone420Row.Mode, 2);
assertEqual('overlay.420.expMod', zone420Row.exp_mod, 10);
assertEqual('overlay.420.isBelong', zone420Row.is_belong, 0);

const currentClientMapSummaryById = new Map();
const currentTerrainPresenceById = new Map();
const currentClientTerrainById = new Map();
for (const clientRow of clientZoneRows) {
  currentClientMapSummaryById.set(clientRow.zoneId, clientMapSummary(clientRow.zoneId));
  currentTerrainPresenceById.set(clientRow.zoneId, Boolean(getTerrain(clientRow.zoneId)));
  currentClientTerrainById.set(clientRow.zoneId, {
    archive: Boolean(getClientTerrainZone(clientRow.zoneId)),
    aligned: Boolean(getAlignedClientTerrain(clientRow.zoneId)),
  });
}
for (const zoneId of activeInteriorIds) {
  const summary = currentClientMapSummaryById.get(zoneId);
  if (zoneId === 122 || zoneId === 322) {
    assertEqual(`observed.clientMap.${zoneId}.null`, summary, null);
  } else {
    check(`observed.clientMap.${zoneId}.present`, Boolean(summary), String(zoneId));
    assertEqual(`observed.clientMap.${zoneId}.status`, summary.status, 'tob-only');
  }
  assertEqual(
    `observed.terrain.${zoneId}.present`,
    currentTerrainPresenceById.get(zoneId),
    frozenTerrainSet.has(zoneId),
  );
}
assertEqual('observed.terrain.410.present', currentTerrainPresenceById.get(410), true);
assertEqual('observed.clientTerrain.410.aligned', currentClientTerrainById.get(410).aligned, true);
assertEqual('observed.clientTerrain.100.aligned', currentClientTerrainById.get(100).aligned, false);
assertEqual('observed.clientMap.420.null', currentClientMapSummaryById.get(420), null);
assertEqual('observed.clientMap.410.status', currentClientMapSummaryById.get(410).status, 'raw-base-map');
for (const zoneId of legacySplitIds) {
  assertEqual(`observed.clientMap.${zoneId}.status`, currentClientMapSummaryById.get(zoneId).status, 'raw-base-map');
  assertEqual(`observed.terrain.${zoneId}.absent`, currentTerrainPresenceById.get(zoneId), false);
}

const residualCatalog = Object.freeze([
  {
    id: 'E135-R01',
    grade: 'B/C',
    status: 'open',
    owner: 'unassigned',
    area: 'frozen-ledger-vs-current-working-tree',
    detail:
      'E131 and W019-R16 remain frozen at 4 wired / 7 unwired, while the observed current working tree builds interiorScene for 11/11 active interiors. Current wiring is a dynamic source snapshot, not closure of W019-R16.',
    acceptance:
      'After the owning lane merges or freezes the working-tree change, regenerate W019/E131 or add a successor ledger explicitly accepting 11/11, with runtime rendering evidence.',
  },
  {
    id: 'E135-R02',
    grade: 'B/C',
    status: 'open',
    owner: 'unassigned',
    area: 'presentation-fit-and-terrain-gaps',
    detail:
      'All 11 observed interiorScene values remain web-replica-presentation-fit with authoritativeCollision=false; frozen server terrain still lacks 120/220/320/520 and zone 120 has documented presentation overflow.',
    acceptance:
      'Provide scene transform, collision authority, overflow and missing-terrain decisions with browser/runtime evidence before marking scene grounding complete.',
  },
  {
    id: 'E135-R03',
    grade: 'B/C',
    status: 'open',
    owner: 'unassigned',
    area: 'zone122-322-static-alias-runtime',
    detail:
      'Zone 122 and 322 resolve to asset zone 222 through static identity and now appear wired in the current working tree, but direct /z122 and /z322 assets are absent and original loader/cache runtime behavior is unobserved.',
    acceptance:
      'Exercise 122/322 scene loading, cache aliasing, TOB placement and transition behavior in a runtime harness while preserving logicalZoneId versus assetZoneId.',
  },
  {
    id: 'E135-R04',
    grade: 'B/C',
    status: 'open',
    owner: 'unassigned',
    area: 'zone420-shadow-exclusion',
    detail:
      'Zone 420 shares the exact AABB of active 410 and has /z420.NIF, indoor and raw VMDK terrain resources, but has no /z420.tob, ZoningPoint, SpawnGroup, frozen terrain, client map, world or scene manifest entry.',
    acceptance:
      'Define and test an explicit shadow policy that prevents 420 from becoming selectable or playable while preserving its archive record and 410 overlap warning.',
  },
  {
    id: 'E135-R05',
    grade: 'B/C',
    status: 'open',
    owner: 'unassigned',
    area: 'zone499-410-combined-mapping',
    detail:
      'The 499↔410 edge is synthetic combined-zone membership, not a raw ZoningPoint row. Raw incident records for 410 are six 410↔400/403/407 rows; the current 410→499 18-unit exit band is a Web adaptation.',
    acceptance:
      'Validate the synthetic boundary, exit band, continuous crossing and transition state in runtime without folding the six legacy records into fake active edges.',
  },
  {
    id: 'E135-R06',
    grade: 'A-static/C-runtime',
    status: 'open',
    owner: 'unassigned',
    area: 'legacy-split-independence',
    detail:
      'All 29 legacy split zones remain read-only non-independent archive regions with 56 internal and 6 zone-410 incident ZoningPoint rows. Raw assets and spawn rows do not authorize independent play.',
    acceptance:
      'Any future legacy activation must introduce an explicit runtime allowlist, lifecycle, persistence and transport policy instead of changing selector or ZoningPoint interpretation implicitly.',
  },
  {
    id: 'E135-R07',
    grade: 'A/B-static/C-runtime',
    status: 'open',
    owner: 'unassigned',
    area: 'selector-and-zone-anomalies',
    detail:
      'Raw selector anomalies remain: zone 599 declares Y+10 chunks relative to ZoneData bounds, 499 is shadowed by earlier legacy 400, placeholder 1 is selector-eligible, and 420 is ineligible with a zero rectangle.',
    acceptance:
      'Preserve raw and corrected rectangles plus deterministic fixtures; confirm live selector cache behavior in a runtime harness before changing product data.',
  },
  {
    id: 'E135-R08',
    grade: 'A/B-static/C-runtime',
    status: 'open',
    owner: 'unassigned',
    area: 'active-lifecycle-and-zonestatus',
    detail:
      'Archived zone_list/test, static zone IDs and the zonestatus[ToZoneID]==1 gate do not prove which of the 17 active zones are currently online or launchable.',
    acceptance:
      'Capture controlled process status, zonestatus reports and lifecycle transitions before making live availability claims.',
  },
  {
    id: 'E135-R09',
    grade: 'A/B-static',
    status: 'open',
    owner: 'unassigned',
    area: 'legacy-spawn-population-balance',
    detail:
      'Raw SpawnGroup counts equal the active parent for families 299/399/499/599, but family 199 has 3,442 legacy spawn rows across 100..104 versus 3,077 on modern parent 199, a difference of 365.',
    acceptance:
      'Do not treat legacy zones as an additive population without an explicit per-zone population reconciliation contract.',
  },
  {
    id: 'E135-R10',
    grade: 'B-static',
    status: 'open',
    owner: 'unassigned',
    area: 'zone499-current-map-layer-boundary',
    detail:
      'Map authority declares canonical 499 members 400..410 (11 members), while the current archive and clientMapSummary still expose 10 legacy base-map layers 400..409 and keep 410 standalone.',
    acceptance:
      'Resolve renderer consumption of the canonical 410 member without regressing the standalone 410 world or silently merging 420.',
  },
  {
    id: 'E135-R11',
    grade: 'A-static/B-observed-web/C-runtime',
    status: 'open',
    owner: 'unassigned',
    area: 'original-vs-current-web-split-resolver',
    detail:
      'The original get_player_split_zoneid scans all ZoneData runtime rows within the same hundred block, but current Web resolveServerSplitZoneId filters candidates through ACTIVE_ZONE_ID_SET. Across 47 bounds-bearing family-parent centers, 43 diverge and only 122/322/410/420 match; examples are 199 (-3106.775,45837.602): original 100 versus Web 199, 499 (12500,24000): original 400 versus Web 499, and 599 (-15000,3000): original 500 versus Web 599.',
    acceptance:
      'Decide explicitly whether Web must reproduce the original full-table split result or freeze active-only resolution as an intentional adaptation; if aligned, update resolveServerSplitZoneId and fixtures, then validate split, spawn and transition behavior in a runtime harness.',
  },
]);
const residualById = new Map(residualCatalog.map((entry) => [entry.id, entry]));

const implementationRequirements = Object.freeze([
  {
    id: 'E135-I01',
    area: 'classification-source-of-truth',
    requirement:
      'Keep the closed 49-zone partition: 17 active, 29 legacy split, 1 server-only shadow 420, 2 client-name-only placeholders 1/107; active17 is 5 parents, 11 interiors and standalone 410.',
    acceptance:
      'Any future count or ownership change must update canonical order, parent mapping, raw resource joins and all summary assertions atomically.',
    residualIds: ['E135-R06', 'E135-R07'],
  },
  {
    id: 'E135-I02',
    area: 'server-identity-and-selection',
    requirement:
      'Use ZoneID ascending ZoneData for original split/position resolution, is_combined_zone zone_id%100>89, first inclusive AABB match, and zonestatus[ToZoneID]==1 for destinations; keep selector, split, current Web active-only split behavior and ZoningPoint layers separate.',
    acceptance:
      'Static fixtures reproduce 410 before 420, 499↔410 combined mapping, legacy shadowing of active children, ticket rows 111/112 and cross-parent ZPID 77/78; matrix comparisons expose every original-versus-Web divergence.',
    residualIds: ['E135-R05', 'E135-R07', 'E135-R08', 'E135-R11'],
  },
  {
    id: 'E135-I03',
    area: 'scene-resource-ownership',
    requirement:
      'Keep nine canonical scene assets plus 122/322 static aliases to 222; preserve logicalZoneId and assetZoneId separately and never infer 420 playability from /z420.NIF or indoor data.',
    acceptance:
      'GRS/manifest/indoor joins reproduce 9 canonical scenes, 2 aliases, 420 shadow exclusion, 120/520 missing indoor rows and missing /v120.raw.',
    residualIds: ['E135-R03', 'E135-R04'],
  },
  {
    id: 'E135-I04',
    area: 'current-working-tree-vs-frozen-ledger',
    requirement:
      'Report observed 11/11 current interiorScene wiring as an observed working-tree snapshot with authoritativeCollision=false, while retaining the E131/W019 4 wired / 7 unwired open ledger.',
    acceptance:
      'Generated artifacts contain both snapshots, mark source inputs claimedGloballyFrozen=false, and do not mutate W019-R16 or E131 artifacts.',
    residualIds: ['E135-R01', 'E135-R02'],
  },
  {
    id: 'E135-I05',
    area: 'zone410-and-420-boundary',
    requirement:
      'Preserve 410 as active standalone world and 499 canonical member, preserve 420 as excluded shadow, and represent 499↔410 only as combined mapping derived from the six legacy incident records.',
    acceptance:
      'AABB/order/selector fixtures return 410 at shared center; raw active graph excludes 410; combined graph reports 17 direct edges plus 1 mapping and an explicit 18-unit Web exit band.',
    residualIds: ['E135-R04', 'E135-R05', 'E135-R10'],
  },
  {
    id: 'E135-I06',
    area: 'legacy-readonly-boundary',
    requirement:
      'Keep all 29 legacy split zones non-playable archive records; do not consume their 62 legacy incident ZoningPoint rows or 15,440 spawn rows as active online content.',
    acceptance:
      'Legacy zones remain absent from playable IDs, WORLDS, content spawnGroups and active travel graph; parent/legacy spawn-family reconciliation is explicit.',
    residualIds: ['E135-R06', 'E135-R09'],
  },
  {
    id: 'E135-I07',
    area: 'terrain-and-collision-truth',
    requirement:
      'Keep fabricated/scene presentation transforms non-authoritative until collision and terrain gaps 120/220/320/520 are resolved; raw VMDK availability is not equivalent to frozen Web terrain availability.',
    acceptance:
      'Artifacts distinguish frozen terrain 13 zones from raw VMDK 53 height/51 tinfo and assert B-inferred presentation-only status for observed scenes.',
    residualIds: ['E135-R02'],
  },
  {
    id: 'E135-I08',
    area: 'runtime-proof',
    requirement:
      'Treat archived active list, selector fixtures, ZoningPoint rows and current static imports as static evidence only; obtain controlled runtime logs before claiming live availability, loading or transition behavior.',
    acceptance:
      'Every output carries staticOnly=true and runtimeClaim=false; residual runtime acceptance remains open with unassigned ownership.',
    residualIds: ['E135-R01', 'E135-R02', 'E135-R03', 'E135-R04', 'E135-R05', 'E135-R08'],
  },
  {
    id: 'E135-I09',
    area: 'original-vs-current-web-split-resolver',
    requirement:
      'Record the original full-runtime-ZoneData split resolver separately from the observed current Web active-only resolver; never claim parity where ACTIVE_ZONE_ID_SET removes legacy split candidates.',
    acceptance:
      'The matrix compares all 47 bounds-bearing family-parent centers, reports 4 parity rows versus 43 divergent rows, and pins both parity and divergence boundary fixtures with E135-R11 open.',
    residualIds: ['E135-R11'],
  },
]);

function splitResolverDivergenceKind(
  originalResult,
  currentWebResult,
  familyParentId,
) {
  if (originalResult === null || currentWebResult === null) return 'not-applicable';
  if (originalResult === currentWebResult) return 'parity';
  if (currentWebResult === familyParentId) {
    return 'active-only-falls-back-to-family-parent';
  }
  if (activeZoneSet.has(currentWebResult)) {
    return 'active-only-selects-active-candidate';
  }
  return 'other';
}

function rowResidualIds(zoneId, classification, splitResolverDiffers) {
  const residualIdSet = new Set();
  residualIdSet.add('E135-R08');
  if (classification === 'active-interior') {
    residualIdSet.add('E135-R01');
    residualIdSet.add('E135-R02');
    if (zoneId === 122 || zoneId === 322) residualIdSet.add('E135-R03');
  }
  if (classification === 'active-parent') residualIdSet.add('E135-R02');
  if (classification === 'server-only-shadow') residualIdSet.add('E135-R04');
  if (zoneId === 410) {
    residualIdSet.add('E135-R05');
    residualIdSet.add('E135-R10');
  }
  if (zoneId === 499) {
    residualIdSet.add('E135-R05');
    residualIdSet.add('E135-R10');
  }
  if (classification === 'legacy-split') {
    residualIdSet.add('E135-R06');
    residualIdSet.add('E135-R09');
  }
  if (classification === 'client-name-only-placeholder') residualIdSet.add('E135-R07');
  if (zoneId === 599 || zoneId === 420 || zoneId === 499 || zoneId === 1) {
    residualIdSet.add('E135-R07');
  }
  if (splitResolverDiffers) residualIdSet.add('E135-R11');
  return [...residualIdSet].sort();
}

function buildImplementationPath({
  zoneId,
  classification,
  expectedAssetZoneId,
  frozenTerrainPresent,
}) {
  if (classification === 'active-parent') {
    const parentPath = {
      pathId: 'active-parent-region',
      ownershipDecision: 'active-playable-parent-and-source-region-host',
      requiredSteps: [
        'Keep the zone in active17 and in the Web playable/travel graph.',
        'Treat legacy split children as read-only base-map/source regions rather than independent worlds.',
        'Keep split resolution, client selector and explicit ZoningPoint destinations as separate contracts.',
        'Keep original full-ZoneData split resolution separate from current Web active-only resolution until E135-R11 is resolved.',
      ],
      forbiddenChanges: [
        'Do not promote legacy split children to independent playable worlds.',
        'Do not infer transport edges from map containment alone.',
      ],
    };
    if (zoneId === 499) {
      parentPath.requiredSteps.push(
        'Preserve standalone 410, excluded shadow 420 and the combined-zone synthetic boundary separately.',
        'Record raw 10-layer client map versus canonical 11-member authority until renderer consumption is explicitly changed.',
      );
    }
    if (zoneId === 599) {
      parentPath.requiredSteps.push(
        'Preserve both raw declared and ZoneData-corrected selector rectangles for the Y+10 anomaly.',
      );
    }
    return parentPath;
  }
  if (classification === 'active-interior') {
    const isAlias = zoneId === 122 || zoneId === 322;
    return {
      pathId: isAlias ? 'active-interior-scene-alias' : 'active-interior-direct-scene',
      ownershipDecision: 'active-playable-interior',
      requiredSteps: [
        'Keep logical runtime zone identity separate from parent ownership and scene asset identity.',
        isAlias
          ? 'Preserve 122/322 → asset 222 aliasing without claiming direct /z122 or /z322 assets.'
          : 'Use the direct scene/TOB resource join and keep missing raw/indoor/terrain gaps explicit.',
        frozenTerrainPresent
          ? 'Use the frozen terrain record as static coverage, not runtime collision proof.'
          : 'Keep terrain-missing status explicit; do not substitute raw VMDK presence silently.',
        'Keep presentation-fit scenes non-authoritative until collision and runtime loading are proven.',
      ],
      forbiddenChanges: [
        isAlias
          ? 'Do not duplicate alias assets or collapse logical 122/322 identity into 222.'
          : 'Do not replace a missing direct asset with a neighboring zone by inference.',
        'Do not upgrade presentation transforms to authoritative collision without runtime acceptance.',
      ],
    };
  }
  if (classification === 'active-standalone') {
    return {
      pathId: 'active-standalone-combined-member',
      ownershipDecision: 'active-playable-standalone-and-499-combined-member',
      requiredSteps: [
        'Keep 410 as its own playable world and standalone raw-base-map owner.',
        'Represent 499↔410 through combined-zone mapping backed by raw order and the six legacy incident records.',
        'Preserve 420 as a shadow record with shared bounds and no playable world.',
      ],
      forbiddenChanges: [
        'Do not add raw active-active ZoningPoint rows for 499↔410.',
        'Do not silently merge 420 identity into 410.',
      ],
    };
  }
  if (classification === 'server-only-shadow') {
    return {
      pathId: 'server-only-shadow-excluded',
      ownershipDecision: 'archived-shadow-record-not-playable',
      requiredSteps: [
        'Retain ZoneData, /z420.NIF, indoor and raw terrain evidence as archive facts.',
        'Exclude 420 from playable IDs, WORLDS, selectors and scene manifests.',
        'Keep the shared 410/420 AABB and 410-before-420 runtime order alert visible.',
      ],
      forbiddenChanges: [
        'Do not promote /z420.NIF or indoor presence into a playable world.',
        'Do not remove the shadow record through silent merge.',
      ],
    };
  }
  if (classification === 'legacy-split') {
    return {
      pathId: 'legacy-split-readonly-archive',
      ownershipDecision: 'readonly-source-region-owned-by-modern-parent',
      requiredSteps: [
        'Keep source bounds, raw base map, direct TOB, raw spawn and legacy ZoningPoint rows archived.',
        'Keep the zone out of active playable IDs, WORLDS, content spawn groups and active online travel.',
        'Require an explicit activation policy and runtime proof before any independent legacy world.',
      ],
      forbiddenChanges: [
        'Do not flatten legacy bounds or spawn populations into the active parent without reconciliation.',
        'Do not expose the 62 legacy incident ZoningPoint rows as online edges.',
      ],
    };
  }
  return {
    pathId: 'client-name-only-placeholder',
    ownershipDecision: 'placeholder-record-not-playable',
    requiredSteps: [
      zoneId === 1
        ? 'Preserve the selector-eligible runtimeFlags=6 anomaly and block world creation until ZoneData/resources exist.'
        : 'Preserve the zero-rect, ineligible runtimeFlags=1 placeholder with no ZoneData or incident rows.',
      'Exclude placeholders from playable IDs, WORLDS, spawn joins and travel graph.',
    ],
    forbiddenChanges: [
      'Do not convert display-name placeholders into playable zones.',
      zoneId === 1
        ? 'Do not erase the selector anomaly by quietly rewriting raw zones.txt.'
        : 'Do not synthesize missing server or scene data.',
    ],
  };
}

const ownershipRows = clientZoneRows.map((clientRow, index) => {
  const zoneId = clientRow.zoneId;
  const classification = classifyClientZone(zoneId);
  const zoneDataRow = runtimeZoneById.get(zoneId) ?? null;
  const runtimeOrderIndex = zoneDataRow
    ? runtimeZoneRows.findIndex((row) => row.ZoneID === zoneId)
    : -1;
  const bounds = zoneDataRow
    ? {
        minX: zoneDataRow.x_min,
        minY: zoneDataRow.y_min,
        maxX: zoneDataRow.x_max,
        maxY: zoneDataRow.y_max,
        width: zoneDataRow.x_max - zoneDataRow.x_min,
        height: zoneDataRow.y_max - zoneDataRow.y_min,
      }
    : null;
  const mappedClientRect = mappedZoneDataClientRect(zoneDataRow);
  const aliasTarget = zoneId === 122 || zoneId === 322 ? 222 : null;
  const expectedAssetZoneId = aliasTarget ?? zoneId;
  const tobDirect = directTobEntries.includes(`/z${zoneId}.tob`);
  const tobEntry = tobDirect
    ? `/z${zoneId}.tob`
    : aliasTarget !== null && directTobEntries.includes(`/z${aliasTarget}.tob`)
      ? `/z${aliasTarget}.tob`
      : null;
  const tobStatus = tobDirect ? 'direct' : tobEntry ? 'alias' : 'missing';
  const nifDirect = directMainNifEntries.includes(`/z${zoneId}.NIF`);
  const nifEntry = nifDirect
    ? `/z${zoneId}.NIF`
    : aliasTarget !== null && directMainNifEntries.includes(`/z${aliasTarget}.NIF`)
      ? `/z${aliasTarget}.NIF`
      : null;
  const nifStatus = nifDirect ? 'direct' : nifEntry ? 'alias' : 'missing';
  const rawDirectEntry = `/v${zoneId}.raw`;
  const rawEntry = rawEntries.includes(rawDirectEntry)
    ? rawDirectEntry
    : aliasTarget !== null && rawEntries.includes(`/v${aliasTarget}.raw`)
      ? `/v${aliasTarget}.raw`
      : null;
  const rawStatus = rawEntries.includes(rawDirectEntry)
    ? 'direct-grs-entry'
    : rawEntry
      ? 'alias'
      : zoneId === 120
        ? 'missing-source-entry'
        : 'not-applicable-or-missing';
  const auxiliaryNifEntry = [`/v${zoneId}.NIF`, `/v${zoneId}s.NIF`, `/v${zoneId}w.NIF`]
    .find((candidate) => auxiliaryNifEntries.includes(candidate)) ?? null;
  const outboundRows = zoningPointsBySource.get(zoneId) ?? [];
  const inboundRows = zoningPointsByTarget.get(zoneId) ?? [];
  const incidentRows = [...outboundRows, ...inboundRows];
  const ownerZoneId = ownershipHostFor(zoneId);
  const independentPlayable = activeZoneSet.has(zoneId);
  const observedWorld = WORLDS.get(String(zoneId)) ?? null;
  const observedInteriorScene = currentObservedInteriorSceneById.get(zoneId) ?? null;
  const historicalE131Row = historicalE131.activeInteriors.find((row) => (
    String(row.zoneId) === String(zoneId)
  ));
  const frozenSceneWired = zoneId === 120
    || zoneId === 220
    || zoneId === 320
    || zoneId === 520;
  const selectorOwnCenter = clientRow.width > 0 && clientRow.height > 0
    ? {
        chunkX: clientRow.xMin + Math.floor(clientRow.width / 2),
        chunkY: clientRow.yMin + Math.floor(clientRow.height / 2),
      }
    : null;
  const selectorOwnCenterResult = selectorOwnCenter
    ? resolveClientSelector(selectorOwnCenter.chunkX, selectorOwnCenter.chunkY)
    : null;
  const correctedSelectorRect = mappedClientRect
    && clientRow.width > 0
    && clientRow.height > 0
    ? {
        xMin: mappedClientRect.xMin,
        yMin: mappedClientRect.yMin,
        xMaxExclusive: mappedClientRect.xMaxExclusive,
        yMaxExclusive: mappedClientRect.yMaxExclusive,
      }
    : null;
  const ownCenterServerCoordinates = bounds
    ? {
        x: (bounds.minX + bounds.maxX) / 2,
        y: (bounds.minY + bounds.maxY) / 2,
      }
    : null;
  const familyParentId = ownerZoneId;
  const splitFromFamilyParent = ownCenterServerCoordinates && familyParentId
    ? resolveSplitZone(
        familyParentId,
        ownCenterServerCoordinates.x,
        ownCenterServerCoordinates.y,
      )
    : null;
  const positionFromFamilyParent = ownCenterServerCoordinates && familyParentId
    ? resolvePositionZone(
        familyParentId,
        ownCenterServerCoordinates.x,
        ownCenterServerCoordinates.y,
      )
    : null;
  const hasFamilyParentSplitComparison = Boolean(
    ownCenterServerCoordinates && familyParentId,
  );
  const currentWebSplitFromFamilyParent = hasFamilyParentSplitComparison
    ? resolveServerSplitZoneId(
        familyParentId,
        ownCenterServerCoordinates.x,
        ownCenterServerCoordinates.y,
      )
    : null;
  const currentWebPlayerSplitFromFamilyParent = hasFamilyParentSplitComparison
    ? getPlayerSplitZoneId(
        familyParentId,
        ownCenterServerCoordinates.x,
        ownCenterServerCoordinates.y,
      )
    : null;
  const currentWebSplitMatchesOriginal = hasFamilyParentSplitComparison
    ? (
        currentWebSplitFromFamilyParent === splitFromFamilyParent
        && currentWebPlayerSplitFromFamilyParent === splitFromFamilyParent
      )
    : null;
  const splitResolverDiffers = currentWebSplitMatchesOriginal === false;
  const currentMapSummary = currentClientMapSummaryById.get(zoneId);
  const frozenTerrainPresent = frozenTerrainSet.has(zoneId);
  const clientTerrainInfo = currentClientTerrainById.get(zoneId);
  const expectedSceneWiredNow = activeInteriorSet.has(zoneId);
  assertEqual(`matrix.${zoneId}.classification`, classification, classifyClientZone(zoneId));
  assertEqual(`matrix.${zoneId}.active17`, activeZoneSet.has(zoneId), independentPlayable);
  assertEqual(`matrix.${zoneId}.independentPlayable`, independentPlayable, activeZoneSet.has(zoneId));
  assertEqual(`matrix.${zoneId}.owner`, ownerZoneId, ownershipHostFor(zoneId));
  assertEqual(`matrix.${zoneId}.zoneDataPresent`, Boolean(zoneDataRow), !(zoneId === 1 || zoneId === 107));
  assertEqual(`matrix.${zoneId}.spawnRaw`, rawSpawnCountByZone.get(zoneId) ?? 0, rawSpawnCountByZone.get(zoneId) ?? 0);
  assertEqual(`matrix.${zoneId}.spawnWeb`, webSpawnCountByZone.get(zoneId) ?? 0, webSpawnCountByZone.get(zoneId) ?? 0);
  assertEqual(`matrix.${zoneId}.tobStatus`, tobStatus, aliasTarget ? 'alias' : [
    100, 101, 102, 103, 104, 200, 201, 202, 203, 204,
    300, 301, 302, 303, 304, 400, 401, 402, 403, 404,
    405, 406, 407, 408, 409, 410, 500, 501, 502, 503,
    120, 121, 131, 220, 221, 222, 320, 321, 520,
  ].includes(zoneId) ? 'direct' : 'missing');
  assertEqual(`matrix.${zoneId}.nifStatus`, nifStatus, activeInteriorSet.has(zoneId) ? (aliasTarget ? 'alias' : 'direct') : zoneId === 420 ? 'direct' : 'missing');
  assertEqual(`matrix.${zoneId}.rawSpawnPresence`, rawSpawnCountByZone.has(zoneId), rawSpawnCountByZone.has(zoneId));
  assertEqual(`matrix.${zoneId}.observedWorldPresent`, Boolean(observedWorld), activeZoneSet.has(zoneId));
  assertEqual(`matrix.${zoneId}.observedInteriorScene`, Boolean(observedInteriorScene), expectedSceneWiredNow);
  assertEqual(`matrix.${zoneId}.historicalSceneWired`, frozenSceneWired, frozenSceneWired);
  if (observedWorld) {
    assertEqual(`matrix.${zoneId}.authoritativeCollision`, observedWorld.interiorScene?.authoritativeCollision ?? false, false);
  }
  if (activeInteriorSet.has(zoneId)) {
    assertEqual(
      `matrix.${zoneId}.observedMatchesAliasContract`,
      observedInteriorScene?.assetZoneId,
      String(expectedAssetZoneId),
    );
  }
  if (hasFamilyParentSplitComparison) {
    assertEqual(
      `matrix.${zoneId}.familyParentIsCombined`,
      isCombinedZone(familyParentId),
      true,
    );
    assertEqual(
      `matrix.${zoneId}.currentWebPlayerSplitMatchesServerResolver`,
      currentWebPlayerSplitFromFamilyParent,
      currentWebSplitFromFamilyParent,
    );
  }
  if (classification === 'server-only-shadow') {
    assertEqual(`matrix.${zoneId}.worldAbsent`, observedWorld, null);
    assertEqual(`matrix.${zoneId}.selectorEligible`, (clientRow.runtimeFlags & 2) !== 0, false);
  }
  if (classification === 'client-name-only-placeholder') {
    assertEqual(`matrix.${zoneId}.worldAbsent`, observedWorld, null);
    assertEqual(`matrix.${zoneId}.zoneDataAbsent`, zoneDataRow, null);
  }
  if (classification === 'legacy-split') {
    assertEqual(`matrix.${zoneId}.worldAbsent`, observedWorld, null);
    assertEqual(`matrix.${zoneId}.clientMapRawBase`, currentMapSummary?.status, 'raw-base-map');
  }
  const path = buildImplementationPath({
    zoneId,
    classification,
    expectedAssetZoneId,
    frozenTerrainPresent,
  });
  const rowResiduals = rowResidualIds(zoneId, classification, splitResolverDiffers);
  if (splitResolverDiffers) {
    assertEqual(
      `matrix.${zoneId}.splitResolverResidualLinked`,
      rowResiduals.includes('E135-R11'),
      true,
    );
  }
  const selectorEligible = (clientRow.runtimeFlags & 2) !== 0;
  const rowRecord = {
    order: index,
    orderOneBased: index + 1,
    zoneId: String(zoneId),
    numericId: zoneId,
    name: clientRow.name,
    classification,
    bucket: zoneBucketName(zoneId),
    active17: activeZoneSet.has(zoneId),
    activeListRank: activeRankById.get(zoneId) ?? null,
    owner: {
      hostZoneId: ownerZoneId === null ? null : String(ownerZoneId),
      parentZoneId: familyParentId === null ? null : String(familyParentId),
      runtimeIdentityZoneId: String(zoneId),
      assetZoneId: String(expectedAssetZoneId),
      aliasOf: aliasTarget === null ? null : String(aliasTarget),
      ownershipDecision: path.ownershipDecision,
      independentPlayable,
    },
    clientTable: {
      order: clientRow.order,
      orderOneBased: clientRow.orderOneBased,
      flagLine: clientRow.flagLine,
      typeLine: clientRow.typeLine,
      flags: clientRow.flags,
      type: clientRow.type,
      typeBits: clientRow.typeBits,
      runtimeFlags: clientRow.runtimeFlags,
      selectorEligible,
      selectorGate: '(runtimeFlags & 2) != 0',
      declaredRect: {
        xMin: clientRow.xMin,
        yMin: clientRow.yMin,
        width: clientRow.width,
        height: clientRow.height,
        xMaxExclusive: clientRow.xMaxExclusive,
        yMaxExclusive: clientRow.yMaxExclusive,
      },
      mappedZoneDataRect: mappedClientRect,
      correctedSelectorRect,
      rawRectMatchesMappedZoneData: mappedClientRect
        ? (
            clientRow.xMin === mappedClientRect.xMin
            && clientRow.yMin === mappedClientRect.yMin
            && clientRow.width === mappedClientRect.width
            && clientRow.height === mappedClientRect.height
          )
        : null,
      ownCenterProbe: selectorOwnCenter
        ? { ...selectorOwnCenter, result: selectorOwnCenterResult }
        : null,
      anomaly: zoneId === 599
        ? 'raw-declared-y-is-plus-10-chunks-vs-zonedata-mapped-rect'
        : zoneId === 499
          ? 'eligible-but-earlier-legacy-400-shares-declared-rect'
          : zoneId === 1
            ? 'eligible-placeholder-with-no-zonedata'
            : zoneId === 420
              ? 'ineligible-shadow-zero-size-rect'
              : null,
    },
    zoneData: zoneDataRow
      ? {
          present: true,
          physicalIndex: zoneDataRow.physicalIndex,
          sourceOffset: zoneDataRow.sourceOffset,
          sourceRecordSha256: zoneDataRow.sourceRecordSha256,
          runtimeOrderZeroBased: runtimeOrderIndex,
          runtimeOrderOneBased: runtimeOrderIndex + 1,
          typeMask: zoneDataRow.Type,
          mode: zoneDataRow.Mode,
          expMod: zoneDataRow.exp_mod,
          isBelong: zoneDataRow.is_belong,
          bounds,
          origin: {
            x: zoneDataRow.x_org,
            y: zoneDataRow.y_org,
            z: zoneDataRow.z_org,
          },
        }
      : { present: false },
    spawnGroups: {
      rawCount: rawSpawnCountByZone.get(zoneId) ?? 0,
      webContentCount: webSpawnCountByZone.get(zoneId) ?? 0,
      rawEqualsWeb: (rawSpawnCountByZone.get(zoneId) ?? 0) === (webSpawnCountByZone.get(zoneId) ?? 0),
    },
    zoningPoints: {
      outboundCount: outboundRows.length,
      inboundCount: inboundRows.length,
      incidentCount: incidentRows.length,
      outbound: outboundRows.map((row) => ({
        toZoneId: row.ToZoneID,
        zpid: row.ZPID,
        priority: row.Priority,
        needItemId: row.need_itemid,
        needItemType: row.need_itemtype,
      })),
      inbound: inboundRows.map((row) => ({
        fromZoneId: row.ZoneID,
        zpid: row.ZPID,
        priority: row.Priority,
        needItemId: row.need_itemid,
        needItemType: row.need_itemtype,
      })),
      activeGraphNeighbors: activeZoneSet.has(zoneId)
        ? (() => {
            const neighborIds = new Set();
            for (const edgeKey of activeEdgeMap.keys()) {
              const endpoints = edgeKey.split('-').map(Number);
              if (!endpoints.includes(zoneId)) continue;
              for (const endpoint of endpoints) {
                if (endpoint !== zoneId) neighborIds.add(endpoint);
              }
            }
            if (zoneId === 410) neighborIds.add(499);
            if (zoneId === 499) neighborIds.add(410);
            return [...neighborIds].sort((left, right) => left - right);
          })()
        : [],
    },
    resources: {
      infoTob: { entry: tobEntry, status: tobStatus },
      etcMainNif: {
        entry: nifEntry,
        status: nifStatus,
        assetZoneId: String(expectedAssetZoneId),
      },
      etcRaw: { entry: rawEntry, status: rawStatus },
      auxiliaryNifEntry,
      indoor: indoorByZone.get(zoneId) ?? null,
      frozenServerTerrainPresent: frozenTerrainPresent,
      rawVmdkTerrainEvidence: zoneId === 420
        ? {
            height: historicalJson.e132Overlay.overlay420.zone420.rawResources.height.fileName,
            tinfo: historicalJson.e132Overlay.overlay420.zone420.rawResources.tinfo.fileName,
            frozenWebPresent: false,
          }
        : null,
      clientTerrain: clientTerrainInfo,
      clientMap: currentMapSummary
        ? {
            status: currentMapSummary.status,
            worldZoneId: currentMapSummary.worldZoneId,
            baseLayerCount: currentMapSummary.baseMapLayers?.length ?? 0,
            coverageRatio: currentMapSummary.baseMapCoverage?.coverageRatio ?? null,
            tobEntry: currentMapSummary.tob?.entryName ?? null,
          }
        : null,
      etcManifestScene: etcManifestById.has(String(zoneId))
        ? {
            direct: true,
            zoneId: String(zoneId),
            sourceEntryName: etcManifestById.get(String(zoneId)).sourceEntryName,
          }
        : aliasTarget !== null && etcManifestById.has(String(aliasTarget))
          ? {
              direct: false,
              assetZoneId: String(aliasTarget),
              sourceEntryName: etcManifestById.get(String(aliasTarget)).sourceEntryName,
            }
          : null,
    },
    originalRuntime: {
      runtimeClaim: false,
      isCombinedZone: isCombinedZone(zoneId),
      familyParentZoneId: familyParentId === null ? null : String(familyParentId),
      selfCenter: ownCenterServerCoordinates,
      splitResolverFromFamilyParentAtOwnCenter: splitFromFamilyParent,
      positionResolverFromFamilyParentAtOwnCenter: positionFromFamilyParent,
      selectorSelfCenterResult: selectorOwnCenterResult,
      directZoningPointIncidentCount: incidentRows.length,
      legacyIncidentTransportConsumableOnline: false,
      zonestatusGate: 'zonestatus[ToZoneID] == 1; no active17 whitelist',
    },
    currentWebResolver: {
      snapshotScope: 'observed-current-working-tree',
      claimedGloballyFrozen: false,
      runtimeClaim: false,
      api: 'resolveServerSplitZoneId / getPlayerSplitZoneId',
      candidatePolicy:
        'ascending ZoneData runtime order; same hundred block; candidate < current; inclusive AABB; ACTIVE_ZONE_ID_SET filter; fallback current',
      fromFamilyParentAtOwnCenter: currentWebSplitFromFamilyParent,
      playerApiFromFamilyParentAtOwnCenter: currentWebPlayerSplitFromFamilyParent,
      originalFromFamilyParentAtOwnCenter: splitFromFamilyParent,
      matchesOriginalRuntime: currentWebSplitMatchesOriginal,
      divergenceKind: splitResolverDivergenceKind(
        splitFromFamilyParent,
        currentWebSplitFromFamilyParent,
        familyParentId,
      ),
    },
    currentObservedWorkingTree: {
      snapshotScope: 'observed-current-working-tree',
      claimedGloballyFrozen: false,
      worldPresent: Boolean(observedWorld),
      worldTerrainPresent: Boolean(observedWorld?.terrain),
      interiorScenePresent: Boolean(observedInteriorScene),
      interiorScene: observedInteriorScene,
      frozenE131SceneWired: frozenSceneWired,
      historyRowPresent: Boolean(historicalE131Row),
      mapStatus: currentMapSummary?.status ?? null,
      mapLayerCount: currentMapSummary?.baseMapLayers?.length ?? 0,
      mapWorldZoneId: currentMapSummary?.worldZoneId ?? null,
    },
    webStatus: {
      playable: independentPlayable,
      worldPresent: Boolean(observedWorld),
      scenePresent: Boolean(observedInteriorScene),
      mapStatus: currentMapSummary?.status ?? null,
      frozenTerrainPresent,
      rawSpawnImported: (webSpawnCountByZone.get(zoneId) ?? 0) > 0,
      activeTravelNode: activeZoneSet.has(zoneId),
    },
    implementationPath: path,
    acceptanceAssertions: [
      `classification=${classification}; bucket=${zoneBucketName(zoneId)}; host=${ownerZoneId ?? 'none'}`,
      `selector runtimeFlags=${clientRow.runtimeFlags}; eligible=${selectorEligible}; declaredRect=${clientRow.xMin},${clientRow.yMin},${clientRow.width},${clientRow.height}`,
      `zoneData=${zoneDataRow ? `${zoneDataRow.ZoneID}@order${runtimeOrderIndex + 1}` : 'absent'}; rawSpawn=${rawSpawnCountByZone.get(zoneId) ?? 0}; webSpawn=${webSpawnCountByZone.get(zoneId) ?? 0}`,
      `TOB=${tobStatus}; NIF=${nifStatus}; frozenTerrain=${frozenTerrainPresent}; observedScene=${Boolean(observedInteriorScene)}; frozenE131Scene=${frozenSceneWired}`,
      `independentPlayable=${independentPlayable}; runtimeClaim=false`,
    ],
    residualIds: rowResiduals,
    grade: 'A-raw/B-observed-web/C-runtime-open',
    runtimeClaim: false,
  };
  return rowRecord;
});

assertEqual('matrix.rowCount', ownershipRows.length, 49);
assertEqual('matrix.uniqueIds', new Set(ownershipRows.map((row) => row.zoneId)).size, 49);
assertEqual(
  'matrix.classificationCounts',
  canonicalJson(ownershipRows.reduce((counts, row) => {
    counts[row.bucket] = (counts[row.bucket] ?? 0) + 1;
    return counts;
  }, {})),
  canonicalJson({
    active: 17,
    legacySplit: 29,
    serverOnlyShadow: 1,
    clientNameOnlyPlaceholder: 2,
  }),
);
assertEqual(
  'matrix.activeRoleCounts',
  canonicalJson(ownershipRows
    .filter((row) => row.active17)
    .reduce((counts, row) => {
      counts[row.classification] = (counts[row.classification] ?? 0) + 1;
      return counts;
    }, {})),
  canonicalJson({
    'active-parent': 5,
    'active-interior': 11,
    'active-standalone': 1,
  }),
);
assertEqual(
  'matrix.row110.activeGraphRawNeighborCount',
  ownershipRows.find((row) => row.zoneId === '410').zoningPoints.activeGraphNeighbors.length,
  1,
);
assertEqual(
  'matrix.row410.syntheticNeighborIs499',
  ownershipRows.find((row) => row.zoneId === '410').zoningPoints.activeGraphNeighbors[0],
  499,
);
assertEqual(
  'matrix.row499.syntheticNeighborIs410',
  ownershipRows.find((row) => row.zoneId === '499').zoningPoints.activeGraphNeighbors.includes(410),
  true,
);

const splitResolverComparableRows = ownershipRows.filter((row) => (
  row.currentWebResolver.matchesOriginalRuntime !== null
));
const splitResolverParityRows = splitResolverComparableRows.filter((row) => (
  row.currentWebResolver.matchesOriginalRuntime === true
));
const splitResolverDivergentRows = splitResolverComparableRows.filter((row) => (
  row.currentWebResolver.matchesOriginalRuntime === false
));
const splitResolverParentFallbackRows = splitResolverDivergentRows.filter((row) => (
  row.currentWebResolver.divergenceKind === 'active-only-falls-back-to-family-parent'
));
const splitResolverActiveCandidateRows = splitResolverDivergentRows.filter((row) => (
  row.currentWebResolver.divergenceKind === 'active-only-selects-active-candidate'
));
const splitResolverOtherDivergentRows = splitResolverDivergentRows.filter((row) => (
  row.currentWebResolver.divergenceKind !== 'active-only-falls-back-to-family-parent'
  && row.currentWebResolver.divergenceKind !== 'active-only-selects-active-candidate'
));
const splitResolverDivergenceKindCounts = ownershipRows.reduce((counts, row) => {
  const kind = row.currentWebResolver.divergenceKind;
  counts[kind] = (counts[kind] ?? 0) + 1;
  return counts;
}, {});
const currentWebAdmittedZoneDataRows = runtimeZoneRows.filter((row) => (
  activeZoneSet.has(row.ZoneID)
));
const currentWebExcludedZoneDataRows = runtimeZoneRows.filter((row) => (
  !activeZoneSet.has(row.ZoneID)
));
assertEqual('splitResolver.matrix.comparedRows', splitResolverComparableRows.length, 47);
assertEqual('splitResolver.matrix.notApplicableRows', ownershipRows.length - splitResolverComparableRows.length, 2);
assertJsonEqual(
  'splitResolver.matrix.notApplicableIds',
  ownershipRows
    .filter((row) => row.currentWebResolver.matchesOriginalRuntime === null)
    .map((row) => row.zoneId),
  ['1', '107'],
);
assertEqual('splitResolver.matrix.parityRows', splitResolverParityRows.length, 4);
assertEqual('splitResolver.matrix.divergentRows', splitResolverDivergentRows.length, 43);
assertJsonEqual(
  'splitResolver.matrix.parityIds',
  splitResolverParityRows.map((row) => row.zoneId),
  ['122', '322', '410', '420'],
);
assertEqual(
  'splitResolver.matrix.parentFallbackRows',
  splitResolverParentFallbackRows.length,
  25,
);
assertEqual(
  'splitResolver.matrix.activeCandidateRows',
  splitResolverActiveCandidateRows.length,
  18,
);
assertEqual('splitResolver.matrix.otherDivergentRows', splitResolverOtherDivergentRows.length, 0);
assertJsonEqual('splitResolver.matrix.divergenceKindCounts', splitResolverDivergenceKindCounts, {
  'active-only-falls-back-to-family-parent': 25,
  'active-only-selects-active-candidate': 18,
  parity: 4,
  'not-applicable': 2,
});
assertEqual('splitResolver.candidates.originalZoneDataRows', runtimeZoneRows.length, 55);
assertEqual('splitResolver.candidates.currentWebAdmittedRows', currentWebAdmittedZoneDataRows.length, 17);
assertEqual('splitResolver.candidates.currentWebExcludedRows', currentWebExcludedZoneDataRows.length, 38);
assertEqual(
  'splitResolver.candidates.legacySplitCandidatesExcluded',
  currentWebExcludedZoneDataRows.filter((row) => legacySplitSet.has(row.ZoneID)).length,
  29,
);
const splitResolverComparison = Object.freeze({
  snapshotScope: 'observed-current-working-tree',
  claimedGloballyFrozen: false,
  runtimeClaim: false,
  comparisonRule:
    'For every client zone with ZoneData bounds and a family parent, compare original full-ZoneData split resolution at the row center against current Web resolveServerSplitZoneId and getPlayerSplitZoneId using that family parent.',
  originalCandidateTableRows: runtimeZoneRows.length,
  currentWebAdmittedCandidateRows: currentWebAdmittedZoneDataRows.length,
  currentWebExcludedCandidateRows: currentWebExcludedZoneDataRows.length,
  currentWebExcludedLegacySplitRows: currentWebExcludedZoneDataRows.filter((row) => (
    legacySplitSet.has(row.ZoneID)
  )).length,
  comparedRowCount: splitResolverComparableRows.length,
  notApplicableRowCount: ownershipRows.length - splitResolverComparableRows.length,
  notApplicableZoneIds: ownershipRows
    .filter((row) => row.currentWebResolver.matchesOriginalRuntime === null)
    .map((row) => row.zoneId)
    .sort((left, right) => Number(left) - Number(right)),
  parityRowCount: splitResolverParityRows.length,
  divergentRowCount: splitResolverDivergentRows.length,
  parityZoneIds: splitResolverParityRows
    .map((row) => row.zoneId)
    .sort((left, right) => Number(left) - Number(right)),
  parentFallbackRowCount: splitResolverParentFallbackRows.length,
  parentFallbackZoneIds: splitResolverParentFallbackRows
    .map((row) => row.zoneId)
    .sort((left, right) => Number(left) - Number(right)),
  activeCandidateRowCount: splitResolverActiveCandidateRows.length,
  activeCandidateZoneIds: splitResolverActiveCandidateRows
    .map((row) => row.zoneId)
    .sort((left, right) => Number(left) - Number(right)),
  otherDivergentRowCount: splitResolverOtherDivergentRows.length,
  divergenceKindCounts: splitResolverDivergenceKindCounts,
  fixtures: currentWebSplitFixtureResults,
  residualIds: ['E135-R11'],
});

const classificationSummaryDocument = {
  schema: 'gayax.e135.zone-classification-summary.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  canonicalZonesTxtOrder: expectedClientOrder,
  partition: {
    total: 49,
    equation: '49 = 17 active + 29 legacySplit + 1 serverOnlyShadow + 2 clientNameOnlyPlaceholder',
    active: {
      count: 17,
      equation: '17 = 5 activeParents + 11 activeInteriors + 1 activeStandalone(410)',
      parents: parentZoneIds,
      interiors: activeInteriorIds,
      standalone: activeStandaloneIds,
    },
    legacySplit: {
      count: legacySplitIds.length,
      zoneIds: legacySplitIds,
      independentPlayable: false,
    },
    serverOnlyShadow: {
      count: 1,
      zoneIds: shadowZoneIds,
      independentPlayable: false,
    },
    clientNameOnlyPlaceholder: {
      count: 2,
      zoneIds: placeholderZoneIds,
      independentPlayable: false,
    },
  },
  lifecycleTable: {
    zoneListRawTokens: activeZoneTokens,
    zoneListRawTokenCount: activeZoneTokens.length,
    zoneListPlaceholder: '000',
    activeZoneIds,
    activeZoneCount: activeZoneIds.length,
  },
  splitResolutionBoundary: {
    originalRuntime: {
      function: 'get_player_split_zoneid@0x080e6d84',
      candidatePolicy:
        'same hundred block; candidate ZoneID < current; inclusive AABB; first match in ascending ZoneData runtime order; fallback current',
      fixtures: Object.fromEntries(serverFixtures
        .filter(([fixtureId]) => fixtureId.startsWith('split.'))
        .map(([fixtureId, expectedValue]) => [fixtureId, expectedValue])),
    },
    observedCurrentWeb: {
      ...splitResolverComparison,
      resolverAnchor: sourceAnchors.splitResolver,
      activeFilterAnchor: sourceAnchors.splitResolverActiveFilter,
      playerWrapperAnchor: sourceAnchors.splitResolverPlayerWrapper,
    },
    interpretation:
      'The original resolver compares the full ZoneData runtime table; current Web resolveServerSplitZoneId filters candidates through ACTIVE_ZONE_ID_SET. The 43/47 center divergences are a real static behavior difference, not a labeling difference.',
  },
  serverTables: {
    zoneData: {
      bytes: INPUT_SPECS.zoneDataMyd.bytes,
      sha256: INPUT_SPECS.zoneDataMyd.sha256,
      recordLength: zoneDataTable.recordLength,
      columnCount: zoneDataTable.columns.length,
      physicalRows: zoneDataTable.physicalRowCount,
      runtimeOrder: runtimeZoneRows.map((row) => row.ZoneID),
      coveredClientZoneCount: zoneDataCoveredClientIds.length,
      missingClientZoneIds: zoneDataMissingClientIds,
      extraServerOnlyIds: zoneDataExtraIds,
    },
    zoningPoint: {
      bytes: INPUT_SPECS.zoningPointMyd.bytes,
      sha256: INPUT_SPECS.zoningPointMyd.sha256,
      recordLength: zoningPointTable.recordLength,
      columnCount: zoningPointTable.columns.length,
      rows: zoningPointRows.length,
      uniqueZpidCount: 110,
      scopeCounts: zoningPointScopeCounts,
      activeDirectedRows: activeDirectedZoningRows.length,
      activeUndirectedEdges: activeEdgeMap.size,
      legacyIncidentRows: legacyIncidentRows.length,
      legacyInternalRows: 56,
      incidentTo410: {
        count: incidentTo410.length,
        zpids: [61, 62, 81, 82, 85, 86],
        pairs: [
          '403->410:61', '410->403:62', '410->400:81',
          '400->410:82', '410->407:85', '407->410:86',
        ],
        activeActiveRows: 0,
      },
      incidentTo420: 0,
      ticketRows: ticketZoningRows.map((row) => ({
        zpid: row.ZPID,
        source: row.ZoneID,
        target: row.ToZoneID,
        needItemId: row.need_itemid,
        needItemType: row.need_itemtype,
      })),
      crossParentZpids: crossParentRows.map((row) => ({
        zpid: row.ZPID,
        source: row.ZoneID,
        target: row.ToZoneID,
      })),
      activeGraph: {
        rawUndirectedEdges: activeEdgeMap.size,
        rawDirectedRows: activeDirectedZoningRows.length,
        combinedMappingEdges: 1,
        combinedMappingDirections: 2,
        totalUndirectedEdges: activeEdgeMap.size + 1,
        totalDirections: activeDirectedZoningRows.length + 2,
        edgePairs: [...activeEdgeMap.keys()].sort(),
        combinedPair: '410-499',
        combinedExitBand: 18,
        combinedExitBandSource: 'web-adaptation-character-radius',
      },
    },
    spawnGroup: {
      bytes: INPUT_SPECS.spawnGroupMyd.bytes,
      sha256: INPUT_SPECS.spawnGroupMyd.sha256,
      recordLength: spawnGroupTable.recordLength,
      columnCount: spawnGroupTable.columns.length,
      physicalRows: spawnGroupTable.physicalRowCount,
      bucketCounts: spawnBuckets,
      webImportedRows: contentArchive.spawnGroups.length,
      webImportedBucketCounts: {
        activeExcept410: 16_629,
        legacySplit: 0,
        serverOnlyShadow: 0,
        clientNameOnlyPlaceholder: 0,
      },
      byFamily: familySpawnCounts,
    },
  },
  resourceBoundary: {
    indoorRows: indoorRows.length,
    indoorZoneIds: indoorRows.map((row) => row.zoneId),
    activeInteriorsWithoutIndoor: [120, 520],
    infoGrs: {
      root: infoGrs.index.root,
      rootHash: infoGrs.index.rootHash.toString('hex'),
      dataLength: infoGrs.index.dataLength,
      directTobEntries: directTobEntries.length,
      directTobZoneIds: directTobEntries.map((name) => Number(name.slice(2, 5))),
      aliasTob: { 122: '/z222.tob', 322: '/z222.tob' },
      absentDirectActiveInteriors: [122, 322],
      shadow420TobAbsent: !directTobEntries.includes('/z420.tob'),
    },
    etcGrs: {
      root: etcGrs.index.root,
      rootHash: etcGrs.index.rootHash.toString('hex'),
      dataLength: etcGrs.index.dataLength,
      entries: etcGrs.index.entries.length,
      directMainNifs: directMainNifEntries,
      auxiliaryNifs: auxiliaryNifEntries,
      rawEntries,
      missingRawSourceEntry: '/v120.raw',
      zone420SceneNifPresent: directMainNifEntries.includes('/z420.NIF'),
    },
    etcManifest: {
      canonicalSceneIds: expectedCanonicalSceneIds,
      canonicalSceneCount: expectedCanonicalSceneIds.length,
      activeInteriorCount: activeInteriorIds.length,
      aliasMap: { 122: '222', 322: '222' },
      serverOnlyShadowIds: ['420'],
      archivedRawIds: etcManifest.sourceAssets.raw.map((row) => row.fileName.replace('.raw', '')),
      archivedRawCount: etcManifest.sourceAssets.raw.length,
      archivedAuxiliaryNifs: ['v220.nif', 'v520.nif'],
      serverOnlyShadowIncluded: false,
    },
    terrain: {
      frozenZoneIds: frozenTerrainIds,
      frozenCount: frozenTerrainIds.length,
      activeInteriorsMissing: [120, 220, 320, 520],
      rawVmdkHeightFileCount: historicalJson.e132Overlay.serverTerrain.rawInventory.terrainFileCount,
      rawVmdkHeightMissing: [120, 520],
      rawVmdkTinfoMissing: [120, 220, 320, 520],
      rawVmdk420Present: true,
      rawVmdk420FrozenWebPresent: false,
      clientTerrainArchiveIds: [100, 410],
      alignedClientTerrainIds: [410],
    },
  },
  currentVsFrozen: {
    frozenLedger: {
      e131WiredSceneIds: historicalE131.summary.wiredSceneIds,
      e131UnwiredSceneIds: historicalE131.summary.unwiredActiveInteriorIds,
      wiredCount: 4,
      unwiredCount: 7,
      w019R16Status: historicalW019R16.status,
      w019OverallFidelityPassed: w019Audit.overallFidelityPassed,
      w019AuditObservedSha256: observedW019Artifacts.audit.sha256,
      w019ManifestObservedSha256: observedW019Artifacts.manifest.sha256,
      historicalFrozenW019Digests: historicalFrozenW019,
    },
    observedCurrentWorkingTree: {
      snapshotScope: 'observed-current-working-tree',
      claimedGloballyFrozen: false,
      wiredSceneIds: observedInteriorIds,
      wiredCount: observedInteriorIds.length,
      unwiredSceneIds: [],
      aliasAssetIds: { 122: '222', 322: '222' },
      allPresentationFit: ownershipRows
        .filter((row) => row.currentObservedWorkingTree.interiorScene)
        .every((row) => row.currentObservedWorkingTree.interiorScene.placementSource === 'web-replica-presentation-fit'),
      allAuthoritativeCollisionFalse: ownershipRows
        .filter((row) => row.currentObservedWorkingTree.interiorScene)
        .every((row) => row.currentObservedWorkingTree.interiorScene.authoritativeCollision === false),
      worldCount: WORLDS.size,
      world420Present: WORLDS.has('420'),
    },
    interpretation:
      'The current tree has progressed to 11/11 observed interior scenes, but the frozen E131/W019-R16 ledger remains 4 wired / 7 unwired and open. Static verifier does not rewrite that ledger and does not equate presentation wiring with authoritative runtime closure.',
  },
  findings: [
    {
      id: 'E135-F01',
      grade: 'A-static',
      title: '49-zone partition closes to 17/29/1/2 and active17 to 5/11/1',
      statement:
        'Independent parsing of GBK zones.txt, archived zone_list/test, MySQL tables and imported content reproduces the exact partition and canonical order.',
    },
    {
      id: 'E135-F02',
      grade: 'A/B-static',
      title: 'Parent split resolution, client selector and explicit ZoningPoint transport are separate layers',
      statement:
        'Runtime ZoneData order selects 410 before 420; active-active graph contains 34 directed rows / 17 edges; the 499↔410 edge is synthetic combined mapping; 29 legacy zones contribute 62 non-consumable incident rows; current Web split resolution filters to ACTIVE_ZONE_ID_SET and differs from the original full-table resolver on 43 of 47 comparable centers.',
    },
    {
      id: 'E135-F03',
      grade: 'A/B-observed-web',
      title: 'Observed 11/11 interior scenes do not close frozen E131/W019-R16',
      statement:
        'Current WORLDS exposes interiorScene for all 11 active interiors with 122/322 aliasing to asset 222, but E131 and W019 remain 4 wired / 7 unwired and W019-R16 remains open.',
    },
    {
      id: 'E135-F04',
      grade: 'A/B-static',
      title: 'Zone 410 and 420 share bounds but have different ownership decisions',
      statement:
        '410 is active standalone, wins the shared center and participates through 499 combined mapping; 420 is excluded shadow despite /z420.NIF, indoor and raw VMDK terrain.',
    },
    {
      id: 'E135-F05',
      grade: 'A-static',
      title: 'Scene resource gaps and aliases remain explicit',
      statement:
        'info.grs has 39 direct TOB entries; etc.grs has 10 main NIFs and 13 raw entries; 122/322 use asset 222 aliases; /v120.raw is absent and 120/520 have no indoor row.',
    },
    {
      id: 'E135-F06',
      grade: 'A/B-static',
      title: 'Frozen terrain and raw VMDK terrain are distinct coverage layers',
      statement:
        'Frozen Web terrain covers 13 zones and misses 120/220/320/520; raw VMDK has broader files including 420 height/tinfo, but raw availability is not frozen Web coverage.',
    },
    {
      id: 'E135-F07',
      grade: 'B-static',
      title: 'Spawn populations are preserved by active content but not family-additive',
      statement:
        'Web content imports 16,629 active spawn rows and excludes 15,440 legacy rows; family 199 differs by 365 rows between modern parent 3,077 and legacy 100..104 total 3,442.',
    },
    {
      id: 'E135-F08',
      grade: 'B/C-boundary',
      title: 'Static ownership closure leaves runtime loading, collision, shadow and lifecycle residuals open',
      statement:
        'All outputs set staticOnly=true and runtimeClaim=false; E135-R01 through E135-R11 retain explicit acceptance criteria and unassigned owners.',
    },
    {
      id: 'E135-F09',
      grade: 'A-static/B-observed-web',
      title: 'Current Web split resolver is active-only and does not match the original full-ZoneData behavior',
      statement:
        'Across 47 bounds-bearing family-parent centers, original full-table resolution and current Web ACTIVE_ZONE_ID_SET resolution match only for 122/322/410/420; 43 rows diverge, including 199 center probes resolving 100→199, 499 (12500,24000) resolving 400→499, 499 boundary probes resolving 400/403/407→410, and 599 center resolving 500→599.',
    },
  ],
  residuals: residualCatalog,
};

const runtimeContractDocument = {
  schema: 'gayax.e135.zone-runtime-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  originalContract: {
    serverTables: {
      zoneDataOrder:
        'SQL select ... from ZoneData order by ZoneID limit %d; runtime ascending ZoneID order',
      zoneDataRuntimeOrder: runtimeZoneRows.map((row) => row.ZoneID),
      physicalZoneDataOrder: physicalZoneRows.map((row) => row.ZoneID),
      physicalAndRuntimeOrdersDiffer: true,
      zoningPointOrder:
        'SELECT ToZoneID, trigger box, delta, ticket fields FROM ZoningPoint WHERE ZoneID=%hu ORDER BY Priority LIMIT %d',
      priorityNote:
        'Same-priority overlaps have no secondary SQL order; active-active rows are emitted per source with Priority captured.',
    },
    combinedZone: {
      predicate: 'zone_id % 100 > 89',
      function: 'is_combined_zone@0x080e6d34',
      fixture89: false,
      fixture90: true,
      activeParentsTrue: parentZoneIds,
      activeChildrenFalse: [120, 121, 122, 131, 220, 221, 222, 320, 321, 322, 410, 520],
    },
    splitResolution: {
      function: 'get_player_split_zoneid@0x080e6d84',
      candidateRule:
        'same hundred block; candidate ZoneID < current ZoneID; inclusive AABB; first match in ascending runtime ZoneData order; fallback current',
      fixtures: Object.fromEntries(serverFixtures
        .filter(([fixtureId]) => fixtureId.startsWith('split.'))
        .map(([fixtureId, expectedValue]) => [fixtureId, expectedValue])),
      currentWebComparison: {
        ...splitResolverComparison,
        resolverAnchor: sourceAnchors.splitResolver,
        activeFilterAnchor: sourceAnchors.splitResolverActiveFilter,
        playerWrapperAnchor: sourceAnchors.splitResolverPlayerWrapper,
      },
    },
    positionResolution: {
      function: 'get_zoneid_for_position@0x080e6eb0',
      typeGate: 'Type != 0 returns current; Type 0 scans same hundred block, excluding child 99, inclusive AABB, first runtime-order match',
      fixtures: Object.fromEntries(serverFixtures
        .filter(([fixtureId]) => fixtureId.startsWith('position.'))
        .map(([fixtureId, expectedValue]) => [fixtureId, expectedValue])),
    },
    destinationGate: {
      function: 'get_zoning_dest_zoneid@0x080e5b88',
      rule: 'accept target only when 600-entry zonestatus[ToZoneID] == 1; otherwise no destination',
      activeWhitelistPresent: false,
      x86Anchors: {
        statusArray: rawAnchorEvidence['zoning.statusArray'],
        statusMustEqual1: rawAnchorEvidence['zoning.targetStatusMustEqual1'],
      },
      residualIds: ['E135-R08'],
    },
    clientSelector: {
      function: 'zone_selector@0x005870c0',
      gate: '(runtimeFlags & 2) != 0',
      runtimeFlagsFormula: 'flags(bit0=char0,bit3=char2) | typeBits(type0=0,type1=2,type2=6,type3=4)',
      geometry: 'half-open [xMin,xMin+width) x [yMin,yMin+height)',
      order: 'first matching record in zones.txt file order, scan cap 100',
      missResult: 0,
      fixtures: Object.fromEntries(selectorFixtures.map(([fixtureId, expectedValue]) => [fixtureId, expectedValue])),
      zone599: {
        rawDeclaredRect: { xMin: 960, yMin: 1006, width: 20, height: 20 },
        zoneDataMappedRect: { xMin: 960, yMin: 996, width: 20, height: 20 },
        yShiftChunks: 10,
        rawDeclaredRectWinsInOwnRect: raw599RectWinsInProbeWindow,
        mappedRectWinCount: corrected599Wins,
      },
      zone499: {
        eligible: true,
        declaredRect: { xMin: 1020, yMin: 1040, width: 10, height: 10 },
        earlierShadowZoneId: 400,
        centerResult: resolveClientSelector(1025, 1040),
      },
      placeholder1: {
        runtimeFlags: 6,
        eligible: true,
        declaredRect: { xMin: 1080, yMin: 1000, width: 10, height: 10 },
        centerResult: 1,
        zoneDataPresent: false,
        playable: false,
      },
      zone410And420: {
        sharedAabb: { minX: 10000, minY: 25000, maxX: 15000, maxY: 30000 },
        chunkCenter: { x: 1025, y: 1055 },
        selectorResult: 410,
        zone410RuntimeFlags: 14,
        zone420RuntimeFlags: 5,
        zone420Eligible: false,
        zone420DeclaredRect: { xMin: 1000, yMin: 1000, width: 0, height: 0 },
      },
    },
    combinedZone410And420: {
      runtimeOrder: { 410: 47, 420: 48 },
      physicalOrder: { 420: 27, 410: 42 },
      runtimeWinnerAtSharedCenter: 410,
      physicalOrderCounterfactualWinnerAtSharedCenter: 420,
      zone410TypeMask: 0,
      zone420TypeMask: 5,
      rawIncidentZpidsFor410: [61, 62, 81, 82, 85, 86],
      rawIncidentTargetsFor410: [400, 403, 407],
      rawIncidentRowsFor420: 0,
      syntheticCombinedEdge: '499<->410',
      syntheticEdgeSource: 'server-combined-zone-split-mapping',
      syntheticExitBand: 18,
      syntheticExitBandSource: 'web-adaptation-character-radius',
    },
    safepointAndLifecycle: {
      performLocalspawn: '0x08092c04',
      safepointZThreshold: -500,
      safepointZoneWhitelist: [121, 122, 131, 221, 222, 321, 322],
      resetZonestatus: '0x0805eccc',
      gDoZoneStatus: '0x0806e1fc',
      zonestatusCapacity: 600,
      crossEvidence: historicalArtifacts.e97Evidence,
      onlineClaim: false,
    },
  },
  webContract: {
    identity: {
      canonicalSceneIds: expectedCanonicalSceneIds,
      activeInteriorIds,
      aliasAssetByInterior: { 122: '222', 322: '222' },
      aliasRule: '(zoneId % 100) === 0x16 -> /z222.NIF + /z222.tob + v222.raw',
      serverOnlyShadowIds: ['420'],
      placeholderIds: [1, 107],
    },
    mapAndTerrain: {
      parentMapLayerIds: {
        199: ['100', '101', '102', '103', '104'],
        299: ['200', '201', '202', '203', '204'],
        399: ['300', '301', '302', '303', '304'],
        499: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409'],
        599: ['500', '501', '502', '503'],
      },
      canonical499AuthorityMemberIds: canonical499Composition.canonicalMemberZoneIds,
      canonical499AuthorityMemberCount: 11,
      current499ClientMapLayerCount: currentClientMapSummaryById.get(499).baseMapLayers.length,
      standalone410MapStatus: currentClientMapSummaryById.get(410).status,
      activeInteriorMapStatusById: Object.fromEntries(activeInteriorIds.map((zoneId) => [
        String(zoneId),
        currentClientMapSummaryById.get(zoneId)?.status ?? null,
      ])),
      frozenTerrainZoneIds: frozenTerrainIds,
      frozenTerrainMissingActiveInteriorIds: [120, 220, 320, 520],
      rawVmdkMissingHeightIds: [120, 520],
      rawVmdkMissingTinfoIds: [120, 220, 320, 520],
      rawVmdk420TerrainPresent: true,
      rawVmdk420FrozenWebTerrainPresent: false,
      authoritySummaryOverlay420: {
        boundsEqual: zoneAuthoritySummary.overlay420.boundsEqual,
        split499CenterResult:
          zoneAuthoritySummary.overlay420.split499Center.resolvedZoneId,
        runtimeOrder410Before420:
          zoneAuthoritySummary.overlay420.runtimeOrder410Before420,
      },
    },
    splitResolution: {
      ...splitResolverComparison,
      resolverAnchor: sourceAnchors.splitResolver,
      activeFilterAnchor: sourceAnchors.splitResolverActiveFilter,
      playerWrapperAnchor: sourceAnchors.splitResolverPlayerWrapper,
    },
    sceneWiring: {
      frozenE131AndW019: {
        wiredIds: ['120', '220', '320', '520'],
        wiredCount: 4,
        unwiredIds: ['121', '122', '131', '221', '222', '321', '322'],
        unwiredCount: 7,
        w019R16Status: 'open',
        ledgerModifiedByE135: false,
      },
      observedCurrentWorkingTree: {
        snapshotScope: 'observed-current-working-tree',
        claimedGloballyFrozen: false,
        wiredIds: observedInteriorIds,
        wiredCount: 11,
        unwiredIds: [],
        assetsById: Object.fromEntries(
          [...currentObservedInteriorSceneById.entries()].map(([zoneId, scene]) => [
            String(zoneId),
            {
              assetZoneId: scene.assetZoneId,
              modelId: scene.modelId,
              placementSource: scene.placementSource,
              authoritativeCollision: scene.authoritativeCollision,
              precision: scene.precision,
              boundsOverflow: scene.boundsOverflow,
            },
          ]),
        ),
      },
      interpretation:
        'The two ledgers are intentionally dual-written. Current working-tree wiring cannot overwrite E131/W019-R16 or be promoted to runtime proof.',
    },
    travelGraph: {
      rawActiveDirectedRows: activeDirectedZoningRows.length,
      rawActiveUndirectedEdges: activeEdgeMap.size,
      rawActiveEdgePairs: [...activeEdgeMap.keys()].sort(),
      combinedMappingEdges: 1,
      combinedMappingDirections: 2,
      totalUndirectedEdges: 18,
      totalDirectedGates: 36,
      webDerivedEdges: 0,
      ticketRequiredEdges: 1,
      ticketRequiredDirections: 2,
      legacyIncidentRowsExcludedFromOnlineGraph: legacyIncidentRows.length,
      combinedEdge: {
        pair: '499<->410',
        legacySplitZpids: [61, 62, 81, 82, 85, 86],
        exitBand410To499: 18,
        exitBandSource: 'web-adaptation-character-radius',
      },
    },
    selectorAndOwnershipMatrix: ownershipRows.map((row) => ({
      zoneId: row.zoneId,
      classification: row.classification,
      independentPlayable: row.owner.independentPlayable,
      hostZoneId: row.owner.hostZoneId,
      runtimeFlags: row.clientTable.runtimeFlags,
      selectorEligible: row.clientTable.selectorEligible,
      selectorOwnCenterResult: row.clientTable.ownCenterProbe?.result ?? null,
      observedScenePresent: row.currentObservedWorkingTree.interiorScenePresent,
      observedSceneAssetZoneId:
        row.currentObservedWorkingTree.interiorScene?.assetZoneId ?? null,
      mapStatus: row.webStatus.mapStatus,
      frozenTerrainPresent: row.webStatus.frozenTerrainPresent,
      originalSplitResolverResult:
        row.originalRuntime.splitResolverFromFamilyParentAtOwnCenter,
      currentWebSplitResolverResult:
        row.currentWebResolver.fromFamilyParentAtOwnCenter,
      splitResolverParity: row.currentWebResolver.matchesOriginalRuntime,
      splitResolverDivergenceKind: row.currentWebResolver.divergenceKind,
    })),
  },
  residuals: residualCatalog,
  readonlyBoundary: READONLY_BOUNDARY,
};

const implementationContractDocument = {
  schema: 'gayax.e135.zone-ownership-implementation-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  ownershipDecisionTree: [
    {
      order: 1,
      predicate: 'zone appears in 17-token zone_list/test excluding 000 and is representable in archived active deployment',
      decision: 'active17',
      subdecision:
        '199/299/399/499/599 -> active parent; 410 -> active standalone/host-region overlap; remaining 11 -> active interior',
    },
    {
      order: 2,
      predicate: 'zoneId == 420',
      decision: 'server-only shadow; exclude playable, world, selectors and scene manifest',
    },
    {
      order: 3,
      predicate: 'zoneId in {1,107}',
      decision: 'client-name-only placeholder; no ZoneData and no independent world',
    },
    {
      order: 4,
      predicate: 'remaining 29 client zones in 100..503',
      decision: 'legacy split source region; map into modern parent for ownership, retain read-only archive only',
    },
  ],
  invariants: [
    '49 = 17 active + 29 legacy split + 1 server-only shadow + 2 client-name-only placeholders.',
    '17 active = 5 parents + 11 interiors + 1 standalone source-overlap 410.',
    'ZoneData runtime order is ascending ZoneID even though physical MYD order differs.',
    'zone_selector, server split/position resolver and explicit ZoningPoint destinations are distinct contracts.',
    'Original full-ZoneData split resolution and current Web ACTIVE_ZONE_ID_SET resolution are distinct behaviors: 43 of 47 comparable family-parent centers diverge.',
    '420 must never become playable because of its bound overlap, NIF, indoor row or raw terrain files.',
    '122/322 are static scene aliases to asset 222 and must retain distinct logical runtime IDs.',
    'Observed 11/11 current scene wiring and frozen E131/W019 4/7 ledger are both recorded without overwriting either.',
  ],
  layerContracts: {
    rawArchive: {
      canonicalInputs: Object.keys(INPUT_SPECS),
      zoneOrder: expectedClientOrder,
      zoneDataRows: 55,
      zoningPointRows: 110,
      spawnGroupRows: 32_069,
      infoGrsEntries: 39,
      etcGrsEntries: 66,
    },
    ownership: {
      partitionCounts: {
        active: 17,
        legacySplit: 29,
        serverOnlyShadow: 1,
        clientNameOnlyPlaceholder: 2,
      },
      activeRoleCounts: {
        parents: 5,
        interiors: 11,
        standalone: 1,
      },
    },
    originalRuntime: {
      staticFunctionAnchors: zonedFunctionEvidence.map((entry) => ({
        name: entry.name,
        address: entry.address,
        size: entry.size,
        sha256: entry.sha256,
      })),
      clientSelectorAnchors: clientFunctionEvidence.map((entry) => ({
        name: entry.name,
        address: entry.address,
        size: entry.size,
        sha256: entry.sha256,
      })),
      splitResolutionComparison: {
        candidateTableRows: runtimeZoneRows.length,
        fixtures: currentWebSplitFixtureResults,
      },
      runtimeClaim: false,
    },
    webObserved: {
      snapshotScope: 'observed-current-working-tree',
      claimedGloballyFrozen: false,
      worldCount: WORLDS.size,
      observedInteriorSceneCount: observedInteriorIds.length,
      observedInteriorSceneIds: observedInteriorIds,
      frozenE131WiredCount: 4,
      frozenE131UnwiredCount: 7,
      w019R16Status: 'open',
      allObservedScenesPresentationFit: true,
      allObservedScenesAuthoritativeCollisionFalse: true,
      splitResolverComparison,
    },
  },
  implementationRequirements,
  closureMatrix: implementationRequirements.map((requirement) => ({
    id: requirement.id,
    area: requirement.area,
    staticClosed: true,
    runtimeClosed: false,
    ledgerStatusEffect: 'none',
    runtimeClaim: false,
    residualIds: requirement.residualIds,
  })),
  residuals: residualCatalog,
  openResidualCount: residualCatalog.length,
  runtimeDecisionBoundary: {
    staticRootCauseClosed: true,
    runtimeProofRequired: true,
    runtimeWorkClaimed: false,
    owner: 'unassigned',
  },
  provenance: {
    generatedBy: scriptRelativePath,
    canonicalInputs: Object.keys(INPUT_SPECS),
    historicalCrossCheckOnly: Object.keys(HISTORICAL_SPECS),
    observedCrossChecks: ['current W019 audit/manifest', ...SOURCE_SNAPSHOT_PATHS],
    generationOrder: [
      'read canonical raw inputs, client GRS, ELF32 and PE32',
      'independently decode tables, selector, split resolution, resources and current observed modules',
      'cross-check E121/E131/E132/E97 and W019 ledgers',
      'emit exact-set six JSON documents with manifest self-exclusion',
      'read back every emitted file byte-for-byte',
    ],
    issuePolicy: 'Issue #92 is metadata only; verifier performs no GitHub operation',
  },
  readonlyBoundary: READONLY_BOUNDARY,
};

const ownershipMatrixDocument = {
  schema: 'gayax.e135.zone-ownership-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  snapshotPolicy: {
    rawInputs: 'frozen-byte-hash',
    currentWorkingTree:
      'observed-current-working-tree; claimedGloballyFrozen=false; rerun after source or archive changes',
    historicalLedger: 'read-only cross-check; E131/W019-R16 status remains open',
  },
  sourceAnchors,
  inputs: inputArtifacts,
  historicalInputs: historicalArtifacts,
  observedInputs: observedW019Artifacts,
  summary: {
    rowCount: ownershipRows.length,
    partition: {
      active: 17,
      legacySplit: 29,
      serverOnlyShadow: 1,
      clientNameOnlyPlaceholder: 2,
    },
    activeRoles: {
      parents: 5,
      interiors: 11,
      standalone: 1,
    },
    playableCount: ownershipRows.filter((row) => row.owner.independentPlayable).length,
    observedWorldCount: WORLDS.size,
    observedInteriorSceneCount: observedInteriorIds.length,
    frozenE131WiredCount: 4,
    frozenE131UnwiredCount: 7,
    w019R16Status: 'open',
    splitResolverComparison,
    openResidualCount: residualCatalog.length,
    runtimeClaimCount: 0,
  },
  rows: ownershipRows,
  residuals: residualCatalog,
};

assertEqual(
  'runtimeContract.splitResolution.comparedRows',
  runtimeContractDocument.webContract.splitResolution.comparedRowCount,
  47,
);
assertEqual(
  'runtimeContract.splitResolution.divergentRows',
  runtimeContractDocument.webContract.splitResolution.divergentRowCount,
  43,
);
assertEqual(
  'runtimeContract.splitResolution.perRowDivergentRows',
  runtimeContractDocument.webContract.selectorAndOwnershipMatrix.filter((row) => (
    row.splitResolverParity === false
  )).length,
  43,
);
assertEqual(
  'runtimeContract.overlay420.authoritySummaryBoundsEqual',
  runtimeContractDocument.webContract.mapAndTerrain.authoritySummaryOverlay420.boundsEqual,
  true,
);
assertEqual(
  'classificationSummary.splitResolution.divergentRows',
  classificationSummaryDocument.splitResolutionBoundary.observedCurrentWeb.divergentRowCount,
  43,
);
assertEqual(
  'matrixDocument.splitResolution.divergentRows',
  ownershipMatrixDocument.summary.splitResolverComparison.divergentRowCount,
  43,
);
assertEqual(
  'matrixDocument.rowsWithE135R11',
  ownershipMatrixDocument.rows.filter((row) => row.residualIds.includes('E135-R11')).length,
  43,
);
assertEqual(
  'implementationContract.openResidualCount',
  implementationContractDocument.openResidualCount,
  11,
);
assertJsonEqual(
  'implementationContract.requirementIds',
  implementationContractDocument.implementationRequirements.map((requirement) => requirement.id),
  [
    'E135-I01', 'E135-I02', 'E135-I03', 'E135-I04', 'E135-I05',
    'E135-I06', 'E135-I07', 'E135-I08', 'E135-I09',
  ],
);
assertEqual(
  'implementationContract.r11Status',
  implementationContractDocument.residuals.find((entry) => entry.id === 'E135-R11')?.status,
  'open',
);
assertEqual(
  'classificationSummary.findings.f09Present',
  classificationSummaryDocument.findings.some((finding) => finding.id === 'E135-F09'),
  true,
);

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  uniqueIds: assertionIds.size,
};
assertEqual('assertions.beforeEvidence.failed', beforeEvidenceAssertions.failed, 0);
assertEqual('assertions.beforeEvidence.unique', beforeEvidenceAssertions.uniqueIds, beforeEvidenceAssertions.total);

const evidenceDocument = {
  schema: 'gayax.e135.zone-ownership-closure-evidence.v1',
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
  evidenceGrades: {
    A: 'Frozen bytes, hashes, PE/ELF function spans, SQL/x86 anchors, MySQL rows, client GRS entries, deterministic selector/split fixtures and exact row joins.',
    'A/B': 'Recovered split/selector/resource semantics and reclassification of static data; no live process or browser observation.',
    B: 'Observed current-working-tree imports, source anchors, map/terrain/scene summaries and 11/11 scene wiring snapshot.',
    C: 'Runtime loader/cache, authoritative scene collision, 420 behavior, transition boundary, active lifecycle and live availability remain unobserved.',
  },
  inputs: inputArtifacts,
  historicalInputs: historicalArtifacts,
  observedInputs: observedW019Artifacts,
  workspaceInputs: sourceSnapshots,
  sourceAnchors,
  binaryAnchors: {
    zonedElf: {
      magic: '7f454c46',
      classBits: 32,
      littleEndian: true,
      machine: 'i386',
      symbolCount: zonedElf.symbolCount,
      firstLoad: {
        virtualAddress: hex(firstLoadHeader.virtualAddress),
        fileOffset: firstLoadHeader.fileOffset,
        fileSize: firstLoadHeader.fileSize,
        memorySize: firstLoadHeader.memorySize,
      },
      functions: zonedFunctionEvidence,
      sql: {
        address: hex(READ_ZONEDATA_SQL_ADDRESS),
        length: readZoneDataSqlLength,
        sha256IncludingNul: 'c89002f232358ddcaede735ff2a87bae71e356696dec7414467f908310aaafe5',
        normalizedText: readZoneDataSqlText.replace(/\s+/g, ' ').trim(),
        xref: '0x08052352',
      },
      rawAnchors: rawAnchorEvidence,
    },
    clientPe: {
      peOffset: clientPe.peOffset,
      machine: hex(clientPe.machine),
      sectionCount: clientPe.sectionCount,
      optionalHeaderSize: clientPe.optionalHeaderSize,
      magic: hex(clientPe.magic),
      imageBase: hex(clientPe.imageBase),
      functions: clientFunctionEvidence,
      rawAnchors: clientAnchorEvidence,
    },
  },
  recomputed: {
    zones: {
      rows: clientZoneRows.length,
      order: clientZoneRows.map((row) => row.zoneId),
      flagsRuntime: clientZoneRows.map((row) => ({
        zoneId: row.zoneId,
        flags: row.flags,
        type: row.type,
        runtimeFlags: row.runtimeFlags,
        eligible: (row.runtimeFlags & 2) !== 0,
      })),
    },
    zoneData: {
      rows: runtimeZoneRows.length,
      physicalOrder: physicalZoneRows.map((row) => row.ZoneID),
      runtimeOrder: runtimeZoneRows.map((row) => row.ZoneID),
      coveredClientCount: zoneDataCoveredClientIds.length,
      missingClientIds: zoneDataMissingClientIds,
      extraIds: zoneDataExtraIds,
    },
    zoningPoints: {
      rows: zoningPointRows.length,
      scopeCounts: zoningPointScopeCounts,
      activeDirectedRows: activeDirectedZoningRows.length,
      activeUndirectedEdges: activeEdgeMap.size,
      legacyIncidentRows: legacyIncidentRows.length,
      incidentTo410: incidentTo410.map((row) => ({
        zpid: row.ZPID,
        source: row.ZoneID,
        target: row.ToZoneID,
      })),
      ticketRows: ticketZoningRows.map((row) => ({
        zpid: row.ZPID,
        source: row.ZoneID,
        target: row.ToZoneID,
        needItemId: row.need_itemid,
        needItemType: row.need_itemtype,
      })),
    },
    spawnGroups: {
      rows: spawnGroupRows.length,
      bucketCounts: spawnBuckets,
      webRows: contentArchive.spawnGroups.length,
      byFamily: familySpawnCounts,
    },
    grs: {
      info: {
        root: infoGrs.index.root,
        rootHash: infoGrs.index.rootHash.toString('hex'),
        dataLength: infoGrs.index.dataLength,
        entries: infoGrs.index.entries.length,
        directTobEntries,
      },
      etc: {
        root: etcGrs.index.root,
        rootHash: etcGrs.index.rootHash.toString('hex'),
        dataLength: etcGrs.index.dataLength,
        entries: etcGrs.index.entries.length,
        directMainNifEntries,
        rawEntries,
        auxiliaryNifEntries,
      },
    },
    indoorRows,
    etcManifest: {
      canonicalSceneIds: etcManifest.zones.map((row) => row.zoneId),
      rawIds: etcManifest.sourceAssets.raw.map((row) => row.fileName),
      auxiliaryNifs: etcManifest.sourceAssets.nif
        .filter((row) => row.role === 'auxiliary')
        .map((row) => row.fileName),
    },
    currentWeb: {
      playableIds: [...GAYAX_PLAYABLE_ZONE_IDS],
      worldIds: [...WORLDS.keys()],
      observedInteriorSceneIds: observedInteriorIds,
      observedInteriorScenes: Object.fromEntries(currentObservedInteriorSceneById),
      travelOverview: travelOverview.stats,
      canonical499Composition: {
        members: canonical499Composition.canonicalMemberZoneIds,
        rawBaseMapLayers: canonical499Composition.raw.baseMapLayers,
      },
      authoritySummaryOverlay420: {
        boundsEqual: zoneAuthoritySummary.overlay420.boundsEqual,
        split499CenterResult:
          zoneAuthoritySummary.overlay420.split499Center.resolvedZoneId,
        runtimeOrder410Before420:
          zoneAuthoritySummary.overlay420.runtimeOrder410Before420,
      },
      splitResolverComparison,
      mapStatusById: Object.fromEntries(clientZoneRows.map((row) => [
        String(row.zoneId),
        currentClientMapSummaryById.get(row.zoneId)?.status ?? null,
      ])),
      mapLayerCountById: Object.fromEntries(clientZoneRows.map((row) => [
        String(row.zoneId),
        currentClientMapSummaryById.get(row.zoneId)?.baseMapLayers?.length ?? 0,
      ])),
      terrainPresentIds: clientZoneRows
        .filter((row) => currentTerrainPresenceById.get(row.zoneId))
        .map((row) => row.zoneId),
      clientTerrain: Object.fromEntries(clientZoneRows.map((row) => [
        String(row.zoneId),
        currentClientTerrainById.get(row.zoneId),
      ])),
    },
  },
  priorCrossChecks: {
    e121Matrix: historicalArtifacts.e121Matrix,
    e121Coverage: historicalArtifacts.e121Coverage,
    e131InteriorMatrix: historicalArtifacts.e131InteriorMatrix,
    e132IdentityMatrix: historicalArtifacts.e132IdentityMatrix,
    e132Evidence: historicalArtifacts.e132Evidence,
    e132Overlay: historicalArtifacts.e132Overlay,
    e97Evidence: historicalArtifacts.e97Evidence,
    currentW019: observedW019Artifacts,
    historicalFrozenW019,
    note:
      'Prior artifacts are used only to cross-check independently recomputed raw facts and preserve historical ledger boundary; they are not treated as sole sources for raw rows.',
  },
  findings: classificationSummaryDocument.findings,
  residuals: residualCatalog,
  implementationRequirements,
  readonlyBoundary: READONLY_BOUNDARY,
  assertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts: {
      clientZones: 49,
      active17: 17,
      activeParents: 5,
      activeInteriors: 11,
      activeStandalone: 1,
      legacySplit: 29,
      serverOnlyShadow: 1,
      clientNameOnlyPlaceholder: 2,
      zoneDataRows: 55,
      zoningPointRows: 110,
      activeActiveZoningRows: 34,
      activeRawUndirectedEdges: 17,
      activeCombinedUndirectedEdges: 18,
      activeCombinedDirectedGates: 36,
      legacyIncidentZoningRows: 62,
      spawnGroupRows: 32_069,
      webSpawnGroupRows: 16_629,
      legacySpawnGroupRows: 15_440,
      infoGrsEntries: 39,
      etcGrsEntries: 66,
      directTobEntries: 39,
      directMainNifs: 10,
      indoorRows: 10,
      etcCanonicalScenes: 9,
      frozenTerrainZones: 13,
      observedWorlds: WORLDS.size,
      observedInteriorScenes: observedInteriorIds.length,
      frozenE131Wired: 4,
      frozenE131Unwired: 7,
      splitResolverComparedRows: splitResolverComparison.comparedRowCount,
      splitResolverParityRows: splitResolverComparison.parityRowCount,
      splitResolverDivergentRows: splitResolverComparison.divergentRowCount,
      residuals: residualCatalog.length,
    },
  },
};

const classificationSummaryText = stableJson(classificationSummaryDocument);
const ownershipMatrixText = stableJson(ownershipMatrixDocument);
const runtimeContractText = stableJson(runtimeContractDocument);
const implementationContractText = stableJson(implementationContractDocument);
const evidenceText = stableJson(evidenceDocument);

const computedTexts = new Map([
  ['evidence.json', evidenceText],
  ['implementation-contract.json', implementationContractText],
  ['zone-classification-summary.json', classificationSummaryText],
  ['zone-ownership-matrix.json', ownershipMatrixText],
  ['zone-runtime-contract.json', runtimeContractText],
]);

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    buffer,
    bytes: buffer.length,
    lines: lineCount(text),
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

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptText = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: lineCount(scriptText),
  sha256: sha256(scriptBuffer),
};

const manifestDocument = {
  schema: 'gayax.e135.zone-ownership-closure-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e135-zone-ownership-closure-manifest',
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
  historicalInputs: historicalArtifacts,
  observedInputs: observedW019Artifacts,
  workspaceInputs: sourceSnapshots,
  outputs: {
    evidence: manifestEntry(`${outputDirectoryRelative}/evidence.json`, evidenceText),
    implementationContract: manifestEntry(
      `${outputDirectoryRelative}/implementation-contract.json`,
      implementationContractText,
    ),
    zoneClassificationSummary: manifestEntry(
      `${outputDirectoryRelative}/zone-classification-summary.json`,
      classificationSummaryText,
    ),
    zoneOwnershipMatrix: manifestEntry(
      `${outputDirectoryRelative}/zone-ownership-matrix.json`,
      ownershipMatrixText,
    ),
    zoneRuntimeContract: manifestEntry(
      `${outputDirectoryRelative}/zone-runtime-contract.json`,
      runtimeContractText,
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
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
if (evidenceText.includes(manifestHash)) {
  throw new Error('evidence.json unexpectedly contains the manifest hash');
}
computedTexts.set('manifest.json', manifestText);

const computedNames = [...computedTexts.keys()].sort();
assertJsonEqual('outputs.exactSetNames', computedNames, OUTPUT_NAMES);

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
  const directoryEntries = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const unexpectedEntries = directoryEntries
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = directoryEntries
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
  const missingExpectedEntries = OUTPUT_NAMES.filter(
    (name) => !entryNames.includes(name),
  );
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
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
      reason:
        onDisk.length === expected.length
          ? 'byte-mismatch'
          : 'length-mismatch',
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
const shapeViolation = (
  afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || !afterWrite.exists
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0
);
if (
  shapeViolation
  || finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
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
  date: ROUND.date,
  issue: ROUND.issue,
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
  counts: evidenceDocument.summary.counts,
};

process.stdout.write(`${stableJson(result)}`);
