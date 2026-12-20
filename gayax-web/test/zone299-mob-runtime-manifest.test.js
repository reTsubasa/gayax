import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  MOB_SPAWN_GROUP_FALLBACK_MANIFEST_MISSING,
  MOB_SPAWN_GROUP_SOURCE_EXPLICIT,
  MOB_SPAWN_GROUP_SOURCE_LEGACY,
  MOB_SPAWN_GROUP_SOURCE_ZONE299_MANIFEST,
  MOB_ZONE299_GROUNDING_MODE_LEGACY_FALLBACK,
  MOB_ZONE299_GROUNDING_MODE_MANIFEST,
  MOB_ZONE299_SPAWN_GROUNDING_SCHEMA,
  createZoneMobRuntime,
  publicMobEntity,
} from '../src/mob-runtime.js';
import {
  ZONE_299_SCENE_MANIFEST_SCHEMA,
  loadZone299RuntimeScenes,
} from '../src/zone299-scene-manifest.js';

const ZONE299_MANIFEST_PATH = 'imports/gayax-zone299-scene.json';
const ZONE299_MANIFEST_SHA256 =
  '5fa74873030e1420da47d1a60f5cdfd095d9ab6d833a32ae7b97ad88feda3cab';
const MANIFEST_ENV_KEY = 'GAYAX_ZONE299_SCENE_MANIFEST_PATH';

function childCounts(records) {
  const counts = {};
  for (const record of records) {
    const key = String(record.sourceZoneId);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

test('Zone 299 MobRuntime 默认消费统一清单并保留父子来源映射', () => {
  const loaded = loadZone299RuntimeScenes();
  const manifest = loaded.manifest;
  assert.equal(manifest.schema, ZONE_299_SCENE_MANIFEST_SCHEMA);
  assert.equal(loaded.manifestDisplayPath, ZONE299_MANIFEST_PATH);
  assert.equal(loaded.manifestSha256, ZONE299_MANIFEST_SHA256);

  const runtime = createZoneMobRuntime('299', {
    random: () => 0.5,
  });
  assert.equal(
    runtime.stats.spawnGroupSource,
    MOB_SPAWN_GROUP_SOURCE_ZONE299_MANIFEST,
  );
  assert.equal(runtime.stats.spawnGroupFallbackReason, null);
  assert.equal(runtime.stats.spawnGroupManifestPath, ZONE299_MANIFEST_PATH);
  assert.equal(
    runtime.stats.spawnGroupManifestSha256,
    ZONE299_MANIFEST_SHA256,
  );
  assert.equal(runtime.stats.sourceGroups, 3865);
  assert.equal(runtime.stats.weightedNpcGroups, 536);
  assert.equal(runtime.stats.linkMobGroups, 0);
  assert.equal(runtime.stats.spawnableGroups, 536);
  assert.equal(runtime.stats.spawnCapacityEntities, 536);
  assert.equal(runtime.stats.materialized, 536);
  assert.equal(runtime.stats.materializedWithNpcRoles, 123);
  assert.equal(runtime.stats.skippedNonNpc, 393);
  assert.equal(runtime.stats.skippedNoMobLink, 4);
  assert.equal(runtime.stats.skippedDoorObjectSpawn, 3);
  assert.equal(
    runtime.stats.zone299Grounding.schema,
    MOB_ZONE299_SPAWN_GROUNDING_SCHEMA,
  );
  assert.equal(
    runtime.stats.zone299Grounding.mode,
    MOB_ZONE299_GROUNDING_MODE_MANIFEST,
  );
  assert.equal(
    runtime.stats.zone299Grounding.radiusZeroResolvedGroups,
    536,
  );
  assert.equal(
    runtime.stats.zone299Grounding.radiusPositivePendingGroups,
    2929,
  );
  assert.equal(runtime.stats.zone299Grounding.skippedDoorObjectSpawn, 3);

  const spawnableGroups = manifest.spawns.groupIndex.filter((group) => (
    group.type === 'SPAWN_NPC'
    && group.mobs.length > 0
    && group.eventId === 0
  ));
  assert.equal(spawnableGroups.length, 3468);
  const radiusZeroGroups = spawnableGroups.filter(
    (group) => group.radius === 0,
  );
  assert.equal(radiusZeroGroups.length, 536);
  assert.deepEqual(
    [...runtime.groups.keys()],
    radiusZeroGroups.map((group) => group.id),
  );
  assert.deepEqual(
    childCounts(runtime.groups.values().map((state) => state.group)),
    {
      200: 31,
      201: 148,
      202: 112,
      203: 83,
      204: 162,
    },
  );
  assert.deepEqual(
    childCounts(runtime.entities),
    {
      200: 31,
      201: 148,
      202: 112,
      203: 83,
      204: 162,
    },
  );

  const pending = runtime.getZone299PendingGroups();
  assert.equal(pending.length, 2929);
  const pendingSample = pending.find((entry) => entry.groupId === 2990000);
  assert.ok(pendingSample);
  assert.equal(pendingSample.branch, 'radius-positive-pending-final-xy');
  assert.equal(pendingSample.position, null);
  assert.equal(pendingSample.centerMaterialized, false);
  assert.equal(
    runtime.entities.some((entity) => entity.spawnGroupId === 2990000),
    false,
  );

  const sampleGroup = manifest.spawns.groupIndex.find(
    (group) => group.id === 2993594,
  );
  const sample = runtime.entities.find(
    (entity) => entity.spawnGroupId === 2993594,
  );
  assert.ok(sampleGroup);
  assert.ok(sample);
  assert.equal(sample.id, 'mob:2993594');
  assert.equal(sample.npcSpawnId, 29935940);
  assert.equal(sample.mobId, 51334);
  assert.equal(sample.sourceZoneId, 204);
  assert.equal(sample.spawnZoneId, 299);
  assert.equal(sample.sourceChildGroupId, 2040789);
  assert.equal(sample.sourcePhysicalIndex, 1323);
  assert.equal(sample.npcSpawnSourcePhysicalIndex, 11824);
  assert.equal(sample.sourceTableX, sampleGroup.localX);
  assert.equal(sample.sourceTableY, sampleGroup.localY);
  assert.equal(sample.sourceTableZ, sampleGroup.z);
  assert.equal(sample.sourceWorldX, sampleGroup.x);
  assert.equal(sample.sourceWorldY, sampleGroup.y);
  assert.equal(sample.sourceWorldZ, sampleGroup.z);
  assert.equal(sample.x, sampleGroup.localX);
  assert.equal(sample.y, sampleGroup.localY);
  assert.equal(sample.z, -126.375);
  assert.equal(sample.resolutionReason, 'radius-zero-preserve-table-z');

  const published = publicMobEntity(sample);
  assert.equal(published.sourceZoneId, 204);
  assert.equal(published.spawnZoneId, 299);
  assert.equal(published.sourceChildGroupId, 2040789);
  assert.equal(published.sourcePhysicalIndex, 1323);
  assert.equal(published.npcSpawnSourcePhysicalIndex, 11824);
  assert.equal(published.npcSpawnId, 29935940);
  assert.equal(
    published.zone299Grounding.branch,
    'radius-zero-preserve-table-z',
  );
});

test('Zone 299 清单缺失显式回退旧数据，损坏时保持 fail-closed', () => {
  const previousPath = process.env[MANIFEST_ENV_KEY];
  const tempDir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-zone299-mob-runtime-'),
  );
  try {
    const missingPath = path.join(tempDir, 'missing.json');
    process.env[MANIFEST_ENV_KEY] = missingPath;
    const fallback = createZoneMobRuntime('299', {
      initialSpawning: false,
    });
    assert.equal(
      fallback.stats.spawnGroupSource,
      MOB_SPAWN_GROUP_SOURCE_LEGACY,
    );
    assert.equal(
      fallback.stats.spawnGroupFallbackReason,
      MOB_SPAWN_GROUP_FALLBACK_MANIFEST_MISSING,
    );
    assert.equal(fallback.stats.spawnGroupManifestSha256, null);
    assert.equal(fallback.stats.sourceGroups, 3865);
    assert.equal(fallback.stats.weightedNpcGroups, 3468);
    assert.ok(fallback.stats.spawnGroupManifestPath);
    assert.equal(
      fallback.stats.zone299Grounding.mode,
      MOB_ZONE299_GROUNDING_MODE_LEGACY_FALLBACK,
    );
    assert.equal(fallback.stats.zone299Grounding.authorityLoaded, false);
    assert.equal(fallback.stats.zone299Grounding.source, null);
    assert.deepEqual(fallback.getZone299PendingGroups(), []);

    const corruptPath = path.join(tempDir, 'corrupt.json');
    fs.writeFileSync(corruptPath, '{"schema":', 'utf8');
    process.env[MANIFEST_ENV_KEY] = corruptPath;
    assert.throws(
      () => createZoneMobRuntime('299', { initialSpawning: false }),
      (error) => {
        assert.equal(error.code, 'ZONE299_SCENE_MANIFEST_INVALID_JSON');
        return true;
      },
    );
  } finally {
    if (previousPath === undefined) {
      delete process.env[MANIFEST_ENV_KEY];
    } else {
      process.env[MANIFEST_ENV_KEY] = previousPath;
    }
    const resolvedTemp = path.resolve(tempDir);
    const resolvedTmpRoot = `${path.resolve(os.tmpdir())}${path.sep}`;
    if (resolvedTemp.startsWith(resolvedTmpRoot)) {
      fs.rmSync(resolvedTemp, { recursive: true, force: true });
    }
  }
});

test('非 299 区与显式 spawnGroups 不读取 Zone 299 清单', () => {
  const zone120 = createZoneMobRuntime('120', {
    initialSpawning: false,
  });
  assert.equal(
    zone120.stats.spawnGroupSource,
    MOB_SPAWN_GROUP_SOURCE_LEGACY,
  );
  assert.equal(zone120.stats.spawnGroupFallbackReason, null);
  assert.equal(zone120.stats.spawnGroupManifestPath, null);
  assert.equal(zone120.stats.spawnGroupManifestSha256, null);
  assert.ok(zone120.stats.sourceGroups > 0);
  assert.equal(Object.hasOwn(zone120.stats, 'zone299Grounding'), false);
  assert.equal(zone120.getZone299GroundingDiagnostics(), null);

  const explicit = createZoneMobRuntime('299', {
    spawnGroups: [],
    initialSpawning: false,
  });
  assert.equal(
    explicit.stats.spawnGroupSource,
    MOB_SPAWN_GROUP_SOURCE_EXPLICIT,
  );
  assert.equal(explicit.stats.sourceGroups, 0);
  assert.equal(explicit.stats.spawnGroupManifestPath, null);
  assert.equal(explicit.stats.spawnGroupManifestSha256, null);
  assert.equal(Object.hasOwn(explicit.stats, 'zone299Grounding'), false);
});
