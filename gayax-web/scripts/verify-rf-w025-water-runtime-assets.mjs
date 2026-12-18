#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  WATER_CLIENT_UNITS_PER_WORLD_UNIT,
  WATER_NIF_IDS,
  WATER_RUNTIME_ASSETS_SCHEMA,
  WATER_RUNTIME_CENSUS_AUTHORITY,
  WATER_RUNTIME_DDS_FILE_NAMES,
  WATER_RUNTIME_MODERN_ZONE_IDS,
  WATER_RUNTIME_PACKAGE_IDENTITIES,
  WATER_RUNTIME_PNG_FILE_NAMES,
  WATER_RUNTIME_RESIDUALS,
  WATER_RUNTIME_ROUTES,
  WATER_RUNTIME_RUNTIME_BLOCKERS,
  WATER_WEBGL_CONVERSION,
  WATER_WORLD_SCALE,
  assertAuthoritativeWaterCensus,
  classifyWaterCensusCandidate,
  convertNifToWebgl,
  createWaterRuntimeAssetCatalog,
  createWaterRuntimeAssetsAdapter,
} from '../src/water-runtime-assets.js';
import {
  getWaterNif,
  getWaterScene,
  getWaterSourceDds,
  getWaterSourcePng,
  getWaterTexture,
} from '../src/water-assets.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const WATER_RUNTIME_CONTRACT_SCHEMA =
  'gayax-rf-w025-water-runtime-assets-contract-v1';
export const WATER_RUNTIME_RESIDUALS_SCHEMA =
  'gayax-rf-w025-water-runtime-residuals-v1';
export const WATER_RUNTIME_MANIFEST_SCHEMA =
  'gayax-rf-w025-water-runtime-assets-manifest-v1';
export const WATER_RUNTIME_TASK = 'RF-W025';
export const WATER_RUNTIME_ISSUE = 93;
export const WATER_RUNTIME_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const WATER_RUNTIME_STATUS =
  'read-only-adapter-static-verified-runtime-open';
export const WATER_RUNTIME_CONTRACT_NAME =
  'water-runtime-assets-contract.json';
export const WATER_RUNTIME_RESIDUALS_NAME = 'residuals.json';
export const WATER_RUNTIME_MANIFEST_NAME = 'manifest.json';
export const WATER_RUNTIME_ARTIFACT_NAMES = Object.freeze([
  WATER_RUNTIME_MANIFEST_NAME,
  WATER_RUNTIME_RESIDUALS_NAME,
  WATER_RUNTIME_CONTRACT_NAME,
]);
export const WATER_RUNTIME_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'forward-rf-w025-water-runtime-assets',
);

const VERIFIER_RELATIVE_PATH =
  'gayax-web/scripts/verify-rf-w025-water-runtime-assets.mjs';
const MODULE_RELATIVE_PATH = 'gayax-web/src/water-runtime-assets.js';
const TEST_RELATIVE_PATH = 'gayax-web/test/water-runtime-assets.test.js';

const EVIDENCE_REPORTS = Object.freeze({
  E94:
    'Gayax逆向知识库/06-分析轮次/2026-12-18-42-RR-07-U09-E94-动态对象门机关LinkMob与事件队列逆向.md',
  E103:
    'Gayax逆向知识库/06-分析轮次/2026-12-18-52-RR-06-U09-RR-07-U08-E103-Zone599时序tinfo与水面合同逆向.md',
  E116:
    'Gayax逆向知识库/06-分析轮次/2026-12-18-64-RR-06-RR-07-E116-地图传送重连动态对象type4与水体运行态.md',
  E133:
    'Gayax逆向知识库/06-分析轮次/2026-12-19-88-RR-06-RR-07-E133-W019-R06-水体运行态与原版资源边界静态闭环.md',
});

const REFERENCE_ARTIFACTS = Object.freeze({
  e94WaterCensus:
    'gayax-web/output/reverse-e94-dynamic-scene-doors/patrol-water-census.json',
  e116WaterContract:
    'gayax-web/output/reverse-e116-world-runtime/dynamic-type4-water-contract.json',
  e133WaterCensus:
    'gayax-web/output/reverse-e133-water-runtime-gap/water-census-reconciled.json',
  e133ImplementationContract:
    'gayax-web/output/reverse-e133-water-runtime-gap/implementation-contract.json',
});

const RUNTIME_SOURCE_PATHS = Object.freeze({
  server: 'gayax-web/src/server.js',
  worlds: 'gayax-web/src/worlds.js',
  renderer: 'gayax-web/public/world-renderer.js',
  gameApp: 'gayax-web/public/game-app.js',
  realtime: 'gayax-web/src/realtime.js',
});

const EXPECTED_API_ROUTES = Object.freeze([
  '/api/water-assets/manifest',
  '/api/water-assets/zones/:zoneId',
  '/api/water-assets/scenes/:nifId.json',
  '/api/water-assets/nifs/:nifId.nif',
  '/api/water-assets/textures/:fileName',
]);

const RUNTIME_PROBE_PATTERNS = Object.freeze({
  serverRoute: /\/api\/water-assets(?:\/|['"`])|waterAssetSummary\s*\(/u,
  serverImport: /from\s+['"][^'"]*water-assets\.js['"]/u,
  worldPayload: /(?:waterScene|waterZone|waterAssets|waterPlacement|waterBodies)\s*:/u,
  worldImport: /from\s+['"][^'"]*water-(?:assets|placement)\.js['"]/u,
  rendererApi: /\/api\/water-assets|waterScene|waterPlacement|waterMesh|waterProgram|waterMaterial|drawWater|renderWater/iu,
  clientFetch: /\/api\/water-assets|waterScene|waterPlacement|waterAssets/u,
  realtimeWater: /waterBodies|waterEntities|waterHeight|swimming/iu,
});

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function canonicalize(value) {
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

function stableJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function jsonValue(value) {
  if (value === undefined) return null;
  return JSON.parse(JSON.stringify(value));
}

function lineCount(text) {
  if (text.length === 0) return 0;
  return text.split('\n').length;
}

function readRepoFile(logicalPath) {
  return fs.readFileSync(path.join(repoRoot, logicalPath));
}

function readRepoJson(logicalPath) {
  return JSON.parse(readRepoFile(logicalPath).toString('utf8'));
}

function fileIdentity(logicalPath, { text = true } = {}) {
  const buffer = readRepoFile(logicalPath);
  return {
    logicalPath,
    bytes: buffer.length,
    lines: text ? lineCount(buffer.toString('utf8')) : null,
    sha256: sha256(buffer),
  };
}

function createRecorder() {
  const assertions = [];
  return {
    add(id, actual, expected) {
      const normalizedActual = jsonValue(actual);
      const normalizedExpected = jsonValue(expected);
      assertions.push({
        id,
        passed: isDeepStrictEqual(normalizedActual, normalizedExpected),
        actual: normalizedActual,
        expected: normalizedExpected,
      });
    },
    list() {
      return assertions;
    },
  };
}

function roundHalfEven(value) {
  const lower = Math.floor(value);
  const fraction = value - lower;
  if (fraction < 0.5) return lower;
  if (fraction > 0.5) return lower + 1;
  return lower % 2 === 0 ? lower : lower + 1;
}

function numericSort(left, right) {
  return Number(left) - Number(right);
}

function sameSet(left, right) {
  const leftSet = left instanceof Set ? left : new Set(left);
  const rightSet = right instanceof Set ? right : new Set(right);
  return (
    leftSet.size === rightSet.size
    && [...leftSet].every((value) => rightSet.has(value))
  );
}

function intersectionCount(left, right) {
  const leftSet = left instanceof Set ? left : new Set(left);
  const rightSet = right instanceof Set ? right : new Set(right);
  return [...leftSet].filter((value) => rightSet.has(value)).length;
}

function serverTileIndex(coordinate, minimum, resolution, size) {
  return Math.trunc(
    0.5 + ((coordinate - 3.90625 - minimum) * resolution) / size,
  );
}

function webTileIndex(coordinate, minimum, resolution, size) {
  return roundHalfEven(((coordinate - minimum) * resolution) / size);
}

function pathDetailFromLegacyMode(mode) {
  return mode.paths.map((entry) => ({
    zoneId: entry.zoneId,
    patrolPathId: entry.patrolPathId,
    waterNodeCount: entry.waterNodeCount,
    totalNodeCount: entry.nodeCount,
    waterSerials: entry.waterSerials,
  }));
}

function normalizeRouteAudit(response) {
  return {
    status: response.status,
    route: response.route,
    bytes: response.bytes,
    sha256: response.sha256,
    contentType: response.headers['Content-Type'],
    contentLength: response.headers['Content-Length'],
    cacheControl: response.headers['Cache-Control'],
    bodyPresent: Buffer.isBuffer(response.body),
    runtimeVisible: response.asset?.runtimeVisible ?? null,
  };
}

function computeCensus() {
  const content = readRepoJson('gayax-web/imports/gayax-content.json');
  const patrol = readRepoJson('gayax-web/imports/gayax-patrol-nodes.json');
  const clientMap = readRepoJson('gayax-web/imports/gayax-client-map.json');
  const zoneDataById = new Map(
    content.zoneData.map((zone) => [Number(zone.zoneId), zone]),
  );
  const patrolPathByKey = new Map(
    patrol.paths.map((entry) => [
      `${Number(entry.zoneId)}:${Number(entry.patrolPathId)}`,
      entry,
    ]),
  );
  const patrolReferenceCounts = new Map();
  for (const group of content.spawnGroups) {
    const patrolPathId = Number(group.patrolPathId);
    if (patrolPathId === 0) continue;
    const key = `${Number(group.zoneId)}:${patrolPathId}`;
    patrolReferenceCounts.set(
      key,
      (patrolReferenceCounts.get(key) ?? 0) + 1,
    );
  }
  const referencedPaths = [...patrolReferenceCounts.entries()]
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

  const tinfoBuffers = new Map();
  const tinfoInputs = [];
  for (const file of fs.readdirSync(
    path.join(webRoot, 'imports', 'gayax-server', 'zoned'),
  ).filter((name) => /^tinfo\d{3}\.raw$/u.test(name)).sort()) {
    const logicalPath = `gayax-web/imports/gayax-server/zoned/${file}`;
    const buffer = fs.readFileSync(path.join(repoRoot, logicalPath));
    const zoneId = Number(file.slice(5, 8));
    tinfoBuffers.set(zoneId, buffer);
    let waterCells = 0;
    for (const rawByte of buffer) {
      if ((rawByte & 7) === 5) waterCells += 1;
    }
    tinfoInputs.push({
      zoneId,
      logicalPath,
      bytes: buffer.length,
      sha256: sha256(buffer),
      waterCells,
    });
  }

  function resolveZoneTinfo(zoneId, bounds) {
    const buffer = tinfoBuffers.get(zoneId);
    if (!buffer) {
      throw new Error(`canonical tinfo${String(zoneId).padStart(3, '0')} missing`);
    }
    const xRes = Math.round((bounds.width / 1.5625) / 5);
    const yRes = Math.round((bounds.height / 1.5625) / 5);
    if (buffer.length !== xRes * yRes) {
      throw new Error(`tinfo${zoneId} dimensions mismatch`);
    }
    return { buffer, xRes, yRes };
  }

  function evaluateLegacyCensus(formula, rowMode) {
    const nodes = [];
    const paths = [];
    const nodeKeys = new Set();
    for (const item of referencedPaths) {
      const { patrolPath, referenceCount } = item;
      const zoneId = Number(patrolPath.zoneId);
      const bounds = zoneDataById.get(zoneId)?.bounds;
      if (!bounds) {
        throw new Error(`ZoneData bounds missing for ${zoneId}`);
      }
      const { buffer, xRes, yRes } = resolveZoneTinfo(zoneId, bounds);
      const waterNodes = [];
      for (const node of patrolPath.nodes) {
        const ix = formula === 'serverTrunc'
          ? serverTileIndex(node.x, bounds.minX, xRes, bounds.width)
          : webTileIndex(node.x, bounds.minX, xRes, bounds.width);
        const iy = formula === 'serverTrunc'
          ? serverTileIndex(node.y, bounds.minY, yRes, bounds.height)
          : webTileIndex(node.y, bounds.minY, yRes, bounds.height);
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
        const key = `${zoneId}:${patrolPath.patrolPathId}:${node.serial}`;
        const record = {
          key,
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
        waterNodes.push(record);
        nodes.push(record);
        nodeKeys.add(key);
      }
      if (waterNodes.length > 0) {
        paths.push({
          zoneId,
          patrolPathId: Number(patrolPath.patrolPathId),
          referenceCount,
          nodeCount: patrolPath.nodes.length,
          waterNodeCount: waterNodes.length,
          waterSerials: waterNodes.map((record) => record.serial),
          waterNodes,
        });
      }
    }
    return {
      semantics: `${formula} + ${rowMode} row`,
      nodeCount: nodes.length,
      pathCount: paths.length,
      zones: [...new Set(nodes.map((entry) => entry.zoneId))].sort(numericSort),
      paths,
      nodes,
      nodeKeys,
    };
  }

  const modernWorldZones = clientMap.worldBaseMaps
    .map((entry) => {
      const modernZoneId = Number(entry.worldZoneId);
      return {
        modernZoneId,
        bounds: entry.worldBounds,
        tinfo: resolveZoneTinfo(modernZoneId, entry.worldBounds),
      };
    })
    .sort((left, right) => left.modernZoneId - right.modernZoneId);
  const modernAssignedPaths = [];
  const modernAssignmentByKey = new Map();
  const modernNodeBuckets = Object.fromEntries(
    modernWorldZones.map((entry) => [String(entry.modernZoneId), 0]),
  );
  const modernUnmappedKeys = [];
  for (const item of referencedPaths) {
    const { patrolPath } = item;
    const assignedNodes = [];
    for (const node of patrolPath.nodes) {
      const assignment = modernWorldZones.find((entry) => (
        node.x >= entry.bounds.minX
        && node.x < entry.bounds.maxX
        && node.y >= entry.bounds.minY
        && node.y < entry.bounds.maxY
      ));
      const key =
        `${Number(patrolPath.zoneId)}:${patrolPath.patrolPathId}:${node.serial}`;
      if (!assignment) {
        modernUnmappedKeys.push(key);
        continue;
      }
      modernNodeBuckets[String(assignment.modernZoneId)] += 1;
      modernAssignmentByKey.set(key, assignment.modernZoneId);
      assignedNodes.push({ node, modernZoneId: assignment.modernZoneId });
    }
    if (assignedNodes.length > 0) {
      modernAssignedPaths.push({
        ...item,
        assignedNodes,
      });
    }
  }

  function evaluateModernCensus(formula, rowMode) {
    const nodes = [];
    const paths = [];
    const nodeKeys = new Set();
    for (const item of modernAssignedPaths) {
      const { patrolPath, referenceCount, assignedNodes } = item;
      const waterNodes = [];
      for (const { node, modernZoneId } of assignedNodes) {
        const modern = modernWorldZones.find(
          (entry) => entry.modernZoneId === modernZoneId,
        );
        const { bounds, tinfo } = modern;
        const { buffer, xRes, yRes } = tinfo;
        const ix = formula === 'serverTrunc'
          ? serverTileIndex(node.x, bounds.minX, xRes, bounds.width)
          : webTileIndex(node.x, bounds.minX, xRes, bounds.width);
        const iy = formula === 'serverTrunc'
          ? serverTileIndex(node.y, bounds.minY, yRes, bounds.height)
          : webTileIndex(node.y, bounds.minY, yRes, bounds.height);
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
        const key =
          `${Number(patrolPath.zoneId)}:${patrolPath.patrolPathId}:${node.serial}`;
        const record = {
          key,
          sourceZoneId: Number(patrolPath.zoneId),
          modernZoneId,
          patrolPathId: Number(patrolPath.patrolPathId),
          serial: node.serial,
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
      zones: [...new Set(nodes.map((entry) => entry.modernZoneId))]
        .sort(numericSort),
      paths,
      nodes,
      nodeKeys,
    };
  }

  const legacyModes = {
    serverTruncRawRow: evaluateLegacyCensus('serverTrunc', 'raw'),
    webHalfEvenRawRow: evaluateLegacyCensus('webHalfEven', 'raw'),
    webHalfEvenReverseRow: evaluateLegacyCensus('webHalfEven', 'reverse'),
    serverTruncReverseRow: evaluateLegacyCensus('serverTrunc', 'reverse'),
  };
  const modernModes = {
    serverTruncRawRow: evaluateModernCensus('serverTrunc', 'raw'),
    webHalfEvenRawRow: evaluateModernCensus('webHalfEven', 'raw'),
    webHalfEvenReverseRow: evaluateModernCensus('webHalfEven', 'reverse'),
    serverTruncReverseRow: evaluateModernCensus('serverTrunc', 'reverse'),
  };
  const modernReverseExtraKeys = [
    ...modernModes.serverTruncReverseRow.nodeKeys,
  ]
    .filter(
      (key) => !legacyModes.serverTruncReverseRow.nodeKeys.has(key),
    )
    .sort();
  return {
    referenceSummary: {
      referenceRows: patrolReferenceCounts.size,
      totalReferences: [...patrolReferenceCounts.values()]
        .reduce((sum, count) => sum + count, 0),
      matchedPaths: referencedPaths.length,
      totalNodes: referencedPaths.reduce(
        (sum, entry) => sum + entry.patrolPath.nodes.length,
        0,
      ),
    },
    tinfoInputs,
    legacyModes,
    modernModes,
    modernNodeBuckets,
    modernUnmappedKeys: modernUnmappedKeys.sort(),
    modernReverseExtraKeys,
  };
}

function serializeMode(mode, { includePaths = false } = {}) {
  return {
    semantics: mode.semantics,
    nodeCount: mode.nodeCount,
    pathCount: mode.pathCount,
    zones: mode.zones,
    nodeKeys: [...mode.nodeKeys].sort(),
    paths: includePaths
      ? mode.paths.map((entry) => ({
        zoneId: entry.zoneId ?? entry.sourceZoneId,
        patrolPathId: entry.patrolPathId,
        referenceCount: entry.referenceCount,
        nodeCount: entry.nodeCount,
        waterNodeCount: entry.waterNodeCount,
        waterSerials: entry.waterSerials,
      }))
      : undefined,
  };
}

export function buildWaterRuntimeAssetsArtifacts() {
  const recorder = createRecorder();
  const metadataLogicalPath = 'gayax-web/imports/gayax-water-assets.json';
  const metadataManifestLogicalPath =
    'gayax-web/imports/gayax-water-assets.manifest.json';
  const metadataBuffer = readRepoFile(metadataLogicalPath);
  const metadata = JSON.parse(metadataBuffer.toString('utf8'));
  const metadataManifest = readRepoJson(metadataManifestLogicalPath);
  const catalog = createWaterRuntimeAssetCatalog({ metadata });
  const adapter = createWaterRuntimeAssetsAdapter({ metadata, catalog });

  recorder.add('metadata.bytes', metadataBuffer.length, 521_273);
  recorder.add(
    'metadata.sha256',
    sha256(metadataBuffer),
    '06778b75bac027b3abc39881716bd01bbb8bbadc9ffef8c3732f8998f6b787f6',
  );
  recorder.add('metadata.schema', metadata.schema, 2);
  recorder.add('metadata.status', metadata.status, 'ready');
  recorder.add(
    'metadataManifest.sha256',
    sha256(readRepoFile(metadataManifestLogicalPath)),
    'f7c89bb67573a403ba6b33287ae17c317d1c9cb1846869ea6880d03f1f003c17',
  );
  recorder.add(
    'metadataManifest.outputSha256',
    metadataManifest.outputSha256,
    sha256(metadataBuffer),
  );
  recorder.add('catalog.schema', catalog.schema, WATER_RUNTIME_ASSETS_SCHEMA);
  recorder.add('catalog.nifs.length', catalog.assets.nifs.length, 27);
  recorder.add('catalog.textures.length', catalog.assets.textures.length, 38);
  recorder.add('catalog.pngWhitelist.length', WATER_RUNTIME_PNG_FILE_NAMES.length, 38);
  recorder.add('catalog.ddsWhitelist.length', WATER_RUNTIME_DDS_FILE_NAMES.length, 38);
  recorder.add('catalog.families', catalog.families.map((entry) => ({
    family: entry.family,
    nifCount: entry.nifCount,
  })), [
    { family: 1, nifCount: 5 },
    { family: 2, nifCount: 5 },
    { family: 3, nifCount: 5 },
    { family: 4, nifCount: 8 },
    { family: 5, nifCount: 4 },
  ]);
  recorder.add(
    'catalog.packageIdentities',
    catalog.packageIdentities,
    WATER_RUNTIME_PACKAGE_IDENTITIES,
  );
  recorder.add(
    'catalog.whitelist.nifIds',
    catalog.whitelist.nifIds,
    WATER_NIF_IDS,
  );
  recorder.add(
    'catalog.whitelist.pngFileNames',
    catalog.whitelist.pngFileNames,
    WATER_RUNTIME_PNG_FILE_NAMES,
  );
  recorder.add(
    'catalog.whitelist.ddsFileNames',
    catalog.whitelist.ddsFileNames,
    WATER_RUNTIME_DDS_FILE_NAMES,
  );
  recorder.add('catalog.runtimeVisible', catalog.runtime.runtimeVisible, 0);
  recorder.add(
    'catalog.runtimeBlockers',
    catalog.runtime.blockers,
    WATER_RUNTIME_RUNTIME_BLOCKERS,
  );

  const archiveInputs = [];
  const fileRouteAudits = [];
  let nifRoutePass = 0;
  let sceneRoutePass = 0;
  let textureRoutePass = 0;
  for (const nif of catalog.assets.nifs) {
    const nifActual = readRepoFile(`gayax-web/${nif.sourcePath}`);
    const sceneActual = readRepoFile(`gayax-web/${nif.scenePath}`);
    archiveInputs.push(
      {
        logicalPath: `gayax-web/${nif.sourcePath}`,
        bytes: nifActual.length,
        lines: null,
        sha256: sha256(nifActual),
      },
      {
        logicalPath: `gayax-web/${nif.scenePath}`,
        bytes: sceneActual.length,
        lines: lineCount(sceneActual.toString('utf8')),
        sha256: sha256(sceneActual),
      },
    );
    recorder.add(`archive.nif.${nif.id}.identity`, {
      bytes: nifActual.length,
      sha256: sha256(nifActual),
    }, {
      bytes: nif.bytes,
      sha256: nif.sha256,
    });
    recorder.add(`archive.scene.${nif.id}.identity`, {
      bytes: sceneActual.length,
      sha256: sha256(sceneActual),
    }, {
      bytes: nif.sceneBytes,
      sha256: nif.sceneSha256,
    });
    const libraryNif = getWaterNif(nif.id);
    const libraryScene = getWaterScene(nif.id);
    recorder.add(
      `archive.library.${nif.id}`,
      {
        nif: libraryNif ? sha256(fs.readFileSync(libraryNif.filePath)) : null,
        scene: libraryScene
          ? sha256(fs.readFileSync(libraryScene.filePath))
          : null,
      },
      {
        nif: nif.sha256,
        scene: nif.sceneSha256,
      },
    );
    for (const [route, url, expectedBytes, expectedSha, expectedType] of [
      [
        'scene',
        `/api/water-assets/scenes/${nif.id}.json`,
        nif.sceneBytes,
        nif.sceneSha256,
        'application/json; charset=utf-8',
      ],
      [
        'nif',
        `/api/water-assets/nifs/${nif.id}.nif`,
        nif.bytes,
        nif.sha256,
        'application/octet-stream',
      ],
    ]) {
      const response = adapter.handleRequest(url);
      const audit = normalizeRouteAudit(response);
      fileRouteAudits.push({
        url,
        route,
        ...audit,
        bodySha256: Buffer.isBuffer(response.body)
          ? sha256(response.body)
          : null,
      });
      const passed = (
        response.status === 200
        && response.route === route
        && response.bytes === expectedBytes
        && response.sha256 === expectedSha
        && response.headers['Content-Type'] === expectedType
        && response.headers['Content-Length'] === expectedBytes
        && Buffer.isBuffer(response.body)
        && sha256(response.body) === expectedSha
        && response.asset?.runtimeVisible === false
      );
      if (route === 'nif' && passed) nifRoutePass += 1;
      if (route === 'scene' && passed) sceneRoutePass += 1;
      recorder.add(`route.${route}.${nif.id}`, {
        passed,
      }, {
        passed: true,
      });
    }
  }
  for (const texture of catalog.assets.textures) {
    const runtimeLogical = `gayax-web/${texture.sourcePath}`;
    const pngLogical = `gayax-web/${texture.sourcePng.path}`;
    const ddsLogical = `gayax-web/${texture.sourceDds.path}`;
    const runtimeActual = readRepoFile(runtimeLogical);
    const pngActual = readRepoFile(pngLogical);
    const ddsActual = readRepoFile(ddsLogical);
    archiveInputs.push(
      {
        logicalPath: runtimeLogical,
        bytes: runtimeActual.length,
        lines: null,
        sha256: sha256(runtimeActual),
      },
      {
        logicalPath: pngLogical,
        bytes: pngActual.length,
        lines: null,
        sha256: sha256(pngActual),
      },
      {
        logicalPath: ddsLogical,
        bytes: ddsActual.length,
        lines: null,
        sha256: sha256(ddsActual),
      },
    );
    recorder.add(`archive.texture.${texture.fileName}`, {
      runtime: { bytes: runtimeActual.length, sha256: sha256(runtimeActual) },
      png: { bytes: pngActual.length, sha256: sha256(pngActual) },
      dds: { bytes: ddsActual.length, sha256: sha256(ddsActual) },
      pngMagic: [...pngActual.subarray(0, 8)],
      ddsMagic: ddsActual.subarray(0, 4).toString('ascii'),
    }, {
      runtime: { bytes: texture.bytes, sha256: texture.sha256 },
      png: {
        bytes: texture.sourcePng.bytes,
        sha256: texture.sourcePng.sha256,
      },
      dds: {
        bytes: texture.sourceDds.bytes,
        sha256: texture.sourceDds.sha256,
      },
      pngMagic: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      ddsMagic: 'DDS ',
    });
    const libraryTexture = getWaterTexture(texture.fileName);
    const libraryPng = getWaterSourcePng(texture.fileName);
    const libraryDds = getWaterSourceDds(texture.ddsFileName);
    recorder.add(`archive.library.texture.${texture.fileName}`, {
      runtime: libraryTexture
        ? sha256(fs.readFileSync(libraryTexture.filePath))
        : null,
      png: libraryPng ? sha256(fs.readFileSync(libraryPng.filePath)) : null,
      dds: libraryDds ? sha256(fs.readFileSync(libraryDds.filePath)) : null,
    }, {
      runtime: texture.sha256,
      png: texture.sourcePng.sha256,
      dds: texture.sourceDds.sha256,
    });
    const url = `/api/water-assets/textures/${texture.fileName}`;
    const response = adapter.handleRequest(url);
    const audit = normalizeRouteAudit(response);
    fileRouteAudits.push({
      url,
      route: 'texture',
      ...audit,
      bodySha256: Buffer.isBuffer(response.body)
        ? sha256(response.body)
        : null,
    });
    const passed = (
      response.status === 200
      && response.route === 'texture'
      && response.bytes === texture.bytes
      && response.sha256 === texture.sha256
      && response.headers['Content-Type'] === 'image/png'
      && response.headers['Content-Length'] === texture.bytes
      && Buffer.isBuffer(response.body)
      && sha256(response.body) === texture.sha256
      && response.asset?.runtimeVisible === false
    );
    if (passed) textureRoutePass += 1;
    recorder.add(`route.texture.${texture.fileName}`, {
      passed,
    }, {
      passed: true,
    });
  }
  recorder.add('routes.fileCount', fileRouteAudits.length, 92);
  recorder.add('routes.nifPassCount', nifRoutePass, 27);
  recorder.add('routes.scenePassCount', sceneRoutePass, 27);
  recorder.add('routes.texturePassCount', textureRoutePass, 38);

  const manifestGet = adapter.handleRequest({
    method: 'GET',
    url: '/api/water-assets/manifest',
  });
  const manifestHead = adapter.handleRequest({
    method: 'HEAD',
    url: '/api/water-assets/manifest',
  });
  const manifestPayload = JSON.parse(manifestGet.body.toString('utf8'));
  recorder.add('route.manifest.getStatus', manifestGet.status, 200);
  recorder.add('route.manifest.headStatus', manifestHead.status, 200);
  recorder.add('route.manifest.headBody', manifestHead.body, null);
  recorder.add('route.manifest.headBytes', manifestHead.bytes, manifestGet.bytes);
  recorder.add('route.manifest.headSha', manifestHead.sha256, manifestGet.sha256);
  recorder.add('route.manifest.bodyNifs', manifestPayload.nifs.length, 27);
  recorder.add('route.manifest.bodyTextures', manifestPayload.textures.length, 38);
  recorder.add('route.manifest.runtimeVisible', manifestPayload.runtime.runtimeVisible, 0);
  recorder.add(
    'route.manifest.expectedApiRoutes',
    WATER_RUNTIME_ROUTES.map((entry) => entry.pathPattern),
    EXPECTED_API_ROUTES,
  );

  const zoneAudit = [];
  for (const zone of catalog.modernZones) {
    const response = adapter.handleRequest(
      `/api/water-assets/zones/${zone.modernZoneId}`,
    );
    const payload = JSON.parse(response.body.toString('utf8'));
    const audit = {
      modernZoneId: zone.modernZoneId,
      loaderFamily: payload.loaderFamily,
      nifCount: payload.nifIds.length,
      evidenceGrade: payload.evidenceGrade,
      requiresDynamicVerification: payload.requiresDynamicVerification,
      runtimeVisibleCount: payload.runtimeVisibleCount,
      clippingPolicy: payload.clippingPolicy,
      warningCodes: payload.warnings.map((warning) => warning.code),
      status: response.status,
    };
    zoneAudit.push(audit);
    recorder.add(`route.zone.${zone.modernZoneId}`, audit, {
      modernZoneId: zone.modernZoneId,
      loaderFamily: zone.loaderFamily,
      nifCount: zone.nifIds.length,
      evidenceGrade: zone.evidenceGrade,
      requiresDynamicVerification: zone.requiresDynamicVerification,
      runtimeVisibleCount: 0,
      clippingPolicy: 'unresolved-runtime-not-implemented',
      warningCodes: zone.warnings.map((warning) => warning.code),
      status: 200,
    });
  }

  const guardedCalls = [];
  const guardedAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    loaders: {
      nif: () => {
        guardedCalls.push('nif');
        return null;
      },
      scene: () => {
        guardedCalls.push('scene');
        return null;
      },
      texture: () => {
        guardedCalls.push('texture');
        return null;
      },
    },
    readFile: () => {
      guardedCalls.push('readFile');
      throw new Error('readFile unexpectedly called');
    },
  });
  const traversalCases = [
    ['/api/water-assets/nifs/../../package.json', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/nifs/..%2fw100.nif', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/scenes/%2e%2e%2fpackage.json', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/textures/..%5cw100_00.png', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/nifs/%252e%252e%252fpackage.json', 403, 'WATER_PATH_FORBIDDEN'],
    ['http://localhost/api/water-assets/nifs/../../package.json', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/nifs/w100.nif\0', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/nifs/%ZZ', 400, 'WATER_PATH_INVALID'],
    ['file:///etc/passwd', 400, 'WATER_PATH_INVALID'],
  ];
  const traversalResults = traversalCases.map(([url, status, code]) => {
    const response = guardedAdapter.handleRequest({ method: 'GET', url });
    return {
      url,
      status: response.status,
      code: response.code,
      handled: response.handled,
    };
  });
  recorder.add(
    'negative.traversal.results',
    traversalResults.map(({ url, status, code }) => ({ url, status, code })),
    traversalCases.map(([url, status, code]) => ({ url, status, code })),
  );
  recorder.add('negative.traversal.loaderCallsBeforeProbe', guardedCalls, []);
  const guardedMissing = guardedAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  recorder.add('negative.traversal.loaderCallsAfterProbe', guardedCalls, ['nif']);
  recorder.add('negative.missingLoader', {
    status: guardedMissing.status,
    code: guardedMissing.code,
  }, {
    status: 404,
    code: 'WATER_ASSET_MISSING',
  });

  const w100 = catalog.assets.nifs.find((entry) => entry.id === 'w100');
  const missingDiskAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    loaders: {
      nif: () => ({
        filePath: path.join(
          os.tmpdir(),
          'gayax-rf-w025-verifier-missing-fixture',
          'w100.nif',
        ),
        bytes: w100.bytes,
        sha256: w100.sha256,
      }),
    },
  });
  const missingDisk = missingDiskAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  const wrongSizeAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    readFile: () => Buffer.alloc(1),
  });
  const wrongSize = wrongSizeAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  const tamperedAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    readFile: (filePath) => {
      const buffer = Buffer.from(fs.readFileSync(filePath));
      buffer[buffer.length - 1] ^= 0xff;
      return buffer;
    },
  });
  const tampered = tamperedAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  const readErrorAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    readFile: () => {
      const error = new Error('denied');
      error.code = 'EACCES';
      throw error;
    },
  });
  const readError = readErrorAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  const postManifest = adapter.handleRequest({
    method: 'POST',
    url: '/api/water-assets/manifest',
  });
  const unknownWater = adapter.handleRequest('/api/water-assets/unknown');
  const outsideWater = adapter.handleRequest('/api/other/manifest');
  const failureCases = {
    missingDisk: { status: missingDisk.status, code: missingDisk.code },
    wrongSize: { status: wrongSize.status, code: wrongSize.code },
    tampered: { status: tampered.status, code: tampered.code },
    readError: { status: readError.status, code: readError.code },
    postManifest: {
      status: postManifest.status,
      code: postManifest.code,
      allow: postManifest.headers.Allow,
    },
    unknownWater: {
      status: unknownWater.status,
      code: unknownWater.code,
      handled: unknownWater.handled,
    },
    outsideWater: {
      status: outsideWater.status,
      code: outsideWater.code,
      handled: outsideWater.handled,
    },
  };
  recorder.add('negative.failureCases', failureCases, {
    missingDisk: { status: 404, code: 'WATER_ASSET_MISSING' },
    wrongSize: { status: 409, code: 'WATER_ASSET_INTEGRITY_ERROR' },
    tampered: { status: 409, code: 'WATER_ASSET_INTEGRITY_ERROR' },
    readError: { status: 500, code: 'WATER_ASSET_READ_ERROR' },
    postManifest: {
      status: 405,
      code: 'WATER_METHOD_NOT_ALLOWED',
      allow: 'GET, HEAD',
    },
    unknownWater: {
      status: 404,
      code: 'WATER_ROUTE_NOT_FOUND',
      handled: true,
    },
    outsideWater: {
      status: 404,
      code: 'WATER_ROUTE_NOT_FOUND',
      handled: false,
    },
  });

  let maximumCoordinateError = 0;
  for (const nif of catalog.assets.nifs) {
    const source = metadata.nifs.find((entry) => entry.id === nif.id);
    for (const side of ['min', 'max']) {
      const sourcePoint = source.bounds.source[side];
      const converted = convertNifToWebgl({
        x: sourcePoint[0],
        y: sourcePoint[1],
        z: sourcePoint[2],
      });
      const expected = source.bounds.webgl[side];
      maximumCoordinateError = Math.max(
        maximumCoordinateError,
        Math.abs(expected[0] - converted.x),
        Math.abs(expected[1] - converted.y),
        Math.abs(expected[2] - converted.z),
      );
    }
  }
  recorder.add(
    'coordinates.conversion',
    catalog.coordinateSystem.conversion,
    'nif(x,y,z) -> webgl(x/20,z/20,+y/20)',
  );
  recorder.add('coordinates.clientUnitsPerWorldUnit', WATER_CLIENT_UNITS_PER_WORLD_UNIT, 20);
  recorder.add('coordinates.worldScale', WATER_WORLD_SCALE, 0.05);
  recorder.add('coordinates.checkedNifCount', catalog.assets.nifs.length, 27);
  recorder.add(
    'coordinates.maximumErrorWithinTolerance',
    maximumCoordinateError <= 1e-6,
    true,
  );
  recorder.add(
    'coordinates.originalClientRuntimeSign',
    catalog.coordinateSystem.originalClientRuntimeSign,
    'C-not-dynamically-verified',
  );

  const census = computeCensus();
  const e94Census = readRepoJson(REFERENCE_ARTIFACTS.e94WaterCensus);
  const e116Contract = readRepoJson(REFERENCE_ARTIFACTS.e116WaterContract);
  const e133Census = readRepoJson(REFERENCE_ARTIFACTS.e133WaterCensus);
  const e133Contract = readRepoJson(
    REFERENCE_ARTIFACTS.e133ImplementationContract,
  );
  const keysFromE94 = (mode) => new Set(
    mode.paths.flatMap((entry) => entry.waterNodes.map(
      (node) => `${node.zoneId}:${node.patrolPathId}:${node.serial}`,
    )),
  );
  const keysFromE116 = (mode) => new Set(
    mode.paths.flatMap((entry) => entry.waterSerials.map(
      (serial) => `${entry.zoneId}:${entry.patrolPathId}:${serial}`,
    )),
  );
  const e94ServiceKeys = keysFromE94(e94Census.serviceWaterCensus);
  const e94WebKeys = new Set(e133Census.e94CrossCheck.webNodeKeys);
  const e116RawKeys = new Set(
    e116Contract.patrolWaterCensus.legacyRawRowDirectCensus.waterNodeKeys,
  );
  const e116ReverseKeys = keysFromE116(
    e116Contract.patrolWaterCensus.e103ReverseRowRecomputation,
  );
  const e133ReverseKeys = new Set(
    e133Census.authoritativeActiveZoneCensus.modes.serverTruncReverseRow
      .waterNodeKeys,
  );
  const e133ModernReverseKeys = new Set(
    e133Census.modernCompositeCounterfactual.modes.serverTruncReverseRow
      .waterNodeKeys,
  );
  const tinfoByZone = Object.fromEntries(
    census.tinfoInputs.map((entry) => [entry.zoneId, entry.waterCells]),
  );

  recorder.add(
    'census.referenceSummary',
    census.referenceSummary,
    {
      referenceRows: 184,
      totalReferences: 190,
      matchedPaths: 184,
      totalNodes: 1609,
    },
  );
  recorder.add(
    'census.legacy.counts',
    Object.fromEntries(
      Object.entries(census.legacyModes).map(([key, mode]) => [key, {
        nodes: mode.nodeCount,
        paths: mode.pathCount,
        zones: mode.zones,
      }]),
    ),
    {
      serverTruncRawRow: { nodes: 43, paths: 8, zones: [399, 599] },
      webHalfEvenRawRow: { nodes: 43, paths: 8, zones: [399, 599] },
      webHalfEvenReverseRow: { nodes: 22, paths: 4, zones: [199, 399] },
      serverTruncReverseRow: { nodes: 22, paths: 4, zones: [199, 399] },
    },
  );
  recorder.add(
    'census.authoritative.pathDetails',
    pathDetailFromLegacyMode(census.legacyModes.serverTruncReverseRow),
    WATER_RUNTIME_CENSUS_AUTHORITY.authoritative.pathDetails,
  );
  recorder.add(
    'census.rawFormulaSetsEqual',
    sameSet(
      census.legacyModes.serverTruncRawRow.nodeKeys,
      census.legacyModes.webHalfEvenRawRow.nodeKeys,
    ),
    true,
  );
  recorder.add(
    'census.reverseFormulaSetsEqual',
    sameSet(
      census.legacyModes.serverTruncReverseRow.nodeKeys,
      census.legacyModes.webHalfEvenReverseRow.nodeKeys,
    ),
    true,
  );
  recorder.add(
    'census.rawReverseSharedNodes',
    intersectionCount(
      census.legacyModes.serverTruncRawRow.nodeKeys,
      census.legacyModes.serverTruncReverseRow.nodeKeys,
    ),
    0,
  );
  recorder.add(
    'census.cross.e94ServiceMatchesRaw',
    sameSet(census.legacyModes.serverTruncRawRow.nodeKeys, e94ServiceKeys),
    true,
  );
  recorder.add(
    'census.cross.e94WebMatchesReverse',
    sameSet(census.legacyModes.serverTruncReverseRow.nodeKeys, e94WebKeys),
    true,
  );
  recorder.add(
    'census.cross.e116RawMatches',
    sameSet(census.legacyModes.serverTruncRawRow.nodeKeys, e116RawKeys),
    true,
  );
  recorder.add(
    'census.cross.e116ReverseMatches',
    sameSet(census.legacyModes.serverTruncReverseRow.nodeKeys, e116ReverseKeys),
    true,
  );
  recorder.add(
    'census.cross.e133ReverseMatches',
    sameSet(census.legacyModes.serverTruncReverseRow.nodeKeys, e133ReverseKeys),
    true,
  );
  recorder.add(
    'census.modern.counts',
    Object.fromEntries(
      Object.entries(census.modernModes).map(([key, mode]) => [key, {
        nodes: mode.nodeCount,
        paths: mode.pathCount,
        zones: mode.zones,
      }]),
    ),
    {
      serverTruncRawRow: { nodes: 43, paths: 8, zones: [399, 599] },
      webHalfEvenRawRow: { nodes: 43, paths: 8, zones: [399, 599] },
      webHalfEvenReverseRow: { nodes: 36, paths: 7, zones: [199, 399] },
      serverTruncReverseRow: { nodes: 36, paths: 7, zones: [199, 399] },
    },
  );
  recorder.add(
    'census.cross.e133ModernReverseMatches',
    sameSet(
      census.modernModes.serverTruncReverseRow.nodeKeys,
      e133ModernReverseKeys,
    ),
    true,
  );
  recorder.add('census.modern.extraNodeCount', census.modernReverseExtraKeys.length, 14);
  recorder.add(
    'census.modern.extraNodeKeys',
    census.modernReverseExtraKeys,
    [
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
    ],
  );
  recorder.add(
    'census.modern.unmappedCount',
    census.modernUnmappedKeys.length,
    6,
  );
  recorder.add(
    'census.modern.buckets',
    census.modernNodeBuckets,
    {
      199: 184,
      299: 154,
      399: 39,
      410: 0,
      499: 1143,
      599: 83,
    },
  );
  recorder.add('census.tinfo.131.waterCells', tinfoByZone['131'], 0);
  recorder.add('census.tinfo.321.waterCells', tinfoByZone['321'], 0);
  recorder.add('census.tinfo.inputCount', census.tinfoInputs.length, 13);
  recorder.add(
    'census.classifier.authoritative',
    classifyWaterCensusCandidate({
      nodes: 22,
      paths: 4,
      zones: [199, 399],
      semantics: 'server trunc + reverse row',
    }),
    {
      accepted: true,
      reason: 'authoritative-server-trunc-reverse-row-22-4',
      nodes: 22,
      paths: 4,
      zones: [199, 399],
    },
  );
  recorder.add(
    'census.classifier.raw43of8',
    classifyWaterCensusCandidate(
      WATER_RUNTIME_CENSUS_AUTHORITY.rejected.legacyRawRow,
    ),
    {
      accepted: false,
      reason: 'legacy-raw-row-43-8-rejected',
      nodes: 43,
      paths: 8,
      zones: [399, 599],
    },
  );
  recorder.add(
    'census.classifier.modern36of7',
    classifyWaterCensusCandidate(
      WATER_RUNTIME_CENSUS_AUTHORITY.rejected.modernComposite,
    ),
    {
      accepted: false,
      reason: 'modern-composite-36-7-counterfactual-rejected',
      nodes: 36,
      paths: 7,
      zones: [199, 399],
    },
  );
  recorder.add(
    'census.assert.authoritativeAccepted',
    assertAuthoritativeWaterCensus({
      nodes: 22,
      paths: 4,
      zones: [199, 399],
    }).accepted,
    true,
  );

  const runtimeSources = Object.fromEntries(
    Object.entries(RUNTIME_SOURCE_PATHS).map(([key, logicalPath]) => [
      key,
      readRepoFile(logicalPath).toString('utf8'),
    ]),
  );
  const runtimeProbeChecks = {
    serverRoute: RUNTIME_PROBE_PATTERNS.serverRoute.test(
      runtimeSources.server,
    ),
    serverImport: RUNTIME_PROBE_PATTERNS.serverImport.test(
      runtimeSources.server,
    ),
    worldPayload: RUNTIME_PROBE_PATTERNS.worldPayload.test(
      runtimeSources.worlds,
    ),
    worldImport: RUNTIME_PROBE_PATTERNS.worldImport.test(
      runtimeSources.worlds,
    ),
    rendererApi: RUNTIME_PROBE_PATTERNS.rendererApi.test(
      runtimeSources.renderer,
    ),
    clientFetch: RUNTIME_PROBE_PATTERNS.clientFetch.test(
      runtimeSources.gameApp,
    ),
    realtimeWater: RUNTIME_PROBE_PATTERNS.realtimeWater.test(
      runtimeSources.realtime,
    ),
  };
  const runtimeAdapterImports = Object.fromEntries(
    Object.entries(RUNTIME_SOURCE_PATHS).map(([key, logicalPath]) => [
      key,
      readRepoFile(logicalPath).toString('utf8')
        .includes('water-runtime-assets'),
    ]),
  );
  recorder.add('runtime.probeChecks', runtimeProbeChecks, {
    serverRoute: false,
    serverImport: false,
    worldPayload: false,
    worldImport: false,
    rendererApi: false,
    clientFetch: false,
    realtimeWater: false,
  });
  recorder.add('runtime.adapterImports', runtimeAdapterImports, {
    server: false,
    worlds: false,
    renderer: false,
    gameApp: false,
    realtime: false,
  });
  recorder.add(
    'runtime.placementIntegration',
    catalog.runtime.runtimeIntegration,
    {
      rendererWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
    },
  );
  recorder.add('runtime.runtimeVisible', catalog.runtime.runtimeVisible, 0);
  recorder.add('runtime.runtimeVisibleCount', catalog.runtime.runtimeVisibleCount, 0);
  recorder.add('runtime.runtimeBlockerCount', catalog.runtime.runtimeBlockerCount, 27);
  recorder.add(
    'runtime.modernZones',
    catalog.modernZones.map((zone) => zone.modernZoneId),
    WATER_RUNTIME_MODERN_ZONE_IDS,
  );
  recorder.add(
    'runtime.modernZoneReferenceCount',
    catalog.modernZones.reduce((sum, zone) => sum + zone.nifIds.length, 0),
    35,
  );
  recorder.add(
    'runtime.uniqueModernNifCount',
    new Set(catalog.modernZones.flatMap((zone) => zone.nifIds)).size,
    27,
  );
  recorder.add(
    'runtime.w019R06Status',
    e133Contract.ledgerObservation.status,
    'open',
  );
  recorder.add(
    'runtime.w019R06ModifiedByE133',
    e133Contract.ledgerObservation.modifiedByE133,
    false,
  );
  recorder.add(
    'residuals.ids',
    WATER_RUNTIME_RESIDUALS.map((entry) => entry.id),
    [
      'RF-W025-R01',
      'RF-W025-R02',
      'RF-W025-R03',
      'RF-W025-R04',
      'RF-W025-R05',
      'RF-W025-R06',
      'RF-W025-R07',
    ],
  );
  recorder.add(
    'residuals.allOpen',
    WATER_RUNTIME_RESIDUALS.every((entry) => entry.status === 'open'),
    true,
  );

  const assertions = recorder.list();
  const failedAssertions = assertions.filter((entry) => !entry.passed);
  if (failedAssertions.length > 0) {
    throw new Error(
      `RF-W025 verification failed ${failedAssertions.length} assertion(s): `
      + failedAssertions.map((entry) => entry.id).join(', '),
    );
  }

  const evidenceIdentities = Object.fromEntries(
    Object.entries(EVIDENCE_REPORTS).map(([key, logicalPath]) => [
      key,
      fileIdentity(logicalPath),
    ]),
  );
  const referenceIdentities = Object.fromEntries(
    Object.entries(REFERENCE_ARTIFACTS).map(([key, logicalPath]) => [
      key,
      fileIdentity(logicalPath),
    ]),
  );
  const runtimeSourceIdentities = Object.fromEntries(
    Object.entries(RUNTIME_SOURCE_PATHS).map(([key, logicalPath]) => [
      key,
      fileIdentity(logicalPath),
    ]),
  );
  const supportingInputs = [
    MODULE_RELATIVE_PATH,
    'gayax-web/src/water-assets.js',
    'gayax-web/src/water-placement.js',
    'gayax-web/src/water-qa.js',
    TEST_RELATIVE_PATH,
    VERIFIER_RELATIVE_PATH,
    metadataLogicalPath,
    metadataManifestLogicalPath,
  ].map((logicalPath) => fileIdentity(logicalPath));
  const canonicalDataInputs = [
    'gayax-web/imports/gayax-content.json',
    'gayax-web/imports/gayax-patrol-nodes.json',
    'gayax-web/imports/gayax-client-map.json',
  ].map((logicalPath) => fileIdentity(logicalPath, { text: false }));

  const residualDocument = {
    schema: WATER_RUNTIME_RESIDUALS_SCHEMA,
    schemaVersion: 1,
    task: WATER_RUNTIME_TASK,
    issue: WATER_RUNTIME_ISSUE,
    evidenceIds: ['E94', 'E103', 'E116', 'E133'],
    generatedAt: WATER_RUNTIME_TIMESTAMP,
    status: 'explicit-open-residuals',
    runtimeClaim: false,
    residualCount: WATER_RUNTIME_RESIDUALS.length,
    residuals: WATER_RUNTIME_RESIDUALS,
  };
  const residualText = stableJson(residualDocument);

  const assertionSummary = {
    total: assertions.length,
    passed: assertions.filter((entry) => entry.passed).length,
    failed: 0,
    uniqueIds: new Set(assertions.map((entry) => entry.id)).size,
  };
  const contract = {
    schema: WATER_RUNTIME_CONTRACT_SCHEMA,
    schemaVersion: 1,
    task: WATER_RUNTIME_TASK,
    issue: WATER_RUNTIME_ISSUE,
    evidenceIds: ['E94', 'E103', 'E116', 'E133'],
    generatedAt: WATER_RUNTIME_TIMESTAMP,
    status: WATER_RUNTIME_STATUS,
    staticOnly: true,
    runtimeClaim: false,
    scope: {
      slice: 'read-only asset catalog and dormant route adapter',
      changedProductFiles: [MODULE_RELATIVE_PATH],
      addedTestFiles: [TEST_RELATIVE_PATH],
      addedVerifierFiles: [VERIFIER_RELATIVE_PATH],
      excludedRuntimeFiles: Object.values(RUNTIME_SOURCE_PATHS),
      note:
        'No server route, world payload, renderer, collision, swimming, or realtime integration was performed.',
    },
    routeContract: {
      expectedApiRoutes: EXPECTED_API_ROUTES,
      routeSpecs: WATER_RUNTIME_ROUTES,
      methods: ['GET', 'HEAD'],
      adapterRegistered: false,
      runtimeVisibleCount: 0,
    },
    archiveContract: {
      metadata: {
        logicalPath: metadataLogicalPath,
        bytes: metadataBuffer.length,
        sha256: sha256(metadataBuffer),
      },
      packageIdentities: WATER_RUNTIME_PACKAGE_IDENTITIES,
      summary: catalog.summary,
      whitelist: catalog.whitelist,
      families: catalog.families,
      nifs: catalog.assets.nifs,
      textures: catalog.assets.textures,
      fileRouteAudits,
    },
    modernZonePlacement: {
      zones: catalog.modernZones,
      audit: zoneAudit,
      referenceCount: 35,
      uniqueNifCount: 27,
      clippingDecision: 'unresolved-not-invented-by-adapter',
    },
    coordinateContract: {
      conversion: WATER_WEBGL_CONVERSION,
      clientUnitsPerWorldUnit: WATER_CLIENT_UNITS_PER_WORLD_UNIT,
      worldScale: WATER_WORLD_SCALE,
      originalClientRuntimeSign: 'C-not-dynamically-verified',
      evidenceGrade: 'B',
      checkedNifCount: 27,
      maximumError: maximumCoordinateError,
      tolerance: 1e-6,
    },
    runtimeBoundary: {
      runtimeIntegration: catalog.runtime.runtimeIntegration,
      contractChecks: catalog.runtime.contractChecks,
      probeChecks: runtimeProbeChecks,
      adapterImports: runtimeAdapterImports,
      runtimeVisible: 0,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: 27,
      blockers: WATER_RUNTIME_RUNTIME_BLOCKERS,
      originalE133ResidualId: 'W019-R06',
      originalE133ResidualStatus: 'open',
      boundary: catalog.runtime.boundary,
    },
    census: {
      authority: WATER_RUNTIME_CENSUS_AUTHORITY,
      referenceSummary: census.referenceSummary,
      legacyModes: Object.fromEntries(
        Object.entries(census.legacyModes).map(([key, mode]) => [
          key,
          serializeMode(mode, { includePaths: true }),
        ]),
      ),
      modernCompositeModes: Object.fromEntries(
        Object.entries(census.modernModes).map(([key, mode]) => [
          key,
          serializeMode(mode),
        ]),
      ),
      modernComposite: {
        nodeBuckets: census.modernNodeBuckets,
        unmappedNodeKeys: census.modernUnmappedKeys,
        reverseExtraNodeCount: census.modernReverseExtraKeys.length,
        reverseExtraNodeKeys: census.modernReverseExtraKeys,
        sourceZoneTinfoWaterCells: {
          131: tinfoByZone['131'],
          321: tinfoByZone['321'],
        },
        authoritative: false,
      },
      tinfoInputs: census.tinfoInputs,
      classifierChecks: {
        authoritative22of4: classifyWaterCensusCandidate({
          nodes: 22,
          paths: 4,
          zones: [199, 399],
          semantics: 'server trunc + reverse row',
        }),
        rejected43of8: classifyWaterCensusCandidate(
          WATER_RUNTIME_CENSUS_AUTHORITY.rejected.legacyRawRow,
        ),
        rejectedModern36of7: classifyWaterCensusCandidate(
          WATER_RUNTIME_CENSUS_AUTHORITY.rejected.modernComposite,
        ),
      },
      crossChecks: {
        e94ServiceMatchesRaw: true,
        e94WebMatchesReverse: true,
        e116RawMatches: true,
        e116ReverseMatches: true,
        e133ReverseMatches: true,
        e133ModernReverseMatches: true,
      },
    },
    negativeCases: {
      traversal: traversalResults,
      guardedLoaderCalls: guardedCalls,
      failures: failureCases,
    },
    runtimeSourcePins: runtimeSourceIdentities,
    evidencePins: evidenceIdentities,
    referencePins: referenceIdentities,
    residuals: {
      artifact: WATER_RUNTIME_RESIDUALS_NAME,
      count: WATER_RUNTIME_RESIDUALS.length,
      ids: WATER_RUNTIME_RESIDUALS.map((entry) => entry.id),
    },
    assertions,
    summary: {
      assertions: assertionSummary,
      catalog: catalog.summary,
      modernZones: 6,
      modernZoneReferences: 35,
      authoritativeCensus: {
        nodes: 22,
        paths: 4,
        zones: [199, 399],
      },
      rejectedCensus: {
        rawRow: { nodes: 43, paths: 8 },
        modernComposite: { nodes: 36, paths: 7 },
      },
      runtimeVisible: 0,
      runtimeBlockerCount: 27,
      residualCount: WATER_RUNTIME_RESIDUALS.length,
      archiveInputCount: archiveInputs.length,
    },
  };
  const contractText = stableJson(contract);
  const contractBytes = Buffer.from(contractText, 'utf8');
  const residualBytes = Buffer.from(residualText, 'utf8');
  const artifactEntries = [
    {
      path: WATER_RUNTIME_CONTRACT_NAME,
      bytes: contractBytes.length,
      lines: lineCount(contractText),
      sha256: sha256(contractBytes),
    },
    {
      path: WATER_RUNTIME_RESIDUALS_NAME,
      bytes: residualBytes.length,
      lines: lineCount(residualText),
      sha256: sha256(residualBytes),
    },
  ].sort((left, right) => left.path.localeCompare(right.path));

  const manifest = {
    schema: WATER_RUNTIME_MANIFEST_SCHEMA,
    schemaVersion: 1,
    task: WATER_RUNTIME_TASK,
    issue: WATER_RUNTIME_ISSUE,
    evidenceIds: ['E94', 'E103', 'E116', 'E133'],
    generatedAt: WATER_RUNTIME_TIMESTAMP,
    generatedBy: VERIFIER_RELATIVE_PATH,
    status: WATER_RUNTIME_STATUS,
    staticOnly: true,
    runtimeClaim: false,
    runtimeVisible: 0,
    assertions: assertionSummary,
    residualCount: WATER_RUNTIME_RESIDUALS.length,
    artifacts: artifactEntries,
    exactOutputSet: [...WATER_RUNTIME_ARTIFACT_NAMES],
    selfExcluded: WATER_RUNTIME_MANIFEST_NAME,
    manifestIncludesSelf: false,
    archiveInputs: archiveInputs.sort((left, right) => (
      left.logicalPath.localeCompare(right.logicalPath)
    )),
    supportingInputs,
    canonicalDataInputs,
  };
  const manifestText = stableJson(manifest);
  const manifestBytes = Buffer.from(manifestText, 'utf8');
  const files = Object.freeze({
    [WATER_RUNTIME_CONTRACT_NAME]: contractBytes,
    [WATER_RUNTIME_RESIDUALS_NAME]: residualBytes,
    [WATER_RUNTIME_MANIFEST_NAME]: manifestBytes,
  });
  return {
    contract,
    residuals: residualDocument,
    manifest,
    files,
  };
}

function outputEntryManifest(fileName, bytes) {
  const text = bytes.toString('utf8');
  return {
    fileName,
    bytes: bytes.length,
    lines: lineCount(text),
    sha256: sha256(bytes),
  };
}

export function inspectWaterRuntimeAssetsArtifacts({
  outputDirectory = WATER_RUNTIME_OUTPUT_DIRECTORY,
  built = null,
} = {}) {
  const resolved = built ?? buildWaterRuntimeAssetsArtifacts();
  const mismatches = [];
  const unexpectedEntries = [];
  if (!fs.existsSync(outputDirectory)) {
    for (const fileName of WATER_RUNTIME_ARTIFACT_NAMES) {
      mismatches.push({ fileName, reason: 'output-directory-missing' });
    }
  } else {
    const entries = fs.readdirSync(outputDirectory, { withFileTypes: true });
    for (const entry of entries) {
      if (!WATER_RUNTIME_ARTIFACT_NAMES.includes(entry.name)) {
        unexpectedEntries.push({
          name: entry.name,
          kind: entry.isDirectory() ? 'directory' : 'file-or-other',
        });
      } else if (!entry.isFile()) {
        mismatches.push({
          fileName: entry.name,
          reason: 'non-regular-output-entry',
        });
      }
    }
    unexpectedEntries.sort((left, right) => left.name.localeCompare(right.name));
    for (const fileName of WATER_RUNTIME_ARTIFACT_NAMES) {
      const targetPath = path.join(outputDirectory, fileName);
      if (!fs.existsSync(targetPath)) {
        mismatches.push({ fileName, reason: 'missing' });
        continue;
      }
      const stat = fs.lstatSync(targetPath);
      if (!stat.isFile()) continue;
      const diskBytes = fs.readFileSync(targetPath);
      const expectedBytes = resolved.files[fileName];
      if (!diskBytes.equals(expectedBytes)) {
        mismatches.push({
          fileName,
          reason:
            diskBytes.length !== expectedBytes.length
              ? 'length-mismatch'
              : 'byte-mismatch',
          diskBytes: diskBytes.length,
          expectedBytes: expectedBytes.length,
          diskSha256: sha256(diskBytes),
          expectedSha256: sha256(expectedBytes),
        });
      }
    }
  }
  return {
    ok: mismatches.length === 0 && unexpectedEntries.length === 0,
    checked: WATER_RUNTIME_ARTIFACT_NAMES.length,
    matched: WATER_RUNTIME_ARTIFACT_NAMES.length - mismatches.length,
    mismatches,
    unexpectedEntries,
    outputs: Object.fromEntries(
      WATER_RUNTIME_ARTIFACT_NAMES.map((fileName) => [
        fileName,
        outputEntryManifest(fileName, resolved.files[fileName]),
      ]),
    ),
    built: resolved,
  };
}

export function verifyWaterRuntimeAssetsArtifacts({
  outputDirectory = WATER_RUNTIME_OUTPUT_DIRECTORY,
  built = null,
} = {}) {
  const inspection = inspectWaterRuntimeAssetsArtifacts({
    outputDirectory,
    built,
  });
  if (!inspection.ok) {
    const error = new Error(
      `RF-W025 artifact readback failed: `
      + JSON.stringify({
        mismatches: inspection.mismatches,
        unexpectedEntries: inspection.unexpectedEntries,
      }),
    );
    error.inspection = inspection;
    throw error;
  }
  return {
    ok: true,
    checked: inspection.checked,
    matched: inspection.matched,
    mismatches: [],
    unexpectedEntries: [],
    outputs: inspection.outputs,
  };
}

export function writeWaterRuntimeAssetsArtifacts({
  outputDirectory = WATER_RUNTIME_OUTPUT_DIRECTORY,
  built = null,
} = {}) {
  const resolved = built ?? buildWaterRuntimeAssetsArtifacts();
  if (fs.existsSync(outputDirectory)) {
    const unexpected = fs.readdirSync(outputDirectory)
      .filter((name) => !WATER_RUNTIME_ARTIFACT_NAMES.includes(name));
    if (unexpected.length > 0) {
      throw new Error(
        `RF-W025 output directory contains unexpected entries: `
        + unexpected.sort().join(', '),
      );
    }
  } else {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }
  for (const fileName of WATER_RUNTIME_ARTIFACT_NAMES) {
    const targetPath = path.join(outputDirectory, fileName);
    if (fs.existsSync(targetPath)) {
      const stat = fs.lstatSync(targetPath);
      if (!stat.isFile()) {
        throw new Error(`RF-W025 output path is not a regular file: ${fileName}`);
      }
    }
    fs.writeFileSync(targetPath, resolved.files[fileName]);
  }
  return verifyWaterRuntimeAssetsArtifacts({
    outputDirectory,
    built: resolved,
  });
}

export function parseWaterRuntimeAssetsCliArgs(args = []) {
  const options = {
    help: false,
    write: false,
    verify: false,
    noArg: args.length === 0,
    mode: 'readback',
  };
  for (const argument of args) {
    if (argument === '--help') {
      options.help = true;
    } else if (argument === '--write') {
      options.write = true;
    } else if (argument === '--verify') {
      options.verify = true;
    } else {
      throw new Error(`unknown argument: ${argument}`);
    }
  }
  if (options.help && (options.write || options.verify)) {
    throw new Error('--help cannot be combined with --write or --verify');
  }
  if (options.write && options.verify) {
    throw new Error('--write and --verify cannot be combined');
  }
  if (options.help) {
    options.mode = 'help';
  } else if (options.write) {
    options.mode = 'write';
  } else {
    options.verify = true;
    options.mode = 'readback';
  }
  return options;
}

function buildReport({ mode, built, readback }) {
  return {
    mode,
    task: WATER_RUNTIME_TASK,
    issue: WATER_RUNTIME_ISSUE,
    evidenceIds: ['E94', 'E103', 'E116', 'E133'],
    status: WATER_RUNTIME_STATUS,
    runtimeClaim: false,
    runtimeVisible: 0,
    assertions: built.contract.summary.assertions,
    residualCount: built.contract.summary.residualCount,
    readback: {
      checked: readback.checked,
      matched: readback.matched,
      mismatches: readback.mismatches,
      unexpectedEntries: readback.unexpectedEntries,
    },
    outputs: readback.outputs,
  };
}

function printHelp() {
  process.stdout.write(
    [
      'Usage: node scripts/verify-rf-w025-water-runtime-assets.mjs [--write|--verify|--help]',
      '',
      '  --write   build exact-set artifacts and verify byte-for-byte readback',
      '  --verify  recompute and read back existing artifacts (default)',
      '  --help    show this message',
      '',
    ].join('\n'),
  );
}

function main() {
  const options = parseWaterRuntimeAssetsCliArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  const built = buildWaterRuntimeAssetsArtifacts();
  if (options.write) {
    const readback = writeWaterRuntimeAssetsArtifacts({ built });
    process.stdout.write(
      `${JSON.stringify(buildReport({
        mode: 'write',
        built,
        readback,
      }), null, 2)}\n`,
    );
    return;
  }
  try {
    const readback = verifyWaterRuntimeAssetsArtifacts({ built });
    process.stdout.write(
      `${JSON.stringify(buildReport({
        mode: 'readback',
        built,
        readback,
      }), null, 2)}\n`,
    );
  } catch (error) {
    if (error.inspection) {
      process.stdout.write(
        `${JSON.stringify(buildReport({
          mode: 'readback',
          built,
          readback: error.inspection,
        }), null, 2)}\n`,
      );
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
