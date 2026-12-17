import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeCharacterModelPackage,
  decodePrimitiveGeometry,
  validatePrimitiveGeometry,
} from '../public/character-mesh-format.js';
import {
  VILLAGE_PROP_MESH_BASE_PATH as RENDERER_VILLAGE_PROP_MESH_BASE_PATH,
  VILLAGE_PROP_TEXTURE_BASE_PATH as RENDERER_VILLAGE_PROP_TEXTURE_BASE_PATH,
  buildActorModelMatrix,
  buildCharacterModelRenderData,
} from '../public/world-renderer.js';
import {
  VILLAGE_PROP_MESH_BASE_PATH,
  VILLAGE_PROP_TEXTURE_BASE_PATH,
  buildVillagePropModelMatrix,
  resolveVillagePropPlacement,
  resolveVillagePropRenderState,
  villagePropMeshUrl,
  villagePropTextureUrl,
} from '../public/village-prop-format.js';
import { GAYAX_PLAYABLE_ZONE_IDS } from '../src/game-data.js';
import { createApplication } from '../src/server.js';
import { getTobjectsArchiveMetadata } from '../src/tobjects-archive.js';
import {
  VILLAGE_PROP_ASSET_PATHS,
  getVillagePropAssetManifest,
  getVillagePropMeshPackage,
  getVillagePropTexture,
  villagePropAssetSummary,
} from '../src/village-prop-assets.js';
import {
  VILLAGE_PROP_ASSET_SPECS,
  getVillagePropAssetSpec,
} from '../src/village-prop-catalog.js';
import {
  VILLAGE_PROP_JOIN_STATUS,
  VILLAGE_PROP_PACKAGE_FORMAT,
  VILLAGE_PROP_PLACEMENT_SOURCE,
} from '../src/village-prop-mesh.js';
import {
  STARTER_VILLAGE_PROP_LAYOUTS,
  buildStarterVillageProps,
} from '../src/village-prop-placement.js';
import {
  WORLDS,
  canOccupy,
  publicWorld,
  worldSummary,
} from '../src/worlds.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from '../scripts/grs.js';
import { importVillageProps } from '../scripts/import-gayax-village-props.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function near(actual, expected, epsilon = 0.002) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

function listRelativeFiles(root) {
  const files = [];
  const visit = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
      } else {
        files.push(path.relative(root, fullPath).replaceAll('\\', '/'));
      }
    }
  };
  visit(root);
  return files.sort();
}

test('三村陈设 manifest 与全部网格/PNG 闭包可解码，且严格绑定真实 TObjects 来源和 join 未决边界', () => {
  const manifest = getVillagePropAssetManifest();
  const summary = villagePropAssetSummary();
  const archive = getTobjectsArchiveMetadata();

  assert.equal(manifest.schema, 1);
  assert.equal(manifest.status, 'ready');
  assert.equal(manifest.source, 'client-grs-tobjects-resources');
  assert.equal(manifest.packageFormat, VILLAGE_PROP_PACKAGE_FORMAT);
  assert.deepEqual(manifest.placementStatus, {
    source: VILLAGE_PROP_PLACEMENT_SOURCE,
    objectSpawnJoinStatus: VILLAGE_PROP_JOIN_STATUS,
    assetOrigin: 'client-tobjects-original',
    originalLayoutRecovered: false,
    collisionApplied: false,
  });
  assert.deepEqual(summary.placementStatus, manifest.placementStatus);
  assert.equal(manifest.summary.assets, 14);
  assert.equal(manifest.summary.sourcePackages, 4);
  assert.equal(manifest.summary.textures, 35);
  assert.equal(manifest.summary.sourceShapes, 533);
  assert.equal(manifest.summary.outputShapes, 89);
  assert.equal(manifest.summary.skippedUntexturedShapes, 444);
  assert.equal(manifest.summary.vertices, 6135);
  assert.equal(manifest.summary.triangles, 5475);
  assert.deepEqual(
    manifest.assets.map((asset) => asset.id),
    VILLAGE_PROP_ASSET_SPECS.map((spec) => spec.assetId),
  );
  assert.equal(manifest.packages.length, 4);
  assert.equal(
    Object.hasOwn(manifest, 'generatedAt'),
    false,
    'manifest 必须保持确定性，不写入时间戳',
  );

  for (const pkg of manifest.packages) {
    const archivePackage = archive.packages.find((candidate) => candidate.key === pkg.key);
    assert.ok(archivePackage, `${pkg.key} 必须存在于 TObjects 归档`);
    assert.equal(pkg.path, archivePackage.path);
    assert.equal(pkg.bytes, archivePackage.bytes);
    assert.equal(pkg.sha256, archivePackage.sha256);
    assert.equal(pkg.entryCount, archivePackage.entryCount);
  }

  const manifestTextures = new Map(
    manifest.textures.map((texture) => [texture.fileName, texture]),
  );
  assert.equal(manifestTextures.size, manifest.summary.textures);
  for (const texture of manifest.textures) {
    assert.match(texture.fileName, /^[a-z0-9][a-z0-9_.-]*\.png$/);
    assert.ok(texture.url.startsWith('/api/village-prop-assets/textures/'));
    const filePath = path.join(projectRoot, texture.path);
    const bytes = fs.readFileSync(filePath);
    assert.equal(bytes.length, texture.bytes);
    assert.equal(sha256(bytes), texture.sha256);
    assert.deepEqual(bytes.subarray(0, 8), PNG_SIGNATURE);
    const archivePackage = archive.packages.find(
      (candidate) => candidate.key === texture.sourcePackage,
    );
    const archiveEntry = archivePackage.entries.find(
      (entry) => entry.name === texture.sourceEntryName,
    );
    assert.equal(texture.sourcePath, archivePackage.path);
    assert.equal(texture.bytes, archiveEntry.bytes);
    assert.equal(texture.sha256, archiveEntry.sha256);
  }
  assert.equal(getVillagePropTexture('es_stall01_00.png').bytes, 5729);
  assert.equal(getVillagePropTexture('../es_stall01_00.png'), null);
  assert.equal(getVillagePropTexture('missing.png'), null);

  let totalVertices = 0;
  let totalTriangles = 0;
  for (const asset of manifest.assets) {
    const catalog = getVillagePropAssetSpec(asset.id);
    assert.ok(catalog);
    assert.equal(asset.displayName, catalog.displayName);
    assert.equal(asset.recommendedScale, catalog.recommendedScale);
    assert.equal(asset.footprintRadius, catalog.footprintRadius);
    assert.equal(asset.meshUrl, `/api/village-prop-assets/meshes/${asset.id}.json`);
    const meshPath = path.join(projectRoot, asset.meshPath);
    const meshBytes = fs.readFileSync(meshPath);
    assert.equal(meshBytes.length, asset.meshBytes);
    assert.equal(sha256(meshBytes), asset.meshSha256);
    const mesh = getVillagePropMeshPackage(asset.id);
    assert.deepEqual(mesh, readJson(meshPath));
    assert.equal(mesh.category, 'village-prop');
    assert.equal(mesh.packageFormat, VILLAGE_PROP_PACKAGE_FORMAT);
    assert.equal(mesh.source.entryName, asset.source.entryName);
    assert.equal(mesh.source.entrySha256, asset.source.entrySha256);
    assert.equal(mesh.source.objectSpawnJoinStatus, VILLAGE_PROP_JOIN_STATUS);
    assert.equal(mesh.placementStatus.objectSpawnJoinStatus, VILLAGE_PROP_JOIN_STATUS);
    assert.equal(mesh.placementStatus.source, VILLAGE_PROP_PLACEMENT_SOURCE);
    assert.equal(mesh.placementStatus.assetOrigin, 'client-tobjects-original');
    assert.equal(mesh.limitations.length >= 3, true);

    const archivePackage = archive.packages.find(
      (candidate) => candidate.key === asset.source.packageKey,
    );
    const archiveEntry = archivePackage.entries.find(
      (entry) => entry.name === asset.source.entryName,
    );
    assert.equal(asset.source.packageSha256, archivePackage.sha256);
    assert.equal(asset.source.entryBytes, archiveEntry.bytes);
    assert.equal(asset.source.entrySha256, archiveEntry.sha256);

    near(mesh.bounds.min[1], 0);
    near(mesh.bounds.min[0] + mesh.bounds.max[0], 0);
    near(mesh.bounds.min[2] + mesh.bounds.max[2], 0);
    assert.ok(mesh.bounds.size[0] > 0 && mesh.bounds.size[1] > 0 && mesh.bounds.size[2] > 0);

    const decoded = decodeCharacterModelPackage(mesh);
    const renderData = buildCharacterModelRenderData(decoded, {
      includeAllPrimitives: true,
    });
    assert.equal(renderData.category, 'village-prop');
    assert.equal(renderData.batches.length >= 1, true);
    assert.equal(renderData.vertexCount, mesh.summary.vertexCount);
    assert.equal(renderData.triangleCount, mesh.summary.triangleCount);
    assert.equal(renderData.primitiveCount, mesh.summary.outputShapes);
    assert.equal(renderData.textures.length, mesh.textures.length);
    for (const batch of renderData.batches) {
      assert.ok(batch.vertexCount <= 65535);
      assert.ok(batch.triangleCount > 0);
      assert.equal(batch.subPrimitives.every((sub) => !sub.skinned), true);
      assert.equal(batch.texture.kind, 'village-prop');
      assert.equal(
        batch.texture.url,
        `/api/village-prop-assets/textures/${batch.texture.fileName}`,
      );
      assert.ok(manifestTextures.has(batch.texture.fileName));
    }
    for (const [index, primitive] of decoded.lods[0].primitives.entries()) {
      const rawPrimitive = mesh.lods[0].primitives[index];
      assert.equal(primitive.group, 'village-prop');
      assert.equal(primitive.sourceSkinned, false);
      assert.equal(primitive.alpha.test, Boolean(primitive.alpha.test));
      const rawGeometry = decodePrimitiveGeometry(rawPrimitive);
      const verified = validatePrimitiveGeometry(rawPrimitive, rawGeometry);
      assert.equal(verified.vertexCount, primitive.vertexCount);
      assert.equal(verified.triangleCount, primitive.triangleCount);
    }
    const textureNames = new Set(mesh.textures.map((texture) => texture.fileName));
    for (const texture of mesh.textures) {
      assert.equal(manifestTextures.has(texture.fileName), true);
      assert.equal(texture.url, `/api/village-prop-assets/textures/${texture.fileName}`);
    }
    assert.equal(textureNames.size, mesh.summary.textureCount);
    totalVertices += mesh.summary.vertexCount;
    totalTriangles += mesh.summary.triangleCount;
  }
  assert.equal(totalVertices, manifest.summary.vertices);
  assert.equal(totalTriangles, manifest.summary.triangles);
  assert.equal(getVillagePropMeshPackage('not-an-asset'), null);
  assert.equal(getVillagePropMeshPackage('../manifest'), null);

  const sample = manifest.assets.find((asset) => asset.id === 'es-stall-01');
  const samplePackage = readGrsFile(path.join(clientDir, sample.source.path));
  const sampleSourceEntry = samplePackage.index.entries.find(
    (entry) => entry.name === sample.source.entryName,
  );
  const decodedNif = decodeGrsResource(
    samplePackage.buffer,
    samplePackage.index,
    sampleSourceEntry,
    createKeyStream(),
  );
  assert.equal(decodedNif.length, sample.source.entryBytes);
  assert.equal(sha256(decodedNif), sample.source.entrySha256);

  const texture = getVillagePropTexture('es_stall01_00.png');
  const texturePackage = readGrsFile(path.join(clientDir, texture.sourcePath));
  const textureEntry = texturePackage.index.entries.find(
    (entry) => entry.name === texture.sourceEntryName,
  );
  const decodedTexture = decodeGrsResource(
    texturePackage.buffer,
    texturePackage.index,
    textureEntry,
    createKeyStream(),
  );
  assert.equal(sha256(decodedTexture), texture.sha256);
});

test('临时根重复导入与正式三村陈设产物逐字节一致', () => {
  const formalManifest = fs.readFileSync(VILLAGE_PROP_ASSET_PATHS.manifest);
  const formalFiles = listRelativeFiles(VILLAGE_PROP_ASSET_PATHS.archiveRoot);
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-village-props-'));
  try {
    const result = importVillageProps({
      clientDir,
      outputProjectRoot: tempRoot,
    });
    const tempManifestPath = path.join(
      tempRoot,
      'imports',
      'gayax-village-props.manifest.json',
    );
    const tempManifest = fs.readFileSync(tempManifestPath);
    assert.equal(sha256(tempManifest), sha256(formalManifest));
    assert.equal(result.manifestBytes.equals(formalManifest), true);
    assert.equal(
      result.manifestSha256,
      sha256(formalManifest),
    );
    const tempFiles = listRelativeFiles(
      path.join(tempRoot, 'imports', 'gayax-village-props'),
    );
    assert.deepEqual(tempFiles, formalFiles);
    for (const relativeFile of formalFiles) {
      const formal = fs.readFileSync(
        path.join(VILLAGE_PROP_ASSET_PATHS.archiveRoot, relativeFile),
      );
      const temporary = fs.readFileSync(
        path.join(tempRoot, 'imports', 'gayax-village-props', relativeFile),
      );
      assert.equal(
        sha256(temporary),
        sha256(formal),
        `${relativeFile} 应可逐字节复现`,
      );
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('陈设运行时格式严格校验 URL/矩阵，并把地形未就绪、加载失败与可用模型显式区分', () => {
  assert.equal(
    villagePropMeshUrl('Ge-House-Small-01'),
    `${VILLAGE_PROP_MESH_BASE_PATH}/ge-house-small-01.json`,
  );
  assert.equal(
    villagePropMeshUrl('es-stall-01', '/custom/meshes/'),
    '/custom/meshes/es-stall-01.json',
  );
  assert.throws(() => villagePropMeshUrl('../secret'), /无效的陈设资产 ID/);
  assert.throws(() => villagePropMeshUrl('bad/id'), /无效的陈设资产 ID/);
  assert.equal(
    villagePropTextureUrl('Ge_1Buil_S01_00.PNG'),
    `${VILLAGE_PROP_TEXTURE_BASE_PATH}/ge_1buil_s01_00.png`,
  );
  assert.equal(
    villagePropTextureUrl('es_stall01_00.png', '/custom/textures'),
    '/custom/textures/es_stall01_00.png',
  );
  for (const invalid of ['../a.png', 'a/b.png', 'a..b.png', 'bad.gif', '']) {
    assert.throws(
      () => villagePropTextureUrl(invalid),
      /无效的陈设纹理文件名/,
    );
  }

  const prop = {
    assetId: 'es-stall-01',
    x: 1200,
    y: 3400,
    yaw: 0.42,
    scale: 0.6,
    source: 'web-replica-temporary',
    placementSource: 'web-replica-temporary',
    objectSpawnJoinStatus: 'TOBJECTS_JOIN_UNRESOLVED',
  };
  const bounds = {
    min: [-265.977, -12, -196.957],
    max: [265.977, 478.309, 196.957],
    size: [531.955, 490.309, 393.914],
  };
  const placement = resolveVillagePropPlacement(prop, bounds);
  assert.equal(placement.scale, 0.6);
  assert.equal(placement.yaw, 0.42);
  assert.equal(placement.groundOffset, 12);
  assert.equal(placement.source, 'web-replica-temporary');
  assert.equal(placement.objectSpawnJoinStatus, 'TOBJECTS_JOIN_UNRESOLVED');
  const built = buildVillagePropModelMatrix(prop, {
    elevation: 55,
    bounds,
  });
  const actorMatrix = buildActorModelMatrix({
    x: prop.x,
    y: 55,
    z: prop.y,
    yaw: prop.yaw,
    scale: prop.scale,
    groundOffset: 12,
  });
  assert.deepEqual(Array.from(built.matrix), Array.from(actorMatrix));

  const readyRecord = {
    status: 'ready',
    gpu: { batches: [{ indexCount: 12 }] },
  };
  assert.deepEqual(
    resolveVillagePropRenderState(prop, readyRecord, 55),
    { mode: 'model', assetId: 'es-stall-01', reason: null },
  );
  assert.deepEqual(
    resolveVillagePropRenderState(prop, readyRecord, null),
    { mode: 'skip', assetId: 'es-stall-01', reason: 'terrain-not-ready' },
  );
  assert.deepEqual(
    resolveVillagePropRenderState(prop, { status: 'loading' }, 55),
    { mode: 'skip', assetId: 'es-stall-01', reason: 'model-loading' },
  );
  assert.deepEqual(
    resolveVillagePropRenderState(
      prop,
      { status: 'error', error: { code: 'VILLAGE_PROP_MESH_FETCH_FAILED' } },
      55,
    ),
    {
      mode: 'skip',
      assetId: 'es-stall-01',
      reason: 'VILLAGE_PROP_MESH_FETCH_FAILED',
    },
  );
  assert.deepEqual(
    resolveVillagePropRenderState(prop, null, 55),
    { mode: 'skip', assetId: 'es-stall-01', reason: 'model-not-requested' },
  );
  assert.deepEqual(
    resolveVillagePropRenderState({ ...prop, assetId: '../x' }, readyRecord, 55),
    { mode: 'skip', assetId: null, reason: 'invalid-asset-id' },
  );
});

test('三国新手村获得确定性临时陈设布局并保留无碰撞、无原版 ObjectSpawn 声明', () => {
  const manifest = getVillagePropAssetManifest();
  const manifestAssetIds = new Set(manifest.assets.map((asset) => asset.id));
  const expectedCounts = { 199: 9, 299: 8, 399: 8 };
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    const world = WORLDS.get(zoneId);
    assert.deepEqual(world.obstacles, []);
    if (!expectedCounts[zoneId]) {
      assert.deepEqual(world.props, []);
      assert.equal(world.propSummary.count, 0);
      assert.equal(worldSummary(world).propCount, 0);
      continue;
    }
    assert.equal(world.props.length, expectedCounts[zoneId]);
    assert.equal(world.propSummary.count, world.props.length);
    assert.equal(world.propSummary.source, VILLAGE_PROP_PLACEMENT_SOURCE);
    assert.equal(
      world.propSummary.objectSpawnJoinStatus,
      VILLAGE_PROP_JOIN_STATUS,
    );
    assert.equal(world.propSummary.originalLayoutRecovered, false);
    assert.equal(world.propSummary.collisionApplied, false);
    assert.equal(STARTER_VILLAGE_PROP_LAYOUTS[zoneId].length, world.props.length);
    assert.deepEqual(
      buildStarterVillageProps(world, { canOccupy }),
      world.props,
      `Zone ${zoneId} 陈设布局必须确定性可复现`,
    );
    const serialized = publicWorld(world);
    assert.deepEqual(serialized.props, world.props);
    assert.equal(serialized.propCount, world.props.length);
    assert.equal(serialized.propPlacementSource, VILLAGE_PROP_PLACEMENT_SOURCE);
    assert.equal(serialized.propJoinStatus, VILLAGE_PROP_JOIN_STATUS);
    const summary = worldSummary(world);
    assert.equal(summary.propCount, world.props.length);
    assert.equal(summary.propPlacementSource, VILLAGE_PROP_PLACEMENT_SOURCE);
    assert.equal(summary.propJoinStatus, VILLAGE_PROP_JOIN_STATUS);

    const ids = new Set();
    for (const prop of world.props) {
      assert.equal(ids.has(prop.id), false);
      ids.add(prop.id);
      assert.equal(manifestAssetIds.has(prop.assetId), true);
      assert.ok(prop.x >= 0 && prop.x <= world.width);
      assert.ok(prop.y >= 0 && prop.y <= world.height);
      assert.equal(prop.source, VILLAGE_PROP_PLACEMENT_SOURCE);
      assert.equal(prop.placementSource, VILLAGE_PROP_PLACEMENT_SOURCE);
      assert.equal(prop.objectSpawnJoinStatus, VILLAGE_PROP_JOIN_STATUS);
      assert.equal(prop.assetOrigin, 'client-tobjects-original');
      assert.equal(prop.collisionApplied, false);
      assert.equal(prop.blocksMovement, false);
      assert.equal(prop.layoutEvidence.originalObjectSpawnRecovered, false);
      assert.equal(prop.layoutEvidence.searchFallbackUsed, false);
      assert.equal(prop.layoutEvidence.footprintSamplesChecked, 9);
      assert.equal(canOccupy(world, prop.x, prop.y, 16), true);
      assert.equal(
        Math.hypot(prop.x - world.spawn.x, prop.y - world.spawn.y)
          >= Math.max(140, prop.footprintRadius + 70),
        true,
      );
      for (let sample = 0; sample < 8; sample += 1) {
        const angle = (sample * Math.PI * 2) / 8;
        const sampleRadius = Math.max(24, prop.footprintRadius * 0.72);
        assert.equal(
          canOccupy(
            world,
            prop.x + Math.cos(angle) * sampleRadius,
            prop.y + Math.sin(angle) * sampleRadius,
            8,
          ),
          true,
          `${prop.id} 足印采样 ${sample} 不应落在地形禁区`,
        );
      }
      for (const portal of world.portals) {
        const required =
          portal.interactionRadius + prop.footprintRadius * 0.55 + 18;
        assert.ok(
          Math.hypot(prop.x - portal.x, prop.y - portal.y) >= required,
          `${prop.id} 不应覆盖 ${portal.id} 的交互区`,
        );
      }
    }
    for (let left = 0; left < world.props.length; left += 1) {
      for (let right = left + 1; right < world.props.length; right += 1) {
        const first = world.props[left];
        const second = world.props[right];
        assert.ok(
          Math.hypot(first.x - second.x, first.y - second.y)
            >= first.footprintRadius + second.footprintRadius + 24,
          `${first.id} 与 ${second.id} 不应重叠`,
        );
      }
    }
  }

  const gerania = WORLDS.get('199').props.map((prop) => prop.assetId);
  const esfargo = WORLDS.get('299').props.map((prop) => prop.assetId);
  const elrunie = WORLDS.get('399').props.map((prop) => prop.assetId);
  assert.equal(gerania.includes('ge-house-small-01'), true);
  assert.equal(gerania.includes('ge-anvil-01'), true);
  assert.equal(gerania.includes('ge-torch-01'), true);
  assert.equal(esfargo.includes('es-house-small-01'), true);
  assert.equal(esfargo.includes('es-tent-01'), true);
  assert.equal(elrunie.includes('el-house-small-01'), true);
  assert.equal(elrunie.includes('el-tent-01'), true);
  for (const assetIds of [gerania, esfargo, elrunie]) {
    assert.equal(assetIds.includes('common-well-01'), true);
    assert.equal(assetIds.includes('common-milepost-01'), true);
  }
});

test('三村陈设接入通用 WebGL 模型管线并覆盖预加载、透明层、诊断与上下文恢复', () => {
  assert.equal(
    RENDERER_VILLAGE_PROP_MESH_BASE_PATH,
    VILLAGE_PROP_MESH_BASE_PATH,
  );
  assert.equal(
    RENDERER_VILLAGE_PROP_TEXTURE_BASE_PATH,
    VILLAGE_PROP_TEXTURE_BASE_PATH,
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
    ['陈设网格下载回调', /fetchVillagePropMesh \?\? fetchPropMesh/],
    ['陈设纹理 URL 分支', /texture\.kind === 'village-prop'[\s\S]*?villagePropTextureUrl/],
    ['陈设模型请求', /function requestVillagePropModel\(assetId\)/],
    ['陈设预加载', /function preloadVillageProps\(/],
    ['陈设不可用状态解析', /resolveVillagePropRenderState\(\s*prop,\s*record,\s*elevation,/],
    ['陈设矩阵落位', /buildVillagePropModelMatrix\(prop, \{/],
    ['陈设不透明绘制', /function drawVillageProps\(cameraEye, viewProjection\)/],
    ['陈设透明绘制', /function drawVillagePropBlendedPass\(/],
    ['陈设资源诊断', /function villagePropAssetState\(\)/],
    ['陈设模型缓存', /const villagePropModelCache = new Map\(\)/],
    ['陈设模型缓存释放', /villagePropModelCache\.clear\(\)/],
    ['陈设模型上下文恢复', /for \(const record of villagePropModelCache\.values\(\)\) \{\s*if \(record\.status === 'ready'\)/],
    ['陈设渲染统计', /villagePropModels: propState\.models,[\s\S]*?villageProps: propState\.render,[\s\S]*?props: propState\.render,/],
  ]) {
    assert.match(rendererScript, pattern, label);
  }
  assert.equal(
    (rendererScript.match(/preloadVillageProps\(\{ awaitLoads: true \}\)/g) ?? []).length,
    2,
    '真实地形与 fallback 地形进入路径都必须等待陈设预加载',
  );
  assert.match(
    rendererScript,
    /measure\('terrain', \(\) => drawTerrain\(frame\.eye, frame\.viewProjection\)\);\s*measure\('interior', \(\) => drawInteriorScene\(frame\.eye, frame\.viewProjection\)\);\s*measure\('environment', \(\) => drawEnvironment\(frame\.eye, frame\.viewProjection\)\);\s*measure\('vegetation', \(\) => drawVegetation\(frame\.eye, frame\.viewProjection\)\);\s*measure\('scatter', \(\) => drawScatter\(frame\.eye, frame\.viewProjection\)\);\s*measure\('props', \(\) => drawVillageProps\(frame\.eye, frame\.viewProjection\)\);\s*measure\('portals', \(\) => drawPortals\(frame\.eye, frame\.viewProjection, timestamp\)\);\s*measure\('actors', \(\) => drawActors\(frame\.eye, frame\.viewProjection, timestamp\)\);\s*measure\('interiorBlended', \(\) => drawInteriorSceneBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('environmentBlended', \(\) => drawEnvironmentBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('vegetationBlended', \(\) => drawVegetationBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('scatterBlended', \(\) => drawScatterBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('propsBlended', \(\) => drawVillagePropBlendedPass\(frame\.eye, frame\.viewProjection\)\);\s*measure\('portalsBlended', \(\) => drawPortalBlendedPass\(frame\.eye, frame\.viewProjection\)\);/,
    '室内、建筑、植被、陈设与传送门应在不透明场景后、所有透明对象前完成混合',
  );
  assert.match(
    rendererScript,
    /function drawVillageProps[\s\S]*?drawCharacterModelPass\(\s*modelEntries,\s*false,/,
    '不透明陈设必须复用现有真实纹理模型着色器',
  );
  assert.match(
    rendererScript,
    /function drawVillagePropBlendedPass[\s\S]*?drawCharacterModelPass\(entries, true,/,
    '透明陈设必须走独立混合绘制 pass',
  );
  assert.match(gameScript, /propModelBasePath: VILLAGE_PROP_MESH_BASE_PATH/);
  assert.match(gameScript, /propTextureBasePath: VILLAGE_PROP_TEXTURE_BASE_PATH/);
  assert.match(
    gameScript,
    /const villagePropModels = Object\.fromEntries\([\s\S]*?assets\.villagePropModels/,
  );
  assert.match(
    gameScript,
    /dataset\.characterAssets = JSON\.stringify\(\{[\s\S]*?villagePropModels,[\s\S]*?villageProps: assets\.villageProps \?\? null,[\s\S]*?props: assets\.props \?\? assets\.villageProps \?\? null,/,
  );
});

test('三村陈设资源 API 按白名单提供 manifest、真实网格和 PNG，并拒绝越界路径', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await fetch(
      `${baseUrl}/api/village-prop-assets/manifest`,
    );
    assert.equal(manifestResponse.status, 200);
    assert.match(
      manifestResponse.headers.get('content-type'),
      /application\/json/,
    );
    const manifest = await manifestResponse.json();
    assert.equal(manifest.status, 'ready');
    assert.equal(manifest.summary.assets, 14);
    assert.equal(manifest.summary.textures, 35);
    assert.equal(
      manifest.placementStatus.objectSpawnJoinStatus,
      VILLAGE_PROP_JOIN_STATUS,
    );
    assert.equal(manifest.assets.length, 14);
    assert.equal(manifest.textures.length, 35);

    const meshResponse = await fetch(
      `${baseUrl}/api/village-prop-assets/meshes/es-stall-01.json`,
    );
    assert.equal(meshResponse.status, 200);
    assert.match(meshResponse.headers.get('content-type'), /application\/json/);
    const mesh = await meshResponse.json();
    assert.equal(mesh.assetId, 'es-stall-01');
    assert.equal(mesh.category, 'village-prop');
    assert.equal(mesh.summary.triangleCount, 507);
    assert.equal(decodeCharacterModelPackage(mesh).lods[0].primitives.length, 4);

    const meshHead = await fetch(
      `${baseUrl}/api/village-prop-assets/meshes/es-stall-01.json`,
      { method: 'HEAD' },
    );
    assert.equal(meshHead.status, 200);
    assert.equal(
      Number(meshHead.headers.get('content-length')),
      Number(meshResponse.headers.get('content-length')),
    );

    const textureResponse = await fetch(
      `${baseUrl}/api/village-prop-assets/textures/es_stall01_00.png`,
    );
    assert.equal(textureResponse.status, 200);
    assert.equal(textureResponse.headers.get('content-type'), 'image/png');
    const textureBytes = Buffer.from(await textureResponse.arrayBuffer());
    assert.equal(textureBytes.length, 5729);
    assert.deepEqual(textureBytes.subarray(0, 8), PNG_SIGNATURE);

    const textureHead = await fetch(
      `${baseUrl}/api/village-prop-assets/textures/es_stall01_00.png`,
      { method: 'HEAD' },
    );
    assert.equal(textureHead.status, 200);
    assert.equal(Number(textureHead.headers.get('content-length')), 5729);

    const missingMesh = await fetch(
      `${baseUrl}/api/village-prop-assets/meshes/missing-asset.json`,
    );
    assert.equal(missingMesh.status, 404);
    assert.equal(
      (await missingMesh.json()).error.code,
      'VILLAGE_PROP_MESH_NOT_FOUND',
    );
    const missingTexture = await fetch(
      `${baseUrl}/api/village-prop-assets/textures/missing.png`,
    );
    assert.equal(missingTexture.status, 404);
    assert.equal(
      (await missingTexture.json()).error.code,
      'VILLAGE_PROP_TEXTURE_NOT_FOUND',
    );
    const traversal = await fetch(
      `${baseUrl}/api/village-prop-assets/textures/..%2F..%2Fgayax-content.png`,
    );
    assert.equal(traversal.status, 404);
  } finally {
    await app.close();
  }
});
