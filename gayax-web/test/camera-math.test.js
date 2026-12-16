import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GAYAX_CAMERA_SPEC,
  GAYAX_HORIZONTAL_FOV,
  cameraOrbitOffset,
  clampCameraHeightOffset,
  clampCameraPitch,
  gayaxOrbitCameraPose,
  glToWorld,
  horizontalFovToVerticalFov,
  mat4LookAt,
  mat4Multiply,
  mat4PerspectiveHorizontal,
  mat4Perspective,
  movementFromCamera,
  ndcToScreen,
  normalizeAngle,
  projectPoint,
  resolveCameraOrbitCollision,
  worldToGl,
} from '../public/camera-math.js';
import {
  cameraYawFromSpawnHeading,
  createDefaultCamera,
  resolvePortalRenderData,
  resolvePortalPlacement,
  resolvePortalScreenFraction,
  resolvePortalWorldBounds,
  WORLD_CLIENT_UNIT_SCALE,
} from '../public/world-renderer.js';
import { getPortalAssetManifest } from '../src/portal-assets.js';
import { WORLDS } from '../src/worlds.js';

function near(actual, expected, epsilon = 1e-5) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

test('世界坐标映射到 GL 坐标系且可逆', () => {
  assert.deepEqual(worldToGl(12, 34, -5), [12, -5, 34]);
  assert.deepEqual(glToWorld([12, -5, 34]), { x: 12, y: 34, z: -5 });
});

test('初始相机方向下 W 仍对应服务端 dy < 0 且可相对镜头旋转', () => {
  const forward = movementFromCamera(1, 0, 0);
  near(forward[0], 0);
  near(forward[1], -1);

  const right = movementFromCamera(0, 1, 0);
  near(right[0], 1);
  near(right[1], 0);

  const halfTurn = movementFromCamera(1, 0, Math.PI);
  near(halfTurn[0], 0);
  near(halfTurn[1], 1);

  const diagonal = movementFromCamera(1, 1, 0);
  near(Math.hypot(diagonal[0], diagonal[1]), 1);
});

test('环绕相机保持距离并限制俯仰角', () => {
  const offset = cameraOrbitOffset(
    Math.PI / 2,
    Math.PI / 6,
    360,
    GAYAX_CAMERA_SPEC.heightOffset,
  );
  near(offset[0], 360 * Math.cos(Math.PI / 6));
  near(offset[1], 180 + GAYAX_CAMERA_SPEC.heightOffset);
  near(offset[2], 0);
  assert.equal(clampCameraPitch(-3), -Math.PI / 2);
  assert.equal(clampCameraPitch(3), Math.PI / 2);
  assert.equal(clampCameraHeightOffset(-10), 50);
  assert.equal(clampCameraHeightOffset(999), 400);
  near(normalizeAngle(Math.PI * 3), -Math.PI);
});

test('原作相机默认参数、Z-up 映射与实体 yaw 轨道公式一致', () => {
  assert.equal(GAYAX_CAMERA_SPEC.distance, 680);
  assert.equal(GAYAX_CAMERA_SPEC.heightOffset, 236);
  assert.equal(GAYAX_CAMERA_SPEC.pitch, 0.19948);
  assert.deepEqual(
    [GAYAX_CAMERA_SPEC.minDistance, GAYAX_CAMERA_SPEC.maxDistance],
    [100, 1500],
  );
  assert.deepEqual(
    [GAYAX_CAMERA_SPEC.minHeightOffset, GAYAX_CAMERA_SPEC.maxHeightOffset],
    [50, 400],
  );

  const target = [100, 50, 200];
  const pose = gayaxOrbitCameraPose({ target });
  near(pose.eye[0], 100);
  near(
    pose.eye[1],
    50
      + Math.sin(GAYAX_CAMERA_SPEC.pitch) * GAYAX_CAMERA_SPEC.distance
      + GAYAX_CAMERA_SPEC.heightOffset,
  );
  near(
    pose.eye[2],
    200 - Math.cos(GAYAX_CAMERA_SPEC.pitch) * GAYAX_CAMERA_SPEC.distance,
  );
  assert.deepEqual(pose.up, [0, 1, 0]);

  const quarterTurn = gayaxOrbitCameraPose({
    target,
    entityYaw: Math.PI / 2,
    pitch: Math.PI / 6,
    distance: 360,
    heightOffset: 0,
  });
  near(quarterTurn.eye[0], 100 - 360 * Math.cos(Math.PI / 6));
  near(quarterTurn.eye[1], 230);
  near(quarterTurn.eye[2], 200);

  const webInitial = cameraOrbitOffset(
    0,
    GAYAX_CAMERA_SPEC.pitch,
    GAYAX_CAMERA_SPEC.distance,
    GAYAX_CAMERA_SPEC.heightOffset,
  );
  near(webInitial[0], 0);
  near(
    webInitial[1],
    Math.sin(GAYAX_CAMERA_SPEC.pitch) * GAYAX_CAMERA_SPEC.distance
      + GAYAX_CAMERA_SPEC.heightOffset,
  );
  near(
    webInitial[2],
    Math.cos(GAYAX_CAMERA_SPEC.pitch) * GAYAX_CAMERA_SPEC.distance,
  );
});

test('固定水平 FOV 80° 按宽高比换算垂直 FOV 与透视矩阵', () => {
  assert.equal(GAYAX_HORIZONTAL_FOV, (80 * Math.PI) / 180);
  near(
    (horizontalFovToVerticalFov(GAYAX_HORIZONTAL_FOV, 16 / 9) * 180) / Math.PI,
    50.53,
    0.02,
  );
  near(
    (horizontalFovToVerticalFov(GAYAX_HORIZONTAL_FOV, 4 / 3) * 180) / Math.PI,
    64.37,
    0.02,
  );
  assert.throws(
    () => horizontalFovToVerticalFov(GAYAX_HORIZONTAL_FOV, 0),
    /宽高比/,
  );

  const aspect = 16 / 9;
  const projection = mat4PerspectiveHorizontal(
    GAYAX_HORIZONTAL_FOV,
    aspect,
    3,
    30000,
  );
  near(projection[0], 1 / Math.tan(GAYAX_HORIZONTAL_FOV / 2));
  near(projection[5], aspect / Math.tan(GAYAX_HORIZONTAL_FOV / 2));
  near(projection[10], -(30000 + 3) / (30000 - 3));
  near(projection[14], -(2 * 30000 * 3) / (30000 - 3));
});

test('透视矩阵与相机矩阵将前方目标投影到屏幕中心', () => {
  const eye = [0, 250, 360];
  const target = [0, 100, 0];
  const projection = mat4Perspective(Math.PI / 3, 16 / 9, 1, 5000);
  const view = mat4LookAt(eye, target);
  const viewProjection = mat4Multiply(projection, view);
  const center = projectPoint(viewProjection, target);
  assert.equal(center.visible, true);
  near(center.x, 0);
  near(center.y, 0);
  const screen = ndcToScreen(center, 1600, 900);
  near(screen.x, 800);
  near(screen.y, 450);

  const behind = projectPoint(viewProjection, [0, 250, 1200]);
  assert.equal(behind.visible, false);
});

test('第三人称相机从目标上方高度偏移点向期望机位做地形碰撞', () => {
  const target = [0, 112, 0];
  const clear = resolveCameraOrbitCollision({
    target,
    yaw: 0,
    pitch: 0,
    distance: 680,
    heightOffset: 236,
    safetyMargin: 100,
    steps: 64,
    sampleHeight: () => 0,
  });
  assert.equal(clear.collided, false);
  assert.equal(clear.distance, 680);
  near(clear.eye[1], 348);
  near(clear.eye[2], 680);

  const blocked = resolveCameraOrbitCollision({
    target,
    yaw: 0,
    pitch: 0,
    distance: 680,
    heightOffset: 236,
    safetyMargin: 100,
    steps: 64,
    sampleHeight: (x, z) => (z >= 300 ? 400 : 0),
  });
  assert.equal(blocked.collided, true);
  near(blocked.hitDistance, 300, 0.5);
  near(blocked.distance, 200, 0.5);
  near(blocked.eye[2], 200, 0.5);
  near(blocked.eye[1], 348, 0.5);
});

test('三村出生构图不显示临时实体门且原版传送门模型尺度仍按世界单位归一', () => {
  const metadata = getPortalAssetManifest();
  const modelByName = new Map(
    metadata.models.map((model) => [model.id, model]),
  );
  const camera = createDefaultCamera(WORLD_CLIENT_UNIT_SCALE);
  assert.equal(camera.distance, 34);

  for (const worldId of ['199', '299', '399']) {
    const world = WORLDS.get(worldId);
    assert.ok(world, `Zone ${worldId} 必须存在`);
    const yaw = cameraYawFromSpawnHeading(world.spawnHeading);
    const target = [world.spawn.x, camera.heightOffset, world.spawn.y];
    const collision = resolveCameraOrbitCollision({
      target,
      yaw,
      pitch: camera.pitch,
      distance: camera.distance,
      heightOffset: 0,
      safetyMargin: camera.collisionSafetyMargin,
      minimumDistance: camera.near,
      sampleHeight: () => 0,
    });
    assert.equal(collision.collided, false);
    near(collision.distance, camera.distance);
    assert.equal(collision.eye.length, 3);

    assert.equal(resolvePortalRenderData(world).length, 0);
    for (const portal of world.portals) {
      assert.equal(portal.visible, false);
    }
  }

  const esModel = modelByName.get('es_portal');
  const exactPortal = { x: 1033, y: 12998, exactAnchor: true };
  const legacyPlacement = resolvePortalPlacement(
    exactPortal,
    esModel.bounds,
    esModel.runtimePlacement,
    1,
  );
  const legacyBounds = resolvePortalWorldBounds(
    exactPortal,
    0,
    esModel.bounds,
    legacyPlacement,
  );
  const legacyFraction = resolvePortalScreenFraction(
    legacyBounds,
    [1014.85, 18.54, 13059.57],
    camera.fovHorizontal,
    camera.fovY,
  );
  assert.ok(
    legacyFraction.maxFraction > 1,
    '客户端原始尺度直接用于世界坐标时会超过视口高度',
  );
});
