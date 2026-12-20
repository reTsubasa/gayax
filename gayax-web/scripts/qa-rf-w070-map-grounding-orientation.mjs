#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  decodeFloat32ArrayBase64,
  decodeUint16ArrayBase64,
} from '../public/character-mesh-format.js';
import { resolveZoneMapArrow } from '../public/zone-map-ux.js';
import { getEnvironmentMeshPackage } from '../src/environment-assets.js';
import {
  RF_W070_ACTIVE_ZONE_IDS,
  RF_W070_GENERATED_AT,
  RF_W070_MANIFEST_SCHEMA,
  RF_W070_OUTDOOR_ZONE_IDS,
  RF_W070_OUTPUT_RELATIVE_PATH,
  RF_W070_SCREENSHOT_POINT,
  RF_W070_WORK_ITEM,
  buildRfW070Manifest,
  buildRfW070Report,
  evaluateArrowContract,
  projectPointToLayerRect,
  rectsEqual,
  renderRfW070Markdown,
  round,
  scanEnvironmentVerticalRay,
  sha256,
  translateSourceRectToWorld,
  validateRfW070Report,
} from '../src/rf-w070-map-grounding-orientation-qa.js';
import { getTerrain } from '../src/terrain.js';
import { getTerrainHeightSampler } from '../src/terrain-height.js';
import { validateRfW057Report } from '../src/rf-w057-all-zone-building-grounding-qa.js';
import { WORLDS } from '../src/worlds.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const defaultRepoRoot = path.resolve(webRoot, '..');
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const ARTIFACT_NAMES = Object.freeze([
  MANIFEST_JSON,
  REPORT_JSON,
  REPORT_MARKDOWN,
]);
const OUTDOOR_ZONE_SET = new Set(RF_W070_OUTDOOR_ZONE_IDS);

export const RF_W070_QA_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w070-map-grounding-orientation.mjs';
export const RF_W070_DEFAULT_OUTPUT_DIRECTORY = path.join(
  defaultRepoRoot,
  ...RF_W070_OUTPUT_RELATIVE_PATH.split('/'),
);
export const RF_W070_DEFAULT_INPUT_PATHS_RELATIVE = Object.freeze({
  w057Report:
    'gayax-web/output/rf-w057-all-zone-building-grounding/report.json',
  w032Report:
    'gayax-web/output/rf-w032-map-seam-diagnostics/report.json',
  mapOrientationReport:
    'gayax-web/output/playwright/map-orientation-qa-report.json',
  mapSeamReport:
    'gayax-web/output/playwright/map-seam-qa-report.json',
  e183Audit:
    'gayax-web/output/reverse-e183-zone49-complete-contract/'
    + 'reachability-and-orientation-audit.json',
  clientMap: 'gayax-web/imports/gayax-client-map.json',
  w063Report:
    'gayax-web/output/forward-rf-w063-building-terrain-visual-qa/report.json',
});

function inputError(message, details = {}) {
  const error = new Error(message);
  error.code = 'RF_W070_INPUT_ERROR';
  error.details = details;
  return error;
}

function errorDetail(error) {
  const code = error?.code ? ` ${error.code}` : '';
  const details = error?.details ? ` ${JSON.stringify(error.details)}` : '';
  return `${error?.message ?? String(error)}${code}${details}`;
}

function displayPath(filePath, repoRoot = defaultRepoRoot) {
  const relative = path.relative(path.resolve(repoRoot), path.resolve(filePath));
  return (relative.startsWith('..') ? path.resolve(filePath) : relative)
    .replaceAll('\\', '/');
}

function sameCounts(left, right) {
  const normalize = (value) => Object.fromEntries(
    Object.entries(value ?? {})
      .map(([key, count]) => [String(key), Number(count)])
      .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey)),
  );
  return JSON.stringify(normalize(left)) === JSON.stringify(normalize(right));
}

function sourceBoundsWithinWorld(sourceBounds, worldBounds, tolerance = 1e-6) {
  return Boolean(
    sourceBounds
    && worldBounds
    && Number(sourceBounds.minX) >= Number(worldBounds.minX) - tolerance
    && Number(sourceBounds.minY) >= Number(worldBounds.minY) - tolerance
    && Number(sourceBounds.maxX) <= Number(worldBounds.maxX) + tolerance
    && Number(sourceBounds.maxY) <= Number(worldBounds.maxY) + tolerance
  );
}

function rectFromLocalRect(localRect) {
  if (!localRect) return null;
  return {
    minX: Number(localRect.x),
    minY: Number(localRect.y),
    maxX: Number(localRect.x) + Number(localRect.width),
    maxY: Number(localRect.y) + Number(localRect.height),
  };
}

function containsPoint(rect, point) {
  return Boolean(
    rect
    && point
    && Number(point.x) >= Number(rect.minX)
    && Number(point.x) <= Number(rect.maxX)
    && Number(point.y) >= Number(rect.minY)
    && Number(point.y) <= Number(rect.maxY)
  );
}

function compactRect(rect) {
  if (!rect) return null;
  return {
    minX: round(rect.minX, 6),
    minY: round(rect.minY, 6),
    maxX: round(rect.maxX, 6),
    maxY: round(rect.maxY, 6),
  };
}

function readJsonInput(filePath, label) {
  const resolved = path.resolve(filePath);
  let stat;
  try {
    stat = fs.lstatSync(resolved);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw inputError(`${label} not found: ${resolved}`, {
        path: resolved,
      });
    }
    throw inputError(`${label} cannot be inspected: ${error?.message ?? error}`, {
      path: resolved,
    });
  }
  if (!stat.isFile()) {
    throw inputError(`${label} is not a regular file: ${resolved}`, {
      path: resolved,
    });
  }
  let buffer;
  try {
    buffer = fs.readFileSync(resolved);
  } catch (error) {
    throw inputError(`${label} cannot be read: ${error?.message ?? error}`, {
      path: resolved,
    });
  }
  let json;
  try {
    json = JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw inputError(`${label} is not valid JSON: ${error?.message ?? error}`, {
      path: resolved,
    });
  }
  return {
    json,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

export function loadLiveRfW070Inputs({
  repoRoot = defaultRepoRoot,
  paths = {},
} = {}) {
  const resolvedRepoRoot = path.resolve(repoRoot);
  const inputKeys = Object.keys(RF_W070_DEFAULT_INPUT_PATHS_RELATIVE);
  const resolvedPaths = Object.fromEntries(inputKeys.map((key) => [
    key,
    path.resolve(
      repoRoot,
      paths[key] ?? RF_W070_DEFAULT_INPUT_PATHS_RELATIVE[key],
    ),
  ]));
  const reads = Object.fromEntries(inputKeys.map((key) => [
    key,
    readJsonInput(resolvedPaths[key], key),
  ]));
  const sourcePins = inputKeys.map((key) => ({
    key,
    path: displayPath(resolvedPaths[key], resolvedRepoRoot),
    bytes: reads[key].bytes,
    sha256: reads[key].sha256,
  }));
  const {
    w057Report,
    w032Report,
    mapOrientationReport,
    mapSeamReport,
    e183Audit,
    clientMap,
    w063Report,
  } = Object.fromEntries(inputKeys.map((key) => [key, reads[key].json]));

  const w057Validation = validateRfW057Report(w057Report);
  if (w057Validation.valid !== true) {
    throw inputError('RF-W057 baseline report failed validation', {
      failures: w057Validation.failures,
    });
  }
  if (
    w057Report.status !== 'FAIL'
    || w057Report.evidenceGrade !== 'C'
    || w057Report.evidenceBoundary?.productChangesApplied !== false
  ) {
    throw inputError('RF-W057 baseline must remain FAIL/C read-only');
  }
  if (
    w032Report.schema !== 'gayax-rf-w032-map-seam-diagnostics-v1'
    || w032Report.summary?.legacySeams !== 29
    || w032Report.summary?.canonical499Seams !== 32
    || w032Report.zones?.length !== 17
  ) {
    throw inputError('RF-W032 seam baseline schema or frozen counts mismatch');
  }
  if (
    mapOrientationReport.schema !== 1
    || mapOrientationReport.expectedOrientation !== 'world-y-down'
    || mapOrientationReport.maps?.length !== 30
  ) {
    throw inputError('map orientation baseline schema or map count mismatch');
  }
  if (
    mapSeamReport.schema !== 'gayax-map-seam-qa-v1'
    || mapSeamReport.status !== 'pass'
    || mapSeamReport.seamCount !== 29
  ) {
    throw inputError('map seam baseline schema or seam count mismatch');
  }
  if (
    e183Audit.schema !== 'gayax.e183.reachability-and-orientation-audit.v1'
    || e183Audit.orientationAudit?.mapCount !== 30
  ) {
    throw inputError('E183 audit schema or orientation map count mismatch');
  }
  if (
    clientMap.schema !== 1
    || clientMap.worldBaseMaps?.length !== 6
    || clientMap.maps?.length !== 30
  ) {
    throw inputError('client map import schema or counts mismatch');
  }
  if (
    w063Report.schema !== 'gayax-rf-w063-building-terrain-visual-qa-v1'
    || w063Report.status !== 'FAIL'
    || w063Report.summary?.probes !== 5
  ) {
    throw inputError('RF-W063 visual baseline schema or probe count mismatch');
  }

  return {
    repoRoot: resolvedRepoRoot,
    paths: resolvedPaths,
    sourcePins,
    w057Report,
    w032Report,
    mapOrientationReport,
    mapSeamReport,
    e183Audit,
    clientMap,
    w063Report,
  };
}

function scanVerticalAtPoint({ world, point, terrainZ }) {
  return scanEnvironmentVerticalRay({
    world,
    point,
    terrainZ,
    meshForAsset: getEnvironmentMeshPackage,
    decodePositions: decodeFloat32ArrayBase64,
    decodeIndices: decodeUint16ArrayBase64,
  });
}

function sceneModelClassMap(w057Report) {
  return new Map(
    (w057Report.models ?? [])
      .filter((model) => model.domain === 'outdoor')
      .map((model) => [String(model.assetId), model.assetClass]),
  );
}

function buildEnvironmentInstanceReconciliation({
  w057Report,
  worlds = WORLDS,
}) {
  const modelClassByAsset = sceneModelClassMap(w057Report);
  const rows = [];
  let mismatchCount = 0;
  let currentInstances = 0;
  let recordedInstances = 0;
  let candidateReferencesChecked = 0;
  let candidateReferenceMismatchCount = 0;

  for (const zoneId of RF_W070_OUTDOOR_ZONE_IDS) {
    const world = worlds.get(zoneId);
    const reportZone = (w057Report.zones ?? []).find(
      (zone) => zone.zoneId === zoneId,
    );
    if (!world || !reportZone) {
      mismatchCount += 1;
      rows.push({
        zoneId,
        present: false,
        mismatchCount: 1,
      });
      continue;
    }
    const records = world.environmentScene?.records ?? [];
    const currentIds = records.map((record) => record.instanceId);
    const recordedIds = Array.isArray(reportZone.instanceIds)
      ? reportZone.instanceIds
      : [];
    const currentSet = new Set(currentIds);
    const recordedSet = new Set(recordedIds);
    const missingFromCurrent = recordedIds.filter(
      (instanceId) => !currentSet.has(instanceId),
    ).sort();
    const extraInCurrent = currentIds.filter(
      (instanceId) => !recordedSet.has(instanceId),
    ).sort();
    const duplicateCurrentCount = currentIds.length - currentSet.size;
    const duplicateRecordedCount = recordedIds.length - recordedSet.size;
    const currentClassCounts = {};
    for (const record of records) {
      const assetClass = modelClassByAsset.get(String(record.assetId));
      if (!assetClass) {
        currentClassCounts['unknown-asset-class'] =
          (currentClassCounts['unknown-asset-class'] ?? 0) + 1;
        continue;
      }
      currentClassCounts[assetClass] =
        (currentClassCounts[assetClass] ?? 0) + 1;
    }
    const classCountsMatch = sameCounts(
      currentClassCounts,
      reportZone.classCounts,
    );
    const recordById = new Map(
      records.map((record) => [record.instanceId, record]),
    );
    const zoneCandidates = (w057Report.groundingCandidates ?? []).filter(
      (candidate) => (
        candidate.domain === 'outdoor'
        && candidate.zoneId === zoneId
      ),
    );
    let zoneCandidateMismatches = 0;
    for (const candidate of zoneCandidates) {
      candidateReferencesChecked += 1;
      const record = recordById.get(candidate.instanceId);
      if (
        !record
        || record.assetId !== candidate.assetId
        || Number(record.sourceZoneId) !== Number(candidate.sourceZoneId)
        || modelClassByAsset.get(String(record.assetId)) !== candidate.assetClass
      ) {
        zoneCandidateMismatches += 1;
        candidateReferenceMismatchCount += 1;
      }
    }
    const zoneMismatchCount =
      (currentIds.length === recordedIds.length ? 0 : 1)
      + missingFromCurrent.length
      + extraInCurrent.length
      + duplicateCurrentCount
      + duplicateRecordedCount
      + (classCountsMatch ? 0 : 1)
      + zoneCandidateMismatches;
    mismatchCount += zoneMismatchCount;
    currentInstances += currentIds.length;
    recordedInstances += recordedIds.length;
    rows.push({
      zoneId,
      label: world.name,
      currentInstanceCount: currentIds.length,
      recordedInstanceCount: recordedIds.length,
      missingFromCurrentCount: missingFromCurrent.length,
      extraInCurrentCount: extraInCurrent.length,
      duplicateCurrentCount,
      duplicateRecordedCount,
      currentClassCounts,
      recordedClassCounts: reportZone.classCounts,
      classCountsMatch,
      zoneCandidateReferencesChecked: zoneCandidates.length,
      zoneCandidateMismatchCount: zoneCandidateMismatches,
      mismatchCount: zoneMismatchCount,
      missingFromCurrent,
      extraInCurrent,
    });
  }

  return {
    schema: 'gayax-rf-w070-environment-instance-reconciliation-v1',
    outdoorZoneCount: rows.length,
    currentInstances,
    recordedInstances,
    candidateReferencesChecked,
    candidateReferenceMismatchCount,
    mismatchCount,
    rows,
  };
}

function buildZoneRows({ w057Report, worlds = WORLDS }) {
  const reportByZone = new Map(
    (w057Report.zones ?? []).map((zone) => [zone.zoneId, zone]),
  );
  const modelClassByAsset = sceneModelClassMap(w057Report);
  return RF_W070_ACTIVE_ZONE_IDS.map((zoneId) => {
    const world = worlds.get(zoneId);
    const terrain = getTerrain(zoneId);
    const reportZone = reportByZone.get(zoneId);
    const records = world?.environmentScene?.records ?? [];
    const runtimeLayers = world?.clientMap?.baseMapRuntime?.layers ?? [];
    const authority = world?.clientMap?.baseMapRenderAuthority ?? null;
    const coverage = world?.clientMap?.baseMapRuntime?.coverage ?? null;
    const classCounts = {};
    for (const record of records) {
      const assetClass =
        modelClassByAsset.get(String(record.assetId)) ?? 'unknown-asset-class';
      classCounts[assetClass] = (classCounts[assetClass] ?? 0) + 1;
    }
    const mapPlan = runtimeLayers.length > 0
      ? {
        mode: 'base-map-runtime',
        label:
          `${runtimeLayers.length} 层 ${world.clientMap.baseMapRuntime.composition}`
          + ` / ${round(coverage?.coverageRatio, 6) ?? 'n/a'}`,
        status: world.clientMap.status ?? null,
        baseLayerCount: world.clientMap.baseMapLayers?.length ?? 0,
        runtimeLayerCount: runtimeLayers.length,
        canonicalLayerCount: authority?.canonicalLayerCount ?? 0,
        rawRendererLayerCount: authority?.rawRendererLayerCount ?? 0,
        composition: world.clientMap.baseMapRuntime.composition ?? null,
        activationState:
          world.clientMap.baseMapRuntime.activationState ?? null,
        rendererActivated:
          world.clientMap.baseMapRuntime.rendererActivated ?? false,
        authorityRendererActivated: authority?.rendererActivated ?? null,
        authorityActivationState: authority?.activationState ?? null,
        coverageRatio: round(coverage?.coverageRatio, 6),
      }
      : {
        mode: 'terrain-fallback',
        label: 'terrain-fallback',
        status: 'no-base-map',
        baseLayerCount: 0,
        runtimeLayerCount: 0,
        canonicalLayerCount: 0,
        rawRendererLayerCount: 0,
        composition: 'none',
        activationState: 'no-base-map',
        rendererActivated: false,
        authorityRendererActivated: false,
        authorityActivationState: 'no-base-map',
        coverageRatio: null,
      };
    const sourceZoneIds = [...new Set(
      records.map((record) => String(record.sourceZoneId)),
    )].sort((left, right) => Number(left) - Number(right));
    const assetIds = [...new Set(
      records.map((record) => String(record.assetId)),
    )].sort();
    return {
      zoneId,
      label: world?.name ?? reportZone?.label ?? zoneId,
      kind: OUTDOOR_ZONE_SET.has(zoneId) ? 'outdoor' : 'interior',
      terrain: {
        present: Boolean(terrain),
        available: Boolean(terrain),
        source: terrain?.source ?? null,
        mapWidth: terrain?.mapWidth ?? null,
        mapHeight: terrain?.mapHeight ?? null,
        evidenceLevel: terrain ? 'A' : null,
      },
      w057: {
        status: reportZone?.status ?? 'MISSING',
        failureCodes: [...(reportZone?.failureCodes ?? [])],
        groundingCandidateCount: reportZone?.groundingCandidateCount ?? 0,
        overlapCandidateCount: reportZone?.overlapCandidateCount ?? 0,
        unresolvedCount: reportZone?.unresolvedCount ?? 0,
        triggerCounts: { ...(reportZone?.triggerCounts ?? {}) },
        classCounts: { ...(reportZone?.classCounts ?? {}) },
      },
      scene: {
        environmentInstances: records.length,
        uniqueAssetCount: assetIds.length,
        sourceZoneIds,
        classCounts,
      },
      map: mapPlan,
      spawn: world?.spawn
        ? {
          x: round(world.spawn.x, 6),
          y: round(world.spawn.y, 6),
        }
        : null,
      portalCount: world?.portals?.length ?? 0,
    };
  });
}

function buildScreenshotIncident({
  worlds = WORLDS,
  w057Report,
  point = RF_W070_SCREENSHOT_POINT,
}) {
  const zoneId = String(point.zoneId);
  const world = worlds.get(zoneId);
  const terrain = getTerrain(zoneId);
  const sampler = terrain ? getTerrainHeightSampler(terrain) : null;
  const terrainSample = sampler?.sample(point.x, point.y) ?? null;
  const terrainZ = terrainSample?.z ?? null;
  if (!world || !sampler || !Number.isFinite(terrainZ)) {
    throw inputError(`screenshot incident terrain unavailable for Zone ${zoneId}`);
  }
  const rayScan = scanVerticalAtPoint({
    world,
    point: { x: point.x, y: point.y },
    terrainZ,
  });
  if (rayScan.hits.length !== 1) {
    throw inputError(
      `screenshot incident expected exactly one ray hit, got ${rayScan.hits.length}`,
    );
  }
  const hit = rayScan.hits[0];
  const w057Candidate = (w057Report.groundingCandidates ?? []).find(
    (candidate) => candidate.instanceId === hit.instanceId,
  ) ?? null;
  const w057CandidateMatched = Boolean(
    w057Candidate
    && w057Candidate.assetId === hit.assetId
    && w057Candidate.sourceZoneId === hit.sourceZoneId
    && w057Candidate.triggers?.bridgeCandidate === true
  );
  if (!w057CandidateMatched) {
    throw inputError(
      `screenshot incident hit does not reconcile with W057 candidate: ${hit.instanceId}`,
    );
  }
  return {
    point: {
      zoneId,
      x: point.x,
      y: point.y,
      label: point.label ?? 'user-report point',
    },
    terrainZ: round(terrainZ, 4),
    terrainSample: {
      raw: round(terrainSample.raw, 6),
      source: terrainSample.source,
      evidenceLevel: terrainSample.evidenceLevel,
      gridX: round(terrainSample.gridX, 6),
      gridY: round(terrainSample.gridY, 6),
    },
    rayScan,
    w057CandidateMatched,
    w057Candidate: {
      instanceId: w057Candidate.instanceId,
      assetId: w057Candidate.assetId,
      assetClass: w057Candidate.assetClass,
      sourceZoneId: w057Candidate.sourceZoneId,
      elevationWorld: w057Candidate.elevationWorld,
      severityMeters: w057Candidate.severityMeters,
      triggers: { ...w057Candidate.triggers },
      triggerCodes: [...w057Candidate.triggerCodes],
      triage: w057Candidate.triage ?? null,
      requiredNextEvidence: [...(w057Candidate.requiredNextEvidence ?? [])],
    },
    classification: {
      confirmedCurrentWebRayHit: true,
      confirmedOriginalDefect: false,
      productFixAuthorized: false,
      sourceElevationPreserved:
        Math.abs(Number(hit.elevationWorld) - 40.5039) < 0.0001,
      originalRuntimeVisualEvidence: false,
      note:
        '当前 Web 几何可复算为桥面三角面高出权威地形 5.4856m；缺少原版同机位/'
        + 'D3D8 深度/场景碰撞证据，不能据此平移桥体或改写源高程。',
    },
  };
}

function spawnSummary(row) {
  if (row.hits.length === 0) {
    return '出生点地表上方无环境三角面交点';
  }
  const aboveGround = row.hits.filter(
    (hit) => Number(hit.clearanceMeters) >= 0,
  ).length;
  if (aboveGround === 0) {
    return (
      `${row.hits.length} 个交点均低于权威地形，属于桥体穿地候选，`
      + '不是地表上方的 spawn 阻挡'
    );
  }
  return `${row.hits.length} 个交点中 ${aboveGround} 个位于地表或上方`;
}

function buildSpawnSweep({ worlds = WORLDS } = {}) {
  const rows = RF_W070_OUTDOOR_ZONE_IDS.map((zoneId) => {
    const world = worlds.get(zoneId);
    const terrain = getTerrain(zoneId);
    const sampler = terrain ? getTerrainHeightSampler(terrain) : null;
    const point = world?.spawn ?? null;
    const terrainSample =
      sampler && point ? sampler.sample(point.x, point.y) : null;
    const terrainZ = Number.isFinite(terrainSample?.z)
      ? terrainSample.z
      : null;
    const rayScan = world && point && Number.isFinite(terrainZ)
      ? scanVerticalAtPoint({ world, point, terrainZ })
      : {
        zoneId,
        point,
        terrainZ,
        recordsConsidered: 0,
        recordsWithinWorldAabb: 0,
        recordsDecoded: 0,
        trianglesTested: 0,
        hits: [],
      };
    const layers = world?.clientMap?.baseMapRuntime?.layers ?? [];
    const coveringLayers = layers
      .filter((layer) => containsPoint(layer.worldRect, point))
      .map((layer) => String(layer.id));
    const row = {
      zoneId,
      label: world?.name ?? zoneId,
      point: point
        ? { x: round(point.x, 6), y: round(point.y, 6) }
        : null,
      terrainZ: round(terrainZ, 4),
      terrainSource: terrainSample?.source ?? null,
      coveringBaseMapLayers: coveringLayers,
      recordsConsidered: rayScan.recordsConsidered,
      recordsWithinWorldAabb: rayScan.recordsWithinWorldAabb,
      recordsDecoded: rayScan.recordsDecoded,
      trianglesTested: rayScan.trianglesTested,
      hits: rayScan.hits,
      aboveGroundHitCount: rayScan.hits.filter(
        (hit) => Number(hit.clearanceMeters) >= 0,
      ).length,
      productFixAuthorized: false,
    };
    row.summary = spawnSummary(row);
    return row;
  });
  return {
    zoneCount: rows.length,
    hitCount: rows.reduce((total, row) => total + row.hits.length, 0),
    aboveGroundHitCount: rows.reduce(
      (total, row) => total + row.aboveGroundHitCount,
      0,
    ),
    rows,
  };
}

function buildMapAlignment({
  worlds = WORLDS,
  orientationReport,
  e183Audit,
  clientMap,
  screenshotPoint = RF_W070_SCREENSHOT_POINT,
}) {
  const orientationById = new Map(
    (orientationReport.maps ?? []).map((entry) => [
      String(entry.sourceZoneId),
      entry,
    ]),
  );
  const originalMapById = new Map(
    (clientMap.maps ?? []).map((entry) => [
      String(entry.sourceZoneId),
      entry,
    ]),
  );
  const outdoorWorlds = [];
  let validatedLayerCount = 0;
  let translatedLayerCount = 0;
  let localRectMatchCount = 0;
  let sourceAuthorityMatchCount = 0;
  let originalAuthorityLayerCount = 0;
  let sharedCanonicalExtraLayerCount = 0;
  let screenshotLayerId = null;
  let screenshotLayer = null;
  let screenshotLayerMatches = [];
  let screenshotProjection = null;

  for (const zoneId of RF_W070_OUTDOOR_ZONE_IDS) {
    const world = worlds.get(zoneId);
    if (!world) {
      throw inputError(`outdoor world missing for map alignment: ${zoneId}`);
    }
    const serverBounds = world.original?.server?.bounds;
    const sceneBounds = world.environmentScene?.bounds;
    const runtimeLayers = world.clientMap?.baseMapRuntime?.layers ?? [];
    const clientWorldMap = (clientMap.worldBaseMaps ?? []).find(
      (entry) => String(entry.worldZoneId) === zoneId,
    ) ?? null;
    const originalLayerBySourceZone = new Map(
      (clientWorldMap?.layers ?? []).map((entry) => [
        String(entry.sourceZoneId),
        entry,
      ]),
    );
    const layerRows = runtimeLayers.map((layer) => {
      const layerId = String(layer.id);
      const sourceZoneId = String(layer.sourceZoneId);
      const originalLayer = originalLayerBySourceZone.get(sourceZoneId) ?? null;
      const originalMap = originalMapById.get(sourceZoneId) ?? null;
      const orientationEntry = orientationById.get(sourceZoneId) ?? null;
      const sourceAuthorityBounds =
        originalLayer?.bounds ?? originalMap?.sourceBounds ?? null;
      const sourceAuthorityWorldZoneId =
        originalLayer?.worldZoneId
        ?? orientationEntry?.worldZoneId
        ?? originalMap?.worldZoneId
        ?? null;
      const translated = translateSourceRectToWorld(
        layer.bounds,
        serverBounds,
      );
      const translatedSourceAuthority =
        sourceAuthorityBounds
          ? translateSourceRectToWorld(sourceAuthorityBounds, serverBounds)
          : null;
      const localRect = rectFromLocalRect(layer.localRect);
      const isOriginal = Boolean(originalLayer);
      if (isOriginal) originalAuthorityLayerCount += 1;
      else sharedCanonicalExtraLayerCount += 1;
      const sourceBoundsMatch =
        Boolean(sourceAuthorityBounds)
        && rectsEqual(layer.bounds, sourceAuthorityBounds);
      const sourceAuthorityRectMatch =
        Boolean(translatedSourceAuthority)
        && rectsEqual(translatedSourceAuthority, layer.worldRect);
      const sourceBoundsTranslated = rectsEqual(translated, layer.worldRect);
      const localRectMatchesWorldRect = rectsEqual(localRect, layer.worldRect);
      const withinParentWorld = sourceBoundsWithinWorld(
        layer.bounds,
        serverBounds,
      );
      const imageSize = orientationEntry?.imageSize ?? null;
      const headerSize = layer.header
        ? [layer.header.width, layer.header.height]
        : null;
      const imageSizeMatches = Boolean(
        imageSize
        && headerSize
        && imageSize[0] === headerSize[0]
        && imageSize[1] === headerSize[1]
      );
      const orientationMatches = Boolean(
        orientationEntry
        && orientationEntry.orientation === 'world-y-down'
        && orientationEntry.metadataPass === true
        && String(orientationEntry.worldZoneId)
          === String(sourceAuthorityWorldZoneId),
      );
      if (sourceBoundsTranslated) translatedLayerCount += 1;
      if (localRectMatchesWorldRect) localRectMatchCount += 1;
      if (
        sourceBoundsMatch
        && sourceAuthorityRectMatch
        && sourceAuthorityWorldZoneId !== null
      ) {
        sourceAuthorityMatchCount += 1;
      }
      validatedLayerCount += 1;
      return {
        layerId,
        sourceZoneId,
        sourceZoneName: layer.sourceZoneName ?? null,
        sourceAuthority: isOriginal
          ? 'legacy-parent-layer'
          : 'shared-canonical-source-layer',
        sourceAuthorityWorldZoneId:
          sourceAuthorityWorldZoneId === null
            ? null
            : String(sourceAuthorityWorldZoneId),
        sourceBounds: compactRect(layer.bounds),
        translatedSourceRect: translated,
        actualWorldRect: compactRect(layer.worldRect),
        actualLocalRect: localRect,
        imageSize,
        headerSize,
        mappingBasis: layer.mappingBasis ?? null,
        checks: {
          sourceBoundsWithinParentWorld: withinParentWorld,
          sourceBoundsTranslatedToActualWorldRect: sourceBoundsTranslated,
          localRectMatchesWorldRect,
          sourceAuthorityBoundsMatch: sourceBoundsMatch,
          sourceAuthorityRectMatch,
          sourceImageSizeMatches: imageSizeMatches,
          orientationMetadataMatches: orientationMatches,
        },
      };
    });
    if (zoneId === String(screenshotPoint.zoneId)) {
      const matches = layerRows.filter(
        (row) => row.actualWorldRect
          && containsPoint(row.actualWorldRect, screenshotPoint),
      );
      screenshotLayerMatches = matches;
      if (matches.length > 0) {
        screenshotLayerId = matches[0].layerId;
        screenshotLayer = matches[0];
        const imageWidth = screenshotLayer.headerSize?.[0] ?? 1024;
        const imageHeight = screenshotLayer.headerSize?.[1] ?? 1024;
        screenshotProjection = projectPointToLayerRect(
          screenshotPoint,
          screenshotLayer.actualWorldRect,
          { imageWidth, imageHeight },
        );
      }
    }
    const checks = {
      serverBoundsMatchSceneBounds: rectsEqual(serverBounds, sceneBounds),
      runtimeLayersPresent: layerRows.length > 0,
      allLayerSourceBoundsTranslated: layerRows.every(
        (row) => row.checks.sourceBoundsTranslatedToActualWorldRect,
      ),
      allLayerLocalRectsMatchWorldRects: layerRows.every(
        (row) => row.checks.localRectMatchesWorldRect,
      ),
      allSourceBoundsWithinParentWorld: layerRows.every(
        (row) => row.checks.sourceBoundsWithinParentWorld,
      ),
      allRuntimeLayersMatchSourceAuthority: layerRows.every(
        (row) => (
          row.checks.sourceAuthorityBoundsMatch
          && row.checks.sourceAuthorityRectMatch
          && row.checks.sourceAuthorityWorldZoneId !== null
        ),
      ),
      allRuntimeLayersMatchOrientationMetadata: layerRows.every(
        (row) => row.checks.orientationMetadataMatches,
      ),
      allRuntimeLayerImageSizesMatch: layerRows.every(
        (row) => row.checks.sourceImageSizeMatches,
      ),
    };
    outdoorWorlds.push({
      zoneId,
      label: world.name,
      serverBounds: compactRect(serverBounds),
      sceneBounds: compactRect(sceneBounds),
      runtimeSourceField: world.clientMap?.baseMapRuntime?.sourceField ?? null,
      composition: world.clientMap?.baseMapRuntime?.composition ?? null,
      activationState:
        world.clientMap?.baseMapRuntime?.activationState ?? null,
      rendererActivated:
        world.clientMap?.baseMapRuntime?.rendererActivated ?? false,
      baseLayerCount: world.clientMap?.baseMapLayers?.length ?? 0,
      runtimeLayerCount: layerRows.length,
      coverageRatio: round(
        world.clientMap?.baseMapRuntime?.coverage?.coverageRatio,
        6,
      ),
      originalAuthorityLayerCount: layerRows.filter(
        (row) => row.sourceAuthority === 'legacy-parent-layer',
      ).length,
      sharedCanonicalExtraLayerCount: layerRows.filter(
        (row) => row.sourceAuthority === 'shared-canonical-source-layer',
      ).length,
      checks,
      layers: layerRows,
    });
  }

  const villageAnchors = (orientationReport.villageAnchorAlignment ?? []).map(
    (anchor) => {
      const mapEntry = orientationById.get(String(anchor.mapId));
      const worldZoneId = String(mapEntry?.worldZoneId ?? '');
      const world = worlds.get(worldZoneId);
      const bounds = world?.original?.server?.bounds ?? null;
      if (!world || !bounds || !anchor.spawn?.world || !anchor.portal?.world) {
        return {
          sourceZoneId: String(anchor.zoneId),
          mapId: String(anchor.mapId),
          worldZoneId,
          villageName: anchor.villageName,
          pass: false,
          error: 'anchor-world-or-bounds-missing',
        };
      }
      const translatedSpawn = translateSourceRectToWorld(
        {
          minX: anchor.spawn.world.x,
          minY: anchor.spawn.world.y,
          maxX: anchor.spawn.world.x,
          maxY: anchor.spawn.world.y,
        },
        bounds,
      );
      const translatedPortal = translateSourceRectToWorld(
        {
          minX: anchor.portal.world.x,
          minY: anchor.portal.world.y,
          maxX: anchor.portal.world.x,
          maxY: anchor.portal.world.y,
        },
        bounds,
      );
      const actualPortal = world.starterVillage?.portalCoordinates ?? null;
      const spawnDelta = {
        x: round(translatedSpawn.minX - world.spawn.x, 6),
        y: round(translatedSpawn.minY - world.spawn.y, 6),
      };
      const portalDelta = actualPortal
        ? {
          x: round(translatedPortal.minX - actualPortal.x, 6),
          y: round(translatedPortal.minY - actualPortal.y, 6),
        }
        : { x: null, y: null };
      const spawnMatches = Boolean(
        Math.abs(spawnDelta.x) <= 0.01
        && Math.abs(spawnDelta.y) <= 0.01,
      );
      const portalMatches = Boolean(
        actualPortal
        && Math.abs(portalDelta.x) <= 0.001
        && Math.abs(portalDelta.y) <= 0.001,
      );
      return {
        sourceZoneId: String(anchor.zoneId),
        mapId: String(anchor.mapId),
        worldZoneId,
        villageName: anchor.villageName,
        legacySpawn: {
          x: round(anchor.spawn.world.x, 6),
          y: round(anchor.spawn.world.y, 6),
        },
        translatedSpawn: {
          x: round(translatedSpawn.minX, 6),
          y: round(translatedSpawn.minY, 6),
        },
        actualSpawn: {
          x: round(world.spawn.x, 6),
          y: round(world.spawn.y, 6),
        },
        spawnDelta,
        legacyPortal: {
          x: round(anchor.portal.world.x, 6),
          y: round(anchor.portal.world.y, 6),
        },
        translatedPortal: {
          x: round(translatedPortal.minX, 6),
          y: round(translatedPortal.minY, 6),
        },
        actualPortal: actualPortal
          ? { x: actualPortal.x, y: actualPortal.y }
          : null,
        portalDelta,
        checks: {
          orientationReportAnchorPass: anchor.pass === true,
          spawnMatchesTranslatedLegacy: spawnMatches,
          portalMatchesTranslatedLegacy: portalMatches,
        },
        pass: anchor.pass === true && spawnMatches && portalMatches,
      };
    },
  );

  if (
    screenshotLayerMatches.length !== 1
    || !screenshotLayer
    || !screenshotProjection
  ) {
    throw inputError(
      'screenshot point must resolve to exactly one runtime map layer',
      { matches: screenshotLayerMatches.map((row) => row.layerId) },
    );
  }
  const imageWidth = screenshotLayer.headerSize?.[0] ?? 1024;
  const imageHeight = screenshotLayer.headerSize?.[1] ?? 1024;
  const horizontalMirror = {
    pixel: {
      x: imageWidth - 1 - screenshotProjection.pixel.x,
      y: screenshotProjection.pixel.y,
    },
    rejected:
      imageWidth - 1 - screenshotProjection.pixel.x
      !== screenshotProjection.pixel.x,
    reason: 'horizontal mirror contradicts source bounds and Y-down layout',
  };
  const verticalMirror = {
    pixel: {
      x: screenshotProjection.pixel.x,
      y: imageHeight - 1 - screenshotProjection.pixel.y,
    },
    rejected:
      imageHeight - 1 - screenshotProjection.pixel.y
      !== screenshotProjection.pixel.y,
    reason: 'legacy north-up / vertical mirror contradicted by orientation QA',
  };
  const arrowContract = evaluateArrowContract();
  const legacyRejectedCount =
    orientationReport.legacyYUpNegativeSamples?.filter(
      (sample) => sample.accepted === false,
    ).length ?? 0;
  const orientationChecks = orientationReport.checks ?? {};
  const orientationMapsValid = (orientationReport.maps ?? []).every(
    (entry) => (
      entry.orientation === 'world-y-down'
      && entry.metadataPass === true
      && entry.legacyYUpSample?.accepted === false
    ),
  );
  const e183Orientation = e183Audit.orientationAudit ?? {};
  const villageAnchorsPass = villageAnchors.length === 3
    && villageAnchors.every((entry) => entry.pass === true);
  const checks = {
    outdoorWorldCount: outdoorWorlds.length === 6,
    mapLayerEntryCount: validatedLayerCount === 31,
    serverBoundsMatchSceneBounds:
      outdoorWorlds.every((world) => (
        world.checks.serverBoundsMatchSceneBounds
      )),
    runtimeLayersPresent:
      outdoorWorlds.every((world) => world.checks.runtimeLayersPresent),
    allLayerSourceBoundsTranslated:
      translatedLayerCount === validatedLayerCount,
    allLayerLocalRectsMatchWorldRects:
      localRectMatchCount === validatedLayerCount,
    allRuntimeLayersMatchSourceAuthority:
      sourceAuthorityMatchCount === validatedLayerCount,
    allRuntimeLayersMatchOrientationMetadata:
      outdoorWorlds.every((world) => (
        world.checks.allRuntimeLayersMatchOrientationMetadata
      )),
    allRuntimeLayerImageSizesMatch:
      outdoorWorlds.every((world) => (
        world.checks.allRuntimeLayerImageSizesMatch
      )),
    allParentWorldBoundsMatchSceneBounds:
      outdoorWorlds.every((world) => (
        world.checks.serverBoundsMatchSceneBounds
      )),
    sourceOrientationMetadataAligned:
      orientationReport.maps?.length === 30
      && orientationReport.summary?.metadataAligned === 30
      && orientationMapsValid,
    legacyYUpRejected:
      orientationReport.legacyOrientationRejected === 'north-up'
      && orientationReport.legacyYUpNegativeSamples?.length === 30
      && legacyRejectedCount === 30
      && orientationChecks.allLegacyYUpSamplesRejected === true,
    villageAnchorsAligned:
      orientationReport.summary?.villageAnchorsPassed === 3
      && orientationChecks.allVillagesAligned === true
      && villageAnchorsPass,
    renderChainConsistent:
      orientationReport.summary?.renderChainChecksPassed === 5
      && orientationReport.summary?.renderChainChecksTotal === 5
      && orientationChecks.renderChainConsistent === true,
    e183OrientationCrossCheck:
      e183Orientation.mapCount === 30
      && e183Orientation.expectedOrientation === 'world-y-down'
      && e183Orientation.qaChecks?.allMapMetadataAligned === true
      && e183Orientation.qaChecks?.allLegacyYUpSamplesRejected === true
      && e183Orientation.qaChecks?.allVillagesAligned === true,
    screenshotLayerResolved:
      screenshotLayerMatches.length === 1
      && screenshotLayerId === '201',
    screenshotProjectionExpected:
      screenshotProjection.inside === true
      && screenshotProjection.pixel.x === 724
      && screenshotProjection.pixel.y === 345,
    mirrorNegativesRejected:
      horizontalMirror.rejected === true
      && verticalMirror.rejected === true
      && horizontalMirror.pixel.x === 299
      && verticalMirror.pixel.y === 678,
    arrowDirectionContractPassed: arrowContract.passed === true,
  };

  return {
    expectedOrientation: 'world-y-down',
    coordinateContract: {
      mapPixelMapping:
        'u=(worldX-minX)/width; v=(worldY-minY)/height; y-down',
      outdoorNifTransform: {
        formula: '(x,y,z)->(x,z,y)',
        determinant: -1,
        winding: 'reversed-to-compensate-reflection',
      },
      characterAndObjectNifTransform: {
        formula: '(x,y,z)->(x,z,-y)',
        determinant: 1,
      },
      legacyOrientationRejected: 'north-up',
      arrowFormula: 'Math.atan2(normalizedX, -normalizedY)',
      arrowSource: resolveZoneMapArrow.name,
    },
    summary: {
      outdoorWorlds: outdoorWorlds.length,
      mapLayerEntriesValidated: validatedLayerCount,
      translatedLayerCount,
      localRectMatchCount,
      originalAuthorityLayerCount,
      sharedCanonicalExtraLayerCount,
      sourceAuthorityMatchedLayerCount: sourceAuthorityMatchCount,
      uniqueOriginalMaps: orientationReport.maps?.length ?? 0,
    },
    orientationSummary: {
      maps: orientationReport.summary?.maps ?? 0,
      metadataAligned: orientationReport.summary?.metadataAligned ?? 0,
      legacyYUpSamplesRejected:
        orientationReport.summary?.legacyYUpSamplesRejected ?? 0,
      warmthSupportingYDown:
        orientationReport.summary?.warmthSupportingYDown ?? 0,
      warmthInconclusive:
        orientationReport.summary?.warmthInconclusive ?? 0,
      villageAnchorsPassed:
        orientationReport.summary?.villageAnchorsPassed ?? 0,
      renderChainChecksPassed:
        orientationReport.summary?.renderChainChecksPassed ?? 0,
      renderChainChecksTotal:
        orientationReport.summary?.renderChainChecksTotal ?? 0,
      e183MapCount: e183Orientation.mapCount ?? 0,
    },
    checks,
    outdoorWorlds,
    villageAnchors,
    screenshotPoint: {
      zoneId: String(screenshotPoint.zoneId),
      x: screenshotPoint.x,
      y: screenshotPoint.y,
    },
    screenshotPointProjection: {
      layerId: screenshotLayerId,
      layerSourceZoneId: screenshotLayer.sourceZoneId,
      imageSize: screenshotLayer.headerSize,
      sourceBounds: screenshotLayer.sourceBounds,
      translatedSourceRect: screenshotLayer.translatedSourceRect,
      actualWorldRect: screenshotLayer.actualWorldRect,
      projection: screenshotProjection,
      pixel: screenshotProjection.pixel,
      normalized: screenshotProjection.normalized,
      mirrorNegatives: {
        horizontal: horizontalMirror,
        vertical: verticalMirror,
      },
    },
    arrowContract,
    e183OrientationCrossCheck: {
      expectedOrientation: e183Orientation.expectedOrientation ?? null,
      mapCount: e183Orientation.mapCount ?? null,
      qaChecks: { ...(e183Orientation.qaChecks ?? {}) },
      qaSummary: { ...(e183Orientation.qaSummary ?? {}) },
      indoorTransformContract:
        e183Orientation.indoorTransformContract ?? null,
      runtimeClaim: e183Orientation.runtimeClaim ?? null,
    },
  };
}

function buildSeamAudit({ w032Report, mapSeamReport, e183Audit, worlds = WORLDS }) {
  const world499 = worlds.get('499');
  const map499 = world499?.clientMap ?? null;
  const runtime = map499?.baseMapRuntime ?? null;
  const authority = map499?.baseMapRenderAuthority ?? null;
  const authorityMismatch = Boolean(
    runtime?.layers?.length === 11
    && authority?.rawRendererLayerCount === 10
    && authority?.canonicalLayerCount === 11
    && runtime?.rendererActivated === true
    && authority?.rendererActivated === false
  );
  const w032Summary = w032Report.summary ?? {};
  const seamQaChecksPassed = (mapSeamReport.shaderChecks ?? []).filter(
    (check) => check.passed === true,
  ).length;
  const screenshotChecksPassed = (mapSeamReport.screenshotSamples ?? []).filter(
    (sample) => sample.passed === true,
  ).length;
  const e183Seam = e183Audit.seamAndCompositionCrossCheck ?? {};
  const e183RatioMatches =
    Math.abs(
      Number(e183Seam.seam407To410PngMismatchRatio)
      - Number(w032Summary.seam407To410Ratio),
    ) < 0.001;
  return {
    sourceReports: {
      w032: {
        schema: w032Report.schema,
        status: w032Report.status,
        issue: w032Report.issue,
        generatedAt: w032Report.generatedAt,
      },
      mapSeamQa: {
        schema: mapSeamReport.schema,
        status: mapSeamReport.status,
        mode: mapSeamReport.mode,
        generatedAt: mapSeamReport.generatedAt,
      },
      e183: {
        schema: e183Audit.schema,
        status: e183Audit.status,
        round: e183Audit.round,
        generatedAt: e183Audit.generatedAt,
      },
    },
    summary: {
      zones: w032Summary.zones,
      outdoorZones: w032Summary.outdoorZones,
      interiorZones: w032Summary.interiorZones,
      screenshots: w032Summary.screenshots,
      focusSeams: w032Summary.focusSeams,
      legacySeams: w032Summary.legacySeams,
      canonical499Seams: w032Summary.canonical499Seams,
      seam407To410Ratio: w032Summary.seam407To410Ratio,
      e140Closed: w032Summary.e140Closed,
      withinRunPixelStable: w032Summary.withinRunPixelStable,
      allChecksPassed: w032Summary.allChecksPassed,
      diagnosticsClean: w032Summary.diagnosticsClean,
      clean: w032Summary.clean,
      mapSeamQaStatus: mapSeamReport.status,
      mapSeamQaSeamCount: mapSeamReport.seamCount,
      shaderChecksPassed: seamQaChecksPassed,
      shaderChecksTotal: mapSeamReport.shaderChecks?.length ?? 0,
      screenshotSamplesPassed: screenshotChecksPassed,
      screenshotSamplesTotal: mapSeamReport.screenshotSamples?.length ?? 0,
      canonical499CoverageRatio: e183Seam.canonical499CoverageRatio,
      base410ExactRgbPixels: e183Seam.base410ExactRgbPixels,
      base410TotalPixels: e183Seam.base410TotalPixels,
      e183Classification: e183Seam.classification,
      e183RuntimeClosed: e183Seam.runtimeClosed,
    },
    checks: {
      w032SummaryFrozen:
        w032Summary.legacySeams === 29
        && w032Summary.canonical499Seams === 32
        && Math.abs(Number(w032Summary.seam407To410Ratio) - 2.35) < 0.001,
      mapSeamQaPassed:
        mapSeamReport.status === 'pass'
        && mapSeamReport.seamCount === 29
        && (mapSeamReport.failures?.length ?? -1) === 0,
      allShaderChecksPassed:
        seamQaChecksPassed === mapSeamReport.shaderChecks?.length
        && seamQaChecksPassed === 10,
      allScreenshotSamplesPassed:
        screenshotChecksPassed === mapSeamReport.screenshotSamples?.length
        && screenshotChecksPassed === 4,
      e183RatioMatches,
      canonical499RuntimeClosed: e183Seam.runtimeClosed,
    },
    canonical499AuthorityMismatch: {
      mismatch: authorityMismatch,
      runtimeLayerCount: runtime?.layers?.length ?? 0,
      runtimeComposition: runtime?.composition ?? null,
      runtimeActivationState: runtime?.activationState ?? null,
      runtimeRendererActivated: runtime?.rendererActivated ?? null,
      authorityRawRendererLayerCount:
        authority?.rawRendererLayerCount ?? null,
      authorityCanonicalLayerCount:
        authority?.canonicalLayerCount ?? null,
      authorityRendererActivated:
        authority?.rendererActivated ?? null,
      authorityActivationState:
        authority?.activationState ?? null,
      runtimeLayerIds: (runtime?.layers ?? []).map((layer) => String(layer.id)),
      reason:
        '499 运行态已上传 11 层 canonical 图层，但 baseMapRenderAuthority 仍声明 '
        + '10 层且 rendererActivated=false；保留 authority/runtime 差异，不据'
        + '此改写地图。',
    },
    e183SeamAndCompositionCrossCheck: { ...e183Seam },
    residuals: structuredClone(w032Report.residualLedger ?? []),
    boundaries: structuredClone(w032Report.boundaries ?? []),
  };
}

function compactCandidate(candidate) {
  const isInterior = candidate.domain === 'interior';
  return {
    domain: candidate.domain,
    zoneId: String(candidate.zoneId),
    instanceId: candidate.instanceId
      ?? `${candidate.zoneId}:r${candidate.recordIndex}:`
        + `t${candidate.type}:id${candidate.id}`,
    recordIndex: candidate.recordIndex ?? null,
    type: candidate.type ?? null,
    id: candidate.id ?? null,
    assetId: candidate.assetId ?? null,
    assetClass: candidate.assetClass ?? null,
    sourceZoneId:
      candidate.sourceZoneId ?? candidate.assetZoneId ?? null,
    coordinates: candidate.coordinates ?? null,
    elevationWorld: candidate.elevationWorld ?? null,
    terrainZ:
      candidate.originTerrainZ ?? candidate.terrainZ ?? null,
    severityMeters:
      candidate.severityMeters ?? candidate.absoluteDeltaMeters ?? null,
    penetrationDepthMeters: candidate.penetrationDepthMeters ?? null,
    floatingGapMeters: candidate.floatingGapMeters ?? null,
    supportGapRange: candidate.supportGapRange ?? null,
    triggers: { ...(candidate.triggers ?? {}) },
    triggerCodes: [...(candidate.triggerCodes ?? [])],
    triage: candidate.triage ?? null,
    evidenceGrade: candidate.evidenceGrade ?? 'C',
    rule: isInterior ? candidate.rule ?? null : null,
  };
}

function priorityRank(priority) {
  return { P0: 0, P1: 1, P2: 2 }[priority] ?? 9;
}

function buildCandidateAnalysis(w057Report) {
  const candidates = w057Report.groundingCandidates ?? [];
  const clusters = new Map();
  for (const candidate of candidates) {
    const isInterior = candidate.domain === 'interior';
    const sourceZoneId =
      candidate.sourceZoneId ?? candidate.assetZoneId ?? null;
    const triggerCodes = [...(candidate.triggerCodes ?? [])].sort();
    const key = [
      candidate.domain,
      candidate.zoneId,
      candidate.assetId ?? 'interior-layout',
      sourceZoneId ?? '',
      isInterior ? `t${candidate.type}:id${candidate.id}` : '',
      triggerCodes.join('+'),
    ].join('|');
    if (!clusters.has(key)) {
      clusters.set(key, {
        key,
        domain: candidate.domain,
        zoneId: String(candidate.zoneId),
        assetId: candidate.assetId ?? null,
        sourceZoneId,
        triggerCodes,
        groundingCandidateCount: 0,
        assetClasses: new Set(),
        interiorTypes: new Set(),
        interiorDefinitionIds: new Set(),
        triagePriorityCounts: {},
        maxSeverityMeters: null,
        maxPenetrationDepthMeters: null,
        maxFloatingGapMeters: null,
        maxSupportGapRangeMeters: null,
        sampleRefs: [],
        requiredNextEvidence: new Set(),
      });
    }
    const cluster = clusters.get(key);
    cluster.groundingCandidateCount += 1;
    if (candidate.assetClass) cluster.assetClasses.add(candidate.assetClass);
    if (isInterior) {
      cluster.interiorTypes.add(candidate.type);
      cluster.interiorDefinitionIds.add(candidate.id);
    }
    if (candidate.triage?.priority) {
      const priority = candidate.triage.priority;
      cluster.triagePriorityCounts[priority] =
        (cluster.triagePriorityCounts[priority] ?? 0) + 1;
    }
    const severity = Number(
      candidate.severityMeters ?? candidate.absoluteDeltaMeters,
    );
    if (Number.isFinite(severity)) {
      cluster.maxSeverityMeters = Math.max(
        cluster.maxSeverityMeters ?? severity,
        severity,
      );
    }
    for (const [field, candidateField] of [
      ['maxPenetrationDepthMeters', 'penetrationDepthMeters'],
      ['maxFloatingGapMeters', 'floatingGapMeters'],
      ['maxSupportGapRangeMeters', 'supportGapRange'],
    ]) {
      const value = Number(candidate[candidateField]);
      if (Number.isFinite(value)) {
        cluster[field] = Math.max(cluster[field] ?? value, value);
      }
    }
    if (cluster.sampleRefs.length < 5) {
      cluster.sampleRefs.push({
        instanceId: candidate.instanceId
          ?? `${candidate.zoneId}:r${candidate.recordIndex}:`
            + `t${candidate.type}:id${candidate.id}`,
        recordIndex: candidate.recordIndex ?? null,
        type: candidate.type ?? null,
        id: candidate.id ?? null,
        severityMeters: round(
          candidate.severityMeters ?? candidate.absoluteDeltaMeters,
          4,
        ),
      });
    }
    for (const requirement of candidate.requiredNextEvidence ?? []) {
      cluster.requiredNextEvidence.add(requirement);
    }
  }
  const offenderClusters = [...clusters.values()].map((cluster) => {
    const assetClasses = [...cluster.assetClasses].sort();
    const interiorTypes = [...cluster.interiorTypes].sort(
      (left, right) => Number(left) - Number(right),
    );
    const interiorDefinitionIds = [...cluster.interiorDefinitionIds].sort(
      (left, right) => Number(left) - Number(right),
    );
    const scopeLabel = cluster.assetId
      ?? (
        cluster.domain === 'interior'
          ? `interior:type${interiorTypes.join('/')}:id`
            + `${interiorDefinitionIds.slice(0, 5).join('/')}`
            + `${interiorDefinitionIds.length > 5 ? '/+' : ''}`
          : 'unknown-asset'
      );
    return {
      ...cluster,
      scopeLabel,
      assetClasses,
      interiorTypes,
      interiorDefinitionIds,
      maxSeverityMeters: round(cluster.maxSeverityMeters, 4),
      maxPenetrationDepthMeters: round(
        cluster.maxPenetrationDepthMeters,
        4,
      ),
      maxFloatingGapMeters: round(cluster.maxFloatingGapMeters, 4),
      maxSupportGapRangeMeters: round(
        cluster.maxSupportGapRangeMeters,
        4,
      ),
      highestTriagePriority:
        Object.keys(cluster.triagePriorityCounts).sort(
          (left, right) => priorityRank(left) - priorityRank(right),
        )[0] ?? null,
      requiredNextEvidence: [...cluster.requiredNextEvidence].sort(),
      evidenceGrade: 'C',
      remediationStatus: 'requires-original-runtime-evidence',
    };
  }).sort((left, right) => (
    right.groundingCandidateCount - left.groundingCandidateCount
    || (right.maxSeverityMeters ?? -Infinity) - (left.maxSeverityMeters ?? -Infinity)
    || left.key.localeCompare(right.key)
  ));

  const bridgeCandidates = candidates
    .filter((candidate) => candidate.triggers?.bridgeCandidate === true)
    .map(compactCandidate)
    .sort((left, right) => (
      (right.severityMeters ?? -Infinity) - (left.severityMeters ?? -Infinity)
      || left.zoneId.localeCompare(right.zoneId)
      || left.instanceId.localeCompare(right.instanceId)
    ));
  const topGroundingCandidates = candidates
    .map(compactCandidate)
    .sort((left, right) => (
      (right.severityMeters ?? -Infinity) - (left.severityMeters ?? -Infinity)
      || left.zoneId.localeCompare(right.zoneId)
      || left.instanceId.localeCompare(right.instanceId)
    ))
    .slice(0, 30);
  return {
    offenderClusters,
    bridgeCandidates,
    topGroundingCandidates,
    unresolvedRows: structuredClone(w057Report.unresolved ?? []),
  };
}

function buildReconciliation({
  w057Report,
  environmentInstanceReconciliation,
}) {
  const summary = w057Report.summary ?? {};
  return {
    w057: {
      groundingCandidates: summary.groundingCandidateCount,
      floatingCandidates: summary.supportFloatingCandidateCount,
      penetrationCandidates: summary.terrainPenetrationCandidateCount,
      unevenSupportCandidates: summary.unevenSupportCandidateCount,
      bridgeCandidates: summary.bridgeCandidateCount,
      overlapCandidates: summary.overlapCandidateCount,
      unresolvedCount: summary.unresolvedInstanceCount,
      footprintOverflowCandidates:
        summary.footprintOverflowCandidateCount,
      outdoorGroundingCandidates:
        summary.outdoorGroundingCandidateCount,
      outdoorOverlapCandidates:
        summary.outdoorOverlapCandidateCount,
      outdoorSupportFloatingCandidates:
        summary.outdoorSupportFloatingCandidateCount,
      outdoorTerrainPenetrationCandidates:
        summary.outdoorTerrainPenetrationCandidateCount,
      outdoorUnevenSupportCandidates:
        summary.outdoorUnevenSupportCandidateCount,
      outdoorBridgeCandidates: summary.outdoorBridgeCandidateCount,
      interiorGroundingCandidates:
        summary.interiorGroundingCandidateCount,
      interiorFootprintOverlapPairs:
        summary.interiorFootprintOverlapPairCount,
      interiorFootprintOverflowCandidates:
        summary.interiorFootprintOverflowCount,
    },
    activeZones: {
      evaluated: summary.zonesEvaluated,
      passed: summary.zonesPassed,
      failed: summary.zonesFailed,
      byStatus: Object.fromEntries(
        (w057Report.zones ?? []).map((zone) => [zone.zoneId, zone.status]),
      ),
    },
    environmentInstances: environmentInstanceReconciliation,
  };
}

export async function buildLiveRfW070Report({
  repoRoot = defaultRepoRoot,
  generatedAt = RF_W070_GENERATED_AT,
  paths = {},
} = {}) {
  const inputs = loadLiveRfW070Inputs({ repoRoot, paths });
  const environmentInstanceReconciliation =
    buildEnvironmentInstanceReconciliation({
      w057Report: inputs.w057Report,
    });
  if (environmentInstanceReconciliation.mismatchCount !== 0) {
    throw inputError('W057 candidates no longer reconcile to current records', {
      mismatchCount: environmentInstanceReconciliation.mismatchCount,
      rows: environmentInstanceReconciliation.rows
        .filter((row) => row.mismatchCount !== 0)
        .map((row) => row.zoneId),
    });
  }
  const zones = buildZoneRows({ w057Report: inputs.w057Report });
  const screenshotIncident = buildScreenshotIncident({
    w057Report: inputs.w057Report,
  });
  const spawnSweep = buildSpawnSweep();
  const mapAlignment = buildMapAlignment({
    orientationReport: inputs.mapOrientationReport,
    e183Audit: inputs.e183Audit,
    clientMap: inputs.clientMap,
  });
  const seamAudit = buildSeamAudit({
    w032Report: inputs.w032Report,
    mapSeamReport: inputs.mapSeamReport,
    e183Audit: inputs.e183Audit,
  });
  const candidateAnalysis = buildCandidateAnalysis(inputs.w057Report);
  const reconciliation = buildReconciliation({
    w057Report: inputs.w057Report,
    environmentInstanceReconciliation,
  });
  const report = buildRfW070Report({
    generatedAt,
    sourcePins: inputs.sourcePins,
    screenshotIncident,
    spawnSweep,
    mapAlignment,
    seamAudit,
    zones,
    reconciliation,
    offenderClusters: candidateAnalysis.offenderClusters,
    bridgeCandidates: candidateAnalysis.bridgeCandidates,
    topGroundingCandidates: candidateAnalysis.topGroundingCandidates,
    unresolvedRows: candidateAnalysis.unresolvedRows,
    environmentInstanceReconciliation,
    runtime: {
      nodeVersion: process.version,
      script: RF_W070_QA_SCRIPT_RELATIVE_PATH,
      readOnly: true,
      networkUsed: false,
      gitWritePerformed: false,
      databaseAccess: false,
      originalClientExecuted: false,
      productChangesApplied: false,
      w063VisualBaseline: {
        status: inputs.w063Report.status,
        probes: inputs.w063Report.summary?.probes ?? 0,
        targetDrawMatched:
          inputs.w063Report.summary?.targetDrawMatched ?? 0,
      },
    },
    externalScreenshotEvidence: {
      kind: 'user-reported-hud-point',
      zoneId: RF_W070_SCREENSHOT_POINT.zoneId,
      x: RF_W070_SCREENSHOT_POINT.x,
      y: RF_W070_SCREENSHOT_POINT.y,
      imageIncludedInArtifact: false,
      note:
        '截图仅作为用户报告坐标入口；本 QA 以权威地形、当前实例网格和 '
        + 'W057/W063/E183 既有证据复算，不宣称原版像素等价。',
    },
  });
  const validation = validateRfW070Report(report);
  if (!validation.valid) {
    const error = new Error(
      `RF-W070 report invariant failure: ${validation.failures.join(',')}`,
    );
    error.code = 'RF_W070_REPORT_INVALID';
    error.details = { failures: validation.failures };
    throw error;
  }
  return report;
}

function assertRegularTargetOrMissing(filePath) {
  let stat = null;
  try {
    stat = fs.lstatSync(filePath);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (stat?.isSymbolicLink()) {
    throw new Error(`refusing to write symbolic link artifact: ${filePath}`);
  }
  if (stat && !stat.isFile()) {
    throw new Error(`artifact target is not a regular file: ${filePath}`);
  }
}

function assertOutputDirectoryWritable(outputDirectory) {
  const resolved = path.resolve(outputDirectory);
  let stat = null;
  try {
    stat = fs.lstatSync(resolved);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (stat?.isSymbolicLink()) {
    throw new Error(`refusing to write symbolic link output directory: ${resolved}`);
  }
  if (stat && !stat.isDirectory()) {
    throw new Error(`output path is not a directory: ${resolved}`);
  }
  if (stat) {
    const unexpected = fs.readdirSync(resolved)
      .filter((name) => !ARTIFACT_NAMES.includes(name))
      .sort();
    if (unexpected.length > 0) {
      throw new Error(
        `output directory contains unexpected entries: ${unexpected.join(',')}`,
      );
    }
  }
  fs.mkdirSync(resolved, { recursive: true });
  for (const name of ARTIFACT_NAMES) {
    assertRegularTargetOrMissing(path.join(resolved, name));
  }
  return resolved;
}

function writeBufferAtomic(filePath, buffer) {
  assertRegularTargetOrMissing(filePath);
  const directory = path.dirname(filePath);
  const temporaryPath = path.join(
    directory,
    `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`,
  );
  try {
    fs.writeFileSync(temporaryPath, buffer);
    fs.renameSync(temporaryPath, filePath);
  } catch (error) {
    if (fs.existsSync(temporaryPath)) {
      fs.rmSync(temporaryPath, { force: true });
    }
    throw error;
  }
}

export function writeRfW070Artifacts({
  outputDirectory,
  report,
  repoRoot = defaultRepoRoot,
}) {
  const validation = validateRfW070Report(report);
  if (!validation.valid) {
    throw new Error(
      `report invariant failure before write: ${validation.failures.join(',')}`,
    );
  }
  const resolved = assertOutputDirectoryWritable(outputDirectory);
  const reportBuffer = Buffer.from(
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8',
  );
  const markdownBuffer = Buffer.from(
    renderRfW070Markdown(report),
    'utf8',
  );
  const files = {
    [REPORT_JSON]: reportBuffer,
    [REPORT_MARKDOWN]: markdownBuffer,
  };
  const manifest = buildRfW070Manifest({
    files,
    generatedAt: report.generatedAt,
  });
  const manifestBuffer = Buffer.from(
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
  writeBufferAtomic(path.join(resolved, REPORT_JSON), reportBuffer);
  writeBufferAtomic(path.join(resolved, REPORT_MARKDOWN), markdownBuffer);
  writeBufferAtomic(path.join(resolved, MANIFEST_JSON), manifestBuffer);
  const mismatches = verifyArtifactDirectory(resolved, {
    repoRoot,
    verifySourcePins: true,
  });
  if (mismatches.length > 0) {
    const error = new Error(
      `artifact readback failed: ${mismatches.map((entry) => entry.code).join(',')}`,
    );
    error.code = 'RF_W070_ARTIFACT_READBACK_ERROR';
    error.details = mismatches;
    throw error;
  }
  return {
    outputDirectory: resolved,
    files: manifest.files,
    reportSha256: sha256(reportBuffer),
    markdownSha256: sha256(markdownBuffer),
    manifestSha256: sha256(manifestBuffer),
    mismatches,
  };
}

function manifestFailure(mismatches, code, extra = {}) {
  mismatches.push({ code, ...extra });
}

export function verifyArtifactDirectory(
  outputDirectory,
  {
    repoRoot = defaultRepoRoot,
    verifySourcePins = true,
  } = {},
) {
  const resolvedDirectory = path.resolve(outputDirectory);
  const mismatches = [];
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(resolvedDirectory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return [{ code: 'output-missing', path: resolvedDirectory }];
    }
    return [{
      code: 'output-inaccessible',
      path: resolvedDirectory,
      detail: error?.message ?? String(error),
    }];
  }
  if (directoryStat.isSymbolicLink() || !directoryStat.isDirectory()) {
    return [{ code: 'output-not-directory', path: resolvedDirectory }];
  }
  const manifestPath = path.join(resolvedDirectory, MANIFEST_JSON);
  let manifestStat = null;
  try {
    manifestStat = fs.lstatSync(manifestPath);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (!manifestStat?.isFile() || manifestStat.isSymbolicLink()) {
    return [{ code: 'manifest-missing', path: manifestPath }];
  }
  let manifestBuffer;
  let manifest;
  try {
    manifestBuffer = fs.readFileSync(manifestPath);
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    return [{
      code: 'manifest-invalid',
      path: manifestPath,
      detail: error?.message ?? String(error),
    }];
  }
  if (
    manifest.schema !== RF_W070_MANIFEST_SCHEMA
    || manifest.schemaVersion !== 1
    || manifest.workItem !== RF_W070_WORK_ITEM
    || !Array.isArray(manifest.files)
  ) {
    manifestFailure(mismatches, 'manifest-header-invalid', {
      path: manifestPath,
    });
  }
  const directoryEntries = fs.readdirSync(resolvedDirectory, {
    withFileTypes: true,
  }).map((entry) => ({
    name: entry.name,
    regular: entry.isFile() && !entry.isSymbolicLink(),
  }));
  const actualNames = directoryEntries.map((entry) => entry.name).sort();
  const expectedNames = [...ARTIFACT_NAMES].sort();
  if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames)) {
    manifestFailure(mismatches, 'artifact-set-mismatch', {
      expected: expectedNames,
      actual: actualNames,
    });
  }
  for (const entry of directoryEntries) {
    if (!entry.regular) {
      manifestFailure(mismatches, 'artifact-not-regular-file', {
        path: path.join(resolvedDirectory, entry.name),
      });
    }
  }

  const reportedFiles = Array.isArray(manifest.files) ? manifest.files : [];
  const expectedManifestNames = [REPORT_JSON, REPORT_MARKDOWN];
  if (
    JSON.stringify(reportedFiles.map((entry) => entry?.name))
    !== JSON.stringify(expectedManifestNames)
  ) {
    manifestFailure(mismatches, 'manifest-file-set-mismatch', {
      expected: expectedManifestNames,
      actual: reportedFiles.map((entry) => entry?.name),
    });
  }

  const artifactBuffers = new Map();
  for (const entry of reportedFiles) {
    const name = String(entry?.name ?? '');
    if (!expectedManifestNames.includes(name)) {
      manifestFailure(mismatches, 'manifest-unexpected-file', { name });
      continue;
    }
    const filePath = path.join(resolvedDirectory, name);
    let buffer;
    try {
      buffer = fs.readFileSync(filePath);
    } catch (error) {
      manifestFailure(mismatches, 'artifact-missing', {
        name,
        detail: error?.message ?? String(error),
      });
      continue;
    }
    artifactBuffers.set(name, buffer);
    const actualBytes = buffer.length;
    const actualSha256 = sha256(buffer);
    if (actualBytes !== entry.bytes) {
      manifestFailure(mismatches, 'artifact-bytes-mismatch', {
        name,
        expected: entry.bytes,
        actual: actualBytes,
      });
    }
    if (actualSha256 !== entry.sha256) {
      manifestFailure(mismatches, 'artifact-sha256-mismatch', {
        name,
        expected: entry.sha256,
        actual: actualSha256,
      });
    }
  }

  let report = null;
  const reportBuffer = artifactBuffers.get(REPORT_JSON);
  if (reportBuffer) {
    try {
      report = JSON.parse(reportBuffer.toString('utf8'));
    } catch (error) {
      manifestFailure(mismatches, 'report-json-invalid', {
        detail: error?.message ?? String(error),
      });
    }
  }
  if (report) {
    if (report.generatedAt !== manifest.generatedAt) {
      manifestFailure(mismatches, 'generated-at-mismatch', {
        report: report.generatedAt,
        manifest: manifest.generatedAt,
      });
    }
    const validation = validateRfW070Report(report);
    for (const failure of validation.failures) {
      manifestFailure(mismatches, `report-invariant:${failure}`);
    }
    const markdownBuffer = artifactBuffers.get(REPORT_MARKDOWN);
    if (markdownBuffer) {
      const expectedMarkdown = Buffer.from(
        renderRfW070Markdown(report),
        'utf8',
      );
      if (!markdownBuffer.equals(expectedMarkdown)) {
        manifestFailure(mismatches, 'markdown-content-mismatch', {
          name: REPORT_MARKDOWN,
          expectedSha256: sha256(expectedMarkdown),
          actualSha256: sha256(markdownBuffer),
        });
      }
    }
    const expectedManifest = buildRfW070Manifest({
      files: Object.fromEntries(
        expectedManifestNames.map((name) => [
          name,
          artifactBuffers.get(name) ?? Buffer.alloc(0),
        ]),
      ),
      generatedAt: report.generatedAt,
    });
    if (JSON.stringify(expectedManifest) !== JSON.stringify(manifest)) {
      manifestFailure(mismatches, 'manifest-content-mismatch');
    }
    if (verifySourcePins) {
      const resolvedRepoRoot = path.resolve(repoRoot);
      for (const pin of report.sourcePins ?? []) {
        const pinPath = path.isAbsolute(String(pin?.path ?? ''))
          ? String(pin.path)
          : path.join(
            resolvedRepoRoot,
            ...String(pin?.path ?? '').split('/'),
          );
        let buffer;
        try {
          buffer = fs.readFileSync(pinPath);
        } catch (error) {
          manifestFailure(mismatches, 'source-pin-missing', {
            path: pin?.path ?? null,
            detail: error?.message ?? String(error),
          });
          continue;
        }
        if (buffer.length !== pin.bytes) {
          manifestFailure(mismatches, 'source-pin-bytes-mismatch', {
            path: pin.path,
            expected: pin.bytes,
            actual: buffer.length,
          });
        }
        const actualSha256 = sha256(buffer);
        if (actualSha256 !== pin.sha256) {
          manifestFailure(mismatches, 'source-pin-sha256-mismatch', {
            path: pin.path,
            expected: pin.sha256,
            actual: actualSha256,
          });
        }
      }
    }
  }
  return mismatches;
}

export function parseArgs(
  argv = process.argv.slice(2),
  { cwd = process.cwd() } = {},
) {
  if (!Array.isArray(argv)) {
    throw new TypeError('argv must be an array');
  }
  const resolvedCwd = path.resolve(cwd);
  if (argv.length === 0) {
    return {
      mode: 'verify',
      outputDirectory: RF_W070_DEFAULT_OUTPUT_DIRECTORY,
      generatedAt: RF_W070_GENERATED_AT,
    };
  }
  if (argv.length === 1 && (argv[0] === '--help' || argv[0] === '-h')) {
    return {
      mode: 'help',
      outputDirectory: RF_W070_DEFAULT_OUTPUT_DIRECTORY,
      generatedAt: RF_W070_GENERATED_AT,
    };
  }
  if (argv[0] !== '--write' && argv[0] !== '--verify') {
    throw new Error('first argument must be --write or --verify');
  }
  const mode = argv[0] === '--write' ? 'write' : 'verify';
  let outputDirectory = RF_W070_DEFAULT_OUTPUT_DIRECTORY;
  let generatedAt = RF_W070_GENERATED_AT;
  const seen = new Set(['mode']);
  let index = 1;
  while (index < argv.length) {
    const argument = String(argv[index]);
    if (argument === '--help' || argument === '-h') {
      throw new Error('--help cannot be combined with other arguments');
    }
    if (argument === '--output') {
      if (seen.has('--output')) throw new Error('duplicate argument: --output');
      seen.add('--output');
      const value = argv[index + 1];
      if (
        value === undefined
        || String(value).trim() === ''
        || String(value).startsWith('--')
      ) {
        throw new Error('--output requires a non-empty path');
      }
      outputDirectory = path.resolve(resolvedCwd, String(value));
      index += 2;
      continue;
    }
    if (argument === '--generated-at') {
      if (mode !== 'write') {
        throw new Error('--generated-at is only valid with --write');
      }
      if (seen.has('--generated-at')) {
        throw new Error('duplicate argument: --generated-at');
      }
      seen.add('--generated-at');
      const value = argv[index + 1];
      const parsed = Date.parse(value);
      if (!value || !Number.isFinite(parsed)) {
        throw new Error('--generated-at requires an ISO timestamp');
      }
      generatedAt = new Date(parsed).toISOString();
      index += 2;
      continue;
    }
    if (argument === '--write' || argument === '--verify') {
      throw new Error(`duplicate or misplaced mode argument: ${argument}`);
    }
    throw new Error(`unknown argument: ${argument}`);
  }
  return { mode, outputDirectory, generatedAt };
}

function helpText() {
  return [
    `RF-W070 map/building grounding and orientation QA (${RF_W070_WORK_ITEM})`,
    '',
    'Usage:',
    `  node ${RF_W070_QA_SCRIPT_RELATIVE_PATH} --write [options]`,
    `  node ${RF_W070_QA_SCRIPT_RELATIVE_PATH} --verify [options]`,
    `  node ${RF_W070_QA_SCRIPT_RELATIVE_PATH}`,
    '',
    'Options:',
    '  --write                 Recompute and write report.json/report.md/manifest.json',
    '  --verify                Read back artifacts, hashes, invariants and source pins',
    '  --output <path>         Override output directory',
    '  --generated-at <ISO>    Deterministic report timestamp (write only)',
    '  --help, -h              Show help',
    '',
    'Exit codes: write FAIL/C=1, verify match=0, mismatch=1, input error=2.',
    '',
  ].join('\n');
}

function formatWriteSummary(report, artifacts) {
  return [
    '[rf-w070] written',
    `output=${displayPath(artifacts.outputDirectory)}`,
    `status=${report.status}`,
    `evidenceGrade=${report.evidenceGrade}`,
    `activeZones=${report.summary.activeZonesEvaluated}/`
      + `${report.summary.activeZonesExpected}`,
    `groundingCandidates=${report.summary.groundingCandidates}`,
    `overlapCandidates=${report.summary.overlapCandidates}`,
    `screenshotPointHits=${report.summary.screenshotPointHits}`,
    `spawnHits=${report.summary.spawnHits}`,
    `mapLayers=${report.summary.mapLayerEntriesValidated}`,
    `orientationMaps=${report.summary.uniqueOrientationMaps}`,
    `legacySeams=${report.summary.legacySeams}`,
    `canonical499Seams=${report.summary.canonical499Seams}`,
    `productChangesApplied=${report.productChangesApplied}`,
    `report.sha256=${artifacts.reportSha256}`,
    `markdown.sha256=${artifacts.markdownSha256}`,
    `manifest.sha256=${artifacts.manifestSha256}`,
    `mismatches=${artifacts.mismatches.length}`,
    '',
  ].join('\n');
}

function formatVerifySummary(report, mismatches) {
  const lines = ['[rf-w070] readback'];
  if (report) {
    lines.push(
      `status=${report.status}`,
      `evidenceGrade=${report.evidenceGrade}`,
      `activeZones=${report.summary.activeZonesEvaluated}/`
        + `${report.summary.activeZonesExpected}`,
      `groundingCandidates=${report.summary.groundingCandidates}`,
      `overlapCandidates=${report.summary.overlapCandidates}`,
      `screenshotPointHits=${report.summary.screenshotPointHits}`,
      `spawnHits=${report.summary.spawnHits}`,
      `mapLayers=${report.summary.mapLayerEntriesValidated}`,
      `orientationMaps=${report.summary.uniqueOrientationMaps}`,
      `productChangesApplied=${report.productChangesApplied}`,
    );
  }
  lines.push(
    `mismatches=${mismatches.length}`,
    '',
  );
  return lines.join('\n');
}

export async function runRfW070QaCli(
  argv = process.argv.slice(2),
  {
    parse = parseArgs,
    buildReport = buildLiveRfW070Report,
    writeArtifacts = writeRfW070Artifacts,
    verifyArtifacts = verifyArtifactDirectory,
    repoRoot = defaultRepoRoot,
  } = {},
) {
  const options = parse(argv);
  if (options.mode === 'help') {
    return {
      exitCode: 0,
      stdout: helpText(),
      stderr: '',
      report: null,
      written: false,
      mismatches: [],
    };
  }
  if (options.mode === 'write') {
    const report = await buildReport({
      repoRoot,
      generatedAt: options.generatedAt,
    });
    const artifacts = writeArtifacts({
      outputDirectory: options.outputDirectory,
      report,
      repoRoot,
    });
    return {
      exitCode: report.status === 'PASS' ? 0 : 1,
      stdout: formatWriteSummary(report, artifacts),
      stderr: '',
      report,
      written: true,
      outputDirectory: artifacts.outputDirectory,
      artifacts,
      mismatches: artifacts.mismatches,
    };
  }
  const mismatches = verifyArtifacts(options.outputDirectory, {
    repoRoot,
    verifySourcePins: true,
  });
  let report = null;
  try {
    report = JSON.parse(
      fs.readFileSync(
        path.join(options.outputDirectory, REPORT_JSON),
        'utf8',
      ),
    );
  } catch {
    report = null;
  }
  return {
    exitCode: mismatches.length === 0 ? 0 : 1,
    stdout: formatVerifySummary(report, mismatches),
    stderr: '',
    report,
    written: false,
    outputDirectory: path.resolve(options.outputDirectory),
    mismatches,
  };
}

export async function main(argv = process.argv.slice(2)) {
  try {
    const result = await runRfW070QaCli(argv);
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    return result.exitCode;
  } catch (error) {
    process.stderr.write(`[rf-w070] ERROR: ${errorDetail(error)}\n`);
    return 2;
  }
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  process.exitCode = await main();
}

export {
  defaultRepoRoot,
  helpText,
};
