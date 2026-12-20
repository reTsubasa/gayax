import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ITEM_CARD_CONTEXTS,
  buildItemCardModel,
} from '../public/item-card.js';
import { getItem } from '../src/game-data.js';
import { GameHub } from '../src/realtime.js';
import { createApplication } from '../src/server.js';

function actionKinds(model) {
  return model.actions.map((action) => action.kind);
}

test('REST 与实时库存载荷使用同一可用能力判定', async () => {
  const app = createApplication({ dbPath: ':memory:' });
  const address = await app.listen(0, '127.0.0.1');
  try {
    app.database.db.exec(`
      INSERT INTO users (id,username,display_name,password_salt,password_hash,created_at)
        VALUES (1,'inventory_capability','inventory_capability','','',1);
      INSERT INTO characters (id,user_id,world_id,name,color,x,y,saved_at,created_at)
        VALUES (1,1,'299','capability','red',1,1,1,1);
      INSERT INTO inventory_items
        (id,character_id,item_key,quantity,slot,equipped_slot,acquired_at,updated_at)
        VALUES
          (1,1,'1692',1,1,NULL,1,1),
          (2,1,'1731',1,2,NULL,1,1),
          (3,1,'2030',1,3,NULL,1,1);
    `);
    const { token } = app.database.createSession(1, 60_000);
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/inventory?characterId=1`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    assert.equal(response.status, 200);
    const restRows = (await response.json()).items;
    assert.deepEqual(
      restRows.map((row) => [Number(row.itemKey), row.usable]),
      [[1692, true], [1731, false], [2030, false]],
    );

    const hub = new GameHub(app.database, { logger: { error() {} } });
    const realtimeRows = hub.buildShopPayload(
      { entity: { id: 1 } },
      21,
    ).inventory;
    assert.deepEqual(
      realtimeRows.map((row) => [Number(row.itemKey), row.usable]),
      restRows.map((row) => [Number(row.itemKey), row.usable]),
    );
  } finally {
    await app.close();
  }
});

test('物品卡按服务端 usable 显式能力显示使用动作并兼容缺省载荷', () => {
  const scroll = getItem(1692);
  const baseEntry = {
    id: 41,
    itemId: 1692,
    itemKey: 1692,
    quantity: 1,
    item: scroll,
  };
  const modelFor = (entry) => buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry,
    item: scroll,
  });

  assert.deepEqual(
    actionKinds(modelFor({ ...baseEntry, usable: false })),
    ['discard'],
  );
  assert.deepEqual(
    actionKinds(modelFor({ ...baseEntry, usable: true })),
    ['use', 'discard'],
  );
  assert.deepEqual(
    actionKinds(modelFor(baseEntry)),
    ['use', 'discard'],
  );

  const unresolved = getItem(1731);
  assert.deepEqual(
    actionKinds(buildItemCardModel({
      context: ITEM_CARD_CONTEXTS.INVENTORY,
      entry: {
        ...baseEntry,
        id: 42,
        itemId: 1731,
        itemKey: 1731,
        usable: false,
        item: unresolved,
      },
      item: unresolved,
    })),
    ['discard'],
  );
});
