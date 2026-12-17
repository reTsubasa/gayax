import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.join(projectRoot, 'output', 'playwright');
const reportPath = path.join(outputDir, 'ui-icons-report.json');
const screenshots = {
  character: path.join(outputDir, 'ui-icons-character-drawer.png'),
  characterCard: path.join(outputDir, 'ui-icons-character-card.png'),
  inventory: path.join(outputDir, 'ui-icons-inventory-drawer.png'),
  inventoryCard: path.join(outputDir, 'ui-icons-inventory-card.png'),
  mobileInventoryCard: path.join(outputDir, 'ui-icons-mobile-inventory-card.png'),
};
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

fs.mkdirSync(outputDir, { recursive: true });
const app = createApplication({
  dbPath: ':memory:',
  logger: { error() {} },
});
const address = await app.listen(0, '127.0.0.1');
const baseUrl = `http://127.0.0.1:${address.port}`;
let browser;

async function postJson(pathname, body, token = null) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  assert.equal(response.ok, true, `${pathname}: ${JSON.stringify(data)}`);
  return data;
}

async function waitForItemCardVisible(page, expectedName = '') {
  await page.locator('#itemCardPopover').waitFor({
    state: 'visible',
    timeout: 5000,
  });
  await page.waitForFunction((name) => {
    const popover = document.querySelector('#itemCardPopover');
    if (!popover || popover.hidden) return false;
    const title = popover.querySelector('h3')?.textContent?.trim() ?? '';
    if (name && title !== name) return false;
    const opacity = Number.parseFloat(getComputedStyle(popover).opacity || '1');
    return opacity >= 0.99;
  }, expectedName, { timeout: 10_000 });
}

try {
  const username = `icon${Date.now().toString().slice(-9)}`;
  const auth = await postJson('/api/register', {
    username,
    displayName: '图标验收',
    password: 'UiIcons-2026!',
  });
  const created = await postJson('/api/characters', {
    name: '原版图标',
    color: '#65d6c4',
    raceId: 1,
    classId: 1,
    genderId: 1,
  }, auth.token);
  assert.ok(created.character?.id);

  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript((token) => {
    localStorage.setItem('gayax-web-session-v1', token);
  }, auth.token);
  const page = await context.newPage();
  const errors = [];
  const atlasResponses = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => {
    errors.push(`pageerror: ${error.message}`);
  });
  page.on('requestfailed', (request) => {
    errors.push(
      `requestfailed: ${request.url()} ${request.failure()?.errorText || ''}`,
    );
  });
  page.on('response', (response) => {
    if (response.url().includes('/api/ui-icons/')) {
      atlasResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
  });

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  await page.locator('#characterList .character-card .enter-button').click();
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 20_000,
  }).catch(async (error) => {
    const state = await page.evaluate(() => ({
      view: document.body.dataset.view,
      toast: document.querySelector('#toast')?.textContent?.trim() ?? '',
      lobbyHidden: document.querySelector('#lobbyView')?.hidden ?? null,
      gameHidden: document.querySelector('#gameView')?.hidden ?? null,
      loadingHidden: document.querySelector('#gameLoading')?.hidden ?? null,
      errorHidden: document.querySelector('#gameError')?.hidden ?? null,
      errorText: document.querySelector('#gameError')?.textContent?.trim() ?? '',
      stageStatus:
        document.querySelector('#lobbyStageStatus')?.textContent?.trim() ?? '',
      enterDisabled:
        document.querySelector('#characterList .enter-button')?.disabled ?? null,
      enterText:
        document.querySelector('#characterList .enter-button')?.textContent?.trim() ?? '',
    }));
    const diagnosticsPath = path.join(outputDir, 'ui-icons-entry-failure.json');
    fs.writeFileSync(
      diagnosticsPath,
      `${JSON.stringify({ state, errors }, null, 2)}\n`,
    );
    await page.screenshot({
      path: path.join(outputDir, 'ui-icons-entry-failure.png'),
      fullPage: true,
    }).catch(() => {});
    console.error(JSON.stringify({ diagnosticsPath, state, errors }, null, 2));
    throw error;
  });
  await page.locator('#gameLoading').waitFor({
    state: 'hidden',
    timeout: 90_000,
  });

  await page.locator('[data-drawer="character"]').click();
  await page.locator('.character-equipment-section').waitFor({
    timeout: 15_000,
  });
  await page.waitForFunction(() => (
    document.querySelectorAll('.paperdoll-grid .equipment-slot-card.item-card-tile .game-icon.is-original')
      .length >= 6
  ), null, { timeout: 15_000 });
  await page.waitForFunction(() => (
    document.querySelector('.equipment-slot-card .game-icon.is-original')
      ?.style.backgroundImage.includes('/api/ui-icons/atlases/')
  ), null, { timeout: 10_000 });
  await page.waitForTimeout(700);
  await page.screenshot({
    path: screenshots.character,
    fullPage: true,
  });
  const character = await page.evaluate(() => ({
    paperdoll: {
      totalSlots: document.querySelectorAll(
        '.paperdoll-grid [data-paperdoll-slot]',
      ).length,
      filledSlots: document.querySelectorAll(
        '.paperdoll-grid .equipment-slot-card',
      ).length,
      emptySlots: document.querySelectorAll(
        '.paperdoll-grid .equipment-slot-empty',
      ).length,
      silhouetteParts: document.querySelectorAll(
        '.paperdoll-silhouette .paperdoll-part',
      ).length,
      axes: document.querySelectorAll('.paperdoll-axis').length,
    },
    equipmentCards: Array.from(
      document.querySelectorAll('.paperdoll-grid .equipment-slot-card'),
      (card) => ({
        slot: card.dataset.equipmentSlot,
        name: card.dataset.itemName,
        inlineName: Boolean(card.querySelector('strong')),
        inlineStats: Boolean(card.querySelector('.item-stats')),
        atlas: card.querySelector('.game-icon')?.dataset.iconAtlas,
        background: card.querySelector('.game-icon')?.style.backgroundImage,
        backgroundPosition:
          card.querySelector('.game-icon')?.style.backgroundPosition,
      }),
    ),
    skillIcons: document.querySelectorAll(
      '.skill-glyph .game-icon.is-original',
    ).length,
    actionIcons: document.querySelectorAll(
      '#actionSlots .slot-glyph .game-icon.is-original',
    ).length,
  }));
  const firstEquipment = page.locator('.equipment-slot-card').first();
  const equipmentName = await firstEquipment.getAttribute('data-item-name');
  await firstEquipment.hover();
  await page.locator('#itemCardPopover').waitFor({
    state: 'visible',
    timeout: 5000,
  });
  const characterCard = await page.evaluate(() => ({
    paperdollFocus:
      document.querySelector('.paperdoll-grid')?.dataset.paperdollFocus ?? '',
    name: document.querySelector('#itemCardPopover h3')?.textContent?.trim() ?? '',
    stats: Array.from(
      document.querySelectorAll('#itemCardPopover .item-card-meta-row'),
      (row) => row.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    ),
    action: document.querySelector('#itemCardPopover [data-item-card-action]')
      ?.textContent?.trim() ?? '',
  }));
  await waitForItemCardVisible(page, equipmentName);
  await page.screenshot({
    path: screenshots.characterCard,
    fullPage: true,
  });
  await page.mouse.move(20, 20);
  await page.locator('#itemCardPopover').waitFor({
    state: 'hidden',
    timeout: 5000,
  });
  await page.locator('[data-drawer="skills"]').click();
  await page.locator('#skillsDrawerBody .skill-glyph').first().waitFor({
    state: 'visible',
    timeout: 10_000,
  });
  await page.waitForFunction(() => (
    document.querySelector('#skillsDrawerBody .skill-glyph .game-icon.is-original')
  ), null, { timeout: 10_000 });
  const characterSkillIcons = await page.locator(
    '#skillsDrawerBody .skill-glyph .game-icon.is-original',
  ).count();
  await page.locator('[data-panel-close="skills"]').click();
  await page.locator('#skillsDrawer').waitFor({
    state: 'hidden',
    timeout: 5000,
  });

  await page.locator('[data-drawer="inventory"]').click();
  await page.locator('.inventory-item .game-icon.is-original').first().waitFor({
    state: 'attached',
    timeout: 15_000,
  });
  await page.waitForTimeout(700);
  await page.screenshot({
    path: screenshots.inventory,
    fullPage: true,
  });
  const inventory = await page.evaluate(() => Array.from(
    document.querySelectorAll('.inventory-item'),
    (card) => ({
      name: card.dataset.itemName,
      inlineName: Boolean(card.querySelector('strong')),
      inlineStats: Boolean(card.querySelector('.item-stats')),
      atlas: card.querySelector('.game-icon')?.dataset.iconAtlas,
      backgroundPosition:
        card.querySelector('.game-icon')?.style.backgroundPosition,
      background: card.querySelector('.game-icon')?.style.backgroundImage,
    }),
  ));
  const firstInventory = page.locator('.inventory-item').first();
  await firstInventory.click();
  await page.locator('#itemCardPopover').waitFor({
    state: 'visible',
    timeout: 5000,
  });
  const inventoryBagCard = await page.evaluate(() => ({
    context: document.querySelector('#itemCardPopover')?.dataset.itemCardContext,
    name: document.querySelector('#itemCardPopover h3')?.textContent?.trim() ?? '',
    stats: Array.from(
      document.querySelectorAll('#itemCardPopover .item-card-meta-row'),
      (row) => row.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    ),
  }));
  await page.keyboard.press('Escape');
  await page.locator('#itemCardPopover').waitFor({
    state: 'hidden',
    timeout: 5000,
  });
  const equippedInventory = page.locator('.inventory-item.is-equipped').first();
  const inventoryName = await equippedInventory.getAttribute('data-item-name');
  await equippedInventory.click();
  await page.locator('#itemCardPopover').waitFor({
    state: 'visible',
    timeout: 5000,
  });
  const inventoryCard = await page.evaluate(() => ({
    context: document.querySelector('#itemCardPopover')?.dataset.itemCardContext,
    name: document.querySelector('#itemCardPopover h3')?.textContent?.trim() ?? '',
    stats: Array.from(
      document.querySelectorAll('#itemCardPopover .item-card-meta-row'),
      (row) => row.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    ),
    actions: Array.from(
      document.querySelectorAll('#itemCardPopover [data-item-card-action]'),
      (button) => ({
        kind: button.dataset.itemCardAction,
        label: button.textContent?.trim() ?? '',
        disabled: button.disabled,
      }),
    ),
  }));
  await waitForItemCardVisible(page, inventoryName);
  const inventoryCardVisual = await page.evaluate(() => {
    const popover = document.querySelector('#itemCardPopover');
    const rect = popover?.getBoundingClientRect();
    const style = popover ? getComputedStyle(popover) : null;
    return {
      hidden: popover?.hidden ?? null,
      connected: popover?.isConnected ?? false,
      childCount: popover?.childElementCount ?? 0,
      rect: rect
        ? {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
            width: rect.width,
            height: rect.height,
          }
        : null,
      display: style?.display ?? '',
      visibility: style?.visibility ?? '',
      opacity: style?.opacity ?? '',
      zIndex: style?.zIndex ?? '',
      expandedTrigger: document.querySelector(
        '.inventory-item[aria-expanded="true"]',
      )?.dataset.itemName ?? '',
      paperdollFocus:
        document.querySelector('.paperdoll-grid')?.dataset.paperdollFocus ?? '',
    };
  });
  await page.screenshot({
    path: screenshots.inventoryCard,
    fullPage: true,
  });
  await page.keyboard.press('Escape');
  await page.locator('#itemCardPopover').waitFor({
    state: 'hidden',
    timeout: 5000,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.inventory-item.is-equipped').first().click();
  await waitForItemCardVisible(page, inventoryName);
  const mobileCard = await page.evaluate(() => {
    const rect = document.querySelector('#itemCardPopover')?.getBoundingClientRect();
    return {
      name: document.querySelector('#itemCardPopover h3')?.textContent?.trim() ?? '',
      rect: rect
        ? {
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
            width: rect.width,
            height: rect.height,
          }
        : null,
      viewport: { width: window.innerWidth, height: window.innerHeight },
    };
  });
  await page.waitForFunction(() => {
    const popover = document.querySelector('#itemCardPopover');
    return Boolean(
      popover
      && !popover.hidden
      && Number.parseFloat(getComputedStyle(popover).opacity || '1') >= 0.99,
    );
  }, null, { timeout: 10_000 });
  await page.screenshot({
    path: screenshots.mobileInventoryCard,
    fullPage: true,
  });

  assert.equal(character.equipmentCards.length, 6);
  assert.equal(character.paperdoll.totalSlots, 22);
  assert.equal(character.paperdoll.filledSlots, 6);
  assert.equal(character.paperdoll.emptySlots, 16);
  assert.equal(character.paperdoll.silhouetteParts, 5);
  assert.equal(character.paperdoll.axes, 1);
  assert.ok(character.equipmentCards.every((entry) => entry.atlas));
  assert.ok(character.equipmentCards.every((entry) => entry.name));
  assert.ok(character.equipmentCards.every((entry) => !entry.inlineName));
  assert.equal(characterCard.name, equipmentName);
  assert.ok(characterCard.stats.length > 0);
  assert.ok(characterCard.paperdollFocus);
  assert.ok(inventory.length >= 4);
  assert.ok(inventory.every((entry) => entry.atlas));
  assert.ok(inventory.every((entry) => entry.name));
  assert.ok(inventory.every((entry) => !entry.inlineName && !entry.inlineStats));
  assert.equal(inventoryBagCard.context, 'inventory');
  assert.equal(inventoryCard.context, 'inventory');
  assert.equal(inventoryCard.name, inventoryName);
  assert.ok(inventoryCard.stats.length > 0);
  assert.ok(inventoryCard.actions.length > 0);
  assert.equal(inventoryCardVisual.hidden, false);
  assert.ok(inventoryCardVisual.childCount > 0);
  assert.notEqual(inventoryCardVisual.visibility, 'hidden');
  assert.ok(Number(inventoryCardVisual.opacity) >= 0.99);
  assert.ok(inventoryCardVisual.rect);
  assert.ok(inventoryCardVisual.rect.left >= -0.5);
  assert.ok(inventoryCardVisual.rect.top >= -0.5);
  assert.ok(inventoryCardVisual.rect.right <= 1440.5);
  assert.ok(inventoryCardVisual.rect.bottom <= 900.5);
  assert.equal(mobileCard.name, inventoryName);
  assert.ok(mobileCard.rect);
  assert.ok(mobileCard.rect.left >= 0);
  assert.ok(mobileCard.rect.right <= mobileCard.viewport.width + 0.5);
  assert.ok(mobileCard.rect.top >= 0);
  assert.ok(mobileCard.rect.bottom <= mobileCard.viewport.height + 0.5);
  assert.ok(characterSkillIcons >= 1);
  assert.ok(character.actionIcons >= 1);
  assert.ok(atlasResponses.some((entry) => (
    entry.url.includes('/api/ui-icons/manifest') && entry.status === 200
  )));
  assert.ok(atlasResponses.some((entry) => (
    entry.url.includes('/api/ui-icons/atlases/') && entry.status === 200
  )));
  assert.deepEqual(errors, []);

  const report = {
    ok: true,
    baseUrl,
    username,
    character,
    characterCard,
    inventory,
    inventoryCard,
    inventoryCardVisual,
    mobileCard,
    atlasResponses,
    errors,
    screenshots,
  };
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({
    ok: report.ok,
    report: reportPath,
    screenshots,
    equipmentCards: character.equipmentCards.length,
    inventoryItems: inventory.length,
    characterCard: characterCard.name,
    inventoryCard: inventoryCard.name,
    atlasResponseCount: atlasResponses.length,
  }, null, 2));
} finally {
  await browser?.close();
  await app.close();
}
