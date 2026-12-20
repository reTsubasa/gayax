#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import {
  chromium,
} from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createApplication } from '../src/server.js';
import {
  BROWSER_ASSERTION_KEYS,
  EXPECTED_STARTER_VILLAGES,
  RF_W077_DATE,
  RF_W077_GENERATED_AT,
  RF_W077_ISSUE,
  RF_W077_ROUND,
  RF_W077_SCREENSHOTS,
  RF_W077_WITNESS_SCHEMA,
  RF_W077_WORK_ITEM,
  RfW077Error,
  buildRfW077Artifacts,
  defaultE189Directory,
  defaultRfW077OutputDirectory,
  sha256,
  stableJson,
  verifyE189Freeze,
  verifyRfW077Artifacts,
  verifyRfW077SourcePins,
} from '../src/rf-w077-login-lobby-roster-audit.js';

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const repoRoot = path.resolve(webRoot, '..');
const e189Directory = defaultE189Directory(repoRoot);
const outputDirectory = defaultRfW077OutputDirectory(repoRoot);
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const username = 'rfw077_player';
const password = 'RF-W077-2026!';
const primaryCharacterName = '风铃旅者';
const secondaryCharacterName = '北境守卫';
const storageKey = 'gayax-web-session-v1';
const statKeys = ['STR', 'DEX', 'VIT', 'MET', 'CHA'];

function parseArgs(argv) {
  const options = { write: false, help: false };
  for (const argument of argv) {
    if (argument === '--write') {
      options.write = true;
    } else if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else {
      throw new Error(`unknown argument: ${argument}`);
    }
  }
  return options;
}

function helpText() {
  return [
    'RF-W077 E189 login/lobby/roster Chromium audit',
    '',
    'Usage:',
    '  node scripts/qa-rf-w077-login-lobby-roster-browser.mjs --write',
    '  node scripts/qa-rf-w077-login-lobby-roster-browser.mjs',
    '  node scripts/qa-rf-w077-login-lobby-roster-browser.mjs --help',
    '',
    '--write launches an isolated in-memory server and headless Chromium, writes',
    'the deterministic audit matrix, browser witness, screenshots, report and manifest.',
    'No argument verifies the existing artifact bundle read-only.',
    '',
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
    if (message.type() === 'error') {
      diagnostics.consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    diagnostics.pageErrors.push(error.message);
  });
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    if (response.status() < 400) return;
    const url = new URL(response.url());
    diagnostics.failedResponses.push({
      method: response.request().method(),
      path: url.pathname,
      status: response.status(),
    });
  });
  return diagnostics;
}

async function api(baseUrl, pathname, {
  method = 'GET',
  token,
  body,
} = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { status: response.status, data };
}

async function waitUntil(predicate, timeoutMs = 5_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await predicate()) return;
    await delay(20);
  }
  throw new Error('condition was not met before timeout');
}

function pngDimensions(buffer) {
  if (
    buffer.length < 24
    || buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
  ) {
    throw new Error('screenshot is not a PNG');
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

async function captureScreenshot(page, screenshots, relativePath) {
  await page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }));
  const absolutePath = path.join(
    outputDirectory,
    ...relativePath.split('/'),
  );
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  await page.screenshot({ path: absolutePath });
  const buffer = fs.readFileSync(absolutePath);
  const dimensions = pngDimensions(buffer);
  screenshots.push({
    path: relativePath,
    bytes: buffer.length,
    width: dimensions.width,
    height: dimensions.height,
    sha256: sha256(buffer),
  });
}

async function waitForStage(page, selector, {
  worldId,
  actorId,
} = {}) {
  await page.waitForFunction(({
    canvasSelector,
    expectedWorldId,
    expectedActorId,
  }) => {
    const canvas = document.querySelector(canvasSelector);
    if (!canvas || canvas.dataset.stageReady !== 'true') return false;
    if (
      expectedWorldId
      && canvas.dataset.stageWorldId !== String(expectedWorldId)
    ) {
      return false;
    }
    if (
      expectedActorId
      && canvas.dataset.stageActorId !== String(expectedActorId)
    ) {
      return false;
    }
    return Number(canvas.dataset.stageReal || 0) > 0
      && Number(canvas.dataset.stageFallback || 0) === 0
      && Number(canvas.dataset.stageLoading || 0) === 0
      && Number(canvas.dataset.stageAttachmentLoading || 0) === 0;
  }, {
    canvasSelector: selector,
    expectedWorldId: worldId ?? null,
    expectedActorId: actorId ?? null,
  }, { timeout: 120_000 });
  return page.evaluate((canvasSelector) => {
    const canvas = document.querySelector(canvasSelector);
    return {
      actorId: canvas.dataset.stageActorId ?? null,
      worldId: canvas.dataset.stageWorldId ?? null,
      modelId: canvas.dataset.stageModelId ?? null,
      faceTexture: canvas.dataset.stageFaceTexture ?? null,
      visibleGroups: canvas.dataset.stageVisibleGroups ?? '',
      real: Number(canvas.dataset.stageReal || 0),
      fallback: Number(canvas.dataset.stageFallback || 0),
      loading: Number(canvas.dataset.stageLoading || 0),
      animated: Number(canvas.dataset.stageAnimated || 0),
      attachmentMeshes: Number(canvas.dataset.stageAttachmentMeshes || 0),
      attachmentStates: canvas.dataset.stageAttachmentStates ?? '',
      weaponAttachmentStates:
        canvas.dataset.stageWeaponAttachmentStates ?? '',
      textureStates: canvas.dataset.stageTextureStates ?? '',
      cameraDistance: Number(canvas.dataset.stageCameraDistance || 0),
    };
  }, selector);
}

async function waitForFormReady(page) {
  await page.waitForFunction(() => (
    document.querySelector('#characterResourcesPreview')
      ?.textContent?.includes('HP ')
    && document.querySelector('#characterForm button[type="submit"]')
      ?.disabled === false
  ), undefined, { timeout: 30_000 });
}

function stageExpectedAppearance(stage, expectedRow) {
  assert.equal(stage.modelId, expectedRow.modelId);
  assert.ok(
    stage.faceTexture?.endsWith(`/${expectedRow.face.fileName}`),
    `unexpected face texture: ${stage.faceTexture}`,
  );
  assert.deepEqual(
    stage.visibleGroups.split(',').filter(Boolean).sort(),
    [...expectedRow.visibleGroups].sort(),
  );
  assert.equal(stage.fallback, 0);
  assert.equal(stage.loading, 0);
  assert.ok(stage.real > 0);
  assert.ok(stage.attachmentMeshes > 0);
  assert.match(stage.textureStates, /(?:^|,)ready:\d+/);
  assert.match(stage.attachmentStates, /(?:^|,)ready:\d+/);
  assert.doesNotMatch(
    `${stage.textureStates},${stage.attachmentStates},${stage.weaponAttachmentStates}`,
    /(?:^|,)(?:error|failed|missing):/u,
  );
}

function cardByName(page, name) {
  return page.locator('#characterList .character-card').filter({
    hasText: name,
  }).first();
}

async function waitForLoginLobby(page) {
  await page.locator('#logoutButton').click();
  await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });
  await page.locator('#loginUsername').fill(username);
  await page.locator('#loginPassword').fill(password);
  await page.locator('#loginForm button[type="submit"]').click();
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
}

async function runBrowserAudit() {
  const freeze = verifyE189Freeze({
    rootDirectory: repoRoot,
    e189Directory,
  });
  const sourcePins = verifyRfW077SourcePins(
    freeze.documents['input-pins.json'].currentSourcePins,
    repoRoot,
  );
  const appearanceContract = freeze.documents[
    'character-roster-appearance-contract.json'
  ];
  const expectedPrimaryAppearance = appearanceContract.appearanceMatrix.rows.find(
    (row) => row.raceId === 3 && row.classId === 6 && row.genderId === 2,
  );
  const expectedSecondaryAppearance = appearanceContract.appearanceMatrix.rows.find(
    (row) => row.raceId === 1 && row.classId === 1 && row.genderId === 1,
  );
  assert.ok(expectedPrimaryAppearance);
  assert.ok(expectedSecondaryAppearance);

  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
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
    mobAiEnabled: false,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const screenshots = [];
  const witness = {
    schema: RF_W077_WITNESS_SCHEMA,
    workItem: RF_W077_WORK_ITEM,
    issue: RF_W077_ISSUE,
    round: RF_W077_ROUND,
    date: RF_W077_DATE,
    generatedAt: RF_W077_GENERATED_AT,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    status: 'failed',
    account: username,
    e189: {
      manifestSha256: freeze.manifestSha256,
      currentSourcePinCount: sourcePins.length,
      allCurrentSourcePinsMatched: true,
    },
    sourceSnapshot: sourcePins,
    assertions: Object.fromEntries(
      BROWSER_ASSERTION_KEYS.map((key) => [key, false]),
    ),
    steps: {},
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      unexpectedResponses: [],
      clean: false,
    },
    serverErrors: [],
    screenshots,
  };
  let browser;
  let context;
  let page;
  let diagnostics;

  try {
    browser = await chromium.launch({
      executablePath: chromePath,
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        ...(process.env.GAYAX_RF_W077_SOFTWARE === '1'
          ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
          : []),
      ],
    });
    context = await browser.newContext({
      viewport: {
        width: 1440,
        height: 900,
      },
      deviceScaleFactor: 1,
    });
    page = await context.newPage();
    diagnostics = attachDiagnostics(page);
    const createRequests = [];
    page.on('request', (request) => {
      if (
        request.method() === 'POST'
        && new URL(request.url()).pathname === '/api/characters'
      ) {
        createRequests.push({
          path: new URL(request.url()).pathname,
          body: request.postDataJSON(),
        });
      }
    });

    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#titleView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    await captureScreenshot(page, screenshots, RF_W077_SCREENSHOTS[0]);

    await page.locator('#registerTab').click();
    await page.locator('#registerUsername').fill(username);
    await page.locator('#registerDisplayName').fill('W077 远行者');
    await page.locator('#registerPassword').fill(password);
    await page.locator('#registerForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    await page.locator('.empty-roster').waitFor({
      state: 'visible',
      timeout: 10_000,
    });
    assert.equal(await page.locator('#worldList').count(), 0);
    assert.equal(await page.locator('#lobbyView #characterForm').count(), 0);
    assert.equal(await page.locator('#characterList .character-card').count(), 0);
    assert.equal(
      await page.locator('#characterCreateView').isVisible(),
      false,
    );
    assert.equal(await page.locator('#openCharacterCreate').isVisible(), true);
    assert.equal(await page.locator('#lobbyStageEnter').isDisabled(), true);
    witness.assertions
      .accountRegistrationOpensEmptyLobbyWithoutWorldDirectory = true;

    await page.locator('#openCharacterCreate').click();
    await page.locator('#characterCreateView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    assert.equal(await page.locator('#lobbyView').isVisible(), false);
    await page.locator('#characterRace option').first().waitFor({
      state: 'attached',
      timeout: 20_000,
    });
    const forbiddenControlNames = await page.locator(
      '#characterForm input, #characterForm select',
    ).evaluateAll((nodes) => nodes.flatMap((node) => [
      node.getAttribute('name'),
      node.id,
    ]).filter(Boolean));
    assert.equal(
      forbiddenControlNames.some((name) => (
        /^(?:worldId|world|zoneId|zone|mapId|x|y|spawn|coordinates)$/i.test(name)
      )),
      false,
      JSON.stringify(forbiddenControlNames),
    );
    const starterOptions = await page.locator(
      '#characterStarterVillage option',
    ).evaluateAll((nodes) => nodes.map((node) => ({
      value: node.value,
      text: node.textContent.trim(),
    })));
    assert.equal(starterOptions.length, 3);
    assert.deepEqual(
      starterOptions.map((row) => row.value),
      EXPECTED_STARTER_VILLAGES.map((row) => row.id),
    );
    for (const [index, village] of EXPECTED_STARTER_VILLAGES.entries()) {
      assert.match(starterOptions[index].text, new RegExp(village.villageName));
      assert.match(starterOptions[index].text, new RegExp(village.countryName));
    }
    assert.doesNotMatch(
      starterOptions.map((row) => row.value).join(' '),
      /(?:^|\s)(?:120|199|299|399|410|520)(?:\s|$)/u,
    );
    witness.assertions
      .characterCreateIsSeparatePageWithoutWorldOrPositionInputs = true;

    await page.locator('#characterRace').selectOption('1');
    await page.waitForFunction(() => (
      document.querySelector('#characterStarterVillage')?.value
        === 'gerania-图本萨'
    ));
    await page.locator('#characterRace').selectOption('3');
    await page.waitForFunction(() => (
      document.querySelector('#characterStarterVillage')?.value
        === 'elrunie-兰蒂'
    ));
    await page.locator('#characterStarterVillage').selectOption(
      'esfargo-维奥瓦',
    );
    assert.match(
      await page.locator('#characterStarterNote').textContent(),
      /已选 辽野之国 · 维奥瓦[\s\S]*已覆盖默认推荐 兰蒂/u,
    );
    await page.locator('#characterClass').selectOption('6');
    await page.locator('#characterGender').selectOption('2');
    await page.locator('#characterName').fill(primaryCharacterName);
    await waitForFormReady(page);
    const previewStage = await waitForStage(
      page,
      '#characterPreviewCanvas',
      {
        worldId: '299',
        actorId: 'stage-preview',
      },
    );
    stageExpectedAppearance(previewStage, expectedPrimaryAppearance);
    assert.equal(previewStage.worldId, '299');
    assert.match(
      await page.locator('#characterPreviewMeta').textContent(),
      /辽野之国 · 维奥瓦/u,
    );
    assert.match(previewStage.faceTexture, /\/0368\.png$/u);
    witness.assertions
      .threeStarterVillagesAndRaceDefaultsMatchFrozenMapping = true;
    witness.assertions
      .previewStageLoadsFrozenModelFaceTexturesAndWeapons = true;

    const token = await page.evaluate((key) => localStorage.getItem(key), storageKey);
    assert.ok(token);
    const statAllocation = await page.locator(
      '#characterAllocation input',
    ).evaluateAll((nodes) => Object.fromEntries(nodes.map((node) => [
      node.dataset.stat,
      Number(node.value),
    ])));
    assert.deepEqual(Object.keys(statAllocation).sort(), [...statKeys].sort());
    assert.equal(
      Object.values(statAllocation).reduce((sum, value) => sum + value, 0),
      30,
    );
    const previewResponse = await api(baseUrl, '/api/character-preview', {
      method: 'POST',
      token,
      body: {
        raceId: 3,
        classId: 6,
        genderId: 2,
        starterVillageId: 'esfargo-维奥瓦',
        statAllocation,
      },
    });
    assert.equal(previewResponse.status, 200);
    assert.equal(previewResponse.data.stageWorld.id, '299');
    assert.equal(
      previewResponse.data.origin.starterVillage.id,
      'esfargo-维奥瓦',
    );
    const previewWeapons = previewResponse.data.appearance.weaponAttachments
      .filter((entry) => entry.visible && entry.webRenderReady);
    assert.ok(previewWeapons.length > 0);
    assert.ok(
      previewWeapons.some((entry) => (
        entry.itemName === '旅行者手杖'
        && entry.targetBoneName === 'Dummy_weapon_r'
      )),
      JSON.stringify(previewWeapons),
    );
    await captureScreenshot(page, screenshots, RF_W077_SCREENSHOTS[1]);
    witness.steps.previewStage = {
      ...previewStage,
      weaponItems: previewWeapons.map((entry) => entry.itemName),
      weaponTargetBones: previewWeapons.map((entry) => entry.targetBoneName),
    };

    const beforeFirstCreateRequests = createRequests.length;
    await page.locator('#characterForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    await page.locator('#characterCreateView').waitFor({
      state: 'hidden',
      timeout: 20_000,
    });
    const primaryCard = cardByName(page, primaryCharacterName);
    await primaryCard.waitFor({ state: 'visible', timeout: 20_000 });
    const primaryCharacterId = await primaryCard.getAttribute('data-character-id');
    assert.ok(primaryCharacterId);
    const primaryCreateRequest = createRequests.at(-1);
    assert.equal(createRequests.length, beforeFirstCreateRequests + 1);
    assert.equal(
      primaryCreateRequest.body.starterVillageId,
      'esfargo-维奥瓦',
    );
    for (const forbidden of [
      'worldId',
      'zoneId',
      'mapId',
      'x',
      'y',
      'spawn',
      'coordinates',
    ]) {
      assert.equal(
        Object.hasOwn(primaryCreateRequest.body, forbidden),
        false,
        `create payload unexpectedly contains ${forbidden}`,
      );
    }
    assert.equal(
      Object.values(primaryCreateRequest.body.statAllocation)
        .reduce((sum, value) => sum + value, 0),
      30,
    );
    const primaryCardText = (await primaryCard.textContent())
      .replace(/\s+/gu, ' ')
      .trim();
    assert.match(primaryCardText, /上次下线：辽野之国/u);
    assert.match(primaryCardText, /\(18612, 8133\)/u);
    const primaryStage = await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '299',
      actorId: primaryCharacterId,
    });
    stageExpectedAppearance(primaryStage, expectedPrimaryAppearance);
    assert.equal(await page.locator('#lobbyStageName').textContent(), primaryCharacterName);
    assert.match(await page.locator('#lobbyStageMeta').textContent(), /辽野之国/u);
    assert.match(
      await page.locator('#lobbyStageMeta').textContent(),
      /\(18612, 8133\)/u,
    );
    const rosterAfterPrimary = await api(baseUrl, '/api/characters', { token });
    assert.equal(rosterAfterPrimary.status, 200);
    const primaryCharacter = rosterAfterPrimary.data.characters.find(
      (row) => String(row.id) === String(primaryCharacterId),
    );
    assert.ok(primaryCharacter);
    assert.equal(primaryCharacter.worldId, '299');
    assert.equal(primaryCharacter.x, 18611.5);
    assert.ok(Math.abs(primaryCharacter.y - 8133.400390625) < 0.0001);
    assert.equal(
      primaryCharacter.origin.starterVillage.id,
      'esfargo-维奥瓦',
    );
    witness.assertions
      .createRequestCarriesOnlyStarterVillageAuthority = true;
    witness.steps.createCharacter = {
      requestBody: primaryCreateRequest.body,
      characterId: Number(primaryCharacterId),
      worldId: primaryCharacter.worldId,
      originVillageId: primaryCharacter.origin.starterVillage.id,
      spawn: {
        x: primaryCharacter.x,
        y: primaryCharacter.y,
      },
    };

    const primaryStageResponse = await api(
      baseUrl,
      `/api/characters/${primaryCharacterId}/stage`,
      { token },
    );
    assert.equal(primaryStageResponse.status, 200);
    const primaryWeapons = primaryStageResponse.data.appearance.weaponAttachments
      .filter((entry) => entry.visible && entry.webRenderReady);
    assert.ok(
      primaryWeapons.some((entry) => (
        entry.itemName === '旅行者手杖'
        && entry.targetBoneName === 'Dummy_weapon_r'
      )),
      JSON.stringify(primaryWeapons),
    );
    witness.steps.lobbyStage = {
      ...primaryStage,
      weaponStates: primaryWeapons.map((entry) => ({
        itemName: entry.itemName,
        targetBoneName: entry.targetBoneName,
      })),
    };
    witness.steps.equipment = {
      items: primaryWeapons.map((entry) => entry.itemName),
      targetBones: primaryWeapons.map((entry) => entry.targetBoneName),
    };
    witness.assertions
      .createdCharacterAppearsInRosterAndLobby3DStage = true;

    await page.locator('#openCharacterCreate').click();
    await page.locator('#characterCreateView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    await page.waitForFunction(() => (
      document.querySelector('#characterRace')?.value === '1'
      && document.querySelector('#characterStarterVillage')?.value
        === 'gerania-图本萨'
    ));
    await page.locator('#characterClass').selectOption('1');
    await page.locator('#characterGender').selectOption('1');
    await page.locator('#characterName').fill(secondaryCharacterName);
    await waitForFormReady(page);
    const secondaryPreviewStage = await waitForStage(
      page,
      '#characterPreviewCanvas',
      {
        worldId: '199',
        actorId: 'stage-preview',
      },
    );
    stageExpectedAppearance(
      secondaryPreviewStage,
      expectedSecondaryAppearance,
    );
    await page.locator('#characterForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    const secondaryCard = cardByName(page, secondaryCharacterName);
    await secondaryCard.waitFor({ state: 'visible', timeout: 20_000 });
    const secondaryCharacterId = await secondaryCard.getAttribute(
      'data-character-id',
    );
    assert.ok(secondaryCharacterId);
    const secondaryStage = await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '199',
      actorId: secondaryCharacterId,
    });
    stageExpectedAppearance(secondaryStage, expectedSecondaryAppearance);
    assert.equal(
      await page.locator('#characterList .character-card').count(),
      2,
    );

    const switchWorlds = [secondaryStage.worldId];
    await primaryCard.locator('.character-card-select').click();
    const switchedToPrimary = await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '299',
      actorId: primaryCharacterId,
    });
    switchWorlds.push(switchedToPrimary.worldId);
    assert.ok(
      await primaryCard.evaluate((node) => node.classList.contains('is-selected')),
    );
    await secondaryCard.locator('.character-card-select').click();
    const switchedToSecondary = await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '199',
      actorId: secondaryCharacterId,
    });
    switchWorlds.push(switchedToSecondary.worldId);
    assert.ok(
      await secondaryCard.evaluate((node) => node.classList.contains('is-selected')),
    );
    await primaryCard.locator('.character-card-select').click();
    const switchedBackToPrimary = await waitForStage(
      page,
      '#lobbyStageCanvas',
      {
        worldId: '299',
        actorId: primaryCharacterId,
      },
    );
    switchWorlds.push(switchedBackToPrimary.worldId);
    assert.deepEqual(switchWorlds, ['199', '299', '199', '299']);
    witness.steps.rosterSwitch = {
      firstCharacterId: Number(primaryCharacterId),
      secondCharacterId: Number(secondaryCharacterId),
      firstName: primaryCharacterName,
      secondName: secondaryCharacterName,
      worlds: switchWorlds,
    };
    await captureScreenshot(page, screenshots, RF_W077_SCREENSHOTS[2]);
    witness.assertions.rosterSelectionSwitchesLobby3DStage = true;

    await secondaryCard.locator('.delete-character-button').click();
    const deleteDialog = page.locator('#deleteCharacterDialog');
    await deleteDialog.waitFor({ state: 'visible', timeout: 10_000 });
    assert.match(
      await page.locator('#deleteCharacterCopy').textContent(),
      new RegExp(secondaryCharacterName),
    );
    assert.match(
      await page.locator('#deleteCharacterMeta').textContent(),
      /Lv\.\d+/u,
    );
    assert.doesNotMatch(
      await page.locator('#deleteCharacterMeta').textContent(),
      /Zone \d+/u,
    );
    await captureScreenshot(page, screenshots, RF_W077_SCREENSHOTS[3]);
    await page.locator('#cancelDeleteCharacter').click();
    await deleteDialog.waitFor({ state: 'hidden', timeout: 10_000 });
    assert.equal(await secondaryCard.count(), 1);
    const cancelKeptCard = true;

    await secondaryCard.locator('.delete-character-button').click();
    await deleteDialog.waitFor({ state: 'visible', timeout: 10_000 });
    await page.locator('#confirmDeleteCharacter').click();
    await secondaryCard.waitFor({ state: 'detached', timeout: 15_000 });
    await deleteDialog.waitFor({ state: 'hidden', timeout: 10_000 });
    assert.equal(await page.locator('#characterList .character-card').count(), 1);
    const confirmRemovedCard = true;
    const rosterAfterDelete = await api(baseUrl, '/api/characters', { token });
    assert.deepEqual(
      rosterAfterDelete.data.characters.map((row) => row.name),
      [primaryCharacterName],
    );
    const stageAfterDelete = await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '299',
      actorId: primaryCharacterId,
    });
    assert.equal(stageAfterDelete.actorId, primaryCharacterId);
    witness.steps.deletion = {
      deletedCharacterId: Number(secondaryCharacterId),
      remainingNames: rosterAfterDelete.data.characters.map((row) => row.name),
      cancelKeptCard,
      confirmRemovedCard,
      persistedAfterRelogin: false,
    };
    witness.assertions.deleteDialogCancelAndConfirmUpdateRosterUi = true;

    await waitForLoginLobby(page);
    await cardByName(page, primaryCharacterName).waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    assert.equal(
      await page.locator('#characterList .character-card').count(),
      1,
    );
    assert.equal(await cardByName(page, secondaryCharacterName).count(), 0);
    const restoredStage = await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '299',
      actorId: primaryCharacterId,
    });
    assert.equal(restoredStage.modelId, expectedPrimaryAppearance.modelId);
    const restoredCardText = (await cardByName(page, primaryCharacterName)
      .textContent()).replace(/\s+/gu, ' ').trim();
    assert.match(restoredCardText, /上次下线：辽野之国/u);
    assert.match(restoredCardText, /\(18612, 8133\)/u);
    witness.steps.deletion.persistedAfterRelogin = true;
    witness.steps.reloginRoster = {
      names: [primaryCharacterName],
      cardText: restoredCardText,
      stageWorldId: restoredStage.worldId,
      stageActorId: restoredStage.actorId,
    };
    witness.assertions.deletedRosterEntryPersistsAcrossRelogin = true;

    let ticketRequests = 0;
    const countTicketRequest = (request) => {
      if (
        request.method() === 'POST'
        && new URL(request.url()).pathname === '/api/tickets'
      ) {
        ticketRequests += 1;
      }
    };
    page.on('request', countTicketRequest);
    await page.locator('#lobbyStageEnter').evaluate(() => {
      const button = document.querySelector('#lobbyStageEnter');
      button.click();
      button.click();
    });
    await page.locator('#gameView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    page.off('request', countTicketRequest);
    assert.equal(ticketRequests, 1);
    await page.locator('#gameLoading').waitFor({
      state: 'hidden',
      timeout: 120_000,
    });
    await page.waitForFunction(() => (
      document.querySelector('#hudWorldName')?.textContent?.trim()
        === '辽野之国'
      && document.querySelector('#hudCoords')?.textContent?.trim()
        === '18612, 8133'
    ), undefined, { timeout: 30_000 });
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#gameCanvas');
      const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
      return assets.environment?.loading === 0
        && assets.environment?.real > 0
        && assets.render?.loading === 0
        && assets.render?.fallback === 0;
    }, undefined, { timeout: 120_000 });
    const worldState = await page.evaluate(() => {
      const canvas = document.querySelector('#gameCanvas');
      const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
      return {
        worldName: document.querySelector('#hudWorldName')?.textContent?.trim(),
        coords: document.querySelector('#hudCoords')?.textContent?.trim(),
        environment: assets.environment,
        render: assets.render,
        terrainCollision: assets.movement?.terrainCollision ?? null,
      };
    });
    assert.equal(worldState.worldName, '辽野之国');
    assert.equal(worldState.coords, '18612, 8133');
    assert.ok(worldState.environment.real > 0);
    assert.equal(worldState.render.fallback, 0);
    assert.equal(
      worldState.terrainCollision?.encoding,
      'terrain-forbidden-rle-v1',
    );
    assert.equal(worldState.terrainCollision?.usable, true);
    witness.steps.worldEntry = {
      ticketRequests,
      characterId: Number(primaryCharacterId),
      worldName: worldState.worldName,
      coords: worldState.coords,
      environmentReal: worldState.environment.real,
      renderFallback: worldState.render.fallback,
      terrainCollisionEncoding: worldState.terrainCollision?.encoding ?? null,
      terrainCollisionUsable:
        worldState.terrainCollision?.usable === true,
    };
    await captureScreenshot(page, screenshots, RF_W077_SCREENSHOTS[4]);
    witness.assertions
      .lobbyCtaCreatesSingleTicketAndEntersServerDerivedZone = true;

    const onlineToken = await page.evaluate(
      (key) => localStorage.getItem(key),
      storageKey,
    );
    assert.ok(onlineToken);
    const onlineDelete = await api(
      baseUrl,
      `/api/characters/${primaryCharacterId}`,
      {
        method: 'DELETE',
        token: onlineToken,
      },
    );
    assert.equal(onlineDelete.status, 409);
    assert.equal(onlineDelete.data?.error?.code, 'CHARACTER_ONLINE');
    const rosterDuringOnlineDelete = await api(baseUrl, '/api/characters', {
      token: onlineToken,
    });
    assert.equal(rosterDuringOnlineDelete.status, 200);
    assert.ok(
      rosterDuringOnlineDelete.data.characters.some(
        (row) => String(row.id) === String(primaryCharacterId),
      ),
    );
    witness.steps.onlineDeletion = {
      status: onlineDelete.status,
      code: onlineDelete.data.error.code,
      characterStillPresent: true,
    };
    witness.assertions.onlineDeletionReturns409AndKeepsCharacter = true;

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
    await waitUntil(() => !app.hub.isCharacterOnline(Number(primaryCharacterId)));
    await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '299',
      actorId: primaryCharacterId,
    });

    const finalCard = cardByName(page, primaryCharacterName);
    await finalCard.locator('.delete-character-button').click();
    await deleteDialog.waitFor({ state: 'visible', timeout: 10_000 });
    await page.locator('#confirmDeleteCharacter').click();
    await finalCard.waitFor({ state: 'detached', timeout: 15_000 });
    await page.locator('.empty-roster').waitFor({
      state: 'visible',
      timeout: 10_000,
    });
    assert.equal(await page.locator('#characterList .character-card').count(), 0);
    assert.equal(await page.locator('#lobbyStageEnter').isDisabled(), true);
    assert.equal(await page.locator('#lobbyStageName').textContent(), '等待选择角色');
    const rosterAfterFinalDelete = await api(baseUrl, '/api/characters', {
      token: onlineToken,
    });
    assert.deepEqual(rosterAfterFinalDelete.data.characters, []);

    await waitForLoginLobby(page);
    await page.locator('.empty-roster').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    assert.equal(await page.locator('#characterList .character-card').count(), 0);
    const reloginToken = await page.evaluate(
      (key) => localStorage.getItem(key),
      storageKey,
    );
    assert.ok(reloginToken);
    const persistedEmptyRoster = await api(baseUrl, '/api/characters', {
      token: reloginToken,
    });
    assert.equal(persistedEmptyRoster.status, 200);
    assert.deepEqual(persistedEmptyRoster.data.characters, []);
    witness.steps.offlineDeletion = {
      deletedCharacterId: Number(primaryCharacterId),
      rosterEmptyAfterDelete: true,
      rosterEmptyAfterRelogin: true,
      stageResetToIdle: true,
    };

    witness.diagnostics = {
      consoleErrors: [...diagnostics.consoleErrors],
      pageErrors: [...diagnostics.pageErrors],
      requestFailures: [...diagnostics.requestFailures],
      unexpectedResponses: [...diagnostics.failedResponses],
      clean: diagnostics.consoleErrors.length === 0
        && diagnostics.pageErrors.length === 0
        && diagnostics.requestFailures.length === 0
        && diagnostics.failedResponses.length === 0
        && serverErrors.length === 0,
    };
    witness.serverErrors = [...serverErrors];
    assert.deepEqual(witness.diagnostics.consoleErrors, []);
    assert.deepEqual(witness.diagnostics.pageErrors, []);
    assert.deepEqual(witness.diagnostics.requestFailures, []);
    assert.deepEqual(witness.diagnostics.unexpectedResponses, []);
    assert.deepEqual(witness.serverErrors, []);
    assert.equal(witness.diagnostics.clean, true);
    witness.assertions
      .offlineDeletionPersistsAndDiagnosticsClean = true;
    assert.equal(
      Object.values(witness.assertions).every(Boolean),
      true,
      JSON.stringify(witness.assertions),
    );
    witness.status = 'passed';
    witness.finishedAt = new Date().toISOString();
    return { witness, screenshots };
  } catch (error) {
    witness.finishedAt = new Date().toISOString();
    witness.error = error?.stack || error?.message || String(error);
    witness.diagnostics = diagnostics
      ? {
          consoleErrors: [...diagnostics.consoleErrors],
          pageErrors: [...diagnostics.pageErrors],
          requestFailures: [...diagnostics.requestFailures],
          unexpectedResponses: [...diagnostics.failedResponses],
          clean: false,
        }
      : witness.diagnostics;
    witness.serverErrors = [...serverErrors];
    fs.mkdirSync(outputDirectory, { recursive: true });
    fs.writeFileSync(
      path.join(outputDirectory, 'browser-witness.json'),
      stableJson(witness),
    );
    throw error;
  } finally {
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
  }
}

function writePassingArtifacts(witness, screenshots) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  const contentBuffers = Object.fromEntries(
    screenshots.map((row) => [
      row.path,
      fs.readFileSync(path.join(outputDirectory, ...row.path.split('/'))),
    ]),
  );
  const artifacts = buildRfW077Artifacts({
    rootDirectory: repoRoot,
    e189Directory,
    witness,
    contentBuffers,
  });
  fs.writeFileSync(
    path.join(outputDirectory, 'browser-witness.json'),
    stableJson(witness),
  );
  fs.writeFileSync(
    path.join(outputDirectory, 'audit-matrix.json'),
    artifacts.matrixText,
  );
  fs.writeFileSync(
    path.join(outputDirectory, 'report.md'),
    artifacts.reportText,
  );
  fs.writeFileSync(
    path.join(outputDirectory, 'manifest.json'),
    artifacts.manifestText,
  );
  const readback = verifyRfW077Artifacts({
    rootDirectory: repoRoot,
    e189Directory,
    outputDirectory,
  });
  assert.deepEqual(readback.mismatches, []);
  return readback;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(helpText());
    return;
  }
  if (!options.write) {
    const result = verifyRfW077Artifacts({
      rootDirectory: repoRoot,
      e189Directory,
      outputDirectory,
    });
    if (result.mismatches.length > 0) {
      process.stderr.write(`${JSON.stringify(result.mismatches, null, 2)}\n`);
      process.exitCode = 1;
      return;
    }
    process.stdout.write(`${JSON.stringify({
      mode: 'readback',
      output: path.relative(repoRoot, outputDirectory).replaceAll('\\', '/'),
      ...result.summary,
    }, null, 2)}\n`);
    return;
  }
  const { witness, screenshots } = await runBrowserAudit();
  const readback = writePassingArtifacts(witness, screenshots);
  process.stdout.write(`${JSON.stringify({
    mode: 'write',
    output: path.relative(repoRoot, outputDirectory).replaceAll('\\', '/'),
    ...readback.summary,
  }, null, 2)}\n`);
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(scriptPath)
) {
  main().catch((error) => {
    process.stderr.write(
      `[qa-rf-w077] ERROR: ${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
