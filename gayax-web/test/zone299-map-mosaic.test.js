import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ZONE_299_CHUNK_MOSAIC_SCHEMA,
  ZONE_299_MEMBER_ZONE_IDS,
  ZONE_299_MOSAIC_EXPECTED_COUNTS,
  ZONE_299_NEIGHBOR_OFFSETS,
  ZONE_299_NEIGHBOR_TABLE_SHA256,
  ZONE_299_PARENT_BOUNDS,
  ZONE_299_PARENT_CHUNK_GRID,
  ZONE_299_REQUIRED_SOURCE_ZONE_IDS,
  ZONE_299_SOURCE_ZONE_BOUNDS,
  Zone299MosaicError,
  assertZone299ChunkMosaicPlanIntegrity,
  buildZone299ChunkMosaicPlan,
  canonicalJson,
  computeZone299ChunkMosaicPlanDigest,
  serializeZone299ChunkMosaicPlan,
  sha256Hex,
  zone299ChunkWorldRect,
  zone299NeighborTableSha256,
  zone299TargetRects,
} from '../src/zone299-map-mosaic.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const modelPath = path.join(
  repoRoot,
  'gayax-web',
  'output',
  'reverse-e202-zone299-owner-runtime-contract',
  'slot-neighbor-model.json',
);
const clientMapPath = path.join(
  repoRoot,
  'gayax-web',
  'imports',
  'gayax-client-map.json',
);

let realModel;
let realClientMap;
let realPlan;

function clone(value) {
  return structuredClone(value);
}

function buildWith(inputModel, inputClientMap) {
  return buildZone299ChunkMosaicPlan({
    model: inputModel,
    clientMap: inputClientMap,
  });
}

function assertDeepFrozen(value) {
  if (value === null || typeof value !== 'object') return;
  assert.equal(Object.isFrozen(value), true);
  for (const child of Object.values(value)) {
    assertDeepFrozen(child);
  }
}

function assertClose(actual, expected, tolerance = 1e-12) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

function cellMap(plan) {
  return new Map(plan.cells.map((cell) => [
    `${cell.centerChunk.x},${cell.centerChunk.y}`,
    cell,
  ]));
}

function forEachChunkInRect(rect, callback) {
  for (
    let y = rect.yMin;
    y < rect.yMaxExclusive;
    y += 1
  ) {
    for (
      let x = rect.xMin;
      x < rect.xMaxExclusive;
      x += 1
    ) {
      callback(x, y);
    }
  }
}

before(() => {
  realModel = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
  realClientMap = JSON.parse(fs.readFileSync(clientMapPath, 'utf8'));
  realPlan = buildWith(realModel, realClientMap);
});

test('frozen constants, canonical JSON, SHA-256 and chunk formulas are deterministic', () => {
  assert.equal(
    ZONE_299_CHUNK_MOSAIC_SCHEMA,
    'gayax.zone299.chunk-mosaic-plan.v1',
  );
  assert.deepEqual(ZONE_299_PARENT_BOUNDS, {
    minX: -4000,
    minY: 1000,
    maxX: 16000,
    maxY: 13000,
    width: 20000,
    height: 12000,
  });
  assert.deepEqual(ZONE_299_PARENT_CHUNK_GRID, {
    xMin: 992,
    xMaxExclusive: 1032,
    yMin: 1002,
    yMaxExclusive: 1026,
    width: 40,
    height: 24,
    cells: 960,
  });
  assert.deepEqual(ZONE_299_MEMBER_ZONE_IDS, [200, 201, 202, 203, 204]);
  assert.deepEqual(ZONE_299_REQUIRED_SOURCE_ZONE_IDS, [
    200,
    201,
    202,
    203,
    204,
    405,
  ]);
  assert.equal(ZONE_299_NEIGHBOR_OFFSETS.length, 37);
  assert.equal(
    zone299NeighborTableSha256(ZONE_299_NEIGHBOR_OFFSETS),
    ZONE_299_NEIGHBOR_TABLE_SHA256,
  );
  assert.deepEqual(ZONE_299_MOSAIC_EXPECTED_COUNTS.directByZone, {
    200: 100,
    201: 100,
    202: 100,
    203: 100,
    204: 100,
  });

  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  );
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(
    sha256Hex('峡谷-299'),
    'f22f40b20c9160422c3ea103ae37070dffade1c82ee2cb9bd3f9cf616688f57b',
  );
  assert.equal(
    canonicalJson({ z: 1, a: [{ y: 2, x: 3 }], m: 'v' }),
    '{"a":[{"x":3,"y":2}],"m":"v","z":1}',
  );
  assert.throws(
    () => canonicalJson({ bad: Number.POSITIVE_INFINITY }),
    /ZONE299_MOSAIC_CANONICAL_JSON_INVALID/u,
  );

  assert.deepEqual(zone299ChunkWorldRect(992, 1002), {
    minX: -4000,
    minY: 1000,
    maxX: -3500,
    maxY: 1500,
    width: 500,
    height: 500,
  });
  assert.deepEqual(zone299ChunkWorldRect(1031, 1025), {
    minX: 15500,
    minY: 12500,
    maxX: 16000,
    maxY: 13000,
    width: 500,
    height: 500,
  });
  assert.throws(
    () => zone299ChunkWorldRect(992.5, 1002),
    (error) => (
      error instanceof Zone299MosaicError
      && error.code === 'ZONE299_MOSAIC_COORDINATE_INVALID'
    ),
  );
});

test('real E202 model produces the frozen 960-cell first-hit census', () => {
  assert.equal(realPlan.schema, ZONE_299_CHUNK_MOSAIC_SCHEMA);
  assert.equal(realPlan.parentZoneId, 299);
  assert.equal(realPlan.evidenceContract.evidenceId, 'E202');
  assert.equal(realPlan.evidenceContract.modelRound, 194);
  assert.equal(realPlan.evidenceContract.staticOnly, true);
  assert.equal(realPlan.evidenceContract.runtimeClaim, false);
  assert.equal(realPlan.cells.length, 960);
  assert.deepEqual(realPlan.sourceZones.map((entry) => entry.zoneId), [
    200,
    201,
    202,
    203,
    204,
    405,
  ]);
  assert.equal(realPlan.unusedCandidateZones.length, 1);
  assert.equal(realPlan.unusedCandidateZones[0].zoneId, 406);
  assert.equal(realPlan.unusedCandidateZones[0].firstHitCells, 0);
  assert.equal(realPlan.unusedCandidateZones[0].runtimeVisibility, 'open');

  const summary = realPlan.summary;
  assert.deepEqual(summary.resolutionCounts, {
    direct: 500,
    neighbor: 279,
    empty: 181,
  });
  assert.deepEqual(summary.sourceZoneCellCounts, {
    200: 171,
    201: 126,
    202: 135,
    203: 135,
    204: 181,
    405: 31,
  });
  assert.deepEqual(summary.sourceZoneDirectCounts, {
    200: 100,
    201: 100,
    202: 100,
    203: 100,
    204: 100,
  });
  assert.deepEqual(summary.sourceZoneNeighborCounts, {
    200: 71,
    201: 26,
    202: 35,
    203: 35,
    204: 81,
    405: 31,
  });
  assert.equal(summary.renderableCells, 779);
  assert.equal(summary.selectedUniqueTargetCoordinates, 510);
  assert.equal(summary.candidateCoordinateUniverse, 560);
  assert.equal(summary.patchCount, 71);
  assert.deepEqual(summary.patchesByZone, {
    200: 16,
    201: 4,
    202: 7,
    203: 10,
    204: 25,
    405: 9,
  });
  assert.deepEqual(summary.patchCellsByZone, {
    200: 171,
    201: 126,
    202: 135,
    203: 135,
    204: 181,
    405: 31,
  });
  assert.equal(summary.terrainFallbackRegionCount, 15);
  assert.equal(summary.terrainFallbackCells, 181);
  assert.equal(summary.worldArea, 240_000_000);
  assert.equal(summary.coveredWorldArea, 194_750_000);
  assert.equal(summary.terrainFallbackWorldArea, 45_250_000);
  assert.equal(summary.coveredAreaRatio, 0.8114583333333333);
  assert.deepEqual(summary.externalCandidateHits, {
    405: 31,
    406: 0,
  });
  assert.deepEqual(summary.firstForeignHit, {
    centerChunk: { x: 1011, y: 1023 },
    offsetIndex: 25,
    targetChunk: { x: 1012, y: 1026 },
    sourceZoneId: 405,
  });
  assert.equal(summary.occupancyClaim, false);
  assert.equal(summary.slotResidencyClaimed, false);
  assert.equal(summary.drawGateClaimed, false);
  assert.equal(summary.pixelParityClaimed, false);

  assert.deepEqual(realPlan.cells[0].centerChunk, { x: 992, y: 1002 });
  assert.deepEqual(realPlan.cells.at(-1).centerChunk, { x: 1031, y: 1025 });
  assert.equal(realPlan.cells.at(-1).resolution, 'direct');
  assert.equal(realPlan.cells.at(-1).sourceZoneId, 201);
  assert.equal(
    realPlan.cells.some((cell) => cell.sourceZoneId === 406),
    false,
  );
  assert.equal(
    realPlan.patches.some((patch) => patch.sourceZoneId === 406),
    false,
  );
});

test('locked key cells preserve direct, neighbor, foreign-edge and empty semantics', () => {
  const byCoord = cellMap(realPlan);
  const direct = byCoord.get('1012,1002');
  assert.equal(direct.resolution, 'direct');
  assert.equal(direct.sourceZoneId, 203);
  assert.deepEqual(direct.targetChunk, { x: 1012, y: 1002 });
  assert.deepEqual(direct.selectorOffset, { index: 0, dx: 0, dy: 0 });
  assert.deepEqual(direct.targetWorldRect, {
    minX: 6000,
    minY: 1000,
    maxX: 6500,
    maxY: 1500,
    width: 500,
    height: 500,
  });
  assert.deepEqual(direct.targetZoneLocalRect, {
    minX: 0,
    minY: 0,
    maxX: 500,
    maxY: 500,
    width: 500,
    height: 500,
  });
  assert.deepEqual(direct.targetZoneNormalizedRect, {
    u0: 0,
    v0: 0,
    u1: 0.1,
    v1: 0.1,
  });
  assert.deepEqual(direct.targetImagePixelRect, {
    x0: 0,
    y0: 0,
    x1: 102.4,
    y1: 102.4,
    width: 102.4,
    height: 102.4,
  });

  const memberRecovery = byCoord.get('1009,1002');
  assert.equal(memberRecovery.resolution, 'neighbor');
  assert.equal(memberRecovery.sourceZoneId, 203);
  assert.deepEqual(memberRecovery.targetChunk, { x: 1012, y: 1002 });
  assert.deepEqual(memberRecovery.selectorOffset, {
    index: 21,
    dx: 3,
    dy: 0,
  });
  assert.deepEqual(memberRecovery.candidateZoneIds, [203]);

  const foreignEdge = byCoord.get('1011,1023');
  assert.equal(foreignEdge.index, 859);
  assert.equal(foreignEdge.resolution, 'neighbor');
  assert.equal(foreignEdge.sourceZoneId, 405);
  assert.deepEqual(foreignEdge.targetChunk, { x: 1012, y: 1026 });
  assert.deepEqual(foreignEdge.selectorOffset, {
    index: 25,
    dx: 1,
    dy: 3,
  });
  assert.deepEqual(foreignEdge.centerWorldRect, {
    minX: 5500,
    minY: 11500,
    maxX: 6000,
    maxY: 12000,
    width: 500,
    height: 500,
  });
  assert.deepEqual(foreignEdge.targetWorldRect, {
    minX: 6000,
    minY: 13000,
    maxX: 6500,
    maxY: 13500,
    width: 500,
    height: 500,
  });
  assert.deepEqual(foreignEdge.targetZoneLocalRect, {
    minX: 0,
    minY: 0,
    maxX: 500,
    maxY: 500,
    width: 500,
    height: 500,
  });
  assert.equal(foreignEdge.targetZoneNormalizedRect.u0, 0);
  assert.equal(foreignEdge.targetZoneNormalizedRect.v0, 0);
  assert.equal(foreignEdge.targetZoneNormalizedRect.u1, 0.1);
  assert.equal(foreignEdge.targetZoneNormalizedRect.v1, 0.1);

  const empty = byCoord.get('992,1002');
  assert.equal(empty.resolution, 'empty');
  assert.equal(empty.sourceZoneId, 0);
  assert.equal(empty.renderOwner, 'terrain-fallback');
  assert.equal(empty.targetChunk, null);
  assert.equal(empty.targetWorldRect, null);
  assert.equal(empty.targetZoneLocalRect, null);
  assert.equal(empty.targetZoneNormalizedRect, null);
  assert.equal(empty.targetImagePixelRect, null);
  assert.equal(empty.selectorOffset, null);
  assert.deepEqual(empty.terrainFallback, {
    kind: 'terrain-fallback/no-owner',
    reason: 'no-selector-candidate-across-37-offsets',
  });
  assert.equal(empty.occupancyClaim, false);
});

test('every exact cell satisfies world, local, Y-down UV and pixel formulas', () => {
  const sourceById = new Map(
    realPlan.sourceZones.map((entry) => [entry.zoneId, entry]),
  );
  let directCount = 0;
  let neighborCount = 0;
  let emptyCount = 0;

  for (let index = 0; index < realPlan.cells.length; index += 1) {
    const cell = realPlan.cells[index];
    const expectedX = ZONE_299_PARENT_CHUNK_GRID.xMin
      + (index % ZONE_299_PARENT_CHUNK_GRID.width);
    const expectedY = ZONE_299_PARENT_CHUNK_GRID.yMin
      + Math.floor(index / ZONE_299_PARENT_CHUNK_GRID.width);
    assert.equal(cell.index, index);
    assert.deepEqual(cell.centerChunk, { x: expectedX, y: expectedY });
    assert.deepEqual(
      cell.centerWorldRect,
      zone299ChunkWorldRect(expectedX, expectedY),
    );
    assert.equal(cell.centerWorldRect.width, 500);
    assert.equal(cell.centerWorldRect.height, 500);
    assert.equal(
      cell.centerWorldRect.minX >= ZONE_299_PARENT_BOUNDS.minX
      && cell.centerWorldRect.minY >= ZONE_299_PARENT_BOUNDS.minY
      && cell.centerWorldRect.maxX <= ZONE_299_PARENT_BOUNDS.maxX
      && cell.centerWorldRect.maxY <= ZONE_299_PARENT_BOUNDS.maxY,
      true,
    );
    assert.equal(cell.occupancyClaim, false);

    if (cell.resolution === 'empty') {
      emptyCount += 1;
      assert.equal(cell.renderOwner, 'terrain-fallback');
      assert.equal(cell.sourceZoneId, 0);
      assert.equal(cell.targetChunk, null);
      assert.equal(cell.targetWorldRect, null);
      assert.equal(cell.targetZoneLocalRect, null);
      assert.equal(cell.targetZoneNormalizedRect, null);
      assert.equal(cell.targetImagePixelRect, null);
      continue;
    }

    if (cell.resolution === 'direct') {
      directCount += 1;
      assert.deepEqual(cell.targetChunk, cell.centerChunk);
      assert.equal(cell.selectorOffset.index, 0);
    } else {
      neighborCount += 1;
      assert.equal(cell.resolution, 'neighbor');
      assert.ok(cell.selectorOffset.index > 0);
    }
    assert.equal(cell.renderOwner, 'source-zone');
    assert.equal(cell.terrainFallback, null);

    const source = sourceById.get(cell.sourceZoneId);
    assert.ok(source);
    assert.deepEqual(source.sourceBounds, (
      ZONE_299_SOURCE_ZONE_BOUNDS[String(cell.sourceZoneId)]
    ));
    assert.deepEqual(
      cell.targetWorldRect,
      zone299ChunkWorldRect(
        cell.targetChunk.x,
        cell.targetChunk.y,
      ),
    );
    assert.equal(
      cell.targetWorldRect.minX
        - source.sourceBounds.minX,
      cell.targetZoneLocalRect.minX,
    );
    assert.equal(
      cell.targetWorldRect.minY
        - source.sourceBounds.minY,
      cell.targetZoneLocalRect.minY,
    );
    assert.equal(
      cell.targetZoneLocalRect.maxX,
      cell.targetZoneLocalRect.minX + 500,
    );
    assert.equal(
      cell.targetZoneLocalRect.maxY,
      cell.targetZoneLocalRect.minY + 500,
    );
    const expectedUv = {
      u0: cell.targetZoneLocalRect.minX / source.sourceBounds.width,
      v0: cell.targetZoneLocalRect.minY / source.sourceBounds.height,
      u1: cell.targetZoneLocalRect.maxX / source.sourceBounds.width,
      v1: cell.targetZoneLocalRect.maxY / source.sourceBounds.height,
    };
    assert.deepEqual(cell.targetZoneNormalizedRect, expectedUv);
    assert.equal(cell.targetZoneNormalizedRect.u0 >= 0, true);
    assert.equal(cell.targetZoneNormalizedRect.v0 >= 0, true);
    assert.equal(cell.targetZoneNormalizedRect.u1 <= 1, true);
    assert.equal(cell.targetZoneNormalizedRect.v1 <= 1, true);
    assertClose(
      cell.targetZoneNormalizedRect.u1
        - cell.targetZoneNormalizedRect.u0,
      0.1,
    );
    assertClose(
      cell.targetZoneNormalizedRect.v1
        - cell.targetZoneNormalizedRect.v0,
      0.1,
    );
    assert.deepEqual(cell.targetImagePixelRect, {
      x0: cell.targetZoneNormalizedRect.u0 * source.image.width,
      y0: cell.targetZoneNormalizedRect.v0 * source.image.height,
      x1: cell.targetZoneNormalizedRect.u1 * source.image.width,
      y1: cell.targetZoneNormalizedRect.v1 * source.image.height,
      width:
        (cell.targetZoneLocalRect.width / source.sourceBounds.width)
        * source.image.width,
      height:
        (cell.targetZoneLocalRect.height / source.sourceBounds.height)
        * source.image.height,
    });
  }

  assert.deepEqual({ directCount, neighborCount, emptyCount }, {
    directCount: 500,
    neighborCount: 279,
    emptyCount: 181,
  });
  const byCoord = cellMap(realPlan);
  assert.equal(
    byCoord.get('1012,1003').targetZoneNormalizedRect.v0,
    0.1,
  );
  assert.equal(
    byCoord.get('1012,1002').targetZoneNormalizedRect.v0,
    0,
  );
  assert.throws(
    () => zone299TargetRects({
      targetChunk: { x: 1032, y: 1026 },
      sourceBounds: ZONE_299_SOURCE_ZONE_BOUNDS['405'],
    }),
    /ZONE299_MOSAIC_TARGET_OUT_OF_BOUNDS/u,
  );
});

test('71 render patches and 15 fallback regions tile exact cells without overlap', () => {
  const byCoord = cellMap(realPlan);
  const renderCovered = new Set();
  const sortedPatches = [...realPlan.patches].sort((left, right) => (
    left.sourceZoneId - right.sourceZoneId
    || left.selectorOffset.index - right.selectorOffset.index
    || left.centerChunkRect.yMin - right.centerChunkRect.yMin
    || left.centerChunkRect.xMin - right.centerChunkRect.xMin
  ));
  assert.deepEqual(realPlan.patches, sortedPatches);

  let renderCellTotal = 0;
  for (let index = 0; index < realPlan.patches.length; index += 1) {
    const patch = realPlan.patches[index];
    assert.equal(patch.patchId, `P${String(index + 1).padStart(3, '0')}`);
    assert.equal(patch.occupancyClaim, false);
    assert.equal(patch.cellCount,
      patch.centerChunkRect.width * patch.centerChunkRect.height);
    assert.equal(
      patch.coveredWorldArea,
      patch.cellCount * 250_000,
    );
    assert.equal(
      patch.targetChunkRect.xMin,
      patch.centerChunkRect.xMin + patch.selectorOffset.dx,
    );
    assert.equal(
      patch.targetChunkRect.yMin,
      patch.centerChunkRect.yMin + patch.selectorOffset.dy,
    );
    let counted = 0;
    forEachChunkInRect(patch.centerChunkRect, (x, y) => {
      counted += 1;
      const coordinate = `${x},${y}`;
      assert.equal(renderCovered.has(coordinate), false);
      renderCovered.add(coordinate);
      const cell = byCoord.get(coordinate);
      assert.ok(cell);
      assert.equal(cell.renderOwner, 'source-zone');
      assert.equal(cell.sourceZoneId, patch.sourceZoneId);
      assert.equal(cell.resolution, patch.resolution);
      assert.deepEqual(cell.selectorOffset, patch.selectorOffset);
      assert.deepEqual(
        cell.targetChunk,
        {
          x: x + patch.selectorOffset.dx,
          y: y + patch.selectorOffset.dy,
        },
      );
    });
    assert.equal(counted, patch.cellCount);
    assert.equal(
      patch.targetWorldRect.minX,
      patch.centerWorldRect.minX
        + patch.selectorOffset.dx * 500,
    );
    assert.equal(
      patch.targetWorldRect.minY,
      patch.centerWorldRect.minY
        + patch.selectorOffset.dy * 500,
    );
    renderCellTotal += patch.cellCount;
  }
  assert.equal(renderCovered.size, 779);
  assert.equal(renderCellTotal, 779);
  assert.equal(
    realPlan.cells.filter((cell) => cell.renderOwner === 'source-zone').length,
    779,
  );
  assert.equal(realPlan.patches[0].patchId, 'P001');
  assert.equal(realPlan.patches[0].sourceZoneId, 200);
  assert.equal(realPlan.patches[0].cellCount, 100);
  assert.equal(realPlan.patches[0].resolution, 'direct');

  const fallbackCovered = new Set();
  let fallbackTotal = 0;
  for (let index = 0; index < realPlan.terrainFallbackRegions.length; index += 1) {
    const region = realPlan.terrainFallbackRegions[index];
    assert.equal(region.regionId, `F${String(index + 1).padStart(3, '0')}`);
    assert.equal(region.kind, 'terrain-fallback/no-owner');
    assert.equal(region.renderOwner, 'terrain-fallback');
    assert.equal(region.occupancyClaim, false);
    assert.equal(
      region.cellCount,
      region.centerChunkRect.width * region.centerChunkRect.height,
    );
    let counted = 0;
    forEachChunkInRect(region.centerChunkRect, (x, y) => {
      counted += 1;
      const coordinate = `${x},${y}`;
      assert.equal(fallbackCovered.has(coordinate), false);
      fallbackCovered.add(coordinate);
      assert.equal(byCoord.get(coordinate).renderOwner, 'terrain-fallback');
      assert.equal(byCoord.get(coordinate).resolution, 'empty');
    });
    assert.equal(counted, region.cellCount);
    fallbackTotal += region.cellCount;
  }
  assert.equal(fallbackCovered.size, 181);
  assert.equal(fallbackTotal, 181);
  assert.equal(
    [...renderCovered].some((coordinate) => fallbackCovered.has(coordinate)),
    false,
  );
});

test('plan is immutable, deterministic and protected by a content digest', () => {
  const secondPlan = buildWith(realModel, realClientMap);
  assert.deepEqual(secondPlan, realPlan);
  assert.equal(
    serializeZone299ChunkMosaicPlan(secondPlan),
    serializeZone299ChunkMosaicPlan(realPlan),
  );
  assert.deepEqual(
    assertZone299ChunkMosaicPlanIntegrity(realPlan),
    {
      passed: true,
      algorithm: 'sha256',
      digest: realPlan.integrity.digest,
    },
  );
  assert.match(realPlan.integrity.digest, /^[0-9a-f]{64}$/u);
  assert.equal(
    computeZone299ChunkMosaicPlanDigest(realPlan),
    realPlan.integrity.digest,
  );
  assertDeepFrozen(realPlan);
  assert.equal(Object.isFrozen(realModel.cells), false);
  assert.equal(Object.isFrozen(realClientMap.maps), false);

  const tampered = clone(realPlan);
  tampered.cells[0].sourceZoneId = 200;
  assert.notEqual(
    computeZone299ChunkMosaicPlanDigest(tampered),
    realPlan.integrity.digest,
  );
  assert.throws(
    () => assertZone299ChunkMosaicPlanIntegrity(tampered),
    /ZONE299_MOSAIC_PLAN_INTEGRITY_MISMATCH/u,
  );
  const serialized = serializeZone299ChunkMosaicPlan(realPlan);
  assert.equal(serialized.endsWith('\n'), true);
  assert.equal(serialized.endsWith('\n\n'), false);
});

test('tampered E202 identity, cells, census and candidate model fail closed', () => {
  const cases = [
    {
      label: 'schema',
      mutate: (model) => {
        model.schema = 'tampered';
      },
      pattern: /ZONE299_MOSAIC_E202_INVALID/u,
    },
    {
      label: 'runtime claim',
      mutate: (model) => {
        model.runtimeClaim = true;
      },
      pattern: /ZONE299_MOSAIC_E202_INVALID/u,
    },
    {
      label: 'bounding grid',
      mutate: (model) => {
        model.boundingGrid.width = 41;
      },
      pattern: /ZONE299_MOSAIC_E202_DRIFT/u,
    },
    {
      label: 'neighbor table',
      mutate: (model) => {
        [model.neighborTable.offsets[0], model.neighborTable.offsets[1]] = [
          model.neighborTable.offsets[1],
          model.neighborTable.offsets[0],
        ];
      },
      pattern: /ZONE299_MOSAIC_E202_DRIFT/u,
    },
    {
      label: 'cell count',
      mutate: (model) => {
        model.cells.pop();
      },
      pattern: /ZONE299_MOSAIC_E202_INVALID/u,
    },
    {
      label: 'cell order',
      mutate: (model) => {
        model.cells[0].x = 993;
      },
      pattern: /ZONE299_MOSAIC_E202_DRIFT/u,
    },
    {
      label: 'cell owner',
      mutate: (model) => {
        model.cells[18].directOwner = 204;
      },
      pattern: /ZONE299_MOSAIC_E202_CELL_DRIFT/u,
    },
    {
      label: 'cell candidate list',
      mutate: (model) => {
        model.cells[0].candidateZones.push(405);
      },
      pattern: /ZONE299_MOSAIC_E202_CELL_DRIFT/u,
    },
    {
      label: 'cell first neighbor',
      mutate: (model) => {
        model.cells[859].firstNeighborTarget = [1013, 1026];
      },
      pattern: /ZONE299_MOSAIC_E202_CELL_DRIFT/u,
    },
    {
      label: 'coverage',
      mutate: (model) => {
        model.coverage.noCandidate = 180;
      },
      pattern: /ZONE299_MOSAIC_E202_DRIFT/u,
    },
    {
      label: 'full candidate scalar',
      mutate: (model) => {
        model.fullCandidateModel.uniqueCandidateCoordinates = 559;
      },
      pattern: /ZONE299_MOSAIC_E202_DRIFT/u,
    },
    {
      label: 'full candidate distribution',
      mutate: (model) => {
        model.fullCandidateModel.perCenterUniqueCandidateCountDistribution[1] = 483;
      },
      pattern: /ZONE299_MOSAIC_E202_DRIFT/u,
    },
    {
      label: 'per-zone offset checks',
      mutate: (model) => {
        model.fullCandidateModel.perZoneOffsetChecks[0].offsetChecks += 1;
      },
      pattern: /ZONE299_MOSAIC_E202_DRIFT/u,
    },
    {
      label: 'external coordinate range',
      mutate: (model) => {
        model.fullCandidateModel.externalCandidateCoordinates['405'].count = 29;
      },
      pattern: /ZONE299_MOSAIC_E202_DRIFT/u,
    },
    {
      label: 'edge scenario',
      mutate: (model) => {
        model.slotLifecycle.scenarios.edge405FirstHit.expectedZoneId = 406;
      },
      pattern: /ZONE299_MOSAIC_E202_DRIFT/u,
    },
  ];

  for (const { label, mutate, pattern } of cases) {
    const model = clone(realModel);
    mutate(model);
    assert.throws(
      () => buildWith(model, realClientMap),
      pattern,
      label,
    );
  }
});

test('missing, drifted or malformed source-zone maps fail closed', () => {
  assert.throws(
    () => buildZone299ChunkMosaicPlan({ model: realModel }),
    /ZONE299_MOSAIC_SOURCE_MISSING/u,
  );

  const missingZone = clone(realClientMap);
  missingZone.maps = missingZone.maps.filter((entry) => entry.id !== '204');
  assert.throws(
    () => buildWith(realModel, missingZone),
    /ZONE299_MOSAIC_SOURCE_MISSING/u,
  );

  const missingBounds = clone(realClientMap);
  delete missingBounds.maps.find((entry) => entry.id === '203').sourceBounds;
  assert.throws(
    () => buildWith(realModel, missingBounds),
    /ZONE299_MOSAIC_SOURCE_BOUNDS_INVALID/u,
  );

  const driftedBounds = clone(realClientMap);
  driftedBounds.maps.find((entry) => entry.id === '202').sourceBounds.minX += 500;
  assert.throws(
    () => buildWith(realModel, driftedBounds),
    /ZONE299_MOSAIC_SOURCE_BOUNDS_INVALID|ZONE299_MOSAIC_RECT_INVALID/u,
  );

  const badImageSize = clone(realClientMap);
  badImageSize.maps.find((entry) => entry.id === '201')
    .basePng.header.width = 2048;
  assert.throws(
    () => buildWith(realModel, badImageSize),
    /ZONE299_MOSAIC_SOURCE_INVALID/u,
  );

  const missingHash = clone(realClientMap);
  delete missingHash.maps.find((entry) => entry.id === '200').basePng.file.sha256;
  assert.throws(
    () => buildWith(realModel, missingHash),
    /ZONE299_MOSAIC_SOURCE_INVALID/u,
  );

  const duplicateMap = clone(realClientMap);
  duplicateMap.maps.push(clone(
    duplicateMap.maps.find((entry) => entry.id === '200'),
  ));
  assert.throws(
    () => buildWith(realModel, duplicateMap),
    /ZONE299_MOSAIC_SOURCE_INVALID/u,
  );

  const badUnusedCandidate = clone(realClientMap);
  badUnusedCandidate.maps.find((entry) => entry.id === '406')
    .sourceBounds.maxY -= 500;
  assert.throws(
    () => buildWith(realModel, badUnusedCandidate),
    /ZONE299_MOSAIC_SOURCE_BOUNDS_INVALID|ZONE299_MOSAIC_RECT_INVALID/u,
  );

  const explicitMaps = buildZone299ChunkMosaicPlan({
    model: realModel,
    zoneMaps: clone(realClientMap.maps),
  });
  assert.deepEqual(explicitMaps, realPlan);
});
