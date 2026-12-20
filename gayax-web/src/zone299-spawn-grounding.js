import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(MODULE_DIR, '..');

export const ZONE_299_SPAWN_GROUNDING_SCHEMA =
  'gayax.zone299-spawn-grounding.v1';
export const ZONE_299_SPAWN_GROUNDING_SOURCE =
  'server-make-npc-radius-water-terrain-e205-v1';
export const ZONE_299_PARENT_ZONE_ID = 299;
export const ZONE_299_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const ZONE_299_TILE_WORLD_SIZE = 7.8125;
export const ZONE_299_HEIGHT_OFFSET = 10000;
export const ZONE_299_HEIGHT_DIVISOR = 20;
export const ZONE_299_TILE_CENTER = 3.90625;
export const ZONE_299_TILE_ROUND = 0.5;
export const ZONE_299_HEIGHT_COLUMNS = 2561;
export const ZONE_299_HEIGHT_ROWS = 1537;
export const ZONE_299_TINFO_COLUMNS = 2560;
export const ZONE_299_TINFO_ROWS = 1536;
export const ZONE_299_HEIGHT_LAST_ROW = 1536;
export const ZONE_299_TINFO_LAST_ROW = 1535;

export const ZONE_299_PARENT_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});

export const ZONE_299_CHILD_SPECS = Object.freeze([
  Object.freeze({
    zoneId: 200,
    localRect: Object.freeze({ x: 0, y: 4500, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([0, 576]),
  }),
  Object.freeze({
    zoneId: 201,
    localRect: Object.freeze({ x: 15000, y: 7000, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([1920, 896]),
  }),
  Object.freeze({
    zoneId: 202,
    localRect: Object.freeze({ x: 15000, y: 2000, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([1920, 256]),
  }),
  Object.freeze({
    zoneId: 203,
    localRect: Object.freeze({ x: 10000, y: 0, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([1280, 0]),
  }),
  Object.freeze({
    zoneId: 204,
    localRect: Object.freeze({ x: 5000, y: 2000, width: 5000, height: 5000 }),
    baseParentTile: Object.freeze([640, 256]),
  }),
]);

export const ZONE_299_SPAWN_SOURCE_PINS = Object.freeze({
  sceneManifest: Object.freeze({
    relativePath: 'imports/gayax-zone299-scene.json',
    bytes: 15421331,
    sha256:
      '5fa74873030e1420da47d1a60f5cdfd095d9ab6d833a32ae7b97ad88feda3cab',
  }),
  height: Object.freeze({
    relativePath: 'imports/gayax-server/zoned/height299.raw',
    bytes: 7872514,
    sha256:
      '4ca3dd51963ec822e74e7a856a2a38d0e6b9a489bdd79a7a2c0d3b8145a7e968',
  }),
  tinfo: Object.freeze({
    relativePath: 'imports/gayax-server/zoned/tinfo299.raw',
    bytes: 3932160,
    sha256:
      '670fe17232af8aecba5f92ef839de11b41b0908c51c4e00857ef1455c4a33c71',
  }),
});

export const ZONE_299_E205_FIXTURE_GROUP_IDS = Object.freeze([
  2991921,
  2993594,
  2990000,
  2993318,
  2993357,
  2993358,
]);

export const ZONE_299_DOOR_OBJECT_SPAWN_IDS = Object.freeze([
  29933180,
  29933570,
  29933580,
]);

export const ZONE_299_E205_EXPECTED_GROUPS = Object.freeze({
  2991921: Object.freeze({
    sourceZoneId: 202,
    x: 11308.5,
    y: 6569.91015625,
    z: -110.4530029296875,
    localX: 15308.5,
    localY: 5569.91015625,
    radius: 150,
    type: 'SPAWN_NPC',
  }),
  2993594: Object.freeze({
    sourceZoneId: 204,
    x: 2138.2900390625,
    y: 7284.41015625,
    z: -126.375,
    localX: 6138.2900390625,
    localY: 6284.41015625,
    radius: 0,
    type: 'SPAWN_NPC',
  }),
  2990000: Object.freeze({
    sourceZoneId: 200,
    x: -2253.719970703125,
    y: 6073.08984375,
    z: 158.48899841308594,
    localX: 1746.280029296875,
    localY: 5073.08984375,
    radius: 100,
    type: 'SPAWN_NPC',
  }),
  2993318: Object.freeze({
    sourceZoneId: 204,
    x: 3848.929931640625,
    y: 3402,
    z: 0,
    localX: 7848.929931640625,
    localY: 2402,
    radius: 60,
    type: 'SPAWN_NPC',
  }),
  2993357: Object.freeze({
    sourceZoneId: 204,
    x: 5778.75,
    y: 4427.81982421875,
    z: 0,
    localX: 9778.75,
    localY: 3427.81982421875,
    radius: 50,
    type: 'SPAWN_NPC',
  }),
  2993358: Object.freeze({
    sourceZoneId: 204,
    x: 5804.7001953125,
    y: 4387.31005859375,
    z: 0,
    localX: 9804.7001953125,
    localY: 3387.31005859375,
    radius: 50,
    type: 'SPAWN_NPC',
  }),
});

export const ZONE_299_E205_EXPECTED_DOORS = Object.freeze({
  29933180: Object.freeze({
    spawnGroupId: 2993318,
    objectId: 204000,
    name: '人类',
  }),
  29933570: Object.freeze({
    spawnGroupId: 2993357,
    objectId: 204001,
    name: '其他国家5',
  }),
  29933580: Object.freeze({
    spawnGroupId: 2993358,
    objectId: 204002,
    name: '人类',
  }),
});

export const ZONE_299_SPAWN_RUNTIME_OPEN = Object.freeze([
  'radius-positive-final-xy-rng-and-rejection-order',
  'x87-round-half-tie-and-fpu-control-word',
  'double-to-wire-float-rounding-and-live-d3d8-frame',
  'door-event-runtime-conversion-collision-and-visibility',
  'runtime-tinfo-cell-plus-2-blocker-lifecycle',
]);

export class Zone299SpawnGroundingError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'Zone299SpawnGroundingError';
    this.code = code;
    this.details = details;
  }
}

function fail(code, message, details = {}) {
  throw new Zone299SpawnGroundingError(code, message, details);
}

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function deepFreeze(value) {
  if (
    ArrayBuffer.isView(value)
    || value instanceof ArrayBuffer
  ) {
    return value;
  }
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }
  for (const entry of Object.values(value)) deepFreeze(entry);
  return Object.freeze(value);
}

function asBuffer(value, label) {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  }
  fail(
    'ZONE299_SPAWN_SOURCE_INVALID',
    `Zone 299 出生权威源 ${label} 必须是 Buffer`,
  );
}

function assertSourceBuffer({
  value,
  label,
  bytes,
  hash,
}) {
  const buffer = asBuffer(value, label);
  if (buffer.length !== bytes) {
    fail(
      'ZONE299_SPAWN_SOURCE_HASH_MISMATCH',
      `Zone 299 出生权威源 ${label} 字节数漂移`,
      { label, expected: bytes, actual: buffer.length },
    );
  }
  const actualHash = sha256(buffer);
  if (actualHash !== hash) {
    fail(
      'ZONE299_SPAWN_SOURCE_HASH_MISMATCH',
      `Zone 299 出生权威源 ${label} SHA-256 漂移`,
      { label, expected: hash, actual: actualHash },
    );
  }
  return buffer;
}

function defaultSourcePath(relativePath) {
  return path.join(PROJECT_ROOT, ...relativePath.split('/'));
}

function readSourceFile(filePath, label) {
  try {
    return fs.readFileSync(filePath);
  } catch (error) {
    fail(
      'ZONE299_SPAWN_SOURCE_MISSING',
      `无法读取 Zone 299 出生权威源 ${label}`,
      {
        label,
        path: filePath,
        cause: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export function resolveZone299SpawnSourcePaths(options = {}) {
  return deepFreeze({
    sceneManifest: path.resolve(
      options.sceneManifestPath
        ?? process.env.GAYAX_ZONE299_SCENE_MANIFEST_PATH
        ?? defaultSourcePath(ZONE_299_SPAWN_SOURCE_PINS.sceneManifest.relativePath),
    ),
    height: path.resolve(
      options.heightPath
        ?? process.env.GAYAX_ZONE299_HEIGHT_PATH
        ?? defaultSourcePath(ZONE_299_SPAWN_SOURCE_PINS.height.relativePath),
    ),
    tinfo: path.resolve(
      options.tinfoPath
        ?? process.env.GAYAX_ZONE299_TINFO_PATH
        ?? defaultSourcePath(ZONE_299_SPAWN_SOURCE_PINS.tinfo.relativePath),
    ),
  });
}

export function loadZone299SpawnGroundingBuffers(options = {}) {
  const paths = resolveZone299SpawnSourcePaths(options);
  return deepFreeze({
    paths,
    sceneManifestBuffer: readSourceFile(paths.sceneManifest, 'sceneManifest'),
    heightBuffer: readSourceFile(paths.height, 'height'),
    tinfoBuffer: readSourceFile(paths.tinfo, 'tinfo'),
  });
}

function requireFinite(value, label) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      `${label} 必须是有限数值`,
      { value },
    );
  }
  return numeric;
}

function requireInteger(value, label) {
  if (!Number.isSafeInteger(value)) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      `${label} 必须是安全整数`,
      { value },
    );
  }
  return value;
}

function validateSourceManifest(manifest) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      'Zone 299 场景清单必须是对象',
    );
  }
  if (manifest.schema !== 'gayax.import.zone299-scene.v1') {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      'Zone 299 场景清单 schema 不匹配',
      { actual: manifest.schema },
    );
  }
  if (Number(manifest.zone?.id) !== ZONE_299_PARENT_ZONE_ID) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      'Zone 299 场景清单父区 ID 不匹配',
    );
  }
  const sourceZoneIds = manifest.zone?.sourceZoneIds;
  const expectedZoneIds = ZONE_299_CHILD_SPECS.map((spec) => spec.zoneId);
  if (
    !Array.isArray(sourceZoneIds)
    || sourceZoneIds.length !== expectedZoneIds.length
    || sourceZoneIds.some((value, index) => value !== expectedZoneIds[index])
  ) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      'Zone 299 五个子区身份漂移',
      { actual: sourceZoneIds },
    );
  }
  const groups = manifest.spawns?.groupIndex;
  const objects = manifest.spawns?.objectSpawns?.records;
  if (!Array.isArray(groups) || groups.length !== 3865) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      'Zone 299 SpawnGroup 索引数量漂移',
      { actual: Array.isArray(groups) ? groups.length : null },
    );
  }
  if (!Array.isArray(objects) || objects.length !== 390) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      'Zone 299 ObjectSpawn 数量漂移',
      { actual: Array.isArray(objects) ? objects.length : null },
    );
  }
}

function sameNumber(actual, expected) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= 1e-9;
}

function validateFrozenSamples(manifest) {
  const groupsById = new Map(
    manifest.spawns.groupIndex.map((group) => [group.id, group]),
  );
  const objectsById = new Map(
    manifest.spawns.objectSpawns.records.map((record) => [record.id, record]),
  );
  for (const [rawId, expected] of Object.entries(
    ZONE_299_E205_EXPECTED_GROUPS,
  )) {
    const id = Number(rawId);
    const group = groupsById.get(id);
    if (
      !group
      || group.sourceZoneId !== expected.sourceZoneId
      || group.type !== expected.type
      || !sameNumber(group.x, expected.x)
      || !sameNumber(group.y, expected.y)
      || !sameNumber(group.z, expected.z)
      || !sameNumber(group.localX, expected.localX)
      || !sameNumber(group.localY, expected.localY)
      || !sameNumber(group.radius, expected.radius)
    ) {
      fail(
        'ZONE299_SPAWN_SOURCE_INVALID',
        `E205 冻结 SpawnGroup ${id} 漂移`,
        { actual: group ?? null, expected },
      );
    }
  }
  for (const [rawId, expected] of Object.entries(
    ZONE_299_E205_EXPECTED_DOORS,
  )) {
    const id = Number(rawId);
    const record = objectsById.get(id);
    if (
      !record
      || record.SpawnGroupId !== expected.spawnGroupId
      || record.ObjectId !== expected.objectId
      || record.object?.categoryLabel !== 'door'
      || record.spawnGroup?.id !== expected.spawnGroupId
      || record.spawnGroup?.z !== 0
    ) {
      fail(
        'ZONE299_SPAWN_SOURCE_INVALID',
        `E205 冻结 door ObjectSpawn ${id} 漂移`,
        { actual: record ?? null, expected },
      );
    }
  }
  return { groupsById, objectsById };
}

function childForParentLocal(parentLocalX, parentLocalY) {
  return ZONE_299_CHILD_SPECS.find((spec) => (
    parentLocalX >= spec.localRect.x
    && parentLocalX <= spec.localRect.x + spec.localRect.width
    && parentLocalY >= spec.localRect.y
    && parentLocalY <= spec.localRect.y + spec.localRect.height
  )) ?? null;
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function parentLocalToWorld(parentLocalX, parentLocalY) {
  return deepFreeze({
    x: requireFinite(parentLocalX, 'parentLocalX')
      + ZONE_299_PARENT_BOUNDS.minX,
    y: requireFinite(parentLocalY, 'parentLocalY')
      + ZONE_299_PARENT_BOUNDS.minY,
  });
}

export function classifyTinfoByte(value) {
  requireInteger(value, 'tinfoByte');
  if (value < 0 || value > 255) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      'tinfoByte 必须在 0..255',
      { value },
    );
  }
  return Object.freeze({
    byte: value,
    lowThreeBits: value & 7,
    isWater: (value & 7) === 5,
    isForbidden: (value & 0x80) !== 0,
  });
}

export function isBlockingSpawnFlags(flagsWord) {
  requireInteger(flagsWord, 'flagsWord');
  const signed16 = (flagsWord << 16) >> 16;
  const shifted = signed16 >> 1;
  return shifted === 1 || shifted === 2;
}

export function applyRelocateSpawnOnTinfo({
  hasTinfo,
  spawnFlags,
  blockerCount = 0,
  position = null,
} = {}) {
  requireInteger(blockerCount, 'blockerCount');
  if (blockerCount < 0 || blockerCount > 255) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      'blockerCount 必须是 uint8',
      { blockerCount },
    );
  }
  const blocking = isBlockingSpawnFlags(spawnFlags);
  const increment = Boolean(hasTinfo) && blocking ? 1 : 0;
  return deepFreeze({
    increment,
    blockerCountBefore: blockerCount,
    blockerCountAfter: (blockerCount + increment) & 0xff,
    branch: !hasTinfo
      ? 'no-tinfo-no-increment'
      : blocking
        ? 'blocking-spawn-increment-runtime-tinfo-cell-plus-2'
        : 'non-blocking-spawn-no-increment',
    xyzMutation: false,
    position: position === null ? null : {
      x: requireFinite(position.x, 'position.x'),
      y: requireFinite(position.y, 'position.y'),
      z: requireFinite(position.z, 'position.z'),
    },
  });
}

export function scaleClientSpawnPosition(position) {
  const x = requireFinite(position?.x, 'position.x');
  const y = requireFinite(position?.y, 'position.y');
  const z = requireFinite(position?.z, 'position.z');
  return deepFreeze({
    scale: ZONE_299_CLIENT_UNITS_PER_WORLD_UNIT,
    position: {
      x: x * ZONE_299_CLIENT_UNITS_PER_WORLD_UNIT,
      y: y * ZONE_299_CLIENT_UNITS_PER_WORLD_UNIT,
      z: z * ZONE_299_CLIENT_UNITS_PER_WORLD_UNIT,
    },
    terrainSnapApplied: false,
    stateToRendererCopy: 'xyz-unchanged',
    wireRoundingStatus: 'open-live-double-to-float-capture',
  });
}

function sampleParentTerrain(context, worldX, worldY) {
  const x = requireFinite(worldX, 'worldX');
  const y = requireFinite(worldY, 'worldY');
  const parentLocalX = x - ZONE_299_PARENT_BOUNDS.minX;
  const parentLocalY = y - ZONE_299_PARENT_BOUNDS.minY;
  if (
    parentLocalX < 0
    || parentLocalX > ZONE_299_PARENT_BOUNDS.width
    || parentLocalY < 0
    || parentLocalY > ZONE_299_PARENT_BOUNDS.height
  ) {
    fail(
      'ZONE299_SPAWN_FINAL_OUT_OF_BOUNDS',
      'Zone 299 出生采样点超出父区边界',
      { worldX: x, worldY: y },
    );
  }
  const child = childForParentLocal(parentLocalX, parentLocalY);
  if (!child) {
    fail(
      'ZONE299_SPAWN_FINAL_OUT_OF_BOUNDS',
      'Zone 299 出生采样点位于五个已证明子区之外',
      { worldX: x, worldY: y, parentLocalX, parentLocalY },
    );
  }
  const childLocalX = parentLocalX - child.localRect.x;
  const childLocalY = parentLocalY - child.localRect.y;
  const gridX = childLocalX / ZONE_299_TILE_WORLD_SIZE;
  const gridY = childLocalY / ZONE_299_TILE_WORLD_SIZE;
  const x0 = clamp(Math.floor(gridX), 0, 640);
  const y0 = clamp(Math.floor(gridY), 0, 640);
  const x1 = clamp(x0 + 1, 0, 640);
  const y1 = clamp(y0 + 1, 0, 640);
  const fractionX = gridX - x0;
  const fractionY = gridY - y0;
  const readHeight = (vertexX, vertexY) => {
    const parentTileX = child.baseParentTile[0] + vertexX;
    const parentTileY = child.baseParentTile[1] + vertexY;
    const rawRow = ZONE_299_HEIGHT_LAST_ROW - parentTileY;
    const offset = (
      rawRow * ZONE_299_HEIGHT_COLUMNS + parentTileX
    ) * 2;
    return context.heightBuffer.readUInt16LE(offset);
  };
  const h00 = readHeight(x0, y0);
  const h10 = readHeight(x1, y0);
  const h01 = readHeight(x0, y1);
  const h11 = readHeight(x1, y1);
  const interpolatedRaw =
    h00 * (1 - fractionX) * (1 - fractionY)
    + h10 * fractionX * (1 - fractionY)
    + h01 * (1 - fractionX) * fractionY
    + h11 * fractionX * fractionY;
  const terrainZ =
    (interpolatedRaw - ZONE_299_HEIGHT_OFFSET)
    / ZONE_299_HEIGHT_DIVISOR;
  const tileX = clamp(
    Math.trunc(
      ZONE_299_TILE_ROUND
      + (parentLocalX - ZONE_299_TILE_CENTER) / ZONE_299_TILE_WORLD_SIZE,
    ),
    0,
    ZONE_299_TINFO_COLUMNS - 1,
  );
  const tileY = clamp(
    Math.trunc(
      ZONE_299_TILE_ROUND
      + (parentLocalY - ZONE_299_TILE_CENTER) / ZONE_299_TILE_WORLD_SIZE,
    ),
    0,
    ZONE_299_TINFO_ROWS - 1,
  );
  const tinfoRawRow = ZONE_299_TINFO_LAST_ROW - tileY;
  const tinfoOffset = tinfoRawRow * ZONE_299_TINFO_COLUMNS + tileX;
  const tinfoByte = context.tinfoBuffer.readUInt8(tinfoOffset);
  const tinfo = {
    tileX,
    tileY,
    rawRow: tinfoRawRow,
    rawColumn: tileX,
    offset: tinfoOffset,
    ...classifyTinfoByte(tinfoByte),
  };
  return {
    world: { x, y },
    parentLocal: { x: parentLocalX, y: parentLocalY },
    childZoneId: child.zoneId,
    childLocal: { x: childLocalX, y: childLocalY },
    grid: {
      x: gridX,
      y: gridY,
      x0,
      y0,
      x1,
      y1,
      fractionX,
      fractionY,
    },
    corners: [h00, h10, h01, h11],
    interpolatedRaw,
    terrainZ,
    tinfo,
  };
}

function normalizeRoundedRadius(group, options) {
  if (options?.roundedRadius !== undefined) {
    return {
      roundedRadius: requireInteger(options.roundedRadius, 'roundedRadius'),
      status: 'explicit-rounded-input',
      roundingResidualOpen: false,
    };
  }
  const radius = requireFinite(group.radius, 'group.radius');
  if (!Number.isInteger(radius)) {
    fail(
      'ZONE299_SPAWN_RADIUS_ROUNDING_OPEN',
      '非整数半径的 x87 ROUND 语义尚未闭合，必须显式传入 roundedRadius',
      { radius },
    );
  }
  return {
    roundedRadius: radius,
    status: 'integer-radius-exact',
    roundingResidualOpen: false,
  };
}

function normalizePointInput(value) {
  if (Array.isArray(value) && value.length === 2) {
    return {
      x: requireFinite(value[0], 'finalXY[0]'),
      y: requireFinite(value[1], 'finalXY[1]'),
    };
  }
  if (value && typeof value === 'object') {
    return {
      x: requireFinite(value.x, 'finalXY.x'),
      y: requireFinite(value.y, 'finalXY.y'),
    };
  }
  fail(
    'ZONE299_SPAWN_SOURCE_INVALID',
    'finalXY 必须是 [x, y] 或 {x, y}',
    { value },
  );
}

function normalizeGroupInput(group) {
  if (!group || typeof group !== 'object') {
    fail(
      'ZONE299_SPAWN_GROUP_INVALID',
      'Zone 299 SpawnGroup 必须是对象',
    );
  }
  const groupId = requireInteger(
    group.id ?? group.groupId ?? group.SpawnGroupID,
    'groupId',
  );
  return {
    groupId,
    x: requireFinite(group.x, 'group.x'),
    y: requireFinite(group.y, 'group.y'),
    z: requireFinite(group.z, 'group.z'),
    radius: requireFinite(group.radius, 'group.radius'),
    type: String(group.type ?? group.typeLabel ?? ''),
  };
}

function resolveNpcSpawnWithContext(context, rawGroup, options = {}) {
  const group = normalizeGroupInput(rawGroup);
  const radiusResolution = normalizeRoundedRadius(rawGroup, options);
  const roundedRadius = radiusResolution.roundedRadius;
  const hasHeightmap = options.hasHeightmap === undefined
    ? true
    : Boolean(options.hasHeightmap);
  const includeCenterDiagnostic =
    options.includeCenterDiagnostic !== false;
  let centerDiagnostic = null;
  if (includeCenterDiagnostic) {
    try {
      centerDiagnostic = sampleParentTerrain(context, group.x, group.y);
    } catch (error) {
      if (error?.code !== 'ZONE299_SPAWN_FINAL_OUT_OF_BOUNDS') throw error;
    }
  }
  const base = {
    schema: ZONE_299_SPAWN_GROUNDING_SCHEMA,
    source: ZONE_299_SPAWN_GROUNDING_SOURCE,
    kind: 'npc-spawn',
    groupId: group.groupId,
    stored: { x: group.x, y: group.y, z: group.z },
    roundedRadius,
    radiusResolution,
    hasHeightmap,
    centerDiagnostic,
    runtimeOpen: ZONE_299_SPAWN_RUNTIME_OPEN,
  };
  if (roundedRadius <= 0) {
    return deepFreeze({
      ...base,
      branch: 'radius-zero-preserve-table-z',
      finalXY: null,
      z: group.z,
      position: { x: group.x, y: group.y, z: group.z },
      terrainZ: null,
      tinfo: null,
      terrainSampled: false,
      waterTested: false,
      resolved: true,
    });
  }
  const finalPoint = options.finalXY !== undefined
    ? normalizePointInput(options.finalXY)
    : options.evaluateAtStoredCenter === true
      ? { x: group.x, y: group.y }
      : null;
  if (!finalPoint) {
    return deepFreeze({
      ...base,
      branch: 'radius-positive-pending-final-xy',
      finalXY: null,
      z: null,
      position: null,
      terrainZ: null,
      tinfo: null,
      terrainSampled: false,
      waterTested: false,
      resolved: false,
    });
  }
  if (!hasHeightmap) {
    return deepFreeze({
      ...base,
      branch: 'radius-positive-no-heightmap-preserve-table-z',
      finalXY: finalPoint,
      z: group.z,
      position: { x: finalPoint.x, y: finalPoint.y, z: group.z },
      terrainZ: null,
      tinfo: null,
      terrainSampled: false,
      waterTested: false,
      resolved: true,
    });
  }
  const finalSample = sampleParentTerrain(
    context,
    finalPoint.x,
    finalPoint.y,
  );
  if (finalSample.tinfo.isWater) {
    return deepFreeze({
      ...base,
      branch: 'radius-positive-water-preserve-table-z',
      finalXY: finalPoint,
      z: group.z,
      position: { x: finalPoint.x, y: finalPoint.y, z: group.z },
      terrainZ: finalSample.terrainZ,
      tinfo: finalSample.tinfo,
      finalSample,
      terrainSampled: false,
      waterTested: true,
      resolved: true,
    });
  }
  return deepFreeze({
    ...base,
    branch: 'radius-positive-land-sample-terrain-z',
    finalXY: finalPoint,
    z: finalSample.terrainZ,
    position: {
      x: finalPoint.x,
      y: finalPoint.y,
      z: finalSample.terrainZ,
    },
    terrainZ: finalSample.terrainZ,
    tinfo: finalSample.tinfo,
    finalSample,
    terrainSampled: true,
    waterTested: true,
    resolved: true,
  });
}

function normalizeObjectSpawnInput(context, rawRecord) {
  if (!rawRecord || typeof rawRecord !== 'object') {
    fail(
      'ZONE299_SPAWN_OBJECT_INVALID',
      'Zone 299 ObjectSpawn 必须是对象',
    );
  }
  const objectSpawnId = requireInteger(
    rawRecord.id ?? rawRecord.ObjectSpawnId,
    'objectSpawnId',
  );
  const spawnGroupId = requireInteger(
    rawRecord.SpawnGroupId ?? rawRecord.spawnGroupId
      ?? rawRecord.spawnGroup?.id,
    'spawnGroupId',
  );
  const embeddedGroup = rawRecord.spawnGroup;
  const indexedGroup = context.groupsById.get(spawnGroupId);
  if (!embeddedGroup || !indexedGroup) {
    fail(
      'ZONE299_SPAWN_OBJECT_INVALID',
      `ObjectSpawn ${objectSpawnId} 缺少 SpawnGroup ${spawnGroupId}`,
    );
  }
  const x = requireFinite(embeddedGroup.x, 'spawnGroup.x');
  const y = requireFinite(embeddedGroup.y, 'spawnGroup.y');
  const z = requireFinite(embeddedGroup.z, 'spawnGroup.z');
  if (
    !sameNumber(x, indexedGroup.x)
    || !sameNumber(y, indexedGroup.y)
    || !sameNumber(z, indexedGroup.z)
  ) {
    fail(
      'ZONE299_SPAWN_OBJECT_INVALID',
      `ObjectSpawn ${objectSpawnId} 内嵌坐标与 SpawnGroup 索引漂移`,
    );
  }
  return {
    objectSpawnId,
    spawnGroupId,
    objectId: requireInteger(
      rawRecord.ObjectId ?? rawRecord.objectId,
      'objectId',
    ),
    x,
    y,
    z,
    categoryLabel: String(
      rawRecord.object?.categoryLabel
        ?? rawRecord.objectCategory
        ?? '',
    ),
    groupTypeCode: Number(embeddedGroup.type ?? 0),
    groupTypeLabel: String(
      embeddedGroup.typeLabel ?? rawRecord.spawnGroup?.typeLabel ?? '',
    ),
    eventId: Number(embeddedGroup.eventId ?? 0),
  };
}

function resolveObjectSpawnWithContext(context, rawRecord) {
  const record = normalizeObjectSpawnInput(context, rawRecord);
  const doorBacked = (
    record.categoryLabel === 'door'
    || ZONE_299_DOOR_OBJECT_SPAWN_IDS.includes(record.objectSpawnId)
  );
  const position = { x: record.x, y: record.y, z: record.z };
  return deepFreeze({
    schema: ZONE_299_SPAWN_GROUNDING_SCHEMA,
    source: ZONE_299_SPAWN_GROUNDING_SOURCE,
    kind: doorBacked ? 'door-object-spawn' : 'object-spawn',
    objectSpawnId: record.objectSpawnId,
    spawnGroupId: record.spawnGroupId,
    objectId: record.objectId,
    categoryLabel: record.categoryLabel || null,
    branch: 'object-path-preserve-table-z',
    position,
    clientPresentation: scaleClientSpawnPosition(position),
    radiusTested: false,
    heightmapTested: false,
    waterTested: false,
    terrainSampled: false,
    resolved: true,
    doorRuntime: doorBacked
      ? {
          rawGroupTypeCode: record.groupTypeCode,
          rawGroupTypeLabel: record.groupTypeLabel,
          eventId: record.eventId,
          eventRuntimeStatus: 'open',
          collisionRuntimeStatus: 'open',
          visibilityRuntimeStatus: 'open',
          webApplyAllowed: false,
        }
      : null,
    runtimeOpen: ZONE_299_SPAWN_RUNTIME_OPEN,
  });
}

function expectedCenterDiagnostics() {
  return {
    2991921: {
      terrainZ: 311.7260632000004,
      tinfoByte: 255,
      tinfoOffset: 2108839,
      childZoneId: 202,
      forbidden: true,
      water: false,
    },
    2993594: {
      terrainZ: -253.9,
      tinfoByte: 16,
      tinfoOffset: 1872145,
      childZoneId: 204,
      forbidden: false,
      water: false,
    },
    2990000: {
      terrainZ: 158.48853908437505,
      tinfoByte: 0,
      tinfoOffset: 2268383,
      childZoneId: 200,
      forbidden: false,
      water: false,
    },
  };
}

function near(actual, expected, tolerance = 1e-6) {
  return Number.isFinite(actual)
    && Math.abs(actual - expected) <= tolerance;
}

function createFixtureAudit(authority) {
  const center = expectedCenterDiagnostics();
  const assertions = [];
  const check = (id, pass, actual, expected) => {
    assertions.push(deepFreeze({ id, pass: Boolean(pass), actual, expected }));
  };
  const frozenGroup = authority.getFixtureGroup(2991921);
  const resolvedRadiusZero = authority.resolveNpcSpawnById(2993594);
  check(
    'zone299-e205-radius-zero-preserves-table-z',
    resolvedRadiusZero.z === -126.375
      && resolvedRadiusZero.branch === 'radius-zero-preserve-table-z',
    { z: resolvedRadiusZero.z, branch: resolvedRadiusZero.branch },
    { z: -126.375, branch: 'radius-zero-preserve-table-z' },
  );
  check(
    'zone299-e205-radius-zero-center-diagnostic',
    near(resolvedRadiusZero.centerDiagnostic?.terrainZ, -253.9)
      && resolvedRadiusZero.centerDiagnostic?.tinfo?.byte === 16
      && resolvedRadiusZero.centerDiagnostic?.tinfo?.offset === 1872145,
    resolvedRadiusZero.centerDiagnostic,
    { terrainZ: -253.9, tinfoByte: 16, tinfoOffset: 1872145 },
  );
  for (const id of [2991921, 2990000]) {
    const pending = authority.resolveNpcSpawnById(id);
    const conditional = authority.resolveNpcSpawnById(id, {
      evaluateAtStoredCenter: true,
    });
    const wanted = center[id];
    check(
      `zone299-e205-${id}-pending-final-xy`,
      pending.branch === 'radius-positive-pending-final-xy'
        && pending.z === null
        && pending.resolved === false,
      { branch: pending.branch, z: pending.z, resolved: pending.resolved },
      {
        branch: 'radius-positive-pending-final-xy',
        z: null,
        resolved: false,
      },
    );
    check(
      `zone299-e205-${id}-center-diagnostic`,
      near(conditional.centerDiagnostic?.terrainZ, wanted.terrainZ)
        && conditional.centerDiagnostic?.tinfo?.byte === wanted.tinfoByte
        && conditional.centerDiagnostic?.tinfo?.offset === wanted.tinfoOffset
        && conditional.centerDiagnostic?.childZoneId === wanted.childZoneId
        && conditional.centerDiagnostic?.tinfo?.isForbidden === wanted.forbidden
        && conditional.centerDiagnostic?.tinfo?.isWater === wanted.water,
      conditional.centerDiagnostic,
      wanted,
    );
  }
  check(
    'zone299-e205-fixture-group-count',
    authority.listFixtureGroupIds().length === 6,
    authority.listFixtureGroupIds(),
    ZONE_299_E205_FIXTURE_GROUP_IDS,
  );
  for (const objectSpawnId of ZONE_299_DOOR_OBJECT_SPAWN_IDS) {
    const resolved = authority.resolveObjectSpawnById(objectSpawnId);
    check(
      `zone299-e205-door-${objectSpawnId}-preserves-z`,
      resolved.kind === 'door-object-spawn'
        && resolved.position.z === 0
        && resolved.branch === 'object-path-preserve-table-z'
        && resolved.terrainSampled === false
        && resolved.doorRuntime?.eventRuntimeStatus === 'open'
        && resolved.doorRuntime?.webApplyAllowed === false,
      resolved,
      {
        kind: 'door-object-spawn',
        z: 0,
        branch: 'object-path-preserve-table-z',
      },
    );
  }
  check(
    'zone299-e205-water-forbid-blocker-separated',
    classifyTinfoByte(255).isForbidden === true
      && classifyTinfoByte(255).isWater === false
      && classifyTinfoByte(5).isWater === true
      && applyRelocateSpawnOnTinfo({
        hasTinfo: true,
        spawnFlags: 4,
        blockerCount: 255,
      }).blockerCountAfter === 0
      && isBlockingSpawnFlags(1) === false
      && isBlockingSpawnFlags(2) === true,
    {
      byte255: classifyTinfoByte(255),
      byte5: classifyTinfoByte(5),
      blocker255Flags4: applyRelocateSpawnOnTinfo({
        hasTinfo: true,
        spawnFlags: 4,
        blockerCount: 255,
      }),
    },
    {
      forbiddenIsNotWater: true,
      waterLow3Equals5: true,
      blockerWrapsUint8: true,
    },
  );
  check(
    'zone299-e205-client-scale-20-no-terrain-snap',
    scaleClientSpawnPosition({ x: 1, y: 2, z: 3 }).position.x === 20
      && scaleClientSpawnPosition({ x: 1, y: 2, z: 3 }).position.z === 60
      && scaleClientSpawnPosition({ x: 1, y: 2, z: 3 })
        .terrainSnapApplied === false,
    scaleClientSpawnPosition({ x: 1, y: 2, z: 3 }),
    { scale: 20, terrainSnapApplied: false },
  );
  check(
    'zone299-e205-radius-positive-no-heightmap',
    authority.resolveNpcSpawn(frozenGroup, {
      finalXY: [frozenGroup.x, frozenGroup.y],
      hasHeightmap: false,
    }).branch === 'radius-positive-no-heightmap-preserve-table-z',
    authority.resolveNpcSpawn(frozenGroup, {
      finalXY: [frozenGroup.x, frozenGroup.y],
      hasHeightmap: false,
    }).branch,
    'radius-positive-no-heightmap-preserve-table-z',
  );
  for (const spec of ZONE_299_CHILD_SPECS) {
    const world = parentLocalToWorld(
      spec.localRect.x + spec.localRect.width / 2,
      spec.localRect.y + spec.localRect.height / 2,
    );
    const sample = authority.sampleParentTerrain(world.x, world.y);
    check(
      `zone299-e205-child-${spec.zoneId}-coordinate-owner`,
      sample.childZoneId === spec.zoneId
        && Number.isFinite(sample.terrainZ)
        && sample.tinfo.isWater === ((sample.tinfo.byte & 7) === 5),
      sample,
      { childZoneId: spec.zoneId },
    );
  }
  const passed = assertions.filter((entry) => entry.pass).length;
  return deepFreeze({
    schema: ZONE_299_SPAWN_GROUNDING_SCHEMA,
    passed,
    failed: assertions.length - passed,
    total: assertions.length,
    assertions,
  });
}

export function createZone299SpawnGroundingFromBuffers({
  sceneManifestBuffer,
  heightBuffer,
  tinfoBuffer,
} = {}) {
  const manifestBytes = assertSourceBuffer({
    value: sceneManifestBuffer,
    label: 'sceneManifest',
    bytes: ZONE_299_SPAWN_SOURCE_PINS.sceneManifest.bytes,
    hash: ZONE_299_SPAWN_SOURCE_PINS.sceneManifest.sha256,
  });
  const heights = assertSourceBuffer({
    value: heightBuffer,
    label: 'height',
    bytes: ZONE_299_SPAWN_SOURCE_PINS.height.bytes,
    hash: ZONE_299_SPAWN_SOURCE_PINS.height.sha256,
  });
  const tinfo = assertSourceBuffer({
    value: tinfoBuffer,
    label: 'tinfo',
    bytes: ZONE_299_SPAWN_SOURCE_PINS.tinfo.bytes,
    hash: ZONE_299_SPAWN_SOURCE_PINS.tinfo.sha256,
  });
  let manifest;
  try {
    manifest = JSON.parse(manifestBytes.toString('utf8'));
  } catch (error) {
    fail(
      'ZONE299_SPAWN_SOURCE_INVALID',
      'Zone 299 场景清单不是有效 JSON',
      { cause: error instanceof Error ? error.message : String(error) },
    );
  }
  validateSourceManifest(manifest);
  const { groupsById, objectsById } = validateFrozenSamples(manifest);
  const context = {
    heightBuffer: heights,
    tinfoBuffer: tinfo,
    groupsById,
    objectsById,
  };
  const sourcePins = deepFreeze({
    sceneManifest: ZONE_299_SPAWN_SOURCE_PINS.sceneManifest,
    height: ZONE_299_SPAWN_SOURCE_PINS.height,
    tinfo: ZONE_299_SPAWN_SOURCE_PINS.tinfo,
  });
  let cachedAudit = null;
  const authority = {
    getSourcePins() {
      return sourcePins;
    },
    getSummary() {
      return deepFreeze({
        schema: ZONE_299_SPAWN_GROUNDING_SCHEMA,
        source: ZONE_299_SPAWN_GROUNDING_SOURCE,
        zoneId: ZONE_299_PARENT_ZONE_ID,
        sourceZoneIds: ZONE_299_CHILD_SPECS.map((spec) => spec.zoneId),
        sourcePins,
        fixtureGroupIds: ZONE_299_E205_FIXTURE_GROUP_IDS,
        doorObjectSpawnIds: ZONE_299_DOOR_OBJECT_SPAWN_IDS,
        runtimeOpen: ZONE_299_SPAWN_RUNTIME_OPEN,
        originalParityClaimed: false,
        runtimeClaim: false,
      });
    },
    sampleParentTerrain(worldX, worldY) {
      return deepFreeze(sampleParentTerrain(context, worldX, worldY));
    },
    getFixtureGroup(groupId) {
      const group = groupsById.get(Number(groupId));
      if (!group) {
        fail(
          'ZONE299_SPAWN_FIXTURE_NOT_FOUND',
          `未找到 SpawnGroup ${groupId}`,
          { groupId },
        );
      }
      return deepFreeze(structuredClone(group));
    },
    listFixtureGroupIds() {
      return ZONE_299_E205_FIXTURE_GROUP_IDS;
    },
    resolveNpcSpawn(group, options = {}) {
      return resolveNpcSpawnWithContext(context, group, options);
    },
    resolveNpcSpawnById(groupId, options = {}) {
      const group = groupsById.get(Number(groupId));
      if (!group) {
        fail(
          'ZONE299_SPAWN_FIXTURE_NOT_FOUND',
          `未找到 SpawnGroup ${groupId}`,
          { groupId },
        );
      }
      return resolveNpcSpawnWithContext(context, group, options);
    },
    resolveObjectSpawn(record) {
      return resolveObjectSpawnWithContext(context, record);
    },
    resolveObjectSpawnById(objectSpawnId) {
      const record = objectsById.get(Number(objectSpawnId));
      if (!record) {
        fail(
          'ZONE299_SPAWN_FIXTURE_NOT_FOUND',
          `未找到 ObjectSpawn ${objectSpawnId}`,
          { objectSpawnId },
        );
      }
      return resolveObjectSpawnWithContext(context, record);
    },
    verifyFixtures() {
      cachedAudit ??= createFixtureAudit(authority);
      return cachedAudit;
    },
    getE205FixtureSnapshot() {
      const groups = ZONE_299_E205_FIXTURE_GROUP_IDS.map((groupId) => {
        const pendingOrResolved = authority.resolveNpcSpawnById(groupId);
        const conditionalAtStoredCenter = authority.resolveNpcSpawnById(
          groupId,
          { evaluateAtStoredCenter: true },
        );
        return deepFreeze({
          groupId,
          isDoorBackedGroup: ZONE_299_DOOR_OBJECT_SPAWN_IDS.some(
            (objectSpawnId) => (
              ZONE_299_E205_EXPECTED_DOORS[objectSpawnId].spawnGroupId
              === groupId
            ),
          ),
          npcInitialPath: pendingOrResolved,
          conditionalAtStoredCenter,
        });
      });
      const objectSpawns = ZONE_299_DOOR_OBJECT_SPAWN_IDS.map(
        (objectSpawnId) => authority.resolveObjectSpawnById(objectSpawnId),
      );
      return deepFreeze({
        schema: ZONE_299_SPAWN_GROUNDING_SCHEMA,
        source: ZONE_299_SPAWN_GROUNDING_SOURCE,
        groups,
        objectSpawns,
        runtimeOpen: ZONE_299_SPAWN_RUNTIME_OPEN,
        originalParityClaimed: false,
      });
    },
  };
  return Object.freeze(authority);
}

export function createZone299SpawnGrounding(options = {}) {
  const buffers = loadZone299SpawnGroundingBuffers(options);
  return createZone299SpawnGroundingFromBuffers({
    sceneManifestBuffer: buffers.sceneManifestBuffer,
    heightBuffer: buffers.heightBuffer,
    tinfoBuffer: buffers.tinfoBuffer,
  });
}
