import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MOB_AI_RULES,
  MOB_AI_STATES,
  evadeMobAi,
  initializeMobAiState,
  isInStarterSafeZone,
  isLowLevelPassiveMob,
  resolveMobLevel,
  resolveMobAiProfile,
  stepMobAi,
} from '../src/mob-ai.js';

const NOW_MS = 1_000_000;
const alwaysCanTarget = () => true;

function makeMob(overrides = {}) {
  const mob = {
    id: 'mob:test',
    x: 0,
    y: 0,
    z: 0,
    maxHp: 100,
    hp: 100,
    aggroRange: 200,
    chaseRange: 300,
    territoryRadius: 300,
    runSpeed: 100,
    attackRange: 40,
    attackDelayMs: 1000,
    positionType: 'randomwalk',
    ...overrides,
  };
  if (!Object.hasOwn(overrides, 'homeX')) mob.homeX = mob.x;
  if (!Object.hasOwn(overrides, 'homeY')) mob.homeY = mob.y;
  return mob;
}

function makePlayer(overrides = {}) {
  return {
    id: 'player:test',
    x: 100,
    y: 0,
    hp: 100,
    maxHp: 100,
    dead: false,
    ...overrides,
  };
}

function directMove(entity, dx, dy) {
  entity.x += dx;
  entity.y += dy;
  return { x: entity.x, y: entity.y };
}

function stepMob(entity, input = {}) {
  return stepMobAi(entity, {
    now: NOW_MS,
    dt: 0.25,
    canTarget: alwaysCanTarget,
    move: directMove,
    ...input,
  });
}

test('initializeMobAiState 补齐状态字段，evadeMobAi 进入脱战且拒绝非法输入', () => {
  const entity = { x: 12.5, y: -7 };
  assert.equal(initializeMobAiState(entity), entity);
  assert.equal(entity.homeX, 12.5);
  assert.equal(entity.homeY, -7);
  assert.equal(entity.homeZ, 0);
  assert.equal(entity.dirX, 0);
  assert.equal(entity.dirY, 0);
  assert.equal(entity.aiState, MOB_AI_STATES.idle);
  assert.equal(entity.aggroTargetId, null);
  assert.equal(entity.patrolIndex, 0);
  assert.equal(entity.patrolDirection, 1);
  assert.equal(entity.patrolWaitUntil, null);
  assert.equal(entity.aiGoalX, 12.5);
  assert.equal(entity.aiGoalY, -7);
  assert.equal(entity.aiWanderWaitUntil, null);
  assert.equal(entity.aiWanderSequence, 0);
  assert.equal(entity.aiStuckTicks, 0);
  assert.equal(entity.evadeStartedAt, null);
  assert.equal(entity.lastAttackAt, null);

  const preserved = {
    x: 1,
    y: 2,
    z: 3,
    homeX: 9,
    homeY: 8,
    homeZ: 7,
    dirX: 0.6,
    dirY: -0.8,
    aiState: MOB_AI_STATES.patrol,
    aggroTargetId: 'player:preserved',
    patrolIndex: 2,
    patrolDirection: -1,
    patrolWaitUntil: 123,
    aiGoalX: 4,
    aiGoalY: 5,
    aiWanderWaitUntil: 456,
    aiWanderSequence: 3,
    aiStuckTicks: 4,
    evadeStartedAt: 7,
    lastAttackAt: 8,
  };
  initializeMobAiState(preserved);
  assert.equal(preserved.homeX, 9);
  assert.equal(preserved.aiState, MOB_AI_STATES.patrol);
  assert.equal(preserved.aggroTargetId, 'player:preserved');
  assert.equal(preserved.patrolDirection, -1);
  assert.equal(preserved.aiWanderSequence, 3);
  assert.equal(preserved.lastAttackAt, 8);

  assert.throws(() => initializeMobAiState(null), TypeError);
  assert.throws(
    () => stepMobAi(makeMob(), { now: Number.NaN, dt: 0.1 }),
    /时间无效/,
  );
  assert.throws(
    () => stepMobAi(makeMob(), { now: NOW_MS, dt: -0.1 }),
    /步长无效/,
  );

  const evading = makeMob({
    x: 40,
    y: 5,
    aggroTargetId: 'player:test',
    dirX: 1,
    dirY: 0,
  });
  assert.equal(evadeMobAi(evading, NOW_MS), evading);
  assert.equal(evading.aiState, MOB_AI_STATES.evade);
  assert.equal(evading.aggroTargetId, null);
  assert.equal(evading.evadeStartedAt, NOW_MS);
  evadeMobAi(evading, NOW_MS + 500);
  assert.equal(evading.evadeStartedAt, NOW_MS);
});

test('resolveMobAiProfile 对半径、速度与攻击参数做边界归一化', () => {
  const fixed = resolveMobAiProfile({
    aggroRange: 5,
    chaseRange: 10,
    territoryRadius: 1,
    runSpeed: 9999,
    attackRange: -1,
    attackDelayMs: Number.NaN,
    positionType: 'fixed',
  });
  assert.equal(fixed.aggroRadius, 30);
  assert.equal(fixed.chaseRadius, 60);
  assert.equal(fixed.territoryRadius, 60);
  assert.equal(fixed.leashRadius, 60);
  assert.equal(fixed.rawModSpeed, -1);
  assert.equal(fixed.effectiveMoveSpeed, 0);
  assert.equal(fixed.worldUnitsPerSecond, 0);
  assert.equal(fixed.moveSpeed, 0);
  assert.equal(fixed.attackRange, 14);
  assert.equal(fixed.attackRangeSource, 'zoned-model-dat-x86');
  assert.equal(fixed.attackDelayMs, 1500);
  assert.equal(fixed.canMove, false);

  const statue = resolveMobAiProfile({
    aggroRange: 9999,
    chaseRange: 5,
    territoryRadius: 9999,
    runSpeed: 1,
    attackRange: 0,
    attackDelayMs: 0,
    positionType: 'statue',
  });
  assert.equal(statue.aggroRadius, 300);
  assert.equal(statue.chaseRadius, 300);
  assert.equal(statue.territoryRadius, 900);
  assert.equal(statue.leashRadius, 300);
  assert.equal(statue.rawModSpeed, -9999);
  assert.equal(statue.effectiveMoveSpeed, 0);
  assert.equal(statue.moveSpeed, 0);
  assert.equal(statue.attackRange, 0);
  assert.equal(statue.attackDelayMs, 0);
  assert.equal(statue.canMove, false);

  const fallback = resolveMobAiProfile({
    aggroRange: 0,
    positionType: 'randomwalk',
  });
  assert.equal(fallback.aggroRadius, 0);
  assert.equal(fallback.chaseRadius, 300);
  assert.equal(fallback.territoryRadius, 300);
  assert.equal(fallback.leashRadius, 300);
  assert.equal(fallback.rawModSpeed, 100);
  assert.equal(fallback.effectiveMoveSpeed, 100);
  assert.equal(fallback.moveSpeed, 10);
  assert.equal(fallback.attackRange, 14);
  assert.equal(fallback.attackDelayMs, 1500);
  assert.equal(fallback.canMove, true);

  const capped = resolveMobAiProfile({
    aggroRange: 100,
    runSpeed: 9999,
    positionType: 'randomwalk',
  });
  assert.equal(capped.rawModSpeed, 9999);
  assert.equal(capped.effectiveMoveSpeed, 255);
  assert.equal(capped.moveSpeed, 25.5);

  const boundedLeash = resolveMobAiProfile({
    aggroRange: 100,
    territoryRadius: 120,
    positionType: 'randomwalk',
  });
  assert.equal(boundedLeash.chaseRadius, 300);
  assert.equal(boundedLeash.territoryRadius, 120);
  assert.equal(boundedLeash.leashRadius, 120);
});

test('负 runSpeed、fixed/statue 与 NPC HP 档位保持原版速度语义', () => {
  for (const runSpeed of [-1000, -10000]) {
    const negative = resolveMobAiProfile({
      runSpeed,
      hp: 100,
      maxHp: 100,
      aggroRange: 200,
      positionType: 'randomwalk',
    });
    assert.equal(negative.rawModSpeed, runSpeed);
    assert.equal(negative.effectiveMoveSpeed, 0);
    assert.equal(negative.worldUnitsPerSecond, 0);
    assert.equal(negative.canMove, false);
  }

  const fixed = resolveMobAiProfile({
    runSpeed: 127,
    positionType: 'fixed',
  });
  assert.equal(fixed.rawModSpeed, -9873);
  assert.equal(fixed.effectiveMoveSpeed, 0);
  assert.equal(fixed.positionTypeSpeedModifier, -10000);

  const statue = resolveMobAiProfile({
    runSpeed: -10000,
    positionType: 'statue',
  });
  assert.equal(statue.rawModSpeed, -20000);
  assert.equal(statue.effectiveMoveSpeed, 0);

  const wounded = resolveMobAiProfile({
    runSpeed: 100,
    hp: 10,
    maxHp: 100,
    positionType: 'randomwalk',
  });
  assert.equal(wounded.hpPercent, 10);
  assert.equal(wounded.hpSpeedModifier, -70);
  assert.equal(wounded.rawModSpeed, 30);
  assert.equal(wounded.effectiveMoveSpeed, 30);
  assert.equal(wounded.moveSpeed, 3);
});

test('新手村安全区按半径判定，区内玩家不会被主动索敌', () => {
  const world = {
    starterVillage: {
      spawn: { x: 10, y: -5 },
    },
  };
  assert.equal(isInStarterSafeZone(world, { x: 160, y: -5 }), true);
  assert.equal(isInStarterSafeZone(world, { x: 160.01, y: -5 }), false);
  assert.equal(isInStarterSafeZone(null, { x: 0, y: 0 }), false);
  assert.equal(
    isInStarterSafeZone(
      { starterVillage: {}, spawn: { x: 1, y: 2 } },
      { x: 1, y: 2 },
    ),
    true,
  );

  const player = makePlayer({ x: 100, y: 0 });
  const safeMob = makeMob({
    x: 300,
    y: 0,
    aggroRange: 300,
    positionType: 'fixed',
  });
  const safeResult = stepMob(safeMob, {
    players: [player],
    world: { starterVillage: { spawn: { x: 0, y: 0 } } },
  });
  assert.equal(safeResult.state, MOB_AI_STATES.idle);
  assert.equal(safeResult.targetId, null);
  assert.equal(safeResult.attackTargetId, null);
  assert.equal(safeResult.moved, false);
  assert.equal(safeMob.aggroTargetId, null);

  const outsideMob = makeMob({
    x: 300,
    y: 0,
    aggroRange: 300,
    positionType: 'fixed',
  });
  const outsideResult = stepMob(outsideMob, {
    players: [player],
    world: { starterVillage: { spawn: { x: -1000, y: -1000 } } },
  });
  assert.equal(outsideResult.targetId, player.id);
  assert.equal(outsideMob.aggroTargetId, player.id);
});

test('主动索敌跳过死亡、保护期与不可攻击目标，并锁定最近目标', () => {
  const mob = makeMob({
    x: 0,
    y: 0,
    aggroRange: 200,
    positionType: 'fixed',
  });
  const players = [
    makePlayer({ id: 'dead', x: 20, hp: 0, dead: true }),
    makePlayer({
      id: 'protected',
      x: 30,
      protectedUntil: NOW_MS + 1,
    }),
    makePlayer({ id: 'denied', x: 40 }),
    makePlayer({ id: 'far', x: 180 }),
    makePlayer({ id: 'near', x: 90 }),
  ];
  const result = stepMob(mob, {
    players,
    canTarget: (player) => player.id !== 'denied',
  });

  assert.equal(result.state, MOB_AI_STATES.chase);
  assert.equal(result.targetId, 'near');
  assert.equal(mob.aggroTargetId, 'near');
});

test('aggroRange=0 不主动索敌，但受击后仍可反击', () => {
  const player = makePlayer({ x: 30, y: 0 });
  const mob = makeMob({
    x: 0,
    y: 0,
    aggroRange: 0,
    attackRange: 40,
    positionType: 'fixed',
  });

  const idle = stepMob(mob, { players: [player] });
  assert.equal(idle.state, MOB_AI_STATES.idle);
  assert.equal(idle.targetId, null);
  assert.equal(idle.attackTargetId, null);
  assert.equal(mob.aggroTargetId, null);

  mob.aggroTargetId = player.id;
  const counter = stepMob(mob, {
    players: [player],
    now: NOW_MS + 100,
  });
  assert.equal(counter.state, MOB_AI_STATES.attack);
  assert.equal(counter.targetId, player.id);
  assert.equal(counter.attackTargetId, player.id);
  assert.equal(counter.attackTarget, player);
  assert.equal(counter.moved, false);
});

test('stepMobAi 在当前目标失效前重选，结果为空时单次调用即脱战', () => {
  const current = makePlayer({
    id: 'player:current',
    x: 60,
    dead: true,
    hp: 0,
  });
  const replacement = makePlayer({ id: 'player:replacement', x: 100 });
  const mob = makeMob({
    id: 'mob:reselect',
    aggroTargetId: current.id,
    aiState: MOB_AI_STATES.chase,
    hates: [
      { targetId: current.id, rawHate: 10, finalHate: 10 },
      { targetId: replacement.id, rawHate: 30, finalHate: 30 },
    ],
    aggroRange: 200,
    chaseRange: 300,
    attackRange: 80,
    positionType: 'fixed',
  });
  let selectionCalls = 0;
  const switched = stepMob(mob, {
    players: [current, replacement],
    resolveEngagedTarget({ currentTarget, players }) {
      selectionCalls += 1;
      assert.equal(currentTarget.id, current.id);
      assert.deepEqual(players, [current, replacement]);
      return replacement.id;
    },
  });
  assert.equal(selectionCalls, 1);
  assert.equal(switched.targetId, replacement.id);
  assert.equal(switched.state, MOB_AI_STATES.chase);
  assert.equal(mob.aggroTargetId, replacement.id);
  assert.equal(mob.hates.length, 2);

  const doomed = makeMob({
    id: 'mob:reselect-empty',
    aggroTargetId: current.id,
    aiState: MOB_AI_STATES.chase,
    hates: [{ targetId: current.id, rawHate: 10, finalHate: 10 }],
    aggroRange: 200,
    attackRange: 80,
    positionType: 'fixed',
    aiFlags: 0x10,
    helpSuppressionCount: 3,
  });
  let emptySelectionCalls = 0;
  const evaded = stepMob(doomed, {
    players: [current],
    resolveEngagedTarget() {
      emptySelectionCalls += 1;
      return null;
    },
  });
  assert.equal(emptySelectionCalls, 1);
  assert.equal(evaded.state, MOB_AI_STATES.evade);
  assert.equal(evaded.targetId, null);
  assert.equal(evaded.attackTargetId, null);
  assert.equal(doomed.aggroTargetId, null);
  assert.deepEqual(doomed.hates, []);
  assert.equal(doomed.aiFlags, 0);
  assert.equal(doomed.helpSuppressionCount, 0);
  assert.equal(doomed.evadeStartedAt, NOW_MS);
});

test('默认不设低等级被动门，显式阈值仅保留为兼容覆盖', () => {
  assert.equal(MOB_AI_RULES.lowLevelPassiveThreshold, 0);
  assert.equal(resolveMobLevel({
    selectedLevel: 20,
    level: { min: 1, max: 3 },
  }), 20);
  assert.equal(resolveMobLevel({ level: 17 }), 17);
  assert.equal(resolveMobLevel({ level: { min: 1, max: 19 } }), 19);
  assert.equal(resolveMobLevel({}), null);

  const legacyPassiveRules = {
    ...MOB_AI_RULES,
    lowLevelPassiveThreshold: 20,
  };
  for (const level of [1, 19]) {
    const activeMob = makeMob({
      id: `mob:canonical-active:${level}`,
      x: 0,
      y: 0,
      aggroRange: 200,
      positionType: 'fixed',
      selectedLevel: level,
    });
    const player = makePlayer({ x: 100, y: 0 });
    assert.equal(isLowLevelPassiveMob(activeMob), false);
    const activeResult = stepMob(activeMob, { players: [player] });
    assert.equal(activeResult.state, MOB_AI_STATES.chase);
    assert.equal(activeResult.targetId, player.id);
    assert.equal(activeMob.aggroTargetId, player.id);

    const legacyMob = makeMob({
      id: `mob:legacy-passive:${level}`,
      x: 0,
      y: 0,
      aggroRange: 200,
      positionType: 'fixed',
      selectedLevel: level,
    });
    assert.equal(isLowLevelPassiveMob(legacyMob, legacyPassiveRules), true);
    const legacyResult = stepMob(legacyMob, {
      players: [player],
      rules: legacyPassiveRules,
    });
    assert.equal(legacyResult.state, MOB_AI_STATES.idle);
    assert.equal(legacyResult.targetId, null);
    assert.equal(legacyResult.attackTargetId, null);
    assert.equal(legacyMob.aggroTargetId, null);
  }

  const activeMob = makeMob({
    id: 'mob:active:20',
    x: 0,
    y: 0,
    aggroRange: 200,
    attackRange: 120,
    positionType: 'fixed',
    selectedLevel: 20,
  });
  const activePlayer = makePlayer({ x: 100, y: 0 });
  assert.equal(isLowLevelPassiveMob(activeMob), false);
  const activeResult = stepMob(activeMob, { players: [activePlayer] });
  assert.equal(activeResult.state, MOB_AI_STATES.attack);
  assert.equal(activeResult.targetId, activePlayer.id);
  assert.equal(activeResult.attackTargetId, activePlayer.id);

  const lowLevelChaser = makeMob({
    id: 'mob:passive-hit',
    x: 0,
    y: 0,
    aggroRange: 200,
    attackRange: 40,
    positionType: 'randomwalk',
    selectedLevel: 1,
  });
  const chaserPlayer = makePlayer({ x: 100, y: 0 });
  const beforeHit = stepMob(lowLevelChaser, { players: [chaserPlayer] });
  assert.equal(beforeHit.state, MOB_AI_STATES.chase);
  assert.equal(beforeHit.targetId, chaserPlayer.id);
  assert.equal(beforeHit.moved, true);
  assert.equal(lowLevelChaser.x, 2.5);
  assert.equal(lowLevelChaser.aggroTargetId, chaserPlayer.id);

  lowLevelChaser.aggroTargetId = chaserPlayer.id;
  lowLevelChaser.aiState = MOB_AI_STATES.chase;
  const chaseResult = stepMob(lowLevelChaser, { players: [chaserPlayer] });
  assert.equal(chaseResult.state, MOB_AI_STATES.chase);
  assert.equal(chaseResult.targetId, chaserPlayer.id);
  assert.equal(chaseResult.moved, true);
  assert.equal(lowLevelChaser.x, 5);

  lowLevelChaser.x = 70;
  const attackResult = stepMob(lowLevelChaser, {
    players: [chaserPlayer],
    now: NOW_MS + 100,
  });
  assert.equal(attackResult.state, MOB_AI_STATES.attack);
  assert.equal(attackResult.targetId, chaserPlayer.id);
  assert.equal(attackResult.attackTargetId, chaserPlayer.id);
  assert.equal(attackResult.attackTarget, chaserPlayer);
});

test('NPC 职责实体永不索敌、攻击或沿路径移动', () => {
  const moveCalls = [];
  const player = makePlayer({ x: 10, y: 0 });
  const mob = makeMob({
    x: 0,
    y: 0,
    aggroRange: 300,
    attackRange: 100,
    hasNpcRoles: true,
    aggroTargetId: player.id,
    dirX: 1,
    dirY: 0,
    patrolNodes: [
      { x: 100, y: 0, waitTime: 0 },
      { x: 200, y: 0, waitTime: 0 },
    ],
  });
  const result = stepMob(mob, {
    players: [player],
    move(entity, dx, dy) {
      moveCalls.push([dx, dy]);
      return directMove(entity, dx, dy);
    },
  });

  assert.equal(result.state, MOB_AI_STATES.idle);
  assert.equal(result.targetId, null);
  assert.equal(result.attackTargetId, null);
  assert.equal(result.moved, false);
  assert.equal(mob.aggroTargetId, null);
  assert.equal(mob.dirX, 0);
  assert.equal(mob.dirY, 0);
  assert.equal(mob.x, 0);
  assert.equal(mob.y, 0);
  assert.deepEqual(moveCalls, []);
});

test('真实巡逻路径优先于随机游荡，并遵守 waitTime 与端点往返', () => {
  const mob = makeMob({
    id: 'mob:patrol',
    x: 0,
    y: 0,
    homeX: 0,
    homeY: 0,
    aggroRange: 0,
    positionType: 'randomwalk',
    patrolNodes: [
      { serial: 1, x: 0, y: 0, waitTime: 0 },
      { serial: 2, x: 100, y: 0, waitTime: 2 },
      { serial: 3, x: 100, y: 50, waitTime: 0 },
    ],
  });
  let now = 10_000;

  let result = stepMob(mob, { now });
  assert.equal(result.state, MOB_AI_STATES.patrol);
  assert.equal(result.moved, false);
  assert.equal(mob.patrolIndex, 1);
  assert.equal(mob.patrolDirection, 1);
  assert.equal(mob.aiWanderSequence, 0);
  assert.equal(mob.x, 0);
  assert.equal(mob.y, 0);

  let outboundSteps = 0;
  while (mob.patrolWaitUntil === null && outboundSteps < 80) {
    now += 250;
    result = stepMob(mob, { now });
    if (result.moved) outboundSteps += 1;
  }
  assert.equal(result.state, MOB_AI_STATES.patrol);
  assert.ok(outboundSteps > 0);
  assert.ok(
    Math.hypot(mob.x - 100, mob.y) <= MOB_AI_RULES.patrolArrivalRadius,
  );
  assert.equal(mob.y, 0);
  assert.equal(mob.patrolIndex, 1);
  assert.equal(mob.dirX, 0);
  assert.equal(mob.dirY, 0);
  assert.ok(mob.patrolWaitUntil !== null);
  assert.equal(mob.patrolWaitUntil, now + 2000);
  const waitUntil = mob.patrolWaitUntil;

  now += 1999;
  result = stepMob(mob, { now });
  assert.equal(result.moved, false);
  assert.equal(mob.patrolIndex, 1);
  assert.equal(mob.patrolWaitUntil, waitUntil);

  now += 1;
  result = stepMob(mob, { now });
  assert.equal(result.moved, false);
  assert.equal(mob.patrolIndex, 2);
  assert.equal(mob.patrolWaitUntil, null);

  let secondLegMoved = false;
  for (let index = 0; index < 80 && mob.patrolDirection === 1; index += 1) {
    now += 250;
    result = stepMob(mob, { now });
    if (result.moved) secondLegMoved = true;
  }
  assert.equal(secondLegMoved, true);
  assert.equal(mob.patrolIndex, 1);
  assert.equal(mob.patrolDirection, -1);
  assert.ok(
    Math.hypot(mob.x - 100, mob.y - 50)
      <= MOB_AI_RULES.patrolArrivalRadius,
  );

  let returnMoved = false;
  let sawNegativeFacing = false;
  for (
    let index = 0;
    index < 80 && mob.patrolWaitUntil === null;
    index += 1
  ) {
    now += 250;
    result = stepMob(mob, { now });
    if (result.moved) returnMoved = true;
    if (mob.dirY < 0) sawNegativeFacing = true;
  }
  assert.equal(returnMoved, true);
  assert.equal(sawNegativeFacing, true);
  assert.equal(mob.patrolIndex, 1);
  assert.equal(mob.patrolDirection, -1);
  assert.ok(
    Math.hypot(mob.x - 100, mob.y) <= MOB_AI_RULES.patrolArrivalRadius,
  );
  assert.equal(mob.patrolWaitUntil, now + 2000);
});

test('randomwalk 无路径时围绕出生点临时游荡并在到达后暂停', () => {
  const mob = makeMob({
    id: 'mob:wander',
    x: 10,
    y: 20,
    homeX: 10,
    homeY: 20,
    aggroRange: 0,
    positionType: 'randomwalk',
  });
  const moveCalls = [];
  const move = (entity, dx, dy) => {
    moveCalls.push({ dx, dy });
    return directMove(entity, dx, dy);
  };
  let now = 5000;

  let result = stepMob(mob, { now, move });
  assert.equal(result.state, MOB_AI_STATES.wander);
  assert.equal(result.moved, false);
  assert.equal(mob.aiWanderSequence, 0);
  assert.equal(mob.aiWanderWaitUntil, now + MOB_AI_RULES.wanderPauseMs);
  assert.deepEqual(moveCalls, []);

  now = mob.aiWanderWaitUntil;
  result = stepMob(mob, { now, move });
  assert.equal(result.state, MOB_AI_STATES.wander);
  assert.equal(result.moved, true);
  assert.equal(mob.aiWanderSequence, 1);
  assert.equal(mob.aiWanderWaitUntil, null);
  assert.equal(moveCalls.length, 1);
  const goalDistance = Math.hypot(mob.aiGoalX - mob.homeX, mob.aiGoalY - mob.homeY);
  assert.ok(goalDistance >= 12);
  assert.ok(goalDistance <= MOB_AI_RULES.wanderRadius);
  assert.ok(
    Math.abs(Math.hypot(moveCalls[0].dx, moveCalls[0].dy) - 2.5) < 1e-9,
  );
  assert.ok(Math.abs((mob.x - mob.homeX) - moveCalls[0].dx) < 1e-9);
  assert.ok(Math.abs((mob.y - mob.homeY) - moveCalls[0].dy) < 1e-9);
  assert.ok(Math.abs(Math.hypot(mob.dirX, mob.dirY) - 1) < 2e-6);

  mob.x = mob.aiGoalX;
  mob.y = mob.aiGoalY;
  now += 250;
  result = stepMob(mob, { now, move });
  assert.equal(result.state, MOB_AI_STATES.wander);
  assert.equal(result.moved, false);
  assert.equal(mob.aiWanderSequence, 1);
  assert.equal(mob.aiWanderWaitUntil, now + MOB_AI_RULES.wanderPauseMs);
  assert.equal(moveCalls.length, 1);
  const previousGoal = { x: mob.aiGoalX, y: mob.aiGoalY };

  now = mob.aiWanderWaitUntil - 1;
  result = stepMob(mob, { now, move });
  assert.equal(result.moved, false);
  assert.equal(mob.aiWanderSequence, 1);

  now += 1;
  result = stepMob(mob, { now, move });
  assert.equal(result.state, MOB_AI_STATES.wander);
  assert.equal(mob.aiWanderSequence, 2);
  assert.notDeepEqual(
    { x: mob.aiGoalX, y: mob.aiGoalY },
    previousGoal,
  );
  const resumedGoalDistance = Math.hypot(
    mob.aiGoalX - mob.homeX,
    mob.aiGoalY - mob.homeY,
  );
  assert.ok(resumedGoalDistance >= 12);
  assert.ok(resumedGoalDistance <= MOB_AI_RULES.wanderRadius);
});

test('randomwalk 连续碰撞无位移时重新选择游荡目标并停顿', () => {
  const mob = makeMob({
    id: 'mob:blocked-wander',
    x: 0,
    y: 0,
    homeX: 0,
    homeY: 0,
    aggroRange: 0,
    positionType: 'randomwalk',
  });
  const blockedMove = (entity) => ({ x: entity.x, y: entity.y });
  let now = 1000;

  stepMob(mob, { now, move: blockedMove });
  now = mob.aiWanderWaitUntil;
  stepMob(mob, { now, move: blockedMove });
  const firstGoal = { x: mob.aiGoalX, y: mob.aiGoalY };
  assert.equal(mob.aiStuckTicks, 1);
  assert.equal(mob.aiWanderSequence, 1);

  for (let index = 0; index < 6; index += 1) {
    now += 250;
    stepMob(mob, { now, move: blockedMove });
  }
  assert.equal(mob.aiStuckTicks, 7);
  assert.equal(mob.aiWanderSequence, 1);
  assert.deepEqual(
    { x: mob.aiGoalX, y: mob.aiGoalY },
    firstGoal,
  );

  now += 250;
  const recovered = stepMob(mob, { now, move: blockedMove });
  assert.equal(recovered.state, MOB_AI_STATES.wander);
  assert.equal(recovered.moved, false);
  assert.equal(mob.aiStuckTicks, 0);
  assert.equal(mob.aiWanderSequence, 2);
  assert.equal(mob.aiWanderWaitUntil, now + MOB_AI_RULES.wanderPauseMs);
  assert.notDeepEqual(
    { x: mob.aiGoalX, y: mob.aiGoalY },
    firstGoal,
  );
  assert.equal(mob.x, 0);
  assert.equal(mob.y, 0);
});

test('追击目标并在进入攻击距离时按冷却返回 attackTargetId', () => {
  const player = makePlayer({ id: 'player:7', x: 200, y: 0 });
  const mob = makeMob({
    id: 'mob:chaser',
    x: 0,
    y: 0,
    homeX: 0,
    homeY: 0,
    aggroRange: 250,
    chaseRange: 300,
    territoryRadius: 300,
    runSpeed: 100,
    attackRange: 55,
    attackDelayMs: 1000,
    positionType: 'randomwalk',
  });
  let now = NOW_MS;

  let result = stepMob(mob, {
    now,
    dt: 2,
    players: [player],
  });
  assert.equal(result.state, MOB_AI_STATES.chase);
  assert.equal(result.targetId, player.id);
  assert.equal(result.attackTargetId, null);
  assert.equal(result.moved, true);
  assert.equal(mob.x, 2.5);
  assert.equal(mob.aggroTargetId, player.id);
  assert.equal(mob.dirX, 1);
  assert.equal(mob.dirY, 0);

  while (mob.x < 145) {
    now += 250;
    result = stepMob(mob, { now, players: [player] });
  }
  assert.equal(mob.x, 145);
  assert.equal(result.state, MOB_AI_STATES.chase);
  assert.equal(result.attackTargetId, null);

  now += 250;
  result = stepMob(mob, { now, players: [player] });
  assert.equal(result.state, MOB_AI_STATES.attack);
  assert.equal(result.targetId, player.id);
  assert.equal(result.attackTargetId, player.id);
  assert.equal(result.attackTarget, player);
  assert.equal(result.moved, false);

  mob.lastAttackAt = now;
  result = stepMob(mob, { now: now + 999, players: [player] });
  assert.equal(result.state, MOB_AI_STATES.attack);
  assert.equal(result.attackTargetId, null);
  assert.equal(result.attackTarget, null);

  result = stepMob(mob, { now: now + 1000, players: [player] });
  assert.equal(result.state, MOB_AI_STATES.attack);
  assert.equal(result.attackTargetId, player.id);
  assert.equal(result.attackTarget, player);
});

test('chase 与 territory 超限触发脱战，并保留 1 单位边界容差', () => {
  const chasePlayer = makePlayer({ x: 121, y: 0 });
  const chaseMob = makeMob({
    x: 0,
    y: 0,
    aggroRange: 50,
    chaseRange: 120,
    territoryRadius: 500,
    attackRange: 40,
  });
  chaseMob.aggroTargetId = chasePlayer.id;
  const withinChase = stepMob(chaseMob, { players: [chasePlayer] });
  assert.equal(withinChase.state, MOB_AI_STATES.chase);
  assert.equal(withinChase.moved, true);
  assert.equal(chaseMob.x, 2.5);

  const beyondChasePlayer = makePlayer({ x: 122, y: 0 });
  const beyondChaseMob = makeMob({
    x: 0,
    y: 0,
    aggroRange: 50,
    chaseRange: 120,
    territoryRadius: 500,
    attackRange: 40,
  });
  beyondChaseMob.aggroTargetId = beyondChasePlayer.id;
  const beyondChase = stepMob(beyondChaseMob, {
    players: [beyondChasePlayer],
  });
  assert.equal(beyondChase.state, MOB_AI_STATES.evade);
  assert.equal(beyondChase.attackTargetId, null);
  assert.equal(beyondChase.moved, false);
  assert.equal(beyondChaseMob.aggroTargetId, null);
  assert.equal(beyondChaseMob.x, 0);

  const territoryPlayer = makePlayer({ x: 130, y: 0 });
  const withinTerritoryMob = makeMob({
    x: 121,
    y: 0,
    homeX: 0,
    homeY: 0,
    aggroRange: 50,
    chaseRange: 500,
    territoryRadius: 120,
    attackRange: 40,
  });
  withinTerritoryMob.aggroTargetId = territoryPlayer.id;
  const withinTerritory = stepMob(withinTerritoryMob, {
    players: [territoryPlayer],
  });
  assert.equal(withinTerritory.state, MOB_AI_STATES.attack);
  assert.equal(withinTerritory.targetId, territoryPlayer.id);
  assert.equal(withinTerritory.attackTargetId, territoryPlayer.id);
  assert.equal(withinTerritoryMob.x, 121);

  const beyondTerritoryPlayer = makePlayer({ x: 131, y: 0 });
  const beyondTerritoryMob = makeMob({
    x: 122,
    y: 0,
    homeX: 0,
    homeY: 0,
    aggroRange: 50,
    chaseRange: 500,
    territoryRadius: 120,
    attackRange: 40,
  });
  beyondTerritoryMob.aggroTargetId = beyondTerritoryPlayer.id;
  const beyondTerritory = stepMob(beyondTerritoryMob, {
    players: [beyondTerritoryPlayer],
  });
  assert.equal(beyondTerritory.state, MOB_AI_STATES.evade);
  assert.equal(beyondTerritory.attackTargetId, null);
  assert.equal(beyondTerritory.moved, false);
  assert.equal(beyondTerritoryMob.aggroTargetId, null);
  assert.equal(beyondTerritoryMob.x, 122);
});

test('脱战后按当前移速回巢，进入 evade 不回血，抵巢时回满并恢复 idle', () => {
  const player = makePlayer({ id: 'player:puller', x: 300, y: 0 });
  const mob = makeMob({
    id: 'mob:returning',
    x: 100,
    y: 0,
    homeX: 0,
    homeY: 0,
    hp: 30,
    maxHp: 120,
    aggroRange: 50,
    chaseRange: 100,
    territoryRadius: 300,
    runSpeed: 100,
    aggroTargetId: player.id,
    dirX: 1,
    dirY: 0,
  });
  const moveCalls = [];
  const move = (entity, dx, dy) => {
    moveCalls.push({ dx, dy });
    return directMove(entity, dx, dy);
  };
  let now = NOW_MS;

  const entered = stepMob(mob, { now, players: [player], move });
  assert.equal(entered.state, MOB_AI_STATES.evade);
  assert.equal(entered.targetId, player.id);
  assert.equal(entered.attackTargetId, null);
  assert.equal(entered.moved, false);
  assert.equal(mob.hp, 30);
  assert.equal(mob.aggroTargetId, null);
  assert.equal(mob.evadeStartedAt, now);
  assert.deepEqual(moveCalls, []);

  const returnStep = 70 * 0.1 * 0.25;
  now += 250;
  let result = stepMob(mob, { now, players: [player], move });
  assert.equal(result.state, MOB_AI_STATES.evade);
  assert.equal(result.targetId, null);
  assert.equal(result.attackTargetId, null);
  assert.equal(result.moved, true);
  assert.equal(mob.hp, 30);
  assert.ok(Math.abs((100 - mob.x) - returnStep) < 1e-9);
  assert.equal(moveCalls.length, 1);

  let returnTicks = 1;
  while (mob.aiState === MOB_AI_STATES.evade && returnTicks < 100) {
    now += 250;
    result = stepMob(mob, { now, players: [player], move });
    returnTicks += 1;
  }
  assert.ok(returnTicks < 100);
  assert.equal(result.state, MOB_AI_STATES.idle);
  assert.equal(result.targetId, null);
  assert.equal(result.attackTargetId, null);
  assert.equal(result.moved, true);
  assert.ok(
    Math.hypot(mob.x - mob.homeX, mob.y - mob.homeY)
      <= MOB_AI_RULES.patrolArrivalRadius,
  );
  assert.ok(Math.abs(mob.y) < 1e-9);
  assert.equal(mob.hp, 120);
  assert.equal(mob.effectiveMoveSpeed, 100);
  assert.equal(mob.moveSpeed, 10);
  assert.equal(mob.aggroTargetId, null);
  assert.equal(mob.evadeStartedAt, null);
  assert.equal(mob.dirX, 0);
  assert.equal(mob.dirY, 0);
});

test('固定与雕像实体不移动，但攻击距离内仍可反击', () => {
  for (const positionType of ['fixed', 'statue']) {
    const player = makePlayer({ x: 100, y: 20 });
    const moveCalls = [];
    const move = (entity, dx, dy) => {
      moveCalls.push({ dx, dy });
      return directMove(entity, dx, dy);
    };

    const patroller = makeMob({
      id: `mob:${positionType}:patrol`,
      x: 10,
      y: 20,
      homeX: 10,
      homeY: 20,
      aggroRange: 0,
      runSpeed: 180,
      positionType,
      patrolNodes: [
        { x: 100, y: 20, waitTime: 0 },
        { x: 200, y: 20, waitTime: 0 },
      ],
    });
    const patrolResult = stepMob(patroller, { move });
    assert.equal(patrolResult.state, MOB_AI_STATES.idle);
    assert.equal(patrolResult.moved, false);
    assert.equal(patroller.x, 10);
    assert.equal(patroller.y, 20);
    assert.deepEqual(moveCalls, []);

    const chaser = makeMob({
      id: `mob:${positionType}:chase`,
      x: 10,
      y: 20,
      homeX: 10,
      homeY: 20,
      aggroRange: 0,
      attackRange: 10,
      runSpeed: 180,
      positionType,
      aggroTargetId: player.id,
    });
    const chaseResult = stepMob(chaser, { players: [player], move });
    assert.equal(chaseResult.state, MOB_AI_STATES.chase);
    assert.equal(chaseResult.targetId, player.id);
    assert.equal(chaseResult.moved, false);
    assert.equal(chaser.x, 10);
    assert.equal(chaser.y, 20);

    const attacker = makeMob({
      id: `mob:${positionType}:attack`,
      x: 10,
      y: 20,
      homeX: 10,
      homeY: 20,
      aggroRange: 0,
      attackRange: 100,
      runSpeed: 180,
      positionType,
      aggroTargetId: player.id,
    });
    const attackResult = stepMob(attacker, { players: [player], move });
    assert.equal(attackResult.state, MOB_AI_STATES.attack);
    assert.equal(attackResult.attackTargetId, player.id);
    assert.equal(attackResult.moved, false);
    assert.equal(attacker.x, 10);
    assert.equal(attacker.y, 20);
    assert.deepEqual(moveCalls, []);
  }
});
