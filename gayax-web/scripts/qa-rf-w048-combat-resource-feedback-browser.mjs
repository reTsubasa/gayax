#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { config } from '../src/config.js';
import {
  isMobHostile,
  resolveE99DirectionCheck,
} from '../src/gameplay-engine.js';
import { createApplication } from '../src/server.js';
import { canOccupy } from '../src/worlds.js';
import {
  RF_W048_EVIDENCE,
  RF_W048_SCHEMA,
} from '../public/combat-resource-feedback.js';

export const RF_W048_BROWSER_SCHEMA =
  'gayax-rf-w048-combat-resource-feedback-browser-witness-v2';
export const RF_W048_BROWSER_STATUS_PASSED =
  'real-login-combat-and-handler-witness-passed';
export const RF_W048_BROWSER_GENERATED_AT =
  '2026-12-19T00:00:00.000Z';
export const RF_W048_BROWSER_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W048_BROWSER_SKILL_SUCCESS_ID = 59;
export const RF_W048_BROWSER_RUN_FIXTURE = Object.freeze({
  classId: 2,
  raceId: 3,
  genderId: 2,
  starterVillageId: 'elrunie-兰蒂',
  characterLevel: 12,
  hp: 240,
  maxHp: 240,
  mp: 90,
  maxMp: 120,
  sp: 40,
  maxSp: 45,
  learnedSkills: Object.freeze([
    Object.freeze({ skillId: 59, level: 1 }),
  ]),
  successMpCostOverride: 17,
  failureCastDelayMs: 3000,
  targetHpFloor: 5000,
});

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const gameAppPath = path.join(webRoot, 'public', 'game-app.js');
const defaultOutputPath = path.join(
  webRoot,
  'output',
  'forward-rf-w048-combat-resource-feedback',
  'browser-witness.json',
);

export function parseRfW048BrowserCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new TypeError('argv must be an array');
  const args = argv.filter((entry) => entry !== '--');
  let help = false;
  let requireIntegration = false;
  let write = false;
  let outputPath = defaultOutputPath;
  const seen = new Set();
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (seen.has(arg) && arg !== '--output') {
      throw new Error(`duplicate argument: ${arg}`);
    }
    seen.add(arg);
    if (arg === '--help') {
      help = true;
    } else if (arg === '--require-integration') {
      requireIntegration = true;
    } else if (arg === '--write') {
      write = true;
    } else if (arg === '--output') {
      const next = args[index + 1];
      if (!next || next.startsWith('--')) {
        throw new Error('--output requires a file path');
      }
      outputPath = path.resolve(next);
      index += 1;
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  if (help && (requireIntegration || write || seen.has('--output'))) {
    throw new Error('--help cannot be combined with other arguments');
  }
  return {
    help,
    requireIntegration,
    write,
    outputPath,
  };
}

export function inspectRfW048GameAppIntegration(source) {
  const text = typeof source === 'string' ? source : '';
  const functionStart = text.indexOf('function handleCombatEvent(');
  const functionEnd = text.indexOf('\nfunction handleCombatReward(', functionStart);
  const block = functionStart >= 0 && functionEnd > functionStart
    ? text.slice(functionStart, functionEnd)
    : '';
  const imported = /import\s*\{\s*reduceCombatResourceFeedback\s*\}\s*from\s*['"]\.\/combat-resource-feedback\.js['"]/u.test(text);
  const called = /\breduceCombatResourceFeedback\s*\(/u.test(block);
  const reducerConsumesPayload = /reduceCombatResourceFeedback\s*\(\s*\{[\s\S]*?\}\s*,\s*payload\s*\)/u.test(block);
  const selfResourcesProjected = /const reducedSelf = resourceReduction\.state\.self/u.test(block)
    && /resourceReduction\.applied\[field\]/u.test(block)
    && /['"]sp['"]/u.test(block);
  const legacyInlineMpWriteRemoved = !/(?:payload|event|combatEvent)\.mp(?:After|Before|Cost)\b/u.test(block)
    && !/playerInfo\.mp\s*=\s*payload/u.test(block);
  const preserved = {
    combatFeedbackPlay: /\bcombatFeedback\.play\(feedback\)/u.test(block),
    playerDamageFeedback: /\btriggerPlayerDamageFeedback\s*\(/u.test(block),
    combatMessages: /\bappendCombatMessage\s*\(/u.test(block),
    deathAnimation: /triggerActorAnimation\(\s*actor\s*,\s*['"]death['"]\s*\)/u.test(block),
    pendingCombatClear: /\bstate\.pendingCombat\s*=\s*null\s*;/u.test(block),
    updateHud: /\bupdateHud\(\)\s*;/u.test(block),
  };
  const preservedAll = Object.values(preserved).every(Boolean);
  const selfSpConsumed = (
    imported
    && called
    && reducerConsumesPayload
    && selfResourcesProjected
    && legacyInlineMpWriteRemoved
    && preservedAll
  );
  return {
    imported,
    called,
    reducerConsumesPayload,
    selfResourcesProjected,
    legacyInlineMpWriteRemoved,
    selfSpConsumed,
    preserved,
    preservedAll,
    integrated: selfSpConsumed,
  };
}

function helpText() {
  return [
    'Usage: node scripts/qa-rf-w048-combat-resource-feedback-browser.mjs [options]',
    '',
    'Options:',
    '  --write                Write browser-witness.json to the RF-W048 output directory',
    '  --output <path>        Override the witness output path (requires --write)',
    '  --require-integration  Require complete game-app.js RF-W048 integration',
    '  --help                 Show this help without launching Chromium',
    '',
    'The witness drives UI registration/login/character creation/entry, real combat.skill',
    'success and dispatch-failure frames, and isolated self/peer runtime frames through',
    'the actual browser WebSocket and game-app handleCombatEvent path.',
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

function parseResourceText(text, prefix) {
  const match = String(text ?? '').match(
    new RegExp(`^${prefix}\\s+(-?\\d+)\\s*/\\s*(-?\\d+)$`, 'u'),
  );
  assert.ok(match, `无法解析 ${prefix} 文本: ${JSON.stringify(text)}`);
  return {
    value: Number(match[1]),
    max: Number(match[2]),
  };
}

async function readHudState(page) {
  const raw = await page.evaluate(() => {
    const targetPanel = document.querySelector('#targetPanel');
    const toast = document.querySelector('#toast');
    const skillButtons = [...document.querySelectorAll('#actionSlots .action-slot')]
      .filter((button) => button.dataset.skillId)
      .map((button) => ({
        skillId: Number(button.dataset.skillId),
        disabled: button.disabled,
        cooling: button.classList.contains('is-cooling'),
        unavailable: button.classList.contains('is-unavailable'),
        cooldownText: button.querySelector('.slot-cooldown-text')?.textContent ?? '',
      }));
    return {
      hpText: document.querySelector('#hudHpText')?.textContent?.trim() ?? '',
      mpText: document.querySelector('#hudMpText')?.textContent?.trim() ?? '',
      spText: document.querySelector('#hudSpText')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      target: {
        visible: Boolean(targetPanel && !targetPanel.hidden),
        id: targetPanel?.dataset.targetId ?? null,
        hpText: document.querySelector('#targetHealthText')?.textContent?.trim() ?? '',
        name: document.querySelector('#targetName')?.textContent?.trim() ?? '',
      },
      chat: document.querySelector('#chatMessages')?.innerText ?? '',
      toast: {
        text: toast?.textContent?.trim() ?? '',
        visible: Boolean(toast?.classList.contains('is-visible')),
      },
      activeCombatFx: document.querySelectorAll(
        '#combatFxLayer [data-active="true"]',
      ).length,
      skillButtons,
    };
  });
  return {
    ...raw,
    hp: parseResourceText(raw.hpText, 'HP'),
    mp: parseResourceText(raw.mpText, 'MP'),
    sp: parseResourceText(raw.spText, 'SP'),
    target: {
      ...raw.target,
      hp: raw.target.hpText
        ? parseResourceText(raw.target.hpText, 'HP')
        : null,
    },
  };
}

async function waitForHudResources(page, expected) {
  await page.waitForFunction(({ hp, mp, sp }) => (
    document.querySelector('#hudHpText')?.textContent?.trim() === hp
    && document.querySelector('#hudMpText')?.textContent?.trim() === mp
    && document.querySelector('#hudSpText')?.textContent?.trim() === sp
  ), expected, { timeout: 15_000 });
  return readHudState(page);
}

async function waitForWorldReady(page) {
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
  await page.waitForFunction(() => {
    const loading = document.querySelector('#gameLoading');
    const error = document.querySelector('#gameError');
    return loading?.hidden === true
      && (error?.hidden === true || !error)
      && /^HP\s+\d+\s*\/\s*\d+$/u.test(
        document.querySelector('#hudHpText')?.textContent?.trim() ?? '',
      );
  }, undefined, { timeout: 90_000 });
}

async function readSocketLog(page) {
  return page.evaluate(() => ({
    sent: window.__rfW048?.sent?.map((entry) => ({ ...entry })) ?? [],
    received: window.__rfW048?.received?.map((entry) => ({ ...entry })) ?? [],
  }));
}

async function waitForProtocolFrame(page, {
  direction,
  since,
  type,
  payloadMatch = {},
  timeout = 15_000,
}) {
  const key = direction === 'sent' ? 'sent' : 'received';
  await page.waitForFunction(({
    key: logKey,
    since: start,
    type: expectedType,
    payloadMatch: expectedPayload,
  }) => {
    const entries = window.__rfW048?.[logKey] ?? [];
    return entries.slice(start).some((message) => {
      if (message?.type !== expectedType) return false;
      return Object.entries(expectedPayload).every(([field, expected]) => {
        const actual = message.payload?.[field];
        return String(actual) === String(expected);
      });
    });
  }, {
    key,
    since,
    type,
    payloadMatch,
  }, { timeout });
  const log = await readSocketLog(page);
  const entries = log[key];
  const index = entries.findIndex((message, position) => (
    position >= since
    && message?.type === type
    && Object.entries(payloadMatch).every(([field, expected]) => (
      String(message.payload?.[field]) === String(expected)
    ))
  ));
  assert.ok(index >= 0, `未找到 ${direction} ${type}`);
  return {
    index,
    frame: entries[index],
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

function findPlacementNear(world, target, radius = 24) {
  for (let attempt = 0; attempt < 18; attempt += 1) {
    const angle = (attempt / 18) * Math.PI * 2;
    for (const distance of [radius, radius + 12, radius + 24, radius + 40]) {
      const x = target.x + Math.cos(angle) * distance;
      const y = target.y + Math.sin(angle) * distance;
      if (canOccupy(world, x, y, config.characterRadius)) {
        return { x, y };
      }
    }
  }
  throw new Error(`无法为目标 ${target.id} 找到安全站位`);
}

function placeConnectionNear(app, connection, target) {
  const placement = findPlacementNear(connection.runtime.world, target);
  connection.entity.x = placement.x;
  connection.entity.y = placement.y;
  connection.entity.dirX = 0;
  connection.entity.dirY = 0;
  connection.dirX = 0;
  connection.dirY = 0;
  connection.entity.heading = resolveE99DirectionCheck({
    attacker: { x: placement.x, y: placement.y, heading: 0 },
    target: { x: target.x, y: target.y },
    heading: 0,
    myDir: 1,
  }).rawDirection;
  connection.character.x = placement.x;
  connection.character.y = placement.y;
  app.database.saveCharacterPosition(connection.entity.id, placement.x, placement.y);
  return placement;
}

function nearestHostileTarget(app, connection) {
  const mobRuntime = app.hub.ensureMobRuntime(connection.runtime);
  const entities = Array.from(mobRuntime.entities ?? []);
  const targets = entities
    .filter((mob) => (
      Number(mob.hp) > 0
      && isMobHostile(connection.character, mob.mobId)
    ))
    .sort((left, right) => {
      const leftDistance = Math.hypot(
        Number(left.x) - Number(connection.entity.x),
        Number(left.y) - Number(connection.entity.y),
      );
      const rightDistance = Math.hypot(
        Number(right.x) - Number(connection.entity.x),
        Number(right.y) - Number(connection.entity.y),
      );
      return leftDistance - rightDistance
        || String(left.id).localeCompare(String(right.id));
    });
  assert.ok(targets.length > 0, '当前世界没有可用于验收的敌对目标');
  return { mobRuntime, target: targets[0] };
}

async function selectTargetByKeyboard(page, targetId) {
  await page.evaluate(() => document.activeElement?.blur?.());
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await page.keyboard.press('Tab');
    await delay(40);
    const selected = await page.evaluate(() => {
      const panel = document.querySelector('#targetPanel');
      return {
        id: panel?.dataset.targetId ?? null,
        visible: Boolean(panel && !panel.hidden),
      };
    });
    if (selected.visible && String(selected.id) === String(targetId)) {
      return selected;
    }
  }
  throw new Error(`键盘选敌未能选中目标 ${targetId}`);
}

function expectedHudTexts({ hp, mp, sp }) {
  return {
    hp: `HP ${Math.round(hp.value)} / ${Math.round(hp.max)}`,
    mp: `MP ${Math.round(mp.value)} / ${Math.round(mp.max)}`,
    sp: `SP ${Math.round(sp.value)} / ${Math.round(sp.max)}`,
  };
}

function frameTypes(slice) {
  return slice.map((message) => message?.type ?? 'unknown');
}

function snapshotServerResources(connection) {
  const entity = connection?.entity ?? {};
  return {
    hp: entity.hp,
    maxHp: entity.maxHp,
    mp: entity.mp,
    maxMp: entity.maxMp,
    sp: entity.sp,
    maxSp: entity.maxSp,
  };
}

function summarizeCombatEvent(frame) {
  if (!frame || typeof frame !== 'object') return frame ?? null;
  const hasStructuredPayload = (
    frame.payload !== null
    && typeof frame.payload === 'object'
    && !Array.isArray(frame.payload)
  );
  const payload = hasStructuredPayload ? { ...frame.payload } : frame.payload;
  const omittedPayloadFields = [];
  if (hasStructuredPayload && Object.hasOwn(payload, 'artPlan')) {
    omittedPayloadFields.push('artPlan');
    delete payload.artPlan;
  }
  return {
    ...frame,
    payload,
    ...(omittedPayloadFields.length > 0
      ? { omittedPayloadFields }
      : {}),
  };
}

function assertSelfFrameMatchesHud({
  label,
  event,
  hud,
  serverEntity,
}) {
  assert.equal(hud.hp.value, serverEntity.hp, `${label} HUD HP != server HP`);
  assert.equal(hud.hp.max, serverEntity.maxHp, `${label} HUD maxHP != server maxHP`);
  assert.equal(hud.mp.value, event.payload.mpAfter, `${label} HUD MP != WS mpAfter`);
  assert.equal(hud.mp.max, serverEntity.maxMp, `${label} HUD maxMP != server maxMP`);
  assert.equal(hud.sp.value, event.payload.spAfter, `${label} HUD SP != WS spAfter`);
  assert.equal(hud.sp.max, serverEntity.maxSp, `${label} HUD maxSP != server maxSP`);
}

async function waitForConnection(app, characterId, characterName) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const connection = activeConnection(app, characterId, characterName);
    if (connection) return connection;
    await delay(100);
  }
  throw new Error('浏览器入世后未找到活动 WebSocket 连接');
}

async function leaveWorldForReentry(page, previousConnection) {
  await page.locator('#menuButton').click();
  await page.locator('#gameMenu').waitFor({
    state: 'visible',
    timeout: 10_000,
  });
  await page.locator('#menuLeave').click();
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
  await page.locator('#gameView').waitFor({
    state: 'hidden',
    timeout: 30_000,
  });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (!previousConnection || previousConnection.state !== 'active') return;
    await delay(20);
  }
}

async function runRealBrowserFlow() {
  const startedAt = new Date().toISOString();
  const runId = Date.now().toString().slice(-8);
  const account = {
    username: `w048_${runId}`,
    displayName: 'W048验收者',
    password: 'W048-Browser-2026!',
  };
  const characterName = `W048${runId.slice(-4)}`;
  const serverErrors = [];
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
  let baseUrl = null;
  let browser = null;
  let context = null;
  try {
    const address = await app.listen(0, '127.0.0.1');
    baseUrl = `http://127.0.0.1:${address.port}`;
    browser = await chromium.launch({
      executablePath: RF_W048_BROWSER_CHROME_PATH,
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await context.addInitScript(() => {
      const NativeWebSocket = window.WebSocket;
      const sockets = [];
      const sent = [];
      const received = [];
      class TrackedWebSocket extends NativeWebSocket {
        constructor(url, protocols) {
          if (protocols === undefined) super(url);
          else super(url, protocols);
          this.__rfW048Seq = 1;
          sockets.push(this);
          this.addEventListener('message', (event) => {
            try {
              received.push(JSON.parse(event.data));
              if (received.length > 1000) received.shift();
            } catch {}
          });
        }

        send(data) {
          try {
            const message = JSON.parse(data);
            sent.push(message);
            if (sent.length > 1000) sent.shift();
            if (
              Number.isSafeInteger(message?.seq)
              && message.seq >= this.__rfW048Seq
            ) {
              this.__rfW048Seq = message.seq + 1;
            }
          } catch {}
          return super.send(data);
        }
      }
      window.WebSocket = TrackedWebSocket;
      window.__rfW048 = {
        sockets,
        sent,
        received,
        send(type, payload = {}) {
          const socket = sockets.at(-1);
          if (!socket || socket.readyState !== NativeWebSocket.OPEN) {
            throw new Error('RF-W048 QA WebSocket 尚未就绪');
          }
          const seq = socket.__rfW048Seq;
          socket.__rfW048Seq += 1;
          socket.send(JSON.stringify({
            v: 1,
            type,
            seq,
            payload,
          }));
          return seq;
        },
      };
    });

    const page = await context.newPage();
    const diagnostics = attachDiagnostics(page);
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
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
    await page.locator('#characterRace option[value="3"]').waitFor({
      state: 'attached',
      timeout: 15_000,
    });
    await page.locator('#characterRace').selectOption('3');
    await page.waitForFunction((villageId) => (
      document.querySelector('#characterStarterVillage')?.value === villageId
    ), RF_W048_BROWSER_RUN_FIXTURE.starterVillageId, { timeout: 10_000 });
    await page.locator('#characterClass').selectOption(
      String(RF_W048_BROWSER_RUN_FIXTURE.classId),
    );
    await page.locator('#characterGender').selectOption(
      String(RF_W048_BROWSER_RUN_FIXTURE.genderId),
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
    const card = page.locator('#characterList .character-card').filter({
      hasText: characterName,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 20_000 });
    const characterId = Number(await card.getAttribute('data-character-id'));
    assert.ok(Number.isSafeInteger(characterId) && characterId > 0);

    const createdCharacter = app.database.getCharacter(characterId);
    assert.ok(createdCharacter, '角色已持久化到临时数据库');
    app.database.saveCharacterRuntime(characterId, {
      worldId: createdCharacter.worldId,
      x: createdCharacter.x,
      y: createdCharacter.y,
      hp: RF_W048_BROWSER_RUN_FIXTURE.hp,
      maxHp: RF_W048_BROWSER_RUN_FIXTURE.maxHp,
      mp: RF_W048_BROWSER_RUN_FIXTURE.mp,
      maxMp: RF_W048_BROWSER_RUN_FIXTURE.maxMp,
      sp: RF_W048_BROWSER_RUN_FIXTURE.sp,
      maxSp: RF_W048_BROWSER_RUN_FIXTURE.maxSp,
      level: RF_W048_BROWSER_RUN_FIXTURE.characterLevel,
      xp: createdCharacter.xp,
      gold: createdCharacter.gold,
      skillPoints: 0,
      learnedSkills: RF_W048_BROWSER_RUN_FIXTURE.learnedSkills,
    });

    await card.locator('.enter-button').click();
    await waitForWorldReady(page);
    let connection = await waitForConnection(app, characterId, characterName);
    assert.equal(connection.entity.classId, RF_W048_BROWSER_RUN_FIXTURE.classId);
    assert.equal(connection.entity.hp, RF_W048_BROWSER_RUN_FIXTURE.hp);
    assert.equal(connection.entity.mp, RF_W048_BROWSER_RUN_FIXTURE.mp);
    assert.equal(connection.entity.sp, RF_W048_BROWSER_RUN_FIXTURE.sp);
    assert.ok(
      connection.entity.learnedSkills.some(
        (entry) => Number(entry.skillId) === RF_W048_BROWSER_SKILL_SUCCESS_ID,
      ),
    );

    const originalCreatePendingSkillCast = app.hub.createPendingSkillCast.bind(app.hub);
    let castOverride = null;
    const castInstrumentationTrace = [];
    app.hub.createPendingSkillCast = (targetConnection, options) => {
      const pending = originalCreatePendingSkillCast(targetConnection, options);
      castInstrumentationTrace.push({
        at: Date.now(),
        hasPending: Boolean(pending),
        connectionMatches: targetConnection === connection,
        override: castOverride ? { ...castOverride } : null,
        castingTimeMs: pending?.castingTimeMs ?? null,
        skillId: pending?.skillId ?? null,
      });
      if (!pending || targetConnection !== connection || !castOverride) {
        return pending;
      }
      const override = castOverride;
      castOverride = null;
      if (Number.isFinite(override.mpCost)) {
        pending.prepared = {
          ...pending.prepared,
          mpCost: override.mpCost,
        };
      }
      if (Number.isFinite(override.delayMs)) {
        pending.castingTimeMs = override.delayMs;
        pending.dueAt = pending.startedAt + override.delayMs;
      }
      return pending;
    };

    const { target } = nearestHostileTarget(app, connection);
    const originalTarget = {
      id: target.id,
      mobId: target.mobId,
      name: target.name,
      level: target.level,
      hp: target.hp,
      maxHp: target.maxHp,
    };
    const targetFixtureHp = Math.max(
      RF_W048_BROWSER_RUN_FIXTURE.targetHpFloor,
      Number(target.maxHp) || 0,
    );
    target.hp = targetFixtureHp;
    target.maxHp = targetFixtureHp;
    const placement = placeConnectionNear(app, connection, target);
    app.hub.broadcastSnapshot(connection.runtime);
    await page.waitForFunction(({ x, y }) => (
      document.querySelector('#hudCoords')?.textContent?.trim() === `${x}, ${y}`
    ), {
      x: Math.round(placement.x),
      y: Math.round(placement.y),
    }, { timeout: 15_000 });
    await selectTargetByKeyboard(page, target.id);

    const baselineHud = await page.evaluate(() => ({
      hp: document.querySelector('#hudHpText')?.textContent?.trim(),
      mp: document.querySelector('#hudMpText')?.textContent?.trim(),
      sp: document.querySelector('#hudSpText')?.textContent?.trim(),
    }));
    const baseline = await waitForHudResources(page, baselineHud);
    assert.equal(baseline.hp.value, connection.entity.hp);
    assert.equal(baseline.mp.value, connection.entity.mp);
    assert.equal(baseline.sp.value, connection.entity.sp);
    assert.equal(baseline.target.id, String(target.id));
    assert.equal(
      baseline.target.hpText,
      `HP ${targetFixtureHp} / ${targetFixtureHp}`,
    );

    castOverride = {
      mpCost: RF_W048_BROWSER_RUN_FIXTURE.successMpCostOverride,
    };
    const successButton = page.locator(
      `#actionSlots .action-slot[data-skill-id="${RF_W048_BROWSER_SKILL_SUCCESS_ID}"]`,
    );
    await successButton.waitFor({ state: 'visible', timeout: 10_000 });
    await page.waitForFunction((skillId) => (
      document.querySelector(
        `#actionSlots .action-slot[data-skill-id="${skillId}"]`,
      )?.disabled === false
    ), RF_W048_BROWSER_SKILL_SUCCESS_ID, { timeout: 10_000 });
    const successLogBefore = await readSocketLog(page);
    const successSentBefore = successLogBefore.sent.length;
    const successReceivedBefore = successLogBefore.received.length;
    await successButton.click();
    const successSent = await waitForProtocolFrame(page, {
      direction: 'sent',
      since: successSentBefore,
      type: 'combat.skill',
      payloadMatch: {
        skillId: RF_W048_BROWSER_SKILL_SUCCESS_ID,
        targetId: target.id,
      },
    });
    const successReceived = await waitForProtocolFrame(page, {
      direction: 'received',
      since: successReceivedBefore,
      type: 'combat.event',
      payloadMatch: {
        kind: 'skill',
        skillId: RF_W048_BROWSER_SKILL_SUCCESS_ID,
        attackerId: connection.entity.id,
        targetId: target.id,
      },
    });
    const successEvent = successReceived.frame;
    assert.equal(successEvent.payload.hit, true);
    assert.ok(successEvent.payload.damage > 0);
    assert.equal(
      successEvent.payload.mpBefore,
      connection.entity.mp + RF_W048_BROWSER_RUN_FIXTURE.successMpCostOverride,
    );
    assert.equal(successEvent.payload.mpCost, 17);
    assert.equal(successEvent.payload.mpAfter, successEvent.payload.mpBefore - 17);
    assert.ok(successEvent.payload.spCost > 0);
    assert.equal(
      successEvent.payload.spAfter,
      successEvent.payload.spBefore - successEvent.payload.spCost,
    );
    assert.ok(successEvent.payload.targetHp < target.maxHp);
    const successHud = await waitForHudResources(page, {
      hp: `HP ${connection.entity.hp} / ${connection.entity.maxHp}`,
      mp: `MP ${successEvent.payload.mpAfter} / ${connection.entity.maxMp}`,
      sp: `SP ${successEvent.payload.spAfter} / ${connection.entity.maxSp}`,
    });
    await page.waitForFunction(({ hp, maxHp, id }) => {
      const panel = document.querySelector('#targetPanel');
      return String(panel?.dataset.targetId) === String(id)
        && document.querySelector('#targetHealthText')?.textContent?.trim()
          === `HP ${hp} / ${maxHp}`;
    }, {
      hp: successEvent.payload.targetHp,
      maxHp: successEvent.payload.targetMaxHp,
      id: target.id,
    }, { timeout: 10_000 });
    const successAfter = await readHudState(page);
    assertSelfFrameMatchesHud({
      label: 'real combat.skill hit',
      event: successEvent,
      hud: successAfter,
      serverEntity: connection.entity,
    });
    assert.equal(successAfter.target.hp.value, successEvent.payload.targetHp);
    assert.equal(successAfter.target.hp.max, successEvent.payload.targetMaxHp);
    assert.match(successAfter.chat, new RegExp(`造成\\s+${successEvent.payload.damage}\\s+点`, 'u'));
    const successSkillButton = successAfter.skillButtons.find(
      (entry) => entry.skillId === RF_W048_BROWSER_SKILL_SUCCESS_ID,
    );
    assert.equal(successSkillButton?.cooling, true);
    assert.equal(castOverride, null);
    const successServerAfter = snapshotServerResources(connection);

    await leaveWorldForReentry(page, connection);
    await card.locator('.enter-button').click();
    await waitForWorldReady(page);
    connection = await waitForConnection(app, characterId, characterName);
    assert.equal(connection.entity.hp, RF_W048_BROWSER_RUN_FIXTURE.hp);
    assert.equal(connection.entity.mp, successEvent.payload.mpAfter);
    assert.equal(connection.entity.sp, successEvent.payload.spAfter);
    const failureMobRuntime = app.hub.ensureMobRuntime(connection.runtime);
    const failureTarget = failureMobRuntime.getEntity(target.id);
    assert.ok(failureTarget && Number(failureTarget.hp) > 0, '重入后目标应仍存在');
    failureTarget.hp = targetFixtureHp;
    failureTarget.maxHp = targetFixtureHp;
    const failurePlacement = placeConnectionNear(app, connection, failureTarget);
    app.hub.broadcastSnapshot(connection.runtime);
    await page.waitForFunction(({ x, y }) => (
      document.querySelector('#hudCoords')?.textContent?.trim() === `${x}, ${y}`
    ), {
      x: Math.round(failurePlacement.x),
      y: Math.round(failurePlacement.y),
    }, { timeout: 15_000 });
    await selectTargetByKeyboard(page, failureTarget.id);
    connection.entity.skillCooldowns = {};
    connection.character.skillCooldowns = {};
    castOverride = {
      delayMs: RF_W048_BROWSER_RUN_FIXTURE.failureCastDelayMs,
    };
    const failureButton = page.locator(
      `#actionSlots .action-slot[data-skill-id="${RF_W048_BROWSER_SKILL_SUCCESS_ID}"]`,
    );
    await failureButton.waitFor({ state: 'visible', timeout: 10_000 });
    await page.waitForFunction((skillId) => (
      document.querySelector(
        `#actionSlots .action-slot[data-skill-id="${skillId}"]`,
      )?.disabled === false
    ), RF_W048_BROWSER_SKILL_SUCCESS_ID, { timeout: 10_000 });
    const failureLogBefore = await readSocketLog(page);
    const failureSentBefore = failureLogBefore.sent.length;
    const failureReceivedBefore = failureLogBefore.received.length;
    await failureButton.click();
    let pendingCast = null;
    for (let attempt = 0; attempt < 500; attempt += 1) {
      pendingCast = connection.pendingCast;
      if (pendingCast) break;
      await delay(10);
    }
    if (!pendingCast) {
      const failureDebugLog = await readSocketLog(page);
      const recent = failureDebugLog.received
        .slice(failureReceivedBefore)
        .map((message) => ({
          type: message?.type,
          code: message?.payload?.code ?? null,
          message: message?.payload?.message ?? null,
          stage: message?.payload?.stage ?? null,
        }));
      assert.fail(
        `失败场景未创建待结算技能: ${JSON.stringify({
          recent,
          lastCastCleanup: connection.lastCastCleanup ?? null,
          castInstrumentationTrace,
          entity: {
            mp: connection.entity.mp,
            sp: connection.entity.sp,
            level: connection.entity.level,
            learnedSkills: connection.entity.learnedSkills,
            skillCooldowns: connection.entity.skillCooldowns,
          },
        })}`,
      );
    }
    assert.ok(
      Number(pendingCast.dueAt) > Number(pendingCast.startedAt),
      '失败场景注入的延迟未生效',
    );
    const killed = failureMobRuntime.killEntity(failureTarget.id, app.hub.now());
    assert.equal(killed, true, '失败场景未能移除目标');
    const processed = app.hub.processPendingSkillCasts({
      runtime: connection.runtime,
      now: pendingCast.dueAt,
    });
    assert.equal(processed, 1);
    const failureSent = await waitForProtocolFrame(page, {
      direction: 'sent',
      since: failureSentBefore,
      type: 'combat.skill',
      payloadMatch: {
        skillId: RF_W048_BROWSER_SKILL_SUCCESS_ID,
        targetId: failureTarget.id,
      },
    });
    const failureError = await waitForProtocolFrame(page, {
      direction: 'received',
      since: failureReceivedBefore,
      type: 'error',
      payloadMatch: {
        code: 'MOB_NOT_FOUND',
      },
    });
    const failureReceived = await waitForProtocolFrame(page, {
      direction: 'received',
      since: failureReceivedBefore,
      type: 'combat.event',
      payloadMatch: {
        kind: 'skill',
        skillId: RF_W048_BROWSER_SKILL_SUCCESS_ID,
        attackerId: connection.entity.id,
        targetId: failureTarget.id,
        code: 'MOB_NOT_FOUND',
      },
    });
    const failureEvent = failureReceived.frame;
    assert.equal(failureEvent.payload.hit, false);
    assert.equal(failureEvent.payload.damage, 0);
    assert.equal(failureEvent.payload.mpAfter, successEvent.payload.mpAfter);
    assert.ok(failureEvent.payload.spCost > 0);
    assert.equal(
      failureEvent.payload.spAfter,
      successEvent.payload.spAfter - failureEvent.payload.spCost,
    );
    assert.equal(failureEvent.payload.targetHp, targetFixtureHp);
    const failureHud = await waitForHudResources(page, {
      hp: `HP ${connection.entity.hp} / ${connection.entity.maxHp}`,
      mp: `MP ${failureEvent.payload.mpAfter} / ${connection.entity.maxMp}`,
      sp: `SP ${failureEvent.payload.spAfter} / ${connection.entity.maxSp}`,
    });
    const failureAfter = await readHudState(page);
    assertSelfFrameMatchesHud({
      label: 'real combat.skill dispatch failure',
      event: failureEvent,
      hud: failureAfter,
      serverEntity: connection.entity,
    });
    assert.match(failureAfter.chat, /未命中/u);
    assert.match(failureAfter.toast.text, /目标怪物已不存在/u);
    const failureSkillButton = failureAfter.skillButtons.find(
      (entry) => entry.skillId === RF_W048_BROWSER_SKILL_SUCCESS_ID,
    );
    assert.equal(failureSkillButton?.cooling, false);
    assert.equal(failureError.frame.payload.code, 'MOB_NOT_FOUND');
    assert.equal(castOverride, null);
    const failureServerAfter = snapshotServerResources(connection);

    const selfFrameBaseline = await readHudState(page);
    const selfFrameTarget = {
      hp: Math.max(1, connection.entity.hp - 9),
      mp: Math.max(0, connection.entity.mp - 5),
      sp: Math.max(0, connection.entity.sp - 3),
    };
    connection.entity.hp = selfFrameTarget.hp;
    connection.entity.mp = selfFrameTarget.mp;
    connection.entity.sp = selfFrameTarget.sp;
    connection.character.hp = selfFrameTarget.hp;
    connection.character.mp = selfFrameTarget.mp;
    connection.character.sp = selfFrameTarget.sp;
    const selfFrameLogBefore = await readSocketLog(page);
    const selfFrameReceivedBefore = selfFrameLogBefore.received.length;
    const selfFramePayload = {
      kind: 'skill',
      at: Date.now(),
      attackerId: connection.entity.id,
      attackerName: connection.entity.name,
      targetId: connection.entity.id,
      targetName: connection.entity.name,
      skillId: 59001,
      skillName: '资源同步校验',
      effectKind: 'heal',
      hit: true,
      damage: 0,
      heal: selfFrameBaseline.hp.value - selfFrameTarget.hp,
      targetHp: selfFrameTarget.hp,
      targetMaxHp: connection.entity.maxHp,
      mpAfter: selfFrameTarget.mp,
      spAfter: selfFrameTarget.sp,
      stage: 'injected-isolation',
      reason: 0,
      defeated: false,
    };
    app.hub.broadcast(connection.runtime, 'combat.event', selfFramePayload);
    const selfFrameReceived = await waitForProtocolFrame(page, {
      direction: 'received',
      since: selfFrameReceivedBefore,
      type: 'combat.event',
      payloadMatch: {
        skillId: selfFramePayload.skillId,
        targetId: connection.entity.id,
      },
    });
    assert.equal(
      frameTypes(selfFrameReceived.slice).includes('player.updated'),
      false,
      '隔离自身帧之前不应由 player.updated 预先改写资源',
    );
    const selfFrameHud = await waitForHudResources(page, {
      hp: `HP ${selfFrameTarget.hp} / ${connection.entity.maxHp}`,
      mp: `MP ${selfFrameTarget.mp} / ${connection.entity.maxMp}`,
      sp: `SP ${selfFrameTarget.sp} / ${connection.entity.maxSp}`,
    });
    assertSelfFrameMatchesHud({
      label: 'isolated self combat.event',
      event: selfFrameReceived.frame,
      hud: selfFrameHud,
      serverEntity: connection.entity,
    });
    assert.equal(selfFrameHud.hp.value, selfFrameBaseline.hp.value - 9);
    assert.equal(selfFrameHud.mp.value, selfFrameBaseline.mp.value - 5);
    assert.equal(selfFrameHud.sp.value, selfFrameBaseline.sp.value - 3);

    const peerHp = Math.max(1, selfFrameTarget.hp - 17);
    const peerSentResources = {
      mpAfter: selfFrameTarget.mp === 7 ? 8 : 7,
      spAfter: selfFrameTarget.sp === 9 ? 10 : 9,
    };
    connection.entity.hp = peerHp;
    connection.character.hp = peerHp;
    const peerLogBefore = await readSocketLog(page);
    const peerReceivedBefore = peerLogBefore.received.length;
    const peerPayload = {
      kind: 'basic',
      at: Date.now(),
      attackerId: 990048,
      attackerName: '验收对手',
      targetId: connection.entity.id,
      targetName: connection.entity.name,
      hit: true,
      damage: 17,
      targetHp: peerHp,
      targetMaxHp: connection.entity.maxHp,
      ...peerSentResources,
      stage: 'injected-peer-isolation',
      reason: 0,
      defeated: false,
    };
    app.hub.broadcast(connection.runtime, 'combat.event', peerPayload);
    const peerReceived = await waitForProtocolFrame(page, {
      direction: 'received',
      since: peerReceivedBefore,
      type: 'combat.event',
      payloadMatch: {
        attackerId: peerPayload.attackerId,
        targetId: connection.entity.id,
      },
    });
    assert.equal(
      frameTypes(peerReceived.slice).includes('player.updated'),
      false,
      'peer 隔离帧之前不应由 player.updated 预先改写资源',
    );
    const peerHud = await waitForHudResources(page, {
      hp: `HP ${peerHp} / ${connection.entity.maxHp}`,
      mp: `MP ${selfFrameTarget.mp} / ${connection.entity.maxMp}`,
      sp: `SP ${selfFrameTarget.sp} / ${connection.entity.maxSp}`,
    });
    assert.equal(peerHud.hp.value, peerReceived.frame.payload.targetHp);
    assert.equal(peerHud.hp.value, connection.entity.hp);
    assert.equal(peerHud.mp.value, selfFrameTarget.mp);
    assert.equal(peerHud.sp.value, selfFrameTarget.sp);
    assert.notEqual(peerHud.mp.value, peerSentResources.mpAfter);
    assert.notEqual(peerHud.sp.value, peerSentResources.spAfter);
    assert.match(peerHud.chat, /你受到/u);

    await delay(150);
    assert.deepEqual(diagnostics.consoleErrors, []);
    assert.deepEqual(diagnostics.pageErrors, []);
    assert.deepEqual(diagnostics.requestFailures, []);
    assert.deepEqual(diagnostics.failedResponses, []);
    assert.deepEqual(serverErrors, []);

    const assertions = {
      uiRegisterLoginCreateAndEnter: true,
      realCombatSkillHitObserved: true,
      realCombatSkillHitHudMatchesWebSocket: true,
      realCombatSkillFailureObserved: true,
      realCombatSkillFailureHudMatchesWebSocket: true,
      isolatedSelfFrameAppliesHpMpSpWithoutPlayerUpdate: true,
      peerFrameUpdatesHpAndIgnoresAttackerResources: true,
      pendingCombatAndCooldownCleanupPreserved: true,
      targetHpAndCombatChatPreserved: true,
      diagnosticsClean: true,
    };
    assert.equal(Object.values(assertions).every(Boolean), true);

    return {
      schema: RF_W048_BROWSER_SCHEMA,
      task: 'RF-W048',
      generatedAt: RF_W048_BROWSER_GENERATED_AT,
      startedAt,
      status: RF_W048_BROWSER_STATUS_PASSED,
      evidence: RF_W048_EVIDENCE,
      evidenceBoundary: {
        originalWireClaim: false,
        originalHudClaim: false,
        runtimeParityClaim: false,
        realLoginAndWorldEntry: true,
        realCombatSkillHitAndDispatchFailure: true,
        isolatedHandlerFramesUsedForResourceIsolation: true,
        serverFixtureOverrides: [
          'Skill 59 live mpCost is 0; QA overrides only the pending-cast prepared.mpCost to 17 to exercise the real MP debit/broadcast path.',
          `A second UI cast of Skill 59 receives a ${RF_W048_BROWSER_RUN_FIXTURE.failureCastDelayMs}ms QA-only pending-cast delay after world re-entry so the target can be removed before dispatch and real MOB_NOT_FOUND failure handling runs.`,
          `Selected mob HP is floored to ${RF_W048_BROWSER_RUN_FIXTURE.targetHpFloor} so the resource-feedback witness does not enter kill/reward flow.`,
        ],
      },
      browser: {
        engine: 'fresh-headless-chromium',
        executablePath: RF_W048_BROWSER_CHROME_PATH,
        viewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
        isolatedModuleHarness: false,
        fullGameHudFlow: true,
      },
      account: {
        username: account.username,
        characterName,
        characterId,
      },
      world: {
        id: connection.runtime.world?.id ?? connection.character.worldId,
        name: connection.runtime.world?.name ?? null,
        target: {
          ...originalTarget,
          fixtureHp: targetFixtureHp,
          position: {
            x: Number(target.x),
            y: Number(target.y),
          },
        },
        placement,
        learnedSkills: connection.entity.learnedSkills,
      },
      fixture: RF_W048_BROWSER_RUN_FIXTURE,
      assertions,
      scenarios: {
        passed: Object.keys(assertions).length,
        total: Object.keys(assertions).length,
        realCombatSkillHit: {
          clientSent: successSent.frame,
          websocketEvent: summarizeCombatEvent(successEvent),
          receivedMessageTypes: frameTypes(successReceived.slice),
          hudBefore: baseline,
          hudAfter: successAfter,
          serverAfter: successServerAfter,
        },
        realCombatSkillFailure: {
          clientSent: failureSent.frame,
          websocketError: failureError.frame,
          websocketEvent: summarizeCombatEvent(failureEvent),
          receivedMessageTypes: frameTypes(failureReceived.slice),
          pendingCastDelayMs: RF_W048_BROWSER_RUN_FIXTURE.failureCastDelayMs,
          hudAfter: failureAfter,
          serverAfter: failureServerAfter,
        },
        isolatedSelfFrame: {
          websocketEvent: summarizeCombatEvent(selfFrameReceived.frame),
          receivedMessageTypes: frameTypes(selfFrameReceived.slice),
          hudBefore: selfFrameBaseline,
          hudAfter: selfFrameHud,
          provesNoPrecedingPlayerUpdate: true,
        },
        isolatedPeerFrame: {
          websocketEvent: summarizeCombatEvent(peerReceived.frame),
          receivedMessageTypes: frameTypes(peerReceived.slice),
          hudBefore: selfFrameHud,
          hudAfter: peerHud,
          attackerSuppliedResources: peerSentResources,
          selfResourcesUnchanged: true,
        },
      },
      diagnostics: {
        ...diagnostics,
        serverErrors: [...serverErrors],
        clean: true,
      },
      residuals: [...RF_W048_EVIDENCE.residualIds],
      rollback: [
        'Revert the import and handleCombatEvent resource projection in public/game-app.js; leave combat-resource-feedback.js and its unit tests intact.',
        'Restore the prior isolated module witness status if game-app integration must be withdrawn.',
        'Do not use this browser witness to claim E151 wire decoding, original HUD pixels, or eight-slot party parity.',
      ],
    };
  } finally {
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
  }
}

export async function runRfW048BrowserQa(argv = [], {
  stdout = (chunk) => process.stdout.write(chunk),
} = {}) {
  const options = parseRfW048BrowserCliArgs(argv);
  if (options.help) {
    stdout(`${helpText()}\n`);
    return { exitCode: 0, mode: 'help' };
  }
  if (
    options.outputPath
    && options.outputPath !== defaultOutputPath
    && !options.write
  ) {
    throw new Error('--output requires --write');
  }
  const gameAppSource = fs.readFileSync(gameAppPath, 'utf8');
  const integration = inspectRfW048GameAppIntegration(gameAppSource);
  if (!integration.integrated) {
    throw new Error(
      `game-app.js RF-W048 integration is incomplete: ${JSON.stringify(integration)}`,
    );
  }
  const witness = await runRealBrowserFlow();
  const fullWitness = {
    ...witness,
    gameAppIntegration: integration,
  };
  if (options.write) {
    fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
    fs.writeFileSync(
      options.outputPath,
      `${JSON.stringify(fullWitness, null, 2)}\n`,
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
    gameAppIntegration: fullWitness.gameAppIntegration,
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
  runRfW048BrowserQa(process.argv.slice(2)).then(
    () => {},
    (error) => {
      process.stderr.write(`${error?.stack || error}\n`);
      process.exitCode = 1;
    },
  );
}
