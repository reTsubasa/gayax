#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import {
  chromium,
} from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createApplication } from '../src/server.js';
import {
  getItem,
  getItemEquipmentSlots,
} from '../src/game-data.js';
import { buildInventoryUsePlan } from '../src/item-use.js';

export const RF_W075_SCHEMA =
  'gayax-rf-w075-inventory-full-matrix-browser-v1';
export const RF_W075_ROUND = 178;
export const RF_W075_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W075_ACCOUNT = Object.freeze({
  username: 'demo_player',
  userId: 1,
  characterId: 10,
  characterName: '123123',
});

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const outputRoot = path.join(
  webRoot,
  'output',
  'forward-rf-w075-inventory-full-matrix-browser',
  `round-${RF_W075_ROUND}`,
);
const defaultOutputPath = path.join(outputRoot, 'browser-witness.json');
const defaultScreenshotDirectory = path.join(outputRoot, 'screenshots');

function sha256File(filePath) {
  return createHash('sha256')
    .update(fs.readFileSync(filePath))
    .digest('hex');
}

export function defaultRfW075SourceDb() {
  const dataDirectory = path.join(webRoot, 'data');
  const directCandidates = fs.readdirSync(dataDirectory)
    .filter((name) => /^gayax-web\.before-v0\.5\.9-.*\.sqlite$/u.test(name))
    .sort()
    .reverse();
  if (directCandidates.length > 0) {
    return path.join(dataDirectory, directCandidates[0]);
  }
  return path.join(
    dataDirectory,
    'gayax-web.before-v0.5.9-20261220-061807.sqlite',
  );
}

export function parseRfW075CliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new TypeError('argv must be an array');
  const args = argv.filter((entry) => entry !== '--');
  let help = false;
  let write = false;
  let outputPath = defaultOutputPath;
  let screenshotDirectory = defaultScreenshotDirectory;
  let sourceDb = defaultRfW075SourceDb();
  const seen = new Set();
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (
      seen.has(arg)
      && arg !== '--output'
      && arg !== '--screenshots'
      && arg !== '--source-db'
    ) {
      throw new Error(`duplicate argument: ${arg}`);
    }
    seen.add(arg);
    if (arg === '--help') {
      help = true;
    } else if (arg === '--write') {
      write = true;
    } else if (
      arg === '--output'
      || arg === '--screenshots'
      || arg === '--source-db'
    ) {
      const next = args[index + 1];
      if (!next || next.startsWith('--')) {
        throw new Error(`${arg} requires a file or directory path`);
      }
      if (arg === '--output') outputPath = path.resolve(next);
      else if (arg === '--screenshots') screenshotDirectory = path.resolve(next);
      else sourceDb = path.resolve(next);
      index += 1;
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  if (
    help
    && (
      write
      || seen.has('--output')
      || seen.has('--screenshots')
      || seen.has('--source-db')
    )
  ) {
    throw new Error('--help cannot be combined with other arguments');
  }
  return {
    help,
    write,
    outputPath,
    screenshotDirectory,
    sourceDb,
  };
}

function helpText() {
  return [
    'Usage: node scripts/rf-w075-inventory-full-matrix-browser.mjs [options]',
    '',
    'Options:',
    '  --write                    Write browser-witness.json and screenshots',
    '  --output <path>            Override witness JSON path (requires --write)',
    '  --screenshots <directory>  Override screenshot directory (requires --write)',
    '  --source-db <path>         Copy this SQLite snapshot into an isolated server',
    '  --help                     Show this help without launching Chromium',
    '',
    'Replays the full 123123 v0.5.9 inventory card and action matrix against an',
    'isolated copy of the production backup. The source database is never opened for writing.',
  ].join('\n');
}

export function expectedInventoryActionKinds(entry) {
  const item = getItem(Number(entry.itemId));
  if (!item) return [];
  if (entry.equippedSlot) return ['unequip'];
  const actions = [];
  if (buildInventoryUsePlan({ itemId: Number(entry.itemId), item }).ok) {
    actions.push('use');
  }
  for (const slot of getItemEquipmentSlots(item)) {
    actions.push(`equip:${slot}`);
  }
  actions.push('discard');
  return actions;
}

export function buildInventoryExpectation(entry) {
  const item = getItem(Number(entry.itemId));
  const kinds = expectedInventoryActionKinds(entry);
  const notes = [];
  if (entry.equippedSlot) notes.push('已装备：需先卸下后才能丢弃或使用。');
  if (Number(entry.itemId) === 1761) {
    notes.push('该物品的使用效果暂未开放，当前无法使用；仍可丢弃。');
  } else if (item?.category === 'bag') {
    notes.push('该物品是容器类道具，当前不能直接使用或装备；仍可丢弃。');
  } else if (
    !entry.equippedSlot
    && getItemEquipmentSlots(item).length === 0
    && !kinds.includes('use')
  ) {
    notes.push('该物品当前不能直接使用或装备；仍可丢弃。');
  }
  return {
    itemId: Number(entry.itemId),
    name: item?.name ?? '',
    equippedSlot: entry.equippedSlot ?? null,
    actionKinds: kinds,
    notes,
    usable: kinds.includes('use'),
  };
}

function attachDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
  };
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => diagnostics.pageErrors.push(error.message));
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    if (response.status() < 400) return;
    diagnostics.failedResponses.push({
      method: response.request().method(),
      url: response.url(),
      path: new URL(response.url()).pathname,
      status: response.status(),
    });
  });
  return diagnostics;
}

async function captureScreenshot(page, directory, filename) {
  const targetPath = path.join(directory, filename);
  await page.screenshot({ path: targetPath });
  return {
    file: filename,
    bytes: fs.statSync(targetPath).size,
    sha256: sha256File(targetPath),
  };
}

async function waitForWorldReady(page) {
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
  await page.waitForFunction(() => {
    const loading = document.querySelector('#gameLoading');
    const error = document.querySelector('#gameError');
    const hp = document.querySelector('#hudHpText')?.textContent?.trim() ?? '';
    const coords = document.querySelector('#hudCoords')?.textContent?.trim() ?? '';
    return loading?.hidden === true
      && (error?.hidden === true || !error)
      && /^HP\s+\d+\s*\/\s*\d+$/u.test(hp)
      && /^-?\d+,\s*-?\d+$/u.test(coords);
  }, undefined, { timeout: 90_000 });
}

function activeConnection(app, characterId) {
  return Array.from(app.hub.connections).find((connection) => (
    connection.state === 'active'
    && String(connection.entity?.id) === String(characterId)
  )) ?? null;
}

async function waitForConnection(app, characterId) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const connection = activeConnection(app, characterId);
    if (connection) return connection;
    await delay(100);
  }
  throw new Error('browser did not establish an active game connection');
}

async function readInventoryUi(page) {
  return page.evaluate(() => {
    const popover = document.querySelector('#itemCardPopover');
    const card = popover && !popover.hidden
      ? popover.querySelector('.item-detail-card')
      : null;
    const rect = (node) => {
      if (!node) return null;
      const box = node.getBoundingClientRect();
      return {
        left: box.left,
        top: box.top,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      };
    };
    return {
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      drawers: {
        characterVisible: document.querySelector('#gameDrawer')?.hidden === false,
        inventoryVisible: document.querySelector('#inventoryDrawer')?.hidden === false,
      },
      inventoryScroll: (() => {
        const body = document.querySelector('#inventoryDrawerBody');
        return {
          scrollTop: body?.scrollTop ?? 0,
          scrollHeight: body?.scrollHeight ?? 0,
          clientHeight: body?.clientHeight ?? 0,
        };
      })(),
      tiles: [...document.querySelectorAll(
        '#inventoryDrawerBody .inventory-item[data-inventory-item-id]',
      )].map((tile) => ({
        inventoryItemId: Number(tile.dataset.inventoryItemId),
        itemId: Number(tile.dataset.itemId),
        name: tile.dataset.itemName ?? '',
        equipped: tile.classList.contains('is-equipped'),
        expanded: tile.getAttribute('aria-expanded') === 'true',
        quantityBadge:
          tile.querySelector('.item-card-tile-badge.is-quantity')?.textContent?.trim()
          ?? '',
      })),
      expandedInventoryIds: [...document.querySelectorAll(
        '#inventoryDrawerBody .inventory-item[aria-expanded="true"]',
      )].map((tile) => Number(tile.dataset.inventoryItemId)),
      card: {
        visible: Boolean(popover && !popover.hidden),
        popoverRect: rect(popover),
        cardRect: rect(card),
        context: popover?.dataset.itemCardContext ?? null,
        key: popover?.dataset.itemCardKey ?? null,
        title: document.querySelector('#itemCardTitle')?.textContent?.trim() ?? '',
        meta: popover?.querySelector('.item-card-meta')?.textContent?.trim() ?? '',
        statuses: [...document.querySelectorAll(
          '#itemCardPopover .item-card-status',
        )].map((node) => ({
          label: node.querySelector('small')?.textContent?.trim() ?? '',
          value: node.querySelector('strong')?.textContent?.trim() ?? '',
        })),
        notes: [...document.querySelectorAll(
          '#itemCardPopover .item-card-notes p',
        )].map((node) => node.textContent?.trim() ?? '').filter(Boolean),
        actions: [...document.querySelectorAll(
          '#itemCardPopover .item-card-action',
        )].map((button) => ({
          kind: button.dataset.itemCardAction ?? '',
          label: button.textContent?.trim() ?? '',
          disabled: button.disabled,
          equipmentSlot: button.dataset.equipmentSlot ?? null,
        })),
      },
      toast: {
        text: document.querySelector('#toast')?.textContent?.trim() ?? '',
        visible: Boolean(
          document.querySelector('#toast')?.classList.contains('is-visible'),
        ),
      },
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
    };
  });
}

async function openCharacterDrawer(page) {
  const button = page.locator(
    '#gameView .dock-actions button[data-panel="character"]',
  );
  await button.waitFor({ state: 'visible', timeout: 15_000 });
  if (await page.locator('#gameDrawer').isHidden()) await button.click();
  await page.locator('#gameDrawer').waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await page.locator('#drawerBody .equipment-slot-card.paperdoll-slot').first()
    .waitFor({ state: 'visible', timeout: 20_000 });
}

async function openInventoryDrawer(page, { touch = false } = {}) {
  const button = page.locator(
    '#gameView .dock-actions button[data-panel="inventory"]',
  );
  await button.waitFor({ state: 'visible', timeout: 15_000 });
  if (await page.locator('#inventoryDrawer').isHidden()) {
    if (touch) await button.tap();
    else await button.click();
  }
  await page.locator('#inventoryDrawer').waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await page.waitForFunction(() => (
    !document.querySelector('#inventoryDrawerBody')?.textContent?.includes('正在整理行囊')
    && Boolean(document.querySelector('#inventoryDrawerBody .inventory-item'))
  ), undefined, { timeout: 20_000 });
  return readInventoryUi(page);
}

async function openInventoryCard(page, inventoryItemId, { touch = false } = {}) {
  const tile = page.locator(
    `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
  );
  await tile.waitFor({ state: 'visible', timeout: 15_000 });
  await tile.scrollIntoViewIfNeeded();
  if (touch) await tile.tap();
  else await tile.click();
  await page.locator('#itemCardPopover').waitFor({
    state: 'visible',
    timeout: 10_000,
  });
  await page.waitForFunction((expectedId) => {
    const popover = document.querySelector('#itemCardPopover');
    return popover?.hidden === false
      && popover.dataset.itemCardKey?.split(':')?.[1] === String(expectedId);
  }, inventoryItemId, { timeout: 10_000 });
  await delay(120);
  return readInventoryUi(page);
}

async function closeOpenCard(page) {
  if (await page.locator('#itemCardPopover').isVisible()) {
    await page.keyboard.press('Escape');
    await page.locator('#itemCardPopover').waitFor({
      state: 'hidden',
      timeout: 10_000,
    });
  }
}

function readDbInventory(app, characterId) {
  return app.database.getInventory(characterId).map((row) => ({
    id: Number(row.id),
    characterId: Number(row.character_id),
    itemId: Number(row.item_key),
    quantity: Number(row.quantity),
    slot: Number(row.slot),
    equippedSlot: row.equipped_slot ?? null,
  }));
}

function actionKinds(card) {
  return card.actions.map((action) => (
    action.kind === 'equip' && action.equipmentSlot
      ? `equip:${action.equipmentSlot}`
      : action.kind
  ));
}

function waitForPostResponse(page, pathname) {
  return page.waitForResponse((response) => (
    response.request().method() === 'POST'
    && new URL(response.url()).pathname === pathname
  ), { timeout: 20_000 });
}

async function readSocketLog(page) {
  return page.evaluate(() => ({
    sent: window.__rfW075Socket?.sent ?? [],
    received: window.__rfW075Socket?.received ?? [],
  }));
}

async function waitForProtocolFrame(page, {
  direction,
  since,
  type,
  payloadMatch = {},
  timeout = 25_000,
}) {
  const key = direction === 'sent' ? 'sent' : 'received';
  await page.waitForFunction(({
    logKey,
    start,
    expectedType,
    expectedPayload,
  }) => {
    const entries = window.__rfW075Socket?.[logKey] ?? [];
    return entries.slice(start).some((entry) => {
      if (entry?.frame?.type !== expectedType) return false;
      return Object.entries(expectedPayload).every(([field, expected]) => (
        String(entry.frame?.payload?.[field]) === String(expected)
      ));
    });
  }, {
    logKey: key,
    start: since,
    expectedType: type,
    expectedPayload: payloadMatch,
  }, { timeout });
  const entries = (await readSocketLog(page))[key];
  const index = entries.findIndex((entry, position) => (
    position >= since
    && entry?.frame?.type === type
    && Object.entries(payloadMatch).every(([field, expected]) => (
      String(entry.frame?.payload?.[field]) === String(expected)
    ))
  ));
  assert.ok(index >= 0, `missing ${direction} ${type}`);
  return { index, frame: entries[index].frame };
}

async function enterSeededWorld(page, baseUrl, { touch = false } = {}) {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  const card = page.locator(
    `#characterList .character-card[data-character-id="${RF_W075_ACCOUNT.characterId}"]`,
  );
  await card.waitFor({ state: 'visible', timeout: 30_000 });
  if (touch) await card.locator('.enter-button').tap();
  else await card.locator('.enter-button').click();
  await waitForWorldReady(page);
}

function assertPopoverInViewport(card, viewport) {
  assert.ok(card.popoverRect, 'missing item card popover rect');
  assert.ok(card.popoverRect.left >= -1, 'card popover clipped on the left');
  assert.ok(card.popoverRect.top >= -1, 'card popover clipped on the top');
  assert.ok(
    card.popoverRect.right <= viewport.width + 1,
    'card popover clipped on the right',
  );
  assert.ok(
    card.popoverRect.bottom <= viewport.height + 1,
    'card popover clipped on the bottom',
  );
}

async function installSocketTracker(context, sessionToken) {
  await context.addInitScript(({ isolatedSessionToken, logKey }) => {
    localStorage.setItem('gayax-web-session-v1', isolatedSessionToken);
    const NativeWebSocket = window.WebSocket;
    const sent = [];
    const received = [];
    const recordedRequests = new Set([
      'inventory.use',
      'player.refresh',
    ]);
    const recordedResponses = new Set([
      'inventory.use.started',
      'item.cast.completed',
      'inventory.updated',
      'travel.arrived',
      'error',
    ]);
    const compactFrame = (frame) => {
      if (frame?.type !== 'travel.arrived') return frame;
      const payload = frame.payload ?? {};
      return {
        v: frame.v,
        type: frame.type,
        seq: frame.seq,
        payload: {
          selfId: payload.selfId,
          world: payload.world
            ? { id: payload.world.id, name: payload.world.name }
            : null,
        },
      };
    };
    class TrackedWebSocket extends NativeWebSocket {
      constructor(url, protocols) {
        if (protocols === undefined) super(url);
        else super(url, protocols);
        this.addEventListener('message', (event) => {
          try {
            const frame = JSON.parse(event.data);
            if (recordedResponses.has(frame?.type)) {
              received.push({ at: Date.now(), frame: compactFrame(frame) });
              if (received.length > 500) received.shift();
            }
          } catch {}
        });
      }

      send(data) {
        try {
          const frame = JSON.parse(data);
          if (recordedRequests.has(frame?.type)) {
            sent.push({ at: Date.now(), frame });
            if (sent.length > 500) sent.shift();
          }
        } catch {}
        return super.send(data);
      }
    }
    window.WebSocket = TrackedWebSocket;
    window[logKey] = { sent, received };
  }, { isolatedSessionToken: sessionToken, logKey: '__rfW075Socket' });
}

function installDialogRecorder(page, dialogs, dialogModes) {
  page.on('dialog', async (dialog) => {
    const mode = dialogModes.shift() ?? 'accept';
    dialogs.push({
      at: Date.now(),
      type: dialog.type(),
      message: dialog.message(),
      mode,
    });
    if (mode === 'dismiss') await dialog.dismiss();
    else await dialog.accept();
  });
}

async function inspectInventoryCards(page, initialInventory) {
  const matrix = [];
  for (const entry of initialInventory) {
    const cardState = await openInventoryCard(page, entry.id);
    const expectation = buildInventoryExpectation(entry);
    assert.equal(cardState.card.visible, true, `card hidden for ${entry.id}`);
    assert.equal(cardState.card.title, expectation.name);
    assert.deepEqual(
      actionKinds(cardState.card),
      expectation.actionKinds,
      `actions mismatch for ${entry.id}/${expectation.name}`,
    );
    for (const note of expectation.notes) {
      assert.ok(
        cardState.card.notes.includes(note),
        `missing note for ${entry.id}: ${note}`,
      );
    }
    assert.equal(
      cardState.card.actions.every((action) => action.disabled === false),
      true,
      `unexpected disabled action for ${entry.id}`,
    );
    assertPopoverInViewport(cardState.card, cardState.viewport);
    matrix.push({
      inventoryItemId: entry.id,
      itemId: entry.itemId,
      name: expectation.name,
      equippedSlot: entry.equippedSlot,
      actionKinds: actionKinds(cardState.card),
      notes: cardState.card.notes,
      statuses: cardState.card.statuses,
    });
    await closeOpenCard(page);
  }
  return matrix;
}

async function queryDirectDiscard(baseUrl, token, payload) {
  const response = await fetch(`${baseUrl}/api/inventory/discard`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return {
    status: response.status,
    body: await response.json(),
  };
}

export async function runRfW075InventoryFullMatrixQa(argv = [], {
  stdout = (chunk) => process.stdout.write(chunk),
} = {}) {
  const options = parseRfW075CliArgs(argv);
  if (options.help) {
    stdout(`${helpText()}\n`);
    return { exitCode: 0, mode: 'help' };
  }
  if (options.outputPath !== defaultOutputPath && !options.write) {
    throw new Error('--output requires --write');
  }
  if (
    options.screenshotDirectory !== defaultScreenshotDirectory
    && !options.write
  ) {
    throw new Error('--screenshots requires --write');
  }
  const { sourceDb } = options;
  if (!fs.existsSync(sourceDb) || !fs.statSync(sourceDb).isFile()) {
    throw new Error(`source database does not exist: ${sourceDb}`);
  }

  const startedAt = new Date().toISOString();
  const sourceDbHashBefore = sha256File(sourceDb);
  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-rf-w075-'));
  const isolatedDbPath = path.join(tempDirectory, 'snapshot.sqlite');
  fs.copyFileSync(sourceDb, isolatedDbPath);
  const isolatedDbHash = sha256File(isolatedDbPath);
  assert.equal(isolatedDbHash, sourceDbHashBefore);

  const serverErrors = [];
  const scenarioResults = [];
  const screenshots = [];
  const expectedFailedResponses = [];
  let diagnostics = null;
  let mobileDiagnostics = null;
  let browser = null;
  let browserVersion = null;
  let desktopContext = null;
  let mobileContext = null;
  let fatalError = null;
  let initialInventory = [];
  let finalInventory = [];
  let cardMatrix = [];
  let desktopSocketSummary = null;
  let mobileSocketSummary = null;
  let sourceDbHashAfter = null;

  const app = createApplication({
    dbPath: isolatedDbPath,
    host: '127.0.0.1',
    port: 0,
    random: () => 0.5,
    mobRandom: () => 0.5,
    mobAiEnabled: false,
    logger: {
      error(...args) {
        serverErrors.push(args.map((value) => (
          value instanceof Error ? value.stack || value.message : String(value)
        )).join(' '));
      },
      warn() {},
      info() {},
      log() {},
    },
  });

  function scenario(id, title, fn) {
    try {
      const details = fn();
      scenarioResults.push({ id, title, status: 'passed', details });
      return true;
    } catch (error) {
      scenarioResults.push({
        id,
        title,
        status: 'failed',
        error: error?.message || String(error),
      });
      return false;
    }
  }

  async function scenarioAsync(id, title, fn) {
    try {
      const details = await fn();
      scenarioResults.push({ id, title, status: 'passed', details });
      return true;
    } catch (error) {
      scenarioResults.push({
        id,
        title,
        status: 'failed',
        error: error?.message || String(error),
      });
      return false;
    }
  }

  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const { token: sessionToken } = app.database.createSession(
      RF_W075_ACCOUNT.userId,
      60 * 60 * 1000,
    );
    browser = await chromium.launch({
      executablePath: RF_W075_CHROME_PATH,
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    browserVersion = browser.version();
    desktopContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await installSocketTracker(desktopContext, sessionToken);
    fs.mkdirSync(options.screenshotDirectory, { recursive: true });
    for (const name of fs.readdirSync(options.screenshotDirectory)) {
      if (/^\d{2}-.*\.png$/u.test(name)) {
        fs.rmSync(path.join(options.screenshotDirectory, name), { force: true });
      }
    }

    const page = await desktopContext.newPage();
    page.setDefaultTimeout(30_000);
    diagnostics = attachDiagnostics(page);
    const dialogs = [];
    const dialogModes = [];
    installDialogRecorder(page, dialogs, dialogModes);
    const discardRequests = [];
    page.on('request', (request) => {
      if (
        request.method() === 'POST'
        && new URL(request.url()).pathname === '/api/inventory/discard'
      ) {
        discardRequests.push(JSON.parse(request.postData() || '{}'));
      }
    });
    const staticResponses = new Map();
    page.on('response', (response) => {
      const pathname = new URL(response.url()).pathname;
      if (pathname === '/game-app.js' || pathname === '/api/version') {
        staticResponses.set(pathname, {
          status: response.status(),
          cacheControl: response.headers()['cache-control'] ?? null,
        });
      }
    });

    await enterSeededWorld(page, baseUrl);
    const connection = await waitForConnection(
      app,
      RF_W075_ACCOUNT.characterId,
    );
    initialInventory = readDbInventory(app, RF_W075_ACCOUNT.characterId);
    await openCharacterDrawer(page);
    const initialUi = await openInventoryDrawer(page);
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '01-v059-full-inventory-desktop.png',
    ));
    scenario(
      'released-baseline',
      'v0.5.9 character 123123 loads all 24 real inventory rows in both drawers',
      () => {
        assert.equal(connection.entity.name, RF_W075_ACCOUNT.characterName);
        assert.equal(initialInventory.length, 24);
        assert.equal(initialUi.tiles.length, 24);
        assert.equal(initialUi.drawers.characterVisible, true);
        assert.equal(initialUi.drawers.inventoryVisible, true);
        assert.equal(staticResponses.get('/api/version')?.status, 200);
        assert.equal(staticResponses.get('/game-app.js')?.cacheControl, 'no-cache');
        return {
          characterName: connection.entity.name,
          inventoryRows: initialInventory.length,
          characterDrawerVisible: initialUi.drawers.characterVisible,
          inventoryDrawerVisible: initialUi.drawers.inventoryVisible,
          gameAppCacheControl: staticResponses.get('/game-app.js')?.cacheControl,
        };
      },
    );

    await scenarioAsync(
      'full-card-matrix',
      'All 24 inventory rows expose the exact evidence-gated actions and notes',
      async () => {
        cardMatrix = await inspectInventoryCards(page, initialInventory);
        const counts = {
          equipped: cardMatrix.filter((row) => row.equippedSlot).length,
          usableConsumables: cardMatrix.filter((row) => (
            row.actionKinds.includes('use')
          )).length,
          failClosedConsumables: cardMatrix.filter((row) => (
            row.itemId === 1761
          )).length,
          equippableUnequipped: cardMatrix.filter((row) => (
            !row.equippedSlot
            && row.actionKinds.some((kind) => kind.startsWith('equip:'))
          )).length,
          discardable: cardMatrix.filter((row) => (
            row.actionKinds.includes('discard')
          )).length,
        };
        assert.equal(counts.equipped, 7);
        assert.equal(counts.usableConsumables, 4);
        assert.equal(counts.failClosedConsumables, 1);
        assert.equal(counts.equippableUnequipped, 8);
        assert.equal(counts.discardable, 17);
        await openInventoryCard(page, 161);
        screenshots.push(await captureScreenshot(
          page,
          options.screenshotDirectory,
          '02-necklace-equipment-card.png',
        ));
        await closeOpenCard(page);
        await openInventoryCard(page, 158);
        screenshots.push(await captureScreenshot(
          page,
          options.screenshotDirectory,
          '03-shield-equipment-card-bottom-row.png',
        ));
        await closeOpenCard(page);
        return counts;
      },
    );

    await scenarioAsync(
      'equipped-api-protection',
      'Equipped gear cannot be permanently deleted through the direct API',
      async () => {
        const before = readDbInventory(app, RF_W075_ACCOUNT.characterId);
        const result = await queryDirectDiscard(baseUrl, sessionToken, {
          characterId: RF_W075_ACCOUNT.characterId,
          inventoryItemId: 126,
          expectedQuantity: 1,
        });
        const after = readDbInventory(app, RF_W075_ACCOUNT.characterId);
        assert.equal(result.status, 409);
        assert.equal(result.body?.error?.code, 'ITEM_EQUIPPED');
        assert.deepEqual(after, before);
        return {
          status: result.status,
          code: result.body?.error?.code,
          inventoryUnchanged: true,
        };
      },
    );

    await scenarioAsync(
      'accessory-equip-unequip-discard',
      'An equipped accessory can be unequipped, card-reopened, discarded and persisted',
      async () => {
        let state = await openInventoryCard(page, 161);
        assert.deepEqual(actionKinds(state.card), ['equip:neck', 'discard']);
        const [equipResponse] = await Promise.all([
          waitForPostResponse(page, '/api/inventory/equip'),
          page.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="equip"][data-equipment-slot="neck"]',
          ).click(),
        ]);
        assert.equal(equipResponse.status(), 200);
        await page.waitForFunction(() => (
          document.querySelector('#itemCardPopover')?.hidden === false
          && Boolean(document.querySelector(
            '#itemCardPopover .item-card-action[data-item-card-action="unequip"]',
          ))
        ), undefined, { timeout: 15_000 });
        await delay(220);
        state = await readInventoryUi(page);
        assert.deepEqual(actionKinds(state.card), ['unequip']);
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .find((row) => row.id === 161)?.equippedSlot,
          'neck',
        );
        screenshots.push(await captureScreenshot(
          page,
          options.screenshotDirectory,
          '04-necklace-equipped.png',
        ));

        const [unequipResponse] = await Promise.all([
          waitForPostResponse(page, '/api/inventory/unequip'),
          page.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="unequip"]',
          ).click(),
        ]);
        assert.equal(unequipResponse.status(), 200);
        await page.waitForFunction(() => (
          document.querySelector('#itemCardPopover')?.hidden === false
          && Boolean(document.querySelector(
            '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
          ))
        ), undefined, { timeout: 15_000 });
        await delay(220);
        state = await readInventoryUi(page);
        assert.deepEqual(actionKinds(state.card), ['equip:neck', 'discard']);
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .find((row) => row.id === 161)?.equippedSlot,
          null,
        );

        const [discardResponse] = await Promise.all([
          waitForPostResponse(page, '/api/inventory/discard'),
          page.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
          ).click(),
        ]);
        assert.equal(discardResponse.status(), 200);
        await page.waitForFunction(() => (
          !document.querySelector(
            '#inventoryDrawerBody .inventory-item[data-inventory-item-id="161"]',
          )
        ), undefined, { timeout: 15_000 });
        state = await readInventoryUi(page);
        assert.equal(state.toast.text, '已丢弃「腐烂银项链」1 件');
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .some((row) => row.id === 161),
          false,
        );
        assert.equal(dialogs.at(-1)?.type, 'confirm');
        assert.match(dialogs.at(-1)?.message ?? '', /腐烂银项链/u);
        return {
          equipStatus: equipResponse.status(),
          unequipStatus: unequipResponse.status(),
          discardStatus: discardResponse.status(),
          toast: state.toast.text,
        };
      },
    );

    await scenarioAsync(
      'bracelet-equip-unequip-discard',
      'A dual-slot wrist accessory can equip to one slot, unequip and discard',
      async () => {
        let state = await openInventoryCard(page, 163);
        assert.deepEqual(
          actionKinds(state.card),
          ['equip:wrist_L', 'equip:wrist_R', 'discard'],
        );
        const [equipResponse] = await Promise.all([
          waitForPostResponse(page, '/api/inventory/equip'),
          page.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="equip"][data-equipment-slot="wrist_L"]',
          ).click(),
        ]);
        assert.equal(equipResponse.status(), 200);
        await page.waitForFunction(() => (
          document.querySelector('#itemCardPopover')?.hidden === false
          && document.querySelector('#itemCardPopover')?.dataset.itemCardKey
            ?.split(':')?.[1] === '163'
          && Boolean(document.querySelector(
            '#itemCardPopover .item-card-action[data-item-card-action="unequip"]',
          ))
        ), undefined, { timeout: 15_000 });
        await delay(220);
        state = await readInventoryUi(page);
        assert.deepEqual(actionKinds(state.card), ['unequip']);
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .find((row) => row.id === 163)?.equippedSlot,
          'wrist_L',
        );
        screenshots.push(await captureScreenshot(
          page,
          options.screenshotDirectory,
          '05-bracelet-wrist-left-equipped.png',
        ));

        const [unequipResponse] = await Promise.all([
          waitForPostResponse(page, '/api/inventory/unequip'),
          page.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="unequip"]',
          ).click(),
        ]);
        assert.equal(unequipResponse.status(), 200);
        await page.waitForFunction(() => (
          document.querySelector('#itemCardPopover')?.hidden === false
          && Boolean(document.querySelector(
            '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
          ))
        ), undefined, { timeout: 15_000 });
        await delay(220);
        state = await readInventoryUi(page);
        assert.deepEqual(
          actionKinds(state.card),
          ['equip:wrist_L', 'equip:wrist_R', 'discard'],
        );
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .find((row) => row.id === 163)?.equippedSlot,
          null,
        );

        const [discardResponse] = await Promise.all([
          waitForPostResponse(page, '/api/inventory/discard'),
          page.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
          ).click(),
        ]);
        assert.equal(discardResponse.status(), 200);
        await page.waitForFunction(() => (
          !document.querySelector(
            '#inventoryDrawerBody .inventory-item[data-inventory-item-id="163"]',
          )
        ), undefined, { timeout: 15_000 });
        state = await readInventoryUi(page);
        assert.equal(state.toast.text, '已丢弃「腐烂银手镯」1 件');
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .some((row) => row.id === 163),
          false,
        );
        return {
          equipStatus: equipResponse.status(),
          unequipStatus: unequipResponse.status(),
          discardStatus: discardResponse.status(),
          toast: state.toast.text,
        };
      },
    );

    await scenarioAsync(
      'firecracker-fail-closed-discard',
      'The unresolved firecracker remains non-usable but can be permanently discarded',
      async () => {
        const state = await openInventoryCard(page, 160);
        assert.deepEqual(actionKinds(state.card), ['discard']);
        assert.ok(
          state.card.notes.includes(
            '该物品的使用效果暂未开放，当前无法使用；仍可丢弃。',
          ),
        );
        const [response] = await Promise.all([
          waitForPostResponse(page, '/api/inventory/discard'),
          page.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
          ).click(),
        ]);
        assert.equal(response.status(), 200);
        await page.waitForFunction(() => (
          !document.querySelector(
            '#inventoryDrawerBody .inventory-item[data-inventory-item-id="160"]',
          )
        ), undefined, { timeout: 15_000 });
        const after = await readInventoryUi(page);
        assert.equal(after.toast.text, '已丢弃「永恒的时间[鞭炮]」1 件');
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .some((row) => row.id === 160),
          false,
        );
        screenshots.push(await captureScreenshot(
          page,
          options.screenshotDirectory,
          '06-firecracker-discarded.png',
        ));
        return {
          status: response.status(),
          toast: after.toast.text,
          actionKinds: actionKinds(state.card),
        };
      },
    );

    await scenarioAsync(
      'shield-cancel-confirm',
      'Cancelling the discard confirmation leaves the bottom-row shield untouched',
      async () => {
        await openInventoryCard(page, 158);
        const requestCountBefore = discardRequests.length;
        dialogModes.push('dismiss');
        await page.locator(
          '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
        ).click();
        await delay(350);
        assert.equal(discardRequests.length, requestCountBefore);
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .some((row) => row.id === 158),
          true,
        );
        const state = await readInventoryUi(page);
        assert.equal(state.card.visible, false);
        assert.equal(dialogs.at(-1)?.mode, 'dismiss');
        return {
          confirmMessage: dialogs.at(-1)?.message,
          requestSent: false,
          itemRetained: true,
          cardClosedAfterAction: true,
        };
      },
    );

    await scenarioAsync(
      'discard-error-recovery',
      'A 409 discard failure surfaces the message, reloads the drawer and keeps the item',
      async () => {
        await openInventoryCard(page, 158);
        const routePattern = '**/api/inventory/discard';
        const failurePayload = {
          error: {
            code: 'ITEM_CHANGED',
            message: '物品数量已变化，请刷新背包',
          },
        };
        await page.route(routePattern, async (route) => {
          if (route.request().method() !== 'POST') {
            await route.continue();
            return;
          }
          expectedFailedResponses.push({
            path: '/api/inventory/discard',
            status: 409,
            code: 'ITEM_CHANGED',
          });
          await route.fulfill({
            status: 409,
            contentType: 'application/json',
            body: JSON.stringify(failurePayload),
          });
        });
        try {
          const [response] = await Promise.all([
            waitForPostResponse(page, '/api/inventory/discard'),
            page.locator(
              '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
            ).click(),
          ]);
          assert.equal(response.status(), 409);
          await page.waitForFunction(() => (
            document.querySelector('#toast')?.textContent?.trim()
              === '物品数量已变化，请刷新背包'
          ), undefined, { timeout: 15_000 });
          await page.locator(
            '#inventoryDrawerBody .inventory-item[data-inventory-item-id="158"]',
          ).waitFor({ state: 'visible', timeout: 15_000 });
          const state = await readInventoryUi(page);
          assert.equal(state.card.visible, false);
          assert.equal(state.toast.text, '物品数量已变化，请刷新背包');
          assert.equal(
            readDbInventory(app, RF_W075_ACCOUNT.characterId)
              .some((row) => row.id === 158),
            true,
          );
          screenshots.push(await captureScreenshot(
            page,
            options.screenshotDirectory,
          '07-discard-error-recovery.png',
          ));
          return {
            status: response.status(),
            toast: state.toast.text,
            itemRetained: true,
          };
        } finally {
          await page.unroute(routePattern);
        }
      },
    );

    await scenarioAsync(
      'shield-discard',
      'The unequipped shield can be discarded after error recovery',
      async () => {
        await openInventoryCard(page, 158);
        const [response] = await Promise.all([
          waitForPostResponse(page, '/api/inventory/discard'),
          page.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
          ).click(),
        ]);
        assert.equal(response.status(), 200);
        await page.waitForFunction(() => (
          !document.querySelector(
            '#inventoryDrawerBody .inventory-item[data-inventory-item-id="158"]',
          )
        ), undefined, { timeout: 15_000 });
        const state = await readInventoryUi(page);
        assert.equal(state.toast.text, '已丢弃「神殿守护者盾」1 件');
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .some((row) => row.id === 158),
          false,
        );
        return {
          status: response.status(),
          toast: state.toast.text,
        };
      },
    );

    await scenarioAsync(
      'same-name-pointer-transit-discard',
      'A pinned same-name scythe remains the target while the pointer crosses its neighbour',
      async () => {
        const opened = await openInventoryCard(page, 164);
        assert.equal(opened.expandedInventoryIds.includes(164), true);
        assert.equal(opened.card.key?.split(':')?.[1], '164');
        const target = await page.locator(
          '#inventoryDrawerBody .inventory-item[data-inventory-item-id="164"]',
        ).boundingBox();
        const neighbour = await page.locator(
          '#inventoryDrawerBody .inventory-item[data-inventory-item-id="165"]',
        ).boundingBox();
        const action = await page.locator(
          '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
        ).boundingBox();
        assert.ok(target && neighbour && action);
        await page.mouse.move(
          target.x + target.width / 2,
          target.y + target.height / 2,
        );
        await delay(180);
        await page.mouse.move(
          neighbour.x + neighbour.width / 2,
          neighbour.y + neighbour.height / 2,
          { steps: 8 },
        );
        await delay(220);
        const afterTransit = await readInventoryUi(page);
        assert.equal(afterTransit.card.key?.split(':')?.[1], '164');
        await page.mouse.move(
          action.x + action.width / 2,
          action.y + action.height / 2,
          { steps: 8 },
        );
        await delay(160);
        const stillPinned = await readInventoryUi(page);
        assert.equal(stillPinned.card.key?.split(':')?.[1], '164');
        const [response] = await Promise.all([
          waitForPostResponse(page, '/api/inventory/discard'),
          page.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
          ).click(),
        ]);
        assert.equal(response.status(), 200);
        await page.waitForFunction(() => (
          !document.querySelector(
            '#inventoryDrawerBody .inventory-item[data-inventory-item-id="164"]',
          )
        ), undefined, { timeout: 15_000 });
        const state = await readInventoryUi(page);
        assert.equal(
          state.toast.text,
          '已丢弃「地下之长柄镰」1 件，背包内还有 4 件',
        );
        const remaining = readDbInventory(app, RF_W075_ACCOUNT.characterId)
          .filter((row) => row.itemId === 11309 && !row.equippedSlot);
        assert.equal(remaining.length, 4);
        assert.equal(remaining.some((row) => row.id === 165), true);
        screenshots.push(await captureScreenshot(
          page,
          options.screenshotDirectory,
          '08-same-name-scythe-discarded.png',
        ));
        return {
          discardedInventoryId: 164,
          remainingInventoryIds: remaining.map((row) => row.id),
          toast: state.toast.text,
        };
      },
    );

    await scenarioAsync(
      'supported-scroll-use',
      'A proved scroll casts, consumes one row and arrives without touching the other three',
      async () => {
        await openInventoryCard(page, 321);
        const beforeUse = await readSocketLog(page);
        await page.locator(
          '#itemCardPopover .item-card-action[data-item-card-action="use"]',
        ).click();
        const useSent = await waitForProtocolFrame(page, {
          direction: 'sent',
          since: beforeUse.sent.length,
          type: 'inventory.use',
          payloadMatch: {
            inventoryItemId: 321,
            expectedQuantity: 1,
          },
        });
        const useStarted = await waitForProtocolFrame(page, {
          direction: 'received',
          since: beforeUse.received.length,
          type: 'inventory.use.started',
          payloadMatch: { inventoryItemId: 321, itemId: 1692 },
        });
        const completed = await waitForProtocolFrame(page, {
          direction: 'received',
          since: beforeUse.received.length,
          type: 'item.cast.completed',
          payloadMatch: {
            inventoryItemId: 321,
            itemId: 1692,
            consumed: true,
          },
          timeout: 25_000,
        });
        const arrived = await waitForProtocolFrame(page, {
          direction: 'received',
          since: beforeUse.received.length,
          type: 'travel.arrived',
          timeout: 25_000,
        });
        assert.equal(useStarted.frame.payload.castingTimeMs, 9_000);
        assert.equal(completed.frame.payload.consumed, true);
        assert.equal(arrived.frame.payload.world?.id, '299');
        const state = await openInventoryDrawer(page);
        const rows = readDbInventory(app, RF_W075_ACCOUNT.characterId);
        assert.equal(rows.some((row) => row.id === 321), false);
        assert.equal(
          rows.filter((row) => row.itemId === 1692 && !row.equippedSlot).length,
          3,
        );
        assert.equal(
          state.tiles.filter((tile) => tile.itemId === 1692).length,
          3,
        );
        screenshots.push(await captureScreenshot(
          page,
          options.screenshotDirectory,
          '09-scroll-consumed-and-travelled.png',
        ));
        return {
          sentFrame: useSent.frame,
          startedFrame: useStarted.frame,
          completedFrame: completed.frame,
          arrivedFrame: arrived.frame,
          castingTimeMs: useStarted.frame.payload.castingTimeMs,
          consumed: completed.frame.payload.consumed,
          arrivalWorldId: arrived.frame.payload.world?.id,
          remainingScrolls: 3,
        };
      },
    );

    await scenarioAsync(
      'reconnect-persistence',
      'Reload and reconnect preserve all removals and unaffected inventory rows',
      async () => {
        desktopSocketSummary = await readSocketLog(page);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.locator('#lobbyView').waitFor({
          state: 'visible',
          timeout: 30_000,
        });
        const card = page.locator(
          `#characterList .character-card[data-character-id="${RF_W075_ACCOUNT.characterId}"]`,
        );
        await card.waitFor({ state: 'visible', timeout: 30_000 });
        await card.locator('.enter-button').click();
        await waitForWorldReady(page);
        await waitForConnection(app, RF_W075_ACCOUNT.characterId);
        const ui = await openInventoryDrawer(page);
        finalInventory = readDbInventory(app, RF_W075_ACCOUNT.characterId);
        const removedIds = [161, 163, 160, 158, 164, 321];
        assert.equal(finalInventory.length, 18);
        assert.equal(ui.tiles.length, 18);
        for (const removedId of removedIds) {
          assert.equal(
            finalInventory.some((row) => row.id === removedId),
            false,
          );
          assert.equal(
            ui.tiles.some((tile) => tile.inventoryItemId === removedId),
            false,
          );
        }
        assert.equal(
          finalInventory.filter((row) => row.itemId === 11309).length,
          4,
        );
        assert.equal(
          finalInventory.filter((row) => row.itemId === 1692).length,
          3,
        );
        assert.equal(
          finalInventory.some((row) => row.id === 126 && row.equippedSlot === 'armor_head'),
          true,
        );
        assert.ok(dialogs.length >= 4);
        screenshots.push(await captureScreenshot(
          page,
          options.screenshotDirectory,
          '10-reconnected-persistence.png',
        ));
        return {
          initialRows: initialInventory.length,
          finalRows: finalInventory.length,
          removedInventoryIds: removedIds,
          remainingScythes: 4,
          remainingScrolls: 3,
        };
      },
    );

    await desktopContext.close();
    desktopContext = null;

    mobileContext = await browser.newContext({
      viewport: { width: 390, height: 600 },
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true,
    });
    await installSocketTracker(mobileContext, sessionToken);
    const mobilePage = await mobileContext.newPage();
    mobilePage.setDefaultTimeout(30_000);
    mobileDiagnostics = attachDiagnostics(mobilePage);
    const mobileDialogs = [];
    const mobileDialogModes = [];
    installDialogRecorder(mobilePage, mobileDialogs, mobileDialogModes);
    await enterSeededWorld(mobilePage, baseUrl, { touch: true });
    await waitForConnection(app, RF_W075_ACCOUNT.characterId);
    await openInventoryDrawer(mobilePage, { touch: true });

    await scenarioAsync(
      'narrow-scroll-and-discard',
      'The 390px narrow viewport scrolls to the last scythe, opens it in view and discards it',
      async () => {
        const initialMobile = await readInventoryUi(mobilePage);
        assert.equal(initialMobile.tiles.length, 18);
        assert.ok(
          initialMobile.inventoryScroll.scrollHeight
            > initialMobile.inventoryScroll.clientHeight,
          `narrow inventory should be vertically scrollable: ${JSON.stringify(
            initialMobile.inventoryScroll,
          )}`,
        );
        const targetId = 168;
        const state = await openInventoryCard(mobilePage, targetId, {
          touch: true,
        });
        assert.equal(state.card.title, '地下之长柄镰');
        assertPopoverInViewport(state.card, state.viewport);
        assert.ok(
          state.inventoryScroll.scrollTop
            > initialMobile.inventoryScroll.scrollTop,
          'narrow viewport did not scroll to the last scythe',
        );
        screenshots.push(await captureScreenshot(
          mobilePage,
          options.screenshotDirectory,
          '11-narrow-scroll-card.png',
        ));
        const [response] = await Promise.all([
          waitForPostResponse(mobilePage, '/api/inventory/discard'),
          mobilePage.locator(
            '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
          ).tap(),
        ]);
        assert.equal(response.status(), 200);
        await mobilePage.waitForFunction((removedId) => (
          !document.querySelector(
            `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${removedId}"]`,
          )
        ), targetId, { timeout: 15_000 });
        const after = await readInventoryUi(mobilePage);
        assert.equal(after.tiles.length, 17);
        assert.equal(
          after.toast.text,
          '已丢弃「地下之长柄镰」1 件，背包内还有 3 件',
        );
        assert.equal(
          readDbInventory(app, RF_W075_ACCOUNT.characterId)
            .some((row) => row.id === targetId),
          false,
        );
        return {
          viewport: after.viewport,
          targetInventoryId: targetId,
          scrollTopBefore: initialMobile.inventoryScroll.scrollTop,
          scrollTopAfterOpen: state.inventoryScroll.scrollTop,
          scrollMetrics: after.inventoryScroll,
          remainingRows: after.tiles.length,
          toast: after.toast.text,
        };
      },
    );

    mobileSocketSummary = await readSocketLog(mobilePage);
    await scenarioAsync(
      'diagnostics-clean',
      'Browser, HTTP and server diagnostics contain only the deliberately injected 409',
      async () => {
        const expectedConsoleErrors = [
          'Failed to load resource: the server responded with a status of 409 (Conflict)',
        ];
        assert.deepEqual(diagnostics.consoleErrors, expectedConsoleErrors);
        assert.equal(diagnostics.pageErrors.length, 0);
        assert.equal(diagnostics.requestFailures.length, 0);
        assert.equal(mobileDiagnostics.consoleErrors.length, 0);
        assert.equal(mobileDiagnostics.pageErrors.length, 0);
        assert.equal(mobileDiagnostics.requestFailures.length, 0);
        assert.equal(mobileDiagnostics.failedResponses.length, 0);
        assert.deepEqual(diagnostics.failedResponses, [
          {
            method: 'POST',
            url: `${baseUrl}/api/inventory/discard`,
            path: '/api/inventory/discard',
            status: 409,
          },
        ]);
        assert.equal(expectedFailedResponses.length, 1);
        assert.equal(serverErrors.length, 0);
        return {
          consoleErrors: diagnostics.consoleErrors.length,
          expectedConsoleErrors,
          pageErrors: 0,
          requestFailures: 0,
          expectedFailedResponses,
          serverErrors: 0,
          dialogs: dialogs.length + mobileDialogs.length,
          socketFramesSent:
            (desktopSocketSummary?.sent?.length ?? 0)
            + (mobileSocketSummary?.sent?.length ?? 0),
          socketFramesReceived:
            (desktopSocketSummary?.received?.length ?? 0)
            + (mobileSocketSummary?.received?.length ?? 0),
        };
      },
    );
  } catch (error) {
    fatalError = {
      message: error?.message || String(error),
      stack: error?.stack || '',
    };
  } finally {
    if (desktopContext) await desktopContext.close().catch(() => {});
    if (mobileContext) await mobileContext.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
    fs.rmSync(tempDirectory, { recursive: true, force: true });
    try {
      sourceDbHashAfter = sha256File(sourceDb);
    } catch {
      sourceDbHashAfter = null;
    }
  }

  const sourceDbUnchanged = sourceDbHashAfter === sourceDbHashBefore;
  if (!sourceDbUnchanged && !fatalError) {
    fatalError = {
      message: 'source database changed during isolated browser QA',
      stack: '',
    };
  }
  const passed = scenarioResults.filter((entry) => entry.status === 'passed').length;
  const failed = scenarioResults.filter((entry) => entry.status === 'failed').length;
  const skipped = scenarioResults.filter((entry) => entry.status === 'skipped').length;
  const ok = !fatalError
    && failed === 0
    && skipped === 0
    && sourceDbUnchanged;
  const finishedAt = new Date().toISOString();
  const witness = {
    schema: RF_W075_SCHEMA,
    workItem: 'RF-W075',
    issue: '#202',
    round: RF_W075_ROUND,
    title: 'v0.5.9 背包消耗品与装备丢弃全量真实浏览器复验',
    status: ok ? 'passed' : 'failed',
    startedAt,
    finishedAt,
    baseline: {
      webVersion: '0.5.9',
      browser: {
        name: 'Chromium',
        version: browserVersion,
        executablePath: RF_W075_CHROME_PATH,
      },
      originalEvidence: ['E170', 'E174', 'E176', 'E178', 'E188'],
    },
    fixture: {
      account: RF_W075_ACCOUNT,
      isolatedSessionSeeded: true,
      sourceDb: {
        path: sourceDb,
        bytes: fs.statSync(sourceDb).size,
        sha256: sourceDbHashBefore,
        isolatedCopySha256: isolatedDbHash,
        sourceHashAfter: sourceDbHashAfter,
        sourceUnchanged: sourceDbUnchanged,
        sourceOpenedForWriting: false,
      },
    },
    assertions: {
      passed,
      failed,
      skipped,
      total: scenarioResults.length,
      allPassed: ok,
    },
    scenarios: scenarioResults,
    cardMatrix,
    initialInventory,
    finalInventory,
    diagnostics: {
      consoleErrors: diagnostics?.consoleErrors ?? [],
      pageErrors: diagnostics?.pageErrors ?? [],
      requestFailures: diagnostics?.requestFailures ?? [],
      failedResponses: diagnostics?.failedResponses ?? [],
      expectedFailedResponses,
      mobile: mobileDiagnostics ?? null,
      serverErrors,
    },
    socketSummary: {
      desktop: desktopSocketSummary,
      mobile: mobileSocketSummary,
    },
    screenshots,
    fatalError,
  };

  if (options.write) {
    fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
    fs.writeFileSync(options.outputPath, `${JSON.stringify(witness, null, 2)}\n`);
  }
  stdout(`${JSON.stringify({
    schema: witness.schema,
    status: witness.status,
    assertions: witness.assertions,
    diagnostics: {
      consoleErrors: witness.diagnostics.consoleErrors.length,
      pageErrors: witness.diagnostics.pageErrors.length,
      requestFailures: witness.diagnostics.requestFailures.length,
      failedResponses: witness.diagnostics.failedResponses.length,
      serverErrors: witness.diagnostics.serverErrors.length,
    },
    sourceUnchanged: witness.fixture.sourceDb.sourceUnchanged,
    written: options.write ? options.outputPath : null,
    fatalError: witness.fatalError,
  }, null, 2)}\n`);
  return {
    exitCode: ok ? 0 : 2,
    witness,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  runRfW075InventoryFullMatrixQa(process.argv.slice(2))
    .then((result) => {
      process.exitCode = result.exitCode;
    })
    .catch((error) => {
      process.stderr.write(`${error?.stack || error}\n`);
      process.exitCode = 2;
    });
}
