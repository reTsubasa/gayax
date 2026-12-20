import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parsePngHeader } from './client-map-format.js';
import { MODERN_ZONE_COMPOSITIONS } from './environment-layout.js';
import {
  RF_W065_ACTIVE_INTERIOR_ZONES,
  RF_W065_ACTIVE_INTERIOR_ZONE_IDS,
  RF_W065_EXISTING_ASSET_PINS,
  RF_W065_EXPECTED_AROCK_DARK_TEXTURES,
  RF_W065_MISSING_MODEL_IDS,
  RF_W065_OUTPUT_LOGICAL_ROOT,
  RF_W065_TARGET_MODELS,
  RF_W065_WORK_ITEM,
  RF_W065_ZONE_EXPECTATIONS,
  RfW065Error,
  deepEqualJson,
  sha256,
  validateActiveInteriorMeshPackage,
  validateActiveInteriorScatterLayout,
  validateActiveInteriorScatterManifest,
} from './rf-w065-active-interior-scatter.js';
import {
  RF_W065_EXPECTED_CONTENT_FILES,
  RF_W065_EXPECTED_TEXTURE_PATHS,
  RfW065VerifyError,
  inspectRfW065OutputDirectory,
} from './rf-w065-active-interior-scatter-qa.js';

const moduleWebRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const moduleRepoRoot = path.resolve(moduleWebRoot, '..');
const defaultOutputRoot = path.join(
  moduleWebRoot,
  'imports',
  'gayax-active-interior-scatter',
);

export const ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA =
  'gayax.active-interior-scatter-assets.v1';
export const ACTIVE_INTERIOR_SCATTER_ZONE_SCHEMA =
  'gayax.active-interior-scatter-zone.v1';
export const ACTIVE_INTERIOR_SCATTER_API_PREFIX =
  '/api/active-interior-scatter-assets';
export const ACTIVE_INTERIOR_SCATTER_STATUS =
  'static-assets-validated-runtime-open';

export const ACTIVE_INTERIOR_SCATTER_HOST_ZONES = Object.freeze([
  Object.freeze({
    hostZoneId: 199,
    sourceZoneIds: Object.freeze([120, 121]),
    recordCount: 41,
    bySourceZone: Object.freeze({ 120: 17, 121: 24 }),
  }),
  Object.freeze({
    hostZoneId: 299,
    sourceZoneIds: Object.freeze([221]),
    recordCount: 13,
    bySourceZone: Object.freeze({ 221: 13 }),
  }),
  Object.freeze({
    hostZoneId: 399,
    sourceZoneIds: Object.freeze([321]),
    recordCount: 10,
    bySourceZone: Object.freeze({ 321: 10 }),
  }),
]);

export const ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS = Object.freeze(
  ACTIVE_INTERIOR_SCATTER_HOST_ZONES.map((zone) => String(zone.hostZoneId)),
);

const HOST_ZONE_BY_ID = new Map(
  ACTIVE_INTERIOR_SCATTER_HOST_ZONES.map((zone) => [zone.hostZoneId, zone]),
);
const SOURCE_TO_HOST_ZONE = new Map(
  ACTIVE_INTERIOR_SCATTER_HOST_ZONES.flatMap((zone) => (
    zone.sourceZoneIds.map((sourceZoneId) => [sourceZoneId, zone.hostZoneId])
  )),
);
const TARGET_MODEL_BY_ID = new Map(
  RF_W065_TARGET_MODELS.map((target) => [target.id, target]),
);

const OUTPUT_IMPORTS_PREFIX = 'imports/gayax-active-interior-scatter/';
const EXISTING_IMPORTS_PREFIX = 'imports/gayax-environment-assets/';
const REPO_OUTPUT_PREFIX = `${RF_W065_OUTPUT_LOGICAL_ROOT}/`;
const REPO_EXISTING_PREFIX = 'gayax-web/imports/gayax-environment-assets/';
const EXPECTED_OUTLIER_RAW_HEX =
  '0400000045000000f4fc96cf9487854f3303fec4000000006666a63ea6358f44';
const RUNTIME_BOUNDARY_BOOLEAN_KEYS = Object.freeze([
  'runtimeClaim',
  'originalRuntimePlacementProven',
  'splitResolverClosureProven',
  'finalRenderingProven',
  'materialDrawStateParityProven',
  'alphaAdditiveRuntimeProven',
  'controllerPlaybackProven',
  'languageStackSemanticsProven',
  'perFrameBit0LifecycleProven',
  'collisionRuntimeProven',
]);

export const ACTIVE_INTERIOR_SCATTER_ASSET_PATHS = Object.freeze({
  repoRoot: moduleRepoRoot,
  webRoot: moduleWebRoot,
  outputRoot: defaultOutputRoot,
});

export class ActiveInteriorScatterAssetIntegrityError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'ActiveInteriorScatterAssetIntegrityError';
    this.code = code;
  }
}

function requireAsset(condition, code, message) {
  if (!condition) {
    throw new ActiveInteriorScatterAssetIntegrityError(code, message);
  }
}

function wrapIntegrityError(error) {
  if (error instanceof ActiveInteriorScatterAssetIntegrityError) {
    return error;
  }
  if (
    error instanceof RfW065Error
    || error instanceof RfW065VerifyError
    || typeof error?.code === 'string'
  ) {
    return new ActiveInteriorScatterAssetIntegrityError(
      error.code,
      error.message,
    );
  }
  return new ActiveInteriorScatterAssetIntegrityError(
    'active-interior-asset-invalid',
    error instanceof Error ? error.message : String(error),
  );
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }
  for (const child of Object.values(value)) deepFreeze(child);
  return Object.freeze(value);
}

function normalizeZoneId(zoneId) {
  const normalized = String(zoneId ?? '').trim().toLowerCase();
  return /^\d+$/.test(normalized) ? normalized : '';
}

function normalizeAssetId(assetId) {
  const normalized = String(assetId ?? '').trim().toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized) ? normalized : '';
}

function normalizeTextureName(fileName) {
  const normalized = String(fileName ?? '').trim().toLowerCase();
  return /^[a-z0-9][a-z0-9_.-]*\.png$/.test(normalized)
    && !normalized.includes('..')
    ? normalized
    : '';
}

function isWithinRoot(rootDirectory, candidatePath) {
  const relative = path.relative(rootDirectory, candidatePath);
  return (
    relative === ''
    || (
      !relative.startsWith(`..${path.sep}`)
      && relative !== '..'
      && !path.isAbsolute(relative)
    )
  );
}

function resolveAssetLogicalPath({
  logicalPath,
  outputRoot,
  webRoot,
}) {
  if (typeof logicalPath !== 'string' || logicalPath.length === 0) {
    return null;
  }
  if (logicalPath.startsWith(OUTPUT_IMPORTS_PREFIX)) {
    const relative = logicalPath.slice(OUTPUT_IMPORTS_PREFIX.length);
    const absolute = path.resolve(outputRoot, ...relative.split('/'));
    return isWithinRoot(outputRoot, absolute)
      ? {
        absolutePath: absolute,
        assetScope: 'active-interior',
        repoRooted: false,
      }
      : null;
  }
  if (logicalPath.startsWith(EXISTING_IMPORTS_PREFIX)) {
    const relative = logicalPath.slice(EXISTING_IMPORTS_PREFIX.length);
    const existingRoot = path.join(webRoot, 'imports', 'gayax-environment-assets');
    const absolute = path.resolve(existingRoot, ...relative.split('/'));
    return isWithinRoot(existingRoot, absolute)
      ? {
        absolutePath: absolute,
        assetScope: 'environment',
        repoRooted: false,
      }
      : null;
  }
  if (logicalPath.startsWith(REPO_OUTPUT_PREFIX)) {
    const relative = logicalPath.slice(REPO_OUTPUT_PREFIX.length);
    const absolute = path.resolve(outputRoot, ...relative.split('/'));
    return isWithinRoot(outputRoot, absolute)
      ? {
        absolutePath: absolute,
        assetScope: 'active-interior',
        repoRooted: false,
      }
      : null;
  }
  return null;
}

function resolveExistingPinPath(repoRoot, webRoot, logicalPath) {
  if (
    typeof logicalPath !== 'string'
    || !logicalPath.startsWith(REPO_EXISTING_PREFIX)
  ) {
    return null;
  }
  const relative = logicalPath.slice(REPO_EXISTING_PREFIX.length);
  const repoExistingRoot = path.join(
    repoRoot,
    'gayax-web',
    'imports',
    'gayax-environment-assets',
  );
  const webExistingRoot = path.join(
    webRoot,
    'imports',
    'gayax-environment-assets',
  );
  const candidates = [
    path.resolve(repoExistingRoot, ...relative.split('/')),
    path.resolve(webExistingRoot, ...relative.split('/')),
  ];
  const allowed = [
    isWithinRoot(repoExistingRoot, candidates[0]),
    isWithinRoot(webExistingRoot, candidates[1]),
  ];
  if (!allowed[0] || !allowed[1]) return null;
  return candidates.find((candidate) => fs.existsSync(candidate))
    ?? candidates[0];
}

function expectedMeshLogicalPath(target) {
  const root = target.webExportPresentBeforeW065
    ? EXISTING_IMPORTS_PREFIX
    : OUTPUT_IMPORTS_PREFIX;
  return `${root}meshes/${target.assetId}.json`;
}

function expectedMeshUrl(assetId) {
  return `${ACTIVE_INTERIOR_SCATTER_API_PREFIX}/meshes/${assetId}.json`;
}

function expectedTextureUrl(fileName) {
  return `${ACTIVE_INTERIOR_SCATTER_API_PREFIX}/textures/${fileName}`;
}

function readJsonBuffer(buffer, label) {
  let parsed;
  try {
    parsed = JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw new ActiveInteriorScatterAssetIntegrityError(
      'asset-json-invalid',
      `${label}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return parsed;
}

function runW065Validator(validator, value, label) {
  try {
    return validator(value);
  } catch (error) {
    const wrapped = wrapIntegrityError(error);
    throw new ActiveInteriorScatterAssetIntegrityError(
      wrapped.code,
      `${label}: ${wrapped.message}`,
    );
  }
}

function verifyManifestLedger(entries, manifest) {
  const expectedContentFiles = [...RF_W065_EXPECTED_CONTENT_FILES];
  requireAsset(
    manifest.fileCount === expectedContentFiles.length + 1
      && manifest.selfExcluded === true
      && manifest.manifestSelfHashIncluded === false
      && manifest.files.length === expectedContentFiles.length,
    'manifest-file-census-mismatch',
    JSON.stringify({
      fileCount: manifest.fileCount,
      manifestRows: manifest.files?.length,
    }),
  );
  const seen = new Set();
  for (const row of manifest.files) {
    requireAsset(
      typeof row?.path === 'string'
        && !seen.has(row.path)
        && expectedContentFiles.includes(row.path),
      'manifest-file-row-invalid',
      JSON.stringify(row),
    );
    seen.add(row.path);
    const buffer = entries.get(row.path);
    requireAsset(
      Buffer.isBuffer(buffer)
        && buffer.length === row.bytes
        && sha256(buffer) === row.sha256,
      'output-content-mismatch',
      row.path,
    );
  }
  requireAsset(
    deepEqualJson([...seen].sort(), expectedContentFiles),
    'manifest-file-set-mismatch',
    JSON.stringify([...seen].sort()),
  );
  const layoutBuffer = entries.get('layout.json');
  requireAsset(
    manifest.layout?.path === 'layout.json'
      && manifest.layout.bytes === layoutBuffer.length
      && manifest.layout.sha256 === sha256(layoutBuffer),
    'manifest-layout-ledger-mismatch',
    JSON.stringify(manifest.layout),
  );
}

function verifyExistingPins(repoRoot, webRoot, bufferCache) {
  for (const pin of RF_W065_EXISTING_ASSET_PINS) {
    const absolutePath = resolveExistingPinPath(repoRoot, webRoot, pin.path);
    requireAsset(absolutePath !== null, 'existing-asset-path-forbidden', pin.path);
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch (error) {
      throw new ActiveInteriorScatterAssetIntegrityError(
        'existing-asset-missing',
        `${pin.path}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    requireAsset(
      buffer.length === pin.bytes && sha256(buffer) === pin.sha256,
      'existing-asset-pin-mismatch',
      `${pin.path}: ${buffer.length}/${sha256(buffer)}`,
    );
    bufferCache.set(absolutePath, buffer);
  }
}

function validateExistingMeshPackage(mesh, target, logicalPath) {
  requireAsset(
    mesh?.id === target.assetId
      && mesh?.assetId === target.assetId
      && mesh?.category === 'environment'
      && mesh?.packageFormat === 'gayax-environment-mesh-v1',
    'existing-mesh-identity-mismatch',
    logicalPath,
  );
  requireAsset(
    mesh.summary?.sourceShapes === target.sourceShapeCount
      && mesh.summary?.outputShapes === target.visibleShapeCount
      && mesh.summary?.skippedVisibilityShapes === target.staticCulledShapeCount,
    'existing-mesh-culling-mismatch',
    `${logicalPath}: ${JSON.stringify(mesh.summary)}`,
  );
}

function validateModelLedger({
  entries,
  manifest,
  outputRoot,
  repoRoot,
  webRoot,
  bufferCache,
}) {
  requireAsset(
    manifest.models?.length === RF_W065_TARGET_MODELS.length,
    'model-census-mismatch',
    String(manifest.models?.length),
  );
  const modelsByAssetId = new Map();
  const meshPackagesByAssetId = new Map();
  const meshBuffersByAssetId = new Map();
  const ledgerRowsByPath = new Map(
    manifest.files.map((row) => [row.path, row]),
  );
  const createdRows = new Map(
    manifest.createdMeshFiles.map((row) => [row.targetModelId, row]),
  );

  for (const target of RF_W065_TARGET_MODELS) {
    const model = manifest.models.find(
      (candidate) => candidate.targetModelId === target.id,
    );
    requireAsset(
      model
        && model.assetId === target.assetId
        && model.nifName === target.nifName
        && model.sourceShapes === target.sourceShapeCount
        && model.visibleShapes === target.visibleShapeCount
        && model.staticCulledShapes === target.staticCulledShapeCount
        && model.runtimeClaim === false,
      'model-identity-or-census-mismatch',
      JSON.stringify({ target, model }),
    );
    const expectedStatus = target.webExportPresentBeforeW065
      ? 'existing-model-reused-readonly'
      : 'created-by-rf-w065';
    const expectedLogicalPath = expectedMeshLogicalPath(target);
    requireAsset(
      model.status === expectedStatus
        && model.meshPath === expectedLogicalPath
        && Number.isInteger(model.meshBytes)
        && model.meshBytes > 0
        && /^[0-9a-f]{64}$/u.test(model.meshSha256),
      'model-path-or-status-mismatch',
      JSON.stringify(model),
    );

    let buffer;
    if (target.webExportPresentBeforeW065) {
      const resolved = resolveAssetLogicalPath({
        logicalPath: model.meshPath,
        outputRoot,
        webRoot,
      });
      requireAsset(
        resolved?.assetScope === 'environment',
        'model-path-forbidden',
        model.meshPath,
      );
      buffer = bufferCache.get(resolved.absolutePath);
      if (!buffer) {
        try {
          buffer = fs.readFileSync(resolved.absolutePath);
        } catch (error) {
          throw new ActiveInteriorScatterAssetIntegrityError(
            'model-file-missing',
            `${model.meshPath}: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
        bufferCache.set(resolved.absolutePath, buffer);
      }
    } else {
      const ledgerRelativePath =
        model.meshPath.slice(OUTPUT_IMPORTS_PREFIX.length);
      const ledgerRow = ledgerRowsByPath.get(ledgerRelativePath);
      buffer = entries.get(ledgerRelativePath);
      requireAsset(
        Buffer.isBuffer(buffer)
          && ledgerRow?.kind === 'mesh'
          && ledgerRow.bytes === buffer.length
          && ledgerRow.sha256 === sha256(buffer),
        'model-ledger-mismatch',
        model.meshPath,
      );
    }
    requireAsset(
      buffer.length === model.meshBytes
        && sha256(buffer) === model.meshSha256,
      'model-file-pin-mismatch',
      model.meshPath,
    );
    const mesh = readJsonBuffer(buffer, model.meshPath);
    if (target.webExportPresentBeforeW065) {
      validateExistingMeshPackage(mesh, target, model.meshPath);
    } else {
      const validation = runW065Validator(
        validateActiveInteriorMeshPackage,
        mesh,
        model.meshPath,
      );
      requireAsset(
        validation.id === target.assetId
          && validation.sourceShapes === target.sourceShapeCount
          && validation.outputShapes === target.visibleShapeCount
          && validation.skippedVisibilityShapes === target.staticCulledShapeCount
          && validation.vertices === target.outputVertexCount
          && validation.triangles === target.outputTriangleCount,
        'new-mesh-validation-summary-mismatch',
        `${model.assetId}: ${JSON.stringify(validation)}`,
      );
      const created = createdRows.get(target.id);
      requireAsset(
        created
          && created.assetId === target.assetId
          && created.status === 'created-by-rf-w065'
          && created.meshPath === model.meshPath
          && created.meshBytes === model.meshBytes
          && created.meshSha256 === model.meshSha256
          && created.vertices === target.outputVertexCount
          && created.triangles === target.outputTriangleCount
          && created.textureSlots === validation.baseCount + validation.darkCount
          && created.baseSlots === validation.baseCount
          && created.darkSlots === validation.darkCount
          && created.secondaryUvSetCount === validation.secondaryUvCount
          && created.runtimeClaim === false,
        'created-mesh-ledger-mismatch',
        JSON.stringify({ targetModelId: target.id, created, validation }),
      );
    }

    modelsByAssetId.set(model.assetId, model);
    meshPackagesByAssetId.set(model.assetId, deepFreeze(mesh));
    meshBuffersByAssetId.set(model.assetId, buffer);
  }
  requireAsset(
    new Set(manifest.models.map((model) => model.targetModelId)).size === 15
      && new Set(manifest.models.map((model) => model.assetId)).size === 15
      && manifest.createdMeshFiles.length === RF_W065_MISSING_MODEL_IDS.length,
    'model-duplicate-or-created-census-mismatch',
    JSON.stringify({
      models: manifest.models.map((model) => model.assetId),
      created: manifest.createdMeshFiles.map((row) => row.assetId),
    }),
  );
  return {
    createdRows,
    ledgerRowsByPath,
    meshBuffersByAssetId,
    meshPackagesByAssetId,
    modelsByAssetId,
  };
}

function validateLayoutZoneAuthority(layout, modelLedger) {
  const expectedSources = [...RF_W065_ACTIVE_INTERIOR_ZONE_IDS];
  requireAsset(
    deepEqualJson(
      layout.zoneCensus.map((zone) => zone.sourceZoneId),
      expectedSources,
    ),
    'zone-census-order-or-set-mismatch',
    JSON.stringify(layout.zoneCensus.map((zone) => zone.sourceZoneId)),
  );
  for (const expectedZone of RF_W065_ACTIVE_INTERIOR_ZONES) {
    const expectedCensus =
      RF_W065_ZONE_EXPECTATIONS[expectedZone.sourceZoneId];
    const census = layout.zoneCensus.find(
      (zone) => zone.sourceZoneId === expectedZone.sourceZoneId,
    );
    requireAsset(
      census
        && census.hostZoneId === expectedZone.hostZoneId
        && census.originalRuntimeResolverId
          === expectedZone.originalRuntimeResolverId
        && census.currentWebResolverId === expectedZone.currentWebResolverId
        && census.classification === 'active-interior'
        && census.inModernZoneComposition === false
        && census.modernLocalPolicy === 'not-computed-outside-modern-scatter'
        && census.rawRecordCount === expectedCensus.rawRecordCount
        && census.targetType4RecordCount
          === expectedCensus.targetRecordCount
        && deepEqualJson(census.byId, expectedCensus.byId)
        && deepEqualJson(census.flags, expectedCensus.flags)
        && deepEqualJson(census.bounds, expectedZone.bounds),
      'zone-census-contract-mismatch',
      String(expectedZone.sourceZoneId),
    );
  }
  const byModelId = new Map();
  for (const record of layout.records) {
    const expectedHostZone = SOURCE_TO_HOST_ZONE.get(record.sourceZoneId);
    requireAsset(
      expectedHostZone !== undefined
        && record.hostZoneId === expectedHostZone
        && record.ownership?.hostZoneId === expectedHostZone
        && record.ownership?.parentZoneId === expectedHostZone
        && record.ownership?.runtimeIdentityZoneId === record.sourceZoneId
        && record.ownership?.assetZoneId === record.sourceZoneId,
      'host-zone-attribution-mismatch',
      `${record.instanceId}:${record.sourceZoneId}->${record.hostZoneId}`,
    );
    const target = TARGET_MODEL_BY_ID.get(record.id);
    const model = modelLedger.modelsByAssetId.get(record.webAssetIdAfterW065);
    requireAsset(
      target
        && model
        && record.type === 4
        && record.modelReference?.status === 'resolved'
        && record.modelReference?.modelId === record.id
        && record.modelReference?.assetId === target.assetId
        && record.webAssetIdAfterW065 === target.assetId,
      'record-model-reference-mismatch',
      record.instanceId,
    );
    if (!byModelId.has(record.id)) byModelId.set(record.id, []);
    byModelId.get(record.id).push(record);
  }

  const hostContexts = new Map();
  for (const expected of ACTIVE_INTERIOR_SCATTER_HOST_ZONES) {
    const census = layout.zoneCensus.filter(
      (zone) => zone.hostZoneId === expected.hostZoneId,
    );
    requireAsset(
      deepEqualJson(
        census.map((zone) => zone.sourceZoneId),
        [...expected.sourceZoneIds],
      ),
      'host-zone-source-set-mismatch',
      String(expected.hostZoneId),
    );
    const records = layout.records.filter(
      (record) => record.hostZoneId === expected.hostZoneId,
    );
    requireAsset(
      records.length === expected.recordCount,
      'host-zone-record-count-mismatch',
      `${expected.hostZoneId}:${records.length}`,
    );
    for (const sourceZoneId of expected.sourceZoneIds) {
      const sourceRecords = records.filter(
        (record) => record.sourceZoneId === sourceZoneId,
      );
      requireAsset(
        sourceRecords.length === expected.bySourceZone[sourceZoneId],
        'source-zone-record-count-mismatch',
        `${sourceZoneId}:${sourceRecords.length}`,
      );
    }
    hostContexts.set(expected.hostZoneId, {
      census: deepFreeze(census),
      records: deepFreeze(records),
    });
  }

  for (const target of RF_W065_TARGET_MODELS) {
    const records = byModelId.get(target.id) ?? [];
    requireAsset(
      records.length === target.recordCount,
      'target-model-record-count-mismatch',
      `${target.id}:${records.length}`,
    );
  }

  requireAsset(
    deepEqualJson(
      Object.keys(MODERN_ZONE_COMPOSITIONS).map(Number).sort((a, b) => a - b),
      [199, 299, 399, 410, 499, 599],
    ),
    'modern-composition-table-drifted',
    JSON.stringify(MODERN_ZONE_COMPOSITIONS),
  );
  const modernSources = new Set(
    Object.values(MODERN_ZONE_COMPOSITIONS).flat(),
  );
  requireAsset(
    RF_W065_ACTIVE_INTERIOR_ZONE_IDS.every(
      (zoneId) => !modernSources.has(zoneId),
    ),
    'active-interior-folded-into-modern-composition',
    JSON.stringify(RF_W065_ACTIVE_INTERIOR_ZONE_IDS),
  );

  const outlierRecords = layout.records.filter(
    (record) => record.sourceBoundsOutlier,
  );
  requireAsset(
    outlierRecords.length === 1
      && outlierRecords[0].instanceId === 'active-interior:z321:0'
      && outlierRecords[0].hostZoneId === 399
      && outlierRecords[0].rawHex === EXPECTED_OUTLIER_RAW_HEX,
    'outlier-verbatim-contract-mismatch',
    JSON.stringify(outlierRecords.map((record) => ({
      instanceId: record.instanceId,
      rawHex: record.rawHex,
      hostZoneId: record.hostZoneId,
    }))),
  );
  return {
    hostContexts,
    outlierRecords: deepFreeze(outlierRecords),
  };
}

function validateRuntimeBoundaries(manifest, layout) {
  for (const key of RUNTIME_BOUNDARY_BOOLEAN_KEYS) {
    requireAsset(
      manifest.runtimeBoundaries?.[key] === false,
      'runtime-closure-claim-forbidden',
      `manifest:${key}`,
    );
  }
  requireAsset(
    layout.runtimeBoundaries?.runtimeClaim === false,
    'runtime-closure-claim-forbidden',
    'layout:runtimeClaim',
  );
  for (const key of RUNTIME_BOUNDARY_BOOLEAN_KEYS) {
    requireAsset(
      layout.runtimeBoundaries?.[key] === undefined
        || layout.runtimeBoundaries[key] === false,
      'runtime-closure-claim-forbidden',
      `layout:${key}`,
    );
  }
  const expectedResidualIds = [
    'E181-R01',
    'E181-R02',
    'E181-R03',
    'E181-R04',
    'E181-R05',
    'E181-R06',
    'E181-R07',
  ];
  requireAsset(
    manifest.runtimeBoundaries.openCount === 7
      && manifest.runtimeBoundaries.closedCount === 0
      && deepEqualJson(
        manifest.runtimeBoundaries.residuals.map((row) => row.id),
        expectedResidualIds,
      )
      && manifest.runtimeBoundaries.residuals.every(
        (row) => row.status === 'open' && typeof row.boundary === 'string',
      )
      && deepEqualJson(
        layout.runtimeBoundaries.residuals.map((row) => row.id),
        expectedResidualIds,
      )
      && layout.runtimeBoundaries.residuals.every(
        (row) => row.status === 'open',
      ),
    'runtime-residual-ledger-mismatch',
    JSON.stringify({
      manifest: manifest.runtimeBoundaries,
      layout: layout.runtimeBoundaries,
    }),
  );
}

function validateTextureLedger({
  entries,
  layout,
  manifest,
  modelLedger,
  outputRoot,
  webRoot,
  bufferCache,
}) {
  const modelZones = new Map();
  for (const record of layout.records) {
    const zones = modelZones.get(record.modelReference.assetId) ?? new Set();
    zones.add(record.sourceZoneId);
    modelZones.set(record.modelReference.assetId, zones);
  }

  const createdTextureRowsByName = new Map();
  const newTextureNames = RF_W065_EXPECTED_TEXTURE_PATHS.map(
    (relativePath) => relativePath.slice('textures/'.length),
  );
  requireAsset(
    manifest.textureFiles.length === newTextureNames.length
      && deepEqualJson(
        manifest.textureFiles.map((row) => row.fileName).sort(),
        [...newTextureNames].sort(),
      ),
    'new-texture-file-census-mismatch',
    JSON.stringify(manifest.textureFiles.map((row) => row.fileName)),
  );
  for (const row of manifest.textureFiles) {
    requireAsset(
      !createdTextureRowsByName.has(row.fileName),
      'new-texture-file-duplicate',
      row.fileName,
    );
    const relativePath = `textures/${row.fileName}`;
    const buffer = entries.get(relativePath);
    const ledgerRow = modelLedger.ledgerRowsByPath.get(relativePath);
    requireAsset(
      Buffer.isBuffer(buffer)
        && row.path === `${OUTPUT_IMPORTS_PREFIX}${relativePath}`
        && row.url === expectedTextureUrl(row.fileName)
        && row.bytes === buffer.length
        && row.sha256 === sha256(buffer)
        && ledgerRow?.kind === 'texture'
        && ledgerRow.bytes === buffer.length
        && ledgerRow.sha256 === sha256(buffer),
      'new-texture-ledger-mismatch',
      row.fileName,
    );
    let header;
    try {
      header = parsePngHeader(buffer);
    } catch (error) {
      throw new ActiveInteriorScatterAssetIntegrityError(
        'new-texture-png-invalid',
        `${row.fileName}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    requireAsset(
      header.width === row.width
        && header.height === row.height
        && Number.isInteger(row.sourceDdsDecodedBytes)
        && row.sourceDdsDecodedBytes > 0
        && /^[0-9a-f]{64}$/u.test(row.sourceDdsDecodedSha256),
      'new-texture-header-mismatch',
      row.fileName,
    );
    createdTextureRowsByName.set(row.fileName, row);
  }
  requireAsset(
    manifest.files.filter((row) => row.kind === 'texture').length
      === newTextureNames.length,
    'texture-ledger-kind-census-mismatch',
    String(manifest.files.filter((row) => row.kind === 'texture').length),
  );

  const bindings = manifest.textureBindings;
  const baseBindings = bindings.filter((row) => row.slot === 'base');
  const darkBindings = bindings.filter((row) => row.slot === 'dark');
  requireAsset(
    bindings.length === 29
      && baseBindings.length === 21
      && darkBindings.length === 8
      && baseBindings.filter((row) => row.uvSet === 0).length === 20
      && baseBindings.filter((row) => row.uvSet === 1).length === 1
      && baseBindings.find((row) => row.uvSet === 1)?.slotId === '33:7:base'
      && darkBindings.every((row) => row.uvSet === 1)
      && new Set(bindings.map((row) => row.slotId)).size === 29
      && new Set(bindings.map((row) => row.ddsReference)).size === 26
      && new Set(bindings.map((row) => row.pngFileName)).size === 26,
    'texture-slot-contract-mismatch',
    JSON.stringify({
      bindings: bindings.length,
      base: baseBindings.length,
      dark: darkBindings.length,
      dds: new Set(bindings.map((row) => row.ddsReference)).size,
      png: new Set(bindings.map((row) => row.pngFileName)).size,
    }),
  );
  const darkNew = darkBindings.filter(
    (row) => row.targetModelStatus === 'created-by-rf-w065',
  );
  const darkExisting = darkBindings.filter(
    (row) => row.targetModelStatus === 'existing-modern-model-reused-readonly',
  );
  requireAsset(
    darkNew.length === 5
      && darkExisting.length === 3
      && deepEqualJson(
        darkExisting.map((row) => row.pngFileName).sort(),
        [...RF_W065_EXPECTED_AROCK_DARK_TEXTURES],
      ),
    'arock-dark-slot-contract-mismatch',
    JSON.stringify({
      darkNew: darkNew.map((row) => row.pngFileName),
      darkExisting: darkExisting.map((row) => row.pngFileName),
    }),
  );

  const bindingsByPngName = new Map();
  const textureDescriptors = new Map();
  const urlByLogicalPath = new Map();
  const packagePathByKindAndName = new Map();
  for (const binding of bindings) {
    const model = modelLedger.modelsByAssetId.get(binding.assetId);
    const expectedBindingModelStatus = model?.status === 'created-by-rf-w065'
      ? 'created-by-rf-w065'
      : 'existing-modern-model-reused-readonly';
    const expectedLogicalPath = binding.bindingStatus
      === 'w065-static-texture-slot-export-created'
      ? `${OUTPUT_IMPORTS_PREFIX}textures/${binding.pngFileName}`
      : `${EXISTING_IMPORTS_PREFIX}textures/${binding.pngFileName}`;
    requireAsset(
      model
        && binding.targetModelId === model.targetModelId
        && binding.nifName === model.nifName
        && binding.targetModelStatus === expectedBindingModelStatus
        && binding.pngPath === expectedLogicalPath
        && binding.runtimeBlendClaimed === false
        && Array.isArray(binding.sourceZoneIds)
        && deepEqualJson(
          [...binding.sourceZoneIds].sort((left, right) => left - right),
          [...(modelZones.get(binding.assetId) ?? [])].sort((left, right) => left - right),
        ),
      'texture-binding-model-or-path-mismatch',
      JSON.stringify(binding),
    );
    const resolved = resolveAssetLogicalPath({
      logicalPath: binding.pngPath,
      outputRoot,
      webRoot,
    });
    requireAsset(
      resolved !== null,
      'texture-path-forbidden',
      binding.pngPath,
    );
    let buffer = bufferCache.get(resolved.absolutePath);
    if (!buffer) {
      try {
        buffer = fs.readFileSync(resolved.absolutePath);
      } catch (error) {
        throw new ActiveInteriorScatterAssetIntegrityError(
          'texture-file-missing',
          `${binding.pngPath}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      bufferCache.set(resolved.absolutePath, buffer);
    }
    let header;
    try {
      header = parsePngHeader(buffer);
    } catch (error) {
      throw new ActiveInteriorScatterAssetIntegrityError(
        'texture-png-invalid',
        `${binding.pngPath}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    requireAsset(
      buffer.length === binding.pngBytes
        && sha256(buffer) === binding.pngSha256,
      'texture-binding-pin-mismatch',
      `${binding.slotId}:${binding.pngPath}`,
    );
    if (!bindingsByPngName.has(binding.pngFileName)) {
      bindingsByPngName.set(binding.pngFileName, []);
    }
    bindingsByPngName.get(binding.pngFileName).push(binding);

    const newTextureRow = createdTextureRowsByName.get(binding.pngFileName);
    if (binding.bindingStatus === 'w065-static-texture-slot-export-created') {
      requireAsset(
        newTextureRow
          && newTextureRow.width === header.width
          && newTextureRow.height === header.height
          && newTextureRow.bytes === binding.pngBytes
          && newTextureRow.sha256 === binding.pngSha256,
        'created-texture-row-binding-mismatch',
        binding.pngFileName,
      );
    } else {
      requireAsset(
        newTextureRow === undefined,
        'existing-texture-misclassified-as-created',
        binding.pngFileName,
      );
    }
    const descriptor = {
      fileName: binding.pngFileName,
      logicalPath: binding.pngPath,
      url: expectedTextureUrl(binding.pngFileName),
      assetScope:
        binding.bindingStatus === 'w065-static-texture-slot-export-created'
          ? 'active-interior'
          : 'environment',
      createdByW065:
        binding.bindingStatus === 'w065-static-texture-slot-export-created',
      bytes: buffer.length,
      sha256: sha256(buffer),
      width: header.width,
      height: header.height,
      contentType: 'image/png',
      sourceZoneIds: [...new Set(
        bindingsByPngName.get(binding.pngFileName)
          .flatMap((row) => row.sourceZoneIds),
      )].sort((left, right) => left - right),
      sourceDdsDecodedBytes: newTextureRow?.sourceDdsDecodedBytes ?? null,
      sourceDdsDecodedSha256: newTextureRow?.sourceDdsDecodedSha256 ?? null,
      absolutePath: resolved.absolutePath,
    };
    textureDescriptors.set(binding.pngFileName, descriptor);
    urlByLogicalPath.set(binding.pngPath, expectedTextureUrl(binding.pngFileName));
    packagePathByKindAndName.set(`texture:${binding.pngFileName}`, binding.pngPath);
  }

  requireAsset(
    bindingsByPngName.size === 26
      && textureDescriptors.size === 26
      && new Set(
        [...textureDescriptors.values()].map((row) => row.logicalPath),
      ).size === 26
      && [...textureDescriptors.values()].every(
        (row) => row.bytes > 0
          && row.width > 0
          && row.height > 0
          && row.sha256 === sha256(fs.readFileSync(row.absolutePath)),
      ),
    'texture-unique-file-ledger-mismatch',
    JSON.stringify({
      pngNames: bindingsByPngName.size,
      descriptors: textureDescriptors.size,
    }),
  );
  for (const newName of newTextureNames) {
    requireAsset(
      textureDescriptors.has(newName)
        && textureDescriptors.get(newName).createdByW065 === true,
      'created-texture-not-bound-by-slot',
      newName,
    );
  }

  const textureFiles = [...textureDescriptors.values()]
    .sort((left, right) => left.fileName.localeCompare(right.fileName))
    .map((descriptor) => ({
      fileName: descriptor.fileName,
      logicalPath: descriptor.logicalPath,
      url: descriptor.url,
      assetScope: descriptor.assetScope,
      createdByW065: descriptor.createdByW065,
      bytes: descriptor.bytes,
      sha256: descriptor.sha256,
      width: descriptor.width,
      height: descriptor.height,
      contentType: descriptor.contentType,
      sourceZoneIds: descriptor.sourceZoneIds,
      sourceDdsDecodedBytes: descriptor.sourceDdsDecodedBytes,
      sourceDdsDecodedSha256: descriptor.sourceDdsDecodedSha256,
    }));
  return {
    bindingsByPngName,
    packagePathByKindAndName,
    textureDescriptors,
    textureFiles,
    urlByLogicalPath,
  };
}

function buildModelSummaries({
  manifest,
  modelLedger,
  packagePathByKindAndName,
  urlByLogicalPath,
}) {
  return RF_W065_TARGET_MODELS.map((target) => {
    const model = modelLedger.modelsByAssetId.get(target.assetId);
    const url = expectedMeshUrl(target.assetId);
    urlByLogicalPath.set(model.meshPath, url);
    packagePathByKindAndName.set(`mesh:${target.assetId}`, model.meshPath);
    return {
      targetModelId: target.id,
      assetId: target.assetId,
      nifName: target.nifName,
      status: model.status,
      logicalPath: model.meshPath,
      url,
      meshBytes: model.meshBytes,
      meshSha256: model.meshSha256,
      sourceShapes: model.sourceShapes,
      visibleShapes: model.visibleShapes,
      staticCulledShapes: model.staticCulledShapes,
      createdByW065: !target.webExportPresentBeforeW065,
      runtimeClaim: false,
    };
  });
}

function buildHostZoneLayouts(layout, hostContexts, textureLedger) {
  const layouts = new Map();
  for (const expected of ACTIVE_INTERIOR_SCATTER_HOST_ZONES) {
    const context = hostContexts.get(expected.hostZoneId);
    const records = context.records;
    const targetModelIds = [...new Set(records.map((record) => record.id))]
      .sort((left, right) => left - right);
    const logicalPaths = new Set();
    for (const model of RF_W065_TARGET_MODELS) {
      if (targetModelIds.includes(model.id)) {
        logicalPaths.add(expectedMeshLogicalPath(model));
      }
    }
    for (const record of records) {
      for (const binding of textureLedger.bindingsByPngName.values()) {
        for (const row of binding) {
          if (row.targetModelId === record.id) logicalPaths.add(row.pngPath);
        }
      }
    }
    const scene = {
      schema: ACTIVE_INTERIOR_SCATTER_ZONE_SCHEMA,
      hostZoneId: expected.hostZoneId,
      sourceZoneIds: [...expected.sourceZoneIds],
      sourceZones: context.census.map((zone) => ({
        sourceZoneId: zone.sourceZoneId,
        name: zone.name,
        hostZoneId: zone.hostZoneId,
        originalRuntimeResolverId: zone.originalRuntimeResolverId,
        currentWebResolverId: zone.currentWebResolverId,
        bounds: { ...zone.bounds },
        recordCount: zone.targetType4RecordCount,
      })),
      workItem: RF_W065_WORK_ITEM,
      status: ACTIVE_INTERIOR_SCATTER_STATUS,
      staticOnly: true,
      runtimeClaim: false,
      attributionPolicy: {
        hostZoneIdUsedForAttributionOnly: true,
        runtimePlacementApplied: false,
        generatedLandingPoints: 0,
      },
      placementStatus: {
        originalRuntimePlacementProven: false,
        splitResolverClosureProven: false,
        runtimePlacementStatus: 'open',
        collisionRuntimeProven: false,
        finalRenderingProven: false,
      },
      summary: {
        recordCount: records.length,
        sourceZoneCount: expected.sourceZoneIds.length,
        modelCount: targetModelIds.length,
        targetModelIds,
        distinctLogicalAssetPathCount: logicalPaths.size,
        sourceBoundsOutlierCount: records.filter(
          (record) => record.sourceBoundsOutlier,
        ).length,
        excludedRecordCount: 0,
        clippedRecordCount: 0,
        hiddenRecordCount: 0,
        generatedLandingPointCount: 0,
      },
      records: [...records],
      sourceBoundsOutliers: records.filter(
        (record) => record.sourceBoundsOutlier,
      ),
      runtimeBoundaries: layout.runtimeBoundaries,
    };
    layouts.set(String(expected.hostZoneId), deepFreeze(scene));
  }
  return layouts;
}

function loadArchiveState({
  repoRoot,
  webRoot,
  outputRoot,
}) {
  let inspected;
  try {
    inspected = inspectRfW065OutputDirectory(outputRoot);
  } catch (error) {
    throw wrapIntegrityError(error);
  }
  const entries = inspected.entries;
  const manifestBuffer = entries.get('manifest.json');
  const layoutBuffer = entries.get('layout.json');
  const manifest = readJsonBuffer(manifestBuffer, 'manifest.json');
  const layout = readJsonBuffer(layoutBuffer, 'layout.json');

  runW065Validator(
    validateActiveInteriorScatterManifest,
    manifest,
    'manifest.json',
  );
  runW065Validator(
    validateActiveInteriorScatterLayout,
    layout,
    'layout.json',
  );
  verifyManifestLedger(entries, manifest);
  validateRuntimeBoundaries(manifest, layout);

  const bufferCache = new Map();
  verifyExistingPins(repoRoot, webRoot, bufferCache);
  const modelLedger = validateModelLedger({
    entries,
    manifest,
    outputRoot,
    repoRoot,
    webRoot,
    bufferCache,
  });
  const { hostContexts, outlierRecords } = validateLayoutZoneAuthority(
    layout,
    modelLedger,
  );
  const textureLedger = validateTextureLedger({
    entries,
    layout,
    manifest,
    modelLedger,
    outputRoot,
    webRoot,
    bufferCache,
  });
  const urlByLogicalPath = new Map(textureLedger.urlByLogicalPath);
  const models = buildModelSummaries({
    manifest,
    modelLedger,
    packagePathByKindAndName: textureLedger.packagePathByKindAndName,
    urlByLogicalPath,
  });

  const hostZoneSummaries = Object.fromEntries(
    ACTIVE_INTERIOR_SCATTER_HOST_ZONES.map((expected) => {
      const context = hostContexts.get(expected.hostZoneId);
      return [String(expected.hostZoneId), {
        sourceZoneIds: [...expected.sourceZoneIds],
        recordCount: expected.recordCount,
        modelCount: new Set(context.records.map((record) => record.id)).size,
        outlierCount: context.records.filter(
          (record) => record.sourceBoundsOutlier,
        ).length,
      }];
    }),
  );
  const archive = deepFreeze({
    schema: ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA,
    status: ACTIVE_INTERIOR_SCATTER_STATUS,
    workItem: RF_W065_WORK_ITEM,
    evidenceId: manifest.evidenceId,
    sourceSchemas: {
      manifest: manifest.schema,
      layout: layout.schema,
    },
    staticOnly: true,
    runtimeClaim: false,
    source: layout.source,
    scope: layout.scope,
    summary: {
      ...manifest.summary,
      hostZones: ACTIVE_INTERIOR_SCATTER_HOST_ZONES.length,
      uniqueTextureFiles: textureLedger.textureFiles.length,
      resolvedModelUrls: models.length,
      resolvedTextureUrls: textureLedger.textureFiles.length,
    },
    hostZones: hostZoneSummaries,
    models,
    textures: textureLedger.textureFiles,
    textureBindings: manifest.textureBindings,
    records: layout.records,
    staticCulling: manifest.staticCulling,
    sourceBoundsOutliers: outlierRecords,
    outlierHandling: manifest.outlierHandling,
    runtimeBoundaries: manifest.runtimeBoundaries,
    boundaries: {
      assetConsumptionOnly: true,
      runtimePlacementApplied: false,
      runtimeVisibilityProven: false,
      collisionRuntimeProven: false,
      finalRenderingProven: false,
      materialDrawStateParityProven: false,
      controllerPlaybackProven: false,
      residualOpenCount: 7,
      residualClosedCount: 0,
    },
  });
  const manifestSummary = deepFreeze({
    schema: ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA,
    status: ACTIVE_INTERIOR_SCATTER_STATUS,
    workItem: RF_W065_WORK_ITEM,
    staticOnly: true,
    runtimeClaim: false,
    summary: archive.summary,
    hostZones: archive.hostZones,
    models: archive.models,
    textures: archive.textures,
    textureBindings: archive.textureBindings,
    outlierHandling: archive.outlierHandling,
    runtimeBoundaries: archive.runtimeBoundaries,
    boundaries: archive.boundaries,
  });
  const manifestBody = Buffer.from(JSON.stringify(manifestSummary), 'utf8');
  const hostZoneLayouts = buildHostZoneLayouts(
    layout,
    hostContexts,
    textureLedger,
  );
  return {
    archive,
    hostZoneLayouts,
    manifestBody,
    manifestSummary,
    meshPackagesByAssetId: modelLedger.meshPackagesByAssetId,
    outputRoot,
    repoRoot,
    textureDescriptors: textureLedger.textureDescriptors,
    urlByLogicalPath,
    webRoot,
  };
}

export function createActiveInteriorScatterAssetStore(options = {}) {
  const repoRoot = path.resolve(options.repoRoot ?? moduleRepoRoot);
  const webRoot = path.resolve(
    options.webRoot
      ?? (
        options.repoRoot === undefined
          ? moduleWebRoot
          : path.join(repoRoot, 'gayax-web')
      ),
  );
  const outputRoot = path.resolve(
    options.outputRoot
      ?? path.join(webRoot, 'imports', 'gayax-active-interior-scatter'),
  );
  let cachedState = null;

  const state = () => {
    if (cachedState) return cachedState;
    cachedState = loadArchiveState({
      repoRoot,
      webRoot,
      outputRoot,
    });
    return cachedState;
  };

  return Object.freeze({
    getArchive() {
      return state().archive;
    },
    getManifestSummary() {
      return state().manifestSummary;
    },
    getManifestResponse() {
      const loaded = state();
      return {
        body: loaded.manifestBody,
        bytes: loaded.manifestBody.length,
      };
    },
    getHostZoneLayout(hostZoneId) {
      const normalized = normalizeZoneId(hostZoneId);
      const loaded = state();
      return HOST_ZONE_BY_ID.has(Number(normalized))
        ? loaded.hostZoneLayouts.get(normalized) ?? null
        : null;
    },
    getMeshPackage(assetId) {
      const normalized = normalizeAssetId(assetId);
      const loaded = state();
      return normalized
        ? loaded.meshPackagesByAssetId.get(normalized) ?? null
        : null;
    },
    getTexture(fileName) {
      const normalized = normalizeTextureName(fileName);
      const loaded = state();
      if (!normalized) return null;
      const descriptor = loaded.textureDescriptors.get(normalized);
      if (!descriptor) return null;
      let currentBuffer;
      try {
        currentBuffer = fs.readFileSync(descriptor.absolutePath);
      } catch (error) {
        throw new ActiveInteriorScatterAssetIntegrityError(
          'texture-runtime-readback-failed',
          `${normalized}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      requireAsset(
        currentBuffer.length === descriptor.bytes
          && sha256(currentBuffer) === descriptor.sha256,
        'texture-runtime-pin-mismatch',
        normalized,
      );
      return {
        ...descriptor,
        filePath: descriptor.absolutePath,
      };
    },
    resolveAssetUrl(logicalReference) {
      const loaded = state();
      return typeof logicalReference === 'string'
        ? loaded.urlByLogicalPath.get(logicalReference) ?? null
        : null;
    },
  });
}

const defaultStore = createActiveInteriorScatterAssetStore();

export function getActiveInteriorScatterAssetArchive() {
  return defaultStore.getArchive();
}

export function getActiveInteriorScatterAssetManifestSummary() {
  return defaultStore.getManifestSummary();
}

export function activeInteriorScatterAssetManifestResponse() {
  return defaultStore.getManifestResponse();
}

export function getActiveInteriorScatterZoneLayout(hostZoneId) {
  return defaultStore.getHostZoneLayout(hostZoneId);
}

export function getActiveInteriorScatterMeshPackage(assetId) {
  return defaultStore.getMeshPackage(assetId);
}

export function getActiveInteriorScatterTexture(fileName) {
  return defaultStore.getTexture(fileName);
}

export function resolveActiveInteriorScatterAssetUrl(logicalReference) {
  return defaultStore.resolveAssetUrl(logicalReference);
}

export function inspectActiveInteriorScatterAssetArchive(options = {}) {
  const store = createActiveInteriorScatterAssetStore(options);
  const archive = store.getArchive();
  return {
    schema: ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA,
    status: archive.status,
    staticOnly: true,
    runtimeClaim: false,
    hostZoneIds: [...ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS],
    recordCount: archive.records.length,
    modelCount: archive.models.length,
    textureFileCount: archive.textures.length,
    textureBindingCount: archive.textureBindings.length,
    uniqueDdsReferenceCount: new Set(
      archive.textureBindings.map((row) => row.ddsReference),
    ).size,
    generatedLandingPoints: 0,
    runtimeOpenResidualCount: archive.runtimeBoundaries.openCount,
    runtimeClosedResidualCount: archive.runtimeBoundaries.closedCount,
    manifestBytes: store.getManifestResponse().bytes,
  };
}
