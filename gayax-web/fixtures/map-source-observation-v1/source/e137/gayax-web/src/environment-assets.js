import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ENVIRONMENT_MESH_PACKAGE_FORMAT } from './environment-mesh.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const archivePath = path.join(projectRoot, 'imports', 'gayax-environment.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-environment.manifest.json',
);
const archiveRoot = path.join(
  projectRoot,
  'imports',
  'gayax-environment-assets',
);

export const ENVIRONMENT_ASSET_SCHEMA = 1;
export const SCATTER_SCENE_SCHEMA = 1;
export const ENVIRONMENT_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);

const ZONE_ID_SET = new Set(ENVIRONMENT_ZONE_IDS);
let cachedArchive = null;
let cachedManifest = null;
let cachedSummary = null;
let cachedManifestSummary = null;
let cachedManifestResponse = null;
const meshCache = new Map();
const sceneLayoutCache = new Map();

function emptyArchive(status = 'unavailable') {
  return {
    schema: ENVIRONMENT_ASSET_SCHEMA,
    status,
    source: 'client-tob-gob-tobjects-original-layout',
    packageFormat: ENVIRONMENT_MESH_PACKAGE_FORMAT,
    category: 'environment',
    evidence: {},
    placementStatus: {
      source: 'client-tob-gob-tobjects-original-layout',
      assetOrigin: 'client-tob-gob-tobjects-original',
      originalLayoutRecovered: false,
      collisionApplied: false,
      terrainAnchoringRecommended: false,
      elevationAuthoritative: true,
    },
    coordinateSystem: {},
    composition: {},
    summary: {
      modernZones: 0,
      modernBuildingRecordsInBounds: 0,
      modernBuildingRecordsOutOfBounds: 0,
      scatterMappedRecords: 0,
      scatterOutOfBoundsRecords: 0,
      scatterUnresolvedReferences: 0,
      type6NoconvertRecords: 0,
      type10ColorEffectRecords: 0,
      assets: 0,
      modelAssets: 0,
      scatterAssets: 0,
      groupAssets: 0,
      vegetationAssets: 0,
      textures: 0,
      vertices: 0,
      triangles: 0,
    },
    packages: [],
    layoutsByZone: {},
    outOfBoundsRecords: [],
    scatter: {
      schema: SCATTER_SCENE_SCHEMA,
      status: 'unavailable',
      source: 'client-tob-type3-type4-original-layout',
      placementStatus: {
        originalLayoutRecovered: false,
        collisionApplied: false,
        elevationAuthoritative: false,
        rotationAuthoritative: false,
      },
      coordinateSystem: {},
      summary: {
        modernZones: 0,
        mappedRecordCount: 0,
        outOfBoundsRecordCount: 0,
        unresolvedReferenceCount: 0,
      },
      layoutsByZone: {},
      outOfBoundsRecords: [],
      unresolvedReferences: [],
      referencedModelAssetIds: [],
      boundaries: {},
    },
    type6Noconvert: {
      schema: 1,
      status: 'unavailable',
      classification: 'noconvert-portal-or-fire-model',
      renderable: false,
      visibleGateGenerated: false,
      preserveExistingInvisibleTriggerZones: true,
      recordCount: 0,
      modernSourceRecordCount: 0,
      nonModernSourceRecordCount: 0,
      bySourceZone: {},
      byKind: { portal: 0, fire: 0 },
      byModelName: {},
      modelTable: {},
      records: [],
      clientDispatch: {},
      boundaries: {},
    },
    type10ColorEffects: {
      schema: 1,
      status: 'unavailable',
      classification: 'visual-color-effect-entity',
      renderable: false,
      modelBound: false,
      meshGap: false,
      recordCount: 0,
      modernSourceRecordCount: 0,
      nonModernSourceRecordCount: 0,
      bySourceZone: {},
      records: [],
      fieldSchema: {},
      clientDispatch: {},
      boundaries: {},
    },
    models: [],
    groups: [],
    vegetation: {
      schema: 1,
      status: 'unavailable',
      useRealTree: false,
      summary: {
        renderedInstanceCount: 0,
        resolvedClassicTreeInstances: 0,
        grassInstances: 0,
        archivedModelCount: 0,
        unresolvedRecordCount: 0,
      },
      models: [],
      layoutsByZone: {},
      unresolvedReferences: [],
      boundaries: {},
    },
    assets: [],
    textures: [],
    failures: {
      unresolvedReferences: [],
      scatterUnresolvedReferences: [],
      vegetationUnresolvedReferences: [],
      gobFailures: [],
      meshFailures: [],
    },
    limitations: [],
  };
}

export function getEnvironmentAssetArchive() {
  if (cachedArchive) return cachedArchive;
  if (!fs.existsSync(archivePath)) {
    cachedArchive = emptyArchive();
    return cachedArchive;
  }
  try {
    cachedArchive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  } catch {
    cachedArchive = emptyArchive('invalid-archive');
  }
  return cachedArchive;
}

export function getEnvironmentAssetManifest() {
  if (cachedManifest) return cachedManifest;
  if (!fs.existsSync(manifestPath)) {
    cachedManifest = {
      schema: ENVIRONMENT_ASSET_SCHEMA,
      status: 'unavailable',
      source: 'client-tob-gob-tobjects-original-layout',
      packageFormat: ENVIRONMENT_MESH_PACKAGE_FORMAT,
      summary: emptyArchive().summary,
      failures: { unresolvedReferences: 0, gobFailures: 0, meshFailures: 0 },
    };
    return cachedManifest;
  }
  try {
    cachedManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    cachedManifest = {
      schema: ENVIRONMENT_ASSET_SCHEMA,
      status: 'invalid-manifest',
      source: 'client-tob-gob-tobjects-original-layout',
      packageFormat: ENVIRONMENT_MESH_PACKAGE_FORMAT,
      summary: emptyArchive().summary,
      failures: { unresolvedReferences: 0, gobFailures: 0, meshFailures: 0 },
    };
  }
  return cachedManifest;
}

function safeArchivePath(relativePath) {
  if (typeof relativePath !== 'string' || relativePath.length === 0) {
    return null;
  }
  const resolvedRoot = path.resolve(archiveRoot);
  const resolved = path.resolve(projectRoot, relativePath);
  if (!resolved.startsWith(`${resolvedRoot}${path.sep}`)) {
    return null;
  }
  if (!fs.existsSync(resolved)) return null;
  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch {
    return null;
  }
  return stat.isFile() ? { filePath: resolved, bytes: stat.size } : null;
}

function modelSummary(model) {
  const summary = {
    assetId: model.assetId,
    type: model.type,
    kind: model.kind,
    tableKey: model.tableKey,
    modelId: model.modelId,
    modelIds: [...(model.modelIds ?? [])],
    entryName: model.entryName,
    fileName: model.fileName,
    normalizedEntryName: model.normalizedEntryName,
    packageKey: model.packageKey,
    texturePackageKey: model.texturePackageKey,
  };
  if (Array.isArray(model.usage)) {
    summary.usage = [...model.usage];
    summary.scatterReferenceCount = model.scatterReferenceCount ?? 0;
    summary.scatterReferenceTypeCounts = {
      ...(model.scatterReferenceTypeCounts ?? {}),
    };
  }
  return summary;
}

function assetSummary(asset) {
  return {
    id: asset.id,
    role: asset.role,
    kind: asset.kind,
    displayName: asset.displayName,
    meshUrl: asset.meshUrl,
    meshBytes: asset.meshBytes,
    meshSha256: asset.meshSha256,
    recommendedScale: asset.recommendedScale,
    footprintRadius: asset.footprintRadius,
    bounds: asset.bounds,
    textures: (asset.textures ?? []).map((texture) => ({ ...texture })),
    summary: asset.summary,
    source: asset.source,
  };
}

export function environmentAssetSummary() {
  if (cachedSummary) return cachedSummary;
  const archive = getEnvironmentAssetArchive();
  const manifest = getEnvironmentAssetManifest();
  const summary = {
    schema: archive.schema ?? ENVIRONMENT_ASSET_SCHEMA,
    status: archive.status ?? 'unavailable',
    source: archive.source ?? 'client-tob-gob-tobjects-original-layout',
    packageFormat: archive.packageFormat ?? ENVIRONMENT_MESH_PACKAGE_FORMAT,
    category: archive.category ?? 'environment',
    manifest,
    evidence: archive.evidence ?? {},
    placementStatus: archive.placementStatus,
    coordinateSystem: archive.coordinateSystem ?? {},
    composition: archive.composition ?? {},
    summary: archive.summary,
    packages: archive.packages ?? [],
    layoutsByZone: archive.layoutsByZone ?? {},
    outOfBoundsRecords: archive.outOfBoundsRecords ?? [],
    scatter: {
      schema: archive.scatter?.schema ?? SCATTER_SCENE_SCHEMA,
      status: archive.scatter?.status ?? 'unavailable',
      source:
        archive.scatter?.source ?? 'client-tob-type3-type4-original-layout',
      placementStatus: archive.scatter?.placementStatus ?? {
        originalLayoutRecovered: false,
        collisionApplied: false,
        elevationAuthoritative: false,
        rotationAuthoritative: false,
      },
      coordinateSystem: archive.scatter?.coordinateSystem ?? {},
      summary: archive.scatter?.summary ?? {
        modernZones: 0,
        mappedRecordCount: 0,
        outOfBoundsRecordCount: 0,
        unresolvedReferenceCount: 0,
      },
      layoutsByZone: archive.scatter?.layoutsByZone ?? {},
      outOfBoundsRecords: (
        archive.scatter?.outOfBoundsRecords ?? []
      ).map((record) => ({ ...record })),
      unresolvedReferences: (
        archive.scatter?.unresolvedReferences ?? []
      ).map((record) => ({ ...record })),
      referencedModelAssetIds: [
        ...(archive.scatter?.referencedModelAssetIds ?? []),
      ],
      referencedModelTypes: {
        ...(archive.scatter?.referencedModelTypes ?? {}),
      },
      boundaries: archive.scatter?.boundaries ?? {},
    },
    type6Noconvert: {
      schema: archive.type6Noconvert?.schema ?? 1,
      status: archive.type6Noconvert?.status ?? 'unavailable',
      classification:
        archive.type6Noconvert?.classification
        ?? 'noconvert-portal-or-fire-model',
      renderable: archive.type6Noconvert?.renderable ?? false,
      visibleGateGenerated:
        archive.type6Noconvert?.visibleGateGenerated ?? false,
      preserveExistingInvisibleTriggerZones:
        archive.type6Noconvert?.preserveExistingInvisibleTriggerZones ?? true,
      recordCount: archive.type6Noconvert?.recordCount ?? 0,
      modernSourceRecordCount:
        archive.type6Noconvert?.modernSourceRecordCount ?? 0,
      nonModernSourceRecordCount:
        archive.type6Noconvert?.nonModernSourceRecordCount ?? 0,
      bySourceZone: {
        ...(archive.type6Noconvert?.bySourceZone ?? {}),
      },
      byKind: {
        portal: archive.type6Noconvert?.byKind?.portal ?? 0,
        fire: archive.type6Noconvert?.byKind?.fire ?? 0,
        ...(archive.type6Noconvert?.byKind ?? {}),
      },
      byModelName: {
        ...(archive.type6Noconvert?.byModelName ?? {}),
      },
      modelTable: {
        ...(archive.type6Noconvert?.modelTable ?? {}),
      },
      records: (archive.type6Noconvert?.records ?? []).map(
        (record) => ({ ...record }),
      ),
      clientDispatch: {
        ...(archive.type6Noconvert?.clientDispatch ?? {}),
      },
      boundaries: archive.type6Noconvert?.boundaries ?? {},
    },
    type10ColorEffects: {
      schema: archive.type10ColorEffects?.schema ?? 1,
      status: archive.type10ColorEffects?.status ?? 'unavailable',
      classification:
        archive.type10ColorEffects?.classification
        ?? 'visual-color-effect-entity',
      renderable: archive.type10ColorEffects?.renderable ?? false,
      modelBound: archive.type10ColorEffects?.modelBound ?? false,
      meshGap: archive.type10ColorEffects?.meshGap ?? false,
      recordCount: archive.type10ColorEffects?.recordCount ?? 0,
      modernSourceRecordCount:
        archive.type10ColorEffects?.modernSourceRecordCount ?? 0,
      nonModernSourceRecordCount:
        archive.type10ColorEffects?.nonModernSourceRecordCount ?? 0,
      bySourceZone: {
        ...(archive.type10ColorEffects?.bySourceZone ?? {}),
      },
      records: (archive.type10ColorEffects?.records ?? []).map(
        (record) => ({ ...record }),
      ),
      fieldSchema: {
        ...(archive.type10ColorEffects?.fieldSchema ?? {}),
      },
      clientDispatch: {
        ...(archive.type10ColorEffects?.clientDispatch ?? {}),
      },
      boundaries: archive.type10ColorEffects?.boundaries ?? {},
    },
    models: (archive.models ?? []).map(modelSummary),
    vegetation: {
      schema: archive.vegetation?.schema ?? 1,
      status: archive.vegetation?.status ?? 'unavailable',
      source: archive.vegetation?.source ?? 'client-tob-vegetation-original-layout',
      useRealTree: archive.vegetation?.useRealTree ?? false,
      coordinateSystem: archive.vegetation?.coordinateSystem ?? {},
      summary: archive.vegetation?.summary ?? {
        renderedInstanceCount: 0,
        resolvedClassicTreeInstances: 0,
        grassInstances: 0,
        archivedModelCount: 0,
        unresolvedRecordCount: 0,
      },
      models: (archive.vegetation?.models ?? []).map((model) => ({
        ...modelSummary(model),
        referenced: Boolean(model.referenced),
        referenceCount: model.referenceCount ?? 0,
      })),
      referencedModelAssetIds: [
        ...(archive.vegetation?.referencedModelAssetIds ?? []),
      ],
      layoutsByZone: archive.vegetation?.layoutsByZone ?? {},
      summariesByZone: archive.vegetation?.summariesByZone ?? {},
      unresolvedReferences: (
        archive.vegetation?.unresolvedReferences ?? []
      ).map((record) => ({ ...record })),
      boundaries: archive.vegetation?.boundaries ?? {},
    },
    groups: (archive.groups ?? []).map((group) => ({
      assetId: group.assetId,
      groupTableKey: group.groupTableKey,
      fileName: group.fileName,
      tableRowIds: [...(group.tableRowIds ?? [])],
      componentCount: group.componentCount,
      flags: group.flags,
      components: (group.components ?? []).map((component) => ({
        componentIndex: component.componentIndex,
        type: component.type,
        typeLabel: component.typeLabel,
        id: component.id,
        flags: component.flags,
        raw: component.raw,
        localMatrix: component.localMatrix,
        assetId: component.assetId,
        model: component.model ? modelSummary(component.model) : null,
      })),
      errors: group.errors ?? [],
    })),
    assets: (archive.assets ?? []).map(assetSummary),
    textures: (archive.textures ?? []).map((texture) => ({ ...texture })),
    failures: archive.failures ?? {
      unresolvedReferences: [],
      scatterUnresolvedReferences: [],
      vegetationUnresolvedReferences: [],
      gobFailures: [],
      meshFailures: [],
    },
    limitations: archive.limitations ?? [],
  };
  cachedSummary = summary;
  return cachedSummary;
}

function layoutsWithoutRecords(layoutsByZone) {
  const layouts = {};
  for (const [zoneId, layout] of Object.entries(layoutsByZone ?? {})) {
    if (!layout || typeof layout !== 'object' || Array.isArray(layout)) {
      layouts[zoneId] = layout;
      continue;
    }
    const { records, ...metadata } = layout;
    layouts[zoneId] = metadata;
  }
  return layouts;
}

export function environmentAssetManifestSummary() {
  if (cachedManifestSummary) return cachedManifestSummary;
  const summary = environmentAssetSummary();
  cachedManifestSummary = {
    ...summary,
    layoutsByZone: layoutsWithoutRecords(summary.layoutsByZone),
    scatter: {
      ...summary.scatter,
      layoutsByZone: layoutsWithoutRecords(summary.scatter?.layoutsByZone),
    },
    vegetation: {
      ...summary.vegetation,
      layoutsByZone: layoutsWithoutRecords(
        summary.vegetation?.layoutsByZone,
      ),
    },
  };
  return cachedManifestSummary;
}

export function environmentAssetManifestResponse() {
  if (cachedManifestResponse) return cachedManifestResponse;
  const body = Buffer.from(JSON.stringify(environmentAssetManifestSummary()));
  cachedManifestResponse = {
    bytes: body.length,
    body,
  };
  return cachedManifestResponse;
}

export function getEnvironmentZoneLayout(zoneId) {
  const normalized = String(zoneId ?? '').trim().toLowerCase();
  if (!ZONE_ID_SET.has(normalized)) return null;
  return getEnvironmentAssetArchive().layoutsByZone?.[normalized] ?? null;
}

function decodedSceneRotation(flags) {
  const normalizedFlags = (Number(flags) || 0) & 0xffff;
  const flagsLowByte = normalizedFlags & 0xff;
  const flagsHighBitSet = (normalizedFlags & 0x8000) !== 0;
  return {
    flagsLowByte,
    flagsHighBitSet,
    rotationBranchStatus: 'decoded',
    rotationBranch: {
      status: 'decoded',
      flagsLowByte,
      flagsHighBitSet,
      appliedYawSource: 'transformA',
      branchSemantics: 'decoded-low-byte-bit15',
      axis: normalizedFlags === 0
        ? null
        : flagsHighBitSet
          ? 'client-y'
          : 'client-x',
      quarterTurns: flagsLowByte % 4,
    },
  };
}

export function getEnvironmentSceneLayout(zoneId) {
  const normalized = String(zoneId ?? '').trim().toLowerCase();
  if (!ZONE_ID_SET.has(normalized)) return null;
  if (sceneLayoutCache.has(normalized)) return sceneLayoutCache.get(normalized);
  const archive = getEnvironmentAssetArchive();
  const layout = archive.layoutsByZone?.[normalized] ?? null;
  if (!layout) return null;
  const records = (layout.records ?? []).map((record) => {
    const coordinate = record.coordinate ?? {};
    const transform = record.derivedTransform ?? {};
    const flags = record.flags ?? 0;
    const rotation = decodedSceneRotation(flags);
    return {
      instanceId: record.instanceId,
      kind: record.kind,
      assetId: record.assetId,
      sourceZoneId: record.sourceZoneId,
      sourceFile: record.sourceFile ?? null,
      recordIndex: record.recordIndex,
      type: record.type,
      id: record.id,
      flags,
      flagsLowByte: record.flagsLowByte ?? rotation.flagsLowByte,
      flagsHighBitSet: record.flagsHighBitSet ?? rotation.flagsHighBitSet,
      flagsStatus: record.flagsStatus
        ?? (flags === 0
          ? 'zero'
          : 'nonzero-rotation-decoded-other-bits-unverified'),
      rotationBranchStatus: record.rotationBranchStatus
        ?? rotation.rotationBranchStatus,
      rotationBranch: record.rotationBranch
        ? { ...record.rotationBranch }
        : rotation.rotationBranch,
      status: record.status,
      referenceStatus: record.referenceStatus,
      x: coordinate.modernLocalX,
      y: coordinate.modernLocalY,
      elevationWorld: coordinate.elevationWorld,
      yawRadians: transform.yawRadians ?? 0,
      scale: transform.scale ?? 1,
      footprintRadiusWorld: transform.footprintRadiusWorld ?? null,
      footprintRadiusSource: transform.footprintRadiusClient ?? null,
      componentCount: record.components?.length ?? 0,
      groupAssetId: record.group?.assetId ?? null,
      modelAssetId: record.model?.assetId ?? null,
      raw: {
        clientWorldX: record.raw?.clientWorldX ?? null,
        clientWorldY: record.raw?.clientWorldY ?? null,
        elevation: record.raw?.elevation ?? null,
        transformA: record.raw?.transformA ?? null,
        transformB: record.raw?.transformB ?? null,
        boundExtent: record.raw?.boundExtent ?? null,
      },
    };
  });
  const buildingInstanceCount = records.filter(
    (record) => record.kind === 'building',
  ).length;
  const groupInstanceCount = records.filter(
    (record) => record.kind.startsWith('group'),
  ).length;
  const scene = {
    schema: archive.schema ?? ENVIRONMENT_ASSET_SCHEMA,
    zoneId: layout.zoneId,
    label: layout.label,
    bounds: layout.bounds,
    sourceZoneIds: layout.sourceZoneIds,
    sourceZones: layout.sourceZones,
    source: archive.source ?? 'client-tob-gob-tobjects-original-layout',
    placementStatus: {
      ...(archive.placementStatus ?? {}),
      originalLayoutRecovered: true,
      collisionApplied: false,
      terrainAnchoringRecommended: false,
      elevationAuthoritative: true,
    },
    coordinateSystem: archive.coordinateSystem ?? {},
    summary: {
      instanceCount: records.length,
      buildingInstanceCount,
      groupInstanceCount,
      componentCount: records.reduce(
        (total, record) => total + record.componentCount,
        0,
      ),
      uniqueAssetCount: new Set(records.map((record) => record.assetId)).size,
      sourceZoneCount: layout.sourceZoneIds?.length ?? 0,
      outOfBoundsRecordCount: archive.outOfBoundsRecords?.filter(
        (record) => Number(record.modernZoneId) === Number(normalized),
      ).length ?? 0,
    },
    records,
  };
  sceneLayoutCache.set(normalized, scene);
  return scene;
}

export function getVegetationZoneLayout(zoneId) {
  const normalized = String(zoneId ?? '').trim().toLowerCase();
  if (!ZONE_ID_SET.has(normalized)) return null;
  return (
    getEnvironmentAssetArchive().vegetation?.layoutsByZone?.[normalized]
    ?? null
  );
}

export function getVegetationSceneLayout(zoneId) {
  const normalized = String(zoneId ?? '').trim().toLowerCase();
  if (!ZONE_ID_SET.has(normalized)) return null;
  const cacheKey = `vegetation:${normalized}`;
  if (sceneLayoutCache.has(cacheKey)) return sceneLayoutCache.get(cacheKey);
  const archive = getEnvironmentAssetArchive();
  const layout = archive.vegetation?.layoutsByZone?.[normalized] ?? null;
  if (!layout) return null;
  const records = (layout.records ?? []).map((record) => {
    const coordinate = record.coordinate ?? {};
    const transform = record.derivedTransform ?? {};
    return {
      instanceId: record.instanceId,
      kind: record.kind,
      assetId: record.assetId,
      sourceZoneId: record.sourceZoneId,
      sourceFile: record.sourceFile ?? null,
      recordIndex: record.recordIndex,
      sourceType: record.sourceType,
      sourceId: record.sourceId,
      type: record.type,
      id: record.id,
      flags: record.flags ?? 0,
      flagsStatus: record.flagsStatus
        ?? (record.flags ? 'nonzero-preserved-transform-unverified' : 'zero'),
      status: record.status,
      referenceStatus: record.referenceStatus,
      x: coordinate.modernLocalX,
      y: coordinate.modernLocalY,
      elevationWorld: coordinate.elevationWorld,
      yawRadians: transform.yawRadians ?? 0,
      scale: transform.scale ?? 1,
      footprintRadiusWorld: transform.footprintRadiusWorld ?? null,
      footprintRadiusSource: transform.footprintRadiusClient ?? null,
      sourceBoundExtentClient: transform.sourceBoundExtentClient ?? null,
      boundExtentSemantics: transform.boundExtentSemantics ?? null,
      modelAssetId: record.model?.assetId ?? null,
      conversion: record.conversion
        ? { ...record.conversion }
        : null,
      raw: { ...(record.raw ?? {}) },
      sourceRaw: { ...(record.sourceRaw ?? {}) },
    };
  });
  const treeInstanceCount = records.filter(
    (record) => record.kind === 'tree',
  ).length;
  const grassInstanceCount = records.filter(
    (record) => record.kind === 'grass',
  ).length;
  const scene = {
    schema: archive.schema ?? ENVIRONMENT_ASSET_SCHEMA,
    zoneId: layout.zoneId,
    label: layout.label,
    bounds: layout.bounds,
    sourceZoneIds: layout.sourceZoneIds,
    sourceZones: layout.sourceZones,
    source: archive.vegetation?.source ?? 'client-tob-vegetation-original-layout',
    useRealTree: false,
    placementStatus: {
      ...(archive.placementStatus ?? {}),
      originalLayoutRecovered: true,
      collisionApplied: false,
      terrainAnchoringRecommended: true,
      elevationAuthoritative: false,
    },
    coordinateSystem:
      archive.vegetation?.coordinateSystem ?? archive.coordinateSystem ?? {},
    summary: {
      instanceCount: records.length,
      treeInstanceCount,
      grassInstanceCount,
      type7MatchedCount: records.filter(
        (record) => record.conversion?.mapped === true,
      ).length,
      type7FallbackCount: records.filter(
        (record) => record.conversion?.fallback === true,
      ).length,
      uniqueAssetCount: new Set(records.map((record) => record.assetId)).size,
      sourceZoneCount: layout.sourceZoneIds?.length ?? 0,
      unresolvedRecordCount: layout.unresolvedRecords?.length ?? 0,
    },
    unresolvedRecords: (layout.unresolvedRecords ?? []).map(
      (record) => ({ ...record }),
    ),
    records,
  };
  sceneLayoutCache.set(cacheKey, scene);
  return scene;
}

export function getScatterZoneLayout(zoneId) {
  const normalized = String(zoneId ?? '').trim().toLowerCase();
  if (!ZONE_ID_SET.has(normalized)) return null;
  return (
    getEnvironmentAssetArchive().scatter?.layoutsByZone?.[normalized]
    ?? null
  );
}

function scatterSceneRecord(record) {
  const coordinate = record.coordinate ?? {};
  const transform = record.derivedTransform ?? {};
  const flags = record.flags ?? 0;
  const rotation = decodedSceneRotation(flags);
  return {
    instanceId: record.instanceId,
    kind: record.kind,
    assetId: record.assetId ?? null,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile ?? null,
    recordIndex: record.recordIndex,
    type: record.type,
    typeLabel: record.typeLabel,
    id: record.id,
    flags,
    flagsLowByte: record.flagsLowByte ?? rotation.flagsLowByte,
    flagsHighBitSet: record.flagsHighBitSet ?? rotation.flagsHighBitSet,
    flagsStatus: record.flagsStatus
      ?? (flags === 0
        ? 'zero'
        : 'nonzero-rotation-decoded-other-bits-unverified'),
    rotationBranchStatus: record.rotationBranchStatus
      ?? rotation.rotationBranchStatus,
    rotationBranch: record.rotationBranch
      ? { ...record.rotationBranch }
      : rotation.rotationBranch,
    status: record.status,
    inModernBounds: record.inModernBounds ?? true,
    referenceStatus: record.referenceStatus ?? 'resolved',
    x: coordinate.modernLocalX ?? null,
    y: coordinate.modernLocalY ?? null,
    elevationWorld: coordinate.elevationWorld ?? null,
    yawRadians: transform.yawRadians ?? 0,
    scale: transform.scale ?? 1,
    footprintRadiusWorld: transform.footprintRadiusWorld ?? null,
    footprintRadiusSource: transform.footprintRadiusClient ?? null,
    sourceBoundExtentClient: transform.sourceBoundExtentClient ?? null,
    boundExtentStatus: transform.boundExtentStatus ?? null,
    modelAssetId: record.model?.assetId ?? record.assetId ?? null,
    placementStatus: {
      collisionApplied: false,
      elevationAuthoritative: false,
    },
    raw: { ...(record.raw ?? {}) },
  };
}

export function getScatterSceneLayout(zoneId) {
  const normalized = String(zoneId ?? '').trim().toLowerCase();
  if (!ZONE_ID_SET.has(normalized)) return null;
  const cacheKey = `scatter:${normalized}`;
  if (sceneLayoutCache.has(cacheKey)) return sceneLayoutCache.get(cacheKey);
  const archive = getEnvironmentAssetArchive();
  const layout = archive.scatter?.layoutsByZone?.[normalized] ?? null;
  if (!layout) return null;
  const records = (layout.records ?? []).map(scatterSceneRecord);
  const unresolvedRecords = (layout.unresolvedRecords ?? []).map(
    scatterSceneRecord,
  );
  const outOfBoundsRecords = (layout.outOfBoundsRecords ?? []).map(
    scatterSceneRecord,
  );
  const failureIds = new Set(
    (archive.failures?.meshFailures ?? []).map((failure) => failure.assetId),
  );
  const failedAssetIds = new Set();
  let failedMeshInstanceCount = 0;
  for (const record of records) {
    if (!failureIds.has(record.assetId)) continue;
    failedAssetIds.add(record.assetId);
    failedMeshInstanceCount += 1;
  }
  const scatterPlacement = archive.scatter?.placementStatus ?? {};
  const scene = {
    schema: archive.scatter?.schema ?? SCATTER_SCENE_SCHEMA,
    sceneKind: 'scatter',
    zoneId: layout.zoneId,
    label: layout.label,
    bounds: layout.bounds,
    sourceZoneIds: layout.sourceZoneIds,
    sourceZones: layout.sourceZones,
    source:
      archive.scatter?.source ?? 'client-tob-type3-type4-original-layout',
    placementStatus: {
      ...scatterPlacement,
      originalLayoutRecovered: true,
      collisionApplied: false,
      terrainAnchoringRecommended: true,
      elevationAuthoritative: false,
      rotationAuthoritative: true,
    },
    coordinateSystem:
      archive.scatter?.coordinateSystem ?? archive.coordinateSystem ?? {},
    boundaries: archive.scatter?.boundaries ?? {},
    summary: {
      instanceCount: records.length,
      objectInstanceCount: records.filter(
        (record) => record.kind === 'scatter-object',
      ).length,
      specialInstanceCount: records.filter(
        (record) => record.kind === 'scatter-special',
      ).length,
      uniqueAssetCount: new Set(
        records.map((record) => record.assetId),
      ).size,
      sourceZoneCount: layout.sourceZoneIds?.length ?? 0,
      outOfBoundsRecordCount: outOfBoundsRecords.length,
      unresolvedRecordCount: unresolvedRecords.length,
      nonzeroFlagRecordCount: layout.nonzeroFlagRecordCount ?? 0,
      rotationBranchDecodedCount:
        records.length + unresolvedRecords.length + outOfBoundsRecords.length,
      rotationBranchUnresolvedCount: 0,
      failedMeshAssetCount: failedAssetIds.size,
      failedMeshInstanceCount,
      drawableInstanceCount: records.length - failedMeshInstanceCount,
    },
    failedAssetIds: [...failedAssetIds].sort(),
    records,
    unresolvedRecords,
    outOfBoundsRecords,
  };
  sceneLayoutCache.set(cacheKey, scene);
  return scene;
}

export function getEnvironmentMeshPackage(assetId) {
  const normalized = String(assetId ?? '').trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) return null;
  if (meshCache.has(normalized)) return meshCache.get(normalized);
  const archive = getEnvironmentAssetArchive();
  const entry = (archive.assets ?? []).find(
    (candidate) => candidate.id === normalized,
  );
  if (!entry) return null;
  const file = safeArchivePath(entry.meshPath);
  if (!file) return null;
  if (Number.isInteger(entry.meshBytes) && file.bytes !== entry.meshBytes) {
    return null;
  }
  let mesh;
  try {
    mesh = JSON.parse(fs.readFileSync(file.filePath, 'utf8'));
  } catch {
    return null;
  }
  if (
    mesh.assetId !== normalized
    || mesh.id !== normalized
    || mesh.category !== 'environment'
    || mesh.packageFormat !== ENVIRONMENT_MESH_PACKAGE_FORMAT
  ) {
    return null;
  }
  meshCache.set(normalized, mesh);
  return mesh;
}

export function getEnvironmentTexture(fileName) {
  const normalized = String(fileName ?? '').trim().toLowerCase();
  if (
    !/^[a-z0-9][a-z0-9_.-]*\.png$/.test(normalized)
    || normalized.includes('..')
  ) {
    return null;
  }
  const archive = getEnvironmentAssetArchive();
  const entry = (archive.textures ?? []).find(
    (candidate) => candidate.fileName === normalized,
  );
  if (!entry) return null;
  const file = safeArchivePath(entry.path);
  if (!file) return null;
  if (Number.isInteger(entry.bytes) && file.bytes !== entry.bytes) {
    return null;
  }
  return {
    ...entry,
    filePath: file.filePath,
    bytes: file.bytes,
    contentType: 'image/png',
  };
}

export const ENVIRONMENT_ASSET_PATHS = Object.freeze({
  archive: archivePath,
  manifest: manifestPath,
  archiveRoot,
});
