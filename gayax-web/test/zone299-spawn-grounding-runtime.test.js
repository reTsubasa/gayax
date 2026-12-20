import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  MOB_SPAWN_Z_RESOLUTION_SOURCE,
  MOB_ZONE299_GROUNDING_MODE_MANIFEST,
  MOB_ZONE299_POST_SPAWN_Z_REASON,
  MOB_ZONE299_SPAWN_GROUNDING_SCHEMA,
  createZoneMobRuntime,
  publicMobEntity,
} from '../src/mob-runtime.js';
import {
  ZONE_299_E205_EXPECTED_DOORS,
  ZONE_299_HEIGHT_COLUMNS,
  ZONE_299_PARENT_BOUNDS,
  ZONE_299_SPAWN_SOURCE_PINS,
  ZONE_299_TILE_WORLD_SIZE,
  ZONE_299_TINFO_LAST_ROW,
  createZone299SpawnGrounding,
  parentLocalToWorld,
} from '../src/zone299-spawn-grounding.js';
import { loadZone299RuntimeScenes } from '../src/zone299-scene-manifest.js';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(TEST_DIR, '..');
const NOW_MS = 1_000_000_000_000;

let cachedManifestGroups = null;
let cachedAuthority = null;

function manifestGroups() {
  cachedManifestGroups ??=
    loadZone299RuntimeScenes().manifest.spawns.groupIndex;
  return cachedManifestGroups;
}

function manifestGroup(groupId) {
  const group = manifestGroups().find((entry) => entry.id === groupId);
  assert.ok(group, `manifest group ${groupId} missing`);
  return group;
}

function authority() {
  cachedAuthority ??= createZone299SpawnGrounding();
  return cachedAuthority;
}

function mockMob(mobId) {
  return {
    id: mobId,
    name: `Zone299 test mob ${mobId}`,
    level: { min: 1, max: 1 },
    resources: { hp: 100 },
    model: mobId,
    type: 'humanoid',
    positionType: 'fixed',
  };
}

function runtimeFor(group, options = {}) {
  return createZoneMobRuntime('299', {
    spawnGroups: [group],
    resolveMob: mockMob,
    random: () => 0.5,
    now: () => NOW_MS,
    strictSpawnLayout: false,
    ...options,
  });
}

function childCounts(records) {
  const counts = {};
  for (const record of records) {
    const key = String(record.sourceZoneId);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function findWaterPoint() {
  const tinfo = fs.readFileSync(
    path.join(PROJECT_ROOT, ZONE_299_SPAWN_SOURCE_PINS.tinfo.relativePath),
  );
  for (let offset = 0; offset < tinfo.length; offset += 1) {
    if ((tinfo[offset] & 7) !== 5) continue;
    const tileX = offset % ZONE_299_HEIGHT_COLUMNS;
    const rawRow = Math.floor(offset / ZONE_299_HEIGHT_COLUMNS);
    const tileY = ZONE_299_TINFO_LAST_ROW - rawRow;
    const world = parentLocalToWorld(
      (tileX + 0.5) * ZONE_299_TILE_WORLD_SIZE,
      (tileY + 0.5) * ZONE_299_TILE_WORLD_SIZE,
    );
    const sample = authority().sampleParentTerrain(world.x, world.y);
    if (sample.tinfo.isWater && sample.childZoneId !== null) {
      return { world, sample };
    }
  }
  throw new Error('tinfo299.raw contains no water tile');
}

test('Zone 299 运行态仅注册可解析组，待定组不落中心点且门组独立跳过', () => {
  const runtime = createZoneMobRuntime('299', {
    resolveMob: mockMob,
    random: () => 0.5,
    now: () => NOW_MS,
    strictSpawnLayout: false,
  });
  const grounding = runtime.stats.zone299Grounding;
  assert.equal(grounding.schema, MOB_ZONE299_SPAWN_GROUNDING_SCHEMA);
  assert.equal(grounding.mode, MOB_ZONE299_GROUNDING_MODE_MANIFEST);
  assert.equal(
    grounding.source,
    'server-make-npc-radius-water-terrain-e205-v1',
  );
  assert.equal(grounding.authorityBinding, 'default-source-pinned');
  assert.equal(runtime.strictSpawnLayout, true);
  assert.equal(grounding.forcedStrictLayout, true);
  assert.equal(runtime.stats.sourceGroups, 3865);
  assert.equal(runtime.stats.weightedNpcGroups, 536);
  assert.equal(runtime.stats.spawnableGroups, 536);
  assert.equal(runtime.stats.spawnCapacityEntities, 536);
  assert.equal(runtime.stats.materialized, 536);
  assert.equal(runtime.stats.materializedWithNpcRoles, 123);
  assert.equal(runtime.stats.skippedNonNpc, 393);
  assert.equal(runtime.stats.skippedNoMobLink, 4);
  assert.equal(runtime.stats.skippedDoorObjectSpawn, 3);
  assert.equal(grounding.validNpcGroups, 3468);
  assert.equal(grounding.eligibleNpcGroups, 3465);
  assert.equal(grounding.radiusZeroResolvedGroups, 536);
  assert.equal(grounding.radiusZeroMaterialized, 536);
  assert.equal(grounding.radiusPositivePendingGroups, 2929);
  assert.equal(grounding.skippedDoorObjectSpawn, 3);
  assert.deepEqual(
    [...grounding.skippedDoorGroupIds].sort((left, right) => left - right),
    [2993318, 2993357, 2993358],
  );
  assert.equal(
    393 + 4 + 3 + grounding.radiusZeroResolvedGroups
      + grounding.radiusPositivePendingGroups,
    3865,
  );

  const expectedResolvedByChild = {
    200: 31,
    201: 148,
    202: 112,
    203: 83,
    204: 162,
  };
  assert.deepEqual(
    grounding.radiusZeroResolvedBySourceChildZone,
    expectedResolvedByChild,
  );
  assert.deepEqual(
    grounding.radiusPositivePendingBySourceChildZone,
    {
      200: 294,
      201: 624,
      202: 595,
      203: 621,
      204: 795,
    },
  );
  assert.deepEqual(
    childCounts(
      Array.from(runtime.groups.values(), (state) => state.group),
    ),
    expectedResolvedByChild,
  );
  assert.deepEqual(childCounts(runtime.entities), expectedResolvedByChild);

  const pending = runtime.getZone299PendingGroups();
  assert.equal(pending.length, 2929);
  const pendingSample = pending.find((entry) => entry.groupId === 2990000);
  assert.ok(pendingSample);
  assert.equal(
    pendingSample.branch,
    'radius-positive-pending-final-xy',
  );
  assert.equal(pendingSample.resolved, false);
  assert.equal(pendingSample.finalXYWorld, null);
  assert.equal(pendingSample.position, null);
  assert.equal(pendingSample.centerMaterialized, false);
  assert.equal(pendingSample.finalXYProviderMissing, true);
  assert.equal(
    runtime.entities.some((entity) => entity.spawnGroupId === 2990000),
    false,
  );
  const diagnostics = runtime.getZone299GroundingDiagnostics();
  assert.equal(diagnostics.mode, MOB_ZONE299_GROUNDING_MODE_MANIFEST);
  assert.equal(diagnostics.pendingGroups.length, 2929);
  assert.deepEqual(
    diagnostics.radiusPositivePendingBySourceChildZone,
    { 200: 294, 201: 624, 202: 595, 203: 621, 204: 795 },
  );
  assert.equal(diagnostics.doorObjectSpawns.length, 3);

  const randomAttempt = runtimeFor(manifestGroup(2990000), {
    random: () => 0.999,
  });
  assert.equal(randomAttempt.entities.length, 0);
  assert.equal(randomAttempt.groups.size, 0);
  assert.equal(randomAttempt.getZone299PendingGroups().length, 1);
  assert.equal(randomAttempt.stats.materialized, 0);

  const radiusZeroGroup = manifestGroup(2993594);
  const sample = runtime.entities.find(
    (entity) => entity.spawnGroupId === 2993594,
  );
  assert.ok(sample);
  assert.equal(sample.id, 'mob:2993594');
  assert.equal(sample.npcSpawnId, 29935940);
  assert.equal(sample.mobId, 51334);
  assert.equal(sample.sourceZoneId, 204);
  assert.equal(sample.spawnZoneId, 299);
  assert.equal(sample.sourceChildGroupId, 2040789);
  assert.equal(sample.sourcePhysicalIndex, 1323);
  assert.equal(sample.npcSpawnSourcePhysicalIndex, 11824);
  assert.equal(sample.x, 6138.2900390625);
  assert.equal(sample.y, 6284.41015625);
  assert.equal(sample.x, radiusZeroGroup.localX);
  assert.equal(sample.y, radiusZeroGroup.localY);
  assert.equal(sample.z, -126.375);
  assert.equal(sample.resolutionReason, 'radius-zero-preserve-table-z');
  assert.equal(sample.spawnOriginMode, 'zone299-e205-radius-zero');
  assert.equal(sample.zone299Grounding.spawnKind, 'radius-zero');
  assert.deepEqual(sample.zone299Grounding.positionWorld, {
    x: 2138.2900390625,
    y: 7284.41015625,
    z: -126.375,
  });
  assert.equal(sample.zone299Grounding.finalXYWorld, null);
  const published = publicMobEntity(sample);
  assert.equal(published.zone299Grounding.branch, 'radius-zero-preserve-table-z');
  assert.deepEqual(published.zone299Grounding.positionWorld, {
    x: 2138.2900390625,
    y: 7284.41015625,
    z: -126.375,
  });

  for (const doorGroupId of [2993318, 2993357, 2993358]) {
    assert.equal(runtime.groups.has(doorGroupId), false);
    assert.equal(
      runtime.entities.some((entity) => entity.spawnGroupId === doorGroupId),
      false,
    );
  }
  assert.equal(grounding.doorObjectSpawnsAudited, 3);
  assert.equal(grounding.doorObjectSpawns.length, 3);
  for (const objectSpawnId of Object.keys(ZONE_299_E205_EXPECTED_DOORS)) {
    const audit = grounding.doorObjectSpawns.find(
      (entry) => entry.objectSpawnId === Number(objectSpawnId),
    );
    assert.ok(audit);
    assert.equal(audit.kind, 'door-object-spawn');
    assert.equal(audit.branch, 'object-path-preserve-table-z');
    assert.equal(audit.positionWorld.z, 0);
    assert.equal(audit.positionClient.z, 0);
    assert.equal(audit.radiusTested, false);
    assert.equal(audit.heightmapTested, false);
    assert.equal(audit.waterTested, false);
    assert.equal(audit.terrainSampled, false);
    assert.equal(audit.doorRuntime.eventRuntimeStatus, 'open');
    assert.equal(audit.doorRuntime.collisionRuntimeStatus, 'open');
    assert.equal(audit.doorRuntime.visibilityRuntimeStatus, 'open');
    assert.equal(audit.doorRuntime.webApplyAllowed, false);
  }
});

test('显式 final XY 按陆地采样地形 Z，重生重新取样且布局不移动权威 XY', () => {
  const group = manifestGroup(2990000);
  const providerPoints = [
    [group.x, group.y],
    [-1500, 6500],
  ];
  let providerCallCount = 0;
  let nowMs = NOW_MS;
  const runtime = runtimeFor(group, {
    zone299SpawnGroundingAuthority: authority(),
    random: () => 0.999,
    now: () => nowMs,
    strictSpawnLayout: false,
    resolveZone299FinalXY: (spawnGroup) => {
      assert.equal(spawnGroup, group);
      const point = providerPoints[providerCallCount];
      providerCallCount += 1;
      return point;
    },
  });
  assert.equal(
    runtime.stats.zone299Grounding.authorityBinding,
    'explicit-injection',
  );
  assert.equal(runtime.strictSpawnLayout, true);
  assert.equal(
    runtime.stats.zone299Grounding.finalXYProvider,
    'explicit-option-world-xy',
  );
  assert.equal(
    runtime.stats.zone299Grounding.radiusPositiveProviderGroups,
    1,
  );
  assert.deepEqual(
    runtime.stats.zone299Grounding.radiusPositiveProviderBySourceChildZone,
    { 200: 1 },
  );

  const first = runtime.entities[0];
  const expectedFirst = authority().resolveNpcSpawn(group, {
    finalXY: providerPoints[0],
    includeCenterDiagnostic: false,
  });
  assert.equal(providerCallCount, 1);
  assert.equal(first.x, group.localX);
  assert.equal(first.y, group.localY);
  assert.equal(first.presentationDisplacement, 0);
  assert.equal(first.spawnOriginMode, 'zone299-e205-explicit-final-xy');
  assert.equal(
    first.resolutionReason,
    'radius-positive-land-sample-terrain-z',
  );
  assert.ok(Math.abs(first.z - expectedFirst.z) < 1e-9);
  assert.equal(first.z, 158.48853908437505);
  assert.equal(first.sourceTableZ, group.z);
  assert.equal(first.sampledWater, false);
  assert.equal(first.terrainZ, expectedFirst.z);
  assert.equal(first.zResolution.source, expectedFirst.source);
  assert.equal(first.zResolution.roundedRadius, 100);
  assert.equal(first.zResolution.terrainSampled, true);
  assert.equal(first.zResolution.waterTested, true);
  assert.deepEqual(first.zResolution.finalXYWorld, {
    x: group.x,
    y: group.y,
  });
  assert.deepEqual(first.zResolution.positionWorld, first.zResolution.finalXYWorld
    ? {
        x: first.zResolution.finalXYWorld.x,
        y: first.zResolution.finalXYWorld.y,
        z: first.zResolution.z,
      }
    : null);
  assert.deepEqual(
    publicMobEntity(first).zone299Grounding.finalXYWorld,
    { x: group.x, y: group.y },
  );
  assert.equal(runtime.stats.zone299Grounding.explicitFinalXYResolvedSpawns, 1);
  assert.equal(runtime.stats.zone299Grounding.explicitFinalXYMaterialized, 1);

  runtime.killEntity(first.id, nowMs);
  assert.equal(runtime.entities.length, 0);
  assert.equal(runtime.stats.zone299Grounding.explicitFinalXYMaterialized, 0);
  nowMs += group.respawnSeconds * 1000;
  assert.equal(runtime.tick(nowMs).spawnedGroups, 1);
  const respawned = runtime.entities[0];
  const expectedSecond = authority().resolveNpcSpawn(group, {
    finalXY: providerPoints[1],
    includeCenterDiagnostic: false,
  });
  assert.equal(providerCallCount, 2);
  assert.equal(respawned.x, -1500 - ZONE_299_PARENT_BOUNDS.minX);
  assert.equal(respawned.y, 6500 - ZONE_299_PARENT_BOUNDS.minY);
  assert.ok(Math.abs(respawned.z - expectedSecond.z) < 1e-9);
  assert.equal(respawned.z, 88.9);
  assert.equal(
    respawned.resolutionReason,
    'radius-positive-land-sample-terrain-z',
  );
  assert.deepEqual(respawned.zResolution.finalXYWorld, {
    x: -1500,
    y: 6500,
  });
  assert.equal(runtime.stats.zone299Grounding.explicitFinalXYResolvedSpawns, 2);
  assert.equal(runtime.stats.zone299Grounding.explicitFinalXYMaterialized, 1);

  runtime.moveEntity(
    respawned.id,
    2600,
    5600,
  );
  assert.equal(respawned.x, 2600);
  assert.equal(respawned.y, 5600);
  assert.equal(respawned.z, 88.9);
  assert.equal(respawned.resolutionReason, MOB_ZONE299_POST_SPAWN_Z_REASON);
  assert.equal(respawned.zResolution.postSpawnGroundingStatus, 'open');
  assert.equal(
    respawned.zResolution.branch,
    'radius-positive-land-sample-terrain-z',
  );
  assert.equal(
    respawned.zone299Grounding.branch,
    'radius-positive-land-sample-terrain-z',
  );
  assert.deepEqual(respawned.zResolution.positionWorld, {
    x: -1400,
    y: 6600,
    z: 88.9,
  });
});

test('显式 final XY 落在水格时保留表 Z，保留水/地形分支诊断', () => {
  const { world, sample } = findWaterPoint();
  const baseGroup = manifestGroup(2990000);
  const waterGroup = {
    ...baseGroup,
    id: 2999001,
    sourceChildGroupId: 2009999,
    radius: 10,
    z: 321.25,
  };
  const runtime = runtimeFor(waterGroup, {
    resolveZone299FinalXY: () => [world.x, world.y],
  });
  const entity = runtime.entities[0];
  const expected = authority().resolveNpcSpawn(waterGroup, {
    finalXY: [world.x, world.y],
    includeCenterDiagnostic: false,
  });
  assert.equal(expected.branch, 'radius-positive-water-preserve-table-z');
  assert.equal(entity.x, world.x - ZONE_299_PARENT_BOUNDS.minX);
  assert.equal(entity.y, world.y - ZONE_299_PARENT_BOUNDS.minY);
  assert.equal(entity.z, 321.25);
  assert.equal(
    entity.resolutionReason,
    'radius-positive-water-preserve-table-z',
  );
  assert.equal(entity.sampledWater, true);
  assert.ok(Math.abs(entity.terrainZ - sample.terrainZ) < 1e-9);
  assert.equal(entity.zone299Grounding.terrainSampled, false);
  assert.equal(entity.zone299Grounding.waterTested, true);
  assert.equal(entity.zone299Grounding.sampledWater, true);
  assert.deepEqual(entity.zResolution.finalXYWorld, {
    x: world.x,
    y: world.y,
  });
  assert.equal(runtime.stats.zone299Grounding.radiusZeroResolvedGroups, 0);
  assert.equal(runtime.stats.zone299Grounding.explicitFinalXYMaterialized, 1);
});

test('final XY provider 空值、非法值、越界及 fractional radius 全部 fail-closed', () => {
  const group = manifestGroup(2990000);
  for (const emptyValue of [undefined, null]) {
    assert.throws(
      () => runtimeFor(group, {
        resolveZone299FinalXY: () => emptyValue,
      }),
      (error) => error?.code === 'ZONE299_SPAWN_FINAL_XY_MISSING',
    );
  }
  assert.throws(
    () => runtimeFor(group, {
      resolveZone299FinalXY: () => ({ x: Number.NaN, y: 0 }),
    }),
    (error) => error?.code === 'ZONE299_SPAWN_SOURCE_INVALID',
  );
  assert.throws(
    () => runtimeFor(group, {
      resolveZone299FinalXY: () => [99999, 99999],
    }),
    (error) => error?.code === 'ZONE299_SPAWN_FINAL_OUT_OF_BOUNDS',
  );
  assert.throws(
    () => runtimeFor(group, {
      resolveZone299FinalXY: 'not-a-function',
    }),
    (error) => (
      error?.code === 'ZONE299_SPAWN_FINAL_XY_PROVIDER_INVALID'
    ),
  );
  assert.throws(
    () => runtimeFor({
      ...group,
      id: 2999002,
      radius: 100.5,
    }),
    (error) => error?.code === 'ZONE299_SPAWN_RADIUS_ROUNDING_OPEN',
  );
  assert.throws(
    () => runtimeFor({
      ...group,
      id: 2999003,
      linkMobFlag: 1,
    }),
    (error) => error?.code === 'ZONE299_SPAWN_LINKMOB_RUNTIME_OPEN',
  );
});

test('door-backed SpawnGroup 不触发 NPC 出生或 final XY provider', () => {
  const group = manifestGroup(2993318);
  let providerCalls = 0;
  const runtime = runtimeFor(group, {
    initialSpawning: false,
    resolveZone299FinalXY: () => {
      providerCalls += 1;
      return [group.x, group.y];
    },
  });
  assert.equal(providerCalls, 0);
  assert.equal(runtime.groups.size, 0);
  assert.equal(runtime.entities.length, 0);
  assert.equal(runtime.stats.weightedNpcGroups, 0);
  assert.equal(runtime.stats.skippedDoorObjectSpawn, 1);
  assert.equal(runtime.stats.zone299Grounding.skippedDoorObjectSpawn, 1);
  assert.deepEqual(
    runtime.stats.zone299Grounding.skippedDoorGroupIds,
    [2993318],
  );
  assert.equal(
    runtime.stats.zone299Grounding.radiusPositiveProviderGroups,
    0,
  );
  assert.equal(runtime.stats.zone299Grounding.doorObjectSpawns.length, 3);
  assert.deepEqual(runtime.tick(), {
    spawnedGroups: 0,
    spawnedEntities: 0,
    activeEntities: 0,
  });
});

test('非 299 与无 manifest provenance 的显式组保持旧随机落点路径', () => {
  const syntheticGroup = {
    id: 90001,
    zoneId: 120,
    eventId: 0,
    x: 100,
    y: 100,
    z: 7,
    localX: 20,
    localY: 0,
    radius: 5,
    respawnSeconds: 120,
    type: 'SPAWN_NPC',
    patrolPathId: 0,
    heading: 0,
    linkMobFlag: 0,
    linkMobRadius: 0,
    territoryRadius: 0,
    mobs: [{
      npcSpawnId: 900010,
      mobId: 1,
      weight: 100,
      heading: 0,
      roles: {},
    }],
  };
  const runtime = createZoneMobRuntime('synthetic', {
    spawnGroups: [syntheticGroup],
    resolveMob: mockMob,
    random: () => 0.75,
    now: () => NOW_MS,
  });
  assert.equal(Object.hasOwn(runtime.stats, 'zone299Grounding'), false);
  assert.equal(Object.hasOwn(runtime.stats, 'skippedDoorObjectSpawn'), false);
  assert.equal(runtime.getZone299GroundingDiagnostics(), null);
  assert.deepEqual(runtime.getZone299PendingGroups(), []);
  const legacyEntity = runtime.entities[0];
  assert.equal(legacyEntity.x, 23);
  assert.equal(legacyEntity.y, 3);
  assert.equal(legacyEntity.spawnOriginMode, 'group-circle');
  assert.equal(legacyEntity.z, 7);
  assert.equal(legacyEntity.resolutionReason, 'no-heightmap-table-z');
  assert.equal(
    legacyEntity.zResolution.source,
    MOB_SPAWN_Z_RESOLUTION_SOURCE,
  );
  assert.equal(Object.hasOwn(legacyEntity, 'zone299Grounding'), false);

  const legacyZone299Group = {
    ...syntheticGroup,
    id: 90002,
    zoneId: 299,
    mobs: [{
      ...syntheticGroup.mobs[0],
      npcSpawnId: 900020,
    }],
  };
  const legacyZone299Runtime = createZoneMobRuntime('299', {
    spawnGroups: [legacyZone299Group],
    resolveMob: mockMob,
    random: () => 0.75,
    now: () => NOW_MS,
  });
  assert.equal(
    Object.hasOwn(legacyZone299Runtime.stats, 'zone299Grounding'),
    false,
  );
  assert.equal(legacyZone299Runtime.entities[0].x, 23);
  assert.equal(legacyZone299Runtime.entities[0].y, 3);
  assert.equal(
    legacyZone299Runtime.entities[0].spawnOriginMode,
    'group-circle',
  );
  assert.equal(
    Object.hasOwn(legacyZone299Runtime.entities[0], 'zone299Grounding'),
    false,
  );
});
