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
const reportJsonPath = path.join(outputDir, 'equipment-view-report.json');
const reportMarkdownPath = path.join(outputDir, 'equipment-view-report.md');
const screenshots = {
  baseline: path.join(outputDir, 'equipment-view-baseline.png'),
  focused: path.join(outputDir, 'equipment-view-focused.png'),
  reset: path.join(outputDir, 'equipment-view-reset.png'),
};
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const targetZoneId = '499';
const targetSpawn = { x: 12500, y: 9500 };
const crop = {
  x: 330,
  y: 110,
  width: 680,
  height: 680,
};
const suffix = Date.now().toString().slice(-8);
const username = `equipview${suffix}`;
const password = 'EquipmentView-2026!';
const characterName = `装备近景${suffix.slice(-3)}`;
const serverErrors = [];
const fixtureItem = {
  itemId: 1039,
  name: '节锤',
  equipSlot: 'weapon_2hand',
  modelId: 135,
  textureId: 49,
  expectedBone: 'Dummy_weapon_r',
};

const app = createApplication({
  dbPath: ':memory:',
  host: '127.0.0.1',
  port: 0,
  random: () => 0.5,
  mobRandom: () => 0.5,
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
const diagnostics = {
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  failedResponses: [],
};
const report = {
  startedAt: new Date().toISOString(),
  environment: {
    node: process.version,
    browser: chromePath,
    renderer: 'chromium-swiftshader',
  },
  account: { username, characterName },
  fixture: {
    database: ':memory:',
    targetZoneId,
    targetSpawn,
    item: fixtureItem,
  },
  observations: {},
  crop,
  assertions: {},
  diagnostics,
  serverErrors,
  artifacts: Object.fromEntries(
    Object.entries(screenshots).map(([name, filePath]) => [
      name,
      path.basename(filePath),
    ]),
  ),
};
let browser = null;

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
    throw new Error(
      `${method} ${endpoint}: ${response.status} ${data.error?.code}`,
    );
  }
  return data;
}

function activeConnection(characterId) {
  return Array.from(app.hub.connections).reverse().find((connection) => (
    connection.state === 'active'
    && connection.entity?.id === characterId
  ));
}

async function captureViewState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const drawer = document.querySelector('#gameDrawer');
    const raw = canvas?.dataset.characterAssets;
    const assets = raw ? JSON.parse(raw) : null;
    return {
      canvasEquipmentView: canvas?.dataset.equipmentView ?? null,
      drawerVisible: drawer ? !drawer.hidden : false,
      drawerTitle: document.querySelector('#drawerTitle')?.textContent?.trim()
        ?? null,
      summary: document.querySelector('.equipment-view-summary')?.textContent
        ?.replace(/\s+/g, ' ').trim() ?? null,
      focusPressed: document.querySelector(
        '[data-equipment-view="focus"]',
      )?.getAttribute('aria-pressed') ?? null,
      resetPressed: document.querySelector(
        '[data-equipment-view="reset"]',
      )?.getAttribute('aria-pressed') ?? null,
      equipmentView: assets?.equipmentView ?? null,
      camera: assets?.camera ?? null,
      render: assets?.render ?? null,
      equipmentMeshes: assets?.equipmentMeshes ?? [],
    };
  });
}

async function waitForAttachmentState(page) {
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#gameCanvas');
    const raw = canvas?.dataset.characterAssets;
    if (!raw) return false;
    const assets = JSON.parse(raw);
    const render = assets.render ?? {};
    const mesh = (assets.equipmentMeshes ?? []).find((entry) => (
      entry.modelId === 135
      && entry.textureId === 49
      && entry.status === 'ready'
      && entry.hasGpu === true
      && entry.error === null
    ));
    return render.real >= 1
      && render.fallback === 0
      && render.loading === 0
      && render.selfAttachmentMeshes === 1
      && render.selfAttachmentLoading === 0
      && render.selfAttachmentErrors === 0
      && render.attachmentMeshes === 1
      && render.attachmentLoading === 0
      && Object.keys(render.attachmentErrors ?? {}).length === 0
      && Boolean(mesh)
      && render.attachmentBones?.Dummy_weapon_r === 1;
  }, null, { timeout: 45_000 });
}

async function closeEnough(left, right, tolerance) {
  return Number.isFinite(Number(left))
    && Number.isFinite(Number(right))
    && Math.abs(Number(left) - Number(right)) <= tolerance;
}

async function captureViewStateAndScreenshot(page, key) {
  const state = await captureViewState(page);
  const buffer = await page.screenshot({ path: screenshots[key] });
  return { state, buffer };
}

async function analyzeScreenshots(page, left, right) {
  return page.evaluate(async ({ leftBase64, rightBase64, region }) => {
    async function loadPixels(base64) {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const bitmap = await createImageBitmap(new Blob([bytes], {
        type: 'image/png',
      }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(bitmap, 0, 0);
      return context.getImageData(
        region.x,
        region.y,
        region.width,
        region.height,
      );
    }
    const before = await loadPixels(leftBase64);
    const after = await loadPixels(rightBase64);
    let changedPixels = 0;
    let stronglyChangedPixels = 0;
    let totalAbsoluteDelta = 0;
    let maximumChannelDelta = 0;
    for (let pixel = 0; pixel < region.width * region.height; pixel += 1) {
      const offset = pixel * 4;
      let changed = false;
      let stronglyChanged = false;
      for (let channel = 0; channel < 3; channel += 1) {
        const delta = Math.abs(
          before.data[offset + channel] - after.data[offset + channel],
        );
        totalAbsoluteDelta += delta;
        maximumChannelDelta = Math.max(maximumChannelDelta, delta);
        if (delta > 18) changed = true;
        if (delta > 40) stronglyChanged = true;
      }
      if (changed) changedPixels += 1;
      if (stronglyChanged) stronglyChangedPixels += 1;
    }
    const totalPixels = region.width * region.height;
    return {
      crop: region,
      totalPixels,
      changedPixels,
      stronglyChangedPixels,
      changedPixelRatio: changedPixels / totalPixels,
      meanAbsoluteChannelDelta: totalAbsoluteDelta / (totalPixels * 3),
      maximumChannelDelta,
    };
  }, {
    leftBase64: left.toString('base64'),
    rightBase64: right.toString('base64'),
    region: crop,
  });
}

try {
  fs.mkdirSync(outputDir, { recursive: true });
  const registration = await api('/api/register', {
    method: 'POST',
    body: {
      username,
      displayName: `装备近景${suffix.slice(-3)}`,
      password,
    },
  });
  const token = registration.token;
  const created = await api('/api/characters', {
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
  const character = created.character;
  for (const slot of [
    'weapon_L',
    'weapon_R',
    'weapon_2hand',
    'weapon_range',
    'weapon_ammo',
  ]) {
    app.database.unequipInventorySlot(character.id, slot);
  }
  const existingIds = new Set(
    app.database.getInventory(character.id).map((row) => row.id),
  );
  app.database.addInventoryItems(
    character.id,
    [{ itemKey: String(fixtureItem.itemId), quantity: 1 }],
    { [String(fixtureItem.itemId)]: { stackable: false, maxStack: 1 } },
    24,
  );
  const addedRow = app.database.getInventory(character.id).find((row) => (
    !existingIds.has(row.id) && Number(row.item_key) === fixtureItem.itemId
  ));
  assert.ok(addedRow, '测试物品 1039 未写入背包');
  app.database.db.prepare(
    `UPDATE characters
     SET world_id = ?, x = ?, y = ?, level = 80, version = version + 1,
         saved_at = ?
     WHERE id = ?`,
  ).run(
    targetZoneId,
    targetSpawn.x,
    targetSpawn.y,
    Date.now(),
    character.id,
  );
  await api('/api/inventory/equip', {
    method: 'POST',
    token,
    body: {
      characterId: character.id,
      inventoryItemId: addedRow.id,
      equipSlot: fixtureItem.equipSlot,
    },
  });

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
    diagnostics.failedRequests.push(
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

  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  const card = page.locator('#characterList .character-card').filter({
    hasText: characterName,
  });
  await card.waitFor({ state: 'visible', timeout: 15_000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 15_000 });
  await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 60_000 });
  await waitForAttachmentState(page);

  await page.locator('.dock-actions [data-drawer="character"]').click();
  await page.locator('#gameDrawer').waitFor({ state: 'visible', timeout: 10_000 });
  await page.locator('[data-equipment-view="focus"]').waitFor({
    state: 'visible',
    timeout: 10_000,
  });
  await page.waitForTimeout(900);
  const baseline = await captureViewStateAndScreenshot(page, 'baseline');
  const connectionBefore = activeConnection(character.id);
  assert.ok(connectionBefore, '进入世界后不存在当前角色权威连接');

  await page.locator('[data-equipment-view="focus"]').click();
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#gameCanvas');
    if (canvas?.dataset.equipmentView !== 'focused') return false;
    const raw = canvas.dataset.characterAssets;
    if (!raw) return false;
    return JSON.parse(raw).equipmentView?.active === true;
  }, null, { timeout: 10_000 });
  await page.waitForTimeout(900);
  const focused = await captureViewStateAndScreenshot(page, 'focused');

  await page.locator('[data-equipment-view="reset"]').click();
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#gameCanvas');
    if (canvas?.dataset.equipmentView !== 'default') return false;
    const raw = canvas.dataset.characterAssets;
    if (!raw) return false;
    return JSON.parse(raw).equipmentView?.active === false;
  }, null, { timeout: 10_000 });
  await page.waitForTimeout(900);
  const reset = await captureViewStateAndScreenshot(page, 'reset');

  const baselineToFocused = await analyzeScreenshots(
    page,
    baseline.buffer,
    focused.buffer,
  );
  const focusedToReset = await analyzeScreenshots(
    page,
    focused.buffer,
    reset.buffer,
  );
  const baselineToReset = await analyzeScreenshots(
    page,
    baseline.buffer,
    reset.buffer,
  );

  report.observations = {
    baseline: baseline.state,
    focused: focused.state,
    reset: reset.state,
    pixels: {
      baselineToFocused,
      focusedToReset,
      baselineToReset,
    },
    activeConnection: {
      characterId: connectionBefore.entity?.id ?? null,
      state: connectionBefore.state,
    },
  };

  assert.equal(baseline.state.drawerVisible, true);
  assert.equal(baseline.state.drawerTitle, '角色');
  assert.match(baseline.state.summary, /已穿戴 [1-9]\d* 件/);
  assert.match(baseline.state.summary, /1 件装备外观已显示/);
  assert.match(
    baseline.state.summary,
    /外观：.*节锤/,
    '装备近景摘要应列出真实挂载的装备名称',
  );
  assert.equal(baseline.state.canvasEquipmentView, 'default');
  assert.equal(baseline.state.equipmentView.active, false);
  assert.equal(baseline.state.focusPressed, 'false');
  assert.equal(baseline.state.resetPressed, 'true');
  assert.equal(baseline.state.render.real >= 1, true);
  assert.equal(baseline.state.render.selfAttachmentMeshes, 1);
  assert.equal(baseline.state.render.selfEquipmentHighlight, 0.64);
  assert.equal(baseline.state.render.attachmentBones.Dummy_weapon_r, 1);

  const focusedView = focused.state.equipmentView;
  const focusedCamera = focused.state.camera;
  assert.equal(focused.state.canvasEquipmentView, 'focused');
  assert.equal(focusedView.active, true);
  assert.equal(focused.state.focusPressed, 'true');
  assert.equal(focused.state.resetPressed, 'false');
  assert.equal(focused.state.render.selfAttachmentMeshes, 1);
  assert.equal(focused.state.render.selfEquipmentHighlight, 0.82);
  assert.equal(
    await closeEnough(focusedCamera.distance, focusedView.spec.distance, 0.25),
    true,
    `近景距离未对齐规格：${focusedCamera.distance} vs ${focusedView.spec.distance}`,
  );
  assert.equal(
    await closeEnough(focusedCamera.pitch, focusedView.spec.pitch, 0.01),
    true,
    `近景俯仰未对齐规格：${focusedCamera.pitch} vs ${focusedView.spec.pitch}`,
  );
  assert.equal(
    await closeEnough(
      focusedCamera.heightOffset,
      focusedView.spec.heightOffset,
      0.25,
    ),
    true,
    `近景高度未对齐规格：${focusedCamera.heightOffset} vs ${focusedView.spec.heightOffset}`,
  );
  assert.ok(
    focusedCamera.distance < baseline.state.camera.distance * 0.65,
    `近景距离未明显拉近：${baseline.state.camera.distance} -> ${focusedCamera.distance}`,
  );

  const resetView = reset.state.equipmentView;
  assert.equal(reset.state.canvasEquipmentView, 'default');
  assert.equal(resetView.active, false);
  assert.equal(reset.state.focusPressed, 'false');
  assert.equal(reset.state.resetPressed, 'true');
  for (const property of ['distance', 'pitch', 'heightOffset', 'yaw']) {
    assert.equal(
      await closeEnough(reset.state.camera[property], baseline.state.camera[property], 0.05),
      true,
      `复位镜头 ${property} 未恢复：${baseline.state.camera[property]} -> ${reset.state.camera[property]}`,
    );
  }
  assert.ok(
    baselineToFocused.changedPixels > baselineToReset.changedPixels * 2,
    `近景画面变化不足：${baselineToFocused.changedPixels} vs 基线 ${baselineToReset.changedPixels}`,
  );
  assert.ok(
    baselineToFocused.stronglyChangedPixels >= 1000,
    `近景强变化像素不足：${baselineToFocused.stronglyChangedPixels}`,
  );
  assert.ok(
    focusedToReset.changedPixels > baselineToReset.changedPixels * 2,
    `复位画面变化不足：${focusedToReset.changedPixels} vs 基线 ${baselineToReset.changedPixels}`,
  );
  assert.ok(
    focusedToReset.stronglyChangedPixels >= 1000,
    `复位强变化像素不足：${focusedToReset.stronglyChangedPixels}`,
  );

  assert.equal(diagnostics.consoleErrors.length, 0);
  assert.equal(diagnostics.pageErrors.length, 0);
  assert.equal(diagnostics.failedRequests.length, 0);
  assert.equal(diagnostics.failedResponses.length, 0);
  assert.equal(serverErrors.length, 0);
  assert.equal(activeConnection(character.id)?.entity?.id, character.id);

  report.assertions = {
    characterHasRealEquippedHammerOnGpu: true,
    characterDrawerShowsEquipmentViewControls: true,
    characterDrawerListsRealAttachmentName: true,
    equipmentUsesIndependentReadableHighlight: true,
    focusButtonEntersEquipmentView: true,
    focusedCameraMatchesEquipmentSpec: true,
    focusScreenshotShowsLargePixelDelta: true,
    resetButtonRestoresPreviousCamera: true,
    resetScreenshotReturnsToBaselineView: true,
    noBrowserOrServerErrors: true,
  };
  report.status = 'passed';
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(reportMarkdownPath, [
    '# 装备近景 UI 浏览器验收',
    '',
    `- 结果：**PASS**（${report.finishedAt}）`,
    '- 环境：进程内应用 + `:memory:` SQLite，独立账号与角色。',
    '- 角色：真实 `1039 节锤`（模型 135 / 纹理 49）挂到 `Dummy_weapon_r`，GPU ready。',
    '- 流程：进入 Zone 499 → 打开角色抽屉 → 点击“近景查看装备” → 点击“复位镜头”。',
    `- 镜头：默认距离 \`${Number(baseline.state.camera.distance).toFixed(1)}\`，近景距离 \`${Number(focusedCamera.distance).toFixed(1)}\`，俯仰 \`${Number(focusedCamera.pitch).toFixed(3)}\`，高度偏移 \`${Number(focusedCamera.heightOffset).toFixed(1)}\`。`,
    `- 像素：默认→近景变化 ${baselineToFocused.changedPixels}（强变化 ${baselineToFocused.stronglyChangedPixels}）；近景→复位变化 ${focusedToReset.changedPixels}（强变化 ${focusedToReset.stronglyChangedPixels}）；默认→复位基线漂移 ${baselineToReset.changedPixels}。`,
    `- 截图：\`${Object.values(report.artifacts).join('`、`')}\`。`,
    '',
  ].join('\n'));
  console.log(JSON.stringify({
    ok: true,
    report: reportJsonPath,
    assertions: report.assertions,
    focusedCamera,
    pixels: report.observations.pixels,
  }, null, 2));
} catch (error) {
  report.status = 'failed';
  report.error = error?.stack || error?.message || String(error);
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  console.error(JSON.stringify({
    ok: false,
    report: reportJsonPath,
    error: report.error,
  }, null, 2));
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  await app.close().catch(() => {});
}
