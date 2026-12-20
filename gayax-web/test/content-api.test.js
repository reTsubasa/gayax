import assert from 'node:assert/strict';
import test from 'node:test';

import { createApplication } from '../src/server.js';

const ZONE299_E205_ACCOUNTING = Object.freeze({
  totalGroups: 3865,
  skippedNonNpc: 393,
  skippedNoMobLink: 4,
  skippedDoorGroups: 3,
  radiusZeroResolved: 536,
  radiusPositivePending: 2929,
  validNpcGroups: 3468,
  eligibleNpcGroups: 3465,
  materializedNpcRoleEntities: 123,
  materializedPlainEntities: 413,
});
const ZONE299_E205_NON_MATERIALIZED_GROUPS =
  ZONE299_E205_ACCOUNTING.radiusPositivePending
  + ZONE299_E205_ACCOUNTING.skippedDoorGroups;
const PRE_E205_MATERIALIZATION_BASELINE = Object.freeze({
  mapsSpawnableNpcGroups: 15406,
  mapsWeightedNpcGroups: 15308,
  mapsMaterializedMobs: 15621,
  mapsMaterializedPlainSpawnEntities: 15080,
  monstersWeightedNpcGroups: 15308,
  monstersMaterializedEntities: 15621,
});

function sumCounts(counts) {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}

async function request(baseUrl, path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    status: response.status,
    data: await response.json(),
  };
}

test('内容 API 暴露原版物品/Zone 数据，并按 Item 槽位掩码校验装备', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'content_tester',
        displayName: '数据测试',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;

    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        starterVillageId: 'gerania-图本萨',
        name: '数据旅人',
        color: '#65d6c4',
      },
    });
    assert.equal(created.status, 201);
    const character = created.data.character;

    const referenceResponse = await request(baseUrl, '/api/reference', { token });
    assert.equal(referenceResponse.status, 200);
    assert.equal(referenceResponse.data.summary.maps.playableZones, 17);
    assert.equal(referenceResponse.data.summary.maps.travelNetworkNodes, 17);
    assert.equal(referenceResponse.data.summary.maps.travelNetworkEdges, 18);
    assert.equal(referenceResponse.data.summary.maps.directionGateCount, 36);
    assert.equal(referenceResponse.data.summary.maps.travelAnchorNodes, 6);
    assert.equal(referenceResponse.data.summary.maps.zoningPointEdges, 17);
    assert.equal(referenceResponse.data.summary.maps.combinedZoneMappingEdges, 1);
    assert.equal(referenceResponse.data.summary.maps.serverEvidenceEdges, 18);
    assert.equal(referenceResponse.data.summary.maps.webDerivedEdges, 0);
    assert.equal(referenceResponse.data.summary.maps.ticketRequiredEdges, 1);
    assert.equal(referenceResponse.data.summary.maps.ticketRequiredDirections, 1);
    assert.equal(referenceResponse.data.summary.maps.starterVillages, 3);
    assert.equal(referenceResponse.data.summary.maps.portalCountInPlayableZones, 3);
    assert.equal(referenceResponse.data.travel.stats.nodes, 17);
    assert.equal(referenceResponse.data.travel.schemaVersion, 2);
    const zone199 = referenceResponse.data.maps.find((map) => map.id === '199');
    assert.equal(zone199.directionGateCount, 6);
    assert.equal(zone199.originalPortalCount, 0);
    assert.equal(zone199.exactAnchorGateCount, 1);
    assert.equal(zone199.travelNode.starterVillage, true);
    assert.equal(zone199.starterCreateLocationId, 1);
    assert.equal(zone199.travelNeighbors.length, 6);
    assert.deepEqual(
      zone199.travelNeighbors.map((neighbor) => neighbor.zoneId),
      ['120', '121', '122', '299', '499', '599'],
    );
    const islandNeighbor = zone199.travelNeighbors.find(
      (neighbor) => neighbor.zoneId === '599',
    );
    assert.equal(islandNeighbor.ticket.required, false);
    assert.equal(islandNeighbor.ticket.needItemId, 0);
    assert.equal(islandNeighbor.ticket.waiver.sourceNeedItemId, 2031);
    const zone410 = referenceResponse.data.maps.find((map) => map.id === '410');
    assert.equal(zone410.travelNeighbors.length, 1);
    assert.equal(zone410.travelNeighbors[0].combinedZoneMapping, true);
    const zone299 = referenceResponse.data.maps.find((map) => map.id === '299');
    assert.equal(zone299.spawnGroups, ZONE299_E205_ACCOUNTING.totalGroups);
    assert.equal(
      zone299.spawnableGroups,
      ZONE299_E205_ACCOUNTING.radiusZeroResolved,
    );
    assert.equal(
      zone299.weightedNpcGroups,
      ZONE299_E205_ACCOUNTING.radiusZeroResolved,
    );
    assert.equal(
      zone299.materializedMobs,
      ZONE299_E205_ACCOUNTING.radiusZeroResolved,
    );
    assert.equal(
      zone299.materializedNpcRoleEntities,
      ZONE299_E205_ACCOUNTING.materializedNpcRoleEntities,
    );
    assert.equal(
      zone299.materializedPlainSpawnEntities,
      ZONE299_E205_ACCOUNTING.materializedPlainEntities,
    );
    const zone299Grounding = zone299.zone299Grounding;
    assert.equal(
      zone299Grounding.schema,
      'gayax.zone299-spawn-grounding-runtime.v1',
    );
    assert.equal(zone299Grounding.mode, 'manifest-e205-grounded');
    assert.equal(
      zone299Grounding.source,
      'server-make-npc-radius-water-terrain-e205-v1',
    );
    assert.equal(zone299Grounding.authorityLoaded, true);
    assert.equal(zone299Grounding.forcedStrictLayout, true);
    assert.equal(zone299Grounding.manifestProvenanceGroups, 3865);
    assert.equal(
      zone299Grounding.validNpcGroups,
      ZONE299_E205_ACCOUNTING.validNpcGroups,
    );
    assert.equal(
      zone299Grounding.eligibleNpcGroups,
      ZONE299_E205_ACCOUNTING.eligibleNpcGroups,
    );
    assert.equal(
      zone299.spawnGroups - zone299Grounding.validNpcGroups,
      ZONE299_E205_ACCOUNTING.skippedNonNpc
        + ZONE299_E205_ACCOUNTING.skippedNoMobLink,
    );
    assert.equal(
      zone299Grounding.validNpcGroups - zone299Grounding.skippedDoorObjectSpawn,
      zone299Grounding.eligibleNpcGroups,
    );
    assert.equal(
      zone299Grounding.eligibleNpcGroups,
      ZONE299_E205_ACCOUNTING.radiusZeroResolved
        + ZONE299_E205_ACCOUNTING.radiusPositivePending,
    );
    assert.equal(
      zone299Grounding.radiusZeroResolvedGroups,
      ZONE299_E205_ACCOUNTING.radiusZeroResolved,
    );
    assert.equal(zone299Grounding.radiusZeroMaterialized, 536);
    assert.equal(
      zone299Grounding.radiusPositivePendingGroups,
      ZONE299_E205_ACCOUNTING.radiusPositivePending,
    );
    assert.equal(
      sumCounts(zone299Grounding.radiusZeroResolvedBySourceChildZone),
      536,
    );
    assert.equal(
      sumCounts(zone299Grounding.radiusPositivePendingBySourceChildZone),
      2929,
    );
    assert.equal(
      zone299Grounding.skippedDoorObjectSpawn,
      ZONE299_E205_ACCOUNTING.skippedDoorGroups,
    );
    assert.deepEqual(
      [...zone299Grounding.skippedDoorGroupIds].sort((left, right) => left - right),
      [2993318, 2993357, 2993358],
    );
    assert.equal(zone299Grounding.doorObjectSpawnsAudited, 3);
    assert.equal(zone299Grounding.doorObjectSpawns.length, 3);
    for (const door of zone299Grounding.doorObjectSpawns) {
      assert.equal(door.positionWorld.z, 0);
      assert.equal(door.doorRuntime.eventRuntimeStatus, 'open');
      assert.equal(door.doorRuntime.collisionRuntimeStatus, 'open');
      assert.equal(door.doorRuntime.visibilityRuntimeStatus, 'open');
      assert.equal(door.doorRuntime.webApplyAllowed, false);
    }
    assert.equal(zone299Grounding.runtimeOpen.length, 5);
    assert.equal(zone299Grounding.originalParityClaimed, false);
    assert.equal(Object.hasOwn(zone199, 'zone299Grounding'), false);
    assert.equal(referenceResponse.data.summary.maps.withServerTerrain, 13);
    assert.equal(
      referenceResponse.data.summary.maps.spawnableNpcGroups,
      PRE_E205_MATERIALIZATION_BASELINE.mapsSpawnableNpcGroups
        - ZONE299_E205_NON_MATERIALIZED_GROUPS,
    );
    assert.equal(
      referenceResponse.data.summary.maps.weightedNpcGroups,
      PRE_E205_MATERIALIZATION_BASELINE.mapsWeightedNpcGroups
        - ZONE299_E205_NON_MATERIALIZED_GROUPS,
    );
    assert.equal(referenceResponse.data.summary.maps.linkMobGroups, 98);
    assert.equal(referenceResponse.data.summary.maps.linkMobEntities, 313);
    assert.equal(
      referenceResponse.data.summary.maps.materializedMobs,
      PRE_E205_MATERIALIZATION_BASELINE.mapsMaterializedMobs
        - ZONE299_E205_NON_MATERIALIZED_GROUPS,
    );
    assert.equal(referenceResponse.data.summary.maps.materializedNpcRoleEntities, 541);
    assert.equal(referenceResponse.data.summary.maps.patrolNodes, 1829);
    assert.equal(referenceResponse.data.summary.maps.patrolPaths, 229);
    assert.equal(referenceResponse.data.summary.maps.patrolReferencedSpawnGroups, 190);
    assert.equal(referenceResponse.data.summary.maps.patrolMatchedPathKeys, 184);
    assert.equal(referenceResponse.data.summary.maps.patrolUnmatchedPathKeys, 0);
    assert.equal(
      referenceResponse.data.summary.maps.materializedPlainSpawnEntities,
      PRE_E205_MATERIALIZATION_BASELINE.mapsMaterializedPlainSpawnEntities
        - ZONE299_E205_NON_MATERIALIZED_GROUPS,
    );
    assert.equal(referenceResponse.data.summary.monsters.definitions, 4350);
    assert.equal(referenceResponse.data.summary.monsters.npcSayDefinitions, 21);
    assert.equal(
      referenceResponse.data.summary.monsters.weightedNpcGroups,
      PRE_E205_MATERIALIZATION_BASELINE.monstersWeightedNpcGroups
        - ZONE299_E205_NON_MATERIALIZED_GROUPS,
    );
    assert.equal(referenceResponse.data.summary.monsters.linkMobGroups, 98);
    assert.equal(referenceResponse.data.summary.monsters.linkMobMembers, 313);
    assert.equal(
      referenceResponse.data.summary.monsters.materializedEntities,
      PRE_E205_MATERIALIZATION_BASELINE.monstersMaterializedEntities
        - ZONE299_E205_NON_MATERIALIZED_GROUPS,
    );
    assert.equal(referenceResponse.data.summary.monsters.patrolNodes, 1829);
    assert.equal(referenceResponse.data.summary.monsters.patrolPaths, 229);
    assert.equal(referenceResponse.data.summary.monsters.patrolReferencedSpawnGroups, 190);
    assert.equal(referenceResponse.data.summary.monsters.patrolMatchedPathKeys, 184);
    assert.equal(referenceResponse.data.summary.monsters.patrolUnmatchedPathKeys, 0);
    assert.equal(referenceResponse.data.patrol.counts.rows, 1829);
    assert.equal(referenceResponse.data.patrol.counts.paths, 229);
    assert.equal(referenceResponse.data.patrol.counts.zones, 20);
    assert.equal(referenceResponse.data.patrol.references.spawnGroupReferences, 190);
    assert.equal(referenceResponse.data.patrol.references.uniquePathKeys, 184);
    assert.equal(referenceResponse.data.patrol.references.matchedPathKeys, 184);
    assert.deepEqual(referenceResponse.data.patrol.references.unmatchedPathKeys, []);
    assert.equal(referenceResponse.data.summary.characters.skillClassColumns.length, 8);
    assert.equal(referenceResponse.data.summary.characters.raceCatalog.length, 8);
    assert.equal(referenceResponse.data.summary.characters.classCatalog.length, 8);
    assert.equal(referenceResponse.data.summary.characters.classCatalog[5].name, '法师');
    assert.deepEqual(
      Object.fromEntries(
        Object.entries(referenceResponse.data.summary.characters.skillClassSummary).map(
          ([className, summary]) => [className, summary.minLearnLevelRange],
        ),
      ),
      {
        knight: [1, 20],
        warlock: [1, 20],
        slaughter: [1, 20],
        mystic: [1, 20],
        templar: [1, 20],
        wizard: [1, 20],
        rogue: [1, 20],
        bard: [1, 30],
      },
    );
    assert.equal(referenceResponse.data.summary.skills.definitions, 65);
    assert.equal(referenceResponse.data.summary.equipment.definitions, 11761);
    assert.equal(referenceResponse.data.summary.progression.growthTableRows.skillExp, 1000);
    assert.equal(referenceResponse.data.summary.progression.levelTableRows.expGuideline, 200);
    assert.equal(referenceResponse.data.summary.npcEconomy.npcSayDefinitions, 21);
    assert.equal(referenceResponse.data.summary.npcEconomy.npcSaySourceEntries, 269);
    assert.equal(referenceResponse.data.summary.npcEconomy.npcSayReferencedPositiveSlots, 100);
    assert.equal(referenceResponse.data.summary.npcEconomy.npcSayResolvedPositiveSlots, 99);
    assert.equal(referenceResponse.data.summary.npcEconomy.goodsRows, 2783);
    assert.equal(referenceResponse.data.summary.npcEconomy.merchantIds, 119);
    assert.equal(referenceResponse.data.summary.npcEconomy.merchant21Rows, 24);
    assert.equal(referenceResponse.data.summary.npcEconomy.roleEntities, 541);
    assert.equal(referenceResponse.data.summary.npcEconomy.multiRoleEntities, 11);
    assert.equal(referenceResponse.data.summary.npcEconomy.questerEntities, 10);
    assert.equal(referenceResponse.data.summary.npcEconomy.merchant21Entities, 22);
    assert.equal(referenceResponse.data.summary.npcEconomy.questProviderIdOneCount, 0);
    assert.equal(referenceResponse.data.summary.npcEconomy.temporaryQuestCount, 1);
    assert.deepEqual(
      referenceResponse.data.npcArchive.summary.npcSayMissingPositiveLineIds,
      [1005101],
    );
    assert.equal(referenceResponse.data.npcArchive.sayDefinitions.length, 21);
    assert.equal(referenceResponse.data.npcArchive.roleStats.length, 9);
    assert.equal(referenceResponse.data.npcArchive.questers.length, 10);
    assert.equal(referenceResponse.data.npcArchive.merchant21Npcs.length, 22);
    assert.equal(referenceResponse.data.npcArchive.goodsMerchants.length, 119);
    assert.equal(referenceResponse.data.npcArchive.merchant21Catalog.length, 24);
    assert.deepEqual(
      referenceResponse.data.npcArchive.questEvidence.missingOriginalTables,
      ['Merchant', 'NewQuest', 'NewQuestStep'],
    );
    assert.equal(
      referenceResponse.data.npcArchive.questEvidence.temporaryQuests[0].id,
      'sandbox-frontier-trial',
    );
    assert.equal(
      referenceResponse.data.summary.progression.legacyProgressionTableRows.levelDef,
      100,
    );
    assert.deepEqual(
      referenceResponse.data.progression.audit.levelDef.pointMismatchLevels,
      [100],
    );
    assert.equal(
      referenceResponse.data.progression.audit.warlevelDef.sumMismatches,
      160,
    );
    assert.equal(
      referenceResponse.data.progression.audit.warlevelDef.pointMatchesAgainstWarExp,
      200,
    );
    assert.equal(
      referenceResponse.data.progression.audit.skillDef.pointMatchesAgainstSkillExp,
      1000,
    );
    assert.equal(
      referenceResponse.data.progression.audit.levelDef.pointMatchesAgainstGuideline,
      99,
    );
    assert.equal(
      referenceResponse.data.progression.audit.skillExp.saturatedFromLevel,
      701,
    );
    assert.equal(referenceResponse.data.maps.length, 17);
    assert.ok(referenceResponse.data.maps.find((map) => map.id === '321').terrain);
    assert.ok(referenceResponse.data.maps.find((map) => map.id === '322').terrain);
    assert.deepEqual(referenceResponse.data.summary.maps.zoneArchiveCounts, {
      total: 49,
      playable: 17,
      legacySplitMerged: 29,
      serverOnlyMarket: 1,
      clientNameOnly: 2,
    });
    assert.deepEqual(referenceResponse.data.summary.maps.zoneArchiveResources, {
      clientZoneMetadata: 49,
      serverZoneData: 47,
      serverTerrainImported: 13,
      clientTerrainArchive: 2,
      clientTerrainAligned: 1,
      clientBaseMapInPackage: 30,
      clientBaseMapImported: 35,
      clientTobDecoded: 39,
      clientTobRecords: 14455,
      originalPortalRows: 42,
      zonesWithOriginalPortals: 25,
      importedSpawnGroups: 16629,
      zonesWithImportedSpawnGroups: 16,
    });
    assert.equal(referenceResponse.data.zoneArchive.length, 49);
    assert.equal(referenceResponse.data.zoneArchiveSummary.counts.total, 49);
    assert.deepEqual(
      referenceResponse.data.zoneArchive.map((entry) => entry.id),
      [...referenceResponse.data.zoneArchive]
        .map((entry) => entry.id)
        .sort((left, right) => Number(left) - Number(right)),
    );
    const zoneArchive101 = referenceResponse.data.zoneArchive.find(
      (entry) => entry.id === '101',
    );
    assert.equal(zoneArchive101.name, '哈坎雪原');
    assert.equal(zoneArchive101.status, 'legacy-split-merged');
    assert.equal(zoneArchive101.statusLabel, '旧版拆分并入');
    assert.equal(zoneArchive101.activeZoneId, '199');
    assert.equal(zoneArchive101.activeZoneName, '北海之国');
    assert.equal(zoneArchive101.portalCount, 3);
    assert.equal(zoneArchive101.resourceCoverage.serverZoneData, true);
    assert.equal(zoneArchive101.resourceCoverage.serverTerrainImported, false);
    assert.equal(zoneArchive101.resourceCoverage.clientBaseMapInPackage, true);
    assert.equal(zoneArchive101.resourceCoverage.clientBaseMapImported, true);
    assert.equal(zoneArchive101.resourceCoverage.clientTobDecoded, true);
    assert.equal(zoneArchive101.resourceCoverage.clientTobRecords, 1321);
    assert.equal(zoneArchive101.resourceCoverage.importedSpawnGroups, 0);
    assert.equal(
      referenceResponse.data.zoneArchive.find((entry) => entry.id === '401').activeZoneId,
      '499',
    );
    assert.equal(
      referenceResponse.data.zoneArchive.find((entry) => entry.id === '500').activeZoneId,
      '599',
    );
    const zoneArchive100 = referenceResponse.data.zoneArchive.find(
      (entry) => entry.id === '100',
    );
    assert.equal(zoneArchive100.status, 'legacy-split-merged');
    assert.equal(zoneArchive100.resourceCoverage.clientTerrainArchive, true);
    assert.equal(zoneArchive100.resourceCoverage.clientTerrainAligned, false);
    const zoneArchive410 = referenceResponse.data.zoneArchive.find(
      (entry) => entry.id === '410',
    );
    assert.equal(zoneArchive410.status, 'playable');
    assert.equal(zoneArchive410.resourceCoverage.clientBaseMapImported, true);
    assert.equal(zoneArchive410.resourceCoverage.clientTobRecords, 30);
    assert.equal(zoneArchive410.resourceCoverage.clientTerrainAligned, true);
    assert.equal(zoneArchive410.resourceCoverage.serverTerrainImported, true);
    const zoneArchive420 = referenceResponse.data.zoneArchive.find(
      (entry) => entry.id === '420',
    );
    assert.equal(zoneArchive420.name, 'Free Market');
    assert.equal(zoneArchive420.status, 'server-only-market');
    assert.equal(zoneArchive420.activeZoneId, '410');
    assert.equal(zoneArchive420.portalCount, 0);
    assert.equal(zoneArchive420.resourceCoverage.serverZoneData, true);
    assert.equal(zoneArchive420.resourceCoverage.clientBaseMapInPackage, false);
    assert.equal(zoneArchive420.resourceCoverage.clientTobDecoded, false);
    assert.equal(zoneArchive420.resourceCoverage.importedSpawnGroups, 0);
    for (const placeholderZoneId of ['1', '107']) {
      const placeholder = referenceResponse.data.zoneArchive.find(
        (entry) => entry.id === placeholderZoneId,
      );
      assert.equal(placeholder.status, 'client-name-only');
      assert.equal(placeholder.activeZoneId, null);
      assert.equal(placeholder.resourceCoverage.serverZoneData, false);
      assert.equal(placeholder.portalCount, 0);
    }
    assert.equal(
      referenceResponse.data.zoneArchive.find((entry) => entry.id === '120')
        .resourceCoverage.importedSpawnGroups,
      82,
    );
    const northSea = referenceResponse.data.maps.find((map) => map.id === '199');
    assert.equal(northSea.weightedNpcGroups, 2605);
    assert.equal(northSea.linkMobGroups, 58);
    assert.equal(northSea.linkMobEntities, 153);
    assert.equal(northSea.materializedMobs, 2758);
    assert.equal(northSea.patrolPaths, 4);
    assert.equal(northSea.patrolNodes, 38);
    assert.equal(northSea.groupsWithPatrolPath, 4);
    const coreMap = referenceResponse.data.maps.find((map) => map.id === '499');
    assert.equal(coreMap.patrolPaths, 91);
    assert.equal(coreMap.patrolNodes, 1143);
    assert.equal(coreMap.groupsWithPatrolPath, 91);
    assert.equal(
      referenceResponse.data.maps.reduce((sum, map) => sum + map.groupsWithPatrolPath, 0),
      190,
    );

    const mobListResponse = await request(
      baseUrl,
      '/api/mobs?query=%E5%BE%B7%E6%96%AF%E5%B0%94%E5%8B%92&limit=5',
      { token },
    );
    assert.equal(mobListResponse.status, 200);
    assert.equal(mobListResponse.data.total, 1);
    assert.equal(mobListResponse.data.items[0].id, 50067);
    assert.equal(mobListResponse.data.items[0].name, '德斯尔勒');

    const mobDetailResponse = await request(baseUrl, '/api/mobs/654', { token });
    assert.equal(mobDetailResponse.status, 200);
    assert.equal(mobDetailResponse.data.mob.name, '黑教主');
    assert.equal(mobDetailResponse.data.npcSay.id, 13);
    assert.equal(mobDetailResponse.data.npcSay.description, '흑교주');

    const skillListResponse = await request(
      baseUrl,
      '/api/skills?query=%E8%BF%90%E5%8A%A8&limit=5',
      { token },
    );
    assert.equal(skillListResponse.status, 200);
    assert.equal(skillListResponse.data.total, 1);
    assert.equal(skillListResponse.data.items[0].id, 53);
    assert.equal(skillListResponse.data.items[0].runtime.category, 'passive');
    assert.equal(skillListResponse.data.items[0].runtime.castable, false);
    const skillDetailResponse = await request(baseUrl, '/api/skills/53', { token });
    assert.equal(skillDetailResponse.status, 200);
    assert.equal(skillDetailResponse.data.skill.iconId, 262482);
    assert.equal(skillDetailResponse.data.runtime.category, 'passive');
    assert.equal(skillDetailResponse.data.runtime.effectStatus, 'PASSIVE_EFFECT_NOT_APPLIED');

    const itemListResponse = await request(
      baseUrl,
      '/api/items?category=weapon&query=%E9%95%BF%E5%89%91&limit=5',
      { token },
    );
    assert.equal(itemListResponse.status, 200);
    assert.equal(itemListResponse.data.items[0].id, 1003);
    assert.equal(itemListResponse.data.items[0].category, 'weapon');

    const invalidCatalogQuery = await request(
      baseUrl,
      '/api/mobs?limit=0',
      { token },
    );
    assert.equal(invalidCatalogQuery.status, 400);
    assert.equal(invalidCatalogQuery.data.error.code, 'INVALID_LIMIT');

    const itemResponse = await request(baseUrl, '/api/items/1001', { token });
    assert.equal(itemResponse.status, 200);
    assert.equal(itemResponse.data.item.name, '刀');
    assert.deepEqual(itemResponse.data.item.weaponDamage, { min: 17, max: 21 });

    const worldsResponse = await request(baseUrl, '/api/worlds', { token });
    const alignedWorld = worldsResponse.data.worlds.find((world) => world.id === '410');
    assert.equal(alignedWorld.clientTerrain.status, 'aligned');
    assert.equal(alignedWorld.clientTerrain.coordinateMapping.scale, 20);
    assert.equal(alignedWorld.clientTerrain.heightComparison.exactCount, 404694);
    assert.equal(alignedWorld.clientTerrain.grass.records, 209129);
    assert.equal(
      alignedWorld.clientDetail.stats.archivedLayerCount,
      1,
    );
    assert.equal(alignedWorld.clientDetail.evidenceLevel, 'B-inferred-runtime-candidate');
    assert.equal(
      worldsResponse.data.worlds.find((world) => world.id === '199').clientTerrain,
      null,
    );

    const contentResponse = await request(
      baseUrl,
      '/api/worlds/120/content?spawnLimit=5',
      { token },
    );
    assert.equal(contentResponse.status, 200);
    assert.equal(contentResponse.data.portals.length, 1);
    assert.equal(contentResponse.data.spawns.length, 5);
    assert.ok(contentResponse.data.spawns[0].mobs[0].mob.name);
    assert.equal(contentResponse.data.terrain, null);
    assert.equal(contentResponse.data.clientTerrain, null);

    const terrainResponse = await request(
      baseUrl,
      '/api/worlds/199/content?spawnLimit=1',
      { token },
    );
    assert.equal(terrainResponse.status, 200);
    assert.equal(terrainResponse.data.terrain.source, 'server-zoned');
    assert.equal(terrainResponse.data.terrain.width, 1280);
    assert.equal(terrainResponse.data.terrain.height, 2560);
    assert.match(terrainResponse.data.terrain.preview.dataUrl, /^data:image\/png;base64,/);
    assert.equal(terrainResponse.data.clientTerrain, null);

    const alignedContentResponse = await request(
      baseUrl,
      '/api/worlds/410/content?spawnLimit=1',
      { token },
    );
    assert.equal(alignedContentResponse.status, 200);
    assert.equal(alignedContentResponse.data.terrain.source, 'server-zoned');
    assert.equal(alignedContentResponse.data.clientTerrain.id, '410');
    assert.equal(alignedContentResponse.data.clientTerrain.wStats, null);
    assert.equal(
      alignedContentResponse.data.clientTerrain.worldAlignment.collisionPolicy
        .clientBit7AppliedToCollision,
      false,
    );
    assert.match(
      alignedContentResponse.data.clientTerrain.preview.dataUrl,
      /^data:image\/png;base64,/,
    );

    const zone299ContentResponse = await request(
      baseUrl,
      '/api/worlds/299/content',
      { token },
    );
    assert.equal(zone299ContentResponse.status, 200);
    assert.equal(zone299ContentResponse.data.spawns.length, 3865);
    assert.equal(zone299ContentResponse.data.spawns[0].id, 2990000);
    assert.equal(zone299ContentResponse.data.spawns[0].sourceZoneId, 200);
    assert.equal(
      zone299ContentResponse.data.spawns[0].mobs[0].mob.name,
      '毁灭之粘土咒伯',
    );
    assert.deepEqual(
      zone299ContentResponse.data.spawnManifest,
      {
        authority: 'gayax.import.zone299-scene.v1',
        manifestPath: 'imports/gayax-zone299-scene.json',
        manifestSha256:
          '5fa74873030e1420da47d1a60f5cdfd095d9ab6d833a32ae7b97ad88feda3cab',
        totalCount: 3865,
        returnedCount: 3865,
      },
    );
    assert.equal(
      zone299ContentResponse.data.spawns.filter(
        (group) => Number(group.zoneId) === 299,
      ).length,
      3865,
    );

    const zone299ExplicitLimitResponse = await request(
      baseUrl,
      '/api/worlds/299/content?spawnLimit=3866',
      { token },
    );
    assert.equal(zone299ExplicitLimitResponse.status, 200);
    assert.equal(zone299ExplicitLimitResponse.data.spawns.length, 3865);
    assert.equal(
      zone299ExplicitLimitResponse.data.spawnManifest.returnedCount,
      3865,
    );

    const zone299RejectedLimitResponse = await request(
      baseUrl,
      '/api/worlds/299/content?spawnLimit=10001',
      { token },
    );
    assert.equal(zone299RejectedLimitResponse.status, 400);
    assert.equal(
      zone299RejectedLimitResponse.data.error.code,
      'INVALID_SPAWN_LIMIT',
    );

    const clientTerrainResponse = await request(baseUrl, '/api/client-terrain', { token });
    assert.equal(clientTerrainResponse.status, 200);
    assert.equal(clientTerrainResponse.data.zones.length, 2);
    assert.equal(clientTerrainResponse.data.zones[0].id, '100');
    assert.deepEqual(clientTerrainResponse.data.zones[0].tiles, {
      width: 640,
      height: 640,
    });
    assert.equal(clientTerrainResponse.data.zones[0].heightStats.samples, 410881);
    assert.match(
      clientTerrainResponse.data.zones[0].preview.dataUrl,
      /^data:image\/png;base64,/,
    );
    assert.equal(clientTerrainResponse.data.zones[0].tStats.bit7Count, 6025);
    assert.equal(clientTerrainResponse.data.zones[1].id, '410');
    assert.equal(clientTerrainResponse.data.zones[1].wStats, null);
    assert.equal(clientTerrainResponse.data.zones[1].grass.presentBlocks, 97);
    assert.equal(
      clientTerrainResponse.data.zones[1].worldAlignment.heightComparison.exactCount,
      404694,
    );
    assert.equal(clientTerrainResponse.data.samples.grass.stats.records, 36323);
    assert.equal(clientTerrainResponse.data.samples.grass410.stats.records, 209129);
    assert.equal(
      clientTerrainResponse.data.samples.grass410.atlas.profiles[0].asset.url,
      '/api/client-terrain/assets/ge_grass.png',
    );
    assert.equal(clientTerrainResponse.data.samples.grass.atlas.profiles.length, 4);
    assert.equal(
      clientTerrainResponse.data.samples.grass.atlas.profiles[0].asset.url,
      '/api/client-terrain/assets/ge_grass.png',
    );
    assert.equal(clientTerrainResponse.data.samples.f.presentBlocks, 43);
    assert.match(
      clientTerrainResponse.data.samples.f.preview.dataUrl,
      /^data:image\/png;base64,/,
    );
    const atlasResponse = await fetch(
      `${baseUrl}${clientTerrainResponse.data.samples.grass.atlas.profiles[0].asset.url}`,
    );
    assert.equal(atlasResponse.status, 200);
    assert.equal(atlasResponse.headers.get('content-type'), 'image/png');
    const atlasBytes = Buffer.from(await atlasResponse.arrayBuffer());
    assert.deepEqual(atlasBytes.subarray(0, 8), Buffer.from('89504e470d0a1a0a', 'hex'));
    assert.equal(atlasBytes.length, 292020);

    const clientDetailResponse = await request(
      baseUrl,
      '/api/client-detail',
      { token },
    );
    assert.equal(clientDetailResponse.status, 200);
    assert.equal(clientDetailResponse.data.inventory.detailTextures.count, 268);
    assert.equal(clientDetailResponse.data.inventory.decalTextures.count, 76);
    assert.equal(clientDetailResponse.data.inventory.lightingTextures.count, 19);
    assert.ok(
      clientDetailResponse.data.inventory.lightingTextures.zoneIds.includes('101'),
    );
    assert.equal(clientDetailResponse.data.zones.length, 30);
    assert.equal(clientDetailResponse.data.zones[0].chunkCount, 100);

    const detailAssetId = clientDetailResponse.data.inventory.detailTextures.ids[0];
    const detailAssetResponse = await fetch(
      `${baseUrl}/api/client-detail/assets/detail/${detailAssetId}.dds`,
    );
    assert.equal(detailAssetResponse.status, 200);
    assert.equal(
      detailAssetResponse.headers.get('content-type'),
      'image/vnd-ms.dds',
    );
    const detailAssetBytes = Buffer.from(
      await detailAssetResponse.arrayBuffer(),
    );
    assert.equal(detailAssetBytes.subarray(0, 4).toString('ascii'), 'DDS ');
    assert.equal(detailAssetBytes.length, 174904);

    const detailHeadResponse = await fetch(
      `${baseUrl}/api/client-detail/assets/detail/${detailAssetId}.dds`,
      { method: 'HEAD' },
    );
    assert.equal(detailHeadResponse.status, 200);
    assert.equal(
      Number(detailHeadResponse.headers.get('content-length')),
      174904,
    );
    assert.equal((await detailHeadResponse.arrayBuffer()).byteLength, 0);

    const decalAssetResponse = await fetch(
      `${baseUrl}/api/client-detail/assets/decal/decal101_1.dds`,
    );
    assert.equal(decalAssetResponse.status, 200);
    assert.equal(
      decalAssetResponse.headers.get('content-type'),
      'image/vnd-ms.dds',
    );
    assert.equal(
      (await decalAssetResponse.arrayBuffer()).byteLength,
      1398256,
    );

    const lightingAssetResponse = await fetch(
      `${baseUrl}/api/client-detail/assets/lg/lg101.dds`,
    );
    assert.equal(lightingAssetResponse.status, 200);
    assert.equal(
      lightingAssetResponse.headers.get('content-type'),
      'image/vnd-ms.dds',
    );
    const lightingAssetBytes = Buffer.from(
      await lightingAssetResponse.arrayBuffer(),
    );
    assert.equal(lightingAssetBytes.subarray(0, 4).toString('ascii'), 'DDS ');
    assert.equal(lightingAssetBytes.length, 699192);

    const lightingHeadResponse = await fetch(
      `${baseUrl}/api/client-detail/assets/lg/lg101.dds`,
      { method: 'HEAD' },
    );
    assert.equal(lightingHeadResponse.status, 200);
    assert.equal(
      Number(lightingHeadResponse.headers.get('content-length')),
      699192,
    );
    assert.equal((await lightingHeadResponse.arrayBuffer()).byteLength, 0);

    const missingDetailResponse = await fetch(
      `${baseUrl}/api/client-detail/assets/decal/decal999_1.dds`,
    );
    assert.equal(missingDetailResponse.status, 404);
    assert.equal(
      (await missingDetailResponse.json()).error.code,
      'DETAIL_ASSET_NOT_FOUND',
    );
    const missingLightingResponse = await fetch(
      `${baseUrl}/api/client-detail/assets/lg/lg999.dds`,
    );
    assert.equal(missingLightingResponse.status, 404);
    assert.equal(
      (await missingLightingResponse.json()).error.code,
      'DETAIL_ASSET_NOT_FOUND',
    );

    app.database.addInventoryItems(
      character.id,
      [{ itemKey: '10798', quantity: 1 }],
      { 10798: { stackable: false, maxStack: 1 } },
      24,
    );
    const inventory = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    assert.equal(inventory.status, 200);
    const addedItem = inventory.data.items.find((item) => item.itemId === 10798);
    assert.equal(addedItem.item.name, '腐烂短剑');
    const inventoryItemId = addedItem.id;

    const rejected = await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token,
      body: {
        characterId: character.id,
        inventoryItemId,
        equipSlot: 'neck',
      },
    });
    assert.equal(rejected.status, 400);
    assert.equal(rejected.data.error.code, 'INVALID_EQUIP_SLOT');

    const equipped = await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token,
      body: {
        characterId: character.id,
        inventoryItemId,
        equipSlot: 'weapon_L',
      },
    });
    assert.equal(equipped.status, 200);
    assert.equal(
      equipped.data.items.find((item) => item.id === inventoryItemId).equippedSlot,
      'weapon_L',
    );

    const unequipped = await request(baseUrl, '/api/inventory/unequip', {
      method: 'POST',
      token,
      body: {
        characterId: character.id,
        equipSlot: 'weapon_L',
      },
    });
    assert.equal(unequipped.status, 200);
    assert.equal(
      unequipped.data.items.find((item) => item.id === inventoryItemId).equippedSlot,
      null,
    );
  } finally {
    await app.close();
  }
});
