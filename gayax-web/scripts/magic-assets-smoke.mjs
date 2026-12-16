import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const reportPath = path.join(
  outputDir,
  'magic-assets-browser-report.json',
);
const screenshotName = 'magic-assets-browser-smoke.png';
const screenshotPath = path.join(outputDir, screenshotName);

const diagnostics = {
  consoleErrors: [],
  pageErrors: [],
  requestFailures: [],
  failedResponses: [],
};
const serverErrors = [];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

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
});
const address = await app.listen(0, '127.0.0.1');
const baseUrl = `http://127.0.0.1:${address.port}`;

let browser = null;

try {
  fs.mkdirSync(outputDir, { recursive: true });
  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--use-angle=d3d11'],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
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
  await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });

  const browserResult = await page.evaluate(async () => {
    const {
      collectMagicFrameUrls,
      createMagicAssetClient,
      createManifestVisualResolver,
      magicFrameVisualStyle,
    } = await import('/magic-assets.js');
    const {
      buildCombatFeedback,
      createCombatFeedbackRuntime,
    } = await import('/combat-feedback.js');

    const client = createMagicAssetClient();
    const manifest = await client.loadManifest();
    const resolver = await client.createResolver();
    const directResolver = createManifestVisualResolver(manifest);
    const preloadedFrames = await client.preload();
    const candidateFrameUrls = collectMagicFrameUrls(manifest);

    async function decodeFrame(url) {
      const response = await fetch(url);
      const blob = await response.blob();
      const bitmap = await createImageBitmap(blob);
      const result = {
        url,
        status: response.status,
        contentType: response.headers.get('content-type'),
        bytes: blob.size,
        width: bitmap.width,
        height: bitmap.height,
      };
      bitmap.close();
      return result;
    }

    const fireProjectile = resolver({
      tone: 'fire',
      effectType: 'projectile',
      skillId: 20,
      skillName: '火控制',
    });
    const fireBurst = resolver({
      tone: 'fire',
      effectType: 'burst',
      skillId: 20,
      skillName: '火控制',
    });
    const physicalSlash = resolver({
      tone: 'physical',
      effectType: 'slash',
    });
    const physicalProjectile = resolver({
      tone: 'physical',
      effectType: 'projectile',
    });
    const healAura = resolver({
      tone: 'heal',
      effectType: 'heal-aura',
    });
    const directMatch = directResolver({
      tone: 'arcane',
      effectType: 'burst',
    });

    const decodedFrames = await Promise.all([
      fireProjectile.frames[0],
      fireProjectile.frames[1] ?? fireProjectile.frames[0],
      fireBurst.frames[0],
      physicalSlash.frames[0],
      physicalProjectile.frames[0],
      healAura.frames[0],
    ].map((frame) => decodeFrame(frame.url)));

    const legacySpec = buildCombatFeedback({
      kind: 'skill',
      attackerId: 'player-1',
      targetId: 'mob-1',
      skillId: 20,
      skillName: '火控制',
      effectKind: 'damage',
      damage: 120,
    });
    const enrichedSpec = buildCombatFeedback({
      kind: 'skill',
      attackerId: 'player-1',
      targetId: 'mob-1',
      skillId: 20,
      skillName: '火控制',
      effectKind: 'damage',
      damage: 120,
    }, { magicVisualResolver: resolver });
    enrichedSpec.vfx[0].durationMs = 1200;
    enrichedSpec.vfx[1].delayMs = 600;
    enrichedSpec.vfx[1].durationMs = 2600;

    function styled(tagName, styles, text = null) {
      const element = document.createElement(tagName);
      for (const [property, value] of Object.entries(styles)) {
        const cssProperty = property.replace(/[A-Z]/g, (letter) => (
          `-${letter.toLowerCase()}`
        ));
        element.style.setProperty(cssProperty, value);
      }
      if (text !== null) element.textContent = text;
      return element;
    }

    const stage = styled('section', {
      position: 'fixed',
      inset: '0',
      zIndex: '2000',
      overflow: 'hidden',
      padding: '42px',
      color: '#f7edd7',
      fontFamily: '"Microsoft YaHei", sans-serif',
      background: 'radial-gradient(circle at 72% 34%, #294440 0, #101c1b 42%, #070c0c 100%)',
    });
    stage.id = 'magicAssetSmokeStage';
    const content = styled('div', {
      position: 'relative',
      zIndex: '2',
      maxWidth: '1280px',
      margin: '0 auto',
    });
    content.append(
      styled('p', {
        margin: '0 0 8px',
        color: '#d6b16a',
        fontSize: '13px',
        letterSpacing: '.18em',
      }, 'R-045 · MAGIC_PNG.GRS 浏览器实测'),
      styled('h1', {
        margin: '0 0 8px',
        fontSize: '32px',
      }, '原版特效候选帧接入战斗反馈'),
      styled('p', {
        margin: '0 0 28px',
        color: '#b8c9c1',
        fontSize: '14px',
      }, 'B-inferred 视觉映射 · 非 SkillID 原版精确绑定'),
    );
    const grid = styled('div', {
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      gap: '18px',
    });
    for (const [label, visual] of [
      ['近战斩击候选', physicalSlash],
      ['火焰投射候选', fireProjectile],
      ['火焰爆点候选', fireBurst],
      ['治疗光环候选', healAura],
    ]) {
      const card = styled('article', {
        padding: '22px 18px',
        border: '1px solid rgba(231, 203, 143, .28)',
        borderRadius: '16px',
        backgroundColor: 'rgba(6, 14, 13, .64)',
        textAlign: 'center',
      });
      const image = styled('img', {
        display: 'block',
        width: '144px',
        height: '144px',
        margin: '0 auto 12px',
        objectFit: 'contain',
        filter: 'drop-shadow(0 0 16px rgba(255, 196, 104, .42))',
        mixBlendMode: visual.frames[0]?.blendMode === 'screen'
          ? 'screen'
          : 'normal',
      });
      image.src = visual.url;
      image.alt = label;
      image.dataset.smokeImage = visual.stem;
      card.append(
        image,
        styled('strong', {
          display: 'block',
          fontSize: '16px',
        }, label),
        styled('code', {
          display: 'block',
          marginTop: '7px',
          color: '#94b8ab',
          fontSize: '12px',
        }, `${visual.stem} · ${visual.frameCount} 帧`),
      );
      grid.append(card);
    }
    content.append(grid);
    stage.append(content);
    document.body.append(stage);

    const layer = document.createElement('div');
    layer.className = 'combat-fx-layer';
    layer.dataset.smokeLayer = 'true';
    const floatSlot = document.createElement('span');
    floatSlot.className = 'combat-float';
    floatSlot.dataset.combatSlot = 'float';
    floatSlot.dataset.active = 'false';
    floatSlot.innerHTML = '<span class="combat-float-value"></span><span class="combat-float-badge"></span>';
    layer.append(floatSlot);
    for (let index = 0; index < 2; index += 1) {
      const vfxSlot = document.createElement('span');
      vfxSlot.className = 'combat-vfx';
      vfxSlot.dataset.combatSlot = 'vfx';
      vfxSlot.dataset.active = 'false';
      layer.append(vfxSlot);
    }
    stage.append(layer);

    const runtime = createCombatFeedbackRuntime({
      layer,
      projectActor(actorId) {
        if (actorId === 'player-1') {
          return { visible: true, x: 520, y: 620, origin: { x: 450, y: 660 } };
        }
        if (actorId === 'mob-1') {
          return { visible: true, x: 1020, y: 560, origin: { x: 520, y: 620 } };
        }
        return null;
      },
    });
    const playResult = runtime.play(enrichedSpec);
    const captureActiveVfx = () => Array.from(
      layer.querySelectorAll('[data-combat-slot="vfx"][data-active="true"]'),
    ).map((element) => {
      const before = getComputedStyle(element, '::before');
      const rect = element.getBoundingClientRect();
      return {
        type: element.dataset.vfx,
        tone: element.dataset.tone,
        magicAsset: element.dataset.magicAsset ?? null,
        magicFrameIndex: element.dataset.magicFrameIndex ?? null,
        magicBlend: element.dataset.magicBlend ?? null,
        magicCrop: element.dataset.magicCrop ?? null,
        visualSource: element.dataset.visualSource ?? null,
        cssImageVariable: element.style.getPropertyValue('--fx-magic-image'),
        cssSizeVariable: element.style.getPropertyValue('--fx-magic-size'),
        cssPositionVariable: element.style.getPropertyValue('--fx-magic-position'),
        cssBlendVariable: element.style.getPropertyValue('--fx-magic-blend'),
        pseudoBackgroundImage: before.backgroundImage,
        pseudoBackgroundSize: before.backgroundSize,
        pseudoBackgroundPosition: before.backgroundPosition,
        pseudoMixBlendMode: before.mixBlendMode,
        pseudoOpacity: before.opacity,
        animationName: getComputedStyle(element).animationName,
        animationDuration: getComputedStyle(element).animationDuration,
        transform: getComputedStyle(element).transform,
        rect: {
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        },
      };
    });
    const activeVfx = captureActiveVfx();
    const screenIsolation = (() => {
      const probe = document.createElement('span');
      probe.className = 'combat-vfx';
      probe.dataset.active = 'true';
      probe.dataset.magicBlend = 'screen';
      layer.append(probe);
      const result = {
        layerBlendMode: getComputedStyle(layer).mixBlendMode,
        layerZIndex: getComputedStyle(layer).zIndex,
        floatBlendMode: getComputedStyle(floatSlot).mixBlendMode,
        vfxBlendMode: getComputedStyle(probe).mixBlendMode,
        vfxZIndex: getComputedStyle(probe).zIndex,
        floatZIndex: getComputedStyle(floatSlot).zIndex,
      };
      probe.remove();
      return result;
    })();
    await new Promise((resolve) => setTimeout(resolve, 150));
    const advancedVfx = captureActiveVfx();
    const delayedDeadline = performance.now() + 2600;
    let delayedVfx = captureActiveVfx();
    while (
      !delayedVfx.some((entry) => (
        entry.type === 'burst' && entry.magicAsset === '0074_02.png'
      ))
      && performance.now() < delayedDeadline
    ) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      delayedVfx = captureActiveVfx();
    }

    return {
      manifest: {
        source: manifest.source,
        status: manifest.status,
        sourceNifs: manifest.summary.sourceNifs,
        sourcePngs: manifest.summary.sourcePngs,
        sourceDds: manifest.summary.sourceDds,
        parsedNifs: manifest.summary.parsedNifs,
        provenance: manifest.visualMappings.provenance,
        textureCount: manifest.textures.length,
        nifCount: manifest.nifs.length,
        analyzedFrameCount: Object.keys(manifest.frameAnalysis ?? {}).length,
      },
      preload: {
        candidateFrameCount: candidateFrameUrls.length,
        status: preloadedFrames.status,
        total: preloadedFrames.total,
        loaded: preloadedFrames.loaded,
        failed: preloadedFrames.failed,
      },
      visualMappings: {
        fireProjectile: {
          stem: fireProjectile.stem,
          frameCount: fireProjectile.frameCount,
          url: fireProjectile.url,
          confidence: fireProjectile.provenance.confidence,
          skillIdMapping: fireProjectile.provenance.skillIdMapping,
        },
        fireBurst: {
          stem: fireBurst.stem,
          frameCount: fireBurst.frameCount,
          url: fireBurst.url,
          discardedLeadingFrame: fireBurst.discardedLeadingFrame,
        },
        physicalSlash: {
          stem: physicalSlash.stem,
          frameCount: physicalSlash.frameCount,
          url: physicalSlash.url,
          blendedFrame: physicalSlash.frames[0]?.blendMode ?? null,
          frameBlends: physicalSlash.frames.map((frame) => frame.blendMode),
          discardedLeadingFrame: physicalSlash.discardedLeadingFrame,
        },
        healAura: {
          stem: healAura.stem,
          frameCount: healAura.frameCount,
          url: healAura.url,
          discardedLeadingFrame: healAura.discardedLeadingFrame,
        },
        directMatch: {
          stem: directMatch.stem,
          frameCount: directMatch.frameCount,
        },
        physicalProjectile: {
          stem: physicalProjectile.stem,
          frameCount: physicalProjectile.frameCount,
          crop: physicalProjectile.frames[0]?.crop ?? null,
          style: physicalProjectile.frames[0]
            ? magicFrameVisualStyle(physicalProjectile.frames[0])
            : null,
        },
      },
      decodedFrames,
      feedback: {
        legacyHasMagicAsset: legacySpec.vfx.some((entry) => (
          Object.hasOwn(entry, 'magicAsset')
        )),
        enrichedVfx: enrichedSpec.vfx.map((entry) => ({
          type: entry.type,
          tone: entry.tone,
          magicStem: entry.magicAsset?.stem ?? null,
          magicUrl: entry.magicAsset?.url ?? null,
          source: entry.magicAsset?.provenance?.source ?? null,
        })),
      },
      runtime: {
        playResult,
        activeVfx,
        advancedVfx,
        delayedVfx,
        screenIsolation,
      },
    };
  });

  await page.evaluate(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      [data-smoke-layer="true"] .combat-vfx[data-active="true"] {
        animation: none !important;
        opacity: 1 !important;
      }
      [data-smoke-layer="true"] .combat-vfx[data-vfx="projectile"][data-active="true"] {
        transform: translate3d(780px, 586px, 0) translate(-50%, -50%) rotate(-8deg);
      }
      [data-smoke-layer="true"] .combat-vfx[data-active="true"]::before {
        animation: none !important;
        opacity: 1 !important;
      }
    `);
    document.adoptedStyleSheets = [
      ...document.adoptedStyleSheets,
      sheet,
    ];
  });
  await page.screenshot({
    path: screenshotPath,
    fullPage: true,
  });

  await page.waitForFunction(() => (
    document.querySelectorAll('#combatFxLayer [data-active="true"], [data-smoke-layer] [data-active="true"]').length === 0
  ), null, { timeout: 4000 });
  const cleanup = await page.evaluate(() => {
    const layer = document.querySelector('[data-smoke-layer="true"]');
    return {
      activeSlots: layer.querySelectorAll('[data-active="true"]').length,
      magicAssetAttributes: layer.querySelectorAll('[data-magic-asset]').length,
      magicBlendAttributes: layer.querySelectorAll('[data-magic-blend]').length,
      magicCropAttributes: layer.querySelectorAll('[data-magic-crop]').length,
      magicImageVariables: Array.from(
        layer.querySelectorAll('[data-combat-slot="vfx"]'),
      ).filter((element) => element.style.getPropertyValue('--fx-magic-image') !== '')
        .length,
      magicStyleVariables: Array.from(
        layer.querySelectorAll('[data-combat-slot="vfx"]'),
      ).filter((element) => (
        element.style.getPropertyValue('--fx-magic-size') !== ''
        || element.style.getPropertyValue('--fx-magic-position') !== ''
        || element.style.getPropertyValue('--fx-magic-blend') !== ''
      )).length,
      magicFrameIndexAttributes: layer.querySelectorAll('[data-magic-frame-index]').length,
      decodedImages: Array.from(
        document.querySelectorAll('[data-smoke-image]'),
      ).map((image) => ({
        stem: image.dataset.smokeImage,
        complete: image.complete,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
      })),
    };
  });

  assert.equal(browserResult.manifest.status, 'ready');
  assert.equal(browserResult.manifest.sourceNifs, 220);
  assert.equal(browserResult.manifest.sourcePngs, 594);
  assert.equal(browserResult.manifest.sourceDds, 621);
  assert.equal(browserResult.manifest.provenance.confidence, 'B-inferred');
  assert.equal(browserResult.manifest.provenance.skillIdMapping, 'not-evidenced');
  assert.equal(browserResult.manifest.analyzedFrameCount, 50);
  assert.equal(browserResult.preload.status, 'ready');
  assert.equal(browserResult.preload.total, browserResult.preload.candidateFrameCount);
  assert.equal(browserResult.preload.loaded, browserResult.preload.total);
  assert.equal(browserResult.preload.failed, 0);
  assert.equal(browserResult.visualMappings.fireProjectile.stem, '0176');
  assert.equal(browserResult.visualMappings.fireBurst.stem, '0074');
  assert.equal(browserResult.visualMappings.fireBurst.frameCount, 3);
  assert.equal(
    browserResult.visualMappings.fireBurst.discardedLeadingFrame,
    '0074_00.png',
  );
  assert.equal(browserResult.visualMappings.physicalSlash.stem, '0003');
  assert.equal(browserResult.visualMappings.physicalSlash.frameCount, 5);
  assert.equal(
    browserResult.visualMappings.physicalSlash.discardedLeadingFrame,
    '0003_00.png',
  );
  assert.equal(browserResult.visualMappings.physicalSlash.blendedFrame, 'screen');
  assert.deepEqual(
    browserResult.visualMappings.physicalSlash.frameBlends,
    ['screen', 'normal', 'normal', 'normal', 'normal'],
  );
  assert.equal(browserResult.visualMappings.healAura.stem, '0093');
  assert.equal(browserResult.visualMappings.healAura.frameCount, 5);
  assert.equal(browserResult.visualMappings.directMatch.stem, '0079');
  assert.deepEqual(browserResult.visualMappings.physicalProjectile.crop, {
    x: 128,
    y: 0,
    width: 64,
    height: 64,
    column: 2,
    row: 0,
    columns: 4,
    rows: 2,
  });
  assert.deepEqual(browserResult.visualMappings.physicalProjectile.style, {
    backgroundSize: '400% 200%',
    backgroundPosition: '66.67% 0%',
    blendMode: 'normal',
  });
  for (const image of browserResult.decodedFrames) {
    assert.equal(image.status, 200, image.url);
    assert.equal(image.contentType, 'image/png', image.url);
    assert.ok(image.bytes > 0, image.url);
    assert.ok(image.width > 0 && image.height > 0, image.url);
  }
  assert.equal(browserResult.feedback.legacyHasMagicAsset, false);
  assert.deepEqual(
    browserResult.feedback.enrichedVfx.map((entry) => entry.type),
    ['projectile', 'burst'],
  );
  assert.equal(browserResult.feedback.enrichedVfx[0].magicStem, '0176');
  assert.equal(browserResult.feedback.enrichedVfx[1].magicStem, '0074');
  assert.equal(browserResult.runtime.playResult.vfx, 2);
  assert.equal(browserResult.runtime.activeVfx.length, 2);
  assert.equal(
    browserResult.runtime.activeVfx[0].magicAsset,
    '0176_00.png',
  );
  assert.match(
    browserResult.runtime.activeVfx[0].pseudoBackgroundImage,
    /\/api\/magic-assets\/textures\/0176_00\.png/,
  );
  assert.equal(browserResult.runtime.activeVfx[0].magicBlend, 'normal');
  assert.equal(browserResult.runtime.activeVfx[0].magicCrop, null);
  assert.equal(browserResult.runtime.activeVfx[0].cssSizeVariable, 'contain');
  assert.equal(browserResult.runtime.activeVfx[0].cssPositionVariable, 'center');
  assert.equal(browserResult.runtime.activeVfx[0].cssBlendVariable, 'normal');
  assert.equal(browserResult.runtime.activeVfx[0].pseudoMixBlendMode, 'normal');
  assert.equal(
    browserResult.runtime.activeVfx[1].magicAsset,
    '0074_01.png',
  );
  assert.equal(
    browserResult.runtime.activeVfx.every((entry) => (
      entry.visualSource === 'client-grs-magic-png-resources'
    )),
    true,
  );
  assert.equal(browserResult.runtime.screenIsolation.layerBlendMode, 'normal');
  assert.equal(browserResult.runtime.screenIsolation.layerZIndex, 'auto');
  assert.equal(browserResult.runtime.screenIsolation.floatBlendMode, 'normal');
  assert.equal(browserResult.runtime.screenIsolation.vfxBlendMode, 'screen');
  assert.ok(
    Number(browserResult.runtime.screenIsolation.vfxZIndex)
      < Number(browserResult.runtime.screenIsolation.floatZIndex),
    '伤害跳字层级必须高于 screen 混合特效',
  );
  assert.equal(browserResult.runtime.advancedVfx[0].magicAsset, '0176_01.png');
  assert.equal(browserResult.runtime.advancedVfx[0].magicFrameIndex, '1');
  assert.match(
    browserResult.runtime.advancedVfx[0].pseudoBackgroundImage,
    /\/api\/magic-assets\/textures\/0176_01\.png/,
  );
  assert.equal(
    browserResult.runtime.advancedVfx[1].magicAsset,
    '0074_01.png',
    '延迟爆点在隐藏等待期不能提前推进',
  );
  assert.equal(browserResult.runtime.delayedVfx[1].magicAsset, '0074_02.png');
  assert.equal(browserResult.runtime.delayedVfx[1].magicFrameIndex, '1');
  assert.match(
    browserResult.runtime.delayedVfx[1].pseudoBackgroundImage,
    /\/api\/magic-assets\/textures\/0074_02\.png/,
  );
  assert.equal(cleanup.activeSlots, 0);
  assert.equal(cleanup.magicAssetAttributes, 0);
  assert.equal(cleanup.magicBlendAttributes, 0);
  assert.equal(cleanup.magicCropAttributes, 0);
  assert.equal(cleanup.magicImageVariables, 0);
  assert.equal(cleanup.magicStyleVariables, 0);
  assert.equal(cleanup.magicFrameIndexAttributes, 0);
  assert.equal(cleanup.decodedImages.length, 4);
  assert.equal(cleanup.decodedImages.every((image) => (
    image.complete && image.naturalWidth > 0 && image.naturalHeight > 0
  )), true);
  assert.deepEqual(diagnostics.consoleErrors, []);
  assert.deepEqual(diagnostics.pageErrors, []);
  assert.deepEqual(diagnostics.requestFailures, []);
  assert.deepEqual(diagnostics.failedResponses, []);
  assert.deepEqual(serverErrors, []);

  const screenshot = fs.readFileSync(screenshotPath);
  const report = {
    schema: 1,
    status: 'passed',
    date: '2026-12-17',
    browser: 'Google Chrome headless / D3D11',
    baseUrl,
    result: browserResult,
    cleanup,
    diagnostics,
    serverErrors,
    artifacts: [
      {
        path: screenshotName,
        bytes: screenshot.length,
        sha256: sha256(screenshot),
      },
    ],
  };
  const reportBytes = Buffer.from(`${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(reportPath, reportBytes);
  console.log(JSON.stringify({
    status: report.status,
    manifest: report.result.manifest,
    visuals: report.result.visualMappings,
    decodedFrames: report.result.decodedFrames,
    runtime: report.result.runtime,
    cleanup: report.cleanup,
    diagnostics: report.diagnostics,
    serverErrors: report.serverErrors,
    screenshot: report.artifacts[0],
    report: {
      bytes: reportBytes.length,
      sha256: sha256(reportBytes),
    },
  }, null, 2));
} finally {
  await browser?.close().catch(() => {});
  await app.close().catch(() => {});
}
