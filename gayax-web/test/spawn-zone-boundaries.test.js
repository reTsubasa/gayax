import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  GAYAX_PLAYABLE_ZONE_IDS,
  GAYAX_SPAWN_GROUPS,
  GAYAX_ZONE_DATA,
} from '../src/game-data.js';
import { readLegacyTable } from '../scripts/legacy-mysql.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const mysqlRoot = path.join(
  projectRoot,
  'imports',
  'gayax-server',
  'mysql',
  'NewWorld',
);

const spawnTable = readLegacyTable(
  path.join(mysqlRoot, 'SpawnGroup.frm'),
  path.join(mysqlRoot, 'SpawnGroup.MYD'),
);
const npcSpawnTable = readLegacyTable(
  path.join(mysqlRoot, 'NPCSpawn.frm'),
  path.join(mysqlRoot, 'NPCSpawn.MYD'),
);
const zoneTable = readLegacyTable(
  path.join(mysqlRoot, 'ZoneData.frm'),
  path.join(mysqlRoot, 'ZoneData.MYD'),
);

const spawnRowsByZone = new Map();
for (const row of spawnTable.rows) {
  const rows = spawnRowsByZone.get(row.ZoneID) ?? [];
  rows.push(row);
  spawnRowsByZone.set(row.ZoneID, rows);
}
const npcLinksByGroup = new Map();
for (const row of npcSpawnTable.rows) {
  const links = npcLinksByGroup.get(row.SpawnGroupID) ?? [];
  links.push(row);
  npcLinksByGroup.set(row.SpawnGroupID, links);
}
const zoneBoundsByZone = new Map(
  zoneTable.rows.map((row) => [row.ZoneID, row]),
);
const contentSpawnsByZone = new Map();
for (const group of GAYAX_SPAWN_GROUPS) {
  const groups = contentSpawnsByZone.get(group.zoneId) ?? [];
  groups.push(group);
  contentSpawnsByZone.set(group.zoneId, groups);
}

function round(value, digits = 3) {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function coordinateKey(row) {
  return [
    round(row.x, 3),
    round(row.y, 3),
    round(row.radius, 3),
  ].join('|');
}

function coordinateMultiset(rows) {
  const entries = rows.map(coordinateKey).sort();
  return entries;
}

function npcSignature(row) {
  return npcSpawnTable.columns
    .map((column) => column.name)
    .filter((name) => ![
      'SpawnGroupID',
      'NPCSpawnID',
    ].includes(name))
    .map((name) => `${name}=${JSON.stringify(row[name])}`)
    .join(';');
}

function npcSignaturesForRows(rows) {
  return rows.flatMap((row) => {
    const links = npcLinksByGroup.get(row.SpawnGroupID) ?? [];
    return links.map((link) => `${coordinateKey(row)}|${npcSignature(link)}`).sort();
  }).sort();
}

function npcSignatureForRow(row) {
  return (npcLinksByGroup.get(row.SpawnGroupID) ?? [])
    .map((link) => npcSignature(link))
    .sort()
    .join('\n');
}

function buildComponentRowIndex(rows) {
  const index = new Map();
  for (const row of rows) {
    const key = coordinateKey(row);
    const entries = index.get(key) ?? [];
    entries.push({
      row,
      npcSignature: npcSignatureForRow(row),
    });
    index.set(key, entries);
  }
  return index;
}

function matchGroupBySpatialAndMobs(combinedRow, componentIndex) {
  const targetSignature = npcSignatureForRow(combinedRow);
  const match = (componentIndex.get(coordinateKey(combinedRow)) ?? [])
    .find((entry) => entry.npcSignature === targetSignature);
  return match?.row ?? null;
}

test('17 个可玩 Zone 的 SpawnGroup 全部位于各自真实边界内，localX/Y 与世界坐标换算一致', () => {
  let totalRows = 0;
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS.map(Number)) {
    const rawRows = spawnRowsByZone.get(zoneId) ?? [];
    const contentRows = contentSpawnsByZone.get(zoneId) ?? [];
    assert.equal(rawRows.length, contentRows.length, `Zone ${zoneId} 行数`);
    totalRows += rawRows.length;
    const bounds = zoneBoundsByZone.get(zoneId);
    assert.ok(bounds, `Zone ${zoneId} 缺少 ZoneData`);
    const contentZone = GAYAX_ZONE_DATA.find((zone) => zone.zoneId === zoneId);
    assert.ok(contentZone);
    for (const raw of rawRows) {
      assert.ok(raw.x >= bounds.x_min && raw.x <= bounds.x_max);
      assert.ok(raw.y >= bounds.y_min && raw.y <= bounds.y_max);
    }
    const rawById = new Map(rawRows.map((row) => [row.SpawnGroupID, row]));
    for (const group of contentRows) {
      const raw = rawById.get(group.id);
      assert.ok(raw, `Zone ${zoneId} 缺少 SpawnGroup ${group.id}`);
      assert.equal(group.x, round(raw.x, 3));
      assert.equal(group.y, round(raw.y, 3));
      assert.equal(group.z, round(raw.z, 3));
      assert.equal(group.radius, round(raw.radius, 3));
      assert.ok(Math.abs(group.localX - round(raw.x - bounds.x_min, 3)) <= 0.001);
      assert.ok(Math.abs(group.localY - round(raw.y - bounds.y_min, 3)) <= 0.001);
      assert.ok(group.localX >= 0 && group.localX <= contentZone.bounds.width);
      assert.ok(group.localY >= 0 && group.localY <= contentZone.bounds.height);
    }
  }
  assert.equal(totalRows, 16_629);
});

test('五个合并 Zone 的空间刷点表与旧子区逐项同坐标拼合，无重复或越界导入', () => {
  const combinedParts = [
    [199, [101, 102, 103, 104]],
    [299, [200, 201, 202, 203, 204]],
    [399, [300, 301, 302, 303, 304]],
    [499, [400, 401, 402, 403, 404, 405, 406, 407, 408, 409]],
    [599, [500, 501, 502, 503]],
  ];
  for (const [combinedZoneId, componentZoneIds] of combinedParts) {
    const combinedRows = spawnRowsByZone.get(combinedZoneId);
    const componentRows = componentZoneIds.flatMap(
      (zoneId) => spawnRowsByZone.get(zoneId) ?? [],
    );
    assert.ok(combinedRows.length > 0);
    assert.deepEqual(
      coordinateMultiset(combinedRows),
      coordinateMultiset(componentRows),
      `Zone ${combinedZoneId} 的 x/y/radius 必须与旧子区拼合完全一致`,
    );
    assert.deepEqual(
      npcSignaturesForRows(combinedRows),
      npcSignaturesForRows(componentRows),
      `Zone ${combinedZoneId} 的 NPCSpawn 怪物、权重与职责必须与旧子区一致`,
    );
    const componentCoordinates = new Set(componentRows.map(coordinateKey));
    assert.ok(
      combinedRows.every((row) => componentCoordinates.has(coordinateKey(row))),
    );
  }

  const gerania = spawnRowsByZone.get(199);
  const capital = spawnRowsByZone.get(100);
  const capitalCoordinates = new Set(capital.map(coordinateKey));
  assert.equal(capital.length, 365);
  assert.equal(gerania.length, 3_077);
  assert.deepEqual(
    coordinateMultiset(gerania).filter((key) => capitalCoordinates.has(key)),
    [],
    'Zone 199 不应拼入旧 Zone 100 的首都刷点',
  );
});

test('合并 Zone 只重编号 PatrolPathID/LinkMobFlag，不改变坐标、半径、NPC 编成与其它字段', () => {
  const combinedParts = [
    [199, [101, 102, 103, 104]],
    [299, [200, 201, 202, 203, 204]],
    [399, [300, 301, 302, 303, 304]],
    [499, [400, 401, 402, 403, 404, 405, 406, 407, 408, 409]],
    [599, [500, 501, 502, 503]],
  ];
  const unexpectedFieldDiffs = [];
  const rekeyCounts = {};
  for (const [combinedZoneId, componentZoneIds] of combinedParts) {
    const componentRows = componentZoneIds.flatMap(
      (zoneId) => spawnRowsByZone.get(zoneId) ?? [],
    );
    const componentIndex = buildComponentRowIndex(componentRows);
    const rekeys = { PatrolPathID: 0, LinkMobFlag: 0 };
    for (const row of spawnRowsByZone.get(combinedZoneId)) {
      const match = matchGroupBySpatialAndMobs(row, componentIndex);
      assert.ok(match, `Zone ${combinedZoneId} ${row.SpawnGroupID} 应有同源子区行`);
      for (const column of spawnTable.columns) {
        if (['SpawnGroupID', 'ZoneID'].includes(column.name)) continue;
        if (row[column.name] === match[column.name]) continue;
        if (column.name === 'PatrolPathID' || column.name === 'LinkMobFlag') {
          rekeys[column.name] += 1;
        } else {
          unexpectedFieldDiffs.push({
            zoneId: combinedZoneId,
            spawnGroupId: row.SpawnGroupID,
            column: column.name,
            combined: row[column.name],
            component: match[column.name],
          });
        }
      }
    }
    rekeyCounts[combinedZoneId] = rekeys;
  }
  assert.deepEqual(unexpectedFieldDiffs, []);
  assert.deepEqual(rekeyCounts, {
    199: { PatrolPathID: 4, LinkMobFlag: 48 },
    299: { PatrolPathID: 2, LinkMobFlag: 0 },
    399: { PatrolPathID: 2, LinkMobFlag: 0 },
    499: { PatrolPathID: 91, LinkMobFlag: 34 },
    599: { PatrolPathID: 27, LinkMobFlag: 0 },
  });
});

test('可玩副本坐标与同一室外区互不重叠，122/222/322 的同坐标副本属于原表显式三座祭坛', () => {
  const playableZones = GAYAX_PLAYABLE_ZONE_IDS.map(Number);
  const overlappingPairs = [];
  for (let leftIndex = 0; leftIndex < playableZones.length; leftIndex += 1) {
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < playableZones.length;
      rightIndex += 1
    ) {
      const left = playableZones[leftIndex];
      const right = playableZones[rightIndex];
      const leftBounds = zoneBoundsByZone.get(left);
      const rightBounds = zoneBoundsByZone.get(right);
      const boundsOverlap =
        Math.min(leftBounds.x_max, rightBounds.x_max)
          > Math.max(leftBounds.x_min, rightBounds.x_min)
        && Math.min(leftBounds.y_max, rightBounds.y_max)
          > Math.max(leftBounds.y_min, rightBounds.y_min);
      if (!boundsOverlap) continue;
      const leftKeys = new Set(
        (spawnRowsByZone.get(left) ?? []).map(coordinateKey),
      );
      const intersection = (spawnRowsByZone.get(right) ?? [])
        .filter((row) => leftKeys.has(coordinateKey(row)));
      if (intersection.length > 0) {
        overlappingPairs.push({
          left,
          right,
          count: intersection.length,
        });
      }
    }
  }
  assert.deepEqual(overlappingPairs, [
    { left: 122, right: 222, count: 57 },
    { left: 122, right: 322, count: 57 },
    { left: 222, right: 322, count: 57 },
  ]);
  assert.deepEqual(
    coordinateMultiset(spawnRowsByZone.get(122)),
    coordinateMultiset(spawnRowsByZone.get(222)),
  );
  assert.deepEqual(
    coordinateMultiset(spawnRowsByZone.get(222)),
    coordinateMultiset(spawnRowsByZone.get(322)),
  );
  assert.equal((spawnRowsByZone.get(410) ?? []).length, 0);
  assert.equal((spawnRowsByZone.get(420) ?? []).length, 0);
});
