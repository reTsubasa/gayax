export const VILLAGE_PROP_MESH_BASE_PATH = '/api/village-prop-assets/meshes';
export const VILLAGE_PROP_TEXTURE_BASE_PATH = '/api/village-prop-assets/textures';

const ASSET_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TEXTURE_FILE_PATTERN = /^[a-z0-9][a-z0-9_.-]*\.png$/;

function finiteNumber(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

export function villagePropMeshUrl(
  assetId,
  basePath = VILLAGE_PROP_MESH_BASE_PATH,
) {
  const id = String(assetId ?? '').trim().toLowerCase();
  if (!ASSET_ID_PATTERN.test(id)) {
    throw new TypeError(`无效的陈设资产 ID：${assetId}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${id}.json`;
}

export function villagePropTextureUrl(
  fileName,
  basePath = VILLAGE_PROP_TEXTURE_BASE_PATH,
) {
  const name = String(fileName ?? '').trim().toLowerCase();
  if (
    !TEXTURE_FILE_PATTERN.test(name)
    || name.includes('..')
  ) {
    throw new TypeError(`无效的陈设纹理文件名：${fileName}`);
  }
  return `${String(basePath).replace(/\/+$/, '')}/${name}`;
}

export function resolveVillagePropPlacement(prop, bounds = null) {
  const sourceScale = Number(prop?.scale);
  const scale = Number.isFinite(sourceScale) && sourceScale > 0
    ? sourceScale
    : 1;
  const sourceYaw = Number(prop?.yaw);
  const yaw = Number.isFinite(sourceYaw) ? sourceYaw : 0;
  const groundOffset =
    Array.isArray(bounds?.min) && Number.isFinite(bounds.min[1])
      ? -bounds.min[1]
      : 0;
  return {
    assetId: String(prop?.assetId ?? '').trim().toLowerCase(),
    scale,
    yaw,
    groundOffset,
    source: prop?.placementSource ?? prop?.source ?? 'web-replica-temporary',
    objectSpawnJoinStatus:
      prop?.objectSpawnJoinStatus ?? 'TOBJECTS_JOIN_UNRESOLVED',
  };
}

export function buildVillagePropModelMatrix(
  prop,
  { elevation = 0, bounds = null } = {},
) {
  const placement = resolveVillagePropPlacement(prop, bounds);
  const x = finiteNumber(Number(prop?.x), 0);
  const y = finiteNumber(Number(elevation), 0);
  const z = finiteNumber(Number(prop?.y), 0);
  const cosine = Math.cos(placement.yaw) * placement.scale;
  const sine = Math.sin(placement.yaw) * placement.scale;
  const matrix = new Float32Array([
    cosine, 0, -sine, 0,
    0, placement.scale, 0, 0,
    sine, 0, cosine, 0,
    x,
    y + placement.groundOffset * placement.scale,
    z,
    1,
  ]);
  return { placement, matrix };
}

export function resolveVillagePropRenderState(
  prop,
  record,
  elevation = null,
) {
  const assetId = String(prop?.assetId ?? '').trim().toLowerCase();
  if (!ASSET_ID_PATTERN.test(assetId)) {
    return { mode: 'skip', assetId: null, reason: 'invalid-asset-id' };
  }
  if (!Number.isFinite(elevation)) {
    return { mode: 'skip', assetId, reason: 'terrain-not-ready' };
  }
  if (!record) {
    return { mode: 'skip', assetId, reason: 'model-not-requested' };
  }
  if (record.status === 'loading') {
    return { mode: 'skip', assetId, reason: 'model-loading' };
  }
  if (record.status === 'error') {
    return {
      mode: 'skip',
      assetId,
      reason: record.error?.code ?? 'model-load-failed',
    };
  }
  if (record.status === 'ready' && record.gpu?.batches?.length > 0) {
    return { mode: 'model', assetId, reason: null };
  }
  return { mode: 'skip', assetId, reason: 'model-not-ready' };
}
