import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
  MODERN_ZONE_COMPOSITIONS,
  parseTobBuffer,
} from './environment-layout.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

export const VEGETATION_LAYOUT_SCHEMA = 1;
export const VEGETATION_USE_REAL_TREE = false;

export const VEGETATION_MODEL_TABLES = Object.freeze({
  0: Object.freeze({
    type: 0,
    kind: 'tree',
    tableKey: 'trees',
    tableFile: 'trees.txt',
    directory: 'trees',
    packageKey: 'trees',
    texturePackageKey: 'treesPng',
  }),
  1: Object.freeze({
    type: 1,
    kind: 'grass',
    tableKey: 'grass',
    tableFile: 'grass.txt',
    directory: 'grass',
    packageKey: 'grass',
    texturePackageKey: 'grassPng',
  }),
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function round(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function relativePath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function basenameOf(entryName) {
  return String(entryName).replaceAll('\\', '/').split('/').pop();
}

function slugify(value) {
  return String(value)
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseReferenceTable(text) {
  const records = [];
  for (const rawLine of String(text).replaceAll('\r\n', '\n').split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('--')) continue;
    const match = /^(\d+)\s+(\S+)(?:\s+(.*))?$/.exec(line);
    if (!match) continue;
    records.push({
      id: Number(match[1]),
      entryName: match[2],
      qualifier: match[3]?.trim() || null,
    });
  }
  return records;
}

export function parseTreeMappingTable(text) {
  const rows = [];
  const byId = new Map();
  for (
    let lineIndex = 0;
    lineIndex < String(text).split(/\r?\n/).length;
    lineIndex += 1
  ) {
    const rawLine = String(text).split(/\r?\n/)[lineIndex].trim();
    if (!rawLine || rawLine.startsWith('#') || rawLine.startsWith('--')) {
      continue;
    }
    const columns = rawLine.split(/\s+/).map(Number);
    if (columns.length < 10 || columns.slice(0, 10).some((value) => !Number.isFinite(value))) {
      continue;
    }
    const row = {
      id: columns[0],
      thresholds: columns.slice(1, 5),
      modelId: columns[5],
      scales: columns.slice(6, 10),
      sourceLine: lineIndex + 1,
    };
    rows.push(row);
    if (!byId.has(row.id)) byId.set(row.id, row);
  }
  return { rows, byId };
}

export function convertType7Record(
  record,
  mappingTable,
  { availableModelIds = null } = {},
) {
  const rows = Array.isArray(mappingTable)
    ? new Map(mappingTable.map((row) => [row.id, row]))
    : mappingTable?.byId instanceof Map
      ? mappingTable.byId
      : new Map();
  const truncatedTransformB = Math.trunc(Number(record?.raw?.transformB));
  const row = rows.get(Number(record?.id)) ?? null;
  let matchIndex = -1;
  if (row) {
    for (let index = 0; index < row.thresholds.length; index += 1) {
      if (truncatedTransformB === row.thresholds[index]) {
        matchIndex = index;
        break;
      }
    }
  }
  const candidateScale = matchIndex >= 0 ? row.scales[matchIndex] : null;
  const candidateModelId = matchIndex >= 0 ? row.modelId : null;
  const targetAvailable = (
    availableModelIds === null
    || availableModelIds instanceof Set
      ? availableModelIds?.has(candidateModelId) ?? true
      : true
  );
  const mapped = (
    matchIndex >= 0
    && Number.isFinite(candidateScale)
    && candidateScale !== 0
    && Number.isInteger(candidateModelId)
    && targetAvailable
  );
  let fallbackReason = null;
  if (!mapped) {
    if (!row) fallbackReason = 'missing-mapping-row';
    else if (matchIndex < 0) fallbackReason = 'threshold-mismatch';
    else if (!Number.isFinite(candidateScale) || candidateScale === 0) {
      fallbackReason = 'zero-or-invalid-scale';
    } else if (!targetAvailable) fallbackReason = 'missing-target-model';
    else fallbackReason = 'invalid-target-model';
  }
  const resolvedModelId = mapped ? candidateModelId : 0;
  const resolvedScale = mapped ? candidateScale : 1;
  return {
    type: 0,
    id: resolvedModelId,
    raw: {
      ...record.raw,
      transformB: resolvedScale,
    },
    conversion: {
      source: 'gayax-use-real-tree-false-ftol-lookup',
      originalType: 7,
      originalId: record.id,
      originalTransformB: record.raw.transformB,
      truncatedTransformB,
      mappingRowId: row?.id ?? null,
      matchIndex: matchIndex >= 0 ? matchIndex : null,
      mapped,
      fallback: !mapped,
      fallbackReason,
      resolvedModelId,
      resolvedScale,
      mappingModelId: row?.modelId ?? null,
    },
  };
}

function buildVegetationModelCaches(importsRoot) {
  const modelCaches = {};
  const tableInputs = [];
  for (const descriptor of Object.values(VEGETATION_MODEL_TABLES)) {
    const tablePath = path.join(
      importsRoot,
      'gayax-tobjects',
      'text',
      descriptor.directory,
      descriptor.tableFile,
    );
    const buffer = fs.readFileSync(tablePath);
    const records = parseReferenceTable(buffer.toString('utf8'));
    const byId = new Map();
    const byAssetId = new Map();
    const assetIdByEntryName = new Map();
    const usedIds = new Set();
    for (const record of records) {
      const rawFileName = basenameOf(record.entryName);
      const fileName = /\.nif$/i.test(rawFileName)
        ? rawFileName
        : `${rawFileName}.NIF`;
      const normalizedEntryName = fileName.toLowerCase();
      let assetId = assetIdByEntryName.get(normalizedEntryName);
      if (!assetId) {
        const slug = slugify(fileName);
        const baseCandidate = slug.startsWith(`${descriptor.kind}-`)
          ? slug
          : `${descriptor.kind}-${slug}`;
        let candidate = baseCandidate;
        if (usedIds.has(candidate)) {
          candidate = `${baseCandidate}-${record.id}`;
        }
        assetId = candidate;
        assetIdByEntryName.set(normalizedEntryName, assetId);
        usedIds.add(assetId);
      }
      let model = byAssetId.get(assetId);
      if (!model) {
        model = {
          type: descriptor.type,
          kind: descriptor.kind,
          tableKey: descriptor.tableKey,
          modelId: record.id,
          modelIds: [],
          entryName: record.entryName,
          fileName,
          normalizedEntryName,
          assetId,
          packageKey: descriptor.packageKey,
          texturePackageKey: descriptor.texturePackageKey,
        };
        byAssetId.set(assetId, model);
      }
      model.modelIds.push(record.id);
      if (byId.has(record.id)) {
        throw new Error(
          `植被模型表 ${descriptor.tableFile} 存在重复 ID ${record.id}`,
        );
      }
      byId.set(record.id, model);
    }
    const models = [...byAssetId.values()]
      .map((model) => ({
        ...model,
        modelId: Math.min(...model.modelIds),
        modelIds: [...model.modelIds].sort((left, right) => left - right),
      }))
      .sort((left, right) => left.assetId.localeCompare(right.assetId));
    modelCaches[descriptor.type] = {
      descriptor,
      sourcePath: tablePath,
      bytes: buffer.length,
      sha256: sha256(buffer),
      recordCount: records.length,
      byId: new Map(
        models.flatMap((model) => (
          model.modelIds.map((modelId) => [modelId, model])
        )),
      ),
      byAssetId,
      models,
    };
    tableInputs.push({
      tableKey: descriptor.tableKey,
      type: descriptor.type,
      kind: descriptor.kind,
      path: relativePath(tablePath),
      bytes: buffer.length,
      sha256: sha256(buffer),
      recordCount: records.length,
      modelCount: models.length,
      packageKey: descriptor.packageKey,
      texturePackageKey: descriptor.texturePackageKey,
    });
  }
  return { modelCaches, tableInputs };
}

function modelReference(model) {
  if (!model) return null;
  return {
    type: model.type,
    kind: model.kind,
    tableKey: model.tableKey,
    modelId: model.modelIds[0] ?? model.modelId,
    modelIds: [...model.modelIds],
    entryName: model.entryName,
    fileName: model.fileName,
    normalizedEntryName: model.normalizedEntryName,
    assetId: model.assetId,
    packageKey: model.packageKey,
    texturePackageKey: model.texturePackageKey,
  };
}

function recordInBounds(record, bounds) {
  const worldX =
    record.raw.clientWorldX / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  const worldY =
    record.raw.clientWorldY / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  return worldX >= bounds.minX
    && worldX <= bounds.maxX
    && worldY >= bounds.minY
    && worldY <= bounds.maxY;
}

function buildZoneRecord({
  record,
  resolved,
  model,
  modernZoneId,
  modernBounds,
  sourceFile,
  inBounds,
}) {
  const worldX =
    record.raw.clientWorldX / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  const worldY =
    record.raw.clientWorldY / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  const elevation =
    record.raw.elevation / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  const sourceBounds = null;
  const sourceLocalX = sourceBounds ? worldX - sourceBounds.minX : null;
  const sourceLocalY = sourceBounds ? worldY - sourceBounds.minY : null;
  const footprintClient = Math.abs(record.raw.boundExtent);
  return {
    instanceId: `${modernZoneId}:v:z${record.sourceZoneId}:${record.recordIndex}`,
    kind: model.kind,
    modernZoneId,
    sourceZoneId: record.sourceZoneId,
    sourceFile,
    recordIndex: record.recordIndex,
    sourceType: record.type,
    sourceTypeLabel: record.typeLabel,
    sourceId: record.id,
    type: resolved.type,
    typeLabel: resolved.type === 0 ? 'trees' : 'grass',
    id: resolved.id,
    flags: record.flags,
    flagsStatus: record.flags === 0
      ? 'zero'
      : 'nonzero-preserved-transform-unverified',
    status: inBounds ? 'IN_MODERN_BOUNDS' : 'OUT_OF_MODERN_BOUNDS',
    inModernBounds: inBounds,
    assetId: model.assetId,
    referenceStatus: 'resolved',
    raw: { ...resolved.raw },
    sourceRaw: { ...record.raw },
    conversion: resolved.conversion ?? null,
    coordinate: {
      serverWorldX: round(worldX),
      serverWorldY: round(worldY),
      elevationWorld: round(elevation),
      sourceLocalX: sourceLocalX === null ? null : round(sourceLocalX),
      sourceLocalY: sourceLocalY === null ? null : round(sourceLocalY),
      inSourceBounds: null,
      modernLocalX: round(worldX - modernBounds.minX),
      modernLocalY: round(worldY - modernBounds.minY),
      inModernBounds: inBounds,
    },
    derivedTransform: {
      yawRadians: round(record.raw.transformA),
      scale: round(resolved.raw.transformB),
      footprintRadiusClient: round(footprintClient),
      footprintRadiusWorld: round(
        footprintClient / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      ),
      sourceBoundExtentClient: round(record.raw.boundExtent),
      boundExtentSemantics: record.raw.boundExtent < 0
        ? 'negative-bound-unresolved-absolute-radius-for-culling'
        : 'positive-bound-radius',
      interpretation: 'tob-transformA-yaw-transformB-scale-bound-radius-inferred',
    },
    model: modelReference(model),
  };
}

function emptyZoneSummary() {
  return {
    rawRecordCount: 0,
    rawVegetationRecordCount: 0,
    rawType0Count: 0,
    rawType1Count: 0,
    rawType7Count: 0,
    type7MatchedCount: 0,
    type7FallbackCount: 0,
    treeInstanceCount: 0,
    grassInstanceCount: 0,
    recordCount: 0,
    unresolvedRecordCount: 0,
  };
}

export function buildVegetationLayout({
  importsRoot = path.join(projectRoot, 'imports'),
} = {}) {
  const contentPath = path.join(importsRoot, 'gayax-content.json');
  const contentBuffer = fs.readFileSync(contentPath);
  const content = JSON.parse(contentBuffer.toString('utf8'));
  const boundsByZone = new Map();
  const labelsByZone = new Map();
  for (const zone of content.zones ?? []) {
    if (zone?.server?.bounds) {
      boundsByZone.set(Number(zone.id), zone.server.bounds);
      labelsByZone.set(Number(zone.id), zone.name ?? null);
    }
  }
  const { modelCaches, tableInputs } = buildVegetationModelCaches(importsRoot);
  const mappingPath = path.join(
    importsRoot,
    'gayax-tobjects',
    'text',
    'trees',
    'table.txt',
  );
  const mappingBuffer = fs.readFileSync(mappingPath);
  const mappingTable = parseTreeMappingTable(mappingBuffer.toString('utf8'));
  const availableClassicTreeIds = new Set(
    modelCaches[0].byId.keys(),
  );
  const modernZoneBySource = new Map();
  for (const [modernZoneKey, sourceZoneIds] of Object.entries(
    MODERN_ZONE_COMPOSITIONS,
  )) {
    for (const sourceZoneId of sourceZoneIds) {
      modernZoneBySource.set(Number(sourceZoneId), Number(modernZoneKey));
    }
  }
  const zoneLayouts = new Map();
  const zoneSummaries = new Map();
  const zoneUnresolved = new Map();
  const sourceZonesByModern = new Map();
  for (const [modernZoneKey, sourceZoneIds] of Object.entries(
    MODERN_ZONE_COMPOSITIONS,
  )) {
    const modernZoneId = Number(modernZoneKey);
    const modernBounds = boundsByZone.get(modernZoneId);
    if (!modernBounds) {
      throw new Error(`现代区 ${modernZoneId} 缺少 server.bounds`);
    }
    zoneLayouts.set(modernZoneId, []);
    zoneSummaries.set(modernZoneId, emptyZoneSummary());
    zoneUnresolved.set(modernZoneId, []);
    sourceZonesByModern.set(modernZoneId, new Set(sourceZoneIds));
  }

  const tobDirectory = path.join(
    importsRoot,
    'gayax-client',
    'map',
    'tob',
  );
  const tobInputs = [];
  const unresolvedReferences = [];
  const nonModernVegetationRecords = [];
  const referencedCounts = new Map();
  let totalRawRecords = 0;
  let totalRawVegetationRecords = 0;

  for (const fileName of fs.readdirSync(tobDirectory).sort()) {
    const match = /^z(\d+)\.tob$/i.exec(fileName);
    if (!match) continue;
    const sourceZoneId = Number(match[1]);
    const filePath = path.join(tobDirectory, fileName);
    const buffer = fs.readFileSync(filePath);
    const records = parseTobBuffer(buffer);
    const sourceFile = relativePath(filePath);
    const modernZoneId = modernZoneBySource.get(sourceZoneId) ?? null;
    const modernBounds = modernZoneId === null
      ? null
      : boundsByZone.get(modernZoneId);
    const typeCounts = {};
    for (const record of records) {
      typeCounts[String(record.type)] =
        (typeCounts[String(record.type)] ?? 0) + 1;
      if (![0, 1, 7].includes(record.type)) continue;
      totalRawVegetationRecords += 1;
      if (modernZoneId === null) {
        nonModernVegetationRecords.push({
          sourceZoneId,
          sourceFile,
          recordIndex: record.recordIndex,
          type: record.type,
          id: record.id,
          raw: { ...record.raw },
        });
        continue;
      }
      const summary = zoneSummaries.get(modernZoneId);
      summary.rawVegetationRecordCount += 1;
      if (record.type === 0) summary.rawType0Count += 1;
      else if (record.type === 1) summary.rawType1Count += 1;
      else summary.rawType7Count += 1;
      const runtimeRecord = {
        ...record,
        sourceZoneId,
        typeLabel: record.typeLabel,
      };
      const resolved = record.type === 7
        ? convertType7Record(runtimeRecord, mappingTable, {
          availableModelIds: availableClassicTreeIds,
        })
        : {
          type: record.type,
          id: record.id,
          raw: { ...record.raw },
          conversion: null,
        };
      if (record.type === 7) {
        if (resolved.conversion.mapped) summary.type7MatchedCount += 1;
        else summary.type7FallbackCount += 1;
      }
      const inBounds = recordInBounds(resolved, modernBounds);
      const model = modelCaches[resolved.type]?.byId.get(resolved.id) ?? null;
      if (!inBounds || !model) {
        const unresolved = {
          modernZoneId,
          sourceZoneId,
          sourceFile,
          recordIndex: record.recordIndex,
          type: record.type,
          resolvedType: resolved.type,
          id: resolved.id,
          sourceId: record.id,
          reason: !inBounds
            ? 'out-of-modern-zone-bounds'
            : 'model-id-outside-table',
          conversion: resolved.conversion,
          raw: { ...record.raw },
          coordinate: {
            serverWorldX: round(
              record.raw.clientWorldX
                / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
            ),
            serverWorldY: round(
              record.raw.clientWorldY
                / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
            ),
            inModernBounds: inBounds,
          },
        };
        unresolvedReferences.push(unresolved);
        zoneUnresolved.get(modernZoneId).push(unresolved);
        summary.unresolvedRecordCount += 1;
        continue;
      }
      const normalized = buildZoneRecord({
        record: runtimeRecord,
        resolved,
        model,
        modernZoneId,
        modernBounds,
        sourceFile,
        inBounds,
      });
      const zoneRecords = zoneLayouts.get(modernZoneId);
      normalized.instanceIndex = zoneRecords.length;
      zoneRecords.push(normalized);
      referencedCounts.set(
        model.assetId,
        (referencedCounts.get(model.assetId) ?? 0) + 1,
      );
      if (model.kind === 'tree') summary.treeInstanceCount += 1;
      else summary.grassInstanceCount += 1;
      summary.recordCount += 1;
    }
    tobInputs.push({
      sourceZoneId,
      modernZoneId,
      path: sourceFile,
      bytes: buffer.length,
      sha256: sha256(buffer),
      recordCount: records.length,
      typeCounts,
    });
    totalRawRecords += records.length;
  }

  const layoutsByZone = {};
  const summariesByZone = {};
  const unresolvedByZone = {};
  for (const modernZoneKey of Object.keys(MODERN_ZONE_COMPOSITIONS)) {
    const modernZoneId = Number(modernZoneKey);
    const records = zoneLayouts.get(modernZoneId) ?? [];
    const summary = zoneSummaries.get(modernZoneId);
    const unresolved = zoneUnresolved.get(modernZoneId) ?? [];
    summary.sourceZoneCount = MODERN_ZONE_COMPOSITIONS[modernZoneId].length;
    summariesByZone[modernZoneKey] = summary;
    unresolvedByZone[modernZoneKey] = unresolved;
    layoutsByZone[modernZoneKey] = {
      zoneId: modernZoneId,
      label: labelsByZone.get(modernZoneId) ?? null,
      bounds: boundsByZone.get(modernZoneId),
      sourceZoneIds: [...MODERN_ZONE_COMPOSITIONS[modernZoneId]],
      sourceZones: MODERN_ZONE_COMPOSITIONS[modernZoneId].map((zoneId) => ({
        sourceZoneId: zoneId,
        sourceFile: tobInputs.find(
          (entry) => entry.sourceZoneId === zoneId,
        )?.path ?? null,
        bounds: boundsByZone.get(zoneId) ?? null,
      })),
      summary,
      unresolvedRecords: unresolved,
      records,
    };
  }

  const archivedModels = Object.values(VEGETATION_MODEL_TABLES)
    .flatMap((descriptor) => modelCaches[descriptor.type].models)
    .map((model) => ({
      ...modelReference(model),
      referenced: referencedCounts.has(model.assetId),
      referenceCount: referencedCounts.get(model.assetId) ?? 0,
    }))
    .sort((left, right) => left.assetId.localeCompare(right.assetId));
  const totalTrees = Object.values(summariesByZone).reduce(
    (total, zone) => total + zone.treeInstanceCount,
    0,
  );
  const totalGrass = Object.values(summariesByZone).reduce(
    (total, zone) => total + zone.grassInstanceCount,
    0,
  );
  const summary = {
    useRealTree: VEGETATION_USE_REAL_TREE,
    rawClassicTreeRecordsIncludingUnresolved: Object.values(
      summariesByZone,
    ).reduce(
      (total, zone) => total + zone.rawType0Count + zone.rawType7Count,
      0,
    ),
    resolvedClassicTreeInstances: totalTrees,
    unresolvedClassicTreeRecords: unresolvedReferences.filter(
      (record) => record.type === 0 || record.type === 7,
    ).length,
    type0ResolvedClassicTrees: Object.values(summariesByZone).reduce(
      (total, zone) => total + (
        zone.treeInstanceCount - zone.rawType7Count
      ),
      0,
    ),
    type0UnresolvedCount: unresolvedReferences.filter(
      (record) => record.type === 0,
    ).length,
    type7Matched: Object.values(summariesByZone).reduce(
      (total, zone) => total + zone.type7MatchedCount,
      0,
    ),
    type7Fallback: Object.values(summariesByZone).reduce(
      (total, zone) => total + zone.type7FallbackCount,
      0,
    ),
    grassInstances: totalGrass,
    renderedInstanceCount: totalTrees + totalGrass,
    archivedModelCount: archivedModels.length,
    referencedUniqueModelCount: referencedCounts.size,
    archivedTreeModelCount: modelCaches[0].models.length,
    archivedGrassModelCount: modelCaches[1].models.length,
    unresolvedRecordCount: unresolvedReferences.length,
    nonModernRawVegetationRecordCount: nonModernVegetationRecords.length,
  };

  return {
    schema: VEGETATION_LAYOUT_SCHEMA,
    source: 'client-tob-vegetation-original-layout',
    status: 'ready',
    useRealTree: VEGETATION_USE_REAL_TREE,
    coordinateSystem: {
      clientUnitsPerWorldUnit: ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      worldScale: 1 / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      formula: {
        serverWorldX: 'clientWorldX / 20',
        serverWorldY: 'clientWorldY / 20',
        elevationWorld: 'elevation / 20',
        modernLocalX: 'serverWorldX - modernBounds.minX',
        modernLocalY: 'serverWorldY - modernBounds.minY',
      },
    },
    inputs: {
      content: {
        path: relativePath(contentPath),
        bytes: contentBuffer.length,
        sha256: sha256(contentBuffer),
      },
      modelTables: tableInputs,
      treeMappingTable: {
        path: relativePath(mappingPath),
        bytes: mappingBuffer.length,
        sha256: sha256(mappingBuffer),
        rowCount: mappingTable.rows.length,
      },
      tobFiles: tobInputs,
    },
    summary,
    models: archivedModels,
    referencedModelAssetIds: [...referencedCounts.keys()].sort(),
    layoutsByZone,
    summariesByZone,
    unresolvedReferences,
    nonModernVegetationRecords,
    boundaries: {
      classicOnlyForDefaultConfig: true,
      useRealTree:
        'gayax.ini [General] UseRealTree=false; type7 converts to classic type0 via ftol lookup',
      speedTreeUnsupported:
        'UseRealTree=true remains unsupported; realtree_png.grs has 0 entries and 268 DDS entries are not mapped',
      unlistedArchiveNif:
        'tree_ch01.NIF exists in trees.grs but is not listed in trees.txt and is not mapped to type0 ids 41..44',
      grassBoundExtent:
        'type1 negative boundExtent is preserved; renderer uses its absolute value only for conservative culling',
      collisionAndShadow: 'not implemented',
    },
  };
}

export const VEGETATION_LAYOUT_PATHS = Object.freeze({
  projectRoot,
  importsRoot: path.join(projectRoot, 'imports'),
});
