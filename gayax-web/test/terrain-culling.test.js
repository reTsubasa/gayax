import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildTerrainPatchBoundingSphere,
  buildTerrainPatchBounds,
  cullTerrainPatch,
  cullTerrainPatches,
  isTerrainPatchBoundsInFrustumPlanes,
  isTerrainPatchSphereInFrustumPlanes,
  TERRAIN_FRUSTUM_COEFFICIENT_COUNT,
  TERRAIN_FRUSTUM_PLANE_COUNT,
  TERRAIN_FRUSTUM_PLANE_NAMES,
} from '../public/terrain-culling.js';
import { buildWorldFrustumPlanes } from '../public/world-renderer.js';
import {
  mat4LookAt,
  mat4Multiply,
  mat4Perspective,
} from '../public/camera-math.js';

function near(actual, expected, epsilon = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

function boxPlanes({
  minX = 0,
  maxX = 10,
  minY = 0,
  maxY = 20,
  minZ = 0,
  maxZ = 30,
} = {}) {
  return new Float64Array([
    1, 0, 0, -minX,
    -1, 0, 0, maxX,
    0, 1, 0, -minY,
    0, -1, 0, maxY,
    0, 0, 1, -minZ,
    0, 0, -1, maxZ,
  ]);
}

function singlePlane(a, b, c, d) {
  const planes = new Float64Array(TERRAIN_FRUSTUM_COEFFICIENT_COUNT);
  planes[0] = a;
  planes[1] = b;
  planes[2] = c;
  planes[3] = d;
  return planes;
}

test('地形 patch 构建负坐标 AABB 与包围球并校验字段', () => {
  assert.equal(TERRAIN_FRUSTUM_PLANE_COUNT, 6);
  assert.equal(TERRAIN_FRUSTUM_COEFFICIENT_COUNT, 24);
  assert.deepEqual(TERRAIN_FRUSTUM_PLANE_NAMES, [
    'left',
    'right',
    'bottom',
    'top',
    'near',
    'far',
  ]);

  const patch = {
    tileX: 2,
    tileY: 3,
    originX: -1280,
    originZ: -640,
    sizeX: 640,
    sizeZ: 320,
    minElevation: -12,
    maxElevation: 88,
  };
  const bounds = buildTerrainPatchBounds(patch);
  assert.deepEqual(bounds.min, [-1280, -12, -640]);
  assert.deepEqual(bounds.max, [-640, 88, -320]);
  assert.deepEqual(bounds.center, [-960, 38, -480]);
  assert.deepEqual(bounds.size, [640, 100, 320]);
  assert.deepEqual(bounds.halfExtents, [320, 50, 160]);
  assert.equal(bounds.minX, -1280);
  assert.equal(bounds.minY, -12);
  assert.equal(bounds.minZ, -640);
  assert.equal(bounds.maxX, -640);
  assert.equal(bounds.maxY, 88);
  assert.equal(bounds.maxZ, -320);
  assert.equal(bounds.centerX, -960);
  assert.equal(bounds.centerY, 38);
  assert.equal(bounds.centerZ, -480);
  assert.equal(bounds.tileX, 2);
  assert.equal(bounds.tileY, 3);

  const sphere = buildTerrainPatchBoundingSphere(patch);
  assert.deepEqual(sphere.center, [-960, 38, -480]);
  near(sphere.radius, Math.sqrt(320 ** 2 + 50 ** 2 + 160 ** 2));
  assert.deepEqual(
    buildTerrainPatchBoundingSphere(bounds),
    sphere,
  );
  assert.deepEqual(
    buildTerrainPatchBounds({
      x: -1280,
      z: -640,
      width: 640,
      depth: 320,
      minY: -12,
      maxY: 88,
    }).min,
    bounds.min,
  );
  assert.deepEqual(
    buildTerrainPatchBounds({
      minX: -1280,
      maxX: -640,
      minZ: -640,
      maxZ: -320,
      elevationMin: -12,
      elevationMax: 88,
    }).max,
    bounds.max,
  );

  assert.equal(buildTerrainPatchBounds({
    originX: Number.NaN,
    originZ: 0,
    sizeX: 10,
    sizeZ: 10,
    minElevation: 0,
    maxElevation: 1,
  }), null);
  assert.equal(buildTerrainPatchBounds({
    x: 0,
    z: 0,
    width: -1,
    depth: 10,
    minY: 0,
    maxY: 1,
  }), null);
  assert.equal(buildTerrainPatchBounds({
    x: 0,
    z: 0,
    width: 10,
    depth: 10,
    minY: 2,
    maxY: 1,
  }), null);
  assert.equal(buildTerrainPatchBoundingSphere({
    min: [0, 0, Number.NaN],
    max: [1, 1, 1],
  }), null);
  assert.equal(buildTerrainPatchBoundingSphere({
    center: [0, 0, 0],
    radius: -1,
  }), null);
});

test('AABB 裁剪保留边界与跨越平面的 patch', () => {
  const planes = boxPlanes();
  const inside = cullTerrainPatch({
    tileX: 0,
    tileY: 0,
    originX: 1,
    originZ: 1,
    sizeX: 8,
    sizeZ: 28,
    minElevation: 1,
    maxElevation: 19,
  }, planes);
  assert.equal(inside.visible, true);
  assert.equal(inside.culled, false);
  assert.equal(inside.reason, 'visible');
  assert.equal(inside.aabbTest.visible, true);
  assert.equal(inside.aabbTest.planesTested, 6);
  assert.equal(inside.sphereTest.visible, true);
  assert.equal(inside.diagnostics.visibleCount, 1);
  assert.equal(inside.diagnostics.aabbTestedCount, 1);

  const exactBoundary = cullTerrainPatch({
    originX: 0,
    originZ: 0,
    sizeX: 10,
    sizeZ: 30,
    minElevation: 0,
    maxElevation: 20,
  }, planes);
  assert.equal(exactBoundary.visible, true);
  assert.equal(exactBoundary.reason, 'visible');

  const tangentLeft = cullTerrainPatch({
    originX: -10,
    originZ: 0,
    sizeX: 10,
    sizeZ: 30,
    minElevation: 0,
    maxElevation: 20,
  }, planes);
  assert.equal(tangentLeft.visible, true);
  assert.equal(tangentLeft.aabbTest.visible, true);

  const crossesBoundary = cullTerrainPatch({
    originX: -5,
    originZ: -5,
    sizeX: 10,
    sizeZ: 10,
    minElevation: -5,
    maxElevation: 5,
  }, planes);
  assert.equal(crossesBoundary.visible, true);
  assert.equal(crossesBoundary.diagnostics.culledCount, 0);

  const outsideRight = cullTerrainPatch({
    originX: 10.001,
    originZ: 0,
    sizeX: 5,
    sizeZ: 5,
    minElevation: 0,
    maxElevation: 5,
  }, planes);
  assert.equal(outsideRight.visible, false);
  assert.equal(outsideRight.culled, true);
  assert.equal(outsideRight.reason, 'aabb-outside');
  assert.equal(outsideRight.aabbTest.planeIndex, 1);
  assert.equal(outsideRight.aabbTest.planeName, 'right');
  near(outsideRight.aabbTest.signedDistance, -0.001);
  assert.equal(outsideRight.diagnostics.aabbCulledCount, 1);
});

test('负坐标区域与 buildWorldFrustumPlanes 生成的 24 平面正确衔接', () => {
  const negativePlanes = boxPlanes({
    minX: -200,
    maxX: -100,
    minY: -50,
    maxY: 50,
    minZ: -300,
    maxZ: -200,
  });
  const negativeVisible = cullTerrainPatch({
    originX: -200,
    originZ: -300,
    sizeX: 100,
    sizeZ: 100,
    minElevation: -50,
    maxElevation: 50,
  }, negativePlanes);
  assert.equal(negativeVisible.visible, true);
  assert.deepEqual(negativeVisible.bounds.min, [-200, -50, -300]);
  assert.deepEqual(negativeVisible.bounds.max, [-100, 50, -200]);

  const negativeCulled = cullTerrainPatch({
    originX: -301,
    originZ: -300,
    sizeX: 100,
    sizeZ: 100,
    minElevation: -50,
    maxElevation: 50,
  }, negativePlanes);
  assert.equal(negativeCulled.visible, false);
  assert.equal(negativeCulled.aabbTest.planeIndex, 0);
  assert.equal(negativeCulled.aabbTest.planeName, 'left');

  const projection = mat4Perspective(Math.PI / 3, 16 / 9, 1, 2000);
  const view = mat4LookAt([0, 120, 500], [0, 0, 0], [0, 1, 0]);
  const viewProjection = mat4Multiply(projection, view);
  const planes = buildWorldFrustumPlanes(viewProjection);
  assert.ok(planes);
  assert.equal(planes.length, TERRAIN_FRUSTUM_COEFFICIENT_COUNT);

  const visible = cullTerrainPatch({
    originX: -100,
    originZ: -100,
    sizeX: 200,
    sizeZ: 200,
    minElevation: -20,
    maxElevation: 80,
  }, planes);
  assert.equal(visible.visible, true);
  assert.equal(visible.diagnostics.emptyPlaneCount, 0);
  assert.equal(visible.diagnostics.invalidPlaneCount, 0);
  assert.equal(visible.diagnostics.effectivePlaneCount, 6);

  const behindCamera = cullTerrainPatch({
    originX: -50,
    originZ: 600,
    sizeX: 100,
    sizeZ: 100,
    minElevation: -10,
    maxElevation: 10,
  }, planes);
  assert.equal(behindCamera.visible, false);
  assert.equal(behindCamera.reason, 'aabb-outside');

  const beyondFar = cullTerrainPatch({
    originX: -50,
    originZ: -2100,
    sizeX: 100,
    sizeZ: 100,
    minElevation: -10,
    maxElevation: 10,
  }, planes);
  assert.equal(beyondFar.visible, false);
  assert.equal(beyondFar.aabbTest.planeName, 'far');

  assert.equal(buildWorldFrustumPlanes(new Array(16).fill(Number.NaN)), null);
  assert.equal(
    cullTerrainPatch({
      originX: 0,
      originZ: 0,
      sizeX: 10,
      sizeZ: 10,
      minElevation: 0,
      maxElevation: 1,
    }, null).visible,
    true,
  );
});

test('空平面、空槽位、NaN 与无效 patch 均安全 fail-open', () => {
  const patch = {
    originX: 100,
    originZ: 100,
    sizeX: 10,
    sizeZ: 10,
    minElevation: 0,
    maxElevation: 10,
  };

  const noPlanes = cullTerrainPatch(patch, []);
  assert.equal(noPlanes.visible, true);
  assert.equal(noPlanes.failOpen, true);
  assert.equal(noPlanes.reason, 'empty-planes');
  assert.equal(noPlanes.diagnostics.providedPlaneCount, 0);
  assert.equal(noPlanes.diagnostics.validPlaneCount, 0);
  assert.equal(noPlanes.diagnostics.emptyPlaneCount, 6);
  assert.equal(noPlanes.diagnostics.aabbTestedCount, 0);

  const allEmpty = cullTerrainPatch(
    patch,
    new Float64Array(TERRAIN_FRUSTUM_COEFFICIENT_COUNT),
  );
  assert.equal(allEmpty.visible, true);
  assert.equal(allEmpty.reason, 'empty-planes');
  assert.equal(allEmpty.diagnostics.providedPlaneCount, 6);
  assert.equal(allEmpty.diagnostics.emptyPlaneCount, 6);
  assert.equal(allEmpty.diagnostics.effectivePlaneCount, 0);

  const fullBox = boxPlanes();
  const missingPlane = new Float64Array([
    ...fullBox.slice(0, 4),
    ...fullBox.slice(8, 24),
  ]);
  const missingPlaneResult = cullTerrainPatch({
    originX: 1000,
    originZ: 1,
    sizeX: 5,
    sizeZ: 5,
    minElevation: 0,
    maxElevation: 5,
  }, missingPlane);
  assert.equal(missingPlaneResult.visible, true);
  assert.equal(missingPlaneResult.diagnostics.providedPlaneCount, 5);
  assert.equal(missingPlaneResult.diagnostics.validPlaneCount, 5);
  assert.equal(missingPlaneResult.diagnostics.emptyPlaneCount, 1);
  assert.equal(missingPlaneResult.diagnostics.effectivePlaneCount, 5);

  const nanPlanes = boxPlanes();
  nanPlanes[0] = Number.NaN;
  const nanResult = cullTerrainPatch(patch, nanPlanes);
  assert.equal(nanResult.visible, true);
  assert.equal(nanResult.failOpen, true);
  assert.equal(nanResult.reason, 'invalid-planes');
  assert.equal(nanResult.diagnostics.providedPlaneCount, 6);
  assert.equal(nanResult.diagnostics.invalidPlaneCount, 1);
  assert.equal(nanResult.diagnostics.invalidCoefficientCount, 1);
  assert.equal(nanResult.diagnostics.validPlaneCount, 5);
  assert.equal(nanResult.diagnostics.effectivePlaneCount, 5);

  const invalidPatch = cullTerrainPatch({
    originX: Number.NaN,
    originZ: 0,
    sizeX: 10,
    sizeZ: 10,
    minElevation: 0,
    maxElevation: 10,
  }, boxPlanes());
  assert.equal(invalidPatch.visible, true);
  assert.equal(invalidPatch.culled, false);
  assert.equal(invalidPatch.failOpen, true);
  assert.equal(invalidPatch.reason, 'invalid-patch');
  assert.equal(invalidPatch.bounds, null);
  assert.equal(invalidPatch.sphere, null);
  assert.equal(invalidPatch.diagnostics.invalidPatchCount, 1);
  assert.equal(invalidPatch.diagnostics.failOpenCount, 1);

  assert.equal(isTerrainPatchBoundsInFrustumPlanes(patch, null), true);
  assert.equal(isTerrainPatchSphereInFrustumPlanes(patch, []), true);
  assert.equal(isTerrainPatchBoundsInFrustumPlanes(null, boxPlanes()), true);
  assert.equal(isTerrainPatchSphereInFrustumPlanes({
    center: [Number.NaN, 0, 0],
    radius: 1,
  }, boxPlanes()), true);
});

test('AABB 比包围球更紧，包围球可作为诊断回退', () => {
  const planes = singlePlane(1, 1, 0, 0);
  const patch = {
    originX: -0.6,
    originZ: -5,
    sizeX: 0.5,
    sizeZ: 10,
    minElevation: -0.6,
    maxElevation: -0.1,
  };
  const result = cullTerrainPatch(patch, planes);
  assert.equal(result.visible, false);
  assert.equal(result.aabbTest.visible, false);
  assert.equal(result.sphereTest.visible, true);
  assert.equal(result.diagnostics.aabbCulledCount, 1);
  assert.equal(result.diagnostics.sphereCulledCount, 0);

  assert.equal(
    isTerrainPatchBoundsInFrustumPlanes(patch, planes),
    false,
  );
  assert.equal(
    isTerrainPatchSphereInFrustumPlanes(result.sphere, planes),
    true,
  );
});

test('批量裁剪输出可见索引与完整诊断计数', () => {
  const planes = boxPlanes();
  const patches = [
    {
      tileX: 0,
      tileY: 0,
      originX: 1,
      originZ: 1,
      sizeX: 8,
      sizeZ: 28,
      minElevation: 1,
      maxElevation: 19,
    },
    {
      tileX: 1,
      tileY: 0,
      originX: 11,
      originZ: 1,
      sizeX: 2,
      sizeZ: 2,
      minElevation: 0,
      maxElevation: 1,
    },
    {
      tileX: 9,
      tileY: 9,
      originX: Number.NaN,
      originZ: 0,
      sizeX: 1,
      sizeZ: 1,
      minElevation: 0,
      maxElevation: 1,
    },
    {
      tileX: -1,
      tileY: 0,
      originX: -10,
      originZ: 0,
      sizeX: 10,
      sizeZ: 30,
      minElevation: 0,
      maxElevation: 20,
    },
    {
      tileX: 2,
      tileY: 0,
      originX: -5,
      originZ: 0,
      sizeX: 10,
      sizeZ: 30,
      minElevation: 0,
      maxElevation: 20,
    },
  ];
  const batch = cullTerrainPatches(patches, planes);
  assert.equal(batch.visibleCount, 4);
  assert.equal(batch.culledCount, 1);
  assert.deepEqual(batch.visibleIndices, [0, 2, 3, 4]);
  assert.equal(batch.results.length, 5);
  assert.equal(batch.results[1].visible, false);
  assert.equal(batch.results[1].inputIndex, 1);
  assert.equal(batch.results[2].reason, 'invalid-patch');
  assert.equal(batch.results[3].tileX, -1);
  assert.deepEqual(batch.diagnostics, {
    patchCount: 5,
    visibleCount: 4,
    culledCount: 1,
    invalidPatchCount: 1,
    failOpenCount: 1,
    expectedPlaneCount: 6,
    providedPlaneCount: 6,
    validPlaneCount: 6,
    emptyPlaneCount: 0,
    invalidPlaneCount: 0,
    invalidCoefficientCount: 0,
    effectivePlaneCount: 6,
    aabbTestedCount: 4,
    aabbCulledCount: 1,
    sphereTestedCount: 4,
    sphereCulledCount: 1,
    aabbPlanesTested: 20,
    spherePlanesTested: 20,
  });

  const emptyBatch = cullTerrainPatches(patches.slice(0, 2), []);
  assert.equal(emptyBatch.visibleCount, 2);
  assert.equal(emptyBatch.culledCount, 0);
  assert.deepEqual(emptyBatch.visibleIndices, [0, 1]);
  assert.equal(emptyBatch.diagnostics.failOpenCount, 2);
  assert.equal(emptyBatch.diagnostics.aabbTestedCount, 0);
  assert.equal(emptyBatch.diagnostics.emptyPlaneCount, 6);

  assert.deepEqual(cullTerrainPatches(null, planes).diagnostics.patchCount, 0);
});
