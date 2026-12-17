import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CAST_PHASE_NAMES,
  CAST_PHASE_TICK_INTERVAL,
  DEFAULT_INITIAL_HATE,
  DISALLOWED_BATTLE_FLAG,
  ENGAGED_STATUS_FLAG,
  FLEE_CHASE_TEMPLATE_MODES,
  HATE_DECAY_TICK_INTERVAL,
  HATE_FINAL_CAP,
  HATE_REJECTED_TARGET_FLAGS,
  HATE_STATUS_FLAG_0X2000,
  HEARTBEAT_PHASES,
  HELP_EVENT_DELAY_PULSES,
  HELP_EVENT_TARGET_LIMIT,
  HELP_EVENT_TYPE,
  LINK_MOB_HELP_SLOT_LIMIT,
  MOB_ART_SLOTS,
  MOB_ART_SLOT_COUNT,
  MOB_AI_EXACT_BOUNDARIES,
  MOB_AI_EXACT_EVIDENCE,
  MOB_AI_EXACT_SOURCE,
  NEIGHBOR_TICK_INTERVAL,
  casterTypeCastingProbability,
  checkNpcAggro2,
  computeHateHvModFinal,
  computeHateHvModStatus,
  computeHateRawIncrement,
  findMaxHateTarget,
  helpHealSlot,
  integerHpPercent,
  isHpWimpy,
  isNpcHelperType,
  isPcTargetType,
  meleeTypeCastingProbability,
  performFleeTemplateAllowed,
  planLinkMobHelp,
  planShoutHelp,
  planShoutYell,
  recordHostileAction,
  reduceHateOverTime,
  resolveHelpEvent,
  rotateChaseAttackSlot,
  scaleMobRange,
  swapInterruptSlot,
  templarChaseHealSlot,
  truncTowardZero,
} from '../src/mob-ai-exact.js';

test('E39 常量完整保留心跳顺序、16 Art 槽位与兼容边界', () => {
  assert.equal(MOB_AI_EXACT_SOURCE, 'zoned-e39-exact-compatible');
  assert.equal(MOB_AI_EXACT_EVIDENCE.evidenceId, 'E39');
  assert.equal(
    MOB_AI_EXACT_EVIDENCE.binarySha256,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  );
  assert.equal(MOB_AI_EXACT_EVIDENCE.functions.checkNpcAggro2, '0x08090e58');
  assert.equal(MOB_AI_EXACT_EVIDENCE.functions.hateHvModStatus, '0x08093a70');
  assert.equal(MOB_AI_EXACT_EVIDENCE.functions.hateHvModFinal, '0x08093aec');
  assert.deepEqual(HEARTBEAT_PHASES, [
    'perform_get_neighbor',
    'perform_pathfinding',
    'perform_idlenpc',
    'perform_flee',
    'perform_chase',
    'perform_localspawn',
    'perform_managing_turning_spawn',
    'perform_cast',
    'perform_bullet',
    'perform_recast',
    'perform_violence',
  ]);
  assert.ok(HEARTBEAT_PHASES.indexOf('perform_flee')
    < HEARTBEAT_PHASES.indexOf('perform_chase'));
  assert.deepEqual(CAST_PHASE_NAMES, [
    'perform_cast',
    'perform_bullet',
    'perform_recast',
  ]);
  assert.equal(CAST_PHASE_TICK_INTERVAL, 5);
  assert.equal(NEIGHBOR_TICK_INTERVAL, 20);
  assert.equal(HATE_DECAY_TICK_INTERVAL, 60);
  assert.equal(DEFAULT_INITIAL_HATE, 10);
  assert.equal(HATE_FINAL_CAP, 200_000_000);
  assert.equal(LINK_MOB_HELP_SLOT_LIMIT, 8);
  assert.equal(HELP_EVENT_TARGET_LIMIT, 8);
  assert.equal(HELP_EVENT_DELAY_PULSES, 10);
  assert.equal(HELP_EVENT_TYPE, 2);
  assert.equal(DISALLOWED_BATTLE_FLAG, 0x200);
  assert.equal(HATE_STATUS_FLAG_0X2000, 0x2000);
  assert.equal(HATE_REJECTED_TARGET_FLAGS, 0x2200);
  assert.equal(ENGAGED_STATUS_FLAG, 0x10);
  assert.deepEqual(FLEE_CHASE_TEMPLATE_MODES, [
    'dummy',
    'knight',
    'templar',
    'wizard',
    'mystick',
    'slaughter',
    'basedummy',
  ]);
  assert.equal(MOB_ART_SLOTS.length, MOB_ART_SLOT_COUNT);
  assert.equal(MOB_ART_SLOTS.length, 16);
  assert.deepEqual(MOB_ART_SLOTS[0], {
    slot: 0,
    source: 'NpcBase',
    artField: 'art_id_1',
    role: 'heal',
  });
  assert.deepEqual(MOB_ART_SLOTS[1], {
    slot: 1,
    source: 'NpcSample',
    artField: 'art_id_1',
    role: 'heal',
  });
  assert.deepEqual(
    MOB_ART_SLOTS.slice(6, 12).map((entry) => entry.role),
    Array(6).fill('chase-attack'),
  );
  assert.deepEqual(
    MOB_ART_SLOTS.slice(12, 14).map((entry) => entry.role),
    ['flee-escape', 'flee-escape'],
  );
  assert.deepEqual(
    MOB_ART_SLOTS.slice(14, 16).map((entry) => entry.role),
    ['interrupt', 'interrupt'],
  );
  assert.ok(Object.isFrozen(HEARTBEAT_PHASES));
  assert.ok(Object.isFrozen(MOB_ART_SLOTS));
  assert.ok(Object.isFrozen(MOB_ART_SLOTS[0]));
  assert.match(MOB_AI_EXACT_BOUNDARIES.randomTable, /1000/);
  assert.match(MOB_AI_EXACT_BOUNDARIES.finalModifier, /NPCSample/);
  assert.match(MOB_AI_EXACT_BOUNDARIES.hateDecayFloat32, /float32/);
  assert.ok(Object.isFrozen(MOB_AI_EXACT_BOUNDARIES));
  assert.deepEqual(planShoutYell({
    candidates: [{ id: 1, type: 4, friendly: true, distance: 0 }],
  }), []);
});

test('truncTowardZero 与 NPC/PC 类型谓词遵循原版位掩码', () => {
  assert.equal(truncTowardZero(7.9), 7);
  assert.equal(truncTowardZero(-7.9), -7);
  assert.throws(() => truncTowardZero(Number.NaN), RangeError);
  assert.equal(isNpcHelperType(4), true);
  assert.equal(isNpcHelperType(5), true);
  assert.equal(isNpcHelperType(0x18), true);
  assert.equal(isNpcHelperType(0x19), true);
  assert.equal(isNpcHelperType(6), false);
  assert.equal(isPcTargetType(2), true);
  assert.equal(isPcTargetType(3), true);
  assert.equal(isPcTargetType(4), false);
});

test('checkNpcAggro2 保留阵营阈值、consider 过滤、等级与截断边界', () => {
  const self = { level: 8, hp: 50, maxHp: 100 };
  const target = { level: 12, hp: 100, maxHp: 100 };
  assert.equal(checkNpcAggro2({
    faction: -2999,
    self,
    target,
  }), 0);
  assert.equal(checkNpcAggro2({
    faction: -3000,
    consider: 3,
    targetFlags: 0,
    self,
    target,
  }), 0);
  assert.equal(checkNpcAggro2({
    faction: -3000,
    consider: 3,
    targetFlags: 1,
    self,
    target,
  }), -2910);
  assert.equal(checkNpcAggro2({
    faction: -5000,
    self: { level: 12, hp: 50, maxHp: 100 },
    target: { level: 12, hp: 100, maxHp: 100 },
  }), -5000);
  assert.equal(checkNpcAggro2({
    faction: -5000,
    self: { level: 8, hp: 50, maxHp: 100 },
    target: { level: 12, hp: 100, maxHp: 100 },
  }), -2910);
  assert.equal(checkNpcAggro2({
    faction: -3000,
    self: { level: 11, hp: 75, maxHp: 100 },
    target: { level: 12, hp: 100, maxHp: 100 },
  }), -2150);
  assert.equal(checkNpcAggro2({
    faction: -3000,
    self: { level: 1, hp: 0, maxHp: 100 },
    target: { level: 100, hp: 100, maxHp: 100 },
  }), 0);
  assert.throws(() => checkNpcAggro2({
    faction: -5000,
    self: { level: 1, hp: 10, maxHp: 0 },
    target,
  }), /self\.maxHp/);
});

test('recordHostileAction 新建初始 10 仇恨并按原版公式累加直接伤害仇恨', () => {
  const existing = {
    targetId: 'player:1',
    rawHate: 25,
    finalHate: 17,
    auxiliaryHate: 3,
    marker: '保留',
  };
  const hatesBefore = [existing];
  const snapshot = structuredClone(hatesBefore);
  const unchanged = recordHostileAction({
    targetId: 'player:1',
    hates: hatesBefore,
  });
  assert.equal(unchanged.created, false);
  assert.equal(unchanged.changed, false);
  assert.equal(unchanged.rawHate, 25);
  assert.equal(unchanged.finalHate, 17);
  assert.equal(unchanged.auxiliaryHate, 3);
  assert.equal(unchanged.rawIncrement, 0);
  assert.equal(unchanged.auxiliaryIncrement, 0);
  assert.deepEqual(unchanged.hates[0].marker, '保留');
  assert.deepEqual(hatesBefore, snapshot);

  const created = recordHostileAction({
    targetId: 'player:2',
    hates: hatesBefore,
  });
  assert.equal(created.created, true);
  assert.equal(created.changed, true);
  assert.equal(created.rawHate, 10);
  assert.equal(created.finalHate, 10);
  assert.equal(created.auxiliaryHate, 0);
  assert.equal(created.rawIncrement, 0);
  assert.equal(created.auxiliaryIncrement, 0);
  assert.equal(created.hates.length, 2);
  assert.deepEqual(hatesBefore, snapshot);

  const firstDamage = recordHostileAction({
    targetId: 'player:2',
    hates: [],
    totalDamage: 17,
    appliedDamage: 13,
    attackerHateBonus: 50,
  });
  assert.equal(firstDamage.created, true);
  assert.equal(firstDamage.rawIncrement, 26);
  assert.equal(firstDamage.auxiliaryIncrement, 13);
  assert.equal(firstDamage.rawHate, 36);
  assert.equal(firstDamage.finalHate, 10);
  assert.equal(firstDamage.auxiliaryHate, 13);

  const repeatedDamage = recordHostileAction({
    targetId: 'player:2',
    hates: firstDamage.hates,
    totalDamage: 20,
    appliedDamage: 16,
  });
  assert.equal(repeatedDamage.created, false);
  assert.equal(repeatedDamage.changed, true);
  assert.equal(repeatedDamage.rawIncrement, 20);
  assert.equal(repeatedDamage.auxiliaryIncrement, 16);
  assert.equal(repeatedDamage.rawHate, 56);
  assert.equal(repeatedDamage.finalHate, 10);
  assert.equal(repeatedDamage.auxiliaryHate, 29);

  const direct = recordHostileAction({
    targetId: 'player:2',
    hates: repeatedDamage.hates,
    rawIncrement: 7,
    auxiliaryIncrement: 5,
  });
  assert.equal(direct.rawHate, 63);
  assert.equal(direct.auxiliaryHate, 34);

  assert.equal(computeHateRawIncrement({
    totalDamage: 37,
    attackerHateBonus: 25,
  }), 46);
  assert.throws(() => recordHostileAction({
    targetId: '',
  }), /targetId/);
  assert.throws(() => recordHostileAction({
    targetId: 'player:3',
    totalDamage: -1,
  }), /totalDamage/);
});

test('computeHateHvModFinal 复现当前目标、血量、等级与距离四因子', () => {
  const current = computeHateHvModFinal({
    isCurrentTarget: true,
    attributeByte: 100,
    currentHp: 49,
    maxHp: 100,
    targetLevel: 50,
    distance: 100,
  });
  assert.equal(current.currentTargetFactor, 1.75);
  assert.equal(current.hpFactor, 1.25);
  assert.equal(current.levelFactor, 1);
  assert.equal(current.distanceFactor, 1);
  assert.equal(current.finalModifier, 500);

  const nonCurrent = computeHateHvModFinal({
    isCurrentTarget: false,
    attributeByte: 200,
    currentHp: 100,
    maxHp: 100,
    targetLevel: 100,
    distance: 200,
  });
  assert.equal(nonCurrent.currentTargetFactor, 1);
  assert.equal(nonCurrent.hpFactor, 1);
  assert.equal(nonCurrent.levelFactor, 0.6666666666666666);
  assert.equal(nonCurrent.distanceFactor, 0.6);
  assert.equal(nonCurrent.finalModifier, 327);

  const saturated = computeHateHvModFinal({
    isCurrentTarget: true,
    attributeByte: 999,
    currentHp: 0,
    maxHp: 1000,
    targetLevel: 0,
    distance: 0,
  });
  assert.equal(saturated.currentTargetFactor, 1.5);
  assert.equal(saturated.hpFactor, 1.4995);
  assert.equal(saturated.levelFactor, 1.5);
  assert.equal(saturated.distanceFactor, 1);
  assert.equal(saturated.finalModifier, 550);

  assert.throws(() => computeHateHvModFinal({
    maxHp: 0,
  }), /maxHp/);
});

test('computeHateHvModStatus 复现两项目标状态位标志的倍率与取整', () => {
  assert.deepEqual(computeHateHvModStatus(), {
    targetFlags: 0,
    scaledStatusMod: 100,
    statusMod: 100,
    evidenceSource: MOB_AI_EXACT_SOURCE,
  });
  assert.equal(computeHateHvModStatus({
    targetFlags: 0x1,
  }).statusMod, 120);
  assert.equal(computeHateHvModStatus({
    targetFlags: 0x2000,
  }).statusMod, 1);
  assert.equal(computeHateHvModStatus({
    targetFlags: 0x2001,
  }).statusMod, 1);
  assert.equal(computeHateHvModStatus({
    targetFlags: 0x4002,
  }).statusMod, 100);
  assert.throws(() => computeHateHvModStatus({
    targetFlags: 1.5,
  }), /targetFlags/);
});

test('reduceHateOverTime 应用四舍五入、raw 上限与写错字段缺陷', () => {
  const normalInput = {
    rawHate: 100,
    met: 100,
    statusMod: 120,
    finalMod: 500,
  };
  const snapshot = { ...normalInput };
  const normal = reduceHateOverTime(normalInput);
  assert.equal(normal.decay, 0.8);
  assert.equal(normal.rawAfterDecay, 80);
  assert.equal(normal.rawAfterDecayCap, 80);
  assert.equal(normal.rawHate, 80);
  assert.equal(normal.computedFinal, 480);
  assert.equal(normal.finalHate, 480);
  assert.equal(normal.defectApplied, false);
  assert.equal(normal.defect, null);
  assert.deepEqual(normalInput, snapshot);

  const rounded = reduceHateOverTime({
    rawHate: 10,
    met: 80,
    statusMod: 100,
    finalMod: 300,
  });
  assert.equal(rounded.decay, 0.76);
  assert.equal(rounded.rawAfterDecay, 8);
  assert.equal(rounded.rawHate, 8);
  assert.equal(rounded.finalHate, 24);

  assert.equal(reduceHateOverTime({ rawHate: 10, met: -1000 }).decay, 0.5);
  assert.equal(
    reduceHateOverTime({ rawHate: 100, met: 500 }).decay,
    0.99,
  );

  const rawCapped = reduceHateOverTime({
    rawHate: 400_000_000,
    met: 0,
    statusMod: 1,
    finalMod: 300,
  });
  assert.equal(rawCapped.decay, 0.6);
  assert.equal(rawCapped.rawAfterDecay, 240_000_000);
  assert.equal(rawCapped.rawAfterDecayCap, 200_000_000);
  assert.equal(rawCapped.rawHate, 200_000_000);
  assert.equal(rawCapped.finalHate, 6_000_000);
  assert.equal(rawCapped.defectApplied, false);

  const capped = reduceHateOverTime({
    rawHate: 250_000_000,
    met: 0,
    statusMod: 120,
    finalMod: 500,
  });
  assert.equal(capped.decay, 0.6);
  assert.equal(capped.rawAfterDecay, 150_000_000);
  assert.equal(capped.rawAfterDecayCap, 150_000_000);
  assert.equal(capped.computedFinal, 900_000_000);
  assert.equal(capped.rawHate, 200_000_000);
  assert.equal(capped.finalHate, 900_000_000);
  assert.equal(capped.defectApplied, true);
  assert.deepEqual(capped.defect, {
    code: 'FINAL_HATE_CAP_WRITTEN_TO_RAW',
    expectedField: 'finalHate',
    writtenField: 'rawHate',
    cap: 200_000_000,
  });
});

test('float32 边界夹具记录 double 衰减与单精度链的取整差异', () => {
  const result = reduceHateOverTime({
    rawHate: 833,
    met: 0,
    statusMod: 1,
    finalMod: 10,
  });
  assert.equal(result.decay, 0.6);
  assert.equal(result.rawAfterDecay, 500);
  assert.equal(result.rawAfterDecayCap, 500);
  assert.equal(result.computedFinal, 1);

  const constant = Math.fround(0.01);
  let float32Product = Math.fround(constant * Math.fround(1));
  float32Product = Math.fround(float32Product * constant);
  float32Product = Math.fround(float32Product * Math.fround(10));
  float32Product = Math.fround(
    float32Product * Math.fround(result.rawAfterDecayCap),
  );
  assert.equal(float32Product, 0.4999999701976776);
  assert.equal(Math.round(float32Product), 0);
  assert.notEqual(result.computedFinal, Math.round(float32Product));
});

test('scaleMobRange 以 MET 缩放 aggro/chase 原始范围', () => {
  assert.equal(scaleMobRange({ rawRange: 50, met: 80 }), 110);
  assert.equal(scaleMobRange({ rawRange: 160, met: 80 }), 352);
  assert.equal(scaleMobRange({ rawRange: 0, met: 999 }), 0);
  assert.throws(() => scaleMobRange({ rawRange: -1, met: 0 }), RangeError);
});

test('findMaxHateTarget 区分高仇恨与带 local_18 不更新缺陷的距离模式', () => {
  const candidates = [
    { id: 'a', x: 10, y: 0, hostile: true, alive: true, flags: 0, finalHate: 50 },
    { id: 'b', x: 20, y: 0, hostile: true, alive: true, flags: 0, finalHate: 80 },
    { id: 'blocked', x: 1, y: 0, hostile: true, alive: true, flags: 0x2000, finalHate: 999 },
    { id: 'not-hostile', x: 1, y: 0, hostile: false, alive: true, flags: 0, finalHate: 999 },
    { id: 'dead', x: 1, y: 0, hostile: true, alive: false, flags: 0, finalHate: 999 },
    { id: 'tie', x: 30, y: 0, hostile: true, alive: true, flags: 0, finalHate: 80 },
  ];
  const snapshot = structuredClone(candidates);
  const hateResult = findMaxHateTarget({
    candidates,
    self: { x: 0, y: 0 },
    spawnB50: 100,
  });
  assert.equal(hateResult.mode, 'hate');
  assert.equal(hateResult.selectedId, 'b');
  assert.equal(hateResult.bestHate, 80);
  assert.equal(hateResult.eligibleCount, 3);
  assert.equal(hateResult.defectApplied, false);
  assert.deepEqual(candidates, snapshot);

  const distanceCandidates = [
    { id: 'first', x: 10.6, y: 0, hostile: true, alive: true, flags: 0, finalHate: 1 },
    { id: 'hidden', x: 1, y: 0, hostile: true, alive: true, flags: 0x2000, finalHate: 999 },
    { id: 'blocked', x: 0, y: 0, hostile: true, alive: true, flags: 0x2000, finalHate: 999 },
    { id: 'second', x: 10.2, y: 0, hostile: true, alive: true, flags: 0, finalHate: 1 },
    { id: 'third-not-nearest', x: 10.8, y: 0, hostile: true, alive: true, flags: 0, finalHate: 1 },
    { id: 'fourth-too-far', x: 11.1, y: 0, hostile: true, alive: true, flags: 0, finalHate: 1 },
  ];
  const distanceResult = findMaxHateTarget({
    candidates: distanceCandidates,
    self: { x: 0, y: 0 },
    spawnB50: 0,
  });
  assert.equal(distanceResult.mode, 'distance');
  assert.equal(distanceResult.selectedId, 'third-not-nearest');
  assert.equal(distanceResult.distanceBaseline, 11);
  assert.equal(distanceResult.eligibleCount, 4);
  assert.equal(distanceResult.defectApplied, true);
  assert.deepEqual(distanceResult.defect, {
    code: 'DISTANCE_BASELINE_NOT_UPDATED',
    field: 'local_18',
    value: 11,
  });
  const noTarget = findMaxHateTarget({
    candidates: [],
    self: { x: 0, y: 0 },
    spawnB50: 0,
  });
  assert.equal(noTarget.selected, null);
  assert.equal(noTarget.selectedId, null);
});

test('findMaxHateTarget 默认只拒绝 0x2000，显式组合掩码再拒绝 0x200', () => {
  const candidates = [
    {
      id: 'battle-flag',
      x: 5,
      y: 0,
      hostile: true,
      alive: true,
      flags: DISALLOWED_BATTLE_FLAG,
      finalHate: 40,
    },
    {
      id: 'hidden-flag',
      x: 1,
      y: 0,
      hostile: true,
      alive: true,
      flags: HATE_STATUS_FLAG_0X2000,
      finalHate: 90,
    },
  ];
  const defaultResult = findMaxHateTarget({
    candidates,
    self: { x: 0, y: 0 },
    spawnB50: 100,
  });
  assert.equal(defaultResult.selectedId, 'battle-flag');
  assert.equal(defaultResult.eligibleCount, 1);

  const combinedResult = findMaxHateTarget({
    candidates,
    self: { x: 0, y: 0 },
    spawnB50: 100,
    rejectedFlagMask: HATE_REJECTED_TARGET_FLAGS,
  });
  assert.equal(combinedResult.selectedId, null);
  assert.equal(combinedResult.eligibleCount, 0);
});

test('findMaxHateTarget 按缩放追击/警戒范围和原始仇恨过滤候选', () => {
  const candidates = [
    {
      id: 'aggro-near',
      x: 30,
      y: 0,
      hostile: true,
      alive: true,
      flags: 0,
      rawHate: 0,
      finalHate: 10,
    },
    {
      id: 'hate-far',
      x: 80,
      y: 0,
      hostile: true,
      alive: true,
      flags: 0,
      rawHate: 5,
      finalHate: 500,
    },
    {
      id: 'too-far',
      x: 141,
      y: 0,
      hostile: true,
      alive: true,
      flags: 0,
      rawHate: 20,
      finalHate: 900,
    },
    {
      id: 'zero-hate-outside-aggro',
      x: 90,
      y: 0,
      hostile: true,
      alive: true,
      flags: 0,
      rawHate: 0,
      finalHate: 800,
    },
  ];
  const result = findMaxHateTarget({
    candidates,
    self: { x: 0, y: 0 },
    spawnB50: 100,
    scaledAggroRange: 50,
    scaledChaseRange: 140,
  });
  assert.equal(result.selectedId, 'hate-far');
  assert.equal(result.eligibleCount, 2);
  assert.equal(result.bestHate, 500);
  assert.throws(() => findMaxHateTarget({
    candidates,
    self: { x: 0, y: 0 },
    spawnB50: 100,
    scaledAggroRange: -1,
  }), /scaledAggroRange/);
});

test('planLinkMobHelp 固定 8 槽、无距离检查且已战斗成员仍补仇恨', () => {
  const members = [
    { id: 'self', engaged: true, currentTargetId: 'victim', hates: [] },
    { id: 'victim', engaged: true, currentTargetId: 'self', hates: [] },
    { id: 'invalid', valid: false, engaged: false },
    {
      id: 'engaged-other',
      engaged: true,
      currentTargetId: 'other',
      hates: [{ targetId: 'other', rawHate: 30, finalHate: 20 }],
    },
    {
      id: 'engaged-victim',
      engaged: true,
      currentTargetId: 'victim',
      hates: [{
        targetId: 'victim',
        rawHate: 40,
        finalHate: 25,
        auxiliaryHate: 2,
      }],
    },
    { id: 'idle-a', engaged: false, hates: [] },
    {
      id: 'idle-b',
      engaged: false,
      hates: [{ targetId: 'victim', rawHate: 7, finalHate: 4 }],
    },
    { id: 'idle-c', engaged: false, hates: [] },
    { id: 'overflow', engaged: false, hates: [] },
  ];
  const snapshot = structuredClone(members);
  const plan = planLinkMobHelp({
    selfId: 'self',
    victimId: 'victim',
    members,
  });
  assert.equal(plan.slotLimit, 8);
  assert.equal(plan.totalMembers, 9);
  assert.equal(plan.overflowCount, 1);
  assert.equal(plan.distanceCheckApplied, false);
  assert.equal(plan.assignments.length, 8);
  assert.deepEqual(plan.assignments.map((entry) => entry.action), [
    'skip-self',
    'skip-victim',
    'skip-invalid',
    'record-hate-only',
    'record-hate-only',
    'record-hate-and-switch',
    'record-hate-and-switch',
    'record-hate-and-switch',
  ]);
  const engagedOther = plan.assignments[3];
  assert.equal(engagedOther.hateAction.created, true);
  assert.equal(engagedOther.nextMember.currentTargetId, 'other');
  assert.equal(engagedOther.nextMember.hates.length, 2);
  assert.equal(engagedOther.nextMember.hates[1].rawHate, 10);

  const engagedVictim = plan.assignments[4];
  assert.equal(engagedVictim.hateAction.created, false);
  assert.equal(engagedVictim.hateAction.rawHate, 40);
  assert.equal(engagedVictim.hateAction.finalHate, 25);
  assert.equal(engagedVictim.hateAction.auxiliaryHate, 2);
  assert.equal(engagedVictim.nextMember.currentTargetId, 'victim');

  const idleA = plan.assignments[5];
  assert.equal(idleA.nextMember.engaged, true);
  assert.equal(idleA.nextMember.currentTargetId, 'victim');
  assert.equal(idleA.nextMember.statusFlags & ENGAGED_STATUS_FLAG, ENGAGED_STATUS_FLAG);
  assert.equal(idleA.nextMember.helpSuppressionCount, 1);
  assert.equal(idleA.nextMember.hates[0].rawHate, 10);

  const idleB = plan.assignments[6];
  assert.equal(idleB.hateAction.created, false);
  assert.equal(idleB.nextMember.hates[0].rawHate, 7);
  assert.equal(idleB.nextMember.hates[0].finalHate, 4);
  assert.deepEqual(members, snapshot);
});

test('planShoutHelp 仅接受 PC、helpRange 与友好候选并限制 8 个 type 2 事件', () => {
  const validCandidates = Array.from({ length: 10 }, (_, index) => ({
    id: `c${index}`,
    type: index % 2 === 0 ? 4 : 0x18,
    flags: 0,
    friendly: true,
    distance: index === 0 ? 100.9 : index,
  }));
  const candidates = [
    validCandidates[0],
    {
      id: 'masked-type',
      type: 0x19,
      flags: 0,
      friendly: true,
      distance: 10,
    },
    {
      id: 'blocked-flags',
      type: 4,
      flags: 0x200,
      friendly: true,
      distance: 1,
    },
    {
      id: 'hostile',
      type: 4,
      flags: 0,
      friendly: false,
      distance: 1,
    },
    {
      id: 'outside-rounding',
      type: 4,
      flags: 0,
      friendly: true,
      distance: 100.9,
    },
    ...validCandidates.slice(1),
  ];
  const snapshot = structuredClone(candidates);
  const events = planShoutHelp({
    target: { id: 101, type: 2 },
    helperId: 'helper-1',
    helpRange: 100,
    candidates,
  });
  assert.equal(events.length, 8);
  assert.deepEqual(events[0], {
    type: 2,
    delayPulses: 10,
    sourceId: 'helper-1',
    recipientId: 'c0',
    targetId: 101,
    evidenceSource: 'zoned-e39-exact-compatible',
  });
  assert.ok(events.some((event) => event.recipientId === 'masked-type'));
  assert.ok(!events.some((event) => event.recipientId === 'blocked-flags'));
  assert.ok(!events.some((event) => event.recipientId === 'hostile'));
  assert.ok(events.every((event) => event.type === HELP_EVENT_TYPE));
  assert.ok(events.every((event) => event.delayPulses === HELP_EVENT_DELAY_PULSES));
  assert.deepEqual(candidates, snapshot);
  assert.deepEqual(planShoutHelp({
    target: { id: 102, type: 4 },
    helperId: 'helper-1',
    helpRange: 100,
    candidates,
  }), []);
  assert.deepEqual(planShoutHelp({
    target: { id: 101, type: 2 },
    helperId: 'helper-1',
    helpRange: 0,
    candidates,
  }), []);
  assert.throws(() => planShoutHelp({
    target: { id: 101, type: 2 },
    helpRange: 0x10000,
    candidates,
  }), /helpRange/);
});

test('resolveHelpEvent 区分已战斗候选与未战斗候选，并继续求援治疗窗口', () => {
  const engaged = {
    id: 'engaged',
    engaged: true,
    currentTargetId: 'other',
    hates: [{ targetId: 'other', rawHate: 33, finalHate: 22 }],
  };
  const engagedSnapshot = structuredClone(engaged);
  const skipped = resolveHelpEvent({
    candidate: engaged,
    victimId: 'player:7',
    hpPercent: 27,
  });
  assert.equal(skipped.engagementSkipped, true);
  assert.equal(skipped.recordsHate, false);
  assert.equal(skipped.switchesTarget, false);
  assert.equal(skipped.healSlot, 0);
  assert.deepEqual(skipped.nextCandidate.hates, engaged.hates);
  assert.deepEqual(engaged, engagedSnapshot);

  const idle = {
    id: 'idle',
    engaged: false,
    consider: 2,
    currentTargetId: null,
    hates: [],
  };
  const applied = resolveHelpEvent({
    candidate: idle,
    victimId: 'player:7',
    hpPercent: 57,
  });
  assert.equal(applied.engagementSkipped, false);
  assert.equal(applied.recordsHate, true);
  assert.equal(applied.switchesTarget, true);
  assert.equal(applied.healSlot, 1);
  assert.equal(applied.nextCandidate.engaged, true);
  assert.equal(applied.nextCandidate.currentTargetId, 'player:7');
  assert.equal(applied.nextCandidate.hates[0].rawHate, 10);

  const rejected = resolveHelpEvent({
    candidate: {
      id: 'con',
      engaged: false,
      consider: 3,
      hates: [],
    },
    victimId: 'player:7',
    hpPercent: 27,
  });
  assert.equal(rejected.engagementSkipped, true);
  assert.equal(rejected.recordsHate, false);
  assert.equal(rejected.healSlot, 0);
});

test('templar 追击与求援治疗窗口互不混用', () => {
  assert.equal(templarChaseHealSlot(20), null);
  assert.equal(templarChaseHealSlot(21), 0);
  assert.equal(templarChaseHealSlot(29), 0);
  assert.equal(templarChaseHealSlot(30), null);
  assert.equal(templarChaseHealSlot(50), null);
  assert.equal(templarChaseHealSlot(51), 1);
  assert.equal(templarChaseHealSlot(59), 1);
  assert.equal(templarChaseHealSlot(60), null);
  assert.equal(templarChaseHealSlot(26), 0);
  assert.equal(templarChaseHealSlot(56), 1);

  assert.equal(helpHealSlot(25), null);
  assert.equal(helpHealSlot(26), 0);
  assert.equal(helpHealSlot(29), 0);
  assert.equal(helpHealSlot(30), null);
  assert.equal(helpHealSlot(55), null);
  assert.equal(helpHealSlot(56), 1);
  assert.equal(helpHealSlot(59), 1);
  assert.equal(helpHealSlot(60), null);
  assert.equal(helpHealSlot(21), null);
  assert.equal(helpHealSlot(51), null);

  assert.equal(integerHpPercent(21, 100), 21);
  assert.equal(integerHpPercent(299, 1000), 29);
  assert.equal(templarChaseHealSlot({ hp: 29, maxPct: 100, maxHp: 100 }), 0);
  assert.equal(helpHealSlot({ hpPercent: 58 }), 1);
  assert.throws(() => helpHealSlot(101), RangeError);
});

test('isHpWimpy 保留目标为空提前返回、HP 阈值与置清 bit0 语义', () => {
  const common = {
    npcType: 4,
    pureVitHp: 101,
    wimpyRate: 50,
  };
  const clearLow = isHpWimpy({
    ...common,
    target: { hp: 40 },
    self: { hp: 50 },
    stateFlags: 0x3,
    inBattle: true,
  });
  assert.equal(clearLow.applicable, true);
  assert.equal(clearLow.threshold, 51);
  assert.equal(clearLow.belowThreshold, true);
  assert.equal(clearLow.stateFlags, 0x2);
  assert.equal(clearLow.changed, true);
  assert.equal(clearLow.clearPath, true);

  const setBit = isHpWimpy({
    ...common,
    target: { hp: 60 },
    self: { hp: 50 },
    stateFlags: 0,
  });
  assert.equal(setBit.stateFlags, 1);
  assert.equal(setBit.changed, true);
  assert.equal(setBit.clearPath, false);

  const restored = isHpWimpy({
    ...common,
    target: { hp: 60 },
    self: { hp: 51 },
    stateFlags: 0x3,
  });
  assert.equal(restored.belowThreshold, false);
  assert.equal(restored.stateFlags, 0x2);
  assert.equal(restored.changed, true);

  const noTarget = isHpWimpy({
    ...common,
    target: null,
    self: { hp: 1 },
    stateFlags: 1,
  });
  assert.equal(noTarget.applicable, true);
  assert.equal(noTarget.threshold, null);
  assert.equal(noTarget.stateFlags, 1);
  assert.equal(noTarget.changed, false);

  const wrongType = isHpWimpy({
    ...common,
    npcType: 6,
    target: { hp: 0 },
    self: { hp: 1 },
    stateFlags: 1,
  });
  assert.equal(wrongType.applicable, false);
  assert.equal(wrongType.stateFlags, 1);

  assert.equal(performFleeTemplateAllowed(1), true);
  assert.equal(performFleeTemplateAllowed(0), false);
  assert.equal(performFleeTemplateAllowed(2), false);
  assert.equal(performFleeTemplateAllowed(3), false);
});

test('施法概率按 MET 计算 desired/chance，并严格使用 roll < threshold', () => {
  const base = {
    met: 80,
    chaseRange: 160,
    attackRange: 50,
    spawnB50: 100,
    roll: 5,
  };
  const atAttack = casterTypeCastingProbability({
    ...base,
    distance: 50,
  });
  assert.equal(atAttack.desired, 435.2);
  assert.equal(atAttack.lookupThreshold, 6);
  assert.equal(atAttack.triggered, true);
  assert.equal(casterTypeCastingProbability({
    ...base,
    distance: 50,
    roll: 6,
  }).triggered, false);
  assert.equal(casterTypeCastingProbability({
    ...base,
    distance: 90,
  }).lookupThreshold, 10);
  assert.equal(casterTypeCastingProbability({
    ...base,
    distance: 91,
  }).lookupThreshold, 50);
  assert.equal(casterTypeCastingProbability({
    ...base,
    distance: 435.2,
  }).lookupThreshold, 0);
  assert.equal(casterTypeCastingProbability({
    ...base,
    distance: 91,
    roll: 49,
  }).triggered, true);
  assert.equal(casterTypeCastingProbability({
    ...base,
    distance: 91,
    roll: 50,
  }).triggered, false);

  const lowDesired = casterTypeCastingProbability({
    met: 0,
    chaseRange: 100,
    attackRange: 50,
    distance: 107.9,
    spawnB50: 10,
    roll: 0,
  });
  assert.equal(lowDesired.desired, 108);
  assert.equal(lowDesired.lookupThreshold, 50);
  assert.equal(casterTypeCastingProbability({
    met: 0,
    chaseRange: 100,
    attackRange: 50,
    distance: 108,
    spawnB50: 10,
    roll: 0,
  }).lookupThreshold, 0);

  const autoSuccess = casterTypeCastingProbability({
    met: 80,
    chaseRange: 160,
    attackRange: 50,
    distance: 50,
    spawnB50: 0,
  });
  assert.equal(autoSuccess.autoSuccess, true);
  assert.equal(autoSuccess.lookupThreshold, 1);
  assert.equal(autoSuccess.triggered, true);

  assert.equal(meleeTypeCastingProbability({
    distance: 40,
    attackRange: 40,
    roll: 49,
  }).triggered, true);
  assert.equal(meleeTypeCastingProbability({
    distance: 40,
    attackRange: 40,
    roll: 50,
  }).triggered, false);
  assert.equal(meleeTypeCastingProbability({
    distance: 41,
    attackRange: 40,
    roll: 0,
  }).lookupThreshold, 0);
});

test('追击攻击与打断槽重排返回副本并按证据范围校验', () => {
  const slots = Array.from({ length: 16 }, (_, index) => `art-${index}`);
  const snapshot = [...slots];
  const chase = rotateChaseAttackSlot({
    slots,
    selectedSlot: 6,
  });
  assert.deepEqual(chase.slots, [
    ...snapshot.slice(0, 6),
    ...snapshot.slice(7, 12),
    snapshot[6],
    ...snapshot.slice(12),
  ]);
  assert.equal(chase.movedFrom, 6);
  assert.equal(chase.movedTo, 11);
  assert.equal(chase.changed, true);
  assert.deepEqual(slots, snapshot);

  const chaseAtEnd = rotateChaseAttackSlot({
    slots,
    selectedSlot: 11,
  });
  assert.deepEqual(chaseAtEnd.slots, slots);
  assert.notEqual(chaseAtEnd.slots, slots);
  assert.equal(chaseAtEnd.changed, false);

  const interrupt = swapInterruptSlot({
    slots,
    selectedSlot: 14,
  });
  assert.equal(interrupt.slots[14], snapshot[15]);
  assert.equal(interrupt.slots[15], snapshot[14]);
  assert.equal(interrupt.changed, true);
  assert.deepEqual(slots, snapshot);
  const interruptEnd = swapInterruptSlot({
    slots,
    selectedSlot: 15,
  });
  assert.deepEqual(interruptEnd.slots, slots);
  assert.equal(interruptEnd.changed, false);

  assert.throws(() => rotateChaseAttackSlot({
    slots,
    selectedSlot: 5,
  }), /6\.\.11/);
  assert.throws(() => rotateChaseAttackSlot({
    slots: slots.slice(0, 15),
    selectedSlot: 6,
  }), /16/);
  assert.throws(() => swapInterruptSlot({
    slots,
    selectedSlot: 13,
  }), /14\.\.15/);
});
