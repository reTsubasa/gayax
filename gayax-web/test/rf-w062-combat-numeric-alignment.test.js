import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  MOB_AI_RULES,
  isLowLevelPassiveMob,
  resolveMobAiProfile,
} from '../src/mob-ai.js';
import { scaleMobRange } from '../src/mob-ai-exact.js';
import {
  GAYAX_LEGACY_PROGRESSION_TABLES,
  getMob,
} from '../src/game-data.js';
import {
  ATTACKABLE_DISTANCE_MIN,
  describeAttackableDistance,
} from '../src/model-ranges.js';
import {
  GAMEPLAY_RULES,
  SKILL_EXP_MAX_LEVEL,
  SKILL_EXP_REQUIREMENT_TABLE,
  applySkillExperience,
  getLoadedSkillRequirements,
  getMobCombatStats,
  normalizeSkillExpTable,
  resolveKillRewards,
  resolveSkillRequirement,
  skillExperienceProgress,
  splitExperienceReward,
} from '../src/gameplay-engine.js';
import { ZoneMobRuntime } from '../src/mob-runtime.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(here, '..');

function spawnGroupForMob(mobId) {
  return {
    id: 1,
    zoneId: 999,
    eventId: 0,
    localX: 300,
    localY: 250,
    z: 5,
    radius: 0,
    respawnSeconds: 20,
    type: 'SPAWN_NPC',
    patrolPathId: 0,
    heading: 0,
    linkMobFlag: 0,
    linkMobRadius: 0,
    territoryRadius: 140,
    mobs: [{
      npcSpawnId: 1,
      mobId,
      weight: 100,
      heading: 0,
      roles: {},
    }],
  };
}

function createRuntimeForMob(mobId) {
  return new ZoneMobRuntime({
    spawnGroups: [spawnGroupForMob(mobId)],
    initialSpawning: true,
    random: () => 0.5,
    now: () => 100_000,
  });
}

test('W062 E180 NPC 徒手与显式武器伤害向量精确匹配', () => {
  const unarmedCases = [
    { mobId: 10567, level: 1, expected: [94, 105] },
    { mobId: 10288, level: 20, expected: [103, 111] },
    { mobId: 10387, level: 50, expected: [103, 116] },
  ];
  for (const entry of unarmedCases) {
    const stats = getMobCombatStats(entry.mobId, () => 0);
    assert.equal(stats.selectedLevel, entry.level);
    assert.deepEqual([stats.attackMin, stats.attackMax], entry.expected);
    assert.deepEqual(stats.raw.weaponDamage, { min: 0, max: 0 });
    assert.deepEqual(stats.diagnostics.weaponBinding, {
      source: 'unarmed',
      explicit: false,
      dropRowsUsedAsEquipment: false,
    });
    assert.ok(stats.drops.length > 0, '真实 drop 行存在但不得自动装备为武器');
    assert.deepEqual(stats.diagnostics.temporaryRules, [
      'mob-armor-scale-0.05',
      'mob-delay-clamp-1000-4000',
      'default-target-attackable-range',
    ]);
  }

  const weaponCases = [
    { mobId: 10567, maxLevel: 1, weapon: [9, 11], expected: [94, 105], weaponTerm: [0, 0] },
    { mobId: 10288, maxLevel: 20, weapon: [17, 21], expected: [109, 119], weaponTerm: [6, 8] },
    { mobId: 10387, maxLevel: 50, weapon: [23, 28], expected: [125, 143], weaponTerm: [22, 27] },
  ];
  for (const entry of weaponCases) {
    const sourceMob = getMob(entry.mobId);
    const stats = getMobCombatStats({
      ...sourceMob,
      level: { min: entry.maxLevel, max: entry.maxLevel },
      weaponDamage: {
        min: entry.weapon[0],
        max: entry.weapon[1],
      },
    }, () => 0);
    assert.deepEqual([stats.attackMin, stats.attackMax], entry.expected);
    assert.deepEqual(
      stats.diagnostics.combatScaling.weaponTerm,
      { min: entry.weaponTerm[0], max: entry.weaponTerm[1] },
    );
    assert.deepEqual(stats.diagnostics.weaponBinding, {
      source: 'explicit-weaponDamage',
      explicit: true,
      dropRowsUsedAsEquipment: false,
    });
  }

  const sourceMob = getMob(10288);
  const viaActive = getMobCombatStats({
    ...sourceMob,
    level: { min: 20, max: 20 },
    activeWeaponDamage: { min: 17, max: 21 },
  }, () => 0);
  assert.deepEqual(
    [viaActive.attackMin, viaActive.attackMax],
    [109, 119],
  );
  assert.equal(
    viaActive.diagnostics.weaponBinding.source,
    'explicit-activeWeaponDamage',
  );

  const viaEquipment = getMobCombatStats({
    ...sourceMob,
    level: { min: 20, max: 20 },
    equipment: {
      weapon: {
        weaponDamage: { min: 17, max: 21 },
      },
    },
  }, () => 0);
  assert.deepEqual(
    [viaEquipment.attackMin, viaEquipment.attackMax],
    [109, 119],
  );
  assert.equal(
    viaEquipment.diagnostics.weaponBinding.source,
    'explicit-equipment-weapon',
  );

  const precedence = getMobCombatStats({
    ...sourceMob,
    level: { min: 20, max: 20 },
    weaponDamage: { min: 17, max: 21 },
    activeWeaponDamage: { min: 23, max: 28 },
  }, () => 0);
  assert.equal(
    precedence.diagnostics.weaponBinding.source,
    'explicit-weaponDamage',
  );
  assert.deepEqual(
    [precedence.attackMin, precedence.attackMax],
    [109, 119],
  );
});

test('W062 E180 attackable 距离三处 f32 store 与敏感度隔离', () => {
  assert.equal(ATTACKABLE_DISTANCE_MIN, 5.5242719650268555);
  const cases = [
    {
      attacker: { model: 1005, height: 35 },
      target: { model: 1005, height: 35 },
      expected: {
        attackerPart: 3.1500000953674316,
        targetRawPart: 2.450000047683716,
        targetPart: 3,
        rawTotal: 6.150000095367432,
      },
    },
    {
      attacker: { model: 1005, height: 35 },
      target: { model: 1036, height: 120 },
      expected: {
        attackerPart: 3.1500000953674316,
        targetRawPart: 4.800000190734863,
        targetPart: 4.800000190734863,
        rawTotal: 7.950000286102295,
      },
    },
    {
      attacker: { model: 1036, height: 120 },
      target: { model: 1005, height: 35 },
      expected: {
        attackerPart: 10.800000190734863,
        targetRawPart: 2.450000047683716,
        targetPart: 3,
        rawTotal: 13.800000190734863,
      },
    },
    {
      attacker: { model: 1038, height: 240 },
      target: { model: 1005, height: 35 },
      expected: {
        attackerPart: 21.600000381469727,
        targetRawPart: 2.450000047683716,
        targetPart: 3,
        rawTotal: 24.600000381469727,
      },
    },
  ];
  for (const entry of cases) {
    const details = describeAttackableDistance(entry.attacker, entry.target);
    assert.equal(details.attackerPart, entry.expected.attackerPart);
    assert.equal(details.targetRawPart, entry.expected.targetRawPart);
    assert.equal(details.targetPart, entry.expected.targetPart);
    assert.equal(details.rawTotal, entry.expected.rawTotal);
    assert.equal(details.value, entry.expected.rawTotal);
  }

  const sensitivity = describeAttackableDistance(
    { model: 1005, height: 35, weaponAttackRange: 2000 },
    { model: 1036, height: 120 },
  );
  assert.equal(sensitivity.attackerPart, 703.1500244140625);
  assert.equal(sensitivity.value, 707.9500122070312);
  assert.notEqual(
    sensitivity.value,
    getMobCombatStats(10567, () => 0).diagnostics.attackableDistance.value,
  );
  assert.equal(
    getMobCombatStats(10567, () => 0).diagnostics.attackableDistance.value,
    10.149999618530273,
  );
});

test('W062 E180 MET 全精度、真实代表行与低等级主动门禁', () => {
  assert.deepEqual(
    [50, 160, 200, 230].map((rawRange) => (
      scaleMobRange({ rawRange, met: 80 })
    )),
    [110, 352, 440, 506],
  );
  assert.equal(
    scaleMobRange({ rawRange: 51, met: 120 }),
    142.8000030517578,
  );
  assert.equal(
    scaleMobRange({ rawRange: 52, met: 120 }),
    145.60000610351562,
  );

  const profileFor = (aggroRange, chaseRange, met) => resolveMobAiProfile({
    aggroRange,
    chaseRange,
    rawAggroRange: aggroRange,
    rawChaseRange: chaseRange,
    met,
    runSpeed: 80,
    hp: 100,
    maxHp: 100,
    positionType: 'fixed',
    model: 1005,
    height: 35,
  });
  for (const entry of [
    { aggro: 50, chase: 160, expected: 352 },
    { aggro: 50, chase: 200, expected: 440 },
    { aggro: 50, chase: 230, expected: 506 },
  ]) {
    const profile = profileFor(entry.aggro, entry.chase, 80);
    assert.equal(profile.aggroDetectionRadius, 50);
    assert.equal(profile.aggroRadius, 110);
    assert.equal(profile.chaseRadius, entry.expected);
  }
  assert.equal(
    profileFor(50, 51, 120).chaseRadius,
    142.8000030517578,
  );
  assert.equal(
    profileFor(50, 52, 120).chaseRadius,
    145.60000610351562,
  );

  assert.equal(MOB_AI_RULES.lowLevelPassiveThreshold, 0);
  const levelOneMob = getMob(10567);
  assert.equal(isLowLevelPassiveMob(levelOneMob), false);
  assert.equal(
    isLowLevelPassiveMob(levelOneMob, {
      ...MOB_AI_RULES,
      lowLevelPassiveThreshold: 20,
    }),
    true,
  );
  assert.equal(GAMEPLAY_RULES.temporary.mobArmorScale, 0.05);
  assert.match(GAMEPLAY_RULES.temporary.mobDelayFormula, /1000ms, 4000ms/);
});

test('W062 E180 HP 边界回写精确记录 lethal 与 overkill', () => {
  const cases = [
    {
      damage: 94,
      hpAfter: 6,
      appliedDamage: 94,
      overkill: 0,
      killed: false,
    },
    {
      damage: 100,
      hpAfter: 0,
      appliedDamage: 100,
      overkill: 0,
      killed: true,
    },
    {
      damage: 105,
      hpAfter: 0,
      appliedDamage: 100,
      overkill: 5,
      killed: true,
    },
  ];
  for (const entry of cases) {
    const runtime = createRuntimeForMob(10567);
    const mob = runtime.entities[0];
    assert.equal(mob.maxHp, 100);
    const hit = runtime.damageEntity(mob.id, entry.damage, 100_000);
    assert.equal(hit.ok, true);
    assert.equal(hit.damageRequested, entry.damage);
    assert.equal(hit.hpBefore, 100);
    assert.equal(hit.hpAfter, entry.hpAfter);
    assert.equal(hit.appliedDamage, entry.appliedDamage);
    assert.equal(hit.overkill, entry.overkill);
    assert.equal(hit.killed, entry.killed);
    assert.equal(hit.lethal, entry.killed);
    assert.equal(mob.hp, entry.hpAfter);
  }
});

test('W062 E180 实表奖励向量与 53/50 f32 分账对齐', () => {
  const rewardCases = [
    { mob: 10567, playerLevel: 1, raw: 5, proper: 5, corrected: 5, total: 8, xp: 5, skillXp: 3 },
    { mob: 10288, playerLevel: 20, raw: 480, proper: 480, corrected: 480, total: 479, xp: 287, skillXp: 192 },
    { mob: 10288, playerLevel: 19, raw: 480, proper: 404, corrected: 442, total: 441, xp: 265, skillXp: 176 },
    { mob: 10288, playerLevel: 1, raw: 480, proper: 5, corrected: 6, total: 10, xp: 6, skillXp: 4 },
    { mob: 10387, playerLevel: 50, raw: 18704, proper: 18704, corrected: 18704, total: 18703, xp: 11222, skillXp: 7481 },
  ];
  for (const entry of rewardCases) {
    const reward = resolveKillRewards({
      mob: entry.mob,
      playerLevel: entry.playerLevel,
      random: () => 0.5,
    });
    assert.equal(reward.rawXp, entry.raw);
    assert.equal(reward.properXp, entry.proper);
    assert.equal(reward.correctedXp, entry.corrected);
    assert.equal(reward.totalXp, entry.total);
    assert.equal(reward.xp, entry.xp);
    assert.equal(reward.levelXp, entry.xp);
    assert.equal(reward.skillXp, entry.skillXp);
  }

  assert.deepEqual(
    splitExperienceReward({
      totalXp: 53,
      skillExpPortion: 50,
    }),
    {
      totalXp: 53,
      xp: 27,
      levelXp: 27,
      skillXp: 26,
      skillExpPortion: 50,
    },
  );
});

test('W062 E180 skill_exp uint32 回绕、需求表与 1000 级溢出状态', () => {
  assert.equal(SKILL_EXP_MAX_LEVEL, 1000);
  const normalized = normalizeSkillExpTable(
    GAYAX_LEGACY_PROGRESSION_TABLES.skillDef,
  );
  assert.equal(normalized.length, 1001);
  assert.equal(normalized[0].level, 0);
  assert.equal(
    normalized.find((row) => row.level === 699).point,
    3874123236,
  );
  assert.equal(
    normalized.find((row) => row.level === 700).point,
    3900278946,
  );
  assert.equal(
    normalized.filter((row) => row.level >= 701 && row.point === 0).length,
    300,
  );
  assert.equal(
    normalized.filter((row) => row.point === 4294967296).length,
    0,
  );

  const requirements = getLoadedSkillRequirements();
  assert.equal(requirements.length, 1000);
  assert.equal(SKILL_EXP_REQUIREMENT_TABLE.length, 1000);
  assert.equal(requirements[0], 21);
  assert.equal(requirements.filter((value) => value === 0).length, 300);

  for (const [totalSkillLevel, rowNumber, requirement] of [
    [0, 1, 21],
    [1, 2, 31],
    [699, 700, 3900278946],
    [700, 701, 0],
    [999, 1000, 0],
    [1000, 1000, 0],
  ]) {
    assert.deepEqual(
      resolveSkillRequirement({ totalSkillLevel }),
      { totalSkillLevel, rowNumber, requirement },
    );
  }

  const wrappedRequirements = Array.from({ length: 1000 }, () => 0);
  wrappedRequirements[0] = 4294967296;
  assert.equal(
    resolveSkillRequirement({
      totalSkillLevel: 0,
      loadedRequirements: wrappedRequirements,
    }).requirement,
    0,
  );
  assert.throws(
    () => resolveSkillRequirement({
      totalSkillLevel: 0,
      loadedRequirements: [21],
    }),
    RangeError,
  );

  const base = {
    totalSkillLevel: 0,
    availableSkillPoints: 0,
    skillExp: 0,
    reqSkillExp: 21,
  };
  assert.equal(applySkillExperience(base, 20).skillExp, 20);
  assert.equal(applySkillExperience(base, 20).totalSkillLevel, 0);
  assert.deepEqual(
    applySkillExperience(base, 21),
    {
      ...base,
      totalSkillLevel: 1,
      availableSkillPoints: 1,
      skillExp: 0,
      reqSkillExp: 31,
      overflowDiscarded: 0,
    },
  );

  const capped = applySkillExperience({
    totalSkillLevel: 999,
    availableSkillPoints: 999,
    skillExp: 0,
    reqSkillExp: 0,
  }, 100);
  assert.deepEqual(capped, {
    totalSkillLevel: 1000,
    availableSkillPoints: 1000,
    skillExp: 0,
    reqSkillExp: 0,
    overflowDiscarded: 100,
  });
  assert.deepEqual(
    applySkillExperience({
      totalSkillLevel: 1000,
      availableSkillPoints: 1000,
      skillExp: 7,
      reqSkillExp: 9,
    }, 11),
    {
      totalSkillLevel: 1000,
      availableSkillPoints: 1000,
      skillExp: 0,
      reqSkillExp: 0,
    },
  );

  const initial = skillExperienceProgress({ skillXp: 0 });
  assert.equal(initial.skillLevel, 1);
  assert.equal(initial.totalSkillLevel, 0);
  assert.equal(initial.skillExp, 0);
  assert.equal(initial.skillXpRequired, 21);
  const levelTwo = skillExperienceProgress({ skillXp: 21 });
  assert.equal(levelTwo.skillLevel, 2);
  assert.equal(levelTwo.totalSkillLevel, 1);
  assert.equal(levelTwo.skillExp, 0);
  const partial = skillExperienceProgress({ skillXp: 25 });
  assert.equal(partial.totalSkillLevel, 1);
  assert.equal(partial.skillExp, 4);
});

test('W062 战斗与奖励反馈只消费真实伤害、XP 与技能经验字段', () => {
  const gameApp = fs.readFileSync(
    path.join(webRoot, 'public', 'game-app.js'),
    'utf8',
  );
  const eventStart = gameApp.indexOf('function handleCombatEvent(');
  const rewardStart = gameApp.indexOf(
    'function handleCombatReward(',
    eventStart,
  );
  const rewardEnd = gameApp.indexOf(
    '\nfunction handleSkillLearned',
    rewardStart,
  );
  assert.ok(eventStart >= 0 && rewardStart > eventStart && rewardEnd > rewardStart);
  const eventBlock = gameApp.slice(eventStart, rewardStart);
  const rewardBlock = gameApp.slice(rewardStart, rewardEnd);

  assert.match(eventBlock, /const feedback = buildCombatFeedback\(payload/u);
  assert.match(eventBlock, /reduceCombatResourceFeedback\s*\(/u);
  assert.match(
    eventBlock,
    /appendCombatMessage\(describeCombatEvent\(payload, feedback\), tone\);/gu,
  );
  assert.match(eventBlock, /updateHud\(\);/u);
  assert.match(eventBlock, /updateTargetPanel\(\);/u);

  assert.match(rewardBlock, /if \(payload\.xp\) rewards\.push\(`\$\{payload\.xp\} 经验`\);/u);
  assert.match(
    rewardBlock,
    /if \(payload\.skillXp\) rewards\.push\(`\$\{payload\.skillXp\} 技能经验`\);/u,
  );
  assert.match(rewardBlock, /rewards\.join\('、'\) \|\| '完成战斗'/u);
  assert.match(rewardBlock, /appendCombatMessage\(line,/u);
  assert.match(rewardBlock, /showToast\(line, 3800\);/u);
  assert.doesNotMatch(rewardBlock, /payload\.xp\s*\?\?\s*\d/u);
  assert.doesNotMatch(rewardBlock, /payload\.skillXp\s*\?\?\s*\d/u);

  const realtime = fs.readFileSync(
    path.join(webRoot, 'src', 'realtime.js'),
    'utf8',
  );
  assert.match(
    realtime,
    /this\.send\(connection, 'combat\.reward', \{[\s\S]*?xp: rewards\.xp,[\s\S]*?skillXp: rewards\.skillXp,[\s\S]*?totalXp: rewards\.totalXp,/u,
  );
});
