import { getVillagePropAssetSpec } from './village-prop-catalog.js';
import {
  VILLAGE_PROP_ASSET_ORIGIN,
  VILLAGE_PROP_JOIN_STATUS,
  VILLAGE_PROP_PLACEMENT_SOURCE,
} from './village-prop-mesh.js';

export const VILLAGE_PROP_LAYOUT_SOURCE = VILLAGE_PROP_PLACEMENT_SOURCE;
export const VILLAGE_PROP_LAYOUT_JOIN_STATUS = VILLAGE_PROP_JOIN_STATUS;

export const STARTER_VILLAGE_PROP_LAYOUTS = Object.freeze({
  '199': Object.freeze([
    Object.freeze({
      slug: 'house',
      assetId: 'ge-house-small-01',
      targetOffset: [-500, 20],
      yawDegrees: 28,
    }),
    Object.freeze({
      slug: 'well',
      assetId: 'common-well-01',
      targetOffset: [-160, 430],
      yawDegrees: 16,
    }),
    Object.freeze({
      slug: 'stall',
      assetId: 'es-stall-01',
      targetOffset: [430, 300],
      yawDegrees: -24,
    }),
    Object.freeze({
      slug: 'banner-north',
      assetId: 'ge-banner-01',
      targetOffset: [-190, -310],
      yawDegrees: 72,
    }),
    Object.freeze({
      slug: 'banner-east',
      assetId: 'ge-banner-01',
      targetOffset: [540, 0],
      yawDegrees: 108,
    }),
    Object.freeze({
      slug: 'anvil',
      assetId: 'ge-anvil-01',
      targetOffset: [265, 580],
      yawDegrees: 18,
    }),
    Object.freeze({
      slug: 'torch',
      assetId: 'ge-torch-01',
      targetOffset: [-420, 435],
      yawDegrees: 0,
    }),
    Object.freeze({
      slug: 'barrel',
      assetId: 'common-barrel-01',
      targetOffset: [120, 325],
      yawDegrees: 24,
    }),
    Object.freeze({
      slug: 'milepost',
      assetId: 'common-milepost-01',
      targetOffset: [45, 620],
      yawDegrees: 8,
    }),
  ]),
  '299': Object.freeze([
    Object.freeze({
      slug: 'house',
      assetId: 'es-house-small-01',
      targetOffset: [-560, -280],
      yawDegrees: 24,
    }),
    Object.freeze({
      slug: 'well',
      assetId: 'common-well-01',
      targetOffset: [-136, 200],
      yawDegrees: 16,
    }),
    Object.freeze({
      slug: 'stall',
      assetId: 'es-stall-01',
      targetOffset: [520, -330],
      yawDegrees: -18,
    }),
    Object.freeze({
      slug: 'tent',
      assetId: 'es-tent-01',
      targetOffset: [877, 97],
      yawDegrees: -48,
    }),
    Object.freeze({
      slug: 'banner-west',
      assetId: 'es-banner-01',
      targetOffset: [-106, -624],
      yawDegrees: 68,
    }),
    Object.freeze({
      slug: 'banner-east',
      assetId: 'es-banner-01',
      targetOffset: [202, -496],
      yawDegrees: 112,
    }),
    Object.freeze({
      slug: 'barrel',
      assetId: 'common-barrel-01',
      targetOffset: [79, -296],
      yawDegrees: 20,
    }),
    Object.freeze({
      slug: 'milepost',
      assetId: 'common-milepost-01',
      targetOffset: [164, -753],
      yawDegrees: 6,
    }),
  ]),
  '399': Object.freeze([
    Object.freeze({
      slug: 'house',
      assetId: 'el-house-small-01',
      targetOffset: [-560, -280],
      yawDegrees: 22,
    }),
    Object.freeze({
      slug: 'well',
      assetId: 'common-well-01',
      targetOffset: [-75, 425],
      yawDegrees: 14,
    }),
    Object.freeze({
      slug: 'stall',
      assetId: 'es-stall-01',
      targetOffset: [475, -400],
      yawDegrees: -20,
    }),
    Object.freeze({
      slug: 'tent',
      assetId: 'el-tent-01',
      targetOffset: [475, 200],
      yawDegrees: -52,
    }),
    Object.freeze({
      slug: 'banner-west',
      assetId: 'el-banner-01',
      targetOffset: [0, -425],
      yawDegrees: 70,
    }),
    Object.freeze({
      slug: 'banner-east',
      assetId: 'el-banner-01',
      targetOffset: [700, -650],
      yawDegrees: 108,
    }),
    Object.freeze({
      slug: 'barrel',
      assetId: 'common-barrel-01',
      targetOffset: [175, 550],
      yawDegrees: 18,
    }),
    Object.freeze({
      slug: 'milepost',
      assetId: 'common-milepost-01',
      targetOffset: [175, -550],
      yawDegrees: 4,
    }),
  ]),
});

const SEARCH_DIRECTIONS = 16;
const FOOTPRINT_SAMPLE_COUNT = 8;

function roundCoordinate(value) {
  return Math.round(value * 1000) / 1000;
}

function toRadians(degrees) {
  return (Number(degrees) * Math.PI) / 180;
}

function footprintSamplesAreOpen(world, x, y, radius, canOccupy) {
  if (!canOccupy(world, x, y, 16)) return false;
  const sampleRadius = Math.max(24, radius * 0.72);
  for (let index = 0; index < FOOTPRINT_SAMPLE_COUNT; index += 1) {
    const angle = (index * Math.PI * 2) / FOOTPRINT_SAMPLE_COUNT;
    const sampleX = x + Math.cos(angle) * sampleRadius;
    const sampleY = y + Math.sin(angle) * sampleRadius;
    if (!canOccupy(world, sampleX, sampleY, 8)) {
      return false;
    }
  }
  return true;
}

function candidateIsOpen(world, x, y, radius, occupied, canOccupy) {
  if (
    !Number.isFinite(x)
    || !Number.isFinite(y)
    || x < 24
    || y < 24
    || x > world.width - 24
    || y > world.height - 24
  ) {
    return false;
  }
  if (!footprintSamplesAreOpen(world, x, y, radius, canOccupy)) {
    return false;
  }
  if (Math.hypot(x - world.spawn.x, y - world.spawn.y) < Math.max(140, radius + 70)) {
    return false;
  }
  for (const portal of world.portals ?? []) {
    const portalClearance =
      Number(portal.interactionRadius ?? 135) + radius * 0.55 + 18;
    if (Math.hypot(x - portal.x, y - portal.y) < portalClearance) {
      return false;
    }
  }
  for (const placed of occupied) {
    if (
      Math.hypot(x - placed.x, y - placed.y)
      < radius + placed.footprintRadius + 24
    ) {
      return false;
    }
  }
  return true;
}

function scanCandidates(origin, maximumRadius, callback) {
  for (let distance = 0; distance <= maximumRadius; distance += 25) {
    if (distance === 0) {
      if (callback(origin.x, origin.y)) return true;
      continue;
    }
    for (let index = 0; index < SEARCH_DIRECTIONS; index += 1) {
      const angle = (index * Math.PI * 2) / SEARCH_DIRECTIONS;
      const x = origin.x + Math.cos(angle) * distance;
      const y = origin.y + Math.sin(angle) * distance;
      if (callback(x, y)) return true;
    }
  }
  return false;
}

function findPlacement(world, slot, radius, occupied, canOccupy) {
  const target = {
    x: world.spawn.x + slot.targetOffset[0],
    y: world.spawn.y + slot.targetOffset[1],
  };
  let resolved = null;
  scanCandidates(target, 350, (x, y) => {
    if (!candidateIsOpen(world, x, y, radius, occupied, canOccupy)) {
      return false;
    }
    resolved = { x, y };
    return true;
  });
  if (resolved) return { ...resolved, fallbackSearch: false };

  for (let distance = 250; distance <= 1100 && !resolved; distance += 50) {
    for (let index = 0; index < 24 && !resolved; index += 1) {
      const angle = (index * Math.PI * 2) / 24;
      const x = world.spawn.x + Math.cos(angle) * distance;
      const y = world.spawn.y + Math.sin(angle) * distance;
      if (candidateIsOpen(world, x, y, radius, occupied, canOccupy)) {
        resolved = { x, y };
      }
    }
  }
  return resolved ? { ...resolved, fallbackSearch: true } : null;
}

export function buildStarterVillageProps(world, { canOccupy }) {
  if (typeof canOccupy !== 'function') {
    throw new TypeError('陈设布置需要 canOccupy 校验回调');
  }
  const layout = STARTER_VILLAGE_PROP_LAYOUTS[String(world?.id)];
  if (!layout?.length) return [];
  const occupied = [];
  const props = [];
  for (const slot of layout) {
    const asset = getVillagePropAssetSpec(slot.assetId);
    if (!asset) {
      throw new Error(`Zone ${world.id} 陈设 ${slot.slug} 引用了未知资产 ${slot.assetId}`);
    }
    const scale = Number(slot.scale ?? asset.recommendedScale);
    const footprintRadius = Number(
      slot.footprintRadius
      ?? asset.footprintRadius * (scale / asset.recommendedScale),
    );
    const resolved = findPlacement(
      world,
      slot,
      footprintRadius,
      occupied,
      canOccupy,
    );
    if (!resolved) {
      throw new Error(
        `Zone ${world.id} 无法为陈设 ${slot.slug} (${slot.assetId}) 找到安全落点`,
      );
    }
    const placed = {
      x: roundCoordinate(resolved.x),
      y: roundCoordinate(resolved.y),
      footprintRadius: roundCoordinate(footprintRadius),
    };
    occupied.push(placed);
    props.push({
      id: `prop-${world.id}-${slot.slug}`,
      slug: slot.slug,
      assetId: asset.assetId,
      displayName: asset.displayName,
      archetype: asset.archetype,
      nationStyle: asset.nationStyle,
      x: placed.x,
      y: placed.y,
      yaw: toRadians(slot.yawDegrees ?? 0),
      yawDegrees: Number(slot.yawDegrees ?? 0),
      scale,
      footprintRadius: placed.footprintRadius,
      terrainAnchor: 'runtime-sampled',
      collisionApplied: false,
      blocksMovement: false,
      source: VILLAGE_PROP_LAYOUT_SOURCE,
      placementSource: VILLAGE_PROP_LAYOUT_SOURCE,
      objectSpawnJoinStatus: VILLAGE_PROP_LAYOUT_JOIN_STATUS,
      assetOrigin: VILLAGE_PROP_ASSET_ORIGIN,
      layoutEvidence: {
        kind: 'starter-village-temporary-cluster',
        originalObjectSpawnRecovered: false,
        desiredPosition: {
          x: roundCoordinate(world.spawn.x + slot.targetOffset[0]),
          y: roundCoordinate(world.spawn.y + slot.targetOffset[1]),
        },
        targetOffset: [...slot.targetOffset],
        searchFallbackUsed: resolved.fallbackSearch,
        footprintSamplesChecked: FOOTPRINT_SAMPLE_COUNT + 1,
        portalInteractionClearance: true,
        terrainForbiddenClearance: true,
        note:
          '落点仅以可通行地形、出生点和传送门距离为约束；未主张恢复原版 ObjectSpawn 或 GOB 布局。',
      },
    });
  }
  return props;
}

export function starterVillagePropPlacementSummary(world) {
  return {
    count: world.props.length,
    source: VILLAGE_PROP_LAYOUT_SOURCE,
    objectSpawnJoinStatus: VILLAGE_PROP_LAYOUT_JOIN_STATUS,
    originalLayoutRecovered: false,
    collisionApplied: false,
    assets: [...new Set(world.props.map((prop) => prop.assetId))],
  };
}
