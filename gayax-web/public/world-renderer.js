import {
  GAYAX_CAMERA_SPEC,
  GAYAX_HORIZONTAL_FOV,
  cameraOrbitOffset,
  clampCameraPitch,
  horizontalFovToVerticalFov,
  mat4LookAt,
  mat4Multiply,
  mat4PerspectiveHorizontal,
  ndcToScreen,
  normalizeAngle,
  projectPoint,
  resolveCameraOrbitCollision,
} from './camera-math.js';
import {
  TERRAIN_HEIGHT_BASE,
  TERRAIN_HEIGHT_SCALE,
  TERRAIN_PATCH_TILE_CELLS,
  TERRAIN_PATCH_VERTICES_PER_SIDE,
  decodeTerrainPatch,
  sampleTerrainPatchElevation,
} from './terrain-patch-codec.js';
import {
  decodeCharacterModelPackage,
  decodeFloat32ArrayBase64,
  decodeUint16ArrayBase64,
} from './character-mesh-format.js';
import {
  analyzeEnvironmentRawNifStatePackage,
} from './environment-nif-state.js';
import {
  CHARACTER_FACE_RUNTIME_SOURCE,
  CHARACTER_FACE_TEXTURE_BASE_PATH,
  characterFaceTextureUrl,
  isCharacterFacePrimitive,
  resolveCharacterFaceSelection,
} from './character-face-format.js';
import {
  buildSkeletalPose,
  buildSkeletalPoseInto,
  computePalettePlanInto,
  convertNifRowMatrixToWebglMatrix,
  createPrimitivePalettePlan,
  createSkeletalSamplingScratch,
  prepareSkeletalAnimation,
} from './skeletal-animation.js';
export { buildSkeletalPoseInto };
import {
  VILLAGE_PROP_MESH_BASE_PATH,
  VILLAGE_PROP_TEXTURE_BASE_PATH,
  buildVillagePropModelMatrix,
  resolveVillagePropRenderState,
  villagePropMeshUrl,
  villagePropTextureUrl,
} from './village-prop-format.js';
import {
  INTERIOR_SCENE_CAMERA_MIN_DISTANCE,
  INTERIOR_SCENE_CAMERA_SAFETY_MARGIN,
  buildInteriorSceneCameraBvh,
  interiorSceneCameraBvhSummary,
  resolveInteriorSceneCameraOrbit,
} from './interior-scene-camera.js';
import {
  createCameraFollowState,
  resetCameraFollow,
  stepCameraFollow,
} from './movement-feel.js';
import {
  CLIENT_DETAIL_DECAL_LAYER_COUNT,
  CLIENT_DETAIL_MAX_SOURCE_LAYERS,
  buildClientDetailDataTextures,
  buildClientDetailRectData as buildClientDetailRuntimeRectData,
  buildCompressedTextureArrayPayload,
  inspectClientDetailDds,
  mapClientDetailTextureLayers,
  resolveClientDetailRuntimeLayers,
} from './client-detail-runtime.js';
import { buildTerrainPatchBounds } from './terrain-culling.js';
import {
  NIF_UV_IDENTITY_TRANSFORM,
  createNifRuntimeAnimationIndex,
  evaluateNifPrimitiveRuntime,
} from './nif-controller-runtime.js';
import {
  ETC_ZONE_TEXTURE_NAME_PATTERN,
  getEtcZoneSceneIdentity,
  resolveEtcZoneSceneAssetId,
} from './etc-zone-identity.js';
import {
  RF_W064_PORTAL1_FORGED_RENDERABLE_REASON,
  RF_W064_PORTAL1_MODEL_ID,
  RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
  assertPortal1MetadataOnlyPackage,
  isRfW064Portal1ModelId,
} from './rf-w064-portal1-direct-gate-contract.js';

export {
  VILLAGE_PROP_MESH_BASE_PATH,
  VILLAGE_PROP_TEXTURE_BASE_PATH,
};
export {
  CHARACTER_FACE_RUNTIME_SOURCE,
  CHARACTER_FACE_TEXTURE_BASE_PATH,
  characterFaceTextureUrl,
} from './character-face-format.js';

export const TERRAIN_READY_RADIUS = 1;
export const TERRAIN_STREAM_RADIUS = 3;
export const TERRAIN_CACHE_LIMIT = 96;
export const TERRAIN_PATCH_CONCURRENCY = 2;
export const TERRAIN_PREPARATION_YIELD_MS = 4;
export const MAX_ACTOR_INSTANCES = 640;
export const ACTOR_ANIMATION_CACHE_LIMIT = MAX_ACTOR_INSTANCES;
export const ACTOR_ANIMATION_CACHE_TTL_MS = 120_000;
export const MAX_WEBGL_RENDER_PIXELS = 3_600_000;
export const HIGH_DPI_ANTIALIAS_DPR = 1.5;
export const MAX_MSAA_RENDER_PIXELS = 1_200_000;
export const STREAMING_SCAN_INTERVAL_MS = 100;
export const CHARACTER_PRELOAD_MAINTENANCE_MS = 200;
export const ENVIRONMENT_PRELOAD_MAINTENANCE_MS = 250;
export const VEGETATION_PRELOAD_MAINTENANCE_MS = 350;
export const SCATTER_PRELOAD_MAINTENANCE_MS = 500;
export const MODEL_DECODE_CONCURRENCY = 1;
export const GPU_UPLOAD_MAX_MODELS_PER_FRAME = 1;
export const CHARACTER_ASSET_MAINTENANCE_LIMIT = 2;
export const ENVIRONMENT_PRELOAD_MAINTENANCE_LIMIT = 2;
export const VEGETATION_PRELOAD_MAINTENANCE_LIMIT = 3;
export const SCATTER_PRELOAD_MAINTENANCE_LIMIT = 4;
export const EQUIPMENT_FOCUS_SPEC = Object.freeze({
  distance: 300,
  pitch: 0.14,
  heightOffset: 145,
});
export const CHARACTER_MODEL_BASE_PATH = '/api/character-assets/models';
export const CHARACTER_TEXTURE_BASE_PATH = '/api/character-assets/textures';
export const CHARACTER_ANIMATION_BASE_PATH = '/api/character-assets/animations';
export const APPEARANCE_TEXTURE_BASE_PATH = '/api/appearance-assets/textures';
export const APPEARANCE_MESH_BASE_PATH = '/api/appearance-assets/meshes';
export const PORTAL_MODEL_BASE_PATH = '/api/portal-assets/meshes';
export const PORTAL_TEXTURE_BASE_PATH = '/api/portal-assets/textures';
export const ETC_ZONE_MODEL_BASE_PATH = '/api/etc-zone-assets/zones';
export const ETC_ZONE_TEXTURE_BASE_PATH = '/api/etc-zone-assets/textures';
export const ENVIRONMENT_MODEL_BASE_PATH = '/api/environment-assets/meshes';
export const ENVIRONMENT_TEXTURE_BASE_PATH = '/api/environment-assets/textures';
export const ENVIRONMENT_MESH_PACKAGE_FORMAT = 'gayax-environment-mesh-v1';
export const WORLD_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const WORLD_CLIENT_UNIT_SCALE = 1 / WORLD_CLIENT_UNITS_PER_WORLD_UNIT;
export const ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const CLIENT_MAP_LAYER_BLEND_WIDTH = 220;
export const WATER_RUNTIME_SCHEMA =
  'gayax-rf-w031-water-runtime-renderer-v1';
export const WATER_RUNTIME_MANIFEST_URL = '/api/water-assets/manifest';
export const WATER_RUNTIME_MANIFEST_SCHEMA =
  'gayax-rf-w025-water-runtime-assets-v1-manifest';
export const WATER_RUNTIME_ZONE_SCHEMA =
  'gayax-rf-w025-water-runtime-assets-v1-zone';
export const WATER_RUNTIME_COORDINATE_CONVERSION =
  'nif(x,y,z) -> webgl(x/20,z/20,+y/20)';
const WATER_RUNTIME_NIF_ID_PATTERN = /^w\d{3}$/u;
const WATER_RUNTIME_TEXTURE_FILE_PATTERN = /^w\d{3}_\d{2}\.png$/u;
const WATER_RUNTIME_SCENE_URL_PATTERN =
  /^\/api\/water-assets\/scenes\/(w\d{3})\.json$/u;
const WATER_RUNTIME_NIF_URL_PATTERN =
  /^\/api\/water-assets\/nifs\/(w\d{3})\.nif$/u;
const WATER_RUNTIME_TEXTURE_URL_PATTERN =
  /^\/api\/water-assets\/textures\/(w\d{3}_\d{2})\.png$/u;
const WATER_RUNTIME_ZONE_URL_PATTERN =
  /^\/api\/water-assets\/zones\/(\d{3})$/u;
const WATER_RUNTIME_ZONE299_PRESERVED_PARTIAL_NIF_IDS = new Set([
  'w202',
  'w203',
]);

function waterRuntimeError(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  Object.assign(error, details);
  return error;
}

function serializeWaterRuntimeError(error) {
  return {
    code: error?.code ?? 'WATER_RUNTIME_ERROR',
    message: String(error?.message ?? error ?? 'unknown-water-runtime-error'),
    status: Number.isFinite(Number(error?.status)) ? Number(error.status) : null,
  };
}

function finiteNullable(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function buildWaterRuntimePlacementMetrics({
  placement,
  eligible,
  clippingPolicy,
}) {
  return {
    overlapWidth: finiteNullable(placement?.overlapWidth),
    overlapHeight: finiteNullable(placement?.overlapHeight),
    overlapArea: finiteNullable(placement?.overlapArea),
    outsideArea: finiteNullable(placement?.outsideArea),
    outsideRatio: finiteNullable(placement?.outsideRatio),
    outsideWidth: finiteNullable(placement?.outsideWidth),
    outsideHeight: finiteNullable(placement?.outsideHeight),
    boundaryContactOnly: Boolean(placement?.boundaryContactOnly),
    boundaryToleranceApplied: Boolean(placement?.boundaryToleranceApplied),
    requestEligible: Boolean(eligible),
    geometryClipped: false,
    clippingPolicy:
      clippingPolicy ?? 'unresolved-runtime-not-implemented',
  };
}

function normalizeWaterRuntimeBounds(bounds) {
  if (!bounds || typeof bounds !== 'object') {
    throw waterRuntimeError(
      'WATER_RUNTIME_ZONE_BOUNDS_INVALID',
      '水体区域缺少 modern zone bounds',
    );
  }
  const normalized = {
    minX: finiteNullable(bounds.minX),
    minY: finiteNullable(bounds.minY),
    maxX: finiteNullable(bounds.maxX),
    maxY: finiteNullable(bounds.maxY),
    width: finiteNullable(bounds.width),
    height: finiteNullable(bounds.height),
  };
  if (
    Object.values(normalized).some((value) => value === null)
    || normalized.maxX <= normalized.minX
    || normalized.maxY <= normalized.minY
    || normalized.width !== normalized.maxX - normalized.minX
    || normalized.height !== normalized.maxY - normalized.minY
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_ZONE_BOUNDS_INVALID',
      '水体区域 modern zone bounds 无效',
    );
  }
  return normalized;
}

function sameWaterRuntimeBounds(left, right) {
  return Boolean(
    left
    && right
    && ['minX', 'minY', 'maxX', 'maxY', 'width', 'height'].every(
      (key) => Math.abs(Number(left[key]) - Number(right[key])) <= 1e-6,
    ),
  );
}

export function isWaterRuntimeAssetUrlAllowed(
  url,
  kind,
  expectedId = null,
) {
  if (
    typeof url !== 'string'
    || !url.startsWith('/api/water-assets/')
    || url.includes('?')
    || url.includes('#')
    || url.includes('%')
    || url.includes('..')
  ) {
    return false;
  }
  if (kind === 'manifest') {
    return url === WATER_RUNTIME_MANIFEST_URL
      && (expectedId === null || String(expectedId) === 'manifest');
  }
  const pattern = kind === 'zone'
    ? WATER_RUNTIME_ZONE_URL_PATTERN
    : kind === 'scene'
      ? WATER_RUNTIME_SCENE_URL_PATTERN
      : kind === 'nif'
        ? WATER_RUNTIME_NIF_URL_PATTERN
        : kind === 'texture'
          ? WATER_RUNTIME_TEXTURE_URL_PATTERN
          : null;
  if (!pattern) return false;
  const match = pattern.exec(url);
  if (!match) return false;
  if (expectedId === null) return true;
  if (kind !== 'texture') return String(expectedId) === match[1];
  const expectedTexture = String(expectedId);
  const matchedTexture = `${match[1]}.png`;
  return expectedTexture === matchedTexture || expectedTexture === match[1];
}

function isPreservedZone299PartialWaterGeometry({
  modernZoneId,
  nifId,
  placementStatus,
  requiresDynamicVerification,
}) {
  return (
    modernZoneId === 299
    && WATER_RUNTIME_ZONE299_PRESERVED_PARTIAL_NIF_IDS.has(nifId)
    && placementStatus === 'partial-outside-modern-zone'
    && requiresDynamicVerification !== true
  );
}

export function resolveWaterRuntimeZonePlan(
  world,
  { preserveZone299PartialGeometry = false } = {},
) {
  const placement = world?.waterPlacement;
  if (!placement || placement.status === 'not-applicable') {
    return {
      schema: WATER_RUNTIME_SCHEMA,
      applicable: false,
      reason: placement?.reason ?? 'zone-not-in-modern-water-catalog',
      worldId: String(world?.id ?? ''),
      modernZoneId: null,
      entries: [],
      eligibleEntries: [],
      blockedEntries: [],
      bounds: null,
      placementDiagnostics: null,
      warnings: [],
    };
  }
  if (placement.status !== 'wired-manifest-only') {
    throw waterRuntimeError(
      'WATER_RUNTIME_PLACEMENT_STATUS_INVALID',
      `Zone ${world?.id} 水体 placement 状态无效：${placement.status ?? 'missing'}`,
    );
  }
  const worldId = String(world?.id ?? '');
  const modernZoneId = Number(placement.modernZoneId);
  if (!Number.isInteger(modernZoneId) || modernZoneId !== Number(worldId)) {
    throw waterRuntimeError(
      'WATER_RUNTIME_ZONE_ID_MISMATCH',
      `水体 Zone ID 不匹配：${placement.modernZoneId} != ${worldId}`,
    );
  }
  const manifestUrl = String(placement.manifestUrl ?? '');
  const zoneUrl = String(placement.zoneUrl ?? '');
  if (!isWaterRuntimeAssetUrlAllowed(manifestUrl, 'manifest')) {
    throw waterRuntimeError(
      'WATER_RUNTIME_URL_NOT_WHITELISTED',
      `水体 manifest URL 不在白名单：${manifestUrl}`,
    );
  }
  if (!isWaterRuntimeAssetUrlAllowed(zoneUrl, 'zone', worldId)) {
    throw waterRuntimeError(
      'WATER_RUNTIME_URL_NOT_WHITELISTED',
      `水体 zone URL 不在白名单：${zoneUrl}`,
    );
  }
  const bounds = normalizeWaterRuntimeBounds(placement.bounds);
  const coordinateSystem = placement.coordinateSystem ?? {};
  if (
    coordinateSystem.conversion !== WATER_RUNTIME_COORDINATE_CONVERSION
    || Number(coordinateSystem.clientUnitsPerWorldUnit) !== 20
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_TRANSFORM_CONTRACT_INVALID',
      `Zone ${worldId} 水体坐标合同无效`,
    );
  }
  const assets = Array.isArray(placement.assets) ? placement.assets : [];
  if (
    assets.length === 0
    || assets.length !== Number(placement.nifCount)
    || assets.length !== new Set(assets.map((asset) => asset?.nifId)).size
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_PLACEMENT_ASSETS_INVALID',
      `Zone ${worldId} 水体 assets 数量无效`,
    );
  }
  const assetByNifId = new Map();
  for (const asset of assets) {
    const nifId = String(asset?.nifId ?? '');
    if (
      !WATER_RUNTIME_NIF_ID_PATTERN.test(nifId)
      || !isWaterRuntimeAssetUrlAllowed(asset.sceneUrl, 'scene', nifId)
      || !isWaterRuntimeAssetUrlAllowed(asset.nifUrl, 'nif', nifId)
    ) {
      throw waterRuntimeError(
        'WATER_RUNTIME_URL_NOT_WHITELISTED',
        `Zone ${worldId} 水体资产 URL 不在白名单：${nifId}`,
      );
    }
    assetByNifId.set(nifId, asset);
  }
  const sceneEntries = Array.isArray(world?.waterScene?.scenes)
    ? world.waterScene.scenes
    : [];
  if (
    sceneEntries.length === 0
    || sceneEntries.length !== assets.length
    || Number(world?.waterScene?.sceneCount) !== sceneEntries.length
    || Number(world?.waterScene?.uniqueNifCount) !== sceneEntries.length
    || sceneEntries.length !== new Set(
      sceneEntries.map((entry) => entry?.nifId),
    ).size
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_SCENE_PAYLOAD_INVALID',
      `Zone ${worldId} 水体场景载荷数量无效`,
    );
  }
  const entries = sceneEntries.map((sceneEntry) => {
    const nifId = String(sceneEntry?.nifId ?? '');
    const asset = assetByNifId.get(nifId);
    if (
      !asset
      || !WATER_RUNTIME_NIF_ID_PATTERN.test(nifId)
      || sceneEntry.sceneUrl !== asset.sceneUrl
      || sceneEntry.nifUrl !== asset.nifUrl
      || !isWaterRuntimeAssetUrlAllowed(sceneEntry.sceneUrl, 'scene', nifId)
      || !isWaterRuntimeAssetUrlAllowed(sceneEntry.nifUrl, 'nif', nifId)
    ) {
      throw waterRuntimeError(
        'WATER_RUNTIME_URL_NOT_WHITELISTED',
        `Zone ${worldId} 场景条目不在白名单：${nifId}`,
      );
    }
    const preservedPartialGeometry = (
      preserveZone299PartialGeometry
      && isPreservedZone299PartialWaterGeometry({
        modernZoneId,
        nifId,
        placementStatus: asset.placement?.status,
        requiresDynamicVerification: Boolean(
          placement.requiresDynamicVerification
          || asset.placement?.requiresDynamicVerification
          || sceneEntry.requiresDynamicVerification
        ),
      })
    );
    const blockReason = (
      Boolean(
        placement.requiresDynamicVerification
        || asset.requiresDynamicVerification
        || sceneEntry.requiresDynamicVerification
      )
    )
      ? 'placement-requires-dynamic-verification'
      : asset.placement?.status !== 'within-modern-zone'
        && !preservedPartialGeometry
        ? `placement-${asset.placement?.status ?? 'unverified'}`
        : null;
    const eligible = blockReason === null;
    return {
      nifId,
      family: Number(asset.family),
      sceneUrl: asset.sceneUrl,
      nifUrl: asset.nifUrl,
      placementStatus: asset.placement?.status ?? null,
      placementEvidenceGrade: asset.placement?.evidenceGrade ?? null,
      boundaryToleranceApplied: Boolean(
        asset.placement?.boundaryToleranceApplied,
      ),
      preservedPartialGeometry,
      preservationPolicy: preservedPartialGeometry
        ? 'preserve-unclipped-zone299-partial-geometry'
        : null,
      localBounds: asset.placement?.localBounds ?? null,
      sourceBounds: asset.bounds ?? null,
      eligible,
      blockReason,
      placementMetrics: buildWaterRuntimePlacementMetrics({
        placement: asset.placement,
        eligible,
        clippingPolicy: placement.clippingPolicy,
      }),
    };
  });
  const eligibleEntries = entries.filter((entry) => entry.eligible);
  const blockedEntries = entries.filter((entry) => !entry.eligible);
  const preservedPartialNifIds = entries
    .filter((entry) => entry.preservedPartialGeometry)
    .map((entry) => entry.nifId);
  const placementDiagnostics = {
    policy: preservedPartialNifIds.length > 0
      ? 'evidence-preserved-partial-geometry'
      : 'whole-family-fail-closed',
    clippingPolicy:
      placement.clippingPolicy ?? 'unresolved-runtime-not-implemented',
    geometryClipped: false,
    modernZoneGeometryClippingImplemented: false,
    preservedPartialGeometry: preservedPartialNifIds.length > 0,
    preservedPartialNifIds,
    preservationPolicy: preservedPartialNifIds.length > 0
      ? 'preserve-unclipped-zone299-partial-geometry'
      : null,
    eligibleEntryCount: eligibleEntries.length,
    blockedEntryCount: blockedEntries.length,
    blockedNifIds: blockedEntries.map((entry) => entry.nifId),
    blockReasons: [
      ...new Set(blockedEntries.map((entry) => entry.blockReason)),
    ],
    entries: entries.map((entry) => ({
      nifId: entry.nifId,
      eligible: entry.eligible,
      blockReason: entry.blockReason,
      placementStatus: entry.placementStatus,
      boundaryToleranceApplied: entry.boundaryToleranceApplied,
      preservedPartialGeometry: entry.preservedPartialGeometry,
      ...entry.placementMetrics,
    })),
  };
  return {
    schema: WATER_RUNTIME_SCHEMA,
    applicable: true,
    worldId,
    modernZoneId,
    modernZoneName: placement.modernZoneName ?? world?.name ?? null,
    loaderFamily: Number(placement.loaderFamily),
    bounds,
    coordinateSystem: {
      conversion: coordinateSystem.conversion,
      clientUnitsPerWorldUnit: 20,
      originalClientRuntimeSign:
        coordinateSystem.originalClientRuntimeSign ?? 'C-not-dynamically-verified',
      evidenceGrade: coordinateSystem.evidenceGrade ?? 'B',
    },
    manifestUrl,
    zoneUrl,
    entries,
    eligibleEntries,
    blockedEntries,
    placementDiagnostics,
    warnings: Array.isArray(placement.warnings) ? placement.warnings : [],
  };
}

function waterBytesView(input) {
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(
      input.buffer,
      input.byteOffset,
      input.byteLength,
    );
  }
  throw waterRuntimeError(
    'WATER_NIF_INPUT_INVALID',
    '水体 NIF 输入必须是 ArrayBuffer 或 TypedArray',
  );
}

function asciiString(bytes, start, length) {
  let result = '';
  for (let index = 0; index < length; index += 1) {
    result += String.fromCharCode(bytes[start + index]);
  }
  return result;
}

function decodeWaterNifBlockTable(bytesView) {
  if (bytesView.byteLength < 48) {
    throw waterRuntimeError(
      'WATER_NIF_TRUNCATED',
      `水体 NIF 过短：${bytesView.byteLength} B`,
    );
  }
  let lineEnd = -1;
  const maximumHeader = Math.min(80, bytesView.byteLength);
  for (let index = 0; index < maximumHeader; index += 1) {
    if (bytesView[index] === 0x0a) {
      lineEnd = index;
      break;
    }
  }
  if (lineEnd < 0) {
    throw waterRuntimeError(
      'WATER_NIF_HEADER_INVALID',
      '水体 NIF 缺少版本换行符',
    );
  }
  const headerLine = asciiString(bytesView, 0, lineEnd);
  if (headerLine !== 'NetImmerse File Format, Version 4.2.1.0') {
    throw waterRuntimeError(
      'WATER_NIF_HEADER_INVALID',
      `不支持的水体 NIF 头：${headerLine.slice(0, 48)}`,
    );
  }
  const magic = [
    bytesView[lineEnd + 1],
    bytesView[lineEnd + 2],
    bytesView[lineEnd + 3],
    bytesView[lineEnd + 4],
  ];
  if (
    magic[0] !== 0x00
    || magic[1] !== 0x01
    || magic[2] !== 0x02
    || magic[3] !== 0x04
  ) {
    throw waterRuntimeError(
      'WATER_NIF_HEADER_INVALID',
      '水体 NIF 魔数不匹配',
    );
  }
  const view = new DataView(
    bytesView.buffer,
    bytesView.byteOffset,
    bytesView.byteLength,
  );
  const countOffset = lineEnd + 5;
  const declaredBlockCount = view.getUint32(countOffset, true);
  if (declaredBlockCount < 1 || declaredBlockCount > 1_000_000) {
    throw waterRuntimeError(
      'WATER_NIF_HEADER_INVALID',
      `水体 NIF 块数量无效：${declaredBlockCount}`,
    );
  }
  const dataOffset = countOffset + 4;
  const hits = [];
  const seen = new Set();
  let searchFrom = dataOffset;
  while (searchFrom < bytesView.byteLength - 1) {
    const niIndex = bytesView.indexOf(0x4e, searchFrom);
    if (niIndex < 0 || niIndex + 1 >= bytesView.byteLength) break;
    searchFrom = niIndex + 2;
    if (bytesView[niIndex + 1] !== 0x69) continue;
    const blockOffset = niIndex - 4;
    if (blockOffset < dataOffset || seen.has(blockOffset)) continue;
    const typeLength = view.getUint32(blockOffset, true);
    if (
      typeLength < 3
      || typeLength > 64
      || blockOffset + 4 + typeLength > bytesView.byteLength
    ) {
      continue;
    }
    const type = asciiString(bytesView, niIndex, typeLength);
    if (!/^Ni[A-Za-z0-9_]+$/u.test(type)) continue;
    seen.add(blockOffset);
    hits.push({ offset: blockOffset, type, typeLength });
  }
  if (hits.length < declaredBlockCount) {
    throw waterRuntimeError(
      'WATER_NIF_TRUNCATED',
      `水体 NIF 块表截断：声明 ${declaredBlockCount}，扫描 ${hits.length}`,
    );
  }
  if (
    hits.length !== declaredBlockCount
    || hits[0]?.offset !== dataOffset
  ) {
    throw waterRuntimeError(
      'WATER_NIF_BLOCK_TABLE_INVALID',
      `水体 NIF 块表无效：声明 ${declaredBlockCount}，扫描 ${hits.length}`,
    );
  }
  const blocks = hits.map((hit, index) => {
    const endOffset = hits[index + 1]?.offset ?? bytesView.byteLength;
    return {
      index,
      type: hit.type,
      offset: hit.offset,
      endOffset,
      bodyOffset: hit.offset + 4 + hit.typeLength,
      byteLength: endOffset - hit.offset,
    };
  });
  return {
    headerLine,
    declaredBlockCount,
    dataOffset,
    blocks,
  };
}

function createWaterNifReader(view, start, end, blockIndex) {
  let offset = start;
  const need = (length, label) => {
    if (
      !Number.isInteger(length)
      || length < 0
      || offset + length > end
    ) {
      throw waterRuntimeError(
        'WATER_NIF_TRUNCATED',
        `水体 NIF 块 #${blockIndex} 在 ${label} 处截断`,
      );
    }
  };
  return {
    get offset() {
      return offset;
    },
    u8(label) {
      need(1, label);
      return view.getUint8(offset++);
    },
    bool(label) {
      const value = this.u8(label);
      if (value !== 0 && value !== 1) {
        throw waterRuntimeError(
          'WATER_NIF_INVALID_GEOMETRY',
          `水体 NIF 块 #${blockIndex} ${label} 不是布尔值`,
        );
      }
      return value === 1;
    },
    u16(label) {
      need(2, label);
      const value = view.getUint16(offset, true);
      offset += 2;
      return value;
    },
    u32(label) {
      need(4, label);
      const value = view.getUint32(offset, true);
      offset += 4;
      return value;
    },
    i32(label) {
      need(4, label);
      const value = view.getInt32(offset, true);
      offset += 4;
      return value;
    },
    f32(label) {
      need(4, label);
      const value = view.getFloat32(offset, true);
      offset += 4;
      return value;
    },
    floats(count, label) {
      need(count * 4, label);
      const values = new Float32Array(count);
      for (let index = 0; index < count; index += 1) {
        values[index] = view.getFloat32(offset, true);
        offset += 4;
      }
      return values;
    },
    skip(length, label) {
      need(length, label);
      offset += length;
    },
  };
}

function parseWaterTriGeometryHead(
  bytesView,
  block,
  expectedVertexCount,
  supportedTypes,
) {
  if (!supportedTypes.includes(block.type)) {
    throw waterRuntimeError(
      'WATER_NIF_GEOMETRY_TYPE_UNSUPPORTED',
      `水体几何块类型不支持：${block.type}`,
    );
  }
  const view = new DataView(
    bytesView.buffer,
    bytesView.byteOffset,
    bytesView.byteLength,
  );
  const reader = createWaterNifReader(
    view,
    block.bodyOffset,
    block.endOffset,
    block.index,
  );
  const vertexCount = reader.u16('vertexCount');
  if (
    expectedVertexCount !== null
    && Number(expectedVertexCount) !== vertexCount
  ) {
    throw waterRuntimeError(
      'WATER_NIF_GEOMETRY_MISMATCH',
      `水体顶点数不匹配：${vertexCount} != ${expectedVertexCount}`,
    );
  }
  const hasVertices = reader.bool('hasVertices');
  if (!hasVertices) {
    throw waterRuntimeError(
      'WATER_NIF_INVALID_GEOMETRY',
      `水体块 #${block.index} 缺少顶点`,
    );
  }
  const positions = reader.floats(vertexCount * 3, 'vertices');
  if (!positions.every(Number.isFinite)) {
    throw waterRuntimeError(
      'WATER_NIF_INVALID_GEOMETRY',
      `水体块 #${block.index} 顶点含非有限值`,
    );
  }
  const hasNormals = reader.bool('hasNormals');
  if (!hasNormals) {
    throw waterRuntimeError(
      'WATER_NIF_NORMALS_MISSING',
      `水体块 #${block.index} 缺少法线`,
    );
  }
  const normals = reader.floats(vertexCount * 3, 'normals');
  if (!normals.every(Number.isFinite)) {
    throw waterRuntimeError(
      'WATER_NIF_INVALID_GEOMETRY',
      `水体块 #${block.index} 法线含非有限值`,
    );
  }
  reader.f32('boundingSphere.center.x');
  reader.f32('boundingSphere.center.y');
  reader.f32('boundingSphere.center.z');
  reader.f32('boundingSphere.radius');
  const hasVertexColors = reader.bool('hasVertexColors');
  if (hasVertexColors) {
    reader.floats(vertexCount * 4, 'vertexColors');
  }
  const dataFlags = reader.u16('dataFlags');
  const uvSetCount = dataFlags & 0x003f;
  const uvSets = [];
  for (let uvSetIndex = 0; uvSetIndex < uvSetCount; uvSetIndex += 1) {
    const uvs = reader.floats(vertexCount * 2, `uvSets[${uvSetIndex}]`);
    if (!uvs.every(Number.isFinite)) {
      throw waterRuntimeError(
        'WATER_NIF_INVALID_GEOMETRY',
        `水体块 #${block.index} UV 含非有限值`,
      );
    }
    uvSets.push(uvs);
  }
  return {
    reader,
    geometry: {
      vertexCount,
      positions,
      normals,
      uvSetCount,
      uvSets,
    },
  };
}

function parseWaterTriShapeData(bytesView, block, expectedVertexCount = null) {
  const { reader, geometry } = parseWaterTriGeometryHead(
    bytesView,
    block,
    expectedVertexCount,
    ['NiTriShapeData'],
  );
  const { vertexCount } = geometry;
  const triangleCount = reader.u16('triangleCount');
  const trianglePointCount = reader.u32('trianglePointCount');
  if (trianglePointCount !== triangleCount * 3) {
    throw waterRuntimeError(
      'WATER_NIF_INVALID_GEOMETRY',
      `水体三角索引数不匹配：${trianglePointCount} != ${triangleCount * 3}`,
    );
  }
  const indices = new Uint16Array(trianglePointCount);
  for (let index = 0; index < trianglePointCount; index += 1) {
    const vertexIndex = reader.u16(`triangles[${index}]`);
    if (vertexIndex >= vertexCount) {
      throw waterRuntimeError(
        'WATER_NIF_INVALID_GEOMETRY',
        `水体三角索引越界：${vertexIndex} >= ${vertexCount}`,
      );
    }
    indices[index] = vertexIndex;
  }
  return {
    ...geometry,
    triangleCount,
    trianglePointCount,
    indices,
  };
}

function parseWaterTriStripsData(
  bytesView,
  block,
  expectedVertexCount = null,
  expectedStripCount = null,
  expectedStripPointCount = null,
) {
  const { reader, geometry } = parseWaterTriGeometryHead(
    bytesView,
    block,
    expectedVertexCount,
    ['NiTriStripsData'],
  );
  const { vertexCount } = geometry;
  const triangleCount = reader.u16('triangleCount');
  const stripCount = reader.u16('stripCount');
  if (
    expectedStripCount !== null
    && Number(expectedStripCount) !== stripCount
  ) {
    throw waterRuntimeError(
      'WATER_NIF_GEOMETRY_MISMATCH',
      `水体条带数不匹配：${stripCount} != ${expectedStripCount}`,
    );
  }
  const stripLengths = [];
  let stripPointCount = 0;
  let expectedTriangleCount = 0;
  for (let stripIndex = 0; stripIndex < stripCount; stripIndex += 1) {
    const stripLength = reader.u16(`stripLengths[${stripIndex}]`);
    stripLengths.push(stripLength);
    stripPointCount += stripLength;
    expectedTriangleCount += Math.max(0, stripLength - 2);
  }
  if (
    expectedStripPointCount !== null
    && Number(expectedStripPointCount) !== stripPointCount
  ) {
    throw waterRuntimeError(
      'WATER_NIF_GEOMETRY_MISMATCH',
      `水体条带索引数不匹配：${stripPointCount} != ${expectedStripPointCount}`,
    );
  }
  if (expectedTriangleCount !== triangleCount) {
    throw waterRuntimeError(
      'WATER_NIF_INVALID_GEOMETRY',
      `水体条带展开三角数不匹配：${triangleCount} != ${expectedTriangleCount}`,
    );
  }
  const stripIndices = new Uint16Array(stripPointCount);
  for (let index = 0; index < stripPointCount; index += 1) {
    const vertexIndex = reader.u16(`stripIndices[${index}]`);
    if (vertexIndex >= vertexCount) {
      throw waterRuntimeError(
        'WATER_NIF_INVALID_GEOMETRY',
        `水体条带索引越界：${vertexIndex} >= ${vertexCount}`,
      );
    }
    stripIndices[index] = vertexIndex;
  }
  const trianglePointCount = triangleCount * 3;
  const indices = new Uint16Array(trianglePointCount);
  let outputOffset = 0;
  let stripOffset = 0;
  for (const stripLength of stripLengths) {
    for (let index = 0; index + 2 < stripLength; index += 1) {
      const first = stripIndices[stripOffset + index];
      const second = stripIndices[stripOffset + index + 1];
      const third = stripIndices[stripOffset + index + 2];
      if ((index & 1) === 0) {
        indices[outputOffset] = first;
        indices[outputOffset + 1] = second;
        indices[outputOffset + 2] = third;
      } else {
        indices[outputOffset] = first;
        indices[outputOffset + 1] = third;
        indices[outputOffset + 2] = second;
      }
      outputOffset += 3;
    }
    stripOffset += stripLength;
  }
  return {
    ...geometry,
    triangleCount,
    trianglePointCount,
    indices,
    stripCount,
    stripLengths,
    stripPointCount,
  };
}

function parseWaterZBufferProperty(bytesView, block) {
  if (!block || block.type !== 'NiZBufferProperty') {
    throw waterRuntimeError(
      'WATER_NIF_ZBUFFER_MISSING',
      `水体 ZBuffer 块缺失：${block?.index ?? 'missing'}`,
    );
  }
  const view = new DataView(
    bytesView.buffer,
    bytesView.byteOffset,
    bytesView.byteLength,
  );
  const reader = createWaterNifReader(
    view,
    block.bodyOffset,
    block.endOffset,
    block.index,
  );
  const nameLength = reader.u32('name.length');
  reader.skip(nameLength, 'name');
  reader.i32('extraDataRef');
  reader.i32('controllerRef');
  const flags = reader.u16('flags');
  const functionCode = reader.u32('function');
  if (flags !== 1 && flags !== 3) {
    throw waterRuntimeError(
      'WATER_NIF_ZBUFFER_FLAGS_UNSUPPORTED',
      `水体 ZBuffer flags 不支持：${flags}`,
    );
  }
  if (functionCode !== 3) {
    throw waterRuntimeError(
      'WATER_NIF_ZBUFFER_FUNCTION_UNSUPPORTED',
      `水体 ZBuffer function 不支持：${functionCode}`,
    );
  }
  return {
    blockIndex: block.index,
    flags,
    test: (flags & 0x0001) !== 0,
    write: (flags & 0x0002) !== 0,
    functionCode,
    functionName: 'LEQUAL',
    functionEnumEvidence: 'inferred-B',
  };
}

function transformWaterGeometryToZoneLocal(geometry, worldMatrix, bounds) {
  if (
    !Array.isArray(worldMatrix)
    || worldMatrix.length !== 16
    || !worldMatrix.every(Number.isFinite)
  ) {
    throw waterRuntimeError(
      'WATER_NIF_TRANSFORM_INVALID',
      '水体 shape worldMatrix 无效',
    );
  }
  const positions = new Float32Array(geometry.vertexCount * 3);
  const normals = new Float32Array(geometry.vertexCount * 3);
  const minimum = [
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
  ];
  const maximum = [
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  for (let vertexIndex = 0; vertexIndex < geometry.vertexCount; vertexIndex += 1) {
    const offset = vertexIndex * 3;
    const sourceX = geometry.positions[offset];
    const sourceY = geometry.positions[offset + 1];
    const sourceZ = geometry.positions[offset + 2];
    const nifWorldX =
      worldMatrix[0] * sourceX
      + worldMatrix[1] * sourceY
      + worldMatrix[2] * sourceZ
      + worldMatrix[3];
    const nifWorldY =
      worldMatrix[4] * sourceX
      + worldMatrix[5] * sourceY
      + worldMatrix[6] * sourceZ
      + worldMatrix[7];
    const nifWorldZ =
      worldMatrix[8] * sourceX
      + worldMatrix[9] * sourceY
      + worldMatrix[10] * sourceZ
      + worldMatrix[11];
    const x = nifWorldX / 20 - bounds.minX;
    const y = nifWorldZ / 20;
    const z = nifWorldY / 20 - bounds.minY;
    positions[offset] = x;
    positions[offset + 1] = y;
    positions[offset + 2] = z;
    minimum[0] = Math.min(minimum[0], x);
    minimum[1] = Math.min(minimum[1], y);
    minimum[2] = Math.min(minimum[2], z);
    maximum[0] = Math.max(maximum[0], x);
    maximum[1] = Math.max(maximum[1], y);
    maximum[2] = Math.max(maximum[2], z);

    const sourceNormalX = geometry.normals[offset];
    const sourceNormalY = geometry.normals[offset + 1];
    const sourceNormalZ = geometry.normals[offset + 2];
    const nifNormalX =
      worldMatrix[0] * sourceNormalX
      + worldMatrix[1] * sourceNormalY
      + worldMatrix[2] * sourceNormalZ;
    const nifNormalY =
      worldMatrix[4] * sourceNormalX
      + worldMatrix[5] * sourceNormalY
      + worldMatrix[6] * sourceNormalZ;
    const nifNormalZ =
      worldMatrix[8] * sourceNormalX
      + worldMatrix[9] * sourceNormalY
      + worldMatrix[10] * sourceNormalZ;
    const normalX = nifNormalX;
    const normalY = nifNormalZ;
    const normalZ = nifNormalY;
    const normalLength = Math.hypot(normalX, normalY, normalZ);
    if (normalLength > 1e-12) {
      normals[offset] = normalX / normalLength;
      normals[offset + 1] = normalY / normalLength;
      normals[offset + 2] = normalZ / normalLength;
    }
  }
  return {
    positions,
    normals,
    bounds: { min: minimum, max: maximum },
  };
}

function resolveWaterRuntimeBaseTexture({
  shape,
  textureWhitelist,
}) {
  const slots = Array.isArray(shape?.texturing?.slots)
    ? shape.texturing.slots
    : [];
  const baseSlot = slots.find((slot) => slot?.slot === 'base');
  if (!baseSlot) {
    throw waterRuntimeError(
      'WATER_BASE_TEXTURE_MISSING',
      `水体 shape #${shape?.blockIndex} 缺少 base 纹理槽`,
    );
  }
  const fileName = String(baseSlot.pngFileName ?? '');
  if (
    !WATER_RUNTIME_TEXTURE_FILE_PATTERN.test(fileName)
    || !textureWhitelist.has(fileName)
  ) {
    throw waterRuntimeError(
      'WATER_TEXTURE_NOT_WHITELISTED',
      `水体纹理不在白名单：${fileName}`,
    );
  }
  const uvSet = Number.isInteger(baseSlot.uvSet) ? baseSlot.uvSet : 0;
  const clampMode = Number.isInteger(baseSlot.clampMode)
    ? baseSlot.clampMode
    : 3;
  const filterMode = Number.isInteger(baseSlot.filterMode)
    ? baseSlot.filterMode
    : 2;
  const wrapS = wrapModeToGlName(clampMode);
  const filter = filterModeToGlNames(filterMode);
  const url = `/api/water-assets/textures/${fileName}`;
  if (!isWaterRuntimeAssetUrlAllowed(url, 'texture', fileName)) {
    throw waterRuntimeError(
      'WATER_RUNTIME_URL_NOT_WHITELISTED',
      `水体纹理 URL 不在白名单：${url}`,
    );
  }
  return {
    key: [
      fileName,
      wrapS,
      filter.min,
      filter.mag,
      filter.mipmap ? 'mipmap' : 'flat',
    ].join(':'),
    id: String(baseSlot.textureId ?? fileName.replace(/\.png$/u, '')),
    fileName,
    url,
    uvSet,
    clampMode,
    filterMode,
    wrapS,
    wrapT: wrapS,
    filter,
  };
}

export function buildWaterRuntimeRenderData({
  scene,
  nifBuffer,
  zoneBounds,
  textureWhitelist,
} = {}) {
  if (!scene || typeof scene !== 'object' || Array.isArray(scene)) {
    throw waterRuntimeError(
      'WATER_SCENE_METADATA_INVALID',
      '水体场景元数据缺失',
    );
  }
  const nifId = String(scene.id ?? '');
  if (
    !WATER_RUNTIME_NIF_ID_PATTERN.test(nifId)
    || scene.fileName !== `${nifId}.nif`
    || scene.category !== 'water-scene'
  ) {
    throw waterRuntimeError(
      'WATER_SCENE_METADATA_INVALID',
      `水体场景身份无效：${scene.id ?? 'missing'}`,
    );
  }
  if (
    !textureWhitelist
    || typeof textureWhitelist[Symbol.iterator] !== 'function'
  ) {
    throw waterRuntimeError(
      'WATER_TEXTURE_WHITELIST_REQUIRED',
      '水体渲染数据构建需要 canonical PNG 白名单',
    );
  }
  const allowedTextures = textureWhitelist instanceof Set
    ? textureWhitelist
    : new Set([...textureWhitelist].map(String));
  const bounds = normalizeWaterRuntimeBounds(zoneBounds);
  const bytesView = waterBytesView(nifBuffer);
  const nif = decodeWaterNifBlockTable(bytesView);
  if (
    Number(scene.summary?.blockCount) !== nif.declaredBlockCount
    || Number(scene.summary?.shapeCount) !== scene.shapes?.length
  ) {
    throw waterRuntimeError(
      'WATER_NIF_SCENE_MISMATCH',
      `水体 NIF 与场景元数据不一致：${nifId}`,
    );
  }
  const shapes = [];
  const skippedShapes = [];
  const texturesByKey = new Map();
  const residuals = new Set();
  const zBufferCache = new Map();
  let hasTransparentRawWrite = false;
  const unionMinimum = [
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
  ];
  const unionMaximum = [
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  const sceneShapes = Array.isArray(scene.shapes) ? scene.shapes : [];
  const skipShape = (shapeIndex, shape, reason, extra = {}) => {
    skippedShapes.push({
      shapeIndex,
      blockIndex: shape.blockIndex ?? null,
      geometryType: shape.geometryType ?? null,
      primitiveKind: shape.primitiveKind ?? null,
      reason,
      ...extra,
    });
    residuals.add(reason);
  };
  for (let shapeIndex = 0; shapeIndex < sceneShapes.length; shapeIndex += 1) {
    const shape = sceneShapes[shapeIndex];
    const isTriShape = shape.geometryType === 'NiTriShapeData';
    const isTriStrips = shape.geometryType === 'NiTriStripsData';
    if ((!isTriShape && !isTriStrips) || shape.primitiveKind !== 'mesh') {
      const reason = shape.geometryType === 'NiRotatingParticlesData'
        ? 'particle-evaluation-deferred'
        : 'unsupported-geometry-type';
      skipShape(shapeIndex, shape, reason, {
        sourceVertexCount: finiteNullable(shape.sourceVertexCount),
        sourceTriangleCount: finiteNullable(shape.sourceTriangleCount),
        geometryBlockIndex: finiteNullable(shape.geometryBlockIndex),
        controllerBlockIndexCount: Array.isArray(shape.controllerBlockIndices)
          ? shape.controllerBlockIndices.length
          : 0,
      });
      continue;
    }
    const geometryBlockIndex = Number(shape.geometryBlockIndex);
    const block = nif.blocks[geometryBlockIndex];
    if (!block) {
      throw waterRuntimeError(
        'WATER_NIF_GEOMETRY_MISSING',
        `水体几何块越界：${geometryBlockIndex}`,
      );
    }
    const geometry = isTriStrips
      ? parseWaterTriStripsData(
        bytesView,
        block,
        shape.sourceVertexCount,
        shape.stripCount,
        shape.stripPointCount,
      )
      : parseWaterTriShapeData(
        bytesView,
        block,
        shape.sourceVertexCount,
      );
    if (
      Number(shape.sourceTriangleCount) !== geometry.triangleCount
      || Number(shape.uvSetCount) !== geometry.uvSetCount
    ) {
      throw waterRuntimeError(
        'WATER_NIF_GEOMETRY_MISMATCH',
        `水体几何合同不匹配：${nifId}#${shape.blockIndex}`,
      );
    }
    const material = shape.material;
    const alpha = shape.alpha;
    const materialOpacity = Number(material?.alpha);
    if (
      !material
      || !Array.isArray(material.diffuse)
      || material.diffuse.length < 3
      || !material.diffuse.slice(0, 3).every(Number.isFinite)
      || !Number.isFinite(materialOpacity)
      || materialOpacity < 0
      || materialOpacity > 1
    ) {
      skipShape(shapeIndex, shape, 'material-contract-unverified');
      continue;
    }
    const sourceBlendName =
      alpha?.sourceBlendName ?? alpha?.blendSourceName ?? null;
    const destinationBlendName =
      alpha?.destinationBlendName ?? alpha?.blendDestinationName ?? null;
    const isTransparent = Boolean(alpha);
    if (isTransparent) {
      if (
        alpha.blend !== true
        || sourceBlendName !== 'SRC_ALPHA'
        || destinationBlendName !== 'ONE_MINUS_SRC_ALPHA'
        || alpha.test !== false
      ) {
        skipShape(shapeIndex, shape, 'alpha-contract-unverified');
        continue;
      }
    } else if (materialOpacity !== 1) {
      skipShape(
        shapeIndex,
        shape,
        'opaque-material-contract-unverified',
      );
      continue;
    }
    const zBufferMetadata = shape.zBuffer;
    const zBufferBlockIndex = Number(zBufferMetadata?.blockIndex);
    const zBufferFlags = Number(zBufferMetadata?.flags);
    if (
      !zBufferMetadata
      || !Number.isInteger(zBufferBlockIndex)
      || ![1, 3].includes(zBufferFlags)
    ) {
      skipShape(shapeIndex, shape, 'zbuffer-contract-unverified');
      continue;
    }
    let zBuffer = zBufferCache.get(zBufferBlockIndex);
    if (!zBuffer) {
      zBuffer = parseWaterZBufferProperty(
        bytesView,
        nif.blocks[zBufferBlockIndex],
      );
      zBufferCache.set(zBufferBlockIndex, zBuffer);
    }
    if (zBuffer.flags !== zBufferFlags || zBuffer.test !== true) {
      skipShape(shapeIndex, shape, 'zbuffer-contract-unverified');
      continue;
    }
    if (!isTransparent && zBuffer.write !== true) {
      skipShape(shapeIndex, shape, 'zbuffer-contract-unverified');
      continue;
    }
    const transformed = transformWaterGeometryToZoneLocal(
      geometry,
      shape.worldMatrix,
      bounds,
    );
    const textureSpec = resolveWaterRuntimeBaseTexture({
      shape,
      textureWhitelist: allowedTextures,
    });
    if (textureSpec.uvSet >= geometry.uvSets.length) {
      throw waterRuntimeError(
        'WATER_UV_SET_MISSING',
        `水体 shape #${shape.blockIndex} 缺少 UV${textureSpec.uvSet}`,
      );
    }
    const texture = texturesByKey.get(textureSpec.key) ?? {
      ...textureSpec,
      shapeCount: 0,
    };
    texture.shapeCount += 1;
    texturesByKey.set(texture.key, texture);
    if (
      Array.isArray(shape.uvControllerBlockIndices)
      && shape.uvControllerBlockIndices.length > 0
    ) {
      residuals.add('uv-controller-runtime-deferred');
    }
    const slots = Array.isArray(shape.texturing?.slots)
      ? shape.texturing.slots
      : [];
    if (slots.some((slot) => slot?.slot === 'detail' || slot?.slot === 'dark')) {
      residuals.add('detail-and-dark-texture-stages-deferred');
    }
    const materialKind = isTransparent ? 'alpha-blended' : 'opaque';
    const depthWrite = !isTransparent;
    if (isTransparent && zBuffer.write) hasTransparentRawWrite = true;
    for (let axis = 0; axis < 3; axis += 1) {
      unionMinimum[axis] = Math.min(
        unionMinimum[axis],
        transformed.bounds.min[axis],
      );
      unionMaximum[axis] = Math.max(
        unionMaximum[axis],
        transformed.bounds.max[axis],
      );
    }
    shapes.push({
      shapeIndex,
      blockIndex: shape.blockIndex,
      geometryBlockIndex,
      geometryType: shape.geometryType,
      name: shape.name ?? null,
      primitiveKind: shape.primitiveKind,
      vertexCount: geometry.vertexCount,
      triangleCount: geometry.triangleCount,
      trianglePointCount: geometry.trianglePointCount,
      stripCount: geometry.stripCount ?? null,
      stripPointCount: geometry.stripPointCount ?? null,
      positions: transformed.positions,
      normals: transformed.normals,
      uvs: geometry.uvSets[textureSpec.uvSet],
      indices: geometry.indices,
      bounds: transformed.bounds,
      material: {
        name: material.name ?? null,
        diffuse: material.diffuse.slice(0, 3),
        ambient: Array.isArray(material.ambient)
          ? material.ambient.slice(0, 3)
          : [0, 0, 0],
        specular: Array.isArray(material.specular)
          ? material.specular.slice(0, 3)
          : [0, 0, 0],
        emissive: Array.isArray(material.emissive)
          ? material.emissive.slice(0, 3)
          : [0, 0, 0],
        glossiness: finiteNullable(material.glossiness),
        opacity: materialOpacity,
      },
      alpha: {
        flags: isTransparent ? Number(alpha.flags) : 0,
        blend: isTransparent,
        sourceBlendName: isTransparent ? sourceBlendName : null,
        destinationBlendName: isTransparent ? destinationBlendName : null,
        test: false,
        threshold: isTransparent ? Number(alpha.threshold ?? 0) : 0,
        noSorter: isTransparent ? Boolean(alpha.noSorter) : true,
      },
      materialState: {
        kind: materialKind,
        blend: isTransparent,
        alphaTest: false,
        opacity: materialOpacity,
        depthTest: true,
        depthWrite,
        rawDepthWrite: zBuffer.write,
        depthWritePolicy: isTransparent
          ? 'w031-transparent-compat'
          : 'opaque-raw-zbuffer',
        depthFunctionCode: zBuffer.functionCode,
        depthFunctionName: zBuffer.functionName,
      },
      zBuffer: {
        ...zBuffer,
      },
      texture: textureSpec,
    });
  }
  if (
    (scene.morphControllers?.length ?? 0) > 0
    || (scene.shapes ?? []).some(
      (shape) => (shape.morphControllerBlockIndices?.length ?? 0) > 0,
    )
  ) {
    residuals.add('morph-runtime-deferred');
  }
  if (
    (scene.keyframeData ?? []).some(
      (entry) => entry?.animated === true,
    )
  ) {
    residuals.add('keyframe-runtime-deferred');
  }
  if (shapes.length > 0) {
    residuals.add('original-lighting-fog-reflection-refraction-deferred');
    residuals.add('transparent-sorting-deferred');
    residuals.add('depth-function-enum-label-inferred');
  }
  if (hasTransparentRawWrite) {
    residuals.add('transparent-depth-write-policy-deferred');
  }
  const hasBounds = shapes.length > 0;
  const vertexCount = shapes.reduce((sum, shape) => sum + shape.vertexCount, 0);
  const triangleCount = shapes.reduce(
    (sum, shape) => sum + shape.triangleCount,
    0,
  );
  const opaqueShapeCount = shapes.filter(
    (shape) => shape.materialState.kind === 'opaque',
  ).length;
  const alphaBlendedShapeCount = shapes.length - opaqueShapeCount;
  const depthWriteShapeCount = shapes.filter(
    (shape) => shape.materialState.depthWrite,
  ).length;
  const rawDepthWriteShapeCount = shapes.filter(
    (shape) => shape.materialState.rawDepthWrite,
  ).length;
  const tristripsShapeCount = shapes.filter(
    (shape) => shape.geometryType === 'NiTriStripsData',
  ).length;
  const deferredParticleShapeCount = skippedShapes.filter(
    (shape) => shape.reason === 'particle-evaluation-deferred',
  ).length;
  return {
    schema: WATER_RUNTIME_SCHEMA,
    nifId,
    family: Number(scene.placement?.loaderFamily ?? 0) || null,
    shapes,
    skippedShapes,
    textures: [...texturesByKey.values()],
    residuals: [...residuals],
    stats: {
      sourceShapeCount: sceneShapes.length,
      renderedShapeCount: shapes.length,
      skippedShapeCount: skippedShapes.length,
      vertexCount,
      triangleCount,
      materialInstanceCount: shapes.length,
      textureCount: texturesByKey.size,
      opaqueShapeCount,
      alphaBlendedShapeCount,
      depthWriteShapeCount,
      rawDepthWriteShapeCount,
      tristripsShapeCount,
      deferredParticleShapeCount,
      materialStateCounts: {
        opaque: opaqueShapeCount,
        alphaBlended: alphaBlendedShapeCount,
      },
      depthStateCounts: {
        tested: shapes.length,
        writeEnabled: depthWriteShapeCount,
        writeDisabled: shapes.length - depthWriteShapeCount,
        rawWriteRequested: rawDepthWriteShapeCount,
      },
      bounds: hasBounds
        ? { min: unionMinimum, max: unionMaximum }
        : null,
    },
  };
}

async function sha256WaterRuntimeBytes(bytes) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.digest !== 'function') {
    throw waterRuntimeError(
      'WATER_RUNTIME_CRYPTO_UNAVAILABLE',
      '当前运行环境缺少 SHA-256 校验能力',
    );
  }
  const digest = await subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('');
}

function decodeWaterRuntimeJson(bytes, label) {
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (error) {
    throw waterRuntimeError(
      'WATER_RUNTIME_JSON_INVALID',
      `${label} JSON 解码失败`,
      { cause: error },
    );
  }
}

function validateWaterRuntimeManifest(manifest) {
  if (
    manifest?.schema !== WATER_RUNTIME_MANIFEST_SCHEMA
    || Number(manifest?.schemaVersion) !== 1
    || manifest?.status !== 'ready'
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_MANIFEST_INVALID',
      '水体 manifest schema 或状态无效',
    );
  }
  const nifIds = manifest?.whitelist?.nifIds;
  const pngFileNames = manifest?.whitelist?.pngFileNames;
  if (
    !Array.isArray(nifIds)
    || !Array.isArray(pngFileNames)
    || nifIds.length !== 27
    || pngFileNames.length !== 38
    || new Set(nifIds).size !== 27
    || new Set(pngFileNames).size !== 38
    || manifest.nifs?.length !== 27
    || manifest.textures?.length !== 38
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_MANIFEST_INVALID',
      '水体 manifest 27 NIF / 38 PNG 白名单数量无效',
    );
  }
  const coordinateSystem = manifest.coordinateSystem ?? {};
  if (
    coordinateSystem.conversion !== WATER_RUNTIME_COORDINATE_CONVERSION
    || Number(coordinateSystem.clientUnitsPerWorldUnit) !== 20
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_TRANSFORM_CONTRACT_INVALID',
      '水体 manifest 坐标合同无效',
    );
  }
  const whitelistNifSet = new Set(nifIds);
  const whitelistPngSet = new Set(pngFileNames);
  for (const nif of manifest.nifs) {
    if (
      !whitelistNifSet.has(nif?.id)
      || nif.fileName !== `${nif.id}.nif`
      || !isWaterRuntimeAssetUrlAllowed(nif.nifUrl, 'nif', nif.id)
      || !isWaterRuntimeAssetUrlAllowed(nif.sceneUrl, 'scene', nif.id)
      || !Number.isInteger(Number(nif.bytes))
      || !/^[0-9a-f]{64}$/u.test(String(nif.sha256 ?? ''))
      || !/^[0-9a-f]{64}$/u.test(String(nif.sceneSha256 ?? ''))
    ) {
      throw waterRuntimeError(
        'WATER_RUNTIME_MANIFEST_INVALID',
        `水体 manifest NIF 条目无效：${nif?.id ?? 'missing'}`,
      );
    }
  }
  for (const texture of manifest.textures) {
    if (
      !whitelistPngSet.has(texture?.fileName)
      || !WATER_RUNTIME_TEXTURE_FILE_PATTERN.test(texture.fileName)
      || !isWaterRuntimeAssetUrlAllowed(
        texture.url,
        'texture',
        texture.fileName,
      )
      || !Number.isInteger(Number(texture.bytes))
      || !Number.isInteger(Number(texture.width))
      || !Number.isInteger(Number(texture.height))
      || !/^[0-9a-f]{64}$/u.test(String(texture.sha256 ?? ''))
    ) {
      throw waterRuntimeError(
        'WATER_RUNTIME_MANIFEST_INVALID',
        `水体 manifest 纹理条目无效：${texture?.fileName ?? 'missing'}`,
      );
    }
  }
}

function validateWaterRuntimeZone(zone, plan) {
  if (
    zone?.schema !== WATER_RUNTIME_ZONE_SCHEMA
    || Number(zone?.schemaVersion) !== 1
    || zone?.status !== 'ready'
    || Number(zone?.modernZoneId) !== plan.modernZoneId
    || !sameWaterRuntimeBounds(zone?.bounds, plan.bounds)
    || !Array.isArray(zone?.assets)
    || zone.assets.length !== plan.entries.length
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_ZONE_INVALID',
      `Zone ${plan.worldId} 水体 catalog 无效`,
    );
  }
  const assetsByNifId = new Map(
    zone.assets.map((asset) => [asset?.nifId, asset]),
  );
  for (const entry of plan.entries) {
    const zoneAsset = assetsByNifId.get(entry.nifId);
    if (
      !zoneAsset
      || zoneAsset.sceneUrl !== entry.sceneUrl
      || zoneAsset.nifUrl !== entry.nifUrl
    ) {
      throw waterRuntimeError(
        'WATER_RUNTIME_ZONE_ASSET_MISMATCH',
        `Zone ${plan.worldId} 水体 catalog 与 payload 不一致：${entry.nifId}`,
      );
    }
  }
}

function readWaterRuntimePngSize(bytes) {
  if (
    bytes.byteLength < 24
    || bytes[0] !== 0x89
    || bytes[1] !== 0x50
    || bytes[2] !== 0x4e
    || bytes[3] !== 0x47
    || bytes[4] !== 0x0d
    || bytes[5] !== 0x0a
    || bytes[6] !== 0x1a
    || bytes[7] !== 0x0a
    || asciiString(bytes, 12, 4) !== 'IHDR'
  ) {
    throw waterRuntimeError(
      'WATER_TEXTURE_PNG_INVALID',
      '水体纹理不是有效 PNG',
    );
  }
  const view = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  return {
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
  };
}

async function fetchWaterRuntimeAsset({
  url,
  kind,
  expectedId,
  fetchImpl,
}) {
  if (!isWaterRuntimeAssetUrlAllowed(url, kind, expectedId)) {
    throw waterRuntimeError(
      'WATER_RUNTIME_URL_NOT_WHITELISTED',
      `水体资源 URL 不在白名单：${url}`,
    );
  }
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: kind === 'texture' ? 'image/png' : '*/*' },
    });
  } catch (error) {
    throw waterRuntimeError(
      kind === 'texture'
        ? 'WATER_TEXTURE_FETCH_FAILED'
        : 'WATER_RUNTIME_FETCH_FAILED',
      `水体资源请求失败：${url}`,
      { cause: error },
    );
  }
  if (!response?.ok) {
    throw waterRuntimeError(
      kind === 'texture'
        ? 'WATER_TEXTURE_FETCH_FAILED'
        : 'WATER_RUNTIME_FETCH_FAILED',
      `水体资源响应失败：${url} (${response?.status ?? 'unknown'})`,
      { status: Number(response?.status ?? 0) || null },
    );
  }
  let buffer;
  try {
    buffer = await response.arrayBuffer();
  } catch (error) {
    throw waterRuntimeError(
      kind === 'texture'
        ? 'WATER_TEXTURE_FETCH_FAILED'
        : 'WATER_RUNTIME_FETCH_FAILED',
      `水体资源读取失败：${url}`,
      { cause: error },
    );
  }
  return new Uint8Array(buffer);
}

async function verifyWaterRuntimeIdentity({
  bytes,
  expectedBytes,
  expectedSha256,
  label,
}) {
  if (
    Number.isInteger(Number(expectedBytes))
    && bytes.byteLength !== Number(expectedBytes)
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_SIZE_MISMATCH',
      `${label} 字节数不匹配：${bytes.byteLength} != ${expectedBytes}`,
    );
  }
  const actualSha256 = await sha256WaterRuntimeBytes(bytes);
  if (
    /^[0-9a-f]{64}$/u.test(String(expectedSha256 ?? ''))
    && actualSha256 !== expectedSha256
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_HASH_MISMATCH',
      `${label} SHA-256 不匹配`,
    );
  }
  return actualSha256;
}

async function loadWaterRuntimeEntry({
  entry,
  plan,
  manifest,
  zone,
  manifestNifById,
  manifestTextureByFileName,
  fetchImpl,
}) {
  const manifestNif = manifestNifById.get(entry.nifId);
  const zoneAsset = zone.assets.find((asset) => asset?.nifId === entry.nifId);
  if (
    !manifestNif
    || !zoneAsset
    || manifestNif.nifUrl !== entry.nifUrl
    || manifestNif.sceneUrl !== entry.sceneUrl
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_CATALOG_MISMATCH',
      `水体资产不在 canonical catalog：${entry.nifId}`,
    );
  }
  const [sceneBytes, nifBytes] = await Promise.all([
    fetchWaterRuntimeAsset({
      url: entry.sceneUrl,
      kind: 'scene',
      expectedId: entry.nifId,
      fetchImpl,
    }),
    fetchWaterRuntimeAsset({
      url: entry.nifUrl,
      kind: 'nif',
      expectedId: entry.nifId,
      fetchImpl,
    }),
  ]);
  const [sceneSha256, nifSha256] = await Promise.all([
    verifyWaterRuntimeIdentity({
      bytes: sceneBytes,
      expectedBytes: manifestNif.sceneBytes,
      expectedSha256: manifestNif.sceneSha256,
      label: `水体场景 ${entry.nifId}`,
    }),
    verifyWaterRuntimeIdentity({
      bytes: nifBytes,
      expectedBytes: manifestNif.bytes,
      expectedSha256: manifestNif.sha256,
      label: `水体 NIF ${entry.nifId}`,
    }),
  ]);
  const scene = decodeWaterRuntimeJson(sceneBytes, `水体场景 ${entry.nifId}`);
  if (
    scene.source?.sha256 !== nifSha256
    || Number(scene.source?.bufferBytes) !== nifBytes.byteLength
  ) {
    throw waterRuntimeError(
      'WATER_RUNTIME_SCENE_NIF_MISMATCH',
      `水体 scene 与 NIF 身份不一致：${entry.nifId}`,
    );
  }
  const renderData = buildWaterRuntimeRenderData({
    scene,
    nifBuffer: nifBytes,
    zoneBounds: plan.bounds,
    textureWhitelist: new Set(manifest.whitelist.pngFileNames),
  });
  const textures = [];
  for (const textureSpec of renderData.textures) {
    const manifestTexture = manifestTextureByFileName.get(
      textureSpec.fileName,
    );
    if (
      !manifestTexture
      || manifestTexture.url !== textureSpec.url
    ) {
      throw waterRuntimeError(
        'WATER_TEXTURE_NOT_WHITELISTED',
        `水体纹理不在 canonical manifest：${textureSpec.fileName}`,
      );
    }
    const textureBytes = await fetchWaterRuntimeAsset({
      url: manifestTexture.url,
      kind: 'texture',
      expectedId: manifestTexture.fileName,
      fetchImpl,
    });
    const textureSha256 = await verifyWaterRuntimeIdentity({
      bytes: textureBytes,
      expectedBytes: manifestTexture.bytes,
      expectedSha256: manifestTexture.sha256,
      label: `水体纹理 ${manifestTexture.fileName}`,
    });
    const dimensions = readWaterRuntimePngSize(textureBytes);
    if (
      dimensions.width !== Number(manifestTexture.width)
      || dimensions.height !== Number(manifestTexture.height)
    ) {
      throw waterRuntimeError(
        'WATER_TEXTURE_DIMENSIONS_MISMATCH',
        `水体纹理尺寸不匹配：${manifestTexture.fileName}`,
      );
    }
    textures.push({
      ...textureSpec,
      width: dimensions.width,
      height: dimensions.height,
      bytes: textureBytes,
      sha256: textureSha256,
      expectedBytes: Number(manifestTexture.bytes),
    });
  }
  return {
    nifId: entry.nifId,
    family: entry.family,
    status: renderData.shapes.length > 0 ? 'ready' : 'unsupported',
    entry,
    sceneSha256,
    nifSha256,
    sceneSize: sceneBytes.byteLength,
    nifSize: nifBytes.byteLength,
    renderData,
    textures,
    residuals: renderData.residuals,
    error: null,
  };
}

export async function loadWaterRuntimeZoneAssets({
  world,
  fetchImpl = globalThis.fetch,
  preserveZone299PartialGeometry = false,
} = {}) {
  if (typeof fetchImpl !== 'function') {
    throw waterRuntimeError(
      'WATER_RUNTIME_FETCH_UNAVAILABLE',
      '当前运行环境缺少 fetch',
    );
  }
  const plan = resolveWaterRuntimeZonePlan(world, {
    preserveZone299PartialGeometry,
  });
  if (!plan.applicable) {
    return {
      schema: WATER_RUNTIME_SCHEMA,
      status: 'not-applicable',
      plan,
      manifestFetched: false,
      zoneFetched: false,
      manifest: null,
      zone: null,
      entries: [],
      residuals: [],
      stats: {
        sceneCount: 0,
        readyEntryCount: 0,
        errorEntryCount: 0,
        unsupportedEntryCount: 0,
        renderedShapeCount: 0,
        skippedShapeCount: 0,
        vertexCount: 0,
        triangleCount: 0,
        materialInstanceCount: 0,
        textureCount: 0,
        opaqueShapeCount: 0,
        alphaBlendedShapeCount: 0,
        depthWriteShapeCount: 0,
        rawDepthWriteShapeCount: 0,
        tristripsShapeCount: 0,
        deferredParticleShapeCount: 0,
      },
    };
  }
  if (plan.eligibleEntries.length === 0) {
    return {
      schema: WATER_RUNTIME_SCHEMA,
      status: 'blocked-placement',
      plan,
      manifestFetched: false,
      zoneFetched: false,
      manifest: null,
      zone: null,
      entries: [],
      residuals: [
        ...new Set(
          plan.blockedEntries.map((entry) => entry.blockReason),
        ),
      ],
      stats: {
        sceneCount: 0,
        readyEntryCount: 0,
        errorEntryCount: 0,
        unsupportedEntryCount: 0,
        renderedShapeCount: 0,
        skippedShapeCount: 0,
        vertexCount: 0,
        triangleCount: 0,
        materialInstanceCount: 0,
        textureCount: 0,
        opaqueShapeCount: 0,
        alphaBlendedShapeCount: 0,
        depthWriteShapeCount: 0,
        rawDepthWriteShapeCount: 0,
        tristripsShapeCount: 0,
        deferredParticleShapeCount: 0,
      },
    };
  }
  const manifestBytes = await fetchWaterRuntimeAsset({
    url: plan.manifestUrl,
    kind: 'manifest',
    expectedId: 'manifest',
    fetchImpl,
  });
  const zoneBytes = await fetchWaterRuntimeAsset({
    url: plan.zoneUrl,
    kind: 'zone',
    expectedId: plan.worldId,
    fetchImpl,
  });
  const manifest = decodeWaterRuntimeJson(manifestBytes, '水体 manifest');
  validateWaterRuntimeManifest(manifest);
  const zone = decodeWaterRuntimeJson(zoneBytes, `水体 zone ${plan.worldId}`);
  validateWaterRuntimeZone(zone, plan);
  const manifestNifById = new Map(
    manifest.nifs.map((nif) => [nif.id, nif]),
  );
  const manifestTextureByFileName = new Map(
    manifest.textures.map((texture) => [texture.fileName, texture]),
  );
  const entries = await Promise.all(
    plan.eligibleEntries.map(async (entry) => {
      try {
        return await loadWaterRuntimeEntry({
          entry,
          plan,
          manifest,
          zone,
          manifestNifById,
          manifestTextureByFileName,
          fetchImpl,
        });
      } catch (error) {
        return {
          nifId: entry.nifId,
          family: entry.family,
          status: 'error',
          entry,
          sceneSha256: null,
          nifSha256: null,
          sceneSize: 0,
          nifSize: 0,
          renderData: null,
          textures: [],
          residuals: [],
          error: serializeWaterRuntimeError(error),
        };
      }
    }),
  );
  const readyEntries = entries.filter((entry) => entry.status === 'ready');
  const unsupportedEntries = entries.filter(
    (entry) => entry.status === 'unsupported',
  );
  const errorEntries = entries.filter((entry) => entry.status === 'error');
  const renderedShapeCount = readyEntries.reduce(
    (sum, entry) => sum + entry.renderData.stats.renderedShapeCount,
    0,
  );
  const skippedShapeCount = entries.reduce(
    (sum, entry) => sum + (entry.renderData?.stats.skippedShapeCount ?? 0),
    0,
  );
  const textureKeys = new Set(
    entries.flatMap(
      (entry) => (entry.textures ?? []).map((texture) => texture.key),
    ),
  );
  const status = errorEntries.length > 0
    ? renderedShapeCount > 0 ? 'partial' : 'error'
    : renderedShapeCount > 0
      ? 'ready'
      : 'unsupported';
  return {
    schema: WATER_RUNTIME_SCHEMA,
    status,
    plan,
    manifestFetched: true,
    zoneFetched: true,
    manifest,
    zone,
    entries,
    residuals: [
      ...new Set(entries.flatMap((entry) => entry.residuals ?? [])),
    ],
    stats: {
      sceneCount: entries.length,
      readyEntryCount: readyEntries.length,
      errorEntryCount: errorEntries.length,
      unsupportedEntryCount: unsupportedEntries.length,
      renderedShapeCount,
      skippedShapeCount,
      vertexCount: readyEntries.reduce(
        (sum, entry) => sum + entry.renderData.stats.vertexCount,
        0,
      ),
      triangleCount: readyEntries.reduce(
        (sum, entry) => sum + entry.renderData.stats.triangleCount,
        0,
      ),
      materialInstanceCount: renderedShapeCount,
      textureCount: textureKeys.size,
      opaqueShapeCount: readyEntries.reduce(
        (sum, entry) => sum + entry.renderData.stats.opaqueShapeCount,
        0,
      ),
      alphaBlendedShapeCount: readyEntries.reduce(
        (sum, entry) => sum + entry.renderData.stats.alphaBlendedShapeCount,
        0,
      ),
      depthWriteShapeCount: readyEntries.reduce(
        (sum, entry) => sum + entry.renderData.stats.depthWriteShapeCount,
        0,
      ),
      rawDepthWriteShapeCount: readyEntries.reduce(
        (sum, entry) => sum + entry.renderData.stats.rawDepthWriteShapeCount,
        0,
      ),
      tristripsShapeCount: readyEntries.reduce(
        (sum, entry) => sum + entry.renderData.stats.tristripsShapeCount,
        0,
      ),
      deferredParticleShapeCount: readyEntries.reduce(
        (sum, entry) => sum + entry.renderData.stats.deferredParticleShapeCount,
        0,
      ),
    },
  };
}

export function buildWaterRuntimeDiagnostics({
  worldId = null,
  plan = null,
  status = 'idle',
  manifestFetched = false,
  zoneFetched = false,
  manifestSummary = null,
  entries = [],
  drawStats = null,
  residuals = [],
  errors = [],
} = {}) {
  const normalizedEntries = Array.isArray(entries) ? entries : [];
  const draw = drawStats && typeof drawStats === 'object' ? drawStats : {};
  const allResiduals = new Set([
    ...(Array.isArray(residuals) ? residuals : []),
    ...normalizedEntries.flatMap(
      (entry) => entry?.residuals ?? entry?.renderData?.residuals ?? [],
    ),
  ]);
  const allErrors = [
    ...(Array.isArray(errors) ? errors : []),
    ...normalizedEntries
      .map((entry) => entry?.error)
      .filter(Boolean)
      .map((error) => (
        typeof error?.code === 'string'
          ? serializeWaterRuntimeError(error)
          : error
      )),
  ];
  const renderedShapeCount = normalizedEntries.reduce(
    (sum, entry) => (
      sum
      + Number(
        entry?.renderData?.stats?.renderedShapeCount
        ?? entry?.renderData?.shapes?.length
        ?? 0,
      )
    ),
    0,
  );
  const skippedShapeCount = normalizedEntries.reduce(
    (sum, entry) => sum + Number(entry?.renderData?.stats?.skippedShapeCount ?? 0),
    0,
  );
  const gpuUploadedShapeCount = normalizedEntries.reduce(
    (sum, entry) => sum + Number(entry?.gpuShapeCount ?? 0),
    0,
  );
  const textureUploadedCount = normalizedEntries.reduce(
    (sum, entry) => sum + Number(entry?.textureUploadCount ?? 0),
    0,
  );
  const materialInstanceCount = normalizedEntries.reduce(
    (sum, entry) => (
      sum + Number(entry?.renderData?.stats?.materialInstanceCount ?? 0)
    ),
    0,
  );
  const drawnNifIds = Array.isArray(draw.drawnNifIds)
    ? draw.drawnNifIds
    : normalizedEntries
      .filter((entry) => Number(entry?.drawCalls ?? 0) > 0)
      .map((entry) => entry.nifId);
  const drawCalls = Number(
    draw.drawCalls
    ?? normalizedEntries.reduce((sum, entry) => sum + Number(entry?.drawCalls ?? 0), 0),
  ) || 0;
  const drawnShapeCount = Number(draw.drawnShapeCount ?? drawCalls) || 0;
  const entryOpaqueShapeCount = normalizedEntries.reduce(
    (sum, entry) => sum + Number(
      entry?.renderData?.stats?.opaqueShapeCount ?? 0,
    ),
    0,
  );
  const entryAlphaBlendedShapeCount = normalizedEntries.reduce(
    (sum, entry) => sum + Number(
      entry?.renderData?.stats?.alphaBlendedShapeCount ?? 0,
    ),
    0,
  );
  const materialStateCounts = {
    opaque: Number(draw.opaqueShapeCount ?? entryOpaqueShapeCount) || 0,
    alphaBlended: Number(
      draw.alphaBlendedShapeCount ?? entryAlphaBlendedShapeCount,
    ) || 0,
  };
  const testedDepthShapeCount =
    materialStateCounts.opaque + materialStateCounts.alphaBlended;
  const depthWriteShapeCount = Number(
    draw.depthWriteShapeCount ?? materialStateCounts.opaque,
  ) || 0;
  const rawDepthWriteShapeCount = Number(
    draw.rawDepthWriteShapeCount
    ?? normalizedEntries.reduce(
      (sum, entry) => sum + Number(
        entry?.renderData?.stats?.rawDepthWriteShapeCount ?? 0,
      ),
      0,
    ),
  ) || 0;
  const deferredParticleShapeCount = normalizedEntries.reduce(
    (sum, entry) => sum + Number(
      entry?.renderData?.stats?.deferredParticleShapeCount ?? 0,
    ),
    0,
  );
  const tristripsShapeCount = normalizedEntries.reduce(
    (sum, entry) => sum + Number(
      entry?.renderData?.stats?.tristripsShapeCount ?? 0,
    ),
    0,
  );
  const placementDiagnostics = plan?.placementDiagnostics ?? null;
  const rendererWired = Boolean(
    (status === 'ready' || status === 'partial')
    && gpuUploadedShapeCount > 0
    && !allErrors.length
  );
  const runtimeVisible = Boolean(
    rendererWired
    && drawCalls > 0
    && drawnShapeCount > 0
    && drawnNifIds.length > 0,
  );
  return {
    schema: WATER_RUNTIME_SCHEMA,
    status,
    worldId: worldId === null ? plan?.worldId ?? null : String(worldId),
    modernZoneId: plan?.modernZoneId ?? null,
    loaderFamily: plan?.loaderFamily ?? null,
    coordinates: plan?.coordinateSystem ?? null,
    manifestFetched: Boolean(manifestFetched),
    zoneFetched: Boolean(zoneFetched),
    manifestNifCount: Number(manifestSummary?.nifs ?? 0) || 0,
    manifestPngCount: Number(manifestSummary?.sourcePngs ?? 0) || 0,
    sceneCount: normalizedEntries.length,
    sceneLoadedCount: normalizedEntries.filter(
      (entry) => entry?.status === 'ready' || entry?.status === 'unsupported',
    ).length,
    decodedShapeCount: renderedShapeCount,
    skippedShapeCount,
    gpuUploadedShapeCount,
    textureUploadedCount,
    materialInstanceCount,
    drawCalls,
    drawnShapeCount,
    drawnNifCount: drawnNifIds.length,
    drawnNifIds: [...drawnNifIds],
    triangles: Number(draw.triangles ?? 0) || 0,
    vertices: Number(draw.vertices ?? 0) || 0,
    materialStateCounts,
    depthStateCounts: {
      tested: testedDepthShapeCount,
      writeEnabled: depthWriteShapeCount,
      writeDisabled: Math.max(0, testedDepthShapeCount - depthWriteShapeCount),
      rawWriteRequested: rawDepthWriteShapeCount,
    },
    deferredParticleShapeCount,
    tristripsShapeCount,
    placementDiagnostics,
    geometryClipped: placementDiagnostics?.geometryClipped ?? false,
    rendererWired,
    runtimeVisible,
    runtimeVisibleCount: runtimeVisible ? drawnNifIds.length : 0,
    realtimeWaterWired: false,
    collisionWired: false,
    swimmingWired: false,
    serverWaterEntities: false,
    blockers: rendererWired
      ? ['realtime-water-state']
      : ['renderer-fetch-and-draw', 'realtime-water-state'],
    residuals: [...allResiduals],
    errors: allErrors,
    records: normalizedEntries.map((entry) => ({
      nifId: entry?.nifId ?? null,
      status: entry?.status ?? null,
      gpuReady: Boolean(entry?.gpuReady),
      gpuShapeCount: Number(entry?.gpuShapeCount ?? 0),
      textureUploadCount: Number(entry?.textureUploadCount ?? 0),
      drawCalls: Number(entry?.drawCalls ?? 0),
      renderedShapeCount: Number(
        entry?.renderData?.stats?.renderedShapeCount ?? 0,
      ),
      skippedShapeCount: Number(
        entry?.renderData?.stats?.skippedShapeCount ?? 0,
      ),
      opaqueShapeCount: Number(
        entry?.renderData?.stats?.opaqueShapeCount ?? 0,
      ),
      alphaBlendedShapeCount: Number(
        entry?.renderData?.stats?.alphaBlendedShapeCount ?? 0,
      ),
      depthWriteShapeCount: Number(
        entry?.renderData?.stats?.depthWriteShapeCount ?? 0,
      ),
      tristripsShapeCount: Number(
        entry?.renderData?.stats?.tristripsShapeCount ?? 0,
      ),
      deferredParticleShapeCount: Number(
        entry?.renderData?.stats?.deferredParticleShapeCount ?? 0,
      ),
      error: entry?.error ?? null,
    })),
  };
}

export function resolveModelGpuUploadState({
  gpuAvailable = false,
  batchCount = 0,
  allBaseTexturesReady = false,
} = {}) {
  const geometryReady = Boolean(
    gpuAvailable
    && Number(batchCount) > 0,
  );
  const complete = geometryReady && allBaseTexturesReady === true;
  return {
    gpuBaseTexturesReady: complete,
    gpuUploadComplete: complete,
    gpuReady: geometryReady,
    gpuUploadAttempted: geometryReady,
  };
}

export function isModelGpuReady(record) {
  return Boolean(
    record?.gpuReady === true
    && (record.gpu?.batches?.length ?? 0) > 0,
  );
}

export function clientMapLayerBlendWeight(
  insideDistance,
  blendWidth = CLIENT_MAP_LAYER_BLEND_WIDTH,
) {
  const halfWidth = Math.max(0.00001, Math.abs(Number(blendWidth) || 0));
  const distance = Number(insideDistance);
  if (!Number.isFinite(distance)) return 0;
  const blend = Math.max(
    0,
    Math.min(1, (distance + halfWidth) / (halfWidth * 2)),
  );
  return blend * blend * (3 - (2 * blend));
}

export function resolveClientMapLayerWeights(
  position,
  rects,
  blendWidth = CLIENT_MAP_LAYER_BLEND_WIDTH,
) {
  if (!Array.isArray(rects) || rects.length === 0) return [];
  const x = Number(position?.x ?? position?.[0]);
  const y = Number(position?.y ?? position?.[1]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
  const contributions = [];
  rects.forEach((rect, index) => {
    const minX = Number(rect?.minX ?? rect?.[0]);
    const minY = Number(rect?.minY ?? rect?.[1]);
    const maxX = Number(rect?.maxX ?? rect?.[2]);
    const maxY = Number(rect?.maxY ?? rect?.[3]);
    if (
      !Number.isFinite(minX)
      || !Number.isFinite(minY)
      || !Number.isFinite(maxX)
      || !Number.isFinite(maxY)
      || maxX <= minX
      || maxY <= minY
    ) {
      return;
    }
    const insideDistance = Math.min(
      x - minX,
      maxX - x,
      y - minY,
      maxY - y,
    );
    const weight = clientMapLayerBlendWeight(insideDistance, blendWidth);
    if (weight <= 0.00001) return;
    contributions.push({ index, weight, insideDistance });
  });
  return contributions;
}

export function resolveClientMapActiveLayerIndices(
  bounds,
  rects,
  blendWidth = CLIENT_MAP_LAYER_BLEND_WIDTH,
) {
  if (!bounds || !Array.isArray(rects) || rects.length === 0) return [];
  const minX = Number(bounds.minX);
  const minZ = Number(bounds.minZ ?? bounds.minY);
  const maxX = Number(bounds.maxX);
  const maxZ = Number(bounds.maxZ ?? bounds.maxY);
  if (
    !Number.isFinite(minX)
    || !Number.isFinite(minZ)
    || !Number.isFinite(maxX)
    || !Number.isFinite(maxZ)
    || maxX < minX
    || maxZ < minZ
  ) {
    return [];
  }
  const halfWidth = Math.max(0.00001, Math.abs(Number(blendWidth) || 0));
  const active = [];
  rects.forEach((rect, index) => {
    const rectMinX = Number(rect?.minX ?? rect?.[0]);
    const rectMinY = Number(rect?.minY ?? rect?.[1]);
    const rectMaxX = Number(rect?.maxX ?? rect?.[2]);
    const rectMaxY = Number(rect?.maxY ?? rect?.[3]);
    if (
      !Number.isFinite(rectMinX)
      || !Number.isFinite(rectMinY)
      || !Number.isFinite(rectMaxX)
      || !Number.isFinite(rectMaxY)
      || rectMaxX <= rectMinX
      || rectMaxY <= rectMinY
    ) {
      return;
    }
    const intersectsBlendBand = (
      rectMinX <= maxX + halfWidth
      && rectMaxX >= minX - halfWidth
      && rectMinY <= maxZ + halfWidth
      && rectMaxY >= minZ - halfWidth
    );
    if (intersectsBlendBand) active.push(index);
  });
  return active;
}

export function resolveClientMapOwnerLayerIndex(position, rects) {
  if (!Array.isArray(rects) || rects.length === 0) return -1;
  const x = Number(position?.x ?? position?.[0]);
  const y = Number(position?.y ?? position?.[1]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
  for (let index = 0; index < rects.length; index += 1) {
    const rect = rects[index];
    const minX = Number(rect?.minX ?? rect?.[0]);
    const minY = Number(rect?.minY ?? rect?.[1]);
    const maxX = Number(rect?.maxX ?? rect?.[2]);
    const maxY = Number(rect?.maxY ?? rect?.[3]);
    if (
      Number.isFinite(minX)
      && Number.isFinite(minY)
      && Number.isFinite(maxX)
      && Number.isFinite(maxY)
      && maxX > minX
      && maxY > minY
      && x >= minX
      && x <= maxX
      && y >= minY
      && y <= maxY
    ) {
      return index;
    }
  }
  return -1;
}

export function resolveClientMapOwnerLayerIndices(bounds, rects) {
  if (!bounds || !Array.isArray(rects) || rects.length === 0) return [];
  const minX = Number(bounds.minX);
  const minZ = Number(bounds.minZ ?? bounds.minY);
  const maxX = Number(bounds.maxX);
  const maxZ = Number(bounds.maxZ ?? bounds.maxY);
  if (
    !Number.isFinite(minX)
    || !Number.isFinite(minZ)
    || !Number.isFinite(maxX)
    || !Number.isFinite(maxZ)
    || maxX < minX
    || maxZ < minZ
  ) {
    return [];
  }
  const active = [];
  rects.forEach((rect, index) => {
    const rectMinX = Number(rect?.minX ?? rect?.[0]);
    const rectMinY = Number(rect?.minY ?? rect?.[1]);
    const rectMaxX = Number(rect?.maxX ?? rect?.[2]);
    const rectMaxY = Number(rect?.maxY ?? rect?.[3]);
    if (
      !Number.isFinite(rectMinX)
      || !Number.isFinite(rectMinY)
      || !Number.isFinite(rectMaxX)
      || !Number.isFinite(rectMaxY)
      || rectMaxX <= rectMinX
      || rectMaxY <= rectMinY
    ) {
      return;
    }
    if (
      rectMinX <= maxX
      && rectMaxX >= minX
      && rectMinY <= maxZ
      && rectMaxY >= minZ
    ) {
      active.push(index);
    }
  });
  return active;
}

export function resolveRenderSurfaceSize({
  cssWidth,
  cssHeight,
  devicePixelRatio = 1,
  maxPixels = MAX_WEBGL_RENDER_PIXELS,
} = {}) {
  const width = Math.max(1, Math.floor(Number(cssWidth) || 1));
  const height = Math.max(1, Math.floor(Number(cssHeight) || 1));
  const requestedDpr = Math.max(1, Number(devicePixelRatio) || 1);
  const budgetDpr = Math.sqrt(
    Math.max(1, Number(maxPixels) || MAX_WEBGL_RENDER_PIXELS)
      / (width * height),
  );
  const effectiveDpr = Math.max(
    0.25,
    Math.min(2, requestedDpr, budgetDpr),
  );
  const pixelWidth = Math.max(1, Math.floor(width * effectiveDpr));
  const pixelHeight = Math.max(1, Math.floor(height * effectiveDpr));
  return {
    cssWidth: width,
    cssHeight: height,
    requestedDevicePixelRatio: requestedDpr,
    effectiveDevicePixelRatio: Number(effectiveDpr.toFixed(4)),
    pixelWidth,
    pixelHeight,
    pixelCount: pixelWidth * pixelHeight,
    maxPixels: Math.max(1, Number(maxPixels) || MAX_WEBGL_RENDER_PIXELS),
    budgetLimited: effectiveDpr + 1e-6 < requestedDpr,
  };
}

export function resolveContextAntialias({
  pixelCount,
  devicePixelRatio = 1,
  maxMsaaPixels = MAX_MSAA_RENDER_PIXELS,
  highDpiThreshold = HIGH_DPI_ANTIALIAS_DPR,
} = {}) {
  const pixels = Number(pixelCount);
  return (
    Number.isFinite(pixels)
    && pixels > 0
    && pixels <= Math.max(1, Number(maxMsaaPixels) || MAX_MSAA_RENDER_PIXELS)
    && Math.max(1, Number(devicePixelRatio) || 1) < highDpiThreshold
  );
}

export const ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE = 0.05;
export const ENVIRONMENT_PRELOAD_DISTANCE = 500;
export const ENVIRONMENT_PRELOAD_LIMIT = 18;
export const ENVIRONMENT_PRELOAD_RESCAN_MS = 250;
export const ENVIRONMENT_PRELOAD_IDLE_RESCAN_MS = 1000;
export const ENVIRONMENT_PRELOAD_FOCUS_CELL_SIZE = 16;
export const SCENE_SPATIAL_BUCKET_SIZE = 256;
export const ENVIRONMENT_DRAW_DISTANCE = 650;
export const OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_EXTENSION_CLIENT_UNITS = 100;
export const OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_QUERY_HALF_EXTENT_CLIENT_UNITS =
  500;
export const OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE =
  'render-visible-triangles-fallback';
export const OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_LAYER =
  'presentation-only';
export const ENTRY_FRAMING_RADIUS = ENVIRONMENT_DRAW_DISTANCE;
export const ENTRY_FRAMING_CLUSTER_RADIUS = 180;
export const ENTRY_FRAMING_MIN_CLUSTER_SCORE = 0.8;
export const ENTRY_FRAMING_STARTER_RESTORE_RADIUS = 32;
export const ENVIRONMENT_MAX_INSTANCES = 1600;
export const VEGETATION_PRELOAD_DISTANCE = 500;
export const VEGETATION_PRELOAD_LIMIT = 12;
export const VEGETATION_TREE_DRAW_DISTANCE = 650;
export const VEGETATION_GRASS_DRAW_DISTANCE = 500;
export const VEGETATION_MAX_INSTANCES = 1400;
export const SCATTER_PRELOAD_DISTANCE = 500;
export const SCATTER_PRELOAD_LIMIT = 24;
export const SCATTER_DRAW_DISTANCE = 650;
export const SCATTER_MAX_INSTANCES = 480;
export const SCATTER_ON_DEMAND_LIMIT = 4;
export const CLIENT_BASE_MAP_ATLAS_MAX_LAYERS = 12;
export const ZONE_299_RUNTIME_MOSAIC_SCHEMA =
  'gayax.zone299.runtime-mosaic.v1';
export const ZONE_299_RUNTIME_MOSAIC_POLICY = 'e202-chunk-mosaic';
export const ZONE_299_RUNTIME_MOSAIC_GRID = Object.freeze({
  xMin: 992,
  yMin: 1002,
  xMaxExclusive: 1032,
  yMaxExclusive: 1026,
  width: 40,
  height: 24,
});
export const ZONE_299_RUNTIME_MOSAIC_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});
export const ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS = Object.freeze([
  '200',
  '201',
  '202',
  '203',
  '204',
  '405',
]);
const ZONE_299_RUNTIME_MOSAIC_SOURCE_CHUNK_ORIGINS = Object.freeze({
  '200': Object.freeze({ x: 992, y: 1011 }),
  '201': Object.freeze({ x: 1022, y: 1016 }),
  '202': Object.freeze({ x: 1022, y: 1006 }),
  '203': Object.freeze({ x: 1012, y: 1002 }),
  '204': Object.freeze({ x: 1002, y: 1006 }),
  '405': Object.freeze({ x: 1012, y: 1026 }),
});
const ZONE_299_RUNTIME_MOSAIC_NEIGHBOR_OFFSETS = Object.freeze([
  Object.freeze([0, 0]),
  Object.freeze([0, 1]),
  Object.freeze([1, 0]),
  Object.freeze([0, -1]),
  Object.freeze([-1, 0]),
  Object.freeze([1, 1]),
  Object.freeze([1, -1]),
  Object.freeze([-1, 1]),
  Object.freeze([-1, -1]),
  Object.freeze([2, 0]),
  Object.freeze([0, 2]),
  Object.freeze([0, -2]),
  Object.freeze([-2, 0]),
  Object.freeze([2, 1]),
  Object.freeze([2, -1]),
  Object.freeze([1, 2]),
  Object.freeze([-1, 2]),
  Object.freeze([1, -2]),
  Object.freeze([-1, -2]),
  Object.freeze([-2, 1]),
  Object.freeze([-2, -1]),
  Object.freeze([3, 0]),
  Object.freeze([-3, 0]),
  Object.freeze([0, 3]),
  Object.freeze([0, -3]),
  Object.freeze([1, 3]),
  Object.freeze([-1, 3]),
  Object.freeze([1, -3]),
  Object.freeze([-1, -3]),
  Object.freeze([3, 1]),
  Object.freeze([-3, 1]),
  Object.freeze([3, -1]),
  Object.freeze([-3, -1]),
  Object.freeze([2, 2]),
  Object.freeze([2, -2]),
  Object.freeze([-2, 2]),
  Object.freeze([-2, -2]),
]);
export const CLIENT_BASE_MAP_ASSET_PATTERN =
  /^\/api\/client-map\/assets\/base\d{3}\.png$/;
export const CLIENT_BASE_MAP_DDS_ASSET_PATTERN =
  /^\/api\/client-map\/assets\/base\d{3}\.dds$/;
export const CLIENT_BASE_MAP_TEXTURE_COMPRESSION_ENABLED = true;
export const CLIENT_BASE_MAP_TEXTURE_POLICY_SCHEMA = 1;
const CLIENT_DETAIL_EMPTY_DECAL_LAYERS = new Int32Array(
  CLIENT_DETAIL_DECAL_LAYER_COUNT,
).fill(-1);
const CLIENT_DETAIL_EMPTY_LIGHTING_LAYERS = new Int32Array(
  CLIENT_DETAIL_MAX_SOURCE_LAYERS,
).fill(-1);
const SCENE_RECORD_META_CACHE = new WeakMap();
const EMPTY_SCENE_FAILED_ASSET_IDS = new Set();
const EMPTY_SCENE_RECORDS = Object.freeze([]);
export const ENVIRONMENT_ASSET_ID_PATTERN =
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ENVIRONMENT_TEXTURE_URL_PATTERN =
  /^\/api\/environment-assets\/textures\/[a-z0-9][a-z0-9_.-]*\.png$/;
export const PORTAL_MODEL_SELECTION_SOURCE = 'web-replica-temporary';
export const PORTAL_PROCEDURAL_FALLBACK_VISUAL_SOURCE =
  'web-replica-temporary-procedural-portal';
const PORTAL_MODEL_ID_PATTERN = /^(?:(?:es|ge)_portal|portal_1)$/;
const PORTAL_TEXTURE_NAME_PATTERN =
  /^(?:(?:es|ge)_portal_0[01]|portal_1_00)\.png$/;
export const WEAPON_ATTACHMENT_RULES_SOURCE = 'web-replica-temporary';
export const CHARACTER_MODEL_OVERLAY_ALPHA_STATE = Object.freeze({
  cutoff: 0,
  mask: false,
  blend: true,
  opacity: 1,
});
export const CHARACTER_ASSET_PRELOAD_DISTANCE_CLIENT_UNITS = 2000;
export const CHARACTER_ASSET_PRELOAD_DISTANCE =
  CHARACTER_ASSET_PRELOAD_DISTANCE_CLIENT_UNITS * WORLD_CLIENT_UNIT_SCALE;
export const CHARACTER_ASSET_DRAW_DISTANCE_CLIENT_UNITS = 10000;
export const CHARACTER_ASSET_DRAW_DISTANCE =
  CHARACTER_ASSET_DRAW_DISTANCE_CLIENT_UNITS * WORLD_CLIENT_UNIT_SCALE;
export const CHARACTER_ASSET_PRELOAD_LIMIT = 24;
export const CHARACTER_ASSET_ON_DEMAND_LIMIT = 4;
export const CHARACTER_ASSET_RETRY_MS = 15_000;
export const ACTOR_PALETTE_NEAR_INTERVAL_MS = 33;
export const ACTOR_PALETTE_MEDIUM_INTERVAL_MS = 66;
export const ACTOR_PALETTE_FAR_INTERVAL_MS = 100;
export const ACTOR_POSE_UPDATES_PER_FRAME = 2;
export const ACTOR_PALETTE_NEAR_DISTANCE_CLIENT_UNITS = 1500;
export const ACTOR_PALETTE_MEDIUM_DISTANCE_CLIENT_UNITS = 5000;
export const INTERIOR_SCENE_SELF_HIDE_DISTANCE_CLIENT_UNITS = 220;
export const INTERIOR_SCENE_SELF_HIDE_DISTANCE = 11;
export const PLAYER_RACE_MODEL_IDS = Object.freeze({
  1: Object.freeze({ 1: 'p0001', 2: 'p0002' }),
  2: Object.freeze({ 1: 'p0004', 2: 'p0005' }),
  3: Object.freeze({ 1: 'p0007', 2: 'p0008' }),
  4: Object.freeze({ 1: 'p0010', 2: 'p0010' }),
  5: Object.freeze({ 1: 'p0014', 2: 'p0014' }),
  6: Object.freeze({ 1: 'p0016', 2: 'p0016' }),
  7: Object.freeze({ 1: 'p0019', 2: 'p0019' }),
  8: Object.freeze({ 1: 'p0023', 2: 'p0023' }),
});

export function actorPaletteUpdateIntervalMs(
  distance,
  {
    clientUnitScale = WORLD_CLIENT_UNIT_SCALE,
    nearDistanceClientUnits = ACTOR_PALETTE_NEAR_DISTANCE_CLIENT_UNITS,
    mediumDistanceClientUnits = ACTOR_PALETTE_MEDIUM_DISTANCE_CLIENT_UNITS,
    nearIntervalMs = ACTOR_PALETTE_NEAR_INTERVAL_MS,
    mediumIntervalMs = ACTOR_PALETTE_MEDIUM_INTERVAL_MS,
    farIntervalMs = ACTOR_PALETTE_FAR_INTERVAL_MS,
    primary = false,
    active = true,
  } = {},
) {
  const numericDistance = Number(distance);
  const scale = Number.isFinite(Number(clientUnitScale))
    && Number(clientUnitScale) > 0
    ? Number(clientUnitScale)
    : WORLD_CLIENT_UNIT_SCALE;
  if (!Number.isFinite(numericDistance) || numericDistance < 0) {
    return primary
      ? nearIntervalMs
      : active
        ? nearIntervalMs
        : Math.round(nearIntervalMs * 4);
  }
  const nearDistance = Math.max(0, Number(nearDistanceClientUnits) || 0) * scale;
  const mediumDistance = Math.max(
    nearDistance,
    Math.max(0, Number(mediumDistanceClientUnits) || 0) * scale,
  );
  const baseInterval = primary
    ? nearIntervalMs
    : numericDistance <= nearDistance
      ? nearIntervalMs
      : numericDistance <= mediumDistance
        ? mediumIntervalMs
        : farIntervalMs;
  if (active) return baseInterval;
  return Math.round(baseInterval * (primary ? 2 : 4));
}

export function actorPaletteUpdateSlot(
  timestamp,
  intervalMs,
  phaseFraction = 0,
) {
  const numericInterval = Number(intervalMs);
  const safeInterval = Number.isFinite(numericInterval) && numericInterval > 0
    ? numericInterval
    : ACTOR_PALETTE_NEAR_INTERVAL_MS;
  const numericTimestamp = Number(timestamp);
  const safeTimestamp = Number.isFinite(numericTimestamp) ? numericTimestamp : 0;
  const numericPhase = Number(phaseFraction);
  const safePhase = Number.isFinite(numericPhase)
    ? ((numericPhase % 1) + 1) % 1
    : 0;
  return Math.floor(
    (safeTimestamp + safePhase * safeInterval) / safeInterval,
  );
}

export function selectRenderableActorEntries(
  entries,
  {
    limit = MAX_ACTOR_INSTANCES,
    target = [],
  } = {},
) {
  const source = Array.isArray(entries) ? entries : [];
  const safeLimit = Math.max(0, Math.floor(Number(limit) || 0));
  const count = Math.min(source.length, safeLimit);
  target.length = count;
  if (count === 0) return target;
  let selfIndex = -1;
  for (let index = 0; index < source.length; index += 1) {
    if (source[index]?.kind === 'self') {
      selfIndex = index;
      break;
    }
  }
  let cursor = 0;
  if (selfIndex >= 0) {
    target[cursor] = source[selfIndex];
    cursor += 1;
  }
  for (
    let index = 0;
    cursor < count && index < source.length;
    index += 1
  ) {
    if (index === selfIndex) continue;
    target[cursor] = source[index];
    cursor += 1;
  }
  return target;
}

function actorAnimationPhaseFraction(key) {
  const source = String(key ?? '');
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function sceneRecordMeta(record) {
  if (!record || typeof record !== 'object') {
    return null;
  }
  const cached = SCENE_RECORD_META_CACHE.get(record);
  if (cached) return cached;
  const meta = {
    assetId: String(record.assetId ?? '').trim().toLowerCase(),
    x: Number(record.x),
    y: Number(record.y),
    radius: Math.max(0, Number(record.footprintRadiusWorld) || 0),
  };
  SCENE_RECORD_META_CACHE.set(record, meta);
  return meta;
}

function sceneRecordAuthoritativeElevation(record) {
  const value = record?.elevationWorld ?? record?.coordinate?.elevationWorld;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function placementAnchorFromStatus(status) {
  if (!status || typeof status !== 'object') return null;
  if (typeof status.anchorToTerrain === 'boolean') {
    return {
      anchorToTerrain: status.anchorToTerrain,
      source: 'anchorToTerrain',
    };
  }
  if (typeof status.terrainAnchoringRecommended === 'boolean') {
    return {
      anchorToTerrain: status.terrainAnchoringRecommended,
      source: 'terrainAnchoringRecommended',
    };
  }
  if (typeof status.elevationAuthoritative === 'boolean') {
    return {
      anchorToTerrain: !status.elevationAuthoritative,
      source: 'elevationAuthoritative',
    };
  }
  return null;
}

export function resolveRuntimeScenePlacementPolicy(
  scene,
  { defaultAnchorToTerrain = false } = {},
) {
  const sceneAnchor = placementAnchorFromStatus(scene?.placementStatus);
  const defaultValue = Boolean(defaultAnchorToTerrain);
  const anchorToTerrain = sceneAnchor
    ? sceneAnchor.anchorToTerrain
    : defaultValue;
  return {
    anchorToTerrain,
    terrainAnchoringRecommended: anchorToTerrain,
    elevationAuthoritative: !anchorToTerrain,
    sourceElevationAuthoritative: !anchorToTerrain,
    defaultAnchorToTerrain: defaultValue,
    anchorSource: sceneAnchor
      ? `scene.placementStatus.${sceneAnchor.source}`
      : 'caller-default',
  };
}

export function resolveSceneRecordPlacementPolicy(record, scenePolicy = false) {
  const fallback = typeof scenePolicy === 'object'
    ? scenePolicy.anchorToTerrain
    : scenePolicy;
  const placementStatusAnchor = placementAnchorFromStatus(
    record?.placementStatus,
  );
  const transformAnchor = placementAnchorFromStatus(record?.transform);
  const recordAnchor = placementStatusAnchor ?? transformAnchor;
  const anchorToTerrain = recordAnchor
    ? recordAnchor.anchorToTerrain
    : Boolean(fallback);
  return {
    anchorToTerrain,
    elevationAuthoritative: !anchorToTerrain,
    anchorSource: placementStatusAnchor
      ? `record.placementStatus.${placementStatusAnchor.source}`
      : transformAnchor
        ? `record.transform.${transformAnchor.source}`
      : (
        typeof scenePolicy === 'object' && scenePolicy.anchorSource
          ? scenePolicy.anchorSource
          : 'caller-default'
      ),
  };
}

export function resolveSceneRecordAnchorToTerrain(record, scenePolicy = false) {
  return resolveSceneRecordPlacementPolicy(record, scenePolicy).anchorToTerrain;
}

export function resolveSceneRecordElevation(
  record,
  x,
  y,
  { anchorToTerrain = false, sampleTerrain = null } = {},
) {
  const sample = () => (
    typeof sampleTerrain === 'function'
      ? sampleTerrain(x, y)
      : null
  );
  if (anchorToTerrain) {
    const sampled = sample();
    return Number.isFinite(sampled) ? sampled : null;
  }
  const source = sceneRecordAuthoritativeElevation(record);
  if (source !== null) return source;
  const sampled = sample();
  return Number.isFinite(sampled) ? sampled : null;
}

function resolveAnchorToTerrainOption(option, record) {
  if (option && typeof option === 'object') {
    return resolveSceneRecordAnchorToTerrain(record, option);
  }
  if (typeof option === 'function') {
    return Boolean(option(record));
  }
  return Boolean(option);
}

function normalizedSceneAssetId(assetId) {
  return String(assetId ?? '').trim().toLowerCase();
}

export function createSceneSpatialIndex(
  records,
  {
    bucketSize = SCENE_SPATIAL_BUCKET_SIZE,
    excludeAssetIds = null,
  } = {},
) {
  const source = Array.isArray(records) ? records : [];
  const requestedBucketSize = Number(bucketSize);
  const safeBucketSize = Number.isFinite(requestedBucketSize)
    && requestedBucketSize > 0
    ? requestedBucketSize
    : SCENE_SPATIAL_BUCKET_SIZE;
  const excluded = new Set(
    Array.from(excludeAssetIds ?? [], normalizedSceneAssetId)
      .filter(Boolean),
  );
  const bucketsByX = new Map();
  let invalidCount = 0;
  let excludedCount = 0;
  let entryCount = 0;
  let maxRadius = 0;
  let bucketCount = 0;
  let minBucketX = Number.POSITIVE_INFINITY;
  let maxBucketX = Number.NEGATIVE_INFINITY;
  let minBucketY = Number.POSITIVE_INFINITY;
  let maxBucketY = Number.NEGATIVE_INFINITY;
  for (let order = 0; order < source.length; order += 1) {
    const record = source[order];
    const meta = sceneRecordMeta(record);
    if (!meta || !Number.isFinite(meta.x) || !Number.isFinite(meta.y)) {
      invalidCount += 1;
      continue;
    }
    if (excluded.has(meta.assetId)) {
      excludedCount += 1;
      continue;
    }
    const bucketX = Math.floor(meta.x / safeBucketSize);
    const bucketY = Math.floor(meta.y / safeBucketSize);
    let column = bucketsByX.get(bucketX);
    if (!column) {
      column = new Map();
      bucketsByX.set(bucketX, column);
    }
    let bucket = column.get(bucketY);
    if (!bucket) {
      bucket = [];
      column.set(bucketY, bucket);
      bucketCount += 1;
    }
    bucket.push({
      record,
      assetId: meta.assetId,
      x: meta.x,
      y: meta.y,
      radius: meta.radius,
      order,
      renderCache: null,
    });
    entryCount += 1;
    maxRadius = Math.max(maxRadius, meta.radius);
    minBucketX = Math.min(minBucketX, bucketX);
    maxBucketX = Math.max(maxBucketX, bucketX);
    minBucketY = Math.min(minBucketY, bucketY);
    maxBucketY = Math.max(maxBucketY, bucketY);
  }
  if (entryCount === 0) {
    minBucketX = 0;
    maxBucketX = 0;
    minBucketY = 0;
    maxBucketY = 0;
  }
  return {
    sourceRecords: source,
    bucketSize: safeBucketSize,
    totalCount: source.length,
    invalidCount,
    excludedCount,
    entryCount,
    maxRadius,
    bucketCount,
    minBucketX,
    maxBucketX,
    minBucketY,
    maxBucketY,
    bucketsByX,
    excludeSource: excludeAssetIds instanceof Set ? excludeAssetIds : null,
    excludeAssetIds: excluded,
  };
}

export function querySceneSpatialIndex(
  index,
  {
    x,
    y,
    distance,
    out = [],
    stats = null,
  } = {},
) {
  const centerX = Number(x);
  const centerY = Number(y);
  if (
    !index
    || !(index.bucketsByX instanceof Map)
    || index.entryCount <= 0
    || !Number.isFinite(centerX)
    || !Number.isFinite(centerY)
  ) {
    return out;
  }
  const queryDistance = Math.max(0, Number(distance) || 0);
  const reach = queryDistance + Math.max(0, Number(index.maxRadius) || 0);
  const bucketSize = index.bucketSize;
  const minBucketX = Math.max(
    index.minBucketX,
    Math.floor((centerX - reach) / bucketSize),
  );
  const maxBucketX = Math.min(
    index.maxBucketX,
    Math.floor((centerX + reach) / bucketSize),
  );
  const minBucketY = Math.max(
    index.minBucketY,
    Math.floor((centerY - reach) / bucketSize),
  );
  const maxBucketY = Math.min(
    index.maxBucketY,
    Math.floor((centerY + reach) / bucketSize),
  );
  if (
    minBucketX > maxBucketX
    || minBucketY > maxBucketY
  ) {
    return out;
  }
  const bucketYCount = maxBucketY - minBucketY + 1;
  let cellLookups = 0;
  let bucketsVisited = 0;
  let entriesVisited = 0;
  for (let bucketX = minBucketX; bucketX <= maxBucketX; bucketX += 1) {
    const column = index.bucketsByX.get(bucketX);
    if (!column) {
      cellLookups += bucketYCount;
      continue;
    }
    for (let bucketY = minBucketY; bucketY <= maxBucketY; bucketY += 1) {
      cellLookups += 1;
      const bucket = column.get(bucketY);
      if (!bucket) continue;
      bucketsVisited += 1;
      for (let entryIndex = 0; entryIndex < bucket.length; entryIndex += 1) {
        out.push(bucket[entryIndex]);
        entriesVisited += 1;
      }
    }
  }
  if (stats && typeof stats === 'object') {
    stats.cellLookups = (Number(stats.cellLookups) || 0) + cellLookups;
    stats.bucketsVisited = (Number(stats.bucketsVisited) || 0) + bucketsVisited;
    stats.entriesVisited = (Number(stats.entriesVisited) || 0) + entriesVisited;
  }
  return out;
}
export const PLAYER_DEFAULT_VISIBLE_GROUPS = Object.freeze([
  'Hair01',
  'Ears',
  'Robebody',
  'Longskirt',
  'Boots',
  'Head',
  'Gloves01',
]);
export function createDefaultCamera(clientUnitScale = WORLD_CLIENT_UNIT_SCALE) {
  const scale = Number.isFinite(clientUnitScale) && clientUnitScale > 0
    ? clientUnitScale
    : WORLD_CLIENT_UNIT_SCALE;
  // World cameras treat heightOffset as the terrain-relative focus height.
  // The orbit pitch and distance position the eye relative to that focus.
  return Object.freeze({
    yaw: 0,
    pitch: GAYAX_CAMERA_SPEC.pitch,
    distance: GAYAX_CAMERA_SPEC.distance * scale,
    heightOffset: GAYAX_CAMERA_SPEC.heightOffset * scale,
    minDistance: GAYAX_CAMERA_SPEC.minDistance * scale,
    maxDistance: GAYAX_CAMERA_SPEC.maxDistance * scale,
    minHeightOffset: GAYAX_CAMERA_SPEC.minHeightOffset * scale,
    maxHeightOffset: GAYAX_CAMERA_SPEC.maxHeightOffset * scale,
    fovHorizontal: GAYAX_HORIZONTAL_FOV,
    fovY: horizontalFovToVerticalFov(GAYAX_HORIZONTAL_FOV, 16 / 9),
    near: GAYAX_CAMERA_SPEC.near * scale,
    far: GAYAX_CAMERA_SPEC.far * scale,
    collisionSafetyMargin: GAYAX_CAMERA_SPEC.collisionSafetyMargin * scale,
  });
}

export function createStaggeredMaintenanceScheduler(taskDefinitions = []) {
  const tasks = taskDefinitions.map((definition, index) => ({
    name: String(definition?.name ?? `task-${index}`),
    intervalMs: Math.max(0, Number(definition?.intervalMs) || 0),
    run: definition?.run,
    index,
    nextAt: Number.NEGATIVE_INFINITY,
    runs: 0,
    lastRunAt: null,
    lastDurationMs: 0,
    totalDurationMs: 0,
    maxDurationMs: 0,
  }));
  const nowMs = () => (
    typeof performance !== 'undefined'
    && typeof performance.now === 'function'
      ? performance.now()
      : Date.now()
  );
  let lastSelectionAt = null;
  return {
    next(timestamp) {
      const now = Number.isFinite(Number(timestamp)) ? Number(timestamp) : 0;
      let selected = null;
      for (const task of tasks) {
        if (now < task.nextAt) continue;
        if (
          !selected
          || task.nextAt < selected.nextAt
          || (task.nextAt === selected.nextAt && task.index < selected.index)
        ) {
          selected = task;
        }
      }
      if (!selected) return null;
      selected.runs += 1;
      selected.lastRunAt = now;
      selected.nextAt = now + selected.intervalMs;
      lastSelectionAt = now;
      if (typeof selected.run === 'function') {
        const startedAt = nowMs();
        try {
          selected.run(now);
        } finally {
          const durationMs = Math.max(0, nowMs() - startedAt);
          selected.lastDurationMs = durationMs;
          selected.totalDurationMs += durationMs;
          selected.maxDurationMs = Math.max(
            selected.maxDurationMs,
            durationMs,
          );
        }
      }
      return selected.name;
    },
    reset() {
      for (const task of tasks) {
        task.nextAt = Number.NEGATIVE_INFINITY;
        task.runs = 0;
        task.lastRunAt = null;
        task.lastDurationMs = 0;
        task.totalDurationMs = 0;
        task.maxDurationMs = 0;
      }
      lastSelectionAt = null;
    },
    snapshot() {
      return {
        lastSelectionAt,
        tasks: tasks.map((task) => ({
          name: task.name,
          intervalMs: task.intervalMs,
          nextAt: Number.isFinite(task.nextAt) ? task.nextAt : null,
          runs: task.runs,
          lastRunAt: task.lastRunAt,
          lastDurationMs: Number(task.lastDurationMs.toFixed(3)),
          totalDurationMs: Number(task.totalDurationMs.toFixed(3)),
          maxDurationMs: Number(task.maxDurationMs.toFixed(3)),
        })),
      };
    },
  };
}

export function cameraYawFromSpawnHeading(headingDegrees) {
  const heading = Number(headingDegrees);
  if (!Number.isFinite(heading)) return 0;
  return normalizeAngle((-heading * Math.PI) / 180);
}

function finiteActorPoint(actor) {
  const x = Number(actor?.rx ?? actor?.x);
  const y = Number(actor?.ry ?? actor?.y);
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

function cameraYawTowardPoint(from, target, fallbackYaw) {
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  if (Math.hypot(dx, dy) <= 0.001) {
    return normalizeAngle(Number(fallbackYaw) || 0);
  }
  return normalizeAngle(Math.atan2(-dx, -dy));
}

const ENTRY_FRAMING_STRUCTURE_ASSET_PATTERN =
  /^building-(?:ge-(?:1buil|2buil|b06|stable|smithy|windmill|waterwheel)|es-(?:1buil|2buil|12buil|stable|smithy|windmill|waterwheel|01build|02build|03build)|el-(?:1buil|2buil|12buil|stable|smithy|windmill|waterwheel|guardtower|camp))/;

function resolveEntryBuildingCluster(worldInput, selfPosition) {
  const records = Array.isArray(worldInput?.environmentScene?.records)
    ? worldInput.environmentScene.records
    : [];
  const buildings = [];
  for (const record of records) {
    if (
      record?.kind !== 'building'
      || !ENTRY_FRAMING_STRUCTURE_ASSET_PATTERN.test(String(record?.assetId ?? ''))
    ) {
      continue;
    }
    const x = Number(record?.x ?? record?.coordinate?.modernLocalX);
    const y = Number(record?.y ?? record?.coordinate?.modernLocalY);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      buildings.push({ x, y });
    }
  }
  if (buildings.length === 0) return null;

  let best = null;
  for (const center of buildings) {
    const centerDistance = Math.hypot(
      center.x - selfPosition.x,
      center.y - selfPosition.y,
    );
    if (centerDistance > ENTRY_FRAMING_RADIUS) continue;
    const members = buildings.filter((building) => (
      Math.hypot(building.x - center.x, building.y - center.y)
        <= ENTRY_FRAMING_CLUSTER_RADIUS
    ));
    const count = members.length;
    const score = count / (
      1 + centerDistance / ENTRY_FRAMING_CLUSTER_RADIUS
    );
    if (
      !best
      || score > best.score + 1e-9
      || (
        Math.abs(score - best.score) <= 1e-9
        && centerDistance < best.centerDistance
      )
    ) {
      const target = {
        x: members.reduce((total, building) => total + building.x, 0) / count,
        y: members.reduce((total, building) => total + building.y, 0) / count,
      };
      best = {
        count,
        score,
        centerDistance,
        target,
      };
    }
  }
  if (
    !best
    || best.count < 3
    || best.score < ENTRY_FRAMING_MIN_CLUSTER_SCORE
  ) {
    return null;
  }
  return best;
}

export function resolveEntryCameraFraming(
  worldInput,
  selfPositionInput,
  fallbackYawInput = 0,
) {
  const fallbackYaw = normalizeAngle(
    Number.isFinite(Number(fallbackYawInput)) ? Number(fallbackYawInput) : 0,
  );
  const selfPosition = finiteActorPoint(selfPositionInput);
  const base = {
    yaw: fallbackYaw,
    fallbackYaw,
    source: 'legacy-create-location-heading',
    fidelity: 'legacy-data',
    target: null,
    clusterRecordCount: 0,
    distance: null,
  };
  if (!selfPosition) return base;

  const cluster = resolveEntryBuildingCluster(worldInput, selfPosition);
  if (cluster) {
    return {
      yaw: cameraYawTowardPoint(
        selfPosition,
        cluster.target,
        fallbackYaw,
      ),
      fallbackYaw,
      source: 'environment-building-cluster',
      fidelity: 'web-replica-temporary',
      target: { ...cluster.target },
      clusterRecordCount: cluster.count,
      distance: Math.hypot(
        cluster.target.x - selfPosition.x,
        cluster.target.y - selfPosition.y,
      ),
    };
  }

  const spawn = finiteActorPoint(worldInput?.spawn);
  const spawnDistance = spawn
    ? Math.hypot(spawn.x - selfPosition.x, spawn.y - selfPosition.y)
    : null;
  if (
    worldInput?.starterVillage
    && spawn
    && spawnDistance > ENTRY_FRAMING_STARTER_RESTORE_RADIUS
  ) {
    return {
      yaw: cameraYawTowardPoint(selfPosition, spawn, fallbackYaw),
      fallbackYaw,
      source: 'starter-spawn-restore',
      fidelity: 'web-replica-temporary',
      target: { ...spawn },
      clusterRecordCount: 0,
      distance: spawnDistance,
    };
  }

  return base;
}

function resolveEntryActorPosition(actorsInput, preferredSelfId = null) {
  if (!actorsInput || typeof actorsInput !== 'object') return null;
  const explicit = finiteActorPoint(actorsInput.self);
  if (explicit) return explicit;
  const selfId = preferredSelfId ?? actorsInput.selfId ?? null;
  if (selfId === null || selfId === undefined) return null;
  const players = actorsInput.players;
  if (players instanceof Map) {
    if (players.has(selfId)) return finiteActorPoint(players.get(selfId));
    for (const [id, actor] of players.entries()) {
      if (String(id) === String(selfId)) return finiteActorPoint(actor);
    }
    return null;
  }
  if (Array.isArray(players)) {
    const actor = players.find((entry) => String(entry?.id) === String(selfId));
    return finiteActorPoint(actor);
  }
  return null;
}

export const DEFAULT_CAMERA = createDefaultCamera(WORLD_CLIENT_UNIT_SCALE);

export function orbitCameraAngles(cameraState, deltaX, deltaY) {
  return {
    yaw: normalizeAngle(cameraState.yaw - deltaX * 0.005),
    pitch: clampCameraPitch(cameraState.pitch + deltaY * 0.004),
  };
}

export function zoomCameraDistance(
  distance,
  deltaPixels,
  minimum = DEFAULT_CAMERA.minDistance,
  maximum = DEFAULT_CAMERA.maxDistance,
) {
  return clamp(
    distance * Math.exp(deltaPixels * 0.0012),
    minimum,
    maximum,
  );
}

const FALLBACK_GRID_SEGMENTS = 16;
const DEFAULT_SKY = {
  skyTop: [0.075, 0.12, 0.17],
  horizon: [0.37, 0.42, 0.39],
  ground: [0.19, 0.23, 0.21],
  fog: [0.32, 0.37, 0.36],
  accent: [0.9, 0.7, 0.42],
};
const SUN_DIRECTION = [-0.46, 0.82, 0.34];
export const SCENE_FOG_DISTANCE = 2200;
const ACTOR_HEAD_HEIGHT = 198;

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function finiteNumber(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function isFiniteVector3(value) {
  return (
    (Array.isArray(value) || value instanceof Float32Array)
    && value.length >= 3
    && Number.isFinite(value[0])
    && Number.isFinite(value[1])
    && Number.isFinite(value[2])
  );
}

function normalizeVector3(vector) {
  const length = Math.hypot(vector[0], vector[1], vector[2]);
  if (length <= 1e-12) {
    return [0, 1, 0];
  }
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}

function emptyEnvironmentRenderStats() {
  return {
    total: 0,
    considered: 0,
    real: 0,
    skipped: 0,
    loading: 0,
    culled: 0,
    culledByDistance: 0,
    culledByFrustum: 0,
    frustumTested: 0,
    candidateCount: 0,
    cappedByBudget: 0,
    expectedFailedInstances: 0,
    onDemandRequested: 0,
    blended: 0,
    spatialIndexed: false,
    indexedRecordCount: 0,
    queriedInstanceCount: 0,
    queryBucketCount: 0,
    alphaTestInstances: 0,
    alphaBlendInstances: 0,
    materialColorInstances: 0,
    drawCalls: 0,
    errors: {},
    byKind: {},
    byAsset: {},
    skipReasons: {},
  };
}

function emptyTerrainRenderStats() {
  return {
    total: 0,
    desired: 0,
    tested: 0,
    drawn: 0,
    culledByFrustum: 0,
    fallbackDrawn: 0,
    invalidBounds: 0,
  };
}

function emptyScenePreloadDiagnostics() {
  return {
    recordCount: 0,
    eligibleCount: 0,
    pendingCount: 0,
    batchCount: 0,
    scanKey: null,
    scanCount: 0,
    skippedScans: 0,
    skippedActiveScans: 0,
    spatialIndexed: false,
    indexedRecordCount: 0,
    queriedInstanceCount: 0,
    queryBucketCount: 0,
    lastScanAt: 0,
    nextScanAt: 0,
  };
}

export function environmentPreloadScanKey({
  sceneKind = 'environment',
  generation = 0,
  focus = null,
  cameraEye = null,
  distance = ENVIRONMENT_PRELOAD_DISTANCE,
  limit = ENVIRONMENT_PRELOAD_LIMIT,
  recordCount = 0,
  failedAssetCount = 0,
} = {}) {
  const focusX = finiteNumber(
    Number(focus?.x ?? focus?.[0] ?? cameraEye?.[0]),
    0,
  );
  const focusY = finiteNumber(
    Number(
      focus?.y
      ?? focus?.[2]
      ?? focus?.[1]
      ?? cameraEye?.[2],
    ),
    0,
  );
  const cellSize = ENVIRONMENT_PRELOAD_FOCUS_CELL_SIZE;
  const cellX = Math.round(focusX / cellSize);
  const cellY = Math.round(focusY / cellSize);
  return [
    String(sceneKind),
    Math.max(0, Math.floor(Number(generation) || 0)),
    cellX,
    cellY,
    Math.max(0, Math.round(Number(distance) || 0)),
    Math.max(0, Math.round(Number(limit) || 0)),
    Math.max(0, Math.floor(Number(recordCount) || 0)),
    Math.max(0, Math.floor(Number(failedAssetCount) || 0)),
  ].join(':');
}

function emptyPortalRenderStats() {
  return {
    total: 0,
    real: 0,
    fallback: 0,
    blocked: 0,
    loading: 0,
    errors: {},
    byModel: {},
    blockedReasons: {},
    fallbackReasons: {},
    placements: [],
    cameraIntersections: 0,
    maxWorldHeight: 0,
    maxScreenFraction: 0,
  };
}

export function textureAssetCacheKey(texture, resolvedUrl = null) {
  const kind = String(texture?.kind ?? 'character').trim().toLowerCase()
    || 'character';
  const fileName = String(texture?.fileName ?? '').trim().toLowerCase();
  const url = typeof resolvedUrl === 'string' && resolvedUrl.length > 0
    ? resolvedUrl
    : typeof texture?.url === 'string'
      ? texture.url.trim()
      : '';
  return `${kind}|${url}|${fileName}`;
}

export function characterTextureDrawLayers(baseTexture, overlayTexture = null) {
  if (!baseTexture) {
    return overlayTexture ? [overlayTexture] : [];
  }
  if (!overlayTexture || overlayTexture === baseTexture) {
    return [baseTexture];
  }
  return [baseTexture, overlayTexture];
}

function textureDescriptorEquivalent(left, right) {
  if (!left || !right) return false;
  if (left === right) return true;
  return textureAssetCacheKey(left) === textureAssetCacheKey(right)
    && String(left.url ?? '') === String(right.url ?? '')
    && String(left.id ?? left.appearanceId ?? '')
      === String(right.id ?? right.appearanceId ?? '');
}

export function entryHasBlendedPass(entry) {
  const batches = entry?.gpu?.batches ?? [];
  const appearanceTextures = entry?.appearanceTextures;
  const visibleGroups = entry?.visibleGroups;
  for (const batch of batches) {
    if (batch?.alphaBlend) return true;
    if (
      !appearanceTextures
      || typeof appearanceTextures.get !== 'function'
      || appearanceTextures.size === 0
    ) {
      continue;
    }
    for (const sub of batch?.subPrimitives ?? []) {
      if (sub?.runtime?.alphaId) return true;
      if (
        visibleGroups
        && !visibleGroups.has(sub.group)
        && !visibleGroups.has(sub.name)
      ) {
        continue;
      }
      const overrideTexture = appearanceTextures.get(sub.group)
        ?? appearanceTextures.get(sub.name)
        ?? null;
      if (!overrideTexture) continue;
      const baseDescriptor = (
        sub.isFaceMaterial && entry.faceTexture
          ? entry.faceTexture
          : batch.texture
      );
      if (!textureDescriptorEquivalent(baseDescriptor, overrideTexture)) {
        return true;
      }
    }
  }
  return false;
}

export function canBatchStaticSceneEntry(entry) {
  return entry?.staticBatchDraw === true
    && !entry.runtimeAnimationIndex
    && !entry.visibleGroups
    && !entry.appearanceTextures
    && !entry.appearanceColors
    && !entry.paletteTexture;
}

export function countSceneModelDrawCalls(entries) {
  let count = 0;
  for (const entry of entries) {
    const batches = entry?.gpu?.batches ?? [];
    if (canBatchStaticSceneEntry(entry)) {
      count += batches.length;
      continue;
    }
    for (const batch of batches) {
      count += batch.subPrimitives?.length ?? 0;
    }
  }
  return count;
}

function mixColor(left, right, amount) {
  return [
    left[0] + (right[0] - left[0]) * amount,
    left[1] + (right[1] - left[1]) * amount,
    left[2] + (right[2] - left[2]) * amount,
  ];
}

function parseHexColor(value, fallback) {
  if (typeof value !== 'string') {
    return [...fallback];
  }
  const normalized = value.trim().replace(/^#/, '');
  const expanded = normalized.length === 3
    ? normalized.split('').map((character) => character + character).join('')
    : normalized;
  if (!/^[0-9a-f]{6}$/i.test(expanded)) {
    return [...fallback];
  }
  return [
    parseInt(expanded.slice(0, 2), 16) / 255,
    parseInt(expanded.slice(2, 4), 16) / 255,
    parseInt(expanded.slice(4, 6), 16) / 255,
  ];
}

export function terrainLayout(world) {
  const mapWidth = finiteNumber(Number(world?.terrain?.mapWidth ?? world?.width), 0);
  const mapHeight = finiteNumber(Number(world?.terrain?.mapHeight ?? world?.height), 0);
  const terrain = world?.terrain;
  const available = Boolean(
    terrain
    && Number.isInteger(terrain.width)
    && Number.isInteger(terrain.height)
    && terrain.width > 0
    && terrain.height > 0
    && mapWidth > 0
    && mapHeight > 0,
  );
  if (available) {
    const rawWidth = terrain.width + 1;
    const rawHeight = terrain.height + 1;
    const vertexSpacingX = mapWidth / terrain.width;
    const vertexSpacingY = mapHeight / terrain.height;
    return {
      available: true,
      aligned: (
        terrain.width % TERRAIN_PATCH_TILE_CELLS === 0
        && terrain.height % TERRAIN_PATCH_TILE_CELLS === 0
      ),
      mapWidth,
      mapHeight,
      rawWidth,
      rawHeight,
      columns: Math.ceil(terrain.width / TERRAIN_PATCH_TILE_CELLS),
      rows: Math.ceil(terrain.height / TERRAIN_PATCH_TILE_CELLS),
      patchCells: TERRAIN_PATCH_TILE_CELLS,
      vertexSpacingX,
      vertexSpacingY,
      patchWorldSizeX: vertexSpacingX * TERRAIN_PATCH_TILE_CELLS,
      patchWorldSizeY: vertexSpacingY * TERRAIN_PATCH_TILE_CELLS,
      nominalTileWorldSize: finiteNumber(Number(terrain.tileWorldSize), 7.8125),
      minElevation: finiteNumber(Number(terrain.heightStats?.minZ), null),
      maxElevation: finiteNumber(Number(terrain.heightStats?.maxZ), null),
    };
  }
  return {
    available: false,
    aligned: false,
    mapWidth: Math.max(1, mapWidth),
    mapHeight: Math.max(1, mapHeight),
    rawWidth: TERRAIN_PATCH_VERTICES_PER_SIDE,
    rawHeight: TERRAIN_PATCH_VERTICES_PER_SIDE,
    columns: 1,
    rows: 1,
    patchCells: TERRAIN_PATCH_TILE_CELLS,
    vertexSpacingX: Math.max(1, mapWidth) / TERRAIN_PATCH_TILE_CELLS,
    vertexSpacingY: Math.max(1, mapHeight) / TERRAIN_PATCH_TILE_CELLS,
    patchWorldSizeX: Math.max(1, mapWidth),
    patchWorldSizeY: Math.max(1, mapHeight),
    nominalTileWorldSize: 7.8125,
    minElevation: null,
    maxElevation: null,
  };
}

function compactClientMapRuntimeIdentity(identity) {
  if (!identity) return null;
  return {
    zoneId: identity.zoneId ?? null,
    parentZoneId: identity.parentZoneId ?? null,
    regionZoneId: identity.regionZoneId ?? null,
    runtimeZoneId: identity.runtimeZoneId ?? null,
    parentDisplayName: identity.parentDisplayName ?? null,
    regionDisplayName: identity.regionDisplayName ?? null,
    displayName: identity.displayName ?? null,
  };
}

export function resolveClientBaseMapRuntimeSelection(world) {
  const runtime = world?.clientMap?.baseMapRuntime;
  const usesRuntime = Boolean(runtime && Array.isArray(runtime.layers));
  return {
    sourceField: usesRuntime
      ? runtime.sourceField ?? 'baseMapRuntime.layers'
      : 'baseMapLayers',
    composition: usesRuntime
      ? runtime.composition ?? 'canonical'
      : 'legacy-fallback',
    activationState: usesRuntime
      ? runtime.activationState ?? 'runtime-active'
      : 'legacy-fallback',
    rendererActivated: usesRuntime && runtime.rendererActivated === true,
    identity: compactClientMapRuntimeIdentity(
      runtime?.identity ?? world?.clientMap?.authority,
    ),
  };
}

function normalizeClientBaseMapLayers(world, runtimeLayers) {
  const rawLayers = Array.isArray(runtimeLayers)
    ? runtimeLayers
    : Array.isArray(world?.clientMap?.baseMapLayers)
      ? world.clientMap.baseMapLayers
      : [];
  const layers = [];
  for (const raw of rawLayers) {
    if (layers.length >= CLIENT_BASE_MAP_ATLAS_MAX_LAYERS) break;
    const rect = raw?.worldRect;
    const sourceZoneId = String(raw?.sourceZoneId ?? '').trim();
    const fallbackPngUrl = /^\d{3}$/.test(sourceZoneId)
      ? `/api/client-map/assets/base${sourceZoneId}.png`
      : null;
    const fallbackDdsUrl = /^\d{3}$/.test(sourceZoneId)
      ? `/api/client-map/assets/base${sourceZoneId}.dds`
      : null;
    const rawAssetUrl = typeof raw?.assetUrl === 'string'
      && CLIENT_BASE_MAP_ASSET_PATTERN.test(raw.assetUrl)
      ? raw.assetUrl
      : null;
    const rawPngAssetUrl = typeof raw?.pngAssetUrl === 'string'
      && CLIENT_BASE_MAP_ASSET_PATTERN.test(raw.pngAssetUrl)
      ? raw.pngAssetUrl
      : null;
    const pngAssetUrl = rawAssetUrl ?? rawPngAssetUrl ?? fallbackPngUrl;
    const rawDdsAssetUrl = typeof raw?.ddsAssetUrl === 'string'
      && CLIENT_BASE_MAP_DDS_ASSET_PATTERN.test(raw.ddsAssetUrl)
      ? raw.ddsAssetUrl
      : null;
    const ddsAssetUrl = rawDdsAssetUrl ?? fallbackDdsUrl;
    if (
      !pngAssetUrl
      || !ddsAssetUrl
      || !rect
      || !/^\d{3}$/.test(sourceZoneId)
    ) {
      continue;
    }
    const bounds = [
      Number(rect.minX),
      Number(rect.minY),
      Number(rect.maxX),
      Number(rect.maxY),
    ];
    if (
      bounds.some((value) => !Number.isFinite(value))
      || bounds[2] <= bounds[0]
      || bounds[3] <= bounds[1]
    ) {
      continue;
    }
    layers.push({
      layerIndex: layers.length,
      sourceZoneId,
      assetUrl: pngAssetUrl,
      pngAssetUrl,
      ddsAssetUrl,
      rect: {
        minX: bounds[0],
        minY: bounds[1],
        maxX: bounds[2],
        maxY: bounds[3],
        width: bounds[2] - bounds[0],
        height: bounds[3] - bounds[1],
      },
      mappingBasis: raw.mappingBasis ?? world?.clientMap?.baseMapPresentation?.mappingBasis ?? null,
    });
  }
  return layers;
}

export function resolveClientBaseMapLayers(world) {
  return normalizeClientBaseMapLayers(
    world,
    world?.clientMap?.baseMapRuntime?.layers,
  );
}

function isZone299ClientBaseMapWorld(world) {
  const identity =
    world?.clientMap?.baseMapRuntime?.identity
    ?? world?.clientMap?.authority;
  return (
    String(world?.id ?? '') === '299'
    || String(identity?.runtimeZoneId ?? '') === '299'
    || world?.clientMap?.baseMapRuntime?.mosaic?.parentZoneId === 299
  );
}

export function resolveClientBaseMapEffectiveLayers(world) {
  const mosaicLayers = world?.clientMap?.baseMapRuntime?.mosaic?.layers;
  if (Array.isArray(mosaicLayers)) {
    return normalizeClientBaseMapLayers(world, mosaicLayers);
  }
  if (isZone299ClientBaseMapWorld(world)) return [];
  return resolveClientBaseMapLayers(world);
}

export function resolveClientBaseMapEffectiveLayerSelectionPolicy(world) {
  const mosaic = world?.clientMap?.baseMapRuntime?.mosaic;
  if (isZone299ClientBaseMapWorld(world)) {
    return mosaic?.layerSelectionPolicy
      ?? 'e202-chunk-mosaic-fail-closed';
  }
  return world?.clientMap?.baseMapRuntime?.layerSelectionPolicy
    ?? 'weighted-neighbor-blend';
}

function zone299MosaicRuntimeError(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  error.details = details;
  return error;
}

function exactMosaicNumber(left, right, label) {
  if (!Number.isFinite(left) || left !== right) {
    throw zone299MosaicRuntimeError(
      'ZONE299_MOSAIC_RUNTIME_DRIFT',
      `Zone 299 运行时拼图 ${label} 漂移：${left} != ${right}`,
      { left, right },
    );
  }
}

function mosaicRectMatches(rect, expected) {
  return Boolean(
    rect
    && ['minX', 'minY', 'maxX', 'maxY', 'width', 'height'].every(
      (key) => Number(rect[key]) === expected[key],
    ),
  );
}

export function validateClientBaseMapZone299Mosaic(
  mosaic,
  layers = null,
) {
  if (
    !mosaic
    || typeof mosaic !== 'object'
    || mosaic.schema !== ZONE_299_RUNTIME_MOSAIC_SCHEMA
  ) {
    throw zone299MosaicRuntimeError(
      'ZONE299_MOSAIC_RUNTIME_INVALID',
      'Zone 299 运行时拼图缺失或 schema 不匹配',
      { schema: mosaic?.schema ?? null },
    );
  }
  if (mosaic.status !== 'ready') {
    throw zone299MosaicRuntimeError(
      mosaic.error?.code ?? 'ZONE299_MOSAIC_RUNTIME_BLOCKED',
      mosaic.error?.message ?? 'Zone 299 运行时拼图已 fail-closed',
      { error: mosaic.error ?? null },
    );
  }
  if (
    mosaic.layerSelectionPolicy !== ZONE_299_RUNTIME_MOSAIC_POLICY
    || mosaic.mode !== 'e202-candidate-first-hit-runtime-mosaic'
    || mosaic.mappingBasis !== 'E202-candidate-first-hit-y-down'
    || mosaic.parentZoneId !== 299
    || mosaic.chunkWorldUnits !== 500
    || mosaic.occupancyClaim !== false
    || mosaic.slotResidencyClaimed !== false
    || mosaic.drawGateClaimed !== false
    || mosaic.pixelParityClaimed !== false
  ) {
    throw zone299MosaicRuntimeError(
      'ZONE299_MOSAIC_RUNTIME_DRIFT',
      'Zone 299 运行时拼图策略或证据边界无效',
    );
  }
  for (const key of ['minX', 'minY', 'maxX', 'maxY', 'width', 'height']) {
    exactMosaicNumber(
      Number(mosaic.parentBounds?.[key]),
      ZONE_299_RUNTIME_MOSAIC_BOUNDS[key],
      `parentBounds.${key}`,
    );
  }
  for (const key of [
    'xMin',
    'yMin',
    'xMaxExclusive',
    'yMaxExclusive',
    'width',
    'height',
  ]) {
    exactMosaicNumber(
      Number(mosaic.grid?.[key]),
      ZONE_299_RUNTIME_MOSAIC_GRID[key],
      `grid.${key}`,
    );
  }
  if (
    !Array.isArray(mosaic.sourceZoneIds)
    || mosaic.sourceZoneIds.length
      !== ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS.length
    || mosaic.sourceZoneIds.some(
      (zoneId, index) => (
        String(zoneId)
          !== ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS[index]
      ),
    )
    || !Array.isArray(mosaic.layers)
    || mosaic.layers.length !== 6
  ) {
    throw zone299MosaicRuntimeError(
      'ZONE299_MOSAIC_RUNTIME_SOURCE_DRIFT',
      'Zone 299 运行时拼图源区或图层集合不完整',
    );
  }
  mosaic.layers.forEach((layer, index) => {
    const zoneId = ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS[index];
    const origin = ZONE_299_RUNTIME_MOSAIC_SOURCE_CHUNK_ORIGINS[zoneId];
    const expectedRect = {
      minX: (origin.x - 1000) * 500,
      minY: (origin.y - 1000) * 500,
      maxX: (origin.x - 1000 + 10) * 500,
      maxY: (origin.y - 1000 + 10) * 500,
      width: 5000,
      height: 5000,
    };
    const expectedPng = `/api/client-map/assets/base${zoneId}.png`;
    const expectedDds = `/api/client-map/assets/base${zoneId}.dds`;
    const shapes = [
      ['layer.rect', layer?.rect],
      ['layer.worldRect', layer?.worldRect],
      ['layer.sourceBounds', layer?.sourceBounds],
    ];
    const rectsMatch = shapes.every(([, rect]) => (
      mosaicRectMatches(rect, expectedRect)
    ));
    if (
      layer?.layerIndex !== index
      || layer.sourceZoneId !== zoneId
      || layer.assetUrl !== expectedPng
      || layer.pngAssetUrl !== expectedPng
      || layer.ddsAssetUrl !== expectedDds
      || layer.mappingBasis !== 'E202-candidate-first-hit-y-down'
      || !rectsMatch
    ) {
      throw zone299MosaicRuntimeError(
        'ZONE299_MOSAIC_RUNTIME_LAYER_DRIFT',
        `Zone 299 运行时拼图第 ${index} 个源层身份、资源或范围漂移`,
      );
    }
  });
  if (
    Array.isArray(layers)
    && (
      layers.length !== 6
      || layers.some(
        (layer, index) => (
          layer.sourceZoneId
            !== ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS[index]
        ),
      )
    )
  ) {
    throw zone299MosaicRuntimeError(
      'ZONE299_MOSAIC_RUNTIME_LAYER_DRIFT',
      'Zone 299 解码图层顺序与 6 源区拼图不一致',
      {
        actual: Array.isArray(layers)
          ? layers.map((layer) => layer?.sourceZoneId ?? null)
          : null,
      },
    );
  }
  if (
    !Array.isArray(mosaic.cells)
    || mosaic.cells.length !== 960
    || !Array.isArray(mosaic.patches)
    || mosaic.patches.length !== 71
  ) {
    throw zone299MosaicRuntimeError(
      'ZONE299_MOSAIC_RUNTIME_CENSUS_DRIFT',
      'Zone 299 运行时拼图必须包含 960 格与 71 个无损 patch',
    );
  }
  const expectedResolution = {
    direct: 500,
    neighbor: 279,
    empty: 181,
  };
  const actualResolution = {
    direct: 0,
    neighbor: 0,
    empty: 0,
  };
  const actualSelectedByZone = {};
  const actualNeighborByZone = {};
  const zoneIdByLayerIndex = new Map(
    ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS.map(
      (zoneId, index) => [index, zoneId],
    ),
  );
  mosaic.cells.forEach((cell, index) => {
    const expectedX =
      ZONE_299_RUNTIME_MOSAIC_GRID.xMin
      + (index % ZONE_299_RUNTIME_MOSAIC_GRID.width);
    const expectedY =
      ZONE_299_RUNTIME_MOSAIC_GRID.yMin
      + Math.floor(index / ZONE_299_RUNTIME_MOSAIC_GRID.width);
    if (
      cell?.index !== index
      || cell.centerChunk?.x !== expectedX
      || cell.centerChunk?.y !== expectedY
      || !Object.hasOwn(expectedResolution, cell.resolution)
    ) {
      throw zone299MosaicRuntimeError(
        'ZONE299_MOSAIC_RUNTIME_CELL_DRIFT',
        `Zone 299 运行时拼图第 ${index} 格坐标或解析类型无效`,
      );
    }
    actualResolution[cell.resolution] += 1;
    const offsetIndex = cell.selectorOffsetIndex;
    const offset = Number.isInteger(offsetIndex)
      ? ZONE_299_RUNTIME_MOSAIC_NEIGHBOR_OFFSETS[offsetIndex]
      : null;
    if (cell.resolution === 'empty') {
      if (
        cell.layerIndex !== -1
        || cell.sourceZoneId !== null
        || cell.targetChunk !== null
        || cell.sourceChunk !== null
        || cell.selectorOffsetIndex !== null
        || cell.renderOwner !== 'terrain-fallback'
        || cell.terrainFallback !== true
        || cell.occupancyClaim !== false
      ) {
        throw zone299MosaicRuntimeError(
          'ZONE299_MOSAIC_RUNTIME_CELL_DRIFT',
          `Zone 299 空位 ${index} 必须保持显式 terrain-fallback/no-owner`,
        );
      }
      return;
    }
    if (
      cell.layerIndex !== 0
      && cell.layerIndex !== 1
      && cell.layerIndex !== 2
      && cell.layerIndex !== 3
      && cell.layerIndex !== 4
      && cell.layerIndex !== 5
    ) {
      throw zone299MosaicRuntimeError(
        'ZONE299_MOSAIC_RUNTIME_CELL_DRIFT',
        `Zone 299 单元格 ${index} 的 layerIndex 越界`,
      );
    }
    const expectedZoneId = zoneIdByLayerIndex.get(cell.layerIndex);
    actualSelectedByZone[expectedZoneId] =
      (actualSelectedByZone[expectedZoneId] ?? 0) + 1;
    if (cell.resolution === 'neighbor') {
      actualNeighborByZone[expectedZoneId] =
        (actualNeighborByZone[expectedZoneId] ?? 0) + 1;
    }
    const origin = ZONE_299_RUNTIME_MOSAIC_SOURCE_CHUNK_ORIGINS[expectedZoneId];
    const expectedTargetChunk = offset
      ? {
          x: expectedX + offset[0],
          y: expectedY + offset[1],
        }
      : null;
    const expectedSourceChunk = expectedTargetChunk && origin
      ? {
          x: expectedTargetChunk.x - origin.x,
          y: expectedTargetChunk.y - origin.y,
        }
      : null;
    if (
      cell.sourceZoneId !== expectedZoneId
      || cell.renderOwner !== 'source-zone'
      || cell.terrainFallback !== false
      || cell.occupancyClaim !== false
      || (
        cell.resolution === 'direct'
        && offsetIndex !== 0
      )
      || (
        cell.resolution === 'neighbor'
        && (
          offsetIndex === null
          || offsetIndex < 1
          || offsetIndex >= ZONE_299_RUNTIME_MOSAIC_NEIGHBOR_OFFSETS.length
        )
      )
      || !expectedTargetChunk
      || cell.targetChunk?.x !== expectedTargetChunk.x
      || cell.targetChunk?.y !== expectedTargetChunk.y
      || !Number.isInteger(cell.sourceChunk?.x)
      || !Number.isInteger(cell.sourceChunk?.y)
      || cell.sourceChunk.x < 0
      || cell.sourceChunk.x >= 10
      || cell.sourceChunk.y < 0
      || cell.sourceChunk.y >= 10
      || !expectedSourceChunk
      || cell.sourceChunk.x !== expectedSourceChunk.x
      || cell.sourceChunk.y !== expectedSourceChunk.y
    ) {
      throw zone299MosaicRuntimeError(
        'ZONE299_MOSAIC_RUNTIME_CELL_DRIFT',
        `Zone 299 单元格 ${index} 的源层、offset 或源块映射漂移`,
      );
    }
  });
  for (const key of Object.keys(expectedResolution)) {
    exactMosaicNumber(
      actualResolution[key],
      expectedResolution[key],
      `resolution.${key}`,
    );
  }
  const patchCoverage = new Uint8Array(
    ZONE_299_RUNTIME_MOSAIC_GRID.width
    * ZONE_299_RUNTIME_MOSAIC_GRID.height,
  );
  let patchCellCount = 0;
  mosaic.patches.forEach((patch, patchIndex) => {
    const sourceIndex = ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS.indexOf(
      String(patch?.sourceZoneId ?? ''),
    );
    const offset = Number.isInteger(patch?.selectorOffsetIndex)
      ? ZONE_299_RUNTIME_MOSAIC_NEIGHBOR_OFFSETS[patch.selectorOffsetIndex]
      : null;
    const rect = patch?.centerChunkRect;
    const xMin = Number(rect?.xMin);
    const yMin = Number(rect?.yMin);
    const width = Number(rect?.width);
    const height = Number(rect?.height);
    const targetXMin = xMin + offset?.[0];
    const targetYMin = yMin + offset?.[1];
    const targetChunkRect = {
      xMin: targetXMin,
      yMin: targetYMin,
      xMaxExclusive: targetXMin + width,
      yMaxExclusive: targetYMin + height,
      width,
      height,
    };
    const targetWorldRect = {
      minX: (targetXMin - 1000) * 500,
      minY: (targetYMin - 1000) * 500,
      maxX: (targetXMin + width - 1000) * 500,
      maxY: (targetYMin + height - 1000) * 500,
      width: width * 500,
      height: height * 500,
    };
    if (
      sourceIndex < 0
      || patch.layerIndex !== sourceIndex
      || !offset
      || patch.dx !== offset[0]
      || patch.dy !== offset[1]
      || (
        patch.resolution === 'direct'
          ? patch.selectorOffsetIndex !== 0
          : patch.resolution === 'neighbor'
            ? patch.selectorOffsetIndex <= 0
            : true
      )
      || !Number.isInteger(xMin)
      || !Number.isInteger(yMin)
      || !Number.isInteger(width)
      || !Number.isInteger(height)
      || width < 1
      || height < 1
      || xMin < ZONE_299_RUNTIME_MOSAIC_GRID.xMin
      || yMin < ZONE_299_RUNTIME_MOSAIC_GRID.yMin
      || xMin + width > ZONE_299_RUNTIME_MOSAIC_GRID.xMaxExclusive
      || yMin + height > ZONE_299_RUNTIME_MOSAIC_GRID.yMaxExclusive
      || rect.xMaxExclusive !== xMin + width
      || rect.yMaxExclusive !== yMin + height
      || patch.cellCount !== width * height
      || patch.targetChunkRect?.xMin !== targetChunkRect.xMin
      || patch.targetChunkRect?.yMin !== targetChunkRect.yMin
      || patch.targetChunkRect?.xMaxExclusive
        !== targetChunkRect.xMaxExclusive
      || patch.targetChunkRect?.yMaxExclusive
        !== targetChunkRect.yMaxExclusive
      || patch.targetChunkRect?.width !== width
      || patch.targetChunkRect?.height !== height
      || !mosaicRectMatches(patch.targetWorldRect, targetWorldRect)
      || patch.occupiedWorldArea !== patch.cellCount * 250000
    ) {
      throw zone299MosaicRuntimeError(
        'ZONE299_MOSAIC_RUNTIME_PATCH_DRIFT',
        `Zone 299 第 ${patchIndex} 个运行时 patch 元数据无效`,
      );
    }
    for (let y = yMin; y < yMin + height; y += 1) {
      for (let x = xMin; x < xMin + width; x += 1) {
        const cellIndex =
          (x - ZONE_299_RUNTIME_MOSAIC_GRID.xMin)
          + (y - ZONE_299_RUNTIME_MOSAIC_GRID.yMin)
            * ZONE_299_RUNTIME_MOSAIC_GRID.width;
        const cell = mosaic.cells[cellIndex];
        if (
          patchCoverage[cellIndex] !== 0
          || !cell
          || cell.resolution === 'empty'
          || cell.layerIndex !== patch.layerIndex
          || cell.sourceZoneId !== String(patch.sourceZoneId)
          || cell.selectorOffsetIndex !== patch.selectorOffsetIndex
          || cell.resolution !== patch.resolution
        ) {
          throw zone299MosaicRuntimeError(
            'ZONE299_MOSAIC_RUNTIME_PATCH_DRIFT',
            `Zone 299 第 ${patchIndex} 个运行时 patch 与第 ${cellIndex} 格不一致`,
          );
        }
        patchCoverage[cellIndex] = 1;
        patchCellCount += 1;
      }
    }
  });
  for (let index = 0; index < mosaic.cells.length; index += 1) {
    const expectedCoverage = mosaic.cells[index].resolution === 'empty'
      ? 0
      : 1;
    if (patchCoverage[index] !== expectedCoverage) {
      throw zone299MosaicRuntimeError(
        'ZONE299_MOSAIC_RUNTIME_PATCH_DRIFT',
        `Zone 299 第 ${index} 格 patch 覆盖次数无效`,
      );
    }
  }
  if (patchCellCount !== 779) {
    throw zone299MosaicRuntimeError(
      'ZONE299_MOSAIC_RUNTIME_PATCH_DRIFT',
      'Zone 299 运行时 patch 必须恰好覆盖 779 个可渲染格',
    );
  }
  if (
    mosaic.summary?.cellCount !== 960
    || mosaic.summary?.renderableCells !== 779
    || mosaic.summary?.terrainFallbackCells !== 181
    || mosaic.summary?.patchCount !== 71
    || mosaic.summary?.resolutionCounts?.direct !== actualResolution.direct
    || mosaic.summary?.resolutionCounts?.neighbor !== actualResolution.neighbor
    || mosaic.summary?.resolutionCounts?.empty !== actualResolution.empty
    || mosaic.summary?.coveredWorldArea !== 194750000
    || mosaic.summary?.terrainFallbackWorldArea !== 45250000
  ) {
    throw zone299MosaicRuntimeError(
      'ZONE299_MOSAIC_RUNTIME_CENSUS_DRIFT',
      'Zone 299 运行时拼图 summary 与逐格 census 不一致',
    );
  }
  const expectedSelectedByZone = {
    200: 171,
    201: 126,
    202: 135,
    203: 135,
    204: 181,
    405: 31,
  };
  const expectedNeighborByZone = {
    200: 71,
    201: 26,
    202: 35,
    203: 35,
    204: 81,
    405: 31,
  };
  for (const zoneId of ZONE_299_RUNTIME_MOSAIC_SOURCE_ZONE_IDS) {
    if (
      mosaic.summary?.selectedByZone?.[zoneId]
        !== expectedSelectedByZone[zoneId]
      || mosaic.summary?.neighborByZone?.[zoneId]
        !== expectedNeighborByZone[zoneId]
      || actualSelectedByZone[zoneId] !== expectedSelectedByZone[zoneId]
      || actualNeighborByZone[zoneId] !== expectedNeighborByZone[zoneId]
    ) {
      throw zone299MosaicRuntimeError(
        'ZONE299_MOSAIC_RUNTIME_CENSUS_DRIFT',
        `Zone 299 运行时拼图源区 ${zoneId} 的直选/邻域 census 漂移`,
      );
    }
  }
  const firstForeignIndex =
    (1011 - ZONE_299_RUNTIME_MOSAIC_GRID.xMin)
    + (1023 - ZONE_299_RUNTIME_MOSAIC_GRID.yMin)
      * ZONE_299_RUNTIME_MOSAIC_GRID.width;
  const firstForeign = mosaic.cells[firstForeignIndex];
  if (
    firstForeign?.resolution !== 'neighbor'
    || firstForeign?.layerIndex !== 5
    || firstForeign?.sourceZoneId !== '405'
    || firstForeign?.sourceChunk?.x !== 0
    || firstForeign?.sourceChunk?.y !== 0
  ) {
    throw zone299MosaicRuntimeError(
      'ZONE299_MOSAIC_RUNTIME_FIRST_FOREIGN_DRIFT',
      'Zone 299 首外来格 (1011,1023) 未指向 Zone 405 局部块 (0,0)',
    );
  }
  return Object.freeze({
    cellCount: 960,
    renderableCells: 779,
    terrainFallbackCells: 181,
    patchCount: 71,
    resolutionCounts: actualResolution,
  });
}

export function buildClientBaseMapZone299MosaicTextureData(mosaic) {
  const summary = validateClientBaseMapZone299Mosaic(mosaic);
  const data = new Uint8Array(
    ZONE_299_RUNTIME_MOSAIC_GRID.width
    * ZONE_299_RUNTIME_MOSAIC_GRID.height
    * 4,
  );
  for (const cell of mosaic.cells) {
    if (cell.resolution === 'empty') continue;
    const offset = cell.index * 4;
    data[offset] = cell.layerIndex + 1;
    data[offset + 1] = cell.sourceChunk.x;
    data[offset + 2] = cell.sourceChunk.y;
    data[offset + 3] = cell.resolution === 'direct' ? 1 : 2;
  }
  return {
    width: ZONE_299_RUNTIME_MOSAIC_GRID.width,
    height: ZONE_299_RUNTIME_MOSAIC_GRID.height,
    data,
    ...summary,
    occupancyClaim: false,
    slotResidencyClaimed: false,
    drawGateClaimed: false,
  };
}

export function resolveClientBaseMapTexturePolicy({
  textureCompressionEnabled = CLIENT_BASE_MAP_TEXTURE_COMPRESSION_ENABLED,
  s3tcSupported = false,
  compressedTextureArraySupported = false,
  useResource = true,
} = {}) {
  const compressionEnabled = Boolean(textureCompressionEnabled);
  const s3tcReady = Boolean(s3tcSupported);
  const compressedArrayReady = Boolean(compressedTextureArraySupported);
  const reasons = [];
  if (!compressionEnabled) reasons.push('texture-compression-disabled');
  if (!s3tcReady) reasons.push('s3tc-extension-unavailable');
  if (!compressedArrayReady) {
    reasons.push('compressed-texture-array-unavailable');
  }
  const ddsGateEnabled =
    compressionEnabled && s3tcReady && compressedArrayReady;
  if (ddsGateEnabled) {
    reasons.push('texture-compression-and-dxt1-capability-enabled');
  }
  const selectedEncoding = ddsGateEnabled ? 'dds' : 'png';
  return {
    schema: CLIENT_BASE_MAP_TEXTURE_POLICY_SCHEMA,
    policy: 'original-device-gated-codec',
    textureCompressionEnabled: compressionEnabled,
    s3tcSupported: s3tcReady,
    compressedTextureArraySupported: compressedArrayReady,
    selectedEncoding,
    selectedAssetExtension: selectedEncoding,
    ddsGateEnabled,
    ddsFailureFallback: 'none',
    capabilityFallbackToPng: selectedEncoding === 'png',
    useResource: Boolean(useResource),
    useResourceControlsCodec: false,
    reason: reasons[0] ?? null,
    reasons,
  };
}

export function buildClientBaseMapRectData(layers) {
  const rects = new Float32Array(CLIENT_BASE_MAP_ATLAS_MAX_LAYERS * 4);
  const list = Array.isArray(layers) ? layers.slice(0, CLIENT_BASE_MAP_ATLAS_MAX_LAYERS) : [];
  list.forEach((layer, index) => {
    rects[index * 4] = layer.rect.minX;
    rects[index * 4 + 1] = layer.rect.minY;
    rects[index * 4 + 2] = layer.rect.maxX;
    rects[index * 4 + 3] = layer.rect.maxY;
  });
  return rects;
}

export function patchCoordFromWorld(layout, x, y) {
  const worldX = clamp(finiteNumber(x, 0), 0, layout.mapWidth);
  const worldY = clamp(finiteNumber(y, 0), 0, layout.mapHeight);
  const gridX = worldX / layout.vertexSpacingX;
  const gridY = worldY / layout.vertexSpacingY;
  const tileX = clamp(
    Math.floor(gridX / TERRAIN_PATCH_TILE_CELLS),
    0,
    layout.columns - 1,
  );
  const tileY = clamp(
    Math.floor(gridY / TERRAIN_PATCH_TILE_CELLS),
    0,
    layout.rows - 1,
  );
  const originX = tileX * layout.patchWorldSizeX;
  const originY = tileY * layout.patchWorldSizeY;
  return {
    tileX,
    tileY,
    patchX: clamp(worldX - originX, 0, layout.patchWorldSizeX),
    patchY: clamp(worldY - originY, 0, layout.patchWorldSizeY),
    key: `${tileX}:${tileY}`,
  };
}

export function buildTerrainPatchMesh(patch, layout) {
  if (
    !patch
    || patch.columns !== TERRAIN_PATCH_VERTICES_PER_SIDE
    || patch.rows !== TERRAIN_PATCH_VERTICES_PER_SIDE
  ) {
    throw new Error('G3TP 切片尺寸无效，无法构建地形网格');
  }
  const columns = patch.columns;
  const rows = patch.rows;
  const vertexCount = columns * rows;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const meta = new Float32Array(vertexCount * 2);
  const elevations = new Float32Array(vertexCount);
  let minimum = Number.POSITIVE_INFINITY;
  let maximum = Number.NEGATIVE_INFINITY;
  const originX = patch.tileX * layout.patchWorldSizeX;
  const originY = patch.tileY * layout.patchWorldSizeY;

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column;
      const elevation = (
        patch.heights[index] - TERRAIN_HEIGHT_BASE
      ) / TERRAIN_HEIGHT_SCALE;
      elevations[index] = elevation;
      if (elevation < minimum) minimum = elevation;
      if (elevation > maximum) maximum = elevation;
      positions[index * 3] = originX + column * layout.vertexSpacingX;
      positions[index * 3 + 1] = elevation;
      positions[index * 3 + 2] = originY + row * layout.vertexSpacingY;
    }
  }

  const rangeMin = Number.isFinite(layout.minElevation)
    ? layout.minElevation
    : minimum;
  const rangeMax = Number.isFinite(layout.maxElevation)
    ? layout.maxElevation
    : maximum;
  const range = Math.max(1e-6, rangeMax - rangeMin);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column;
      const left = Math.max(0, column - 1);
      const right = Math.min(columns - 1, column + 1);
      const top = Math.max(0, row - 1);
      const bottom = Math.min(rows - 1, row + 1);
      const leftElevation = elevations[row * columns + left];
      const rightElevation = elevations[row * columns + right];
      const topElevation = elevations[top * columns + column];
      const bottomElevation = elevations[bottom * columns + column];
      const deltaX = Math.max(
        layout.vertexSpacingX,
        (right - left) * layout.vertexSpacingX,
      );
      const deltaY = Math.max(
        layout.vertexSpacingY,
        (bottom - top) * layout.vertexSpacingY,
      );
      const normal = normalizeVector3([
        -(rightElevation - leftElevation) / deltaX,
        1,
        -(bottomElevation - topElevation) / deltaY,
      ]);
      normals[index * 3] = normal[0];
      normals[index * 3 + 1] = normal[1];
      normals[index * 3 + 2] = normal[2];

      const flagColumn = Math.min(TERRAIN_PATCH_TILE_CELLS - 1, column);
      const flagRow = Math.min(TERRAIN_PATCH_TILE_CELLS - 1, row);
      const flag = patch.flags[flagRow * TERRAIN_PATCH_TILE_CELLS + flagColumn];
      meta[index * 2] = clamp((elevations[index] - rangeMin) / range, 0, 1);
      meta[index * 2 + 1] = (flag & 0x80) !== 0 ? 1 : 0;
    }
  }

  const indices = new Uint16Array(
    TERRAIN_PATCH_TILE_CELLS * TERRAIN_PATCH_TILE_CELLS * 6,
  );
  let cursor = 0;
  for (let row = 0; row < TERRAIN_PATCH_TILE_CELLS; row += 1) {
    for (let column = 0; column < TERRAIN_PATCH_TILE_CELLS; column += 1) {
      const upperLeft = row * columns + column;
      const upperRight = upperLeft + 1;
      const lowerLeft = upperLeft + columns;
      const lowerRight = lowerLeft + 1;
      indices[cursor] = upperLeft;
      indices[cursor + 1] = lowerLeft;
      indices[cursor + 2] = upperRight;
      indices[cursor + 3] = upperRight;
      indices[cursor + 4] = lowerLeft;
      indices[cursor + 5] = lowerRight;
      cursor += 6;
    }
  }
  return {
    positions,
    normals,
    meta,
    indices,
    vertexCount,
    triangleCount: TERRAIN_PATCH_TILE_CELLS * TERRAIN_PATCH_TILE_CELLS * 2,
    minElevation: minimum,
    maxElevation: maximum,
    fallback: false,
    tileX: patch.tileX,
    tileY: patch.tileY,
  };
}

export function buildFallbackTerrainMesh(layout) {
  const segments = FALLBACK_GRID_SEGMENTS;
  const side = segments + 1;
  const vertexCount = side * side;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const meta = new Float32Array(vertexCount * 2);
  for (let row = 0; row < side; row += 1) {
    for (let column = 0; column < side; column += 1) {
      const index = row * side + column;
      positions[index * 3] = (column / segments) * layout.mapWidth;
      positions[index * 3 + 1] = 0;
      positions[index * 3 + 2] = (row / segments) * layout.mapHeight;
      normals[index * 3 + 1] = 1;
      meta[index * 2] = 0.2;
      meta[index * 2 + 1] = 1;
    }
  }
  const indices = new Uint16Array(segments * segments * 6);
  let cursor = 0;
  for (let row = 0; row < segments; row += 1) {
    for (let column = 0; column < segments; column += 1) {
      const upperLeft = row * side + column;
      const upperRight = upperLeft + 1;
      const lowerLeft = upperLeft + side;
      const lowerRight = lowerLeft + 1;
      indices[cursor] = upperLeft;
      indices[cursor + 1] = lowerLeft;
      indices[cursor + 2] = upperRight;
      indices[cursor + 3] = upperRight;
      indices[cursor + 4] = lowerLeft;
      indices[cursor + 5] = lowerRight;
      cursor += 6;
    }
  }
  return {
    positions,
    normals,
    meta,
    indices,
    vertexCount,
    triangleCount: segments * segments * 2,
    minElevation: 0,
    maxElevation: 0,
    fallback: true,
    tileX: 0,
    tileY: 0,
  };
}

export function createProxyHumanoidGeometry() {
  const positions = [];
  const normals = [];

  function pushTriangle(pointA, pointB, pointC, outwardCenter) {
    let a = pointA;
    let b = pointB;
    let c = pointC;
    const edgeAB = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const edgeAC = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let normal = normalizeVector3([
      edgeAB[1] * edgeAC[2] - edgeAB[2] * edgeAC[1],
      edgeAB[2] * edgeAC[0] - edgeAB[0] * edgeAC[2],
      edgeAB[0] * edgeAC[1] - edgeAB[1] * edgeAC[0],
    ]);
    const centroid = [
      (a[0] + b[0] + c[0]) / 3,
      (a[1] + b[1] + c[1]) / 3,
      (a[2] + b[2] + c[2]) / 3,
    ];
    const outward = [
      centroid[0] - outwardCenter[0],
      centroid[1] - outwardCenter[1],
      centroid[2] - outwardCenter[2],
    ];
    if (
      normal[0] * outward[0]
      + normal[1] * outward[1]
      + normal[2] * outward[2] < 0
    ) {
      [b, c] = [c, b];
      normal = [-normal[0], -normal[1], -normal[2]];
    }
    for (const point of [a, b, c]) {
      positions.push(point[0], point[1], point[2]);
      normals.push(normal[0], normal[1], normal[2]);
    }
  }

  function addPrism({
    centerX = 0,
    centerZ = 0,
    y0,
    y1,
    bottomRadiusX,
    bottomRadiusZ,
    topRadiusX = bottomRadiusX,
    topRadiusZ = bottomRadiusZ,
    sides = 8,
  }) {
    const center = [centerX, (y0 + y1) / 2, centerZ];
    const ring = [];
    for (let side = 0; side < sides; side += 1) {
      const angle = (side / sides) * Math.PI * 2;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      ring.push({
        bottom: [
          centerX + cosine * bottomRadiusX,
          y0,
          centerZ + sine * bottomRadiusZ,
        ],
        top: [
          centerX + cosine * topRadiusX,
          y1,
          centerZ + sine * topRadiusZ,
        ],
      });
    }
    const bottomCenter = [centerX, y0, centerZ];
    const topCenter = [centerX, y1, centerZ];
    for (let side = 0; side < sides; side += 1) {
      const current = ring[side];
      const next = ring[(side + 1) % sides];
      pushTriangle(current.bottom, current.top, next.top, center);
      pushTriangle(current.bottom, next.top, next.bottom, center);
      pushTriangle(bottomCenter, next.bottom, current.bottom, center);
      pushTriangle(topCenter, current.top, next.top, center);
    }
  }

  // These low-poly forms are explicit browser-side proxies, not original
  // Gayax character or monster meshes.
  addPrism({
    centerX: -12,
    y0: 0,
    y1: 72,
    bottomRadiusX: 10,
    bottomRadiusZ: 10,
    topRadiusX: 12,
    topRadiusZ: 12,
    sides: 6,
  });
  addPrism({
    centerX: 12,
    y0: 0,
    y1: 72,
    bottomRadiusX: 10,
    bottomRadiusZ: 10,
    topRadiusX: 12,
    topRadiusZ: 12,
    sides: 6,
  });
  addPrism({
    y0: 68,
    y1: 142,
    bottomRadiusX: 27,
    bottomRadiusZ: 17,
    topRadiusX: 34,
    topRadiusZ: 20,
    sides: 8,
  });
  addPrism({
    centerX: -42,
    y0: 78,
    y1: 137,
    bottomRadiusX: 8,
    bottomRadiusZ: 9,
    topRadiusX: 9,
    topRadiusZ: 9,
    sides: 6,
  });
  addPrism({
    centerX: 42,
    y0: 78,
    y1: 137,
    bottomRadiusX: 8,
    bottomRadiusZ: 9,
    topRadiusX: 9,
    topRadiusZ: 9,
    sides: 6,
  });
  addPrism({
    y0: 140,
    y1: 153,
    bottomRadiusX: 8,
    bottomRadiusZ: 8,
    topRadiusX: 8,
    topRadiusZ: 8,
    sides: 6,
  });
  addPrism({
    y0: 153,
    y1: 188,
    bottomRadiusX: 15,
    bottomRadiusZ: 14,
    topRadiusX: 18,
    topRadiusZ: 16,
    sides: 8,
  });

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    vertexCount: positions.length / 3,
    triangleCount: positions.length / 9,
  };
}

export function resolvePortalAccentColor(portal) {
  if (portal?.exactAnchor) {
    return [0.42, 0.92, 0.96];
  }
  const palette = [
    [0.86, 0.52, 0.98],
    [0.98, 0.69, 0.38],
    [0.45, 0.73, 1.0],
  ];
  const zoneNumber = Number(portal?.destinationZoneId);
  const index = Number.isSafeInteger(zoneNumber)
    ? Math.abs(zoneNumber) % palette.length
    : 0;
  return [...palette[index]];
}

export function portalModelUrl(
  modelId,
  basePath = PORTAL_MODEL_BASE_PATH,
) {
  const id = String(modelId ?? '').trim().toLowerCase();
  if (!PORTAL_MODEL_ID_PATTERN.test(id)) {
    throw new TypeError(`无效的传送门模型 ID：${modelId}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${id}.json`;
}

export function portalTextureUrl(
  fileName,
  basePath = PORTAL_TEXTURE_BASE_PATH,
) {
  const name = String(fileName ?? '').trim().toLowerCase();
  if (!PORTAL_TEXTURE_NAME_PATTERN.test(name)) {
    throw new TypeError(`无效的传送门纹理文件名：${fileName}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${name}`;
}

export function resolvePortalModelId(portal) {
  const explicit = String(portal?.modelAssetId ?? '').trim().toLowerCase();
  if (explicit) {
    return PORTAL_MODEL_ID_PATTERN.test(explicit) ? explicit : null;
  }
  return portal?.exactAnchor ? 'es_portal' : 'ge_portal';
}

export function resolvePortalModelRenderState(portal, record) {
  const modelId = resolvePortalModelId(portal);
  if (isRfW064Portal1ModelId(modelId)) {
    const errorReason = record?.status === 'error'
      ? record.error?.code
      : null;
    return {
      mode: 'blocked',
      modelId: RF_W064_PORTAL1_MODEL_ID,
      reason: errorReason ?? RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
    };
  }
  if (!modelId) {
    return { mode: 'fallback', modelId: null, reason: 'missing-portal-model' };
  }
  if (!record) {
    return { mode: 'fallback', modelId, reason: 'model-not-requested' };
  }
  if (record.status === 'loading') {
    return { mode: 'fallback', modelId, reason: 'model-loading' };
  }
  if (record.status === 'error') {
    return {
      mode: 'fallback',
      modelId,
      reason: record.error?.code ?? 'portal-model-load-failed',
    };
  }
  if (record.status === 'ready') {
    return { mode: 'model', modelId, reason: null };
  }
  return { mode: 'fallback', modelId, reason: 'portal-model-not-ready' };
}

export function resolvePortalPlacement(
  portal,
  bounds,
  runtimePlacement = null,
  clientUnitScale = WORLD_CLIENT_UNIT_SCALE,
) {
  const modelId = resolvePortalModelId(portal);
  const defaultScale = modelId === 'es_portal' ? 0.067 : 0.05;
  const defaultYaw = modelId === 'ge_portal' ? Math.PI / 2 : 0;
  const unitScale = Number(clientUnitScale);
  const normalizedClientUnitScale =
    Number.isFinite(unitScale) && unitScale > 0
      ? unitScale
      : WORLD_CLIENT_UNIT_SCALE;
  const sourceScale = Number(
    runtimePlacement?.sourceScale ?? runtimePlacement?.scale,
  );
  const sourceYaw = Number(runtimePlacement?.yawRadians);
  const normalizedSourceScale =
    Number.isFinite(sourceScale) && sourceScale > 0
      ? sourceScale
      : defaultScale;
  return {
    modelId,
    sourceScale: normalizedSourceScale,
    clientUnitScale: normalizedClientUnitScale,
    scale: normalizedSourceScale * normalizedClientUnitScale,
    yawRadians: Number.isFinite(sourceYaw) ? sourceYaw : defaultYaw,
    groundOffset: Array.isArray(bounds?.min) && Number.isFinite(bounds.min[1])
      ? -bounds.min[1]
      : 0,
    source: runtimePlacement?.placementSource ?? PORTAL_MODEL_SELECTION_SOURCE,
  };
}

export function resolvePortalWorldBounds(
  portal,
  elevation = 0,
  bounds = null,
  placement = null,
) {
  if (
    !placement
    || !Array.isArray(bounds?.min)
    || !Array.isArray(bounds?.max)
    || bounds.min.length < 3
    || bounds.max.length < 3
  ) {
    return null;
  }
  const scale = Number(placement.scale);
  if (!Number.isFinite(scale) || scale <= 0) {
    return null;
  }
  const groundOffset = finiteNumber(Number(placement.groundOffset), 0);
  const localMin = bounds.min.map((value) => finiteNumber(Number(value), 0));
  const localMax = bounds.max.map((value) => finiteNumber(Number(value), 0));
  const yaw = Number.isFinite(placement.yawRadians)
    ? placement.yawRadians
    : 0;
  const cosine = Math.abs(Math.cos(yaw));
  const sine = Math.abs(Math.sin(yaw));
  const halfLocalX = (localMax[0] - localMin[0]) / 2;
  const halfLocalY = (localMax[1] - localMin[1]) / 2;
  const halfLocalZ = (localMax[2] - localMin[2]) / 2;
  const halfX = (halfLocalX * cosine + halfLocalZ * sine) * scale;
  const halfY = halfLocalY * scale;
  const halfZ = (halfLocalX * sine + halfLocalZ * cosine) * scale;
  const centerX = finiteNumber(Number(portal?.x), 0);
  const centerY =
    finiteNumber(Number(elevation), 0)
    + ((localMin[1] + localMax[1]) / 2 + groundOffset) * scale;
  const centerZ = finiteNumber(Number(portal?.y), 0);
  return {
    center: [centerX, centerY, centerZ],
    min: [centerX - halfX, centerY - halfY, centerZ - halfZ],
    max: [centerX + halfX, centerY + halfY, centerZ + halfZ],
    size: [halfX * 2, halfY * 2, halfZ * 2],
  };
}

export function portalWorldBoundsContainsPoint(
  worldBounds,
  point,
  margin = 0,
) {
  if (
    !worldBounds
    || !Array.isArray(point)
    || point.length < 3
    || !point.every(Number.isFinite)
  ) {
    return false;
  }
  const padding = Math.max(0, Number(margin) || 0);
  return (
    point[0] >= worldBounds.min[0] - padding
    && point[0] <= worldBounds.max[0] + padding
    && point[1] >= worldBounds.min[1] - padding
    && point[1] <= worldBounds.max[1] + padding
    && point[2] >= worldBounds.min[2] - padding
    && point[2] <= worldBounds.max[2] + padding
  );
}

export function resolvePortalScreenFraction(
  worldBounds,
  cameraEye,
  fovHorizontal = GAYAX_HORIZONTAL_FOV,
  fovY = horizontalFovToVerticalFov(GAYAX_HORIZONTAL_FOV, 16 / 9),
) {
  if (
    !worldBounds
    || !Array.isArray(cameraEye)
    || cameraEye.length < 3
  ) {
    return {
      distance: Number.POSITIVE_INFINITY,
      widthFraction: 0,
      heightFraction: 0,
      maxFraction: 0,
    };
  }
  const distance = Math.max(
    1e-6,
    Math.hypot(
      worldBounds.center[0] - cameraEye[0],
      worldBounds.center[1] - cameraEye[1],
      worldBounds.center[2] - cameraEye[2],
    ),
  );
  const verticalTan = Math.max(1e-6, Math.tan(Number(fovY) / 2));
  const horizontalTan = Math.max(1e-6, Math.tan(Number(fovHorizontal) / 2));
  const width = Math.max(worldBounds.size[0], worldBounds.size[2]);
  const widthFraction = width / (2 * distance * horizontalTan);
  const heightFraction = worldBounds.size[1] / (2 * distance * verticalTan);
  return {
    distance,
    widthFraction,
    heightFraction,
    maxFraction: Math.max(widthFraction, heightFraction),
  };
}

export function buildPortalModelMatrix({
  portal,
  elevation = 0,
  bounds = null,
  runtimePlacement = null,
  clientUnitScale = WORLD_CLIENT_UNIT_SCALE,
} = {}) {
  const placement = resolvePortalPlacement(
    portal,
    bounds,
    runtimePlacement,
    clientUnitScale,
  );
  const matrix = buildActorModelMatrix({
    x: finiteNumber(Number(portal?.x), 0),
    y: finiteNumber(Number(elevation), 0),
    z: finiteNumber(Number(portal?.y), 0),
    yaw: placement.yawRadians,
    scale: placement.scale,
    groundOffset: placement.groundOffset,
  });
  return { placement, matrix };
}

export function resolvePortalRenderData(world) {
  if (!Array.isArray(world?.portals)) {
    return [];
  }
  return world.portals
    .filter((portal) => portal?.visible !== false && portal?.visibleInWorld !== false)
    .map((portal) => {
    const modelAssetId = resolvePortalModelId(portal);
    const portal1 = isRfW064Portal1ModelId(modelAssetId)
      || isRfW064Portal1ModelId(portal?.modelAssetId);
    const hasExplicitProceduralFallback = Object.hasOwn(
      portal ?? {},
      'proceduralFallbackVisualSource',
    );
    const proceduralFallbackVisualSource = portal1
      ? null
      : hasExplicitProceduralFallback
        ? portal.proceduralFallbackVisualSource
        : PORTAL_PROCEDURAL_FALLBACK_VISUAL_SOURCE;
    return {
      id: portal.id,
      destinationZoneId: portal.destinationZoneId,
      destinationName: portal.destinationName,
      x: finiteNumber(Number(portal.x), 0),
      y: finiteNumber(Number(portal.y), 0),
      interactionRadius: finiteNumber(Number(portal.interactionRadius), 135),
      color: resolvePortalAccentColor(portal),
      exactAnchor: Boolean(portal.exactAnchor),
      webDerived: Boolean(portal.webDerived),
      positionSource: portal.positionSource ?? 'web-replica-temporary',
      visualSource: portal.visualSource
        ?? (portal1
          ? 'client-noconvert-static-model'
          : PORTAL_PROCEDURAL_FALLBACK_VISUAL_SOURCE),
      proceduralFallbackVisualSource,
      modelAssetId,
      modelPath: modelAssetId
        ? (portal1
          ? portalModelUrl(modelAssetId)
          : portal.modelPath ?? portalModelUrl(modelAssetId))
        : null,
      modelSelectionSource: portal.modelSelectionSource
        ?? PORTAL_MODEL_SELECTION_SOURCE,
      modelVisualSource: portal.modelVisualSource
        ?? 'client-noconvert-static-model',
      animationStatus: portal.animationStatus
        ?? (portal1
          ? 'metadata-only-runtime-blocked'
          : 'static-only'),
      anchorPortalId: portal.anchorPortalId ?? null,
      ...(portal1
        ? {
            runtimeVisibilityStatus:
              portal.runtimeVisibilityStatus ?? 'open-runtime-unobserved',
            fallbackModelId: null,
          }
        : {}),
    };
    });
}

export function buildPortalGeometry() {
  const positions = [];
  const normals = [];
  const indices = [];

  function addVertex(position, normal) {
    const normalized = normalizeVector3(normal);
    positions.push(position[0], position[1], position[2]);
    normals.push(normalized[0], normalized[1], normalized[2]);
    return positions.length / 3 - 1;
  }

  function addTorus({
    majorRadius,
    tubeRadius,
    centerY,
    majorSegments,
    minorSegments,
  }) {
    const base = positions.length / 3;
    for (let major = 0; major < majorSegments; major += 1) {
      const a = (major / majorSegments) * Math.PI * 2;
      const cosineA = Math.cos(a);
      const sineA = Math.sin(a);
      for (let minor = 0; minor < minorSegments; minor += 1) {
        const b = (minor / minorSegments) * Math.PI * 2;
        const cosineB = Math.cos(b);
        const sineB = Math.sin(b);
        const radial = majorRadius + tubeRadius * cosineB;
        addVertex(
          [
            radial * cosineA,
            centerY + radial * sineA,
            tubeRadius * sineB,
          ],
          [cosineB * cosineA, cosineB * sineA, sineB],
        );
      }
    }
    for (let major = 0; major < majorSegments; major += 1) {
      const nextMajor = (major + 1) % majorSegments;
      for (let minor = 0; minor < minorSegments; minor += 1) {
        const nextMinor = (minor + 1) % minorSegments;
        const a = base + major * minorSegments + minor;
        const b = base + nextMajor * minorSegments + minor;
        const c = base + nextMajor * minorSegments + nextMinor;
        const d = base + major * minorSegments + nextMinor;
        indices.push(a, b, c, a, c, d);
      }
    }
  }

  function addCylinder({
    centerX = 0,
    centerZ = 0,
    y0,
    y1,
    bottomRadius,
    topRadius = bottomRadius,
    sides,
  }) {
    const sideBase = positions.length / 3;
    for (let side = 0; side < sides; side += 1) {
      const angle = (side / sides) * Math.PI * 2;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      addVertex(
        [
          centerX + cosine * bottomRadius,
          y0,
          centerZ + sine * bottomRadius,
        ],
        [cosine, 0.12, sine],
      );
      addVertex(
        [
          centerX + cosine * topRadius,
          y1,
          centerZ + sine * topRadius,
        ],
        [cosine, 0.12, sine],
      );
    }
    for (let side = 0; side < sides; side += 1) {
      const next = (side + 1) % sides;
      const bottom = sideBase + side * 2;
      const top = bottom + 1;
      const nextBottom = sideBase + next * 2;
      const nextTop = nextBottom + 1;
      indices.push(bottom, top, nextTop, bottom, nextTop, nextBottom);
    }

    const topCenter = addVertex([centerX, y1, centerZ], [0, 1, 0]);
    const topBase = positions.length / 3;
    for (let side = 0; side < sides; side += 1) {
      const angle = (side / sides) * Math.PI * 2;
      addVertex(
        [
          centerX + Math.cos(angle) * topRadius,
          y1,
          centerZ + Math.sin(angle) * topRadius,
        ],
        [0, 1, 0],
      );
    }
    for (let side = 0; side < sides; side += 1) {
      const next = (side + 1) % sides;
      indices.push(topCenter, topBase + next, topBase + side);
    }
  }

  addTorus({
    majorRadius: 66,
    tubeRadius: 7.5,
    centerY: 112,
    majorSegments: 36,
    minorSegments: 8,
  });
  addTorus({
    majorRadius: 48,
    tubeRadius: 2.4,
    centerY: 112,
    majorSegments: 32,
    minorSegments: 6,
  });
  addCylinder({
    y0: 0,
    y1: 10,
    bottomRadius: 82,
    topRadius: 66,
    sides: 28,
  });
  addCylinder({
    centerX: -84,
    y0: 0,
    y1: 154,
    bottomRadius: 12,
    topRadius: 8,
    sides: 8,
  });
  addCylinder({
    centerX: 84,
    y0: 0,
    y1: 154,
    bottomRadius: 12,
    topRadius: 8,
    sides: 8,
  });

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
    vertexCount: positions.length / 3,
    indexCount: indices.length,
    triangleCount: indices.length / 3,
  };
}

function emptyInteriorSceneRenderStats() {
  return {
    total: 0,
    real: 0,
    partial: 0,
    failed: 0,
    loading: 0,
    primitives: 0,
    batches: 0,
    drawableBatches: 0,
    vertices: 0,
    triangles: 0,
    textures: 0,
    missingTextures: 0,
    errors: {},
    textureErrors: {},
    fallbackReasons: {},
  };
}

function emptyClientBaseMapState() {
  return {
    worldId: null,
    layers: [],
    runtimeSelection: {
      sourceField: 'baseMapLayers',
      composition: 'legacy-fallback',
      activationState: 'legacy-fallback',
      rendererActivated: false,
      identity: null,
    },
    layerSelectionPolicy: 'weighted-neighbor-blend',
    historicalLayerSelectionPolicy: 'weighted-neighbor-blend',
    mosaic: null,
    mosaicValid: false,
    mosaicFailClosed: false,
    mosaicError: null,
    mosaicTexture: null,
    mosaicTextureWidth: 0,
    mosaicTextureHeight: 0,
    rects: [],
    activeLayerScratch: new Int32Array(CLIENT_BASE_MAP_ATLAS_MAX_LAYERS),
    rectData: new Float32Array(CLIENT_BASE_MAP_ATLAS_MAX_LAYERS * 4),
    texture: null,
    textureWidth: 0,
    textureHeight: 0,
    textureEncoding: null,
    textureFormat: null,
    mipMapCount: 0,
    texturePolicy: null,
    textureCapability: null,
    failureFallbackAttempted: false,
    blockers: [],
    requestLog: [],
    lastUploadError: null,
    uploadedLayerCount: 0,
    failedLayerCount: 0,
    errors: {},
    pendingPromises: [],
  };
}

function emptyClientDetailState() {
  return {
    worldId: null,
    layers: [],
    rectData: new Float32Array(CLIENT_BASE_MAP_ATLAS_MAX_LAYERS * 4),
    textureLayers: {
      detailLayerIndexById: new Map(),
      decalLayerIndexByKey: new Map(),
      lightingLayerIndexByZoneId: new Map(),
      detailAssets: [],
      decalAssets: [],
      lightingAssets: [],
    },
    dataTextures: null,
    dataTextureObjects: null,
    detailTexture: null,
    decalTexture: null,
    lightingTexture: null,
    uploadedDetailLayerCount: 0,
    uploadedDecalLayerCount: 0,
    uploadedLightingLayerCount: 0,
    failedAssetCount: 0,
    errors: {},
    pendingPromises: [],
    preloadCompleted: false,
    lastRebuildResult: null,
    lastRebuildStage: 'idle',
  };
}

function inactiveInteriorCameraOcclusion(reason = 'no-interior-scene') {
  return {
    active: false,
    authoritativeCollision: false,
    collisionLayer: 'presentation-only',
    reason,
    sceneId: null,
    requestedDistance: null,
    effectiveDistance: null,
    collided: false,
    collisionMode: 'none',
    requestedHeightOffset: null,
    heightOffset: null,
    heightOffsetAdapted: false,
    hitDistance: null,
    hitDistanceFromEye: null,
    hitDistanceFromTarget: null,
    hitPoint: null,
    hitGroup: null,
    hitTriangleIndex: null,
    safetyMargin: INTERIOR_SCENE_CAMERA_SAFETY_MARGIN,
    resolvedFraction: 1,
    pathLength: null,
    effectiveEyeDistance: null,
    horizontalDistance: null,
    heightAboveTarget: null,
    elevationDegrees: null,
    comfortable: null,
    tests: null,
    bvh: null,
    error: null,
  };
}

function activeInteriorCameraOcclusion(occlusion, record) {
  return {
    active: true,
    authoritativeCollision: false,
    collisionLayer: 'presentation-only',
    reason: null,
    sceneId: record?.modelId ?? null,
    requestedDistance: occlusion.requestedDistance,
    effectiveDistance: occlusion.distance,
    collided: occlusion.collided,
    collisionMode: occlusion.collisionMode,
    requestedHeightOffset: occlusion.requestedHeightOffset,
    heightOffset: occlusion.heightOffset,
    heightOffsetAdapted: occlusion.heightOffsetAdapted,
    hitDistance: occlusion.hitDistance,
    hitDistanceFromEye: occlusion.hitDistanceFromEye,
    hitDistanceFromTarget: occlusion.hitDistanceFromTarget,
    hitPoint: occlusion.hitPoint ? [...occlusion.hitPoint] : null,
    hitGroup: occlusion.hitGroup,
    hitTriangleIndex: occlusion.hitTriangleIndex,
    safetyMargin: occlusion.safetyMargin,
    resolvedFraction: occlusion.resolvedFraction,
    pathLength: occlusion.pathLength,
    effectiveEyeDistance: occlusion.effectiveEyeDistance,
    horizontalDistance: occlusion.horizontalDistance,
    heightAboveTarget: occlusion.heightAboveTarget,
    elevationDegrees: occlusion.elevationDegrees,
    comfortable: occlusion.comfortable,
    tests: occlusion.tests ? { ...occlusion.tests } : null,
    bvh: record?.cameraBvhSummary
      ?? (
        record?.cameraBvh
          ? interiorSceneCameraBvhSummary(record.cameraBvh)
          : null
      ),
    error: record?.cameraOcclusionError
      ? { ...record.cameraOcclusionError }
      : null,
  };
}

const OUTDOOR_ENVIRONMENT_CAMERA_IDENTITY_MATRIX = Object.freeze([
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
]);
const OUTDOOR_ENVIRONMENT_CAMERA_MATRIX_EPSILON = 1e-9;
const OUTDOOR_ENVIRONMENT_CAMERA_TRIANGLE_EPSILON = Math.fround(1e-5);

function validateOutdoorCameraPoint(point, label) {
  if (
    !Array.isArray(point)
    || point.length !== 3
    || !point.every((value) => Number.isFinite(Number(value)))
  ) {
    throw new TypeError(`${label}必须是含三个有限数值的数组`);
  }
  return point.map(Number);
}

function invertOutdoorCameraAffineMatrix(matrix) {
  if (
    !matrix
    || typeof matrix.length !== 'number'
    || matrix.length !== 16
    || !Array.from(matrix).every((value) => Number.isFinite(Number(value)))
  ) {
    throw new TypeError('室外环境相机碰撞需要 16 元素有限矩阵');
  }
  const values = Array.from(matrix, Number);
  if (
    Math.abs(values[3]) > OUTDOOR_ENVIRONMENT_CAMERA_MATRIX_EPSILON
    || Math.abs(values[7]) > OUTDOOR_ENVIRONMENT_CAMERA_MATRIX_EPSILON
    || Math.abs(values[11]) > OUTDOOR_ENVIRONMENT_CAMERA_MATRIX_EPSILON
    || Math.abs(values[15] - 1) > OUTDOOR_ENVIRONMENT_CAMERA_MATRIX_EPSILON
  ) {
    throw new RangeError('室外环境相机碰撞矩阵必须是仿射变换');
  }
  const a = values[0];
  const b = values[4];
  const c = values[8];
  const d = values[1];
  const e = values[5];
  const f = values[9];
  const g = values[2];
  const h = values[6];
  const i = values[10];
  const determinant =
    a * (e * i - f * h)
    - b * (d * i - f * g)
    + c * (d * h - e * g);
  if (
    !Number.isFinite(determinant)
    || Math.abs(determinant) <= OUTDOOR_ENVIRONMENT_CAMERA_MATRIX_EPSILON
  ) {
    throw new RangeError('室外环境相机碰撞实例矩阵不可逆');
  }
  const inverseDeterminant = 1 / determinant;
  return {
    rows: [
      (e * i - f * h) * inverseDeterminant,
      (c * h - b * i) * inverseDeterminant,
      (b * f - c * e) * inverseDeterminant,
      (f * g - d * i) * inverseDeterminant,
      (a * i - c * g) * inverseDeterminant,
      (c * d - a * f) * inverseDeterminant,
      (d * h - e * g) * inverseDeterminant,
      (b * g - a * h) * inverseDeterminant,
      (a * e - b * d) * inverseDeterminant,
    ],
    translation: [values[12], values[13], values[14]],
  };
}

function worldToLocalOutdoorCameraPoint(inverse, point) {
  const deltaX = point[0] - inverse.translation[0];
  const deltaY = point[1] - inverse.translation[1];
  const deltaZ = point[2] - inverse.translation[2];
  return [
    inverse.rows[0] * deltaX
      + inverse.rows[1] * deltaY
      + inverse.rows[2] * deltaZ,
    inverse.rows[3] * deltaX
      + inverse.rows[4] * deltaY
      + inverse.rows[5] * deltaZ,
    inverse.rows[6] * deltaX
      + inverse.rows[7] * deltaY
      + inverse.rows[8] * deltaZ,
  ];
}

function worldToLocalOutdoorCameraDirection(inverse, direction) {
  return [
    inverse.rows[0] * direction[0]
      + inverse.rows[1] * direction[1]
      + inverse.rows[2] * direction[2],
    inverse.rows[3] * direction[0]
      + inverse.rows[4] * direction[1]
      + inverse.rows[5] * direction[2],
    inverse.rows[6] * direction[0]
      + inverse.rows[7] * direction[1]
      + inverse.rows[8] * direction[2],
  ];
}

function outdoorCameraVectorDot(
  leftX,
  leftY,
  leftZ,
  rightX,
  rightY,
  rightZ,
) {
  return Math.fround(
    Math.fround(
      Math.fround(leftX * rightX) + Math.fround(leftY * rightY),
    ) + Math.fround(leftZ * rightZ),
  );
}

function intersectOutdoorCameraTriangleStrict(
  positions,
  triangles,
  triangleIndex,
  origin,
  direction,
  maximumDistance,
) {
  const offset = triangleIndex * 3;
  const indexA = triangles[offset] * 3;
  const indexB = triangles[offset + 1] * 3;
  const indexC = triangles[offset + 2] * 3;
  const vertex0X = Math.fround(positions[indexA]);
  const vertex0Y = Math.fround(positions[indexA + 1]);
  const vertex0Z = Math.fround(positions[indexA + 2]);
  const vertex1X = Math.fround(positions[indexB]);
  const vertex1Y = Math.fround(positions[indexB + 1]);
  const vertex1Z = Math.fround(positions[indexB + 2]);
  const vertex2X = Math.fround(positions[indexC]);
  const vertex2Y = Math.fround(positions[indexC + 1]);
  const vertex2Z = Math.fround(positions[indexC + 2]);
  const edge1X = Math.fround(vertex1X - vertex0X);
  const edge1Y = Math.fround(vertex1Y - vertex0Y);
  const edge1Z = Math.fround(vertex1Z - vertex0Z);
  const edge2X = Math.fround(vertex2X - vertex0X);
  const edge2Y = Math.fround(vertex2Y - vertex0Y);
  const edge2Z = Math.fround(vertex2Z - vertex0Z);
  const directionX = direction[0];
  const directionY = direction[1];
  const directionZ = direction[2];
  const pX = Math.fround(
    Math.fround(directionY * edge2Z)
      - Math.fround(directionZ * edge2Y),
  );
  const pY = Math.fround(
    Math.fround(directionZ * edge2X)
      - Math.fround(directionX * edge2Z),
  );
  const pZ = Math.fround(
    Math.fround(directionX * edge2Y)
      - Math.fround(directionY * edge2X),
  );
  const determinant = outdoorCameraVectorDot(
    edge1X,
    edge1Y,
    edge1Z,
    pX,
    pY,
    pZ,
  );
  if (!(determinant >= OUTDOOR_ENVIRONMENT_CAMERA_TRIANGLE_EPSILON)) {
    return null;
  }
  const offsetX = Math.fround(origin[0] - vertex0X);
  const offsetY = Math.fround(origin[1] - vertex0Y);
  const offsetZ = Math.fround(origin[2] - vertex0Z);
  const uNumerator = outdoorCameraVectorDot(
    offsetX,
    offsetY,
    offsetZ,
    pX,
    pY,
    pZ,
  );
  if (
    !(uNumerator >= OUTDOOR_ENVIRONMENT_CAMERA_TRIANGLE_EPSILON)
    || !(uNumerator <= determinant)
  ) {
    return null;
  }
  const qX = Math.fround(
    Math.fround(offsetY * edge1Z)
      - Math.fround(offsetZ * edge1Y),
  );
  const qY = Math.fround(
    Math.fround(offsetZ * edge1X)
      - Math.fround(offsetX * edge1Z),
  );
  const qZ = Math.fround(
    Math.fround(offsetX * edge1Y)
      - Math.fround(offsetY * edge1X),
  );
  const vNumerator = outdoorCameraVectorDot(
    qX,
    qY,
    qZ,
    directionX,
    directionY,
    directionZ,
  );
  if (!(vNumerator >= OUTDOOR_ENVIRONMENT_CAMERA_TRIANGLE_EPSILON)) {
    return null;
  }
  const barycentricSum = Math.fround(uNumerator + vNumerator);
  if (!(barycentricSum <= determinant)) {
    return null;
  }
  const tNumerator = outdoorCameraVectorDot(
    qX,
    qY,
    qZ,
    edge2X,
    edge2Y,
    edge2Z,
  );
  if (!(tNumerator >= OUTDOOR_ENVIRONMENT_CAMERA_TRIANGLE_EPSILON)) {
    return null;
  }
  const distance = Math.fround(tNumerator / determinant);
  if (!(distance < maximumDistance)) {
    return null;
  }
  return distance;
}

function outdoorCameraRayBoxEntry(
  origin,
  direction,
  minX,
  minY,
  minZ,
  maxX,
  maxY,
  maxZ,
  maximumDistance,
) {
  let minimum = 0;
  let maximum = maximumDistance;
  for (const [
    originValue,
    directionValue,
    minimumValue,
    maximumValue,
  ] of [
    [origin[0], direction[0], minX, maxX],
    [origin[1], direction[1], minY, maxY],
    [origin[2], direction[2], minZ, maxZ],
  ]) {
    if (directionValue === 0) {
      if (originValue < minimumValue || originValue > maximumValue) {
        return null;
      }
      continue;
    }
    const inverseDirection = 1 / directionValue;
    let near = (minimumValue - originValue) * inverseDirection;
    let far = (maximumValue - originValue) * inverseDirection;
    if (near > far) {
      const swap = near;
      near = far;
      far = swap;
    }
    minimum = Math.max(minimum, near);
    maximum = Math.min(maximum, far);
    if (minimum > maximum) {
      return null;
    }
  }
  return minimum;
}

function raycastOutdoorEnvironmentCameraBvh(
  bvh,
  localOrigin,
  localDirection,
  maximumDistance,
) {
  if (!bvh || bvh.schemaVersion !== 1) {
    throw new TypeError('无效的室外环境相机 BVH');
  }
  const origin = localOrigin.map((value) => Math.fround(value));
  const direction = localDirection.map((value) => Math.fround(value));
  let bestDistance = Math.fround(maximumDistance);
  let bestTriangle = -1;
  let testedNodes = 0;
  let testedTriangles = 0;

  if (bvh.nodeCount > 0 && bestDistance > 0) {
    const stack = [0];
    const stackEntries = [0];
    while (stack.length > 0) {
      const nodeIndex = stack.pop();
      const nodeEntry = stackEntries.pop();
      if (!(nodeEntry < bestDistance)) continue;
      testedNodes += 1;
      const leftChild = bvh.nodeLeft[nodeIndex];
      if (leftChild < 0) {
        const start = bvh.nodeStart[nodeIndex];
        const count = bvh.nodeTriangleCount[nodeIndex];
        for (let index = start; index < start + count; index += 1) {
          const triangleIndex = bvh.triangleOrder[index];
          testedTriangles += 1;
          const distance = intersectOutdoorCameraTriangleStrict(
            bvh.positions,
            bvh.triangles,
            triangleIndex,
            origin,
            direction,
            bestDistance,
          );
          if (distance !== null && distance < bestDistance) {
            bestDistance = distance;
            bestTriangle = triangleIndex;
          }
        }
        continue;
      }
      const rightChild = bvh.nodeRight[nodeIndex];
      const leftEntry = outdoorCameraRayBoxEntry(
        origin,
        direction,
        bvh.nodeMin[leftChild * 3],
        bvh.nodeMin[leftChild * 3 + 1],
        bvh.nodeMin[leftChild * 3 + 2],
        bvh.nodeMax[leftChild * 3],
        bvh.nodeMax[leftChild * 3 + 1],
        bvh.nodeMax[leftChild * 3 + 2],
        bestDistance,
      );
      const rightEntry = outdoorCameraRayBoxEntry(
        origin,
        direction,
        bvh.nodeMin[rightChild * 3],
        bvh.nodeMin[rightChild * 3 + 1],
        bvh.nodeMin[rightChild * 3 + 2],
        bvh.nodeMax[rightChild * 3],
        bvh.nodeMax[rightChild * 3 + 1],
        bvh.nodeMax[rightChild * 3 + 2],
        bestDistance,
      );
      if (leftEntry !== null && rightEntry !== null) {
        if (leftEntry <= rightEntry) {
          stack.push(rightChild, leftChild);
          stackEntries.push(rightEntry, leftEntry);
        } else {
          stack.push(leftChild, rightChild);
          stackEntries.push(leftEntry, rightEntry);
        }
      } else if (leftEntry !== null) {
        stack.push(leftChild);
        stackEntries.push(leftEntry);
      } else if (rightEntry !== null) {
        stack.push(rightChild);
        stackEntries.push(rightEntry);
      }
    }
  }

  if (bestTriangle < 0) {
    return {
      hit: false,
      distance: null,
      fraction: null,
      point: null,
      triangleIndex: null,
      group: null,
      tests: { nodes: testedNodes, triangles: testedTriangles },
    };
  }
  return {
    hit: true,
    distance: bestDistance,
    fraction: bestDistance / Math.fround(maximumDistance),
    point: [
      origin[0] + direction[0] * bestDistance,
      origin[1] + direction[1] * bestDistance,
      origin[2] + direction[2] * bestDistance,
    ],
    triangleIndex: bestTriangle,
    group: bvh.groups[bvh.triangleGroupIndices[bestTriangle]] ?? null,
    tests: { nodes: testedNodes, triangles: testedTriangles },
  };
}

function createOutdoorEnvironmentCameraRay({
  target,
  desiredEye,
  safetyMargin,
}) {
  const safeTarget = validateOutdoorCameraPoint(target, '相机目标');
  const safeDesiredEye = validateOutdoorCameraPoint(desiredEye, '期望相机位置');
  const numericMargin = Number(safetyMargin);
  if (!Number.isFinite(numericMargin)) {
    throw new TypeError('室外环境相机碰撞安全边距必须是有限数值');
  }
  const safeMargin = Math.max(0, numericMargin);
  const delta = [
    safeDesiredEye[0] - safeTarget[0],
    safeDesiredEye[1] - safeTarget[1],
    safeDesiredEye[2] - safeTarget[2],
  ];
  const requestedDistance = Math.hypot(delta[0], delta[1], delta[2]);
  const direction = requestedDistance > OUTDOOR_ENVIRONMENT_CAMERA_MATRIX_EPSILON
    ? delta.map((value) => value / requestedDistance)
    : [0, 0, 0];
  const extendedEye = [
    safeDesiredEye[0] + direction[0] * safeMargin,
    safeDesiredEye[1] + direction[1] * safeMargin,
    safeDesiredEye[2] + direction[2] * safeMargin,
  ];
  return {
    target: safeTarget,
    desiredEye: safeDesiredEye,
    direction,
    requestedDistance,
    safetyMargin: safeMargin,
    extendedEye,
    extendedDistance: requestedDistance + safeMargin,
  };
}

export function isOutdoorEnvironmentCameraCollisionPrimitive(primitive) {
  if (!primitive || typeof primitive !== 'object') {
    return false;
  }
  if (
    primitive.collision === false
    || primitive.noCollision === true
    || primitive.nocollision === true
    || primitive.nocollisionMarker === true
  ) {
    return false;
  }
  for (const value of [
    primitive.collision,
    primitive.propagate,
    primitive.m_ePropagate,
    primitive.effectivePropagate,
  ]) {
    if (
      typeof value === 'string'
      && ['nocollision', 'no-collision'].includes(value.trim().toLowerCase())
    ) {
      return false;
    }
  }
  for (const value of [
    primitive.propagate,
    primitive.m_ePropagate,
    primitive.effectivePropagate,
  ]) {
    if (value === undefined || value === null) continue;
    const propagate = Number(value);
    if (Number.isFinite(propagate) && Math.trunc(propagate) === 4) {
      return false;
    }
  }
  for (const key of [
    'flags',
    'avObjectFlags',
    'niAvObjectFlags',
    'sourceFlags',
  ]) {
    const rawValue = primitive[key];
    if (rawValue === undefined || rawValue === null || rawValue === '') {
      continue;
    }
    const flags = Number(rawValue);
    if (
      Number.isFinite(flags)
      && (Math.trunc(flags) & 0x0e) === 0x08
    ) {
      return false;
    }
  }
  return true;
}

export function buildOutdoorEnvironmentCameraCollisionBvh({
  primitives,
  geometrySource = OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE,
  collisionLayer = OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_LAYER,
  leafSize,
} = {}) {
  if (!Array.isArray(primitives)) {
    throw new TypeError('室外环境相机碰撞需要 primitive 数组');
  }
  const collisionPrimitives = [];
  let propagate4SkippedPrimitiveCount = 0;
  for (const primitive of primitives) {
    if (isOutdoorEnvironmentCameraCollisionPrimitive(primitive)) {
      collisionPrimitives.push(primitive);
    } else {
      propagate4SkippedPrimitiveCount += 1;
    }
  }
  const bvh = buildInteriorSceneCameraBvh({
    primitives: collisionPrimitives,
    matrix: OUTDOOR_ENVIRONMENT_CAMERA_IDENTITY_MATRIX,
    leafSize,
    includeTransparent: true,
  });
  return {
    bvh,
    summary: interiorSceneCameraBvhSummary(bvh),
    sourcePrimitiveCount: primitives.length,
    collisionCandidatePrimitiveCount: collisionPrimitives.length,
    propagate4SkippedPrimitiveCount,
    geometrySource,
    collisionLayer,
    authoritativeCollision: false,
    completeCollisionGeometry: false,
  };
}

export function resolveOutdoorEnvironmentCameraCollision({
  target,
  desiredEye,
  clientUnitScale = WORLD_CLIENT_UNIT_SCALE,
  safetyMargin,
  instances = [],
} = {}) {
  const safeClientUnitScale = (
    Number.isFinite(Number(clientUnitScale))
    && Number(clientUnitScale) > 0
  )
    ? Number(clientUnitScale)
    : WORLD_CLIENT_UNIT_SCALE;
  const resolvedSafetyMargin = safetyMargin === undefined
    ? (
      OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_EXTENSION_CLIENT_UNITS
      * safeClientUnitScale
    )
    : safetyMargin;
  const ray = createOutdoorEnvironmentCameraRay({
    target,
    desiredEye,
    safetyMargin: resolvedSafetyMargin,
  });
  if (!Array.isArray(instances)) {
    throw new TypeError('室外环境相机碰撞实例必须是数组');
  }
  const declaredGeometrySources = Array.from(new Set(
    instances.map((instance) => (
      String(
        instance?.geometrySource
          ?? OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE,
      ).trim()
      || OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE
    )),
  )).sort();
  const geometrySource = declaredGeometrySources[0]
    ?? OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE;
  const queryHalfExtent = (
    OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_QUERY_HALF_EXTENT_CLIENT_UNITS
    * safeClientUnitScale
  );
  const queryWindow = {
    center: [ray.extendedEye[0], ray.extendedEye[2]],
    halfExtent: queryHalfExtent,
    clientUnits:
      OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_QUERY_HALF_EXTENT_CLIENT_UNITS,
  };
  const tests = {
    instancesTested: 0,
    instancesSkipped: 0,
    rays: 0,
    nodes: 0,
    triangles: 0,
    hits: 0,
  };
  let bestHit = null;

  for (const instance of instances) {
    tests.instancesTested += 1;
    let inverse;
    try {
      inverse = invertOutdoorCameraAffineMatrix(instance?.matrix);
    } catch {
      tests.instancesSkipped += 1;
      continue;
    }
    if (!instance?.bvh || instance.bvh.schemaVersion !== 1) {
      tests.instancesSkipped += 1;
      continue;
    }
    const localOrigin = worldToLocalOutdoorCameraPoint(
      inverse,
      ray.target,
    );
    const localDirection = worldToLocalOutdoorCameraDirection(
      inverse,
      ray.direction,
    );
    let result;
    try {
      result = raycastOutdoorEnvironmentCameraBvh(
        instance.bvh,
        localOrigin,
        localDirection,
        ray.extendedDistance,
      );
    } catch {
      tests.instancesSkipped += 1;
      continue;
    }
    tests.rays += 1;
    tests.nodes += result.tests.nodes;
    tests.triangles += result.tests.triangles;
    if (!result.hit || !result.point) {
      continue;
    }
    tests.hits += 1;
    const hitDistance = result.distance;
    const hitPoint = [
      ray.target[0] + ray.direction[0] * hitDistance,
      ray.target[1] + ray.direction[1] * hitDistance,
      ray.target[2] + ray.direction[2] * hitDistance,
    ];
    if (
      !Number.isFinite(hitDistance)
      || hitDistance < 0
      || hitDistance > ray.extendedDistance
        + OUTDOOR_ENVIRONMENT_CAMERA_MATRIX_EPSILON
    ) {
      continue;
    }
    if (!bestHit || hitDistance < bestHit.hitDistance) {
      bestHit = {
        hitDistance,
        hitPoint,
        assetId: instance.assetId ?? null,
        instanceId: instance.instanceId ?? null,
        layer: instance.layer ?? instance.instanceLayer ?? null,
        kind: instance.kind ?? null,
        group: result.group ?? null,
        triangleIndex: result.triangleIndex ?? null,
        geometrySource: (
          instance.geometrySource
          ?? OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE
        ),
        collisionLayer: (
          instance.collisionLayer
          ?? OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_LAYER
        ),
      };
    }
  }

  const common = {
    active: true,
    authoritativeCollision: false,
    completeCollisionGeometry: false,
    geometrySource,
    geometrySources: declaredGeometrySources,
    candidateInstanceCount: instances.length,
    target: [...ray.target],
    desiredEye: [...ray.desiredEye],
    extendedEye: [...ray.extendedEye],
    rayOrigin: [...ray.target],
    rayTarget: [...ray.extendedEye],
    requestedDistance: ray.requestedDistance,
    extensionClientUnits:
      OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_EXTENSION_CLIENT_UNITS,
    clientUnitScale: safeClientUnitScale,
    extensionDistance: ray.safetyMargin,
    extendedDistance: ray.extendedDistance,
    safetyMargin: ray.safetyMargin,
    queryWindow,
    tests,
    error: null,
  };
  if (!bestHit) {
    return {
      ...common,
      collisionLayer: OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_LAYER,
      reason: instances.length === 0
        ? 'no-ready-outdoor-collision-candidates'
        : null,
      eye: [...ray.desiredEye],
      effectiveDistance: ray.requestedDistance,
      distance: ray.requestedDistance,
      collided: false,
      collisionMode: 'none',
      hitDistance: null,
      hitDistanceFromTarget: null,
      hitDistanceFromEye: null,
      hitDistanceFromExtendedEye: null,
      hitPoint: null,
      hitAssetId: null,
      hitInstanceId: null,
      hitLayer: null,
      hitKind: null,
      hitGroup: null,
      hitTriangleIndex: null,
      resolvedFraction: 1,
    };
  }

  const resolvedDistance = (
    Math.min(ray.extendedDistance, bestHit.hitDistance)
    - ray.safetyMargin
  );
  const eye = [
    ray.target[0] + ray.direction[0] * resolvedDistance,
    ray.target[1] + ray.direction[1] * resolvedDistance,
    ray.target[2] + ray.direction[2] * resolvedDistance,
  ];
  return {
    ...common,
    collisionLayer: bestHit.collisionLayer,
    geometrySource: bestHit.geometrySource,
    reason: null,
    eye,
    effectiveDistance: resolvedDistance,
    distance: resolvedDistance,
    collided: true,
    collisionMode: 'extended-ray-shortened',
    hitDistance: bestHit.hitDistance,
    hitDistanceFromTarget: bestHit.hitDistance,
    hitDistanceFromEye: bestHit.hitDistance - ray.requestedDistance,
    hitDistanceFromExtendedEye: bestHit.hitDistance - ray.extendedDistance,
    hitPoint: [...bestHit.hitPoint],
    hitAssetId: bestHit.assetId,
    hitInstanceId: bestHit.instanceId,
    hitLayer: bestHit.layer,
    hitKind: bestHit.kind,
    hitGroup: bestHit.group,
    hitTriangleIndex: bestHit.triangleIndex,
    resolvedFraction: ray.requestedDistance
      > OUTDOOR_ENVIRONMENT_CAMERA_MATRIX_EPSILON
      ? resolvedDistance / ray.requestedDistance
      : 0,
  };
}

function inactiveOutdoorEnvironmentCameraOcclusion(
  reason = 'outdoor-environment-camera-inactive',
) {
  return {
    active: false,
    authoritativeCollision: false,
    completeCollisionGeometry: false,
    collisionLayer: OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_LAYER,
    geometrySource: OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE,
    geometrySources: [OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE],
    reason,
    candidateInstanceCount: 0,
    target: null,
    desiredEye: null,
    extendedEye: null,
    rayOrigin: null,
    rayTarget: null,
    eye: null,
    requestedDistance: null,
    extensionClientUnits:
      OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_EXTENSION_CLIENT_UNITS,
    clientUnitScale: null,
    extensionDistance: null,
    extendedDistance: null,
    effectiveDistance: null,
    distance: null,
    safetyMargin: null,
    queryWindow: null,
    collided: false,
    collisionMode: 'none',
    hitDistance: null,
    hitDistanceFromTarget: null,
    hitDistanceFromEye: null,
    hitDistanceFromExtendedEye: null,
    hitPoint: null,
    hitAssetId: null,
    hitInstanceId: null,
    hitLayer: null,
    hitKind: null,
    hitGroup: null,
    hitTriangleIndex: null,
    resolvedFraction: 1,
    tests: {
      instancesTested: 0,
      instancesSkipped: 0,
      rays: 0,
      nodes: 0,
      triangles: 0,
      hits: 0,
    },
    error: null,
  };
}

export function etcZoneSceneModelUrl(
  zoneId,
  basePath = ETC_ZONE_MODEL_BASE_PATH,
) {
  const assetZoneId = resolveEtcZoneSceneAssetId(zoneId);
  if (!assetZoneId) {
    throw new TypeError(`无效的室内场景 Zone ID：${zoneId}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/z${assetZoneId}.json`;
}

export function etcZoneSceneTextureUrl(
  fileName,
  basePath = ETC_ZONE_TEXTURE_BASE_PATH,
) {
  const name = String(fileName ?? '').trim().toLowerCase();
  if (!ETC_ZONE_TEXTURE_NAME_PATTERN.test(name)) {
    throw new TypeError(`无效的室内场景纹理文件名：${fileName}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${name}`;
}

export function resolveInteriorSceneModelId(interiorScene) {
  const raw = typeof interiorScene === 'string'
    ? interiorScene
    : (
      interiorScene?.assetZoneId
      ?? interiorScene?.modelId
      ?? interiorScene?.zoneId
      ?? interiorScene?.id
      ?? ''
    );
  return resolveEtcZoneSceneAssetId(raw);
}

export function resolveInteriorSceneLogicalZoneId(interiorScene) {
  const raw = typeof interiorScene === 'string'
    ? interiorScene
    : (
      interiorScene?.logicalZoneId
      ?? interiorScene?.zoneId
      ?? interiorScene?.modelId
      ?? interiorScene?.id
      ?? ''
    );
  return getEtcZoneSceneIdentity(raw)?.logicalZoneId ?? null;
}

export function resolveInteriorSceneRenderState(interiorScene, record) {
  const zoneId = resolveInteriorSceneModelId(interiorScene);
  if (!zoneId) {
    return {
      mode: 'fallback',
      zoneId: null,
      modelId: null,
      reason: 'invalid-interior-scene',
      partial: false,
    };
  }
  const modelId = `z${zoneId}`;
  if (!record) {
    return {
      mode: 'fallback',
      zoneId,
      modelId,
      reason: 'model-not-requested',
      partial: false,
    };
  }
  if (record.status === 'loading') {
    return {
      mode: 'fallback',
      zoneId,
      modelId,
      reason: 'model-loading',
      partial: false,
    };
  }
  if (record.status === 'error') {
    return {
      mode: 'fallback',
      zoneId,
      modelId,
      reason: record.error?.code ?? 'interior-scene-model-load-failed',
      partial: false,
    };
  }
  if (record.status === 'ready' || record.status === 'partial') {
    return {
      mode: 'model',
      zoneId,
      modelId,
      reason: null,
      partial: record.status === 'partial',
    };
  }
  return {
    mode: 'fallback',
    zoneId,
    modelId,
    reason: 'model-not-ready',
    partial: false,
  };
}

export function resolveInteriorScenePlacement(interiorScene) {
  const zoneId = resolveInteriorSceneModelId(interiorScene);
  const logicalZoneId =
    resolveInteriorSceneLogicalZoneId(interiorScene) ?? zoneId;
  const transform = interiorScene?.transform;
  const scale = Number(transform?.scale);
  const axisSigns = Array.isArray(transform?.axisSigns)
    ? transform.axisSigns.map(Number)
    : [1, 1, -1];
  const translation = transform?.translation;
  const tx = Number(translation?.x);
  const ty = Number(translation?.y);
  const tz = Number(translation?.z);
  const yawRadians = Number.isFinite(Number(transform?.yawRadians))
    ? Number(transform.yawRadians)
    : 0;
  if (
    !zoneId
    || !Number.isFinite(scale)
    || scale <= 0
    || axisSigns.length !== 3
    || axisSigns.some((value) => value !== 1 && value !== -1)
    || !Number.isFinite(tx)
    || !Number.isFinite(ty)
    || !Number.isFinite(tz)
    || !Number.isFinite(yawRadians)
  ) {
    return null;
  }
  return {
    zoneId,
    logicalZoneId,
    assetZoneId: zoneId,
    modelId: `z${zoneId}`,
    scale,
    axisSigns,
    reflectionAxis:
      transform.reflectionAxis
      ?? (axisSigns[2] < 0 ? 'z' : null),
    yawRadians,
    translation: { x: tx, y: ty, z: tz },
    source:
      interiorScene.placementSource ?? 'web-replica-presentation-fit',
    precision:
      interiorScene.precision ?? 'B-inferred/presentation-only',
    authoritativeCollision:
      interiorScene.authoritativeCollision === true,
  };
}

export function buildInteriorSceneModelMatrix(
  interiorScene,
  bounds = interiorScene?.sourceBounds ?? null,
) {
  const placement = resolveInteriorScenePlacement(interiorScene);
  if (!placement) {
    throw new TypeError('室内场景缺少有效的表现层变换');
  }
  const { scale, axisSigns, yawRadians, translation } = placement;
  const scaleX = scale * axisSigns[0];
  const scaleY = scale * axisSigns[1];
  const scaleZ = scale * axisSigns[2];
  const cosine = Math.cos(yawRadians);
  const sine = Math.sin(yawRadians);
  const matrix = new Float32Array([
    cosine * scaleX, 0, sine * scaleX, 0,
    0, scaleY, 0, 0,
    -sine * scaleZ, 0, cosine * scaleZ, 0,
    translation.x, translation.y, translation.z, 1,
  ]);
  return { placement, matrix, bounds };
}

export function environmentModelUrl(
  assetId,
  basePath = ENVIRONMENT_MODEL_BASE_PATH,
) {
  const normalized = String(assetId ?? '').trim().toLowerCase();
  if (!ENVIRONMENT_ASSET_ID_PATTERN.test(normalized)) {
    throw new TypeError(`无效的环境资产 ID：${assetId}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${normalized}.json`;
}

export function environmentTextureUrl(
  fileName,
  basePath = ENVIRONMENT_TEXTURE_BASE_PATH,
) {
  const normalized = String(fileName ?? '').trim().toLowerCase();
  if (
    !/^[a-z0-9][a-z0-9_.-]*\.png$/.test(normalized)
    || normalized.includes('..')
  ) {
    throw new TypeError(`无效的环境纹理文件名：${fileName}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${normalized}`;
}

function environmentSourceScale(record) {
  const value = Number(
    record?.derivedTransform?.scale
      ?? record?.scale
      ?? record?.raw?.transformB,
  );
  if (!Number.isFinite(value) || value === 0) return 1;
  return Math.abs(value);
}

function environmentFlags(record) {
  if (record?.flags !== undefined && record?.flags !== null) {
    const value = Number(record.flags);
    if (Number.isInteger(value) && value >= 0) {
      return Math.trunc(value) & 0xffff;
    }
  }
  const lowByte = Number(record?.flagsLowByte);
  const normalizedLowByte = Number.isInteger(lowByte) && lowByte >= 0
    ? Math.trunc(lowByte) & 0xff
    : 0;
  return record?.flagsHighBitSet
    ? normalizedLowByte | 0x8000
    : normalizedLowByte;
}

function environmentWebglRotation(yawRadians, flags) {
  const yawCosine = Math.cos(yawRadians);
  const yawSine = Math.sin(yawRadians);
  const yawRotation = [
    yawCosine, yawSine, 0,
    -yawSine, yawCosine, 0,
    0, 0, 1,
  ];
  let clientRotation = yawRotation;
  if (flags !== 0) {
    const quarterTurn = (flags & 0xff) % 4;
    const axisCosine = quarterTurn === 0
      ? 1
      : quarterTurn === 2
        ? -1
        : 0;
    const axisSine = quarterTurn === 1
      ? 1
      : quarterTurn === 3
        ? -1
        : 0;
    const axisRotation = (flags & 0x8000) === 0
      ? [
        1, 0, 0,
        0, axisCosine, axisSine,
        0, -axisSine, axisCosine,
      ]
      : [
        axisCosine, 0, -axisSine,
        0, 1, 0,
        axisSine, 0, axisCosine,
      ];
    clientRotation = [
      yawRotation[0] * axisRotation[0]
        + yawRotation[1] * axisRotation[3]
        + yawRotation[2] * axisRotation[6],
      yawRotation[0] * axisRotation[1]
        + yawRotation[1] * axisRotation[4]
        + yawRotation[2] * axisRotation[7],
      yawRotation[0] * axisRotation[2]
        + yawRotation[1] * axisRotation[5]
        + yawRotation[2] * axisRotation[8],
      yawRotation[3] * axisRotation[0]
        + yawRotation[4] * axisRotation[3]
        + yawRotation[5] * axisRotation[6],
      yawRotation[3] * axisRotation[1]
        + yawRotation[4] * axisRotation[4]
        + yawRotation[5] * axisRotation[7],
      yawRotation[3] * axisRotation[2]
        + yawRotation[4] * axisRotation[5]
        + yawRotation[5] * axisRotation[8],
      yawRotation[6] * axisRotation[0]
        + yawRotation[7] * axisRotation[3]
        + yawRotation[8] * axisRotation[6],
      yawRotation[6] * axisRotation[1]
        + yawRotation[7] * axisRotation[4]
        + yawRotation[8] * axisRotation[7],
      yawRotation[6] * axisRotation[2]
        + yawRotation[7] * axisRotation[5]
        + yawRotation[8] * axisRotation[8],
    ];
  }
  return [
    clientRotation[0], clientRotation[6], clientRotation[3],
    clientRotation[2], clientRotation[8], clientRotation[5],
    clientRotation[1], clientRotation[7], clientRotation[4],
  ];
}

function environmentGroundOffset(bounds, yawRadians, flags) {
  const min = bounds?.min;
  const max = bounds?.max;
  if (!isFiniteVector3(min)) return 0;
  if (!isFiniteVector3(max)) return -Number(min[1]);
  const rotation = environmentWebglRotation(yawRadians, flags);
  const minimumY =
    Math.min(rotation[1] * min[0], rotation[1] * max[0])
    + Math.min(rotation[4] * min[1], rotation[4] * max[1])
    + Math.min(rotation[7] * min[2], rotation[7] * max[2]);
  return Number.isFinite(minimumY) ? -minimumY : 0;
}

export function resolveEnvironmentPlacement(
  record,
  {
    bounds = null,
    recommendedScale = ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
    anchorToTerrain = false,
  } = {},
) {
  const scaleMultiplier = environmentSourceScale(record);
  const baseScale = Number(recommendedScale);
  if (!Number.isFinite(baseScale) || baseScale <= 0) {
    return null;
  }
  const flags = environmentFlags(record);
  const flagsLowByte = flags & 0xff;
  const flagsHighBitSet = (flags & 0x8000) !== 0;
  const yawRadians = Number(
    record?.derivedTransform?.yawRadians ?? record?.yawRadians,
  );
  const normalizedYawRadians = Number.isFinite(yawRadians) ? yawRadians : 0;
  return {
    assetId: String(record?.assetId ?? '').trim().toLowerCase() || null,
    sourceZoneId: record?.sourceZoneId ?? null,
    sourceScale: scaleMultiplier,
    recommendedScale: baseScale,
    scale: baseScale * scaleMultiplier,
    yawRadians: normalizedYawRadians,
    groundOffset: anchorToTerrain
      ? environmentGroundOffset(
        bounds,
        normalizedYawRadians,
        flags,
      )
      : 0,
    placementSource:
      record?.placementSource ?? 'client-tob-gob-tobjects-original-layout',
    collisionApplied: false,
    terrainAnchored: anchorToTerrain,
    elevationAuthoritative: !anchorToTerrain,
    rotationAuthoritative: true,
    flags,
    flagsLowByte,
    flagsHighBitSet,
    quarterTurns: flagsLowByte % 4,
    rotationAxis: flags === 0
      ? null
      : flagsHighBitSet
        ? 'client-y'
        : 'client-x',
    nonZeroFlagsPreserved: flags !== 0,
  };
}

export function buildEnvironmentModelMatrix(
  record,
  {
    elevation = 0,
    bounds = null,
    recommendedScale = ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
    anchorToTerrain = false,
  } = {},
) {
  const placement = resolveEnvironmentPlacement(record, {
    bounds,
    recommendedScale,
    anchorToTerrain,
  });
  if (!placement) {
    throw new TypeError('环境实例缺少有效缩放');
  }
  const x = finiteNumber(Number(record?.x), 0);
  const y = finiteNumber(Number(elevation), 0);
  const z = finiteNumber(Number(record?.y), 0);
  const rotation = environmentWebglRotation(
    placement.yawRadians,
    placement.flags,
  );
  const matrix = new Float32Array([
    rotation[0] * placement.scale,
    rotation[1] * placement.scale,
    rotation[2] * placement.scale,
    0,
    rotation[3] * placement.scale,
    rotation[4] * placement.scale,
    rotation[5] * placement.scale,
    0,
    rotation[6] * placement.scale,
    rotation[7] * placement.scale,
    rotation[8] * placement.scale,
    0,
    x,
    y + placement.groundOffset * placement.scale,
    z,
    1,
  ]);
  return { placement, matrix };
}

export function resolveEnvironmentRenderState(record, modelRecord, elevation = null) {
  const assetId = String(record?.assetId ?? '').trim().toLowerCase();
  if (!ENVIRONMENT_ASSET_ID_PATTERN.test(assetId)) {
    return { mode: 'skip', assetId: null, reason: 'invalid-asset-id' };
  }
  if (!Number.isFinite(elevation)) {
    return { mode: 'skip', assetId, reason: 'terrain-not-ready' };
  }
  if (!modelRecord) {
    return { mode: 'skip', assetId, reason: 'model-not-requested' };
  }
  if (modelRecord.status === 'loading') {
    return { mode: 'skip', assetId, reason: 'model-loading' };
  }
  if (modelRecord.status === 'error') {
    return {
      mode: 'skip',
      assetId,
      reason: modelRecord.error?.code ?? 'MODEL_LOAD_FAILED',
    };
  }
  if (
    modelRecord.status === 'ready'
    && isModelGpuReady(modelRecord)
  ) {
    return { mode: 'model', assetId, reason: null };
  }
  return { mode: 'skip', assetId, reason: 'model-not-ready' };
}

export function selectEnvironmentPreloadEntriesFromIndex(
  index,
  {
    focus = null,
    distance = ENVIRONMENT_PRELOAD_DISTANCE,
    limit = ENVIRONMENT_PRELOAD_LIMIT,
    queryStats = null,
  } = {},
) {
  if (!index || index.entryCount <= 0) return [];
  const focusX = finiteNumber(Number(focus?.x ?? focus?.[0]), 0);
  const focusY = finiteNumber(
    Number(focus?.y ?? focus?.[2] ?? focus?.[1]),
    0,
  );
  const maximumDistance = Math.max(0, Number(distance) || 0);
  const maximumEntries = Math.max(0, Math.floor(Number(limit) || 0));
  if (maximumEntries === 0) return [];
  const unique = new Map();
  const nearbyEntries = querySceneSpatialIndex(index, {
    x: focusX,
    y: focusY,
    distance: maximumDistance,
    stats: queryStats,
  });
  for (const entry of nearbyEntries) {
    const { assetId, x, y, radius } = entry;
    if (!ENVIRONMENT_ASSET_ID_PATTERN.test(assetId)) continue;
    const effectiveDistance = Math.max(
      0,
      Math.hypot(x - focusX, y - focusY) - radius,
    );
    if (effectiveDistance > maximumDistance) continue;
    const existing = unique.get(assetId);
    if (!existing) {
      unique.set(assetId, {
        assetId,
        distance: effectiveDistance,
        instanceCount: 1,
      });
      continue;
    }
    existing.instanceCount += 1;
    existing.distance = Math.min(existing.distance, effectiveDistance);
  }
  return Array.from(unique.values())
    .sort((left, right) => (
      left.distance - right.distance
      || left.assetId.localeCompare(right.assetId)
    ))
    .slice(0, maximumEntries);
}

export function selectEnvironmentPreloadEntries(records, options = {}) {
  if (!Array.isArray(records) || records.length === 0) return [];
  return selectEnvironmentPreloadEntriesFromIndex(
    createSceneSpatialIndex(records),
    options,
  );
}

export function requestMissingEnvironmentModels(
  candidates,
  {
    hasModel = () => false,
    requestModel,
    failedAssetIds = null,
    limit = Number.MAX_SAFE_INTEGER,
  } = {},
) {
  const failed = failedAssetIds instanceof Set
    ? failedAssetIds
    : new Set(
      Array.from(failedAssetIds ?? [], (assetId) => (
        String(assetId ?? '').trim().toLowerCase()
      )).filter(Boolean),
    );
  const unique = new Map();
  for (const candidate of candidates ?? []) {
    const assetId = String(candidate?.assetId ?? '').trim().toLowerCase();
    if (!ENVIRONMENT_ASSET_ID_PATTERN.test(assetId)) continue;
    if (failed.has(assetId) || hasModel(assetId)) continue;
    const distanceValue = Number(candidate?.distance);
    const distance = Number.isFinite(distanceValue)
      ? Math.max(0, distanceValue)
      : 0;
    const existing = unique.get(assetId);
    if (!existing || distance < existing.distance) {
      unique.set(assetId, { assetId, distance });
    }
  }
  const maximum = Math.max(0, Math.floor(Number(limit)));
  const selected = Array.from(unique.values())
    .sort((left, right) => (
      left.distance - right.distance
      || left.assetId.localeCompare(right.assetId)
    ))
    .slice(0, maximum)
    .map(({ assetId }) => assetId);
  if (typeof requestModel === 'function') {
    for (const assetId of selected) {
      requestModel(assetId);
    }
  }
  return selected;
}

export function actorWorldPosition(actor) {
  return {
    x: finiteNumber(Number(actor?.rx), finiteNumber(Number(actor?.x), 0)),
    y: finiteNumber(Number(actor?.ry), finiteNumber(Number(actor?.y), 0)),
  };
}

function explicitFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function nonNegativeSequence(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

export function resolveActorVerticalPosition(actor) {
  const predicted = explicitFiniteNumber(actor?.rz);
  if (predicted !== null) return predicted;
  return explicitFiniteNumber(actor?.z);
}

export function resolveActorJumpMotion(actor) {
  const prediction = actor?.jumpPrediction
    && typeof actor.jumpPrediction === 'object'
    ? actor.jumpPrediction
    : null;
  const grounded = typeof prediction?.grounded === 'boolean'
    ? prediction.grounded
    : actor?.grounded !== false;
  const verticalSpeed = explicitFiniteNumber(prediction?.vz)
    ?? explicitFiniteNumber(actor?.vz)
    ?? 0;
  const pendingSeq = nonNegativeSequence(prediction?.pendingSeq);
  const confirmedSeq = nonNegativeSequence(prediction?.confirmedSeq)
    ?? nonNegativeSequence(actor?.jumpSeq)
    ?? 0;
  return {
    grounded,
    vz: verticalSpeed,
    jumpSeq: pendingSeq ?? confirmedSeq,
  };
}

function actorMovementActive(actor) {
  return Math.hypot(
    finiteNumber(Number(actor?.dirX), 0),
    finiteNumber(Number(actor?.dirY), 0),
  ) > 0.05;
}

export function resolveJumpActionState({
  grounded = true,
  verticalSpeed = 0,
  elapsedMs = 0,
  jumpDurationMs = 200,
  previousAction = null,
} = {}) {
  if (grounded !== false) return null;
  if (previousAction === 'jump_idle') return 'jump_idle';
  const durationMs = Math.max(0, finiteNumber(jumpDurationMs, 200));
  if (previousAction === 'jump') {
    return finiteNumber(elapsedMs) >= durationMs ? 'jump_idle' : 'jump';
  }
  return finiteNumber(verticalSpeed) <= 0 ? 'jump_idle' : 'jump';
}

export function resolveActorLocomotionAction(actor) {
  const motion = resolveActorJumpMotion(actor);
  const jumpAction = resolveJumpActionState({
    grounded: motion.grounded,
    verticalSpeed: motion.vz,
  });
  if (jumpAction) return jumpAction;
  return actorMovementActive(actor) ? 'move' : 'idle';
}

function updateActorWorldPosition(target, actor) {
  target.x = finiteNumber(Number(actor?.rx), finiteNumber(Number(actor?.x), 0));
  target.y = finiteNumber(Number(actor?.ry), finiteNumber(Number(actor?.y), 0));
  return target;
}

export function resolveActorColor(actor, kind) {
  if (kind === 'self' || kind === 'player') {
    return parseHexColor(actor?.color, [0.4, 0.84, 0.77]);
  }
  if (actor?.hasNpcRoles) {
    return [0.96, 0.72, 0.38];
  }
  if (actor?.isChief) {
    return [0.86, 0.55, 0.34];
  }
  if (actor?.isLinkMob) {
    return [0.67, 0.48, 0.39];
  }
  return [0.62, 0.47, 0.4];
}

export function actorProxyScale(actor, kind) {
  if (kind === 'self' || kind === 'player') {
    return 1;
  }
  const source = String(actor?.mobId ?? actor?.id ?? '');
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) >>> 0;
  }
  const variation = (hash % 9) * 0.03;
  return (actor?.isChief ? 1.08 : 0.78) + variation;
}

export function resolvePlayerModelId(actor) {
  const raceId = Number(actor?.raceId);
  if (!Number.isInteger(raceId) || !PLAYER_RACE_MODEL_IDS[raceId]) {
    return null;
  }
  const rawGender = Number(actor?.genderId ?? actor?.gender ?? 1);
  const genderId = rawGender === 2 ? 2 : 1;
  return PLAYER_RACE_MODEL_IDS[raceId][genderId] ?? null;
}

export function resolveActorModel(actor, kind) {
  if (kind === 'self' || kind === 'player') {
    const id = resolvePlayerModelId(actor);
    if (!id) {
      return {
        id: null,
        category: 'player',
        fallbackReason: actor?.creationSource === 'legacy-web-profile'
          ? 'legacy-profile'
          : 'missing-player-race',
      };
    }
    return {
      id,
      category: 'player',
      fallbackReason: null,
    };
  }
  if (kind === 'mob') {
    const model = Number(actor?.model);
    if (!Number.isFinite(model) || model <= 0) {
      return {
        id: null,
        category: 'mob',
        fallbackReason: 'missing-mob-model',
      };
    }
    const rounded = Math.trunc(model);
    const id = rounded >= 1000
      ? `m${String(rounded).padStart(4, '0')}`
      : `p${String(rounded).padStart(4, '0')}`;
    return {
      id,
      category: 'mob',
      fallbackReason: null,
    };
  }
  return {
    id: null,
    category: 'unknown',
    fallbackReason: 'unknown-actor-kind',
  };
}

function actorFaceCandidates(actor) {
  const appearance = actor?.appearance;
  return [
    actor?.faceIndex,
    actor?.faceStyle,
    typeof actor?.face === 'number' || typeof actor?.face === 'string'
      ? actor.face
      : null,
    appearance?.faceIndex,
    appearance?.faceStyle,
    typeof appearance?.face === 'number'
      || typeof appearance?.face === 'string'
      ? appearance.face
      : null,
  ];
}

export function resolveActorFaceTexture(
  actor,
  kind = 'player',
  basePath = CHARACTER_FACE_TEXTURE_BASE_PATH,
) {
  const resolvedModel = resolveActorModel(actor, kind);
  if (!resolvedModel?.id) return null;
  let selection = null;
  for (const face of [...actorFaceCandidates(actor), 0]) {
    if (face === null || face === undefined || face === '') continue;
    selection = resolveCharacterFaceSelection({
      modelId: resolvedModel.id,
      face,
    });
    if (selection) break;
  }
  if (!selection) return null;
  return {
    ...selection,
    kind: 'face',
    faceIndex: selection.face,
    modelId: selection.characterId,
    url: characterFaceTextureUrl(selection.textureId, basePath),
  };
}

export function characterAssetViewDistance(
  clientUnitScale = WORLD_CLIENT_UNIT_SCALE,
  clientUnitDistance = CHARACTER_ASSET_DRAW_DISTANCE_CLIENT_UNITS,
) {
  const scale = Number.isFinite(clientUnitScale) && clientUnitScale > 0
    ? clientUnitScale
    : WORLD_CLIENT_UNIT_SCALE;
  const distance = Number.isFinite(Number(clientUnitDistance))
    && Number(clientUnitDistance) >= 0
    ? Number(clientUnitDistance)
    : CHARACTER_ASSET_DRAW_DISTANCE_CLIENT_UNITS;
  return distance * scale;
}

export function characterAssetPreloadDistance(
  clientUnitScale = WORLD_CLIENT_UNIT_SCALE,
) {
  return characterAssetViewDistance(
    clientUnitScale,
    CHARACTER_ASSET_PRELOAD_DISTANCE_CLIENT_UNITS,
  );
}

export function buildWorldFrustumPlanes(viewProjection, target = null) {
  if (
    !viewProjection
    || viewProjection.length !== 16
  ) {
    return null;
  }
  for (let index = 0; index < 16; index += 1) {
    if (!Number.isFinite(viewProjection[index])) return null;
  }
  const planes = target && target.length >= 24
    ? target
    : new Float64Array(24);
  const m = viewProjection;
  for (let plane = 0; plane < 6; plane += 1) {
    const axis = plane >> 1;
    const sign = (plane & 1) === 0 ? 1 : -1;
    const a = m[3] + sign * m[axis];
    const b = m[7] + sign * m[4 + axis];
    const c = m[11] + sign * m[8 + axis];
    const d = m[15] + sign * m[12 + axis];
    const offset = plane * 4;
    const length = Math.hypot(a, b, c);
    if (length <= 1e-8) {
      planes[offset] = 0;
      planes[offset + 1] = 0;
      planes[offset + 2] = 0;
      planes[offset + 3] = 0;
      continue;
    }
    planes[offset] = a / length;
    planes[offset + 1] = b / length;
    planes[offset + 2] = c / length;
    planes[offset + 3] = d / length;
  }
  return planes;
}

export function isWorldSphereInFrustumPlanes(
  planes,
  centerX,
  centerY,
  centerZ,
  radius = 0,
) {
  if (
    !planes
    || planes.length < 24
    || !Number.isFinite(centerX)
    || !Number.isFinite(centerY)
    || !Number.isFinite(centerZ)
    || !Number.isFinite(radius)
    || radius < 0
  ) {
    return true;
  }
  for (let offset = 0; offset < 24; offset += 4) {
    const a = planes[offset];
    const b = planes[offset + 1];
    const c = planes[offset + 2];
    const d = planes[offset + 3];
    if (a === 0 && b === 0 && c === 0 && d === 0) continue;
    if (a * centerX + b * centerY + c * centerZ + d < -radius) {
      return false;
    }
  }
  return true;
}

export function isWorldSphereInFrustum(viewProjection, center, radius = 0) {
  if (
    !viewProjection
    || viewProjection.length !== 16
    || !center
    || center.length !== 3
    || !center.every(Number.isFinite)
    || !Number.isFinite(radius)
    || radius < 0
  ) {
    return true;
  }
  const planes = buildWorldFrustumPlanes(viewProjection);
  if (!planes) return true;
  return isWorldSphereInFrustumPlanes(
    planes,
    center[0],
    center[1],
    center[2],
    radius,
  );
}

export function sceneBoundsWorldSphere(bounds, matrix) {
  let validMatrix = (
    (matrix instanceof Float32Array || Array.isArray(matrix))
    && matrix.length === 16
  );
  if (validMatrix) {
    for (let index = 0; index < 16; index += 1) {
      if (!Number.isFinite(matrix[index])) {
        validMatrix = false;
        break;
      }
    }
  }
  const translation = validMatrix
    ? [matrix[12], matrix[13], matrix[14]]
    : [0, 0, 0];
  const min = bounds?.min;
  const max = bounds?.max;
  if (
    !validMatrix
    || !isFiniteVector3(min)
    || !isFiniteVector3(max)
  ) {
    return { center: translation, radius: 0 };
  }
  const centerX = (min[0] + max[0]) * 0.5;
  const centerY = (min[1] + max[1]) * 0.5;
  const centerZ = (min[2] + max[2]) * 0.5;
  const halfX = (max[0] - min[0]) * 0.5;
  const halfY = (max[1] - min[1]) * 0.5;
  const halfZ = (max[2] - min[2]) * 0.5;
  const center = [
    matrix[0] * centerX + matrix[4] * centerY
      + matrix[8] * centerZ + matrix[12],
    matrix[1] * centerX + matrix[5] * centerY
      + matrix[9] * centerZ + matrix[13],
    matrix[2] * centerX + matrix[6] * centerY
      + matrix[10] * centerZ + matrix[14],
  ];
  let maximumRadiusSquared = 0;
  for (let corner = 0; corner < 8; corner += 1) {
    const offsetX = corner & 1 ? halfX : -halfX;
    const offsetY = corner & 2 ? halfY : -halfY;
    const offsetZ = corner & 4 ? halfZ : -halfZ;
    const deltaX = matrix[0] * offsetX + matrix[4] * offsetY
      + matrix[8] * offsetZ;
    const deltaY = matrix[1] * offsetX + matrix[5] * offsetY
      + matrix[9] * offsetZ;
    const deltaZ = matrix[2] * offsetX + matrix[6] * offsetY
      + matrix[10] * offsetZ;
    maximumRadiusSquared = Math.max(
      maximumRadiusSquared,
      deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ,
    );
  }
  return {
    center,
    radius: Math.sqrt(maximumRadiusSquared),
  };
}

export function isSceneBoundsInFrustum(viewProjection, bounds, matrix) {
  const sphere = sceneBoundsWorldSphere(bounds, matrix);
  return isWorldSphereInFrustum(
    viewProjection,
    sphere.center,
    sphere.radius,
  );
}

export function requestMissingActorModels(
  items,
  {
    resolveModel = resolveActorModel,
    hasModel = () => false,
    requestModel,
    limit = CHARACTER_ASSET_ON_DEMAND_LIMIT,
  } = {},
) {
  const candidates = new Map();
  for (const item of items ?? []) {
    const resolved = item.resolved ?? resolveModel(item.actor, item.kind);
    if (!resolved?.id || resolved.fallbackReason) continue;
    const key = String(resolved.id).toLowerCase();
    if (hasModel(key)) continue;
    const priority = item.kind === 'self' ? 0 : item.kind === 'player' ? 1 : 2;
    const distance = Number.isFinite(item.distance) ? item.distance : 0;
    const current = candidates.get(key);
    if (
      !current
      || priority < current.priority
      || (
        priority === current.priority
        && distance < current.distance
      )
    ) {
      candidates.set(key, { id: key, priority, distance });
    }
  }
  const requested = Array.from(candidates.values())
    .sort((left, right) => (
      left.priority - right.priority
      || left.distance - right.distance
      || left.id.localeCompare(right.id)
    ))
    .slice(0, Math.max(0, Number(limit) || 0))
    .map(({ id }) => id);
  if (typeof requestModel === 'function') {
    for (const id of requested) {
      requestModel(id);
    }
  }
  return requested;
}

export function resolveActorVisibleGroups(actor, renderData) {
  if (renderData?.selectionMode !== 'all') {
    return null;
  }
  const appearance = actor?.appearance;
  const source = Array.isArray(appearance?.visibleGroups)
    ? appearance.visibleGroups
    : Array.isArray(appearance?.visibleGroupNames)
      ? appearance.visibleGroupNames
      : null;
  if (source) {
    return new Set(
      source
        .map((entry) => (
          typeof entry === 'string'
            ? entry
            : entry?.group ?? entry?.name ?? null
        ))
        .filter((group) => typeof group === 'string' && group.length > 0),
    );
  }
  if (Array.isArray(renderData.defaultVisibleGroups)) {
    return new Set(renderData.defaultVisibleGroups);
  }
  return null;
}

export function appearanceTextureUrl(
  textureId,
  basePath = APPEARANCE_TEXTURE_BASE_PATH,
) {
  const id = Number(textureId);
  if (!Number.isInteger(id) || id < 1 || id > 255) {
    throw new TypeError(`无效的外观贴图编号：${textureId}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${String(id).padStart(4, '0')}.png`;
}

export function appearanceMeshUrl(
  modelId,
  textureId,
  basePath = APPEARANCE_MESH_BASE_PATH,
) {
  const model = Number(modelId);
  if (!Number.isInteger(model) || model < 100 || model > 9999) {
    throw new TypeError(`无效的装备模型编号：${modelId}`);
  }
  const texture = Number(textureId);
  if (!Number.isInteger(texture) || texture < 1 || texture > 255) {
    throw new TypeError(`无效的装备纹理编号：${textureId}`);
  }
  const fileName = `${String(model).padStart(4, '0')}.json`;
  const textureQuery = String(texture).padStart(4, '0');
  return `${String(basePath).replace(/\/+$/, '')}/${fileName}?texture=${textureQuery}`;
}

function resolveEquipmentAttachmentEntry(
  entry,
  attachmentKind,
  basePath,
) {
  const weapon = attachmentKind === 'weapon';
  if (
    !entry
    || (weapon ? !entry.visible : entry.visible === false)
    || entry.webRenderReady !== true
    || typeof entry.targetBoneName !== 'string'
    || !entry.targetBoneName
  ) {
    return null;
  }
  const modelId = Number(entry.selectorModel ?? entry.modelId);
  const textureId = Number(entry.selectorTexture ?? entry.textureId);
  if (
    !Number.isInteger(modelId)
    || modelId < 100
    || modelId > 9999
    || !Number.isInteger(textureId)
    || textureId < 1
    || textureId > 255
  ) {
    return null;
  }
  const useStoredUrl = (
    basePath === APPEARANCE_MESH_BASE_PATH
    && typeof entry.meshUrl === 'string'
    && entry.meshUrl.startsWith('/api/appearance-assets/meshes/')
  );
  return {
    attachmentKind,
    slotIndex: entry.slotIndex ?? entry.targetVisualSlot ?? null,
    sourceSlotName: entry.sourceSlotName ?? entry.slotName ?? null,
    itemId: entry.itemId ?? null,
    itemName: entry.itemName ?? null,
    modelId,
    textureId,
    boneName: entry.targetBoneName,
    meshUrl: useStoredUrl
      ? entry.meshUrl
      : appearanceMeshUrl(modelId, textureId, basePath),
    rulesSource: entry.rulesSource ?? WEAPON_ATTACHMENT_RULES_SOURCE,
    bindingCertainty: entry.bindingCertainty ?? 'B-inferred',
  };
}

function collectActorEquipmentAttachments(
  actor,
  basePath,
  {
    includeWeapon = true,
    includeNonWeapon = true,
  } = {},
) {
  const result = [];
  const seen = new Set();
  const append = (source, attachmentKind) => {
    if (!Array.isArray(source)) return;
    for (const entry of source) {
      const resolved = resolveEquipmentAttachmentEntry(
        entry,
        attachmentKind,
        basePath,
      );
      if (!resolved) continue;
      const key = [
        resolved.attachmentKind,
        resolved.slotIndex ?? '',
        resolved.boneName,
        resolved.modelId,
        resolved.textureId,
        resolved.itemId ?? '',
      ].join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(resolved);
    }
  };
  if (includeWeapon) {
    append(actor?.appearance?.weaponAttachments, 'weapon');
  }
  if (includeNonWeapon) {
    append(actor?.appearance?.attachments, 'nonWeapon');
  }
  return result;
}

export function resolveActorWeaponAttachments(
  actor,
  basePath = APPEARANCE_MESH_BASE_PATH,
) {
  return collectActorEquipmentAttachments(actor, basePath, {
    includeWeapon: true,
    includeNonWeapon: false,
  }).map(({
    attachmentKind,
    ...attachment
  }) => attachment);
}

export function resolveActorEquipmentAttachments(
  actor,
  basePath = APPEARANCE_MESH_BASE_PATH,
) {
  return collectActorEquipmentAttachments(actor, basePath);
}

export function buildWeaponAttachmentMatrix(
  actorModelMatrix,
  prepared,
  poseWorldMatrices,
  boneName,
) {
  if (
    !prepared?.nodeNameToIndex
    || !(poseWorldMatrices instanceof Float32Array)
    || typeof boneName !== 'string'
    || !boneName
  ) {
    return null;
  }
  const nodeIndex = prepared.nodeNameToIndex.get(boneName);
  if (
    !Number.isInteger(nodeIndex)
    || nodeIndex < 0
    || nodeIndex * 16 + 16 > poseWorldMatrices.length
  ) {
    return null;
  }
  const boneMatrix = convertNifRowMatrixToWebglMatrix(
    poseWorldMatrices.subarray(nodeIndex * 16, nodeIndex * 16 + 16),
    { columnMajor: true },
  );
  return mat4Multiply(actorModelMatrix, boneMatrix);
}

export function resolveActorAppearanceTextures(
  actor,
  basePath = APPEARANCE_TEXTURE_BASE_PATH,
) {
  const result = new Map();
  const details = actor?.appearance?.visibleGroupDetails;
  if (!Array.isArray(details)) return result;
  for (const detail of details) {
    const group = detail?.group;
    const textureId = Number(detail?.selectorTexture);
    if (
      typeof group !== 'string'
      || !group
      || !Number.isInteger(textureId)
      || textureId < 1
      || textureId > 255
    ) {
      continue;
    }
    const fileName = `${String(textureId).padStart(4, '0')}.png`;
    result.set(group, {
      kind: 'appearance',
      appearanceId: textureId,
      id: String(textureId).padStart(4, '0'),
      fileName,
      url: appearanceTextureUrl(textureId, basePath),
    });
  }
  return result;
}

export const ACTOR_DYNAMIC_COLOR_RULES_SOURCE = 'web-replica-temporary';
export const ACTOR_DYNAMIC_COLOR_BLEND_MODE = 'gpu-multiply-approximation';
export const DEFAULT_ACTOR_DYNAMIC_COLOR = Object.freeze([1, 1, 1]);

function normalizedDynamicColor(entry, group) {
  if (
    !entry
    || entry.resolved !== true
    || entry.index === 0
    || entry.clearDefaultCertainty === 'unresolved'
    || !Array.isArray(entry.rgb)
    || entry.rgb.length !== 3
    || !entry.rgb.every((channel) => Number.isFinite(Number(channel)))
  ) {
    return null;
  }
  const rgb = entry.rgb.map((channel) => clamp(Number(channel) / 255, 0, 1));
  return {
    group,
    targetVisualSlot: Number.isInteger(entry.targetVisualSlot)
      ? entry.targetVisualSlot
      : null,
    colorIndex: entry.index,
    rgb,
    hex: entry.hex ?? null,
    rulesSource: ACTOR_DYNAMIC_COLOR_RULES_SOURCE,
    blendMode: ACTOR_DYNAMIC_COLOR_BLEND_MODE,
  };
}

export function resolveActorDynamicColors(actor) {
  const result = new Map();
  const colors = actor?.appearance?.colors;
  if (!colors || typeof colors !== 'object') return result;
  const groupByVisualSlot = new Map();
  for (const detail of actor?.appearance?.visibleGroupDetails ?? []) {
    const slot = Number(detail?.visualSlot);
    if (Number.isInteger(slot) && typeof detail?.group === 'string' && detail.group) {
      groupByVisualSlot.set(slot, detail.group);
    }
  }
  for (const bucket of ['hairBeard', 'body', 'face']) {
    const source = colors?.[bucket];
    const entries = Array.isArray(source) ? source : source?.entries;
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      const visualSlot = Number(entry?.targetVisualSlot);
      const group = groupByVisualSlot.get(visualSlot)
        ?? (typeof entry?.targetSlotName === 'string' ? entry.targetSlotName : '');
      if (!group) continue;
      const resolved = normalizedDynamicColor(entry, group);
      if (resolved) result.set(group, resolved);
    }
  }
  return result;
}

function actorRenderKindKey(kind) {
  return kind === 'mob'
    ? 'mob'
    : kind === 'player' || kind === 'self'
      ? 'player'
      : String(kind);
}

function normalizedFaceCandidate(value) {
  return typeof value === 'number' || typeof value === 'string'
    ? value
    : null;
}

function normalizedVisibleGroupName(entry) {
  const value = typeof entry === 'string'
    ? entry
    : entry?.group ?? entry?.name ?? null;
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function captureVisibleGroupsSource(actor) {
  const appearance = actor?.appearance;
  const source = Array.isArray(appearance?.visibleGroups)
    ? appearance.visibleGroups
    : Array.isArray(appearance?.visibleGroupNames)
      ? appearance.visibleGroupNames
      : null;
  return source
    ? source.map(normalizedVisibleGroupName)
    : null;
}

function visibleGroupsSourceMatches(stored, actor) {
  const appearance = actor?.appearance;
  let source = null;
  if (Array.isArray(appearance?.visibleGroups)) {
    source = appearance.visibleGroups;
  } else if (Array.isArray(appearance?.visibleGroupNames)) {
    source = appearance.visibleGroupNames;
  }
  if (stored === null || source === null) {
    return stored === null && source === null;
  }
  if (stored.length !== source.length) return false;
  for (let index = 0; index < source.length; index += 1) {
    if (!Object.is(stored[index], normalizedVisibleGroupName(source[index]))) {
      return false;
    }
  }
  return true;
}

function visibleGroupsSourceKind(actor) {
  const appearance = actor?.appearance;
  if (Array.isArray(appearance?.visibleGroups)) return 1;
  if (Array.isArray(appearance?.visibleGroupNames)) return 2;
  return 0;
}

function colorBucketEntries(colors, bucket) {
  if (!colors || typeof colors !== 'object') return null;
  const source = colors[bucket];
  const entries = Array.isArray(source) ? source : source?.entries;
  return Array.isArray(entries) ? entries : null;
}

function capturedRgb(value) {
  if (
    !Array.isArray(value)
    || value.length !== 3
  ) {
    return null;
  }
  const red = Number(value[0]);
  const green = Number(value[1]);
  const blue = Number(value[2]);
  if (
    !Number.isFinite(red)
    || !Number.isFinite(green)
    || !Number.isFinite(blue)
  ) {
    return null;
  }
  return [red, green, blue];
}

function capturedRgbMatches(stored, value) {
  if (stored === null) return capturedRgb(value) === null;
  if (!Array.isArray(value) || value.length !== 3) return false;
  return Object.is(stored[0], Number(value[0]))
    && Object.is(stored[1], Number(value[1]))
    && Object.is(stored[2], Number(value[2]));
}

function captureColorEntry(entry) {
  return {
    resolved: entry?.resolved === true,
    index: entry?.index,
    clearDefaultUnresolved: entry?.clearDefaultCertainty === 'unresolved',
    rgb: capturedRgb(entry?.rgb),
    targetVisualSlot: entry?.targetVisualSlot,
    targetSlotName: typeof entry?.targetSlotName === 'string'
      ? entry.targetSlotName
      : null,
    hex: entry?.hex ?? null,
  };
}

function colorEntryMatches(stored, entry) {
  return stored.resolved === (entry?.resolved === true)
    && Object.is(stored.index, entry?.index)
    && stored.clearDefaultUnresolved
      === (entry?.clearDefaultCertainty === 'unresolved')
    && capturedRgbMatches(stored.rgb, entry?.rgb)
    && Object.is(stored.targetVisualSlot, entry?.targetVisualSlot)
    && Object.is(
      stored.targetSlotName,
      typeof entry?.targetSlotName === 'string'
        ? entry.targetSlotName
        : null,
    )
    && Object.is(stored.hex, entry?.hex ?? null);
}

function captureColorBuckets(colors) {
  if (!colors || typeof colors !== 'object') return null;
  const result = {};
  for (const bucket of ['hairBeard', 'body', 'face']) {
    const entries = colorBucketEntries(colors, bucket);
    result[bucket] = entries
      ? entries.map(captureColorEntry)
      : null;
  }
  return result;
}

function colorBucketsMatch(stored, colors) {
  if (stored === null) {
    return !colors || typeof colors !== 'object';
  }
  if (!colors || typeof colors !== 'object') return false;
  for (const bucket of ['hairBeard', 'body', 'face']) {
    const storedEntries = stored[bucket];
    const entries = colorBucketEntries(colors, bucket);
    if (storedEntries === null || entries === null) {
      if (storedEntries !== null || entries !== null) return false;
      continue;
    }
    if (storedEntries.length !== entries.length) return false;
    for (let index = 0; index < entries.length; index += 1) {
      if (!colorEntryMatches(storedEntries[index], entries[index])) {
        return false;
      }
    }
  }
  return true;
}

function captureActorAppearanceSource(actor, kind) {
  const appearance = actor?.appearance;
  const details = Array.isArray(appearance?.visibleGroupDetails)
    ? appearance.visibleGroupDetails
    : [];
  return {
    kind: actorRenderKindKey(kind),
    model: actor?.model,
    raceId: actor?.raceId,
    genderId: actor?.genderId,
    gender: actor?.gender,
    creationSource: actor?.creationSource,
    faceCandidates: [
      actor?.faceIndex,
      actor?.faceStyle,
      normalizedFaceCandidate(actor?.face),
      appearance?.faceIndex,
      appearance?.faceStyle,
      normalizedFaceCandidate(appearance?.face),
    ],
    details: details.map((detail) => ({
      group: typeof detail?.group === 'string' ? detail.group : null,
      selectorTexture: Number(detail?.selectorTexture),
      visualSlot: Number(detail?.visualSlot),
    })),
    visibleSourceKind: visibleGroupsSourceKind(actor),
    visibleGroups: captureVisibleGroupsSource(actor),
    colors: captureColorBuckets(appearance?.colors),
  };
}

function actorAppearanceSourceMatches(source, actor, kind) {
  if (!source || source.kind !== actorRenderKindKey(kind)) return false;
  if (
    !Object.is(source.model, actor?.model)
    || !Object.is(source.raceId, actor?.raceId)
    || !Object.is(source.genderId, actor?.genderId)
    || !Object.is(source.gender, actor?.gender)
    || !Object.is(source.creationSource, actor?.creationSource)
  ) {
    return false;
  }
  const appearance = actor?.appearance;
  const faceCandidates = source.faceCandidates;
  if (
    !Object.is(faceCandidates[0], actor?.faceIndex)
    || !Object.is(faceCandidates[1], actor?.faceStyle)
    || !Object.is(faceCandidates[2], normalizedFaceCandidate(actor?.face))
    || !Object.is(faceCandidates[3], appearance?.faceIndex)
    || !Object.is(faceCandidates[4], appearance?.faceStyle)
    || !Object.is(
      faceCandidates[5],
      normalizedFaceCandidate(appearance?.face),
    )
  ) {
    return false;
  }
  const details = Array.isArray(appearance?.visibleGroupDetails)
    ? appearance.visibleGroupDetails
    : [];
  if (source.details.length !== details.length) return false;
  for (let index = 0; index < details.length; index += 1) {
    const detail = details[index];
    const stored = source.details[index];
    if (
      !Object.is(
        stored.group,
        typeof detail?.group === 'string' ? detail.group : null,
      )
      || !Object.is(stored.selectorTexture, Number(detail?.selectorTexture))
      || !Object.is(stored.visualSlot, Number(detail?.visualSlot))
    ) {
      return false;
    }
  }
  const visibleSourceKind = visibleGroupsSourceKind(actor);
  if (source.visibleSourceKind !== visibleSourceKind) return false;
  if (!visibleGroupsSourceMatches(source.visibleGroups, actor)) return false;
  return colorBucketsMatch(source.colors, appearance?.colors);
}

function equipmentEntryVisibilityAccepted(entry, attachmentKind) {
  return attachmentKind === 'weapon'
    ? Boolean(entry?.visible)
    : entry?.visible !== false;
}

function equipmentEntryStoredMeshUrl(entry, basePath) {
  return basePath === APPEARANCE_MESH_BASE_PATH
    && typeof entry?.meshUrl === 'string'
    && entry.meshUrl.startsWith('/api/appearance-assets/meshes/')
    ? entry.meshUrl
    : null;
}

function captureEquipmentEntry(entry, attachmentKind, basePath) {
  return {
    visibilityAccepted: equipmentEntryVisibilityAccepted(entry, attachmentKind),
    renderReady: entry?.webRenderReady === true,
    boneName: typeof entry?.targetBoneName === 'string'
      && entry.targetBoneName
      ? entry.targetBoneName
      : null,
    modelId: Number(entry?.selectorModel ?? entry?.modelId),
    textureId: Number(entry?.selectorTexture ?? entry?.textureId),
    slotIndex: entry?.slotIndex ?? entry?.targetVisualSlot ?? null,
    sourceSlotName: entry?.sourceSlotName ?? entry?.slotName ?? null,
    itemId: entry?.itemId ?? null,
    itemName: entry?.itemName ?? null,
    storedMeshUrl: equipmentEntryStoredMeshUrl(entry, basePath),
    rulesSource: entry?.rulesSource ?? WEAPON_ATTACHMENT_RULES_SOURCE,
    bindingCertainty: entry?.bindingCertainty ?? 'B-inferred',
  };
}

function equipmentEntryMatches(stored, entry, attachmentKind, basePath) {
  return stored.visibilityAccepted
      === equipmentEntryVisibilityAccepted(entry, attachmentKind)
    && stored.renderReady === (entry?.webRenderReady === true)
    && Object.is(
      stored.boneName,
      typeof entry?.targetBoneName === 'string' && entry.targetBoneName
        ? entry.targetBoneName
        : null,
    )
    && Object.is(stored.modelId, Number(entry?.selectorModel ?? entry?.modelId))
    && Object.is(stored.textureId, Number(entry?.selectorTexture ?? entry?.textureId))
    && Object.is(
      stored.slotIndex,
      entry?.slotIndex ?? entry?.targetVisualSlot ?? null,
    )
    && Object.is(
      stored.sourceSlotName,
      entry?.sourceSlotName ?? entry?.slotName ?? null,
    )
    && Object.is(stored.itemId, entry?.itemId ?? null)
    && Object.is(stored.itemName, entry?.itemName ?? null)
    && Object.is(stored.storedMeshUrl, equipmentEntryStoredMeshUrl(entry, basePath))
    && Object.is(
      stored.rulesSource,
      entry?.rulesSource ?? WEAPON_ATTACHMENT_RULES_SOURCE,
    )
    && Object.is(
      stored.bindingCertainty,
      entry?.bindingCertainty ?? 'B-inferred',
    );
}

function captureEquipmentList(list, attachmentKind, basePath) {
  return Array.isArray(list)
    ? list.map((entry) => captureEquipmentEntry(
      entry,
      attachmentKind,
      basePath,
    ))
    : [];
}

function equipmentListMatches(stored, list, attachmentKind, basePath) {
  const current = Array.isArray(list) ? list : [];
  if (!stored || stored.length !== current.length) return false;
  for (let index = 0; index < current.length; index += 1) {
    if (!equipmentEntryMatches(
      stored[index],
      current[index],
      attachmentKind,
      basePath,
    )) {
      return false;
    }
  }
  return true;
}

function captureActorEquipmentSource(actor, basePath) {
  const appearance = actor?.appearance;
  return {
    weapon: captureEquipmentList(
      appearance?.weaponAttachments,
      'weapon',
      basePath,
    ),
    nonWeapon: captureEquipmentList(
      appearance?.attachments,
      'nonWeapon',
      basePath,
    ),
  };
}

function actorEquipmentSourceMatches(source, actor, basePath) {
  if (!source) return false;
  const appearance = actor?.appearance;
  return equipmentListMatches(
    source.weapon,
    appearance?.weaponAttachments,
    'weapon',
    basePath,
  ) && equipmentListMatches(
    source.nonWeapon,
    appearance?.attachments,
    'nonWeapon',
    basePath,
  );
}

function captureDefaultVisibleGroups(renderData) {
  return Array.isArray(renderData?.defaultVisibleGroups)
    ? [...renderData.defaultVisibleGroups]
    : null;
}

function defaultVisibleGroupsMatch(stored, renderData) {
  const current = renderData?.defaultVisibleGroups;
  if (stored === null) return !Array.isArray(current);
  if (!Array.isArray(current) || stored.length !== current.length) {
    return false;
  }
  for (let index = 0; index < current.length; index += 1) {
    if (!Object.is(stored[index], current[index])) return false;
  }
  return true;
}

export function createActorRenderDataCache({
  appearanceTextureBasePath = APPEARANCE_TEXTURE_BASE_PATH,
  appearanceMeshBasePath = APPEARANCE_MESH_BASE_PATH,
  faceTextureBasePath = CHARACTER_FACE_TEXTURE_BASE_PATH,
} = {}) {
  let states = new WeakMap();
  const stats = {
    appearanceCacheHits: 0,
    appearanceResolutions: 0,
    equipmentCacheHits: 0,
    equipmentResolutions: 0,
    visibleGroupCacheHits: 0,
    visibleGroupResolutions: 0,
  };

  function createState() {
    return {
      appearance: {
        source: null,
        version: 0,
        textures: new Map(),
        faceTexture: null,
        dynamicColors: new Map(),
        visible: null,
      },
      equipment: {
        source: null,
        version: 0,
        attachments: [],
      },
      appearanceRequest: null,
      faceRequest: null,
      equipmentRequest: null,
    };
  }

  function stateFor(actor) {
    if (
      !actor
      || (typeof actor !== 'object' && typeof actor !== 'function')
    ) {
      return createState();
    }
    let state = states.get(actor);
    if (!state) {
      state = createState();
      states.set(actor, state);
    }
    return state;
  }

  function ensureAppearance(actor, kind = 'player') {
    const state = stateFor(actor);
    if (
      actor
      && actorAppearanceSourceMatches(state.appearance.source, actor, kind)
    ) {
      stats.appearanceCacheHits += 1;
      return state;
    }
    state.appearance.source = captureActorAppearanceSource(actor, kind);
    state.appearance.version += 1;
    state.appearance.textures = resolveActorAppearanceTextures(
      actor,
      appearanceTextureBasePath,
    );
    state.appearance.faceTexture = resolveActorFaceTexture(
      actor,
      actorRenderKindKey(kind),
      faceTextureBasePath,
    );
    state.appearance.dynamicColors = resolveActorDynamicColors(actor);
    state.appearance.visible = null;
    state.appearanceRequest = null;
    state.faceRequest = null;
    stats.appearanceResolutions += 1;
    return state;
  }

  function resolveAppearance(actor, kind = 'player') {
    const state = ensureAppearance(actor, kind);
    return {
      state,
      version: state.appearance.version,
      kind: actorRenderKindKey(kind),
      textures: state.appearance.textures,
      faceTexture: state.appearance.faceTexture,
    };
  }

  function resolveActorEquipmentAttachments(actor) {
    const state = stateFor(actor);
    if (
      actor
      && actorEquipmentSourceMatches(
        state.equipment.source,
        actor,
        appearanceMeshBasePath,
      )
    ) {
      stats.equipmentCacheHits += 1;
      return {
        state,
        version: state.equipment.version,
        attachments: state.equipment.attachments,
      };
    }
    state.equipment.source = captureActorEquipmentSource(
      actor,
      appearanceMeshBasePath,
    );
    state.equipment.version += 1;
    state.equipment.attachments = collectActorEquipmentAttachments(
      actor,
      appearanceMeshBasePath,
    );
    state.equipmentRequest = null;
    stats.equipmentResolutions += 1;
    return {
      state,
      version: state.equipment.version,
      attachments: state.equipment.attachments,
    };
  }

  function resolveVisibleGroups(
    actor,
    renderData,
    kind = 'player',
    appearanceState = null,
  ) {
    if (renderData?.selectionMode !== 'all') return null;
    const state = appearanceState ?? ensureAppearance(actor, kind);
    const hasExplicitGroups =
      state.appearance.source.visibleSourceKind !== 0;
    const cached = state.appearance.visible;
    if (
      cached
      && cached.version === state.appearance.version
      && (
        hasExplicitGroups
        || defaultVisibleGroupsMatch(cached.defaultGroups, renderData)
      )
    ) {
      stats.visibleGroupCacheHits += 1;
      return cached.groups;
    }
    const groups = resolveActorVisibleGroups(actor, renderData);
    state.appearance.visible = {
      version: state.appearance.version,
      defaultGroups: hasExplicitGroups
        ? null
        : captureDefaultVisibleGroups(renderData),
      groups,
    };
    stats.visibleGroupResolutions += 1;
    return groups;
  }

  function resolveDynamicColors(
    actor,
    kind = 'player',
    appearanceState = null,
  ) {
    const state = appearanceState ?? ensureAppearance(actor, kind);
    return state.appearance.dynamicColors;
  }

  return {
    resolveAppearance,
    resolveActorEquipmentAttachments,
    resolveVisibleGroups,
    resolveDynamicColors,
    getStats: () => ({ ...stats }),
    clear() {
      states = new WeakMap();
      for (const key of Object.keys(stats)) stats[key] = 0;
    },
  };
}

export function resolveActorFacing(actor, fallbackYaw = 0) {
  const dirX = Number(actor?.dirX);
  const dirZ = Number(actor?.dirY);
  const length = Math.hypot(dirX, dirZ);
  if (Number.isFinite(length) && length > 1e-4) {
    return Math.atan2(-dirX / length, -dirZ / length);
  }
  return Number.isFinite(fallbackYaw) ? fallbackYaw : 0;
}

export function actorModelScale(actor, kind, bounds = null) {
  const explicitScale = Number(actor?.modelScale ?? actor?.scale);
  const base = Number.isFinite(explicitScale) && explicitScale > 0.1
    ? clamp(explicitScale, 0.25, 4)
    : 1;
  const chiefScale = kind === 'mob' && actor?.isChief ? 1.12 : 1;
  if (bounds?.size?.every?.(Number.isFinite)) {
    const height = bounds.size[1];
    if (height > 0) {
      return base * chiefScale;
    }
  }
  return base * chiefScale;
}

export function resolvePrimitiveAlpha(primitive) {
  const alpha = primitive?.alpha ?? {};
  const legacyMask = alpha.alphaMode === 'mask';
  const legacyBlend = alpha.alphaMode === 'blend';
  const mask = alpha.test === true || legacyMask;
  const blend = alpha.blend === true || alpha.blending === true || legacyBlend;
  let cutoff = 0;
  if (Number.isFinite(Number(alpha.alphaCutoff))) {
    cutoff = Number(alpha.alphaCutoff);
  } else if (Number.isFinite(Number(alpha.thresholdNormalized))) {
    cutoff = Number(alpha.thresholdNormalized);
  } else if (Number.isFinite(Number(alpha.threshold))) {
    const threshold = Number(alpha.threshold);
    cutoff = threshold > 1 ? threshold / 255 : threshold;
  } else if (mask) {
    cutoff = 0.5;
  }
  return {
    mask,
    blend,
    cutoff: clamp(cutoff, 0, 1),
  };
}

const NIF_BLEND_FUNCTION_NAMES = [
  'ONE',
  'ZERO',
  'SRC_COLOR',
  'ONE_MINUS_SRC_COLOR',
  'DST_COLOR',
  'ONE_MINUS_DST_COLOR',
  'SRC_ALPHA',
  'ONE_MINUS_SRC_ALPHA',
  'DST_ALPHA',
  'ONE_MINUS_DST_ALPHA',
  'SRC_ALPHA_SATURATE',
];

function normalizePrimitiveRuntime(runtime) {
  if (!runtime || typeof runtime !== 'object') return null;
  const pathIds = Array.isArray(runtime.pathIds)
    ? runtime.pathIds.filter(Number.isInteger)
    : [];
  const uvId = Number.isInteger(runtime.uvId) ? runtime.uvId : null;
  const alphaId = Number.isInteger(runtime.alphaId) ? runtime.alphaId : null;
  const billboardId = Number.isInteger(runtime.billboardId)
    ? runtime.billboardId
    : null;
  if (
    pathIds.length === 0
    && uvId === null
    && alphaId === null
    && billboardId === null
  ) {
    return null;
  }
  return { pathIds, uvId, alphaId, billboardId };
}

function resolveNativeBlendMode(alpha, alphaBlend) {
  if (!alphaBlend) return null;
  if (alpha?.blend !== true) {
    return {
      source: 'SRC_ALPHA',
      destination: 'ONE_MINUS_SRC_ALPHA',
    };
  }
  const source = NIF_BLEND_FUNCTION_NAMES[Number(alpha?.sourceBlend)];
  const destination = NIF_BLEND_FUNCTION_NAMES[
    Number(alpha?.destinationBlend)
  ];
  if (!source || !destination) {
    return {
      source: 'SRC_ALPHA',
      destination: 'ONE_MINUS_SRC_ALPHA',
    };
  }
  return { source, destination };
}

function computeGeometryBounds(geometryList) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const geometry of geometryList) {
    const positions = geometry.positions;
    for (let index = 0; index < positions.length; index += 3) {
      for (let axis = 0; axis < 3; axis += 1) {
        const value = positions[index + axis];
        if (!Number.isFinite(value)) continue;
        if (value < min[axis]) min[axis] = value;
        if (value > max[axis]) max[axis] = value;
      }
    }
  }
  if (!min.every(Number.isFinite) || !max.every(Number.isFinite)) {
    return {
      min: [0, 0, 0],
      max: [0, 1, 0],
      size: [0, 1, 0],
    };
  }
  return {
    min,
    max,
    size: [
      Math.max(0, max[0] - min[0]),
      Math.max(0, max[1] - min[1]),
      Math.max(0, max[2] - min[2]),
    ],
  };
}

function wrapModeToGlName(clampMode) {
  if (clampMode === 0 || clampMode === 1) return 'CLAMP_TO_EDGE';
  return 'REPEAT';
}

function filterModeToGlNames(filterMode) {
  if (filterMode === 0) {
    return { min: 'NEAREST', mag: 'NEAREST', mipmap: false };
  }
  if (filterMode === 1) {
    return { min: 'LINEAR', mag: 'LINEAR', mipmap: false };
  }
  return { min: 'LINEAR_MIPMAP_LINEAR', mag: 'LINEAR', mipmap: true };
}

function materialRenderColor(material, materialOnly) {
  if (!materialOnly || !material || typeof material !== 'object') {
    return [1, 1, 1];
  }
  const source = Array.isArray(material.diffuse) && material.diffuse.length >= 3
    ? material.diffuse
    : Array.isArray(material.ambient) && material.ambient.length >= 3
      ? material.ambient
      : [1, 1, 1];
  return source.slice(0, 3).map((value) => {
    const numeric = Number(value);
    return Number.isFinite(numeric)
      ? clamp(numeric, 0, 1)
      : 1;
  });
}

export function buildCharacterModelRenderData(
  modelPackage,
  { includeAllPrimitives = false } = {},
) {
  const decoded = modelPackage?.lods?.every(
    (lod) => Array.isArray(lod.primitives)
      && lod.primitives.every((primitive) => primitive.geometry),
  )
    ? modelPackage
    : decodeCharacterModelPackage(modelPackage);
  const presets = Array.isArray(decoded.presets) ? decoded.presets : [];
  const preset = presets.find((entry) => entry.id === decoded.defaultPreset)
    ?? presets[0]
    ?? null;
  const desiredLod = Number.isInteger(preset?.lod) ? preset.lod : 0;
  const lod = decoded.lods.find((entry) => entry.index === desiredLod)
    ?? decoded.lods[desiredLod]
    ?? decoded.lods[0];
  if (!lod) {
    throw new RangeError('角色模型包没有可用 LOD');
  }
  const hiddenGroups = new Set(preset?.hiddenGroups ?? []);
  const visibleGroups = Array.isArray(preset?.visibleGroups)
    ? new Set(preset.visibleGroups)
    : decoded.category === 'player' && hiddenGroups.size === 0
      ? new Set(PLAYER_DEFAULT_VISIBLE_GROUPS)
      : null;
  const defaultVisibleGroups = visibleGroups
    ? [...visibleGroups].filter((group) => group !== 'Mantle').sort()
    : null;
  const primitiveGroups = new Map();
  const selectedPrimitives = [];
  for (const primitive of lod.primitives) {
    const primitiveGroup = primitive.group ?? primitive.name;
    if (
      !includeAllPrimitives
      && (
        (
          visibleGroups
          && !visibleGroups.has(primitiveGroup)
          && !visibleGroups.has(primitive.name)
        )
        || hiddenGroups.has(primitive.group)
        || hiddenGroups.has(primitive.name)
        || hiddenGroups.has(primitiveGroup)
      )
    ) {
      continue;
    }
    const geometry = primitive.geometry;
    if (
      !geometry
      || geometry.positions.length === 0
      || geometry.indices.length === 0
    ) {
      continue;
    }
    const alpha = resolvePrimitiveAlpha(primitive);
    const material = primitive.material ?? {};
    const materialOnly = primitive.materialOnly === true;
    const texture = materialOnly
      ? null
      : primitive.texture
        ?? decoded.textures?.find((entry) => (
          entry.id === primitive.textureId
          || entry.fileName === primitive.textureId
        ))
        ?? null;
    const textureFileName = materialOnly
      ? null
      : texture?.fileName ?? `${primitive.textureId ?? decoded.id}.png`;
    const materialColor = materialRenderColor(material, materialOnly);
    const runtime = normalizePrimitiveRuntime(primitive.runtime);
    const nativeMaterial = decoded.category === 'equipment'
      || Boolean(runtime);
    const materialOpacity = (
      materialOnly || nativeMaterial
    )
      ? clamp(
        Number.isFinite(Number(material.opacity))
          ? Number(material.opacity)
          : 1,
        0,
        1,
      )
      : 1;
    const alphaBlend = alpha.blend
      || ((materialOnly || nativeMaterial) && materialOpacity < 1)
      || Boolean(runtime?.alphaId);
    const nativeBlend = nativeMaterial
      ? resolveNativeBlendMode(primitive.alpha, alphaBlend)
      : null;
    const clampMode = primitive.clampMode ?? material.clampMode ?? 3;
    const filterMode = primitive.filterMode ?? material.filterMode ?? 2;
    const doubleSided = Boolean(
      primitive.doubleSided ?? material.doubleSided,
    );
    const key = [
      materialOnly
        ? `material:${materialColor.map((value) => value.toFixed(6)).join(',')}`
        : textureFileName.toLowerCase(),
      materialOnly ? `opacity:${materialOpacity.toFixed(6)}` : 'texture',
      alpha.mask ? `mask:${alpha.cutoff.toFixed(6)}` : 'opaque',
      alphaBlend ? 'blend' : 'solid',
      ...(nativeMaterial ? [
        `native-opacity:${materialOpacity.toFixed(6)}`,
        `native-blend:${nativeBlend?.source ?? 'NONE'}:${
          nativeBlend?.destination ?? 'NONE'
        }`,
      ] : []),
      `clamp:${clampMode}`,
      `filter:${filterMode}`,
      ...(decoded.category === 'etc-zone'
        ? [`side:${doubleSided ? 'double' : 'single'}`]
        : []),
    ].join('|');
    if (!primitiveGroups.has(key)) {
      primitiveGroups.set(key, {
        key,
        materialOnly,
        materialColor,
        materialOpacity,
        texture: materialOnly
          ? {
            id: 'procedural-material-white',
            kind: 'material-color',
            fileName: null,
            url: null,
            width: 1,
            height: 1,
          }
          : {
            id: texture?.id ?? primitive.textureId
              ?? textureFileName.replace(/\.png$/i, ''),
            kind: texture?.kind ?? null,
            fileName: textureFileName,
            url: texture?.url ?? null,
            width: texture?.width ?? null,
            height: texture?.height ?? null,
          },
        alphaMask: alpha.mask,
        alphaCutoff: alpha.cutoff,
        alphaBlend,
        blendSource: nativeBlend?.source ?? null,
        blendDestination: nativeBlend?.destination ?? null,
        clampMode,
        filterMode,
        wrapS: wrapModeToGlName(clampMode),
        wrapT: wrapModeToGlName(clampMode),
        filter: filterModeToGlNames(filterMode),
        doubleSided,
        primitives: [],
      });
    }
    primitiveGroups.get(key).primitives.push(primitive);
    selectedPrimitives.push(primitive);
  }

  const batches = [];
  for (const group of primitiveGroups.values()) {
    const chunks = [];
    let chunk = [];
    let chunkVertexCount = 0;
    for (const primitive of group.primitives) {
      const primitiveVertexCount =
        primitive.geometry.positions.length / 3;
      if (primitiveVertexCount > 65535) {
        throw new RangeError(
          `${decoded.id} primitive ${primitive.id ?? primitive.name ?? '?'} 顶点数超过 Uint16 索引上限`,
        );
      }
      if (
        chunk.length > 0
        && chunkVertexCount + primitiveVertexCount > 65535
      ) {
        chunks.push(chunk);
        chunk = [];
        chunkVertexCount = 0;
      }
      chunk.push(primitive);
      chunkVertexCount += primitiveVertexCount;
    }
    if (chunk.length > 0) chunks.push(chunk);

    for (const chunkPrimitives of chunks) {
      const vertexCount = chunkPrimitives.reduce(
        (total, primitive) => total + primitive.geometry.positions.length / 3,
        0,
      );
      const indexCount = chunkPrimitives.reduce(
        (total, primitive) => total + primitive.geometry.indices.length,
        0,
      );
      const interleaved = new Float32Array(vertexCount * 8);
      const indices = new Uint16Array(indexCount);
      let vertexOffset = 0;
      let indexOffset = 0;
      const subPrimitives = [];
      for (const primitive of chunkPrimitives) {
        const {
          positions,
          normals,
          uvs,
          indices: sourceIndices,
        } = primitive.geometry;
        const primitiveVertexCount = positions.length / 3;
        const isFaceMaterial = isCharacterFacePrimitive(primitive);
        const runtime = normalizePrimitiveRuntime(primitive.runtime);
        subPrimitives.push({
          primitiveId: primitive.id ?? null,
          shapeBlockIndex: primitive.shapeBlockIndex ?? null,
          group: primitive.group ?? primitive.name ?? null,
          name: primitive.name ?? primitive.group ?? null,
          sourceMaterialName: primitive.sourceMaterialName
            ?? primitive.material?.sourceMaterialName
            ?? primitive.material?.name
            ?? null,
          isFaceMaterial,
          materialColor: group.materialOnly
            ? [...group.materialColor]
            : [1, 1, 1],
          vertexOffset,
          vertexCount: primitiveVertexCount,
          indexOffset,
          indexCount: sourceIndices.length,
          runtime,
          ...(decoded.category === 'environment'
            ? {
              componentIndex: primitive.componentIndex ?? null,
              componentId: primitive.componentId ?? null,
              rawNifState: primitive.rawNifState ?? null,
            }
            : {}),
          materialOpacity: group.materialOpacity,
          blendSource: group.blendSource,
          blendDestination: group.blendDestination,
        });
        for (
          let vertex = 0;
          vertex < primitiveVertexCount;
          vertex += 1
        ) {
          const target = (vertexOffset + vertex) * 8;
          interleaved[target] = positions[vertex * 3];
          interleaved[target + 1] = positions[vertex * 3 + 1];
          interleaved[target + 2] = positions[vertex * 3 + 2];
          interleaved[target + 3] = normals[vertex * 3];
          interleaved[target + 4] = normals[vertex * 3 + 1];
          interleaved[target + 5] = normals[vertex * 3 + 2];
          interleaved[target + 6] = uvs[vertex * 2];
          interleaved[target + 7] = uvs[vertex * 2 + 1];
        }
        for (let index = 0; index < sourceIndices.length; index += 1) {
          indices[indexOffset + index] = sourceIndices[index] + vertexOffset;
        }
        vertexOffset += primitiveVertexCount;
        indexOffset += sourceIndices.length;
      }
      batches.push({
        key: group.key,
        texture: group.texture,
        materialOnly: group.materialOnly,
        materialColor: group.materialColor,
        materialOpacity: group.materialOpacity,
        alphaMask: group.alphaMask,
        alphaCutoff: group.alphaCutoff,
        alphaBlend: group.alphaBlend,
        blendSource: group.blendSource,
        blendDestination: group.blendDestination,
        clampMode: group.clampMode,
        filterMode: group.filterMode,
        wrapS: group.wrapS,
        wrapT: group.wrapT,
        filter: group.filter,
        doubleSided: group.doubleSided,
        primitiveCount: chunkPrimitives.length,
        vertexCount,
        indexCount,
        triangleCount: indexCount / 3,
        subPrimitives,
        interleaved,
        indices,
      });
    }
  }
  batches.sort((left, right) => (
    Number(left.alphaBlend) - Number(right.alphaBlend)
    || String(left.texture.fileName ?? '').localeCompare(
      String(right.texture.fileName ?? ''),
    )
    || left.key.localeCompare(right.key)
  ));
  const textures = new Map();
  for (const batch of batches) {
    if (batch.materialOnly) continue;
    textures.set(batch.texture.fileName.toLowerCase(), batch.texture);
  }
  const groups = [...new Set(
    selectedPrimitives.map((primitive) => primitive.group ?? primitive.name),
  )].sort();
  const environmentRawNifState = decoded.category === 'environment'
    ? analyzeEnvironmentRawNifStatePackage(decoded, {
      allowLegacy: true,
      batches,
    })
    : null;
  return {
    id: decoded.id,
    assetId: decoded.assetId ?? decoded.id,
    variant: decoded.variant ?? null,
    category: decoded.category ?? null,
    meshSource: decoded.meshSource ?? null,
    runtimePlacement: decoded.runtimePlacement ?? null,
    presetId: preset?.id ?? decoded.defaultPreset ?? null,
    selectionMode: includeAllPrimitives ? 'all' : 'preset',
    defaultVisibleGroups,
    availableGroups: [...new Set(
      lod.primitives.map((primitive) => primitive.group ?? primitive.name),
    )].filter((group) => typeof group === 'string' && group.length > 0).sort(),
    lodIndex: lod.index ?? desiredLod,
    bounds: computeGeometryBounds(selectedPrimitives.map((primitive) => primitive.geometry)),
    groups,
    primitiveCount: selectedPrimitives.length,
    vertexCount: batches.reduce((total, batch) => total + batch.vertexCount, 0),
    triangleCount: batches.reduce((total, batch) => total + batch.triangleCount, 0),
    materialOnlyBatchCount: batches.filter((batch) => batch.materialOnly).length,
    materialOnlyPrimitiveCount: batches
      .filter((batch) => batch.materialOnly)
      .reduce((total, batch) => total + batch.primitiveCount, 0),
    batches,
    textures: Array.from(textures.values()),
    runtimeAnimation: decoded.runtimeAnimation ?? null,
    ...(environmentRawNifState
      ? {
        rawNifStateSchema: decoded.rawNifStateSchema ?? null,
        rawNifState: environmentRawNifState,
      }
      : {}),
  };
}

export function characterModelUrl(modelId, basePath = CHARACTER_MODEL_BASE_PATH) {
  const id = String(modelId ?? '').trim().toLowerCase();
  if (!/^[pm]\d{4}$/.test(id)) {
    throw new TypeError(`无效的角色模型 ID：${modelId}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${id}.json`;
}

export function characterTextureUrl(
  fileName,
  basePath = CHARACTER_TEXTURE_BASE_PATH,
) {
  const name = String(fileName ?? '').trim().toLowerCase();
  if (!/^[pm]\d{4}_\d{2}\.png$/.test(name)) {
    throw new TypeError(`无效的角色纹理文件名：${fileName}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${name}`;
}

export function characterAnimationUrl(
  characterId,
  basePath = CHARACTER_ANIMATION_BASE_PATH,
) {
  const id = String(characterId ?? '').trim().toLowerCase();
  if (!/^[pm]\d{4}$/.test(id)) {
    throw new TypeError(`无效的角色动画 ID：${characterId}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${id}.json`;
}

export function buildActorModelMatrix({
  x = 0,
  y = 0,
  z = 0,
  yaw = 0,
  scale = 1,
  groundOffset = 0,
} = {}) {
  const cosine = Math.cos(yaw) * scale;
  const sine = Math.sin(yaw) * scale;
  return new Float32Array([
    cosine, 0, -sine, 0,
    0, scale, 0, 0,
    sine, 0, cosine, 0,
    x, y + groundOffset * scale, z, 1,
  ]);
}

export function pickProjectedActor(projectedActors, pointerX, pointerY) {
  if (!Array.isArray(projectedActors) || projectedActors.length === 0) {
    return null;
  }
  let selected = null;
  let selectedDistance = Number.POSITIVE_INFINITY;
  let selectedPointerDistance = Number.POSITIVE_INFINITY;
  for (const candidate of projectedActors) {
    if (!candidate.visible) continue;
    const deltaX = (pointerX - candidate.screenX) / candidate.radiusX;
    const deltaY = (pointerY - candidate.screenY) / candidate.radiusY;
    if (deltaX * deltaX + deltaY * deltaY > 1) {
      continue;
    }
    const pointerDistance = deltaX * deltaX + deltaY * deltaY;
    if (
      candidate.distance < selectedDistance - 1e-6
      || (
        Math.abs(candidate.distance - selectedDistance) <= 1e-6
        && pointerDistance < selectedPointerDistance
      )
    ) {
      selected = candidate;
      selectedDistance = candidate.distance;
      selectedPointerDistance = pointerDistance;
    }
  }
  return selected;
}

function skyPaletteForWorld(world) {
  const sky = parseHexColor(world?.theme?.sky, DEFAULT_SKY.skyTop);
  const ground = parseHexColor(world?.theme?.ground, DEFAULT_SKY.ground);
  const accent = parseHexColor(world?.theme?.accent, DEFAULT_SKY.accent);
  const skyTop = mixColor(sky, [0.035, 0.075, 0.12], 0.38);
  const horizon = mixColor(mixColor(sky, ground, 0.36), accent, 0.2);
  const earth = mixColor(sky, ground, 0.46);
  return {
    skyTop,
    horizon,
    ground: earth,
    fog: mixColor(horizon, ground, 0.35),
    accent,
  };
}

const SKY_VERTEX_SHADER = `#version 300 es
precision highp float;
void main() {
  vec2 position = vec2(
    gl_VertexID == 1 ? 3.0 : -1.0,
    gl_VertexID == 2 ? 3.0 : -1.0
  );
  gl_Position = vec4(position, 0.9999, 1.0);
}
`;

const SKY_FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform vec3 uSkyTop;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform float uHorizonY;
uniform float uTime;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec3 sky = mix(uHorizon, uSkyTop, smoothstep(uHorizonY, uHorizonY + 0.58, uv.y));
  vec3 earth = mix(uGround, uHorizon, smoothstep(uHorizonY - 0.34, uHorizonY, uv.y));
  vec3 color = uv.y >= uHorizonY ? sky : earth;

  vec2 sunPosition = vec2(0.74 * aspect, uHorizonY + 0.23);
  float sunDistance = distance(uv * vec2(aspect, 1.0), sunPosition);
  color += vec3(1.0, 0.67, 0.37) * exp(-sunDistance * 7.5) * 0.42;
  color += vec3(1.0, 0.86, 0.65) * smoothstep(0.024, 0.012, sunDistance) * 0.5;

  float haze = sin(uv.x * 10.0 + uTime * 0.018) * sin(uv.y * 17.0) * 0.008;
  color += vec3(haze);
  outColor = vec4(color, 1.0);
}
`;

const TERRAIN_VERTEX_SHADER = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aMeta;
uniform mat4 uViewProjection;
out vec3 vNormal;
out vec3 vWorldPosition;
out vec2 vMeta;

void main() {
  vNormal = aNormal;
  vWorldPosition = aPosition;
  vMeta = aMeta;
  gl_Position = uViewProjection * vec4(aPosition, 1.0);
}
`;

const TERRAIN_FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp sampler2DArray;
precision highp usampler2DArray;
precision highp usampler2D;
in vec3 vNormal;
in vec3 vWorldPosition;
in vec2 vMeta;
uniform vec3 uCameraPosition;
uniform vec3 uSunDirection;
uniform vec3 uFogColor;
uniform float uFogDistance;
uniform float uFallback;
uniform sampler2DArray uBaseMapAtlas;
uniform vec4 uBaseMapRects[12];
uniform int uBaseMapActiveLayerIndices[12];
uniform int uBaseMapActiveLayerCount;
uniform int uBaseMapOwnerOnly;
uniform int uBaseMapMosaicActive;
uniform vec4 uBaseMapMosaicBounds;
uniform vec2 uBaseMapMosaicGrid;
uniform usampler2D uBaseMapChunkMap;
uniform int uHasClientDetail;
uniform int uClientDetailLayerCount;
uniform sampler2DArray uDetailTextures;
uniform sampler2DArray uDecalTextures;
uniform sampler2DArray uLightingTextures;
uniform usampler2DArray uDetailInfo0;
uniform usampler2DArray uDetailInfo3;
uniform usampler2DArray uDetailMask;
uniform ivec4 uDecalLayerIndices[12];
uniform int uLightingLayerIndices[12];
out vec4 outColor;

vec4 sampleDetailedBaseMap(vec4 baseMap, int layer, vec2 uv) {
  vec3 layerColor = baseMap.rgb;
  if (uHasClientDetail != 0 && layer < uClientDetailLayerCount) {
    vec2 zoneTileCoordinate = uv * 640.0;
    vec2 tileIndex = min(floor(zoneTileCoordinate), vec2(639.0));
    ivec2 tileI = ivec2(tileIndex);
    ivec2 chunk = tileI / 64;
    ivec2 localTile = tileI - chunk * 64;
    vec2 tileFraction = zoneTileCoordinate - tileIndex;
    vec2 detailUv = (vec2(localTile) + tileFraction) * 0.125;
    ivec2 macroCell = chunk * 8 + ivec2(localTile.x / 8, localTile.y / 8);
    uvec4 mask = texelFetch(
      uDetailMask,
      ivec3(macroCell, layer),
      0
    );
    uvec4 info = texelFetch(
      uDetailInfo0,
      ivec3(chunk, layer),
      0
    );
    uint layerDetail3 = 0u;
    int lightingLayer = uLightingLayerIndices[layer];
    if (lightingLayer >= 0) {
      layerColor = texture(
        uLightingTextures,
        vec3(uv, float(lightingLayer))
      ).rgb;
    } else if (info.r > 0u) {
      vec3 baseDetail = texture(
        uDetailTextures,
        vec3(detailUv, float(info.r - 1u))
      ).rgb;
      layerColor *= baseDetail;
    }
    ivec4 decalLayers = uDecalLayerIndices[layer];
    if (mask.r > 0u && info.g > 0u && decalLayers.x >= 0) {
      vec4 decal = texture(
        uDecalTextures,
        vec3(uv, float(decalLayers.x))
      );
      vec3 micro = texture(
        uDetailTextures,
        vec3(detailUv, float(info.g - 1u))
      ).rgb;
      layerColor = mix(
        layerColor,
        layerColor * micro,
        clamp(decal.a, 0.0, 1.0)
      );
    }
    if (mask.g > 0u && info.b > 0u && decalLayers.y >= 0) {
      vec4 decal = texture(
        uDecalTextures,
        vec3(uv, float(decalLayers.y))
      );
      vec3 micro = texture(
        uDetailTextures,
        vec3(detailUv, float(info.b - 1u))
      ).rgb;
      layerColor = mix(
        layerColor,
        layerColor * micro,
        clamp(decal.a, 0.0, 1.0)
      );
    }
    if (mask.b > 0u && info.a > 0u && decalLayers.z >= 0) {
      vec4 decal = texture(
        uDecalTextures,
        vec3(uv, float(decalLayers.z))
      );
      vec3 micro = texture(
        uDetailTextures,
        vec3(detailUv, float(info.a - 1u))
      ).rgb;
      layerColor = mix(
        layerColor,
        layerColor * micro,
        clamp(decal.a, 0.0, 1.0)
      );
    }
    if (mask.a > 0u && decalLayers.w >= 0) {
      layerDetail3 = texelFetch(
        uDetailInfo3,
        ivec3(chunk, layer),
        0
      ).r;
      if (layerDetail3 > 0u) {
        vec4 decal = texture(
          uDecalTextures,
          vec3(uv, float(decalLayers.w))
        );
        vec3 micro = texture(
          uDetailTextures,
          vec3(detailUv, float(layerDetail3 - 1u))
        ).rgb;
        layerColor = mix(
          layerColor,
          layerColor * micro,
          clamp(decal.a, 0.0, 1.0)
        );
      }
    }
  }
  return vec4(layerColor, baseMap.a);
}

void main() {
  vec3 normal = normalize(vNormal);
  const float blendHalfWidth = ${CLIENT_MAP_LAYER_BLEND_WIDTH.toFixed(1)};
  vec2 worldPosition = vWorldPosition.xz;
  vec3 detailedBaseColor = vec3(0.0);
  float weightedBaseMask = 0.0;
  float layerWeightSum = 0.0;
  if (uBaseMapMosaicActive != 0) {
    vec2 mosaicCellCoordinate = (
      worldPosition - uBaseMapMosaicBounds.xy
    ) / 500.0;
    if (
      all(greaterThanEqual(mosaicCellCoordinate, vec2(0.0)))
      && all(lessThanEqual(mosaicCellCoordinate, uBaseMapMosaicGrid))
    ) {
      vec2 clampedCoordinate = clamp(
        mosaicCellCoordinate,
        vec2(0.0),
        uBaseMapMosaicGrid - vec2(0.000001)
      );
      ivec2 mosaicCell = ivec2(floor(clampedCoordinate));
      uvec4 mapping = texelFetch(uBaseMapChunkMap, mosaicCell, 0);
      if (mapping.x > 0u) {
        int layer = int(mapping.x - 1u);
        vec2 targetChunk = vec2(float(mapping.y), float(mapping.z));
        vec2 localCell = clampedCoordinate - vec2(mosaicCell);
        vec2 uv = clamp(
          (targetChunk + localCell) / 10.0,
          vec2(0.0),
          vec2(0.999999)
        );
        vec4 baseMap = texture(uBaseMapAtlas, vec3(uv, float(layer)));
        vec4 detailed = sampleDetailedBaseMap(baseMap, layer, uv);
        detailedBaseColor = detailed.rgb;
        weightedBaseMask = clamp(baseMap.a, 0.0, 1.0);
        layerWeightSum = 1.0;
      }
    }
  } else {
    bool ownerSelected = false;
    for (int activeIndex = 0; activeIndex < 12; activeIndex += 1) {
      if (activeIndex >= uBaseMapActiveLayerCount) break;
      int layer = uBaseMapActiveLayerIndices[activeIndex];
      vec4 rect = uBaseMapRects[layer];
      float rectWidth = max(rect.z - rect.x, 0.00001);
      float rectHeight = max(rect.w - rect.y, 0.00001);
      float insideDistance = min(
        min(worldPosition.x - rect.x, rect.z - worldPosition.x),
        min(worldPosition.y - rect.y, rect.w - worldPosition.y)
      );
      if (insideDistance <= -blendHalfWidth) continue;
      float layerWeight = smoothstep(
        -blendHalfWidth,
        blendHalfWidth,
        insideDistance
      );
      if (uBaseMapOwnerOnly != 0) {
        bool ownsPosition = (
          worldPosition.x >= rect.x
          && worldPosition.x <= rect.z
          && worldPosition.y >= rect.y
          && worldPosition.y <= rect.w
        );
        layerWeight = ownsPosition && !ownerSelected ? 1.0 : 0.0;
        if (layerWeight > 0.00001) ownerSelected = true;
      }
      if (layerWeight <= 0.00001) continue;

      vec2 uv = clamp(
        vec2(
          (worldPosition.x - rect.x) / rectWidth,
          (worldPosition.y - rect.y) / rectHeight
        ),
        vec2(0.0),
        vec2(0.999999)
      );
      vec4 baseMap = texture(uBaseMapAtlas, vec3(uv, float(layer)));
      vec4 detailed = sampleDetailedBaseMap(baseMap, layer, uv);
      detailedBaseColor += detailed.rgb * layerWeight;
      weightedBaseMask += clamp(baseMap.a, 0.0, 1.0) * layerWeight;
      layerWeightSum += layerWeight;
    }
  }

  float baseCoverage = clamp(layerWeightSum, 0.0, 1.0);
  float baseMask = 0.0;
  if (layerWeightSum > 0.00001) {
    detailedBaseColor /= layerWeightSum;
    baseMask = clamp(weightedBaseMask / layerWeightSum, 0.0, 1.0)
      * baseCoverage;
  }

  vec3 color = detailedBaseColor;
  float gridLine = 0.0;
  if (baseMask < 0.9999) {
    float height = clamp(vMeta.x, 0.0, 1.0);
    vec3 lowColor = vec3(0.065, 0.175, 0.15);
    vec3 midColor = vec3(0.235, 0.345, 0.205);
    vec3 highColor = vec3(0.54, 0.47, 0.35);
    color = height < 0.5
      ? mix(lowColor, midColor, height * 2.0)
      : mix(midColor, highColor, (height - 0.5) * 2.0);
    float slope = 1.0 - clamp(normal.y, 0.0, 1.0);
    color = mix(
      color,
      vec3(0.37, 0.34, 0.3),
      smoothstep(0.22, 0.74, slope) * 0.52 * (1.0 - baseMask)
    );
    color = mix(
      color,
      vec3(0.27, 0.15, 0.14),
      clamp(vMeta.y, 0.0, 1.0) * 0.24 * (1.0 - baseMask)
    );
    color = mix(color, detailedBaseColor, baseMask);

    vec2 gridCoordinates = vWorldPosition.xz / 50.0;
    vec2 gridWidth = max(fwidth(gridCoordinates), vec2(0.00001));
    vec2 gridLines = abs(fract(gridCoordinates - 0.5) - 0.5) / gridWidth;
    gridLine = 1.0 - min(min(gridLines.x, gridLines.y), 1.0);
    color += vec3(0.075, 0.085, 0.055) * gridLine * 0.42
      * (1.0 - baseMask);

    float contourCoordinates = vWorldPosition.y / 24.0;
    float contourWidth = max(fwidth(contourCoordinates), 0.00001);
    float contourLine = 1.0 - min(
      abs(fract(contourCoordinates - 0.5) - 0.5) / contourWidth,
      1.0
    );
    color += vec3(0.055, 0.062, 0.045) * contourLine * 0.46
      * (1.0 - baseMask);

    if (uFallback > 0.5) {
      vec2 checkerCoordinate = floor(vWorldPosition.xz / 140.0);
      float checker = mod(checkerCoordinate.x + checkerCoordinate.y, 2.0);
      vec3 fallbackColor = mix(
        vec3(0.13, 0.16, 0.18),
        vec3(0.22, 0.26, 0.28),
        checker
      );
      fallbackColor += vec3(0.12, 0.16, 0.18) * gridLine;
      color = mix(fallbackColor, color, baseMask);
    }
  }

  float diffuse = max(dot(normal, normalize(uSunDirection)), 0.0);
  float ambient = 0.45 + normal.y * 0.14;
  vec3 proceduralLit = color * (ambient + diffuse * 0.78);
  vec3 baseMapLit = color * (0.88 + diffuse * 0.12);
  vec3 lit = mix(proceduralLit, baseMapLit, baseMask);
  vec3 viewDirection = normalize(uCameraPosition - vWorldPosition);
  float rim = pow(1.0 - max(dot(normal, viewDirection), 0.0), 3.0);
  lit += vec3(0.04, 0.055, 0.05) * rim;

  float distanceToCamera = distance(uCameraPosition, vWorldPosition);
  float fog = 1.0 - exp(
    -(distanceToCamera * distanceToCamera) / (uFogDistance * uFogDistance)
  );
  lit = mix(lit, uFogColor, clamp(fog * 0.84, 0.0, 0.9));
  outColor = vec4(lit, 1.0);
}
`;

const ACTOR_VERTEX_SHADER = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 iPositionScale;
layout(location = 3) in vec4 iColorHighlight;
uniform mat4 uViewProjection;
out vec3 vNormal;
out vec3 vWorldPosition;
out vec3 vColor;
out float vHighlight;

void main() {
  vec3 worldPosition = aPosition * iPositionScale.w + iPositionScale.xyz;
  vNormal = aNormal;
  vWorldPosition = worldPosition;
  vColor = iColorHighlight.rgb;
  vHighlight = iColorHighlight.a;
  gl_Position = uViewProjection * vec4(worldPosition, 1.0);
}
`;

const ACTOR_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vWorldPosition;
in vec3 vColor;
in float vHighlight;
uniform vec3 uCameraPosition;
uniform vec3 uSunDirection;
uniform vec3 uFogColor;
uniform float uFogDistance;
out vec4 outColor;

void main() {
  vec3 normal = normalize(vNormal);
  float diffuse = max(dot(normal, normalize(uSunDirection)), 0.0);
  float ambient = 0.48 + normal.y * 0.14;
  vec3 color = vColor * (ambient + diffuse * 0.82);
  vec3 viewDirection = normalize(uCameraPosition - vWorldPosition);
  float rim = pow(1.0 - max(dot(normal, viewDirection), 0.0), 2.6);
  color += vColor * rim * 0.34;
  color += vec3(1.0, 0.91, 0.7) * vHighlight * (0.1 + rim * 0.3);

  float distanceToCamera = distance(uCameraPosition, vWorldPosition);
  float fog = 1.0 - exp(
    -(distanceToCamera * distanceToCamera) / (uFogDistance * uFogDistance)
  );
  color = mix(color, uFogColor, clamp(fog * 0.76, 0.0, 0.86));
  outColor = vec4(color, 1.0);
}
`;

const PORTAL_VERTEX_SHADER = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
uniform mat4 uViewProjection;
uniform mat4 uModel;
out vec3 vNormal;
out vec3 vWorldPosition;
out vec3 vLocalPosition;

void main() {
  vec4 worldPosition = uModel * vec4(aPosition, 1.0);
  vNormal = mat3(uModel) * aNormal;
  vWorldPosition = worldPosition.xyz;
  vLocalPosition = aPosition;
  gl_Position = uViewProjection * worldPosition;
}
`;

const PORTAL_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vWorldPosition;
in vec3 vLocalPosition;
uniform vec3 uCameraPosition;
uniform vec3 uSunDirection;
uniform vec3 uFogColor;
uniform float uFogDistance;
uniform vec3 uColor;
uniform float uTime;
uniform float uHighlight;
out vec4 outColor;

void main() {
  vec3 normal = normalize(vNormal);
  float diffuse = max(dot(normal, normalize(uSunDirection)), 0.0);
  vec3 viewDirection = normalize(uCameraPosition - vWorldPosition);
  float rim = pow(1.0 - max(dot(normal, viewDirection), 0.0), 2.2);
  float pulse = 0.68 + 0.32 * sin(uTime * 2.4 + vLocalPosition.y * 0.085);
  float rune = 0.5 + 0.5 * sin(vLocalPosition.x * 0.28 + vLocalPosition.y * 0.19 - uTime * 1.7);
  vec3 color = uColor * (0.34 + diffuse * 0.42 + rim * 0.92 + pulse * 0.52);
  color += vec3(0.95, 0.98, 1.0) * pow(rim, 2.0) * (0.16 + rune * 0.12);
  color += vec3(1.0, 0.88, 0.58) * uHighlight * (0.18 + rim * 0.42);

  float distanceToCamera = distance(uCameraPosition, vWorldPosition);
  float fog = 1.0 - exp(
    -(distanceToCamera * distanceToCamera) / (uFogDistance * uFogDistance)
  );
  color = mix(color, uFogColor, clamp(fog * 0.64, 0.0, 0.8));
  outColor = vec4(color, 1.0);
}
`;

const CHARACTER_MODEL_VERTEX_SHADER = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in uvec4 aBoneIndices;
layout(location = 4) in vec4 aBoneWeights;
uniform mat4 uViewProjection;
uniform mat4 uModel;
uniform sampler2D uBoneTexture;
uniform int uPaletteRow;
uniform float uSkinned;
uniform vec4 uUvTransform;
out vec3 vNormal;
out vec3 vWorldPosition;
out vec2 vUv;

vec4 boneColumn(uint boneIndex, int column) {
  return texelFetch(
    uBoneTexture,
    ivec2(int(boneIndex * 4u) + column, uPaletteRow),
    0
  );
}

mat4 boneMatrix(uint boneIndex) {
  return mat4(
    boneColumn(boneIndex, 0),
    boneColumn(boneIndex, 1),
    boneColumn(boneIndex, 2),
    boneColumn(boneIndex, 3)
  );
}

void main() {
  vec3 skinnedPosition = aPosition;
  vec3 skinnedNormal = aNormal;
  if (uSkinned > 0.5) {
    vec4 positionSum = vec4(0.0);
    vec3 normalSum = vec3(0.0);
    float weightSum = 0.0;
    if (aBoneWeights.x > 0.0) {
      mat4 bone = boneMatrix(aBoneIndices.x);
      positionSum += aBoneWeights.x * (bone * vec4(aPosition, 1.0));
      normalSum += aBoneWeights.x * (mat3(bone) * aNormal);
      weightSum += aBoneWeights.x;
    }
    if (aBoneWeights.y > 0.0) {
      mat4 bone = boneMatrix(aBoneIndices.y);
      positionSum += aBoneWeights.y * (bone * vec4(aPosition, 1.0));
      normalSum += aBoneWeights.y * (mat3(bone) * aNormal);
      weightSum += aBoneWeights.y;
    }
    if (aBoneWeights.z > 0.0) {
      mat4 bone = boneMatrix(aBoneIndices.z);
      positionSum += aBoneWeights.z * (bone * vec4(aPosition, 1.0));
      normalSum += aBoneWeights.z * (mat3(bone) * aNormal);
      weightSum += aBoneWeights.z;
    }
    if (aBoneWeights.w > 0.0) {
      mat4 bone = boneMatrix(aBoneIndices.w);
      positionSum += aBoneWeights.w * (bone * vec4(aPosition, 1.0));
      normalSum += aBoneWeights.w * (mat3(bone) * aNormal);
      weightSum += aBoneWeights.w;
    }
    if (weightSum > 0.0) {
      skinnedPosition = positionSum.xyz / weightSum;
      skinnedNormal = normalSum / weightSum;
    }
  }
  vec4 worldPosition = uModel * vec4(skinnedPosition, 1.0);
  vNormal = mat3(uModel) * skinnedNormal;
  vWorldPosition = worldPosition.xyz;
  vUv = (aUv - 0.5) * uUvTransform.xy + 0.5 - uUvTransform.zw;
  gl_Position = uViewProjection * worldPosition;
}
`;

const CHARACTER_MODEL_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vWorldPosition;
in vec2 vUv;
uniform sampler2D uTexture;
uniform vec3 uCameraPosition;
uniform vec3 uSunDirection;
uniform vec3 uFogColor;
uniform float uFogDistance;
uniform float uAlphaCutoff;
uniform float uAlphaMask;
uniform float uAlphaBlend;
uniform float uMaterialOpacity;
uniform float uHighlight;
uniform vec3 uDynamicColor;
out vec4 outColor;

void main() {
  vec4 texel = texture(uTexture, vUv);
  float sampledAlpha = texel.a * uMaterialOpacity;
  if (uAlphaMask > 0.5 && sampledAlpha < uAlphaCutoff) {
    discard;
  }
  vec3 normal = normalize(vNormal);
  if (!gl_FrontFacing) {
    normal = -normal;
  }
  float diffuse = max(dot(normal, normalize(uSunDirection)), 0.0);
  float ambient = 0.57 + normal.y * 0.08;
  vec3 surface = texel.rgb * uDynamicColor;
  vec3 color = surface * (ambient + diffuse * 0.64);
  vec3 viewDirection = normalize(uCameraPosition - vWorldPosition);
  float rim = pow(1.0 - max(dot(normal, viewDirection), 0.0), 2.4);
  color += surface * rim * 0.18;
  color += vec3(1.0, 0.86, 0.48) * uHighlight * (0.06 + rim * 0.34);

  float distanceToCamera = distance(uCameraPosition, vWorldPosition);
  float fog = 1.0 - exp(
    -(distanceToCamera * distanceToCamera) / (uFogDistance * uFogDistance)
  );
  color = mix(color, uFogColor, clamp(fog * 0.78, 0.0, 0.88));
  float alpha = uAlphaBlend > 0.5 ? sampledAlpha : 1.0;
  outColor = vec4(color, alpha);
}
`;

const WATER_VERTEX_SHADER = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec2 aUv;
uniform mat4 uViewProjection;
out vec2 vUv;

void main() {
  vUv = aUv;
  gl_Position = uViewProjection * vec4(aPosition, 1.0);
}
`;

const WATER_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTexture;
uniform vec3 uDiffuse;
uniform float uOpacity;
out vec4 outColor;

void main() {
  vec4 texel = texture(uTexture, vUv);
  outColor = vec4(texel.rgb * uDiffuse, texel.a * uOpacity);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('WebGL2 无法创建着色器');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || '未知着色器错误';
    gl.deleteShader(shader);
    throw new Error(`WebGL2 着色器编译失败：${message}`);
  }
  return shader;
}

function createProgram(gl, vertexSource, fragmentSource) {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    throw new Error('WebGL2 无法创建着色器程序');
  }
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) || '未知链接错误';
    gl.deleteProgram(program);
    throw new Error(`WebGL2 着色器程序链接失败：${message}`);
  }
  return program;
}

function uniformLocations(gl, program, names) {
  const result = {};
  for (const name of names) {
    result[name] = gl.getUniformLocation(program, name);
  }
  return result;
}

function createTerrainGpuMesh(gl, mesh) {
  const vertexCount = mesh.positions.length / 3;
  const interleaved = new Float32Array(vertexCount * 8);
  for (let index = 0; index < vertexCount; index += 1) {
    interleaved[index * 8] = mesh.positions[index * 3];
    interleaved[index * 8 + 1] = mesh.positions[index * 3 + 1];
    interleaved[index * 8 + 2] = mesh.positions[index * 3 + 2];
    interleaved[index * 8 + 3] = mesh.normals[index * 3];
    interleaved[index * 8 + 4] = mesh.normals[index * 3 + 1];
    interleaved[index * 8 + 5] = mesh.normals[index * 3 + 2];
    interleaved[index * 8 + 6] = mesh.meta[index * 2];
    interleaved[index * 8 + 7] = mesh.meta[index * 2 + 1];
  }
  const vao = gl.createVertexArray();
  const vertexBuffer = gl.createBuffer();
  const indexBuffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, interleaved, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {
    vao,
    vertexBuffer,
    indexBuffer,
    indexCount: mesh.indices.length,
    fallback: Boolean(mesh.fallback),
  };
}

function deleteTerrainGpuMesh(gl, gpu) {
  if (!gl || !gpu) return;
  if (gpu.indexBuffer) gl.deleteBuffer(gpu.indexBuffer);
  if (gpu.vertexBuffer) gl.deleteBuffer(gpu.vertexBuffer);
  if (gpu.vao) gl.deleteVertexArray(gpu.vao);
}

function buildBatchSkinBuffers(batch, preparedAnimation) {
  const boneIndices = new Uint16Array(batch.vertexCount * 4);
  const boneWeights = new Float32Array(batch.vertexCount * 4);
  for (let vertex = 0; vertex < batch.vertexCount; vertex += 1) {
    boneWeights[vertex * 4] = 1;
  }
  const subPrimitives = (batch.subPrimitives ?? []).map((source) => {
    const sub = { ...source, skinned: false, binding: null };
    const raw = preparedAnimation?.primitives?.get(sub.shapeBlockIndex) ?? null;
    if (!raw || raw.vertexCount !== sub.vertexCount) return sub;
    try {
      const sourceIndices = decodeUint16ArrayBase64(raw.boneIndices);
      const sourceWeights = decodeFloat32ArrayBase64(raw.boneWeights);
      if (
        sourceIndices.length !== sub.vertexCount * 4
        || sourceWeights.length !== sub.vertexCount * 4
      ) {
        return sub;
      }
      boneIndices.set(sourceIndices, sub.vertexOffset * 4);
      boneWeights.set(sourceWeights, sub.vertexOffset * 4);
      sub.skinned = true;
      sub.binding = raw.binding ?? null;
    } catch {
      return sub;
    }
    return sub;
  });
  return {
    boneIndices,
    boneWeights,
    subPrimitives,
  };
}

const actorPalettePlanCache = new WeakMap();

export function fillActorPaletteData(
  data,
  preparedAnimation,
  pose,
  subPrimitives,
  width,
  scratch = null,
) {
  if (!pose || !(pose.worldMatrices instanceof Float32Array)) {
    throw new TypeError('骨骼姿态缺少 worldMatrices');
  }
  if (!(data instanceof Float32Array) || !Number.isInteger(width) || width < 4) {
    throw new TypeError('骨骼调色板目标缓冲区或宽度无效');
  }
  let populatedRows = 0;
  const paletteScratch = scratch instanceof Float32Array && scratch.length >= 16
    ? scratch
    : new Float32Array(16);
  for (const sub of subPrimitives ?? []) {
    if (!sub.skinned || !Number.isInteger(sub.paletteRow)) continue;
    let cachedPlan = actorPalettePlanCache.get(sub);
    if (cachedPlan?.preparedAnimation !== preparedAnimation) {
      cachedPlan = {
        preparedAnimation,
        plan: createPrimitivePalettePlan(
          preparedAnimation,
          sub.shapeBlockIndex,
        ),
      };
      actorPalettePlanCache.set(sub, cachedPlan);
    }
    const paletteLength = cachedPlan.plan.compiled.bindMatrixCount * 16;
    const rowOffset = sub.paletteRow * width * 4;
    if (rowOffset < 0 || rowOffset + paletteLength > data.length) {
      throw new RangeError(
        `primitive ${sub.shapeBlockIndex} 的调色板行 ${sub.paletteRow} 越界`,
      );
    }
    computePalettePlanInto(
      cachedPlan.plan,
      pose.worldMatrices,
      data,
      rowOffset,
      paletteScratch,
      true,
    );
    populatedRows += 1;
  }
  return populatedRows;
}

function createCharacterModelGpu(gl, renderData, preparedAnimation = null) {
  if (!gl || !renderData?.batches?.length) return null;
  const batches = [];
  const allSubPrimitives = [];
  const maxBoneCount = Math.max(
    1,
    ...Array.from(preparedAnimation?.primitives?.values?.() ?? [], (primitive) => (
      Number(primitive.bindMatrixCount) || 1
    )),
  );
  let paletteRowCount = 0;
  for (const batch of renderData.batches) {
    const skin = buildBatchSkinBuffers(batch, preparedAnimation);
    const subPrimitives = skin.subPrimitives.map((sub) => ({
      ...sub,
      paletteRow: paletteRowCount++,
    }));
    allSubPrimitives.push(...subPrimitives);
    const vao = gl.createVertexArray();
    const vertexBuffer = gl.createBuffer();
    const indexBuffer = gl.createBuffer();
    const boneIndexBuffer = gl.createBuffer();
    const boneWeightBuffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, batch.interleaved, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
    gl.bindBuffer(gl.ARRAY_BUFFER, boneIndexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, skin.boneIndices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_SHORT, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, boneWeightBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, skin.boneWeights, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, batch.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    batches.push({
      vao,
      vertexBuffer,
      indexBuffer,
      boneIndexBuffer,
      boneWeightBuffer,
      baseTexture: null,
      indexCount: batch.indexCount,
      triangleCount: batch.triangleCount,
      subPrimitives,
      texture: batch.texture,
      materialOnly: Boolean(batch.materialOnly),
      materialColor: batch.materialColor ?? [1, 1, 1],
      materialOpacity: batch.materialOpacity ?? 1,
      alphaMask: batch.alphaMask,
      alphaCutoff: batch.alphaCutoff,
      alphaBlend: batch.alphaBlend,
      blendSource: batch.blendSource ?? null,
      blendDestination: batch.blendDestination ?? null,
      clampMode: batch.clampMode,
      filterMode: batch.filterMode,
      wrapS: batch.wrapS,
      wrapT: batch.wrapT,
      filter: batch.filter,
      doubleSided: batch.doubleSided,
    });
  }
  return {
    batches,
    subPrimitives: allSubPrimitives,
    paletteSubPrimitives: allSubPrimitives.filter((sub) => (
      sub.skinned && Number.isInteger(sub.paletteRow)
    )),
    animation: {
      prepared: preparedAnimation,
      hasActions: Boolean(
        preparedAnimation
        && Object.keys(preparedAnimation.actions ?? {}).length > 0,
      ),
      maxBoneCount,
      paletteRowCount,
    },
  };
}

function deleteCharacterModelGpu(gl, gpu) {
  if (!gl || !gpu) return;
  for (const batch of gpu.batches ?? []) {
    if (batch.indexBuffer) gl.deleteBuffer(batch.indexBuffer);
    if (batch.vertexBuffer) gl.deleteBuffer(batch.vertexBuffer);
    if (batch.boneIndexBuffer) gl.deleteBuffer(batch.boneIndexBuffer);
    if (batch.boneWeightBuffer) gl.deleteBuffer(batch.boneWeightBuffer);
    if (batch.vao) gl.deleteVertexArray(batch.vao);
  }
}

function createCharacterTextureGpu(gl, image, batch) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    image,
  );
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_WRAP_S,
    gl[batch.wrapS] ?? gl.REPEAT,
  );
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_WRAP_T,
    gl[batch.wrapT] ?? gl.REPEAT,
  );
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MAG_FILTER,
    gl[batch.filter.mag] ?? gl.LINEAR,
  );
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl[batch.filter.min] ?? gl.LINEAR,
  );
  if (batch.filter.mipmap) {
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  gl.bindTexture(gl.TEXTURE_2D, null);
  return texture;
}

function createWaterRuntimeTextureGpu(gl, image, spec) {
  let texture = null;
  try {
    texture = gl.createTexture();
    if (!texture) {
      throw waterRuntimeError(
        'WATER_TEXTURE_GPU_CREATE_FAILED',
        `水体纹理 GPU 对象创建失败：${spec.fileName}`,
      );
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      image,
    );
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_S,
      gl[spec.wrapS] ?? gl.REPEAT,
    );
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_T,
      gl[spec.wrapT] ?? gl.REPEAT,
    );
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MAG_FILTER,
      gl[spec.filter.mag] ?? gl.LINEAR,
    );
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl[spec.filter.min] ?? gl.LINEAR,
    );
    if (spec.filter.mipmap) {
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    return texture;
  } catch (error) {
    if (texture) gl.deleteTexture?.(texture);
    throw error;
  } finally {
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
}

function deleteWaterRuntimeShapeGpu(gl, shapeGpu) {
  if (gl && shapeGpu) {
    if (shapeGpu.indexBuffer) gl.deleteBuffer(shapeGpu.indexBuffer);
    if (shapeGpu.uvBuffer) gl.deleteBuffer(shapeGpu.uvBuffer);
    if (shapeGpu.positionBuffer) gl.deleteBuffer(shapeGpu.positionBuffer);
    if (shapeGpu.vao) gl.deleteVertexArray(shapeGpu.vao);
  }
}

export function deleteWaterRuntimeEntryGpu(gl, entryGpu) {
  if (!gl || !entryGpu) return;
  gl.bindVertexArray?.(null);
  for (const shapeGpu of entryGpu.shapes ?? []) {
    deleteWaterRuntimeShapeGpu(gl, shapeGpu);
  }
  for (const texture of entryGpu.textures?.values?.() ?? []) {
    if (texture) gl.deleteTexture(texture);
  }
}

function createWaterRuntimeShapeGpu(gl, shape) {
  let vao = null;
  let positionBuffer = null;
  let uvBuffer = null;
  let indexBuffer = null;
  try {
    vao = gl.createVertexArray();
    positionBuffer = gl.createBuffer();
    uvBuffer = gl.createBuffer();
    indexBuffer = gl.createBuffer();
    if (!vao || !positionBuffer || !uvBuffer || !indexBuffer) {
      throw waterRuntimeError(
        'WATER_GEOMETRY_GPU_CREATE_FAILED',
        `水体几何 GPU 对象创建失败：shape #${shape.shapeIndex}`,
      );
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, shape.positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, shape.uvs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 8, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shape.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    return {
      vao,
      positionBuffer,
      uvBuffer,
      indexBuffer,
      vertexCount: shape.vertexCount,
      indexCount: shape.indices.length,
      triangleCount: shape.triangleCount,
      shapeIndex: shape.shapeIndex,
      blockIndex: shape.blockIndex,
      geometryType: shape.geometryType,
      textureKey: shape.texture.key,
      diffuse: [...shape.material.diffuse],
      opacity: shape.material.opacity,
      materialState: { ...shape.materialState },
      name: shape.name,
    };
  } catch (error) {
    deleteWaterRuntimeShapeGpu(gl, {
      vao,
      positionBuffer,
      uvBuffer,
      indexBuffer,
    });
    gl.bindVertexArray?.(null);
    gl.bindBuffer?.(gl.ARRAY_BUFFER, null);
    gl.bindBuffer?.(gl.ELEMENT_ARRAY_BUFFER, null);
    throw error;
  }
}

export function createWaterRuntimeEntryGpu(gl, entry, imagesByKey) {
  if (!gl) {
    throw waterRuntimeError(
      'WATER_GEOMETRY_GPU_UNAVAILABLE',
      '水体 GPU 上传缺少 WebGL2 上下文',
    );
  }
  const textures = new Map();
  const shapes = [];
  try {
    for (const spec of entry.renderData?.textures ?? []) {
      const image = imagesByKey?.get?.(spec.key);
      if (!image) {
        throw waterRuntimeError(
          'WATER_TEXTURE_IMAGE_MISSING',
          `水体纹理图像缺失：${spec.fileName}`,
        );
      }
      textures.set(
        spec.key,
        createWaterRuntimeTextureGpu(gl, image, spec),
      );
    }
    for (const shape of entry.renderData?.shapes ?? []) {
      if (!textures.has(shape.texture.key)) {
        throw waterRuntimeError(
          'WATER_SHAPE_TEXTURE_UNBOUND',
          `水体 shape #${shape.shapeIndex} 纹理未上传`,
        );
      }
      shapes.push(createWaterRuntimeShapeGpu(gl, shape));
    }
    return {
      textures,
      shapes,
      textureCount: textures.size,
      shapeCount: shapes.length,
    };
  } catch (error) {
    deleteWaterRuntimeEntryGpu(gl, { textures, shapes });
    throw error;
  }
}

export function drawWaterRuntimeGpu(
  gl,
  resources,
  entries,
  viewProjection,
) {
  const stats = {
    drawCalls: 0,
    triangles: 0,
    vertices: 0,
    drawnNifIds: [],
    drawnShapeCount: 0,
    materialCount: 0,
    opaqueShapeCount: 0,
    alphaBlendedShapeCount: 0,
    depthWriteShapeCount: 0,
    rawDepthWriteShapeCount: 0,
  };
  if (!gl || !resources?.waterProgram || !viewProjection) return stats;
  gl.useProgram(resources.waterProgram);
  gl.uniformMatrix4fv(
    resources.waterUniforms.uViewProjection,
    false,
    viewProjection,
  );
  gl.uniform1i(resources.waterUniforms.uTexture, 0);
  gl.activeTexture(gl.TEXTURE0);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  gl.disable(gl.CULL_FACE);
  try {
    for (const entry of entries ?? []) {
      entry.drawCalls = 0;
      if (!entry.gpuReady || !entry.gpu) continue;
      for (const shapeGpu of entry.gpu.shapes) {
        const texture = entry.gpu.textures.get(shapeGpu.textureKey);
        if (!texture) continue;
        const opaque = shapeGpu.materialState?.kind === 'opaque';
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform3fv(resources.waterUniforms.uDiffuse, shapeGpu.diffuse);
        gl.uniform1f(resources.waterUniforms.uOpacity, shapeGpu.opacity);
        if (opaque) {
          gl.disable(gl.BLEND);
          gl.depthMask(true);
        }
        gl.bindVertexArray(shapeGpu.vao);
        gl.drawElements(
          gl.TRIANGLES,
          shapeGpu.indexCount,
          gl.UNSIGNED_SHORT,
          0,
        );
        if (opaque) {
          gl.depthMask(false);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        }
        entry.drawCalls += 1;
        stats.drawCalls += 1;
        stats.drawnShapeCount += 1;
        stats.materialCount += 1;
        if (opaque) {
          stats.opaqueShapeCount += 1;
          stats.depthWriteShapeCount += 1;
        } else {
          stats.alphaBlendedShapeCount += 1;
        }
        if (shapeGpu.materialState?.rawDepthWrite) {
          stats.rawDepthWriteShapeCount += 1;
        }
        stats.triangles += shapeGpu.triangleCount;
        stats.vertices += shapeGpu.vertexCount;
      }
      if (entry.drawCalls > 0) stats.drawnNifIds.push(entry.nifId);
    }
  } finally {
    gl.bindVertexArray(null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
  }
  return stats;
}

function createGlResources(gl) {
  const skyProgram = createProgram(gl, SKY_VERTEX_SHADER, SKY_FRAGMENT_SHADER);
  const terrainProgram = createProgram(
    gl,
    TERRAIN_VERTEX_SHADER,
    TERRAIN_FRAGMENT_SHADER,
  );
  const actorProgram = createProgram(gl, ACTOR_VERTEX_SHADER, ACTOR_FRAGMENT_SHADER);
  const characterModelProgram = createProgram(
    gl,
    CHARACTER_MODEL_VERTEX_SHADER,
    CHARACTER_MODEL_FRAGMENT_SHADER,
  );
  const portalProgram = createProgram(
    gl,
    PORTAL_VERTEX_SHADER,
    PORTAL_FRAGMENT_SHADER,
  );
  const waterProgram = createProgram(
    gl,
    WATER_VERTEX_SHADER,
    WATER_FRAGMENT_SHADER,
  );
  const skyVao = gl.createVertexArray();
  const skyUniforms = uniformLocations(gl, skyProgram, [
    'uResolution',
    'uSkyTop',
    'uHorizon',
    'uGround',
    'uHorizonY',
    'uTime',
  ]);
  const terrainUniforms = uniformLocations(gl, terrainProgram, [
    'uViewProjection',
    'uCameraPosition',
    'uSunDirection',
    'uFogColor',
    'uFogDistance',
    'uFallback',
    'uBaseMapAtlas',
    'uBaseMapActiveLayerCount',
    'uBaseMapOwnerOnly',
    'uBaseMapMosaicActive',
    'uBaseMapMosaicBounds',
    'uBaseMapMosaicGrid',
    'uBaseMapChunkMap',
    'uHasClientDetail',
    'uClientDetailLayerCount',
    'uDetailTextures',
    'uDecalTextures',
    'uLightingTextures',
    'uDetailInfo0',
    'uDetailInfo3',
    'uDetailMask',
  ]);
  terrainUniforms.uBaseMapRects = gl.getUniformLocation(
    terrainProgram,
    'uBaseMapRects[0]',
  );
  terrainUniforms.uBaseMapActiveLayerIndices = gl.getUniformLocation(
    terrainProgram,
    'uBaseMapActiveLayerIndices[0]',
  );
  terrainUniforms.uDecalLayerIndices = gl.getUniformLocation(
    terrainProgram,
    'uDecalLayerIndices[0]',
  );
  terrainUniforms.uLightingLayerIndices = gl.getUniformLocation(
    terrainProgram,
    'uLightingLayerIndices[0]',
  );
  const actorUniforms = uniformLocations(gl, actorProgram, [
    'uViewProjection',
    'uCameraPosition',
    'uSunDirection',
    'uFogColor',
    'uFogDistance',
  ]);
  const characterModelUniforms = uniformLocations(gl, characterModelProgram, [
    'uViewProjection',
    'uModel',
    'uCameraPosition',
    'uSunDirection',
    'uFogColor',
    'uFogDistance',
    'uTexture',
    'uAlphaCutoff',
    'uAlphaMask',
    'uAlphaBlend',
    'uMaterialOpacity',
    'uHighlight',
    'uBoneTexture',
    'uPaletteRow',
    'uSkinned',
    'uDynamicColor',
    'uUvTransform',
  ]);
  const portalUniforms = uniformLocations(gl, portalProgram, [
    'uViewProjection',
    'uModel',
    'uCameraPosition',
    'uSunDirection',
    'uFogColor',
    'uFogDistance',
    'uColor',
    'uTime',
    'uHighlight',
  ]);
  const waterUniforms = uniformLocations(gl, waterProgram, [
    'uViewProjection',
    'uTexture',
    'uDiffuse',
    'uOpacity',
  ]);
  const materialWhiteTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, materialWhiteTexture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([255, 255, 255, 255]),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindTexture(gl.TEXTURE_2D, null);

  const actorGeometry = createProxyHumanoidGeometry();
  const actorVao = gl.createVertexArray();
  const actorPositionBuffer = gl.createBuffer();
  const actorNormalBuffer = gl.createBuffer();
  const actorInstanceBuffer = gl.createBuffer();
  gl.bindVertexArray(actorVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, actorPositionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, actorGeometry.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, actorNormalBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, actorGeometry.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 12, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, actorInstanceBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(MAX_ACTOR_INSTANCES * 8).byteLength,
    gl.DYNAMIC_DRAW,
  );
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 0);
  gl.vertexAttribDivisor(2, 1);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 32, 16);
  gl.vertexAttribDivisor(3, 1);
  gl.bindVertexArray(null);

  const portalGeometry = buildPortalGeometry();
  const portalVao = gl.createVertexArray();
  const portalPositionBuffer = gl.createBuffer();
  const portalNormalBuffer = gl.createBuffer();
  const portalIndexBuffer = gl.createBuffer();
  gl.bindVertexArray(portalVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, portalPositionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, portalGeometry.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, portalNormalBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, portalGeometry.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 12, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, portalIndexBuffer);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    portalGeometry.indices,
    gl.STATIC_DRAW,
  );
  gl.bindVertexArray(null);

  return {
    skyProgram,
    terrainProgram,
    actorProgram,
    characterModelProgram,
    portalProgram,
    waterProgram,
    skyVao,
    skyUniforms,
    terrainUniforms,
    actorUniforms,
    characterModelUniforms,
    portalUniforms,
    waterUniforms,
    materialWhiteTexture,
    actorVao,
    actorPositionBuffer,
    actorNormalBuffer,
    actorInstanceBuffer,
    actorVertexCount: actorGeometry.vertexCount,
    instanceData: new Float32Array(MAX_ACTOR_INSTANCES * 8),
    portalVao,
    portalPositionBuffer,
    portalNormalBuffer,
    portalIndexBuffer,
    portalIndexCount: portalGeometry.indexCount,
    portalTriangleCount: portalGeometry.triangleCount,
  };
}

function deleteGlResources(gl, resources) {
  if (!gl || !resources) return;
  gl.deleteBuffer(resources.actorPositionBuffer);
  gl.deleteBuffer(resources.actorNormalBuffer);
  gl.deleteBuffer(resources.actorInstanceBuffer);
  gl.deleteBuffer(resources.portalPositionBuffer);
  gl.deleteBuffer(resources.portalNormalBuffer);
  gl.deleteBuffer(resources.portalIndexBuffer);
  gl.deleteVertexArray(resources.actorVao);
  gl.deleteVertexArray(resources.skyVao);
  gl.deleteVertexArray(resources.portalVao);
  gl.deleteProgram(resources.portalProgram);
  gl.deleteProgram(resources.waterProgram);
  gl.deleteProgram(resources.characterModelProgram);
  gl.deleteProgram(resources.actorProgram);
  gl.deleteProgram(resources.terrainProgram);
  gl.deleteProgram(resources.skyProgram);
  gl.deleteTexture(resources.materialWhiteTexture);
}

function normalizeActorCollection(collection) {
  if (collection instanceof Map) {
    return collection;
  }
  if (Array.isArray(collection)) {
    return new Map(collection.map((actor) => [actor.id, actor]));
  }
  if (collection && typeof collection[Symbol.iterator] === 'function') {
    const map = new Map();
    for (const actor of collection) {
      if (actor && actor.id !== undefined) {
        map.set(actor.id, actor);
      }
    }
    return map;
  }
  return new Map();
}

function sameActorMap(left, right) {
  if (left === right) return true;
  if (left.size !== right.size) return false;
  const rightIterator = right.entries();
  for (const [id, actor] of left) {
    const next = rightIterator.next();
    if (
      next.done
      || !Object.is(next.value[0], id)
      || !Object.is(next.value[1], actor)
    ) {
      return false;
    }
  }
  return true;
}

function reuseActorCollection(collection, current) {
  if (collection instanceof Map) {
    const same = sameActorMap(collection, current);
    return {
      map: same ? current : collection,
      changed: !same,
    };
  }
  if (Array.isArray(collection)) {
    let same = collection.length === current.size;
    if (same) {
      let index = 0;
      for (const [id, actor] of current) {
        const incoming = collection[index];
        index += 1;
        if (
          !incoming
          || !Object.is(incoming.id, id)
          || incoming !== actor
        ) {
          same = false;
          break;
        }
      }
    }
    if (same) {
      return { map: current, changed: false };
    }
    const map = new Map();
    for (const actor of collection) {
      if (actor && actor.id !== undefined) {
        map.set(actor.id, actor);
      }
    }
    return {
      map,
      changed: !sameActorMap(map, current),
    };
  }
  const map = normalizeActorCollection(collection);
  return {
    map,
    changed: !sameActorMap(map, current),
  };
}

export function createWorldRenderer({
  canvas,
  clientUnitScale = WORLD_CLIENT_UNIT_SCALE,
  fetchTerrainPatch,
  fetchCharacterModel = null,
  fetchCharacterAnimation = null,
  fetchAppearanceMesh = null,
  fetchPortalMesh = null,
  fetchPropMesh = null,
  fetchVillagePropMesh = null,
  fetchEnvironmentMesh = null,
  fetchEtcZoneScene = null,
  fetchWaterAsset = null,
  characterModelBasePath = CHARACTER_MODEL_BASE_PATH,
  characterTextureBasePath = CHARACTER_TEXTURE_BASE_PATH,
  characterFaceBasePath = CHARACTER_FACE_TEXTURE_BASE_PATH,
  characterAnimationBasePath = CHARACTER_ANIMATION_BASE_PATH,
  appearanceTextureBasePath = APPEARANCE_TEXTURE_BASE_PATH,
  appearanceMeshBasePath = APPEARANCE_MESH_BASE_PATH,
  portalModelBasePath = PORTAL_MODEL_BASE_PATH,
  portalTextureBasePath = PORTAL_TEXTURE_BASE_PATH,
  propModelBasePath = VILLAGE_PROP_MESH_BASE_PATH,
  propTextureBasePath = VILLAGE_PROP_TEXTURE_BASE_PATH,
  environmentModelBasePath = ENVIRONMENT_MODEL_BASE_PATH,
  environmentTextureBasePath = ENVIRONMENT_TEXTURE_BASE_PATH,
  etcZoneModelBasePath = ETC_ZONE_MODEL_BASE_PATH,
  etcZoneTextureBasePath = ETC_ZONE_TEXTURE_BASE_PATH,
}) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    throw new Error('创建 3D 渲染器需要 canvas 元素');
  }
  if (typeof fetchTerrainPatch !== 'function') {
    throw new Error('创建 3D 渲染器需要 fetchTerrainPatch 回调');
  }
  const sceneClientUnitScale =
    Number.isFinite(Number(clientUnitScale)) && Number(clientUnitScale) > 0
      ? Number(clientUnitScale)
      : WORLD_CLIENT_UNIT_SCALE;
  const sceneDefaultCamera = createDefaultCamera(sceneClientUnitScale);
  const sceneFogDistance = SCENE_FOG_DISTANCE;
  const initialDevicePixelRatio = Math.max(
    1,
    Number(globalThis.devicePixelRatio) || 1,
  );
  const initialSurface = resolveRenderSurfaceSize({
    cssWidth: Math.max(
      1,
      Math.floor(canvas.clientWidth || canvas.width || 1),
    ),
    cssHeight: Math.max(
      1,
      Math.floor(canvas.clientHeight || canvas.height || 1),
    ),
    devicePixelRatio: initialDevicePixelRatio,
  });
  const contextAntialias = resolveContextAntialias({
    pixelCount: initialSurface.pixelCount,
    devicePixelRatio: initialDevicePixelRatio,
  });
  if (canvas.width !== initialSurface.pixelWidth) {
    canvas.width = initialSurface.pixelWidth;
  }
  if (canvas.height !== initialSurface.pixelHeight) {
    canvas.height = initialSurface.pixelHeight;
  }
  const gl = canvas.getContext('webgl2', {
    antialias: contextAntialias,
    alpha: false,
    depth: true,
    powerPreference: 'high-performance',
  });
  if (!gl) {
    const error = new Error('当前浏览器不支持 WebGL2，无法进入 3D 世界');
    error.code = 'WEBGL2_UNAVAILABLE';
    throw error;
  }

  let resources = createGlResources(gl);
  let contextLost = false;
  let disposed = false;
  let renderSurfaceState = {
    ...initialSurface,
    antialias: contextAntialias,
  };
  let world = null;
  let layout = null;
  let ready = false;
  let generation = 0;
  let patches = new Map();
  let pendingPatches = new Map();
  let queue = [];
  let queuedKeys = new Set();
  let desiredKeys = new Set();
  let failureTimes = new Map();
  let fallbackEntry = null;
  let lastCenterKey = '';
  let usageCounter = 0;
  let lastStreamingScanAt = Number.NEGATIVE_INFINITY;
  let terrainPreparationQueue = [];
  let terrainPreparationScheduled = false;
  let terrainPreparationActive = 0;
  let maxTerrainPreparationConcurrency = 0;
  let lastFrameTimestamp = null;
  let lastViewProjection = null;
  let preparedFrustumProjection = null;
  let preparedFrustumValid = false;
  const preparedFrustumPlanes = new Float64Array(24);
  let lastTerrainRenderStats = emptyTerrainRenderStats();
  let lastCameraEye = [0, 0, 0];
  let cameraInitialized = false;
  let cameraTarget = [0, 0, 0];
  let cameraFollowState = null;
  let camera = { ...sceneDefaultCamera };
  let spawnFacingYaw = 0;
  let entryCameraFraming = null;
  let equipmentViewActive = false;
  let lastActorFrameDetail = null;
  let cameraBeforeEquipmentView = null;
  let lastCameraDistance = sceneDefaultCamera.distance;
  let lastInteriorCameraOcclusion = null;
  let lastOutdoorCameraOcclusion = null;
  let viewportCssWidth = 1;
  let viewportCssHeight = 1;
  let highlightedId = null;
  let highlightedPortalId = null;
  let selfId = null;
  let explicitSelf = null;
  let players = new Map();
  let mobs = new Map();
  let actorCollectionVersion = 0;
  const renderableActorListCache = {
    revision: -1,
    selfId: null,
    explicitSelf: null,
    playersSize: -1,
    mobsSize: -1,
    entries: [],
    limitedEntries: [],
  };
  let activePalette = DEFAULT_SKY;
  let patchRetryTimer = null;
  const sceneSpatialIndexSlots = {
    environment: { records: null, excludeSource: null, index: null },
    vegetation: { records: null, excludeSource: null, index: null },
    scatter: { records: null, excludeSource: null, index: null },
  };
  const elevationCache = new Map();
  const portalElevationCache = new Map();
  const propElevationCache = new Map();
  const actorFacingCache = new Map();
  const characterModelCache = new Map();
  const characterAnimationCache = new Map();
  const equipmentMeshCache = new Map();
  const portalModelCache = new Map();
  const villagePropModelCache = new Map();
  const environmentModelCache = new Map();
  let environmentCameraBvhCache = new WeakMap();
  const interiorSceneModelCache = new Map();
  const clientBaseMapImageCache = new Map();
  const clientBaseMapDdsCache = new Map();
  let clientBaseMapState = emptyClientBaseMapState();
  const clientMapActiveLayersByEntry = new WeakMap();
  const clientDetailDdsCache = new Map();
  let clientDetailState = emptyClientDetailState();
  const characterTextureImageCache = new Map();
  const characterTextureGpuCache = new Map();
  const actorAnimationCache = new Map();
  let actorAnimationCacheEvictions = 0;
  let actorAnimationCacheTtlEvictions = 0;
  let lastActorAnimationCachePruneAt = Number.NEGATIVE_INFINITY;
  const modelDecodeQueue = [];
  let modelDecodeActive = false;
  let modelDecodeScheduled = false;
  const modelDecodeStats = {
    maxConcurrency: MODEL_DECODE_CONCURRENCY,
    queueLength: 0,
    maxQueueLength: 0,
    runs: 0,
    failures: 0,
    lastDurationMs: 0,
    maxDurationMs: 0,
    totalDurationMs: 0,
    lastKind: null,
  };
  const gpuUploadQueue = [];
  let gpuUploadQueuedRecords = new WeakSet();
  const gpuUploadStats = {
    budgetModelsPerFrame: GPU_UPLOAD_MAX_MODELS_PER_FRAME,
    queueLength: 0,
    maxQueueLength: 0,
    completed: 0,
    failed: 0,
    skipped: 0,
    deferredByBudget: 0,
    pumps: 0,
    lastPumpMs: 0,
    maxPumpMs: 0,
    lastUploadMs: 0,
    maxUploadMs: 0,
    lazyTextures: 0,
    lazyTextureMs: 0,
    lazyTextureMaxMs: 0,
    lastKind: null,
    lastSource: null,
    sources: {},
  };
  const frameMaintenance = createStaggeredMaintenanceScheduler([
    {
      name: 'streaming',
      intervalMs: STREAMING_SCAN_INTERVAL_MS,
      run: (timestamp) => scheduleStreaming(false, timestamp),
    },
    {
      name: 'actors',
      intervalMs: CHARACTER_PRELOAD_MAINTENANCE_MS,
      run: () => preloadCharacterAssets({
        limit: CHARACTER_ASSET_MAINTENANCE_LIMIT,
      }),
    },
    {
      name: 'environment',
      intervalMs: ENVIRONMENT_PRELOAD_MAINTENANCE_MS,
      run: () => preloadEnvironmentAssets({
        limit: ENVIRONMENT_PRELOAD_MAINTENANCE_LIMIT,
      }),
    },
    {
      name: 'vegetation',
      intervalMs: VEGETATION_PRELOAD_MAINTENANCE_MS,
      run: () => preloadVegetationAssets({
        limit: VEGETATION_PRELOAD_MAINTENANCE_LIMIT,
      }),
    },
    {
      name: 'scatter',
      intervalMs: SCATTER_PRELOAD_MAINTENANCE_MS,
      run: () => preloadScatterAssets({
        limit: SCATTER_PRELOAD_MAINTENANCE_LIMIT,
      }),
    },
  ]);
  const actorRenderCache = createActorRenderDataCache({
    appearanceTextureBasePath,
    appearanceMeshBasePath,
    faceTextureBasePath: characterFaceBasePath,
  });
  let lastCharacterRenderStats = {
    total: 0,
    real: 0,
    fallback: 0,
    loading: 0,
    animated: 0,
    actions: {},
    animationFallbacks: {},
    animationErrors: {},
    dynamicColorActors: 0,
    dynamicColorGroups: 0,
    selfHiddenForCamera: 0,
    attachmentActors: 0,
    attachmentMeshes: 0,
    weaponAttachmentActors: 0,
    nonWeaponAttachmentActors: 0,
    weaponAttachmentMeshes: 0,
    nonWeaponAttachmentMeshes: 0,
    selfAttachmentMeshes: 0,
    selfAttachmentLoading: 0,
    selfAttachmentErrors: 0,
    selfEquipmentHighlight: 0,
    attachmentLoading: 0,
    attachmentLoadingByKind: {},
    attachmentErrors: {},
    attachmentErrorsByKind: {},
    attachmentBones: {},
    appearanceOverlayRequestedActors: 0,
    appearanceOverlayRequestedLayers: 0,
    appearanceOverlayActors: 0,
    appearanceOverlayLayers: 0,
    appearanceOverlayDrawCalls: 0,
    faceActors: 0,
    faceTextures: 0,
    faceLoading: 0,
    faceTextureErrors: {},
    runtimePrimitiveEvaluations: 0,
    runtimeBillboardEvaluations: 0,
    runtimePathEvaluations: 0,
    runtimeUvEvaluations: 0,
    runtimeAlphaEvaluations: 0,
    byModel: {},
    fallbackReasons: {},
  };
  let lastFrameTimings = null;
  let lastPortalRenderStats = emptyPortalRenderStats();
  let pendingPortalBlendedEntries = [];
  let lastPropRenderStats = {
    total: 0,
    real: 0,
    skipped: 0,
    loading: 0,
    errors: {},
    byAsset: {},
    skipReasons: {},
  };
  let pendingPropBlendedEntries = [];
  let lastEnvironmentRenderStats = emptyEnvironmentRenderStats();
  let pendingEnvironmentBlendedEntries = [];
  let environmentPreloadCursor = 0;
  let environmentPreloadPromise = null;
  let environmentPreloadDiagnostics = emptyScenePreloadDiagnostics();
  let lastVegetationRenderStats = emptyEnvironmentRenderStats();
  let pendingVegetationBlendedEntries = [];
  let vegetationPreloadCursor = 0;
  let vegetationPreloadPromise = null;
  let vegetationPreloadDiagnostics = emptyScenePreloadDiagnostics();
  let lastScatterRenderStats = emptyEnvironmentRenderStats();
  let pendingScatterBlendedEntries = [];
  let scatterPreloadCursor = 0;
  let scatterPreloadPromise = null;
  let scatterPreloadDiagnostics = emptyScenePreloadDiagnostics();
  let lastInteriorSceneRenderStats = emptyInteriorSceneRenderStats();
  let pendingInteriorSceneBlendedEntries = [];
  let waterRuntimeState = createEmptyWaterRuntimeState(null);

  function monotonicNow() {
    return (
      typeof performance !== 'undefined'
      && typeof performance.now === 'function'
        ? performance.now()
        : Date.now()
    );
  }

  function emptyWaterRuntimeDrawStats() {
    return {
      drawCalls: 0,
      triangles: 0,
      vertices: 0,
      drawnNifIds: [],
      drawnShapeCount: 0,
      materialCount: 0,
      opaqueShapeCount: 0,
      alphaBlendedShapeCount: 0,
      depthWriteShapeCount: 0,
      rawDepthWriteShapeCount: 0,
    };
  }

  function createEmptyWaterRuntimeState(worldId = null) {
    return {
      worldId,
      status: 'idle',
      plan: null,
      loaded: null,
      entries: [],
      drawStats: emptyWaterRuntimeDrawStats(),
      residuals: [],
      errors: [],
      uploadSession: 0,
      lastPublishedSignature: '',
      lastPublishedDiagnostics: null,
    };
  }

  function waterRuntimeFetchImpl() {
    if (typeof fetchWaterAsset === 'function') {
      return (url, options) => fetchWaterAsset(url, options);
    }
    if (typeof globalThis.fetch !== 'function') return undefined;
    return globalThis.fetch.bind(globalThis);
  }

  function closeWaterRuntimeEntryImages(entry) {
    for (const image of entry?.textureImages?.values?.() ?? []) {
      image?.close?.();
    }
    if (entry) entry.textureImages = null;
  }

  function releaseWaterRuntimeEntry(
    entry,
    { deleteGpu = true, closeImages = false } = {},
  ) {
    if (!entry) return;
    if (deleteGpu && entry.gpu) {
      deleteWaterRuntimeEntryGpu(gl, entry.gpu);
    }
    entry.gpu = null;
    entry.gpuReady = false;
    entry.gpuShapeCount = 0;
    entry.textureUploadCount = 0;
    entry.drawCalls = 0;
    if (closeImages) closeWaterRuntimeEntryImages(entry);
  }

  function releaseWaterRuntimeStateResources(
    state,
    { deleteGpu = true, closeImages = true } = {},
  ) {
    if (!state) return;
    state.uploadSession += 1;
    for (const entry of state.entries) {
      releaseWaterRuntimeEntry(entry, { deleteGpu, closeImages });
    }
  }

  function initializeWaterRuntimeState(worldInput) {
    releaseWaterRuntimeStateResources(waterRuntimeState, {
      deleteGpu: !contextLost,
      closeImages: true,
    });
    waterRuntimeState = createEmptyWaterRuntimeState(
      worldInput?.id === undefined ? null : String(worldInput.id),
    );
    publishWaterRuntimeDiagnostics({ force: true });
    return waterRuntimeState;
  }

  function computeWaterRuntimeStatus(state) {
    if (state.loaded?.status === 'not-applicable') return 'not-applicable';
    if (state.loaded?.status === 'blocked-placement') return 'blocked-placement';
    const hasReady = state.entries.some(
      (entry) => entry.status === 'ready' && entry.gpuReady,
    );
    const hasError = state.errors.length > 0
      || state.entries.some((entry) => entry.status === 'error');
    if (hasError) return hasReady ? 'partial' : 'error';
    if (hasReady) return 'ready';
    return state.loaded?.status === 'unsupported' ? 'unsupported' : 'idle';
  }

  function buildCurrentWaterRuntimeDiagnostics(state = waterRuntimeState) {
    return buildWaterRuntimeDiagnostics({
      worldId: state.worldId,
      plan: state.plan,
      status: state.status,
      manifestFetched: Boolean(state.loaded?.manifestFetched),
      zoneFetched: Boolean(state.loaded?.zoneFetched),
      manifestSummary: state.loaded?.manifest?.summary ?? null,
      entries: state.entries,
      drawStats: state.drawStats,
      residuals: state.residuals,
      errors: state.errors,
    });
  }

  function waterRuntimeDiagnosticsSignature(state) {
    return [
      state.status,
      state.loaded?.manifestFetched ? 1 : 0,
      state.loaded?.zoneFetched ? 1 : 0,
      state.entries.map((entry) => [
        entry.nifId,
        entry.status,
        entry.gpuReady ? 1 : 0,
        entry.gpuShapeCount,
        entry.textureUploadCount,
        entry.drawCalls,
        entry.error?.code ?? '',
      ].join(':')).join(','),
      state.drawStats.drawCalls,
      state.drawStats.triangles,
      state.drawStats.vertices,
      state.drawStats.drawnNifIds.join(','),
      state.drawStats.materialCount,
      state.drawStats.opaqueShapeCount,
      state.drawStats.alphaBlendedShapeCount,
      state.drawStats.depthWriteShapeCount,
      state.drawStats.rawDepthWriteShapeCount,
      state.errors.map((error) => error?.code ?? '').join(','),
      state.residuals.join(','),
    ].join('|');
  }

  function publishWaterRuntimeDiagnostics({ force = false } = {}) {
    const state = waterRuntimeState;
    const signature = waterRuntimeDiagnosticsSignature(state);
    if (!force && signature === state.lastPublishedSignature) {
      return state.lastPublishedDiagnostics;
    }
    const diagnostics = buildCurrentWaterRuntimeDiagnostics(state);
    state.lastPublishedSignature = signature;
    state.lastPublishedDiagnostics = diagnostics;
    try {
      canvas.dataset.waterAssets = JSON.stringify(diagnostics);
    } catch {}
    return diagnostics;
  }

  function snapshotWaterRuntimeDiagnostics() {
    const diagnostics = waterRuntimeState.lastPublishedDiagnostics
      ?? buildCurrentWaterRuntimeDiagnostics(waterRuntimeState);
    return {
      ...diagnostics,
      blockers: [...diagnostics.blockers],
      residuals: [...diagnostics.residuals],
      errors: diagnostics.errors.map((entry) => ({ ...entry })),
      records: diagnostics.records.map((entry) => ({ ...entry })),
    };
  }

  async function decodeWaterRuntimeTextureImage(textureSpec, loadedTexture) {
    if (
      typeof globalThis.createImageBitmap !== 'function'
      || typeof globalThis.Blob !== 'function'
    ) {
      throw waterRuntimeError(
        'WATER_TEXTURE_DECODE_UNAVAILABLE',
        `当前环境缺少 PNG 解码能力：${textureSpec.fileName}`,
      );
    }
    try {
      const blob = new globalThis.Blob(
        [loadedTexture.bytes],
        { type: 'image/png' },
      );
      const image = await globalThis.createImageBitmap(blob);
      if (
        Number(image?.width) !== Number(textureSpec.width ?? image?.width)
        || Number(image?.height) !== Number(textureSpec.height ?? image?.height)
      ) {
        image?.close?.();
        throw waterRuntimeError(
          'WATER_TEXTURE_DECODE_DIMENSIONS_MISMATCH',
          `水体纹理解码尺寸不匹配：${textureSpec.fileName}`,
        );
      }
      return image;
    } catch (error) {
      if (error?.code) throw error;
      throw waterRuntimeError(
        'WATER_TEXTURE_DECODE_FAILED',
        `水体纹理 PNG 解码失败：${textureSpec.fileName}`,
        { cause: error },
      );
    }
  }

  async function ensureWaterRuntimeEntryImages(
    state,
    entry,
    requestGeneration,
  ) {
    const images = entry.textureImages ?? new Map();
    entry.textureImages = images;
    for (const spec of entry.renderData?.textures ?? []) {
      if (images.has(spec.key)) continue;
      const loadedTexture = entry.textures.find(
        (texture) => texture.key === spec.key,
      );
      if (!loadedTexture) {
        throw waterRuntimeError(
          'WATER_TEXTURE_GPU_SOURCE_MISSING',
          `水体纹理载荷缺失：${spec.fileName}`,
        );
      }
      const image = await decodeWaterRuntimeTextureImage(
        { ...spec, width: loadedTexture.width, height: loadedTexture.height },
        loadedTexture,
      );
      if (
        state !== waterRuntimeState
        || generation !== requestGeneration
        || disposed
      ) {
        image?.close?.();
        return null;
      }
      images.set(spec.key, image);
    }
    return images;
  }

  async function uploadWaterRuntimeLoadedState(state, requestGeneration) {
    const uploadSession = state.uploadSession + 1;
    state.uploadSession = uploadSession;
    state.drawStats = emptyWaterRuntimeDrawStats();
    const uploadCandidates = state.entries.filter(
      (entry) => entry.loadStatus === 'ready',
    );
    for (const entry of uploadCandidates) {
      if (entry.gpu) releaseWaterRuntimeEntry(entry, { closeImages: false });
      entry.status = 'ready';
      entry.error = null;
      entry.gpuReady = false;
      entry.gpuShapeCount = 0;
      entry.textureUploadCount = 0;
      entry.drawCalls = 0;
    }
    await Promise.all(uploadCandidates.map(async (entry) => {
      try {
        const images = await ensureWaterRuntimeEntryImages(
          state,
          entry,
          requestGeneration,
        );
        if (!images) return;
        if (
          state !== waterRuntimeState
          || generation !== requestGeneration
          || disposed
          || contextLost
          || state.uploadSession !== uploadSession
        ) {
          return;
        }
        const gpu = createWaterRuntimeEntryGpu(gl, entry, images);
        if (
          state !== waterRuntimeState
          || generation !== requestGeneration
          || disposed
          || contextLost
          || state.uploadSession !== uploadSession
        ) {
          deleteWaterRuntimeEntryGpu(gl, gpu);
          return;
        }
        entry.gpu = gpu;
        entry.gpuReady = true;
        entry.gpuShapeCount = gpu.shapeCount;
        entry.textureUploadCount = gpu.textureCount;
        entry.status = 'ready';
        entry.error = null;
      } catch (error) {
        if (
          state !== waterRuntimeState
          || generation !== requestGeneration
          || disposed
        ) {
          return;
        }
        if (entry.gpu) releaseWaterRuntimeEntry(entry, { closeImages: false });
        closeWaterRuntimeEntryImages(entry);
        entry.status = 'error';
        entry.error = serializeWaterRuntimeError(error);
        entry.gpuReady = false;
        entry.gpuShapeCount = 0;
        entry.textureUploadCount = 0;
        entry.drawCalls = 0;
      }
    }));
    if (
      state !== waterRuntimeState
      || generation !== requestGeneration
      || disposed
      || state.uploadSession !== uploadSession
    ) {
      return false;
    }
    if (contextLost) {
      state.status = 'context-lost';
      publishWaterRuntimeDiagnostics({ force: true });
      return false;
    }
    state.status = computeWaterRuntimeStatus(state);
    publishWaterRuntimeDiagnostics({ force: true });
    return state.entries.some((entry) => entry.status === 'ready' && entry.gpuReady);
  }

  async function preloadWaterRuntime(worldInput, requestGeneration) {
    const state = waterRuntimeState;
    try {
      const loaded = await loadWaterRuntimeZoneAssets({
        world: worldInput,
        fetchImpl: waterRuntimeFetchImpl(),
        preserveZone299PartialGeometry: true,
      });
      if (
        state !== waterRuntimeState
        || generation !== requestGeneration
        || disposed
      ) {
        return false;
      }
      state.loaded = loaded;
      state.plan = loaded.plan ?? null;
      state.status = loaded.status;
      const residuals = new Set(loaded.residuals ?? []);
      if (
        loaded.plan?.eligibleEntries?.some((entry) => (
          !entry.preservedPartialGeometry
          && (
            String(entry.placementStatus ?? '').startsWith('partial')
            || entry.boundaryToleranceApplied === true
          )
        ))
      ) {
        residuals.add('modern-zone-clipping-deferred');
      }
      if ((loaded.plan?.blockedEntries?.length ?? 0) > 0) {
        residuals.add('placement-blocked-assets-deferred');
      }
      state.residuals = [...residuals];
      state.errors = [];
      state.entries = (loaded.entries ?? []).map((entry) => ({
        nifId: entry.nifId,
        family: entry.family,
        status: entry.status,
        loadStatus: entry.status,
        entry: entry.entry ?? null,
        sceneSha256: entry.sceneSha256 ?? null,
        nifSha256: entry.nifSha256 ?? null,
        sceneSize: entry.sceneSize ?? 0,
        nifSize: entry.nifSize ?? 0,
        renderData: entry.renderData ?? null,
        textures: entry.textures ?? [],
        residuals: entry.residuals ?? [],
        error: entry.error ?? null,
        gpu: null,
        gpuReady: false,
        gpuShapeCount: 0,
        textureUploadCount: 0,
        drawCalls: 0,
        textureImages: null,
      }));
      state.drawStats = emptyWaterRuntimeDrawStats();
      publishWaterRuntimeDiagnostics({ force: true });
      if (!state.entries.some((entry) => entry.loadStatus === 'ready')) {
        return false;
      }
      if (contextLost) {
        state.status = 'context-lost';
        publishWaterRuntimeDiagnostics({ force: true });
        return false;
      }
      return await uploadWaterRuntimeLoadedState(state, requestGeneration);
    } catch (error) {
      if (
        state !== waterRuntimeState
        || generation !== requestGeneration
        || disposed
      ) {
        return false;
      }
      try {
        state.plan = resolveWaterRuntimeZonePlan(worldInput, {
          preserveZone299PartialGeometry: true,
        });
      } catch {}
      state.status = 'error';
      state.errors = [serializeWaterRuntimeError(error)];
      state.drawStats = emptyWaterRuntimeDrawStats();
      publishWaterRuntimeDiagnostics({ force: true });
      return false;
    }
  }

  function drawWaterRuntimePass(viewProjection) {
    const state = waterRuntimeState;
    if (!state || state.entries.length === 0) return;
    state.drawStats = drawWaterRuntimeGpu(
      gl,
      resources,
      state.entries,
      viewProjection,
    );
    publishWaterRuntimeDiagnostics();
  }

  function scheduleModelDecodePump() {
    if (
      modelDecodeScheduled
      || modelDecodeActive
      || modelDecodeQueue.length === 0
    ) {
      return;
    }
    modelDecodeScheduled = true;
    const schedule = typeof setTimeout === 'function'
      ? setTimeout
      : (callback) => Promise.resolve().then(callback);
    schedule(pumpModelDecodeQueue, 0);
  }

  function pumpModelDecodeQueue() {
    modelDecodeScheduled = false;
    if (modelDecodeActive || modelDecodeQueue.length === 0) return;
    if (disposed) {
      const queued = modelDecodeQueue.splice(0);
      modelDecodeStats.queueLength = 0;
      for (const job of queued) {
        const error = new Error('3D 渲染器已释放');
        error.code = 'RENDERER_DISPOSED';
        job.reject(error);
      }
      return;
    }
    const job = modelDecodeQueue.shift();
    modelDecodeActive = true;
    modelDecodeStats.queueLength = modelDecodeQueue.length;
    modelDecodeStats.lastKind = job.kind;
    Promise.resolve()
      .then(() => {
        const startedAt = monotonicNow();
        try {
          return job.work();
        } finally {
          const durationMs = Math.max(0, monotonicNow() - startedAt);
          modelDecodeStats.runs += 1;
          modelDecodeStats.lastDurationMs = durationMs;
          modelDecodeStats.maxDurationMs = Math.max(
            modelDecodeStats.maxDurationMs,
            durationMs,
          );
          modelDecodeStats.totalDurationMs += durationMs;
        }
      })
      .then(job.resolve, (error) => {
        modelDecodeStats.failures += 1;
        job.reject(error);
      })
      .finally(() => {
        modelDecodeActive = false;
        if (modelDecodeQueue.length > 0) {
          scheduleModelDecodePump();
        }
      });
  }

  function runModelDecodeJob(kind, work) {
    return new Promise((resolve, reject) => {
      modelDecodeQueue.push({
        kind: String(kind ?? 'model'),
        work,
        resolve,
        reject,
      });
      modelDecodeStats.queueLength = modelDecodeQueue.length;
      modelDecodeStats.maxQueueLength = Math.max(
        modelDecodeStats.maxQueueLength,
        modelDecodeQueue.length,
      );
      scheduleModelDecodePump();
    });
  }

  async function fetchCharacterModelJson(modelId) {
    const url = characterModelUrl(modelId, characterModelBasePath);
    if (typeof fetchCharacterModel === 'function') {
      const result = await fetchCharacterModel(modelId, url);
      if (result && typeof result.json === 'function') {
        if (result.ok === false) {
          const error = new Error(`角色模型 ${modelId} 读取失败 (${result.status})`);
          error.code = 'CHARACTER_MODEL_FETCH_FAILED';
          error.status = result.status;
          throw error;
        }
        return result.json();
      }
      return result;
    }
    if (typeof globalThis.fetch !== 'function') {
      const error = new Error('当前环境无法读取角色模型');
      error.code = 'FETCH_UNAVAILABLE';
      throw error;
    }
    const response = await globalThis.fetch(url);
    if (!response.ok) {
      const error = new Error(`角色模型 ${modelId} 读取失败 (${response.status})`);
      error.code = response.status === 404
        ? 'CHARACTER_MODEL_NOT_FOUND'
        : 'CHARACTER_MODEL_FETCH_FAILED';
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async function fetchPortalModelJson(modelId) {
    const url = portalModelUrl(modelId, portalModelBasePath);
    if (typeof fetchPortalMesh === 'function') {
      const result = await fetchPortalMesh(modelId, url);
      if (result == null) {
        const error = new Error(`传送门模型 ${modelId} 未返回数据`);
        error.code = 'PORTAL_MODEL_EMPTY';
        throw error;
      }
      if (typeof result.json === 'function') {
        if (result.ok === false) {
          const error = new Error(
            `传送门模型 ${modelId} 读取失败 (${result.status})`,
          );
          error.code = result.status === 404
            ? 'PORTAL_MODEL_NOT_FOUND'
            : 'PORTAL_MODEL_FETCH_FAILED';
          error.status = result.status;
          throw error;
        }
        return result.json();
      }
      return result;
    }
    if (typeof globalThis.fetch !== 'function') {
      const error = new Error('当前环境无法读取传送门模型');
      error.code = 'FETCH_UNAVAILABLE';
      throw error;
    }
    const response = await globalThis.fetch(url);
    if (!response.ok) {
      const error = new Error(
        `传送门模型 ${modelId} 读取失败 (${response.status})`,
      );
      error.code = response.status === 404
        ? 'PORTAL_MODEL_NOT_FOUND'
        : 'PORTAL_MODEL_FETCH_FAILED';
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async function fetchVillagePropModelJson(assetId) {
    const url = villagePropMeshUrl(assetId, propModelBasePath);
    const fetchCallback = fetchVillagePropMesh ?? fetchPropMesh;
    if (typeof fetchCallback === 'function') {
      const result = await fetchCallback(assetId, url);
      if (result == null) {
        const error = new Error(`陈设模型 ${assetId} 未返回数据`);
        error.code = 'VILLAGE_PROP_MESH_EMPTY';
        throw error;
      }
      if (typeof result.json === 'function') {
        if (result.ok === false) {
          const error = new Error(
            `陈设模型 ${assetId} 读取失败 (${result.status})`,
          );
          error.code = result.status === 404
            ? 'VILLAGE_PROP_MESH_NOT_FOUND'
            : 'VILLAGE_PROP_MESH_FETCH_FAILED';
          error.status = result.status;
          throw error;
        }
        return result.json();
      }
      return result;
    }
    if (typeof globalThis.fetch !== 'function') {
      const error = new Error('当前环境无法读取陈设模型');
      error.code = 'FETCH_UNAVAILABLE';
      throw error;
    }
    const response = await globalThis.fetch(url);
    if (!response.ok) {
      const error = new Error(
        `陈设模型 ${assetId} 读取失败 (${response.status})`,
      );
      error.code = response.status === 404
        ? 'VILLAGE_PROP_MESH_NOT_FOUND'
        : 'VILLAGE_PROP_MESH_FETCH_FAILED';
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async function fetchEnvironmentModelJson(assetId) {
    const url = environmentModelUrl(assetId, environmentModelBasePath);
    if (typeof fetchEnvironmentMesh === 'function') {
      const result = await fetchEnvironmentMesh(assetId, url);
      if (result == null) {
        const error = new Error(`环境建筑模型 ${assetId} 未返回数据`);
        error.code = 'ENVIRONMENT_MESH_EMPTY';
        throw error;
      }
      if (typeof result.json === 'function') {
        if (result.ok === false) {
          const error = new Error(
            `环境建筑模型 ${assetId} 读取失败 (${result.status})`,
          );
          error.code = result.status === 404
            ? 'ENVIRONMENT_MESH_NOT_FOUND'
            : 'ENVIRONMENT_MESH_FETCH_FAILED';
          error.status = result.status;
          throw error;
        }
        return result.json();
      }
      return result;
    }
    if (typeof globalThis.fetch !== 'function') {
      const error = new Error('当前环境无法读取环境建筑模型');
      error.code = 'FETCH_UNAVAILABLE';
      throw error;
    }
    const response = await globalThis.fetch(url);
    if (!response.ok) {
      const error = new Error(
        `环境建筑模型 ${assetId} 读取失败 (${response.status})`,
      );
      error.code = response.status === 404
        ? 'ENVIRONMENT_MESH_NOT_FOUND'
        : 'ENVIRONMENT_MESH_FETCH_FAILED';
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  function interiorSceneRequestUrl(interiorScene, zoneId) {
    if (
      etcZoneModelBasePath === ETC_ZONE_MODEL_BASE_PATH
      && typeof interiorScene?.modelUrl === 'string'
      && interiorScene.modelUrl.startsWith('/')
    ) {
      return interiorScene.modelUrl;
    }
    return etcZoneSceneModelUrl(zoneId, etcZoneModelBasePath);
  }

  async function fetchInteriorSceneJson(interiorScene, zoneId, url) {
    if (typeof fetchEtcZoneScene === 'function') {
      const result = await fetchEtcZoneScene(zoneId, url, interiorScene);
      if (result == null) {
        const error = new Error(`室内场景 z${zoneId} 未返回数据`);
        error.code = 'ETC_ZONE_MODEL_EMPTY';
        throw error;
      }
      if (typeof result.json === 'function') {
        if (result.ok === false) {
          const error = new Error(
            `室内场景 z${zoneId} 读取失败 (${result.status})`,
          );
          error.code = result.status === 404
            ? 'ETC_ZONE_MODEL_NOT_FOUND'
            : 'ETC_ZONE_MODEL_FETCH_FAILED';
          error.status = result.status;
          throw error;
        }
        return result.json();
      }
      return result;
    }
    if (typeof globalThis.fetch !== 'function') {
      const error = new Error('当前环境无法读取室内场景模型');
      error.code = 'FETCH_UNAVAILABLE';
      throw error;
    }
    const response = await globalThis.fetch(url);
    if (!response.ok) {
      const error = new Error(
        `室内场景 z${zoneId} 读取失败 (${response.status})`,
      );
      error.code = response.status === 404
        ? 'ETC_ZONE_MODEL_NOT_FOUND'
        : 'ETC_ZONE_MODEL_FETCH_FAILED';
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async function fetchAppearanceMeshJson(attachment) {
    const url = attachment.meshUrl;
    if (typeof fetchAppearanceMesh === 'function') {
      const result = await fetchAppearanceMesh(
        attachment.modelId,
        url,
        attachment,
      );
      if (result == null) {
        const error = new Error(
          `装备外观 ${attachment.modelId} 未返回数据`,
        );
        error.code = 'APPEARANCE_MESH_EMPTY';
        throw error;
      }
      if (typeof result.json === 'function') {
        if (result.ok === false) {
          const error = new Error(
            `装备外观 ${attachment.modelId} 读取失败 (${result.status})`,
          );
          error.code = result.status === 404
            ? 'APPEARANCE_MESH_NOT_FOUND'
            : result.status === 422
              ? 'APPEARANCE_MESH_UNSUPPORTED'
              : 'APPEARANCE_MESH_FETCH_FAILED';
          error.status = result.status;
          throw error;
        }
        return result.json();
      }
      return result;
    }
    if (typeof globalThis.fetch !== 'function') {
      const error = new Error('当前环境无法读取装备外观');
      error.code = 'FETCH_UNAVAILABLE';
      throw error;
    }
    const response = await globalThis.fetch(url);
    if (!response.ok) {
      const error = new Error(
        `装备外观 ${attachment.modelId} 读取失败 (${response.status})`,
      );
      error.code = response.status === 404
        ? 'APPEARANCE_MESH_NOT_FOUND'
        : response.status === 422
          ? 'APPEARANCE_MESH_UNSUPPORTED'
          : 'APPEARANCE_MESH_FETCH_FAILED';
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  function resolveTextureRequestUrl(texture) {
    const fileName = texture.fileName;
    if (texture.kind === 'environment') {
      if (
        environmentTextureBasePath === ENVIRONMENT_TEXTURE_BASE_PATH
        && typeof texture.url === 'string'
        && ENVIRONMENT_TEXTURE_URL_PATTERN.test(texture.url)
      ) {
        return texture.url;
      }
      return environmentTextureUrl(fileName, environmentTextureBasePath);
    }
    if (texture.kind === 'portal') {
      return portalTextureUrl(fileName, portalTextureBasePath);
    }
    if (texture.kind === 'village-prop') {
      return villagePropTextureUrl(fileName, propTextureBasePath);
    }
    if (texture.kind === 'etc-zone') {
      if (
        etcZoneTextureBasePath === ETC_ZONE_TEXTURE_BASE_PATH
        && typeof texture.url === 'string'
        && texture.url.startsWith('/')
      ) {
        return texture.url;
      }
      return etcZoneSceneTextureUrl(fileName, etcZoneTextureBasePath);
    }
    if (texture.kind === 'appearance-nif-texture') {
      if (
        typeof texture.url === 'string'
        && /^\/api\/appearance-assets\/nif-textures\/\d{4}_\d{2}\.png$/i
          .test(texture.url)
      ) {
        return texture.url;
      }
      if (/^\d{4}_\d{2}\.png$/i.test(String(fileName))) {
        return `/api/appearance-assets/nif-textures/${
          String(fileName).toLowerCase()
        }`;
      }
    }
    if (texture.kind === 'appearance') {
      if (
        appearanceTextureBasePath === APPEARANCE_TEXTURE_BASE_PATH
        && typeof texture.url === 'string'
        && texture.url.startsWith('/')
      ) {
        return texture.url;
      }
      const appearanceId = Number(
        texture.id ?? String(fileName).replace(/\.png$/i, ''),
      );
      if (Number.isInteger(appearanceId)) {
        return appearanceTextureUrl(
          appearanceId,
          appearanceTextureBasePath,
        );
      }
    }
    if (texture.kind === 'face') {
      const faceId = Number(
        texture.textureId
          ?? texture.id
          ?? String(fileName).replace(/\.png$/i, ''),
      );
      if (
        characterFaceBasePath === CHARACTER_FACE_TEXTURE_BASE_PATH
        && typeof texture.url === 'string'
        && /^\/api\/character-assets\/faces\/\d{4}\.png$/.test(texture.url)
      ) {
        return texture.url;
      }
      if (Number.isInteger(faceId)) {
        return characterFaceTextureUrl(faceId, characterFaceBasePath);
      }
    }
    if (
      typeof texture.url === 'string'
      && texture.url.startsWith('/')
      && (
        characterTextureBasePath === CHARACTER_TEXTURE_BASE_PATH
        || texture.kind === 'base-map'
      )
    ) {
      return texture.url;
    }
    return characterTextureUrl(fileName, characterTextureBasePath);
  }

  async function fetchCharacterTextureImage(
    texture,
    requestedUrl = resolveTextureRequestUrl(texture),
  ) {
    const url = requestedUrl;
    const label = texture.kind === 'environment'
      ? '环境纹理'
      : texture.kind === 'portal'
        ? '传送门纹理'
        : texture.kind === 'village-prop'
          ? '陈设纹理'
          : texture.kind === 'etc-zone'
            ? '室内场景纹理'
            : texture.kind === 'appearance-nif-texture'
              ? '装备原生贴图'
            : texture.kind === 'base-map'
              ? '区域地图'
              : texture.kind === 'face'
                ? '脸部纹理'
                : '角色纹理';
    const errorPrefix = texture.kind === 'environment'
      ? 'ENVIRONMENT'
      : texture.kind === 'portal'
        ? 'PORTAL'
        : texture.kind === 'village-prop'
          ? 'VILLAGE_PROP'
          : texture.kind === 'etc-zone'
            ? 'ETC_ZONE'
            : texture.kind === 'appearance-nif-texture'
              ? 'APPEARANCE_NIF'
            : texture.kind === 'base-map'
              ? 'CLIENT_BASE_MAP'
              : texture.kind === 'face'
                ? 'CHARACTER_FACE'
                : 'CHARACTER';
    if (typeof createImageBitmap !== 'function') {
      if (typeof Image === 'undefined') {
        throw new Error('当前环境缺少图像解码能力');
      }
      const image = new Image();
      image.decoding = 'async';
      image.src = url;
      if (typeof image.decode === 'function') {
        await image.decode();
      } else {
        await new Promise((resolve, reject) => {
          image.addEventListener?.('load', resolve, { once: true });
          image.addEventListener?.('error', () => {
            reject(new Error(`${label} ${texture.fileName} 加载失败`));
          }, { once: true });
        });
      }
      return image;
    }
    const response = await globalThis.fetch(url);
    if (!response.ok) {
      const error = new Error(
        `${label} ${texture.fileName} 读取失败 (${response.status})`,
      );
      error.code = response.status === 404
        ? `${errorPrefix}_TEXTURE_NOT_FOUND`
        : `${errorPrefix}_TEXTURE_FETCH_FAILED`;
      error.status = response.status;
      throw error;
    }
    const blob = await response.blob();
    return createImageBitmap(blob);
  }

  function requestCharacterTextureImage(texture) {
    const url = resolveTextureRequestUrl(texture);
    const key = textureAssetCacheKey(texture, url);
    const existing = characterTextureImageCache.get(key);
    if (existing?.status === 'ready') {
      return Promise.resolve(existing);
    }
    if (existing?.status === 'loading') {
      return existing.promise;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return Promise.resolve(existing);
    }
    const record = {
      status: 'loading',
      cacheKey: key,
      kind: String(texture?.kind ?? 'character').toLowerCase(),
      fileName: String(texture.fileName).toLowerCase(),
      url,
      image: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = fetchCharacterTextureImage(texture, url)
      .then((image) => {
        record.status = 'ready';
        record.image = image;
        return record;
      })
      .catch((error) => {
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      });
    characterTextureImageCache.set(key, record);
    return record.promise;
  }

  function recordClientBaseMapError(code) {
    clientBaseMapState.errors[code] =
      (clientBaseMapState.errors[code] ?? 0) + 1;
  }

  function recordClientBaseMapBlocker(code, message, { layer = null } = {}) {
    const encoding = clientBaseMapState.textureEncoding === 'dds'
      ? 'dds'
      : 'png';
    clientBaseMapState.blockers.push({
      code,
      message: String(message ?? code),
      sourceZoneId: layer?.sourceZoneId ?? null,
      encoding,
      assetUrl: layer
        ? (encoding === 'dds' ? layer.ddsAssetUrl : layer.pngAssetUrl)
        : null,
    });
  }

  function clientBaseMapTextureCapability() {
    let s3tcSupported = false;
    try {
      s3tcSupported = Boolean(
        gl.getExtension('WEBGL_compressed_texture_s3tc'),
      );
    } catch {
      s3tcSupported = false;
    }
    const compressedTextureArraySupported =
      typeof gl.compressedTexImage3D === 'function';
    let maxArrayTextureLayers = null;
    let maxTextureSize = null;
    try {
      const value = Number(gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS));
      if (Number.isFinite(value)) maxArrayTextureLayers = value;
    } catch {}
    try {
      const value = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE));
      if (Number.isFinite(value)) maxTextureSize = value;
    } catch {}
    return {
      webgl2: true,
      extensionName: 'WEBGL_compressed_texture_s3tc',
      s3tcSupported,
      compressedTextureArraySupported,
      maxArrayTextureLayers,
      maxTextureSize,
    };
  }

  function releaseClientBaseMapTexture() {
    if (clientBaseMapState.texture) {
      gl.deleteTexture(clientBaseMapState.texture);
    }
    if (clientBaseMapState.mosaicTexture) {
      gl.deleteTexture(clientBaseMapState.mosaicTexture);
    }
    clientBaseMapState.texture = null;
    clientBaseMapState.mosaicTexture = null;
    clientBaseMapState.textureWidth = 0;
    clientBaseMapState.textureHeight = 0;
    clientBaseMapState.mosaicTextureWidth = 0;
    clientBaseMapState.mosaicTextureHeight = 0;
    clientBaseMapState.textureFormat = null;
    clientBaseMapState.mipMapCount = 0;
    clientBaseMapState.uploadedLayerCount = 0;
    clientBaseMapState.lastUploadError = null;
  }

  function requestClientBaseMapImage(layer) {
    const key = layer.pngAssetUrl ?? layer.assetUrl;
    const existing = clientBaseMapImageCache.get(key);
    if (existing?.status === 'ready') {
      return Promise.resolve(existing);
    }
    if (existing?.status === 'loading') {
      return existing.promise;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return Promise.resolve(existing);
    }
    const record = {
      status: 'loading',
      fileName: `base${layer.sourceZoneId}.png`,
      url: key,
      image: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = fetchCharacterTextureImage({
      kind: 'base-map',
      fileName: record.fileName,
      url: key,
    }).then((image) => {
      record.status = 'ready';
      record.image = image;
      return record;
    }).catch((error) => {
      record.status = 'error';
      record.error = error;
      record.failedAt = Date.now();
      return record;
    });
    clientBaseMapImageCache.set(key, record);
    return record.promise;
  }

  function requestClientBaseMapDds(layer) {
    const key = layer.ddsAssetUrl;
    const existing = clientBaseMapDdsCache.get(key);
    if (existing?.status === 'ready') {
      return Promise.resolve(existing);
    }
    if (existing?.status === 'loading') {
      return existing.promise;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return Promise.resolve(existing);
    }
    const record = {
      status: 'loading',
      fileName: `base${layer.sourceZoneId}.dds`,
      url: key,
      buffer: null,
      inspection: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = (async () => {
      try {
        if (typeof globalThis.fetch !== 'function') {
          const error = new Error('当前环境无法读取区域地图 DDS');
          error.code = 'CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED';
          throw error;
        }
        const response = await globalThis.fetch(key);
        if (!response.ok) {
          const error = new Error(
            `区域地图 ${record.fileName} 读取失败 (${response.status})`,
          );
          error.code = response.status === 404
            ? 'CLIENT_BASE_MAP_DDS_TEXTURE_NOT_FOUND'
            : 'CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED';
          error.status = response.status;
          throw error;
        }
        record.buffer = await response.arrayBuffer();
        let inspection;
        try {
          inspection = inspectClientDetailDds(record.buffer);
        } catch (inspectionError) {
          const error = inspectionError instanceof Error
            ? inspectionError
            : new Error(String(inspectionError));
          error.code = /格式不受支持/.test(error.message)
            ? 'CLIENT_BASE_MAP_DDS_FORMAT_UNSUPPORTED'
            : 'CLIENT_BASE_MAP_DDS_INVALID';
          throw error;
        }
        if (!['DXT1', 'DXT5'].includes(inspection.fourCC)) {
          const error = new Error(
            `区域地图 ${record.fileName} DDS 格式不受支持：${inspection.fourCC}`,
          );
          error.code = 'CLIENT_BASE_MAP_DDS_FORMAT_UNSUPPORTED';
          throw error;
        }
        record.inspection = {
          bytes: record.buffer.byteLength,
          width: inspection.width,
          height: inspection.height,
          mipMapCount: inspection.mipMapCount,
          fourCC: inspection.fourCC,
        };
        record.status = 'ready';
      } catch (caught) {
        const error = caught instanceof Error
          ? caught
          : new Error(String(caught));
        if (!error.code) {
          error.code = 'CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED';
        }
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
      }
      return record;
    })();
    clientBaseMapDdsCache.set(key, record);
    return record.promise;
  }

  function rebuildClientBaseMapDdsTexture(layers) {
    const state = clientBaseMapState;
    const s3tc = (() => {
      try {
        return gl.getExtension('WEBGL_compressed_texture_s3tc');
      } catch {
        return null;
      }
    })();
    if (!s3tc || typeof gl.compressedTexImage3D !== 'function') {
      state.textureCapability = {
        ...(state.textureCapability ?? {}),
        s3tcSupported: Boolean(s3tc),
        compressedTextureArraySupported:
          typeof gl.compressedTexImage3D === 'function',
      };
      recordClientBaseMapError('CLIENT_BASE_MAP_S3TC_UNSUPPORTED');
      recordClientBaseMapBlocker(
        'CLIENT_BASE_MAP_S3TC_UNSUPPORTED',
        'WebGL2 缺少 S3TC 或 compressedTexImage3D，DDS 底图不上传且不降级 PNG',
      );
      return false;
    }
    const records = layers.map((layer) => (
      clientBaseMapDdsCache.get(layer.ddsAssetUrl)
    ));
    state.failedLayerCount = records.filter((record) => (
      record?.status === 'error'
    )).length;
    const ready = records.filter((record) => (
      record?.status === 'ready'
      && record.buffer
      && record.inspection
    ));
    if (ready.length !== layers.length) {
      if (ready.length > 0) {
        recordClientBaseMapError('CLIENT_BASE_MAP_DDS_LAYER_SET_INCOMPLETE');
        recordClientBaseMapBlocker(
          'CLIENT_BASE_MAP_DDS_LAYER_SET_INCOMPLETE',
          `DDS 图层集不完整：${ready.length}/${layers.length}，拒绝部分上传`,
        );
      }
      return false;
    }
    let payload;
    try {
      payload = buildCompressedTextureArrayPayload(
        ready.map((record) => record.buffer),
      );
    } catch (error) {
      const code = /格式不受支持/.test(error?.message ?? '')
        ? 'CLIENT_BASE_MAP_DDS_FORMAT_UNSUPPORTED'
        : 'CLIENT_BASE_MAP_DDS_INVALID';
      recordClientBaseMapError(code);
      recordClientBaseMapBlocker(
        code,
        error?.message ?? String(error),
      );
      state.lastUploadError = error?.message ?? String(error);
      return false;
    }
    const internalFormat = payload.fourCC === 'DXT1'
      ? s3tc.COMPRESSED_RGBA_S3TC_DXT1_EXT
      : payload.fourCC === 'DXT5'
        ? s3tc.COMPRESSED_RGBA_S3TC_DXT5_EXT
        : null;
    if (!internalFormat) {
      const code = 'CLIENT_BASE_MAP_DDS_FORMAT_UNSUPPORTED';
      recordClientBaseMapError(code);
      recordClientBaseMapBlocker(
        code,
        `S3TC 不支持 DDS 格式：${payload.fourCC}`,
      );
      return false;
    }
    if (typeof gl.createTexture !== 'function') {
      recordClientBaseMapError('CLIENT_BASE_MAP_TEXTURE_ARRAY_UNSUPPORTED');
      recordClientBaseMapBlocker(
        'CLIENT_BASE_MAP_TEXTURE_ARRAY_UNSUPPORTED',
        'WebGL2 无法创建纹理数组',
      );
      return false;
    }
    const texture = gl.createTexture();
    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (typeof gl.getError === 'function') {
        for (let attempt = 0; attempt < 8; attempt += 1) {
          if (gl.getError() === gl.NO_ERROR) break;
        }
      }
      for (const level of payload.levels) {
        gl.compressedTexImage3D(
          gl.TEXTURE_2D_ARRAY,
          level.level,
          internalFormat,
          level.width,
          level.height,
          payload.layerCount,
          0,
          level.data,
        );
      }
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_WRAP_S,
        gl.CLAMP_TO_EDGE,
      );
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_WRAP_T,
        gl.CLAMP_TO_EDGE,
      );
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_MAG_FILTER,
        gl.LINEAR,
      );
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      if (gl.TEXTURE_MAX_LEVEL !== undefined) {
        gl.texParameteri(
          gl.TEXTURE_2D_ARRAY,
          gl.TEXTURE_MAX_LEVEL,
          payload.mipMapCount - 1,
        );
      }
      const uploadGlError = typeof gl.getError === 'function'
        ? gl.getError()
        : gl.NO_ERROR;
      if (uploadGlError !== gl.NO_ERROR) {
        throw new Error(
          `compressedTexImage3D 失败：0x${Number(uploadGlError).toString(16)}`,
        );
      }
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
      state.texture = texture;
      state.textureWidth = payload.width;
      state.textureHeight = payload.height;
      state.textureEncoding = 'dds';
      state.textureFormat = payload.fourCC;
      state.mipMapCount = payload.mipMapCount;
      state.uploadedLayerCount = payload.layerCount;
      state.failedLayerCount = 0;
      state.lastUploadError = null;
      return true;
    } catch (error) {
      gl.bindTexture?.(gl.TEXTURE_2D_ARRAY, null);
      gl.deleteTexture?.(texture);
      recordClientBaseMapError(
        'CLIENT_BASE_MAP_DDS_TEXTURE_UPLOAD_FAILED',
      );
      recordClientBaseMapBlocker(
        'CLIENT_BASE_MAP_DDS_TEXTURE_UPLOAD_FAILED',
        error?.message ?? String(error),
      );
      state.lastUploadError = error?.message ?? String(error);
      return false;
    }
  }

  function failClosedZone299MosaicTexture(code, message) {
    const state = clientBaseMapState;
    state.mosaicValid = false;
    state.mosaicFailClosed = true;
    state.mosaicError = { code, message };
    recordClientBaseMapError(code);
    recordClientBaseMapBlocker(code, message);
  }

  function rebuildClientBaseMapMosaicTexture() {
    const state = clientBaseMapState;
    if (!state.mosaic) return true;
    state.mosaicFailClosed = false;
    state.mosaicError = null;
    if (state.uploadedLayerCount !== state.layers.length) {
      failClosedZone299MosaicTexture(
        'ZONE299_MOSAIC_REQUIRED_LAYERS_INCOMPLETE',
        `Zone 299 拼图已上传底图层不完整：`
          + `${state.uploadedLayerCount}/${state.layers.length}`,
      );
      return false;
    }
    let mapping;
    try {
      mapping = buildClientBaseMapZone299MosaicTextureData(state.mosaic);
    } catch (error) {
      failClosedZone299MosaicTexture(
        error?.code ?? 'ZONE299_MOSAIC_RUNTIME_INVALID',
        String(error?.message ?? error ?? 'unknown'),
      );
      return false;
    }
    if (
      typeof gl.createTexture !== 'function'
      || typeof gl.texImage2D !== 'function'
    ) {
      failClosedZone299MosaicTexture(
        'ZONE299_MOSAIC_MAPPING_TEXTURE_UNSUPPORTED',
        'WebGL2 无法创建 Zone 299 运行时拼图映射纹理',
      );
      return false;
    }
    const texture = gl.createTexture();
    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8UI,
        mapping.width,
        mapping.height,
        0,
        gl.RGBA_INTEGER,
        gl.UNSIGNED_BYTE,
        mapping.data,
      );
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_WRAP_S,
        gl.CLAMP_TO_EDGE,
      );
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_WRAP_T,
        gl.CLAMP_TO_EDGE,
      );
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MAG_FILTER,
        gl.NEAREST,
      );
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.NEAREST,
      );
      gl.bindTexture(gl.TEXTURE_2D, null);
      state.mosaicTexture = texture;
      state.mosaicTextureWidth = mapping.width;
      state.mosaicTextureHeight = mapping.height;
      state.mosaicValid = true;
      return true;
    } catch (error) {
      gl.bindTexture?.(gl.TEXTURE_2D, null);
      gl.deleteTexture?.(texture);
      failClosedZone299MosaicTexture(
        'ZONE299_MOSAIC_MAPPING_TEXTURE_UPLOAD_FAILED',
        error?.message ?? String(error),
      );
      return false;
    }
  }

  function rebuildClientBaseMapTexture() {
    releaseClientBaseMapTexture();
    const layers = clientBaseMapState.layers;
    if (layers.length === 0) return false;
    if (clientBaseMapState.textureEncoding === 'dds') {
      const uploaded = rebuildClientBaseMapDdsTexture(layers);
      if (!uploaded && clientBaseMapState.mosaic) {
        failClosedZone299MosaicTexture(
          'ZONE299_MOSAIC_BASE_TEXTURE_UNAVAILABLE',
          'Zone 299 拼图所需 DDS 底图纹理数组上传失败',
        );
      }
      return uploaded && rebuildClientBaseMapMosaicTexture();
    }
    const records = layers.map((layer) => (
      clientBaseMapImageCache.get(layer.pngAssetUrl ?? layer.assetUrl)
    ));
    const ready = records.filter((record) => (
      record?.status === 'ready' && record.image
    ));
    clientBaseMapState.failedLayerCount = records.filter((record) => (
      record?.status === 'error'
    )).length;
    if (ready.length === 0) {
      if (clientBaseMapState.mosaic) {
        failClosedZone299MosaicTexture(
          'ZONE299_MOSAIC_BASE_TEXTURE_UNAVAILABLE',
          'Zone 299 拼图所需 PNG 底图层均不可用',
        );
      }
      return false;
    }
    if (
      clientBaseMapState.mosaic
      && ready.length !== layers.length
    ) {
      failClosedZone299MosaicTexture(
        'ZONE299_MOSAIC_REQUIRED_LAYERS_INCOMPLETE',
        `Zone 299 拼图所需底图层不完整：`
          + `${ready.length}/${layers.length}，拒绝部分上传`,
      );
      return false;
    }
    const firstImage = ready[0].image;
    const width = Number(firstImage.width ?? firstImage.naturalWidth ?? 0);
    const height = Number(firstImage.height ?? firstImage.naturalHeight ?? 0);
    if (
      !Number.isInteger(width)
      || !Number.isInteger(height)
      || width < 1
      || height < 1
    ) {
      recordClientBaseMapError('CLIENT_BASE_MAP_INVALID_IMAGE_SIZE');
      if (clientBaseMapState.mosaic) {
        failClosedZone299MosaicTexture(
          'ZONE299_MOSAIC_BASE_TEXTURE_INVALID',
          'Zone 299 拼图底图尺寸无效',
        );
      }
      return false;
    }
    if (
      ready.some((record) => (
        Number(record.image.width ?? record.image.naturalWidth ?? 0) !== width
        || Number(record.image.height ?? record.image.naturalHeight ?? 0) !== height
      ))
    ) {
      recordClientBaseMapError('CLIENT_BASE_MAP_SIZE_MISMATCH');
      if (clientBaseMapState.mosaic) {
        failClosedZone299MosaicTexture(
          'ZONE299_MOSAIC_BASE_TEXTURE_INVALID',
          'Zone 299 拼图源区底图尺寸不一致',
        );
      }
      return false;
    }
    if (typeof gl.createTexture !== 'function' || typeof gl.texImage3D !== 'function') {
      recordClientBaseMapError('CLIENT_BASE_MAP_TEXTURE_ARRAY_UNSUPPORTED');
      if (clientBaseMapState.mosaic) {
        failClosedZone299MosaicTexture(
          'ZONE299_MOSAIC_BASE_TEXTURE_UNSUPPORTED',
          'WebGL2 无法创建 Zone 299 拼图底图纹理数组',
        );
      }
      return false;
    }
    const texture = gl.createTexture();
    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage3D(
        gl.TEXTURE_2D_ARRAY,
        0,
        gl.RGBA8,
        width,
        height,
        layers.length,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      let uploadedLayerCount = 0;
      for (let layerIndex = 0; layerIndex < layers.length; layerIndex += 1) {
        const record = records[layerIndex];
        if (record?.status !== 'ready' || !record.image) continue;
        gl.texSubImage3D(
          gl.TEXTURE_2D_ARRAY,
          0,
          0,
          0,
          layerIndex,
          width,
          height,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          record.image,
        );
        uploadedLayerCount += 1;
      }
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_WRAP_S,
        gl.CLAMP_TO_EDGE,
      );
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_WRAP_T,
        gl.CLAMP_TO_EDGE,
      );
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_MAG_FILTER,
        gl.LINEAR,
      );
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
      if (uploadedLayerCount === 0) {
        gl.deleteTexture(texture);
        if (clientBaseMapState.mosaic) {
          failClosedZone299MosaicTexture(
            'ZONE299_MOSAIC_REQUIRED_LAYERS_INCOMPLETE',
            'Zone 299 拼图底图服务层上传数为 0',
          );
        }
        return false;
      }
      clientBaseMapState.texture = texture;
      clientBaseMapState.textureWidth = width;
      clientBaseMapState.textureHeight = height;
      clientBaseMapState.textureEncoding = 'png';
      clientBaseMapState.textureFormat = 'RGBA8';
      clientBaseMapState.mipMapCount =
        Math.floor(Math.log2(Math.max(width, height))) + 1;
      clientBaseMapState.uploadedLayerCount = uploadedLayerCount;
      clientBaseMapState.lastUploadError = null;
      return rebuildClientBaseMapMosaicTexture();
    } catch (error) {
      gl.bindTexture?.(gl.TEXTURE_2D_ARRAY, null);
      gl.deleteTexture?.(texture);
      recordClientBaseMapError('CLIENT_BASE_MAP_TEXTURE_UPLOAD_FAILED');
      clientBaseMapState.lastUploadError = error?.message ?? String(error);
      if (clientBaseMapState.mosaic) {
        failClosedZone299MosaicTexture(
          'ZONE299_MOSAIC_BASE_TEXTURE_UPLOAD_FAILED',
          error?.message ?? String(error),
        );
      }
      return false;
    }
  }

  function prepareClientBaseMapState(worldInput) {
    releaseClientBaseMapTexture();
    clientBaseMapState = emptyClientBaseMapState();
    clientBaseMapState.worldId = worldInput?.id === undefined
      ? null
      : String(worldInput.id);
    clientBaseMapState.runtimeSelection =
      resolveClientBaseMapRuntimeSelection(worldInput);
    clientBaseMapState.historicalLayerSelectionPolicy =
      worldInput?.clientMap?.baseMapRuntime?.layerSelectionPolicy
      ?? 'weighted-neighbor-blend';
    clientBaseMapState.mosaic =
      worldInput?.clientMap?.baseMapRuntime?.mosaic ?? null;
    clientBaseMapState.layerSelectionPolicy =
      resolveClientBaseMapEffectiveLayerSelectionPolicy(worldInput);
    clientBaseMapState.layers =
      resolveClientBaseMapEffectiveLayers(worldInput);
    const zone299 = isZone299ClientBaseMapWorld(worldInput);
    if (zone299) {
      try {
        if (!clientBaseMapState.mosaic) {
          throw zone299MosaicRuntimeError(
            'ZONE299_MOSAIC_RUNTIME_MISSING',
            'Zone 299 缺少 E202 960 格运行时拼图，拒绝回退旧整区拼接',
          );
        }
        validateClientBaseMapZone299Mosaic(
          clientBaseMapState.mosaic,
          clientBaseMapState.layers,
        );
        clientBaseMapState.mosaicValid = true;
      } catch (error) {
        clientBaseMapState.layers = [];
        clientBaseMapState.mosaicValid = false;
        clientBaseMapState.mosaicFailClosed = true;
        clientBaseMapState.mosaicError = {
          code: error?.code ?? 'ZONE299_MOSAIC_RUNTIME_INVALID',
          message: String(error?.message ?? error ?? 'unknown'),
        };
        clientBaseMapState.layerSelectionPolicy =
          'e202-chunk-mosaic-fail-closed';
        recordClientBaseMapError(clientBaseMapState.mosaicError.code);
        recordClientBaseMapBlocker(
          clientBaseMapState.mosaicError.code,
          clientBaseMapState.mosaicError.message,
        );
      }
    }
    clientBaseMapState.textureCapability = clientBaseMapTextureCapability();
    clientBaseMapState.texturePolicy = resolveClientBaseMapTexturePolicy({
      textureCompressionEnabled: CLIENT_BASE_MAP_TEXTURE_COMPRESSION_ENABLED,
      s3tcSupported: clientBaseMapState.textureCapability.s3tcSupported,
      compressedTextureArraySupported:
        clientBaseMapState.textureCapability.compressedTextureArraySupported,
      useResource: true,
    });
    clientBaseMapState.textureEncoding =
      clientBaseMapState.texturePolicy.selectedEncoding;
    for (const layer of clientBaseMapState.layers) {
      layer.encoding = clientBaseMapState.textureEncoding;
      layer.requestedAssetUrl = clientBaseMapState.textureEncoding === 'dds'
        ? layer.ddsAssetUrl
        : layer.pngAssetUrl;
    }
    clientBaseMapState.rects = clientBaseMapState.layers.map(
      (layer) => layer.rect,
    );
    clientBaseMapState.rectData = buildClientBaseMapRectData(
      clientBaseMapState.layers,
    );
  }

  async function preloadClientBaseMap({ awaitLoads = false } = {}) {
    const state = clientBaseMapState;
    if (state.layers.length === 0) {
      return awaitLoads ? Promise.resolve(false) : null;
    }
    const loadPromise = Promise.all(
      state.layers.map(async (layer) => {
        const encoding = state.textureEncoding === 'dds' ? 'dds' : 'png';
        const requestedAssetUrl = encoding === 'dds'
          ? layer.ddsAssetUrl
          : layer.pngAssetUrl;
        const requestEntry = {
          layerIndex: layer.layerIndex,
          sourceZoneId: layer.sourceZoneId,
          encoding,
          assetUrl: requestedAssetUrl,
          status: 'pending',
          errorCode: null,
        };
        state.requestLog.push(requestEntry);
        const record = encoding === 'dds'
          ? await requestClientBaseMapDds(layer)
          : await requestClientBaseMapImage(layer);
        if (state !== clientBaseMapState) return;
        if (record.status === 'error') {
          const code = record.error?.code ?? (
            encoding === 'dds'
              ? 'CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED'
              : 'CLIENT_BASE_MAP_IMAGE_ERROR'
          );
          requestEntry.status = 'error';
          requestEntry.errorCode = code;
          recordClientBaseMapError(code);
          state.failedLayerCount += 1;
          recordClientBaseMapBlocker(
            code,
            record.error?.message ?? `${requestedAssetUrl} 读取失败`,
            { layer },
          );
        } else if (record.status === 'ready') {
          layer.loaded = true;
          requestEntry.status = 'ready';
        }
      }),
    ).then(() => {
      if (state !== clientBaseMapState || disposed || contextLost) return false;
      return rebuildClientBaseMapTexture();
    });
    state.pendingPromises = [loadPromise];
    return awaitLoads ? loadPromise : null;
  }

  function clientBaseMapAssetState() {
    const encoding = clientBaseMapState.textureEncoding === 'dds'
      ? 'dds'
      : 'png';
    const cache = encoding === 'dds'
      ? clientBaseMapDdsCache
      : clientBaseMapImageCache;
    const layers = clientBaseMapState.layers.map((layer) => {
      const requestedAssetUrl = encoding === 'dds'
        ? layer.ddsAssetUrl
        : layer.pngAssetUrl;
      const record = cache.get(requestedAssetUrl);
      const inspection = encoding === 'dds'
        ? record?.inspection ?? null
        : null;
      const imageWidth = encoding === 'png'
        ? Number(record?.image?.width ?? record?.image?.naturalWidth ?? 0)
        : 0;
      const imageHeight = encoding === 'png'
        ? Number(record?.image?.height ?? record?.image?.naturalHeight ?? 0)
        : 0;
      return {
        layerIndex: layer.layerIndex,
        sourceZoneId: layer.sourceZoneId,
        assetUrl: layer.assetUrl,
        pngAssetUrl: layer.pngAssetUrl,
        ddsAssetUrl: layer.ddsAssetUrl,
        requestedAssetUrl,
        encoding,
        status: record?.status ?? 'idle',
        loaded: record?.status === 'ready',
        mappingBasis: layer.mappingBasis,
        rect: { ...layer.rect },
        bytes: encoding === 'dds'
          ? record?.buffer?.byteLength ?? null
          : null,
        width: encoding === 'dds'
          ? inspection?.width ?? null
          : imageWidth || null,
        height: encoding === 'dds'
          ? inspection?.height ?? null
          : imageHeight || null,
        mipMapCount: inspection?.mipMapCount ?? null,
        fourCC: inspection?.fourCC ?? null,
        error: record?.error
          ? {
            code: record.error.code ?? (
              encoding === 'dds'
                ? 'CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED'
                : 'CLIENT_BASE_MAP_IMAGE_ERROR'
            ),
            message: record.error.message,
          }
          : null,
      };
    });
    const errors = { ...clientBaseMapState.errors };
    const texturePolicy = clientBaseMapState.texturePolicy
      ? {
          ...clientBaseMapState.texturePolicy,
          reasons: [...(clientBaseMapState.texturePolicy.reasons ?? [])],
        }
      : null;
    return {
      worldId: clientBaseMapState.worldId,
      layerCount: layers.length,
      layerSelectionPolicy: clientBaseMapState.layerSelectionPolicy,
      historicalLayerSelectionPolicy:
        clientBaseMapState.historicalLayerSelectionPolicy,
      runtimeSelection: {
        ...clientBaseMapState.runtimeSelection,
        identity: clientBaseMapState.runtimeSelection.identity
          ? { ...clientBaseMapState.runtimeSelection.identity }
          : null,
      },
      texturePolicy,
      textureCapability: clientBaseMapState.textureCapability
        ? { ...clientBaseMapState.textureCapability }
        : null,
      textureEncoding: encoding,
      textureFormat: clientBaseMapState.textureFormat,
      mipMapCount: clientBaseMapState.mipMapCount,
      selectedAssetUrls: layers.map((layer) => layer.requestedAssetUrl),
      uploadedLayerCount: clientBaseMapState.uploadedLayerCount,
      failedLayerCount: clientBaseMapState.failedLayerCount,
      textureReady: Boolean(clientBaseMapState.texture),
      textureWidth: clientBaseMapState.textureWidth,
      textureHeight: clientBaseMapState.textureHeight,
      failureFallbackAttempted: clientBaseMapState.failureFallbackAttempted,
      errorCount: Object.values(errors).reduce(
        (sum, count) => sum + Number(count || 0),
        0,
      ),
      errors,
      blockers: clientBaseMapState.blockers.map((blocker) => ({
        ...blocker,
      })),
      requestLog: clientBaseMapState.requestLog.map((entry) => ({
        ...entry,
      })),
      lastUploadError: clientBaseMapState.lastUploadError,
      mosaic: (
        clientBaseMapState.mosaic
        || clientBaseMapState.mosaicFailClosed
      )
        ? {
            schema: clientBaseMapState.mosaic?.schema ?? null,
            status: clientBaseMapState.mosaic?.status ?? null,
            layerSelectionPolicy:
              clientBaseMapState.mosaic?.layerSelectionPolicy ?? null,
            mappingBasis:
              clientBaseMapState.mosaic?.mappingBasis ?? null,
            sourceZoneIds: [
              ...(clientBaseMapState.mosaic?.sourceZoneIds ?? []),
            ],
            layerCount: clientBaseMapState.mosaic?.layers?.length ?? 0,
            cellCount: clientBaseMapState.mosaic?.cells?.length ?? 0,
            patchCount: clientBaseMapState.mosaic?.patches?.length ?? 0,
            renderableCells:
              clientBaseMapState.mosaic?.summary?.renderableCells ?? 0,
            terrainFallbackCells:
              clientBaseMapState.mosaic?.summary?.terrainFallbackCells ?? 0,
            textureReady: Boolean(clientBaseMapState.mosaicTexture),
            textureWidth: clientBaseMapState.mosaicTextureWidth,
            textureHeight: clientBaseMapState.mosaicTextureHeight,
            valid: clientBaseMapState.mosaicValid,
            failClosed: clientBaseMapState.mosaicFailClosed,
            error: clientBaseMapState.mosaicError
              ? { ...clientBaseMapState.mosaicError }
              : null,
            occupancyClaim: false,
            slotResidencyClaimed: false,
            drawGateClaimed: false,
            pixelParityClaimed: false,
          }
        : null,
      layers,
    };
  }

  function requestClientDetailDds(asset) {
    const key = asset.url;
    const existing = clientDetailDdsCache.get(key);
    if (existing?.status === 'ready') {
      return Promise.resolve(existing);
    }
    if (existing?.status === 'loading') {
      return existing.promise;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return Promise.resolve(existing);
    }
    const record = {
      status: 'loading',
      url: key,
      buffer: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    if (typeof globalThis.fetch !== 'function') {
      const error = new Error('当前环境无法读取地表细节纹理');
      error.code = 'FETCH_UNAVAILABLE';
      record.status = 'error';
      record.error = error;
      record.failedAt = Date.now();
      clientDetailDdsCache.set(key, record);
      return Promise.resolve(record);
    }
    record.promise = globalThis.fetch(key)
      .then(async (response) => {
        if (!response.ok) {
          const error = new Error(
            `地表细节纹理 ${key} 读取失败 (${response.status})`,
          );
          error.code = response.status === 404
            ? 'CLIENT_DETAIL_ASSET_NOT_FOUND'
            : 'CLIENT_DETAIL_ASSET_FETCH_FAILED';
          error.status = response.status;
          throw error;
        }
        record.buffer = await response.arrayBuffer();
        record.status = 'ready';
        return record;
      })
      .catch((error) => {
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      });
    clientDetailDdsCache.set(key, record);
    return record.promise;
  }

  function releaseClientDetailTextures() {
    const textures = [
      clientDetailState.detailTexture,
      clientDetailState.decalTexture,
      clientDetailState.lightingTexture,
      clientDetailState.dataTextureObjects?.info0,
      clientDetailState.dataTextureObjects?.info3,
      clientDetailState.dataTextureObjects?.masks,
    ];
    for (const texture of textures) {
      if (texture) gl.deleteTexture(texture);
    }
    clientDetailState.detailTexture = null;
    clientDetailState.decalTexture = null;
    clientDetailState.lightingTexture = null;
    clientDetailState.dataTextureObjects = null;
    clientDetailState.uploadedDetailLayerCount = 0;
    clientDetailState.uploadedDecalLayerCount = 0;
    clientDetailState.uploadedLightingLayerCount = 0;
  }

  function createClientDetailIntegerTexture({
    width,
    height,
    layerCount,
    internalFormat,
    format,
    type,
    data,
  }) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(
      gl.TEXTURE_2D_ARRAY,
      0,
      internalFormat,
      width,
      height,
      layerCount,
      0,
      format,
      type,
      data,
    );
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
    return texture;
  }

  function uploadClientDetailDataTextures(data) {
    if (
      !data
      || data.layerCount < 1
      || typeof gl.texImage3D !== 'function'
    ) {
      return null;
    }
    let info0 = null;
    let info3 = null;
    let masks = null;
    try {
      info0 = createClientDetailIntegerTexture({
        width: data.textureWidth,
        height: data.textureHeight,
        layerCount: data.layerCount,
        internalFormat: gl.RGBA16UI,
        format: gl.RGBA_INTEGER,
        type: gl.UNSIGNED_SHORT,
        data: data.info0,
      });
      info3 = createClientDetailIntegerTexture({
        width: data.textureWidth,
        height: data.textureHeight,
        layerCount: data.layerCount,
        internalFormat: gl.R16UI,
        format: gl.RED_INTEGER,
        type: gl.UNSIGNED_SHORT,
        data: data.info3,
      });
      masks = createClientDetailIntegerTexture({
        width: data.maskTextureWidth,
        height: data.maskTextureHeight,
        layerCount: data.layerCount,
        internalFormat: gl.RGBA8UI,
        format: gl.RGBA_INTEGER,
        type: gl.UNSIGNED_BYTE,
        data: data.masks,
      });
      return { info0, info3, masks };
    } catch (error) {
      for (const texture of [info0, info3, masks]) {
        if (texture) gl.deleteTexture(texture);
      }
      gl.bindTexture?.(gl.TEXTURE_2D_ARRAY, null);
      clientDetailState.errors.CLIENT_DETAIL_DATA_TEXTURE_UPLOAD_FAILED =
        (clientDetailState.errors.CLIENT_DETAIL_DATA_TEXTURE_UPLOAD_FAILED ?? 0) + 1;
      clientDetailState.lastUploadError = error?.message ?? String(error);
      return null;
    }
  }

  function uploadClientDetailCompressedTexture({
    assets,
    expectedFourCC,
    wrap,
    minFilter = gl.LINEAR_MIPMAP_LINEAR,
  }) {
    if (assets.length === 0) return null;
    const s3tc = gl.getExtension('WEBGL_compressed_texture_s3tc');
    if (
      !s3tc
      || typeof gl.compressedTexImage3D !== 'function'
    ) {
      clientDetailState.errors.CLIENT_DETAIL_S3TC_UNSUPPORTED =
        (clientDetailState.errors.CLIENT_DETAIL_S3TC_UNSUPPORTED ?? 0) + 1;
      return null;
    }
    const buffers = [];
    for (const asset of assets) {
      const record = clientDetailDdsCache.get(asset.url);
      if (record?.status !== 'ready' || !record.buffer) {
        return null;
      }
      buffers.push(record.buffer);
    }
    let payload;
    try {
      payload = buildCompressedTextureArrayPayload(buffers);
    } catch (error) {
      clientDetailState.errors.CLIENT_DETAIL_DDS_INVALID =
        (clientDetailState.errors.CLIENT_DETAIL_DDS_INVALID ?? 0) + 1;
      clientDetailState.lastUploadError = error?.message ?? String(error);
      return null;
    }
    if (payload.fourCC !== expectedFourCC) {
      clientDetailState.errors.CLIENT_DETAIL_DDS_FORMAT_MISMATCH =
        (clientDetailState.errors.CLIENT_DETAIL_DDS_FORMAT_MISMATCH ?? 0) + 1;
      return null;
    }
    const internalFormat = payload.fourCC === 'DXT1'
      ? s3tc.COMPRESSED_RGBA_S3TC_DXT1_EXT
      : s3tc.COMPRESSED_RGBA_S3TC_DXT5_EXT;
    const texture = gl.createTexture();
    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      for (const level of payload.levels) {
        gl.compressedTexImage3D(
          gl.TEXTURE_2D_ARRAY,
          level.level,
          internalFormat,
          level.width,
          level.height,
          payload.layerCount,
          0,
          level.data,
        );
      }
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_MIN_FILTER,
        minFilter,
      );
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_MAX_LEVEL,
        payload.mipMapCount - 1,
      );
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
      return texture;
    } catch (error) {
      gl.bindTexture?.(gl.TEXTURE_2D_ARRAY, null);
      gl.deleteTexture?.(texture);
      clientDetailState.errors.CLIENT_DETAIL_TEXTURE_UPLOAD_FAILED =
        (clientDetailState.errors.CLIENT_DETAIL_TEXTURE_UPLOAD_FAILED ?? 0) + 1;
      clientDetailState.lastUploadError = error?.message ?? String(error);
      return null;
    }
  }

  function rebuildClientDetailTextures() {
    const state = clientDetailState;
    releaseClientDetailTextures();
    state.lastRebuildStage = 'starting';
    if (
      state.layers.length === 0
      || !state.dataTextures
      || state.textureLayers.detailAssets.length === 0
    ) {
      return false;
    }
    const dataTextureObjects = uploadClientDetailDataTextures(
      state.dataTextures,
    );
    if (!dataTextureObjects) return false;
    state.lastRebuildStage = 'data-uploaded';
    const detailTexture = uploadClientDetailCompressedTexture({
      assets: state.textureLayers.detailAssets,
      expectedFourCC: 'DXT1',
      wrap: gl.REPEAT,
    });
    if (!detailTexture) {
      state.lastRebuildStage = 'detail-upload-failed';
      for (const texture of Object.values(dataTextureObjects)) {
        gl.deleteTexture(texture);
      }
      return false;
    }
    state.dataTextureObjects = dataTextureObjects;
    state.detailTexture = detailTexture;
    state.uploadedDetailLayerCount = state.textureLayers.detailAssets.length;
    state.lastRebuildStage = 'detail-uploaded';
    const decalTexture = uploadClientDetailCompressedTexture({
      assets: state.textureLayers.decalAssets,
      expectedFourCC: 'DXT5',
      wrap: gl.CLAMP_TO_EDGE,
    });
    state.decalTexture = decalTexture;
    state.uploadedDecalLayerCount = decalTexture
      ? state.textureLayers.decalAssets.length
      : 0;
    const lightingTexture = uploadClientDetailCompressedTexture({
      assets: state.textureLayers.lightingAssets,
      expectedFourCC: 'DXT1',
      wrap: gl.CLAMP_TO_EDGE,
      minFilter: gl.LINEAR,
    });
    state.lightingTexture = lightingTexture;
    state.uploadedLightingLayerCount = lightingTexture
      ? state.textureLayers.lightingAssets.length
      : 0;
    state.lastRebuildStage = 'complete';
    return true;
  }

  function prepareClientDetailState(worldInput) {
    releaseClientDetailTextures();
    clientDetailState = emptyClientDetailState();
    clientDetailState.worldId = worldInput?.id === undefined
      ? null
      : String(worldInput.id);
    clientDetailState.layers = resolveClientDetailRuntimeLayers(worldInput);
    clientDetailState.rectData = buildClientDetailRuntimeRectData(
      clientDetailState.layers,
    );
    clientDetailState.textureLayers = mapClientDetailTextureLayers(
      worldInput?.clientDetail?.detailTextureIds,
      worldInput?.clientDetail?.decalKeys,
      worldInput?.clientDetail?.lightingZoneIds,
    );
    if (
      clientDetailState.layers.length > 0
      && clientDetailState.textureLayers.detailAssets.length > 0
    ) {
      clientDetailState.dataTextures = buildClientDetailDataTextures(
        clientDetailState.layers,
        clientDetailState.textureLayers,
      );
    }
  }

  async function preloadClientDetail({ awaitLoads = false } = {}) {
    const state = clientDetailState;
    if (!state.dataTextures) {
      return awaitLoads ? Promise.resolve(false) : null;
    }
    const assets = [
      ...state.textureLayers.detailAssets,
      ...state.textureLayers.decalAssets,
      ...state.textureLayers.lightingAssets,
    ];
    const loadPromise = Promise.all(
      assets.map(async (asset) => {
        const record = await requestClientDetailDds(asset);
        if (state !== clientDetailState) return;
        if (record.status === 'error') {
          const code = record.error?.code ?? 'CLIENT_DETAIL_ASSET_ERROR';
          state.errors[code] = (state.errors[code] ?? 0) + 1;
          state.failedAssetCount += 1;
        }
      }),
    ).then(() => {
      if (state !== clientDetailState || disposed || contextLost) return false;
      state.preloadCompleted = true;
      state.lastRebuildResult = rebuildClientDetailTextures();
      return state.lastRebuildResult;
    });
    state.pendingPromises = [loadPromise];
    return awaitLoads ? loadPromise : null;
  }

  function clientDetailAssetState() {
    const state = clientDetailState;
    const detailAssets = state.textureLayers.detailAssets.map((asset) => {
      const record = clientDetailDdsCache.get(asset.url);
      return {
        id: asset.id,
        layerIndex: asset.layerIndex,
        url: asset.url,
        status: record?.status ?? 'idle',
        error: record?.error
          ? {
            code: record.error.code ?? 'CLIENT_DETAIL_ASSET_ERROR',
            message: record.error.message,
          }
          : null,
      };
    });
    const decalAssets = state.textureLayers.decalAssets.map((asset) => {
      const record = clientDetailDdsCache.get(asset.url);
      return {
        key: asset.key,
        layerIndex: asset.layerIndex,
        url: asset.url,
        status: record?.status ?? 'idle',
        error: record?.error
          ? {
            code: record.error.code ?? 'CLIENT_DETAIL_ASSET_ERROR',
            message: record.error.message,
          }
          : null,
      };
    });
    const lightingAssets = state.textureLayers.lightingAssets.map((asset) => {
      const record = clientDetailDdsCache.get(asset.url);
      return {
        zoneId: asset.zoneId,
        layerIndex: asset.layerIndex,
        url: asset.url,
        status: record?.status ?? 'idle',
        error: record?.error
          ? {
            code: record.error.code ?? 'CLIENT_DETAIL_ASSET_ERROR',
            message: record.error.message,
          }
          : null,
      };
    });
    const dataTextureReady = Boolean(
      state.dataTextureObjects?.info0
      && state.dataTextureObjects?.info3
      && state.dataTextureObjects?.masks,
    );
    const detailTextureReady = Boolean(state.detailTexture);
    const decalTextureReady = Boolean(state.decalTexture);
    const lightingTextureReady = Boolean(state.lightingTexture);
    const decalComplete = state.textureLayers.decalAssets.length === 0
      || decalTextureReady;
    return {
      worldId: state.worldId,
      status: detailTextureReady && dataTextureReady
        ? decalComplete
          ? 'runtime-ready'
          : 'detail-only'
        : state.layers.length > 0
          ? 'fallback'
          : 'unavailable',
      layerCount: state.layers.length,
      detailAssetCount: detailAssets.length,
      decalAssetCount: decalAssets.length,
      lightingAssetCount: lightingAssets.length,
      uploadedDetailLayerCount: state.uploadedDetailLayerCount,
      uploadedDecalLayerCount: state.uploadedDecalLayerCount,
      uploadedLightingLayerCount: state.uploadedLightingLayerCount,
      failedAssetCount: state.failedAssetCount,
      preloadCompleted: state.preloadCompleted,
      lastRebuildResult: state.lastRebuildResult,
      lastRebuildStage: state.lastRebuildStage,
      dataTextureReady,
      detailTextureReady,
      decalTextureReady,
      lightingTextureReady,
      renderReady: dataTextureReady && detailTextureReady,
      texturesReady: dataTextureReady && detailTextureReady && decalComplete,
      errors: { ...state.errors },
      layers: state.layers.map((layer) => ({
        layerIndex: layer.layerIndex,
        sourceZoneId: layer.sourceZoneId,
        rect: { ...layer.rect },
      })),
      detailAssets,
      decalAssets,
      lightingAssets,
    };
  }

  function textureRetryRecheckAt(record, now) {
    if (record?.status === 'loading') {
      return now + Math.min(1000, CHARACTER_ASSET_RETRY_MS);
    }
    if (record?.status === 'error') {
      return (Number(record.failedAt) || now) + CHARACTER_ASSET_RETRY_MS;
    }
    return Number.POSITIVE_INFINITY;
  }

  function requestActorFaceTexture(
    actor,
    kind = 'player',
    appearanceResolution = null,
  ) {
    const resolution = appearanceResolution
      ?? actorRenderCache.resolveAppearance(actor, kind);
    const state = resolution.state;
    const now = Date.now();
    const cached = state.faceRequest;
    if (
      cached
      && cached.version === resolution.version
      && cached.kind === resolution.kind
      && now < cached.recheckAt
    ) {
      return cached.result;
    }
    const faceTexture = resolution.faceTexture;
    let result = null;
    let recheckAt = Number.POSITIVE_INFINITY;
    if (faceTexture) {
      const url = resolveTextureRequestUrl(faceTexture);
      const key = textureAssetCacheKey(faceTexture, url);
      let record = characterTextureImageCache.get(key) ?? null;
      const needsRequest = !record
        || (
          record.status === 'error'
          && now - record.failedAt >= CHARACTER_ASSET_RETRY_MS
        );
      if (needsRequest) {
        requestCharacterTextureImage(faceTexture);
        record = characterTextureImageCache.get(key) ?? record;
      }
      recheckAt = textureRetryRecheckAt(record, now);
      result = { faceTexture, record };
    }
    state.faceRequest = {
      version: resolution.version,
      kind: resolution.kind,
      recheckAt,
      result,
    };
    return result;
  }

  function requestActorAppearanceTextures(
    actor,
    kind = 'player',
    appearanceResolution = null,
  ) {
    const resolution = appearanceResolution
      ?? actorRenderCache.resolveAppearance(actor, kind);
    const state = resolution.state;
    const now = Date.now();
    const cached = state.appearanceRequest;
    if (
      cached
      && cached.version === resolution.version
      && cached.kind === resolution.kind
      && now < cached.recheckAt
    ) {
      return cached.result;
    }
    const textures = resolution.textures;
    const appearanceLoads = [];
    let recheckAt = Number.POSITIVE_INFINITY;
    for (const texture of textures.values()) {
      const url = resolveTextureRequestUrl(texture);
      const key = textureAssetCacheKey(texture, url);
      let record = characterTextureImageCache.get(key) ?? null;
      const needsRequest = !record
        || (
          record.status === 'error'
          && now - record.failedAt >= CHARACTER_ASSET_RETRY_MS
        );
      if (needsRequest) {
        appearanceLoads.push(requestCharacterTextureImage(texture));
        record = characterTextureImageCache.get(key) ?? record;
      } else if (record.status === 'loading' && record.promise) {
        appearanceLoads.push(record.promise);
      }
      recheckAt = Math.min(recheckAt, textureRetryRecheckAt(record, now));
    }
    const faceRequest = requestActorFaceTexture(actor, kind, resolution);
    recheckAt = Math.min(
      recheckAt,
      textureRetryRecheckAt(faceRequest?.record ?? null, now),
    );
    const result = {
      textures,
      appearanceLoads,
      faceTexture: faceRequest?.faceTexture ?? null,
      record: faceRequest?.record ?? null,
    };
    state.appearanceRequest = {
      version: resolution.version,
      kind: resolution.kind,
      recheckAt,
      result,
    };
    return result;
  }

  function requestActorEquipmentAttachments(actor, pendingOnly = false) {
    const resolution = actorRenderCache.resolveActorEquipmentAttachments(actor);
    const state = resolution.state;
    const now = Date.now();
    const cached = state.equipmentRequest;
    if (
      cached
      && cached.version === resolution.version
      && now < cached.recheckAt
    ) {
      return pendingOnly ? cached.pendingResult : cached.result;
    }
    let recheckAt = Number.POSITIVE_INFINITY;
    const pendingResult = [];
    const result = resolution.attachments.map((attachment) => {
      const record = requestEquipmentMesh(attachment);
      recheckAt = Math.min(recheckAt, textureRetryRecheckAt(record, now));
      const promise = record.promise ?? Promise.resolve(record);
      if (record.status === 'loading') pendingResult.push(promise);
      return promise;
    });
    state.equipmentRequest = {
      version: resolution.version,
      recheckAt,
      result,
      pendingResult,
    };
    return pendingOnly ? pendingResult : result;
  }

  function textureGpuKey(batch, textureOverride = null) {
    const texture = textureOverride ?? batch.texture;
    const url = resolveTextureRequestUrl(texture);
    return [
      textureAssetCacheKey(texture, url),
      batch.wrapS,
      batch.wrapT,
      batch.filter.min,
      batch.filter.mag,
      batch.filter.mipmap ? 'mip' : 'nomip',
    ].join('|');
  }

  function ensureCharacterTextureGpu(
    batch,
    textureOverride = null,
    textureBindingState = null,
  ) {
    if (contextLost || disposed) return null;
    const textureDescriptor = textureOverride ?? batch.texture;
    if (textureDescriptor?.kind === 'material-color') {
      return resources.materialWhiteTexture;
    }
    let overrideCache = null;
    let overrideCacheKey = null;
    if (textureOverride) {
      const overrideKind = textureOverride.kind === 'face'
        ? 'face'
        : textureOverride.kind === 'appearance'
          ? 'appearance'
          : 'other';
      const key = overrideKind === 'appearance'
        ? textureOverride.appearanceId ?? textureOverride.id
          ?? textureOverride.url ?? textureOverride.fileName
        : overrideKind === 'face'
          ? textureOverride.textureId ?? textureOverride.id
            ?? textureOverride.url ?? textureOverride.fileName
          : textureOverride.url ?? textureOverride.fileName
            ?? textureOverride.id;
      if (key !== null && key !== undefined && key !== '') {
        if (!batch.overrideTextureCaches) {
          batch.overrideTextureCaches = {};
        }
        if (!batch.overrideTextureCaches[overrideKind]) {
          batch.overrideTextureCaches[overrideKind] = new Map();
        }
        overrideCache = batch.overrideTextureCaches[overrideKind];
        overrideCacheKey = key;
        if (overrideCache.has(overrideCacheKey)) {
          return overrideCache.get(overrideCacheKey);
        }
      }
    }
    const textureUrl = resolveTextureRequestUrl(textureDescriptor);
    const key = textureGpuKey(batch, textureOverride);
    const cached = characterTextureGpuCache.get(key);
    if (cached) return cached;
    const imageRecord = characterTextureImageCache.get(
      textureAssetCacheKey(textureDescriptor, textureUrl),
    );
    if (imageRecord?.status !== 'ready' || !imageRecord.image) {
      return null;
    }
    const createStartedAt = monotonicNow();
    const gpuTexture = createCharacterTextureGpu(gl, imageRecord.image, batch);
    const createDurationMs = Math.max(0, monotonicNow() - createStartedAt);
    gpuUploadStats.lazyTextures += 1;
    gpuUploadStats.lazyTextureMs += createDurationMs;
    gpuUploadStats.lazyTextureMaxMs = Math.max(
      gpuUploadStats.lazyTextureMaxMs,
      createDurationMs,
    );
    characterTextureGpuCache.set(key, gpuTexture);
    if (overrideCache) {
      overrideCache.set(overrideCacheKey, gpuTexture);
    }
    if (textureBindingState) {
      textureBindingState.boundTexture = null;
    }
    return gpuTexture;
  }

  function uploadCharacterModelGpu(record) {
    if (
      contextLost
      || disposed
      || (record?.status !== 'ready' && record?.status !== 'partial')
    ) {
      return null;
    }
    if (
      record.gpu
      && (record.gpuUploadComplete || record.gpuUploadAttempted)
    ) {
      return record.gpu;
    }
    if (!record.gpu) {
      record.gpu = createCharacterModelGpu(
        gl,
        record.renderData,
        record.animationPrepared,
      );
      record.gpuBaseTexturesReady = false;
    }
    const renderBatches = record.renderData?.batches ?? [];
    const gpuBatches = record.gpu?.batches ?? [];
    let allReady = true;
    for (let index = 0; index < renderBatches.length; index += 1) {
      const batch = renderBatches[index];
      const gpuBatch = gpuBatches[index] ?? null;
      if (!gpuBatch) {
        allReady = false;
        continue;
      }
      if (gpuBatch.baseTexture) continue;
      const texture = ensureCharacterTextureGpu(batch);
      if (texture) {
        gpuBatch.baseTexture = texture;
      } else {
        allReady = false;
      }
    }
    Object.assign(record, resolveModelGpuUploadState({
      gpuAvailable: Boolean(record.gpu),
      batchCount: gpuBatches.length,
      allBaseTexturesReady: allReady,
    }));
    record.gpuUploadError = null;
    return record.gpu;
  }

  function hasCompleteModelGpu(record) {
    return Boolean(
      isModelGpuReady(record)
      && record.gpuUploadComplete
      && record.gpuBaseTexturesReady,
    );
  }

  function queueCharacterModelGpuUpload(
    record,
    {
      kind = 'model',
      priority = 30,
      source = 'async',
    } = {},
  ) {
    if (
      contextLost
      || disposed
      || (record?.status !== 'ready' && record?.status !== 'partial')
      || hasCompleteModelGpu(record)
      || (record.gpuUploadAttempted && isModelGpuReady(record))
      || gpuUploadQueuedRecords.has(record)
    ) {
      return false;
    }
    gpuUploadQueuedRecords.add(record);
    gpuUploadQueue.push({
      record,
      kind: String(kind),
      priority: Number.isFinite(Number(priority)) ? Number(priority) : 30,
      source: String(source),
      enqueuedAt: monotonicNow(),
    });
    gpuUploadStats.queueLength = gpuUploadQueue.length;
    gpuUploadStats.maxQueueLength = Math.max(
      gpuUploadStats.maxQueueLength,
      gpuUploadQueue.length,
    );
    return true;
  }

  function pumpGpuUploadQueue() {
    gpuUploadStats.pumps += 1;
    const pumpStartedAt = monotonicNow();
    let uploads = 0;
    while (
      gpuUploadQueue.length > 0
      && uploads < GPU_UPLOAD_MAX_MODELS_PER_FRAME
    ) {
      let selectedIndex = 0;
      for (let index = 1; index < gpuUploadQueue.length; index += 1) {
        const candidate = gpuUploadQueue[index];
        const selected = gpuUploadQueue[selectedIndex];
        if (
          candidate.priority < selected.priority
          || (
            candidate.priority === selected.priority
            && candidate.enqueuedAt < selected.enqueuedAt
          )
        ) {
          selectedIndex = index;
        }
      }
      const [job] = gpuUploadQueue.splice(selectedIndex, 1);
      gpuUploadQueuedRecords.delete(job.record);
      gpuUploadStats.queueLength = gpuUploadQueue.length;
      if (
        contextLost
        || disposed
        || (job.record?.status !== 'ready' && job.record?.status !== 'partial')
        || hasCompleteModelGpu(job.record)
        || (job.record?.gpuUploadAttempted && isModelGpuReady(job.record))
      ) {
        gpuUploadStats.skipped += 1;
        continue;
      }
      const uploadStartedAt = monotonicNow();
      try {
        uploadCharacterModelGpu(job.record);
        gpuUploadStats.completed += 1;
        gpuUploadStats.lastKind = job.kind;
        gpuUploadStats.lastSource = job.source;
        gpuUploadStats.sources[job.source] = (
          gpuUploadStats.sources[job.source] ?? 0
        ) + 1;
      } catch (error) {
        gpuUploadStats.failed += 1;
        job.record.gpuUploadError = error;
      } finally {
        const uploadDurationMs = Math.max(
          0,
          monotonicNow() - uploadStartedAt,
        );
        gpuUploadStats.lastUploadMs = uploadDurationMs;
        gpuUploadStats.maxUploadMs = Math.max(
          gpuUploadStats.maxUploadMs,
          uploadDurationMs,
        );
        uploads += 1;
      }
    }
    if (gpuUploadQueue.length > 0) {
      gpuUploadStats.deferredByBudget += 1;
    }
    const pumpDurationMs = Math.max(0, monotonicNow() - pumpStartedAt);
    gpuUploadStats.lastPumpMs = pumpDurationMs;
    gpuUploadStats.maxPumpMs = Math.max(
      gpuUploadStats.maxPumpMs,
      pumpDurationMs,
    );
  }

  function requestEquipmentMesh(attachment) {
    const key = [
      attachment.modelId,
      attachment.textureId,
      attachment.meshUrl,
    ].join(':');
    const existing = equipmentMeshCache.get(key);
    if (existing?.status === 'ready') {
      queueCharacterModelGpuUpload(existing, {
        kind: 'equipment',
        priority: 10,
        source: 'async',
      });
      return existing;
    }
    if (existing?.status === 'loading') {
      return existing;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return existing;
    }
    const record = {
      status: 'loading',
      modelId: attachment.modelId,
      textureId: attachment.textureId,
      requestUrl: attachment.meshUrl,
      renderData: null,
      runtimeAnimationIndex: null,
      animationPrepared: null,
      gpu: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = (async () => {
      try {
        const rawPackage = await fetchAppearanceMeshJson(attachment);
        const { decoded, renderData } = await runModelDecodeJob(
          'equipment',
          () => {
            const decodedPackage = decodeCharacterModelPackage(rawPackage);
            const modelRenderData = buildCharacterModelRenderData(
              decodedPackage,
              { includeAllPrimitives: true },
            );
            if (modelRenderData.batches.length === 0) {
              const error = new Error(
                `装备外观 ${attachment.modelId} 没有可渲染三角形`,
              );
              error.code = 'EMPTY_EQUIPMENT_MESH';
              throw error;
            }
            return {
              decoded: decodedPackage,
              renderData: modelRenderData,
            };
          },
        );
        const textureRecords = await Promise.all(
          renderData.textures.map((texture) => (
            requestCharacterTextureImage(texture)
          )),
        );
        const failedTexture = textureRecords.find(
          (texture) => texture.status !== 'ready',
        );
        if (failedTexture) {
          const error = failedTexture.error
            ?? new Error(
              `装备纹理 ${failedTexture.fileName} 加载失败`,
            );
          error.code = error.code ?? 'EQUIPMENT_TEXTURE_UNAVAILABLE';
          throw error;
        }
        record.status = 'ready';
        record.renderData = renderData;
        record.runtimeAnimationIndex = createNifRuntimeAnimationIndex(
          renderData.runtimeAnimation,
        );
        record.summary = decoded.summary ?? null;
        queueCharacterModelGpuUpload(record, {
          kind: 'equipment',
          priority: 10,
          source: 'async',
        });
        return record;
      } catch (error) {
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      }
    })();
    equipmentMeshCache.set(key, record);
    return record;
  }

  function requestPortalModel(modelId) {
    const key = String(modelId ?? '').trim().toLowerCase();
    const existing = portalModelCache.get(key);
    if (existing?.status === 'blocked') {
      return existing;
    }
    if (existing?.status === 'ready') {
      queueCharacterModelGpuUpload(existing, {
        kind: 'portal',
        priority: 20,
        source: 'async',
      });
      return existing;
    }
    if (existing?.status === 'loading') {
      return existing;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return existing;
    }
    const requestUrl = portalModelUrl(key, portalModelBasePath);
    const record = {
      status: 'loading',
      modelId: key,
      requestUrl,
      renderData: null,
      animationPrepared: null,
      summary: null,
      source: null,
      selectionPolicy: null,
      animationStatus: isRfW064Portal1ModelId(key)
        ? 'metadata-only-runtime-blocked'
        : 'static-only',
      metadataOnly: false,
      runtimeStatus: null,
      blockedReason: null,
      gpu: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = (async () => {
      try {
        const rawPackage = await fetchPortalModelJson(key);
        if (isRfW064Portal1ModelId(key)) {
          try {
            assertPortal1MetadataOnlyPackage(rawPackage);
          } catch (error) {
            const forgedError = new Error(
              'portal_1 仅允许 metadata-only 证据包，拒绝伪造的可渲染模型',
            );
            forgedError.code =
              RF_W064_PORTAL1_FORGED_RENDERABLE_REASON;
            forgedError.violations = error?.violations ?? null;
            throw forgedError;
          }
          record.status = 'blocked';
          record.summary = rawPackage.summary ?? null;
          record.source = rawPackage.source ?? null;
          record.selectionPolicy = rawPackage.selectionPolicy ?? null;
          record.animationStatus = rawPackage.animationStatus
            ?? 'metadata-only-runtime-blocked';
          record.metadataOnly = true;
          record.runtimeStatus = rawPackage.runtimeStatus
            ?? 'blocked-metadata-only';
          record.blockedReason = RF_W064_PORTAL1_RUNTIME_BLOCK_REASON;
          return record;
        }
        const { decoded, renderData } = await runModelDecodeJob(
          'portal',
          () => {
            const decodedPackage = decodeCharacterModelPackage(rawPackage);
            if (decodedPackage.category !== 'portal') {
              const error = new Error(`传送门模型 ${key} 分类不是 portal`);
              error.code = 'PORTAL_MODEL_INVALID';
              throw error;
            }
            if (String(decodedPackage.id ?? '').toLowerCase() !== key) {
              const error = new Error(
                `传送门模型 ID 不符：请求 ${key}，响应 ${decodedPackage.id}`,
              );
              error.code = 'PORTAL_MODEL_INVALID';
              throw error;
            }
            const modelRenderData = buildCharacterModelRenderData(
              decodedPackage,
              { includeAllPrimitives: true },
            );
            if (modelRenderData.batches.length === 0) {
              const error = new Error(`${key} 没有可渲染的真实纹理网格`);
              error.code = 'EMPTY_PORTAL_MODEL';
              throw error;
            }
            return {
              decoded: decodedPackage,
              renderData: modelRenderData,
            };
          },
        );
        const textureRecords = await Promise.all(
          renderData.textures.map((texture) => (
            requestCharacterTextureImage(texture)
          )),
        );
        const failedTexture = textureRecords.find(
          (texture) => texture.status !== 'ready',
        );
        if (failedTexture) {
          const error = failedTexture.error
            ?? new Error(`传送门纹理 ${failedTexture.fileName} 加载失败`);
          error.code = error.status === 404
            ? 'PORTAL_TEXTURE_NOT_FOUND'
            : (error.code ?? 'PORTAL_TEXTURE_UNAVAILABLE');
          throw error;
        }
        record.status = 'ready';
        record.renderData = renderData;
        record.summary = decoded.summary ?? null;
        record.source = decoded.source ?? null;
        record.selectionPolicy = decoded.selectionPolicy ?? null;
        record.animationStatus = decoded.animationStatus ?? 'static-only';
        queueCharacterModelGpuUpload(record, {
          kind: 'portal',
          priority: 20,
          source: 'async',
        });
        return record;
      } catch (error) {
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      }
    })();
    portalModelCache.set(key, record);
    return record;
  }

  function requestVillagePropModel(assetId) {
    const key = String(assetId ?? '').trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) {
      const error = new TypeError(`无效的陈设资产 ID：${assetId}`);
      error.code = 'VILLAGE_PROP_MODEL_INVALID';
      return {
        status: 'error',
        assetId: key || null,
        requestUrl: null,
        renderData: null,
        summary: null,
        placementStatus: null,
        source: null,
        gpu: null,
        error,
        failedAt: Date.now(),
      };
    }
    const existing = villagePropModelCache.get(key);
    if (existing?.status === 'ready') {
      queueCharacterModelGpuUpload(existing, {
        kind: 'village-prop',
        priority: 25,
        source: 'async',
      });
      return existing;
    }
    if (existing?.status === 'loading') {
      return existing;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return existing;
    }
    const requestUrl = villagePropMeshUrl(key, propModelBasePath);
    const record = {
      status: 'loading',
      assetId: key,
      requestUrl,
      renderData: null,
      summary: null,
      placementStatus: null,
      source: null,
      gpu: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = (async () => {
      try {
        const rawPackage = await fetchVillagePropModelJson(key);
        const { decoded, renderData } = await runModelDecodeJob(
          'village-prop',
          () => {
            const decodedPackage = decodeCharacterModelPackage(rawPackage);
            if (decodedPackage.category !== 'village-prop') {
              const error = new Error(`陈设模型 ${key} 分类不是 village-prop`);
              error.code = 'VILLAGE_PROP_MODEL_INVALID';
              throw error;
            }
            if (
              String(
                decodedPackage.assetId ?? decodedPackage.id ?? '',
              ).toLowerCase() !== key
              || String(decodedPackage.id ?? '').toLowerCase() !== key
            ) {
              const error = new Error(
                `陈设模型 ID 不符：请求 ${key}，响应 ${decodedPackage.assetId ?? decodedPackage.id}`,
              );
              error.code = 'VILLAGE_PROP_MODEL_INVALID';
              throw error;
            }
            const modelRenderData = buildCharacterModelRenderData(
              decodedPackage,
              { includeAllPrimitives: true },
            );
            if (modelRenderData.batches.length === 0) {
              const error = new Error(`${key} 没有可渲染的真实纹理网格`);
              error.code = 'EMPTY_VILLAGE_PROP_MODEL';
              throw error;
            }
            return {
              decoded: decodedPackage,
              renderData: modelRenderData,
            };
          },
        );
        const textureRecords = await Promise.all(
          renderData.textures.map((texture) => (
            requestCharacterTextureImage(texture)
          )),
        );
        const failedTexture = textureRecords.find(
          (texture) => texture.status !== 'ready',
        );
        if (failedTexture) {
          const error = failedTexture.error
            ?? new Error(`陈设纹理 ${failedTexture.fileName} 加载失败`);
          error.code = error.status === 404
            ? 'VILLAGE_PROP_TEXTURE_NOT_FOUND'
            : (error.code ?? 'VILLAGE_PROP_TEXTURE_UNAVAILABLE');
          throw error;
        }
        record.status = 'ready';
        record.renderData = renderData;
        record.summary = decoded.summary ?? null;
        record.placementStatus = decoded.placementStatus ?? null;
        record.source = decoded.source ?? null;
        queueCharacterModelGpuUpload(record, {
          kind: 'village-prop',
          priority: 25,
          source: 'async',
        });
        return record;
      } catch (error) {
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      }
    })();
    villagePropModelCache.set(key, record);
    return record;
  }

  function requestEnvironmentModel(assetId) {
    const key = String(assetId ?? '').trim().toLowerCase();
    if (!ENVIRONMENT_ASSET_ID_PATTERN.test(key)) {
      const error = new TypeError(`无效的环境资产 ID：${assetId}`);
      error.code = 'ENVIRONMENT_MODEL_INVALID';
      return {
        status: 'error',
        assetId: key || null,
        requestUrl: null,
        renderData: null,
        summary: null,
        placementStatus: null,
        source: null,
        gpu: null,
        error,
        failedAt: Date.now(),
      };
    }
    const existing = environmentModelCache.get(key);
    if (existing?.status === 'ready') {
      queueCharacterModelGpuUpload(existing, {
        kind: 'environment',
        priority: 35,
        source: 'async',
      });
      return existing;
    }
    if (existing?.status === 'loading') {
      return existing;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return existing;
    }
    const requestUrl = environmentModelUrl(key, environmentModelBasePath);
    const record = {
      status: 'loading',
      assetId: key,
      modelId: key,
      requestUrl,
      renderData: null,
      summary: null,
      placementStatus: null,
      source: null,
      recommendedScale: ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
      rawNifState: null,
      textureCount: 0,
      materialColorBatchCount: 0,
      materialColorPrimitiveCount: 0,
      drawableBatches: 0,
      cameraCollisionPrimitives: null,
      cameraCollisionGeometrySource:
        OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE,
      cameraCollisionBvhSummary: null,
      cameraCollisionError: null,
      gpu: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = (async () => {
      try {
        const rawPackage = await fetchEnvironmentModelJson(key);
        if (
          rawPackage?.packageFormat !== ENVIRONMENT_MESH_PACKAGE_FORMAT
          || rawPackage?.category !== 'environment'
          || String(rawPackage?.id ?? '').toLowerCase() !== key
          || String(rawPackage?.assetId ?? '').toLowerCase() !== key
        ) {
          const error = new Error(`环境模型 ${key} 包契约无效`);
          error.code = 'ENVIRONMENT_MODEL_INVALID';
          throw error;
        }
        const {
          decoded,
          renderData,
          modelScale,
          cameraCollisionPrimitives,
        } = await runModelDecodeJob('environment', () => {
          const decodedPackage = decodeCharacterModelPackage(rawPackage);
          const modelRenderData = buildCharacterModelRenderData(
            decodedPackage,
            { includeAllPrimitives: true },
          );
          if (modelRenderData.batches.length === 0) {
            const error = new Error(`${key} 没有可渲染网格`);
            error.code = 'EMPTY_ENVIRONMENT_MODEL';
            throw error;
          }
          const decodedScale = Number(
            rawPackage.recommendedScale
            ?? decodedPackage.recommendedScale
            ?? ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
          );
          if (!Number.isFinite(decodedScale) || decodedScale <= 0) {
            const error = new Error(`环境模型 ${key} 缺少有效缩放`);
            error.code = 'ENVIRONMENT_MODEL_INVALID';
            throw error;
          }
          return {
            decoded: decodedPackage,
            renderData: modelRenderData,
            modelScale: decodedScale,
            cameraCollisionPrimitives:
              decodedPackage.lods[0]?.primitives ?? [],
          };
        });
        const textureRecords = await Promise.all(
          renderData.textures.map((texture) => (
            requestCharacterTextureImage(texture)
          )),
        );
        const failedTexture = textureRecords.find(
          (texture) => texture.status !== 'ready',
        );
        if (failedTexture) {
          const error = failedTexture.error
            ?? new Error(`环境纹理 ${failedTexture.fileName} 加载失败`);
          error.code = error.code ?? 'ENVIRONMENT_TEXTURE_UNAVAILABLE';
          throw error;
        }
        record.status = 'ready';
        record.renderData = renderData;
        record.summary = decoded.summary ?? null;
        record.placementStatus = decoded.placementStatus ?? null;
        record.source = decoded.source ?? null;
        record.rawNifState = renderData.rawNifState ?? null;
        record.recommendedScale = modelScale;
        record.textureCount = renderData.textures.length;
        record.materialColorBatchCount =
          renderData.materialOnlyBatchCount ?? 0;
        record.materialColorPrimitiveCount =
          renderData.materialOnlyPrimitiveCount ?? 0;
        record.drawableBatches = renderData.batches.length;
        record.cameraCollisionPrimitives = cameraCollisionPrimitives;
        queueCharacterModelGpuUpload(record, {
          kind: 'environment',
          priority: 35,
          source: 'async',
        });
        return record;
      } catch (error) {
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      }
    })();
    environmentModelCache.set(key, record);
    return record;
  }

  function getOutdoorEnvironmentCameraBvh(modelRecord) {
    if (!modelRecord || modelRecord.status !== 'ready') {
      return null;
    }
    const cached = environmentCameraBvhCache.get(modelRecord);
    if (cached) {
      return cached.failed ? null : cached;
    }
    const primitives = modelRecord.cameraCollisionPrimitives;
    if (!Array.isArray(primitives)) {
      const error = {
        code: 'OUTDOOR_CAMERA_COLLISION_GEOMETRY_MISSING',
        message: '环境模型缺少可构建相机碰撞的 primitive 几何',
      };
      modelRecord.cameraCollisionError = error;
      environmentCameraBvhCache.set(modelRecord, { failed: true, error });
      return null;
    }
    try {
      const built = buildOutdoorEnvironmentCameraCollisionBvh({
        primitives,
        geometrySource: (
          modelRecord.cameraCollisionGeometrySource
          ?? OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE
        ),
      });
      environmentCameraBvhCache.set(modelRecord, built);
      modelRecord.cameraCollisionPrimitives = null;
      modelRecord.cameraCollisionBvhSummary = { ...built.summary };
      modelRecord.cameraCollisionError = null;
      return built;
    } catch (error) {
      const failure = {
        code: error?.code ?? 'OUTDOOR_CAMERA_COLLISION_BVH_FAILED',
        message: error?.message ?? '室外环境相机碰撞 BVH 构建失败',
      };
      modelRecord.cameraCollisionPrimitives = null;
      modelRecord.cameraCollisionBvhSummary = null;
      modelRecord.cameraCollisionError = failure;
      environmentCameraBvhCache.set(modelRecord, {
        failed: true,
        error: failure,
      });
      return null;
    }
  }

  function applyInteriorSceneTextureRecords(record, textureRecords) {
    const readyFiles = new Set();
    const missingTextures = [];
    const textureErrors = [];
    textureRecords.forEach((textureRecord, index) => {
      const texture = record.renderData?.textures?.[index] ?? null;
      const fileName = String(
        textureRecord?.fileName ?? texture?.fileName ?? '',
      ).toLowerCase();
      if (textureRecord?.status === 'ready') {
        readyFiles.add(fileName);
        return;
      }
      missingTextures.push(fileName);
      textureErrors.push({
        fileName,
        code: textureRecord?.error?.code ?? 'ETC_ZONE_TEXTURE_UNAVAILABLE',
        message:
          textureRecord?.error?.message
          ?? `室内场景纹理 ${fileName} 加载失败`,
      });
    });
    record.readyTextureCount = readyFiles.size;
    record.missingTextures = missingTextures;
    record.textureErrors = textureErrors;
    record.drawableBatches = (record.renderData?.batches ?? []).filter(
      (batch) => readyFiles.has(String(batch.texture.fileName).toLowerCase()),
    ).length;
  }

  function refreshInteriorSceneTextures(record) {
    record.status = 'loading';
    record.error = null;
    record.gpuBaseTexturesReady = false;
    record.gpuUploadComplete = false;
    record.gpuUploadAttempted = false;
    record.promise = (async () => {
      const textureRecords = await Promise.all(
        record.renderData.textures.map((texture) => (
          requestCharacterTextureImage(texture)
        )),
      );
      applyInteriorSceneTextureRecords(record, textureRecords);
      if (record.readyTextureCount === 0) {
        const error = new Error(
          `室内场景 z${record.zoneId} 的全部纹理均加载失败`,
        );
        error.code = 'ETC_ZONE_TEXTURE_UNAVAILABLE';
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      }
      record.status = record.missingTextures.length > 0
        ? 'partial'
        : 'ready';
      record.failedAt = record.missingTextures.length > 0
        ? Date.now()
        : 0;
      queueCharacterModelGpuUpload(record, {
        kind: 'interior',
        priority: 15,
        source: 'async',
      });
      return record;
    })();
    return record;
  }

  function requestInteriorSceneModel(interiorScene) {
    const zoneId = resolveInteriorSceneModelId(interiorScene);
    const logicalZoneId =
      resolveInteriorSceneLogicalZoneId(interiorScene) ?? zoneId;
    const key = zoneId ? `z${zoneId}` : '';
    if (!zoneId) {
      const error = new TypeError('无效的室内场景描述');
      error.code = 'ETC_ZONE_MODEL_INVALID';
      return {
        status: 'error',
        zoneId: null,
        requestUrl: null,
        renderData: null,
        summary: null,
        source: null,
        gpu: null,
        error,
        failedAt: Date.now(),
      };
    }
    const identity = getEtcZoneSceneIdentity(logicalZoneId)
      ?? getEtcZoneSceneIdentity(zoneId);
    const attachLogicalIdentity = (record) => {
      record.logicalZoneId = logicalZoneId;
      record.assetZoneId = zoneId;
      record.aliasIdentity = { ...identity };
      if (!record.logicalZoneIds.includes(logicalZoneId)) {
        record.logicalZoneIds.push(logicalZoneId);
      }
      return record;
    };
    const existing = interiorSceneModelCache.get(key);
    if (existing?.status === 'ready') {
      attachLogicalIdentity(existing);
      queueCharacterModelGpuUpload(existing, {
        kind: 'interior',
        priority: 15,
        source: 'async',
      });
      return existing;
    }
    if (existing?.status === 'loading') {
      return attachLogicalIdentity(existing);
    }
    if (existing?.status === 'partial') {
      attachLogicalIdentity(existing);
      if (Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS) {
        queueCharacterModelGpuUpload(existing, {
          kind: 'interior',
          priority: 15,
          source: 'async',
        });
        return existing;
      }
      return refreshInteriorSceneTextures(existing);
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return attachLogicalIdentity(existing);
    }
    const requestUrl = interiorSceneRequestUrl(interiorScene, zoneId);
    const record = {
      status: 'loading',
      zoneId,
      assetZoneId: zoneId,
      logicalZoneId,
      logicalZoneIds: [logicalZoneId],
      aliasIdentity: { ...identity },
      modelId: key,
      requestUrl,
      placementSource:
        interiorScene.placementSource ?? 'web-replica-presentation-fit',
      precision:
        interiorScene.precision ?? 'B-inferred/presentation-only',
      renderData: null,
      summary: null,
      source: null,
      textureCount: 0,
      readyTextureCount: 0,
      missingTextures: [],
      textureErrors: [],
      drawableBatches: 0,
      cameraBvh: null,
      cameraBvhSummary: null,
      cameraBvhBuildMs: null,
      cameraOcclusionError: null,
      gpu: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = (async () => {
      try {
        const rawPackage = await fetchInteriorSceneJson(
          interiorScene,
          zoneId,
          requestUrl,
        );
        const { decoded, renderData } = await runModelDecodeJob(
          'interior',
          () => {
            const decodedPackage = decodeCharacterModelPackage(rawPackage);
            if (
              rawPackage.zoneSceneSchema !== 1
              || decodedPackage.category !== 'etc-zone'
              || String(decodedPackage.zoneId ?? '') !== zoneId
              || String(decodedPackage.id ?? '').toLowerCase() !== key
            ) {
              const error = new Error(`室内场景 ${key} 模型契约无效`);
              error.code = 'ETC_ZONE_MODEL_INVALID';
              throw error;
            }
            const modelRenderData = buildCharacterModelRenderData(
              decodedPackage,
              { includeAllPrimitives: true },
            );
            if (modelRenderData.batches.length === 0) {
              const error = new Error(`${key} 没有可渲染的真实纹理网格`);
              error.code = 'EMPTY_ETC_ZONE_MODEL';
              throw error;
            }
            return {
              decoded: decodedPackage,
              renderData: modelRenderData,
            };
          },
        );
        record.renderData = renderData;
        record.summary = decoded.summary ?? null;
        record.source = decoded.source ?? null;
        record.textureCount = renderData.textures.length;
        const textureRecords = await Promise.all(
          renderData.textures.map((texture) => (
            requestCharacterTextureImage(texture)
          )),
        );
        applyInteriorSceneTextureRecords(record, textureRecords);
        if (record.readyTextureCount === 0) {
          const error = new Error(`${key} 的全部纹理均加载失败`);
          error.code = 'ETC_ZONE_TEXTURE_UNAVAILABLE';
          throw error;
        }
        const cameraBvhStartedAt = monotonicNow();
        try {
          const sourceBounds =
            interiorScene.sourceBounds ?? decoded.bounds ?? null;
          const { matrix } = buildInteriorSceneModelMatrix(
            interiorScene,
            sourceBounds,
          );
          record.cameraBvh = await runModelDecodeJob(
            'interior-camera',
            () => buildInteriorSceneCameraBvh({
              primitives: decoded.lods[0]?.primitives ?? [],
              matrix,
            }),
          );
          record.cameraBvhSummary =
            interiorSceneCameraBvhSummary(record.cameraBvh);
        } catch (error) {
          record.cameraBvh = null;
          record.cameraBvhSummary = null;
          record.cameraOcclusionError = {
            code: error?.code ?? 'ETC_ZONE_CAMERA_BVH_FAILED',
            message: error?.message ?? '室内场景相机 BVH 构建失败',
          };
        }
        record.cameraBvhBuildMs = monotonicNow() - cameraBvhStartedAt;
        record.status = record.missingTextures.length > 0
          ? 'partial'
          : 'ready';
        record.failedAt = record.missingTextures.length > 0
          ? Date.now()
          : 0;
        queueCharacterModelGpuUpload(record, {
          kind: 'interior',
          priority: 15,
          source: 'async',
        });
        return record;
      } catch (error) {
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      }
    })();
    interiorSceneModelCache.set(key, record);
    return record;
  }

  async function fetchCharacterAnimationJson(characterId) {
    const url = characterAnimationUrl(characterId, characterAnimationBasePath);
    if (typeof fetchCharacterAnimation === 'function') {
      const result = await fetchCharacterAnimation(characterId, url);
      if (result == null) {
        const error = new Error(`角色动画 ${characterId} 未返回数据`);
        error.code = 'CHARACTER_ANIMATION_EMPTY';
        throw error;
      }
      if (typeof result.json === 'function') {
        if (result.ok === false) {
          const error = new Error(
            `角色动画 ${characterId} 读取失败 (${result.status})`,
          );
          error.code = 'CHARACTER_ANIMATION_FETCH_FAILED';
          error.status = result.status;
          throw error;
        }
        return result.json();
      }
      return result;
    }
    if (typeof globalThis.fetch !== 'function') {
      const error = new Error('当前环境无法读取角色动画');
      error.code = 'FETCH_UNAVAILABLE';
      throw error;
    }
    const response = await globalThis.fetch(url);
    if (!response.ok) {
      const error = new Error(
        `角色动画 ${characterId} 读取失败 (${response.status})`,
      );
      error.code = response.status === 404
        ? 'CHARACTER_ANIMATION_NOT_FOUND'
        : 'CHARACTER_ANIMATION_FETCH_FAILED';
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  function requestCharacterAnimation(characterId) {
    const key = String(characterId).toLowerCase();
    const existing = characterAnimationCache.get(key);
    if (existing?.status === 'ready') {
      return Promise.resolve(existing);
    }
    if (existing?.status === 'loading') {
      return existing.promise;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return Promise.resolve(existing);
    }
    const requestUrl = characterAnimationUrl(key, characterAnimationBasePath);
    const record = {
      status: 'loading',
      characterId: key,
      requestUrl,
      bundle: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = (async () => {
      try {
        const bundle = await fetchCharacterAnimationJson(key);
        if (
          !bundle
          || bundle.characterId !== key
          || bundle.quaternionOrder !== 'wxyz'
        ) {
          const error = new Error(`${key} 动画束契约无效`);
          error.code = 'CHARACTER_ANIMATION_INVALID';
          throw error;
        }
        record.status = 'ready';
        record.bundle = bundle;
        return record;
      } catch (error) {
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      }
    })();
    characterAnimationCache.set(key, record);
    return record.promise;
  }

  function requestCharacterModel(modelId) {
    const key = String(modelId).toLowerCase();
    const existing = characterModelCache.get(key);
    if (existing?.status === 'ready') {
      queueCharacterModelGpuUpload(existing, {
        kind: 'character',
        priority: 10,
        source: 'async',
      });
      return Promise.resolve(existing);
    }
    if (existing?.status === 'loading') {
      return existing.promise;
    }
    if (
      existing?.status === 'error'
      && Date.now() - existing.failedAt < CHARACTER_ASSET_RETRY_MS
    ) {
      return Promise.resolve(existing);
    }
    const requestUrl = characterModelUrl(key, characterModelBasePath);
    const record = {
      status: 'loading',
      modelId: key,
      requestUrl,
      renderData: null,
      animationPrepared: null,
      animationStatus: 'not-requested',
      animationError: null,
      animationActions: [],
      animationDiagnostics: null,
      gpu: null,
      error: null,
      failedAt: 0,
      promise: null,
    };
    record.promise = (async () => {
      try {
        const rawPackage = await fetchCharacterModelJson(key);
        const { decoded, renderData } = await runModelDecodeJob(
          'character',
          () => {
            const decodedPackage = decodeCharacterModelPackage(rawPackage);
            const modelRenderData = buildCharacterModelRenderData(
              decodedPackage,
              { includeAllPrimitives: decodedPackage.category === 'player' },
            );
            if (modelRenderData.batches.length === 0) {
              const error = new Error(`${key} 没有可渲染的真实纹理网格`);
              error.code = 'EMPTY_CHARACTER_MODEL';
              throw error;
            }
            return {
              decoded: decodedPackage,
              renderData: modelRenderData,
            };
          },
        );
        const characterId = decoded.characterId ?? key;
        const shouldFetchAnimation = (
          typeof fetchCharacterAnimation === 'function'
          || typeof fetchCharacterModel !== 'function'
        );
        const animationPromise = shouldFetchAnimation
          ? requestCharacterAnimation(characterId)
          : Promise.resolve({ status: 'not-requested', error: null, bundle: null });
        const [textureRecords, animationRecord] = await Promise.all([
          Promise.all(
            renderData.textures.map((texture) => requestCharacterTextureImage(texture)),
          ),
          animationPromise,
        ]);
        const failedTexture = textureRecords.find((texture) => texture.status !== 'ready');
        if (failedTexture) {
          const error = failedTexture.error
            ?? new Error(`${key} 的纹理 ${failedTexture.fileName} 加载失败`);
          error.code = error.code ?? 'CHARACTER_TEXTURE_UNAVAILABLE';
          throw error;
        }
        let animationPrepared = null;
        let animationError = animationRecord.error ?? null;
        if (animationRecord.status === 'ready' && animationRecord.bundle) {
          try {
            animationPrepared = await runModelDecodeJob(
              'character-animation',
              () => prepareSkeletalAnimation(
                animationRecord.bundle,
                renderData.assetId ?? decoded.id,
                { lodIndex: renderData.lodIndex },
              ),
            );
          } catch (error) {
            animationError = error;
            error.code = error.code ?? 'CHARACTER_ANIMATION_PREPARE_FAILED';
          }
        }
        record.status = 'ready';
        record.assetId = decoded.assetId ?? decoded.id;
        record.variant = decoded.variant ?? null;
        record.source = decoded.source ?? null;
        record.summary = decoded.summary ?? null;
        record.renderData = renderData;
        record.animationPrepared = animationPrepared;
        record.animationStatus = animationError
          ? 'error'
          : animationRecord.status;
        record.animationError = animationError;
        record.animationActions = animationPrepared?.availableActions ?? [];
        record.animationDiagnostics = animationPrepared?.diagnostics ?? null;
        queueCharacterModelGpuUpload(record, {
          kind: 'character',
          priority: 10,
          source: 'async',
        });
        return record;
      } catch (error) {
        record.status = 'error';
        record.error = error;
        record.failedAt = Date.now();
        return record;
      }
    })();
    characterModelCache.set(key, record);
    return record.promise;
  }

  function preloadCharacterAssets({
    distance = characterAssetPreloadDistance(sceneClientUnitScale),
    limit = CHARACTER_ASSET_PRELOAD_LIMIT,
    awaitLoads = false,
  } = {}) {
    const candidates = new Map();
    const attachmentLoads = [];
    const faceLoads = [];
    for (const item of renderableActors()) {
      if (item.distance > distance) continue;
      const appearanceRequest = requestActorAppearanceTextures(
        item.actor,
        item.kind,
      );
      if (
        appearanceRequest.record?.status === 'loading'
        && appearanceRequest.record.promise
      ) {
        faceLoads.push(appearanceRequest.record.promise);
      }
      if (appearanceRequest.appearanceLoads.length > 0) {
        faceLoads.push(...appearanceRequest.appearanceLoads);
      }
      const pendingAttachments = requestActorEquipmentAttachments(
        item.actor,
        true,
      );
      if (pendingAttachments.length > 0) {
        attachmentLoads.push(...pendingAttachments);
      }
      const resolved = resolveActorModel(item.actor, item.kind);
      if (!resolved.id) continue;
      const priority = item.kind === 'self' ? 0 : item.kind === 'player' ? 1 : 2;
      const current = candidates.get(resolved.id);
      if (!current || item.distance < current.distance) {
        candidates.set(resolved.id, {
          id: resolved.id,
          distance: item.distance,
          priority,
        });
      }
    }
    const ordered = Array.from(candidates.values())
      .sort((left, right) => (
        left.priority - right.priority
        || left.distance - right.distance
        || left.id.localeCompare(right.id)
      ))
      .slice(0, Math.max(0, limit));
    const loads = [];
    for (const { id } of ordered) {
      const existing = characterModelCache.get(id);
      if (existing?.status === 'ready') {
        queueCharacterModelGpuUpload(existing, {
          kind: 'character',
          priority: 10,
          source: 'maintenance',
        });
      } else {
        loads.push(requestCharacterModel(id));
      }
    }
    if (awaitLoads) {
      return Promise.all([...loads, ...attachmentLoads, ...faceLoads]);
    }
    return null;
  }

  function preloadPortalModels({ awaitLoads = false } = {}) {
    const portals = Array.isArray(world?.portals)
      ? world.portals.filter(
          (portal) => portal?.visible !== false && portal?.visibleInWorld !== false,
        )
      : [];
    const modelIds = [...new Set(
      portals.map((portal) => resolvePortalModelId(portal)).filter(Boolean),
    )].sort();
    const loads = modelIds.map((modelId) => {
      const record = requestPortalModel(modelId);
      return record.promise ?? Promise.resolve(record);
    });
    if (awaitLoads) {
      return Promise.all(loads);
    }
    return null;
  }

  function runtimeEnvironmentRecords() {
    if (world?.interiorScene) return EMPTY_SCENE_RECORDS;
    const records = world?.environmentScene?.records;
    return Array.isArray(records) ? records : EMPTY_SCENE_RECORDS;
  }

  function runtimeVegetationRecords() {
    if (world?.interiorScene) return EMPTY_SCENE_RECORDS;
    const records = world?.vegetationScene?.records;
    return Array.isArray(records) ? records : EMPTY_SCENE_RECORDS;
  }

  function runtimeScatterScene() {
    return world?.scatterScene ?? null;
  }

  function runtimeScatterRecords() {
    if (world?.interiorScene) return EMPTY_SCENE_RECORDS;
    const records = runtimeScatterScene()?.records;
    return Array.isArray(records) ? records : EMPTY_SCENE_RECORDS;
  }

  let scatterFailedAssetIdSource = null;
  let scatterFailedAssetIdSet = new Set();

  function runtimeScatterFailedAssetIds() {
    const ids = runtimeScatterScene()?.failedAssetIds;
    if (!Array.isArray(ids)) {
      scatterFailedAssetIdSource = EMPTY_SCENE_FAILED_ASSET_IDS;
      scatterFailedAssetIdSet = EMPTY_SCENE_FAILED_ASSET_IDS;
      return EMPTY_SCENE_FAILED_ASSET_IDS;
    }
    if (ids === scatterFailedAssetIdSource) return scatterFailedAssetIdSet;
    scatterFailedAssetIdSource = ids;
    scatterFailedAssetIdSet = new Set(
      ids
        .map((assetId) => String(assetId ?? '').trim().toLowerCase())
        .filter(Boolean),
    );
    return scatterFailedAssetIdSet;
  }

  function resetRuntimeSceneSpatialIndexes() {
    for (const slot of Object.values(sceneSpatialIndexSlots)) {
      slot.records = null;
      slot.excludeSource = null;
      slot.index = null;
    }
  }

  function runtimeSceneSpatialIndex(
    sceneKind,
    records,
    excludeAssetIds = null,
  ) {
    const slot = sceneSpatialIndexSlots[sceneKind];
    if (!slot) return null;
    if (
      slot.index
      && slot.records === records
      && slot.index.totalCount === records.length
      && slot.excludeSource === excludeAssetIds
    ) {
      return slot.index;
    }
    const index = createSceneSpatialIndex(records, { excludeAssetIds });
    slot.records = records;
    slot.excludeSource = excludeAssetIds;
    slot.index = index;
    return index;
  }

  function collectOutdoorEnvironmentCameraCollisionInstances(extendedEye) {
    if (world?.interiorScene) return [];
    const halfExtent = (
      OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_QUERY_HALF_EXTENT_CLIENT_UNITS
      * sceneClientUnitScale
    );
    const centerX = Number(extendedEye?.[0]);
    const centerY = Number(extendedEye?.[2]);
    if (!Number.isFinite(centerX) || !Number.isFinite(centerY)) {
      return [];
    }
    const environmentRecords = runtimeEnvironmentRecords();
    const vegetationRecords = runtimeVegetationRecords();
    const scatterRecords = runtimeScatterRecords();
    const scatterFailedAssetIds = runtimeScatterFailedAssetIds();
    const layers = [
      {
        name: 'environment',
        scene: world?.environmentScene,
        defaultAnchorToTerrain: false,
        records: environmentRecords,
        spatialIndex: runtimeSceneSpatialIndex(
          'environment',
          environmentRecords,
        ),
      },
      {
        name: 'vegetation',
        scene: world?.vegetationScene,
        defaultAnchorToTerrain: true,
        records: vegetationRecords,
        spatialIndex: runtimeSceneSpatialIndex(
          'vegetation',
          vegetationRecords,
        ),
      },
      {
        name: 'scatter',
        scene: runtimeScatterScene(),
        defaultAnchorToTerrain: true,
        records: scatterRecords,
        spatialIndex: runtimeSceneSpatialIndex(
          'scatter',
          scatterRecords,
          scatterFailedAssetIds,
        ),
      },
    ].map((layer) => ({
      ...layer,
      placementPolicy: resolveRuntimeScenePlacementPolicy(layer.scene, {
        defaultAnchorToTerrain: layer.defaultAnchorToTerrain,
      }),
    }));
    const instances = [];
    for (const layer of layers) {
      if (layer.records.length === 0 || !layer.spatialIndex) continue;
      const nearbyEntries = [];
      querySceneSpatialIndex(layer.spatialIndex, {
        x: centerX,
        y: centerY,
        distance: halfExtent,
        out: nearbyEntries,
      });
      for (const entry of nearbyEntries) {
        const {
          record,
          assetId,
          x,
          y,
          radius,
        } = entry;
        if (
          Math.abs(x - centerX) - radius > halfExtent
          || Math.abs(y - centerY) - radius > halfExtent
        ) {
          continue;
        }
        const recordPlacement = resolveSceneRecordPlacementPolicy(
          record,
          layer.placementPolicy,
        );
        const elevation = resolveSceneRecordElevation(record, x, y, {
          anchorToTerrain: recordPlacement.anchorToTerrain,
          sampleTerrain: sampleTerrainHeight,
        });
        if (!Number.isFinite(elevation)) continue;
        const modelRecord = ENVIRONMENT_ASSET_ID_PATTERN.test(assetId)
          ? environmentModelCache.get(assetId) ?? null
          : null;
        if (!modelRecord || modelRecord.status !== 'ready') continue;
        const cameraCollision = getOutdoorEnvironmentCameraBvh(modelRecord);
        if (!cameraCollision || cameraCollision.bvh.nodeCount === 0) {
          continue;
        }
        let matrix;
        try {
          ({ matrix } = buildEnvironmentModelMatrix(record, {
            elevation,
            bounds: modelRecord.renderData?.bounds ?? null,
            recommendedScale:
              modelRecord.recommendedScale
              ?? ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
            anchorToTerrain: recordPlacement.anchorToTerrain,
          }));
        } catch {
          continue;
        }
        instances.push({
          bvh: cameraCollision.bvh,
          matrix,
          assetId,
          instanceId: record?.instanceId ?? null,
          kind: record?.kind ?? layer.name,
          layer: layer.name,
          geometrySource: cameraCollision.geometrySource,
          collisionLayer: cameraCollision.collisionLayer,
        });
      }
    }
    return instances;
  }

  function hasRuntimeEnvironmentScene() {
    return (
      runtimeEnvironmentRecords().length > 0
      || runtimeVegetationRecords().length > 0
      || runtimeScatterRecords().length > 0
    );
  }

  function beginScenePreloadScan(diagnostics, scanKey, awaitLoads) {
    const now = Date.now();
    if (
      !awaitLoads
      && diagnostics.scanKey === scanKey
      && now < diagnostics.nextScanAt
    ) {
      diagnostics.skippedScans += 1;
      return null;
    }
    diagnostics.scanKey = scanKey;
    diagnostics.scanCount += 1;
    diagnostics.lastScanAt = now;
    return now;
  }

  function finishScenePreloadScan(
    diagnostics,
    scannedAt,
    { eligibleCount, pendingCount, batchCount },
  ) {
    diagnostics.eligibleCount = eligibleCount;
    diagnostics.pendingCount = pendingCount;
    diagnostics.batchCount = batchCount;
    diagnostics.nextScanAt = scannedAt + (
      pendingCount > 0 && batchCount > 0
        ? ENVIRONMENT_PRELOAD_RESCAN_MS
        : ENVIRONMENT_PRELOAD_IDLE_RESCAN_MS
    );
  }

  function preloadEnvironmentAssets({
    awaitLoads = false,
    distance = ENVIRONMENT_PRELOAD_DISTANCE,
    limit = ENVIRONMENT_PRELOAD_LIMIT,
  } = {}) {
    const environmentRecords = runtimeEnvironmentRecords();
    if (environmentRecords.length === 0) {
      return awaitLoads ? Promise.resolve([]) : null;
    }
    if (environmentPreloadPromise) {
      environmentPreloadDiagnostics.skippedScans += 1;
      environmentPreloadDiagnostics.skippedActiveScans += 1;
      return awaitLoads ? environmentPreloadPromise : null;
    }
    const scanKey = environmentPreloadScanKey({
      sceneKind: 'environment',
      generation,
      focus: { x: cameraTarget[0], y: cameraTarget[2] },
      distance,
      limit,
      recordCount: environmentRecords.length,
    });
    const scannedAt = beginScenePreloadScan(
      environmentPreloadDiagnostics,
      scanKey,
      awaitLoads,
    );
    if (scannedAt === null) return null;
    environmentPreloadDiagnostics.recordCount = environmentRecords.length;
    const spatialIndex = runtimeSceneSpatialIndex(
      'environment',
      environmentRecords,
    );
    const queryStats = {};
    const entries = selectEnvironmentPreloadEntriesFromIndex(
      spatialIndex,
      {
        focus: { x: cameraTarget[0], y: cameraTarget[2] },
        distance,
        limit: Number.MAX_SAFE_INTEGER,
        queryStats,
      },
    );
    environmentPreloadDiagnostics.spatialIndexed = Boolean(spatialIndex);
    environmentPreloadDiagnostics.indexedRecordCount =
      spatialIndex?.entryCount ?? 0;
    environmentPreloadDiagnostics.queriedInstanceCount =
      queryStats.entriesVisited ?? 0;
    environmentPreloadDiagnostics.queryBucketCount =
      queryStats.bucketsVisited ?? 0;
    const pending = entries.filter(({ assetId }) => {
      const record = environmentModelCache.get(assetId);
      if (!record) return true;
      if (record.status === 'ready' || record.status === 'loading') {
        return false;
      }
      return (
        record.status === 'error'
        && Date.now() - record.failedAt >= CHARACTER_ASSET_RETRY_MS
      );
    });
    if (pending.length === 0) {
      environmentPreloadCursor = 0;
      finishScenePreloadScan(environmentPreloadDiagnostics, scannedAt, {
        eligibleCount: entries.length,
        pendingCount: 0,
        batchCount: 0,
      });
      return awaitLoads ? Promise.resolve([]) : null;
    }
    const batchSize = Math.max(0, Math.floor(Number(limit) || 0));
    if (batchSize === 0) {
      finishScenePreloadScan(environmentPreloadDiagnostics, scannedAt, {
        eligibleCount: entries.length,
        pendingCount: pending.length,
        batchCount: 0,
      });
      return awaitLoads ? Promise.resolve([]) : null;
    }
    const start = environmentPreloadCursor % pending.length;
    const selected = Array.from(
      { length: Math.min(batchSize, pending.length) },
      (_, offset) => pending[(start + offset) % pending.length],
    );
    finishScenePreloadScan(environmentPreloadDiagnostics, scannedAt, {
      eligibleCount: entries.length,
      pendingCount: pending.length,
      batchCount: selected.length,
    });
    const preloadGeneration = generation;
    const loads = selected.map(({ assetId }) => {
      const record = requestEnvironmentModel(assetId);
      return record.promise ?? Promise.resolve(record);
    });
    const batchPromise = Promise.all(loads)
      .then((records) => {
        if (generation === preloadGeneration) {
          environmentPreloadCursor = pending.length > 0
            ? (start + selected.length) % pending.length
            : 0;
        }
        return records;
      })
      .finally(() => {
        if (environmentPreloadPromise === batchPromise) {
          environmentPreloadPromise = null;
        }
      });
    environmentPreloadPromise = batchPromise;
    return awaitLoads ? batchPromise : null;
  }

  function preloadVegetationAssets({
    awaitLoads = false,
    distance = VEGETATION_PRELOAD_DISTANCE,
    limit = VEGETATION_PRELOAD_LIMIT,
  } = {}) {
    const vegetationRecords = runtimeVegetationRecords();
    if (vegetationRecords.length === 0) {
      return awaitLoads ? Promise.resolve([]) : null;
    }
    if (vegetationPreloadPromise) {
      vegetationPreloadDiagnostics.skippedScans += 1;
      vegetationPreloadDiagnostics.skippedActiveScans += 1;
      return awaitLoads ? vegetationPreloadPromise : null;
    }
    const scanKey = environmentPreloadScanKey({
      sceneKind: 'vegetation',
      generation,
      focus: { x: cameraTarget[0], y: cameraTarget[2] },
      distance,
      limit,
      recordCount: vegetationRecords.length,
    });
    const scannedAt = beginScenePreloadScan(
      vegetationPreloadDiagnostics,
      scanKey,
      awaitLoads,
    );
    if (scannedAt === null) return null;
    vegetationPreloadDiagnostics.recordCount = vegetationRecords.length;
    const spatialIndex = runtimeSceneSpatialIndex(
      'vegetation',
      vegetationRecords,
    );
    const queryStats = {};
    const entries = selectEnvironmentPreloadEntriesFromIndex(
      spatialIndex,
      {
        focus: { x: cameraTarget[0], y: cameraTarget[2] },
        distance,
        limit: Number.MAX_SAFE_INTEGER,
        queryStats,
      },
    );
    vegetationPreloadDiagnostics.spatialIndexed = Boolean(spatialIndex);
    vegetationPreloadDiagnostics.indexedRecordCount =
      spatialIndex?.entryCount ?? 0;
    vegetationPreloadDiagnostics.queriedInstanceCount =
      queryStats.entriesVisited ?? 0;
    vegetationPreloadDiagnostics.queryBucketCount =
      queryStats.bucketsVisited ?? 0;
    const pending = entries.filter(({ assetId }) => {
      const record = environmentModelCache.get(assetId);
      if (!record) return true;
      if (record.status === 'ready' || record.status === 'loading') {
        return false;
      }
      return (
        record.status === 'error'
        && Date.now() - record.failedAt >= CHARACTER_ASSET_RETRY_MS
      );
    });
    if (pending.length === 0) {
      vegetationPreloadCursor = 0;
      finishScenePreloadScan(vegetationPreloadDiagnostics, scannedAt, {
        eligibleCount: entries.length,
        pendingCount: 0,
        batchCount: 0,
      });
      return awaitLoads ? Promise.resolve([]) : null;
    }
    const batchSize = Math.max(0, Math.floor(Number(limit) || 0));
    if (batchSize === 0) {
      finishScenePreloadScan(vegetationPreloadDiagnostics, scannedAt, {
        eligibleCount: entries.length,
        pendingCount: pending.length,
        batchCount: 0,
      });
      return awaitLoads ? Promise.resolve([]) : null;
    }
    const start = vegetationPreloadCursor % pending.length;
    const selected = Array.from(
      { length: Math.min(batchSize, pending.length) },
      (_, offset) => pending[(start + offset) % pending.length],
    );
    finishScenePreloadScan(vegetationPreloadDiagnostics, scannedAt, {
      eligibleCount: entries.length,
      pendingCount: pending.length,
      batchCount: selected.length,
    });
    const preloadGeneration = generation;
    const loads = selected.map(({ assetId }) => {
      const record = requestEnvironmentModel(assetId);
      return record.promise ?? Promise.resolve(record);
    });
    const batchPromise = Promise.all(loads)
      .then((records) => {
        if (generation === preloadGeneration) {
          vegetationPreloadCursor = pending.length > 0
            ? (start + selected.length) % pending.length
            : 0;
        }
        return records;
      })
      .finally(() => {
        if (vegetationPreloadPromise === batchPromise) {
          vegetationPreloadPromise = null;
        }
      });
    vegetationPreloadPromise = batchPromise;
    return awaitLoads ? batchPromise : null;
  }

  function preloadScatterAssets({
    awaitLoads = false,
    distance = SCATTER_PRELOAD_DISTANCE,
    limit = SCATTER_PRELOAD_LIMIT,
  } = {}) {
    const scatterRecords = runtimeScatterRecords();
    if (scatterRecords.length === 0) {
      return awaitLoads ? Promise.resolve([]) : null;
    }
    if (scatterPreloadPromise) {
      scatterPreloadDiagnostics.skippedScans += 1;
      scatterPreloadDiagnostics.skippedActiveScans += 1;
      return awaitLoads ? scatterPreloadPromise : null;
    }
    const scatterFailedAssetIds = runtimeScatterScene()?.failedAssetIds;
    const failedAssetCount = Array.isArray(scatterFailedAssetIds)
      ? scatterFailedAssetIds.length
      : 0;
    const scanKey = environmentPreloadScanKey({
      sceneKind: 'scatter',
      generation,
      focus: { x: cameraTarget[0], y: cameraTarget[2] },
      distance,
      limit,
      recordCount: scatterRecords.length,
      failedAssetCount,
    });
    const scannedAt = beginScenePreloadScan(
      scatterPreloadDiagnostics,
      scanKey,
      awaitLoads,
    );
    if (scannedAt === null) return null;
    scatterPreloadDiagnostics.recordCount = scatterRecords.length;
    const failedAssetIds = runtimeScatterFailedAssetIds();
    const spatialIndex = runtimeSceneSpatialIndex(
      'scatter',
      scatterRecords,
      failedAssetIds,
    );
    const queryStats = {};
    const entries = spatialIndex
      ? selectEnvironmentPreloadEntriesFromIndex(
        spatialIndex,
        {
          focus: { x: cameraTarget[0], y: cameraTarget[2] },
          distance,
          limit: Number.MAX_SAFE_INTEGER,
          queryStats,
        },
      )
      : selectEnvironmentPreloadEntries(
        scatterRecords.filter((record) => (
          !failedAssetIds.has(
            String(record?.assetId ?? '').trim().toLowerCase(),
          )
        )),
        {
          focus: { x: cameraTarget[0], y: cameraTarget[2] },
          distance,
          limit: Number.MAX_SAFE_INTEGER,
        },
      );
    scatterPreloadDiagnostics.spatialIndexed = Boolean(spatialIndex);
    scatterPreloadDiagnostics.indexedRecordCount =
      spatialIndex?.entryCount ?? 0;
    scatterPreloadDiagnostics.queriedInstanceCount =
      queryStats.entriesVisited ?? 0;
    scatterPreloadDiagnostics.queryBucketCount =
      queryStats.bucketsVisited ?? 0;
    const pending = entries.filter(({ assetId }) => {
      const record = environmentModelCache.get(assetId);
      if (!record) return true;
      if (record.status === 'ready' || record.status === 'loading') {
        return false;
      }
      return (
        record.status === 'error'
        && Date.now() - record.failedAt >= CHARACTER_ASSET_RETRY_MS
      );
    });
    if (pending.length === 0) {
      scatterPreloadCursor = 0;
      finishScenePreloadScan(scatterPreloadDiagnostics, scannedAt, {
        eligibleCount: entries.length,
        pendingCount: 0,
        batchCount: 0,
      });
      return awaitLoads ? Promise.resolve([]) : null;
    }
    const batchSize = Math.max(0, Math.floor(Number(limit) || 0));
    if (batchSize === 0) {
      finishScenePreloadScan(scatterPreloadDiagnostics, scannedAt, {
        eligibleCount: entries.length,
        pendingCount: pending.length,
        batchCount: 0,
      });
      return awaitLoads ? Promise.resolve([]) : null;
    }
    const start = scatterPreloadCursor % pending.length;
    const selected = Array.from(
      { length: Math.min(batchSize, pending.length) },
      (_, offset) => pending[(start + offset) % pending.length],
    );
    finishScenePreloadScan(scatterPreloadDiagnostics, scannedAt, {
      eligibleCount: entries.length,
      pendingCount: pending.length,
      batchCount: selected.length,
    });
    const preloadGeneration = generation;
    const loads = selected.map(({ assetId }) => {
      const record = requestEnvironmentModel(assetId);
      return record.promise ?? Promise.resolve(record);
    });
    const batchPromise = Promise.all(loads)
      .then((records) => {
        if (generation === preloadGeneration) {
          scatterPreloadCursor = pending.length > 0
            ? (start + selected.length) % pending.length
            : 0;
        }
        return records;
      })
      .finally(() => {
        if (scatterPreloadPromise === batchPromise) {
          scatterPreloadPromise = null;
        }
      });
    scatterPreloadPromise = batchPromise;
    return awaitLoads ? batchPromise : null;
  }

  function preloadVillageProps({ awaitLoads = false } = {}) {
    if (hasRuntimeEnvironmentScene()) {
      return awaitLoads ? Promise.resolve([]) : null;
    }
    const props = Array.isArray(world?.props) ? world.props : [];
    const assetIds = [...new Set(
      props
        .map((prop) => String(prop?.assetId ?? '').trim().toLowerCase())
        .filter((assetId) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(assetId)),
    )].sort();
    const loads = assetIds.map((assetId) => {
      const record = requestVillagePropModel(assetId);
      return record.promise ?? Promise.resolve(record);
    });
    if (awaitLoads) {
      return Promise.all(loads);
    }
    return null;
  }

  function preloadInteriorScene({ awaitLoads = false } = {}) {
    const interiorScene = world?.interiorScene ?? null;
    if (!interiorScene) {
      return awaitLoads ? Promise.resolve([]) : null;
    }
    const record = requestInteriorSceneModel(interiorScene);
    if (awaitLoads) {
      return record.promise ?? Promise.resolve(record);
    }
    return null;
  }

  function portalAssetState() {
    const models = Array.from(portalModelCache.values(), (record) => ({
      id: record.modelId,
      status: record.status,
      requestUrl: record.requestUrl,
      error: record.error
        ? {
          code: record.error.code ?? 'PORTAL_MODEL_ERROR',
          message: record.error.message,
        }
        : null,
      primitiveCount: record.renderData?.primitiveCount ?? 0,
      batchCount: record.renderData?.batches?.length ?? 0,
      vertexCount: record.renderData?.vertexCount ?? 0,
      triangleCount: record.renderData?.triangleCount ?? 0,
      textureCount: record.renderData?.textures?.length ?? 0,
      selectionPolicy: record.selectionPolicy,
      animationStatus: record.animationStatus,
      metadataOnly: record.metadataOnly === true,
      runtimeStatus: record.runtimeStatus ?? null,
      blockedReason: record.blockedReason ?? null,
      hasGpu: Boolean(record.gpu),
      failedAt: record.failedAt || null,
    }));
    return {
      models,
      render: {
        ...lastPortalRenderStats,
        errors: { ...lastPortalRenderStats.errors },
        byModel: { ...lastPortalRenderStats.byModel },
        blockedReasons: { ...lastPortalRenderStats.blockedReasons },
        fallbackReasons: { ...lastPortalRenderStats.fallbackReasons },
        placements: lastPortalRenderStats.placements.map((placement) => ({
          ...placement,
          worldCenter: [...placement.worldCenter],
          worldSize: [...placement.worldSize],
        })),
      },
    };
  }

  function villagePropAssetState() {
    const models = Array.from(villagePropModelCache.values(), (record) => ({
      id: record.assetId,
      assetId: record.assetId,
      status: record.status,
      requestUrl: record.requestUrl,
      error: record.error
        ? {
          code: record.error.code ?? 'VILLAGE_PROP_MODEL_ERROR',
          message: record.error.message,
        }
        : null,
      primitiveCount: record.renderData?.primitiveCount ?? 0,
      batchCount: record.renderData?.batches?.length ?? 0,
      vertexCount: record.renderData?.vertexCount ?? 0,
      triangleCount: record.renderData?.triangleCount ?? 0,
      textureCount: record.renderData?.textures?.length ?? 0,
      placementStatus: record.placementStatus,
      rawNifState: record.rawNifState ?? null,
      source: record.source,
      cameraCollisionGeometrySource:
        record.cameraCollisionGeometrySource ?? null,
      cameraCollisionBvh: record.cameraCollisionBvhSummary
        ? { ...record.cameraCollisionBvhSummary }
        : null,
      cameraCollisionError: record.cameraCollisionError
        ? { ...record.cameraCollisionError }
        : null,
      hasGpu: Boolean(record.gpu),
      failedAt: record.failedAt || null,
    }));
    return {
      models,
      render: {
        ...lastPropRenderStats,
        errors: { ...lastPropRenderStats.errors },
        byAsset: { ...lastPropRenderStats.byAsset },
        skipReasons: { ...lastPropRenderStats.skipReasons },
      },
    };
  }

  function scenePreloadState(diagnostics, promise) {
    return {
      ...diagnostics,
      active: Boolean(promise),
    };
  }

  function environmentAssetState() {
    const models = Array.from(environmentModelCache.values(), (record) => ({
      id: record.assetId,
      assetId: record.assetId,
      status: record.status,
      requestUrl: record.requestUrl,
      error: record.error
        ? {
          code: record.error.code ?? 'ENVIRONMENT_MODEL_ERROR',
          message: record.error.message,
        }
        : null,
      primitiveCount: record.renderData?.primitiveCount ?? 0,
      batchCount: record.renderData?.batches?.length ?? 0,
      drawableBatchCount: record.drawableBatches ?? 0,
      vertexCount: record.renderData?.vertexCount ?? 0,
      triangleCount: record.renderData?.triangleCount ?? 0,
      textureCount:
        record.textureCount ?? record.renderData?.textures?.length ?? 0,
      materialColorBatchCount:
        record.renderData?.materialOnlyBatchCount ?? 0,
      materialColorPrimitiveCount:
        record.renderData?.materialOnlyPrimitiveCount ?? 0,
      kind: record.kind ?? record.source?.kind ?? null,
      recommendedScale: record.recommendedScale,
      placementStatus: record.placementStatus,
      source: record.source,
      hasGpu: Boolean(record.gpu),
      failedAt: record.failedAt || null,
    }));
    return {
      models,
      render: {
        ...lastEnvironmentRenderStats,
        ...scenePreloadState(
          environmentPreloadDiagnostics,
          environmentPreloadPromise,
        ),
        preload: scenePreloadState(
          environmentPreloadDiagnostics,
          environmentPreloadPromise,
        ),
        errors: { ...lastEnvironmentRenderStats.errors },
        byKind: { ...lastEnvironmentRenderStats.byKind },
        byAsset: { ...lastEnvironmentRenderStats.byAsset },
        skipReasons: { ...lastEnvironmentRenderStats.skipReasons },
      },
    };
  }

  function scatterAssetState() {
    const scene = runtimeScatterScene();
    const expectedFailedAssetIds = Array.from(
      runtimeScatterFailedAssetIds(),
    ).sort();
    const referencedAssetIds = new Set(
      runtimeScatterRecords()
        .map((record) => (
          String(record?.assetId ?? '').trim().toLowerCase()
        ))
        .filter(Boolean),
    );
    const models = environmentAssetState().models.filter((model) => (
      referencedAssetIds.has(model.id)
    ));
    const summary = scene?.summary ? { ...scene.summary } : null;
    const placementPolicy = resolveRuntimeScenePlacementPolicy(scene, {
      defaultAnchorToTerrain: true,
    });
    const placementStatus = {
      ...(scene?.placementStatus ?? {}),
      collisionApplied: false,
      anchorToTerrain: placementPolicy.anchorToTerrain,
      terrainAnchoringRecommended:
        placementPolicy.terrainAnchoringRecommended,
      elevationAuthoritative: placementPolicy.elevationAuthoritative,
      rotationAuthoritative: true,
    };
    return {
      models,
      render: {
        ...lastScatterRenderStats,
        ...scenePreloadState(
          scatterPreloadDiagnostics,
          scatterPreloadPromise,
        ),
        preload: scenePreloadState(
          scatterPreloadDiagnostics,
          scatterPreloadPromise,
        ),
        errors: { ...lastScatterRenderStats.errors },
        byKind: { ...lastScatterRenderStats.byKind },
        byAsset: { ...lastScatterRenderStats.byAsset },
        skipReasons: { ...lastScatterRenderStats.skipReasons },
        sceneKind: 'scatter',
        zoneId: scene?.zoneId ?? null,
        source: scene?.source ?? null,
        placementStatus,
        rotationBranchStatus: 'decoded',
        flagsPreserved: true,
        nonzeroFlagRecordCount: summary?.nonzeroFlagRecordCount ?? 0,
        rotationBranchDecodedCount:
          summary?.rotationBranchDecodedCount ?? 0,
        rotationBranchUnresolvedCount: 0,
        expectedFailedAssetIds,
        expectedFailedAssetCount: expectedFailedAssetIds.length,
        expectedFailedInstanceCount:
          summary?.failedMeshInstanceCount ?? 0,
        sceneSummary: summary,
      },
    };
  }

  function interiorSceneAssetState() {
    const models = Array.from(
      interiorSceneModelCache.values(),
      (record) => ({
        id: record.modelId ?? (record.zoneId ? `z${record.zoneId}` : null),
        zoneId: record.zoneId,
        assetZoneId: record.assetZoneId ?? record.zoneId,
        logicalZoneId: record.logicalZoneId ?? record.zoneId,
        logicalZoneIds: [...(record.logicalZoneIds ?? [])],
        aliasIdentity: record.aliasIdentity
          ? { ...record.aliasIdentity }
          : null,
        status: record.status,
        requestUrl: record.requestUrl,
        error: record.error
          ? {
            code: record.error.code ?? 'ETC_ZONE_MODEL_ERROR',
            message: record.error.message,
          }
          : null,
        primitiveCount: record.renderData?.primitiveCount ?? 0,
        batchCount: record.renderData?.batches?.length ?? 0,
        drawableBatchCount: record.drawableBatches ?? 0,
        vertexCount: record.renderData?.vertexCount ?? 0,
        triangleCount: record.renderData?.triangleCount ?? 0,
        textureCount: record.textureCount ?? record.renderData?.textures?.length ?? 0,
        readyTextureCount: record.readyTextureCount ?? 0,
        missingTextures: [...(record.missingTextures ?? [])],
        textureErrors: (record.textureErrors ?? []).map((entry) => ({
          ...entry,
        })),
        placementSource: record.placementSource ?? null,
        precision: record.precision ?? null,
        cameraBvh: record.cameraBvhSummary
          ?? (
            record.cameraBvh
              ? interiorSceneCameraBvhSummary(record.cameraBvh)
              : null
          ),
        cameraBvhBuildMs: record.cameraBvhBuildMs ?? null,
        cameraOcclusionError: record.cameraOcclusionError
          ? { ...record.cameraOcclusionError }
          : null,
        hasGpu: Boolean(record.gpu),
        failedAt: record.failedAt || null,
      }),
    );
    return {
      models,
      render: {
        ...lastInteriorSceneRenderStats,
        errors: { ...lastInteriorSceneRenderStats.errors },
        textureErrors: { ...lastInteriorSceneRenderStats.textureErrors },
        fallbackReasons: {
          ...lastInteriorSceneRenderStats.fallbackReasons,
        },
      },
    };
  }

  function getCharacterAssetState() {
    const models = Array.from(characterModelCache.values(), (record) => {
      const modelHeightClientUnits = Number(
        record.renderData?.bounds?.size?.[1],
      );
      return {
        id: record.modelId,
        status: record.status,
        assetId: record.assetId ?? null,
        variant: record.variant ?? null,
        requestUrl: record.requestUrl,
        error: record.error
          ? {
            code: record.error.code ?? 'CHARACTER_ASSET_ERROR',
            message: record.error.message,
          }
          : null,
        errorMessage: record.error?.message ?? null,
        primitiveCount: record.renderData?.primitiveCount ?? 0,
        batchCount: record.renderData?.batches?.length ?? 0,
        vertexCount: record.renderData?.vertexCount ?? 0,
        triangleCount: record.renderData?.triangleCount ?? 0,
        textureCount: record.renderData?.textures?.length ?? 0,
        modelHeightClientUnits: Number.isFinite(modelHeightClientUnits)
          ? modelHeightClientUnits
          : null,
        modelHeightWorldUnits: Number.isFinite(modelHeightClientUnits)
          ? modelHeightClientUnits * sceneClientUnitScale
          : null,
        hasGpu: Boolean(record.gpu),
        animationStatus: record.animationStatus ?? 'not-requested',
        animationActions: record.animationActions ?? [],
        animationPrepared: Boolean(record.animationPrepared),
        animationError: record.animationError
          ? {
            code: record.animationError.code ?? 'CHARACTER_ANIMATION_ERROR',
            message: record.animationError.message,
          }
          : null,
        animationDiagnostics: record.animationDiagnostics ?? null,
        failedAt: record.failedAt || null,
      };
    });
    const animations = Array.from(characterAnimationCache.values(), (record) => ({
      id: record.characterId,
      status: record.status,
      requestUrl: record.requestUrl,
      error: record.error
        ? {
          code: record.error.code ?? 'CHARACTER_ANIMATION_ERROR',
          message: record.error.message,
        }
        : null,
      failedAt: record.failedAt || null,
    }));
    const textures = Array.from(characterTextureImageCache.values(), (record) => ({
      cacheKey: record.cacheKey ?? null,
      kind: record.kind ?? 'character',
      fileName: record.fileName,
      status: record.status,
      url: record.url,
      error: record.error ? {
        code: record.error.code ?? 'CHARACTER_TEXTURE_ERROR',
        message: record.error.message,
      } : null,
      failedAt: record.failedAt || null,
    }));
    const equipmentMeshes = Array.from(
      equipmentMeshCache.values(),
      (record) => ({
        modelId: record.modelId,
        textureId: record.textureId,
        status: record.status,
        requestUrl: record.requestUrl,
        error: record.error
          ? {
            code: record.error.code ?? 'EQUIPMENT_MESH_ERROR',
            message: record.error.message,
          }
          : null,
        batchCount: record.renderData?.batches?.length ?? 0,
        vertexCount: record.renderData?.vertexCount ?? 0,
        triangleCount: record.renderData?.triangleCount ?? 0,
        hasGpu: Boolean(record.gpu),
        runtimeAnimationReady: Boolean(record.runtimeAnimationIndex),
        runtimeBillboardNodes: record.runtimeAnimationIndex?.billboards?.size ?? 0,
        runtimePathControllers:
          record.runtimeAnimationIndex?.pathControllers?.size ?? 0,
        runtimeUvControllers:
          record.runtimeAnimationIndex?.uvControllers?.size ?? 0,
        runtimeAlphaControllers:
          record.runtimeAnimationIndex?.alphaControllers?.size ?? 0,
        failedAt: record.failedAt || null,
      }),
    );
    const environmentState = environmentAssetState();
    const scatterState = scatterAssetState();
    const propState = villagePropAssetState();
    const interiorState = interiorSceneAssetState();
    return {
      models,
      animations,
      textures,
      equipmentMeshes,
      portalModels: portalAssetState().models,
      portals: portalAssetState().render,
      villagePropModels: propState.models,
      villageProps: propState.render,
      props: propState.render,
      environmentModels: environmentState.models,
      environment: environmentState.render,
      scatterModels: scatterState.models,
      scatter: scatterState.render,
      vegetation: {
        ...lastVegetationRenderStats,
        ...scenePreloadState(
          vegetationPreloadDiagnostics,
          vegetationPreloadPromise,
        ),
        preload: scenePreloadState(
          vegetationPreloadDiagnostics,
          vegetationPreloadPromise,
        ),
        errors: { ...lastVegetationRenderStats.errors },
        byKind: { ...lastVegetationRenderStats.byKind },
        byAsset: { ...lastVegetationRenderStats.byAsset },
        skipReasons: { ...lastVegetationRenderStats.skipReasons },
      },
      interiorSceneModels: interiorState.models,
      interiorScene: interiorState.render,
      baseMap: clientBaseMapAssetState(),
      clientDetail: clientDetailAssetState(),
      actorCache: actorRenderCache.getStats(),
      render: { ...lastCharacterRenderStats },
      renderSurface: { ...renderSurfaceState },
    };
  }

  function currentSelf() {
    if (selfId !== null && players.has(selfId)) {
      return players.get(selfId);
    }
    return explicitSelf;
  }

  function schedulerDiagnostics() {
    return {
      frameMaintenance: frameMaintenance.snapshot(),
      streaming: {
        intervalMs: STREAMING_SCAN_INTERVAL_MS,
        lastScanAt: Number.isFinite(lastStreamingScanAt)
          ? lastStreamingScanAt
          : null,
        lastCenterKey: lastCenterKey || null,
        loadedPatchCount: patches.size,
        pendingPatchCount: pendingPatches.size,
        queuedPatchCount: queue.length,
      },
      terrainPreparation: {
        fetchConcurrencyLimit: TERRAIN_PATCH_CONCURRENCY,
        queuedCount: terrainPreparationQueue.length,
        activeCount: terrainPreparationActive,
        maxConcurrencyObserved: maxTerrainPreparationConcurrency,
        scheduled: terrainPreparationScheduled,
      },
      terrainDraw: { ...lastTerrainRenderStats },
      modelDecode: {
        maxConcurrency: modelDecodeStats.maxConcurrency,
        active: modelDecodeActive ? 1 : 0,
        queued: modelDecodeStats.queueLength,
        maxQueueLength: modelDecodeStats.maxQueueLength,
        runs: modelDecodeStats.runs,
        failures: modelDecodeStats.failures,
        lastDurationMs: Number(modelDecodeStats.lastDurationMs.toFixed(3)),
        maxDurationMs: Number(modelDecodeStats.maxDurationMs.toFixed(3)),
        totalDurationMs: Number(modelDecodeStats.totalDurationMs.toFixed(3)),
        lastKind: modelDecodeStats.lastKind,
      },
      gpuUpload: {
        ...gpuUploadStats,
        queued: gpuUploadQueue.length,
        maxQueueLength: gpuUploadStats.maxQueueLength,
        lastPumpMs: Number(gpuUploadStats.lastPumpMs.toFixed(3)),
        maxPumpMs: Number(gpuUploadStats.maxPumpMs.toFixed(3)),
        lastUploadMs: Number(gpuUploadStats.lastUploadMs.toFixed(3)),
        maxUploadMs: Number(gpuUploadStats.maxUploadMs.toFixed(3)),
        sources: { ...gpuUploadStats.sources },
      },
      actorAnimationCache: {
        size: actorAnimationCache.size,
        limit: ACTOR_ANIMATION_CACHE_LIMIT,
        ttlMs: ACTOR_ANIMATION_CACHE_TTL_MS,
        evictions: actorAnimationCacheEvictions,
        ttlEvictions: actorAnimationCacheTtlEvictions,
        lastPruneAt: Number.isFinite(lastActorAnimationCachePruneAt)
          ? lastActorAnimationCachePruneAt
          : null,
      },
    };
  }

  function resize() {
    const rect = typeof canvas.getBoundingClientRect === 'function'
      ? canvas.getBoundingClientRect()
      : null;
    const cssWidth = Math.max(
      1,
      Math.floor(rect?.width || canvas.clientWidth || canvas.width || 1),
    );
    const cssHeight = Math.max(
      1,
      Math.floor(rect?.height || canvas.clientHeight || canvas.height || 1),
    );
    const surface = resolveRenderSurfaceSize({
      cssWidth,
      cssHeight,
      devicePixelRatio: globalThis.devicePixelRatio,
    });
    const pixelWidth = surface.pixelWidth;
    const pixelHeight = surface.pixelHeight;
    renderSurfaceState = {
      ...surface,
      antialias: contextAntialias,
    };
    viewportCssWidth = cssWidth;
    viewportCssHeight = cssHeight;
    camera.fovY = horizontalFovToVerticalFov(
      camera.fovHorizontal,
      cssWidth / cssHeight,
    );
    if (canvas.width !== pixelWidth) {
      canvas.width = pixelWidth;
    }
    if (canvas.height !== pixelHeight) {
      canvas.height = pixelHeight;
    }
  }

  function sampleTerrainHeight(x, y) {
    if (!layout || !Number.isFinite(x) || !Number.isFinite(y)) {
      return null;
    }
    if (x < 0 || y < 0 || x > layout.mapWidth || y > layout.mapHeight) {
      return null;
    }
    if (!layout.available) {
      return 0;
    }
    const coordinate = patchCoordFromWorld(layout, x, y);
    const entry = patches.get(coordinate.key);
    if (!entry) {
      return null;
    }
    return sampleTerrainPatchElevation(
      entry.patch,
      coordinate.patchX,
      coordinate.patchY,
      layout.vertexSpacingX,
      layout.vertexSpacingY,
    );
  }

  function portalElevation(portal) {
    const key = String(portal?.id ?? '');
    const sampled = sampleTerrainHeight(Number(portal?.x), Number(portal?.y));
    if (sampled !== null) {
      portalElevationCache.set(key, sampled);
      return sampled;
    }
    return portalElevationCache.get(key) ?? 0;
  }

  function propElevation(prop) {
    const key = String(prop?.id ?? prop?.assetId ?? '');
    const sampled = sampleTerrainHeight(Number(prop?.x), Number(prop?.y));
    if (sampled !== null) {
      propElevationCache.set(key, sampled);
      return sampled;
    }
    return propElevationCache.has(key) ? propElevationCache.get(key) : null;
  }

  function fallbackLocation() {
    const self = currentSelf();
    if (self) {
      return actorWorldPosition(self);
    }
    return {
      x: finiteNumber(Number(world?.spawn?.x), layout?.mapWidth * 0.5 || 0),
      y: finiteNumber(Number(world?.spawn?.y), layout?.mapHeight * 0.5 || 0),
    };
  }

  function actorElevation(actor, kind, location) {
    const explicit = resolveActorVerticalPosition(actor);
    if (explicit !== null) {
      return explicit;
    }
    const sampled = sampleTerrainHeight(location.x, location.y);
    if (sampled !== null) {
      elevationCache.set(actor.id, sampled);
      return sampled;
    }
    if (elevationCache.has(actor.id)) {
      return elevationCache.get(actor.id);
    }
    return sampleTerrainHeight(cameraTarget[0], cameraTarget[2])
      ?? (Number.isFinite(Number(cameraTarget[1]))
        ? cameraTarget[1] - 110 * sceneClientUnitScale
        : 0);
  }

  function computeViewProjection(target, eye) {
    const projection = mat4PerspectiveHorizontal(
      camera.fovHorizontal,
      viewportCssWidth / Math.max(1, viewportCssHeight),
      camera.near,
      camera.far,
    );
    const view = mat4LookAt(eye, target, [0, 1, 0]);
    return mat4Multiply(projection, view);
  }

  function updateCamera(deltaSeconds, timestamp = null) {
    const selfLocation = fallbackLocation();
    const selfActor = currentSelf();
    const explicitElevation = resolveActorVerticalPosition(selfActor);
    let elevation = explicitElevation;
    if (explicitElevation === null) {
      elevation = sampleTerrainHeight(selfLocation.x, selfLocation.y);
    }
    if (elevation === null) {
      elevation = elevationCache.has(selfId)
        ? elevationCache.get(selfId)
        : 0;
    }
    if (selfId !== null && explicitElevation === null) {
      elevationCache.set(selfId, elevation);
    }
    // heightOffset is the focus height above ground; the orbit collision
    // receives heightOffset=0 so the eye is pitch*distance relative to focus.
    const desiredTarget = [
      selfLocation.x,
      elevation + camera.heightOffset,
      selfLocation.y,
    ];
    const selfAirborne = Boolean(
      selfActor
      && (
        selfActor.grounded === false
        || selfActor.jumpPrediction?.grounded === false
      ),
    );
    if (!cameraFollowState) cameraFollowState = createCameraFollowState();
    if (!cameraInitialized || timestamp === null) {
      resetCameraFollow(cameraFollowState, {
        target: desiredTarget,
        at: Number.isFinite(timestamp) ? timestamp : 0,
      });
    } else {
      stepCameraFollow(cameraFollowState, {
        timestamp,
        target: desiredTarget,
        immediateAxes: selfAirborne ? [1] : [],
      });
    }
    cameraTarget = [...cameraFollowState.position];
    cameraInitialized = true;

    const collision = resolveCameraOrbitCollision({
      target: cameraTarget,
      yaw: camera.yaw,
      pitch: camera.pitch,
      distance: camera.distance,
      heightOffset: 0,
      safetyMargin: sceneDefaultCamera.collisionSafetyMargin,
      steps: 64,
      minimumDistance: Math.min(camera.near, camera.distance),
      sampleHeight: sampleTerrainHeight,
    });
    let eye = collision.eye;
    let effectiveDistance = collision.distance;
    const outdoorDesiredEyeOffset = cameraOrbitOffset(
      camera.yaw,
      camera.pitch,
      Math.max(0, camera.distance),
      0,
    );
    const outdoorDesiredEye = [
      cameraTarget[0] + outdoorDesiredEyeOffset[0],
      cameraTarget[1] + outdoorDesiredEyeOffset[1],
      cameraTarget[2] + outdoorDesiredEyeOffset[2],
    ];
    let outdoorOcclusion = inactiveOutdoorEnvironmentCameraOcclusion(
      world?.interiorScene
        ? 'interior-scene-active'
        : 'outdoor-environment-camera-inactive',
    );
    if (!world?.interiorScene) {
      const outdoorSafetyMargin = Math.max(
        0,
        Number(sceneDefaultCamera.collisionSafetyMargin) || 0,
      );
      const outdoorRay = createOutdoorEnvironmentCameraRay({
        target: cameraTarget,
        desiredEye: outdoorDesiredEye,
        safetyMargin: outdoorSafetyMargin,
      });
      const outdoorInstances =
        collectOutdoorEnvironmentCameraCollisionInstances(
          outdoorRay.extendedEye,
        );
      outdoorOcclusion = resolveOutdoorEnvironmentCameraCollision({
        target: cameraTarget,
        desiredEye: outdoorDesiredEye,
        clientUnitScale: sceneClientUnitScale,
        safetyMargin: outdoorSafetyMargin,
        instances: outdoorInstances,
      });
      if (
        outdoorOcclusion.collided
        && outdoorOcclusion.effectiveDistance < effectiveDistance
      ) {
        eye = outdoorOcclusion.eye;
        effectiveDistance = outdoorOcclusion.effectiveDistance;
      }
    }
    let interiorOcclusion = inactiveInteriorCameraOcclusion();
    if (world?.interiorScene) {
      const interiorRecord = currentInteriorSceneRecord();
      if (!interiorRecord) {
        interiorOcclusion = inactiveInteriorCameraOcclusion(
          'interior-scene-not-requested',
        );
      } else if (interiorRecord.cameraBvh) {
        const occlusion = resolveInteriorSceneCameraOrbit({
          bvh: interiorRecord.cameraBvh,
          target: cameraTarget,
          yaw: camera.yaw,
          pitch: camera.pitch,
          distance: camera.distance,
          heightOffset: 0,
          safetyMargin:
            INTERIOR_SCENE_CAMERA_SAFETY_MARGIN * sceneClientUnitScale,
          minimumDistance: Math.min(
            INTERIOR_SCENE_CAMERA_MIN_DISTANCE * sceneClientUnitScale,
            camera.distance,
          ),
        });
        interiorOcclusion = activeInteriorCameraOcclusion(
          occlusion,
          interiorRecord,
        );
        if (occlusion.collided && occlusion.distance <= collision.distance) {
          eye = occlusion.eye;
          effectiveDistance = occlusion.distance;
        }
      } else if (interiorRecord.cameraOcclusionError) {
        interiorOcclusion = {
          ...inactiveInteriorCameraOcclusion('camera-bvh-build-failed'),
          sceneId: interiorRecord.modelId ?? null,
          error: { ...interiorRecord.cameraOcclusionError },
        };
      } else {
        interiorOcclusion = {
          ...inactiveInteriorCameraOcclusion('camera-bvh-not-ready'),
          sceneId: interiorRecord.modelId ?? null,
        };
      }
    }
    lastInteriorCameraOcclusion = interiorOcclusion;
    lastOutdoorCameraOcclusion = outdoorOcclusion;
    lastCameraDistance = effectiveDistance;
    lastCameraEye = eye;
    lastViewProjection = computeViewProjection(cameraTarget, eye);
    return {
      target: [...cameraTarget],
      eye: [...eye],
      viewProjection: lastViewProjection,
    };
  }

  function prunePatchCache() {
    if (patches.size <= TERRAIN_CACHE_LIMIT) {
      return;
    }
    const candidates = Array.from(patches.values())
      .filter((entry) => !desiredKeys.has(entry.key))
      .sort((left, right) => left.lastUsed - right.lastUsed);
    while (patches.size > TERRAIN_CACHE_LIMIT && candidates.length > 0) {
      const entry = candidates.shift();
      patches.delete(entry.key);
      deleteTerrainGpuMesh(gl, entry.gpu);
    }
  }

  function terrainRenderBoundsFor(mesh, tileX, tileY) {
    if (!mesh || !layout) return null;
    return buildTerrainPatchBounds({
      originX: tileX * layout.patchWorldSizeX,
      originZ: tileY * layout.patchWorldSizeY,
      sizeX: mesh.fallback ? layout.mapWidth : layout.patchWorldSizeX,
      sizeZ: mesh.fallback ? layout.mapHeight : layout.patchWorldSizeY,
      minElevation: mesh.minElevation,
      maxElevation: mesh.maxElevation,
      tileX,
      tileY,
    });
  }

  function terrainEntryVisible(entry, planes) {
    const bounds = entry?.renderBounds;
    if (!bounds || !planes || planes.length < 24) return true;
    for (let offset = 0; offset < 24; offset += 4) {
      const x = planes[offset] >= 0 ? bounds.maxX : bounds.minX;
      const y = planes[offset + 1] >= 0 ? bounds.maxY : bounds.minY;
      const z = planes[offset + 2] >= 0 ? bounds.maxZ : bounds.minZ;
      if (
        planes[offset] * x
          + planes[offset + 1] * y
          + planes[offset + 2] * z
          + planes[offset + 3]
        < -1e-9
      ) {
        return false;
      }
    }
    return true;
  }

  function uploadPatch(entry) {
    if (contextLost) {
      entry.gpu = null;
      return;
    }
    entry.gpu = createTerrainGpuMesh(gl, entry.mesh);
  }

  function stalePatchRequestError() {
    const error = new Error('地形请求已过期');
    error.code = 'STALE_PATCH_REQUEST';
    return error;
  }

  function scheduleTerrainPreparationPump() {
    if (terrainPreparationScheduled || disposed) {
      return;
    }
    terrainPreparationScheduled = true;
    setTimeout(pumpTerrainPreparationQueue, TERRAIN_PREPARATION_YIELD_MS);
  }

  function pumpTerrainPreparationQueue() {
    terrainPreparationScheduled = false;
    if (terrainPreparationQueue.length === 0) {
      return;
    }
    const job = terrainPreparationQueue.shift();
    if (disposed || job.requestGeneration !== generation) {
      job.reject(stalePatchRequestError());
      if (terrainPreparationQueue.length > 0) {
        scheduleTerrainPreparationPump();
      }
      return;
    }
    terrainPreparationActive += 1;
    maxTerrainPreparationConcurrency = Math.max(
      maxTerrainPreparationConcurrency,
      terrainPreparationActive,
    );
    Promise.resolve()
      .then(() => job.prepare())
      .then(job.resolve, job.reject)
      .finally(() => {
        terrainPreparationActive = Math.max(
          0,
          terrainPreparationActive - 1,
        );
        if (terrainPreparationQueue.length > 0) {
          scheduleTerrainPreparationPump();
        }
      });
  }

  function enqueueTerrainPreparation(prepare, requestGeneration) {
    return new Promise((resolve, reject) => {
      terrainPreparationQueue.push({
        prepare,
        requestGeneration,
        resolve,
        reject,
      });
      scheduleTerrainPreparationPump();
    });
  }

  function rejectQueuedTerrainPreparations() {
    const queued = terrainPreparationQueue;
    terrainPreparationQueue = [];
    for (const job of queued) {
      job.reject(stalePatchRequestError());
    }
  }

  async function loadTerrainPatch(tileX, tileY, requestGeneration) {
    const key = `${tileX}:${tileY}`;
    const existing = patches.get(key);
    if (existing) {
      existing.lastUsed = ++usageCounter;
      return existing;
    }
    if (pendingPatches.has(key)) {
      return pendingPatches.get(key);
    }
    let promise;
    promise = Promise.resolve()
      .then(() => {
        if (requestGeneration !== generation || disposed) {
          throw stalePatchRequestError();
        }
        return fetchTerrainPatch(tileX, tileY);
      })
      .then(async (responseOrBuffer) => {
        const buffer = (
          responseOrBuffer instanceof ArrayBuffer
          || ArrayBuffer.isView(responseOrBuffer)
        )
          ? responseOrBuffer
          : await responseOrBuffer.arrayBuffer();
        if (requestGeneration !== generation || disposed) {
          throw stalePatchRequestError();
        }
        const entry = await enqueueTerrainPreparation(() => {
          if (requestGeneration !== generation || disposed) {
            throw stalePatchRequestError();
          }
          let patch;
          try {
            patch = decodeTerrainPatch(buffer);
          } catch (error) {
            throw new Error(
              '区域场景数据异常，请稍后重试',
              { cause: error },
            );
          }
          if (patch.tileX !== tileX || patch.tileY !== tileY) {
            throw new Error(
              '区域地形载入异常，请稍后重试',
            );
          }
          const mesh = buildTerrainPatchMesh(patch, layout);
          const prepared = {
            key,
            tileX,
            tileY,
            patch,
            mesh,
            renderBounds: terrainRenderBoundsFor(mesh, tileX, tileY),
            gpu: null,
            lastUsed: ++usageCounter,
          };
          uploadPatch(prepared);
          if (requestGeneration !== generation || disposed) {
            deleteTerrainGpuMesh(gl, prepared.gpu);
            throw stalePatchRequestError();
          }
          return prepared;
        }, requestGeneration);
        if (requestGeneration !== generation || disposed) {
          deleteTerrainGpuMesh(gl, entry.gpu);
          throw stalePatchRequestError();
        }
        patches.set(key, entry);
        prunePatchCache();
        return entry;
      })
      .finally(() => {
        if (pendingPatches.get(key) === promise) {
          pendingPatches.delete(key);
        }
      });
    pendingPatches.set(key, promise);
    return promise;
  }

  function drainPatchQueue() {
    if (!ready || contextLost || !layout?.available) {
      return;
    }
    while (
      pendingPatches.size < TERRAIN_PATCH_CONCURRENCY
      && queue.length > 0
    ) {
      const coordinate = queue.shift();
      const key = `${coordinate.tileX}:${coordinate.tileY}`;
      queuedKeys.delete(key);
      if (patches.has(key) || pendingPatches.has(key)) {
        continue;
      }
      const failedAt = failureTimes.get(key) ?? 0;
      if (Date.now() - failedAt < 10_000) {
        continue;
      }
      const requestGeneration = generation;
      loadTerrainPatch(
        coordinate.tileX,
        coordinate.tileY,
        requestGeneration,
      ).catch((error) => {
        if (error?.code !== 'STALE_PATCH_REQUEST') {
          failureTimes.set(key, Date.now());
          schedulePatchRetry();
        }
      });
    }
  }

  function schedulePatchRetry() {
    if (patchRetryTimer !== null || disposed) {
      return;
    }
    patchRetryTimer = setTimeout(() => {
      patchRetryTimer = null;
      if (ready && !contextLost && !disposed) {
        scheduleStreaming(true);
      }
    }, 10_000);
  }

  async function loadRequiredPatches(required, requestGeneration) {
    let cursor = 0;
    const worker = async () => {
      while (cursor < required.length) {
        const { tileX, tileY } = required[cursor];
        cursor += 1;
        await loadTerrainPatch(tileX, tileY, requestGeneration);
      }
    };
    const workerCount = Math.min(TERRAIN_PATCH_CONCURRENCY, required.length);
    await Promise.all(
      Array.from({ length: workerCount }, () => worker()),
    );
  }

  function scheduleStreaming(force = false, timestamp = performance.now()) {
    if (!ready || !layout?.available || contextLost) {
      return;
    }
    const now = Number.isFinite(Number(timestamp))
      ? Number(timestamp)
      : performance.now();
    if (
      !force
      && now - lastStreamingScanAt < STREAMING_SCAN_INTERVAL_MS
    ) {
      return;
    }
    lastStreamingScanAt = now;
    const selfLocation = fallbackLocation();
    const center = patchCoordFromWorld(layout, selfLocation.x, selfLocation.y);
    if (!force && center.key === lastCenterKey && queue.length > 0) {
      drainPatchQueue();
      return;
    }
    if (!force && center.key === lastCenterKey) {
      return;
    }
    lastCenterKey = center.key;
    desiredKeys = new Set();
    const coordinates = [];
    for (
      let offsetY = -TERRAIN_STREAM_RADIUS;
      offsetY <= TERRAIN_STREAM_RADIUS;
      offsetY += 1
    ) {
      for (
        let offsetX = -TERRAIN_STREAM_RADIUS;
        offsetX <= TERRAIN_STREAM_RADIUS;
        offsetX += 1
      ) {
        const tileX = center.tileX + offsetX;
        const tileY = center.tileY + offsetY;
        if (
          tileX < 0
          || tileY < 0
          || tileX >= layout.columns
          || tileY >= layout.rows
        ) {
          continue;
        }
        const key = `${tileX}:${tileY}`;
        if (desiredKeys.has(key)) continue;
        desiredKeys.add(key);
        const loaded = patches.get(key);
        if (loaded) {
          loaded.lastUsed = ++usageCounter;
          continue;
        }
        coordinates.push({
          tileX,
          tileY,
          distance: offsetX * offsetX + offsetY * offsetY,
        });
      }
    }
    coordinates.sort((left, right) => (
      left.distance - right.distance
      || left.tileY - right.tileY
      || left.tileX - right.tileX
    ));
    queue = coordinates;
    queuedKeys = new Set(coordinates.map(({ tileX, tileY }) => `${tileX}:${tileY}`));
    prunePatchCache();
    drainPatchQueue();
  }

  function clearTerrainEntries() {
    rejectQueuedTerrainPreparations();
    if (patchRetryTimer !== null) {
      clearTimeout(patchRetryTimer);
      patchRetryTimer = null;
    }
    for (const entry of patches.values()) {
      deleteTerrainGpuMesh(gl, entry.gpu);
    }
    patches = new Map();
    pendingPatches = new Map();
    queue = [];
    queuedKeys = new Set();
    desiredKeys = new Set();
    failureTimes = new Map();
    lastCenterKey = '';
    lastStreamingScanAt = Number.NEGATIVE_INFINITY;
    elevationCache.clear();
    portalElevationCache.clear();
    propElevationCache.clear();
    if (fallbackEntry?.gpu) {
      deleteTerrainGpuMesh(gl, fallbackEntry.gpu);
      fallbackEntry.gpu = null;
    }
    fallbackEntry = null;
  }

  async function enterWorld(worldInput, actorsInput = {}) {
    if (disposed) {
      throw new Error('3D 渲染器已释放');
    }
    generation += 1;
    const requestGeneration = generation;
    ready = false;
    clearTerrainEntries();
    initializeWaterRuntimeState(worldInput);
    clearActorAnimationCache({ resetStats: true });
    frameMaintenance.reset();
    gpuUploadQueue.length = 0;
    gpuUploadQueuedRecords = new WeakSet();
    gpuUploadStats.queueLength = 0;
    lastTerrainRenderStats = emptyTerrainRenderStats();
    maxTerrainPreparationConcurrency = 0;
    equipmentViewActive = false;
    cameraBeforeEquipmentView = null;
    world = worldInput;
    resetRuntimeSceneSpatialIndexes();
    preparedFrustumProjection = null;
    preparedFrustumValid = false;
    prepareClientBaseMapState(worldInput);
    prepareClientDetailState(worldInput);
    layout = terrainLayout(world);
    activePalette = skyPaletteForWorld(world);
    spawnFacingYaw = cameraYawFromSpawnHeading(
      world?.spawnHeading ?? world?.starterVillage?.spawnHeading,
    );
    const entrySelf = resolveEntryActorPosition(
      actorsInput,
      actorsInput?.selfId ?? actorsInput?.self?.id ?? null,
    );
    entryCameraFraming = resolveEntryCameraFraming(
      worldInput,
      entrySelf,
      spawnFacingYaw,
    );
    camera = { ...sceneDefaultCamera, yaw: entryCameraFraming.yaw };
    lastCameraDistance = camera.distance;
    lastInteriorCameraOcclusion = inactiveInteriorCameraOcclusion();
    lastOutdoorCameraOcclusion = inactiveOutdoorEnvironmentCameraOcclusion();
    cameraInitialized = false;
    lastViewProjection = null;
    lastFrameTimestamp = null;
    highlightedId = null;
    highlightedPortalId = null;
    actorFacingCache.clear();
    lastCharacterRenderStats = {
      total: 0,
      real: 0,
      fallback: 0,
      loading: 0,
      animated: 0,
      actions: {},
      animationFallbacks: {},
      animationErrors: {},
      dynamicColorActors: 0,
      dynamicColorGroups: 0,
      selfHiddenForCamera: 0,
      attachmentActors: 0,
      attachmentMeshes: 0,
      weaponAttachmentActors: 0,
      nonWeaponAttachmentActors: 0,
      weaponAttachmentMeshes: 0,
      nonWeaponAttachmentMeshes: 0,
      selfAttachmentMeshes: 0,
      selfAttachmentLoading: 0,
      selfAttachmentErrors: 0,
      selfEquipmentHighlight: 0,
      attachmentLoading: 0,
      attachmentLoadingByKind: {},
      attachmentErrors: {},
      attachmentErrorsByKind: {},
      attachmentBones: {},
      appearanceOverlayRequestedActors: 0,
      appearanceOverlayRequestedLayers: 0,
      appearanceOverlayActors: 0,
      appearanceOverlayLayers: 0,
      appearanceOverlayDrawCalls: 0,
      faceActors: 0,
      faceTextures: 0,
      faceLoading: 0,
      faceTextureErrors: {},
      runtimePrimitiveEvaluations: 0,
      runtimeBillboardEvaluations: 0,
      runtimePathEvaluations: 0,
      runtimeUvEvaluations: 0,
      runtimeAlphaEvaluations: 0,
      byModel: {},
      fallbackReasons: {},
    };
    lastPortalRenderStats = emptyPortalRenderStats();
    pendingPortalBlendedEntries = [];
    lastPropRenderStats = {
      total: 0,
      real: 0,
      skipped: 0,
      loading: 0,
      errors: {},
      byAsset: {},
      skipReasons: {},
    };
    pendingPropBlendedEntries = [];
    lastEnvironmentRenderStats = emptyEnvironmentRenderStats();
    pendingEnvironmentBlendedEntries = [];
    environmentPreloadCursor = 0;
    environmentPreloadPromise = null;
    environmentPreloadDiagnostics = emptyScenePreloadDiagnostics();
    lastVegetationRenderStats = emptyEnvironmentRenderStats();
    pendingVegetationBlendedEntries = [];
    vegetationPreloadCursor = 0;
    vegetationPreloadPromise = null;
    vegetationPreloadDiagnostics = emptyScenePreloadDiagnostics();
    lastScatterRenderStats = emptyEnvironmentRenderStats();
    pendingScatterBlendedEntries = [];
    scatterPreloadCursor = 0;
    scatterPreloadPromise = null;
    scatterPreloadDiagnostics = emptyScenePreloadDiagnostics();
    lastTerrainRenderStats = emptyTerrainRenderStats();
    lastInteriorSceneRenderStats = emptyInteriorSceneRenderStats();
    pendingInteriorSceneBlendedEntries = [];
    propElevationCache.clear();
    setActors(actorsInput);
    resize();

    if (!layout.available) {
      const mesh = buildFallbackTerrainMesh(layout);
      fallbackEntry = {
        key: 'fallback',
        mesh,
        renderBounds: terrainRenderBoundsFor(mesh, 0, 0),
        gpu: null,
        fallback: true,
        lastUsed: ++usageCounter,
      };
      uploadPatch(fallbackEntry);
      ready = true;
      updateCamera(0);
      await Promise.all([
        preloadCharacterAssets({
          limit: Math.min(6, CHARACTER_ASSET_PRELOAD_LIMIT),
          awaitLoads: true,
        }),
        preloadPortalModels({ awaitLoads: true }),
        preloadEnvironmentAssets({ awaitLoads: true }),
        preloadVegetationAssets({ awaitLoads: true }),
        preloadScatterAssets({ awaitLoads: true }),
        preloadVillageProps({ awaitLoads: true }),
        preloadInteriorScene({ awaitLoads: true }),
        preloadClientBaseMap({ awaitLoads: true }),
        preloadClientDetail({ awaitLoads: true }),
        preloadWaterRuntime(worldInput, requestGeneration),
      ]);
      if (requestGeneration !== generation || disposed) {
        return {
          terrainAvailable: false,
          fallback: true,
          initialPatches: 0,
          stale: true,
        };
      }
      return {
        terrainAvailable: false,
        fallback: true,
        initialPatches: 0,
      };
    }
    if (!layout.aligned) {
      throw new Error('当前地形无法按区域分块加载');
    }

    const selfLocation = fallbackLocation();
    const center = patchCoordFromWorld(layout, selfLocation.x, selfLocation.y);
    const required = [];
    const seen = new Set();
    for (
      let offsetY = -TERRAIN_READY_RADIUS;
      offsetY <= TERRAIN_READY_RADIUS;
      offsetY += 1
    ) {
      for (
        let offsetX = -TERRAIN_READY_RADIUS;
        offsetX <= TERRAIN_READY_RADIUS;
        offsetX += 1
      ) {
        const tileX = center.tileX + offsetX;
        const tileY = center.tileY + offsetY;
        if (
          tileX < 0
          || tileY < 0
          || tileX >= layout.columns
          || tileY >= layout.rows
        ) {
          continue;
        }
        const key = `${tileX}:${tileY}`;
        if (seen.has(key)) continue;
        seen.add(key);
        required.push({ tileX, tileY });
      }
    }
    await loadRequiredPatches(required, requestGeneration);
    if (requestGeneration !== generation || disposed) {
      return { terrainAvailable: true, fallback: false, stale: true };
    }
    ready = true;
    updateCamera(0);
    lastCenterKey = center.key;
    scheduleStreaming(true);
    await Promise.all([
      preloadCharacterAssets({
        limit: Math.min(6, CHARACTER_ASSET_PRELOAD_LIMIT),
        awaitLoads: true,
      }),
      preloadPortalModels({ awaitLoads: true }),
      preloadEnvironmentAssets({ awaitLoads: true }),
      preloadVegetationAssets({ awaitLoads: true }),
      preloadScatterAssets({ awaitLoads: true }),
      preloadVillageProps({ awaitLoads: true }),
      preloadInteriorScene({ awaitLoads: true }),
      preloadClientBaseMap({ awaitLoads: true }),
      preloadClientDetail({ awaitLoads: true }),
      preloadWaterRuntime(worldInput, requestGeneration),
    ]);
    if (requestGeneration !== generation || disposed) {
      return { terrainAvailable: true, fallback: false, stale: true };
    }
    return {
      terrainAvailable: true,
      fallback: false,
      initialPatches: required.length,
    };
  }

  function setActors(actorsInput = {}) {
    if (!actorsInput || typeof actorsInput !== 'object') {
      return;
    }
    if ('selfId' in actorsInput) {
      const nextSelfId = actorsInput.selfId ?? null;
      if (!Object.is(nextSelfId, selfId)) {
        selfId = nextSelfId;
        actorCollectionVersion += 1;
      }
    }
    if ('self' in actorsInput && actorsInput.self) {
      if (explicitSelf !== actorsInput.self) {
        explicitSelf = actorsInput.self;
        actorCollectionVersion += 1;
      }
    } else if ('selfId' in actorsInput) {
      if (explicitSelf !== null) {
        explicitSelf = null;
        actorCollectionVersion += 1;
      }
    }
    if ('players' in actorsInput) {
      const next = reuseActorCollection(actorsInput.players, players);
      if (next.changed) {
        players = next.map;
        actorCollectionVersion += 1;
      }
      for (const [id, actor] of players.entries()) {
        requestActorAppearanceTextures(
          actor,
          id === selfId ? 'self' : 'player',
        );
        requestActorEquipmentAttachments(actor);
      }
    }
    if (explicitSelf) {
      requestActorAppearanceTextures(explicitSelf, 'self');
      requestActorEquipmentAttachments(explicitSelf);
    }
    if ('mobs' in actorsInput) {
      const next = reuseActorCollection(actorsInput.mobs, mobs);
      if (next.changed) {
        mobs = next.map;
        actorCollectionVersion += 1;
      }
      for (const actor of mobs.values()) {
        requestActorFaceTexture(actor, 'mob');
      }
    }
  }

  function orbitBy(deltaX, deltaY) {
    if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) {
      return;
    }
    const next = orbitCameraAngles(camera, deltaX, deltaY);
    camera.yaw = next.yaw;
    camera.pitch = next.pitch;
  }

  function zoomBy(deltaPixels) {
    if (!Number.isFinite(deltaPixels)) {
      return;
    }
    camera.distance = zoomCameraDistance(
      camera.distance,
      deltaPixels,
      camera.minDistance,
      camera.maxDistance,
    );
  }

  function getCamera() {
    const interiorOcclusion = lastInteriorCameraOcclusion
      ? {
        ...lastInteriorCameraOcclusion,
        hitPoint: lastInteriorCameraOcclusion.hitPoint
          ? [...lastInteriorCameraOcclusion.hitPoint]
          : null,
        tests: lastInteriorCameraOcclusion.tests
          ? { ...lastInteriorCameraOcclusion.tests }
          : null,
        bvh: lastInteriorCameraOcclusion.bvh
          ? { ...lastInteriorCameraOcclusion.bvh }
          : null,
        error: lastInteriorCameraOcclusion.error
          ? { ...lastInteriorCameraOcclusion.error }
          : null,
      }
      : null;
    const outdoorOcclusion = lastOutdoorCameraOcclusion
      ? {
        ...lastOutdoorCameraOcclusion,
        geometrySources: [
          ...(lastOutdoorCameraOcclusion.geometrySources ?? []),
        ],
        target: lastOutdoorCameraOcclusion.target
          ? [...lastOutdoorCameraOcclusion.target]
          : null,
        desiredEye: lastOutdoorCameraOcclusion.desiredEye
          ? [...lastOutdoorCameraOcclusion.desiredEye]
          : null,
        extendedEye: lastOutdoorCameraOcclusion.extendedEye
          ? [...lastOutdoorCameraOcclusion.extendedEye]
          : null,
        rayOrigin: lastOutdoorCameraOcclusion.rayOrigin
          ? [...lastOutdoorCameraOcclusion.rayOrigin]
          : null,
        rayTarget: lastOutdoorCameraOcclusion.rayTarget
          ? [...lastOutdoorCameraOcclusion.rayTarget]
          : null,
        eye: lastOutdoorCameraOcclusion.eye
          ? [...lastOutdoorCameraOcclusion.eye]
          : null,
        hitPoint: lastOutdoorCameraOcclusion.hitPoint
          ? [...lastOutdoorCameraOcclusion.hitPoint]
          : null,
        queryWindow: lastOutdoorCameraOcclusion.queryWindow
          ? {
            ...lastOutdoorCameraOcclusion.queryWindow,
            center: [
              ...lastOutdoorCameraOcclusion.queryWindow.center,
            ],
          }
          : null,
        tests: lastOutdoorCameraOcclusion.tests
          ? { ...lastOutdoorCameraOcclusion.tests }
          : null,
        error: lastOutdoorCameraOcclusion.error
          ? { ...lastOutdoorCameraOcclusion.error }
          : null,
      }
      : null;
    return {
      yaw: camera.yaw,
      pitch: camera.pitch,
      distance: camera.distance,
      effectiveDistance: lastCameraDistance,
      heightOffset: camera.heightOffset,
      fovHorizontal: camera.fovHorizontal,
      fovY: camera.fovY,
      near: camera.near,
      far: camera.far,
      target: [...cameraTarget],
      eye: [...lastCameraEye],
      follow: cameraFollowState
        ? {
          position: [...cameraFollowState.position],
          target: [...cameraFollowState.target],
          velocity: [...cameraFollowState.velocity],
          lagDistance: cameraFollowState.lagDistance,
          snapped: cameraFollowState.snapped,
          at: cameraFollowState.at,
        }
        : null,
      interiorOcclusion,
      outdoorOcclusion,
      entryFraming: entryCameraFraming
        ? {
          ...entryCameraFraming,
          target: entryCameraFraming.target
            ? { ...entryCameraFraming.target }
            : null,
        }
        : null,
    };
  }

  function setCamera(nextCamera = {}) {
    if (Number.isFinite(nextCamera.yaw)) {
      camera.yaw = normalizeAngle(nextCamera.yaw);
    }
    if (Number.isFinite(nextCamera.pitch)) {
      camera.pitch = clampCameraPitch(nextCamera.pitch);
    }
    if (Number.isFinite(nextCamera.distance)) {
      camera.distance = clamp(
        nextCamera.distance,
        camera.minDistance,
        camera.maxDistance,
      );
    }
    if (Number.isFinite(nextCamera.heightOffset)) {
      camera.heightOffset = clamp(
        nextCamera.heightOffset,
        camera.minHeightOffset,
        camera.maxHeightOffset,
      );
    }
  }

  function focusEquipment({ yawOffset = 0 } = {}) {
    const selfItem = renderableActors().find((item) => item.kind === 'self');
    if (!selfItem) {
      return {
        active: false,
        reason: 'self-unavailable',
        camera: getCamera(),
      };
    }
    if (!equipmentViewActive) {
      cameraBeforeEquipmentView = { ...camera };
    }
    equipmentViewActive = true;
    const safeYawOffset = Number.isFinite(Number(yawOffset))
      ? Number(yawOffset)
      : 0;
    const actorYaw = actorFacing(selfItem);
    camera.distance = clamp(
      EQUIPMENT_FOCUS_SPEC.distance * sceneClientUnitScale,
      camera.minDistance,
      camera.maxDistance,
    );
    camera.pitch = clampCameraPitch(EQUIPMENT_FOCUS_SPEC.pitch);
    camera.heightOffset = clamp(
      EQUIPMENT_FOCUS_SPEC.heightOffset * sceneClientUnitScale,
      camera.minHeightOffset,
      camera.maxHeightOffset,
    );
    camera.yaw = normalizeAngle(actorYaw + Math.PI + safeYawOffset);
    lastViewProjection = null;
    return {
      active: true,
      reason: null,
      actorFacingYaw: actorYaw,
      camera: getCamera(),
    };
  }

  function resetEquipmentView() {
    if (equipmentViewActive && cameraBeforeEquipmentView) {
      camera = { ...cameraBeforeEquipmentView };
    } else {
      camera = {
        ...sceneDefaultCamera,
        yaw: entryCameraFraming?.yaw ?? spawnFacingYaw,
      };
    }
    equipmentViewActive = false;
    cameraBeforeEquipmentView = null;
    lastViewProjection = null;
    return {
      active: false,
      reason: null,
      camera: getCamera(),
    };
  }

  function equipmentViewState() {
    return {
      active: equipmentViewActive,
      spec: {
        distance: EQUIPMENT_FOCUS_SPEC.distance * sceneClientUnitScale,
        pitch: EQUIPMENT_FOCUS_SPEC.pitch,
        heightOffset:
          EQUIPMENT_FOCUS_SPEC.heightOffset * sceneClientUnitScale,
      },
      camera: getCamera(),
    };
  }

  function setHighlighted(id) {
    highlightedId = id ?? null;
  }

  function setHighlightedPortal(id) {
    highlightedPortalId = id ? String(id) : null;
  }

  function renderableActors() {
    const cache = renderableActorListCache;
    if (
      cache.revision !== actorCollectionVersion
      || cache.selfId !== selfId
      || cache.explicitSelf !== explicitSelf
      || cache.playersSize !== players.size
      || cache.mobsSize !== mobs.size
    ) {
      const entries = [];
      for (const [id, actor] of players) {
        entries.push({
          id,
          kind: id === selfId ? 'self' : 'player',
          actor,
          location: actorWorldPosition(actor),
          distance: 0,
        });
      }
      if (explicitSelf && (selfId === null || !players.has(selfId))) {
        const location = actorWorldPosition(explicitSelf);
        entries.unshift({
          id: selfId ?? explicitSelf.id ?? 'self',
          kind: 'self',
          actor: explicitSelf,
          location,
          distance: 0,
        });
      }
      for (const [id, actor] of mobs) {
        entries.push({
          id,
          kind: 'mob',
          actor,
          location: actorWorldPosition(actor),
          distance: 0,
        });
      }
      cache.entries = entries;
      cache.limitedEntries = [];
      cache.revision = actorCollectionVersion;
      cache.selfId = selfId;
      cache.explicitSelf = explicitSelf;
      cache.playersSize = players.size;
      cache.mobsSize = mobs.size;
    }
    const entries = cache.entries;
    for (const item of entries) {
      updateActorWorldPosition(item.location, item.actor);
      item.distance = Math.hypot(
        item.location.x - cameraTarget[0],
        item.location.y - cameraTarget[2],
      );
    }
    if (entries.length <= MAX_ACTOR_INSTANCES) {
      return selectRenderableActorEntries(entries, {
        limit: entries.length,
        target: cache.limitedEntries,
      });
    }
    entries.sort((left, right) => left.distance - right.distance);
    return selectRenderableActorEntries(entries, {
      target: cache.limitedEntries,
    });
  }

  function drawSky(timestamp) {
    const palette = activePalette;
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(resources.skyProgram);
    gl.bindVertexArray(resources.skyVao);
    gl.uniform2f(
      resources.skyUniforms.uResolution,
      Math.max(1, canvas.width),
      Math.max(1, canvas.height),
    );
    gl.uniform3fv(resources.skyUniforms.uSkyTop, palette.skyTop);
    gl.uniform3fv(resources.skyUniforms.uHorizon, palette.horizon);
    gl.uniform3fv(resources.skyUniforms.uGround, palette.ground);
    gl.uniform1f(
      resources.skyUniforms.uHorizonY,
      0.47 + (GAYAX_CAMERA_SPEC.pitch - camera.pitch) * 0.16,
    );
    gl.uniform1f(resources.skyUniforms.uTime, timestamp * 0.001);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
  }

  function currentInteriorSceneRecord() {
    const zoneId = resolveInteriorSceneModelId(world?.interiorScene);
    return zoneId
      ? interiorSceneModelCache.get(`z${zoneId}`) ?? null
      : null;
  }

  function hasRenderableInteriorScene() {
    const record = currentInteriorSceneRecord();
    return Boolean(
      record
      && (record.status === 'ready' || record.status === 'partial')
      && isModelGpuReady(record)
      && record.readyTextureCount > 0
    );
  }

  function clientMapActiveLayersForEntry(entry) {
    if (!entry?.renderBounds || clientBaseMapState.rects.length === 0) {
      return [];
    }
    const cached = clientMapActiveLayersByEntry.get(entry);
    if (cached) return cached;
    const ownerOnly = clientBaseMapState.layerSelectionPolicy
      === 'exact-atomic-zone-owner';
    const active = ownerOnly
      ? resolveClientMapOwnerLayerIndices(
          entry.renderBounds,
          clientBaseMapState.rects,
        )
      : resolveClientMapActiveLayerIndices(
          entry.renderBounds,
          clientBaseMapState.rects,
        );
    clientMapActiveLayersByEntry.set(entry, active);
    return active;
  }

  function drawTerrain(cameraEye, viewProjection) {
    if (!layout.available && hasRenderableInteriorScene()) {
      lastTerrainRenderStats = emptyTerrainRenderStats();
      return;
    }
    const palette = activePalette;
    gl.useProgram(resources.terrainProgram);
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.uniformMatrix4fv(
      resources.terrainUniforms.uViewProjection,
      false,
      viewProjection,
    );
    gl.uniform3fv(resources.terrainUniforms.uCameraPosition, cameraEye);
    gl.uniform3fv(resources.terrainUniforms.uSunDirection, SUN_DIRECTION);
    gl.uniform3fv(resources.terrainUniforms.uFogColor, palette.fog);
    gl.uniform1f(resources.terrainUniforms.uFogDistance, sceneFogDistance);
    const mosaicConfigured = Boolean(clientBaseMapState.mosaic);
    const mosaicActive = Boolean(
      mosaicConfigured
      && clientBaseMapState.mosaicValid
      && clientBaseMapState.mosaicTexture
    );
    const baseMapHasTexture = Boolean(
      clientBaseMapState.texture
      && (!mosaicConfigured || mosaicActive),
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(
      gl.TEXTURE_2D_ARRAY,
      baseMapHasTexture ? clientBaseMapState.texture : null,
    );
    gl.uniform1i(
      resources.terrainUniforms.uBaseMapAtlas,
      0,
    );
    if (resources.terrainUniforms.uBaseMapActiveLayerCount) {
      gl.uniform1i(
        resources.terrainUniforms.uBaseMapActiveLayerCount,
        0,
      );
    }
    if (resources.terrainUniforms.uBaseMapOwnerOnly) {
      gl.uniform1i(
        resources.terrainUniforms.uBaseMapOwnerOnly,
        !mosaicActive
        && clientBaseMapState.layerSelectionPolicy
          === 'exact-atomic-zone-owner'
          ? 1
          : 0,
      );
    }
    if (resources.terrainUniforms.uBaseMapMosaicActive) {
      gl.uniform1i(
        resources.terrainUniforms.uBaseMapMosaicActive,
        mosaicActive ? 1 : 0,
      );
    }
    if (resources.terrainUniforms.uBaseMapMosaicBounds) {
      gl.uniform4f(
        resources.terrainUniforms.uBaseMapMosaicBounds,
        ZONE_299_RUNTIME_MOSAIC_BOUNDS.minX,
        ZONE_299_RUNTIME_MOSAIC_BOUNDS.minY,
        ZONE_299_RUNTIME_MOSAIC_BOUNDS.maxX,
        ZONE_299_RUNTIME_MOSAIC_BOUNDS.maxY,
      );
    }
    if (resources.terrainUniforms.uBaseMapMosaicGrid) {
      gl.uniform2f(
        resources.terrainUniforms.uBaseMapMosaicGrid,
        ZONE_299_RUNTIME_MOSAIC_GRID.width,
        ZONE_299_RUNTIME_MOSAIC_GRID.height,
      );
    }
    if (resources.terrainUniforms.uBaseMapChunkMap) {
      gl.uniform1i(resources.terrainUniforms.uBaseMapChunkMap, 7);
    }
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(
      gl.TEXTURE_2D,
      mosaicActive ? clientBaseMapState.mosaicTexture : null,
    );
    if (resources.terrainUniforms.uBaseMapRects) {
      gl.uniform4fv(
        resources.terrainUniforms.uBaseMapRects,
        clientBaseMapState.rectData,
      );
    }
    const detailRenderReady = Boolean(
      baseMapHasTexture
      && clientDetailState.detailTexture
      && clientDetailState.dataTextureObjects,
    );
    gl.uniform1i(
      resources.terrainUniforms.uHasClientDetail,
      detailRenderReady ? 1 : 0,
    );
    if (resources.terrainUniforms.uClientDetailLayerCount) {
      gl.uniform1i(
        resources.terrainUniforms.uClientDetailLayerCount,
        detailRenderReady ? clientDetailState.layers.length : 0,
      );
    }
    gl.uniform1i(resources.terrainUniforms.uDetailTextures, 1);
    gl.uniform1i(resources.terrainUniforms.uDecalTextures, 2);
    gl.uniform1i(resources.terrainUniforms.uDetailInfo0, 3);
    gl.uniform1i(resources.terrainUniforms.uDetailInfo3, 4);
    gl.uniform1i(resources.terrainUniforms.uDetailMask, 5);
    gl.uniform1i(resources.terrainUniforms.uLightingTextures, 6);
    const detailTextures = detailRenderReady
      ? clientDetailState
      : null;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(
      gl.TEXTURE_2D_ARRAY,
      detailTextures?.detailTexture ?? null,
    );
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(
      gl.TEXTURE_2D_ARRAY,
      detailTextures?.decalTexture ?? null,
    );
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(
      gl.TEXTURE_2D_ARRAY,
      detailTextures?.dataTextureObjects?.info0 ?? null,
    );
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(
      gl.TEXTURE_2D_ARRAY,
      detailTextures?.dataTextureObjects?.info3 ?? null,
    );
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(
      gl.TEXTURE_2D_ARRAY,
      detailTextures?.dataTextureObjects?.masks ?? null,
    );
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(
      gl.TEXTURE_2D_ARRAY,
      detailTextures?.lightingTexture ?? null,
    );
    if (resources.terrainUniforms.uDecalLayerIndices) {
      const decalLayerIndices = (
        detailTextures?.decalTexture
        && detailTextures?.dataTextures?.decalLayerIndices
      )
        ? detailTextures.dataTextures.decalLayerIndices
        : CLIENT_DETAIL_EMPTY_DECAL_LAYERS;
      gl.uniform4iv(
        resources.terrainUniforms.uDecalLayerIndices,
        decalLayerIndices,
      );
    }
    if (resources.terrainUniforms.uLightingLayerIndices) {
      const lightingLayerIndices = (
        detailTextures?.lightingTexture
        && detailTextures?.dataTextures?.lightingLayerIndices
      )
        ? detailTextures.dataTextures.lightingLayerIndices
        : CLIENT_DETAIL_EMPTY_LIGHTING_LAYERS;
      gl.uniform1iv(
        resources.terrainUniforms.uLightingLayerIndices,
        lightingLayerIndices,
      );
    }

    const stats = emptyTerrainRenderStats();
    const planes = worldFrustumPlanesFor(viewProjection);
    const entries = layout.available ? patches.values() : [fallbackEntry];
    for (const entry of entries) {
      stats.total += 1;
      if (
        layout.available
        && desiredKeys.size > 0
        && !desiredKeys.has(entry?.key)
      ) {
        continue;
      }
      stats.desired += 1;
      if (!entry?.gpu) continue;
      if (entry.renderBounds) {
        stats.tested += 1;
        if (!terrainEntryVisible(entry, planes)) {
          stats.culledByFrustum += 1;
          continue;
        }
      } else {
        stats.invalidBounds += 1;
      }
      const activeBaseMapLayers = baseMapHasTexture && !mosaicActive
        ? clientMapActiveLayersForEntry(entry)
        : [];
      if (
        resources.terrainUniforms.uBaseMapActiveLayerIndices
        && activeBaseMapLayers.length > 0
      ) {
        clientBaseMapState.activeLayerScratch.fill(0);
        activeBaseMapLayers.forEach((layerIndex, index) => {
          clientBaseMapState.activeLayerScratch[index] = layerIndex;
        });
        gl.uniform1iv(
          resources.terrainUniforms.uBaseMapActiveLayerIndices,
          clientBaseMapState.activeLayerScratch,
        );
      }
      if (resources.terrainUniforms.uBaseMapActiveLayerCount) {
        gl.uniform1i(
          resources.terrainUniforms.uBaseMapActiveLayerCount,
          activeBaseMapLayers.length,
        );
      }
      gl.bindVertexArray(entry.gpu.vao);
      gl.uniform1f(
        resources.terrainUniforms.uFallback,
        entry.gpu.fallback ? 1 : 0,
      );
      gl.drawElements(
        gl.TRIANGLES,
        entry.gpu.indexCount,
        gl.UNSIGNED_SHORT,
        0,
      );
      stats.drawn += 1;
      if (entry.gpu.fallback) stats.fallbackDrawn += 1;
    }
    lastTerrainRenderStats = stats;
  }

  function drawInteriorScene(cameraEye, viewProjection) {
    const interiorScene = world?.interiorScene ?? null;
    const stats = emptyInteriorSceneRenderStats();
    pendingInteriorSceneBlendedEntries = [];
    if (!interiorScene) {
      lastInteriorSceneRenderStats = stats;
      return;
    }
    stats.total = 1;
    const record = requestInteriorSceneModel(interiorScene);
    if (record?.status === 'ready' || record?.status === 'partial') {
      queueCharacterModelGpuUpload(record, {
        kind: 'interior',
        priority: 15,
        source: 'draw',
      });
    }
    const renderData = record?.renderData ?? null;
    stats.primitives = renderData?.primitiveCount ?? 0;
    stats.batches = renderData?.batches?.length ?? 0;
    stats.drawableBatches = record?.drawableBatches ?? 0;
    stats.vertices = renderData?.vertexCount ?? 0;
    stats.triangles = renderData?.triangleCount ?? 0;
    stats.textures = record?.textureCount
      ?? renderData?.textures?.length
      ?? 0;
    stats.missingTextures = record?.missingTextures?.length ?? 0;
    for (const textureError of record?.textureErrors ?? []) {
      const code = textureError.code ?? 'ETC_ZONE_TEXTURE_UNAVAILABLE';
      stats.textureErrors[code] = (stats.textureErrors[code] ?? 0) + 1;
    }
    const renderState = resolveInteriorSceneRenderState(
      interiorScene,
      record,
    );
    if (
      renderState.mode === 'model'
      && isModelGpuReady(record)
      && record.drawableBatches > 0
    ) {
      const sourceBounds =
        interiorScene.sourceBounds ?? renderData?.bounds ?? null;
      const { placement, matrix } = buildInteriorSceneModelMatrix(
        interiorScene,
        sourceBounds,
      );
      let distanceToEye = 0;
      if (sourceBounds?.min?.length === 3 && sourceBounds?.max?.length === 3) {
        const center = [0, 1, 2].map(
          (axis) => (sourceBounds.min[axis] + sourceBounds.max[axis]) * 0.5,
        );
        const [centerX, centerY, centerZ] = center;
        const worldCenter = [
          matrix[0] * centerX + matrix[4] * centerY
            + matrix[8] * centerZ + matrix[12],
          matrix[1] * centerX + matrix[5] * centerY
            + matrix[9] * centerZ + matrix[13],
          matrix[2] * centerX + matrix[6] * centerY
            + matrix[10] * centerZ + matrix[14],
        ];
        distanceToEye = Math.hypot(
          worldCenter[0] - cameraEye[0],
          worldCenter[1] - cameraEye[1],
          worldCenter[2] - cameraEye[2],
        );
      }
      const entry = {
        gpu: record.gpu,
        transform: { matrix, highlight: 0 },
        paletteTexture: null,
        visibleGroups: null,
        appearanceTextures: null,
        appearanceColors: null,
        distanceToEye,
        interiorScene,
        placement,
      };
      const modelEntries = [entry];
      pendingInteriorSceneBlendedEntries = entryHasBlendedPass(entry)
        ? modelEntries
        : [];
      stats.real = 1;
      stats.partial = renderState.partial ? 1 : 0;
      lastInteriorSceneRenderStats = stats;

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      drawCharacterModelPass(
        modelEntries,
        false,
        cameraEye,
        viewProjection,
      );
      return;
    }
    const reason = renderState.reason ?? 'interior-scene-model-not-ready';
    stats.fallbackReasons[reason] = 1;
    if (record?.status === 'loading') {
      stats.loading = 1;
    } else {
      stats.failed = 1;
      stats.errors[reason] = 1;
    }
    lastInteriorSceneRenderStats = stats;
  }

  function drawInteriorSceneBlendedPass(cameraEye, viewProjection) {
    if (pendingInteriorSceneBlendedEntries.length === 0) return;
    const entries = pendingInteriorSceneBlendedEntries;
    pendingInteriorSceneBlendedEntries = [];
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.CULL_FACE);
    drawCharacterModelPass(entries, true, cameraEye, viewProjection);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
  }

  function sceneDrawCallCount(entries) {
    return countSceneModelDrawCalls(entries);
  }

  function worldFrustumPlanesFor(viewProjection) {
    if (!viewProjection) return null;
    if (preparedFrustumProjection !== viewProjection) {
      preparedFrustumProjection = viewProjection;
      preparedFrustumValid = Boolean(
        buildWorldFrustumPlanes(viewProjection, preparedFrustumPlanes),
      );
    }
    return preparedFrustumValid ? preparedFrustumPlanes : null;
  }

  function cachedSceneModelRenderData(
    entry,
    modelRecord,
    elevation,
    assetId,
    anchorToTerrain = false,
  ) {
    const bounds = modelRecord.renderData.bounds;
    const cached = entry.renderCache;
    if (
      cached
      && cached.modelRecord === modelRecord
      && cached.modelBounds === bounds
      && cached.elevation === elevation
      && cached.anchorToTerrain === anchorToTerrain
    ) {
      cached.entry.gpu = modelRecord.gpu;
      return cached;
    }
    const record = entry.record;
    const { placement, matrix } = buildEnvironmentModelMatrix(record, {
      elevation,
      bounds,
      recommendedScale:
        modelRecord.recommendedScale
        ?? ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
      anchorToTerrain,
    });
    const {
      center: worldCenter,
      radius: worldRadius,
    } = sceneBoundsWorldSphere(bounds, matrix);
    const transform = { matrix, highlight: 0 };
    const renderEntry = {
      gpu: modelRecord.gpu,
      transform,
      paletteTexture: null,
      visibleGroups: null,
      appearanceTextures: null,
      appearanceColors: null,
      staticBatchDraw: true,
      distanceToEye: 0,
      record,
      placement,
      assetId,
    };
    const next = {
      modelRecord,
      modelBounds: bounds,
      elevation,
      anchorToTerrain,
      placement,
      matrix,
      transform,
      entry: renderEntry,
      centerX: worldCenter[0],
      centerY: worldCenter[1],
      centerZ: worldCenter[2],
      worldRadius,
    };
    entry.renderCache = next;
    return next;
  }

  function finishSceneModelCollection({
    candidates,
    missingRequests,
    stats,
    maxInstances,
    maxOnDemandRequests,
    failedAssetIds,
  }) {
    stats.onDemandRequested = requestMissingEnvironmentModels(
      missingRequests,
      {
        hasModel: (assetId) => environmentModelCache.has(assetId),
        requestModel: requestEnvironmentModel,
        failedAssetIds,
        limit: maxOnDemandRequests,
      },
    ).length;
    const limit = Math.max(0, Math.floor(Number(maxInstances) || 0));
    if (limit > 0 && candidates.length > limit) {
      candidates.sort((left, right) => (
        left.distanceToEye - right.distanceToEye
        || left.assetId.localeCompare(right.assetId)
        || String(left.record?.instanceId ?? '').localeCompare(
          String(right.record?.instanceId ?? ''),
        )
      ));
    }
    stats.candidateCount = candidates.length;
    const selected = candidates.slice(0, limit);
    const capped = candidates.length - selected.length;
    if (capped > 0) {
      stats.skipped += capped;
      stats.cappedByBudget += capped;
      stats.skipReasons['instance-limit'] = capped;
    }
    for (const entry of selected) {
      stats.real += 1;
      const batches = entry.gpu.batches;
      if (batches.some((batch) => batch.alphaMask)) {
        stats.alphaTestInstances += 1;
      }
      if (entryHasBlendedPass(entry)) {
        stats.alphaBlendInstances += 1;
      }
      if (batches.some((batch) => batch.materialOnly)) {
        stats.materialColorInstances += 1;
      }
      const kind = String(entry.record?.kind ?? 'environment');
      stats.byKind[kind] = (stats.byKind[kind] ?? 0) + 1;
      stats.byAsset[entry.assetId] =
        (stats.byAsset[entry.assetId] ?? 0) + 1;
    }
    stats.drawCalls = sceneDrawCallCount(selected);
    return { entries: selected, stats };
  }

  function collectSceneModelEntries(records, {
    cameraEye,
    viewProjection = null,
    maxInstances,
    drawDistanceFor,
    failedAssetIds = null,
    maxOnDemandRequests = Number.MAX_SAFE_INTEGER,
    spatialIndex = null,
    maxDrawDistance = null,
    anchorToTerrain = false,
  }) {
    const indexExclusionsMatch = failedAssetIds === null
      ? spatialIndex?.excludeSource === null
      : failedAssetIds instanceof Set
        && spatialIndex?.excludeSource === failedAssetIds;
    if (
      spatialIndex
      && spatialIndex.sourceRecords === records
      && indexExclusionsMatch
      && Number.isFinite(Number(maxDrawDistance))
    ) {
      return collectSceneModelEntriesFromIndex(spatialIndex, {
        cameraEye,
        viewProjection,
        maxInstances,
        drawDistanceFor,
        maxOnDemandRequests,
        maxDrawDistance: Number(maxDrawDistance),
        anchorToTerrain,
      });
    }
    return collectSceneModelEntriesByScan(records, {
      cameraEye,
      viewProjection,
      maxInstances,
      drawDistanceFor,
      failedAssetIds,
      maxOnDemandRequests,
      anchorToTerrain,
    });
  }

  function collectSceneModelEntriesByScan(records, {
    cameraEye,
    viewProjection = null,
    maxInstances,
    drawDistanceFor,
    failedAssetIds = null,
    maxOnDemandRequests = Number.MAX_SAFE_INTEGER,
    anchorToTerrain = false,
  }) {
    const stats = emptyEnvironmentRenderStats();
    stats.total = records.length;
    const candidates = [];
    const expectedFailedAssetIds = failedAssetIds instanceof Set
      ? failedAssetIds
      : new Set(
        Array.from(failedAssetIds ?? [], (assetId) => (
          String(assetId ?? '').trim().toLowerCase()
        )).filter(Boolean),
      );
    const missingRequests = [];
    for (const record of records) {
      stats.considered += 1;
      const meta = sceneRecordMeta(record);
      const assetId = meta?.assetId ?? '';
      const x = meta?.x ?? Number.NaN;
      const y = meta?.y ?? Number.NaN;
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        stats.skipped += 1;
        stats.skipReasons['invalid-position'] =
          (stats.skipReasons['invalid-position'] ?? 0) + 1;
        continue;
      }
      if (expectedFailedAssetIds.has(assetId)) {
        stats.skipped += 1;
        stats.expectedFailedInstances += 1;
        stats.skipReasons['expected-model-failure'] =
          (stats.skipReasons['expected-model-failure'] ?? 0) + 1;
        continue;
      }
      const drawDistance = Math.max(0, Number(drawDistanceFor(record)) || 0);
      const radius = meta?.radius ?? 0;
      const horizontalDistance = Math.hypot(
        x - cameraEye[0],
        y - cameraEye[2],
      );
      if (horizontalDistance - radius > drawDistance) {
        stats.culled += 1;
        stats.culledByDistance += 1;
        continue;
      }
      const recordAnchorToTerrain = resolveAnchorToTerrainOption(
        anchorToTerrain,
        record,
      );
      const elevation = resolveSceneRecordElevation(record, x, y, {
        anchorToTerrain: recordAnchorToTerrain,
        sampleTerrain: sampleTerrainHeight,
      });
      const modelRecord = ENVIRONMENT_ASSET_ID_PATTERN.test(assetId)
        ? environmentModelCache.get(assetId) ?? null
        : null;
      if (
        !modelRecord
        && Number.isFinite(elevation)
        && ENVIRONMENT_ASSET_ID_PATTERN.test(assetId)
      ) {
        missingRequests.push({
          assetId,
          distance: Math.max(0, horizontalDistance - radius),
        });
      }
      const renderState = resolveEnvironmentRenderState(
        record,
        modelRecord,
        elevation,
      );
      if (
        renderState.mode !== 'model'
        || modelRecord?.status !== 'ready'
        || !isModelGpuReady(modelRecord)
      ) {
        stats.skipped += 1;
        if (modelRecord?.status === 'loading') stats.loading += 1;
        const reason = renderState.reason ?? 'environment-model-not-ready';
        stats.skipReasons[reason] = (stats.skipReasons[reason] ?? 0) + 1;
        if (
          modelRecord?.status === 'error'
          || renderState.reason === 'invalid-asset-id'
        ) {
          stats.errors[reason] = (stats.errors[reason] ?? 0) + 1;
        }
        continue;
      }
      queueCharacterModelGpuUpload(modelRecord, {
        kind: 'environment',
        priority: 35,
        source: 'draw',
      });
      const bounds = modelRecord.renderData.bounds;
      const { placement, matrix } = buildEnvironmentModelMatrix(record, {
        elevation,
        bounds,
        recommendedScale:
          modelRecord.recommendedScale
          ?? ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
        anchorToTerrain: recordAnchorToTerrain,
      });
      const {
        center: worldCenter,
        radius: worldRadius,
      } = sceneBoundsWorldSphere(bounds, matrix);
      const distanceToEye = Math.hypot(
        worldCenter[0] - cameraEye[0],
        worldCenter[1] - cameraEye[1],
        worldCenter[2] - cameraEye[2],
      );
      if (distanceToEye > drawDistance) {
        stats.culled += 1;
        stats.culledByDistance += 1;
        continue;
      }
      if (viewProjection) {
        stats.frustumTested += 1;
        if (
          !isWorldSphereInFrustum(
            viewProjection,
            worldCenter,
            worldRadius,
          )
        ) {
          stats.culled += 1;
          stats.culledByFrustum += 1;
          continue;
        }
      }
      candidates.push({
        gpu: modelRecord.gpu,
        transform: { matrix, highlight: 0 },
        paletteTexture: null,
        visibleGroups: null,
        appearanceTextures: null,
        appearanceColors: null,
        staticBatchDraw: true,
        distanceToEye,
        record,
        placement,
        assetId,
      });
    }
    return finishSceneModelCollection({
      candidates,
      missingRequests,
      stats,
      maxInstances,
      maxOnDemandRequests,
      failedAssetIds: expectedFailedAssetIds,
    });
  }

  function collectSceneModelEntriesFromIndex(spatialIndex, {
    cameraEye,
    viewProjection = null,
    maxInstances,
    drawDistanceFor,
    maxOnDemandRequests = Number.MAX_SAFE_INTEGER,
    maxDrawDistance,
    anchorToTerrain = false,
  }) {
    const stats = emptyEnvironmentRenderStats();
    stats.total = spatialIndex.totalCount;
    stats.considered = spatialIndex.totalCount;
    stats.spatialIndexed = true;
    stats.indexedRecordCount = spatialIndex.entryCount;
    stats.skipped = spatialIndex.invalidCount + spatialIndex.excludedCount;
    if (spatialIndex.invalidCount > 0) {
      stats.skipReasons['invalid-position'] = spatialIndex.invalidCount;
    }
    if (spatialIndex.excludedCount > 0) {
      stats.expectedFailedInstances = spatialIndex.excludedCount;
      stats.skipReasons['expected-model-failure'] =
        spatialIndex.excludedCount;
    }
    const queryStats = {};
    const nearbyEntries = querySceneSpatialIndex(spatialIndex, {
      x: cameraEye[0],
      y: cameraEye[2],
      distance: maxDrawDistance,
      stats: queryStats,
    });
    stats.queriedInstanceCount = nearbyEntries.length;
    stats.queryBucketCount = queryStats.bucketsVisited ?? 0;
    const unqueriedCount = Math.max(
      0,
      spatialIndex.entryCount - nearbyEntries.length,
    );
    stats.culled += unqueriedCount;
    stats.culledByDistance += unqueriedCount;
    const candidates = [];
    const missingRequests = [];
    const frustumPlanes = viewProjection
      ? worldFrustumPlanesFor(viewProjection)
      : null;
    for (const entry of nearbyEntries) {
      const {
        record,
        assetId,
        x,
        y,
        radius,
      } = entry;
      const drawDistance = Math.max(
        0,
        Number(drawDistanceFor(record)) || 0,
      );
      const horizontalDistance = Math.hypot(
        x - cameraEye[0],
        y - cameraEye[2],
      );
      if (horizontalDistance - radius > drawDistance) {
        stats.culled += 1;
        stats.culledByDistance += 1;
        continue;
      }
      const recordAnchorToTerrain = resolveAnchorToTerrainOption(
        anchorToTerrain,
        record,
      );
      const elevation = resolveSceneRecordElevation(record, x, y, {
        anchorToTerrain: recordAnchorToTerrain,
        sampleTerrain: sampleTerrainHeight,
      });
      const modelRecord = ENVIRONMENT_ASSET_ID_PATTERN.test(assetId)
        ? environmentModelCache.get(assetId) ?? null
        : null;
      if (
        !modelRecord
        && Number.isFinite(elevation)
        && ENVIRONMENT_ASSET_ID_PATTERN.test(assetId)
      ) {
        missingRequests.push({
          assetId,
          distance: Math.max(0, horizontalDistance - radius),
        });
      }
      const renderState = resolveEnvironmentRenderState(
        record,
        modelRecord,
        elevation,
      );
      if (
        renderState.mode !== 'model'
        || modelRecord?.status !== 'ready'
        || !isModelGpuReady(modelRecord)
      ) {
        stats.skipped += 1;
        if (modelRecord?.status === 'loading') stats.loading += 1;
        const reason = renderState.reason ?? 'environment-model-not-ready';
        stats.skipReasons[reason] = (stats.skipReasons[reason] ?? 0) + 1;
        if (
          modelRecord?.status === 'error'
          || renderState.reason === 'invalid-asset-id'
        ) {
          stats.errors[reason] = (stats.errors[reason] ?? 0) + 1;
        }
        continue;
      }
      queueCharacterModelGpuUpload(modelRecord, {
        kind: 'environment',
        priority: 35,
        source: 'draw',
      });
      const renderData = cachedSceneModelRenderData(
        entry,
        modelRecord,
        elevation,
        assetId,
        recordAnchorToTerrain,
      );
      const distanceToEye = Math.hypot(
        renderData.centerX - cameraEye[0],
        renderData.centerY - cameraEye[1],
        renderData.centerZ - cameraEye[2],
      );
      if (distanceToEye > drawDistance) {
        stats.culled += 1;
        stats.culledByDistance += 1;
        continue;
      }
      if (viewProjection) {
        stats.frustumTested += 1;
        if (
          frustumPlanes
          && !isWorldSphereInFrustumPlanes(
            frustumPlanes,
            renderData.centerX,
            renderData.centerY,
            renderData.centerZ,
            renderData.worldRadius,
          )
        ) {
          stats.culled += 1;
          stats.culledByFrustum += 1;
          continue;
        }
      }
      renderData.entry.gpu = modelRecord.gpu;
      renderData.entry.distanceToEye = distanceToEye;
      candidates.push(renderData.entry);
    }
    return finishSceneModelCollection({
      candidates,
      missingRequests,
      stats,
      maxInstances,
      maxOnDemandRequests,
      failedAssetIds: spatialIndex.excludeAssetIds,
    });
  }

  function drawSceneModelOpaque(entries, cameraEye, viewProjection) {
    if (entries.length === 0) return;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    drawCharacterModelPass(
      entries,
      false,
      cameraEye,
      viewProjection,
    );
  }

  function drawSceneModelBlended(entries, cameraEye, viewProjection) {
    if (entries.length === 0) return;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.CULL_FACE);
    drawCharacterModelPass(entries, true, cameraEye, viewProjection);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
  }

  function drawEnvironment(cameraEye, viewProjection) {
    const records = runtimeEnvironmentRecords();
    const spatialIndex = runtimeSceneSpatialIndex('environment', records);
    const placementPolicy = resolveRuntimeScenePlacementPolicy(
      world?.environmentScene,
      { defaultAnchorToTerrain: false },
    );
    pendingEnvironmentBlendedEntries = [];
    const { entries, stats } = collectSceneModelEntries(records, {
      cameraEye,
      viewProjection,
      maxInstances: ENVIRONMENT_MAX_INSTANCES,
      drawDistanceFor: () => ENVIRONMENT_DRAW_DISTANCE,
      maxDrawDistance: ENVIRONMENT_DRAW_DISTANCE,
      spatialIndex,
      anchorToTerrain: placementPolicy,
    });
    pendingEnvironmentBlendedEntries = entries
      .filter((entry) => entryHasBlendedPass(entry))
      .sort((left, right) => right.distanceToEye - left.distanceToEye);
    stats.blended = pendingEnvironmentBlendedEntries.length;
    lastEnvironmentRenderStats = stats;
    drawSceneModelOpaque(entries, cameraEye, viewProjection);
  }

  function drawEnvironmentBlendedPass(cameraEye, viewProjection) {
    if (pendingEnvironmentBlendedEntries.length === 0) return;
    const entries = pendingEnvironmentBlendedEntries;
    pendingEnvironmentBlendedEntries = [];
    drawSceneModelBlended(entries, cameraEye, viewProjection);
  }

  function drawVegetation(cameraEye, viewProjection) {
    const records = runtimeVegetationRecords();
    const spatialIndex = runtimeSceneSpatialIndex('vegetation', records);
    const placementPolicy = resolveRuntimeScenePlacementPolicy(
      world?.vegetationScene,
      { defaultAnchorToTerrain: true },
    );
    pendingVegetationBlendedEntries = [];
    const { entries, stats } = collectSceneModelEntries(records, {
      cameraEye,
      viewProjection,
      maxInstances: VEGETATION_MAX_INSTANCES,
      drawDistanceFor: (record) => (
        record?.kind === 'grass'
          ? VEGETATION_GRASS_DRAW_DISTANCE
          : VEGETATION_TREE_DRAW_DISTANCE
      ),
      maxDrawDistance: Math.max(
        VEGETATION_TREE_DRAW_DISTANCE,
        VEGETATION_GRASS_DRAW_DISTANCE,
      ),
      spatialIndex,
      anchorToTerrain: placementPolicy,
    });
    pendingVegetationBlendedEntries = entries
      .filter((entry) => entryHasBlendedPass(entry))
      .sort((left, right) => right.distanceToEye - left.distanceToEye);
    stats.blended = pendingVegetationBlendedEntries.length;
    lastVegetationRenderStats = stats;
    drawSceneModelOpaque(entries, cameraEye, viewProjection);
  }

  function drawVegetationBlendedPass(cameraEye, viewProjection) {
    if (pendingVegetationBlendedEntries.length === 0) return;
    const entries = pendingVegetationBlendedEntries;
    pendingVegetationBlendedEntries = [];
    drawSceneModelBlended(entries, cameraEye, viewProjection);
  }

  function drawScatter(cameraEye, viewProjection) {
    const records = runtimeScatterRecords();
    const failedAssetIds = runtimeScatterFailedAssetIds();
    const spatialIndex = runtimeSceneSpatialIndex(
      'scatter',
      records,
      failedAssetIds,
    );
    const placementPolicy = resolveRuntimeScenePlacementPolicy(
      runtimeScatterScene(),
      { defaultAnchorToTerrain: true },
    );
    pendingScatterBlendedEntries = [];
    const { entries, stats } = collectSceneModelEntries(records, {
      cameraEye,
      viewProjection,
      maxInstances: SCATTER_MAX_INSTANCES,
      drawDistanceFor: () => SCATTER_DRAW_DISTANCE,
      failedAssetIds,
      maxOnDemandRequests: SCATTER_ON_DEMAND_LIMIT,
      maxDrawDistance: SCATTER_DRAW_DISTANCE,
      spatialIndex,
      anchorToTerrain: placementPolicy,
    });
    pendingScatterBlendedEntries = entries
      .filter((entry) => entryHasBlendedPass(entry))
      .sort((left, right) => right.distanceToEye - left.distanceToEye);
    stats.blended = pendingScatterBlendedEntries.length;
    lastScatterRenderStats = stats;
    drawSceneModelOpaque(entries, cameraEye, viewProjection);
  }

  function drawScatterBlendedPass(cameraEye, viewProjection) {
    if (pendingScatterBlendedEntries.length === 0) return;
    const entries = pendingScatterBlendedEntries;
    pendingScatterBlendedEntries = [];
    drawSceneModelBlended(entries, cameraEye, viewProjection);
  }

  function drawVillageProps(cameraEye, viewProjection) {
    const props = Array.isArray(world?.props) ? world.props : [];
    const stats = {
      total: props.length,
      real: 0,
      skipped: 0,
      loading: 0,
      errors: {},
      byAsset: {},
      skipReasons: {},
    };
    pendingPropBlendedEntries = [];
    if (hasRuntimeEnvironmentScene()) {
      lastPropRenderStats = {
        ...stats,
        skipped: props.length,
        skipReasons: {
          'original-environment-scene-active': props.length,
        },
      };
      pendingPropBlendedEntries = [];
      return;
    }
    if (props.length === 0) {
      lastPropRenderStats = stats;
      return;
    }
    const modelEntries = [];
    for (const prop of props) {
      const assetId = String(prop?.assetId ?? '').trim().toLowerCase();
      const record = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(assetId)
        ? requestVillagePropModel(assetId)
        : null;
      if (record?.status === 'ready') {
        queueCharacterModelGpuUpload(record, {
          kind: 'village-prop',
          priority: 25,
          source: 'draw',
        });
      }
      const elevation = propElevation(prop);
      const renderState = resolveVillagePropRenderState(
        prop,
        record,
        elevation,
      );
      if (
        renderState.mode === 'model'
        && record?.status === 'ready'
        && isModelGpuReady(record)
      ) {
        const bounds = record.renderData.bounds;
        const { placement, matrix } = buildVillagePropModelMatrix(prop, {
          elevation,
          bounds,
        });
        const centerX = finiteNumber(Number(prop.x), 0);
        const centerZ = finiteNumber(Number(prop.y), 0);
        const centerY = elevation + (
          placement.groundOffset + bounds.size[1] * 0.5
        ) * placement.scale;
        const distanceToEye = Math.hypot(
          centerX - cameraEye[0],
          centerY - cameraEye[1],
          centerZ - cameraEye[2],
        );
        modelEntries.push({
          gpu: record.gpu,
          transform: { matrix, highlight: 0 },
          paletteTexture: null,
          visibleGroups: null,
          appearanceTextures: null,
          appearanceColors: null,
          distanceToEye,
          prop,
          placement,
        });
        stats.real += 1;
        stats.byAsset[assetId] = (stats.byAsset[assetId] ?? 0) + 1;
        continue;
      }
      stats.skipped += 1;
      if (record?.status === 'loading') stats.loading += 1;
      const reason = renderState.reason ?? 'model-not-ready';
      stats.skipReasons[reason] = (stats.skipReasons[reason] ?? 0) + 1;
      if (
        record?.status === 'error'
        || renderState.reason === 'invalid-asset-id'
      ) {
        stats.errors[reason] = (stats.errors[reason] ?? 0) + 1;
      }
    }
    lastPropRenderStats = stats;
    pendingPropBlendedEntries = modelEntries
      .filter((entry) => entryHasBlendedPass(entry))
      .sort((left, right) => right.distanceToEye - left.distanceToEye);

    if (modelEntries.length === 0) return;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    drawCharacterModelPass(
      modelEntries,
      false,
      cameraEye,
      viewProjection,
    );
  }

  function drawVillagePropBlendedPass(cameraEye, viewProjection) {
    if (pendingPropBlendedEntries.length === 0) return;
    const entries = pendingPropBlendedEntries;
    pendingPropBlendedEntries = [];
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.CULL_FACE);
    drawCharacterModelPass(entries, true, cameraEye, viewProjection);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
  }

  function drawPortals(cameraEye, viewProjection, timestamp) {
    const portals = Array.isArray(world?.portals)
      ? world.portals.filter(
          (portal) => portal?.visible !== false && portal?.visibleInWorld !== false,
        )
      : [];
    const stats = emptyPortalRenderStats();
    stats.total = portals.length;
    pendingPortalBlendedEntries = [];
    if (portals.length === 0) {
      lastPortalRenderStats = stats;
      return;
    }
    const modelEntries = [];
    const fallbackPortals = [];
    for (const portal of portals) {
      const modelId = resolvePortalModelId(portal);
      const record = modelId ? requestPortalModel(modelId) : null;
      const renderState = resolvePortalModelRenderState(portal, record);
      if (renderState.mode === 'blocked') {
        stats.blocked += 1;
        const reason = renderState.reason
          ?? RF_W064_PORTAL1_RUNTIME_BLOCK_REASON;
        stats.blockedReasons[reason] =
          (stats.blockedReasons[reason] ?? 0) + 1;
        continue;
      }
      const elevation = portalElevation(portal);
      if (renderState.mode === 'model' && record?.status === 'ready') {
        queueCharacterModelGpuUpload(record, {
          kind: 'portal',
          priority: 20,
          source: 'draw',
        });
        if (isModelGpuReady(record)) {
          const bounds = record.renderData.bounds;
          const { placement, matrix } = buildPortalModelMatrix({
            portal,
            elevation,
            bounds,
            runtimePlacement: record.renderData.runtimePlacement,
            clientUnitScale: sceneClientUnitScale,
          });
          const worldBounds = resolvePortalWorldBounds(
            portal,
            elevation,
            bounds,
            placement,
          );
          const center = worldBounds?.center ?? [
            finiteNumber(Number(portal.x), 0),
            elevation + bounds.size[1] * placement.scale * 0.5,
            finiteNumber(Number(portal.y), 0),
          ];
          const distanceToEye = Math.hypot(
            center[0] - cameraEye[0],
            center[1] - cameraEye[1],
            center[2] - cameraEye[2],
          );
          const cameraIntersection = portalWorldBoundsContainsPoint(
            worldBounds,
            cameraEye,
          );
          const screenFraction = resolvePortalScreenFraction(
            worldBounds,
            cameraEye,
            camera.fovHorizontal,
            camera.fovY,
          );
          if (worldBounds) {
            stats.placements.push({
              id: portal.id,
              destinationZoneId: portal.destinationZoneId ?? null,
              modelId,
              sourceScale: placement.sourceScale,
              clientUnitScale: placement.clientUnitScale,
              scale: placement.scale,
              yawRadians: placement.yawRadians,
              worldCenter: [...worldBounds.center],
              worldSize: [...worldBounds.size],
              cameraIntersection,
              distanceToEye,
              screenWidthFraction: screenFraction.widthFraction,
              screenHeightFraction: screenFraction.heightFraction,
              screenFraction: screenFraction.maxFraction,
            });
            stats.maxWorldHeight = Math.max(
              stats.maxWorldHeight,
              worldBounds.size[1],
            );
            stats.maxScreenFraction = Math.max(
              stats.maxScreenFraction,
              screenFraction.maxFraction,
            );
            if (cameraIntersection) stats.cameraIntersections += 1;
          }
          modelEntries.push({
            gpu: record.gpu,
            transform: {
              matrix,
              highlight: portal.id === highlightedPortalId ? 1 : 0,
            },
            paletteTexture: null,
            visibleGroups: null,
            appearanceTextures: null,
            appearanceColors: null,
            distanceToEye,
            portal,
            placement,
          });
          stats.real += 1;
          stats.byModel[modelId] = (stats.byModel[modelId] ?? 0) + 1;
          continue;
        }
        renderState.reason = 'portal-gpu-unavailable';
      }
      fallbackPortals.push(portal);
      stats.fallback += 1;
      if (record?.status === 'loading') stats.loading += 1;
      const reason = renderState.reason ?? 'portal-model-not-ready';
      stats.fallbackReasons[reason] = (stats.fallbackReasons[reason] ?? 0) + 1;
      if (reason !== 'model-loading') {
        stats.errors[reason] = (stats.errors[reason] ?? 0) + 1;
      }
    }
    lastPortalRenderStats = stats;
    pendingPortalBlendedEntries = modelEntries
      .filter((entry) => entryHasBlendedPass(entry))
      .sort((left, right) => right.distanceToEye - left.distanceToEye);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    if (modelEntries.length > 0) {
      drawCharacterModelPass(
        modelEntries,
        false,
        cameraEye,
        viewProjection,
      );
    }
    if (fallbackPortals.length === 0) {
      return;
    }
    const palette = activePalette;
    gl.useProgram(resources.portalProgram);
    gl.bindVertexArray(resources.portalVao);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.uniformMatrix4fv(
      resources.portalUniforms.uViewProjection,
      false,
      viewProjection,
    );
    gl.uniform3fv(resources.portalUniforms.uCameraPosition, cameraEye);
    gl.uniform3fv(resources.portalUniforms.uSunDirection, SUN_DIRECTION);
    gl.uniform3fv(resources.portalUniforms.uFogColor, palette.fog);
    gl.uniform1f(resources.portalUniforms.uFogDistance, sceneFogDistance);
    gl.uniform1f(resources.portalUniforms.uTime, timestamp * 0.001);
    for (const portal of fallbackPortals) {
      const elevation = portalElevation(portal);
      const model = buildActorModelMatrix({
        x: finiteNumber(Number(portal.x), 0),
        y: elevation,
        z: finiteNumber(Number(portal.y), 0),
        scale: sceneClientUnitScale,
      });
      gl.uniformMatrix4fv(resources.portalUniforms.uModel, false, model);
      gl.uniform3fv(
        resources.portalUniforms.uColor,
        resolvePortalAccentColor(portal),
      );
      gl.uniform1f(
        resources.portalUniforms.uHighlight,
        portal.id === highlightedPortalId ? 1 : 0,
      );
      gl.drawElements(
        gl.TRIANGLES,
        resources.portalIndexCount,
        gl.UNSIGNED_SHORT,
        0,
      );
    }
  }

  function drawPortalBlendedPass(cameraEye, viewProjection) {
    if (pendingPortalBlendedEntries.length === 0) return;
    const entries = pendingPortalBlendedEntries;
    pendingPortalBlendedEntries = [];
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.CULL_FACE);
    drawCharacterModelPass(entries, true, cameraEye, viewProjection);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
  }

  function actorHighlight(item) {
    return (
      item.kind === 'self'
        ? 0.5
        : item.actor.id === highlightedId || item.id === highlightedId
          ? 0.85
          : 0
    );
  }

  function actorFacing(item) {
    const key = `${item.kind}:${item.id}`;
    const fallback = actorFacingCache.get(key)
      ?? (item.kind === 'self' ? spawnFacingYaw : 0);
    const yaw = resolveActorFacing(item.actor, fallback);
    actorFacingCache.set(key, yaw);
    return yaw;
  }

  function fallbackReasonForActor(resolved, record) {
    if (resolved.fallbackReason) return resolved.fallbackReason;
    if (!record) return 'model-not-requested';
    if (record.status === 'loading') return 'model-loading';
    if (record.status === 'error') {
      return record.error?.code ?? 'model-load-failed';
    }
    return 'model-not-ready';
  }

  function drawProxyActors(proxyEntries, cameraEye, viewProjection) {
    if (proxyEntries.length === 0) return;
    const instanceData = resources.instanceData;
    let offset = 0;
    let count = 0;
    for (const item of proxyEntries) {
      if (count >= MAX_ACTOR_INSTANCES) break;
      const elevation = actorElevation(item.actor, item.kind, item.location);
      const color = resolveActorColor(item.actor, item.kind);
      const scale = actorProxyScale(item.actor, item.kind)
        * sceneClientUnitScale;
      instanceData[offset] = item.location.x;
      instanceData[offset + 1] = elevation;
      instanceData[offset + 2] = item.location.y;
      instanceData[offset + 3] = scale;
      instanceData[offset + 4] = color[0];
      instanceData[offset + 5] = color[1];
      instanceData[offset + 6] = color[2];
      instanceData[offset + 7] = actorHighlight(item);
      offset += 8;
      count += 1;
    }
    if (count === 0) return;

    const palette = activePalette;
    gl.useProgram(resources.actorProgram);
    gl.uniformMatrix4fv(
      resources.actorUniforms.uViewProjection,
      false,
      viewProjection,
    );
    gl.uniform3fv(resources.actorUniforms.uCameraPosition, cameraEye);
    gl.uniform3fv(resources.actorUniforms.uSunDirection, SUN_DIRECTION);
    gl.uniform3fv(resources.actorUniforms.uFogColor, palette.fog);
    gl.uniform1f(resources.actorUniforms.uFogDistance, sceneFogDistance);
    gl.bindVertexArray(resources.actorVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, resources.actorInstanceBuffer);
    gl.bufferSubData(
      gl.ARRAY_BUFFER,
      0,
      instanceData.subarray(0, count * 8),
    );
    gl.drawArraysInstanced(
      gl.TRIANGLES,
      0,
      resources.actorVertexCount,
      count,
    );
  }

  const ANIMATION_FALLBACK_CHAIN = Object.freeze({
    idle: ['idle', 'move'],
    move: ['move', 'walk', 'idle'],
    walk: ['walk', 'move', 'idle'],
    jump: ['jump', 'move', 'idle'],
    jump_idle: ['jump_idle', 'jump', 'move', 'idle'],
    attack: ['attack', 'cast', 'idle'],
    cast: ['cast', 'attack', 'idle'],
    hit: ['hit', 'attack', 'idle'],
    death: ['death', 'idle'],
  });
  const ONE_SHOT_ANIMATION_ACTIONS = new Set(['attack', 'cast', 'hit', 'jump']);

  function resolvePreparedAction(prepared, requested) {
    if (!prepared?.actions) return null;
    const candidates = ANIMATION_FALLBACK_CHAIN[requested] ?? [requested, 'idle'];
    for (const candidate of candidates) {
      if (prepared.actions[candidate]) return candidate;
    }
    return null;
  }

  function resolvePreparedEvidenceClass(prepared, action) {
    const evidenceClass = prepared?.actions?.[action]?.source?.mapping?.evidenceClass;
    return typeof evidenceClass === 'string' && evidenceClass
      ? evidenceClass
      : null;
  }

  function releaseActorAnimationCacheEntry(key, cache, reason) {
    if (!cache) return;
    if (
      cache.texture
      && typeof gl?.deleteTexture === 'function'
      && !contextLost
    ) {
      gl.deleteTexture(cache.texture);
    }
    cache.texture = null;
    cache.data = null;
    cache.lastPose = null;
    cache.lastPosePrepared = null;
    cache.poseTarget = null;
    actorAnimationCache.delete(key);
    actorAnimationCacheEvictions += 1;
    if (reason === 'ttl') {
      actorAnimationCacheTtlEvictions += 1;
    }
  }

  function pruneActorAnimationCache(timestamp, force = false) {
    const now = Number.isFinite(Number(timestamp)) ? Number(timestamp) : 0;
    const ttlScanDue = (
      force
      || now - lastActorAnimationCachePruneAt >= 5_000
    );
    if (
      !ttlScanDue
      && actorAnimationCache.size <= ACTOR_ANIMATION_CACHE_LIMIT
    ) {
      return;
    }
    lastActorAnimationCachePruneAt = now;
    if (ttlScanDue) {
      for (const [key, cache] of actorAnimationCache.entries()) {
        if (now - cache.lastUsedAt > ACTOR_ANIMATION_CACHE_TTL_MS) {
          releaseActorAnimationCacheEntry(key, cache, 'ttl');
        }
      }
    }
    let guard = actorAnimationCache.size + 1;
    while (
      actorAnimationCache.size > ACTOR_ANIMATION_CACHE_LIMIT
      && guard > 0
    ) {
      guard -= 1;
      let oldestKey = null;
      let oldestUsedAt = Number.POSITIVE_INFINITY;
      for (const [key, cache] of actorAnimationCache.entries()) {
        if (cache.lastUsedAt >= now) continue;
        if (cache.lastUsedAt < oldestUsedAt) {
          oldestKey = key;
          oldestUsedAt = cache.lastUsedAt;
        }
      }
      if (oldestKey === null) break;
      releaseActorAnimationCacheEntry(
        oldestKey,
        actorAnimationCache.get(oldestKey),
        'lru',
      );
    }
  }

  function clearActorAnimationCache({ resetStats = false } = {}) {
    for (const [key, cache] of actorAnimationCache.entries()) {
      if (
        cache.texture
        && typeof gl?.deleteTexture === 'function'
        && !contextLost
      ) {
        gl.deleteTexture(cache.texture);
      }
      actorAnimationCache.delete(key);
    }
    lastActorAnimationCachePruneAt = Number.NEGATIVE_INFINITY;
    if (resetStats) {
      actorAnimationCacheEvictions = 0;
      actorAnimationCacheTtlEvictions = 0;
    }
  }

  function ensureActorAnimationCache(key, timestamp = 0) {
    const now = Number.isFinite(Number(timestamp)) ? Number(timestamp) : 0;
    let cache = actorAnimationCache.get(key);
    if (cache) {
      cache.lastUsedAt = now;
      pruneActorAnimationCache(now);
      return cache;
    }
    cache = {
      texture: null,
      data: null,
      width: 0,
      height: 0,
      lastUsedAt: now,
      lastPoseAt: Number.NEGATIVE_INFINITY,
      lastPoseAction: null,
      lastPoseStartedAt: null,
      lastPoseSlot: null,
      lastPaletteIntervalMs: 0,
      lastPosePrepared: null,
      lastPose: null,
      poseTarget: null,
      paletteScratch: new Float32Array(16),
      palettePhaseFraction: actorAnimationPhaseFraction(key),
      state: {
        nonce: null,
        requestedRaw: null,
        explicitAction: null,
        explicitStartedAt: 0,
        explicitFromDeath: false,
        explicitActive: false,
        locomotionAction: null,
        locomotionStartedAt: 0,
        jumpPhase: null,
        jumpPhaseStartedAt: 0,
        jumpSequence: null,
      },
    };
    actorAnimationCache.set(key, cache);
    pruneActorAnimationCache(now);
    return cache;
  }

  function resolveActorPoseState(actor, prepared, timestamp, cacheKey = null) {
    const key = cacheKey ?? actor?.id;
    const cache = ensureActorAnimationCache(key, timestamp);
    const state = cache.state;
    const nonce = Number(actor?.animationNonce) || 0;
    const requestedRaw = typeof actor?.animationAction === 'string'
      && actor.animationAction
      ? actor.animationAction
      : null;

    if (state.nonce !== nonce || state.requestedRaw !== requestedRaw) {
      state.nonce = nonce;
      state.requestedRaw = requestedRaw;
      if (requestedRaw) {
        state.explicitAction = requestedRaw;
        state.explicitStartedAt = timestamp;
        state.explicitActive = true;
        state.explicitFromDeath = Boolean(actor?.dead);
      } else if (!actor?.dead) {
        state.explicitAction = null;
        state.explicitActive = false;
        state.explicitFromDeath = false;
      }
    }

    if (actor?.dead) {
      if (!state.explicitActive || state.explicitAction !== 'death') {
        state.explicitAction = 'death';
        state.explicitStartedAt = timestamp;
        state.explicitActive = true;
      }
      state.explicitFromDeath = true;
    } else if (
      state.explicitActive
      && state.explicitFromDeath
      && state.explicitAction === 'death'
    ) {
      state.explicitAction = null;
      state.explicitActive = false;
      state.explicitFromDeath = false;
    }

    if (state.explicitActive && state.explicitAction) {
      const requested = state.explicitAction;
      const resolved = resolvePreparedAction(prepared, requested);
      const elapsedMs = Math.max(0, timestamp - state.explicitStartedAt);
      const duration = resolved
        ? Number(prepared?.actions?.[resolved]?.duration) || 0
        : 0;
      const oneShot = ONE_SHOT_ANIMATION_ACTIONS.has(requested);
      if (oneShot && (!resolved || elapsedMs >= duration * 1000)) {
        state.explicitAction = null;
        state.explicitActive = false;
        state.explicitFromDeath = false;
      } else {
        return {
          action: resolved,
          elapsedSeconds: elapsedMs / 1000,
          requestedAction: requested,
          fallbackAction: resolved && resolved !== requested ? resolved : null,
          oneShot,
          locomotionActive: false,
          evidenceClass: resolvePreparedEvidenceClass(prepared, resolved),
          startedAt: state.explicitStartedAt,
          cache,
        };
      }
    }

    const jumpMotion = resolveActorJumpMotion(actor);
    const jumpDurationMs = Math.max(
      0,
      Number(prepared?.actions?.jump?.duration) || 0,
    ) * 1000 || 200;
    const jumpSequenceChanged = state.jumpSequence !== jumpMotion.jumpSeq;
    state.jumpSequence = jumpMotion.jumpSeq;
    const jumpAction = jumpMotion.grounded
      ? null
      : jumpSequenceChanged
        ? (jumpMotion.vz <= 0 ? 'jump_idle' : 'jump')
        : resolveJumpActionState({
          grounded: false,
          verticalSpeed: jumpMotion.vz,
          elapsedMs: Math.max(0, timestamp - state.jumpPhaseStartedAt),
          jumpDurationMs,
          previousAction: state.jumpPhase,
        });
    let desired;
    if (jumpAction) {
      if (state.jumpPhase !== jumpAction) {
        state.jumpPhase = jumpAction;
        state.jumpPhaseStartedAt = timestamp;
      }
      desired = jumpAction;
    } else {
      state.jumpPhase = null;
      state.jumpPhaseStartedAt = 0;
      desired = actorMovementActive(actor) ? 'move' : 'idle';
    }
    if (state.locomotionAction !== desired) {
      state.locomotionAction = desired;
      state.locomotionStartedAt = timestamp;
    }
    const resolved = resolvePreparedAction(prepared, desired);
    return {
      action: resolved,
      elapsedSeconds: Math.max(
        0,
        timestamp - state.locomotionStartedAt,
      ) / 1000,
      requestedAction: desired,
      fallbackAction: resolved && resolved !== desired ? resolved : null,
      oneShot: false,
      locomotionActive: desired !== 'idle',
      evidenceClass: resolvePreparedEvidenceClass(prepared, resolved),
      startedAt: state.locomotionStartedAt,
      cache,
    };
  }

  function ensureActorPaletteTexture(cache, width, height) {
    if (cache.texture && cache.width === width && cache.height === height) {
      return cache.texture;
    }
    if (cache.texture) gl.deleteTexture(cache.texture);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA32F,
      width,
      height,
      0,
      gl.RGBA,
      gl.FLOAT,
      null,
    );
    cache.texture = texture;
    cache.width = width;
    cache.height = height;
    cache.data = new Float32Array(width * height * 4);
    return texture;
  }

  function ensureActorPoseTarget(cache, prepared) {
    let target = cache.poseTarget;
    if (!target) {
      target = {
        worldMatrices: null,
        localMatrix: new Float32Array(16),
        pose: {},
        samplingScratch: createSkeletalSamplingScratch(),
      };
      cache.poseTarget = target;
    }
    const expectedLength = prepared?.nodes
      ? prepared.nodes.length * 16
      : 0;
    if (expectedLength > 0) {
      if (
        !(target.worldMatrices instanceof Float32Array)
        || target.worldMatrices.length !== expectedLength
      ) {
        target.worldMatrices = new Float32Array(expectedLength);
      }
    } else {
      target.worldMatrices = null;
    }
    if (
      !(target.localMatrix instanceof Float32Array)
      || target.localMatrix.length < 16
    ) {
      target.localMatrix = new Float32Array(16);
    }
    if (!target.pose || typeof target.pose !== 'object') {
      target.pose = {};
    }
    if (!target.samplingScratch) {
      target.samplingScratch = createSkeletalSamplingScratch();
    }
    return target;
  }

  function updateActorPaletteTexture(
    gpu,
    poseState,
    timestamp,
    updateOptions = {},
  ) {
    const animation = gpu?.animation;
    const prepared = animation?.prepared;
    if (
      !animation?.hasActions
      || !prepared
      || !poseState.action
      || contextLost
    ) {
      return null;
    }
    const cache = poseState.cache;
    const frameTime = Number.isFinite(timestamp) ? timestamp : 0;
    const intervalMs = actorPaletteUpdateIntervalMs(updateOptions.distance, {
      clientUnitScale: sceneClientUnitScale,
      primary: updateOptions.primary === true,
      active: updateOptions.active !== false,
    });
    const slot = actorPaletteUpdateSlot(
      frameTime,
      intervalMs,
      cache.palettePhaseFraction,
    );
    const poseChanged = (
      cache.lastPosePrepared !== prepared
      || cache.lastPoseAction !== poseState.action
      || cache.lastPoseStartedAt !== poseState.startedAt
      || cache.lastPaletteIntervalMs !== intervalMs
      || cache.lastPoseSlot !== slot
      || cache.lastPoseAt < frameTime - intervalMs * 2
    );
    if (!poseChanged && cache.texture) return cache.texture;
    const poseTarget = ensureActorPoseTarget(cache, prepared);
    const pose = poseTarget.worldMatrices
      ? buildSkeletalPoseInto(
        prepared,
        poseState.action,
        poseState.elapsedSeconds,
        poseTarget,
        { fallbackAction: null },
      )
      : buildSkeletalPose(
        prepared,
        poseState.action,
        poseState.elapsedSeconds,
        { fallbackAction: null },
      );
    const width = Math.max(4, animation.maxBoneCount * 4);
    const height = Math.max(1, animation.paletteRowCount);
    gl.activeTexture(gl.TEXTURE1);
    const texture = ensureActorPaletteTexture(cache, width, height);
    const data = cache.data;
    data.fill(0);
    const paletteSubPrimitives = gpu.paletteSubPrimitives
      ?? gpu.batches.flatMap((batch) => batch.subPrimitives);
    const populatedRows = fillActorPaletteData(
      data,
      prepared,
      pose,
      paletteSubPrimitives,
      width,
      cache.paletteScratch,
    );
    if (populatedRows === 0) {
      throw new Error('模型没有可用的蒙皮调色板');
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      width,
      height,
      gl.RGBA,
      gl.FLOAT,
      data,
    );
    cache.lastPose = pose;
    cache.lastPoseAt = frameTime;
    cache.lastPoseAction = poseState.action;
    cache.lastPoseStartedAt = poseState.startedAt;
    cache.lastPoseSlot = slot;
    cache.lastPaletteIntervalMs = intervalMs;
    cache.lastPosePrepared = prepared;
    return texture;
  }

  function drawCharacterModelPass(
    entries,
    includeBlended,
    cameraEye,
    viewProjection,
    timestamp = 0,
  ) {
    if (entries.length === 0) {
      return {
        overlayActors: 0,
        overlayLayers: 0,
        overlayDrawCalls: 0,
        runtimePrimitiveEvaluations: 0,
        runtimeBillboardEvaluations: 0,
        runtimePathEvaluations: 0,
        runtimeUvEvaluations: 0,
        runtimeAlphaEvaluations: 0,
        drawCalls: 0,
      };
    }
    const overlayEntries = new Set();
    let overlayLayers = 0;
    let overlayDrawCalls = 0;
    let runtimePrimitiveEvaluations = 0;
    let runtimeBillboardEvaluations = 0;
    let runtimePathEvaluations = 0;
    let runtimeUvEvaluations = 0;
    let runtimeAlphaEvaluations = 0;
    let drawCalls = 0;
    const palette = activePalette;
    const uniforms = resources.characterModelUniforms;
    gl.useProgram(resources.characterModelProgram);
    gl.uniformMatrix4fv(uniforms.uViewProjection, false, viewProjection);
    gl.uniform3fv(uniforms.uCameraPosition, cameraEye);
    gl.uniform3fv(uniforms.uSunDirection, SUN_DIRECTION);
    gl.uniform3fv(uniforms.uFogColor, palette.fog);
    gl.uniform1f(uniforms.uFogDistance, sceneFogDistance);
    gl.uniform3fv(uniforms.uDynamicColor, DEFAULT_ACTOR_DYNAMIC_COLOR);
    gl.uniform4fv(uniforms.uUvTransform, NIF_UV_IDENTITY_TRANSFORM);
    gl.uniform1i(uniforms.uTexture, 0);
    gl.uniform1i(uniforms.uBoneTexture, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.disable(gl.CULL_FACE);
    const drawState = {
      activeTextureUnit: 0,
      boundTexture: undefined,
      boundPalette: undefined,
      vao: undefined,
      alphaCutoff: undefined,
      alphaMask: undefined,
      alphaBlend: undefined,
      materialOpacity: undefined,
      skinned: undefined,
      paletteRow: undefined,
      dynamicColor: DEFAULT_ACTOR_DYNAMIC_COLOR,
      blendSource: undefined,
      blendDestination: undefined,
      highlight: undefined,
      modelMatrix: undefined,
      uvTransform: NIF_UV_IDENTITY_TRANSFORM,
    };
    const blendConstants = {
      ONE: gl.ONE,
      ZERO: gl.ZERO,
      SRC_COLOR: gl.SRC_COLOR,
      ONE_MINUS_SRC_COLOR: gl.ONE_MINUS_SRC_COLOR,
      DST_COLOR: gl.DST_COLOR,
      ONE_MINUS_DST_COLOR: gl.ONE_MINUS_DST_COLOR,
      SRC_ALPHA: gl.SRC_ALPHA,
      ONE_MINUS_SRC_ALPHA: gl.ONE_MINUS_SRC_ALPHA,
      DST_ALPHA: gl.DST_ALPHA,
      ONE_MINUS_DST_ALPHA: gl.ONE_MINUS_DST_ALPHA,
      SRC_ALPHA_SATURATE: gl.SRC_ALPHA_SATURATE,
    };
    const applyBlendMode = (sourceName, destinationName) => {
      const sourceValue = blendConstants[sourceName] ?? gl.SRC_ALPHA;
      const destinationValue = blendConstants[destinationName]
        ?? gl.ONE_MINUS_SRC_ALPHA;
      if (
        drawState.blendSource === sourceValue
        && drawState.blendDestination === destinationValue
      ) {
        return;
      }
      gl.blendFunc(sourceValue, destinationValue);
      drawState.blendSource = sourceValue;
      drawState.blendDestination = destinationValue;
    };
    const useTextureUnit = (unit) => {
      if (drawState.activeTextureUnit === unit) return;
      gl.activeTexture(unit === 1 ? gl.TEXTURE1 : gl.TEXTURE0);
      drawState.activeTextureUnit = unit;
    };
    const bindTexture0 = (texture) => {
      useTextureUnit(0);
      if (drawState.boundTexture === texture) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      drawState.boundTexture = texture;
    };
    const bindPalette = (texture) => {
      const value = texture ?? null;
      if (drawState.boundPalette === value) return;
      useTextureUnit(1);
      gl.bindTexture(gl.TEXTURE_2D, value);
      drawState.boundPalette = value;
    };
    const resolveBaseTexture = (batch) => {
      if (batch.baseTexture) return batch.baseTexture;
      useTextureUnit(0);
      const texture = ensureCharacterTextureGpu(batch, null, drawState);
      if (texture) batch.baseTexture = texture;
      return texture;
    };
    const applyAlphaState = (cutoff, mask, blend, opacity) => {
      if (drawState.alphaCutoff !== cutoff) {
        gl.uniform1f(uniforms.uAlphaCutoff, cutoff);
        drawState.alphaCutoff = cutoff;
      }
      if (drawState.alphaMask !== mask) {
        gl.uniform1f(uniforms.uAlphaMask, mask ? 1 : 0);
        drawState.alphaMask = mask;
      }
      if (drawState.alphaBlend !== blend) {
        gl.uniform1f(uniforms.uAlphaBlend, blend ? 1 : 0);
        drawState.alphaBlend = blend;
      }
      if (drawState.materialOpacity !== opacity) {
        gl.uniform1f(uniforms.uMaterialOpacity, opacity);
        drawState.materialOpacity = opacity;
      }
    };
    const sameColor = (left, right) => (
      left === right
      || (
        Array.isArray(left)
        && Array.isArray(right)
        && left[0] === right[0]
        && left[1] === right[1]
        && left[2] === right[2]
      )
    );
    const bindVao = (vao) => {
      if (drawState.vao === vao) return;
      gl.bindVertexArray(vao);
      drawState.vao = vao;
    };
    const bindHighlight = (highlight) => {
      if (drawState.highlight === highlight) return;
      gl.uniform1f(uniforms.uHighlight, highlight);
      drawState.highlight = highlight;
    };
    const bindModel = (matrix) => {
      if (drawState.modelMatrix === matrix) return;
      gl.uniformMatrix4fv(uniforms.uModel, false, matrix);
      drawState.modelMatrix = matrix;
    };
    const bindUvTransform = (transform) => {
      if (drawState.uvTransform === transform) return;
      gl.uniform4fv(uniforms.uUvTransform, transform);
      drawState.uvTransform = transform;
    };
    for (const entry of entries) {
      const {
        gpu,
        transform,
        paletteTexture,
        visibleGroups,
        appearanceTextures,
        appearanceColors,
        faceTexture,
      } = entry;
      const staticBatchDraw = canBatchStaticSceneEntry(entry);
      const runtimeAnimationIndex = entry.runtimeAnimationIndex
        ?? entry.record?.runtimeAnimationIndex
        ?? entry.gpu?.runtimeAnimationIndex
        ?? null;
      bindModel(transform.matrix);
      bindHighlight(transform.highlight);
      bindUvTransform(NIF_UV_IDENTITY_TRANSFORM);
      bindPalette(paletteTexture);
      for (const batch of gpu.batches) {
        const batchBlended = Boolean(batch.alphaBlend);
        const basePassMatches = batchBlended === includeBlended;
        const baseCutoff = Number.isFinite(Number(batch.alphaCutoff))
          ? Number(batch.alphaCutoff)
          : 0;
        const baseMask = Boolean(batch.alphaMask);
        const baseOpacity = Number.isFinite(Number(batch.materialOpacity))
          ? Number(batch.materialOpacity)
          : 1;
        if (staticBatchDraw) {
          if (!basePassMatches) continue;
          const baseTexture = resolveBaseTexture(batch);
          if (!baseTexture) continue;
          applyAlphaState(
            baseCutoff,
            baseMask,
            batchBlended,
            baseOpacity,
          );
          if (includeBlended) {
            applyBlendMode(
              batch.blendSource,
              batch.blendDestination,
            );
          }
          bindVao(batch.vao);
          if (drawState.skinned !== 0) {
            gl.uniform1f(uniforms.uSkinned, 0);
            drawState.skinned = 0;
          }
          if (drawState.paletteRow !== 0) {
            gl.uniform1i(uniforms.uPaletteRow, 0);
            drawState.paletteRow = 0;
          }
          const materialDynamicColor = batch.materialOnly
            ? batch.materialColor ?? batch.texture?.materialColor ?? [1, 1, 1]
            : DEFAULT_ACTOR_DYNAMIC_COLOR;
          if (!sameColor(drawState.dynamicColor, materialDynamicColor)) {
            gl.uniform3fv(
              uniforms.uDynamicColor,
              materialDynamicColor,
            );
            drawState.dynamicColor = materialDynamicColor;
          }
          bindTexture0(baseTexture);
          gl.drawElements(
            gl.TRIANGLES,
            batch.indexCount,
            gl.UNSIGNED_SHORT,
            0,
          );
          drawCalls += 1;
          continue;
        }
        if (
          !includeBlended
          && !basePassMatches
        ) {
          continue;
        }
        if (
          includeBlended
          && !basePassMatches
          && (
            !appearanceTextures
            || typeof appearanceTextures.get !== 'function'
            || appearanceTextures.size === 0
          )
        ) {
          continue;
        }
        const baseTexture = resolveBaseTexture(batch);
        if (!baseTexture && !includeBlended) continue;
        for (const sub of batch.subPrimitives ?? []) {
          if (
            visibleGroups
            && !visibleGroups.has(sub.group)
            && !visibleGroups.has(sub.name)
          ) {
            continue;
          }
          useTextureUnit(0);
          const overrideTexture = includeBlended
            ? appearanceTextures?.get(sub.group)
              ?? appearanceTextures?.get(sub.name)
              ?? null
            : null;
          const overlayTexture = overrideTexture
            ? ensureCharacterTextureGpu(
              batch,
              overrideTexture,
              drawState,
            )
            : null;
          let effectiveBaseTexture = baseTexture;
          if (sub.isFaceMaterial && faceTexture) {
            if (basePassMatches) {
              effectiveBaseTexture = ensureCharacterTextureGpu(
                batch,
                faceTexture,
                drawState,
              );
              if (!effectiveBaseTexture) continue;
            }
          }
          const baseDrawTexture = basePassMatches
            ? effectiveBaseTexture ?? null
            : null;
          const overlayDrawTexture = includeBlended
            && overlayTexture
            && overlayTexture !== baseDrawTexture
            ? overlayTexture
            : null;
          if (!baseDrawTexture && !overlayDrawTexture) continue;
          const runtimeResult = (
            runtimeAnimationIndex
            && sub.runtime
          )
            ? evaluateNifPrimitiveRuntime(
              runtimeAnimationIndex,
              sub.runtime,
              timestamp * 0.001,
              transform.matrix,
              cameraEye,
            )
            : null;
          bindModel(runtimeResult?.modelMatrix ?? transform.matrix);
          bindUvTransform(
            runtimeResult?.uvTransform ?? NIF_UV_IDENTITY_TRANSFORM,
          );
          const subOpacity = Number.isFinite(Number(sub.materialOpacity))
            ? Number(sub.materialOpacity)
            : baseOpacity;
          const effectiveOpacity = runtimeResult?.opacity ?? subOpacity;
          const skinned = Boolean(
            sub.skinned
            && paletteTexture
            && gpu.animation?.hasActions,
          );
          const skinnedValue = skinned ? 1 : 0;
          if (drawState.skinned !== skinnedValue) {
            gl.uniform1f(uniforms.uSkinned, skinnedValue);
            drawState.skinned = skinnedValue;
          }
          const paletteRow = sub.paletteRow ?? 0;
          if (drawState.paletteRow !== paletteRow) {
            gl.uniform1i(uniforms.uPaletteRow, paletteRow);
            drawState.paletteRow = paletteRow;
          }
          const dynamicColor = appearanceColors?.get(sub.group)?.rgb
            ?? appearanceColors?.get(sub.name)?.rgb
            ?? (
              batch.materialOnly
                ? sub.materialColor ?? batch.materialColor
                : DEFAULT_ACTOR_DYNAMIC_COLOR
            );
          if (!sameColor(drawState.dynamicColor, dynamicColor)) {
            gl.uniform3fv(uniforms.uDynamicColor, dynamicColor);
            drawState.dynamicColor = dynamicColor;
          }
          bindVao(batch.vao);
          if (baseDrawTexture) {
            applyAlphaState(
              baseCutoff,
              baseMask,
              batchBlended,
              effectiveOpacity,
            );
            if (includeBlended) {
              applyBlendMode(
                sub.blendSource ?? batch.blendSource,
                sub.blendDestination ?? batch.blendDestination,
              );
            }
            bindTexture0(baseDrawTexture);
            gl.drawElements(
              gl.TRIANGLES,
              sub.indexCount,
              gl.UNSIGNED_SHORT,
              sub.indexOffset * 2,
            );
            drawCalls += 1;
          }
          if (overlayDrawTexture) {
            applyAlphaState(
              CHARACTER_MODEL_OVERLAY_ALPHA_STATE.cutoff,
              CHARACTER_MODEL_OVERLAY_ALPHA_STATE.mask,
              CHARACTER_MODEL_OVERLAY_ALPHA_STATE.blend,
              CHARACTER_MODEL_OVERLAY_ALPHA_STATE.opacity,
            );
            if (includeBlended) {
              applyBlendMode('SRC_ALPHA', 'ONE_MINUS_SRC_ALPHA');
            }
            bindTexture0(overlayDrawTexture);
            overlayEntries.add(entry);
            overlayLayers += 1;
            overlayDrawCalls += 1;
            gl.drawElements(
              gl.TRIANGLES,
              sub.indexCount,
              gl.UNSIGNED_SHORT,
              sub.indexOffset * 2,
            );
            drawCalls += 1;
          }
          if (runtimeResult) {
            runtimePrimitiveEvaluations += 1;
            if (runtimeResult.isBillboard) runtimeBillboardEvaluations += 1;
            runtimePathEvaluations += runtimeResult.pathResults?.length ?? 0;
            if (runtimeResult.uvResult) runtimeUvEvaluations += 1;
            if (runtimeResult.alphaResult) runtimeAlphaEvaluations += 1;
          }
        }
      }
    }
    gl.disable(gl.CULL_FACE);
    return {
      overlayActors: overlayEntries.size,
      overlayLayers,
      overlayDrawCalls,
      runtimePrimitiveEvaluations,
      runtimeBillboardEvaluations,
      runtimePathEvaluations,
      runtimeUvEvaluations,
      runtimeAlphaEvaluations,
      drawCalls,
    };
  }

  function drawActors(cameraEye, viewProjection, timestamp) {
    const actors = renderableActors();
    const drawDistance = characterAssetViewDistance(sceneClientUnitScale);
    const frameDetail = {
      considered: actors.length,
      drawCandidates: 0,
      poseUpdates: 0,
      poseUpdateMs: 0,
      poseBudgetDeferred: 0,
      paletteChanged: 0,
      mainPassMs: 0,
      blendedPassMs: 0,
      attachmentEntries: 0,
      mainDrawCalls: 0,
      blendedDrawCalls: 0,
    };
    lastActorFrameDetail = frameDetail;
    const stats = {
      total: 0,
      considered: actors.length,
      culledByDistance: 0,
      culledByFrustum: 0,
      real: 0,
      fallback: 0,
      loading: 0,
      animated: 0,
      actions: {},
      animationFallbacks: {},
      animationErrors: {},
      dynamicColorActors: 0,
      dynamicColorGroups: 0,
      selfHiddenForCamera: 0,
      attachmentActors: 0,
      attachmentMeshes: 0,
      weaponAttachmentActors: 0,
      nonWeaponAttachmentActors: 0,
      weaponAttachmentMeshes: 0,
      nonWeaponAttachmentMeshes: 0,
      selfAttachmentMeshes: 0,
      selfAttachmentLoading: 0,
      selfAttachmentErrors: 0,
      selfEquipmentHighlight: 0,
      attachmentLoading: 0,
      attachmentLoadingByKind: {},
      attachmentErrors: {},
      attachmentErrorsByKind: {},
      attachmentBones: {},
      appearanceOverlayRequestedActors: 0,
      appearanceOverlayRequestedLayers: 0,
      appearanceOverlayActors: 0,
      appearanceOverlayLayers: 0,
      appearanceOverlayDrawCalls: 0,
      faceActors: 0,
      faceTextures: 0,
      faceLoading: 0,
      faceTextureErrors: {},
      runtimePrimitiveEvaluations: 0,
      runtimeBillboardEvaluations: 0,
      runtimePathEvaluations: 0,
      runtimeUvEvaluations: 0,
      runtimeAlphaEvaluations: 0,
      byModel: {},
      fallbackReasons: {},
    };
    if (actors.length === 0) {
      lastCharacterRenderStats = stats;
      return;
    }
    const drawCandidates = [];
    for (const item of actors) {
      const isMandatory = item.kind === 'self'
        || item.actor.id === highlightedId
        || item.id === highlightedId;
      if (!isMandatory && item.distance > drawDistance) {
        stats.culledByDistance += 1;
        continue;
      }
      const elevation = actorElevation(item.actor, item.kind, item.location);
      const resolved = resolveActorModel(item.actor, item.kind);
      const record = resolved.id ? characterModelCache.get(resolved.id) : null;
      const realBounds = record?.status === 'ready'
        ? record.renderData?.bounds
        : null;
      const scale = realBounds
        ? actorModelScale(item.actor, item.kind, realBounds) * sceneClientUnitScale
        : actorProxyScale(item.actor, item.kind) * sceneClientUnitScale;
      const modelHeight = realBounds
        ? Math.max(8 * sceneClientUnitScale, realBounds.size[1] * scale)
        : ACTOR_HEAD_HEIGHT * scale;
      const modelRadius = realBounds
        ? Math.max(
          modelHeight * 0.5,
          realBounds.size[0] * scale * 0.65,
          realBounds.size[2] * scale * 0.65,
        )
        : modelHeight * 0.65;
      const center = [
        item.location.x,
        elevation + modelHeight * 0.5,
        item.location.y,
      ];
      if (
        !isMandatory
        && !isWorldSphereInFrustum(viewProjection, center, modelRadius)
      ) {
        stats.culledByFrustum += 1;
        continue;
      }
      drawCandidates.push({
        ...item,
        elevation,
        resolved,
        posePriority: item.kind === 'self'
          ? 0
          : highlightedId && (
            item.actor.id === highlightedId || item.id === highlightedId
          )
            ? 1
            : 2,
      });
    }
    stats.total = drawCandidates.length;
    if (highlightedId) {
      drawCandidates.sort((left, right) => (
        left.posePriority - right.posePriority
        || left.distance - right.distance
      ));
    }
    requestMissingActorModels(drawCandidates, {
      hasModel: (id) => characterModelCache.has(id),
      requestModel: requestCharacterModel,
    });
    const proxyEntries = [];
    const realEntries = [];
    const attachmentEntries = [];
    const faceRecordsByFile = new Map();
    let poseUpdatesRemaining = ACTOR_POSE_UPDATES_PER_FRAME;
    for (const item of drawCandidates) {
      if (realEntries.length + proxyEntries.length >= MAX_ACTOR_INSTANCES) {
        break;
      }
      const resolved = item.resolved;
      const record = resolved.id ? characterModelCache.get(resolved.id) : null;
      if (record?.status === 'ready') {
        queueCharacterModelGpuUpload(record, {
          kind: 'character',
          priority: 10,
          source: 'draw',
        });
      }
      if (record?.status === 'ready' && isModelGpuReady(record)) {
        const bounds = record.renderData.bounds;
        const elevation = item.elevation;
        const scale = actorModelScale(item.actor, item.kind, bounds)
          * sceneClientUnitScale;
        const yaw = actorFacing(item);
        const highlight = actorHighlight(item);
        const matrix = buildActorModelMatrix({
          x: item.location.x,
          y: elevation,
          z: item.location.y,
          yaw,
          scale,
          groundOffset: -bounds.min[1],
        });
        const distanceToEye = Math.hypot(
          item.location.x - cameraEye[0],
          elevation + bounds.size[1] * scale * 0.5 - cameraEye[1],
          item.location.y - cameraEye[2],
        );
        if (
          item.kind === 'self'
          && world?.interiorScene
          && distanceToEye
            < INTERIOR_SCENE_SELF_HIDE_DISTANCE_CLIENT_UNITS
              * sceneClientUnitScale
        ) {
          stats.selfHiddenForCamera += 1;
          continue;
        }
        const animationKey = `${item.kind}:${item.id}`;
        const poseState = resolveActorPoseState(
          item.actor,
          record.animationPrepared,
          timestamp,
          animationKey,
        );
        let paletteTexture = null;
        let poseUpdateDeferred = false;
        if (record.gpu?.animation?.hasActions && poseState.action) {
          if (poseUpdatesRemaining > 0) {
            const previousPoseAt = poseState.cache.lastPoseAt;
            const poseUpdateStartedAt = performance.now();
            let poseBudgetConsumed = false;
            const animationActive = (
              poseState.oneShot
              || poseState.locomotionActive
              || poseState.cache.state.explicitActive
              || actorMovementActive(item.actor)
            );
            try {
              paletteTexture = updateActorPaletteTexture(
                record.gpu,
                poseState,
                timestamp,
                {
                  distance: distanceToEye,
                  primary: item.kind === 'self' || highlight > 0.5,
                  active: animationActive,
                },
              );
            } catch (error) {
              const message = error?.message || String(error);
              stats.animationErrors[message] = (
                stats.animationErrors[message] ?? 0
              ) + 1;
              poseUpdatesRemaining -= 1;
              frameDetail.poseUpdates += 1;
              poseBudgetConsumed = true;
            }
            frameDetail.poseUpdateMs += performance.now() - poseUpdateStartedAt;
            if (
              !poseBudgetConsumed
              && poseState.cache.lastPoseAt !== previousPoseAt
            ) {
              poseUpdatesRemaining -= 1;
              frameDetail.poseUpdates += 1;
              frameDetail.paletteChanged += 1;
            }
          } else {
            paletteTexture = poseState.cache.texture ?? null;
            poseUpdateDeferred = poseState.cache.lastPose === null;
            frameDetail.poseBudgetDeferred += 1;
          }
        }
        let poseWorldMatrices = poseState.cache.lastPose?.worldMatrices ?? null;
        if (
          !poseWorldMatrices
          && record.animationPrepared
          && !poseUpdateDeferred
        ) {
          try {
            const poseTarget = ensureActorPoseTarget(
              poseState.cache,
              record.animationPrepared,
            );
            const pose = poseTarget.worldMatrices
              ? buildSkeletalPoseInto(
                record.animationPrepared,
                poseState.action,
                poseState.elapsedSeconds,
                poseTarget,
                { fallbackAction: null },
              )
              : buildSkeletalPose(
                record.animationPrepared,
                poseState.action,
                poseState.elapsedSeconds,
                { fallbackAction: null },
              );
            poseState.cache.lastPose = pose;
            poseState.cache.lastPoseAt = timestamp;
            poseState.cache.lastPoseAction = poseState.action;
            poseState.cache.lastPoseStartedAt = poseState.startedAt;
            poseState.cache.lastPosePrepared = record.animationPrepared;
            poseWorldMatrices = pose.worldMatrices;
          } catch (error) {
            const message = error?.message || String(error);
            stats.animationErrors[message] = (
              stats.animationErrors[message] ?? 0
            ) + 1;
          }
        }
        if (paletteTexture && poseState.action) {
          stats.animated += 1;
          stats.actions[poseState.action] = (
            stats.actions[poseState.action] ?? 0
          ) + 1;
        }
        if (poseState.fallbackAction) {
          const fallbackKey = `${poseState.requestedAction}->${poseState.fallbackAction}`;
          stats.animationFallbacks[fallbackKey] = (
            stats.animationFallbacks[fallbackKey] ?? 0
          ) + 1;
        }
        if (
          poseState.requestedAction === 'jump'
          || poseState.requestedAction === 'jump_idle'
        ) {
          const evidenceKey = [
            `${poseState.requestedAction}->${poseState.action ?? 'none'}`,
            poseState.fallbackAction ? 'fallback' : 'mapping',
            poseState.evidenceClass ?? (
              poseState.fallbackAction ? 'unavailable' : 'B-inferred'
            ),
          ].join(':');
          stats.animationFallbacks[evidenceKey] = (
            stats.animationFallbacks[evidenceKey] ?? 0
          ) + 1;
        }
        const appearanceResolution = actorRenderCache.resolveAppearance(
          item.actor,
          item.kind,
        );
        const appearanceColors = actorRenderCache.resolveDynamicColors(
          item.actor,
          item.kind,
          appearanceResolution.state,
        );
        if (appearanceColors.size > 0) {
          stats.dynamicColorActors += 1;
          stats.dynamicColorGroups += appearanceColors.size;
        }
        const appearanceRequest = requestActorAppearanceTextures(
          item.actor,
          item.kind,
          appearanceResolution,
        );
        const faceTexture = appearanceRequest.faceTexture;
        if (faceTexture) {
          stats.faceActors += 1;
          if (!faceRecordsByFile.has(faceTexture.fileName)) {
            faceRecordsByFile.set(
              faceTexture.fileName,
              appearanceRequest.record,
            );
          }
        }
        const appearanceTextures = appearanceRequest.textures;
        if (appearanceTextures.size > 0) {
          stats.appearanceOverlayRequestedActors += 1;
          stats.appearanceOverlayRequestedLayers += appearanceTextures.size;
        }
        realEntries.push({
          item,
          record,
          gpu: record.gpu,
          visibleGroups: actorRenderCache.resolveVisibleGroups(
            item.actor,
            record.renderData,
            item.kind,
            appearanceResolution.state,
          ),
          appearanceTextures,
          appearanceColors,
          faceTexture,
          transform: { matrix, highlight },
          paletteTexture,
          distanceToEye,
        });
        let actorHasReadyWeapon = false;
        let actorHasReadyNonWeapon = false;
        const attachmentResolution = actorRenderCache
          .resolveActorEquipmentAttachments(item.actor);
        for (const attachment of attachmentResolution.attachments) {
          const attachmentKind = attachment.attachmentKind === 'nonWeapon'
            ? 'nonWeapon'
            : 'weapon';
          const equipmentRecord = requestEquipmentMesh(attachment);
          if (equipmentRecord.status === 'loading') {
            stats.attachmentLoading += 1;
            if (item.kind === 'self') stats.selfAttachmentLoading += 1;
            stats.attachmentLoadingByKind[attachmentKind] = (
              stats.attachmentLoadingByKind[attachmentKind] ?? 0
            ) + 1;
            continue;
          }
          if (equipmentRecord.status === 'error') {
            const errorKey = equipmentRecord.error?.code
              ?? 'EQUIPMENT_MESH_ERROR';
            stats.attachmentErrors[errorKey] = (
              stats.attachmentErrors[errorKey] ?? 0
            ) + 1;
            if (item.kind === 'self') stats.selfAttachmentErrors += 1;
            const kindErrors = stats.attachmentErrorsByKind[attachmentKind]
              ?? {};
            kindErrors[errorKey] = (kindErrors[errorKey] ?? 0) + 1;
            stats.attachmentErrorsByKind[attachmentKind] = kindErrors;
            continue;
          }
          if (equipmentRecord.status !== 'ready') continue;
          queueCharacterModelGpuUpload(equipmentRecord, {
            kind: 'equipment',
            priority: 10,
            source: 'draw',
          });
          if (!isModelGpuReady(equipmentRecord)) continue;
          const attachmentMatrix = poseWorldMatrices
            ? buildWeaponAttachmentMatrix(
              matrix,
              record.animationPrepared,
              poseWorldMatrices,
              attachment.boneName,
            )
            : null;
          if (!attachmentMatrix) {
            const errorKey = attachmentKind === 'weapon'
              ? `WEAPON_ATTACHMENT_BONE_UNRESOLVED:${attachment.boneName}`
              : `NON_WEAPON_ATTACHMENT_BONE_UNRESOLVED:${attachment.boneName}`;
            stats.attachmentErrors[errorKey] = (
              stats.attachmentErrors[errorKey] ?? 0
            ) + 1;
            if (item.kind === 'self') stats.selfAttachmentErrors += 1;
            const kindErrors = stats.attachmentErrorsByKind[attachmentKind]
              ?? {};
            kindErrors[errorKey] = (kindErrors[errorKey] ?? 0) + 1;
            stats.attachmentErrorsByKind[attachmentKind] = kindErrors;
            continue;
          }
          const attachmentBounds = equipmentRecord.renderData.bounds;
          const attachmentCenter = [
            (attachmentBounds.min[0] + attachmentBounds.max[0]) * 0.5,
            (attachmentBounds.min[1] + attachmentBounds.max[1]) * 0.5,
            (attachmentBounds.min[2] + attachmentBounds.max[2]) * 0.5,
          ];
          const attachmentWorldX =
            attachmentMatrix[0] * attachmentCenter[0]
            + attachmentMatrix[4] * attachmentCenter[1]
            + attachmentMatrix[8] * attachmentCenter[2]
            + attachmentMatrix[12];
          const attachmentWorldY =
            attachmentMatrix[1] * attachmentCenter[0]
            + attachmentMatrix[5] * attachmentCenter[1]
            + attachmentMatrix[9] * attachmentCenter[2]
            + attachmentMatrix[13];
          const attachmentWorldZ =
            attachmentMatrix[2] * attachmentCenter[0]
            + attachmentMatrix[6] * attachmentCenter[1]
            + attachmentMatrix[10] * attachmentCenter[2]
            + attachmentMatrix[14];
          const attachmentDistanceToEye = Math.hypot(
            attachmentWorldX - cameraEye[0],
            attachmentWorldY - cameraEye[1],
            attachmentWorldZ - cameraEye[2],
          );
          attachmentEntries.push({
            item,
            record: equipmentRecord,
            gpu: equipmentRecord.gpu,
            runtimeAnimationIndex: equipmentRecord.runtimeAnimationIndex ?? null,
            visibleGroups: null,
            appearanceTextures: null,
            appearanceColors: null,
            transform: {
              matrix: attachmentMatrix,
              highlight: item.kind === 'self'
                ? Math.max(
                  highlight,
                  equipmentViewActive ? 0.82 : 0.64,
                )
                : highlight,
            },
            paletteTexture: null,
            distanceToEye: attachmentDistanceToEye,
            attachmentKind,
          });
          stats.attachmentMeshes += 1;
          if (item.kind === 'self') stats.selfAttachmentMeshes += 1;
          if (item.kind === 'self') {
            stats.selfEquipmentHighlight = equipmentViewActive ? 0.82 : 0.64;
          }
          if (attachmentKind === 'nonWeapon') {
            actorHasReadyNonWeapon = true;
            stats.nonWeaponAttachmentMeshes += 1;
          } else {
            actorHasReadyWeapon = true;
            stats.weaponAttachmentMeshes += 1;
          }
          stats.attachmentBones[attachment.boneName] = (
            stats.attachmentBones[attachment.boneName] ?? 0
          ) + 1;
        }
        if (actorHasReadyWeapon) {
          stats.weaponAttachmentActors += 1;
        }
        if (actorHasReadyNonWeapon) {
          stats.nonWeaponAttachmentActors += 1;
        }
        if (actorHasReadyWeapon || actorHasReadyNonWeapon) {
          stats.attachmentActors += 1;
        }
        stats.real += 1;
        stats.byModel[resolved.id] = (stats.byModel[resolved.id] ?? 0) + 1;
      } else {
        const reason = fallbackReasonForActor(resolved, record);
        proxyEntries.push(item);
        stats.fallback += 1;
        if (record?.status === 'loading') stats.loading += 1;
        stats.fallbackReasons[reason] = (stats.fallbackReasons[reason] ?? 0) + 1;
      }
    }
    for (const record of faceRecordsByFile.values()) {
      if (record?.status === 'ready') {
        stats.faceTextures += 1;
      } else if (record?.status === 'error') {
        const errorKey = record.error?.code
          ?? 'CHARACTER_FACE_TEXTURE_ERROR';
        stats.faceTextureErrors[errorKey] = (
          stats.faceTextureErrors[errorKey] ?? 0
        ) + 1;
      } else {
        stats.faceLoading += 1;
      }
    }
    frameDetail.drawCandidates = drawCandidates.length;
    frameDetail.attachmentEntries = attachmentEntries.length;
    lastCharacterRenderStats = stats;

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    drawProxyActors(proxyEntries, cameraEye, viewProjection);
    const characterEntries = [...realEntries, ...attachmentEntries];
    const mainPassStartedAt = performance.now();
    const mainPassStats = drawCharacterModelPass(
      characterEntries,
      false,
      cameraEye,
      viewProjection,
      timestamp,
    );
    frameDetail.mainPassMs = performance.now() - mainPassStartedAt;
    frameDetail.mainDrawCalls = mainPassStats.drawCalls;
    stats.runtimePrimitiveEvaluations +=
      mainPassStats.runtimePrimitiveEvaluations;
    stats.runtimeBillboardEvaluations +=
      mainPassStats.runtimeBillboardEvaluations;
    stats.runtimePathEvaluations += mainPassStats.runtimePathEvaluations;
    stats.runtimeUvEvaluations += mainPassStats.runtimeUvEvaluations;
    stats.runtimeAlphaEvaluations += mainPassStats.runtimeAlphaEvaluations;

    const blended = characterEntries
      .filter((entry) => entryHasBlendedPass(entry))
      .sort((left, right) => right.distanceToEye - left.distanceToEye);
    if (blended.length > 0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      const blendedPassStartedAt = performance.now();
      const blendedPassStats = drawCharacterModelPass(
        blended,
        true,
        cameraEye,
        viewProjection,
        timestamp,
      );
      frameDetail.blendedPassMs = performance.now() - blendedPassStartedAt;
      frameDetail.blendedDrawCalls = blendedPassStats.drawCalls;
      stats.appearanceOverlayActors = blendedPassStats.overlayActors;
      stats.appearanceOverlayLayers = blendedPassStats.overlayLayers;
      stats.appearanceOverlayDrawCalls = blendedPassStats.overlayDrawCalls;
      stats.runtimePrimitiveEvaluations +=
        blendedPassStats.runtimePrimitiveEvaluations;
      stats.runtimeBillboardEvaluations +=
        blendedPassStats.runtimeBillboardEvaluations;
      stats.runtimePathEvaluations +=
        blendedPassStats.runtimePathEvaluations;
      stats.runtimeUvEvaluations += blendedPassStats.runtimeUvEvaluations;
      stats.runtimeAlphaEvaluations +=
        blendedPassStats.runtimeAlphaEvaluations;
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.CULL_FACE);
  }

  function ensureFrameMatrices() {
    if (!lastViewProjection) {
      updateCamera(0);
    }
  }

  function resolveActorById(id) {
    if (selfId !== null && id === selfId && players.has(id)) {
      return { actor: players.get(id), kind: 'self' };
    }
    if (players.has(id)) {
      return { actor: players.get(id), kind: 'player' };
    }
    if (mobs.has(id)) {
      return { actor: mobs.get(id), kind: 'mob' };
    }
    if (explicitSelf && id === (selfId ?? explicitSelf.id ?? 'self')) {
      return { actor: explicitSelf, kind: 'self' };
    }
    return null;
  }

  function projectActorShape(actor, kind) {
    const location = actorWorldPosition(actor);
    const elevation = actorElevation(actor, kind, location);
    const resolved = resolveActorModel(actor, kind);
    const record = resolved.id ? characterModelCache.get(resolved.id) : null;
    const realBounds = record?.status === 'ready'
      ? record.renderData.bounds
      : null;
    const scale = realBounds
      ? actorModelScale(actor, kind, realBounds) * sceneClientUnitScale
      : actorProxyScale(actor, kind) * sceneClientUnitScale;
    const modelHeight = realBounds
      ? Math.max(8 * sceneClientUnitScale, realBounds.size[1] * scale)
      : ACTOR_HEAD_HEIGHT * scale;
    const radiusRatio = realBounds
      ? clamp(
        (realBounds.size[0] / Math.max(1, realBounds.size[1])) * 0.64,
        0.22,
        0.72,
      )
      : 0.3;
    const headPoint = [location.x, elevation + modelHeight, location.y];
    const feetPoint = [
      location.x,
      elevation + 2 * sceneClientUnitScale,
      location.y,
    ];
    const headNdc = projectPoint(lastViewProjection, headPoint);
    const feetNdc = projectPoint(lastViewProjection, feetPoint);
    const headScreen = ndcToScreen(
      headNdc,
      viewportCssWidth,
      viewportCssHeight,
    );
    const feetScreen = ndcToScreen(
      feetNdc,
      viewportCssWidth,
      viewportCssHeight,
    );
    const visible = (
      headNdc.visible
      && feetNdc.visible
      && headNdc.z >= -1
      && headNdc.z <= 1
      && headScreen.x >= -100
      && headScreen.x <= viewportCssWidth + 100
      && headScreen.y >= -100
      && headScreen.y <= viewportCssHeight + 120
    );
    const projectedHeight = Math.max(8, Math.abs(feetScreen.y - headScreen.y));
    const screenX = (headScreen.x + feetScreen.x) / 2;
    const screenY = (headScreen.y + feetScreen.y) / 2;
    const distance = Math.hypot(
      location.x - lastCameraEye[0],
      elevation + modelHeight * 0.48 - lastCameraEye[1],
      location.y - lastCameraEye[2],
    );
    return {
      id: actor.id,
      kind,
      actor,
      visible,
      headX: headScreen.x,
      headY: headScreen.y,
      screenX,
      screenY,
      radiusX: Math.max(14, projectedHeight * radiusRatio),
      radiusY: Math.max(18, projectedHeight * 0.58),
      depth: headNdc.z,
      distance,
    };
  }

  function projectActor(id) {
    ensureFrameMatrices();
    const resolved = resolveActorById(id);
    if (!resolved) {
      return {
        id,
        visible: false,
        x: 0,
        y: 0,
        depth: 0,
        distance: Number.POSITIVE_INFINITY,
      };
    }
    const projected = projectActorShape(resolved.actor, resolved.kind);
    return {
      id,
      visible: projected.visible,
      x: projected.headX,
      y: projected.headY,
      depth: projected.depth,
      distance: projected.distance,
    };
  }

  function projectPortal(id) {
    ensureFrameMatrices();
    const portal = Array.isArray(world?.portals)
      ? world.portals.find((entry) => entry.id === String(id))
      : null;
    if (!portal) {
      return {
        id,
        visible: false,
        x: 0,
        y: 0,
        depth: 0,
        distance: Number.POSITIVE_INFINITY,
      };
    }
    const elevation = portalElevation(portal);
    const pointX = finiteNumber(Number(portal.x), 0);
    const pointY = finiteNumber(Number(portal.y), 0);
    const topNdc = projectPoint(lastViewProjection, [
      pointX,
      elevation + 190 * sceneClientUnitScale,
      pointY,
    ]);
    const bottomNdc = projectPoint(lastViewProjection, [
      pointX,
      elevation + 4 * sceneClientUnitScale,
      pointY,
    ]);
    const top = ndcToScreen(topNdc, viewportCssWidth, viewportCssHeight);
    const bottom = ndcToScreen(bottomNdc, viewportCssWidth, viewportCssHeight);
    const visible = (
      topNdc.visible
      && bottomNdc.visible
      && topNdc.z >= -1
      && topNdc.z <= 1
      && bottom.x >= -120
      && bottom.x <= viewportCssWidth + 120
      && top.y >= -100
      && top.y <= viewportCssHeight + 160
    );
    return {
      id: portal.id,
      visible,
      x: (top.x + bottom.x) / 2,
      y: top.y,
      depth: topNdc.z,
      distance: Math.hypot(
        pointX - lastCameraEye[0],
        elevation + 108 * sceneClientUnitScale - lastCameraEye[1],
        pointY - lastCameraEye[2],
      ),
    };
  }

  function pickActor(pointerX, pointerY) {
    ensureFrameMatrices();
    const candidates = renderableActors().map((item) => (
      projectActorShape(item.actor, item.kind)
    ));
    const selected = pickProjectedActor(candidates, pointerX, pointerY);
    return selected ? selected.actor : null;
  }

  function render(timestamp = 0) {
    if (disposed || contextLost || !world || !ready) {
      return false;
    }
    let deltaSeconds = 0;
    if (lastFrameTimestamp !== null) {
      deltaSeconds = clamp((timestamp - lastFrameTimestamp) / 1000, 0, 0.1);
    }
    lastFrameTimestamp = timestamp;
    const maintenanceStartedAt = monotonicNow();
    frameMaintenance.next(timestamp);
    pumpGpuUploadQueue();
    const maintenanceMs = Math.max(0, monotonicNow() - maintenanceStartedAt);
    const frame = updateCamera(deltaSeconds, timestamp);
    const timings = {
      totalStart: performance.now(),
      maintenance: Number(maintenanceMs.toFixed(2)),
    };
    const profileGpu = globalThis.__gayaxProfileGpuFrames === true;
    const measure = (name, callback) => {
      const startedAt = performance.now();
      callback();
      if (profileGpu) gl.finish();
      timings[name] = Number((performance.now() - startedAt).toFixed(2));
    };
    measure('viewport', () => {
      gl.viewport(0, 0, Math.max(1, canvas.width), Math.max(1, canvas.height));
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    });
    measure('sky', () => drawSky(timestamp));
    measure('terrain', () => drawTerrain(frame.eye, frame.viewProjection));
    measure('interior', () => drawInteriorScene(frame.eye, frame.viewProjection));
    measure('environment', () => drawEnvironment(frame.eye, frame.viewProjection));
    measure('vegetation', () => drawVegetation(frame.eye, frame.viewProjection));
    measure('scatter', () => drawScatter(frame.eye, frame.viewProjection));
    measure('props', () => drawVillageProps(frame.eye, frame.viewProjection));
    measure('portals', () => drawPortals(frame.eye, frame.viewProjection, timestamp));
    measure('actors', () => drawActors(frame.eye, frame.viewProjection, timestamp));
    measure('water', () => drawWaterRuntimePass(frame.viewProjection));
    measure('interiorBlended', () => drawInteriorSceneBlendedPass(frame.eye, frame.viewProjection));
    measure('environmentBlended', () => drawEnvironmentBlendedPass(frame.eye, frame.viewProjection));
    measure('vegetationBlended', () => drawVegetationBlendedPass(frame.eye, frame.viewProjection));
    measure('scatterBlended', () => drawScatterBlendedPass(frame.eye, frame.viewProjection));
    measure('propsBlended', () => drawVillagePropBlendedPass(frame.eye, frame.viewProjection));
    measure('portalsBlended', () => drawPortalBlendedPass(frame.eye, frame.viewProjection));
    if (lastActorFrameDetail) {
      timings.actorPose = Number(
        lastActorFrameDetail.poseUpdateMs.toFixed(2),
      );
      timings.actorMain = Number(
        lastActorFrameDetail.mainPassMs.toFixed(2),
      );
      timings.actorBlended = Number(
        lastActorFrameDetail.blendedPassMs.toFixed(2),
      );
      timings.actorPoseUpdates = lastActorFrameDetail.poseUpdates;
      timings.actorPoseBudgetDeferred = lastActorFrameDetail.poseBudgetDeferred;
      timings.actorMainDrawCalls = lastActorFrameDetail.mainDrawCalls;
      timings.actorBlendedDrawCalls = lastActorFrameDetail.blendedDrawCalls;
    }
    gl.bindVertexArray(null);
    timings.total = Number((performance.now() - timings.totalStart).toFixed(2));
    delete timings.totalStart;
    lastFrameTimings = timings;
    return true;
  }

  function onContextLost(event) {
    event.preventDefault();
    contextLost = true;
    ready = false;
    releaseWaterRuntimeStateResources(waterRuntimeState, {
      deleteGpu: false,
      closeImages: false,
    });
    waterRuntimeState.status = 'context-lost';
    waterRuntimeState.drawStats = emptyWaterRuntimeDrawStats();
    publishWaterRuntimeDiagnostics({ force: true });
    gpuUploadQueue.length = 0;
    gpuUploadQueuedRecords = new WeakSet();
    gpuUploadStats.queueLength = 0;
    for (const record of characterModelCache.values()) {
      record.gpu = null;
      record.gpuBaseTexturesReady = false;
      record.gpuUploadComplete = false;
      record.gpuUploadAttempted = false;
      record.gpuReady = false;
    }
    for (const record of equipmentMeshCache.values()) {
      record.gpu = null;
      record.gpuBaseTexturesReady = false;
      record.gpuUploadComplete = false;
      record.gpuUploadAttempted = false;
      record.gpuReady = false;
    }
    for (const record of portalModelCache.values()) {
      record.gpu = null;
      record.gpuBaseTexturesReady = false;
      record.gpuUploadComplete = false;
      record.gpuUploadAttempted = false;
      record.gpuReady = false;
    }
    for (const record of villagePropModelCache.values()) {
      record.gpu = null;
      record.gpuBaseTexturesReady = false;
      record.gpuUploadComplete = false;
      record.gpuUploadAttempted = false;
      record.gpuReady = false;
    }
    for (const record of environmentModelCache.values()) {
      record.gpu = null;
      record.gpuBaseTexturesReady = false;
      record.gpuUploadComplete = false;
      record.gpuUploadAttempted = false;
      record.gpuReady = false;
    }
    for (const record of interiorSceneModelCache.values()) {
      record.gpu = null;
      record.gpuBaseTexturesReady = false;
      record.gpuUploadComplete = false;
      record.gpuUploadAttempted = false;
      record.gpuReady = false;
    }
    pendingPortalBlendedEntries = [];
    pendingPropBlendedEntries = [];
    pendingEnvironmentBlendedEntries = [];
    pendingVegetationBlendedEntries = [];
    pendingScatterBlendedEntries = [];
    pendingInteriorSceneBlendedEntries = [];
    characterTextureGpuCache.clear();
    clientBaseMapState.texture = null;
    clientBaseMapState.mosaicTexture = null;
    clientBaseMapState.textureWidth = 0;
    clientBaseMapState.textureHeight = 0;
    clientBaseMapState.mosaicTextureWidth = 0;
    clientBaseMapState.mosaicTextureHeight = 0;
    clientBaseMapState.textureFormat = null;
    clientBaseMapState.mipMapCount = 0;
    clientBaseMapState.uploadedLayerCount = 0;
    clientDetailState.detailTexture = null;
    clientDetailState.decalTexture = null;
    clientDetailState.lightingTexture = null;
    clientDetailState.dataTextureObjects = null;
    clientDetailState.uploadedDetailLayerCount = 0;
    clientDetailState.uploadedDecalLayerCount = 0;
    clientDetailState.uploadedLightingLayerCount = 0;
    for (const cache of actorAnimationCache.values()) {
      cache.texture = null;
      cache.data = null;
      cache.width = 0;
      cache.height = 0;
      cache.lastPoseAt = Number.NEGATIVE_INFINITY;
      cache.lastPoseAction = null;
      cache.lastPoseStartedAt = null;
      cache.lastPoseSlot = null;
      cache.lastPaletteIntervalMs = 0;
      cache.lastPosePrepared = null;
      cache.lastPose = null;
    }
  }

  function onContextRestored() {
    if (disposed) return;
    contextLost = false;
    resources = createGlResources(gl);
    for (const record of characterModelCache.values()) {
      if (record.status === 'ready') {
        queueCharacterModelGpuUpload(record, {
          kind: 'character',
          priority: 10,
          source: 'restore',
        });
      }
    }
    for (const record of equipmentMeshCache.values()) {
      if (record.status === 'ready') {
        queueCharacterModelGpuUpload(record, {
          kind: 'equipment',
          priority: 10,
          source: 'restore',
        });
      }
    }
    for (const record of portalModelCache.values()) {
      if (record.status === 'ready') {
        queueCharacterModelGpuUpload(record, {
          kind: 'portal',
          priority: 20,
          source: 'restore',
        });
      }
    }
    for (const record of villagePropModelCache.values()) {
      if (record.status === 'ready') {
        queueCharacterModelGpuUpload(record, {
          kind: 'village-prop',
          priority: 25,
          source: 'restore',
        });
      }
    }
    for (const record of environmentModelCache.values()) {
      if (record.status === 'ready') {
        queueCharacterModelGpuUpload(record, {
          kind: 'environment',
          priority: 35,
          source: 'restore',
        });
      }
    }
    for (const record of interiorSceneModelCache.values()) {
      if (record.status === 'ready' || record.status === 'partial') {
        queueCharacterModelGpuUpload(record, {
          kind: 'interior',
          priority: 15,
          source: 'restore',
        });
      }
    }
    for (const entry of patches.values()) {
      entry.gpu = createTerrainGpuMesh(gl, entry.mesh);
    }
    rebuildClientBaseMapTexture();
    if (clientDetailState.dataTextures) {
      rebuildClientDetailTextures();
    }
    if (fallbackEntry) {
      fallbackEntry.gpu = createTerrainGpuMesh(gl, fallbackEntry.mesh);
      ready = true;
    } else if (world && layout?.available && patches.size > 0) {
      ready = true;
      scheduleStreaming(true);
    }
    if (waterRuntimeState.entries.some((entry) => entry.loadStatus === 'ready')) {
      waterRuntimeState.status = 'loading';
      publishWaterRuntimeDiagnostics({ force: true });
      void uploadWaterRuntimeLoadedState(waterRuntimeState, generation);
    }
  }

  function onWindowResize() {
    resize();
  }
  canvas.addEventListener?.('webglcontextlost', onContextLost);
  canvas.addEventListener?.('webglcontextrestored', onContextRestored);
  globalThis.addEventListener?.('resize', onWindowResize);
  let resizeObserver = null;
  if (typeof globalThis.ResizeObserver === 'function') {
    resizeObserver = new globalThis.ResizeObserver(onWindowResize);
    resizeObserver.observe(canvas);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    generation += 1;
    ready = false;
    resizeObserver?.disconnect();
    globalThis.removeEventListener?.('resize', onWindowResize);
    canvas.removeEventListener?.('webglcontextlost', onContextLost);
    canvas.removeEventListener?.('webglcontextrestored', onContextRestored);
    clearTerrainEntries();
    releaseWaterRuntimeStateResources(waterRuntimeState, {
      deleteGpu: !contextLost,
      closeImages: true,
    });
    waterRuntimeState = createEmptyWaterRuntimeState(null);
    try {
      delete canvas.dataset.waterAssets;
    } catch {}
    for (const record of characterModelCache.values()) {
      deleteCharacterModelGpu(gl, record.gpu);
    }
    for (const record of equipmentMeshCache.values()) {
      deleteCharacterModelGpu(gl, record.gpu);
    }
    for (const record of portalModelCache.values()) {
      deleteCharacterModelGpu(gl, record.gpu);
    }
    for (const record of villagePropModelCache.values()) {
      deleteCharacterModelGpu(gl, record.gpu);
    }
    for (const record of environmentModelCache.values()) {
      deleteCharacterModelGpu(gl, record.gpu);
    }
    for (const record of interiorSceneModelCache.values()) {
      deleteCharacterModelGpu(gl, record.gpu);
    }
    releaseClientBaseMapTexture();
    releaseClientDetailTextures();
    for (const texture of characterTextureGpuCache.values()) {
      gl.deleteTexture(texture);
    }
    for (const cache of actorAnimationCache.values()) {
      if (cache.texture) gl.deleteTexture(cache.texture);
    }
    for (const record of characterTextureImageCache.values()) {
      record.image?.close?.();
    }
    for (const record of clientBaseMapImageCache.values()) {
      record.image?.close?.();
    }
    characterModelCache.clear();
    characterAnimationCache.clear();
    characterTextureImageCache.clear();
    characterTextureGpuCache.clear();
    clientBaseMapImageCache.clear();
    clientBaseMapDdsCache.clear();
    clientBaseMapState = emptyClientBaseMapState();
    clientDetailDdsCache.clear();
    clientDetailState = emptyClientDetailState();
    equipmentMeshCache.clear();
    portalModelCache.clear();
    villagePropModelCache.clear();
    environmentModelCache.clear();
    environmentCameraBvhCache = new WeakMap();
    interiorSceneModelCache.clear();
    actorAnimationCache.clear();
    actorRenderCache.clear();
    renderableActorListCache.revision = -1;
    renderableActorListCache.entries = [];
    renderableActorListCache.limitedEntries = [];
    pendingPortalBlendedEntries = [];
    pendingPropBlendedEntries = [];
    pendingEnvironmentBlendedEntries = [];
    pendingVegetationBlendedEntries = [];
    pendingScatterBlendedEntries = [];
    pendingInteriorSceneBlendedEntries = [];
    lastOutdoorCameraOcclusion = null;
    environmentPreloadPromise = null;
    environmentPreloadCursor = 0;
    environmentPreloadDiagnostics = emptyScenePreloadDiagnostics();
    vegetationPreloadPromise = null;
    vegetationPreloadCursor = 0;
    vegetationPreloadDiagnostics = emptyScenePreloadDiagnostics();
    scatterPreloadPromise = null;
    scatterPreloadCursor = 0;
    scatterPreloadDiagnostics = emptyScenePreloadDiagnostics();
    propElevationCache.clear();
    resetRuntimeSceneSpatialIndexes();
    preparedFrustumProjection = null;
    preparedFrustumValid = false;
    deleteGlResources(gl, resources);
    resources = null;
    world = null;
    layout = null;
    lastViewProjection = null;
  }

  return {
    enterWorld,
    setActors,
    render,
    resize,
    orbitBy,
    zoomBy,
    getCamera,
    setCamera,
    focusEquipment,
    resetEquipmentView,
    getEquipmentViewState: equipmentViewState,
    getSchedulerDiagnostics: schedulerDiagnostics,
    setHighlighted,
    setHighlightedPortal,
    getCharacterAssetState,
    getPortalAssetState: portalAssetState,
    getVillagePropAssetState: villagePropAssetState,
    getEnvironmentAssetState: environmentAssetState,
    getScatterAssetState: scatterAssetState,
    getInteriorSceneAssetState: interiorSceneAssetState,
    getClientBaseMapAssetState: clientBaseMapAssetState,
    getClientDetailAssetState: clientDetailAssetState,
    getWaterAssetState: snapshotWaterRuntimeDiagnostics,
    getRenderSurfaceState: () => ({ ...renderSurfaceState }),
    getRenderStats: () => ({ ...lastCharacterRenderStats }),
    getFrameTimings: () => (
      lastFrameTimings ? { ...lastFrameTimings } : null
    ),
    sampleTerrainHeight,
    projectActor,
    projectPortal,
    pickActor,
    dispose,
  };
}
