import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ACTOR_ANIMATION_CACHE_LIMIT,
  ACTOR_ANIMATION_CACHE_TTL_MS,
  ACTOR_PALETTE_FAR_INTERVAL_MS,
  ACTOR_PALETTE_MEDIUM_INTERVAL_MS,
  ACTOR_PALETTE_NEAR_INTERVAL_MS,
  ACTOR_POSE_UPDATES_PER_FRAME,
  actorPaletteUpdateIntervalMs,
  actorPaletteUpdateSlot,
  buildSkeletalPoseInto,
  buildWorldFrustumPlanes,
  CHARACTER_ASSET_MAINTENANCE_LIMIT,
  CHARACTER_PRELOAD_MAINTENANCE_MS,
  CHARACTER_MODEL_OVERLAY_ALPHA_STATE,
  createActorRenderDataCache,
  createSceneSpatialIndex,
  createStaggeredMaintenanceScheduler,
  ENVIRONMENT_PRELOAD_MAINTENANCE_MS,
  ENVIRONMENT_PRELOAD_MAINTENANCE_LIMIT,
  ENVIRONMENT_PRELOAD_FOCUS_CELL_SIZE,
  ENVIRONMENT_PRELOAD_IDLE_RESCAN_MS,
  ENVIRONMENT_PRELOAD_RESCAN_MS,
  EQUIPMENT_FOCUS_SPEC,
  GPU_UPLOAD_MAX_MODELS_PER_FRAME,
  HIGH_DPI_ANTIALIAS_DPR,
  entryHasBlendedPass,
  environmentPreloadScanKey,
  isModelGpuReady,
  isSceneBoundsInFrustum,
  isWorldSphereInFrustum,
  isWorldSphereInFrustumPlanes,
  MODEL_DECODE_CONCURRENCY,
  MAX_ACTOR_INSTANCES,
  MAX_MSAA_RENDER_PIXELS,
  MAX_WEBGL_RENDER_PIXELS,
  querySceneSpatialIndex,
  resolveActorEquipmentAttachments,
  resolveActorFacing,
  resolveActorWeaponAttachments,
  resolveContextAntialias,
  resolveModelGpuUploadState,
  resolveRenderSurfaceSize,
  SCATTER_PRELOAD_MAINTENANCE_MS,
  SCATTER_PRELOAD_MAINTENANCE_LIMIT,
  SCENE_SPATIAL_BUCKET_SIZE,
  sceneBoundsWorldSphere,
  selectRenderableActorEntries,
  selectEnvironmentPreloadEntriesFromIndex,
  STREAMING_SCAN_INTERVAL_MS,
  TERRAIN_PATCH_CONCURRENCY,
  TERRAIN_PREPARATION_YIELD_MS,
  VEGETATION_PRELOAD_MAINTENANCE_LIMIT,
  VEGETATION_PRELOAD_MAINTENANCE_MS,
} from '../public/world-renderer.js';
import {
  buildSkeletalPose,
  prepareSkeletalAnimation,
} from '../public/skeletal-animation.js';
import {
  mat4LookAt,
  mat4Multiply,
  mat4Perspective,
} from '../public/camera-math.js';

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

function trackedSceneRecord(data, onRead) {
  const accessor = (key) => ({
    configurable: true,
    enumerable: true,
    get() {
      onRead();
      return data[key];
    },
  });
  return Object.defineProperties({}, {
    assetId: accessor('assetId'),
    x: accessor('x'),
    y: accessor('y'),
    footprintRadiusWorld: accessor('footprintRadiusWorld'),
  });
}

function legacySelectPreloadEntries(entries, {
  focus,
  distance,
  limit,
}) {
  const focusX = Number(focus.x ?? focus[0]);
  const focusY = Number(focus.y ?? focus[2] ?? focus[1]);
  const maximumDistance = Math.max(0, Number(distance) || 0);
  const maximumEntries = Math.max(0, Math.floor(Number(limit) || 0));
  const assetPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const unique = new Map();
  for (const entry of entries) {
    const assetId = String(entry.assetId ?? '').trim().toLowerCase();
    if (!assetPattern.test(assetId)) continue;
    const x = Number(entry.x);
    const y = Number(entry.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const radius = Math.max(0, Number(entry.footprintRadiusWorld) || 0);
    const effectiveDistance = Math.max(
      0,
      Math.hypot(x - focusX, y - focusY) - radius,
    );
    if (effectiveDistance > maximumDistance) continue;
    const existing = unique.get(assetId);
    if (!existing) {
      unique.set(assetId, {
        assetId,
        distance: effectiveDistance,
        instanceCount: 1,
      });
      continue;
    }
    existing.instanceCount += 1;
    existing.distance = Math.min(existing.distance, effectiveDistance);
  }
  return Array.from(unique.values())
    .sort((left, right) => (
      left.distance - right.distance
      || left.assetId.localeCompare(right.assetId)
    ))
    .slice(0, maximumEntries);
}

test('静态场景空间索引只访问近邻桶且与全量距离/预载语义一致', () => {
  assert.ok(SCENE_SPATIAL_BUCKET_SIZE >= 128);
  let seed = 0x9e3779b9;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const snapshots = [];
  const records = [];
  let propertyReads = 0;
  for (let index = 0; index < 4475; index += 1) {
    const invalidPosition = index % 997 === 0;
    const data = {
      assetId: index % 211 === 0
        ? 'invalid/id'
        : `scene-asset-${index % 43}`,
      x: invalidPosition ? undefined : (random() - 0.1) * 5500,
      y: random() * 5000,
      footprintRadiusWorld: index % 17 === 0
        ? 96
        : (index % 13) * 2,
    };
    snapshots.push(data);
    records.push(trackedSceneRecord(data, () => {
      propertyReads += 1;
    }));
  }
  const index = createSceneSpatialIndex(records);
  assert.ok(propertyReads >= 4475 * 4, '建索引时应一次性读取记录元数据');
  assert.equal(index.totalCount, 4475);
  assert.equal(index.invalidCount, 5);
  assert.equal(index.entryCount, 4470);
  assert.ok(index.bucketCount > 1);
  propertyReads = 0;

  const validEntries = snapshots
    .map((entry, order) => ({ ...entry, order }))
    .filter((entry) => (
      Number.isFinite(Number(entry.x))
      && Number.isFinite(Number(entry.y))
    ));
  const focuses = [
    { x: 2200, y: 2300 },
    { x: -200, y: 4800 },
    { x: 5200, y: -200 },
  ];
  for (const focus of focuses) {
    const queryStats = {};
    const nearby = querySceneSpatialIndex(index, {
      x: focus.x,
      y: focus.y,
      distance: 650,
      stats: queryStats,
    });
    const bruteForceOrders = [];
    validEntries.forEach((entry) => {
      const radius = Math.max(0, Number(entry.footprintRadiusWorld) || 0);
      const distance = Math.hypot(
        Number(entry.x) - focus.x,
        Number(entry.y) - focus.y,
      ) - radius;
      if (distance <= 650) bruteForceOrders.push(entry.order);
    });
    const indexedOrders = nearby
      .filter((entry) => (
        Math.hypot(entry.x - focus.x, entry.y - focus.y) - entry.radius <= 650
      ))
      .map((entry) => entry.order)
      .sort((left, right) => left - right);
    assert.deepEqual(indexedOrders, bruteForceOrders);
    assert.ok(
      queryStats.entriesVisited < index.entryCount / 2,
      `近邻查询不应回退为全量扫描：visited=${queryStats.entriesVisited}`,
    );
    assert.ok(queryStats.bucketsVisited < index.bucketCount);
    assert.ok(queryStats.bucketsVisited > 0);

    const expected = legacySelectPreloadEntries(validEntries, {
      focus,
      distance: 500,
      limit: 1000,
    });
    const preloadStats = {};
    const actual = selectEnvironmentPreloadEntriesFromIndex(index, {
      focus,
      distance: 500,
      limit: 1000,
      queryStats: preloadStats,
    });
    assert.deepEqual(actual, expected);
    assert.ok(preloadStats.entriesVisited < index.entryCount / 2);
  }
  assert.equal(
    propertyReads,
    0,
    '查询与预载阶段不得重新访问原始场景记录',
  );
});

test('空间桶预载保持失败资产排除、足迹边界与负坐标语义', () => {
  const records = [
    {
      assetId: 'object-near',
      x: 0,
      y: 0,
      footprintRadiusWorld: 10,
    },
    {
      assetId: 'object-failed',
      x: 5,
      y: 0,
      footprintRadiusWorld: 10,
    },
    {
      assetId: 'object-failed',
      x: undefined,
      y: 0,
      footprintRadiusWorld: 10,
    },
    {
      assetId: 'object-edge',
      x: 600,
      y: 0,
      footprintRadiusWorld: 100,
    },
    {
      assetId: 'object-outside',
      x: 601,
      y: 0,
      footprintRadiusWorld: 100,
    },
    {
      assetId: 'object-negative',
      x: -270,
      y: -10,
      footprintRadiusWorld: 20,
    },
    {
      assetId: 'invalid/id',
      x: 20,
      y: 20,
      footprintRadiusWorld: 0,
    },
  ];
  const failedAssetIds = new Set(['object-failed']);
  const index = createSceneSpatialIndex(records, {
    bucketSize: 128,
    excludeAssetIds: failedAssetIds,
  });
  assert.equal(index.invalidCount, 1);
  assert.equal(index.excludedCount, 1);
  assert.equal(index.entryCount, 5);
  assert.equal(index.excludeSource, failedAssetIds);

  const options = {
    focus: { x: 0, y: 0 },
    distance: 500,
    limit: 100,
  };
  const expected = legacySelectPreloadEntries(
    records.filter((record) => (
      Number.isFinite(Number(record.x))
      && Number.isFinite(Number(record.y))
      && !failedAssetIds.has(record.assetId)
    )),
    options,
  );
  assert.deepEqual(
    expected.map(({ assetId }) => assetId),
    ['object-near', 'object-negative', 'object-edge'],
  );
  assert.deepEqual(
    selectEnvironmentPreloadEntriesFromIndex(index, options),
    expected,
  );
  const nearby = querySceneSpatialIndex(index, {
    x: 0,
    y: 0,
    distance: 650,
  });
  assert.equal(
    nearby.some((entry) => entry.assetId === 'object-failed'),
    false,
  );
});

test('预计算视锥平面与逐球判定等价并复用目标缓冲', () => {
  const projection = mat4Perspective(Math.PI / 3, 16 / 9, 1, 500);
  const view = mat4LookAt([0, 120, 500], [0, 0, 0], [0, 1, 0]);
  const viewProjection = mat4Multiply(projection, view);
  const referenceSphereInFrustum = (center, radius) => {
    const m = viewProjection;
    const referencePlanes = [
      [m[3] + m[0], m[7] + m[4], m[11] + m[8], m[15] + m[12]],
      [m[3] - m[0], m[7] - m[4], m[11] - m[8], m[15] - m[12]],
      [m[3] + m[1], m[7] + m[5], m[11] + m[9], m[15] + m[13]],
      [m[3] - m[1], m[7] - m[5], m[11] - m[9], m[15] - m[13]],
      [m[3] + m[2], m[7] + m[6], m[11] + m[10], m[15] + m[14]],
      [m[3] - m[2], m[7] - m[6], m[11] - m[10], m[15] - m[14]],
    ];
    for (const [a, b, c, d] of referencePlanes) {
      const length = Math.hypot(a, b, c);
      if (length <= 1e-8) continue;
      if (
        (a * center[0] + b * center[1] + c * center[2] + d) / length
        < -radius
      ) {
        return false;
      }
    }
    return true;
  };
  const target = new Float64Array(24);
  const planes = buildWorldFrustumPlanes(viewProjection, target);
  assert.equal(planes, target);
  let visibleCount = 0;
  let hiddenCount = 0;
  for (const x of [-1000, -300, 0, 300, 1000]) {
    for (const y of [-500, 0, 300, 900]) {
      for (const z of [-600, 0, 300, 1200]) {
        for (const radius of [0, 25, 160]) {
          const expected = isWorldSphereInFrustum(
            viewProjection,
            [x, y, z],
            radius,
          );
          const actual = isWorldSphereInFrustumPlanes(
            planes,
            x,
            y,
            z,
            radius,
          );
          assert.equal(
            actual,
            referenceSphereInFrustum([x, y, z], radius),
            `参考视锥判定不一致: (${x}, ${y}, ${z}) r=${radius}`,
          );
          assert.equal(
            actual,
            expected,
            `视锥判定不一致: (${x}, ${y}, ${z}) r=${radius}`,
          );
          if (actual) {
            visibleCount += 1;
          } else {
            hiddenCount += 1;
          }
        }
      }
    }
  }
  assert.ok(visibleCount > 0);
  assert.ok(hiddenCount > 0);
  assert.equal(buildWorldFrustumPlanes([1, 2, 3]), null);
  assert.equal(
    buildWorldFrustumPlanes(new Array(16).fill(Number.NaN)),
    null,
  );
  assert.equal(isWorldSphereInFrustumPlanes(null, 0, 0, 0, 1), true);
});

test('静态场景热路径接入空间索引、缓存矩阵球体与复用视锥平面', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const indexedCollectSource = source.match(
    /function collectSceneModelEntriesFromIndex\([\s\S]*?\n  \}\n\n  function drawSceneModelOpaque/,
  )?.[0] ?? '';
  assert.ok(indexedCollectSource, '应能定位索引化收集函数');
  assert.match(indexedCollectSource, /querySceneSpatialIndex\(/);
  assert.match(indexedCollectSource, /cachedSceneModelRenderData\(/);
  assert.match(indexedCollectSource, /isWorldSphereInFrustumPlanes\(/);
  assert.doesNotMatch(indexedCollectSource, /buildEnvironmentModelMatrix\(/);
  assert.doesNotMatch(indexedCollectSource, /sceneBoundsWorldSphere\(/);
  assert.doesNotMatch(indexedCollectSource, /new Float32Array\(/);
  assert.doesNotMatch(indexedCollectSource, /!isWorldSphereInFrustum\(/);

  const cachedRenderSource = source.match(
    /function cachedSceneModelRenderData\([\s\S]*?\n  \}\n\n  function finishSceneModelCollection/,
  )?.[0] ?? '';
  assert.ok(cachedRenderSource, '应能定位静态矩阵与包围球缓存');
  assert.match(cachedRenderSource, /cached\.modelRecord === modelRecord/);
  assert.match(cachedRenderSource, /cached\.modelBounds === bounds/);
  assert.match(cachedRenderSource, /cached\.elevation === elevation/);
  assert.match(cachedRenderSource, /buildEnvironmentModelMatrix\(record, \{/);
  assert.match(cachedRenderSource, /sceneBoundsWorldSphere\(bounds, matrix\)/);
  assert.match(cachedRenderSource, /entry\.renderCache = next;/);

  for (const functionName of [
    'preloadEnvironmentAssets',
    'preloadVegetationAssets',
  ]) {
    const preloadSource = source.match(
      new RegExp(`function ${functionName}\\([\\s\\S]*?\\n  \\}\\n`),
    )?.[0] ?? '';
    assert.ok(preloadSource, `应能定位 ${functionName}`);
    assert.match(preloadSource, /runtimeSceneSpatialIndex\(/);
    assert.match(preloadSource, /selectEnvironmentPreloadEntriesFromIndex\(/);
    assert.doesNotMatch(preloadSource, /selectEnvironmentPreloadEntries\(/);
  }
  const scatterPreloadSource = source.match(
    /function preloadScatterAssets\([\s\S]*?\n  \}\n/,
  )?.[0] ?? '';
  assert.ok(scatterPreloadSource);
  assert.match(scatterPreloadSource, /runtimeSceneSpatialIndex\(/);
  assert.match(scatterPreloadSource, /selectEnvironmentPreloadEntriesFromIndex\(/);
  for (const drawFunction of [
    'drawEnvironment',
    'drawVegetation',
    'drawScatter',
  ]) {
    const drawSource = source.match(
      new RegExp(`function ${drawFunction}\\(cameraEye, viewProjection\\)[\\s\\S]*?\\n  \\}\\n`),
    )?.[0] ?? '';
    assert.ok(drawSource, `应能定位 ${drawFunction}`);
    assert.match(drawSource, /runtimeSceneSpatialIndex\(/);
    assert.match(drawSource, /spatialIndex,/);
    assert.match(drawSource, /maxDrawDistance:/);
  }
  assert.match(
    source,
    /preparedFrustumPlanes = new Float64Array\(24\)/,
  );
  assert.match(
    source,
    /buildWorldFrustumPlanes\(viewProjection, preparedFrustumPlanes\)/,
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

test('角色外观与装备签名缓存命中同内容快照并在原地变更时精准失效', () => {
  const makeAppearance = () => ({
    faceIndex: 1,
    visibleGroups: ['Head', 'Hair01', 'Body'],
    visibleGroupDetails: [
      { group: 'Head', visualSlot: 0, selectorTexture: 1 },
      { group: 'Hair01', visualSlot: 1, selectorTexture: 2 },
      { group: 'Body', visualSlot: 2, selectorTexture: 3 },
    ],
    colors: {
      hairBeard: [{
        resolved: true,
        index: 3,
        clearDefaultCertainty: 'resolved',
        rgb: [100, 120, 140],
        targetVisualSlot: 1,
        hex: '#64788c',
      }],
      body: [],
      face: [],
    },
    weaponAttachments: [{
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
    }],
    attachments: [{
      slotIndex: 19,
      slotName: 'Mantle',
      itemId: 1214,
      targetBoneName: 'Dummy_shoulder',
      selectorModel: 249,
      selectorTexture: 36,
      webRenderReady: true,
    }],
  });
  const cache = createActorRenderDataCache();
  const actor = {
    id: 7,
    raceId: 1,
    genderId: 1,
    appearance: makeAppearance(),
  };
  const renderData = {
    selectionMode: 'all',
    defaultVisibleGroups: ['Body', 'Head'],
  };
  const firstAppearance = cache.resolveAppearance(actor, 'self');
  const firstEquipment = cache.resolveActorEquipmentAttachments(actor);
  const firstColors = cache.resolveDynamicColors(
    actor,
    'self',
    firstAppearance.state,
  );
  const firstGroups = cache.resolveVisibleGroups(
    actor,
    renderData,
    'self',
    firstAppearance.state,
  );
  assert.equal(firstAppearance.textures.get('Head').appearanceId, 1);
  assert.equal(firstEquipment.attachments.length, 2);
  assert.equal(firstEquipment.attachments[0].modelId, 116);
  assert.equal(firstColors.get('Hair01').colorIndex, 3);
  assert.deepEqual([...firstGroups].sort(), ['Body', 'Hair01', 'Head']);

  actor.appearance = JSON.parse(JSON.stringify(actor.appearance));
  const secondAppearance = cache.resolveAppearance(actor, 'player');
  const secondEquipment = cache.resolveActorEquipmentAttachments(actor);
  const secondColors = cache.resolveDynamicColors(
    actor,
    'player',
    secondAppearance.state,
  );
  const secondGroups = cache.resolveVisibleGroups(
    actor,
    renderData,
    'player',
    secondAppearance.state,
  );
  assert.strictEqual(secondAppearance.textures, firstAppearance.textures);
  assert.strictEqual(
    secondAppearance.faceTexture,
    firstAppearance.faceTexture,
  );
  assert.strictEqual(secondEquipment.attachments, firstEquipment.attachments);
  assert.strictEqual(secondColors, firstColors);
  assert.strictEqual(secondGroups, firstGroups);
  let stats = cache.getStats();
  assert.equal(stats.appearanceResolutions, 1);
  assert.equal(stats.appearanceCacheHits, 1);
  assert.equal(stats.equipmentResolutions, 1);
  assert.equal(stats.equipmentCacheHits, 1);
  assert.equal(stats.visibleGroupResolutions, 1);
  assert.equal(stats.visibleGroupCacheHits, 1);

  actor.faceIndex = 2;
  const faceChanged = cache.resolveAppearance(actor, 'self');
  assert.notStrictEqual(faceChanged.faceTexture, secondAppearance.faceTexture);
  assert.equal(faceChanged.faceTexture.faceIndex, 2);

  actor.appearance.visibleGroupDetails[0].selectorTexture = 9;
  const detailChanged = cache.resolveAppearance(actor, 'self');
  assert.equal(detailChanged.textures.get('Head').appearanceId, 9);
  assert.notStrictEqual(detailChanged.textures, faceChanged.textures);

  actor.appearance.visibleGroups.push('Mantle');
  const groupChanged = cache.resolveVisibleGroups(actor, renderData, 'self');
  assert.ok(groupChanged.has('Mantle'));
  assert.notStrictEqual(groupChanged, secondGroups);

  actor.appearance.colors.hairBeard[0].rgb = [10, 20, 30];
  const colorsChanged = cache.resolveDynamicColors(actor, 'self');
  assert.equal(colorsChanged.get('Hair01').rgb[0], 10 / 255);
  assert.equal(colorsChanged.get('Hair01').colorIndex, 3);

  actor.appearance.weaponAttachments[0].selectorModel = 117;
  actor.appearance.weaponAttachments[0].selectorTexture = 106;
  actor.appearance.weaponAttachments[0].meshUrl =
    '/api/appearance-assets/meshes/0117.json?texture=0106';
  const equipmentChanged = cache.resolveActorEquipmentAttachments(actor);
  assert.equal(equipmentChanged.attachments[0].modelId, 117);
  assert.equal(
    equipmentChanged.attachments[0].meshUrl,
    '/api/appearance-assets/meshes/0117.json?texture=0106',
  );
  assert.notStrictEqual(
    equipmentChanged.attachments,
    secondEquipment.attachments,
  );

  actor.appearance.weaponAttachments[0].visible = false;
  const weaponHidden = cache.resolveActorEquipmentAttachments(actor);
  assert.deepEqual(
    weaponHidden.attachments.map(({ attachmentKind }) => attachmentKind),
    ['nonWeapon'],
  );

  const defaultActor = {
    id: 8,
    raceId: 2,
    genderId: 1,
    appearance: null,
  };
  const defaultRenderData = {
    selectionMode: 'all',
    defaultVisibleGroups: ['Body', 'Head'],
  };
  const defaultBefore = cache.resolveVisibleGroups(
    defaultActor,
    defaultRenderData,
  );
  defaultRenderData.defaultVisibleGroups.push('Mantle');
  const defaultAfter = cache.resolveVisibleGroups(
    defaultActor,
    defaultRenderData,
  );
  assert.notStrictEqual(defaultAfter, defaultBefore);
  assert.ok(defaultAfter.has('Mantle'));
  stats = cache.getStats();
  assert.ok(stats.appearanceResolutions >= 5);
  assert.ok(stats.equipmentResolutions >= 3);
  assert.ok(stats.visibleGroupResolutions >= 4);
});

test('可复用骨骼姿态缓冲与旧实现逐项一致且多模型多缓冲互不串写', () => {
  const playerAnimation = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'animations',
      'p0001.json',
    ),
    'utf8',
  ));
  const mobAnimation = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'animations',
      'm1001.json',
    ),
    'utf8',
  ));
  const playerPrepared = prepareSkeletalAnimation(
    playerAnimation,
    'p0001-hq',
    { lodIndex: 0 },
  );
  const mobPrepared = prepareSkeletalAnimation(
    mobAnimation,
    'm1001',
    { lodIndex: 0 },
  );
  const playerTarget = {
    worldMatrices: new Float32Array(playerPrepared.nodes.length * 16),
    localMatrix: new Float32Array(16),
    pose: {},
  };
  const mobTarget = {
    worldMatrices: new Float32Array(mobPrepared.nodes.length * 16),
    localMatrix: new Float32Array(16),
    pose: {},
  };
  const playerWorld = playerTarget.worldMatrices;
  const mobWorld = mobTarget.worldMatrices;
  const playerLocal = playerTarget.localMatrix;
  const mobLocal = mobTarget.localMatrix;

  const assertMatchesReference = (prepared, actionName, timeSeconds, target) => {
    const expected = buildSkeletalPose(
      prepared,
      actionName,
      timeSeconds,
      { fallbackAction: null },
    );
    const actual = buildSkeletalPoseInto(
      prepared,
      actionName,
      timeSeconds,
      target,
      { fallbackAction: null },
    );
    assert.strictEqual(actual, target.pose);
    assert.strictEqual(actual.worldMatrices, target.worldMatrices);
    for (const key of [
      'requestedActionName',
      'actionName',
      'fallbackAction',
      'fallbackReason',
      'loop',
      'duration',
      'requestedTime',
      'sampledTime',
      'phase',
    ]) {
      assert.deepEqual(actual[key], expected[key], `${key} 不一致`);
    }
    assert.deepEqual(actual.diagnostics, expected.diagnostics);
    assert.deepEqual(actual.worldMatrices, expected.worldMatrices);
  };

  assertMatchesReference(playerPrepared, null, 0, playerTarget);
  assertMatchesReference(mobPrepared, 'idle', 0.33, mobTarget);
  assertMatchesReference(playerPrepared, 'idle', 0.33, playerTarget);
  assertMatchesReference(mobPrepared, 'attack', 0.2, mobTarget);
  assertMatchesReference(playerPrepared, 'move', 0.75, playerTarget);
  assertMatchesReference(playerPrepared, 'attack', 1.75, playerTarget);
  assertMatchesReference(playerPrepared, 'missing', 0.5, playerTarget);
  assertMatchesReference(mobPrepared, 'death', 2.5, mobTarget);
  assert.strictEqual(playerTarget.worldMatrices, playerWorld);
  assert.strictEqual(mobTarget.worldMatrices, mobWorld);
  assert.strictEqual(playerTarget.localMatrix, playerLocal);
  assert.strictEqual(mobTarget.localMatrix, mobLocal);
});

test('调色板更新按距离降频并按相位错峰而不改变动画首帧刷新语义', () => {
  assert.equal(ACTOR_PALETTE_NEAR_INTERVAL_MS, 33);
  assert.equal(ACTOR_PALETTE_MEDIUM_INTERVAL_MS, 66);
  assert.equal(ACTOR_PALETTE_FAR_INTERVAL_MS, 100);
  assert.equal(actorPaletteUpdateIntervalMs(40), 33);
  assert.equal(actorPaletteUpdateIntervalMs(75), 33);
  assert.equal(actorPaletteUpdateIntervalMs(75.1), 66);
  assert.equal(actorPaletteUpdateIntervalMs(250), 66);
  assert.equal(actorPaletteUpdateIntervalMs(250.1), 100);
  assert.equal(actorPaletteUpdateIntervalMs(400), 100);
  assert.equal(actorPaletteUpdateIntervalMs(Number.NaN), 33);
  assert.equal(
    actorPaletteUpdateIntervalMs(1000, { clientUnitScale: 1 }),
    33,
  );
  assert.equal(
    actorPaletteUpdateIntervalMs(3000, { clientUnitScale: 1 }),
    66,
  );
  assert.equal(
    actorPaletteUpdateIntervalMs(6000, { clientUnitScale: 1 }),
    100,
  );
  assert.equal(
    actorPaletteUpdateIntervalMs(40, {
      primary: true,
      active: false,
    }),
    ACTOR_PALETTE_NEAR_INTERVAL_MS * 2,
  );
  assert.equal(
    actorPaletteUpdateIntervalMs(75.1, { active: false }),
    ACTOR_PALETTE_MEDIUM_INTERVAL_MS * 4,
  );
  assert.equal(
    actorPaletteUpdateIntervalMs(250.1, {
      primary: true,
      active: false,
    }),
    ACTOR_PALETTE_NEAR_INTERVAL_MS * 2,
  );
  assert.equal(
    actorPaletteUpdateIntervalMs(Number.NaN, { active: false }),
    ACTOR_PALETTE_NEAR_INTERVAL_MS * 4,
  );

  assert.equal(actorPaletteUpdateSlot(0, 100, 0.1), 0);
  assert.equal(actorPaletteUpdateSlot(48, 100, 0.1), 0);
  assert.equal(actorPaletteUpdateSlot(48, 100, 0.6), 1);
  assert.equal(actorPaletteUpdateSlot(96, 100, 0.1), 1);
  assert.equal(actorPaletteUpdateSlot(96, 100, 0.6), 1);
  assert.equal(
    actorPaletteUpdateSlot(-1, 100, 1.2),
    actorPaletteUpdateSlot(0, 100, 0.2),
  );
  assert.equal(
    actorPaletteUpdateSlot(Number.NaN, 0, Number.NaN),
    0,
  );
  const updateFrames = (phase) => {
    let previous = actorPaletteUpdateSlot(0, 100, phase);
    const frames = [];
    for (let timestamp = 16; timestamp <= 400; timestamp += 16) {
      const slot = actorPaletteUpdateSlot(timestamp, 100, phase);
      if (slot !== previous) {
        frames.push(timestamp);
        previous = slot;
      }
    }
    return frames;
  };
  const firstActorUpdates = updateFrames(0.1);
  const secondActorUpdates = updateFrames(0.6);
  assert.ok(firstActorUpdates.length >= 3);
  assert.ok(secondActorUpdates.length >= 3);
  assert.notDeepEqual(firstActorUpdates, secondActorUpdates);
  for (const frames of [firstActorUpdates, secondActorUpdates]) {
    for (let index = 1; index < frames.length; index += 1) {
      const gap = frames[index] - frames[index - 1];
      assert.ok(gap >= 64 && gap <= 128, `错峰周期边界异常: ${gap}ms`);
    }
  }
});

test('角色超限截断始终保留自身并置于姿态预算队列首位', () => {
  const entries = Array.from(
    { length: MAX_ACTOR_INSTANCES + 80 },
    (_, index) => ({
      id: `actor-${index}`,
      kind: index === MAX_ACTOR_INSTANCES + 40 ? 'self' : 'mob',
      distance: index,
    }),
  );
  const target = [{ stale: true }];
  const selected = selectRenderableActorEntries(entries, { target });
  assert.strictEqual(selected, target);
  assert.equal(selected.length, MAX_ACTOR_INSTANCES);
  assert.equal(selected[0].kind, 'self');
  assert.equal(selected[1], entries[0]);
  assert.equal(selected.at(-1), entries[MAX_ACTOR_INSTANCES - 2]);
  assert.equal(new Set(selected).size, MAX_ACTOR_INSTANCES);

  const nonSelfEntries = entries.filter((entry) => entry.kind !== 'self');
  const withoutSelf = selectRenderableActorEntries(nonSelfEntries, { limit: 3 });
  assert.deepEqual(withoutSelf, nonSelfEntries.slice(0, 3));
  assert.deepEqual(selectRenderableActorEntries(entries, { limit: 0 }), []);

  const small = [
    { id: 'mob-a', kind: 'mob' },
    { id: 'mob-b', kind: 'mob' },
    { id: 'self', kind: 'self' },
    { id: 'mob-c', kind: 'mob' },
  ];
  assert.deepEqual(
    selectRenderableActorEntries(small, { limit: small.length }),
    [small[2], small[0], small[1], small[3]],
  );
});

test('角色热路径正式接入集合复用、请求缓存与复用姿态/错峰调色板', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const reuseCollectionSource = source.match(
    /function reuseActorCollection\([\s\S]*?\n\}\n/,
  )?.[0] ?? '';
  assert.ok(reuseCollectionSource);
  assert.match(
    reuseCollectionSource,
    /Array\.isArray\(collection\)[\s\S]*?incoming !== actor[\s\S]*?map: current,\s*changed: false/,
  );

  const setActorsSource = source.match(
    /function setActors\(actorsInput = \{\}\)[\s\S]*?\n  \}\n/,
  )?.[0] ?? '';
  assert.ok(setActorsSource);
  assert.match(
    setActorsSource,
    /reuseActorCollection\(actorsInput\.players, players\)/,
  );
  assert.match(
    setActorsSource,
    /reuseActorCollection\(actorsInput\.mobs, mobs\)/,
  );
  assert.doesNotMatch(setActorsSource, /players = normalizeActorCollection/);

  const appearanceRequestSource = source.match(
    /function requestActorAppearanceTextures\([\s\S]*?\n  \}\n/,
  )?.[0] ?? '';
  assert.ok(appearanceRequestSource);
  assert.match(
    appearanceRequestSource,
    /actorRenderCache\.resolveAppearance\(/,
  );
  assert.match(appearanceRequestSource, /state\.appearanceRequest/);
  assert.match(
    appearanceRequestSource,
    /appearanceLoads\.push\(requestCharacterTextureImage\(texture\)\)/,
  );

  const equipmentRequestSource = source.match(
    /function requestActorEquipmentAttachments\([\s\S]*?\n  \}\n/,
  )?.[0] ?? '';
  assert.ok(equipmentRequestSource);
  assert.match(
    equipmentRequestSource,
    /actorRenderCache\.resolveActorEquipmentAttachments\(/,
  );
  assert.match(equipmentRequestSource, /state\.equipmentRequest/);
  assert.match(equipmentRequestSource, /pendingResult/);

  const renderableSource = source.match(
    /function renderableActors\(\)[\s\S]*?\n  \}\n/,
  )?.[0] ?? '';
  assert.ok(renderableSource);
  assert.match(renderableSource, /renderableActorListCache/);
  assert.match(renderableSource, /updateActorWorldPosition\(/);
  assert.match(renderableSource, /selectRenderableActorEntries\(/);
  assert.match(
    renderableSource,
    /if \(entries\.length <= MAX_ACTOR_INSTANCES\) \{\s*return selectRenderableActorEntries\(/,
  );
  const renderableHotPath = renderableSource.slice(
    renderableSource.indexOf('const entries = cache.entries;'),
  );
  assert.ok(renderableHotPath.length > 0);
  assert.doesNotMatch(renderableHotPath, /\bactorWorldPosition\(/);

  const paletteUpdateSource = source.match(
    /function updateActorPaletteTexture\([\s\S]*?\n  \}\n/,
  )?.[0] ?? '';
  assert.ok(paletteUpdateSource);
  assert.match(paletteUpdateSource, /actorPaletteUpdateIntervalMs\(/);
  assert.match(paletteUpdateSource, /actorPaletteUpdateSlot\(/);
  assert.match(paletteUpdateSource, /buildSkeletalPoseInto\(/);
  assert.match(paletteUpdateSource, /lastPoseStartedAt/);
  assert.match(paletteUpdateSource, /lastPaletteIntervalMs/);
  assert.match(paletteUpdateSource, /cache\.paletteScratch/);

  const drawActorsSource = source.match(
    /function drawActors\([\s\S]*?\n  \}\n\n  function ensureFrameMatrices/,
  )?.[0] ?? '';
  assert.ok(drawActorsSource);
  assert.match(drawActorsSource, /actorRenderCache\.resolveAppearance\(/);
  assert.match(drawActorsSource, /resolveActorEquipmentAttachments\(/);
  assert.match(drawActorsSource, /primary: item\.kind === 'self'/);
  assert.match(drawActorsSource, /ACTOR_POSE_UPDATES_PER_FRAME/);
  assert.match(drawActorsSource, /poseUpdatesRemaining -= 1/);
  assert.match(
    drawActorsSource,
    /catch \(error\) \{[\s\S]*?poseUpdatesRemaining -= 1/,
  );
  assert.match(drawActorsSource, /active: animationActive/);
  assert.match(drawActorsSource, /posePriority: item\.kind === 'self'/);
  assert.match(
    drawActorsSource,
    /if \(highlightedId\) \{\s*drawCandidates\.sort\(/,
  );
  assert.doesNotMatch(
    drawActorsSource,
    /drawCandidates\.sort\([\s\S]*?const priority = \(entry\)/,
  );
  assert.match(drawActorsSource, /equipmentViewActive \? 0\.82 : 0\.64/);
  assert.match(drawActorsSource, /stats\.selfEquipmentHighlight/);

  const preloadSource = source.match(
    /function preloadCharacterAssets\([\s\S]*?\n  \}\n/,
  )?.[0] ?? '';
  assert.ok(preloadSource);
  assert.match(
    preloadSource,
    /requestActorEquipmentAttachments\([\s\S]*?true/,
  );
  assert.match(preloadSource, /existing\?\.status === 'ready'/);
});

test('帧维护调度每帧最多运行一类任务并按各自间隔错峰', () => {
  const runs = [];
  const definitions = [
    ['streaming', STREAMING_SCAN_INTERVAL_MS],
    ['actors', CHARACTER_PRELOAD_MAINTENANCE_MS],
    ['environment', ENVIRONMENT_PRELOAD_MAINTENANCE_MS],
    ['vegetation', VEGETATION_PRELOAD_MAINTENANCE_MS],
    ['scatter', SCATTER_PRELOAD_MAINTENANCE_MS],
  ].map(([name, intervalMs]) => ({
    name,
    intervalMs,
    run: (timestamp) => {
      runs.push({ name, timestamp });
    },
  }));
  const scheduler = createStaggeredMaintenanceScheduler(definitions);
  for (let timestamp = 0; timestamp <= 2_600; timestamp += 16) {
    const before = runs.length;
    scheduler.next(timestamp);
    assert.ok(
      runs.length - before <= 1,
      `单帧执行了 ${runs.length - before} 类维护任务`,
    );
  }
  for (const [name, intervalMs] of definitions.map((item) => [
    item.name,
    item.intervalMs,
  ])) {
    const taskRuns = runs.filter((entry) => entry.name === name);
    assert.ok(taskRuns.length >= 4, `${name} 未按周期持续运行`);
    for (let index = 1; index < taskRuns.length; index += 1) {
      const gap = taskRuns[index].timestamp - taskRuns[index - 1].timestamp;
      assert.ok(
        gap >= intervalMs,
        `${name} 间隔 ${gap}ms 小于配置 ${intervalMs}ms`,
      );
    }
  }
  const snapshot = scheduler.snapshot();
  assert.equal(snapshot.tasks.length, definitions.length);
  assert.ok(snapshot.tasks.every((task) => task.runs >= 4));
  scheduler.reset();
  for (let timestamp = 3_000; timestamp < 3_240; timestamp += 16) {
    scheduler.next(timestamp);
  }
  assert.ok(
    snapshot.tasks.some((task) => task.nextAt !== null),
    '诊断快照应暴露下一维护时间',
  );
});

test('渲染主循环错峰预载、串行准备地形并限制动画缓存', () => {
  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const gameScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  const renderSource = rendererScript.match(
    /function render\(timestamp = 0\) \{[\s\S]*?\n  \}\n\n  function onContextLost/,
  )?.[0] ?? '';
  assert.ok(renderSource);
  assert.match(renderSource, /frameMaintenance\.next\(timestamp\)/);
  assert.doesNotMatch(renderSource, /preloadCharacterAssets\(/);
  assert.doesNotMatch(renderSource, /preloadEnvironmentAssets\(/);
  assert.doesNotMatch(renderSource, /preloadVegetationAssets\(/);
  assert.doesNotMatch(renderSource, /preloadScatterAssets\(/);
  assert.equal(TERRAIN_PATCH_CONCURRENCY, 2);
  assert.equal(ACTOR_ANIMATION_CACHE_LIMIT, MAX_ACTOR_INSTANCES);
  assert.ok(ACTOR_ANIMATION_CACHE_TTL_MS >= 60_000);
  assert.ok(STREAMING_SCAN_INTERVAL_MS >= 80);

  assert.match(
    rendererScript,
    /function pumpTerrainPreparationQueue\(\)[\s\S]*terrainPreparationActive \+= 1[\s\S]*Promise\.resolve\(\)\s*\.then\(\(\) => job\.prepare\(\)\)[\s\S]*terrainPreparationActive - 1/,
  );
  assert.match(
    rendererScript,
    /function enqueueTerrainPreparation\([\s\S]*terrainPreparationQueue\.push\(/,
  );
  assert.match(
    rendererScript,
    /maxConcurrencyObserved: maxTerrainPreparationConcurrency/,
  );
  assert.match(
    rendererScript,
    /function pruneActorAnimationCache\([\s\S]*ACTOR_ANIMATION_CACHE_LIMIT[\s\S]*gl\.deleteTexture/,
  );
  assert.match(
    rendererScript,
    /function clearActorAnimationCache\([\s\S]*gl\.deleteTexture/,
  );
  assert.match(
    rendererScript,
    /actorAnimationCache: \{[\s\S]*limit: ACTOR_ANIMATION_CACHE_LIMIT/,
  );
  assert.match(gameScript, /function createEquipmentViewSection\(/);
  assert.match(gameScript, /dataset\.equipmentView/);
  assert.match(gameScript, /equipmentView: state\.renderer\.getEquipmentViewState/);
  assert.match(gameScript, /scheduler: state\.renderer\.getSchedulerDiagnostics/);
});

test('渲染面受像素预算约束并在高 DPR 或大画布关闭 MSAA', () => {
  assert.equal(MAX_WEBGL_RENDER_PIXELS, 3_600_000);
  assert.equal(HIGH_DPI_ANTIALIAS_DPR, 1.5);
  assert.equal(MAX_MSAA_RENDER_PIXELS, 1_200_000);

  const plain = resolveRenderSurfaceSize({
    cssWidth: 1440,
    cssHeight: 900,
    devicePixelRatio: 1,
  });
  assert.equal(plain.effectiveDevicePixelRatio, 1);
  assert.equal(plain.pixelWidth, 1440);
  assert.equal(plain.pixelHeight, 900);
  assert.equal(plain.pixelCount, 1_296_000);
  assert.equal(plain.budgetLimited, false);

  const retina = resolveRenderSurfaceSize({
    cssWidth: 1440,
    cssHeight: 900,
    devicePixelRatio: 2,
  });
  assert.equal(retina.requestedDevicePixelRatio, 2);
  assert.equal(retina.effectiveDevicePixelRatio, 1.6667);
  assert.equal(retina.pixelWidth, 2400);
  assert.equal(retina.pixelHeight, 1500);
  assert.equal(retina.pixelCount, MAX_WEBGL_RENDER_PIXELS);
  assert.equal(retina.budgetLimited, true);

  const qhdRetina = resolveRenderSurfaceSize({
    cssWidth: 2560,
    cssHeight: 1440,
    devicePixelRatio: 2,
  });
  assert.ok(qhdRetina.effectiveDevicePixelRatio < 1);
  assert.ok(qhdRetina.budgetLimited);
  assert.ok(qhdRetina.pixelCount <= MAX_WEBGL_RENDER_PIXELS);
  assert.ok(qhdRetina.pixelCount >= 3_500_000);
  assert.equal(resolveContextAntialias({
    pixelCount: plain.pixelCount,
    devicePixelRatio: 1,
  }), false);
  assert.equal(resolveContextAntialias({
    pixelCount: 1280 * 720,
    devicePixelRatio: 1,
  }), true);
  assert.equal(resolveContextAntialias({
    pixelCount: 1280 * 720,
    devicePixelRatio: 2,
  }), false);

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /resolveContextAntialias\(\{[\s\S]*?pixelCount: initialSurface\.pixelCount/,
  );
  assert.match(rendererScript, /antialias: contextAntialias/);
  assert.doesNotMatch(rendererScript, /antialias: true/);
  assert.match(
    rendererScript,
    /const surface = resolveRenderSurfaceSize\(\{[\s\S]*?devicePixelRatio: globalThis\.devicePixelRatio/,
  );
  assert.match(rendererScript, /renderSurface: \{ \.\.\.renderSurfaceState \}/);
  assert.match(
    rendererScript,
    /getRenderSurfaceState: \(\) => \(\{ \.\.\.renderSurfaceState \}\)/,
  );
});

test('角色绘制热路径缓存重复 GL 状态并限制单帧骨骼姿态预算', () => {
  assert.equal(ACTOR_POSE_UPDATES_PER_FRAME, 2);
  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /buildSkeletalPoseInto,[\s\S]*?createSkeletalSamplingScratch/,
  );
  assert.match(rendererScript, /export \{ buildSkeletalPoseInto \};/);
  assert.doesNotMatch(rendererScript, /function buildSkeletalPoseInto\(/);
  assert.match(
    rendererScript,
    /samplingScratch: createSkeletalSamplingScratch\(\)/,
  );
  const drawPassSource = rendererScript.match(
    /function drawCharacterModelPass\([\s\S]*?\n  \}\n\n  function drawActors/,
  )?.[0] ?? '';
  assert.ok(drawPassSource);
  const drawPassBody = drawPassSource.slice(
    drawPassSource.indexOf('for (const entry of entries)'),
  );
  assert.ok(drawPassBody.length > 0);
  assert.doesNotMatch(
    drawPassBody,
    /gl\.uniform(?:Matrix4fv|4fv|1f)\(\s*uniforms\.(?:uModel|uUvTransform|uHighlight)/,
  );
  assert.match(
    drawPassSource,
    /dynamicColor: DEFAULT_ACTOR_DYNAMIC_COLOR,[\s\S]*?highlight: undefined,[\s\S]*?modelMatrix: undefined,[\s\S]*?uvTransform: NIF_UV_IDENTITY_TRANSFORM/,
  );
  assert.match(
    drawPassSource,
    /bindModel = \(matrix\) => \{[\s\S]*?drawState\.modelMatrix === matrix/,
  );
  assert.match(
    drawPassSource,
    /bindUvTransform = \(transform\) => \{[\s\S]*?drawState\.uvTransform === transform/,
  );
  assert.match(
    drawPassSource,
    /bindHighlight = \(highlight\) => \{[\s\S]*?drawState\.highlight === highlight/,
  );
  assert.equal(
    drawPassSource.match(/gl\.uniformMatrix4fv\(\s*uniforms\.uModel/g)?.length,
    1,
  );
  assert.equal(
    drawPassSource.match(/gl\.uniform4fv\(\s*uniforms\.uUvTransform/g)?.length,
    2,
  );
  assert.equal(
    drawPassSource.match(/gl\.uniform1f\(\s*uniforms\.uHighlight/g)?.length,
    1,
  );
  assert.match(
    drawPassSource,
    /bindModel\(runtimeResult\?\.modelMatrix \?\? transform\.matrix\)/,
  );
  assert.match(
    drawPassSource,
    /bindUvTransform\(\s*runtimeResult\?\.uvTransform \?\? NIF_UV_IDENTITY_TRANSFORM/,
  );
});

test('装备近景按角色朝向对齐正面并保留可复位镜头规格', () => {
  assert.ok(EQUIPMENT_FOCUS_SPEC.distance > 0);
  assert.ok(EQUIPMENT_FOCUS_SPEC.distance < 680);
  assert.ok(EQUIPMENT_FOCUS_SPEC.pitch < 0.2);
  const actorFacingYaw = resolveActorFacing({ dirX: 0, dirY: 1 });
  const cameraYaw = actorFacingYaw + Math.PI;
  near(Math.cos(cameraYaw), 1, 1e-6);
  near(Math.sin(cameraYaw), 0, 1e-6);

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const focusSource = rendererScript.match(
    /function focusEquipment\([\s\S]*?\n  \}\n\n  function resetEquipmentView/,
  )?.[0] ?? '';
  assert.ok(focusSource);
  assert.match(focusSource, /cameraBeforeEquipmentView = \{ \.\.\.camera \}/);
  assert.match(focusSource, /actorFacing\(selfItem\)/);
  assert.match(focusSource, /actorYaw \+ Math\.PI \+ safeYawOffset/);
  assert.match(focusSource, /EQUIPMENT_FOCUS_SPEC\.distance/);
  const resetSource = rendererScript.match(
    /function resetEquipmentView\([\s\S]*?\n  \}\n\n  function equipmentViewState/,
  )?.[0] ?? '';
  assert.ok(resetSource);
  assert.match(resetSource, /camera = \{ \.\.\.cameraBeforeEquipmentView \}/);
  assert.match(resetSource, /equipmentViewActive = false/);
  const gameScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  const summarySource = gameScript.match(
    /function equipmentRenderSummary\(\)[\s\S]*?\n  \}\n/,
  )?.[0] ?? '';
  assert.ok(summarySource);
  assert.match(summarySource, /appearance\?\.weaponAttachments/);
  assert.match(summarySource, /appearance\?\.attachments/);
  assert.match(summarySource, /attachmentNames/);
  assert.match(summarySource, /equipmentHighlight/);
});

test('地形绘制复用预计算视锥平面裁剪切片并暴露渲染统计', () => {
  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const drawTerrainSource = rendererScript.match(
    /function drawTerrain\(cameraEye, viewProjection\) \{[\s\S]*?\n  \}\n\n  function drawInteriorScene/,
  )?.[0] ?? '';
  assert.ok(drawTerrainSource, '应能定位地形绘制函数');
  assert.match(drawTerrainSource, /worldFrustumPlanesFor\(viewProjection\)/);
  assert.match(drawTerrainSource, /terrainEntryVisible\(entry, planes\)/);
  assert.match(drawTerrainSource, /stats\.culledByFrustum \+= 1/);
  assert.match(drawTerrainSource, /lastTerrainRenderStats = stats/);
  const helperSource = rendererScript.match(
    /function terrainEntryVisible\(entry, planes\) \{[\s\S]*?\n  \}/,
  )?.[0] ?? '';
  assert.ok(helperSource);
  assert.doesNotMatch(helperSource, /buildWorldFrustumPlanes\(/);
  assert.doesNotMatch(helperSource, /new (?:Array|Float64Array|Float32Array)\(/);
  assert.match(rendererScript, /terrainDraw: \{ \.\.\.lastTerrainRenderStats \}/);
  assert.ok(TERRAIN_PREPARATION_YIELD_MS >= 1);
});

test('异步模型解码串行让步且 GPU 上传按帧预算排队', () => {
  assert.equal(MODEL_DECODE_CONCURRENCY, 1);
  assert.equal(GPU_UPLOAD_MAX_MODELS_PER_FRAME, 1);
  assert.ok(CHARACTER_ASSET_MAINTENANCE_LIMIT > 0);
  assert.ok(CHARACTER_ASSET_MAINTENANCE_LIMIT <= 4);
  assert.ok(ENVIRONMENT_PRELOAD_MAINTENANCE_LIMIT > 0);
  assert.ok(ENVIRONMENT_PRELOAD_MAINTENANCE_LIMIT <= 4);
  assert.ok(VEGETATION_PRELOAD_MAINTENANCE_LIMIT > 0);
  assert.ok(VEGETATION_PRELOAD_MAINTENANCE_LIMIT <= 6);
  assert.ok(SCATTER_PRELOAD_MAINTENANCE_LIMIT > 0);
  assert.ok(SCATTER_PRELOAD_MAINTENANCE_LIMIT <= 8);

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const renderSource = rendererScript.match(
    /function render\(timestamp = 0\) \{[\s\S]*?\n  \}\n\n  function onContextLost/,
  )?.[0] ?? '';
  assert.ok(renderSource);
  assert.match(renderSource, /pumpGpuUploadQueue\(\)/);
  assert.match(renderSource, /timings = \{[\s\S]*?maintenance:/);

  const requestSource = rendererScript.match(
    /function requestCharacterModel\(modelId\) \{[\s\S]*?\n  \}\n\n  function preloadCharacterAssets/,
  )?.[0] ?? '';
  assert.ok(requestSource);
  assert.match(requestSource, /runModelDecodeJob\(/);
  assert.match(requestSource, /queueCharacterModelGpuUpload\(/);
  assert.doesNotMatch(requestSource, /uploadCharacterModelGpu\(/);

  const pumpSource = rendererScript.match(
    /function pumpGpuUploadQueue\(\) \{[\s\S]*?\n  \}\n\n  function requestEquipmentMesh/,
  )?.[0] ?? '';
  assert.ok(pumpSource);
  assert.match(pumpSource, /uploads < GPU_UPLOAD_MAX_MODELS_PER_FRAME/);
  assert.match(pumpSource, /hasCompleteModelGpu\(job\.record\)/);
  assert.match(pumpSource, /gpuUploadStats\.maxUploadMs/);
  assert.match(
    rendererScript,
    /modelDecode: \{[\s\S]*?maxConcurrency: modelDecodeStats\.maxConcurrency/,
  );
  assert.match(
    rendererScript,
    /gpuUpload: \{[\s\S]*?maxUploadMs: Number\(gpuUploadStats\.maxUploadMs/,
  );
  const schedulerSource = rendererScript.match(
    /export function createStaggeredMaintenanceScheduler[\s\S]*?\n\}/,
  )?.[0] ?? '';
  assert.ok(schedulerSource);
  assert.match(schedulerSource, /maxDurationMs: 0/);
  assert.match(schedulerSource, /selected\.totalDurationMs \+= durationMs/);

  const terrainLoadSource = rendererScript.match(
    /async function loadTerrainPatch\(tileX, tileY, requestGeneration\) \{[\s\S]*?\n  \}\n\n  function drainPatchQueue/,
  )?.[0] ?? '';
  assert.ok(terrainLoadSource);
  assert.match(
    terrainLoadSource,
    /requestGeneration !== generation \|\| disposed[\s\S]*?fetchTerrainPatch\(tileX, tileY\)/,
  );
});

test('模型 GPU 上传仅在几何与全部基础纹理就绪时标记完成', () => {
  assert.deepEqual(
    resolveModelGpuUploadState({
      gpuAvailable: false,
      batchCount: 0,
      allBaseTexturesReady: false,
    }),
    {
      gpuBaseTexturesReady: false,
      gpuUploadComplete: false,
      gpuReady: false,
      gpuUploadAttempted: false,
    },
  );
  assert.deepEqual(
    resolveModelGpuUploadState({
      gpuAvailable: true,
      batchCount: 3,
      allBaseTexturesReady: false,
    }),
    {
      gpuBaseTexturesReady: false,
      gpuUploadComplete: false,
      gpuReady: true,
      gpuUploadAttempted: true,
    },
  );
  assert.deepEqual(
    resolveModelGpuUploadState({
      gpuAvailable: true,
      batchCount: 3,
      allBaseTexturesReady: true,
    }),
    {
      gpuBaseTexturesReady: true,
      gpuUploadComplete: true,
      gpuReady: true,
      gpuUploadAttempted: true,
    },
  );
  assert.equal(isModelGpuReady({ gpu: { batches: [{}] } }), false);
  assert.equal(
    isModelGpuReady({ gpu: { batches: [{}] }, gpuReady: true }),
    true,
  );
  assert.equal(
    isModelGpuReady({ gpu: { batches: [] }, gpuReady: true }),
    false,
  );

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const uploadSource = rendererScript.match(
    /function uploadCharacterModelGpu\(record\) \{[\s\S]*?\n  \}\n\n  function hasCompleteModelGpu/,
  )?.[0] ?? '';
  assert.ok(uploadSource);
  assert.match(uploadSource, /resolveModelGpuUploadState\(\{/);
  assert.match(uploadSource, /batchCount:\s*gpuBatches\.length/);
  assert.match(uploadSource, /allBaseTexturesReady:\s*allReady/);
  const completeSource = rendererScript.match(
    /function hasCompleteModelGpu\(record\) \{[\s\S]*?\n  \}/,
  )?.[0] ?? '';
  assert.ok(completeSource);
  assert.match(completeSource, /isModelGpuReady\(record\)/);
  assert.match(completeSource, /record\.gpuUploadComplete/);
  assert.match(completeSource, /record\.gpuBaseTexturesReady/);
  const queueSource = rendererScript.match(
    /function queueCharacterModelGpuUpload\([\s\S]*?\n  \}\n\n  function pumpGpuUploadQueue/,
  )?.[0] ?? '';
  assert.ok(queueSource);
  assert.match(
    queueSource,
    /record\.gpuUploadAttempted && isModelGpuReady\(record\)/,
  );
  const refreshSource = rendererScript.match(
    /function refreshInteriorSceneTextures\(record\) \{[\s\S]*?\n  \}\n\n  function requestInteriorSceneModel/,
  )?.[0] ?? '';
  assert.ok(refreshSource);
  assert.match(refreshSource, /record\.gpuUploadAttempted = false/);
  assert.match(
    rendererScript,
    /record\?\.status === 'ready' && isModelGpuReady\(record\)/,
  );
  assert.match(
    rendererScript,
    /if \(!isModelGpuReady\(equipmentRecord\)\) continue;/,
  );
});
