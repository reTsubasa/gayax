import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GAMEPLAY_RULES,
  resolveKillRewards,
  splitExperienceReward,
} from '../src/gameplay-engine.js';

function sampleMob({ level, expMod = 100, campExpMod = 0 } = {}) {
  return {
    id: 991200,
    name: 'E83 夹具',
    level: { min: level },
    expMod,
    campExpMod,
    money: 0,
    drops: [],
  };
}

function rewardsFor({
  killerLevel,
  mobLevel,
  expMod,
  ...options
}) {
  return resolveKillRewards({
    mob: sampleMob({ level: mobLevel, expMod }),
    playerLevel: killerLevel,
    random: () => 0.5,
    ...options,
  });
}

test('E83 npc_give_experience 与 player_proper_experience 使用向零截断', () => {
  const npcFixtures = [
    { level: 1, expMod: 100, expected: 5 },
    { level: 10, expMod: 100, expected: 66 },
    { level: 50, expMod: 10000, expected: 1870455 },
    { level: 100, expMod: 100000, expected: 558633308 },
  ];
  for (const fixture of npcFixtures) {
    const rewards = rewardsFor({
      killerLevel: 1,
      mobLevel: fixture.level,
      expMod: fixture.expMod,
    });
    assert.equal(
      rewards.rawXp,
      fixture.expected,
      `npc_give_experience(${fixture.level}, ${fixture.expMod})`,
    );
  }

  const properFixtures = [
    { level: 1, expected: 5 },
    { level: 10, expected: 66 },
    { level: 50, expected: 18704 },
    { level: 100, expected: 558633 },
  ];
  for (const fixture of properFixtures) {
    const rewards = rewardsFor({
      killerLevel: fixture.level,
      mobLevel: 1,
      expMod: 0,
    });
    assert.equal(
      rewards.properXp,
      fixture.expected,
      `player_proper_experience(${fixture.level})`,
    );
  }
});

test('E83 单人击杀修正、低等级双倍、连续 f32 倍率与加成夹具全部对齐', () => {
  const fixtures = [
    {
      killerLevel: 1,
      mobLevel: 1,
      expMod: 100,
      expected: {
        rawXp: 5,
        properXp: 5,
        correctedXp: 5,
        baseXp: 8,
        totalXp: 8,
      },
    },
    {
      killerLevel: 1,
      mobLevel: 10,
      expMod: 1000,
      expected: {
        rawXp: 666,
        properXp: 5,
        correctedXp: 6,
        baseXp: 10,
        totalXp: 10,
      },
    },
    {
      killerLevel: 50,
      mobLevel: 50,
      expMod: 105,
      expected: {
        rawXp: 19639,
        properXp: 18704,
        correctedXp: 19171,
        baseXp: 19170,
        totalXp: 19170,
      },
    },
    {
      killerLevel: 50,
      mobLevel: 50,
      expMod: 140,
      expected: {
        rawXp: 26186,
        properXp: 18704,
        correctedXp: 22444,
        baseXp: 22443,
        totalXp: 22443,
      },
    },
  ];
  for (const fixture of fixtures) {
    const rewards = rewardsFor(fixture);
    assert.deepEqual(
      {
        rawXp: rewards.rawXp,
        properXp: rewards.properXp,
        correctedXp: rewards.correctedXp,
        baseXp: rewards.baseXp,
        totalXp: rewards.totalXp,
      },
      fixture.expected,
    );
  }

  const penalized = rewardsFor({
    killerLevel: 50,
    mobLevel: 50,
    expMod: 140,
    experiencePenaltyActive: true,
  });
  assert.equal(penalized.correctedXp, 20199);
  assert.equal(penalized.baseXp, 20198);
  assert.equal(penalized.totalXp, 20198);

  const bonused = rewardsFor({
    killerLevel: 50,
    mobLevel: 50,
    expMod: 140,
    campExpMod: 20,
    zoneExpMod: 50,
  });
  assert.equal(bonused.campBonusXp, 4488);
  assert.equal(bonused.zoneBonusXp, 11221);
  assert.equal(bonused.totalXp, 38152);

  const halfRate = rewardsFor({
    killerLevel: 50,
    mobLevel: 1,
    expMod: 100,
    expMultiply: 50,
  });
  assert.equal(halfRate.rawXp, 5);
  assert.equal(halfRate.baseXp, 2);
  assert.equal(halfRate.totalXp, 2);

  assert.equal(
    rewardsFor({
      killerLevel: 50,
      mobLevel: 50,
      expMod: 105,
    }).diagnostics.experienceCorrection,
    'half-excess-over-proper',
  );
  assert.equal(
    rewardsFor({
      killerLevel: 50,
      mobLevel: 50,
      expMod: 140,
    }).diagnostics.experienceCorrection,
    'capped-1.2x-proper',
  );
});

test('E83 技能分账先落 f32 再向零截断，并修正整数半档上偏', () => {
  assert.deepEqual(
    splitExperienceReward({ totalXp: 80, skillExpPortion: 40 }),
    {
      totalXp: 80,
      xp: 48,
      levelXp: 48,
      skillXp: 32,
      skillExpPortion: 40,
    },
  );
  assert.deepEqual(
    splitExperienceReward({ totalXp: 8, skillExpPortion: 40 }),
    {
      totalXp: 8,
      xp: 5,
      levelXp: 5,
      skillXp: 3,
      skillExpPortion: 40,
    },
  );
  assert.equal(
    splitExperienceReward({ totalXp: 84, skillExpPortion: 0 }).skillXp,
    0,
  );
  assert.equal(
    splitExperienceReward({ totalXp: 84, skillExpPortion: 100 }).xp,
    0,
  );
  assert.equal(
    splitExperienceReward({ totalXp: 100, skillExpPortion: 50 }).skillXp,
    50,
  );

  const f32ProductBoundary = splitExperienceReward({
    totalXp: 33_554_433,
    skillExpPortion: 50,
  });
  assert.equal(f32ProductBoundary.skillXp, 16_777_216);
  assert.equal(f32ProductBoundary.xp, 16_777_217);
});

test('E83 真实 Mob 10577 默认击杀产出精确单杀奖励与诊断', () => {
  const rewards = resolveKillRewards({
    mob: 10577,
    playerLevel: 1,
    random: () => 0.5,
  });
  assert.equal(rewards.rawXp, 5);
  assert.equal(rewards.properXp, 5);
  assert.equal(rewards.correctedXp, 5);
  assert.equal(rewards.baseXp, 8);
  assert.equal(rewards.totalXp, 8);
  assert.equal(rewards.skillXp, 3);
  assert.equal(rewards.levelXp, 5);
  assert.equal(rewards.xp, 5);
  assert.equal(rewards.diagnostics.originalKillExperienceFormulaKnown, true);
  assert.equal(
    rewards.diagnostics.originalSingleKillExperienceSliceImplemented,
    true,
  );
  assert.equal(
    rewards.diagnostics.originalPartyAndWarExperienceImplemented,
    false,
  );
  assert.equal(
    rewards.diagnostics.campExpModSemantics,
    'web-replica-temporary-field',
  );
  assert.match(
    GAMEPLAY_RULES.originalEvidence.killExperience,
    /E83 single kill/,
  );
  assert.match(
    GAMEPLAY_RULES.originalEvidence.skillExperienceSplit,
    /take_skillexp_from_exp 0x080fef14/,
  );
});
