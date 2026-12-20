import assert from 'node:assert/strict';
import test from 'node:test';

import {
  E120_FEATURE_SENTINELS,
  E120_TABLE_IDENTITIES,
  E120_WEAPON_DAMAGE_TABLES,
} from '../src/e120-weapon-damage-data.js';
import {
  E120_INDEX_WEAPON_SKILL_MAP,
  E120_SPAWN_WEAPON_SKILL_MAP,
  resolveE120AdjustedDelay,
  resolveE120CraftBonus,
  resolveE120CraftTableValue,
  resolveE120IndexWeaponSkill,
  resolveE120NpcDamage,
  resolveE120NpcDelay,
  resolveE120NpcSkill,
  resolveE120PlayerDamage,
  resolveE120PlayerDelay,
  resolveE120PlayerSkill,
  resolveE120SpawnDelay,
  resolveE120SpawnOriginDelay,
  resolveE120SpawnSkill,
  resolveE120SpawnWeaponSkillId,
  resolveE120WeaponMax,
  resolveE120WeaponMin,
} from '../src/e120-weapon-damage.js';

const f32 = Math.fround;

function deepFreeze(value, seen = new Set()) {
  if (value === null || typeof value !== 'object' || seen.has(value)) return value;
  seen.add(value);
  for (const nested of Object.values(value)) deepFreeze(nested, seen);
  return Object.freeze(value);
}

function createItem(overrides = {}) {
  return {
    category: 1,
    baseMin: 40,
    baseMax: 80,
    delayByte: 50,
    tier: 40,
    grade: 97,
    ...overrides,
  };
}

function createRandomStats(
  features = [-1, -1, -1, -1, -1, -1, -1, -1],
  values = [0, 0, 0, 0, 0, 0, 0, 0],
) {
  return features.map((keySigned16, index) => ({
    keySigned16,
    valueSigned16: values[index] ?? 0,
  }));
}

function createSlotRecord({
  grade = 97,
  features,
  values,
  ...overrides
} = {}) {
  return {
    grade,
    randomStats: createRandomStats(features, values),
    ...overrides,
  };
}

function createPlayer({
  equipment = {},
  slotRecords = {},
  modeRaw = 0,
  caches = { bbc: 9, bc0: 8, bc4: 7 },
  playerSkills = Array(81).fill(0),
  skillAddends = {},
  level = 1,
  classValue = 1,
  stat58 = 1,
  stat4c = 1,
} = {}) {
  return {
    kind: 2,
    runtime: {
      equipment,
      slotRecords,
      playerSkills,
      npcSkills: Array(81).fill(0),
    },
    skillAddends,
    class: classValue,
    level,
    stat58,
    stat4c,
    modeRaw,
    caches,
  };
}

function createNpc({
  equipment = {},
  slotRecords = {},
  baseAttackMin = 200,
  baseAttackMax = 300,
  npcOriginDelay = 77,
  level = 10,
  stat58 = 1,
  stat4c = 1,
} = {}) {
  return {
    kind: 4,
    runtime: {
      equipment,
      slotRecords,
      playerSkills: Array(81).fill(0),
      npcSkills: Array(81).fill(0),
      baseAttackMin,
      baseAttackMax,
      npcOriginDelay,
    },
    skillAddends: {},
    level,
    stat58,
    stat4c,
    modeRaw: 0,
  };
}

function createDelayPlayer({
  delays = [60, 50, 70, 80, 90],
  modeRaw = 0,
  flags170 = 0,
  modifierBA4 = 0,
  modifierBA8 = 0,
  cache19c = 111,
  cache1ac = 222,
  playerSkills = Array(81).fill(0),
} = {}) {
  const equipment = {};
  delays.forEach((delayByte, slot) => {
    if (delayByte !== null) equipment[slot] = createItem({ delayByte });
  });
  return {
    ...createPlayer({ equipment, modeRaw, playerSkills }),
    flags170,
    modifierBA4,
    modifierBA8,
    delayCache19c: cache19c,
    delayCache1ac: cache1ac,
  };
}

test('E120 table archive identities and frozen exports match canonical sources', () => {
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(E120_TABLE_IDENTITIES).map(([name, identity]) => [
        name,
        [identity.rows, identity.columns],
      ]),
    ),
    {
      craft_item_grade: [10, 7],
      melee_base_dps: [200, 16],
      dps_compatiblelevel: [400, 2],
      comp_lvl_weapon_dam_bonus: [200, 1],
      stat_bonus: [255, 32],
      skill_bonus: [33, 11],
    },
  );
  for (const [name, identity] of Object.entries(E120_TABLE_IDENTITIES)) {
    const table = E120_WEAPON_DAMAGE_TABLES[name];
    assert.equal(table.rows.length, identity.rows);
    assert.equal(table.labels.length, identity.rows);
    assert.equal(table.rows[0].length, identity.columns);
    assert.ok(Object.isFrozen(table));
    assert.ok(Object.isFrozen(table.rows));
  }
  assert.deepEqual(E120_FEATURE_SENTINELS, { min: -0x1591, max: -0x1590 });
  assert.ok(Object.isFrozen(E120_INDEX_WEAPON_SKILL_MAP));
  assert.ok(Object.isFrozen(E120_SPAWN_WEAPON_SKILL_MAP));
});

test('weapon skill jump mappings preserve native bounds and defaults', () => {
  const indexCases = [
    [-1, 0],
    [0, 0],
    [1, 6],
    [2, 6],
    [3, 7],
    [4, 7],
    [5, 8],
    [6, 8],
    [7, 9],
    [8, 9],
    [9, 9],
    [10, 9],
    [11, 10],
    [12, 10],
    [13, 11],
    [14, 11],
    [15, 13],
    [16, 14],
    [17, 14],
    [18, 48],
    [19, 49],
    [20, 52],
    [21, 0],
  ];
  assert.deepEqual(
    indexCases.map(([category]) => resolveE120IndexWeaponSkill(category)),
    indexCases.map(([, expected]) => expected),
  );
  assert.equal(resolveE120IndexWeaponSkill({ category: 3 }), 7);

  const spawnCases = [
    [-1, 0],
    [0, 0],
    [1, 0],
    [2, 6],
    [3, 7],
    [4, 8],
    [5, 9],
    [6, 10],
    [7, 79],
    [8, 11],
    [9, 12],
    [10, 13],
    [11, 14],
    [12, 0],
  ];
  assert.deepEqual(
    spawnCases.map(([category]) => resolveE120SpawnWeaponSkillId({ category })),
    spawnCases.map(([, expected]) => expected),
  );
});

test('player, NPC, and spawn skill getters preserve signed shorts and id=81 overflow', () => {
  const playerSkills = Array(81).fill(0);
  playerSkills[0] = 11;
  playerSkills[6] = 20;
  playerSkills[12] = -1;
  playerSkills[80] = -7;
  const npcSkills = Array(81).fill(0);
  npcSkills[6] = 10;
  npcSkills[80] = -5;
  const sharedRuntime = {
    playerSkills,
    npcSkills,
    equipment: {},
    slotRecords: {},
  };

  assert.deepEqual(
    [-1, 0, 6, 12, 80, 81].map((id) => resolveE120PlayerSkill(sharedRuntime, id)),
    [-2, 11, 20, -1, -7, -2],
  );
  assert.deepEqual(
    [-1, 0, 6, 12, 80, 81].map((id) => resolveE120NpcSkill({ instance: sharedRuntime, id })),
    [-2, 0, 10, 0, -5, -2],
  );
  assert.deepEqual(
    [
      resolveE120PlayerSkill(null, 6),
      resolveE120NpcSkill(null, 6),
      resolveE120PlayerSkill(sharedRuntime, -1),
      resolveE120NpcSkill(sharedRuntime, 81),
    ],
    [-2, -2, -2, -2],
  );
  assert.equal(
    resolveE120PlayerSkill(
      { playerSkills: (index) => (index === 6 ? 0x10020 : 0) },
      6,
    ),
    32,
  );

  const pcSpawn = {
    kind: 2,
    runtime: sharedRuntime,
    skillAddends: { 0: 99, 6: 3, 12: -1, 18: 0, 80: -2, 81: 7 },
  };
  const npcSpawn = {
    kind: 4,
    runtime: sharedRuntime,
    skillAddends: { 6: -4, 18: 0, 80: 2, 81: 7 },
  };
  assert.deepEqual(
    [0, 6, 12, 80, 81].map((id) => resolveE120SpawnSkill(pcSpawn, id)),
    [-2, 23, -2, -9, 5],
  );
  assert.deepEqual(
    [0, 6, 12, 80, 81].map((id) => resolveE120SpawnSkill({ spawn: npcSpawn, id })),
    [-2, 6, 0, -3, 5],
  );
  assert.deepEqual(
    [
      resolveE120SpawnSkill({ ...pcSpawn, kind: 3 }, 6),
      resolveE120SpawnSkill({ ...npcSpawn, kind: 5 }, 6),
      resolveE120SpawnSkill({ ...npcSpawn, kind: 0x19 }, 6),
      resolveE120SpawnSkill({ ...pcSpawn, runtime: null }, 6),
      resolveE120SpawnSkill(null, 6),
      resolveE120SpawnSkill({ ...pcSpawn, kind: 8 }, 6),
    ],
    [23, 6, 6, -2, -2, -2],
  );
});

test('craft getter clamps tier and column, quantizes f32, and gates grade 97..111', () => {
  const f32Craft1667 = f32(1.667);
  const expectedCraft3 = f32(3 * f32Craft1667);
  const expectedCraft1 = f32(3 * f32(0.611));
  const expectedCraft2 = f32(3 * f32(1.667));
  const expectedCraft3Column = f32(3 * f32(1.019));
  assert.deepEqual(
    [
      resolveE120CraftTableValue({ column: 0, tierArg: 3 }),
      resolveE120CraftTableValue({ column: -5, tierArg: 0 }),
      resolveE120CraftTableValue({ column: 99, tierArg: 999 }),
    ],
    [f32Craft1667, f32Craft1667, f32(0.667)],
  );

  const itemBase = createItem({
    tier: 40,
    grade: 97,
  });
  const slotRecord = { grade: 103, tier: 70, category: 15, delayByte: 99 };
  assert.deepEqual(
    [0, 1, 2, 3].map((column) => (
      resolveE120CraftBonus({ slotRecord, itemBase, column })
    )),
    [expectedCraft3, expectedCraft1, expectedCraft2, expectedCraft3Column],
  );
  assert.deepEqual(
    [
      resolveE120CraftBonus({ slotRecord: null, itemBase, column: 0 }),
      resolveE120CraftBonus({ slotRecord: { grade: 96 }, itemBase, column: 0 }),
      resolveE120CraftBonus({ slotRecord: { grade: 100 }, itemBase, column: 0 }),
      resolveE120CraftBonus({ slotRecord: { grade: 112 }, itemBase, column: 0 }),
    ],
    [0, 0, 0, 0],
  );
  assert.deepEqual(
    [
      resolveE120CraftBonus({ slotRecord: { grade: 97 }, itemBase, column: 0 }),
      resolveE120CraftBonus({ slotRecord: { grade: 111 }, itemBase, column: 0 }),
    ],
    [f32(-3 * f32Craft1667), f32(11 * f32Craft1667)],
  );
  assert.deepEqual(
    [
      resolveE120CraftBonus({ slotRecord, itemBase, column: 1 }),
      resolveE120CraftBonus({
        slotRecord: { grade: 97, tier: 70 },
        itemBase: { ...itemBase, grade: 103 },
        column: 1,
      }),
      resolveE120CraftBonus({
        slotRecord: { grade: 103, tier: 70 },
        itemBase: { ...itemBase, tier: 100 },
        column: 1,
      }),
    ],
    [
      expectedCraft1,
      f32(-3 * f32(0.611)),
      f32(3 * f32(0.944)),
    ],
  );
});

test('weapon min/max apply craft column 0, signed-16 sentinels, and fallback', () => {
  const expectedCraft3 = f32(3 * f32(1.667));
  const itemBase = createItem({
    tier: 40,
    grade: 97,
  });
  const slotRecord = createSlotRecord({
    grade: 103,
    tier: 70,
    features: [-0x1592, -0x1591, -0x1590, -1, -1, -1, -1, -1],
    values: [300, 20, -10, 222, 333, 444, 555, 666],
  });
  deepFreeze(itemBase);
  deepFreeze(slotRecord);
  const trace = [];
  assert.equal(
    resolveE120WeaponMin({
      baseStat: 40,
      itemBase,
      slotRecord,
      trace,
    }),
    50,
  );
  assert.equal(
    resolveE120WeaponMax({
      baseStat: 80,
      itemBase,
      slotRecord,
      trace,
    }),
    76,
  );
  assert.deepEqual(trace, [
    {
      function: 'get_bonus_value_adj_by_craft',
      column: 0,
      craft: expectedCraft3,
      grade: 103,
      tier: 40,
    },
    {
      function: 'get_bonus_value_adj_by_craft',
      column: 0,
      craft: expectedCraft3,
      grade: 103,
      tier: 40,
    },
  ]);

  const fallback = createItem();
  const fallbackSlotRecord = createSlotRecord({ grade: 103 });
  assert.deepEqual(
    [
      resolveE120WeaponMin({
        baseStat: 40,
        itemBase: fallback,
        slotRecord: fallbackSlotRecord,
      }),
      resolveE120WeaponMax({
        baseStat: 80,
        itemBase: fallback,
        slotRecord: fallbackSlotRecord,
      }),
      resolveE120WeaponMin({ baseStat: 40, itemBase: fallback, slotRecord: null }),
      resolveE120WeaponMax({ baseStat: 80, itemBase: fallback, slotRecord: null }),
    ],
    [42, 84, 40, 80],
  );

  const firstSentinelWins = createSlotRecord({
    grade: 100,
    features: [-0x1591, -0x1591, -1, -1, -1, -1, -1, -1],
    values: [0, 100, 0, 0, 0, 0, 0, 0],
  });
  assert.equal(
    resolveE120WeaponMin({
      baseStat: 40,
      itemBase: createItem(),
      slotRecord: firstSentinelWins,
    }),
    40,
  );

  const signedValueRecord = createSlotRecord({
    grade: 100,
    features: [-0x1591, -1, -1, -1, -1, -1, -1, -1],
    values: [-0x8000, 0, 0, 0, 0, 0, 0, 0],
  });
  assert.equal(
    resolveE120WeaponMin({
      baseStat: 100,
      itemBase: createItem(),
      slotRecord: signedValueRecord,
    }),
    -32668,
  );

  const itemBaseWithMisfiledFeatures = createItem({
    features: [-0x1591, -1, -1, -1, -1, -1, -1, -1],
    values: [-0x8000, 0, 0, 0, 0, 0, 0, 0],
  });
  assert.equal(
    resolveE120WeaponMin({
      baseStat: 100,
      itemBase: itemBaseWithMisfiledFeatures,
      slotRecord: createSlotRecord({ grade: 100 }),
    }),
    100,
  );
});

test('PC damage matches E84 and E120 golden fixtures without mutating inputs', () => {
  const weapon = createItem();
  const equipment = { 0: weapon, 1: weapon, 2: weapon, 3: weapon };
  const mode0 = createPlayer({ equipment });
  const mode1 = createPlayer({ equipment, modeRaw: 1 });
  const mode2 = createPlayer({ equipment, modeRaw: 2 });
  const unarmed = createPlayer();
  for (const attacker of [mode0, mode1, mode2, unarmed]) deepFreeze(attacker);
  assert.deepEqual(
    [
      resolveE120PlayerDamage({ attacker: mode0, slot: 1, wantMax: 0 }),
      resolveE120PlayerDamage({ attacker: mode0, slot: 1, wantMax: 1 }),
      resolveE120PlayerDamage({ attacker: mode1, slot: 2, wantMax: 0 }),
      resolveE120PlayerDamage({ attacker: mode1, slot: 2, wantMax: 1 }),
      resolveE120PlayerDamage({ attacker: mode2, slot: 3, wantMax: 0 }),
      resolveE120PlayerDamage({ attacker: mode2, slot: 3, wantMax: 1 }),
      resolveE120PlayerDamage({ attacker: unarmed, slot: 0, wantMax: 0 }),
      resolveE120PlayerDamage({ attacker: unarmed, slot: 0, wantMax: 1 }),
    ],
    [45, 61, 43, 58, 42, 66, 8, 10],
  );

  const emptyBlocked = [];
  assert.deepEqual(
    [
      resolveE120PlayerDamage({
        attacker: createPlayer({ modeRaw: 1 }),
        slot: 1,
        wantMax: 0,
        trace: emptyBlocked,
      }),
      resolveE120PlayerDamage({
        attacker: { ...mode0, runtime: null },
        slot: 1,
        wantMax: 0,
      }),
    ],
    [0, 0],
  );
  assert.deepEqual(emptyBlocked, []);

  for (const category of [0, 15]) {
    const blockedTrace = [];
    const blocked = createPlayer({
      equipment: { 1: createItem({ category }) },
      caches: { bbc: 5, bc0: 6, bc4: 7 },
    });
    deepFreeze(blocked);
    assert.equal(
      resolveE120PlayerDamage({
        attacker: blocked,
        slot: 1,
        wantMax: 1,
        trace: blockedTrace,
      }),
      0,
    );
    assert.deepEqual(blockedTrace, []);
    assert.deepEqual(blocked.caches, { bbc: 5, bc0: 6, bc4: 7 });
  }
});

test('PC non-zero craft damage preserves call order, cache intent, and input purity', () => {
  const expectedCraft1 = f32(3 * f32(0.611));
  const expectedCraft2 = f32(3 * f32(1.667));
  const expectedCraft3Column = f32(3 * f32(1.019));
  const fallbackItem = createItem();
  const slotRecord = { grade: 103, tier: 70, category: 15, delayByte: 99 };
  const equipment = {
    0: fallbackItem,
    1: fallbackItem,
    2: fallbackItem,
    3: fallbackItem,
  };
  const slotRecords = {
    0: slotRecord,
    1: slotRecord,
    2: slotRecord,
    3: slotRecord,
  };
  const mode0 = createPlayer({ equipment, slotRecords });
  const mode1 = createPlayer({ equipment, slotRecords, modeRaw: 1 });
  const mode2 = createPlayer({ equipment, slotRecords, modeRaw: 2 });
  for (const attacker of [mode0, mode1, mode2]) deepFreeze(attacker);
  assert.deepEqual(
    [
      resolveE120PlayerDamage({ attacker: mode0, slot: 1, wantMax: 0 }),
      resolveE120PlayerDamage({ attacker: mode0, slot: 1, wantMax: 1 }),
      resolveE120PlayerDamage({ attacker: mode1, slot: 2, wantMax: 0 }),
      resolveE120PlayerDamage({ attacker: mode1, slot: 2, wantMax: 1 }),
      resolveE120PlayerDamage({ attacker: mode2, slot: 3, wantMax: 0 }),
      resolveE120PlayerDamage({ attacker: mode2, slot: 3, wantMax: 1 }),
    ],
    [47, 64, 44, 60, 43, 69],
  );

  const maxTrace = [];
  assert.equal(
    resolveE120PlayerDamage({
      attacker: mode0,
      slot: 1,
      wantMax: 1,
      trace: maxTrace,
    }),
    64,
  );
  assert.deepEqual(
    maxTrace
      .filter((entry) => entry.function === 'get_bonus_value_adj_by_craft')
      .map((entry) => entry.column),
    [0, 0, 2, 1, 3],
  );
  assert.deepEqual(
    maxTrace
      .filter((entry) => entry.function === 'write_craft_cache')
      .map((entry) => [entry.offset, entry.column, entry.value]),
    [
      ['0xbbc', 2, expectedCraft2],
      ['0xbc0', 1, expectedCraft1],
      ['0xbc4', 3, expectedCraft3Column],
    ],
  );
  assert.deepEqual(mode0.caches, { bbc: 9, bc0: 8, bc4: 7 });

  const minAttacker = createPlayer({
    equipment,
    slotRecords,
    caches: { bbc: 91, bc0: 92, bc4: 93 },
  });
  const minBefore = structuredClone(minAttacker);
  deepFreeze(minAttacker);
  const minTrace = [];
  assert.equal(
    resolveE120PlayerDamage({
      attacker: minAttacker,
      slot: 1,
      wantMax: 0,
      trace: minTrace,
    }),
    47,
  );
  assert.deepEqual(
    minTrace
      .filter((entry) => entry.function === 'get_bonus_value_adj_by_craft')
      .map((entry) => entry.column),
    [0, 0],
  );
  assert.deepEqual(
    minTrace.filter((entry) => entry.function === 'write_craft_cache'),
    [],
  );
  assert.deepEqual(minAttacker, minBefore);
  assert.equal(
    resolveE120PlayerDamage({
      attacker: mode0,
      slot: 1,
      wantMax: true,
    }),
    64,
  );
});

test('PC unarmed cache intent and nonzero weapon skill chain match native fixtures', () => {
  const unarmedMaxAttacker = createPlayer({
    caches: { bbc: 11, bc0: 12, bc4: 13 },
  });
  const unarmedMinAttacker = createPlayer({
    caches: { bbc: 21, bc0: 22, bc4: 23 },
  });
  deepFreeze(unarmedMaxAttacker);
  deepFreeze(unarmedMinAttacker);
  const maxTrace = [];
  const minTrace = [];
  assert.equal(
    resolveE120PlayerDamage({
      attacker: unarmedMaxAttacker,
      slot: 0,
      wantMax: 1,
      trace: maxTrace,
    }),
    10,
  );
  assert.equal(
    resolveE120PlayerDamage({
      attacker: unarmedMinAttacker,
      slot: 0,
      wantMax: 0,
      trace: minTrace,
    }),
    8,
  );
  assert.deepEqual(maxTrace, [
    { function: 'get_spawn_skill', id: 0x0c, value: 0 },
    {
      function: 'write_craft_cache',
      offset: '0xbbc',
      column: 2,
      field: 'bbc',
      value: 0,
    },
    {
      function: 'write_craft_cache',
      offset: '0xbc0',
      column: 1,
      field: 'bc0',
      value: 0,
    },
    {
      function: 'write_craft_cache',
      offset: '0xbc4',
      column: 3,
      field: 'bc4',
      value: 0,
    },
  ]);
  assert.deepEqual(minTrace, [
    { function: 'get_spawn_skill', id: 0x0c, value: 0 },
  ]);
  assert.deepEqual(unarmedMaxAttacker.caches, { bbc: 11, bc0: 12, bc4: 13 });
  assert.deepEqual(unarmedMinAttacker.caches, { bbc: 21, bc0: 22, bc4: 23 });

  const playerSkills = Array(81).fill(0);
  playerSkills[7] = 20;
  const skillPlayer = createPlayer({
    equipment: { 1: createItem({ category: 3 }) },
    playerSkills,
    skillAddends: { 7: 2 },
  });
  deepFreeze(skillPlayer);
  const trace = [];
  const skillDamage = resolveE120PlayerDamage({
    attacker: skillPlayer,
    slot: 1,
    wantMax: 0,
    trace,
  });
  const zeroDamage = resolveE120PlayerDamage({
    attacker: createPlayer({ equipment: { 1: createItem({ category: 3 }) } }),
    slot: 1,
    wantMax: 0,
  });
  assert.deepEqual(
    trace.filter((entry) => (
      entry.function === 'get_index_weapon_skill'
      || entry.function === 'get_spawn_skill'
    )),
    [
      { function: 'get_index_weapon_skill', category: 3, value: 7 },
      { function: 'get_spawn_skill', id: 7, value: 22 },
    ],
  );
  assert.equal(skillDamage, 1040);
  assert.equal(zeroDamage, 45);
});

test('NPC damage matches unarmed, weapon, craft, and category-gate fixtures', () => {
  const expectedCraft3 = f32(3 * f32(1.667));
  const unarmed = createNpc();
  const weapon = createItem();
  const fallback = createItem();
  const slotRecord = { grade: 103, tier: 70, category: 15, delayByte: 99 };
  const weaponNpc = createNpc({ equipment: { 1: weapon } });
  const craftNpc = createNpc({
    equipment: { 1: fallback },
    slotRecords: { 1: slotRecord },
  });
  for (const npc of [unarmed, weaponNpc, craftNpc]) deepFreeze(npc);
  assert.deepEqual(
    [
      resolveE120NpcDamage({ npc: unarmed, slot: 1, wantMax: 0 }),
      resolveE120NpcDamage({ npc: unarmed, slot: 1, wantMax: 1 }),
      resolveE120NpcDamage({ npc: weaponNpc, slot: 1, wantMax: 0 }),
      resolveE120NpcDamage({ npc: weaponNpc, slot: 1, wantMax: 1 }),
      resolveE120NpcDamage({ npc: craftNpc, slot: 1, wantMax: 0 }),
      resolveE120NpcDamage({ npc: craftNpc, slot: 1, wantMax: 1 }),
    ],
    [161, 248, 168, 263, 169, 264],
  );

  const minTrace = [];
  const maxTrace = [];
  assert.equal(
    resolveE120NpcDamage({
      npc: craftNpc,
      slot: 1,
      wantMax: 0,
      trace: minTrace,
    }),
    169,
  );
  assert.equal(
    resolveE120NpcDamage({
      npc: craftNpc,
      slot: 1,
      wantMax: 1,
      trace: maxTrace,
    }),
    264,
  );
  const expectedTrace = [{
    function: 'get_bonus_value_adj_by_craft',
    column: 0,
    craft: expectedCraft3,
    grade: 103,
    tier: 40,
  }];
  assert.deepEqual(minTrace, expectedTrace);
  assert.deepEqual(maxTrace, expectedTrace);
  assert.equal(
    resolveE120NpcDamage({
      npc: { ...craftNpc, runtime: null },
      slot: 1,
      wantMax: 0,
    }),
    0,
  );
  for (const category of [0, 15]) {
    const trace = [];
    assert.equal(
      resolveE120NpcDamage({
        npc: createNpc({ equipment: { 1: createItem({ category }) } }),
        slot: 1,
        wantMax: 1,
        trace,
      }),
      0,
    );
    assert.deepEqual(trace, []);
  }
});

test('origin, player, NPC, and spawn delay contracts preserve negative-skill split', () => {
  const negativeSkills = Array(81).fill(0);
  negativeSkills[12] = -1000;
  const originNegative = createDelayPlayer({
    delays: [null, null, null, null, null],
    playerSkills: negativeSkills,
  });
  const originWeapon = createDelayPlayer({
    delays: [60, 55, 70, 80, null],
  });
  const originCategory0 = createDelayPlayer({
    delays: [60, 50, 70, 80, null],
  });
  originCategory0.runtime.equipment[1] = createItem({ category: 0, delayByte: 50 });
  const originCategory15 = createDelayPlayer({
    delays: [60, 50, 70, 80, null],
  });
  originCategory15.runtime.equipment[1] = createItem({ category: 15, delayByte: 50 });
  const originNpc = createNpc({ npcOriginDelay: 77 });
  for (const spawn of [
    originNegative,
    originWeapon,
    originCategory0,
    originCategory15,
    originNpc,
  ]) deepFreeze(spawn);
  assert.deepEqual(
    [
      resolveE120SpawnOriginDelay({ spawn: null, slot: 0 }),
      resolveE120SpawnOriginDelay({ spawn: originNegative, slot: 1 }),
      resolveE120SpawnOriginDelay({ spawn: originWeapon, slot: 1 }),
      resolveE120SpawnOriginDelay({ spawn: originCategory0, slot: 1 }),
      resolveE120SpawnOriginDelay({ spawn: originCategory15, slot: 1 }),
      resolveE120SpawnOriginDelay({ spawn: originNpc, slot: 4 }),
      resolveE120SpawnOriginDelay({
        spawn: { ...originNpc, runtime: null },
        slot: 0,
      }),
      resolveE120SpawnOriginDelay({
        spawn: { kind: 8, runtime: originNpc.runtime },
        slot: 0,
      }),
    ],
    [10000, 40, 55, 10000, 10000, 77, 10000, 10000],
  );

  const playerDelayNegative = createDelayPlayer({
    delays: [null, null, null, null, null],
    playerSkills: negativeSkills,
  });
  const playerDelayMode1 = createDelayPlayer({
    delays: [null, null, null, null, null],
    modeRaw: 1,
    playerSkills: negativeSkills,
  });
  const playerDelayWeapon = createDelayPlayer({
    delays: [60, 55, 70, 80, null],
    modeRaw: 1,
  });
  const playerDelayCategory0 = createDelayPlayer({ delays: [60, null] });
  playerDelayCategory0.runtime.equipment[1] = createItem({
    category: 0,
    delayByte: 50,
  });
  const playerDelayCategory15 = createDelayPlayer({ delays: [60, null] });
  playerDelayCategory15.runtime.equipment[1] = createItem({
    category: 15,
    delayByte: 50,
  });
  const npcDelayWeapon = createNpc({
    equipment: { 1: createItem({ delayByte: 55 }) },
    npcOriginDelay: 77,
  });
  const npcDelayCategory0 = createNpc({
    equipment: { 1: createItem({ category: 0, delayByte: 55 }) },
    npcOriginDelay: 77,
  });
  const npcDelayCategory15 = createNpc({
    equipment: { 1: createItem({ category: 15, delayByte: 55 }) },
    npcOriginDelay: 77,
  });
  for (const spawn of [
    playerDelayNegative,
    playerDelayMode1,
    playerDelayWeapon,
    playerDelayCategory0,
    playerDelayCategory15,
    npcDelayWeapon,
    npcDelayCategory0,
    npcDelayCategory15,
  ]) deepFreeze(spawn);

  assert.deepEqual(
    [
      resolveE120PlayerDelay({ spawn: playerDelayNegative, slot: 1 }),
      resolveE120PlayerDelay({ spawn: playerDelayMode1, slot: 1 }),
      resolveE120PlayerDelay({ spawn: playerDelayWeapon, slot: 1 }),
      resolveE120PlayerDelay({ spawn: playerDelayCategory0, slot: 1 }),
      resolveE120PlayerDelay({ spawn: playerDelayCategory15, slot: 1 }),
      resolveE120NpcDelay({ spawn: createNpc({ npcOriginDelay: 77 }), slot: 1 }),
      resolveE120NpcDelay({ spawn: npcDelayWeapon, slot: 1 }),
      resolveE120NpcDelay({ spawn: npcDelayCategory0, slot: 1 }),
      resolveE120NpcDelay({ spawn: npcDelayCategory15, slot: 1 }),
      resolveE120SpawnDelay({ spawn: playerDelayWeapon, slot: 1 }),
      resolveE120SpawnDelay({ spawn: createNpc({ npcOriginDelay: 77 }), slot: 1 }),
      resolveE120SpawnDelay({ spawn: { kind: 8 }, slot: 1 }),
    ],
    [30, 0, 55, 0, 0, 77, 55, 0, 0, 55, 77, 0],
  );
});

test('delay unchecked-null boundaries throw explicit E120_UNCHECKED_NULL errors', () => {
  assert.throws(
    () => resolveE120SpawnOriginDelay({
      spawn: { kind: 2, runtime: null },
      slot: 0,
    }),
    { message: 'E120_UNCHECKED_NULL:get_spawn_origin_delay:player instance' },
  );
  assert.throws(
    () => resolveE120PlayerDelay({
      spawn: { kind: 4, runtime: null },
      slot: 0,
    }),
    { message: 'E120_UNCHECKED_NULL:get_player_delay:player instance' },
  );
  assert.throws(
    () => resolveE120NpcDelay({
      spawn: { kind: 4, runtime: null },
      slot: 0,
    }),
    { message: 'E120_UNCHECKED_NULL:get_npc_delay:npc instance' },
  );
  assert.throws(
    () => resolveE120SpawnDelay({ spawn: null, slot: 0 }),
    { message: 'E120_UNCHECKED_NULL:get_spawn_delay:spawn argument' },
  );
});

test('spawn_adjust_delay preserves skip, clamp, mode dispatch, and returns next caches only', () => {
  assert.deepEqual(resolveE120AdjustedDelay({ spawn: null }), {
    errorRoutineCalled: true,
    skipped: false,
    modifier: null,
    mode: null,
    originCalls: [],
    before: { cache19c: null, cache1ac: null },
    nextCaches: { cache19c: null, cache1ac: null },
  });

  const skippedSpawn = createDelayPlayer({
    flags170: 0x200,
    cache19c: 111,
    cache1ac: 222,
  });
  deepFreeze(skippedSpawn);
  assert.deepEqual(
    resolveE120AdjustedDelay({ spawn: skippedSpawn }),
    {
      errorRoutineCalled: false,
      skipped: true,
      modifier: null,
      mode: null,
      originCalls: [],
      before: { cache19c: 111, cache1ac: 222 },
      nextCaches: { cache19c: 111, cache1ac: 222 },
    },
  );
  assert.equal(skippedSpawn.delayCache19c, 111);
  assert.equal(skippedSpawn.delayCache1ac, 222);

  const mode0Spawn = createDelayPlayer({ modifierBA4: 20, modifierBA8: 5 });
  const mode1Spawn = createDelayPlayer({
    modeRaw: 1,
    modifierBA4: 20,
    modifierBA8: 5,
  });
  const mode2Spawn = createDelayPlayer({
    modeRaw: 2,
    modifierBA4: 20,
    modifierBA8: 5,
  });
  const badModeSpawn = createDelayPlayer({
    modeRaw: 3,
    modifierBA4: 20,
    modifierBA8: 5,
  });
  const lowerClampSpawn = createDelayPlayer({
    modifierBA4: -200,
    modifierBA8: 10,
  });
  const upperClampSpawn = createDelayPlayer({
    modifierBA4: 200,
    modifierBA8: 50,
  });
  for (const spawn of [
    mode0Spawn,
    mode1Spawn,
    mode2Spawn,
    badModeSpawn,
    lowerClampSpawn,
    upperClampSpawn,
  ]) deepFreeze(spawn);

  assert.deepEqual(resolveE120AdjustedDelay({ spawn: mode0Spawn }), {
    errorRoutineCalled: false,
    skipped: false,
    modifier: 25,
    mode: 0,
    originCalls: [1, 0],
    before: { cache19c: 111, cache1ac: 222 },
    nextCaches: { cache19c: 40, cache1ac: 48 },
  });
  assert.deepEqual(
    [
      resolveE120AdjustedDelay({ spawn: mode1Spawn }),
      resolveE120AdjustedDelay({ spawn: mode2Spawn }),
    ],
    [
      {
        errorRoutineCalled: false,
        skipped: false,
        modifier: 25,
        mode: 1,
        originCalls: [2],
        before: { cache19c: 111, cache1ac: 222 },
        nextCaches: { cache19c: 56, cache1ac: 10000 },
      },
      {
        errorRoutineCalled: false,
        skipped: false,
        modifier: 25,
        mode: 2,
        originCalls: [3],
        before: { cache19c: 111, cache1ac: 222 },
        nextCaches: { cache19c: 64, cache1ac: 10000 },
      },
    ],
  );
  assert.deepEqual(resolveE120AdjustedDelay({ spawn: badModeSpawn }), {
    errorRoutineCalled: false,
    skipped: false,
    modifier: 25,
    mode: 3,
    originCalls: [],
    before: { cache19c: 111, cache1ac: 222 },
    nextCaches: { cache19c: 10000, cache1ac: 10000 },
  });
  assert.deepEqual(
    [
      resolveE120AdjustedDelay({ spawn: lowerClampSpawn }).nextCaches,
      resolveE120AdjustedDelay({ spawn: upperClampSpawn }).nextCaches,
    ],
    [
      { cache19c: 500, cache1ac: 600 },
      { cache19c: 25, cache1ac: 30 },
    ],
  );
  for (const spawn of [
    mode0Spawn,
    mode1Spawn,
    mode2Spawn,
    badModeSpawn,
    lowerClampSpawn,
    upperClampSpawn,
  ]) {
    assert.equal(spawn.delayCache19c, 111);
    assert.equal(spawn.delayCache1ac, 222);
  }
});

test('unresolved native table ranges fail explicitly instead of inventing values', () => {
  assert.throws(
    () => resolveE120CraftTableValue({
      column: 0,
      tierArg: 3,
      tables: {},
    }),
    { message: 'E120_TABLE_UNAVAILABLE:craft_item_grade' },
  );
  assert.equal(
    resolveE120CraftBonus({
      slotRecord: { grade: 96 },
      itemBase: { tier: 40 },
      column: 0,
      tables: {},
    }),
    0,
  );

  const highUnarmedSkills = Array(81).fill(0);
  highUnarmedSkills[12] = 31;
  assert.throws(
    () => resolveE120PlayerDamage({
      attacker: createPlayer({
        level: 89,
        playerSkills: highUnarmedSkills,
      }),
      slot: 0,
      wantMax: 0,
    }),
    { message: 'E120_TABLE_ROW_UNRESOLVED:melee_base_dps:200' },
  );

  const highWeaponSkills = Array(81).fill(0);
  highWeaponSkills[6] = 31;
  assert.throws(
    () => resolveE120PlayerDamage({
      attacker: createPlayer({
        equipment: { 1: createItem({ category: 1 }) },
        playerSkills: highWeaponSkills,
      }),
      slot: 1,
      wantMax: 0,
    }),
    { message: 'E120_TABLE_ROW_UNRESOLVED:skill_bonus:33' },
  );

  const highCompatibleTables = {
    ...E120_WEAPON_DAMAGE_TABLES,
    dps_compatiblelevel: {
      rows: Array.from({ length: 400 }, () => [300, 300]),
    },
  };
  assert.throws(
    () => resolveE120PlayerDamage({
      attacker: createPlayer({ level: 250 }),
      slot: 0,
      wantMax: 0,
      tables: highCompatibleTables,
    }),
    { message: 'E120_TABLE_ROW_UNRESOLVED:comp_lvl_weapon_dam_bonus:249' },
  );

  assert.throws(
    () => resolveE120PlayerDamage({
      attacker: createPlayer({
        equipment: { 1: createItem({ category: 1 }) },
        modeRaw: 1,
        classValue: 9,
      }),
      slot: 1,
      wantMax: 0,
    }),
    { message: 'E120_TABLE_COLUMN_UNRESOLVED:melee_base_dps:1:16' },
  );

  assert.throws(
    () => resolveE120PlayerDamage({
      attacker: createPlayer({
        equipment: {
          1: createItem({
            category: 1,
            baseMin: 0,
            baseMax: 0,
            delayByte: 0,
          }),
        },
      }),
      slot: 1,
      wantMax: 0,
    }),
    {
      message: 'E120_TABLE_INDEX_NON_INTEGER:dps_compatiblelevel:NaN:0',
    },
  );
});
