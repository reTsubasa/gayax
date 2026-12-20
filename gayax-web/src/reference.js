import {
  clientTerrainAlignmentSummary,
  getClientTerrainZone,
} from './client-terrain.js';
import { clientMapSummary, GAYAX_CLIENT_MAP } from './client-map.js';
import { getCharacterInitSummary } from './character-init.js';
import { getSkillRuntimeState } from './gameplay-engine.js';
import {
  GAYAX_CONTENT,
  GAYAX_CHARACTER_REFERENCE,
  GAYAX_CHARACTER_SCHEMA,
  GAYAX_GOODS,
  GAYAX_GROWTH_TABLES,
  GAYAX_ITEM_DEFINITIONS,
  GAYAX_LEGACY_PROGRESSION_TABLES,
  GAYAX_LEVEL_TABLES,
  GAYAX_MOB_DEFINITIONS,
  GAYAX_NPC_SAY_DEFINITIONS,
  GAYAX_PLAYABLE_ZONE_IDS,
  GAYAX_SKILL_DEFINITIONS,
  GAYAX_SPAWN_GROUPS,
  GAYAX_ZONES,
  getItem,
  getItemEquipmentSlots,
} from './game-data.js';
import { createZoneMobRuntime } from './mob-runtime.js';
import {
  NPC_GAMEPLAY_RULES,
  TEMPORARY_QUESTS,
} from './npc-gameplay.js';
import { patrolSummary } from './patrol-nodes.js';
import { getTravelOverview } from './travel-network.js';
import { WORLDS } from './worlds.js';
import {
  buildZoneIdentity,
  getZoneAnomalyAuthority,
  getZoneAuthorityModel,
} from './map-zone-authority.js';

const mobDefinitionIds = new Set(GAYAX_MOB_DEFINITIONS.map((mob) => mob.id));
const mobSpawnUsage = new Map();
for (const group of GAYAX_SPAWN_GROUPS) {
  const validGroup = group.type === 'SPAWN_NPC'
    && (group.eventId ?? 0) === 0
    && [group.localX, group.localY, group.z].every(Number.isFinite);
  for (const link of group.mobs) {
    const usage = mobSpawnUsage.get(link.mobId) ?? {
      spawnGroups: 0,
      materializedGroups: 0,
    };
    usage.spawnGroups += 1;
    if (
      validGroup
      && mobDefinitionIds.has(link.mobId)
      && (
        (group.linkMobFlag ?? 0) !== 0
        || (Number.isFinite(link.weight) && link.weight > 0)
      )
    ) {
      usage.materializedGroups += 1;
    }
    mobSpawnUsage.set(link.mobId, usage);
  }
}

function countBy(values) {
  const counts = {};
  for (const value of values) {
    const key = value ?? 'unknown';
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function clone(value) {
  return structuredClone(value);
}

function round(value, places = 3) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function tableSummary(rows, indices) {
  return {
    rows: rows.length,
    columns: rows[0] ? Object.keys(rows[0]) : [],
    samples: indices
      .map((index) => rows[index])
      .filter(Boolean),
  };
}

function auditCumulativeDefinitions(rows) {
  let running = 0;
  let sumMatches = 0;
  let maxAbsoluteSumDelta = 0;
  for (const row of rows) {
    const delta = row.sum - running;
    if (delta === 0) {
      sumMatches += 1;
    } else {
      maxAbsoluteSumDelta = Math.max(maxAbsoluteSumDelta, Math.abs(delta));
    }
    running += row.point;
  }
  return {
    rows: rows.length,
    sumMatches,
    sumMismatches: rows.length - sumMatches,
    maxAbsoluteSumDelta,
  };
}

function auditProgressionData() {
  const expGuideline = GAYAX_LEVEL_TABLES.expGuideline ?? [];
  const levelDef = GAYAX_LEGACY_PROGRESSION_TABLES.levelDef ?? [];
  const warlevelDef = GAYAX_LEGACY_PROGRESSION_TABLES.warlevelDef ?? [];
  const skillDef = GAYAX_LEGACY_PROGRESSION_TABLES.skillDef ?? [];
  const warExp = GAYAX_GROWTH_TABLES.warExp ?? [];
  const skillExp = GAYAX_GROWTH_TABLES.skillExp ?? [];
  const expByLevel = new Map(expGuideline.map((row) => [row.level, row]));
  const warExpByLevel = new Map(warExp.map((row) => [row.war_record_level, row]));
  const skillExpByLevel = new Map(skillExp.map((row) => [row.skill_lvl, row]));
  const saturatedSkillExp = skillExp.filter((row) => row.skill_exp === 4294967296);
  const warlevelComparable = warlevelDef.filter((row) => row.level > 0);
  const skillDefComparable = skillDef.filter((row) => row.level > 0);

  return {
    expGuideline: {
      sourceRows: expGuideline.length,
      completeRows: expGuideline.filter(
        (row) => row.lose_exp !== null && row.levelup_exp !== null,
      ).length,
      nullValueRows: expGuideline.filter(
        (row) => row.lose_exp === null && row.levelup_exp === null,
      ).length,
      firstLevel: expGuideline[0]?.level ?? null,
      lastLevel: expGuideline.at(-1)?.level ?? null,
    },
    levelDef: {
      ...auditCumulativeDefinitions(levelDef),
      pointMatchesAgainstGuideline: levelDef.filter(
        (row) => expByLevel.get(row.level)?.levelup_exp === row.point,
      ).length,
      pointMismatchLevels: levelDef
        .filter((row) => expByLevel.get(row.level)?.levelup_exp !== row.point)
        .map((row) => row.level),
    },
    warlevelDef: {
      ...auditCumulativeDefinitions(warlevelDef),
      pointMatchesAgainstWarExp: warlevelComparable.filter(
        (row) => warExpByLevel.get(row.level)?.war_record_exp === row.point,
      ).length,
      comparedPointRows: warlevelComparable.length,
    },
    skillDef: {
      ...auditCumulativeDefinitions(skillDef),
      pointMatchesAgainstSkillExp: skillDefComparable.filter(
        (row) => skillExpByLevel.get(row.level)?.skill_exp === row.point,
      ).length,
      comparedPointRows: skillDefComparable.length,
    },
    skillExp: {
      rows: skillExp.length,
      saturatedRows: saturatedSkillExp.length,
      saturatedFromLevel: saturatedSkillExp[0]?.skill_lvl ?? null,
      saturatedValue: 4294967296,
    },
    characterSchema: GAYAX_CHARACTER_SCHEMA,
  };
}

const NPC_ROLE_LABELS = Object.freeze({
  merchantId: '商人 MerchantID',
  questerId: '任务发布/交付 QuesterID',
  masterId: '导师 MasterID',
  crafterId: '打造师 CrafterID',
  binderId: '绑定师 BinderID',
  bankerId: '银行 BankerID',
  itemEnchanterId: '物品强化 ItemEnchanterID',
  guildHelperId: '公会助手 GuildHelperID',
  nationalityOfficerId: '国别官员 NationalityOfficerID',
  questProviderId: '自动任务提供者 QuestProviderID',
});

const NPC_SAY_EVENT_ORDER = [
  'idle',
  'patrol',
  'agro',
  'battle',
  'flee',
  'kill',
  'killed',
];

const zoneMobRuntimes = new Map(
  GAYAX_PLAYABLE_ZONE_IDS.map((zoneId) => [
    zoneId,
    createZoneMobRuntime(zoneId, {
      random: () => 0.5,
      strictSpawnLayout: true,
    }),
  ]),
);

function buildNpcArchive() {
  const playableEntities = GAYAX_PLAYABLE_ZONE_IDS.flatMap((zoneId) => (
    zoneMobRuntimes.get(zoneId).entities.map((entity) => ({
      ...entity,
      zoneId: Number(zoneId),
    }))
  ));
  const roleEntities = playableEntities.filter((entity) => (
    Object.values(entity.roles ?? {}).some((value) => Number(value) > 0)
  ));
  const roleKeys = Array.from(new Set(
    roleEntities.flatMap((entity) => (
      Object.entries(entity.roles ?? {})
        .filter(([, value]) => Number(value) > 0)
        .map(([key]) => key)
    )),
  )).sort((left, right) => (
    (Object.keys(NPC_ROLE_LABELS).indexOf(left) + 1 || 999)
    - (Object.keys(NPC_ROLE_LABELS).indexOf(right) + 1 || 999)
    || left.localeCompare(right)
  ));
  const roleStats = roleKeys.map((key) => {
    const matching = roleEntities.filter((entity) => Number(entity.roles?.[key]) > 0);
    return {
      key,
      label: NPC_ROLE_LABELS[key] ?? key,
      materializedEntities: matching.length,
      mobDefinitions: new Set(matching.map((entity) => entity.mobId)).size,
    };
  });
  const merchant21Npcs = playableEntities
    .filter((entity) => Number(entity.roles?.merchantId) === 21)
    .map((entity) => ({
      id: entity.id,
      mobId: entity.mobId,
      name: entity.name,
      zoneId: entity.zoneId,
      roles: { ...entity.roles },
    }))
    .sort((left, right) => (
      left.zoneId - right.zoneId
      || String(left.id).localeCompare(String(right.id))
    ));
  const questers = playableEntities
    .filter((entity) => Number(entity.roles?.questerId) > 0)
    .map((entity) => ({
      id: entity.id,
      mobId: entity.mobId,
      name: entity.name,
      zoneId: entity.zoneId,
      questerId: Number(entity.roles.questerId),
      roles: { ...entity.roles },
    }))
    .sort((left, right) => left.questerId - right.questerId);
  const sayDefinitions = GAYAX_NPC_SAY_DEFINITIONS.map((definition) => {
    const positiveLines = [];
    for (const event of NPC_SAY_EVENT_ORDER) {
      for (const slot of definition.events?.[event] ?? []) {
        const probability = Number(slot.probability);
        const text = typeof slot.text === 'string' ? slot.text.trim() : '';
        if (!(probability > 0) || !text) continue;
        positiveLines.push({
          event,
          slot: slot.slot,
          lineId: slot.lineId,
          probability,
          text,
        });
      }
    }
    return {
      id: definition.id,
      description: definition.description,
      positiveLineCount: positiveLines.length,
      sampleLines: positiveLines.slice(0, 3),
    };
  });
  const merchantCounts = new Map();
  for (const goods of GAYAX_GOODS) {
    merchantCounts.set(
      goods.merchantId,
      (merchantCounts.get(goods.merchantId) ?? 0) + 1,
    );
  }
  const goodsMerchants = Array.from(merchantCounts, ([merchantId, goodsCount]) => ({
    merchantId,
    goodsCount,
  })).sort((left, right) => (
    right.goodsCount - left.goodsCount
    || left.merchantId - right.merchantId
  ));
  const merchant21Catalog = GAYAX_GOODS
    .filter((goods) => Number(goods.merchantId) === 21)
    .map((goods) => {
      const item = getItem(goods.itemId);
      const cost = Number(item?.cost);
      return {
        goodsId: goods.id,
        merchantId: goods.merchantId,
        itemId: goods.itemId,
        name: item?.name ?? `Item #${goods.itemId}`,
        category: item?.category ?? null,
        cost: Number.isSafeInteger(cost) ? cost : null,
        flag: goods.flag,
        quantity: goods.quantity,
      };
    })
    .sort((left, right) => right.goodsId - left.goodsId);
  const questProviderIdOneCount = roleEntities.filter((entity) => (
    Number(entity.roles?.questProviderId) === 1
  )).length;
  const temporaryQuests = TEMPORARY_QUESTS.map((quest) => ({
    id: quest.id,
    title: quest.title,
    summary: quest.summary,
    objective: { ...quest.objective },
    reward: { ...quest.reward },
    source: quest.source,
    evidenceNote: quest.evidenceNote,
  }));
  const npcSayTextAudit = GAYAX_CONTENT.npcSayTextAudit ?? {
    sourceEntries: 0,
    nonEmptySourceEntries: 0,
    referencedPositiveSlots: 0,
    resolvedPositiveSlots: 0,
    missingPositiveLineIds: [],
  };
  return {
    source: {
      npcSay: 'NPCSay + string_npcsay.txt',
      roles: 'SpawnGroup + NPCSpawn',
      goods: 'Goods + Item',
      questEvidence: 'zoned 反汇编 + Web 临时任务',
    },
    summary: {
      npcSayDefinitions: GAYAX_NPC_SAY_DEFINITIONS.length,
      npcSaySourceEntries: npcSayTextAudit.sourceEntries,
      npcSayNonEmptySourceEntries: npcSayTextAudit.nonEmptySourceEntries,
      npcSayReferencedPositiveSlots: npcSayTextAudit.referencedPositiveSlots,
      npcSayResolvedPositiveSlots: npcSayTextAudit.resolvedPositiveSlots,
      npcSayMissingPositiveLineIds: [...npcSayTextAudit.missingPositiveLineIds],
      goodsRows: GAYAX_GOODS.length,
      merchantIds: merchantCounts.size,
      merchant21Rows: merchant21Catalog.length,
      roleEntities: roleEntities.length,
      multiRoleEntities: roleEntities.filter((entity) => (
        Object.values(entity.roles ?? {}).filter((value) => Number(value) > 0).length > 1
      )).length,
      merchantRoleEntities: roleEntities.filter((entity) => (
        Number(entity.roles?.merchantId) > 0
      )).length,
      questerEntities: questers.length,
      merchant21Entities: merchant21Npcs.length,
      questProviderIdOneCount,
      temporaryQuestCount: temporaryQuests.length,
    },
    npcSayTextAudit: { ...npcSayTextAudit },
    sayDefinitions,
    roleStats,
    questers,
    merchant21Npcs,
    goodsMerchants,
    merchant21Catalog,
    questEvidence: {
      source: NPC_GAMEPLAY_RULES.source,
      interactionRange: NPC_GAMEPLAY_RULES.interactionRange,
      maxPurchaseQuantity: NPC_GAMEPLAY_RULES.maxPurchaseQuantity,
      sellRate: NPC_GAMEPLAY_RULES.sellRate,
      minimumSellPrice: NPC_GAMEPLAY_RULES.minimumSellPrice,
      pricingSource: NPC_GAMEPLAY_RULES.pricingSource,
      ruleNotes: { ...NPC_GAMEPLAY_RULES.ruleNotes },
      missingOriginalTables: ['Merchant', 'NewQuest', 'NewQuestStep'],
      questProviderIdOneCount,
      temporaryQuests,
    },
  };
}

const npcArchive = buildNpcArchive();
const patrolArchiveSummary = patrolSummary();
const travelOverview = getTravelOverview();
const zoneAuthority = getZoneAuthorityModel();
const anomalyAuthority = getZoneAnomalyAuthority();
const zoneAuthorityById = new Map(
  zoneAuthority.zones.map((entry) => [entry.zoneId, entry]),
);

function mapSummary(zoneId) {
  const world = WORLDS.get(zoneId);
  const groups = GAYAX_SPAWN_GROUPS.filter((group) => group.zoneId === Number(zoneId));
  const runtimeStats = zoneMobRuntimes.get(zoneId).stats;
  const zone299Grounding = runtimeStats.zone299Grounding
    ? clone(runtimeStats.zone299Grounding)
    : null;
  const patrolZone = patrolArchiveSummary.zones.find(
    (entry) => entry.zoneId === Number(zoneId),
  );
  const portals = GAYAX_CONTENT.portals.filter(
    (portal) => portal.zoneId === Number(zoneId),
  );
  const travelNode = travelOverview.nodes.find((node) => node.id === String(zoneId));
  const travelNeighbors = (travelOverview.adjacency[String(zoneId)] ?? []).map(
    (neighbor) => ({
      ...neighbor,
      name: travelOverview.nodes.find((node) => node.id === neighbor.zoneId)?.name
        ?? neighbor.name,
    }),
  );
  return {
    id: zoneId,
    name: world.name,
    authority: buildZoneIdentity(zoneId),
    authorityAnomaly: zoneId === '599' ? clone(anomalyAuthority.zone599YShift) : null,
    dimensions: { width: world.width, height: world.height },
    spawn: world.spawn,
    terrain: world.terrain
      ? {
          width: world.terrain.width,
          height: world.terrain.height,
          forbiddenCount: world.terrain.forbiddenCount,
          heightStats: world.terrain.heightStats,
        }
      : null,
    clientTerrain: clientTerrainAlignmentSummary(world.clientTerrain),
    clientMap: clientMapSummary(zoneId),
    portalCount: portals.length,
    originalPortalCount: portals.length,
    travelNode,
    travelNeighbors,
    directionGateCount: world.portals.length,
    exactAnchorGateCount: world.portals.filter((portal) => portal.exactAnchor).length,
    adjacentTravelNodeCount: travelNeighbors.length,
    starterVillage: travelNode?.starterVillage ?? null,
    starterCreateLocationId: travelNode?.evidence?.find(
      (entry) => entry.kind === 'create-location',
    )?.value?.id ?? null,
    spawnGroups: groups.length,
    spawnTypes: countBy(groups.map((group) => group.type)),
    npcLinks: groups.reduce((sum, group) => sum + group.mobs.length, 0),
    patrolPaths: patrolZone?.pathCount ?? 0,
    patrolNodes: patrolZone?.nodeCount ?? 0,
    groupsWithPatrolPath: groups.filter(
      (group) => Number(group.patrolPathId) > 0,
    ).length,
    spawnableGroups: runtimeStats.spawnableGroups,
    weightedNpcGroups: runtimeStats.weightedNpcGroups,
    linkMobGroups: runtimeStats.linkMobGroups,
    linkMobEntities: runtimeStats.linkMobMembers,
    materializedMobs: runtimeStats.materialized,
    materializedNpcRoleEntities: runtimeStats.materializedWithNpcRoles,
    materializedPlainSpawnEntities: runtimeStats.materializedWithoutNpcRoles,
    ...(zone299Grounding ? { zone299Grounding } : {}),
  };
}

const maps = GAYAX_PLAYABLE_ZONE_IDS.map(mapSummary);

const ZONE_ARCHIVE_STATUS_LABELS = Object.freeze({
  playable: '活跃可玩',
  'legacy-split-merged': '旧版拆分并入',
  'server-only-market': '仅服务端市场',
  'client-name-only': '客户端名称占位',
});

const LEGACY_ZONE_PARENT_BY_PREFIX = Object.freeze({
  1: '199',
  2: '299',
  3: '399',
  4: '499',
  5: '599',
});

const CLIENT_BASE_MAP_PACKAGE_IDS = new Set(
  (GAYAX_CLIENT_MAP.packages?.mapPng?.entries ?? [])
    .map((entry) => /^\/?base(\d{3})\.png$/i.exec(String(entry.name ?? ''))?.[1])
    .filter(Boolean),
);

function boundsInside(inner, outer) {
  if (!inner || !outer) return false;
  return (
    inner.minX >= outer.minX
    && inner.minY >= outer.minY
    && inner.maxX <= outer.maxX
    && inner.maxY <= outer.maxY
  );
}

function boundsEqual(left, right) {
  if (!left || !right) return false;
  return (
    left.minX === right.minX
    && left.minY === right.minY
    && left.maxX === right.maxX
    && left.maxY === right.maxY
  );
}

function buildZoneArchive() {
  const zoneById = new Map(GAYAX_ZONES.map((zone) => [String(zone.id), zone]));
  const playableZoneIds = new Set(GAYAX_PLAYABLE_ZONE_IDS.map(String));
  const portalCountsByZone = new Map();
  for (const portal of GAYAX_CONTENT.portals) {
    const zoneId = String(portal.zoneId);
    portalCountsByZone.set(zoneId, (portalCountsByZone.get(zoneId) ?? 0) + 1);
  }
  const spawnGroupCountsByZone = new Map();
  for (const group of GAYAX_SPAWN_GROUPS) {
    const zoneId = String(group.zoneId);
    spawnGroupCountsByZone.set(
      zoneId,
      (spawnGroupCountsByZone.get(zoneId) ?? 0) + 1,
    );
  }

  return GAYAX_ZONES
    .map((zone) => {
      const zoneId = String(zone.id);
      const identity = zoneAuthorityById.get(zoneId) ?? buildZoneIdentity(zoneId);
      const playable = playableZoneIds.has(zoneId);
      const serverBounds = zone.server?.bounds
        ? { ...zone.server.bounds }
        : null;
      const portalCount = portalCountsByZone.get(zoneId) ?? 0;
      const importedSpawnGroups = spawnGroupCountsByZone.get(zoneId) ?? 0;
      const clientMap = clientMapSummary(zoneId);
      const clientTerrain = getClientTerrainZone(zoneId);
      const world = WORLDS.get(zoneId);
      let status = 'client-name-only';
      let activeZoneId = null;
      let mappingBasis = '无服务端 ZoneData、边界、客户端底图/TOB 或地形归档，仅客户端清单保留名称与尺寸占位。';
      let reason = '仅有客户端 Zone 清单名称与尺寸占位，无服务端或地图数据。';

      if (playable) {
        status = 'playable';
        activeZoneId = zoneId;
        mappingBasis = '列入当前可玩 Zone 集合，已接入可玩世界与传送网络。';
        reason = '当前可直接进入的活跃 Zone。';
      } else if (zoneId === '420') {
        const marketZone = zoneById.get('410');
        const sameMarketBounds = boundsEqual(serverBounds, marketZone?.server?.bounds);
        status = 'server-only-market';
        const compatibilityActiveZoneId = marketZone ? String(marketZone.id) : null;
        activeZoneId = compatibilityActiveZoneId;
        mappingBasis = sameMarketBounds
          ? 'Zone 420 Free Market 与可玩 Zone 410 的服务端 bounds 完全一致，归属于自由城体系。'
          : 'Zone 420 Free Market 为仅服务端市场记录，未找到相同边界的可玩 Zone。';
        reason = '仅保留服务端自由市场 ZoneData；缺客户端底图/TOB/地形、Portal 与导入刷点。';
      } else if (zoneId !== '1' && zoneId !== '107') {
        const parentZoneId = LEGACY_ZONE_PARENT_BY_PREFIX[zoneId[0]] ?? null;
        const parentZone = parentZoneId ? zoneById.get(parentZoneId) : null;
        const boundsMerged = boundsInside(serverBounds, parentZone?.server?.bounds);
        status = 'legacy-split-merged';
        activeZoneId = parentZone ? String(parentZone.id) : parentZoneId;
        mappingBasis = boundsMerged
          ? `旧版 ${zoneId[0]}xx 分区对应现代大区 ${activeZoneId}，且该 Zone 的服务端 bounds 完整位于大区边界内。`
          : `旧版 ${zoneId[0]}xx 分区按编号归入现代大区 ${activeZoneId ?? '—'}，但未确认边界包含关系。`;
        reason = parentZone
          ? `旧版拆分地图，已按边界并入 Zone ${activeZoneId} ${parentZone.name}，不作为独立可玩 Zone 运行。`
          : `旧版拆分地图，归入现代大区 ${activeZoneId ?? '—'}。`;
      }

      const activeZone = activeZoneId ? zoneById.get(activeZoneId) : null;
      return {
        id: zoneId,
        name: zone.name,
        status,
        statusLabel: ZONE_ARCHIVE_STATUS_LABELS[status],
        activeZoneId,
        activeZoneName: activeZone?.name ?? null,
        parentZoneId: identity?.parentZoneId ?? null,
        regionZoneId: identity?.regionZoneId ?? null,
        runtimeZoneId: identity?.runtimeZoneId ?? null,
        parentDisplayName: identity?.parentDisplayName ?? null,
        regionDisplayName: identity?.regionDisplayName ?? null,
        displayName: identity?.displayName ?? zone.name,
        authorityClass: identity?.authorityClass ?? null,
        runtimeAvailability: identity?.runtimeAvailability ?? null,
        serverOverlayZoneId: identity?.serverOverlayZoneId ?? null,
        overlayZoneId: identity?.overlayZoneId ?? null,
        shareBoundsWithRegionZoneId:
          identity?.shareBoundsWithRegionZoneId ?? null,
        shadowRecord: zoneId === '420'
          ? {
              kind: 'server-only-market-overlay',
              recordKind: 'shadow',
              ...identity.shadowRecord,
            }
          : null,
        authorityAnomaly: zoneId === '599'
          ? clone(anomalyAuthority.zone599YShift)
          : zoneId === '500'
            ? clone(anomalyAuthority.zone500DuplicateAliases)
            : null,
        reason,
        mappingBasis,
        clientKind: zone.kind,
        clientDimensions: {
          width: zone.width,
          height: zone.height,
        },
        clientGrid: zone.grid ? { ...zone.grid } : null,
        bounds: serverBounds,
        portalCount,
        resourceCoverage: {
          clientZoneMetadata: true,
          serverZoneData: Boolean(zone.server),
          serverTerrainImported: Boolean(world?.terrain),
          clientTerrainArchive: Boolean(clientTerrain),
          clientTerrainAligned: (
            clientTerrain?.worldAlignment?.playableZoneId === zoneId
          ),
          clientBaseMapInPackage: CLIENT_BASE_MAP_PACKAGE_IDS.has(zoneId),
          clientBaseMapImported: Boolean(
            clientMap?.basePng || clientMap?.baseMapLayers?.length,
          ),
          clientTobDecoded: Boolean(clientMap?.tob),
          clientTobRecords: clientMap?.tob?.recordCount ?? 0,
          originalPortalRows: portalCount,
          importedSpawnGroups,
        },
      };
    })
    .sort((left, right) => Number(left.id) - Number(right.id));
}

function summarizeZoneArchive(archive) {
  const countStatus = (status) => archive.filter((entry) => entry.status === status).length;
  const coverage = (predicate) => archive.filter((entry) => (
    predicate(entry.resourceCoverage)
  )).length;
  return {
    counts: {
      total: archive.length,
      playable: countStatus('playable'),
      legacySplitMerged: countStatus('legacy-split-merged'),
      serverOnlyMarket: countStatus('server-only-market'),
      clientNameOnly: countStatus('client-name-only'),
    },
    resources: {
      clientZoneMetadata: coverage((entry) => entry.clientZoneMetadata),
      serverZoneData: coverage((entry) => entry.serverZoneData),
      serverTerrainImported: coverage((entry) => entry.serverTerrainImported),
      clientTerrainArchive: coverage((entry) => entry.clientTerrainArchive),
      clientTerrainAligned: coverage((entry) => entry.clientTerrainAligned),
      clientBaseMapInPackage: coverage((entry) => entry.clientBaseMapInPackage),
      clientBaseMapImported: coverage((entry) => entry.clientBaseMapImported),
      clientTobDecoded: coverage((entry) => entry.clientTobDecoded),
      clientTobRecords: archive.reduce(
        (sum, entry) => sum + entry.resourceCoverage.clientTobRecords,
        0,
      ),
      originalPortalRows: archive.reduce(
        (sum, entry) => sum + entry.resourceCoverage.originalPortalRows,
        0,
      ),
      zonesWithOriginalPortals: coverage((entry) => entry.originalPortalRows > 0),
      importedSpawnGroups: archive.reduce(
        (sum, entry) => sum + entry.resourceCoverage.importedSpawnGroups,
        0,
      ),
      zonesWithImportedSpawnGroups: coverage((entry) => entry.importedSpawnGroups > 0),
    },
  };
}

const zoneArchive = buildZoneArchive();
const zoneArchiveSummary = summarizeZoneArchive(zoneArchive);

function buildMobSearchEntry(mob) {
  const usage = mobSpawnUsage.get(mob.id) ?? {
    spawnGroups: 0,
    materializedGroups: 0,
  };
  return {
    id: mob.id,
    name: mob.name,
    level: mob.level,
    type: mob.type,
    race: mob.race,
    class: mob.class,
    gender: mob.gender,
    positionType: mob.positionType,
    baseHp: mob.resources?.hp ?? null,
    handDamage: mob.handDamage,
    model: mob.model,
    dropCount: mob.drops?.length ?? 0,
    spawnGroups: usage.spawnGroups,
    materializedGroups: usage.materializedGroups,
  };
}

const mobSearchEntries = GAYAX_MOB_DEFINITIONS
  .map(buildMobSearchEntry)
  .sort((left, right) => left.id - right.id);

function buildSkillEntry(skill) {
  return {
    id: skill.id,
    name: skill.name,
    nameId: skill.nameId,
    iconId: skill.iconId,
    classMask: skill.classMask,
    classLabels: skill.classLabels,
    classes: skill.classes,
    runtime: getSkillRuntimeState(skill),
  };
}

const skillSearchEntries = GAYAX_SKILL_DEFINITIONS
  .map(buildSkillEntry)
  .sort((left, right) => left.id - right.id);
const skillClassNames = (GAYAX_CONTENT.enums.skill?.class ?? [])
  .filter((className) => className !== 'all');
let cachedReferenceOverview = null;

function buildItemSummary(item) {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    compatibleLevel: item.compatibleLevel,
    equipmentSlotMask: item.equipmentSlotMask,
    equipmentSlots: getItemEquipmentSlots(item),
    weaponType: item.weaponType,
    attackType: item.attackType,
    weaponDamage: item.weaponDamage,
    armorAc: item.armorAc,
    cost: item.cost,
    weight: item.weight,
    model: item.model,
    icon: item.icon,
  };
}

const itemSearchEntries = GAYAX_ITEM_DEFINITIONS
  .map(buildItemSummary)
  .sort((left, right) => left.id - right.id);

function searchEntries(entries, query, { limit, offset, matches }) {
  const needle = String(query ?? '').trim().toLowerCase();
  const matched = needle
    ? entries.filter((entry) => matches(entry, needle))
    : entries;
  return {
    total: matched.length,
    limit,
    offset,
    items: matched.slice(offset, offset + limit),
  };
}

export function searchMobs({
  query = '',
  limit = 20,
  offset = 0,
} = {}) {
  return searchEntries(mobSearchEntries, query, {
    limit,
    offset,
    matches: (mob, needle) => (
      String(mob.name ?? '').toLowerCase().includes(needle)
      || String(mob.id).includes(needle)
      || String(mob.type ?? '').toLowerCase().includes(needle)
      || String(mob.race ?? '').toLowerCase().includes(needle)
    ),
  });
}

export function searchSkills({
  query = '',
  limit = 20,
  offset = 0,
} = {}) {
  return searchEntries(skillSearchEntries, query, {
    limit,
    offset,
    matches: (skill, needle) => (
      String(skill.name ?? '').toLowerCase().includes(needle)
      || String(skill.id).includes(needle)
      || String(skill.nameId).includes(needle)
    ),
  });
}

export function searchEquipment({
  query = '',
  category = '',
  limit = 20,
  offset = 0,
} = {}) {
  const normalizedCategory = String(category ?? '').trim().toLowerCase();
  const matchingItems = normalizedCategory
    ? itemSearchEntries.filter((item) => item.category === normalizedCategory)
    : itemSearchEntries;
  return searchEntries(matchingItems, query, {
    limit,
    offset,
    matches: (item, needle) => (
      String(item.name ?? '').toLowerCase().includes(needle)
      || String(item.id).includes(needle)
      || String(item.category ?? '').toLowerCase().includes(needle)
      || String(item.weaponType ?? '').toLowerCase().includes(needle)
    ),
  });
}

export function referenceOverview() {
  if (cachedReferenceOverview) {
    return cachedReferenceOverview;
  }
  const characterInitialization = getCharacterInitSummary();
  const skillClassSummary = Object.fromEntries(
    skillClassNames.map((className) => {
      const offeredSkills = GAYAX_SKILL_DEFINITIONS.filter(
        (skill) => skill.classes[className]?.maxSkillLevel > 0,
      );
      return [
        className,
        {
          offered: offeredSkills.length,
          minLearnLevelRange: [
            Math.min(
              ...offeredSkills.map(
                (skill) => skill.classes[className].minLearnLevel,
              ),
            ),
            Math.max(
              ...offeredSkills.map(
                (skill) => skill.classes[className].minLearnLevel,
              ),
            ),
          ],
          maxSkillLevel: Math.max(
            ...offeredSkills.map(
              (skill) => skill.classes[className].maxSkillLevel,
            ),
          ),
        },
      ];
    }),
  );
  const categoryCounts = countBy(GAYAX_ITEM_DEFINITIONS.map((item) => item.category));
  const slotMaskCounts = Object.fromEntries(
    GAYAX_CONTENT.enums.item.slot.map((slot, index) => [
      slot,
      GAYAX_ITEM_DEFINITIONS.filter(
        (item) => ((BigInt(item.equipmentSlotMask ?? 0) >> BigInt(index)) & 1n) === 1n,
      ).length,
    ]),
  );
  const equipableItems = GAYAX_ITEM_DEFINITIONS.filter(
    (item) => BigInt(item.equipmentSlotMask ?? 0) > 0n,
  );

  cachedReferenceOverview = {
    summary: {
      maps: {
        zones: GAYAX_ZONES.length,
        playableZones: GAYAX_PLAYABLE_ZONE_IDS.length,
        zoneArchiveCounts: { ...zoneArchiveSummary.counts },
        zoneArchiveResources: { ...zoneArchiveSummary.resources },
        withServerTerrain: maps.filter((map) => map.terrain !== null).length,
        withClientTerrain: maps.filter((map) => map.clientTerrain !== null).length,
        withClientBaseMap: maps.filter((map) => (
          map.clientMap?.basePng != null
          || map.clientMap?.baseMapLayers?.length > 0
        )).length,
        clientBaseMapLayerCount: maps.reduce(
          (sum, map) => sum + (map.clientMap?.baseMapLayers?.length ?? 0),
          0,
        ),
        withClientTob: maps.filter((map) => map.clientMap?.tob != null).length,
        clientTobRecords: maps.reduce(
          (sum, map) => sum + (map.clientMap?.tob?.recordCount ?? 0),
          0,
        ),
        portalCountInPlayableZones: maps.reduce((sum, map) => sum + map.originalPortalCount, 0),
        travelNetworkNodes: travelOverview.stats.nodes,
        travelNetworkEdges: travelOverview.stats.edges,
        directionGateCount: maps.reduce((sum, map) => sum + map.directionGateCount, 0),
        travelAnchorNodes: maps.filter((map) => map.travelNode?.portalId).length,
        zoningPointEdges: travelOverview.stats.zoningPointEdges,
        combinedZoneMappingEdges: travelOverview.stats.combinedZoneMappingEdges,
        serverEvidenceEdges: travelOverview.stats.serverEvidenceEdges,
        webDerivedEdges: travelOverview.stats.webDerivedEdges,
        ticketRequiredEdges: travelOverview.stats.ticketRequiredEdges,
        ticketRequiredDirections: travelOverview.stats.ticketRequiredDirections,
        starterVillages: travelOverview.stats.starterVillages,
        patrolNodes: patrolArchiveSummary.counts.rows,
        patrolPaths: patrolArchiveSummary.counts.paths,
        patrolReferencedSpawnGroups: patrolArchiveSummary.references.spawnGroupReferences,
        patrolMatchedPathKeys: patrolArchiveSummary.references.matchedPathKeys,
        patrolUnmatchedPathKeys: patrolArchiveSummary.references.unmatchedPathKeys.length,
        spawnableNpcGroups: maps.reduce((sum, map) => sum + map.spawnableGroups, 0),
        weightedNpcGroups: maps.reduce((sum, map) => sum + map.weightedNpcGroups, 0),
        linkMobGroups: maps.reduce((sum, map) => sum + map.linkMobGroups, 0),
        linkMobEntities: maps.reduce((sum, map) => sum + map.linkMobEntities, 0),
        materializedMobs: maps.reduce((sum, map) => sum + map.materializedMobs, 0),
        materializedNpcRoleEntities: maps.reduce(
          (sum, map) => sum + map.materializedNpcRoleEntities,
          0,
        ),
        materializedPlainSpawnEntities: maps.reduce(
          (sum, map) => sum + map.materializedPlainSpawnEntities,
          0,
        ),
      },
      monsters: {
        definitions: GAYAX_MOB_DEFINITIONS.length,
        names: GAYAX_CONTENT.mobs.length,
        localizedNames: GAYAX_MOB_DEFINITIONS.filter((mob) => mob.localizedName).length,
        npcSayDefinitions: GAYAX_NPC_SAY_DEFINITIONS.length,
        spawnGroups: GAYAX_SPAWN_GROUPS.length,
        npcLinks: GAYAX_SPAWN_GROUPS.reduce((sum, group) => sum + group.mobs.length, 0),
        patrolNodes: patrolArchiveSummary.counts.rows,
        patrolPaths: patrolArchiveSummary.counts.paths,
        patrolReferencedSpawnGroups: patrolArchiveSummary.references.spawnGroupReferences,
        patrolMatchedPathKeys: patrolArchiveSummary.references.matchedPathKeys,
        patrolUnmatchedPathKeys: patrolArchiveSummary.references.unmatchedPathKeys.length,
        spawnableNpcGroups: maps.reduce((sum, map) => sum + map.spawnableGroups, 0),
        weightedNpcGroups: maps.reduce((sum, map) => sum + map.weightedNpcGroups, 0),
        linkMobGroups: maps.reduce((sum, map) => sum + map.linkMobGroups, 0),
        linkMobMembers: maps.reduce((sum, map) => sum + map.linkMobEntities, 0),
        materializedEntities: maps.reduce(
          (sum, map) => sum + map.materializedMobs,
          0,
        ),
        materializedWithNpcRoles: maps.reduce(
          (sum, map) => sum + map.materializedNpcRoleEntities,
          0,
        ),
        materializedWithoutNpcRoles: maps.reduce(
          (sum, map) => sum + map.materializedPlainSpawnEntities,
          0,
        ),
        types: countBy(GAYAX_MOB_DEFINITIONS.map((mob) => mob.type)),
        positionTypes: countBy(GAYAX_MOB_DEFINITIONS.map((mob) => mob.positionType)),
        raceValues: GAYAX_CONTENT.enums.mob.race.length,
        classValues: GAYAX_CONTENT.enums.mob.class.length,
      },
      characters: {
        skillClassColumns: skillClassNames,
        skillClassSummary,
        mobClassValues: GAYAX_CONTENT.enums.mob.class,
        mobRaceValues: GAYAX_CONTENT.enums.mob.race,
        itemRaceValues: GAYAX_CONTENT.enums.item.race,
        raceCatalog: GAYAX_CHARACTER_REFERENCE.races,
        classCatalog: GAYAX_CHARACTER_REFERENCE.classes,
        genderNames: GAYAX_CHARACTER_REFERENCE.genderNames,
        sourceDescriptionOrder: GAYAX_CHARACTER_REFERENCE.sourceDescriptionOrder,
        characterCreationDataStatus: 'imported',
        characterInitialization: characterInitialization.counts,
      },
      skills: {
        nameEntries: GAYAX_CONTENT.skills.length,
        definitions: GAYAX_SKILL_DEFINITIONS.length,
        classMaskValues: GAYAX_CONTENT.enums.skill.class,
        classColumns: skillClassNames,
      },
      equipment: {
        definitions: GAYAX_ITEM_DEFINITIONS.length,
        names: GAYAX_CONTENT.items.length,
        equipable: equipableItems.length,
        categories: categoryCounts,
        slots: slotMaskCounts,
        compatibleLevelRange: [
          Math.min(...equipableItems.map((item) => item.compatibleLevel)),
          Math.max(...equipableItems.map((item) => item.compatibleLevel)),
        ],
      },
      progression: {
        levelTableRows: Object.fromEntries(
          Object.entries(GAYAX_LEVEL_TABLES).map(([name, rows]) => [name, rows.length]),
        ),
        growthTableRows: Object.fromEntries(
          Object.entries(GAYAX_GROWTH_TABLES).map(([name, rows]) => [name, rows.length]),
        ),
        legacyProgressionTableRows: Object.fromEntries(
          Object.entries(GAYAX_LEGACY_PROGRESSION_TABLES).map(
            ([name, rows]) => [name, rows.length],
          ),
        ),
        audit: auditProgressionData(),
      },
      npcEconomy: {
        npcSayDefinitions: npcArchive.summary.npcSayDefinitions,
        npcSaySourceEntries: npcArchive.summary.npcSaySourceEntries,
        npcSayReferencedPositiveSlots: npcArchive.summary.npcSayReferencedPositiveSlots,
        npcSayResolvedPositiveSlots: npcArchive.summary.npcSayResolvedPositiveSlots,
        goodsRows: npcArchive.summary.goodsRows,
        merchantIds: npcArchive.summary.merchantIds,
        merchant21Rows: npcArchive.summary.merchant21Rows,
        roleEntities: npcArchive.summary.roleEntities,
        multiRoleEntities: npcArchive.summary.multiRoleEntities,
        merchantRoleEntities: npcArchive.summary.merchantRoleEntities,
        questerEntities: npcArchive.summary.questerEntities,
        merchant21Entities: npcArchive.summary.merchant21Entities,
        questProviderIdOneCount: npcArchive.summary.questProviderIdOneCount,
        temporaryQuestCount: npcArchive.summary.temporaryQuestCount,
      },
    },
    maps,
    zoneArchive,
    zoneArchiveSummary,
    zoneAuthority: clone(zoneAuthority),
    canonicalVisual499: clone(zoneAuthority.visual499),
    portalsAndCreateLocations: clone(zoneAuthority.portalsAndCreateLocations),
    anomalies: clone(anomalyAuthority),
    travel: travelOverview,
    patrol: patrolArchiveSummary,
    npcArchive,
    progression: {
      levelTables: {
        hp: tableSummary(GAYAX_LEVEL_TABLES.hp, [0, 9, 49, 99, 199]),
        mp: tableSummary(GAYAX_LEVEL_TABLES.mp, [0, 9, 49, 99, 199]),
        sp: tableSummary(GAYAX_LEVEL_TABLES.sp, [0, 9, 49, 99, 199]),
        expGuideline: tableSummary(
          GAYAX_LEVEL_TABLES.expGuideline,
          [0, 9, 49, 99, 199],
        ),
      },
      growthTables: {
        hpRegen: tableSummary(GAYAX_GROWTH_TABLES.hpRegen ?? [], [0, 99, 199]),
        mpRegen: tableSummary(GAYAX_GROWTH_TABLES.mpRegen ?? [], [0, 99, 199]),
        spRegen: tableSummary(GAYAX_GROWTH_TABLES.spRegen ?? [], [0, 99, 199]),
        warExp: tableSummary(GAYAX_GROWTH_TABLES.warExp ?? [], [0, 99, 199]),
        skillExp: tableSummary(
          GAYAX_GROWTH_TABLES.skillExp ?? [],
          [0, 9, 29, 99, 999],
        ),
        skillPoint: tableSummary(GAYAX_GROWTH_TABLES.skillPoint ?? [], [0, 9, 29]),
      },
      legacyTables: {
        levelDef: tableSummary(
          GAYAX_LEGACY_PROGRESSION_TABLES.levelDef ?? [],
          [0, 9, 49, 98, 99],
        ),
        warlevelDef: tableSummary(
          GAYAX_LEGACY_PROGRESSION_TABLES.warlevelDef ?? [],
          [0, 1, 99, 199, 200],
        ),
        skillDef: tableSummary(
          GAYAX_LEGACY_PROGRESSION_TABLES.skillDef ?? [],
          [0, 1, 699, 1000],
        ),
      },
      audit: auditProgressionData(),
    },
  };
  return cachedReferenceOverview;
}
