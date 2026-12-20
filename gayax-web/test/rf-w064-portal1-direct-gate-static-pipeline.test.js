import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeCharacterModelPackage,
} from '../public/character-mesh-format.js';
import {
  RF_W064_DIRECT_GATE_PINS,
  RF_W064_EXPECTED_GATE_MODEL_COUNTS,
  RF_W064_PORTAL1_ARTIFACT_PINS,
  RF_W064_PORTAL1_FORGED_RENDERABLE_REASON,
  RF_W064_PORTAL1_MODEL_ID,
  RF_W064_PORTAL1_MODEL_ROUTE,
  RF_W064_PORTAL1_NON_DIRECT_BLOCK_REASON,
  RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
  RF_W064_PORTAL1_SOURCE_PINS,
  RF_W064_PORTAL1_TEXTURE_NAME,
  RF_W064_PORTAL1_TEXTURE_ROUTE,
  RF_W064_RUNTIME_BOUNDARIES,
  assertPortal1MetadataOnlyPackage,
  assertRfW064RuntimeBoundary,
  resolvePortal1DirectGateBinding,
  validatePortal1MetadataOnlyPackage,
} from '../public/rf-w064-portal1-direct-gate-contract.js';
import {
  buildCharacterModelRenderData,
  portalModelUrl,
  portalTextureUrl,
  resolvePortalModelId,
  resolvePortalModelRenderState,
  resolvePortalRenderData,
} from '../public/world-renderer.js';
import {
  PORTAL_ASSET_MODEL_IDS,
  PORTAL_ASSET_TEXTURE_NAMES,
  PortalAssetIntegrityError,
  getPortalAssetManifest,
  getPortalAssetModel,
  getPortalAssetTexture,
  inspectPortalAssetArchive,
  portalAssetSummary,
} from '../src/portal-assets.js';
import { WORLDS } from '../src/worlds.js';
import {
  importPortalAssets,
} from '../scripts/import-gayax-portal-assets.js';
import {
  RF_W064_OUTPUT_DIRECTORY,
  RF_W064_VERIFIER_ARTIFACT_NAMES,
  createRfW064Bundle,
  inspectRfW064OutputDirectory,
  parseRfW064VerifierArgs,
  runRfW064VerifierCli,
  stableJson,
  verifyRfW064OutputDirectory,
  withPortalArchiveFixture,
} from '../scripts/verify-rf-w064-portal1-direct-gate-static-pipeline.mjs';
import {
  parseRfW064QaArgs,
  runRfW064LiveAudit,
  runRfW064QaCli,
} from '../scripts/qa-rf-w064-portal1-direct-gate-static-pipeline.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const projectRoot = path.resolve(webRoot, '..');
const clientDir = path.resolve(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const metadataPath = path.join(
  webRoot,
  'imports',
  'gayax-portal-assets.json',
);
const manifestPath = path.join(
  webRoot,
  'imports',
  'gayax-portal-assets.manifest.json',
);
const archiveRoot = path.join(
  webRoot,
  'imports',
  'gayax-portal-assets',
);

let liveBundle;
const temporaryRoots = [];

before(async () => {
  liveBundle = await createRfW064Bundle();
});

after(() => {
  for (const root of temporaryRoots) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function makeTempDirectory(prefix) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temporaryRoots.push(root);
  return root;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

test('RF-W064 原版 pin、metadata-only 归档与四门静态证据精确一致', () => {
  const archive = inspectPortalAssetArchive();
  const metadata = getPortalAssetManifest();
  const manifest = readJson(manifestPath);
  const packageValue = archive.modelFiles.get('portal_1').package;
  assert.deepEqual([...archive.modelFiles.keys()], [
    'es_portal',
    'ge_portal',
    'portal_1',
  ]);
  assert.deepEqual([...archive.textureFiles.keys()], [
    'es_portal_00.png',
    'es_portal_01.png',
    'ge_portal_00.png',
    'ge_portal_01.png',
    'portal_1_00.png',
  ]);
  assert.deepEqual(metadata.summary, {
    packages: 3,
    sourceEntries: 26,
    sourceNifs: 5,
    sourcePngs: 10,
    sourceDds: 10,
    sourceTexts: 1,
    parsedModelNifs: 3,
    models: 3,
    modelsWithPrimitives: 2,
    primitives: 4,
    vertexCount: 991,
    triangleCount: 1210,
    textures: 5,
    sourceShapes: 44,
    sourceVertices: 9301,
    sourceTriangles: 1448,
    skippedShapes: 40,
  });
  assert.equal(metadata.evidence.selection.directPortal1.gateCodes.join(','), 'G09,G15,G19,G24');
  assert.equal(manifest.counts.models, 3);
  assert.equal(manifest.counts.textures, 5);
  assert.equal(
    metadataPath && sha256(fs.readFileSync(metadataPath)),
    liveBundle.evidence.archive.metadata.sha256,
  );
  assert.equal(
    sha256(fs.readFileSync(manifestPath)),
    liveBundle.evidence.archive.manifest.sha256,
  );

  const nifPath = path.join(webRoot, ...RF_W064_PORTAL1_SOURCE_PINS.nif.relativePath.split('/'));
  const pngPath = path.join(webRoot, ...RF_W064_PORTAL1_SOURCE_PINS.texture.relativePath.split('/'));
  const modelPath = path.join(webRoot, ...RF_W064_PORTAL1_ARTIFACT_PINS.model.relativePath.split('/'));
  const texturePath = path.join(webRoot, ...RF_W064_PORTAL1_ARTIFACT_PINS.texture.relativePath.split('/'));
  assert.equal(fs.readFileSync(nifPath).length, 582_544);
  assert.equal(
    sha256(fs.readFileSync(nifPath)),
    '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
  );
  assert.equal(fs.readFileSync(pngPath).length, 6_368);
  assert.equal(
    sha256(fs.readFileSync(pngPath)),
    'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
  );
  assert.equal(fs.readFileSync(modelPath).length, 12_205);
  assert.equal(
    sha256(fs.readFileSync(modelPath)),
    '675d5111f6a63610177ae157c0b694436cb028cd63572c40ca94b0c53704b98c',
  );
  assert.equal(fs.readFileSync(texturePath).length, 6_368);
  assert.equal(
    sha256(fs.readFileSync(texturePath)),
    'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
  );

  assert.equal(packageValue.id, 'portal_1');
  assert.equal(packageValue.assetId, 'portal_1');
  assert.equal(packageValue.characterId, 'portal_1');
  assert.equal(packageValue.metadataOnly, true);
  assert.equal(packageValue.packageKind, 'portal1-metadata-only');
  assert.equal(packageValue.runtimeStatus, 'blocked-metadata-only');
  assert.equal(packageValue.runtimeEligibility, 'blocked');
  assert.equal(packageValue.runtimeExecutionClaim, false);
  assert.equal(packageValue.runtimeReady, false);
  assert.equal(packageValue.renderingEnabled, false);
  assert.equal(packageValue.particlePlaybackEnabled, false);
  assert.equal(
    packageValue.runtimeBlockReason,
    RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
  );
  assert.deepEqual(packageValue.staticRenderable, {
    status: 'metadata-only-runtime-blocked',
    primitiveCount: 0,
    triangleCount: 0,
    vertexCount: 0,
  });
  assert.deepEqual(packageValue.runtimeBoundaries, RF_W064_RUNTIME_BOUNDARIES);
  assert.equal(assertRfW064RuntimeBoundary(packageValue.runtimeBoundaries), true);
  assert.deepEqual(validatePortal1MetadataOnlyPackage(packageValue), []);
  assert.equal(assertPortal1MetadataOnlyPackage(packageValue), true);
  assert.deepEqual(packageValue.claims, {
    visible: false,
    animated: false,
    collisionClosed: false,
    eventClosed: false,
    landingClosed: false,
    reconnectClosed: false,
  });
  assert.equal(packageValue.source.collisionCandidate.blockIndex, 8);
  assert.equal(packageValue.source.collisionCandidate.vertexCount, 4);
  assert.equal(packageValue.source.collisionCandidate.triangleCount, 2);
  assert.equal(packageValue.source.collisionCandidate.renderable, false);
  assert.equal(
    packageValue.source.collisionCandidate.role,
    'collision-candidate-diagnostic-only',
  );
  assert.equal(packageValue.particleSystem.slotCount, 8_060);
  assert.equal(packageValue.particleSystem.activeParticleCount, 1_279);
  assert.equal(packageValue.particleSystem.triangles, 0);
  assert.equal(packageValue.particleSystem.runtimeStatus, 'open');
  assert.equal(packageValue.controller.blockIndex, 17);
  assert.equal(packageValue.controller.payloadBytes, 322_554);
  assert.equal(
    packageValue.controller.payloadSha256,
    'f7ac57fc88a35f55de89855c448d48c69b0a229747800be570b896da8f52df4d',
  );
  assert.equal(packageValue.controller.runtimeStatus, 'open');
  assert.equal(packageValue.growFade.blockIndex, 18);
  assert.equal(packageValue.growFade.targetRef, 17);
  assert.equal(packageValue.growFade.grow, 0.3333333432674408);
  assert.equal(packageValue.growFade.fade, 0.3333333432674408);
  assert.equal(packageValue.growFade.runtimeStatus, 'open');
  assert.deepEqual(
    packageValue.directGateBindings.map((binding) => ({
      gateCode: binding.gateCode,
      zoneId: binding.zoneId,
      destinationZoneId: binding.destinationZoneId,
      routeZpid: binding.routeZpid,
      tobKey: binding.tobKey,
      sourceZoneId: binding.sourceZoneId,
      recordIndex: binding.recordIndex,
      rawRecordSha256: binding.rawRecordSha256,
      runtimeStatus: binding.runtimeStatus,
    })),
    RF_W064_DIRECT_GATE_PINS.map((pin) => ({
      gateCode: pin.gateCode,
      zoneId: pin.zoneId,
      destinationZoneId: pin.destinationZoneId,
      routeZpid: pin.routeZpid,
      tobKey: pin.tobKey,
      sourceZoneId: pin.sourceZoneId,
      recordIndex: pin.recordIndex,
      rawRecordSha256: pin.rawRecordSha256,
      runtimeStatus: 'blocked',
    })),
  );

  const decoded = decodeCharacterModelPackage(packageValue);
  assert.equal(decoded.lods.length, 1);
  assert.equal(decoded.lods[0].primitives.length, 0);
  assert.equal(decoded.materials.length, 0);
  const renderData = buildCharacterModelRenderData(decoded, {
    includeAllPrimitives: true,
  });
  assert.equal(renderData.batches.length, 0);
  assert.equal(renderData.vertexCount, 0);
  assert.equal(renderData.triangleCount, 0);

  const evaluated = getPortalAssetModel('portal_1');
  assert.equal(evaluated.bytes, RF_W064_PORTAL1_ARTIFACT_PINS.model.bytes);
  assert.equal(
    evaluated.filePath,
    path.join(archiveRoot, 'models', 'portal_1.json'),
  );
  const texture = getPortalAssetTexture(RF_W064_PORTAL1_TEXTURE_NAME);
  assert.equal(texture.bytes, RF_W064_PORTAL1_ARTIFACT_PINS.texture.bytes);
  assert.equal(texture.fileName, 'portal_1_00.png');
  assert.equal(portalAssetSummary().summary.models, 3);
  assert.deepEqual(liveBundle.evidence.sourcePins, RF_W064_PORTAL1_SOURCE_PINS);
  assert.deepEqual(liveBundle.evidence.artifactPins, RF_W064_PORTAL1_ARTIFACT_PINS);
});

test('RF-W064 importer 双跑确定性生成 portal_1 metadata-only 与纹理归档', () => {
  const firstRoot = makeTempDirectory('gayax-rf-w064-import-a-');
  const secondRoot = makeTempDirectory('gayax-rf-w064-import-b-');
  const first = importPortalAssets({
    clientDir,
    outputRoot: firstRoot,
  });
  const second = importPortalAssets({
    clientDir,
    outputRoot: secondRoot,
  });
  assert.deepEqual(first.metadata, second.metadata);
  assert.deepEqual(first.manifest, second.manifest);
  assert.equal(first.metadata.summary.models, 3);
  assert.equal(first.metadata.summary.textures, 5);
  assert.equal(first.metadata.summary.primitives, 4);
  assert.equal(first.metadata.summary.vertexCount, 991);
  assert.equal(first.metadata.summary.triangleCount, 1210);
  for (const relativePath of [
    'imports/gayax-portal-assets.json',
    'imports/gayax-portal-assets.manifest.json',
    'imports/gayax-portal-assets/models/portal_1.json',
    'imports/gayax-portal-assets/textures/portal_1_00.png',
    'imports/gayax-portal-assets/source/nif/portal_1.nif',
    'imports/gayax-portal-assets/source/png/portal_1_00.png',
  ]) {
    const left = fs.readFileSync(path.join(firstRoot, relativePath));
    const right = fs.readFileSync(path.join(secondRoot, relativePath));
    const formal = fs.readFileSync(path.join(webRoot, relativePath));
    assert.deepEqual(left, right, relativePath);
    assert.deepEqual(left, formal, `formal ${relativePath}`);
  }
});

test('RF-W064 allowlist、缺文件、篡改、错模型、重复与伪造 renderable 全部 fail-closed', async () => {
  assert.deepEqual(PORTAL_ASSET_MODEL_IDS, [
    'es_portal',
    'ge_portal',
    'portal_1',
  ]);
  assert.deepEqual(PORTAL_ASSET_TEXTURE_NAMES, [
    'es_portal_00.png',
    'es_portal_01.png',
    'ge_portal_00.png',
    'ge_portal_01.png',
    'portal_1_00.png',
  ]);
  assert.equal(getPortalAssetModel('EL_PORTAL'), null);
  assert.equal(getPortalAssetTexture('portal_1_01.png'), null);
  assert.throws(() => portalModelUrl('EL_PORTAL'));
  assert.throws(() => portalTextureUrl('portal_1_01.png'));
  assert.equal(resolvePortalModelId({ modelAssetId: 'el_portal' }), null);

  await withPortalArchiveFixture(
    (context) => {
      fs.rmSync(
        path.join(context.archiveRoot, 'source', 'png', 'portal_1_00.png'),
        { force: true },
      );
    },
    (context) => {
      assert.throws(
        () => getPortalAssetModel('portal_1', context.options),
        (error) => (
          error instanceof PortalAssetIntegrityError
          && error.code === 'PORTAL1_SOURCE_PNG_MISSING'
        ),
      );
    },
  );

  const expectedCases = new Map([
    ['missing-source-nif', 'PORTAL1_SOURCE_NIF_MISSING'],
    ['missing-source-png', 'PORTAL1_SOURCE_PNG_MISSING'],
    ['missing-model-artifact', 'PORTAL_ASSET_MODEL_FILE_MISSING'],
    ['model-hash-mismatch', 'PORTAL_ASSET_HASH_OR_SIZE_MISMATCH'],
    ['model-size-mismatch', 'PORTAL_ASSET_HASH_OR_SIZE_MISMATCH'],
    ['png-ihdr-mismatch', 'PORTAL_ASSET_TEXTURE_HEADER_MISMATCH'],
    ['wrong-model-package', 'PORTAL_ASSET_WRONG_MODEL'],
    ['duplicate-model-entry', 'PORTAL_ASSET_MODEL_SET_MISMATCH'],
    ['forged-renderable-archive-model', 'PORTAL1_MODEL_PACKAGE_INVALID'],
    ['forged-renderable-archive-binding', 'PORTAL1_MODEL_PACKAGE_INVALID'],
    ['forged-runtime-claim-archive', 'PORTAL1_MODEL_PACKAGE_INVALID'],
  ]);
  for (const [name, expectedCode] of expectedCases) {
    const negativeCase = liveBundle.archiveNegativeCases.find(
      (entry) => entry.name === name,
    );
    assert.ok(negativeCase, name);
    assert.equal(negativeCase.rejected, true, name);
    assert.equal(negativeCase.actualCode, expectedCode, name);
  }

  const forged = structuredClone(
    inspectPortalAssetArchive().modelFiles.get('portal_1').package,
  );
  forged.summary.primitiveCount = 1;
  forged.lods[0].primitives = [{ id: 'forged-portal1-primitive' }];
  forged.lods[0].primitiveCount = 1;
  const violations = validatePortal1MetadataOnlyPackage(forged);
  assert.ok(
    violations.some((entry) => entry.code === 'forged-renderable-primitives'),
  );
  assert.ok(
    violations.some((entry) => entry.code === 'renderable-summary-nonzero'),
  );
  assert.throws(() => assertPortal1MetadataOnlyPackage(forged));

  const collision = structuredClone(
    inspectPortalAssetArchive().modelFiles.get('portal_1').package,
  );
  collision.source.collisionCandidate.renderable = true;
  assert.ok(
    validatePortal1MetadataOnlyPackage(collision).some(
      (entry) => entry.code === 'collision-candidate-boundary-mismatch',
    ),
  );

  const runtimeClaim = structuredClone(
    inspectPortalAssetArchive().modelFiles.get('portal_1').package,
  );
  runtimeClaim.claims.visible = true;
  runtimeClaim.runtimeBoundaries.runtimeVisibility = 'closed';
  const runtimeViolations =
    validatePortal1MetadataOnlyPackage(runtimeClaim);
  assert.ok(
    runtimeViolations.some(
      (entry) => entry.code === 'forbidden-runtime-claim',
    ),
  );
  assert.ok(
    runtimeViolations.some(
      (entry) => entry.code === 'runtime-boundary-claim-invalid',
    ),
  );
});

test('RF-W064 仅 G09/G15/G19/G24 绑定 portal_1，其余 32 门保持原策略且全部隐藏', () => {
  const gates = [...WORLDS.values()].flatMap((world) => (
    world.portals.map((portal) => ({
      worldId: String(world.id),
      portal,
    }))
  ));
  assert.equal(gates.length, 36);
  const portal1Gates = gates.filter(
    ({ portal }) => portal.modelAssetId === 'portal_1',
  );
  assert.equal(portal1Gates.length, 4);
  assert.deepEqual(
    portal1Gates.map(({ worldId, portal }) => ({
      gateCode: resolvePortal1DirectGateBinding(portal)?.gateCode,
      zoneId: worldId,
      destinationZoneId: String(portal.destinationZoneId),
      routeZpid: portal.routeZpid,
      tobKey: resolvePortal1DirectGateBinding(portal)?.tobKey,
    })),
    RF_W064_DIRECT_GATE_PINS.map((pin) => ({
      gateCode: pin.gateCode,
      zoneId: String(pin.zoneId),
      destinationZoneId: String(pin.destinationZoneId),
      routeZpid: pin.routeZpid,
      tobKey: pin.tobKey,
    })).sort((left, right) => (
      Number(left.zoneId) - Number(right.zoneId)
      || Number(left.destinationZoneId) - Number(right.destinationZoneId)
    )),
  );
  assert.equal(
    gates.filter(({ portal }) => portal.modelAssetId === 'es_portal').length,
    6,
  );
  assert.equal(
    gates.filter(({ portal }) => portal.modelAssetId === 'ge_portal').length,
    26,
  );
  for (const { worldId, portal } of gates) {
    const direct = resolvePortal1DirectGateBinding(portal);
    assert.equal(portal.visible, false);
    assert.equal(portal.visibleInWorld, false);
    if (direct) {
      assert.equal(portal.modelAssetId, 'portal_1');
      assert.equal(portal.modelPath, RF_W064_PORTAL1_MODEL_ROUTE);
      assert.equal(
        portal.modelSelectionSource,
        'e165-direct-tob-type6-active-zoningpoint',
      );
      assert.equal(
        portal.modelSelectionPolicy,
        'original-direct-tob-type6-active-zoningpoint',
      );
      assert.equal(
        portal.originalJoinStatus,
        'e165-static-direct-binding-evidenced',
      );
      assert.equal(
        portal.animationStatus,
        'metadata-only-runtime-blocked',
      );
      assert.equal(
        portal.runtimeVisibilityStatus,
        'open-runtime-unobserved',
      );
      assert.equal(portal.fallbackModelId, null);
      assert.equal(portal.proceduralFallbackVisualSource, null);
    } else {
      assert.notEqual(portal.modelAssetId, 'portal_1');
      assert.equal(
        portal.proceduralFallbackVisualSource,
        'web-replica-temporary-procedural-portal',
      );
      assert.ok(
        !portal.modelAssetId
        || portal.modelAssetId === (portal.exactAnchor
          ? 'es_portal'
          : 'ge_portal'),
        `${worldId}->${portal.destinationZoneId}`,
      );
    }
  }
  const nonDirect = gates.find(({ portal }) => !resolvePortal1DirectGateBinding(portal));
  assert.ok(nonDirect);
  try {
    if (nonDirect.portal.modelAssetId === 'portal_1') {
      throw new Error('unexpected');
    }
  } catch (error) {
    assert.fail(error.message);
  }
  assert.equal(
    resolvePortal1DirectGateBinding({
      ...nonDirect.portal,
      zoneId: nonDirect.worldId,
      modelAssetId: 'portal_1',
    }),
    null,
  );
  assert.equal(RF_W064_PORTAL1_NON_DIRECT_BLOCK_REASON, 'PORTAL_1_NON_DIRECT_GATE_FORBIDDEN');
  assert.deepEqual(liveBundle.gateEvidence.actualCounts, RF_W064_EXPECTED_GATE_MODEL_COUNTS);
  assert.equal(liveBundle.gateEvidence.nonDirectMisbinds, 0);
  assert.equal(liveBundle.gateEvidence.simulatedNonDirectMisbindRejected, true);
  for (const world of WORLDS.values()) {
    assert.deepEqual(resolvePortalRenderData(world), []);
  }
});

test('RF-W064 renderer 对 portal_1 返回 blocked，拒绝伪造 renderable 且不程序化回退', () => {
  assert.equal(portalModelUrl('portal_1'), RF_W064_PORTAL1_MODEL_ROUTE);
  assert.equal(
    portalTextureUrl('portal_1_00.png'),
    RF_W064_PORTAL1_TEXTURE_ROUTE,
  );
  assert.equal(
    resolvePortalModelId({ modelAssetId: 'portal_1', exactAnchor: true }),
    'portal_1',
  );
  assert.deepEqual(
    resolvePortalModelRenderState(
      { modelAssetId: 'portal_1' },
      { status: 'ready' },
    ),
    {
      mode: 'blocked',
      modelId: RF_W064_PORTAL1_MODEL_ID,
      reason: RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
    },
  );
  assert.deepEqual(
    resolvePortalModelRenderState(
      { modelAssetId: 'portal_1' },
      {
        status: 'error',
        error: { code: RF_W064_PORTAL1_FORGED_RENDERABLE_REASON },
      },
    ),
    {
      mode: 'blocked',
      modelId: RF_W064_PORTAL1_MODEL_ID,
      reason: RF_W064_PORTAL1_FORGED_RENDERABLE_REASON,
    },
  );
  const directGate = [...WORLDS.values()]
    .flatMap((world) => world.portals)
    .find((portal) => portal.modelAssetId === 'portal_1');
  const renderData = resolvePortalRenderData({
    portals: [{
      ...directGate,
      visible: true,
      visibleInWorld: true,
    }],
  });
  assert.equal(renderData.length, 1);
  assert.equal(renderData[0].modelAssetId, 'portal_1');
  assert.equal(renderData[0].modelPath, RF_W064_PORTAL1_MODEL_ROUTE);
  assert.equal(renderData[0].proceduralFallbackVisualSource, null);
  assert.equal(renderData[0].fallbackModelId, null);
  assert.equal(
    renderData[0].runtimeVisibilityStatus,
    'open-runtime-unobserved',
  );
  assert.deepEqual(liveBundle.boundaryChecks.renderer.requestGuard, {
    validatesPortal1MetadataOnlyPackage: true,
    forgedRenderableRejected: true,
    blockedCacheDoesNotUploadGpu: true,
    noProceduralFallback: true,
    noGePortalMasquerade: true,
  });

  const rendererSource = fs.readFileSync(
    path.join(webRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const requestStart = rendererSource.indexOf('function requestPortalModel(');
  const requestEnd = rendererSource.indexOf(
    'function requestVillagePropModel(',
    requestStart,
  );
  const requestSource = rendererSource.slice(requestStart, requestEnd);
  assert.match(requestSource, /assertPortal1MetadataOnlyPackage\(rawPackage\)/);
  assert.match(requestSource, /record\.status = 'blocked'/);
  assert.match(
    requestSource,
    /RF_W064_PORTAL1_FORGED_RENDERABLE_REASON/,
  );
  assert.doesNotMatch(requestSource, /ge_portal/);

  const drawStart = rendererSource.indexOf('function drawPortals(');
  const drawEnd = rendererSource.indexOf(
    'function drawPortalBlendedPass(',
    drawStart,
  );
  const drawSource = rendererSource.slice(drawStart, drawEnd);
  const blockedBranch = drawSource.indexOf(
    "if (renderState.mode === 'blocked')",
  );
  const fallbackPush = drawSource.indexOf('fallbackPortals.push(portal)');
  assert.ok(blockedBranch >= 0);
  assert.ok(fallbackPush > blockedBranch);
  assert.match(
    drawSource.slice(blockedBranch, fallbackPush),
    /stats\.blocked \+= 1;[\s\S]*?continue;/,
  );
});

test('RF-W064 服务路由返回 portal_1 200/HEAD，未知 404，篡改归档 503 fail-closed', () => {
  const { normal, tampered } = liveBundle.routeChecks;
  assert.equal(normal.manifest.status, 200);
  assert.equal(normal.model.status, 200);
  assert.equal(normal.model.contentLength, 12_205);
  assert.equal(normal.modelHead.status, 200);
  assert.equal(normal.modelHead.bodyBytes, 0);
  assert.equal(normal.modelHead.contentLength, 12_205);
  assert.equal(normal.texture.status, 200);
  assert.equal(normal.texture.contentLength, 6_368);
  assert.equal(normal.textureHead.status, 200);
  assert.equal(normal.textureHead.bodyBytes, 0);
  assert.equal(normal.textureHead.contentLength, 6_368);
  assert.equal(normal.unknownModel.status, 404);
  assert.equal(normal.unknownModel.errorCode, 'NOT_FOUND');
  assert.equal(normal.unknownTexture.status, 404);
  assert.equal(normal.unknownTexture.errorCode, 'NOT_FOUND');
  assert.equal(tampered.manifest.status, 503);
  assert.equal(tampered.model.status, 503);
  assert.equal(tampered.texture.status, 503);
  for (const entry of Object.values(tampered)) {
    assert.equal(entry.errorCode, 'PORTAL_ASSET_INTEGRITY_FAILED');
  }
});

test('RF-W064 输出 5 文件 exact-set、manifest 自排除、确定性双跑与磁盘篡改负例', async () => {
  const observed = inspectRfW064OutputDirectory(RF_W064_OUTPUT_DIRECTORY);
  assert.equal(observed.exists, true);
  assert.deepEqual(observed.mismatches, []);
  assert.deepEqual(observed.inspected.entries, [
    'asset-evidence.json',
    'boundary-checks.json',
    'gate-bindings.json',
    'manifest.json',
    'report.md',
  ]);
  const verified = verifyRfW064OutputDirectory(
    RF_W064_OUTPUT_DIRECTORY,
    { bundle: liveBundle },
  );
  assert.equal(verified.status, 'verified');
  assert.deepEqual(verified.mismatches, []);
  assert.equal(verified.manifest.selfExcluded, true);
  assert.equal(verified.manifest.manifestFile, 'manifest.json');
  assert.equal(
    verified.manifest.files.some((entry) => entry.path === 'manifest.json'),
    false,
  );
  assert.deepEqual(
    verified.manifest.files.map((entry) => entry.path),
    ['asset-evidence.json', 'boundary-checks.json', 'gate-bindings.json', 'report.md'],
  );
  assert.equal(liveBundle.files.size, 5);
  assert.deepEqual(
    [...liveBundle.files.keys()].sort(),
    [...RF_W064_VERIFIER_ARTIFACT_NAMES].sort(),
  );

  const secondBundle = await createRfW064Bundle();
  for (const name of RF_W064_VERIFIER_ARTIFACT_NAMES) {
    assert.deepEqual(
      secondBundle.files.get(name),
      liveBundle.files.get(name),
      name,
    );
  }
  assert.equal(
    secondBundle.files.get('manifest.json').toString('utf8'),
    stableJson(secondBundle.manifest).toString('utf8'),
  );

  const copyRoot = makeTempDirectory('gayax-rf-w064-output-');
  const copyDir = path.join(copyRoot, 'output');
  fs.mkdirSync(copyDir);
  for (const name of RF_W064_VERIFIER_ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(copyDir, name), liveBundle.files.get(name));
  }
  fs.writeFileSync(path.join(copyDir, 'unexpected.txt'), 'extra\n');
  const extra = verifyRfW064OutputDirectory(copyDir, {
    bundle: liveBundle,
  });
  assert.equal(extra.status, 'failed');
  assert.ok(
    extra.mismatches.some(
      (entry) => entry.code === 'unexpected-output-entry',
    ),
  );
  fs.rmSync(path.join(copyDir, 'unexpected.txt'));
  fs.rmSync(path.join(copyDir, 'report.md'));
  const missing = verifyRfW064OutputDirectory(copyDir, {
    bundle: liveBundle,
  });
  assert.equal(missing.status, 'failed');
  assert.ok(
    missing.mismatches.some(
      (entry) => entry.code === 'exact-file-set-mismatch',
    ),
  );
});

test('RF-W064 QA/verifier 参数、帮助、实时摘要与运行态边界', async () => {
  assert.deepEqual(parseRfW064VerifierArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW064VerifierArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW064VerifierArgs(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW064VerifierArgs(['--write']), /未知参数/);
  assert.throws(
    () => parseRfW064VerifierArgs(['--verify', '--help']),
    /一次/,
  );
  assert.deepEqual(parseRfW064QaArgs([]), { mode: 'audit' });
  assert.deepEqual(parseRfW064QaArgs(['--write']), { mode: 'write' });
  assert.deepEqual(parseRfW064QaArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW064QaArgs(['--json']), { mode: 'json' });
  assert.deepEqual(parseRfW064QaArgs(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW064QaArgs(['--bad']), /未知参数/);
  assert.throws(
    () => parseRfW064QaArgs(['--json', '--write']),
    /一次/,
  );

  const verifierHelp = await runRfW064VerifierCli(['--help']);
  assert.equal(verifierHelp.exitCode, 0);
  assert.match(verifierHelp.stdout, /用法/);
  const qaHelp = await runRfW064QaCli(['--help']);
  assert.equal(qaHelp.exitCode, 0);
  assert.match(qaHelp.stdout, /用法/);
  const verifierBad = await runRfW064VerifierCli(['--write']);
  assert.equal(verifierBad.exitCode, 1);
  assert.match(verifierBad.stderr, /未知参数/);
  const qaBad = await runRfW064QaCli(['--bad']);
  assert.equal(qaBad.exitCode, 1);
  assert.match(qaBad.stderr, /未知参数/);

  const audit = await runRfW064LiveAudit({ bundle: liveBundle });
  assert.equal(
    audit.schema,
    'gayax-rf-w064-portal1-direct-gate-static-pipeline-qa-v1',
  );
  assert.equal(
    audit.status,
    'passed-static-pipeline-runtime-blocked',
  );
  assert.equal(audit.runtimeExecutionClaim, false);
  assert.equal(audit.summary.assertionsPassed, 16);
  assert.equal(audit.summary.assertionsTotal, 16);
  assert.equal(audit.summary.portal1RenderablePrimitives, 0);
  assert.equal(audit.summary.portal1RenderableTriangles, 0);
  assert.equal(audit.summary.particleSlots, 8_060);
  assert.equal(audit.summary.activeParticles, 1_279);
  assert.equal(audit.summary.directGates, 4);
  assert.equal(audit.summary.esPortalGates, 6);
  assert.equal(audit.summary.gePortalGates, 26);
  assert.equal(audit.summary.visibleGates, 0);
  assert.equal(audit.summary.renderDataGates, 0);
  assert.equal(audit.summary.tamperedRoutes, '503/503/503');
  assert.ok(audit.summary.negativeCases >= 19);
  assert.equal(
    audit.boundaryChecks.runtimeBoundaries.runtimeExecutionClaim,
    false,
  );
  assert.ok(
    Object.entries(audit.boundaryChecks.runtimeBoundaries)
      .filter(([key]) => key !== 'runtimeExecutionClaim')
      .every(([, value]) => value === 'open-runtime-unobserved'),
  );
});
