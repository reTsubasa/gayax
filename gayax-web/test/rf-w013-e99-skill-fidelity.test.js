import test from 'node:test';
import assert from 'node:assert/strict';

import {
  E99_ART_RECORD_LENGTH,
  E99_SKILL_ART_IDENTITY,
  E99_SKILL_ART_ROWS,
  E99_SKILL_ART_SOURCE,
  E99_SKILL_ART_WHITELIST_ROWS,
  getE99SkillArtRow,
  getE99WhitelistedArtGroup,
  isE99WhitelistedArt,
} from '../src/e99-skill-art-data.js';
import {
  GAMEPLAY_RULES,
  E99_SKILL_RUNTIME_SOURCE,
  getE99IndexWeaponSkillId,
  getE99SpawnWeaponSkillId,
  getSkillRuntimeState,
  prepareSkillCast,
  resolveE99ArtRange,
  resolveE99ArtSelection,
  resolveE99ArtTiming,
  resolveE99CastCost,
  resolveE99CastingAdjust,
  resolveE99DirectDamage,
  resolveE99DirectionCheck,
  resolvePreparedSkillCast,
} from '../src/gameplay-engine.js';

const SKILL59_ART_IDS = Object.freeze([
  5841, 5842, 5843, 5844, 5845,
  5846, 5847, 5848, 5849, 5850,
]);
const SKILL60_ART_IDS = Object.freeze([
  6034, 6035, 6036, 6037, 6038, 6039, 6040,
]);
const WHITELIST_ART_IDS = Object.freeze([
  ...SKILL59_ART_IDS,
  ...SKILL60_ART_IDS,
]);
const WHITELIST_PHYSICAL_INDICES = Object.freeze([
  2279, 2280, 2281, 2282, 2283, 2284, 2285, 2286, 2287, 2288,
  2335, 2336, 2337, 2338, 2339, 2340, 2341,
]);
const DEFAULT_BLADE_INVENTORY = Object.freeze([
  { itemId: 1206, equippedSlot: 'weapon_R' },
]);
const BASE_ATTACKER = Object.freeze({
  id: 1,
  kind: 2,
  class: 1,
  level: 1,
  stat58: 1,
  stat4c: 1,
  missAdjust: 0,
  missExtra: 0,
  modeRaw: 0,
  critAdjust: 0,
  critRateE80: 0,
  x: 0,
  y: 0,
  heading: 64,
  mp: 100,
  sp: 100,
  rawMin: 100,
  rawMax: 100,
  currentWeaponSkillLevel: 10,
  model: 1006,
  height: 100,
  weaponAttackRange: 100,
});
const BASE_TARGET = Object.freeze({
  id: 'mob:rf-w013',
  kind: 4,
  class: 3,
  level: 1,
  stat58: 1,
  addMissTerm: 0,
  parrySkillLevel: 0,
  evadeSkillLevel: 0,
  blockSkillLevel: 0,
  flags: 0,
  blurPoints: 0,
  parryHitType: 0,
  blockHitType: 0,
  heading: 193,
  armor: 0,
  extraMitigation: 0,
  model: 1,
  height: 100,
  x: 100,
  y: 0,
  hp: 5000,
  maxHp: 5000,
  hostile: true,
});

function spellbook(artIds) {
  return {
    slots: artIds.map((artId, index) => ({
      slot: index + 1,
      spellIds: [artId],
    })),
  };
}

function createCharacter(skillId, artIds) {
  return {
    classId: skillId === 59 ? 2 : 7,
    raceId: 1,
    level: 1,
    initialState: {
      spellbook: spellbook(artIds),
    },
  };
}

function prepareFixture({
  skillId = 59,
  skillLevel = 1,
  artId = null,
  artIds = skillId === 59 ? SKILL59_ART_IDS : SKILL60_ART_IDS,
  attacker = {},
  target = undefined,
  inventory = DEFAULT_BLADE_INVENTORY,
  learnedSkills = undefined,
  now = 1000,
  activeWeaponGroup = null,
  activeWeapon = null,
} = {}) {
  const preparedTarget = target === null
    ? null
    : { ...BASE_TARGET, ...target };
  return prepareSkillCast({
    character: createCharacter(skillId, artIds),
    attacker: { ...BASE_ATTACKER, ...attacker },
    target: preparedTarget,
    skill: skillId,
    learnedSkills: learnedSkills ?? [{ skillId, level: skillLevel }],
    inventory,
    now,
    artId,
    activeWeaponGroup,
    activeWeapon,
  });
}

test('E99 Art 归档身份、全量行与 17 行白名单精确闭合', () => {
  assert.equal(E99_SKILL_ART_SOURCE, 'zoned-art-myd-e99');
  assert.equal(E99_ART_RECORD_LENGTH, 624);
  assert.deepEqual(E99_SKILL_ART_IDENTITY.raw, {
    path: 'gayax-web/imports/gayax-combat-art/source/Art.MYD',
    byteLength: 2_426_736,
    sha256: 'a024ac84d5bb547806aba9368d9deedbcddc72ced355be71ae9dadf4052c6389',
    recordLength: 624,
    rows: 3889,
  });
  assert.deepEqual(E99_SKILL_ART_IDENTITY.brotli, {
    quality: 11,
    byteLength: 66_654,
    sha256: '0ec8eb9b77010f508960494eadf07f387bc8bec7ad71bff71f962035de410d02',
  });
  assert.deepEqual(E99_SKILL_ART_IDENTITY.base64, {
    charLength: 88_872,
    sha256: 'dd11cdbf6fc02e8c6739d6291338ba4342f35cf8c062dbc43e4c18056f0f3f1b',
  });
  assert.deepEqual(E99_SKILL_ART_IDENTITY.parsed, {
    rows: 3889,
    uniqueArtIds: 3889,
    zeroArtIdCount: 1,
    zeroArtIdIndex: 984,
    maxArtId: 70_034,
    stateHistogram: {
      253: 2155,
      255: 1734,
    },
  });
  assert.equal(E99_SKILL_ART_ROWS.length, 3889);
  assert.equal(E99_SKILL_ART_ROWS[984].artId, 0);
  assert.equal(E99_SKILL_ART_ROWS[984].state, 253);
  assert.deepEqual(E99_SKILL_ART_IDENTITY.whitelist.skillIds, [59, 60]);
  assert.deepEqual(E99_SKILL_ART_IDENTITY.whitelist.artIds, WHITELIST_ART_IDS);
  assert.deepEqual(
    E99_SKILL_ART_IDENTITY.whitelist.physicalIndices,
    WHITELIST_PHYSICAL_INDICES,
  );
  assert.equal(E99_SKILL_ART_IDENTITY.whitelist.count, 17);
  assert.deepEqual(
    E99_SKILL_ART_WHITELIST_ROWS.map((row) => row.artId),
    WHITELIST_ART_IDS,
  );
  assert.deepEqual(
    E99_SKILL_ART_WHITELIST_ROWS.map((row) => row.index),
    WHITELIST_PHYSICAL_INDICES,
  );
  for (const row of E99_SKILL_ART_WHITELIST_ROWS) {
    assert.equal(row.state, 255);
    assert.equal(row.effect1, 31);
    assert.equal(row.selection, 4);
    assert.equal(row.tarDir, 0);
    assert.equal(row.reqItem1, 5);
    assert.equal(row.reqItem1Slot, 1);
    assert.equal(isE99WhitelistedArt(row), true);
    assert.equal(getE99SkillArtRow(row.artId), row);
  }
  assert.equal(isE99WhitelistedArt(5861), false);
  assert.equal(getE99SkillArtRow(5861).state, 255);
  assert.equal(getE99SkillArtRow(5861).effect2, 1);
  assert.deepEqual(getE99WhitelistedArtGroup(59).artIds, SKILL59_ART_IDS);
  assert.deepEqual(getE99WhitelistedArtGroup(60).artIds, SKILL60_ART_IDS);
});

test('E99 主动映射只保留 59/60，旧 23 主动与白名单外 Art 均显式拒绝', () => {
  assert.deepEqual(
    Object.keys(GAMEPLAY_RULES.skillEffects).map(Number),
    [59, 60],
  );
  for (const skillId of [
    18, 19, 20, 22, 23, 24, 26, 27, 32, 34, 35,
    39, 41, 42, 43, 45, 46, 54, 55, 56, 63,
  ]) {
    const runtime = getSkillRuntimeState(skillId);
    assert.equal(runtime.castable, false, `skill ${skillId}`);
    assert.equal(GAMEPLAY_RULES.skillEffects[skillId], undefined);
  }
  const runtime59 = getSkillRuntimeState(59);
  const runtime60 = getSkillRuntimeState(60);
  assert.equal(runtime59.castable, true);
  assert.equal(runtime59.evidenceLevel, 'A/B');
  assert.equal(runtime59.effectStatus, 'MAPPED_E99_ART_WHITELIST');
  assert.equal(runtime59.evidenceSource, E99_SKILL_RUNTIME_SOURCE);
  assert.deepEqual(runtime59.artIds, SKILL59_ART_IDS);
  assert.equal(runtime59.minSkillLevel, 1);
  assert.equal(runtime59.maxSkillLevel, 31);
  assert.equal(runtime60.castable, true);
  assert.equal(runtime60.evidenceLevel, 'A/B');
  assert.deepEqual(runtime60.artIds, SKILL60_ART_IDS);
  assert.equal(runtime60.minSkillLevel, 12);
  assert.equal(runtime60.maxSkillLevel, 33);

  let randomCalls = 0;
  const oldCharacter = {
    classId: 1,
    raceId: 1,
    level: 1,
    initialState: {
      spellbook: spellbook([3001, 2011]),
    },
  };
  const oldAttacker = {
    ...BASE_ATTACKER,
    mp: 0,
    sp: 0,
    skillCooldowns: { 19: 999_999 },
    random: () => {
      randomCalls += 1;
      return 0.5;
    },
  };
  const { random: oldRandom, ...oldState } = oldAttacker;
  const oldSnapshot = structuredClone(oldState);
  const unresolved = prepareSkillCast({
    character: oldCharacter,
    attacker: oldAttacker,
    target: null,
    skill: 19,
    learnedSkills: [{ skillId: 19, level: 1 }],
    now: 1000,
  });
  assert.equal(unresolved.ok, false);
  assert.equal(unresolved.code, 'SKILL_EFFECT_UNRESOLVED');
  assert.equal(unresolved.diagnostics.guessedDamageApplied, false);
  assert.equal(unresolved.diagnostics.randomConsumed, 0);
  assert.equal(randomCalls, 0);
  const { random: oldRandomAfter, ...oldStateAfter } = oldAttacker;
  assert.deepEqual(oldStateAfter, oldSnapshot);
  assert.equal(oldRandomAfter, oldRandom);

  const nonWhitelistedAttacker = {
    ...BASE_ATTACKER,
    mp: 0,
    sp: 0,
    skillCooldowns: { 5861: 999_999, 59: 999_999 },
    random: () => {
      randomCalls += 1;
      return 0.5;
    },
  };
  const { random: nonWhitelistedRandom, ...nonWhitelistedState } = nonWhitelistedAttacker;
  const nonWhitelistedSnapshot = structuredClone(nonWhitelistedState);
  const nonWhitelisted = prepareSkillCast({
    character: createCharacter(59, [5861]),
    attacker: nonWhitelistedAttacker,
    target: null,
    skill: 59,
    learnedSkills: [{ skillId: 59, level: 4 }],
    inventory: [],
    artId: 5861,
    now: 1000,
  });
  assert.equal(nonWhitelisted.ok, false);
  assert.equal(nonWhitelisted.code, 'SKILL_EFFECT_UNRESOLVED');
  assert.equal(nonWhitelisted.diagnostics.guessedDamageApplied, false);
  assert.equal(nonWhitelisted.diagnostics.randomConsumed, 0);
  assert.equal(randomCalls, 0);
  const {
    random: nonWhitelistedRandomAfter,
    ...nonWhitelistedStateAfter
  } = nonWhitelistedAttacker;
  assert.deepEqual(nonWhitelistedStateAfter, nonWhitelistedSnapshot);
  assert.equal(nonWhitelistedRandomAfter, nonWhitelistedRandom);
});

test('E99 Art 选择覆盖显式、自动、最低等级与无最高等级拒绝', () => {
  const all59 = spellbook(SKILL59_ART_IDS);
  const all60 = spellbook(SKILL60_ART_IDS);
  const atZero = resolveE99ArtSelection({
    skillId: 59,
    skillLevel: 0,
    spellbook: all59,
  });
  assert.equal(atZero.ok, false);
  assert.equal(atZero.code, 'ART_LEVEL_INCOMPATIBLE');
  assert.equal(atZero.minimumRequiredSkillLevel, 1);

  const expected59 = [
    [1, 5841],
    [4, 5842],
    [7, 5843],
    [28, 5850],
    [100, 5850],
  ];
  for (const [level, artId] of expected59) {
    const selection = resolveE99ArtSelection({
      skillId: 59,
      skillLevel: level,
      spellbook: all59,
    });
    assert.equal(selection.ok, true, `59 level ${level}`);
    assert.equal(selection.artId, artId);
    assert.equal(selection.source, 'spellbook');
  }
  const expected60 = [
    [12, 6034],
    [15, 6035],
    [30, 6040],
    [100, 6040],
  ];
  for (const [level, artId] of expected60) {
    const selection = resolveE99ArtSelection({
      skillId: 60,
      skillLevel: level,
      spellbook: all60,
    });
    assert.equal(selection.ok, true, `60 level ${level}`);
    assert.equal(selection.artId, artId);
  }
  const below60 = resolveE99ArtSelection({
    skillId: 60,
    skillLevel: 11,
    spellbook: all60,
  });
  assert.equal(below60.code, 'ART_LEVEL_INCOMPATIBLE');
  assert.equal(below60.minimumRequiredSkillLevel, 12);
  const belowExplicit = resolveE99ArtSelection({
    skillId: 59,
    skillLevel: 3,
    artId: 5842,
    spellbook: all59,
  });
  assert.equal(belowExplicit.code, 'ART_LEVEL_INCOMPATIBLE');
  assert.equal(belowExplicit.requiredSkillLevel, 4);

  const explicitAboveTableMax = resolveE99ArtSelection({
    skillId: 59,
    skillLevel: 100,
    artId: 5841,
    spellbook: all59,
  });
  assert.equal(explicitAboveTableMax.ok, true);
  assert.equal(explicitAboveTableMax.artId, 5841);
  assert.equal(explicitAboveTableMax.row.maxSkillValue, 4);
  const preparedAboveMax = prepareFixture({
    skillId: 59,
    skillLevel: 100,
    artId: 5841,
  });
  assert.equal(preparedAboveMax.ok, true);
  assert.equal(preparedAboveMax.artId, 5841);
  assert.equal(preparedAboveMax.skillLevel, 100);
  const aboveMaxOutcome = resolvePreparedSkillCast(preparedAboveMax, {
    ones: [100, 100],
    criticalRoll: 50,
    artDamageRoll: 100,
    balanceOverride: 100,
  });
  assert.equal(aboveMaxOutcome.ok, true);
  assert.equal(aboveMaxOutcome.diagnostics.directDamage.effectFixedValue, 129);
  assert.equal(aboveMaxOutcome.diagnostics.directDamage.rawDamage, 229);

  const prepared59 = prepareFixture({ skillId: 59, skillLevel: 28 });
  assert.equal(prepared59.ok, true);
  assert.equal(prepared59.artId, 5850);
  assert.equal(prepared59.spCost, 7);
  assert.equal(prepared59.cooldownMs, 20_000);
  assert.equal(prepared59.downtimeMs, 1500);
  const prepared60 = prepareFixture({ skillId: 60, skillLevel: 30 });
  assert.equal(prepared60.ok, true);
  assert.equal(prepared60.artId, 6040);
  assert.equal(prepared60.spCost, 6);
  assert.equal(prepared60.cooldownMs, 15_000);
  assert.equal(prepared60.downtimeMs, 1500);
});

test('E99 费用、施法调整、Art 时间、距离与直伤保持原版截断边界', () => {
  assert.equal(resolveE99CastCost(8, 0), 7);
  assert.equal(resolveE99CastCost(100, 0), 99);
  assert.equal(resolveE99CastCost(10, -500), 49);
  assert.equal(resolveE99CastCost(10, 1000), 2);
  assert.equal(resolveE99CastCost(33_699, -399), 168_158);

  assert.equal(resolveE99CastingAdjust(0, 100), 0);
  assert.equal(resolveE99CastingAdjust(7, 0), 7);
  assert.equal(resolveE99CastingAdjust(7, -100), 70);
  assert.equal(resolveE99CastingAdjust(7, 100), 3);
  assert.equal(resolveE99CastingAdjust(123, -50), 246);

  for (const [style, cooldownTicks, downtimeTicks] of [
    [0, 0, 0],
    [1, 201, 15],
    [2, 198, 14],
    [3, 201, 15],
    [4, 198, 14],
    [5, 0, 0],
  ]) {
    const timing = resolveE99ArtTiming(
      { style, recastingTime: 201, downtime: 15 },
      { actorDelayRate: 99 },
    );
    assert.equal(timing.cooldownTicks, cooldownTicks, `style ${style}`);
    assert.equal(timing.downtimeTicks, downtimeTicks, `style ${style}`);
    assert.equal(timing.cooldownMs, cooldownTicks * 100);
    assert.equal(timing.downtimeMs, downtimeTicks * 100);
  }
  const scaledTiming = resolveE99ArtTiming(
    { row: { style: 2, recastingTime: 200, downtime: 15 }, actor: { actorDelayRate: 149 } },
  );
  assert.equal(scaledTiming.cooldownTicks, 298);
  assert.equal(scaledTiming.downtimeTicks, 22);

  const range = resolveE99ArtRange(120, 114);
  assert.equal(range.multiplier, 1.2);
  assert.equal(range.value, Math.fround(136.8));
  assert.equal(range.value, 136.8000030517578);
  assert.equal(range.range, 136.8);
  assert.equal(resolveE99ArtRange(120, { value: 114 }).value, range.value);
  const preparedRange = prepareFixture();
  assert.equal(preparedRange.rangeRaw, Math.fround(136.8));
  assert.equal(preparedRange.rangeDetails.attackerPart, 111);
  assert.equal(preparedRange.rangeDetails.targetPart, 3);
  assert.equal(preparedRange.rangeDetails.value, 114);
  assert.equal(preparedRange.range, 136.8);

  const row5841 = getE99SkillArtRow(5841);
  assert.deepEqual(
    resolveE99DirectDamage({
      row: row5841,
      skillLevel: 1,
      rawMin: 100,
      rawMax: 100,
      damageRoll: 50,
    }),
    {
      damageRoll: 50,
      skillLevel: 1,
      effectFixedValue: 30,
      rawMin: 100,
      rawMax: 100,
      rawRangeRoll: 100,
      rawDamage: 130,
      formula:
        'trunc(f64(0.01 * ((100+fixed) * ((roll/100.0)*(rawMax-rawMin)+rawMin))))',
    },
  );
  const spread = resolveE99DirectDamage({
    row: row5841,
    skillLevel: 5,
    rawMin: 100,
    rawMax: 200,
    damageRoll: 50,
  });
  assert.equal(spread.effectFixedValue, 34);
  assert.equal(spread.rawRangeRoll, 150);
  assert.equal(spread.rawDamage, 201);
  assert.equal(
    resolveE99DirectDamage({
      row: row5841,
      skillLevel: 5,
      rawMin: 100,
      rawMax: 200,
      damageRoll: 100,
    }).rawDamage,
    268,
  );
  assert.throws(
    () => resolveE99DirectDamage({
      row: row5841,
      skillLevel: 1,
      rawMin: 100,
      rawMax: 100,
      damageRoll: 101,
    }),
    /1\.\.100/,
  );
});

test('E99 朝向窗口、回绕与方向门控符合字节语义', () => {
  const noWindow = resolveE99DirectionCheck({
    attackerPosition: null,
    targetPosition: null,
    heading: 200,
    myDir: 0,
  });
  assert.equal(noWindow.ok, true);
  assert.equal(noWindow.allowed, true);
  assert.equal(noWindow.skipped, true);
  assert.equal(noWindow.wrapApplied, false);
  assert.equal(noWindow.myDir, 0);

  const east = resolveE99DirectionCheck({
    attackerPosition: { x: 0, z: 0 },
    targetPosition: { x: 100, z: 0 },
    heading: 96,
    myDir: 32,
  });
  assert.equal(east.direction, 64);
  assert.equal(east.difference, 32);
  assert.equal(east.ok, true);
  const eastEdge = resolveE99DirectionCheck({
    attackerPosition: { x: 0, z: 0 },
    targetPosition: { x: 100, z: 0 },
    heading: 97,
    myDir: 32,
  });
  assert.equal(eastEdge.difference, 33);
  assert.equal(eastEdge.ok, false);
  assert.equal(eastEdge.code, 'OUT_OF_DIRECTION');

  const wrapped = resolveE99DirectionCheck({
    attackerPosition: { x: 0, z: 0 },
    targetPosition: { x: 0, z: 100 },
    heading: 224,
    myDir: 32,
  });
  assert.equal(wrapped.rawDirection, 0);
  assert.equal(wrapped.wrapApplied, true);
  assert.equal(wrapped.direction, 256);
  assert.equal(wrapped.difference, -32);
  assert.equal(wrapped.ok, true);
  const wrappedEdge = resolveE99DirectionCheck({
    attackerPosition: { x: 0, z: 0 },
    targetPosition: { x: 0, z: 100 },
    heading: 224,
    myDir: 31,
  });
  assert.equal(wrappedEdge.ok, false);
  const noWrapAt192 = resolveE99DirectionCheck({
    attackerPosition: { x: 0, z: 0 },
    targetPosition: { x: 0, z: 100 },
    heading: 192,
    myDir: 32,
  });
  assert.equal(noWrapAt192.wrapApplied, false);
  assert.equal(noWrapAt192.direction, 0);
  assert.equal(noWrapAt192.ok, false);

  const integratedWrap = prepareFixture({
    attacker: { heading: 224, x: 0, y: 0 },
    target: { x: 0, y: 100, heading: 0 },
  });
  assert.equal(integratedWrap.ok, true);
  assert.equal(integratedWrap.direction.wrapApplied, true);
  assert.equal(integratedWrap.direction.direction, 256);
});

test('E99 准备阶段门控顺序、零随机消费与 ArtID 冷却键', () => {
  const missingTarget = prepareFixture({
    attacker: { mp: 0, sp: 0, skillCooldowns: { 5841: 999_999, 59: 999_999 } },
    target: null,
  });
  assert.equal(missingTarget.ok, false);
  assert.equal(missingTarget.code, 'TARGET_REQUIRED');
  assert.equal(missingTarget.mpBefore, 0);
  assert.equal(missingTarget.spBefore, 0);

  const missingWeaponFirst = prepareFixture({
    target: null,
    inventory: [],
  });
  assert.equal(missingWeaponFirst.ok, false);
  assert.equal(missingWeaponFirst.code, 'REQUIRED_EQUIPMENT_MISSING');
  assert.equal(missingWeaponFirst.diagnostics.weapon.reason, 'NO_ACTIVE_WEAPON');

  const unscibedFirst = prepareFixture({
    artIds: [],
    inventory: [],
    target: null,
  });
  assert.equal(unscibedFirst.ok, false);
  assert.equal(unscibedFirst.code, 'ART_NOT_SCRIBED');

  const noSp = prepareFixture({ attacker: { sp: 0 } });
  assert.equal(noSp.ok, false);
  assert.equal(noSp.code, 'INSUFFICIENT_SP');
  assert.equal(noSp.spCost, 7);

  const artCooldown = prepareFixture({
    skillLevel: 4,
    attacker: { skillCooldowns: { 5841: 5000 } },
  });
  assert.equal(artCooldown.ok, true);
  assert.equal(artCooldown.artId, 5842);
  assert.equal(artCooldown.cooldownSource, 'none');
  const explicitArtCooldown = prepareFixture({
    skillLevel: 4,
    artId: 5841,
    attacker: { skillCooldowns: { 5841: 5000, 59: 0 } },
  });
  assert.equal(explicitArtCooldown.ok, false);
  assert.equal(explicitArtCooldown.code, 'ON_COOLDOWN');
  assert.equal(explicitArtCooldown.remainingCooldownMs, 4000);
  assert.equal(explicitArtCooldown.cooldownKey, 5841);
  assert.equal(explicitArtCooldown.cooldownLookupKey, '5841');
  assert.equal(explicitArtCooldown.cooldownSource, 'art');
  const legacyCooldown = prepareFixture({
    skillLevel: 4,
    attacker: { skillCooldowns: { 59: 5000 } },
  });
  assert.equal(legacyCooldown.ok, false);
  assert.equal(legacyCooldown.code, 'ON_COOLDOWN');
  assert.equal(legacyCooldown.cooldownKey, 5842);
  assert.equal(legacyCooldown.cooldownLookupKey, '59');
  assert.equal(legacyCooldown.cooldownSource, 'skill-adapter');

  const far = prepareFixture({ attacker: { distance: 136.80001 } });
  assert.equal(far.ok, false);
  assert.equal(far.code, 'OUT_OF_RANGE');
  assert.equal(far.rangeRaw, Math.fround(136.8));
  const atRangeEdge = prepareFixture({ attacker: { distance: 136.8 } });
  assert.equal(atRangeEdge.ok, true);
  assert.equal(atRangeEdge.distanceRaw, 136.8);
  const wrongDirection = prepareFixture({
    attacker: { heading: 97 },
  });
  assert.equal(wrongDirection.ok, false);
  assert.equal(wrongDirection.code, 'OUT_OF_DIRECTION');

  const notHostile = prepareFixture({
    target: { hostile: false },
  });
  assert.equal(notHostile.ok, false);
  assert.equal(notHostile.code, 'TARGET_NOT_HOSTILE');
  const defeated = prepareFixture({
    target: { hp: 0 },
  });
  assert.equal(defeated.ok, false);
  assert.equal(defeated.code, 'TARGET_DEFEATED');

  let randomCalls = 0;
  const attacker = {
    ...BASE_ATTACKER,
    random: () => {
      randomCalls += 1;
      return 0.5;
    },
  };
  const { random: attackerRandom, ...attackerState } = attacker;
  const attackerBefore = structuredClone(attackerState);
  const target = { ...BASE_TARGET };
  const targetBefore = structuredClone(target);
  const prepared = prepareSkillCast({
    character: createCharacter(59, SKILL59_ART_IDS),
    attacker,
    target,
    skill: 59,
    learnedSkills: [{ skillId: 59, level: 4 }],
    inventory: DEFAULT_BLADE_INVENTORY,
    now: 1000,
  });
  assert.equal(prepared.ok, true);
  assert.equal(randomCalls, 0);
  assert.equal(prepared.diagnostics.randomConsumed, 0);
  assert.equal(prepared.spDebited, false);
  assert.equal(prepared.spAfter, 93);
  assert.equal(prepared.mpAfter, 100);
  assert.equal(prepared.nextReadyAt, 21_000);
  assert.equal(prepared.nextDowntimeAt, 2500);
  assert.equal(prepared.cooldownKey, 5842);
  assert.equal(prepared.cooldownSource, 'none');
  const { random: attackerRandomAfter, ...attackerStateAfter } = attacker;
  assert.deepEqual(attackerStateAfter, attackerBefore);
  assert.equal(attackerRandomAfter, attackerRandom);
  assert.deepEqual(target, targetBefore);
});

test('E99 武器槽、1hsword/1hblade 掩码与零武器技能门', () => {
  assert.equal(getE99IndexWeaponSkillId(1), 6);
  assert.equal(getE99IndexWeaponSkillId(2), 6);
  assert.equal(getE99IndexWeaponSkillId(3), 7);
  assert.equal(getE99IndexWeaponSkillId(4), 7);
  assert.equal(getE99IndexWeaponSkillId(5), 8);
  assert.equal(getE99IndexWeaponSkillId(17), 14);
  assert.equal(getE99SpawnWeaponSkillId(2), 6);
  assert.equal(getE99SpawnWeaponSkillId(7), 79);
  assert.equal(getE99SpawnWeaponSkillId(11), 14);
  assert.equal(getE99IndexWeaponSkillId(0), 0);
  assert.equal(getE99SpawnWeaponSkillId(1), 0);

  const sword = prepareFixture({
    inventory: [{
      equippedSlot: 'weapon_R',
      item: { weaponType: '1hsword', attackRange: 100 },
    }],
  });
  assert.equal(sword.ok, true);
  assert.equal(sword.weapon.category, 1);
  assert.equal(sword.weaponSkillId, 6);
  assert.equal(sword.weapon.slot, 'weapon_R');
  assert.equal(sword.weapon.requiredMask, 5);
  assert.equal(sword.weapon.requiredSlot, 1);
  assert.equal(sword.diagnostics.weapon.explicitWeaponSkillId, false);

  const blade = prepareFixture();
  assert.equal(blade.ok, true);
  assert.equal(blade.weapon.category, 3);
  assert.equal(blade.weaponSkillId, 7);
  assert.equal(blade.weapon.weaponType, '1hblade');

  for (const weaponType of ['2hsword', '2hblade']) {
    const rejected = prepareFixture({
      inventory: [{
        equippedSlot: 'weapon_R',
        item: { weaponType, attackRange: 100 },
      }],
    });
    assert.equal(rejected.ok, false, weaponType);
    assert.equal(rejected.code, 'REQUIRED_EQUIPMENT_MISSING');
    assert.equal(rejected.diagnostics.weapon.reason, 'REQUIRED_WEAPON_TYPE_MISMATCH');
  }
  const leftOnly = prepareFixture({
    inventory: [{
      equippedSlot: 'weapon_L',
      item: { weaponType: '1hblade', attackRange: 100 },
    }],
  });
  assert.equal(leftOnly.ok, false);
  assert.equal(leftOnly.diagnostics.weapon.reason, 'REQUIRED_WEAPON_SLOT_MISSING');
  const wrongGroup = prepareFixture({ activeWeaponGroup: 1 });
  assert.equal(wrongGroup.ok, false);
  assert.equal(wrongGroup.diagnostics.weapon.reason, 'NO_ACTIVE_WEAPON');
  const invalidGroup = prepareFixture({ activeWeaponGroup: 9 });
  assert.equal(invalidGroup.ok, false);
  assert.equal(invalidGroup.diagnostics.weapon.reason, 'INVALID_ACTIVE_WEAPON_GROUP');

  const zeroSkillPrepared = prepareFixture({
    attacker: { weaponSkillId: 0 },
    target: { blurPoints: 10 },
  });
  assert.equal(zeroSkillPrepared.ok, true);
  assert.equal(zeroSkillPrepared.weaponSkillId, 0);
  assert.equal(zeroSkillPrepared.diagnostics.weapon.explicitWeaponSkillId, true);
  const zeroSkillOutcome = resolvePreparedSkillCast(zeroSkillPrepared, {
    ones: [],
  });
  assert.equal(zeroSkillOutcome.stage, 'weapon_skill');
  assert.equal(zeroSkillOutcome.code, 'E84_WEAPON_SKILL_ZERO');
  assert.equal(zeroSkillOutcome.reason, 1);
  assert.equal(zeroSkillOutcome.numberConsumed, 0);
  assert.equal(zeroSkillOutcome.blur, null);
});

test('E99 防御链按 blur、miss、protect、external crit、raw roll 顺序消费', () => {
  const prepared = prepareFixture({
    target: { blurPoints: 10, parryHitType: 0 },
  });
  let externalCalls = 0;
  const full = resolvePreparedSkillCast(prepared, {
    ones: [100, 100, 100, 50],
    random: () => {
      externalCalls += 1;
      return 0;
    },
    balanceOverride: 100,
  });
  assert.equal(full.ok, true);
  assert.equal(full.stage, 'hit');
  assert.equal(full.hit, true);
  assert.equal(full.reason, 0x0f);
  assert.equal(full.critical, true);
  assert.equal(full.criticalRoll, 1);
  assert.equal(full.criticalThreshold, 5);
  assert.equal(full.blur.roll, 100);
  assert.equal(full.blur.threshold, 10);
  assert.equal(full.miss.roll, 100);
  assert.equal(full.miss.missed, false);
  assert.deepEqual(full.protect.rolls, [100]);
  assert.equal(full.damageRoll, 50);
  assert.equal(full.rawDamage, 130);
  assert.equal(full.evaluatedDamage, 259);
  assert.equal(full.damage, 259);
  assert.equal(full.reason, 15);
  assert.equal(full.number1_100Consumed, 4);
  assert.equal(full.externalNumberConsumed, 1);
  assert.equal(full.numberConsumed, 5);
  assert.equal(full.onesConsumed, 4);
  assert.equal(externalCalls, 1);
  assert.deepEqual(full.diagnostics.randomOrder, [
    'blur(number1_100)',
    'miss(number1_100)',
    'protect(number1_100)',
    'critical(number external)',
    'direct_raw(number1_100)',
  ]);

  const blurred = resolvePreparedSkillCast(prepared, {
    ones: [1],
  });
  assert.equal(blurred.stage, 'blur');
  assert.equal(blurred.code, 'E84_BLUR');
  assert.equal(blurred.reason, 5);
  assert.equal(blurred.numberConsumed, 1);
  assert.equal(blurred.externalNumberConsumed, 0);

  const missPrepared = prepareFixture();
  const missed = resolvePreparedSkillCast(missPrepared, {
    ones: [1],
  });
  assert.equal(missed.stage, 'miss');
  assert.equal(missed.code, 'ATTACK_MISSED');
  assert.equal(missed.reason, 1);
  assert.equal(missed.miss.roll, 1);
  assert.equal(missed.numberConsumed, 1);

  const evade = resolvePreparedSkillCast(
    prepareFixture({ target: { evadeSkillLevel: 30 } }),
    { ones: [100, 1] },
  );
  assert.equal(evade.stage, 'protect');
  assert.equal(evade.code, 'E84_EVADE');
  assert.equal(evade.reason, 3);
  assert.deepEqual(evade.protect.rolls, [1]);
  assert.equal(evade.numberConsumed, 2);
  const parry = resolvePreparedSkillCast(
    prepareFixture({
      target: { parrySkillLevel: 30, parryHitType: 2 },
    }),
    { ones: [100, 1] },
  );
  assert.equal(parry.stage, 'protect');
  assert.equal(parry.code, 'E84_PARRY');
  assert.equal(parry.reason, 2);
  const block = resolvePreparedSkillCast(
    prepareFixture({
      target: { blockSkillLevel: 30, blockHitType: 10 },
    }),
    { ones: [100, 100, 1] },
  );
  assert.equal(block.stage, 'protect');
  assert.equal(block.code, 'E84_BLOCK');
  assert.equal(block.reason, 4);
  assert.deepEqual(block.protect.rolls, [100, 1]);

  const flaggedPrepared = prepareFixture({
    target: { flags: 0x3000, blurPoints: 10, evadeSkillLevel: 30 },
  });
  const flagged = resolvePreparedSkillCast(flaggedPrepared, {
    ones: [100, 100],
    criticalRoll: 50,
    artDamageRoll: 50,
    balanceOverride: 100,
  });
  assert.equal(flagged.stage, 'hit');
  assert.equal(flagged.blur, null);
  assert.equal(flagged.protect, null);
  assert.equal(flagged.numberConsumed, 1);
  assert.equal(flagged.damage, 129);

  assert.throws(
    () => resolvePreparedSkillCast(
      prepareFixture({ target: { evadeSkillLevel: 31 } }),
      { ones: [100, 100] },
    ),
    /超出已装载表范围 0\.\.32/,
  );
});

test('E99 零伤害、攻城倍率、HP 上限与暴击 reason 边界', () => {
  const base = prepareFixture();
  const noncritical = resolvePreparedSkillCast(base, {
    ones: [100, 100],
    criticalRoll: 50,
    artDamageRoll: 50,
    balanceOverride: 100,
  });
  assert.equal(noncritical.hit, true);
  assert.equal(noncritical.critical, false);
  assert.equal(noncritical.reason, 0);
  assert.equal(noncritical.damage, 129);

  const zero = resolvePreparedSkillCast(base, {
    ones: [100, 100],
    criticalRoll: 1,
    artDamageRoll: 50,
    balanceOverride: 0,
  });
  assert.equal(zero.stage, 'damage');
  assert.equal(zero.code, 'E84_DAMAGE_REDUCED_TO_ZERO');
  assert.equal(zero.hit, false);
  assert.equal(zero.critical, true);
  assert.equal(zero.reason, 1);
  assert.equal(zero.evaluatedDamage, 0);
  assert.equal(zero.damage, 0);
  assert.equal(zero.targetHpAfter, 5000);
  assert.equal(zero.numberConsumed, 2);

  const siege = resolvePreparedSkillCast(base, {
    ones: [100, 100],
    criticalRoll: 50,
    artDamageRoll: 50,
    balanceOverride: 100,
    attackableObjectResult: 1,
  });
  assert.equal(siege.siegeMultiplier, 0.05);
  assert.equal(siege.evaluatedDamage, 129);
  assert.equal(siege.rolledDamage, 6);
  assert.equal(siege.damage, 6);
  const siegeObject = resolvePreparedSkillCast(
    prepareFixture({ attacker: { siegeFlagE8d: 1 } }),
    {
      ones: [100, 100],
      criticalRoll: 50,
      artDamageRoll: 50,
      balanceOverride: 100,
      attackableObjectResult: 2,
    },
  );
  assert.equal(siegeObject.siegeMultiplier, 0.25);
  assert.equal(siegeObject.rolledDamage, 32);
  assert.equal(siegeObject.damage, 32);

  const capped = resolvePreparedSkillCast(
    prepareFixture({ target: { hp: 10.9, maxHp: 5000 } }),
    {
      ones: [100, 100],
      criticalRoll: 50,
      artDamageRoll: 50,
      balanceOverride: 100,
    },
  );
  assert.equal(capped.targetHpBefore, 10.9);
  assert.equal(capped.rolledDamage, 129);
  assert.equal(capped.damage, 10);
  assert.equal(capped.targetHpAfter, 0.9000000000000004);
  assert.equal(capped.defeated, false);
  const killed = resolvePreparedSkillCast(
    prepareFixture({ target: { hp: 10, maxHp: 5000 } }),
    {
      ones: [100, 100],
      criticalRoll: 50,
      artDamageRoll: 50,
      balanceOverride: 100,
    },
  );
  assert.equal(killed.damage, 10);
  assert.equal(killed.targetHpAfter, 0);
  assert.equal(killed.defeated, true);
});
