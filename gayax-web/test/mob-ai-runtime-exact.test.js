import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveMobAiProfile } from '../src/mob-ai.js';
import {
  DEFAULT_INITIAL_HATE,
  ENGAGED_STATUS_FLAG,
} from '../src/mob-ai-exact.js';
import {
  MOB_HATE_DECAY_MODIFIER_MODE,
  ZoneMobRuntime,
} from '../src/mob-runtime.js';

const NOW_MS = 2_000_000;

function makeMob(id, overrides = {}) {
  return {
    id,
    name: `精确 AI 测试怪 ${id}`,
    level: { min: 80, max: 80 },
    resources: { hp: 500 },
    stats: { met: 80 },
    ac: 0,
    wimpyRate: 0,
    runSpeed: 100,
    handDamage: { min: 10, max: 20 },
    delay: 100,
    aggroRange: 50,
    chaseRange: 160,
    helpRange: 40,
    subclass: 'dummy',
    type: 'etc',
    positionType: 'fixed',
    model: id,
    drops: [],
    factionGroups: [],
    ...overrides,
  };
}

function spawnLink(npcSpawnId, mobId, patch = {}) {
  return {
    npcSpawnId,
    mobId,
    weight: 100,
    heading: 0,
    roles: {},
    ...patch,
  };
}

function spawnGroup(id, mobs, patch = {}) {
  return {
    id,
    zoneId: 999,
    eventId: 0,
    localX: 100,
    localY: 0,
    z: 1,
    radius: 0,
    respawnSeconds: 30,
    type: 'SPAWN_NPC',
    patrolPathId: 0,
    heading: 0,
    linkMobFlag: 0,
    linkMobRadius: 0,
    territoryRadius: 1000,
    mobs,
    ...patch,
  };
}

function createRuntime({ mobs, groups, options = {} }) {
  const mobById = new Map(mobs.map((mob) => [mob.id, mob]));
  return new ZoneMobRuntime({
    spawnGroups: groups,
    resolveMob: (mobId) => mobById.get(mobId) ?? null,
    random: () => 0.5,
    now: () => NOW_MS,
    initialSpawning: true,
    ...options,
  });
}

function makePlayer(id, x, y = 0) {
  return {
    id,
    x,
    y,
    hp: 100,
    maxHp: 100,
    dead: false,
    protectedUntil: null,
  };
}

function directMove(entity, dx, dy) {
  entity.x += dx;
  entity.y += dy;
  return { x: entity.x, y: entity.y };
}

test('MET 精确缩放索敌与追击范围，缺失或 null 回退原规则，0 范围保持被动', () => {
  const exact = createRuntime({
    mobs: [makeMob(1)],
    groups: [spawnGroup(1, [spawnLink(11, 1)])],
  });
  const mob = exact.entities[0];
  assert.equal(mob.met, 80);
  assert.equal(mob.rawAggroRange, 50);
  assert.equal(mob.rawChaseRange, 160);
  const profile = resolveMobAiProfile(mob);
  assert.equal(profile.aggroRadius, 110);
  assert.equal(profile.chaseRadius, 352);
  assert.equal(profile.leashRadius, 352);

  const outside = makePlayer('player:outside', 211);
  assert.deepEqual(exact.stepAi({
    now: NOW_MS,
    dt: 0.1,
    players: [outside],
    canTarget: () => true,
    move: directMove,
  }), []);
  assert.equal(mob.aggroTargetId, null);
  assert.deepEqual(mob.hates, []);

  const inside = makePlayer('player:inside', 209);
  exact.stepAi({
    now: NOW_MS,
    dt: 0.1,
    players: [inside],
    canTarget: () => true,
    move: directMove,
  });
  assert.equal(mob.aggroTargetId, inside.id);
  assert.equal(mob.hates.length, 1);
  assert.equal(mob.hates[0].rawHate, DEFAULT_INITIAL_HATE);
  assert.equal(mob.hates[0].finalHate, DEFAULT_INITIAL_HATE);

  for (const stats of [{}, { met: null }, { met: '' }]) {
    const fallback = createRuntime({
      mobs: [makeMob(2, { stats })],
      groups: [spawnGroup(2, [spawnLink(21, 2)])],
    });
    const fallbackProfile = resolveMobAiProfile(fallback.entities[0]);
    assert.equal(fallback.entities[0].met, null);
    assert.equal(fallbackProfile.aggroRadius, 50);
    assert.equal(fallbackProfile.chaseRadius, 160);
  }

  const passive = createRuntime({
    mobs: [makeMob(3, { aggroRange: 0 })],
    groups: [spawnGroup(3, [spawnLink(31, 3)])],
  });
  assert.equal(resolveMobAiProfile(passive.entities[0]).aggroRadius, 0);
  passive.stepAi({
    now: NOW_MS,
    dt: 0.1,
    players: [makePlayer('player:near-passive', 120)],
    canTarget: () => true,
    move: directMove,
  });
  assert.equal(passive.entities[0].aggroTargetId, null);
  assert.deepEqual(passive.entities[0].hates, []);
});

test('首次受击创建 10 仇恨，重复攻击不累加，第二攻击者只补仇恨不换目标', () => {
  const runtime = createRuntime({
    mobs: [makeMob(10)],
    groups: [spawnGroup(10, [spawnLink(101, 10)])],
  });
  const mob = runtime.entities[0];

  const first = runtime.damageEntity(mob.id, 10, NOW_MS, 101);
  assert.equal(first.ok, true);
  assert.equal(first.hateAction.created, true);
  assert.equal(first.linkMobHelp, null);
  assert.equal(mob.aggroTargetId, 101);
  assert.equal(mob.aiState, 'chase');
  assert.equal(mob.hates.length, 1);
  assert.equal(mob.hates[0].targetId, 101);
  assert.equal(mob.hates[0].rawHate, 10);
  assert.equal(mob.hates[0].finalHate, 10);
  assert.equal(mob.aiFlags & ENGAGED_STATUS_FLAG, ENGAGED_STATUS_FLAG);

  const repeat = runtime.damageEntity(mob.id, 10, NOW_MS + 100, 101);
  assert.equal(repeat.hateAction.created, false);
  assert.equal(repeat.hateAction.changed, false);
  assert.equal(mob.hates.length, 1);
  assert.equal(mob.hates[0].rawHate, 10);

  mob.aiState = 'attack';
  const other = runtime.damageEntity(mob.id, 10, NOW_MS + 200, '202');
  assert.equal(other.hateAction.created, true);
  assert.equal(mob.aggroTargetId, 101);
  assert.equal(mob.aiState, 'attack');
  assert.equal(mob.lastAttackerId, '202');
  assert.deepEqual(
    mob.hates.map(({ targetId, rawHate, finalHate }) => ({
      targetId,
      rawHate,
      finalHate,
    })),
    [
      { targetId: 101, rawHate: 10, finalHate: 10 },
      { targetId: '202', rawHate: 10, finalHate: 10 },
    ],
  );
  assert.equal(runtime.stats.hateRecords, 2);
});

test('LinkMob 受击唤来空闲成员，已战斗成员只补仇恨，NPC 成员跳过', () => {
  const runtime = createRuntime({
    mobs: [
      makeMob(20),
      makeMob(21),
      makeMob(22),
      makeMob(23),
    ],
    groups: [spawnGroup(20, [
      spawnLink(201, 20),
      spawnLink(202, 21),
      spawnLink(203, 22),
      spawnLink(204, 23, { roles: { merchantId: 8 } }),
    ], {
      linkMobFlag: 1,
      linkMobRadius: 2,
    })],
  });
  const [attacked, engaged, idle, merchant] = runtime.entities;
  const otherTarget = 'player:other';
  engaged.aggroTargetId = otherTarget;
  engaged.aiState = 'attack';
  engaged.aiFlags = ENGAGED_STATUS_FLAG;
  runtime.aggroEntityIds.add(engaged.id);

  const result = runtime.damageEntity(attacked.id, 10, NOW_MS, 301);
  assert.equal(result.hateAction.created, true);
  assert.equal(result.linkMobHelp.triggered, true);
  assert.equal(result.linkMobHelp.switched, 1);
  assert.equal(result.linkMobHelp.hateOnly, 1);
  assert.equal(result.linkMobHelp.distanceCheckApplied, false);
  assert.equal(result.linkMobHelp.slotOrder, 'web-active-entity-order');
  assert.equal(result.linkMobHelp.createdHateNodes, 2);
  assert.deepEqual(
    result.linkMobHelp.assignments.map(({ action }) => action),
    [
      'skip-self',
      'record-hate-only',
      'record-hate-and-switch',
      'skip-invalid',
    ],
  );

  assert.equal(attacked.aggroTargetId, 301);
  assert.equal(attacked.aiState, 'chase');
  assert.equal(engaged.aggroTargetId, otherTarget);
  assert.equal(engaged.aiState, 'attack');
  assert.ok(engaged.hates.some((node) => node.targetId === 301 && node.rawHate === 10));
  assert.equal(idle.aggroTargetId, 301);
  assert.equal(idle.aiState, 'chase');
  assert.equal(idle.aiFlags & ENGAGED_STATUS_FLAG, ENGAGED_STATUS_FLAG);
  assert.equal(idle.helpSuppressionCount, 1);
  assert.ok(idle.hates.some((node) => node.targetId === 301 && node.rawHate === 10));
  assert.equal(merchant.aggroTargetId, null);
  assert.deepEqual(merchant.hates, []);
  assert.equal(runtime.aggroEntityIds.has(idle.id), true);
  assert.equal(runtime.aggroEntityIds.has(merchant.id), false);
  assert.equal(runtime.stats.linkMobHelpTriggers, 1);
  assert.equal(runtime.stats.linkMobHelpSwitches, 1);
  assert.equal(runtime.stats.linkMobHelpHateOnly, 1);
});

test('等级低于 20 不主动索敌或响应 LinkMob 求援，受击后正常追击并进入攻击动作', () => {
  const passiveRuntime = createRuntime({
    mobs: [makeMob(24, { level: { min: 1, max: 1 } })],
    groups: [spawnGroup(24, [spawnLink(241, 24)])],
  });
  const passiveMob = passiveRuntime.entities[0];
  const passivePlayer = makePlayer('player:passive-target', 120, 0);
  assert.equal(passiveMob.selectedLevel, 1);

  assert.deepEqual(passiveRuntime.stepAi({
    now: NOW_MS,
    dt: 0.1,
    players: [passivePlayer],
    canTarget: () => true,
    move: directMove,
  }), []);
  assert.equal(passiveMob.aggroTargetId, null);
  assert.equal(passiveMob.aiState, 'idle');
  assert.deepEqual(passiveMob.hates, []);

  const hit = passiveRuntime.damageEntity(
    passiveMob.id,
    10,
    NOW_MS,
    passivePlayer.id,
  );
  assert.equal(hit.ok, true);
  assert.equal(passiveMob.aggroTargetId, passivePlayer.id);
  assert.equal(passiveMob.aiState, 'chase');
  assert.ok(passiveMob.hates.some((node) => node.targetId === passivePlayer.id));

  const counterActions = passiveRuntime.stepAi({
    now: NOW_MS + 100,
    dt: 0.1,
    players: [passivePlayer],
    canTarget: () => true,
    move: directMove,
  });
  assert.equal(counterActions.length, 1);
  assert.equal(counterActions[0].attackTargetId, passivePlayer.id);
  assert.equal(counterActions[0].attackTarget, passivePlayer);
  assert.equal(passiveMob.aiState, 'attack');

  const linkedRuntime = createRuntime({
    mobs: [
      makeMob(250, { level: { min: 1, max: 1 } }),
      makeMob(251, { level: { min: 1, max: 1 } }),
      makeMob(252),
    ],
    groups: [spawnGroup(250, [
      spawnLink(2501, 250),
      spawnLink(2502, 251),
      spawnLink(2503, 252),
    ], {
      linkMobFlag: 1,
      linkMobRadius: 2,
    })],
  });
  const [attackedPassive, idlePassive, highLevelHelper] = linkedRuntime.entities;
  const helpResult = linkedRuntime.damageEntity(
    attackedPassive.id,
    10,
    NOW_MS,
    'player:linked-attacker',
  );
  assert.equal(helpResult.linkMobHelp.triggered, true);
  assert.equal(helpResult.linkMobHelp.passiveSkipped, 1);
  assert.equal(helpResult.linkMobHelp.switched, 1);
  assert.deepEqual(
    helpResult.linkMobHelp.assignments.map(({ action }) => action),
    [
      'skip-self',
      'skip-passive',
      'record-hate-and-switch',
    ],
  );
  assert.equal(attackedPassive.aggroTargetId, 'player:linked-attacker');
  assert.equal(idlePassive.aggroTargetId, null);
  assert.deepEqual(idlePassive.hates, []);
  assert.equal(idlePassive.aiState, 'idle');
  assert.equal(highLevelHelper.aggroTargetId, 'player:linked-attacker');
  assert.equal(highLevelHelper.aiState, 'chase');
  assert.equal(linkedRuntime.stats.linkMobHelpPassiveSkipped, 1);
});

test('每 60 次 AI tick 按 MET 衰减仇恨，缺失 MET 时跳过并显式记录兼容修正', () => {
  const runtime = createRuntime({
    mobs: [makeMob(30)],
    groups: [spawnGroup(30, [spawnLink(301, 30)])],
  });
  const mob = runtime.entities[0];
  const player = makePlayer('player:decay', 120);
  runtime.damageEntity(mob.id, 10, NOW_MS, player.id);
  mob.lastAttackAt = NOW_MS;

  function stepAi(times) {
    for (let index = 0; index < times; index += 1) {
      runtime.stepAi({
        now: NOW_MS,
        dt: 0.05,
        players: [player],
        canTarget: () => true,
        move: directMove,
      });
    }
  }

  stepAi(59);
  assert.equal(runtime.aiTick, 59);
  assert.equal(mob.hates[0].rawHate, 10);
  assert.equal(mob.hates[0].finalHate, 10);
  assert.equal(runtime.stats.hateDecayTicks, 0);

  stepAi(1);
  assert.equal(runtime.aiTick, 60);
  assert.equal(mob.hates[0].rawHate, 7);
  assert.equal(mob.hates[0].finalHate, 7);
  assert.equal(mob.hates[0].lastDecay.aiTick, 60);
  assert.equal(mob.hates[0].lastDecay.rawBefore, 10);
  assert.equal(
    mob.hates[0].lastDecay.modifierMode,
    MOB_HATE_DECAY_MODIFIER_MODE,
  );
  assert.equal(runtime.stats.hateDecayTicks, 1);
  assert.equal(runtime.stats.hateDecayNodes, 1);
  assert.equal(runtime.stats.hateDecayModifierMode, MOB_HATE_DECAY_MODIFIER_MODE);

  stepAi(60);
  assert.equal(runtime.aiTick, 120);
  assert.equal(mob.hates[0].rawHate, 5);
  assert.equal(mob.hates[0].finalHate, 5);
  assert.equal(runtime.stats.hateDecayTicks, 2);
  assert.equal(runtime.stats.hateDecayNodes, 2);

  const missingMet = createRuntime({
    mobs: [makeMob(31, { stats: {} })],
    groups: [spawnGroup(31, [spawnLink(311, 31)])],
  });
  const missingMob = missingMet.entities[0];
  const missingPlayer = makePlayer('player:missing-met', 120);
  missingMet.damageEntity(missingMob.id, 10, NOW_MS, missingPlayer.id);
  for (let index = 0; index < 60; index += 1) {
    missingMet.stepAi({
      now: NOW_MS,
      dt: 0.05,
      players: [missingPlayer],
      canTarget: () => true,
      move: directMove,
    });
  }
  assert.equal(missingMob.hates[0].rawHate, 10);
  assert.equal(missingMet.stats.hateDecayTicks, 1);
  assert.equal(missingMet.stats.hateDecaySkippedMissingMet, 1);
});

test('clearAggroForPlayer 只删非当前目标仇恨，当前目标保留原有脱战清理', () => {
  const runtime = createRuntime({
    mobs: [makeMob(40)],
    groups: [spawnGroup(40, [spawnLink(401, 40)])],
  });
  const mob = runtime.entities[0];
  runtime.damageEntity(mob.id, 10, NOW_MS, 501);
  runtime.damageEntity(mob.id, 10, NOW_MS + 100, 502);
  mob.aiState = 'attack';

  assert.equal(runtime.clearAggroForPlayer(502, NOW_MS + 200), 0);
  assert.equal(mob.aggroTargetId, 501);
  assert.equal(mob.aiState, 'attack');
  assert.deepEqual(mob.hates.map((node) => node.targetId), [501]);
  assert.equal(runtime.stats.hateNodesCleared, 1);

  assert.equal(runtime.clearAggroForPlayer('501', NOW_MS + 300), 1);
  assert.equal(mob.aggroTargetId, null);
  assert.equal(mob.aiState, 'evade');
  assert.deepEqual(mob.hates, []);
  assert.equal(mob.aiFlags, 0);
  assert.equal(mob.helpSuppressionCount, 0);
  assert.equal(runtime.aggroEntityIds.has(mob.id), false);
  assert.equal(runtime.stats.hateNodesCleared, 2);

  const evading = runtime.entities[0];
  const ignored = runtime.damageEntity(evading.id, 1, NOW_MS + 400, 503);
  assert.equal(ignored.hateAction, null);
  assert.equal(ignored.linkMobHelp, null);
  assert.equal(evading.aggroTargetId, null);
  assert.equal(evading.aiState, 'evade');
  assert.deepEqual(evading.hates, []);
});

test('死亡与重生清理仇恨、目标和接敌标记，重生实体从空状态开始', () => {
  let nowMs = NOW_MS;
  const runtime = createRuntime({
    mobs: [makeMob(50)],
    groups: [spawnGroup(50, [spawnLink(501, 50)], {
      respawnSeconds: 10,
    })],
    options: { now: () => nowMs },
  });
  const dead = runtime.entities[0];
  runtime.damageEntity(dead.id, 10, nowMs, 601);
  assert.equal(dead.aggroTargetId, 601);
  assert.ok(dead.hates.length > 0);

  assert.equal(runtime.killEntity(dead.id, nowMs), true);
  assert.equal(dead.aggroTargetId, null);
  assert.deepEqual(dead.hates, []);
  assert.equal(dead.aiFlags, 0);
  assert.equal(dead.helpSuppressionCount, 0);

  nowMs += 10_000;
  assert.equal(runtime.tick(nowMs).spawnedGroups, 1);
  const respawned = runtime.entities[0];
  assert.notEqual(respawned, dead);
  assert.equal(respawned.aggroTargetId, null);
  assert.deepEqual(respawned.hates, []);
  assert.equal(respawned.aiFlags, 0);
  assert.equal(respawned.runtimeFlags, 0);
  assert.equal(respawned.helpSuppressionCount, 0);
  assert.equal(respawned.met, 80);
});
