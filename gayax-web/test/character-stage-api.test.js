import assert from 'node:assert/strict';
import test from 'node:test';

import { createApplication } from '../src/server.js';

async function request(baseUrl, path, {
  method = 'GET',
  token,
  body,
} = {}) {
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

async function register(baseUrl, username) {
  const result = await request(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username,
      displayName: username,
      password: 'test-password-123',
    },
  });
  assert.equal(result.status, 201);
  return result.data.token;
}

test('角色 3D 舞台接口返回真实外观、装备挂点、世界并隔离账号', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const ownerToken = await register(baseUrl, 'stage_owner');
    const rivalToken = await register(baseUrl, 'stage_rival');

    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token: ownerToken,
      body: {
        name: '舞台守卫',
        color: '#65d6c4',
        raceId: 1,
        classId: 1,
        genderId: 1,
      },
    });
    assert.equal(created.status, 201);
    const character = created.data.character;
    assert.equal(character.worldId, '199');

    const unauthorized = await request(
      baseUrl,
      `/api/characters/${character.id}/stage`,
    );
    assert.equal(unauthorized.status, 401);
    assert.equal(unauthorized.data.error.code, 'AUTH_REQUIRED');

    const withheld = await request(
      baseUrl,
      `/api/characters/${character.id}/stage`,
      { token: rivalToken },
    );
    assert.equal(withheld.status, 404);
    assert.equal(withheld.data.error.code, 'CHARACTER_NOT_FOUND');

    const missing = await request(baseUrl, '/api/characters/999999/stage', {
      token: ownerToken,
    });
    assert.equal(missing.status, 404);
    assert.equal(missing.data.error.code, 'CHARACTER_NOT_FOUND');

    const stage = await request(
      baseUrl,
      `/api/characters/${character.id}/stage`,
      { token: ownerToken },
    );
    assert.equal(stage.status, 200);
    assert.equal(stage.data.character.id, character.id);
    assert.equal(stage.data.world.id, '199');
    assert.equal(stage.data.world.starterVillage.id, 'gerania-图本萨');
    assert.ok(stage.data.world.terrain.mapWidth > 0);
    assert.ok(stage.data.world.terrain.mapHeight > 0);
    assert.ok(stage.data.appearance);
    assert.equal(stage.data.appearance.schema, 1);
    assert.ok(stage.data.appearance.visibleGroups.includes('Body'));
    assert.deepEqual(
      stage.data.appearance.weaponAttachments.map((entry) => [
        entry.itemName,
        entry.visible,
        entry.webRenderReady,
        entry.targetBoneName,
      ]),
      [
        ['旅行者盾', true, true, 'Dummy_shield'],
        ['旅行者短剑', true, true, 'Dummy_weapon_r'],
      ],
    );

    const unequipped = await request(baseUrl, '/api/inventory/unequip', {
      method: 'POST',
      token: ownerToken,
      body: {
        characterId: character.id,
        equipSlot: 'weapon_R',
      },
    });
    assert.equal(unequipped.status, 200);

    const updatedStage = await request(
      baseUrl,
      `/api/characters/${character.id}/stage`,
      { token: ownerToken },
    );
    assert.equal(updatedStage.status, 200);
    assert.equal(
      updatedStage.data.appearance.weaponAttachments.some(
        (entry) => entry.itemName === '旅行者短剑',
      ),
      false,
    );
    assert.deepEqual(
      updatedStage.data.appearance.weaponAttachments.map((entry) => entry.itemName),
      ['旅行者盾'],
    );
  } finally {
    await app.close();
  }
});

test('建角预览接口返回真实装备外观与所选新手村舞台世界', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const token = await register(baseUrl, 'stage_preview');
    const selection = {
      raceId: 3,
      classId: 6,
      genderId: 2,
      statAllocation: {
        STR: 0,
        DEX: 0,
        VIT: 0,
        MET: 30,
        CHA: 0,
      },
    };

    const unauthorized = await request(baseUrl, '/api/character-preview', {
      method: 'POST',
      body: selection,
    });
    assert.equal(unauthorized.status, 401);

    const preview = await request(baseUrl, '/api/character-preview', {
      method: 'POST',
      token,
      body: selection,
    });
    assert.equal(preview.status, 200);
    assert.equal(preview.data.stageWorld.id, '399');
    assert.equal(preview.data.stageWorld.starterVillage.id, 'elrunie-兰蒂');
    assert.ok(preview.data.stageWorld.terrain.mapWidth > 0);
    assert.ok(preview.data.appearance);
    assert.ok(preview.data.appearance.visibleGroups.includes('Robebody'));
    const staff = preview.data.appearance.weaponAttachments.find(
      (entry) => entry.itemName === '旅行者手杖',
    );
    assert.ok(staff);
    assert.equal(staff.visible, true);
    assert.equal(staff.webRenderReady, true);
    assert.equal(staff.targetBoneName, 'Dummy_weapon_r');

    const explicitPreview = await request(baseUrl, '/api/character-preview', {
      method: 'POST',
      token,
      body: {
        ...selection,
        starterVillageId: 'gerania-图本萨',
      },
    });
    assert.equal(explicitPreview.status, 200);
    assert.equal(explicitPreview.data.stageWorld.id, '199');
    assert.equal(
      explicitPreview.data.stageWorld.starterVillage.id,
      'gerania-图本萨',
    );
    assert.equal(explicitPreview.data.origin.realmId, 1);
    assert.equal(explicitPreview.data.origin.raceRealmId, 3);
    assert.equal(explicitPreview.data.origin.starterVillage.id, 'gerania-图本萨');
  } finally {
    await app.close();
  }
});
