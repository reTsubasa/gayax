import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getSpawnGroup,
} from '../src/game-data.js';
import {
  MOB_PRESENTATION_SPACING_POLICY,
  MOB_PRESENTATION_SPACING_SOURCE,
  MOB_SPAWN_LAYOUT_MODE_RELAXED,
  MOB_SPAWN_LAYOUT_MODE_STRICT,
  MOB_STRICT_SPAWN_LAYOUT_ENV,
  ZoneMobRuntime,
  createZoneMobRuntime,
  resolveStrictSpawnLayoutOption,
} from '../src/mob-runtime.js';
import { WORLDS } from '../src/worlds.js';

const NOW_MS = 10_000;

const MOBS = new Map([
  [1, {
    id: 1,
    name: '站位测试怪',
    level: { min: 1, max: 1 },
    resources: { hp: 50 },
    model: 1,
    type: 'humanoid',
    positionType: 'randomwalk',
  }],
]);

function spawnLink(npcSpawnId, mobId = 1) {
  return {
    npcSpawnId,
    mobId,
    weight: 100,
    heading: 0,
    roles: {},
  };
}

function spawnGroup(id, {
  x = id * 20,
  y = 0,
  z = 5,
  radius = 0,
  respawnSeconds = 5,
  linkMobFlag = 0,
  linkMobRadius = 0,
  mobs = [spawnLink(id * 10)],
} = {}) {
  return {
    id,
    zoneId: 999,
    eventId: 0,
    x: id * 100 + x,
    y,
    z,
    localX: x,
    localY: y,
    radius,
    respawnSeconds,
    type: 'SPAWN_NPC',
    patrolPathId: 0,
    heading: 45,
    linkMobFlag,
    linkMobRadius,
    territoryRadius: 0,
    mobs,
  };
}

function sequenceRandom(values) {
  let index = 0;
  return () => {
    const value = values[index];
    index += 1;
    if (!Number.isFinite(value)) {
      throw new Error('测试随机序列已耗尽');
    }
    return value;
  };
}

function runtimeFor(groups, options = {}) {
  return new ZoneMobRuntime({
    spawnGroups: groups,
    resolveMob: (mobId) => MOBS.get(mobId) ?? {
      id: mobId,
      name: `怪物 ${mobId}`,
      level: { min: 1, max: 1 },
      resources: { hp: 50 },
      model: mobId,
      type: 'humanoid',
      positionType: 'randomwalk',
    },
    random: () => 0.5,
    now: () => NOW_MS,
    ...options,
  });
}

function byId(runtime, id) {
  const entity = runtime.entities.find((candidate) => candidate.id === id);
  assert.ok(entity, `缺少实体 ${id}`);
  return entity;
}

test('默认 relaxed-slot 疏散稠密刷点并同步空间桶、home 与展示坐标', () => {
  const runtime = runtimeFor([
    spawnGroup(1, { x: 0 }),
    spawnGroup(2, { x: 20 }),
    spawnGroup(3, { x: 40 }),
  ], { bucketSize: 32 });
  assert.equal(runtime.strictSpawnLayout, false);
  assert.equal(runtime.entities.length, 3);
  assert.equal(runtime.stats.spawnLayoutMode, MOB_SPAWN_LAYOUT_MODE_RELAXED);
  assert.equal(runtime.stats.spawnLayoutSource, MOB_PRESENTATION_SPACING_SOURCE);
  assert.equal(runtime.stats.spawnLayoutPolicy, MOB_PRESENTATION_SPACING_POLICY);
  assert.ok(runtime.stats.spawnLayoutMovedEntities >= 2);
  assert.ok(runtime.stats.spawnLayoutSlotReuses === 0);
  assert.equal(runtime.stats.spawnLayoutUnplacedEntities, 0);
  assert.ok(
    runtime.presentationLayout.diagnostics.remainingMinimumDistance
      > runtime.presentationLayout.diagnostics.initialMinimumDistance,
  );

  const first = byId(runtime, 'mob:1');
  assert.equal(first.sourceTableX, 0);
  assert.equal(first.sourceTableY, 0);
  assert.equal(first.sourceHomeX, 0);
  assert.equal(first.sourceHomeY, 0);
  assert.equal(first.sourceX, 0);
  assert.equal(first.sourceY, 0);
  assert.ok(first.x < -10);
  assert.equal(first.homeX, first.x);
  assert.equal(first.homeY, first.y);
  assert.equal(first.presentationX, first.x);
  assert.equal(first.presentationY, first.y);
  assert.ok(first.presentationDisplacement > 10);
  assert.equal(first.placementMode, MOB_SPAWN_LAYOUT_MODE_RELAXED);
  assert.equal(first.placementSlotKey, first.id);
  assert.deepEqual(
    runtime.queryNear(first.x, first.y, 1).map((entity) => entity.id),
    ['mob:1'],
  );
  assert.equal(runtime.queryNear(0, 0, 1).some((entity) => entity.id === 'mob:1'), false);
  assert.equal(
    runtime.queryNear(first.x, first.y, 1_000).length,
    3,
  );
});

test('strictSpawnLayout 严格保留 1:1 原坐标，并支持环境变量与显式覆盖', () => {
  const groups = [
    spawnGroup(1, { x: 0 }),
    spawnGroup(2, { x: 2 }),
  ];
  const strict = runtimeFor(groups, {
    strictSpawnLayout: true,
  });
  assert.equal(strict.strictSpawnLayout, true);
  assert.equal(strict.stats.spawnLayoutMode, MOB_SPAWN_LAYOUT_MODE_STRICT);
  assert.equal(strict.stats.spawnLayoutMovedEntities, 0);
  for (const entity of strict.entities) {
    assert.equal(entity.x, entity.sourceX);
    assert.equal(entity.y, entity.sourceY);
    assert.equal(entity.x, entity.homeX);
    assert.equal(entity.y, entity.homeY);
    assert.equal(entity.presentationX, entity.x);
    assert.equal(entity.presentationY, entity.y);
    assert.equal(entity.presentationDisplacement, 0);
    assert.equal(entity.placementMode, MOB_SPAWN_LAYOUT_MODE_STRICT);
  }
  assert.equal(strictQueryNear(strict, 0, 0), 1);
  assert.equal(strictQueryNear(strict, 2, 0), 1);

  const fromEnv = runtimeFor(groups, {
    env: { [MOB_STRICT_SPAWN_LAYOUT_ENV]: '1' },
  });
  assert.equal(fromEnv.strictSpawnLayout, true);
  assert.equal(fromEnv.stats.spawnLayoutMovedEntities, 0);
  assert.equal(
    resolveStrictSpawnLayoutOption(undefined, {
      [MOB_STRICT_SPAWN_LAYOUT_ENV]: 'true',
    }),
    true,
  );
  assert.equal(
    resolveStrictSpawnLayoutOption(false, {
      [MOB_STRICT_SPAWN_LAYOUT_ENV]: '1',
    }),
    false,
  );
  const explicitRelaxed = runtimeFor(groups, {
    strictSpawnLayout: false,
    env: { [MOB_STRICT_SPAWN_LAYOUT_ENV]: '1' },
  });
  assert.equal(explicitRelaxed.strictSpawnLayout, false);
  assert.ok(explicitRelaxed.stats.spawnLayoutMovedEntities > 0);
});

function strictQueryNear(runtime, x, y) {
  return runtime.entities.filter(
    (entity) => Math.hypot(entity.x - x, entity.y - y) <= 1,
  ).length;
}

test('LinkMob 成员作为刚性组共享位移，队形与内部间距保持不变', () => {
  const runtime = runtimeFor([
    spawnGroup(1, {
      x: 0,
      linkMobFlag: 1,
      linkMobRadius: 4,
      mobs: [
        spawnLink(101),
        spawnLink(102),
        spawnLink(103),
      ],
    }),
    spawnGroup(2, {
      x: 6,
      linkMobFlag: 1,
      linkMobRadius: 4,
      mobs: [spawnLink(201), spawnLink(202)],
    }),
  ], {
    random: sequenceRandom([
      0.25, 0.75,
      0.75, 0.25,
      0.5, 0.5,
      0.25, 0.75,
      0.5, 0.5,
    ]),
  });
  assert.equal(runtime.entities.length, 5);
  assert.equal(runtime.stats.spawnLayoutRigidGroups, 2);
  const first = runtime.entities.filter((entity) => entity.spawnGroupId === 1);
  const second = runtime.entities.filter((entity) => entity.spawnGroupId === 2);
  for (const group of [first, second]) {
    const leader = group.find((entity) => entity.isChief);
    assert.ok(leader);
    for (const member of group) {
      assert.ok(Math.abs(member.x - member.sourceX - (leader.x - leader.sourceX)) < 1e-9);
      assert.ok(Math.abs(member.y - member.sourceY - (leader.y - leader.sourceY)) < 1e-9);
      assert.ok(
        Math.abs(
          Math.hypot(member.x - leader.x, member.y - leader.y)
            - Math.hypot(member.sourceX - leader.sourceX, member.sourceY - leader.sourceY),
        ) < 0.002,
      );
      assert.equal(member.homeX, member.x);
      assert.equal(member.homeY, member.y);
    }
  }
  assert.ok(first[0].presentationDisplacement > 0);
  assert.ok(second[0].presentationDisplacement > 0);
});

test('死亡重生复用同一 slot，即使源采样重新随机且 source 证据更新', () => {
  const runtime = runtimeFor([
    spawnGroup(1, {
      x: 100,
      y: 0,
      radius: 20,
      respawnSeconds: 5,
      linkMobFlag: 1,
      mobs: [spawnLink(101)],
    }),
    spawnGroup(2, {
      x: 125,
      y: 0,
      respawnSeconds: 5,
      linkMobFlag: 1,
      mobs: [spawnLink(201)],
    }),
  ], {
    random: sequenceRandom([0.95, 0.5, 0.1, 0.5]),
  });
  const initial = byId(runtime, 'mob:1:101');
  assert.equal(initial.sourceTableX, 100);
  assert.equal(initial.sourceX, 118);
  assert.equal(initial.sourceY, 0);
  assert.ok(initial.presentationDisplacement > 0);
  const initialSlot = {
    x: initial.x,
    y: initial.y,
    placementSlotKey: initial.placementSlotKey,
  };
  const initialGroup2 = byId(runtime, 'mob:2:201');
  const secondSlot = { x: initialGroup2.x, y: initialGroup2.y };

  assert.equal(runtime.killEntity(initial.id, NOW_MS), true);
  assert.equal(runtime.tick(NOW_MS + 5_000).spawnedGroups, 1);
  const respawned = byId(runtime, 'mob:1:101');
  assert.notEqual(respawned, initial);
  assert.equal(respawned.sourceTableX, 100);
  assert.equal(respawned.sourceX, 84);
  assert.equal(respawned.sourceY, 0);
  assert.equal(respawned.sourceHomeX, 84);
  assert.equal(respawned.x, initialSlot.x);
  assert.equal(respawned.y, initialSlot.y);
  assert.equal(respawned.homeX, initialSlot.x);
  assert.equal(respawned.homeY, initialSlot.y);
  assert.equal(respawned.placementSlotKey, initialSlot.placementSlotKey);
  assert.equal(respawned.presentationX, initialSlot.x);
  assert.equal(respawned.presentationY, initialSlot.y);
  assert.equal(runtime.stats.spawnLayoutSlotReuses, 1);
  assert.equal(byId(runtime, 'mob:2:201').x, secondSlot.x);
  assert.equal(byId(runtime, 'mob:2:201').y, secondSlot.y);
  assert.equal(
    runtime.queryNear(respawned.x, respawned.y, 1).includes(respawned),
    true,
  );
  assert.ok(
    Math.hypot(respawned.x - respawned.sourceX, respawned.y - respawned.sourceY) > 1,
  );
  assert.equal(runtime.queryNear(84, 0, 0.25).includes(respawned), false);
});

test('Zone199 默认真实刷点疏散保留原表证据并给出可复验统计', () => {
  const runtime = createZoneMobRuntime('199', { random: () => 0.5 });
  const world = WORLDS.get('199');
  assert.equal(runtime.entities.length, 2758);
  assert.equal(runtime.strictSpawnLayout, false);
  assert.equal(runtime.stats.spawnLayoutMode, MOB_SPAWN_LAYOUT_MODE_RELAXED);
  assert.equal(runtime.stats.spawnLayoutUnplacedEntities, 0);
  assert.ok(runtime.stats.spawnLayoutMovedEntities > 1_500);
  assert.ok(runtime.stats.spawnLayoutMaxDisplacement <= 120);
  assert.ok(runtime.stats.spawnLayoutRigidGroups >= 50);
  assert.ok(
    runtime.stats.spawnLayoutOverlapPairsAfter
      < runtime.stats.spawnLayoutOverlapPairsBefore,
  );
  assert.ok(
    runtime.stats.spawnLayoutMaxOverlapAfter
      < runtime.stats.spawnLayoutMaxOverlapBefore,
  );
  assert.ok(
    runtime.presentationLayout.diagnostics.remainingMinimumDistance
      > runtime.presentationLayout.diagnostics.initialMinimumDistance,
  );

  for (const entity of runtime.entities) {
    const group = getSpawnGroup(entity.spawnGroupId);
    assert.ok(group);
    assert.equal(entity.sourceZoneId, 199);
    assert.equal(entity.sourceTableX, group.localX);
    assert.equal(entity.sourceTableY, group.localY);
    assert.equal(entity.sourceTableZ, group.z);
    assert.equal(entity.sourceTableRadius, group.radius);
    assert.equal(entity.sourceWorldX, group.x);
    assert.equal(entity.sourceWorldY, group.y);
    assert.equal(entity.sourceHomeX, entity.sourceX);
    assert.equal(entity.sourceHomeY, entity.sourceY);
    assert.equal(entity.homeX, entity.x);
    assert.equal(entity.homeY, entity.y);
    assert.equal(entity.presentationX, entity.x);
    assert.equal(entity.presentationY, entity.y);
    assert.ok(entity.x >= 0 && entity.x <= world.width);
    assert.ok(entity.y >= 0 && entity.y <= world.height);
    assert.ok(entity.presentationDisplacement <= 120.01);
    assert.equal(entity.placementMode, MOB_SPAWN_LAYOUT_MODE_RELAXED);
    assert.equal(entity.placementSource, MOB_PRESENTATION_SPACING_SOURCE);
    assert.equal(entity.placementPolicy, MOB_PRESENTATION_SPACING_POLICY);
  }

  const spawn = world.spawn;
  const village = runtime.entities.filter((entity) => (
    Math.hypot(entity.sourceTableX - spawn.x, entity.sourceTableY - spawn.y) <= 500
  ));
  const movedVillage = village.filter((entity) => entity.presentationDisplacement > 0);
  assert.ok(village.length >= 50);
  assert.ok(movedVillage.length >= 40);
  const meanVillageDisplacement = village.reduce(
    (sum, entity) => sum + entity.presentationDisplacement,
    0,
  ) / village.length;
  assert.ok(meanVillageDisplacement > 20);
  assert.ok(meanVillageDisplacement <= 60);
  assert.ok(
    Math.max(...village.map((entity) => entity.presentationDisplacement)) <= 120,
  );
});
