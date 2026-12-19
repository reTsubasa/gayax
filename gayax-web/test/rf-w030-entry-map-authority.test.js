import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { WebSocket } from 'ws';

import { config } from '../src/config.js';
import { getPortalAndCreateLocationAuthority } from '../src/map-zone-authority.js';
import { createApplication } from '../src/server.js';
import { getStarterVillages } from '../src/travel-network.js';
import { WORLDS, canOccupy, publicWorld } from '../src/worlds.js';
import {
  resolveZoneEntryAnnouncement,
  resolveZoneMapSource,
  resolveZonePlaceName,
} from '../public/zone-map-ux.js';

const STAT_ALLOCATION = Object.freeze({
  STR: 30,
  DEX: 0,
  VIT: 0,
  MET: 0,
  CHA: 0,
});

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const gameAppSource = fs.readFileSync(
  path.join(projectRoot, 'public', 'game-app.js'),
  'utf8',
);

const EXPECTED_STARTERS = Object.freeze([
  {
    id: 'gerania-图本萨',
    createLocationId: 1,
    legacyZoneId: '101',
    zoneId: '199',
    portalId: 10101,
    realmId: 1,
    villageName: '图本萨',
    spawn: { x: 1038, y: 13035.6015625 },
  },
  {
    id: 'esfargo-维奥瓦',
    createLocationId: 3,
    legacyZoneId: '201',
    zoneId: '299',
    portalId: 20101,
    realmId: 2,
    villageName: '维奥瓦',
    spawn: { x: 18611.5, y: 8133.400390625 },
  },
  {
    id: 'elrunie-兰蒂',
    createLocationId: 5,
    legacyZoneId: '301',
    zoneId: '399',
    portalId: 30101,
    realmId: 3,
    villageName: '兰蒂',
    spawn: { x: 3830, y: 1375 },
  },
]);

class SocketClient {
  constructor(url, ticket) {
    this.ws = new WebSocket(url);
    this.seq = 0;
    this.queue = [];
    this.waiters = [];
    this.closed = false;
    this.ws.on('message', (data) => {
      this.onMessage(JSON.parse(data.toString('utf8')));
    });
    this.ws.on('close', () => {
      this.closed = true;
    });
    this.opened = new Promise((resolve, reject) => {
      this.ws.once('open', resolve);
      this.ws.once('error', reject);
    });
    this.ready = this.waitFor('session.ready', null, 30_000);
    this.ready.catch(() => {});
    this.opened
      .then(() => this.send('session.redeem', { ticket }))
      .catch(() => {});
  }

  send(type, payload = {}) {
    this.seq += 1;
    this.ws.send(JSON.stringify({ v: 1, type, seq: this.seq, payload }));
  }

  onMessage(message) {
    for (let index = 0; index < this.waiters.length; index += 1) {
      const waiter = this.waiters[index];
      if (
        waiter.type === message.type
        && (!waiter.predicate || waiter.predicate(message))
      ) {
        this.waiters.splice(index, 1);
        clearTimeout(waiter.timer);
        waiter.resolve(message);
        return;
      }
    }
    this.queue.push(message);
  }

  waitFor(type, predicate = null, timeoutMs = 8_000) {
    const queuedIndex = this.queue.findIndex((message) => (
      message.type === type
      && (!predicate || predicate(message))
    ));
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
          if (index >= 0) this.waiters.splice(index, 1);
          reject(new Error(`Timed out waiting for ${type}`));
        }, timeoutMs),
      };
      this.waiters.push(waiter);
    });
  }

  discard(type) {
    this.queue = this.queue.filter((message) => message.type !== type);
  }

  async close() {
    if (this.closed || this.ws.readyState === WebSocket.CLOSED) return;
    const closed = new Promise((resolve) => this.ws.once('close', resolve));
    this.ws.close(1000, 'w030_finished');
    await closed;
  }
}

async function request(baseUrl, pathname, {
  method = 'GET',
  token = null,
  body = null,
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

async function waitUntil(check, timeoutMs = 5_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await check()) return;
    await delay(20);
  }
  throw new Error('Condition was not met before timeout');
}

function safeDirection(world, x, y) {
  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  return directions.find(([dx, dy]) => (
    canOccupy(world, x + dx * 64, y + dy * 64, config.characterRadius)
  )) ?? null;
}

function assertStarterOrder(villages) {
  assert.deepEqual(
    villages.map((village) => ({
      id: village.id,
      createLocationId: village.createLocationId,
      legacyZoneId: village.legacyZoneId,
      zoneId: village.zoneId,
      portalId: village.portalId,
      realmId: village.realmId,
      villageName: village.villageName,
    })),
    EXPECTED_STARTERS.map((village) => ({
      id: village.id,
      createLocationId: village.createLocationId,
      legacyZoneId: village.legacyZoneId,
      zoneId: village.zoneId,
      portalId: village.portalId,
      realmId: village.realmId,
      villageName: village.villageName,
    })),
  );
  for (const [index, village] of villages.entries()) {
    assert.equal(village.spawn.x, EXPECTED_STARTERS[index].spawn.x);
    assert.equal(village.spawn.y, EXPECTED_STARTERS[index].spawn.y);
  }
}

function assertZoneMapPayload(world, {
  title,
  coverageRatio,
  sourceZoneIds,
}) {
  assert.ok(world?.clientMap?.baseMapRuntime, `Zone ${world?.id} 缺少主地图运行源`);
  assert.equal(
    String(world.clientMap.baseMapRuntime.identity.zoneId),
    String(world.id),
  );
  const plan = resolveZoneMapSource(world.clientMap, world);
  assert.equal(plan.coverageRatio, coverageRatio);
  assert.deepEqual(
    plan.layers.map((layer) => layer.sourceZoneId),
    sourceZoneIds,
  );
  assert.equal(
    resolveZonePlaceName(
      world,
      { node: { id: world.id, starterVillage: world.starterVillage } },
    ),
    title,
  );
  return plan;
}

test('W030 Portal 与 CreateLocation 权威按原版运行时与 1/3/5 顺序输出', () => {
  const villages = getStarterVillages();
  assertStarterOrder(villages);

  const authority = getPortalAndCreateLocationAuthority();
  const portalIds = authority.portal.rows.map((row) => row.portalId);
  assert.equal(portalIds.length, 42);
  assert.equal(new Set(portalIds).size, 42);
  assert.deepEqual(
    portalIds,
    portalIds.slice().sort((left, right) => left - right),
  );
  assert.deepEqual(
    authority.createLocations.rows.map((row) => row.createLocationId),
    [1, 2, 3, 4, 5],
  );
  assert.deepEqual(
    authority.createLocations.rows
      .filter((row) => row.consumed)
      .map((row) => row.createLocationId),
    [1, 3, 5],
  );
});

test('W030 世界出口与逐站规划不依赖先打开建角页', () => {
  assert.match(gameAppSource, /api\('\/api\/travel-network'\)/);
  assert.match(gameAppSource, /state\.travelOverview = travelOverview/);
  assert.match(gameAppSource, /state\.travelOverview = null/);
  const worldDrawerSource = gameAppSource.slice(
    gameAppSource.indexOf('function renderWorldDrawer()'),
    gameAppSource.indexOf('function renderQuestDrawer()'),
  );
  assert.match(worldDrawerSource, /const overview = currentTravelOverview\(\)/);
});

test('W030 新角仅落三国村，旧角恢复最后 Zone 与坐标且主地图一致', async () => {
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: {
      error(...args) {
        serverErrors.push(args.map(String).join(' '));
      },
    },
    mobAiEnabled: false,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];

  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'w030_entry_player',
        displayName: 'W030 入口验收',
        password: 'W030-Entry-2026!',
      },
    });
    assert.equal(registration.status, 201);
    const login = await request(baseUrl, '/api/login', {
      method: 'POST',
      body: {
        username: 'w030_entry_player',
        password: 'W030-Entry-2026!',
      },
    });
    assert.equal(login.status, 200);
    let token = login.data.token;

    const options = await request(baseUrl, '/api/character-options', { token });
    assert.equal(options.status, 200);
    assertStarterOrder(options.data.starterVillages);
    assertStarterOrder(options.data.travel.starterVillages);
    assert.deepEqual(
      options.data.createLocations.map((location) => location.id),
      [1, 2, 3, 4, 5],
    );
    const expectedRaceZones = {
      1: '199',
      2: '299',
      3: '399',
      4: '199',
      5: '299',
      6: '299',
      7: '199',
      8: '399',
    };
    for (const race of options.data.races) {
      assert.equal(race.starterVillage.zoneId, expectedRaceZones[race.id]);
    }

    const previewBase = {
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: STAT_ALLOCATION,
    };
    const forgedPreviewCases = [
      {
        body: { ...previewBase, worldId: '120' },
        code: 'WORLD_SELECTION_NOT_ALLOWED',
      },
      {
        body: { ...previewBase, x: 1, y: 2 },
        code: 'CLIENT_POSITION_NOT_ALLOWED',
      },
      {
        body: { ...previewBase, spawn: { x: 1, y: 2 } },
        code: 'CLIENT_POSITION_NOT_ALLOWED',
      },
      {
        body: { ...previewBase, starterVillageId: '120-任意城' },
        code: 'INVALID_STARTER_VILLAGE',
      },
    ];
    for (const forged of forgedPreviewCases) {
      const response = await request(baseUrl, '/api/character-preview', {
        method: 'POST',
        token,
        body: forged.body,
      });
      assert.equal(response.status, 400, JSON.stringify(response.data));
      assert.equal(response.data.error.code, forged.code);
    }

    const recommendedPreview = await request(
      baseUrl,
      '/api/character-preview',
      { method: 'POST', token, body: previewBase },
    );
    assert.equal(recommendedPreview.status, 200);
    assert.equal(recommendedPreview.data.origin.starterVillage.id, 'gerania-图本萨');
    assert.equal(recommendedPreview.data.stageWorld.id, '199');
    assertZoneMapPayload(recommendedPreview.data.stageWorld, {
      title: '图本萨',
      coverageRatio: 0.625,
      sourceZoneIds: ['100', '101', '102', '103', '104'],
    });

    const overridePreview = await request(
      baseUrl,
      '/api/character-preview',
      {
        method: 'POST',
        token,
        body: {
          ...previewBase,
          raceId: 8,
          starterVillageId: 'gerania-图本萨',
        },
      },
    );
    assert.equal(overridePreview.status, 200);
    assert.equal(overridePreview.data.origin.raceRealmId, 3);
    assert.equal(overridePreview.data.origin.realmId, 1);
    assert.equal(overridePreview.data.origin.starterVillage.id, 'gerania-图本萨');
    assert.equal(overridePreview.data.stageWorld.id, '199');

    const forgedWorldCreate = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        ...previewBase,
        name: '越图者',
        color: '#7cb8ff',
        worldId: '199',
        starterVillageId: 'gerania-图本萨',
      },
    });
    assert.equal(forgedWorldCreate.status, 400);
    assert.equal(forgedWorldCreate.data.error.code, 'WORLD_SELECTION_NOT_ALLOWED');

    const created = [];
    for (const [index, name] of ['W030图本萨', 'W030维奥瓦', 'W030兰蒂'].entries()) {
      const village = EXPECTED_STARTERS[index];
      const response = await request(baseUrl, '/api/characters', {
        method: 'POST',
        token,
        body: {
          ...previewBase,
          name,
          color: '#65d6c4',
          starterVillageId: village.id,
          ...(index === 0 ? { zoneId: '120', mapId: '520' } : {}),
        },
      });
      assert.equal(response.status, 201, JSON.stringify(response.data));
      const { character } = response.data;
      assert.equal(character.worldId, village.zoneId);
      assert.equal(character.x, village.spawn.x);
      assert.equal(character.y, village.spawn.y);
      assert.equal(character.origin.starterVillage.id, village.id);
      assert.equal(character.origin.realmId, village.realmId);
      assert.equal(character.origin.raceRealmId, 1);
      created.push(character);
    }

    const roster = await request(baseUrl, '/api/characters', { token });
    assert.equal(roster.status, 200);
    assert.deepEqual(
      roster.data.characters.map((character) => character.worldId).sort(),
      ['199', '299', '399'],
    );

    const traveler = created[1];
    const ticket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: traveler.id, worldId: '199' },
    });
    assert.equal(ticket.status, 201);
    assert.equal(ticket.data.world.id, '299');

    const firstSocket = new SocketClient(websocketUrl, ticket.data.ticket);
    sockets.push(firstSocket);
    const ready = await firstSocket.ready;
    assert.equal(ready.payload.world.id, '299');
    assert.equal(ready.payload.travel.node.id, '299');
    assert.equal(ready.payload.self.x, traveler.x);
    assert.ok(Math.abs(ready.payload.self.y - traveler.y) <= 0.01);
    assertZoneMapPayload(ready.payload.world, {
      title: '维奥瓦',
      coverageRatio: 0.5208333333333334,
      sourceZoneIds: ['200', '201', '202', '203', '204'],
    });
    assert.equal(
      resolveZoneEntryAnnouncement(ready.payload, {
        mode: 'initial',
      }).text,
      '进入维奥瓦地区。',
    );

    const world299 = WORLDS.get('299');
    const direction299 = safeDirection(world299, traveler.x, traveler.y);
    assert.ok(direction299, '维奥瓦出生点附近应有可通行方向');
    firstSocket.discard('input.ack');
    firstSocket.send('input.move', {
      dx: direction299[0],
      dy: direction299[1],
      seq: 1,
    });
    await firstSocket.waitFor('input.ack');
    await waitUntil(() => {
      const connection = Array.from(app.hub.connections).find((candidate) => (
        candidate.state === 'active'
        && candidate.entity?.id === traveler.id
      ));
      return connection
        && Math.hypot(
          connection.entity.x - traveler.x,
          connection.entity.y - traveler.y,
        ) > 16;
    });
    firstSocket.discard('input.ack');
    firstSocket.send('input.move', { dx: 0, dy: 0, seq: 2 });
    await firstSocket.waitFor('input.ack');
    await delay(120);
    const movedBeforeTravel = Array.from(app.hub.connections).find((candidate) => (
      candidate.state === 'active'
      && candidate.entity?.id === traveler.id
    ))?.entity;
    assert.ok(movedBeforeTravel);
    const beforeTravel = {
      x: movedBeforeTravel.x,
      y: movedBeforeTravel.y,
    };
    assert.ok(Math.hypot(beforeTravel.x - traveler.x, beforeTravel.y - traveler.y) > 16);

    firstSocket.discard('travel.arrived');
    firstSocket.send('world.travel', { worldId: '399' });
    const arrived = await firstSocket.waitFor(
      'travel.arrived',
      (message) => message.payload.world.id === '399',
    );
    assert.equal(arrived.payload.world.id, '399');
    assert.equal(arrived.payload.travel.node.id, '399');
    assertZoneMapPayload(arrived.payload.world, {
      title: '兰蒂',
      coverageRatio: 0.625,
      sourceZoneIds: ['300', '301', '302', '303', '304'],
    });
    assert.equal(
      resolveZoneEntryAnnouncement(arrived.payload, {
        mode: 'travel',
      }).text,
      '进入兰蒂地区。',
    );
    await waitUntil(() => Array.from(app.hub.connections).some((candidate) => (
      candidate.state === 'active'
      && candidate.entity?.id === traveler.id
      && candidate.runtime?.world?.id === '399'
    )));

    const world399 = WORLDS.get('399');
    const direction399 = safeDirection(
      world399,
      arrived.payload.self.x,
      arrived.payload.self.y,
    );
    assert.ok(direction399, '兰蒂到达点附近应有可通行方向');
    firstSocket.discard('input.ack');
    firstSocket.send('input.move', {
      dx: direction399[0],
      dy: direction399[1],
      seq: 3,
    });
    await firstSocket.waitFor('input.ack');
    await waitUntil(() => {
      const connection = Array.from(app.hub.connections).find((candidate) => (
        candidate.state === 'active'
        && candidate.entity?.id === traveler.id
        && candidate.runtime?.world?.id === '399'
      ));
      return connection
        && Math.hypot(
          connection.entity.x - arrived.payload.self.x,
          connection.entity.y - arrived.payload.self.y,
        ) > 16;
    });
    firstSocket.discard('input.ack');
    firstSocket.send('input.move', { dx: 0, dy: 0, seq: 4 });
    await firstSocket.waitFor('input.ack');
    await delay(160);
    const lastEntity = Array.from(app.hub.connections).find((candidate) => (
      candidate.state === 'active'
      && candidate.entity?.id === traveler.id
      && candidate.runtime?.world?.id === '399'
    ))?.entity;
    assert.ok(lastEntity);
    const lastPosition = { x: lastEntity.x, y: lastEntity.y };
    assert.ok(Math.hypot(
      lastPosition.x - arrived.payload.self.x,
      lastPosition.y - arrived.payload.self.y,
    ) > 16);

    await firstSocket.close();
    sockets.splice(sockets.indexOf(firstSocket), 1);
    await waitUntil(() => !Array.from(app.hub.connections).some((candidate) => (
      candidate.state === 'active' && candidate.entity?.id === traveler.id
    )));

    const relogin = await request(baseUrl, '/api/login', {
      method: 'POST',
      body: {
        username: 'w030_entry_player',
        password: 'W030-Entry-2026!',
      },
    });
    assert.equal(relogin.status, 200);
    token = relogin.data.token;
    const restoredRoster = await request(baseUrl, '/api/characters', { token });
    const restored = restoredRoster.data.characters.find(
      (character) => character.id === traveler.id,
    );
    assert.ok(restored);
    assert.equal(restored.worldId, '399');
    assert.ok(Math.abs(restored.x - lastPosition.x) <= 0.05);
    assert.ok(Math.abs(restored.y - lastPosition.y) <= 0.05);
    assert.equal(restored.origin.starterVillage.id, 'esfargo-维奥瓦');
    assert.equal(restored.origin.realmId, 2);
    assert.equal(restored.origin.raceRealmId, 1);

    const stage = await request(
      baseUrl,
      `/api/characters/${traveler.id}/stage`,
      { token },
    );
    assert.equal(stage.status, 200);
    assert.equal(stage.data.world.id, '399');
    assertZoneMapPayload(stage.data.world, {
      title: '兰蒂',
      coverageRatio: 0.625,
      sourceZoneIds: ['300', '301', '302', '303', '304'],
    });

    const reconnectTicket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: traveler.id, worldId: '299' },
    });
    assert.equal(reconnectTicket.status, 201);
    assert.equal(reconnectTicket.data.world.id, '399');
    const reconnectSocket = new SocketClient(
      websocketUrl,
      reconnectTicket.data.ticket,
    );
    sockets.push(reconnectSocket);
    const restoredReady = await reconnectSocket.ready;
    assert.equal(restoredReady.payload.world.id, '399');
    assert.equal(restoredReady.payload.travel.node.id, '399');
    assert.ok(Math.abs(restoredReady.payload.self.x - lastPosition.x) <= 0.05);
    assert.ok(Math.abs(restoredReady.payload.self.y - lastPosition.y) <= 0.05);
    assertZoneMapPayload(restoredReady.payload.world, {
      title: '兰蒂',
      coverageRatio: 0.625,
      sourceZoneIds: ['300', '301', '302', '303', '304'],
    });
    assert.deepEqual(
      publicWorld(WORLDS.get('399')).clientMap.baseMapRuntime.identity.zoneId,
      restoredReady.payload.world.clientMap.baseMapRuntime.identity.zoneId,
    );
  } finally {
    await Promise.all(sockets.map((socket) => socket.close()));
    await delay(25);
    await app.close();
  }
  assert.deepEqual(serverErrors, []);
});
