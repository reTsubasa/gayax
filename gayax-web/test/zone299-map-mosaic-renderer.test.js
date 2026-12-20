import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  clientMapSummary,
  getClientMapAsset,
} from '../src/client-map.js';
import { parseDdsHeader } from '../src/client-map-format.js';
import { WORLDS } from '../src/worlds.js';
import {
  buildClientBaseMapZone299MosaicTextureData,
  resolveClientBaseMapEffectiveLayerSelectionPolicy,
  resolveClientBaseMapEffectiveLayers,
  resolveClientBaseMapLayers,
  validateClientBaseMapZone299Mosaic,
  ZONE_299_RUNTIME_MOSAIC_GRID,
  ZONE_299_RUNTIME_MOSAIC_POLICY,
  ZONE_299_RUNTIME_MOSAIC_SCHEMA,
  ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS,
} from '../public/world-renderer.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const planPath = path.join(
  projectRoot,
  'output',
  'forward-zone299-chunk-mosaic-plan',
  'chunk-mosaic-plan.json',
);
const rendererSource = fs.readFileSync(
  path.join(projectRoot, 'public', 'world-renderer.js'),
  'utf8',
);
const e202Plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));

function mutableClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function assertMosaicError(mosaic, code) {
  assert.throws(
    () => validateClientBaseMapZone299Mosaic(mosaic),
    (error) => (
      error?.code === code
      && error?.name === 'Error'
      && typeof error.message === 'string'
    ),
  );
  assert.throws(
    () => buildClientBaseMapZone299MosaicTextureData(mosaic),
    (error) => error?.code === code,
  );
}

function expectedRuntimeCellFromPlan(planCell) {
  const sourceZoneIds = new Map(
    ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS.map(
      (zoneId, index) => [zoneId, index],
    ),
  );
  const sourceZoneId = planCell.resolution === 'empty'
    ? null
    : String(planCell.sourceZoneId);
  return {
    index: planCell.index,
    centerChunk: planCell.centerChunk,
    resolution: planCell.resolution,
    sourceZoneId,
    layerIndex: sourceZoneId === null
      ? -1
      : sourceZoneIds.get(sourceZoneId),
    targetChunk: planCell.targetChunk,
    sourceChunk: planCell.targetZoneLocalRect
      ? {
          x: planCell.targetZoneLocalRect.minX / 500,
          y: planCell.targetZoneLocalRect.minY / 500,
        }
      : null,
    selectorOffsetIndex: planCell.selectorOffset?.index ?? null,
    renderOwner: planCell.renderOwner,
    terrainFallback: Boolean(planCell.terrainFallback),
    occupancyClaim: false,
  };
}

test('Zone 299 保留历史五层接口，同时有效渲染解析为 E202 六源层', () => {
  const world = WORLDS.get('299');
  const runtime = world.clientMap.baseMapRuntime;
  const historical = resolveClientBaseMapLayers(world);
  const effective = resolveClientBaseMapEffectiveLayers(world);

  assert.equal(runtime.layerSelectionPolicy, 'exact-atomic-zone-owner');
  assert.deepEqual(
    runtime.layers.map((layer) => layer.sourceZoneId),
    ['200', '201', '202', '203', '204'],
  );
  assert.equal(runtime.mosaic.schema, ZONE_299_RUNTIME_MOSAIC_SCHEMA);
  assert.equal(runtime.mosaic.status, 'ready');
  assert.equal(
    runtime.mosaic.layerSelectionPolicy,
    ZONE_299_RUNTIME_MOSAIC_POLICY,
  );
  assert.deepEqual(
    historical.map((layer) => layer.sourceZoneId),
    ['200', '201', '202', '203', '204'],
  );
  assert.deepEqual(
    effective.map((layer) => layer.sourceZoneId),
    ['200', '201', '202', '203', '204', '405'],
  );
  assert.equal(
    resolveClientBaseMapEffectiveLayerSelectionPolicy(world),
    ZONE_299_RUNTIME_MOSAIC_POLICY,
  );
  assert.deepEqual(
    effective.map((layer) => layer.assetUrl),
    ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS.map(
      (zoneId) => `/api/client-map/assets/base${zoneId}.png`,
    ),
  );
  assert.equal(
    effective.every((layer) => layer.ddsAssetUrl.endsWith('.dds')),
    true,
  );

  assert.deepEqual(
    world.clientDetail.layers.map((layer) => layer.sourceZoneId),
    ['200', '201', '202', '203', '204'],
  );
  assert.deepEqual(
    world.clientDetail.lightingZoneIds,
    ['200', '201', '202', '203', '204'],
  );
});

test('非 Zone 299 保持历史/权重策略，Zone 299 缺失 mosaic 直接 fail-closed', () => {
  for (const zoneId of ['199', '399', '410', '499', '599']) {
    const world = WORLDS.get(zoneId);
    assert.ok(world, `missing world ${zoneId}`);
    assert.equal(world.clientMap.baseMapRuntime.mosaic ?? null, null);
    assert.deepEqual(
      resolveClientBaseMapEffectiveLayers(world).map(
        (layer) => layer.sourceZoneId,
      ),
      resolveClientBaseMapLayers(world).map((layer) => layer.sourceZoneId),
    );
    assert.notEqual(
      resolveClientBaseMapEffectiveLayerSelectionPolicy(world),
      ZONE_299_RUNTIME_MOSAIC_POLICY,
    );
  }

  const missingMosaic = {
    id: '299',
    clientMap: mutableClone(WORLDS.get('299').clientMap),
  };
  delete missingMosaic.clientMap.baseMapRuntime.mosaic;
  assert.equal(resolveClientBaseMapLayers(missingMosaic).length, 5);
  assert.deepEqual(resolveClientBaseMapEffectiveLayers(missingMosaic), []);
  assert.equal(
    resolveClientBaseMapEffectiveLayerSelectionPolicy(missingMosaic),
    'e202-chunk-mosaic-fail-closed',
  );
});

test('运行时 960 格与 E202 冻结计划的逐格、逐 patch 输出一致', () => {
  const mosaic = clientMapSummary('299').baseMapRuntime.mosaic;
  assert.equal(e202Plan.schema, 'gayax.zone299.chunk-mosaic-plan.v1');
  assert.equal(mosaic.cells.length, e202Plan.cells.length);
  assert.equal(mosaic.cells.length, 960);

  mosaic.cells.forEach((cell, index) => {
    const expected = expectedRuntimeCellFromPlan(e202Plan.cells[index]);
    assert.deepEqual(cell, expected, `cell ${index} drifted from E202 plan`);
  });

  assert.equal(mosaic.patches.length, e202Plan.patches.length);
  assert.equal(mosaic.patches.length, 71);
  mosaic.patches.forEach((patch, index) => {
    const expected = e202Plan.patches[index];
    assert.equal(patch.patchId, expected.patchId);
    assert.equal(patch.sourceZoneId, String(expected.sourceZoneId));
    assert.equal(
      patch.layerIndex,
      ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS.indexOf(
        String(expected.sourceZoneId),
      ),
    );
    assert.equal(patch.resolution, expected.resolution);
    assert.equal(patch.selectorOffsetIndex, expected.selectorOffset.index);
    assert.equal(patch.dx, expected.selectorOffset.dx);
    assert.equal(patch.dy, expected.selectorOffset.dy);
    assert.deepEqual(patch.centerChunkRect, expected.centerChunkRect);
    assert.deepEqual(patch.targetChunkRect, expected.targetChunkRect);
    assert.deepEqual(patch.targetWorldRect, expected.targetWorldRect);
    assert.deepEqual(patch.targetZoneLocalRect, expected.targetZoneLocalRect);
    assert.deepEqual(
      patch.targetZoneNormalizedRect,
      expected.targetZoneNormalizedRect,
    );
    assert.deepEqual(patch.targetImagePixelRect, expected.targetImagePixelRect);
    assert.equal(patch.cellCount, expected.cellCount);
    assert.equal(patch.occupiedWorldArea, expected.coveredWorldArea);
    assert.equal(patch.occupancyClaim, false);
  });

  assert.equal(mosaic.summary.cellCount, e202Plan.summary.cells);
  assert.equal(mosaic.summary.renderableCells, 779);
  assert.equal(mosaic.summary.terrainFallbackCells, 181);
  assert.equal(mosaic.summary.patchCount, e202Plan.summary.patchCount);
  assert.deepEqual(
    mosaic.summary.resolutionCounts,
    e202Plan.summary.resolutionCounts,
  );
  assert.deepEqual(
    mosaic.summary.selectedByZone,
    e202Plan.summary.sourceZoneCellCounts,
  );
  assert.deepEqual(
    mosaic.summary.neighborByZone,
    e202Plan.summary.sourceZoneNeighborCounts,
  );
  assert.equal(
    mosaic.summary.coveredWorldArea,
    e202Plan.summary.coveredWorldArea,
  );
  assert.equal(
    mosaic.summary.terrainFallbackWorldArea,
    e202Plan.summary.terrainFallbackWorldArea,
  );
  assert.deepEqual(
    mosaic.summary.firstForeignCell,
    {
      centerChunk: e202Plan.summary.firstForeignHit.centerChunk,
      selectorOffsetIndex: e202Plan.summary.firstForeignHit.offsetIndex,
      sourceZoneId: String(e202Plan.summary.firstForeignHit.sourceZoneId),
      sourceChunk: { x: 0, y: 0 },
    },
  );
});

test('40x24 映射纹理按 Y-down UV 编码，首外来格与 405 第 6 层正确', () => {
  const mosaic = clientMapSummary('299').baseMapRuntime.mosaic;
  assert.deepEqual(
    validateClientBaseMapZone299Mosaic(
      mosaic,
      resolveClientBaseMapEffectiveLayers(WORLDS.get('299')),
    ),
    {
      cellCount: 960,
      renderableCells: 779,
      terrainFallbackCells: 181,
      patchCount: 71,
      resolutionCounts: { direct: 500, neighbor: 279, empty: 181 },
    },
  );

  const mapping = buildClientBaseMapZone299MosaicTextureData(mosaic);
  assert.equal(mapping.width, ZONE_299_RUNTIME_MOSAIC_GRID.width);
  assert.equal(mapping.height, ZONE_299_RUNTIME_MOSAIC_GRID.height);
  assert.equal(mapping.width, 40);
  assert.equal(mapping.height, 24);
  assert.equal(mapping.data.byteLength, 40 * 24 * 4);
  assert.deepEqual(Array.from(mapping.data.slice(0, 4)), [0, 0, 0, 0]);

  const firstForeignIndex =
    (1011 - ZONE_299_RUNTIME_MOSAIC_GRID.xMin)
    + (1023 - ZONE_299_RUNTIME_MOSAIC_GRID.yMin)
      * ZONE_299_RUNTIME_MOSAIC_GRID.width;
  assert.equal(firstForeignIndex, 859);
  assert.deepEqual(
    Array.from(
      mapping.data.slice(firstForeignIndex * 4, firstForeignIndex * 4 + 4),
    ),
    [6, 0, 0, 2],
  );

  const direct203 = mosaic.cells[25];
  assert.deepEqual(
    {
      centerChunk: direct203.centerChunk,
      sourceZoneId: direct203.sourceZoneId,
      targetChunk: direct203.targetChunk,
      sourceChunk: direct203.sourceChunk,
      resolution: direct203.resolution,
    },
    {
      centerChunk: { x: 1017, y: 1002 },
      sourceZoneId: '203',
      targetChunk: { x: 1017, y: 1002 },
      sourceChunk: { x: 5, y: 0 },
      resolution: 'direct',
    },
  );
  assert.deepEqual(
    Array.from(mapping.data.slice(25 * 4, 25 * 4 + 4)),
    [4, 5, 0, 1],
  );
  const last = mosaic.cells[959];
  assert.deepEqual(
    {
      centerChunk: last.centerChunk,
      targetChunk: last.targetChunk,
      sourceChunk: last.sourceChunk,
    },
    {
      centerChunk: { x: 1031, y: 1025 },
      targetChunk: { x: 1031, y: 1025 },
      sourceChunk: { x: 9, y: 9 },
    },
  );
  assert.deepEqual(
    Array.from(mapping.data.slice(959 * 4, 959 * 4 + 4)),
    [2, 9, 9, 1],
  );
  assert.ok(
    (last.centerChunk.y - ZONE_299_RUNTIME_MOSAIC_GRID.yMin)
      * ZONE_299_RUNTIME_MOSAIC_GRID.width
      + (last.centerChunk.x - ZONE_299_RUNTIME_MOSAIC_GRID.xMin)
      === 959,
  );

  mosaic.cells.forEach((cell) => {
    const offset = cell.index * 4;
    const expected = cell.resolution === 'empty'
      ? [0, 0, 0, 0]
      : [
          cell.layerIndex + 1,
          cell.sourceChunk.x,
          cell.sourceChunk.y,
          cell.resolution === 'direct' ? 1 : 2,
        ];
    assert.deepEqual(
      Array.from(mapping.data.slice(offset, offset + 4)),
      expected,
      `mapping texel ${cell.index}`,
    );
  });
});

test('Zone 299 六个源层的 PNG/DDS 资产可按原版尺寸组成纹理数组', () => {
  const headers = ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS.map((zoneId) => {
    const png = getClientMapAsset(`base${zoneId}.png`);
    const dds = getClientMapAsset(`base${zoneId}.dds`);
    assert.ok(png, `missing base${zoneId}.png`);
    assert.ok(dds, `missing base${zoneId}.dds`);
    assert.ok(png.bytes > 0);
    assert.ok(dds.bytes > 0);
    assert.equal(fs.existsSync(png.filePath), true);
    assert.equal(fs.existsSync(dds.filePath), true);
    const header = parseDdsHeader(
      fs.readFileSync(dds.filePath),
      `base${zoneId}.dds`,
    );
    assert.equal(header.width, 1024);
    assert.equal(header.height, 1024);
    assert.equal(header.fourCC, 'DXT1');
    assert.equal(header.mipMapCount, 11);
    return {
      width: header.width,
      height: header.height,
      fourCC: header.fourCC,
      mipMapCount: header.mipMapCount,
    };
  });
  assert.equal(headers.length, 6);
  assert.equal(
    headers.every((header) => (
      JSON.stringify(header) === JSON.stringify(headers[0])
    )),
    true,
  );
});

test('缺失、策略漂移、越界、错误 patch 与 summary 均 fail-closed', () => {
  const mosaic = clientMapSummary('299').baseMapRuntime.mosaic;
  assertMosaicError(null, 'ZONE299_MOSAIC_RUNTIME_INVALID');

  const blocked = mutableClone(mosaic);
  blocked.status = 'blocked';
  blocked.error = {
    code: 'ZONE299_MOSAIC_RUNTIME_MISSING',
    message: 'blocked fixture',
  };
  assertMosaicError(blocked, 'ZONE299_MOSAIC_RUNTIME_MISSING');

  const policy = mutableClone(mosaic);
  policy.layerSelectionPolicy = 'weighted-neighbor-blend';
  assertMosaicError(policy, 'ZONE299_MOSAIC_RUNTIME_DRIFT');

  const mode = mutableClone(mosaic);
  mode.mode = 'legacy-owner';
  assertMosaicError(mode, 'ZONE299_MOSAIC_RUNTIME_DRIFT');

  const sourceOrder = mutableClone(mosaic);
  [sourceOrder.sourceZoneIds[4], sourceOrder.sourceZoneIds[5]] = [
    sourceOrder.sourceZoneIds[5],
    sourceOrder.sourceZoneIds[4],
  ];
  assertMosaicError(sourceOrder, 'ZONE299_MOSAIC_RUNTIME_SOURCE_DRIFT');

  const layerAsset = mutableClone(mosaic);
  layerAsset.layers[5].assetUrl = 'https://invalid.example/base405.png';
  assertMosaicError(layerAsset, 'ZONE299_MOSAIC_RUNTIME_LAYER_DRIFT');

  const cellChunk = mutableClone(mosaic);
  cellChunk.cells[859].sourceChunk.x = 1;
  assertMosaicError(cellChunk, 'ZONE299_MOSAIC_RUNTIME_CELL_DRIFT');

  const cellOwner = mutableClone(mosaic);
  cellOwner.cells[25].occupancyClaim = true;
  assertMosaicError(cellOwner, 'ZONE299_MOSAIC_RUNTIME_CELL_DRIFT');

  const patchCount = mutableClone(mosaic);
  patchCount.patches[0].cellCount = 99;
  assertMosaicError(patchCount, 'ZONE299_MOSAIC_RUNTIME_PATCH_DRIFT');

  const patchRect = mutableClone(mosaic);
  patchRect.patches[0].targetChunkRect.xMaxExclusive = 1001;
  assertMosaicError(patchRect, 'ZONE299_MOSAIC_RUNTIME_PATCH_DRIFT');

  const patchOverlap = mutableClone(mosaic);
  patchOverlap.patches[1].centerChunkRect = {
    ...patchOverlap.patches[0].centerChunkRect,
  };
  patchOverlap.patches[1].targetChunkRect = {
    ...patchOverlap.patches[0].targetChunkRect,
  };
  assertMosaicError(patchOverlap, 'ZONE299_MOSAIC_RUNTIME_PATCH_DRIFT');

  const summary = mutableClone(mosaic);
  summary.summary.renderableCells = 780;
  assertMosaicError(summary, 'ZONE299_MOSAIC_RUNTIME_CENSUS_DRIFT');

  const summaryByZone = mutableClone(mosaic);
  summaryByZone.summary.selectedByZone['200'] = 170;
  assertMosaicError(summaryByZone, 'ZONE299_MOSAIC_RUNTIME_CENSUS_DRIFT');
});

test('WebGL2 着色器、映射纹理、6 层上传与 fail-closed 路径完成接线', () => {
  assert.match(rendererSource, /uniform usampler2D uBaseMapChunkMap;/);
  assert.match(
    rendererSource,
    /vec2 mosaicCellCoordinate = \([\s\S]*?worldPosition - uBaseMapMosaicBounds\.xy[\s\S]*?\) \/ 500\.0;/,
  );
  assert.match(
    rendererSource,
    /texelFetch\(uBaseMapChunkMap, mosaicCell, 0\)/,
  );
  assert.match(rendererSource, /if \(mapping\.x > 0u\)/);
  assert.match(
    rendererSource,
    /\(targetChunk \+ localCell\) \/ 10\.0/,
  );
  assert.match(
    rendererSource,
    /sampleDetailedBaseMap\(baseMap, layer, uv\)/,
  );
  assert.match(rendererSource, /layer < uClientDetailLayerCount/);
  assert.match(
    rendererSource,
    /clientBaseMapState\.layers =\s*resolveClientBaseMapEffectiveLayers\(worldInput\)/,
  );
  assert.match(
    rendererSource,
    /ZONE299_MOSAIC_RUNTIME_MISSING/,
  );
  assert.match(rendererSource, /clientBaseMapState\.layers = \[\];/);
  assert.match(rendererSource, /e202-chunk-mosaic-fail-closed/);
  assert.match(
    rendererSource,
    /state\.uploadedLayerCount !== state\.layers\.length/,
  );
  assert.match(
    rendererSource,
    /ZONE299_MOSAIC_REQUIRED_LAYERS_INCOMPLETE/,
  );
  assert.match(rendererSource, /gl\.activeTexture\(gl\.TEXTURE7\)/);
  assert.match(
    rendererSource,
    /mosaicActive \? clientBaseMapState\.mosaicTexture : null/,
  );
  assert.match(
    rendererSource,
    /!mosaicActive[\s\S]*?'exact-atomic-zone-owner'/,
  );
  assert.match(
    rendererSource,
    /gl\.deleteTexture\(clientBaseMapState\.mosaicTexture\)/,
  );
  assert.match(rendererSource, /clientBaseMapState\.mosaicTexture = null;/);

  const uploadStart = rendererSource.indexOf(
    'function rebuildClientBaseMapMosaicTexture()',
  );
  assert.ok(uploadStart > 0);
  const uploadSource = rendererSource.slice(uploadStart, uploadStart + 4200);
  assert.match(uploadSource, /gl\.RGBA8UI/);
  assert.match(uploadSource, /gl\.RGBA_INTEGER/);
  assert.match(uploadSource, /gl\.UNSIGNED_BYTE/);
  assert.match(uploadSource, /mapping\.data/);
  assert.match(uploadSource, /gl\.NEAREST/);
  assert.match(uploadSource, /state\.mosaicTexture = texture;/);
  assert.match(uploadSource, /failClosedZone299MosaicTexture\(/);
  assert.match(uploadSource, /ZONE299_MOSAIC_MAPPING_TEXTURE_UPLOAD_FAILED/);
  assert.match(
    rendererSource,
    /function failClosedZone299MosaicTexture\([\s\S]*?state\.mosaicFailClosed = true;[\s\S]*?recordClientBaseMapBlocker/,
  );
});
