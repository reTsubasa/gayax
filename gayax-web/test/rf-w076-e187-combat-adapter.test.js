import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  E187_MINIMUM_DAMAGE_CEILING_F32,
  E187_NPC_DELTA_BYTE_MAP,
  E187_NPC_HAND_DAMAGE_FACTOR_F32,
  E187_NPC_SIGNED16_TRANSFER_MAP,
  E187_NPC_U16_TRANSFER_MAP,
  E187_NPC_WEAPON_DAMAGE_FACTOR_F32,
  E187_NOTIFY_QUEUE_RECORD_STRIDE,
  E187_RANGE_MULTIPLIER_F32,
  E187_SOURCE,
  E187_SPAWN_PIPELINE_ORDER,
  E187_WEAPON_CATEGORY_HITTYPE_MAP,
  buildE187DamageNotifyFrame,
  checkE187NpcItemEquipable,
  clampE187DamageMinimum,
  decodeE187DamageNotifyFrame,
  findE187VacantEquipSlot,
  getE187SpawnPipelineOrder,
  isE187ActiveSlotAllowed,
  lookupE187RandomStatRow,
  resolveE187ActiveWeaponAttackRange,
  resolveE187AdjustedDelay,
  resolveE187AdjustedHittypes,
  resolveE187ArmorAc,
  resolveE187AutoequipNpc,
  resolveE187CraftBonus,
  resolveE187CurrentAc,
  resolveE187EmptySlotHittype,
  resolveE187EquipSpawnRoll,
  resolveE187FeatureAdjustedDamage,
  resolveE187MobSampleDamageCache,
  resolveE187NpcActiveWeaponTransition,
  resolveE187NpcAdjustedEquipment,
  resolveE187NpcDamage,
  resolveE187NpcDelay,
  resolveE187OriginDelay,
  resolveE187SlotHittype,
  resolveE187SpawnAdjustedDamage,
  resolveE187VacantRecordIndex,
  resolveE187WeaponCategoryHittype,
  resolveE187WeaponDamage,
  rollE187Number,
  selectE187FirstCandidate,
  selectE187RandomStats,
} from '../src/e187-combat-adapter.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const matrixPath = path.join(
  repoRoot,
  'gayax-web',
  'output',
  'reverse-e187-npc-equipment-combat-residuals',
  'combat-outcome-matrix.json',
);
const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
const fixtures = matrix.fixtures;
const toInt16 = (value) => {
  const word = Number(value) & 0xffff;
  return word >= 0x8000 ? word - 0x10000 : word;
};

const craftTable = {
  rows: Array.from({ length: 10 }, () => ({
    values: [0, 0, 0, 0, 0, 0, 0],
  })),
};
craftTable.rows[0].values = [0, 0.5, 0, 0, 0, 0, 0];
craftTable.rows[2].values = [1.667, 0, 0, 0, 1.667, 0, 0];
craftTable.rows[9].values = [1.667, 1, 1.667, 1.667, 1.667, 0.667, 0.667];

function buildRandomStatTable() {
  const rows = Array(90).fill(null);
  for (const fixture of Object.values(fixtures.randomLookupFixtures)) {
    if (fixture.supported) {
      rows[fixture.rowIndex] = fixture.row;
    }
  }
  return { rows };
}

test('RF-W076 E187 constants and metadata preserve corrected static values', () => {
  assert.equal(E187_SOURCE, 'E187-static-contract');
  assert.equal(E187_NOTIFY_QUEUE_RECORD_STRIDE, 532);
  assert.equal(E187_RANGE_MULTIPLIER_F32, 20);
  assert.equal(E187_MINIMUM_DAMAGE_CEILING_F32, Math.fround(0.9));
  assert.equal(E187_NPC_WEAPON_DAMAGE_FACTOR_F32, Math.fround(0.02));
  assert.equal(E187_NPC_HAND_DAMAGE_FACTOR_F32, Math.fround(0.01));
  assert.deepEqual(E187_WEAPON_CATEGORY_HITTYPE_MAP, [
    2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 6, 6, 8, 8, 10, 11, 11, 0, 0, 0, 24, 25,
  ]);
  assert.deepEqual(E187_NPC_DELTA_BYTE_MAP, {
    0x4c: 0x74,
    0x4d: 0x84,
    0x4e: 0x80,
    0x4f: 0x78,
    0x50: 0x7c,
    0x51: 0x90,
    0x52: 0x88,
    0x53: 0x94,
    0x54: 0x98,
    0x55: 0x8c,
  });
  assert.deepEqual(E187_NPC_SIGNED16_TRANSFER_MAP, {
    0x56: 0xb64,
    0x58: 0xb68,
    0x5a: 0xb6c,
  });
  assert.deepEqual(E187_NPC_U16_TRANSFER_MAP, {
    0x60: 0xba8,
    0x5e: 0xbb0,
  });
});

test('RF-W076 AV01-AV03 hittype dispatch and active-group writes match E187', () => {
  const expectedCategoryMap = fixtures.hittypeFixtures.categoryMap;
  assert.deepEqual(
    Array.from({ length: 22 }, (_, index) => ({
      categoryRaw: index + 1,
      hittype: resolveE187WeaponCategoryHittype(index + 1),
    })),
    expectedCategoryMap,
  );
  assert.deepEqual(
    {
      zero: resolveE187WeaponCategoryHittype(0),
      twentyThree: resolveE187WeaponCategoryHittype(23),
    },
    fixtures.hittypeFixtures.outOfRange,
  );
  assert.equal(
    resolveE187EmptySlotHittype({ kindRaw: 2, baseHittype: 0 }),
    fixtures.hittypeFixtures.playerEmptyBaseZero,
  );
  assert.equal(
    resolveE187EmptySlotHittype({ kindRaw: 2, baseHittype: 5 }),
    fixtures.hittypeFixtures.playerEmptyBaseNonzero,
  );
  assert.equal(
    resolveE187EmptySlotHittype({ kindRaw: 4, baseHittype: 0 }),
    fixtures.hittypeFixtures.npcEmpty,
  );
  assert.equal(
    resolveE187EmptySlotHittype({ kindRaw: 0x18, baseHittype: 0 }),
    fixtures.hittypeFixtures.npcEmptyTwentyFour,
  );
  assert.equal(
    resolveE187SlotHittype({
      kindRaw: 0x16,
      occupied: true,
      categoryRaw: 4,
    }),
    fixtures.hittypeFixtures.unsupportedKind,
  );

  const actualAdjusted = {
    group0: resolveE187AdjustedHittypes({
      activeWeapon: 0,
      kindRaw: 2,
      baseHittype: 0,
      slots: {
        0: { occupied: true, categoryRaw: 5 },
        1: { occupied: true, categoryRaw: 3 },
      },
    }),
    group0DualEmptyOffhand: resolveE187AdjustedHittypes({
      activeWeapon: 0,
      kindRaw: 4,
      baseHittype: 0,
      slots: {
        1: { occupied: false, categoryRaw: 0 },
      },
    }),
    group1: resolveE187AdjustedHittypes({
      activeWeapon: 1,
      kindRaw: 2,
      slots: {
        2: { occupied: true, categoryRaw: 12 },
      },
    }),
    group2: resolveE187AdjustedHittypes({
      activeWeapon: 2,
      kindRaw: 4,
      slots: {
        3: { occupied: true, categoryRaw: 9 },
        4: { occupied: true, categoryRaw: 11 },
      },
    }),
    invalidPreserves: resolveE187AdjustedHittypes({
      activeWeapon: 10,
      slots: {},
    }),
  };
  assert.deepEqual(actualAdjusted, fixtures.adjustHittypeFixtures);
});

test('RF-W076 AV04 MobSample cache keeps sequential float32 factors', () => {
  const actual = {
    integral: resolveE187MobSampleDamageCache({
      sampleDelay: 50,
      baseDelay: 100,
      sampleMin: 10,
      sampleMax: 20,
      baseMin: 20,
      baseMax: 40,
    }),
    fractionalTruncation: resolveE187MobSampleDamageCache({
      sampleDelay: 25,
      baseDelay: 80,
      sampleMin: 15,
      sampleMax: 19,
      baseMin: 33,
      baseMax: 37,
    }),
  };
  assert.deepEqual(actual, fixtures.mobSampleCacheFixtures);
});

test('RF-W076 AV05-AV07 NPC damage and delay asymmetries match E187', () => {
  const actualNpcDamage = {
    nullRuntime: resolveE187NpcDamage({ runtimePresent: false }),
    emptySlot: resolveE187NpcDamage({
      occupied: false,
      baseMin: 10,
      baseMax: 20,
      level: 5,
      minStatBonus: 100,
      maxStatBonus: 100,
    }),
    weaponAndBase: resolveE187NpcDamage({
      occupied: true,
      categoryRaw: 4,
      baseMin: 10,
      baseMax: 20,
      weaponMin: 100,
      weaponMax: 200,
      level: 5,
      minStatBonus: 100,
      maxStatBonus: 100,
    }),
    categoryBlocked: resolveE187NpcDamage({
      occupied: true,
      categoryRaw: 15,
      baseMin: 10,
      baseMax: 20,
      weaponMin: 100,
      weaponMax: 200,
      level: 5,
    }),
  };
  assert.deepEqual(actualNpcDamage, fixtures.npcDamageFixtures);

  const delayFixtures = fixtures.delayFixtures;
  assert.equal(
    resolveE187OriginDelay({
      kindRaw: 2,
      occupied: false,
      rawSkill: 0,
    }),
    delayFixtures.originPcUnarmedZero,
  );
  assert.equal(
    resolveE187OriginDelay({
      kindRaw: 2,
      occupied: false,
      rawSkill: -1000,
    }),
    delayFixtures.originPcUnarmedNegativeSkill,
  );
  assert.equal(
    resolveE187OriginDelay({
      kindRaw: 2,
      occupied: true,
      categoryRaw: 4,
      delayByte: 37,
    }),
    delayFixtures.originPcWeapon,
  );
  assert.equal(
    resolveE187OriginDelay({
      kindRaw: 2,
      occupied: true,
      categoryRaw: 15,
      delayByte: 37,
    }),
    delayFixtures.originPcBlockedCategory,
  );
  assert.equal(
    resolveE187OriginDelay({
      kindRaw: 4,
      runtimePresent: true,
      npcCacheDelay: 52,
    }),
    delayFixtures.originNpcCache,
  );
  assert.equal(
    resolveE187OriginDelay({
      kindRaw: 4,
      runtimePresent: false,
      npcCacheDelay: 52,
    }),
    delayFixtures.originNpcNullRuntime,
  );
  assert.equal(
    resolveE187OriginDelay({
      kindRaw: 0x16,
      occupied: true,
      delayByte: 37,
    }),
    delayFixtures.originUnsupportedKind,
  );

  assert.equal(
    resolveE187NpcDelay({ emptyDelay: 52 }),
    delayFixtures.npcDelayEmpty,
  );
  assert.equal(
    resolveE187NpcDelay({
      occupied: true,
      categoryRaw: 4,
      delayByte: 37,
    }),
    delayFixtures.npcDelayWeapon,
  );
  assert.equal(
    resolveE187NpcDelay({
      occupied: true,
      categoryRaw: 0,
      delayByte: 37,
    }),
    delayFixtures.npcDelayBlocked,
  );
  assert.throws(
    () => resolveE187NpcDelay({ runtimePresent: false }),
    { message: 'E187_UNCHECKED_NULL:get_npc_delay:npc runtime' },
  );

  assert.deepEqual(
    resolveE187AdjustedDelay({
      activeWeapon: 0,
      modifierA: 10,
      modifierB: 15,
      originBySlot: { 0: 40, 1: 50 },
    }),
    delayFixtures.adjustMode0,
  );
  assert.deepEqual(
    [
      resolveE187AdjustedDelay({
        activeWeapon: 1,
        modifierA: 10,
        modifierB: 15,
        originBySlot: { 2: 70 },
      }),
      resolveE187AdjustedDelay({
        activeWeapon: 2,
        modifierA: 10,
        modifierB: 15,
        originBySlot: { 3: 80 },
      }),
      resolveE187AdjustedDelay({
        activeWeapon: 1,
        modifierA: -200,
        modifierB: 0,
        originBySlot: { 2: 50 },
      }),
      resolveE187AdjustedDelay({
        activeWeapon: 1,
        modifierA: 200,
        modifierB: 0,
        originBySlot: { 2: 50 },
      }),
      resolveE187AdjustedDelay({
        flag: 0x200,
        activeWeapon: 0,
        originBySlot: { 0: 40, 1: 50 },
      }),
      resolveE187AdjustedDelay({
        activeWeapon: 10,
        originBySlot: { 0: 40, 1: 50 },
      }),
    ],
    [
      delayFixtures.adjustMode1,
      delayFixtures.adjustMode2,
      delayFixtures.adjustNegativeClamp,
      delayFixtures.adjustPositiveClamp,
      delayFixtures.adjustSkip,
      delayFixtures.adjustInvalidMode,
    ],
  );
});

test('RF-W076 AV08 active range ignores group2 slot4 and rejects kind 0x18', () => {
  const rangeRecords = [
    { itemId: 101, rangeU16: 1 },
    { itemId: 102, rangeU16: 2 },
    { itemId: 103, rangeU16: 3 },
    { itemId: 104, rangeU16: 4 },
    { itemId: 105, rangeU16: 9 },
  ];
  const rangeItems = {
    101: { rangeU16: 1 },
    102: { rangeU16: 2 },
    103: { rangeU16: 3 },
    104: { rangeU16: 4 },
    105: { rangeU16: 9 },
  };
  const actual = {
    pcGroup0Max: resolveE187ActiveWeaponAttackRange({
      spawnKindRaw: 2,
      activeWeapon: 0,
      slotWords: [1, 2],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    pcGroup1: resolveE187ActiveWeaponAttackRange({
      spawnKindRaw: 2,
      activeWeapon: 1,
      slotWords: [0, 0, 3],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    pcGroup2Slot3Only: resolveE187ActiveWeaponAttackRange({
      spawnKindRaw: 2,
      activeWeapon: 2,
      slotWords: [0, 0, 0, 4, 5],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    npcGroup2Slot3Only: resolveE187ActiveWeaponAttackRange({
      spawnKindRaw: 4,
      activeWeapon: 2,
      slotWords: [0, 0, 0, 2, 5],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    modeTwentyFourRejected: resolveE187ActiveWeaponAttackRange({
      spawnKindRaw: 0x18,
      activeWeapon: 0,
      slotWords: [1, 2],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    emptyGroupReturnsZero: resolveE187ActiveWeaponAttackRange({
      spawnKindRaw: 2,
      activeWeapon: 1,
      slotWords: [0, 0, 0],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
  };
  assert.deepEqual(actual, fixtures.rangeFixtures);
  assert.equal(actual.pcGroup2Slot3Only.range, 80);
  assert.deepEqual(actual.pcGroup2Slot3Only.usedSlots, [3]);
});

test('RF-W076 craft and feature containers match E187 84-byte ownership', () => {
  const actual = {
    craftNeutralGrade100: resolveE187CraftBonus({
      grade: 100,
      tierRaw: 40,
      column: 0,
      craftTable,
    }),
    craftLowGrade96: resolveE187CraftBonus({
      grade: 96,
      tierRaw: 40,
      column: 0,
      craftTable,
    }),
    craftHighGrade111: resolveE187CraftBonus({
      grade: 111,
      tierRaw: 40,
      column: 0,
      craftTable,
    }),
    craftGrade112: resolveE187CraftBonus({
      grade: 112,
      tierRaw: 40,
      column: 0,
      craftTable,
    }),
    craftTierClampLow: resolveE187CraftBonus({
      grade: 103,
      tierRaw: 0,
      column: 1,
      craftTable,
    }),
    weaponFeatureMatched: resolveE187WeaponDamage({
      baseStat: 100,
      minimum: true,
      slotRecord: {
        grade: 103,
        randomStats: [
          { keySigned16: toInt16(0xea6e), valueSigned16: 20 },
          { keySigned16: toInt16(0xea6f), valueSigned16: 30 },
          { keySigned16: -0x1591, valueSigned16: -20 },
        ],
      },
      itemBase: { tierU16: 40 },
      craftTable,
    }),
    weaponFeatureFallback: resolveE187WeaponDamage({
      baseStat: 100,
      minimum: false,
      slotRecord: {
        grade: 103,
        randomStats: [
          { keySigned16: -0x1591, valueSigned16: -20 },
        ],
      },
      itemBase: { tierU16: 40 },
      craftTable,
    }),
    armorFeatureMatched: resolveE187ArmorAc({
      baseStat: 100,
      slotRecord: {
        grade: 103,
        randomStats: [
          { keySigned16: toInt16(0xea6e), valueSigned16: 20 },
        ],
      },
      itemBase: { tierU16: 40 },
      craftTable,
    }),
  };
  assert.deepEqual(actual, fixtures.craftAndFeatureFixtures);
  assert.throws(
    () => resolveE187FeatureAdjustedDamage({
      baseStat: 100,
      featureKeySigned16: -0x1591,
      column: 0,
      slotRecord: { grade: 103 },
      itemBase: {
        tierU16: 40,
        features: [-0x1591],
        values: [20],
      },
      craftTable,
    }),
    { message: 'E187_RANDOM_STATS_ARRAY_REQUIRED' },
  );
});

test('RF-W076 AV09-AV10 damage queries, clamp, notify frame and stride match', () => {
  const actualDamage = {
    group0WithOffhand: resolveE187SpawnAdjustedDamage({
      kindRaw: 2,
      activeGroup: 0,
      dualHandFlag: 3,
      notifyFlag: 1,
      sessionPresent: true,
      damageForSlot: (slot, wantMax) => {
        if (slot === 1) return wantMax ? 61 : 45;
        if (slot === 0) return wantMax ? 55 : 20;
        return 0;
      },
    }),
    group1NoOffhand: resolveE187SpawnAdjustedDamage({
      kindRaw: 2,
      activeGroup: 1,
      notifyFlag: 1,
      sessionPresent: true,
      damageForSlot: (slot, wantMax) => (slot === 2 && wantMax ? 58 : 43),
    }),
    group2TwoMinimumCalls: resolveE187SpawnAdjustedDamage({
      kindRaw: 2,
      activeGroup: 2,
      notifyFlag: 1,
      sessionPresent: true,
      damageForSlot: () => 100,
    }),
    group2ClampFinite: resolveE187SpawnAdjustedDamage({
      kindRaw: 4,
      activeGroup: 2,
      notifyFlag: 1,
      sessionPresent: true,
      damageForSlot: (slot, wantMax) => {
        if (wantMax) return 0;
        return slot === 3 ? 42 : 66;
      },
    }),
    notifySuppressedInitialSpawn: resolveE187SpawnAdjustedDamage({
      kindRaw: 2,
      activeGroup: 0,
      notifyFlag: 0,
      sessionPresent: true,
      damageForSlot: (_slot, wantMax) => (wantMax ? 61 : 45),
    }),
  };
  assert.deepEqual(actualDamage, fixtures.damageFixtures);
  assert.deepEqual(actualDamage.group2TwoMinimumCalls.queries, [
    { slot: 3, wantMax: false },
    { slot: 3, wantMax: false },
  ]);
  assert.deepEqual(actualDamage.group2TwoMinimumCalls.fields, {
    0x194: 89,
    0x198: 100,
    0x1a4: 0,
    0x1a8: 0,
  });
  assert.equal(clampE187DamageMinimum(100, 100), 89);

  const frame = buildE187DamageNotifyFrame({
    damageFields: [100, 200, 300, 400],
    timecode: 0x1234,
    queueIndex: 3,
  });
  assert.deepEqual(frame, fixtures.notifyFrame);
  assert.equal(frame.recordStride, 532);
  assert.equal(frame.uninitializedPrefixBytesRead, 8);
  assert.deepEqual(decodeE187DamageNotifyFrame(frame.wireHex), {
    magic: 0xb38c,
    declaredLength: 12,
    opcode: 0x012f,
    timecode: 0x1234,
    damageFields: [100, 200, 300, 400],
  });
  assert.throws(
    () => buildE187DamageNotifyFrame({ damageFields: [1, 2, 3] }),
    { message: 'E187_DAMAGE_FIELDS_LENGTH_FOUR_REQUIRED' },
  );
  assert.throws(
    () => decodeE187DamageNotifyFrame([0]),
    { message: 'E187_NOTIFY_WIRE_LENGTH_INVALID:1' },
  );
});

test('RF-W076 AV11-AV12 random-stat lookup, six-pick cap and RNG vectors match', () => {
  const randomStatTable = buildRandomStatTable();
  const lookupInputs = {
    category1Level1: { category: 1, level: 1 },
    category1Level10: { category: 1, level: 10 },
    category4Level300: { category: 4, level: 300 },
    category5Level251: { category: 5, level: 251 },
    category5Level999: { category: 5, level: 999 },
    unsupportedCategory: { category: 3, level: 10 },
  };
  for (const [name, input] of Object.entries(lookupInputs)) {
    assert.deepEqual(
      lookupE187RandomStatRow({ ...input, randomStatTable }),
      fixtures.randomLookupFixtures[name],
    );
  }

  const syntheticRow = {
    index: 1,
    dummy: 1,
    category: 4,
    targetLevel: 10,
    candidates: Array.from({ length: 16 }, (_, index) => ({
      probability: index === 13 ? 0 : 2000,
      minimum: index >= 13 ? -20 : -1,
      maximum: index >= 13 ? 20 : 1,
    })),
  };
  syntheticRow.candidates[13].probability = 0;
  syntheticRow.candidates[14].probability = 2000;
  syntheticRow.candidates[15].probability = 2000;
  const actualSelection = {
    capSixCategoryFour: selectE187RandomStats({
      category: 4,
      row: syntheticRow,
      randomValues: Array(14).fill(0),
    }),
    categoryTransformToArmor: selectE187RandomStats({
      category: 4,
      itemWeaponCategoryRaw: 0x0f,
      row: {
        candidates: Array.from({ length: 16 }, (_, index) => ({
          probability: index === 13
            ? 10000
            : index === 14 || index === 15
              ? 10000
              : 0,
          minimum: 20,
          maximum: 20,
        })),
      },
      randomValues: Array(8).fill(0x3fffffff),
    }),
    probabilityAboveTenThousandSkipsRng: selectE187RandomStats({
      category: 5,
      row: {
        candidates: [
          { probability: 10001, minimum: -2, maximum: 2 },
          ...Array.from({ length: 15 }, () => ({
            probability: 0,
            minimum: 0,
            maximum: 0,
          })),
        ],
      },
      randomValues: [0x40000000],
    }),
    negativeValueTruncation: selectE187RandomStats({
      category: 5,
      row: {
        candidates: [
          { probability: 10000, minimum: -1, maximum: 1 },
          ...Array.from({ length: 15 }, () => ({
            probability: 0,
            minimum: 0,
            maximum: 0,
          })),
        ],
      },
      randomValues: [0, 2_147_483_647],
    }),
    noEligibleCandidates: selectE187RandomStats({
      category: 1,
      row: {
        candidates: Array.from({ length: 16 }, () => ({
          probability: 0,
          minimum: 0,
          maximum: 0,
        })),
      },
      randomValues: [],
    }),
  };
  assert.deepEqual(actualSelection, fixtures.randomSelectionFixtures);
  assert.equal(actualSelection.capSixCategoryFour.acceptedCount, 6);
  assert.equal(actualSelection.capSixCategoryFour.capReached, true);

  assert.deepEqual(
    [
      rollE187Number({ lower: 1, upper: 10000, randomValue: 0 }),
      rollE187Number({
        lower: 1,
        upper: 10000,
        randomValue: 2_147_483_647,
      }),
      rollE187Number({
        lower: 10,
        upper: -10,
        randomValue: 1_073_741_824,
      }),
    ],
    fixtures.numberFixtures,
  );
  assert.throws(
    () => selectE187RandomStats({
      category: 5,
      row: {
        candidates: [
          { probability: 10000, minimum: 0, maximum: 0 },
          ...Array.from({ length: 15 }, () => ({
            probability: 0,
            minimum: 0,
            maximum: 0,
          })),
        ],
      },
      randomValues: [],
    }),
    { message: 'E187_RANDOM_SEQUENCE_EXHAUSTED' },
  );
});

test('RF-W076 AV13-AV15 equipment eligibility, vacancy and defects match E187', () => {
  const actualEquipable = {
    accepted: checkE187NpcItemEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      definitionBlock2c: 0,
      bitflagMatch: 1,
      slotIntersectionCount: 1,
      slotZeroWeaponRule: true,
      weaponTypeRaw: 2,
      npcSkill0x12: 0,
    }),
    level: checkE187NpcItemEquipable({
      itemLevel: 11,
      runtimeLevel: 10,
      definitionBlock2c: 0,
      bitflagMatch: 1,
      slotIntersectionCount: 1,
    }),
    definitionBlock: checkE187NpcItemEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      definitionBlock2c: 0x100,
      bitflagMatch: 1,
      slotIntersectionCount: 1,
    }),
    bitflag: checkE187NpcItemEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      bitflagMatch: 0,
      slotIntersectionCount: 1,
    }),
    slotMask: checkE187NpcItemEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      bitflagMatch: 1,
      slotIntersectionCount: 0,
    }),
    slotZeroNegativeSkill: checkE187NpcItemEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      bitflagMatch: 1,
      slotIntersectionCount: 1,
      slotZeroWeaponRule: true,
      weaponTypeRaw: 7,
      npcSkill0x12: -1,
    }),
  };
  assert.deepEqual(actualEquipable, fixtures.equipableFixtures);

  const wordFive = resolveE187VacantRecordIndex(5);
  assert.deepEqual(
    {
      descendingVacancy: findE187VacantEquipSlot({
        occupiedMask: (1 << 1) | (1 << 3),
        allowedMask: (1 << 0) | (1 << 1) | (1 << 2) | (1 << 3),
      }),
      noVacancy: findE187VacantEquipSlot({
        occupiedMask: (1 << 0) | (1 << 1),
        allowedMask: (1 << 0) | (1 << 1),
      }),
      npcWordOne: resolveE187VacantRecordIndex(1),
      npcWordFive: wordFive,
      pcWordFive: wordFive,
      firstCandidateFails: selectE187FirstCandidate([false, true, true]),
      firstCandidateSucceeds: selectE187FirstCandidate([true, false]),
      autoequipValid: resolveE187AutoequipNpc({
        kindRaw: 4,
        findItypeIndex: 4,
        vacantSlot: 2,
        lookCode: 0x1a2b3c4d,
      }),
      autoequipMissDefect: resolveE187AutoequipNpc({
        kindRaw: 4,
        findItypeIndex: -1,
        vacantSlot: 0,
        lookCode: 0,
      }),
    },
    fixtures.equipmentLookupFixtures,
  );
  assert.deepEqual(
    resolveE187AutoequipNpc({
      kindRaw: 2,
      findItypeIndex: 0,
      vacantSlot: 0,
      lookCode: 0,
    }),
    { handled: false, reason: 'non-npc-kind' },
  );
});

test('RF-W076 AV16-AV18 transitions, active filters and spawn rolls match', () => {
  const actualTransitions = {
    zeroToOne: resolveE187NpcActiveWeaponTransition({
      oldActive: 0,
      newActive: 1,
      occupiedMask: (1 << 1) | (1 << 2),
      casting: true,
    }),
    zeroToOneRejectedBoth: resolveE187NpcActiveWeaponTransition({
      oldActive: 0,
      newActive: 1,
      occupiedMask: (1 << 0) | (1 << 1) | (1 << 2),
    }),
    zeroToOneRejectedMissing: resolveE187NpcActiveWeaponTransition({
      oldActive: 0,
      newActive: 1,
      occupiedMask: 1 << 0,
    }),
    oneToZero: resolveE187NpcActiveWeaponTransition({
      oldActive: 1,
      newActive: 0,
      occupiedMask: 1 << 0,
      casting: true,
    }),
    oneToZeroRejected: resolveE187NpcActiveWeaponTransition({
      oldActive: 1,
      newActive: 0,
      occupiedMask: (1 << 0) | (1 << 2),
    }),
    group2Unsupported: resolveE187NpcActiveWeaponTransition({
      oldActive: 2,
      newActive: 0,
      occupiedMask: (1 << 0) | (1 << 3),
    }),
  };
  assert.deepEqual(actualTransitions, fixtures.transitionFixtures);
  assert.equal(actualTransitions.zeroToOne.castingInputIgnored, true);
  assert.equal(actualTransitions.zeroToOne.applied, true);
  assert.equal(isE187ActiveSlotAllowed(4, 2), true);
  assert.equal(isE187ActiveSlotAllowed(2, 0), false);
  assert.equal(isE187ActiveSlotAllowed(22, 0), false);

  const actualAdjustments = {
    activeZeroFilters: resolveE187NpcAdjustedEquipment({
      activeWeapon: 0,
      entries: [
        {
          slot: 1,
          definitionByteFields: {
            0x4c: 3,
            0x4d: -2,
          },
          itemBaseFields: {
            0x56: 120,
            0x60: 500,
          },
          definitionByte26: 5,
          rawArmorU16: 20,
          categoryForArmor: 0,
        },
        {
          slot: 2,
          definitionByteFields: { 0x4c: 99 },
          itemBaseFields: { 0x56: 999 },
          definitionByte26: 1,
          rawArmorU16: 0,
          categoryForArmor: 1,
          armorAcResolved: 44,
        },
        {
          slot: 5,
          definitionByteFields: { 0x55: 4 },
          itemBaseFields: { 0x5e: 300 },
          definitionByte26: 1,
          categoryForArmor: 1,
          armorAcResolved: 12,
        },
      ],
      initialFields: { curAC: 10 },
    }),
  };
  assert.deepEqual(actualAdjustments, fixtures.npcAdjustEquipFixtures);
  assert.equal(actualAdjustments.activeZeroFilters.rollbackOnUnequip, false);

  const actualRolls = {
    boundary3000: resolveE187EquipSpawnRoll({
      roll: 3000,
      dropMultiply: 100,
      slotPpm: 3000,
      itemId: 1001,
      itemResolved: true,
    }),
    boundary3001: resolveE187EquipSpawnRoll({
      roll: 3001,
      dropMultiply: 100,
      slotPpm: 3000,
      itemId: 1001,
      itemResolved: true,
    }),
    scaledDouble: resolveE187EquipSpawnRoll({
      roll: 6000,
      dropMultiply: 200,
      slotPpm: 3000,
      itemId: 1001,
      itemResolved: true,
    }),
    scaledCap: resolveE187EquipSpawnRoll({
      roll: 1_000_000,
      dropMultiply: 50,
      slotPpm: 1_000_000,
      itemId: 1001,
      itemResolved: true,
    }),
    unresolvedItem: resolveE187EquipSpawnRoll({
      roll: 1,
      dropMultiply: 100,
      slotPpm: 1_000_000,
      itemId: 5288,
      itemResolved: false,
    }),
  };
  assert.deepEqual(actualRolls, fixtures.equipRollFixtures);
  assert.equal(actualRolls.boundary3000.hit, true);
  assert.equal(actualRolls.boundary3001.hit, false);
  assert.equal(actualRolls.scaledCap.scaledRoll, 1_000_000);
});

test('RF-W076 AV19-AV20 spawn pipeline order and current AC match E187', () => {
  assert.deepEqual(
    getE187SpawnPipelineOrder().map((entry) => entry.name),
    matrix.pipelineCalls.map((entry) => entry.name),
  );
  assert.deepEqual(
    E187_SPAWN_PIPELINE_ORDER,
    matrix.pipelineCalls.map((entry) => entry.name),
  );
  assert.deepEqual(
    getE187SpawnPipelineOrder().map((entry) => entry.order),
    matrix.pipelineCalls.map((entry) => entry.order),
  );

  const actualAc = {
    playerSkillTen: resolveE187CurrentAc({
      spawnKindRaw: 2,
      notifyFlag: 1,
      skillRaw: 10,
      baseAc: 20,
    }),
    playerNoNotify: resolveE187CurrentAc({
      spawnKindRaw: 2,
      notifyFlag: 0,
      skillRaw: 10,
      baseAc: 20,
    }),
    npcSkillNegative: resolveE187CurrentAc({
      spawnKindRaw: 4,
      notifyFlag: 1,
      skillRaw: -5,
      baseAc: 20,
    }),
  };
  assert.deepEqual(actualAc, fixtures.acFixtures);
  assert.equal(actualAc.playerSkillTen.currentAc, 70);
  assert.equal(actualAc.playerSkillTen.notifySent, true);
  assert.equal(actualAc.playerNoNotify.notifySent, false);
});

test('RF-W076 open E187 residual boundary remains explicit in the source contract', () => {
  const implementation = JSON.parse(fs.readFileSync(
    path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e187-npc-equipment-combat-residuals',
      'implementation-contract.json',
    ),
    'utf8',
  ));
  assert.deepEqual(implementation.residualSummary, {
    closed: 0,
    open: 15,
    total: 15,
  });
  assert.equal(implementation.acceptanceVectors.length, 20);
  assert.equal(implementation.implementationRequirements.length, 16);
  assert.equal(implementation.handoffRules.length, 4);
  assert.equal(
    matrix.highlightedOutcomes.notifyFrame.recordStride,
    E187_NOTIFY_QUEUE_RECORD_STRIDE,
  );
});
