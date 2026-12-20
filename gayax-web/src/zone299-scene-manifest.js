import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(MODULE_DIR, '..');

export const ZONE_299_SCENE_MANIFEST_SCHEMA =
  'gayax.import.zone299-scene.v1';
export const ZONE_299_SCENE_MANIFEST_SCHEMA_VERSION = 1;
export const ZONE_299_RUNTIME_METADATA_SCHEMA =
  'gayax.zone299-scene-runtime.v1';
export const ZONE_299_MANIFEST_PLACEMENT_SOURCE =
  'zone299-unified-scene-manifest';
export const ZONE_299_SOURCE_ELEVATION_POLICY = Object.freeze({
  anchorToTerrain: false,
  terrainAnchoringRecommended: false,
  elevationAuthoritative: true,
  collisionApplied: false,
  collisionAuthority: 'candidate-diagnostic-only',
});

export const ZONE_299_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});

export const ZONE_299_SOURCE_ZONE_SPECS = Object.freeze([
  Object.freeze({
    sourceZoneId: 200,
    name: '威灵山脉',
    bounds: Object.freeze({
      minX: -4000,
      minY: 5500,
      maxX: 1000,
      maxY: 10500,
      width: 5000,
      height: 5000,
    }),
    localRect: Object.freeze({
      x: 0,
      y: 4500,
      width: 5000,
      height: 5000,
    }),
  }),
  Object.freeze({
    sourceZoneId: 201,
    name: '戈兰蒂峡谷',
    bounds: Object.freeze({
      minX: 11000,
      minY: 8000,
      maxX: 16000,
      maxY: 13000,
      width: 5000,
      height: 5000,
    }),
    localRect: Object.freeze({
      x: 15000,
      y: 7000,
      width: 5000,
      height: 5000,
    }),
  }),
  Object.freeze({
    sourceZoneId: 202,
    name: '梅萨海岸',
    bounds: Object.freeze({
      minX: 11000,
      minY: 3000,
      maxX: 16000,
      maxY: 8000,
      width: 5000,
      height: 5000,
    }),
    localRect: Object.freeze({
      x: 15000,
      y: 2000,
      width: 5000,
      height: 5000,
    }),
  }),
  Object.freeze({
    sourceZoneId: 203,
    name: '格拉泰平野',
    bounds: Object.freeze({
      minX: 6000,
      minY: 1000,
      maxX: 11000,
      maxY: 6000,
      width: 5000,
      height: 5000,
    }),
    localRect: Object.freeze({
      x: 10000,
      y: 0,
      width: 5000,
      height: 5000,
    }),
  }),
  Object.freeze({
    sourceZoneId: 204,
    name: '阿尔凯高原',
    bounds: Object.freeze({
      minX: 1000,
      minY: 3000,
      maxX: 6000,
      maxY: 8000,
      width: 5000,
      height: 5000,
    }),
    localRect: Object.freeze({
      x: 5000,
      y: 2000,
      width: 5000,
      height: 5000,
    }),
  }),
]);

export const ZONE_299_SCENE_RECORD_COUNTS = Object.freeze({
  environmentRecords: 384,
  environmentBuildings: 367,
  environmentGroups: 17,
  environmentComponents: 292,
  environmentRawExceptions: 4,
  environmentUniqueAssets: 63,
  vegetationRecords: 1176,
  vegetationTrees: 1072,
  vegetationGrass: 104,
  scatterRecords: 2198,
  scatterObjects: 1556,
  scatterSpecials: 642,
  scatterNonzeroFlags: 25,
  travelPortals: 8,
  zoningPointRecords: 14,
  type6Bindings: 4,
  type6Records: 4,
  type10Records: 109,
  waterNifs: 5,
  spawnGroups: 3865,
  npcLinks: 13423,
  objectSpawns: 390,
  goodsRows: 264,
  uniqueMobs: 772,
});

export const ZONE_299_SCENE_MANIFEST_PATH = path.join(
  PROJECT_ROOT,
  'imports',
  'gayax-zone299-scene.json',
);

const HASH_PATTERN = /^[0-9a-f]{64}$/;
const RAW_HEX_PATTERN = /^(?:[0-9a-f]{2})+$/i;
const runtimeCache = new Map();

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function manifestError(code, message, { cause = null, details = {} } = {}) {
  const error = cause
    ? new Error(message, { cause })
    : new Error(message);
  error.code = code;
  error.details = details;
  return error;
}

function invalid(message, details = {}) {
  throw manifestError(
    'ZONE299_SCENE_MANIFEST_INVALID',
    `Zone 299 统一场景清单无效：${message}`,
    { details },
  );
}

export function isZone299SceneManifestMissingError(error) {
  return error?.code === 'ZONE299_SCENE_MANIFEST_MISSING';
}

function toPosix(value) {
  return String(value).replaceAll('\\', '/');
}

export function zone299SceneManifestDisplayPath(filePath) {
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

export function resolveZone299SceneManifestPath(manifestPath = null) {
  const configured = manifestPath
    ?? process.env.GAYAX_ZONE299_SCENE_MANIFEST_PATH
    ?? ZONE_299_SCENE_MANIFEST_PATH;
  if (typeof configured !== 'string' || configured.trim() === '') {
    throw manifestError(
      'ZONE299_SCENE_MANIFEST_PATH_INVALID',
      'Zone 299 统一场景清单路径为空',
    );
  }
  return path.resolve(configured);
}

function requireObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    invalid(`${label} 必须是对象`);
  }
  return value;
}

function requireArray(value, label, length = null) {
  if (!Array.isArray(value)) {
    invalid(`${label} 必须是数组`);
  }
  if (length !== null && value.length !== length) {
    invalid(`${label} 长度应为 ${length}，实际为 ${value.length}`);
  }
  return value;
}

function requireString(value, label, { pattern = null, nonEmpty = true } = {}) {
  if (typeof value !== 'string' || (nonEmpty && value.length === 0)) {
    invalid(`${label} 必须是非空字符串`);
  }
  if (pattern && !pattern.test(value)) {
    invalid(`${label} 格式无效：${value}`);
  }
  return value;
}

function requireFinite(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    invalid(`${label} 必须是有限数值`);
  }
  return value;
}

function requireInteger(value, label, { minimum = null, maximum = null } = {}) {
  if (!Number.isSafeInteger(value)) {
    invalid(`${label} 必须是安全整数`);
  }
  if (minimum !== null && value < minimum) {
    invalid(`${label} 不得小于 ${minimum}`);
  }
  if (maximum !== null && value > maximum) {
    invalid(`${label} 不得大于 ${maximum}`);
  }
  return value;
}

function requireExact(actual, expected, label) {
  if (actual !== expected) {
    invalid(`${label} 应为 ${String(expected)}，实际为 ${String(actual)}`);
  }
}

function requireHash(value, label) {
  return requireString(value, label, { pattern: HASH_PATTERN });
}

function requireBounds(value, expected, label) {
  requireObject(value, label);
  for (const key of ['minX', 'minY', 'maxX', 'maxY', 'width', 'height']) {
    requireExact(value[key], expected[key], `${label}.${key}`);
  }
}

function requireRect(value, expected, label) {
  requireObject(value, label);
  for (const key of ['x', 'y', 'width', 'height']) {
    requireExact(value[key], expected[key], `${label}.${key}`);
  }
}

function requireSourceProvenance(
  record,
  label,
  sourceZoneIds = new Set(ZONE_299_SOURCE_ZONE_SPECS.map((spec) => spec.sourceZoneId)),
) {
  requireObject(record, label);
  const sourceZoneId = requireInteger(
    record.sourceZoneId,
    `${label}.sourceZoneId`,
    { minimum: 200, maximum: 299 },
  );
  if (!sourceZoneIds.has(sourceZoneId)) {
    invalid(`${label}.sourceZoneId 不是 Zone 299 五原子区之一`);
  }
  const expectedSourceFile =
    `imports/gayax-client/map/tob/z${sourceZoneId}.tob`;
  requireExact(
    record.sourceFile,
    expectedSourceFile,
    `${label}.sourceFile`,
  );
  requireInteger(record.recordIndex, `${label}.recordIndex`, { minimum: 0 });
  return record;
}

function requireCoordinateNumbers(coordinate, label) {
  requireObject(coordinate, label);
  for (const key of [
    'clientWorldX',
    'clientWorldY',
    'elevation',
    'transformA',
    'transformB',
    'boundExtent',
  ]) {
    requireFinite(coordinate[key], `${label}.${key}`);
  }
}

function requireRecordPlacement(record, label) {
  requireExact(
    record.placementSource,
    ZONE_299_MANIFEST_PLACEMENT_SOURCE,
    `${label}.placementSource`,
  );
  const status = requireObject(record.placementStatus, `${label}.placementStatus`);
  requireExact(status.collisionApplied, false, `${label}.placementStatus.collisionApplied`);
  requireExact(status.anchorToTerrain, false, `${label}.placementStatus.anchorToTerrain`);
  requireExact(
    status.terrainAnchoringRecommended,
    false,
    `${label}.placementStatus.terrainAnchoringRecommended`,
  );
  requireExact(
    status.elevationAuthoritative,
    true,
    `${label}.placementStatus.elevationAuthoritative`,
  );
}

function requirePlacementPolicy(policy, label) {
  requireObject(policy, label);
  for (const [key, expected] of Object.entries(ZONE_299_SOURCE_ELEVATION_POLICY)) {
    requireExact(policy[key], expected, `${label}.${key}`);
  }
}

function validateInputs(manifest) {
  const roles = new Map();
  for (const [index, input] of requireArray(manifest.inputs, 'inputs', 2).entries()) {
    requireObject(input, `inputs[${index}]`);
    const role = requireString(input.role, `inputs[${index}].role`);
    if (roles.has(role)) invalid(`inputs 角色重复：${role}`);
    roles.set(role, input);
    requireString(input.path, `inputs[${index}].path`);
    requireInteger(input.bytes, `inputs[${index}].bytes`, { minimum: 1 });
    requireHash(input.sha256, `inputs[${index}].sha256`);
    requireString(input.schema, `inputs[${index}].schema`);
  }
  const authority = roles.get('authoritative-manifest');
  const inventory = roles.get('scene-inventory');
  if (!authority || !inventory) {
    invalid('inputs 必须同时包含 authoritative-manifest 与 scene-inventory');
  }
  requireExact(
    authority.schema,
    'gayax.forward.zone299-authoritative-manifest.v1',
    'inputs authoritative schema',
  );
  requireExact(
    inventory.schema,
    'gayax.forward.zone299-scene-inventory.v1',
    'inputs inventory schema',
  );
}

function validateZoneAndOwnership(manifest) {
  const zone = requireObject(manifest.zone, 'zone');
  requireExact(zone.id, 299, 'zone.id');
  requireExact(zone.label, '辽野之国', 'zone.label');
  requireBounds(zone.modernBounds, ZONE_299_BOUNDS, 'zone.modernBounds');
  requireBounds(zone.derivedUnionBounds, ZONE_299_BOUNDS, 'zone.derivedUnionBounds');
  const sourceZoneIds = requireArray(zone.sourceZoneIds, 'zone.sourceZoneIds', 5);
  const sourceZones = requireArray(zone.sourceZones, 'zone.sourceZones', 5);
  for (const [index, spec] of ZONE_299_SOURCE_ZONE_SPECS.entries()) {
    requireExact(sourceZoneIds[index], spec.sourceZoneId, `zone.sourceZoneIds[${index}]`);
    const sourceZone = requireObject(sourceZones[index], `zone.sourceZones[${index}]`);
    requireExact(sourceZone.sourceZoneId, spec.sourceZoneId, `zone.sourceZones[${index}].sourceZoneId`);
    requireExact(sourceZone.name, spec.name, `zone.sourceZones[${index}].name`);
    requireBounds(sourceZone.bounds, spec.bounds, `zone.sourceZones[${index}].bounds`);
    requireRect(sourceZone.localRect, spec.localRect, `zone.sourceZones[${index}].localRect`);
  }

  const ownership = requireObject(manifest.ownership, 'ownership');
  requireObject(ownership.authorityAndOwnership, 'ownership.authorityAndOwnership');
  requireObject(ownership.coverageAndAdjacency, 'ownership.coverageAndAdjacency');
  const zones = requireArray(ownership.zones, 'ownership.zones', 6);
  const ownershipById = new Map();
  for (const [index, candidate] of zones.entries()) {
    const ownedZone = requireObject(candidate, `ownership.zones[${index}]`);
    const zoneId = requireInteger(ownedZone.zoneId, `ownership.zones[${index}].zoneId`);
    if (ownershipById.has(zoneId)) invalid(`ownership.zones 重复 Zone ${zoneId}`);
    ownershipById.set(zoneId, ownedZone);
  }
  const expectedZoneIds = [...ZONE_299_SOURCE_ZONE_SPECS.map((spec) => spec.sourceZoneId), 299];
  requireExact(ownershipById.size, expectedZoneIds.length, 'ownership.zones 唯一数量');
  for (const spec of ZONE_299_SOURCE_ZONE_SPECS) {
    const ownedZone = ownershipById.get(spec.sourceZoneId);
    if (!ownedZone) invalid(`ownership.zones 缺少 Zone ${spec.sourceZoneId}`);
    requireExact(ownedZone.role, 'legacy-split-child', `ownership.zone${spec.sourceZoneId}.role`);
    requireExact(ownedZone.name, spec.name, `ownership.zone${spec.sourceZoneId}.name`);
    requireBounds(ownedZone.bounds, spec.bounds, `ownership.zone${spec.sourceZoneId}.bounds`);
    requireRect(ownedZone.localRect, spec.localRect, `ownership.zone${spec.sourceZoneId}.localRect`);
    const owner = requireObject(
      ownedZone.ownership?.owner,
      `ownership.zone${spec.sourceZoneId}.ownership.owner`,
    );
    requireExact(owner.hostZoneId, '299', `ownership.zone${spec.sourceZoneId}.owner.hostZoneId`);
    requireExact(owner.parentZoneId, '299', `ownership.zone${spec.sourceZoneId}.owner.parentZoneId`);
    requireExact(
      owner.independentPlayable,
      false,
      `ownership.zone${spec.sourceZoneId}.owner.independentPlayable`,
    );
    const mapLayer = requireObject(ownedZone.mapLayer, `ownership.zone${spec.sourceZoneId}.mapLayer`);
    requireExact(mapLayer.sourceZoneId, String(spec.sourceZoneId), `ownership.zone${spec.sourceZoneId}.mapLayer.sourceZoneId`);
    requireBounds(mapLayer.sourceBounds, spec.bounds, `ownership.zone${spec.sourceZoneId}.mapLayer.sourceBounds`);
    requireRect(mapLayer.localRect, spec.localRect, `ownership.zone${spec.sourceZoneId}.mapLayer.localRect`);
    requireExact(
      mapLayer.basePng?.path,
      `imports/gayax-client/map/base${spec.sourceZoneId}.png`,
      `ownership.zone${spec.sourceZoneId}.mapLayer.basePng.path`,
    );
    requireHash(mapLayer.basePng?.sha256, `ownership.zone${spec.sourceZoneId}.mapLayer.basePng.sha256`);
    requireExact(
      mapLayer.baseDds?.path,
      `imports/gayax-client/map/base${spec.sourceZoneId}.dds`,
      `ownership.zone${spec.sourceZoneId}.mapLayer.baseDds.path`,
    );
    requireHash(mapLayer.baseDds?.sha256, `ownership.zone${spec.sourceZoneId}.mapLayer.baseDds.sha256`);
    requireExact(
      mapLayer.tob?.file?.path,
      `imports/gayax-client/map/tob/z${spec.sourceZoneId}.tob`,
      `ownership.zone${spec.sourceZoneId}.mapLayer.tob.file.path`,
    );
    requireHash(mapLayer.tob?.file?.sha256, `ownership.zone${spec.sourceZoneId}.mapLayer.tob.file.sha256`);
    const detailZone = requireObject(ownedZone.detailZone, `ownership.zone${spec.sourceZoneId}.detailZone`);
    requireExact(
      detailZone.info?.path,
      `imports/gayax-client/detail/info/${spec.sourceZoneId}.txt`,
      `ownership.zone${spec.sourceZoneId}.detailZone.info.path`,
    );
    requireHash(detailZone.info?.sha256, `ownership.zone${spec.sourceZoneId}.detailZone.info.sha256`);
    requireExact(
      detailZone.layerArchive?.path,
      `imports/gayax-client/detail/layers/z${spec.sourceZoneId}.raw`,
      `ownership.zone${spec.sourceZoneId}.detailZone.layerArchive.path`,
    );
    requireHash(detailZone.layerArchive?.sha256, `ownership.zone${spec.sourceZoneId}.detailZone.layerArchive.sha256`);
    requireObject(ownedZone.rawTerrainSummary, `ownership.zone${spec.sourceZoneId}.rawTerrainSummary`);
    requireHash(
      ownedZone.rawTerrainSummary.sha256,
      `ownership.zone${spec.sourceZoneId}.rawTerrainSummary.sha256`,
    );
  }
  const parentZone = ownershipById.get(299);
  if (!parentZone) invalid('ownership.zones 缺少 Zone 299');
  requireExact(parentZone.role, 'active-parent', 'ownership.zone299.role');
  requireExact(parentZone.name, '辽野之国', 'ownership.zone299.name');
  requireBounds(parentZone.bounds, ZONE_299_BOUNDS, 'ownership.zone299.bounds');
  requireExact(parentZone.ownership?.owner?.independentPlayable, true, 'ownership.zone299.owner.independentPlayable');
  requireExact(parentZone.mapLayer, null, 'ownership.zone299.mapLayer');
  requireExact(parentZone.detailZone, null, 'ownership.zone299.detailZone');
  requireObject(ownership.clientSources, 'ownership.clientSources');
  requireObject(ownership.clientSources.zonesText, 'ownership.clientSources.zonesText');
  requireObject(ownership.clientSources.map, 'ownership.clientSources.map');
}

function validateAuthority(manifest) {
  const authority = requireObject(manifest.authority, 'authority');
  requireExact(
    authority.sourceSchema,
    'gayax.forward.zone299-authoritative-manifest.v1',
    'authority.sourceSchema',
  );
  requireExact(
    authority.sourceElevationPolicy,
    'tob-source-elevation-authoritative',
    'authority.sourceElevationPolicy',
  );
  requireExact(
    authority.collisionPolicy,
    'candidate-diagnostic-only',
    'authority.collisionPolicy',
  );
  requireExact(authority.staticOnly, true, 'authority.staticOnly');
  requireExact(authority.originalParityClaimed, false, 'authority.originalParityClaimed');
  const counts = requireObject(authority.counts, 'authority.counts');
  requireObject(counts.inBounds, 'authority.counts.inBounds');
  requireObject(counts.outOfBounds, 'authority.counts.outOfBounds');
  requireObject(counts.collision, 'authority.counts.collision');
  requireExact(counts.inBounds.total, ZONE_299_SCENE_RECORD_COUNTS.environmentRecords, 'authority.counts.inBounds.total');
  requireExact(counts.inBounds.directBuildings, ZONE_299_SCENE_RECORD_COUNTS.environmentBuildings, 'authority.counts.inBounds.directBuildings');
  requireExact(counts.inBounds.groupInstances, ZONE_299_SCENE_RECORD_COUNTS.environmentGroups, 'authority.counts.inBounds.groupInstances');
  requireExact(counts.inBounds.groupComponentRows, ZONE_299_SCENE_RECORD_COUNTS.environmentComponents, 'authority.counts.inBounds.groupComponentRows');
  requireExact(counts.inBounds.uniqueInstanceAssets, ZONE_299_SCENE_RECORD_COUNTS.environmentUniqueAssets, 'authority.counts.inBounds.uniqueInstanceAssets');
  requireExact(counts.outOfBounds.total, ZONE_299_SCENE_RECORD_COUNTS.environmentRawExceptions, 'authority.counts.outOfBounds.total');
  requireExact(counts.collision.uniqueTemplateCount, 63, 'authority.counts.collision.uniqueTemplateCount');
  requireExact(counts.collision.authority, 'candidate-diagnostic-only', 'authority.counts.collision.authority');
  requireExact(counts.collision.authoritativeBlockingApplied, false, 'authority.counts.collision.authoritativeBlockingApplied');
  requireArray(authority.subzoneAudit, 'authority.subzoneAudit', 5);
  requireArray(authority.gobSummary, 'authority.gobSummary', 8);
  requireObject(authority.gobComponentsSummary, 'authority.gobComponentsSummary');
  requireArray(authority.oldWebChainAudit, 'authority.oldWebChainAudit');
  requireObject(authority.grounding, 'authority.grounding');
  requireArray(authority.limitations, 'authority.limitations');
}

function validateEnvironment(manifest) {
  const environment = requireObject(manifest.environment, 'environment');
  requireExact(environment.schema, 'gayax.zone299.environment.v1', 'environment.schema');
  requirePlacementPolicy(environment.placementPolicy, 'environment.placementPolicy');
  const records = requireArray(
    environment.records,
    'environment.records',
    ZONE_299_SCENE_RECORD_COUNTS.environmentRecords,
  );
  const seenIds = new Set();
  let buildingCount = 0;
  let groupCount = 0;
  let componentCount = 0;
  const assetIds = new Set();
  for (const [index, record] of records.entries()) {
    const label = `environment.records[${index}]`;
    requireObject(record, label);
    requireString(record.instanceId, `${label}.instanceId`);
    if (seenIds.has(record.instanceId)) invalid(`${label}.instanceId 重复：${record.instanceId}`);
    seenIds.add(record.instanceId);
    requireSourceProvenance(record, label);
    requireString(record.kind, `${label}.kind`);
    requireString(record.assetId, `${label}.assetId`);
    assetIds.add(record.assetId);
    if (record.kind === 'building') buildingCount += 1;
    if (record.kind.startsWith('group')) groupCount += 1;
    requireObject(record.source, `${label}.source`);
    requireExact(record.source.file, record.sourceFile, `${label}.source.file`);
    requireInteger(record.source.recordIndex, `${label}.source.recordIndex`, { minimum: 0 });
    requireString(record.source.rawHex, `${label}.source.rawHex`, { pattern: RAW_HEX_PATTERN });
    requireInteger(record.source.type, `${label}.source.type`, { minimum: 0 });
    requireInteger(record.source.id, `${label}.source.id`, { minimum: 0 });
    requireInteger(record.source.flags, `${label}.source.flags`, { minimum: 0, maximum: 65535 });
    requireFinite(record.x, `${label}.x`);
    requireFinite(record.y, `${label}.y`);
    requireFinite(record.elevationWorld, `${label}.elevationWorld`);
    requireFinite(record.yawRadians, `${label}.yawRadians`);
    requireFinite(record.scale, `${label}.scale`);
    if (record.scale <= 0) invalid(`${label}.scale 必须大于 0`);
    requireObject(record.raw, `${label}.raw`);
    requireCoordinateNumbers(record.raw, `${label}.raw`);
    requireObject(record.rawClient, `${label}.rawClient`);
    for (const key of ['x', 'y', 'z', 'yaw', 'scale', 'boundExtent']) {
      requireFinite(record.rawClient[key], `${label}.rawClient.${key}`);
    }
    requireObject(record.coordinate, `${label}.coordinate`);
    requireObject(record.coordinate.modernLocal, `${label}.coordinate.modernLocal`);
    for (const key of ['x', 'y', 'z']) {
      requireFinite(record.coordinate.modernLocal[key], `${label}.coordinate.modernLocal.${key}`);
    }
    requireExact(record.coordinate.inModernBounds, true, `${label}.coordinate.inModernBounds`);
    if (Math.abs(record.x - record.coordinate.modernLocal.x) > 1e-5) {
      invalid(`${label}.x 与 coordinate.modernLocal.x 不一致`);
    }
    if (Math.abs(record.y - record.coordinate.modernLocal.y) > 1e-5) {
      invalid(`${label}.y 与 coordinate.modernLocal.y 不一致`);
    }
    if (Math.abs(record.elevationWorld - record.coordinate.modernLocal.z) > 1e-5) {
      invalid(`${label}.elevationWorld 与 coordinate.modernLocal.z 不一致`);
    }
    if (Math.abs(record.yawRadians - record.transform?.yawRadians) > 1e-5) {
      invalid(`${label}.yawRadians 与 transform.yawRadians 不一致`);
    }
    requireObject(record.transform, `${label}.transform`);
    requireExact(record.transform.anchorToTerrain, false, `${label}.transform.anchorToTerrain`);
    requireExact(record.transform.elevationAuthoritative, true, `${label}.transform.elevationAuthoritative`);
    requireExact(record.transform.collisionApplied, false, `${label}.transform.collisionApplied`);
    requireFinite(record.sourceScale, `${label}.sourceScale`);
    if (Math.abs(record.scale - record.sourceScale) > 1e-5) {
      invalid(`${label}.scale 与 sourceScale 不一致`);
    }
    requireExact(
      record.sourceScale,
      record.transform.sourceScale,
      `${label}.sourceScale`,
    );
    requireFinite(record.effectiveScale, `${label}.effectiveScale`);
    requireFinite(record.recommendedScale, `${label}.recommendedScale`);
    requireObject(record.collisionRoot, `${label}.collisionRoot`);
    requireExact(
      record.collisionRoot.authority,
      'candidate-diagnostic-only',
      `${label}.collisionRoot.authority`,
    );
    requireExact(
      record.collisionRoot.authoritativeBlockingApplied,
      false,
      `${label}.collisionRoot.authoritativeBlockingApplied`,
    );
    requireArray(record.components, `${label}.components`);
    componentCount += record.components.length;
    requireRecordPlacement(record, label);
  }
  requireExact(buildingCount, ZONE_299_SCENE_RECORD_COUNTS.environmentBuildings, 'environment building count');
  requireExact(groupCount, ZONE_299_SCENE_RECORD_COUNTS.environmentGroups, 'environment group count');
  requireExact(componentCount, ZONE_299_SCENE_RECORD_COUNTS.environmentComponents, 'environment component count');
  requireExact(assetIds.size, ZONE_299_SCENE_RECORD_COUNTS.environmentUniqueAssets, 'environment unique asset count');
  const exceptions = requireArray(
    environment.rawExceptions,
    'environment.rawExceptions',
    ZONE_299_SCENE_RECORD_COUNTS.environmentRawExceptions,
  );
  for (const [index, record] of exceptions.entries()) {
    const label = `environment.rawExceptions[${index}]`;
    requireObject(record, label);
    requireString(record.instanceId, `${label}.instanceId`);
    requireSourceProvenance(record, label);
    requireObject(record.source, `${label}.source`);
    requireExact(record.source.file, record.sourceFile, `${label}.source.file`);
    requireString(record.source.rawHex, `${label}.source.rawHex`, { pattern: RAW_HEX_PATTERN });
    requireExact(record.coordinate?.inModernBounds, false, `${label}.coordinate.inModernBounds`);
    requireRecordPlacement(record, label);
  }
  requireObject(environment.summary, 'environment.summary');
  requireExact(environment.summary.instanceCount, records.length, 'environment.summary.instanceCount');
  requireExact(
    environment.summary.outOfBoundsRecordCount,
    exceptions.length,
    'environment.summary.outOfBoundsRecordCount',
  );
}

function validateVegetation(manifest) {
  const vegetation = requireObject(manifest.vegetation, 'vegetation');
  requireExact(vegetation.schema, 'gayax.zone299.vegetation.v1', 'vegetation.schema');
  requirePlacementPolicy(vegetation.placementPolicy, 'vegetation.placementPolicy');
  const records = requireArray(
    vegetation.records,
    'vegetation.records',
    ZONE_299_SCENE_RECORD_COUNTS.vegetationRecords,
  );
  let treeCount = 0;
  let grassCount = 0;
  for (const [index, record] of records.entries()) {
    const label = `vegetation.records[${index}]`;
    requireSourceProvenance(record, label);
    requireString(record.instanceId, `${label}.instanceId`);
    requireString(record.assetId, `${label}.assetId`);
    if (record.kind === 'tree') treeCount += 1;
    else if (record.kind === 'grass') grassCount += 1;
    else invalid(`${label}.kind 必须为 tree 或 grass`);
    requireCoordinateNumbers(record.raw, `${label}.raw`);
    requireObject(record.coordinate, `${label}.coordinate`);
    requireFinite(record.coordinate.modernLocalX, `${label}.coordinate.modernLocalX`);
    requireFinite(record.coordinate.modernLocalY, `${label}.coordinate.modernLocalY`);
    requireFinite(record.coordinate.elevationWorld, `${label}.coordinate.elevationWorld`);
    requireFinite(record.x, `${label}.x`);
    requireFinite(record.y, `${label}.y`);
    requireFinite(record.elevationWorld, `${label}.elevationWorld`);
    requireFinite(record.yawRadians, `${label}.yawRadians`);
    requireFinite(record.scale, `${label}.scale`);
    requireFinite(record.derivedTransform?.yawRadians, `${label}.derivedTransform.yawRadians`);
    requireFinite(record.derivedTransform?.scale, `${label}.derivedTransform.scale`);
    requireRecordPlacement(record, label);
  }
  requireExact(treeCount, ZONE_299_SCENE_RECORD_COUNTS.vegetationTrees, 'vegetation tree count');
  requireExact(grassCount, ZONE_299_SCENE_RECORD_COUNTS.vegetationGrass, 'vegetation grass count');
  requireArray(vegetation.unresolvedRecords, 'vegetation.unresolvedRecords', 0);
  requireObject(vegetation.summary, 'vegetation.summary');
  requireExact(vegetation.summary.instanceCount, records.length, 'vegetation.summary.instanceCount');
}

function validateScatter(manifest) {
  const scatter = requireObject(manifest.scatter, 'scatter');
  requireExact(scatter.schema, 'gayax.zone299.scatter.v1', 'scatter.schema');
  requirePlacementPolicy(scatter.placementPolicy, 'scatter.placementPolicy');
  const records = requireArray(
    scatter.records,
    'scatter.records',
    ZONE_299_SCENE_RECORD_COUNTS.scatterRecords,
  );
  let objectCount = 0;
  let specialCount = 0;
  let nonzeroFlags = 0;
  for (const [index, record] of records.entries()) {
    const label = `scatter.records[${index}]`;
    requireSourceProvenance(record, label);
    requireString(record.instanceId, `${label}.instanceId`);
    requireString(record.assetId, `${label}.assetId`);
    if (record.kind === 'scatter-object') objectCount += 1;
    else if (record.kind === 'scatter-special') specialCount += 1;
    else invalid(`${label}.kind 无效`);
    requireInteger(record.flags, `${label}.flags`, { minimum: 0, maximum: 65535 });
    if (record.flags !== 0) nonzeroFlags += 1;
    requireCoordinateNumbers(record.raw, `${label}.raw`);
    requireObject(record.coordinate, `${label}.coordinate`);
    requireFinite(record.coordinate.modernLocalX, `${label}.coordinate.modernLocalX`);
    requireFinite(record.coordinate.modernLocalY, `${label}.coordinate.modernLocalY`);
    requireFinite(record.coordinate.elevationWorld, `${label}.coordinate.elevationWorld`);
    requireFinite(record.x, `${label}.x`);
    requireFinite(record.y, `${label}.y`);
    requireFinite(record.elevationWorld, `${label}.elevationWorld`);
    requireFinite(record.yawRadians, `${label}.yawRadians`);
    requireFinite(record.scale, `${label}.scale`);
    requireFinite(record.derivedTransform?.yawRadians, `${label}.derivedTransform.yawRadians`);
    requireFinite(record.derivedTransform?.scale, `${label}.derivedTransform.scale`);
    requireRecordPlacement(record, label);
  }
  requireExact(objectCount, ZONE_299_SCENE_RECORD_COUNTS.scatterObjects, 'scatter object count');
  requireExact(specialCount, ZONE_299_SCENE_RECORD_COUNTS.scatterSpecials, 'scatter special count');
  requireExact(nonzeroFlags, ZONE_299_SCENE_RECORD_COUNTS.scatterNonzeroFlags, 'scatter nonzero flag count');
  requireArray(scatter.unresolvedRecords, 'scatter.unresolvedRecords', 0);
  requireArray(scatter.outOfBoundsRecords, 'scatter.outOfBoundsRecords', 0);
  requireArray(scatter.failedAssetIds, 'scatter.failedAssetIds', 0);
  requireObject(scatter.summary, 'scatter.summary');
  requireExact(scatter.summary.instanceCount, records.length, 'scatter.summary.instanceCount');
}

function validateDiagnosticScenes(manifest) {
  const type6 = requireObject(manifest.type6, 'type6');
  requireExact(type6.schema, 'gayax.zone299.type6.v1', 'type6.schema');
  requireArray(type6.records, 'type6.records', ZONE_299_SCENE_RECORD_COUNTS.type6Records);
  for (const [index, record] of type6.records.entries()) {
    requireSourceProvenance(record, `type6.records[${index}]`);
    requireExact(record.renderable, false, `type6.records[${index}].renderable`);
  }
  const type10 = requireObject(manifest.type10, 'type10');
  requireExact(type10.schema, 'gayax.zone299.type10.v1', 'type10.schema');
  requireArray(type10.records, 'type10.records', ZONE_299_SCENE_RECORD_COUNTS.type10Records);
  for (const [index, record] of type10.records.entries()) {
    const label = `type10.records[${index}]`;
    requireString(record.sourceFile, `${label}.sourceFile`);
    requireInteger(record.recordIndex, `${label}.recordIndex`, { minimum: 0 });
    requireString(record.rawHex, `${label}.rawHex`, { pattern: RAW_HEX_PATTERN });
  }
}

function validateTravel(manifest) {
  const travel = requireObject(manifest.travel, 'travel');
  requireExact(travel.schema, 'gayax.zone299.travel.v1', 'travel.schema');
  const portals = requireArray(
    travel.portals,
    'travel.portals',
    ZONE_299_SCENE_RECORD_COUNTS.travelPortals,
  );
  for (const [index, portal] of portals.entries()) {
    const label = `travel.portals[${index}]`;
    requireInteger(portal.id, `${label}.id`, { minimum: 1 });
    requireInteger(portal.zoneId, `${label}.zoneId`, { minimum: 200, maximum: 204 });
    requireFinite(portal.x, `${label}.x`);
    requireFinite(portal.y, `${label}.y`);
    requireFinite(portal.z, `${label}.z`);
    requireFinite(portal.parentLocalX, `${label}.parentLocalX`);
    requireFinite(portal.parentLocalY, `${label}.parentLocalY`);
  }
  const bindings = requireArray(
    travel.type6PortalBindings,
    'travel.type6PortalBindings',
    ZONE_299_SCENE_RECORD_COUNTS.type6Bindings,
  );
  for (const [index, binding] of bindings.entries()) {
    requireSourceProvenance(binding, `travel.type6PortalBindings[${index}]`);
    requireExact(binding.renderable, false, `travel.type6PortalBindings[${index}].renderable`);
  }
  const zoningPoints = requireObject(travel.zoningPoints, 'travel.zoningPoints');
  const records = requireArray(
    zoningPoints.records,
    'travel.zoningPoints.records',
    ZONE_299_SCENE_RECORD_COUNTS.zoningPointRecords,
  );
  for (const [index, record] of records.entries()) {
    const label = `travel.zoningPoints.records[${index}]`;
    requireHash(record.sourceRecordSha256, `${label}.sourceRecordSha256`);
    requireInteger(record.ZoneID, `${label}.ZoneID`);
    requireInteger(record.ToZoneID, `${label}.ToZoneID`);
    requireExact(Number.isInteger(record.need_itemid), true, `${label}.need_itemid`);
    requireExact(Number.isInteger(record.need_itemtype), true, `${label}.need_itemtype`);
    requireExact(Number.isInteger(record.Priority), true, `${label}.Priority`);
  }
  requireObject(travel.portalAssets, 'travel.portalAssets');
  requireObject(travel.summary, 'travel.summary');
  requireExact(travel.summary.portalCount, portals.length, 'travel.summary.portalCount');
  requireExact(travel.summary.zoningPointRecordCount, records.length, 'travel.summary.zoningPointRecordCount');
  requireExact(travel.summary.type6BindingCount, bindings.length, 'travel.summary.type6BindingCount');
}

function validateWater(manifest) {
  const water = requireObject(manifest.water, 'water');
  requireExact(water.schema, 'gayax.zone299.water.v1', 'water.schema');
  const nifs = requireArray(water.nifs, 'water.nifs', ZONE_299_SCENE_RECORD_COUNTS.waterNifs);
  const expectedIds = ['w200', 'w201', 'w202', 'w203', 'w204'];
  for (const [index, nif] of nifs.entries()) {
    requireExact(nif.id, expectedIds[index], `water.nifs[${index}].id`);
    requireHash(nif.sha256, `water.nifs[${index}].sha256`);
    requireString(nif.scenePath, `water.nifs[${index}].scenePath`);
    requireHash(nif.sceneSha256, `water.nifs[${index}].sceneSha256`);
  }
  requireObject(water.summary, 'water.summary');
  requireExact(water.summary.totals?.nifCount, nifs.length, 'water.summary.totals.nifCount');
}

function validateSpawns(manifest) {
  const spawns = requireObject(manifest.spawns, 'spawns');
  requireExact(spawns.schema, 'gayax.zone299.spawns.v1', 'spawns.schema');
  requireObject(spawns.summary, 'spawns.summary');
  const groups = requireArray(
    spawns.groupIndex,
    'spawns.groupIndex',
    ZONE_299_SCENE_RECORD_COUNTS.spawnGroups,
  );
  const seenGroupIds = new Set();
  const mobIds = new Set();
  const typeCounts = new Map();
  let npcLinkCount = 0;
  let objectSpawnCount = 0;
  for (const [index, group] of groups.entries()) {
    const label = `spawns.groupIndex[${index}]`;
    requireInteger(group.groupId, `${label}.groupId`, { minimum: 1 });
    if (seenGroupIds.has(group.groupId)) invalid(`${label}.groupId 重复：${group.groupId}`);
    seenGroupIds.add(group.groupId);
    requireInteger(group.sourceZoneId, `${label}.sourceZoneId`, { minimum: 200, maximum: 204 });
    requireInteger(group.typeCode, `${label}.typeCode`, { minimum: 0 });
    requireString(group.typeLabel, `${label}.typeLabel`);
    typeCounts.set(group.typeLabel, (typeCounts.get(group.typeLabel) ?? 0) + 1);
    for (const key of ['x', 'y', 'z', 'localX', 'localY', 'radius', 'respawnSeconds']) {
      requireFinite(group[key], `${label}.${key}`);
    }
    const mobs = requireArray(group.mobs, `${label}.mobs`);
    requireInteger(group.npcLinkCount, `${label}.npcLinkCount`, { minimum: 0 });
    requireExact(group.npcLinkCount, mobs.length, `${label}.npcLinkCount`);
    npcLinkCount += mobs.length;
    for (const [mobIndex, mob] of mobs.entries()) {
      const mobLabel = `${label}.mobs[${mobIndex}]`;
      requireInteger(mob.npcSpawnId, `${mobLabel}.npcSpawnId`, { minimum: 1 });
      requireInteger(mob.spawnGroupId, `${mobLabel}.spawnGroupId`, { minimum: 1 });
      requireExact(mob.spawnGroupId, group.groupId, `${mobLabel}.spawnGroupId`);
      requireInteger(mob.mobId, `${mobLabel}.mobId`, { minimum: 1 });
      mobIds.add(mob.mobId);
      requireObject(mob.roles, `${mobLabel}.roles`);
    }
    requireInteger(group.objectSpawnCount, `${label}.objectSpawnCount`, { minimum: 0 });
    objectSpawnCount += group.objectSpawnCount;
    requireArray(group.objectSpawnIds, `${label}.objectSpawnIds`, group.objectSpawnCount);
  }
  requireExact(npcLinkCount, ZONE_299_SCENE_RECORD_COUNTS.npcLinks, 'spawns npc link total');
  requireExact(objectSpawnCount, ZONE_299_SCENE_RECORD_COUNTS.objectSpawns, 'spawns object spawn total');
  requireExact(mobIds.size, ZONE_299_SCENE_RECORD_COUNTS.uniqueMobs, 'spawns unique mob total');
  requireExact(typeCounts.get('SPAWN_NPC'), 3472, 'spawns SPAWN_NPC group count');
  requireExact(typeCounts.get('SPAWN_ITEM'), 6, 'spawns SPAWN_ITEM group count');
  requireExact(typeCounts.get('SPAWN_OBJECT'), 387, 'spawns SPAWN_OBJECT group count');
  requireArray(spawns.byZone, 'spawns.byZone', 6);
  requireArray(spawns.objectSpawns?.records, 'spawns.objectSpawns.records', ZONE_299_SCENE_RECORD_COUNTS.objectSpawns);
  requireArray(spawns.goods?.rows, 'spawns.goods.rows', ZONE_299_SCENE_RECORD_COUNTS.goodsRows);
  requireObject(spawns.npcSpawn, 'spawns.npcSpawn');
  requireObject(spawns.anomalies, 'spawns.anomalies');
  requireExact(spawns.summary.parentGroupCount, groups.length, 'spawns.summary.parentGroupCount');
  requireExact(spawns.summary.parentNpcLinkCount, npcLinkCount, 'spawns.summary.parentNpcLinkCount');
  requireExact(spawns.summary.objectSpawnCount, objectSpawnCount, 'spawns.summary.objectSpawnCount');
  requireExact(spawns.summary.uniqueMobCount, mobIds.size, 'spawns.summary.uniqueMobCount');
}

function validateRuntimeIndex(manifest) {
  const index = requireObject(manifest.runtimeIndex, 'runtimeIndex');
  requireExact(index.zoneId, 299, 'runtimeIndex.zoneId');
  requireBounds(index.bounds, ZONE_299_BOUNDS, 'runtimeIndex.bounds');
  const sourceZones = requireArray(index.sourceZones, 'runtimeIndex.sourceZones', 5);
  for (const [position, spec] of ZONE_299_SOURCE_ZONE_SPECS.entries()) {
    const entry = requireObject(sourceZones[position], `runtimeIndex.sourceZones[${position}]`);
    requireExact(entry.sourceZoneId, spec.sourceZoneId, `runtimeIndex.sourceZones[${position}].sourceZoneId`);
    requireBounds(entry.bounds, spec.bounds, `runtimeIndex.sourceZones[${position}].bounds`);
    requireRect(entry.localRect, spec.localRect, `runtimeIndex.sourceZones[${position}].localRect`);
  }
  const counts = requireObject(index.counts, 'runtimeIndex.counts');
  const expectedCounts = {
    environmentRecords: ZONE_299_SCENE_RECORD_COUNTS.environmentRecords,
    vegetationRecords: ZONE_299_SCENE_RECORD_COUNTS.vegetationRecords,
    scatterRecords: ZONE_299_SCENE_RECORD_COUNTS.scatterRecords,
    travelPortals: ZONE_299_SCENE_RECORD_COUNTS.travelPortals,
    zoningPointRecords: ZONE_299_SCENE_RECORD_COUNTS.zoningPointRecords,
    type6Bindings: ZONE_299_SCENE_RECORD_COUNTS.type6Bindings,
    type6Records: ZONE_299_SCENE_RECORD_COUNTS.type6Records,
    type10Records: ZONE_299_SCENE_RECORD_COUNTS.type10Records,
    waterNifs: ZONE_299_SCENE_RECORD_COUNTS.waterNifs,
    spawnGroups: ZONE_299_SCENE_RECORD_COUNTS.spawnGroups,
    npcLinks: ZONE_299_SCENE_RECORD_COUNTS.npcLinks,
    objectSpawns: ZONE_299_SCENE_RECORD_COUNTS.objectSpawns,
    goodsRows: ZONE_299_SCENE_RECORD_COUNTS.goodsRows,
    uniqueMobs: ZONE_299_SCENE_RECORD_COUNTS.uniqueMobs,
  };
  for (const [key, expected] of Object.entries(expectedCounts)) {
    requireExact(counts[key], expected, `runtimeIndex.counts.${key}`);
  }
  const hashes = requireObject(index.recordHashes, 'runtimeIndex.recordHashes');
  const hashChecks = [
    ['environmentRecords', manifest.environment.records],
    ['vegetationRecords', manifest.vegetation.records],
    ['scatterRecords', manifest.scatter.records],
    ['spawnGroupIndex', manifest.spawns.groupIndex],
  ];
  for (const [key, value] of hashChecks) {
    const expectedHash = requireHash(hashes[key], `runtimeIndex.recordHashes.${key}`);
    const actualHash = sha256(JSON.stringify(value));
    if (actualHash !== expectedHash) {
      invalid(`runtimeIndex.recordHashes.${key} 与记录内容不一致`);
    }
  }
}

export function validateZone299SceneManifest(manifest) {
  requireObject(manifest, 'manifest');
  requireExact(manifest.schema, ZONE_299_SCENE_MANIFEST_SCHEMA, 'schema');
  requireExact(
    manifest.schemaVersion,
    ZONE_299_SCENE_MANIFEST_SCHEMA_VERSION,
    'schemaVersion',
  );
  requireString(manifest.generatedAt, 'generatedAt');
  requireString(manifest.status, 'status');
  validateInputs(manifest);
  validateZoneAndOwnership(manifest);
  validateAuthority(manifest);
  validateEnvironment(manifest);
  validateVegetation(manifest);
  validateScatter(manifest);
  validateDiagnosticScenes(manifest);
  validateTravel(manifest);
  validateWater(manifest);
  validateSpawns(manifest);
  validateRuntimeIndex(manifest);
  return manifest;
}

function readManifestFile(filePath) {
  const displayPath = zone299SceneManifestDisplayPath(filePath);
  let stat;
  try {
    stat = fs.statSync(filePath, { bigint: true });
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') {
      throw manifestError(
        'ZONE299_SCENE_MANIFEST_MISSING',
        `找不到 Zone 299 统一场景清单：${displayPath}`,
        { cause: error, details: { filePath, displayPath } },
      );
    }
    throw manifestError(
      'ZONE299_SCENE_MANIFEST_READ_FAILED',
      `无法读取 Zone 299 统一场景清单：${displayPath}`,
      { cause: error, details: { filePath, displayPath } },
    );
  }
  if (!stat.isFile()) {
    throw manifestError(
      'ZONE299_SCENE_MANIFEST_READ_FAILED',
      `Zone 299 统一场景清单不是普通文件：${displayPath}`,
      { details: { filePath, displayPath } },
    );
  }
  let buffer;
  try {
    buffer = fs.readFileSync(filePath);
  } catch (error) {
    throw manifestError(
      'ZONE299_SCENE_MANIFEST_READ_FAILED',
      `无法读取 Zone 299 统一场景清单：${displayPath}`,
      { cause: error, details: { filePath, displayPath } },
    );
  }
  let manifest;
  try {
    manifest = JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw manifestError(
      'ZONE299_SCENE_MANIFEST_INVALID_JSON',
      `Zone 299 统一场景清单 JSON 解析失败：${displayPath}`,
      { cause: error, details: { filePath, displayPath } },
    );
  }
  validateZone299SceneManifest(manifest);
  return {
    manifest,
    filePath,
    displayPath,
    manifestSha256: sha256(buffer),
    bytes: buffer.length,
    signature: `${stat.size}:${stat.mtimeNs}`,
  };
}

export function readZone299SceneManifest({ manifestPath = null } = {}) {
  const filePath = resolveZone299SceneManifestPath(manifestPath);
  return readManifestFile(filePath);
}

function runtimeSourceZones(manifest, includeRecordCount) {
  const zonesById = new Map(
    manifest.ownership.zones.map((zone) => [Number(zone.zoneId), zone]),
  );
  return ZONE_299_SOURCE_ZONE_SPECS.map((spec) => {
    const zone = zonesById.get(spec.sourceZoneId);
    const entry = {
      sourceZoneId: spec.sourceZoneId,
      sourceFile: zone.mapLayer.tob.file.path,
      bounds: { ...spec.bounds },
    };
    if (includeRecordCount) {
      entry.recordCount = zone.rawTob.rawRecordCount;
    }
    return entry;
  });
}

function runtimeScenePlacementStatus(layer) {
  return {
    source: ZONE_299_MANIFEST_PLACEMENT_SOURCE,
    authority: ZONE_299_SCENE_MANIFEST_SCHEMA,
    assetOrigin: layer === 'environment'
      ? 'client-tob-gob-tobjects-original'
      : layer === 'vegetation'
        ? 'client-tob-vegetation-original'
        : 'client-tob-type3-type4-original',
    originalLayoutRecovered: true,
    collisionApplied: false,
    collisionAuthority: 'candidate-diagnostic-only',
    anchorToTerrain: false,
    terrainAnchoringRecommended: false,
    elevationAuthoritative: true,
    rotationAuthoritative: true,
    sourceElevationAuthoritative: true,
  };
}

function runtimeRecordPlacementStatus() {
  return {
    collisionApplied: false,
    anchorToTerrain: false,
    terrainAnchoringRecommended: false,
    elevationAuthoritative: true,
    source: 'client-tob-source-elevation',
    placementSource: ZONE_299_MANIFEST_PLACEMENT_SOURCE,
  };
}

function runtimeEnvironmentRecord(record) {
  return {
    instanceId: record.instanceId,
    kind: record.kind,
    assetId: record.assetId,
    assetClass: record.assetClass,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    id: record.id,
    flags: record.flags,
    flagsLowByte: record.flagsLowByte,
    flagsHighBitSet: record.flagsHighBitSet,
    flagsStatus: record.flagsStatus,
    rotationBranchStatus: record.rotationBranchStatus,
    rotationBranch: { ...record.rotationBranch },
    status: record.status,
    referenceStatus: record.referenceStatus,
    x: record.x,
    y: record.y,
    elevationWorld: record.elevationWorld,
    yawRadians: record.yawRadians,
    scale: record.scale,
    sourceScale: record.sourceScale,
    effectiveScale: record.effectiveScale,
    recommendedScale: record.recommendedScale,
    footprintRadiusWorld: record.footprintRadiusWorld,
    footprintRadiusSource: record.footprintRadiusSource,
    componentCount: record.componentCount,
    groupAssetId: record.groupAssetId,
    modelAssetId: record.modelAssetId,
    raw: { ...record.raw },
    rawClient: { ...record.rawClient },
    source: {
      file: record.source.file,
      recordIndex: record.source.recordIndex,
      type: record.source.type,
      typeLabel: record.source.typeLabel,
      id: record.source.id,
      flags: record.source.flags,
      rawHex: record.source.rawHex,
      table: record.source.table ? { ...record.source.table } : null,
    },
    coordinate: {
      serverWorld: { ...record.coordinate.serverWorld },
      sourceLocal: { ...record.coordinate.sourceLocal },
      modernLocal: { ...record.coordinate.modernLocal },
      inSourceBounds: record.coordinate.inSourceBounds,
      inModernBounds: record.coordinate.inModernBounds,
    },
    transform: {
      yawRadians: record.transform.yawRadians,
      sourceScale: record.transform.sourceScale,
      effectiveScale: record.transform.effectiveScale,
      recommendedScale: record.transform.recommendedScale,
      pivotPolicy: record.transform.pivotPolicy,
      anchorToTerrain: false,
      elevationAuthoritative: true,
      collisionApplied: false,
    },
    placementSource: record.placementSource,
    placementStatus: { ...record.placementStatus },
  };
}

function runtimeVegetationRecord(record) {
  return {
    instanceId: record.instanceId,
    kind: record.kind,
    assetId: record.assetId,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    sourceType: record.sourceType,
    sourceId: record.sourceId,
    type: record.type,
    id: record.id,
    flags: record.flags,
    flagsStatus: record.flagsStatus,
    status: record.status,
    referenceStatus: record.referenceStatus,
    x: record.x,
    y: record.y,
    elevationWorld: record.elevationWorld,
    yawRadians: record.yawRadians,
    scale: record.scale,
    footprintRadiusWorld: record.footprintRadiusWorld,
    footprintRadiusSource: record.footprintRadiusSource,
    sourceBoundExtentClient: record.sourceBoundExtentClient,
    boundExtentSemantics: record.boundExtentSemantics,
    modelAssetId: record.modelAssetId,
    coordinate: {
      ...record.coordinate,
    },
    derivedTransform: {
      ...record.derivedTransform,
    },
    conversion: record.conversion ? { ...record.conversion } : null,
    raw: { ...record.raw },
    sourceRaw: { ...record.sourceRaw },
    placementSource: record.placementSource,
    placementStatus: { ...record.placementStatus },
  };
}

function runtimeScatterRecord(record) {
  return {
    instanceId: record.instanceId,
    kind: record.kind,
    assetId: record.assetId,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    typeLabel: record.typeLabel,
    id: record.id,
    flags: record.flags,
    flagsLowByte: record.flagsLowByte,
    flagsHighBitSet: record.flagsHighBitSet,
    flagsStatus: record.flagsStatus,
    rotationBranchStatus: record.rotationBranchStatus,
    rotationBranch: { ...record.rotationBranch },
    status: record.status,
    inModernBounds: record.inModernBounds,
    referenceStatus: record.referenceStatus,
    x: record.x,
    y: record.y,
    elevationWorld: record.elevationWorld,
    yawRadians: record.yawRadians,
    scale: record.scale,
    footprintRadiusWorld: record.footprintRadiusWorld,
    footprintRadiusSource: record.footprintRadiusSource,
    sourceBoundExtentClient: record.sourceBoundExtentClient,
    boundExtentStatus: record.boundExtentStatus,
    modelAssetId: record.modelAssetId,
    coordinate: {
      ...record.coordinate,
    },
    derivedTransform: {
      ...record.derivedTransform,
    },
    raw: { ...record.raw },
    placementSource: record.placementSource,
    placementStatus: { ...record.placementStatus },
  };
}

function runtimeEnvironmentScene(manifest) {
  const records = manifest.environment.records.map(runtimeEnvironmentRecord);
  const buildingInstanceCount = records.filter(
    (record) => record.kind === 'building',
  ).length;
  const groupInstanceCount = records.filter(
    (record) => record.kind.startsWith('group'),
  ).length;
  return {
    schema: 1,
    zoneId: 299,
    label: manifest.zone.label,
    bounds: { ...manifest.zone.modernBounds },
    sourceZoneIds: [...manifest.zone.sourceZoneIds],
    sourceZones: runtimeSourceZones(manifest, true),
    source: 'client-tob-gob-tobjects-original-layout',
    manifestAuthority: ZONE_299_SCENE_MANIFEST_SCHEMA,
    placementSource: ZONE_299_MANIFEST_PLACEMENT_SOURCE,
    placementStatus: runtimeScenePlacementStatus('environment'),
    coordinateSystem: { ...manifest.environment.coordinateSystem },
    summary: {
      instanceCount: records.length,
      buildingInstanceCount,
      groupInstanceCount,
      componentCount: records.reduce(
        (total, record) => total + record.componentCount,
        0,
      ),
      uniqueAssetCount: new Set(records.map((record) => record.assetId)).size,
      sourceZoneCount: manifest.zone.sourceZoneIds.length,
      outOfBoundsRecordCount: manifest.environment.rawExceptions.length,
    },
    records,
  };
}

function runtimeVegetationScene(manifest) {
  const records = manifest.vegetation.records.map(runtimeVegetationRecord);
  const unresolvedRecords = manifest.vegetation.unresolvedRecords.map(
    runtimeVegetationRecord,
  );
  return {
    schema: 1,
    zoneId: 299,
    label: manifest.zone.label,
    bounds: { ...manifest.zone.modernBounds },
    sourceZoneIds: [...manifest.zone.sourceZoneIds],
    sourceZones: runtimeSourceZones(manifest, false),
    source: 'client-tob-vegetation-original-layout',
    manifestAuthority: ZONE_299_SCENE_MANIFEST_SCHEMA,
    placementSource: ZONE_299_MANIFEST_PLACEMENT_SOURCE,
    useRealTree: false,
    placementStatus: runtimeScenePlacementStatus('vegetation'),
    coordinateSystem: { ...manifest.vegetation.coordinateSystem },
    summary: {
      instanceCount: records.length,
      treeInstanceCount: records.filter((record) => record.kind === 'tree').length,
      grassInstanceCount: records.filter((record) => record.kind === 'grass').length,
      type7MatchedCount: records.filter(
        (record) => record.conversion?.mapped === true,
      ).length,
      type7FallbackCount: records.filter(
        (record) => record.conversion?.fallback === true,
      ).length,
      uniqueAssetCount: new Set(records.map((record) => record.assetId)).size,
      sourceZoneCount: manifest.zone.sourceZoneIds.length,
      unresolvedRecordCount: unresolvedRecords.length,
    },
    unresolvedRecords,
    records,
  };
}

function runtimeScatterScene(manifest) {
  const records = manifest.scatter.records.map(runtimeScatterRecord);
  const unresolvedRecords = manifest.scatter.unresolvedRecords.map(
    runtimeScatterRecord,
  );
  const outOfBoundsRecords = manifest.scatter.outOfBoundsRecords.map(
    runtimeScatterRecord,
  );
  const failedAssetIds = [...manifest.scatter.failedAssetIds].sort();
  const failedAssetIdSet = new Set(failedAssetIds);
  const failedMeshInstanceCount = records.filter(
    (record) => failedAssetIdSet.has(record.assetId),
  ).length;
  return {
    schema: 1,
    sceneKind: 'scatter',
    zoneId: 299,
    label: manifest.zone.label,
    bounds: { ...manifest.zone.modernBounds },
    sourceZoneIds: [...manifest.zone.sourceZoneIds],
    sourceZones: runtimeSourceZones(manifest, true),
    source: 'client-tob-type3-type4-original-layout',
    manifestAuthority: ZONE_299_SCENE_MANIFEST_SCHEMA,
    placementSource: ZONE_299_MANIFEST_PLACEMENT_SOURCE,
    placementStatus: runtimeScenePlacementStatus('scatter'),
    coordinateSystem: { ...manifest.scatter.coordinateSystem },
    boundaries: { ...manifest.scatter.boundaries },
    summary: {
      instanceCount: records.length,
      objectInstanceCount: records.filter(
        (record) => record.kind === 'scatter-object',
      ).length,
      specialInstanceCount: records.filter(
        (record) => record.kind === 'scatter-special',
      ).length,
      uniqueAssetCount: new Set(records.map((record) => record.assetId)).size,
      sourceZoneCount: manifest.zone.sourceZoneIds.length,
      outOfBoundsRecordCount: outOfBoundsRecords.length,
      unresolvedRecordCount: unresolvedRecords.length,
      nonzeroFlagRecordCount: records.filter((record) => record.flags !== 0).length,
      rotationBranchDecodedCount:
        records.length + unresolvedRecords.length + outOfBoundsRecords.length,
      rotationBranchUnresolvedCount: 0,
      failedMeshAssetCount: failedAssetIds.length,
      failedMeshInstanceCount,
      drawableInstanceCount: records.length - failedMeshInstanceCount,
    },
    failedAssetIds,
    records,
    unresolvedRecords,
    outOfBoundsRecords,
  };
}

function buildRuntimeMetadata(manifest, filePath, manifestSha256) {
  return {
    schema: ZONE_299_RUNTIME_METADATA_SCHEMA,
    status: 'manifest-active',
    authority: ZONE_299_SCENE_MANIFEST_SCHEMA,
    fallbackUsed: false,
    fallbackReason: null,
    errorCode: null,
    manifestPath: zone299SceneManifestDisplayPath(filePath),
    manifestSha256,
    zoneId: 299,
    bounds: { ...manifest.runtimeIndex.bounds },
    sourceZoneIds: [...manifest.zone.sourceZoneIds],
    sourceZones: manifest.runtimeIndex.sourceZones.map((zone) => ({
      sourceZoneId: zone.sourceZoneId,
      bounds: { ...zone.bounds },
      localRect: { ...zone.localRect },
    })),
    counts: { ...manifest.runtimeIndex.counts },
    recordHashes: { ...manifest.runtimeIndex.recordHashes },
    placementPolicy: { ...ZONE_299_SOURCE_ELEVATION_POLICY },
    sourceElevationAuthoritative: true,
    rotationAuthoritative: true,
  };
}

function projectRuntimeScenes(manifest, filePath, manifestSha256) {
  return {
    environmentScene: runtimeEnvironmentScene(manifest),
    vegetationScene: runtimeVegetationScene(manifest),
    scatterScene: runtimeScatterScene(manifest),
    runtimeMetadata: buildRuntimeMetadata(manifest, filePath, manifestSha256),
  };
}

export function loadZone299RuntimeScenes({ manifestPath = null } = {}) {
  const filePath = resolveZone299SceneManifestPath(manifestPath);
  let stat;
  try {
    stat = fs.statSync(filePath, { bigint: true });
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') {
      const displayPath = zone299SceneManifestDisplayPath(filePath);
      throw manifestError(
        'ZONE299_SCENE_MANIFEST_MISSING',
        `找不到 Zone 299 统一场景清单：${displayPath}`,
        { cause: error, details: { filePath, displayPath } },
      );
    }
    throw manifestError(
      'ZONE299_SCENE_MANIFEST_READ_FAILED',
      '无法读取 Zone 299 统一场景清单',
      { cause: error, details: { filePath } },
    );
  }
  const signature = `${stat.size}:${stat.mtimeNs}`;
  const cached = runtimeCache.get(filePath);
  if (cached?.signature === signature) return cached.value;
  const loaded = readManifestFile(filePath);
  const value = {
    ...projectRuntimeScenes(
      loaded.manifest,
      loaded.filePath,
      loaded.manifestSha256,
    ),
    manifest: loaded.manifest,
    manifestPath: loaded.filePath,
    manifestDisplayPath: loaded.displayPath,
    manifestSha256: loaded.manifestSha256,
    manifestBytes: loaded.bytes,
  };
  runtimeCache.set(filePath, { signature, value });
  return value;
}

export function clearZone299SceneManifestCache() {
  runtimeCache.clear();
}
