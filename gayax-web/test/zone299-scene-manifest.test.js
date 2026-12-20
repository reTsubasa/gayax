import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  getEnvironmentSceneLayout,
  getScatterSceneLayout,
  getVegetationSceneLayout,
} from '../src/environment-assets.js';
import {
  WORLDS,
  publicWorld,
  worldSummary,
} from '../src/worlds.js';
import {
  ZONE_299_MANIFEST_PLACEMENT_SOURCE,
  ZONE_299_RUNTIME_METADATA_SCHEMA,
  ZONE_299_SCENE_MANIFEST_SCHEMA,
  ZONE_299_SCENE_RECORD_COUNTS,
  ZONE_299_SOURCE_ZONE_SPECS,
  clearZone299SceneManifestCache,
  loadZone299RuntimeScenes,
  readZone299SceneManifest,
} from '../src/zone299-scene-manifest.js';
import {
  DEFAULT_AUTHORITY_MANIFEST_PATH,
  DEFAULT_OUTPUT_PATH,
  DEFAULT_SCENE_INVENTORY_PATH,
  buildZone299SceneManifest,
  runZone299SceneImport,
} from '../scripts/import-zone299-scene.js';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(TEST_DIR, '..');
const WORLDS_URL = pathToFileURL(
  path.join(PROJECT_ROOT, 'src', 'worlds.js'),
).href;

function fileSha256(filePath) {
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function requiredRawKeys(raw) {
  return [
    'clientWorldX',
    'clientWorldY',
    'elevation',
    'transformA',
    'transformB',
    'boundExtent',
  ].every((key) => Number.isFinite(raw?.[key]));
}

test('Zone 299 unified manifest preserves complete pinned provenance and counts', () => {
  const loaded = readZone299SceneManifest();
  const { manifest } = loaded;
  assert.equal(manifest.schema, ZONE_299_SCENE_MANIFEST_SCHEMA);
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.generatedAt, '2026-12-20T00:00:00.000Z');
  assert.equal(manifest.zone.id, 299);
  assert.equal(manifest.zone.label, '辽野之国');
  assert.equal(manifest.inputs.length, 2);
  assert.equal(manifest.inputs[0].path, 'output/forward-zone299-authoritative-manifest/zone299-authoritative-manifest.json');
  assert.equal(manifest.inputs[1].path, 'output/forward-zone299-scene-inventory/zone-299-scene-inventory.json');
  assert.equal(manifest.inputs[0].sha256, fileSha256(DEFAULT_AUTHORITY_MANIFEST_PATH));
  assert.equal(manifest.inputs[1].sha256, fileSha256(DEFAULT_SCENE_INVENTORY_PATH));

  assert.deepEqual(
    manifest.zone.sourceZones.map((zone) => [
      zone.sourceZoneId,
      zone.bounds,
      zone.localRect,
    ]),
    ZONE_299_SOURCE_ZONE_SPECS.map((spec) => [
      spec.sourceZoneId,
      spec.bounds,
      spec.localRect,
    ]),
  );
  assert.equal(manifest.ownership.baseDetailOwnership.childZones.length, 5);
  for (const spec of ZONE_299_SOURCE_ZONE_SPECS) {
    const owned = manifest.ownership.baseDetailOwnership.childZones.find(
      (zone) => zone.sourceZoneId === spec.sourceZoneId,
    );
    assert.ok(owned);
    assert.equal(owned.hostZoneId, '299');
    assert.equal(owned.independentPlayable, false);
    assert.equal(
      owned.basePng.path,
      `imports/gayax-client/map/base${spec.sourceZoneId}.png`,
    );
    assert.equal(
      owned.baseDds.path,
      `imports/gayax-client/map/base${spec.sourceZoneId}.dds`,
    );
    assert.equal(
      owned.detail.layerArchivePath,
      `imports/gayax-client/detail/layers/z${spec.sourceZoneId}.raw`,
    );
    assert.match(owned.terrain.logicalPath, new RegExp(`${spec.sourceZoneId}\\.grs$`));
    assert.match(owned.basePng.sha256, /^[0-9a-f]{64}$/);
    assert.match(owned.detail.layerArchiveSha256, /^[0-9a-f]{64}$/);
    assert.match(owned.terrain.sha256, /^[0-9a-f]{64}$/);
  }

  const {
    environment,
    vegetation,
    scatter,
    travel,
    water,
    spawns,
  } = manifest;
  assert.equal(environment.records.length, 384);
  assert.equal(vegetation.records.length, 1176);
  assert.equal(scatter.records.length, 2198);
  assert.equal(environment.rawExceptions.length, 4);
  assert.equal(travel.portals.length, 8);
  assert.equal(travel.zoningPoints.records.length, 14);
  assert.equal(travel.type6PortalBindings.length, 4);
  assert.equal(water.nifs.length, 5);
  assert.deepEqual(water.nifs.map((nif) => nif.id), ['w200', 'w201', 'w202', 'w203', 'w204']);
  assert.equal(manifest.type6.records.length, 4);
  assert.equal(manifest.type10.records.length, 109);

  for (const record of environment.records) {
    assert.equal(record.sourceFile, `imports/gayax-client/map/tob/z${record.sourceZoneId}.tob`);
    assert.equal(record.source.file, record.sourceFile);
    assert.equal(record.source.recordIndex, record.recordIndex);
    assert.match(record.source.rawHex, /^[0-9a-f]+$/i);
    assert.ok(requiredRawKeys(record.raw));
    assert.equal(record.raw.clientWorldX, record.rawClient.x);
    assert.equal(record.raw.transformA, record.rawClient.yaw);
    assert.equal(record.placementSource, ZONE_299_MANIFEST_PLACEMENT_SOURCE);
    assert.equal(record.transform.anchorToTerrain, false);
    assert.equal(record.transform.elevationAuthoritative, true);
    assert.equal(record.collisionRoot.authority, 'candidate-diagnostic-only');
    assert.equal(record.collisionRoot.authoritativeBlockingApplied, false);
  }
  assert.equal(
    environment.records.reduce(
      (total, record) => total + record.components.length,
      0,
    ),
    292,
  );
  assert.equal(
    environment.records.filter((record) => record.kind === 'building').length,
    367,
  );
  assert.equal(
    environment.records.filter((record) => record.kind.startsWith('group')).length,
    17,
  );

  for (const record of vegetation.records) {
    assert.equal(record.sourceFile, `imports/gayax-client/map/tob/z${record.sourceZoneId}.tob`);
    assert.ok(Number.isInteger(record.recordIndex));
    assert.ok(requiredRawKeys(record.raw));
    assert.equal(record.placementSource, ZONE_299_MANIFEST_PLACEMENT_SOURCE);
  }
  for (const record of scatter.records) {
    assert.equal(record.sourceFile, `imports/gayax-client/map/tob/z${record.sourceZoneId}.tob`);
    assert.ok(Number.isInteger(record.recordIndex));
    assert.ok(requiredRawKeys(record.raw));
    assert.equal(record.placementSource, ZONE_299_MANIFEST_PLACEMENT_SOURCE);
    assert.equal(record.rotationBranchStatus, 'decoded');
  }

  assert.equal(spawns.groupIndex.length, 3865);
  assert.equal(
    spawns.groupIndex.reduce((total, group) => total + group.npcLinkCount, 0),
    13423,
  );
  assert.equal(
    spawns.groupIndex.reduce((total, group) => total + group.objectSpawnCount, 0),
    390,
  );
  assert.equal(
    new Set(spawns.groupIndex.flatMap((group) => group.mobIds)).size,
    772,
  );
  assert.equal(spawns.objectSpawns.records.length, 390);
  assert.equal(spawns.goods.rows.length, 264);
  for (const group of spawns.groupIndex) {
    assert.equal(group.npcLinkCount, group.mobs.length);
    assert.equal(group.mobCountFromLinks, group.mobs.length);
    assert.equal(group.type, group.typeLabel);
    assert.equal(group.objectSpawnIds.length, group.objectSpawnCount);
    for (const mob of group.mobs) {
      assert.equal(mob.spawnGroupId, group.groupId);
    }
  }
  const sampleGroup = spawns.groupIndex.find(
    (group) => group.groupId === 2990000,
  );
  assert.ok(sampleGroup);
  assert.equal(sampleGroup.typeCode, 2);
  assert.equal(sampleGroup.type, 'SPAWN_NPC');
  assert.equal(sampleGroup.mobs.length, 2);
  assert.equal(sampleGroup.npcLinkCount, 2);
});

test('Zone 299 source elevation is authoritative and runtime scenes match legacy geometry', () => {
  const runtime = loadZone299RuntimeScenes();
  for (const scene of [
    runtime.environmentScene,
    runtime.vegetationScene,
    runtime.scatterScene,
  ]) {
    assert.equal(scene.placementStatus.anchorToTerrain, false);
    assert.equal(scene.placementStatus.terrainAnchoringRecommended, false);
    assert.equal(scene.placementStatus.elevationAuthoritative, true);
    assert.equal(scene.placementStatus.sourceElevationAuthoritative, true);
    assert.equal(scene.placementStatus.collisionApplied, false);
    assert.equal(scene.manifestAuthority, ZONE_299_SCENE_MANIFEST_SCHEMA);
    assert.equal(scene.placementSource, ZONE_299_MANIFEST_PLACEMENT_SOURCE);
    assert.ok(scene.records.length > 0);
    for (const record of scene.records) {
      assert.equal(record.placementSource, ZONE_299_MANIFEST_PLACEMENT_SOURCE);
      assert.equal(record.placementStatus.anchorToTerrain, false);
      assert.equal(record.placementStatus.terrainAnchoringRecommended, false);
      assert.equal(record.placementStatus.elevationAuthoritative, true);
    }
  }

  const legacyScenes = [
    [runtime.environmentScene, getEnvironmentSceneLayout('299'), [
      'x',
      'y',
      'elevationWorld',
      'yawRadians',
      'scale',
      'flags',
      'assetId',
      'sourceFile',
      'recordIndex',
      'componentCount',
      'groupAssetId',
    ]],
    [runtime.vegetationScene, getVegetationSceneLayout('299'), [
      'x',
      'y',
      'elevationWorld',
      'yawRadians',
      'scale',
      'flags',
      'assetId',
      'sourceFile',
      'recordIndex',
      'modelAssetId',
    ]],
    [runtime.scatterScene, getScatterSceneLayout('299'), [
      'x',
      'y',
      'elevationWorld',
      'yawRadians',
      'scale',
      'flags',
      'assetId',
      'sourceFile',
      'recordIndex',
      'modelAssetId',
      'flagsLowByte',
      'flagsHighBitSet',
      'rotationBranchStatus',
    ]],
  ];
  for (const [scene, legacy, keys] of legacyScenes) {
    assert.deepEqual(scene.summary, legacy.summary);
    assert.deepEqual(scene.sourceZones, legacy.sourceZones);
    const legacyById = new Map(
      legacy.records.map((record) => [record.instanceId, record]),
    );
    for (const record of scene.records) {
      const old = legacyById.get(record.instanceId);
      assert.ok(old, record.instanceId);
      for (const key of keys) {
        assert.deepEqual(record[key], old[key], `${record.instanceId}.${key}`);
      }
    }
  }

  const world = WORLDS.get('299');
  assert.equal(world.zone299SceneManifest.schema, ZONE_299_RUNTIME_METADATA_SCHEMA);
  assert.equal(world.zone299SceneManifest.status, 'manifest-active');
  assert.equal(world.zone299SceneManifest.fallbackUsed, false);
  assert.equal(world.zone299SceneManifest.manifestSha256, fileSha256(DEFAULT_OUTPUT_PATH));
  assert.equal(world.zone299ManifestFallbackUsed, false);
  assert.equal(world.environmentScene.manifestAuthority, ZONE_299_SCENE_MANIFEST_SCHEMA);
  assert.equal(world.vegetationScene.manifestAuthority, ZONE_299_SCENE_MANIFEST_SCHEMA);
  assert.equal(world.scatterScene.manifestAuthority, ZONE_299_SCENE_MANIFEST_SCHEMA);
  assert.equal(publicWorld(world).zone299ManifestFallbackUsed, false);
  assert.equal(worldSummary(world).zone299ManifestFallbackUsed, false);
  assert.match(
    world.environmentScene.records[0].source.rawHex,
    /^[0-9a-f]+$/i,
  );
});

test('non-299 worlds keep legacy scene getters and response shape unchanged', () => {
  for (const zoneId of ['199', '399', '410', '499', '599']) {
    const world = WORLDS.get(zoneId);
    assert.equal(world.environmentScene, getEnvironmentSceneLayout(zoneId));
    assert.equal(world.vegetationScene, getVegetationSceneLayout(zoneId));
    assert.equal(world.scatterScene, getScatterSceneLayout(zoneId));
    assert.equal(Object.hasOwn(world, 'zone299SceneManifest'), false);
    assert.equal(
      Object.hasOwn(publicWorld(world), 'zone299SceneManifest'),
      false,
    );
    assert.equal(
      Object.hasOwn(worldSummary(world), 'zone299SceneManifest'),
      false,
    );
  }
});

test('Zone 299 importer is byte-deterministic and --verify passes', () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-zone299-import-'));
  try {
    const firstPath = path.join(tempRoot, 'first.json');
    const secondPath = path.join(tempRoot, 'second.json');
    const first = runZone299SceneImport({ outputPath: firstPath });
    const repeatSamePath = runZone299SceneImport({ outputPath: firstPath });
    const second = runZone299SceneImport({ outputPath: secondPath });
    assert.equal(first.written, true);
    assert.equal(repeatSamePath.written, false);
    assert.equal(repeatSamePath.sha256, first.sha256);
    assert.equal(second.written, true);
    assert.equal(second.sha256, first.sha256);
    assert.equal(second.bytes, first.bytes);
    assert.equal(fs.readFileSync(firstPath).equals(fs.readFileSync(secondPath)), true);

    const verify = runZone299SceneImport({
      outputPath: firstPath,
      verify: true,
    });
    assert.equal(verify.verified, true);
    assert.equal(verify.written, false);
    assert.equal(verify.sha256, first.sha256);

    const cli = spawnSync(
      process.execPath,
      [
        path.join(PROJECT_ROOT, 'scripts', 'import-zone299-scene.js'),
        '--verify',
        '--output',
        firstPath,
      ],
      { cwd: PROJECT_ROOT, encoding: 'utf8' },
    );
    assert.equal(cli.status, 0, cli.stderr);
    assert.match(cli.stdout, /校验通过/);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('missing manifest falls back explicitly while corrupt manifest fails closed', () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-zone299-fallback-'));
  try {
    const missingPath = path.join(tempRoot, 'missing.json');
    const fallback = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import {WORLDS,publicWorld,worldSummary} from ${JSON.stringify(WORLDS_URL)};`
          + `const world=WORLDS.get('299');`
          + `console.log(JSON.stringify({`
          + `status:world.zone299SceneManifest.status,`
          + `fallbackUsed:world.zone299ManifestFallbackUsed,`
          + `payloadFallback:publicWorld(world).zone299ManifestFallbackUsed,`
          + `summaryFallback:worldSummary(world).zone299ManifestFallbackUsed,`
          + `envCount:world.environmentScene.records.length,`
          + `legacyScene:world.environmentScene.manifestAuthority??null`
          + `}));`,
      ],
      {
        cwd: PROJECT_ROOT,
        env: {
          ...process.env,
          GAYAX_ZONE299_SCENE_MANIFEST_PATH: missingPath,
        },
        encoding: 'utf8',
      },
    );
    assert.equal(fallback.status, 0, fallback.stderr);
    const result = JSON.parse(fallback.stdout.trim());
    assert.deepEqual(result, {
      status: 'fallback-missing',
      fallbackUsed: true,
      payloadFallback: true,
      summaryFallback: true,
      envCount: 384,
      legacyScene: null,
    });

    const corruptPath = path.join(tempRoot, 'corrupt.json');
    fs.writeFileSync(
      corruptPath,
      '{"schema":"gayax.import.zone299-scene.v1"}\n',
    );
    clearZone299SceneManifestCache();
    assert.throws(
      () => readZone299SceneManifest({ manifestPath: corruptPath }),
      (error) => error.code === 'ZONE299_SCENE_MANIFEST_INVALID',
    );
    const corruptWorlds = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import ${JSON.stringify(WORLDS_URL)};`,
      ],
      {
        cwd: PROJECT_ROOT,
        env: {
          ...process.env,
          GAYAX_ZONE299_SCENE_MANIFEST_PATH: corruptPath,
        },
        encoding: 'utf8',
      },
    );
    assert.notEqual(corruptWorlds.status, 0);
    assert.match(corruptWorlds.stderr, /Zone 299 统一场景清单无效/);

    assert.throws(
      () => buildZone299SceneManifest({
        authorityPath: path.join(tempRoot, 'absent-authority.json'),
      }),
      (error) => (
        error.code === 'ZONE299_SCENE_IMPORT_INPUT_MISSING'
        && error.details?.role === 'authoritative-manifest'
      ),
    );
    assert.equal(ZONE_299_SCENE_RECORD_COUNTS.spawnGroups, 3865);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
