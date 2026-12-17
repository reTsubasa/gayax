import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import test from 'node:test';

import { WebSocket } from 'ws';

import { createApplication } from '../src/server.js';

async function request(baseUrl, path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  return { response, data };
}

async function register(baseUrl, username) {
  const { response, data } = await request(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username,
      displayName: username,
      password: 'test-password-123',
    },
  });
  assert.equal(response.status, 201);
  return data;
}

async function createCharacter(baseUrl, token, name) {
  const { response, data } = await request(baseUrl, '/api/characters', {
    method: 'POST',
    token,
    body: {
      name,
      color: '#65d6c4',
    },
  });
  assert.equal(response.status, 201);
  return data.character;
}

async function waitUntil(predicate, timeoutMs = 2_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await predicate()) return;
    await delay(20);
  }
  throw new Error('条件在超时前未满足');
}

async function connectCharacter(websocketUrl, ticket) {
  const ws = new WebSocket(websocketUrl);
  const ready = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.terminate();
      reject(new Error('等待 session.ready 超时'));
    }, 3_000);
    ws.once('open', () => {
      ws.send(JSON.stringify({
        v: 1,
        type: 'session.redeem',
        seq: 1,
        payload: { ticket },
      }));
    });
    ws.on('message', (raw) => {
      const message = JSON.parse(raw.toString('utf8'));
      if (message.type === 'session.ready') {
        clearTimeout(timer);
        resolve(message);
      } else if (message.type === 'error') {
        clearTimeout(timer);
        reject(new Error(message.payload?.message || '入场失败'));
      }
    });
    ws.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
  return { ws, ready };
}

async function closeSocket(ws) {
  if (ws.readyState === WebSocket.CLOSED) return;
  const closed = new Promise((resolve) => ws.once('close', resolve));
  ws.close(1000, 'test_finished');
  await closed;
}

test('角色删除校验归属并级联清理背包、任务、聊天与票据', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const owner = await register(baseUrl, 'delete_owner');
    const stranger = await register(baseUrl, 'delete_stranger');
    const character = await createCharacter(baseUrl, owner.token, '待删角色');
    const now = Date.now();

    const ticket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token: owner.token,
      body: { characterId: character.id },
    });
    assert.equal(ticket.response.status, 201);
    app.database.saveChat(character.worldId, character.id, '待清理聊天', now);
    app.database.db
      .prepare(
        `INSERT INTO character_quests
         (character_id, quest_id, status, progress_json, accepted_at, updated_at)
         VALUES (?, ?, 'active', '{}', ?, ?)`,
      )
      .run(character.id, 'delete-test-quest', now, now);
    assert.ok(app.database.getInventory(character.id).length > 0);

    const anonymous = await request(
      baseUrl,
      `/api/characters/${character.id}`,
      { method: 'DELETE' },
    );
    assert.equal(anonymous.response.status, 401);

    const wrongOwner = await request(
      baseUrl,
      `/api/characters/${character.id}`,
      { method: 'DELETE', token: stranger.token },
    );
    assert.equal(wrongOwner.response.status, 404);
    assert.equal(wrongOwner.data.error.code, 'CHARACTER_NOT_FOUND');
    assert.ok(app.database.getCharacter(character.id, owner.user.id));

    const deleted = await request(
      baseUrl,
      `/api/characters/${character.id}`,
      { method: 'DELETE', token: owner.token },
    );
    assert.equal(deleted.response.status, 200);
    assert.deepEqual(deleted.data, {
      ok: true,
      deletedCharacterId: character.id,
    });

    const roster = await request(baseUrl, '/api/characters', {
      token: owner.token,
    });
    assert.equal(roster.response.status, 200);
    assert.equal(roster.data.characters.length, 0);
    for (const table of [
      'inventory_items',
      'character_quests',
      'chat_messages',
      'tickets',
    ]) {
      const count = app.database.db
        .prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE character_id = ?`)
        .get(character.id).count;
      assert.equal(count, 0, `${table} 应随角色删除而清理`);
    }

    const stage = await request(
      baseUrl,
      `/api/characters/${character.id}/stage`,
      { token: owner.token },
    );
    assert.equal(stage.response.status, 404);
    const repeatedDelete = await request(
      baseUrl,
      `/api/characters/${character.id}`,
      { method: 'DELETE', token: owner.token },
    );
    assert.equal(repeatedDelete.response.status, 404);
  } finally {
    await app.close();
  }
});

test('在线角色拒绝删除，退出世界后可以删除且未兑换票据一并失效', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  let socket;
  try {
    const account = await register(baseUrl, 'delete_online');
    const character = await createCharacter(baseUrl, account.token, '在线角色');
    const firstTicket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token: account.token,
      body: { characterId: character.id },
    });
    assert.equal(firstTicket.response.status, 201);
    const entered = await connectCharacter(
      websocketUrl,
      firstTicket.data.ticket,
    );
    socket = entered.ws;
    assert.equal(entered.ready.payload.selfId, character.id);

    const pendingTicket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token: account.token,
      body: { characterId: character.id },
    });
    assert.equal(pendingTicket.response.status, 201);

    const onlineDelete = await request(
      baseUrl,
      `/api/characters/${character.id}`,
      { method: 'DELETE', token: account.token },
    );
    assert.equal(onlineDelete.response.status, 409);
    assert.equal(onlineDelete.data.error.code, 'CHARACTER_ONLINE');
    assert.ok(app.database.getCharacter(character.id, account.user.id));

    await closeSocket(socket);
    socket = null;
    await waitUntil(() => !app.hub.isCharacterOnline(character.id));

    const deleted = await request(
      baseUrl,
      `/api/characters/${character.id}`,
      { method: 'DELETE', token: account.token },
    );
    assert.equal(deleted.response.status, 200);
    assert.equal(deleted.data.ok, true);
    assert.equal(
      app.database.db
        .prepare('SELECT COUNT(*) AS count FROM tickets WHERE character_id = ?')
        .get(character.id).count,
      0,
    );
  } finally {
    if (socket && socket.readyState !== WebSocket.CLOSED) {
      await closeSocket(socket).catch(() => {});
    }
    await app.close();
  }
});
