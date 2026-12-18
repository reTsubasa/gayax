import {
  TERRAIN_HEIGHT_BASE,
  TERRAIN_HEIGHT_SCALE,
} from './terrain-format.js';
import {
  getTerrainHeights,
  isTerrainForbidden,
} from './terrain.js';

export const AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE =
  'server-zoned-height-bilinear-v1';

export const AUTHORITATIVE_TERRAIN_HEIGHT_EVIDENCE = Object.freeze({
  binary: 'zoned',
  binarySha256:
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  functionName: 'get_zPos_on_map_position',
  functionAddress: '0x80fa7e8',
  interpolation: 'bilinear',
  heightBase: TERRAIN_HEIGHT_BASE,
  heightScale: TERRAIN_HEIGHT_SCALE,
  fileRowOrder: 'descending-y',
  runtimeRowOrder: 'ascending-y',
  evidenceLevel: 'A',
});

export const ORIGINAL_TERRAIN_SLOPE_SOURCE =
  'original-client-FUN_00581850-diagnostic-v1';
export const ORIGINAL_TERRAIN_SLOPE_PROBE_STEP = 0.10000000149011612;
export const ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE = 0.06400000303983688;
export const ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET = 1.5707600116729736;
export const ORIGINAL_TERRAIN_SLOPE_EVIDENCE = Object.freeze({
  binary: 'gayax.bin',
  binarySha256:
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  functionName: 'FUN_00581850',
  functionAddress: '0x581850',
  probeStep: ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
  probeStepFloat32Hex: 'cdcccc3d',
  slopeAtanScale: ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
  slopeAtanScaleFloat32Hex: '6f12833d',
  orthogonalOffset: ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET,
  orthogonalOffsetFloat32Hex: 'aa0ec93f',
  heightBase: TERRAIN_HEIGHT_BASE,
  coordinateBias: 10000,
  probeMode: 'same-base-cell-bilinear-extrapolation',
  headingSemantics: 'B-inferred-not-authoritative',
  callerFunction: 'FUN_0057cc70',
  callerObservedHeadings: Object.freeze([0, 0]),
  evidenceLevel: 'A-formula-and-constants; B-heading-business-semantics',
  appliedToMovement: false,
});

const samplerCache = new WeakMap();

function normalizedTerrainMetadata(terrain) {
  if (
    !terrain
    || !Number.isInteger(terrain.width)
    || !Number.isInteger(terrain.height)
    || terrain.width < 1
    || terrain.height < 1
    || !Number.isFinite(Number(terrain.mapWidth))
    || !Number.isFinite(Number(terrain.mapHeight))
    || Number(terrain.mapWidth) <= 0
    || Number(terrain.mapHeight) <= 0
  ) {
    return null;
  }
  return {
    zoneId: terrain.id === undefined || terrain.id === null
      ? null
      : String(terrain.id),
    width: terrain.width,
    height: terrain.height,
    rawWidth: terrain.width + 1,
    rawHeight: terrain.height + 1,
    mapWidth: Number(terrain.mapWidth),
    mapHeight: Number(terrain.mapHeight),
    vertexSpacingX: Number(terrain.mapWidth) / terrain.width,
    vertexSpacingY: Number(terrain.mapHeight) / terrain.height,
  };
}

export function terrainHeightCapability(terrain) {
  const metadata = normalizedTerrainMetadata(terrain);
  if (!metadata) {
    return {
      supported: false,
      reason: 'terrain-metadata-invalid',
      source: AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
      evidence: AUTHORITATIVE_TERRAIN_HEIGHT_EVIDENCE,
    };
  }
  const expectedSamples = metadata.rawWidth * metadata.rawHeight;
  const declaredSamples = Number(terrain.heightStats?.samples);
  const sampleCountMatches = !Number.isFinite(declaredSamples)
    || declaredSamples === expectedSamples;
  const supportsRegisteredSource = terrain.source === 'server-zoned'
    && typeof terrain.heightFile === 'string'
    && terrain.heightFile.length > 0
    && sampleCountMatches;
  return {
    supported: true,
    registered: supportsRegisteredSource,
    zoneId: metadata.zoneId,
    bounds: {
      minX: 0,
      minY: 0,
      maxX: metadata.mapWidth,
      maxY: metadata.mapHeight,
    },
    grid: {
      tilesWidth: metadata.width,
      tilesHeight: metadata.height,
      verticesWidth: metadata.rawWidth,
      verticesHeight: metadata.rawHeight,
      vertexSpacingX: metadata.vertexSpacingX,
      vertexSpacingY: metadata.vertexSpacingY,
      expectedSamples,
    },
    source: AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
    evidence: AUTHORITATIVE_TERRAIN_HEIGHT_EVIDENCE,
    evidenceLevel: supportsRegisteredSource ? 'A' : 'B',
  };
}

function validateHeights(metadata, heights) {
  const expectedSamples = metadata.rawWidth * metadata.rawHeight;
  if (!heights || typeof heights.length !== 'number') {
    throw new TypeError('地形高度采样网格缺失');
  }
  if (heights.length !== expectedSamples) {
    throw new RangeError(
      `地形高度采样网格长度不符：${heights.length}，应为 ${expectedSamples}`,
    );
  }
}

export function createTerrainHeightSampler(
  terrain,
  { heights = null, heightLoader = getTerrainHeights } = {},
) {
  const metadata = normalizedTerrainMetadata(terrain);
  if (!metadata) {
    throw new TypeError('无法为无效地形创建权威高度采样器');
  }
  const resolvedHeights = heights ?? heightLoader(terrain);
  validateHeights(metadata, resolvedHeights);

  function sample(x, y) {
    const worldX = Number(x);
    const worldY = Number(y);
    if (
      !Number.isFinite(worldX)
      || !Number.isFinite(worldY)
      || worldX < 0
      || worldY < 0
      || worldX > metadata.mapWidth
      || worldY > metadata.mapHeight
    ) {
      return null;
    }

    const gridX = Math.min(
      metadata.width,
      Math.max(0, worldX / metadata.vertexSpacingX),
    );
    const gridY = Math.min(
      metadata.height,
      Math.max(0, worldY / metadata.vertexSpacingY),
    );
    const left = Math.min(metadata.width - 1, Math.floor(gridX));
    const top = Math.min(metadata.height - 1, Math.floor(gridY));
    const right = left + 1;
    const bottom = top + 1;
    const fractionX = Math.max(0, Math.min(1, gridX - left));
    const fractionY = Math.max(0, Math.min(1, gridY - top));
    const at = (column, row) => (
      resolvedHeights[row * metadata.rawWidth + column]
    );
    const topLeft = at(left, top);
    const topRight = at(right, top);
    const bottomLeft = at(left, bottom);
    const bottomRight = at(right, bottom);
    const upper = topLeft + (topRight - topLeft) * fractionX;
    const lower = bottomLeft + (bottomRight - bottomLeft) * fractionX;
    const raw = upper + (lower - upper) * fractionY;
    return {
      z: (raw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE,
      raw,
      zoneId: metadata.zoneId,
      x: worldX,
      y: worldY,
      gridX,
      gridY,
      cellX: left,
      cellY: top,
      fractionX,
      fractionY,
      source: AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
      evidenceLevel: terrain.source === 'server-zoned' ? 'A' : 'B',
    };
  }

  function sampleHeadingSlope(x, y, heading) {
    const resolvedHeading = Number(heading);
    if (!Number.isFinite(resolvedHeading)) return null;
    const base = sample(x, y);
    if (!base) return null;
    const probeRawAt = (probe) => {
      const at = (column, row) => (
        resolvedHeights[row * metadata.rawWidth + column]
      );
      const topLeft = at(base.cellX, base.cellY);
      const topRight = at(base.cellX + 1, base.cellY);
      const bottomLeft = at(base.cellX, base.cellY + 1);
      const bottomRight = at(base.cellX + 1, base.cellY + 1);
      const upper = topLeft
        + (topRight - topLeft) * probe.xFraction;
      const lower = bottomLeft
        + (bottomRight - bottomLeft) * probe.xFraction;
      return upper + (lower - upper) * probe.yFraction;
    };
    const evaluateProbe = (probeHeading) => {
      const sin = Math.sin(probeHeading);
      const cos = Math.cos(probeHeading);
      const xOffset = sin * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP;
      const yOffset = cos * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP;
      const probeX = base.x + xOffset * metadata.vertexSpacingX;
      const probeY = base.y + yOffset * metadata.vertexSpacingY;
      if (!inBounds(probeX, probeY)) return null;
      const probe = {
        heading: probeHeading,
        x: probeX,
        y: probeY,
        xFraction: base.fractionX + xOffset,
        yFraction: base.fractionY + yOffset,
      };
      probe.raw = probeRawAt(probe);
      probe.z = (probe.raw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE;
      probe.slope = Math.atan(
        (base.raw - probe.raw) * ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
      );
      return probe;
    };
    const forward = evaluateProbe(resolvedHeading);
    const orthogonal = evaluateProbe(
      resolvedHeading - ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET,
    );
    if (!forward || !orthogonal) return null;
    return {
      x: base.x,
      y: base.y,
      heading: resolvedHeading,
      base,
      forward,
      orthogonal,
      probeMode: ORIGINAL_TERRAIN_SLOPE_EVIDENCE.probeMode,
      source: ORIGINAL_TERRAIN_SLOPE_SOURCE,
      evidence: ORIGINAL_TERRAIN_SLOPE_EVIDENCE,
      evidenceLevel: ORIGINAL_TERRAIN_SLOPE_EVIDENCE.evidenceLevel,
      headingSemantics: ORIGINAL_TERRAIN_SLOPE_EVIDENCE.headingSemantics,
      appliedToMovement: false,
    };
  }

  function inBounds(x, y) {
    const worldX = Number(x);
    const worldY = Number(y);
    return Number.isFinite(worldX)
      && Number.isFinite(worldY)
      && worldX >= 0
      && worldY >= 0
      && worldX <= metadata.mapWidth
      && worldY <= metadata.mapHeight;
  }

  return {
    terrain,
    metadata,
    sample,
    sampleHeadingSlope,
    elevation(x, y) {
      return sample(x, y)?.z ?? null;
    },
    inBounds,
  };
}

export function getTerrainHeightSampler(terrain) {
  if (!terrain || typeof terrain !== 'object') {
    return null;
  }
  let sampler = samplerCache.get(terrain);
  if (!sampler) {
    sampler = createTerrainHeightSampler(terrain);
    samplerCache.set(terrain, sampler);
  }
  return sampler;
}

export function sampleAuthoritativeTerrainHeight(
  worldOrTerrain,
  x,
  y,
  { fallback = 0, sampledAt = null } = {},
) {
  const terrain = worldOrTerrain?.terrain ?? worldOrTerrain;
  const capability = terrainHeightCapability(terrain);
  const normalizedFallback = Number.isFinite(Number(fallback))
    ? Number(fallback)
    : 0;
  if (!capability.supported) {
    return {
      available: false,
      fallbackUsed: true,
      z: normalizedFallback,
      reason: capability.reason,
      source: capability.source,
      zoneId: null,
      sampledAt,
    };
  }
  const sampler = getTerrainHeightSampler(terrain);
  const sample = sampler.sample(x, y);
  if (!sample) {
    return {
      available: false,
      fallbackUsed: true,
      z: normalizedFallback,
      reason: 'out-of-bounds',
      source: capability.source,
      zoneId: capability.zoneId,
      sampledAt,
    };
  }
  return {
    available: true,
    fallbackUsed: false,
    z: sample.z,
    raw: sample.raw,
    reason: null,
    source: sample.source,
    evidenceLevel: sample.evidenceLevel,
    zoneId: sample.zoneId,
    x: sample.x,
    y: sample.y,
    gridX: sample.gridX,
    gridY: sample.gridY,
    cellX: sample.cellX,
    cellY: sample.cellY,
    fractionX: sample.fractionX,
    fractionY: sample.fractionY,
    sampledAt,
  };
}

export function sampleAuthoritativeGroundElevation(
  worldOrTerrain,
  x,
  y,
  options = {},
) {
  return sampleAuthoritativeTerrainHeight(worldOrTerrain, x, y, options).z;
}

export function auditSpawnTerrainAlignment({
  terrain,
  spawnGroups = [],
  zoneId = terrain?.id ?? null,
  outlierThreshold = 100,
  sampleLimit = 20,
} = {}) {
  const capability = terrainHeightCapability(terrain);
  if (!capability.supported) {
    return {
      zoneId: zoneId === null ? null : String(zoneId),
      terrainAvailable: false,
      terrainCollisionAvailable: false,
      groups: 0,
      groupsWithMobs: 0,
      compared: 0,
      reason: capability.reason,
    };
  }
  const sampler = getTerrainHeightSampler(terrain);
  const stats = {
    compared: 0,
    exact: 0,
    within1: 0,
    within10: 0,
    over10: 0,
    overOutlierThreshold: 0,
    nonFiniteTableZ: 0,
    nonFiniteTerrainZ: 0,
    forbiddenCenters: 0,
    sumAbsoluteDelta: 0,
    maxAbsoluteDelta: 0,
  };
  let groupsWithMobs = 0;
  let activeCompared = 0;
  let activeWithin1 = 0;
  let activeOverOutlierThreshold = 0;
  const outliers = [];
  for (const group of spawnGroups) {
    const hasMobs = Array.isArray(group?.mobs) && group.mobs.length > 0;
    if (hasMobs) groupsWithMobs += 1;
    const tableZ = Number(group?.z);
    const x = Number(group?.localX);
    const y = Number(group?.localY);
    if (!Number.isFinite(tableZ)) {
      stats.nonFiniteTableZ += 1;
      continue;
    }
    const boundary = sampler.inBounds(x, y);
    const sample = boundary ? sampler.sample(x, y) : null;
    if (!sample || !Number.isFinite(sample.z)) {
      stats.nonFiniteTerrainZ += 1;
      continue;
    }
    stats.compared += 1;
    if (hasMobs) activeCompared += 1;
    if (isTerrainForbidden(terrain, x, y)) {
      stats.forbiddenCenters += 1;
    }
    const delta = sample.z - tableZ;
    const absoluteDelta = Math.abs(delta);
    stats.sumAbsoluteDelta += absoluteDelta;
    if (absoluteDelta > stats.maxAbsoluteDelta) {
      stats.maxAbsoluteDelta = absoluteDelta;
    }
    if (absoluteDelta <= 1e-6) stats.exact += 1;
    if (absoluteDelta <= 1) {
      stats.within1 += 1;
      if (hasMobs) activeWithin1 += 1;
    } else if (absoluteDelta <= 10) {
      stats.within10 += 1;
    } else {
      stats.over10 += 1;
    }
    if (absoluteDelta > outlierThreshold) {
      stats.overOutlierThreshold += 1;
      if (hasMobs) activeOverOutlierThreshold += 1;
    }
    if (absoluteDelta > 10) {
      outliers.push({
        groupId: group.id,
        x,
        y,
        tableZ,
        terrainZ: sample.z,
        delta,
        absoluteDelta,
        radius: Number(group.radius) || 0,
        hasMobs,
      });
    }
  }
  outliers.sort((left, right) => (
    right.absoluteDelta - left.absoluteDelta
    || Number(left.groupId) - Number(right.groupId)
  ));
  return {
    zoneId: zoneId === null ? capability.zoneId : String(zoneId),
    terrainAvailable: true,
    terrainCollisionAvailable: capability.registered,
    source: capability.source,
    evidenceLevel: capability.evidenceLevel,
    groups: spawnGroups.length,
    groupsWithMobs,
    compared: stats.compared,
    exact: stats.exact,
    within1: stats.within1,
    within10: stats.within10,
    over10: stats.over10,
    overOutlierThreshold: stats.overOutlierThreshold,
    nonFiniteTableZ: stats.nonFiniteTableZ,
    nonFiniteTerrainZ: stats.nonFiniteTerrainZ,
    forbiddenCenters: stats.forbiddenCenters,
    meanAbsoluteDelta: stats.compared === 0
      ? null
      : stats.sumAbsoluteDelta / stats.compared,
    maxAbsoluteDelta: stats.compared === 0 ? null : stats.maxAbsoluteDelta,
    activeGroups: {
      compared: activeCompared,
      within1: activeWithin1,
      overOutlierThreshold: activeOverOutlierThreshold,
    },
    outliers: outliers.slice(0, Math.max(0, sampleLimit)),
  };
}
