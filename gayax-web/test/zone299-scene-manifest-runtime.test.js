import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';

import {
  getEnvironmentSceneLayout,
  getScatterSceneLayout,
  getVegetationSceneLayout,
} from '../src/environment-assets.js';
import {
  WORLDS,
  publicWorld,
  worldSummary,
} from '../src/worlds.js';
import {
  ZONE_299_MANIFEST_PLACEMENT_SOURCE,
  ZONE_299_RUNTIME_METADATA_SCHEMA,
  ZONE_299_SCENE_MANIFEST_SCHEMA,
  loadZone299RuntimeScenes,
  readZone299SceneManifest,
} from '../src/zone299-scene-manifest.js';

const SOURCE_ZONE_IDS = Object.freeze([200, 201, 202, 203, 204]);
const SOURCE_ZONE_RECORD_COUNTS = Object.freeze({
  environment: Object.freeze({
    200: 22,
    201: 105,
    202: 104,
    203: 54,
    204: 99,
  }),
  vegetation: Object.freeze({
    200: 141,
    201: 251,
    202: 115,
    203: 136,
    204: 533,
  }),
  scatter: Object.freeze({
    200: 133,
    201: 605,
    202: 367,
    203: 422,
    204: 671,
  }),
});

function jsonSha256(value) {
  return createHash('sha256')
    .update(JSON.stringify(value))
    .digest('hex');
}

function countBySourceZone(records) {
  const counts = Object.fromEntries(
    SOURCE_ZONE_IDS.map((zoneId) => [zoneId, 0]),
  );
  for (const record of records) {
    assert.ok(
      Object.hasOwn(counts, record.sourceZoneId),
      `unexpected source zone ${record.sourceZoneId}`,
    );
    counts[record.sourceZoneId] += 1;
  }
  return counts;
}

function assertRuntimeProjection({
  layer,
  scene,
  legacyScene,
  manifestRecords,
  expectedSourceZoneCounts,
}) {
  assert.notEqual(scene, legacyScene, `${layer} must not expose the legacy getter object`);
  assert.equal(scene.manifestAuthority, ZONE_299_SCENE_MANIFEST_SCHEMA);
  assert.equal(scene.placementSource, ZONE_299_MANIFEST_PLACEMENT_SOURCE);
  assert.equal(scene.zoneId, 299);
  assert.deepEqual(scene.sourceZoneIds, SOURCE_ZONE_IDS);
  assert.deepEqual(countBySourceZone(scene.records), expectedSourceZoneCounts);
  assert.equal(scene.records.length, manifestRecords.length);
  assert.equal(scene.placementStatus.originalLayoutRecovered, true);
  assert.equal(scene.placementStatus.anchorToTerrain, false);
  assert.equal(scene.placementStatus.terrainAnchoringRecommended, false);
  assert.equal(scene.placementStatus.sourceElevationAuthoritative, true);
  assert.equal(scene.placementStatus.elevationAuthoritative, true);
  assert.equal(scene.placementStatus.collisionApplied, false);
  assert.equal(scene.summary.sourceZoneCount, SOURCE_ZONE_IDS.length);
  assert.equal(
    Object.hasOwn(legacyScene.records[0], 'placementSource'),
    false,
    `${layer} legacy records must remain untouched`,
  );

  const seenInstanceIds = new Set();
  for (const [index, record] of scene.records.entries()) {
    const source = manifestRecords[index];
    assert.equal(record.instanceId, source.instanceId);
    assert.equal(seenInstanceIds.has(record.instanceId), false);
    seenInstanceIds.add(record.instanceId);
    assert.equal(record.sourceZoneId, source.sourceZoneId);
    assert.equal(
      record.sourceFile,
      `imports/gayax-client/map/tob/z${source.sourceZoneId}.tob`,
    );
    assert.equal(record.recordIndex, source.recordIndex);
    assert.equal(record.type, source.type);
    assert.equal(record.id, source.id);
    assert.equal(record.flags, source.flags);
    assert.equal(record.assetId, source.assetId);
    assert.equal(record.x, source.x);
    assert.equal(record.y, source.y);
    assert.equal(record.elevationWorld, source.elevationWorld);
    assert.equal(record.yawRadians, source.yawRadians);
    assert.equal(record.scale, source.scale);
    assert.equal(record.placementSource, ZONE_299_MANIFEST_PLACEMENT_SOURCE);
    assert.deepEqual(record.placementStatus, source.placementStatus);
    assert.equal(record.placementStatus.anchorToTerrain, false);
    assert.equal(record.placementStatus.elevationAuthoritative, true);
    assert.equal(record.placementStatus.collisionApplied, false);
  }
}

test('Zone 299 运行时三类场景逐条投影统一 manifest，不沿用旧 getter 对象', () => {
  const { manifest } = readZone299SceneManifest();
  const runtime = loadZone299RuntimeScenes();
  const world = WORLDS.get('299');

  assert.equal(world.zone299ManifestFallbackUsed, false);
  assert.equal(runtime.runtimeMetadata.status, 'manifest-active');
  assert.equal(runtime.runtimeMetadata.fallbackUsed, false);
  assert.equal(runtime.runtimeMetadata.manifestSha256, runtime.manifestSha256);

  assertRuntimeProjection({
    layer: 'environment',
    scene: world.environmentScene,
    legacyScene: getEnvironmentSceneLayout('299'),
    manifestRecords: manifest.environment.records,
    expectedSourceZoneCounts: SOURCE_ZONE_RECORD_COUNTS.environment,
  });
  for (const [index, record] of world.environmentScene.records.entries()) {
    const source = manifest.environment.records[index];
    assert.equal(record.kind, source.kind);
    assert.equal(record.componentCount, source.componentCount);
    assert.equal(record.groupAssetId, source.groupAssetId);
    assert.equal(record.modelAssetId, source.modelAssetId);
    assert.deepEqual(record.raw, source.raw);
    assert.deepEqual(record.rawClient, source.rawClient);
    assert.deepEqual(record.source, source.source);
    const {
      modernBounds: _manifestSceneBounds,
      ...runtimeCoordinateProjection
    } = source.coordinate;
    assert.deepEqual(record.coordinate, runtimeCoordinateProjection);
    assert.equal(record.transform.anchorToTerrain, false);
    assert.equal(record.transform.elevationAuthoritative, true);
    assert.equal(record.transform.collisionApplied, false);
    assert.match(record.source.rawHex, /^[0-9a-f]+$/i);
  }

  assertRuntimeProjection({
    layer: 'vegetation',
    scene: world.vegetationScene,
    legacyScene: getVegetationSceneLayout('299'),
    manifestRecords: manifest.vegetation.records,
    expectedSourceZoneCounts: SOURCE_ZONE_RECORD_COUNTS.vegetation,
  });
  for (const [index, record] of world.vegetationScene.records.entries()) {
    const source = manifest.vegetation.records[index];
    assert.equal(record.kind, source.kind);
    assert.equal(record.modelAssetId, source.modelAssetId);
    assert.deepEqual(record.raw, source.raw);
    assert.deepEqual(record.sourceRaw, source.sourceRaw);
    assert.deepEqual(record.coordinate, source.coordinate);
    assert.deepEqual(record.derivedTransform, source.derivedTransform);
  }

  assertRuntimeProjection({
    layer: 'scatter',
    scene: world.scatterScene,
    legacyScene: getScatterSceneLayout('299'),
    manifestRecords: manifest.scatter.records,
    expectedSourceZoneCounts: SOURCE_ZONE_RECORD_COUNTS.scatter,
  });
  for (const [index, record] of world.scatterScene.records.entries()) {
    const source = manifest.scatter.records[index];
    assert.equal(record.kind, source.kind);
    assert.equal(record.typeLabel, source.typeLabel);
    assert.equal(record.modelAssetId, source.modelAssetId);
    assert.equal(record.rotationBranchStatus, 'decoded');
    assert.deepEqual(record.rotationBranch, source.rotationBranch);
    assert.deepEqual(record.raw, source.raw);
    assert.deepEqual(record.coordinate, source.coordinate);
    assert.deepEqual(record.derivedTransform, source.derivedTransform);
  }
});

test('Zone 299 世界元数据与公开响应绑定同一 manifest 哈希和完整计数', () => {
  const { manifest, manifestSha256 } = readZone299SceneManifest();
  const runtime = loadZone299RuntimeScenes();
  const world = WORLDS.get('299');
  const metadata = world.zone299SceneManifest;
  const payload = publicWorld(world);
  const summary = worldSummary(world);

  assert.equal(metadata.schema, ZONE_299_RUNTIME_METADATA_SCHEMA);
  assert.equal(metadata.status, 'manifest-active');
  assert.equal(metadata.authority, ZONE_299_SCENE_MANIFEST_SCHEMA);
  assert.equal(metadata.fallbackUsed, false);
  assert.equal(metadata.fallbackReason, null);
  assert.equal(metadata.errorCode, null);
  assert.equal(metadata.manifestSha256, manifestSha256);
  assert.equal(metadata.manifestSha256, runtime.manifestSha256);
  assert.equal(metadata.sourceElevationAuthoritative, true);
  assert.equal(metadata.rotationAuthoritative, true);
  assert.equal(metadata.placementPolicy.anchorToTerrain, false);
  assert.equal(metadata.placementPolicy.elevationAuthoritative, true);
  assert.equal(metadata.placementPolicy.collisionApplied, false);

  assert.equal(
    metadata.recordHashes.environmentRecords,
    jsonSha256(manifest.environment.records),
  );
  assert.equal(
    metadata.recordHashes.vegetationRecords,
    jsonSha256(manifest.vegetation.records),
  );
  assert.equal(
    metadata.recordHashes.scatterRecords,
    jsonSha256(manifest.scatter.records),
  );
  assert.deepEqual(metadata.counts, {
    environmentRecords: 384,
    vegetationRecords: 1176,
    scatterRecords: 2198,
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

  assert.equal(payload.environmentScene, world.environmentScene);
  assert.equal(payload.vegetationScene, world.vegetationScene);
  assert.equal(payload.scatterScene, world.scatterScene);
  assert.equal(payload.environmentSceneCount, 1);
  assert.equal(payload.vegetationSceneCount, 1);
  assert.equal(payload.scatterSceneCount, 1);
  assert.equal(payload.zone299SceneManifest, metadata);
  assert.equal(payload.zone299ManifestFallbackUsed, false);
  assert.equal(payload.environmentScene.records.length, 384);
  assert.equal(payload.vegetationScene.records.length, 1176);
  assert.equal(payload.scatterScene.records.length, 2198);

  assert.equal(summary.environmentScene.zoneId, 299);
  assert.equal(summary.vegetationScene.zoneId, 299);
  assert.equal(summary.scatterScene.zoneId, 299);
  assert.equal(summary.environmentScene.summary.instanceCount, 384);
  assert.equal(summary.vegetationScene.summary.instanceCount, 1176);
  assert.equal(summary.scatterScene.summary.instanceCount, 2198);
  assert.deepEqual(summary.environmentScene.sourceZoneIds, SOURCE_ZONE_IDS);
  assert.deepEqual(summary.vegetationScene.sourceZoneIds, SOURCE_ZONE_IDS);
  assert.deepEqual(summary.scatterScene.sourceZoneIds, SOURCE_ZONE_IDS);
  assert.equal(summary.zone299SceneManifest, metadata);
  assert.equal(summary.zone299ManifestFallbackUsed, false);
});

test('非 Zone 299 世界继续返回旧场景 getter，不泄漏 Zone 299 清单字段', () => {
  for (const zoneId of ['199', '399', '410', '499', '599']) {
    const world = WORLDS.get(zoneId);
    assert.equal(world.environmentScene, getEnvironmentSceneLayout(zoneId));
    assert.equal(world.vegetationScene, getVegetationSceneLayout(zoneId));
    assert.equal(world.scatterScene, getScatterSceneLayout(zoneId));
    assert.equal(Object.hasOwn(world, 'zone299SceneManifest'), false);
    assert.equal(Object.hasOwn(world, 'zone299ManifestFallbackUsed'), false);
    assert.equal(
      Object.hasOwn(publicWorld(world), 'zone299SceneManifest'),
      false,
    );
    assert.equal(
      Object.hasOwn(publicWorld(world), 'zone299ManifestFallbackUsed'),
      false,
    );
    assert.equal(
      Object.hasOwn(worldSummary(world), 'zone299SceneManifest'),
      false,
    );
    assert.equal(
      Object.hasOwn(worldSummary(world), 'zone299ManifestFallbackUsed'),
      false,
    );
  }
});
