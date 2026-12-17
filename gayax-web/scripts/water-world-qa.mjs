#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  collectSceneLods,
  parseNif,
} from '../src/nif-format.js';
import {
  getTerrain,
  getTerrainHeight,
} from '../src/terrain.js';
import {
  WATER_QA_SCHEMA,
  WATER_QA_THRESHOLDS,
  auditModernZoneJoin,
  auditWaterEnvironment,
  auditWaterMesh,
  auditWaterRuntimeVisibility,
  auditWaterTerrain,
  buildWaterRootCauseHints,
  buildWaterSceneGeometry,
  summarizeDistribution,
  validateWaterCoordinateBounds,
} from '../src/water-qa.js';
import {
  WATER_EXTRA_BLOCK_TYPES,
  WATER_PARSED_EXTRA_BLOCK_TYPES,
} from './import-gayax-water.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const defaultOutput = path.join(
  projectRoot,
  'output',
  'playwright',
  'water-world-qa-report.json',
);
const METADATA_RELATIVE = 'imports/gayax-water-assets.json';
const ENVIRONMENT_RELATIVE = 'imports/gayax-environment.json';
const TERRAIN_RELATIVE = 'imports/gayax-terrain.json';
const RUNTIME_SOURCE_PATHS = Object.freeze({
  server: 'src/server.js',
  worlds: 'src/worlds.js',
  realtime: 'src/realtime.js',
  renderer: 'public/world-renderer.js',
  gameApp: 'public/game-app.js',
});
const FOCUS_ENVIRONMENT_ROLES = new Set([
  'bridge',
  'building',
  'building-group',
  'pillar',
  'water-structure',
]);

function parseArgs(argv) {
  let outputPath = defaultOutput;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--output' && argv[index + 1]) {
      outputPath = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { outputPath };
}

function relativePath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  const buffer = fs.readFileSync(filePath);
  return {
    path: filePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    value: JSON.parse(buffer.toString('utf8')),
  };
}

function maximumVectorDelta(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right)) return Infinity;
  return left.reduce(
    (maximum, value, index) => Math.max(
      maximum,
      Math.abs(Number(value) - Number(right[index])),
    ),
    0,
  );
}

function classifyFailure(error, fallbackCode) {
  return {
    code: error?.code ?? fallbackCode,
    message: error instanceof Error ? error.message : String(error),
  };
}

function loadNifGeometry(entry) {
  const nifPath = path.resolve(projectRoot, entry.path);
  const buffer = fs.readFileSync(nifPath);
  const digest = sha256(buffer);
  if (digest !== entry.sha256) {
    throw new Error(
      `NIF SHA-256 不匹配：${entry.id} 期望 ${entry.sha256}，实际 ${digest}`,
    );
  }
  const parsed = parseNif(buffer, {
    extraBlockTypes: WATER_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: WATER_PARSED_EXTRA_BLOCK_TYPES,
  });
  const lods = collectSceneLods(parsed);
  const shapes = lods.flatMap((lod) => lod.shapes);
  const geometry = buildWaterSceneGeometry({
    shapes,
    worldScale: 0.05,
    originX: 0,
    originY: 0,
  });
  return {
    entry,
    buffer,
    sha256: digest,
    parsed,
    lods,
    geometry,
  };
}

function auditSceneArchive(loaded, scenePath) {
  const sceneBuffer = fs.readFileSync(scenePath);
  const digest = sha256(sceneBuffer);
  const scene = JSON.parse(sceneBuffer.toString('utf8'));
  const mismatches = [];
  if (digest !== loaded.entry.sceneSha256) {
    mismatches.push({
      code: 'SCENE_SHA256_MISMATCH',
      expected: loaded.entry.sceneSha256,
      actual: digest,
    });
  }
  if (scene.source?.sha256 !== loaded.entry.sha256) {
    mismatches.push({
      code: 'SCENE_SOURCE_NIF_SHA_MISMATCH',
      expected: loaded.entry.sha256,
      actual: scene.source?.sha256 ?? null,
    });
  }
  const sceneBounds = scene.bounds?.source;
  const geometryBounds = loaded.geometry.bounds;
  if (sceneBounds && geometryBounds) {
    const boundsError = Math.max(
      maximumVectorDelta(sceneBounds.min, geometryBounds.min),
      maximumVectorDelta(sceneBounds.max, geometryBounds.max),
    );
    if (boundsError > 0.002) {
      mismatches.push({
        code: 'SCENE_SOURCE_BOUNDS_MISMATCH',
        maximumError: boundsError,
      });
    }
  }
  const expectedSummary = scene.summary ?? {};
  const comparisons = [
    ['shapeCount', loaded.geometry.shapeCount],
    ['meshShapeCount', loaded.geometry.meshShapeCount],
    ['particleShapeCount', loaded.geometry.particleShapeCount],
    ['vertexCount', loaded.geometry.finiteVertexCount],
    ['triangleCount', loaded.geometry.triangleCount],
  ];
  for (const [field, actual] of comparisons) {
    if (expectedSummary[field] !== actual) {
      mismatches.push({
        code: 'SCENE_SUMMARY_MISMATCH',
        field,
        expected: expectedSummary[field] ?? null,
        actual,
      });
    }
  }
  if ((scene.shapes?.length ?? 0) !== loaded.geometry.shapeCount) {
    mismatches.push({
      code: 'SCENE_SHAPE_COUNT_MISMATCH',
      expected: scene.shapes?.length ?? 0,
      actual: loaded.geometry.shapeCount,
    });
  }
  return {
    nifId: loaded.entry.id,
    scenePath: relativePath(scenePath),
    bytes: sceneBuffer.length,
    sha256: digest,
    shapeCount: scene.shapes?.length ?? 0,
    triangleCount: expectedSummary.triangleCount ?? null,
    passed: mismatches.length === 0,
    mismatches,
  };
}

function auditMetadataSummary(loaded) {
  const mismatches = [];
  const expected = loaded.entry.summary ?? {};
  const actual = {
    shapeCount: loaded.geometry.shapeCount,
    meshShapeCount: loaded.geometry.meshShapeCount,
    particleShapeCount: loaded.geometry.particleShapeCount,
    vertexCount: loaded.geometry.finiteVertexCount,
    triangleCount: loaded.geometry.triangleCount,
    lodCount: loaded.lods.length,
  };
  for (const field of [
    'shapeCount',
    'meshShapeCount',
    'particleShapeCount',
    'vertexCount',
    'triangleCount',
  ]) {
    if (expected[field] !== actual[field]) {
      mismatches.push({
        code: 'NIF_METADATA_SUMMARY_MISMATCH',
        field,
        expected: expected[field] ?? null,
        actual: actual[field],
      });
    }
  }
  return {
    nifId: loaded.entry.id,
    sourcePath: relativePath(
      path.resolve(projectRoot, loaded.entry.path),
    ),
    bytes: loaded.buffer.length,
    sha256: loaded.sha256,
    lodCount: loaded.lods.length,
    shapeCount: actual.shapeCount,
    meshShapeCount: actual.meshShapeCount,
    particleShapeCount: actual.particleShapeCount,
    vertexCount: actual.vertexCount,
    triangleCount: actual.triangles,
    passed: mismatches.length === 0,
    mismatches,
  };
}

function localizeTriangles(triangles, bounds, nifId) {
  const localizePoint = (point) => ({
    x: point.x - bounds.minX,
    y: point.y - bounds.minY,
    z: point.z,
  });
  return triangles.map((triangle) => ({
    ...triangle,
    nifId,
    a: localizePoint(triangle.a),
    b: localizePoint(triangle.b),
    c: localizePoint(triangle.c),
  }));
}

function terrainSamplerFor(terrain, zoneBounds) {
  if (!terrain) return null;
  const width = Number(terrain.mapWidth);
  const height = Number(terrain.mapHeight);
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  const boundsConsistent = (
    Math.abs(zoneBounds.width - width) <= 0.002
    && Math.abs(zoneBounds.height - height) <= 0.002
  );
  if (!boundsConsistent) return null;
  return (x, y) => {
    if (
      !Number.isFinite(x)
      || !Number.isFinite(y)
      || x < 0
      || y < 0
      || x > width
      || y > height
    ) {
      return null;
    }
    return getTerrainHeight(terrain, x, y);
  };
}

function inferEnvironmentSource(record) {
  const kind = String(record?.kind ?? '').toLowerCase();
  if (kind.startsWith('scatter-')) return 'scatter';
  if (kind === 'tree' || kind === 'grass') return 'vegetation';
  return 'layout';
}

function environmentRecordsForZone(environment, zoneId) {
  const key = String(zoneId);
  const layoutRecords = (environment.layoutsByZone?.[key]?.records ?? [])
    .map((record) => ({
      ...record,
      source: inferEnvironmentSource(record),
    }));
  const scatterRecords = (
    environment.scatter?.layoutsByZone?.[key]?.records ?? []
  ).map((record) => ({
    ...record,
    source: inferEnvironmentSource(record),
  }));
  const vegetationRecords = (
    environment.vegetation?.layoutsByZone?.[key]?.records ?? []
  ).map((record) => ({
    ...record,
    source: inferEnvironmentSource(record),
  }));
  return [
    ...layoutRecords,
    ...scatterRecords,
    ...vegetationRecords,
  ];
}

function mergeBridgeRelations(target, source) {
  for (const [relation, count] of Object.entries(source ?? {})) {
    target[relation] = (target[relation] ?? 0) + Number(count ?? 0);
  }
  return target;
}

function aggregateTerrainSummary({
  zoneAudits,
  horizontalDeltas,
  slopedDeltas,
}) {
  const sum = (selector) => zoneAudits.reduce(
    (total, zone) => total + zone.assets.reduce(
      (assetTotal, asset) => assetTotal + Number(selector(asset) ?? 0),
      0,
    ),
    0,
  );
  return {
    evidenceGrade: 'B-geometric-diagnostic',
    authorityCaveat:
      '各三角心相对现代地形双线性高度采样；原始水位、河床与瀑布语义未闭合。',
    counts: {
      horizontalSamples: sum((asset) => asset.counts.horizontalSamples),
      slopedSamples: sum((asset) => asset.counts.slopedSamples),
      outOfBoundsSamples: sum((asset) => asset.counts.outOfBoundsSamples),
      horizontalPenetration: sum(
        (asset) => asset.counts.horizontalPenetration,
      ),
      horizontalFloating: sum((asset) => asset.counts.horizontalFloating),
      slopedPenetration: sum((asset) => asset.counts.slopedPenetration),
      slopedFloating: sum((asset) => asset.counts.slopedFloating),
    },
    penetrationCount: sum(
      (asset) => asset.counts.horizontalPenetration,
    ),
    floatingCount: sum((asset) => asset.counts.horizontalFloating),
    slopedPenetrationCount: sum(
      (asset) => asset.counts.slopedPenetration,
    ),
    slopedFloatingCount: sum((asset) => asset.counts.slopedFloating),
    distributions: {
      horizontalDelta: summarizeDistribution(horizontalDeltas),
      slopedDelta: summarizeDistribution(slopedDeltas),
    },
    horizontalDelta: summarizeDistribution(horizontalDeltas),
  };
}

function aggregateEnvironmentSummary(zoneAudits) {
  const bridgeRelations = {};
  const staticOverlapByRole = {};
  const projectedOverlapByRole = {};
  for (const zone of zoneAudits) {
    mergeBridgeRelations(bridgeRelations, zone.bridgeRelationCounts);
    for (const [role, values] of Object.entries(zone.counts.relationCounts ?? {})) {
      const projected = Object.values(values).reduce(
        (total, count) => total + Number(count ?? 0),
        0,
      );
      projectedOverlapByRole[role] = (
        projectedOverlapByRole[role] ?? 0
      ) + projected;
      if (values.overlap) {
        staticOverlapByRole[role] = (
          staticOverlapByRole[role] ?? 0
        ) + values.overlap;
      }
    }
  }
  const bridgeCount = zoneAudits.reduce(
    (total, zone) => total + zone.counts.bridgeCount,
    0,
  );
  const bridgeProjectedOverlap = zoneAudits.reduce(
    (total, zone) => total + zone.counts.bridgeProjectedOverlap,
    0,
  );
  const staticOverlapRecords = zoneAudits.reduce(
    (total, zone) => total + zone.counts.staticOverlapRecords,
    0,
  );
  const projectedOverlapRecords = Object.values(projectedOverlapByRole)
    .reduce((total, count) => total + count, 0);
  return {
    evidenceGrade: 'B-static-geometry-diagnostic',
    placementStatus: {
      collisionApplied: false,
      elevationAuthoritative: false,
      footprintMethod: 'record-bound-extent-circle-vs-water-triangles',
    },
    counts: {
      bridgeCount,
      bridgeProjectedOverlap,
      staticOverlapRecords,
      projectedOverlapRecords,
      staticOverlapByRole,
      projectedOverlapByRole,
    },
    bridgeRelationCounts: bridgeRelations,
  };
}

function compactTerrainAsset(audit) {
  return {
    nifId: audit.nifId,
    sources: audit.sources,
    counts: audit.counts,
    distributions: audit.distributions,
    worstSamples: audit.worstSamples,
  };
}

function compactEnvironmentAudit(audit) {
  const focusOverlaps = audit.overlaps.filter(
    (record) => FOCUS_ENVIRONMENT_ROLES.has(record.role),
  );
  const overlapLimit = WATER_QA_THRESHOLDS.maxWarningSamplesPerCategory * 2;
  return {
    modernZoneId: audit.modernZoneId,
    recordCount: audit.recordCount,
    eligibleRecordCount: audit.eligibleRecordCount,
    bridgeCount: audit.bridgeCount,
    counts: audit.counts,
    bridgeRelationCounts: audit.bridgeRelationCounts,
    bridges: audit.bridges,
    focusOverlaps: focusOverlaps.slice(0, overlapLimit),
    focusOverlapCount: focusOverlaps.length,
    focusOverlapsTruncated: focusOverlaps.length > overlapLimit,
    missingAssetBounds: audit.missingAssetBounds,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const hardFailures = [];
  const warnings = [];

  const metadataFile = readJson(path.join(projectRoot, METADATA_RELATIVE));
  const environmentFile = readJson(path.join(projectRoot, ENVIRONMENT_RELATIVE));
  const terrainFile = readJson(path.join(projectRoot, TERRAIN_RELATIVE));
  const metadata = metadataFile.value;
  const environment = environmentFile.value;
  const placementPlan = metadata.placementPlan ?? null;

  if (!placementPlan) {
    hardFailures.push({
      code: 'WATER_PLACEMENT_PLAN_MISSING',
      message: 'gayax-water-assets.json 缺少 placementPlan',
    });
  }

  const loadedByNif = new Map();
  const nifAudits = [];
  const sceneAudits = [];
  const geometryErrors = [];
  for (const entry of metadata.nifs ?? []) {
    try {
      const loaded = loadNifGeometry(entry);
      loadedByNif.set(entry.id, loaded);
      nifAudits.push(auditMetadataSummary(loaded));
      const scenePath = path.resolve(projectRoot, entry.scenePath);
      sceneAudits.push(auditSceneArchive(loaded, scenePath));
    } catch (error) {
      const failure = {
        nifId: entry.id,
        ...classifyFailure(error, 'WATER_NIF_LOAD_FAILED'),
      };
      geometryErrors.push(failure);
      hardFailures.push(failure);
    }
  }
  for (const audit of [...nifAudits, ...sceneAudits]) {
    for (const mismatch of audit.mismatches ?? []) {
      hardFailures.push({
        nifId: audit.nifId,
        source: audit.sourcePath ?? audit.scenePath ?? null,
        ...mismatch,
      });
    }
  }

  const coordinateAssets = (metadata.nifs ?? []).map((entry) => {
    const loaded = loadedByNif.get(entry.id) ?? null;
    return validateWaterCoordinateBounds({
      nifId: entry.id,
      sceneBounds: entry.bounds,
      geometryBounds: loaded?.geometry?.bounds ?? null,
    });
  });
  const coordinateFailures = coordinateAssets.flatMap(
    (asset) => asset.failures,
  );
  hardFailures.push(...coordinateFailures);
  const coordinateBounds = {
    passed: coordinateFailures.length === 0,
    nifCount: coordinateAssets.length,
    plusYValidatedCount: coordinateAssets.filter(
      (asset) => asset.plusYConversion,
    ).length,
    staleMinusYDetectedCount: coordinateAssets.filter(
      (asset) => asset.mirroredMinusYConversion,
    ).length,
    maximumErrors: {
      serverWorld: Math.max(
        0,
        ...coordinateAssets.map((asset) => asset.maximumErrors.serverWorld ?? 0),
      ),
      webgl: Math.max(
        0,
        ...coordinateAssets.map((asset) => asset.maximumErrors.webgl ?? 0),
      ),
      geometry: Math.max(
        0,
        ...coordinateAssets.map((asset) => asset.maximumErrors.geometry ?? 0),
      ),
    },
    intendedConversion: 'nif(x,y,z) -> webgl(x/20,z/20,+y/20)',
    assets: coordinateAssets,
    failures: coordinateFailures,
  };
  if (coordinateBounds.staleMinusYDetectedCount > 0) {
    // A stale mirrored conversion is a hard failure even if the generic
    // validator only reports an axis mismatch.
    hardFailures.push({
      code: 'STALE_MINUS_Y_CONVERSION_PRESENT',
      count: coordinateBounds.staleMinusYDetectedCount,
    });
  }

  const zoneJoin = auditModernZoneJoin({ placementPlan });
  hardFailures.push(...zoneJoin.failures);

  const meshAudits = [];
  const meshErrors = [];
  for (const entry of metadata.nifs ?? []) {
    const loaded = loadedByNif.get(entry.id);
    if (!loaded) continue;
    try {
      const audit = auditWaterMesh({
        nifId: entry.id,
        triangles: loaded.geometry.triangles,
      });
      meshAudits.push(audit);
    } catch (error) {
      const failure = {
        nifId: entry.id,
        ...classifyFailure(error, 'WATER_MESH_AUDIT_FAILED'),
      };
      meshErrors.push(failure);
      hardFailures.push(failure);
    }
  }
  const topHeightDiscontinuities = meshAudits
    .flatMap((audit) => audit.heightDiscontinuities.map((item) => ({
      nifId: audit.nifId,
      ...item,
    })))
    .sort((left, right) => (
      right.verticalDelta - left.verticalDelta
      || left.nifId.localeCompare(right.nifId)
    ))
    .slice(0, WATER_QA_THRESHOLDS.maxWarningSamplesPerCategory);
  const topEdgeContacts = meshAudits
    .flatMap((audit) => audit.edgeContacts.map((item) => ({
      nifId: audit.nifId,
      ...item,
    })))
    .sort((left, right) => (
      right.verticalDelta - left.verticalDelta
      || left.nifId.localeCompare(right.nifId)
    ))
    .slice(0, WATER_QA_THRESHOLDS.maxWarningSamplesPerCategory);
  const waterfallEdgeContactCount = meshAudits.reduce(
    (total, audit) => total + audit.edgeContacts.filter(
      (contact) => contact.kind === 'waterfall-edge-contact',
    ).length,
    0,
  );
  const meshSummary = {
    auditedNifCount: meshAudits.length,
    rawTriangleCount: meshAudits.reduce(
      (total, audit) => total + audit.rawTriangleCount,
      0,
    ),
    degenerateTriangleCount: meshAudits.reduce(
      (total, audit) => total + audit.degenerateTriangleCount,
      0,
    ),
    validTriangleCount: meshAudits.reduce(
      (total, audit) => total + audit.validTriangleCount,
      0,
    ),
    horizontalTriangleCount: meshAudits.reduce(
      (total, audit) => total + audit.horizontalTriangleCount,
      0,
    ),
    slopedTriangleCount: meshAudits.reduce(
      (total, audit) => total + audit.slopedTriangleCount,
      0,
    ),
    verticalTriangleCount: meshAudits.reduce(
      (total, audit) => total + audit.verticalTriangleCount,
      0,
    ),
    componentCount: meshAudits.reduce(
      (total, audit) => total + audit.componentCount,
      0,
    ),
    discontinuityCount: meshAudits.reduce(
      (total, audit) => total + audit.heightDiscontinuities.length,
      0,
    ),
    edgeContactCount: meshAudits.reduce(
      (total, audit) => total + audit.edgeContactCount,
      0,
    ),
    waterfallEdgeContactCount,
    nifsWithDiscontinuities: meshAudits.filter(
      (audit) => audit.heightDiscontinuities.length > 0,
    ).map((audit) => ({
      nifId: audit.nifId,
      discontinuityCount: audit.heightDiscontinuities.length,
      maximumVerticalDelta: Math.max(
        0,
        ...audit.heightDiscontinuities.map((item) => item.verticalDelta),
      ),
    })),
    nifsWithDegenerateTriangles: meshAudits.filter(
      (audit) => audit.degenerateTriangleCount > 0,
    ).map((audit) => ({
      nifId: audit.nifId,
      rawTriangleCount: audit.rawTriangleCount,
      degenerateTriangleCount: audit.degenerateTriangleCount,
    })),
  };

  const environmentByZone = new Map(
    (placementPlan?.modernZones ?? []).map((zone) => [
      String(zone.modernZoneId),
      environmentRecordsForZone(environment, zone.modernZoneId),
    ]),
  );
  const environmentAssetsById = new Map(
    (environment.assets ?? []).map((asset) => [
      String(asset.id).toLowerCase(),
      asset,
    ]),
  );

  const terrainZoneAudits = [];
  const environmentZoneAudits = [];
  const terrainHorizontalDeltas = [];
  const terrainSlopedDeltas = [];
  const terrainWarnings = [];
  for (const zone of placementPlan?.modernZones ?? []) {
    const zoneId = String(zone.modernZoneId);
    const terrain = getTerrain(zoneId);
    const environmentLayout = environment.layoutsByZone?.[zoneId] ?? null;
    const terrainZoneReport = {
      modernZoneId: Number(zone.modernZoneId),
      modernZoneName: zone.modernZoneName,
      evidenceGrade: zone.evidenceGrade,
      bounds: zone.bounds,
      terrainAvailable: Boolean(terrain),
      boundsConsistent: {
        environment: Boolean(
          environmentLayout
          && Math.abs(environmentLayout.bounds.minX - zone.bounds.minX)
            <= 0.002
          && Math.abs(environmentLayout.bounds.minY - zone.bounds.minY)
            <= 0.002
          && Math.abs(environmentLayout.bounds.maxX - zone.bounds.maxX)
            <= 0.002
          && Math.abs(environmentLayout.bounds.maxY - zone.bounds.maxY)
            <= 0.002
        ),
        terrain: Boolean(
          terrain
          && Math.abs(terrain.mapWidth - zone.bounds.width) <= 0.002
          && Math.abs(terrain.mapHeight - zone.bounds.height) <= 0.002
        ),
      },
      assets: [],
    };
    if (!terrain) {
      const failure = {
        code: 'MODERN_ZONE_TERRAIN_MISSING',
        modernZoneId: Number(zone.modernZoneId),
      };
      hardFailures.push(failure);
      terrainZoneReport.error = failure;
      terrainZoneAudits.push(terrainZoneReport);
      environmentZoneAudits.push({
        modernZoneId: Number(zone.modernZoneId),
        error: failure,
      });
      continue;
    }
    if (!terrainZoneReport.boundsConsistent.environment) {
      terrainWarnings.push({
        code: 'ENVIRONMENT_ZONE_BOUNDS_MISMATCH',
        modernZoneId: Number(zone.modernZoneId),
      });
    }
    if (!terrainZoneReport.boundsConsistent.terrain) {
      const failure = {
        code: 'TERRAIN_ZONE_BOUNDS_MISMATCH',
        modernZoneId: Number(zone.modernZoneId),
      };
      hardFailures.push(failure);
      terrainZoneReport.error = failure;
    }
    const sampleTerrain = terrainSamplerFor(terrain, zone.bounds);
    const zoneTriangles = [];
    for (const asset of zone.assets ?? []) {
      const loaded = loadedByNif.get(asset.nifId);
      if (!loaded) {
        terrainZoneReport.assets.push({
          nifId: asset.nifId,
          error: {
            code: 'WATER_GEOMETRY_UNAVAILABLE',
          },
        });
        continue;
      }
      const assetTriangles = localizeTriangles(
        loaded.geometry.triangles,
        zone.bounds,
        asset.nifId,
      );
      zoneTriangles.push(...assetTriangles);
      const audit = sampleTerrain
        ? auditWaterTerrain({
          nifId: asset.nifId,
          modernZoneId: Number(zone.modernZoneId),
          triangles: assetTriangles,
          sampleTerrain,
          onSample: ({ surfaceType, delta }) => {
            if (surfaceType === 'horizontal') {
              terrainHorizontalDeltas.push(delta);
            } else if (surfaceType === 'sloped') {
              terrainSlopedDeltas.push(delta);
            }
          },
        })
        : null;
      if (!audit) {
        terrainZoneReport.assets.push({
          nifId: asset.nifId,
          error: {
            code: 'TERRAIN_SAMPLER_UNAVAILABLE',
          },
        });
        continue;
      }
      terrainZoneReport.assets.push(compactTerrainAsset(audit));
    }

    const records = environmentByZone.get(zoneId) ?? [];
    let environmentAudit;
    try {
      environmentAudit = auditWaterEnvironment({
        modernZoneId: Number(zone.modernZoneId),
        triangles: zoneTriangles,
        records,
        assetsById: environmentAssetsById,
        sampleTerrain,
      });
      environmentZoneAudits.push(compactEnvironmentAudit(environmentAudit));
    } catch (error) {
      const failure = {
        modernZoneId: Number(zone.modernZoneId),
        ...classifyFailure(error, 'WATER_ENVIRONMENT_AUDIT_FAILED'),
      };
      hardFailures.push(failure);
      environmentZoneAudits.push(failure);
    }

    const terrainCounts = terrainZoneReport.assets.reduce(
      (totals, asset) => {
        if (!asset.counts) return totals;
        totals.horizontalSamples += asset.counts.horizontalSamples;
        totals.slopedSamples += asset.counts.slopedSamples;
        totals.outOfBoundsSamples += asset.counts.outOfBoundsSamples;
        totals.horizontalPenetration += asset.counts.horizontalPenetration;
        totals.horizontalFloating += asset.counts.horizontalFloating;
        totals.slopedPenetration += asset.counts.slopedPenetration;
        totals.slopedFloating += asset.counts.slopedFloating;
        return totals;
      },
      {
        horizontalSamples: 0,
        slopedSamples: 0,
        outOfBoundsSamples: 0,
        horizontalPenetration: 0,
        horizontalFloating: 0,
        slopedPenetration: 0,
        slopedFloating: 0,
      },
    );
    terrainZoneReport.counts = terrainCounts;
    terrainZoneAudits.push(terrainZoneReport);
  }
  const terrainSummary = aggregateTerrainSummary({
    zoneAudits: terrainZoneAudits,
    horizontalDeltas: terrainHorizontalDeltas,
    slopedDeltas: terrainSlopedDeltas,
  });

  const environmentSummary = aggregateEnvironmentSummary(
    environmentZoneAudits.filter((zone) => zone.counts),
  );
  const environmentRecordCount = environmentZoneAudits.reduce(
    (total, zone) => total + Number(zone.recordCount ?? 0),
    0,
  );
  const environmentEligibleRecordCount = environmentZoneAudits.reduce(
    (total, zone) => total + Number(zone.eligibleRecordCount ?? 0),
    0,
  );

  const runtimeSources = {};
  const runtimeSourceFiles = {};
  for (const [key, relative] of Object.entries(RUNTIME_SOURCE_PATHS)) {
    const filePath = path.join(projectRoot, relative);
    if (!fs.existsSync(filePath)) {
      warnings.push({
        code: 'RUNTIME_SOURCE_MISSING',
        sourceKey: key,
        path: relative,
      });
      runtimeSources[key] = '';
      runtimeSourceFiles[key] = { path: relative, exists: false };
      continue;
    }
    const buffer = fs.readFileSync(filePath);
    runtimeSources[key] = buffer.toString('utf8');
    runtimeSourceFiles[key] = {
      path: relative,
      exists: true,
      bytes: buffer.length,
      sha256: sha256(buffer),
    };
  }
  const runtimeVisibility = auditWaterRuntimeVisibility({
    metadata,
    runtimeSources,
    placementPlan,
  });
  runtimeVisibility.sourceFiles = runtimeSourceFiles;

  const rootCauseHints = buildWaterRootCauseHints({
    runtimeVisibility,
    terrainSummary,
    environmentSummary,
    placementAudit: zoneJoin,
    heightSummary: meshSummary,
  });

  const manifestNifCount = metadata.nifs?.length ?? 0;
  const parsedNifCount = loadedByNif.size;
  const report = {
    schema: WATER_QA_SCHEMA,
    mode: 'repository-archive',
    status: hardFailures.length > 0
      ? 'fail'
      : runtimeVisibility.runtimeVisibleCount < manifestNifCount
        ? 'attention'
        : 'pass',
    thresholds: WATER_QA_THRESHOLDS,
    sourceArtifacts: {
      waterMetadata: {
        path: METADATA_RELATIVE,
        bytes: metadataFile.bytes,
        sha256: metadataFile.sha256,
      },
      environment: {
        path: ENVIRONMENT_RELATIVE,
        bytes: environmentFile.bytes,
        sha256: environmentFile.sha256,
      },
      terrain: {
        path: TERRAIN_RELATIVE,
        bytes: terrainFile.bytes,
        sha256: terrainFile.sha256,
      },
      runtimeSources: runtimeSourceFiles,
    },
    summary: {
      archivedNifs: manifestNifCount,
      parsedNifs: parsedNifCount,
      coordinateBoundsPassed: coordinateBounds.passed,
      zoneJoinPassed: zoneJoin.passed,
      runtimeVisibleCount: runtimeVisibility.runtimeVisibleCount,
      runtimeBlockerCount: runtimeVisibility.assetVisibility.filter(
        (asset) => asset.blockers.length > 0,
      ).length,
      mesh: {
        rawTriangles: meshSummary.rawTriangleCount,
        validTriangles: meshSummary.validTriangleCount,
        degenerateTriangles: meshSummary.degenerateTriangleCount,
        components: meshSummary.componentCount,
        discontinuities: meshSummary.discontinuityCount,
        edgeContacts: meshSummary.edgeContactCount,
        waterfallEdgeContacts: meshSummary.waterfallEdgeContactCount,
      },
      terrain: {
        horizontalSamples: terrainSummary.counts.horizontalSamples,
        outOfBoundsSamples: terrainSummary.counts.outOfBoundsSamples,
        penetrations: terrainSummary.penetrationCount,
        floating: terrainSummary.floatingCount,
        slopedPenetrations: terrainSummary.slopedPenetrationCount,
        slopedFloating: terrainSummary.slopedFloatingCount,
      },
      environment: {
        records: environmentRecordCount,
        eligibleRecords: environmentEligibleRecordCount,
        bridges: environmentSummary.counts.bridgeCount,
        bridgesOverWaterProjection:
          environmentSummary.counts.bridgeProjectedOverlap,
        staticOverlapRecords:
          environmentSummary.counts.staticOverlapRecords,
      },
      hardFailureCount: hardFailures.length,
      warningCount: warnings.length + zoneJoin.warnings.length + (
        meshErrors.length
      ),
      rootCauseHintCount: rootCauseHints.length,
    },
    coordinateBounds,
    archiveIntegrity: {
      nifAudits,
      sceneAudits,
      errors: geometryErrors,
    },
    zoneJoin,
    mesh: {
      evidenceGrade: 'B-geometric-diagnostic',
      caveat:
        '未焊接组件与重叠水平水面按几何证据报告；陡峭边界接触单列瀑布候选，不自动判定为原版错误。',
      summary: meshSummary,
      topHeightDiscontinuities,
      topEdgeContacts,
      nifs: meshAudits,
      errors: meshErrors,
    },
    terrain: {
      evidenceGrade: 'B-geometric-diagnostic',
      caveat:
        '以三角形中心对比现代地形双线性高度；原始水位、河床与瀑布权威仍未恢复，穿透/悬空为 B 级几何诊断。',
      summary: terrainSummary,
      zones: terrainZoneAudits,
      warnings: terrainWarnings,
    },
    environment: {
      evidenceGrade: 'B-static-geometry-diagnostic',
      caveat:
        '桥/建筑/柱体足迹使用记录的 boundExtent 圆代理与水面三角投影相交；environment collisionApplied=false、elevation 非权威，结果仅用于定位接缝与锚点缺口。',
      summary: {
        ...environmentSummary,
        recordCount: environmentRecordCount,
        eligibleRecordCount: environmentEligibleRecordCount,
      },
      zones: environmentZoneAudits,
    },
    runtimeVisibility,
    rootCauseHints,
    hardFailures,
    warnings: [...warnings, ...zoneJoin.warnings],
    limitations: [
      '运行时接线结论来自静态源码契约扫描；不替代浏览器截图、游泳/碰撞或服务端实体动态测试。',
      '地形高度对比使用三角心采样与双线性地形栅格；原始水面权威高度、河床与水位规则仍需动态逆向确认。',
      '桥体与建筑足迹为 boundExtent 圆代理，非真实桥面/桥墩网格或碰撞体；桥高程来自 TOB elevationWorld，尚未做桥台/桥墩锚点 join。',
      'Zone 410 仍是 C 级候选；旧 ZoneID 百位家族共载与现代 Zone 边界不是严格一对一映射。',
      '退化三角形与陡峭边界接触按瀑布/垂直薄片候选单列；未据此直接宣称 NIF 损坏。',
      'family 4 的 w400–w409 在 499 与 410 两个现代区候选中分别做地形/环境投影审计，未视为两份素材。',
    ],
  };

  fs.mkdirSync(path.dirname(args.outputPath), { recursive: true });
  fs.writeFileSync(args.outputPath, `${JSON.stringify(report, null, 2)}\n`);

  console.log(
    `[water-world-qa] status=${report.status.toUpperCase()}`
    + ` | nifs=${report.summary.parsedNifs}/${report.summary.archivedNifs}`
    + ` | bounds=${report.summary.coordinateBoundsPassed ? 'pass' : 'fail'}`
    + ` | runtime=${report.summary.runtimeVisibleCount}/${report.summary.archivedNifs}`
    + ` | discontinuities=${report.summary.mesh.discontinuities}`
    + ` | terrain=${report.summary.terrain.penetrations}pen/${report.summary.terrain.floating}float`
    + ` | bridges=${report.summary.environment.bridgesOverWaterProjection}`
      + `/${report.summary.environment.bridges}`
    + ` | hardFailures=${hardFailures.length}`
    + ` | report=${relativePath(args.outputPath)}`,
  );
  for (const failure of hardFailures.slice(0, 20)) {
    console.error(`[water-world-qa] ${JSON.stringify(failure)}`);
  }
  if (hardFailures.length > 0) {
    process.exitCode = 1;
  }
}

main();
