import assert from 'node:assert/strict';
import test from 'node:test';

import { WebSocket } from 'ws';

import {
  GAYAX_PLAYABLE_ZONE_IDS,
  GAYAX_SPAWN_GROUPS,
  getMob,
  getSpawnGroup,
} from '../src/game-data.js';
import {
  MOB_LINKMOB_MATERIALIZATION,
  MOB_MATERIALIZATION,
  MOB_MATERIALIZATION_POLICY,
  MOB_SPAWN_Z_RESOLUTION_SOURCE,
  createZoneMobRuntime,
  publicMobEntity,
} from '../src/mob-runtime.js';
import {
  deriveNpcAppearance,
  NPC_APPEARANCE_BINDING_CERTAINTY,
  NPC_APPEARANCE_RULES_SOURCE,
  NPC_EQUIPMENT_EVIDENCE_SOURCE,
  NPC_EQUIPMENT_POLICY,
} from '../src/npc-appearance.js';
import { GameHub } from '../src/realtime.js';
import { getTerrain, getTerrainTinfo } from '../src/terrain.js';
import { terrainTileIndex } from '../src/terrain-format.js';
import { getTerrainHeightSampler } from '../src/terrain-height.js';
import { WORLDS } from '../src/worlds.js';

const NOW_MS = 1_000_000_000_000;

function mockMob(mobId) {
  if (mobId === 999) return null;
  return {
    id: mobId,
    name: `真实怪物 ${mobId}`,
    level: { min: 3, max: 5 },
    resources: { hp: 87 },
    model: mobId,
    type: 'humanoid',
    positionType: 'randomwalk',
  };
}

function spawnLink(npcSpawnId, mobId, patch = {}) {
  return {
    npcSpawnId,
    mobId,
    weight: 100,
    heading: 10,
    roles: {},
    ...patch,
  };
}

function spawnGroup(id, patch = {}) {
  return {
    id,
    zoneId: 120,
    eventId: 0,
    x: id,
    y: 0,
    z: 1,
    localX: id,
    localY: 0,
    radius: 0,
    respawnSeconds: 120,
    type: 'SPAWN_NPC',
    patrolPathId: 0,
    heading: 45,
    linkMobFlag: 0,
    linkMobRadius: 0,
    territoryRadius: 0,
    mobs: [spawnLink(id * 10, 1)],
    ...patch,
  };
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function sequenceRandom(values) {
  let index = 0;
  return () => {
    const value = values[index];
    index += 1;
    return value ?? 0.5;
  };
}

function runtimeFor(group, options = {}) {
  return createZoneMobRuntime('synthetic', {
    spawnGroups: [group],
    resolveMob: mockMob,
    random: () => 0.5,
    now: () => NOW_MS,
    ...options,
  });
}

function expectedSpawnResolution(zoneId, group, x, y) {
  const radius = Number.isFinite(Number(group.radius))
    ? Math.floor(Number(group.radius))
    : 0;
  if (radius <= 0) {
    return {
      z: group.z,
      reason: 'radius-zero-table-z',
      terrainZ: null,
      sampledWater: null,
    };
  }
  const terrain = getTerrain(zoneId);
  if (!terrain) {
    return {
      z: group.z,
      reason: 'no-heightmap-table-z',
      terrainZ: null,
      sampledWater: null,
    };
  }
  const tile = terrainTileIndex(terrain, x, y);
  if (!tile) {
    return {
      z: group.z,
      reason: 'sampled-out-of-bounds-table-z',
      terrainZ: null,
      sampledWater: false,
    };
  }
  const tinfo = getTerrainTinfo(terrain);
  const fileRow = terrain.height - 1 - tile.y;
  const sampledWater =
    (tinfo[fileRow * terrain.width + tile.x] & 7) === 5;
  const terrainZ = getTerrainHeightSampler(terrain).elevation(x, y);
  if (sampledWater) {
    return {
      z: group.z,
      reason: 'sampled-water-table-z',
      terrainZ,
      sampledWater: true,
    };
  }
  return {
    z: terrainZ,
    reason: 'sampled-land-terrain-z',
    terrainZ,
    sampledWater: false,
  };
}

test('普通 NPC 组按累计权重单选，单候选任意正权重均可生成', () => {
  const weightedGroup = spawnGroup(1, {
    mobs: [
      spawnLink(11, 11, { weight: 1 }),
      spawnLink(12, 12, { weight: 2 }),
      spawnLink(13, 13, { weight: 3 }),
    ],
  });
  const cases = [
    [0, 11],
    [0.1666, 11],
    [0.1667, 12],
    [0.4999, 12],
    [0.5, 13],
    [0.999999, 13],
  ];
  for (const [value, expectedMobId] of cases) {
    const runtime = runtimeFor(weightedGroup, { random: () => value });
    assert.equal(runtime.entities.length, 1);
    assert.equal(runtime.entities[0].mobId, expectedMobId);
    assert.equal(runtime.entities[0].x, 1);
    assert.equal(runtime.entities[0].y, 0);
    assert.equal(runtime.entities[0].spawnOriginMode, 'center');
  }

  for (const weight of [1, 700]) {
    const runtime = runtimeFor(spawnGroup(2, {
      mobs: [spawnLink(20, 20, { weight })],
    }));
    assert.equal(runtime.entities.length, 1);
    assert.equal(runtime.entities[0].mobId, 20);
  }

  const tenCandidates = spawnGroup(3, {
    mobs: Array.from(
      { length: 10 },
      (_, index) => spawnLink(30 + index, 30 + index, { weight: 1 }),
    ),
  });
  assert.equal(
    runtimeFor(tenCandidates, { random: () => 0.8999 }).entities[0].mobId,
    38,
  );
  assert.equal(
    runtimeFor(tenCandidates, { random: () => 0.9999 }).entities[0].mobId,
    39,
  );
  assert.throws(
    () => runtimeFor(weightedGroup, { random: () => 1 }),
    /随机函数必须返回/,
  );
});

test('刷怪统计区分无效组、事件组与非 NPC 组', () => {
  const groups = [
    spawnGroup(1, {
      mobs: [spawnLink(10, 10, { roles: { merchantId: 8 } })],
    }),
    spawnGroup(2, {
      mobs: [
        spawnLink(20, 20, { weight: 50 }),
        spawnLink(21, 21, { weight: 50 }),
      ],
    }),
    spawnGroup(3, { mobs: [spawnLink(30, 999)] }),
    spawnGroup(4, { mobs: [] }),
    spawnGroup(5, { type: 'SPAWN_OBJECT', mobs: [] }),
    spawnGroup(6, { localX: Number.NaN }),
    spawnGroup(7, { eventId: 7 }),
    spawnGroup(8, { mobs: [spawnLink(80, 80, { weight: 0 })] }),
  ];
  const runtime = createZoneMobRuntime('synthetic', {
    spawnGroups: groups,
    resolveMob: mockMob,
    random: () => 0.5,
    now: () => NOW_MS,
  });

  assert.deepEqual(
    runtime.entities.map((entity) => entity.spawnGroupId),
    [1, 2],
  );
  assert.equal(runtime.stats.sourceGroups, 8);
  assert.equal(runtime.stats.weightedNpcGroups, 2);
  assert.equal(runtime.stats.linkMobGroups, 0);
  assert.equal(runtime.stats.spawnableGroups, 2);
  assert.equal(runtime.stats.spawnCapacityEntities, 2);
  assert.equal(runtime.stats.materialized, 2);
  assert.equal(runtime.stats.materializedWithNpcRoles, 1);
  assert.equal(runtime.stats.materializedWithoutNpcRoles, 1);
  assert.equal(runtime.stats.skippedNonNpc, 1);
  assert.equal(runtime.stats.skippedNoMobLink, 1);
  assert.equal(runtime.stats.skippedInvalidCoordinate, 1);
  assert.equal(runtime.stats.skippedEvent, 1);
  assert.equal(runtime.stats.skippedMissingMob, 1);
  assert.equal(runtime.stats.skippedInvalidWeight, 1);
  assert.equal(runtime.stats.invalidMobCandidates, 1);
  assert.equal(runtime.stats.invalidWeightCandidates, 1);
  assert.equal(runtime.stats.selectedRule, MOB_MATERIALIZATION_POLICY);
  assert.equal(runtime.stats.normalMaterialization, MOB_MATERIALIZATION);
  assert.equal(runtime.stats.linkMobMaterialization, MOB_LINKMOB_MATERIALIZATION);
  assert.equal(runtime.entities[0].hasNpcRoles, true);
  assert.deepEqual(runtime.entities[0].roles, { merchantId: 8 });
});

test('LinkMob 组忽略 Weight 全量生成，首领与跟随者落在对应圆内', () => {
  const group = spawnGroup(10, {
    localX: 100,
    localY: 200,
    z: 9,
    radius: 20,
    linkMobFlag: 1,
    linkMobRadius: 3,
    mobs: [
      spawnLink(101, 21, { weight: 0 }),
      spawnLink(102, 22, { weight: 1 }),
      spawnLink(103, 23, { weight: 500 }),
      spawnLink(104, 24, { weight: 3 }),
      spawnLink(105, 25, { weight: 4 }),
    ],
  });
  const runtime = runtimeFor(group, { random: seededRandom(20261215) });
  assert.equal(runtime.entities.length, 5);
  assert.equal(runtime.stats.linkMobGroups, 1);
  assert.equal(runtime.stats.linkMobMembers, 5);
  assert.equal(runtime.stats.weightedNpcGroups, 0);
  assert.equal(runtime.stats.materialized, 5);
  assert.equal(new Set(runtime.entities.map((entity) => entity.id)).size, 5);
  assert.deepEqual(
    runtime.entities.map((entity) => entity.mobId),
    [21, 22, 23, 24, 25],
  );

  const chief = runtime.entities[0];
  assert.equal(chief.isChief, true);
  assert.equal(chief.isLinkMob, true);
  assert.equal(chief.memberIndex, 0);
  assert.equal(chief.materialization, MOB_LINKMOB_MATERIALIZATION);
  assert.equal(chief.spawnOriginMode, 'group-circle');
  assert.ok(Math.hypot(chief.x - 100, chief.y - 200) <= 20);
  assert.ok(Number.isInteger(chief.x - 100));
  assert.ok(Number.isInteger(chief.y - 200));

  for (const follower of runtime.entities.slice(1)) {
    assert.equal(follower.isChief, false);
    assert.equal(follower.isLinkMob, true);
    assert.equal(follower.materialization, MOB_LINKMOB_MATERIALIZATION);
    assert.equal(follower.spawnOriginMode, 'chief-circle');
    assert.ok(Math.hypot(follower.x - chief.x, follower.y - chief.y) <= 3);
    assert.ok(Number.isInteger(follower.x - chief.x));
    assert.ok(Number.isInteger(follower.y - chief.y));
  }
  assert.equal(runtime.getGroupState(10).activeCount, 5);

  const missingFirst = runtimeFor(spawnGroup(11, {
    linkMobFlag: 2,
    linkMobRadius: 2,
    mobs: [
      spawnLink(111, 999),
      spawnLink(112, 31),
      spawnLink(113, 32),
    ],
  }));
  assert.deepEqual(
    missingFirst.entities.map((entity) => entity.mobId),
    [31, 32],
  );
  assert.equal(missingFirst.entities[0].isChief, true);
  assert.equal(missingFirst.entities[1].isChief, false);
  assert.equal(missingFirst.stats.invalidMobCandidates, 1);
  assert.equal(missingFirst.stats.linkMobMembers, 2);
});

test('死亡后按秒级 respawnSeconds 计时并整组重生', () => {
  let nowMs = NOW_MS;
  const normal = runtimeFor(spawnGroup(20, {
    respawnSeconds: 120,
    mobs: [
      spawnLink(201, 41, { weight: 1 }),
      spawnLink(202, 42, { weight: 1 }),
    ],
  }), {
    now: () => nowMs,
    random: sequenceRandom([0.1, 0.9]),
  });
  assert.equal(normal.entities[0].mobId, 41);
  const normalId = normal.entities[0].id;
  assert.equal(normal.killEntity(normalId, nowMs), true);
  assert.equal(normal.killEntity(normalId, nowMs), false);
  assert.equal(normal.entities.length, 0);
  assert.equal(normal.stats.materialized, 0);
  assert.equal(normal.stats.deaths, 1);
  assert.equal(normal.getGroupState(20).lastRefreshAt, Math.floor(nowMs / 1000));

  nowMs += 119_999;
  assert.equal(normal.tick().spawnedGroups, 0);
  nowMs += 1;
  assert.equal(normal.tick().spawnedGroups, 1);
  assert.equal(normal.entities.length, 1);
  assert.equal(normal.entities[0].id, normalId);
  assert.equal(normal.entities[0].mobId, 42);
  assert.equal(normal.stats.materialized, 1);
  assert.equal(normal.stats.respawns, 1);
  assert.equal(normal.stats.initialSpawns, 1);

  const linkGroup = spawnGroup(21, {
    respawnSeconds: 30,
    linkMobFlag: 3,
    linkMobRadius: 5,
    mobs: [
      spawnLink(211, 51),
      spawnLink(212, 52),
      spawnLink(213, 53),
    ],
  });
  const linked = runtimeFor(linkGroup, { now: () => nowMs });
  const members = linked.entities.map((entity) => entity.id);
  assert.equal(members.length, 3);
  const deathTimes = [nowMs, nowMs + 5_000, nowMs + 10_000];
  assert.equal(linked.killEntity(members[0], deathTimes[0]), true);
  assert.equal(linked.getGroupState(21).activeCount, 2);
  assert.equal(linked.tick(nowMs + 30_000).spawnedGroups, 0);
  assert.equal(linked.killEntity(members[1], deathTimes[1]), true);
  assert.equal(linked.tick(nowMs + 35_000).spawnedGroups, 0);
  assert.equal(linked.killEntity(members[2], deathTimes[2]), true);
  assert.equal(linked.getGroupState(21).activeCount, 0);
  assert.equal(linked.tick(nowMs + 39_999).spawnedGroups, 0);
  assert.equal(linked.tick(nowMs + 40_000).spawnedGroups, 1);
  assert.equal(linked.entities.length, 3);
  assert.equal(linked.stats.deaths, 3);
  assert.equal(linked.stats.respawns, 1);
  assert.equal(linked.getGroupState(21).hasSpawned, true);

  assert.equal(normal.killGroup(20, nowMs + 100_000), 1);
  assert.equal(normal.killGroup(999, nowMs + 100_000), 0);
});

test('事件禁用阻止重生，恢复后在到期检查点重生', () => {
  let nowMs = NOW_MS;
  const runtime = runtimeFor(spawnGroup(30, {
    respawnSeconds: 10,
  }), { now: () => nowMs });
  const entityId = runtime.entities[0].id;
  runtime.killEntity(entityId, nowMs);
  assert.equal(runtime.setGroupDisabled(30, true), true);
  assert.equal(runtime.setGroupDisabled(999, true), false);
  assert.equal(runtime.stats.disabledGroups, 1);
  assert.equal(runtime.tick(nowMs + 10_000).spawnedGroups, 0);
  assert.equal(runtime.entities.length, 0);
  assert.equal(runtime.setGroupDisabled(30, false), true);
  assert.equal(runtime.stats.disabledGroups, 0);
  assert.equal(runtime.tick(nowMs + 10_000).spawnedGroups, 1);
  assert.equal(runtime.entities.length, 1);
  assert.equal(runtime.stats.respawns, 1);
});

test('首次刷新遵守 lastRefresh=0 条件并支持延迟初始 tick', () => {
  const group = spawnGroup(40, { respawnSeconds: 120 });
  const waiting = runtimeFor(group, { now: () => 60_000 });
  assert.equal(waiting.entities.length, 0);
  assert.equal(waiting.tick(119_999).spawnedGroups, 0);
  assert.equal(waiting.tick(120_000).spawnedGroups, 1);
  assert.equal(waiting.entities.length, 1);
  assert.equal(waiting.stats.initialSpawns, 1);

  const deferred = runtimeFor(group, {
    now: () => 60_000,
    initialSpawning: false,
  });
  assert.equal(deferred.entities.length, 0);
  assert.equal(deferred.tick(NOW_MS).spawnedGroups, 1);
  assert.equal(deferred.entities.length, 1);
});

test('空间桶随死亡与重生更新，落点按真实圆内拒绝采样', () => {
  let nowMs = NOW_MS;
  const group = spawnGroup(50, {
    localX: 10,
    localY: 0,
    z: 7,
    radius: 5,
    respawnSeconds: 15,
    mobs: [spawnLink(501, 61)],
  });
  const runtime = runtimeFor(group, {
    bucketSize: 5,
    now: () => nowMs,
    random: sequenceRandom([
      0.5, 0.95, 0.5,
      0.5, 0, 0.5,
    ]),
  });
  assert.equal(runtime.entities[0].x, 15);
  assert.equal(runtime.entities[0].y, 0);
  assert.equal(runtime.entities[0].z, 7);
  assert.equal(runtime.entities[0].spawnOriginMode, 'group-circle');
  assert.equal(runtime.queryNear(15, 0, 1).length, 1);

  const id = runtime.entities[0].id;
  runtime.killEntity(id, nowMs);
  assert.equal(runtime.queryNear(15, 0, 10).length, 0);
  nowMs += 15_000;
  assert.equal(runtime.tick(nowMs).spawnedGroups, 1);
  assert.equal(runtime.entities[0].x, 15);
  assert.equal(runtime.entities[0].y, 0);
  assert.equal(runtime.entities[0].sourceX, 5);
  assert.equal(runtime.queryNear(15, 0, 1).length, 1);
  assert.equal(runtime.queryNear(5, 0, 1).length, 0);
  assert.equal(runtime.stats.spawnLayoutSlotReuses, 1);

  assert.throws(
    () => runtimeFor(spawnGroup(51, { radius: 5 }), {
      random: () => 0,
      maxCircleAttempts: 3,
    }),
    /圆内落点采样失败/,
  );

  const resolvedZ = runtimeFor(spawnGroup(52, { z: 1 }), {
    resolveSpawnZ: () => 77,
  });
  assert.equal(resolvedZ.entities[0].z, 77);
  assert.equal(resolvedZ.entities[0].resolvedZ, 77);
  assert.equal(resolvedZ.entities[0].resolutionReason, 'explicit-resolver');
  assert.equal(resolvedZ.entities[0].terrainZ, null);
  assert.equal(resolvedZ.entities[0].sampledWater, null);
  const objectZ = runtimeFor(spawnGroup(54, { z: 3 }), {
    resolveSpawnZ: () => ({
      z: 88,
      terrainZ: 81,
      sampledWater: false,
      reason: 'fixture-object-z',
    }),
  });
  assert.equal(objectZ.entities[0].z, 88);
  assert.equal(objectZ.entities[0].terrainZ, 81);
  assert.equal(objectZ.entities[0].sampledWater, false);
  assert.equal(objectZ.entities[0].resolutionReason, 'fixture-object-z');
  const fallbackZ = runtimeFor(spawnGroup(53, { z: 2 }), {
    resolveSpawnZ: () => Number.NaN,
  });
  assert.equal(fallbackZ.entities[0].z, 2);
  assert.equal(
    fallbackZ.entities[0].resolutionReason,
    'explicit-resolver-fallback-table-z',
  );
  assert.equal(fallbackZ.entities[0].sourceTableZ, 2);
});

test('NPC 初始落点按 radius、高度图与水格分支解析', () => {
  const noHeightmap = runtimeFor(spawnGroup(55, {
    zoneId: 120,
    localX: 10,
    localY: 0,
    z: 7,
    radius: 5,
    mobs: [spawnLink(551, 61)],
  }), {
    random: () => 0.75,
  });
  const noHeightmapEntity = noHeightmap.entities[0];
  assert.ok(noHeightmapEntity.x !== 10 || noHeightmapEntity.y !== 0);
  assert.equal(noHeightmapEntity.z, 7);
  assert.equal(noHeightmapEntity.resolvedZ, 7);
  assert.equal(noHeightmapEntity.sourceTableZ, 7);
  assert.equal(noHeightmapEntity.resolutionReason, 'no-heightmap-table-z');
  assert.equal(noHeightmapEntity.terrainZ, null);
  assert.equal(noHeightmapEntity.sampledWater, null);
  assert.equal(
    noHeightmapEntity.zResolution.source,
    MOB_SPAWN_Z_RESOLUTION_SOURCE,
  );

  const fixtures = [
    {
      group: getSpawnGroup(2990757),
      expectedReason: 'radius-zero-table-z',
      expectedWater: null,
      expectedTableZ: true,
    },
    {
      group: getSpawnGroup(2993685),
      expectedReason: 'sampled-water-table-z',
      expectedWater: true,
      expectedTableZ: true,
    },
    {
      group: getSpawnGroup(2990650),
      expectedReason: 'sampled-land-terrain-z',
      expectedWater: false,
      expectedTableZ: false,
    },
  ];
  for (const fixture of fixtures) {
    const runtime = createZoneMobRuntime('299', {
      spawnGroups: [fixture.group],
      resolveMob: mockMob,
      random: () => 0.5,
      now: () => NOW_MS,
      strictSpawnLayout: true,
    });
    const entity = runtime.entities[0];
    const expected = expectedSpawnResolution(
      '299',
      fixture.group,
      entity.x,
      entity.y,
    );
    assert.equal(expected.reason, fixture.expectedReason);
    assert.equal(entity.sourceTableZ, fixture.group.z);
    assert.equal(entity.resolvedZ, entity.z);
    assert.ok(Math.abs(entity.z - expected.z) < 1e-9);
    assert.equal(entity.resolutionReason, expected.reason);
    assert.equal(entity.sampledWater, fixture.expectedWater);
    if (fixture.expectedTableZ) {
      assert.equal(entity.z, fixture.group.z);
    } else {
      assert.notEqual(entity.z, fixture.group.z);
    }
    if (expected.terrainZ === null) {
      assert.equal(entity.terrainZ, null);
    } else {
      assert.ok(Math.abs(entity.terrainZ - expected.terrainZ) < 1e-9);
    }
  }
});

test('NPC 重生、布局位移与移动后复用同一落点高度规则', () => {
  let nowMs = NOW_MS;
  const landGroup = getSpawnGroup(2990650);
  const runtime = createZoneMobRuntime('299', {
    spawnGroups: [landGroup],
    resolveMob: mockMob,
    random: sequenceRandom([
      0.5, 0.25, 0.5,
      0.5, 0.75, 0.5,
    ]),
    now: () => nowMs,
    strictSpawnLayout: true,
  });
  const initial = runtime.entities[0];
  const initialExpected = expectedSpawnResolution(
    '299',
    landGroup,
    initial.x,
    initial.y,
  );
  assert.equal(initial.x, 16182.5);
  assert.equal(initial.y, 8964.68);
  assert.ok(Math.abs(initial.z - initialExpected.z) < 1e-9);
  assert.equal(initial.resolutionReason, 'sampled-land-terrain-z');

  runtime.killEntity(initial.id, nowMs);
  nowMs += landGroup.respawnSeconds * 1000;
  assert.equal(runtime.tick(nowMs).spawnedGroups, 1);
  const respawned = runtime.entities[0];
  const respawnExpected = expectedSpawnResolution(
    '299',
    landGroup,
    respawned.x,
    respawned.y,
  );
  assert.equal(respawned.x, 16282.5);
  assert.equal(respawned.y, 8964.68);
  assert.ok(Math.abs(respawned.z - respawnExpected.z) < 1e-9);
  assert.equal(respawned.homeZ, respawned.z);
  assert.equal(respawned.sourceTableZ, landGroup.z);
  assert.equal(respawned.resolutionReason, 'sampled-land-terrain-z');

  const layoutRuntime = createZoneMobRuntime('synthetic', {
    spawnGroups: [
      spawnGroup(70, { localX: 10, localY: 0, z: 0 }),
      spawnGroup(71, { localX: 12, localY: 0, z: 0 }),
    ],
    resolveMob: mockMob,
    random: () => 0.5,
    now: () => NOW_MS,
    resolveSpawnZ: (x) => ({
      z: x * 2,
      reason: 'fixture-position-dependent-z',
    }),
  });
  const movedByLayout = layoutRuntime.entities.find(
    (entity) => entity.presentationDisplacement > 0,
  );
  assert.ok(movedByLayout);
  assert.equal(movedByLayout.z, movedByLayout.x * 2);
  assert.equal(movedByLayout.homeZ, movedByLayout.z);
  assert.equal(
    movedByLayout.resolutionReason,
    'fixture-position-dependent-z',
  );
  assert.notEqual(movedByLayout.z, movedByLayout.sourceZ);

  layoutRuntime.moveEntity(movedByLayout.id, 100, 20);
  assert.equal(movedByLayout.z, 200);
  assert.equal(movedByLayout.resolutionReason, 'fixture-position-dependent-z');
  assert.deepEqual(
    layoutRuntime.queryNear(100, 20, 1).map((entity) => entity.id),
    [movedByLayout.id],
  );

  const aiRuntime = createZoneMobRuntime('299', {
    spawnGroups: [landGroup],
    resolveMob: (mobId) => ({
      ...mockMob(mobId),
      level: { min: 100, max: 100 },
    }),
    random: () => 0.5,
    now: () => NOW_MS,
    strictSpawnLayout: true,
  });
  const aiEntity = aiRuntime.entities[0];
  const observer = {
    id: 'observer-z-check',
    x: aiEntity.x + aiEntity.attackRange + 10,
    y: aiEntity.y,
    hp: 100,
    dead: false,
  };
  aiEntity.aggroTargetId = observer.id;
  aiEntity.hates = [];
  aiEntity.aiState = 'chase';
  let moveCalls = 0;
  const startX = aiEntity.x;
  aiRuntime.stepAi({
    now: NOW_MS,
    dt: 0.25,
    world: WORLDS.get('299'),
    players: [observer],
    candidateRadius: 100,
    canTarget: () => true,
    move: (entity, dx, dy) => {
      moveCalls += 1;
      const next = {
        x: entity.x + dx,
        y: entity.y + dy,
      };
      aiRuntime.moveEntity(entity.id, next.x, next.y);
      return next;
    },
  });
  const aiExpected = expectedSpawnResolution(
    '299',
    landGroup,
    aiEntity.x,
    aiEntity.y,
  );
  assert.ok(moveCalls > 0);
  assert.ok(aiEntity.x > startX);
  assert.ok(Math.abs(aiEntity.z - aiExpected.z) < 1e-9);
  assert.equal(aiEntity.resolutionReason, 'sampled-land-terrain-z');
  assert.deepEqual(
    aiRuntime.queryNear(aiEntity.x, aiEntity.y, 1).map((entity) => entity.id),
    [aiEntity.id],
  );
});

test('真实可玩 Zone 全量应用加权单选与 LinkMob 全量规则', () => {
  const totals = {
    sourceGroups: 0,
    weightedNpcGroups: 0,
    linkMobGroups: 0,
    linkMobMembers: 0,
    spawnableGroups: 0,
    spawnCapacityEntities: 0,
    materialized: 0,
    materializedWithNpcRoles: 0,
    materializedWithoutNpcRoles: 0,
    activeWeightedGroups: 0,
    activeLinkMobGroups: 0,
    activeLinkMobEntities: 0,
    skippedNonNpc: 0,
    skippedNoMobLink: 0,
    skippedInvalidCoordinate: 0,
    skippedEvent: 0,
    skippedMissingMob: 0,
    skippedInvalidWeight: 0,
    invalidMobCandidates: 0,
    invalidWeightCandidates: 0,
    initialSpawns: 0,
    respawns: 0,
    deaths: 0,
    disabledGroups: 0,
  };
  const zonesWithMobs = [];
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    const runtime = createZoneMobRuntime(zoneId, { random: () => 0.5 });
    for (const key of Object.keys(totals)) {
      totals[key] += runtime.stats[key];
    }
    if (runtime.entities.length > 0) {
      zonesWithMobs.push([zoneId, runtime.entities.length]);
      if (zoneId === '199') {
        assert.equal(runtime.stats.weightedNpcGroups, 2605);
        assert.equal(runtime.stats.linkMobGroups, 58);
        assert.equal(runtime.stats.linkMobMembers, 153);
        assert.equal(runtime.stats.materializedWithNpcRoles, 138);
      }
      if (zoneId === '299') {
        assert.equal(runtime.stats.weightedNpcGroups, 536);
        assert.equal(runtime.stats.materialized, 536);
        assert.equal(runtime.stats.materializedWithNpcRoles, 123);
        assert.equal(runtime.stats.skippedDoorObjectSpawn, 3);
        assert.equal(
          runtime.stats.zone299Grounding.radiusPositivePendingGroups,
          2929,
        );
      }
      if (zoneId === '499') {
        assert.equal(runtime.stats.weightedNpcGroups, 4355);
        assert.equal(runtime.stats.linkMobGroups, 40);
        assert.equal(runtime.stats.linkMobMembers, 160);
        assert.equal(runtime.stats.materializedWithNpcRoles, 42);
        const combatHumanoids = runtime.entities.filter((entity) => (
          entity.appearance?.equipmentPolicy
        ));
        const nonWeaponReadyActors = combatHumanoids.filter((entity) => (
          entity.appearance.attachments.some((entry) => entry.webRenderReady)
        ));
        const readyNonWeaponAttachments = combatHumanoids.flatMap(
          (entity) => entity.appearance.attachments.filter(
            (entry) => entry.webRenderReady,
          ),
        );
        assert.equal(nonWeaponReadyActors.length, 1635);
        assert.equal(readyNonWeaponAttachments.length, 3270);
        assert.deepEqual(
          readyNonWeaponAttachments.reduce((counts, entry) => {
            counts[entry.targetBoneName] =
              (counts[entry.targetBoneName] ?? 0) + 1;
            return counts;
          }, {}),
          {
            Dummy_shoulder_l: 1635,
            Dummy_shoulder_r: 1635,
          },
        );
        assert.equal(
          combatHumanoids.reduce(
            (count, entity) => count
              + entity.appearance.attachments.filter(
                (entry) => entry.webRenderReady !== true,
              ).length,
            0,
          ),
          0,
        );
        const anchor = runtime.entities[0];
        const nearby = runtime.queryNear(anchor.x, anchor.y, 800);
        assert.ok(nearby.length > 0);
        assert.ok(nearby.length < runtime.entities.length);
        assert.ok(nearby.every((entity) => (
          Math.hypot(entity.x - anchor.x, entity.y - anchor.y) <= 800
        )));
      }
    }
  }
  assert.deepEqual(totals, {
    sourceGroups: 16629,
    weightedNpcGroups: 12376,
    linkMobGroups: 98,
    linkMobMembers: 313,
    spawnableGroups: 12474,
    spawnCapacityEntities: 12689,
    materialized: 12689,
    materializedWithNpcRoles: 541,
    materializedWithoutNpcRoles: 12148,
    activeWeightedGroups: 12376,
    activeLinkMobGroups: 98,
    activeLinkMobEntities: 313,
    skippedNonNpc: 1201,
    skippedNoMobLink: 22,
    skippedInvalidCoordinate: 0,
    skippedEvent: 0,
    skippedMissingMob: 0,
    skippedInvalidWeight: 0,
    invalidMobCandidates: 0,
    invalidWeightCandidates: 0,
    initialSpawns: 12474,
    respawns: 0,
    deaths: 0,
    disabledGroups: 0,
  });
  assert.deepEqual(zonesWithMobs, [
    ['120', 77],
    ['121', 188],
    ['122', 57],
    ['131', 249],
    ['199', 2758],
    ['220', 94],
    ['221', 351],
    ['222', 57],
    ['299', 536],
    ['320', 53],
    ['321', 330],
    ['322', 57],
    ['399', 2369],
    ['499', 4515],
    ['599', 975],
    ['520', 23],
  ]);

  const normalNpcGroups = GAYAX_SPAWN_GROUPS.filter(
    (group) => group.type === 'SPAWN_NPC' && group.linkMobFlag === 0,
  );
  const linkMobGroups = GAYAX_SPAWN_GROUPS.filter(
    (group) => group.type === 'SPAWN_NPC' && group.linkMobFlag !== 0,
  );
  assert.equal(Math.max(...normalNpcGroups.map((group) => group.mobs.length)), 10);
  assert.equal(Math.max(...linkMobGroups.map((group) => group.mobs.length)), 5);

  const zone120 = createZoneMobRuntime('120', {
    random: () => 0.5,
    strictSpawnLayout: true,
  });
  assert.equal(zone120.entities.length, 77);
  assert.equal(zone120.queryNear(585, 1890, 150).length, 9);
  assert.equal(zone120.queryNear(585, 1890, 600).length, 77);
  const functionalNpc = zone120.entities.find(
    (entity) => entity.spawnGroupId === 1200008,
  );
  assert.equal(functionalNpc.hasNpcRoles, true);
  assert.deepEqual(functionalNpc.roles, { itemEnchanterId: 1 });
  const sourceMob = zone120.entities.find(
    (entity) => entity.spawnGroupId === 1200062,
  );
  assert.equal(sourceMob.name, getMob(50067).name);
  assert.equal(sourceMob.x, 800.71);
  assert.equal(sourceMob.y, 1703.898);
  assert.equal(sourceMob.z, 32.36);
  assert.equal(sourceMob.spawnOriginMode, 'center');
  assert.equal(sourceMob.materialization, MOB_MATERIALIZATION);
  assert.equal(sourceMob.hairStyle, 0);
  assert.equal(sourceMob.hairColor, 6);
  assert.equal(sourceMob.beardStyle, 0);
  assert.equal(sourceMob.beardColor, 6);
  assert.equal(sourceMob.height, 72);
  assert.equal(sourceMob.modelScale, 0.72);
  assert.equal(sourceMob.appearance.modelId, 'p0019');
  assert.deepEqual(sourceMob.appearance.visibleGroups, [
    'Hair01',
    'Head',
    'Ears',
    'Body',
    'Legs',
    'Feet',
    'Gloves01',
    'Boots',
  ]);
  assert.equal(sourceMob.appearance.visibleGroups.includes('Mantle'), false);
  assert.deepEqual(sourceMob.appearance.fieldBindings.hairColor, {
    raw: 6,
    index: 6,
    group: 'Hair01',
  });
  assert.deepEqual(sourceMob.appearance.fieldBindings.beardColor, {
    raw: 6,
    index: null,
    group: null,
  });
  assert.deepEqual(
    sourceMob.appearance.fallbackReasons,
    ['BEARD_COLOR_WITHOUT_VISIBLE_BEARD'],
  );

  const zone410 = createZoneMobRuntime('410');
  assert.equal(zone410.entities.length, 0);
  assert.equal(zone410.stats.sourceGroups, 0);
});

test('真实 LinkMob 与普通刷点的采样位置保持在原始半径内', () => {
  const runtime = createZoneMobRuntime('499', {
    random: seededRandom(49920261215),
    strictSpawnLayout: true,
  });
  assert.equal(runtime.entities.length, 4515);
  const groupMap = new Map();
  for (const entity of runtime.entities) {
    let members = groupMap.get(entity.spawnGroupId);
    if (!members) {
      members = [];
      groupMap.set(entity.spawnGroupId, members);
    }
    members.push(entity);
  }

  let checkedLinkGroups = 0;
  for (const [groupId, members] of groupMap) {
    const group = getSpawnGroup(groupId);
    if (group.linkMobFlag !== 0) {
      checkedLinkGroups += 1;
      const chief = members.find((entity) => entity.isChief);
      assert.ok(chief);
      const radius = Math.floor(group.linkMobRadius);
      assert.ok(
        Math.hypot(
          chief.x - group.localX,
          chief.y - group.localY,
        ) <= Math.floor(group.radius),
      );
      for (const member of members) {
        const expected = expectedSpawnResolution(
          '499',
          group,
          member.x,
          member.y,
        );
        assert.equal(member.sourceTableZ, group.z);
        assert.equal(member.resolvedZ, member.z);
        assert.ok(Math.abs(member.z - expected.z) < 1e-9);
        assert.equal(member.resolutionReason, expected.reason);
        assert.equal(member.sampledWater, expected.sampledWater);
        if (expected.terrainZ === null) {
          assert.equal(member.terrainZ, null);
        } else {
          assert.ok(Math.abs(member.terrainZ - expected.terrainZ) < 1e-9);
        }
        if (member !== chief) {
          assert.ok(Math.hypot(member.x - chief.x, member.y - chief.y) <= radius);
          assert.ok(Number.isInteger(member.x - chief.x));
          assert.ok(Number.isInteger(member.y - chief.y));
        }
      }
    } else {
      const entity = members[0];
      assert.ok(
        Math.hypot(
          entity.x - group.localX,
          entity.y - group.localY,
        ) <= Math.floor(group.radius),
      );
      const expected = expectedSpawnResolution(
        '499',
        group,
        entity.x,
        entity.y,
      );
      assert.equal(entity.sourceTableZ, group.z);
      assert.equal(entity.resolvedZ, entity.z);
      assert.ok(Math.abs(entity.z - expected.z) < 1e-9);
      assert.equal(entity.resolutionReason, expected.reason);
      assert.equal(entity.sampledWater, expected.sampledWater);
      if (expected.terrainZ === null) {
        assert.equal(entity.terrainZ, null);
      } else {
        assert.ok(Math.abs(entity.terrainZ - expected.terrainZ) < 1e-9);
      }
    }
  }
  assert.equal(checkedLinkGroups, 40);

  const sampleGroupId = 4993811;
  const sampleMembers = groupMap.get(sampleGroupId);
  assert.equal(sampleMembers.length, 4);
  assert.equal(sampleMembers.filter((entity) => entity.isChief).length, 1);
  assert.ok(sampleMembers.some((entity) => entity.spawnOriginMode === 'chief-circle'));
});

test('公开 Mob 字段保留层级、职能与 LinkMob 元数据', () => {
  const runtime = runtimeFor(spawnGroup(60, {
    localX: 5.12345,
    localY: 6.67891,
    z: 2.22222,
    respawnSeconds: 333,
    linkMobFlag: 4,
    linkMobRadius: 6,
    mobs: [spawnLink(601, 71), spawnLink(602, 72)],
  }));
  const [chief, follower] = runtime.entities;
  assert.deepEqual(publicMobEntity(chief), {
    id: 'mob:60:601',
    spawnGroupId: 60,
    npcSpawnId: 601,
    mobId: 71,
    name: '真实怪物 71',
    level: { min: 3, max: 5 },
    selectedLevel: 3,
    baseHp: 87,
    hp: 87,
    maxHp: 87,
    armor: 0,
    attackRange: 14,
    attackDelayMs: 1500,
    runSpeed: null,
    baseRunSpeed: 100,
    hpSpeedModifier: 0,
    weightSpeedModifier: 0,
    positionTypeSpeedModifier: 0,
    moveSpeedModifier: 0,
    speedMod: 0,
    rawModSpeed: 100,
    rawMoveSpeed: 100,
    effectiveMoveSpeed: 100,
    worldUnitsPerSecond: 10,
    moveSpeed: 10,
    patrolPathId: 0,
    aiState: 'idle',
    aggroTargetId: null,
    dirX: 0,
    dirY: 0,
    x: 5.123,
    y: 6.679,
    z: 2.222,
    resolvedZ: 2.222,
    resolutionReason: 'radius-zero-table-z',
    terrainZ: null,
    sampledWater: null,
    sourceZoneId: 120,
    sourceTableX: 5.123,
    sourceTableY: 6.679,
    sourceTableZ: 2.222,
    sourceTableRadius: 0,
    sourceWorldX: 60,
    sourceWorldY: 0,
    sourceWorldZ: 2.222,
    sourceX: 5.123,
    sourceY: 6.679,
    sourceZ: 2.222,
    sourceHomeX: 5.123,
    sourceHomeY: 6.679,
    sourceHomeZ: 2.222,
    presentationX: 5.123,
    presentationY: 6.679,
    presentationDeltaX: 0,
    presentationDeltaY: 0,
    presentationDisplacement: 0,
    placementMode: 'relaxed-slot',
    placementSource: 'web-replica-temporary',
    placementPolicy: 'deterministic-anchored-disk-relaxation',
    placementSlotKey: 'mob:60:601',
    model: 71,
    mobType: 'humanoid',
    positionType: 'randomwalk',
    hairStyle: null,
    beardStyle: null,
    hairColor: null,
    beardColor: null,
    height: null,
    modelScale: null,
    appearance: null,
    respawnSeconds: 333,
    roles: {},
    hasNpcRoles: false,
    sourceHeading: { spawnGroup: 45, npcSpawn: 10 },
    linkMobFlag: 4,
    linkMobRadius: 6,
    isLinkMob: true,
    isChief: true,
    memberIndex: 0,
    spawnOriginMode: 'center',
    materialization: MOB_LINKMOB_MATERIALIZATION,
  });
  assert.equal(publicMobEntity(follower).isChief, false);
  assert.equal(publicMobEntity(follower).memberIndex, 1);
  assert.throws(() => runtime.queryNear(0, 0, -1), /查询参数无效/);
});

test('NPC 外观从 Mob 字段派生完整可见组、染色与缩放', () => {
  const sourceMob = {
    ...mockMob(650),
    model: 19,
    type: 'humanoid',
    hairStyle: 2,
    hairColor: 6,
    beardStyle: 2,
    beardColor: 6,
    height: 75,
  };
  const runtime = runtimeFor(spawnGroup(61, {
    mobs: [spawnLink(611, 650)],
  }), {
    resolveMob: () => sourceMob,
  });
  const entity = runtime.entities[0];
  const published = publicMobEntity(entity);

  assert.equal(entity.hairStyle, 2);
  assert.equal(entity.beardStyle, 2);
  assert.equal(entity.hairColor, 6);
  assert.equal(entity.beardColor, 6);
  assert.equal(entity.height, 75);
  assert.equal(entity.modelScale, 0.75);
  assert.deepEqual(published.appearance, entity.appearance);
  assert.equal(published.appearance.schema, 1);
  assert.equal(published.appearance.source, 'gayax-web-npc-appearance-v1');
  assert.equal(published.appearance.rulesSource, NPC_APPEARANCE_RULES_SOURCE);
  assert.equal(
    published.appearance.bindingCertainty,
    NPC_APPEARANCE_BINDING_CERTAINTY,
  );
  assert.equal(published.appearance.modelId, 'p0019');
  assert.deepEqual(published.appearance.visibleGroups, [
    'Hair03',
    'Head',
    'Ears',
    'Beard02',
    'Robebody',
    'Longskirt',
    'Gloves01',
    'Boots',
  ]);
  assert.deepEqual(published.appearance.fieldBindings, {
    hairStyle: { raw: 2, group: 'Hair03' },
    beardStyle: { raw: 2, group: 'Beard02' },
    hairColor: { raw: 6, index: 6, group: 'Hair03' },
    beardColor: { raw: 6, index: 6, group: 'Beard02' },
    height: { raw: 75, scale: 0.75 },
  });
  assert.deepEqual(published.appearance.colors, {
    hairBeard: [
      {
        targetVisualSlot: 1,
        targetSlotName: 'Hair03',
        sourceSlotName: 'hair',
        index: 6,
        resolved: true,
        hex: '#497570',
        rgb: [73, 117, 112],
        rulesSource: NPC_APPEARANCE_RULES_SOURCE,
        bindingCertainty: NPC_APPEARANCE_BINDING_CERTAINTY,
      },
      {
        targetVisualSlot: 4,
        targetSlotName: 'Beard02',
        sourceSlotName: 'beard',
        index: 6,
        resolved: true,
        hex: '#497570',
        rgb: [73, 117, 112],
        rulesSource: NPC_APPEARANCE_RULES_SOURCE,
        bindingCertainty: NPC_APPEARANCE_BINDING_CERTAINTY,
      },
    ],
    body: [],
    face: [],
  });
  assert.deepEqual(published.appearance.unresolved, []);
  assert.deepEqual(published.appearance.fallbackReasons, []);
});

test('战斗人形怪按保证掉落穿戴原版装备并挂载手持武器', () => {
  const sourceMob = {
    ...mockMob(649),
    ...getMob(649),
  };
  const runtime = runtimeFor(spawnGroup(67, {
    mobs: [spawnLink(671, 649)],
  }), {
    resolveMob: () => sourceMob,
  });
  const entity = runtime.entities[0];
  const appearance = publicMobEntity(entity).appearance;

  assert.equal(appearance.equipmentPolicy, NPC_EQUIPMENT_POLICY);
  assert.equal(
    appearance.equipmentEvidenceSource,
    NPC_EQUIPMENT_EVIDENCE_SOURCE,
  );
  assert.deepEqual(
    appearance.equippedSlots.map((entry) => [
      entry.slotName,
      entry.itemId,
      entry.itemName,
      entry.lookcode,
    ]),
    [
      ['weapon_L', 20775, '邪徒长剑', 550258176],
      ['armor_chest', 20766, '邪徒上衣', 5373952],
      ['armor_hand', 20767, '邪徒手套', 17973248],
      ['armor_feet', 20770, '邪徒靴', 26345472],
      ['armor_legs', 20768, '邪徒裤', 13762560],
    ],
  );
  assert.deepEqual(appearance.visibleGroups, [
    'Hair02',
    'Head',
    'Ears',
    'Body',
    'Legs',
    'Hands',
    'Feet',
    'Gloves01',
    'Boots',
  ]);
  assert.deepEqual(
    appearance.visibleGroupDetails
      .filter((entry) => entry.source === 'lookcode')
      .map((entry) => [
        entry.group,
        entry.selectorModel,
        entry.selectorTexture,
        entry.sourceSlotName,
      ]),
    [
      ['Body', 1, 72, 'armor_chest'],
      ['Legs', 3, 72, 'armor_legs'],
      ['Hands', 4, 73, 'armor_hand'],
      ['Feet', 6, 72, 'armor_feet'],
    ],
  );
  assert.deepEqual(
    appearance.weaponAttachments.map((entry) => ({
      itemId: entry.itemId,
      itemName: entry.itemName,
      selectorModel: entry.selectorModel,
      selectorTexture: entry.selectorTexture,
      targetBoneName: entry.targetBoneName,
      meshUrl: entry.meshUrl,
      textureUrl: entry.textureUrl,
      webRenderReady: entry.webRenderReady,
    })),
    [{
      itemId: 20775,
      itemName: '邪徒长剑',
      selectorModel: 131,
      selectorTexture: 49,
      targetBoneName: 'Dummy_weapon_l',
      meshUrl: '/api/appearance-assets/meshes/0131.json?texture=0049',
      textureUrl: '/api/appearance-assets/textures/0049.png',
      webRenderReady: true,
    }],
  );
  assert.equal(appearance.diagnostics.guaranteedDropCount, 5);
  assert.equal(appearance.diagnostics.equippedCount, 5);
  assert.equal(appearance.diagnostics.visibleWeaponAttachmentCount, 1);
  assert.equal(appearance.guaranteedDrops.some((drop) => drop.itemId === 20741), false);
});

test('战斗人形怪派生真实非武器装备附件并恢复 NIF 诊断边界', () => {
  const sourceMob = {
    ...mockMob(30174),
    ...getMob(30174),
  };
  const runtime = runtimeFor(spawnGroup(69, {
    mobs: [spawnLink(691, 30174)],
  }), {
    resolveMob: () => sourceMob,
  });
  const appearance = publicMobEntity(runtime.entities[0]).appearance;

  assert.equal(appearance.attachments.length, 2);
  assert.deepEqual(
    appearance.attachments.map((entry) => ({
      itemId: entry.itemId,
      itemName: entry.itemName,
      sourceSlotName: entry.sourceSlotName,
      targetBoneName: entry.targetBoneName,
      selectorModel: entry.selectorModel,
      selectorTexture: entry.selectorTexture,
      meshUrl: entry.meshUrl,
      textureUrl: entry.textureUrl,
      webRenderReady: entry.webRenderReady,
      notRenderedReason: entry.notRenderedReason,
    })),
    [
      {
        itemId: 40068,
        itemName: '日出战神布护肩',
        sourceSlotName: 'armor_shoulder',
        targetBoneName: 'Dummy_shoulder_l',
        selectorModel: 176,
        selectorTexture: 96,
        meshUrl: '/api/appearance-assets/meshes/0176.json?texture=0096',
        textureUrl: '/api/appearance-assets/textures/0096.png',
        webRenderReady: true,
        notRenderedReason: null,
      },
      {
        itemId: 40068,
        itemName: '日出战神布护肩',
        sourceSlotName: 'armor_shoulder',
        targetBoneName: 'Dummy_shoulder_r',
        selectorModel: 176,
        selectorTexture: 96,
        meshUrl: '/api/appearance-assets/meshes/0176.json?texture=0096',
        textureUrl: '/api/appearance-assets/textures/0096.png',
        webRenderReady: true,
        notRenderedReason: null,
      },
    ],
  );
  assert.equal(appearance.diagnostics.attachmentCount, 2);
  assert.equal(appearance.diagnostics.visibleNonWeaponAttachmentCount, 2);
  assert.equal(appearance.diagnostics.unrenderedNonWeaponAttachmentCount, 0);
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentTargetBoneCounts,
    {
      Dummy_shoulder_l: 1,
      Dummy_shoulder_r: 1,
    },
  );

  const recoveredShoulder = {
    id: 99003,
    name: '恢复后的护肩',
    category: 'armor',
    equipmentSlotMask: 1n << 17n,
    look: {
      model: 135,
      texture: 10,
      effect: 0,
      sound: 0,
      transition: 0,
      objectColor: 0,
      feature: 0,
    },
  };
  const boundary = deriveNpcAppearance({
    ...mockMob(990031),
    name: '边界测试守卫',
    model: 7,
    drops: [{
      slot: 1,
      itemId: 99003,
      probability: 100,
    }],
  }, {
    hasNpcRoles: false,
    lookupItem: (itemId) => (
      Number(itemId) === 99003 ? recoveredShoulder : null
    ),
  }).appearance;

  assert.equal(boundary.attachments.length, 2);
  for (const attachment of boundary.attachments) {
    assert.equal(attachment.selectorModel, 135);
    assert.equal(attachment.webRenderReady, true);
    assert.equal(attachment.notRenderedReason, null);
  }
  assert.equal(boundary.diagnostics.attachmentCount, 2);
  assert.equal(boundary.diagnostics.visibleNonWeaponAttachmentCount, 2);
  assert.equal(boundary.diagnostics.unrenderedNonWeaponAttachmentCount, 0);
  assert.deepEqual(
    boundary.diagnostics.nonWeaponAttachmentUnrenderedReasonCounts,
    {},
  );
  assert.deepEqual(
    boundary.diagnostics.nonWeaponAttachmentTargetBoneCounts,
    {
      Dummy_shoulder_l: 1,
      Dummy_shoulder_r: 1,
    },
  );
});

test('服务职能 NPC 的 100% drops 视为货架库存，不自动全副武装', () => {
  const runtime = runtimeFor(spawnGroup(68, {
    mobs: [spawnLink(681, 51416, { roles: { merchantId: 8 } })],
  }), {
    resolveMob: () => getMob(51416),
  });
  const appearance = runtime.entities[0].appearance;

  assert.equal(appearance.equipmentPolicy, undefined);
  assert.equal(appearance.equippedSlots, undefined);
  assert.equal(appearance.weaponAttachments, undefined);
  assert.deepEqual(appearance.visibleGroups, [
    'Hair03',
    'Head',
    'Ears',
    'Robebody',
    'Longskirt',
    'Gloves01',
    'Boots',
  ]);
});

test('NPC 外观对索引 0、缺失字段、无胡须模型与怪物安全回退', () => {
  const withoutBeards = runtimeFor(spawnGroup(62, {
    mobs: [spawnLink(621, 651)],
  }), {
    resolveMob: () => ({
      ...mockMob(651),
      model: 1,
      type: 'humanoid',
      hairStyle: 1,
      hairColor: 0,
      beardStyle: 1,
      beardColor: 5,
      height: 250,
    }),
  }).entities[0];
  assert.equal(withoutBeards.modelScale, 2.5);
  assert.deepEqual(withoutBeards.appearance.visibleGroups, [
    'Hair02',
    'Head',
    'Ears',
    'Robebody',
    'Longskirt',
    'Gloves01',
    'Boots',
  ]);
  assert.deepEqual(withoutBeards.appearance.colors.hairBeard, []);
  assert.deepEqual(withoutBeards.appearance.fieldBindings.beardStyle, {
    raw: 1,
    group: null,
  });
  assert.deepEqual(
    withoutBeards.appearance.unresolved,
    ['HAIR_COLOR_INDEX_ZERO_UNRESOLVED'],
  );
  assert.deepEqual(withoutBeards.appearance.fallbackReasons, [
    'BEARD_GROUP_UNAVAILABLE_FOR_MODEL',
    'BEARD_COLOR_WITHOUT_VISIBLE_BEARD',
  ]);

  const noEarsAndMissing = runtimeFor(spawnGroup(63, {
    mobs: [spawnLink(631, 652)],
  }), {
    resolveMob: () => ({
      ...mockMob(652),
      model: 10,
      type: 'humanoid',
      hairStyle: undefined,
      hairColor: undefined,
      beardStyle: undefined,
      beardColor: undefined,
      height: undefined,
    }),
  }).entities[0];
  assert.equal(noEarsAndMissing.modelScale, null);
  assert.deepEqual(noEarsAndMissing.appearance.visibleGroups, [
    'Hair01',
    'Head',
    'Robebody',
    'Longskirt',
    'Gloves01',
    'Boots',
  ]);
  assert.deepEqual(
    noEarsAndMissing.appearance.fallbackReasons,
    ['HAIR_STYLE_MISSING_BASE_FALLBACK'],
  );

  const beardIndexZero = runtimeFor(spawnGroup(64, {
    mobs: [spawnLink(641, 653)],
  }), {
    resolveMob: () => ({
      ...mockMob(653),
      model: 19,
      type: 'humanoid',
      hairStyle: 0,
      hairColor: 24,
      beardStyle: 1,
      beardColor: 0,
      height: 10,
    }),
  }).entities[0];
  assert.equal(beardIndexZero.modelScale, 0.25);
  assert.deepEqual(
    beardIndexZero.appearance.visibleGroups,
    [
      'Hair01',
      'Head',
      'Ears',
      'Beard01',
      'Robebody',
      'Longskirt',
      'Gloves01',
      'Boots',
    ],
  );
  assert.deepEqual(
    beardIndexZero.appearance.colors.hairBeard.map((entry) => [
      entry.targetSlotName,
      entry.index,
    ]),
    [['Hair01', 24]],
  );
  assert.deepEqual(
    beardIndexZero.appearance.unresolved,
    ['BEARD_COLOR_INDEX_ZERO_UNRESOLVED'],
  );
  assert.deepEqual(
    beardIndexZero.appearance.fallbackReasons,
    ['HEIGHT_SCALE_CLAMPED'],
  );

  const monster = runtimeFor(spawnGroup(65, {
    mobs: [spawnLink(651, 1006)],
  }), {
    resolveMob: () => ({
      ...mockMob(1006),
      model: 1006,
      type: 'animal',
      hairStyle: 2,
      hairColor: 6,
      beardStyle: 2,
      beardColor: 6,
      height: 200,
    }),
  }).entities[0];
  assert.equal(monster.hairStyle, 2);
  assert.equal(monster.hairColor, 6);
  assert.equal(monster.beardStyle, 2);
  assert.equal(monster.beardColor, 6);
  assert.equal(monster.height, 200);
  assert.equal(monster.modelScale, 2);
  assert.equal(monster.attackRange, 29);
  assert.equal(monster.attackRangeSource, 'zoned-model-dat-x86');
  assert.equal(monster.appearance, null);
  assert.equal(publicMobEntity(monster).appearance, null);

  const invalidHeight = runtimeFor(spawnGroup(66, {
    mobs: [spawnLink(661, 654)],
  }), {
    resolveMob: () => ({
      ...mockMob(654),
      model: 1,
      type: 'humanoid',
      height: 0,
    }),
  }).entities[0];
  assert.equal(invalidHeight.modelScale, null);
  assert.ok(
    invalidHeight.appearance.fallbackReasons.includes('HEIGHT_INVALID_FALLBACK'),
  );
});

test('GameHub 按 6 秒节拍检查重生并广播更新后的 Mob 快照', () => {
  const world = WORLDS.get('120');
  let nowMs = NOW_MS;
  const hub = new GameHub(
    { saveCharacterPosition() {} },
    {
      logger: { error() {} },
      worlds: new Map([[world.id, world]]),
      now: () => nowMs,
      random: () => 0.5,
    },
  );
  const runtime = hub.runtimes.get(world.id);
  const mobRuntime = hub.ensureMobRuntime(runtime);
  assert.equal(mobRuntime.entities.length, 77);

  const messages = [];
  const connection = {
    id: 'connection:test',
    ws: {
      readyState: WebSocket.OPEN,
      send(data) {
        messages.push(JSON.parse(data));
      },
    },
    state: 'active',
    runtime,
    entity: {
      id: 'player:test',
      name: '测试角色',
      color: '#65d6c4',
      x: 585,
      y: 1890,
      level: 1,
      hp: 100,
      maxHp: 100,
      dirX: 0,
      dirY: 0,
    },
    outSeq: 0,
  };
  hub.connections.add(connection);

  hub.broadcastSnapshot(runtime);
  assert.equal(messages.at(-1).payload.mobs.length, 77);
  assert.equal(hub.onlineCount(world.id), 0);

  const entityId = 'mob:1200062';
  assert.equal(mobRuntime.killEntity(entityId, nowMs), true);
  nowMs += 330_000;
  hub.tick();
  assert.equal(runtime.lastMobRepopCheckAt, NOW_MS + 330_000);
  assert.equal(mobRuntime.entities.length, 76);
  hub.broadcastSnapshot(runtime);
  assert.equal(messages.at(-1).payload.mobs.length, 76);

  nowMs += 5_000;
  hub.tick();
  assert.equal(runtime.lastMobRepopCheckAt, NOW_MS + 330_000);
  assert.equal(mobRuntime.entities.length, 76);

  nowMs += 1_000;
  hub.tick();
  assert.equal(runtime.lastMobRepopCheckAt, NOW_MS + 336_000);
  assert.equal(mobRuntime.entities.length, 77);
  assert.equal(mobRuntime.stats.respawns, 1);
  hub.broadcastSnapshot(runtime);
  assert.equal(messages.at(-1).payload.mobs.length, 77);
  assert.ok(
    messages.at(-1).payload.mobs.some((mob) => mob.id === entityId),
  );
});
