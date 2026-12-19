#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { getItem } from '../src/game-data.js';
import { buildInventoryUsePlan } from '../src/item-use.js';
import { createApplication } from '../src/server.js';

export const RF_W052_INVENTORY_BROWSER_SCHEMA =
  'gayax-rf-w052-inventory-browser-witness-v1';
export const RF_W052_INVENTORY_BROWSER_STATUS_PASSED =
  'real-login-cast-travel-discard-witness-passed';
export const RF_W052_INVENTORY_BROWSER_GENERATED_AT =
  '2026-12-19T00:00:00.000Z';
export const RF_W052_INVENTORY_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W052_INVENTORY_FIXTURE = Object.freeze({
  raceId: 3,
  classId: 2,
  genderId: 2,
  starterVillageId: 'elrunie-兰蒂',
  sourceWorldId: '399',
  targetWorldId: '299',
  scroll: Object.freeze({
    itemId: 1692,
    artId: 10364,
    portalId: 4,
    quantity: 2,
    castingTimeMs: 9_000,
  }),
  resetSkill: Object.freeze({
    itemId: 1984,
    artId: 10101,
    effectId: 109,
    quantity: 1,
    castingTimeMs: 3_000,
    level: 100,
    xp: 123_456,
    gold: 1_000_000,
    skillPoints: 37,
    skillXp: 4_321,
    learnedSkills: Object.freeze([
      Object.freeze({ skillId: 1, level: 5 }),
      Object.freeze({ skillId: 2, level: 3 }),
    ]),
  }),
  firecracker: Object.freeze({
    itemId: 1761,
    artId: 10056,
    quantity: 1,
    code: 'ITEM_CAST_EFFECT_UNRESOLVED',
  }),
  unsupportedConsumable: Object.freeze({
    itemId: 1669,
    code: 'ITEM_CAST_EFFECT_UNRESOLVED',
  }),
  discardEquipment: Object.freeze({
    itemId: 11309,
  }),
});

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const itemCardPath = path.join(webRoot, 'public', 'item-card.js');
const gameAppPath = path.join(webRoot, 'public', 'game-app.js');
const defaultOutputPath = path.join(
  webRoot,
  'output',
  'forward-rf-w052-inventory-browser',
  'browser-witness.json',
);
const defaultScreenshotDirectory = path.join(
  webRoot,
  'output',
  'forward-rf-w052-inventory-browser',
  'screenshots',
);

export function parseRfW052InventoryBrowserCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new TypeError('argv must be an array');
  const args = argv.filter((entry) => entry !== '--');
  let help = false;
  let write = false;
  let outputPath = defaultOutputPath;
  let screenshotDirectory = defaultScreenshotDirectory;
  const seen = new Set();
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (
      seen.has(arg)
      && arg !== '--output'
      && arg !== '--screenshots'
    ) {
      throw new Error(`duplicate argument: ${arg}`);
    }
    seen.add(arg);
    if (arg === '--help') {
      help = true;
    } else if (arg === '--write') {
      write = true;
    } else if (arg === '--output' || arg === '--screenshots') {
      const next = args[index + 1];
      if (!next || next.startsWith('--')) {
        throw new Error(`${arg} requires a directory or file path`);
      }
      if (arg === '--output') outputPath = path.resolve(next);
      else screenshotDirectory = path.resolve(next);
      index += 1;
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  if (
    help
    && (write || seen.has('--output') || seen.has('--screenshots'))
  ) {
    throw new Error('--help cannot be combined with other arguments');
  }
  return {
    help,
    write,
    outputPath,
    screenshotDirectory,
  };
}

export function inspectRfW052InventoryIntegration({
  itemCardSource,
  gameAppSource,
} = {}) {
  const itemCard = typeof itemCardSource === 'string' ? itemCardSource : '';
  const gameApp = typeof gameAppSource === 'string' ? gameAppSource : '';
  const useActionGated = (
    /entry\?\.usable === undefined[\s\S]*?entry\.usable === true/u.test(itemCard)
    && /kind:\s*'use'[\s\S]*?label:\s*pending \? '使用中…' : '使用'/u.test(itemCard)
  );
  const discardActionUnguardedByEquipped = (
    /if \(equippedSlot\)[\s\S]*?kind:\s*'unequip'/u.test(itemCard)
    && /normalizedContext === ITEM_CARD_CONTEXTS\.INVENTORY && entry\?\.id[\s\S]*?kind:\s*'discard'[\s\S]*?label:\s*'丢弃 1 件'/u.test(itemCard)
  );
  const useSendsExpectedQuantity = (
    /sendEnvelope\('inventory\.use',\s*\{[\s\S]*?inventoryItemId:\s*entry\.id[\s\S]*?expectedQuantity:\s*entry\.quantity/u.test(gameApp)
  );
  const discardRequiresConfirmAndApi = (
    /window\.confirm\([^)]*丢弃[^)]*永久删除/u.test(gameApp)
    && /api\('\/api\/inventory\/discard',\s*\{[\s\S]*?inventoryItemId:\s*entry\.id[\s\S]*?expectedQuantity:\s*entry\.quantity/u.test(gameApp)
  );
  const effectiveSlotMappingPreserved = (
    /equipmentSlotsForItem\(rawItem\)/u.test(gameApp)
    && /slotOrder:\s*equipmentSlotOrder/u.test(gameApp)
    && /slotLabels:\s*equipmentSlotLabels/u.test(gameApp)
  );
  return {
    useActionGated,
    discardActionUnguardedByEquipped,
    useSendsExpectedQuantity,
    discardRequiresConfirmAndApi,
    effectiveSlotMappingPreserved,
    integrated: useActionGated
      && discardActionUnguardedByEquipped
      && useSendsExpectedQuantity
      && discardRequiresConfirmAndApi
      && effectiveSlotMappingPreserved,
  };
}

export function assertInventoryFixtureContracts() {
  const scroll = getItem(RF_W052_INVENTORY_FIXTURE.scroll.itemId);
  const resetSkill = getItem(RF_W052_INVENTORY_FIXTURE.resetSkill.itemId);
  const firecracker = getItem(
    RF_W052_INVENTORY_FIXTURE.firecracker.itemId,
  );
  const unsupported = getItem(
    RF_W052_INVENTORY_FIXTURE.unsupportedConsumable.itemId,
  );
  const equipment = getItem(RF_W052_INVENTORY_FIXTURE.discardEquipment.itemId);
  assert.ok(scroll, '卷轴夹具物品不存在');
  assert.ok(resetSkill, '重置技能卷轴夹具物品不存在');
  assert.ok(firecracker, '鞭炮夹具物品不存在');
  assert.ok(unsupported, '未支持消耗品夹具不存在');
  assert.ok(equipment, '未穿戴装备夹具不存在');
  const scrollPlan = buildInventoryUsePlan({ itemId: scroll.id, item: scroll });
  assert.equal(scrollPlan.ok, true, JSON.stringify(scrollPlan));
  assert.equal(scrollPlan.artId, RF_W052_INVENTORY_FIXTURE.scroll.artId);
  assert.equal(scrollPlan.portalId, RF_W052_INVENTORY_FIXTURE.scroll.portalId);
  assert.equal(
    scrollPlan.castingTimeMs,
    RF_W052_INVENTORY_FIXTURE.scroll.castingTimeMs,
  );
  assert.equal(
    scrollPlan.targetWorldId,
    RF_W052_INVENTORY_FIXTURE.targetWorldId,
  );
  const resetSkillPlan = buildInventoryUsePlan({
    itemId: resetSkill.id,
    item: resetSkill,
  });
  assert.equal(resetSkillPlan.ok, true, JSON.stringify(resetSkillPlan));
  assert.equal(resetSkillPlan.kind, 'reset-skill-scroll');
  assert.equal(resetSkillPlan.effectKind, 'reset-skill');
  assert.equal(
    resetSkillPlan.artId,
    RF_W052_INVENTORY_FIXTURE.resetSkill.artId,
  );
  assert.equal(
    resetSkillPlan.castingTimeMs,
    RF_W052_INVENTORY_FIXTURE.resetSkill.castingTimeMs,
  );
  assert.equal(resetSkillPlan.cooldownMs, 0);
  assert.equal(resetSkillPlan.mpCost, 0);
  assert.equal(resetSkillPlan.spCost, 0);
  assert.equal(
    resetSkillPlan.effect.effect1,
    RF_W052_INVENTORY_FIXTURE.resetSkill.effectId,
  );
  assert.equal(resetSkillPlan.effect.target, 'self-player');
  assert.equal(resetSkillPlan.effect.skillEntryCount, 80);
  assert.deepEqual(resetSkillPlan.effect.learnedSkillsAfter, []);
  assert.equal(resetSkillPlan.effect.goldCost, 0);
  const firecrackerPlan = buildInventoryUsePlan({
    itemId: firecracker.id,
    item: firecracker,
    currentZoneId: RF_W052_INVENTORY_FIXTURE.sourceWorldId,
  });
  assert.equal(firecrackerPlan.ok, false);
  assert.equal(
    firecrackerPlan.code,
    RF_W052_INVENTORY_FIXTURE.firecracker.code,
  );
  assert.equal(
    firecrackerPlan.artId,
    RF_W052_INVENTORY_FIXTURE.firecracker.artId,
  );
  assert.equal(firecrackerPlan.effect1, null);
  assert.equal(Object.hasOwn(firecrackerPlan, 'feedback'), false);
  assert.equal(Object.hasOwn(firecrackerPlan, 'castingTimeMs'), false);
  assert.equal(Object.hasOwn(firecrackerPlan, 'kind'), false);
  const unsupportedPlan = buildInventoryUsePlan({
    itemId: unsupported.id,
    item: unsupported,
  });
  assert.equal(unsupportedPlan.ok, false);
  assert.equal(
    unsupportedPlan.code,
    RF_W052_INVENTORY_FIXTURE.unsupportedConsumable.code,
  );
  assert.ok(Number(equipment.equipmentSlotMask) > 0, '丢弃夹具应为可装备物品');
  return {
    scroll,
    resetSkill,
    firecracker,
    unsupported,
    equipment,
    scrollPlan,
    resetSkillPlan,
    firecrackerPlan,
    unsupportedPlan,
  };
}

export function summarizeTravelArrivedFrame(frame) {
  if (!frame || typeof frame !== 'object') return frame ?? null;
  const payload = frame.payload ?? {};
  const self = payload.self ?? {};
  return {
    v: frame.v,
    type: frame.type,
    seq: frame.seq,
    payload: {
      selfId: payload.selfId,
      self: {
        id: self.id,
        name: self.name,
        x: self.x,
        y: self.y,
        z: self.z,
        grounded: self.grounded,
      },
      world: {
        id: payload.world?.id,
        name: payload.world?.name,
      },
      playerCount: Array.isArray(payload.players) ? payload.players.length : null,
      mobCount: Array.isArray(payload.mobs) ? payload.mobs.length : null,
      omittedPayloadFields: [
        'self.appearance',
        'players',
        'mobs',
      ],
    },
  };
}

function helpText() {
  return [
    'Usage: node scripts/qa-rf-w052-inventory-browser.mjs [options]',
    '',
    'Options:',
    '  --write                    Write browser-witness.json and screenshots',
    '  --output <path>            Override witness JSON path (requires --write)',
    '  --screenshots <directory>  Override screenshot directory (requires --write)',
    '  --help                     Show this help without launching Chromium',
    '',
    'Runs an isolated in-memory server and drives real Chromium UI registration,',
    'login, character creation, inventory Card actions, reset-skill casting,',
    'scroll travel, item discard, and logout/login reconnect persistence.',
    'Production SQLite is never touched.',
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
  return targetPath;
}

async function waitForWorldReady(page, expectedCoords = null) {
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
  await page.waitForFunction((expected) => {
    const loading = document.querySelector('#gameLoading');
    const error = document.querySelector('#gameError');
    const coords = document.querySelector('#hudCoords')?.textContent?.trim() ?? '';
    const hp = document.querySelector('#hudHpText')?.textContent?.trim() ?? '';
    const coordMatches = !expected
      || coords === `${expected.x}, ${expected.y}`;
    return loading?.hidden === true
      && (error?.hidden === true || !error)
      && /^HP\s+\d+\s*\/\s*\d+$/u.test(hp)
      && /^-?\d+,\s*-?\d+$/u.test(coords)
      && coordMatches;
  }, expectedCoords, { timeout: 90_000 });
}

async function readSocketLog(page) {
  return page.evaluate(() => ({
    sent: window.__rfW052Inventory?.sent?.map((entry) => ({
      at: entry.at,
      frame: entry.frame,
    })) ?? [],
    received: window.__rfW052Inventory?.received?.map((entry) => ({
      at: entry.at,
      frame: entry.frame,
    })) ?? [],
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
    const entries = window.__rfW052Inventory?.[logKey] ?? [];
    return entries.slice(start).some((entry) => {
      if (entry?.frame?.type !== expectedType) return false;
      return Object.entries(expectedPayload).every(([field, expected]) => {
        const actual = entry.frame?.payload?.[field];
        return String(actual) === String(expected);
      });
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
  assert.ok(index >= 0, `未找到 ${direction} ${type}`);
  return {
    index,
    entry: entries[index],
    frame: entries[index].frame,
    slice: entries.slice(since, index + 1),
  };
}

function activeConnection(app, characterId, characterName) {
  return Array.from(app.hub.connections).find((connection) => (
    connection.state === 'active'
    && (
      String(connection.entity?.id) === String(characterId)
      || connection.entity?.name === characterName
    )
  )) ?? null;
}

async function waitForConnection(app, characterId, characterName) {
  for (let attempt = 0; attempt < 160; attempt += 1) {
    const connection = activeConnection(app, characterId, characterName);
    if (connection) return connection;
    await delay(100);
  }
  throw new Error('浏览器入世后未找到活动 WebSocket 连接');
}

async function readInventoryUi(page) {
  const raw = await page.evaluate(() => {
    const popover = document.querySelector('#itemCardPopover');
    const toast = document.querySelector('#toast');
    return {
      drawer: {
        visible: document.querySelector('#inventoryDrawer')?.hidden === false,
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
        text: toast?.textContent?.trim() ?? '',
        visible: Boolean(toast?.classList.contains('is-visible')),
      },
      chat: document.querySelector('#chatMessages')?.innerText ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
    };
  });
  return raw;
}

async function readSkillsUi(page) {
  return page.evaluate(() => {
    const drawer = document.querySelector('#skillsDrawer');
    const body = document.querySelector('#skillsDrawerBody');
    const experience = {};
    for (const meter of document.querySelectorAll(
      '#skillsDrawerBody .experience-meter[data-experience-kind]',
    )) {
      const kind = meter.dataset.experienceKind;
      if (kind) experience[kind] = meter.innerText.trim();
    }
    return {
      visible: Boolean(drawer && !drawer.hidden),
      skillPoints:
        body?.querySelector('.skill-point-badge')?.textContent?.trim() ?? '',
      learnedRows: [...document.querySelectorAll(
        '#skillsDrawerBody .skill-row.is-learned',
      )].map((row) => row.innerText.trim()),
      learnableRows: [...document.querySelectorAll(
        '#skillsDrawerBody .skill-row.is-learnable',
      )].map((row) => row.innerText.trim()),
      experience,
    };
  });
}

async function openSkillsDrawer(page) {
  const openButton = page.locator(
    '#gameView .dock-actions button[data-panel="skills"]',
  );
  await openButton.waitFor({ state: 'visible', timeout: 15_000 });
  if (await page.locator('#skillsDrawer').isHidden()) {
    await openButton.click();
  }
  await page.locator('#skillsDrawer').waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await page.waitForFunction(() => Boolean(
    document.querySelector('#skillsDrawerBody .skill-section'),
  ), undefined, { timeout: 15_000 });
  return readSkillsUi(page);
}

async function closeSkillsDrawer(page) {
  if (await page.locator('#skillsDrawer').isVisible()) {
    await page.locator(
      '#skillsDrawer [data-panel-close="skills"]',
    ).click();
    await page.locator('#skillsDrawer').waitFor({
      state: 'hidden',
      timeout: 10_000,
    });
  }
}

async function openCharacterDrawer(page) {
  const openButton = page.locator(
    '#gameView .dock-actions button[data-panel="character"]',
  );
  await openButton.waitFor({ state: 'visible', timeout: 15_000 });
  if (await page.locator('#gameDrawer').isHidden()) {
    await openButton.click();
  }
  await page.locator('#gameDrawer').waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await page.locator('#drawerBody .equipment-slot-card.paperdoll-slot').first()
    .waitFor({
      state: 'visible',
      timeout: 20_000,
    });
  return readInventoryUi(page);
}

async function closeCharacterDrawer(page) {
  if (await page.locator('#gameDrawer').isVisible()) {
    await page.locator(
      '#gameDrawer [data-panel-close="character"]',
    ).click();
    await page.locator('#gameDrawer').waitFor({
      state: 'hidden',
      timeout: 10_000,
    });
  }
}

async function openCharacterEquipmentCard(page, equipmentSlot) {
  const tile = page.locator(
    '#drawerBody .equipment-slot-card.paperdoll-slot'
    + `[data-equipment-slot="${equipmentSlot}"]`,
  );
  await tile.waitFor({ state: 'visible', timeout: 20_000 });
  await tile.click();
  await page.locator('#itemCardPopover').waitFor({
    state: 'visible',
    timeout: 10_000,
  });
  await delay(180);
  return readInventoryUi(page);
}

async function readPlayerHud(page) {
  return page.evaluate(() => ({
    level: document.querySelector('#hudLevel')?.textContent?.trim() ?? '',
    skillPoints:
      document.querySelector('#hudSkillPoints')?.textContent?.trim() ?? '',
    xp: document.querySelector('#hudXpText')?.textContent?.trim() ?? '',
    skillXp:
      document.querySelector('#hudSkillXpText')?.textContent?.trim() ?? '',
    coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
  }));
}

async function openInventory(page) {
  const openButton = page.locator(
    '#gameView .dock-actions button[data-panel="inventory"]',
  );
  await openButton.waitFor({ state: 'visible', timeout: 15_000 });
  if (await page.locator('#inventoryDrawer').isHidden()) {
    await openButton.click();
  }
  await page.locator('#inventoryDrawer').waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await page.waitForFunction(() => (
    !document.querySelector('#inventoryDrawerBody')?.textContent?.includes('正在整理行囊')
    && Boolean(document.querySelector('#inventoryDrawerBody .inventory-item'))
  ), undefined, { timeout: 15_000 });
  return readInventoryUi(page);
}

async function closeInventory(page) {
  if (await page.locator('#inventoryDrawer').isVisible()) {
    await page.locator(
      '#inventoryDrawer [data-panel-close="inventory"]',
    ).click();
    await page.locator('#inventoryDrawer').waitFor({
      state: 'hidden',
      timeout: 10_000,
    });
  }
}

async function openInventoryCard(page, inventoryItemId) {
  const tile = page.locator(
    `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${inventoryItemId}"]`,
  );
  await tile.waitFor({ state: 'visible', timeout: 15_000 });
  await tile.click();
  await page.locator('#itemCardPopover').waitFor({
    state: 'visible',
    timeout: 10_000,
  });
  await delay(180);
  return readInventoryUi(page);
}

async function closeOpenItemCard(page) {
  if (await page.locator('#itemCardPopover').isVisible()) {
    await page.keyboard.press('Escape');
    await page.locator('#itemCardPopover').waitFor({
      state: 'hidden',
      timeout: 10_000,
    });
  }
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

function cardHasEquippedProtectionReason(card) {
  return card.notes.some((note) => (
    note.includes('已装备')
    && note.includes('需先卸下')
  ));
}

function assertPlayerReadableCardNotes(card, label) {
  assert.doesNotMatch(
    card.notes.join(' '),
    /ITEM_CAST|E170|RR-\d+|effect1|0x[0-9a-f]/iu,
    `${label}不得暴露工程术语或证据编号`,
  );
}

function cardUxSnapshot(card) {
  return {
    context: card.context,
    title: card.title,
    statuses: card.statuses.map((entry) => ({ ...entry })),
    notes: [...card.notes],
    actions: card.actions.map((action) => ({
      kind: action.kind,
      label: action.label,
      disabled: action.disabled,
    })),
  };
}

function summarizeReceivedFrames(start, frames) {
  return frames
    .slice(start)
    .map((entry) => entry.frame?.type ?? 'unknown');
}

function insertFixtureInventoryRow(database, {
  characterId,
  itemId,
  quantity,
  slot,
}) {
  const now = Date.now();
  const result = database.db
    .prepare(
      `INSERT INTO inventory_items
       (character_id, item_key, quantity, slot, equipped_slot, acquired_at, updated_at)
       VALUES (?, ?, ?, ?, NULL, ?, ?)`,
    )
    .run(characterId, String(itemId), quantity, slot, now, now);
  return Number(result.lastInsertRowid);
}

async function runRealBrowserFlow({ screenshotDirectory }) {
  const startedAt = new Date().toISOString();
  const runId = Date.now().toString().slice(-8);
  const account = {
    username: `w052i_${runId}`,
    displayName: 'W052背包验收者',
    password: 'W052-Inventory-2026!',
  };
  const characterName = `W52I${runId.slice(-4)}`;
  const serverErrors = [];
  const fixtureContracts = assertInventoryFixtureContracts();
  const app = createApplication({
    dbPath: ':memory:',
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
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    browser = await chromium.launch({
      executablePath: RF_W052_INVENTORY_CHROME_PATH,
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await context.addInitScript(() => {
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
          this.__rfW052InventorySeq = 1;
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
            if (
              Number.isSafeInteger(frame?.seq)
              && frame.seq >= this.__rfW052InventorySeq
            ) {
              this.__rfW052InventorySeq = frame.seq + 1;
            }
          } catch {}
          return super.send(data);
        }
      }
      window.WebSocket = TrackedWebSocket;
      window.__rfW052Inventory = { sent, received };
    });

    fs.mkdirSync(screenshotDirectory, { recursive: true });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const diagnostics = attachDiagnostics(page);
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      window.__rfW052ToastHistory = [];
      window.__rfW052VisibleToastHistory = [];
      const toast = document.querySelector('#toast');
      if (!toast) return;
      let previous = '';
      let previousVisibleText = '';
      const record = () => {
        const text = toast.textContent?.trim() ?? '';
        const visible = toast.classList.contains('is-visible');
        if (text && text !== previous) {
          previous = text;
          window.__rfW052ToastHistory.push(text);
        }
        if (visible && text && text !== previousVisibleText) {
          previousVisibleText = text;
          window.__rfW052VisibleToastHistory.push(text);
        }
        if (!visible) previousVisibleText = '';
      };
      new MutationObserver(record).observe(toast, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true,
      });
      record();
    });
    await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });

    await page.locator('#registerTab').click();
    await page.locator('#registerUsername').fill(account.username);
    await page.locator('#registerDisplayName').fill(account.displayName);
    await page.locator('#registerPassword').fill(account.password);
    await page.locator('#registerForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
    await page.locator('#logoutButton').click();
    await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });

    await page.locator('#loginTab').click();
    await page.locator('#loginUsername').fill(account.username);
    await page.locator('#loginPassword').fill(account.password);
    await page.locator('#loginForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
    const sessionToken = await page.evaluate(
      (key) => localStorage.getItem(key),
      'gayax-web-session-v1',
    );
    assert.ok(sessionToken, 'UI 登录后应写入会话 token');

    await page.locator('#openCharacterCreate').click();
    await page.locator('#characterCreateView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    await page.locator(
      `#characterRace option[value="${RF_W052_INVENTORY_FIXTURE.raceId}"]`,
    ).waitFor({ state: 'attached', timeout: 15_000 });
    await page.locator('#characterRace').selectOption(
      String(RF_W052_INVENTORY_FIXTURE.raceId),
    );
    await page.waitForFunction((villageId) => (
      document.querySelector('#characterStarterVillage')?.value === villageId
    ), RF_W052_INVENTORY_FIXTURE.starterVillageId, { timeout: 10_000 });
    await page.locator('#characterClass').selectOption(
      String(RF_W052_INVENTORY_FIXTURE.classId),
    );
    await page.locator('#characterGender').selectOption(
      String(RF_W052_INVENTORY_FIXTURE.genderId),
    );
    await page.locator('#characterName').fill(characterName);
    await page.waitForFunction(() => (
      document.querySelector('#characterForm button[type="submit"]')?.disabled === false
    ), undefined, { timeout: 90_000 });
    await page.locator('#characterForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
    await page.locator('#characterCreateView').waitFor({
      state: 'hidden',
      timeout: 20_000,
    });
    const characterCard = page.locator('#characterList .character-card').filter({
      hasText: characterName,
    }).first();
    await characterCard.waitFor({ state: 'visible', timeout: 20_000 });
    const characterId = Number(
      await characterCard.getAttribute('data-character-id'),
    );
    assert.ok(Number.isSafeInteger(characterId) && characterId > 0);

    const initialInventory = app.database.getInventory(characterId);
    assert.ok(initialInventory.length > 0, '新建角色应有默认背包');
    const equippedBaseline = initialInventory.find((row) => row.equipped_slot);
    assert.ok(equippedBaseline, '新建角色应有默认已穿戴装备');
    const nextSlot = Math.max(...initialInventory.map((row) => row.slot)) + 1;
    const scrollInventoryId = insertFixtureInventoryRow(app.database, {
      characterId,
      itemId: RF_W052_INVENTORY_FIXTURE.scroll.itemId,
      quantity: RF_W052_INVENTORY_FIXTURE.scroll.quantity,
      slot: nextSlot,
    });
    const resetSkillInventoryId = insertFixtureInventoryRow(app.database, {
      characterId,
      itemId: RF_W052_INVENTORY_FIXTURE.resetSkill.itemId,
      quantity: RF_W052_INVENTORY_FIXTURE.resetSkill.quantity,
      slot: nextSlot + 1,
    });
    const firecrackerInventoryId = insertFixtureInventoryRow(app.database, {
      characterId,
      itemId: RF_W052_INVENTORY_FIXTURE.firecracker.itemId,
      quantity: RF_W052_INVENTORY_FIXTURE.firecracker.quantity,
      slot: nextSlot + 2,
    });
    const unsupportedInventoryId = insertFixtureInventoryRow(app.database, {
      characterId,
      itemId: RF_W052_INVENTORY_FIXTURE.unsupportedConsumable.itemId,
      quantity: 1,
      slot: nextSlot + 3,
    });
    const discardInventoryId = insertFixtureInventoryRow(app.database, {
      characterId,
      itemId: RF_W052_INVENTORY_FIXTURE.discardEquipment.itemId,
      quantity: 1,
      slot: nextSlot + 4,
    });
    const equippedInventoryId = Number(equippedBaseline.id);
    const equippedItemId = Number(equippedBaseline.item_key);
    app.database.db.prepare(
      `UPDATE characters
       SET level = ?, xp = ?, gold = ?, skill_points = ?, skill_xp = ?,
           learned_skills_json = ?
       WHERE id = ?`,
    ).run(
      RF_W052_INVENTORY_FIXTURE.resetSkill.level,
      RF_W052_INVENTORY_FIXTURE.resetSkill.xp,
      RF_W052_INVENTORY_FIXTURE.resetSkill.gold,
      RF_W052_INVENTORY_FIXTURE.resetSkill.skillPoints,
      RF_W052_INVENTORY_FIXTURE.resetSkill.skillXp,
      JSON.stringify(RF_W052_INVENTORY_FIXTURE.resetSkill.learnedSkills),
      characterId,
    );

    await characterCard.locator('.enter-button').click();
    await waitForWorldReady(page);
    let connection = await waitForConnection(app, characterId, characterName);
    assert.equal(
      String(connection.runtime.world?.id ?? connection.character.worldId),
      RF_W052_INVENTORY_FIXTURE.sourceWorldId,
      '角色应从日出之国新手村 Zone 399 入世',
    );
    assert.equal(connection.entity.learnedSkills.length, 2);
    assert.deepEqual(
      connection.entity.learnedSkills
        .map((entry) => Number(entry.skillId))
        .sort((left, right) => left - right),
      RF_W052_INVENTORY_FIXTURE.resetSkill.learnedSkills
        .map((entry) => entry.skillId),
    );
    const resetPreservedBefore = {
      level: connection.entity.level,
      exp: connection.entity.xp,
      hp: connection.entity.hp,
      mp: connection.entity.mp,
      sp: connection.entity.sp,
      gold: connection.entity.gold,
      skillPoints: connection.entity.skillPoints,
      skillXp: connection.entity.skillXp,
    };
    assert.equal(resetPreservedBefore.level, 100);
    assert.equal(resetPreservedBefore.gold, 1_000_000);
    assert.equal(resetPreservedBefore.skillPoints, 37);
    assert.equal(resetPreservedBefore.skillXp, 4_321);

    let skillsUi = await openSkillsDrawer(page);
    assert.equal(skillsUi.skillPoints, '37 技能点');
    assert.equal(skillsUi.learnedRows.length, 2);
    assert.match(skillsUi.experience.character ?? '', /123456/u);
    assert.match(skillsUi.experience.skill ?? '', /4321/u);
    await closeSkillsDrawer(page);

    let inventoryUi = await openInventory(page);
    assert.equal(inventoryUi.drawer.visible, true);
    const initialScrollTile = inventoryUi.tiles.find(
      (tile) => tile.inventoryItemId === scrollInventoryId,
    );
    assert.ok(initialScrollTile, '卷轴应显示在背包中');
    assert.equal(
      initialScrollTile.quantityBadge,
      `×${RF_W052_INVENTORY_FIXTURE.scroll.quantity}`,
    );
    assert.ok(
      inventoryUi.tiles.some((tile) => (
        tile.inventoryItemId === resetSkillInventoryId
      )),
      '重置技能卷轴应显示在背包中',
    );
    const initialFirecrackerTile = inventoryUi.tiles.find(
      (tile) => tile.inventoryItemId === firecrackerInventoryId,
    );
    assert.ok(initialFirecrackerTile, '未闭环鞭炮应显示在背包中');

    let cardUi = await openInventoryCard(page, firecrackerInventoryId);
    assert.equal(cardUi.card.title, fixtureContracts.firecracker.name);
    const firecrackerActions = cardUi.card.actions.map((action) => action.kind);
    assert.equal(firecrackerActions.includes('use'), false);
    assert.equal(firecrackerActions.includes('discard'), true);
    assert.equal(
      statusValue(cardUi.card, '可用性'),
      '当前不可使用',
      '未闭环鞭炮 Card 应展示玩家可读的可用性状态',
    );
    assert.equal(
      cardHasUnavailableReason(cardUi.card),
      true,
      '未闭环鞭炮 Card 应说明使用效果暂未开放但仍可丢弃',
    );
    assertPlayerReadableCardNotes(cardUi.card, '未闭环鞭炮 Card');
    const firecrackerDiscardAction = cardUi.card.actions.find(
      (action) => action.kind === 'discard',
    );
    assert.ok(firecrackerDiscardAction, '未闭环鞭炮仍应提供丢弃入口');
    assert.equal(firecrackerDiscardAction.disabled, false);
    assert.equal(firecrackerDiscardAction.label, '丢弃 1 件');
    const firecrackerCardSnapshot = cardUxSnapshot(cardUi.card);
    const firecrackerCardScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '01-firecracker-fail-closed-card.png',
    );
    await closeOpenItemCard(page);

    cardUi = await openInventoryCard(page, unsupportedInventoryId);
    const unsupportedTitle = cardUi.card.title;
    assert.equal(unsupportedTitle, fixtureContracts.unsupported.name);
    const unsupportedActions = cardUi.card.actions.map((action) => action.kind);
    assert.equal(unsupportedActions.includes('use'), false);
    assert.equal(unsupportedActions.includes('discard'), true);
    assert.equal(
      statusValue(cardUi.card, '可用性'),
      '当前不可使用',
      '未支持消耗品 Card 应展示玩家可读的可用性状态',
    );
    assert.equal(
      cardHasUnavailableReason(cardUi.card),
      true,
      '未支持消耗品 Card 应说明使用效果暂未开放但仍可丢弃',
    );
    assertPlayerReadableCardNotes(cardUi.card, '未支持消耗品 Card');
    const unsupportedDiscardAction = cardUi.card.actions.find(
      (action) => action.kind === 'discard',
    );
    assert.ok(unsupportedDiscardAction, '未支持消耗品仍应提供丢弃入口');
    assert.equal(unsupportedDiscardAction.disabled, false);
    assert.equal(unsupportedDiscardAction.label, '丢弃 1 件');
    const unsupportedCardSnapshot = cardUxSnapshot(cardUi.card);
    const unsupportedScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '02-unsupported-consumable-card.png',
    );
    await closeOpenItemCard(page);

    cardUi = await openInventoryCard(page, resetSkillInventoryId);
    assert.equal(cardUi.card.context, 'inventory');
    assert.equal(cardUi.card.title, fixtureContracts.resetSkill.name);
    assert.equal(statusValue(cardUi.card, '数量'), '1');
    const resetUseAction = cardUi.card.actions.find(
      (action) => action.kind === 'use',
    );
    assert.equal(resetUseAction?.disabled, false, 'E170 重置技能卷轴应可使用');
    assert.ok(cardUi.card.actions.some((action) => (
      action.kind === 'discard' && action.disabled === false
    )), '重置技能卷轴应可丢弃');
    const resetSkillCardScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '03-reset-skill-card.png',
    );
    const logBeforeReset = await readSocketLog(page);
    const resetSentBefore = logBeforeReset.sent.length;
    const resetReceivedBefore = logBeforeReset.received.length;
    await page.locator(
      '#itemCardPopover .item-card-action[data-item-card-action="use"]',
    ).click();
    const resetUseSent = await waitForProtocolFrame(page, {
      direction: 'sent',
      since: resetSentBefore,
      type: 'inventory.use',
      payloadMatch: {
        inventoryItemId: resetSkillInventoryId,
        expectedQuantity: RF_W052_INVENTORY_FIXTURE.resetSkill.quantity,
      },
    });
    const resetUseStarted = await waitForProtocolFrame(page, {
      direction: 'received',
      since: resetReceivedBefore,
      type: 'inventory.use.started',
      payloadMatch: {
        inventoryItemId: resetSkillInventoryId,
        itemId: RF_W052_INVENTORY_FIXTURE.resetSkill.itemId,
        artId: RF_W052_INVENTORY_FIXTURE.resetSkill.artId,
        effectKind: 'reset-skill-scroll',
      },
    });
    assert.equal(
      resetUseStarted.frame.payload.castingTimeMs,
      RF_W052_INVENTORY_FIXTURE.resetSkill.castingTimeMs,
    );
    await page.waitForFunction(() => {
      const sources = [
        document.querySelector('#toast')?.textContent ?? '',
        ...(window.__rfW052ToastHistory ?? []),
        ...(window.__rfW052VisibleToastHistory ?? []),
      ];
      return sources.some((text) => (
        text.includes('开始施放') && text.includes('3.0 秒')
      ));
    }, undefined, { timeout: 10_000 });
    const resetToastHistory = await page.evaluate(
      () => window.__rfW052ToastHistory ?? [],
    );
    assert.ok(
      resetToastHistory.some((text) => (
        text.includes('开始施放') && text.includes('3.0 秒')
      )),
      '浏览器必须观察到重置技能卷轴 3.0 秒施放提示',
    );
    const resetSkill = await waitForProtocolFrame(page, {
      direction: 'received',
      since: resetReceivedBefore,
      type: 'skill.reset',
      payloadMatch: {
        itemId: RF_W052_INVENTORY_FIXTURE.resetSkill.itemId,
        artId: RF_W052_INVENTORY_FIXTURE.resetSkill.artId,
        effectId: RF_W052_INVENTORY_FIXTURE.resetSkill.effectId,
      },
      timeout: 25_000,
    });
    const resetCompleted = await waitForProtocolFrame(page, {
      direction: 'received',
      since: resetReceivedBefore,
      type: 'item.cast.completed',
      payloadMatch: {
        inventoryItemId: resetSkillInventoryId,
        itemId: RF_W052_INVENTORY_FIXTURE.resetSkill.itemId,
        artId: RF_W052_INVENTORY_FIXTURE.resetSkill.artId,
        effectKind: 'reset-skill-scroll',
        effectId: RF_W052_INVENTORY_FIXTURE.resetSkill.effectId,
        consumed: true,
      },
      timeout: 25_000,
    });
    const resetInventoryUpdated = await waitForProtocolFrame(page, {
      direction: 'received',
      since: resetReceivedBefore,
      type: 'inventory.updated',
      timeout: 25_000,
    });
    const resetPreservedExpected = {
      level: resetPreservedBefore.level,
      exp: resetPreservedBefore.exp,
      hp: resetPreservedBefore.hp,
      mp: resetPreservedBefore.mp,
      sp: resetPreservedBefore.sp,
      gold: resetPreservedBefore.gold,
    };
    assert.deepEqual(
      resetSkill.frame.payload.learnedSkills,
      [],
    );
    assert.equal(
      resetSkill.frame.payload.skillPoints,
      resetPreservedBefore.skillPoints,
    );
    assert.deepEqual(
      resetSkill.frame.payload.preserved,
      resetPreservedExpected,
    );
    assert.deepEqual(
      resetCompleted.frame.payload.learnedSkillsAfter,
      [],
    );
    assert.equal(
      resetCompleted.frame.payload.skillPoints,
      resetPreservedBefore.skillPoints,
    );
    assert.deepEqual(
      resetCompleted.frame.payload.preserved,
      resetPreservedExpected,
    );
    assert.equal(
      resetCompleted.frame.payload.castingTimeMs,
      RF_W052_INVENTORY_FIXTURE.resetSkill.castingTimeMs,
    );
    assert.equal(
      resetInventoryUpdated.frame.payload.items?.some((entry) => (
        Number(entry.id) === resetSkillInventoryId
      )),
      false,
    );
    await page.waitForFunction(({ start }) => {
      const entries = (window.__rfW052Inventory?.received ?? []).slice(start);
      return entries.some((entry) => (
        entry.frame?.type === 'player.updated'
        && Array.isArray(entry.frame?.payload?.player?.learnedSkills)
        && entry.frame.payload.player.learnedSkills.length === 0
        && Number(entry.frame?.payload?.player?.gold) === 1_000_000
      ));
    }, { start: resetReceivedBefore }, { timeout: 25_000 });
    const resetLogAfter = await readSocketLog(page);
    const resetPlayerUpdated = resetLogAfter.received
      .slice(resetReceivedBefore)
      .find((entry) => (
        entry.frame?.type === 'player.updated'
        && Array.isArray(entry.frame?.payload?.player?.learnedSkills)
        && entry.frame.payload.player.learnedSkills.length === 0
        && Number(entry.frame?.payload?.player?.gold) === 1_000_000
      ));
    assert.ok(resetPlayerUpdated, '重置技能后应收到 player.updated');
    assert.deepEqual(connection.entity.learnedSkills, []);
    assert.equal(
      connection.entity.skillPoints,
      resetPreservedBefore.skillPoints,
    );
    assert.equal(connection.entity.level, resetPreservedBefore.level);
    assert.equal(connection.entity.xp, resetPreservedBefore.exp);
    assert.equal(connection.entity.hp, resetPreservedBefore.hp);
    assert.equal(connection.entity.mp, resetPreservedBefore.mp);
    assert.equal(connection.entity.sp, resetPreservedBefore.sp);
    assert.equal(connection.entity.gold, resetPreservedBefore.gold);
    assert.equal(connection.entity.skillXp, resetPreservedBefore.skillXp);
    assert.equal(
      app.database
        .getInventory(characterId)
        .some((row) => Number(row.id) === resetSkillInventoryId),
      false,
    );
    const savedAfterReset = app.database.getCharacter(characterId);
    assert.deepEqual(savedAfterReset.learnedSkills, []);
    assert.equal(savedAfterReset.skillPoints, resetPreservedBefore.skillPoints);
    assert.equal(savedAfterReset.level, resetPreservedBefore.level);
    assert.equal(savedAfterReset.xp, resetPreservedBefore.exp);
    assert.equal(savedAfterReset.hp, resetPreservedBefore.hp);
    assert.equal(savedAfterReset.mp, resetPreservedBefore.mp);
    assert.equal(savedAfterReset.sp, resetPreservedBefore.sp);
    assert.equal(savedAfterReset.gold, resetPreservedBefore.gold);
    assert.equal(savedAfterReset.skillXp, resetPreservedBefore.skillXp);
    await page.waitForFunction(() => {
      const text = document.querySelector('#chatMessages')?.innerText ?? '';
      return text.includes('技能等级已重置');
    }, undefined, { timeout: 10_000 });
    const resetCompletionToastHistory = await page.evaluate(
      () => window.__rfW052ToastHistory ?? [],
    );
    assert.ok(
      resetCompletionToastHistory.some((text) => (
        text.includes('技能等级已重置')
      )),
      '浏览器必须观察到重置技能完成提示',
    );
    skillsUi = await openSkillsDrawer(page);
    assert.equal(skillsUi.learnedRows.length, 0);
    assert.equal(skillsUi.skillPoints, '37 技能点');
    assert.match(skillsUi.experience.character ?? '', /123456/u);
    assert.match(skillsUi.experience.skill ?? '', /4321/u);
    const resetAppliedSkillsScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '04-reset-skill-applied-skills.png',
    );
    await closeSkillsDrawer(page);
    await closeOpenItemCard(page);
    await closeInventory(page);
    inventoryUi = await openInventory(page);
    await page.waitForFunction((id) => (
      !document.querySelector(
        `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${id}"]`,
      )
    ), resetSkillInventoryId, { timeout: 15_000 });

    cardUi = await openInventoryCard(page, scrollInventoryId);
    assert.equal(cardUi.card.context, 'inventory');
    assert.equal(cardUi.card.title, fixtureContracts.scroll.name);
    assert.ok(cardUi.card.actions.some((action) => (
      action.kind === 'use' && action.disabled === false
    )), '受支持卷轴应显示可用“使用”动作');
    assert.ok(cardUi.card.actions.some((action) => (
      action.kind === 'discard' && action.disabled === false
    )), '未穿戴卷轴应显示“丢弃 1 件”');
    const scrollCardScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '05-supported-scroll-card.png',
    );

    const logBeforeUse = await readSocketLog(page);
    const useSentBefore = logBeforeUse.sent.length;
    const useReceivedBefore = logBeforeUse.received.length;
    await page.locator(
      '#itemCardPopover .item-card-action[data-item-card-action="use"]',
    ).click();
    const useSent = await waitForProtocolFrame(page, {
      direction: 'sent',
      since: useSentBefore,
      type: 'inventory.use',
      payloadMatch: {
        inventoryItemId: scrollInventoryId,
        expectedQuantity: RF_W052_INVENTORY_FIXTURE.scroll.quantity,
      },
    });
    const useStarted = await waitForProtocolFrame(page, {
      direction: 'received',
      since: useReceivedBefore,
      type: 'inventory.use.started',
      payloadMatch: {
        inventoryItemId: scrollInventoryId,
        itemId: RF_W052_INVENTORY_FIXTURE.scroll.itemId,
        artId: RF_W052_INVENTORY_FIXTURE.scroll.artId,
      },
    });
    assert.equal(
      useStarted.frame.payload.castingTimeMs,
      RF_W052_INVENTORY_FIXTURE.scroll.castingTimeMs,
    );
    await page.waitForFunction(() => {
      const text = document.querySelector('#toast')?.textContent ?? '';
      return text.includes('开始施放') && text.includes('9.0 秒');
    }, undefined, { timeout: 10_000 });
    const castingUi = await readInventoryUi(page);
    const visibleToastHistory = await page.evaluate(
      () => window.__rfW052VisibleToastHistory ?? [],
    );
    assert.ok(
      visibleToastHistory.some((text) => (
        text.includes('开始施放') && text.includes('9.0 秒')
      )),
      '浏览器必须观察到卷轴 9.0 秒施法提示处于可见状态',
    );
    assert.match(castingUi.toast.text, /开始施放/u);
    assert.match(castingUi.toast.text, /9\.0 秒/u);
    assert.match(castingUi.chat, /开始施放/u);
    assert.ok(castingUi.tiles.some((tile) => (
      tile.inventoryItemId === scrollInventoryId
      && tile.quantityBadge === `×${RF_W052_INVENTORY_FIXTURE.scroll.quantity}`
    )), '施法期间卷轴尚未被扣减');
    const castingCardUi = await openInventoryCard(page, scrollInventoryId);
    const castingUseAction = castingCardUi.card.actions.find(
      (action) => action.kind === 'use',
    );
    assert.equal(castingUseAction?.disabled, true, '施法期间使用动作应锁定');
    const castingScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '06-scroll-casting-locked.png',
    );
    await closeOpenItemCard(page);

    const travelArrived = await waitForProtocolFrame(page, {
      direction: 'received',
      since: useReceivedBefore,
      type: 'travel.arrived',
      timeout: 25_000,
    });
    const castCompleted = await waitForProtocolFrame(page, {
      direction: 'received',
      since: useReceivedBefore,
      type: 'item.cast.completed',
      payloadMatch: {
        inventoryItemId: scrollInventoryId,
        itemId: RF_W052_INVENTORY_FIXTURE.scroll.itemId,
        artId: RF_W052_INVENTORY_FIXTURE.scroll.artId,
        portalId: RF_W052_INVENTORY_FIXTURE.scroll.portalId,
        targetWorldId: RF_W052_INVENTORY_FIXTURE.targetWorldId,
      },
      timeout: 25_000,
    });
    const inventoryUpdated = await waitForProtocolFrame(page, {
      direction: 'received',
      since: useReceivedBefore,
      type: 'inventory.updated',
      timeout: 25_000,
    });
    assert.equal(
      travelArrived.frame.payload.world?.id,
      RF_W052_INVENTORY_FIXTURE.targetWorldId,
    );
    assert.equal(castCompleted.frame.payload.consumed, true);
    assert.equal(
      castCompleted.frame.payload.castingTimeMs,
      RF_W052_INVENTORY_FIXTURE.scroll.castingTimeMs,
    );
    const updatedScroll = inventoryUpdated.frame.payload.items?.find(
      (entry) => Number(entry.id) === scrollInventoryId,
    );
    assert.ok(updatedScroll, '消耗 1 件后堆叠卷轴仍应保留');
    assert.equal(updatedScroll.quantity, 1);
    const arrivalX = Math.round(Number(travelArrived.frame.payload.self?.x));
    const arrivalY = Math.round(Number(travelArrived.frame.payload.self?.y));
    assert.ok(Number.isFinite(arrivalX) && Number.isFinite(arrivalY));
    await waitForWorldReady(page, { x: arrivalX, y: arrivalY });
    await page.locator('#inventoryDrawer').waitFor({
      state: 'hidden',
      timeout: 15_000,
    });
    connection = await waitForConnection(app, characterId, characterName);
    assert.equal(
      String(connection.runtime.world?.id ?? connection.character.worldId),
      RF_W052_INVENTORY_FIXTURE.targetWorldId,
    );
    const persistedScroll = app.database
      .getInventory(characterId)
      .find((row) => Number(row.id) === scrollInventoryId);
    assert.equal(Number(persistedScroll?.quantity), 1);
    const arrivalScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '07-scroll-travel-arrived.png',
    );

    inventoryUi = await openInventory(page);
    const reopenedScrollTile = inventoryUi.tiles.find(
      (tile) => tile.inventoryItemId === scrollInventoryId,
    );
    assert.ok(reopenedScrollTile, '重开背包后剩余 1 件卷轴仍应显示');
    cardUi = await openInventoryCard(page, scrollInventoryId);
    assert.equal(statusValue(cardUi.card, '数量'), '1');
    assert.ok(cardUi.card.actions.some((action) => (
      action.kind === 'use' && action.disabled === false
    )));
    await closeOpenItemCard(page);

    cardUi = await openInventoryCard(page, discardInventoryId);
    assert.equal(cardUi.card.context, 'inventory');
    assert.equal(cardUi.card.title, fixtureContracts.equipment.name);
    const unequippedEquipAction = cardUi.card.actions.find(
      (action) => action.kind === 'equip',
    );
    const unequippedDiscardAction = cardUi.card.actions.find(
      (action) => action.kind === 'discard',
    );
    assert.ok(unequippedEquipAction, '未穿戴装备应提供装备入口');
    assert.equal(unequippedEquipAction.disabled, false);
    assert.ok(unequippedDiscardAction, '未穿戴装备应提供丢弃入口');
    assert.equal(unequippedDiscardAction.disabled, false);
    assert.equal(unequippedDiscardAction.label, '丢弃 1 件');
    assert.equal(
      cardHasEquippedProtectionReason(cardUi.card),
      false,
      '未穿戴装备不应显示已装备保护提示',
    );
    assert.equal(
      cardHasUnavailableReason(cardUi.card),
      false,
      '未穿戴装备不应显示不可使用原因',
    );
    assertPlayerReadableCardNotes(cardUi.card, '未穿戴装备 Card');
    const unequippedCardSnapshot = cardUxSnapshot(cardUi.card);
    const discardScreenshotBefore = await captureScreenshot(
      page,
      screenshotDirectory,
      '08-discard-confirmation-card.png',
    );
    let dialogMessage = null;
    let dialogHandled = false;
    page.once('dialog', async (dialog) => {
      dialogMessage = dialog.message();
      await dialog.accept();
      dialogHandled = true;
    });
    const discardResponsePromise = page.waitForResponse((response) => (
      response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/inventory/discard'
    ), { timeout: 20_000 });
    await page.locator(
      '#itemCardPopover .item-card-action[data-item-card-action="discard"]',
    ).click();
    const discardResponse = await discardResponsePromise;
    assert.equal(discardResponse.status(), 200);
    for (let attempt = 0; attempt < 100 && !dialogHandled; attempt += 1) {
      await delay(20);
    }
    assert.equal(dialogHandled, true, '丢弃前必须弹出确认框');
    assert.match(dialogMessage ?? '', /确定丢弃/u);
    assert.match(dialogMessage ?? '', /永久删除/u);
    const discardBody = await discardResponse.json();
    assert.equal(
      discardBody.items.some((entry) => Number(entry.id) === discardInventoryId),
      false,
    );
    await page.waitForFunction((id) => (
      !document.querySelector(
        `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${id}"]`,
      )
    ), discardInventoryId, { timeout: 15_000 });
    assert.equal(
      app.database
        .getInventory(characterId)
        .some((row) => Number(row.id) === discardInventoryId),
      false,
    );
    await closeOpenItemCard(page);

    await closeInventory(page);
    inventoryUi = await openInventory(page);
    assert.equal(inventoryUi.tiles.some((tile) => (
      tile.inventoryItemId === discardInventoryId
    )), false, '关闭并重开背包后已丢弃装备不应复现');
    assert.ok(inventoryUi.tiles.some((tile) => (
      tile.inventoryItemId === scrollInventoryId
    )));
    const reopenedEquippedTile = inventoryUi.tiles.find((tile) => (
      tile.inventoryItemId === equippedInventoryId
    ));
    assert.ok(reopenedEquippedTile?.equipped, '已穿戴装备应保持装备状态');

    cardUi = await openInventoryCard(page, equippedInventoryId);
    const equippedActions = cardUi.card.actions.map((action) => action.kind);
    assert.equal(cardUi.card.context, 'inventory');
    assert.deepEqual(equippedActions, ['unequip']);
    assert.equal(equippedActions.includes('discard'), false);
    assert.equal(equippedActions.includes('use'), false);
    assert.match(
      statusValue(cardUi.card, '状态') ?? '',
      /^已装备/u,
      '已装备物品 Card 状态应以已装备开头',
    );
    const equippedInventoryAction = cardUi.card.actions.find(
      (action) => action.kind === 'unequip',
    );
    assert.equal(equippedInventoryAction?.disabled, false);
    assert.equal(equippedInventoryAction?.label, '卸下');
    assert.equal(
      cardHasEquippedProtectionReason(cardUi.card),
      true,
      '背包已装备物品 Card 应说明需先卸下才能丢弃或使用',
    );
    assert.equal(cardHasUnavailableReason(cardUi.card), false);
    assertPlayerReadableCardNotes(cardUi.card, '背包已装备物品 Card');
    const equippedInventoryCardSnapshot = cardUxSnapshot(cardUi.card);
    const equippedScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '09-equipped-card-no-direct-discard.png',
    );
    await closeOpenItemCard(page);
    await closeInventory(page);

    await openCharacterDrawer(page);
    cardUi = await openCharacterEquipmentCard(
      page,
      equippedBaseline.equipped_slot,
    );
    const characterEquippedActions = cardUi.card.actions.map(
      (action) => action.kind,
    );
    assert.equal(cardUi.card.context, 'character');
    assert.equal(
      cardUi.card.title,
      getItem(equippedItemId)?.name,
      '角色装备槽 Card 应展示对应已穿戴物品',
    );
    assert.deepEqual(characterEquippedActions, ['unequip']);
    assert.match(
      statusValue(cardUi.card, '状态') ?? '',
      /^已装备/u,
      '角色装备槽 Card 状态应以已装备开头',
    );
    const characterEquippedAction = cardUi.card.actions.find(
      (action) => action.kind === 'unequip',
    );
    assert.equal(characterEquippedAction?.disabled, false);
    assert.equal(characterEquippedAction?.label, '卸下');
    assert.equal(
      cardHasEquippedProtectionReason(cardUi.card),
      true,
      '角色装备槽 Card 应说明需先卸下才能丢弃或使用',
    );
    assert.equal(cardHasUnavailableReason(cardUi.card), false);
    assertPlayerReadableCardNotes(cardUi.card, '角色装备槽 Card');
    const characterEquippedCardSnapshot = cardUxSnapshot(cardUi.card);
    const characterEquippedScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '10-character-equipped-card-protection.png',
    );
    await closeOpenItemCard(page);
    await closeCharacterDrawer(page);

    await page.locator('#menuButton').click();
    await page.locator('#gameMenu').waitFor({
      state: 'visible',
      timeout: 10_000,
    });
    await page.locator('#menuLogout').click();
    await page.locator('#titleView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    await page.locator('#loginTab').click();
    await page.locator('#loginUsername').fill(account.username);
    await page.locator('#loginPassword').fill(account.password);
    await page.locator('#loginForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    const reconnectCharacterCard = page.locator(
      '#characterList .character-card',
    ).filter({
      hasText: characterName,
    }).first();
    await reconnectCharacterCard.waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    await reconnectCharacterCard.locator('.enter-button').click();
    await waitForWorldReady(page, { x: arrivalX, y: arrivalY });
    connection = await waitForConnection(app, characterId, characterName);
    assert.equal(
      String(connection.runtime.world?.id ?? connection.character.worldId),
      RF_W052_INVENTORY_FIXTURE.targetWorldId,
      '重新登录后应回到上次下线的目标 Zone',
    );
    assert.deepEqual(connection.entity.learnedSkills, []);
    assert.equal(connection.entity.skillPoints, 37);
    assert.equal(connection.entity.level, resetPreservedBefore.level);
    assert.equal(connection.entity.xp, resetPreservedBefore.exp);
    assert.equal(connection.entity.hp, resetPreservedBefore.hp);
    assert.equal(connection.entity.mp, resetPreservedBefore.mp);
    assert.equal(connection.entity.sp, resetPreservedBefore.sp);
    assert.equal(connection.entity.gold, resetPreservedBefore.gold);
    assert.equal(connection.entity.skillXp, resetPreservedBefore.skillXp);
    const savedAfterReconnect = app.database.getCharacter(characterId);
    assert.deepEqual(savedAfterReconnect.learnedSkills, []);
    assert.equal(savedAfterReconnect.skillPoints, 37);
    assert.equal(savedAfterReconnect.level, resetPreservedBefore.level);
    assert.equal(savedAfterReconnect.xp, resetPreservedBefore.exp);
    assert.equal(savedAfterReconnect.gold, resetPreservedBefore.gold);
    assert.equal(savedAfterReconnect.skillXp, resetPreservedBefore.skillXp);
    const persistedInventory = app.database.getInventory(characterId);
    const persistedScrollAfterReconnect = persistedInventory.find(
      (row) => Number(row.id) === scrollInventoryId,
    );
    assert.equal(Number(persistedScrollAfterReconnect?.quantity), 1);
    assert.equal(
      persistedInventory.some((row) => (
        Number(row.id) === resetSkillInventoryId
      )),
      false,
    );
    assert.equal(
      persistedInventory.some((row) => (
        Number(row.id) === discardInventoryId
      )),
      false,
    );
    assert.equal(
      persistedInventory.some((row) => (
        Number(row.id) === firecrackerInventoryId
      )),
      true,
    );
    const reconnectedHud = await readPlayerHud(page);
    assert.equal(reconnectedHud.level, 'Lv.100');
    assert.equal(reconnectedHud.skillPoints, '技能 37');
    assert.match(reconnectedHud.xp, /123456/u);
    assert.match(reconnectedHud.skillXp, /^技能 Lv\.\d+/u);
    skillsUi = await openSkillsDrawer(page);
    assert.equal(skillsUi.learnedRows.length, 0);
    assert.equal(skillsUi.skillPoints, '37 技能点');
    assert.match(skillsUi.experience.character ?? '', /123456/u);
    assert.match(skillsUi.experience.skill ?? '', /4321/u);
    const reconnectSkillsScreenshot = await captureScreenshot(
      page,
      screenshotDirectory,
      '11-reconnect-skills-reset.png',
    );
    await closeSkillsDrawer(page);
    inventoryUi = await openInventory(page);
    const reconnectScrollTile = inventoryUi.tiles.find(
      (tile) => tile.inventoryItemId === scrollInventoryId,
    );
    assert.ok(reconnectScrollTile, '重新登录后传送卷轴应保留 1 件');
    const reconnectScrollCard = await openInventoryCard(
      page,
      scrollInventoryId,
    );
    assert.equal(statusValue(reconnectScrollCard.card, '数量'), '1');
    await closeOpenItemCard(page);
    assert.equal(
      inventoryUi.tiles.some((tile) => (
        tile.inventoryItemId === resetSkillInventoryId
        || tile.inventoryItemId === discardInventoryId
      )),
      false,
    );
    assert.equal(
      inventoryUi.tiles.some((tile) => (
        tile.inventoryItemId === firecrackerInventoryId
      )),
      true,
    );
    await closeInventory(page);

    await delay(150);
    assert.deepEqual(diagnostics.consoleErrors, []);
    assert.deepEqual(diagnostics.pageErrors, []);
    assert.deepEqual(diagnostics.requestFailures, []);
    assert.deepEqual(diagnostics.failedResponses, []);
    assert.deepEqual(serverErrors, []);

    const assertions = {
      uiRegisterLoginCreateAndEnter: true,
      firecrackerCardRemainsFailClosedWithoutUseAction: true,
      firecrackerCardExposesReadableUnavailableReasonAndDiscard: true,
      resetSkillCardExposesUse: true,
      resetSkillCastResetsSkillsConsumesItemAndPreservesResources: true,
      resetSkillPlayerUpdateAndUiReflectClearedSkills: true,
      supportedScrollCardExposesUse: true,
      scrollUseShowsCastingStateAndLocksAction: true,
      scrollCastConsumesOneAndTravelsToTargetZone: true,
      reopenedInventoryReflectsScrollQuantityOne: true,
      unsupportedConsumableCardHasNoUseAction: true,
      unsupportedConsumableCardExposesReadableUnavailableReasonAndDiscard: true,
      unequippedEquipmentCardExposesEnabledDiscardWithoutProtectionNote: true,
      unequippedEquipmentDiscardConfirmedAndPersisted: true,
      reopenedInventoryReflectsDiscardAbsence: true,
      equippedInventoryCardExposesUnequipAndNoDirectDiscard: true,
      equippedInventoryCardExposesReadableProtectionNote: true,
      equippedCharacterCardExposesReadableProtectionNote: true,
      reconnectPreservesZoneInventorySkillsAndResources: true,
      diagnosticsClean: true,
    };
    assert.equal(Object.values(assertions).every(Boolean), true);

    const receivedAfterUse = summarizeReceivedFrames(
      useReceivedBefore,
      (await readSocketLog(page)).received,
    );
    return {
      schema: RF_W052_INVENTORY_BROWSER_SCHEMA,
      task: 'RF-W052-inventory-browser',
      generatedAt: RF_W052_INVENTORY_BROWSER_GENERATED_AT,
      startedAt,
      status: RF_W052_INVENTORY_BROWSER_STATUS_PASSED,
      evidenceBoundary: {
        productionSqliteTouched: false,
        isolatedMemoryDatabase: true,
        realUiRegistrationLoginCharacterCreationAndEntry: true,
        realInventoryCardClicksAndConfirmDialog: true,
        realLogoutLoginReconnectVerified: true,
        supportedConsumableScope:
          '40-teleport-scrolls-effect1-19-and-e170-effect109-reset-skill-1984-50261',
        unsupportedConsumableScope:
          'effect0-firecrackers-and-unresolved-effects-fail-closed-without-use',
      },
      browser: {
        engine: 'fresh-headless-chromium',
        executablePath: RF_W052_INVENTORY_CHROME_PATH,
        viewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
        fullGameInventoryFlow: true,
      },
      account: {
        username: account.username,
        characterName,
        characterId,
      },
      fixture: {
        raceId: RF_W052_INVENTORY_FIXTURE.raceId,
        classId: RF_W052_INVENTORY_FIXTURE.classId,
        genderId: RF_W052_INVENTORY_FIXTURE.genderId,
        starterVillageId: RF_W052_INVENTORY_FIXTURE.starterVillageId,
        sourceWorldId: RF_W052_INVENTORY_FIXTURE.sourceWorldId,
        targetWorldId: RF_W052_INVENTORY_FIXTURE.targetWorldId,
        scroll: {
          ...RF_W052_INVENTORY_FIXTURE.scroll,
          name: fixtureContracts.scroll.name,
          inventoryItemId: scrollInventoryId,
        },
        resetSkill: {
          ...RF_W052_INVENTORY_FIXTURE.resetSkill,
          learnedSkills: RF_W052_INVENTORY_FIXTURE.resetSkill.learnedSkills
            .map((entry) => ({ ...entry })),
          name: fixtureContracts.resetSkill.name,
          inventoryItemId: resetSkillInventoryId,
        },
        firecracker: {
          ...RF_W052_INVENTORY_FIXTURE.firecracker,
          name: fixtureContracts.firecracker.name,
          inventoryItemId: firecrackerInventoryId,
        },
        unsupportedConsumable: {
          ...RF_W052_INVENTORY_FIXTURE.unsupportedConsumable,
          name: fixtureContracts.unsupported.name,
          inventoryItemId: unsupportedInventoryId,
        },
        discardEquipment: {
          ...RF_W052_INVENTORY_FIXTURE.discardEquipment,
          name: fixtureContracts.equipment.name,
          inventoryItemId: discardInventoryId,
        },
        equippedBaseline: {
          inventoryItemId: equippedInventoryId,
          itemId: equippedItemId,
          equippedSlot: equippedBaseline.equipped_slot,
        },
      },
      assertions,
      scenarios: {
        passed: Object.keys(assertions).length,
        total: Object.keys(assertions).length,
        firecrackerFailClosed: {
          title: fixtureContracts.firecracker.name,
          actions: firecrackerActions,
          planCode: fixtureContracts.firecrackerPlan.code,
          notes: firecrackerCardSnapshot.notes,
          screenshotPath: firecrackerCardScreenshot,
        },
        supportedScroll: {
          sent: useSent.frame,
          started: useStarted.frame,
          arrived: summarizeTravelArrivedFrame(travelArrived.frame),
          completed: castCompleted.frame,
          updatedScroll: {
            inventoryItemId: updatedScroll.id,
            itemId: updatedScroll.itemId,
            quantity: updatedScroll.quantity,
          },
          receivedMessageTypes: receivedAfterUse,
          castingUi: {
            toast: {
              ...castingUi.toast,
              visible: visibleToastHistory.some((text) => (
                text.includes('开始施放') && text.includes('9.0 秒')
              )),
            },
            drawerVisible: castingUi.drawer.visible,
            useActionDisabled: castingUseAction.disabled,
          },
          coordinates: { x: arrivalX, y: arrivalY },
          screenshotPaths: [
            scrollCardScreenshot,
            castingScreenshot,
            arrivalScreenshot,
          ],
        },
        resetSkill: {
          sent: resetUseSent.frame,
          started: resetUseStarted.frame,
          skillReset: {
            type: resetSkill.frame.type,
            itemId: resetSkill.frame.payload.itemId,
            artId: resetSkill.frame.payload.artId,
            effectId: resetSkill.frame.payload.effectId,
            learnedSkills: resetSkill.frame.payload.learnedSkills,
            skillPoints: resetSkill.frame.payload.skillPoints,
            preserved: resetSkill.frame.payload.preserved,
          },
          completed: resetCompleted.frame,
          playerUpdated: {
            type: resetPlayerUpdated.frame.type,
            learnedSkills: resetPlayerUpdated.frame.payload.player.learnedSkills,
            skillPoints: resetPlayerUpdated.frame.payload.player.skillPoints,
            level: resetPlayerUpdated.frame.payload.player.level,
            xp: resetPlayerUpdated.frame.payload.player.xp,
            gold: resetPlayerUpdated.frame.payload.player.gold,
            skillXp: resetPlayerUpdated.frame.payload.player.skillXp,
          },
          inventoryAfter: {
            consumedInventoryItemId: resetSkillInventoryId,
            stillPresent: false,
          },
          savedAfterReset: {
            learnedSkills: savedAfterReset.learnedSkills,
            skillPoints: savedAfterReset.skillPoints,
            level: savedAfterReset.level,
            xp: savedAfterReset.xp,
            hp: savedAfterReset.hp,
            mp: savedAfterReset.mp,
            sp: savedAfterReset.sp,
            gold: savedAfterReset.gold,
            skillXp: savedAfterReset.skillXp,
          },
          screenshotPaths: [
            resetSkillCardScreenshot,
            resetAppliedSkillsScreenshot,
          ],
        },
        unsupportedConsumable: {
          title: unsupportedTitle,
          actions: unsupportedActions,
          notes: unsupportedCardSnapshot.notes,
          screenshotPath: unsupportedScreenshot,
        },
        discardEquipment: {
          dialogMessage,
          responseStatus: 200,
          apiItemsAfterDiscard: discardBody.items.length,
          discardedStillInApiResponse: discardBody.items.some((entry) => (
            Number(entry.id) === discardInventoryId
          )),
          persistedAfterReopen: false,
          screenshotPath: discardScreenshotBefore,
        },
        equippedBaseline: {
          itemId: equippedItemId,
          equippedSlot: equippedBaseline.equipped_slot,
          actions: equippedActions,
          notes: equippedInventoryCardSnapshot.notes,
          screenshotPath: equippedScreenshot,
        },
        cardUx: {
          firecracker: firecrackerCardSnapshot,
          unsupportedConsumable: unsupportedCardSnapshot,
          unequippedEquipment: unequippedCardSnapshot,
          equippedInventory: equippedInventoryCardSnapshot,
          equippedCharacter: {
            ...characterEquippedCardSnapshot,
            equippedSlot: equippedBaseline.equipped_slot,
            screenshotPath: characterEquippedScreenshot,
          },
        },
        reconnect: {
          worldId: String(
            connection.runtime.world?.id ?? connection.character.worldId,
          ),
          coordinates: { x: arrivalX, y: arrivalY },
          hud: reconnectedHud,
          skillsUi,
          inventory: {
            scrollInventoryItemId: scrollInventoryId,
            scrollQuantity: Number(
              persistedScrollAfterReconnect?.quantity,
            ),
            resetSkillAbsent: true,
            discardedEquipmentAbsent: true,
            firecrackerStillPresent: true,
          },
          screenshotPath: reconnectSkillsScreenshot,
        },
      },
      diagnostics: {
        ...diagnostics,
        serverErrors: [...serverErrors],
        clean: true,
      },
      residualScope: [
        'This witness proves the 40 teleport scrolls plus the E170 effect109 reset-skill scrolls (1984/50261) through the real UI and socket protocol; it does not claim effect0 fireworks or every unresolved inventory effect is usable.',
        'Effect0 fireworks (including 1761) and unresolved consumables intentionally have no Use action until their original Art effect chain is recovered.',
        'No real production account, production SQLite row, or remote server was modified.',
      ],
    };
  } finally {
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
  }
}

export async function runRfW052InventoryBrowserQa(argv = [], {
  stdout = (chunk) => process.stdout.write(chunk),
} = {}) {
  const options = parseRfW052InventoryBrowserCliArgs(argv);
  if (options.help) {
    stdout(`${helpText()}\n`);
    return { exitCode: 0, mode: 'help' };
  }
  if (
    options.outputPath !== defaultOutputPath
    && !options.write
  ) {
    throw new Error('--output requires --write');
  }
  if (
    options.screenshotDirectory !== defaultScreenshotDirectory
    && !options.write
  ) {
    throw new Error('--screenshots requires --write');
  }
  const integration = inspectRfW052InventoryIntegration({
    itemCardSource: fs.readFileSync(itemCardPath, 'utf8'),
    gameAppSource: fs.readFileSync(gameAppPath, 'utf8'),
  });
  if (!integration.integrated) {
    throw new Error(
      `inventory Card integration is incomplete: ${JSON.stringify(integration)}`,
    );
  }
  assertInventoryFixtureContracts();
  const witness = await runRealBrowserFlow({
    screenshotDirectory: options.screenshotDirectory,
  });
  const fullWitness = {
    ...witness,
    integration,
  };
  if (options.write) {
    fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
    const serialized = `${JSON.stringify(fullWitness, null, 2)}\n`;
    assert.ok(
      Buffer.byteLength(serialized, 'utf8') < 1_000_000,
      'browser-witness.json exceeded 1 MB; summarize oversized protocol payloads',
    );
    fs.writeFileSync(
      options.outputPath,
      serialized,
      'utf8',
    );
  }
  stdout(`${JSON.stringify({
    schema: fullWitness.schema,
    status: fullWitness.status,
    assertions: fullWitness.assertions,
    scenarios: {
      passed: fullWitness.scenarios.passed,
      total: fullWitness.scenarios.total,
    },
    integration: fullWitness.integration,
    written: options.write ? options.outputPath : null,
  }, null, 2)}\n`);
  return {
    exitCode: 0,
    mode: options.write ? 'write' : 'verify',
    witness: fullWitness,
  };
}

const invokedDirectly = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(scriptPath);
if (invokedDirectly) {
  runRfW052InventoryBrowserQa(process.argv.slice(2)).then(
    () => {},
    (error) => {
      process.stderr.write(`${error?.stack || error}\n`);
      process.exitCode = 1;
    },
  );
}
