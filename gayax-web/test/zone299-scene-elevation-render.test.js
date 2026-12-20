import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildEnvironmentModelMatrix,
  resolveRuntimeScenePlacementPolicy,
  resolveSceneRecordAnchorToTerrain,
  resolveSceneRecordElevation,
  resolveSceneRecordPlacementPolicy,
} from '../public/world-renderer.js';
import {
  getEnvironmentSceneLayout,
  getScatterSceneLayout,
  getVegetationSceneLayout,
} from '../src/environment-assets.js';
import { loadZone299RuntimeScenes } from '../src/zone299-scene-manifest.js';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(TEST_DIR, '..');
const RENDERER_PATH = path.join(
  PROJECT_ROOT,
  'public',
  'world-renderer.js',
);
const CHILD_ZONE_IDS = Object.freeze(['200', '201', '202', '203', '204']);
const FLOAT32_EPSILON = 1.1920928955078125e-7;

function sourceFunction(source, name, nextName) {
  const pattern = nextName
    ? new RegExp(
      `function ${name}\\([\\s\\S]*?\\n  \\}\\n\\n  function ${nextName}\\(`,
    )
    : new RegExp(`function ${name}\\([\\s\\S]*?\\n  \\}\\n`);
  const match = source.match(pattern);
  assert.ok(match, `应能定位 ${name}`);
  return match[0];
}

test('Zone 299 三类场景逐条保留 manifest 源高程并关闭自动贴地', () => {
  const runtime = loadZone299RuntimeScenes();
  const scenes = [
    {
      name: 'environment',
      scene: runtime.environmentScene,
      expectedCount: 384,
    },
    {
      name: 'vegetation',
      scene: runtime.vegetationScene,
      expectedCount: 1176,
    },
    {
      name: 'scatter',
      scene: runtime.scatterScene,
      expectedCount: 2198,
    },
  ];

  for (const { name, scene, expectedCount } of scenes) {
    assert.equal(scene.placementStatus.anchorToTerrain, false, name);
    assert.equal(scene.placementStatus.elevationAuthoritative, true, name);
    assert.equal(scene.placementStatus.sourceElevationAuthoritative, true, name);
    assert.equal(scene.records.length, expectedCount, name);
    const childIds = new Set(
      scene.records.map((record) => String(record.sourceZoneId)),
    );
    assert.deepEqual([...childIds].sort(), CHILD_ZONE_IDS, name);

    const policy = resolveRuntimeScenePlacementPolicy(scene, {
      defaultAnchorToTerrain: true,
    });
    assert.equal(policy.anchorToTerrain, false, name);
    assert.equal(policy.terrainAnchoringRecommended, false, name);
    assert.equal(policy.elevationAuthoritative, true, name);
    assert.equal(policy.sourceElevationAuthoritative, true, name);
    assert.equal(
      policy.anchorSource,
      'scene.placementStatus.anchorToTerrain',
      name,
    );

    for (const record of scene.records) {
      const sourceElevation = Number(record.elevationWorld);
      assert.ok(Number.isFinite(sourceElevation), record.instanceId);
      assert.equal(
        resolveSceneRecordAnchorToTerrain(record, policy),
        false,
        record.instanceId,
      );
      const recordPolicy = resolveSceneRecordPlacementPolicy(record, policy);
      assert.equal(recordPolicy.anchorToTerrain, false, record.instanceId);
      assert.equal(recordPolicy.elevationAuthoritative, true, record.instanceId);

      let terrainSamples = 0;
      const elevation = resolveSceneRecordElevation(
        record,
        record.x,
        record.y,
        {
          anchorToTerrain: recordPolicy.anchorToTerrain,
          sampleTerrain: () => {
            terrainSamples += 1;
            return sourceElevation + 500;
          },
        },
      );
      assert.equal(elevation, sourceElevation, record.instanceId);
      assert.equal(terrainSamples, 0, record.instanceId);

      const { placement, matrix } = buildEnvironmentModelMatrix(record, {
        elevation,
        bounds: null,
        recommendedScale: 1,
        anchorToTerrain: recordPolicy.anchorToTerrain,
      });
      assert.equal(placement.terrainAnchored, false, record.instanceId);
      assert.equal(placement.elevationAuthoritative, true, record.instanceId);
      assert.equal(placement.groundOffset, 0, record.instanceId);
      assert.ok(
        Math.abs(matrix[13] - elevation)
          <= Math.max(1e-6, Math.abs(elevation) * FLOAT32_EPSILON),
        record.instanceId,
      );
    }
  }
});

test('非 299 legacy 场景保持原有地形贴地，而 Zone 299 清单覆盖旧 getter', () => {
  const legacyScenes = {
    environment: getEnvironmentSceneLayout,
    vegetation: getVegetationSceneLayout,
    scatter: getScatterSceneLayout,
  };
  for (const zoneId of ['199', '399', '499', '599']) {
    for (const [name, getLayout] of Object.entries(legacyScenes)) {
      const scene = getLayout(zoneId);
      assert.ok(scene, `${zoneId}:${name}`);
      const policy = resolveRuntimeScenePlacementPolicy(scene);
      const expectedAnchor = name !== 'environment';
      assert.equal(policy.anchorToTerrain, expectedAnchor, `${zoneId}:${name}`);
      assert.equal(
        policy.elevationAuthoritative,
        !expectedAnchor,
        `${zoneId}:${name}`,
      );
      const record = scene.records[0];
      const elevation = resolveSceneRecordElevation(
        record,
        record.x,
        record.y,
        {
          anchorToTerrain: policy.anchorToTerrain,
          sampleTerrain: () => 42.5,
        },
      );
      assert.equal(
        elevation,
        expectedAnchor ? 42.5 : Number(record.elevationWorld),
        `${zoneId}:${name}`,
      );
    }
  }

  const legacy299Scatter = getScatterSceneLayout('299');
  const legacyPolicy = resolveRuntimeScenePlacementPolicy(legacy299Scatter);
  assert.equal(legacyPolicy.anchorToTerrain, true);
  assert.equal(legacyPolicy.elevationAuthoritative, false);

  const manifest299Scatter = loadZone299RuntimeScenes().scatterScene;
  const manifestPolicy = resolveRuntimeScenePlacementPolicy(
    manifest299Scatter,
    { defaultAnchorToTerrain: true },
  );
  assert.equal(manifestPolicy.anchorToTerrain, false);
  assert.equal(manifestPolicy.elevationAuthoritative, true);
});

test('记录级覆盖优先于场景策略，缺失源高程只安全回退且不伪装成 0', () => {
  const scenePolicy = resolveRuntimeScenePlacementPolicy({
    placementStatus: {
      anchorToTerrain: false,
      elevationAuthoritative: true,
    },
  });
  const recordOverride = {
    placementStatus: { anchorToTerrain: true },
    transform: { anchorToTerrain: false },
    elevationWorld: 88,
  };
  const overridePolicy = resolveSceneRecordPlacementPolicy(
    recordOverride,
    scenePolicy,
  );
  assert.equal(overridePolicy.anchorToTerrain, true);
  assert.equal(
    overridePolicy.anchorSource,
    'record.placementStatus.anchorToTerrain',
  );
  assert.equal(
    resolveSceneRecordElevation(recordOverride, 0, 0, {
      anchorToTerrain: true,
      sampleTerrain: () => 31,
    }),
    31,
  );
  assert.equal(
    resolveSceneRecordElevation(recordOverride, 0, 0, {
      anchorToTerrain: true,
      sampleTerrain: () => null,
    }),
    null,
  );

  const transformOverride = {
    placementStatus: {},
    transform: { anchorToTerrain: true },
  };
  assert.equal(
    resolveSceneRecordPlacementPolicy(transformOverride, scenePolicy)
      .anchorSource,
    'record.transform.anchorToTerrain',
  );
  assert.equal(
    resolveSceneRecordElevation(
      { elevationWorld: null },
      0,
      0,
      { anchorToTerrain: false, sampleTerrain: () => null },
    ),
    null,
  );
  assert.equal(
    resolveSceneRecordElevation(
      { elevationWorld: Number.NaN },
      0,
      0,
      { anchorToTerrain: false, sampleTerrain: () => 0 },
    ),
    0,
  );
  assert.equal(
    resolveSceneRecordElevation(
      { elevationWorld: 0 },
      0,
      0,
      { anchorToTerrain: false, sampleTerrain: () => 99 },
    ),
    0,
  );
});

test('渲染与相机碰撞共用同一场景策略，没有贴地/高程权威硬编码分叉', () => {
  const source = fs.readFileSync(RENDERER_PATH, 'utf8');
  const cameraCollision = sourceFunction(
    source,
    'collectOutdoorEnvironmentCameraCollisionInstances',
    'hasRuntimeEnvironmentScene',
  );
  assert.match(cameraCollision, /resolveRuntimeScenePlacementPolicy\(/);
  assert.match(cameraCollision, /resolveSceneRecordElevation\(/);
  assert.match(cameraCollision, /anchorToTerrain: recordPlacement\.anchorToTerrain/);
  assert.doesNotMatch(cameraCollision, /anchorToTerrain:\s*(?:true|false)/);

  const environmentDraw = sourceFunction(
    source,
    'drawEnvironment',
    'drawEnvironmentBlendedPass',
  );
  const vegetationDraw = sourceFunction(
    source,
    'drawVegetation',
    'drawVegetationBlendedPass',
  );
  const scatterDraw = sourceFunction(
    source,
    'drawScatter',
    'drawScatterBlendedPass',
  );
  for (const drawSource of [environmentDraw, vegetationDraw, scatterDraw]) {
    assert.match(drawSource, /resolveRuntimeScenePlacementPolicy\(/);
    assert.match(drawSource, /anchorToTerrain: placementPolicy/);
    assert.doesNotMatch(drawSource, /anchorToTerrain:\s*(?:true|false)/);
  }

  const scatterState = sourceFunction(
    source,
    'scatterAssetState',
    'interiorSceneAssetState',
  );
  assert.match(scatterState, /elevationAuthoritative: placementPolicy\.elevationAuthoritative/);
  assert.doesNotMatch(scatterState, /elevationAuthoritative:\s*false/);

  assert.equal(
    source.match(/sceneRecordAuthoritativeElevation\(record\)/g)?.length,
    2,
  );
  assert.ok(
    (source.match(/resolveSceneRecordElevation\(/g)?.length ?? 0) >= 3,
  );
});
