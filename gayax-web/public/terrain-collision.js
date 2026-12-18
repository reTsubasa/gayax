export const TERRAIN_COLLISION_ENCODING = 'terrain-forbidden-rle-v1';
export const TERRAIN_COLLISION_SOURCE = 'server-tinfo-0x80';
export const TERRAIN_MOVEMENT_AUTHORITY_SCHEMA =
  'gayax-terrain-movement-authority-v1';
export const TERRAIN_MOVEMENT_AUTHORITY_SOURCE =
  'server-tinfo-0x80-axis-separated-v1';
export const TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE = Object.freeze({
  terrainCollision: Object.freeze({
    source: TERRAIN_COLLISION_SOURCE,
    encoding: TERRAIN_COLLISION_ENCODING,
    mask: 0x80,
    evidenceLevel: 'A',
  }),
  terrainHeight: Object.freeze({
    source: 'server-zoned-height-bilinear-v1',
    evidenceLevel: 'A',
  }),
  horizontalMovement: Object.freeze({
    strategy: 'axis-separated-x-then-y',
    evidenceLevel: 'A-current-web-contract',
  }),
  verticalLanding: Object.freeze({
    predicate: 'ground > predictedZ',
    evidenceLevel: 'A-original-client-RR-W006F',
  }),
  slopeDiagnostic: Object.freeze({
    source: 'original-client-FUN_00581850-diagnostic-v1',
    appliedToMovement: false,
    headingSemantics: 'B-inferred-not-authoritative',
  }),
  applied: Object.freeze({
    worldBoundsAndObstacles: true,
    terrainForbiddenRle: true,
    axisSeparatedXThenY: true,
    clientPredictionParity: true,
    bilinearTerrainHeight: true,
    strictGroundGreaterThanPredictedZ: true,
  }),
  notApplied: Object.freeze({
    slopeSpeedOrSupport: true,
    auxiliarySurfacesFOrW: true,
    supportReturnCodes: true,
    threeProbeSweepAndSideSlip: true,
    triangleMeshCollision: true,
    staticNifProxy0x85: true,
    originalDynamicBridgeStepWallGoldenTrajectories: true,
  }),
});

export function roundHalfEven(value) {
  const lower = Math.floor(value);
  const fraction = value - lower;
  if (fraction < 0.5) return lower;
  if (fraction > 0.5) return lower + 1;
  return lower % 2 === 0 ? lower : lower + 1;
}

export function terrainTileIndex(terrain, localX, localY) {
  if (
    !terrain
    || !Number.isFinite(terrain.mapWidth)
    || !Number.isFinite(terrain.mapHeight)
    || !Number.isInteger(terrain.width)
    || !Number.isInteger(terrain.height)
    || terrain.mapWidth <= 0
    || terrain.mapHeight <= 0
    || terrain.width <= 0
    || terrain.height <= 0
    || !Number.isFinite(localX)
    || !Number.isFinite(localY)
    || localX < 0
    || localY < 0
    || localX > terrain.mapWidth
    || localY > terrain.mapHeight
  ) {
    return null;
  }
  const x = roundHalfEven((localX * terrain.width) / terrain.mapWidth);
  const y = roundHalfEven((localY * terrain.height) / terrain.mapHeight);
  if (x < 0 || y < 0 || x >= terrain.width || y >= terrain.height) {
    return null;
  }
  return { x, y, offset: y * terrain.width + x };
}

export function encodeTerrainForbiddenRle(terrain, isForbidden) {
  if (
    !terrain
    || !Number.isInteger(terrain.width)
    || !Number.isInteger(terrain.height)
    || terrain.width < 1
    || terrain.height < 1
    || !Number.isFinite(terrain.mapWidth)
    || !Number.isFinite(terrain.mapHeight)
    || terrain.mapWidth <= 0
    || terrain.mapHeight <= 0
  ) {
    throw new TypeError('无法为无效地形生成禁止格快照');
  }
  if (typeof isForbidden !== 'function') {
    throw new TypeError('禁止格快照需要 isForbidden 回调');
  }
  const tileCount = terrain.width * terrain.height;
  if (!Number.isSafeInteger(tileCount)) {
    throw new RangeError('地形格数量超出安全整数范围');
  }

  const initialForbidden = Boolean(isForbidden(0, 0));
  let current = initialForbidden;
  let runLength = 1;
  let forbiddenCount = initialForbidden ? 1 : 0;
  const runs = [];
  for (let y = 0; y < terrain.height; y += 1) {
    for (let x = 0; x < terrain.width; x += 1) {
      if (y === 0 && x === 0) continue;
      const forbidden = Boolean(isForbidden(x, y));
      if (forbidden) forbiddenCount += 1;
      if (forbidden === current) {
        runLength += 1;
        continue;
      }
      runs.push(runLength);
      current = forbidden;
      runLength = 1;
    }
  }
  runs.push(runLength);
  return Object.freeze({
    encoding: TERRAIN_COLLISION_ENCODING,
    source: TERRAIN_COLLISION_SOURCE,
    width: terrain.width,
    height: terrain.height,
    mapWidth: terrain.mapWidth,
    mapHeight: terrain.mapHeight,
    initialForbidden,
    forbiddenCount,
    runs: Object.freeze(runs),
  });
}

const collisionIndexCache = new WeakMap();

function collisionIndex(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  if (collisionIndexCache.has(snapshot)) {
    return collisionIndexCache.get(snapshot);
  }
  let index = null;
  try {
    if (
      snapshot.encoding !== TERRAIN_COLLISION_ENCODING
      || snapshot.source !== TERRAIN_COLLISION_SOURCE
      || !Number.isSafeInteger(snapshot.width)
      || !Number.isSafeInteger(snapshot.height)
      || snapshot.width < 1
      || snapshot.height < 1
      || !Number.isFinite(snapshot.mapWidth)
      || !Number.isFinite(snapshot.mapHeight)
      || snapshot.mapWidth <= 0
      || snapshot.mapHeight <= 0
      || typeof snapshot.initialForbidden !== 'boolean'
      || !Number.isSafeInteger(snapshot.forbiddenCount)
      || snapshot.forbiddenCount < 0
      || !Array.isArray(snapshot.runs)
      || snapshot.runs.length === 0
    ) {
      throw new TypeError('terrain collision snapshot metadata is invalid');
    }
    const tileCount = snapshot.width * snapshot.height;
    const ends = new Uint32Array(snapshot.runs.length);
    let total = 0;
    let forbiddenCount = 0;
    let current = snapshot.initialForbidden;
    for (let run = 0; run < snapshot.runs.length; run += 1) {
      const length = snapshot.runs[run];
      if (!Number.isSafeInteger(length) || length < 1) {
        throw new TypeError('terrain collision run length is invalid');
      }
      total += length;
      if (total > tileCount) {
        throw new RangeError('terrain collision runs exceed tile count');
      }
      ends[run] = total;
      if (current) forbiddenCount += length;
      current = !current;
    }
    if (total !== tileCount || forbiddenCount !== snapshot.forbiddenCount) {
      throw new RangeError('terrain collision runs do not match tile count');
    }
    index = {
      ends,
      initialForbidden: snapshot.initialForbidden,
    };
  } catch {
    index = null;
  }
  collisionIndexCache.set(snapshot, index);
  return index;
}

export function isTerrainCollisionSnapshotUsable(snapshot) {
  return collisionIndex(snapshot) !== null;
}

export function isTerrainCollisionForbidden(snapshot, localX, localY) {
  const index = collisionIndex(snapshot);
  if (!index) return false;
  const tile = terrainTileIndex(snapshot, localX, localY);
  if (!tile) return true;
  let low = 0;
  let high = index.ends.length - 1;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (tile.offset < index.ends[middle]) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }
  return low % 2 === 0
    ? index.initialForbidden
    : !index.initialForbidden;
}

export function terrainCollisionSnapshotSummary(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  return {
    encoding: snapshot.encoding ?? null,
    source: snapshot.source ?? null,
    width: snapshot.width ?? null,
    height: snapshot.height ?? null,
    mapWidth: snapshot.mapWidth ?? null,
    mapHeight: snapshot.mapHeight ?? null,
    forbiddenCount: snapshot.forbiddenCount ?? null,
    runCount: Array.isArray(snapshot.runs) ? snapshot.runs.length : null,
    usable: isTerrainCollisionSnapshotUsable(snapshot),
  };
}

export function terrainMovementAuthorityCapability(snapshot) {
  const summary = terrainCollisionSnapshotSummary(snapshot);
  return {
    schema: TERRAIN_MOVEMENT_AUTHORITY_SCHEMA,
    source: TERRAIN_MOVEMENT_AUTHORITY_SOURCE,
    ready: summary?.usable === true,
    snapshot: summary,
    applied: { ...TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE.applied },
    notApplied: { ...TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE.notApplied },
    evidence: TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE,
    evidenceLevel:
      'A-current-web-contract; A-original-client-vertical-predicate; '
      + 'B-original-client-heading-semantics',
  };
}
