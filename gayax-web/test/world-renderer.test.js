import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  mat4LookAt,
  mat4Multiply,
  mat4Perspective,
} from '../public/camera-math.js';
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
  createClientTransformMatrix,
} from '../src/environment-layout.js';
import {
  getEnvironmentAssetArchive,
} from '../src/environment-assets.js';
import {
  WORLDS,
} from '../src/worlds.js';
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
  canBatchStaticSceneEntry,
  cameraYawFromSpawnHeading,
  CHARACTER_ASSET_DRAW_DISTANCE,
  CHARACTER_ASSET_DRAW_DISTANCE_CLIENT_UNITS,
  CHARACTER_ASSET_PRELOAD_DISTANCE,
  CHARACTER_ASSET_PRELOAD_DISTANCE_CLIENT_UNITS,
  characterTextureDrawLayers,
  characterAnimationUrl,
  characterAssetPreloadDistance,
  characterAssetViewDistance,
  characterModelUrl,
  characterTextureUrl,
  countSceneModelDrawCalls,
  createDefaultCamera,
  createProxyHumanoidGeometry,
  DEFAULT_CAMERA,
  ENVIRONMENT_DRAW_DISTANCE,
  ENTRY_FRAMING_CLUSTER_RADIUS,
  ENTRY_FRAMING_MIN_CLUSTER_SCORE,
  ENTRY_FRAMING_RADIUS,
  ENTRY_FRAMING_STARTER_RESTORE_RADIUS,
  environmentModelUrl,
  ENVIRONMENT_PRELOAD_DISTANCE,
  environmentTextureUrl,
  fillActorPaletteData,
  INTERIOR_SCENE_SELF_HIDE_DISTANCE,
  INTERIOR_SCENE_SELF_HIDE_DISTANCE_CLIENT_UNITS,
  isWorldSphereInFrustum,
  orbitCameraAngles,
  PLAYER_DEFAULT_VISIBLE_GROUPS,
  pickProjectedActor,
  portalWorldBoundsContainsPoint,
  portalModelUrl,
  portalTextureUrl,
  patchCoordFromWorld,
  resolveActorColor,
  resolveActorDynamicColors,
  resolveActorFaceTexture,
  resolveActorFacing,
  resolveActorJumpMotion,
  resolveActorLocomotionAction,
  resolveActorModel,
  resolveActorVerticalPosition,
  resolveActorAppearanceTextures,
  resolveActorVisibleGroups,
  resolveClientBaseMapLayers,
  resolveEntryCameraFraming,
  resolveEnvironmentPlacement,
  resolveEnvironmentRenderState,
  resolvePortalAccentColor,
  resolvePortalModelId,
  resolvePortalModelRenderState,
  resolvePortalPlacement,
  resolvePortalRenderData,
  resolvePortalScreenFraction,
  resolvePortalWorldBounds,
  resolvePlayerModelId,
  resolvePrimitiveAlpha,
  resolveJumpActionState,
  requestMissingActorModels,
  requestMissingEnvironmentModels,
  SCATTER_DRAW_DISTANCE,
  SCATTER_MAX_INSTANCES,
  SCATTER_ON_DEMAND_LIMIT,
  SCATTER_PRELOAD_DISTANCE,
  SCATTER_PRELOAD_LIMIT,
  SCENE_FOG_DISTANCE,
  selectEnvironmentPreloadEntries,
  textureAssetCacheKey,
  terrainLayout,
  VEGETATION_GRASS_DRAW_DISTANCE,
  VEGETATION_PRELOAD_DISTANCE,
  VEGETATION_TREE_DRAW_DISTANCE,
  WORLD_CLIENT_UNIT_SCALE,
  WORLD_CLIENT_UNITS_PER_WORLD_UNIT,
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
  assert.equal(layout.vertexSpacingX, 5000 / 640);
  assert.equal(layout.vertexSpacingY, 5000 / 640);
  assert.equal(layout.patchWorldSizeX, 500);
  assert.equal(layout.patchWorldSizeY, 500);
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

test('现代区原版底图层转成 WebGL2 纹理数组 rect，Y-down 采样与资产白名单一致', () => {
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
  assert.match(
    source,
    /\(worldPosition\.x - rect\.x\) \/ rectWidth,\s*\(worldPosition\.y - rect\.y\) \/ rectHeight/,
  );
  assert.doesNotMatch(source, /\(rect\.w - worldPosition\.y\) \/ rectHeight/);
  assert.match(source, /vec2 zoneTileCoordinate = uv \* 640\.0;/);
  assert.match(source, /vec3\(uv, float\(lightingLayer\)\)/);
  assert.match(source, /vec3\(uv, float\(decalLayers\.x\)\)/);
  assert.match(source, /gl\.texImage3D\(/);
  assert.match(source, /gl\.texSubImage3D\(/);
  assert.match(source, /mix\(proceduralLit, baseMapLit, baseMask\)/);
  assert.match(source, /precision highp usampler2DArray;/);
  assert.match(source, /uniform usampler2DArray uDetailInfo0;/);
  assert.match(source, /uniform usampler2DArray uDetailInfo3;/);
  assert.match(source, /uniform usampler2DArray uDetailMask;/);
  assert.match(source, /uniform sampler2DArray uDetailTextures;/);
  assert.match(source, /uniform sampler2DArray uDecalTextures;/);
  assert.match(source, /uniform sampler2DArray uLightingTextures;/);
  assert.match(source, /uniform int uLightingLayerIndices\[12\]/);
  assert.match(source, /gl\.compressedTexImage3D\(/);
  assert.match(source, /gl\.uniform4iv\(/);
  assert.match(source, /layerColor \*= baseDetail/);
  assert.match(source, /clamp\(decal\.a, 0\.0, 1\.0\)/);
});

test('真实 lg 光照贴图按原版 clamp 线性采样并跳过 base detail', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    source,
    /if \(lightingLayer >= 0\) \{[\s\S]*?layerColor = texture\(\s*uLightingTextures,[\s\S]*?\)\.rgb/,
  );
  assert.match(
    source,
    /if \(lightingLayer >= 0\) \{[\s\S]*?\} else if \(info\.r > 0u\) \{[\s\S]*?layerColor \*= baseDetail/,
  );
  assert.match(
    source,
    /worldInput\?\.clientDetail\?\.lightingZoneIds/,
  );
  assert.match(
    source,
    /assets: state\.textureLayers\.lightingAssets,[\s\S]*?expectedFourCC: 'DXT1',[\s\S]*?wrap: gl\.CLAMP_TO_EDGE,[\s\S]*?minFilter: gl\.LINEAR,/,
  );
  assert.match(
    source,
    /\.\.\.state\.textureLayers\.lightingAssets/,
  );
  assert.match(source, /gl\.activeTexture\(gl\.TEXTURE6\)/);
  assert.match(source, /gl\.uniform1iv\(\s*resources\.terrainUniforms\.uLightingLayerIndices/);
  assert.match(source, /lightingAssetCount: lightingAssets\.length/);
  assert.match(source, /uploadedLightingLayerCount: state\.uploadedLightingLayerCount/);
  assert.match(source, /lightingTextureReady/);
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

test('角色渲染高度统一采用预测 rz 或权威绝对 z，不叠加地形高度', () => {
  assert.equal(resolveActorVerticalPosition({ rz: 5.5, z: 2 }), 5.5);
  assert.equal(resolveActorVerticalPosition({ rz: null, z: 2 }), 2);
  assert.equal(resolveActorVerticalPosition({ z: 0 }), 0);
  assert.equal(resolveActorVerticalPosition({}), null);
  assert.deepEqual(
    resolveActorJumpMotion({
      grounded: true,
      vz: 0,
      jumpSeq: 1,
      jumpPrediction: {
        grounded: false,
        vz: 9,
        pendingSeq: 2,
        confirmedSeq: 1,
      },
    }),
    { grounded: false, vz: 9, jumpSeq: 2 },
  );
  assert.deepEqual(
    resolveActorJumpMotion({ grounded: false, vz: -6, jumpSeq: 3 }),
    { grounded: false, vz: -6, jumpSeq: 3 },
  );
  assert.deepEqual(
    resolveActorJumpMotion({
      jumpPrediction: {
        grounded: false,
        vz: 9,
        pendingSeq: null,
        confirmedSeq: 7,
      },
    }),
    { grounded: false, vz: 9, jumpSeq: 7 },
  );
  assert.deepEqual(
    resolveActorJumpMotion({}),
    { grounded: true, vz: 0, jumpSeq: 0 },
  );
});

test('跳跃动作状态按 jump 时长切换到 jump_idle 并驱动统一 locomotion 选择', () => {
  assert.equal(resolveJumpActionState({
    grounded: false,
    verticalSpeed: 16,
  }), 'jump');
  assert.equal(resolveJumpActionState({
    grounded: false,
    verticalSpeed: 16,
    previousAction: 'jump',
    elapsedMs: 199,
    jumpDurationMs: 200,
  }), 'jump');
  assert.equal(resolveJumpActionState({
    grounded: false,
    verticalSpeed: 13,
    previousAction: 'jump',
    elapsedMs: 200,
    jumpDurationMs: 200,
  }), 'jump_idle');
  assert.equal(resolveJumpActionState({
    grounded: false,
    verticalSpeed: -4,
  }), 'jump_idle');
  assert.equal(resolveJumpActionState({ grounded: true }), null);
  assert.equal(resolveActorLocomotionAction({ grounded: true }), 'idle');
  assert.equal(
    resolveActorLocomotionAction({ grounded: true, dirX: 1, dirY: 0 }),
    'move',
  );
  assert.equal(
    resolveActorLocomotionAction({ grounded: false, vz: 16 }),
    'jump',
  );
  assert.equal(
    resolveActorLocomotionAction({
      jumpPrediction: { grounded: false, vz: -2 },
    }),
    'jump_idle',
  );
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
  assert.equal(WORLD_CLIENT_UNITS_PER_WORLD_UNIT, 20);
  assert.equal(WORLD_CLIENT_UNIT_SCALE, 0.05);
  assert.equal(DEFAULT_CAMERA.distance, 34);
  assert.equal(DEFAULT_CAMERA.heightOffset, 11.8);
  assert.equal(DEFAULT_CAMERA.pitch, 0.19948);
  near(DEFAULT_CAMERA.near, 0.15);
  assert.equal(DEFAULT_CAMERA.far, 1500);
  near(DEFAULT_CAMERA.fovY, (50.534 * Math.PI) / 180, 0.001);
  const rawClientCamera = createDefaultCamera(1);
  assert.equal(rawClientCamera.distance, 680);
  assert.equal(rawClientCamera.heightOffset, 236);
  assert.equal(rawClientCamera.near, 3);
  assert.equal(rawClientCamera.far, 30000);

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

  const farther = zoomCameraDistance(34, 100);
  const closer = zoomCameraDistance(34, -100);
  assert.ok(farther > 34);
  assert.ok(closer < 34);
  assert.equal(zoomCameraDistance(34, 10_000), 75);
  assert.equal(zoomCameraDistance(34, -10_000), 5);
});

test('世界相机把 heightOffset 作为注视高度，并固化为低俯角第三人称视角', () => {
  const focusHeight = DEFAULT_CAMERA.heightOffset;
  const eyeHeight =
    focusHeight + Math.sin(DEFAULT_CAMERA.pitch) * DEFAULT_CAMERA.distance;
  const horizontalDistance =
    Math.cos(DEFAULT_CAMERA.pitch) * DEFAULT_CAMERA.distance;
  const lookDownAngle = Math.atan2(
    eyeHeight - focusHeight,
    horizontalDistance,
  );
  near(focusHeight, 11.8);
  near(eyeHeight, 18.532, 0.01);
  near(lookDownAngle, DEFAULT_CAMERA.pitch);
  near((lookDownAngle * 180) / Math.PI, 11.429, 0.01);

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /const desiredTarget = \[[\s\S]*?elevation \+ camera\.heightOffset,[\s\S]*?selfLocation\.y,/,
  );
  assert.match(
    rendererScript,
    /const collision = resolveCameraOrbitCollision\(\{[\s\S]*?heightOffset: 0,/,
  );
  assert.match(
    rendererScript,
    /stepCameraFollow\(cameraFollowState, \{[\s\S]*?immediateAxes: selfAirborne \? \[1\] : \[\],/,
  );
});

test('新手村 CreateLocID heading 保留给角色，入口镜头独立朝向原版建筑簇与恢复点', () => {
  const headings = new Map([
    [44, -0.767944870877505],
    [248, 1.9547687622336491],
    [196, 2.8623399732707],
  ]);
  for (const [heading, expectedYaw] of headings) {
    const yaw = cameraYawFromSpawnHeading(heading);
    near(yaw, expectedYaw, 1e-12);
    const headingRadians = (heading * Math.PI) / 180;
    const expectedLook = [
      Math.sin(headingRadians),
      -Math.cos(headingRadians),
    ];
    const actualLook = [-Math.sin(yaw), -Math.cos(yaw)];
    near(actualLook[0], expectedLook[0], 1e-12);
    near(actualLook[1], expectedLook[1], 1e-12);
    near(
      resolveActorFacing({ dirX: 0, dirY: 0 }, yaw),
      yaw,
      1e-12,
    );
  }
  assert.equal(cameraYawFromSpawnHeading(null), 0);
  assert.equal(cameraYawFromSpawnHeading('invalid'), 0);

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /spawnFacingYaw = cameraYawFromSpawnHeading\([\s\S]*?world\?\.spawnHeading/,
  );
  assert.match(
    rendererScript,
    /item\.kind === 'self' \? spawnFacingYaw : 0/,
  );
  assert.match(
    rendererScript,
    /entryCameraFraming = resolveEntryCameraFraming\([\s\S]*?spawnFacingYaw,/,
  );
  assert.match(
    rendererScript,
    /camera = \{ \.\.\.sceneDefaultCamera, yaw: entryCameraFraming\.yaw \}/,
  );
  assert.match(
    rendererScript,
    /yaw: entryCameraFraming\?\.yaw \?\? spawnFacingYaw/,
  );

  const zone199 = WORLDS.get('199');
  const zone299 = WORLDS.get('299');
  const zone399 = WORLDS.get('399');
  assert.ok(zone199 && zone299 && zone399);
  const savedPoint = { x: 1360, y: 13038 };
  const framing = resolveEntryCameraFraming(
    zone199,
    savedPoint,
    cameraYawFromSpawnHeading(zone199.spawnHeading),
  );
  assert.equal(framing.source, 'environment-building-cluster');
  assert.equal(framing.fidelity, 'web-replica-temporary');
  assert.ok(framing.clusterRecordCount >= 3);
  assert.ok(framing.distance > 0 && framing.distance <= ENTRY_FRAMING_RADIUS);
  const targetDx = framing.target.x - savedPoint.x;
  const targetDy = framing.target.y - savedPoint.y;
  const targetLength = Math.hypot(targetDx, targetDy);
  const look = [-Math.sin(framing.yaw), -Math.cos(framing.yaw)];
  near(
    look[0] * (targetDx / targetLength) + look[1] * (targetDy / targetLength),
    1,
    1e-9,
  );
  assert.ok(look[0] < -0.8 && look[1] > 0.4, '恢复在村外东侧时应朝西北村落结构');
  near(
    framing.fallbackYaw,
    cameraYawFromSpawnHeading(zone199.spawnHeading),
    1e-12,
  );

  const restoredSpawn = resolveEntryCameraFraming(
    zone199,
    zone199.spawn,
    cameraYawFromSpawnHeading(zone199.spawnHeading),
  );
  assert.equal(restoredSpawn.source, 'environment-building-cluster');
  assert.ok(restoredSpawn.target.x < zone199.spawn.x);
  assert.ok(
    restoredSpawn.target.y > zone199.spawn.y + 150,
    '入口构图应指向可居住建筑群而不是岩石地貌簇',
  );

  const fallback299 = cameraYawFromSpawnHeading(zone299.spawnHeading);
  const exactSpawn299 = resolveEntryCameraFraming(
    zone299,
    zone299.spawn,
    fallback299,
  );
  assert.equal(exactSpawn299.source, 'environment-building-cluster');
  assert.equal(exactSpawn299.fidelity, 'web-replica-temporary');
  assert.ok(exactSpawn299.clusterRecordCount >= 3);
  assert.ok(exactSpawn299.target.x < zone299.spawn.x);
  assert.ok(exactSpawn299.target.y > zone299.spawn.y);
  near(exactSpawn299.fallbackYaw, fallback299, 1e-12);

  const fallback399 = cameraYawFromSpawnHeading(zone399.spawnHeading);
  const exactSpawn399 = resolveEntryCameraFraming(
    zone399,
    zone399.spawn,
    fallback399,
  );
  assert.equal(exactSpawn399.source, 'legacy-create-location-heading');
  assert.equal(exactSpawn399.fidelity, 'legacy-data');
  near(exactSpawn399.yaw, fallback399, 1e-12);

  const restored299 = resolveEntryCameraFraming(
    zone299,
    { x: zone299.spawn.x + 140, y: zone299.spawn.y + 120 },
    cameraYawFromSpawnHeading(zone299.spawnHeading),
  );
  assert.equal(restored299.source, 'starter-spawn-restore');
  assert.equal(restored299.fidelity, 'web-replica-temporary');
  assert.ok(restored299.distance > ENTRY_FRAMING_STARTER_RESTORE_RADIUS);
  assert.deepEqual(restored299.target, zone299.spawn);

  const fallback = resolveEntryCameraFraming(null, null, 0.5);
  assert.equal(fallback.source, 'legacy-create-location-heading');
  near(fallback.yaw, 0.5, 1e-12);
  assert.ok(ENTRY_FRAMING_CLUSTER_RADIUS > 0);
  assert.ok(ENTRY_FRAMING_MIN_CLUSTER_SCORE > 0);
});

test('近场资产使用覆盖出生区实例的世界视距，fog 与室内自遮挡保持单位一致', () => {
  assert.equal(ENVIRONMENT_PRELOAD_DISTANCE, 500);
  assert.equal(ENVIRONMENT_DRAW_DISTANCE, 650);
  assert.equal(VEGETATION_PRELOAD_DISTANCE, 500);
  assert.equal(VEGETATION_TREE_DRAW_DISTANCE, 650);
  assert.equal(VEGETATION_GRASS_DRAW_DISTANCE, 500);
  assert.equal(SCATTER_PRELOAD_DISTANCE, 500);
  assert.equal(SCATTER_DRAW_DISTANCE, 650);
  assert.equal(SCENE_FOG_DISTANCE, 2200);
  assert.equal(INTERIOR_SCENE_SELF_HIDE_DISTANCE_CLIENT_UNITS, 220);
  assert.equal(INTERIOR_SCENE_SELF_HIDE_DISTANCE, 11);

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /const sceneFogDistance = SCENE_FOG_DISTANCE;/,
  );
  assert.doesNotMatch(
    rendererScript,
    /SCENE_FOG_DISTANCE\s*\*\s*sceneClientUnitScale/,
  );
  assert.match(
    rendererScript,
    /distanceToEye\s*<\s*INTERIOR_SCENE_SELF_HIDE_DISTANCE_CLIENT_UNITS\s*\*\s*sceneClientUnitScale/,
  );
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

test('角色按世界视距与视锥裁剪，并按优先级去重触发缺失模型请求', () => {
  assert.equal(CHARACTER_ASSET_PRELOAD_DISTANCE_CLIENT_UNITS, 2000);
  assert.equal(CHARACTER_ASSET_PRELOAD_DISTANCE, 100);
  assert.equal(CHARACTER_ASSET_DRAW_DISTANCE_CLIENT_UNITS, 10000);
  assert.equal(CHARACTER_ASSET_DRAW_DISTANCE, 500);
  assert.equal(characterAssetPreloadDistance(), 100);
  assert.equal(characterAssetPreloadDistance(1), 2000);
  assert.equal(characterAssetPreloadDistance(0), 100);
  assert.equal(characterAssetViewDistance(), 500);
  assert.equal(characterAssetViewDistance(1), 10000);
  assert.equal(characterAssetViewDistance(0), 500);
  assert.equal(characterAssetViewDistance(0.05, 2000), 100);

  const viewProjection = mat4Multiply(
    mat4Perspective(Math.PI / 2, 16 / 9, 0.15, 1500),
    mat4LookAt([0, 10, 20], [0, 0, 0], [0, 1, 0]),
  );
  assert.equal(
    isWorldSphereInFrustum(viewProjection, [0, 5, 0], 2),
    true,
  );
  assert.equal(
    isWorldSphereInFrustum(viewProjection, [0, 5, 30], 2),
    false,
  );
  assert.equal(
    isWorldSphereInFrustum(viewProjection, [200, 5, 0], 2),
    false,
  );
  assert.equal(
    isWorldSphereInFrustum(viewProjection, [8.5, 5, 0], 2),
    true,
    '包围球与视锥边缘相交时不能被过早剔除',
  );
  assert.equal(
    isWorldSphereInFrustum(null, [0, 0, 0], 1),
    true,
    '缺少矩阵时保留保守路径',
  );

  const models = new Map();
  const requests = [];
  const items = [
    { kind: 'mob', actor: { model: 7 }, distance: 10 },
    { kind: 'mob', actor: { model: 7 }, distance: 5 },
    { kind: 'self', actor: { raceId: 4, genderId: 1 }, distance: 30 },
    { kind: 'player', actor: { raceId: 1, genderId: 1 }, distance: 2 },
    { kind: 'mob', actor: { model: 0 }, distance: 1 },
    { kind: 'mob', actor: { model: 1001 }, distance: 3 },
  ];
  const options = {
    hasModel: (id) => models.has(id),
    requestModel: (id) => {
      requests.push(id);
      models.set(id, { status: 'loading' });
    },
    limit: 10,
  };
  assert.deepEqual(
    requestMissingActorModels(items, options),
    ['p0010', 'p0001', 'm1001', 'p0007'],
  );
  assert.deepEqual(requests, ['p0010', 'p0001', 'm1001', 'p0007']);
  assert.deepEqual(requestMissingActorModels(items, options), []);
  assert.deepEqual(requests, ['p0010', 'p0001', 'm1001', 'p0007']);
  assert.deepEqual(
    requestMissingActorModels(
      [
        { kind: 'mob', actor: { model: 8 }, distance: 1 },
        { kind: 'self', actor: { raceId: 2, genderId: 1 }, distance: 20 },
      ],
      { requestModel: () => {}, limit: 1 },
    ),
    ['p0004'],
  );

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /const drawDistance = characterAssetViewDistance\(sceneClientUnitScale\);/,
  );
  assert.match(
    rendererScript,
    /distance = characterAssetPreloadDistance\(sceneClientUnitScale\)/,
  );
  assert.match(
    rendererScript,
    /!isMandatory && item\.distance > drawDistance[\s\S]*?!isWorldSphereInFrustum\(viewProjection, center, modelRadius\)/,
  );
  assert.match(
    rendererScript,
    /requestMissingActorModels\(drawCandidates, \{[\s\S]*?hasModel: \(id\) => characterModelCache\.has\(id\),[\s\S]*?requestModel: requestCharacterModel,/,
  );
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

test('角色运行时脸部贴图选择按模型与脸号映射，并对非法脸号回退默认脸', () => {
  const defaultMale = resolveActorFaceTexture(
    { raceId: 1, genderId: 1 },
    'self',
  );
  assert.equal(defaultMale.kind, 'face');
  assert.equal(defaultMale.model, 1);
  assert.equal(defaultMale.modelId, 'p0001');
  assert.equal(defaultMale.characterId, 'p0001');
  assert.equal(defaultMale.faceIndex, 0);
  assert.equal(defaultMale.textureId, 256);
  assert.equal(defaultMale.fileName, '0256.png');
  assert.equal(defaultMale.url, '/api/character-assets/faces/0256.png');
  assert.equal(
    defaultMale.source,
    'client-runtime-face-material-replacement',
  );

  const female = resolveActorFaceTexture(
    { raceId: 3, genderId: 2, faceIndex: 2 },
    'player',
  );
  assert.equal(female.modelId, 'p0008');
  assert.equal(female.textureId, 370);
  assert.equal(female.fileName, '0370.png');

  const specialMale = resolveActorFaceTexture(
    { raceId: 2, genderId: 1, faceStyle: 13 },
    'self',
  );
  assert.equal(specialMale.modelId, 'p0004');
  assert.equal(specialMale.faceIndex, 13);
  assert.equal(specialMale.textureId, 317);
  assert.equal(specialMale.fileName, '0317.png');

  const specialFemale = resolveActorFaceTexture(
    { raceId: 2, genderId: 2, appearance: { faceIndex: 15 } },
    'self',
  );
  assert.equal(specialFemale.modelId, 'p0005');
  assert.equal(specialFemale.textureId, 335);
  assert.equal(specialFemale.fileName, '0335.png');

  const invalidFallback = resolveActorFaceTexture(
    { raceId: 1, genderId: 1, faceIndex: 13 },
    'self',
  );
  assert.equal(invalidFallback.textureId, 256);
  assert.equal(invalidFallback.faceIndex, 0);

  const mobFace = resolveActorFaceTexture(
    { model: 4, faceIndex: 15 },
    'mob',
  );
  assert.equal(mobFace.modelId, 'p0004');
  assert.equal(mobFace.textureId, 319);
  assert.equal(
    resolveActorFaceTexture({ model: 1060, faceIndex: 0 }, 'mob'),
    null,
  );
  assert.equal(
    resolveActorFaceTexture({ raceId: 99, genderId: 1 }, 'player'),
    null,
  );
  assert.equal(
    resolveActorFaceTexture(
      { raceId: 7, genderId: 2, faceIndex: 2 },
      'self',
      '/custom/faces',
    ).url,
    '/custom/faces/0546.png',
  );

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /if \(sub\.isFaceMaterial && faceTexture\) \{[\s\S]*?effectiveBaseTexture = ensureCharacterTextureGpu\([\s\S]*?if \(!effectiveBaseTexture\) continue;/,
  );
  assert.match(
    rendererScript,
    /const appearanceRequest = requestActorAppearanceTextures\([\s\S]*?item\.kind/,
  );
  assert.match(rendererScript, /texture\.kind === 'face'/);
  assert.match(rendererScript, /faceTextureErrors: \{\}/);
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
  const dynamicSubPrimitives = dynamic.batches.flatMap(
    (batch) => batch.subPrimitives,
  );
  const headSub = dynamicSubPrimitives.find((sub) => sub.group === 'Head');
  const earsSub = dynamicSubPrimitives.find((sub) => sub.group === 'Ears');
  assert.equal(headSub.isFaceMaterial, true);
  assert.equal(headSub.sourceMaterialName, 'face');
  assert.equal(earsSub.isFaceMaterial, false);
  assert.equal(earsSub.sourceMaterialName, 'face');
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

test('原版传送门模型 URL、选择、加载回退与客户端单位归一化放置矩阵可确定性解析', () => {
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
  assert.equal(
    portalModelUrl('portal_1'),
    '/api/portal-assets/meshes/portal_1.json',
  );
  assert.equal(
    portalTextureUrl('portal_1_00.png'),
    '/api/portal-assets/textures/portal_1_00.png',
  );
  assert.throws(() => portalModelUrl('../portal'), /无效/);
  assert.throws(() => portalModelUrl('el_portal'), /无效/);
  assert.throws(() => portalTextureUrl('portal_1_01.png'), /无效/);
  assert.throws(() => portalTextureUrl('el_portal_00.png'), /无效/);
  assert.throws(() => portalTextureUrl('../es_portal_00.png'), /无效/);

  assert.equal(resolvePortalModelId({ exactAnchor: true }), 'es_portal');
  assert.equal(resolvePortalModelId({ exactAnchor: false }), 'ge_portal');
  assert.equal(
    resolvePortalModelId({ exactAnchor: false, modelAssetId: 'es_portal' }),
    'es_portal',
  );
  assert.equal(
    resolvePortalModelId({ exactAnchor: false, modelAssetId: 'portal_1' }),
    'portal_1',
  );
  assert.equal(
    resolvePortalModelId({ exactAnchor: true, modelAssetId: 'el_portal' }),
    null,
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
  assert.deepEqual(
    resolvePortalModelRenderState(
      { modelAssetId: 'portal_1' },
      { status: 'ready' },
    ),
    {
      mode: 'blocked',
      modelId: 'portal_1',
      reason: 'PORTAL_1_RUNTIME_BLOCKED_METADATA_ONLY',
    },
  );
  assert.deepEqual(
    resolvePortalModelRenderState(
      { modelAssetId: 'portal_1' },
      {
        status: 'error',
        error: { code: 'PORTAL_1_FORGED_RENDERABLE_REJECTED' },
      },
    ),
    {
      mode: 'blocked',
      modelId: 'portal_1',
      reason: 'PORTAL_1_FORGED_RENDERABLE_REJECTED',
    },
  );
  const portal1RenderData = resolvePortalRenderData({
    portals: [{
      id: 'gate-zone-299',
      destinationZoneId: '299',
      x: 1,
      y: 2,
      modelAssetId: 'portal_1',
      proceduralFallbackVisualSource: null,
      visible: true,
      visibleInWorld: true,
    }],
  });
  assert.equal(portal1RenderData.length, 1);
  assert.equal(portal1RenderData[0].modelAssetId, 'portal_1');
  assert.equal(
    portal1RenderData[0].modelPath,
    '/api/portal-assets/meshes/portal_1.json',
  );
  assert.equal(portal1RenderData[0].proceduralFallbackVisualSource, null);
  assert.equal(portal1RenderData[0].fallbackModelId, null);
  assert.equal(
    portal1RenderData[0].animationStatus,
    'metadata-only-runtime-blocked',
  );
  assert.equal(
    portal1RenderData[0].runtimeVisibilityStatus,
    'open-runtime-unobserved',
  );

  const bounds = {
    min: [-1200, -92.817, -102.857],
    max: [1200, 2288.541, 102.857],
    size: [2400, 2381.358, 205.714],
  };
  const portal = { x: 1033, y: 12998, exactAnchor: true };
  const runtimePlacement = {
    scale: 0.067,
    yawRadians: 0,
    placementSource: 'web-replica-temporary',
  };
  const rawClientPlacement = resolvePortalPlacement(
    portal,
    bounds,
    runtimePlacement,
    1,
  );
  assert.equal(rawClientPlacement.modelId, 'es_portal');
  assert.equal(rawClientPlacement.sourceScale, 0.067);
  assert.equal(rawClientPlacement.clientUnitScale, 1);
  assert.equal(rawClientPlacement.scale, 0.067);

  const placement = resolvePortalPlacement(
    portal,
    bounds,
    runtimePlacement,
  );
  assert.equal(placement.modelId, 'es_portal');
  near(placement.sourceScale, 0.067);
  assert.equal(placement.clientUnitScale, WORLD_CLIENT_UNIT_SCALE);
  near(placement.scale, 0.067 * WORLD_CLIENT_UNIT_SCALE, 1e-12);
  assert.equal(placement.yawRadians, 0);
  near(placement.groundOffset, 92.817);
  assert.equal(placement.source, 'web-replica-temporary');
  const built = buildPortalModelMatrix({
    portal,
    elevation: 17,
    bounds,
    runtimePlacement,
  });
  assert.deepEqual(built.placement, placement);
  assert.equal(built.matrix.length, 16);
  near(built.matrix[12], 1033);
  near(built.matrix[13], 17 + 92.817 * 0.00335, 1e-4);
  near(built.matrix[14], 12998);
  near(built.matrix[5], 0.00335, 1e-7);

  const rawClientBuilt = buildPortalModelMatrix({
    portal,
    elevation: 17,
    bounds,
    runtimePlacement,
    clientUnitScale: 1,
  });
  near(rawClientBuilt.matrix[5], 0.067);
  near(rawClientBuilt.matrix[13], 17 + 92.817 * 0.067, 1e-4);

  const reusedBuilt = buildPortalModelMatrix({
    portal,
    elevation: 17,
    bounds,
    runtimePlacement: placement,
  });
  assert.deepEqual(reusedBuilt.placement, placement);
  near(reusedBuilt.matrix[5], 0.00335, 1e-7);

  const worldBounds = resolvePortalWorldBounds(
    portal,
    17,
    bounds,
    placement,
  );
  assert.deepEqual(worldBounds.center, [1033, 17 + 1190.679 * 0.00335, 12998]);
  near(worldBounds.min[1], 17);
  near(worldBounds.max[1], 17 + 2381.358 * 0.00335, 0.01);
  near(worldBounds.size[0], 2401.831 * 0.00335, 0.01);
  near(worldBounds.size[2], 205.714 * 0.00335, 0.001);
  assert.equal(
    portalWorldBoundsContainsPoint(worldBounds, [1033, 20, 12998]),
    true,
  );
  assert.equal(
    portalWorldBoundsContainsPoint(worldBounds, [1014.85, 18.54, 13059.57]),
    false,
  );

  const cameraEye = [1014.85, 18.54, 13059.57];
  const normalizedScreen = resolvePortalScreenFraction(
    worldBounds,
    cameraEye,
    1.3962634015954636,
    0.881984960780334,
  );
  assert.ok(normalizedScreen.maxFraction > 0);
  assert.ok(normalizedScreen.maxFraction < 0.2);

  const oversizedBounds = resolvePortalWorldBounds(
    portal,
    17,
    bounds,
    rawClientPlacement,
  );
  const oversizedScreen = resolvePortalScreenFraction(
    oversizedBounds,
    cameraEye,
    1.3962634015954636,
    0.881984960780334,
  );
  assert.ok(
    oversizedScreen.maxFraction > 1,
    '漏乘客户端单位归一化时，近景门会超过视口高度',
  );

  const geDefaults = resolvePortalPlacement({ exactAnchor: false }, null, null);
  assert.equal(geDefaults.sourceScale, 0.05);
  assert.equal(geDefaults.clientUnitScale, WORLD_CLIENT_UNIT_SCALE);
  near(geDefaults.scale, 0.0025);
  near(geDefaults.yawRadians, Math.PI / 2);
  assert.equal(geDefaults.groundOffset, 0);

  const geRawClient = resolvePortalPlacement(
    { exactAnchor: false },
    null,
    null,
    1,
  );
  near(geRawClient.scale, 0.05);

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /buildPortalModelMatrix\(\{[\s\S]*?clientUnitScale: sceneClientUnitScale,/,
  );
  assert.match(
    rendererScript,
    /const model = buildActorModelMatrix\(\{[\s\S]*?scale: sceneClientUnitScale,/,
  );
  assert.match(
    rendererScript,
    /assertPortal1MetadataOnlyPackage\(rawPackage\)/,
  );
  assert.match(
    rendererScript,
    /RF_W064_PORTAL1_FORGED_RENDERABLE_REASON/,
  );
  assert.match(
    rendererScript,
    /renderState\.mode === 'blocked'[\s\S]*?stats\.blocked \+= 1[\s\S]*?continue;/,
  );
  assert.match(
    rendererScript,
    /fallbackPortals\.push\(portal\)/,
  );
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
  assert.equal(placement.rotationAuthoritative, true);
  assert.equal(placement.flagsLowByte, 4);
  assert.equal(placement.quarterTurns, 0);
  assert.equal(placement.rotationAxis, 'client-x');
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
    resolveEnvironmentRenderState(
      record,
      { status: 'ready', gpu: { batches: [{}] }, gpuReady: true },
      12,
    ),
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

test('TOB flags 旋转与 transformB 缩放保持原客户端矩阵反射等价', () => {
  const baseScale = 0.05;
  const bounds = {
    min: [-10, -3, -20],
    max: [30, 40, 60],
  };
  const elevation = 12.5;
  const yawRadians = -1.1375;
  const x = 885.25;
  const y = 12815.95;
  for (const flags of [
    0,
    1,
    2,
    3,
    4,
    0x00ff,
    0x8000,
    0x8001,
    0x8002,
    0x8003,
    0x80ff,
  ]) {
    const { placement, matrix } = buildEnvironmentModelMatrix({
      x,
      y,
      yawRadians,
      scale: 2.5,
      flags,
      raw: { transformB: 2.5 },
    }, {
      elevation,
      bounds,
      recommendedScale: baseScale,
    });
    assert.equal(placement.flags, flags);
    assert.equal(placement.flagsLowByte, flags & 0xff);
    assert.equal(placement.flagsHighBitSet, (flags & 0x8000) !== 0);
    assert.equal(placement.quarterTurns, (flags & 0xff) % 4);
    assert.equal(
      placement.rotationAxis,
      flags === 0
        ? null
        : (flags & 0x8000) !== 0
          ? 'client-y'
          : 'client-x',
    );
    assert.equal(placement.rotationAuthoritative, true);
    const client = createClientTransformMatrix({
      x,
      y,
      z: elevation,
      yaw: yawRadians,
      scale: placement.scale,
      flags,
    });
    const expected = [
      client[0], client[8], client[4], 0,
      client[2], client[10], client[6], 0,
      client[1], client[9], client[5], 0,
      client[3], client[11], client[7], 1,
    ];
    expected.forEach((value, index) => (
      near(matrix[index], value, index >= 12 ? 1e-3 : 1e-6)
    ));
    assert.equal(placement.groundOffset, 0);
    assert.equal(placement.terrainAnchored, false);
    assert.equal(placement.elevationAuthoritative, true);
    near(matrix[13], elevation, 1e-4);

    const anchored = buildEnvironmentModelMatrix({
      x,
      y,
      yawRadians,
      scale: 2.5,
      flags,
      raw: { transformB: 2.5 },
    }, {
      elevation,
      bounds,
      recommendedScale: baseScale,
      anchorToTerrain: true,
    });
    assert.equal(anchored.placement.terrainAnchored, true);
    assert.equal(anchored.placement.elevationAuthoritative, false);
    let anchoredMinimumWorldY = Number.POSITIVE_INFINITY;
    for (let corner = 0; corner < 8; corner += 1) {
      const localX = corner & 1 ? bounds.max[0] : bounds.min[0];
      const localY = corner & 2 ? bounds.max[1] : bounds.min[1];
      const localZ = corner & 4 ? bounds.max[2] : bounds.min[2];
      const worldY =
        anchored.matrix[1] * localX
        + anchored.matrix[5] * localY
        + anchored.matrix[9] * localZ
        + anchored.matrix[13];
      anchoredMinimumWorldY = Math.min(anchoredMinimumWorldY, worldY);
    }
    near(anchoredMinimumWorldY, elevation, 1e-4);
    const expectedGroundOffsets = new Map([
      [0, -bounds.min[1]],
      [1, bounds.max[2]],
      [2, bounds.max[1]],
      [3, -bounds.min[2]],
      [0x8001, -bounds.min[0]],
    ]);
    if (expectedGroundOffsets.has(flags)) {
      near(
        anchored.placement.groundOffset,
        expectedGroundOffsets.get(flags),
        1e-6,
      );
    }
  }

  const zeroFlagsMatrix = buildEnvironmentModelMatrix({
    x: 3,
    y: 4,
    yawRadians: 0.75,
    scale: 2,
    flags: 0,
  }, {
    elevation: 5,
    bounds: null,
    recommendedScale: 1,
  }).matrix;
  const yawCosine = Math.cos(0.75) * 2;
  const yawSine = Math.sin(0.75) * 2;
  assert.deepEqual(
    Array.from(zeroFlagsMatrix),
    Array.from(new Float32Array([
      yawCosine, 0, -yawSine, 0,
      0, 2, 0, 0,
      yawSine, 0, yawCosine, 0,
      3, 5, 4, 1,
    ])),
  );

  for (const rawScale of [0, -0, -2.5, 2.5, Number.NaN, Infinity]) {
    const expectedScale = Number.isFinite(rawScale) && rawScale !== 0
      ? Math.abs(rawScale)
      : 1;
    for (const scaleRecord of [
      { raw: { transformB: rawScale } },
      { scale: rawScale },
      { derivedTransform: { scale: rawScale } },
    ]) {
      const { placement, matrix } = buildEnvironmentModelMatrix({
        assetId: 'building-ge-tru-ston02',
        x: 1,
        y: 2,
        yawRadians: 0,
        flags: 0,
        ...scaleRecord,
      }, {
        elevation: 0,
        bounds: null,
        recommendedScale: 0.05,
      });
      near(placement.sourceScale, expectedScale);
      near(placement.scale, expectedScale * 0.05);
      near(matrix[0], expectedScale * 0.05);
      near(matrix[5], expectedScale * 0.05);
      near(matrix[10], expectedScale * 0.05);
    }
  }

  const environmentAssets = new Map(
    getEnvironmentAssetArchive().assets.map((asset) => [asset.id, asset]),
  );
  let rotatedInstanceCount = 0;
  for (const world of WORLDS.values()) {
    for (const [layer, scene] of [
      ['environment', world.environmentScene],
      ['scatter', world.scatterScene],
    ]) {
      for (const instance of scene?.records ?? []) {
        if (!instance.flags) continue;
        const asset = environmentAssets.get(instance.assetId);
        assert.ok(asset, `${instance.assetId} 应有真实环境模型包围盒`);
        const anchorToTerrain = layer === 'scatter';
        const recordElevation = Number(
          instance.elevationWorld ?? instance.coordinate?.elevationWorld,
        );
        const elevation = anchorToTerrain
          ? 0
          : Number.isFinite(recordElevation)
            ? recordElevation
            : 0;
        const { placement, matrix } = buildEnvironmentModelMatrix(instance, {
          elevation,
          bounds: asset.bounds,
          recommendedScale: asset.recommendedScale,
          anchorToTerrain,
        });
        if (anchorToTerrain) {
          let minimumWorldY = Number.POSITIVE_INFINITY;
          for (let corner = 0; corner < 8; corner += 1) {
            const localX = corner & 1 ? asset.bounds.max[0] : asset.bounds.min[0];
            const localY = corner & 2 ? asset.bounds.max[1] : asset.bounds.min[1];
            const localZ = corner & 4 ? asset.bounds.max[2] : asset.bounds.min[2];
            minimumWorldY = Math.min(
              minimumWorldY,
              matrix[1] * localX
                + matrix[5] * localY
                + matrix[9] * localZ
                + matrix[13],
            );
          }
          near(minimumWorldY, 0, 1e-3);
          assert.equal(placement.terrainAnchored, true);
          assert.equal(placement.elevationAuthoritative, false);
        } else {
          near(matrix[13], elevation, 1e-3);
          assert.equal(placement.groundOffset, 0);
          assert.equal(placement.terrainAnchored, false);
          assert.equal(placement.elevationAuthoritative, true);
        }
        rotatedInstanceCount += 1;
      }
    }
  }
  assert.equal(rotatedInstanceCount, 133);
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
  const opaqueDrawOrder = [
    ...rendererScript.matchAll(
      /measure\('(terrain|interior|environment|vegetation|scatter|props)', \(\) => draw(?:Terrain|InteriorScene|Environment|Vegetation|Scatter|VillageProps)\(/g,
    ),
  ].map((match) => match[1]);
  assert.deepEqual(
    opaqueDrawOrder,
    ['terrain', 'interior', 'environment', 'vegetation', 'scatter', 'props'],
    '真实环境建筑、植被与散布物应在地形/室内之后、临时陈设之前绘制',
  );
  const blendedDrawOrder = [
    ...rendererScript.matchAll(
      /measure\('(interiorBlended|environmentBlended|vegetationBlended|scatterBlended|propsBlended)', \(\) => draw(?:InteriorScene|Environment|Vegetation|Scatter|VillageProp)BlendedPass\(/g,
    ),
  ].map((match) => match[1]);
  assert.deepEqual(
    blendedDrawOrder,
    [
      'interiorBlended',
      'environmentBlended',
      'vegetationBlended',
      'scatterBlended',
      'propsBlended',
    ],
    '建筑、植被与散布物透明批次应在独立透明阶段混合',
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

test('真实散布物按需请求过滤失败模型，并接入独立预载、距离裁剪、预算与诊断', () => {
  assert.ok(SCATTER_PRELOAD_DISTANCE > 90);
  assert.ok(SCATTER_DRAW_DISTANCE >= SCATTER_PRELOAD_DISTANCE);
  assert.ok(SCATTER_MAX_INSTANCES >= 480);
  assert.ok(SCATTER_PRELOAD_LIMIT >= 24);
  assert.ok(SCATTER_ON_DEMAND_LIMIT >= 1);

  const models = new Map([['object-loaded', { status: 'loading' }]]);
  const requested = [];
  const candidates = [
    { assetId: 'object-far', distance: 200 },
    { assetId: 'object-near', distance: 40 },
    { assetId: 'object-near', distance: 12 },
    { assetId: 'object-failed', distance: 1 },
    { assetId: 'object-loaded', distance: 2 },
    { assetId: 'invalid/id', distance: 0 },
  ];
  const options = {
    hasModel: (assetId) => models.has(assetId),
    failedAssetIds: new Set(['object-failed']),
    requestModel: (assetId) => {
      requested.push(assetId);
      models.set(assetId, { status: 'loading' });
    },
    limit: 2,
  };
  assert.deepEqual(
    requestMissingEnvironmentModels(candidates, options),
    ['object-near', 'object-far'],
  );
  assert.deepEqual(requested, ['object-near', 'object-far']);
  assert.deepEqual(requestMissingEnvironmentModels(candidates, options), []);
  assert.deepEqual(
    requestMissingEnvironmentModels(
      [
        { assetId: 'object-z', distance: 5 },
        { assetId: 'object-a', distance: 5 },
      ],
      { requestModel: () => {}, limit: 1 },
    ),
    ['object-a'],
  );

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const gameScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  for (const [label, pattern] of [
    ['散布物预载', /function preloadScatterAssets\(/],
    ['散布物独立预载距离', /distance = SCATTER_PRELOAD_DISTANCE/],
    ['散布物失败模型过滤', /runtimeScatterFailedAssetIds\(\)[\s\S]*?scatterRecords\.filter/],
    ['散布物不透明绘制', /function drawScatter\(cameraEye, viewProjection\)/],
    ['散布物透明绘制', /function drawScatterBlendedPass\(/],
    ['散布物距离裁剪', /drawDistanceFor: \(\) => SCATTER_DRAW_DISTANCE,[\s\S]*?maxOnDemandRequests: SCATTER_ON_DEMAND_LIMIT/],
    ['散布物独立预算', /maxInstances: SCATTER_MAX_INSTANCES/],
    ['散布物按需请求', /maxOnDemandRequests: SCATTER_ON_DEMAND_LIMIT/],
    ['散布物失败原因统计', /skipReasons\['expected-model-failure'\]/],
    ['散布物帧维护预载', /name: 'scatter',[\s\S]*?run: \(\) => preloadScatterAssets\(\{[\s\S]*?SCATTER_PRELOAD_MAINTENANCE_LIMIT/],
    ['散布物状态诊断', /function scatterAssetState\(\)/],
    ['散布物状态进入角色诊断', /scatterModels: scatterState\.models,[\s\S]*?scatter: scatterState\.render,/],
    ['散布物声明旋转权威', /rotationAuthoritative: true/],
    ['散布物保留未决 flags', /nonzeroFlagRecordCount:/],
    ['散布物独立诊断接口', /getScatterAssetState: scatterAssetState/],
    ['散布物复用环境模型缓存', /function preloadScatterAssets[\s\S]*?requestEnvironmentModel\(assetId\)/],
    ['散布物上下文丢失清理透明批次', /pendingVegetationBlendedEntries = \[\];\s*pendingScatterBlendedEntries = \[\];/],
  ]) {
    assert.match(rendererScript, pattern, label);
  }
  assert.equal(
    (rendererScript.match(/preloadScatterAssets\(\{ awaitLoads: true \}\)/g)
      ?? []).length,
    2,
    '真实地形与 fallback 地形进入路径都必须等待散布物预载',
  );
  assert.match(
    gameScript,
    /const scatterModels = Object\.fromEntries\([\s\S]*?assets\.scatterModels/,
  );
  assert.match(
    gameScript,
    /scatterModels,[\s\S]*?scatter: assets\.scatter \?\? null,/,
  );
});

test('静态环境整批绘制仅统计 batch，角色覆盖与动画路径仍按子网格统计', () => {
  const batches = [
    {
      indexCount: 90,
      subPrimitives: [{ indexCount: 30 }, { indexCount: 60 }],
    },
    {
      indexCount: 150,
      subPrimitives: [
        { indexCount: 50 },
        { indexCount: 50 },
        { indexCount: 50 },
      ],
    },
  ];
  const staticEntry = {
    staticBatchDraw: true,
    gpu: { batches },
    visibleGroups: null,
    appearanceTextures: null,
    appearanceColors: null,
    paletteTexture: null,
  };
  assert.equal(canBatchStaticSceneEntry(staticEntry), true);
  assert.equal(countSceneModelDrawCalls([staticEntry]), 2);

  for (const override of [
    { staticBatchDraw: false },
    { visibleGroups: new Set(['Body']) },
    { appearanceTextures: new Map() },
    { appearanceColors: new Map() },
    { paletteTexture: {} },
    { runtimeAnimationIndex: {} },
  ]) {
    const entry = { ...staticEntry, ...override };
    assert.equal(canBatchStaticSceneEntry(entry), false);
    assert.equal(countSceneModelDrawCalls([entry]), 5);
  }

  assert.equal(countSceneModelDrawCalls([, { gpu: {} }]), 0);

  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /candidates\.push\(\{[\s\S]*?staticBatchDraw: true,[\s\S]*?distanceToEye,/,
  );
  assert.match(
    rendererScript,
    /const staticBatchDraw = canBatchStaticSceneEntry\(entry\);/,
  );
  assert.match(
    rendererScript,
    /if \(staticBatchDraw\) \{[\s\S]*?drawState\.skinned !== 0[\s\S]*?gl\.uniform1f\(uniforms\.uSkinned, 0\);[\s\S]*?batch\.materialOnly[\s\S]*?gl\.drawElements\(\s*gl\.TRIANGLES,\s*batch\.indexCount,\s*gl\.UNSIGNED_SHORT,\s*0,\s*\);\s*drawCalls \+= 1;\s*continue;/,
  );
});

test('角色模型运行时控制器计数贯穿绘制统计与客户端装备诊断', () => {
  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const gameScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  const runtimeStats = [
    'runtimePrimitiveEvaluations',
    'runtimeBillboardEvaluations',
    'runtimePathEvaluations',
    'runtimeUvEvaluations',
    'runtimeAlphaEvaluations',
  ];
  const equipmentDiagnostics = [
    'runtimeAnimationReady',
    'runtimeBillboardNodes',
    'runtimePathControllers',
    'runtimeUvControllers',
    'runtimeAlphaControllers',
  ];

  for (const field of runtimeStats) {
    assert.match(
      rendererScript,
      new RegExp(`${field}: 0,`),
      `缺少角色统计初值 ${field}`,
    );
    assert.match(
      rendererScript,
      new RegExp(`stats\\.${field} \\+=\\s*mainPassStats\\.${field}`),
      `主绘制阶段未累计 ${field}`,
    );
    assert.match(
      rendererScript,
      new RegExp(`stats\\.${field} \\+=\\s*blendedPassStats\\.${field}`),
      `透明绘制阶段未累计 ${field}`,
    );
  }
  assert.match(
    rendererScript,
    /if \(runtimeResult\) \{\s*runtimePrimitiveEvaluations \+= 1;[\s\S]*?runtimePathEvaluations \+= runtimeResult\.pathResults\?\.length \?\? 0;[\s\S]*?if \(runtimeResult\.uvResult\) runtimeUvEvaluations \+= 1;[\s\S]*?if \(runtimeResult\.alphaResult\) runtimeAlphaEvaluations \+= 1;/,
  );
  assert.match(
    rendererScript,
    /hasGpu: Boolean\(record\.gpu\),\s*runtimeAnimationReady: Boolean\(record\.runtimeAnimationIndex\),\s*runtimeBillboardNodes: record\.runtimeAnimationIndex\?\.billboards\?\.size \?\? 0,\s*runtimePathControllers:[\s\S]*?runtimeUvControllers:[\s\S]*?runtimeAlphaControllers:/,
  );

  for (const field of equipmentDiagnostics) {
    assert.match(
      gameScript,
      new RegExp(`${field}: entry\\.${field},`),
      `客户端数据集未映射 ${field}`,
    );
  }
});
