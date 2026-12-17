export const LEGACY_ZONE_MEMBERS_BY_WORLD = Object.freeze({
  199: Object.freeze(['100', '101', '102', '103', '104']),
  299: Object.freeze(['200', '201', '202', '203', '204']),
  399: Object.freeze(['300', '301', '302', '303', '304']),
  499: Object.freeze([
    '400',
    '401',
    '402',
    '403',
    '404',
    '405',
    '406',
    '407',
    '408',
    '409',
  ]),
  599: Object.freeze(['500', '501', '502', '503']),
});

export const STANDALONE_BASE_MAP_WORLD_IDS = Object.freeze(['410']);

export const CLIENT_BASE_MAP_IMAGE_ORIENTATION = 'world-y-down';
export const CLIENT_BASE_MAP_PLACEMENT_POLICY =
  'legacy-zone-bounds-to-modern-world-y-down';
export const CLIENT_BASE_MAP_PLACEMENT_BASIS = 'B-inferred';

export const CLIENT_BASE_MAP_PLACEMENT_EVIDENCE = Object.freeze({
  bounds:
    '旧版 Zone 的服务端 ZoneData bounds 完整位于现代可玩大区 AABB 内；'
    + '底图按旧 Zone 全局坐标平移到大区本地坐标。',
  orientation:
    '原版客户端地图与地形均为 Y-down：世界 Y 增大对应图像底部。'
    + '客户端地形坐标 clientWorldY = 500000 + serverLocalY * 20，detail '
    + 'rowIndex = chunkX + chunkY * 10；Zone 101/201/301 的 Portal、出生点与 '
    + 'type2 建筑叠点到村落、道路与建筑轮廓进行像素对位，旧 Y-up 映射由 QA 判错。',
  gaps:
    '旧子区仅覆盖现代大区 AABB 的一部分；未覆盖区域保留透空/程序化地表，不伪造原版底图。',
});

function requireBounds(zone, role) {
  const bounds = zone?.server?.bounds;
  if (
    !bounds
    || !Number.isFinite(Number(bounds.minX))
    || !Number.isFinite(Number(bounds.minY))
    || !Number.isFinite(Number(bounds.maxX))
    || !Number.isFinite(Number(bounds.maxY))
    || Number(bounds.maxX) <= Number(bounds.minX)
    || Number(bounds.maxY) <= Number(bounds.minY)
  ) {
    throw new Error(`${role} 缺少有效服务端 bounds`);
  }
  return {
    minX: Number(bounds.minX),
    minY: Number(bounds.minY),
    maxX: Number(bounds.maxX),
    maxY: Number(bounds.maxY),
    width: Number(bounds.width ?? Number(bounds.maxX) - Number(bounds.minX)),
    height: Number(bounds.height ?? Number(bounds.maxY) - Number(bounds.minY)),
  };
}

export function buildClientBaseMapLayer({
  sourceZone,
  worldZone,
  map,
}) {
  const sourceBounds = requireBounds(sourceZone, `源 Zone ${sourceZone?.id ?? '?'}`);
  const worldBounds = requireBounds(worldZone, `世界 Zone ${worldZone?.id ?? '?'}`);
  if (
    sourceBounds.minX < worldBounds.minX
    || sourceBounds.minY < worldBounds.minY
    || sourceBounds.maxX > worldBounds.maxX
    || sourceBounds.maxY > worldBounds.maxY
  ) {
    throw new Error(
      `源 Zone ${sourceZone.id} 的 bounds 不在世界 Zone ${worldZone.id} 内`,
    );
  }
  return {
    id: String(map.id),
    sourceZoneId: String(sourceZone.id),
    sourceZoneName: sourceZone.name ?? null,
    worldZoneId: String(worldZone.id),
    bounds: sourceBounds,
    localRect: {
      x: sourceBounds.minX - worldBounds.minX,
      y: sourceBounds.minY - worldBounds.minY,
      width: sourceBounds.width,
      height: sourceBounds.height,
    },
    worldRect: {
      minX: sourceBounds.minX - worldBounds.minX,
      minY: sourceBounds.minY - worldBounds.minY,
      maxX: sourceBounds.maxX - worldBounds.minX,
      maxY: sourceBounds.maxY - worldBounds.minY,
    },
    entryName: map.basePng?.entryName ?? null,
    file: map.basePng?.file ?? null,
    header: map.basePng?.header ?? null,
    tob: map.tob
      ? {
          entryName: map.tob.entryName,
          file: map.tob.file,
          recordCount: map.tob.recordCount,
          typeCounts: map.tob.typeCounts,
        }
      : null,
    placementStatus: 'within-world-bounds',
    mappingBasis: CLIENT_BASE_MAP_PLACEMENT_BASIS,
    mappingEvidence: CLIENT_BASE_MAP_PLACEMENT_EVIDENCE,
  };
}

export function buildClientWorldBaseMaps(zones, maps) {
  const zoneById = new Map(
    zones
      .filter((zone) => zone?.server?.bounds)
      .map((zone) => [String(zone.id), zone]),
  );
  const mapById = new Map(maps.map((map) => [String(map.id), map]));
  const worlds = [];
  for (const [worldId, memberIds] of Object.entries(LEGACY_ZONE_MEMBERS_BY_WORLD)) {
    const worldZone = zoneById.get(worldId);
    if (!worldZone) continue;
    const worldBounds = requireBounds(worldZone, `世界 Zone ${worldId}`);
    const layers = memberIds
      .map((memberId) => {
        const sourceZone = zoneById.get(memberId);
        const map = mapById.get(memberId);
        return sourceZone && map
          ? buildClientBaseMapLayer({ sourceZone, worldZone, map })
          : null;
      })
      .filter(Boolean);
    if (layers.length === 0) continue;
    const layerArea = layers.reduce(
      (sum, layer) => sum + layer.localRect.width * layer.localRect.height,
      0,
    );
    const worldArea = worldBounds.width * worldBounds.height;
    worlds.push({
      worldZoneId: worldId,
      worldZoneName: worldZone.name ?? null,
      kind: 'legacy-subzone-mosaic',
      policy: CLIENT_BASE_MAP_PLACEMENT_POLICY,
      mappingBasis: CLIENT_BASE_MAP_PLACEMENT_BASIS,
      evidence: CLIENT_BASE_MAP_PLACEMENT_EVIDENCE,
      worldBounds,
      expectedMemberZoneIds: [...memberIds],
      layers,
      coverage: {
        layerCount: layers.length,
        coveredArea: layerArea,
        worldArea,
        coverageRatio: worldArea > 0 ? layerArea / worldArea : 0,
        outsideWorldRecords: 0,
        uncoveredPresentation: 'transparent-base-layer-with-terrain-fallback',
      },
    });
  }
  for (const worldId of STANDALONE_BASE_MAP_WORLD_IDS) {
    const worldZone = zoneById.get(worldId);
    const map = mapById.get(worldId);
    if (!worldZone || !map) continue;
    const worldBounds = requireBounds(worldZone, `世界 Zone ${worldId}`);
    const layer = buildClientBaseMapLayer({ sourceZone: worldZone, worldZone, map });
    worlds.push({
      worldZoneId: worldId,
      worldZoneName: worldZone.name ?? null,
      kind: 'standalone-base-map',
      policy: 'standalone-zone-bounds-y-down',
      mappingBasis: CLIENT_BASE_MAP_PLACEMENT_BASIS,
      evidence: CLIENT_BASE_MAP_PLACEMENT_EVIDENCE,
      worldBounds,
      expectedMemberZoneIds: [worldId],
      layers: [layer],
      coverage: {
        layerCount: 1,
        coveredArea: worldBounds.width * worldBounds.height,
        worldArea: worldBounds.width * worldBounds.height,
        coverageRatio: 1,
        outsideWorldRecords: 0,
        uncoveredPresentation: 'none',
      },
    });
  }
  return worlds.sort(
    (left, right) => Number(left.worldZoneId) - Number(right.worldZoneId),
  );
}
