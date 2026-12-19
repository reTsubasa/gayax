import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

import { WebSocket } from 'ws';

import { GameHub } from '../src/realtime.js';
import { createApplication } from '../src/server.js';
import { WORLDS } from '../src/worlds.js';

class SocketClient {
  constructor(url, ticket) {
    this.ws = new WebSocket(url);
    this.seq = 0;
    this.queue = [];
    this.waiters = [];
    this.closed = false;
    this.ws.on('message', (data) => this.onMessage(JSON.parse(data.toString('utf8'))));
    this.ws.on('close', () => {
      this.closed = true;
    });
    this.opened = new Promise((resolve, reject) => {
      this.ws.once('open', resolve);
      this.ws.once('error', reject);
    });
    this.ready = this.waitFor('session.ready', null, 4_000);
    // Rejected connections intentionally never receive session.ready.
    this.ready.catch(() => {});
    this.opened.then(() => this.send('session.redeem', { ticket })).catch(() => {});
  }

  send(type, payload = {}) {
    this.seq += 1;
    this.ws.send(JSON.stringify({ v: 1, type, seq: this.seq, payload }));
  }

  onMessage(message) {
    for (let index = 0; index < this.waiters.length; index += 1) {
      const waiter = this.waiters[index];
      if (waiter.type === message.type && (!waiter.predicate || waiter.predicate(message))) {
        this.waiters.splice(index, 1);
        clearTimeout(waiter.timer);
        waiter.resolve(message);
        return;
      }
    }
    this.queue.push(message);
  }

  waitFor(type, predicate = null, timeoutMs = 3_000) {
    const queuedIndex = this.queue.findIndex(
      (message) =>
        message.type === type && (!predicate || predicate(message)),
    );
    if (queuedIndex >= 0) {
      return Promise.resolve(this.queue.splice(queuedIndex, 1)[0]);
    }
    return new Promise((resolve, reject) => {
      const waiter = {
        type,
        predicate,
        resolve,
        timer: setTimeout(() => {
          const index = this.waiters.indexOf(waiter);
          if (index >= 0) {
            this.waiters.splice(index, 1);
          }
          reject(new Error(`Timed out waiting for ${type}`));
        }, timeoutMs),
      };
      this.waiters.push(waiter);
    });
  }

  async close() {
    if (this.closed || this.ws.readyState === WebSocket.CLOSED) {
      return;
    }
    const closed = new Promise((resolve) => this.ws.once('close', resolve));
    this.ws.close(1000, 'test_finished');
    await closed;
  }
}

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
  if (!response.ok) {
    throw new Error(`${response.status} ${data.error?.code}: ${data.error?.message}`);
  }
  return data;
}

async function createPlayer(app, baseUrl, username, characterName, color) {
  const registration = await request(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username,
      displayName: username,
      password: 'test-password-123',
    },
  });
  const created = await request(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      starterVillageId: 'gerania-图本萨',
      name: characterName,
      color,
    },
  });
  if (app) {
    const world = WORLDS.get('120');
    app.database.teleportCharacter(created.character.id, {
      worldId: world.id,
      x: world.spawn.x,
      y: world.spawn.y,
    });
  }
  return {
    token: registration.token,
    character: created.character,
  };
}

async function issueTicket(baseUrl, token, characterId) {
  return request(baseUrl, '/api/tickets', {
    method: 'POST',
    token,
    body: { characterId },
  });
}

function playerFrom(snapshot, id) {
  return snapshot.payload.players.find((player) => player.id === id);
}

async function waitUntil(check, timeoutMs = 3_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await check()) {
      return;
    }
    await delay(30);
  }
  throw new Error('Condition was not met before timeout');
}

test('two browser-equivalent clients see each other, move, chat and reconnect at saved position', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  let aliceSocket;
  let bobSocket;
  let aliceReconnect;

  try {
    const alice = await createPlayer(app, baseUrl, 'alice_01', '青岚', '#65d6c4');
    const bob = await createPlayer(app, baseUrl, 'bob_001', '暮雪', '#7cb8ff');
    const aliceTicket = await issueTicket(baseUrl, alice.token, alice.character.id);
    const bobTicket = await issueTicket(baseUrl, bob.token, bob.character.id);
    assert.equal(aliceTicket.world.id, '120');

    aliceSocket = new SocketClient(websocketUrl, aliceTicket.ticket);
    const aliceReady = await aliceSocket.ready;
    assert.equal(aliceReady.payload.selfId, alice.character.id);
    assert.equal(aliceReady.payload.world.name, '肯塔城堡');
    const startX = aliceReady.payload.self.x;
    assert.equal(aliceReady.payload.mobs.length, 77);
    const sourceMob = aliceReady.payload.mobs.find(
      (mob) => mob.spawnGroupId === 1200062,
    );
    const {
      hairStyle,
      beardStyle,
      hairColor,
      beardColor,
      height,
      modelScale,
      appearance,
      sourceZoneId,
      sourceTableX,
      sourceTableY,
      sourceTableZ,
      sourceTableRadius,
      sourceWorldX,
      sourceWorldY,
      sourceWorldZ,
      sourceX,
      sourceY,
      sourceZ,
      sourceHomeX,
      sourceHomeY,
      sourceHomeZ,
      presentationX,
      presentationY,
      presentationDeltaX,
      presentationDeltaY,
      presentationDisplacement,
      placementMode,
      placementSource,
      placementPolicy,
      placementSlotKey,
      ...sourceMobBase
    } = sourceMob;
    assert.deepEqual(sourceMobBase, {
      id: 'mob:1200062',
      spawnGroupId: 1200062,
      npcSpawnId: 12000620,
      mobId: 50067,
      name: '德斯尔勒',
      level: { min: 100, max: 120 },
      selectedLevel: 100,
      baseHp: 400,
      hp: 400,
      maxHp: 400,
      // Mob 50067 原表 ac=400；原版 0.05 缩放后当前 AC 为 20。
      armor: 20,
      // model 19 = 6，height 72，目标缺模型回退 struck 7：4.32 + 7。
      attackRange: 11.32,
      attackDelayMs: 2000,
      runSpeed: 127,
      baseRunSpeed: 127,
      hpSpeedModifier: 0,
      weightSpeedModifier: 0,
      positionTypeSpeedModifier: 0,
      moveSpeedModifier: 0,
      speedMod: 0,
      rawModSpeed: 127,
      rawMoveSpeed: 127,
      effectiveMoveSpeed: 127,
      worldUnitsPerSecond: 12.7,
      moveSpeed: 12.7,
      patrolPathId: 0,
      aiState: 'idle',
      aggroTargetId: null,
      dirX: 0,
      dirY: 0,
      x: 779.055,
      y: 1668.044,
      z: 32.36,
      resolvedZ: 32.36,
      resolutionReason: 'radius-zero-table-z',
      terrainZ: null,
      sampledWater: null,
      model: 19,
      mobType: 'humanoid',
      positionType: 'randomwalk',
      respawnSeconds: 333,
      roles: {},
      hasNpcRoles: false,
      sourceHeading: { spawnGroup: 72, npcSpawn: 0 },
      linkMobFlag: 0,
      linkMobRadius: 0,
      isLinkMob: false,
      isChief: false,
      memberIndex: 0,
      spawnOriginMode: 'center',
      materialization: 'weighted-npcspawn-group',
    });
    assert.deepEqual(
      {
        sourceZoneId,
        sourceTableX,
        sourceTableY,
        sourceTableZ,
        sourceTableRadius,
        sourceWorldX,
        sourceWorldY,
        sourceWorldZ,
        sourceX,
        sourceY,
        sourceZ,
        sourceHomeX,
        sourceHomeY,
        sourceHomeZ,
        presentationX,
        presentationY,
        presentationDeltaX,
        presentationDeltaY,
        presentationDisplacement,
        placementMode,
        placementSource,
        placementPolicy,
        placementSlotKey,
      },
      {
        sourceZoneId: 120,
        sourceTableX: 800.71,
        sourceTableY: 1703.898,
        sourceTableZ: 32.36,
        sourceTableRadius: 0,
        sourceWorldX: -2776.69,
        sourceWorldY: 47620,
        sourceWorldZ: 32.36,
        sourceX: 800.71,
        sourceY: 1703.898,
        sourceZ: 32.36,
        sourceHomeX: 800.71,
        sourceHomeY: 1703.898,
        sourceHomeZ: 32.36,
        presentationX: 779.055,
        presentationY: 1668.044,
        presentationDeltaX: -21.655,
        presentationDeltaY: -35.854,
        presentationDisplacement: 41.886,
        placementMode: 'relaxed-slot',
        placementSource: 'web-replica-temporary',
        placementPolicy: 'deterministic-anchored-disk-relaxation',
        placementSlotKey: 'mob:1200062',
      },
    );
    assert.equal(hairStyle, 0);
    assert.equal(beardStyle, 0);
    assert.equal(hairColor, 6);
    assert.equal(beardColor, 6);
    assert.equal(height, 72);
    assert.equal(modelScale, 0.72);
    assert.equal(appearance.schema, 1);
    assert.equal(appearance.source, 'gayax-web-npc-appearance-v1');
    assert.equal(appearance.rulesSource, 'web-replica-temporary');
    assert.equal(appearance.bindingCertainty, 'B-inferred');
    assert.equal(appearance.modelId, 'p0019');
    assert.deepEqual(appearance.visibleGroups, [
      'Hair01',
      'Head',
      'Ears',
      'Body',
      'Legs',
      'Feet',
      'Gloves01',
      'Boots',
    ]);
    assert.deepEqual(appearance.colors.hairBeard, [
      {
        targetVisualSlot: 1,
        targetSlotName: 'Hair01',
        sourceSlotName: 'hair',
        index: 6,
        resolved: true,
        hex: '#497570',
        rgb: [73, 117, 112],
        rulesSource: 'web-replica-temporary',
        bindingCertainty: 'B-inferred',
      },
    ]);
    assert.equal(appearance.colors.body.length, 3);
    assert.deepEqual(appearance.colors.face, []);
    assert.deepEqual(appearance.fieldBindings, {
      hairStyle: { raw: 0, group: 'Hair01' },
      beardStyle: { raw: 0, group: null },
      hairColor: { raw: 6, index: 6, group: 'Hair01' },
      beardColor: { raw: 6, index: null, group: null },
      height: { raw: 72, scale: 0.72 },
    });
    assert.deepEqual(appearance.unresolved, []);
    assert.deepEqual(
      appearance.fallbackReasons,
      ['BEARD_COLOR_WITHOUT_VISIBLE_BEARD'],
    );
    assert.equal(
      appearance.equipmentPolicy,
      'guaranteed-drop-equipment-snapshot',
    );
    assert.deepEqual(
      appearance.equippedSlots.map((entry) => [entry.slotName, entry.itemId]),
      [
        ['armor_chest', 1227],
        ['armor_feet', 1233],
        ['armor_legs', 1230],
      ],
    );
    assert.deepEqual(appearance.weaponAttachments, []);
    const functionalNpc = aliceReady.payload.mobs.find(
      (mob) => mob.spawnGroupId === 1200008,
    );
    assert.equal(functionalNpc.hasNpcRoles, true);
    assert.deepEqual(functionalNpc.roles, { itemEnchanterId: 1 });
    assert.ok(aliceReady.payload.players.every((player) => !String(player.id).startsWith('mob:')));
    const worldsWhileOnline = await request(baseUrl, '/api/worlds', {
      token: alice.token,
    });
    assert.equal(
      worldsWhileOnline.worlds.find((world) => world.id === '120').online,
      1,
    );

    bobSocket = new SocketClient(websocketUrl, bobTicket.ticket);
    await bobSocket.ready;

    const aliceSeesJoin = await aliceSocket.waitFor(
      'world.snapshot',
      (message) => message.payload.players.length === 2,
    );
    assert.ok(playerFrom(aliceSeesJoin, bob.character.id));
    const bobSeesBoth = await bobSocket.waitFor(
      'world.snapshot',
      (message) => message.payload.players.length === 2,
    );
    assert.ok(playerFrom(bobSeesBoth, alice.character.id));
    assert.equal(aliceSeesJoin.payload.mobs.length, 77);
    assert.equal(bobSeesBoth.payload.mobs.length, 77);
    assert.deepEqual(
      aliceSeesJoin.payload.mobs.map((mob) => mob.id),
      aliceReady.payload.mobs.map((mob) => mob.id),
    );
    const worldsWhileBothOnline = await request(baseUrl, '/api/worlds', {
      token: alice.token,
    });
    assert.equal(
      worldsWhileBothOnline.worlds.find((world) => world.id === '120').online,
      2,
    );

    aliceSocket.send('input.move', { dx: 1, dy: 0, seq: 1 });
    const ack = await aliceSocket.waitFor('input.ack');
    assert.equal(ack.payload.inputSeq, 1);
    const movedSnapshot = await bobSocket.waitFor(
      'world.snapshot',
      (message) => {
        const moved = playerFrom(message, alice.character.id);
        return moved && moved.x > startX + 15;
      },
    );
    const movedAlice = playerFrom(movedSnapshot, alice.character.id);
    assert.ok(movedAlice.x > startX + 15);
    aliceSocket.send('input.move', { dx: 0, dy: 0, seq: 2 });
    await aliceSocket.waitFor(
      'input.ack',
      (message) => message.payload.inputSeq === 2,
    );

    aliceSocket.send('chat.send', { text: '雪桥见。' });
    const receivedChat = await bobSocket.waitFor(
      'chat.event',
      (message) => message.payload.text === '雪桥见。',
    );
    assert.equal(receivedChat.payload.characterId, alice.character.id);
    assert.equal(receivedChat.payload.name, '青岚');

    await aliceSocket.close();
    aliceSocket = null;
    await bobSocket.waitFor(
      'world.snapshot',
      (message) => message.payload.players.length === 1,
    );
    await waitUntil(async () => {
      const result = await request(baseUrl, '/api/characters?worldId=120', {
        token: alice.token,
      });
      return result.characters[0].x > startX + 15;
    });

    const secondTicket = await issueTicket(baseUrl, alice.token, alice.character.id);
    aliceReconnect = new SocketClient(websocketUrl, secondTicket.ticket);
    const reconnected = await aliceReconnect.ready;
    assert.ok(reconnected.payload.self.x > startX + 15);
    assert.equal(reconnected.payload.mobs.length, 77);
  } finally {
    await aliceSocket?.close();
    await bobSocket?.close();
    await aliceReconnect?.close();
    await delay(30);
    await app.close();
  }
});

test('world snapshots keep mob interest localized per player without counting mobs online', () => {
  const world = WORLDS.get('499');
  const hub = new GameHub(
    { saveCharacterPosition() {} },
    {
      worlds: new Map([[world.id, world]]),
      random: () => 0.5,
    },
  );
  const runtime = hub.runtimes.get(world.id);
  const mobRuntime = hub.ensureMobRuntime(runtime);
  const anchor = mobRuntime.entities[0];
  assert.ok(anchor);

  const playerAtMobs = {
    id: 'player:near',
    name: '近处角色',
    color: '#65d6c4',
    x: anchor.x,
    y: anchor.y,
    level: 1,
    hp: 100,
    maxHp: 100,
    dirX: 0,
    dirY: 0,
  };
  const playerAtCenter = {
    ...playerAtMobs,
    id: 'player:center',
    name: '中心角色',
    x: world.spawn.x,
    y: world.spawn.y,
  };
  runtime.entities.set(playerAtMobs.id, playerAtMobs);
  runtime.entities.set(playerAtCenter.id, playerAtCenter);

  const messages = new Map();
  for (const entity of [playerAtMobs, playerAtCenter]) {
    const messagesForPlayer = [];
    messages.set(entity.id, messagesForPlayer);
    hub.connections.add({
      id: `connection:${entity.id}`,
      ws: {
        readyState: WebSocket.OPEN,
        send(data) {
          messagesForPlayer.push(JSON.parse(data));
        },
      },
      state: 'active',
      runtime,
      entity,
      outSeq: 0,
    });
  }

  hub.broadcastSnapshot(runtime);

  assert.equal(hub.onlineCount(world.id), 2);
  const nearSnapshot = messages.get(playerAtMobs.id).at(-1);
  const centerSnapshot = messages.get(playerAtCenter.id).at(-1);
  assert.equal(nearSnapshot.type, 'world.snapshot');
  assert.equal(centerSnapshot.type, 'world.snapshot');
  assert.deepEqual(nearSnapshot.payload.players, centerSnapshot.payload.players);
  assert.ok(nearSnapshot.payload.mobs.length > 0);
  assert.ok(nearSnapshot.payload.mobs.length < mobRuntime.entities.length);
  assert.equal(centerSnapshot.payload.mobs.length, 0);
  assert.ok(centerSnapshot.payload.mobs.every((mob) => (
    Math.hypot(mob.x - playerAtCenter.x, mob.y - playerAtCenter.y) <= 800
  )));
  assert.ok(nearSnapshot.payload.mobs.every((mob) => (
    Math.hypot(mob.x - playerAtMobs.x, mob.y - playerAtMobs.y) <= 800
  )));
});

test('装备与卸下会同步真实外观给本人和他人，并在重连后保持', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  let aliceSocket;
  let bobSocket;
  let aliceReconnect;
  try {
    const alice = await createPlayer(
      app,
      baseUrl,
      'appearance_alice',
      '换装青岚',
      '#65d6c4',
    );
    const bob = await createPlayer(
      app,
      baseUrl,
      'appearance_bob',
      '观礼暮雪',
      '#7cb8ff',
    );
    const aliceTicket = await issueTicket(baseUrl, alice.token, alice.character.id);
    const bobTicket = await issueTicket(baseUrl, bob.token, bob.character.id);
    aliceSocket = new SocketClient(websocketUrl, aliceTicket.ticket);
    const aliceReady = await aliceSocket.ready;
    bobSocket = new SocketClient(websocketUrl, bobTicket.ticket);
    await bobSocket.ready;

    const initialAppearance = aliceReady.payload.self.appearance;
    assert.ok(initialAppearance);
    assert.equal(initialAppearance.rulesSource, 'gayax-client+zoned-e40');
    assert.equal(initialAppearance.baseGroupsSource, 'web-replica-temporary');
    assert.equal(initialAppearance.lookcodes[18], 4259840);
    assert.equal(initialAppearance.lookcodes[21], 46202880);
    assert.ok(initialAppearance.visibleGroups.includes('Body'));
    assert.ok(initialAppearance.visibleGroups.includes('Legs'));
    assert.ok(initialAppearance.visibleGroups.includes('Shortskirt'));
    assert.equal(initialAppearance.visibleGroups.includes('Mantle'), false);
    assert.equal(
      initialAppearance.visibleGroupDetails.find((entry) => entry.group === 'Body')
        .selectorTexture,
      4,
    );
    assert.deepEqual(
      aliceReady.payload.player.appearance,
      initialAppearance,
    );
    assert.equal(initialAppearance.attachments.length, 0);
    assert.deepEqual(
      initialAppearance.weaponAttachments.map((entry) => [
        entry.slotIndex,
        entry.itemId,
        entry.targetBoneName,
        entry.meshUrl,
        entry.webRenderReady,
      ]),
      [
        [
          0,
          1249,
          'Dummy_shield',
          '/api/appearance-assets/meshes/0249.json?texture=0036',
          true,
        ],
        [
          1,
          1206,
          'Dummy_weapon_r',
          '/api/appearance-assets/meshes/0116.json?texture=0105',
          true,
        ],
      ],
    );
    assert.ok(initialAppearance.unresolved.some((entry) => (
      entry.code === 'TOBJECTS_SELECTOR_JOIN'
    )));

    const bobSeesAliceJoin = await bobSocket.waitFor(
      'world.snapshot',
      (message) => Boolean(playerFrom(message, alice.character.id)?.appearance),
    );
    assert.deepEqual(
      playerFrom(bobSeesAliceJoin, alice.character.id).appearance.visibleGroups,
      initialAppearance.visibleGroups,
    );

    const inventory = await request(
      baseUrl,
      `/api/inventory?characterId=${alice.character.id}`,
      { token: alice.token },
    );
    const chest = inventory.items.find((item) => item.equippedSlot === 'armor_chest');
    const legs = inventory.items.find((item) => item.equippedSlot === 'armor_legs');
    assert.ok(chest);
    assert.ok(legs);

    await request(baseUrl, '/api/inventory/unequip', {
      method: 'POST',
      token: alice.token,
      body: { characterId: alice.character.id, equipSlot: 'armor_chest' },
    });
    await request(baseUrl, '/api/inventory/unequip', {
      method: 'POST',
      token: alice.token,
      body: { characterId: alice.character.id, equipSlot: 'armor_legs' },
    });
    const bobSeesUnequip = await bobSocket.waitFor(
      'world.snapshot',
      (message) => {
        const appearance = playerFrom(message, alice.character.id)?.appearance;
        return appearance?.lookcodes?.[18] === 0
          && appearance?.lookcodes?.[21] === 0
          && appearance.visibleGroups.includes('Robebody')
          && appearance.visibleGroups.includes('Longskirt')
          && !appearance.visibleGroups.includes('Body');
      },
    );
    const unequippedAppearance = playerFrom(
      bobSeesUnequip,
      alice.character.id,
    ).appearance;
    const selfSeesUnequip = await aliceSocket.waitFor(
      'player.updated',
      (message) => message.payload.player?.appearance?.lookcodes?.[18] === 0
        && message.payload.player.appearance.lookcodes[21] === 0,
    );
    assert.deepEqual(
      selfSeesUnequip.payload.player.appearance.visibleGroups,
      unequippedAppearance.visibleGroups,
    );
    assert.ok(!unequippedAppearance.visibleGroups.includes('Legs'));
    assert.ok(!unequippedAppearance.visibleGroups.includes('Shortskirt'));
    assert.equal(
      unequippedAppearance.visibleGroupDetails.find((entry) => (
        entry.group === 'Robebody'
      )).source,
      'base-default',
    );

    await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token: alice.token,
      body: {
        characterId: alice.character.id,
        inventoryItemId: chest.id,
        equipSlot: 'armor_chest',
      },
    });
    await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token: alice.token,
      body: {
        characterId: alice.character.id,
        inventoryItemId: legs.id,
        equipSlot: 'armor_legs',
      },
    });
    const bobSeesReequip = await bobSocket.waitFor(
      'world.snapshot',
      (message) => {
        const appearance = playerFrom(message, alice.character.id)?.appearance;
        return appearance?.lookcodes?.[18] === 4259840
          && appearance?.lookcodes?.[21] === 46202880
          && appearance.visibleGroups.includes('Body')
          && appearance.visibleGroups.includes('Legs')
          && appearance.visibleGroups.includes('Shortskirt');
      },
    );
    const selfSeesReequip = await aliceSocket.waitFor(
      'player.updated',
      (message) => message.payload.player?.appearance?.lookcodes?.[18] === 4259840
        && message.payload.player.appearance.lookcodes[21] === 46202880,
    );
    assert.deepEqual(
      selfSeesReequip.payload.player.appearance.visibleGroups,
      initialAppearance.visibleGroups,
    );
    assert.deepEqual(
      playerFrom(bobSeesReequip, alice.character.id).appearance.visibleGroups,
      initialAppearance.visibleGroups,
    );

    await aliceSocket.close();
    aliceSocket = null;
    await bobSocket.waitFor(
      'world.snapshot',
      (message) => !playerFrom(message, alice.character.id),
    );
    const reconnectTicket = await issueTicket(
      baseUrl,
      alice.token,
      alice.character.id,
    );
    aliceReconnect = new SocketClient(websocketUrl, reconnectTicket.ticket);
    const reconnected = await aliceReconnect.ready;
    assert.deepEqual(
      reconnected.payload.self.appearance.visibleGroups,
      initialAppearance.visibleGroups,
    );
    assert.equal(reconnected.payload.self.appearance.lookcodes[18], 4259840);
    assert.equal(reconnected.payload.self.appearance.lookcodes[21], 46202880);
  } finally {
    await aliceSocket?.close();
    await bobSocket?.close();
    await aliceReconnect?.close();
    await delay(30);
    await app.close();
  }
});

test('被动技能学习保留属性原状，服务端拒绝将其当作默认伤害施放', async () => {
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
    const account = await createPlayer(
      app,
      baseUrl,
      'passive_skill_01',
      '盾技验证',
      '#f3c969',
    );
    const initial = app.database.getCharacter(account.character.id);
    app.database.saveCharacterRuntime(account.character.id, {
      worldId: initial.worldId,
      x: initial.x,
      y: initial.y,
      hp: initial.hp,
      maxHp: initial.maxHp,
      mp: initial.mp,
      maxMp: initial.maxMp,
      sp: initial.sp,
      maxSp: initial.maxSp,
      level: 20,
      xp: initial.xp,
      gold: initial.gold,
      skillPoints: 2,
      learnedSkills: initial.learnedSkills,
    });
    const issued = await issueTicket(baseUrl, account.token, account.character.id);
    socket = new SocketClient(websocketUrl, issued.ticket);
    const ready = await socket.ready;
    const passiveDefinition = ready.payload.player.learnableSkills.find(
      (skill) => skill.skillId === 7,
    );
    assert.ok(passiveDefinition);
    assert.equal(passiveDefinition.runtime.category, 'passive');
    assert.equal(passiveDefinition.runtime.castable, false);
    assert.equal(
      ready.payload.gameplayRules.skillRuntime['7'].evidenceLevel,
      'A',
    );
    assert.equal(
      ready.payload.gameplayRules.skillRuntime['19'].castable,
      false,
    );
    assert.equal(
      ready.payload.gameplayRules.skillRuntime['59'].castable,
      true,
    );
    assert.ok(
      !ready.payload.player.learnableSkills.some((skill) => skill.skillId === 79),
    );
    const baselineCombat = ready.payload.player.combatStats;

    socket.send('skill.learn', { skillId: 7 });
    const learned = await socket.waitFor('skill.learned');
    assert.equal(learned.payload.skill.id, 7);
    assert.equal(learned.payload.skill.runtime.category, 'passive');
    assert.equal(
      learned.payload.skill.runtime.attributeEffectStatus,
      'unresolved-not-applied',
    );
    assert.equal(learned.payload.skillPoints, 1);
    const updated = await socket.waitFor(
      'player.updated',
      (message) => message.payload.player?.skillPoints === 1,
    );
    assert.deepEqual(updated.payload.player.combatStats, baselineCombat);
    assert.ok(
      updated.payload.player.learnedSkills.some((skill) => skill.skillId === 7),
    );

    socket.send('combat.skill', { skillId: 7 });
    const rejectedCast = await socket.waitFor('error');
    assert.equal(rejectedCast.payload.code, 'SKILL_EFFECT_UNRESOLVED');
    assert.match(rejectedCast.payload.message, /被动技能/);

    socket.send('skill.learn', { skillId: 79 });
    const rejectedSystemLearn = await socket.waitFor('error');
    assert.equal(rejectedSystemLearn.payload.code, 'SKILL_NOT_AVAILABLE');

    const persisted = app.database.getCharacter(account.character.id);
    assert.equal(persisted.skillPoints, 1);
    assert.ok(persisted.learnedSkills.some((skill) => skill.skillId === 7));
  } finally {
    await socket?.close();
    await delay(30);
    await app.close();
  }
});

test('invalid and already-redeemed tickets are rejected', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  let first;
  let duplicate;
  try {
    const alice = await createPlayer(app, baseUrl, 'alice_02', '霜铃', '#f3c969');
    const issued = await issueTicket(baseUrl, alice.token, alice.character.id);
    first = new SocketClient(websocketUrl, issued.ticket);
    await first.ready;
    duplicate = new SocketClient(websocketUrl, issued.ticket);
    const error = await duplicate.waitFor('error');
    assert.equal(error.payload.code, 'TICKET_USED');
  } finally {
    await first?.close();
    await duplicate?.close();
    await delay(30);
    await app.close();
  }
});
