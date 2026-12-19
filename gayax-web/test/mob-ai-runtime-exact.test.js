import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveMobAiProfile } from '../src/mob-ai.js';
import {
  DEFAULT_INITIAL_HATE,
  ENGAGED_STATUS_FLAG,
} from '../src/mob-ai-exact.js';
import { GAYAX_MOB_DEFINITIONS } from '../src/game-data.js';
import { resolveMobMoveSpeed } from '../src/movement.js';
import {
  MOB_HATE_COMPAT_DEFAULT_SOURCE,
  MOB_HATE_DECAY_MODIFIER_MODE,
  MOB_HATE_EXPLICIT_RESOLVER_SOURCE,
  MOB_HATE_FIELD_MAPPING_MODE,
  MOB_HATE_MISSING_RUN_SPEED_SOURCE,
  MOB_HATE_RUNTIME_DERIVED_SOURCE,
  MOB_HATE_SELECTION_MODE,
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

function makePlayer(id, x, y = 0, patch = {}) {
  return {
    id,
    x,
    y,
    z: 1,
    hp: 100,
    maxHp: 100,
    level: 1,
    dead: false,
    protectedUntil: null,
    ...patch,
  };
}

function directMove(entity, dx, dy) {
  entity.x += dx;
  entity.y += dy;
  return { x: entity.x, y: entity.y };
}

test('全量原表负 runSpeed 与 fixed/statue 实体均解析为静止', () => {
  const negativeSpeedMobs = GAYAX_MOB_DEFINITIONS.filter(
    (mob) => Number(mob.runSpeed) < 0,
  );
  const fixedOrStatueMobs = GAYAX_MOB_DEFINITIONS.filter(
    (mob) => mob.positionType === 'fixed' || mob.positionType === 'statue',
  );
  assert.equal(negativeSpeedMobs.length, 29);
  assert.equal(fixedOrStatueMobs.length, 38);
  for (const mob of [...negativeSpeedMobs, ...fixedOrStatueMobs]) {
    const profile = resolveMobMoveSpeed({
      runSpeed: mob.runSpeed,
      hp: 100,
      maxHp: 100,
      positionType: mob.positionType,
    });
    assert.equal(
      profile.effectiveMoveSpeed,
      0,
      `${mob.id}/${mob.positionType}/${mob.runSpeed}`,
    );
    assert.equal(profile.worldUnitsPerSecond, 0);
  }
});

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
  assert.equal(profile.aggroDetectionRadius, 50);
  assert.equal(profile.chaseRadius, 352);
  assert.equal(profile.leashRadius, 352);

  const outside = makePlayer('player:outside-raw-range', 151);
  assert.deepEqual(exact.stepAi({
    now: NOW_MS,
    dt: 0.1,
    players: [outside],
    canTarget: () => true,
    move: directMove,
  }), []);
  assert.equal(mob.aggroTargetId, null);
  assert.deepEqual(mob.hates, []);

  const inside = makePlayer('player:inside-raw-range', 149);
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

  const scaledHateRuntime = createRuntime({
    mobs: [makeMob(4, {
      positionType: 'randomwalk',
      runSpeed: 127,
    })],
    groups: [spawnGroup(4, [spawnLink(41, 4)])],
  });
  const scaledHateMob = scaledHateRuntime.entities[0];
  const scaledHateTarget = makePlayer('player:met-scaled-hate', 209);
  scaledHateRuntime.damageEntity(
    scaledHateMob.id,
    10,
    NOW_MS,
    scaledHateTarget.id,
  );
  scaledHateRuntime.stepAi({
    now: NOW_MS,
    dt: 0.1,
    players: [scaledHateTarget],
    canTarget: () => true,
    move: directMove,
  });
  assert.equal(scaledHateMob.aggroTargetId, scaledHateTarget.id);
  assert.equal(scaledHateMob.aiState, 'chase');
  assert.equal(scaledHateMob.lastHateSelection.mode, 'hate');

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

test('首次受击创建初始 10 并累加精确伤害仇恨，第二攻击者只补仇恨不换目标', () => {
  const runtime = createRuntime({
    mobs: [makeMob(10)],
    groups: [spawnGroup(10, [spawnLink(101, 10)])],
  });
  const mob = runtime.entities[0];

  const first = runtime.damageEntity(mob.id, 10, NOW_MS, 101);
  assert.equal(first.ok, true);
  assert.equal(first.hateAction.created, true);
  assert.equal(first.hateAction.rawIncrement, 10);
  assert.equal(first.hateAction.auxiliaryIncrement, 10);
  assert.equal(first.linkMobHelp, null);
  assert.equal(mob.aggroTargetId, 101);
  assert.equal(mob.aiState, 'chase');
  assert.equal(mob.hates.length, 1);
  assert.equal(mob.hates[0].targetId, 101);
  assert.equal(mob.hates[0].rawHate, 20);
  assert.equal(mob.hates[0].finalHate, 10);
  assert.equal(mob.hates[0].auxiliaryHate, 10);
  assert.equal(mob.aiFlags & ENGAGED_STATUS_FLAG, ENGAGED_STATUS_FLAG);

  const repeat = runtime.damageEntity(mob.id, 10, NOW_MS + 100, 101);
  assert.equal(repeat.hateAction.created, false);
  assert.equal(repeat.hateAction.changed, true);
  assert.equal(repeat.hateAction.rawIncrement, 10);
  assert.equal(repeat.hateAction.auxiliaryIncrement, 10);
  assert.equal(mob.hates.length, 1);
  assert.equal(mob.hates[0].rawHate, 30);
  assert.equal(mob.hates[0].auxiliaryHate, 20);
  assert.equal(mob.hates[0].finalHate, 10);

  mob.aiState = 'attack';
  const other = runtime.damageEntity(mob.id, 10, NOW_MS + 200, '202');
  assert.equal(other.hateAction.created, true);
  assert.equal(other.hateAction.rawIncrement, 10);
  assert.equal(other.hateAction.auxiliaryIncrement, 10);
  assert.equal(mob.aggroTargetId, 101);
  assert.equal(mob.aiState, 'attack');
  assert.equal(mob.lastAttackerId, '202');
  assert.deepEqual(
    mob.hates.map(({ targetId, rawHate, finalHate, auxiliaryHate }) => ({
      targetId,
      rawHate,
      finalHate,
      auxiliaryHate,
    })),
    [
      { targetId: 101, rawHate: 30, finalHate: 10, auxiliaryHate: 20 },
      { targetId: '202', rawHate: 20, finalHate: 10, auxiliaryHate: 10 },
    ],
  );
  assert.equal(runtime.stats.hateRecords, 2);
});

test('溢出伤害以总伤害计 raw、实际扣血计 auxiliary，并支持显式攻击者加成', () => {
  const runtime = createRuntime({
    mobs: [makeMob(11)],
    groups: [spawnGroup(11, [spawnLink(111, 11)])],
    options: {
      resolveAttackerHateBonus: (attackerId) => (
        attackerId === 777 ? 50 : 0
      ),
    },
  });
  const mob = runtime.entities[0];
  mob.hp = 12;

  const hit = runtime.damageEntity(mob.id, 17, NOW_MS, 777);
  assert.equal(hit.appliedDamage, 12);
  assert.equal(hit.killed, true);
  assert.equal(hit.hateAction.rawIncrement, 26);
  assert.equal(hit.hateAction.auxiliaryIncrement, 12);
  assert.equal(hit.hateAction.rawHate, 36);
  assert.equal(hit.hateAction.auxiliaryHate, 12);
  assert.equal(hit.hateAction.finalHate, 10);
  assert.equal(mob.hp, 0);
  assert.deepEqual(mob.hates, []);
  assert.equal(
    runtime.stats.hateAttackerBonusSource,
    MOB_HATE_EXPLICIT_RESOLVER_SOURCE,
  );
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

test('Lv.1 Mob 默认主动索敌并响应 LinkMob 求援，受击后正常追击并进入攻击动作', () => {
  const activeRuntime = createRuntime({
    mobs: [makeMob(24, { level: { min: 1, max: 1 } })],
    groups: [spawnGroup(24, [spawnLink(241, 24)])],
  });
  const activeMob = activeRuntime.entities[0];
  const activePlayer = makePlayer('player:canonical-target', 120, 0);
  assert.equal(activeMob.selectedLevel, 1);

  assert.deepEqual(activeRuntime.stepAi({
    now: NOW_MS,
    dt: 0.1,
    players: [activePlayer],
    canTarget: () => true,
    move: directMove,
  }), []);
  assert.equal(activeMob.aggroTargetId, activePlayer.id);
  assert.equal(activeMob.aiState, 'chase');

  const hitRuntime = createRuntime({
    mobs: [makeMob(24, { level: { min: 1, max: 1 } })],
    groups: [spawnGroup(24, [spawnLink(242, 24)])],
  });
  const passiveMob = hitRuntime.entities[0];
  const passivePlayer = makePlayer('player:passive-hit-target', 200, 0);
  assert.deepEqual(hitRuntime.stepAi({
    now: NOW_MS,
    dt: 0.1,
    players: [passivePlayer],
    canTarget: () => true,
    move: directMove,
  }), []);
  assert.equal(passiveMob.aggroTargetId, null);
  assert.equal(passiveMob.aiState, 'idle');

  const hit = hitRuntime.damageEntity(
    passiveMob.id,
    10,
    NOW_MS,
    passivePlayer.id,
  );
  assert.equal(hit.hpBefore, 500);
  assert.equal(hit.hpAfter, 490);
  assert.equal(hit.ok, true);
  assert.equal(passiveMob.aggroTargetId, passivePlayer.id);
  assert.equal(passiveMob.aiState, 'chase');
  assert.ok(passiveMob.hates.some((node) => node.targetId === passivePlayer.id));

  passivePlayer.x = 120;
  const chaseActions = hitRuntime.stepAi({
    now: NOW_MS + 100,
    dt: 0.1,
    players: [passivePlayer],
    canTarget: () => true,
    move: directMove,
  });
  assert.deepEqual(chaseActions, []);
  assert.equal(passiveMob.aiState, 'chase');

  passivePlayer.x = 110;
  const counterActions = hitRuntime.stepAi({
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
  assert.equal(helpResult.linkMobHelp.passiveSkipped, 0);
  assert.equal(helpResult.linkMobHelp.switched, 2);
  assert.deepEqual(
    helpResult.linkMobHelp.assignments.map(({ action }) => action),
    [
      'skip-self',
      'record-hate-and-switch',
      'record-hate-and-switch',
    ],
  );
  assert.equal(attackedPassive.aggroTargetId, 'player:linked-attacker');
  assert.equal(idlePassive.aggroTargetId, 'player:linked-attacker');
  assert.ok(idlePassive.hates.some((node) => node.targetId === 'player:linked-attacker'));
  assert.equal(idlePassive.aiState, 'chase');
  assert.equal(highLevelHelper.aggroTargetId, 'player:linked-attacker');
  assert.equal(highLevelHelper.aiState, 'chase');
  assert.equal(linkedRuntime.stats.linkMobHelpPassiveSkipped, 0);
});

test('每 60 次 AI tick 按 MET、真实目标字段与四因子修正衰减仇恨', () => {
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
  assert.equal(mob.hates[0].rawHate, 20);
  assert.equal(mob.hates[0].finalHate, 10);
  assert.equal(runtime.stats.hateDecayTicks, 0);

  stepAi(1);
  assert.equal(runtime.aiTick, 60);
  assert.equal(mob.hates[0].rawHate, 15);
  assert.equal(mob.hates[0].finalHate, 83);
  assert.equal(mob.hates[0].lastDecay.aiTick, 60);
  assert.equal(mob.hates[0].lastDecay.rawBefore, 20);
  assert.equal(mob.hates[0].lastDecay.rawAfter, 15);
  assert.equal(mob.hates[0].lastDecay.rawAfterDecay, 15);
  assert.equal(mob.hates[0].lastDecay.rawAfterDecayCap, 15);
  assert.equal(mob.hates[0].lastDecay.finalAfter, 83);
  assert.equal(mob.hates[0].lastDecay.statusMod, 100);
  assert.equal(mob.hates[0].lastDecay.finalMod, 550);
  assert.equal(mob.hates[0].lastDecay.targetId, player.id);
  assert.equal(mob.hates[0].lastDecay.targetFlags, 0);
  assert.equal(mob.hates[0].lastDecay.targetHp, 100);
  assert.equal(mob.hates[0].lastDecay.targetMaxHp, 100);
  assert.equal(mob.hates[0].lastDecay.targetLevel, 1);
  assert.equal(mob.hates[0].lastDecay.targetDistance, 20);
  assert.equal(mob.hates[0].lastDecay.attributeByte, 0);
  assert.equal(mob.hates[0].lastDecay.isCurrentTarget, true);
  assert.equal(mob.hates[0].lastDecay.currentTargetFactor, 2);
  assert.equal(mob.hates[0].lastDecay.hpFactor, 1);
  assert.equal(mob.hates[0].lastDecay.levelFactor, 1.5);
  assert.equal(mob.hates[0].lastDecay.distanceFactor, 1);
  assert.equal(
    mob.hates[0].lastDecay.modifierMode,
    MOB_HATE_DECAY_MODIFIER_MODE,
  );
  assert.equal(runtime.stats.hateDecayTicks, 1);
  assert.equal(runtime.stats.hateDecayNodes, 1);
  assert.equal(runtime.stats.hateDecayModifierMode, MOB_HATE_DECAY_MODIFIER_MODE);
  assert.equal(runtime.stats.hateSelectionMode, MOB_HATE_SELECTION_MODE);
  assert.equal(runtime.stats.hateFieldMappingMode, MOB_HATE_FIELD_MAPPING_MODE);
  assert.match(MOB_HATE_DECAY_MODIFIER_MODE, /compat-approximation/);
  assert.match(MOB_HATE_COMPAT_DEFAULT_SOURCE, /approximation-default-0/);
  assert.equal(
    runtime.stats.hateAttributeByteSource,
    MOB_HATE_COMPAT_DEFAULT_SOURCE,
  );
  assert.equal(
    runtime.stats.hateTargetFlagsSource,
    MOB_HATE_COMPAT_DEFAULT_SOURCE,
  );
  assert.equal(
    runtime.stats.hateSpawnB50Source,
    MOB_HATE_RUNTIME_DERIVED_SOURCE,
  );
  assert.equal(
    runtime.stats.hateAttackerBonusSource,
    MOB_HATE_COMPAT_DEFAULT_SOURCE,
  );

  stepAi(60);
  assert.equal(runtime.aiTick, 120);
  assert.equal(mob.hates[0].rawHate, 11);
  assert.equal(mob.hates[0].finalHate, 61);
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
  assert.equal(missingMob.hates[0].rawHate, 20);
  assert.equal(missingMob.hates[0].finalHate, 10);
  assert.equal(missingMet.stats.hateDecayTicks, 1);
  assert.equal(missingMet.stats.hateDecaySkippedMissingMet, 1);
});

test('运行时将显式属性字节与目标状态标志送入 exact 仇恨修正', () => {
  const runtime = createRuntime({
    mobs: [makeMob(32)],
    groups: [spawnGroup(32, [spawnLink(321, 32)])],
    options: {
      resolveHateAttributeByte: () => 200,
      resolveHateTargetFlags: () => 1,
    },
  });
  const mob = runtime.entities[0];
  const player = makePlayer('player:explicit-mod', 120);
  runtime.damageEntity(mob.id, 10, NOW_MS, player.id);

  for (let index = 0; index < 60; index += 1) {
    runtime.stepAi({
      now: NOW_MS,
      dt: 0.05,
      players: [player],
      canTarget: () => true,
      move: directMove,
    });
  }

  assert.equal(mob.hates[0].rawHate, 15);
  assert.equal(mob.hates[0].finalHate, 90);
  assert.equal(mob.hates[0].lastDecay.attributeByte, 200);
  assert.equal(mob.hates[0].lastDecay.targetFlags, 1);
  assert.equal(mob.hates[0].lastDecay.statusMod, 120);
  assert.equal(mob.hates[0].lastDecay.finalMod, 500);
  assert.equal(mob.hates[0].lastDecay.currentTargetFactor, 1.5);
  assert.equal(
    runtime.stats.hateAttributeByteSource,
    MOB_HATE_EXPLICIT_RESOLVER_SOURCE,
  );
  assert.equal(
    runtime.stats.hateTargetFlagsSource,
    MOB_HATE_EXPLICIT_RESOLVER_SOURCE,
  );
});

test('运行时按仇恨节点头序重选 highest final hate 并切换追击目标', () => {
  const runtime = createRuntime({
    mobs: [makeMob(33)],
    groups: [spawnGroup(33, [spawnLink(331, 33)])],
    options: {
      resolveHateSpawnB50: () => 1,
    },
  });
  const mob = runtime.entities[0];
  mob.attackRange = 0;
  const highHate = makePlayer('player:high-hate', 110, 0, {
    connection: {
      id: 'connection:non-cloneable',
      ws: { send() {} },
    },
  });
  const lowHate = makePlayer('player:low-hate', 130, 0, {
    connection: {
      id: 'connection:non-cloneable-2',
      ws: { send() {} },
    },
  });
  runtime.damageEntity(mob.id, 30, NOW_MS, highHate.id);
  runtime.damageEntity(mob.id, 20, NOW_MS + 10, lowHate.id);
  assert.equal(mob.aggroTargetId, highHate.id);

  function stepAi(times) {
    for (let index = 0; index < times; index += 1) {
      runtime.stepAi({
        now: NOW_MS,
        dt: 0.05,
        players: [highHate, lowHate],
        canTarget: () => true,
        move: directMove,
      });
    }
  }

  stepAi(1);
  assert.equal(mob.aggroTargetId, lowHate.id);
  assert.equal(mob.lastHateSelection.mode, 'hate');
  assert.equal(mob.lastHateSelection.selectedTargetId, lowHate.id);
  assert.equal(mob.lastHateSelection.previousTargetId, highHate.id);
  assert.equal(mob.lastHateSelection.bestHate, 10);
  assert.equal(runtime.stats.hateTargetSwitches, 1);

  stepAi(59);
  assert.equal(runtime.aiTick, 60);
  assert.equal(mob.aggroTargetId, lowHate.id);
  assert.deepEqual(
    mob.hates.map(({ targetId, rawHate, finalHate }) => ({
      targetId,
      rawHate,
      finalHate,
    })),
    [
      { targetId: highHate.id, rawHate: 30, finalHate: 135 },
      { targetId: lowHate.id, rawHate: 23, finalHate: 127 },
    ],
  );

  stepAi(1);
  assert.equal(mob.aggroTargetId, highHate.id);
  assert.equal(mob.lastHateSelection.selectedTargetId, highHate.id);
  assert.equal(mob.lastHateSelection.previousTargetId, lowHate.id);
  assert.equal(mob.lastHateSelection.bestHate, 135);
  assert.equal(mob.lastHateSelection.defectApplied, false);
  assert.equal(runtime.stats.hateTargetSwitches, 2);
  assert.equal(runtime.stats.hateSelectionDefectTicks, 0);
  assert.equal(
    runtime.stats.hateSpawnB50Source,
    MOB_HATE_EXPLICIT_RESOLVER_SOURCE,
  );
});

test('运行时默认距离模式保留 local_18 四舍五入后不更新缺陷', () => {
  const runtime = createRuntime({
    mobs: [makeMob(34)],
    groups: [spawnGroup(34, [spawnLink(341, 34)])],
  });
  const mob = runtime.entities[0];
  mob.attackRange = 0;
  const candidateC = makePlayer('c', 110.8);
  const candidateB = makePlayer('b', 110.2);
  const candidateA = makePlayer('a', 110.6);
  runtime.damageEntity(mob.id, 1, NOW_MS, candidateC.id);
  runtime.damageEntity(mob.id, 1, NOW_MS + 10, candidateB.id);
  runtime.damageEntity(mob.id, 1, NOW_MS + 20, candidateA.id);
  assert.deepEqual(mob.hates.map((node) => node.targetId), ['c', 'b', 'a']);

  runtime.stepAi({
    now: NOW_MS,
    dt: 0.05,
    players: [candidateA, candidateB, candidateC],
    canTarget: () => true,
    move: directMove,
  });

  assert.equal(mob.aggroTargetId, 'c');
  assert.equal(mob.lastHateSelection.mode, 'distance');
  assert.equal(mob.lastHateSelection.selectedTargetId, 'c');
  assert.equal(mob.lastHateSelection.previousTargetId, 'c');
  assert.equal(mob.lastHateSelection.distanceBaseline, 11);
  assert.equal(mob.lastHateSelection.eligibleCount, 3);
  assert.equal(mob.lastHateSelection.defectApplied, true);
  assert.equal(runtime.stats.hateSelectionTicks, 1);
  assert.equal(runtime.stats.hateSelectionDefectTicks, 1);
  assert.equal(runtime.stats.hateTargetSwitches, 0);
});

test('默认 runSpeed 与 positionType 推导 spawn+0xb50 并选择仇恨或距离模式', () => {
  const cases = [
    ['randomwalk', 127, 127, 'hate'],
    ['guarding', 120, 120, 'hate'],
    ['fixed', 127, -9873, 'distance'],
    ['statue', 120, -9880, 'distance'],
  ];
  for (const [
    positionType,
    runSpeed,
    expectedSpawnB50,
    expectedMode,
  ] of cases) {
    const runtime = createRuntime({
      mobs: [makeMob(60, { positionType, runSpeed })],
      groups: [spawnGroup(60, [spawnLink(601, 60)])],
    });
    const mob = runtime.entities[0];
    const player = makePlayer(`player:${positionType}`, 120);
    runtime.damageEntity(mob.id, 10, NOW_MS, player.id);
    runtime.stepAi({
      now: NOW_MS,
      dt: 0.05,
      players: [player],
      canTarget: () => true,
      move: directMove,
    });
    assert.equal(
      mob.lastHateSelection.spawnB50,
      expectedSpawnB50,
      positionType,
    );
    assert.equal(mob.lastHateSelection.mode, expectedMode, positionType);
    assert.equal(
      mob.lastHateSelection.spawnB50Source,
      MOB_HATE_RUNTIME_DERIVED_SOURCE,
    );
    assert.equal(
      runtime.stats.hateSpawnB50Source,
      MOB_HATE_RUNTIME_DERIVED_SOURCE,
    );
  }

  const missingRuntime = createRuntime({
    mobs: [makeMob(61, {
      positionType: 'randomwalk',
      runSpeed: null,
    })],
    groups: [spawnGroup(61, [spawnLink(611, 61)])],
  });
  const missingMob = missingRuntime.entities[0];
  const missingPlayer = makePlayer('player:missing-run-speed', 120);
  missingRuntime.damageEntity(missingMob.id, 10, NOW_MS, missingPlayer.id);
  missingRuntime.stepAi({
    now: NOW_MS,
    dt: 0.05,
    players: [missingPlayer],
    canTarget: () => true,
    move: directMove,
  });
  assert.equal(missingMob.runSpeed, null);
  assert.equal(missingMob.lastHateSelection.spawnB50, 0);
  assert.equal(
    missingMob.lastHateSelection.spawnB50Source,
    MOB_HATE_MISSING_RUN_SPEED_SOURCE,
  );
  assert.equal(missingMob.lastHateSelection.mode, 'distance');
});

test('运行时重选使用 0x2200 组合掩码拒绝 0x200 目标', () => {
  let blocked = null;
  const runtime = createRuntime({
    mobs: [makeMob(62, {
      positionType: 'randomwalk',
      runSpeed: 127,
    })],
    groups: [spawnGroup(62, [spawnLink(621, 62)])],
    options: {
      resolveHateTargetFlags: (target) => (
        blocked && String(target.id) === String(blocked.id) ? 0x200 : 0
      ),
    },
  });
  const mob = runtime.entities[0];
  mob.attackRange = 0;
  blocked = makePlayer('player:blocked-flags', 110);
  const allowed = makePlayer('player:allowed-flags', 130);
  runtime.damageEntity(mob.id, 30, NOW_MS, blocked.id);
  runtime.damageEntity(mob.id, 20, NOW_MS + 10, allowed.id);
  assert.equal(mob.aggroTargetId, blocked.id);

  runtime.stepAi({
    now: NOW_MS,
    dt: 0.05,
    players: [blocked, allowed],
    canTarget: () => true,
    move: directMove,
  });
  assert.equal(mob.aggroTargetId, allowed.id);
  assert.equal(mob.lastHateSelection.mode, 'hate');
  assert.equal(mob.lastHateSelection.selectedTargetId, allowed.id);
  assert.equal(mob.lastHateSelection.eligibleCount, 1);
  assert.equal(runtime.stats.hateTargetSwitches, 1);
});

test('重选在当前目标失效时切到合法高仇恨目标并保留仇恨', () => {
  const runtime = createRuntime({
    mobs: [makeMob(63, {
      positionType: 'randomwalk',
      runSpeed: 127,
    })],
    groups: [spawnGroup(63, [spawnLink(631, 63)])],
  });
  const mob = runtime.entities[0];
  mob.attackRange = 0;
  const current = makePlayer('player:current-dead', 110);
  const replacement = makePlayer('player:replacement', 130);
  runtime.damageEntity(mob.id, 30, NOW_MS, current.id);
  runtime.damageEntity(mob.id, 20, NOW_MS + 10, replacement.id);
  current.dead = true;
  current.hp = 0;

  const actions = runtime.stepAi({
    now: NOW_MS,
    dt: 0.05,
    players: [current, replacement],
    canTarget: () => true,
    move: directMove,
  });
  assert.deepEqual(actions, []);
  assert.equal(mob.aggroTargetId, replacement.id);
  assert.equal(mob.aiState, 'chase');
  assert.equal(mob.hates.length, 2);
  assert.equal(mob.lastHateSelection.selectedTargetId, replacement.id);
  assert.equal(mob.lastHateSelection.previousTargetId, current.id);
  assert.equal(runtime.stats.hateSelectionTicks, 1);
  assert.equal(runtime.stats.hateTargetSwitches, 1);
});

test('重选无合法候选时立即脱战、清空旧目标且不攻击', () => {
  const runtime = createRuntime({
    mobs: [makeMob(64, {
      positionType: 'randomwalk',
      runSpeed: 127,
    })],
    groups: [spawnGroup(64, [spawnLink(641, 64)])],
  });
  const mob = runtime.entities[0];
  const current = makePlayer('player:only-target-dead', 120);
  runtime.damageEntity(mob.id, 10, NOW_MS, current.id);
  mob.aiFlags = ENGAGED_STATUS_FLAG;
  mob.helpSuppressionCount = 2;
  current.dead = true;
  current.hp = 0;

  const actions = runtime.stepAi({
    now: NOW_MS,
    dt: 0.05,
    players: [current],
    canTarget: () => true,
    move: directMove,
  });
  assert.deepEqual(actions, []);
  assert.equal(mob.aggroTargetId, null);
  assert.equal(mob.aiState, 'evade');
  assert.deepEqual(mob.hates, []);
  assert.equal(mob.aiFlags & ENGAGED_STATUS_FLAG, 0);
  assert.equal(mob.helpSuppressionCount, 0);
  assert.equal(mob.evadeStartedAt, NOW_MS);
  assert.equal(mob.lastHateSelection.selectedTargetId, null);
  assert.equal(runtime.stats.hateSelectionTicks, 1);
  assert.equal(runtime.aggroEntityIds.has(mob.id), false);
});

test('衰减遇到缺失目标时显式跳过并统计，字段解析器必须为函数', () => {
  const runtime = createRuntime({
    mobs: [makeMob(35)],
    groups: [spawnGroup(35, [spawnLink(351, 35)])],
  });
  const mob = runtime.entities[0];
  runtime.damageEntity(mob.id, 10, NOW_MS, 'player:missing');
  const result = runtime.decayHateEntities([mob], []);
  assert.equal(result.skippedMissingTarget, 1);
  assert.equal(result.decayedNodes, 0);
  assert.equal(mob.hates[0].rawHate, 20);
  assert.equal(mob.hates[0].finalHate, 10);
  assert.equal(mob.hates[0].lastDecay, undefined);
  assert.equal(runtime.stats.hateDecaySkippedMissingTarget, 1);

  assert.throws(() => new ZoneMobRuntime({
    resolveHateSpawnB50: 1,
  }), /仇恨字段解析器/);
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
