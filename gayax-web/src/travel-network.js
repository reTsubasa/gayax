import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  GAYAX_CONTENT,
  GAYAX_PLAYABLE_ZONE_IDS,
  getPortal,
  getZone,
} from './game-data.js';
import { config } from './config.js';
import {
  buildZoneIdentity,
  getTravelZoneAuthority,
} from './map-zone-authority.js';
import { getZone299TravelAuthority } from './zone299-travel-authority.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const characterInitPath = path.join(projectRoot, 'imports', 'gayax-character-init.json');
const characterInit = JSON.parse(fs.readFileSync(characterInitPath, 'utf8'));
const zoningPointsPath = path.join(projectRoot, 'imports', 'gayax-zoning-points.json');
const zoningPointArchive = JSON.parse(fs.readFileSync(zoningPointsPath, 'utf8'));
const ticketConditionByDirectionId = new Map(
  (zoningPointArchive.graph?.ticketConditions?.directions ?? []).map(
    (condition) => [condition.edgeId, condition],
  ),
);

export const TRAVEL_RULES_SOURCE = 'web-replica-temporary';
export const ZONING_POINT_EDGE_SOURCE = 'server-zoning-point';
export const COMBINED_ZONE_EDGE_SOURCE = 'server-combined-zone-split-mapping';
export const TICKET_RUNTIME_POLICY =
  'server-zoning-point-enforce-and-consume-ticket-v1';
export const TICKET_RUNTIME_SOURCE =
  'server-do_spawn_enter_newzone+perform_localspawn+web-handoff-adaptation';
export const RUNTIME_TICKET_WAIVERS = Object.freeze([
  Object.freeze({
    directionId: '199->599',
    policy: 'red-desert-entry-waived-v1',
    sourceRequired: true,
    sourceNeedItemId: 2031,
    sourceNeedItemType: 2,
  }),
]);
export const TICKET_DEFECT_POLICY = Object.freeze({
  SERVER_COMPAT: 'server-compat',
  REPAIRED: 'repaired',
});
export const DEFAULT_TICKET_DEFECT_POLICY =
  TICKET_DEFECT_POLICY.SERVER_COMPAT;
export const ITEM_SCAN_CAPACITY = 131;
export const TICKET_UINT16_UNDERFLOW = 0xffff;
export const TRAVEL_SAFEPOINT = Object.freeze({
  zThreshold: -500,
  invalidZoneFallback: 101,
  whitelist: Object.freeze([121, 122, 131, 221, 222, 321, 322]),
});
export const COMBINED_ZONE_EXIT_BAND = config.characterRadius;
export const COMBINED_ZONE_EXIT_BAND_SOURCE =
  'web-adaptation-character-radius';
export const TRAVEL_EVIDENCE_SOURCE =
  'gayax-content+legacy-create-location+legacy-guide-chm+server-zoning-point+combined-zone-split-mapping';

const ZONE_499_SAFEPOINT_COORDINATES = Object.freeze({
  nation2: Object.freeze({
    xBits: '0x43940000',
    yBits: '0x46f74600',
    zBits: '0xc31c0000',
    x: 296,
    y: 31651,
    z: -156,
  }),
  nation3: Object.freeze({
    xBits: '0x464cf000',
    yBits: '0x464fbe00',
    zBits: '0x00000000',
    x: 13116,
    y: 13295.5,
    z: 0,
  }),
  other: Object.freeze({
    xBits: '0x46c10800',
    yBits: '0x46aa0100',
    zBits: '0x439c4000',
    x: 24708,
    y: 21760.5,
    z: 312.5,
  }),
});

const STARTER_SPECS = Object.freeze([
  Object.freeze({
    createLocationId: 1,
    legacyZoneId: '101',
    nationId: 'gerania',
    realmId: 1,
    realmKey: 'gerenia',
    portalId: 10101,
    role: 'starter-village',
    villageName: '图本萨',
    confidence: 'documented',
    confidenceNote: 'CreateLocID 1 与旧 Zone 101 Portal 10101 对齐；资料页明示为北海之国新手村。',
    guideEvidence: {
      kind: 'legacy-guide',
      source: '辉煌参考资料.chm',
      sha256: '3B0622C747B09DF5384DCEA19EC32B634C48FA9EEEA68EB012C5B286C28E6F1C',
      path: 'map/beihai.html',
      detail: '地图页标题“图本萨(新手村)”明示其为北海之国新手村。',
    },
  }),
  Object.freeze({
    createLocationId: 3,
    legacyZoneId: '201',
    nationId: 'esfargo',
    realmId: 2,
    realmKey: 'esfago',
    portalId: 20101,
    role: 'starter-village',
    villageName: '维奥瓦',
    confidence: 'documented',
    confidenceNote: 'CreateLocID 3 与旧 Zone 201 Portal 20101 对齐；旧官方参考资料明示“辽野新手村维奥瓦”。',
    guideEvidence: {
      kind: 'legacy-guide',
      source: '辉煌参考资料.chm',
      sha256: '3B0622C747B09DF5384DCEA19EC32B634C48FA9EEEA68EB012C5B286C28E6F1C',
      path: 'other/equip.html',
      detail: '旧官方装备资料两次出现“辽野新手村维奥瓦附近的……”，明示其为辽野之国新手村。',
    },
  }),
  Object.freeze({
    createLocationId: 5,
    legacyZoneId: '301',
    nationId: 'elrunie',
    realmId: 3,
    realmKey: 'elrunia',
    portalId: 30101,
    role: 'starter-village',
    villageName: '兰蒂',
    confidence: 'documented',
    confidenceNote: 'CreateLocID 5 与旧 Zone 301 Portal 30101 对齐；资料页明示为日出之国新手村。',
    guideEvidence: {
      kind: 'legacy-guide',
      source: '辉煌参考资料.chm',
      sha256: '3B0622C747B09DF5384DCEA19EC32B634C48FA9EEEA68EB012C5B286C28E6F1C',
      path: 'map/richu.html',
      detail: '地图页标题“兰蒂(新手村)”明示其为日出之国新手村。',
    },
  }),
]);

const NATION_SPECS = Object.freeze({
  gerania: Object.freeze({
    id: 'gerania',
    name: '北海之国',
    fieldZoneId: '199',
    capitalZoneId: '120',
  }),
  esfargo: Object.freeze({
    id: 'esfargo',
    name: '辽野之国',
    fieldZoneId: '299',
    capitalZoneId: '220',
  }),
  elrunie: Object.freeze({
    id: 'elrunie',
    name: '日出之国',
    fieldZoneId: '399',
    capitalZoneId: '320',
  }),
});

const NODE_ROLE_SPECS = Object.freeze({
  '120': { countryId: 'gerania', role: 'capital', tags: ['capital', 'city', 'transition-anchor'] },
  '121': { countryId: 'gerania', role: 'dungeon', tags: ['dungeon', 'temple'] },
  '122': {
    countryId: 'gerania',
    role: 'dungeon',
    tags: ['dungeon', 'altar'],
    guideEvidence: {
      kind: 'legacy-guide-country',
      source: '辉煌参考资料.chm',
      sha256: '3B0622C747B09DF5384DCEA19EC32B634C48FA9EEEA68EB012C5B286C28E6F1C',
      path: 'map/beihai.html',
      detail: '地图页标题“北海大地祭坛”；服务端 ZoneData MOTD 为“대지의 제단”（大地祭坛）。',
    },
  },
  '131': { countryId: 'gerania', role: 'dungeon', tags: ['dungeon', 'temple'] },
  '199': { countryId: 'gerania', role: 'field', tags: ['field', 'starter-host'] },
  '220': { countryId: 'esfargo', role: 'capital', tags: ['capital', 'city', 'transition-anchor'] },
  '221': { countryId: 'esfargo', role: 'dungeon', tags: ['dungeon', 'hall'] },
  '222': {
    countryId: 'esfargo',
    role: 'dungeon',
    tags: ['dungeon', 'altar'],
    guideEvidence: {
      kind: 'legacy-guide-country',
      source: '辉煌参考资料.chm',
      sha256: '3B0622C747B09DF5384DCEA19EC32B634C48FA9EEEA68EB012C5B286C28E6F1C',
      path: 'map/liaoye.html',
      detail: '地图页标题“辽野风之祭坛”。',
    },
  },
  '299': { countryId: 'esfargo', role: 'field', tags: ['field', 'starter-host'] },
  '320': { countryId: 'elrunie', role: 'capital', tags: ['capital', 'city', 'transition-anchor'] },
  '321': { countryId: 'elrunie', role: 'dungeon', tags: ['dungeon', 'water-dome'] },
  '322': {
    countryId: 'elrunie',
    role: 'dungeon',
    tags: ['dungeon', 'altar'],
    guideEvidence: {
      kind: 'legacy-guide-country',
      source: '辉煌参考资料.chm',
      sha256: '3B0622C747B09DF5384DCEA19EC32B634C48FA9EEEA68EB012C5B286C28E6F1C',
      path: 'map/richu.html',
      detail: '地图页标题“日出水系祭坛”；服务端 ZoneData MOTD 为“호수의 제단”（湖水祭坛）。',
    },
  },
  '399': { countryId: 'elrunie', role: 'field', tags: ['field', 'starter-host'] },
  '410': { countryId: null, role: 'hub', tags: ['free-city', 'hub', 'pk-zone'] },
  '499': { countryId: null, role: 'border', tags: ['border', 'gateway', 'pk-zone'] },
  '520': { countryId: null, role: 'lair', tags: ['island', 'lair', 'dungeon', 'pk-zone'] },
  '599': { countryId: null, role: 'island', tags: ['island', 'epic-zone'] },
});

const EDGE_LAYOUT_SPECS = Object.freeze({
  '120-199': Object.freeze({ from: '199', to: '120', kind: 'gateway' }),
  '121-199': Object.freeze({ from: '199', to: '121', kind: 'dungeon' }),
  '122-199': Object.freeze({ from: '199', to: '122', kind: 'dungeon' }),
  '121-131': Object.freeze({ from: '121', to: '131', kind: 'dungeon' }),
  '199-299': Object.freeze({ from: '199', to: '299', kind: 'gateway' }),
  '199-499': Object.freeze({ from: '199', to: '499', kind: 'gateway' }),
  '199-599': Object.freeze({ from: '199', to: '599', kind: 'island' }),
  '220-299': Object.freeze({ from: '299', to: '220', kind: 'gateway' }),
  '221-299': Object.freeze({ from: '299', to: '221', kind: 'dungeon' }),
  '222-299': Object.freeze({ from: '299', to: '222', kind: 'dungeon' }),
  '299-399': Object.freeze({ from: '299', to: '399', kind: 'gateway' }),
  '299-499': Object.freeze({ from: '299', to: '499', kind: 'gateway' }),
  '320-399': Object.freeze({ from: '399', to: '320', kind: 'gateway' }),
  '321-399': Object.freeze({ from: '399', to: '321', kind: 'dungeon' }),
  '322-399': Object.freeze({ from: '399', to: '322', kind: 'dungeon' }),
  '399-499': Object.freeze({ from: '399', to: '499', kind: 'gateway' }),
  '520-599': Object.freeze({ from: '599', to: '520', kind: 'dungeon' }),
});

const COMBINED_ZONE_MAPPING_SPEC = Object.freeze({
  pairKey: '410-499',
  from: '499',
  to: '410',
  kind: 'hub',
  legacySplitZpids: Object.freeze([61, 62, 81, 82, 85, 86]),
});

function clone(value) {
  return structuredClone(value);
}

function normalizeZoneId(value) {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return String(value);
  }
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return /^[1-9]\d*$/.test(trimmed) ? trimmed : null;
}

function normalizeTicketDefectPolicy(value) {
  if (value === undefined || value === null) {
    return DEFAULT_TICKET_DEFECT_POLICY;
  }
  if (!Object.values(TICKET_DEFECT_POLICY).includes(value)) {
    throw new TypeError(`未知的票券缺陷策略：${value}`);
  }
  return value;
}

function hasUsableInventorySlot(row, inventorySlots) {
  return Boolean(
    row
      && !row.equipped_slot
      && Number.isSafeInteger(row.slot)
      && row.slot >= 0
      && row.slot < inventorySlots,
  );
}

export function evaluateTravelTicket({
  ticket = null,
  inventory = [],
  inventorySlots = config.inventorySlots,
  defectPolicy = DEFAULT_TICKET_DEFECT_POLICY,
  legacySkipOneBasedIndex = null,
} = {}) {
  const policy = normalizeTicketDefectPolicy(defectPolicy);
  const rows = Array.isArray(inventory)
    ? inventory.slice(0, ITEM_SCAN_CAPACITY)
    : [];
  const skippedMatches = [];
  const defectApplied = {
    legacySkipOneBasedIndex: null,
    zeroQuantityUnderflow: false,
  };
  const result = {
    ok: false,
    code: null,
    message: null,
    consumes: false,
    inventoryMutated: false,
    inventoryItemId: null,
    mutation: null,
    skippedMatches,
    defectApplied,
    defectPolicy: policy,
    scanCapacity: ITEM_SCAN_CAPACITY,
    source: 'server-do_spawn_enter_newzone',
  };

  if (!ticket?.required || Number(ticket.needItemId) === 0) {
    return {
      ...result,
      ok: true,
      code: 'TRAVEL_TICKET_NOT_REQUIRED',
      message: '该传送方向不要求票券',
    };
  }

  const needItemId = Number(ticket.needItemId);
  if (!Number.isSafeInteger(needItemId) || needItemId <= 0) {
    return {
      ...result,
      code: 'TRAVEL_TICKET_INVALID_CONFIGURATION',
      message: '传送票券配置无效',
    };
  }

  const requestedSkip = Number(legacySkipOneBasedIndex);
  const skipOneBasedIndex = policy === TICKET_DEFECT_POLICY.SERVER_COMPAT
    && Number.isSafeInteger(requestedSkip)
    && requestedSkip > 0
    ? requestedSkip
    : null;

  let selectedIndex = -1;
  let selected = null;
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const itemKey = row?.item_key ?? row?.itemKey;
    if (String(itemKey ?? '') !== String(needItemId)) continue;
    const oneBasedIndex = index + 1;
    if (skipOneBasedIndex !== null && oneBasedIndex === skipOneBasedIndex) {
      skippedMatches.push(oneBasedIndex);
      defectApplied.legacySkipOneBasedIndex = skipOneBasedIndex;
      continue;
    }
    selectedIndex = index;
    selected = row;
    break;
  }

  if (!selected) {
    return {
      ...result,
      code: 'TRAVEL_TICKET_MISSING',
      message: `缺少传送票券 ${needItemId}`,
    };
  }

  const normalizedSlots = Number.isSafeInteger(inventorySlots)
    ? inventorySlots
    : config.inventorySlots;
  if (!hasUsableInventorySlot(selected, normalizedSlots)) {
    return {
      ...result,
      inventoryItemId: selected.id ?? null,
      code: 'TRAVEL_TICKET_SLOT_MISSING',
      message: '票券未映射到可用的背包槽位',
    };
  }

  if (Number(ticket.needItemType) !== 2) {
    return {
      ...result,
      ok: true,
      code: 'TRAVEL_TICKET_CHECKED_ONLY',
      message: '票券已校验，但该物品类型不会消耗',
      inventoryItemId: selected.id ?? null,
    };
  }

  const quantity = Number(selected.quantity);
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 0xffff) {
    return {
      ...result,
      inventoryItemId: selected.id ?? null,
      code: 'TRAVEL_TICKET_INVALID_QUANTITY',
      message: '票券数量无效',
    };
  }

  if (quantity === 0) {
    if (policy !== TICKET_DEFECT_POLICY.SERVER_COMPAT) {
      return {
        ...result,
        inventoryItemId: selected.id ?? null,
        code: 'TRAVEL_TICKET_INVALID_QUANTITY',
        message: '票券数量不能为 0',
      };
    }
    defectApplied.zeroQuantityUnderflow = true;
    return {
      ...result,
      ok: true,
      code: 'OK',
      message: '按原版兼容缺陷将 0 数量下溢为 65535',
      consumes: true,
      inventoryMutated: true,
      inventoryItemId: selected.id ?? null,
      mutation: {
        kind: 'underflow-quantity',
        inventoryItemId: selected.id ?? null,
        rowIndex: selectedIndex,
        previousQuantity: 0,
        resultingQuantity: TICKET_UINT16_UNDERFLOW,
        clearsSlotMapping: false,
      },
    };
  }

  if (quantity === 1) {
    return {
      ...result,
      ok: true,
      code: 'OK',
      message: '票券校验通过并消耗 1 张',
      consumes: true,
      inventoryMutated: true,
      inventoryItemId: selected.id ?? null,
      mutation: {
        kind: 'remove-record',
        inventoryItemId: selected.id ?? null,
        rowIndex: selectedIndex,
        previousQuantity: 1,
        resultingQuantity: 0,
        clearsSlotMapping: true,
      },
    };
  }

  return {
    ...result,
    ok: true,
    code: 'OK',
    message: '票券校验通过并消耗 1 张',
    consumes: true,
    inventoryMutated: true,
    inventoryItemId: selected.id ?? null,
    mutation: {
      kind: 'decrement-quantity',
      inventoryItemId: selected.id ?? null,
      rowIndex: selectedIndex,
      previousQuantity: quantity,
      resultingQuantity: quantity - 1,
      clearsSlotMapping: false,
    },
  };
}

export function resolveTravelSafepoint({
  currentZoneId,
  destinationZoneId = null,
  z,
  handoffSucceeded = false,
  validationFailed = false,
} = {}) {
  const current = normalizeZoneId(currentZoneId);
  const destination = normalizeZoneId(destinationZoneId);
  const numericZ = z === null || z === undefined || z === ''
    ? Number.NaN
    : Number(z);
  const sameDestination = Boolean(
    current && destination && current === destination,
  );
  const trigger = sameDestination
    ? 'destination-current'
    : validationFailed
      ? 'validation-failure'
      : null;
  const currentNumber = current ? Number(current) : Number.NaN;
  const eligible = Boolean(
    !handoffSucceeded
      && trigger
      && Number.isFinite(numericZ)
      && numericZ <= TRAVEL_SAFEPOINT.zThreshold
      && TRAVEL_SAFEPOINT.whitelist.includes(currentNumber),
  );
  return {
    eligible,
    reason: eligible ? 'safepoint' : null,
    trigger,
    targetZoneId: eligible ? current : null,
    zThreshold: TRAVEL_SAFEPOINT.zThreshold,
    z: Number.isFinite(numericZ) ? numericZ : null,
    invalidZoneFallback: TRAVEL_SAFEPOINT.invalidZoneFallback,
    source: 'server-safepoint-whitelist-z503',
  };
}

export function getZone499SafepointCoordinates(nationCode) {
  const normalized = Number(nationCode);
  const coordinates = normalized === 2
    ? ZONE_499_SAFEPOINT_COORDINATES.nation2
    : normalized === 3
      ? ZONE_499_SAFEPOINT_COORDINATES.nation3
      : ZONE_499_SAFEPOINT_COORDINATES.other;
  return { ...coordinates };
}

function boundsContains(outer, inner) {
  return outer.minX <= inner.minX
    && outer.minY <= inner.minY
    && outer.maxX >= inner.maxX
    && outer.maxY >= inner.maxY;
}

function localCoordinateInBounds(zone, x, y) {
  const bounds = zone.server.bounds;
  return Number.isFinite(x)
    && Number.isFinite(y)
    && x >= 0
    && y >= 0
    && x <= bounds.width
    && y <= bounds.height;
}

export function projectLegacyWorldCoordinate(modernZone, worldX, worldY) {
  const origin = modernZone.server.origin;
  return {
    x: origin.localX + (worldX - origin.x),
    y: origin.localY + (worldY - origin.y),
  };
}

function createStarterVillage(spec) {
  const nation = NATION_SPECS[spec.nationId];
  const zoneId = nation.fieldZoneId;
  const zone = getZone(zoneId);
  const legacyZone = getZone(spec.legacyZoneId);
  const createLocation = characterInit.characterDefaults.createLocations.find(
    (location) => location.id === spec.createLocationId,
  );
  const portal = getPortal(spec.portalId);
  if (!zone?.server || !legacyZone?.server || !createLocation || !portal) {
    throw new Error(`新手村 ${spec.villageName} 对齐数据缺失`);
  }
  if (createLocation.zoneId !== Number(spec.legacyZoneId)) {
    throw new Error(`CreateLocID ${spec.createLocationId} 与旧 Zone 不一致`);
  }
  if (portal.zoneId !== Number(spec.legacyZoneId)) {
    throw new Error(`Portal ${spec.portalId} 与旧 Zone 不一致`);
  }
  if (!boundsContains(zone.server.bounds, legacyZone.server.bounds)) {
    throw new Error(`旧 Zone ${spec.legacyZoneId} 未被现代可玩 Zone ${zoneId} 完整包含`);
  }

  const spawn = projectLegacyWorldCoordinate(
    zone,
    createLocation.x,
    createLocation.y,
  );
  const projectedPortal = projectLegacyWorldCoordinate(zone, portal.x, portal.y);
  const portalCoordinates = {
    ...projectedPortal,
    z: portal.z,
  };
  if (
    !localCoordinateInBounds(zone, spawn.x, spawn.y)
    || !localCoordinateInBounds(zone, portalCoordinates.x, portalCoordinates.y)
  ) {
    throw new Error(`新手村 ${spec.villageName} 的投影坐标超出 Zone ${zoneId}`);
  }

  return {
    id: `${spec.nationId}-${spec.villageName}`,
    countryName: nation.name,
    nationId: nation.id,
    realmId: spec.realmId,
    realmKey: spec.realmKey,
    villageName: spec.villageName,
    name: `${nation.name} · ${spec.villageName}`,
    zoneId,
    legacyZoneId: spec.legacyZoneId,
    createLocationId: spec.createLocationId,
    portalId: spec.portalId,
    spawn: {
      x: spawn.x,
      y: spawn.y,
      z: createLocation.z,
    },
    spawnHeading: createLocation.heading,
    spawnHeadingSource: 'legacy-create-location-heading',
    portalCoordinates,
    spawnSource: 'legacy-create-location-world-coordinate-projection',
    portalSource: 'legacy-portal-world-coordinate-projection',
    confidence: spec.confidence,
    confidenceNote: spec.confidenceNote,
    originalMotd: zone.server.motd ?? null,
    legacyMotd: legacyZone.server.motd ?? null,
    source: TRAVEL_EVIDENCE_SOURCE,
    evidence: [
      {
        kind: 'create-location',
        source: 'imports/gayax-character-init.json',
        path: `characterDefaults.createLocations[id=${spec.createLocationId}]`,
        value: clone(createLocation),
      },
      {
        kind: 'portal',
        source: 'imports/gayax-content.json',
        path: `portals[id=${spec.portalId}]`,
        value: clone(portal),
      },
      clone(spec.guideEvidence),
      {
        kind: 'modern-zone-containment',
        source: 'imports/gayax-content.json',
        detail: `旧 Zone ${spec.legacyZoneId} 完整位于现代可玩 Zone ${zoneId} 内。`,
      },
      {
        kind: 'coordinate-projection',
        source: TRAVEL_RULES_SOURCE,
        formula: 'modernOrigin.local + (legacyWorld - modernOrigin.world)',
      },
    ],
  };
}

const starterVillages = STARTER_SPECS.map(createStarterVillage);
const starterByZone = new Map(
  starterVillages.map((village) => [village.zoneId, village]),
);
const starterByRealmId = new Map(
  starterVillages.map((village) => [village.realmId, village]),
);
const starterByRealmKey = new Map(
  starterVillages.map((village) => [village.realmKey, village]),
);

function nodeDescription(zone, role, countryName) {
  const starter = starterByZone.get(String(zone.id));
  if (starter) {
    return `${starter.name}，原版 CreateLocID ${starter.createLocationId}（旧 Zone ${starter.legacyZoneId}）映射到现代可玩 Zone ${starter.zoneId} 的新手出生锚点。`;
  }
  switch (role) {
    case 'capital':
      return `${countryName}首都与过渡中转锚点：${zone.name}。`;
    case 'field':
      return `${countryName}野外主地图：${zone.name}。`;
    case 'dungeon':
      return `${countryName ?? '独立区域'}副本或祭坛：${zone.name}。`;
    case 'hub':
      return '自由城市妮塔，现代组合区 499 内的自由城子区；原版按位置映射到 Zone 410。';
    case 'border':
      return '国界组合区，原版 Zone 499 通过 ZoningPoint 连接三国野外与自由城子区。';
    case 'island':
      return '赤漠岛，原版 ZoningPoint 199↔599 海路直达，原版双向记录票券需求；当前 199→599 免票，599→199 仍需票券。';
    case 'lair':
      return '艾卡德巢穴，原版 ZoningPoint 599↔520 的巢穴入口。';
    default:
      return `${zone.name}（Zone ${zone.id}）`;
  }
}

function playerNodeDescription(zone, role, countryName, starter) {
  if (starter) {
    return `${countryName ?? starter.countryName}的新手村${starter.villageName}。`;
  }
  switch (role) {
    case 'capital':
      return `${countryName ?? '各国'}的首都与中转之地：${zone.name}。`;
    case 'field':
      return `${countryName ?? '未知国度'}的野外区域：${zone.name}。`;
    case 'dungeon':
      return `${countryName ?? '海外'}的副本与祭坛：${zone.name}。`;
    case 'hub':
      return `自由贸易之城：${zone.name}。`;
    case 'border':
      return '连接三大国度与自由城的边境枢纽。';
    case 'island':
      return '横跨海域、通往赤漠岛的岛上传送节点。';
    case 'lair':
      return '通往艾卡德巢穴的入口。';
    default:
      return zone.name;
  }
}

function createNode(zoneId) {
  const zone = getZone(zoneId);
  if (!zone?.server) {
    throw new Error(`可玩 Zone ${zoneId} 缺少服务端边界`);
  }
  const roleSpec = NODE_ROLE_SPECS[zoneId];
  if (!roleSpec) {
    throw new Error(`可玩 Zone ${zoneId} 缺少传送节点分类`);
  }
  const starter = starterByZone.get(zoneId) ?? null;
  const nation = roleSpec.countryId ? NATION_SPECS[roleSpec.countryId] : null;
  const playablePortals = GAYAX_CONTENT.portals.filter(
    (portal) => String(portal.zoneId) === zoneId,
  );
  const localPortal = playablePortals[0] ?? null;

  const arrival = starter
    ? { x: starter.spawn.x, y: starter.spawn.y }
    : {
        x: zone.server.origin.localX,
        y: zone.server.origin.localY,
      };
  if (!localCoordinateInBounds(zone, arrival.x, arrival.y)) {
    throw new Error(`Zone ${zoneId} 的到达坐标超出服务端边界`);
  }

  let portalId = localPortal?.id ?? null;
  let portalCoordinates = localPortal
    ? { x: localPortal.localX, y: localPortal.localY, z: localPortal.z }
    : null;
  let portalSource = localPortal ? 'server-portal-table' : null;
  let portalReferenceZoneId = localPortal ? zoneId : null;
  if (starter) {
    portalId = starter.portalId;
    portalCoordinates = clone(starter.portalCoordinates);
    portalSource = starter.portalSource;
    portalReferenceZoneId = starter.legacyZoneId;
  } else if (portalCoordinates) {
    if (!localCoordinateInBounds(zone, portalCoordinates.x, portalCoordinates.y)) {
      throw new Error(`Zone ${zoneId} 的 Portal 坐标超出服务端边界`);
    }
  }

  return {
    id: zoneId,
    zoneId,
    numericZoneId: Number(zoneId),
    name: zone.name,
    authority: buildZoneIdentity(zoneId),
    role: roleSpec.role,
    countryId: nation?.id ?? null,
    countryName: nation?.name ?? null,
    starterVillage: Boolean(starter),
    villageName: starter?.villageName ?? null,
    arrival,
    spawnSource: starter ? starter.spawnSource : 'server-zonedata-origin',
    portalId,
    portalCoordinates,
    portalSource,
    portalReferenceZoneId,
    tags: [
      ...roleSpec.tags,
      ...(starter ? ['starter-village', 'newbie-spawn'] : []),
      ...(nation ? [`nation-${nation.id}`] : []),
    ],
    description: nodeDescription(
      zone,
      roleSpec.role,
      nation?.name ?? null,
    ),
    playerDescription: playerNodeDescription(
      zone,
      roleSpec.role,
      nation?.name ?? null,
      starter,
    ),
    bounds: clone(zone.server.bounds),
    clientKind: zone.kind,
    originalMotd: zone.server.motd ?? null,
    source: 'gayax-content.json:zones+zoneData+portals',
    evidence: starter
      ? clone(starter.evidence)
      : [
          {
            kind: 'server-zone-data',
            source: 'imports/gayax-content.json',
            detail: `zones[id=${zoneId}].server 与 zoneData[zoneId=${zoneId}]`,
          },
          ...(roleSpec.guideEvidence ? [clone(roleSpec.guideEvidence)] : []),
        ],
  };
}

const nodes = GAYAX_PLAYABLE_ZONE_IDS.map(createNode);
const nodeById = new Map(nodes.map((node) => [node.id, node]));

function numericPairKey(left, right) {
  return [Number(left), Number(right)]
    .sort((first, second) => first - second)
    .join('-');
}

function noTicketRequirement() {
  return {
    required: false,
    needItemId: 0,
    needItemType: 1,
    needItemTypeLabel: 'storage',
    runtimePolicy: 'not-required',
  };
}

const runtimeTicketWaiverByDirectionId = new Map(
  RUNTIME_TICKET_WAIVERS.map((waiver) => [waiver.directionId, waiver]),
);

function applyRuntimeTicketWaiver(directionId, sourceTicket) {
  const waiver = runtimeTicketWaiverByDirectionId.get(directionId);
  if (!waiver) return sourceTicket;
  return {
    ...noTicketRequirement(),
    waiver: {
      policy: waiver.policy,
      sourceRequired: waiver.sourceRequired,
      sourceNeedItemId: waiver.sourceNeedItemId,
      sourceNeedItemType: waiver.sourceNeedItemType,
    },
  };
}

function buildZoningPointEdge(archiveEdge) {
  const layout = EDGE_LAYOUT_SPECS[archiveEdge.pairKey];
  if (!layout) {
    throw new Error(`ZoningPoint 活跃边 ${archiveEdge.pairKey} 缺少布局分类`);
  }
  const from = nodeById.get(layout.from);
  const to = nodeById.get(layout.to);
  if (!from || !to) {
    throw new Error(`传送边 ${layout.from}<->${layout.to} 引用了未列出的 Zone`);
  }
  const directions = archiveEdge.directions.map((direction) => {
    const ticketCondition = ticketConditionByDirectionId.get(direction.id) ?? null;
    const sourceTicket = {
      required: Boolean(direction.ticket.required),
      needItemId: direction.ticket.needItemId,
      needItemType: direction.ticket.needItemType,
      needItemTypeLabel: direction.ticket.needItemTypeLabel,
      ...(ticketCondition?.item
        ? { item: clone(ticketCondition.item) }
        : {}),
      runtimePolicy: direction.ticket.required
        ? TICKET_RUNTIME_POLICY
        : 'not-required',
    };
    return {
      id: direction.id,
      zpid: direction.zpid,
      sourcePhysicalIndex: direction.sourcePhysicalIndex,
      sourceRecordSha256: direction.sourceRecordSha256,
      source: ZONING_POINT_EDGE_SOURCE,
      triggerBox: clone(direction.triggerBox),
      delta: clone(direction.delta),
      ticket: applyRuntimeTicketWaiver(direction.id, sourceTicket),
    };
  });
  if (directions.length !== 2) {
    throw new Error(`ZoningPoint 双向边 ${archiveEdge.pairKey} 应恰好包含两条有向记录`);
  }
  const ticketDirections = directions
    .filter((direction) => direction.ticket.required)
    .map((direction) => direction.id);
  return {
    id: `${layout.from}<->${layout.to}`,
    pairKey: archiveEdge.pairKey,
    zones: clone(archiveEdge.zones),
    from: layout.from,
    to: layout.to,
    kind: layout.kind,
    source: ZONING_POINT_EDGE_SOURCE,
    webDerived: false,
    directZoningPoint: true,
    combinedZoneMapping: false,
    authority: {
      scope: 'active-playable-graph',
      status: 'active',
      availableForOnlineTravel: true,
      source: ZONING_POINT_EDGE_SOURCE,
    },
    ticketRequired: ticketDirections.length > 0,
    ticketDirections,
    directions,
    runtimePolicy: ticketDirections.length > 0
      ? {
          ticketEnforcement: TICKET_RUNTIME_POLICY,
          source: TICKET_RUNTIME_SOURCE,
        }
      : {
          ticketEnforcement: 'not-required',
        },
    evidence: {
      basis: 'zoning-point-table',
      table: 'NewWorld.ZoningPoint',
      databasePath: '/lib/mysql/NewWorld/ZoningPoint',
      archive: 'imports/gayax-zoning-points.json',
      zpids: clone(archiveEdge.evidence.zpids),
      sourcePhysicalIndexes: clone(archiveEdge.evidence.sourcePhysicalIndexes),
      sourceRecordSha256s: clone(archiveEdge.evidence.sourceRecordSha256s),
      detail:
        `原版 ZoningPoint 的 ${directions.length} 条有向记录（ZPID `
        + `${archiveEdge.evidence.zpids.join('、')}）直接给出双向 AABB、到达偏移与票券条件。`,
    },
  };
}

function buildCombinedZoneMappingEdge() {
  const border = nodeById.get('499');
  const hub = nodeById.get('410');
  if (!border || !hub || !boundsContains(border.bounds, hub.bounds)) {
    throw new Error('Zone 410 应完整位于现代组合区 499 的服务端边界内');
  }
  const membershipBox = {
    min: {
      x: hub.bounds.minX,
      y: hub.bounds.minY,
      z: -1500,
    },
    max: {
      x: hub.bounds.maxX,
      y: hub.bounds.maxY,
      z: 5000,
    },
  };
  const directions = [['499', '410'], ['410', '499']].map(([from, to]) => ({
    id: `${from}->${to}`,
    source: COMBINED_ZONE_EDGE_SOURCE,
    mappingBasis: 'combined-zone-membership',
    membershipBox: clone(membershipBox),
    delta: { dx: 0, dy: 0, dz: 0, dh: 0 },
    ...(from === '410'
      ? {
          exitBand: COMBINED_ZONE_EXIT_BAND,
          exitBandSource: COMBINED_ZONE_EXIT_BAND_SOURCE,
        }
      : {}),
    ticket: noTicketRequirement(),
  }));
  return {
    id: `${COMBINED_ZONE_MAPPING_SPEC.from}<->${COMBINED_ZONE_MAPPING_SPEC.to}`,
    pairKey: COMBINED_ZONE_MAPPING_SPEC.pairKey,
    zones: clone([410, 499]),
    from: COMBINED_ZONE_MAPPING_SPEC.from,
    to: COMBINED_ZONE_MAPPING_SPEC.to,
    kind: COMBINED_ZONE_MAPPING_SPEC.kind,
    source: COMBINED_ZONE_EDGE_SOURCE,
    webDerived: false,
    directZoningPoint: false,
    combinedZoneMapping: true,
    authority: {
      scope: 'active-playable-graph',
      status: 'active-combined-mapping',
      availableForOnlineTravel: true,
      source: COMBINED_ZONE_EDGE_SOURCE,
      canonicalRelationship: '499-parent-with-410-region-membership',
    },
    ticketRequired: false,
    ticketDirections: [],
    directions,
    runtimePolicy: {
      ticketEnforcement: 'not-required',
      transition: 'web-adaptation-combined-zone-membership-gate-v1',
      exitBand: COMBINED_ZONE_EXIT_BAND,
      exitBandSource: COMBINED_ZONE_EXIT_BAND_SOURCE,
    },
    evidence: {
      basis: 'combined-zone-split-mapping',
      table: 'NewWorld.ZoningPoint',
      archive: 'imports/gayax-zoning-points.json',
      legacySplitZpids: clone(COMBINED_ZONE_MAPPING_SPEC.legacySplitZpids),
      functions: [
        { symbol: 'is_combined_zone', virtualAddress: '0x080e6d34' },
        { symbol: 'get_player_split_zoneid', virtualAddress: '0x080e6d84' },
        { symbol: 'adjust_current_zone_location', virtualAddress: '0x08072d34' },
        { symbol: 'adjust_current_zone_location_97', virtualAddress: '0x08072e40' },
      ],
      detail:
        '原版 is_combined_zone(499) 为真，get_player_split_zoneid 会按位置命中组合区内的子区 410；'
        + 'ZoningPoint 另有 410↔400/403/407 的 6 条旧拆分边界记录（旧 400/403/407 已并入 499）。'
        + 'Web 将 499 与 410 分为独立世界实例，因此以显式门表示原版的组合区成员边界。',
    },
  };
}

if (
  zoningPointArchive.graph?.undirectedEdges?.length !== 17
  || Object.keys(EDGE_LAYOUT_SPECS).length !== 17
) {
  throw new Error('ZoningPoint 活跃子图应包含 17 条双向边');
}
const edges = [
  ...zoningPointArchive.graph.undirectedEdges.map(buildZoningPointEdge),
  buildCombinedZoneMappingEdge(),
];

const edgeKey = (left, right) => [left, right].sort((a, b) => Number(a) - Number(b)).join('<->');
const edgeByKey = new Map();
const adjacency = new Map(nodes.map((node) => [node.id, []]));
for (const edge of edges) {
  const key = edgeKey(edge.from, edge.to);
  if (edgeByKey.has(key)) {
    throw new Error(`传送图存在重复边 ${key}`);
  }
  edgeByKey.set(key, edge);
  adjacency.get(edge.from).push(edge.to);
  adjacency.get(edge.to).push(edge.from);
}
for (const neighbors of adjacency.values()) {
  neighbors.sort((left, right) => Number(left) - Number(right));
}

function findConnectedZoneIds(startId) {
  const seen = new Set([startId]);
  const queue = [startId];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const neighbor of adjacency.get(current) ?? []) {
      if (!seen.has(neighbor)) {
        seen.add(neighbor);
        queue.push(neighbor);
      }
    }
  }
  return seen;
}

if (nodes.length !== GAYAX_CONTENT.playableZoneIds.length) {
  throw new Error('传送图未覆盖全部可玩 Zone');
}
if (findConnectedZoneIds(nodes[0].id).size !== nodes.length) {
  throw new Error('传送图不是全连通图');
}

function failure(code, message, details = {}) {
  return {
    ok: false,
    allowed: false,
    code,
    message,
    from: null,
    to: null,
    edge: null,
    path: [],
    direct: false,
    ...details,
  };
}

function unavailableZoneFailure(identity, side, details = {}) {
  const common = {
    zoneId: identity.zoneId,
    authorityClass: identity.authorityClass,
    runtimeAvailability: identity.runtimeAvailability,
    parentZoneId: identity.parentZoneId,
    regionZoneId: identity.regionZoneId,
    displayName: identity.displayName,
    availableForOnlineTravel: false,
  };
  if (identity.isLegacyRegion) {
    return failure(
      'LEGACY_REGION_UNAVAILABLE',
      side === 'current'
        ? '当前位置属于旧版地区分片，已并入父区，不可作为当前在线旅行节点'
        : '目标位置属于旧版地区分片，当前在线旅行图不提供直达入口',
      {
        ...details,
        side,
        authority: {
          source: 'map-zone-authority',
          legacyRegionId: identity.zoneId,
          ...common,
        },
      },
    );
  }
  if (identity.isServerOverlay) {
    return failure(
      'SERVER_ONLY_OVERLAY_NOT_PLAYABLE',
      '该区是仅服务端市场 overlay/shadow 记录，不是可传送节点',
      {
        ...details,
        side,
        authority: {
          source: 'map-zone-authority',
          overlayZoneId: identity.overlayZoneId,
          ...common,
        },
      },
    );
  }
  if (identity.isClientNameOnly) {
    return failure(
      'CLIENT_NAME_ONLY_NOT_PLAYABLE',
      '该区仅有客户端名称与尺寸占位，没有可运行服务端地图',
      {
        ...details,
        side,
        authority: {
          source: 'map-zone-authority',
          ...common,
        },
      },
    );
  }
  return null;
}

export function getStarterVillages() {
  return clone(starterVillages);
}

export function getStarterVillageForRealm(realmSelector) {
  const village = typeof realmSelector === 'number'
    ? starterByRealmId.get(realmSelector)
    : starterByRealmKey.get(String(realmSelector ?? '').trim().toLowerCase());
  return village ? clone(village) : null;
}

export function getTravelNode(zoneId) {
  const normalized = normalizeZoneId(zoneId);
  const node = normalized ? nodeById.get(normalized) : null;
  return node ? clone(node) : null;
}

export function findTravelPath(fromZoneId, toZoneId) {
  const from = normalizeZoneId(fromZoneId);
  const to = normalizeZoneId(toZoneId);
  if (!from || !to || !nodeById.has(from) || !nodeById.has(to)) {
    return [];
  }
  if (from === to) {
    return [from];
  }
  const previous = new Map([[from, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const neighbor of adjacency.get(current) ?? []) {
      if (previous.has(neighbor)) {
        continue;
      }
      previous.set(neighbor, current);
      if (neighbor === to) {
        const path = [to];
        let cursor = current;
        while (cursor) {
          path.push(cursor);
          cursor = previous.get(cursor);
        }
        return path.reverse();
      }
      queue.push(neighbor);
    }
  }
  return [];
}

export function getTravelNeighbors(zoneId) {
  const normalized = normalizeZoneId(zoneId);
  if (!normalized || !nodeById.has(normalized)) {
    return [];
  }
  return (adjacency.get(normalized) ?? []).map((neighborId) => {
    const edge = edgeByKey.get(edgeKey(normalized, neighborId));
    return {
      ...clone(nodeById.get(neighborId)),
      edge: clone(edge),
      direction: clone(
        edge.directions.find(
          (direction) => direction.id === `${normalized}->${neighborId}`,
        ),
      ),
    };
  });
}

export function validateTravel(
  currentZoneId,
  destinationZoneId,
  { allowFromAnywhere = false } = {},
) {
  const fromId = normalizeZoneId(currentZoneId);
  const toId = normalizeZoneId(destinationZoneId);
  const from = fromId ? nodeById.get(fromId) : null;
  const to = toId ? nodeById.get(toId) : null;
  if (!from) {
    const identity = fromId ? buildZoneIdentity(fromId) : null;
    const unavailable = identity
      ? unavailableZoneFailure(identity, 'current')
      : null;
    if (unavailable) return unavailable;
    return failure('CURRENT_ZONE_NOT_PLAYABLE', '当前位置不在可传送地图网络中');
  }
  if (!to) {
    const identity = toId ? buildZoneIdentity(toId) : null;
    const unavailable = identity
      ? unavailableZoneFailure(identity, 'destination', { from: clone(from) })
      : null;
    if (unavailable) return unavailable;
    return failure(
      'DESTINATION_ZONE_NOT_PLAYABLE',
      '目标地图当前不可前往',
      { from: clone(from) },
    );
  }
  if (from.id === to.id) {
    return failure('ALREADY_THERE', '你已经位于目标地图', {
      from: clone(from),
      to: clone(to),
    });
  }
  const path = findTravelPath(from.id, to.id);
  if (allowFromAnywhere) {
    return {
      ok: true,
      allowed: true,
      code: 'OK_GLOBAL_TRAVEL',
      message: '允许通过全局传送阵列前往目标地图',
      from: clone(from),
      to: clone(to),
      edge: null,
      path,
      direct: false,
      source: TRAVEL_RULES_SOURCE,
    };
  }
  const edge = edgeByKey.get(edgeKey(from.id, to.id)) ?? null;
  if (!edge) {
    return failure('TRAVEL_NOT_ADJACENT', '目标地图不与当前地图直接相连，请沿传送链路逐站前往', {
      from: clone(from),
      to: clone(to),
      path,
      neighbors: getTravelNeighbors(from.id).map((neighbor) => ({
        id: neighbor.id,
        name: neighbor.name,
      })),
    });
  }
  const direction = edge.directions.find(
    (entry) => entry.id === `${from.id}->${to.id}`,
  );
  if (!direction) {
    throw new Error(`传送边 ${edge.id} 缺少方向 ${from.id}->${to.id} 的元数据`);
  }
  return {
    ok: true,
    allowed: true,
    code: 'OK',
    message: '目标地图与当前地图直接相连',
    from: clone(from),
    to: clone(to),
    edge: clone(edge),
    path: [from.id, to.id],
    direct: true,
    source: edge.source,
    direction: clone(direction),
    ticket: clone(direction.ticket),
    runtimePolicy: clone(edge.runtimePolicy),
  };
}

export function getTravelNetwork() {
  return {
    schemaVersion: 2,
    source: TRAVEL_EVIDENCE_SOURCE,
    authority: getTravelZoneAuthority(),
    zone299: getZone299TravelAuthority(),
    playableZoneCount: nodes.length,
    ticketRuntimePolicy: TICKET_RUNTIME_POLICY,
    starterVillages: getStarterVillages(),
    nodes: clone(nodes),
    edges: clone(edges),
    caveats: [
      '原版 NewWorld.ZoningPoint 的 110 行已归档；17 个活跃 Zone 子图恢复出 17 条双向边、34 条有向记录，覆盖全部连接与触发 AABB、到达偏移及票券条件。',
      `Zone 499↔410 不是直接 ZoningPoint 行：原版组合区 499 通过 get_player_split_zoneid 按位置映射子区 410；Web 因拆分为独立世界实例而以显式门实现该成员边界，410→499 采用 ${COMBINED_ZONE_EXIT_BAND} 单位最小可通行出口带并保留连续越界触发。`,
      `Zone 199→599 可直接前往赤色沙漠；599→199 仍需票券 2030，按 ${TICKET_RUNTIME_POLICY} 校验并消耗。传送使用 translocate 在途锁且无计时冷却。`,
      `原 MySQL Portal 表仍只是目的地落点表；实体门坐标、到达点与精确触发时机仍属于 Web 实现，票券放行策略标记为 ${TICKET_RUNTIME_POLICY}。`,
      '49 个客户端 Zone 中只有 17 个活跃服务端 Zone 进入当前可玩世界；29 个旧版拆分地图并入现代大区，420 仅服务端市场，1/107 仅客户端名称占位。',
      'CreateLocID 1/3/5 原位于旧 Zone 101/201/301；坐标经世界坐标投影合并到现代可玩 Zone 199/299/399。',
      'Zone 299 的 200..204 是五个场景子区而非独立活跃传送节点；12 条边界路由与 8 个 Portal 锚点已接入 zone299 权威合同，门可见性、Event、碰撞与落点运行态仍为 open。',
    ],
  };
}

export function getTravelOverview() {
  const network = getTravelNetwork();
  return {
    ...network,
    countries: Object.values(NATION_SPECS).map((nation) => ({
      ...nation,
      starterVillage: clone(
        starterVillages.find((village) => village.nationId === nation.id),
      ),
    })),
    adjacency: Object.fromEntries(
      nodes.map((node) => [
        node.id,
        getTravelNeighbors(node.id).map((neighbor) => ({
          zoneId: neighbor.id,
          name: neighbor.name,
          edgeId: neighbor.edge.id,
          kind: neighbor.edge.kind,
          source: neighbor.edge.source,
          webDerived: neighbor.edge.webDerived,
          directZoningPoint: neighbor.edge.directZoningPoint,
          combinedZoneMapping: neighbor.edge.combinedZoneMapping,
          directionId: neighbor.direction.id,
          zpid: neighbor.direction.zpid ?? null,
          exitBand: neighbor.direction.exitBand ?? null,
          exitBandSource: neighbor.direction.exitBandSource ?? null,
          ticketRequired: Boolean(neighbor.direction.ticket?.required),
          ticket: clone(neighbor.direction.ticket),
        })),
      ]),
    ),
    stats: {
      nodes: nodes.length,
      edges: edges.length,
      starterVillages: starterVillages.length,
      zoningPointEdges: edges.filter((edge) => edge.directZoningPoint).length,
      combinedZoneMappingEdges: edges.filter((edge) => edge.combinedZoneMapping).length,
      serverEvidenceEdges: edges.filter((edge) => !edge.webDerived).length,
      webDerivedEdges: edges.filter((edge) => edge.webDerived).length,
      ticketRequiredEdges: edges.filter((edge) => edge.ticketRequired).length,
      ticketRequiredDirections: edges.reduce(
        (total, edge) => total + edge.directions.filter(
          (direction) => direction.ticket.required,
        ).length,
        0,
      ),
    },
  };
}
