#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseDdsHeader, parsePngHeader } from '../src/client-map-format.js';
import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  collectSceneLods,
  parseNif,
  transformPoint,
} from '../src/nif-format.js';
import { WATER_TEXTURE_NAMES } from '../src/water-assets.js';
import {
  WATER_LOADER_FAMILIES,
  WATER_WEBGL_CONVERSION,
  buildWaterNifPlacement,
  buildWaterPlacementContext,
  buildWaterPlacementPlan,
} from '../src/water-placement.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import {
  DEFAULT_VMDK_DIR,
  extractVmdkFiles,
} from './import-gayax-patrol-nodes.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 88,
  evidenceId: 'E133',
  issue: 88,
  routeKey: 'RR-06+RR-07',
  routeIds: Object.freeze(['RR-06', 'RR-07']),
  status: 'static-subgates-closed-runtime-open',
  title:
    'E133 W019-R06 water runtime gap and original resource-boundary static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const clientRoot = path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const frozenZonedDirectory = path.join(
  projectRoot,
  'imports',
  'gayax-server',
  'zoned',
);
const scriptRelativePath =
  'gayax-web/scripts/verify-e133-water-runtime-gap.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e133-water-runtime-gap';
const outputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e133-water-runtime-gap',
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
  'water-assets-recomputed.json',
  'water-census-reconciled.json',
  'water-runtime-contract.json',
]);
const declaredOutputNames = [...OUTPUT_NAMES].sort();

const WATER_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_BLOCK_TYPES,
  'NiTriStrips',
  'NiTriStripsData',
]);
const WATER_PARSED_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_PARSED_BLOCK_TYPES,
  'NiRotatingParticles',
  'NiRotatingParticlesData',
]);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const md5 = (value) => createHash('md5').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const normalizeNumber = (value) => (Object.is(value, -0) ? 0 : value);
const round = (value, digits = 6) => {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  return normalizeNumber(Math.round(Number(value) * factor) / factor);
};
const roundDeep = (value, digits = 6) => {
  if (Array.isArray(value)) return value.map((entry) => roundDeep(entry, digits));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        roundDeep(entry, digits),
      ]),
    );
  }
  return typeof value === 'number' ? round(value, digits) : value;
};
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
  check(
    id,
    passed,
    detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}
function assertJsonEqual(id, actual, expected, detail = null) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  check(
    id,
    canonicalJson(actual) === canonicalJson(expected),
    detail ?? `${actualText} == ${expectedText}`,
  );
}
function assertApprox(id, actual, expected, tolerance = 1e-6, detail = null) {
  const passed = (
    Number.isFinite(Number(actual))
    && Number.isFinite(Number(expected))
    && Math.abs(Number(actual) - Number(expected)) <= tolerance
  );
  check(
    id,
    passed,
    detail ?? `${actual} ~= ${expected} (tol ${tolerance})`,
  );
}

const INPUT_SPECS = Object.freeze({
  vmdkDescriptor: {
    role: 'canonical-server-sparse-vmdk-descriptor',
    logicalPath:
      'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/Red Hat Linux.vmdk',
    filePath: path.join(DEFAULT_VMDK_DIR, 'Red Hat Linux.vmdk'),
    bytes: 1_887,
    sha256: '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
  },
  clientBinary: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(clientRoot, 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  waterGrs: {
    role: 'canonical-client-water-nif-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'water.grs'),
    bytes: 7_199_268,
    sha256: '974c48e96d30ef51f86f9cc0d9c27946c4128f6cf8990597c2685c321aa3c910',
  },
  waterPngGrs: {
    role: 'canonical-client-water-png-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'water_png.grs'),
    bytes: 266_894,
    sha256: 'd68b4fcad1a4b2c230c3acc045f9b7a89aa0f9d618a52f8fbf1cca121c8e4093',
  },
  waterDdsGrs: {
    role: 'canonical-client-water-dds-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water_dds.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'water_dds.grs'),
    bytes: 821_146,
    sha256: '59948b4f59e5aed0ddeb25a8370171c0fc1463b12e4432e0e9a0574a517d0e23',
  },
  clientMapJson: {
    role: 'workspace-client-map-archive',
    logicalPath: 'gayax-web/imports/gayax-client-map.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-client-map.json'),
    bytes: 251_819,
    sha256: 'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
    json: true,
  },
  patrolNodesJson: {
    role: 'workspace-patrol-node-archive',
    logicalPath: 'gayax-web/imports/gayax-patrol-nodes.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-patrol-nodes.json'),
    bytes: 340_605,
    sha256: '5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc',
    json: true,
  },
  contentJson: {
    role: 'workspace-derived-content-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
    json: true,
  },
  waterAssetsJson: {
    role: 'workspace-water-assets-archive',
    logicalPath: 'gayax-web/imports/gayax-water-assets.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-water-assets.json'),
    bytes: 521_273,
    sha256: '06778b75bac027b3abc39881716bd01bbb8bbadc9ffef8c3732f8998f6b787f6',
    json: true,
  },
  waterAssetsManifestJson: {
    role: 'workspace-water-assets-manifest',
    logicalPath:
      'gayax-web/imports/gayax-water-assets.manifest.json',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-water-assets.manifest.json',
    ),
    bytes: 326_880,
    sha256: 'f7c89bb67573a403ba6b33287ae17c317d1c9cb1846869ea6880d03f1f003c17',
    json: true,
  },
  e94Census: {
    role: 'prior-e94-patrol-water-census',
    logicalPath:
      'gayax-web/output/reverse-e94-dynamic-scene-doors/patrol-water-census.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e94-dynamic-scene-doors',
      'patrol-water-census.json',
    ),
    bytes: 81_762,
    sha256: '58736e59247157b329569a5043c87adf5f1f09621a68e3ec0177ad91ecfdcaa1',
    json: true,
  },
  e103Contract: {
    role: 'prior-e103-server-tinfo-contract',
    logicalPath:
      'gayax-web/output/reverse-e103-zone599-water/tinfo-water-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e103-zone599-water',
      'tinfo-water-contract.json',
    ),
    bytes: 31_944,
    sha256: '9e9baecc6680723b94bd37f6c5fec7f0362bbce170d61727e864fd585e6908d1',
    json: true,
  },
  e110Contract: {
    role: 'prior-e110-elf-tinfo-lifecycle-contract',
    logicalPath:
      'gayax-web/output/reverse-e110-zone-reconnect/tinfo-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e110-zone-reconnect',
      'tinfo-contract.json',
    ),
    bytes: 23_660,
    sha256: '3bd0e5bdf97ffbe643d7e430ba226c1ce87e07c4eb338e84e3827b4fa22cc174',
    json: true,
  },
  e116Contract: {
    role: 'prior-e116-world-runtime-water-contract',
    logicalPath:
      'gayax-web/output/reverse-e116-world-runtime/dynamic-type4-water-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e116-world-runtime',
      'dynamic-type4-water-contract.json',
    ),
    bytes: 113_545,
    sha256: '298d83daf8d0828f8a7ee4a2015906d31daf417d28659116dd3ef5146c56b6c3',
    json: true,
  },
  w019Audit: {
    role: 'current-w019-map-fidelity-audit',
    logicalPath:
      'gayax-web/output/forward-rf-w019-map-fidelity/map-fidelity-audit.json',
    filePath: path.join(
      projectRoot,
      'output',
      'forward-rf-w019-map-fidelity',
      'map-fidelity-audit.json',
    ),
    bytes: 285_755,
    sha256: '8f00be017ed96458921ea585924d9d19df5e173e28f3154a5cdf400eb86577b6',
    json: true,
  },
  waterWorldQa: {
    role: 'current-water-world-static-qa-report',
    logicalPath:
      'gayax-web/output/playwright/water-world-qa-report.json',
    filePath: path.join(
      projectRoot,
      'output',
      'playwright',
      'water-world-qa-report.json',
    ),
    bytes: 596_553,
    sha256: '5b4b302affda66da55380bbbd2bfeb719580da084f90448dbfce2346557636c4',
    json: true,
  },
});

const inputBuffers = {};
const parsedJsonInputs = {};
const inputArtifacts = {};
for (const [key, spec] of Object.entries(INPUT_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  inputBuffers[key] = buffer;
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, sha256(buffer), spec.sha256);
  if (spec.json) parsedJsonInputs[key] = JSON.parse(buffer.toString('utf8'));
  inputArtifacts[key] = {
    key,
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    lines: spec.json ? undefined : null,
    sha256: sha256(buffer),
  };
  if (!spec.json) {
    const text = buffer.toString('latin1');
    inputArtifacts[key].lines = null;
    inputArtifacts[key].encoding = 'binary';
    inputArtifacts[key].binaryTextProbeOk = text.length === buffer.length;
  }
}

const {
  clientMapJson: clientMapArchive,
  patrolNodesJson: patrolArchive,
  contentJson: contentArchive,
  waterAssetsJson: archivedWaterAssets,
  waterAssetsManifestJson: archivedWaterManifest,
  e94Census: e94Census,
  e103Contract: e103Contract,
  e110Contract: e110Contract,
  e116Contract: e116Contract,
  w019Audit: w019Audit,
  waterWorldQa: waterWorldQa,
} = parsedJsonInputs;

const SOURCE_SNAPSHOT_PATHS = Object.freeze([
  'gayax-web/src/nif-format.js',
  'gayax-web/src/water-placement.js',
  'gayax-web/src/water-assets.js',
  'gayax-web/src/water-qa.js',
  'gayax-web/scripts/grs.js',
  'gayax-web/scripts/import-gayax-patrol-nodes.js',
  'gayax-web/scripts/import-gayax-water.js',
  'gayax-web/scripts/water-world-qa.mjs',
  'gayax-web/scripts/verify-zone599-water-contract.mjs',
  'gayax-web/scripts/verify-e116-world-runtime.mjs',
  'gayax-web/src/mob-runtime.js',
  'gayax-web/src/terrain.js',
  'gayax-web/src/terrain-format.js',
  'gayax-web/public/terrain-collision.js',
  'gayax-web/src/server.js',
  'gayax-web/src/worlds.js',
  'gayax-web/src/realtime.js',
  'gayax-web/public/world-renderer.js',
  'gayax-web/public/game-app.js',
]);

const sourceTexts = new Map();
const sourceSnapshots = {};
for (const relativePath of SOURCE_SNAPSHOT_PATHS) {
  const absolutePath = path.join(repoRoot, relativePath);
  const buffer = fs.readFileSync(absolutePath);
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
    `source.${relativePath}.present`,
    buffer.length > 0 && lineCount(text) > 0,
    `${buffer.length}B/${lineCount(text)}L`,
  );
}

function sourceAnchor(id, relativePath, needle, occurrence = 0) {
  const text = sourceTexts.get(relativePath);
  if (text === undefined) throw new Error(`missing source snapshot: ${relativePath}`);
  let cursor = 0;
  let found = -1;
  for (let index = 0; index <= occurrence; index += 1) {
    found = text.indexOf(needle, cursor);
    if (found < 0) {
      throw new Error(`${id}: needle not found in ${relativePath}: ${needle}`);
    }
    cursor = found + needle.length;
  }
  const line = text.slice(0, found).split('\n').length;
  check(id, line > 0, `${relativePath}:${line} :: ${needle}`);
  return {
    path: relativePath,
    line,
    needle,
    sourceSha256: sourceSnapshots[relativePath].sha256,
  };
}

const sourceAnchors = {
  waterFamilies: sourceAnchor(
    'anchor.waterFamilies',
    'gayax-web/src/water-placement.js',
    'export const WATER_LOADER_FAMILIES = Object.freeze({',
  ),
  waterWebglConversion: sourceAnchor(
    'anchor.waterWebglConversion',
    'gayax-web/src/water-placement.js',
    "'nif(x,y,z) -> webgl(x/20,z/20,+y/20)'",
  ),
  waterRuntimeBoundary: sourceAnchor(
    'anchor.waterRuntimeBoundary',
    'gayax-web/src/water-placement.js',
    'placement manifest only; renderer, collision, swimming and server water entities are not wired',
  ),
  waterPlanBuilder: sourceAnchor(
    'anchor.waterPlanBuilder',
    'gayax-web/src/water-placement.js',
    'export function buildWaterPlacementPlan({',
  ),
  waterMetadataReader: sourceAnchor(
    'anchor.waterMetadataReader',
    'gayax-web/src/water-assets.js',
    'function readMetadata()',
  ),
  waterNifGetter: sourceAnchor(
    'anchor.waterNifGetter',
    'gayax-web/src/water-assets.js',
    'export function getWaterNif(nifId)',
  ),
  waterRuntimeAudit: sourceAnchor(
    'anchor.waterRuntimeAudit',
    'gayax-web/src/water-qa.js',
    'export function auditWaterRuntimeVisibility({',
  ),
  waterServerRoutePattern: sourceAnchor(
    'anchor.waterServerRoutePattern',
    'gayax-web/src/water-qa.js',
    "serverRoute: /\\/api\\/water-assets",
  ),
  nativeWaterParsed: sourceAnchor(
    'anchor.nativeWaterParsed',
    'gayax-web/scripts/import-gayax-water.js',
    'export const WATER_PARSED_EXTRA_BLOCK_TYPES = Object.freeze([',
  ),
  grsIndex: sourceAnchor(
    'anchor.grsIndex',
    'gayax-web/scripts/grs.js',
    'export function readGrsIndex(buffer)',
  ),
  grsDecode: sourceAnchor(
    'anchor.grsDecode',
    'gayax-web/scripts/grs.js',
    'export function decodeGrsResource(buffer, index, entry, keyStream = createKeyStream())',
  ),
  vmdkExtract: sourceAnchor(
    'anchor.vmdkExtract',
    'gayax-web/scripts/import-gayax-patrol-nodes.js',
    'export function extractVmdkFiles(vmdkDir, fileSpecs) {',
  ),
  terrainHalfEven: sourceAnchor(
    'anchor.terrainHalfEven',
    'gayax-web/public/terrain-collision.js',
    'export function roundHalfEven(value)',
  ),
  terrainTileIndex: sourceAnchor(
    'anchor.terrainTileIndex',
    'gayax-web/public/terrain-collision.js',
    'export function terrainTileIndex(terrain, localX, localY)',
  ),
  terrainSnapshot: sourceAnchor(
    'anchor.terrainSnapshot',
    'gayax-web/src/terrain.js',
    'export function terrainCollisionSnapshot(terrain)',
  ),
  mobWaterPoint: sourceAnchor(
    'anchor.mobWaterPoint',
    'gayax-web/src/mob-runtime.js',
    'function isTerrainWaterPoint(terrain, tinfo, x, y)',
  ),
  mobReverseRow: sourceAnchor(
    'anchor.mobReverseRow',
    'gayax-web/src/mob-runtime.js',
    'const fileRow = terrain.height - 1 - tile.y;',
  ),
  e116EvaluateCensus: sourceAnchor(
    'anchor.e116EvaluateCensus',
    'gayax-web/scripts/verify-e116-world-runtime.mjs',
    'function evaluatePatrolWater(mode) {',
  ),
  e116ReverseName: sourceAnchor(
    'anchor.e116ReverseName',
    'gayax-web/scripts/verify-e116-world-runtime.mjs',
    "const e103ReverseRowRecomputation = evaluatePatrolWater('e103ReverseRow');",
  ),
  e103ServerConstants: sourceAnchor(
    'anchor.e103ServerConstants',
    'gayax-web/scripts/verify-zone599-water-contract.mjs',
    'const serverConstants = {',
  ),
  waterWorldQaRuntimePaths: sourceAnchor(
    'anchor.waterWorldQaRuntimePaths',
    'gayax-web/scripts/water-world-qa.mjs',
    'const RUNTIME_SOURCE_PATHS = Object.freeze({',
  ),
};

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/implementation-contract.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/water-assets-recomputed.json`,
    `${outputDirectoryRelative}/water-census-reconciled.json`,
    `${outputDirectoryRelative}/water-runtime-contract.json`,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-88-RR-06-RR-07-E133-W019-R06-水体运行态与原版资源边界静态闭环.md',
  ],
  notModified: [
    'product runtime source code',
    'client binary, GRS packages, map assets, or terrain assets',
    'gayax-web/data',
    'gayax-web/imports',
    'W019, E116, E131, E132, report 71, and all other working-tree changes',
    'Git history, branches, or index',
  ],
  excludedActions: [
    'network access',
    'SSH',
    'VM boot or guest execution',
    'GUI or browser rendering',
    'server/runtime process start',
    'Worker/agent spawning',
    'Git writes',
  ],
});

// ---------------------------------------------------------------------------
// Canonical sparse VMDK inventories and tinfo buffers
// ---------------------------------------------------------------------------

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
  entries.sort((left, right) => left.name.localeCompare(right.name));
  return entries;
}

const rawTerrainVmdkRoot = '/game/newworld/zoned';
const rawDirectoryExtraction = extractVmdkFiles(
  DEFAULT_VMDK_DIR,
  [{ key: 'zonedDirectory', path: rawTerrainVmdkRoot }],
);
const rawDirectoryFile = rawDirectoryExtraction.files.zonedDirectory;
const rawDirectoryEntries = parseExt3DirectoryEntries(rawDirectoryFile.buffer);
const rawTerrainEntries = rawDirectoryEntries.filter((entry) => (
  /^(?:height|tinfo)\d{3}\.raw$/.test(entry.name)
));
const rawTinfoEntries = rawTerrainEntries.filter((entry) => (
  entry.name.startsWith('tinfo')
));
const rawHeightEntries = rawTerrainEntries.filter((entry) => (
  entry.name.startsWith('height')
));
const zonedDirectoryEntry = rawDirectoryEntries.find(
  (entry) => entry.name === 'zoned',
);
check('vmdk.directory.zonedEntry', Boolean(zonedDirectoryEntry), 'zoned entry');
const extractionSpecs = [
  ...rawTinfoEntries.map((entry) => {
    const match = /^tinfo(\d{3})\.raw$/.exec(entry.name);
    return {
      key: `tinfo${match[1]}`,
      kind: 'tinfo',
      zoneId: Number(match[1]),
      fileName: entry.name,
      path: `${rawTerrainVmdkRoot}/${entry.name}`,
    };
  }),
  {
    key: 'zoned',
    kind: 'zoned',
    fileName: 'zoned',
    path: `${rawTerrainVmdkRoot}/zoned`,
  },
];
const rawExtraction = extractVmdkFiles(DEFAULT_VMDK_DIR, extractionSpecs);
assertJsonEqual(
  'vmdk.extraction.sourceMatchesDirectory',
  rawExtraction.source,
  rawDirectoryExtraction.source,
);

const tinfoFiles = [];
const tinfoBuffers = new Map();
const tinfoAggregate = createHash('sha256');
let tinfoTotalBytes = 0;
for (const spec of extractionSpecs.filter((entry) => entry.kind === 'tinfo')) {
  const extracted = rawExtraction.files[spec.key];
  const buffer = extracted.buffer;
  tinfoAggregate.update(spec.fileName);
  tinfoAggregate.update(Buffer.from([0]));
  tinfoAggregate.update(buffer);
  tinfoTotalBytes += buffer.length;
  tinfoBuffers.set(spec.zoneId, buffer);
  tinfoFiles.push({
    fileName: spec.fileName,
    zoneId: spec.zoneId,
    vmdkPath: spec.path,
    inode: extracted.inode,
    inodeSize: extracted.inodeSize,
    bytes: buffer.length,
    blockPointers: [...extracted.blockPointers],
    sha256: sha256(buffer),
  });
}
const tinfoAggregateSha256 = tinfoAggregate.digest('hex');
const zonedExtracted = rawExtraction.files.zoned;
const zonedBuffer = zonedExtracted.buffer;

const descriptorFile = rawExtraction.source.descriptorFile;
const extents = rawExtraction.source.extents;
const vmdkSourceSummary = {
  descriptor: rawExtraction.source.descriptor,
  descriptorFile,
  partitions: rawExtraction.source.partitions,
  partition: rawExtraction.source.partition,
  filesystem: rawExtraction.source.filesystem,
  extentCount: extents.length,
  extentSummary: {
    descriptorSectors: [...new Set(extents.map((entry) => entry.descriptorSectors))],
    capacitySectors: [...new Set(extents.map((entry) => entry.capacitySectors))],
    grainSectors: [...new Set(extents.map((entry) => entry.grainSectors))],
    gtesPerGrainTable: [
      ...new Set(extents.map((entry) => entry.gtesPerGrainTable)),
    ],
    headerSha256: [...new Set(extents.map((entry) => entry.headerSha256))],
    physicalBytes: extents.reduce(
      (sum, entry) => sum + entry.physicalBytes,
      0,
    ),
    logicalBytes: extents.reduce(
      (sum, entry) => sum + entry.logicalBytes,
      0,
    ),
  },
  extents,
};

assertEqual('vmdk.descriptor.bytes', descriptorFile.bytes, 1_887);
assertEqual(
  'vmdk.descriptor.sha256',
  descriptorFile.sha256,
  INPUT_SPECS.vmdkDescriptor.sha256,
);
assertEqual('vmdk.partitions.count', rawExtraction.source.partitions.length, 4);
assertEqual('vmdk.partition.index', rawExtraction.source.partition.index, 2);
assertEqual('vmdk.partition.startLba', rawExtraction.source.partition.startLba, 96_390);
assertEqual('vmdk.partition.sectors', rawExtraction.source.partition.sectors, 163_846_935);
assertJsonEqual('vmdk.filesystem', rawExtraction.source.filesystem, {
  type: 'ext2/ext3',
  blockSize: 4_096,
  inodeSize: 128,
  inodesCount: 10_256_384,
  blocksCount: 20_480_866,
});
assertEqual('vmdk.extents.count', extents.length, 32);
assertJsonEqual(
  'vmdk.extents.descriptorSectors',
  vmdkSourceSummary.extentSummary.descriptorSectors,
  [26_214_400],
);
assertJsonEqual(
  'vmdk.extents.grainSectors',
  vmdkSourceSummary.extentSummary.grainSectors,
  [128],
);
assertJsonEqual(
  'vmdk.extents.gtesPerGrainTable',
  vmdkSourceSummary.extentSummary.gtesPerGrainTable,
  [512],
);
assertEqual(
  'vmdk.extents.headerSha256Uniform',
  vmdkSourceSummary.extentSummary.headerSha256.length,
  1,
);
assertEqual(
  'vmdk.extents.headerSha256',
  vmdkSourceSummary.extentSummary.headerSha256[0],
  '34a0526b0dda81139f4a67342b7a1dde6f619cdab5319247b06936bec129efb4',
);

assertEqual('vmdk.directory.inode', rawDirectoryFile.inode, 196_609);
assertEqual('vmdk.directory.bytes', rawDirectoryFile.buffer.length, 106_496);
assertEqual('vmdk.directory.entries', rawDirectoryEntries.length, 547);
assertEqual('vmdk.directory.terrainEntries', rawTerrainEntries.length, 104);
assertEqual('vmdk.directory.heightEntries', rawHeightEntries.length, 53);
assertEqual('vmdk.directory.tinfoEntries', rawTinfoEntries.length, 51);
assertEqual(
  'vmdk.directory.nonTerrainEntries',
  rawDirectoryEntries.length - rawTerrainEntries.length,
  443,
);
check(
  'vmdk.directory.terrainRegularFiles',
  rawTerrainEntries.every((entry) => entry.fileType === 1),
  'all terrain entries are regular files',
);
assertEqual('vmdk.tinfo.count', tinfoFiles.length, 51);
assertEqual('vmdk.tinfo.totalBytes', tinfoTotalBytes, 45_056_000);
assertEqual(
  'vmdk.tinfo.aggregateSha256',
  tinfoAggregateSha256,
  '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
);
const tinfoIds = tinfoFiles.map((entry) => entry.zoneId).sort(numericSort);
assertJsonEqual(
  'vmdk.tinfo.missingActiveIds',
  [120, 220, 320, 520, 599].filter((id) => !tinfoIds.includes(id)),
  [120, 220, 320, 520],
);
assertEqual(
  'vmdk.tinfo.599.present',
  tinfoBuffers.has(599),
  true,
);
assertEqual(
  'vmdk.tinfo.410.present',
  tinfoBuffers.has(410),
  true,
);

function tinfoByteStats(buffer) {
  let waterCells = 0;
  let bit7Cells = 0;
  let waterAndBit7 = 0;
  for (const byte of buffer) {
    const water = (byte & 7) === 5;
    const bit7 = (byte & 0x80) !== 0;
    if (water) waterCells += 1;
    if (bit7) bit7Cells += 1;
    if (water && bit7) waterAndBit7 += 1;
  }
  return { bytes: buffer.length, waterCells, bit7Cells, waterAndBit7 };
}

const tinfoStatsByZone = Object.fromEntries(
  tinfoFiles.map((file) => [
    String(file.zoneId),
    tinfoByteStats(tinfoBuffers.get(file.zoneId)),
  ]),
);
assertEqual('vmdk.tinfo.599.waterCells', tinfoStatsByZone['599'].waterCells, 160_518);
assertEqual('vmdk.tinfo.599.bit7Cells', tinfoStatsByZone['599'].bit7Cells, 483_456);
assertEqual('vmdk.tinfo.410.waterCells', tinfoStatsByZone['410'].waterCells, 0);

function inventoryDirectoryFiles(directory) {
  const files = fs.readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
  return files.map((fileName) => {
    const buffer = fs.readFileSync(path.join(directory, fileName));
    return { fileName, bytes: buffer.length, sha256: sha256(buffer), buffer };
  });
}

const frozenZonedFiles = inventoryDirectoryFiles(frozenZonedDirectory);
const frozenTinfoFiles = frozenZonedFiles.filter((entry) => (
  /^tinfo\d{3}\.raw$/.test(entry.fileName)
));
const frozenHeightFiles = frozenZonedFiles.filter((entry) => (
  /^height\d{3}\.raw$/.test(entry.fileName)
));
assertEqual('frozen.height.count', frozenHeightFiles.length, 13);
assertEqual('frozen.tinfo.count', frozenTinfoFiles.length, 13);
let frozenTinfoMismatches = 0;
for (const file of frozenTinfoFiles) {
  const match = /^tinfo(\d{3})\.raw$/.exec(file.fileName);
  const zoneId = Number(match[1]);
  const rawBuffer = tinfoBuffers.get(zoneId);
  const matches = Boolean(rawBuffer) && rawBuffer.equals(file.buffer);
  if (!matches) frozenTinfoMismatches += 1;
  assertEqual(
    `frozen.tinfo.${zoneId}.matchesVmdk`,
    matches,
    true,
    `${file.fileName} ${file.sha256}`,
  );
}
assertEqual('frozen.tinfo.mismatches', frozenTinfoMismatches, 0);

assertEqual(
  'cross.e103.inventory.count',
  e103Contract.inventory.tinfo.count,
  51,
);
assertEqual(
  'cross.e103.inventory.aggregateSha256',
  e103Contract.inventory.tinfo.aggregateSha256,
  tinfoAggregateSha256,
);
assertJsonEqual(
  'cross.e103.inventory.ids',
  e103Contract.inventory.tinfo.ids.map(Number).sort(numericSort),
  tinfoIds,
);
assertJsonEqual(
  'cross.e103.inventory.missingIds',
  e103Contract.inventory.tinfo.missingIds.map(Number).sort(numericSort),
  [120, 220, 320, 520],
);
const e103InventoryMatches =
  e103Contract.inventory.tinfo.count === tinfoFiles.length
  && e103Contract.inventory.tinfo.aggregateSha256 === tinfoAggregateSha256
  && canonicalJson(
    e103Contract.inventory.tinfo.ids.map(Number).sort(numericSort),
  ) === canonicalJson(tinfoIds)
  && canonicalJson(
    e103Contract.inventory.tinfo.missingIds.map(Number).sort(numericSort),
  ) === canonicalJson([120, 220, 320, 520]);
assertEqual('cross.e103.inventory.matches', e103InventoryMatches, true);
const e116TinfoFiles = e116Contract.terrainInventory.tinfo.files;
assertEqual('cross.e116.tinfo.count', e116TinfoFiles.length, 51);
const actualTinfoFileByZone = new Map(
  tinfoFiles.map((entry) => [entry.zoneId, entry]),
);
for (const prior of e116TinfoFiles) {
  const actual = actualTinfoFileByZone.get(Number(prior.zoneId));
  assertEqual(
    `cross.e116.tinfo.${prior.zoneId}.present`,
    Boolean(actual),
    true,
  );
  assertEqual(
    `cross.e116.tinfo.${prior.zoneId}.bytes`,
    actual.bytes,
    prior.bytes,
  );
  assertEqual(
    `cross.e116.tinfo.${prior.zoneId}.sha256`,
    actual.sha256,
    prior.sha256,
  );
}
assertEqual(
  'cross.e116.tinfo599.waterCells',
  e116TinfoFiles.find((entry) => Number(entry.zoneId) === 599).waterCells,
  tinfoStatsByZone['599'].waterCells,
);
assertEqual(
  'cross.e116.tinfo599.bit7Cells',
  e116TinfoFiles.find((entry) => Number(entry.zoneId) === 599).bit7Cells,
  tinfoStatsByZone['599'].bit7Cells,
);
const e116TinfoFilesMatch =
  e116TinfoFiles.length === tinfoFiles.length
  && e116TinfoFiles.every((prior) => {
    const actual = actualTinfoFileByZone.get(Number(prior.zoneId));
    return actual
      && actual.bytes === prior.bytes
      && actual.sha256 === prior.sha256;
  });
assertEqual('cross.e116.tinfo.allFilesMatch', e116TinfoFilesMatch, true);

// ---------------------------------------------------------------------------
// ELF32 zoned contract: sections, symbols, call sites, negative evidence
// ---------------------------------------------------------------------------

function parseElf32(buffer) {
  check(
    'zoned.elf.magic',
    buffer.length >= 52
      && buffer[0] === 0x7f
      && buffer[1] === 0x45
      && buffer[2] === 0x4c
      && buffer[3] === 0x46,
    'ELF magic',
  );
  assertEqual('zoned.elf.class', buffer[4], 1);
  assertEqual('zoned.elf.endianness', buffer[5], 1);
  assertEqual('zoned.elf.machine', buffer.readUInt16LE(18), 3);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const segments = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    segments.push({
      index,
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      physicalAddress: buffer.readUInt32LE(offset + 12),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
      alignment: buffer.readUInt32LE(offset + 28),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      index,
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      info: buffer.readUInt32LE(offset + 28),
      alignment: buffer.readUInt32LE(offset + 32),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNameTable.fileOffset + section.nameOffset;
    section.name = buffer
      .subarray(start, buffer.indexOf(0, start))
      .toString('latin1');
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  const symbolCount = Math.floor(symbolSection.size / symbolSection.entrySize);
  for (let index = 0; index < symbolCount; index += 1) {
    const offset = symbolSection.fileOffset + index * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    let name = '';
    if (nameOffset) {
      const nameStart = stringSection.fileOffset + nameOffset;
      name = buffer
        .subarray(nameStart, buffer.indexOf(0, nameStart))
        .toString('latin1');
    }
    const info = buffer.readUInt8(offset + 12);
    symbols.push({
      index,
      name,
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      info,
      type: info & 15,
      bind: info >> 4,
      sectionIndex: buffer.readUInt16LE(offset + 14),
    });
  }
  const loadSegments = segments.filter((segment) => segment.type === 1);
  function mapVirtual(address, length = 1) {
    const segment = loadSegments.find((candidate) => (
      address >= candidate.virtualAddress
      && address + length <= candidate.virtualAddress + candidate.fileSize
    ));
    if (!segment) throw new Error(`unmapped ELF VA ${hex(address)}`);
    return segment.fileOffset + address - segment.virtualAddress;
  }
  return {
    buffer,
    segments,
    loadSegments,
    sections,
    sectionByIndex: new Map(sections.map((section) => [section.index, section])),
    sectionByName: new Map(sections.map((section) => [section.name, section])),
    symbols,
    symbolCount,
    symbolByName: new Map(
      symbols.filter((symbol) => symbol.name).map((symbol) => [
        symbol.name,
        symbol,
      ]),
    ),
    mapVirtual,
  };
}

const zonedElf = parseElf32(zonedBuffer);
const sectionSummary = Object.fromEntries(
  ['.text', '.rodata', '.data', '.bss', '.symtab', '.strtab'].map((name) => {
    const section = zonedElf.sectionByName.get(name);
    return [
      name,
      {
        index: section.index,
        address: section.address,
        addressHex: hex(section.address),
        fileOffset: section.fileOffset,
        fileOffsetHex: hex(section.fileOffset),
        size: section.size,
        entrySize: section.entrySize,
        type: section.type,
      },
    ];
  }),
);
assertEqual('zoned.section.text.index', sectionSummary['.text'].index, 12);
assertEqual('zoned.section.text.address', sectionSummary['.text'].addressHex, '0x0804a250');
assertEqual('zoned.section.text.fileOffset', sectionSummary['.text'].fileOffsetHex, '0x00002250');
assertEqual('zoned.section.text.size', sectionSummary['.text'].size, 1_004_384);
assertEqual('zoned.section.rodata.index', sectionSummary['.rodata'].index, 14);
assertEqual('zoned.section.rodata.address', sectionSummary['.rodata'].addressHex, '0x0813f5e0');
assertEqual('zoned.section.rodata.fileOffset', sectionSummary['.rodata'].fileOffsetHex, '0x000f75e0');
assertEqual('zoned.section.rodata.size', sectionSummary['.rodata'].size, 159_490);
assertEqual('zoned.section.data.index', sectionSummary['.data'].index, 15);
assertEqual('zoned.section.data.address', sectionSummary['.data'].addressHex, '0x08167000');
assertEqual('zoned.section.data.fileOffset', sectionSummary['.data'].fileOffsetHex, '0x0011f000');
assertEqual('zoned.section.data.size', sectionSummary['.data'].size, 77_472);
assertEqual('zoned.section.bss.index', sectionSummary['.bss'].index, 21);
assertEqual('zoned.section.bss.address', sectionSummary['.bss'].addressHex, '0x0817a1c0');
assertEqual('zoned.section.bss.size', sectionSummary['.bss'].size, 398_805_760);
assertEqual('zoned.section.symtab.index', sectionSummary['.symtab'].index, 27);
assertEqual('zoned.section.symtab.fileOffset', sectionSummary['.symtab'].fileOffset, 0x318cd0);
assertEqual('zoned.section.symtab.size', sectionSummary['.symtab'].size, 61_792);
assertEqual('zoned.section.symtab.entrySize', sectionSummary['.symtab'].entrySize, 16);
assertEqual('zoned.section.strtab.index', sectionSummary['.strtab'].index, 28);
assertEqual('zoned.section.strtab.fileOffset', sectionSummary['.strtab'].fileOffset, 0x327e30);
assertEqual('zoned.section.strtab.size', sectionSummary['.strtab'].size, 71_719);
assertEqual('zoned.elf.symbolCount', zonedElf.symbolCount, 3_862);

const textSection = zonedElf.sectionByName.get('.text');
const functionSymbols = zonedElf.symbols
  .filter((symbol) => (
    symbol.size > 0
    && symbol.type === 2
    && symbol.value >= textSection.address
    && symbol.value < textSection.address + textSection.size
  ))
  .sort((left, right) => left.value - right.value);

function containingFunction(address) {
  let found = null;
  for (const symbol of functionSymbols) {
    if (symbol.value <= address && address < symbol.value + symbol.size) {
      found = symbol;
    }
    if (symbol.value > address) break;
  }
  return found;
}

function scanDirectCallers(targetSymbol) {
  const callers = [];
  for (let offset = 0; offset + 5 <= textSection.size; offset += 1) {
    if (zonedBuffer[textSection.fileOffset + offset] !== 0xe8) continue;
    const site = (textSection.address + offset) >>> 0;
    const relative = zonedBuffer.readInt32LE(textSection.fileOffset + offset + 1);
    const destination = (site + 5 + relative) >>> 0;
    if (destination !== targetSymbol.value) continue;
    const caller = containingFunction(site);
    callers.push({
      site,
      siteHex: hex(site),
      caller: caller?.name ?? null,
      callerAddressHex: caller ? hex(caller.value) : null,
    });
  }
  return callers;
}

const ELF_FUNCTIONS = Object.freeze([
  ['read_zone_tinfo', 0x080fa9f4, 1_048],
  ['free_tinfo', 0x080fae0c, 99],
  ['is_spawn_in_water', 0x080fb400, 254],
  ['is_point_in_water', 0x080fb500, 250],
  ['is_forbid', 0x080fb5fc, 154],
  ['is_forbid_position', 0x080fb698, 282],
  ['is_forbid_map_position', 0x080fb7b4, 51],
  ['get_tinfo', 0x080fb7e8, 85],
  ['get_tinfo_position', 0x080fb840, 174],
]);
const elfFunctions = [];
for (const [name, address, size] of ELF_FUNCTIONS) {
  const occurrences = zonedElf.symbols.filter((symbol) => symbol.name === name);
  assertEqual(`zoned.symbol.${name}.count`, occurrences.length, 1);
  const symbol = occurrences[0];
  assertEqual(`zoned.symbol.${name}.type`, symbol.type, 2);
  assertEqual(`zoned.symbol.${name}.address`, symbol.value, address);
  assertEqual(`zoned.symbol.${name}.size`, symbol.size, size);
  const fileOffset = zonedElf.mapVirtual(address, size);
  const body = zonedBuffer.subarray(fileOffset, fileOffset + size);
  const callers = scanDirectCallers(symbol);
  elfFunctions.push({
    name,
    address,
    addressHex: hex(address),
    size,
    sectionIndex: symbol.sectionIndex,
    bodySha256: sha256(body),
    directCallerCount: callers.length,
    directCallers: callers,
  });
}
const elfFunctionByName = new Map(
  elfFunctions.map((entry) => [entry.name, entry]),
);
assertEqual(
  'zoned.read_zone_tinfo.bodySha256',
  elfFunctionByName.get('read_zone_tinfo').bodySha256,
  'a6b8cf8a07783370970c3c981c22f539bbcf5a013238c1618c5a59edd316608a',
);
assertEqual(
  'zoned.free_tinfo.bodySha256',
  elfFunctionByName.get('free_tinfo').bodySha256,
  'c76c91dcb0cb967dca74f57bffaecb042f1c859d4e0941f8dced5a0d8be141be',
);

const expectedCallerNames = {
  read_zone_tinfo: ['read_zone_data'],
  free_tinfo: ['free_zone_data'],
  is_spawn_in_water: Array(7).fill('get_zPos_on_path'),
  is_point_in_water: [
    'make_npc',
    'spawn_generate_randomwalk_goal',
    'generate_flee_goal_old',
    'generate_flee_goal',
    'do_direct_effect_summon_npc',
    'relocate_linkmob_randomwalk_goal',
    'summon_pet',
  ],
  is_forbid: [
    'print_ti_path',
    'has_direct_path',
    'has_direct_path',
    'has_direct_path',
    'has_direct_path',
    'has_direct_path',
    ...Array(16).fill('ti_gen_successors'),
  ],
  is_forbid_position: [
    'update_remote_spawn_position',
    'spawn_generate_randomwalk_goal',
    'generate_flee_goal_old',
    'generate_flee_goal',
    'summon_pet',
  ],
  is_forbid_map_position: [
    'spawn_adjust_position',
    'update_local_spawn_position',
    'update_remote_spawn_position',
    'chase_enemy',
  ],
  get_tinfo: ['get_tinfo_position'],
  get_tinfo_position: ['is_forbid_map_position'],
};
for (const [name, expectedCallers] of Object.entries(expectedCallerNames)) {
  const entry = elfFunctionByName.get(name);
  assertJsonEqual(
    `zoned.callers.${name}.count`,
    entry.directCallerCount,
    expectedCallers.length,
  );
  assertJsonEqual(
    `zoned.callers.${name}.names`,
    entry.directCallers.map((caller) => caller.caller),
    expectedCallers,
  );
}
assertJsonEqual(
  'zoned.callers.read_zone_tinfo.sites',
  elfFunctionByName.get('read_zone_tinfo').directCallers.map((x) => x.siteHex),
  ['0x0804a7a3'],
);
assertJsonEqual(
  'zoned.callers.free_tinfo.sites',
  elfFunctionByName.get('free_tinfo').directCallers.map((x) => x.siteHex),
  ['0x0804cc8b'],
);
assertJsonEqual(
  'zoned.callers.is_spawn_in_water.sites',
  elfFunctionByName.get('is_spawn_in_water').directCallers.map((x) => x.siteHex),
  [
    '0x080a8268',
    '0x080a833f',
    '0x080a83aa',
    '0x080a847f',
    '0x080a84d8',
    '0x080a85d7',
    '0x080a8763',
  ],
);
assertJsonEqual(
  'zoned.callers.is_point_in_water.sites',
  elfFunctionByName.get('is_point_in_water').directCallers.map((x) => x.siteHex),
  [
    '0x0809b9ac',
    '0x080a8bd3',
    '0x080c0e6c',
    '0x080c1272',
    '0x080ee96c',
    '0x081172b8',
    '0x0812ce66',
  ],
);

const floatConstants = Object.fromEntries(
  [
    ['resolutionDivisor', 0x08159c8c],
    ['resolutionScale', 0x08159c90],
    ['halfCellForSample', 0x08159d14],
    ['centerOffsetForSample', 0x08159d10],
    ['halfCellForForbid', 0x08159d0c],
    ['centerOffsetForForbid', 0x08159d08],
  ].map(([key, address]) => {
    const value = zonedBuffer.readFloatLE(zonedElf.mapVirtual(address, 4));
    return [key, value];
  }),
);
assertEqual('zoned.constants.resolutionDivisor', floatConstants.resolutionDivisor, 1.5625);
assertEqual('zoned.constants.resolutionScale', floatConstants.resolutionScale, 5);
assertEqual('zoned.constants.halfCellForSample', floatConstants.halfCellForSample, 0.5);
assertEqual('zoned.constants.centerOffsetForSample', floatConstants.centerOffsetForSample, 3.90625);
assertEqual('zoned.constants.halfCellForForbid', floatConstants.halfCellForForbid, 0.5);
assertEqual('zoned.constants.centerOffsetForForbid', floatConstants.centerOffsetForForbid, 3.90625);

const hasTinfoAddress = 0x08168024;
const hasTinfoPattern = Buffer.from([0x24, 0x80, 0x16, 0x08]);
const hasTinfoImmediateSites = [];
for (
  let index = 0;
  index + hasTinfoPattern.length <= textSection.size;
  index += 1
) {
  if (
    !zonedBuffer
      .subarray(
        textSection.fileOffset + index,
        textSection.fileOffset + index + hasTinfoPattern.length,
      )
      .equals(hasTinfoPattern)
  ) {
    continue;
  }
  const address = textSection.address + index;
  const fn = containingFunction(address);
  hasTinfoImmediateSites.push({
    site: address,
    siteHex: hex(address),
    function: fn?.name ?? null,
  });
}
assertEqual('zoned.hasTinfo.immediateCount', hasTinfoImmediateSites.length, 12);
assertJsonEqual(
  'zoned.hasTinfo.readFunctions',
  hasTinfoImmediateSites
    .filter((entry) => entry.site !== 0x080fade3)
    .map((entry) => entry.function)
    .sort(),
  [
    'add_spawn_to_tinfo',
    'backup_tinfo_index',
    'delete_spawn_from_tinfo',
    'free_tinfo',
    'get_path_on_rail',
    'get_tinfo_position',
    'is_forbid',
    'is_forbid_position',
    'is_point_in_water',
    'is_spawn_in_water',
    'relocate_spawn_on_tinfo',
  ],
);
const hasTinfoWriteOffset = zonedElf.mapVirtual(0x080fade3, 1);
assertEqual(
  'zoned.hasTinfo.writeBytes',
  zonedBuffer
    .subarray(hasTinfoWriteOffset - 2, hasTinfoWriteOffset + 8)
    .toString('hex'),
  'c7052480160801000000',
);

const elfBody = (name) => {
  const entry = elfFunctionByName.get(name);
  const start = zonedElf.mapVirtual(entry.address, entry.size);
  return zonedBuffer.subarray(start, start + entry.size);
};
const e110Overlap = e110Contract.functions.filter(
  (entry) => elfFunctionByName.has(entry.name),
);
assertEqual('cross.e110.overlapFunctionCount', e110Overlap.length, 2);
for (const prior of e110Overlap) {
  const actual = elfFunctionByName.get(prior.name);
  assertEqual(`cross.e110.function.${prior.name}.address`, actual.addressHex, prior.address);
  assertEqual(`cross.e110.function.${prior.name}.size`, actual.size, prior.size);
  assertEqual(`cross.e110.function.${prior.name}.sha256`, actual.bodySha256, prior.sha256);
}
assertJsonEqual(
  'cross.e110.hasTinfo.immediateSites',
  hasTinfoImmediateSites.map((entry) => entry.siteHex),
  e110Contract.hasTinfoCensus.immediateSites,
);
assertJsonEqual(
  'cross.e110.hasTinfo.write',
  {
    immediateSite: '0x080fade3',
    instructionSite: '0x080fade1',
    bytesHex: 'c7052480160801000000',
  },
  {
    immediateSite: e110Contract.hasTinfoCensus.write.immediateSite,
    instructionSite: e110Contract.hasTinfoCensus.write.instructionSite,
    bytesHex: e110Contract.hasTinfoCensus.write.bytesHex,
  },
);
for (const functionName of ['read_zone_tinfo', 'free_tinfo']) {
  const prior = e110Contract.callerCensus.find(
    (entry) => entry.name === functionName,
  );
  assertJsonEqual(
    `cross.e110.callers.${functionName}`,
    elfFunctionByName.get(functionName).directCallers.map((entry) => entry.siteHex),
    prior.callers,
  );
}

const e103ServerProtocol = e103Contract.serverProtocol;
for (const prior of e103ServerProtocol.functions) {
  const actual = elfFunctionByName.get(prior.name);
  assertEqual(`cross.e103.function.${prior.name}.address`, actual.addressHex, prior.entry);
}
assertJsonEqual(
  'cross.e103.constants',
  floatConstants,
  e103ServerProtocol.constants,
);
assertJsonEqual(
  'cross.e103.readZoneTinfoCallSite',
  {
    site: elfFunctionByName.get('read_zone_tinfo').directCallers[0].siteHex,
    opcode: 'e8',
    target: elfFunctionByName.get('read_zone_tinfo').addressHex,
  },
  e103ServerProtocol.readZoneTinfoCallSite,
);
const e103ServerProtocolMatches =
  e103ServerProtocol.filePattern === './tinfo%03d.raw'
  && e103ServerProtocol.resolution
    === 'x=round((zone_width/1.5625)/5), y=round((zone_height/1.5625)/5)'
  && e103ServerProtocol.rowOrder
    === 'read loop starts at yres-1 and descends; file row 0 is stored in tm[ti_yres-1], while output row N is file row ti_yres-1-N'
  && e103ServerProtocol.hasTinfoRule
    === 'set to 1 only after all rows read successfully; missing/truncated file leaves 0'
  && e103ServerProtocol.getTinfo === 'out-of-bounds returns 0x80'
  && e103ServerProtocol.getTinfoPosition
    === 'has_tinfo==0 -> 0; else int(0.5 + ((coord - 3.90625 - zone_min)*ti_res)/zone_size), then get_tinfo'
  && e103ServerProtocol.isForbidMapPosition
    === '(get_tinfo_position & 0x80) != 0'
  && e103ServerProtocol.isForbidPosition
    === 'has_tinfo==0 -> 0; grid out-of-bounds -> 1; else byte3&0x80 or blockerCount>=2';
assertEqual('cross.e103.serverProtocol.matches', e103ServerProtocolMatches, true);

const waterMaskBodyPattern = Buffer.from('83e0073c05', 'hex');
const forbidMaskBodyPattern = Buffer.from('258000000084c0', 'hex');
const blockerCountBodyPattern = Buffer.from('807c10020177', 'hex');
const hasTinfoCheckPattern = Buffer.from('833d2480160800', 'hex');
for (const name of ['is_spawn_in_water', 'is_point_in_water']) {
  check(
    `zoned.opcode.${name}.waterLowThreeBitsEqualFive`,
    elfBody(name).includes(waterMaskBodyPattern),
    'and eax,7; cmp eax,5',
  );
  check(
    `zoned.opcode.${name}.hasTinfoGate`,
    elfBody(name).includes(hasTinfoCheckPattern),
    'cmp dword [has_tinfo], 0',
  );
}
for (const name of ['is_forbid', 'is_forbid_position']) {
  check(
    `zoned.opcode.${name}.bit7Forbid`,
    elfBody(name).includes(forbidMaskBodyPattern),
    'and eax,0x80; test al,al',
  );
  check(
    `zoned.opcode.${name}.dynamicBlockerAtLeastTwo`,
    elfBody(name).includes(blockerCountBodyPattern),
    'cmp byte [cell+2],1; ja',
  );
  check(
    `zoned.opcode.${name}.hasTinfoGate`,
    elfBody(name).includes(hasTinfoCheckPattern),
    'cmp dword [has_tinfo], 0',
  );
}
check(
  'zoned.opcode.get_tinfo.outOfBounds0x80',
  elfBody('get_tinfo').includes(Buffer.from('b880000000', 'hex')),
  'mov eax, 0x80',
);
check(
  'zoned.opcode.get_tinfo.rawByteCellOffset3',
  elfBody('get_tinfo').includes(Buffer.from('0fb6441003', 'hex')),
  'movzx eax, byte [eax+edx+3]',
);
check(
  'zoned.opcode.get_tinfo_position.hasTinfoGate',
  elfBody('get_tinfo_position').includes(hasTinfoCheckPattern),
  'cmp dword [has_tinfo], 0',
);
check(
  'zoned.opcode.is_forbid_map_position.bit7Test',
  elfBody('is_forbid_map_position').includes(Buffer.from('83e08084c0', 'hex')),
  'and eax,0x80; test al,al',
);

const e110ReadLifecycle = e110Contract.lifecycle.readZoneTinfo;
const e110FreeLifecycle = e110Contract.lifecycle.freeTinfo;
const e110FailureEffects = e110ReadLifecycle.failureEffects;
const nativeFailureHazards = {
  retainedDanglingTmOnOpenFailure:
    e110ReadLifecycle.failureClearsHasTinfo === false
    && e110ReadLifecycle.failureEffects.fopen.updatesDimensions === false
    && e110ReadLifecycle.failureEffects.fopen.tmEffect === 'unchanged'
    && e110FreeLifecycle.clearsHasTinfo === false
    && e110FreeLifecycle.clearsTm === false,
  nullTmWithHasTinfoOneOnOuterAllocFailure:
    e110ReadLifecycle.failureClearsHasTinfo === false
    && e110FailureEffects['outer-calloc'].tmEffect === 'assigned NULL',
  partialRowsAndOpenFileOnPostOpenFailure:
    e110ReadLifecycle.failureClearsHasTinfo === false
    && e110FreeLifecycle.earlyReturnWhenHasTinfoZero === true
    && e110FailureEffects['row-calloc'].fileLeftOpen === true
    && e110FailureEffects['fread-short'].fileLeftOpen === true,
  runtimeObserved: e110Contract.lifecycle.hazard.runtimeObserved,
};
const e110LifecycleMatches =
  e110ReadLifecycle.rowIteration === 'descending from ti_yres-1 to 0'
  && e110ReadLifecycle.fileRowToMemoryRow === 'memoryRow = ti_yres - 1 - fileRow'
  && e110ReadLifecycle.successWritesHasTinfoOneAt === '0x080fade3'
  && e110ReadLifecycle.failureClearsHasTinfo === false
  && e110ReadLifecycle.cellFileBytes === 1
  && e110ReadLifecycle.cellMemoryBytes === 4
  && e110FreeLifecycle.earlyReturnWhenHasTinfoZero === true
  && e110FreeLifecycle.freesRowsByTiYres === true
  && e110FreeLifecycle.freesTmPointer === true
  && e110FreeLifecycle.clearsHasTinfo === false
  && e110FreeLifecycle.clearsTm === false
  && nativeFailureHazards.retainedDanglingTmOnOpenFailure === true
  && nativeFailureHazards.nullTmWithHasTinfoOneOnOuterAllocFailure === true
  && nativeFailureHazards.partialRowsAndOpenFileOnPostOpenFailure === true
  && nativeFailureHazards.runtimeObserved === false;
assertEqual('cross.e110.lifecycle.matches', e110LifecycleMatches, true);

const zonedAscii = zonedBuffer.toString('latin1');
const semanticNegativePattern = /(?:^|[^A-Za-z])(swim|swimming|drown|drowning|oxygen|breath|breathing|submers|submersion|underwater|water[_-]?level|water[_-]?collision)(?:[^A-Za-z]|$)/i;
const semanticNegativeSymbols = zonedElf.symbols
  .map((symbol) => symbol.name)
  .filter((name) => name && semanticNegativePattern.test(name));
const semanticNegativeStrings = (zonedAscii.match(/[ -~]{4,}/g) ?? [])
  .filter((text) => semanticNegativePattern.test(text));
const waterSymbols = zonedElf.symbols
  .map((symbol) => symbol.name)
  .filter((name) => name && /water/i.test(name));
assertJsonEqual('zoned.negative.symbolMatches', semanticNegativeSymbols, []);
assertJsonEqual('zoned.negative.stringMatches', semanticNegativeStrings, []);
assertEqual('zoned.waterSymbols.count', waterSymbols.length, 13);
assertJsonEqual(
  'zoned.waterSymbols.spatialPredicates',
  waterSymbols.filter((name) => /^is_(spawn|point)_in_water$/.test(name)).sort(),
  ['is_point_in_water', 'is_spawn_in_water'],
);
assertEqual(
  'zoned.waterSymbols.effectOrClassCount',
  waterSymbols.length - 2,
  11,
);
check(
  'zoned.binary.strings.tinfoFilePattern',
  zonedBuffer.includes(Buffer.from('./tinfo%03d.raw'))
    || zonedBuffer.includes(Buffer.from('./tinfo')),
  './tinfo literal present',
);
check(
  'zoned.binary.strings.loadedLog',
  zonedBuffer.includes(Buffer.from('read_zone_tinfo(file=%s) TerrainInfo loaded')),
  'TerrainInfo loaded log',
);

const nativeLifecycle = {
  symbolAddress: hex(hasTinfoAddress),
  functionAddresses: Object.fromEntries(
    elfFunctions.map((entry) => [entry.name, entry.addressHex]),
  ),
  rowOrder: 'memoryRow = ti_yres - 1 - fileRow; file row 0 is stored at ti_yres-1',
  cellFileBytes: 1,
  cellMemoryBytes: 4,
  cellMemoryLayout: [
    { offset: 0, type: 'u16', value: 10_000 },
    { offset: 2, type: 'u8', value: 'dynamic blocker count' },
    { offset: 3, type: 'u8', value: 'raw tinfo byte' },
  ],
  hasTinfoWrite: {
    immediateSite: '0x080fade3',
    instructionSite: '0x080fade1',
    bytesHex: 'c7052480160801000000',
    semantics: 'has_tinfo = 1 after complete read',
  },
  priorContractCrossChecks: {
    e103ServerProtocolMatches,
    e110LifecycleMatches,
  },
  waterPredicate: '(raw tinfo byte & 7) === 5',
  forbidPredicate: 'out-of-grid -> 1; byte&0x80 or dynamic blockerCount>=2',
  noZRead: true,
  missingOrTruncatedFile: 'has_tinfo remains 0; downstream resolves to false for water and forbid',
  failureReloadHazards: nativeFailureHazards,
};

// ---------------------------------------------------------------------------
// Canonical GRS packages, 27 NIFs, 38 PNG/DDS pairs
// ---------------------------------------------------------------------------

function analyzePngChunks(buffer) {
  const chunks = [];
  let paletteEntries = null;
  let offset = 8;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    chunks.push(type);
    if (type === 'PLTE') paletteEntries = length / 3;
    offset += 12 + length;
    if (type === 'IEND') break;
  }
  return {
    chunks,
    hasTrnsChunk: chunks.includes('tRNS'),
    paletteEntries,
  };
}

const PACKAGE_SPECS = Object.freeze([
  {
    key: 'nif',
    inputKey: 'waterGrs',
    relativePath: 'Resource/Zone/water.grs',
    expectedRoot: '/zone/water',
    expectedEntries: 27,
    expectedDataLength: 7_198_188,
    expectedRootHash: '1c437b8556d1363c0b075447b7cd7d86',
  },
  {
    key: 'png',
    inputKey: 'waterPngGrs',
    relativePath: 'Resource/Zone/water_png.grs',
    expectedRoot: '/textures/zone/water',
    expectedEntries: 38,
    expectedDataLength: 265_284,
    expectedRootHash: 'd610199a11a7ec7b99d276f4ee54b5c3',
  },
  {
    key: 'dds',
    inputKey: 'waterDdsGrs',
    relativePath: 'Resource/Zone/water_dds.grs',
    expectedRoot: '/textures/zone/water',
    expectedEntries: 38,
    expectedDataLength: 819_536,
    expectedRootHash: '6e78ad9b4a9485ebfd33c99ca7c77797',
  },
]);

const packageAnalysis = {};
const keyStream = createKeyStream();
for (const spec of PACKAGE_SPECS) {
  const filePath = path.join(clientRoot, spec.relativePath);
  const { buffer, index } = readGrsFile(filePath);
  assertEqual(`grs.${spec.key}.bytes`, buffer.length, INPUT_SPECS[spec.inputKey].bytes);
  assertEqual(`grs.${spec.key}.sha256`, sha256(buffer), INPUT_SPECS[spec.inputKey].sha256);
  assertEqual(`grs.${spec.key}.magic`, index.magic, 'GAYAX GAME RESOURCE STORAGE v0.1');
  assertEqual(`grs.${spec.key}.version`, index.version, 0);
  assertEqual(`grs.${spec.key}.root`, index.root, spec.expectedRoot);
  assertEqual(`grs.${spec.key}.rootHash`, index.rootHash.toString('hex'), spec.expectedRootHash);
  assertEqual(`grs.${spec.key}.entryCount`, index.entries.length, spec.expectedEntries);
  assertEqual(`grs.${spec.key}.dataLength`, index.dataLength, spec.expectedDataLength);
  const entries = [];
  const decodedByName = new Map();
  for (const entry of index.entries) {
    const decoded = decodeGrsResource(buffer, index, entry, keyStream);
    assertEqual(
      `grs.${spec.key}.${entry.name}.size`,
      decoded.length,
      entry.size,
    );
    assertEqual(
      `grs.${spec.key}.${entry.name}.hash`,
      md5(decoded),
      entry.hash.toString('hex'),
    );
    entries.push({
      name: entry.name,
      timestamp: entry.timestamp,
      storedSize: entry.storedSize,
      size: entry.size,
      offset: entry.offset,
      hashHex: entry.hash.toString('hex'),
      sha256: sha256(decoded),
    });
    decodedByName.set(entry.name.toLowerCase(), decoded);
  }
  packageAnalysis[spec.key] = {
    key: spec.key,
    path: spec.relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    version: index.version,
    dataLength: index.dataLength,
    directoryOffset: index.directoryOffset,
    dataOffset: index.dataOffset,
    root: index.root,
    rootHashHex: index.rootHash.toString('hex'),
    entryCount: index.entries.length,
    entries: entries.sort((left, right) => (
      left.name.toLowerCase().localeCompare(right.name.toLowerCase())
    )),
    decodedByName,
  };
}

const expectedNifIds = Object.values(WATER_LOADER_FAMILIES).flat().sort();
const expectedPngNames = [...WATER_TEXTURE_NAMES].sort();
const expectedDdsNames = expectedPngNames
  .map((fileName) => fileName.replace(/\.png$/, '.dds'))
  .sort();
const actualNifStems = [...packageAnalysis.nif.decodedByName.keys()]
  .map((name) => path.basename(name, '.nif'))
  .sort();
const actualPngNames = [...packageAnalysis.png.decodedByName.keys()]
  .map((name) => path.basename(name))
  .sort();
const actualDdsNames = [...packageAnalysis.dds.decodedByName.keys()]
  .map((name) => path.basename(name))
  .sort();
assertJsonEqual('grs.nif.idSet', actualNifStems, expectedNifIds);
assertJsonEqual('grs.png.nameSet', actualPngNames, expectedPngNames);
assertJsonEqual('grs.dds.nameSet', actualDdsNames, expectedDdsNames);

const pngAnalysis = new Map();
for (const fileName of expectedPngNames) {
  const buffer = packageAnalysis.png.decodedByName.get(`/${fileName}`);
  assertEqual(`png.${fileName}.present`, Boolean(buffer), true);
  const header = parsePngHeader(buffer, fileName);
  const chunks = analyzePngChunks(buffer);
  assertEqual(`png.${fileName}.width`, header.width, 64);
  assertEqual(`png.${fileName}.height`, header.height, 64);
  assertEqual(`png.${fileName}.bitDepth`, header.bitDepth, 8);
  pngAnalysis.set(fileName, {
    fileName,
    bytes: buffer.length,
    sha256: sha256(buffer),
    header,
    ...chunks,
  });
}
const ddsAnalysis = new Map();
for (const fileName of expectedDdsNames) {
  const buffer = packageAnalysis.dds.decodedByName.get(`/${fileName}`);
  assertEqual(`dds.${fileName}.present`, Boolean(buffer), true);
  const header = parseDdsHeader(buffer, fileName);
  assertEqual(`dds.${fileName}.width`, header.width, 128);
  assertEqual(`dds.${fileName}.height`, header.height, 128);
  ddsAnalysis.set(fileName, {
    fileName,
    bytes: buffer.length,
    sha256: sha256(buffer),
    header,
  });
}
const pngColorTypes = {};
const ddsFourCCs = {};
const ddsMipCounts = {};
const pngTrnsNames = [];
const ddsZeroMipNames = [];
for (const entry of pngAnalysis.values()) {
  const key = String(entry.header.colorType);
  pngColorTypes[key] = (pngColorTypes[key] ?? 0) + 1;
  if (entry.hasTrnsChunk) pngTrnsNames.push(entry.fileName);
}
for (const entry of ddsAnalysis.values()) {
  ddsFourCCs[entry.header.fourCC] = (ddsFourCCs[entry.header.fourCC] ?? 0) + 1;
  ddsMipCounts[String(entry.header.mipMapCount)] = (
    (ddsMipCounts[String(entry.header.mipMapCount)] ?? 0) + 1
  );
  if (entry.header.mipMapCount === 0) ddsZeroMipNames.push(entry.fileName);
}
assertJsonEqual('png.colorTypes', pngColorTypes, { 2: 10, 3: 23, 6: 5 });
assertJsonEqual('png.trnsNames', pngTrnsNames, [
  'w100_00.png',
  'w101_00.png',
  'w102_00.png',
  'w103_00.png',
  'w104_00.png',
]);
assertJsonEqual('dds.fourCCs', ddsFourCCs, { DXT3: 24, DXT5: 14 });
assertJsonEqual('dds.mipCounts', ddsMipCounts, { 0: 3, 8: 35 });
assertJsonEqual('dds.zeroMipNames', ddsZeroMipNames, [
  'w302_00.dds',
  'w302_01.dds',
  'w302_02.dds',
]);

class KeyframeBlockReader {
  constructor(buffer, start, end, blockIndex) {
    this.buffer = buffer;
    this.offset = start;
    this.end = end;
    this.blockIndex = blockIndex;
  }

  need(length, label) {
    if (
      !Number.isInteger(length)
      || length < 0
      || this.offset + length > this.end
    ) {
      throw new Error(
        `NiKeyframeData #${this.blockIndex} out of range at ${label}`,
      );
    }
  }

  u32(label) {
    this.need(4, label);
    const value = this.buffer.readUInt32LE(this.offset);
    this.offset += 4;
    return value;
  }

  f32(label) {
    this.need(4, label);
    const value = this.buffer.readFloatLE(this.offset);
    this.offset += 4;
    return value;
  }

  string(label) {
    const length = this.u32(`${label}.length`);
    this.need(length, label);
    const value = this.buffer.toString(
      'latin1',
      this.offset,
      this.offset + length,
    );
    this.offset += length;
    return value;
  }

  vec3(label) {
    return [
      this.f32(`${label}[0]`),
      this.f32(`${label}[1]`),
      this.f32(`${label}[2]`),
    ];
  }

  quat(label) {
    return [
      this.f32(`${label}[0]`),
      this.f32(`${label}[1]`),
      this.f32(`${label}[2]`),
      this.f32(`${label}[3]`),
    ];
  }
}

function readScalarKeyGroup(reader, label) {
  const keyCount = reader.u32(`${label}.keyCount`);
  const interpolation = keyCount > 0 ? reader.u32(`${label}.interpolation`) : null;
  const keys = [];
  for (let index = 0; index < keyCount; index += 1) {
    const key = {
      time: reader.f32(`${label}[${index}].time`),
      value: reader.f32(`${label}[${index}].value`),
    };
    if (interpolation === 2) {
      key.forward = reader.f32(`${label}[${index}].forward`);
      key.backward = reader.f32(`${label}[${index}].backward`);
    } else if (interpolation === 3) {
      key.tbc = [
        reader.f32(`${label}[${index}].tension`),
        reader.f32(`${label}[${index}].bias`),
        reader.f32(`${label}[${index}].continuity`),
      ];
    }
    keys.push(key);
  }
  return { keyCount, interpolation, keys };
}

function readVectorKeyGroup(reader, label) {
  const keyCount = reader.u32(`${label}.keyCount`);
  const interpolation = keyCount > 0 ? reader.u32(`${label}.interpolation`) : null;
  const keys = [];
  for (let index = 0; index < keyCount; index += 1) {
    const key = {
      time: reader.f32(`${label}[${index}].time`),
      value: reader.vec3(`${label}[${index}].value`),
    };
    if (interpolation === 2) {
      key.forward = reader.vec3(`${label}[${index}].forward`);
      key.backward = reader.vec3(`${label}[${index}].backward`);
    } else if (interpolation === 3) {
      key.tbc = [
        reader.f32(`${label}[${index}].tension`),
        reader.f32(`${label}[${index}].bias`),
        reader.f32(`${label}[${index}].continuity`),
      ];
    }
    keys.push(key);
  }
  return { keyCount, interpolation, keys };
}

function analyzeKeyframeDataBlock(buffer, block, nifId) {
  const reader = new KeyframeBlockReader(
    buffer,
    block.offset,
    block.endOffset,
    block.index,
  );
  assertEqual(
    `nif.${nifId}.keyframeData.${block.index}.typeString`,
    reader.string('type'),
    'NiKeyframeData',
  );
  const numRotationKeys = reader.u32('numRotationKeys');
  const rotationKeys = [];
  let rotationType = null;
  if (numRotationKeys > 0) {
    rotationType = reader.u32('rotationType');
    if (rotationType === 4) {
      reader.f32('rotation.order');
      readScalarKeyGroup(reader, 'rotations.x');
      readScalarKeyGroup(reader, 'rotations.y');
      readScalarKeyGroup(reader, 'rotations.z');
    } else {
      for (let index = 0; index < numRotationKeys; index += 1) {
        const key = {
          time: reader.f32(`rotation[${index}].time`),
          value: reader.quat(`rotation[${index}].value`),
        };
        if (rotationType === 2) {
          key.forward = reader.quat(`rotation[${index}].forward`);
          key.backward = reader.quat(`rotation[${index}].backward`);
        } else if (rotationType === 3) {
          key.tbc = [
            reader.f32(`rotation[${index}].tension`),
            reader.f32(`rotation[${index}].bias`),
            reader.f32(`rotation[${index}].continuity`),
          ];
        }
        rotationKeys.push(key);
      }
    }
  }
  const translations = readVectorKeyGroup(reader, 'translations');
  const scales = readScalarKeyGroup(reader, 'scales');
  const remainingBytes = block.endOffset - reader.offset;
  assertEqual(
    `nif.${nifId}.keyframeData.${block.index}.remainingBytes`,
    remainingBytes,
    0,
  );
  const unique = (values) => new Set(values.map((value) => JSON.stringify(value))).size;
  const rotationAnimated = unique(rotationKeys.map((key) => key.value)) > 1;
  const translationAnimated = unique(translations.keys.map((key) => key.value)) > 1;
  const scaleAnimated = unique(scales.keys.map((key) => key.value)) > 1;
  return {
    blockIndex: block.index,
    byteLength: block.byteLength,
    rotationKeyCount: rotationKeys.length,
    rotationType,
    translationKeyCount: translations.keyCount,
    translationInterpolation: translations.interpolation,
    scaleKeyCount: scales.keyCount,
    scaleInterpolation: scales.interpolation,
    animated: rotationAnimated || translationAnimated || scaleAnimated,
  };
}

const roundHalfEven = (value) => {
  const lower = Math.floor(value);
  const fraction = value - lower;
  if (fraction < 0.5) return lower;
  if (fraction > 0.5) return lower + 1;
  return lower % 2 === 0 ? lower : lower + 1;
};

function computeGeometryBounds(parsed) {
  const lods = collectSceneLods(parsed);
  const sourceMin = [Infinity, Infinity, Infinity];
  const sourceMax = [-Infinity, -Infinity, -Infinity];
  const serverWorldMin = [Infinity, Infinity, Infinity];
  const serverWorldMax = [-Infinity, -Infinity, -Infinity];
  const webglMin = [Infinity, Infinity, Infinity];
  const webglMax = [-Infinity, -Infinity, -Infinity];
  let finitePoints = 0;
  for (const lod of lods) {
    for (const shape of lod.shapes) {
      const positions = shape.geometry?.positions ?? [];
      for (let index = 0; index + 2 < positions.length; index += 3) {
        const point = transformPoint(shape.worldMatrix, [
          positions[index],
          positions[index + 1],
          positions[index + 2],
        ]);
        if (!point.every(Number.isFinite)) continue;
        const serverWorld = point.map((value) => value * 0.05);
        const webgl = [serverWorld[0], serverWorld[2], serverWorld[1]];
        for (const [mins, maxes, values] of [
          [sourceMin, sourceMax, point],
          [serverWorldMin, serverWorldMax, serverWorld],
          [webglMin, webglMax, webgl],
        ]) {
          for (let axis = 0; axis < 3; axis += 1) {
            mins[axis] = Math.min(mins[axis], values[axis]);
            maxes[axis] = Math.max(maxes[axis], values[axis]);
          }
        }
        finitePoints += 1;
      }
    }
  }
  return {
    finitePoints,
    bounds: {
      source: { min: sourceMin, max: sourceMax },
      serverWorld: { min: serverWorldMin, max: serverWorldMax },
      webgl: { min: webglMin, max: webglMax },
    },
  };
}

const totals = {
  blocks: 0,
  parsedBlocks: 0,
  unresolved: 0,
  nodes: 0,
  nonzeroTranslations: 0,
  nonIdentityRotations: 0,
  nonUnitScales: 0,
  maxShapeNodeDepth: 0,
  shapes: 0,
  meshShapes: 0,
  particleShapes: 0,
  vertices: 0,
  meshVertices: 0,
  particleVertices: 0,
  triangles: 0,
  materials: 0,
  materialsUsedByShapes: 0,
  alphaBlocks: 0,
  alphaThreshold0: 0,
  alphaThreshold2: 0,
  alphaShapes: 0,
  noAlphaShapes: 0,
  textureSourceBlocks: 0,
  baseSlots: 0,
  detailSlots: 0,
  baseUv0: 0,
  baseUv1: 0,
  detailUv1: 0,
  uvControllers: 0,
  uvBindingsMatched: 0,
  keyframeControllers: 0,
  keyframeDataStatic: 0,
  keyframeDataAnimated: 0,
  morphControllers: 0,
  particleSystems: 0,
};
const nifAnalyses = [];
const unresolvedTypeCounts = {};
const materialBlockNameCounts = {};
const shapeMaterialNameCounts = {};
const alphaValueCounts = {};
const noAlphaShapeList = [];
const uvProfileMap = new Map();
const uvControllersDetailed = [];
const keyframeControllersDetailed = [];
const morphControllersDetailed = [];
const particleSystemsDetailed = [];
const referencedTextures = new Map();
const shapeRecords = [];

for (const nifId of expectedNifIds) {
  const entryName = `/${nifId}.nif`;
  const buffer = packageAnalysis.nif.decodedByName.get(entryName);
  assertEqual(`nif.${nifId}.entryPresent`, Boolean(buffer), true);
  const parsed = parseNif(buffer, {
    extraBlockTypes: WATER_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: WATER_PARSED_EXTRA_BLOCK_TYPES,
  });
  const lods = collectSceneLods(parsed);
  const shapes = lods.flatMap((lod) => lod.shapes);
  const root = parsed.blocks[parsed.rootIndex];
  assertEqual(`nif.${nifId}.rootType`, root.type, 'NiNode');
  assertEqual(`nif.${nifId}.rootName`, root.name, 'Scene Root');
  assertJsonEqual(`nif.${nifId}.rootTranslation`, root.translation, [0, 0, 0]);
  assertJsonEqual(
    `nif.${nifId}.rootRotationIdentity`,
    root.rotation,
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
  );
  assertEqual(`nif.${nifId}.rootScale`, root.scale, 1);

  let parsedBlocks = 0;
  for (const block of parsed.blocks) {
    if (block.parsed) parsedBlocks += 1;
    else {
      unresolvedTypeCounts[block.type] = (
        unresolvedTypeCounts[block.type] ?? 0
      ) + 1;
    }
  }
  let nonzeroTranslations = 0;
  let nonIdentityRotations = 0;
  let nonUnitScales = 0;
  for (const node of parsed.nodes) {
    if (node.translation.some((value) => value !== 0)) nonzeroTranslations += 1;
    const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    if (node.rotation.some((value, index) => Math.abs(value - identity[index]) > 1e-9)) {
      nonIdentityRotations += 1;
    }
    if (Math.abs(node.scale - 1) > 1e-9) nonUnitScales += 1;
  }
  const maxDepth = Math.max(...shapes.map((shape) => shape.nodePath.length));
  const meshShapes = shapes.filter((shape) => (
    parsed.blocks[shape.blockIndex].type !== 'NiRotatingParticles'
  ));
  const particleShapes = shapes.filter((shape) => (
    parsed.blocks[shape.blockIndex].type === 'NiRotatingParticles'
  ));
  let meshVertices = 0;
  let particleVertices = 0;
  let triangles = 0;
  for (const shape of shapes) {
    const vertexCount = shape.geometry.vertexCount;
    const isParticle = parsed.blocks[shape.blockIndex].type === 'NiRotatingParticles';
    if (isParticle) particleVertices += vertexCount;
    else {
      meshVertices += vertexCount;
      triangles += shape.geometry.triangleCount ?? 0;
    }
  }
  let alphaShapeCount = 0;
  const shapeSlots = { base: 0, detail: 0, baseUv0: 0, baseUv1: 0, detailUv1: 0 };
  for (const shape of shapes) {
    const shapeBlock = parsed.blocks[shape.blockIndex];
    const materialName = shape.material?.name ?? null;
    if (shape.material) totals.materialsUsedByShapes += 1;
    if (materialName) {
      shapeMaterialNameCounts[materialName] = (
        shapeMaterialNameCounts[materialName] ?? 0
      ) + 1;
    }
    if (shape.alpha) {
      alphaShapeCount += 1;
      const key = JSON.stringify({
        flags: shape.alpha.flags,
        sourceBlend: shape.alpha.decoded.sourceBlend,
        destinationBlend: shape.alpha.decoded.destinationBlend,
        blend: shape.alpha.decoded.blend,
        test: shape.alpha.decoded.test,
        testFunction: shape.alpha.decoded.testFunction,
        noSorter: shape.alpha.decoded.noSorter,
      });
      alphaValueCounts[key] = (alphaValueCounts[key] ?? 0) + 1;
    } else {
      noAlphaShapeList.push({
        nifId,
        shapeBlockIndex: shape.blockIndex,
        name: shape.name,
        materialName,
      });
    }
    for (const slot of shape.textureInfo?.slots ?? []) {
      if (slot.slot === 'base') {
        shapeSlots.base += 1;
        if (slot.uvSet === 0) shapeSlots.baseUv0 += 1;
        if (slot.uvSet === 1) shapeSlots.baseUv1 += 1;
      } else if (slot.slot === 'detail') {
        shapeSlots.detail += 1;
        if (slot.uvSet === 1) shapeSlots.detailUv1 += 1;
      }
      const textureId = slot.file?.textureId;
      if (textureId) {
        const list = referencedTextures.get(textureId) ?? [];
        list.push({
          nifId,
          shapeBlockIndex: shape.blockIndex,
          materialName,
          slot: slot.slot,
          uvSet: slot.uvSet,
        });
        referencedTextures.set(textureId, list);
      }
    }
    shapeRecords.push({
      nifId,
      blockIndex: shape.blockIndex,
      primitiveKind: shapeBlock.type === 'NiRotatingParticles' ? 'particle' : 'mesh',
      materialName,
      alpha: Boolean(shape.alpha),
      vertexCount: shape.geometry.vertexCount,
      triangleCount: shape.geometry.triangleCount ?? 0,
    });
  }

  const alphaBlocks = parsed.blocks.filter(
    (block) => block.type === 'NiAlphaProperty',
  );
  for (const block of alphaBlocks) {
    assertEqual(`nif.${nifId}.alpha.${block.index}.flags`, block.flags, 4333);
    assertEqual(`nif.${nifId}.alpha.${block.index}.blend`, block.decoded.blend, true);
    assertEqual(`nif.${nifId}.alpha.${block.index}.source`, block.decoded.sourceBlend, 6);
    assertEqual(`nif.${nifId}.alpha.${block.index}.destination`, block.decoded.destinationBlend, 7);
    assertEqual(`nif.${nifId}.alpha.${block.index}.test`, block.decoded.test, false);
    assertEqual(`nif.${nifId}.alpha.${block.index}.testFunction`, block.decoded.testFunction, 4);
    assertEqual(`nif.${nifId}.alpha.${block.index}.noSorter`, block.decoded.noSorter, false);
  }

  for (const texture of parsed.sourceTextures) {
    assertJsonEqual(
      `nif.${nifId}.sourceTexture.${texture.index}.formatPrefs`,
      texture.formatPrefs,
      { pixelLayout: 5, useMipmaps: 2, alphaFormat: 3 },
    );
    assertEqual(`nif.${nifId}.sourceTexture.${texture.index}.isStatic`, texture.isStatic, true);
  }

  const shapeByBlock = new Map(shapes.map((shape) => [shape.blockIndex, shape]));
  const uvControllers = parsed.blocks.filter(
    (block) => block.type === 'NiUVController',
  );
  let uvMatched = 0;
  for (const controller of uvControllers) {
    assertEqual(`nif.${nifId}.uv.${controller.index}.frequency`, controller.frequency, 1);
    assertEqual(`nif.${nifId}.uv.${controller.index}.phase`, controller.phase, 0);
    assertEqual(`nif.${nifId}.uv.${controller.index}.startTime`, controller.startTime, 0);
    const targetShape = shapeByBlock.get(controller.targetRef);
    const matchingSlots = (targetShape?.textureInfo?.slots ?? []).filter(
      (slot) => slot.uvSet === controller.uvFlags,
    );
    const matched = Boolean(targetShape)
      && matchingSlots.length > 0
      && controller.uvFlags < targetShape.geometry.uvSetCount;
    if (matched) uvMatched += 1;
    assertEqual(`nif.${nifId}.uv.${controller.index}.bindingMatched`, matched, true);
    const data = parsed.blocks[controller.dataRef];
    assertEqual(`nif.${nifId}.uv.${controller.index}.dataType`, data?.type, 'NiUVData');
    const profileCore = {
      uvFlags: controller.uvFlags,
      flags: controller.flags,
      endTime: round(controller.endTime, 9),
      keyGroups: data.keyGroups.map((group) => ({
        index: group.index,
        numKeys: group.numKeys,
        interpolation: group.interpolation,
        values: roundDeep(group.values, 9),
      })),
    };
    const profileKey = JSON.stringify(profileCore);
    if (!uvProfileMap.has(profileKey)) {
      uvProfileMap.set(profileKey, {
        profileIndex: uvProfileMap.size + 1,
        count: 0,
        ...profileCore,
        sampleNifs: [],
      });
    }
    const profile = uvProfileMap.get(profileKey);
    profile.count += 1;
    if (profile.sampleNifs.length < 5) profile.sampleNifs.push(nifId);
    uvControllersDetailed.push({
      nifId,
      blockIndex: controller.index,
      targetBlockIndex: controller.targetRef,
      targetTextureSlots: matchingSlots.map((slot) => slot.slot),
      uvFlags: controller.uvFlags,
      profileIndex: profile.profileIndex,
    });
  }

  const keyframeDataBlocks = parsed.blocks.filter(
    (block) => block.type === 'NiKeyframeData',
  );
  const keyframeBlocksByIndex = new Map(
    keyframeDataBlocks.map((block) => [
      block.index,
      analyzeKeyframeDataBlock(buffer, block, nifId),
    ]),
  );
  const keyframeDataStaticCount = [...keyframeBlocksByIndex.values()]
    .filter((data) => !data.animated).length;
  const keyframeDataAnimatedCount =
    keyframeBlocksByIndex.size - keyframeDataStaticCount;
  totals.keyframeDataStatic += keyframeDataStaticCount;
  totals.keyframeDataAnimated += keyframeDataAnimatedCount;
  const keyframeControllers = parsed.blocks.filter(
    (block) => block.type === 'NiKeyframeController',
  );
  for (const controller of keyframeControllers) {
    assertEqual(`nif.${nifId}.keyframe.${controller.index}.frequency`, controller.frequency, 1);
    assertEqual(`nif.${nifId}.keyframe.${controller.index}.phase`, controller.phase, 0);
    assertEqual(`nif.${nifId}.keyframe.${controller.index}.startTime`, controller.startTime, 0);
    const target = parsed.blocks[controller.targetRef];
    assertEqual(`nif.${nifId}.keyframe.${controller.index}.targetType`, target?.type, 'NiNode');
    const data = keyframeBlocksByIndex.get(controller.dataRef);
    assertEqual(`nif.${nifId}.keyframe.${controller.index}.dataPresent`, Boolean(data), true);
    assertEqual(`nif.${nifId}.keyframe.${controller.index}.animated`, data.animated, false);
    keyframeControllersDetailed.push({
      nifId,
      controllerBlockIndex: controller.index,
      targetBlockIndex: controller.targetRef,
      dataBlockIndex: controller.dataRef,
      flags: controller.flags,
      endTime: controller.endTime,
      animated: data.animated,
    });
  }

  const morphControllers = parsed.blocks.filter(
    (block) => block.type === 'NiGeomMorpherController',
  );
  for (const controller of morphControllers) {
    const data = parsed.blocks[controller.dataRef];
    assertEqual(`nif.${nifId}.morph.${controller.index}.dataType`, data?.type, 'NiMorphData');
    assertEqual(`nif.${nifId}.morph.${controller.index}.morphCount`, data.morphCount, 6);
    assertEqual(`nif.${nifId}.morph.${controller.index}.vertexCount`, data.vertexCount, 30);
    assertEqual(`nif.${nifId}.morph.${controller.index}.keyCount`, data.totalKeyCount, 36);
    for (const [morphIndex, morph] of data.morphs.entries()) {
      assertEqual(`nif.${nifId}.morph.${controller.index}.morph${morphIndex}.vertices`, morph.vertexCount, 30);
      assertEqual(`nif.${nifId}.morph.${controller.index}.morph${morphIndex}.keys`, morph.keyCount, 6);
      assertJsonEqual(
        `nif.${nifId}.morph.${controller.index}.morph${morphIndex}.times`,
        morph.keys.map((key) => round(key.time, 9)),
        [0, 0.333333343, 0.666666687, 1, 1.333333373, 1.666666746],
      );
      for (const [keyIndex, key] of morph.keys.entries()) {
        assertJsonEqual(
          `nif.${nifId}.morph.${controller.index}.morph${morphIndex}.key${keyIndex}.weight`,
          key.value,
          keyIndex === morphIndex ? 1 : 0,
        );
        assertJsonEqual(
          `nif.${nifId}.morph.${controller.index}.morph${morphIndex}.key${keyIndex}.tbc`,
          key.tensionBiasContinuity,
          [0, 0, 0],
        );
      }
    }
    morphControllersDetailed.push({
      nifId,
      controllerBlockIndex: controller.index,
      targetBlockIndex: controller.targetRef,
      dataBlockIndex: controller.dataRef,
      nextControllerRef: controller.nextControllerRef,
      flags: controller.flags,
      frequency: controller.frequency,
      phase: controller.phase,
      startTime: controller.startTime,
      endTime: controller.endTime,
      alwaysUpdate: controller.alwaysUpdate,
      morphCount: data.morphCount,
      vertexCount: data.vertexCount,
      keyCountPerMorph: 6,
      keyTimes: data.morphs[0].keys.map((key) => key.time),
      oneHotWeights: true,
      tbcAllZero: true,
    });
  }

  for (const shape of particleShapes) {
    const controller = parsed.blocks[shape.controllerRef];
    const growFade = parsed.blocks[shape.controllerRef + 1];
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.controllerType`, controller?.type, 'NiParticleSystemController');
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.growFadeType`, growFade?.type, 'NiParticleGrowFade');
    const controllerTypeLen = buffer.readUInt32LE(controller.offset);
    const controllerPayloadOffset = controller.offset + 4 + controllerTypeLen;
    const controllerPayload = buffer.subarray(
      controllerPayloadOffset,
      controller.endOffset,
    );
    const growFadeTypeLen = buffer.readUInt32LE(growFade.offset);
    const growFadePayloadOffset = growFade.offset + 4 + growFadeTypeLen;
    const growFadePayload = buffer.subarray(
      growFadePayloadOffset,
      growFade.endOffset,
    );
    const nextController = controllerPayload.readInt32LE(0);
    const flags = controllerPayload.readUInt16LE(4);
    const frequency = controllerPayload.readFloatLE(6);
    const phase = controllerPayload.readFloatLE(10);
    const startTime = controllerPayload.readFloatLE(14);
    const endTime = controllerPayload.readFloatLE(18);
    const targetRef = controllerPayload.readInt32LE(22);
    const growFadeRef = growFadePayload.readInt32LE(4);
    const growFadeFadeIn = growFadePayload.readFloatLE(8);
    const growFadeFadeOut = growFadePayload.readFloatLE(12);
    const controllerTailRef = controllerPayload.readInt32LE(
      controllerPayload.length - 9,
    );
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.nextController`, nextController, -1);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.flags`, flags, 8);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.frequency`, frequency, 1);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.phase`, phase, 0);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.startTime`, startTime, 0);
    assertApprox(`nif.${nifId}.particle.${shape.blockIndex}.endTime`, endTime, 16.666667938, 1e-6);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.targetRef`, targetRef, shape.blockIndex);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.growFadeNext`, growFadePayload.readInt32LE(0), -1);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.growFadeBiRef`, growFadeRef, controller.index);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.growFadeFadeIn`, growFadeFadeIn, 1);
    assertApprox(`nif.${nifId}.particle.${shape.blockIndex}.growFadeFadeOut`, growFadeFadeOut, 0.3333333432674408, 1e-7);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.controllerTailBiRef`, controllerTailRef, growFade.index);
    assertEqual(`nif.${nifId}.particle.${shape.blockIndex}.growFadePayloadBytes`, growFadePayload.length, 16);
    assertEqual(
      `nif.${nifId}.particle.${shape.blockIndex}.controllerTailHex`,
      controllerPayload.subarray(-20).toString('hex'),
      `00000000000000ffffffff${Buffer.from(
        Int32Array.of(growFade.index).buffer,
      ).toString('hex')}ffffffff01`,
    );
    const shapeBlock = parsed.blocks[shape.blockIndex];
    const dataBlockIndex = shapeBlock.dataRef;
    particleSystemsDetailed.push({
      nifId,
      shapeBlockIndex: shape.blockIndex,
      shapeName: shape.name,
      dataBlockIndex,
      dataBlockType: parsed.blocks[dataBlockIndex].type,
      dataVertexCount: shape.geometry.vertexCount,
      controllerBlockIndex: controller.index,
      controllerPayloadBytes: controllerPayload.length,
      controllerNext: nextController,
      controllerFlags: flags,
      controllerFrequency: frequency,
      controllerPhase: phase,
      controllerStartTime: startTime,
      controllerEndTime: endTime,
      controllerTargetRef: targetRef,
      growFadeBlockIndex: growFade.index,
      growFadePayloadBytes: growFadePayload.length,
      growFadeNext: growFadePayload.readInt32LE(0),
      growFadeControllerRef: growFadeRef,
      growFadeRate: growFadeFadeIn,
      growFadeEaseIn: growFadeFadeOut,
      controllerTailGrowFadeRef: controllerTailRef,
      bidirectionalReferenceConfirmed: true,
      runtimeEvaluationClaimed: false,
    });
  }

  const geometry = computeGeometryBounds(parsed);
  const archivedNif = archivedWaterAssets.nifs.find((entry) => entry.id === nifId);
  const archivedScene = JSON.parse(
    fs.readFileSync(
      path.join(projectRoot, archivedNif.scenePath),
      'utf8',
    ),
  );
  for (const [label, actualBounds, archivedBounds] of [
    ['source', geometry.bounds.source, archivedScene.bounds.source],
    ['serverWorld', geometry.bounds.serverWorld, archivedScene.bounds.serverWorld],
    ['webgl', geometry.bounds.webgl, archivedScene.bounds.webgl],
  ]) {
    const delta = Math.max(
      ...actualBounds.min.map((value, index) => Math.abs(value - archivedBounds.min[index])),
      ...actualBounds.max.map((value, index) => Math.abs(value - archivedBounds.max[index])),
    );
    check(
      `nif.${nifId}.bounds.${label}.archivedMatch`,
      delta <= 0.002,
      `maxDelta=${delta}`,
    );
  }

  const unresolvedBlocks = parsed.blocks.filter((block) => !block.parsed).length;
  const summary = {
    blockCount: parsed.blockCount,
    parsedBlockCount: parsedBlocks,
    unresolvedBlockCount: unresolvedBlocks,
    nodeCount: parsed.nodes.length,
    nonzeroTranslationNodeCount: nonzeroTranslations,
    nonIdentityRotationNodeCount: nonIdentityRotations,
    nonUnitScaleNodeCount: nonUnitScales,
    maxShapeNodePathDepth: maxDepth,
    shapeCount: shapes.length,
    meshShapeCount: meshShapes.length,
    particleShapeCount: particleShapes.length,
    vertexCount: meshVertices + particleVertices,
    meshVertexCount: meshVertices,
    particleVertexCount: particleVertices,
    triangleCount: triangles,
    materialBlockCount: parsed.materials.length,
    alphaPropertyBlockCount: alphaBlocks.length,
    alphaShapeCount,
    textureSourceBlockCount: parsed.sourceTextures.length,
    textureSlots: shapeSlots,
    uvControllerCount: uvControllers.length,
    uvBindingsMatched: uvMatched,
    keyframeControllerCount: keyframeControllers.length,
    keyframeDataBlockCount: keyframeDataBlocks.length,
    keyframeDataStaticCount,
    keyframeDataAnimatedCount,
    morphControllerCount: morphControllers.length,
    particleSystemCount: particleShapes.length,
  };
  assertEqual(
    `nif.${nifId}.archivedSummaryBlockCount`,
    archivedNif.summary.blockCount,
    summary.blockCount,
  );
  assertEqual(
    `nif.${nifId}.archivedSummaryParsedCount`,
    archivedNif.summary.parsedBlockCount,
    summary.parsedBlockCount,
  );
  assertEqual(
    `nif.${nifId}.archivedSummaryUnresolvedCount`,
    archivedNif.summary.unresolvedBlockCount,
    summary.unresolvedBlockCount,
  );
  assertEqual(
    `nif.${nifId}.archivedSummaryShapeCount`,
    archivedNif.summary.shapeCount,
    summary.shapeCount,
  );
  assertEqual(
    `nif.${nifId}.archivedSummaryVertexCount`,
    archivedNif.summary.vertexCount,
    summary.vertexCount,
  );
  assertEqual(
    `nif.${nifId}.archivedSummaryTriangleCount`,
    archivedNif.summary.triangleCount,
    summary.triangleCount,
  );
  assertEqual(
    `nif.${nifId}.archivedSummaryKeyframeDataStaticCount`,
    archivedNif.summary.keyframeDataStaticCount,
    summary.keyframeDataStaticCount,
  );
  assertEqual(
    `nif.${nifId}.archivedSummaryKeyframeDataAnimatedCount`,
    archivedNif.summary.keyframeDataAnimatedCount,
    summary.keyframeDataAnimatedCount,
  );

  for (const [field, value] of [
    ['blocks', parsed.blockCount],
    ['parsedBlocks', parsedBlocks],
    ['unresolved', unresolvedBlocks],
    ['nodes', parsed.nodes.length],
    ['nonzeroTranslations', nonzeroTranslations],
    ['nonIdentityRotations', nonIdentityRotations],
    ['nonUnitScales', nonUnitScales],
    ['shapes', shapes.length],
    ['meshShapes', meshShapes.length],
    ['particleShapes', particleShapes.length],
    ['vertices', meshVertices + particleVertices],
    ['meshVertices', meshVertices],
    ['particleVertices', particleVertices],
    ['triangles', triangles],
    ['materials', parsed.materials.length],
    ['alphaBlocks', alphaBlocks.length],
    ['alphaShapes', alphaShapeCount],
    ['noAlphaShapes', shapes.length - alphaShapeCount],
    ['textureSourceBlocks', parsed.sourceTextures.length],
    ['baseSlots', shapeSlots.base],
    ['detailSlots', shapeSlots.detail],
    ['baseUv0', shapeSlots.baseUv0],
    ['baseUv1', shapeSlots.baseUv1],
    ['detailUv1', shapeSlots.detailUv1],
    ['uvControllers', uvControllers.length],
    ['uvBindingsMatched', uvMatched],
    ['keyframeControllers', keyframeControllers.length],
    ['morphControllers', morphControllers.length],
    ['particleSystems', particleShapes.length],
  ]) {
    totals[field] += value;
  }
  if (maxDepth > totals.maxShapeNodeDepth) totals.maxShapeNodeDepth = maxDepth;
  nifAnalyses.push({
    id: nifId,
    entryName,
    bytes: buffer.length,
    sha256: sha256(buffer),
    format: parsed.format,
    summary,
    bounds: geometry.bounds,
  });
}

for (const nif of nifAnalyses) {
  const buffer = packageAnalysis.nif.decodedByName.get(nif.entryName);
  const parsed = parseNif(buffer, {
    extraBlockTypes: WATER_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: WATER_PARSED_EXTRA_BLOCK_TYPES,
  });
  for (const material of parsed.materials) {
    materialBlockNameCounts[material.name] = (
      materialBlockNameCounts[material.name] ?? 0
    ) + 1;
  }
  for (const block of parsed.blocks.filter(
    (candidate) => candidate.type === 'NiAlphaProperty',
  )) {
    if (block.threshold === 0) totals.alphaThreshold0 += 1;
    if (block.threshold === 2) totals.alphaThreshold2 += 1;
  }
}

assertEqual('assets.total.blocks', totals.blocks, 2_161);
assertEqual('assets.total.parsedBlocks', totals.parsedBlocks, 2_089);
assertEqual('assets.total.unresolved', totals.unresolved, 72);
assertJsonEqual('assets.unresolved.typeCounts', unresolvedTypeCounts, {
  NiKeyframeData: 52,
  NiParticleSystemController: 10,
  NiParticleGrowFade: 10,
});
assertEqual('assets.total.nodes', totals.nodes, 266);
assertEqual('assets.total.nonzeroTranslations', totals.nonzeroTranslations, 239);
assertEqual('assets.total.nonIdentityRotations', totals.nonIdentityRotations, 44);
assertEqual('assets.total.nonUnitScales', totals.nonUnitScales, 0);
assertEqual('assets.total.maxShapeNodeDepth', totals.maxShapeNodeDepth, 3);
assertEqual('assets.total.shapes', totals.shapes, 229);
assertEqual('assets.total.meshShapes', totals.meshShapes, 219);
assertEqual('assets.total.particleShapes', totals.particleShapes, 10);
assertEqual('assets.total.vertices', totals.vertices, 108_963);
assertEqual('assets.total.meshVertices', totals.meshVertices, 50_866);
assertEqual('assets.total.particleVertices', totals.particleVertices, 58_097);
assertEqual('assets.total.triangles', totals.triangles, 90_726);
assertEqual('assets.total.materials', totals.materials, 42);
assertEqual('assets.total.materialsUsedByShapes', totals.materialsUsedByShapes, 229);
assertEqual('assets.total.alphaBlocks', totals.alphaBlocks, 30);
assertEqual('assets.total.alphaThreshold0', totals.alphaThreshold0, 25);
assertEqual('assets.total.alphaThreshold2', totals.alphaThreshold2, 5);
assertEqual('assets.total.alphaShapes', totals.alphaShapes, 223);
assertEqual('assets.total.noAlphaShapes', totals.noAlphaShapes, 6);
assertEqual('assets.total.textureSourceBlocks', totals.textureSourceBlocks, 63);
assertEqual('assets.total.baseSlots', totals.baseSlots, 229);
assertEqual('assets.total.detailSlots', totals.detailSlots, 188);
assertEqual('assets.total.baseUv0', totals.baseUv0, 213);
assertEqual('assets.total.baseUv1', totals.baseUv1, 16);
assertEqual('assets.total.detailUv1', totals.detailUv1, 188);
assertEqual('assets.total.uvControllers', totals.uvControllers, 407);
assertEqual('assets.total.uvBindingsMatched', totals.uvBindingsMatched, 407);
assertEqual('assets.total.keyframeControllers', totals.keyframeControllers, 52);
assertEqual('assets.total.keyframeDataStatic', totals.keyframeDataStatic, 52);
assertEqual('assets.total.keyframeDataAnimated', totals.keyframeDataAnimated, 0);
assertEqual('assets.total.morphControllers', totals.morphControllers, 1);
assertEqual('assets.total.particleSystems', totals.particleSystems, 10);
assertEqual('assets.total.shapeMaterialUses', Object.values(shapeMaterialNameCounts).reduce((a, b) => a + b, 0), 229);
assertJsonEqual('assets.materialBlockNameCounts', materialBlockNameCounts, {
  'avartron_water': 23,
  'big_waterfall': 5,
  'small_waterfall': 4,
  'Default Standard': 3,
  'Material #3744': 1,
  'water_fall_particle': 4,
  '12 - Default': 1,
  'avartron_water02': 1,
});
assertJsonEqual('assets.shapeMaterialNameCounts', shapeMaterialNameCounts, {
  'avartron_water': 178,
  'small_waterfall': 18,
  '12 - Default': 9,
  'big_waterfall': 7,
  'water_fall_particle': 7,
  'Default Standard': 6,
  'Material #3744': 3,
  'avartron_water02': 1,
});
assertJsonEqual('assets.alpha.shapeProfiles', alphaValueCounts, {
  '{"flags":4333,"sourceBlend":6,"destinationBlend":7,"blend":true,"test":false,"testFunction":4,"noSorter":false}': 223,
});
assertJsonEqual('assets.noAlphaShapes', noAlphaShapeList, [
  { nifId: 'w400', shapeBlockIndex: 7, name: 'Editable Mesh', materialName: 'Default Standard' },
  { nifId: 'w403', shapeBlockIndex: 7, name: 'Editable Mesh', materialName: 'Default Standard' },
  { nifId: 'w403', shapeBlockIndex: 16, name: 'Editable Mesh', materialName: 'Default Standard' },
  { nifId: 'w403', shapeBlockIndex: 22, name: 'Editable Mesh', materialName: 'Default Standard' },
  { nifId: 'w403', shapeBlockIndex: 28, name: 'Editable Mesh', materialName: 'Default Standard' },
  { nifId: 'w404', shapeBlockIndex: 20, name: 'Editable Mesh', materialName: 'Default Standard' },
]);

const uvProfiles = [...uvProfileMap.values()].sort(
  (left, right) => right.count - left.count || left.profileIndex - right.profileIndex,
);
assertJsonEqual(
  'assets.uvProfileCounts',
  uvProfiles.map((profile) => profile.count),
  [188, 188, 16, 8, 6, 1],
);
assertEqual('assets.uvProfileCount', uvProfiles.length, 6);
for (const profile of uvProfiles) {
  for (const [sampleIndex, sample] of profile.sampleNifs.entries()) {
    check(
      `assets.uvProfile.${profile.profileIndex}.sample${sampleIndex}`,
      expectedNifIds.includes(sample),
      sample,
    );
  }
}
assertEqual('assets.keyframeControllersDetailed', keyframeControllersDetailed.length, 52);
assertEqual('assets.keyframeControllersAllStatic', keyframeControllersDetailed.every((entry) => entry.animated === false), true);
assertEqual('assets.morphDetailedCount', morphControllersDetailed.length, 1);
assertJsonEqual('assets.morphDetailedIdentity', {
  nifId: morphControllersDetailed[0].nifId,
  controller: morphControllersDetailed[0].controllerBlockIndex,
  target: morphControllersDetailed[0].targetBlockIndex,
  data: morphControllersDetailed[0].dataBlockIndex,
  next: morphControllersDetailed[0].nextControllerRef,
  flags: morphControllersDetailed[0].flags,
  endTime: morphControllersDetailed[0].endTime,
  alwaysUpdate: morphControllersDetailed[0].alwaysUpdate,
  morphCount: morphControllersDetailed[0].morphCount,
  vertexCount: morphControllersDetailed[0].vertexCount,
  keyCountPerMorph: morphControllersDetailed[0].keyCountPerMorph,
}, {
  nifId: 'w201',
  controller: 40,
  target: 39,
  data: 43,
  next: 41,
  flags: 24,
  endTime: 1.6666667461395264,
  alwaysUpdate: false,
  morphCount: 6,
  vertexCount: 30,
  keyCountPerMorph: 6,
});
assertEqual('assets.particleDetailedCount', particleSystemsDetailed.length, 10);
assertJsonEqual(
  'assets.particlePairs',
  particleSystemsDetailed.map((entry) => [
    entry.nifId,
    entry.shapeBlockIndex,
    entry.controllerBlockIndex,
    entry.growFadeBlockIndex,
    entry.controllerPayloadBytes,
    entry.growFadePayloadBytes,
  ]),
  [
    ['w102', 274, 275, 276, 224154, 16],
    ['w102', 286, 287, 288, 400154, 16],
    ['w102', 294, 295, 296, 320154, 16],
    ['w103', 301, 302, 303, 400154, 16],
    ['w103', 313, 314, 315, 240114, 16],
    ['w201', 162, 163, 164, 200154, 16],
    ['w301', 113, 114, 115, 160154, 16],
    ['w301', 125, 126, 127, 140154, 16],
    ['w302', 93, 94, 95, 120114, 16],
    ['w302', 105, 106, 107, 120114, 16],
  ],
);

assertEqual('assets.referencedTextureIds', referencedTextures.size, 38);
assertJsonEqual(
  'assets.referencedTextureIdSet',
  [...referencedTextures.keys()].sort(),
  expectedPngNames.map((name) => name.replace(/\.png$/, '')).sort(),
);
const textureRecords = expectedPngNames.map((fileName) => {
  const id = fileName.replace(/\.png$/, '');
  const ddsFileName = `${id}.dds`;
  const png = pngAnalysis.get(fileName);
  const dds = ddsAnalysis.get(ddsFileName);
  const references = referencedTextures.get(id) ?? [];
  check(
    `texture.${fileName}.referenced`,
    references.length > 0,
    `references=${references.length}`,
  );
  return {
    id,
    fileName,
    ddsFileName,
    png,
    dds,
    referenceCount: references.length,
    referencedBy: references,
  };
});
const pngUniqueHashes = new Set(
  textureRecords.map((entry) => entry.png.sha256),
).size;
const ddsUniqueHashes = new Set(
  textureRecords.map((entry) => entry.dds.sha256),
).size;
assertEqual('assets.pngUniqueHashes', pngUniqueHashes, 9);
assertEqual('assets.ddsUniqueHashes', ddsUniqueHashes, 10);
assertEqual('assets.pngTotalBytes', textureRecords.reduce((sum, entry) => sum + entry.png.bytes, 0), 265_284);
assertEqual('assets.ddsTotalBytes', textureRecords.reduce((sum, entry) => sum + entry.dds.bytes, 0), 819_536);
assertEqual('assets.nifTotalBytes', nifAnalyses.reduce((sum, entry) => sum + entry.bytes, 0), 7_198_188);

const placementContext = buildWaterPlacementContext(clientMapArchive);
const recomputedArchivedSummary = {
  packages: packageAnalysis ? PACKAGE_SPECS.length : 0,
  packageEntries: PACKAGE_SPECS.reduce(
    (sum, spec) => sum + packageAnalysis[spec.key].entryCount,
    0,
  ),
  sourceEntries: PACKAGE_SPECS.reduce(
    (sum, spec) => sum + packageAnalysis[spec.key].entryCount,
    0,
  ),
  nifs: nifAnalyses.length,
  archivedNifs: nifAnalyses.length,
  scenes: nifAnalyses.length,
  sourcePngs: textureRecords.length,
  sourceDds: textureRecords.length,
  runtimeTextures: textureRecords.length,
  referencedTextures: referencedTextures.size,
  unreferencedTextures: textureRecords.length - referencedTextures.size,
  missingSourceEntries: 0,
  unresolvedTextureRefs: 0,
  sourceNifBytes: nifAnalyses.reduce((sum, entry) => sum + entry.bytes, 0),
  sourcePngBytes: textureRecords.reduce((sum, entry) => sum + entry.png.bytes, 0),
  sourceDdsBytes: textureRecords.reduce((sum, entry) => sum + entry.dds.bytes, 0),
  runtimeTextureBytes: textureRecords.reduce(
    (sum, entry) => sum + entry.png.bytes,
    0,
  ),
  pngUniqueHashes,
  ddsUniqueHashes,
  texturesWithTrnsChunk: textureRecords.filter(
    (entry) => entry.png.hasTrnsChunk,
  ).length,
  blocks: totals.blocks,
  parsedBlocks: totals.parsedBlocks,
  unresolvedBlockCount: totals.unresolved,
  shapes: totals.shapes,
  meshShapes: totals.meshShapes,
  particleShapes: totals.particleShapes,
  vertices: totals.vertices,
  meshVertices: totals.meshVertices,
  particleVertices: totals.particleVertices,
  triangles: totals.triangles,
  materialBlocks: totals.materials,
  alphaPropertyBlocks: totals.alphaBlocks,
  textureSourceBlocks: totals.textureSourceBlocks,
  textureSlots: {
    base: totals.baseSlots,
    detail: totals.detailSlots,
    baseUv0: totals.baseUv0,
    baseUv1: totals.baseUv1,
    detailUv1: totals.detailUv1,
    total: totals.baseSlots + totals.detailSlots,
  },
  uvControllers: totals.uvControllers,
  uvSetBindingsMatched: totals.uvBindingsMatched,
  morphControllers: totals.morphControllers,
  keyframeControllers: totals.keyframeControllers,
  keyframeDataBlocks: totals.keyframeDataStatic + totals.keyframeDataAnimated,
  keyframeDataStatic: totals.keyframeDataStatic,
  keyframeDataAnimated: totals.keyframeDataAnimated,
  particleSystemControllers: totals.particleSystems,
  placementFamilies: Object.keys(WATER_LOADER_FAMILIES).length,
  placementModernZones: placementContext.modernZones.length,
};

for (const [key, expected] of Object.entries({
  blocks: 2161,
  parsedBlocks: 2089,
  unresolvedBlockCount: 72,
  shapes: 229,
  meshShapes: 219,
  particleShapes: 10,
  vertices: 108963,
  materialBlocks: 42,
  alphaPropertyBlocks: 30,
  textureSourceBlocks: 63,
  uvControllers: 407,
  morphControllers: 1,
  keyframeControllers: 52,
  particleSystemControllers: 10,
})) {
  assertEqual(
    `assets.archivedSummary.${key}`,
    archivedWaterAssets.summary[key],
    expected,
  );
}
assertJsonEqual(
  'assets.archivedSummary.textureSlots',
  archivedWaterAssets.summary.textureSlots,
  {
    base: 229,
    detail: 188,
    baseUv0: 213,
    baseUv1: 16,
    detailUv1: 188,
    total: 417,
  },
);
assertEqual('assets.archivedManifest.outputBytes', archivedWaterManifest.outputBytes, INPUT_SPECS.waterAssetsJson.bytes);
assertEqual('assets.archivedManifest.outputSha256', archivedWaterManifest.outputSha256, INPUT_SPECS.waterAssetsJson.sha256);
assertJsonEqual(
  'assets.archivedSummary.full',
  archivedWaterAssets.summary,
  recomputedArchivedSummary,
);

const archivedPackagesByKey = new Map(
  archivedWaterAssets.packages.map((entry) => [entry.key, entry]),
);
const archivedSummaryMatches =
  canonicalJson(archivedWaterAssets.summary)
  === canonicalJson(recomputedArchivedSummary);
const archivedRootNamesMatch = PACKAGE_SPECS.every((spec) => {
  const archived = archivedPackagesByKey.get(spec.key);
  const recomputed = packageAnalysis[spec.key];
  return archived.rootName === recomputed.root
    && archived.expectedRootName === recomputed.root;
});
const archivedEntryCountsMatch = PACKAGE_SPECS.every((spec) => {
  const archived = archivedPackagesByKey.get(spec.key);
  const recomputed = packageAnalysis[spec.key];
  return archived.entryCount === recomputed.entryCount
    && archived.entries.length === recomputed.entries.length;
});
const archivedPackageHashesMatch = PACKAGE_SPECS.every((spec) => {
  const archived = archivedPackagesByKey.get(spec.key);
  const recomputed = packageAnalysis[spec.key];
  return archived.bytes === recomputed.bytes
    && archived.sha256 === recomputed.sha256;
});
const archivedPackageEntriesMatch = PACKAGE_SPECS.every((spec) => {
  const archived = archivedPackagesByKey.get(spec.key);
  const recomputed = packageAnalysis[spec.key].entries.map((entry) => ({
    name: entry.name,
    timestamp: entry.timestamp,
    storedSize: entry.storedSize,
    size: entry.size,
    offset: entry.offset,
    hashHex: entry.hashHex,
  }));
  return canonicalJson(archived.entries) === canonicalJson(recomputed);
});
const archivedNifHashesMatch = nifAnalyses.every((nif) => (
  archivedWaterAssets.nifs.find((entry) => entry.id === nif.id).sha256
  === nif.sha256
));
const archivedTextureHashesMatch = textureRecords.every((texture) => {
  const archived = archivedWaterAssets.textures.find(
    (entry) => entry.fileName === texture.fileName,
  );
  return archived.sha256 === texture.png.sha256
    && archived.dds.sha256 === texture.dds.sha256;
});
assertEqual('assets.archive.summaryMatches', archivedSummaryMatches, true);
assertEqual('assets.archive.rootNamesMatch', archivedRootNamesMatch, true);
assertEqual('assets.archive.entryCountsMatch', archivedEntryCountsMatch, true);
assertEqual('assets.archive.packageHashesMatch', archivedPackageHashesMatch, true);
assertEqual('assets.archive.packageEntriesMatch', archivedPackageEntriesMatch, true);
assertEqual('assets.archive.nifHashesMatch', archivedNifHashesMatch, true);
assertEqual('assets.archive.textureHashesMatch', archivedTextureHashesMatch, true);

// ---------------------------------------------------------------------------
// Placement recomputation and modern-zone assignment
// ---------------------------------------------------------------------------

assertEqual('placement.context.legacyZones', placementContext.legacyZones.length, 30);
assertEqual('placement.context.modernZones', placementContext.modernZones.length, 6);
assertJsonEqual(
  'placement.context.modernZoneIds',
  placementContext.modernZones.map((entry) => Number(entry.modernZoneId)),
  [199, 299, 399, 410, 499, 599],
);

const placements = nifAnalyses.map((analysis) => {
  const placement = buildWaterNifPlacement({
    nifId: analysis.id,
    bounds: analysis.bounds,
    context: placementContext,
  });
  const archivedNif = archivedWaterAssets.nifs.find(
    (entry) => entry.id === analysis.id,
  );
  assertEqual(
    `placement.${analysis.id}.clientPaths.packed`,
    placement.clientPaths.packed,
    `/zone/water/${analysis.id}.nif`,
  );
  assertEqual(
    `placement.${analysis.id}.clientPaths.loose`,
    placement.clientPaths.loose,
    `Data/zone/${analysis.id}.nif`,
  );
  assertJsonEqual(
    `placement.${analysis.id}.archivedLegacyCandidates`,
    archivedNif.placement.legacyZoneCandidates.map((entry) => entry.legacyZoneId),
    placement.legacyZoneCandidates.map((entry) => entry.legacyZoneId),
  );
  assertJsonEqual(
    `placement.${analysis.id}.modernCandidateIds`,
    placement.modernZoneCandidates.map((entry) => entry.modernZoneId),
    archivedNif.placement.modernZoneCandidates.map((entry) => entry.modernZoneId),
  );
  return {
    ...placement,
    id: analysis.id,
    bounds: analysis.bounds,
    url: `/api/water-assets/nifs/${analysis.id}.nif`,
    sceneUrl: `/api/water-assets/scenes/${analysis.id}.json`,
  };
});
const placementPlan = buildWaterPlacementPlan({
  placements,
  context: placementContext,
});
assertEqual('placement.plan.families', placementPlan.families.length, 5);
assertJsonEqual(
  'placement.plan.familyCounts',
  placementPlan.families.map((family) => family.nifIds.length),
  [5, 5, 5, 8, 4],
);
assertJsonEqual(
  'placement.plan.modernZoneIds',
  placementPlan.modernZones.map((zone) => zone.modernZoneId),
  [199, 299, 399, 410, 499, 599],
);
assertJsonEqual(
  'placement.plan.modernZoneReferenceCounts',
  Object.fromEntries(
    placementPlan.modernZones.map((zone) => [
      String(zone.modernZoneId),
      zone.nifIds.length,
    ]),
  ),
  { 199: 5, 299: 5, 399: 5, 410: 8, 499: 8, 599: 4 },
);
assertEqual(
  'placement.plan.totalModernReferences',
  placementPlan.modernZones.reduce((sum, zone) => sum + zone.nifIds.length, 0),
  35,
);
assertEqual(
  'placement.plan.uniqueNifs',
  new Set(placementPlan.modernZones.flatMap((zone) => zone.nifIds)).size,
  27,
);
assertJsonEqual('placement.plan.runtimeIntegration', placementPlan.runtimeIntegration, {
  rendererWired: false,
  collisionWired: false,
  swimmingWired: false,
  serverWaterEntities: false,
});
assertJsonEqual(
  'placement.plan.archivedRuntimeIntegration',
  archivedWaterAssets.placementPlan.runtimeIntegration,
  placementPlan.runtimeIntegration,
);
assertEqual(
  'placement.plan.webglConversion',
  placementPlan.coordinateSystem.modernWebglConversion,
  WATER_WEBGL_CONVERSION,
);
assertEqual(
  'placement.plan.originalSignGrade',
  placementPlan.coordinateSystem.originalClientRuntimeSign,
  'C-not-dynamically-verified',
);
assertEqual(
  'placement.plan.runtimeBoundary',
  placementPlan.runtimeBoundary,
  'placement manifest only; renderer, collision, swimming and server water entities are not wired',
);
assertJsonEqual(
  'cross.e103.clientEvidence.runtimeIntegration',
  placementPlan.runtimeIntegration,
  e103Contract.water.clientEvidence.runtimeIntegration,
);
assertEqual(
  'cross.e103.clientEvidence.selectionRule',
  e103Contract.water.clientEvidence.selectionRule,
  'floor(ZoneID / 100) selects family 1..5',
);

const placementByNif = new Map(placements.map((entry) => [entry.id, entry]));
const modernZoneGeometry = placementPlan.modernZones.map((zone) => {
  const rows = zone.nifIds.map((nifId) => {
    const placement = placementByNif.get(nifId);
    const candidate = placement.modernZoneCandidates.find(
      (entry) => entry.modernZoneId === zone.modernZoneId,
    );
    assertEqual(
      `placement.zone.${zone.modernZoneId}.${nifId}.candidatePresent`,
      Boolean(candidate),
      true,
    );
    return {
      nifId,
      status: candidate.status,
      overlapArea: candidate.overlapArea,
      outsideArea: candidate.outsideArea,
      boundaryContactOnly: candidate.boundaryContactOnly,
      boundaryToleranceApplied: candidate.boundaryToleranceApplied,
      bboxContainment: candidate.bboxContainment,
    };
  });
  return {
    modernZoneId: zone.modernZoneId,
    evidenceGrade: zone.evidenceGrade,
    requiresDynamicVerification: zone.requiresDynamicVerification,
    loaderFamily: zone.loaderFamily,
    nifCount: rows.length,
    statusCounts: rows.reduce((counts, row) => {
      counts[row.status] = (counts[row.status] ?? 0) + 1;
      return counts;
    }, {}),
    rows,
  };
});
const modernZoneGeometryById = new Map(
  modernZoneGeometry.map((entry) => [entry.modernZoneId, entry]),
);
assertEqual(
  'placement.geometry.299.partialCount',
  modernZoneGeometryById.get(299).statusCounts['partial-outside-modern-zone'],
  2,
);
assertJsonEqual(
  'placement.geometry.299.partialNifs',
  modernZoneGeometryById.get(299).rows
    .filter((row) => row.status === 'partial-outside-modern-zone')
    .map((row) => row.nifId),
  ['w202', 'w203'],
);
assertEqual(
  'placement.geometry.299.outsideArea',
  modernZoneGeometryById.get(299).rows
    .find((row) => row.nifId === 'w202').outsideArea,
  5_000_000,
);
assertEqual(
  'placement.geometry.410.outsideCount',
  modernZoneGeometryById.get(410).statusCounts['outside-modern-zone'],
  8,
);
assertEqual('placement.geometry.410.requiresDynamic', modernZoneGeometryById.get(410).requiresDynamicVerification, true);
assertEqual('placement.geometry.499.withinCount', modernZoneGeometryById.get(499).statusCounts['within-modern-zone'], 8);
assertEqual('placement.geometry.599.withinCount', modernZoneGeometryById.get(599).statusCounts['within-modern-zone'], 4);
assertApprox(
  'placement.geometry.410.w403.contactArea',
  placementByNif.get('w403').modernZoneCandidates.find(
    (entry) => entry.modernZoneId === 410,
  ).overlapArea,
  0.449219,
  1e-6,
);
assertEqual(
  'placement.geometry.410.w403.boundaryContactOnly',
  placementByNif.get('w403').modernZoneCandidates.find(
    (entry) => entry.modernZoneId === 410,
  ).boundaryContactOnly,
  true,
);
assertEqual('placement.geometry.410.tinfoWaterCells', tinfoStatsByZone['410'].waterCells, 0);

// ---------------------------------------------------------------------------
// Runtime wiring audit and client binary references
// ---------------------------------------------------------------------------

const runtimeSourceFiles = Object.freeze({
  server: 'gayax-web/src/server.js',
  worlds: 'gayax-web/src/worlds.js',
  realtime: 'gayax-web/src/realtime.js',
  renderer: 'gayax-web/public/world-renderer.js',
  gameApp: 'gayax-web/public/game-app.js',
});
const runtimeSources = Object.fromEntries(
  Object.entries(runtimeSourceFiles).map(([key, relativePath]) => [
    key,
    sourceTexts.get(relativePath),
  ]),
);
const RUNTIME_PATTERNS = Object.freeze({
  serverRoute: /\/api\/water-assets(?:\/|['"`])|waterAssetSummary\s*\(/,
  serverImport: /from\s+['"][^'"]*water-assets\.js['"]/,
  worldPayload: /(?:waterScene|waterZone|waterAssets|waterPlacement|waterBodies)\s*:/,
  worldImport: /from\s+['"][^'"]*water-(?:assets|placement)\.js['"]/,
  rendererApi: /\/api\/water-assets|waterScene|waterPlacement|waterMesh|waterProgram|waterMaterial|drawWater|renderWater/i,
  clientFetch: /\/api\/water-assets|waterScene|waterPlacement|waterAssets/,
  realtimeWater: /waterBodies|waterEntities|waterHeight|swimming/i,
});
const runtimeContractChecks = {
  serverRoute: RUNTIME_PATTERNS.serverRoute.test(runtimeSources.server),
  serverImport: RUNTIME_PATTERNS.serverImport.test(runtimeSources.server),
  worldPayload: RUNTIME_PATTERNS.worldPayload.test(runtimeSources.worlds),
  worldImport: RUNTIME_PATTERNS.worldImport.test(runtimeSources.worlds),
  rendererApi: RUNTIME_PATTERNS.rendererApi.test(runtimeSources.renderer),
  clientFetch: RUNTIME_PATTERNS.clientFetch.test(runtimeSources.gameApp),
  realtimeWater: RUNTIME_PATTERNS.realtimeWater.test(runtimeSources.realtime),
};
assertJsonEqual('runtime.contractChecks', runtimeContractChecks, {
  serverRoute: false,
  serverImport: false,
  worldPayload: false,
  worldImport: false,
  rendererApi: false,
  clientFetch: false,
  realtimeWater: false,
});
const httpExposed = runtimeContractChecks.serverRoute
  && runtimeContractChecks.serverImport;
const worldPayloadWired = runtimeContractChecks.worldPayload
  && runtimeContractChecks.worldImport;
const rendererWired = runtimeContractChecks.rendererApi
  && runtimeContractChecks.clientFetch;
const assetVisibility = expectedNifIds.map((nifId) => {
  const blockers = [];
  if (!httpExposed) blockers.push('server-http-route');
  if (!worldPayloadWired) blockers.push('world-payload');
  if (!rendererWired) blockers.push('renderer-fetch-and-draw');
  if (!runtimeContractChecks.realtimeWater) blockers.push('realtime-water-state');
  return {
    nifId,
    sceneUrl: `/api/water-assets/scenes/${nifId}.json`,
    nifUrl: `/api/water-assets/nifs/${nifId}.nif`,
    archived: true,
    httpExposed,
    worldPayloadWired,
    rendererWired,
    realtimeWired: runtimeContractChecks.realtimeWater,
    runtimeVisible: blockers.length === 0,
    blockers,
  };
});
assertEqual('runtime.archivedCount', assetVisibility.length, 27);
assertEqual('runtime.visibleCount', assetVisibility.filter((entry) => entry.runtimeVisible).length, 0);
assertEqual('runtime.blockerCount', assetVisibility.filter((entry) => entry.blockers.length > 0).length, 27);
for (const entry of assetVisibility) {
  assertJsonEqual(
    `runtime.blockers.${entry.nifId}`,
    entry.blockers,
    [
      'server-http-route',
      'world-payload',
      'renderer-fetch-and-draw',
      'realtime-water-state',
    ],
  );
}
assertJsonEqual(
  'runtime.priorQa.flags',
  waterWorldQa.runtimeVisibility.contractChecks,
  runtimeContractChecks,
);
assertEqual(
  'runtime.priorQa.visibleCount',
  waterWorldQa.runtimeVisibility.runtimeVisibleCount,
  0,
);
assertEqual(
  'runtime.priorQa.blockerCount',
  waterWorldQa.summary.runtimeBlockerCount,
  27,
);
assertJsonEqual(
  'runtime.priorQa.runtimeFlags',
  waterWorldQa.runtimeVisibility.runtimeFlags,
  placementPlan.runtimeIntegration,
);
assertEqual(
  'runtime.priorQa.status',
  waterWorldQa.runtimeVisibility.runtimeBoundary,
  'Static wiring audit only; this does not prove visual correctness or swimming/collision behavior.',
);

const DATA_ARCHIVE_SCAN_TERMS = Object.freeze([
  '/zone/water/',
  'water.grs',
  'water_png.grs',
  'water_dds.grs',
  'w100.nif',
  'Data/zone/w100.nif',
]);
const dataArchiveWaterHits = {};
for (const [key, buffer] of [
  ['clientMap', inputBuffers.clientMapJson],
  ['content', inputBuffers.contentJson],
  ['patrolNodes', inputBuffers.patrolNodesJson],
]) {
  const text = buffer.toString('utf8');
  dataArchiveWaterHits[key] = DATA_ARCHIVE_SCAN_TERMS.filter((term) => (
    text.includes(term)
  ));
  assertJsonEqual(`runtime.dataArchive.${key}.waterHits`, dataArchiveWaterHits[key], []);
}

const clientBinary = inputBuffers.clientBinary;
function findAllOccurrences(buffer, needle) {
  const encoded = Buffer.from(needle, 'latin1');
  const found = [];
  let cursor = 0;
  while (cursor <= buffer.length - encoded.length) {
    const index = buffer.indexOf(encoded, cursor);
    if (index < 0) break;
    found.push(index);
    cursor = index + encoded.length;
  }
  return found;
}
const clientBinaryPathCensus = {
  packageLiterals: {},
  nifPaths: [],
};
for (const name of ['water.grs', 'water_png.grs', 'water_dds.grs']) {
  const hits = findAllOccurrences(clientBinary, name);
  clientBinaryPathCensus.packageLiterals[name] = hits.map((offset) => hex(offset));
  assertEqual(`runtime.clientBinary.${name}.occurrences`, hits.length, 1);
}
for (const nifId of expectedNifIds) {
  const packed = `/zone/water/${nifId}.nif`;
  const loose = `Data/zone/${nifId}.nif`;
  const packedHits = findAllOccurrences(clientBinary, packed);
  const looseHits = findAllOccurrences(clientBinary, loose);
  assertEqual(`runtime.clientBinary.${nifId}.packedOccurrences`, packedHits.length, 1);
  assertEqual(`runtime.clientBinary.${nifId}.looseOccurrences`, looseHits.length, 1);
  clientBinaryPathCensus.nifPaths.push({
    nifId,
    packed,
    packedOffsetHex: hex(packedHits[0]),
    loose,
    looseOffsetHex: hex(looseHits[0]),
  });
}

// ---------------------------------------------------------------------------
// Patrol/tinfo four-way census and modern composite counterfactual
// ---------------------------------------------------------------------------

const zoneDataById = new Map(
  contentArchive.zoneData.map((zone) => [Number(zone.zoneId), zone]),
);
const patrolPathByKey = new Map(
  patrolArchive.paths.map((entry) => [
    `${Number(entry.zoneId)}:${Number(entry.patrolPathId)}`,
    entry,
  ]),
);
const patrolReferenceCounts = new Map();
for (const group of contentArchive.spawnGroups) {
  const patrolPathId = Number(group.patrolPathId);
  if (patrolPathId === 0) continue;
  const key = `${Number(group.zoneId)}:${patrolPathId}`;
  patrolReferenceCounts.set(key, (patrolReferenceCounts.get(key) ?? 0) + 1);
}
const referencedPatrolPaths = [...patrolReferenceCounts.entries()]
  .filter(([key]) => patrolPathByKey.has(key))
  .map(([key, referenceCount]) => ({
    key,
    referenceCount,
    patrolPath: patrolPathByKey.get(key),
  }))
  .sort((left, right) => (
    Number(left.patrolPath.zoneId) - Number(right.patrolPath.zoneId)
    || Number(left.patrolPath.patrolPathId)
      - Number(right.patrolPath.patrolPathId)
  ));
assertEqual('census.patrol.referenceRows', patrolReferenceCounts.size, 184);
assertEqual('census.patrol.matchedPaths', referencedPatrolPaths.length, 184);
assertEqual(
  'census.patrol.totalReferences',
  [...patrolReferenceCounts.values()].reduce((sum, count) => sum + count, 0),
  190,
);
assertEqual(
  'census.patrol.totalNodes',
  referencedPatrolPaths.reduce(
    (sum, entry) => sum + entry.patrolPath.nodes.length,
    0,
  ),
  1_609,
);
const referencedZoneBuckets = new Map();
for (const { patrolPath } of referencedPatrolPaths) {
  const zoneId = Number(patrolPath.zoneId);
  if (!referencedZoneBuckets.has(zoneId)) {
    referencedZoneBuckets.set(zoneId, { paths: 0, nodes: 0 });
  }
  const bucket = referencedZoneBuckets.get(zoneId);
  bucket.paths += 1;
  bucket.nodes += patrolPath.nodes.length;
}
assertJsonEqual(
  'census.patrol.zoneBuckets',
  Object.fromEntries(
    [...referencedZoneBuckets.entries()].sort(([a], [b]) => a - b),
  ),
  {
    121: { paths: 14, nodes: 77 },
    131: { paths: 20, nodes: 69 },
    199: { paths: 4, nodes: 38 },
    221: { paths: 19, nodes: 136 },
    299: { paths: 2, nodes: 18 },
    321: { paths: 5, nodes: 17 },
    399: { paths: 2, nodes: 28 },
    499: { paths: 91, nodes: 1143 },
    599: { paths: 27, nodes: 83 },
  },
);

function serverTileIndex(zoneBounds, coordinate, minimum, resolution, size) {
  return Math.trunc(
    0.5 + ((coordinate - 3.90625 - minimum) * resolution) / size,
  );
}

function webTileIndex(zoneBounds, coordinate, minimum, resolution, size) {
  return roundHalfEven(((coordinate - minimum) * resolution) / size);
}

function resolveZoneTinfo(zoneId, bufferByZone) {
  const zone = zoneDataById.get(zoneId);
  const buffer = bufferByZone.get(zoneId);
  if (!zone || !buffer) return null;
  const bounds = zone.bounds;
  const xRes = Math.round((bounds.width / 1.5625) / 5);
  const yRes = Math.round((bounds.height / 1.5625) / 5);
  return { zone, bounds, buffer, xRes, yRes };
}

function evaluateCensus({
  paths,
  bufferByZone,
  formula,
  rowMode,
  coordinateResolver,
}) {
  const outputPaths = [];
  const nodes = [];
  const nodeKeys = new Set();
  const zonePathCounts = new Map();
  const zoneNodeCounts = new Map();
  const zoneWaterCounts = new Map();
  for (const item of paths) {
    const { patrolPath, referenceCount } = item;
    const zoneId = Number(patrolPath.zoneId);
    zonePathCounts.set(zoneId, (zonePathCounts.get(zoneId) ?? 0) + 1);
    zoneNodeCounts.set(
      zoneId,
      (zoneNodeCounts.get(zoneId) ?? 0) + patrolPath.nodes.length,
    );
    if (!zoneWaterCounts.has(zoneId)) zoneWaterCounts.set(zoneId, 0);
    const { buffer, xRes, yRes, bounds } = coordinateResolver(
      zoneId,
      patrolPath,
    );
    const pathWaterNodes = [];
    for (const node of patrolPath.nodes) {
      const ix = formula === 'serverTrunc'
        ? serverTileIndex(bounds, node.x, bounds.minX, xRes, bounds.width)
        : webTileIndex(bounds, node.x, bounds.minX, xRes, bounds.width);
      const iy = formula === 'serverTrunc'
        ? serverTileIndex(bounds, node.y, bounds.minY, yRes, bounds.height)
        : webTileIndex(bounds, node.y, bounds.minY, yRes, bounds.height);
      const fileRow = rowMode === 'reverse' ? yRes - 1 - iy : iy;
      if (
        ix < 0
        || ix >= xRes
        || iy < 0
        || iy >= yRes
        || fileRow < 0
        || fileRow >= yRes
      ) {
        continue;
      }
      const rawByte = buffer[fileRow * xRes + ix];
      if ((rawByte & 7) !== 5) continue;
      const record = {
        key: `${zoneId}:${patrolPath.patrolPathId}:${node.serial}`,
        zoneId,
        patrolPathId: Number(patrolPath.patrolPathId),
        serial: node.serial,
        x: node.x,
        y: node.y,
        z: node.z,
        tileX: ix,
        tileY: iy,
        fileRow,
        rawByte,
      };
      pathWaterNodes.push(record);
      nodes.push(record);
      nodeKeys.add(record.key);
      zoneWaterCounts.set(zoneId, (zoneWaterCounts.get(zoneId) ?? 0) + 1);
    }
    if (pathWaterNodes.length > 0) {
      outputPaths.push({
        zoneId,
        patrolPathId: Number(patrolPath.patrolPathId),
        referenceCount,
        nodeCount: patrolPath.nodes.length,
        waterNodeCount: pathWaterNodes.length,
        waterSerials: pathWaterNodes.map((record) => record.serial),
        waterZRange: [
          Math.min(...pathWaterNodes.map((record) => record.z)),
          Math.max(...pathWaterNodes.map((record) => record.z)),
        ],
        waterNodes: pathWaterNodes,
      });
    }
  }
  return {
    semantics: `${formula} + ${rowMode} row`,
    nodeCount: nodes.length,
    pathCount: outputPaths.length,
    zones: [...new Set(nodes.map((entry) => entry.zoneId))].sort(numericSort),
    paths: outputPaths,
    nodes,
    nodeKeys,
    zoneBuckets: Object.fromEntries(
      [...zoneNodeCounts.entries()].sort(([a], [b]) => a - b).map(
        ([zoneId, nodeCount]) => [
          String(zoneId),
          {
            paths: zonePathCounts.get(zoneId),
            nodes: nodeCount,
            waterNodes: zoneWaterCounts.get(zoneId) ?? 0,
          },
        ],
      ),
    ),
  };
}

const activeCoordinateResolver = (zoneId) => {
  const resolved = resolveZoneTinfo(zoneId, tinfoBuffers);
  if (!resolved) throw new Error(`missing active tinfo or ZoneData for ${zoneId}`);
  return resolved;
};
const censusModes = {};
for (const [key, formula, rowMode] of [
  ['serverTruncRawRow', 'serverTrunc', 'raw'],
  ['webHalfEvenRawRow', 'webHalfEven', 'raw'],
  ['webHalfEvenReverseRow', 'webHalfEven', 'reverse'],
  ['serverTruncReverseRow', 'serverTrunc', 'reverse'],
]) {
  censusModes[key] = evaluateCensus({
    paths: referencedPatrolPaths,
    bufferByZone: tinfoBuffers,
    formula,
    rowMode,
    coordinateResolver: activeCoordinateResolver,
  });
}
const sameSet = (left, right) => (
  left.size === right.size && [...left].every((value) => right.has(value))
);
const intersectionCount = (left, right) => (
  [...left].filter((value) => right.has(value)).length
);
function e94Keys(census) {
  return new Set(
    census.paths.flatMap((entry) => entry.waterNodes.map((node) => (
      `${node.zoneId}:${node.patrolPathId}:${node.serial}`
    ))),
  );
}
const e94ServiceKeys = e94Keys(e94Census.serviceWaterCensus);
const e94WebKeys = e94Keys(e94Census.currentWebWaterBaseline);
const e116Source = sourceTexts.get(
  'gayax-web/scripts/verify-e116-world-runtime.mjs',
);
const e116FunctionStart = e116Source.indexOf(
  'function evaluatePatrolWater(mode) {',
);
const e116ElseStart = e116Source.indexOf('} else {', e116FunctionStart);
const e116ElseEnd = e116Source.indexOf('\n        if (', e116ElseStart);
const e116IfBranch = e116Source.slice(e116FunctionStart, e116ElseStart);
const e116ElseBranch = e116Source.slice(e116ElseStart, e116ElseEnd);
const e116ReverseElseUsesRoundHalfEven =
  e116FunctionStart >= 0
  && e116ElseStart > e116FunctionStart
  && e116ElseEnd > e116ElseStart
  && e116IfBranch.includes("if (mode === 'legacyRawRowDirect') {")
  && e116ElseBranch.includes(
    'ix = roundHalfEven((localX * xRes) / bounds.width);',
  )
  && e116ElseBranch.includes(
    'iy = roundHalfEven((localY * yRes) / bounds.height);',
  )
  && e116ElseBranch.includes('fileRow = yRes - 1 - iy;')
  && !e116ElseBranch.includes('Math.trunc');
assertEqual(
  'cross.e116.reverseElseUsesRoundHalfEven',
  e116ReverseElseUsesRoundHalfEven,
  true,
);
const e116ReverseKeys = new Set(
  e116Contract.patrolWaterCensus.e103ReverseRowRecomputation.paths
    .flatMap((entry) => entry.waterSerials.map(
      (serial) => `${entry.zoneId}:${entry.patrolPathId}:${serial}`,
    )),
);

assertJsonEqual(
  'census.mode.counts',
  Object.fromEntries(
    Object.entries(censusModes).map(([key, value]) => [
      key,
      {
        nodes: value.nodeCount,
        paths: value.pathCount,
        zones: value.zones,
      },
    ]),
  ),
  {
    serverTruncRawRow: { nodes: 43, paths: 8, zones: [399, 599] },
    webHalfEvenRawRow: { nodes: 43, paths: 8, zones: [399, 599] },
    webHalfEvenReverseRow: { nodes: 22, paths: 4, zones: [199, 399] },
    serverTruncReverseRow: { nodes: 22, paths: 4, zones: [199, 399] },
  },
);
assertJsonEqual(
  'cross.e103.waterCensus',
  {
    service: {
      nodeCount: censusModes.serverTruncRawRow.nodeCount,
      pathCount: censusModes.serverTruncRawRow.pathCount,
      zones: censusModes.serverTruncRawRow.zones,
    },
    web: {
      nodeCount: censusModes.webHalfEvenReverseRow.nodeCount,
      pathCount: censusModes.webHalfEvenReverseRow.pathCount,
      zones: censusModes.webHalfEvenReverseRow.zones,
    },
    sharedNodes: intersectionCount(
      censusModes.serverTruncRawRow.nodeKeys,
      censusModes.webHalfEvenReverseRow.nodeKeys,
    ),
  },
  {
    service: e103Contract.water.census.service,
    web: e103Contract.water.census.web,
    sharedNodes: e103Contract.water.census.sharedNodes,
  },
);
assertEqual(
  'census.raw.formulaSetsEqual',
  sameSet(
    censusModes.serverTruncRawRow.nodeKeys,
    censusModes.webHalfEvenRawRow.nodeKeys,
  ),
  true,
);
assertEqual(
  'census.reverse.formulaSetsEqual',
  sameSet(
    censusModes.serverTruncReverseRow.nodeKeys,
    censusModes.webHalfEvenReverseRow.nodeKeys,
  ),
  true,
);
assertEqual(
  'census.rawVsReverse.sharedNodes',
  intersectionCount(
    censusModes.serverTruncRawRow.nodeKeys,
    censusModes.serverTruncReverseRow.nodeKeys,
  ),
  0,
);
assertEqual(
  'census.serverRaw.matchesE94Service',
  sameSet(censusModes.serverTruncRawRow.nodeKeys, e94ServiceKeys),
  true,
);
assertEqual(
  'census.serverReverse.matchesE94Web',
  sameSet(censusModes.serverTruncReverseRow.nodeKeys, e94WebKeys),
  true,
);
assertEqual(
  'census.serverReverse.matchesE116Archived',
  sameSet(censusModes.serverTruncReverseRow.nodeKeys, e116ReverseKeys),
  true,
);
assertEqual(
  'census.serverReverse.matchesWebReverse',
  sameSet(
    censusModes.serverTruncReverseRow.nodeKeys,
    censusModes.webHalfEvenReverseRow.nodeKeys,
  ),
  true,
);
assertJsonEqual(
  'census.serverReverse.detail',
  censusModes.serverTruncReverseRow.paths.map((entry) => [
    entry.zoneId,
    entry.patrolPathId,
    entry.waterNodeCount,
    entry.waterSerials,
  ]),
  [
    [199, 1992586, 9, [4, 5, 6, 7, 8, 9, 10, 14, 15]],
    [199, 1992628, 9, [4, 5, 6, 7, 8, 9, 10, 14, 15]],
    [399, 3990826, 2, [2, 12]],
    [399, 3990827, 2, [2, 12]],
  ],
);
assertJsonEqual(
  'census.serverRaw.detail',
  censusModes.serverTruncRawRow.paths.map((entry) => [
    entry.zoneId,
    entry.patrolPathId,
    entry.waterNodeCount,
    entry.waterSerials,
  ]),
  [
    [399, 3990826, 9, [5, 6, 7, 8, 9, 10, 11, 13, 14]],
    [399, 3990827, 9, [5, 6, 7, 8, 9, 10, 11, 13, 14]],
    [599, 5990296, 7, [1, 2, 3, 4, 5, 6, 10]],
    [599, 5990297, 7, [1, 5, 6, 7, 8, 9, 10]],
    [599, 5990310, 5, [1, 2, 3, 4, 5]],
    [599, 5990312, 1, [1]],
    [599, 5990317, 2, [1, 2]],
    [599, 5990318, 3, [1, 2, 3]],
  ],
);
for (const mode of Object.values(censusModes)) {
  assertJsonEqual(
    `census.zoneBuckets.${mode.semantics}`,
    mode.zoneBuckets,
    {
      121: { paths: 14, nodes: 77, waterNodes: 0 },
      131: { paths: 20, nodes: 69, waterNodes: 0 },
      199: { paths: 4, nodes: 38, waterNodes: mode.zones.includes(199) ? 18 : 0 },
      221: { paths: 19, nodes: 136, waterNodes: 0 },
      299: { paths: 2, nodes: 18, waterNodes: 0 },
      321: { paths: 5, nodes: 17, waterNodes: 0 },
      399: { paths: 2, nodes: 28, waterNodes: mode.zones.includes(399) ? (mode.pathCount === 8 ? 18 : 4) : 0 },
      499: { paths: 91, nodes: 1143, waterNodes: 0 },
      599: { paths: 27, nodes: 83, waterNodes: mode.pathCount === 8 ? 25 : 0 },
    },
  );
}

const drift = {
  nodesCompared: 0,
  xIndexDifferent: 0,
  yIndexDifferent: 0,
  anyAxisDifferent: 0,
  rawByteDifferent: 0,
  reverseByteDifferent: 0,
  xOutOfBoundsServer: 0,
  yOutOfBoundsServer: 0,
  xOutOfBoundsWeb: 0,
  yOutOfBoundsWeb: 0,
};
for (const { patrolPath } of referencedPatrolPaths) {
  const zoneId = Number(patrolPath.zoneId);
  const resolved = resolveZoneTinfo(zoneId, tinfoBuffers);
  if (!resolved) continue;
  const { buffer, xRes, yRes, bounds } = resolved;
  for (const node of patrolPath.nodes) {
    const sx = serverTileIndex(bounds, node.x, bounds.minX, xRes, bounds.width);
    const sy = serverTileIndex(bounds, node.y, bounds.minY, yRes, bounds.height);
    const wx = webTileIndex(bounds, node.x, bounds.minX, xRes, bounds.width);
    const wy = webTileIndex(bounds, node.y, bounds.minY, yRes, bounds.height);
    drift.nodesCompared += 1;
    if (sx !== wx) drift.xIndexDifferent += 1;
    if (sy !== wy) drift.yIndexDifferent += 1;
    if (sx !== wx || sy !== wy) drift.anyAxisDifferent += 1;
    if (sx < 0 || sx >= xRes) drift.xOutOfBoundsServer += 1;
    if (sy < 0 || sy >= yRes) drift.yOutOfBoundsServer += 1;
    if (wx < 0 || wx >= xRes) drift.xOutOfBoundsWeb += 1;
    if (wy < 0 || wy >= yRes) drift.yOutOfBoundsWeb += 1;
    const sRaw = buffer[sy * xRes + sx];
    const wRaw = buffer[wy * xRes + wx];
    const sRev = buffer[(yRes - 1 - sy) * xRes + sx];
    const wRev = buffer[(yRes - 1 - wy) * xRes + wx];
    if (sRaw !== wRaw) drift.rawByteDifferent += 1;
    if (sRev !== wRev) drift.reverseByteDifferent += 1;
  }
}
assertJsonEqual('census.drift', drift, {
  nodesCompared: 1_609,
  xIndexDifferent: 751,
  yIndexDifferent: 810,
  anyAxisDifferent: 1_148,
  rawByteDifferent: 5,
  reverseByteDifferent: 4,
  xOutOfBoundsServer: 0,
  yOutOfBoundsServer: 0,
  xOutOfBoundsWeb: 0,
  yOutOfBoundsWeb: 0,
});
assertEqual(
  'census.drift.percentAnyAxis',
  round((drift.anyAxisDifferent * 100) / drift.nodesCompared, 2),
  71.35,
);
assertEqual('census.classification.rawDiffZero', censusModes.serverTruncRawRow.nodeCount - censusModes.webHalfEvenRawRow.nodeCount, 0);
assertEqual('census.classification.reverseDiffZero', censusModes.serverTruncReverseRow.nodeCount - censusModes.webHalfEvenReverseRow.nodeCount, 0);

const modernWorldZones = clientMapArchive.worldBaseMaps
  .map((entry) => ({
    modernZoneId: Number(entry.worldZoneId),
    bounds: entry.worldBounds,
    tinfo: resolveZoneTinfo(Number(entry.worldZoneId), tinfoBuffers),
  }))
  .filter((entry) => entry.tinfo);
const modernAssignmentByKey = new Map();
const modernAssignedPaths = [];
const modernNodeBuckets = Object.fromEntries(
  modernWorldZones.map((entry) => [String(entry.modernZoneId), 0]),
);
let modernUnmappedNodeCount = 0;
const modernUnmappedKeys = [];
for (const item of referencedPatrolPaths) {
  const { patrolPath } = item;
  const assignedNodes = [];
  for (const node of patrolPath.nodes) {
    const modern = modernWorldZones.find((entry) => (
      node.x >= entry.bounds.minX
      && node.x < entry.bounds.maxX
      && node.y >= entry.bounds.minY
      && node.y < entry.bounds.maxY
    ));
    if (!modern) {
      modernUnmappedNodeCount += 1;
      modernUnmappedKeys.push(
        `${Number(patrolPath.zoneId)}:${patrolPath.patrolPathId}:${node.serial}`,
      );
      continue;
    }
    modernNodeBuckets[String(modern.modernZoneId)] += 1;
    modernAssignmentByKey.set(
      `${Number(patrolPath.zoneId)}:${patrolPath.patrolPathId}:${node.serial}`,
      modern.modernZoneId,
    );
    assignedNodes.push(node);
  }
  if (assignedNodes.length > 0) {
    modernAssignedPaths.push({
      ...item,
      patrolPath: { ...patrolPath, nodes: assignedNodes },
    });
  }
}
assertJsonEqual('census.modern.nodeBuckets', modernNodeBuckets, {
  199: 184,
  299: 154,
  399: 39,
  410: 0,
  499: 1_143,
  599: 83,
});
assertEqual('census.modern.unmappedNodeCount', modernUnmappedNodeCount, 6);
assertJsonEqual('census.modern.unmappedNodeKeys', modernUnmappedKeys.sort(), [
  '321:3210002:1',
  '321:3210002:2',
  '321:3210003:1',
  '321:3210003:2',
  '321:3210004:1',
  '321:3210004:2',
]);
const modernNodeByKey = new Map();
for (const item of modernAssignedPaths) {
  for (const node of item.patrolPath.nodes) {
    modernNodeByKey.set(
      `${Number(item.patrolPath.zoneId)}:${item.patrolPath.patrolPathId}:${node.serial}`,
      {
        node,
        modernZoneId: modernAssignmentByKey.get(
          `${Number(item.patrolPath.zoneId)}:${item.patrolPath.patrolPathId}:${node.serial}`,
        ),
      },
    );
  }
}
function evaluateModernCensus(formula, rowMode) {
  const paths = [];
  const nodes = [];
  const nodeKeys = new Set();
  for (const { patrolPath, referenceCount } of modernAssignedPaths) {
    const waterNodes = [];
    for (const node of patrolPath.nodes) {
      const key = `${Number(patrolPath.zoneId)}:${patrolPath.patrolPathId}:${node.serial}`;
      const assignment = modernAssignmentByKey.get(key);
      const modern = modernWorldZones.find(
        (entry) => entry.modernZoneId === assignment,
      );
      const bounds = modern.bounds;
      const { buffer, xRes, yRes } = modern.tinfo;
      const ix = formula === 'serverTrunc'
        ? serverTileIndex(bounds, node.x, bounds.minX, xRes, bounds.width)
        : webTileIndex(bounds, node.x, bounds.minX, xRes, bounds.width);
      const iy = formula === 'serverTrunc'
        ? serverTileIndex(bounds, node.y, bounds.minY, yRes, bounds.height)
        : webTileIndex(bounds, node.y, bounds.minY, yRes, bounds.height);
      const fileRow = rowMode === 'reverse' ? yRes - 1 - iy : iy;
      if (
        ix < 0
        || ix >= xRes
        || iy < 0
        || iy >= yRes
        || fileRow < 0
        || fileRow >= yRes
      ) {
        continue;
      }
      const rawByte = buffer[fileRow * xRes + ix];
      if ((rawByte & 7) !== 5) continue;
      const record = {
        key,
        sourceZoneId: Number(patrolPath.zoneId),
        modernZoneId: assignment,
        patrolPathId: Number(patrolPath.patrolPathId),
        serial: node.serial,
        x: node.x,
        y: node.y,
        z: node.z,
        rawByte,
      };
      waterNodes.push(record);
      nodes.push(record);
      nodeKeys.add(key);
    }
    if (waterNodes.length > 0) {
      paths.push({
        sourceZoneId: Number(patrolPath.zoneId),
        patrolPathId: Number(patrolPath.patrolPathId),
        referenceCount,
        nodeCount: patrolPath.nodes.length,
        waterNodeCount: waterNodes.length,
        waterSerials: waterNodes.map((node) => node.serial),
        waterNodes,
      });
    }
  }
  return {
    semantics: `modern composite: ${formula} + ${rowMode} row`,
    nodeCount: nodes.length,
    pathCount: paths.length,
    zones: [...new Set(nodes.map((node) => node.modernZoneId))].sort(numericSort),
    paths,
    nodes,
    nodeKeys,
  };
}
const modernCensus = {
  serverTruncRawRow: evaluateModernCensus('serverTrunc', 'raw'),
  webHalfEvenRawRow: evaluateModernCensus('webHalfEven', 'raw'),
  webHalfEvenReverseRow: evaluateModernCensus('webHalfEven', 'reverse'),
  serverTruncReverseRow: evaluateModernCensus('serverTrunc', 'reverse'),
};
assertJsonEqual(
  'census.modern.modeCounts',
  Object.fromEntries(
    Object.entries(modernCensus).map(([key, value]) => [
      key,
      { nodes: value.nodeCount, paths: value.pathCount, zones: value.zones },
    ]),
  ),
  {
    serverTruncRawRow: { nodes: 43, paths: 8, zones: [399, 599] },
    webHalfEvenRawRow: { nodes: 43, paths: 8, zones: [399, 599] },
    webHalfEvenReverseRow: { nodes: 36, paths: 7, zones: [199, 399] },
    serverTruncReverseRow: { nodes: 36, paths: 7, zones: [199, 399] },
  },
);
assertEqual(
  'census.modern.rawFormulaSetsEqual',
  sameSet(
    modernCensus.serverTruncRawRow.nodeKeys,
    modernCensus.webHalfEvenRawRow.nodeKeys,
  ),
  true,
);
assertEqual(
  'census.modern.reverseFormulaSetsEqual',
  sameSet(
    modernCensus.serverTruncReverseRow.nodeKeys,
    modernCensus.webHalfEvenReverseRow.nodeKeys,
  ),
  true,
);
const modernReverseExtraKeys = [
  ...modernCensus.serverTruncReverseRow.nodeKeys,
]
  .filter((key) => !censusModes.serverTruncReverseRow.nodeKeys.has(key))
  .sort();
assertJsonEqual('census.modern.reverseExtraKeys', modernReverseExtraKeys, [
  '131:1310018:1',
  '131:1310018:2',
  '131:1310018:3',
  '321:3210000:1',
  '321:3210000:2',
  '321:3210000:3',
  '321:3210001:1',
  '321:3210001:2',
  '321:3210001:3',
  '321:3210001:4',
  '321:3210001:5',
  '321:3210001:6',
  '321:3210001:7',
  '321:3210001:8',
]);
assertEqual('census.modern.reverseExtraCount', modernReverseExtraKeys.length, 14);
assertEqual(
  'census.modern.authoritativeReverseSubset',
  [...censusModes.serverTruncReverseRow.nodeKeys].every((key) => (
    modernCensus.serverTruncReverseRow.nodeKeys.has(key)
  )),
  true,
);
assertEqual('census.tinfo.131.waterCells', tinfoStatsByZone['131'].waterCells, 0);
assertEqual('census.tinfo.321.waterCells', tinfoStatsByZone['321'].waterCells, 0);

let modernDriftCompared = 0;
let modernDriftAnyAxis = 0;
for (const [key, assignment] of modernAssignmentByKey.entries()) {
  const modernNode = modernNodeByKey.get(key);
  if (!modernNode) continue;
  const modern = modernWorldZones.find(
    (entry) => entry.modernZoneId === assignment,
  );
  const { xRes, yRes } = modern.tinfo;
  const { bounds } = modern;
  const { node } = modernNode;
  const sx = serverTileIndex(bounds, node.x, bounds.minX, xRes, bounds.width);
  const sy = serverTileIndex(bounds, node.y, bounds.minY, yRes, bounds.height);
  const wx = webTileIndex(bounds, node.x, bounds.minX, xRes, bounds.width);
  const wy = webTileIndex(bounds, node.y, bounds.minY, yRes, bounds.height);
  modernDriftCompared += 1;
  if (sx !== wx || sy !== wy) modernDriftAnyAxis += 1;
}
assertEqual('census.modern.driftCompared', modernDriftCompared, 1_603);
assertEqual('census.modern.driftAnyAxis', modernDriftAnyAxis, 1_147);

const e116SourceText = sourceTexts.get(
  'gayax-web/scripts/verify-e116-world-runtime.mjs',
);
const e116ElsePos = e116SourceText.indexOf(
  "const e103ReverseRowRecomputation = evaluatePatrolWater('e103ReverseRow');",
);
check(
  'census.e116LabelCorrection.evidence',
  e116ElsePos > 0
    && e116SourceText.includes('ix = roundHalfEven((localX * xRes) / bounds.width)')
    && e116SourceText.includes("e103ReverseRowRecomputation = evaluatePatrolWater('e103ReverseRow')")
    && e116Contract.patrolWaterCensus.e103ReverseRowRecomputation.semantics.includes(
      'Web half-even',
    ),
  'E116 labels reverse-row branch e103ReverseRow but executes Web roundHalfEven',
);
const e94ServiceNodeKeys = e94Census.serviceWaterCensus.paths
  .flatMap((entry) => entry.waterNodes)
  .map((node) => `${node.zoneId}:${node.patrolPathId}:${node.serial}`)
  .sort();
const e94WebNodeKeys = e94Census.currentWebWaterBaseline.paths
  .flatMap((entry) => entry.waterNodes)
  .map((node) => `${node.zoneId}:${node.patrolPathId}:${node.serial}`)
  .sort();
assertJsonEqual(
  'census.e94.serviceKeys',
  e94ServiceNodeKeys,
  [...censusModes.serverTruncRawRow.nodeKeys].sort(),
);
assertJsonEqual(
  'census.e94.webKeys',
  e94WebNodeKeys,
  [...censusModes.serverTruncReverseRow.nodeKeys].sort(),
);

// ---------------------------------------------------------------------------
// Output documents and exact-set manifest
// ---------------------------------------------------------------------------

const constants = {
  worldScale: 1 / 20,
  webglConversion: WATER_WEBGL_CONVERSION,
  serverTileFormula:
    'trunc(0.5 + ((coord - 3.90625 - zone_min) * ti_res) / zone_size)',
  webTileFormula:
    'roundHalfEven(((coord - zone_min) * ti_res) / zone_size)',
  memoryRowFormula: 'memoryRow = ti_yres - 1 - fileRow; raw file access uses fileRow = ti_yres - 1 - tileY',
  waterPredicate: '(rawByte & 7) === 5',
  forbidPredicate: 'rawByte & 0x80 or dynamicBlockerCount >= 2; out-of-grid true',
  familyRule: 'floor(ZoneID / 100) selects water NIF family 1..5',
};

const waterAssetsDocument = {
  schema: 'gayax.e133.water-assets-recomputed.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  staticOnly: true,
  runtimeClaim: false,
  sourcePolicy: {
    canonical: [
      INPUT_SPECS.waterGrs.logicalPath,
      INPUT_SPECS.waterPngGrs.logicalPath,
      INPUT_SPECS.waterDdsGrs.logicalPath,
    ],
    archiveRole: 'cross-check and placement boundary only',
    redecodedWithoutExtraction: true,
  },
  packages: PACKAGE_SPECS.map((spec) => {
    const entry = packageAnalysis[spec.key];
    return {
      key: entry.key,
      path: entry.path,
      bytes: entry.bytes,
      sha256: entry.sha256,
      version: entry.version,
      dataLength: entry.dataLength,
      directoryOffset: entry.directoryOffset,
      dataOffset: entry.dataOffset,
      root: entry.root,
      rootHashHex: entry.rootHashHex,
      entryCount: entry.entryCount,
      entries: entry.entries,
    };
  }),
  nifSummary: {
    ...totals,
    unresolvedTypeCounts,
    textureSlotsTotal: totals.baseSlots + totals.detailSlots,
    pngCount: textureRecords.length,
    ddsCount: textureRecords.length,
    uniquePngHashes: pngUniqueHashes,
    uniqueDdsHashes: ddsUniqueHashes,
    textureBytes: textureRecords.reduce((sum, entry) => sum + entry.png.bytes, 0),
    ddsBytes: textureRecords.reduce((sum, entry) => sum + entry.dds.bytes, 0),
    nifBytes: nifAnalyses.reduce((sum, entry) => sum + entry.bytes, 0),
    materialBlockNameCounts,
    shapeMaterialNameCounts,
    alphaShapeProfiles: alphaValueCounts,
    noAlphaShapes: noAlphaShapeList,
  },
  nifs: nifAnalyses,
  textures: textureRecords,
  uvProfiles,
  keyframeControllers: keyframeControllersDetailed,
  morphControllers: morphControllersDetailed,
  particleSystems: particleSystemsDetailed,
  placement: {
    context: {
      status: placementContext.status,
      legacyZoneCount: placementContext.legacyZones.length,
      modernZoneCount: placementContext.modernZones.length,
      missingModernZoneIds: placementContext.missingModernZoneIds,
    },
    families: placementPlan.families.map((family) => ({
      loaderFamily: family.loaderFamily,
      nifIds: family.nifIds,
      clientBranchCondition: family.clientBranchCondition,
    })),
    modernZones: placementPlan.modernZones.map((zone) => ({
      modernZoneId: zone.modernZoneId,
      modernZoneName: zone.modernZoneName,
      expectedLegacyZoneIds: zone.expectedLegacyZoneIds,
      loaderFamily: zone.loaderFamily,
      evidenceGrade: zone.evidenceGrade,
      requiresDynamicVerification: zone.requiresDynamicVerification,
      nifIds: zone.nifIds,
    })),
    geometryAudit: modernZoneGeometry,
    totalModernReferences: 35,
    uniqueArchivedNifs: 27,
    runtimeIntegration: placementPlan.runtimeIntegration,
    runtimeBoundary: placementPlan.runtimeBoundary,
    coordinateSystem: placementPlan.coordinateSystem,
  },
  archiveCrossCheck: {
    summaryMatches: archivedSummaryMatches,
    rootNamesMatch: archivedRootNamesMatch,
    entryCountsMatch: archivedEntryCountsMatch,
    packageHashesMatch: archivedPackageHashesMatch,
    packageEntriesMatch: archivedPackageEntriesMatch,
    nifHashesMatch: archivedNifHashesMatch,
    textureHashesMatch: archivedTextureHashesMatch,
  },
  limitations: [
    'NiParticleSystemController and NiParticleGrowFade remain unparsed by the generic NIF reader; bidirectional references are proven statically, but emission, lifetime, velocity and fade evaluation are not observed.',
    'NiKeyframeData blocks are independently decoded as static; NiGeomMorpherController and NiMorphData are decoded but runtime morph evaluation remains unimplemented.',
    'Original-client north/south axis sign and runtime water depth/collision/swimming/oxygen/speed penalties remain C/D grade unobserved.',
    'Zone 410 family-4 loading is a C-grade floor(ZoneID/100) candidate with 8/8 geometries outside its bounds; 299 has two partial-outside geometries.',
  ],
};

const runtimeContractDocument = {
  schema: 'gayax.e133.water-runtime-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  staticOnly: true,
  runtimeClaim: false,
  nativeServer: {
    input: inputArtifacts.vmdkDescriptor,
    vmdk: vmdkSourceSummary,
    directory: {
      path: rawTerrainVmdkRoot,
      inode: rawDirectoryFile.inode,
      inodeSize: rawDirectoryFile.inodeSize,
      bytes: rawDirectoryFile.buffer.length,
      entryCount: rawDirectoryEntries.length,
      terrainEntryCount: rawTerrainEntries.length,
      heightEntryCount: rawHeightEntries.length,
      tinfoEntryCount: rawTinfoEntries.length,
      nonTerrainEntryCount:
        rawDirectoryEntries.length - rawTerrainEntries.length,
    },
    zoned: {
      path: `${rawTerrainVmdkRoot}/zoned`,
      inode: zonedExtracted.inode,
      inodeSize: zonedExtracted.inodeSize,
      bytes: zonedBuffer.length,
      sha256: sha256(zonedBuffer),
      blockPointerCount: zonedExtracted.blockPointers.length,
      blockPointers: [...zonedExtracted.blockPointers],
    },
    elf: {
      sections: sectionSummary,
      symbolCount: zonedElf.symbolCount,
      functions: elfFunctions,
      hasTinfoImmediateSites,
      constants: floatConstants,
      negativeEvidence: {
        pattern: semanticNegativePattern.source,
        symbolMatches: semanticNegativeSymbols,
        stringMatches: semanticNegativeStrings,
        waterSymbols,
        waterSymbolInterpretation:
          'only is_spawn_in_water/is_point_in_water are spatial predicates; the other 11 water symbols are spell/class names and do not establish swimming, oxygen, drowning or water collision',
      },
    },
    tinfoLifecycle: nativeLifecycle,
    waterPredicateContract: {
      formula: constants.waterPredicate,
      noZRead: true,
      hasTinfoFalseReturnsFalse: true,
      outOfGridRawByte: 'get_tinfo returns 0x80; low three bits are 0, so water selection is false',
      forbidIndependent: true,
      zResolutionImpact:
        'water predicate only causes NPC/pet/path Z resolution to skip heightmap and fall back to source/stored Z; no movement-speed, damage, oxygen, drowning or collision symbols were found',
    },
  },
  tinfo: {
    count: tinfoFiles.length,
    totalBytes: tinfoTotalBytes,
    aggregateSha256: tinfoAggregateSha256,
    aggregateRule: 'sorted fileName + NUL byte + file bytes, SHA-256',
    ids: tinfoIds,
    missingIds: [120, 220, 320, 520],
    files: tinfoFiles,
    statsByZone: tinfoStatsByZone,
    frozenDirectory: {
      path: 'gayax-web/imports/gayax-server/zoned',
      entries: frozenZonedFiles.length,
      heightCount: frozenHeightFiles.length,
      tinfoCount: frozenTinfoFiles.length,
      tinfoMismatches: frozenTinfoMismatches,
    },
    priorCrossChecks: {
      e103InventoryMatches,
      e110LifecycleMatches,
      e116TinfoFilesMatch,
    },
  },
  webRuntime: {
    sources: Object.fromEntries(
      Object.entries(runtimeSourceFiles).map(([key, relativePath]) => [
        key,
        runtimeSources[key],
      ]),
    ),
    contractChecks: runtimeContractChecks,
    derived: {
      httpExposed,
      worldPayloadWired,
      rendererWired,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: 27,
    },
    runtimeIntegration: placementPlan.runtimeIntegration,
    expectedApiRoutes: [
      '/api/water-assets/manifest',
      '/api/water-assets/zones/:zoneId',
      '/api/water-assets/scenes/:nifId.json',
      '/api/water-assets/nifs/:nifId.nif',
      '/api/water-assets/textures/:fileName',
    ],
    assetVisibility,
    dataArchiveWaterHits,
    clientBinaryPathCensus,
    priorQaCrossCheck: {
      flagsMatchCurrentRecompute: true,
      runtimeVisibleCount: waterWorldQa.runtimeVisibility.runtimeVisibleCount,
      blockerCount: waterWorldQa.summary.runtimeBlockerCount,
      note:
        'Prior QA source file hashes are historical; current runtime snapshots are recorded separately in workspaceInputs.',
    },
  },
  nativeClientLoaderBoundary: {
    familyRule: constants.familyRule,
    sourceEvidence: [
      'W007A static client floor(ZoneID / 100) family branch',
      'W007B runtime semantics report',
      'E103/E116 zone-loader/water census contracts',
    ],
    zoneRecordsInClientBinary: {
      nifPaths: 27,
      packedPattern: '/zone/water/wNNN.nif',
      loosePattern: 'Data/zone/wNNN.nif',
      eachPatternOccursOnce: true,
    },
    unknownRuntimeBehaviors: [
      'north/south axis sign in original client',
      'camera transparency ordering',
      'water collision and swim/drown/oxygen behavior',
      'server-side water entity ownership and synchronization',
      'Zone 410 membership and 299 clipping behavior',
      'runtime evaluation of particle and morph controllers',
    ],
  },
  residualBoundary: {
    staticSubgatesClosedByE133: true,
    runtimeClosed: false,
    w019R06Status: 'open',
  },
};

const censusDocument = {
  schema: 'gayax.e133.water-census-reconciled.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  staticOnly: true,
  runtimeClaim: false,
  constants,
  population: {
    referenceRows: [...patrolReferenceCounts.values()].reduce(
      (sum, count) => sum + count,
      0,
    ),
    referencedPaths: referencedPatrolPaths.length,
    referencedNodes: referencedPatrolPaths.reduce(
      (sum, entry) => sum + entry.patrolPath.nodes.length,
      0,
    ),
    referencedZoneBuckets: Object.fromEntries(
      [...referencedZoneBuckets.entries()].sort(([a], [b]) => a - b),
    ),
  },
  authoritativeActiveZoneCensus: {
    source:
      'gayax-content.json zoneData + gayax-patrol-nodes.json + canonical VMDK tinfoNNN.raw',
    modes: Object.fromEntries(
      Object.entries(censusModes).map(([key, mode]) => [
        key,
        {
          semantics: mode.semantics,
          nodeCount: mode.nodeCount,
          pathCount: mode.pathCount,
          zones: mode.zones,
          zoneBuckets: mode.zoneBuckets,
          paths: mode.paths,
          waterNodeKeys: [...mode.nodeKeys].sort(),
          nodes: mode.nodes,
        },
      ]),
    ),
    comparisons: {
      rawFormulaSetsEqual: true,
      reverseFormulaSetsEqual: true,
      rawVsReverseSharedNodes: 0,
      serverRawMatchesE94Service: true,
      serverReverseMatchesE94Web: true,
      serverReverseMatchesE116Archived: true,
      serverReverseMatchesWebReverse: true,
      formulaDrift: drift,
      classificationDrift: {
        rawNodeCountDelta: 0,
        reverseNodeCountDelta: 0,
        note:
          'E103 server trunc and Web roundHalfEven differ at raw indices/bytes but produce identical water node sets on this 1,609-node population.',
      },
    },
    authoritativeConclusion:
      'Canonical E103 server trunc(...) + fileRow = ti_yres - 1 - iy and Web roundHalfEven + reverse row both yield 22 nodes / 4 paths across zones [199,399], with identical node key sets. Direct raw-row indexing yields 43/8 and is invalid.',
    e116SemanticCorrection: {
      numericConclusionUnchanged: sameSet(
        censusModes.serverTruncReverseRow.nodeKeys,
        e116ReverseKeys,
      ),
      authoritativeServerBranchYields22of4:
        censusModes.serverTruncReverseRow.nodeCount === 22
        && censusModes.serverTruncReverseRow.pathCount === 4,
      e116MislabelledBranchImplementation: 'roundHalfEven',
      e116ReverseElseUsesRoundHalfEven,
      explanation:
        'E116 names its reverse-row branch e103ReverseRow but its code and output use Web roundHalfEven. E133 independently computes server trunc(0.5 + ...) and Web roundHalfEven separately, with raw and reverse rows; server trunc + reverse row remains 22/4 and matches E116/Web node-by-node.',
    },
  },
  modernCompositeCounterfactual: {
    warning:
      'Assignment by modern worldBounds is a separate composite-zone counterfactual and must not replace the authoritative legacy-zone server sampling.',
    mappedNodes: 1_603,
    unmappedNodes: modernUnmappedNodeCount,
    unmappedNodeKeys: modernUnmappedKeys.sort(),
    nodeBuckets: modernNodeBuckets,
    modes: Object.fromEntries(
      Object.entries(modernCensus).map(([key, mode]) => [
        key,
        {
          semantics: mode.semantics,
          nodeCount: mode.nodeCount,
          pathCount: mode.pathCount,
          zones: mode.zones,
          waterNodeKeys: [...mode.nodeKeys].sort(),
          nodes: mode.nodes,
        },
      ]),
    ),
    reverseComparedWithAuthoritative: {
      extraNodeCount: modernReverseExtraKeys.length,
      extraNodeKeys: modernReverseExtraKeys,
      missingAuthoritativeNodeCount: 0,
      coordinateDriftCompared: modernDriftCompared,
      coordinateDriftAnyAxis: modernDriftAnyAxis,
      sourceZoneTinfoWaterCells: {
        131: tinfoStatsByZone['131'].waterCells,
        321: tinfoStatsByZone['321'].waterCells,
      },
      interpretation:
        'Modern composite tinfo classifies 14 additional nodes from legacy zones 131/321 as water although their own active-zone tinfo files contain zero water cells. These 14 nodes are an identity risk for per-modern-zone lookup, not a correction to 22/4.',
    },
  },
  sourceAnchors: {
    terrainHalfEven: sourceAnchors.terrainHalfEven,
    terrainTileIndex: sourceAnchors.terrainTileIndex,
    mobWaterPoint: sourceAnchors.mobWaterPoint,
    mobReverseRow: sourceAnchors.mobReverseRow,
    e103ServerConstants: sourceAnchors.e103ServerConstants,
    e116EvaluateCensus: sourceAnchors.e116EvaluateCensus,
    e116ReverseName: sourceAnchors.e116ReverseName,
  },
  e94CrossCheck: {
    serviceNodeKeys: e94ServiceNodeKeys,
    webNodeKeys: e94WebNodeKeys,
    serviceMatch: true,
    webMatch: true,
  },
  disposition: {
    runtimeClaimed: false,
    w019R06StaysOpen: true,
  },
};

const closureMatrix = [
  {
    id: 'E133-S01',
    residualId: 'W019-R06',
    subgate: 'canonical-27-nif-and-resource-boundary-recomputed',
    status: 'static-subgate-closed',
    grade: 'A/B-static',
    evidence:
      'Three canonical GRS packages re-decoded; 27 NIFs, 38 PNG/DDS pairs, 229 shapes, UV/keyframe/morph/particle contracts and placement bounds independently recomputed.',
    doesNotChangeW019OpenStatus: true,
    ledgerStatusEffect: 'none',
  },
  {
    id: 'E133-S02',
    residualId: 'W019-R06',
    subgate: 'server-tinfo-and-original-water-semantics',
    status: 'static-subgate-closed',
    grade: 'A-static',
    evidence:
      'Sparse VMDK 51 tinfo files and ELF32 zoned symbols/callers independently recomputed; low-three-bit water predicate, row reversal, forbid separation and absence of swim/drown/oxygen/water-collision symbols established.',
    doesNotChangeW019OpenStatus: true,
    ledgerStatusEffect: 'none',
  },
  {
    id: 'E133-S03',
    residualId: 'W019-R06',
    subgate: 'runtime-wiring-gap-confirmed',
    status: 'static-gap-closed-runtime-unwired',
    grade: 'A-static-source',
    evidence:
      'Seven runtime source contract checks are false; 27/27 NIFs remain blocked by HTTP, world payload, renderer/fetch and realtime-water gates; all four runtimeIntegration flags stay false.',
    doesNotChangeW019OpenStatus: true,
    ledgerStatusEffect: 'none',
  },
  {
    id: 'E133-S04',
    residualId: 'W019-R06',
    subgate: '43-8-to-22-4-census-reconciled',
    status: 'static-census-reconciled-runtime-open',
    grade: 'A/B-static',
    evidence:
      'Four-method matrix resolves authoritative server trunc + reverse row to 22/4, matching Web half-even + reverse row and E116 node sets; raw-row 43/8 is invalid. Modern composite lookup 36/7 is isolated as a counterfactual identity risk.',
    doesNotChangeW019OpenStatus: true,
    ledgerStatusEffect: 'none',
  },
  {
    id: 'E133-S05',
    residualId: 'W019-R06',
    subgate: 'runtime-implementation-contract-defined',
    status: 'contract-ready-owner-unassigned',
    grade: 'B-contract',
    evidence:
      'Renderer/HTTP payload, collision/swimming/oxygen, north-south orientation, server entities, modern-zone clipping and particle/morph evaluation are explicitly enumerated as open runtime work.',
    doesNotChangeW019OpenStatus: true,
    ledgerStatusEffect: 'none',
  },
];

const residuals = [
  {
    id: 'E133-C01',
    area: 'water-http-world-renderer-wiring',
    status: 'open-runtime-unwired',
    owner: 'unassigned',
    detail:
      'No /api/water-assets route, water-assets import, world payload field, client fetch or renderer draw path exists; current runtime sees 0/27 NIFs.',
    acceptance:
      'Add explicit whitelist HTTP routes, publicWorld water placement/scene payload, renderer decode/upload/draw with dual UV/alpha, and visible-count diagnostics.',
  },
  {
    id: 'E133-C02',
    area: 'swimming-collision-depth-and-speed',
    status: 'open-runtime-semantics',
    owner: 'unassigned',
    detail:
      'Static binary evidence proves only spatial water query functions and forbid separation; no swimming, drowning, oxygen, depth, water collision or movement-speed penalty symbols are present.',
    acceptance:
      'Back runtime behavior by live original-client/server observation or an explicitly labeled Web adaptation contract; never claim the current water predicate already implements swimming.',
  },
  {
    id: 'E133-C03',
    area: 'original-axis-and-renderer-ordering',
    status: 'open-dynamic-observation',
    owner: 'unassigned',
    detail:
      'Original north/south axis sign, camera transparency ordering, refraction/reflection and exact waterfall blending remain unobserved.',
    acceptance:
      'Record canonical orientation and visual parity with live original-client captures or a reproducible dynamic fixture.',
  },
  {
    id: 'E133-C04',
    area: 'server-water-entities-and-zone-ownership',
    status: 'open-runtime-design',
    owner: 'unassigned',
    detail:
      'No server water entity exists in archived tables; Zone 410 family-4 candidate and 299 partial-outside geometry need definitive runtime policy, and indoor/combined-zone ownership is unresolved.',
    acceptance:
      'Define server/client ownership, clipping or explicit extension policy, and test 199/299/399/410/499/599 transitions without duplicating or dropping surfaces.',
  },
  {
    id: 'E133-C05',
    area: 'particle-morph-runtime-evaluation',
    status: 'open-runtime-evaluation',
    owner: 'unassigned',
    detail:
      'Ten GrowFade/controller pairs are statically linked and one six-target morph is fully decoded, but generic NIF parsing and runtime evaluation are not implemented.',
    acceptance:
      'Implement or explicitly scope particle emission/lifecycle and morph evaluation, then verify frame behavior and resource cost.',
  },
  {
    id: 'E133-C06',
    area: 'tinfo-reload-hazards-and-dynamic-proof',
    status: 'open-runtime-proof',
    owner: 'unassigned',
    detail:
      'E110 static failure-state hazards remain runtime-observed=false; E116 historical logs are not current live proof.',
    acceptance:
      'Exercise failed reload/free paths in a controlled runtime harness and record behavior without modifying canonical assets.',
  },
];

const implementationRequirements = [
  {
    residualId: 'W019-R06',
    phase: 'runtime-render-and-http',
    requirement:
      'Wire only archived canonical 27 NIFs / 38 PNG pairs / five family loader; expose fixed manifest, zone, scene, NIF and texture routes; preserve family load-all boundary and explicit 410/299 clipping decision.',
    acceptance:
      'Static route/payload/renderer checks turn true; 27/27 NIFs report visible diagnostics; no synthetic water asset or 43/8 raw-row sample is introduced.',
  },
  {
    residualId: 'W019-R06',
    phase: 'runtime-semantics',
    requirement:
      'Implement collision/swimming/oxygen/depth/movement policy as a separately evidenced layer; keep tinfo low-three-bit water predicate separate from bit7 and dynamic blockers.',
    acceptance:
      'Behavior matrix is tied to observed original runtime or explicitly labeled Web adaptation and tested with in-water/out-of-water, missing tinfo, and forbid cases.',
  },
  {
    residualId: 'W019-R06',
    phase: 'server-and-zone-ownership',
    requirement:
      'Define whether water is presentation-only or synchronized server entities; resolve 410 family-4 membership, 299 partial-outside surfaces, indoor scenes and transition cleanup.',
    acceptance:
      'Server/client contract, lifecycle, ownership and transition tests are recorded with live or replay evidence.',
  },
  {
    residualId: 'W019-R06',
    phase: 'animation-and-lifecycle',
    requirement:
      'Scope NiParticleSystemController/NiParticleGrowFade and w201 morph/UV chain before or alongside wiring; preserve UV clamp/loop evidence and material alpha settings.',
    acceptance:
      'Frame-level particle/morph/UV evaluation or an explicit non-evaluation product decision is recorded; static controller links remain traceable.',
  },
];

const w019R06 = w019Audit.residualLedger.find(
  (entry) => entry.id === 'W019-R06',
);
assertEqual('w019.r06.found', Boolean(w019R06), true);
assertEqual('w019.r06.status', w019R06.status, 'open');
assertEqual('w019.r06.archivedNifs', w019R06.evidence.archivedNifs, 27);
assertJsonEqual(
  'w019.r06.runtimeIntegration',
  w019R06.evidence.runtimeIntegration,
  placementPlan.runtimeIntegration,
);
assertEqual(
  'w019.r06.auditOverallNotPassed',
  w019Audit.overallFidelityPassed,
  false,
);
assertEqual(
  'implementation.closureMatrixLength',
  closureMatrix.length,
  5,
);
check(
  'implementation.closureMatrixStaticOnly',
  closureMatrix.every((entry) => (
    entry.ledgerStatusEffect === 'none'
    && entry.doesNotChangeW019OpenStatus === true
  )),
  'all closure rows preserve W019 open status',
);

const implementationContractDocument = {
  schema: 'gayax.e133.water-gap-implementation-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  ledgerObservation: {
    residualId: 'W019-R06',
    area: w019R06.area,
    status: w019R06.status,
    detail: w019R06.detail,
    evidence: w019R06.evidence,
    observedW019OverallFidelityPassed: w019Audit.overallFidelityPassed,
    modifiedByE133: false,
    ledgerStatusEffect: 'none',
    doesNotChangeW019OpenStatus: true,
  },
  closureMatrix,
  residuals,
  implementationRequirements,
  runtimeDecisionBoundary: {
    taskOwnership: 'unassigned',
    runtimeWorkClaimed: false,
    staticRootCauseClosed: true,
    runtimeProofRequired: true,
  },
  provenance: {
    generatedBy: scriptRelativePath,
    canonicalInputs: [
      'Red Hat Linux.vmdk:/game/newworld/zoned',
      'Resource/Zone/water.grs',
      'Resource/Zone/water_png.grs',
      'Resource/Zone/water_dds.grs',
      'gayax.bin water path literals',
      'gayax-content.json / gayax-patrol-nodes.json / gayax-client-map.json',
    ],
    priorArtifactsUsedForCrossCheckOnly: [
      'E94 patrol-water-census.json',
      'E103 tinfo-water-contract.json',
      'E110 tinfo-contract.json',
      'E116 dynamic-type4-water-contract.json',
      'W019 map-fidelity-audit.json',
      'water-world-qa-report.json',
    ],
    generationOrder: [
      'read canonical assets and observed source snapshots',
      'recompute in memory',
      'cross-check prior artifacts',
      'emit exact-set JSON and manifest',
      'readback byte-for-byte',
    ],
    issuePolicy: 'Issue #88 registered by parent agent; verifier performs no GitHub operation',
  },
  readonlyBoundary: READONLY_BOUNDARY,
};

const findings = [
  {
    id: 'E133-F01',
    grade: 'A-static',
    title: '27 canonical water NIFs and 38 PNG/DDS pairs are complete and byte-recomputable',
    statement:
      'Direct double-XOR decoding of water.grs/water_png.grs/water_dds.grs yields 27 NIFs, 38 PNGs, 38 DDSs and closure of every NIF texture reference. Independent NIF recomputation matches 2,161 blocks, 2,089 parsed, 72 unresolved, 229 shapes and 90,726 triangles.',
  },
  {
    id: 'E133-F02',
    grade: 'A-static-source',
    title: 'Wired runtime surface count is zero',
    statement:
      'All seven source contract probes are false; 27/27 NIFs have four blockers each, and renderer/collision/swimming/serverWaterEntities all remain false. Client binary path literals do not constitute runtime wiring.',
  },
  {
    id: 'E133-F03',
    grade: 'A-static',
    title: 'Server tinfo and native water predicates are narrowly scoped',
    statement:
      'Canonical VMDK and ELF32 independently reproduce 51 tinfo files, row reversal, get_tinfo OOB 0x80, low-three-bit water test, forbid separation, seven call sites each for is_spawn_in_water/is_point_in_water, and zero swimming/drowning/oxygen/water-collision symbols or strings.',
  },
  {
    id: 'E133-F04',
    grade: 'A/B-static',
    title: '43/8 versus 22/4 is a row-indexing error, with an E116 attribution label correction',
    statement:
      'All four combinations were recomputed from canonical VMDK tinfo. Server trunc(0.5 + ...) + reverse row and Web roundHalfEven + reverse row both give the same 22/4 node set; raw-row gives 43/8 and shares zero nodes. E116 achieves the correct 22/4 number but its e103ReverseRow branch executes Web roundHalfEven rather than the server trunc formula.',
  },
  {
    id: 'E133-F05',
    grade: 'B-static',
    title: 'Modern composite zone lookup is a counterfactual identity risk',
    statement:
      'Mapping nodes by modern worldBounds yields 1,603 mapped nodes and a reverse-row census of 36/7, adding 14 nodes from legacy 131/321 whose own active-zone tinfo files have zero water cells. This must not replace authoritative legacy-zone sampling.',
  },
  {
    id: 'E133-F06',
    grade: 'A/B-static',
    title: 'Particle GrowFade and morph links are statically resolved, runtime evaluation remains open',
    statement:
      'Ten unparsed particle controllers and GrowFade blocks form verified bidirectional references; w201 morph 40 -> data 43 -> six 30-vertex targets is fully decoded. Emission/lifetime/morph evaluation remains unobserved.',
  },
  {
    id: 'E133-F07',
    grade: 'A-boundary',
    title: 'W019-R06 remains open',
    statement:
      'E133 closes static evidence sub-gates only; W019-R06 stays open with ledgerStatusEffect=none and doesNotChangeW019OpenStatus=true.',
  },
];

assertEqual('metadata.issue', ROUND.issue, 88);
check(
  'metadata.issuePolicy',
  implementationContractDocument.provenance.issuePolicy.includes('#88'),
  implementationContractDocument.provenance.issuePolicy,
);

const counts = {
  canonicalInputs: Object.keys(INPUT_SPECS).length,
  workspaceInputs: SOURCE_SNAPSHOT_PATHS.length,
  packages: PACKAGE_SPECS.length,
  nifs: expectedNifIds.length,
  pngs: textureRecords.length,
  ddss: textureRecords.length,
  blocks: totals.blocks,
  parsedBlocks: totals.parsedBlocks,
  unresolvedBlocks: totals.unresolved,
  shapes: totals.shapes,
  vertices: totals.vertices,
  triangles: totals.triangles,
  uvControllers: totals.uvControllers,
  keyframeControllers: totals.keyframeControllers,
  morphControllers: totals.morphControllers,
  particleSystems: totals.particleSystems,
  tinfoFiles: tinfoFiles.length,
  elfFunctions: elfFunctions.length,
  runtimeContractChecks: Object.keys(runtimeContractChecks).length,
  runtimeVisibleNifs: 0,
  runtimeBlockedNifs: 27,
  referencedPatrolPaths: referencedPatrolPaths.length,
  referencedPatrolNodes: 1_609,
  censusServerRawNodes: censusModes.serverTruncRawRow.nodeCount,
  censusServerReverseNodes: censusModes.serverTruncReverseRow.nodeCount,
  censusWebReverseNodes: censusModes.webHalfEvenReverseRow.nodeCount,
  modernCompositeReverseNodes: modernCensus.serverTruncReverseRow.nodeCount,
  w019OpenResiduals: closureMatrix.length,
};

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  uniqueIds: assertionIds.size,
};

const evidenceDocument = {
  schema: 'gayax.e133.water-runtime-gap-evidence.v1',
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
  w019R06StaysOpen: true,
  issuePolicy: 'Issue #88 registered by parent agent; verifier performs no GitHub operation',
  inputs: inputArtifacts,
  workspaceInputs: sourceSnapshots,
  sourceAnchors,
  counts,
  findings,
  residuals,
  implementationRequirements,
  closureMatrix,
  provenance: implementationContractDocument.provenance,
  readonlyBoundary: READONLY_BOUNDARY,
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

const waterAssetsText = stableJson(waterAssetsDocument);
const waterRuntimeContractText = stableJson(runtimeContractDocument);
const waterCensusText = stableJson(censusDocument);
const implementationContractText = stableJson(implementationContractDocument);
const evidenceText = stableJson(evidenceDocument);
const computedTexts = new Map([
  ['evidence.json', evidenceText],
  ['implementation-contract.json', implementationContractText],
  ['water-assets-recomputed.json', waterAssetsText],
  ['water-census-reconciled.json', waterCensusText],
  ['water-runtime-contract.json', waterRuntimeContractText],
]);

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptText = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: lineCount(scriptText),
  sha256: sha256(scriptBuffer),
};

const manifestDocument = {
  schema: 'gayax.e133.water-runtime-gap-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e133-water-runtime-gap-manifest',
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
  w019R06StaysOpen: true,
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
    waterAssetsRecomputed: manifestEntry(
      `${outputDirectoryRelative}/water-assets-recomputed.json`,
      waterAssetsText,
    ),
    waterCensusReconciled: manifestEntry(
      `${outputDirectoryRelative}/water-census-reconciled.json`,
      waterCensusText,
    ),
    waterRuntimeContract: manifestEntry(
      `${outputDirectoryRelative}/water-runtime-contract.json`,
      waterRuntimeContractText,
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

const textNames = [...computedTexts.keys()].sort();
if (
  textNames.length !== OUTPUT_NAMES.length
  || !textNames.every((name, index) => name === declaredOutputNames[index])
) {
  throw new Error(
    `output file set mismatch: ${JSON.stringify(
      { textNames, OUTPUT_NAMES },
      null,
      2,
    )}`,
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
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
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
  const missingExpectedEntries = OUTPUT_NAMES.filter(
    (name) => !entries.includes(name),
  );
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
  if (
    !afterWrite.exists
    || afterWrite.missingExpectedEntries.includes(fileName)
  ) {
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
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  w019R06StaysOpen: true,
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
