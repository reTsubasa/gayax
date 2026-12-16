import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildTerrainPatch,
} from '../src/terrain-patches.js';
import {
  getTerrain,
} from '../src/terrain.js';
import { deriveNpcAppearance } from '../src/npc-appearance.js';
import {
  decodeTerrainPatch,
  terrainPatchElevation,
} from '../public/terrain-patch-codec.js';
import {
  decodeCharacterModelPackage,
} from '../public/character-mesh-format.js';
import {
  buildSkeletalPose,
  prepareSkeletalAnimation,
} from '../public/skeletal-animation.js';
import {
  actorModelScale,
  actorProxyScale,
  actorWorldPosition,
  appearanceTextureUrl,
  buildActorModelMatrix,
  buildClientBaseMapRectData,
  buildCharacterModelRenderData,
  buildEnvironmentModelMatrix,
  buildFallbackTerrainMesh,
  buildPortalModelMatrix,
  buildPortalGeometry,
  buildTerrainPatchMesh,
  characterTextureDrawLayers,
  characterAnimationUrl,
  characterModelUrl,
  characterTextureUrl,
  createProxyHumanoidGeometry,
  DEFAULT_CAMERA,
  environmentModelUrl,
  environmentTextureUrl,
  fillActorPaletteData,
  orbitCameraAngles,
  PLAYER_DEFAULT_VISIBLE_GROUPS,
  pickProjectedActor,
  portalModelUrl,
  portalTextureUrl,
  patchCoordFromWorld,
  resolveActorColor,
  resolveActorDynamicColors,
  resolveActorFacing,
  resolveActorModel,
  resolveActorAppearanceTextures,
  resolveActorVisibleGroups,
  resolveClientBaseMapLayers,
  resolveEnvironmentPlacement,
  resolveEnvironmentRenderState,
  resolvePortalAccentColor,
  resolvePortalModelId,
  resolvePortalModelRenderState,
  resolvePortalPlacement,
  resolvePortalRenderData,
  resolvePlayerModelId,
  resolvePrimitiveAlpha,
  selectEnvironmentPreloadEntries,
  textureAssetCacheKey,
  terrainLayout,
  zoomCameraDistance,
} from '../public/world-renderer.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function near(actual, expected, epsilon = 1e-5) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

function realWorldFixture() {
  return {
    width: 5000,
    height: 5000,
    theme: { sky: '#1f2731', ground: '#8b877b', accent: '#e4b06b' },
    terrain: {
      width: 640,
      height: 640,
      mapWidth: 5000,
      mapHeight: 5000,
      tileWorldSize: 7.8125,
      heightStats: { minZ: -12.5, maxZ: 48.25 },
    },
  };
}

test('真实地形布局按服务端原始顶点间距切片，缺失区明确进入 fallback', () => {
  const layout = terrainLayout(realWorldFixture());
  assert.equal(layout.available, true);
  assert.equal(layout.aligned, true);
  assert.equal(layout.columns, 10);
  assert.equal(layout.rows, 10);
  assert.equal(layout.rawWidth, 641);
  assert.equal(layout.rawHeight, 641);
  assert.equal(layout.vertexSpacingX, 5000 / 641);
  assert.equal(layout.vertexSpacingY, 5000 / 641);
  assert.equal(layout.patchWorldSizeX, (5000 / 641) * 64);
  assert.equal(layout.patchWorldSizeY, (5000 / 641) * 64);
  assert.equal(layout.minElevation, -12.5);
  assert.equal(layout.maxElevation, 48.25);

  const fallback = terrainLayout({
    width: 2500,
    height: 1800,
    terrain: null,
  });
  assert.equal(fallback.available, false);
  assert.equal(fallback.aligned, false);
  assert.equal(fallback.columns, 1);
  assert.equal(fallback.rows, 1);
  assert.equal(fallback.patchWorldSizeX, 2500);
  assert.equal(fallback.patchWorldSizeY, 1800);
  assert.equal(fallback.minElevation, null);
});

test('现代区原版底图层转成 WebGL2 纹理数组 rect，北向矩形与资产白名单一致', () => {
  const world = {
    id: '199',
    clientMap: {
      baseMapPresentation: {
        mappingBasis: 'B-inferred',
      },
      baseMapLayers: [
        {
          sourceZoneId: '100',
          assetUrl: '/api/client-map/assets/base100.png',
          worldRect: { minX: 5000, minY: 15000, maxX: 10000, maxY: 20000 },
          mappingBasis: 'B-inferred',
        },
        {
          sourceZoneId: '101',
          worldRect: { minX: 0, minY: 12500, maxX: 5000, maxY: 17500 },
        },
        {
          sourceZoneId: 'evil',
          assetUrl: 'https://invalid.example/base.png',
          worldRect: { minX: 0, minY: 0, maxX: 1, maxY: 1 },
        },
        {
          sourceZoneId: '102',
          assetUrl: '/api/client-map/assets/base102.png',
          worldRect: { minX: 5000, minY: 5000, maxX: 5000, maxY: 10000 },
        },
      ],
    },
  };
  const layers = resolveClientBaseMapLayers(world);
  assert.equal(layers.length, 2);
  assert.deepEqual(
    layers.map((layer) => layer.assetUrl),
    [
      '/api/client-map/assets/base100.png',
      '/api/client-map/assets/base101.png',
    ],
  );
  assert.equal(layers[0].mappingBasis, 'B-inferred');
  assert.equal(layers[1].mappingBasis, 'B-inferred');
  assert.deepEqual(layers[0].rect, {
    minX: 5000,
    minY: 15000,
    maxX: 10000,
    maxY: 20000,
    width: 5000,
    height: 5000,
  });
  const rectData = buildClientBaseMapRectData(layers);
  assert.deepEqual(Array.from(rectData.slice(0, 8)), [
    5000, 15000, 10000, 20000,
    0, 12500, 5000, 17500,
  ]);
  assert.equal(rectData.length, 12 * 4);

  const source = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(source, /sampler2DArray uBaseMapAtlas/);
  assert.match(source, /precision highp sampler2DArray;/);
  assert.match(source, /uniform vec4 uBaseMapRects\[12\]/);
  assert.match(source, /gl\.texImage3D\(/);
  assert.match(source, /gl\.texSubImage3D\(/);
  assert.match(source, /mix\(proceduralLit, baseMapLit, baseMask\)/);
});

test('世界坐标到 G3TP 切片坐标在边界与区域末端保持稳定', () => {
  const layout = terrainLayout(realWorldFixture());
  assert.deepEqual(
    patchCoordFromWorld(layout, 0, 0),
    { tileX: 0, tileY: 0, patchX: 0, patchY: 0, key: '0:0' },
  );
  const boundaryX = 64 * layout.vertexSpacingX;
  const boundaryY = 64 * layout.vertexSpacingY;
  const nextPatch = patchCoordFromWorld(layout, boundaryX + 1, boundaryY + 1);
  assert.equal(nextPatch.tileX, 1);
  assert.equal(nextPatch.tileY, 1);
  assert.equal(nextPatch.key, '1:1');
  near(nextPatch.patchX, 1);
  near(nextPatch.patchY, 1);

  const end = patchCoordFromWorld(layout, layout.mapWidth, layout.mapHeight);
  assert.equal(end.tileX, 9);
  assert.equal(end.tileY, 9);
  near(end.patchX, layout.patchWorldSizeX);
  near(end.patchY, layout.patchWorldSizeY);
});

test('G3TP 真实高度转 3D 网格时保留顶点间距、法线、禁止格与三角索引', () => {
  const world = realWorldFixture();
  world.terrain.width = 64;
  world.terrain.height = 64;
  world.terrain.mapWidth = 500;
  world.terrain.mapHeight = 500;
  world.terrain.heightStats = { minZ: 0, maxZ: 200 };
  const layout = terrainLayout(world);
  const heights = new Uint16Array(65 * 65);
  for (let row = 0; row < 65; row += 1) {
    for (let column = 0; column < 65; column += 1) {
      heights[row * 65 + column] = 10000 + row * 20 + column * 40;
    }
  }
  const flags = new Uint8Array(64 * 64);
  flags[0] = 0x80;
  flags[64] = 0x12;
  const patch = {
    tileX: 0,
    tileY: 0,
    tileCells: 64,
    columns: 65,
    rows: 65,
    heights,
    flags,
  };
  const mesh = buildTerrainPatchMesh(patch, layout);
  assert.equal(mesh.fallback, false);
  assert.equal(mesh.vertexCount, 65 * 65);
  assert.equal(mesh.triangleCount, 64 * 64 * 2);
  assert.equal(mesh.indices.length, 64 * 64 * 6);
  assert.equal(mesh.positions.length, mesh.vertexCount * 3);
  assert.equal(mesh.normals.length, mesh.vertexCount * 3);
  assert.equal(mesh.meta.length, mesh.vertexCount * 2);

  const lastIndex = 64 * 65 + 64;
  near(mesh.positions[lastIndex * 3], 64 * layout.vertexSpacingX, 0.001);
  near(mesh.positions[lastIndex * 3 + 1], 192);
  near(mesh.positions[lastIndex * 3 + 2], 64 * layout.vertexSpacingY, 0.001);
  assert.equal(mesh.meta[0 * 2], 0);
  assert.equal(mesh.meta[0 * 2 + 1], 1);
  assert.equal(mesh.meta[(1 * 65 + 0) * 2 + 1], 0);
  assert.equal(mesh.meta[(2 * 65 + 2) * 2 + 1], 0);

  const centerIndex = 32 * 65 + 32;
  near(mesh.meta[centerIndex * 2], 96 / 200);
  const slopeX = 2 / layout.vertexSpacingX;
  const slopeY = 1 / layout.vertexSpacingY;
  const normalLength = Math.hypot(slopeX, 1, slopeY);
  near(mesh.normals[centerIndex * 3], -slopeX / normalLength);
  near(mesh.normals[centerIndex * 3 + 1], 1 / normalLength);
  near(mesh.normals[centerIndex * 3 + 2], -slopeY / normalLength);
  assert.deepEqual(
    Array.from(mesh.indices.slice(0, 6)),
    [0, 65, 1, 1, 65, 66],
  );
  assert.throws(
    () => buildTerrainPatchMesh({ ...patch, columns: 64 }, layout),
    /尺寸无效/,
  );
});

test('缺失真实地形的区域只生成显式 fallback 网格，不伪装成真实高度', () => {
  const layout = terrainLayout({
    width: 2500,
    height: 1800,
    terrain: null,
  });
  const mesh = buildFallbackTerrainMesh(layout);
  assert.equal(mesh.fallback, true);
  assert.equal(mesh.vertexCount, 17 * 17);
  assert.equal(mesh.indices.length, 16 * 16 * 6);
  for (let index = 0; index < mesh.vertexCount; index += 1) {
    assert.equal(mesh.positions[index * 3 + 1], 0);
    assert.equal(mesh.meta[index * 2 + 1], 1);
    assert.equal(mesh.normals[index * 3 + 1], 1);
  }
  const last = mesh.vertexCount - 1;
  assert.equal(mesh.positions[last * 3], 2500);
  assert.equal(mesh.positions[last * 3 + 2], 1800);
  assert.deepEqual(
    Array.from(mesh.indices.slice(0, 6)),
    [0, 17, 1, 1, 17, 18],
  );
});

test('真实 Zone 410 G3TP 切片可直接构建游戏用 WebGL 地形网格', () => {
  const terrain = getTerrain('410');
  const layout = terrainLayout({
    width: terrain.mapWidth,
    height: terrain.mapHeight,
    terrain,
  });
  const built = buildTerrainPatch(terrain, 2, 3);
  const patch = decodeTerrainPatch(built.buffer);
  const mesh = buildTerrainPatchMesh(patch, layout);
  assert.equal(layout.columns, 10);
  assert.equal(layout.rows, 10);
  assert.equal(mesh.vertexCount, 4225);
  assert.equal(mesh.triangleCount, 8192);
  assert.equal(mesh.tileX, 2);
  assert.equal(mesh.tileY, 3);
  near(
    mesh.positions[0],
    2 * 64 * layout.vertexSpacingX,
    0.001,
  );
  near(
    mesh.positions[2],
    3 * 64 * layout.vertexSpacingY,
    0.001,
  );
  near(mesh.positions[1], terrainPatchElevation(patch, 0, 0));
  const last = mesh.vertexCount - 1;
  near(
    mesh.positions[last * 3],
    3 * 64 * layout.vertexSpacingX,
    0.001,
  );
  near(
    mesh.positions[last * 3 + 2],
    4 * 64 * layout.vertexSpacingY,
    0.001,
  );
});

test('代理角色低模为合法三维三角网格并保持地面原点', () => {
  const mesh = createProxyHumanoidGeometry();
  assert.ok(mesh.triangleCount > 120);
  assert.equal(mesh.vertexCount, mesh.positions.length / 3);
  assert.equal(mesh.normals.length, mesh.positions.length);
  let minimumY = Number.POSITIVE_INFINITY;
  let maximumY = Number.NEGATIVE_INFINITY;
  let minimumX = Number.POSITIVE_INFINITY;
  let maximumX = Number.NEGATIVE_INFINITY;
  for (let index = 0; index < mesh.vertexCount; index += 1) {
    const x = mesh.positions[index * 3];
    const y = mesh.positions[index * 3 + 1];
    const z = mesh.positions[index * 3 + 2];
    assert.ok([x, y, z].every(Number.isFinite));
    minimumX = Math.min(minimumX, x);
    maximumX = Math.max(maximumX, x);
    minimumY = Math.min(minimumY, y);
    maximumY = Math.max(maximumY, y);
    near(
      Math.hypot(
        mesh.normals[index * 3],
        mesh.normals[index * 3 + 1],
        mesh.normals[index * 3 + 2],
      ),
      1,
      1e-5,
    );
  }
  near(minimumY, 0);
  near(maximumY, 188);
  assert.ok(minimumX < -40);
  assert.ok(maximumX > 40);
});

test('角色坐标优先 rx/ry，玩家颜色与 Mob 代理色可区分', () => {
  assert.deepEqual(
    actorWorldPosition({ x: 1, y: 2, rx: 11.5, ry: 22.5 }),
    { x: 11.5, y: 22.5 },
  );
  assert.deepEqual(
    actorWorldPosition({ x: 1, y: 2 }),
    { x: 1, y: 2 },
  );

  const playerColor = resolveActorColor({ color: '#65d6c4' }, 'self');
  near(playerColor[0], 0x65 / 255);
  near(playerColor[1], 0xd6 / 255);
  near(playerColor[2], 0xc4 / 255);
  assert.deepEqual(resolveActorColor({ hasNpcRoles: true }, 'mob'), [0.96, 0.72, 0.38]);
  assert.deepEqual(resolveActorColor({}, 'mob'), [0.62, 0.47, 0.4]);
  assert.equal(actorProxyScale({}, 'player'), 1);
  const normalMobScale = actorProxyScale({ mobId: 50001 }, 'mob');
  const chiefScale = actorProxyScale({ mobId: 50001, isChief: true }, 'mob');
  assert.ok(normalMobScale >= 0.78 && normalMobScale <= 1.02);
  assert.ok(chiefScale > normalMobScale);
});

test('屏幕拾取只在可见命中椭圆内选择，并优先较近的世界距离', () => {
  const candidates = [
    {
      id: 'far',
      visible: true,
      screenX: 100,
      screenY: 100,
      radiusX: 24,
      radiusY: 40,
      distance: 80,
    },
    {
      id: 'near',
      visible: true,
      screenX: 120,
      screenY: 100,
      radiusX: 24,
      radiusY: 40,
      distance: 25,
    },
    {
      id: 'hidden',
      visible: false,
      screenX: 105,
      screenY: 100,
      radiusX: 80,
      radiusY: 80,
      distance: 1,
    },
  ];
  assert.equal(pickProjectedActor(candidates, 105, 100)?.id, 'near');
  assert.equal(pickProjectedActor(candidates, 300, 300), null);
  assert.equal(pickProjectedActor([], 0, 0), null);
});

test('镜头拖动与滚轮缩放遵循约定方向并提供上下限', () => {
  assert.equal(DEFAULT_CAMERA.distance, 680);
  assert.equal(DEFAULT_CAMERA.heightOffset, 236);
  assert.equal(DEFAULT_CAMERA.pitch, 0.19948);
  assert.equal(DEFAULT_CAMERA.near, 3);
  assert.equal(DEFAULT_CAMERA.far, 30000);
  near(DEFAULT_CAMERA.fovY, (50.534 * Math.PI) / 180, 0.001);

  const orbit = orbitCameraAngles(
    { yaw: 0.2, pitch: 0.4 },
    20,
    40,
  );
  near(orbit.yaw, 0.1);
  near(orbit.pitch, 0.56);
  assert.equal(
    orbitCameraAngles({ yaw: 0, pitch: 1.4 }, 0, 100).pitch,
    Math.PI / 2,
  );
  assert.equal(
    orbitCameraAngles({ yaw: 0, pitch: -1.4 }, 0, -100).pitch,
    -Math.PI / 2,
  );

  const farther = zoomCameraDistance(680, 100);
  const closer = zoomCameraDistance(680, -100);
  assert.ok(farther > 680);
  assert.ok(closer < 680);
  assert.equal(zoomCameraDistance(680, 10_000), 1500);
  assert.equal(zoomCameraDistance(680, -10_000), 100);
});

test('八族玩家按种族与性别映射真实模型，旧版档案不冒充种族模型', () => {
  const expected = [
    [1, 1, 'p0001'],
    [1, 2, 'p0002'],
    [2, 1, 'p0004'],
    [2, 2, 'p0005'],
    [3, 1, 'p0007'],
    [3, 2, 'p0008'],
    [4, 1, 'p0010'],
    [4, 2, 'p0010'],
    [5, 1, 'p0014'],
    [5, 2, 'p0014'],
    [6, 1, 'p0016'],
    [6, 2, 'p0016'],
    [7, 1, 'p0019'],
    [7, 2, 'p0019'],
    [8, 1, 'p0023'],
    [8, 2, 'p0023'],
  ];
  for (const [raceId, genderId, modelId] of expected) {
    assert.equal(
      resolvePlayerModelId({ raceId, genderId }),
      modelId,
      `race ${raceId} gender ${genderId}`,
    );
    assert.deepEqual(
      resolveActorModel({ raceId, genderId }, 'self'),
      { id: modelId, category: 'player', fallbackReason: null },
    );
  }
  assert.equal(resolvePlayerModelId({ raceId: 1 }), 'p0001');
  assert.equal(resolvePlayerModelId({ raceId: 99, genderId: 1 }), null);
  assert.equal(resolvePlayerModelId({}), null);

  const legacy = {
    raceId: null,
    creationSource: 'legacy-web-profile',
  };
  assert.equal(resolvePlayerModelId(legacy), null);
  assert.deepEqual(resolveActorModel(legacy, 'self'), {
    id: null,
    category: 'player',
    fallbackReason: 'legacy-profile',
  });
});

test('怪物按原始 model 编号选择 m/p 资源并支持缺失诊断', () => {
  assert.deepEqual(resolveActorModel({ model: 1001 }, 'mob'), {
    id: 'm1001',
    category: 'mob',
    fallbackReason: null,
  });
  assert.deepEqual(resolveActorModel({ model: 4 }, 'mob'), {
    id: 'p0004',
    category: 'mob',
    fallbackReason: null,
  });
  assert.deepEqual(resolveActorModel({ model: 0 }, 'mob'), {
    id: null,
    category: 'mob',
    fallbackReason: 'missing-mob-model',
  });
  assert.equal(characterModelUrl('p0001'), '/api/character-assets/models/p0001.json');
  assert.equal(characterModelUrl('M1001'), '/api/character-assets/models/m1001.json');
  assert.equal(
    characterAnimationUrl('P0001'),
    '/api/character-assets/animations/p0001.json',
  );
  assert.equal(
    characterTextureUrl('p0001_04.png'),
    '/api/character-assets/textures/p0001_04.png',
  );
  assert.throws(() => characterModelUrl('../evil'), /无效/);
  assert.throws(() => characterAnimationUrl('../evil'), /无效/);
  assert.throws(() => characterTextureUrl('../evil.png'), /无效/);
});

test('角色移动方向转为 Y 轴朝向，模型矩阵将脚尖对齐地面并保持前进轴一致', () => {
  near(resolveActorFacing({ dirX: 0, dirY: -1 }, 0.7), 0);
  near(resolveActorFacing({ dirX: 1, dirY: 0 }, 0.7), -Math.PI / 2);
  near(
    Math.abs(resolveActorFacing({ dirX: 0, dirY: 1 }, 0.7)),
    Math.PI,
  );
  near(resolveActorFacing({ dirX: 0, dirY: 0 }, 0.7), 0.7);

  const matrix = buildActorModelMatrix({
    x: 10,
    y: 20,
    z: 30,
    yaw: -Math.PI / 2,
    scale: 2,
    groundOffset: -1.5,
  });
  const localForward = [0, 0, -1, 1];
  const transformedX =
    matrix[0] * localForward[0]
    + matrix[4] * localForward[1]
    + matrix[8] * localForward[2]
    + matrix[12];
  const transformedY =
    matrix[1] * localForward[0]
    + matrix[5] * localForward[1]
    + matrix[9] * localForward[2]
    + matrix[13];
  const transformedZ =
    matrix[2] * localForward[0]
    + matrix[6] * localForward[1]
    + matrix[10] * localForward[2]
    + matrix[14];
  near(transformedX, 12);
  near(transformedY, 17);
  near(transformedZ, 30);
  assert.equal(actorModelScale({}, 'player', { size: [100, 200, 60] }), 1);
  near(actorModelScale({ isChief: true }, 'mob', { size: [100, 200, 60] }), 1.12);
});

test('NIF Alpha 阈值统一归一化，同时兼容旧 mask/blend 字段', () => {
  assert.deepEqual(
    resolvePrimitiveAlpha({
      alpha: {
        flags: 13036,
        threshold: 128,
        thresholdNormalized: 128 / 255,
        test: true,
        blend: false,
      },
    }),
    { mask: true, blend: false, cutoff: 128 / 255 },
  );
  assert.deepEqual(
    resolvePrimitiveAlpha({
      alpha: { alphaMode: 'mask', alphaCutoff: 0.196078, alphaFlags: 13036 },
    }),
    { mask: true, blend: false, cutoff: 0.196078 },
  );
  assert.deepEqual(
    resolvePrimitiveAlpha({
      alpha: { flags: 1, threshold: 0, test: false, blend: true },
    }),
    { mask: false, blend: true, cutoff: 0 },
  );
});

test('装备外观贴图保留模型底色作为底座，再叠加服饰层', () => {
  const base = { fileName: 'p0002_03.png', kind: 'character' };
  const overlay = { fileName: '0005.png', kind: 'appearance' };
  assert.deepEqual(characterTextureDrawLayers(base, overlay), [base, overlay]);
  assert.deepEqual(characterTextureDrawLayers(base, null), [base]);
  assert.deepEqual(characterTextureDrawLayers(base, base), [base]);
  assert.deepEqual(characterTextureDrawLayers(null, overlay), [overlay]);
  assert.deepEqual(characterTextureDrawLayers(null, null), []);
});

test('真实原版玩家与怪物模型包可解码并生成纹理/UV 合批几何', () => {
  const playerRaw = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'models',
      'p0001-hq.json',
    ),
    'utf8',
  ));
  const playerDecoded = decodeCharacterModelPackage(playerRaw);
  const player = buildCharacterModelRenderData(playerDecoded);
  assert.equal(player.id, 'p0001');
  assert.equal(player.assetId, 'p0001-hq');
  assert.equal(player.presetId, 'hq');
  assert.equal(player.lodIndex, 0);
  assert.deepEqual(player.groups, [
    'Boots',
    'Ears',
    'Gloves01',
    'Hair01',
    'Head',
    'Longskirt',
    'Mantle',
    'Robebody',
  ]);
  assert.deepEqual(PLAYER_DEFAULT_VISIBLE_GROUPS, [
    'Hair01',
    'Ears',
    'Robebody',
    'Longskirt',
    'Boots',
    'Head',
    'Gloves01',
  ]);
  assert.equal(player.primitiveCount, 8);
  assert.equal(player.vertexCount, 1590);
  assert.equal(player.triangleCount, 2014);
  assert.equal(player.textures.length, 3);
  assert.equal(player.batches.length, 4);
  near(player.bounds.size[1], 203.792877, 0.001);
  for (const batch of player.batches) {
    assert.equal(batch.interleaved.length, batch.vertexCount * 8);
    assert.equal(batch.indices.length, batch.triangleCount * 3);
    assert.ok(batch.subPrimitives.length > 0);
    assert.equal(
      batch.subPrimitives.reduce((sum, primitive) => sum + primitive.vertexCount, 0),
      batch.vertexCount,
    );
    assert.equal(
      batch.subPrimitives.reduce((sum, primitive) => sum + primitive.indexCount, 0),
      batch.indices.length,
    );
    assert.equal(batch.alphaMask, true);
    near(batch.alphaCutoff, 128 / 255);
    for (const index of batch.indices) {
      assert.ok(index < batch.vertexCount);
    }
  }
  const presetControlled = structuredClone(playerRaw);
  presetControlled.presets[0].visibleGroups = ['Head', 'Hair01'];
  presetControlled.presets[0].hiddenGroups = ['Hair01'];
  const controlled = buildCharacterModelRenderData(
    decodeCharacterModelPackage(presetControlled),
  );
  assert.deepEqual(controlled.groups, ['Head']);
  assert.equal(controlled.primitiveCount, 1);

  const dynamic = buildCharacterModelRenderData(
    playerDecoded,
    { includeAllPrimitives: true },
  );
  assert.equal(dynamic.selectionMode, 'all');
  assert.equal(dynamic.primitiveCount, 23);
  assert.equal(dynamic.groups.length, 23);
  assert.deepEqual(dynamic.defaultVisibleGroups, [
    'Boots',
    'Ears',
    'Gloves01',
    'Hair01',
    'Head',
    'Longskirt',
    'Robebody',
  ]);
  assert.ok(dynamic.batches.every((batch) => (
    batch.subPrimitives.every((sub) => (
      typeof sub.group === 'string' && typeof sub.name === 'string'
    ))
  )));
  const defaultSelection = resolveActorVisibleGroups(
    { id: 'legacy', appearance: null },
    dynamic,
  );
  assert.deepEqual(
    [...defaultSelection].sort(),
    dynamic.defaultVisibleGroups,
  );
  assert.equal(defaultSelection.has('Mantle'), false);
  const explicitMantleSelection = resolveActorVisibleGroups(
    {
      id: 'explicit-cape',
      appearance: {
        visibleGroups: [{ group: 'Mantle', visualSlot: 19 }],
      },
    },
    dynamic,
  );
  assert.deepEqual([...explicitMantleSelection], ['Mantle']);
  const customizedSelection = resolveActorVisibleGroups(
    {
      id: 'customized',
      appearance: {
        visibleGroups: [
          { group: 'Body', slotIndex: 5 },
          { group: 'Legs', slotIndex: 6 },
          { group: 'Boots', slotIndex: 15 },
        ],
      },
    },
    dynamic,
  );
  assert.deepEqual([...customizedSelection].sort(), ['Body', 'Boots', 'Legs']);
  assert.equal(resolveActorVisibleGroups({ id: 'customized' }, controlled), null);
  const appearanceTextures = resolveActorAppearanceTextures({
    id: 'customized',
    appearance: {
      visibleGroupDetails: [
        {
          group: 'Body',
          selectorTexture: 4,
          source: 'lookcode',
        },
        {
          group: 'Hair01',
          selectorTexture: null,
          source: 'base-default',
        },
        {
          group: 'Legs',
          selectorTexture: 128,
          source: 'lookcode',
        },
      ],
    },
  });
  assert.deepEqual([...appearanceTextures.keys()], ['Body', 'Legs']);
  assert.equal(appearanceTextures.get('Body').fileName, '0004.png');
  assert.equal(
    appearanceTextures.get('Body').url,
    '/api/appearance-assets/textures/0004.png',
  );
  assert.equal(appearanceTextures.get('Legs').appearanceId, 128);
  assert.equal(
    appearanceTextureUrl(128),
    '/api/appearance-assets/textures/0128.png',
  );
  assert.throws(() => appearanceTextureUrl(0), /无效的外观贴图编号/);
  assert.equal(resolveActorAppearanceTextures(null).size, 0);
  assert.equal(player.primitiveCount, 8);

  const mobRaw = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'models',
      'm1001.json',
    ),
    'utf8',
  ));
  const mob = buildCharacterModelRenderData(
    decodeCharacterModelPackage(mobRaw),
  );
  assert.equal(mob.id, 'm1001');
  assert.equal(mob.vertexCount, 306);
  assert.equal(mob.triangleCount, 516);
  assert.equal(mob.batches.length, 1);
  assert.equal(mob.batches[0].texture.fileName, 'm1001_00.png');
  assert.equal(mob.batches[0].alphaMask, false);
  assert.equal(mob.batches[0].alphaBlend, false);
  near(mob.bounds.size[1], 171.235137, 0.001);
});

test('NPC 外观派生驱动真实 primitive 可见组、动态颜色与高度缩放', () => {
  const raw = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'models',
      'p0019-hq.json',
    ),
    'utf8',
  ));
  const renderData = buildCharacterModelRenderData(
    decodeCharacterModelPackage(raw),
    { includeAllPrimitives: true },
  );
  assert.ok(renderData.availableGroups.includes('Beard02'));
  const derived = deriveNpcAppearance({
    model: 19,
    type: 'humanoid',
    hairStyle: 2,
    hairColor: 6,
    beardStyle: 2,
    beardColor: 6,
    height: 75,
  });
  const actor = {
    id: 'npc-appearance-test',
    isChief: false,
    ...derived,
  };
  const visibleGroups = resolveActorVisibleGroups(actor, renderData);
  assert.deepEqual(
    [...visibleGroups],
    derived.appearance.visibleGroups,
  );
  assert.equal(visibleGroups.has('Hair01'), false);
  assert.equal(visibleGroups.has('Hair03'), true);
  assert.equal(visibleGroups.has('Beard02'), true);

  const dynamicColors = resolveActorDynamicColors(actor);
  assert.deepEqual([...dynamicColors.keys()], ['Hair03', 'Beard02']);
  assert.equal(dynamicColors.get('Hair03').colorIndex, 6);
  assert.equal(dynamicColors.get('Hair03').hex, '#497570');
  assert.deepEqual(
    dynamicColors.get('Hair03').rgb.map((channel) => Math.round(channel * 255)),
    [73, 117, 112],
  );
  assert.equal(dynamicColors.get('Beard02').targetVisualSlot, 4);
  assert.equal(actorModelScale(actor, 'mob', renderData.bounds), 0.75);

  const indexZero = deriveNpcAppearance({
    model: 19,
    type: 'humanoid',
    hairStyle: 1,
    hairColor: 0,
    beardStyle: 1,
    beardColor: 0,
    height: 100,
  });
  assert.equal(
    resolveActorDynamicColors({
      id: 'npc-index-zero',
      ...indexZero,
    }).size,
    0,
  );

  const monster = deriveNpcAppearance({
    model: 1006,
    type: 'animal',
    hairStyle: 2,
    hairColor: 6,
    beardStyle: 2,
    beardColor: 6,
    height: 200,
  });
  assert.equal(monster.appearance, null);
  assert.equal(
    actorModelScale(
      { id: 'monster-height', isChief: false, ...monster },
      'mob',
      renderData.bounds,
    ),
    2,
  );
  assert.deepEqual(
    [...resolveActorVisibleGroups(
      { id: 'legacy-npc', appearance: null },
      renderData,
    )].sort(),
    renderData.defaultVisibleGroups,
  );
  assert.equal(renderData.defaultVisibleGroups.includes('Mantle'), false);
});

test('3D 传送门网格、真实锚点与 Web 临时门配色可确定性生成', () => {
  const geometry = buildPortalGeometry();
  assert.ok(geometry.vertexCount > 400);
  assert.ok(geometry.triangleCount > 700);
  assert.equal(geometry.positions.length, geometry.vertexCount * 3);
  assert.equal(geometry.normals.length, geometry.vertexCount * 3);
  assert.equal(geometry.indices.length, geometry.triangleCount * 3);
  assert.ok(geometry.positions.every(Number.isFinite));
  assert.ok(geometry.normals.every(Number.isFinite));
  assert.ok(geometry.indices.every((index) => index < geometry.vertexCount));

  const world = {
    portals: [
      {
        id: 'gate-zone-120',
        destinationZoneId: '120',
        destinationName: '北海之城',
        x: 1033,
        y: 12998,
        interactionRadius: 135,
        exactAnchor: true,
        anchorPortalId: 10101,
        webDerived: false,
        positionSource: 'legacy-portal-world-coordinate-projection',
        visualSource: 'web-replica-temporary-procedural-portal',
      },
      {
        id: 'gate-zone-121',
        destinationZoneId: '121',
        destinationName: '沉没神殿',
        x: 1156,
        y: 12860,
        interactionRadius: 135,
        exactAnchor: false,
        anchorPortalId: null,
        webDerived: true,
        positionSource: 'web-replica-temporary',
        visualSource: 'web-replica-temporary-procedural-portal',
      },
    ],
  };
  const data = resolvePortalRenderData(world);
  assert.equal(data.length, 2);
  assert.deepEqual(data[0].color, resolvePortalAccentColor(world.portals[0]));
  assert.deepEqual(data[0].color, [0.42, 0.92, 0.96]);
  assert.equal(data[0].anchorPortalId, 10101);
  assert.equal(data[0].exactAnchor, true);
  assert.equal(data[0].modelAssetId, 'es_portal');
  assert.equal(data[0].modelPath, '/api/portal-assets/meshes/es_portal.json');
  assert.equal(data[0].modelSelectionSource, 'web-replica-temporary');
  assert.equal(data[1].exactAnchor, false);
  assert.equal(data[1].webDerived, true);
  assert.equal(data[1].modelAssetId, 'ge_portal');
  assert.equal(data[1].positionSource, 'web-replica-temporary');
  assert.ok(data[1].color.some((channel, index) => (
    Math.abs(channel - data[0].color[index]) > 0.2
  )));
  assert.deepEqual(resolvePortalRenderData({}), []);
  assert.deepEqual(resolvePortalRenderData(null), []);
});

test('原版传送门模型 URL、选择、加载回退与临时放置矩阵可确定性解析', () => {
  assert.equal(
    portalModelUrl('es_portal'),
    '/api/portal-assets/meshes/es_portal.json',
  );
  assert.equal(
    portalModelUrl('GE_PORTAL', '/custom/portals'),
    '/custom/portals/ge_portal.json',
  );
  assert.equal(
    portalTextureUrl('es_portal_00.png'),
    '/api/portal-assets/textures/es_portal_00.png',
  );
  assert.throws(() => portalModelUrl('../portal'), /无效/);
  assert.throws(() => portalModelUrl('el_portal'), /无效/);
  assert.throws(() => portalTextureUrl('portal_1_00.png'), /无效/);
  assert.throws(() => portalTextureUrl('../es_portal_00.png'), /无效/);

  assert.equal(resolvePortalModelId({ exactAnchor: true }), 'es_portal');
  assert.equal(resolvePortalModelId({ exactAnchor: false }), 'ge_portal');
  assert.equal(
    resolvePortalModelId({ exactAnchor: false, modelAssetId: 'es_portal' }),
    'es_portal',
  );
  assert.deepEqual(
    resolvePortalModelRenderState({ exactAnchor: true }, null),
    { mode: 'fallback', modelId: 'es_portal', reason: 'model-not-requested' },
  );
  assert.deepEqual(
    resolvePortalModelRenderState({ exactAnchor: true }, { status: 'loading' }),
    { mode: 'fallback', modelId: 'es_portal', reason: 'model-loading' },
  );
  assert.deepEqual(
    resolvePortalModelRenderState(
      { exactAnchor: false },
      { status: 'error', error: { code: 'PORTAL_MODEL_NOT_FOUND' } },
    ),
    { mode: 'fallback', modelId: 'ge_portal', reason: 'PORTAL_MODEL_NOT_FOUND' },
  );
  assert.deepEqual(
    resolvePortalModelRenderState({ exactAnchor: false }, { status: 'ready' }),
    { mode: 'model', modelId: 'ge_portal', reason: null },
  );

  const bounds = {
    min: [-1200, -92.817, -102.857],
    max: [1200, 2288.541, 102.857],
    size: [2400, 2381.358, 205.714],
  };
  const portal = { x: 1033, y: 12998, exactAnchor: true };
  const placement = resolvePortalPlacement(portal, bounds, {
    scale: 0.067,
    yawRadians: 0,
    placementSource: 'web-replica-temporary',
  });
  assert.equal(placement.modelId, 'es_portal');
  assert.equal(placement.scale, 0.067);
  assert.equal(placement.yawRadians, 0);
  near(placement.groundOffset, 92.817);
  assert.equal(placement.source, 'web-replica-temporary');
  const built = buildPortalModelMatrix({
    portal,
    elevation: 17,
    bounds,
    runtimePlacement: placement,
  });
  assert.deepEqual(built.placement, placement);
  assert.equal(built.matrix.length, 16);
  near(built.matrix[12], 1033);
  near(built.matrix[13], 17 + 92.817 * 0.067);
  near(built.matrix[14], 12998);
  near(built.matrix[5], 0.067);

  const geDefaults = resolvePortalPlacement({ exactAnchor: false }, null, null);
  assert.equal(geDefaults.scale, 0.05);
  near(geDefaults.yawRadians, Math.PI / 2);
  assert.equal(geDefaults.groundOffset, 0);
});

test('真实姿态可直接填充模型调色板，缺失 worldMatrices 时显式失败', () => {
  const playerRaw = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'models',
      'p0001-hq.json',
    ),
    'utf8',
  ));
  const animationRaw = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'animations',
      'p0001.json',
    ),
    'utf8',
  ));
  const renderData = buildCharacterModelRenderData(
    decodeCharacterModelPackage(playerRaw),
  );
  const prepared = prepareSkeletalAnimation(
    animationRaw,
    renderData.assetId,
    { lodIndex: renderData.lodIndex },
  );
  const pose = buildSkeletalPose(prepared, 'idle', 0.5, {
    fallbackAction: null,
  });
  const subPrimitives = renderData.batches.flatMap((batch, batchIndex) => (
    batch.subPrimitives.map((sub, subIndex) => ({
      ...sub,
      skinned: true,
      paletteRow: batchIndex * 100 + subIndex,
    }))
  ));
  const width = Math.max(
    ...Array.from(prepared.primitives.values(), (primitive) => (
      primitive.bindMatrixCount * 4
    )),
  );
  const height = Math.max(...subPrimitives.map((sub) => sub.paletteRow)) + 1;
  const data = new Float32Array(width * height * 4);
  const populatedRows = fillActorPaletteData(
    data,
    prepared,
    pose,
    subPrimitives,
    width,
  );
  assert.equal(populatedRows, subPrimitives.length);

  for (const sub of subPrimitives) {
    const row = data.subarray(
      sub.paletteRow * width * 4,
      sub.paletteRow * width * 4 + prepared.primitives.get(sub.shapeBlockIndex).bindMatrixCount * 16,
    );
    assert.ok(row.some((value) => value !== 0));
    assert.ok(row.every(Number.isFinite));
  }
  assert.throws(
    () => fillActorPaletteData(new Float32Array(16), prepared, {}, subPrimitives, 4),
    /worldMatrices/,
  );
});

test('真实环境资产 URL、矩阵、预载筛选与纹理缓存键保持确定性隔离', () => {
  assert.equal(
    environmentModelUrl('Group-El-House01'),
    '/api/environment-assets/meshes/group-el-house01.json',
  );
  assert.equal(
    environmentTextureUrl('SpecialPng__Ge_Basket01_00.PNG'),
    '/api/environment-assets/textures/specialpng__ge_basket01_00.png',
  );
  assert.equal(
    environmentModelUrl('group-el-house01', '/custom/env'),
    '/custom/env/group-el-house01.json',
  );
  assert.throws(() => environmentModelUrl('../house'), /无效/);
  assert.throws(() => environmentTextureUrl('../house.png'), /无效/);

  const bounds = {
    min: [-10, 0, -20],
    max: [30, 40, 60],
    size: [40, 40, 80],
  };
  const record = {
    assetId: 'building-ge-tru-ston02',
    sourceZoneId: 101,
    x: 885.25,
    y: 12815.95,
    yawRadians: -0.725,
    scale: 0.81,
    flags: 4,
  };
  const placement = resolveEnvironmentPlacement(record, {
    bounds,
    recommendedScale: 0.05,
  });
  assert.equal(placement.assetId, 'building-ge-tru-ston02');
  near(placement.scale, 0.0405);
  near(placement.yawRadians, -0.725);
  assert.equal(placement.collisionApplied, false);
  assert.equal(placement.nonZeroFlagsPreserved, true);
  const { matrix } = buildEnvironmentModelMatrix(record, {
    elevation: 12.5,
    bounds,
    recommendedScale: 0.05,
  });
  assert.equal(matrix.length, 16);
  near(matrix[12], 885.25);
  near(matrix[13], 12.5);
  near(matrix[14], 12815.9501953125);
  near(matrix[5], 0.0405);

  const records = [
    {
      assetId: 'building-far',
      x: 2050,
      y: 11000,
      footprintRadiusWorld: 0,
    },
    {
      assetId: 'building-near',
      x: 1120,
      y: 11000,
      footprintRadiusWorld: 80,
    },
    {
      assetId: 'building-near',
      x: 1180,
      y: 11000,
      footprintRadiusWorld: 20,
    },
    {
      assetId: 'invalid/id',
      x: 1000,
      y: 11000,
      footprintRadiusWorld: 100,
    },
    {
      assetId: 'building-edge',
      x: 2500,
      y: 11000,
      footprintRadiusWorld: 100,
    },
  ];
  assert.deepEqual(
    selectEnvironmentPreloadEntries(records, {
      focus: [1000, 11000],
      distance: 1000,
      limit: 4,
    }),
    [
      { assetId: 'building-near', distance: 40, instanceCount: 2 },
    ],
  );
  assert.deepEqual(
    selectEnvironmentPreloadEntries(records, {
      focus: [1000, 11000],
      distance: 1500,
      limit: 4,
    }).map(({ assetId }) => assetId),
    ['building-near', 'building-far', 'building-edge'],
  );
  assert.deepEqual(
    selectEnvironmentPreloadEntries(records, {
      focus: [1000, 11000],
      distance: 1500,
      limit: 1,
    }).map(({ assetId }) => assetId),
    ['building-near'],
  );

  assert.deepEqual(
    resolveEnvironmentRenderState(record, null, 12),
    { mode: 'skip', assetId: 'building-ge-tru-ston02', reason: 'model-not-requested' },
  );
  assert.deepEqual(
    resolveEnvironmentRenderState(record, { status: 'loading' }, 12),
    { mode: 'skip', assetId: 'building-ge-tru-ston02', reason: 'model-loading' },
  );
  assert.deepEqual(
    resolveEnvironmentRenderState(record, { status: 'ready', gpu: { batches: [{}] } }, 12),
    { mode: 'model', assetId: 'building-ge-tru-ston02', reason: null },
  );

  const characterKey = textureAssetCacheKey({
    kind: 'character',
    fileName: 'shared.png',
  }, '/api/character-assets/textures/shared.png');
  const environmentKey = textureAssetCacheKey({
    kind: 'environment',
    fileName: 'shared.png',
  }, '/api/environment-assets/textures/shared.png');
  assert.notEqual(characterKey, environmentKey);
  assert.equal(
    characterKey,
    textureAssetCacheKey({
      kind: 'character',
      fileName: 'SHARED.PNG',
    }, '/api/character-assets/textures/shared.png'),
  );
});

test('真实建筑渲染接线覆盖预载、绘制、临时陈设让位、诊断与上下文恢复', () => {
  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const gameScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  for (const [label, pattern] of [
    ['环境网格下载回调', /fetchEnvironmentMesh/],
    ['环境贴图 URL 分支', /texture\.kind === 'environment'[\s\S]*?environmentTextureUrl/],
    ['环境模型请求', /function requestEnvironmentModel\(assetId\)/],
    ['环境模型包契约', /packageFormat !== ENVIRONMENT_MESH_PACKAGE_FORMAT/],
    ['环境模型预载', /function preloadEnvironmentAssets\(/],
    ['环境预载分批筛选', /selectEnvironmentPreloadEntries\(/],
    ['环境模型状态解析', /resolveEnvironmentRenderState\(\s*record,\s*modelRecord,\s*elevation,/],
    ['环境矩阵落位', /buildEnvironmentModelMatrix\(record, \{/],
    ['环境不透明绘制', /function drawEnvironment\(cameraEye, viewProjection\)/],
    ['环境透明绘制', /function drawEnvironmentBlendedPass\(/],
    ['植被预载', /function preloadVegetationAssets\(/],
    ['植被近场绘制', /function drawVegetation\(cameraEye, viewProjection\)/],
    ['植被透明绘制', /function drawVegetationBlendedPass\(/],
    ['材质色共享白纹理', /kind === 'material-color'[\s\S]*?materialWhiteTexture/],
    ['环境资源诊断', /function environmentAssetState\(\)/],
    ['环境状态进入角色诊断', /environmentModels: environmentState\.models,[\s\S]*?environment: environmentState\.render,/],
    ['环境模型缓存', /const environmentModelCache = new Map\(\)/],
    ['环境缓存释放', /environmentModelCache\.clear\(\)/],
    ['环境上下文恢复', /for \(const record of environmentModelCache\.values\(\)\) \{\s*if \(record\.status === 'ready'\)/],
    ['纹理复合缓存键', /textureAssetCacheKey\(texture, url\)/],
    ['临时陈设让位环境场景', /if \(hasRuntimeEnvironmentScene\(\)\) \{\s*return awaitLoads \? Promise\.resolve\(\[\]\) : null;/],
  ]) {
    assert.match(rendererScript, pattern, label);
  }
  assert.equal(
    (rendererScript.match(/preloadEnvironmentAssets\(\{ awaitLoads: true \}\)/g)
      ?? []).length,
    2,
    '真实地形与 fallback 地形进入路径都必须等待最近环境建筑预载',
  );
  assert.match(
    rendererScript,
    /drawTerrain\(frame\.eye, frame\.viewProjection\);\s*drawInteriorScene\(frame\.eye, frame\.viewProjection\);\s*drawEnvironment\(frame\.eye, frame\.viewProjection\);\s*drawVegetation\(frame\.eye, frame\.viewProjection\);\s*drawVillageProps\(frame\.eye, frame\.viewProjection\);/,
    '真实环境建筑与植被应在地形/室内之后、临时陈设之前绘制',
  );
  assert.match(
    rendererScript,
    /drawInteriorSceneBlendedPass\(frame\.eye, frame\.viewProjection\);\s*drawEnvironmentBlendedPass\(frame\.eye, frame\.viewProjection\);\s*drawVegetationBlendedPass\(frame\.eye, frame\.viewProjection\);\s*drawVillagePropBlendedPass\(frame\.eye, frame\.viewProjection\);/,
    '建筑与植被透明批次应在独立透明阶段混合',
  );
  assert.match(gameScript, /environmentModelBasePath: ENVIRONMENT_MODEL_BASE_PATH/);
  assert.match(gameScript, /environmentTextureBasePath: ENVIRONMENT_TEXTURE_BASE_PATH/);
  assert.match(
    gameScript,
    /const environmentModels = Object\.fromEntries\([\s\S]*?assets\.environmentModels/,
  );
  assert.match(
    gameScript,
    /environmentModels,[\s\S]*?environment: assets\.environment \?\? null,/,
  );
});
