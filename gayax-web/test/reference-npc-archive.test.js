import assert from 'node:assert/strict';
import test from 'node:test';

import { referenceOverview } from '../src/reference.js';

test('工作台 NPC 归档保留真实台词、职责、Goods 与任务证据边界', () => {
  const reference = referenceOverview();
  const archive = reference.npcArchive;

  assert.deepEqual(archive.summary, {
    npcSayDefinitions: 21,
    npcSaySourceEntries: 269,
    npcSayNonEmptySourceEntries: 269,
    npcSayReferencedPositiveSlots: 100,
    npcSayResolvedPositiveSlots: 99,
    npcSayMissingPositiveLineIds: [1005101],
    goodsRows: 2783,
    merchantIds: 119,
    merchant21Rows: 24,
    roleEntities: 541,
    multiRoleEntities: 11,
    merchantRoleEntities: 283,
    questerEntities: 10,
    merchant21Entities: 22,
    questProviderIdOneCount: 0,
    temporaryQuestCount: 1,
  });
  assert.equal(reference.summary.npcEconomy.npcSayResolvedPositiveSlots, 99);
  assert.equal(archive.sayDefinitions.length, 21);
  assert.equal(
    archive.sayDefinitions.reduce((sum, entry) => sum + entry.positiveLineCount, 0),
    99,
  );
  assert.equal(
    archive.sayDefinitions.filter((entry) => entry.positiveLineCount > 0).length,
    10,
  );
  assert.equal(
    archive.sayDefinitions.filter((entry) => entry.positiveLineCount === 0).length,
    11,
  );
  assert.ok(archive.sayDefinitions.every((entry) => (
    entry.sampleLines.length === Math.min(3, entry.positiveLineCount)
    && entry.sampleLines.every((line) => line.text && line.probability > 0)
  )));

  const merchantRole = archive.roleStats.find((entry) => entry.key === 'merchantId');
  const questerRole = archive.roleStats.find((entry) => entry.key === 'questerId');
  assert.equal(merchantRole.materializedEntities, 283);
  assert.equal(questerRole.materializedEntities, 10);
  assert.deepEqual(
    archive.questers.map((entry) => entry.questerId),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );
  assert.ok(archive.questers.every((entry) => entry.zoneId === 199));
  assert.ok(archive.questers.some((entry) => (
    entry.questerId === 1
    && entry.mobId === 50099
    && entry.name.includes('伊昆')
    && entry.roles.merchantId === 21
  )));

  assert.deepEqual(archive.goodsMerchants[0], {
    merchantId: 57,
    goodsCount: 60,
  });
  assert.deepEqual(
    archive.goodsMerchants.find((entry) => entry.merchantId === 147),
    {
      merchantId: 147,
      goodsCount: 36,
    },
  );
  assert.equal(archive.merchant21Catalog.length, 24);
  assert.ok(archive.merchant21Npcs.some((entry) => (
    entry.zoneId === 199
    && entry.name.includes('伊昆')
    && entry.roles.questerId === 1
  )));
  assert.deepEqual(
    archive.merchant21Catalog.find((entry) => entry.itemId === 1247),
    {
      goodsId: 228,
      merchantId: 21,
      itemId: 1247,
      name: '口袋',
      category: 'bag',
      cost: 70,
      flag: 0,
      quantity: 100,
    },
  );

  assert.deepEqual(archive.questEvidence.missingOriginalTables, [
    'Merchant',
    'NewQuest',
    'NewQuestStep',
  ]);
  assert.equal(archive.questEvidence.source, 'web-replica-temporary');
  assert.match(archive.questEvidence.ruleNotes.quests, /缺少 NewQuest\/NewQuestStep/);
  assert.equal(archive.questEvidence.temporaryQuests.length, 1);
  assert.equal(archive.questEvidence.temporaryQuests[0].id, 'sandbox-frontier-trial');
  assert.deepEqual(archive.questEvidence.temporaryQuests[0].objective, {
    type: 'kills',
    count: 3,
    label: '击退任意敌对生物',
  });
  assert.deepEqual(archive.questEvidence.temporaryQuests[0].reward, {
    gold: 120,
    xp: 80,
  });
});

test('工作台 Zone 档案覆盖 49 个客户端区并保留旧版大区映射证据', () => {
  const reference = referenceOverview();
  const { zoneArchive, zoneArchiveSummary } = reference;
  assert.equal(zoneArchive.length, 49);
  assert.equal(new Set(zoneArchive.map((entry) => entry.id)).size, 49);
  assert.deepEqual(
    zoneArchive.map((entry) => entry.id),
    [...zoneArchive]
      .map((entry) => entry.id)
      .sort((left, right) => Number(left) - Number(right)),
  );
  assert.deepEqual(zoneArchiveSummary, {
    counts: reference.summary.maps.zoneArchiveCounts,
    resources: reference.summary.maps.zoneArchiveResources,
  });
  assert.equal(
    zoneArchiveSummary.counts.playable
      + zoneArchiveSummary.counts.legacySplitMerged
      + zoneArchiveSummary.counts.serverOnlyMarket
      + zoneArchiveSummary.counts.clientNameOnly,
    49,
  );

  const playableZoneIds = new Set(reference.maps.map((map) => map.id));
  const legacyZones = zoneArchive.filter(
    (entry) => entry.status === 'legacy-split-merged',
  );
  assert.equal(legacyZones.length, 29);
  for (const entry of legacyZones) {
    assert.ok(playableZoneIds.has(entry.activeZoneId));
    assert.match(entry.mappingBasis, /bounds 完整位于大区边界内/);
    const parent = reference.maps.find((map) => map.id === entry.activeZoneId);
    assert.ok(entry.bounds);
    const parentWorldBounds = reference.zoneArchive.find(
      (candidate) => candidate.id === entry.activeZoneId,
    ).bounds;
    assert.ok(parent && parentWorldBounds);
    assert.ok(entry.bounds.minX >= parentWorldBounds.minX);
    assert.ok(entry.bounds.minY >= parentWorldBounds.minY);
    assert.ok(entry.bounds.maxX <= parentWorldBounds.maxX);
    assert.ok(entry.bounds.maxY <= parentWorldBounds.maxY);
    assert.equal(entry.resourceCoverage.serverZoneData, true);
    assert.equal(entry.resourceCoverage.clientBaseMapInPackage, true);
    assert.equal(entry.resourceCoverage.clientTobDecoded, true);
  }

  const market = zoneArchive.find((entry) => entry.id === '420');
  assert.equal(market.status, 'server-only-market');
  assert.equal(market.activeZoneId, '410');
  assert.match(market.mappingBasis, /bounds 完全一致/);
  assert.equal(market.resourceCoverage.clientBaseMapInPackage, false);
  assert.equal(market.resourceCoverage.clientTobDecoded, false);
  assert.equal(market.resourceCoverage.serverTerrainImported, false);

  const placeholderZones = zoneArchive.filter(
    (entry) => entry.status === 'client-name-only',
  );
  assert.deepEqual(placeholderZones.map((entry) => entry.id), ['1', '107']);
  assert.ok(placeholderZones.every((entry) => (
    entry.activeZoneId === null
    && entry.bounds === null
    && entry.resourceCoverage.serverZoneData === false
    && entry.portalCount === 0
  )));
  assert.equal(
    zoneArchive.reduce(
      (sum, entry) => sum + entry.resourceCoverage.originalPortalRows,
      0,
    ),
    42,
  );
  assert.equal(
    zoneArchive.reduce(
      (sum, entry) => sum + entry.resourceCoverage.importedSpawnGroups,
      0,
    ),
    16629,
  );
});
