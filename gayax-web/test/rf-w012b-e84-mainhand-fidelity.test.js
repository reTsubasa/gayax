import test from 'node:test';
import assert from 'node:assert/strict';

import {
  E84_DEFECT_MODE_FIXED,
  E84_DEFECT_MODE_ORIGINAL,
  E84_NUMBER_MODULUS,
  GAMEPLAY_RULES,
  createE84Number1To100Stream,
  e84NumberRoll,
  getE84AttackVsTableValue,
  getE84ProbabilityTableValue,
  getE84SkillBonusColumnValue,
  getE84StatBonusColumnValue,
  resolveBasicAttack,
  resolveE84AttackerMiss,
  resolveE84DefenderBlur,
  resolveE84DefenderProtectBlock,
  resolveE84DefenderProtectEvade,
  resolveE84DefenderProtectParry,
  resolveE84DefenderProtectVsAttacker,
  resolveE84FinalMeleeDamage,
  resolveE84PrimaryMeleeAttack,
  resolveE84PvxBalance,
  resolveE84SiegeAdjust,
  resolveE84SpawnAdjustDamage,
  resolveE84SpawnDirection,
  resolveE84StrengthRowIndex,
} from '../src/gameplay-engine.js';
import {
  E84_MAINHAND_TABLE_IDENTITIES,
  E84_MAINHAND_TABLES,
  E84_RANDOM_1_TO_100_TABLE,
} from '../src/e84-combat-table-data.js';

const BASE_ATTACKER = Object.freeze({
  kind: 2,
  class: 1,
  level: 1,
  stat58: 1,
  stat4c: 1,
  missAdjust: 0,
  missExtra: 0,
  modeRaw: 0,
  critAdjust: 0,
  x: 0,
  z: 1,
});

const BASE_DEFENDER = Object.freeze({
  kind: 4,
  class: 1,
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
  heading: 0,
  armor: 0,
  extraMitigation: 0,
  x: 0,
  z: 0,
});

function createPrimaryFixture({
  attacker = {},
  defender = {},
  weaponSkillId = 1,
  critRoll = 50,
  rawDamageRoll = 500,
  ones = [2, 6],
  defectMode = E84_DEFECT_MODE_ORIGINAL,
} = {}) {
  return resolveE84PrimaryMeleeAttack({
    attacker: {
      ...BASE_ATTACKER,
      critRateE80: -5,
      rawMin: 500,
      rawMax: 500,
      currentWeaponSkillLevel: 0,
      siegeFlagE8d: 0,
      ...attacker,
    },
    defender: {
      ...BASE_DEFENDER,
      class: 3,
      ...defender,
    },
    weaponSkillId,
    critRoll,
    rawDamageRoll,
    ones,
    defectMode,
  });
}

test('E84 主手表归档身份与随机表周期完整', () => {
  assert.deepEqual(Object.keys(E84_MAINHAND_TABLE_IDENTITIES), [
    'random_1_100',
    'attack_vs_miss',
    'attack_vs_evade',
    'attack_vs_parry',
    'attack_vs_block',
    'miss_prob',
    'evade_prob',
    'parry_prob',
    'block_prob',
    'strength',
    'strength_mod',
    'war_balance_mod',
  ]);
  for (const [name, identity] of Object.entries(E84_MAINHAND_TABLE_IDENTITIES)) {
    assert.equal(E84_MAINHAND_TABLES[name].length, identity.rows);
    assert.ok(E84_MAINHAND_TABLES[name].every((row) => row.length === identity.columns));
    assert.match(identity.sha256, /^[0-9a-f]{64}$/);
  }
  assert.equal(E84_MAINHAND_TABLE_IDENTITIES.random_1_100.byteLength, 6824);
  assert.equal(E84_RANDOM_1_TO_100_TABLE.length, 1000);
  assert.deepEqual(E84_RANDOM_1_TO_100_TABLE.slice(0, 30), [
    39, 62, 74, 5, 99, 22, 83, 69, 45, 2, 14, 35, 42, 27, 65,
    95, 80, 54, 18, 93, 33, 71, 83, 49, 21, 65, 7, 82, 31, 30,
  ]);
  assert.deepEqual(E84_RANDOM_1_TO_100_TABLE.slice(-10), [
    13, 2, 44, 33, 1, 97, 43, 86, 12, 33,
  ]);
  const frequencies = Array(101).fill(0);
  for (const value of E84_RANDOM_1_TO_100_TABLE) frequencies[value] += 1;
  assert.ok(frequencies.slice(1).every((count) => count === 10));

  const stream = createE84Number1To100Stream();
  assert.equal(stream.peek(), 39);
  for (const expected of E84_RANDOM_1_TO_100_TABLE) {
    assert.equal(stream.next(), expected);
  }
  assert.equal(stream.cursor, 0);
  assert.equal(stream.consumed, 1000);
  assert.equal(stream.next(), 39);
  assert.equal(createE84Number1To100Stream({ cursor: 990 }).peek(), 13);
  assert.equal(createE84Number1To100Stream({ cursor: 999 }).peek(), 33);
  assert.equal(createE84Number1To100Stream({ cursor: -1 }).peek(), 33);
  assert.equal(stream.reset(3).next(), 5);
  assert.equal(stream.reset(30).next(), 64);
  assert.throws(
    () => createE84Number1To100Stream({ cursor: Number.POSITIVE_INFINITY }),
    /游标必须是有限数值/,
  );
  assert.throws(() => stream.reset(Number.NaN), /游标必须是有限数值/);
});

test('E84 表查询遵守等级夹取与未装载行显式拒绝', () => {
  assert.equal(getE84AttackVsTableValue('attack_vs_miss', 2, 0), 95);
  assert.equal(getE84AttackVsTableValue('attack_vs_miss', 2, 999), 100);
  assert.equal(getE84AttackVsTableValue('attack_vs_miss', 32, 999), 102);
  assert.equal(getE84AttackVsTableValue('attack_vs_evade', 2, 999), 121);
  assert.equal(getE84ProbabilityTableValue('miss_prob', 0, 0), 100);
  assert.equal(getE84ProbabilityTableValue('miss_prob', 7, 999), 106);

  assert.equal(getE84StatBonusColumnValue(12, 0), 94);
  assert.equal(getE84StatBonusColumnValue(12, 1), 94);
  assert.equal(getE84StatBonusColumnValue(12, 255), 114);
  assert.equal(getE84StatBonusColumnValue(12, 999), 114);
  assert.equal(getE84StatBonusColumnValue(6, 1), 88);
  assert.equal(getE84StatBonusColumnValue(7, 1), 91);
  assert.equal(getE84StatBonusColumnValue(14, 1), 77);
  assert.equal(getE84StatBonusColumnValue(15, 1), 88);
  assert.equal(getE84StatBonusColumnValue(24, 1), 83);
  assert.equal(getE84StatBonusColumnValue(25, 1), 81);
  assert.equal(getE84StatBonusColumnValue(31, 1), 92);
  assert.equal(getE84SkillBonusColumnValue(4, 2), 104);
  assert.equal(getE84SkillBonusColumnValue(5, 2), 104);
  assert.equal(getE84SkillBonusColumnValue(3, 2), 107);
  assert.equal(getE84SkillBonusColumnValue(9, 2), 102);
  assert.equal(getE84SkillBonusColumnValue(10, 2), 102);
  assert.equal(getE84SkillBonusColumnValue(8, 2), 102);
  assert.equal(getE84SkillBonusColumnValue(4, 32), 182);
  assert.equal(getE84SkillBonusColumnValue(4, -5), 0);

  assert.throws(
    () => getE84AttackVsTableValue('attack_vs_miss', 33, 1),
    /技能列越界/,
  );
  assert.throws(
    () => getE84ProbabilityTableValue('miss_prob', 8, 1),
    /职业列越界/,
  );
  assert.throws(
    () => getE84StatBonusColumnValue(32, 1),
    /列越界/,
  );
  assert.throws(
    () => getE84SkillBonusColumnValue(4, 33),
    /超出已装载表范围 0\.\.32/,
  );
  assert.throws(
    () => getE84SkillBonusColumnValue(4, 999),
    /超出已装载表范围 0\.\.32/,
  );
});

test('E84 strength 区间与 PVX 平衡覆盖 PC/NPC 及阵营分支', () => {
  assert.equal(resolveE84StrengthRowIndex(1, 1), 1);
  assert.equal(resolveE84StrengthRowIndex(10, 1), 0);
  assert.equal(resolveE84StrengthRowIndex(10, 25), 2);
  assert.equal(resolveE84StrengthRowIndex(10, 26), 3);
  assert.equal(resolveE84StrengthRowIndex(1, 0), 1);
  assert.equal(resolveE84StrengthRowIndex(1, 999), 3);

  assert.equal(resolveE84PvxBalance(
    { kind: 2, level: 1 },
    { kind: 4, level: 1 },
    0,
  ), 115);
  assert.equal(resolveE84PvxBalance(
    { kind: 2, level: 1 },
    { kind: 4, level: 1 },
    1,
  ), 110);
  assert.equal(resolveE84PvxBalance(
    { kind: 2, level: 10 },
    { kind: 4, level: 25 },
    2,
  ), 75);
  assert.equal(resolveE84PvxBalance(
    { kind: 2, level: 10, factionGroup: 1 },
    { kind: 2, level: 10 },
    2,
  ), 75);
  assert.equal(resolveE84PvxBalance(
    { kind: 2, level: 10 },
    { kind: 2, level: 10 },
    2,
  ), 0);
  assert.equal(resolveE84PvxBalance(null, { kind: 4 }, 2), 0);
  assert.equal(resolveE84PvxBalance(
    { kind: 4 },
    { kind: 2 },
    2,
  ), 100);
});

test('E84 number 与 number1_100 保持独立算法和边界', () => {
  assert.equal(E84_NUMBER_MODULUS, 2_147_483_648);
  assert.equal(e84NumberRoll(1, 100, 0), 1);
  assert.equal(e84NumberRoll(1, 100, 2_147_483_647), 100);
  assert.equal(e84NumberRoll(1, 100, 1_221_918_196), 57);
  assert.equal(e84NumberRoll(100, 1, 1_221_918_196), 57);
  assert.equal(e84NumberRoll(1, 10, 1_073_741_824), 6);
  assert.equal(e84NumberRoll(500, 500, 0), 500);
  assert.equal(e84NumberRoll(7, 7, 2_147_483_647), 7);
  assert.equal(e84NumberRoll(-10, -7, 1_073_741_824), -8);
});

test('E84 final_melee_damage 与 siege 使用原版截断', () => {
  const attacker = {
    ...BASE_ATTACKER,
    critAdjust: 0,
  };
  const defender = {
    ...BASE_DEFENDER,
    armor: 0,
    extraMitigation: 0,
  };
  assert.equal(resolveE84FinalMeleeDamage(attacker, defender, 500, false), 499);
  assert.equal(resolveE84FinalMeleeDamage(attacker, defender, 500, true), 999);
  assert.equal(resolveE84FinalMeleeDamage(
    { ...attacker, critAdjust: 50 },
    defender,
    500,
    true,
  ), 1249);
  assert.equal(resolveE84FinalMeleeDamage(
    attacker,
    { ...defender, extraMitigation: 100 },
    500,
    false,
  ), 249);
  assert.equal(resolveE84FinalMeleeDamage(
    attacker,
    { ...defender, extraMitigation: -150 },
    500,
    false,
  ), 49_999);
  assert.equal(resolveE84FinalMeleeDamage(
    { ...attacker, level: 10 },
    { ...defender, level: 25 },
    400,
    false,
  ), 299);
  assert.equal(resolveE84FinalMeleeDamage(
    { ...attacker, level: 10, critAdjust: 50 },
    { ...defender, level: 25 },
    400,
    true,
  ), 749);
  assert.equal(resolveE84FinalMeleeDamage(
    attacker,
    { ...defender, armor: 1000 },
    1000,
    false,
  ), 276);

  assert.equal(resolveE84SiegeAdjust(null, 1, 2), 1);
  assert.equal(resolveE84SiegeAdjust({ siegeFlagE8d: 0 }, 1, 2), 0.1);
  assert.equal(resolveE84SiegeAdjust({ siegeFlagE8d: 0 }, 1, 1), 0.05);
  assert.equal(resolveE84SiegeAdjust({ siegeFlagE8d: 0 }, 1, 0), 1);
  assert.equal(resolveE84SiegeAdjust({ siegeFlagE8d: 0 }, 2, 2), 1);
  assert.equal(resolveE84SiegeAdjust({ siegeFlagE8d: 1 }, 2, 2), 0.25);
  assert.equal(resolveE84SiegeAdjust({ siegeFlagE8d: 1 }, 1, 2), 1);
});

test('E84 八方向与方向窗口严格边界正确', () => {
  const defender = { x: 0, z: 0 };
  const directions = [
    [{ x: 0, z: 1 }, 0],
    [{ x: 1, z: 1 }, 32],
    [{ x: 1, z: 0 }, 64],
    [{ x: 1, z: -1 }, 96],
    [{ x: 0, z: -1 }, 128],
    [{ x: -1, z: -1 }, 161],
    [{ x: -1, z: 0 }, 193],
    [{ x: -1, z: 1 }, 225],
  ];
  for (const [attacker, expected] of directions) {
    assert.equal(resolveE84SpawnDirection(defender, attacker), expected);
  }

  const attacker = { ...BASE_ATTACKER, x: 0, z: 1 };
  const parryOutside = resolveE84DefenderProtectVsAttacker(
    attacker,
    {
      ...BASE_DEFENDER,
      class: 3,
      heading: 32,
      parryHitType: 2,
      blockHitType: 0,
    },
    0,
    0,
    () => 1,
  );
  assert.deepEqual(
    [parryOutside.code, parryOutside.rolls, parryOutside.difference],
    [3, [1], 32],
  );
  const parryInside = resolveE84DefenderProtectVsAttacker(
    attacker,
    {
      ...BASE_DEFENDER,
      class: 3,
      heading: 31,
      parryHitType: 2,
      blockHitType: 0,
    },
    0,
    0,
    () => 1,
  );
  assert.deepEqual([parryInside.code, parryInside.rolls], [2, [1]]);

  const blockOutside = resolveE84DefenderProtectVsAttacker(
    attacker,
    {
      ...BASE_DEFENDER,
      class: 3,
      heading: 64,
      blockHitType: 10,
    },
    0,
    0,
    (() => {
      const values = [6, 1];
      return () => values.shift();
    })(),
  );
  assert.deepEqual([blockOutside.code, blockOutside.rolls], [0, [6]]);
  const blockInside = resolveE84DefenderProtectVsAttacker(
    attacker,
    {
      ...BASE_DEFENDER,
      class: 3,
      heading: 63,
      blockHitType: 10,
    },
    0,
    0,
    (() => {
      const values = [6, 1];
      return () => values.shift();
    })(),
  );
  assert.deepEqual([blockInside.code, blockInside.rolls], [4, [6, 1]]);

  const wrapped = resolveE84DefenderProtectVsAttacker(
    attacker,
    {
      ...BASE_DEFENDER,
      class: 3,
      heading: 200,
      blockHitType: 10,
    },
    0,
    0,
    (() => {
      const values = [99, 1];
      return () => values.shift();
    })(),
  );
  assert.deepEqual(
    [wrapped.direction, wrapped.difference, wrapped.code, wrapped.rolls],
    [256, -56, 4, [99, 1]],
  );
});

test('E84 miss 与 blur 阈值使用 roll <= threshold', () => {
  const base = resolveE84AttackerMiss(
    BASE_ATTACKER,
    BASE_DEFENDER,
    0,
    0,
    1,
  );
  assert.deepEqual([base.threshold, base.missed], [1, true]);
  assert.equal(resolveE84AttackerMiss(
    BASE_ATTACKER,
    BASE_DEFENDER,
    0,
    0,
    2,
  ).missed, false);
  const additive = resolveE84AttackerMiss(
    BASE_ATTACKER,
    { ...BASE_DEFENDER, addMissTerm: 100 },
    0,
    0,
    46,
  );
  assert.deepEqual([additive.threshold, additive.missed], [46, true]);
  assert.equal(resolveE84AttackerMiss(
    BASE_ATTACKER,
    { ...BASE_DEFENDER, addMissTerm: 100 },
    0,
    0,
    47,
  ).missed, false);
  const zeroDenominator = resolveE84AttackerMiss(
    BASE_ATTACKER,
    BASE_DEFENDER,
    0,
    0,
    100,
    {
      tables: {
        ...E84_MAINHAND_TABLES,
        miss_prob: [Array(8).fill(0)],
      },
    },
  );
  assert.deepEqual(
    [zeroDenominator.threshold, zeroDenominator.missed],
    [1, false],
  );

  assert.deepEqual(resolveE84DefenderBlur(
    BASE_ATTACKER,
    BASE_DEFENDER,
    1,
  ), { threshold: null, roll: null, code: 0, consumed: 0 });
  const blurHit = resolveE84DefenderBlur(
    BASE_ATTACKER,
    { ...BASE_DEFENDER, blurPoints: 50 },
    54,
  );
  assert.deepEqual(
    [blurHit.balance, blurHit.threshold, blurHit.roll, blurHit.code, blurHit.consumed],
    [110, 54, 54, 5, 1],
  );
  assert.equal(resolveE84DefenderBlur(
    BASE_ATTACKER,
    { ...BASE_DEFENDER, blurPoints: 50 },
    55,
  ).code, 0);
  assert.equal(resolveE84DefenderBlur(
    BASE_ATTACKER,
    { ...BASE_DEFENDER, blurPoints: 1000 },
    99,
  ).threshold, 99);
});

test('E84 parry 双持固定消费两次并保留 PC/NPC 技能加成', () => {
  const npcParry = resolveE84DefenderProtectParry(
    BASE_ATTACKER,
    BASE_DEFENDER,
    0,
    0,
    () => 1,
  );
  assert.deepEqual([npcParry.threshold, npcParry.code], [1, 2]);

  const pcDefender = {
    ...BASE_DEFENDER,
    kind: 2,
    level: 100,
    stat58: 100,
    blockHitType: 3,
  };
  const secondSuccess = resolveE84DefenderProtectParry(
    BASE_ATTACKER,
    pcDefender,
    0,
    0,
    (() => {
      const values = [15, 14];
      return () => values.shift();
    })(),
  );
  assert.deepEqual(
    [secondSuccess.skillBonus, secondSuccess.threshold, secondSuccess.rolls, secondSuccess.code],
    [104, 14, [15, 14], 2],
  );
  const firstSuccessStillConsumesSecond = resolveE84DefenderProtectParry(
    BASE_ATTACKER,
    pcDefender,
    0,
    0,
    (() => {
      const values = [1, 50, 99];
      return () => values.shift();
    })(),
  );
  assert.deepEqual(
    [
      firstSuccessStillConsumesSecond.rolls,
      firstSuccessStillConsumesSecond.code,
    ],
    [[1, 50], 2],
  );
  const stringMode = resolveE84DefenderProtectParry(
    { ...BASE_ATTACKER, modeRaw: '1' },
    pcDefender,
    0,
    0,
    () => 99,
  );
  const numericMode = resolveE84DefenderProtectParry(
    { ...BASE_ATTACKER, modeRaw: 1 },
    pcDefender,
    0,
    0,
    () => 99,
  );
  assert.deepEqual([stringMode.base, numericMode.base], [0, 5]);
});

test('E84 evade 默认保留 parry 表缺陷，显式修复才读取 evade 表', () => {
  const attacker = {
    ...BASE_ATTACKER,
    level: 200,
    stat58: 100,
  };
  const defender = {
    ...BASE_DEFENDER,
    class: 3,
    level: 200,
    stat58: 255,
  };
  const original = resolveE84DefenderProtectEvade(
    attacker,
    defender,
    0,
    0,
    22,
  );
  assert.deepEqual(
    [
      original.attackTable,
      original.attackTableName,
      original.threshold,
      original.code,
      original.defectMode,
    ],
    [116, 'attack_vs_parry', 22, 3, E84_DEFECT_MODE_ORIGINAL],
  );

  const fixedHit = resolveE84DefenderProtectEvade(
    attacker,
    defender,
    0,
    0,
    19,
    { defectMode: E84_DEFECT_MODE_FIXED },
  );
  assert.deepEqual(
    [
      fixedHit.attackTable,
      fixedHit.attackTableName,
      fixedHit.threshold,
      fixedHit.roll,
      fixedHit.code,
      fixedHit.defectMode,
    ],
    [121, 'attack_vs_evade', 19, 19, 3, E84_DEFECT_MODE_FIXED],
  );
  assert.equal(resolveE84DefenderProtectEvade(
    attacker,
    defender,
    0,
    0,
    22,
    { defectMode: E84_DEFECT_MODE_FIXED },
  ).code, 0);
});

test('E84 block 阈值与 protect 固定优先级闭合', () => {
  const baseBlock = resolveE84DefenderProtectBlock(
    BASE_ATTACKER,
    BASE_DEFENDER,
    0,
    0,
    5,
  );
  assert.deepEqual([baseBlock.threshold, baseBlock.code], [5, 4]);
  const highBlock = resolveE84DefenderProtectBlock(
    BASE_ATTACKER,
    { ...BASE_DEFENDER, level: 100, stat58: 100 },
    0,
    0,
    30,
  );
  assert.deepEqual([highBlock.threshold, highBlock.code], [30, 4]);
  assert.equal(resolveE84DefenderProtectBlock(
    BASE_ATTACKER,
    { ...BASE_DEFENDER, level: 100, stat58: 100 },
    0,
    0,
    31,
  ).code, 0);

  const defender = {
    ...BASE_DEFENDER,
    class: 3,
    heading: 0,
    parryHitType: 2,
    blockHitType: 10,
  };
  const parryFirst = resolveE84DefenderProtectVsAttacker(
    BASE_ATTACKER,
    defender,
    0,
    0,
    (() => {
      const values = [1, 99, 99];
      return () => values.shift();
    })(),
  );
  assert.deepEqual(
    [parryFirst.code, parryFirst.rolls, parryFirst.defectMode],
    [2, [1], E84_DEFECT_MODE_ORIGINAL],
  );

  const evadeBeforeBlock = resolveE84DefenderProtectVsAttacker(
    BASE_ATTACKER,
    { ...defender, heading: 40, parryHitType: 0 },
    0,
    0,
    (() => {
      const values = [6, 1];
      return () => values.shift();
    })(),
  );
  assert.deepEqual(
    [
      evadeBeforeBlock.code,
      evadeBeforeBlock.rolls,
      evadeBeforeBlock.defectMode,
    ],
    [4, [6, 1], E84_DEFECT_MODE_ORIGINAL],
  );
  assert.equal(evadeBeforeBlock.detail.threshold, 5);

  const stringBlockType = resolveE84DefenderProtectVsAttacker(
    BASE_ATTACKER,
    {
      ...defender,
      heading: 40,
      parryHitType: 0,
      blockHitType: '10',
    },
    0,
    0,
    (() => {
      const values = [6, 1];
      return () => values.shift();
    })(),
  );
  assert.deepEqual(
    [stringBlockType.code, stringBlockType.rolls, stringBlockType.defectMode],
    [0, [6], E84_DEFECT_MODE_ORIGINAL],
  );
});

test('E84 primary_melee_attack 顺序、reason 与随机消费精确', () => {
  const hit = createPrimaryFixture();
  assert.deepEqual(
    [hit.stage, hit.damage, hit.reason, hit.numberConsumed, hit.onesConsumed],
    ['hit', 499, 0, 2, 2],
  );
  assert.equal(hit.defectMode, E84_DEFECT_MODE_ORIGINAL);

  const critAtBoundary = createPrimaryFixture({
    attacker: { critRateE80: 0 },
    critRoll: 5,
  });
  assert.deepEqual(
    [critAtBoundary.damage, critAtBoundary.reason, critAtBoundary.critical],
    [999, 0x0f, true],
  );
  const nonCritAtSix = createPrimaryFixture({
    attacker: { critRateE80: 0 },
    critRoll: 6,
  });
  assert.deepEqual(
    [nonCritAtSix.damage, nonCritAtSix.reason, nonCritAtSix.critical],
    [499, 0, false],
  );

  const zeroDamage = createPrimaryFixture({
    attacker: { rawMin: 0, rawMax: 0 },
    critRoll: 1,
    rawDamageRoll: 0,
    ones: [1],
  });
  assert.deepEqual(
    [zeroDamage.stage, zeroDamage.reason, zeroDamage.onesConsumed],
    ['damage', 1, 0],
  );
  const zeroWeapon = createPrimaryFixture({
    weaponSkillId: 0,
    ones: [1],
  });
  assert.deepEqual(
    [zeroWeapon.stage, zeroWeapon.reason, zeroWeapon.onesConsumed],
    ['weapon_skill', 1, 0],
  );
  const stringZeroWeapon = createPrimaryFixture({
    weaponSkillId: '0',
    ones: [2, 6],
  });
  assert.deepEqual(
    [
      stringZeroWeapon.stage,
      stringZeroWeapon.reason,
      stringZeroWeapon.onesConsumed,
      stringZeroWeapon.damage,
    ],
    ['hit', 0, 2, 499],
  );

  const blur = createPrimaryFixture({
    defender: { blurPoints: 50 },
    ones: [54],
  });
  assert.deepEqual(
    [blur.stage, blur.reason, blur.onesConsumed],
    ['blur', 5, 1],
  );
  const blurThenMiss = createPrimaryFixture({
    defender: { blurPoints: 50 },
    ones: [55, 1, 99],
  });
  assert.deepEqual(
    [blurThenMiss.stage, blurThenMiss.reason, blurThenMiss.onesConsumed],
    ['miss', 1, 2],
  );
  const flagsSkipAll = createPrimaryFixture({
    defender: { blurPoints: 50, flags: 0x1000 },
    ones: [2],
  });
  assert.deepEqual(
    [flagsSkipAll.stage, flagsSkipAll.damage, flagsSkipAll.onesConsumed],
    ['hit', 499, 1],
  );
  const flagOneKeepsBlur = createPrimaryFixture({
    defender: { blurPoints: 50, flags: 1 },
    ones: [1, 99],
  });
  assert.deepEqual(
    [flagOneKeepsBlur.stage, flagOneKeepsBlur.reason, flagOneKeepsBlur.onesConsumed],
    ['blur', 5, 1],
  );

  const parry = createPrimaryFixture({
    defender: { parryHitType: 2, blockHitType: 10 },
    ones: [2, 1, 99],
  });
  assert.deepEqual([parry.stage, parry.reason, parry.onesConsumed], ['protect', 2, 2]);
  const evade = createPrimaryFixture({
    ones: [2, 2],
  });
  assert.deepEqual([evade.stage, evade.reason, evade.onesConsumed], ['protect', 3, 2]);
  const block = createPrimaryFixture({
    defender: { blockHitType: 10 },
    ones: [2, 6, 1],
  });
  assert.deepEqual([block.stage, block.reason, block.onesConsumed], ['protect', 4, 3]);
});

test('E84 spawn_adjust_damage 默认保留双 [3,0] 缺陷并支持显式修复', () => {
  const original = resolveE84SpawnAdjustDamage(
    { modeRaw: 2, class: 1 },
    () => 100,
  );
  assert.deepEqual(
    [
      original.defectMode,
      original.calls,
      original.min194,
      original.max198,
    ],
    [E84_DEFECT_MODE_ORIGINAL, [[3, 0], [3, 0]], 89, 100],
  );
  const fixed = resolveE84SpawnAdjustDamage(
    { modeRaw: 2, class: 1 },
    (_spawn, slot, wantMax) => (wantMax ? 200 : 100),
    { defectMode: E84_DEFECT_MODE_FIXED },
  );
  assert.deepEqual(
    [fixed.defectMode, fixed.calls, fixed.min194, fixed.max198],
    [E84_DEFECT_MODE_FIXED, [[3, 0], [3, 1]], 100, 200],
  );

  const mode0Offhand = resolveE84SpawnAdjustDamage(
    { modeRaw: 0, class: 3 },
    (_spawn, slot, wantMax) => ({
      '0:0': 60,
      '0:1': 50,
      '1:0': 30,
      '1:1': 50,
    })[`${slot}:${wantMax}`],
  );
  assert.deepEqual(
    [
      mode0Offhand.calls,
      mode0Offhand.min194,
      mode0Offhand.max198,
      mode0Offhand.min1a4,
      mode0Offhand.max1a8,
    ],
    [[[1, 0], [1, 1], [0, 0], [0, 1]], 30, 50, 44, 50],
  );
  const strictMode = resolveE84SpawnAdjustDamage(
    { modeRaw: '2', class: 1 },
    () => {
      throw new Error('严格模式分支不应读取伤害');
    },
  );
  assert.deepEqual(
    [strictMode.calls, strictMode.min194, strictMode.max198],
    [[], 0, 0],
  );
  const strictClass = resolveE84SpawnAdjustDamage(
    { modeRaw: 0, class: '3' },
    (_spawn, slot, wantMax) => ({
      '0:0': 60,
      '0:1': 50,
      '1:0': 30,
      '1:1': 50,
    })[`${slot}:${wantMax}`],
  );
  assert.deepEqual(
    [
      strictClass.calls,
      strictClass.min194,
      strictClass.max198,
      strictClass.min1a4,
      strictClass.max1a8,
    ],
    [[[1, 0], [1, 1]], 30, 50, 0, 0],
  );
});

test('resolveBasicAttack 接入 E84 双随机流且范围前置不消费随机', () => {
  const attacker = {
    ...BASE_ATTACKER,
    id: 10,
    isPlayer: true,
    raceId: 1,
    classId: 1,
    y: 0,
    rawMin: 500,
    rawMax: 500,
    range: 100,
    cooldownMs: 800,
    lastAttackAt: 0,
    weaponSkillId: 1,
  };
  const target = {
    ...BASE_DEFENDER,
    id: 'mob:boundary',
    y: 0,
    hp: 10_000,
    maxHp: 10_000,
    attackable: true,
    hostile: true,
  };
  let onesReads = 0;
  const onesStream = {
    next() {
      onesReads += 1;
      return [2, 6][onesReads - 1];
    },
  };
  let externalReads = 0;
  const random = () => {
    externalReads += 1;
    return 0.5;
  };
  const baseOptions = {
    attacker,
    target,
    now: 1000,
    random,
    combatRandom: { number1_100: onesStream },
    criticalRoll: 50,
  };

  const exact = resolveBasicAttack({
    ...baseOptions,
    target: { ...target, x: 100 },
  });
  assert.equal(exact.ok, true);
  assert.equal(exact.hit, true);
  assert.equal(exact.damage, 499);
  assert.equal(exact.onesConsumed, 2);
  assert.equal(onesReads, 2);
  assert.equal(externalReads, 1);

  onesReads = 0;
  externalReads = 0;
  const outOfRange = resolveBasicAttack({
    ...baseOptions,
    target: { ...target, x: 100.0001 },
  });
  assert.equal(outOfRange.code, 'OUT_OF_RANGE');
  assert.equal(onesReads, 0);
  assert.equal(externalReads, 0);
  const cooldown = resolveBasicAttack({
    ...baseOptions,
    attacker: { ...attacker, lastAttackAt: 900 },
    target: { ...target, x: 100 },
    now: 1000,
  });
  assert.equal(cooldown.code, 'ON_COOLDOWN');
  assert.equal(onesReads, 0);
  assert.equal(externalReads, 0);

  let numberReads = 0;
  const sharedRandom = () => {
    numberReads += 1;
    return 0.5;
  };
  const defaultAttacker = {
    ...attacker,
    lastAttackAt: null,
    range: 100,
  };
  const closeTarget = { ...target, x: 100 };
  const first = resolveBasicAttack({
    attacker: defaultAttacker,
    target: closeTarget,
    now: 1000,
    random: sharedRandom,
  });
  const second = resolveBasicAttack({
    attacker: defaultAttacker,
    target: closeTarget,
    now: 2000,
    random: sharedRandom,
  });
  assert.deepEqual(
    [
      first.e84.critRoll,
      first.e84.miss.roll,
      first.critical,
      second.e84.critRoll,
      second.e84.miss.roll,
      second.critical,
    ],
    [39, 62, false, 5, 99, true],
  );
  assert.equal(numberReads, 2);

  const injected = resolveBasicAttack({
    attacker: defaultAttacker,
    target: closeTarget,
    now: 3000,
    random: () => {
      throw new Error('explicit rawDamageRoll must not consume number');
    },
    random1_100: [5, 6, 7],
    rawDamageRoll: 500,
  });
  assert.equal(injected.critical, true);
  assert.equal(injected.criticalRoll, 5);
  assert.equal(injected.damage, 999);
  assert.equal(injected.defectMode, E84_DEFECT_MODE_ORIGINAL);

  const critRatePriority = resolveBasicAttack({
    attacker: {
      ...defaultAttacker,
      critRateE80: 0,
      criticalChanceMod: 50,
    },
    target: closeTarget,
    now: 4000,
    random: () => 0.5,
    criticalRoll: 6,
    rawDamageRoll: 500,
    ones: [2, 6],
  });
  assert.deepEqual(
    [
      critRatePriority.critical,
      critRatePriority.criticalChanceMod,
      critRatePriority.criticalChancePercent,
      critRatePriority.e84.criticalThreshold,
      critRatePriority.damage,
    ],
    [false, 0, 5, 5, 499],
  );

  const yPlaneProtect = resolveBasicAttack({
    attacker: {
      ...attacker,
      x: 1,
      y: 1,
      z: 1000,
      lastAttackAt: null,
    },
    target: {
      ...target,
      x: 0,
      y: 0,
      z: 0,
      class: 3,
      heading: 32,
      parryHitType: 2,
      blockHitType: 0,
    },
    now: 3000,
    random: () => 0.5,
    criticalRoll: 50,
    rawDamageRoll: 500,
    ones: [2, 1, 99],
  });
  assert.equal(yPlaneProtect.stage, 'protect');
  assert.equal(yPlaneProtect.reason, 2);
  assert.equal(yPlaneProtect.e84.protect.direction, 32);
  assert.equal(yPlaneProtect.e84.protect.difference, 0);
  assert.equal(yPlaneProtect.adapterDiagnostics.legacyYAsZ, true);
});

test('规则诊断明确声明 E84 精确链、缺陷开关和未闭合边界', () => {
  assert.match(GAMEPLAY_RULES.originalEvidence.defenseDamage, /final_melee_damage/);
  assert.match(GAMEPLAY_RULES.originalEvidence.defenseDamage, /adjust_pvx_balance/);
  assert.match(GAMEPLAY_RULES.originalEvidence.meleeCritical, /critRateE80\+5/);
  assert.match(GAMEPLAY_RULES.originalEvidence.e84RandomStreams, /number1_100/);
  assert.match(GAMEPLAY_RULES.originalEvidence.e84RandomStreams, /2147483648/);
  assert.match(GAMEPLAY_RULES.originalEvidence.e84OriginalDefects, /mode=2 double \[3,0\]/);
  assert.match(GAMEPLAY_RULES.temporary.finalMeleeDamageFormula, /E84 trunc/);
  assert.match(GAMEPLAY_RULES.temporary.resistanceFactorFormula, /extraMitigation/);
  assert.match(GAMEPLAY_RULES.temporary.e84MainhandUnclosed, /E109/);
  assert.match(GAMEPLAY_RULES.temporary.e84MainhandUnclosed, /dual-wield/);
});
