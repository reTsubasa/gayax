#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createApplication } from '../src/server.js';

export const RF_W061_SCHEMA =
  'gayax-rf-w061-inventory-regression-browser-v1';
export const RF_W061_ROUND = 165;
export const RF_W061_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W061_ACCOUNT = Object.freeze({
  username: 'demo_player',
  userId: 1,
  characterId: 10,
  characterName: '123123',
});
export const RF_W061_ITEMS = Object.freeze({
  usableScrollInventoryId: 321,
  usableScrollItemId: 1692,
  firecrackerInventoryId: 160,
  firecrackerItemId: 1761,
  discardScytheInventoryId: 164,
  discardScytheItemId: 11309,
  escapeProbeInventoryId: 165,
  equippedHeadInventoryId: 126,
  equippedHeadItemId: 20530,
});
export const RF_W061_HOVER_GAP_DWELL_MS = 500;

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const outputRoot = path.join(
  webRoot,
  'output',
  'forward-rf-w061-inventory-regression-browser',
  'round-165',
);
const defaultOutputPath = path.join(outputRoot, 'browser-witness.json');
const defaultScreenshotDirectory = path.join(outputRoot, 'screenshots');

function sha256File(filePath) {
  return createHash('sha256')
    .update(fs.readFileSync(filePath))
    .digest('hex');
}

export function defaultRfW061SourceDb() {
  const backupDirectory = path.join(webRoot, 'data', 'backups');
  const candidates = fs.existsSync(backupDirectory)
    ? fs.readdirSync(backupDirectory)
      .filter((name) => /^gayax-web\.pre-v0\.5\.6-.*\.sqlite$/u.test(name))
      .sort()
      .reverse()
    : [];
  if (candidates.length > 0) {
    return path.join(backupDirectory, candidates[0]);
  }
  return path.join(webRoot, 'data', 'backups', 'gayax-web.pre-v0.5.6-20261220032557.sqlite');
}

export function parseRfW061CliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new TypeError('argv must be an array');
  const args = argv.filter((entry) => entry !== '--');
  let help = false;
  let write = false;
  let outputPath = defaultOutputPath;
  let screenshotDirectory = defaultScreenshotDirectory;
  let sourceDb = defaultRfW061SourceDb();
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
    && (write || seen.has('--output') || seen.has('--screenshots') || seen.has('--source-db'))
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
    'Usage: node scripts/rf-w061-inventory-regression-browser.mjs [options]',
    '',
    'Options:',
    '  --write                    Write browser-witness.json and screenshots',
    '  --output <path>            Override witness JSON path (requires --write)',
    '  --screenshots <directory>  Override screenshot directory (requires --write)',
    `  --source-db <path>         Copy this SQLite snapshot into an isolated server`,
    '  --help                     Show this help without launching Chromium',
    '',
    'Replays the reported inventory regression against an isolated copy of the',
    'v0.5.6 production backup. The source database is never opened for writing.',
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

async function readSocketLog(page) {
  return page.evaluate(() => ({
    sent: window.__rfW061Inventory?.sent?.map((entry) => ({
      at: entry.at,
      frame: entry.frame,
    })) ?? [],
    received: window.__rfW061Inventory?.received?.map((entry) => ({
      at: entry.at,
      frame: entry.frame,
    })) ?? [],
    dialogs: window.__rfW061Dialogs ?? [],
    visibleToasts: window.__rfW061VisibleToasts ?? [],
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
    const entries = window.__rfW061Inventory?.[logKey] ?? [];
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
  const log = await readSocketLog(page);
  const entries = log[key];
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
    const card = popover && !popover.hidden ? popover.querySelector('.item-detail-card') : null;
    const actionButtons = [...document.querySelectorAll(
      '#itemCardPopover .item-card-action',
    )];
    return {
      drawer: {
        characterVisible: document.querySelector('#gameDrawer')?.hidden === false,
        inventoryVisible: document.querySelector('#inventoryDrawer')?.hidden === false,
        inventoryScrollTop: document.querySelector('#inventoryDrawerBody')?.scrollTop ?? 0,
        inventoryScrollHeight: document.querySelector('#inventoryDrawerBody')?.scrollHeight ?? 0,
        inventoryClientHeight: document.querySelector('#inventoryDrawerBody')?.clientHeight ?? 0,
      },
      tiles: [...document.querySelectorAll(
        '#inventoryDrawerBody .inventory-item[data-inventory-item-id]',
      )].map((tile) => ({
        inventoryItemId: Number(tile.dataset.inventoryItemId),
        itemId: Number(tile.dataset.itemId),
        name: tile.dataset.itemName ?? '',
        equipped: tile.classList.contains('is-equipped'),
        quantityBadge:
          tile.querySelector('.item-card-tile-badge.is-quantity')?.textContent?.trim()
          ?? '',
        ariaLabel: tile.getAttribute('aria-label') ?? '',
      })),
      card: {
        visible: Boolean(popover && !popover.hidden),
        context: popover?.dataset.itemCardContext ?? null,
        key: popover?.dataset.itemCardKey ?? null,
        title: document.querySelector('#itemCardTitle')?.textContent?.trim() ?? '',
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
        actions: actionButtons.map((button) => ({
          kind: button.dataset.itemCardAction ?? '',
          label: button.textContent?.trim() ?? '',
          disabled: button.disabled,
          equipmentSlot: button.dataset.equipmentSlot ?? null,
        })),
        hitTest: actionButtons.map((button) => {
          const rect = button.getBoundingClientRect();
          const x = rect.left + rect.width / 2;
          const y = rect.top + rect.height / 2;
          const top = document.elementFromPoint(x, y);
          return {
            kind: button.dataset.itemCardAction ?? '',
            rect: {
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            },
            reachable: Boolean(top && (top === button || button.contains(top))),
            topClass: typeof top?.className === 'string' ? top.className : '',
          };
        }),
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

async function openInventory(page) {
  const button = page.locator(
    '#gameView .dock-actions button[data-panel="inventory"]',
  );
  await button.waitFor({ state: 'visible', timeout: 15_000 });
  if (await page.locator('#inventoryDrawer').isHidden()) {
    await button.click();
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

async function openCharacter(page) {
  const button = page.locator(
    '#gameView .dock-actions button[data-panel="character"]',
  );
  await button.waitFor({ state: 'visible', timeout: 15_000 });
  if (await page.locator('#gameDrawer').isHidden()) {
    await button.click();
  }
  await page.locator('#gameDrawer').waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await page.locator('#drawerBody .equipment-slot-card.paperdoll-slot').first()
    .waitFor({ state: 'visible', timeout: 20_000 });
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

async function openInventoryCard(page, inventoryItemId, { pin = true } = {}) {
  const tile = page.locator(
    `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
  );
  await tile.waitFor({ state: 'visible', timeout: 15_000 });
  await tile.scrollIntoViewIfNeeded();
  if (pin) await tile.click();
  else await tile.hover();
  await page.locator('#itemCardPopover').waitFor({
    state: 'visible',
    timeout: 10_000,
  });
  await delay(180);
  return readInventoryUi(page);
}

function statusValue(card, label) {
  return card.statuses.find((entry) => entry.label === label)?.value ?? null;
}

function cardHasUnavailableReason(card) {
  return card.notes.some((note) => (
    note.includes('暂未开放')
    && note.includes('无法使用')
    && note.includes('仍可丢弃')
  ));
}

function assertPlayerReadableCard(card, label) {
  assert.doesNotMatch(
    card.cardText,
    /ITEM_CAST|E170|E174|E176|E178|RR-\d+|effect1|0x[0-9a-f]/iu,
    `${label} exposed engineering wording`,
  );
  assert.equal(
    card.hitTest.every((entry) => entry.reachable),
    true,
    `${label} action button is covered`,
  );
}

async function waitForApiActionFromRefresh(page, requestPredicate) {
  const responsePromise = page.waitForResponse((response) => (
    requestPredicate(response) && response.request().method() === 'POST'
  ), { timeout: 15_000 });
  return responsePromise;
}

async function findHoverTransitPath(page, inventoryItemId, actionKind) {
  return page.evaluate(({ targetId, expectedActionKind }) => {
    const tile = document.querySelector(
      `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${targetId}"]`,
    );
    const popover = document.querySelector('#itemCardPopover');
    const action = document.querySelector(
      `#itemCardPopover .item-card-action[data-item-card-action="${expectedActionKind}"]`,
    );
    const hoverBridge = document.querySelector('.item-card-hover-bridge');
    if (!tile || !popover || popover.hidden || !action) {
      return { hazard: null, gapPoint: null, geometry: { missing: true } };
    }
    const tileRect = tile.getBoundingClientRect();
    const popoverRect = popover.getBoundingClientRect();
    const actionRect = action.getBoundingClientRect();
    const neighborRects = [...document.querySelectorAll(
      '#inventoryDrawerBody .inventory-item[data-inventory-item-id]',
    )]
      .filter((entry) => entry !== tile)
      .map((entry) => {
        const rect = entry.getBoundingClientRect();
        return {
          id: Number(entry.dataset.inventoryItemId),
          name: entry.dataset.itemName ?? '',
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
        };
      });
    const tileCenter = {
      x: tileRect.left + tileRect.width / 2,
      y: tileRect.top + tileRect.height / 2,
    };
    const actionCenter = {
      x: actionRect.left + actionRect.width / 2,
      y: actionRect.top + actionRect.height / 2,
    };
    const neighborAt = (x, y) => {
      const stack = document.elementsFromPoint(x, y);
      const neighbor = stack.find((element) => (
        element.matches?.('.inventory-item[data-inventory-item-id]')
        && Number(element.dataset.inventoryItemId) !== Number(targetId)
      ));
      return neighbor && stack[0] === neighbor ? neighbor : null;
    };
    const pathDistance = Math.hypot(
      actionCenter.x - tileCenter.x,
      actionCenter.y - tileCenter.y,
    );
    const pathSamples = Math.max(1, Math.ceil(pathDistance / 0.25));
    let hazard = null;
    for (let sample = 1; sample <= pathSamples; sample += 1) {
      const ratio = sample / pathSamples;
      const x = tileCenter.x + (actionCenter.x - tileCenter.x) * ratio;
      const y = tileCenter.y + (actionCenter.y - tileCenter.y) * ratio;
      const neighbor = neighborAt(x, y);
      if (neighbor) {
        hazard = {
          x,
          y,
          mode: 'pointer-path',
          neighborInventoryItemId: Number(neighbor.dataset.inventoryItemId),
          neighborName: neighbor.dataset.itemName ?? '',
        };
        break;
      }
    }
    let gapPoint = null;
    let gapWidth = null;
    let popoverSide = 'overlapping';
    if (popoverRect.right <= tileRect.left + 1) {
      popoverSide = 'left';
      gapWidth = tileRect.left - popoverRect.right;
      const midpointX = (tileRect.left + popoverRect.right) / 2;
      const ratio = (midpointX - tileCenter.x)
        / (actionCenter.x - tileCenter.x);
      gapPoint = {
        x: midpointX,
        y: tileCenter.y + (actionCenter.y - tileCenter.y) * ratio,
        mode: 'straight-line-gap',
      };
    } else if (popoverRect.left >= tileRect.right - 1) {
      popoverSide = 'right';
      gapWidth = popoverRect.left - tileRect.right;
      const midpointX = (tileRect.right + popoverRect.left) / 2;
      const ratio = (midpointX - tileCenter.x)
        / (actionCenter.x - tileCenter.x);
      gapPoint = {
        x: midpointX,
        y: tileCenter.y + (actionCenter.y - tileCenter.y) * ratio,
        mode: 'straight-line-gap',
      };
    }
    const bridgeRect = hoverBridge?.getBoundingClientRect();
    const gapPointTop = gapPoint
      ? document.elementFromPoint(gapPoint.x, gapPoint.y)
      : null;
    return {
      hazard,
      gapPoint,
      hoverBridge: hoverBridge && bridgeRect
        ? {
            hidden: hoverBridge.hidden,
            rect: {
              x: bridgeRect.x,
              y: bridgeRect.y,
              width: bridgeRect.width,
              height: bridgeRect.height,
              top: bridgeRect.top,
              right: bridgeRect.right,
              bottom: bridgeRect.bottom,
              left: bridgeRect.left,
            },
            gapPointTopClass:
              typeof gapPointTop?.className === 'string'
                ? gapPointTop.className
                : '',
          }
        : null,
      geometry: {
        tileRect,
        popoverRect,
        actionRect,
        tileCenter,
        actionCenter,
        pathSamples,
        gapWidth,
        popoverSide,
        neighborRects,
      },
    };
  }, { targetId: inventoryItemId, expectedActionKind: actionKind });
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

async function enterSeededWorld(page, baseUrl) {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  const card = page.locator(
    `#characterList .character-card[data-character-id="${RF_W061_ACCOUNT.characterId}"]`,
  );
  await card.waitFor({ state: 'visible', timeout: 30_000 });
  await card.locator('.enter-button').click();
  await waitForWorldReady(page);
}

export async function runRfW061InventoryRegressionQa(argv = [], {
  stdout = (chunk) => process.stdout.write(chunk),
} = {}) {
  const options = parseRfW061CliArgs(argv);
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
  const tempDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w061-'),
  );
  const isolatedDbPath = path.join(tempDirectory, 'snapshot.sqlite');
  fs.copyFileSync(sourceDb, isolatedDbPath);
  const sourceDbHash = sha256File(sourceDb);
  const isolatedDbHash = sha256File(isolatedDbPath);
  assert.equal(isolatedDbHash, sourceDbHash);

  const serverErrors = [];
  const dialogs = [];
  let dialogPolicy = 'accept';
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
  let browser = null;
  let context = null;
  const scenarioResults = [];
  let diagnostics = null;
  let screenshots = [];
  let initialInventory = [];
  let finalInventory = [];
  let hoverTransit = null;
  let scrollTransit = null;
  let socketSummary = null;
  let currentInventory = [];
  let fatalError = null;

  function scenario(id, title, fn) {
    try {
      const details = fn();
      scenarioResults.push({ id, title, status: 'passed', details });
      return details;
    } catch (error) {
      scenarioResults.push({
        id,
        title,
        status: 'failed',
        error: error?.message || String(error),
      });
      return null;
    }
  }

  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const { token: isolatedSessionToken } = app.database.createSession(
      RF_W061_ACCOUNT.userId,
      60 * 60 * 1000,
    );
    browser = await chromium.launch({
      executablePath: RF_W061_CHROME_PATH,
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await context.addInitScript(({ sessionToken }) => {
      localStorage.setItem('gayax-web-session-v1', sessionToken);
      const NativeWebSocket = window.WebSocket;
      const sent = [];
      const received = [];
      const recordedReceivedTypes = new Set([
        'session.ready',
        'travel.arrived',
        'skill.reset',
        'inventory.use.started',
        'item.cast.completed',
        'inventory.updated',
        'player.updated',
        'error',
      ]);
      class TrackedWebSocket extends NativeWebSocket {
        constructor(url, protocols) {
          if (protocols === undefined) super(url);
          else super(url, protocols);
          this.addEventListener('message', (event) => {
            try {
              const frame = JSON.parse(event.data);
              if (recordedReceivedTypes.has(frame?.type)) {
                received.push({ at: Date.now(), frame });
                if (received.length > 500) received.shift();
              }
            } catch {}
          });
        }

        send(data) {
          try {
            const frame = JSON.parse(data);
            sent.push({ at: Date.now(), frame });
            if (sent.length > 500) sent.shift();
          } catch {}
          return super.send(data);
        }
      }
      window.WebSocket = TrackedWebSocket;
      window.__rfW061Inventory = { sent, received };
      window.__rfW061Dialogs = [];
      window.__rfW061VisibleToasts = [];
      window.__rfW061HoverEvents = [];
      const describeHoverTarget = (target) => {
        if (!(target instanceof Element)) return String(target ?? '');
        const tile = target.closest('.inventory-item[data-inventory-item-id]');
        if (tile) return `inventory:${tile.dataset.inventoryItemId}`;
        const popover = target.closest('#itemCardPopover');
        if (popover) return `card:${popover.dataset.itemCardKey ?? ''}`;
        const id = target.id ? `#${target.id}` : '';
        const className = typeof target.className === 'string' && target.className
          ? `.${target.className.trim().replace(/\s+/gu, '.')}`
          : '';
        return `${target.tagName.toLowerCase()}${id}${className}`;
      };
      const recordHoverEvent = (phase, event) => {
        const popover = document.querySelector('#itemCardPopover');
        const entry = {
          at: Date.now(),
          phase,
          x: Math.round(Number(event.clientX) * 100) / 100,
          y: Math.round(Number(event.clientY) * 100) / 100,
          target: describeHoverTarget(event.target),
          top: describeHoverTarget(document.elementFromPoint(
            Number(event.clientX),
            Number(event.clientY),
          )),
          popoverHidden: popover?.hidden ?? null,
          popoverKey: popover?.dataset.itemCardKey ?? null,
        };
        window.__rfW061HoverEvents.push(entry);
        if (window.__rfW061HoverEvents.length > 500) {
          window.__rfW061HoverEvents.shift();
        }
      };
      for (const phase of ['pointerover', 'pointerout', 'pointermove']) {
        window.addEventListener(
          phase,
          (event) => recordHoverEvent(phase, event),
          true,
        );
      }
    }, { sessionToken: isolatedSessionToken });

    fs.mkdirSync(options.screenshotDirectory, { recursive: true });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    diagnostics = attachDiagnostics(page);
    page.on('dialog', async (dialog) => {
      dialogs.push({
        at: Date.now(),
        type: dialog.type(),
        message: dialog.message(),
        policy: dialogPolicy,
      });
      if (dialogPolicy === 'accept') await dialog.accept();
      else await dialog.dismiss();
    });

    await enterSeededWorld(page, baseUrl);
    const connection = await waitForConnection(
      app,
      RF_W061_ACCOUNT.characterId,
    );
    initialInventory = await readDbInventory(
      app,
      RF_W061_ACCOUNT.characterId,
    );
    currentInventory = [...initialInventory];
    await page.evaluate(() => {
      const toast = document.querySelector('#toast');
      if (!toast) return;
      let previousVisible = '';
      const record = () => {
        const text = toast.textContent?.trim() ?? '';
        const visible = toast.classList.contains('is-visible');
        if (visible && text && text !== previousVisible) {
          window.__rfW061VisibleToasts.push(text);
        }
        if (!visible) previousVisible = '';
        else previousVisible = text;
      };
      new MutationObserver(record).observe(toast, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true,
      });
      record();
    });
    await openCharacter(page);
    let inventoryUi = await openInventory(page);
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '01-initial-24-slot-inventory-with-both-drawers.png',
    ));

    scenario('seeded-account-and-inventory', 'Seeded account, world and 24-slot inventory', () => {
      assert.equal(connection.entity.name, RF_W061_ACCOUNT.characterName);
      assert.equal(inventoryUi.tiles.length, 24);
      assert.equal(initialInventory.length, 24);
      assert.ok(inventoryUi.tiles.some((entry) => (
        entry.inventoryItemId === RF_W061_ITEMS.usableScrollInventoryId
        && entry.itemId === RF_W061_ITEMS.usableScrollItemId
      )));
      assert.ok(inventoryUi.tiles.some((entry) => (
        entry.inventoryItemId === RF_W061_ITEMS.firecrackerInventoryId
      )));
      for (const inventoryItemId of [164, 165, 166, 167, 168]) {
        assert.ok(inventoryUi.tiles.some((entry) => (
          entry.inventoryItemId === inventoryItemId
        )));
      }
      assert.ok(inventoryUi.drawer.characterVisible);
      assert.ok(inventoryUi.drawer.inventoryVisible);
      return {
        tiles: inventoryUi.tiles.length,
        bothDrawersVisible: true,
        scrollHeight: inventoryUi.drawer.inventoryScrollHeight,
        clientHeight: inventoryUi.drawer.inventoryClientHeight,
      };
    });

    let hoverTargetId = RF_W061_ITEMS.discardScytheInventoryId;
    let hoverCard = await openInventoryCard(page, hoverTargetId, { pin: false });
    assert.equal(hoverCard.card.title, '地下之长柄镰');
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '02-hover-card-before-transit.png',
    ));
    const transitDiagnostic = await findHoverTransitPath(
      page,
      hoverTargetId,
      'discard',
    );
    const hazard = transitDiagnostic?.hazard;
    const transitCheckpoint = transitDiagnostic?.gapPoint ?? null;
    const actionCenter = transitDiagnostic?.geometry?.actionCenter ?? null;
    if (transitCheckpoint) {
      await page.mouse.move(transitCheckpoint.x, transitCheckpoint.y, { steps: 4 });
      await delay(RF_W061_HOVER_GAP_DWELL_MS);
    }
    const duringHazard = await readInventoryUi(page);
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '03-hover-gap-dwell.png',
    ));
    hoverTransit = {
      target: hoverCard.card.title,
      expectedInventoryItemId: hoverTargetId,
      hazard,
      checkpoint: transitCheckpoint,
      geometry: transitDiagnostic?.geometry,
      hoverBridge: transitDiagnostic?.hoverBridge ?? null,
      gapDwellMs: RF_W061_HOVER_GAP_DWELL_MS,
      afterDwellVisible: duringHazard.card.visible,
      afterDwellTitle: duringHazard.card.title,
      afterDwellCardKey: duringHazard.card.key,
      afterDwellInventoryItemId: duringHazard.card.key?.split(':')[1] ?? null,
    };
    const transitPassed = scenario(
      'hover-transit-preserves-target',
      'Slow hover transit across the anchor-card gap preserves the original item card',
      () => {
        assert.ok(transitCheckpoint, 'missing straight-line anchor-card gap checkpoint');
        assert.equal(Boolean(hazard), false, 'pointer path entered a neighboring tile');
        assert.equal(
          transitDiagnostic?.hoverBridge?.hidden,
          false,
          'anchor-card hover bridge is not active',
        );
        assert.match(
          transitDiagnostic?.hoverBridge?.gapPointTopClass ?? '',
          /\bitem-card-hover-bridge\b/u,
          'gap checkpoint is not covered by the hover bridge',
        );
        assert.ok(
          transitDiagnostic.geometry.gapWidth >= 9
          && transitDiagnostic.geometry.gapWidth <= 11,
          `expected stable ~10px gap, got ${transitDiagnostic.geometry.gapWidth}`,
        );
        assert.ok(
          transitDiagnostic.hoverBridge.rect.left
            <= transitDiagnostic.geometry.popoverRect.right,
          'hover bridge does not overlap the popover edge',
        );
        assert.ok(
          transitDiagnostic.hoverBridge.rect.right
            >= transitDiagnostic.geometry.tileRect.left,
          'hover bridge does not overlap the anchor edge',
        );
        assert.equal(
          duringHazard.card.visible,
          true,
          'hover card closed while the pointer crossed the anchor-card gap',
        );
        assert.equal(
          duringHazard.card.title,
          hoverCard.card.title,
          'hover card changed before the pointer reached its action button',
        );
        assert.equal(
          duringHazard.card.key,
          hoverCard.card.key,
          'hover card identity changed during pointer transit',
        );
        return {
          hazardFound: Boolean(hazard),
          hazardNeighborInventoryItemId: hazard?.neighborInventoryItemId ?? null,
          checkpointMode: transitCheckpoint.mode,
          gapWidth: transitDiagnostic?.geometry?.gapWidth ?? null,
          gapDwellMs: RF_W061_HOVER_GAP_DWELL_MS,
          cardKey: duringHazard.card.key,
        };
      },
    );
    hoverTransit.passed = Boolean(transitPassed);
    let actionPathPassed = false;

    if (transitPassed) {
      await page.evaluate(() => {
        window.__rfW061HoverEvents.length = 0;
      });
      await page.mouse.move(actionCenter.x, actionCenter.y, { steps: 8 });
      await delay(60);
      const afterActionMove = await readInventoryUi(page);
      const actionMoveEvents = await page.evaluate(
        () => window.__rfW061HoverEvents,
      );
      hoverTransit.afterActionMoveVisible = afterActionMove.card.visible;
      hoverTransit.afterActionMoveTitle = afterActionMove.card.title;
      hoverTransit.afterActionMoveCardKey = afterActionMove.card.key;
      hoverTransit.actionMoveEvents = actionMoveEvents;
      actionPathPassed = Boolean(scenario(
        'hover-action-path-preserves-target',
        'Pointer path from the gap to the action keeps the original item card',
        () => {
          assert.equal(
            afterActionMove.card.visible,
            true,
            'hover card closed on the way to its action button',
          );
          assert.equal(
            afterActionMove.card.key,
            hoverCard.card.key,
            'hover card identity changed on the way to its action button',
          );
          return {
            actionMoveEventCount: actionMoveEvents.length,
            actionMoveTargets: actionMoveEvents.map((entry) => entry.target),
            actionMoveTopTargets: actionMoveEvents.map((entry) => entry.top),
            cardKey: afterActionMove.card.key,
          };
        },
      ));
      hoverTransit.actionPathPassed = actionPathPassed;
    }

    if (transitPassed && actionPathPassed) {
      const responsePromise = waitForApiActionFromRefresh(page, (response) => (
        new URL(response.url()).pathname === '/api/inventory/discard'
      ));
      await page.locator(
        '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
      ).click();
      const response = await responsePromise;
      assert.equal(response.status(), 200);
      await page.waitForFunction((inventoryItemId) => (
        !document.querySelector(
          `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
        )
      ), hoverTargetId, { timeout: 15_000 });
      currentInventory = await readDbInventory(
        app,
        RF_W061_ACCOUNT.characterId,
      );
      scenario(
        'hover-discard-scythe',
        'Hover action discards the originally targeted unequipped scythe',
        () => {
          assert.equal(
            currentInventory.some((entry) => entry.id === hoverTargetId),
            false,
          );
          assert.equal(dialogs.at(-1)?.type, 'confirm');
          assert.match(dialogs.at(-1)?.message ?? '', /地下之长柄镰/u);
          return {
            inventoryItemId: hoverTargetId,
            remainingCount: currentInventory.length,
            confirmMessage: dialogs.at(-1)?.message,
          };
        },
      );
    } else if (transitPassed) {
      scenarioResults.push({
        id: 'hover-discard-scythe',
        title: 'Hover action discards the originally targeted unequipped scythe',
        status: 'skipped',
        error: 'skipped after hover action path identity mutation to avoid deleting the wrong item',
      });
      await closeOpenCard(page);
    } else {
      scenarioResults.push({
        id: 'hover-discard-scythe',
        title: 'Hover action discards the originally targeted unequipped scythe',
        status: 'skipped',
        error: 'skipped after hover gap closure to avoid deleting the wrong item',
      });
    }

    await closeOpenCard(page);
    dialogPolicy = 'accept';
    const firecrackerCard = await openInventoryCard(
      page,
      RF_W061_ITEMS.firecrackerInventoryId,
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '04-firecracker-unavailable-card.png',
    ));
    scenario(
      'unavailable-consumable-card',
      'Unavailable consumable explains why and remains discardable',
      () => {
        assert.equal(firecrackerCard.card.title, '永恒的时间[鞭炮]');
        assert.equal(
          firecrackerCard.card.actions.some((action) => action.kind === 'use'),
          false,
        );
        assert.equal(
          statusValue(firecrackerCard.card, '可用性'),
          '当前不可使用',
        );
        assert.equal(cardHasUnavailableReason(firecrackerCard.card), true);
        const discard = firecrackerCard.card.actions.find((action) => (
          action.kind === 'discard'
        ));
        assert.equal(discard?.disabled, false);
        assertPlayerReadableCard(firecrackerCard.card, 'firecracker card');
        return {
          itemId: RF_W061_ITEMS.firecrackerItemId,
          notes: firecrackerCard.card.notes,
          actions: firecrackerCard.card.actions,
        };
      },
    );
    if (scenarioResults.at(-1)?.status === 'passed') {
      const responsePromise = waitForApiActionFromRefresh(page, (response) => (
        new URL(response.url()).pathname === '/api/inventory/discard'
      ));
      await page.locator(
        '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
      ).click();
      assert.equal((await responsePromise).status(), 200);
      await page.waitForFunction((inventoryItemId) => (
        !document.querySelector(
          `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
        )
      ), RF_W061_ITEMS.firecrackerInventoryId, { timeout: 15_000 });
      currentInventory = await readDbInventory(
        app,
        RF_W061_ACCOUNT.characterId,
      );
      scenario(
        'firecracker-discard-persist',
        'Unavailable firecracker can still be permanently discarded',
        () => {
          assert.equal(
            currentInventory.some((entry) => (
              entry.id === RF_W061_ITEMS.firecrackerInventoryId
            )),
            false,
          );
          assert.match(dialogs.at(-1)?.message ?? '', /永恒的时间/u);
          return {
            inventoryItemId: RF_W061_ITEMS.firecrackerInventoryId,
            remainingCount: currentInventory.length,
          };
        },
      );
    }

    await closeOpenCard(page);
    const equippedCard = await openInventoryCard(
      page,
      RF_W061_ITEMS.equippedHeadInventoryId,
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '05-equipped-head-protected-card.png',
    ));
    scenario(
      'equipped-protection-card',
      'Equipped headgear requires unequip and hides direct discard',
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
        assert.equal(
          equippedCard.card.notes.some((note) => note.includes('需先卸下')),
          true,
        );
        assertPlayerReadableCard(equippedCard.card, 'equipped headgear card');
        return {
          itemId: RF_W061_ITEMS.equippedHeadItemId,
          notes: equippedCard.card.notes,
          actions: equippedCard.card.actions,
        };
      },
    );
    const directDiscardResponse = await fetch(
      `${baseUrl}/api/inventory/discard`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${isolatedSessionToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          characterId: RF_W061_ACCOUNT.characterId,
          inventoryItemId: RF_W061_ITEMS.equippedHeadInventoryId,
          expectedQuantity: 1,
        }),
      },
    );
    const directDiscardStatus = {
      status: directDiscardResponse.status,
      payload: await directDiscardResponse.json(),
    };
    scenario(
      'equipped-direct-discard-rejected',
      'Server rejects direct discard of equipped gear',
      () => {
        assert.equal(directDiscardStatus.status, 409);
        assert.equal(directDiscardStatus.payload?.error?.code, 'ITEM_EQUIPPED');
        return directDiscardStatus;
      },
    );
    if (
      scenarioResults.find((entry) => entry.id === 'equipped-protection-card')
        ?.status === 'passed'
    ) {
      const equipResponsePromise = waitForApiActionFromRefresh(page, (response) => (
        new URL(response.url()).pathname === '/api/inventory/unequip'
      ));
      await page.locator(
        '#itemCardPopover .item-card-action[data-item-card-action="unequip"]',
      ).click();
      assert.equal((await equipResponsePromise).status(), 200);
      await page.waitForFunction((inventoryItemId) => (
        !document.querySelector(
          `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`
        )?.classList.contains('is-equipped')
      ), RF_W061_ITEMS.equippedHeadInventoryId, { timeout: 15_000 });
      await closeOpenCard(page);
      const unequippedCard = await openInventoryCard(
        page,
        RF_W061_ITEMS.equippedHeadInventoryId,
      );
      const discardAction = unequippedCard.card.actions.find((action) => (
        action.kind === 'discard'
      ));
      scenario(
        'unequipped-head-then-discard',
        'Unequipped headgear exposes discard and can be permanently removed',
        () => {
          assert.ok(discardAction);
          assert.equal(discardAction.disabled, false);
          assert.equal(
            unequippedCard.card.actions.some((action) => action.kind === 'unequip'),
            false,
          );
          return { actions: unequippedCard.card.actions };
        },
      );
      if (discardAction) {
        const responsePromise = waitForApiActionFromRefresh(page, (response) => (
          new URL(response.url()).pathname === '/api/inventory/discard'
        ));
        await page.locator(
          '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
        ).click();
        assert.equal((await responsePromise).status(), 200);
        await page.waitForFunction((inventoryItemId) => (
          !document.querySelector(
            `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
          )
        ), RF_W061_ITEMS.equippedHeadInventoryId, { timeout: 15_000 });
        currentInventory = await readDbInventory(
          app,
          RF_W061_ACCOUNT.characterId,
        );
        scenario(
          'unequipped-head-discard-persist',
          'Discarded formerly equipped headgear is absent from SQLite',
          () => {
            assert.equal(
              currentInventory.some((entry) => (
                entry.id === RF_W061_ITEMS.equippedHeadInventoryId
              )),
              false,
            );
            return { remainingCount: currentInventory.length };
          },
        );
      }
    }

    await closeOpenCard(page);
    const scrollCard = await openInventoryCard(
      page,
      RF_W061_ITEMS.usableScrollInventoryId,
      { pin: false },
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '06-usable-scroll-card.png',
    ));
    const scrollUseAction = scrollCard.card.actions.find((action) => (
      action.kind === 'use'
    ));
    scenario(
      'usable-scroll-card',
      'Supported teleport scroll exposes enabled use action',
      () => {
        assert.equal(scrollCard.card.title, '传送点魔法书[昆那]');
        assert.ok(scrollUseAction);
        assert.equal(scrollUseAction.disabled, false);
        assertPlayerReadableCard(scrollCard.card, 'usable scroll card');
        return { actions: scrollCard.card.actions };
      },
    );
    const scrollDiagnostic = await findHoverTransitPath(
      page,
      RF_W061_ITEMS.usableScrollInventoryId,
      'use',
    );
    const scrollGapPoint = scrollDiagnostic?.gapPoint ?? null;
    const scrollActionCenter = scrollDiagnostic?.geometry?.actionCenter ?? null;
    if (scrollGapPoint) {
      await page.mouse.move(scrollGapPoint.x, scrollGapPoint.y, { steps: 4 });
      await delay(RF_W061_HOVER_GAP_DWELL_MS);
    }
    const scrollDuringGap = await readInventoryUi(page);
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '07-scroll-hover-gap-dwell.png',
    ));
    scrollTransit = {
      target: scrollCard.card.title,
      expectedInventoryItemId: RF_W061_ITEMS.usableScrollInventoryId,
      hazard: scrollDiagnostic?.hazard ?? null,
      checkpoint: scrollGapPoint,
      geometry: scrollDiagnostic?.geometry ?? null,
      hoverBridge: scrollDiagnostic?.hoverBridge ?? null,
      gapDwellMs: RF_W061_HOVER_GAP_DWELL_MS,
      afterDwellVisible: scrollDuringGap.card.visible,
      afterDwellTitle: scrollDuringGap.card.title,
      afterDwellCardKey: scrollDuringGap.card.key,
    };
    const scrollHoverPassed = Boolean(scenario(
      'usable-scroll-hover-gap',
      'Hover transit across the anchor-card gap preserves the usable scroll card',
      () => {
        assert.ok(scrollGapPoint, 'missing straight-line scroll gap checkpoint');
        assert.equal(
          scrollDiagnostic?.hoverBridge?.hidden,
          false,
          'scroll anchor-card hover bridge is not active',
        );
        assert.match(
          scrollDiagnostic?.hoverBridge?.gapPointTopClass ?? '',
          /\bitem-card-hover-bridge\b/u,
          'scroll gap checkpoint is not covered by the hover bridge',
        );
        assert.ok(
          scrollDiagnostic.geometry.gapWidth >= 9
          && scrollDiagnostic.geometry.gapWidth <= 11,
          `expected stable ~10px scroll gap, got ${scrollDiagnostic.geometry.gapWidth}`,
        );
        assert.ok(
          scrollDiagnostic.hoverBridge.rect.left
            <= scrollDiagnostic.geometry.popoverRect.right,
          'scroll hover bridge does not overlap the popover edge',
        );
        assert.ok(
          scrollDiagnostic.hoverBridge.rect.right
            >= scrollDiagnostic.geometry.tileRect.left,
          'scroll hover bridge does not overlap the anchor edge',
        );
        assert.equal(
          Boolean(scrollDiagnostic?.hazard),
          false,
          'scroll pointer path entered a neighboring tile',
        );
        assert.equal(
          scrollDuringGap.card.visible,
          true,
          'scroll card closed while the pointer crossed the anchor-card gap',
        );
        assert.equal(scrollDuringGap.card.key, scrollCard.card.key);
        return {
          checkpointMode: scrollGapPoint.mode,
          gapWidth: scrollDiagnostic?.geometry?.gapWidth ?? null,
          gapDwellMs: RF_W061_HOVER_GAP_DWELL_MS,
          cardKey: scrollDuringGap.card.key,
        };
      },
    ));
    scrollTransit.passed = scrollHoverPassed;
    let scrollActionPathPassed = false;
    if (scrollHoverPassed) {
      await page.evaluate(() => {
        window.__rfW061HoverEvents.length = 0;
      });
      await page.mouse.move(
        scrollActionCenter.x,
        scrollActionCenter.y,
        { steps: 8 },
      );
      await delay(60);
      const scrollAfterActionMove = await readInventoryUi(page);
      const scrollActionMoveEvents = await page.evaluate(
        () => window.__rfW061HoverEvents,
      );
      scrollTransit.afterActionMoveVisible = scrollAfterActionMove.card.visible;
      scrollTransit.afterActionMoveTitle = scrollAfterActionMove.card.title;
      scrollTransit.afterActionMoveCardKey = scrollAfterActionMove.card.key;
      scrollTransit.actionMoveEvents = scrollActionMoveEvents;
      scrollActionPathPassed = Boolean(scenario(
        'usable-scroll-hover-action-path',
        'Pointer path from the scroll gap to Use keeps the original scroll card',
        () => {
          assert.equal(
            scrollAfterActionMove.card.visible,
            true,
            'scroll card closed on the way to its Use button',
          );
          assert.equal(
            scrollAfterActionMove.card.key,
            scrollCard.card.key,
            'scroll card identity changed on the way to its Use button',
          );
          return {
            actionMoveEventCount: scrollActionMoveEvents.length,
            actionMoveTargets: scrollActionMoveEvents.map((entry) => entry.target),
            actionMoveTopTargets: scrollActionMoveEvents.map((entry) => entry.top),
            cardKey: scrollAfterActionMove.card.key,
          };
        },
      ));
      scrollTransit.actionPathPassed = scrollActionPathPassed;
    }
    if (scrollUseAction) {
      if (!scrollActionPathPassed) {
        await closeOpenCard(page);
        await openInventoryCard(
          page,
          RF_W061_ITEMS.usableScrollInventoryId,
        );
      }
      const beforeUse = await readSocketLog(page);
      await page.locator(
        '#itemCardPopover .item-card-action[data-item-card-action="use"]',
      ).click();
      const sent = await waitForProtocolFrame(page, {
        direction: 'sent',
        since: beforeUse.sent.length,
        type: 'inventory.use',
        payloadMatch: {
          inventoryItemId: RF_W061_ITEMS.usableScrollInventoryId,
          expectedQuantity: 1,
        },
      });
      const started = await waitForProtocolFrame(page, {
        direction: 'received',
        since: beforeUse.received.length,
        type: 'inventory.use.started',
        payloadMatch: {
          inventoryItemId: RF_W061_ITEMS.usableScrollInventoryId,
          itemId: RF_W061_ITEMS.usableScrollItemId,
        },
      });
      const completed = await waitForProtocolFrame(page, {
        direction: 'received',
        since: beforeUse.received.length,
        type: 'item.cast.completed',
        payloadMatch: {
          inventoryItemId: RF_W061_ITEMS.usableScrollInventoryId,
          itemId: RF_W061_ITEMS.usableScrollItemId,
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
      currentInventory = await readDbInventory(
        app,
        RF_W061_ACCOUNT.characterId,
      );
      scenario(
        'usable-scroll-cast-consume-travel',
        'Supported teleport scroll casts, consumes and arrives',
        () => {
          assert.equal(started.frame.payload.castingTimeMs, 9_000);
          assert.equal(completed.frame.payload.consumed, true);
          assert.equal(
            currentInventory.some((entry) => (
              entry.id === RF_W061_ITEMS.usableScrollInventoryId
            )),
            false,
          );
          assert.equal(arrived.frame.payload.world?.id, '299');
          return {
            castStarted: started.frame.payload,
            castCompleted: {
              inventoryItemId: completed.frame.payload.inventoryItemId,
              targetWorldId: completed.frame.payload.targetWorldId,
            },
            arrival: {
              worldId: arrived.frame.payload.world?.id,
              self: arrived.frame.payload.self
                ? {
                    x: arrived.frame.payload.self.x,
                    y: arrived.frame.payload.self.y,
                  }
                : null,
            },
            sentFrame: sent.frame,
          };
        },
      );
    }

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    const reconnectedCard = page.locator(
      `#characterList .character-card[data-character-id="${RF_W061_ACCOUNT.characterId}"]`,
    );
    await reconnectedCard.waitFor({ state: 'visible', timeout: 30_000 });
    await reconnectedCard.locator('.enter-button').click();
    await waitForWorldReady(page);
    await waitForConnection(app, RF_W061_ACCOUNT.characterId);
    const reconnectedUi = await openInventory(page);
    finalInventory = await readDbInventory(
      app,
      RF_W061_ACCOUNT.characterId,
    );
    screenshots.push(await captureScreenshot(
      page,
      options.screenshotDirectory,
      '08-reconnected-inventory.png',
    ));
    scenario(
      'reconnect-persistence',
      'Reload and reconnect preserve consumed and discarded removals',
      () => {
        const removedIds = new Set([
          RF_W061_ITEMS.firecrackerInventoryId,
          RF_W061_ITEMS.equippedHeadInventoryId,
          RF_W061_ITEMS.usableScrollInventoryId,
          ...(transitPassed ? [hoverTargetId] : []),
        ]);
        const expectedCount = 24 - removedIds.size;
        assert.equal(finalInventory.length, expectedCount);
        assert.equal(reconnectedUi.tiles.length, expectedCount);
        for (const removedId of removedIds) {
          assert.equal(
            finalInventory.some((entry) => entry.id === removedId),
            false,
          );
          assert.equal(
            reconnectedUi.tiles.some((entry) => (
              entry.inventoryItemId === removedId
            )),
            false,
          );
        }
        return {
          expectedCount,
          actualDbCount: finalInventory.length,
          actualUiCount: reconnectedUi.tiles.length,
          removedIds: [...removedIds],
        };
      },
    );

    await openInventoryCard(
      page,
      RF_W061_ITEMS.escapeProbeInventoryId,
      { pin: false },
    );
    await page.keyboard.press('Escape');
    await page.locator('#itemCardPopover').waitFor({
      state: 'hidden',
      timeout: 5_000,
    });
    await delay(250);
    const afterEscape = await page.evaluate(() => ({
      cardHidden: document.querySelector('#itemCardPopover')?.hidden ?? null,
      bridgeHidden: document.querySelector('.item-card-hover-bridge')?.hidden ?? null,
    }));
    scenario(
      'hover-escape-close-stable',
      'Escape closes a hover preview without focus immediately reopening it',
      () => {
        assert.equal(afterEscape.cardHidden, true);
        assert.equal(afterEscape.bridgeHidden, true);
        return afterEscape;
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
  }

  const passed = scenarioResults.filter((entry) => entry.status === 'passed').length;
  const failed = scenarioResults.filter((entry) => entry.status === 'failed').length;
  const skipped = scenarioResults.filter((entry) => entry.status === 'skipped').length;
  const ok = !fatalError && failed === 0 && skipped === 0;
  const finishedAt = new Date().toISOString();
  const witness = {
    schema: RF_W061_SCHEMA,
    workItem: 'RF-W061',
    round: RF_W061_ROUND,
    title: '真实 24 格背包悬停交互、消耗品与装备丢弃回归见证',
    status: ok ? 'passed' : 'failed',
    startedAt,
    finishedAt,
    fixture: {
      account: RF_W061_ACCOUNT,
      isolatedSessionSeeded: true,
      items: RF_W061_ITEMS,
      sourceDb: {
        path: sourceDb,
        bytes: fs.statSync(sourceDb).size,
        sha256: sourceDbHash,
        isolatedCopySha256: isolatedDbHash,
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
    hoverTransit,
    scrollTransit,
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
    hoverTransit: witness.hoverTransit
      ? {
          target: witness.hoverTransit.target,
          afterDwellVisible: witness.hoverTransit.afterDwellVisible,
          afterDwellTitle: witness.hoverTransit.afterDwellTitle,
          gapDwellMs: witness.hoverTransit.gapDwellMs,
          passed: witness.hoverTransit.passed,
        }
      : null,
    scrollTransit: witness.scrollTransit
      ? {
          target: witness.scrollTransit.target,
          afterDwellVisible: witness.scrollTransit.afterDwellVisible,
          afterDwellTitle: witness.scrollTransit.afterDwellTitle,
          gapDwellMs: witness.scrollTransit.gapDwellMs,
          passed: witness.scrollTransit.passed,
        }
      : null,
    diagnostics: diagnostics
      ? {
          consoleErrors: diagnostics.consoleErrors.length,
          pageErrors: diagnostics.pageErrors.length,
          requestFailures: diagnostics.requestFailures.length,
          failedResponses: diagnostics.failedResponses.length,
          serverErrors: serverErrors.length,
        }
      : null,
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
  runRfW061InventoryRegressionQa(process.argv.slice(2)).then(
    (result) => {
      if (result.exitCode !== 0) process.exitCode = result.exitCode;
    },
    (error) => {
      process.stderr.write(`${error?.stack || error}\n`);
      process.exitCode = 1;
    },
  );
}
