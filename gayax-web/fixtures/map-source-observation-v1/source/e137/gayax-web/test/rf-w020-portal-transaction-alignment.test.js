import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

import { WebSocket } from 'ws';

import {
  PORTAL_TRANSACTION_ARTIFACT_NAMES,
  PORTAL_TRANSACTION_CONTRACT_NAME,
  PORTAL_TRANSACTION_MANIFEST_NAME,
  buildPortalTransactionContract,
  parsePortalTransactionCliArgs,
  writePortalTransactionArtifacts,
  verifyPortalTransactionArtifacts,
} from '../scripts/verify-rf-w020-portal-transaction.mjs';
import { config } from '../src/config.js';
import {
  getPlayerSplitZoneId,
  getZoneAnomalyAuthority,
  isCombinedZone,
  resolveServerSplitZoneId,
} from '../src/map-zone-authority.js';
import { createApplication } from '../src/server.js';
import {
  COMBINED_ZONE_EXIT_BAND,
  DEFAULT_TICKET_DEFECT_POLICY,
  ITEM_SCAN_CAPACITY,
  TICKET_DEFECT_POLICY,
  TICKET_RUNTIME_POLICY,
  TICKET_UINT16_UNDERFLOW,
  TRAVEL_SAFEPOINT,
  evaluateTravelTicket,
  getTravelNeighbors,
  getTravelNetwork,
  getZone499SafepointCoordinates,
  resolveTravelSafepoint,
} from '../src/travel-network.js';
import {
  COMBINED_ZONE_EXIT_BAND as WORLD_COMBINED_ZONE_EXIT_BAND,
  WORLDS,
  canOccupy,
  findWorldTransitionAt,
} from '../src/worlds.js';

const BASE410_PNG_PATH = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/u, '$1')),
  '..',
  'imports',
  'gayax-client',
  'map',
  'base410.png',
);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

class SocketClient {
  constructor(url, sessionTicket) {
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
    this.ready = this.waitFor('session.ready', null, 5_000);
    this.ready.catch(() => {});
    this.opened
      .then(() => this.send('session.redeem', { ticket: sessionTicket }))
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

  waitFor(type, predicate = null, timeoutMs = 5_000) {
    const queuedIndex = this.queue.findIndex(
      (message) => (
        message.type === type
        && (!predicate || predicate(message))
      ),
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
    this.ws.close(1000, 'test_finished');
    await closed;
  }
}

async function request(baseUrl, route, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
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

function activeConnection(app, characterId) {
  return [...app.hub.connections].find(
    (connection) => (
      connection.state === 'active'
      && connection.entity?.id === characterId
    ),
  );
}

async function createTestSession(username, characterName) {
  let currentNow = 1_800_700_000_000;
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    random: () => 0.5,
    mobAiEnabled: false,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const registration = await request(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username,
      displayName: characterName,
      password: 'test-password-123',
    },
  });
  assert.equal(registration.status, 201, JSON.stringify(registration.data));
  const token = registration.data.token;
  const created = await request(baseUrl, '/api/characters', {
    method: 'POST',
    token,
    body: {
      name: characterName,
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
  return {
    app,
    baseUrl,
    websocketUrl,
    token,
    character,
    getNow: () => currentNow,
    advanceNow: (milliseconds) => {
      currentNow += milliseconds;
    },
    async connect() {
      const issued = await request(baseUrl, '/api/tickets', {
        method: 'POST',
        token,
        body: { characterId: character.id },
      });
      assert.equal(issued.status, 201, JSON.stringify(issued.data));
      const socket = new SocketClient(websocketUrl, issued.data.ticket);
      const ready = await socket.ready;
      assert.equal(ready.payload.world.id, '199');
      return socket;
    },
  };
}

function ticketRows(app, characterId, itemKey) {
  return app.database.getInventory(characterId)
    .filter((row) => row.item_key === String(itemKey));
}

function addTickets(app, characterId, entries) {
  return app.database.addInventoryItems(
    characterId,
    entries.map(([itemKey, quantity]) => ({ itemKey, quantity })),
    Object.fromEntries(
      entries.map(([itemKey]) => [
        itemKey,
        { stackable: true, maxStack: 999 },
      ]),
    ),
    app.hub.config.inventorySlots,
  );
}

test('base410 PNG 摘要与 combined-zone 规则按原版证据修正', () => {
  const pngSha256 = sha256(fs.readFileSync(BASE410_PNG_PATH));
  assert.equal(pngSha256.length, 64);
  assert.equal(
    pngSha256,
    '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
  );
  const anomaly = getZoneAnomalyAuthority().base410DdsPngPath;
  assert.equal(anomaly.png.sha256, pngSha256);

  assert.equal(isCombinedZone(89), false);
  for (const zoneId of [90, 99, 199, 299, 399, 499, 599]) {
    assert.equal(isCombinedZone(zoneId), true, `Zone ${zoneId}`);
  }
  assert.equal(isCombinedZone(400), false);
  assert.equal(isCombinedZone(410), false);

  assert.equal(resolveServerSplitZoneId(499, 12500, 27500), 410);
  assert.equal(resolveServerSplitZoneId(499, 10000, 25000), 410);
  assert.equal(resolveServerSplitZoneId(499, 15000, 30000), 410);
  assert.equal(resolveServerSplitZoneId(499, 9999.99, 27500), 499);
  assert.equal(resolveServerSplitZoneId(499, -1, 13000), 499);
  assert.equal(getPlayerSplitZoneId(499, 12500, 27500), 410);
});

test('票券检查、消耗与 DEF1/DEF2 兼容/修复差异为确定性纯合同', () => {
  assert.equal(
    TICKET_RUNTIME_POLICY,
    'server-zoning-point-enforce-and-consume-ticket-v1',
  );
  assert.equal(
    DEFAULT_TICKET_DEFECT_POLICY,
    TICKET_DEFECT_POLICY.SERVER_COMPAT,
  );
  assert.equal(ITEM_SCAN_CAPACITY, 131);
  assert.equal(TICKET_UINT16_UNDERFLOW, 0xffff);

  const outbound = getTravelNeighbors('199').find(({ id }) => id === '599');
  const inbound = getTravelNeighbors('599').find(({ id }) => id === '199');
  assert.equal(outbound.direction.ticket.needItemId, 2031);
  assert.equal(inbound.direction.ticket.needItemId, 2030);
  assert.equal(outbound.direction.ticket.needItemType, 2);
  assert.equal(inbound.direction.ticket.needItemType, 2);
  assert.equal(outbound.direction.ticket.runtimePolicy, TICKET_RUNTIME_POLICY);
  assert.equal(inbound.direction.ticket.runtimePolicy, TICKET_RUNTIME_POLICY);
  assert.equal(
    getTravelNetwork().ticketRuntimePolicy,
    TICKET_RUNTIME_POLICY,
  );

  const required = {
    required: true,
    needItemId: 2031,
    needItemType: 2,
  };
  const skipped = evaluateTravelTicket({
    ticket: { required: false, needItemId: 0, needItemType: 1 },
    inventory: [],
  });
  assert.equal(skipped.ok, true);
  assert.equal(skipped.consumes, false);
  assert.equal(skipped.mutation, null);

  const missing = evaluateTravelTicket({ ticket: required, inventory: [] });
  assert.equal(missing.ok, false);
  assert.equal(missing.code, 'TRAVEL_TICKET_MISSING');
  assert.equal(missing.inventoryMutated, false);

  const noSlot = evaluateTravelTicket({
    ticket: required,
    inventory: [{
      id: 7,
      item_key: '2031',
      quantity: 2,
      slot: 24,
      equipped_slot: null,
    }],
    inventorySlots: 24,
  });
  assert.equal(noSlot.ok, false);
  assert.equal(noSlot.code, 'TRAVEL_TICKET_SLOT_MISSING');

  const equipped = evaluateTravelTicket({
    ticket: required,
    inventory: [{
      id: 8,
      item_key: '2031',
      quantity: 2,
      slot: 1,
      equipped_slot: 'weapon_R',
    }],
    inventorySlots: 24,
  });
  assert.equal(equipped.ok, false);
  assert.equal(equipped.code, 'TRAVEL_TICKET_SLOT_MISSING');

  const checkOnly = evaluateTravelTicket({
    ticket: { ...required, needItemType: 1 },
    inventory: [{
      id: 9,
      item_key: '2031',
      quantity: 3,
      slot: 0,
      equipped_slot: null,
    }],
    inventorySlots: 24,
  });
  assert.equal(checkOnly.ok, true);
  assert.equal(checkOnly.consumes, false);
  assert.equal(checkOnly.mutation, null);

  const remove = evaluateTravelTicket({
    ticket: required,
    inventory: [{
      id: 10,
      item_key: '2031',
      quantity: 1,
      slot: 2,
      equipped_slot: null,
    }],
    inventorySlots: 24,
  });
  assert.equal(remove.ok, true);
  assert.equal(remove.consumes, true);
  assert.equal(remove.inventoryItemId, 10);
  assert.equal(remove.mutation.kind, 'remove-record');
  assert.equal(remove.mutation.clearsSlotMapping, true);

  const decrement = evaluateTravelTicket({
    ticket: required,
    inventory: [{
      id: 11,
      item_key: '2031',
      quantity: 3,
      slot: 3,
      equipped_slot: null,
    }],
    inventorySlots: 24,
  });
  assert.equal(decrement.ok, true);
  assert.equal(decrement.mutation.kind, 'decrement-quantity');
  assert.equal(decrement.mutation.resultingQuantity, 2);
  assert.equal(decrement.mutation.clearsSlotMapping, false);

  const zeroInventory = [{
    id: 12,
    item_key: '2031',
    quantity: 0,
    slot: 4,
    equipped_slot: null,
  }];
  const compatZero = evaluateTravelTicket({
    ticket: required,
    inventory: zeroInventory,
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.SERVER_COMPAT,
  });
  assert.equal(compatZero.ok, true);
  assert.equal(compatZero.mutation.kind, 'underflow-quantity');
  assert.equal(compatZero.mutation.resultingQuantity, 0xffff);
  assert.equal(compatZero.defectApplied.zeroQuantityUnderflow, true);
  const repairZero = evaluateTravelTicket({
    ticket: required,
    inventory: zeroInventory,
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.REPAIRED,
  });
  assert.equal(repairZero.ok, false);
  assert.equal(repairZero.code, 'TRAVEL_TICKET_INVALID_QUANTITY');

  const duplicateInventory = [
    {
      id: 21,
      item_key: '2031',
      quantity: 2,
      slot: 0,
      equipped_slot: null,
    },
    {
      id: 22,
      item_key: '2031',
      quantity: 3,
      slot: 1,
      equipped_slot: null,
    },
  ];
  const compatSkip = evaluateTravelTicket({
    ticket: required,
    inventory: duplicateInventory,
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.SERVER_COMPAT,
    legacySkipOneBasedIndex: 1,
  });
  assert.equal(compatSkip.ok, true);
  assert.equal(compatSkip.inventoryItemId, 22);
  assert.deepEqual(compatSkip.skippedMatches, [1]);
  assert.equal(compatSkip.defectApplied.legacySkipOneBasedIndex, 1);

  const repairSkip = evaluateTravelTicket({
    ticket: required,
    inventory: duplicateInventory,
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.REPAIRED,
    legacySkipOneBasedIndex: 1,
  });
  assert.equal(repairSkip.ok, true);
  assert.equal(repairSkip.inventoryItemId, 21);
  assert.deepEqual(repairSkip.skippedMatches, []);
  assert.equal(repairSkip.defectApplied.legacySkipOneBasedIndex, null);

  const compatOnlySkipped = evaluateTravelTicket({
    ticket: required,
    inventory: [duplicateInventory[0]],
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.SERVER_COMPAT,
    legacySkipOneBasedIndex: 1,
  });
  assert.equal(compatOnlySkipped.ok, false);
  assert.equal(compatOnlySkipped.code, 'TRAVEL_TICKET_MISSING');

  const beyondCapacity = Array.from({ length: 132 }, (_, index) => ({
    id: 100 + index,
    item_key: index === 131 ? '2031' : '1001',
    quantity: 1,
    slot: index,
    equipped_slot: null,
  }));
  const beyond = evaluateTravelTicket({
    ticket: required,
    inventory: beyondCapacity,
    inventorySlots: 132,
  });
  assert.equal(beyond.ok, false);
  assert.equal(beyond.code, 'TRAVEL_TICKET_MISSING');
});

test('safepoint 与 499 国家坐标按闭区间及位模式常量实现', () => {
  assert.equal(TRAVEL_SAFEPOINT.zThreshold, -500);
  assert.equal(TRAVEL_SAFEPOINT.invalidZoneFallback, 101);
  assert.deepEqual(
    [...TRAVEL_SAFEPOINT.whitelist],
    [121, 122, 131, 221, 222, 321, 322],
  );

  const boundary = resolveTravelSafepoint({
    currentZoneId: '121',
    destinationZoneId: '121',
    z: -500,
  });
  assert.equal(boundary.eligible, true);
  assert.equal(boundary.trigger, 'destination-current');
  assert.equal(boundary.targetZoneId, '121');
  assert.equal(
    resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '599',
      z: -499.999,
    }).eligible,
    false,
  );
  assert.equal(
    resolveTravelSafepoint({
      currentZoneId: '199',
      destinationZoneId: '599',
      z: -900,
    }).eligible,
    false,
  );
  assert.equal(
    resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '599',
      z: -900,
      handoffSucceeded: true,
    }).eligible,
    false,
  );

  assert.deepEqual(getZone499SafepointCoordinates(2), {
    xBits: '0x43940000',
    yBits: '0x46f74600',
    zBits: '0xc31c0000',
    x: 296,
    y: 31651,
    z: -156,
  });
  assert.deepEqual(getZone499SafepointCoordinates(3), {
    xBits: '0x464cf000',
    yBits: '0x464fbe00',
    zBits: '0x00000000',
    x: 13116,
    y: 13295.5,
    z: 0,
  });
  assert.deepEqual(getZone499SafepointCoordinates(1), {
    xBits: '0x46c10800',
    yBits: '0x46aa0100',
    zBits: '0x439c4000',
    x: 24708,
    y: 21760.5,
    z: 312.5,
  });
});

test('499↔410 使用精确成员矩形与最小可通行边界，不覆盖整张 410', () => {
  assert.equal(COMBINED_ZONE_EXIT_BAND, config.characterRadius);
  assert.equal(WORLD_COMBINED_ZONE_EXIT_BAND, COMBINED_ZONE_EXIT_BAND);
  assert.equal(COMBINED_ZONE_EXIT_BAND, 18);

  const exit410 = getTravelNeighbors('410').find(({ id }) => id === '499');
  assert.equal(exit410.direction.exitBand, COMBINED_ZONE_EXIT_BAND);
  assert.equal(
    exit410.direction.exitBandSource,
    'web-adaptation-character-radius',
  );

  const portal499 = WORLDS.get('499').portals.find(
    ({ destinationZoneId }) => destinationZoneId === '410',
  );
  const portal410 = WORLDS.get('410').portals.find(
    ({ destinationZoneId }) => destinationZoneId === '499',
  );
  assert.deepEqual(portal499.triggerBoxes, [{
    min: { x: 10000, y: 12000 },
    max: { x: 15000, y: 17000 },
  }]);
  assert.deepEqual(portal410.triggerBoxes, [
    { min: { x: 0, y: 0 }, max: { x: 18, y: 5000 } },
    { min: { x: 4982, y: 0 }, max: { x: 5000, y: 5000 } },
    { min: { x: 0, y: 0 }, max: { x: 5000, y: 18 } },
    { min: { x: 0, y: 4982 }, max: { x: 5000, y: 5000 } },
  ]);
  assert.equal(findWorldTransitionAt(WORLDS.get('410'), 2500, 2500), null);
  assert.equal(
    findWorldTransitionAt(WORLDS.get('410'), 10, 2500)?.destinationZoneId,
    '499',
  );
  assert.equal(
    findWorldTransitionAt(WORLDS.get('499'), 12500, 14500)?.destinationZoneId,
    '410',
  );
  assert.equal(findWorldTransitionAt(WORLDS.get('499'), 5000, 5000), null);
});

test('RF-W020 验证器可为确定性合同产物双写读回并拒绝异常目录', () => {
  const contract = buildPortalTransactionContract();
  assert.equal(contract.summary.failedAssertions, 0);
  assert.ok(contract.summary.assertions >= 30);
  assert.equal(contract.generatedAt, '2026-12-18T00:00:00.000Z');
  assert.deepEqual(parsePortalTransactionCliArgs([]), {
    help: false,
    write: false,
    verify: true,
    noArg: true,
    mode: 'readback',
  });
  assert.throws(
    () => parsePortalTransactionCliArgs(['--write', '--verify']),
    /cannot be combined/u,
  );
  assert.throws(
    () => parsePortalTransactionCliArgs(['--unknown']),
    /unknown argument/u,
  );

  const outputDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w020-'),
  );
  try {
    writePortalTransactionArtifacts({ contract, outputDirectory });
    const firstHashes = Object.fromEntries(
      PORTAL_TRANSACTION_ARTIFACT_NAMES.map((name) => [
        name,
        sha256(fs.readFileSync(path.join(outputDirectory, name))),
      ]),
    );
    writePortalTransactionArtifacts({ contract, outputDirectory });
    const secondHashes = Object.fromEntries(
      PORTAL_TRANSACTION_ARTIFACT_NAMES.map((name) => [
        name,
        sha256(fs.readFileSync(path.join(outputDirectory, name))),
      ]),
    );
    assert.deepEqual(secondHashes, firstHashes);

    const verified = verifyPortalTransactionArtifacts({ outputDirectory });
    assert.equal(verified.status, 'verified');
    assert.equal(
      verified.filesChecked,
      PORTAL_TRANSACTION_ARTIFACT_NAMES.length,
    );

    fs.writeFileSync(path.join(outputDirectory, 'unexpected.txt'), 'x', 'utf8');
    assert.throws(
      () => verifyPortalTransactionArtifacts({ outputDirectory }),
      /unexpected output entries: unexpected\.txt/u,
    );
    fs.rmSync(path.join(outputDirectory, 'unexpected.txt'));

    const contractPath = path.join(
      outputDirectory,
      PORTAL_TRANSACTION_CONTRACT_NAME,
    );
    const contractBytes = fs.readFileSync(contractPath);
    fs.rmSync(contractPath);
    assert.throws(
      () => verifyPortalTransactionArtifacts({ outputDirectory }),
      /missing output entries/u,
    );
    fs.writeFileSync(contractPath, contractBytes);

    fs.rmSync(contractPath);
    fs.mkdirSync(contractPath);
    assert.throws(
      () => verifyPortalTransactionArtifacts({ outputDirectory }),
      /non-regular output entries/u,
    );
  } finally {
    fs.rmSync(outputDirectory, { recursive: true, force: true });
  }
});

test('真实运行态：199↔599 校验并扣票、失败前不变、handoff 后不退款且无计时冷却', async () => {
  const session = await createTestSession('rf_w020_ticket_user', '票券验证者');
  const { app, character } = session;
  let socket;
  try {
    socket = await session.connect();
    const connection = activeConnection(app, character.id);

    socket.send('world.travel', { worldId: '599' });
    const missingOutbound = await socket.waitFor('error');
    assert.equal(missingOutbound.payload.code, 'TRAVEL_TICKET_MISSING');
    assert.equal(connection.runtime.world.id, '199');
    assert.equal(ticketRows(app, character.id, 2031).length, 0);

    addTickets(app, character.id, [['2031', 2]]);
    const originalSave = app.database.saveCharacterRuntime.bind(app.database);
    app.database.saveCharacterRuntime = () => {
      throw new Error('simulated persistence failure');
    };
    socket.send('world.travel', { worldId: '599' });
    const persistFailure = await socket.waitFor('error');
    assert.equal(persistFailure.payload.code, 'TRAVEL_FAILED');
    assert.equal(ticketRows(app, character.id, 2031)[0].quantity, 2);
    assert.equal(connection.runtime.world.id, '199');
    app.database.saveCharacterRuntime = originalSave;

    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '599' });
    const arrived599 = await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '599',
    );
    assert.equal(arrived599.payload.world.id, '599');
    assert.equal(ticketRows(app, character.id, 2031)[0].quantity, 1);

    socket.send('world.travel', { worldId: '199' });
    const missingInbound = await socket.waitFor('error');
    assert.equal(missingInbound.payload.code, 'TRAVEL_TICKET_MISSING');
    assert.equal(ticketRows(app, character.id, 2031)[0].quantity, 1);

    addTickets(app, character.id, [['2030', 1]]);
    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '199' });
    await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '199',
    );
    assert.equal(ticketRows(app, character.id, 2030).length, 0);
    assert.equal(ticketRows(app, character.id, 2031)[0].quantity, 1);

    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '120' });
    await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '120',
    );
    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '199' });
    await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '199',
    );

    const originalTeleport = app.database.teleportCharacter.bind(app.database);
    app.database.teleportCharacter = () => {
      throw new Error('simulated post-handoff failure');
    };
    socket.send('world.travel', { worldId: '599' });
    const handoffFailure = await socket.waitFor('error');
    assert.equal(handoffFailure.payload.code, 'TRAVEL_FAILED');
    assert.equal(ticketRows(app, character.id, 2031).length, 0);
    assert.equal(connection.runtime.world.id, '199');
    app.database.teleportCharacter = originalTeleport;
  } finally {
    await socket?.close();
    await delay(20);
    await app.close();
  }
});

test('真实运行态：translocate 在途锁拒绝重入且只扣一次票', async () => {
  const session = await createTestSession('rf_w020_lock_user', '锁验证者');
  const { app, character } = session;
  let socket;
  try {
    addTickets(app, character.id, [['2031', 2]]);
    socket = await session.connect();
    const connection = activeConnection(app, character.id);
    const originalTeleport = app.database.teleportCharacter.bind(app.database);
    let nestedAttempted = false;
    app.database.teleportCharacter = (...args) => {
      if (!nestedAttempted) {
        nestedAttempted = true;
        app.hub.handleTravel(connection, { worldId: '599' });
      }
      return originalTeleport(...args);
    };
    socket.send('world.travel', { worldId: '599' });
    const inFlight = await socket.waitFor('error');
    assert.equal(inFlight.payload.code, 'TRAVEL_IN_FLIGHT');
    const arrived = await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '599',
    );
    assert.equal(arrived.payload.world.id, '599');
    assert.equal(nestedAttempted, true);
    assert.equal(ticketRows(app, character.id, 2031)[0].quantity, 1);
    assert.equal(connection.translocate, null);
  } finally {
    await socket?.close();
    await delay(20);
    await app.close();
  }
});

test('真实运行态：410 边界受阻仍可退出，低 z safepoint 仅失败路径触发', async () => {
  const session = await createTestSession('rf_w020_edge_user', '边界验证者');
  const { app, character } = session;
  let socket;
  try {
    socket = await session.connect();
    const connection = activeConnection(app, character.id);

    socket.send('world.travel', { worldId: '499' });
    await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '499',
    );
    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '410' });
    await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '410',
    );
    const world410 = WORLDS.get('410');
    assert.equal(canOccupy(world410, 700, 18.2, 18), true);
    assert.equal(canOccupy(world410, 700, 17.7, 18), false);
    connection.entity.x = 700;
    connection.entity.y = 18.2;
    connection.entity.z = 0;
    socket.discard('travel.arrived');
    socket.send('input.move', { seq: 1, dx: 0, dy: -1 });
    const exited = await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '499',
      5_000,
    );
    assert.equal(exited.payload.world.id, '499');
    assert.equal(
      findWorldTransitionAt(
        WORLDS.get('499'),
        connection.entity.x,
        connection.entity.y,
      ),
      null,
    );

    socket.send('world.travel', { worldId: '199' });
    await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '199',
    );
    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '121' });
    await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '121',
    );

    clearInterval(app.hub.timer);
    app.hub.timer = null;
    connection.entity.z = -500;
    socket.discard('error');
    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '9999' });
    const invalid = await socket.waitFor('error');
    assert.equal(invalid.payload.code, 'DESTINATION_ZONE_NOT_PLAYABLE');
    const safe = await socket.waitFor('travel.arrived');
    assert.equal(safe.payload.world.id, '121');
    assert.equal(safe.payload.safepoint.eligible, true);
    assert.equal(safe.payload.safepoint.reason, 'safepoint');
    assert.ok(connection.entity.z > -500);
    let safePosition = {
      x: connection.entity.x,
      y: connection.entity.y,
    };

    connection.entity.z = -500;
    socket.discard('error');
    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '121' });
    const sameZoneFailure = await socket.waitFor('error');
    assert.equal(sameZoneFailure.payload.code, 'ALREADY_THERE');
    const sameZoneSafepoint = await socket.waitFor('travel.arrived');
    assert.equal(sameZoneSafepoint.payload.world.id, '121');
    assert.equal(
      sameZoneSafepoint.payload.safepoint.trigger,
      'destination-current',
    );
    assert.equal(sameZoneSafepoint.payload.safepoint.eligible, true);
    assert.ok(connection.entity.z > -500);
    safePosition = {
      x: connection.entity.x,
      y: connection.entity.y,
    };

    connection.entity.z = -499.999;
    socket.discard('error');
    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '9999' });
    const above = await socket.waitFor('error');
    assert.equal(above.payload.code, 'DESTINATION_ZONE_NOT_PLAYABLE');
    await delay(30);
    assert.equal(
      socket.queue.filter((message) => message.type === 'travel.arrived').length,
      0,
    );
    assert.deepEqual(
      { x: connection.entity.x, y: connection.entity.y },
      safePosition,
    );

    connection.entity.z = -500;
    socket.discard('error');
    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '199' });
    const success = await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '199',
    );
    assert.equal(success.payload.safepoint, undefined);
    assert.equal(connection.runtime.world.id, '199');
  } finally {
    await socket?.close();
    await delay(20);
    await app.close();
  }
});
