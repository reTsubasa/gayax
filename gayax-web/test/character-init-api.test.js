import assert from 'node:assert/strict';
import test from 'node:test';

import { createApplication } from '../src/server.js';
import { getStarterVillages } from '../src/travel-network.js';

async function request(baseUrl, path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    status: response.status,
    data: await response.json(),
  };
}

test('建角选项、真实初始资源、默认装备归档与角色初始化接口端到端一致', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const unauthorized = await request(baseUrl, '/api/character-options');
    assert.equal(unauthorized.status, 401);

    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'init_tester',
        displayName: '建角测试',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;

    const options = await request(baseUrl, '/api/character-options', { token });
    assert.equal(options.status, 200);
    assert.equal(options.data.races.length, 8);
    assert.equal(options.data.classes.length, 8);
    assert.equal(options.data.genders.length, 3);
    assert.equal(options.data.resources.length, 64);
    assert.equal(Object.keys(options.data.defaultItems.catalog).length, 43);
    assert.equal(options.data.races[0].name, '蛮族');
    assert.equal(options.data.races[0].realmId, 1);
    assert.equal(options.data.races[0].starterVillageId, 'gerania-图本萨');
    assert.equal(options.data.races[2].starterVillageId, 'elrunie-兰蒂');
    assert.equal(options.data.races[5].starterVillageId, 'esfargo-维奥瓦');
    assert.equal(options.data.classes[5].name, '法师');
    assert.equal(options.data.genders[1].name, '女性');
    assert.equal(options.data.inventorySlots, 24);
    assert.match(options.data.races[2].description, /魔法|精神/);
    assert.match(options.data.classes[5].description, /魔法/);
    assert.equal(options.data.summary.counts.resources, 64);
    assert.equal(options.data.summary.counts.defaultItemCatalog, 43);

    const archive = await request(baseUrl, '/api/character-init', { token });
    assert.equal(archive.status, 200);
    assert.equal(archive.data.tables.factionGroup.rows.length, 156);
    assert.equal(archive.data.tables.spell.rows.length, 36);
    assert.equal(archive.data.summary.counts.factionRelations, 64);

    const worldSelection = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        worldId: '120',
        name: '绕过三村',
        color: '#7cb8ff',
        raceId: 3,
        classId: 6,
        genderId: 2,
        statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
      },
    });
    assert.equal(worldSelection.status, 400);
    assert.equal(worldSelection.data.error.code, 'WORLD_SELECTION_NOT_ALLOWED');

    const forgedPosition = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        x: 1,
        y: 2,
        name: '越权坐标',
        color: '#7cb8ff',
        raceId: 3,
        classId: 6,
        genderId: 2,
        statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
      },
    });
    assert.equal(forgedPosition.status, 400);
    assert.equal(forgedPosition.data.error.code, 'CLIENT_POSITION_NOT_ALLOWED');

    const invalidStarter = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        starterVillageId: 'not-a-village',
        name: '错村旅人',
        color: '#7cb8ff',
        raceId: 3,
        classId: 6,
        genderId: 2,
        statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
      },
    });
    assert.equal(invalidStarter.status, 400);
    assert.equal(invalidStarter.data.error.code, 'INVALID_STARTER_VILLAGE');

    const explicitStarter = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        starterVillageId: getStarterVillages()[0].id,
        name: '北境精灵',
        color: '#7cb8ff',
        raceId: 3,
        classId: 6,
        genderId: 2,
        statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
      },
    });
    assert.equal(explicitStarter.status, 201);
    assert.equal(explicitStarter.data.character.worldId, '199');
    assert.deepEqual(
      {
        x: explicitStarter.data.character.x,
        y: explicitStarter.data.character.y,
      },
      { x: 1038, y: 13035.6015625 },
    );
    assert.equal(explicitStarter.data.character.origin.realmId, 1);
    assert.equal(explicitStarter.data.character.origin.raceRealmId, 3);
    assert.equal(
      explicitStarter.data.character.origin.starterVillage.id,
      'gerania-图本萨',
    );

    const invalidAllocation = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        starterVillageId: getStarterVillages()[0].id,
        name: '点错旅人',
        color: '#7cb8ff',
        raceId: 3,
        classId: 6,
        genderId: 2,
        statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 29, CHA: 0 },
      },
    });
    assert.equal(invalidAllocation.status, 400);
    assert.equal(invalidAllocation.data.error.code, 'INVALID_CHARACTER_OPTIONS');
    assert.match(invalidAllocation.data.error.message, /30/);

    const preview = await request(baseUrl, '/api/character-preview', {
      method: 'POST',
      token,
      body: {
        starterVillageId: getStarterVillages()[0].id,
        raceId: 3,
        classId: 6,
        genderId: 2,
        statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
      },
    });
    assert.equal(preview.status, 200);
    assert.equal(preview.data.race.name, '精灵');
    assert.equal(preview.data.class.name, '法师');
    assert.equal(preview.data.origin.starterVillage.id, 'gerania-图本萨');
    assert.equal(preview.data.stageWorld.id, '199');
    assert.deepEqual(preview.data.resources, { hp: 156, mp: 156, sp: 38 });
    assert.equal(preview.data.defaultItems.length, 6);
    assert.deepEqual(preview.data.skillIds, [20, 41]);

    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: '星辉术士',
        color: '#7cb8ff',
        raceId: 3,
        classId: 6,
        genderId: 2,
        statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
      },
    });
    assert.equal(created.status, 201);
    const { character } = created.data;
    assert.equal(character.worldId, '399');
    assert.deepEqual(
      { x: character.x, y: character.y },
      { x: 3830, y: 1375 },
    );
    assert.equal(character.origin.realmId, 3);
    assert.equal(character.origin.starterVillage.id, 'elrunie-兰蒂');
    assert.equal(character.raceId, 3);
    assert.equal(character.classId, 6);
    assert.equal(character.genderId, 2);
    assert.equal(character.race.name, '精灵');
    assert.equal(character.class.name, '法师');
    assert.equal(character.gender.name, '女性');
    assert.deepEqual(character.initialization.stats, {
      STR: 60,
      DEX: 95,
      VIT: 55,
      MET: 135,
      CHA: 55,
    });
    assert.deepEqual(character.initialization.resources, {
      hp: 156,
      mp: 156,
      sp: 38,
    });
    assert.equal(character.hp, 156);
    assert.equal(character.maxHp, 156);
    assert.equal(character.mp, 156);
    assert.equal(character.maxMp, 156);
    assert.equal(character.sp, 38);
    assert.equal(character.maxSp, 38);
    assert.deepEqual(character.initialization.skillIds, [20, 41]);
    assert.equal(character.initialization.spellbook.slots[1].spellIds[0], 2511);
    assert.equal(character.initialization.shortcut.slots[9], 3001);
    assert.equal(character.initialization.factionRelationSummary.total, 200);

    const inventory = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    assert.equal(inventory.status, 200);
    assert.equal(inventory.data.items.length, 6);
    assert.deepEqual(
      Object.fromEntries(
        inventory.data.items
          .filter((item) => item.equippedSlot)
          .map((item) => [item.equippedSlot, item.itemId]),
      ),
      {
        weapon_R: 1235,
        armor_legs: 1535,
        armor_chest: 1278,
        armor_feet: 1279,
      },
    );
    assert.deepEqual(
      inventory.data.items
        .filter((item) => !item.equippedSlot)
        .map((item) => item.itemId),
      [1250, 1254],
    );
    assert.equal(
      inventory.data.items.find((item) => item.itemId === 1235).item.name,
      '旅行者手杖',
    );

    const initialization = await request(
      baseUrl,
      `/api/characters/${character.id}/initialization`,
      { token },
    );
    assert.equal(initialization.status, 200);
    assert.equal(initialization.data.initialization.factionRelations.length, 200);
    assert.equal(initialization.data.initialization.defaultItems.length, 6);

    const second = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: '双剑狂战',
        color: '#ff8f70',
        raceId: 'woden',
        classId: 'slaughter',
        genderId: 'male',
      },
    });
    assert.equal(second.status, 201);
    const duelWield = await request(
      baseUrl,
      `/api/inventory?characterId=${second.data.character.id}`,
      { token },
    );
    assert.deepEqual(
      duelWield.data.items
        .filter((item) => item.itemId === 1206)
        .map((item) => item.equippedSlot)
        .sort(),
      ['weapon_L', 'weapon_R'],
    );
  } finally {
    await app.close();
  }
});

test('建角初始化失败时整笔事务回滚，不遗留角色或背包记录', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'transaction_tester',
        displayName: '事务测试',
        password: 'test-password-123',
      },
    });
    const token = registration.data.token;
    const before = app.database.db
      .prepare('SELECT COUNT(*) AS count FROM characters')
      .get().count;
    try {
      app.database.createCharacter({
        userId: registration.data.user.id,
        worldId: '120',
        name: '损坏初始',
        color: '#65d6c4',
        spawn: { x: 1, y: 2 },
        maxPerWorld: 3,
        initialization: {
          raceId: 1,
          classId: 1,
          genderId: 1,
          resources: { hp: 100, mp: 50, sp: 50 },
          defaultItems: [{ itemId: 1206 }],
          equipped: { weapon_R: 1206, weapon_L: 1206 },
        },
      });
      assert.fail('expected unmatched equipped slot to fail');
    } catch (error) {
      assert.match(error.message, /初始装备槽位缺少对应物品实例/);
    }
    assert.equal(
      app.database.db.prepare('SELECT COUNT(*) AS count FROM characters').get().count,
      before,
    );
    assert.equal(
      app.database.db.prepare('SELECT COUNT(*) AS count FROM inventory_items').get().count,
      0,
    );
    const list = await request(baseUrl, '/api/characters', { token });
    assert.equal(list.status, 200);
    assert.equal(list.data.characters.length, 0);
  } finally {
    await app.close();
  }
});

test('旧版占位角色不会伪装成原版种族、职业或初始化数据', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'legacy_tester',
        displayName: '旧角色测试',
        password: 'test-password-123',
      },
    });
    const token = registration.data.token;
    const legacy = app.database.createCharacter({
      userId: registration.data.user.id,
      worldId: '120',
      name: '旧占位角色',
      color: '#65d6c4',
      spawn: { x: 500, y: 500 },
      maxPerWorld: 3,
    });
    assert.equal(legacy.raceId, null);
    assert.equal(legacy.classId, null);
    assert.equal(legacy.genderId, null);
    assert.equal(legacy.creationSource, 'legacy-web-profile');
    assert.equal(legacy.initialState, null);

    const list = await request(baseUrl, '/api/characters', { token });
    assert.equal(list.status, 200);
    const listed = list.data.characters.find((item) => item.id === legacy.id);
    assert.equal(listed.raceId, null);
    assert.equal(listed.classId, null);
    assert.equal(listed.genderId, null);
    assert.equal(listed.creationSource, 'legacy-web-profile');
    assert.equal(listed.race, null);
    assert.equal(listed.class, null);
    assert.equal(listed.gender, null);
    assert.equal(listed.initialization, null);

    const initialization = await request(
      baseUrl,
      `/api/characters/${legacy.id}/initialization`,
      { token },
    );
    assert.equal(initialization.status, 200);
    assert.equal(initialization.data.character.race, null);
    assert.equal(initialization.data.character.class, null);
    assert.equal(initialization.data.character.gender, null);
    assert.equal(initialization.data.initialization, null);

    for (const name of ['旧占位二', '旧占位三']) {
      app.database.createCharacter({
        userId: registration.data.user.id,
        worldId: '120',
        name,
        color: '#65d6c4',
        spawn: { x: 500, y: 500 },
        maxPerWorld: 3,
      });
    }
    const original = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: '原版新角色',
        color: '#7cb8ff',
        raceId: 3,
        classId: 6,
        genderId: 2,
        statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
      },
    });
    assert.equal(original.status, 201);
    assert.equal(original.data.character.creationSource, 'gayax-character-init');
    assert.equal(original.data.character.raceId, 3);
    assert.equal(original.data.character.worldId, '399');
  } finally {
    await app.close();
  }
});
