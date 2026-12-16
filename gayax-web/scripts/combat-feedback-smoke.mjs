import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { isMobHostile } from '../src/gameplay-engine.js';
import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.join(projectRoot, 'output', 'playwright');
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const suffix = Date.now().toString().slice(-8);
const account = {
  username: `combatfx${suffix}`,
  displayName: `战斗表现${suffix.slice(-3)}`,
  password: 'CombatFX-2026!',
};
const characterName = `反馈验收${suffix.slice(-3)}`;
const serverErrors = [];
const diagnostics = {
  consoleErrors: [],
  pageErrors: [],
  requestFailures: [],
  failedResponses: [],
};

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
const address = await app.listen(0, '127.0.0.1');
const baseUrl = `http://127.0.0.1:${address.port}`;

async function api(endpoint, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(`${method} ${endpoint}: ${response.status} ${data.error?.code}`);
  }
  return data;
}

let browser = null;
let report = null;

try {
  const registration = await api('/api/register', {
    method: 'POST',
    body: account,
  });
  const token = registration.token;
  const created = await api('/api/characters', {
    method: 'POST',
    token,
    body: {
      name: characterName,
      color: '#65d6c4',
      raceId: 3,
      classId: 6,
      genderId: 2,
      statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
      starterVillageId: 'gerania-图本萨',
    },
  });
  const character = created.character;
  const initial = app.database.getCharacter(character.id);
  app.database.saveCharacterRuntime(character.id, {
    worldId: initial.worldId,
    x: initial.x,
    y: initial.y,
    hp: Math.max(600, initial.hp),
    maxHp: Math.max(600, initial.maxHp),
    mp: Math.max(300, initial.mp),
    maxMp: Math.max(300, initial.maxMp),
    sp: initial.sp,
    maxSp: initial.maxSp,
    level: 20,
    xp: initial.xp,
    gold: initial.gold,
    skillPoints: 0,
    learnedSkills: [
      { skillId: 19, level: 1 },
      { skillId: 20, level: 1 },
      { skillId: 26, level: 1 },
    ],
  });

  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--use-angle=d3d11'],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
  }, token);
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => diagnostics.pageErrors.push(error.message));
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText ?? ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
  });

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  const card = page.locator('#characterList .character-card').filter({
    hasText: characterName,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 20_000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 60_000 });
  await page.waitForFunction(() => {
    const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
    if (!raw) return false;
    const assets = JSON.parse(raw);
    return assets.render?.real >= 1 && assets.render?.loading === 0;
  }, null, { timeout: 60_000 });

  let connection = null;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    connection = Array.from(app.hub.connections).find((entry) => (
      entry.state === 'active'
      && entry.entity?.name === characterName
    ));
    if (connection) break;
    await delay(100);
  }
  assert.ok(connection, '浏览器未建立真实在线连接');
  const mobRuntime = app.hub.ensureMobRuntime(connection.runtime);
  const target = mobRuntime.entities
    .filter((mob) => (
      Number(mob.hp) > 0
      && isMobHostile({ raceId: 3, classId: 6, genderId: 2 }, mob.mobId)
    ))
    .sort((left, right) => {
      const leftDistance = Math.hypot(
        Number(left.x) - connection.entity.x,
        Number(left.y) - connection.entity.y,
      );
      const rightDistance = Math.hypot(
        Number(right.x) - connection.entity.x,
        Number(right.y) - connection.entity.y,
      );
      return leftDistance - rightDistance || left.id.localeCompare(right.id);
    })[0];
  assert.ok(target, '新手村附近没有可用于验收的敌对 Mob');
  const initialTarget = {
    id: target.id,
    name: target.name,
    level: target.level,
    x: target.x,
    y: target.y,
    hp: target.hp,
    maxHp: target.maxHp,
  };
  target.hp = Math.max(5000, Number(target.maxHp) || 0);
  target.maxHp = target.hp;
  connection.entity.learnedSkills = [
    { skillId: 19, level: 1 },
    { skillId: 20, level: 1 },
    { skillId: 26, level: 1 },
  ];
  connection.entity.mp = connection.entity.maxMp;

  const waitForTargetPlate = async () => {
    try {
      await page.locator(`#nameplateLayer .nameplate[data-actor-id="${target.id}"]`)
        .filter({ visible: true })
        .waitFor({ state: 'visible', timeout: 10_000 });
      return true;
    } catch {
      return false;
    }
  };

  const placePlayerNearTarget = async (offsetY) => {
    const x = Number(target.x);
    const y = Number(target.y) + offsetY;
    connection.entity.x = x;
    connection.entity.y = y;
    connection.entity.dirX = 0;
    connection.entity.dirY = 0;
    connection.dirX = 0;
    connection.dirY = 0;
    connection.character.x = x;
    connection.character.y = y;
    app.hub.broadcastSnapshot(connection.runtime);
    return waitForTargetPlate();
  };

  const targetVisible = await placePlayerNearTarget(-6)
    || await placePlayerNearTarget(6);
  assert.equal(targetVisible, true, '敌对 Mob 未投影到可战斗视野');
  await delay(700);
  await page.waitForFunction(() => {
    const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
    const assets = raw ? JSON.parse(raw) : null;
    return assets?.render?.real >= 2 && assets.render.loading === 0;
  }, null, { timeout: 30_000 });

  const approachStartY = Number(target.y) + 180;
  connection.entity.x = Number(target.x);
  connection.entity.y = approachStartY;
  connection.entity.dirX = 0;
  connection.entity.dirY = 0;
  connection.dirX = 0;
  connection.dirY = 0;
  connection.character.x = Number(target.x);
  connection.character.y = approachStartY;
  app.hub.broadcastSnapshot(connection.runtime);
  const farTargetVisible = await waitForTargetPlate();
  assert.equal(farTargetVisible, true, '远距目标名牌未投影到视野');
  await page.locator(
    `#nameplateLayer .nameplate[data-actor-id="${target.id}"]`,
  ).click();
  await page.locator('#targetPanel').waitFor({ state: 'visible' });
  const startPosition = {
    x: Number(connection.entity.x),
    y: Number(connection.entity.y),
  };
  const hpBeforeUiAttack = Number(target.hp);
  await page.locator('#targetAttack').click();
  await page.waitForFunction((targetId) => {
    const movement = document.querySelector('#gameCanvas')?.__gayaxMovementState;
    const landed = Array.from(
      document.querySelectorAll(
        '#combatFxLayer [data-combat-slot="float"][data-active="true"]',
      ),
    ).some((element) => element.dataset.actorId === targetId);
    return Boolean(movement?.autoApproach === targetId || landed);
  }, target.id, { timeout: 2500 });
  const approachSnapshot = await page.evaluate(() => {
    const movement = document.querySelector('#gameCanvas')?.__gayaxMovementState;
    return movement
      ? {
        autoApproach: movement.autoApproach,
        predictedX: movement.predictedX,
        predictedY: movement.predictedY,
        authoritativeX: movement.authoritativeX,
        authoritativeY: movement.authoritativeY,
      }
      : null;
  });
  await page.waitForFunction((targetId) => Array.from(
    document.querySelectorAll(
      '#combatFxLayer [data-combat-slot="float"][data-active="true"]',
    ),
  ).some((element) => element.dataset.actorId === targetId), target.id, {
    timeout: 6000,
  });
  const movedDistance = Math.hypot(
    Number(connection.entity.x) - startPosition.x,
    Number(connection.entity.y) - startPosition.y,
  );
  const uiAttack = {
    startPosition,
    endPosition: {
      x: Number(connection.entity.x),
      y: Number(connection.entity.y),
    },
    movedDistance,
    hpBefore: hpBeforeUiAttack,
    hpAfter: Number(target.hp),
    approachSnapshot,
  };
  await page.screenshot({
    path: path.join(outputDir, 'combat-feedback-auto-approach.png'),
  });
  assert.ok(movedDistance > 60, '真实 UI 点击攻击后角色没有自动接近');
  assert.ok(uiAttack.hpAfter < uiAttack.hpBefore, '自动接近后没有造成真实伤害');
  assert.equal(approachSnapshot?.autoApproach ?? null, target.id);
  await page.waitForFunction(() => (
    document.querySelectorAll('#combatFxLayer [data-active="true"]').length === 0
  ), null, { timeout: 4000 });

  connection.entity.lastAttackAt = 0;
  app.hub.handleBasicAttack(connection, { targetId: target.id });
  try {
    await page.waitForFunction((targetId) => {
      return Array.from(
        document.querySelectorAll(
          '#combatFxLayer [data-combat-slot="float"][data-active="true"]',
        ),
      ).some((element) => element.dataset.actorId === targetId);
    }, target.id, { timeout: 3000 });
  } catch (error) {
    const debug = await page.evaluate(() => ({
      slots: Array.from(
        document.querySelectorAll('#combatFxLayer [data-combat-slot]'),
        (element) => ({ ...element.dataset }),
      ).filter((entry) => entry.active === 'true'),
      targetPlates: Array.from(
        document.querySelectorAll('#nameplateLayer .nameplate:not([hidden])'),
        (element) => ({ ...element.dataset }),
      ),
    }));
    console.error(JSON.stringify({
      error: error.message,
      target: {
        id: target.id,
        name: target.name,
        level: target.level,
        initial: initialTarget,
        x: target.x,
        y: target.y,
        hp: target.hp,
        live: mobRuntime.getEntity(target.id),
      },
      self: {
        id: connection.entity.id,
        x: connection.entity.x,
        y: connection.entity.y,
        hp: connection.entity.hp,
        maxHp: connection.entity.maxHp,
        dead: connection.entity.dead,
        respawnAt: connection.entity.respawnAt,
        combatStats: connection.combatStats,
      },
      debug,
    }, null, 2));
    throw error;
  }
  await delay(60);
  const basicResult = await page.evaluate((targetId) => {
    const floats = Array.from(
      document.querySelectorAll('#combatFxLayer [data-combat-slot="float"]'),
    ).filter((element) => (
      element.dataset.active === 'true' && element.dataset.actorId === targetId
    ));
    const vfx = Array.from(
      document.querySelectorAll('#combatFxLayer [data-combat-slot="vfx"]'),
    ).filter((element) => element.dataset.active === 'true');
    return {
      floats: floats.map((element) => ({
        text: element.querySelector('.combat-float-value')?.textContent ?? '',
        badge: element.querySelector('.combat-float-badge')?.textContent ?? '',
        tone: element.dataset.tone,
        actorId: element.dataset.actorId,
        visualSource: element.dataset.visualSource,
      })),
      vfx: vfx.map((element) => ({
        type: element.dataset.vfx,
        tone: element.dataset.tone,
        actorId: element.dataset.actorId,
        visualSource: element.dataset.visualSource,
      })),
    };
  }, target.id);
  await page.screenshot({
    path: path.join(outputDir, 'combat-feedback-basic.png'),
  });
  assert.ok(basicResult.floats.some((entry) => /^-\d+$/.test(entry.text)));
  assert.ok(basicResult.vfx.some((entry) => entry.type === 'slash'));

  await page.waitForFunction(() => (
    document.querySelectorAll('#combatFxLayer [data-active="true"]').length === 0
  ), null, { timeout: 4000 });
  connection.entity.skillCooldowns = {};
  connection.entity.lastAttackAt = 0;
  connection.entity.mp = connection.entity.maxMp;
  app.hub.handleSkill(connection, { skillId: 20, targetId: target.id });
  await page.waitForFunction((targetId) => {
    const projectile = document.querySelector(
      '#combatFxLayer [data-combat-slot="vfx"][data-vfx="projectile"][data-active="true"]',
    );
    const float = Array.from(
      document.querySelectorAll(
        '#combatFxLayer [data-combat-slot="float"][data-active="true"]',
      ),
    ).find((element) => element.dataset.actorId === targetId);
    return Boolean(projectile && float);
  }, target.id, { timeout: 3000 });
  const skillResult = await page.evaluate((targetId) => {
    const floats = Array.from(
      document.querySelectorAll('#combatFxLayer [data-combat-slot="float"]'),
    ).filter((element) => (
      element.dataset.active === 'true' && element.dataset.actorId === targetId
    ));
    const vfx = Array.from(
      document.querySelectorAll('#combatFxLayer [data-combat-slot="vfx"]'),
    ).filter((element) => element.dataset.active === 'true');
    return {
      floats: floats.map((element) => ({
        text: element.querySelector('.combat-float-value')?.textContent ?? '',
        badge: element.querySelector('.combat-float-badge')?.textContent ?? '',
        tone: element.dataset.tone,
        visualSource: element.dataset.visualSource,
      })),
      vfx: vfx.map((element) => ({
        type: element.dataset.vfx,
        skillId: element.dataset.skillId ?? null,
        tone: element.dataset.tone,
        visualSource: element.dataset.visualSource,
        fromX: element.style.getPropertyValue('--fx-from-x'),
        toX: element.style.getPropertyValue('--fx-to-x'),
      })),
    };
  }, target.id);
  await page.screenshot({
    path: path.join(outputDir, 'combat-feedback-skill.png'),
  });
  assert.ok(skillResult.floats.some((entry) => entry.badge === '火控制'));
  assert.ok(skillResult.vfx.some((entry) => (
    entry.type === 'projectile'
    && entry.skillId === '20'
    && entry.tone === 'fire'
    && entry.fromX !== ''
    && entry.toX !== ''
  )));
  assert.ok(skillResult.vfx.some((entry) => entry.type === 'burst'));

  await page.waitForFunction(() => (
    document.querySelectorAll('#combatFxLayer [data-active="true"]').length === 0
  ), null, { timeout: 4000 });
  const recoveredSlots = await page.locator(
    '#combatFxLayer [data-active="true"]',
  ).count();
  assert.equal(recoveredSlots, 0);
  assert.deepEqual(diagnostics.consoleErrors, []);
  assert.deepEqual(diagnostics.pageErrors, []);
  assert.deepEqual(diagnostics.requestFailures, []);
  assert.deepEqual(diagnostics.failedResponses, []);
  assert.deepEqual(serverErrors, []);

  report = {
    status: 'passed',
    account: { username: account.username, characterName },
    target: {
      id: target.id,
      mobId: target.mobId,
      name: target.name,
      level: target.level,
      hpAfterBasic: target.hp,
    },
    uiAttack,
    basic: basicResult,
    skill: skillResult,
    recoveredSlots,
    diagnostics,
    serverErrors,
    artifacts: [
      'combat-feedback-auto-approach.png',
      'combat-feedback-basic.png',
      'combat-feedback-skill.png',
    ],
  };
  fs.writeFileSync(
    path.join(outputDir, 'combat-feedback-browser-report.json'),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser?.close().catch(() => {});
  await app.close().catch(() => {});
}
