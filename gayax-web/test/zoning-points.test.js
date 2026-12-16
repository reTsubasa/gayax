import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ZONING_POINT_SOURCE_FILES,
  buildZoningPointArchive,
  readZoningPointSourceFiles,
} from '../scripts/import-gayax-zoning-points.js';
import { readLegacyTable } from '../scripts/legacy-mysql.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archivePath = path.join(projectRoot, 'imports', 'gayax-zoning-points.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-zoning-points.manifest.json',
);
const provenancePath = path.join(
  projectRoot,
  'imports',
  'gayax-server',
  'mysql',
  'NewWorld',
  'ZoningPoint.provenance.json',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

const EXPECTED_ACTIVE_ZONES = [
  120, 121, 122, 131, 199, 220, 221, 222, 299,
  320, 321, 322, 399, 410, 499, 520, 599,
];

const EXPECTED_DIRECTED_EDGES = [
  '120->199',
  '121->131',
  '121->199',
  '122->199',
  '131->121',
  '199->120',
  '199->121',
  '199->122',
  '199->299',
  '199->499',
  '199->599',
  '220->299',
  '221->299',
  '222->299',
  '299->199',
  '299->220',
  '299->221',
  '299->222',
  '299->399',
  '299->499',
  '320->399',
  '321->399',
  '322->399',
  '399->299',
  '399->320',
  '399->321',
  '399->322',
  '399->499',
  '499->199',
  '499->299',
  '499->399',
  '520->599',
  '599->199',
  '599->520',
];

const EXPECTED_UNDIRECTED_EDGES = [
  '120-199',
  '121-131',
  '121-199',
  '122-199',
  '199-299',
  '199-499',
  '199-599',
  '220-299',
  '221-299',
  '222-299',
  '299-399',
  '299-499',
  '320-399',
  '321-399',
  '322-399',
  '399-499',
  '520-599',
];

test('原始 VMDK 可重复提取 ZoningPoint 三文件，哈希与归档完全一致', () => {
  const extracted = readZoningPointSourceFiles();
  assert.equal(extracted.provenance.source.extentCount, 32);
  assert.deepEqual(extracted.provenance.source.partition, {
    index: 3,
    startLba: 163943325,
    sectors: 163846935,
  });
  assert.equal(extracted.provenance.source.descriptor, 'Red Hat Linux.vmdk');
  assert.equal(extracted.provenance.source.descriptorFile.bytes, 1909);
  assert.equal(extracted.provenance.source.filesystem.blockSize, 4096);
  assert.equal(extracted.provenance.source.filesystem.inodeSize, 128);

  for (const spec of Object.values(ZONING_POINT_SOURCE_FILES)) {
    const source = extracted.extracted.files[spec.key];
    const archived = fs.readFileSync(
      path.join(projectRoot, spec.archivePath),
    );
    assert.equal(source.buffer.length, spec.bytes);
    assert.equal(sha256(source.buffer), spec.sha256);
    assert.deepEqual(archived, source.buffer);
    assert.equal(extracted.provenance.files[spec.key].sha256, spec.sha256);
    assert.equal(extracted.provenance.files[spec.key].bytes, spec.bytes);
    assert.equal(extracted.provenance.files[spec.key].sourcePath, spec.path);
  }
});

test('ZoningPoint 归档与 manifest 固定记录宽度、110 行源记录及 110 行解析结果', () => {
  const outputBuffer = fs.readFileSync(archivePath);
  const manifestBuffer = fs.readFileSync(manifestPath);
  const archive = JSON.parse(outputBuffer.toString('utf8'));
  const manifest = JSON.parse(manifestBuffer.toString('utf8'));
  const provenance = JSON.parse(fs.readFileSync(provenancePath, 'utf8'));
  const mydBuffer = fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoningPoint.MYD',
    ),
  );

  assert.equal(manifest.outputSha256, sha256(outputBuffer));
  assert.equal(manifest.outputBytes, outputBuffer.length);
  assert.equal(provenance.schema, 1);
  assert.equal(provenance.verification.allFilesMatchExpectedHash, true);
  assert.equal(provenance.files.frm.inode, 5488792);
  assert.equal(provenance.files.myd.inode, 5488794);
  assert.equal(provenance.files.myi.inode, 5488793);
  assert.deepEqual(manifest.counts, {
    sourceRecords: 110,
    parsedRows: 110,
    fields: 17,
    activeRows: 110,
    deletedRows: 0,
    activeZones: 17,
    connectedActiveZones: 16,
    isolatedActiveZones: 1,
    directedEdges: 34,
    undirectedEdges: 17,
    ticketRequiredDirectedEdges: 2,
    ticketRequiredUndirectedEdges: 1,
    excludedRowsTouchingActiveScope: 6,
    vmdkExtents: 32,
  });

  assert.equal(archive.source.recordLength, 63);
  assert.equal(archive.source.recordLayout, '<Biii10fiiBb>');
  assert.equal(archive.source.records.length, 110);
  assert.equal(mydBuffer.length, 110 * 63);
  for (const [index, sourceRecord] of archive.source.records.entries()) {
    const raw = mydBuffer.subarray(index * 63, (index + 1) * 63);
    assert.equal(sourceRecord.physicalIndex, index);
    assert.equal(sourceRecord.offset, index * 63);
    assert.equal(sourceRecord.statusByte, 255);
    assert.equal(sourceRecord.active, true);
    assert.equal(sourceRecord.bytes, 63);
    assert.equal(sourceRecord.sha256, sha256(raw));
    assert.equal(sourceRecord.rawHex, raw.toString('hex'));
  }
  assert.deepEqual(archive.source.statusCounts, { 255: 110 });
  assert.deepEqual(archive.fields.map((field) => field.name), [
    'ZoneID',
    'GameID',
    'ToZoneID',
    'x_min',
    'y_min',
    'z_min',
    'x_max',
    'y_max',
    'z_max',
    'dx',
    'dy',
    'dz',
    'dh',
    'ZPID',
    'need_itemid',
    'need_itemtype',
    'Priority',
  ]);
  const needItemType = archive.fields.find((field) => field.name === 'need_itemtype');
  assert.deepEqual(needItemType.intervalLabels, ['storage', 'disappear']);
  assert.equal(archive.records.length, 110);

  const legacy = readLegacyTable(
    path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoningPoint.frm',
    ),
    path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoningPoint.MYD',
    ),
  );
  assert.equal(legacy.recordLength, 63);
  assert.equal(legacy.columns.length, 17);
  assert.equal(legacy.rows.length, archive.records.length);
  for (const [index, row] of legacy.rows.entries()) {
    const parsed = archive.records[index];
    assert.equal(parsed.sourcePhysicalIndex, index);
    assert.equal(parsed.sourceOffset, index * 63);
    assert.equal(parsed.sourceStatusByte, 255);
    assert.equal(parsed.sourceRecordSha256, archive.source.records[index].sha256);
    for (const [name, value] of Object.entries(row)) {
      assert.equal(parsed[name], value, `第 ${index} 行字段 ${name} 不一致`);
    }
  }
});

test('活跃 Zone 子图保留 34 条有向边、17 条无向边、票券条件与 Zone 410 边界', () => {
  const archive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.deepEqual(archive.activeZoneScope.ids, EXPECTED_ACTIVE_ZONES);
  assert.deepEqual(manifest.graph.activeZoneIds, EXPECTED_ACTIVE_ZONES);

  const directedEdges = archive.graph.directedEdges;
  assert.equal(directedEdges.length, 34);
  assert.deepEqual(
    directedEdges.map((edge) => edge.id).sort(),
    [...EXPECTED_DIRECTED_EDGES].sort(),
  );
  assert.equal(new Set(directedEdges.map((edge) => edge.zpid)).size, 34);
  assert.equal(
    new Set(directedEdges.map((edge) => edge.evidence.sourcePhysicalIndex)).size,
    34,
  );
  for (const edge of directedEdges) {
    assert.equal(edge.evidence.kind, 'direct-zoning-point-row');
    assert.equal(edge.evidence.sourceRecordSha256.length, 64);
    assert.ok(
      archive.records[edge.evidence.sourcePhysicalIndex].sourceRecordSha256
        === edge.evidence.sourceRecordSha256,
    );
  }

  const undirectedEdges = archive.graph.undirectedEdges;
  assert.equal(undirectedEdges.length, 17);
  assert.deepEqual(
    undirectedEdges.map((edge) => edge.id).sort(),
    [...EXPECTED_UNDIRECTED_EDGES].sort(),
  );
  assert.ok(undirectedEdges.every((edge) => edge.reciprocal));
  assert.ok(undirectedEdges.every((edge) => edge.directions.length === 2));
  assert.ok(undirectedEdges.every((edge) => (
    edge.directedEdgeIds.every((edgeId) => (
      directedEdges.some((directed) => directed.id === edgeId)
    ))
  )));

  const coverage = archive.graph.coverage;
  assert.equal(coverage.connectedZoneCount, 16);
  assert.deepEqual(coverage.isolatedZoneIds, ['410']);
  assert.deepEqual(coverage.connectedComponents, [
    EXPECTED_ACTIVE_ZONES
      .filter((zoneId) => zoneId !== 410)
      .map(String),
    ['410'],
  ]);
  assert.deepEqual(
    coverage.excludedRowsTouchingScope.map((row) => row.zpid),
    [61, 62, 81, 82, 85, 86],
  );
  assert.deepEqual(
    coverage.excludedRowsTouchingScope.map((row) => `${row.from}->${row.to}`),
    ['403->410', '410->403', '410->400', '400->410', '410->407', '407->410'],
  );
  assert.deepEqual(
    archive.evidence.combinedZoneResolution,
    {
      combinedZoneRule: 'zoneId % 100 > 0x59',
      modernCombinedZoneId: 499,
      resolvedSubzoneId: 410,
      evidence:
        '499 % 100 = 99 > 89；get_player_split_zoneid 在同百位段中按坐标匹配子区，'
        + 'Zone 410 的 bounds (10000,25000)-(15000,30000) 完整位于 Zone 499 '
        + '(0,13000)-(25000,35000) 内。',
      legacySplitRowsTouching410: [61, 62, 81, 82, 85, 86],
      interpretation:
        '410 是组合区 499 的自由城子区，不是直接通过 ZoningPoint 从 499 切换而来；'
        + '旧 400/403/407 已并入现代 499。Web 将两区拆为独立世界实例，显式门只实现'
        + '组合区成员边界，不能记作直接 ZoningPoint 行。',
    },
  );
  const evidenceSymbols = archive.evidence.functions.map((entry) => entry.symbol);
  for (const symbol of [
    'is_combined_zone',
    'get_player_split_zoneid',
    'adjust_current_zone_location',
    'adjust_current_zone_location_97',
  ]) {
    assert.ok(evidenceSymbols.includes(symbol), `缺少证据函数 ${symbol}`);
  }
  assert.ok(
    archive.evidence.limitations.some((entry) => (
      entry.includes('get_player_split_zoneid') && entry.includes('已闭合')
    )),
  );
  assert.ok(
    archive.evidence.limitations.every((entry) => !entry.includes('本轮未闭合')),
  );
  assert.deepEqual(
    manifest.evidence.combinedZoneResolution,
    archive.evidence.combinedZoneResolution,
  );

  const ticketDirections = archive.graph.ticketConditions.directions;
  assert.equal(ticketDirections.length, 2);
  assert.deepEqual(
    ticketDirections.map((entry) => [
      entry.edgeId,
      entry.zpid,
      entry.needItemId,
      entry.needItemType,
      entry.needItemTypeLabel,
      entry.item.localizedName,
      entry.evidence.sourcePhysicalIndex,
    ]),
    [
      ['199->599', 112, 2031, 2, 'disappear', '[票]赤色沙漠之岛', 107],
      ['599->199', 111, 2030, 2, 'disappear', '[票]荷雷森港口', 108],
    ],
  );
  assert.deepEqual(
    manifest.ticketConditions.directions.map((entry) => entry.needItemId),
    [2031, 2030],
  );
  assert.ok(
    undirectedEdges
      .filter((edge) => edge.ticketRequired)
      .map((edge) => edge.id)
      .join(',') === '199-599',
  );
  assert.equal(archive.evidence.combinedZoneResolution.modernCombinedZoneId, 499);
  assert.equal(archive.evidence.combinedZoneResolution.resolvedSubzoneId, 410);
  assert.deepEqual(
    archive.evidence.combinedZoneResolution.legacySplitRowsTouching410,
    [61, 62, 81, 82, 85, 86],
  );
  assert.ok(
    archive.evidence.functions.some(
      (entry) => entry.symbol === 'get_player_split_zoneid'
        && entry.virtualAddress === '0x080e6d84',
    ),
  );
  assert.equal(
    manifest.evidence.combinedZoneResolution.resolvedSubzoneId,
    410,
  );

  const nation199To299 = directedEdges.find((edge) => edge.id === '199->299');
  assert.deepEqual(nation199To299.triggerBox, {
    min: { x: -354.5, y: 38018.3984375, z: -500 },
    max: { x: -307.5, y: 38062.3984375, z: 1000 },
  });
  assert.deepEqual(nation199To299.delta, {
    dx: 9998.599609375,
    dy: -36166.8984375,
    dz: 250,
    dh: 0,
  });

  const ticketToIsland = directedEdges.find((edge) => edge.id === '199->599');
  assert.deepEqual(ticketToIsland.triggerBox, {
    min: { x: -3447.39990234375, y: 41590.80078125, z: -155 },
    max: { x: -3399, y: 41637, z: -135 },
  });
  assert.deepEqual(ticketToIsland.delta, {
    dx: -9460.599609375,
    dy: -40780.80078125,
    dz: 48.400001525878906,
    dh: 0,
  });
});

test('从归档复跑导入器逐字节复现现有 JSON 与 manifest', () => {
  const persistedOutput = fs.readFileSync(archivePath, 'utf8');
  const persistedManifest = fs.readFileSync(manifestPath, 'utf8');
  const built = buildZoningPointArchive();
  assert.equal(built.outputText, persistedOutput);
  assert.equal(built.manifestText, persistedManifest);
  assert.equal(built.manifest.outputSha256, sha256(Buffer.from(persistedOutput)));
});
