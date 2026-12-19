import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GAMEPLAY_RULES,
  GAMEPLAY_RULES_SOURCE,
  applyXpAndLevels,
  canEquipItem,
  castSkill,
  getCharacterCombatStats,
  getGameplayRules,
  getLearnableSkills,
  getMobCombatStats,
  getMobFactionRelation,
  getSkillRuntimeState,
  isMobHostile,
  learnSkill,
  resolveBasicAttack,
  resolveKillRewards,
  validateEquipItem,
} from '../src/gameplay-engine.js';
import { buildCharacterInitialization } from '../src/character-init.js';

function createOriginalCharacter({
  raceId = 3,
  classId = 6,
  gender = 2,
  statAllocation = { STR: 0, DEX: 0, VIT: 0, MET: 0, CHA: 30 },
} = {}) {
  const initialization = buildCharacterInitialization({
    raceId,
    classId,
    gender,
    statAllocation,
    requireAllocation: true,
  });
  const character = {
    id: 10,
    name: '测试角色',
    raceId,
    classId,
    genderId: gender,
    level: 1,
    xp: 0,
    hp: initialization.resources.hp,
    maxHp: initialization.resources.hp,
    mp: initialization.resources.mp,
    maxMp: initialization.resources.mp,
    sp: initialization.resources.sp,
    maxSp: initialization.resources.sp,
    gold: 0,
    skillPoints: 1,
    creationSource: 'gayax-character-init',
    initialState: {
      raceId,
      classId,
      baseStats: initialization.baseStats,
      statAllocation: initialization.statAllocation,
      stats: initialization.stats,
      resources: initialization.resources,
      skillIds: initialization.skillIds,
      factionRelations: initialization.factionRelations,
      learnedSkills: initialization.skillIds.map((skillId) => ({
        skillId,
        level: 1,
      })),
    },
  };
  return {
    character,
    initialization,
    inventory: initialization.defaultItems.map((item, index) => ({
      id: index + 1,
      itemId: item.itemId,
      equippedSlot: item.equipped ? item.slotName : null,
    })),
  };
}

function sequenceRandom(values) {
  let index = 0;
  return () => {
    const value = values[Math.min(index, values.length - 1)];
    index += 1;
    return value;
  };
}

test('规则诊断明确标记临时公式与原版证据', () => {
  assert.equal(GAMEPLAY_RULES_SOURCE, 'web-replica-temporary');
  assert.equal(GAMEPLAY_RULES.source, GAMEPLAY_RULES_SOURCE);
  assert.match(GAMEPLAY_RULES.originalEvidence.itemDamage, /WeaponDamage/);
  assert.match(GAMEPLAY_RULES.originalEvidence.currentAc, /spawn_adjust_curAC/);
  assert.match(GAMEPLAY_RULES.originalEvidence.defenseDamage, /final_melee_damage/);
  assert.match(GAMEPLAY_RULES.originalEvidence.killExperience, /npc_give_experience/);
  assert.match(
    GAMEPLAY_RULES.originalEvidence.skillExperienceSplit,
    /take_skillexp_from_exp/,
  );
  assert.match(GAMEPLAY_RULES.originalEvidence.npcDamageFormula, /f32\(0\.02\)/);
  assert.match(
    GAMEPLAY_RULES.originalEvidence.skillExperienceTable,
    /4294967296/,
  );
  assert.equal(GAMEPLAY_RULES.temporary.originalDropFormulaKnown, undefined);
  assert.match(GAMEPLAY_RULES.temporary.defenseFactorFormula, /0\.013/);
  assert.match(GAMEPLAY_RULES.temporary.killExperience, /E83 exact single-kill/);
  assert.equal(GAMEPLAY_RULES.temporary.mobAttackScale, undefined);
  assert.equal(GAMEPLAY_RULES.temporary.mobArmorScale, 0.05);
  assert.equal(GAMEPLAY_RULES.temporary.playerLevelCap, 100);
  assert.ok(GAMEPLAY_RULES.skillEffects[59]);
  assert.ok(GAMEPLAY_RULES.skillEffects[60]);
  assert.equal(GAMEPLAY_RULES.skillEffects[20], undefined);
  assert.equal(GAMEPLAY_RULES.skillEffects[26], undefined);

  const copy = getGameplayRules();
  copy.temporary.defenseFactorFormula = 'mutated';
  assert.notEqual(GAMEPLAY_RULES.temporary.defenseFactorFormula, 'mutated');
  assert.equal(copy.source, GAMEPLAY_RULES_SOURCE);
});

test('精灵法师真实默认装备产生武器伤害、射程与护甲', () => {
  const { character, inventory } = createOriginalCharacter();
  const unarmed = getCharacterCombatStats({
    character,
    inventory: [],
  });
  const equipped = getCharacterCombatStats({
    character,
    inventory,
  });

  assert.equal(equipped.classKey, 'wizard');
  assert.equal(equipped.equipped.length, 4);
  assert.equal(equipped.weaponCount, 1);
  assert.equal(equipped.range, 114);
  assert.equal(equipped.weaponAttackRange, 100);
  assert.equal(equipped.diagnostics.attackableDistance.source, 'zoned-model-dat-x86');
  assert.ok(
    equipped.diagnostics.attackableDistance.fallbackReasons.includes(
      'ATTACKER_HEIGHT_FALLBACK_100',
    ),
  );
  assert.equal(equipped.attackDelayMs, 800);
  assert.equal(equipped.armor, 14);
  assert.ok(equipped.attackMin > unarmed.attackMin);
  assert.ok(equipped.attackMax > unarmed.attackMax);
  assert.equal(equipped.maxHp, 156);
  assert.equal(equipped.maxMp, 149);
  assert.equal(equipped.maxSp, 38);
  assert.ok(equipped.equipmentWeight > 0);
  assert.equal(equipped.itemsWeight, equipped.equipmentWeight);
  assert.equal(equipped.source, GAMEPLAY_RULES_SOURCE);
  assert.ok(equipped.diagnostics.temporaryRules.includes('weapon-delay-scale'));
});

test('装备总重量只汇总已装备物品并存入 combat stats', () => {
  const { character } = createOriginalCharacter();
  const inventory = [
    {
      id: 1,
      itemId: 990001,
      equippedSlot: 'armor_chest',
      item: {
        id: 990001,
        name: '测试重甲',
        category: 'armor',
        weight: 12.5,
        stats: {},
      },
    },
    {
      id: 2,
      itemId: 990002,
      equippedSlot: 'armor_legs',
      item: {
        id: 990002,
        name: '测试护腿',
        category: 'armor',
        weight: 7.5,
        stats: {},
      },
    },
    {
      id: 3,
      itemId: 990003,
      equippedSlot: null,
      item: {
        id: 990003,
        name: '背包重物',
        category: 'etc',
        weight: 99,
        stats: {},
      },
    },
  ];
  const combat = getCharacterCombatStats({ character, inventory });
  assert.equal(combat.equipmentWeight, 20);
  assert.equal(combat.itemsWeight, 20);
  assert.equal(combat.diagnostics.equipmentWeight, 20);
});

test('防御技能 15 按 spawn_adjust_curAC 计算当前 AC 并保留基础 AC', () => {
  const { character, inventory } = createOriginalCharacter();
  const unskilled = getCharacterCombatStats({ character, inventory });
  assert.equal(unskilled.baseAC, 14);
  assert.equal(unskilled.defenseSkill, 0);
  assert.equal(unskilled.armor, 14);
  assert.equal(unskilled.ac, 14);

  const learnedSkills = [
    ...character.initialState.learnedSkills,
    { skillId: 15, level: 2 },
  ];
  const skilledCharacter = {
    ...character,
    initialState: {
      ...character.initialState,
      learnedSkills,
    },
  };
  const skilled = getCharacterCombatStats({
    character: skilledCharacter,
    inventory,
  });
  assert.equal(skilled.baseAC, 14);
  assert.equal(skilled.defenseSkill, 2);
  assert.equal(skilled.armor, 24);
  assert.equal(skilled.ac, 24);
  assert.equal(skilled.diagnostics.currentAC, 24);

  const explicit = getCharacterCombatStats({
    character: { ...character, defenseSkill: 2 },
    inventory,
  });
  assert.equal(explicit.defenseSkill, 2);
  assert.equal(explicit.baseAC, 14);
  assert.equal(explicit.armor, 24);
});

test('骑士双手剑拥有更高伤害且装备属性进入资源池', () => {
  const { character } = createOriginalCharacter({
    raceId: 1,
    classId: 1,
    gender: 1,
    statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
  });
  const inventory = [
    {
      id: 1,
      itemId: 10813,
      equippedSlot: 'weapon_2hand',
    },
    {
      id: 2,
      itemId: 10790,
      equippedSlot: 'armor_chest',
    },
  ];
  const combat = getCharacterCombatStats({ character, inventory });

  assert.equal(combat.classKey, 'knight');
  assert.equal(combat.range, 114);
  assert.equal(combat.attackDelayMs, 1500);
  assert.equal(combat.armor, 14);
  assert.equal(combat.attackMin, 3 + 23 + Math.floor(combat.stats.STR / 25));
  assert.equal(combat.attackMax, 6 + 28 + Math.floor(combat.stats.STR / 25));
  assert.equal(combat.stats.DEX, 80 + 1);
  assert.equal(combat.stats.VIT, 80 + 3 + 2);
  assert.equal(combat.flatResourceBonus.hp, 0);
});

test('带生命与法力加成的真实装备直接加入上限并记录警告为零', () => {
  const { character } = createOriginalCharacter({
    raceId: 1,
    classId: 1,
    statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
  });
  const inventory = [
    {
      id: 1,
      itemId: 20765,
      equippedSlot: 'weapon_2hand',
    },
  ];
  const combat = getCharacterCombatStats({ character, inventory });

  assert.equal(combat.stats.VIT, 80 + 40);
  assert.equal(combat.flatResourceBonus.hp, 200);
  assert.equal(combat.flatResourceBonus.sp, 50);
  assert.ok(combat.maxHp > 200);
  assert.deepEqual(combat.warnings, []);
});

test('装备校验执行原版槽位、职业、等级与双手互斥', () => {
  const { character, inventory } = createOriginalCharacter();

  const wrongSlot = validateEquipItem({
    character,
    item: 1235,
    equipSlot: 'armor_chest',
    inventory,
  });
  assert.equal(wrongSlot.valid, false);
  assert.equal(wrongSlot.code, 'INVALID_EQUIP_SLOT');

  const classBlocked = validateEquipItem({
    character,
    item: 10813,
    equipSlot: 'weapon_2hand',
    inventory,
  });
  assert.equal(classBlocked.valid, false);
  assert.ok(classBlocked.reasons.some((entry) => entry.code === 'CLASS_RESTRICTION'));

  const knight = createOriginalCharacter({
    raceId: 1,
    classId: 1,
    gender: 1,
    statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
  }).character;
  const levelBlocked = validateEquipItem({
    character: knight,
    item: 20765,
    equipSlot: 'weapon_2hand',
    inventory: [],
  });
  assert.equal(levelBlocked.valid, false);
  assert.equal(levelBlocked.code, 'LEVEL_REQUIREMENT');

  const twoHandConflict = validateEquipItem({
    character: knight,
    item: 10813,
    equipSlot: 'weapon_2hand',
    inventory: [
      {
        id: 1,
        itemId: 1235,
        equippedSlot: 'weapon_R',
      },
    ],
  });
  assert.equal(twoHandConflict.valid, false);
  assert.ok(
    twoHandConflict.reasons.some((entry) => entry.code === 'WEAPON_SLOT_CONFLICT'),
  );

  const allowedTwoHand = validateEquipItem({
    character: knight,
    item: 10813,
    equipSlot: 'weapon_2hand',
    inventory: [],
  });
  assert.equal(allowedTwoHand.valid, true);
  assert.equal(canEquipItem({
    character: knight,
    item: 10813,
    equipSlot: 'weapon_2hand',
    inventory: [],
  }), true);

  const allRaceMask = validateEquipItem({
    character,
    item: 280,
    equipSlot: 'armor_shoulder',
    inventory: [],
  });
  assert.equal(allRaceMask.valid, true);

  const raceBlocked = validateEquipItem({
    character,
    item: {
      id: 280,
      name: '测试种族限制装备',
      equipmentSlotMask: 131072,
      raceMask: 1,
      classMask: 256,
      compatibleLevel: 0,
    },
    equipSlot: 'armor_shoulder',
    inventory: [],
  });
  assert.equal(raceBlocked.valid, false);
  assert.equal(raceBlocked.code, 'RACE_RESTRICTION');
});

test('旧版占位档案保留槽位校验但跳过缺失的种族职业等级限制', () => {
  const legacy = {
    creationSource: 'legacy-web-profile',
    level: 1,
  };
  const result = validateEquipItem({
    character: legacy,
    item: 20765,
    equipSlot: 'weapon_2hand',
    inventory: [],
  });
  assert.equal(result.valid, true);
  assert.ok(
    result.warnings.some((entry) => entry.code === 'LEGACY_CHARACTER_RESTRICTIONS_SKIPPED'),
  );
});

test('法师可学习技能严格来自原版职业与等级列', () => {
  const { character } = createOriginalCharacter();
  const learned = [
    { skillId: 20, level: 1 },
    { skillId: 41, level: 1 },
  ];
  const learnable = getLearnableSkills({
    character,
    learnedSkills: learned,
  });
  assert.deepEqual(
    learnable.map((skill) => skill.id),
    [22, 23, 24],
  );
  assert.ok(learnable.every((skill) => skill.minLearnLevel === 1));

  const knight = createOriginalCharacter({
    raceId: 1,
    classId: 1,
    gender: 1,
    statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
  }).character;
  const knightLearnable = getLearnableSkills({
    character: knight,
    learnedSkills: [19, 41],
  });
  assert.deepEqual(knightLearnable.map((skill) => skill.id), [39]);
});

test('学习技能扣一点并统一返回 {skillId, level}，输入兼容旧格式', () => {
  const { character } = createOriginalCharacter();
  const learned = learnSkill({
    character,
    learnedSkills: [
      { id: 20, level: 2 },
      '41',
    ],
    skillId: 22,
    skillPoints: 2,
  });
  assert.equal(learned.ok, true);
  assert.equal(learned.skillPoints, 1);
  assert.deepEqual(learned.learnedSkills, [
    { skillId: 20, level: 2 },
    { skillId: 22, level: 1 },
    { skillId: 41, level: 1 },
  ]);
  assert.deepEqual(learned.learnedSkillIds, [20, 22, 41]);

  const duplicate = learnSkill({
    character,
    learnedSkills: learned.learnedSkills,
    skillId: 22,
    skillPoints: 1,
  });
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.code, 'SKILL_ALREADY_LEARNED');

  const noPoints = learnSkill({
    character,
    learnedSkills: learned.learnedSkills,
    skillId: 23,
    skillPoints: 0,
  });
  assert.equal(noPoints.ok, false);
  assert.equal(noPoints.code, 'INSUFFICIENT_SKILL_POINTS');

  const operator = learnSkill({
    character,
    learnedSkills: learned.learnedSkills,
    skillId: 80,
    skillPoints: 10,
  });
  assert.equal(operator.ok, false);
  assert.equal(operator.code, 'SKILL_NOT_AVAILABLE');
});

test('未闭合技能按原表证据分类，不再进入默认主动效果', () => {
  const expectedCategories = {
    6: 'passive',
    7: 'passive',
    8: 'passive',
    9: 'passive',
    13: 'passive',
    16: 'passive',
    17: 'passive',
    33: 'passive',
    36: 'passive',
    44: 'passive',
    48: 'passive',
    49: 'passive',
    53: 'passive',
    57: 'skill-family',
    58: 'skill-family',
    61: 'skill-family',
    62: 'unresolved-active',
    79: 'system-only',
    19: 'unresolved',
    20: 'unresolved',
    26: 'unresolved',
    39: 'unresolved',
    41: 'unresolved',
  };
  assert.deepEqual(
    Object.keys(GAMEPLAY_RULES.skillEffects).map(Number).sort((a, b) => a - b),
    [59, 60],
  );
  for (const [rawId, category] of Object.entries(expectedCategories)) {
    const runtime = getSkillRuntimeState(Number(rawId));
    assert.equal(runtime.category, category, `skill ${rawId}`);
    assert.equal(runtime.castable, false, `skill ${rawId}`);
    assert.equal(GAMEPLAY_RULES.skillEffects[rawId], undefined, `skill ${rawId}`);
    assert.ok(runtime.evidenceNote.length > 0);
  }
  assert.equal(getSkillRuntimeState(53).evidenceLevel, 'A');
  assert.equal(getSkillRuntimeState(53).attributeEffectStatus, 'unresolved-not-applied');
  assert.equal(getSkillRuntimeState(6).evidenceLevel, 'B-inferred');
  assert.equal(getSkillRuntimeState(59).category, 'active');
  assert.equal(getSkillRuntimeState(59).castable, true);
  assert.equal(getSkillRuntimeState(60).category, 'active');
  assert.equal(getSkillRuntimeState(60).castable, true);
  assert.equal(GAMEPLAY_RULES.skillRuntime['53'].category, 'passive');
});

test('学习被动与系谱技能保留学习记录但不改变属性，也不生成默认伤害', () => {
  const { character } = createOriginalCharacter({
    raceId: 1,
    classId: 1,
    gender: 1,
    statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
  });
  character.level = 20;
  character.skillPoints = 3;
  const learnable = getLearnableSkills({ character, learnedSkills: [19, 41] });
  const passive = learnable.find((skill) => skill.skillId === 7);
  assert.ok(passive);
  assert.equal(passive.runtime.category, 'passive');
  assert.equal(passive.runtime.castable, false);
  assert.ok(!learnable.some((skill) => skill.skillId === 79));

  const statsBefore = getCharacterCombatStats({ character, inventory: [] });
  const learned = learnSkill({
    character,
    learnedSkills: [19, 41],
    skillId: 7,
    skillPoints: 3,
  });
  assert.equal(learned.ok, true);
  assert.equal(learned.skill.runtime.category, 'passive');
  assert.equal(learned.skill.runtime.attributeEffectStatus, 'unresolved-not-applied');
  assert.deepEqual(
    learned.learnedSkills,
    [
      { skillId: 7, level: 1 },
      { skillId: 19, level: 1 },
      { skillId: 41, level: 1 },
    ],
  );
  const statsAfter = getCharacterCombatStats({ character, inventory: [] });
  assert.deepEqual(statsAfter, statsBefore);

  let randomCalled = false;
  const castPassive = castSkill({
    character,
    attacker: {
      id: character.id,
      x: 0,
      y: 0,
      hp: character.hp,
      maxHp: character.maxHp,
      mp: 50,
      maxMp: character.maxMp,
      attackMin: 20,
      attackMax: 26,
      magicMin: 8,
      magicMax: 11,
    },
    target: {
      id: 'mob:1',
      x: 20,
      y: 0,
      hp: 100,
      maxHp: 100,
      armor: 0,
      hostile: true,
    },
    skill: 7,
    learnedSkills: learned.learnedSkills,
    now: 1000,
    random: () => {
      randomCalled = true;
      return 0.5;
    },
  });
  assert.equal(castPassive.ok, false);
  assert.equal(castPassive.accepted, false);
  assert.equal(castPassive.code, 'SKILL_EFFECT_UNRESOLVED');
  assert.equal(castPassive.skillCategory, 'passive');
  assert.equal(castPassive.diagnostics.guessedDamageApplied, false);
  assert.equal(randomCalled, false);
  assert.equal(castPassive.damage, undefined);

  const system = learnSkill({
    character,
    learnedSkills: learned.learnedSkills,
    skillId: 79,
    skillPoints: 2,
  });
  assert.equal(system.ok, false);
  assert.equal(system.code, 'SKILL_NOT_AVAILABLE');
});

test('系谱与未确认主动技能可保存学习记录但施放统一返回 SKILL_EFFECT_UNRESOLVED', () => {
  const warlock = createOriginalCharacter({
    raceId: 2,
    classId: 2,
    gender: 2,
    statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
  }).character;
  warlock.level = 10;
  const family = castSkill({
    character: warlock,
    attacker: { id: warlock.id, x: 0, y: 0, mp: 50, maxMp: 50 },
    target: null,
    skill: 57,
    learnedSkills: [{ skillId: 57, level: 1 }],
    now: 1000,
    random: () => 0.5,
  });
  assert.equal(family.ok, false);
  assert.equal(family.code, 'SKILL_EFFECT_UNRESOLVED');
  assert.equal(family.skillCategory, 'skill-family');
  assert.equal(family.effectStatus, 'SKILL_FAMILY_ONLY');

  const rogue = createOriginalCharacter({
    raceId: 2,
    classId: 7,
    gender: 2,
    statAllocation: { STR: 0, DEX: 30, VIT: 0, MET: 0, CHA: 0 },
  }).character;
  rogue.level = 10;
  const unresolved = castSkill({
    character: rogue,
    attacker: { id: rogue.id, x: 0, y: 0, mp: 50, maxMp: 50 },
    target: null,
    skill: 62,
    learnedSkills: [{ skillId: 62, level: 1 }],
    now: 1000,
    random: () => 0.5,
  });
  assert.equal(unresolved.ok, false);
  assert.equal(unresolved.code, 'SKILL_EFFECT_UNRESOLVED');
  assert.equal(unresolved.skillCategory, 'unresolved-active');
  assert.equal(unresolved.effectStatus, 'UNRESOLVED');
});

test('基础攻击校验冷却、距离、护甲、暴击与击败结果', () => {
  const attacker = {
    id: 10,
    x: 0,
    y: 0,
    attackMin: 13,
    attackMax: 18,
    range: 100,
    cooldownMs: 800,
    lastAttackAt: 0,
  };
  const target = {
    id: 'mob:1',
    x: 50,
    y: 0,
    hp: 100,
    maxHp: 100,
    armor: 5,
  };

  const hit = resolveBasicAttack({
    attacker,
    target,
    now: 1000,
    random: sequenceRandom([0.5, 0.5, 0.5]),
  });
  assert.equal(hit.ok, true);
  assert.equal(hit.hit, true);
  assert.equal(hit.critical, false);
  assert.equal(hit.damage, 15);
  assert.equal(hit.targetHpAfter, 85);
  assert.equal(hit.currentAC, 5);
  assert.equal(hit.meleeDamageAdjust, 100);
  assert.equal(hit.nextAttackAt, 1800);
  assert.equal(hit.defeated, false);

  const cooldown = resolveBasicAttack({
    attacker: { ...attacker, lastAttackAt: 1000 },
    target,
    now: 1500,
    random: sequenceRandom([0.5, 0.5, 0.5]),
  });
  assert.equal(cooldown.ok, false);
  assert.equal(cooldown.code, 'ON_COOLDOWN');
  assert.equal(cooldown.remainingCooldownMs, 300);

  const outOfRange = resolveBasicAttack({
    attacker,
    target: { ...target, x: 151 },
    now: 2000,
    random: sequenceRandom([0.5, 0.5, 0.5]),
  });
  assert.equal(outOfRange.ok, false);
  assert.equal(outOfRange.code, 'OUT_OF_RANGE');

  const critical = resolveBasicAttack({
    attacker: { ...attacker, lastAttackAt: 0 },
    target,
    now: 2000,
    random: sequenceRandom([0.5]),
    random1_100: [1, 2, 6],
  });
  assert.equal(critical.hit, true);
  assert.equal(critical.critical, true);
  assert.equal(critical.damage, 31);
  assert.equal(critical.targetHpAfter, 69);

  const miss = resolveBasicAttack({
    attacker: { ...attacker, lastAttackAt: 0 },
    target,
    now: 2000,
    random: sequenceRandom([0.5]),
    random1_100: [39, 1],
  });
  assert.equal(miss.ok, true);
  assert.equal(miss.hit, false);
  assert.equal(miss.damage, 0);
  assert.equal(miss.targetHpAfter, 100);
  assert.equal(miss.stage, 'miss');

  const defeated = resolveBasicAttack({
    attacker: { ...attacker, lastAttackAt: 0 },
    target: { ...target, hp: 5 },
    now: 2000,
    random: sequenceRandom([0.5, 0.5, 0.5]),
  });
  assert.equal(defeated.defeated, true);
  assert.equal(defeated.damage, 5);
  assert.equal(defeated.targetHpAfter, 0);

  const alreadyDefeated = resolveBasicAttack({
    attacker: { ...attacker, lastAttackAt: 0 },
    target: { ...target, hp: 0 },
    now: 2000,
    random: sequenceRandom([0.5, 0.5, 0.5]),
  });
  assert.equal(alreadyDefeated.ok, false);
  assert.equal(alreadyDefeated.code, 'TARGET_DEFEATED');

  const noPosition = resolveBasicAttack({
    attacker: { attackMin: 10, attackMax: 12 },
    target: { hp: 20 },
    now: 1000,
    random: sequenceRandom([0.5, 0.5, 0.5]),
  });
  assert.equal(noPosition.code, 'POSITION_REQUIRED');
});

test('原版防御减伤应用难度调整、抵抗、AC 与零伤害结果', () => {
  const attack = ({
    attacker = {},
    target = {},
  } = {}) => resolveBasicAttack({
    attacker: {
      id: 10,
      x: 0,
      y: 0,
      attackMin: 100,
      attackMax: 100,
      range: 100,
      cooldownMs: 800,
      lastAttackAt: 0,
      ...attacker,
    },
    target: {
      id: 'mob:defense',
      x: 0,
      y: 0,
      hp: 10000,
      maxHp: 10000,
      armor: 0,
      ...target,
    },
    now: 1000,
    random: sequenceRandom([0.5, 0.5, 0.5]),
  });

  const easy = attack();
  assert.equal(easy.damage, 99);
  assert.equal(easy.currentAC, 0);
  assert.equal(easy.defenseFactor, 1);
  assert.equal(easy.meleeDamageAdjust, 100);
  assert.equal(attack({ attacker: { difficulty: 'middle' } }).damage, 69);
  assert.equal(attack({ attacker: { difficulty: 'hard' } }).damage, 39);
  assert.equal(
    attack({
      attacker: { difficulty: 'hard', meleeDamageAdjust: 55 },
    }).damage,
    54,
  );

  const highAc = 1000;
  const expectedDefenseFactor = (
    (1 + 0.013 * highAc) ** 0.225
    * (highAc + 1000)
    / 1000
  );
  const resisted = attack({
    attacker: { meleeDamageAdjust: 70 },
    target: { armor: highAc, resistValue: 200 },
  });
  assert.equal(resisted.currentAC, 1000);
  assert.equal(resisted.defenseFactor, Math.round(expectedDefenseFactor * 1e6) / 1e6);
  assert.equal(resisted.resistValue, 200);
  assert.equal(resisted.resistanceFactor, Math.round((100 / 300) * 1e6) / 1e6);
  assert.equal(
    resisted.damage,
    Math.round(0.01 * 70 * 100 / expectedDefenseFactor * (100 / 300)),
  );

  const clampedResistance = attack({
    attacker: { meleeDamageAdjust: 70 },
    target: { armor: highAc, resistValue: 999 },
  });
  assert.equal(clampedResistance.resistValue, 999);
  assert.equal(clampedResistance.resistanceFactor, Math.round((100 / 300) * 1e6) / 1e6);
  assert.equal(clampedResistance.damage, resisted.damage);

  const negativeResistance = attack({
    target: { armor: 0, resistValue: -500 },
  });
  assert.equal(negativeResistance.resistValue, -500);
  assert.equal(negativeResistance.resistanceFactor, 100);
  assert.equal(negativeResistance.damage, 9999);

  const derivedAcTarget = attack({
    target: {
      armor: undefined,
      baseAC: 14,
      defenseSkill: 2,
    },
  });
  assert.equal(derivedAcTarget.currentAC, 24);
  assert.equal(derivedAcTarget.hit, true);

  const reducedToZero = resolveBasicAttack({
    attacker: {
      id: 10,
      x: 0,
      y: 0,
      attackMin: 1,
      attackMax: 1,
      range: 100,
      lastAttackAt: 0,
      meleeDamageAdjust: 70,
    },
    target: {
      id: 'mob:armored',
      x: 0,
      y: 0,
      hp: 100,
      maxHp: 100,
      armor: highAc,
      resistValue: 200,
    },
    now: 1000,
    random: sequenceRandom([0.5, 0.5, 0.5]),
  });
  assert.equal(reducedToZero.ok, true);
  assert.equal(reducedToZero.hit, false);
  assert.equal(reducedToZero.damage, 0);
  assert.equal(reducedToZero.targetHpAfter, 100);
  assert.equal(reducedToZero.code, 'DAMAGE_REDUCED_TO_ZERO');
});

test('原版暴击概率修正、倍率调整与整数伤害区间端点生效', () => {
  const resolve = ({
    attacker = {},
    rawRandom = 0,
    criticalRoll = 50,
    ones = [2, 6],
  } = {}) => resolveBasicAttack({
    attacker: {
      id: 10,
      x: 0,
      y: 0,
      attackMin: 500,
      attackMax: 502,
      range: 100,
      lastAttackAt: 0,
      ...attacker,
    },
    target: {
      id: 'mob:crit',
      x: 0,
      y: 0,
      hp: 5_000,
      maxHp: 5_000,
      armor: 0,
    },
    now: 1000,
    random: sequenceRandom([rawRandom]),
    criticalRoll,
    ones,
  });

  const critical = resolve({
    attacker: {
      criticalChanceMod: 20,
      criticalAdjust: 50,
    },
    criticalRoll: 24,
  });
  assert.equal(critical.hit, true);
  assert.equal(critical.critical, true);
  assert.equal(critical.criticalChanceMod, 20);
  assert.equal(critical.criticalChancePercent, 25);
  assert.equal(critical.criticalAdjust, 50);
  assert.equal(critical.criticalMultiplier, 2.5);
  assert.equal(critical.damageValue, 500);
  assert.equal(critical.rawDamage, 500);
  assert.equal(critical.evaluatedDamage, 1249);
  assert.equal(critical.damage, 1249);

  const boundaryHit = resolve({
    attacker: { criticalChanceMod: 20 },
    criticalRoll: 25,
  });
  assert.equal(boundaryHit.critical, true);
  const boundaryMiss = resolve({
    attacker: { criticalChanceMod: 20 },
    criticalRoll: 26,
  });
  assert.equal(boundaryMiss.critical, false);
  assert.equal(boundaryMiss.damage, 499);

  const minimumFreshCharacter = createOriginalCharacter();
  const minimum = resolveBasicAttack({
    attacker: {
      id: minimumFreshCharacter.character.id,
      x: 0,
      y: 0,
      attackMin: 500,
      attackMax: 502,
      range: 100,
      lastAttackAt: 0,
      criticalChanceMod: -100,
    },
    target: {
      id: 'mob:range',
      x: 0,
      y: 0,
      hp: 5_000,
      maxHp: 5_000,
      armor: 0,
    },
    now: 1000,
    random: sequenceRandom([0]),
    criticalRoll: 1,
    ones: [2, 6],
  });
  assert.equal(minimum.criticalChancePercent, 0);
  assert.equal(minimum.critical, false);
  assert.equal(minimum.damageValue, 500);
  assert.equal(minimum.damage, 499);

  const maximum = resolveBasicAttack({
    attacker: {
      id: 10,
      x: 0,
      y: 0,
      attackMin: 500,
      attackMax: 502,
      range: 100,
      lastAttackAt: 0,
      criticalChanceMod: 500,
    },
    target: {
      id: 'mob:range',
      x: 0,
      y: 0,
      hp: 5_000,
      maxHp: 5_000,
      armor: 0,
    },
    now: 1000,
    random: sequenceRandom([0.999999]),
    criticalRoll: 100,
    ones: [2, 6],
  });
  assert.equal(maximum.criticalChancePercent, 100);
  assert.equal(maximum.critical, true);
  assert.equal(maximum.damageValue, 502);
  assert.equal(maximum.rawDamage, 502);
  assert.equal(maximum.evaluatedDamage, 1003);
  assert.equal(maximum.damage, 1003);
});

test('旧法师主动技能保留未决门禁，不消耗随机或资源', () => {
  const { character } = createOriginalCharacter();
  let randomCalls = 0;
  const attacker = {
    id: character.id,
    x: 0,
    y: 0,
    hp: character.hp,
    maxHp: character.maxHp,
    mp: character.mp,
    maxMp: character.maxMp,
    attackMin: 13,
    attackMax: 18,
    magicMin: 9,
    magicMax: 13,
    skillCooldowns: {},
    random: () => {
      randomCalls += 1;
      return 0.5;
    },
  };
  const target = {
    id: 'mob:1',
    x: 150,
    y: 0,
    hp: 100,
    maxHp: 100,
    armor: 5,
    hostile: true,
  };
  const learnedSkills = [
    { skillId: 20, level: 1 },
    { skillId: 41, level: 1 },
  ];
  const mpBefore = attacker.mp;
  const spBefore = attacker.sp;
  const targetHpBefore = target.hp;

  const fire = castSkill({
    character,
    attacker,
    target,
    skill: 20,
    learnedSkills,
    now: 5000,
    random: attacker.random,
  });
  assert.equal(fire.ok, false);
  assert.equal(fire.code, 'SKILL_EFFECT_UNRESOLVED');
  assert.equal(fire.skillId, 20);
  assert.equal(fire.skillCategory, 'unresolved');
  assert.equal(fire.diagnostics.guessedDamageApplied, false);
  assert.equal(fire.diagnostics.randomConsumed, 0);
  assert.equal(fire.damage, undefined);
  assert.equal(fire.mpAfter, undefined);

  const physical = castSkill({
    character,
    attacker: { ...attacker, mp: 30 },
    target: { ...target, x: 100 },
    skill: 41,
    learnedSkills,
    now: 5000,
    random: attacker.random,
  });
  assert.equal(physical.ok, false);
  assert.equal(physical.code, 'SKILL_EFFECT_UNRESOLVED');
  assert.equal(physical.skillId, 41);
  assert.equal(physical.skillCategory, 'unresolved');
  assert.equal(physical.diagnostics.randomConsumed, 0);
  assert.equal(physical.damage, undefined);

  const unlearned = castSkill({
    character,
    attacker,
    target,
    skill: 22,
    learnedSkills,
    now: 5000,
    random: attacker.random,
  });
  assert.equal(unlearned.ok, false);
  assert.equal(unlearned.code, 'SKILL_NOT_LEARNED');
  assert.equal(randomCalls, 0);
  assert.equal(attacker.mp, mpBefore);
  assert.equal(attacker.sp, spBefore);
  assert.deepEqual(attacker.skillCooldowns, {});
  assert.equal(target.hp, targetHpBefore);
});

test('旧牧师治疗技能保持未决门禁，不生成猜测治疗', () => {
  const { character } = createOriginalCharacter({
    raceId: 2,
    classId: 5,
    gender: 1,
    statAllocation: { STR: 0, DEX: 0, VIT: 30, MET: 0, CHA: 0 },
  });
  const attacker = {
    id: character.id,
    hp: 50,
    maxHp: 220,
    mp: 100,
    maxMp: 100,
    attackMin: 8,
    attackMax: 12,
    magicMin: 10,
    magicMax: 15,
  };
  let randomCalls = 0;
  const healed = castSkill({
    character,
    attacker,
    target: null,
    skill: 26,
    learnedSkills: [
      { skillId: 26, level: 1 },
      { skillId: 41, level: 1 },
    ],
    now: 3000,
    random: () => {
      randomCalls += 1;
      return 0.5;
    },
  });
  assert.equal(healed.ok, false);
  assert.equal(healed.code, 'SKILL_EFFECT_UNRESOLVED');
  assert.equal(healed.skillId, 26);
  assert.equal(healed.skillCategory, 'unresolved');
  assert.equal(healed.diagnostics.guessedDamageApplied, false);
  assert.equal(healed.diagnostics.randomConsumed, 0);
  assert.equal(healed.heal, undefined);
  assert.equal(healed.damage, undefined);
  assert.equal(randomCalls, 0);
  assert.equal(attacker.hp, 50);
  assert.equal(attacker.mp, 100);
});

test('旧骑士主动技能 19 保持未决门禁，不生成默认物理伤害', () => {
  const { character } = createOriginalCharacter({
    raceId: 1,
    classId: 1,
    gender: 1,
    statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
  });
  let randomCalls = 0;
  const attacker = {
    id: character.id,
    x: 0,
    y: 0,
    hp: character.hp,
    maxHp: character.maxHp,
    mp: 50,
    maxMp: character.maxMp,
    sp: character.sp,
    maxSp: character.maxSp,
    attackMin: 20,
    attackMax: 26,
    magicMin: 8,
    magicMax: 11,
  };
  const target = {
    id: 'mob:1',
    x: 80,
    y: 0,
    hp: 100,
    maxHp: 100,
    armor: 5,
    hostile: true,
  };
  const result = castSkill({
    character,
    attacker,
    target,
    skill: 19,
    learnedSkills: [
      { skillId: 19, level: 1 },
      { skillId: 41, level: 1 },
    ],
    now: 9000,
    random: () => {
      randomCalls += 1;
      return 0.5;
    },
  });

  assert.equal(result.ok, false);
  assert.equal(result.code, 'SKILL_EFFECT_UNRESOLVED');
  assert.equal(result.skillId, 19);
  assert.equal(result.skillCategory, 'unresolved');
  assert.equal(result.diagnostics.guessedDamageApplied, false);
  assert.equal(result.diagnostics.randomConsumed, 0);
  assert.equal(result.damage, undefined);
  assert.equal(result.mpAfter, undefined);
  assert.equal(randomCalls, 0);
  assert.equal(attacker.mp, 50);
  assert.equal(attacker.sp, character.sp);
  assert.equal(target.hp, 100);
});

test('Mob 战斗数值按 E120 get_npc_damage 公式并保留 0.05 AC 临时缩放', () => {
  const snake = getMobCombatStats(10577, () => 0);
  assert.equal(snake.mobId, 10577);
  assert.equal(snake.name, '绿纹蛇');
  assert.equal(snake.selectedLevel, 1);
  assert.equal(snake.maxHp, 100);
  assert.equal(snake.attackMin, 98);
  assert.equal(snake.attackMax, 106);
  assert.equal(snake.baseAC, 5);
  assert.equal(snake.defenseSkill, 0);
  assert.equal(snake.armor, 5);
  assert.equal(snake.attackDelayMs, 1760);
  assert.equal(snake.gold, 80);
  assert.equal(snake.drops.length, 8);
  assert.equal(snake.drops[0].itemId, 10788);
  assert.deepEqual(snake.raw.handDamage, { min: 92, max: 102 });
  assert.deepEqual(snake.raw.weaponDamage, { min: 0, max: 0 });
  assert.equal(snake.raw.activeWeapon, 0);
  assert.deepEqual(snake.diagnostics.combatScaling, {
    weaponPercentF32: Math.fround(0.02),
    handPercentF32: Math.fround(0.01),
    weaponTerm: { min: 0, max: 0 },
    handTerm: { min: 98, max: 106 },
    armor: 0.05,
  });
  assert.deepEqual(snake.diagnostics.weaponBinding, {
    source: 'unarmed',
    explicit: false,
    dropRowsUsedAsEquipment: false,
  });
  assert.equal(snake.diagnostics.statBonus.strength, 100);
  assert.equal(snake.diagnostics.statBonus.dexterity, 110);
  assert.equal(snake.diagnostics.statBonus.strRangeMaxDamage, 104);
  assert.equal(snake.diagnostics.statBonus.dexRangeMinDamage, 107);

  const maxLevelSnake = getMobCombatStats(10577, () => 0.999999);
  assert.equal(maxLevelSnake.selectedLevel, 3);

  const anomalous = getMobCombatStats(52046, () => 0);
  assert.ok(anomalous.maxHp >= 1);
  assert.equal(anomalous.diagnostics.clampedAnomalies.nonPositiveHp, true);
});

test('NPC 伤害按 E120 武器等级与 STR/DEX 手攻分段截断，防御技能进入当前 AC', () => {
  const stats = getMobCombatStats({
    id: 990001,
    name: '公式测试怪',
    level: { min: 5, max: 5 },
    resources: { hp: 500 },
    stats: { str: 200, dex: 100 },
    handDamage: { min: 300, max: 700 },
    weaponDamage: { min: 100, max: 250 },
    ac: 500,
    defenseSkill: 10,
    delay: 50,
    money: 12,
    expMod: 100,
    drops: [],
    factionGroups: [],
  }, () => 0);

  assert.equal(stats.selectedLevel, 5);
  assert.equal(stats.attackMin, 320);
  assert.equal(stats.attackMax, 905);
  assert.deepEqual(stats.raw.weaponDamage, { min: 100, max: 250 });
  assert.deepEqual(stats.raw.handDamage, { min: 300, max: 700 });
  assert.deepEqual(stats.diagnostics.combatScaling, {
    weaponPercentF32: Math.fround(0.02),
    handPercentF32: Math.fround(0.01),
    weaponTerm: { min: 9, max: 24 },
    handTerm: { min: 311, max: 881 },
    armor: 0.05,
  });
  assert.deepEqual(stats.diagnostics.weaponBinding, {
    source: 'explicit-weaponDamage',
    explicit: true,
    dropRowsUsedAsEquipment: false,
  });
  assert.equal(stats.baseAC, 25);
  assert.equal(stats.defenseSkill, 10);
  assert.equal(stats.armor, 75);
  assert.equal(stats.ac, 75);
  assert.equal(stats.height, 100);
  assert.deepEqual(
    stats.diagnostics.attackableDistance.fallbackReasons,
    [
      'ATTACKER_MODEL_LOOKUP_FALLBACK_7',
      'TARGET_MODEL_LOOKUP_FALLBACK_7',
      'ATTACKER_HEIGHT_FALLBACK_100',
    ],
  );
  assert.deepEqual(stats.diagnostics.statBonus, {
    strength: 200,
    dexterity: 100,
    strRangeMaxDamage: 126,
    dexRangeMinDamage: 104,
  });
});

test('Lv.1 新手骑士可在 5 次普攻内击杀蚂蚁，E120 反击仍保留生存窗口', () => {
  const { character, inventory } = createOriginalCharacter({
    raceId: 1,
    classId: 1,
    gender: 1,
    statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
  });
  const player = getCharacterCombatStats({ character, inventory });
  const ant = getMobCombatStats(20025, () => 0);
  assert.equal(player.maxHp, 218);
  assert.equal(player.range, 114);
  assert.equal(ant.range, Math.fround(12.4));
  assert.deepEqual(
    [player.attackMin, player.attackMax, player.armor],
    [23, 30, 17],
  );
  assert.deepEqual([ant.attackMin, ant.attackMax, ant.armor], [95, 106, 5]);

  let targetHp = ant.maxHp;
  let playerAttacks = 0;
  while (targetHp > 0 && playerAttacks < 10) {
    const now = playerAttacks * 1000 + 1;
    const result = resolveBasicAttack({
      attacker: {
        ...player,
        x: 0,
        y: 0,
        lastAttackAt: null,
      },
      target: {
        ...ant,
        x: 40,
        y: 0,
        hp: targetHp,
        hostile: true,
        attackable: true,
      },
      now,
      random: () => 0.5,
    });
    assert.equal(result.hit, true);
    assert.ok(result.damage > 0);
    targetHp = result.targetHpAfter;
    playerAttacks += 1;
  }
  assert.equal(targetHp, 0);
  assert.ok(playerAttacks <= 5, `应至多 5 次击杀，实际 ${playerAttacks} 次`);

  const outOfRangeMobHit = resolveBasicAttack({
    attacker: { ...ant, x: 0, y: 0 },
    target: {
      ...player,
      x: 40,
      y: 0,
      hp: player.maxHp,
      hostile: true,
      attackable: true,
    },
    now: 1000,
    random: () => 0.5,
  });
  assert.equal(outOfRangeMobHit.ok, false);
  assert.equal(outOfRangeMobHit.code, 'OUT_OF_RANGE');
  assert.equal(outOfRangeMobHit.range, Math.fround(12.4));
  assert.equal(outOfRangeMobHit.rangeSource, 'zoned-model-dat-x86');

  const mobHit = resolveBasicAttack({
    attacker: { ...ant, x: 0, y: 0 },
    target: {
      ...player,
      x: 10,
      y: 0,
      hp: player.maxHp,
      hostile: true,
      attackable: true,
    },
    now: 1000,
    random: () => 0.5,
  });
  assert.equal(mobHit.ok, true);
  assert.equal(mobHit.hit, true);
  assert.ok(mobHit.damage > 50 && mobHit.damage <= player.maxHp);
  assert.ok(
    Math.ceil(player.maxHp / mobHit.damage) >= 2,
    `Lv.1 怪单次伤害 ${mobHit.damage} 不应形成瞬间击杀`,
  );
});

test('威胁关系使用原版阵营关系，城镇 NPC 不可攻击', () => {
  const { character } = createOriginalCharacter();
  assert.equal(isMobHostile(character, 10577), true);
  assert.equal(isMobHostile(character, 50067), false);

  const relation = getMobFactionRelation({
    character,
    mob: 10577,
  });
  assert.equal(relation.hostile, true);
  assert.equal(relation.minimumRelation, -5000);
  assert.deepEqual(
    relation.groups.map((entry) => entry.groupId),
    [28, 21],
  );
});

test('击杀奖励按真实掉落表与 expMod 结算，随机源可注入', () => {
  const allDrops = resolveKillRewards({
    mob: 10577,
    playerLevel: 1,
    random: () => 0,
  });
  assert.equal(allDrops.ok, true);
  assert.equal(allDrops.xp, 5);
  assert.equal(allDrops.levelXp, 5);
  assert.equal(allDrops.skillXp, 3);
  assert.equal(allDrops.totalXp, 8);
  assert.equal(allDrops.rawXp, 5);
  assert.equal(allDrops.properXp, 5);
  assert.equal(allDrops.gold, 80);
  assert.equal(allDrops.drops.length, 8);
  assert.equal(allDrops.drops[0].itemKey, '10788');
  assert.equal(allDrops.drops[5].itemId, 10798);
  assert.equal(allDrops.skippedDrops.length, 0);
  assert.equal(allDrops.diagnostics.originalDropFormulaKnown, false);

  const noDrops = resolveKillRewards({
    mob: 10577,
    playerLevel: 1,
    random: () => 0.5,
  });
  assert.equal(noDrops.drops.length, 0);
  assert.equal(noDrops.xp, 5);
  assert.equal(noDrops.totalXp, 8);
  assert.equal(noDrops.gold, 80);
});

test('保证穿戴的人形怪装备在击杀时必掉，高随机值也不遗漏', () => {
  const rewards = resolveKillRewards({
    mob: 649,
    playerLevel: 80,
    random: () => 0.9999999999999999,
  });
  const droppedIds = new Set(rewards.drops.map((drop) => drop.itemId));
  for (const itemId of [20766, 20768, 20767, 20770, 20775]) {
    assert.equal(droppedIds.has(itemId), true);
  }
  assert.equal(
    rewards.drops.find((drop) => drop.itemId === 20775).itemKey,
    '20775',
  );
  assert.equal(droppedIds.has(20741), false);
  assert.equal(droppedIds.has(40943), false);
});

test('击杀经验按 proper 修正低额、1.2 倍封顶边界，并拆分 40% 技能经验', () => {
  const baseMob = {
    id: 990002,
    name: '经验样本',
    level: { min: 1, max: 20 },
    expMod: 100,
    money: 0,
    drops: [],
  };

  const belowProper = resolveKillRewards({
    mob: { ...baseMob, expMod: 40 },
    playerLevel: 1,
    mobLevel: 1,
    random: () => 0.5,
  });
  assert.equal(belowProper.rawXp, 2);
  assert.equal(belowProper.properXp, 5);
  assert.equal(belowProper.correctedXp, 2);
  assert.equal(belowProper.baseXp, 2);
  assert.equal(belowProper.totalXp, 2);
  assert.equal(belowProper.skillXp, 1);
  assert.equal(belowProper.levelXp, 1);
  assert.equal(belowProper.xp, 1);
  assert.equal(
    belowProper.diagnostics.experienceCorrection,
    'raw-below-proper',
  );

  const cutoffBoundary = resolveKillRewards({
    mob: { ...baseMob, expMod: 120 },
    playerLevel: 1,
    mobLevel: 1,
    random: () => 0.5,
  });
  assert.equal(cutoffBoundary.rawXp, 6);
  assert.equal(cutoffBoundary.properXp, 5);
  assert.equal(cutoffBoundary.correctedXp, 6);
  assert.equal(
    cutoffBoundary.diagnostics.experienceCorrection,
    'capped-1.2x-proper',
  );
  assert.equal(cutoffBoundary.baseXp, 10);
  assert.equal(cutoffBoundary.skillXp, 4);
  assert.equal(cutoffBoundary.levelXp, 6);
  assert.equal(cutoffBoundary.xp, 6);
  assert.equal(cutoffBoundary.totalXp, 10);

  const capped = resolveKillRewards({
    mob: { ...baseMob, expMod: 160 },
    playerLevel: 1,
    mobLevel: 1,
    random: () => 0.5,
  });
  assert.equal(capped.rawXp, 8);
  assert.equal(capped.properXp, 5);
  assert.equal(capped.correctedXp, 6);
  assert.equal(
    capped.diagnostics.experienceCorrection,
    'capped-1.2x-proper',
  );
  assert.equal(capped.baseXp, 10);
  assert.equal(capped.skillXp, 4);
  assert.equal(capped.levelXp, 6);
});

test('击杀经验支持 10 级边界、惩罚、倍率、营地与区域加成及比例覆盖', () => {
  const level11Mob = {
    id: 990003,
    name: '高阶经验样本',
    level: { min: 1, max: 20 },
    selectedLevel: 11,
    expMod: 100,
    money: 0,
    drops: [],
  };

  const level10 = resolveKillRewards({
    mob: { ...level11Mob, selectedLevel: 10 },
    playerLevel: 10,
    random: () => 0.5,
  });
  assert.equal(level10.rawXp, 66);
  assert.equal(level10.properXp, 66);
  assert.equal(level10.diagnostics.lowLevelBonusApplied, true);
  assert.equal(level10.baseXp, 130);
  assert.equal(level10.totalXp, 130);

  const level11 = resolveKillRewards({
    mob: level11Mob,
    playerLevel: 11,
    random: () => 0.5,
  });
  assert.equal(level11.diagnostics.mobLevel, 11);
  assert.equal(level11.rawXp, 83);
  assert.equal(level11.properXp, 83);
  assert.equal(level11.correctedXp, 83);
  assert.equal(level11.diagnostics.lowLevelBonusApplied, false);
  assert.equal(level11.baseXp, 82);
  assert.equal(level11.totalXp, 82);
  assert.equal(level11.skillXp, 33);
  assert.equal(level11.levelXp, 49);

  const penalized = resolveKillRewards({
    mob: level11Mob,
    playerLevel: 11,
    random: () => 0.5,
    experiencePenaltyActive: true,
  });
  assert.equal(penalized.correctedXp, 74);
  assert.equal(penalized.baseXp, 73);
  assert.equal(penalized.totalXp, 73);
  assert.equal(penalized.skillXp, 29);
  assert.equal(penalized.levelXp, 44);

  const multiplied = resolveKillRewards({
    mob: level11Mob,
    playerLevel: 11,
    random: () => 0.5,
    expMultiply: 50,
  });
  assert.equal(multiplied.correctedXp, 83);
  assert.equal(multiplied.baseXp, 41);
  assert.equal(multiplied.totalXp, 41);
  assert.equal(multiplied.skillXp, 16);
  assert.equal(multiplied.levelXp, 25);

  const withBonuses = resolveKillRewards({
    mob: { ...level11Mob, campExpMod: 20 },
    playerLevel: 11,
    random: () => 0.5,
    zoneExpMod: 30,
  });
  assert.equal(withBonuses.baseXp, 82);
  assert.equal(withBonuses.campBonusXp, 16);
  assert.equal(withBonuses.zoneBonusXp, 24);
  assert.equal(withBonuses.totalXp, 122);
  assert.equal(withBonuses.skillXp, 49);
  assert.equal(withBonuses.levelXp, 73);
  assert.equal(withBonuses.diagnostics.campExpMod, 20);
  assert.equal(withBonuses.diagnostics.zoneExpMod, 30);

  const allToSkill = resolveKillRewards({
    mob: level11Mob,
    playerLevel: 11,
    random: () => 0.5,
    skillExpPortion: 100,
  });
  assert.equal(allToSkill.skillXp, 82);
  assert.equal(allToSkill.levelXp, 0);
  assert.equal(allToSkill.xp, 0);

  const allToLevel = resolveKillRewards({
    mob: level11Mob,
    playerLevel: 11,
    random: () => 0.5,
    skillExpPortion: 0,
  });
  assert.equal(allToLevel.skillXp, 0);
  assert.equal(allToLevel.levelXp, 82);
  assert.equal(allToLevel.xp, 82);
});

test('连续升级使用真实 expGuideline 并重算 HP/MP/SP', () => {
  const { character, inventory } = createOriginalCharacter();
  const before = getCharacterCombatStats({ character, inventory });
  const result = applyXpAndLevels({
    character: { ...character, hp: 20, mp: 10, sp: 5 },
    xpGain: 40,
    inventory,
  });

  assert.equal(result.ok, true);
  assert.equal(result.level, 3);
  assert.equal(result.xp, 8);
  assert.equal(result.leveledUp, true);
  assert.equal(result.levelsGained, 2);
  assert.equal(result.skillPointsAwarded, 0);
  assert.deepEqual(
    result.levelUps.map((entry) => [entry.from, entry.to, entry.xpRequired]),
    [
      [1, 2, 12],
      [2, 3, 20],
    ],
  );
  assert.equal(result.totalXpProcessed, 32);
  assert.ok(result.resources.maxHp > before.maxHp);
  assert.ok(result.resources.maxMp > before.maxMp);
  assert.ok(result.resources.maxSp > before.maxSp);
  assert.equal(result.resources.hp, result.resources.maxHp);
  assert.equal(result.resources.mp, result.resources.maxMp);
  assert.equal(result.resources.sp, result.resources.maxSp);
  assert.equal(result.diagnostics.fullRestoreOnLevelUp, true);
  assert.equal(
    result.diagnostics.skillPointRule,
    'original-player-level-up-awards-no-skill-point',
  );
  assert.equal(result.diagnostics.originalAutoSkillUnlockApplied, false);
});

test('升级在 99 到 100 封顶，满级后不再累计经验且不修改输入角色', () => {
  const { character, inventory } = createOriginalCharacter();
  const characterAt99 = {
    ...character,
    level: 99,
    xp: 0,
  };
  const snapshotAt99 = structuredClone(characterAt99);
  const requiredAt99 = 3181640000;
  const capped = applyXpAndLevels({
    character: characterAt99,
    xpGain: requiredAt99 + 500,
    inventory,
  });

  assert.deepEqual(characterAt99, snapshotAt99);
  assert.equal(capped.ok, true);
  assert.equal(capped.level, 100);
  assert.equal(capped.xp, 0);
  assert.equal(capped.xpDiscardedAtCap, 500);
  assert.equal(capped.leveledUp, true);
  assert.equal(capped.levelsGained, 1);
  assert.equal(capped.totalXpProcessed, requiredAt99);
  assert.equal(capped.skillPointsAwarded, 0);
  assert.equal(capped.diagnostics.playerLevelCap, 100);
  assert.equal(capped.levelUps[0].from, 99);
  assert.equal(capped.levelUps[0].to, 100);
  assert.equal(capped.levelUps[0].xpRemainder, 0);
  assert.equal(capped.resources.hp, capped.resources.maxHp);
  assert.equal(capped.resources.mp, capped.resources.maxMp);
  assert.equal(capped.resources.sp, capped.resources.maxSp);

  const fullLevelCharacter = {
    ...character,
    level: 100,
    xp: 10,
    hp: 5,
    mp: 6,
    sp: 7,
  };
  const snapshotAt100 = structuredClone(fullLevelCharacter);
  const atCap = applyXpAndLevels({
    character: fullLevelCharacter,
    xpGain: 50,
    inventory,
  });

  assert.deepEqual(fullLevelCharacter, snapshotAt100);
  assert.equal(atCap.ok, true);
  assert.equal(atCap.level, 100);
  assert.equal(atCap.xp, 0);
  assert.equal(atCap.xpDiscardedAtCap, 60);
  assert.equal(atCap.leveledUp, false);
  assert.equal(atCap.levelsGained, 0);
  assert.equal(atCap.totalXpProcessed, 0);
  assert.equal(atCap.skillPointsAwarded, 0);
  assert.equal(atCap.resources.hp, 5);
  assert.equal(atCap.resources.mp, 6);
  assert.equal(atCap.resources.sp, 7);
  assert.equal(atCap.diagnostics.levelCapReached, true);
  assert.equal(atCap.diagnostics.skillExperiencePersistence, 'character-wide-pool');
});

test('未升级保留当前资源，非法经验与随机源被拒绝', () => {
  const { character } = createOriginalCharacter();
  const noLevel = applyXpAndLevels({
    character: { ...character, hp: 30, mp: 20, sp: 10 },
    xpGain: 11,
  });
  assert.equal(noLevel.level, 1);
  assert.equal(noLevel.xp, 11);
  assert.equal(noLevel.leveledUp, false);
  assert.equal(noLevel.resources.hp, 30);
  assert.equal(noLevel.resources.mp, 20);
  assert.equal(noLevel.resources.sp, 10);

  const exactLevel = applyXpAndLevels({
    character,
    xpGain: 12,
  });
  assert.equal(exactLevel.level, 2);
  assert.equal(exactLevel.xp, 0);
  assert.equal(exactLevel.levelsGained, 1);

  assert.throws(
    () => applyXpAndLevels({ character, xpGain: -1 }),
    /经验增量/,
  );
  assert.throws(
    () => resolveKillRewards({ mob: 10577, random: () => 1 }),
    /\[0, 1\)/,
  );
  assert.throws(
    () => getMobCombatStats(10577, () => Number.NaN),
    /\[0, 1\)/,
  );
});
