import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildWaterRuntimeRenderData,
  loadWaterRuntimeZoneAssets,
  resolveWaterRuntimeZonePlan,
} from '../public/world-renderer.js';
import {
  buildWaterRuntimeManifest,
  buildWaterRuntimeZonePayload,
  createWaterRuntimeAssetCatalog,
} from '../src/water-runtime-assets.js';
import {
  ZONE299_WATER_AUXILIARY_HEIGHT_SENTINEL,
  ZONE299_WATER_GRID_SIZE,
  ZONE299_WATER_PARENT_BOUNDS,
  ZONE299_WATER_PARENT_LOCAL_SHIFT,
  resolveZone299PartialOutsideRuntimePolicy,
  sampleZone299AuxiliarySupport,
  transformZone299WaterPoint,
} from '../src/zone299-water-runtime.js';
import { WORLDS, publicWorld } from '../src/worlds.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsIndex,
} from '../scripts/grs.js';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(TEST_DIR, '..');
const REPO_ROOT = path.resolve(PROJECT_ROOT, '..');
const WATER_IMPORT_ROOT = path.join(PROJECT_ROOT, 'imports', 'gayax-water-assets');
const WATER_MANIFEST_PATH = path.join(
  PROJECT_ROOT,
  'imports',
  'gayax-water-assets.manifest.json',
);
const CLIENT_ZONE_ROOT = path.join(
  REPO_ROOT,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'Resource',
  'Zone',
);
const CHILD_ZONE_SPECS = Object.freeze([
  {
    zoneId: 200,
    gridXMin: 992,
    gridYMin: 1011,
    bounds: { minX: -4000, minY: 5500, maxX: 1000, maxY: 10500 },
  },
  {
    zoneId: 201,
    gridXMin: 1022,
    gridYMin: 1016,
    bounds: { minX: 11000, minY: 8000, maxX: 16000, maxY: 13000 },
  },
  {
    zoneId: 202,
    gridXMin: 1022,
    gridYMin: 1006,
    bounds: { minX: 11000, minY: 3000, maxX: 16000, maxY: 8000 },
  },
  {
    zoneId: 203,
    gridXMin: 1012,
    gridYMin: 1002,
    bounds: { minX: 6000, minY: 1000, maxX: 11000, maxY: 6000 },
  },
  {
    zoneId: 204,
    gridXMin: 1002,
    gridYMin: 1006,
    bounds: { minX: 1000, minY: 3000, maxX: 6000, maxY: 8000 },
  },
]);

function worldFor(zoneId) {
  return publicWorld(WORLDS.get(String(zoneId)));
}

function readWaterScene(nifId) {
  return JSON.parse(
    fs.readFileSync(
      path.join(WATER_IMPORT_ROOT, 'scenes', `${nifId}.json`),
      'utf8',
    ),
  );
}

function readWaterNif(nifId) {
  return fs.readFileSync(
    path.join(WATER_IMPORT_ROOT, 'source', 'nif', `${nifId}.nif`),
  );
}

function createGrid(fill = 0) {
  return new Uint16Array(ZONE299_WATER_GRID_SIZE ** 2).fill(fill);
}

function decodeZoneWGrid(spec) {
  const archivePath = path.join(CLIENT_ZONE_ROOT, `${spec.zoneId}.grs`);
  const archive = fs.readFileSync(archivePath);
  const index = readGrsIndex(archive);
  const keyStream = createKeyStream();
  const output = new Uint16Array(ZONE299_WATER_GRID_SIZE ** 2);
  for (let localY = 0; localY < 10; localY += 1) {
    for (let localX = 0; localX < 10; localX += 1) {
      const chunkX = spec.gridXMin + localX;
      const chunkY = spec.gridYMin + localY;
      const entryName =
        `/w${String(chunkX).padStart(4, '0')}`
        + `${String(chunkY).padStart(4, '0')}.raw`;
      const entry = index.entries.find((candidate) => (
        candidate.name === entryName
      ));
      assert.ok(entry, `${spec.zoneId}:${entryName}`);
      const decoded = decodeGrsResource(archive, index, entry, keyStream);
      for (let row = 0; row < 65; row += 1) {
        for (let column = 0; column < 65; column += 1) {
          output[(localY * 64 + row) * ZONE299_WATER_GRID_SIZE
            + localX * 64 + column] = decoded.readUInt16LE(
            (row * 65 + column) * 2,
          );
        }
      }
    }
  }
  return output;
}

function createLocalFetch() {
  const catalog = createWaterRuntimeAssetCatalog();
  const manifestPayload = Buffer.from(
    JSON.stringify(buildWaterRuntimeManifest(catalog)),
  );
  const zonePayload = Buffer.from(
    JSON.stringify(buildWaterRuntimeZonePayload(catalog, 299)),
  );
  const requested = [];
  const fetchImpl = async (url) => {
    const pathname = new URL(String(url), 'http://localhost').pathname;
    requested.push(pathname);
    if (pathname === '/api/water-assets/manifest') {
      return new Response(manifestPayload, {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (pathname === '/api/water-assets/zones/299') {
      return new Response(zonePayload, {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    const sceneMatch = /^\/api\/water-assets\/scenes\/(w\d{3})\.json$/u.exec(
      pathname,
    );
    if (sceneMatch) {
      return new Response(
        fs.readFileSync(
          path.join(WATER_IMPORT_ROOT, 'scenes', `${sceneMatch[1]}.json`),
        ),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    const nifMatch = /^\/api\/water-assets\/nifs\/(w\d{3})\.nif$/u.exec(pathname);
    if (nifMatch) {
      return new Response(readWaterNif(nifMatch[1]), {
        status: 200,
        headers: { 'content-type': 'application/octet-stream' },
      });
    }
    const textureMatch =
      /^\/api\/water-assets\/textures\/(w\d{3}_\d{2})\.png$/u.exec(pathname);
    if (textureMatch) {
      return new Response(
        fs.readFileSync(
          path.join(
            WATER_IMPORT_ROOT,
            'textures',
            `${textureMatch[1]}.png`,
          ),
        ),
        { status: 200, headers: { 'content-type': 'image/png' } },
      );
    }
    return new Response(null, { status: 404 });
  };
  return { fetchImpl, requested };
}

test('Zone 299 water transform reproduces E203 row-major 0.05 and parent-local shift', () => {
  const point = transformZone299WaterPoint(
    { x: 1, y: 2, z: 3 },
    [2, 3, 4, 100, 5, 6, 7, 200, 8, 9, 10, 300, 0, 0, 0, 1],
  );
  assert.deepEqual(point.serverWorld, { x: 6, y: 11.9, z: 17.8 });
  assert.deepEqual(point.parentLocal, { x: 4006, y: -988.1, z: 17.8 });
  assert.equal(ZONE299_WATER_PARENT_LOCAL_SHIFT.x, 4000);
  assert.equal(ZONE299_WATER_PARENT_LOCAL_SHIFT.y, -1000);
  assert.deepEqual(ZONE299_WATER_PARENT_BOUNDS, {
    minX: -4000,
    minY: 1000,
    maxX: 16000,
    maxY: 13000,
    width: 20000,
    height: 12000,
  });
});

test('Zone 299 auxiliary support follows /f validity, sentinel and /w fallback codes', () => {
  const bounds = { minX: 0, minY: 0, maxX: 6400, maxY: 6400 };
  const fGrid = createGrid();
  const wGrid = createGrid();
  fGrid[0] = 10100;
  fGrid[1] = 10100;
  fGrid[ZONE299_WATER_GRID_SIZE] = 10100;
  fGrid[ZONE299_WATER_GRID_SIZE + 1] = 10100;
  wGrid[0] = 10020;
  wGrid[1] = 10040;
  wGrid[ZONE299_WATER_GRID_SIZE] = 10060;
  wGrid[ZONE299_WATER_GRID_SIZE + 1] = 10080;

  const fromF = sampleZone299AuxiliarySupport({
    worldX: 2.5,
    worldY: 7.5,
    bounds,
    fPresence: 1,
    fGrid,
    wGrid,
  });
  assert.equal(fromF.valid, true);
  assert.equal(fromF.source, 'f');
  assert.equal(fromF.returnCode, 4);
  assert.equal(fromF.fallbackUsed, false);
  assert.equal(fromF.height, 5);

  const fallback = sampleZone299AuxiliarySupport({
    worldX: 2.5,
    worldY: 7.5,
    bounds,
    fPresence: 0,
    fGrid,
    wGrid,
  });
  assert.equal(fallback.valid, true);
  assert.equal(fallback.source, 'w');
  assert.equal(fallback.returnCode, 1);
  assert.equal(fallback.fallbackUsed, true);
  assert.equal(fallback.fallbackReason, 'f-presence-absent');
  assert.equal(fallback.height, 2.75);

  const sentinelFallback = sampleZone299AuxiliarySupport({
    worldX: 2.5,
    worldY: 7.5,
    bounds,
    fPresence: 1,
    fGrid: createGrid(),
    wGrid,
  });
  assert.equal(sentinelFallback.source, 'w');
  assert.equal(sentinelFallback.returnCode, 1);
  assert.equal(sentinelFallback.fallbackReason, 'f-sentinel-minus-10000');
  assert.equal(sentinelFallback.height, 2.75);

  const missing = sampleZone299AuxiliarySupport({
    worldX: 2.5,
    worldY: 7.5,
    bounds,
    fPresence: 0,
    wGrid: createGrid(),
  });
  assert.equal(missing.valid, false);
  assert.equal(missing.raw, ZONE299_WATER_AUXILIARY_HEIGHT_SENTINEL);
  assert.equal(missing.height, null);

  const outOfBounds = sampleZone299AuxiliarySupport({
    worldX: -1,
    worldY: 0,
    bounds,
    fPresence: 0,
    wGrid,
  });
  assert.equal(outOfBounds.valid, false);
  assert.equal(outOfBounds.fallbackReason, 'w-grid-invalid-or-out-of-bounds');
});

test('actual Zone 299 NIF geometry matches 9,686 original /w vertices without clipping', () => {
  const manifest = JSON.parse(fs.readFileSync(WATER_MANIFEST_PATH, 'utf8'));
  const textureWhitelist = new Set(
    manifest.textures.map((texture) => texture.fileName),
  );
  let shapes = 0;
  let vertices = 0;
  let triangles = 0;
  let sampledVertices = 0;
  let heightMatches = 0;

  for (const spec of CHILD_ZONE_SPECS) {
    const nifId = `w${spec.zoneId}`;
    const renderData = buildWaterRuntimeRenderData({
      scene: readWaterScene(nifId),
      nifBuffer: readWaterNif(nifId),
      zoneBounds: ZONE299_WATER_PARENT_BOUNDS,
      textureWhitelist,
    });
    const wGrid = decodeZoneWGrid(spec);
    shapes += renderData.stats.renderedShapeCount;
    vertices += renderData.stats.vertexCount;
    triangles += renderData.stats.triangleCount;
    for (const shape of renderData.shapes) {
      for (let index = 0; index < shape.positions.length; index += 3) {
        const worldX = shape.positions[index]
          + ZONE299_WATER_PARENT_BOUNDS.minX;
        const worldY = shape.positions[index + 2]
          + ZONE299_WATER_PARENT_BOUNDS.minY;
        if (worldX >= spec.bounds.maxX || worldY >= spec.bounds.maxY) {
          continue;
        }
        const sample = sampleZone299AuxiliarySupport({
          worldX,
          worldY,
          bounds: spec.bounds,
          fPresence: 0,
          wGrid,
        });
        if (!sample.valid) continue;
        sampledVertices += 1;
        if (Math.abs(shape.positions[index + 1] - sample.height) <= 0.5) {
          heightMatches += 1;
        }
      }
    }
  }

  assert.equal(shapes, 80);
  assert.equal(vertices, 21_307);
  assert.equal(triangles, 36_871);
  assert.equal(sampledVertices, 11_958);
  assert.equal(heightMatches, 9_686);
});

test('Zone 299 runtime policy preserves w202/w203 geometry and renders all five water NIFs', async () => {
  const world299 = worldFor('299');
  assert.deepEqual(world299.waterPlacement.bounds, {
    minX: -4000,
    minY: 1000,
    maxX: 16000,
    maxY: 13000,
    width: 20000,
    height: 12000,
  });

  const historicalPlan = resolveWaterRuntimeZonePlan(world299);
  assert.equal(historicalPlan.eligibleEntries.length, 3);
  assert.deepEqual(
    historicalPlan.blockedEntries.map((entry) => entry.nifId).sort(),
    ['w202', 'w203'],
  );

  const runtimePlan = resolveWaterRuntimeZonePlan(world299, {
    preserveZone299PartialGeometry: true,
  });
  assert.equal(runtimePlan.eligibleEntries.length, 5);
  assert.equal(runtimePlan.blockedEntries.length, 0);
  assert.equal(runtimePlan.placementDiagnostics.geometryClipped, false);
  assert.equal(
    runtimePlan.placementDiagnostics.policy,
    'evidence-preserved-partial-geometry',
  );
  assert.deepEqual(
    runtimePlan.placementDiagnostics.preservedPartialNifIds,
    ['w202', 'w203'],
  );
  for (const nifId of ['w202', 'w203']) {
    const entry = runtimePlan.entries.find((candidate) => (
      candidate.nifId === nifId
    ));
    assert.equal(entry.eligible, true);
    assert.equal(entry.preservedPartialGeometry, true);
    assert.equal(entry.blockReason, null);
    assert.equal(entry.placementMetrics.requestEligible, true);
    assert.equal(entry.placementMetrics.geometryClipped, false);
  }
  assert.equal(
    resolveZone299PartialOutsideRuntimePolicy({
      modernZoneId: 299,
      nifId: 'w202',
      placementStatus: 'partial-outside-modern-zone',
    }).preserved,
    true,
  );

  const plan410 = resolveWaterRuntimeZonePlan(worldFor('410'), {
    preserveZone299PartialGeometry: true,
  });
  assert.equal(plan410.eligibleEntries.length, 0);
  assert.equal(plan410.blockedEntries.length, 8);

  const { fetchImpl, requested } = createLocalFetch();
  const loaded = await loadWaterRuntimeZoneAssets({
    world: world299,
    fetchImpl,
    preserveZone299PartialGeometry: true,
  });
  assert.equal(loaded.status, 'ready');
  assert.equal(loaded.stats.sceneCount, 5);
  assert.equal(loaded.stats.readyEntryCount, 5);
  assert.equal(loaded.stats.errorEntryCount, 0);
  assert.equal(loaded.stats.renderedShapeCount, 80);
  assert.equal(loaded.stats.vertexCount, 21_307);
  assert.equal(loaded.stats.triangleCount, 36_871);
  assert.equal(loaded.stats.textureCount, 6);
  for (const nifId of ['w200', 'w201', 'w202', 'w203', 'w204']) {
    assert.equal(
      requested.includes(`/api/water-assets/scenes/${nifId}.json`),
      true,
      `${nifId} scene request`,
    );
    assert.equal(
      requested.includes(`/api/water-assets/nifs/${nifId}.nif`),
      true,
      `${nifId} NIF request`,
    );
  }
  assert.equal(
    requested.includes('/api/water-assets/textures/w202_00.png'),
    true,
  );
  assert.equal(
    requested.includes('/api/water-assets/textures/w203_00.png'),
    true,
  );
  assert.equal(
    loaded.residuals.filter((reason) => (
      reason === 'particle-evaluation-deferred'
    )).length,
    1,
  );
  assert.equal(loaded.residuals.includes('modern-zone-clipping-deferred'), false);

  const rendererSource = fs.readFileSync(
    path.join(PROJECT_ROOT, 'public', 'world-renderer.js'),
    'utf8',
  );
  const preloadMatch = rendererSource.match(
    /async function preloadWaterRuntime\([\s\S]*?\n  \}\n\n  function /u,
  );
  assert.ok(preloadMatch);
  assert.match(
    preloadMatch[0],
    /preserveZone299PartialGeometry:\s*true/u,
  );
});
