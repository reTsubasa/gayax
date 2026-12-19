#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  RF_W042_ASSERTION_NAMES,
  RF_W042_CLASSIC_EVIDENCE,
  RF_W042_CONTRACT_SCHEMA,
  RF_W042_GENERATED_AT,
  RF_W042_HUD_DATASET_ATTRIBUTES,
  RF_W042_HUD_DATASET_KEYS,
  RF_W042_ISSUE,
  RF_W042_ISSUE_NUMBER,
  RF_W042_RESIDUAL_REGISTER_SCHEMA,
  RF_W042_RESIDUAL_SPECS,
  RF_W042_ROUND,
  RF_W042_WORK_ITEM,
  assertRfW042ContractInvariants,
  assertRfW042ResidualRegisterInvariants,
  buildRfW042Contract,
  buildRfW042ResidualRegister,
  inspectRfW042SourceWiring,
  resolveZoneMapPointerTelemetry,
  stableJson,
} from '../public/rf-w042-zone-map-hud-contract.js';
import {
  fitZoneMapLayout,
  resolveZoneEntryAnnouncement,
  resolveZoneMapArrow,
  worldToZoneMapCanvasPoint,
} from '../public/zone-map-ux.js';

export const RF_W042_VERIFIER_SCHEMA =
  'gayax-rf-w042-zone-map-hud-verifier-v1';
export const RF_W042_MANIFEST_SCHEMA =
  'gayax-rf-w042-zone-map-hud-manifest-v1';
export const RF_W042_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'manifest.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W042_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w042-zone-map-hud';
export const RF_W042_SOURCE_INPUT_PATHS = Object.freeze([
  'gayax-web/public/game-app.js',
  'gayax-web/public/index.html',
  'gayax-web/public/rf-w042-zone-map-hud-contract.js',
  'gayax-web/public/zone-map-ux.js',
  'gayax-web/scripts/qa-rf-w042-zone-map-hud-browser.mjs',
  'gayax-web/scripts/qa-rf-w042-zone-map-hud.mjs',
  'gayax-web/scripts/verify-rf-w042-zone-map-hud.mjs',
  'gayax-web/test/rf-w042-zone-map-hud.test.js',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W042_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w042-zone-map-hud',
);

const CONTRACT_FILE = 'contract.json';
const MANIFEST_FILE = 'manifest.json';
const REPORT_FILE = 'report.md';
const RESIDUAL_FILE = 'residual-register.json';
const CONTENT_FILES = Object.freeze([
  CONTRACT_FILE,
  REPORT_FILE,
  RESIDUAL_FILE,
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 1;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? lines - 1 : lines;
}

function normalizeRelative(filePath) {
  return filePath.replaceAll('\\', '/');
}

function artifactIdentity(name, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: name,
    bytes: buffer.length,
    lines: text.includes('\u0000') ? null : countLines(buffer),
    sha256: sha256(buffer),
  };
}

function sourceIdentity(relativePath, buffer) {
  return {
    path: normalizeRelative(relativePath),
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function expectedArtifactSet() {
  return [...RF_W042_VERIFIER_ARTIFACT_NAMES].sort();
}

function expectedContentSet() {
  return [...CONTENT_FILES].sort();
}

function mismatch(code, details = {}) {
  return { code, ...details };
}

function assertSame(mismatches, code, actual, expected, details = {}) {
  if (!isDeepStrictEqual(actual, expected)) {
    mismatches.push(mismatch(code, {
      actual,
      expected,
      ...details,
    }));
  }
}

export function inspectRfW042SourceInputs(overrides = new Map()) {
  const lookup = overrides instanceof Map ? overrides : new Map();
  return new Map(RF_W042_SOURCE_INPUT_PATHS.map((relativePath) => {
    const normalized = normalizeRelative(relativePath);
    const override = lookup.get(normalized) ?? lookup.get(relativePath);
    const buffer = override === undefined
      ? fs.readFileSync(path.join(repoRoot, relativePath))
      : Buffer.isBuffer(override)
        ? Buffer.from(override)
        : Buffer.from(String(override), 'utf8');
    return [normalized, buffer];
  }));
}

function projectVillagePoint(village) {
  const layout = fitZoneMapLayout({
    canvasWidth: 264,
    canvasHeight: 148,
    worldWidth: village.worldSize.width,
    worldHeight: village.worldSize.height,
    padding: 7,
  });
  const point = worldToZoneMapCanvasPoint(
    village.spawn.x,
    village.spawn.y,
    {
      worldWidth: village.worldSize.width,
      worldHeight: village.worldSize.height,
      layout,
    },
  );
  return { layout, point };
}

function assertNear(actual, expected, tolerance = 1e-9, detail = '') {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${detail || 'value'} ${actual} != ${expected} (±${tolerance})`,
  );
}

export function renderRfW042Report(
  contract,
  residualRegister,
  sourceWiring = null,
) {
  const villages = contract.starterVillages;
  const cross = contract.crossZoneAcceptance;
  const classic = contract.classicEvidence;
  const wired = sourceWiring?.wired === true;
  const lines = [
    '# RF-W042 所在 Zone 主地图、方向箭头与地区播报',
    '',
    `- Work item：\`${contract.workItem}\`；Issue：\`${contract.issue}\`；Round：\`${contract.round}\`；生成时间：\`${contract.generatedAt}\`。`,
    '- 玩家主图仅指 `#zoneMapCard #zoneMapCanvas`；不把 `#utilityDrawer` 世界地图或 Minimap 冒充主图。',
    `- 当前运行时接线守卫：\`${wired ? 'passed' : 'failed'}\`；仍不宣称原版 HUD、五区 PNG 路由或运行态像素已 1:1。`,
    '',
    '## 原版定位',
    '',
    `- E123：Map \`${classic.hudGeometry.mainMapSize.join('×')}\`、MapFrame \`${classic.hudGeometry.mapFrameSize.join('×')}\`、Minimap \`${classic.hudGeometry.minimapSize.join('×')}\`、Direction \`${classic.hudGeometry.directionAtlasSize.join('×')}\` / cell \`${classic.hudGeometry.directionCellSize.join('×')}\`；公告 messageId \`${classic.announcement.messageId}\`，模板 \`${classic.announcement.template}\`（${classic.announcement.colorName}）。`,
    '- E126：主图与 throttle 均按 `ge → noImageBand → ep → el → es → fr` 顺序和开区间判定；EP/ES 图像交叉接线、`noImageBand` throttle 未初始化尺寸风险保留为静态边界。',
    '- E126：原版投影为 `(targetX + worldX, targetY - worldY) / (4 / scale)`；main marker 相对偏移为 `projected - halfRect`，throttle 为 `projected + offset`。本轮现代 HUD 继续使用归一化 Y-down fit，不据此猜改原版路由。',
    '- E127：Direction 初始量化 frame cache 为 `0`，公式 `floor((rawAngle >>> 0) * f32(1/15))` 且仅 `24→0`；heading `100` 为 sentinel，live MinDirection atlas 像素方向仍开放。',
    '- E129：Minimap child IDs 为 `1..4`、无 id0；tier 表 8 行且 writer 无边界检查；`UseMinimapExt` 只写 `+0xf8/+0xfc/+0x100`，不改路由、zoom、tier 或 flags。',
    '',
    '## 实现要求',
    '',
    '- 在原版基线之上做最小、可回滚的可观测性接线：保留现有主图绘制、文案、覆盖率和视觉样式，只增加当前主角指针的确定性 dataset 投影合同。',
    '- 指针旋转必须复用 `resolveZoneMapArrow` 与 `zoneMap.selfRotation`：移动时取实时向量；松键后保持最后方向；首次入场及重连从 frame 0 开始。',
    '- 跨区必须递增 generation、替换当前 Zone 主图与坐标投影，并只播报一次 `进入目标地区。`；321 的现代播报与原版 bit0 抑制差异继续显式保留。',
    '- `cleanupGame()` 必须清除全部 W042 dataset，不能让离场、换区或重连复用旧指针遥测。',
    '',
    '## 失败断言',
    '',
    '- TDD 基线命令 `node --test --test-reporter=spec gayax-web/test/rf-w042-zone-map-hud.test.js` 必须在未接线时失败于 `runtime-wiring-is-present-and-source-bounded`。',
    '- 失败原因必须仅指向缺少 W042 import / pointer dataset / cleanup 标记，而不是既有三村、地图连通性或 shell 回归。',
    '- 任何经典 PNG 名称（五区图、MapFrame、Minimap、Direction）进入当前运行态主图路径即失败；任何将 `#utilityDrawer` dataset 当主图遥测的实现也即失败。',
    '',
    '## 最小实现',
    '',
    '- 新增 `public/rf-w042-zone-map-hud-contract.js` 冻结证据、量纲、残差与遥测描述器；运行时仅由 `game-app.js` 引入 `resolveZoneMapPointerTelemetry`。',
    '- `drawZoneMap()` 在绘制 completed 的 self arrow 后写入 11 个 dataset：`data-map-kind`、`data-zone-id`、`data-zone-map-generation`、`data-pointer-projection`、`data-pointer-x/y`、`data-pointer-world-x/y`、`data-pointer-rotation`、`data-pointer-state`、`data-pointer-rotation-source`。',
    '- `cleanupGame()` 删除上述 11 个 dataset；不修改 canvas 尺寸、配色、底图算法、HTML、CSS、服务器、数据库或共享索引。',
    '- W041 曾固定修改前 `game-app.js`（271,683 B / SHA-256 `ab722f26fc11f69b89d543bb9bcd9a86ac0115c93906aded3be80f1a1e81843`）；本切片不编辑 W041，最终由 root 协调 post-W042 重 pin。',
    '',
    '## 验收矩阵',
    '',
    '| Zone | 地名 | 出生坐标 | 世界尺寸 | 覆盖率 | 层数 | 播报 |',
    '| --- | --- | --- | --- | --- | ---: | --- |',
    ...villages.map((village) => (
      `| ${village.zoneId} | ${village.placeName} | (${village.spawn.x}, ${village.spawn.y}) | ${village.worldSize.width}×${village.worldSize.height} | \`${village.coverage}\` | ${village.baseMapLayers} | ${village.announcement} |`
    )),
    `| ${cross.toZoneId} | ${cross.toPlaceName} | (${cross.spawn.x}, ${cross.spawn.y}) | ${cross.worldSize.width}×${cross.worldSize.height} | \`${cross.coverage}\` | ${cross.baseMapLayers} | ${cross.announcement} |`,
    '',
    '- 初始入场：`stationary / initial-frame0 / rotation=0`，位置等于当前 Zone 归一化 Y-down 投影。',
    '- 移动：`moving / motion`，投影与旋转随角色位置和向量变化；松键：`stationary / retained-rotation`，位置与最后旋转保持。',
    '- `399→321`：generation 递增，标题/ARIA 切到水牢 `区域地形图`，0 层底图 + 地形回退，播报与聊天各仅一条 `进入水牢地区。`。',
    '- 重连：服务端恢复存档坐标，初始 dir 归零，dataset 回到 `stationary / initial-frame0`。',
    '- 浏览器实跑与截图由 `qa-rf-w042-zone-map-hud-browser.mjs` 独立写入 `gayax-web/output/forward-rf-w042-browser/`。',
    '',
    '## 具名残余',
    '',
    '| ID | 区域 | 状态 | 边界 | 说明 |',
    '| --- | --- | --- | --- | --- |',
    ...residualRegister.residuals.map((entry) => (
      `| ${entry.id} | ${entry.area} | ${entry.status} | \`${entry.boundary}\` | ${entry.summary} |`
    )),
    '',
    '## 回滚',
    '',
    '- 仅移除 `game-app.js` 中 W042 import、pointer descriptor/dataset 写入和 cleanup 删除块，即可恢复基线绘制行为。',
    '- 回滚时同步删除本切片新增的 contract/test/QA/verifier 与输出目录；不得回滚 W041 或触碰其夹具、共享索引和 Git 状态。',
    '- 若已协调 W041 重 pin，回滚后须再次由 root 协调恢复旧 `game-app.js` pin，而非修改 W041 证据内容。',
    '',
    '## 复验',
    '',
    '```powershell',
    'node --check public/rf-w042-zone-map-hud-contract.js',
    'node --check scripts/verify-rf-w042-zone-map-hud.mjs',
    'node --check scripts/qa-rf-w042-zone-map-hud.mjs',
    'node --test --test-reporter=spec test/rf-w042-zone-map-hud.test.js',
    'node scripts/qa-rf-w042-zone-map-hud.mjs --write',
    'node scripts/verify-rf-w042-zone-map-hud.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

function collectAssertions({
  contract,
  residualRegister,
  manifest,
  contentFiles,
  sourceBuffers,
  sourceWiring,
}) {
  assertRfW042ContractInvariants(contract);
  assertRfW042ResidualRegisterInvariants(residualRegister);
  const classic = contract.classicEvidence;

  assert.deepEqual(classic.hudGeometry.mainMapSize, [512, 512]);
  assert.deepEqual(classic.hudGeometry.mapFrameSize, [540, 540]);
  assert.deepEqual(classic.hudGeometry.minimapSize, [141, 146]);
  assert.deepEqual(classic.hudGeometry.directionAtlasSize, [480, 20]);
  assert.deepEqual(classic.hudGeometry.directionCellSize, [20, 20]);
  assert.equal(classic.hudGeometry.directionChildId, 4);
  assert.equal(classic.hudGeometry.directionResource, 'uidata\\Direction.png');

  assert.deepEqual(
    classic.regionRouting.priorityOrder,
    ['ge', 'noImageBand', 'ep', 'el', 'es', 'fr'],
  );
  assert.equal(classic.regionRouting.openIntervals, true);
  assert.equal(classic.regionRouting.swaps[0].requested, 'uidata\\map-es.png');
  assert.equal(classic.regionRouting.swaps[1].requested, 'uidata\\map-ep.png');
  assert.equal(
    classic.regionRouting.noImageBand.releasesAllFiveCachedGlobals,
    true,
  );
  assert.equal(
    classic.regionRouting.noImageBand.throttleUninitializedDimensionRisk,
    true,
  );
  assert.equal(classic.projection.divisor, '4/scale');
  assert.deepEqual(
    classic.projection.throttleDivergenceFixture.mainRelative,
    [456, 406],
  );
  assert.deepEqual(
    classic.projection.throttleDivergenceFixture.throttleRelative,
    [344, 1194],
  );

  const quantizerFixtures = [
    [0, 0],
    [14, 0],
    [15, 1],
    [345, 23],
    [360, 0],
    [375, 25],
    [-1, 286331167],
  ];
  for (const [angle, expected] of quantizerFixtures) {
    const frame = Math.floor(
      (Math.trunc(angle) >>> 0) * Math.fround(1 / 15),
    );
    assert.equal(
      frame === 24 ? 0 : frame,
      expected,
    );
  }
  assert.equal(classic.direction.initialQuantizedFrameCache, 0);
  assert.equal(classic.direction.frame24WrapsTo, 0);

  const location = classic.locationTrigger;
  assert.equal(location.recordCount, 47);
  assert.equal(location.boundaryInclusive, false);
  assert.deepEqual(location.radiusValues, [0, 200]);
  assert.ok(location.bit0SetZoneIds.includes(321));
  assert.ok(location.directNameWhitelist.includes(321));
  assert.equal(location.bit0WhitelistSuppressesResolverAndAnnouncement, true);
  assert.equal(19999 < 200 * 100, true);
  assert.equal(20000 < 200 * 100, false);

  assert.equal(classic.announcement.messageId, 26);
  assert.equal(classic.announcement.template, '进入%s地区。');
  assert.equal(classic.announcement.colorIndex, 4);
  assert.equal(classic.announcement.colorName, 'CLOG_GREEN');

  assert.deepEqual(classic.minimap.childIds, [1, 2, 3, 4]);
  assert.equal(classic.minimap.hasId0Sentinel, false);
  assert.equal(classic.minimap.tierRowCount, 8);
  assert.deepEqual(classic.minimap.tierRowsValidRange, [0, 7]);
  assert.equal(classic.minimap.tierWriterHasBoundsCheck, false);
  assert.equal(classic.minimap.useMinimapExtChangesRoutingZoomTierOrFlags, false);
  assert.deepEqual(
    classic.minimap.useMinimapExtWriterFields,
    ['+0xf8', '+0xfc', '+0x100'],
  );

  assert.equal(contract.starterVillages.length, 3);
  for (const village of contract.starterVillages) {
    const { layout, point } = projectVillagePoint(village);
    const independentPoint = {
      x: layout.originX
        + (village.spawn.x / village.worldSize.width) * layout.drawWidth,
      y: layout.originY
        + (village.spawn.y / village.worldSize.height) * layout.drawHeight,
    };
    assertNear(point.x, independentPoint.x, 1e-12, `${village.zoneId} x`);
    assertNear(point.y, independentPoint.y, 1e-12, `${village.zoneId} y`);
    assert.ok(
      point.y > layout.originY
      && point.y < layout.originY + layout.drawHeight,
      `${village.zoneId} must project Y downward`,
    );
    const descriptor = resolveZoneMapPointerTelemetry({
      zoneId: village.zoneId,
      generation: 1,
      actor: {
        x: village.spawn.x,
        y: village.spawn.y,
        rx: village.spawn.x,
        ry: village.spawn.y,
        dirX: 0,
        dirY: 0,
        isMoving: false,
      },
      point,
      fallbackRotation: 0,
    });
    assert.equal(descriptor.state, 'stationary');
    assert.equal(descriptor.rotationSource, 'initial-frame0');
    assert.equal(descriptor.initialFrameZero, true);
    assert.equal(descriptor.rotation, 0);
  }

  const movingArrow = resolveZoneMapArrow({
    dirX: 0.6,
    dirY: 0.8,
    moving: true,
  });
  const moving = resolveZoneMapPointerTelemetry({
    zoneId: '399',
    generation: 1,
    actor: {
      x: 3831,
      y: 1380,
      rx: 3831,
      ry: 1380,
      dirX: 0.6,
      dirY: 0.8,
      isMoving: true,
    },
    point: { x: 55, y: 29 },
  });
  assert.equal(moving.state, 'moving');
  assert.equal(moving.rotationSource, 'motion');
  assert.equal(moving.hasDirection, true);
  assertNear(moving.rotation, movingArrow.rotation, 1e-12);

  const retained = resolveZoneMapPointerTelemetry({
    zoneId: '399',
    generation: 1,
    actor: {
      x: 3831,
      y: 1380,
      rx: 3831,
      ry: 1380,
      dirX: 0.6,
      dirY: 0.8,
      isMoving: false,
    },
    point: { x: 55, y: 29 },
    fallbackRotation: movingArrow.rotation,
  });
  assert.equal(retained.state, 'stationary');
  assert.equal(retained.rotationSource, 'retained-rotation');
  assertNear(retained.rotation, movingArrow.rotation, 1e-12);
  assert.deepEqual(retained.world, moving.world);
  assert.deepEqual(retained.point, moving.point);

  const cross = contract.crossZoneAcceptance;
  const crossLayout = fitZoneMapLayout({
    canvasWidth: 264,
    canvasHeight: 148,
    worldWidth: cross.worldSize.width,
    worldHeight: cross.worldSize.height,
    padding: 7,
  });
  const crossPoint = worldToZoneMapCanvasPoint(cross.spawn.x, cross.spawn.y, {
    worldWidth: cross.worldSize.width,
    worldHeight: cross.worldSize.height,
    layout: crossLayout,
  });
  const crossDescriptor = resolveZoneMapPointerTelemetry({
    zoneId: cross.toZoneId,
    generation: 2,
    actor: {
      x: cross.spawn.x,
      y: cross.spawn.y,
      rx: cross.spawn.x,
      ry: cross.spawn.y,
      dirX: 0,
      dirY: 0,
      isMoving: false,
    },
    point: crossPoint,
    fallbackRotation: 0,
  });
  assert.equal(crossDescriptor.zoneId, '321');
  assert.equal(crossDescriptor.generation, 2);
  assert.equal(crossDescriptor.rotationSource, 'initial-frame0');
  assert.equal(cross.hasTerrainFallback, true);
  assert.equal(cross.baseMapLayers, 0);
  assert.equal(cross.ariaLabel, '当前区域主地图：水牢。区域地形图。');

  const announcementPayload = {
    world: {
      id: '321',
      name: '水牢',
      spawn: { ...cross.spawn },
    },
    entrySequence: 7,
  };
  const firstAnnouncement = resolveZoneEntryAnnouncement(announcementPayload);
  const duplicateAnnouncement = resolveZoneEntryAnnouncement(
    announcementPayload,
    { previousKey: firstAnnouncement.key },
  );
  assert.equal(firstAnnouncement.text, '进入水牢地区。');
  assert.equal(firstAnnouncement.shouldAnnounce, true);
  assert.equal(duplicateAnnouncement.shouldAnnounce, false);
  assert.equal(duplicateAnnouncement.duplicate, true);

  const reconnectPoint = worldToZoneMapCanvasPoint(3828, 1392, {
    worldWidth: 20000,
    worldHeight: 10000,
    layout: fitZoneMapLayout({
      canvasWidth: 264,
      canvasHeight: 148,
      worldWidth: 20000,
      worldHeight: 10000,
      padding: 7,
    }),
  });
  const reconnectDescriptor = resolveZoneMapPointerTelemetry({
    zoneId: '399',
    generation: 4,
    actor: {
      x: 3828,
      y: 1392,
      rx: 3828,
      ry: 1392,
      dirX: 0,
      dirY: 0,
      isMoving: false,
    },
    point: reconnectPoint,
    fallbackRotation: 0,
  });
  assert.deepEqual(reconnectDescriptor.world, { x: 3828, y: 1392 });
  assert.equal(reconnectDescriptor.rotationSource, 'initial-frame0');

  assert.equal(contract.scope.mainMapOnly, true);
  assert.equal(contract.scope.worldMapDrawerUsedAsMainMap, false);
  assert.equal(contract.scope.minimapUsedAsMainMap, false);
  assert.equal(contract.scope.classicHudAssetsWired, false);
  assert.equal(contract.scope.classicRegionRoutingWired, false);
  assert.equal(contract.scope.locationTriggerWired, false);
  assert.equal(contract.scope.useMinimapExtWired, false);
  assert.equal(contract.scope.originalParityClaim, false);
  assert.deepEqual(contract.modernRuntime.datasetKeys, RF_W042_HUD_DATASET_KEYS);
  assert.deepEqual(
    contract.modernRuntime.datasetAttributes,
    RF_W042_HUD_DATASET_ATTRIBUTES,
  );
  assert.equal(sourceWiring.wired, true);
  assert.equal(sourceWiring.checks.mainMapDatasetWiring, true);
  assert.equal(sourceWiring.checks.cleanupWiring, true);
  assert.equal(sourceWiring.checks.legacyHudAssetsAbsent, true);
  assert.equal(sourceWiring.checks.worldDrawerNotUsedForTelemetry, true);

  assert.equal(residualRegister.residuals.length, 6);
  assert.deepEqual(
    residualRegister.residuals.map((entry) => entry.id),
    RF_W042_RESIDUAL_SPECS.map((entry) => entry.id),
  );
  assert.equal(
    residualRegister.residuals.every((entry) => entry.status === 'open'),
    true,
  );

  assert.deepEqual(manifest.exactFileSet, expectedArtifactSet());
  assert.equal(manifest.selfExcluded, MANIFEST_FILE);
  assert.equal(
    manifest.files.some((entry) => entry.path === MANIFEST_FILE),
    false,
  );
  assert.deepEqual(
    manifest.assertions.map((entry) => entry.id),
    RF_W042_ASSERTION_NAMES,
  );
  assert.equal(manifest.assertions.every((entry) => entry.passed === true), true);
  for (const entry of manifest.files) {
    const buffer = contentFiles.get(entry.path);
    assert.ok(buffer);
    assert.equal(buffer.length, entry.bytes);
    assert.equal(sha256(buffer), entry.sha256);
    assert.equal(countLines(buffer), entry.lines);
  }
  assert.equal(manifest.schema, RF_W042_MANIFEST_SCHEMA);
  assert.equal(manifest.summary.assertionsPassed, RF_W042_ASSERTION_NAMES.length);
  assert.equal(manifest.summary.assertionsTotal, RF_W042_ASSERTION_NAMES.length);
  assert.equal(manifest.summary.residualCount, 6);
  assert.equal(manifest.summary.starterVillageCount, 3);
  assert.equal(manifest.summary.sourceInputCount, RF_W042_SOURCE_INPUT_PATHS.length);
  assert.equal(
    manifest.sourceInputs.some(
      (entry) => entry.path === 'gayax-web/public/game-app.js',
    ),
    true,
  );
  assert.equal(
    sourceBuffers.get('gayax-web/public/game-app.js').toString('utf8')
      .includes("from './rf-w042-zone-map-hud-contract.js'"),
    true,
  );
}

function buildManifest({
  contract,
  residualRegister,
  contentFiles,
  sourceBuffers,
  sourceWiring,
}) {
  const files = expectedContentSet().map((name) => (
    artifactIdentity(name, contentFiles.get(name))
  ));
  const sourceInputs = RF_W042_SOURCE_INPUT_PATHS.map((relativePath) => (
    sourceIdentity(relativePath, sourceBuffers.get(normalizeRelative(relativePath)))
  ));
  const gameApp = sourceInputs.find(
    (entry) => entry.path === 'gayax-web/public/game-app.js',
  );
  return {
    schema: RF_W042_MANIFEST_SCHEMA,
    schemaVersion: 1,
    generatedAt: RF_W042_GENERATED_AT,
    workItem: RF_W042_WORK_ITEM,
    issue: RF_W042_ISSUE,
    issueNumber: RF_W042_ISSUE_NUMBER,
    round: RF_W042_ROUND,
    status: 'passed-contract-and-source-wiring',
    scope: contract.scope,
    exactFileSet: expectedArtifactSet(),
    selfExcluded: MANIFEST_FILE,
    outputsExcludeManifestHash: true,
    files,
    sourceInputs,
    sourceWiring,
    coordination: contract.coordination,
    assertions: RF_W042_ASSERTION_NAMES.map((id) => ({
      id,
      passed: true,
    })),
    summary: {
      assertionsPassed: RF_W042_ASSERTION_NAMES.length,
      assertionsTotal: RF_W042_ASSERTION_NAMES.length,
      residualCount: residualRegister.residuals.length,
      starterVillageCount: contract.starterVillages.length,
      sourceInputCount: sourceInputs.length,
      sourceWiringWired: sourceWiring.wired,
      gameAppBytes: gameApp.bytes,
      gameAppSha256: gameApp.sha256,
      priorW041GameAppBytes:
        contract.coordination.priorW041GameAppPin.bytes,
      priorW041GameAppSha256:
        contract.coordination.priorW041GameAppPin.sha256,
    },
    repro: {
      write: 'node scripts/qa-rf-w042-zone-map-hud.mjs --write',
      verify: 'node scripts/verify-rf-w042-zone-map-hud.mjs --verify',
      browserWrite:
        'node scripts/qa-rf-w042-zone-map-hud-browser.mjs --write',
    },
  };
}

export function verifyRfW042BundleIntegrity(bundle) {
  const mismatches = [];
  if (!bundle || !(bundle.files instanceof Map)) {
    return {
      status: 'failed',
      mismatches: [mismatch('bundle-invalid')],
    };
  }
  try {
    assertRfW042ContractInvariants(bundle.contract);
    assertRfW042ResidualRegisterInvariants(bundle.residualRegister);
  } catch (error) {
    mismatches.push(mismatch('bundle-contract-invalid', {
      message: error?.message ?? String(error),
    }));
  }
  assert.deepEqual(
    [...bundle.files.keys()].sort(),
    expectedArtifactSet(),
  );
  const parsedContract = JSON.parse(
    bundle.files.get(CONTRACT_FILE).toString('utf8'),
  );
  const parsedResiduals = JSON.parse(
    bundle.files.get(RESIDUAL_FILE).toString('utf8'),
  );
  assertSame(
    mismatches,
    'bundle-contract-reassembly-mismatch',
    stableJson(parsedContract),
    stableJson(bundle.contract),
  );
  assertSame(
    mismatches,
    'bundle-residual-reassembly-mismatch',
    stableJson(parsedResiduals),
    stableJson(bundle.residualRegister),
  );
  const gameAppBuffer = bundle.sourceBuffers?.get(
    'gayax-web/public/game-app.js',
  );
  if (!gameAppBuffer) {
    mismatches.push(mismatch('bundle-game-app-source-missing'));
  }
  const sourceWiring = gameAppBuffer
    ? inspectRfW042SourceWiring(gameAppBuffer.toString('utf8'))
    : { wired: false };
  assertSame(
    mismatches,
    'bundle-source-wiring-not-passed',
    sourceWiring.wired,
    true,
  );
  assertSame(
    mismatches,
    'bundle-source-wiring-reassembly-mismatch',
    stableJson(sourceWiring),
    stableJson(bundle.sourceWiring),
  );
  const expectedReport = Buffer.from(
    renderRfW042Report(
      parsedContract,
      parsedResiduals,
      sourceWiring,
    ),
    'utf8',
  );
  if (!bundle.files.get(REPORT_FILE).equals(expectedReport)) {
    mismatches.push(mismatch('bundle-report-reassembly-mismatch', {
      actualSha256: sha256(bundle.files.get(REPORT_FILE)),
      expectedSha256: sha256(expectedReport),
    }));
  }
  const contentFiles = new Map(CONTENT_FILES.map((name) => [
    name,
    bundle.files.get(name),
  ]));
  const expectedManifest = buildManifest({
    contract: parsedContract,
    residualRegister: parsedResiduals,
    contentFiles,
    sourceBuffers: bundle.sourceBuffers,
    sourceWiring,
  });
  const expectedManifestBuffer = Buffer.from(
    stableJson(expectedManifest),
    'utf8',
  );
  const actualManifestBuffer = bundle.files.get(MANIFEST_FILE);
  if (!actualManifestBuffer || !actualManifestBuffer.equals(expectedManifestBuffer)) {
    mismatches.push(mismatch('bundle-manifest-reassembly-mismatch', {
      actualSha256: actualManifestBuffer
        ? sha256(actualManifestBuffer)
        : null,
      expectedSha256: sha256(expectedManifestBuffer),
    }));
  }
  if (
    actualManifestBuffer
    && actualManifestBuffer.toString('utf8').includes(sha256(actualManifestBuffer))
  ) {
    mismatches.push(mismatch('manifest-self-hash-violation'));
  }
  if (
    expectedManifest.files.some((entry) => entry.path === MANIFEST_FILE)
  ) {
    mismatches.push(mismatch('manifest-files-include-self'));
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    reassembled: {
      files: new Map([
        ...contentFiles,
        [MANIFEST_FILE, expectedManifestBuffer],
      ]),
      manifest: expectedManifest,
    },
  };
}

export function createRfW042Bundle({
  sourceOverrides = new Map(),
  contract = null,
  residualRegister = null,
} = {}) {
  const sourceBuffers = inspectRfW042SourceInputs(sourceOverrides);
  const sourceWiring = inspectRfW042SourceWiring(
    sourceBuffers.get('gayax-web/public/game-app.js').toString('utf8'),
  );
  if (!sourceWiring.wired) {
    const missing = Object.entries(sourceWiring.checks)
      .filter(([, passed]) => !passed)
      .map(([name]) => name);
    throw new Error(`RF-W042 runtime wiring incomplete: ${missing.join(', ')}`);
  }
  const liveContract = contract ?? buildRfW042Contract();
  assertRfW042ContractInvariants(liveContract);
  const liveResiduals = residualRegister ?? buildRfW042ResidualRegister();
  assertRfW042ResidualRegisterInvariants(liveResiduals);
  const contentFiles = new Map([
    [CONTRACT_FILE, Buffer.from(stableJson(liveContract), 'utf8')],
    [
      REPORT_FILE,
      Buffer.from(
        renderRfW042Report(liveContract, liveResiduals, sourceWiring),
        'utf8',
      ),
    ],
    [RESIDUAL_FILE, Buffer.from(stableJson(liveResiduals), 'utf8')],
  ]);
  const manifest = buildManifest({
    contract: liveContract,
    residualRegister: liveResiduals,
    contentFiles,
    sourceBuffers,
    sourceWiring,
  });
  collectAssertions({
    contract: liveContract,
    residualRegister: liveResiduals,
    manifest,
    contentFiles,
    sourceBuffers,
    sourceWiring,
  });
  const files = new Map([
    ...contentFiles,
    [MANIFEST_FILE, Buffer.from(stableJson(manifest), 'utf8')],
  ]);
  const bundle = {
    contract: liveContract,
    residualRegister: liveResiduals,
    manifest,
    files,
    sourceBuffers,
    sourceWiring,
  };
  const integrity = verifyRfW042BundleIntegrity(bundle);
  assert.equal(
    integrity.status,
    'verified',
    JSON.stringify(integrity.mismatches),
  );
  return bundle;
}

export function inspectRfW042OutputDirectory(
  directory = RF_W042_OUTPUT_DIRECTORY,
  { allowMissing = false } = {},
) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        exists: false,
        entries: [],
        buffers: new Map(),
        mismatches: [],
      };
    }
    return {
      exists: false,
      entries: [],
      buffers: new Map(),
      mismatches: [mismatch(
        error?.code === 'ENOENT'
          ? 'output-directory-missing'
          : 'output-directory-unreadable',
        {
          path: normalizeRelative(directory),
          error: error?.code ?? null,
        },
      )],
    };
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      entries: [],
      buffers: new Map(),
      mismatches: [mismatch('output-directory-is-symlink-or-junction', {
        path: normalizeRelative(directory),
      })],
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      entries: [],
      buffers: new Map(),
      mismatches: [mismatch('output-path-is-not-directory', {
        path: normalizeRelative(directory),
      })],
    };
  }
  const entries = fs.readdirSync(directory)
    .sort();
  const mismatches = [];
  assertSame(
    mismatches,
    'exact-file-set-mismatch',
    entries,
    expectedArtifactSet(),
  );
  const buffers = new Map();
  for (const name of entries) {
    const filePath = path.join(directory, name);
    const entryStat = fs.lstatSync(filePath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push(mismatch('non-regular-entry', {
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      }));
      continue;
    }
    buffers.set(name, fs.readFileSync(filePath));
  }
  return {
    exists: true,
    entries,
    buffers,
    mismatches,
  };
}

export function verifyRfW042OutputDirectory(
  directory = RF_W042_OUTPUT_DIRECTORY,
  { bundle = createRfW042Bundle() } = {},
) {
  const inspected = inspectRfW042OutputDirectory(directory);
  const integrity = verifyRfW042BundleIntegrity(bundle);
  const mismatches = [
    ...inspected.mismatches,
    ...integrity.mismatches,
  ];
  if (inspected.exists) {
    for (const name of RF_W042_VERIFIER_ARTIFACT_NAMES) {
      const actual = inspected.buffers.get(name);
      const expected = bundle.files.get(name);
      if (!actual) {
        mismatches.push(mismatch('artifact-file-missing', { name }));
        continue;
      }
      if (!expected) {
        mismatches.push(mismatch('bundle-file-missing', { name }));
        continue;
      }
      if (!actual.equals(expected)) {
        mismatches.push(mismatch('artifact-byte-mismatch', {
          name,
          actualBytes: actual.length,
          expectedBytes: expected.length,
          actualSha256: sha256(actual),
          expectedSha256: sha256(expected),
        }));
      }
    }
  }
  let diskManifest = null;
  const manifestBuffer = inspected.buffers.get(MANIFEST_FILE);
  if (manifestBuffer) {
    try {
      diskManifest = JSON.parse(manifestBuffer.toString('utf8'));
      assertSame(
        mismatches,
        'manifest-schema-mismatch',
        diskManifest.schema,
        RF_W042_MANIFEST_SCHEMA,
      );
      assertSame(
        mismatches,
        'manifest-exact-set-mismatch',
        diskManifest.exactFileSet,
        expectedArtifactSet(),
      );
      assertSame(
        mismatches,
        'manifest-self-exclusion-mismatch',
        diskManifest.files.some((entry) => entry.path === MANIFEST_FILE),
        false,
      );
      assertSame(
        mismatches,
        'manifest-self-hash-violation',
        manifestBuffer.toString('utf8').includes(sha256(manifestBuffer)),
        false,
      );
      for (const record of diskManifest.files ?? []) {
        const content = inspected.buffers.get(record.path);
        if (!content) {
          mismatches.push(mismatch('manifest-listed-file-missing', {
            path: record.path,
          }));
          continue;
        }
        assertSame(
          mismatches,
          'manifest-listed-file-bytes-mismatch',
          content.length,
          record.bytes,
          { path: record.path },
        );
        assertSame(
          mismatches,
          'manifest-listed-file-sha256-mismatch',
          sha256(content),
          record.sha256,
          { path: record.path },
        );
        assertSame(
          mismatches,
          'manifest-listed-file-lines-mismatch',
          countLines(content),
          record.lines,
          { path: record.path },
        );
      }
    } catch (error) {
      mismatches.push(mismatch('manifest-invalid-json', {
        message: error?.message ?? String(error),
      }));
    }
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    inspected,
    bundle,
    manifest: diskManifest,
  };
}

export function writeRfW042Artifacts(
  directory = RF_W042_OUTPUT_DIRECTORY,
  { bundle = createRfW042Bundle() } = {},
) {
  const before = inspectRfW042OutputDirectory(directory, {
    allowMissing: true,
  });
  const blocking = before.mismatches.filter(
    (entry) => entry.code !== 'exact-file-set-mismatch',
  );
  if (blocking.length > 0) throw new Error(JSON.stringify(blocking));
  const unexpected = before.entries.filter(
    (entry) => !RF_W042_VERIFIER_ARTIFACT_NAMES.includes(entry),
  );
  if (unexpected.length > 0) {
    throw new Error(`输出目录包含未知条目：${unexpected.join(', ')}`);
  }
  if (!before.exists) fs.mkdirSync(directory, { recursive: true });
  for (const name of RF_W042_VERIFIER_ARTIFACT_NAMES) {
    const buffer = bundle.files.get(name);
    if (!buffer) throw new Error(`bundle missing ${name}`);
    fs.writeFileSync(path.join(directory, name), buffer);
  }
  const readback = verifyRfW042OutputDirectory(directory, { bundle });
  if (readback.status !== 'verified') {
    throw new Error(JSON.stringify(readback.mismatches));
  }
  return readback;
}

export function runRfW042OutputMutationChecks(
  bundle = createRfW042Bundle(),
) {
  const temporaryRoots = [];
  const makeTempRoot = (name) => {
    const root = fs.mkdtempSync(
      path.join(os.tmpdir(), `gayax-rf-w042-${name}-`),
    );
    temporaryRoots.push(root);
    return root;
  };
  const checks = [];
  const record = (name, result, detected) => {
    checks.push({
      name,
      status: detected ? 'detected' : 'missed',
      mismatches: result.mismatches,
    });
  };
  try {
    const missingDir = path.join(makeTempRoot('missing'), 'out');
    writeRfW042Artifacts(missingDir, { bundle });
    fs.rmSync(path.join(missingDir, REPORT_FILE));
    const missingResult = verifyRfW042OutputDirectory(
      missingDir,
      { bundle },
    );
    record(
      'missing-entry',
      missingResult,
      missingResult.mismatches.some(
        (entry) => entry.code === 'artifact-file-missing',
      ),
    );

    const extraDir = path.join(makeTempRoot('extra'), 'out');
    writeRfW042Artifacts(extraDir, { bundle });
    fs.writeFileSync(path.join(extraDir, 'extra.txt'), 'extra\n');
    const extraResult = verifyRfW042OutputDirectory(extraDir, { bundle });
    record(
      'extra-entry',
      extraResult,
      extraResult.mismatches.some(
        (entry) => entry.code === 'exact-file-set-mismatch',
      ),
    );

    const tamperDir = path.join(makeTempRoot('tamper'), 'out');
    writeRfW042Artifacts(tamperDir, { bundle });
    fs.appendFileSync(path.join(tamperDir, REPORT_FILE), '\n');
    const tamperResult = verifyRfW042OutputDirectory(tamperDir, { bundle });
    record(
      'tampered-entry',
      tamperResult,
      tamperResult.mismatches.some(
        (entry) => entry.code === 'artifact-byte-mismatch',
      ),
    );

    const dirDir = path.join(makeTempRoot('directory'), 'out');
    writeRfW042Artifacts(dirDir, { bundle });
    fs.rmSync(path.join(dirDir, REPORT_FILE));
    fs.mkdirSync(path.join(dirDir, REPORT_FILE));
    const dirResult = verifyRfW042OutputDirectory(dirDir, { bundle });
    record(
      'file-replaced-by-directory',
      dirResult,
      dirResult.mismatches.some(
        (entry) => entry.code === 'non-regular-entry'
          && entry.name === REPORT_FILE,
      ),
    );

    const ordinaryPath = path.join(
      makeTempRoot('ordinary'),
      'not-a-directory',
    );
    fs.writeFileSync(ordinaryPath, 'not a directory\n');
    const ordinaryResult = verifyRfW042OutputDirectory(
      ordinaryPath,
      { bundle },
    );
    record(
      'output-path-ordinary-file',
      ordinaryResult,
      ordinaryResult.mismatches.some(
        (entry) => entry.code === 'output-path-is-not-directory',
      ),
    );

    const junctionRoot = makeTempRoot('junction');
    const junctionTarget = path.join(junctionRoot, 'target');
    writeRfW042Artifacts(junctionTarget, { bundle });
    const junctionDir = path.join(junctionRoot, 'junction');
    try {
      fs.symlinkSync(junctionTarget, junctionDir, 'junction');
      const junctionResult = verifyRfW042OutputDirectory(
        junctionDir,
        { bundle },
      );
      record(
        'junction-directory',
        junctionResult,
        junctionResult.mismatches.some(
          (entry) => (
            entry.code === 'output-directory-is-symlink-or-junction'
          ),
        ),
      );
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) throw error;
      checks.push({
        name: 'junction-directory',
        status: 'platform-skipped',
        reason: error.code,
      });
    }

    const symlinkRoot = makeTempRoot('symlink');
    const symlinkDir = path.join(symlinkRoot, 'out');
    writeRfW042Artifacts(symlinkDir, { bundle });
    const externalReport = path.join(symlinkRoot, 'external-report.md');
    fs.writeFileSync(externalReport, bundle.files.get(REPORT_FILE));
    try {
      fs.rmSync(path.join(symlinkDir, REPORT_FILE));
      fs.symlinkSync(
        externalReport,
        path.join(symlinkDir, REPORT_FILE),
        'file',
      );
      const symlinkResult = verifyRfW042OutputDirectory(
        symlinkDir,
        { bundle },
      );
      record(
        'symlink-file',
        symlinkResult,
        symlinkResult.mismatches.some(
          (entry) => entry.code === 'non-regular-entry'
            && entry.name === REPORT_FILE
            && entry.symbolicLink === true,
        ),
      );
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) throw error;
      checks.push({
        name: 'symlink-file',
        status: 'platform-skipped',
        reason: error.code,
      });
    }

    const accepted = checks.every((entry) => (
      entry.status === 'detected' || entry.status === 'platform-skipped'
    ));
    const skipped = checks.some((entry) => entry.status === 'platform-skipped');
    return {
      status: accepted
        ? skipped
          ? 'complete-with-platform-skips'
          : 'all-detected'
        : 'failed',
      checks,
    };
  } finally {
    for (const root of temporaryRoots) {
      const resolvedRoot = path.resolve(root);
      const resolvedTmp = path.resolve(os.tmpdir());
      if (
        resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
        && path.basename(resolvedRoot).startsWith('gayax-rf-w042-')
      ) {
        fs.rmSync(resolvedRoot, { recursive: true, force: true });
      }
    }
  }
}

export function parseRfW042VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) throw new Error('一次只能指定一个参数');
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w042-zone-map-hud.mjs [--verify|--help]',
    '',
    '  --verify  只读复算 RF-W042 合同与源码接线，并校验 4 文件 exact-set',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify；缺失、额外、目录/普通文件、链接、篡改或未接线均 fail-closed。',
    '',
  ].join('\n');
}

export function runRfW042VerifierCli(
  argv = process.argv.slice(2),
  directory = RF_W042_OUTPUT_DIRECTORY,
  { bundle: injectedBundle = null } = {},
) {
  let options;
  try {
    options = parseRfW042VerifierArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return { exitCode: 0, stdout: helpText(), stderr: '' };
  }
  try {
    const bundle = injectedBundle ?? createRfW042Bundle();
    const second = injectedBundle
      ? createRfW042Bundle({
          sourceOverrides: new Map(bundle.sourceBuffers),
          contract: structuredClone(bundle.contract),
          residualRegister: structuredClone(bundle.residualRegister),
        })
      : createRfW042Bundle({
          contract: structuredClone(bundle.contract),
          residualRegister: structuredClone(bundle.residualRegister),
        });
    const mismatches = [];
    for (const name of RF_W042_VERIFIER_ARTIFACT_NAMES) {
      if (!bundle.files.get(name).equals(second.files.get(name))) {
        mismatches.push(mismatch('deterministic-double-build-mismatch', {
          name,
        }));
      }
    }
    const readback = verifyRfW042OutputDirectory(directory, { bundle });
    mismatches.push(...readback.mismatches);
    if (mismatches.length > 0) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[verify-rf-w042-zone-map-hud] verify-failed',
          `mismatches=${mismatches.length}`,
          `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
          JSON.stringify(mismatches),
          '',
        ].join('\n'),
      };
    }
    const manifestBuffer = readback.inspected.buffers.get(MANIFEST_FILE);
    const manifest = bundle.manifest;
    return {
      exitCode: 0,
      stdout: [
        '[verify-rf-w042-zone-map-hud] readback-match',
        `exactFiles=${RF_W042_VERIFIER_ARTIFACT_NAMES.length}`,
        'mismatches=0',
        `assertions=${manifest.summary.assertionsPassed}/${manifest.summary.assertionsTotal}`,
        'villages=3,crossZone=399->321,residuals=6',
        `gameApp.bytes=${manifest.summary.gameAppBytes}`,
        `gameApp.sha256=${manifest.summary.gameAppSha256}`,
        `priorW041Pin.sha256=${manifest.summary.priorW041GameAppSha256}`,
        `manifest.sha256=${sha256(manifestBuffer)}`,
        '',
      ].join('\n'),
      stderr: '',
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[verify-rf-w042-zone-map-hud] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW042VerifierCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
