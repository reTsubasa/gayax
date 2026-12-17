import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ACTOR_DYNAMIC_COLOR_BLEND_MODE,
  ACTOR_DYNAMIC_COLOR_RULES_SOURCE,
  DEFAULT_ACTOR_DYNAMIC_COLOR,
  resolveActorDynamicColors,
} from '../public/world-renderer.js';
import { deriveCharacterAppearance } from '../src/character-appearance.js';
import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function near(actual, expected, epsilon = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

async function request(baseUrl, pathname, {
  method = 'GET',
  token,
  body,
} = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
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

test('角色动态颜色只接受已解析且非零索引并映射到可见 primitive 组', () => {
  const colors = resolveActorDynamicColors({
    appearance: {
      visibleGroupDetails: [
        { visualSlot: 12, group: 'Gloves01' },
        { visualSlot: 19, group: 'Mantle' },
      ],
      colors: {
        body: {
          entries: [
            {
              targetVisualSlot: 19,
              targetSlotName: 'Mantle',
              index: 4,
              resolved: true,
              rgb: [255, 147, 153],
              hex: '#ff9399',
            },
            {
              targetVisualSlot: 12,
              targetSlotName: 'Gloves01',
              index: 0,
              resolved: true,
              rgb: [255, 255, 255],
              hex: '#ffffff',
              clearDefaultCertainty: 'unresolved',
            },
          ],
        },
        hairBeard: {
          entries: [
            {
              targetVisualSlot: 4,
              targetSlotName: 'Beard',
              index: 2,
              resolved: false,
              rgb: null,
              hex: null,
            },
          ],
        },
      },
    },
  });
  assert.deepEqual([...colors.keys()], ['Mantle']);
  const mantle = colors.get('Mantle');
  assert.equal(mantle.colorIndex, 4);
  assert.equal(mantle.hex, '#ff9399');
  assert.equal(mantle.rulesSource, ACTOR_DYNAMIC_COLOR_RULES_SOURCE);
  assert.equal(mantle.blendMode, ACTOR_DYNAMIC_COLOR_BLEND_MODE);
  near(mantle.rgb[0], 1);
  near(mantle.rgb[1], 147 / 255);
  near(mantle.rgb[2], 153 / 255);
});

test('动态颜色解析容忍缺失结构、越界值与槽位映射回退', () => {
  assert.equal(resolveActorDynamicColors(null).size, 0);
  assert.equal(resolveActorDynamicColors({}).size, 0);
  assert.equal(resolveActorDynamicColors({
    appearance: { colors: { body: { entries: 'invalid' } } },
  }).size, 0);

  const fallback = resolveActorDynamicColors({
    appearance: {
      colors: {
        body: {
          entries: [{
            targetVisualSlot: 5,
            targetSlotName: 'Body',
            index: 7,
            resolved: true,
            rgb: [107, 81, 124],
            hex: '#6b517c',
          }],
        },
        face: {
          entries: [{
            targetVisualSlot: 21,
            targetSlotName: 'All',
            index: 4,
            resolved: true,
            rgb: [119, 198, 229],
            hex: '#77c6e5',
          }],
        },
      },
    },
  });
  assert.deepEqual([...fallback.keys()], ['Body', 'All']);
  near(fallback.get('Body').rgb[0], 107 / 255);
  near(fallback.get('All').rgb[1], 198 / 255);
  assert.deepEqual([...DEFAULT_ACTOR_DYNAMIC_COLOR], [1, 1, 1]);
});

test('角色片元着色器在光照前乘动态颜色，并保留未染色白色恒等值', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(source, /uniform vec3 uDynamicColor;/);
  assert.match(source, /vec3 surface = texel\.rgb \* uDynamicColor;/);
  assert.match(source, /vec3 color = surface \* \(ambient \+ diffuse \* 0\.64\);/);
  assert.match(source, /color \+= surface \* rim \* 0\.18;/);
  assert.match(source, /gl\.uniform3fv\(uniforms\.uDynamicColor, DEFAULT_ACTOR_DYNAMIC_COLOR\);/);
  assert.match(source, /appearanceColors\?\.get\(sub\.group\)\?\.rgb/);
});

test('物品实例颜色迁移、SQLite 持久化并进入外观与 GPU 染色输入', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'dynamic_color_tester',
        displayName: '染色测试',
        password: 'dynamic-color-password',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;
    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: '赤焰披风客',
        color: '#65d6c4',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: 'gerania-图本萨',
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const character = created.data.character;
    app.database.addInventoryItems(
      character.id,
      [{ itemKey: '1214', quantity: 1 }],
      { 1214: { stackable: false, maxStack: 1 } },
      24,
    );
    const before = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    const cape = before.data.items.find((item) => item.itemId === 1214);
    assert.equal(cape.instanceColor, 0);

    const updated = app.database.setInventoryItemInstanceColor(
      character.id,
      cape.id,
      5,
    );
    assert.equal(updated.instance_color, 5);
    const equipped = await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token,
      body: {
        characterId: character.id,
        inventoryItemId: cape.id,
        equipSlot: 'surcoat',
      },
    });
    assert.equal(equipped.status, 200, JSON.stringify(equipped.data));
    const after = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    const persistedCape = after.data.items.find((item) => item.itemId === 1214);
    assert.equal(persistedCape.instanceColor, 5);
    const appearance = deriveCharacterAppearance({
      character,
      inventory: after.data.items,
    });
    const mantleColor = appearance.colors.body.find(
      (entry) => entry.targetSlotName === 'Mantle',
    );
    assert.equal(mantleColor.index, 5);
    const dynamicColors = resolveActorDynamicColors({
      appearance,
    });
    assert.equal(dynamicColors.get('Mantle').colorIndex, 5);
    assert.ok(dynamicColors.get('Mantle').rgb[2] > dynamicColors.get('Mantle').rgb[0]);
    assert.throws(
      () => app.database.setInventoryItemInstanceColor(character.id, cape.id, 64),
      /0–63/,
    );
  } finally {
    await app.close();
  }
});
