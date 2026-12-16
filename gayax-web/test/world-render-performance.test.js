import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CHARACTER_MODEL_OVERLAY_ALPHA_STATE,
  ENVIRONMENT_PRELOAD_FOCUS_CELL_SIZE,
  ENVIRONMENT_PRELOAD_IDLE_RESCAN_MS,
  ENVIRONMENT_PRELOAD_RESCAN_MS,
  entryHasBlendedPass,
  environmentPreloadScanKey,
  isSceneBoundsInFrustum,
  resolveActorEquipmentAttachments,
  resolveActorWeaponAttachments,
  sceneBoundsWorldSphere,
} from '../public/world-renderer.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function near(actual, expected, epsilon = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

test('静态场景包围球保留非均匀矩阵缩放并用于视锥裁剪', () => {
  const bounds = {
    min: [-1, -2, -3],
    max: [3, 4, 5],
  };
  const scaledTranslation = [
    2, 0, 0, 0,
    0, 3, 0, 0,
    0, 0, 4, 0,
    10, 20, 30, 1,
  ];
  const sphere = sceneBoundsWorldSphere(bounds, scaledTranslation);
  assert.deepEqual(sphere.center, [12, 23, 34]);
  near(
    sphere.radius,
    Math.sqrt((2 * 2) ** 2 + (3 * 3) ** 2 + (4 * 4) ** 2),
  );

  const identity = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ];
  const centeredBounds = {
    min: [-1, -1, -1],
    max: [1, 1, 1],
  };
  assert.equal(
    isSceneBoundsInFrustum(identity, centeredBounds, identity),
    true,
  );
  const translatedAway = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    10, 0, 0, 1,
  ];
  assert.equal(
    isSceneBoundsInFrustum(identity, centeredBounds, translatedAway),
    false,
  );
  assert.deepEqual(
    sceneBoundsWorldSphere(null, translatedAway),
    { center: [10, 0, 0], radius: 0 },
  );
});

test('场景预载扫描键按代际、焦点格与失败模型稳定变化', () => {
  assert.ok(ENVIRONMENT_PRELOAD_RESCAN_MS > 0);
  assert.ok(
    ENVIRONMENT_PRELOAD_IDLE_RESCAN_MS > ENVIRONMENT_PRELOAD_RESCAN_MS,
  );
  assert.ok(ENVIRONMENT_PRELOAD_FOCUS_CELL_SIZE > 0);

  const base = environmentPreloadScanKey({
    sceneKind: 'environment',
    generation: 3,
    focus: { x: 8, y: 9 },
    distance: 500,
    limit: 18,
    recordCount: 120,
  });
  const sameCell = environmentPreloadScanKey({
    sceneKind: 'environment',
    generation: 3,
    focus: { x: 8.25, y: 9.25 },
    distance: 500,
    limit: 18,
    recordCount: 120,
  });
  assert.equal(base, sameCell);
  assert.notEqual(
    base,
    environmentPreloadScanKey({
      sceneKind: 'environment',
      generation: 4,
      focus: { x: 8, y: 9 },
      distance: 500,
      limit: 18,
      recordCount: 120,
    }),
  );
  assert.notEqual(
    base,
    environmentPreloadScanKey({
      sceneKind: 'environment',
      generation: 3,
      focus: { x: 40, y: 9 },
      distance: 500,
      limit: 18,
      recordCount: 120,
    }),
  );
  assert.notEqual(
    base,
    environmentPreloadScanKey({
      sceneKind: 'environment',
      generation: 3,
      focus: { x: 8, y: 9 },
      distance: 500,
      limit: 18,
      recordCount: 121,
    }),
  );
  assert.notEqual(
    environmentPreloadScanKey({
      sceneKind: 'scatter',
      failedAssetCount: 0,
    }),
    environmentPreloadScanKey({
      sceneKind: 'scatter',
      failedAssetCount: 2,
    }),
  );
});

test('透明阶段判定覆盖模型混合批次与独立装备外观叠加层', () => {
  assert.deepEqual(CHARACTER_MODEL_OVERLAY_ALPHA_STATE, {
    cutoff: 0,
    mask: false,
    blend: true,
    opacity: 1,
  });
  assert.equal(Object.isFrozen(CHARACTER_MODEL_OVERLAY_ALPHA_STATE), true);

  const baseTexture = {
    kind: 'character',
    fileName: 'p0002_03.png',
  };
  const overlayTexture = {
    kind: 'appearance',
    fileName: '0005.png',
  };
  const batch = {
    texture: baseTexture,
    alphaBlend: false,
    subPrimitives: [
      { group: 'Body', name: 'Body' },
      { group: 'Head', name: 'Head', isFaceMaterial: true },
    ],
  };
  assert.equal(
    entryHasBlendedPass({
      gpu: { batches: [batch] },
      appearanceTextures: new Map([['Body', overlayTexture]]),
      visibleGroups: new Set(['Body']),
    }),
    true,
  );
  assert.equal(
    entryHasBlendedPass({
      gpu: { batches: [batch] },
      appearanceTextures: new Map([['Body', overlayTexture]]),
      visibleGroups: new Set(['Head']),
    }),
    false,
  );
  assert.equal(
    entryHasBlendedPass({
      gpu: { batches: [batch] },
      appearanceTextures: new Map([['Body', baseTexture]]),
    }),
    false,
  );
  assert.equal(
    entryHasBlendedPass({
      gpu: { batches: [{ ...batch, alphaBlend: true }] },
      appearanceTextures: null,
    }),
    true,
  );
  assert.equal(
    entryHasBlendedPass({
      gpu: { batches: [batch] },
      appearanceTextures: null,
    }),
    false,
  );

  const faceTexture = {
    kind: 'face',
    fileName: '0368.png',
  };
  assert.equal(
    entryHasBlendedPass({
      gpu: { batches: [batch] },
      faceTexture,
      appearanceTextures: new Map([['Head', { ...faceTexture }]]),
    }),
    false,
  );
  assert.equal(
    entryHasBlendedPass({
      gpu: { batches: [batch] },
      faceTexture,
      appearanceTextures: new Map([['Head', overlayTexture]]),
    }),
    true,
  );
});

test('统一装备附件解析兼容非武器挂点、过滤无效项并保留武器契约', () => {
  const actor = {
    appearance: {
      weaponAttachments: [
        {
          slotIndex: 1,
          sourceSlotName: 'weapon_R',
          itemId: 1206,
          itemName: '旅行者短剑',
          targetBoneName: 'Dummy_weapon_r',
          selectorModel: 116,
          selectorTexture: 105,
          visible: true,
          webRenderReady: true,
          meshUrl: '/api/appearance-assets/meshes/0116.json?texture=0105',
        },
        {
          slotIndex: 2,
          targetBoneName: 'Dummy_weapon_l',
          selectorModel: 117,
          selectorTexture: 106,
          visible: false,
          webRenderReady: true,
        },
      ],
      attachments: [
        {
          slotIndex: 19,
          slotName: 'Mantle',
          targetVisualSlot: 19,
          itemId: 1214,
          targetBoneName: 'Dummy_shoulder',
          selectorModel: 249,
          selectorTexture: 36,
          kind: 'item-nif',
          webRenderReady: true,
        },
        {
          slotIndex: 19,
          slotName: 'Mantle',
          targetVisualSlot: 19,
          itemId: 1214,
          targetBoneName: 'Dummy_shoulder',
          selectorModel: 249,
          selectorTexture: 36,
          webRenderReady: true,
        },
        {
          slotIndex: 20,
          targetBoneName: 'Dummy_belt',
          selectorModel: 250,
          selectorTexture: 37,
          visible: false,
          webRenderReady: true,
        },
        {
          slotIndex: 21,
          targetBoneName: null,
          selectorModel: 251,
          selectorTexture: 38,
          webRenderReady: true,
        },
        {
          slotIndex: 22,
          targetBoneName: 'Dummy_boot',
          selectorModel: 252,
          selectorTexture: 39,
          webRenderReady: false,
        },
      ],
    },
  };

  const equipment = resolveActorEquipmentAttachments(
    actor,
    '/custom/meshes',
  );
  assert.deepEqual(equipment, [
    {
      attachmentKind: 'weapon',
      slotIndex: 1,
      sourceSlotName: 'weapon_R',
      itemId: 1206,
      itemName: '旅行者短剑',
      modelId: 116,
      textureId: 105,
      boneName: 'Dummy_weapon_r',
      meshUrl: '/custom/meshes/0116.json?texture=0105',
      rulesSource: 'web-replica-temporary',
      bindingCertainty: 'B-inferred',
    },
    {
      attachmentKind: 'nonWeapon',
      slotIndex: 19,
      sourceSlotName: 'Mantle',
      itemId: 1214,
      itemName: null,
      modelId: 249,
      textureId: 36,
      boneName: 'Dummy_shoulder',
      meshUrl: '/custom/meshes/0249.json?texture=0036',
      rulesSource: 'web-replica-temporary',
      bindingCertainty: 'B-inferred',
    },
  ]);
  assert.deepEqual(resolveActorWeaponAttachments(actor), [
    {
      slotIndex: 1,
      sourceSlotName: 'weapon_R',
      itemId: 1206,
      itemName: '旅行者短剑',
      modelId: 116,
      textureId: 105,
      boneName: 'Dummy_weapon_r',
      meshUrl:
        '/api/appearance-assets/meshes/0116.json?texture=0105',
      rulesSource: 'web-replica-temporary',
      bindingCertainty: 'B-inferred',
    },
  ]);
  assert.deepEqual(resolveActorEquipmentAttachments(null), []);
  assert.deepEqual(
    resolveActorEquipmentAttachments({
      appearance: { attachments: [] },
    }),
    [],
  );
});

test('渲染热循环移除逐帧尺寸读取并接入裁剪、节流与叠层缓存', () => {
  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const renderSource = rendererScript.match(
    /function render\(timestamp = 0\) \{[\s\S]*?\n  \}\n\n  function onContextLost/,
  )?.[0] ?? '';
  assert.ok(renderSource, '应能定位主 render 函数');
  assert.doesNotMatch(
    renderSource,
    /getBoundingClientRect/,
    '主渲染循环不得逐帧读取布局尺寸',
  );
  const resizeSource = rendererScript.match(
    /function resize\(\) \{[\s\S]*?\n  \}\n\n  function sampleTerrainHeight/,
  )?.[0] ?? '';
  assert.ok(resizeSource, '应能定位 resize 函数');
  assert.equal(
    (resizeSource.match(/getBoundingClientRect/g) ?? []).length,
    2,
    '尺寸读取只保留在 resize 路径',
  );
  assert.equal(
    (
      rendererScript.replace(resizeSource, '')
        .match(/getBoundingClientRect/g)
      ?? []
    ).length,
    0,
  );
  assert.match(rendererScript, /new globalThis\.ResizeObserver\(onWindowResize\)/);

  for (const pattern of [
    /function preloadEnvironmentAssets\([\s\S]*?beginScenePreloadScan\(/,
    /function preloadVegetationAssets\([\s\S]*?beginScenePreloadScan\(/,
    /function preloadScatterAssets\([\s\S]*?beginScenePreloadScan\(/,
    /recordCount: environmentRecords\.length/,
    /skippedActiveScans \+= 1/,
    /nextScanAt = scannedAt \+/,
    /\.\.\.scenePreloadState\([\s\S]*?environmentPreloadDiagnostics/,
    /preload: scenePreloadState\([\s\S]*?scatterPreloadDiagnostics/,
  ]) {
    assert.match(rendererScript, pattern);
  }
  assert.match(
    rendererScript,
    /function collectSceneModelEntries\([\s\S]*?viewProjection = null,[\s\S]*?culledByFrustum \+= 1/,
  );
  assert.match(
    rendererScript,
    /sceneBoundsWorldSphere\(bounds, matrix\)[\s\S]*?!isWorldSphereInFrustum\([\s\S]*?worldRadius/,
  );
  assert.match(
    rendererScript,
    /function drawEnvironment\(cameraEye, viewProjection\)[\s\S]*?viewProjection,[\s\S]*?entryHasBlendedPass\(entry\)/,
  );
  assert.match(
    rendererScript,
    /function drawCharacterModelPass\([\s\S]*?CHARACTER_MODEL_OVERLAY_ALPHA_STATE\.mask/,
  );
  assert.match(
    rendererScript,
    /function drawCharacterModelPass\([\s\S]*?if \(!baseTexture && !includeBlended\) continue;[\s\S]*?const overlayDrawTexture = includeBlended[\s\S]*?overlayTexture !== baseDrawTexture/,
  );
  assert.match(
    rendererScript,
    /function drawCharacterModelPass\([\s\S]*?applyAlphaState\([\s\S]*?baseCutoff/,
  );
  assert.match(
    rendererScript,
    /const paletteSubPrimitives = gpu\.paletteSubPrimitives/,
  );
  assert.match(
    rendererScript,
    /textureOverride\.appearanceId[\s\S]*?batch\.overrideTextureCaches/,
  );
  assert.match(
    rendererScript,
    /overrideCache\.set\(overrideCacheKey, gpuTexture\)/,
  );
  assert.match(
    rendererScript,
    /function drawActors\([\s\S]*?resolveActorEquipmentAttachments\(/,
  );
  assert.match(
    rendererScript,
    /weaponAttachmentMeshes: 0,[\s\S]*?nonWeaponAttachmentMeshes: 0/,
  );
  assert.match(
    rendererScript,
    /appearanceLoads\.push\(requestCharacterTextureImage\(texture\)\)/,
  );
  assert.match(
    rendererScript,
    /record\.status === 'error'[\s\S]*?CHARACTER_ASSET_RETRY_MS/,
  );
  assert.match(
    rendererScript,
    /faceLoads\.push\(\.\.\.appearanceRequest\.appearanceLoads\)/,
  );
  assert.match(
    rendererScript,
    /appearanceOverlayRequestedActors: 0,[\s\S]*?appearanceOverlayDrawCalls: 0/,
  );
  assert.match(
    rendererScript,
    /blendedPassStats\.overlayActors[\s\S]*?blendedPassStats\.overlayLayers/,
  );
});
