import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.join(projectRoot, 'output', 'playwright');
const reportJsonPath = path.join(outputDir, 'runtime-performance-report.json');
const reportMarkdownPath = path.join(outputDir, 'runtime-performance-report.md');
const screenshotPath = path.join(outputDir, 'runtime-performance-zone199.png');
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const runId = Date.now().toString().slice(-8);
const username = `perf${runId}`;
const password = 'Runtime-Perf-2026!';
const characterName = `性能验收${runId.slice(-4)}`;
const starterVillageId = 'gerania-图本萨';
const launchArgs = [
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--disable-frame-rate-limit',
  '--disable-gpu-vsync',
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
];

function round(value, digits = 2) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function quantile(sorted, fraction) {
  if (!sorted.length) return null;
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(sorted.length * fraction) - 1),
  );
  return sorted[index];
}

function summarizeValues(values, digits = 2) {
  const sorted = values.filter(Number.isFinite).sort((left, right) => (
    left - right
  ));
  if (!sorted.length) {
    return { count: 0, p50: null, p95: null, max: null, average: null };
  }
  return {
    count: sorted.length,
    p50: round(quantile(sorted, 0.5), digits),
    p95: round(quantile(sorted, 0.95), digits),
    max: round(sorted.at(-1), digits),
    average: round(
      sorted.reduce((total, value) => total + value, 0) / sorted.length,
      digits,
    ),
  };
}

function parseCoords(text) {
  const match = String(text).match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (!match) return null;
  return { x: Number(match[1]), y: Number(match[2]) };
}

function summarizeFrameWindow(rawFrames) {
  const rafFrames = rawFrames.filter((frame) => (
    Number.isFinite(frame?.rafAt)
  ));
  const frames = [];
  let lastGameFrameAt = null;
  for (const frame of rafFrames) {
    const gameFrameAt = Number(frame?.loop?.at);
    if (Number.isFinite(gameFrameAt)) {
      if (lastGameFrameAt === gameFrameAt) continue;
      lastGameFrameAt = gameFrameAt;
    }
    frames.push(frame);
  }
  const gaps = [];
  let longFrameCount = 0;
  let severeFrameCount = 0;
  const slowFrames = [];
  for (let index = 1; index < frames.length; index += 1) {
    const gap = frames[index].rafAt - frames[index - 1].rafAt;
    if (!Number.isFinite(gap) || gap <= 0) continue;
    gaps.push(gap);
    if (gap > 50) longFrameCount += 1;
    if (gap > 100) severeFrameCount += 1;
    const current = frames[index];
    const previous = frames[index - 1];
    if (
      gap > 40
      || Number(current.loop?.totalMs) > 20
      || Number(current.render?.total) > 20
    ) {
      slowFrames.push({
        rafAt: round(current.rafAt, 2),
        gapMs: round(gap, 2),
        previousLoop: previous.loop,
        loop: current.loop,
        previousRender: previous.render,
        render: current.render,
        movementAt: current.movement?.at ?? null,
      });
    }
  }
  const elapsedMs = frames.length > 1
    ? frames.at(-1).rafAt - frames[0].rafAt
    : 0;
  const rafGaps = [];
  for (let index = 1; index < rafFrames.length; index += 1) {
    const gap = rafFrames[index].rafAt - rafFrames[index - 1].rafAt;
    if (Number.isFinite(gap) && gap > 0) rafGaps.push(gap);
  }
  const rafGapHistogram = {
    under2ms: 0,
    from2To4ms: 0,
    from4To8ms: 0,
    from8To12ms: 0,
    from12To17ms: 0,
    atLeast17ms: 0,
  };
  for (const gap of rafGaps) {
    if (gap < 2) rafGapHistogram.under2ms += 1;
    else if (gap < 4) rafGapHistogram.from2To4ms += 1;
    else if (gap < 8) rafGapHistogram.from4To8ms += 1;
    else if (gap < 12) rafGapHistogram.from8To12ms += 1;
    else if (gap < 17) rafGapHistogram.from12To17ms += 1;
    else rafGapHistogram.atLeast17ms += 1;
  }
  const rafElapsedMs = rafFrames.length > 1
    ? rafFrames.at(-1).rafAt - rafFrames[0].rafAt
    : 0;
  const loopFields = [
    ['totalMs', 'loopTotalMs'],
    ['renderMs', 'loopRenderMs'],
    ['motionMs', 'loopMotionMs'],
    ['snapshotMs', 'loopSnapshotMs'],
    ['diagnosticsMs', 'loopDiagnosticsMs'],
    ['nameplatesMs', 'loopNameplatesMs'],
    ['portalLabelsMs', 'loopPortalLabelsMs'],
    ['hudMs', 'loopHudMs'],
  ];
  const loopSummary = {};
  for (const [field, label] of loopFields) {
    loopSummary[label] = summarizeValues(frames.map((frame) => (
      frame.loop?.[field]
    )));
  }
  const renderFields = [
    'total',
    'terrain',
    'environment',
    'vegetation',
    'scatter',
    'actors',
    'actorPose',
    'actorMain',
    'actorBlended',
    'actorPoseUpdates',
    'actorPoseBudgetDeferred',
    'actorMainDrawCalls',
    'actorBlendedDrawCalls',
    'environmentBlended',
    'vegetationBlended',
    'scatterBlended',
  ];
  const renderSummary = {};
  for (const field of renderFields) {
    renderSummary[field] = summarizeValues(frames.map((frame) => (
      frame.render?.[field]
    )));
  }
  return {
    frameCount: frames.length,
    rawRafFrameCount: rafFrames.length,
    rawRafGapMs: summarizeValues(rafGaps),
    rawRafGapHistogram: rafGapHistogram,
    rawRafGapsSample: rafGaps.slice(0, 120).map((gap) => round(gap, 2)),
    rawRafAverageFps: rafElapsedMs > 0
      ? round(((rafFrames.length - 1) / rafElapsedMs) * 1_000, 2)
      : null,
    sampleWallMs: round(elapsedMs),
    frameGapMs: summarizeValues(gaps),
    averageFps: elapsedMs > 0
      ? round(((frames.length - 1) / elapsedMs) * 1_000, 2)
      : null,
    intervalsOver50Ms: longFrameCount,
    intervalsOver100Ms: severeFrameCount,
    slowFrames: slowFrames.slice(0, 40),
    slowFrameCount: slowFrames.length,
    loopSummary,
    renderSummary,
    lastFrame: frames.at(-1) ?? null,
  };
}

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
      `${method} ${endpoint}: ${response.status} ${data.error?.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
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
  return diagnostics;
}

async function readRuntimeState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const gl = canvas?.getContext('webgl2') ?? null;
    const debugInfo = gl?.getExtension('WEBGL_debug_renderer_info') ?? null;
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      characterName: document.querySelector('#hudCharacterName')?.textContent?.trim() ?? '',
      scheduler: assets.scheduler ?? null,
      environment: assets.environment ?? null,
      vegetation: assets.vegetation ?? null,
      scatter: assets.scatter ?? null,
      baseMap: assets.baseMap ?? null,
      clientDetail: assets.clientDetail ?? null,
      render: assets.render ?? null,
      renderSurface: assets.renderSurface ?? null,
      movement: assets.movement ?? null,
      camera: assets.camera ?? null,
      gpu: gl ? {
        version: gl.getParameter(gl.VERSION),
        vendor: debugInfo
          ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)
          : gl.getParameter(gl.VENDOR),
        renderer: debugInfo
          ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
          : gl.getParameter(gl.RENDERER),
      } : null,
    };
  });
}

async function beginPerformanceObservation(page) {
  await page.evaluate(() => {
    const previous = window.__gayaxR050Performance;
    previous?.observer?.disconnect?.();
    const records = [];
    let observer = null;
    let supported = false;
    try {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          records.push({
            name: entry.name,
            startTime: entry.startTime,
            duration: entry.duration,
          });
        }
      });
      observer.observe({ entryTypes: ['longtask'] });
      supported = true;
    } catch {
      supported = false;
    }
    window.__gayaxR050Performance = {
      observer,
      records,
      supported,
      startedAt: performance.now(),
    };
  });
}

async function finishPerformanceObservation(page) {
  return page.evaluate(() => {
    const observation = window.__gayaxR050Performance;
    if (!observation) return { supported: false, records: [] };
    observation.observer?.disconnect?.();
    const endedAt = performance.now();
    return {
      supported: observation.supported,
      startedAt: observation.startedAt,
      endedAt,
      records: observation.records.map((record) => ({ ...record })),
    };
  });
}

async function readPerformanceBuffers(page) {
  return page.evaluate(() => ({
    idleFrames: window.__gayaxR050IdleFrames ?? [],
    movementFrames: window.__gayaxR050MovementFrames ?? [],
  }));
}

async function sampleIdleWindow(page, durationMs) {
  return page.evaluate((duration) => new Promise((resolve) => {
    const frames = [];
    const startedAt = performance.now();
    const sample = (rafAt) => {
      const canvas = document.querySelector('#gameCanvas');
      frames.push({
        rafAt,
        wallAt: performance.now(),
        loop: canvas?.__gayaxLoopTimings
          ? { ...canvas.__gayaxLoopTimings }
          : null,
        render: canvas?.__gayaxFrameTimings
          ? { ...canvas.__gayaxFrameTimings }
          : null,
        movement: canvas?.__gayaxMovementState
          ? { ...canvas.__gayaxMovementState }
          : null,
      });
      if (performance.now() - startedAt >= duration) {
        window.__gayaxR050IdleFrames = frames;
        resolve({
          startedAt,
          endedAt: performance.now(),
          frameCount: frames.length,
        });
        return;
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }), durationMs);
}

async function measureMovement(page) {
  await page.bringToFront();
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    window.focus();
  });
  const initialCoords = parseCoords(await page.locator('#hudCoords').textContent());
  await page.keyboard.down('w');
  let capture;
  try {
    capture = await page.evaluate(() => new Promise((resolve) => {
      const frames = [];
      const startedAt = performance.now();
      let firstMovement = null;
      let movedAt = null;
      const sample = (rafAt) => {
        const canvas = document.querySelector('#gameCanvas');
        const movement = canvas?.__gayaxMovementState;
        if (movement) {
          const record = {
            rafAt,
            wallAt: performance.now(),
            at: Number.isFinite(movement.at) ? movement.at : rafAt,
            predictionAt: Number.isFinite(movement.predictionAt)
              ? movement.predictionAt
              : null,
            x: movement.x,
            y: movement.y,
            authoritativeX: movement.authoritativeX,
            authoritativeY: movement.authoritativeY,
            predictedX: movement.predictedX,
            predictedY: movement.predictedY,
            predictionError: movement.predictionError,
            speed: movement.speed,
            terrainCollisionUsable: movement.terrainCollisionUsable === true,
            loop: canvas?.__gayaxLoopTimings
              ? { ...canvas.__gayaxLoopTimings }
              : null,
            render: canvas?.__gayaxFrameTimings
              ? { ...canvas.__gayaxFrameTimings }
              : null,
          };
          frames.push(record);
          if (!firstMovement) firstMovement = record;
          if (
            movedAt === null
            && (
              Math.hypot(
                record.x - firstMovement.x,
                record.y - firstMovement.y,
              ) > 0.05
              || Math.hypot(
                record.authoritativeX - firstMovement.authoritativeX,
                record.authoritativeY - firstMovement.authoritativeY,
              ) > 0.05
            )
          ) {
            movedAt = performance.now();
          }
          if (movedAt !== null && performance.now() - movedAt >= 1_700) {
            window.__gayaxR050MovementFrames = frames;
            resolve({
              movedAt,
              waitedForMotionMs: movedAt - startedAt,
              sampleCount: frames.length,
              timedOut: false,
            });
            return;
          }
          if (movedAt === null && performance.now() - startedAt >= 1_200) {
            window.__gayaxR050MovementFrames = frames;
            resolve({
              movedAt: null,
              waitedForMotionMs: performance.now() - startedAt,
              sampleCount: frames.length,
              timedOut: true,
            });
            return;
          }
        }
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    }));
  } finally {
    await page.keyboard.up('w');
  }
  await delay(250);
  const finalCoords = parseCoords(await page.locator('#hudCoords').textContent());
  return {
    key: 'w',
    initialCoords,
    finalCoords,
    capture,
  };
}

function summarizeMovementCapture(measurement, samples) {
  const capture = measurement.capture;
  const windowSummary = summarizeFrameWindow(samples);
  const gameFrames = [];
  let lastMovementAt = null;
  for (const sample of samples) {
    const at = Number(sample?.at);
    if (Number.isFinite(at)) {
      if (lastMovementAt === at) continue;
      lastMovementAt = at;
    }
    gameFrames.push(sample);
  }
  let pathDistance = 0;
  let activeDurationMs = 0;
  let movingFrameCount = 0;
  let eligibleFrameCount = 0;
  let skippedFrameCount = 0;
  const positiveSpeeds = [];
  const speedSamples = [];
  let maxPredictionClockLeadMs = 0;
  let predictionClockSamples = 0;
  let predictionClockAligned = true;
  for (let index = 1; index < gameFrames.length; index += 1) {
    const previous = gameFrames[index - 1];
    const current = gameFrames[index];
    if (capture.movedAt === null || current.at < capture.movedAt + 180) {
      continue;
    }
    const dt = current.at - previous.at;
    if (!Number.isFinite(dt) || dt <= 0 || dt > 250) {
      skippedFrameCount += 1;
      continue;
    }
    const distance = Math.hypot(current.x - previous.x, current.y - previous.y);
    eligibleFrameCount += 1;
    activeDurationMs += dt;
    pathDistance += distance;
    if (distance > 0.01) {
      movingFrameCount += 1;
      const speed = (distance / dt) * 1_000;
      positiveSpeeds.push(speed);
      speedSamples.push({
        speed: round(speed, 2),
        dt: round(dt, 2),
        distance: round(distance, 3),
        x: round(current.x, 3),
        y: round(current.y, 3),
        previousX: round(previous.x, 3),
        previousY: round(previous.y, 3),
        authoritativeX: round(current.authoritativeX, 3),
        authoritativeY: round(current.authoritativeY, 3),
        previousAuthoritativeX: round(previous.authoritativeX, 3),
        previousAuthoritativeY: round(previous.authoritativeY, 3),
        predictionError: round(current.predictionError, 3),
        previousPredictionError: round(previous.predictionError, 3),
        rafAt: round(current.rafAt, 2),
        previousRafAt: round(previous.rafAt, 2),
        at: round(current.at, 2),
        previousAt: round(previous.at, 2),
        predictionAt: round(current.predictionAt, 2),
        previousPredictionAt: round(previous.predictionAt, 2),
      });
    }
  }
  for (const sample of gameFrames) {
    if (
      !Number.isFinite(sample?.at)
      || !Number.isFinite(sample?.predictionAt)
    ) {
      continue;
    }
    predictionClockSamples += 1;
    const leadMs = sample.predictionAt - sample.at;
    maxPredictionClockLeadMs = Math.max(maxPredictionClockLeadMs, leadMs);
    if (leadMs > 0.5) predictionClockAligned = false;
  }
  positiveSpeeds.sort((left, right) => left - right);
  speedSamples.sort((left, right) => right.speed - left.speed);
  const authoritativeSpeeds = Array.from(new Set(
    samples.map((sample) => sample.speed).filter(Number.isFinite),
  ));
  const averageSpeed = pathDistance / Math.max(1, activeDurationMs / 1_000);
  const medianMovingFrameSpeed = quantile(positiveSpeeds, 0.5) ?? 0;
  return {
    key: measurement.key,
    initialCoords: measurement.initialCoords,
    finalCoords: measurement.finalCoords,
    coordsChanged: Boolean(
      measurement.initialCoords
      && measurement.finalCoords
      && (
        measurement.finalCoords.x !== measurement.initialCoords.x
        || measurement.finalCoords.y !== measurement.initialCoords.y
      )
    ),
    waitedForMotionMs: round(capture.waitedForMotionMs, 1),
    motionTimedOut: capture.timedOut,
    eligibleFrameCount,
    skippedFrameCount,
    pathDistance: round(pathDistance, 2),
    activeDurationMs: round(activeDurationMs, 1),
    averageSpeed: round(averageSpeed, 2),
    movingFrameSpeedP05: round(quantile(positiveSpeeds, 0.05) ?? 0, 2),
    medianMovingFrameSpeed: round(medianMovingFrameSpeed, 2),
    movingFrameSpeedP95: round(quantile(positiveSpeeds, 0.95) ?? 0, 2),
    movingFrameSpeedMax: round(positiveSpeeds.at(-1) ?? 0, 2),
    movingFrameRatio: round(
      movingFrameCount / Math.max(1, eligibleFrameCount),
      3,
    ),
    authoritativeSpeeds,
    terrainCollisionUsable: samples.length > 0
      && samples.every((sample) => sample.terrainCollisionUsable === true),
    fastestFrameSamples: speedSamples.slice(0, 8),
    maxPredictionClockLeadMs: round(maxPredictionClockLeadMs, 2),
    predictionClockAligned: predictionClockSamples > 0
      && predictionClockAligned,
    frames: windowSummary,
    lastMovement: samples.at(-1) ?? null,
  };
}

function buildMarkdown(report) {
  const idle = report.measurements.idle;
  const movement = report.measurements.movement;
  const longTasks = report.measurements.longTasks;
  if (!idle || !movement || !longTasks) {
    return [
      '# Zone 199 运行时性能验收',
      '',
      `- 状态：\`${report.status}\``,
      `- 时间：\`${report.startedAt}\` → \`${report.finishedAt}\``,
      `- 错误：\`${report.error ?? '无测量结果'}\``,
      '',
    ].join('\n');
  }
  const formatSlowFrame = (frame) => (
    `  - \`${frame.rafAt} ms\`：gap \`${frame.gapMs} ms\`，loop \`${frame.loop?.totalMs ?? '-'} ms\`，`
    + `terrain \`${frame.render?.terrain ?? '-'}\`，environment \`${frame.render?.environment ?? '-'}\`，`
    + `vegetation \`${frame.render?.vegetation ?? '-'}\`，scatter \`${frame.render?.scatter ?? '-'}\`，`
    + `actors \`${frame.render?.actors ?? '-'}\``
  );
  const idleSlowFrames = [...(idle.slowFrames ?? [])]
    .sort((left, right) => (
      Number(right.gapMs) - Number(left.gapMs)
    ))
    .slice(0, 5);
  const movementSlowFrames = [...(movement.frames.slowFrames ?? [])]
    .sort((left, right) => (
      Number(right.gapMs) - Number(left.gapMs)
    ))
    .slice(0, 5);
  return [
    '# Zone 199 运行时性能验收',
    '',
    `- 状态：\`${report.status}\``,
    `- 时间：\`${report.startedAt}\` → \`${report.finishedAt}\``,
    `- 场景：\`${report.setup.starterVillageId}\` / Zone \`199\` / \`${report.setup.characterName}\``,
    `- GPU：\`${report.runtime.gpu?.renderer ?? 'unknown'}\``,
    `- 渲染面：CSS \`${report.runtime.renderSurface?.cssWidth ?? '-'}×${report.runtime.renderSurface?.cssHeight ?? '-'}\`，像素 \`${report.runtime.renderSurface?.pixelWidth ?? '-'}×${report.runtime.renderSurface?.pixelHeight ?? '-'}\`（\`${report.runtime.renderSurface?.pixelCount ?? '-'}\` / 预算 \`${report.runtime.renderSurface?.maxPixels ?? '-'}\`），MSAA \`${report.runtime.renderSurface?.antialias ?? '-'}\``,
    `- 启动参数：\`${report.environment.launchArgs.join(' ')}\``,
    '',
    '## 静置采样',
    '',
    `- 输出帧数 \`${idle.frameCount}\`，平均 \`${idle.averageFps}\` FPS`,
    `- 输出帧间隔 p50 / p95 / max：\`${idle.frameGapMs.p50} / ${idle.frameGapMs.p95} / ${idle.frameGapMs.max} ms\``,
    `- 原始 rAF 间隔 \`${idle.rawRafFrameCount}\` 帧，p50 / p95 / max：\`${idle.rawRafGapMs.p50} / ${idle.rawRafGapMs.p95} / ${idle.rawRafGapMs.max} ms\`，原始 \`${idle.rawRafAverageFps}\` FPS`,
    `- 主循环 total p50 / p95 / max：\`${idle.loopSummary.loopTotalMs.p50} / ${idle.loopSummary.loopTotalMs.p95} / ${idle.loopSummary.loopTotalMs.max} ms\``,
    `- 渲染 total p50 / p95 / max：\`${idle.renderSummary.total.p50} / ${idle.renderSummary.total.p95} / ${idle.renderSummary.total.max} ms\``,
    `- 角色渲染 telemetry：pose \`${idle.renderSummary.actorPose.p95} ms / 帧更新 ${idle.renderSummary.actorPoseUpdates.p95}\`，main \`${idle.renderSummary.actorMain.p95} ms\`，blended \`${idle.renderSummary.actorBlended.p95} ms\``,
    `- 慢帧数：\`${idle.slowFrameCount}\``,
    ...idleSlowFrames.map(formatSlowFrame),
    '',
    '## 移动采样',
    '',
    `- 首输入延迟：\`${movement.waitedForMotionMs} ms\``,
    `- 输出帧数 \`${movement.frames.frameCount}\`，平均 \`${movement.frames.averageFps}\` FPS`,
    `- 逐帧速度 P05 / P50 / P95 / max：\`${movement.movingFrameSpeedP05} / ${movement.medianMovingFrameSpeed} / ${movement.movingFrameSpeedP95} / ${movement.movingFrameSpeedMax}\``,
    `- 最快帧样本：\`${(movement.fastestFrameSamples ?? []).slice(0, 3).map((sample) => (
      `${sample.speed} @ ${sample.dt}ms (err ${sample.predictionError})`
    )).join(' / ')}\``,
    `- 移速均值：\`${movement.averageSpeed}\`，权威速度 \`${movement.authoritativeSpeeds.join(',')}\``,
    `- 预测时钟最大超前：\`${movement.maxPredictionClockLeadMs} ms\`，与渲染时钟同源 \`${movement.predictionClockAligned}\``,
    `- 移动帧比：\`${movement.movingFrameRatio}\`，丢帧 \`${movement.skippedFrameCount}\``,
    `- 输出帧间隔 p50 / p95 / max：\`${movement.frames.frameGapMs.p50} / ${movement.frames.frameGapMs.p95} / ${movement.frames.frameGapMs.max} ms\``,
    `- 原始 rAF 间隔 \`${movement.frames.rawRafFrameCount}\` 帧，p50 / p95 / max：\`${movement.frames.rawRafGapMs.p50} / ${movement.frames.rawRafGapMs.p95} / ${movement.frames.rawRafGapMs.max} ms\`，原始 \`${movement.frames.rawRafAverageFps}\` FPS`,
    `- 主循环 total p50 / p95 / max：\`${movement.frames.loopSummary.loopTotalMs.p50} / ${movement.frames.loopSummary.loopTotalMs.p95} / ${movement.frames.loopSummary.loopTotalMs.max} ms\``,
    `- 慢帧数：\`${movement.frames.slowFrameCount}\``,
    ...movementSlowFrames.map(formatSlowFrame),
    '',
    '## 地表光照',
    '',
    `- Zone 199 \`lg\` 资产：\`${report.runtime.clientDetail?.uploadedLightingLayerCount ?? 0}/${report.runtime.clientDetail?.lightingAssetCount ?? 0}\`，纹理就绪 \`${report.runtime.clientDetail?.lightingTextureReady === true}\``,
    `- Detail / decal 就绪：\`${report.runtime.clientDetail?.detailTextureReady === true}\` / \`${report.runtime.clientDetail?.decalTextureReady === true}\`，失败资产 \`${report.runtime.clientDetail?.failedAssetCount ?? '-'}\``,
    '',
    '## 长任务与诊断',
    '',
    `- Long Task API：\`${longTasks.supported ? 'supported' : 'unsupported'}\`；条数 \`${longTasks.count}\`；max \`${longTasks.maxDurationMs ?? 0} ms\``,
    `- 浏览器错误：控制台 \`${report.diagnostics.consoleErrors.length}\`、页面 \`${report.diagnostics.pageErrors.length}\`、请求失败 \`${report.diagnostics.requestFailures.length}\`、HTTP≥400 \`${report.diagnostics.failedResponses.length}\``,
    `- 服务端错误：\`${report.serverErrors.length}\``,
    '',
    '## 复现',
    '',
    '```powershell',
    'Push-Location gayax-web',
    'node scripts/runtime-performance-smoke.mjs',
    'Pop-Location',
    '```',
    '',
  ].join('\n');
}

fs.mkdirSync(outputDir, { recursive: true });
const serverErrors = [];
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
const report = {
  schema: 'gayax-runtime-performance-v1',
  startedAt: new Date().toISOString(),
  finishedAt: null,
  status: 'running',
  baseUrl,
  environment: {
    node: process.version,
    browser: chromePath,
    headless: true,
    launchArgs,
    targetZoneId: '199',
    starterVillageId,
    note: '使用 disable-frame-rate-limit/disable-gpu-vsync 做压力采样；应用层 4ms 节奏器带 0.5ms 抖动容差，保留 60/144/240Hz 原始刷新并抑制异常密集 burst。',
  },
  setup: null,
  runtime: null,
  measurements: {},
  assertions: {},
  diagnostics: null,
  serverErrors,
  artifacts: { screenshot: path.basename(screenshotPath) },
};
let browser = null;

try {
  const registration = await api('/api/register', {
    method: 'POST',
    body: {
      username,
      displayName: '运行时性能验收',
      password,
    },
  });
  const created = await api('/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: characterName,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId,
    },
  });
  report.setup = {
    account: username,
    characterName,
    characterId: created.character.id,
    starterVillageId,
    reportedOrigin: created.character.origin ?? null,
  };

  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: launchArgs,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
  }, registration.token);
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page);
  report.diagnostics = diagnostics;
  const loadStartedAt = Date.now();
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
  const card = page.locator('#characterList .character-card').filter({
    hasText: characterName,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 20_000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 30_000 });
  await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 90_000 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return document.querySelector('#hudWorldName')?.textContent?.trim() === '北海之国'
      && assets.render?.real > 0
      && assets.render?.fallback === 0
      && assets.render?.loading === 0
      && assets.environment?.real > 0
      && assets.environment?.loading === 0
      && Boolean(canvas?.__gayaxMovementState);
  }, null, { timeout: 90_000 });
  const readyAtMs = Date.now() - loadStartedAt;
  await delay(3_000);
  report.setup.readyAtMs = readyAtMs;
  report.runtime = await readRuntimeState(page);
  const initialCoords = parseCoords(report.runtime.coords);
  assert.ok(initialCoords, '进入 Zone 199 后未读取到 HUD 坐标');

  await beginPerformanceObservation(page);
  const idleWindow = await sampleIdleWindow(page, 4_200);
  const movementMeasurement = await measureMovement(page);
  const rawLongTasks = await finishPerformanceObservation(page);
  const performanceBuffers = await readPerformanceBuffers(page);
  const idle = {
    startedAt: round(idleWindow.startedAt, 2),
    endedAt: round(idleWindow.endedAt, 2),
    ...summarizeFrameWindow(performanceBuffers.idleFrames),
  };
  const movement = summarizeMovementCapture(
    movementMeasurement,
    performanceBuffers.movementFrames,
  );
  const longTaskDurations = rawLongTasks.records.map((record) => record.duration);
  const longTasks = {
    supported: rawLongTasks.supported,
    observationStartedAt: round(rawLongTasks.startedAt, 2),
    observationEndedAt: round(rawLongTasks.endedAt, 2),
    count: rawLongTasks.records.length,
    over100MsCount: rawLongTasks.records.filter((record) => (
      record.duration > 100
    )).length,
    totalDurationMs: round(
      rawLongTasks.records.reduce((total, record) => total + record.duration, 0),
      2,
    ),
    maxDurationMs: longTaskDurations.length
      ? round(Math.max(...longTaskDurations), 2)
      : 0,
    records: rawLongTasks.records.map((record) => ({
      name: record.name,
      startTime: round(record.startTime, 2),
      duration: round(record.duration, 2),
    })),
  };
  const finalRuntime = await readRuntimeState(page);
  const serverHealth = await api('/api/health');
  await page.screenshot({ path: screenshotPath });
  report.measurements = {
    idle,
    movement,
    longTasks,
    finalRuntime,
    serverScheduler: serverHealth.scheduler ?? null,
  };
  report.assertions = {
    zone199LoadedWithRealSceneAndCharacter: (
      report.runtime.worldName === '北海之国'
      && report.runtime.render?.real > 0
      && report.runtime.render?.fallback === 0
      && report.runtime.environment?.real > 0
      && report.runtime.environment?.loading === 0
    ),
    renderSurfaceBudgetTelemetryExposed: (
      report.runtime.renderSurface?.cssWidth === 1440
      && report.runtime.renderSurface?.cssHeight === 900
      && report.runtime.renderSurface?.pixelWidth === 1440
      && report.runtime.renderSurface?.pixelHeight === 900
      && report.runtime.renderSurface?.pixelCount === 1_296_000
      && report.runtime.renderSurface?.pixelCount
        <= report.runtime.renderSurface?.maxPixels
      && report.runtime.renderSurface?.antialias === false
    ),
    actorPoseBudgetTelemetryEnforced: (
      Number.isFinite(idle.lastFrame?.render?.actorPoseUpdates)
      && idle.lastFrame.render.actorPoseUpdates <= 2
      && Number.isFinite(idle.lastFrame?.render?.actorPoseBudgetDeferred)
      && Number.isFinite(movement.frames.lastFrame?.render?.actorPoseUpdates)
      && movement.frames.lastFrame.render.actorPoseUpdates <= 2
    ),
    clientDetailLightingUploaded: (
      report.runtime.clientDetail?.worldId === '199'
      && report.runtime.clientDetail?.lightingAssetCount === 5
      && report.runtime.clientDetail?.uploadedLightingLayerCount === 5
      && report.runtime.clientDetail?.lightingTextureReady === true
      && report.runtime.clientDetail?.failedAssetCount === 0
      && Object.keys(report.runtime.clientDetail?.errors ?? {}).length === 0
    ),
    idleFrameRateHealthy: (
      idle.frameCount >= 100
      && idle.averageFps >= 85
      && idle.frameGapMs.p95 <= 32
      && idle.frameGapMs.max <= 80
    ),
    idleMainLoopHealthy: (
      idle.loopSummary.loopTotalMs.p95 <= 20
      && idle.loopSummary.loopRenderMs.p95 <= 20
    ),
    movementCompletesWithoutStepStutter: (
      movement.coordsChanged
      && !movement.motionTimedOut
      && movement.eligibleFrameCount >= 20
      && movement.movingFrameRatio >= 0.85
      && movement.skippedFrameCount === 0
    ),
    movementSpeedMatchesOriginal100: (
      movement.averageSpeed >= 8.5
      && movement.averageSpeed <= 11.5
      && movement.movingFrameSpeedP05 >= 8.5
      && movement.medianMovingFrameSpeed >= 9.2
      && movement.medianMovingFrameSpeed <= 10.8
      && movement.movingFrameSpeedP95 <= 12
      && movement.movingFrameSpeedMax <= 14
      && movement.authoritativeSpeeds.length === 1
      && movement.authoritativeSpeeds[0] === 10
    ),
    movementPredictionClockAligned: movement.predictionClockAligned,
    movementFramePacingHealthy: (
      movement.waitedForMotionMs <= 180
      && movement.frames.averageFps >= 80
      && movement.frames.frameGapMs.p95 <= 32
      && movement.frames.frameGapMs.max <= 80
      && movement.frames.loopSummary.loopTotalMs.p95 <= 20
    ),
    noLongTasksOver100Ms: (
      !longTasks.supported || longTasks.over100MsCount === 0
    ),
    terrainCollisionPredictionActive: movement.terrainCollisionUsable,
    schedulerHonorsFixedSubstepConfiguration: (
      serverHealth.scheduler?.fixedStepMs === 50
      && serverHealth.scheduler?.tickRate === 20
      && serverHealth.scheduler?.maxCatchUpMs === 500
    ),
    browserAndServerDiagnosticsClean: (
      diagnostics.consoleErrors.length === 0
      && diagnostics.pageErrors.length === 0
      && diagnostics.requestFailures.length === 0
      && diagnostics.failedResponses.length === 0
      && serverErrors.length === 0
    ),
  };
  assert.equal(
    Object.values(report.assertions).every(Boolean),
    true,
    JSON.stringify(report.assertions),
  );
  report.status = 'passed';
} catch (error) {
  report.status = 'failed';
  report.error = error?.stack || error?.message || String(error);
  throw error;
} finally {
  if (browser) await browser.close().catch(() => {});
  await app.close().catch(() => {});
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(reportMarkdownPath, buildMarkdown(report));
}

console.log(JSON.stringify({
  report: reportJsonPath,
  markdown: reportMarkdownPath,
  screenshot: screenshotPath,
  status: report.status,
  assertions: report.assertions,
  idle: {
    averageFps: report.measurements.idle?.averageFps,
    frameGapMs: report.measurements.idle?.frameGapMs,
    rawRafGapMs: report.measurements.idle?.rawRafGapMs,
    rawRafAverageFps: report.measurements.idle?.rawRafAverageFps,
    loopTotalMs: report.measurements.idle?.loopSummary?.loopTotalMs,
    renderTotalMs: report.measurements.idle?.renderSummary?.total,
  },
  movement: report.measurements.movement
    ? {
      averageFps: report.measurements.movement.frames?.averageFps,
      averageSpeed: report.measurements.movement.averageSpeed,
      movingFrameSpeedP05: report.measurements.movement.movingFrameSpeedP05,
      medianMovingFrameSpeed: report.measurements.movement.medianMovingFrameSpeed,
      movingFrameSpeedP95: report.measurements.movement.movingFrameSpeedP95,
      movingFrameSpeedMax: report.measurements.movement.movingFrameSpeedMax,
      movingFrameRatio: report.measurements.movement.movingFrameRatio,
      waitedForMotionMs: report.measurements.movement.waitedForMotionMs,
      frameGapMs: report.measurements.movement.frames?.frameGapMs,
      rawRafGapMs: report.measurements.movement.frames?.rawRafGapMs,
      rawRafAverageFps: report.measurements.movement.frames?.rawRafAverageFps,
      loopTotalMs: report.measurements.movement.frames?.loopSummary?.loopTotalMs,
    }
    : null,
  longTasks: report.measurements.longTasks
    ? {
      supported: report.measurements.longTasks.supported,
      count: report.measurements.longTasks.count,
      over100MsCount: report.measurements.longTasks.over100MsCount,
      maxDurationMs: report.measurements.longTasks.maxDurationMs,
    }
    : null,
}, null, 2));
