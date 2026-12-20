import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ZONE_299_NEIGHBOR_OFFSETS,
  ZONE_299_NEIGHBOR_TABLE_SHA256,
  ZONE_299_PARENT_BOUNDS,
  ZONE_299_SELECTOR_CENSUS_EXPECTATION,
  ZONE_299_ZONES_TEXT_SHA256,
  assertZone299SelectorCensus,
  createZone299MapSelector,
  createZone299MapSelectorFromData,
  parseZonesText,
  resolveSelectorZone,
  validateZone299ZonesSource,
  zone299NeighborOffsetsSha256,
} from '../src/zone299-map-selector.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const defaultZonesTextPath = path.join(
  repoRoot,
  'gayax-web',
  'imports',
  'gayax-client',
  'lang',
  '936',
  'zones.txt',
);

test('Zone 299 selector 从冻结 zones.txt 精确还原 960 格候选统计', () => {
  const selector = createZone299MapSelector();
  const summary = selector.getContractSummary();
  const census = selector.getCensus();

  assert.equal(summary.schema, 'gayax.zone299.map-selector.v1');
  assert.equal(summary.mode, 'candidate-selection-only');
  assert.equal(summary.source.sha256, ZONE_299_ZONES_TEXT_SHA256);
  assert.deepEqual(summary.source.summary, {
    records: 49,
    uniqueZoneIds: 49,
    bit1Pass: 36,
    bit2Pass: 46,
  });
  assert.equal(summary.neighborOffsetCount, 37);
  assert.equal(summary.neighborTableSha256, ZONE_299_NEIGHBOR_TABLE_SHA256);
  assert.deepEqual(summary.parentChunkRect, {
    xMin: 992,
    yMin: 1002,
    width: 40,
    height: 24,
    xMaxExclusive: 1032,
    yMaxExclusive: 1026,
  });
  assert.equal(census.chunksScanned, 960);
  assert.equal(census.mapped, 500);
  assert.equal(census.unmapped, 460);
  assert.equal(census.neighborRecovered, 279);
  assert.equal(census.neighborRecoveredKnownMembers, 248);
  assert.equal(census.neighborEmpty, 181);
  assert.equal(census.foreignHits, 31);
  assert.deepEqual(census.directCounts, {
    200: 100,
    201: 100,
    202: 100,
    203: 100,
    204: 100,
  });
  assert.deepEqual(census.neighborCounts, {
    200: 71,
    201: 26,
    202: 35,
    203: 35,
    204: 81,
    405: 31,
  });
  assert.deepEqual(census.foreignHitCounts, { 405: 31 });
  assert.deepEqual(census.firstForeignHit, {
    chunkX: 1011,
    chunkY: 1023,
    offsetIndex: 25,
    dx: 1,
    dy: 3,
    targetChunkX: 1012,
    targetChunkY: 1026,
    resolvedZoneId: 405,
  });
  assert.deepEqual(
    assertZone299SelectorCensus(census),
    { passed: true, mismatches: [] },
  );
  assert.equal(census.occupancyClaim, false);
  assert.equal(summary.occupancyClaim, false);
  assert.equal(summary.slotOccupancyImplemented, false);
  assert.equal(summary.slotCountContractSeparate, 64);
  assert.equal(summary.knownMemberCount, 5);
  assert.deepEqual(
    selector.getMemberGridRects().map((entry) => entry.worldRect),
    [
      {
        minX: -4000, minY: 5500, maxX: 1000, maxY: 10500,
        width: 5000, height: 5000,
      },
      {
        minX: 11000, minY: 8000, maxX: 16000, maxY: 13000,
        width: 5000, height: 5000,
      },
      {
        minX: 11000, minY: 3000, maxX: 16000, maxY: 8000,
        width: 5000, height: 5000,
      },
      {
        minX: 6000, minY: 1000, maxX: 11000, maxY: 6000,
        width: 5000, height: 5000,
      },
      {
        minX: 1000, minY: 3000, maxX: 6000, maxY: 8000,
        width: 5000, height: 5000,
      },
    ],
  );
});

test('直接命中严格按声明顺序，Zone 200 先于 299 遮蔽同矩形', () => {
  const selector = createZone299MapSelector();
  const samples = [
    [992, 1011, 200],
    [1022, 1016, 201],
    [1022, 1006, 202],
    [1012, 1002, 203],
    [1002, 1006, 204],
  ];
  for (const [chunkX, chunkY, expectedZoneId] of samples) {
    const candidate = selector.resolveChunk(chunkX, chunkY);
    assert.equal(candidate.resolution, 'direct');
    assert.equal(candidate.directZoneId, expectedZoneId);
    assert.equal(candidate.candidateZoneId, expectedZoneId);
    assert.equal(candidate.isKnownMember, true);
    assert.equal(candidate.isForeign, false);
    assert.equal(candidate.offsetIndex, null);
    assert.equal(candidate.occupancyClaim, false);
  }

  const parentCandidate = selector.resolveChunk(1000, 1015);
  assert.equal(parentCandidate.directZoneId, 200);
  assert.notEqual(parentCandidate.candidateZoneId, 299);

  const source = validateZone299ZonesSource(
    fs.readFileSync(defaultZonesTextPath),
  );
  assert.equal(source.records[15].id, 204);
  assert.equal(source.records[16].id, 200);
  assert.equal(source.records[20].id, 299);
  assert.deepEqual(
    source.records[16].xMin === source.records[20].xMin
      && source.records[16].yMin === source.records[20].yMin
      && source.records[16].gridWidth === source.records[20].gridWidth
      && source.records[16].gridHeight === source.records[20].gridHeight,
    true,
  );
});

test('37 邻域按表顺序首命中，并保留恢复、外来与空位语义', () => {
  const selector = createZone299MapSelector();
  const foreign = selector.resolveChunk(1011, 1023);
  assert.deepEqual(foreign, {
    chunkX: 1011,
    chunkY: 1023,
    resolution: 'neighbor',
    directZoneId: 0,
    candidateZoneId: 405,
    isKnownMember: false,
    isForeign: true,
    offsetIndex: 25,
    targetChunkX: 1012,
    targetChunkY: 1026,
    occupancyClaim: false,
  });

  const entries = selector.buildCandidateMap();
  assert.equal(entries.length, 960);
  const knownRecovered = entries.find((candidate) => (
    candidate.resolution === 'neighbor' && candidate.isKnownMember
  ));
  assert.ok(knownRecovered);
  assert.equal(
    knownRecovered.candidateZoneId,
    resolveSelectorZone(
      validateZone299ZonesSource(
        fs.readFileSync(defaultZonesTextPath),
      ).records,
      knownRecovered.targetChunkX,
      knownRecovered.targetChunkY,
    ),
  );
  assert.ok(ZONE_299_NEIGHBOR_OFFSETS[knownRecovered.offsetIndex]);
  const firstEmpty = entries.find(
    (candidate) => candidate.resolution === 'empty',
  );
  assert.ok(firstEmpty);
  assert.equal(firstEmpty.candidateZoneId, 0);
  assert.equal(firstEmpty.targetChunkX, null);
  assert.equal(firstEmpty.targetChunkY, null);
  assert.equal(firstEmpty.occupancyClaim, false);
  assert.equal(
    entries.filter((candidate) => candidate.resolution === 'neighbor').length,
    279,
  );
  assert.equal(
    entries.filter((candidate) => candidate.resolution === 'empty').length,
    181,
  );
});

test('原始 37 邻域表保持字节哈希且不可重复声明', () => {
  assert.equal(ZONE_299_NEIGHBOR_OFFSETS.length, 37);
  assert.equal(
    new Set(ZONE_299_NEIGHBOR_OFFSETS.map((entry) => entry.join(','))).size,
    37,
  );
  assert.equal(
    zone299NeighborOffsetsSha256(),
    ZONE_299_NEIGHBOR_TABLE_SHA256,
  );
  assert.ok(Object.isFrozen(ZONE_299_NEIGHBOR_OFFSETS));
  assert.ok(ZONE_299_NEIGHBOR_OFFSETS.every(Object.isFrozen));
});

test('通用 parser 保留声明顺序、运行标志并跳过 bit1 未置位记录', () => {
  const source = parseZonesText([
    '#10',
    'first',
    '0 0',
    '2',
    '1000 1000',
    '1 1',
    '#30',
    'ineligible',
    '0 0',
    '0',
    '1000 1000',
    '1 1',
    '#20',
    'second',
    '0 0',
    '2',
    '1000 1000',
    '1 1',
    '',
  ].join('\n'));
  assert.deepEqual(source.records.map((record) => record.id), [10, 30, 20]);
  assert.equal(source.records[0].selectorEligible, true);
  assert.equal(source.records[1].selectorEligible, false);
  assert.equal(source.records[2].selectorEligible, true);
  assert.equal(resolveSelectorZone(source.records, 1000, 1000), 10);

  const selector = createZone299MapSelectorFromData({
    records: source.records,
    neighborOffsets: [[0, 0], [1, 0]],
    parentBounds: {
      minX: 0,
      minY: 0,
      width: 500,
      height: 500,
    },
    knownMemberZones: [],
  });
  assert.equal(selector.resolveChunk(1000, 1000).candidateZoneId, 10);
  assert.equal(selector.getCensus().directCounts[10], 1);
});

test('缺失、哈希漂移、损坏源和非法合同均 fail-closed', () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-zone299-selector-'),
  );
  try {
    const missingPath = path.join(temporaryDirectory, 'missing-zones.txt');
    assert.throws(
      () => createZone299MapSelector({ zonesTextPath: missingPath }),
      (error) => error.code === 'ZONE299_SELECTOR_SOURCE_MISSING',
    );

    const tamperedPath = path.join(temporaryDirectory, 'zones.txt');
    const tampered = Buffer.from(fs.readFileSync(defaultZonesTextPath));
    tampered[0] = tampered[0] === 0x23 ? 0x24 : 0x23;
    fs.writeFileSync(tamperedPath, tampered);
    assert.throws(
      () => createZone299MapSelector({ zonesTextPath: tamperedPath }),
      (error) => error.code === 'ZONE299_SELECTOR_SOURCE_HASH_MISMATCH',
    );

    assert.throws(
      () => createZone299MapSelector({
        zonesText: 'not a valid zones source',
      }),
      (error) => error.code === 'ZONE299_SELECTOR_SOURCE_HASH_MISMATCH',
    );
    assert.throws(
      () => parseZonesText('#1\nname\n0 0\n2\n1 2 3\n1 1\n'),
      (error) => error.code === 'ZONE299_SELECTOR_SOURCE_INVALID',
    );
    assert.throws(
      () => createZone299MapSelector({ zonesText: 'x', zonesTextPath: 'y' }),
      (error) => error.code === 'ZONE299_SELECTOR_SOURCE_AMBIGUOUS',
    );

    const baseRecord = {
      id: 200,
      xMin: 0,
      yMin: 0,
      gridWidth: 1,
      gridHeight: 1,
      runtimeFlags: 6,
      selectorEligible: true,
    };
    assert.throws(
      () => createZone299MapSelectorFromData({
        records: [baseRecord],
        neighborOffsets: [[0, 0], [0, 0]],
        parentBounds: ZONE_299_PARENT_BOUNDS,
        knownMemberZones: [],
      }),
      (error) => error.code === 'ZONE299_SELECTOR_SOURCE_INVALID',
    );
    assert.throws(
      () => createZone299MapSelectorFromData({
        records: [{ ...baseRecord, xMin: 0.5 }],
        neighborOffsets: ZONE_299_NEIGHBOR_OFFSETS,
        parentBounds: ZONE_299_PARENT_BOUNDS,
        knownMemberZones: [],
      }),
      (error) => error.code === 'ZONE299_SELECTOR_SOURCE_INVALID',
    );
    assert.throws(
      () => createZone299MapSelectorFromData({
        records: [baseRecord],
        neighborOffsets: ZONE_299_NEIGHBOR_OFFSETS,
        parentBounds: { minX: 1, minY: 0, width: 500, height: 500 },
        knownMemberZones: [],
      }),
      (error) => error.code === 'ZONE299_SELECTOR_SOURCE_INVALID',
    );

    const selector = createZone299MapSelector();
    assert.throws(
      () => selector.resolveChunk(1.5, 2),
      (error) => error.code === 'ZONE299_SELECTOR_COORDINATE_INVALID',
    );
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

test('selector 合同不可变，明确隔离候选坐标与 64 槽绘制占用', () => {
  const selector = createZone299MapSelector();
  const summary = selector.getContractSummary();
  const candidate = selector.resolveChunk(1000, 1015);
  assert.ok(Object.isFrozen(selector));
  assert.ok(Object.isFrozen(summary));
  assert.ok(Object.isFrozen(summary.knownMemberZones));
  assert.ok(Object.isFrozen(summary.parentBounds));
  assert.ok(Object.isFrozen(candidate));
  assert.throws(
    () => {
      candidate.candidateZoneId = 299;
    },
    TypeError,
  );
  assert.equal(candidate.candidateZoneId, 200);
  assert.deepEqual(
    summary.knownMemberZones,
    ZONE_299_SELECTOR_CENSUS_EXPECTATION.directByZone
      ? [200, 201, 202, 203, 204]
      : [],
  );
});
