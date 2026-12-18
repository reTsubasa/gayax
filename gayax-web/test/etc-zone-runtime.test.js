import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodePrimitiveGeometry,
} from '../public/character-mesh-format.js';
import {
  ETC_ZONE_MODEL_BASE_PATH,
  ETC_ZONE_TEXTURE_BASE_PATH,
  buildInteriorSceneModelMatrix,
  etcZoneSceneModelUrl,
  etcZoneSceneTextureUrl,
  resolveInteriorSceneLogicalZoneId,
  resolveInteriorSceneModelId,
  resolveInteriorScenePlacement,
  resolveInteriorSceneRenderState,
} from '../public/world-renderer.js';
import {
  ETC_ZONE_ACTIVE_INTERIOR_IDS,
  ETC_ZONE_CANONICAL_SCENE_IDS,
  getEtcZoneSceneIdentity,
} from '../public/etc-zone-identity.js';
import { parseClientTob } from '../src/client-map-format.js';
import {
  getEtcZoneAuxiliaryNif,
  getEtcZoneNif,
  getEtcZoneRaw,
  getEtcZoneScene,
  getEtcZoneTexture,
} from '../src/etc-zone-assets.js';
import { createApplication } from '../src/server.js';
import {
  INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
  INTERIOR_SCENE_PRESENTATION_SOURCE,
  INTERIOR_SCENE_PRECISION,
  INTERIOR_SCENE_TEXTURE_BASE_PATH,
  INTERIOR_SCENE_WORLD_SCALE,
  WORLDS,
  publicWorld,
  worldSummary,
} from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const PNG_SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex');
const INTERIOR_ZONE_IDS = ETC_ZONE_ACTIVE_INTERIOR_IDS;
const CANONICAL_SCENE_IDS = ETC_ZONE_CANONICAL_SCENE_IDS;

function assertNear(actual, expected, epsilon = 1e-6, label = 'value') {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${label}: expected ${expected}, got ${actual}`,
  );
}

function mapScenePoint(interiorScene, point) {
  const matrix = buildInteriorSceneModelMatrix(interiorScene).matrix;
  return [
    matrix[0] * point[0] + matrix[4] * point[1]
      + matrix[8] * point[2] + matrix[12],
    matrix[1] * point[0] + matrix[5] * point[1]
      + matrix[9] * point[2] + matrix[13],
    matrix[2] * point[0] + matrix[6] * point[1]
      + matrix[10] * point[2] + matrix[14],
  ];
}

function median(values) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function recomputeTobAudit(zoneId, assetZoneId = zoneId) {
  const world = WORLDS.get(zoneId);
  const bounds = world.original.server.bounds;
  const modelPackage = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-etc-zones',
      'models',
      `z${assetZoneId}.json`,
    ),
    'utf8',
  ));
  const vertices = [];
  for (const primitive of modelPackage.lods[0].primitives) {
    const geometry = decodePrimitiveGeometry(primitive);
    for (let index = 0; index < geometry.positions.length; index += 3) {
      vertices.push([
        geometry.positions[index] * INTERIOR_SCENE_WORLD_SCALE
          - bounds.minX,
        -geometry.positions[index + 2] * INTERIOR_SCENE_WORLD_SCALE
          - bounds.minY,
      ]);
    }
  }
  const records = parseClientTob(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'map',
      'tob',
      `z${assetZoneId}.tob`,
    ),
  )).records;
  const knownTypes = new Set([0, 1, 2, 3, 4, 6, 7]);
  const layoutRecords = records.filter(
    (record) => knownTypes.has(record.type) && record.fields,
  );
  const finiteRecords = layoutRecords.filter((record) => (
    Number.isFinite(record.fields.clientWorldX)
    && Number.isFinite(record.fields.clientWorldY)
    && Math.abs(record.fields.clientWorldX) < 2_000_000
    && Math.abs(record.fields.clientWorldY) < 2_000_000
  ));
  const distances = finiteRecords.map((record) => {
    const x = record.fields.clientWorldX * INTERIOR_SCENE_WORLD_SCALE
      - bounds.minX;
    const z = record.fields.clientWorldY * INTERIOR_SCENE_WORLD_SCALE
      - bounds.minY;
    let minimumSquared = Number.POSITIVE_INFINITY;
    for (const vertex of vertices) {
      const deltaX = vertex[0] - x;
      const deltaZ = vertex[1] - z;
      const squared = deltaX * deltaX + deltaZ * deltaZ;
      if (squared < minimumSquared) minimumSquared = squared;
    }
    return Math.sqrt(minimumSquared);
  });
  if (distances.length === 0) {
    return {
      layoutRecordCount: layoutRecords.length,
      finiteInBoundsRecordCount: finiteRecords.length,
      invalidCoordinateRecordCount:
        layoutRecords.length - finiteRecords.length,
      nearestRenderedVertexMedianWorldUnits: null,
      nearestRenderedVertexMaxWorldUnits: null,
      status: 'no-known-layout-samples',
    };
  }
  return {
    layoutRecordCount: layoutRecords.length,
    finiteInBoundsRecordCount: finiteRecords.length,
    invalidCoordinateRecordCount:
      layoutRecords.length - finiteRecords.length,
    nearestRenderedVertexMedianWorldUnits: median(distances),
    nearestRenderedVertexMaxWorldUnits: Math.max(...distances),
  };
}

test('九主场景的 API 严格按白名单提供模型、贴图、NIF、辅助 NIF 与 RAW', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await fetch(
      `${baseUrl}/api/etc-zone-assets/manifest`,
    );
    assert.equal(manifestResponse.status, 200);
    assert.match(
      manifestResponse.headers.get('content-type'),
      /application\/json/,
    );
    const manifestBytes = await manifestResponse.text();
    const manifest = JSON.parse(manifestBytes);
    assert.equal(manifest.status, 'ready');
    assert.equal(manifest.summary.zones, 9);
    assert.equal(manifest.summary.primitives, 12000);
    assert.equal(manifest.summary.vertexCount, 1048758);
    assert.equal(manifest.summary.triangleCount, 727206);
    assert.equal(manifest.summary.runtimeTextures, 180);
    assert.equal(manifest.zones.length, 9);
    assert.equal(manifest.textures.length, 180);
    assert.equal(manifest.missing.originalPngEntries.length, 7);
    assert.deepEqual(manifest.identity.aliasSceneIds, { 122: '222', 322: '222' });
    const manifestHead = await fetch(
      `${baseUrl}/api/etc-zone-assets/manifest`,
      { method: 'HEAD' },
    );
    assert.equal(manifestHead.status, 200);
    assert.equal(
      Number(manifestHead.headers.get('content-length')),
      Buffer.byteLength(manifestBytes),
    );

    for (const zoneId of CANONICAL_SCENE_IDS) {
      const sceneAsset = getEtcZoneScene(zoneId);
      const sceneHead = await fetch(
        `${baseUrl}/api/etc-zone-assets/zones/z${zoneId}.json`,
        { method: 'HEAD' },
      );
      assert.equal(sceneHead.status, 200);
      assert.equal(sceneHead.headers.get('content-type'), sceneAsset.contentType);
      assert.equal(
        Number(sceneHead.headers.get('content-length')),
        sceneAsset.bytes,
      );
    }

    const z120Response = await fetch(
      `${baseUrl}/api/etc-zone-assets/zones/z120.json`,
    );
    assert.equal(z120Response.status, 200);
    assert.match(z120Response.headers.get('content-type'), /application\/json/);
    assert.equal(
      Number(z120Response.headers.get('content-length')),
      getEtcZoneScene('120').bytes,
    );
    const z120 = await z120Response.json();
    assert.equal(z120.id, 'z120');
    assert.equal(z120.category, 'etc-zone');
    assert.equal(z120.summary.primitiveCount, 62);
    assert.equal(z120.summary.triangleCount, 20127);

    for (const [fileName, bytes] of [
      ['z120_00.png', 5738],
      ['z121_00.png', getEtcZoneTexture('z121_00.png').bytes],
      ['z131_00.png', getEtcZoneTexture('z131_00.png').bytes],
      ['z222_00.png', getEtcZoneTexture('z222_00.png').bytes],
      ['z321_01.png', getEtcZoneTexture('z321_01.png').bytes],
      ['z520_04.png', getEtcZoneTexture('z520_04.png').bytes],
    ]) {
      const textureResponse = await fetch(
        `${baseUrl}/api/etc-zone-assets/textures/${fileName}`,
      );
      assert.equal(textureResponse.status, 200);
      assert.equal(textureResponse.headers.get('content-type'), 'image/png');
      const body = Buffer.from(await textureResponse.arrayBuffer());
      assert.equal(body.length, bytes);
      assert.deepEqual(body.subarray(0, 8), PNG_SIGNATURE);
      const textureHead = await fetch(
        `${baseUrl}/api/etc-zone-assets/textures/${fileName}`,
        { method: 'HEAD' },
      );
      assert.equal(textureHead.status, 200);
      assert.equal(Number(textureHead.headers.get('content-length')), bytes);
    }

    for (const zoneId of CANONICAL_SCENE_IDS) {
      for (const [route, asset] of [
        [
          `/api/etc-zone-assets/nifs/z${zoneId}.nif`,
          getEtcZoneNif(zoneId),
        ],
        [
          `/api/etc-zone-assets/raw/v${zoneId}.raw`,
          getEtcZoneRaw(`v${zoneId}.raw`),
        ],
      ]) {
        if (!asset) continue;
        const response = await fetch(`${baseUrl}${route}`, { method: 'HEAD' });
        assert.equal(response.status, 200);
        assert.equal(response.headers.get('content-type'), asset.contentType);
        assert.equal(
          Number(response.headers.get('content-length')),
          asset.bytes,
        );
      }
    }
    for (const [route, asset] of [
      [
        '/api/etc-zone-assets/auxiliary-nifs/v220.nif',
        getEtcZoneAuxiliaryNif('v220.nif'),
      ],
      [
        '/api/etc-zone-assets/auxiliary-nifs/v520.nif',
        getEtcZoneAuxiliaryNif('v520.nif'),
      ],
    ]) {
      const response = await fetch(`${baseUrl}${route}`, { method: 'HEAD' });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-type'), asset.contentType);
      assert.equal(Number(response.headers.get('content-length')), asset.bytes);
    }

    const rawResponse = await fetch(
      `${baseUrl}/api/etc-zone-assets/raw/v220.raw`,
    );
    assert.equal(rawResponse.status, 200);
    assert.equal(
      (await rawResponse.arrayBuffer()).byteLength,
      getEtcZoneRaw('v220.raw').bytes,
    );

    const missingTexture = await fetch(
      `${baseUrl}/api/etc-zone-assets/textures/z520_99.png`,
    );
    assert.equal(missingTexture.status, 404);
    assert.equal(
      (await missingTexture.json()).error.code,
      'ETC_ZONE_TEXTURE_NOT_FOUND',
    );
    const missingRaw = await fetch(
      `${baseUrl}/api/etc-zone-assets/raw/v120.raw`,
    );
    assert.equal(missingRaw.status, 404);
    for (const route of [
      '/api/etc-zone-assets/zones/z122.json',
      '/api/etc-zone-assets/zones/z322.json',
      '/api/etc-zone-assets/zones/z420.json',
      '/api/etc-zone-assets/nifs/z122.nif',
      '/api/etc-zone-assets/nifs/z322.nif',
      '/api/etc-zone-assets/nifs/z420.nif',
      '/api/etc-zone-assets/textures/z122_00.png',
      '/api/etc-zone-assets/textures/z322_00.png',
      '/api/etc-zone-assets/textures/z420_00.png',
      '/api/etc-zone-assets/raw/v420.raw',
      '/api/etc-zone-assets/raw/v121s.raw',
    ]) {
      const response = await fetch(`${baseUrl}${route}`);
      assert.equal(response.status, 404, route);
    }
    const traversal = await fetch(
      `${baseUrl}/api/etc-zone-assets/zones/..%2F..%2Fmanifest.json`,
    );
    assert.equal(traversal.status, 404);
  } finally {
    await app.close();
  }
});

test('十一区世界载荷固定 20:1 映射，origin 精确落点且 TOB 审计误差可复现', () => {
  const expectedBounds = {
    120: {
      min: [-33.1875, -250.3620361328125, -723.6394999999975],
      max: [1053.9400390625, 801.3185546875001, 2142.526125000004],
    },
    121: {
      min: [1658.53125, -204.71612548828125, 2280.9656250000044],
      max: [3484.65234375, 74.0179931640625, 3894.078125],
    },
    131: {
      min: [1518.3070312500004, -76.82268066406252, 1280.640625],
      max: [3572.8656249999995, 127.33412475585938, 2921.4187500000044],
    },
    220: {
      min: [0, -185.326513671875, 1999.9984375000004],
      max: [3000.0001953125, 555.85, 4999.9984375],
    },
    221: {
      min: [1473.8835937500007, -338.397412109375, 1653.650390625],
      max: [2791.204296875, 135.18155822753906, 4565.317968750001],
    },
    222: {
      min: [3130.5125000000007, -28.665917968750023, 4115.9984375],
      max: [4015.870312500001, 374.95500488281255, 4651.3546875],
    },
    320: {
      min: [599.2000000000007, -327.557080078125, 1496.3500000000022],
      max: [3799.2000000000007, 453.33466796875007, 4671.350000000002],
    },
    321: {
      min: [1134.518750000003, -775.86226953125, 316.5265624999993],
      max: [4637.25, 37.13900000000001, 1929.253125000003],
    },
    520: {
      min: [571.5, -119.626953125, 1407.0554687500003],
      max: [3006.778124999999, 388.11260986328125, 2365.8921875000005],
    },
  };
  expectedBounds[122] = expectedBounds[222];
  expectedBounds[322] = expectedBounds[222];
  for (const zoneId of INTERIOR_ZONE_IDS) {
    const world = WORLDS.get(zoneId);
    const payload = publicWorld(world);
    const summary = worldSummary(world);
    const interiorScene = payload.interiorScene;
    const identity = getEtcZoneSceneIdentity(zoneId);
    assert.ok(interiorScene, `Zone ${zoneId} 应携带室内场景`);
    assert.equal(payload.interiorSceneCount, 1);
    assert.equal(summary.interiorScene.id, interiorScene.id);
    assert.equal(interiorScene.id, `z${zoneId}`);
    assert.equal(interiorScene.zoneId, zoneId);
    assert.equal(interiorScene.logicalZoneId, zoneId);
    assert.equal(interiorScene.assetZoneId, identity.assetZoneId);
    assert.equal(interiorScene.modelId, `z${identity.assetZoneId}`);
    assert.equal(summary.interiorScene.logicalZoneId, zoneId);
    assert.equal(summary.interiorScene.assetZoneId, identity.assetZoneId);
    assert.equal(summary.interiorScene.modelId, `z${identity.assetZoneId}`);
    assert.equal(
      interiorScene.modelUrl,
      `/api/etc-zone-assets/zones/z${identity.assetZoneId}.json`,
    );
    assert.equal(
      interiorScene.sourceEntryName,
      `/z${identity.assetZoneId}.NIF`,
    );
    assert.equal(interiorScene.aliasIdentity.isAlias, identity.isAlias);
    if (identity.isAlias) {
      assert.deepEqual(interiorScene.aliasProvenance, {
        logicalZoneId: zoneId,
        assetZoneId: identity.assetZoneId,
        sourceEntryName: `/z${identity.assetZoneId}.NIF`,
        aliasRule: identity.aliasRule,
      });
      assert.match(interiorScene.label, new RegExp(`共享 z${identity.assetZoneId}`));
    } else {
      assert.equal(interiorScene.aliasProvenance, null);
      assert.equal(interiorScene.label, `${zoneId} 区室内场景`);
    }
    assert.equal(
      interiorScene.textureBasePath,
      INTERIOR_SCENE_TEXTURE_BASE_PATH,
    );
    assert.equal(
      interiorScene.placementSource,
      INTERIOR_SCENE_PRESENTATION_SOURCE,
    );
    assert.equal(interiorScene.authoritativeCollision, false);
    assert.equal(interiorScene.precision, INTERIOR_SCENE_PRECISION);
    assert.equal(interiorScene.transform.scale, 0.05);
    assert.equal(
      interiorScene.transform.sourceToWorldRatio,
      INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
    );
    assert.deepEqual(interiorScene.transform.axisSigns, [1, 1, -1]);
    assert.equal(interiorScene.transform.determinantSign, -1);

    const server = world.original.server;
    const bounds = server.bounds;
    const origin = server.origin;
    assert.deepEqual(interiorScene.transform.translation, {
      x: -bounds.minX,
      y: -origin.z,
      z: -bounds.minY,
    });
    const sourceOrigin = interiorScene.evidence.sourceOrigin;
    assertNear(
      sourceOrigin.x,
      origin.x * INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
      1e-9,
      `${zoneId} sourceOrigin.x`,
    );
    assertNear(
      sourceOrigin.y,
      origin.z * INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
      1e-9,
      `${zoneId} sourceOrigin.y`,
    );
    assertNear(
      sourceOrigin.z,
      -origin.y * INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
      1e-9,
      `${zoneId} sourceOrigin.z`,
    );
    const mappedOrigin = mapScenePoint(interiorScene, [
      sourceOrigin.x,
      sourceOrigin.y,
      sourceOrigin.z,
    ]);
    assertNear(
      interiorScene.transform.sourceOriginWorld.x,
      origin.localX,
      1e-9,
      `${zoneId} sourceOriginWorld.x`,
    );
    assert.equal(interiorScene.transform.sourceOriginWorld.y, 0);
    assertNear(
      interiorScene.transform.sourceOriginWorld.z,
      origin.localY,
      1e-9,
      `${zoneId} sourceOriginWorld.y`,
    );
    assertNear(mappedOrigin[0], origin.localX, 0.01, `${zoneId} origin.x`);
    assertNear(mappedOrigin[1], 0, 0.01, `${zoneId} origin.height`);
    assertNear(mappedOrigin[2], origin.localY, 0.01, `${zoneId} origin.y`);
    assertNear(mappedOrigin[0], world.spawn.x, 0.01, `${zoneId} spawn.x`);
    assertNear(mappedOrigin[2], world.spawn.y, 0.01, `${zoneId} spawn.y`);
    assert.equal(interiorScene.evidence.sourceOriginMappingError, 0);

    const expectedMapped = expectedBounds[zoneId];
    for (const end of ['min', 'max']) {
      for (let axis = 0; axis < 3; axis += 1) {
        assertNear(
          interiorScene.mappedBounds[end][axis],
          expectedMapped[end][axis],
          1e-6,
          `${zoneId} mappedBounds.${end}[${axis}]`,
        );
      }
    }
    if (zoneId === '120') {
      assertNear(interiorScene.boundsOverflow.minX, 33.1875);
      assertNear(interiorScene.boundsOverflow.maxX, 13.9400390625);
      assertNear(interiorScene.boundsOverflow.minZ, 723.6395);
      assert.equal(interiorScene.boundsOverflow.maxZ, 0);
    } else {
      for (const overflow of Object.values(interiorScene.boundsOverflow)) {
        assert.equal(overflow, 0);
      }
    }

    const sourceBounds = interiorScene.sourceBounds;
    for (const portal of payload.portals) {
      const sceneX = (portal.x + bounds.minX)
        * INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT;
      const sceneZ = -(portal.y + bounds.minY)
        * INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT;
      assert.ok(sceneX >= sourceBounds.min[0] && sceneX <= sourceBounds.max[0]);
      assert.ok(sceneZ >= sourceBounds.min[2] && sceneZ <= sourceBounds.max[2]);
      const mappedPortal = mapScenePoint(interiorScene, [sceneX, 0, sceneZ]);
      assertNear(mappedPortal[0], portal.x, 0.01, `${zoneId} portal.x`);
      assertNear(mappedPortal[2], portal.y, 0.01, `${zoneId} portal.y`);
    }

    const tobAudit = recomputeTobAudit(zoneId, identity.assetZoneId);
    const payloadAudit = interiorScene.evidence.tobAlignment;
    assert.equal(
      payloadAudit.layoutRecordCount,
      tobAudit.layoutRecordCount,
    );
    assert.equal(
      payloadAudit.finiteInBoundsRecordCount,
      tobAudit.finiteInBoundsRecordCount,
    );
    assert.equal(
      payloadAudit.invalidCoordinateRecordCount,
      tobAudit.invalidCoordinateRecordCount,
    );
    if (tobAudit.nearestRenderedVertexMedianWorldUnits === null) {
      assert.equal(payloadAudit.nearestRenderedVertexMedianWorldUnits, null);
      assert.equal(payloadAudit.nearestRenderedVertexMaxWorldUnits, null);
      assert.equal(payloadAudit.status, 'no-known-layout-samples');
    } else {
      assertNear(
        payloadAudit.nearestRenderedVertexMedianWorldUnits,
        tobAudit.nearestRenderedVertexMedianWorldUnits,
        1e-6,
        `${zoneId} TOB median`,
      );
      assertNear(
        payloadAudit.nearestRenderedVertexMaxWorldUnits,
        tobAudit.nearestRenderedVertexMaxWorldUnits,
        1e-6,
        `${zoneId} TOB max`,
      );
      assert.ok(payloadAudit.nearestRenderedVertexMedianWorldUnits < 12);
    }
  }
  for (const zoneId of ['199', '299', '399', '410', '499', '599']) {
    const payload = publicWorld(WORLDS.get(zoneId));
    assert.equal(payload.interiorScene, null);
    assert.equal(payload.interiorSceneCount, 0);
    assert.equal(worldSummary(WORLDS.get(zoneId)).interiorScene, null);
  }
  assert.equal(WORLDS.has('420'), false);
});

test('室内场景 URL、状态解析与反射矩阵纯函数保持可测试且无碰撞语义', () => {
  assert.equal(
    etcZoneSceneModelUrl('120'),
    `${ETC_ZONE_MODEL_BASE_PATH}/z120.json`,
  );
  assert.equal(
    etcZoneSceneModelUrl('Z520', '/custom/zones/'),
    '/custom/zones/z520.json',
  );
  assert.equal(
    etcZoneSceneModelUrl('122'),
    `${ETC_ZONE_MODEL_BASE_PATH}/z222.json`,
  );
  assert.equal(
    etcZoneSceneModelUrl('z322.NIF'),
    `${ETC_ZONE_MODEL_BASE_PATH}/z222.json`,
  );
  assert.throws(() => etcZoneSceneModelUrl('999'), /无效/);
  assert.throws(() => etcZoneSceneModelUrl('420'), /无效/);
  assert.equal(
    etcZoneSceneTextureUrl('Z220_07.PNG'),
    `${ETC_ZONE_TEXTURE_BASE_PATH}/z220_07.png`,
  );
  assert.equal(
    etcZoneSceneTextureUrl('Z131_00.PNG'),
    `${ETC_ZONE_TEXTURE_BASE_PATH}/z131_00.png`,
  );
  assert.throws(() => etcZoneSceneTextureUrl('z122_00.png'), /无效/);
  assert.throws(() => etcZoneSceneTextureUrl('z420_00.png'), /无效/);
  assert.throws(() => etcZoneSceneTextureUrl('../z220_07.png'), /无效/);
  assert.equal(resolveInteriorSceneModelId({ zoneId: '320' }), '320');
  assert.equal(resolveInteriorSceneModelId({ id: 'z520' }), '520');
  assert.equal(resolveInteriorSceneModelId({ zoneId: '122' }), '222');
  assert.equal(resolveInteriorSceneModelId({ id: 'z322' }), '222');
  assert.equal(resolveInteriorSceneModelId({ assetZoneId: '222' }), '222');
  assert.equal(resolveInteriorSceneLogicalZoneId({ zoneId: '122' }), '122');
  assert.equal(
    resolveInteriorSceneLogicalZoneId({
      assetZoneId: '222',
      logicalZoneId: '322',
    }),
    '322',
  );
  assert.equal(resolveInteriorSceneModelId({ zoneId: '420' }), null);
  assert.equal(resolveInteriorSceneModelId({ zoneId: '999' }), null);

  const scene = publicWorld(WORLDS.get('220')).interiorScene;
  assert.deepEqual(
    resolveInteriorSceneRenderState(scene, { status: 'loading' }),
    {
      mode: 'fallback',
      zoneId: '220',
      modelId: 'z220',
      reason: 'model-loading',
      partial: false,
    },
  );
  assert.equal(
    resolveInteriorSceneRenderState(scene, {
      status: 'error',
      error: { code: 'ETC_ZONE_MODEL_NOT_FOUND' },
    }).reason,
    'ETC_ZONE_MODEL_NOT_FOUND',
  );
  assert.deepEqual(
    resolveInteriorSceneRenderState(scene, { status: 'ready' }),
    {
      mode: 'model',
      zoneId: '220',
      modelId: 'z220',
      reason: null,
      partial: false,
    },
  );
  assert.deepEqual(
    resolveInteriorSceneRenderState(scene, { status: 'partial' }),
    {
      mode: 'model',
      zoneId: '220',
      modelId: 'z220',
      reason: null,
      partial: true,
    },
  );
  assert.equal(resolveInteriorScenePlacement(scene).authoritativeCollision, false);
  assert.equal(resolveInteriorScenePlacement(scene).reflectionAxis, 'z');
  assert.deepEqual(
    {
      zoneId: resolveInteriorScenePlacement(scene).zoneId,
      logicalZoneId: resolveInteriorScenePlacement(scene).logicalZoneId,
      assetZoneId: resolveInteriorScenePlacement(scene).assetZoneId,
      modelId: resolveInteriorScenePlacement(scene).modelId,
    },
    {
      zoneId: '220',
      logicalZoneId: '220',
      assetZoneId: '220',
      modelId: 'z220',
    },
  );
  const aliasScene = publicWorld(WORLDS.get('122')).interiorScene;
  assert.deepEqual(
    resolveInteriorSceneRenderState(aliasScene, { status: 'ready' }),
    {
      mode: 'model',
      zoneId: '222',
      modelId: 'z222',
      reason: null,
      partial: false,
    },
  );
  const aliasPlacement = resolveInteriorScenePlacement(aliasScene);
  assert.equal(aliasPlacement.zoneId, '222');
  assert.equal(aliasPlacement.logicalZoneId, '122');
  assert.equal(aliasPlacement.assetZoneId, '222');
  assert.equal(aliasPlacement.modelId, 'z222');
  assert.equal(
    resolveInteriorScenePlacement({
      ...scene,
      transform: { ...scene.transform, scale: 0 },
    }),
    null,
  );
  assert.throws(
    () => buildInteriorSceneModelMatrix({ ...scene, transform: null }),
    /表现层变换/,
  );

  for (const zoneId of INTERIOR_ZONE_IDS) {
    const world = WORLDS.get(zoneId);
    const interiorScene = world.interiorScene;
    const matrix = buildInteriorSceneModelMatrix(interiorScene).matrix;
    const expectedMatrix = [
      INTERIOR_SCENE_WORLD_SCALE, 0, 0, 0,
      0, INTERIOR_SCENE_WORLD_SCALE, 0, 0,
      0, 0, -INTERIOR_SCENE_WORLD_SCALE, 0,
      interiorScene.transform.translation.x,
      interiorScene.transform.translation.y,
      interiorScene.transform.translation.z,
      1,
    ];
    expectedMatrix.forEach((value, index) => {
      assertNear(matrix[index], value, 5e-4, `${zoneId} matrix[${index}]`);
    });
  }
});

test('渲染器与 Game App 源码契约覆盖预加载、部分降级、透明 pass、诊断和上下文恢复', () => {
  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const gameScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  for (const [label, pattern] of [
    ['室内模型 URL 常量', /ETC_ZONE_MODEL_BASE_PATH = '\/api\/etc-zone-assets\/zones'/],
    ['室内贴图 URL 常量', /ETC_ZONE_TEXTURE_BASE_PATH = '\/api\/etc-zone-assets\/textures'/],
    ['室内场景下载回调', /fetchEtcZoneScene/],
    ['室内贴图 URL 分支', /texture\.kind === 'etc-zone'[\s\S]*?etcZoneSceneTextureUrl/],
    ['室内模型请求', /function requestInteriorSceneModel\(interiorScene\)/],
    ['室内模型预加载', /function preloadInteriorScene\(/],
    ['室内状态解析', /resolveInteriorSceneRenderState\(\s*interiorScene,\s*record,/],
    ['室内矩阵落位', /buildInteriorSceneModelMatrix\(\s*interiorScene,\s*sourceBounds,/],
    ['室内不透明绘制', /function drawInteriorScene\(cameraEye, viewProjection\)/],
    ['室内透明绘制', /function drawInteriorSceneBlendedPass\(/],
    ['室内部分纹理降级', /record\.status = record\.missingTextures\.length > 0\s*\? 'partial'\s*: 'ready'/],
    ['室内资源诊断', /function interiorSceneAssetState\(\)/],
    ['室内状态进入角色诊断', /interiorSceneModels: interiorState\.models,[\s\S]*?interiorScene: interiorState\.render,/],
    ['室内缓存', /const interiorSceneModelCache = new Map\(\)/],
    ['室内缓存释放', /interiorSceneModelCache\.clear\(\)/],
    ['室内上下文恢复', /for \(const record of interiorSceneModelCache\.values\(\)\) \{\s*if \(record\.status === 'ready' \|\| record\.status === 'partial'\)/],
  ]) {
    assert.match(rendererScript, pattern, label);
  }
  assert.equal(
    (rendererScript.match(/preloadInteriorScene\(\{ awaitLoads: true \}\)/g)
      ?? []).length,
    2,
    '真实地形与 fallback 地形进入路径都必须等待室内场景预加载',
  );
  assert.match(
    rendererScript,
    /measure\('terrain', \(\) => drawTerrain\(frame\.eye, frame\.viewProjection\)\);\s*measure\('interior', \(\) => drawInteriorScene\(frame\.eye, frame\.viewProjection\)\);\s*measure\('environment', \(\) => drawEnvironment\(frame\.eye, frame\.viewProjection\)\);\s*measure\('vegetation', \(\) => drawVegetation\(frame\.eye, frame\.viewProjection\)\);\s*measure\('scatter', \(\) => drawScatter\(frame\.eye, frame\.viewProjection\)\);\s*measure\('props', \(\) => drawVillageProps\(frame\.eye, frame\.viewProjection\)\);\s*measure\('portals', \(\) => drawPortals\(frame\.eye, frame\.viewProjection, timestamp\)\);\s*measure\('actors', \(\) => drawActors\(frame\.eye, frame\.viewProjection, timestamp\)\);\s*measure\('interiorBlended', \(\) => drawInteriorSceneBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('environmentBlended', \(\) => drawEnvironmentBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('vegetationBlended', \(\) => drawVegetationBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('scatterBlended', \(\) => drawScatterBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('propsBlended', \(\) => drawVillagePropBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('portalsBlended', \(\) => drawPortalBlendedPass\(frame\.eye, frame\.viewProjection\)\);/,
    '室内场景应在不透明阶段绘制，并在所有透明对象前完成混合',
  );
  assert.match(
    rendererScript,
    /function drawInteriorScene[\s\S]*?drawCharacterModelPass\(\s*modelEntries,\s*false,/,
    '不透明室内场景应复用真实纹理模型着色器',
  );
  assert.match(
    rendererScript,
    /function drawInteriorSceneBlendedPass[\s\S]*?drawCharacterModelPass\(entries, true,/,
    '透明室内场景应使用独立混合绘制 pass',
  );
  assert.match(
    rendererScript,
    /if \(!layout\.available && hasRenderableInteriorScene\(\)\) \{\s*(?:lastTerrainRenderStats = emptyTerrainRenderStats\(\);\s*)?return;\s*\}/,
    '真实室内场景就绪后应隐藏 fallback 地面网格，避免遮挡负高程楼层',
  );
  assert.match(gameScript, /etcZoneModelBasePath: ETC_ZONE_MODEL_BASE_PATH/);
  assert.match(gameScript, /etcZoneTextureBasePath: ETC_ZONE_TEXTURE_BASE_PATH/);
  assert.match(
    gameScript,
    /const interiorSceneModels = Object\.fromEntries\([\s\S]*?assets\.interiorSceneModels/,
  );
  assert.match(
    gameScript,
    /dataset\.characterAssets = JSON\.stringify\(\{[\s\S]*?interiorSceneModels,[\s\S]*?interiorScene: assets\.interiorScene \?\? null,/,
  );
});
