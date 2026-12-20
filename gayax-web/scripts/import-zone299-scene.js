#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PROJECT_ROOT,
  ZONE_299_BOUNDS,
  ZONE_299_MANIFEST_PLACEMENT_SOURCE,
  ZONE_299_SCENE_MANIFEST_SCHEMA,
  ZONE_299_SCENE_MANIFEST_SCHEMA_VERSION,
  ZONE_299_SCENE_RECORD_COUNTS,
  ZONE_299_SOURCE_ELEVATION_POLICY,
  ZONE_299_SOURCE_ZONE_SPECS,
  sha256,
  validateZone299SceneManifest,
} from '../src/zone299-scene-manifest.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const DEFAULT_AUTHORITY_MANIFEST_PATH = path.join(
  PROJECT_ROOT,
  'output',
  'forward-zone299-authoritative-manifest',
  'zone299-authoritative-manifest.json',
);
export const DEFAULT_SCENE_INVENTORY_PATH = path.join(
  PROJECT_ROOT,
  'output',
  'forward-zone299-scene-inventory',
  'zone-299-scene-inventory.json',
);
export const DEFAULT_OUTPUT_PATH = path.join(
  PROJECT_ROOT,
  'imports',
  'gayax-zone299-scene.json',
);

export const AUTHORITATIVE_MANIFEST_SCHEMA =
  'gayax.forward.zone299-authoritative-manifest.v1';
export const SCENE_INVENTORY_SCHEMA =
  'gayax.forward.zone299-scene-inventory.v1';
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

const ENVIRONMENT_COORDINATE_SYSTEM = Object.freeze({
  clientUnitsPerWorldUnit: 20,
  worldScale: 0.05,
  formula: {
    serverWorldX: 'clientWorldX / 20',
    serverWorldY: 'clientWorldY / 20',
    elevationWorld: 'elevation / 20',
    modernLocalX: 'serverWorldX - modernBounds.minX',
    modernLocalY: 'serverWorldY - modernBounds.minY',
  },
  source: 'nif-z-up-right-handed',
  target: 'webgl-y-up-right-handed',
  transform: '(x, y, z) -> (x, z, +y)',
  determinant: -1,
  winding: 'reversed-to-compensate-reflection',
  recommendedScale: 0.05,
});

const BASE_COORDINATE_SYSTEM = Object.freeze({
  clientUnitsPerWorldUnit: 20,
  worldScale: 0.05,
  formula: {
    serverWorldX: 'clientWorldX / 20',
    serverWorldY: 'clientWorldY / 20',
    elevationWorld: 'elevation / 20',
    modernLocalX: 'serverWorldX - modernBounds.minX',
    modernLocalY: 'serverWorldY - modernBounds.minY',
  },
});

const PLACEMENT_POLICY = Object.freeze({
  ...ZONE_299_SOURCE_ELEVATION_POLICY,
  sourceElevationPolicy: 'tob-source-elevation-authoritative',
  runtimeTerrainSnapping: false,
});

function importError(code, message, { cause = null, details = {} } = {}) {
  const error = cause
    ? new Error(message, { cause })
    : new Error(message);
  error.code = code;
  error.details = details;
  return error;
}

function toPosix(value) {
  return String(value).replaceAll('\\', '/');
}

function projectPath(filePath) {
  const absolute = path.resolve(filePath);
  const relative = path.relative(PROJECT_ROOT, absolute);
  if (
    relative
    && !relative.startsWith('..')
    && !path.isAbsolute(relative)
  ) {
    return toPosix(relative);
  }
  return toPosix(path.basename(absolute));
}

function normalizeSourceFile(filePath, label) {
  const normalized = toPosix(String(filePath ?? ''));
  const stripped = normalized.startsWith('gayax-web/')
    ? normalized.slice('gayax-web/'.length)
    : normalized;
  if (!stripped.startsWith('imports/')) {
    throw importError(
      'ZONE299_SCENE_IMPORT_PROVENANCE_INVALID',
      `${label} 不在 imports 归档内：${normalized}`,
    );
  }
  return stripped;
}

function round(value, digits = 6) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw importError(
      'ZONE299_SCENE_IMPORT_NUMBER_INVALID',
      `期望有限数值，实际为 ${String(value)}`,
    );
  }
  const factor = 10 ** digits;
  const rounded = Math.round(numeric * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    throw importError(
      'ZONE299_SCENE_IMPORT_ALIGNMENT_FAILED',
      `${label} 不一致：期望 ${String(expected)}，实际 ${String(actual)}`,
    );
  }
}

function assertObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw importError(
      'ZONE299_SCENE_IMPORT_INPUT_INVALID',
      `${label} 必须是对象`,
    );
  }
  return value;
}

function assertArray(value, label, length = null) {
  if (!Array.isArray(value)) {
    throw importError(
      'ZONE299_SCENE_IMPORT_INPUT_INVALID',
      `${label} 必须是数组`,
    );
  }
  if (length !== null && value.length !== length) {
    throw importError(
      'ZONE299_SCENE_IMPORT_INPUT_INVALID',
      `${label} 长度应为 ${length}，实际为 ${value.length}`,
    );
  }
  return value;
}

function numericSort(left, right) {
  return Number(left) - Number(right);
}

function sortedObject(value) {
  return Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => left.localeCompare(right)),
  );
}

function readJsonInput(filePath, role, expectedSchema) {
  const absolutePath = path.resolve(filePath);
  const displayedPath = projectPath(absolutePath);
  let stat;
  let buffer;
  try {
    stat = fs.statSync(absolutePath);
    buffer = fs.readFileSync(absolutePath);
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') {
      throw importError(
        'ZONE299_SCENE_IMPORT_INPUT_MISSING',
        `缺少 Zone 299 统一场景导入输入（${role}）：${displayedPath}`,
        {
          cause: error,
          details: { role, filePath: absolutePath, displayPath: displayedPath },
        },
      );
    }
    throw importError(
      'ZONE299_SCENE_IMPORT_INPUT_READ_FAILED',
      `无法读取 Zone 299 统一场景导入输入（${role}）：${displayedPath}`,
      {
        cause: error,
        details: { role, filePath: absolutePath, displayPath: displayedPath },
      },
    );
  }
  if (!stat.isFile()) {
    throw importError(
      'ZONE299_SCENE_IMPORT_INPUT_READ_FAILED',
      `Zone 299 统一场景导入输入不是普通文件（${role}）：${displayedPath}`,
      { details: { role, filePath: absolutePath, displayPath: displayedPath } },
    );
  }
  let data;
  try {
    data = JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw importError(
      'ZONE299_SCENE_IMPORT_INPUT_INVALID_JSON',
      `Zone 299 统一场景导入输入 JSON 无效（${role}）：${displayedPath}`,
      {
        cause: error,
        details: { role, filePath: absolutePath, displayPath: displayedPath },
      },
    );
  }
  if (data?.schema !== expectedSchema) {
    throw importError(
      'ZONE299_SCENE_IMPORT_INPUT_SCHEMA_MISMATCH',
      `输入 schema 不匹配（${role}）：期望 ${expectedSchema}，实际 ${String(data?.schema)}`,
      {
        details: {
          role,
          filePath: absolutePath,
          displayPath: displayedPath,
          expectedSchema,
          actualSchema: data?.schema ?? null,
        },
      },
    );
  }
  return {
    data,
    pin: {
      role,
      path: displayedPath,
      bytes: buffer.length,
      sha256: sha256(buffer),
      schema: data.schema,
      generatedAt: data.generatedAt ?? null,
    },
  };
}

function recordPlacementStatus() {
  return {
    collisionApplied: false,
    anchorToTerrain: false,
    terrainAnchoringRecommended: false,
    elevationAuthoritative: true,
    source: 'client-tob-source-elevation',
    placementSource: ZONE_299_MANIFEST_PLACEMENT_SOURCE,
  };
}

function environmentRotation(instance, inventoryRecord) {
  const flags = instance.transform?.flags;
  assertObject(flags, `${instance.instanceId}.transform.flags`);
  const rotationBranch = {
    status: 'decoded',
    flagsLowByte: flags.lowByte,
    flagsHighBitSet: flags.highBitSet,
    appliedYawSource: 'transformA',
    branchSemantics: 'decoded-low-byte-bit15',
    axis: flags.rotationAxis,
    quarterTurns: flags.quarterTurns,
  };
  if (inventoryRecord) {
    assertEqual(inventoryRecord.rotationBranchStatus, 'decoded', `${instance.instanceId}.rotationBranchStatus`);
    assertEqual(
      inventoryRecord.flagsStatus,
      flags.flags === 0
        ? 'zero'
        : 'nonzero-rotation-decoded-other-bits-unverified',
      `${instance.instanceId}.flagsStatus`,
    );
  }
  return {
    flagsLowByte: rotationBranch.flagsLowByte,
    flagsHighBitSet: rotationBranch.flagsHighBitSet,
    flagsStatus: flags.flags === 0
      ? 'zero'
      : 'nonzero-rotation-decoded-other-bits-unverified',
    rotationBranchStatus: 'decoded',
    rotationBranch,
  };
}

function environmentRaw(instance) {
  return {
    clientWorldX: instance.rawClient.x,
    clientWorldY: instance.rawClient.y,
    elevation: instance.rawClient.z,
    transformA: instance.rawClient.yaw,
    transformB: instance.rawClient.scale,
    boundExtent: instance.rawClient.boundExtent,
  };
}

function decodedRotationFromFlags(flags) {
  const normalized = Number(flags) & 0xffff;
  const lowByte = normalized & 0xff;
  const highBitSet = (normalized & 0x8000) !== 0;
  return {
    flagsLowByte: lowByte,
    flagsHighBitSet: highBitSet,
    flagsStatus: normalized === 0
      ? 'zero'
      : 'nonzero-rotation-decoded-other-bits-unverified',
    rotationBranchStatus: 'decoded',
    rotationBranch: {
      status: 'decoded',
      flagsLowByte: lowByte,
      flagsHighBitSet: highBitSet,
      appliedYawSource: 'transformA',
      branchSemantics: 'decoded-low-byte-bit15',
      axis: normalized === 0
        ? null
        : highBitSet
          ? 'client-y'
          : 'client-x',
      quarterTurns: lowByte % 4,
    },
  };
}

function normalizeEnvironmentInstance(instance, inventoryRecord) {
  assertObject(instance, 'environment instance');
  assertObject(instance.source, `${instance.instanceId}.source`);
  assertObject(instance.rawClient, `${instance.instanceId}.rawClient`);
  assertObject(instance.coordinate, `${instance.instanceId}.coordinate`);
  assertObject(instance.transform, `${instance.instanceId}.transform`);
  const sourceFile = normalizeSourceFile(
    instance.source.file,
    `${instance.instanceId}.source.file`,
  );
  const raw = environmentRaw(instance);
  if (inventoryRecord) {
    assertEqual(inventoryRecord.sourceZoneId, instance.subzoneId, `${instance.instanceId}.sourceZoneId`);
    assertEqual(inventoryRecord.sourceFile, sourceFile, `${instance.instanceId}.sourceFile`);
    assertEqual(inventoryRecord.recordIndex, instance.source.recordIndex, `${instance.instanceId}.recordIndex`);
    assertEqual(inventoryRecord.type, instance.source.type, `${instance.instanceId}.type`);
    assertEqual(inventoryRecord.id, instance.source.id, `${instance.instanceId}.id`);
    assertEqual(inventoryRecord.flags, instance.source.flags, `${instance.instanceId}.flags`);
    assertEqual(inventoryRecord.kind, instance.kind, `${instance.instanceId}.kind`);
    assertEqual(inventoryRecord.assetId, instance.assetId, `${instance.instanceId}.assetId`);
    if (
      Math.abs(
        Number(inventoryRecord.derivedTransform?.scale)
        - Number(instance.transform.sourceScale),
      ) > 1e-5
    ) {
      throw importError(
        'ZONE299_SCENE_IMPORT_ALIGNMENT_FAILED',
        `${instance.instanceId}.scale 与权威 sourceScale 不一致`,
      );
    }
    for (const [key, value] of Object.entries(raw)) {
      assertEqual(inventoryRecord.raw?.[key], value, `${instance.instanceId}.raw.${key}`);
    }
  }
  const rotation = environmentRotation(instance, inventoryRecord);
  const x = inventoryRecord
    ? inventoryRecord.coordinate.modernLocalX
    : round(instance.coordinate.modernLocal.x);
  const y = inventoryRecord
    ? inventoryRecord.coordinate.modernLocalY
    : round(instance.coordinate.modernLocal.y);
  const elevationWorld = inventoryRecord
    ? inventoryRecord.coordinate.elevationWorld
    : round(instance.coordinate.modernLocal.z);
  const yawRadians = inventoryRecord
    ? inventoryRecord.derivedTransform.yawRadians
    : round(instance.transform.yawRadians);
  const footprintRadiusSource = inventoryRecord
    ? inventoryRecord.derivedTransform.footprintRadiusClient
    : round(raw.boundExtent);
  const footprintRadiusWorld = inventoryRecord
    ? inventoryRecord.derivedTransform.footprintRadiusWorld
    : round(Math.abs(raw.boundExtent) / 20);
  const runtimeScale = inventoryRecord
    ? inventoryRecord.derivedTransform.scale
    : round(instance.transform.sourceScale);
  return {
    ...instance,
    source: {
      ...instance.source,
      file: sourceFile,
      table: instance.source.table ? { ...instance.source.table } : null,
    },
    sourceZoneId: instance.subzoneId,
    sourceFile,
    recordIndex: instance.source.recordIndex,
    type: instance.source.type,
    id: instance.source.id,
    flags: instance.source.flags,
    ...rotation,
    status: instance.coordinate.inModernBounds
      ? 'IN_MODERN_BOUNDS'
      : 'OUT_OF_MODERN_BOUNDS',
    referenceStatus: inventoryRecord?.referenceStatus ?? 'resolved',
    x,
    y,
    elevationWorld,
    yawRadians,
    scale: runtimeScale,
    sourceScale: instance.transform.sourceScale,
    effectiveScale: instance.transform.effectiveScale,
    recommendedScale: instance.transform.recommendedScale,
    footprintRadiusWorld,
    footprintRadiusSource,
    componentCount: instance.components?.length ?? 0,
    groupAssetId: instance.group?.assetId ?? null,
    modelAssetId: instance.assetId,
    raw,
    placementSource: ZONE_299_MANIFEST_PLACEMENT_SOURCE,
    placementStatus: recordPlacementStatus(),
  };
}

function environmentCoordinateSystem() {
  return {
    ...ENVIRONMENT_COORDINATE_SYSTEM,
    formula: { ...ENVIRONMENT_COORDINATE_SYSTEM.formula },
  };
}

function baseCoordinateSystem() {
  return {
    ...BASE_COORDINATE_SYSTEM,
    formula: { ...BASE_COORDINATE_SYSTEM.formula },
  };
}

function buildEnvironment(authority, inventory) {
  assertArray(authority.instances, 'authority.instances', ZONE_299_SCENE_RECORD_COUNTS.environmentRecords);
  const inventoryRecords = assertArray(
    inventory.scene?.environment?.records,
    'inventory.scene.environment.records',
    ZONE_299_SCENE_RECORD_COUNTS.environmentRecords,
  );
  const inventoryById = new Map();
  for (const [index, record] of inventoryRecords.entries()) {
    assertObject(record, `inventory.environment.records[${index}]`);
    if (inventoryById.has(record.instanceId)) {
      throw importError(
        'ZONE299_SCENE_IMPORT_ALIGNMENT_FAILED',
        `环境清单 instanceId 重复：${record.instanceId}`,
      );
    }
    inventoryById.set(record.instanceId, record);
  }
  const records = authority.instances.map((instance) => {
    const inventoryRecord = inventoryById.get(instance.instanceId);
    if (!inventoryRecord) {
      throw importError(
        'ZONE299_SCENE_IMPORT_ALIGNMENT_FAILED',
        `权威实例未在场景盘点中找到：${instance.instanceId}`,
      );
    }
    if (inventoryRecord.recordIndex !== instance.source?.recordIndex) {
      throw importError(
        'ZONE299_SCENE_IMPORT_ALIGNMENT_FAILED',
        `权威实例与盘点序号不一致：${instance.instanceId}`,
      );
    }
    return normalizeEnvironmentInstance(instance, inventoryRecord);
  });
  const rawExceptions = assertArray(
    authority.rawExceptions,
    'authority.rawExceptions',
    ZONE_299_SCENE_RECORD_COUNTS.environmentRawExceptions,
  ).map((instance) => normalizeEnvironmentInstance(instance, null));
  const buildingInstanceCount = records.filter(
    (record) => record.kind === 'building',
  ).length;
  const groupInstanceCount = records.filter(
    (record) => record.kind.startsWith('group'),
  ).length;
  return {
    schema: 'gayax.zone299.environment.v1',
    source: 'client-tob-gob-tobjects-zone299-authoritative-layout',
    placementPolicy: { ...PLACEMENT_POLICY },
    coordinateSystem: environmentCoordinateSystem(),
    summary: {
      instanceCount: records.length,
      buildingInstanceCount,
      groupInstanceCount,
      componentCount: records.reduce(
        (total, record) => total + record.componentCount,
        0,
      ),
      uniqueAssetCount: new Set(records.map((record) => record.assetId)).size,
      sourceZoneCount: ZONE_299_SOURCE_ZONE_SPECS.length,
      outOfBoundsRecordCount: rawExceptions.length,
    },
    sourceSummary: structuredClone(inventory.scene.environment.summary),
    records,
    rawExceptions,
    rawGroupOutOfBounds: structuredClone(
      inventory.scene.environment.rawGroupOutOfBounds ?? [],
    ),
    gobSummary: structuredClone(authority.gobSummary ?? []),
    gobComponentsSummary: structuredClone(
      authority.gobComponentsSummary ?? {},
    ),
    collisionTemplates: structuredClone(authority.collisionTemplates ?? {}),
  };
}

function normalizeVegetationRecord(record, index) {
  assertObject(record, `vegetation.records[${index}]`);
  const sourceFile = normalizeSourceFile(
    record.sourceFile,
    `vegetation.records[${index}].sourceFile`,
  );
  const coordinate = assertObject(
    record.coordinate,
    `vegetation.records[${index}].coordinate`,
  );
  const derivedTransform = assertObject(
    record.derivedTransform,
    `vegetation.records[${index}].derivedTransform`,
  );
  return {
    ...record,
    sourceFile,
    x: coordinate.modernLocalX,
    y: coordinate.modernLocalY,
    elevationWorld: coordinate.elevationWorld,
    yawRadians: derivedTransform.yawRadians,
    scale: derivedTransform.scale,
    footprintRadiusWorld: derivedTransform.footprintRadiusWorld ?? null,
    footprintRadiusSource: derivedTransform.footprintRadiusClient ?? null,
    sourceBoundExtentClient:
      derivedTransform.sourceBoundExtentClient ?? null,
    boundExtentSemantics: derivedTransform.boundExtentSemantics ?? null,
    modelAssetId: record.model?.assetId ?? record.assetId ?? null,
    placementSource: ZONE_299_MANIFEST_PLACEMENT_SOURCE,
    placementStatus: recordPlacementStatus(),
  };
}

function buildVegetation(inventory) {
  const source = assertObject(
    inventory.scene?.vegetation,
    'inventory.scene.vegetation',
  );
  const records = assertArray(
    source.records,
    'inventory.scene.vegetation.records',
    ZONE_299_SCENE_RECORD_COUNTS.vegetationRecords,
  ).map(normalizeVegetationRecord);
  const sourceSummary = assertObject(
    source.summary,
    'inventory.scene.vegetation.summary',
  );
  return {
    schema: 'gayax.zone299.vegetation.v1',
    source: 'client-tob-vegetation-zone299-unified-layout',
    placementPolicy: { ...PLACEMENT_POLICY },
    coordinateSystem: baseCoordinateSystem(),
    boundaries: structuredClone(source.boundaries ?? {}),
    summary: {
      ...structuredClone(sourceSummary),
      instanceCount: records.length,
      uniqueAssetCount: new Set(records.map((record) => record.assetId)).size,
      sourceZoneCount: ZONE_299_SOURCE_ZONE_SPECS.length,
    },
    records,
    unresolvedRecords: structuredClone(source.unresolvedRecords ?? []),
  };
}

function scatterBoundaries(sourceBoundaries) {
  return {
    ...structuredClone(sourceBoundaries ?? {}),
    elevation:
      'elevationAuthoritative=true; TOB source elevation is authoritative for Zone 299; terrain snapping is disabled.',
  };
}

function normalizeScatterRecord(record, index) {
  assertObject(record, `scatter.records[${index}]`);
  const sourceFile = normalizeSourceFile(
    record.sourceFile,
    `scatter.records[${index}].sourceFile`,
  );
  const coordinate = assertObject(
    record.coordinate,
    `scatter.records[${index}].coordinate`,
  );
  const derivedTransform = assertObject(
    record.derivedTransform,
    `scatter.records[${index}].derivedTransform`,
  );
  const rotation = decodedRotationFromFlags(record.flags);
  assertEqual(
    record.rotationBranchStatus,
    rotation.rotationBranchStatus,
    `scatter.records[${index}].rotationBranchStatus`,
  );
  assertEqual(
    record.flagsStatus,
    rotation.flagsStatus,
    `scatter.records[${index}].flagsStatus`,
  );
  return {
    ...record,
    sourceFile,
    ...rotation,
    x: coordinate.modernLocalX,
    y: coordinate.modernLocalY,
    elevationWorld: coordinate.elevationWorld,
    yawRadians: derivedTransform.yawRadians,
    scale: derivedTransform.scale,
    footprintRadiusWorld: derivedTransform.footprintRadiusWorld ?? null,
    footprintRadiusSource: derivedTransform.footprintRadiusClient ?? null,
    sourceBoundExtentClient:
      derivedTransform.sourceBoundExtentClient ?? null,
    boundExtentStatus: derivedTransform.boundExtentStatus ?? null,
    modelAssetId: record.model?.assetId ?? record.assetId ?? null,
    placementSource: ZONE_299_MANIFEST_PLACEMENT_SOURCE,
    placementStatus: recordPlacementStatus(),
  };
}

function buildScatter(inventory) {
  const source = assertObject(
    inventory.scene?.scatter,
    'inventory.scene.scatter',
  );
  const records = assertArray(
    source.records,
    'inventory.scene.scatter.records',
    ZONE_299_SCENE_RECORD_COUNTS.scatterRecords,
  ).map(normalizeScatterRecord);
  const sourceSummary = assertObject(
    source.summary,
    'inventory.scene.scatter.summary',
  );
  const nonzeroFlagRecordCount = records.filter(
    (record) => record.flags !== 0,
  ).length;
  assertEqual(
    nonzeroFlagRecordCount,
    ZONE_299_SCENE_RECORD_COUNTS.scatterNonzeroFlags,
    'scatter nonzero flags',
  );
  return {
    schema: 'gayax.zone299.scatter.v1',
    source: 'client-tob-type3-type4-zone299-unified-layout',
    placementPolicy: { ...PLACEMENT_POLICY },
    coordinateSystem: baseCoordinateSystem(),
    boundaries: scatterBoundaries(source.boundaries),
    summary: {
      ...structuredClone(sourceSummary),
      instanceCount: records.length,
      uniqueAssetCount: new Set(records.map((record) => record.assetId)).size,
      sourceZoneCount: ZONE_299_SOURCE_ZONE_SPECS.length,
      outOfBoundsRecordCount: 0,
      unresolvedRecordCount: 0,
      nonzeroFlagRecordCount,
      rotationBranchDecodedCount: records.length,
      rotationBranchUnresolvedCount: 0,
      failedMeshAssetCount: 0,
      failedMeshInstanceCount: 0,
      drawableInstanceCount: records.length,
    },
    failedAssetIds: [],
    records,
    unresolvedRecords: structuredClone(source.unresolvedRecords ?? []),
    outOfBoundsRecords: structuredClone(source.outOfBoundsRecords ?? []),
  };
}

function buildDiagnosticScene(inventory, key, schema, expectedCount) {
  const source = assertObject(inventory.scene?.[key], `inventory.scene.${key}`);
  const records = assertArray(
    source.records,
    `inventory.scene.${key}.records`,
    expectedCount,
  ).map((record, index) => {
    const normalized = structuredClone(record);
    if (normalized.sourceFile) {
      normalized.sourceFile = normalizeSourceFile(
        normalized.sourceFile,
        `inventory.scene.${key}.records[${index}].sourceFile`,
      );
    }
    return normalized;
  });
  return {
    schema,
    summary: structuredClone(source.summary ?? {}),
    clientDispatch: structuredClone(source.clientDispatch ?? {}),
    boundaries: structuredClone(source.boundaries ?? {}),
    records,
  };
}

function buildTravel(inventory) {
  const source = assertObject(inventory.travel, 'inventory.travel');
  const portals = assertArray(
    source.portals,
    'inventory.travel.portals',
    ZONE_299_SCENE_RECORD_COUNTS.travelPortals,
  );
  const bindings = assertArray(
    source.type6PortalBindings,
    'inventory.travel.type6PortalBindings',
    ZONE_299_SCENE_RECORD_COUNTS.type6Bindings,
  ).map((binding, index) => {
    assertObject(binding, `inventory.travel.type6PortalBindings[${index}]`);
    return {
      ...structuredClone(binding),
      sourceFile: normalizeSourceFile(
        binding.sourceFile
          ?? `imports/gayax-client/map/tob/z${binding.sourceZoneId}.tob`,
        `inventory.travel.type6PortalBindings[${index}].sourceFile`,
      ),
    };
  });
  const zoningPoints = assertObject(
    source.zoningPoints,
    'inventory.travel.zoningPoints',
  );
  const records = assertArray(
    zoningPoints.records,
    'inventory.travel.zoningPoints.records',
    ZONE_299_SCENE_RECORD_COUNTS.zoningPointRecords,
  );
  return {
    schema: 'gayax.zone299.travel.v1',
    portals: structuredClone(portals),
    portalAssets: structuredClone(source.portalAssets ?? {}),
    type6PortalBindings: structuredClone(bindings),
    type6BindingSummary: structuredClone(source.type6BindingSummary ?? {}),
    zoningPoints: structuredClone(zoningPoints),
    summary: {
      portalCount: portals.length,
      zoningPointRecordCount: records.length,
      externalPairCount: zoningPoints.externalPairs?.length ?? 0,
      internalTransitionCount: zoningPoints.internalTransitions?.length ?? 0,
      type6BindingCount: bindings.length,
      type6GateCandidateCount:
        source.type6BindingSummary?.gateCandidateCount ?? 0,
      type6PortalSpatialCandidateCount:
        source.type6BindingSummary?.portalSpatialCandidateCount ?? 0,
      allZoningNeedItemIdZero:
        records.every((record) => record.need_itemid === 0),
      zoningNeedItemTypes: [
        ...new Set(records.map((record) => record.need_itemtype)),
      ].sort(numericSort),
      zoningPriorities: [
        ...new Set(records.map((record) => record.Priority)),
      ].sort(numericSort),
    },
  };
}

function buildWater(inventory) {
  const source = assertObject(inventory.scene?.water, 'inventory.scene.water');
  const nifs = assertArray(
    source.nifs,
    'inventory.scene.water.nifs',
    ZONE_299_SCENE_RECORD_COUNTS.waterNifs,
  );
  return {
    schema: 'gayax.zone299.water.v1',
    ...structuredClone(source),
    nifs: structuredClone(nifs),
  };
}

function buildSpawnGroupIndex(inventory) {
  const spawns = assertObject(inventory.spawns, 'inventory.spawns');
  const groups = assertArray(
    spawns.zone299Mirror?.parentGroups,
    'inventory.spawns.zone299Mirror.parentGroups',
    ZONE_299_SCENE_RECORD_COUNTS.spawnGroups,
  );
  const links = assertArray(
    spawns.npcSpawn?.rawParentLinks,
    'inventory.spawns.npcSpawn.rawParentLinks',
    ZONE_299_SCENE_RECORD_COUNTS.npcLinks,
  );
  const objects = assertArray(
    spawns.objectSpawns?.records,
    'inventory.spawns.objectSpawns.records',
    ZONE_299_SCENE_RECORD_COUNTS.objectSpawns,
  );
  const linksByGroup = new Map();
  for (const [index, link] of links.entries()) {
    assertObject(link, `spawns.rawParentLinks[${index}]`);
    const groupLinks = linksByGroup.get(link.spawnGroupId) ?? [];
    groupLinks.push(link);
    linksByGroup.set(link.spawnGroupId, groupLinks);
  }
  const objectsByGroup = new Map();
  for (const [index, record] of objects.entries()) {
    assertObject(record, `spawns.objectSpawns.records[${index}]`);
    const groupObjects = objectsByGroup.get(record.SpawnGroupId) ?? [];
    groupObjects.push(record);
    objectsByGroup.set(record.SpawnGroupId, groupObjects);
  }
  const groupIds = new Set(groups.map((group) => Number(group.id)));
  for (const groupId of linksByGroup.keys()) {
    if (!groupIds.has(Number(groupId))) {
      throw importError(
        'ZONE299_SCENE_IMPORT_SPAWN_ALIGNMENT_FAILED',
        `NPC link 指向未知 SpawnGroup：${groupId}`,
      );
    }
  }
  for (const groupId of objectsByGroup.keys()) {
    if (!groupIds.has(Number(groupId))) {
      throw importError(
        'ZONE299_SCENE_IMPORT_SPAWN_ALIGNMENT_FAILED',
        `ObjectSpawn 指向未知 SpawnGroup：${groupId}`,
      );
    }
  }
  return [...groups]
    .sort((left, right) => Number(left.id) - Number(right.id))
    .map((group) => {
      const groupLinks = linksByGroup.get(group.id) ?? [];
      const groupObjects = objectsByGroup.get(group.id) ?? [];
      const mobs = groupLinks.map((link) => structuredClone(link));
      const mobIds = [...new Set(mobs.map((mob) => mob.mobId))].sort(numericSort);
      const roleCounts = {};
      const roleIds = {};
      for (const mob of mobs) {
        for (const [role, id] of Object.entries(mob.roles ?? {})) {
          roleCounts[role] = (roleCounts[role] ?? 0) + 1;
          const ids = roleIds[role] ?? new Set();
          ids.add(id);
          roleIds[role] = ids;
        }
      }
      const normalizedRoleIds = Object.fromEntries(
        Object.entries(roleIds).map(([role, ids]) => [
          role,
          [...ids].sort(numericSort),
        ]),
      );
      const objectSpawnIds = groupObjects
        .map((record) => record.ObjectSpawnId)
        .sort(numericSort);
      const objectIds = [
        ...new Set(groupObjects.map((record) => record.ObjectId)),
      ].sort(numericSort);
      return {
        ...structuredClone(group),
        groupId: group.id,
        typeCode: group.type,
        type: group.typeLabel,
        mobs,
        npcLinkCount: mobs.length,
        mobIds,
        mobCountFromLinks: mobs.length,
        mobCountField: group.mobCount,
        roleCounts: sortedObject(roleCounts),
        roleIds: sortedObject(normalizedRoleIds),
        objectSpawnCount: groupObjects.length,
        objectSpawnIds,
        objectIds,
      };
    });
}

function buildSpawns(inventory) {
  const spawns = assertObject(inventory.spawns, 'inventory.spawns');
  const groupIndex = buildSpawnGroupIndex(inventory);
  const summary = structuredClone(spawns.summary);
  const npcLinkCount = groupIndex.reduce(
    (total, group) => total + group.npcLinkCount,
    0,
  );
  const objectSpawnCount = groupIndex.reduce(
    (total, group) => total + group.objectSpawnCount,
    0,
  );
  const uniqueMobCount = new Set(
    groupIndex.flatMap((group) => group.mobIds),
  ).size;
  summary.parentGroupCount = groupIndex.length;
  summary.parentNpcLinkCount = npcLinkCount;
  summary.objectSpawnCount = objectSpawnCount;
  summary.uniqueMobCount = uniqueMobCount;
  const mirrorSource = assertObject(
    spawns.zone299Mirror,
    'inventory.spawns.zone299Mirror',
  );
  return {
    schema: 'gayax.zone299.spawns.v1',
    summary,
    byZone: structuredClone(spawns.sourceZones ?? []),
    rawTableAudit: structuredClone(spawns.rawTableAudit ?? {}),
    groupIndex,
    npcSpawn: {
      roleColumns: structuredClone(spawns.npcSpawn?.roleColumns ?? {}),
      parentRoleLinkCounts: structuredClone(
        spawns.npcSpawn?.parentRoleLinkCounts ?? {},
      ),
      parentRoleUniqueIdCounts: structuredClone(
        spawns.npcSpawn?.parentRoleUniqueIdCounts ?? {},
      ),
      parentRoleUniqueIds: structuredClone(
        spawns.npcSpawn?.parentRoleUniqueIds ?? {},
      ),
      contentRawMirrorAudit: structuredClone(
        spawns.npcSpawn?.contentRawMirrorAudit ?? {},
      ),
      definitionResolution: structuredClone(
        spawns.npcSpawn?.definitionResolution ?? {},
      ),
      summary: structuredClone(spawns.npcSpawn?.summary ?? {}),
      rawParentLinkCount: npcLinkCount,
      linksEmbeddedInGroupIndex: true,
    },
    objectSpawns: structuredClone(spawns.objectSpawns ?? {}),
    goods: structuredClone(spawns.goods ?? {}),
    sourceFormats: structuredClone(spawns.sourceFormats ?? {}),
    mirror: {
      childGroupCount: mirrorSource.childGroupCount,
      parentGroupCount: mirrorSource.parentGroupCount,
      mappedGroupCount: mirrorSource.mappedGroupCount,
      unmatchedChildGroupCount: mirrorSource.unmatchedChildGroupCount,
      unmatchedParentGroupCount: mirrorSource.unmatchedParentGroupCount,
      duplicateCoreBuckets: structuredClone(mirrorSource.duplicateCoreBuckets ?? []),
      patrolRemaps: structuredClone(mirrorSource.patrolRemaps ?? []),
      rawNpcChildLinkCount: mirrorSource.rawNpcChildLinkCount,
      rawNpcParentLinkCount: mirrorSource.rawNpcParentLinkCount,
      rawNpcMirrorMismatchedGroupCount:
        mirrorSource.rawNpcMirrorMismatchedGroupCount,
      rawNpcMirrorExactByGroup: mirrorSource.rawNpcMirrorExactByGroup,
      parentGroupsEmbeddedInGroupIndex: true,
      childToParentMapEmbeddedInGroupIndex: true,
    },
    anomalies: {
      emptyNpcGroupIds: structuredClone(spawns.summary?.emptyNpcGroupIds ?? []),
      merchantsWithoutGoods: structuredClone(
        spawns.summary?.merchantsWithoutGoods ?? [],
      ),
      missingMobDefinitionIds: structuredClone(
        spawns.summary?.missingMobDefinitionIds ?? [],
      ),
      missingGoodsItemDefinitionIds: structuredClone(
        spawns.summary?.missingGoodsItemDefinitionIds ?? [],
      ),
      objectSpawnMirrorMatchCount:
        spawns.summary?.objectSpawnMirrorMatchCount,
      objectSpawnMirrorMismatchCount:
        spawns.summary?.objectSpawnMirrorMismatchCount,
      objectGroupTypeAnomalyCount:
        spawns.summary?.objectGroupTypeAnomalyCount,
      objectGroupTypeAnomalies: structuredClone(
        spawns.objectSpawns?.typeAnomalies ?? [],
      ),
    },
  };
}

function buildOwnership(inventory) {
  const zones = assertArray(inventory.zones, 'inventory.zones', 6);
  const childZones = zones.filter((zone) => Number(zone.zoneId) !== 299);
  assertEqual(
    childZones.length,
    ZONE_299_SOURCE_ZONE_SPECS.length,
    'ownership child zone count',
  );
  const byId = new Map(zones.map((zone) => [Number(zone.zoneId), zone]));
  const baseDetailOwnership = {
    parentZoneId: 299,
    ownershipRule:
      'children 200-204 are readonly source regions hosted by active parent 299',
    seamPolicy:
      'parent bounds and localRect come from E135/E198R; child base/detail/terrain stay pinned to original sources',
    childZones: ZONE_299_SOURCE_ZONE_SPECS.map((spec) => {
      const zone = byId.get(spec.sourceZoneId);
      assertObject(zone, `ownership.zone${spec.sourceZoneId}`);
      return {
        sourceZoneId: spec.sourceZoneId,
        role: zone.role,
        bounds: { ...spec.bounds },
        localRect: { ...spec.localRect },
        hostZoneId: '299',
        independentPlayable: false,
        basePng: {
          path: zone.mapLayer.basePng.path,
          bytes: zone.mapLayer.basePng.bytes,
          sha256: zone.mapLayer.basePng.sha256,
        },
        baseDds: {
          path: zone.mapLayer.baseDds.path,
          bytes: zone.mapLayer.baseDds.bytes,
          sha256: zone.mapLayer.baseDds.sha256,
        },
        detail: {
          infoPath: zone.detailZone.info.path,
          infoSha256: zone.detailZone.info.sha256,
          layerArchivePath: zone.detailZone.layerArchive.path,
          layerArchiveSha256: zone.detailZone.layerArchive.sha256,
          chunkCount: zone.detailZone.chunkCount,
        },
        terrain: {
          logicalPath: zone.rawTerrainSummary.logicalPath,
          bytes: zone.rawTerrainSummary.bytes,
          sha256: zone.rawTerrainSummary.sha256,
          byKind: structuredClone(zone.rawTerrainSummary.byKind ?? {}),
        },
        tob: {
          path: zone.mapLayer.tob.file.path,
          bytes: zone.mapLayer.tob.file.bytes,
          sha256: zone.mapLayer.tob.file.sha256,
          rawRecordCount: zone.rawTob.rawRecordCount,
        },
      };
    }),
  };
  const terrainGrs = assertObject(
    inventory.clientSources?.terrainGrs,
    'inventory.clientSources.terrainGrs',
  );
  const clientSources = {
    zonesText: structuredClone(inventory.clientSources?.zonesText ?? {}),
    map: structuredClone(inventory.clientSources?.map ?? {}),
    clientTerrainArchive: structuredClone(
      inventory.clientSources?.clientTerrainArchive ?? {},
    ),
    serverTerrain299: structuredClone(
      inventory.clientSources?.serverTerrain299 ?? {},
    ),
    terrainGrsSummary: {
      totalPackages: terrainGrs.totalPackages,
      totalEntries: terrainGrs.totalEntries,
      decodeFailureCount: terrainGrs.decodeFailureCount,
      heightTDecodeValidationCount:
        terrainGrs.heightTDecodeValidationCount,
      zones: assertArray(terrainGrs.zones, 'inventory.clientSources.terrainGrs.zones', 5)
        .map((zone) => structuredClone(zone.summary)),
    },
  };
  return {
    authorityAndOwnership: structuredClone(
      inventory.authorityAndOwnership ?? {},
    ),
    coverageAndAdjacency: structuredClone(
      inventory.coverageAndAdjacency ?? {},
    ),
    baseDetailOwnership,
    zones: structuredClone(zones),
    rawTob: structuredClone(inventory.scene?.rawTob ?? {}),
    clientSources,
  };
}

function buildAuthority(authority) {
  return {
    sourceSchema: authority.schema,
    sourceSchemaVersion: authority.schemaVersion,
    workItem: authority.workItem,
    status: authority.status,
    evidenceGrade: authority.evidenceGrade,
    staticOnly: authority.staticOnly,
    runtimeClaim: authority.runtimeClaim,
    originalParityClaimed: authority.originalParityClaimed,
    productChangesApplied: authority.productChangesApplied,
    sourceElevationPolicy: 'tob-source-elevation-authoritative',
    collisionPolicy: 'candidate-diagnostic-only',
    counts: structuredClone(authority.counts),
    subzoneAudit: structuredClone(authority.subzoneAudit),
    gobSummary: structuredClone(authority.gobSummary),
    gobComponentsSummary: structuredClone(authority.gobComponentsSummary),
    nonzeroFlags: structuredClone(authority.nonzeroFlags),
    grounding: structuredClone(authority.grounding),
    oldWebChainAudit: structuredClone(authority.oldWebChainAudit),
    collisionHighlightTemplates: structuredClone(
      authority.collisionHighlightTemplates ?? {},
    ),
    inputIntegrity: structuredClone(authority.inputIntegrity),
    integrityChecks: structuredClone(authority.integrityChecks),
    limitations: structuredClone(authority.limitations),
    evidenceReferences: structuredClone(authority.evidenceReferences),
  };
}

function buildEvidence(inventory) {
  return {
    patrol: structuredClone(inventory.patrol ?? {}),
    implementationGaps: structuredClone(inventory.implementationGaps ?? []),
    evidenceReferences: structuredClone(inventory.evidenceReferences ?? []),
    openQuestions: structuredClone(inventory.openQuestions ?? []),
    forwardReconstructionRequirements: structuredClone(
      inventory.forwardReconstructionRequirements ?? [],
    ),
    evidenceAndPins: structuredClone(inventory.evidenceAndPins ?? []),
  };
}

function buildRuntimeIndex(environment, vegetation, scatter, spawns) {
  return {
    zoneId: 299,
    bounds: { ...ZONE_299_BOUNDS },
    sourceZones: ZONE_299_SOURCE_ZONE_SPECS.map((spec) => ({
      sourceZoneId: spec.sourceZoneId,
      bounds: { ...spec.bounds },
      localRect: { ...spec.localRect },
    })),
    counts: {
      environmentRecords: environment.records.length,
      vegetationRecords: vegetation.records.length,
      scatterRecords: scatter.records.length,
      travelPortals: ZONE_299_SCENE_RECORD_COUNTS.travelPortals,
      zoningPointRecords: ZONE_299_SCENE_RECORD_COUNTS.zoningPointRecords,
      type6Bindings: ZONE_299_SCENE_RECORD_COUNTS.type6Bindings,
      type6Records: ZONE_299_SCENE_RECORD_COUNTS.type6Records,
      type10Records: ZONE_299_SCENE_RECORD_COUNTS.type10Records,
      waterNifs: ZONE_299_SCENE_RECORD_COUNTS.waterNifs,
      spawnGroups: spawns.groupIndex.length,
      npcLinks: spawns.groupIndex.reduce(
        (total, group) => total + group.npcLinkCount,
        0,
      ),
      objectSpawns: ZONE_299_SCENE_RECORD_COUNTS.objectSpawns,
      goodsRows: ZONE_299_SCENE_RECORD_COUNTS.goodsRows,
      uniqueMobs: ZONE_299_SCENE_RECORD_COUNTS.uniqueMobs,
    },
    recordHashes: {
      environmentRecords: sha256(JSON.stringify(environment.records)),
      vegetationRecords: sha256(JSON.stringify(vegetation.records)),
      scatterRecords: sha256(JSON.stringify(scatter.records)),
      spawnGroupIndex: sha256(JSON.stringify(spawns.groupIndex)),
    },
  };
}

export function buildZone299SceneManifest({
  authorityPath = DEFAULT_AUTHORITY_MANIFEST_PATH,
  inventoryPath = DEFAULT_SCENE_INVENTORY_PATH,
} = {}) {
  const authorityInput = readJsonInput(
    authorityPath,
    'authoritative-manifest',
    AUTHORITATIVE_MANIFEST_SCHEMA,
  );
  const inventoryInput = readJsonInput(
    inventoryPath,
    'scene-inventory',
    SCENE_INVENTORY_SCHEMA,
  );
  const authority = authorityInput.data;
  const inventory = inventoryInput.data;
  if (
    authority.counts?.rawRecordCount !== undefined
    && inventory.scene?.rawTob?.rawRecordCount !== undefined
    && authority.counts.rawRecordCount !== inventory.scene.rawTob.rawRecordCount
  ) {
    throw importError(
      'ZONE299_SCENE_IMPORT_ALIGNMENT_FAILED',
      '权威清单与场景盘点的 raw TOB 记录总数不一致',
    );
  }
  const environment = buildEnvironment(authority, inventory);
  const vegetation = buildVegetation(inventory);
  const scatter = buildScatter(inventory);
  const type6 = buildDiagnosticScene(
    inventory,
    'type6',
    'gayax.zone299.type6.v1',
    ZONE_299_SCENE_RECORD_COUNTS.type6Records,
  );
  const type10 = buildDiagnosticScene(
    inventory,
    'type10',
    'gayax.zone299.type10.v1',
    ZONE_299_SCENE_RECORD_COUNTS.type10Records,
  );
  const travel = buildTravel(inventory);
  const water = buildWater(inventory);
  const spawns = buildSpawns(inventory);
  const ownership = buildOwnership(inventory);
  const runtimeIndex = buildRuntimeIndex(
    environment,
    vegetation,
    scatter,
    spawns,
  );
  const manifest = {
    schema: ZONE_299_SCENE_MANIFEST_SCHEMA,
    schemaVersion: ZONE_299_SCENE_MANIFEST_SCHEMA_VERSION,
    generatedAt: GENERATED_AT,
    status: 'unified-runtime-manifest-ready',
    inputs: [authorityInput.pin, inventoryInput.pin],
    zone: {
      id: 299,
      label: authority.zone.label,
      modernBounds: { ...ZONE_299_BOUNDS },
      sourceZoneIds: ZONE_299_SOURCE_ZONE_SPECS.map(
        (spec) => spec.sourceZoneId,
      ),
      sourceZones: ZONE_299_SOURCE_ZONE_SPECS.map((spec) => ({
        sourceZoneId: spec.sourceZoneId,
        name: spec.name,
        bounds: { ...spec.bounds },
        localRect: { ...spec.localRect },
      })),
      derivedUnionBounds: { ...ZONE_299_BOUNDS },
    },
    authority: buildAuthority(authority),
    ownership,
    environment,
    vegetation,
    scatter,
    type6,
    type10,
    travel,
    water,
    spawns,
    evidence: buildEvidence(inventory),
    runtimeIndex,
    integrity: {
      checks: [
        'environment-authority-inventory-1:1-alignment',
        'source-file-record-index-raw-provenance-preserved',
        'source-elevation-authoritative-no-terrain-snap',
        'collision-root-diagnostic-only',
        'zone299-five-child-ownership-and-rects-pinned',
        'spawn-groups-3865-npc-links-13423-object-spawns-390',
      ],
      recordHashes: { ...runtimeIndex.recordHashes },
      originalParityClaimed: false,
      runtimeTerrainCollisionClaimed: false,
    },
  };
  validateZone299SceneManifest(manifest);
  return manifest;
}

export function serializeZone299SceneManifest(manifest) {
  return Buffer.from(`${JSON.stringify(manifest)}\n`, 'utf8');
}

export function runZone299SceneImport({
  authorityPath = DEFAULT_AUTHORITY_MANIFEST_PATH,
  inventoryPath = DEFAULT_SCENE_INVENTORY_PATH,
  outputPath = DEFAULT_OUTPUT_PATH,
  verify = false,
} = {}) {
  const manifest = buildZone299SceneManifest({
    authorityPath,
    inventoryPath,
  });
  const buffer = serializeZone299SceneManifest(manifest);
  const hash = sha256(buffer);
  const resolvedOutput = path.resolve(outputPath);
  if (verify) {
    let existing;
    try {
      existing = fs.readFileSync(resolvedOutput);
    } catch (error) {
      if (error?.code === 'ENOENT') {
        throw importError(
          'ZONE299_SCENE_IMPORT_VERIFY_OUTPUT_MISSING',
          `待校验的 Zone 299 统一场景清单不存在：${projectPath(resolvedOutput)}`,
          { cause: error, details: { outputPath: resolvedOutput } },
        );
      }
      throw importError(
        'ZONE299_SCENE_IMPORT_VERIFY_READ_FAILED',
        `无法读取待校验的 Zone 299 统一场景清单：${projectPath(resolvedOutput)}`,
        { cause: error, details: { outputPath: resolvedOutput } },
      );
    }
    if (!existing.equals(buffer)) {
      throw importError(
        'ZONE299_SCENE_IMPORT_VERIFY_MISMATCH',
        `Zone 299 统一场景清单与输入重算结果不一致：${projectPath(resolvedOutput)}`,
        {
          details: {
            outputPath: resolvedOutput,
            expectedBytes: buffer.length,
            expectedSha256: hash,
            actualBytes: existing.length,
            actualSha256: sha256(existing),
          },
        },
      );
    }
    return {
      manifest,
      buffer,
      outputPath: resolvedOutput,
      bytes: buffer.length,
      sha256: hash,
      written: false,
      verified: true,
    };
  }
  fs.mkdirSync(path.dirname(resolvedOutput), { recursive: true });
  let written = false;
  const existing = fs.existsSync(resolvedOutput)
    ? fs.readFileSync(resolvedOutput)
    : null;
  if (!existing || !existing.equals(buffer)) {
    fs.writeFileSync(resolvedOutput, buffer);
    written = true;
  }
  return {
    manifest,
    buffer,
    outputPath: resolvedOutput,
    bytes: buffer.length,
    sha256: hash,
    written,
    verified: false,
  };
}

export function parseArgs(argv) {
  const options = {
    authorityPath: DEFAULT_AUTHORITY_MANIFEST_PATH,
    inventoryPath: DEFAULT_SCENE_INVENTORY_PATH,
    outputPath: DEFAULT_OUTPUT_PATH,
    verify: false,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--verify') {
      options.verify = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--authority' && argv[index + 1]) {
      options.authorityPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (arg === '--inventory' && argv[index + 1]) {
      options.inventoryPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (arg === '--output' && argv[index + 1]) {
      options.outputPath = path.resolve(argv[index + 1]);
      index += 1;
    } else {
      throw importError(
        'ZONE299_SCENE_IMPORT_ARGUMENT_INVALID',
        `未知或参数不完整的命令行选项：${arg}`,
      );
    }
  }
  return options;
}

function printHelp() {
  console.log(
    [
      '用法：node scripts/import-zone299-scene.js [选项]',
      '  --authority <path>  权威环境清单',
      '  --inventory <path>  场景盘点清单',
      '  --output <path>     输出统一场景清单',
      '  --verify            重新计算并与现有输出逐字节比较，不写文件',
    ].join('\n'),
  );
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(SCRIPT_PATH)
) {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
      printHelp();
    } else {
      const result = runZone299SceneImport(options);
      const action = result.verified
        ? '校验通过'
        : result.written
          ? '已写入'
          : '内容未变化';
      console.log(
        `Zone 299 统一场景清单${action}：${projectPath(result.outputPath)} `
          + `(${result.bytes} 字节，sha256=${result.sha256})；`
          + `环境 ${result.manifest.environment.records.length} / `
          + `植被 ${result.manifest.vegetation.records.length} / `
          + `散布 ${result.manifest.scatter.records.length} / `
          + `传送点 ${result.manifest.travel.portals.length} / `
          + `分界点 ${result.manifest.travel.zoningPoints.records.length} / `
          + `水体 ${result.manifest.water.nifs.length} / `
          + `刷怪组 ${result.manifest.spawns.groupIndex.length}。`,
      );
    }
  } catch (error) {
    console.error(
      `[${error.code ?? 'ZONE299_SCENE_IMPORT_FAILED'}] ${error.message}`,
    );
    if (error.details?.expectedSha256) {
      console.error(
        `  期望 ${error.details.expectedBytes} 字节 / ${error.details.expectedSha256}`,
      );
      console.error(
        `  实际 ${error.details.actualBytes} 字节 / ${error.details.actualSha256}`,
      );
    }
    process.exitCode = 1;
  }
}
