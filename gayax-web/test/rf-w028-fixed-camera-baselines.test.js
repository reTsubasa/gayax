import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  RF_W028_CAMERA_SPEC,
  RF_W028_EXPECTED_OUTDOOR_TOTALS,
  RF_W028_FIXED_RAF_MS,
  RF_W028_INTERIOR_EXPECTATIONS,
  RF_W028_ISSUE,
  RF_W028_MANIFEST_SCHEMA,
  RF_W028_OUTDOOR_ZONE_IDS,
  RF_W028_PRE_MAPPING,
  RF_W028_RAMP_FRAMES,
  RF_W028_RESIDUAL_LEDGER,
  RF_W028_SCHEMA,
  RF_W028_STATUS,
  RF_W028_VIEWPORT,
  RF_W028_WATER_SUMMARY,
  RF_W028_ZONE_IDS,
  RF_W028_ZONE_RUNS,
  assertFixedCameraContract,
  buildRfW028ArtifactNames,
  buildRfW028Artifacts,
  buildRfW028BaselinePlan,
  compactCamera,
  compactMovement,
  renderRfW028Markdown,
  stableValue,
  verifyArtifactDirectory,
} from '../scripts/qa-rf-w028-17-zone-fixed-cameras.mjs';
import { findTravelPath } from '../src/travel-network.js';
import { WORLDS } from '../src/worlds.js';

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const WATER_IDS = Object.freeze({
  199: ['w1', 'w2', 'w3', 'w4', 'w5'],
  299: ['w6', 'w7', 'w8', 'w9', 'w10'],
  399: ['w11', 'w12', 'w13', 'w14', 'w15'],
  410: ['w16', 'w17', 'w18', 'w19', 'w20', 'w21', 'w22', 'w23'],
  499: ['w1', 'w2', 'w3', 'w4', 'w24', 'w25', 'w26', 'w27'],
  599: ['w1', 'w2', 'w3', 'w4'],
});

let planPromise = null;
let fixturePromise = null;

function getPlan() {
  if (!planPromise) {
    planPromise = Promise.resolve().then(() => buildRfW028BaselinePlan());
  }
  return planPromise;
}

function getFixture() {
  if (!fixturePromise) {
    fixturePromise = getPlan().then((plan) => buildFixture(plan));
  }
  return fixturePromise;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function syntheticPng(seed = 0x5a) {
  const buffer = Buffer.alloc(52_000, seed);
  PNG_SIGNATURE.copy(buffer, 0);
  buffer.writeUInt32BE(13, 8);
  buffer.write('IHDR', 12, 'ascii');
  buffer.writeUInt32BE(RF_W028_VIEWPORT.width, 16);
  buffer.writeUInt32BE(RF_W028_VIEWPORT.height, 20);
  return buffer;
}

function normalizeSignedAngle(value) {
  const turn = Math.PI * 2;
  return ((((value % turn) + turn + Math.PI) % turn) - Math.PI);
}

function makeMovement(planEntry) {
  const spawn = stableValue(planEntry.spawn);
  return {
    x: spawn.x,
    y: spawn.y,
    authoritativeX: spawn.x,
    authoritativeY: spawn.y,
    predictedX: spawn.x,
    predictedY: spawn.y,
    visualX: spawn.x,
    visualY: spawn.y,
    visualVx: 0,
    visualVy: 0,
    visualLag: 0,
    predictionError: 0,
    autoApproach: null,
    speed: 10,
    dirX: 0,
    dirY: 0,
    terrainCollisionUsable: planEntry.category === 'outdoor',
    z: 0,
    rz: 0,
    vz: 0,
    grounded: true,
    jumpSeq: 0,
    jumpPrediction: null,
  };
}

function makeOcclusion(planEntry, expected) {
  if (planEntry.category !== 'interior') {
    return {
      active: false,
      authoritativeCollision: false,
      reason: 'no-interior-scene',
    };
  }
  return {
    active: true,
    authoritativeCollision: false,
    bvh: {
      includeTransparent: false,
      nodeCount: expected.bvhNodes,
      sourceTriangleCount: expected.bvhSourceTriangles,
      triangleCount: expected.bvhTriangles,
    },
    collided: false,
    collisionLayer: 'presentation-only',
    effectiveDistance: RF_W028_CAMERA_SPEC.distance,
    error: null,
    requestedDistance: RF_W028_CAMERA_SPEC.distance,
    sceneId: `z${expected.assetZoneId}`,
  };
}

function makeCamera(planEntry, movement) {
  const fallbackYaw = planEntry.spawnHeading === null
    ? 0
    : normalizeSignedAngle(
      (-planEntry.spawnHeading * Math.PI) / 180,
    );
  const target = [
    movement.x,
    RF_W028_CAMERA_SPEC.heightOffset,
    movement.y,
  ];
  const pitch = RF_W028_CAMERA_SPEC.pitch;
  const distance = RF_W028_CAMERA_SPEC.distance;
  const horizontal = Math.cos(pitch) * distance;
  const eye = [
    target[0] - Math.sin(fallbackYaw) * horizontal,
    target[1] + Math.sin(pitch) * distance,
    target[2] + Math.cos(fallbackYaw) * horizontal,
  ];
  const fovHorizontal = RF_W028_CAMERA_SPEC.fovHorizontal;
  return {
    yaw: fallbackYaw,
    pitch,
    distance,
    effectiveDistance: distance,
    heightOffset: RF_W028_CAMERA_SPEC.heightOffset,
    fovHorizontal,
    fovY: 2 * Math.atan(
      Math.tan(fovHorizontal / 2)
      / (RF_W028_VIEWPORT.width / RF_W028_VIEWPORT.height),
    ),
    near: RF_W028_CAMERA_SPEC.near,
    far: RF_W028_CAMERA_SPEC.far,
    target,
    eye,
    follow: {
      position: [...target],
      target: [...target],
      velocity: [0, 0, 0],
      lagDistance: 0,
      snapped: true,
      at: RF_W028_FIXED_RAF_MS,
    },
    entryFraming: {
      clusterRecordCount: 0,
      distance: null,
      fallbackYaw,
      fidelity: 'legacy-data',
      source: 'legacy-create-location-heading',
      target: null,
      yaw: fallbackYaw,
    },
    interiorOcclusion: makeOcclusion(planEntry, planEntry.expected.interior),
  };
}

function makeSceneLayer(total, real = 0) {
  return {
    active: false,
    byAsset: real > 0 ? { synthetic: real } : {},
    byKind: real > 0 ? { synthetic: real } : {},
    eligibleCount: real,
    errors: {},
    failed: 0,
    fallback: 0,
    loading: 0,
    pendingCount: 0,
    real,
    recordCount: total,
    scanCount: total > 0 ? 1 : 0,
    total,
  };
}

function makeModelSummary(layer) {
  return {
    total: layer.real > 0 ? 1 : 0,
    statusCounts: layer.real > 0 ? { ready: 1 } : {},
    gpuReadyCount: layer.real > 0 ? 1 : 0,
    errors: [],
  };
}

function makeWater(planEntry) {
  const ids = [...(WATER_IDS[planEntry.zoneId] ?? [])];
  const count = ids.length;
  const interior = planEntry.category === 'interior';
  return {
    placement: {
      blockers: count > 0
        ? ['renderer-fetch-and-draw', 'realtime-water-state']
        : [],
      httpExposed: true,
      httpExposedCount: count,
      loaderFamily: count > 0 ? 1 : null,
      modernZoneId: count > 0 ? Number(planEntry.zoneId) : null,
      nifCount: count,
      nifIds: ids,
      runtimeVisible: false,
      runtimeVisibleCount: 0,
      rendererVisibleCount: 0,
      runtimeBlockerCount: count,
      status: interior ? 'not-applicable' : 'wired-manifest-only',
      uniqueNifCount: new Set(ids).size,
      worldPayloadWired: true,
    },
    scene: {
      rendererWired: false,
      runtimeVisible: false,
      runtimeVisibleCount: 0,
      rendererVisibleCount: 0,
      sceneCount: count,
      uniqueNifCount: new Set(ids).size,
    },
    runtime: {
      archivedNifCount: 27,
      collisionWired: false,
      httpExposed: true,
      httpExposedCount: 27,
      realtimeWaterWired: false,
      rendererWired: false,
      rendererVisibleCount: 0,
      runtimeVisible: false,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: 27,
      serverWaterEntities: false,
      status: 'http-and-world-payload-wired-renderer-realtime-unwired',
      swimmingWired: false,
      worldPayloadCount: 27,
      worldPayloadWired: true,
    },
  };
}

function makeInterior(planEntry) {
  const expected = planEntry.expected.interior;
  const modelKey = `z${expected.assetZoneId}`;
  const aliasIdentity = {
    isAlias: expected.isAlias,
    assetZoneId: expected.assetZoneId,
    logicalZoneId: planEntry.zoneId,
    sourceEntryName: `/z${expected.assetZoneId}.NIF`,
  };
  const model = {
    aliasIdentity,
    assetZoneId: expected.assetZoneId,
    batches: expected.batches,
    drawableBatches: expected.batches,
    error: null,
    hasGpu: true,
    logicalZoneId: planEntry.zoneId,
    logicalZoneIds: [planEntry.zoneId],
    missingTextures: [],
    placementSource: 'web-replica-presentation-fit',
    precision: 'B-inferred/presentation-only',
    primitives: expected.primitives,
    readyTextures: expected.textures,
    status: 'ready',
    textureErrors: [],
    textures: expected.textures,
    triangles: expected.triangles,
    vertices: expected.vertices,
    zoneId: expected.assetZoneId,
  };
  const scene = {
    batches: expected.batches,
    drawableBatches: expected.batches,
    errors: {},
    failed: 0,
    fallbackReasons: {},
    loading: 0,
    missingTextures: 0,
    partial: 0,
    primitives: expected.primitives,
    real: 1,
    textureErrors: {},
    textures: expected.textures,
    total: 1,
    triangles: expected.triangles,
    vertices: expected.vertices,
  };
  const stage = {
    aliasIdentity,
    assetZoneId: expected.assetZoneId,
    authoritativeCollision: false,
    boundsOverflow: stableValue(expected.boundsOverflow),
    id: `z${planEntry.zoneId}`,
    logicalZoneId: planEntry.zoneId,
    modelId: modelKey,
    placementSource: 'web-replica-presentation-fit',
    precision: 'B-inferred/presentation-only',
    primitiveCount: expected.primitives,
    textureFileCount: expected.textures,
    triangleCount: expected.triangles,
    vertexCount: expected.vertices,
    zoneId: planEntry.zoneId,
  };
  return {
    modelKeys: [modelKey],
    models: { [modelKey]: model },
    scene,
    stage,
    occlusion: makeOcclusion(planEntry, expected),
  };
}

function makeRoute(planEntry) {
  const visited = [...planEntry.expectedPath];
  return {
    plannedPath: [...visited],
    routeHopText: `${visited.length - 1} 跳`,
    routeText: visited.join('→'),
    ticket: planEntry.ticketItemKey
      ? {
        itemKey: planEntry.ticketItemKey,
        countBeforeRoute: 1,
        countAfterRoute: 0,
      }
      : null,
    ticketLabel: planEntry.ticketItemKey ? '需票券 2031' : null,
    visited,
  };
}

function makeChecks(planEntry) {
  return {
    routeReached: true,
    fixedCameraContract: true,
    cameraAndMovementStable: true,
    resourceTotals: true,
    waterBoundary: true,
    cleanDiagnostics: true,
    screenshotValid: true,
    frozenFixedTimestamp: true,
    ...(planEntry.category === 'interior' ? { interiorExact: true } : {}),
  };
}

function makeBaseMap(planEntry, world) {
  if (planEntry.category !== 'outdoor' || !world?.clientMap) {
    return {
      errors: {},
      failedLayerCount: 0,
      layerCount: 0,
      textureReady: false,
      uploadedLayerCount: 0,
      worldId: planEntry.zoneId,
    };
  }
  const layerCount = (
    world.clientMap.baseMapRuntime?.layers?.length
    ?? world.clientMap.baseMapLayers?.length
    ?? 0
  );
  return {
    errors: {},
    failedLayerCount: 0,
    layerCount,
    textureReady: true,
    uploadedLayerCount: layerCount,
    worldId: planEntry.zoneId,
  };
}

function makeClientDetail(planEntry, world) {
  if (planEntry.category !== 'outdoor' || !world?.clientDetail) {
    return {
      dataTextureReady: false,
      decalAssetCount: 0,
      decalTextureReady: false,
      detailAssetCount: 0,
      detailTextureReady: false,
      errors: {},
      failedAssetCount: 0,
      layerCount: 0,
      lightingAssetCount: 0,
      lightingTextureReady: false,
      preloadCompleted: false,
      renderReady: false,
      texturesReady: false,
      worldId: planEntry.zoneId,
    };
  }
  return {
    dataTextureReady: true,
    decalAssetCount: world.clientDetail.decalKeys.length,
    decalTextureReady: true,
    detailAssetCount: world.clientDetail.detailTextureIds.length,
    detailTextureReady: true,
    errors: {},
    failedAssetCount: 0,
    layerCount: world.clientDetail.layers.length,
    lightingAssetCount: world.clientDetail.lightingZoneIds.length,
    lightingTextureReady: true,
    preloadCompleted: true,
    renderReady: true,
    texturesReady: true,
    worldId: planEntry.zoneId,
  };
}

function makeZoneRecord(planEntry, png) {
  const world = WORLDS.get(planEntry.zoneId);
  const movement = makeMovement(planEntry);
  const camera = makeCamera(planEntry, movement);
  const outdoorTotals = planEntry.expected.outdoorTotals;
  const environmentTotal = outdoorTotals?.environment ?? 0;
  const vegetationTotal = outdoorTotals?.vegetation ?? 0;
  const scatterTotal = outdoorTotals?.scatter ?? 0;
  const environment = makeSceneLayer(
    environmentTotal,
    environmentTotal > 0 ? 1 : 0,
  );
  const vegetation = makeSceneLayer(
    vegetationTotal,
    vegetationTotal > 0 ? 1 : 0,
  );
  const scatter = makeSceneLayer(
    scatterTotal,
    scatterTotal > 0 ? 1 : 0,
  );
  const digest = sha256(png);
  return {
    zoneId: planEntry.zoneId,
    zoneName: planEntry.zoneName,
    category: planEntry.category,
    starterVillageId: planEntry.starterVillageId,
    startZoneId: planEntry.startZoneId,
    expectedPath: [...planEntry.expectedPath],
    route: makeRoute(planEntry),
    width: planEntry.width,
    height: planEntry.height,
    spawn: stableValue(planEntry.spawn),
    spawnHeading: planEntry.spawnHeading,
    expected: stableValue(planEntry.expected),
    camera,
    movement,
    actors: {
      animations: { errors: 0, ready: 1, total: 1 },
      models: {
        animationPrepared: 1,
        byModel: { synthetic: null },
        errors: 0,
        fallback: 0,
        gpuReady: 1,
        ready: 1,
        total: 1,
      },
      textures: { ready: 1 },
    },
    mobs: {
      mobCount: 0,
      mobModelCounts: {},
      sessionReadyCount: 1,
      worldId: planEntry.zoneId,
      worldSnapshotCount: 1,
    },
    render: {
      animationErrors: {},
      attachmentErrors: {},
      faceTextureErrors: {},
      fallback: 0,
      fallbackReasons: {},
      loading: 0,
      real: 1,
      total: 1,
    },
    environment,
    vegetation,
    scatter,
    environmentModels: makeModelSummary(environment),
    scatterModels: makeModelSummary(scatter),
    portals: {
      fallback: 0,
      loading: 0,
      real: 0,
      total: 0,
    },
    props: {
      loading: 0,
      real: 0,
      skipped: 0,
      total: 0,
    },
    baseMap: makeBaseMap(planEntry, world),
    clientDetail: makeClientDetail(planEntry, world),
    interior: planEntry.category === 'interior'
      ? makeInterior(planEntry)
      : null,
    scheduler: null,
    water: makeWater(planEntry),
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
      waterAssetRequests: 0,
      etcZoneAssetRequests: planEntry.category === 'interior' ? 1 : 0,
      environmentMeshRequests: 0,
      environmentTextureRequests: 0,
      characterAssetRequests: 1,
      forbiddenAliasRequests: [],
    },
    serverErrors: [],
    viewport: {
      innerWidth: RF_W028_VIEWPORT.width,
      innerHeight: RF_W028_VIEWPORT.height,
      scrollWidth: RF_W028_VIEWPORT.width,
      scrollHeight: RF_W028_VIEWPORT.height,
    },
    canvas: {
      width: RF_W028_VIEWPORT.width,
      height: RF_W028_VIEWPORT.height,
      clientWidth: RF_W028_VIEWPORT.width,
      clientHeight: RF_W028_VIEWPORT.height,
    },
    raf: {
      mode: 'frozen',
      fixedTimestamp: RF_W028_FIXED_RAF_MS,
      frames: 32,
      warmFrames: 1,
      rampFrames: RF_W028_RAMP_FRAMES,
      frozenFrames: 8,
      warmStartCount: 1,
    },
    overlayState: {
      elementCount: 21,
      visibleOverlayCount: 0,
      visibleCanvas: true,
      observerActive: true,
    },
    screenshot: {
      path: planEntry.screenshot,
      width: RF_W028_VIEWPORT.width,
      height: RF_W028_VIEWPORT.height,
      bytes: png.length,
      sha256: digest,
      sampledColorCount: 2,
    },
    withinRunPixelDiff: {
      dimensionsEqual: true,
      width: RF_W028_VIEWPORT.width,
      height: RF_W028_VIEWPORT.height,
      totalPixels: RF_W028_VIEWPORT.width * RF_W028_VIEWPORT.height,
      changedPixels: 0,
      changedRatio: 0,
      meanAbsoluteChannelDelta: 0,
      maxChannelDelta: 0,
      sampledColorCount: 2,
    },
    stateStable: {
      cameraEqual: true,
      movementEqual: true,
      beforeStableEqual: true,
      afterScreenshotStableEqual: true,
    },
    checks: makeChecks(planEntry),
  };
}

function buildFixture(plan) {
  const screenshotBuffers = new Map(
    plan.map((entry, index) => [
      entry.zoneId,
      syntheticPng(0x40 + index),
    ]),
  );
  const zoneRuns = plan.map((entry) => (
    makeZoneRecord(entry, screenshotBuffers.get(entry.zoneId))
  ));
  const changedPixels = 12;
  const totalPixels = RF_W028_VIEWPORT.width * RF_W028_VIEWPORT.height;
  const determinism = {
    cameraEqual: true,
    crossRunPixelDiff: {
      changedPixels,
      changedRatio: changedPixels / totalPixels,
      dimensionsEqual: true,
      height: RF_W028_VIEWPORT.height,
      maxChannelDelta: 1,
      meanAbsoluteChannelDelta: 0.000001,
      sampledColorCount: 2,
      totalPixels,
      width: RF_W028_VIEWPORT.width,
    },
    firstPngSha256: sha256(screenshotBuffers.get('199')),
    interpretation: 'synthetic-fixture',
    movementEqual: true,
    pngByteEqual: false,
    repeatPngSha256: 'b'.repeat(64),
    runCount: 2,
    sceneStateEqual: true,
    zoneId: '199',
  };
  const travelNetwork = {
    nodes: 17,
    edges: 18,
    starterVillages: 3,
    stats: {
      webDerivedEdges: 0,
      ticketRequiredDirections: 2,
    },
  };
  const artifacts = buildRfW028Artifacts({
    zoneRuns,
    determinism,
    travelNetwork,
    screenshotBuffers,
  });
  return {
    plan,
    screenshotBuffers,
    zoneRuns,
    determinism,
    travelNetwork,
    artifacts,
  };
}

function writeArtifact(directory, fixture) {
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(
    path.join(directory, 'report.json'),
    fixture.artifacts.reportJson,
  );
  fs.writeFileSync(
    path.join(directory, 'report.md'),
    fixture.artifacts.reportMarkdown,
  );
  fs.writeFileSync(
    path.join(directory, 'manifest.json'),
    fixture.artifacts.manifestJson,
  );
  for (const entry of fixture.plan) {
    fs.writeFileSync(
      path.join(directory, entry.screenshot),
      fixture.screenshotBuffers.get(entry.zoneId),
    );
  }
}

test('RF-W028 静态矩阵锁定 17 区、真实路线、资源总数与水体边界', async () => {
  const plan = await getPlan();
  assert.equal(RF_W028_ISSUE, '#97');
  assert.deepEqual(RF_W028_PRE_MAPPING, {
    version: 'v0.4.1',
    changeId: 'V041-03',
    note: '报告预映射；不修改 package.json、release-map.json、CHANGELOG.md 或共享索引',
  });
  assert.equal(plan.length, 17);
  assert.deepEqual(plan.map((entry) => entry.zoneId), [...RF_W028_ZONE_IDS]);
  assert.deepEqual([...RF_W028_OUTDOOR_ZONE_IDS], [
    '199', '299', '399', '410', '499', '599',
  ]);
  assert.equal(
    plan.filter((entry) => entry.category === 'outdoor').length,
    6,
  );
  assert.equal(
    plan.filter((entry) => entry.category === 'interior').length,
    11,
  );
  assert.equal(WORLDS.size, 17);
  assert.equal(WORLDS.has('420'), false);
  for (const run of RF_W028_ZONE_RUNS) {
    assert.deepEqual(
      findTravelPath(run.startZoneId, run.zoneId),
      [...run.expectedPath],
    );
    assert.equal(run.expectedPath[0], run.startZoneId);
    assert.equal(run.expectedPath.at(-1), run.zoneId);
  }
  for (const entry of plan) {
    if (entry.category === 'outdoor') {
      assert.deepEqual(
        entry.expected.outdoorTotals,
        RF_W028_EXPECTED_OUTDOOR_TOTALS[entry.zoneId],
      );
      assert.equal(entry.expected.visiblePortalCount, 0);
      assert.equal(entry.expected.waterPlacementStatus, 'wired-manifest-only');
    } else {
      assert.equal(entry.expected.interior.assetZoneId, (
        RF_W028_INTERIOR_EXPECTATIONS[entry.zoneId].assetZoneId
      ));
      assert.equal(entry.expected.interior.isAlias, (
        RF_W028_INTERIOR_EXPECTATIONS[entry.zoneId].isAlias
      ));
    }
  }
  assert.equal(plan.find((entry) => entry.zoneId === '122')
    .expected.interior.assetZoneId, '222');
  assert.equal(plan.find((entry) => entry.zoneId === '322')
    .expected.interior.assetZoneId, '222');
  assert.deepEqual(
    plan.find((entry) => entry.zoneId === '120')
      .expected.interior.boundsOverflow,
    {
      minX: 33.1875,
      maxX: 13.940039,
      minZ: 723.6395,
      maxZ: 0,
    },
  );
  const outdoorNifs = plan.flatMap((entry) => (
    entry.category === 'outdoor' ? WATER_IDS[entry.zoneId] : []
  ));
  assert.equal(outdoorNifs.length, RF_W028_WATER_SUMMARY.totalReferences);
  assert.equal(
    new Set(outdoorNifs).size,
    RF_W028_WATER_SUMMARY.totalUniqueNifs,
  );
  assert.equal(RF_W028_WATER_SUMMARY.modernZoneCount, 6);
  assert.deepEqual([...RF_W028_WATER_SUMMARY.modernZoneIds], [
    '199', '299', '399', '410', '499', '599',
  ]);
  assert.deepEqual(
    RF_W028_RESIDUAL_LEDGER.map((entry) => entry.id),
    ['RF-W028-R01', 'RF-W028-R02', 'RF-W028-R03', 'RF-W028-R04', 'RF-W028-R05'],
  );
  assert.equal(RF_W028_RESIDUAL_LEDGER.every((entry) => entry.status === 'open'), true);
  assert.match(RF_W028_RESIDUAL_LEDGER[0].requirement, /W019-R22/u);
  assert.match(RF_W028_RESIDUAL_LEDGER[1].requirement, /W019-R06/u);
});

test('相机与运动压缩器及固定机位契约接受默认规格并拒绝漂移', async () => {
  const plan = await getPlan();
  const outdoorPlan = plan.find((entry) => entry.zoneId === '199');
  const outdoorMovement = compactMovement(makeMovement(outdoorPlan));
  const outdoorCamera = compactCamera(
    makeCamera(outdoorPlan, makeMovement(outdoorPlan)),
  );
  assert.equal(outdoorCamera.distance, RF_W028_CAMERA_SPEC.distance);
  assert.equal(outdoorCamera.pitch, RF_W028_CAMERA_SPEC.pitch);
  assert.equal(outdoorCamera.heightOffset, RF_W028_CAMERA_SPEC.heightOffset);
  assert.equal(outdoorCamera.near, RF_W028_CAMERA_SPEC.near);
  assert.equal(outdoorCamera.far, RF_W028_CAMERA_SPEC.far);
  assert.doesNotThrow(() => assertFixedCameraContract({
    camera: outdoorCamera,
    movement: outdoorMovement,
  }, outdoorPlan));
  assert.throws(
    () => assertFixedCameraContract({
      camera: { ...outdoorCamera, pitch: 0.4 },
      movement: outdoorMovement,
    }, outdoorPlan),
    /pitch/u,
  );
  assert.throws(
    () => assertFixedCameraContract({
      camera: outdoorCamera,
      movement: { ...outdoorMovement, grounded: false },
    }, outdoorPlan),
    /未落地/u,
  );

  const interiorPlan = plan.find((entry) => entry.zoneId === '120');
  const interiorMovement = compactMovement(makeMovement(interiorPlan));
  const interiorCamera = compactCamera(
    makeCamera(interiorPlan, makeMovement(interiorPlan)),
  );
  assert.doesNotThrow(() => assertFixedCameraContract({
    camera: interiorCamera,
    movement: interiorMovement,
  }, interiorPlan));
  assert.throws(
    () => assertFixedCameraContract({
      camera: {
        ...interiorCamera,
        interiorOcclusion: {
          ...interiorCamera.interiorOcclusion,
          bvh: {
            ...interiorCamera.interiorOcclusion.bvh,
            triangleCount: 1,
          },
        },
      },
      movement: interiorMovement,
    }, interiorPlan),
    /bvh|triangle|strictly equal|严格相等|deep/u,
  );
  assert.throws(() => compactCamera({}), /相机状态缺失|camera\.yaw/u);
  assert.throws(() => compactMovement({}), /运动状态缺失|movement\.x/u);
});

test('报告、Markdown、manifest 与确定性比例稳定重算', async () => {
  const fixture = await getFixture();
  const { report, manifest } = fixture.artifacts;
  assert.equal(report.schema, RF_W028_SCHEMA);
  assert.equal(report.status, RF_W028_STATUS);
  assert.equal(manifest.schema, RF_W028_MANIFEST_SCHEMA);
  assert.equal(report.summary.zones, 17);
  assert.equal(report.summary.passed, 17);
  assert.equal(report.summary.outdoorZones, 6);
  assert.equal(report.summary.interiorZones, 11);
  assert.equal(report.summary.screenshots, 17);
  assert.equal(report.summary.withinRunPixelStable, 17);
  assert.equal(report.summary.resourceTotalsExact, 17);
  assert.equal(report.summary.interiorRuntimeExact, 11);
  assert.equal(report.summary.waterCatalogReferences, 35);
  assert.equal(report.summary.waterCatalogUniqueNifs, 27);
  assert.equal(report.summary.waterRuntimeVisibleCount, 0);
  assert.equal(report.summary.waterRendererVisibleCount, 0);
  assert.equal(report.summary.heightPivotChangesAuthorized, 0);
  assert.equal(report.summary.crossRunChangedPixels, 12);
  assert.equal(report.summary.crossRunChangedRatio, 0.000009);
  assert.equal(
    report.determinism.crossRunPixelDiff.changedRatio,
    report.summary.crossRunChangedRatio,
  );
  assert.equal(
    Object.values(report.acceptance).every((value) => value === true),
    true,
  );
  assert.equal(manifest.exactFileSet.length, 20);
  assert.equal(manifest.files.length, 19);
  assert.equal(manifest.artifactContract.expectedArtifactCount, 20);
  assert.equal(manifest.artifactContract.selfExcluded, 'manifest.json');
  assert.deepEqual(manifest.exactFileSet, buildRfW028ArtifactNames());
  assert.equal(manifest.files.some((entry) => entry.path === 'manifest.json'), false);
  assert.equal(
    manifest.files.find((entry) => entry.path === 'zone-199.png').sha256,
    sha256(fixture.screenshotBuffers.get('199')),
  );
  const markdown = renderRfW028Markdown(report);
  assert.equal(markdown, fixture.artifacts.reportMarkdown);
  assert.match(markdown, /Issue `#97`/u);
  assert.match(markdown, /v0\.4\.1 \/ V041-03/u);
  assert.match(markdown, /RF-W028-R05/u);
  assert.match(markdown, /W019-R22/u);
  assert.match(markdown, /17 refs|35 refs/u);
  assert.match(markdown, /Zone 121/u);
  assert.throws(
    () => buildRfW028Artifacts({
      zoneRuns: fixture.zoneRuns.slice(0, 16),
      determinism: fixture.determinism,
      travelNetwork: fixture.travelNetwork,
      screenshotBuffers: fixture.screenshotBuffers,
    }),
    /17/u,
  );
});

test('只读回读严格校验合成 exact-set、PNG 尺寸、SHA 与突变拒绝', async () => {
  const fixture = await getFixture();
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w028-'));
  try {
    writeArtifact(directory, fixture);
    assert.deepEqual(verifyArtifactDirectory(directory), []);

    fs.writeFileSync(path.join(directory, 'extra.txt'), 'unexpected');
    const extraMismatch = verifyArtifactDirectory(directory);
    assert.ok(extraMismatch.some((entry) => (
      entry.code === 'exact-file-set-mismatch'
    )));
    fs.unlinkSync(path.join(directory, 'extra.txt'));

    const pngPath = path.join(directory, 'zone-199.png');
    const originalPng = fs.readFileSync(pngPath);
    fs.appendFileSync(pngPath, Buffer.from([0]));
    const bytesMismatch = verifyArtifactDirectory(directory);
    assert.ok(bytesMismatch.some((entry) => (
      entry.code === 'file-bytes-mismatch' && entry.path === 'zone-199.png'
    )));
    assert.ok(bytesMismatch.some((entry) => (
      entry.code === 'file-sha256-mismatch' && entry.path === 'zone-199.png'
    )));

    const resizedPng = Buffer.from(originalPng);
    resizedPng.writeUInt32BE(RF_W028_VIEWPORT.width - 1, 16);
    fs.writeFileSync(pngPath, resizedPng);
    const dimensionMismatch = verifyArtifactDirectory(directory);
    assert.ok(dimensionMismatch.some((entry) => (
      entry.code === 'zone-contract-mismatch' && entry.zoneId === '199'
    )));
    fs.writeFileSync(pngPath, originalPng);

    const reportPath = path.join(directory, 'report.json');
    const originalReport = fs.readFileSync(reportPath);
    fs.appendFileSync(reportPath, '\n');
    const reportMismatch = verifyArtifactDirectory(directory);
    assert.ok(reportMismatch.some((entry) => (
      entry.code === 'file-bytes-mismatch' && entry.path === 'report.json'
    )));
    assert.ok(reportMismatch.some((entry) => (
      entry.code === 'report-json-recompute-mismatch'
    )));
    fs.writeFileSync(reportPath, originalReport);

    fs.unlinkSync(pngPath);
    const missingMismatch = verifyArtifactDirectory(directory);
    assert.ok(missingMismatch.some((entry) => (
      entry.code === 'exact-file-set-mismatch'
    )));
    assert.ok(missingMismatch.some((entry) => (
      entry.code === 'zone-screenshot-missing' && entry.zoneId === '199'
    )));
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
