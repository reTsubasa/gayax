import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeCharacterModelPackage,
  validatePrimitiveGeometry,
} from '../public/character-mesh-format.js';
import {
  ENVIRONMENT_ASSET_PATHS,
  environmentAssetSummary,
  getEnvironmentAssetArchive,
  getEnvironmentAssetManifest,
  getEnvironmentMeshPackage,
  getEnvironmentTexture,
  getEnvironmentZoneLayout,
} from '../src/environment-assets.js';
import {
  GOB_RECORD_BYTES,
  MODERN_ZONE_COMPOSITIONS,
  TOB_RECORD_BYTES,
  buildEnvironmentLayout,
  parseGobBuffer,
  parseTobBuffer,
} from '../src/environment-layout.js';
import {
  ENVIRONMENT_MESH_PACKAGE_FORMAT,
  ENVIRONMENT_WORLD_SCALE,
} from '../src/environment-mesh.js';
import { createApplication } from '../src/server.js';
import { getTobjectsArchiveMetadata } from '../src/tobjects-archive.js';
import { importEnvironment } from '../scripts/import-gayax-environment.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function near(actual, expected, epsilon = 1e-4, label = 'value') {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${label}: expected ${expected}, got ${actual}`,
  );
}

function rawRequest(baseUrl, rawPath, method = 'GET') {
  return fetch(`${baseUrl}${rawPath}`, { method });
}

test('TOB/GOB 布局解析恢复 6 个现代区、旧区边界映射与精确越界记录', () => {
  const layout = buildEnvironmentLayout();
  assert.equal(TOB_RECORD_BYTES, 32);
  assert.equal(GOB_RECORD_BYTES, 28);
  assert.deepEqual(MODERN_ZONE_COMPOSITIONS[399], [300, 301, 302, 303, 304]);
  assert.deepEqual(MODERN_ZONE_COMPOSITIONS[499], [400, 401, 402, 403, 404, 405, 406, 407, 408, 409]);
  assert.equal(MODERN_ZONE_COMPOSITIONS[499].includes(410), false);
  assert.throws(() => parseTobBuffer(Buffer.alloc(31)), /不是 32 字节/);
  assert.throws(() => parseGobBuffer(Buffer.alloc(27)), /不是 28 字节/);

  assert.deepEqual(
    {
      sourceTobFiles: layout.summary.sourceTobFiles,
      sourceTobRecords: layout.summary.sourceTobRecords,
      gobFiles: layout.summary.gobFiles,
      gobComponentRecords: layout.summary.gobComponentRecords,
      gobNonzeroFlagComponents: layout.summary.gobNonzeroFlagComponents,
      modernZones: layout.summary.modernZones,
      modernBuildingRecordsAll: layout.summary.modernBuildingRecordsAll,
      modernBuildingRecordsInBounds: layout.summary.modernBuildingRecordsInBounds,
      modernBuildingRecordsOutOfBounds: layout.summary.modernBuildingRecordsOutOfBounds,
      directBuildingInstancesInBounds: layout.summary.directBuildingInstancesInBounds,
      groupInstancesAll: layout.summary.groupInstancesAll,
      groupInstancesInBounds: layout.summary.groupInstancesInBounds,
      groupComponentRowsAll: layout.summary.groupComponentRowsAll,
      groupComponentRowsInBounds: layout.summary.groupComponentRowsInBounds,
      groupComponentRowsOutOfBounds: layout.summary.groupComponentRowsOutOfBounds,
      referencedUniqueModels: layout.summary.referencedUniqueModels,
      referencedUniqueGroups: layout.summary.referencedUniqueGroups,
    },
    {
      sourceTobFiles: 39,
      sourceTobRecords: 14455,
      gobFiles: 48,
      gobComponentRecords: 963,
      gobNonzeroFlagComponents: 29,
      modernZones: 6,
      modernBuildingRecordsAll: 1107,
      modernBuildingRecordsInBounds: 1098,
      modernBuildingRecordsOutOfBounds: 9,
      directBuildingInstancesInBounds: 796,
      groupInstancesAll: 306,
      groupInstancesInBounds: 302,
      groupComponentRowsAll: 4245,
      groupComponentRowsInBounds: 4186,
      groupComponentRowsOutOfBounds: 59,
      referencedUniqueModels: 240,
      referencedUniqueGroups: 40,
    },
  );
  assert.equal(layout.summary.sourceTobTypeCounts['10'], 636);
  assert.equal(layout.summary.sourceTobTypeCounts['7'], 3488);

  assert.deepEqual(
    Object.fromEntries(
      Object.entries(layout.layoutsByZone).map(([zoneId, zone]) => [
        zoneId,
        {
          raw: zone.rawRecordCount,
          records: zone.buildingRecordCount,
          direct: zone.directBuildingCount,
          groups: zone.groupInstanceCount,
          components: zone.componentCount,
        },
      ]),
    ),
    {
      199: { raw: 4623, records: 307, direct: 298, groups: 9, components: 145 },
      299: { raw: 3875, records: 384, direct: 367, groups: 17, components: 292 },
      399: { raw: 1701, records: 156, direct: 49, groups: 107, components: 2082 },
      410: { raw: 30, records: 8, direct: 0, groups: 8, components: 72 },
      499: { raw: 2519, records: 163, direct: 73, groups: 90, components: 1097 },
      599: { raw: 524, records: 80, direct: 9, groups: 71, components: 498 },
    },
  );
  assert.deepEqual(
    layout.outOfBoundsRecords.map((record) => (
      [record.modernZoneId, record.sourceZoneId, record.recordIndex, record.type, record.id]
    )),
    [
      [299, 201, 999, 100, 6],
      [299, 201, 1000, 100, 22],
      [299, 202, 604, 100, 12],
      [299, 202, 605, 100, 10],
      [399, 302, 230, 2, 43],
      [399, 302, 231, 2, 43],
      [399, 302, 232, 2, 68],
      [399, 302, 233, 2, 43],
      [399, 302, 234, 2, 43],
    ],
  );
  assert.equal(
    layout.outOfBoundsRecords.every(
      (record) => record.status === 'OUT_OF_MODERN_BOUNDS',
    ),
    true,
  );

  const sample = layout.layoutsByZone['199'].records.find(
    (record) => record.sourceZoneId === 101 && record.recordIndex === 20,
  );
  assert.equal(sample.assetId, 'building-ge-tru-ston02');
  near(sample.coordinate.serverWorldX, -9114.75, 1e-4, 'serverWorldX');
  near(sample.coordinate.serverWorldY, 42815.95, 1e-4, 'serverWorldY');
  near(sample.coordinate.sourceLocalX, 885.25, 1e-4, 'sourceLocalX');
  near(sample.coordinate.sourceLocalY, 315.95, 1e-4, 'sourceLocalY');
  near(sample.coordinate.modernLocalX, 885.25, 1e-4, 'modernLocalX');
  near(sample.coordinate.modernLocalY, 12815.95, 1e-4, 'modernLocalY');
  near(sample.derivedTransform.yawRadians, -0.725, 1e-6, 'yaw');
  near(sample.derivedTransform.scale, 0.81, 1e-6, 'scale');

  const guild = layout.layoutsByZone['410'].records.find(
    (record) => record.assetId === 'group-guild-01',
  );
  assert.equal(guild.components.length, 15);
  assert.deepEqual(guild.components[0].localMatrix, [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
  assert.deepEqual(guild.components[1].localMatrix, [
    1, 0, 0, -2121,
    0, 1, 0, -218,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);

  const house03 = layout.layoutsByZone['399'].records.find(
    (record) => record.assetId === 'group-el-house03',
  );
  assert.deepEqual(house03.group.tableRowIds, [4, 5]);
  assert.equal(house03.group.componentCount, 46);
  assert.equal(
    layout.groups.find((group) => group.assetId === 'group-el-house03')
      .tableRowIds.length,
    2,
  );
  assert.equal(
    layout.layoutsByZone['399'].records.some(
      (record) => record.sourceZoneId === 300,
    ),
    true,
  );
  assert.equal(layout.unresolvedReferences.length, 0);
  assert.equal(layout.gobFailures.length, 0);
});

test('环境归档全部真实网格/贴图闭包可解码，并保留失败与贴图碰撞边界', () => {
  const layout = buildEnvironmentLayout();
  const archive = getEnvironmentAssetArchive();
  const manifest = getEnvironmentAssetManifest();
  const archiveBytes = fs.readFileSync(ENVIRONMENT_ASSET_PATHS.archive);
  const manifestBytes = fs.readFileSync(ENVIRONMENT_ASSET_PATHS.manifest);
  const summary = environmentAssetSummary();

  assert.equal(archive.schema, 1);
  assert.equal(archive.status, 'ready');
  assert.equal(archive.source, 'client-tob-gob-tobjects-original-layout');
  assert.equal(archive.packageFormat, ENVIRONMENT_MESH_PACKAGE_FORMAT);
  assert.equal('generatedAt' in archive, false);
  assert.equal('generatedAt' in manifest, false);
  assert.equal(manifest.output, 'imports/gayax-environment.json');
  assert.equal(manifest.outputBytes, archiveBytes.length);
  assert.equal(manifest.outputSha256, sha256(archiveBytes));
  assert.equal(manifestBytes.toString('utf8'), `${JSON.stringify(manifest, null, 2)}\n`);
  assert.deepEqual(summary.summary, archive.summary);
  assert.deepEqual(summary.layoutsByZone, archive.layoutsByZone);

  assert.deepEqual(
    {
      assets: archive.summary.assets,
      modelAssets: archive.summary.modelAssets,
      groupAssets: archive.summary.groupAssets,
      vegetationAssets: archive.summary.vegetationAssets,
      buildingAssets: archive.summary.buildingAssets,
      failedModelAssets: archive.summary.failedModelAssets,
      failedGroupAssets: archive.summary.failedGroupAssets,
      failedVegetationAssets: archive.summary.failedVegetationAssets,
      textures: archive.summary.textures,
      outputShapes: archive.summary.outputShapes,
      sourceShapes: archive.summary.sourceShapes,
      skippedUntexturedShapes: archive.summary.skippedUntexturedShapes,
      materialColoredShapes: archive.summary.materialColoredShapes,
      vertices: archive.summary.vertices,
      triangles: archive.summary.triangles,
      failedMeshComponents: archive.summary.failedMeshComponents,
    },
    {
      assets: 364,
      modelAssets: 238,
      groupAssets: 40,
      vegetationAssets: 86,
      buildingAssets: 278,
      failedModelAssets: 2,
      failedGroupAssets: 0,
      failedVegetationAssets: 0,
      textures: 727,
      outputShapes: 7211,
      sourceShapes: 36832,
      skippedUntexturedShapes: 29621,
      materialColoredShapes: 405,
      vertices: 593983,
      triangles: 432642,
      failedMeshComponents: 1,
    },
  );
  assert.equal(archive.placementStatus.originalLayoutRecovered, true);
  assert.equal(archive.placementStatus.collisionApplied, false);
  assert.equal(archive.placementStatus.elevationAuthoritative, false);
  assert.equal(archive.outOfBoundsRecords.length, 9);

  const tobjects = getTobjectsArchiveMetadata();
  for (const pkg of archive.packages) {
    const sourcePackage = tobjects.packages.find(
      (candidate) => candidate.key === pkg.key,
    );
    assert.ok(sourcePackage, pkg.key);
    assert.equal(pkg.path, sourcePackage.path);
    assert.equal(pkg.bytes, sourcePackage.bytes);
    assert.equal(pkg.sha256, sourcePackage.sha256);
    assert.equal(pkg.entryCount, sourcePackage.entryCount);
  }

  const assetIds = new Set(archive.assets.map((asset) => asset.id));
  assert.equal(assetIds.size, archive.assets.length);
  for (const zone of Object.values(archive.layoutsByZone)) {
    for (const record of zone.records) {
      assert.ok(assetIds.has(record.assetId), record.assetId);
      assert.equal(record.inModernBounds, true);
      assert.equal(record.status, 'IN_MODERN_BOUNDS');
      assert.equal(record.components.length, record.group?.componentCount ?? 0);
    }
  }
  const tent02 = archive.assets.find((asset) => asset.id === 'group-el-tent02');
  assert.equal(tent02.summary.failedComponents, 1);
  assert.equal(tent02.source.failedComponents[0].entryName, '/ge_partizan02.NIF');
  assert.match(tent02.source.failedComponents[0].error, /块表数量不匹配/);

  assert.deepEqual(
    archive.failures.meshFailures.map((failure) => failure.assetId).sort(),
    ['object-ge-fire02', 'object-ge-partizan02'],
  );
  const partizan = archive.failures.meshFailures.find(
    (failure) => failure.assetId === 'object-ge-partizan02',
  );
  assert.equal(partizan.failedComponents.length, 1);

  for (const recoveredId of [
    'building-es-titan-bottom',
    'object-el-chair-a',
    'object-el-desk',
    'object-ge-basket01',
    'special-ge-fence01',
    'special-ge-fence02',
  ]) {
    const recovered = archive.assets.find((asset) => asset.id === recoveredId);
    assert.ok(recovered, recoveredId);
    assert.ok(recovered.summary.outputShapes > 0, recoveredId);
  }

  const textureNames = new Set(archive.textures.map((texture) => texture.fileName));
  assert.equal(textureNames.size, archive.summary.textures);
  for (const texture of archive.textures) {
    assert.match(texture.fileName, /^[a-z0-9][a-z0-9_.-]*\.png$/);
    assert.ok(texture.url.startsWith('/api/environment-assets/textures/'));
    const filePath = path.join(projectRoot, texture.path);
    const bytes = fs.readFileSync(filePath);
    assert.equal(bytes.length, texture.bytes);
    assert.equal(sha256(bytes), texture.sha256);
    assert.deepEqual(bytes.subarray(0, 8), PNG_SIGNATURE);
  }
  assert.deepEqual(
    fs.readdirSync(
      path.join(projectRoot, 'imports', 'gayax-environment-assets', 'textures'),
    ).sort(),
    archive.textures.map((texture) => texture.fileName).sort(),
  );

  const basketObject = archive.assets.find(
    (asset) => asset.id === 'object-ge-basket01',
  );
  const basketSpecial = archive.assets.find(
    (asset) => asset.id === 'special-ge-basket01',
  );
  assert.equal(basketObject.textures[0].fileName, 'ge_basket01_00.png');
  assert.equal(
    basketSpecial.textures[0].fileName,
    'specialspng__ge_basket01_00.png',
  );
  assert.notEqual(
    basketObject.textures[0].sha256,
    basketSpecial.textures[0].sha256,
  );
  assert.equal(
    getEnvironmentTexture('specialspng__ge_basket01_00.png').sourcePackage,
    'specialsPng',
  );
  assert.equal(getEnvironmentTexture('ge_basket01_00.png').sourcePackage, 'objectsPng');
  assert.equal(getEnvironmentTexture('../ge_basket01_00.png'), null);
  assert.equal(getEnvironmentTexture('missing.png'), null);

  let totalVertices = 0;
  let totalTriangles = 0;
  let totalPrimitives = 0;
  for (const asset of archive.assets) {
    assert.equal(asset.meshUrl, `/api/environment-assets/meshes/${asset.id}.json`);
    const meshPath = path.join(projectRoot, asset.meshPath);
    const meshBytes = fs.readFileSync(meshPath);
    assert.equal(meshBytes.length, asset.meshBytes);
    assert.equal(sha256(meshBytes), asset.meshSha256);
    const mesh = getEnvironmentMeshPackage(asset.id);
    assert.deepEqual(mesh, readJson(meshPath));
    assert.equal(mesh.category, 'environment');
    assert.equal(mesh.packageFormat, ENVIRONMENT_MESH_PACKAGE_FORMAT);
    assert.equal(mesh.recommendedScale, ENVIRONMENT_WORLD_SCALE);
    assert.equal(mesh.placementStatus.collisionApplied, false);
    assert.equal(mesh.coordinateSystem.clientUnitsPerWorldUnit, 20);
    assert.equal(mesh.coordinateSystem.worldScale, 0.05);
    const decoded = decodeCharacterModelPackage(mesh);
    for (const primitive of decoded.lods[0].primitives) {
      const valid = validatePrimitiveGeometry(primitive, primitive.geometry);
      assert.equal(valid.vertexCount, primitive.vertexCount);
      assert.equal(valid.triangleCount, primitive.triangleCount);
      totalVertices += valid.vertexCount;
      totalTriangles += valid.triangleCount;
      totalPrimitives += 1;
      if (primitive.materialOnly) {
        assert.equal(primitive.texture, null);
        assert.ok(Array.isArray(primitive.material.diffuse));
        assert.equal(primitive.material.diffuse.length, 3);
      } else {
        assert.ok(textureNames.has(primitive.texture.fileName));
        assert.equal(
          primitive.texture.id,
          primitive.texture.fileName.replace(/\.png$/i, ''),
        );
      }
    }
    for (const texture of asset.textures) {
      assert.ok(textureNames.has(texture.fileName));
    }
    assert.equal(mesh.bounds.min[1], 0);
  }
  assert.equal(totalVertices, archive.summary.vertices);
  assert.equal(totalTriangles, archive.summary.triangles);
  assert.equal(totalPrimitives, archive.summary.outputShapes);

  const house = getEnvironmentMeshPackage('group-el-house01');
  assert.equal(house.source.kind, 'building-group');
  assert.equal(house.summary.sourceComponents, 26);
  assert.equal(house.summary.renderedComponents, 26);
  assert.deepEqual(house.coordinateSystem.normalization, {
    policy: 'preserve-xz-bottom-y',
    translation: [0, 364.582, 0],
  });
  const houseComponentIndices = new Set(
    house.lods[0].primitives.map((primitive) => primitive.componentIndex),
  );
  assert.equal(house.lods[0].primitives[0].componentIndex, 0);
  assert.equal(houseComponentIndices.has(1), true);
  assert.equal(getEnvironmentMeshPackage('../group-el-house01'), null);
  assert.equal(getEnvironmentMeshPackage('group-missing'), null);
  assert.equal(getEnvironmentZoneLayout('199').zoneId, 199);
  assert.equal(getEnvironmentZoneLayout('410').sourceZoneIds[0], 410);
  assert.equal(getEnvironmentZoneLayout('120'), null);
  assert.equal(getEnvironmentZoneLayout('../199'), null);
  assert.deepEqual(layout.models.length, archive.summary.referencedUniqueModels);
});

test('环境资源 API 按白名单提供 manifest、分区布局、真实网格与 PNG', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await rawRequest(
      baseUrl,
      '/api/environment-assets/manifest',
    );
    assert.equal(manifestResponse.status, 200);
    assert.equal(
      manifestResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(
      manifestResponse.headers.get('cache-control'),
      'public, max-age=300',
    );
    const manifestBytes = Buffer.from(await manifestResponse.arrayBuffer());
    assert.equal(
      Number(manifestResponse.headers.get('content-length')),
      manifestBytes.length,
    );
    const manifest = JSON.parse(manifestBytes.toString('utf8'));
    assert.equal(manifest.status, 'ready');
    assert.equal(manifest.summary.assets, 364);
    assert.equal(manifest.summary.modernBuildingRecordsInBounds, 1098);
    assert.equal(manifest.layoutsByZone['199'].directBuildingCount, 298);
    assert.equal(manifest.outOfBoundsRecords.length, 9);
    assert.equal(manifest.placementStatus.originalLayoutRecovered, true);

    const manifestHead = await rawRequest(
      baseUrl,
      '/api/environment-assets/manifest',
      'HEAD',
    );
    assert.equal(manifestHead.status, 200);
    assert.equal(
      Number(manifestHead.headers.get('content-length')),
      manifestBytes.length,
    );
    assert.equal((await manifestHead.arrayBuffer()).byteLength, 0);

    const layoutResponse = await fetch(
      `${baseUrl}/api/environment-assets/layouts/199.json`,
    );
    assert.equal(layoutResponse.status, 200);
    const layout = await layoutResponse.json();
    assert.equal(layout.zoneId, 199);
    assert.equal(layout.sourceZoneIds.length, 5);
    assert.equal(layout.directBuildingCount, 298);
    assert.equal(layout.records.some((record) => record.assetId === 'building-ge-tru-ston02'), true);

    const meshResponse = await fetch(
      `${baseUrl}/api/environment-assets/meshes/group-el-house01.json`,
    );
    assert.equal(meshResponse.status, 200);
    assert.equal(
      meshResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(
      meshResponse.headers.get('cache-control'),
      'public, max-age=3600',
    );
    const meshBytes = Buffer.from(await meshResponse.arrayBuffer());
    assert.equal(Number(meshResponse.headers.get('content-length')), meshBytes.length);
    const mesh = JSON.parse(meshBytes.toString('utf8'));
    assert.equal(mesh.id, 'group-el-house01');
    assert.equal(mesh.category, 'environment');
    assert.equal(mesh.packageFormat, ENVIRONMENT_MESH_PACKAGE_FORMAT);
    assert.equal(decodeCharacterModelPackage(mesh).lods[0].primitives.length, 56);

    const meshHead = await fetch(
      `${baseUrl}/api/environment-assets/meshes/group-el-house01.json`,
      { method: 'HEAD' },
    );
    assert.equal(meshHead.status, 200);
    assert.equal(Number(meshHead.headers.get('content-length')), meshBytes.length);
    assert.equal((await meshHead.arrayBuffer()).byteLength, 0);

    for (const textureName of [
      'es_bottle01_00.png',
      'specialspng__ge_basket01_00.png',
    ]) {
      const textureResponse = await fetch(
        `${baseUrl}/api/environment-assets/textures/${textureName}`,
      );
      assert.equal(textureResponse.status, 200, textureName);
      assert.equal(textureResponse.headers.get('content-type'), 'image/png');
      assert.equal(
        textureResponse.headers.get('cache-control'),
        'public, max-age=3600',
      );
      const bytes = Buffer.from(await textureResponse.arrayBuffer());
      assert.equal(Number(textureResponse.headers.get('content-length')), bytes.length);
      assert.deepEqual(bytes.subarray(0, 8), PNG_SIGNATURE);
      const head = await fetch(
        `${baseUrl}/api/environment-assets/textures/${textureName}`,
        { method: 'HEAD' },
      );
      assert.equal(head.status, 200);
      assert.equal(Number(head.headers.get('content-length')), bytes.length);
      assert.equal((await head.arrayBuffer()).byteLength, 0);
    }

    const missingMesh = await fetch(
      `${baseUrl}/api/environment-assets/meshes/group-missing.json`,
    );
    assert.equal(missingMesh.status, 404);
    assert.equal(
      (await missingMesh.json()).error.code,
      'ENVIRONMENT_MESH_NOT_FOUND',
    );
    const missingLayout = await fetch(
      `${baseUrl}/api/environment-assets/layouts/120.json`,
    );
    assert.equal(missingLayout.status, 404);
    assert.equal(
      (await missingLayout.json()).error.code,
      'ENVIRONMENT_LAYOUT_NOT_FOUND',
    );
    const missingTexture = await fetch(
      `${baseUrl}/api/environment-assets/textures/missing.png`,
    );
    assert.equal(missingTexture.status, 404);
    assert.equal(
      (await missingTexture.json()).error.code,
      'ENVIRONMENT_TEXTURE_NOT_FOUND',
    );
    const traversal = await rawRequest(
      baseUrl,
      '/api/environment-assets/textures/..%2F..%2Fpackage.json',
    );
    assert.equal(traversal.status, 404);
  } finally {
    await app.close();
  }
});

test('环境导入器在空输出目录中保持字节级确定性', () => {
  const outputRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-environment-import-'),
  );
  const resolvedOutputRoot = path.resolve(outputRoot);
  try {
    const imported = importEnvironment({ outputProjectRoot: resolvedOutputRoot });
    assert.equal(imported.manifest.outputSha256, sha256(imported.archiveBytes));
    assert.equal(
      imported.manifest.outputSha256,
      getEnvironmentAssetManifest().outputSha256,
    );
    assert.equal(
      sha256(imported.manifestBytes),
      sha256(fs.readFileSync(ENVIRONMENT_ASSET_PATHS.manifest)),
    );
    const tempArchive = fs.readFileSync(
      path.join(resolvedOutputRoot, 'imports', 'gayax-environment.json'),
    );
    assert.deepEqual(
      tempArchive,
      fs.readFileSync(ENVIRONMENT_ASSET_PATHS.archive),
    );
    assert.equal(
      fs.readdirSync(
        path.join(
          resolvedOutputRoot,
          'imports',
          'gayax-environment-assets',
          'meshes',
        ),
      ).length,
      364,
    );
    assert.equal(
      fs.readdirSync(
        path.join(
          resolvedOutputRoot,
          'imports',
          'gayax-environment-assets',
          'textures',
        ),
      ).length,
      727,
    );
  } finally {
    const resolvedTemp = path.resolve(outputRoot);
    const resolvedSystemTemp = path.resolve(os.tmpdir());
    if (resolvedTemp.startsWith(`${resolvedSystemTemp}${path.sep}`)) {
      fs.rmSync(resolvedTemp, { recursive: true, force: true });
    }
  }
});
