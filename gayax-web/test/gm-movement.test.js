import assert from 'node:assert/strict';
import test from 'node:test';
import { GameHub } from '../src/realtime.js';
import { GameDatabase } from '../src/db.js';

test('GM 倍率只应用于当前角色的最终移速，重复计算和撤销时都不叠加', () => {
  const hub = Object.create(GameHub.prototype);
  hub.config = { moveSpeed: 100 };
  const normal = { userId: 1, id: 1, hp: 100, maxHp: 100, itemsWeight: 0 };
  const gm = { ...normal, id: 2, isGm: true };
  for (const hp of [100, 14, 100]) {
    normal.hp = hp;
    gm.hp = hp;
    const expected = hub.moveSpeedForEntity(normal);
    assert.ok(expected > 0);
    for (let tick = 0; tick < 20; tick++) {
      assert.equal(hub.moveSpeedForEntity(gm), expected * 10);
      assert.equal(gm.moveSpeed, expected * 10);
      assert.equal(gm.worldUnitsPerSecond, expected * 10);
    }
    assert.equal(hub.moveSpeedForEntity(normal), expected);
  }
  gm.isGm = false;
  assert.equal(hub.moveSpeedForEntity(gm), hub.moveSpeedForEntity(normal));
});

test('GM 字段默认关闭且可重复迁移', () => {
  const database = new GameDatabase(':memory:');
  try {
    const db = database.db;
    const column = db.prepare('PRAGMA table_info(characters)').all()
      .find(entry => entry.name === 'is_gm');
    assert.equal(column.dflt_value, '0');
    assert.equal(column.notnull, 1);
    database.migrate();
    assert.equal(db.prepare('PRAGMA table_info(characters)').all()
      .filter(entry => entry.name === 'is_gm').length, 1);
  } finally {
    database.db.close();
  }
});
