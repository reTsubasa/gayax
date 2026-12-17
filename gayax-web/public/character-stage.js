import {
  GAYAX_CAMERA_SPEC,
  GAYAX_HORIZONTAL_FOV,
} from './camera-math.js';
import {
  createWorldRenderer,
  resolveActorAppearanceTextures,
  resolveActorFaceTexture,
  resolveActorModel,
} from './world-renderer.js';

export const STAGE_ACTOR_ID = 'stage-preview';
export const STAGE_PORTRAIT_TARGET_HEIGHT = 320;
export const STAGE_PORTRAIT_CAMERA = Object.freeze({
  yaw: 0,
  pitch: 0.35,
  heightOffset: 112,
});
export const STAGE_CAMERA_FACING_DIRECTION = Object.freeze({
  dirX: 0,
  dirY: 1,
});
export const STAGE_WORLD_OMITTED_LAYERS = Object.freeze([
  'portals',
  'props',
  'environmentScene',
  'vegetationScene',
  'scatterScene',
  'interiorScene',
  'obstacles',
]);

const STAGE_MIN_DISTANCE = 120;
const STAGE_MAX_DISTANCE = 520;
const DEFAULT_ASSET_TIMEOUT_MS = 12_000;
const DEFAULT_ASSET_POLL_MS = 35;

function clampValue(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function finiteNumber(value, fallback) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function firstFiniteNumber(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue;
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
  }
  return 0;
}

function firstInteger(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue;
    const numeric = Number(value);
    if (Number.isSafeInteger(numeric) && numeric > 0) return numeric;
  }
  return null;
}

function normalizedSlotIndex(value) {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) && numeric >= 0 ? numeric : null;
}

function nowMilliseconds() {
  return typeof globalThis.performance?.now === 'function'
    ? globalThis.performance.now()
    : Date.now();
}

function clonePlain(value) {
  if (value === null || value === undefined) return value;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return null;
  }
}

function createStageError(code, message, cause = undefined) {
  const error = new Error(message);
  error.code = code;
  if (cause !== undefined) error.cause = cause;
  return error;
}

function serializeError(error) {
  if (!error) return null;
  return {
    code: error.code ?? 'CHARACTER_STAGE_ERROR',
    message: error.message ?? String(error),
  };
}

function canvasMetrics(canvas) {
  const rect = typeof canvas?.getBoundingClientRect === 'function'
    ? canvas.getBoundingClientRect()
    : null;
  const cssWidth = Math.max(
    1,
    Math.floor(rect?.width || canvas?.clientWidth || canvas?.width || 1),
  );
  const cssHeight = Math.max(
    1,
    Math.floor(rect?.height || canvas?.clientHeight || canvas?.height || 1),
  );
  return {
    cssWidth,
    cssHeight,
    pixelWidth: Math.max(1, Math.floor(canvas?.width || cssWidth)),
    pixelHeight: Math.max(1, Math.floor(canvas?.height || cssHeight)),
  };
}

function writeCanvasDataset(canvas, key, value) {
  if (!canvas?.dataset) return;
  const text = value === null || value === undefined ? '' : String(value);
  if (canvas.dataset[key] !== text) {
    canvas.dataset[key] = text;
  }
}

export function portraitCameraForViewport(
  width,
  height,
  overrides = {},
) {
  const safeWidth = Math.max(1, finiteNumber(width, 1));
  const safeHeight = Math.max(1, finiteNumber(height, 1));
  const aspect = safeWidth / safeHeight;
  const targetHeight = clampValue(
    finiteNumber(overrides.targetHeight, STAGE_PORTRAIT_TARGET_HEIGHT),
    180,
    800,
  );
  const automaticDistance = clampValue(
    (targetHeight * aspect)
      / (2 * Math.tan(GAYAX_HORIZONTAL_FOV * 0.5)),
    STAGE_MIN_DISTANCE,
    STAGE_MAX_DISTANCE,
  );
  const distance = overrides.distance === undefined
    || overrides.distance === null
    ? automaticDistance
    : clampValue(
      finiteNumber(overrides.distance, automaticDistance),
      GAYAX_CAMERA_SPEC.minDistance,
      GAYAX_CAMERA_SPEC.maxDistance,
    );
  return {
    yaw: finiteNumber(overrides.yaw, STAGE_PORTRAIT_CAMERA.yaw),
    pitch: clampValue(
      finiteNumber(overrides.pitch, STAGE_PORTRAIT_CAMERA.pitch),
      GAYAX_CAMERA_SPEC.minPitch,
      GAYAX_CAMERA_SPEC.maxPitch,
    ),
    distance,
    heightOffset: clampValue(
      finiteNumber(
        overrides.heightOffset,
        STAGE_PORTRAIT_CAMERA.heightOffset,
      ),
      GAYAX_CAMERA_SPEC.minHeightOffset,
      GAYAX_CAMERA_SPEC.maxHeightOffset,
    ),
  };
}

export function prepareStageWorld(world) {
  if (!world || typeof world !== 'object') return world;
  return {
    ...world,
    portals: [],
    portalCount: 0,
    props: [],
    propCount: 0,
    obstacles: [],
    environmentScene: null,
    environmentSceneCount: 0,
    vegetationScene: null,
    vegetationSceneCount: 0,
    scatterScene: null,
    scatterSceneCount: 0,
    interiorScene: null,
    interiorSceneCount: 0,
  };
}

export function buildStageActor(input = {}) {
  const source = input.character && typeof input.character === 'object'
    ? input.character
    : {};
  const appearance = input.appearance
    ?? source.appearance
    ?? input.stageAppearance
    ?? null;
  const worldSpawn = input.world?.starterVillage?.spawn
    ?? input.world?.spawn
    ?? {};
  const sourceSpawn = source.spawn && typeof source.spawn === 'object'
    ? source.spawn
    : {};
  const fallbackPosition = input.fallbackPosition
    && typeof input.fallbackPosition === 'object'
    ? input.fallbackPosition
    : {};
  const x = firstFiniteNumber(
    source.x,
    source.rx,
    sourceSpawn.x,
    fallbackPosition.x,
    worldSpawn.x,
  );
  const y = firstFiniteNumber(
    source.y,
    source.ry,
    sourceSpawn.y,
    fallbackPosition.y,
    worldSpawn.y,
  );
  const faceCamera = input.faceCamera !== false;
  const direction = faceCamera
    ? STAGE_CAMERA_FACING_DIRECTION
    : {
        dirX: finiteNumber(source.dirX, 0),
        dirY: finiteNumber(source.dirY, 0),
      };
  const actorId = input.actorId
    ?? source.id
    ?? input.id
    ?? STAGE_ACTOR_ID;
  return {
    ...source,
    id: actorId,
    name: source.name ?? input.name ?? '冒险者',
    raceId: firstInteger(source.raceId, input.raceId, source.race?.id),
    classId: firstInteger(source.classId, input.classId, source.class?.id),
    genderId: firstInteger(
      source.genderId,
      input.genderId,
      source.gender?.id,
    ) ?? 1,
    x,
    y,
    rx: x,
    ry: y,
    dirX: direction.dirX,
    dirY: direction.dirY,
    dead: false,
    animationAction: input.animationAction
      ?? source.animationAction
      ?? 'idle',
    animationNonce: finiteNumber(source.animationNonce, 0),
    appearance,
  };
}

export function stageAppearanceSummary(actor) {
  const appearance = actor?.appearance ?? null;
  const visibleGroups = Array.isArray(appearance?.visibleGroups)
    ? [...new Set(
      appearance.visibleGroups
        .map((entry) => (
          typeof entry === 'string'
            ? entry
            : entry?.group ?? entry?.name ?? null
        ))
        .filter((group) => typeof group === 'string' && group.length > 0),
    )].sort()
    : [];
  const textureMap = resolveActorAppearanceTextures(actor);
  const appearanceTextures = [...textureMap.entries()]
    .map(([group, texture]) => ({
      group,
      textureId: Number(texture.appearanceId),
      url: texture.url,
    }))
    .sort((left, right) => (
      left.textureId - right.textureId
      || left.group.localeCompare(right.group)
    ));
  const faceTexture = resolveActorFaceTexture(actor, 'self');
  const weaponAttachments = (Array.isArray(appearance?.weaponAttachments)
    ? appearance.weaponAttachments
    : []
  ).map((entry) => ({
    slotIndex: Number(entry?.slotIndex),
    itemId: entry?.itemId ?? null,
    itemName: entry?.itemName ?? null,
    weaponType: entry?.weaponType ?? null,
    selectorModel: Number(entry?.selectorModel) || 0,
    selectorTexture: Number(entry?.selectorTexture) || 0,
    targetBoneName: entry?.targetBoneName ?? null,
    visible: Boolean(entry?.visible),
    webRenderReady: Boolean(entry?.webRenderReady),
    notRenderedReason: entry?.notRenderedReason ?? null,
    meshUrl: entry?.meshUrl ?? null,
    textureUrl: entry?.textureUrl ?? null,
  })).sort((left, right) => (
    left.slotIndex - right.slotIndex
    || left.selectorModel - right.selectorModel
  ));
  const visibleWeaponAttachments = weaponAttachments.filter(
    (entry) => entry.visible && entry.webRenderReady,
  );
  const attachments = (Array.isArray(appearance?.attachments)
    ? appearance.attachments
    : []
  ).map((entry) => {
    const sourceSlotIndex = normalizedSlotIndex(
      entry?.sourceSlotIndex
        ?? entry?.sourceSlot
        ?? entry?.keySlot
        ?? entry?.slotIndex,
    );
    return {
      attachmentKind: 'nonWeapon',
      slotIndex: normalizedSlotIndex(entry?.slotIndex) ?? sourceSlotIndex,
      sourceSlotIndex,
      sourceSlotName: entry?.sourceSlotName ?? entry?.slotName ?? null,
      keySlot: normalizedSlotIndex(
        entry?.keySlot
          ?? entry?.sourceSlotIndex
          ?? entry?.sourceSlot
          ?? entry?.slotIndex,
      ),
      itemId: entry?.itemId ?? null,
      itemName: entry?.itemName ?? null,
      selectorModel: Number(entry?.selectorModel) || 0,
      selectorTexture: Number(entry?.selectorTexture) || 0,
      targetBoneName: entry?.targetBoneName ?? null,
      conditional: Boolean(entry?.conditional),
      visible: entry?.visible !== false,
      webRenderReady: Boolean(entry?.webRenderReady),
      notRenderedReason: entry?.notRenderedReason ?? null,
      notRenderedDetail: entry?.notRenderedDetail ?? null,
      meshUrl: entry?.meshUrl ?? null,
      textureUrl: entry?.textureUrl ?? null,
      rulesSource: entry?.rulesSource ?? null,
      bindingCertainty: entry?.bindingCertainty ?? null,
    };
  }).sort((left, right) => (
    (left.sourceSlotIndex ?? -1) - (right.sourceSlotIndex ?? -1)
    || (left.targetBoneName ?? '').localeCompare(right.targetBoneName ?? '')
    || left.selectorModel - right.selectorModel
  ));
  const visibleAttachments = attachments.filter(
    (entry) => entry.visible && entry.webRenderReady,
  );
  const textureIds = [...new Set([
    ...appearanceTextures.map((entry) => entry.textureId),
    ...visibleWeaponAttachments
      .map((entry) => entry.selectorTexture)
      .filter((value) => value > 0),
    ...visibleAttachments
      .map((entry) => entry.selectorTexture)
      .filter((value) => value > 0),
  ])].sort((left, right) => left - right);
  return {
    source: appearance?.source ?? null,
    rulesSource: appearance?.rulesSource ?? null,
    lookcodeCount: Number(appearance?.lookcodeCount)
      || (Array.isArray(appearance?.lookcodes) ? appearance.lookcodes.length : 0),
    equippedCount: Array.isArray(appearance?.equippedSlots)
      ? appearance.equippedSlots.length
      : 0,
    visibleGroups,
    appearanceTextures,
    faceTexture,
    textureIds,
    weaponAttachments,
    visibleWeaponAttachments,
    visibleWeaponAttachmentCount: visibleWeaponAttachments.length,
    attachments,
    visibleAttachments,
    visibleAttachmentCount: visibleAttachments.length,
  };
}

export function stageVisualKey(actor) {
  const summary = stageAppearanceSummary(actor);
  const lookcodes = Array.isArray(actor?.appearance?.lookcodes)
    ? actor.appearance.lookcodes
    : [];
  const colors = actor?.appearance?.colors
    ? Object.fromEntries(
      Object.entries(actor.appearance.colors).map(([key, value]) => [
        key,
        Array.isArray(value?.entries)
          ? value.entries.map((entry) => ({
              targetVisualSlot: entry?.targetVisualSlot ?? null,
              index: entry?.index ?? null,
              resolved: entry?.resolved ?? null,
              hex: entry?.hex ?? null,
            }))
          : value,
      ]),
    )
    : null;
  const fingerprint = JSON.stringify({
    raceId: actor?.raceId ?? null,
    classId: actor?.classId ?? null,
    genderId: actor?.genderId ?? null,
    visibleGroups: summary.visibleGroups,
    appearanceTextures: summary.appearanceTextures.map(
      ({ group, textureId }) => [group, textureId],
    ),
    faceTexture: summary.faceTexture
      ? [
          summary.faceTexture.model,
          summary.faceTexture.faceIndex,
          summary.faceTexture.textureId,
          summary.faceTexture.url,
        ]
      : null,
    weaponAttachments: summary.visibleWeaponAttachments.map((entry) => [
      entry.slotIndex,
      entry.selectorModel,
      entry.selectorTexture,
      entry.targetBoneName,
    ]),
    attachments: summary.visibleAttachments.map((entry) => [
      entry.sourceSlotIndex,
      entry.keySlot,
      entry.selectorModel,
      entry.selectorTexture,
      entry.targetBoneName,
    ]),
    lookcodes,
    colors,
  });
  let hash = 0x811c9dc5;
  for (let index = 0; index < fingerprint.length; index += 1) {
    hash ^= fingerprint.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `gx-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function summarizeCharacter(actor) {
  return {
    id: actor.id,
    name: actor.name,
    raceId: actor.raceId,
    classId: actor.classId,
    genderId: actor.genderId,
    x: actor.x,
    y: actor.y,
    modelId: resolveActorModel(actor, 'self').id,
  };
}

function expectedAttachmentState(entries, assetState) {
  if (!assetState || !Array.isArray(assetState.equipmentMeshes)) {
    return entries.map((entry) => ({
      ...entry,
      status: 'unobserved',
      error: null,
    }));
  }
  return entries.map((entry) => {
    const modelId = String(entry.selectorModel).padStart(4, '0');
    const textureId = String(entry.selectorTexture).padStart(4, '0');
    const record = assetState.equipmentMeshes.find((candidate) => (
      String(candidate?.modelId).padStart(4, '0') === modelId
      && String(candidate?.textureId).padStart(4, '0') === textureId
    )) ?? null;
    return {
      ...entry,
      status: record?.status ?? 'pending',
      error: record?.error ?? null,
    };
  });
}

function expectedEquipmentState(summary, assetState) {
  return expectedAttachmentState(summary.visibleWeaponAttachments, assetState);
}

function expectedNonWeaponAttachmentState(summary, assetState) {
  return expectedAttachmentState(
    summary.visibleAttachments ?? [],
    assetState,
  );
}

function expectedTextureState(summary, assetState) {
  if (!assetState || !Array.isArray(assetState.textures)) {
    return summary.appearanceTextures.map((entry) => ({
      ...entry,
      status: 'unobserved',
      error: null,
    }));
  }
  return summary.appearanceTextures.map((entry) => {
    const record = assetState.textures.find(
      (candidate) => candidate?.url === entry.url,
    ) ?? null;
    return {
      ...entry,
      status: record?.status ?? 'pending',
      error: record?.error ?? null,
    };
  });
}

function expectedFaceTextureState(summary, assetState) {
  const faceTexture = summary.faceTexture ?? null;
  if (!faceTexture) return null;
  if (!assetState || !Array.isArray(assetState.textures)) {
    return {
      ...faceTexture,
      status: 'unobserved',
      error: null,
    };
  }
  const record = assetState.textures.find((candidate) => (
    candidate?.kind === 'face'
    && candidate?.url === faceTexture.url
  )) ?? assetState.textures.find((candidate) => (
    candidate?.url === faceTexture.url
  )) ?? null;
  return {
    ...faceTexture,
    status: record?.status ?? 'unobserved',
    error: record?.error ?? null,
  };
}

function assetsSettled(renderer, actor, summary, stats) {
  if (!stats) return false;
  if (finiteNumber(stats.total, 0) < 1) return false;
  if (finiteNumber(stats.loading, 0) > 0) return false;
  if (finiteNumber(stats.attachmentLoading, 0) > 0) return false;
  if (finiteNumber(stats.faceLoading, 0) > 0) return false;
  if (
    finiteNumber(stats.real, 0) + finiteNumber(stats.fallback, 0)
    < 1
  ) {
    return false;
  }
  if (typeof renderer.getCharacterAssetState !== 'function') return true;
  const assetState = renderer.getCharacterAssetState();
  if (!assetState) return true;
  const modelId = resolveActorModel(actor, 'self').id;
  if (modelId) {
    const model = Array.isArray(assetState.models)
      ? assetState.models.find((entry) => entry?.id === modelId)
      : null;
    if (!model || model.status === 'loading') return false;
  }
  for (const attachment of [
    ...expectedEquipmentState(summary, assetState),
    ...expectedNonWeaponAttachmentState(summary, assetState),
  ]) {
    if (attachment.status === 'pending' || attachment.status === 'loading') {
      return false;
    }
  }
  for (const texture of expectedTextureState(summary, assetState)) {
    if (texture.status === 'pending' || texture.status === 'loading') {
      return false;
    }
  }
  const faceTexture = expectedFaceTextureState(summary, assetState);
  if (
    faceTexture
    && (faceTexture.status === 'pending' || faceTexture.status === 'loading')
  ) {
    return false;
  }
  return true;
}

function defaultRequestFrame(callback) {
  if (typeof globalThis.requestAnimationFrame === 'function') {
    return globalThis.requestAnimationFrame(callback);
  }
  return setTimeout(() => callback(nowMilliseconds()), 16);
}

function defaultCancelFrame(handle) {
  if (typeof globalThis.cancelAnimationFrame === 'function') {
    globalThis.cancelAnimationFrame(handle);
    return;
  }
  clearTimeout(handle);
}

function defaultWait(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export function createCharacterStage({
  canvas,
  token = null,
  onState = null,
  onError = null,
  fetchImpl = null,
  rendererFactory = createWorldRenderer,
  requestFrame = defaultRequestFrame,
  cancelFrame = defaultCancelFrame,
  wait = defaultWait,
  assetTimeoutMs = DEFAULT_ASSET_TIMEOUT_MS,
  assetPollMs = DEFAULT_ASSET_POLL_MS,
} = {}) {
  if (!canvas || typeof canvas !== 'object') {
    throw createStageError(
      'CHARACTER_STAGE_CANVAS_REQUIRED',
      '创建角色展示舞台需要 canvas 元素',
    );
  }

  let currentToken = token;
  let renderer = null;
  let disposed = false;
  let operationId = 0;
  let activeWorld = null;
  let activeActor = null;
  let activeAppearanceSummary = null;
  let activeCameraOverrides = {};
  let cameraCustomized = false;
  let lastCanvasAspect = 1;
  let terrainWorldId = null;
  let frameHandle = null;
  let lastRenderStatsSignature = '';
  let dragPointer = null;
  const previousCanvasStyle = {
    touchAction: canvas.style?.touchAction ?? '',
    cursor: canvas.style?.cursor ?? '',
  };
  let state = {
    status: 'idle',
    ready: false,
    worldId: null,
    worldName: null,
    actorId: null,
    visualKey: null,
    character: null,
    appearanceSummary: null,
    terrainAvailable: null,
    camera: null,
    renderStats: null,
    error: null,
    lastFrameAt: 0,
    frameCount: 0,
  };

  function currentFetch() {
    if (typeof fetchImpl === 'function') return fetchImpl;
    if (typeof globalThis.fetch === 'function') {
      return globalThis.fetch.bind(globalThis);
    }
    return null;
  }

  function authorizationHeaders(headers = {}) {
    const value = typeof currentToken === 'function'
      ? currentToken()
      : currentToken;
    if (!value) return { ...headers };
    return {
      ...headers,
      Authorization: `Bearer ${value}`,
    };
  }

  async function stageFetch(url, options = {}) {
    const fetchFunction = currentFetch();
    if (!fetchFunction) {
      throw createStageError(
        'CHARACTER_STAGE_FETCH_UNAVAILABLE',
        '当前环境缺少 fetch，无法加载角色舞台资源',
      );
    }
    return fetchFunction(url, {
      ...options,
      headers: authorizationHeaders(options.headers),
    });
  }

  function createRenderer() {
    const fetchAsset = (_id, url) => stageFetch(url);
    const instance = rendererFactory({
      canvas,
      clientUnitScale: 1,
      fetchTerrainPatch: async (tileX, tileY) => {
        if (!terrainWorldId) {
          throw createStageError(
            'CHARACTER_STAGE_WORLD_REQUIRED',
            '角色舞台尚未选择世界',
          );
        }
        const response = await stageFetch(
          `/api/worlds/${encodeURIComponent(terrainWorldId)}`
            + `/terrain/patches/${tileX}/${tileY}`,
        );
        if (!response?.ok) {
          const error = createStageError(
            'CHARACTER_STAGE_TERRAIN_FAILED',
            `角色舞台地形切片载入失败 (${response?.status ?? 'unknown'})`,
          );
          error.status = response?.status ?? null;
          throw error;
        }
        return response;
      },
      fetchCharacterModel: fetchAsset,
      fetchCharacterAnimation: fetchAsset,
      fetchAppearanceMesh: (_modelId, url) => stageFetch(url),
      fetchPortalMesh: fetchAsset,
      fetchPropMesh: fetchAsset,
      fetchVillagePropMesh: fetchAsset,
      fetchEnvironmentMesh: fetchAsset,
      fetchEtcZoneScene: (_zoneId, url) => stageFetch(url),
    });
    const requiredMethods = [
      'enterWorld',
      'setActors',
      'render',
      'setCamera',
      'orbitBy',
      'zoomBy',
      'getRenderStats',
      'dispose',
    ];
    for (const method of requiredMethods) {
      if (typeof instance?.[method] !== 'function') {
        throw createStageError(
          'CHARACTER_STAGE_RENDERER_INVALID',
          `3D 舞台渲染器缺少 ${method}()`,
        );
      }
    }
    return instance;
  }

  function currentMetrics() {
    return canvasMetrics(canvas);
  }

  function runtimeAssetState() {
    if (!renderer || typeof renderer.getCharacterAssetState !== 'function') {
      return null;
    }
    try {
      return renderer.getCharacterAssetState();
    } catch {
      return null;
    }
  }

  function currentAppearanceTextures() {
    if (!activeAppearanceSummary) return [];
    return expectedTextureState(activeAppearanceSummary, runtimeAssetState());
  }

  function currentFaceTexture() {
    if (!activeAppearanceSummary) return null;
    return expectedFaceTextureState(
      activeAppearanceSummary,
      runtimeAssetState(),
    );
  }

  function currentWeaponAttachments() {
    if (!activeAppearanceSummary) return [];
    return expectedEquipmentState(
      activeAppearanceSummary,
      runtimeAssetState(),
    );
  }

  function currentAttachments() {
    if (!activeAppearanceSummary) return [];
    return expectedNonWeaponAttachmentState(
      activeAppearanceSummary,
      runtimeAssetState(),
    );
  }

  function currentRenderStats() {
    if (renderer && typeof renderer.getRenderStats === 'function') {
      try {
        return clonePlain(renderer.getRenderStats()) ?? null;
      } catch {
        return state.renderStats;
      }
    }
    return state.renderStats;
  }

  function currentCamera() {
    if (renderer && typeof renderer.getCamera === 'function') {
      try {
        return clonePlain(renderer.getCamera()) ?? null;
      } catch {
        return null;
      }
    }
    return null;
  }

  function getState() {
    const renderStats = currentRenderStats();
    const appearanceTextures = currentAppearanceTextures();
    const faceTexture = currentFaceTexture();
    const weaponAttachments = currentWeaponAttachments();
    const attachments = currentAttachments();
    const metrics = currentMetrics();
    const actualCamera = currentCamera();
    const textureErrorCount = appearanceTextures.filter(
      (entry) => entry.status === 'error',
    ).length;
    const attachmentErrorCount = [...weaponAttachments, ...attachments].filter(
      (entry) => entry.status === 'error',
    ).length;
    const renderFallbackCount = finiteNumber(renderStats?.fallback, 0);
    const renderErrorCount = Object.values(
      renderStats?.attachmentErrors ?? {},
    ).reduce((total, count) => total + finiteNumber(count, 0), 0)
      + Object.values(
        renderStats?.animationErrors ?? {},
      ).reduce((total, count) => total + finiteNumber(count, 0), 0)
      + Object.values(
        renderStats?.faceTextureErrors ?? {},
      ).reduce((total, count) => total + finiteNumber(count, 0), 0);
    return {
      status: state.status,
      ready: state.ready && state.status === 'ready',
      loading: state.status === 'loading' || state.status === 'updating',
      degraded: state.status === 'ready' && (
        renderFallbackCount > 0
        || state.terrainAvailable === false
        || textureErrorCount > 0
        || attachmentErrorCount > 0
        || renderErrorCount > 0
      ),
      presentation: {
        worldLayers: 'terrain-only',
        omittedLayers: [...STAGE_WORLD_OMITTED_LAYERS],
      },
      worldId: state.worldId,
      worldName: state.worldName,
      actorId: state.actorId,
      visualKey: state.visualKey,
      character: clonePlain(state.character),
      appearanceSummary: clonePlain(activeAppearanceSummary),
      appearanceTextures,
      faceTexture,
      weaponAttachments,
      attachments,
      terrainAvailable: state.terrainAvailable,
      camera: state.camera
        ? {
            ...clonePlain(state.camera),
            actual: clonePlain(actualCamera),
          }
        : null,
      canvas: metrics,
      renderStats,
      error: clonePlain(state.error),
      lastFrameAt: state.lastFrameAt,
      frameCount: state.frameCount,
    };
  }

  function syncDataset(snapshot = getState()) {
    const stats = snapshot.renderStats ?? {};
    const textureSummary = snapshot.appearanceTextures.reduce((counts, entry) => {
      const key = entry.status || 'unknown';
      counts[key] = (counts[key] ?? 0) + 1;
      return counts;
    }, {});
    const attachmentSummary = [
      ...snapshot.weaponAttachments,
      ...snapshot.attachments,
    ].reduce(
      (counts, entry) => {
        const key = entry.status || 'unknown';
        counts[key] = (counts[key] ?? 0) + 1;
        return counts;
      },
      {},
    );
    const weaponAttachmentSummary = snapshot.weaponAttachments.reduce(
      (counts, entry) => {
        const key = entry.status || 'unknown';
        counts[key] = (counts[key] ?? 0) + 1;
        return counts;
      },
      {},
    );
    const nonWeaponAttachmentSummary = snapshot.attachments.reduce(
      (counts, entry) => {
        const key = entry.status || 'unknown';
        counts[key] = (counts[key] ?? 0) + 1;
        return counts;
      },
      {},
    );
    writeCanvasDataset(canvas, 'stageStatus', snapshot.status);
    writeCanvasDataset(canvas, 'stageReady', snapshot.ready ? 'true' : 'false');
    writeCanvasDataset(canvas, 'stageDegraded', snapshot.degraded ? 'true' : 'false');
    writeCanvasDataset(canvas, 'stageWorldId', snapshot.worldId);
    writeCanvasDataset(canvas, 'stageActorId', snapshot.actorId);
    writeCanvasDataset(canvas, 'stageModelId', snapshot.character?.modelId);
    writeCanvasDataset(canvas, 'stageVisualKey', snapshot.visualKey);
    writeCanvasDataset(canvas, 'stageReal', snapshot.ready ? stats.real ?? 0 : 0);
    writeCanvasDataset(canvas, 'stageFallback', stats.fallback ?? 0);
    writeCanvasDataset(canvas, 'stageLoading', stats.loading ?? 0);
    writeCanvasDataset(canvas, 'stageAnimated', stats.animated ?? 0);
    writeCanvasDataset(canvas, 'stageAttachmentMeshes', stats.attachmentMeshes ?? 0);
    writeCanvasDataset(canvas, 'stageAttachmentLoading', stats.attachmentLoading ?? 0);
    writeCanvasDataset(
      canvas,
      'stageFaceTexture',
      snapshot.faceTexture?.url
        ?? snapshot.appearanceSummary?.faceTexture?.url
        ?? '',
    );
    writeCanvasDataset(canvas, 'stageFaceLoading', stats.faceLoading ?? 0);
    writeCanvasDataset(
      canvas,
      'stageVisibleGroups',
      (snapshot.appearanceSummary?.visibleGroups ?? []).join(','),
    );
    writeCanvasDataset(
      canvas,
      'stageTextureIds',
      (snapshot.appearanceSummary?.textureIds ?? []).join(','),
    );
    writeCanvasDataset(
      canvas,
      'stageTextureStates',
      Object.entries(textureSummary)
        .map(([key, count]) => `${key}:${count}`)
        .join(','),
    );
    writeCanvasDataset(
      canvas,
      'stageAttachmentStates',
      Object.entries(attachmentSummary)
        .map(([key, count]) => `${key}:${count}`)
        .join(','),
    );
    writeCanvasDataset(
      canvas,
      'stageWeaponAttachmentStates',
      Object.entries(weaponAttachmentSummary)
        .map(([key, count]) => `${key}:${count}`)
        .join(','),
    );
    writeCanvasDataset(
      canvas,
      'stageNonWeaponAttachmentStates',
      Object.entries(nonWeaponAttachmentSummary)
        .map(([key, count]) => `${key}:${count}`)
        .join(','),
    );
    writeCanvasDataset(
      canvas,
      'stageCameraDistance',
      snapshot.camera?.actual?.distance
        ?? snapshot.camera?.distance
        ?? '',
    );
    writeCanvasDataset(
      canvas,
      'stageErrorCode',
      snapshot.error?.code ?? '',
    );
  }

  function notifyState() {
    const snapshot = getState();
    syncDataset(snapshot);
    if (typeof onState === 'function') {
      try {
        onState(snapshot);
      } catch {}
    }
    return snapshot;
  }

  function reportError(error) {
    const normalized = error instanceof Error
      ? error
      : createStageError('CHARACTER_STAGE_ERROR', String(error));
    if (typeof onError === 'function') {
      try {
        onError(normalized, getState());
      } catch {}
    }
  }

  function fail(error, requestId = null) {
    if (disposed || (requestId !== null && requestId !== operationId)) {
      return;
    }
    cancelFrameLoop();
    state.status = 'error';
    state.ready = false;
    state.error = serializeError(error);
    state.renderStats = null;
    lastRenderStatsSignature = '';
    notifyState();
    reportError(error);
  }

  function assertActive() {
    if (disposed) {
      throw createStageError(
        'CHARACTER_STAGE_DISPOSED',
        '角色展示舞台已释放',
      );
    }
  }

  function applyCamera(cameraOverrides = null, force = false) {
    if (!renderer) return;
    if (cameraOverrides) {
      activeCameraOverrides = { ...cameraOverrides };
    }
    if (force) cameraCustomized = false;
    if (cameraCustomized && !force) return;
    const metrics = currentMetrics();
    lastCanvasAspect = metrics.cssWidth / metrics.cssHeight;
    const nextCamera = portraitCameraForViewport(
      metrics.cssWidth,
      metrics.cssHeight,
      activeCameraOverrides,
    );
    renderer.setCamera(nextCamera);
    state.camera = nextCamera;
  }

  function syncResponsiveCamera() {
    if (!renderer || cameraCustomized) return;
    const metrics = currentMetrics();
    const aspect = metrics.cssWidth / metrics.cssHeight;
    if (Math.abs(aspect - lastCanvasAspect) > 0.01) {
      applyCamera(null, true);
    }
  }

  function cancelFrameLoop() {
    if (frameHandle !== null) {
      cancelFrame(frameHandle);
      frameHandle = null;
    }
  }

  function refreshFrameDiagnostics(timestamp) {
    state.frameCount += 1;
    state.lastFrameAt = timestamp;
    if (!renderer) return false;
    let stats = null;
    try {
      stats = renderer.getRenderStats();
    } catch (error) {
      fail(error);
      return false;
    }
    const signature = stats ? JSON.stringify(stats) : '';
    if (signature === lastRenderStatsSignature) return false;
    lastRenderStatsSignature = signature;
    state.renderStats = clonePlain(stats);
    notifyState();
    return true;
  }

  function scheduleFrameLoop() {
    if (
      disposed
      || frameHandle !== null
      || !renderer
      || state.status !== 'ready'
    ) {
      return;
    }
    frameHandle = requestFrame((timestamp) => {
      frameHandle = null;
      if (disposed || !renderer || state.status !== 'ready') return;
      try {
        syncResponsiveCamera();
        renderer.render(timestamp);
        refreshFrameDiagnostics(timestamp);
      } catch (error) {
        fail(error);
        return;
      }
      scheduleFrameLoop();
    });
  }

  function clearDrag() {
    if (!dragPointer) return;
    const pointerId = dragPointer.pointerId;
    dragPointer = null;
    try {
      canvas.releasePointerCapture?.(pointerId);
    } catch {}
  }

  function handlePointerDown(event) {
    if (disposed || !renderer || state.status !== 'ready') return;
    if (event?.button !== undefined && event.button !== 0) return;
    event?.preventDefault?.();
    dragPointer = {
      pointerId: event?.pointerId ?? 0,
      x: finiteNumber(event?.clientX, 0),
      y: finiteNumber(event?.clientY, 0),
    };
    try {
      canvas.setPointerCapture?.(dragPointer.pointerId);
    } catch {}
  }

  function handlePointerMove(event) {
    if (!dragPointer || !renderer || state.status !== 'ready') return;
    if (
      event?.pointerId !== undefined
      && dragPointer.pointerId !== 0
      && event.pointerId !== dragPointer.pointerId
    ) {
      return;
    }
    const nextX = finiteNumber(event?.clientX, dragPointer.x);
    const nextY = finiteNumber(event?.clientY, dragPointer.y);
    const deltaX = nextX - dragPointer.x;
    const deltaY = nextY - dragPointer.y;
    dragPointer.x = nextX;
    dragPointer.y = nextY;
    if (deltaX === 0 && deltaY === 0) return;
    event?.preventDefault?.();
    cameraCustomized = true;
    renderer.orbitBy(deltaX, deltaY);
    state.camera = currentCamera();
  }

  function handlePointerEnd(event) {
    if (
      !dragPointer
      || (
        event?.pointerId !== undefined
        && dragPointer.pointerId !== 0
        && event.pointerId !== dragPointer.pointerId
      )
    ) {
      return;
    }
    clearDrag();
  }

  function handleWheel(event) {
    if (disposed || !renderer || state.status !== 'ready') return;
    event?.preventDefault?.();
    const delta = finiteNumber(event?.deltaY, 0);
    if (delta === 0) return;
    cameraCustomized = true;
    renderer.zoomBy(delta);
    state.camera = currentCamera();
  }

  function handleDoubleClick(event) {
    if (disposed || !renderer || state.status !== 'ready') return;
    event?.preventDefault?.();
    resetView();
  }

  function handleContextLost(event) {
    if (disposed) return;
    event?.preventDefault?.();
    cancelFrameLoop();
    state.status = 'recovering';
    state.ready = false;
    notifyState();
  }

  function handleContextRestored() {
    if (disposed || !renderer || !activeActor) return;
    globalThis.queueMicrotask?.(() => {
      if (disposed || !renderer || !activeActor) return;
      try {
        state.status = 'ready';
        state.ready = true;
        const timestamp = nowMilliseconds();
        renderer.render(timestamp);
        state.frameCount += 1;
        state.lastFrameAt = timestamp;
        refreshFrameDiagnostics(timestamp);
        notifyState();
        scheduleFrameLoop();
      } catch (error) {
        fail(error);
      }
    });
  }

  function handleWindowResize() {
    resize();
  }

  if (canvas.style) {
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
  }
  canvas.addEventListener?.('pointerdown', handlePointerDown);
  canvas.addEventListener?.('pointermove', handlePointerMove);
  canvas.addEventListener?.('pointerup', handlePointerEnd);
  canvas.addEventListener?.('pointercancel', handlePointerEnd);
  canvas.addEventListener?.('wheel', handleWheel, { passive: false });
  canvas.addEventListener?.('dblclick', handleDoubleClick);
  canvas.addEventListener?.('webglcontextlost', handleContextLost);
  canvas.addEventListener?.('webglcontextrestored', handleContextRestored);
  globalThis.addEventListener?.('resize', handleWindowResize);

  async function waitForStageAssets(actor, summary, requestId) {
    const deadline = Date.now() + Math.max(1, finiteNumber(assetTimeoutMs, 1));
    let latestStats = null;
    while (!disposed && operationId === requestId) {
      let rendered = false;
      try {
        rendered = renderer.render(nowMilliseconds());
      } catch (error) {
        throw createStageError(
          'CHARACTER_STAGE_RENDER_FAILED',
          error?.message || '角色舞台渲染失败',
          error,
        );
      }
      if (rendered !== false) {
        latestStats = renderer.getRenderStats?.() ?? latestStats;
      }
      if (assetsSettled(renderer, actor, summary, latestStats)) {
        return { stale: false, timedOut: false, stats: latestStats };
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        return { stale: false, timedOut: true, stats: latestStats };
      }
      await wait(Math.min(
        Math.max(1, finiteNumber(assetPollMs, DEFAULT_ASSET_POLL_MS)),
        remaining,
      ));
    }
    return { stale: true, timedOut: false, stats: latestStats };
  }

  function prepareActorState(input, options = {}, fallbackPosition = null) {
    const actor = buildStageActor({
      ...input,
      actorId: options.actorId ?? input.actorId,
      faceCamera: options.faceCamera ?? input.faceCamera,
      fallbackPosition,
    });
    const summary = stageAppearanceSummary(actor);
    return {
      actor,
      summary,
      visualKey: stageVisualKey(actor),
    };
  }

  async function show(input, options = {}) {
    assertActive();
    if (!input || typeof input !== 'object') {
      throw createStageError(
        'CHARACTER_STAGE_INPUT_INVALID',
        '角色展示舞台需要角色与世界数据',
      );
    }
    const inputWorld = input.world;
    if (
      !inputWorld
      || typeof inputWorld !== 'object'
      || inputWorld.id === undefined
      || inputWorld.id === null
      || String(inputWorld.id).trim() === ''
    ) {
      throw createStageError(
        'CHARACTER_STAGE_WORLD_REQUIRED',
        '角色展示舞台缺少有效世界数据',
      );
    }
    const world = prepareStageWorld(inputWorld);
    const worldId = String(world.id);
    const requestId = ++operationId;
    cancelFrameLoop();
    clearDrag();
    const prepared = prepareActorState(input, options);
    activeWorld = world;
    activeActor = prepared.actor;
    activeAppearanceSummary = prepared.summary;
    terrainWorldId = worldId;
    state.status = 'loading';
    state.ready = false;
    state.worldId = worldId;
    state.worldName = world.name ?? null;
    state.actorId = prepared.actor.id;
    state.visualKey = prepared.visualKey;
    state.character = summarizeCharacter(prepared.actor);
    state.appearanceSummary = prepared.summary;
    state.terrainAvailable = null;
    state.renderStats = null;
    state.error = null;
    lastRenderStatsSignature = '';
    notifyState();
    try {
      if (!renderer) {
        renderer = createRenderer();
      }
      const entered = await renderer.enterWorld(world, {
        selfId: prepared.actor.id,
        self: prepared.actor,
        players: [prepared.actor],
        mobs: [],
      });
      if (disposed || requestId !== operationId) return getState();
      state.terrainAvailable = Boolean(entered?.terrainAvailable);
      renderer.resize?.();
      applyCamera(
        options.camera
          ?? (state.camera ? activeCameraOverrides : {}),
        true,
      );
      renderer.render(nowMilliseconds());
      const currentStats = currentRenderStats();
      if (!assetsSettled(
        renderer,
        prepared.actor,
        prepared.summary,
        currentStats,
      )) {
        const waited = await waitForStageAssets(
          prepared.actor,
          prepared.summary,
          requestId,
        );
        if (disposed || requestId !== operationId || waited.stale) {
          return getState();
        }
        if (waited.timedOut) {
          throw createStageError(
            'CHARACTER_STAGE_ASSET_TIMEOUT',
            '等待角色模型、装备贴图或装备附件超时',
          );
        }
      }
      if (disposed || requestId !== operationId) return getState();
      const timestamp = nowMilliseconds();
      renderer.render(timestamp);
      state.status = 'ready';
      state.ready = true;
      state.frameCount += 1;
      state.lastFrameAt = timestamp;
      refreshFrameDiagnostics(timestamp);
      notifyState();
      scheduleFrameLoop();
      return getState();
    } catch (error) {
      if (disposed || requestId !== operationId) return getState();
      fail(error, requestId);
      throw error;
    }
  }

  async function update(input, options = {}) {
    assertActive();
    if (!input || typeof input !== 'object') {
      throw createStageError(
        'CHARACTER_STAGE_INPUT_INVALID',
        '角色展示舞台更新需要角色数据',
      );
    }
    const requestedWorldId = input.world?.id === undefined
      ? null
      : String(input.world.id);
    if (
      !renderer
      || state.status !== 'ready'
      || !activeWorld
      || (requestedWorldId !== null && requestedWorldId !== state.worldId)
    ) {
      return show({
        ...input,
        world: input.world ?? activeWorld,
      }, options);
    }
    const requestId = ++operationId;
    cancelFrameLoop();
    const prepared = prepareActorState(
      input,
      { actorId: state.actorId, ...options },
      activeActor,
    );
    if (Math.hypot(
      prepared.actor.x - activeActor.x,
      prepared.actor.y - activeActor.y,
    ) > 0.5) {
      return show({
        ...input,
        world: input.world ?? activeWorld,
      }, options);
    }
    activeActor = prepared.actor;
    activeAppearanceSummary = prepared.summary;
    state.status = 'updating';
    state.ready = false;
    state.actorId = prepared.actor.id;
    state.visualKey = prepared.visualKey;
    state.character = summarizeCharacter(prepared.actor);
    state.appearanceSummary = prepared.summary;
    state.renderStats = null;
    state.error = null;
    lastRenderStatsSignature = '';
    notifyState();
    try {
      renderer.setActors({
        selfId: prepared.actor.id,
        self: prepared.actor,
        players: [prepared.actor],
        mobs: [],
      });
      if (options.camera) applyCamera(options.camera, true);
      const waited = await waitForStageAssets(
        prepared.actor,
        prepared.summary,
        requestId,
      );
      if (disposed || requestId !== operationId || waited.stale) {
        return getState();
      }
      if (waited.timedOut) {
        throw createStageError(
          'CHARACTER_STAGE_ASSET_TIMEOUT',
          '等待角色模型、装备贴图或装备附件超时',
        );
      }
      const timestamp = nowMilliseconds();
      renderer.render(timestamp);
      state.status = 'ready';
      state.ready = true;
      state.frameCount += 1;
      state.lastFrameAt = timestamp;
      refreshFrameDiagnostics(timestamp);
      notifyState();
      scheduleFrameLoop();
      return getState();
    } catch (error) {
      if (disposed || requestId !== operationId) return getState();
      fail(error, requestId);
      throw error;
    }
  }

  function orbitBy(deltaX, deltaY) {
    if (!renderer || state.status !== 'ready') return;
    cameraCustomized = true;
    renderer.orbitBy(deltaX, deltaY);
    state.camera = currentCamera();
    notifyState();
  }

  function zoomBy(deltaPixels) {
    if (!renderer || state.status !== 'ready') return;
    cameraCustomized = true;
    renderer.zoomBy(deltaPixels);
    state.camera = currentCamera();
    notifyState();
  }

  function resetView() {
    if (!renderer || state.status !== 'ready') return;
    applyCamera(null, true);
    notifyState();
  }

  function resize() {
    if (disposed || !renderer) return;
    renderer.resize?.();
    syncResponsiveCamera();
    notifyState();
  }

  function setToken(nextToken) {
    currentToken = nextToken;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    operationId += 1;
    cancelFrameLoop();
    clearDrag();
    canvas.removeEventListener?.('pointerdown', handlePointerDown);
    canvas.removeEventListener?.('pointermove', handlePointerMove);
    canvas.removeEventListener?.('pointerup', handlePointerEnd);
    canvas.removeEventListener?.('pointercancel', handlePointerEnd);
    canvas.removeEventListener?.('wheel', handleWheel, { passive: false });
    canvas.removeEventListener?.('dblclick', handleDoubleClick);
    canvas.removeEventListener?.('webglcontextlost', handleContextLost);
    canvas.removeEventListener?.('webglcontextrestored', handleContextRestored);
    globalThis.removeEventListener?.('resize', handleWindowResize);
    if (canvas.style) {
      canvas.style.touchAction = previousCanvasStyle.touchAction;
      canvas.style.cursor = previousCanvasStyle.cursor;
    }
    const currentRenderer = renderer;
    renderer = null;
    try {
      currentRenderer?.dispose?.();
    } catch {}
    state.status = 'disposed';
    state.ready = false;
    state.renderStats = null;
    state.error = null;
    activeWorld = null;
    activeActor = null;
    activeAppearanceSummary = null;
    getState();
    const snapshot = {
      ...state,
      ready: false,
      loading: false,
      degraded: false,
      appearanceSummary: null,
      appearanceTextures: [],
      faceTexture: null,
      weaponAttachments: [],
      attachments: [],
      canvas: currentMetrics(),
      camera: state.camera,
    };
    syncDataset(snapshot);
  }

  syncDataset(getState());

  return {
    show,
    update,
    resize,
    orbitBy,
    zoomBy,
    resetView,
    setToken,
    getState,
    getRenderStats: () => currentRenderStats(),
    dispose,
  };
}
