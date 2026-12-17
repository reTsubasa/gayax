import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildStageActor,
  createCharacterStage,
  portraitCameraForViewport,
  prepareStageWorld,
  STAGE_ACTOR_ID,
  STAGE_CAMERA_FACING_DIRECTION,
  STAGE_PORTRAIT_CAMERA,
  stageAppearanceSummary,
  stageVisualKey,
} from '../public/character-stage.js';
import { resolveActorModel } from '../public/world-renderer.js';

function createAppearance(overrides = {}) {
  return {
    source: 'gayax-web-character-appearance-v1',
    rulesSource: 'gayax-lookcode',
    lookcodeCount: 2,
    lookcodes: [101, 202],
    equippedSlots: [
      {
        slotIndex: 1,
        slotName: 'weapon_R',
        itemId: 1206,
        itemName: '旅行者短剑',
        lookcode: 202,
      },
    ],
    visibleGroups: ['Hair01', 'Head'],
    visibleGroupDetails: [
      {
        group: 'Hair01',
        visualSlot: 1,
        selectorTexture: 4,
      },
      {
        group: 'Head',
        visualSlot: 2,
        selectorTexture: 8,
      },
    ],
    weaponAttachments: [
      {
        slotIndex: 1,
        itemId: 1206,
        itemName: '旅行者短剑',
        weaponType: 'sword',
        selectorModel: 116,
        selectorTexture: 105,
        targetBoneName: 'Dummy_weapon_r',
        visible: true,
        webRenderReady: true,
        meshUrl: '/api/appearance-assets/meshes/0116.json?texture=0105',
        textureUrl: '/api/appearance-assets/textures/0105.png',
      },
    ],
    attachments: [],
    colors: {
      hairBeard: {
        entries: [
          {
            targetVisualSlot: 1,
            index: 2,
            resolved: true,
            hex: '#884422',
          },
        ],
      },
      body: { entries: [] },
      face: { entries: [] },
    },
    ...overrides,
  };
}

function createNonWeaponAttachments() {
  return [
    {
      kind: 'non-weapon-nif',
      sourceSlot: 17,
      sourceSlotIndex: 17,
      sourceSlotName: 'armor_shoulder',
      keySlot: 17,
      itemId: 20756,
      itemName: '誓约护肩',
      selectorModel: 224,
      selectorTexture: 134,
      targetBoneName: 'Dummy_shoulder_l',
      visible: true,
      webRenderReady: true,
      notRenderedReason: null,
      notRenderedDetail: null,
      meshUrl: '/api/appearance-assets/meshes/0224.json?texture=0134',
      textureUrl: '/api/appearance-assets/textures/0134.png',
      rulesSource: 'gayax-client-FUN_00428c10+dummy-map',
      bindingCertainty: 'A-confirmed',
      conditional: false,
    },
    {
      kind: 'non-weapon-nif',
      sourceSlot: 17,
      sourceSlotIndex: 17,
      sourceSlotName: 'armor_shoulder',
      keySlot: 17,
      itemId: 20756,
      itemName: '誓约护肩',
      selectorModel: 224,
      selectorTexture: 134,
      targetBoneName: 'Dummy_shoulder_r',
      visible: true,
      webRenderReady: true,
      notRenderedReason: null,
      notRenderedDetail: null,
      meshUrl: '/api/appearance-assets/meshes/0224.json?texture=0134',
      textureUrl: '/api/appearance-assets/textures/0134.png',
      rulesSource: 'gayax-client-FUN_00428c10+dummy-map',
      bindingCertainty: 'A-confirmed',
      conditional: false,
    },
    {
      kind: 'non-weapon-nif',
      sourceSlot: 16,
      sourceSlotIndex: 16,
      sourceSlotName: 'armor_head',
      keySlot: 16,
      itemId: 99003,
      itemName: '不可解析头盔',
      selectorModel: 135,
      selectorTexture: 10,
      targetBoneName: 'Dummy_helm',
      visible: true,
      webRenderReady: false,
      notRenderedReason: 'UNSUPPORTED_EQUIPMENT_NIF',
      notRenderedDetail: null,
      meshUrl: '/api/appearance-assets/meshes/0135.json?texture=0010',
      textureUrl: '/api/appearance-assets/textures/0010.png',
      rulesSource: 'gayax-client-FUN_00428c10+dummy-map',
      bindingCertainty: 'A-confirmed',
      conditional: true,
    },
  ];
}

function createWorld(overrides = {}) {
  return {
    id: 399,
    name: '日出之国 · 兰蒂',
    spawn: { x: 3830, y: 1375 },
    starterVillage: {
      spawn: { x: 3830, y: 1375 },
    },
    terrain: {
      mapWidth: 20000,
      mapHeight: 10000,
    },
    portals: [],
    props: [],
    ...overrides,
  };
}

function createCharacter(overrides = {}) {
  return {
    id: 6,
    name: '风铃星灵',
    raceId: 3,
    classId: 4,
    genderId: 2,
    x: 3830,
    y: 1375,
    dirX: 1,
    dirY: 0,
    color: '#65d6c4',
    ...overrides,
  };
}

function createFakeCanvas({
  width = 960,
  height = 720,
  pixelWidth = width * 2,
  pixelHeight = height * 2,
} = {}) {
  const listeners = new Map();
  const style = {
    touchAction: 'auto',
    cursor: 'default',
    setProperty(name, value) {
      this[name] = value;
    },
  };
  return {
    width: pixelWidth,
    height: pixelHeight,
    clientWidth: width,
    clientHeight: height,
    dataset: {},
    style,
    getBoundingClientRect: () => ({ width, height }),
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(listener);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },
    dispatch(type, event = {}) {
      const payload = {
        preventDefault() {},
        ...event,
      };
      for (const listener of [...(listeners.get(type) ?? [])]) {
        listener(payload);
      }
      return payload;
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0;
    },
    setPointerCapture() {},
    releasePointerCapture() {},
  };
}

function createFrameScheduler() {
  let nextHandle = 1;
  const frames = new Map();
  return {
    request(callback) {
      const handle = nextHandle;
      nextHandle += 1;
      frames.set(handle, callback);
      return handle;
    },
    cancel(handle) {
      frames.delete(handle);
    },
    flush(timestamp = 1000) {
      for (const [handle, callback] of [...frames.entries()]) {
        if (!frames.has(handle)) continue;
        frames.delete(handle);
        callback(timestamp);
      }
    },
    pendingCount() {
      return frames.size;
    },
  };
}

function createFakeRendererHarness({ deferredEnter = false } = {}) {
  const calls = {
    enterWorld: [],
    setActors: [],
    render: 0,
    resize: 0,
    setCamera: [],
    orbitBy: [],
    zoomBy: [],
    dispose: 0,
  };
  const queuedEnters = [];
  let enterGeneration = 0;
  let activeActor = null;
  let pendingAssets = false;
  let pendingRenders = 0;
  let rendererOptions = null;
  let faceStatusOverride = null;
  let equipmentStatusOverride = null;
  let assetsReady = false;
  let camera = {
    yaw: 0,
    pitch: 0.19948,
    distance: 680,
    heightOffset: 236,
  };
  let assetState = {
    models: [],
    textures: [],
    equipmentMeshes: [],
  };
  let stats = {
    total: 0,
    real: 0,
    fallback: 0,
    loading: 0,
    animated: 0,
    attachmentActors: 0,
    attachmentMeshes: 0,
    attachmentLoading: 0,
    attachmentErrors: {},
    animationErrors: {},
  };

  function refreshAssets(ready) {
    if (!activeActor) {
      assetsReady = false;
      assetState = { models: [], textures: [], equipmentMeshes: [] };
      stats = {
        total: 0,
        real: 0,
        fallback: 0,
        loading: 0,
        animated: 0,
        attachmentActors: 0,
        attachmentMeshes: 0,
        attachmentLoading: 0,
        attachmentErrors: {},
        animationErrors: {},
      };
      return;
    }
    const summary = stageAppearanceSummary(activeActor);
    const modelId = resolveActorModel(activeActor, 'self').id;
    const status = ready ? 'ready' : 'loading';
    const faceStatus = faceStatusOverride ?? status;
    const equipmentStatus = equipmentStatusOverride ?? status;
    const equipmentError = equipmentStatus === 'error'
      ? {
          code: 'EQUIPMENT_MESH_ERROR',
          message: '装备网格读取失败',
        }
      : null;
    const faceError = faceStatus === 'error'
      ? {
          code: 'CHARACTER_FACE_TEXTURE_NOT_FOUND',
          message: '脸部纹理 0368.png 读取失败 (404)',
        }
      : null;
    const visibleEquipment = [
      ...summary.visibleWeaponAttachments.map((entry) => ({
        ...entry,
        attachmentKind: 'weapon',
      })),
      ...summary.visibleAttachments.map((entry) => ({
        ...entry,
        attachmentKind: 'nonWeapon',
      })),
    ];
    const equipmentRecords = new Map();
    for (const entry of visibleEquipment) {
      const entryModelId = String(entry.selectorModel).padStart(4, '0');
      const entryTextureId = String(entry.selectorTexture).padStart(4, '0');
      equipmentRecords.set(`${entryModelId}:${entryTextureId}`, {
        modelId: entryModelId,
        textureId: entryTextureId,
        status: equipmentStatus,
        error: equipmentError,
      });
    }
    assetState = {
      models: modelId
        ? [{ id: modelId, status, error: null }]
        : [],
      textures: summary.appearanceTextures.map((entry) => ({
        url: entry.url,
        status,
        error: null,
      })).concat(
        summary.faceTexture
          ? [{
              kind: 'face',
              fileName: summary.faceTexture.fileName,
              url: summary.faceTexture.url,
              status: faceStatus,
              error: faceError,
            }]
          : [],
      ),
      equipmentMeshes: [...equipmentRecords.values()],
    };
    const weaponAttachmentCount = summary.visibleWeaponAttachmentCount;
    const nonWeaponAttachmentCount = summary.visibleAttachmentCount;
    const attachmentCount = weaponAttachmentCount + nonWeaponAttachmentCount;
    const equipmentReady = equipmentStatus === 'ready';
    const equipmentLoading = equipmentStatus === 'loading'
      || equipmentStatus === 'pending';
    const equipmentFailed = equipmentStatus === 'error';
    const attachmentStats = {
      attachmentActors: equipmentReady && attachmentCount > 0 ? 1 : 0,
      attachmentMeshes: equipmentReady ? attachmentCount : 0,
      attachmentLoading: equipmentLoading ? attachmentCount : 0,
      attachmentErrors: equipmentFailed
        ? { [equipmentError.code]: attachmentCount }
        : {},
      attachmentBones: equipmentReady
        ? visibleEquipment.reduce((counts, entry) => {
          const boneName = entry.targetBoneName;
          if (boneName) counts[boneName] = (counts[boneName] ?? 0) + 1;
          return counts;
        }, {})
        : {},
      weaponAttachmentActors:
        equipmentReady && weaponAttachmentCount > 0 ? 1 : 0,
      nonWeaponAttachmentActors:
        equipmentReady && nonWeaponAttachmentCount > 0 ? 1 : 0,
      weaponAttachmentMeshes:
        equipmentReady ? weaponAttachmentCount : 0,
      nonWeaponAttachmentMeshes:
        equipmentReady ? nonWeaponAttachmentCount : 0,
      attachmentLoadingByKind: equipmentLoading
        ? {
            weapon: weaponAttachmentCount,
            nonWeapon: nonWeaponAttachmentCount,
          }
        : {},
      attachmentErrorsByKind: equipmentFailed
        ? {
            weapon: weaponAttachmentCount,
            nonWeapon: nonWeaponAttachmentCount,
          }
        : {},
    };
    stats = ready
      ? {
          total: 1,
          real: 1,
          fallback: 0,
          loading: 0,
          animated: 1,
          actions: { idle: 1 },
          animationFallbacks: {},
          animationErrors: {},
          ...attachmentStats,
          faceActors: summary.faceTexture ? 1 : 0,
          faceTextures: faceStatus === 'ready' ? 1 : 0,
          faceLoading: faceStatus === 'loading' || faceStatus === 'pending' ? 1 : 0,
          faceTextureErrors: faceStatus === 'error'
            ? { [faceError.code]: 1 }
            : {},
          dynamicColorActors: 1,
          dynamicColorGroups: 1,
          selfHiddenForCamera: 0,
        }
      : {
          total: 1,
          real: 0,
          fallback: 1,
          loading: modelId ? 1 : 0,
          animated: 0,
          actions: {},
          animationFallbacks: {},
          animationErrors: {},
          ...attachmentStats,
          faceActors: summary.faceTexture ? 1 : 0,
          faceTextures: faceStatus === 'ready' ? 1 : 0,
          faceLoading: faceStatus === 'loading' || faceStatus === 'pending' ? 1 : 0,
          faceTextureErrors: faceStatus === 'error'
            ? { [faceError.code]: 1 }
            : {},
          dynamicColorActors: 0,
          dynamicColorGroups: 0,
          selfHiddenForCamera: 0,
        };
    assetsReady = ready;
  }

  const renderer = {
    enterWorld(world, actors) {
      enterGeneration += 1;
      const generation = enterGeneration;
      calls.enterWorld.push({ world, actors, generation });
      if (!deferredEnter) {
        activeActor = actors.self;
        pendingAssets = false;
        pendingRenders = 0;
        assetsReady = true;
        refreshAssets(true);
        return Promise.resolve({
          terrainAvailable: true,
          fallback: false,
          initialPatches: 9,
        });
      }
      return new Promise((resolve) => {
        queuedEnters.push({
          generation,
          actors,
          resolve() {
            if (generation === enterGeneration) {
              activeActor = actors.self;
              pendingAssets = false;
              pendingRenders = 0;
              assetsReady = true;
              refreshAssets(true);
              resolve({
                terrainAvailable: true,
                fallback: false,
                initialPatches: 9,
              });
              return;
            }
            resolve({
              terrainAvailable: false,
              fallback: false,
              initialPatches: 0,
              stale: true,
            });
          },
        });
      });
    },
    setActors(actors) {
      calls.setActors.push(actors);
      activeActor = actors.self;
      pendingAssets = true;
      pendingRenders = 2;
      assetsReady = false;
      refreshAssets(false);
    },
    render() {
      calls.render += 1;
      if (pendingAssets) {
        pendingRenders -= 1;
        if (pendingRenders <= 0) {
          pendingAssets = false;
          assetsReady = true;
          refreshAssets(true);
        } else {
          refreshAssets(false);
        }
      }
      return true;
    },
    resize() {
      calls.resize += 1;
    },
    getRenderStats() {
      return stats;
    },
    getCharacterAssetState() {
      return assetState;
    },
    getCamera() {
      return {
        ...camera,
        effectiveDistance: camera.distance,
      };
    },
    setCamera(nextCamera) {
      camera = { ...camera, ...nextCamera };
      calls.setCamera.push({ ...nextCamera });
    },
    orbitBy(deltaX, deltaY) {
      calls.orbitBy.push([deltaX, deltaY]);
      camera.yaw -= deltaX * 0.005;
      camera.pitch += deltaY * 0.004;
    },
    zoomBy(deltaPixels) {
      calls.zoomBy.push(deltaPixels);
      camera.distance *= Math.exp(deltaPixels * 0.0012);
    },
    dispose() {
      calls.dispose += 1;
    },
  };

  return {
    calls,
    queuedEnters,
    factory(options) {
      rendererOptions = options;
      return renderer;
    },
    getOptions() {
      return rendererOptions;
    },
    setFaceStatus(status) {
      faceStatusOverride = status;
      refreshAssets(assetsReady);
    },
    setEquipmentStatus(status) {
      equipmentStatusOverride = status;
      refreshAssets(assetsReady);
    },
    resolveEnter(index) {
      queuedEnters[index]?.resolve();
    },
  };
}

test('portrait camera adapts to viewport aspect and clamps overrides', () => {
  const wide = portraitCameraForViewport(1600, 900);
  const square = portraitCameraForViewport(800, 800);
  const portrait = portraitCameraForViewport(480, 900);
  const highResolutionSameAspect = portraitCameraForViewport(1920, 1080);

  assert.ok(wide.distance > square.distance);
  assert.ok(square.distance > portrait.distance);
  assert.equal(portrait.distance, 120);
  assert.ok(Math.abs(wide.distance - portraitCameraForViewport(1600, 900).distance) < 1e-9);
  assert.ok(Math.abs(wide.distance - highResolutionSameAspect.distance) < 1e-9);
  assert.equal(wide.yaw, 0);
  assert.equal(wide.heightOffset, 112);
  assert.equal(wide.pitch, STAGE_PORTRAIT_CAMERA.pitch);

  const overridden = portraitCameraForViewport(960, 720, {
    yaw: 0.75,
    pitch: -4,
    distance: 9999,
    heightOffset: 9999,
  });
  assert.equal(overridden.yaw, 0.75);
  assert.equal(overridden.pitch, -Math.PI / 2);
  assert.equal(overridden.distance, 1500);
  assert.equal(overridden.heightOffset, 400);
});

test('portrait world keeps real terrain and removes obstructing scene layers', () => {
  const terrain = { mapWidth: 20000, mapHeight: 10000 };
  const source = createWorld({
    terrain,
    portals: [{ id: 'portal-1', x: 1, y: 2 }],
    props: [{ id: 'prop-1', x: 3, y: 4 }],
    obstacles: [{ x: 5, y: 6 }],
    environmentScene: { records: [{ id: 'tree' }] },
    vegetationScene: { records: [{ id: 'grass' }] },
    scatterScene: { records: [{ id: 'crate' }] },
    interiorScene: { id: 101 },
  });
  const prepared = prepareStageWorld(source);
  assert.notEqual(prepared, source);
  assert.equal(prepared.terrain, terrain);
  assert.equal(prepared.id, source.id);
  assert.equal(prepared.spawn, source.spawn);
  assert.deepEqual(prepared.portals, []);
  assert.deepEqual(prepared.props, []);
  assert.deepEqual(prepared.obstacles, []);
  assert.equal(prepared.environmentScene, null);
  assert.equal(prepared.vegetationScene, null);
  assert.equal(prepared.scatterScene, null);
  assert.equal(prepared.scatterSceneCount, 0);
  assert.equal(prepared.interiorScene, null);
  assert.equal(prepared.portalCount, 0);
  assert.equal(prepared.propCount, 0);
  assert.equal(source.portals.length, 1);
  assert.equal(source.props.length, 1);
  assert.equal(source.environmentScene.records.length, 1);
  assert.equal(source.vegetationScene.records.length, 1);
  assert.equal(source.scatterScene.records.length, 1);
  assert.equal(source.interiorScene.id, 101);
});

test('stage actor and appearance helpers keep real model, texture and weapon data', () => {
  const appearance = createAppearance();
  const actor = buildStageActor({
    character: createCharacter(),
    appearance,
    world: createWorld(),
  });
  assert.equal(actor.id, 6);
  assert.equal(actor.raceId, 3);
  assert.equal(actor.classId, 4);
  assert.equal(actor.genderId, 2);
  assert.equal(actor.x, 3830);
  assert.equal(actor.y, 1375);
  assert.equal(actor.rx, 3830);
  assert.equal(actor.ry, 1375);
  assert.deepEqual(
    { dirX: actor.dirX, dirY: actor.dirY },
    STAGE_CAMERA_FACING_DIRECTION,
  );
  assert.equal(actor.animationAction, 'idle');
  assert.equal(actor.dead, false);
  assert.equal(actor.appearance, appearance);
  assert.equal(resolveActorModel(actor, 'self').id, 'p0008');

  const previewActor = buildStageActor({
    raceId: 1,
    classId: 2,
    genderId: 1,
    appearance,
    world: createWorld({
      spawn: { x: 1038, y: 13035.6015625 },
      starterVillage: {
        spawn: { x: 1038, y: 13035.6015625 },
      },
    }),
  });
  assert.equal(previewActor.id, STAGE_ACTOR_ID);
  assert.equal(previewActor.raceId, 1);
  assert.equal(previewActor.x, 1038);
  assert.equal(previewActor.y, 13035.6015625);

  const directionActor = buildStageActor({
    character: createCharacter({ dirX: 0.6, dirY: -0.8 }),
    appearance,
    world: createWorld(),
    faceCamera: false,
  });
  assert.equal(directionActor.dirX, 0.6);
  assert.equal(directionActor.dirY, -0.8);

  const summary = stageAppearanceSummary(actor);
  assert.deepEqual(summary.visibleGroups, ['Hair01', 'Head']);
  assert.deepEqual(summary.textureIds, [4, 8, 105]);
  assert.equal(summary.faceTexture.modelId, 'p0008');
  assert.equal(summary.faceTexture.textureId, 368);
  assert.equal(summary.faceTexture.fileName, '0368.png');
  assert.equal(
    summary.faceTexture.url,
    '/api/character-assets/faces/0368.png',
  );
  assert.deepEqual(
    summary.appearanceTextures.map((entry) => entry.url),
    [
      '/api/appearance-assets/textures/0004.png',
      '/api/appearance-assets/textures/0008.png',
    ],
  );
  assert.equal(summary.visibleWeaponAttachmentCount, 1);
  assert.equal(
    summary.visibleWeaponAttachments[0].targetBoneName,
    'Dummy_weapon_r',
  );
  assert.deepEqual(summary.attachments, []);
  assert.equal(summary.visibleAttachmentCount, 0);

  const initialKey = stageVisualKey(actor);
  assert.match(initialKey, /^gx-[0-9a-f]{8}$/);
  assert.equal(stageVisualKey({ ...actor }), initialKey);
  const changedAppearance = createAppearance({
    visibleGroups: ['Hair01', 'Head', 'Robebody'],
  });
  const changedActor = buildStageActor({
    character: createCharacter(),
    appearance: changedAppearance,
    world: createWorld(),
  });
  assert.notEqual(stageVisualKey(changedActor), initialKey);
  const changedFaceActor = buildStageActor({
    character: createCharacter({ faceIndex: 2 }),
    appearance,
    world: createWorld(),
  });
  assert.notEqual(stageVisualKey(changedFaceActor), initialKey);

  const attachments = createNonWeaponAttachments();
  const attachedAppearance = createAppearance({ attachments });
  const attachedActor = buildStageActor({
    character: createCharacter(),
    appearance: attachedAppearance,
    world: createWorld(),
  });
  const attachedSummary = stageAppearanceSummary(attachedActor);
  assert.equal(attachedSummary.attachments.length, 3);
  assert.equal(attachedSummary.visibleAttachmentCount, 2);
  assert.deepEqual(
    attachedSummary.visibleAttachments.map((entry) => [
      entry.sourceSlotIndex,
      entry.keySlot,
      entry.selectorModel,
      entry.selectorTexture,
      entry.targetBoneName,
    ]),
    [
      [17, 17, 224, 134, 'Dummy_shoulder_l'],
      [17, 17, 224, 134, 'Dummy_shoulder_r'],
    ],
  );
  const diagnosticAttachment = attachedSummary.attachments.find(
    (entry) => entry.keySlot === 16,
  );
  assert.equal(diagnosticAttachment.webRenderReady, false);
  assert.equal(
    diagnosticAttachment.notRenderedReason,
    'UNSUPPORTED_EQUIPMENT_NIF',
  );
  assert.deepEqual(attachedSummary.textureIds, [4, 8, 105, 134]);
  const attachedKey = stageVisualKey(attachedActor);
  assert.notEqual(attachedKey, initialKey);
  const changedAttachmentActor = buildStageActor({
    character: createCharacter(),
    appearance: createAppearance({
      attachments: attachments.slice(1),
    }),
    world: createWorld(),
  });
  assert.notEqual(stageVisualKey(changedAttachmentActor), attachedKey);
});

test('character stage shows real assets, authenticates fetches and cleans up', async () => {
  const canvas = createFakeCanvas();
  const scheduler = createFrameScheduler();
  const harness = createFakeRendererHarness();
  const requests = [];
  const states = [];
  const errors = [];
  const stage = createCharacterStage({
    canvas,
    token: 'stage-token',
    fetchImpl: async (url, options) => {
      requests.push({ url, options });
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(0),
      };
    },
    rendererFactory: harness.factory,
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
    wait: async () => {},
    onState: (snapshot) => states.push(snapshot),
    onError: (error) => errors.push(error),
  });
  const appearance = createAppearance();
  const shown = await stage.show({
    world: createWorld(),
    character: createCharacter(),
    appearance,
  });

  assert.equal(errors.length, 0);
  assert.equal(shown.status, 'ready');
  assert.equal(shown.ready, true);
  assert.equal(shown.degraded, false);
  assert.equal(shown.presentation.worldLayers, 'terrain-only');
  assert.deepEqual(
    shown.presentation.omittedLayers,
    [
      'portals',
      'props',
      'environmentScene',
      'vegetationScene',
      'scatterScene',
      'interiorScene',
      'obstacles',
    ],
  );
  assert.equal(shown.worldId, '399');
  assert.equal(shown.actorId, 6);
  assert.equal(shown.character.modelId, 'p0008');
  assert.match(shown.visualKey, /^gx-[0-9a-f]{8}$/);
  assert.equal(shown.renderStats.real, 1);
  assert.equal(shown.renderStats.fallback, 0);
  assert.equal(shown.renderStats.animated, 1);
  assert.equal(shown.renderStats.attachmentMeshes, 1);
  assert.equal(shown.appearanceTextures.length, 2);
  assert.ok(shown.appearanceTextures.every((entry) => entry.status === 'ready'));
  assert.equal(shown.faceTexture.status, 'ready');
  assert.equal(shown.faceTexture.textureId, 368);
  assert.equal(shown.weaponAttachments[0].status, 'ready');
  assert.equal(shown.weaponAttachments[0].targetBoneName, 'Dummy_weapon_r');
  assert.deepEqual(shown.attachments, []);

  assert.equal(canvas.dataset.stageStatus, 'ready');
  assert.equal(canvas.dataset.stageReady, 'true');
  assert.equal(canvas.dataset.stageDegraded, 'false');
  assert.equal(canvas.dataset.stageModelId, 'p0008');
  assert.equal(canvas.dataset.stageVisualKey, shown.visualKey);
  assert.equal(canvas.dataset.stageReal, '1');
  assert.equal(canvas.dataset.stageFallback, '0');
  assert.equal(canvas.dataset.stageAttachmentMeshes, '1');
  assert.equal(
    canvas.dataset.stageFaceTexture,
    '/api/character-assets/faces/0368.png',
  );
  assert.equal(canvas.dataset.stageFaceLoading, '0');
  assert.equal(canvas.dataset.stageVisibleGroups, 'Hair01,Head');
  assert.equal(canvas.dataset.stageTextureIds, '4,8,105');
  assert.equal(canvas.dataset.stageTextureStates, 'ready:2');
  assert.equal(canvas.dataset.stageAttachmentStates, 'ready:1');
  assert.equal(canvas.dataset.stageWeaponAttachmentStates, 'ready:1');
  assert.equal(canvas.dataset.stageNonWeaponAttachmentStates, '');
  assert.equal(canvas.style.touchAction, 'none');
  assert.equal(canvas.style.cursor, 'grab');
  assert.ok(states.some((entry) => entry.status === 'loading'));
  assert.ok(states.some((entry) => entry.status === 'ready'));

  const options = harness.getOptions();
  await options.fetchTerrainPatch(3, 4);
  await options.fetchCharacterModel('p0008', '/api/character-assets/models/p0008.json');
  assert.match(
    requests[0].url,
    /^\/api\/worlds\/399\/terrain\/patches\/3\/4$/,
  );
  assert.equal(requests[0].options.headers.Authorization, 'Bearer stage-token');
  assert.equal(requests[1].options.headers.Authorization, 'Bearer stage-token');

  const framesBeforeFlush = shown.frameCount;
  scheduler.flush(2000);
  assert.equal(stage.getState().frameCount, framesBeforeFlush + 1);
  assert.equal(scheduler.pendingCount(), 1);

  stage.dispose();
  assert.equal(harness.calls.dispose, 1);
  assert.equal(scheduler.pendingCount(), 0);
  assert.equal(canvas.listenerCount('pointerdown'), 0);
  assert.equal(canvas.listenerCount('wheel'), 0);
  assert.equal(canvas.style.touchAction, 'auto');
  assert.equal(canvas.style.cursor, 'default');
  assert.equal(stage.getState().status, 'disposed');
  assert.equal(canvas.dataset.stageStatus, 'disposed');
  await assert.rejects(
    stage.show({
      world: createWorld(),
      character: createCharacter(),
      appearance,
    }),
    (error) => error.code === 'CHARACTER_STAGE_DISPOSED',
  );
});

test('character stage waits for the real face texture and degrades explicitly on failure', async () => {
  const canvas = createFakeCanvas();
  const scheduler = createFrameScheduler();
  const harness = createFakeRendererHarness();
  harness.setFaceStatus('loading');
  let waits = 0;
  const loadingStage = createCharacterStage({
    canvas,
    token: 'face-token',
    fetchImpl: async () => ({ ok: true, status: 200 }),
    rendererFactory: harness.factory,
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
    wait: async () => {
      waits += 1;
      harness.setFaceStatus('ready');
    },
    assetPollMs: 1,
  });
  const ready = await loadingStage.show({
    world: createWorld(),
    character: createCharacter(),
    appearance: createAppearance(),
  });
  assert.ok(waits >= 1);
  assert.equal(ready.status, 'ready');
  assert.equal(ready.faceTexture.status, 'ready');
  assert.equal(ready.renderStats.faceTextures, 1);
  assert.equal(ready.renderStats.faceLoading, 0);
  loadingStage.dispose();

  const failedCanvas = createFakeCanvas();
  const failedHarness = createFakeRendererHarness();
  failedHarness.setFaceStatus('error');
  const failedStage = createCharacterStage({
    canvas: failedCanvas,
    token: 'face-error-token',
    fetchImpl: async () => ({ ok: true, status: 200 }),
    rendererFactory: failedHarness.factory,
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
    wait: async () => {},
  });
  const degraded = await failedStage.show({
    world: createWorld(),
    character: createCharacter(),
    appearance: createAppearance(),
  });
  assert.equal(degraded.status, 'ready');
  assert.equal(degraded.ready, true);
  assert.equal(degraded.degraded, true);
  assert.equal(degraded.faceTexture.status, 'error');
  assert.equal(degraded.faceTexture.error.code, 'CHARACTER_FACE_TEXTURE_NOT_FOUND');
  assert.equal(
    degraded.renderStats.faceTextureErrors.CHARACTER_FACE_TEXTURE_NOT_FOUND,
    1,
  );
  assert.equal(failedCanvas.dataset.stageDegraded, 'true');
  assert.equal(failedCanvas.dataset.stageFaceTexture, '/api/character-assets/faces/0368.png');
  failedStage.dispose();
});

test('character stage waits for non-weapon appearance attachments and reports state', async () => {
  const canvas = createFakeCanvas();
  const scheduler = createFrameScheduler();
  const harness = createFakeRendererHarness();
  harness.setEquipmentStatus('loading');
  let waits = 0;
  let observedLoading = false;
  const stage = createCharacterStage({
    canvas,
    token: 'attachment-token',
    fetchImpl: async () => ({ ok: true, status: 200 }),
    rendererFactory: harness.factory,
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
    wait: async () => {
      waits += 1;
      if (waits === 1) {
        observedLoading = (
          stage.getState().status === 'loading'
          && stage.getState().ready === false
          && canvas.dataset.stageReady === 'false'
        );
      }
      harness.setEquipmentStatus('ready');
    },
    assetPollMs: 1,
  });
  const appearance = createAppearance({
    attachments: createNonWeaponAttachments(),
  });
  const shown = await stage.show({
    world: createWorld(),
    character: createCharacter(),
    appearance,
  });

  assert.equal(observedLoading, true);
  assert.ok(waits >= 1);
  assert.equal(shown.status, 'ready');
  assert.equal(shown.ready, true);
  assert.equal(shown.degraded, false);
  assert.equal(shown.appearanceSummary.attachments.length, 3);
  assert.equal(shown.appearanceSummary.visibleAttachmentCount, 2);
  assert.deepEqual(
    shown.attachments.map((entry) => [
      entry.targetBoneName,
      entry.status,
      entry.notRenderedReason,
    ]),
    [
      ['Dummy_shoulder_l', 'ready', null],
      ['Dummy_shoulder_r', 'ready', null],
    ],
  );
  assert.equal(shown.renderStats.attachmentMeshes, 3);
  assert.equal(shown.renderStats.weaponAttachmentMeshes, 1);
  assert.equal(shown.renderStats.nonWeaponAttachmentMeshes, 2);
  assert.equal(canvas.dataset.stageAttachmentStates, 'ready:3');
  assert.equal(canvas.dataset.stageWeaponAttachmentStates, 'ready:1');
  assert.equal(canvas.dataset.stageNonWeaponAttachmentStates, 'ready:2');
  assert.equal(canvas.dataset.stageTextureIds, '4,8,105,134');
  stage.dispose();

  const failedCanvas = createFakeCanvas();
  const failedHarness = createFakeRendererHarness();
  failedHarness.setEquipmentStatus('error');
  const failedStage = createCharacterStage({
    canvas: failedCanvas,
    token: 'attachment-error-token',
    fetchImpl: async () => ({ ok: true, status: 200 }),
    rendererFactory: failedHarness.factory,
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
    wait: async () => {},
  });
  const failedAppearance = createAppearance({
    weaponAttachments: [],
    attachments: createNonWeaponAttachments(),
  });
  const degraded = await failedStage.show({
    world: createWorld(),
    character: createCharacter(),
    appearance: failedAppearance,
  });
  assert.equal(degraded.status, 'ready');
  assert.equal(degraded.degraded, true);
  assert.deepEqual(
    degraded.attachments.map((entry) => [
      entry.status,
      entry.error?.code ?? null,
    ]),
    [
      ['error', 'EQUIPMENT_MESH_ERROR'],
      ['error', 'EQUIPMENT_MESH_ERROR'],
    ],
  );
  assert.equal(failedCanvas.dataset.stageDegraded, 'true');
  assert.equal(failedCanvas.dataset.stageAttachmentStates, 'error:2');
  assert.equal(failedCanvas.dataset.stageNonWeaponAttachmentStates, 'error:2');
  failedStage.dispose();
});

test('character stage updates same-world appearance without resetting user view', async () => {
  const canvas = createFakeCanvas();
  const scheduler = createFrameScheduler();
  const harness = createFakeRendererHarness();
  const stage = createCharacterStage({
    canvas,
    token: 'update-token',
    fetchImpl: async () => ({ ok: true, status: 200 }),
    rendererFactory: harness.factory,
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
    wait: async () => {},
    assetPollMs: 1,
  });
  const world = createWorld();
  const appearance = createAppearance();
  const initial = await stage.show({
    world,
    character: createCharacter(),
    appearance,
  });
  const setCameraCount = harness.calls.setCamera.length;
  stage.orbitBy(32, -10);
  const customizedCamera = stage.getState().camera.actual;

  const updated = await stage.update({
    character: createCharacter({ genderId: 1 }),
    appearance: createAppearance({
      weaponAttachments: [],
      visibleGroups: ['Hair01', 'Head', 'Robebody'],
    }),
  });
  assert.equal(harness.calls.setActors.length, 1);
  assert.equal(harness.calls.enterWorld.length, 1);
  assert.equal(updated.status, 'ready');
  assert.equal(updated.character.modelId, 'p0007');
  assert.notEqual(updated.visualKey, initial.visualKey);
  assert.equal(updated.renderStats.real, 1);
  assert.equal(updated.renderStats.attachmentMeshes, 0);
  assert.equal(updated.appearanceTextures.length, 2);
  assert.ok(updated.appearanceTextures.every((entry) => entry.status === 'ready'));
  assert.equal(harness.calls.setCamera.length, setCameraCount);
  assert.equal(
    stage.getState().camera.actual.yaw,
    customizedCamera.yaw,
  );
  assert.equal(
    stage.getState().camera.actual.distance,
    customizedCamera.distance,
  );
  assert.equal(scheduler.pendingCount(), 1);

  const switchedWorld = createWorld({
    id: 199,
    name: '北海之国 · 图本萨',
    spawn: { x: 1038, y: 13035.6015625 },
    starterVillage: { spawn: { x: 1038, y: 13035.6015625 } },
  });
  const switched = await stage.update({
    world: switchedWorld,
    character: createCharacter({
      id: 7,
      raceId: 1,
      genderId: 1,
      x: 1038,
      y: 13035.6015625,
    }),
    appearance,
  });
  assert.equal(harness.calls.enterWorld.length, 2);
  assert.equal(harness.calls.enterWorld[1].world.id, 199);
  assert.equal(switched.worldId, '199');
  assert.equal(switched.character.modelId, 'p0001');
  assert.equal(switched.renderStats.real, 1);
  stage.dispose();
});

test('pointer, wheel and double-click controls orbit, zoom and reset the portrait', async () => {
  const canvas = createFakeCanvas();
  const scheduler = createFrameScheduler();
  const harness = createFakeRendererHarness();
  const stage = createCharacterStage({
    canvas,
    token: 'controls-token',
    fetchImpl: async () => ({ ok: true, status: 200 }),
    rendererFactory: harness.factory,
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
    wait: async () => {},
  });
  await stage.show({
    world: createWorld(),
    character: createCharacter(),
    appearance: createAppearance(),
  });
  const initialDistance = stage.getState().camera.actual.distance;

  canvas.dispatch('pointerdown', {
    button: 0,
    pointerId: 7,
    clientX: 100,
    clientY: 120,
  });
  canvas.dispatch('pointermove', {
    pointerId: 7,
    clientX: 150,
    clientY: 90,
  });
  canvas.dispatch('pointerup', {
    pointerId: 7,
    clientX: 150,
    clientY: 90,
  });
  assert.deepEqual(harness.calls.orbitBy, [[50, -30]]);

  canvas.dispatch('wheel', { deltaY: 120 });
  assert.deepEqual(harness.calls.zoomBy, [120]);
  const zoomedDistance = stage.getState().camera.actual.distance;
  assert.ok(zoomedDistance > initialDistance);

  canvas.dispatch('dblclick', {});
  assert.ok(
    Math.abs(stage.getState().camera.actual.distance - initialDistance) < 1e-9,
  );
  assert.ok(
    Math.abs(stage.getState().camera.actual.yaw - 0) < 1e-9,
  );
  stage.dispose();
});

test('stale show calls cannot overwrite the newest selected character', async () => {
  const canvas = createFakeCanvas();
  const scheduler = createFrameScheduler();
  const harness = createFakeRendererHarness({ deferredEnter: true });
  const stage = createCharacterStage({
    canvas,
    token: 'concurrent-token',
    fetchImpl: async () => ({ ok: true, status: 200 }),
    rendererFactory: harness.factory,
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
    wait: async () => {},
  });
  const firstShow = stage.show({
    world: createWorld(),
    character: createCharacter({ id: 6, raceId: 3 }),
    appearance: createAppearance(),
  });
  const secondShow = stage.show({
    world: createWorld({ id: 199 }),
    character: createCharacter({
      id: 7,
      name: '北海旅者',
      raceId: 1,
      genderId: 1,
      x: 1038,
      y: 13035.6015625,
    }),
    appearance: createAppearance(),
  });
  assert.equal(harness.queuedEnters.length, 2);

  harness.resolveEnter(1);
  const newest = await secondShow;
  harness.resolveEnter(0);
  await firstShow;
  const settled = stage.getState();
  assert.equal(newest.worldId, '199');
  assert.equal(newest.actorId, 7);
  assert.equal(newest.character.modelId, 'p0001');
  assert.equal(settled.worldId, '199');
  assert.equal(settled.actorId, 7);
  assert.equal(settled.character.modelId, 'p0001');
  assert.equal(settled.renderStats.real, 1);
  assert.equal(settled.status, 'ready');
  stage.dispose();
});

test('renderer failures surface through state, dataset and onError', async () => {
  const canvas = createFakeCanvas();
  const scheduler = createFrameScheduler();
  const errors = [];
  let disposeCount = 0;
  const stage = createCharacterStage({
    canvas,
    token: 'error-token',
    fetchImpl: async () => ({ ok: true, status: 200 }),
    rendererFactory: () => ({
      enterWorld: async () => {
        const error = new Error('模型资源损坏');
        error.code = 'MODEL_CORRUPTED';
        throw error;
      },
      setActors() {},
      render() {
        return true;
      },
      resize() {},
      getRenderStats() {
        return { total: 0, real: 0, fallback: 0, loading: 0 };
      },
      getCharacterAssetState() {
        return { models: [], textures: [], equipmentMeshes: [] };
      },
      getCamera() {
        return { yaw: 0, pitch: 0, distance: 200, heightOffset: 50 };
      },
      setCamera() {},
      orbitBy() {},
      zoomBy() {},
      dispose() {
        disposeCount += 1;
      },
    }),
    requestFrame: scheduler.request,
    cancelFrame: scheduler.cancel,
    onError: (error) => errors.push(error),
  });

  await assert.rejects(
    stage.show({
      world: createWorld(),
      character: createCharacter(),
      appearance: createAppearance(),
    }),
    (error) => error.code === 'MODEL_CORRUPTED',
  );
  const failed = stage.getState();
  assert.equal(failed.status, 'error');
  assert.equal(failed.ready, false);
  assert.equal(failed.error.code, 'MODEL_CORRUPTED');
  assert.equal(canvas.dataset.stageStatus, 'error');
  assert.equal(canvas.dataset.stageErrorCode, 'MODEL_CORRUPTED');
  assert.equal(errors.length, 1);
  assert.equal(errors[0].message, '模型资源损坏');
  assert.equal(scheduler.pendingCount(), 0);
  stage.dispose();
  assert.equal(disposeCount, 1);
});
