import test from 'node:test';
import assert from 'node:assert/strict';

import { GameDatabase } from '../src/db.js';

function createCharacter(database, name, { gold = 0, inventorySlots = 24 } = {}) {
  const user = database.registerUser({
    username: `${name.toLowerCase()}_user`,
    displayName: name,
    password: 'test-password-123',
  });
  const character = database.createCharacter({
    userId: user.id,
    worldId: '199',
    name: `${name}角色`,
    color: '#65d6c4',
    spawn: { x: 100, y: 120 },
    maxPerWorld: 3,
    initialization: {
      raceId: 1,
      classId: 1,
      genderId: 1,
      resources: { hp: 218, mp: 50, sp: 40 },
      skillIds: [],
      skillPoints: 1,
      defaultItems: [],
    },
    inventorySlots,
  });
  if (gold > 0) {
    database.awardProgress(character.id, {
      xp: 0,
      gold,
      xpForNextLevel: () => 999_999,
    });
  }
  return database.getCharacter(character.id);
}

function runtimeState(character, overrides = {}) {
  return {
    worldId: character.worldId,
    x: character.x,
    y: character.y,
    hp: character.hp,
    maxHp: character.maxHp,
    mp: character.mp,
    maxMp: character.maxMp,
    sp: character.sp,
    maxSp: character.maxSp,
    level: character.level,
    xp: character.xp,
    gold: character.gold,
    skillPoints: character.skillPoints,
    learnedSkills: character.learnedSkills,
    ...overrides,
  };
}

test('真实商品事务原子扣款入包，余额不足与背满时完整回滚', () => {
  const database = new GameDatabase(':memory:');
  try {
    const character = createCharacter(database, 'Buyer', {
      gold: 500,
      inventorySlots: 2,
    });
    const purchased = database.buyFromMerchant(character.id, {
      itemKey: '1001',
      quantity: 2,
      unitPrice: 100,
      definition: { stackable: true, maxStack: 99 },
      maxSlots: 2,
      now: 1_800_000_000_000,
    });
    assert.equal(purchased.spent, 200);
    assert.equal(purchased.gold, 300);
    assert.equal(purchased.character.gold, 300);
    assert.equal(purchased.inventory.length, 2);
    assert.ok(purchased.inventory.every((item) => (
      item.item_key === '1001'
      && item.quantity === 1
      && item.equipped_slot === null
    )));
    assert.deepEqual(
      new Set(purchased.inventory.map((item) => item.slot)),
      new Set([0, 1]),
    );

    assert.throws(
      () => database.buyFromMerchant(character.id, {
        itemKey: '1003',
        quantity: 1,
        unitPrice: 1000,
        definition: { stackable: false, maxStack: 1 },
        maxSlots: 2,
        now: 1_800_000_000_001,
      }),
      (error) => error.code === 'INSUFFICIENT_GOLD',
    );
    assert.equal(database.getCharacter(character.id).gold, 300);
    assert.equal(database.getInventory(character.id).length, 2);

    assert.throws(
      () => database.buyFromMerchant(character.id, {
        itemKey: '1003',
        quantity: 1,
        unitPrice: 100,
        definition: { stackable: false, maxStack: 1 },
        maxSlots: 2,
        now: 1_800_000_000_002,
      }),
      (error) => error.code === 'INVENTORY_FULL',
    );
    assert.equal(database.getCharacter(character.id).gold, 300);
    assert.equal(database.getInventory(character.id).length, 2);
  } finally {
    database.close();
  }
});

test('出售校验归属、数量与装备状态，成功后只改对应物品与金币', () => {
  const database = new GameDatabase(':memory:');
  try {
    const seller = createCharacter(database, 'Seller', { gold: 50 });
    const other = createCharacter(database, 'Other', { gold: 0 });
    const inventory = database.addInventoryItems(
      seller.id,
      [
        { itemKey: '1001', quantity: 2 },
        { itemKey: '1003', quantity: 1 },
      ],
      {
        1001: { stackable: true, maxStack: 5 },
        1003: { stackable: false, maxStack: 1 },
      },
      24,
    );
    const stack = inventory.find((item) => item.item_key === '1001');
    const equipped = inventory.find((item) => item.item_key === '1003');
    database.equipInventoryItem(seller.id, equipped.id, 'weapon_R');

    const partial = database.sellInventoryItem(seller.id, {
      inventoryItemId: stack.id,
      quantity: 1,
      unitPrice: 25,
      now: 1_800_000_001_000,
    });
    assert.equal(partial.earned, 25);
    assert.equal(partial.gold, 75);
    assert.equal(partial.character.gold, 75);
    assert.equal(
      database.getInventory(seller.id).find((item) => item.id === stack.id).quantity,
      1,
    );

    assert.throws(
      () => database.sellInventoryItem(seller.id, {
        inventoryItemId: equipped.id,
        quantity: 1,
        unitPrice: 100,
      }),
      (error) => error.code === 'ITEM_EQUIPPED',
    );
    assert.throws(
      () => database.sellInventoryItem(other.id, {
        inventoryItemId: stack.id,
        quantity: 1,
        unitPrice: 25,
      }),
      (error) => error.code === 'ITEM_NOT_FOUND',
    );
    assert.throws(
      () => database.sellInventoryItem(seller.id, {
        inventoryItemId: stack.id,
        quantity: 2,
        unitPrice: 25,
      }),
      (error) => error.code === 'ITEM_INSUFFICIENT',
    );
    assert.equal(database.getCharacter(seller.id).gold, 75);
    assert.equal(database.getInventory(seller.id).length, 2);
  } finally {
    database.close();
  }
});

test('任务接取防重，击杀奖励与任务进度同事务持久化', () => {
  const database = new GameDatabase(':memory:');
  try {
    const character = createCharacter(database, 'Quester', { gold: 20 });
    const accepted = database.acceptQuest(character.id, {
      questId: 'sandbox-frontier-trial',
      progress: { kills: 0 },
      now: 1_800_000_002_000,
    });
    assert.equal(accepted.quest.status, 'active');
    assert.deepEqual(accepted.quest.progress, { kills: 0 });
    assert.equal(accepted.quests.length, 1);

    assert.throws(
      () => database.acceptQuest(character.id, {
        questId: 'sandbox-frontier-trial',
        progress: { kills: 0 },
      }),
      (error) => error.code === 'QUEST_ALREADY_ACCEPTED',
    );

    const persisted = database.applyCombatReward(
      character.id,
      runtimeState(character, {
        gold: character.gold + 30,
        xp: character.xp + 12,
      }),
      [],
      {},
      24,
      {
        questId: 'sandbox-frontier-trial',
        status: 'ready',
        progress: { kills: 3 },
        now: 1_800_000_003_000,
      },
    );
    assert.equal(persisted.character.gold, 50);
    assert.equal(persisted.character.xp, 12);
    assert.equal(persisted.quest.status, 'ready');
    assert.deepEqual(persisted.quest.progress, { kills: 3 });
    assert.equal(persisted.quest.readyAt, 1_800_000_003_000);

    const legacy = database.applyCombatReward(
      character.id,
      runtimeState(persisted.character, { xp: 14 }),
      [],
      {},
      24,
    );
    assert.equal(legacy.quest, null);
    assert.equal(legacy.character.xp, 14);
  } finally {
    database.close();
  }
});

test('背满掉落导致整笔回滚，不推进任务或角色数值', () => {
  const database = new GameDatabase(':memory:');
  try {
    const character = createCharacter(database, 'Fullbag', {
      gold: 40,
      inventorySlots: 1,
    });
    database.addInventoryItems(
      character.id,
      [{ itemKey: '1001', quantity: 1 }],
      { 1001: { stackable: false, maxStack: 1 } },
      1,
    );
    database.acceptQuest(character.id, {
      questId: 'sandbox-frontier-trial',
      progress: { kills: 2 },
      now: 1_800_000_004_000,
    });

    assert.throws(
      () => database.applyCombatReward(
        character.id,
        runtimeState(character, {
          gold: character.gold + 99,
          xp: character.xp + 88,
        }),
        [{ itemKey: '1003', quantity: 1 }],
        { 1003: { stackable: false, maxStack: 1 } },
        1,
        {
          questId: 'sandbox-frontier-trial',
          status: 'ready',
          progress: { kills: 3 },
          now: 1_800_000_004_500,
        },
      ),
      (error) => error.code === 'INVENTORY_FULL',
    );

    const unchanged = database.getCharacter(character.id);
    assert.equal(unchanged.gold, 40);
    assert.equal(unchanged.xp, 0);
    const [quest] = database.getCharacterQuests(character.id);
    assert.equal(quest.status, 'active');
    assert.deepEqual(quest.progress, { kills: 2 });
    assert.equal(quest.readyAt, null);
    assert.equal(database.getInventory(character.id).length, 1);
  } finally {
    database.close();
  }
});

test('只有 ready 任务可以领奖，奖励与状态更新只落一次', () => {
  const database = new GameDatabase(':memory:');
  try {
    const character = createCharacter(database, 'Turner', { gold: 10 });
    database.acceptQuest(character.id, {
      questId: 'sandbox-frontier-trial',
      progress: { kills: 0 },
      now: 1_800_000_005_000,
    });
    assert.throws(
      () => database.turnInQuest(character.id, {
        questId: 'sandbox-frontier-trial',
        state: runtimeState(character, { gold: 130 }),
        now: 1_800_000_005_100,
      }),
      (error) => error.code === 'QUEST_NOT_READY',
    );
    assert.equal(database.getCharacter(character.id).gold, 10);

    const combat = database.applyCombatReward(
      character.id,
      runtimeState(character),
      [],
      {},
      24,
      {
        questId: 'sandbox-frontier-trial',
        status: 'ready',
        progress: { kills: 3 },
        now: 1_800_000_005_200,
      },
    );
    const yielded = database.turnInQuest(character.id, {
      questId: 'sandbox-frontier-trial',
      state: runtimeState(combat.character, { gold: 130, xp: 80 }),
      now: 1_800_000_005_300,
    });
    assert.equal(yielded.quest.status, 'rewarded');
    assert.equal(yielded.quest.rewardedAt, 1_800_000_005_300);
    assert.equal(yielded.character.gold, 130);
    assert.equal(yielded.character.xp, 80);
    assert.equal(yielded.inventory.length, 0);

    assert.throws(
      () => database.turnInQuest(character.id, {
        questId: 'sandbox-frontier-trial',
        state: runtimeState(yielded.character, { gold: 250 }),
        now: 1_800_000_005_400,
      }),
      (error) => error.code === 'QUEST_ALREADY_REWARDED',
    );
    assert.throws(
      () => database.acceptQuest(character.id, {
        questId: 'sandbox-frontier-trial',
        progress: { kills: 0 },
      }),
      (error) => error.code === 'QUEST_ALREADY_REWARDED',
    );
    assert.equal(database.getCharacter(character.id).gold, 130);
    assert.equal(database.getCharacterQuests(character.id)[0].status, 'rewarded');
  } finally {
    database.close();
  }
});
