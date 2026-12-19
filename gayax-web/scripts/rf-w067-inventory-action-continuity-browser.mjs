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

export const RF_W067_SCHEMA =
  'gayax-rf-w067-inventory-action-continuity-browser-v1';
export const RF_W067_ROUND = 173;
export const RF_W067_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W067_ACCOUNT = Object.freeze({
  username: 'demo_player',
  userId: 1,
  characterId: 10,
  characterName: '123123',
});
export const RF_W067_ITEMS = Object.freeze({
  supportedScrollInventoryId: 321,
  supportedScrollItemId: 1692,
  discardScytheInventoryId: 164,
  discardScytheItemId: 11309,
  firecrackerInventoryId: 160,
  firecrackerItemId: 1761,
  bagInventoryId: 47,
  bagItemId: 1250,
  equippedHeadInventoryId: 126,
  equippedHeadItemId: 20530,
});

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const outputRoot = path.join(
  webRoot,
  'output',
  'forward-rf-w067-inventory-action-continuity-browser',
  `round-${RF_W067_ROUND}`,
);
const defaultOutputPath = path.join(outputRoot, 'browser-witness.json');
const defaultScreenshotDirectory = path.join(outputRoot, 'screenshots');

function sha256File(filePath) {
  return createHash('sha256')
    .update(fs.readFileSync(filePath))
    .digest('hex');
}

export function defaultRfW067SourceDb() {
  const dataDirectory = path.join(webRoot, 'data');
  const directCandidates = fs.readdirSync(dataDirectory)
    .filter((name) => /^gayax-web\.before-v0\.5\.8-.*\.sqlite$/u.test(name))
    .sort()
    .reverse();
  if (directCandidates.length > 0) {
    return path.join(dataDirectory, directCandidates[0]);
  }
  const backupDirectory = path.join(dataDirectory, 'backups');
  const backupCandidates = fs.existsSync(backupDirectory)
    ? fs.readdirSync(backupDirectory)
      .filter((name) => /^gayax-web\.pre-v0\.5\.6-.*\.sqlite$/u.test(name))
      .sort()
      .reverse()
    : [];
  if (backupCandidates.length > 0) {
    return path.join(backupDirectory, backupCandidates[0]);
  }
  return path.join(
    backupDirectory,
    'gayax-web.pre-v0.5.6-20261220032557.sqlite',
  );
}

export function parseRfW067CliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new TypeError('argv must be an array');
  const args = argv.filter((entry) => entry !== '--');
  let help = false;
  let write = false;
  let outputPath = defaultOutputPath;
  let screenshotDirectory = defaultScreenshotDirectory;
  let sourceDb = defaultRfW067SourceDb();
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
    'Usage: node scripts/rf-w067-inventory-action-continuity-browser.mjs [options]',
    '',
    'Options:',
    '  --write                    Write browser-witness.json and screenshots',
    '  --output <path>            Override witness JSON path (requires --write)',
    '  --screenshots <directory>  Override screenshot directory (requires --write)',
    '  --source-db <path>         Copy this SQLite snapshot into an isolated server',
    '  --help                     Show this help without launching Chromium',
    '',
    'Replays RF-W067 inventory consumption, equipment discard, action continuity,',
    'remaining-count feedback and reconnect persistence against an isolated copy',
    'of the v0.5.8 production backup. The source database is never opened for writing.',
  ].join('\n');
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
    return {
      drawers: {
        characterVisible: document.querySelector('#gameDrawer')?.hidden === false,
        inventoryVisible: document.querySelector('#inventoryDrawer')?.hidden === false,
      },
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
        context: popover?.dataset.itemCardContext ?? null,
        key: popover?.dataset.itemCardKey ?? null,
        title: document.querySelector('#itemCardTitle')?.textContent?.trim() ?? '',
        meta: popover?.querySelector('.item-card-meta')?.textContent?.trim() ?? '',
        cardText: card?.innerText?.trim() ?? '',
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

async function openInventoryDrawer(page) {
  const button = page.locator(
    '#gameView .dock-actions button[data-panel="inventory"]',
  );
  await button.waitFor({ state: 'visible', timeout: 15_000 });
  if (await page.locator('#inventoryDrawer').isHidden()) await button.click();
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

async function openInventoryCard(page, inventoryItemId) {
  const tile = page.locator(
    `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
  );
  await tile.waitFor({ state: 'visible', timeout: 15_000 });
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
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

async function readDbInventory(app, characterId) {
  return app.database.getInventory(characterId).map((row) => ({
    id: Number(row.id),
    characterId: Number(row.character_id),
    itemId: Number(row.item_key),
    quantity: Number(row.quantity),
    slot: Number(row.slot),
    equippedSlot: row.equipped_slot ?? null,
  }));
}

function statusValue(card, label) {
  return card.statuses.find((entry) => entry.label === label)?.value ?? null;
}

function waitForPostResponse(page, pathname) {
  return page.waitForResponse((response) => (
    response.request().method() === 'POST'
    && new URL(response.url()).pathname === pathname
  ), { timeout: 15_000 });
}

async function readSocketLog(page) {
  return page.evaluate(() => ({
    sent: window.__rfW067Socket?.sent ?? [],
    received: window.__rfW067Socket?.received ?? [],
  }));
}

async function waitForProtocolFrame(page, {
  direction,
  since,
  type,
  payloadMatch = {},
  timeout = 20_000,
}) {
  const key = direction === 'sent' ? 'sent' : 'received';
  await page.waitForFunction(({
    logKey,
    start,
    expectedType,
    expectedPayload,
  }) => {
    const entries = window.__rfW067Socket?.[logKey] ?? [];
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
  return {
    index,
    frame: entries[index].frame,
    slice: entries.slice(since, index + 1),
  };
}

async function enterSeededWorld(page, baseUrl) {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  const card = page.locator(
    `#characterList .character-card[data-character-id="${RF_W067_ACCOUNT.characterId}"]`,
  );
  await card.waitFor({ state: 'visible', timeout: 30_000 });
  await card.locator('.enter-button').click();
  await waitForWorldReady(page);
}

export async function runRfW067InventoryActionContinuityQa(argv = [], {
  stdout = (chunk) => process.stdout.write(chunk),
} = {}) {
  const options = parseRfW067CliArgs(argv);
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
  const sourceDb = options.sourceDb;
  if (!fs.existsSync(sourceDb) || !fs.statSync(sourceDb).isFile()) {
    throw new Error(`source database does not exist: ${sourceDb}`);
  }

  const startedAt = new Date().toISOString();
  const sourceDbHashBefore = sha256File(sourceDb);
  const tempDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w067-'),
  );
  const isolatedDbPath = path.join(tempDirectory, 'snapshot.sqlite');
  fs.copyFileSync(sourceDb, isolatedDbPath);
  const isolatedDbHash = sha256File(isolatedDbPath);
  assert.equal(isolatedDbHash, sourceDbHashBefore);

  const serverErrors = [];
  const dialogs = [];
  const scenarioResults = [];
  const screenshots = [];
  let diagnostics = null;
  let browser = null;
  let context = null;
  let fatalError = null;
  let initialInventory = [];
  let finalInventory = [];
  let socketSummary = null;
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

  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const { token: sessionToken } = app.database.createSession(
      RF_W067_ACCOUNT.userId,
      60 * 60 * 1000,
    );
    browser = await chromium.launch({
      executablePath: RF_W067_CHROME_PATH,
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await context.addInitScript(({ isolatedSessionToken }) => {
      localStorage.setItem('gayax-web-session-v1', isolatedSessionToken);
      const NativeWebSocket = window.WebSocket;
      const sent = [];
      const received = [];
      const recordedRequests = new Set([
        'inventory.use',
        'jump',
        'player.refresh',
        'travel.request',
      ]);
      const recordedResponses = new Set([
        'session.ready',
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
            self: payload.self
              ? {
                id: payload.self.id,
                x: payload.self.x,
                y: payload.self.y,
                z: payload.self.z,
                grounded: payload.self.grounded,
              }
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
      window.__rfW067Socket = { sent, received };
    }, { isolatedSessionToken: sessionToken });

    fs.mkdirSync(options.screenshotDirectory, { recursive: true });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    diagnostics = attachDiagnostics(page);
    page.on('dialog', async (dialog) => {
      dialogs.push({
        at: Date.now(),
        type: dialog.type(),
        message: dialog.message(),
      });
      await dialog.accept();
    });

    await enterSeededWorld(page, baseUrl);
    const connection = await waitForConnection(
      app,
      RF_W067_ACCOUNT.characterId,
    );
    initialInventory = await readDbInventory(
      app,
      RF_W067_ACCOUNT.characterId,
    );
    await openCharacterDrawer(page);
    const initialUi = await openInventoryDrawer(page);
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '01-initial-both-drawers.png',
    ));
    scenario('seeded-baseline', 'Seeded character and 24-row inventory are active', () => {
      assert.equal(connection.entity.name, RF_W067_ACCOUNT.characterName);
      assert.equal(initialInventory.length, 24);
      assert.equal(initialUi.tiles.length, 24);
      assert.equal(initialUi.drawers.characterVisible, true);
      assert.equal(initialUi.drawers.inventoryVisible, true);
      return {
        characterName: connection.entity.name,
        inventoryRows: initialInventory.length,
        inventoryTiles: initialUi.tiles.length,
      };
    });

    const scrollCard = await openInventoryCard(
      page,
      RF_W067_ITEMS.supportedScrollInventoryId,
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '02-supported-scroll-card.png',
    ));
    scenario('supported-scroll-card', 'Supported scroll exposes use and discard without misleading copy', () => {
      assert.equal(scrollCard.card.title, '传送点魔法书[昆那]');
      assert.match(scrollCard.card.meta, /卷轴/u);
      assert.deepEqual(
        scrollCard.card.actions.map(({ kind, disabled }) => ({ kind, disabled })),
        [
          { kind: 'use', disabled: false },
          { kind: 'discard', disabled: false },
        ],
      );
      assert.equal(scrollCard.card.notes.some((note) => note.includes('不可装备')), false);
      assert.equal(scrollCard.card.notes.some((note) => note.includes('暂未开放')), false);
      return {
        title: scrollCard.card.title,
        meta: scrollCard.card.meta,
        notes: scrollCard.card.notes,
        actions: scrollCard.card.actions,
      };
    });
    await closeOpenCard(page);

    const firecrackerCard = await openInventoryCard(
      page,
      RF_W067_ITEMS.firecrackerInventoryId,
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '03-firecracker-fail-closed-card.png',
    ));
    scenario('firecracker-fail-closed', 'Unresolved firecracker remains fail-closed and discardable', () => {
      assert.equal(firecrackerCard.card.title, '永恒的时间[鞭炮]');
      assert.equal(
        firecrackerCard.card.actions.some((action) => action.kind === 'use'),
        false,
      );
      assert.equal(
        firecrackerCard.card.actions.find((action) => action.kind === 'discard')
          ?.disabled,
        false,
      );
      assert.equal(statusValue(firecrackerCard.card, '可用性'), '当前不可使用');
      assert.ok(
        firecrackerCard.card.notes.includes(
          '该物品的使用效果暂未开放，当前无法使用；仍可丢弃。',
        ),
      );
      assert.equal(firecrackerCard.card.notes.some((note) => note.includes('不可装备')), false);
      return {
        title: firecrackerCard.card.title,
        notes: firecrackerCard.card.notes,
        actions: firecrackerCard.card.actions,
      };
    });
    await closeOpenCard(page);

    const bagCard = await openInventoryCard(
      page,
      RF_W067_ITEMS.bagInventoryId,
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '04-bag-container-card.png',
    ));
    scenario('bag-container-card', 'Bag uses readable container semantics and remains discardable', () => {
      assert.equal(bagCard.card.title, '旅行者背包');
      assert.match(bagCard.card.meta, /容器/u);
      assert.deepEqual(
        bagCard.card.actions.map(({ kind, disabled }) => ({ kind, disabled })),
        [{ kind: 'discard', disabled: false }],
      );
      assert.ok(
        bagCard.card.notes.includes(
          '该物品是容器类道具，当前不能直接使用或装备；仍可丢弃。',
        ),
      );
      assert.equal(bagCard.card.notes.some((note) => note.includes('不可装备')), false);
      return {
        title: bagCard.card.title,
        meta: bagCard.card.meta,
        notes: bagCard.card.notes,
        actions: bagCard.card.actions,
      };
    });
    await closeOpenCard(page);

    const scytheCard = await openInventoryCard(
      page,
      RF_W067_ITEMS.discardScytheInventoryId,
    );
    const scytheReady = scenario(
      'same-name-discard-ready',
      'Unequipped scythe card is ready for direct discard',
      () => {
        assert.equal(scytheCard.card.title, '地下之长柄镰');
        const discard = scytheCard.card.actions.find((action) => (
          action.kind === 'discard'
        ));
        assert.ok(discard);
        assert.equal(discard.disabled, false);
        return { actions: scytheCard.card.actions };
      },
    );
    if (scytheReady) {
      const [response] = await Promise.all([
        waitForPostResponse(page, '/api/inventory/discard'),
        page.locator(
          '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
        ).click(),
      ]);
      assert.equal(response.status(), 200);
      await page.waitForFunction((inventoryItemId) => (
        !document.querySelector(
          `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
        )
      ), RF_W067_ITEMS.discardScytheInventoryId, { timeout: 15_000 });
      const afterDiscardUi = await readInventoryUi(page);
      const afterDiscardDb = await readDbInventory(
        app,
        RF_W067_ACCOUNT.characterId,
      );
      screenshots.push(await captureScreenshot(
        page,
        options.screenshotDirectory,
        '05-scythe-discard-remaining-feedback.png',
      ));
      scenario('same-name-discard-feedback', 'Discard reports remaining count and persists removal', () => {
        assert.equal(dialogs.at(-1)?.type, 'confirm');
        assert.match(dialogs.at(-1)?.message ?? '', /地下之长柄镰/u);
        assert.equal(
          afterDiscardUi.toast.text,
          '已丢弃「地下之长柄镰」1 件，背包内还有 4 件',
        );
        assert.equal(
          afterDiscardDb.some((entry) => (
            entry.id === RF_W067_ITEMS.discardScytheInventoryId
          )),
          false,
        );
        assert.equal(
          afterDiscardDb.filter((entry) => (
            entry.itemId === RF_W067_ITEMS.discardScytheItemId
            && !entry.equippedSlot
          )).length,
          4,
        );
        assert.equal(
          afterDiscardUi.tiles.filter((tile) => (
            tile.itemId === RF_W067_ITEMS.discardScytheItemId
          )).length,
          4,
        );
        return {
          toast: afterDiscardUi.toast.text,
          confirmMessage: dialogs.at(-1)?.message,
          remainingScythes: 4,
        };
      });
    }

    await closeOpenCard(page);
    const equippedCard = await openInventoryCard(
      page,
      RF_W067_ITEMS.equippedHeadInventoryId,
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '06-equipped-before-unequip.png',
    ));
    const equippedReady = scenario(
      'equipped-requires-unequip',
      'Equipped headgear requires unequip before discard',
      () => {
        assert.equal(equippedCard.card.title, '青铜头盔');
        assert.equal(
          equippedCard.card.actions.some((action) => action.kind === 'discard'),
          false,
        );
        assert.equal(
          equippedCard.card.actions.find((action) => action.kind === 'unequip')
            ?.disabled,
          false,
        );
        assert.ok(
          equippedCard.card.notes.some((note) => note.includes('需先卸下')),
        );
        return {
          notes: equippedCard.card.notes,
          actions: equippedCard.card.actions,
        };
      },
    );
    if (equippedReady) {
      const [unequipResponse] = await Promise.all([
        waitForPostResponse(page, '/api/inventory/unequip'),
        page.locator(
          '#itemCardPopover .item-card-action[data-item-card-action="unequip"]',
        ).click(),
      ]);
      assert.equal(unequipResponse.status(), 200);
      await page.waitForFunction((inventoryItemId) => {
        const popover = document.querySelector('#itemCardPopover');
        const tile = document.querySelector(
          `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
        );
        return popover?.hidden === false
          && popover.dataset.itemCardContext === 'inventory'
          && Boolean(popover.querySelector(
            '.item-card-action[data-item-card-action="discard"]',
          ))
          && tile
          && !tile.classList.contains('is-equipped');
      }, RF_W067_ITEMS.equippedHeadInventoryId, { timeout: 15_000 });
      await delay(250);
      const unequippedUi = await readInventoryUi(page);
      screenshots.push(await captureScreenshot(
        page,
        options.screenshotDirectory,
        '07-unequip-auto-reopens-card.png',
      ));
      scenario(
        'unequip-reopens-card-with-discard',
        'Unequip automatically reopens the same inventory card with discard enabled',
        () => {
          assert.equal(unequippedUi.card.visible, true);
          assert.equal(unequippedUi.card.context, 'inventory');
          assert.equal(unequippedUi.card.title, '青铜头盔');
          assert.deepEqual(
            unequippedUi.card.actions.map(({ kind, disabled }) => ({
              kind,
              disabled,
            })),
            [
              { kind: 'equip', disabled: false },
              { kind: 'discard', disabled: false },
            ],
          );
          assert.ok(
            unequippedUi.expandedInventoryIds.includes(
              RF_W067_ITEMS.equippedHeadInventoryId,
            ),
          );
          assert.equal(
            unequippedUi.toast.text,
            '已卸下头部，已放入背包；可在背包中丢弃',
          );
          return {
            context: unequippedUi.card.context,
            actions: unequippedUi.card.actions,
            expandedInventoryIds: unequippedUi.expandedInventoryIds,
            toast: unequippedUi.toast.text,
          };
        },
      );

      const [reEquipResponse] = await Promise.all([
        waitForPostResponse(page, '/api/inventory/equip'),
        page.locator(
          '#itemCardPopover .item-card-action[data-item-card-action="equip"]',
        ).click(),
      ]);
      assert.equal(reEquipResponse.status(), 200);
      await page.waitForFunction((inventoryItemId) => {
        const popover = document.querySelector('#itemCardPopover');
        const tile = document.querySelector(
          `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
        );
        return popover?.hidden === false
          && popover.dataset.itemCardContext === 'inventory'
          && Boolean(popover.querySelector(
            '.item-card-action[data-item-card-action="unequip"]',
          ))
          && tile?.classList.contains('is-equipped');
      }, RF_W067_ITEMS.equippedHeadInventoryId, { timeout: 15_000 });
      await delay(250);
      const reEquippedUi = await readInventoryUi(page);
      scenario(
        'equip-reopens-card-with-unequip',
        'Equip automatically reopens the same inventory card in equipped state',
        () => {
          assert.equal(reEquippedUi.card.visible, true);
          assert.equal(reEquippedUi.card.context, 'inventory');
          assert.equal(reEquippedUi.card.title, '青铜头盔');
          assert.deepEqual(
            reEquippedUi.card.actions.map(({ kind, disabled }) => ({
              kind,
              disabled,
            })),
            [{ kind: 'unequip', disabled: false }],
          );
          assert.ok(
            reEquippedUi.expandedInventoryIds.includes(
              RF_W067_ITEMS.equippedHeadInventoryId,
            ),
          );
          assert.equal(reEquippedUi.toast.text, '已装备至头部');
          return {
            context: reEquippedUi.card.context,
            actions: reEquippedUi.card.actions,
            toast: reEquippedUi.toast.text,
          };
        },
      );

      const [secondUnequipResponse] = await Promise.all([
        waitForPostResponse(page, '/api/inventory/unequip'),
        page.locator(
          '#itemCardPopover .item-card-action[data-item-card-action="unequip"]',
        ).click(),
      ]);
      assert.equal(secondUnequipResponse.status(), 200);
      await page.waitForFunction((inventoryItemId) => {
        const popover = document.querySelector('#itemCardPopover');
        const tile = document.querySelector(
          `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
        );
        return popover?.hidden === false
          && popover.dataset.itemCardContext === 'inventory'
          && Boolean(popover.querySelector(
            '.item-card-action[data-item-card-action="discard"]',
          ))
          && tile
          && !tile.classList.contains('is-equipped');
      }, RF_W067_ITEMS.equippedHeadInventoryId, { timeout: 15_000 });
      await delay(250);

      const [discardResponse] = await Promise.all([
        waitForPostResponse(page, '/api/inventory/discard'),
        page.locator(
          '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
        ).click(),
      ]);
      assert.equal(discardResponse.status(), 200);
      await page.waitForFunction((inventoryItemId) => (
        !document.querySelector(
          `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
        )
      ), RF_W067_ITEMS.equippedHeadInventoryId, { timeout: 15_000 });
      const afterHeadDiscardUi = await readInventoryUi(page);
      const afterHeadDiscardDb = await readDbInventory(
        app,
        RF_W067_ACCOUNT.characterId,
      );
      screenshots.push(await captureScreenshot(
        page,
        options.screenshotDirectory,
        '08-former-headgear-discarded.png',
      ));
      scenario(
        'unequipped-head-discard-persist',
        'Formerly equipped headgear is permanently removed from UI and SQLite',
        () => {
          assert.equal(
            afterHeadDiscardUi.toast.text,
            '已丢弃「青铜头盔」1 件',
          );
          assert.equal(
            afterHeadDiscardDb.some((entry) => (
              entry.id === RF_W067_ITEMS.equippedHeadInventoryId
            )),
            false,
          );
          assert.equal(
            afterHeadDiscardUi.tiles.some((tile) => (
              tile.inventoryItemId === RF_W067_ITEMS.equippedHeadInventoryId
            )),
            false,
          );
          assert.match(dialogs.at(-1)?.message ?? '', /青铜头盔/u);
          return {
            toast: afterHeadDiscardUi.toast.text,
            confirmMessage: dialogs.at(-1)?.message,
          };
        },
      );
    }

    await closeOpenCard(page);
    await openInventoryCard(
      page,
      RF_W067_ITEMS.supportedScrollInventoryId,
    );
    const beforeUse = await readSocketLog(page);
    const useResponsePromise = page.locator(
      '#itemCardPopover .item-card-action[data-item-card-action="use"]',
    ).click();
    await useResponsePromise;
    const useSent = await waitForProtocolFrame(page, {
      direction: 'sent',
      since: beforeUse.sent.length,
      type: 'inventory.use',
      payloadMatch: {
        inventoryItemId: RF_W067_ITEMS.supportedScrollInventoryId,
        expectedQuantity: 1,
      },
    });
    const useStarted = await waitForProtocolFrame(page, {
      direction: 'received',
      since: beforeUse.received.length,
      type: 'inventory.use.started',
      payloadMatch: {
        inventoryItemId: RF_W067_ITEMS.supportedScrollInventoryId,
        itemId: RF_W067_ITEMS.supportedScrollItemId,
      },
    });
    const useCompleted = await waitForProtocolFrame(page, {
      direction: 'received',
      since: beforeUse.received.length,
      type: 'item.cast.completed',
      payloadMatch: {
        inventoryItemId: RF_W067_ITEMS.supportedScrollInventoryId,
        itemId: RF_W067_ITEMS.supportedScrollItemId,
        consumed: true,
      },
      timeout: 25_000,
    });
    const travelArrived = await waitForProtocolFrame(page, {
      direction: 'received',
      since: beforeUse.received.length,
      type: 'travel.arrived',
      timeout: 25_000,
    });
    const afterUseUi = await openInventoryDrawer(page);
    const afterUseDb = await readDbInventory(
      app,
      RF_W067_ACCOUNT.characterId,
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '09-scroll-consumed-after-travel.png',
    ));
    scenario(
      'supported-scroll-use-consumes',
      'Supported scroll sends use, casts for 9 seconds, consumes and travels',
      () => {
        assert.equal(useStarted.frame.payload.castingTimeMs, 9_000);
        assert.equal(useCompleted.frame.payload.consumed, true);
        assert.equal(travelArrived.frame.payload.world?.id, '299');
        assert.equal(
          afterUseDb.some((entry) => (
            entry.id === RF_W067_ITEMS.supportedScrollInventoryId
          )),
          false,
        );
        assert.equal(
          afterUseUi.tiles.some((tile) => (
            tile.inventoryItemId === RF_W067_ITEMS.supportedScrollInventoryId
          )),
          false,
        );
        return {
          sentFrame: useSent.frame,
          castingTimeMs: useStarted.frame.payload.castingTimeMs,
          consumed: useCompleted.frame.payload.consumed,
          arrivalWorldId: travelArrived.frame.payload.world?.id,
          coords: afterUseUi.coords,
        };
      },
    );

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    const reconnectedCard = page.locator(
      `#characterList .character-card[data-character-id="${RF_W067_ACCOUNT.characterId}"]`,
    );
    await reconnectedCard.waitFor({ state: 'visible', timeout: 30_000 });
    await reconnectedCard.locator('.enter-button').click();
    await waitForWorldReady(page);
    await waitForConnection(app, RF_W067_ACCOUNT.characterId);
    const reconnectedUi = await openInventoryDrawer(page);
    finalInventory = await readDbInventory(
      app,
      RF_W067_ACCOUNT.characterId,
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '10-reconnected-persistence.png',
    ));
    scenario(
      'reconnect-persistence',
      'Reload and reconnect preserve all removals and unaffected items',
      () => {
        assert.equal(initialInventory.length - finalInventory.length, 3);
        assert.equal(finalInventory.length, 21);
        assert.equal(reconnectedUi.tiles.length, 21);
        for (const removedId of [
          RF_W067_ITEMS.discardScytheInventoryId,
          RF_W067_ITEMS.equippedHeadInventoryId,
          RF_W067_ITEMS.supportedScrollInventoryId,
        ]) {
          assert.equal(
            finalInventory.some((entry) => entry.id === removedId),
            false,
          );
          assert.equal(
            reconnectedUi.tiles.some((tile) => tile.inventoryItemId === removedId),
            false,
          );
        }
        assert.equal(
          finalInventory.filter((entry) => (
            entry.itemId === RF_W067_ITEMS.discardScytheItemId
            && !entry.equippedSlot
          )).length,
          4,
        );
        assert.ok(
          finalInventory.some((entry) => (
            entry.id === RF_W067_ITEMS.bagInventoryId
          )),
        );
        assert.ok(
          finalInventory.some((entry) => (
            entry.id === RF_W067_ITEMS.firecrackerInventoryId
          )),
        );
        return {
          initialRows: initialInventory.length,
          finalRows: finalInventory.length,
          remainingScythes: 4,
          unaffectedBagRetained: true,
          unaffectedFirecrackerRetained: true,
        };
      },
    );

    socketSummary = await readSocketLog(page);
    scenario(
      'diagnostics-clean',
      'Browser, HTTP and server diagnostics are clean',
      () => {
        assert.equal(diagnostics.consoleErrors.length, 0);
        assert.equal(diagnostics.pageErrors.length, 0);
        assert.equal(diagnostics.requestFailures.length, 0);
        assert.equal(diagnostics.failedResponses.length, 0);
        assert.equal(serverErrors.length, 0);
        return {
          consoleErrors: 0,
          pageErrors: 0,
          requestFailures: 0,
          failedResponses: 0,
          serverErrors: 0,
          dialogs: dialogs.length,
          socketFramesSent: socketSummary.sent.length,
          socketFramesReceived: socketSummary.received.length,
        };
      },
    );
  } catch (error) {
    fatalError = {
      message: error?.message || String(error),
      stack: error?.stack || '',
    };
  } finally {
    if (context) await context.close().catch(() => {});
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
  const ok = !fatalError && failed === 0 && skipped === 0 && sourceDbUnchanged;
  const finishedAt = new Date().toISOString();
  const witness = {
    schema: RF_W067_SCHEMA,
    workItem: 'RF-W067',
    issue: '#187',
    round: RF_W067_ROUND,
    title: '背包消耗品使用、装备卸下与丢弃动作连续性真实浏览器见证',
    status: ok ? 'passed' : 'failed',
    startedAt,
    finishedAt,
    baseline: {
      webVersion: '0.5.8',
      originalEvidence: ['E170', 'E174', 'E176', 'E178', 'E40'],
    },
    fixture: {
      account: RF_W067_ACCOUNT,
      isolatedSessionSeeded: true,
      items: RF_W067_ITEMS,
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
    initialInventory,
    finalInventory,
    screenshots,
    diagnostics,
    serverErrors,
    dialogs,
    socketSummary,
    fatalError,
  };

  if (options.write) {
    fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
    fs.writeFileSync(
      options.outputPath,
      `${JSON.stringify(witness, null, 2)}\n`,
      'utf8',
    );
  }
  stdout(`${JSON.stringify({
    schema: witness.schema,
    status: witness.status,
    assertions: witness.assertions,
    diagnostics: diagnostics
      ? {
        consoleErrors: diagnostics.consoleErrors.length,
        pageErrors: diagnostics.pageErrors.length,
        requestFailures: diagnostics.requestFailures.length,
        failedResponses: diagnostics.failedResponses.length,
        serverErrors: serverErrors.length,
      }
      : null,
    sourceUnchanged: sourceDbUnchanged,
    written: options.write ? options.outputPath : null,
    fatalError: fatalError?.message ?? null,
  }, null, 2)}\n`);

  return {
    exitCode: ok ? 0 : 1,
    mode: options.write ? 'write' : 'verify',
    witness,
  };
}

const invokedDirectly = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(scriptPath);
if (invokedDirectly) {
  runRfW067InventoryActionContinuityQa(process.argv.slice(2)).then(
    (result) => {
      if (result.exitCode !== 0) process.exitCode = result.exitCode;
    },
    (error) => {
      process.stderr.write(`${error?.stack || error}\n`);
      process.exitCode = 1;
    },
  );
}
