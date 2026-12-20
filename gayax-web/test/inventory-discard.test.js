import test from 'node:test';
import assert from 'node:assert/strict';
import { createApplication } from '../src/server.js';

test('丢弃单件、保护穿戴装备、拒绝过期数量和其他角色物品', async () => {
  const app = createApplication({ dbPath: ':memory:' });
  const address = await app.listen(0, '127.0.0.1');
  try {
    const database = app.database;
    database.db.exec(`
      INSERT INTO users (id,username,display_name,password_salt,password_hash,created_at)
        VALUES (1,'fixture','fixture','','',1);
      INSERT INTO characters (id,user_id,world_id,name,color,x,y,saved_at,created_at)
        VALUES (1,1,'299','one','red',1,1,1,1),(2,1,'299','two','red',1,1,1,1);
      INSERT INTO inventory_items (id,character_id,item_key,quantity,slot,equipped_slot,acquired_at,updated_at)
        VALUES (1,1,'1206',2,1,NULL,1,1),(2,1,'1206',1,2,'weapon_R',1,1),(3,2,'1206',1,1,NULL,1,1);
    `);
    const { token } = database.createSession(1, 60000);
    const discard = (inventoryItemId, expectedQuantity) => fetch(
      'http://127.0.0.1:' + address.port + '/api/inventory/discard', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: 1, inventoryItemId, expectedQuantity }),
      },
    );
    assert.equal((await discard(2, 1)).status, 409);
    assert.equal((await discard(3, 1)).status, 404);
    const first = await discard(1, 2);
    assert.equal(first.status, 200);
    assert.equal((await first.json()).items.find(item => item.id === 1).quantity, 1);
    assert.equal((await discard(1, 2)).status, 409);
    assert.equal((await discard(1, 1)).status, 200);
    assert.equal((await discard(1, 1)).status, 404);
    assert.deepEqual(database.getInventory(1).map(item => item.id), [2]);
    assert.deepEqual(database.getInventory(2).map(item => item.id), [3]);
  } finally {
    await app.close();
  }
});
