import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { isMobHostile } from '../src/gameplay-engine.js';
import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.join(projectRoot, 'output', 'playwright');
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ATLAS_00_FILE = /^(?:0003|0074|0093)_00\.png$/;
const READABILITY_MODE = 'web-replica-readable-vfx-v2';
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
  audioResponses: [],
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

function decodePng(buffer, label = 'PNG') {
  assert.ok(
    Buffer.isBuffer(buffer) && buffer.subarray(0, 8).equals(PNG_SIGNATURE),
    `${label} 不是有效 PNG`,
  );
  let offset = 8;
  let header = null;
  const compressed = [];
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    assert.ok(dataEnd + 4 <= buffer.length, `${label} 数据块越界`);
    if (type === 'IHDR') {
      header = {
        width: buffer.readUInt32BE(dataStart),
        height: buffer.readUInt32BE(dataStart + 4),
        bitDepth: buffer[dataStart + 8],
        colorType: buffer[dataStart + 9],
        compression: buffer[dataStart + 10],
        filter: buffer[dataStart + 11],
        interlace: buffer[dataStart + 12],
      };
    } else if (type === 'IDAT') {
      compressed.push(buffer.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }
  assert.ok(header, `${label} 缺少 IHDR`);
  assert.equal(header.bitDepth, 8, `${label} 仅支持 8-bit PNG`);
  assert.equal(header.compression, 0, `${label} 压缩方式无效`);
  assert.equal(header.filter, 0, `${label} 行过滤方式无效`);
  assert.equal(header.interlace, 0, `${label} 仅支持非隔行 PNG`);
  assert.ok(
    header.colorType === 2 || header.colorType === 6,
    `${label} 仅支持 RGB/RGBA PNG，收到 ${header.colorType}`,
  );

  const bytesPerPixel = header.colorType === 6 ? 4 : 3;
  const stride = header.width * bytesPerPixel;
  const inflated = inflateSync(Buffer.concat(compressed));
  assert.equal(
    inflated.length,
    (stride + 1) * header.height,
    `${label} 像素数据长度不符`,
  );

  const rgba = Buffer.alloc(header.width * header.height * 4);
  let previous = Buffer.alloc(stride);
  const paeth = (left, above, upperLeft) => {
    const estimate = left + above - upperLeft;
    const leftDistance = Math.abs(estimate - left);
    const aboveDistance = Math.abs(estimate - above);
    const upperLeftDistance = Math.abs(estimate - upperLeft);
    if (leftDistance <= aboveDistance && leftDistance <= upperLeftDistance) {
      return left;
    }
    return aboveDistance <= upperLeftDistance ? above : upperLeft;
  };

  for (let row = 0; row < header.height; row += 1) {
    const rowStart = row * (stride + 1);
    const filterType = inflated[rowStart];
    const current = Buffer.alloc(stride);
    for (let byte = 0; byte < stride; byte += 1) {
      const raw = inflated[rowStart + 1 + byte];
      const left = byte >= bytesPerPixel ? current[byte - bytesPerPixel] : 0;
      const above = row > 0 ? previous[byte] : 0;
      const upperLeft = row > 0 && byte >= bytesPerPixel
        ? previous[byte - bytesPerPixel]
        : 0;
      let predictor = 0;
      if (filterType === 1) predictor = left;
      else if (filterType === 2) predictor = above;
      else if (filterType === 3) predictor = Math.floor((left + above) / 2);
      else if (filterType === 4) predictor = paeth(left, above, upperLeft);
      else assert.equal(filterType, 0, `${label} 含未知 PNG 行过滤 ${filterType}`);
      current[byte] = (raw + predictor) & 0xff;
    }
    const targetRow = row * header.width * 4;
    for (let x = 0; x < header.width; x += 1) {
      const source = x * bytesPerPixel;
      const target = targetRow + x * 4;
      rgba[target] = current[source];
      rgba[target + 1] = current[source + 1];
      rgba[target + 2] = current[source + 2];
      rgba[target + 3] = bytesPerPixel === 4 ? current[source + 3] : 255;
    }
    previous = current;
  }
  return {
    width: header.width,
    height: header.height,
    data: rgba,
  };
}

function analyzeFeedbackPixels(before, after) {
  assert.equal(before.width, after.width, '前后截图宽度不一致');
  assert.equal(before.height, after.height, '前后截图高度不一致');
  const totalPixels = before.width * before.height;
  let changedPixels = 0;
  let stronglyChangedPixels = 0;
  let nearBlackCoverPixels = 0;
  let totalAbsoluteDelta = 0;
  let maximumChannelDelta = 0;
  for (let pixel = 0; pixel < totalPixels; pixel += 1) {
    const offset = pixel * 4;
    const beforeMax = Math.max(
      before.data[offset],
      before.data[offset + 1],
      before.data[offset + 2],
    );
    const afterMax = Math.max(
      after.data[offset],
      after.data[offset + 1],
      after.data[offset + 2],
    );
    let pixelDelta = 0;
    for (let channel = 0; channel < 3; channel += 1) {
      const delta = Math.abs(
        before.data[offset + channel] - after.data[offset + channel],
      );
      totalAbsoluteDelta += delta;
      pixelDelta = Math.max(pixelDelta, delta);
      maximumChannelDelta = Math.max(maximumChannelDelta, delta);
    }
    if (pixelDelta > 18) changedPixels += 1;
    if (pixelDelta > 40) stronglyChangedPixels += 1;
    if (
      pixelDelta > 24
      && afterMax <= 26
      && beforeMax >= 42
    ) {
      nearBlackCoverPixels += 1;
    }
  }
  return {
    width: before.width,
    height: before.height,
    totalPixels,
    changedPixels,
    stronglyChangedPixels,
    changedPixelRatio: Number((changedPixels / totalPixels).toFixed(6)),
    stronglyChangedPixelRatio: Number(
      (stronglyChangedPixels / totalPixels).toFixed(6),
    ),
    meanAbsoluteChannelDelta: Number(
      (totalAbsoluteDelta / (totalPixels * 3)).toFixed(4),
    ),
    maximumChannelDelta,
    nearBlackCoverPixels,
    nearBlackCoverRatioOfChanges: Number(
      (nearBlackCoverPixels / Math.max(1, changedPixels)).toFixed(4),
    ),
  };
}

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
    if (/\/api\/combat-art\/sounds\/[^/]+\.wav$/i.test(response.url())) {
      diagnostics.audioResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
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

  const waitForFeedbackClear = async (timeout = 6_500) => {
    await page.waitForFunction(() => (
      document.querySelectorAll('#combatFxLayer [data-active="true"]').length === 0
    ), null, { timeout });
  };

  const waitForPlayerFlashClear = async (timeout = 2_500) => {
    await page.waitForFunction(() => {
      const layer = document.querySelector('#playerDamageFlash');
      return !layer?.classList.contains('is-active')
        && !layer?.classList.contains('is-active-alt');
    }, null, { timeout });
  };

  const readPlayerHitState = async (actorId) => page.evaluate((selfId) => {
    const numericOpacity = (value) => {
      const number = Number.parseFloat(value);
      return Number.isFinite(number) ? number : 0;
    };
    const layer = document.querySelector('#playerDamageFlash');
    const number = document.querySelector('#playerDamageNumber');
    const hud = document.querySelector('.hud-character');
    const floats = Array.from(
      document.querySelectorAll(
        '#combatFxLayer [data-combat-slot="float"][data-active="true"]',
      ),
    ).filter((element) => element.dataset.actorId === selfId).map((element) => {
      const value = element.querySelector('.combat-float-value');
      const badge = element.querySelector('.combat-float-badge');
      return {
        tone: element.dataset.tone ?? '',
        phase: element.dataset.phase ?? '',
        text: value?.textContent ?? '',
        badge: badge?.textContent ?? '',
        opacity: numericOpacity(getComputedStyle(element).opacity),
        valueOpacity: numericOpacity(
          value ? getComputedStyle(value).opacity : 0,
        ),
      };
    });
    const vfx = Array.from(
      document.querySelectorAll(
        '#combatFxLayer [data-combat-slot="vfx"][data-active="true"]',
      ),
    ).filter((element) => element.dataset.actorId === selfId).map((element) => ({
      type: element.dataset.vfx ?? '',
      tone: element.dataset.tone ?? '',
      phase: element.dataset.phase ?? '',
      opacity: numericOpacity(getComputedStyle(element).opacity),
      beforeOpacity: numericOpacity(
        getComputedStyle(element, '::before').opacity,
      ),
    }));
    return {
      tone: layer?.dataset.tone ?? '',
      text: number?.textContent ?? '',
      activeClasses: layer
        ? Array.from(layer.classList).filter((name) => name.startsWith('is-'))
        : [],
      opacity: layer ? numericOpacity(getComputedStyle(layer).opacity) : 0,
      hudClasses: hud
        ? Array.from(hud.classList).filter((name) => name.startsWith('is-'))
        : [],
      floats,
      vfx,
    };
  }, String(actorId));

  const readMobileFeedbackLayout = async (actorId) => page.evaluate((id) => {
    const rectOf = (element) => {
      const rect = element.getBoundingClientRect();
      return {
        x: Number(rect.x.toFixed(1)),
        y: Number(rect.y.toFixed(1)),
        width: Number(rect.width.toFixed(1)),
        height: Number(rect.height.toFixed(1)),
        centerX: Number((rect.x + rect.width / 2).toFixed(1)),
        centerY: Number((rect.y + rect.height / 2).toFixed(1)),
      };
    };
    const float = Array.from(
      document.querySelectorAll(
        '#combatFxLayer [data-combat-slot="float"][data-active="true"]',
      ),
    ).find((element) => element.dataset.actorId === id) ?? null;
    const vfx = Array.from(
      document.querySelectorAll(
        '#combatFxLayer [data-combat-slot="vfx"][data-active="true"]',
      ),
    ).find((element) => element.dataset.actorId === id) ?? null;
    const floatValue = float?.querySelector('.combat-float-value') ?? null;
    const floatBadge = float?.querySelector('.combat-float-badge') ?? null;
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      float: float
        ? {
            rect: rectOf(float),
            fontSize: getComputedStyle(floatValue ?? float).fontSize,
            badgeFontSize: floatBadge
              ? getComputedStyle(floatBadge).fontSize
              : '',
          }
        : null,
      vfx: vfx
        ? {
            rect: rectOf(vfx),
            width: getComputedStyle(vfx).width,
            height: getComputedStyle(vfx).height,
          }
        : null,
    };
  }, String(actorId));

  const createFeedbackCrop = async (targetId) => {
    const box = await page.locator(
      `#nameplateLayer .nameplate[data-actor-id="${targetId}"]`,
    ).boundingBox();
    assert.ok(box, '无法取得目标名牌位置以截取战斗反馈画面');
    const viewport = page.viewportSize();
    assert.ok(viewport, '浏览器视口不可用');
    const width = Math.min(760, viewport.width);
    const height = Math.min(520, viewport.height);
    const anchorX = box.x + box.width / 2;
    const x = Math.max(0, Math.min(
      viewport.width - width,
      Math.round(anchorX - width / 2),
    ));
    const y = Math.max(0, Math.min(
      viewport.height - height,
      Math.round(box.y - height * 0.6),
    ));
    return { x, y, width, height };
  };

  const captureFeedbackShot = async (name, crop) => {
    const screenshotPath = path.join(outputDir, name);
    const buffer = await page.screenshot({ path: screenshotPath, clip: crop });
    return {
      artifact: name,
      buffer,
      pixels: decodePng(buffer, name),
    };
  };

  const waitForFeedbackPaint = async (
    targetId,
    { vfxType = null, minOpacity = 0.35, timeout = 4_000 } = {},
  ) => {
    await page.waitForFunction(({
      targetId: actorId,
      type,
      threshold,
    }) => {
      const floats = Array.from(
        document.querySelectorAll(
          '#combatFxLayer [data-combat-slot="float"][data-active="true"]',
        ),
      ).filter((element) => element.dataset.actorId === actorId);
      const floatPainted = floats.some((element) => {
        const value = element.querySelector('.combat-float-value');
        if (!value) return false;
        const style = getComputedStyle(value);
        return style.visibility !== 'hidden'
          && Number.parseFloat(style.opacity) >= threshold;
      });
      const vfxElements = Array.from(
        document.querySelectorAll(
          '#combatFxLayer [data-combat-slot="vfx"][data-active="true"]',
        ),
      ).filter((element) => !type || element.dataset.vfx === type);
      const vfxPainted = vfxElements.some((element) => {
        const before = getComputedStyle(element, '::before');
        const after = getComputedStyle(element, '::after');
        return Math.max(
          Number.parseFloat(before.opacity) || 0,
          Number.parseFloat(after.opacity) || 0,
        ) >= threshold;
      });
      return floatPainted && vfxPainted;
    }, {
      targetId: String(targetId),
      type: vfxType,
      threshold: minOpacity,
    }, { timeout });
  };

  const waitForArtStage = async (
    stage,
    { actorId = null, minOpacity = 0.35, timeout = 6_000 } = {},
  ) => {
    await page.waitForFunction(({
      artStage,
      actor,
      threshold,
    }) => Array.from(
      document.querySelectorAll(
        '#combatFxLayer [data-combat-slot="vfx"][data-active="true"]',
      ),
    ).some((element) => {
      if (element.dataset.artStage !== artStage) return false;
      if (actor !== null && element.dataset.actorId !== actor) return false;
      const before = getComputedStyle(element, '::before');
      return getComputedStyle(element).visibility !== 'hidden'
        && Number.parseFloat(before.opacity) >= threshold;
    }), {
      artStage: stage,
      actor: actorId === null ? null : String(actorId),
      threshold: minOpacity,
    }, { timeout });
  };

  const readFeedbackVisualState = async (targetId) => page.evaluate(
    (actorId) => {
      const numericOpacity = (value) => {
        const number = Number.parseFloat(value);
        return Number.isFinite(number) ? number : 0;
      };
      const rectOf = (element) => {
        const rect = element.getBoundingClientRect();
        return {
          x: Number(rect.x.toFixed(1)),
          y: Number(rect.y.toFixed(1)),
          width: Number(rect.width.toFixed(1)),
          height: Number(rect.height.toFixed(1)),
        };
      };
      const pseudoOf = (element, pseudo) => {
        const style = getComputedStyle(element, pseudo);
        return {
          display: style.display,
          content: style.content,
          visibility: style.visibility,
          opacity: numericOpacity(style.opacity),
          animationName: style.animationName,
          animationDuration: style.animationDuration,
          animationDelay: style.animationDelay,
          transform: style.transform,
          backgroundImage: style.backgroundImage,
          backgroundSize: style.backgroundSize,
          backgroundPosition: style.backgroundPosition,
          mixBlendMode: style.mixBlendMode,
          filter: style.filter,
        };
      };
      const floats = Array.from(
        document.querySelectorAll(
          '#combatFxLayer [data-combat-slot="float"][data-active="true"]',
        ),
      ).filter((element) => element.dataset.actorId === actorId).map((element) => {
        const style = getComputedStyle(element);
        const valueElement = element.querySelector('.combat-float-value');
        const badgeElement = element.querySelector('.combat-float-badge');
        const valueStyle = valueElement ? getComputedStyle(valueElement) : null;
        const badgeStyle = badgeElement ? getComputedStyle(badgeElement) : null;
        return {
          text: valueElement?.textContent ?? '',
          badge: badgeElement?.textContent ?? '',
          tone: element.dataset.tone ?? '',
          phase: element.dataset.phase ?? '',
          visualSource: element.dataset.visualSource ?? '',
          readability: element.dataset.readability ?? '',
          delayVariable: element.style.getPropertyValue('--combat-delay'),
          valueAnimationDelay: valueStyle?.animationDelay ?? '',
          badgeAnimationDelay: badgeStyle?.animationDelay ?? '',
          opacity: numericOpacity(style.opacity),
          visibility: style.visibility,
          animationName: style.animationName,
          rect: rectOf(element),
          valueOpacity: numericOpacity(valueStyle?.opacity),
          valueAnimationName: valueStyle?.animationName ?? '',
          badgeOpacity: numericOpacity(badgeStyle?.opacity),
          badgeAnimationName: badgeStyle?.animationName ?? '',
        };
      });
      const vfx = Array.from(
        document.querySelectorAll(
          '#combatFxLayer [data-combat-slot="vfx"][data-active="true"]',
        ),
      ).map((element) => {
        const style = getComputedStyle(element);
        return {
          type: element.dataset.vfx ?? '',
          skillId: element.dataset.skillId ?? null,
          tone: element.dataset.tone ?? '',
          actorId: element.dataset.actorId ?? '',
          artId: element.dataset.artId ?? null,
          artStage: element.dataset.artStage ?? null,
          artVisualId: element.dataset.artVisualId ?? null,
          artVisualSlot: element.dataset.artVisualSlot ?? null,
          visualSource: element.dataset.visualSource ?? '',
          readability: element.dataset.readability ?? '',
          magicAsset: element.dataset.magicAsset ?? null,
          magicFrameIndex: element.dataset.magicFrameIndex ?? null,
          animationDelay: style.animationDelay,
          opacity: numericOpacity(style.opacity),
          visibility: style.visibility,
          animationName: style.animationName,
          transform: style.transform,
          rect: rectOf(element),
          before: pseudoOf(element, '::before'),
          after: pseudoOf(element, '::after'),
        };
      });
      const nameplate = Array.from(
        document.querySelectorAll(
          '#nameplateLayer .nameplate[data-actor-id]',
        ),
      ).find((element) => element.dataset.actorId === actorId) ?? null;
      return {
        timestamp: performance.now(),
        readabilityMode: document.querySelector('#combatFxLayer')?.dataset.readability
          ?? '',
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        floats,
        vfx,
        nameplateRect: nameplate ? rectOf(nameplate) : null,
      };
    },
    String(targetId),
  );

  const magicFilesFromState = (state) => {
    const files = new Set();
    for (const effect of state.vfx ?? []) {
      if (effect.magicAsset) files.add(effect.magicAsset.toLowerCase());
      for (const image of [
        effect.before?.backgroundImage,
        effect.after?.backgroundImage,
      ]) {
        const matches = String(image ?? '').match(/[a-z0-9]+_\d{2}\.png/g) ?? [];
        for (const match of matches) files.add(match.toLowerCase());
      }
    }
    return Array.from(files).sort();
  };

  const assertPaintedFeedback = (
    state,
    label,
    { requireMagic = true, requireFloat = true } = {},
  ) => {
    assert.equal(
      state.readabilityMode,
      READABILITY_MODE,
      `${label} 战斗反馈层未标记可读性版本`,
    );
    if (requireFloat) {
      assert.ok(state.floats.length > 0, `${label} 没有激活的伤害跳字`);
      assert.ok(
        state.floats.every((entry) => (
          entry.opacity > 0
          && entry.valueOpacity > 0.15
          && entry.visibility !== 'hidden'
          && entry.readability === READABILITY_MODE
        )),
        `${label} 伤害跳字计算样式不可见`,
      );
    }
    const paintedVfx = state.vfx.filter((entry) => (
      entry.opacity > 0
      && entry.visibility !== 'hidden'
      && Math.max(entry.before.opacity, entry.after.opacity) > 0.15
      && entry.readability === READABILITY_MODE
    ));
    assert.ok(paintedVfx.length > 0, `${label} 没有实际绘制的技能特效`);
    if (requireMagic) {
      assert.ok(
        paintedVfx.some((entry) => (
          entry.magicAsset
          && entry.before.backgroundImage !== 'none'
        )),
        `${label} 未实际绘制原版魔法 PNG`,
      );
    }
    return paintedVfx;
  };

  const assertPixelFeedback = (diff, label) => {
    assert.ok(diff.changedPixels >= 240, `${label} 截图变化像素过少：${diff.changedPixels}`);
    assert.ok(
      diff.stronglyChangedPixels >= 80,
      `${label} 截图强变化像素过少：${diff.stronglyChangedPixels}`,
    );
    assert.ok(diff.maximumChannelDelta >= 45, `${label} 最大通道差过小`);
    assert.ok(
      diff.nearBlackCoverRatioOfChanges < 0.45,
      `${label} 疑似出现不透明黑块覆盖，比例 ${diff.nearBlackCoverRatioOfChanges}`,
    );
  };

  const assertNoAtlasAt00 = (state, label) => {
    const files = magicFilesFromState(state);
    const atlasFrames = files.filter((fileName) => ATLAS_00_FILE.test(fileName));
    assert.deepEqual(
      atlasFrames,
      [],
      `${label} 仍使用了不安全图集 _00 帧：${atlasFrames.join(', ')}`,
    );
    return files;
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

  const entryCameraYaw = await page.evaluate(() => {
    try {
      const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
      const assets = raw ? JSON.parse(raw) : null;
      return Number(assets?.camera?.yaw);
    } catch {
      return 0;
    }
  });
  const lookX = -Math.sin(Number.isFinite(entryCameraYaw) ? entryCameraYaw : 0);
  const lookY = -Math.cos(Number.isFinite(entryCameraYaw) ? entryCameraYaw : 0);
  const approachDistance = 180;
  const approachStartX = Number(target.x) - lookX * approachDistance;
  const approachStartY = Number(target.y) - lookY * approachDistance;
  connection.entity.x = approachStartX;
  connection.entity.y = approachStartY;
  connection.entity.dirX = 0;
  connection.entity.dirY = 0;
  connection.dirX = 0;
  connection.dirY = 0;
  connection.character.x = approachStartX;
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
  await waitForFeedbackClear();
  await delay(300);

  const basicCrop = await createFeedbackCrop(target.id);
  const basicBefore = await captureFeedbackShot(
    'combat-feedback-basic-before.png',
    basicCrop,
  );
  connection.entity.lastAttackAt = 0;
  app.hub.handleBasicAttack(connection, { targetId: target.id });
  try {
    await waitForFeedbackPaint(target.id, {
      vfxType: 'slash',
      minOpacity: 0.15,
      timeout: 3000,
    });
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
  await delay(12);
  const basicState = await readFeedbackVisualState(target.id);
  const basicAfter = await captureFeedbackShot(
    'combat-feedback-basic.png',
    basicCrop,
  );
  const basicPixelDiff = analyzeFeedbackPixels(
    basicBefore.pixels,
    basicAfter.pixels,
  );
  const basicPaintedVfx = assertPaintedFeedback(basicState, '普通攻击');
  assertPixelFeedback(basicPixelDiff, '普通攻击');
  const basicMagicFiles = assertNoAtlasAt00(basicState, '普通攻击');
  assert.ok(
    basicState.floats.some((entry) => /^-\d+$/.test(entry.text)),
    '普通攻击没有显示伤害数值',
  );
  assert.ok(
    basicState.vfx.some((entry) => entry.type === 'slash'),
    '普通攻击没有显示斩击特效',
  );
  const meleeMagic = basicPaintedVfx.find((entry) => (
    /0003_\d{2}\.png/.test(entry.magicAsset ?? '')
  ));
  if (meleeMagic) {
    assert.equal(
      meleeMagic.before.mixBlendMode,
      'screen',
      '0003 黑底原版帧必须使用 screen 混合，避免黑块覆盖场景',
    );
  }

  await waitForFeedbackClear();
  await delay(250);
  const fireCrop = await createFeedbackCrop(target.id);
  const fireBefore = await captureFeedbackShot(
    'combat-feedback-skill-before.png',
    fireCrop,
  );
  connection.entity.skillCooldowns = {};
  connection.entity.lastAttackAt = 0;
  connection.entity.mp = connection.entity.maxMp;
  app.hub.handleSkill(connection, { skillId: 20, targetId: target.id });
  await waitForArtStage('start', {
    actorId: connection.entity.id,
    minOpacity: 0.2,
    timeout: 3000,
  });
  await delay(15);
  const fireCastState = await readFeedbackVisualState(target.id);
  const fireCastShot = await captureFeedbackShot(
    'combat-feedback-skill.png',
    fireCrop,
  );
  const fireCastPixelDiff = analyzeFeedbackPixels(
    fireBefore.pixels,
    fireCastShot.pixels,
  );
  const fireCastPaintedVfx = assertPaintedFeedback(
    fireCastState,
    '舞动的火花施法阶段',
    { requireFloat: false },
  );
  assertPixelFeedback(fireCastPixelDiff, '舞动的火花施法阶段');
  const fireCastMagicFiles = assertNoAtlasAt00(
    fireCastState,
    '舞动的火花施法阶段',
  );
  assert.ok(
    fireCastState.floats.every((entry) => (
      entry.delayVariable === '2500ms'
      && Number.parseFloat(entry.valueAnimationDelay) === 2.5
      && entry.valueOpacity < 0.05
    )),
    '舞动的火花伤害跳字必须延迟到 Art 命中阶段显示',
  );
  assert.ok(
    fireCastPaintedVfx.some((entry) => (
      entry.artId === '31'
      && entry.artStage === 'start'
      && entry.artVisualId === '65'
      && entry.magicAsset === '0065_00.png'
    )),
    '舞动的火花施法阶段未绘制 Art 31 start / visual 65',
  );
  assert.ok(
    fireCastState.vfx.some((entry) => (
      entry.type === 'burst'
      && entry.skillId === '20'
      && entry.artId === '31'
      && entry.artStage === 'charge'
      && entry.artVisualId === '26'
      && entry.magicAsset === '0026_00.png'
    )),
    '舞动的火花蓄力阶段未映射 Art 31 charge / visual 26',
  );

  await waitForArtStage('hit', {
    actorId: target.id,
    minOpacity: 0.35,
    timeout: 6000,
  });
  await page.waitForFunction((targetId) => Array.from(
    document.querySelectorAll(
      '#combatFxLayer [data-combat-slot="float"][data-active="true"]',
    ),
  ).some((element) => {
    if (element.dataset.actorId !== targetId) return false;
    const value = element.querySelector('.combat-float-value');
    return value
      && Number.parseFloat(getComputedStyle(value).opacity) >= 0.35;
  }), target.id, { timeout: 2000 });
  await delay(25);
  const fireHitState = await readFeedbackVisualState(target.id);
  const fireHitShot = await captureFeedbackShot(
    'combat-feedback-skill-burst.png',
    fireCrop,
  );
  const fireHitPixelDiff = analyzeFeedbackPixels(
    fireBefore.pixels,
    fireHitShot.pixels,
  );
  const fireHitPaintedVfx = assertPaintedFeedback(
    fireHitState,
    '舞动的火花命中阶段',
  );
  assertPixelFeedback(fireHitPixelDiff, '舞动的火花命中阶段');
  const fireHitMagicFiles = assertNoAtlasAt00(
    fireHitState,
    '舞动的火花命中阶段',
  );
  assert.ok(
    fireHitState.floats.some((entry) => (
      entry.badge.length > 0
      && entry.valueOpacity > 0.15
      && /^-\d+$/.test(entry.text)
    )),
    '舞动的火花命中时没有显示伤害数值与技能徽章',
  );
  assert.ok(
    fireHitPaintedVfx.some((entry) => (
      entry.artId === '31'
      && entry.artStage === 'hit'
      && entry.artVisualId === '27'
      && entry.actorId === target.id
      && /^0027_\d{2}\.png$/.test(entry.magicAsset ?? '')
    )),
    '舞动的火花命中阶段未绘制 Art 31 hit / visual 27',
  );
  assert.ok(fireHitState.nameplateRect, '命中时目标名字牌必须可见');
  assert.ok(
    fireHitState.floats.some((entry) => (
      entry.rect.y + entry.rect.height <= fireHitState.nameplateRect.y + 2
    )),
    '伤害跳字必须位于目标名字牌上方，不能覆盖名字与等级',
  );
  const fireMagicFiles = Array.from(new Set([
    ...fireCastMagicFiles,
    ...fireHitMagicFiles,
  ])).sort();
  for (const expectedFrame of ['0065_00.png', '0026_00.png']) {
    assert.ok(
      fireMagicFiles.includes(expectedFrame),
      `舞动的火花缺少 Art 帧 ${expectedFrame}`,
    );
  }
  assert.ok(
    fireMagicFiles.some((fileName) => /^0027_\d{2}\.png$/.test(fileName)),
    '舞动的火花缺少 Art hit visual 27 帧',
  );
  for (const soundFile of ['fire_cast1.wav', 'fire_hit2.wav']) {
    assert.ok(
      diagnostics.audioResponses.some((entry) => (
        entry.status === 200
        && entry.url.endsWith(`/api/combat-art/sounds/${soundFile}`)
      )),
      `舞动的火花未加载 Art 音效 ${soundFile}`,
    );
  }

  await waitForFeedbackClear();
  await waitForPlayerFlashClear();
  await delay(220);
  const selfId = connection.entity.id;
  const mobApproachVisible = await placePlayerNearTarget(-6)
    || await placePlayerNearTarget(6);
  assert.equal(mobApproachVisible, true, '玩家未投影到怪物攻击范围内');
  await delay(220);
  connection.entity.hp = connection.entity.maxHp;
  connection.character.hp = connection.entity.hp;
  const mobAttackTarget = () => ({
    ...connection.entity,
    connection,
    character: connection.character,
  });

  target.lastAttackAt = 0;
  app.hub.mobRandom = () => 0;
  const hpBeforeMobMiss = connection.entity.hp;
  const mobMissResult = app.hub.handleMobAttack(
    target,
    mobAttackTarget(),
    Date.now(),
  );
  assert.equal(mobMissResult?.result?.ok, true, '怪物攻击未被服务端接受');
  assert.equal(mobMissResult?.result?.hit, false, '强制随机源未生成怪物未命中');
  await page.waitForFunction(() => {
    const layer = document.querySelector('#playerDamageFlash');
    const active = layer?.classList.contains('is-active')
      || layer?.classList.contains('is-active-alt');
    return active
      && document.querySelector('#playerDamageNumber')?.textContent === '闪避';
  }, null, { timeout: 3_000 });
  await waitForFeedbackPaint(selfId, {
    vfxType: 'slash',
    minOpacity: 0.15,
    timeout: 3_000,
  });
  const mobMissState = await readPlayerHitState(selfId);
  assert.equal(mobMissState.tone, 'dodge');
  assert.equal(mobMissState.text, '闪避');
  assert.ok(
    mobMissState.activeClasses.includes('is-active')
    || mobMissState.activeClasses.includes('is-active-alt'),
    '怪物闪避后玩家受击层未激活',
  );
  assert.ok(mobMissState.opacity > 0.05, '怪物闪避反馈层不可见');
  assert.ok(
    mobMissState.hudClasses.includes('is-dodging')
    || mobMissState.hudClasses.includes('is-dodging-alt'),
    '怪物闪避后角色 HUD 未显示闪避反馈',
  );
  assert.ok(
    mobMissState.floats.some((entry) => (
      entry.tone === 'dodge'
      && entry.text === '闪避'
      && entry.valueOpacity > 0.15
    )),
    '怪物闪避没有生成玩家跳字',
  );
  assert.ok(
    mobMissState.vfx.some((entry) => (
      entry.type === 'slash'
      && entry.tone === 'dodge'
      && entry.beforeOpacity > 0.15
    )),
    '怪物闪避没有生成玩家受击特效',
  );
  assert.equal(connection.entity.hp, hpBeforeMobMiss);
  const hpAfterMobMiss = connection.entity.hp;

  await waitForFeedbackClear();
  await waitForPlayerFlashClear();
  await delay(120);
  connection.entity.hp = connection.entity.maxHp;
  connection.character.hp = connection.entity.hp;
  target.lastAttackAt = 0;
  const criticalRolls = [0.06, 0.01, 0.5];
  app.hub.mobRandom = () => criticalRolls.shift() ?? 0.5;
  const hpBeforeMobCritical = connection.entity.hp;
  const mobCriticalResult = app.hub.handleMobAttack(
    target,
    mobAttackTarget(),
    Date.now(),
  );
  assert.equal(mobCriticalResult?.result?.ok, true);
  assert.equal(mobCriticalResult?.result?.hit, true);
  assert.equal(mobCriticalResult?.result?.critical, true, '怪物攻击未生成暴击');
  assert.ok(mobCriticalResult?.result?.damage > 0, '怪物暴击伤害必须大于 0');
  assert.equal(mobCriticalResult?.result?.defeated, false);
  assert.equal(
    connection.entity.hp,
    mobCriticalResult.result.targetHpAfter,
    '怪物攻击后玩家 HP 未按服务端结果更新',
  );
  assert.ok(connection.entity.hp < hpBeforeMobCritical);
  await page.waitForFunction(() => {
    const layer = document.querySelector('#playerDamageFlash');
    const active = layer?.classList.contains('is-active')
      || layer?.classList.contains('is-active-alt');
    return active
      && /^-\d+!$/.test(
        document.querySelector('#playerDamageNumber')?.textContent ?? '',
      );
  }, null, { timeout: 3_000 });
  await waitForFeedbackPaint(selfId, {
    vfxType: 'slash',
    minOpacity: 0.15,
    timeout: 3_000,
  });
  const mobCriticalState = await readPlayerHitState(selfId);
  assert.equal(mobCriticalState.tone, 'hit');
  assert.match(mobCriticalState.text, /^-\d+!$/);
  assert.ok(mobCriticalState.opacity > 0.05, '怪物暴击反馈层不可见');
  assert.ok(
    mobCriticalState.hudClasses.includes('is-hit')
    || mobCriticalState.hudClasses.includes('is-hit-alt'),
    '怪物暴击后角色 HUD 未显示受击反馈',
  );
  assert.ok(
    mobCriticalState.floats.some((entry) => (
      entry.tone === 'critical'
      && entry.badge === '暴击'
      && /^-\d+$/.test(entry.text)
      && entry.valueOpacity > 0.15
    )),
    '怪物暴击没有显示暴击跳字',
  );
  assert.ok(
    mobCriticalState.vfx.some((entry) => (
      entry.type === 'slash'
      && entry.tone === 'critical'
      && entry.beforeOpacity > 0.15
    )),
    '怪物暴击没有显示暴击斩击反馈',
  );
  await page.screenshot({
    path: path.join(outputDir, 'combat-feedback-monster-critical.png'),
  });
  const monsterAttacks = {
    miss: {
      hit: false,
      hpBefore: hpBeforeMobMiss,
      hpAfter: hpAfterMobMiss,
      state: mobMissState,
    },
    critical: {
      hit: true,
      critical: true,
      damage: mobCriticalResult.result.damage,
      hpBefore: hpBeforeMobCritical,
      hpAfter: connection.entity.hp,
      state: mobCriticalState,
    },
  };
  app.hub.mobRandom = () => 0.5;
  await waitForFeedbackClear();
  await waitForPlayerFlashClear();

  await waitForFeedbackClear();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await delay(180);
  const reducedCrop = await createFeedbackCrop(target.id);
  const reducedBefore = await captureFeedbackShot(
    'combat-feedback-reduced-before.png',
    reducedCrop,
  );
  connection.entity.skillCooldowns = {};
  connection.entity.lastAttackAt = 0;
  connection.entity.mp = connection.entity.maxMp;
  app.hub.handleSkill(connection, { skillId: 20, targetId: target.id });
  await waitForArtStage('hit', {
    actorId: target.id,
    minOpacity: 0.9,
    timeout: 2500,
  });
  await delay(45);
  const reducedState = await readFeedbackVisualState(target.id);
  const reducedShot = await captureFeedbackShot(
    'combat-feedback-reduced-motion.png',
    reducedCrop,
  );
  const reducedPixelDiff = analyzeFeedbackPixels(
    reducedBefore.pixels,
    reducedShot.pixels,
  );
  const reducedPaintedVfx = assertPaintedFeedback(
    reducedState,
    '减弱动效技能',
  );
  assertPixelFeedback(reducedPixelDiff, '减弱动效技能');
  const reducedMagicFiles = assertNoAtlasAt00(reducedState, '减弱动效技能');
  assert.ok(
    reducedPaintedVfx.some((entry) => (
      entry.artId === '31'
      && entry.artStage === 'hit'
      && /^0027_\d{2}\.png$/.test(entry.magicAsset ?? '')
    )),
    '减弱动效下未静态显示 Art 31 命中帧',
  );
  assert.equal(reducedState.reducedMotion, true, '浏览器未启用减弱动效媒体查询');
  assert.ok(
    reducedState.floats.every((entry) => (
      entry.opacity >= 0.99
      && entry.valueOpacity >= 0.99
      && entry.animationName === 'none'
      && entry.valueAnimationName === 'none'
    )),
    '减弱动效下伤害跳字必须静态可见',
  );
  assert.ok(
    reducedPaintedVfx.every((entry) => (
      entry.opacity >= 0.99
      && entry.before.opacity >= 0.99
      && entry.animationName === 'none'
      && entry.before.animationName === 'none'
    )),
    '减弱动效下技能特效必须静态可见且无动画结束态透明',
  );

  await waitForFeedbackClear();
  await page.evaluate(() => {
    const layer = document.querySelector('#playerDamageFlash');
    const number = document.querySelector('#playerDamageNumber');
    layer.dataset.tone = 'hit';
    number.textContent = '-17';
    layer.classList.add('is-active');
  });
  await delay(70);
  const playerDamageFlashState = await page.evaluate(() => {
    const layer = document.querySelector('#playerDamageFlash');
    const number = document.querySelector('#playerDamageNumber');
    const layerStyle = getComputedStyle(layer);
    const numberStyle = getComputedStyle(number);
    return {
      text: number.textContent,
      opacity: Number.parseFloat(layerStyle.opacity) || 0,
      animationName: layerStyle.animationName,
      numberOpacity: Number.parseFloat(numberStyle.opacity) || 0,
      numberAnimationName: numberStyle.animationName,
      backgroundImage: layerStyle.backgroundImage,
    };
  });
  await page.screenshot({
    path: path.join(outputDir, 'combat-feedback-reduced-damage-flash.png'),
  });
  await page.evaluate(() => {
    const layer = document.querySelector('#playerDamageFlash');
    const number = document.querySelector('#playerDamageNumber');
    layer.classList.remove('is-active', 'is-active-alt');
    number.textContent = '';
  });
  assert.equal(playerDamageFlashState.text, '-17');
  assert.ok(playerDamageFlashState.opacity >= 0.99, '减弱动效下受击闪光不可见');
  assert.ok(
    playerDamageFlashState.numberOpacity >= 0.99,
    '减弱动效下玩家伤害数字不可见',
  );
  assert.equal(playerDamageFlashState.animationName, 'none');
  assert.equal(playerDamageFlashState.numberAnimationName, 'none');
  assert.notEqual(playerDamageFlashState.backgroundImage, 'none');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => (
    window.innerWidth === 390 && window.innerHeight === 844
  ), null, { timeout: 5_000 });
  await delay(450);
  await page.waitForFunction(() => {
    const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
    const assets = raw ? JSON.parse(raw) : null;
    return assets?.render?.loading === 0;
  }, null, { timeout: 30_000 });
  const mobileTargetVisible = await placePlayerNearTarget(-6)
    || await placePlayerNearTarget(6);
  assert.equal(mobileTargetVisible, true, '移动端目标名牌未投影到视野');
  await delay(280);
  connection.entity.lastAttackAt = 0;
  app.hub.handleBasicAttack(connection, { targetId: target.id });
  await waitForFeedbackPaint(target.id, {
    vfxType: 'slash',
    minOpacity: 0.9,
    timeout: 3_000,
  });
  await delay(30);
  const mobileState = await readFeedbackVisualState(target.id);
  const mobileLayout = await readMobileFeedbackLayout(target.id);
  assert.ok(mobileState.floats.length > 0, '移动端没有激活伤害跳字');
  assert.ok(
    mobileState.vfx.some((entry) => entry.type === 'slash'),
    '移动端没有显示普通攻击特效',
  );
  assert.equal(mobileLayout.viewport.width, 390);
  assert.equal(mobileLayout.viewport.height, 844);
  assert.ok(mobileLayout.float, '移动端伤害跳字未渲染');
  assert.ok(mobileLayout.vfx, '移动端斩击特效未渲染');
  assert.ok(
    Number.parseFloat(mobileLayout.float.fontSize) <= 22,
    `移动端跳字字号过大：${mobileLayout.float.fontSize}`,
  );
  assert.ok(
    Number.parseFloat(mobileLayout.float.badgeFontSize) <= 10,
    `移动端跳字徽章字号过大：${mobileLayout.float.badgeFontSize}`,
  );
  assert.ok(
    Number.parseFloat(mobileLayout.vfx.width) <= 72
    && Number.parseFloat(mobileLayout.vfx.height) <= 72,
    `移动端特效尺寸过大：${mobileLayout.vfx.width} × ${mobileLayout.vfx.height}`,
  );
  for (const [label, entry] of [
    ['跳字', mobileLayout.float.rect],
    ['特效', mobileLayout.vfx.rect],
  ]) {
    assert.ok(
      entry.centerX >= 0 && entry.centerX <= 390
      && entry.centerY >= 0 && entry.centerY <= 844,
      `移动端${label}中心越界：${JSON.stringify(entry)}`,
    );
    assert.ok(
      entry.x >= -2 && entry.x + entry.width <= 392
      && entry.y >= -2 && entry.y + entry.height <= 846,
      `移动端${label}包围盒越界：${JSON.stringify(entry)}`,
    );
  }
  await page.screenshot({
    path: path.join(outputDir, 'combat-feedback-mobile.png'),
  });
  await waitForFeedbackClear();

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
    basic: {
      state: basicState,
      magicFiles: basicMagicFiles,
      pixelDiff: basicPixelDiff,
    },
    skill: {
      artId: 31,
      cast: {
        state: fireCastState,
        magicFiles: fireCastMagicFiles,
        pixelDiff: fireCastPixelDiff,
      },
      hit: {
        state: fireHitState,
        magicFiles: fireHitMagicFiles,
        pixelDiff: fireHitPixelDiff,
      },
      magicFiles: fireMagicFiles,
    },
    reducedMotion: {
      state: reducedState,
      magicFiles: reducedMagicFiles,
      pixelDiff: reducedPixelDiff,
      playerDamageFlash: playerDamageFlashState,
    },
    monsterAttacks,
    mobile: {
      viewport: mobileLayout.viewport,
      state: mobileState,
      layout: mobileLayout,
    },
    recoveredSlots,
    diagnostics,
    serverErrors,
    artifacts: [
      'combat-feedback-auto-approach.png',
      'combat-feedback-basic-before.png',
      'combat-feedback-basic.png',
      'combat-feedback-skill-before.png',
      'combat-feedback-skill.png',
      'combat-feedback-skill-burst.png',
      'combat-feedback-reduced-before.png',
      'combat-feedback-reduced-motion.png',
      'combat-feedback-reduced-damage-flash.png',
      'combat-feedback-monster-critical.png',
      'combat-feedback-mobile.png',
    ],
  };
  fs.writeFileSync(
    path.join(outputDir, 'combat-feedback-browser-report.json'),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error(JSON.stringify({
    status: 'failed',
    error: error?.stack || String(error),
    diagnostics,
    serverErrors,
  }, null, 2));
  throw error;
} finally {
  await browser?.close().catch(() => {});
  await app.close().catch(() => {});
}
