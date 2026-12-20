#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  RF_W064_DATE,
  RF_W064_DIRECT_GATE_PINS,
  RF_W064_EXPECTED_GATE_MODEL_COUNTS,
  RF_W064_GENERATED_AT,
  RF_W064_ISSUE,
  RF_W064_PORTAL1_ARTIFACT_PINS,
  RF_W064_PORTAL1_FORGED_RENDERABLE_REASON,
  RF_W064_PORTAL1_MODEL_ID,
  RF_W064_PORTAL1_MODEL_ROUTE,
  RF_W064_PORTAL1_NON_DIRECT_BLOCK_REASON,
  RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
  RF_W064_PORTAL1_SOURCE_PINS,
  RF_W064_PORTAL1_TEXTURE_NAME,
  RF_W064_PORTAL1_TEXTURE_ROUTE,
  RF_W064_ROUND,
  RF_W064_RUNTIME_BOUNDARIES,
  RF_W064_SCHEMA,
  RF_W064_WORK_ITEM,
  assertPortal1MetadataOnlyPackage,
  assertRfW064RuntimeBoundary,
  resolvePortal1DirectGateBinding,
  validatePortal1MetadataOnlyPackage,
} from '../public/rf-w064-portal1-direct-gate-contract.js';
import {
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
} from '../src/portal-assets.js';
import { createApplication } from '../src/server.js';
import { parsePngHeader } from '../src/client-map-format.js';
import {
  PORTAL_GATE_PORTAL1_ANIMATION_STATUS,
  PORTAL_GATE_PORTAL1_MODEL_SELECTION_POLICY,
  PORTAL_GATE_PORTAL1_MODEL_SELECTION_SOURCE,
  PORTAL_GATE_PORTAL1_ORIGINAL_JOIN_STATUS,
  PORTAL_GATE_PORTAL1_RUNTIME_VISIBILITY_STATUS,
  PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE,
  WORLDS,
} from '../src/worlds.js';

export const RF_W064_VERIFIER_SCHEMA =
  'gayax-rf-w064-portal1-direct-gate-static-pipeline-verifier-v1';
export const RF_W064_MANIFEST_SCHEMA =
  'gayax-rf-w064-portal1-direct-gate-static-pipeline-manifest-v1';
export const RF_W064_VERIFIER_WORK_ITEM = RF_W064_WORK_ITEM;
export const RF_W064_VERIFIER_ISSUE = RF_W064_ISSUE;
export const RF_W064_VERIFIER_GENERATED_AT = RF_W064_GENERATED_AT;
export const RF_W064_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'asset-evidence.json',
  'boundary-checks.json',
  'gate-bindings.json',
  'manifest.json',
  'report.md',
]);
export const RF_W064_CONTENT_FILE_NAMES = Object.freeze([
  'asset-evidence.json',
  'boundary-checks.json',
  'gate-bindings.json',
  'report.md',
]);
export const RF_W064_ASSERTION_NAMES = Object.freeze([
  'source-pins-verified',
  'archive-summary-exact',
  'artifact-pins-exact',
  'portal1-metadata-only-contract',
  'block8-collision-diagnostic-only',
  'particle-controller-growfade-open',
  'allowlist-exact',
  'renderer-portal1-blocked-no-fallback',
  'renderer-forged-package-guard',
  'direct-gates-exact-four',
  'non-direct-gates-not-misbound',
  'all-gates-hidden-no-render-data',
  'negative-integrity-and-contract-cases',
  'server-routes-200-404-503',
  'manifest-self-exclusion',
  'exact-output-readback',
]);
export const RF_W064_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w064-portal1-direct-gate-static-pipeline';
export const RF_W064_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-rf-w064-portal1-direct-gate-static-pipeline.mjs';
export const RF_W064_QA_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w064-portal1-direct-gate-static-pipeline.mjs';
export const RF_W064_TEST_RELATIVE_PATH =
  'gayax-web/test/rf-w064-portal1-direct-gate-static-pipeline.test.js';
export const RF_W064_REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-171-RF-W064-portal1-direct-gate-static-asset-pipeline.md';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const projectRoot = webRoot;
export const RF_W064_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w064-portal1-direct-gate-static-pipeline',
);

const metadataPath = path.join(
  projectRoot,
  'imports',
  'gayax-portal-assets.json',
);
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-portal-assets.manifest.json',
);
const archiveRoot = path.join(
  projectRoot,
  'imports',
  'gayax-portal-assets',
);

const EXPECTED_ARCHIVE_SUMMARY = Object.freeze({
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

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 1;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? lines - 1 : lines;
}

function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort((left, right) => left.localeCompare(right))
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export function stableJson(value) {
  return Buffer.from(
    `${JSON.stringify(canonicalize(value), null, 2)}\n`,
    'utf8',
  );
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJsonFile(filePath, value) {
  fs.writeFileSync(filePath, stableJson(value));
}

function bufferRecord(relative, buffer) {
  return {
    path: relative,
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function writeUpdatedManifestOutput(context) {
  const metadataBuffer = fs.readFileSync(context.metadataPath);
  const manifest = readJson(context.manifestPath);
  manifest.outputBytes = metadataBuffer.length;
  manifest.outputSha256 = sha256(metadataBuffer);
  writeJsonFile(context.manifestPath, manifest);
}

function refreshModelIdentity(context, modelId) {
  const modelPath = path.join(
    context.archiveRoot,
    'models',
    `${modelId}.json`,
  );
  const buffer = fs.readFileSync(modelPath);
  const metadata = readJson(context.metadataPath);
  const manifest = readJson(context.manifestPath);
  const metadataEntry = metadata.models.find((entry) => entry.id === modelId);
  const manifestEntry = manifest.models.find((entry) => entry.id === modelId);
  assert.ok(metadataEntry, `fixture metadata model missing: ${modelId}`);
  assert.ok(manifestEntry, `fixture manifest model missing: ${modelId}`);
  metadataEntry.bytes = buffer.length;
  metadataEntry.sha256 = sha256(buffer);
  manifestEntry.bytes = buffer.length;
  manifestEntry.sha256 = sha256(buffer);
  writeJsonFile(context.metadataPath, metadata);
  writeJsonFile(context.manifestPath, manifest);
  writeUpdatedManifestOutput(context);
}

function refreshTextureIdentity(context, fileName, { refreshHeader = false } = {}) {
  const texturePath = path.join(context.archiveRoot, 'textures', fileName);
  const buffer = fs.readFileSync(texturePath);
  const metadata = readJson(context.metadataPath);
  const manifest = readJson(context.manifestPath);
  const metadataEntry = metadata.textures.find(
    (entry) => entry.fileName === fileName,
  );
  const manifestEntry = manifest.textures.find(
    (entry) => entry.fileName === fileName,
  );
  assert.ok(metadataEntry, `fixture metadata texture missing: ${fileName}`);
  assert.ok(manifestEntry, `fixture manifest texture missing: ${fileName}`);
  metadataEntry.bytes = buffer.length;
  metadataEntry.sha256 = sha256(buffer);
  manifestEntry.bytes = buffer.length;
  manifestEntry.sha256 = sha256(buffer);
  if (refreshHeader) {
    const header = parsePngHeader(buffer, fileName);
    metadataEntry.width = header.width;
    metadataEntry.height = header.height;
    metadataEntry.bitDepth = header.bitDepth;
    metadataEntry.colorType = header.colorType;
    manifestEntry.width = header.width;
    manifestEntry.height = header.height;
  }
  writeJsonFile(context.metadataPath, metadata);
  writeJsonFile(context.manifestPath, manifest);
  writeUpdatedManifestOutput(context);
}

export async function withPortalArchiveFixture(mutate, callback) {
  const fixtureRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w064-archive-'),
  );
  const fixtureImports = path.join(fixtureRoot, 'imports');
  const fixtureArchive = path.join(fixtureImports, 'gayax-portal-assets');
  const fixtureMetadata = path.join(
    fixtureImports,
    'gayax-portal-assets.json',
  );
  const fixtureManifest = path.join(
    fixtureImports,
    'gayax-portal-assets.manifest.json',
  );
  fs.mkdirSync(fixtureImports, { recursive: true });
  fs.copyFileSync(metadataPath, fixtureMetadata);
  fs.copyFileSync(manifestPath, fixtureManifest);
  fs.cpSync(archiveRoot, fixtureArchive, { recursive: true });
  const context = {
    root: fixtureRoot,
    archiveRoot: fixtureArchive,
    metadataPath: fixtureMetadata,
    manifestPath: fixtureManifest,
    options: {
      projectRoot: fixtureRoot,
      archiveRoot: fixtureArchive,
      metadataPath: fixtureMetadata,
      manifestPath: fixtureManifest,
    },
  };
  try {
    if (typeof mutate === 'function') {
      await mutate(context);
    }
    return await callback(context);
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
}

async function archiveFailureCase({
  name,
  expectedCode,
  mutate,
  read = (options) => getPortalAssetModel('portal_1', options),
}) {
  return withPortalArchiveFixture(mutate, (context) => {
    let error = null;
    try {
      read(context.options);
    } catch (caught) {
      error = caught;
    }
    assert.ok(
      error instanceof PortalAssetIntegrityError,
      `${name}: expected PortalAssetIntegrityError`,
    );
    assert.equal(
      error.code,
      expectedCode,
      `${name}: expected ${expectedCode}, got ${error.code}`,
    );
    return {
      name,
      expectedCode,
      actualCode: error.code,
      rejected: true,
      passed: true,
    };
  });
}

function violationCodes(packageValue) {
  return validatePortal1MetadataOnlyPackage(packageValue)
    .map((entry) => entry.code)
    .sort();
}

function runDirectContractNegativeCases(packageValue) {
  const cases = [];

  const forged = structuredClone(packageValue);
  forged.summary.primitiveCount = 1;
  forged.lods[0].primitives = [{ id: 'forged-portal1-primitive' }];
  forged.lods[0].primitiveCount = 1;
  const forgedCodes = violationCodes(forged);
  assert.ok(forgedCodes.includes('forged-renderable-primitives'));
  assert.ok(forgedCodes.includes('renderable-summary-nonzero'));
  assert.ok(forgedCodes.includes('lod-renderable-counters-nonzero'));
  cases.push({
    name: 'forged-renderable-package-validator',
    rejected: true,
    actualCode: 'PORTAL1_MODEL_PACKAGE_INVALID',
    violationCodes: forgedCodes,
    passed: true,
  });

  const collision = structuredClone(packageValue);
  collision.source.collisionCandidate.renderable = true;
  const collisionCodes = violationCodes(collision);
  assert.ok(collisionCodes.includes('collision-candidate-boundary-mismatch'));
  cases.push({
    name: 'forged-block8-collision-plane',
    rejected: true,
    actualCode: 'PORTAL1_MODEL_PACKAGE_INVALID',
    violationCodes: collisionCodes,
    passed: true,
  });

  const runtimeClaim = structuredClone(packageValue);
  runtimeClaim.claims.visible = true;
  runtimeClaim.runtimeBoundaries.runtimeVisibility = 'closed';
  const runtimeClaimCodes = violationCodes(runtimeClaim);
  assert.ok(runtimeClaimCodes.includes('runtime-boundary-claim-invalid'));
  assert.ok(runtimeClaimCodes.includes('forbidden-runtime-claim'));
  cases.push({
    name: 'forged-runtime-visibility-closure',
    rejected: true,
    actualCode: 'PORTAL1_MODEL_PACKAGE_INVALID',
    violationCodes: runtimeClaimCodes,
    passed: true,
  });

  const wrongIdentity = structuredClone(packageValue);
  wrongIdentity.id = 'ge_portal';
  wrongIdentity.assetId = 'ge_portal';
  wrongIdentity.characterId = 'ge_portal';
  const wrongIdentityCodes = violationCodes(wrongIdentity);
  assert.ok(wrongIdentityCodes.includes('package-model-id-mismatch'));
  cases.push({
    name: 'forged-ge-portal-identity-masquerade',
    rejected: true,
    actualCode: 'PORTAL1_MODEL_PACKAGE_INVALID',
    violationCodes: wrongIdentityCodes,
    passed: true,
  });

  const wrongTexture = structuredClone(packageValue);
  wrongTexture.textures[0].fileName = 'ge_portal_00.png';
  wrongTexture.textures[0].url =
    '/api/portal-assets/textures/ge_portal_00.png';
  const wrongTextureCodes = violationCodes(wrongTexture);
  assert.ok(wrongTextureCodes.includes('portal1-texture-pin-mismatch'));
  cases.push({
    name: 'forged-ge-portal-texture-masquerade',
    rejected: true,
    actualCode: 'PORTAL1_MODEL_PACKAGE_INVALID',
    violationCodes: wrongTextureCodes,
    passed: true,
  });

  const wrongBinding = structuredClone(packageValue);
  wrongBinding.directGateBindings[0].routeZpid = 999;
  const wrongBindingCodes = violationCodes(wrongBinding);
  assert.ok(wrongBindingCodes.includes('direct-gate-binding-mismatch'));
  cases.push({
    name: 'forged-direct-gate-binding-pin',
    rejected: true,
    actualCode: 'PORTAL1_MODEL_PACKAGE_INVALID',
    violationCodes: wrongBindingCodes,
    passed: true,
  });

  return cases;
}

function mutatePortal1Model(context, mutate) {
  const modelFilePath = path.join(
    context.archiveRoot,
    'models',
    'portal_1.json',
  );
  const modelPackage = readJson(modelFilePath);
  mutate(modelPackage);
  writeJsonFile(modelFilePath, modelPackage);
  refreshModelIdentity(context, 'portal_1');
}

export async function runRfW064ArchiveNegativeCases(packageValue) {
  const cases = [
    await archiveFailureCase({
      name: 'missing-source-nif',
      expectedCode: 'PORTAL1_SOURCE_NIF_MISSING',
      mutate: (context) => {
        fs.rmSync(
          path.join(context.archiveRoot, 'source', 'nif', 'portal_1.nif'),
          { force: true },
        );
      },
    }),
    await archiveFailureCase({
      name: 'missing-source-png',
      expectedCode: 'PORTAL1_SOURCE_PNG_MISSING',
      mutate: (context) => {
        fs.rmSync(
          path.join(
            context.archiveRoot,
            'source',
            'png',
            'portal_1_00.png',
          ),
          { force: true },
        );
      },
    }),
    await archiveFailureCase({
      name: 'missing-model-artifact',
      expectedCode: 'PORTAL_ASSET_MODEL_FILE_MISSING',
      mutate: (context) => {
        fs.rmSync(
          path.join(context.archiveRoot, 'models', 'portal_1.json'),
          { force: true },
        );
      },
    }),
    await archiveFailureCase({
      name: 'model-hash-mismatch',
      expectedCode: 'PORTAL_ASSET_HASH_OR_SIZE_MISMATCH',
      mutate: (context) => {
        const filePath = path.join(
          context.archiveRoot,
          'models',
          'portal_1.json',
        );
        const buffer = fs.readFileSync(filePath);
        buffer[0] ^= 0x01;
        fs.writeFileSync(filePath, buffer);
      },
    }),
    await archiveFailureCase({
      name: 'model-size-mismatch',
      expectedCode: 'PORTAL_ASSET_HASH_OR_SIZE_MISMATCH',
      mutate: (context) => {
        const filePath = path.join(
          context.archiveRoot,
          'models',
          'portal_1.json',
        );
        const buffer = fs.readFileSync(filePath);
        fs.writeFileSync(filePath, buffer.subarray(0, buffer.length - 1));
      },
    }),
    await archiveFailureCase({
      name: 'png-ihdr-mismatch',
      expectedCode: 'PORTAL_ASSET_TEXTURE_HEADER_MISMATCH',
      mutate: (context) => {
        const filePath = path.join(
          context.archiveRoot,
          'textures',
          'portal_1_00.png',
        );
        const buffer = fs.readFileSync(filePath);
        buffer.writeUInt32BE(63, 16);
        fs.writeFileSync(filePath, buffer);
        refreshTextureIdentity(context, 'portal_1_00.png');
      },
    }),
    await archiveFailureCase({
      name: 'wrong-model-package',
      expectedCode: 'PORTAL_ASSET_WRONG_MODEL',
      mutate: (context) => {
        const portal1 = fs.readFileSync(
          path.join(
            context.archiveRoot,
            'models',
            'portal_1.json',
          ),
        );
        fs.writeFileSync(
          path.join(context.archiveRoot, 'models', 'ge_portal.json'),
          portal1,
        );
        refreshModelIdentity(context, 'ge_portal');
      },
    }),
    await archiveFailureCase({
      name: 'duplicate-model-entry',
      expectedCode: 'PORTAL_ASSET_MODEL_SET_MISMATCH',
      mutate: (context) => {
        const metadata = readJson(context.metadataPath);
        const manifest = readJson(context.manifestPath);
        metadata.models.push(
          structuredClone(
            metadata.models.find(
              (entry) => entry.id === RF_W064_PORTAL1_MODEL_ID,
            ),
          ),
        );
        manifest.models.push(
          structuredClone(
            manifest.models.find(
              (entry) => entry.id === RF_W064_PORTAL1_MODEL_ID,
            ),
          ),
        );
        manifest.counts.models = metadata.models.length;
        writeJsonFile(context.metadataPath, metadata);
        writeJsonFile(context.manifestPath, manifest);
        writeUpdatedManifestOutput(context);
      },
    }),
    await archiveFailureCase({
      name: 'forged-renderable-archive-model',
      expectedCode: 'PORTAL1_MODEL_PACKAGE_INVALID',
      mutate: (context) => {
        mutatePortal1Model(context, (modelPackage) => {
          modelPackage.summary.primitiveCount = 1;
          modelPackage.lods[0].primitives = [
            { id: 'forged-portal1-primitive' },
          ];
          modelPackage.lods[0].primitiveCount = 1;
        });
      },
    }),
    await archiveFailureCase({
      name: 'forged-renderable-archive-binding',
      expectedCode: 'PORTAL1_MODEL_PACKAGE_INVALID',
      mutate: (context) => {
        mutatePortal1Model(context, (modelPackage) => {
          modelPackage.directGateBindings[0].routeZpid = 999;
        });
      },
    }),
    await archiveFailureCase({
      name: 'forged-runtime-claim-archive',
      expectedCode: 'PORTAL1_MODEL_PACKAGE_INVALID',
      mutate: (context) => {
        mutatePortal1Model(context, (modelPackage) => {
          modelPackage.claims.visible = true;
          modelPackage.runtimeBoundaries.runtimeVisibility = 'closed';
        });
      },
    }),
  ];
  assert.equal(packageValue.id, RF_W064_PORTAL1_MODEL_ID);
  return cases;
}

function assertPortal1GateBindingPolicy(gate) {
  const directBinding = resolvePortal1DirectGateBinding(gate);
  const modelAssetId = String(gate?.modelAssetId ?? '').trim().toLowerCase();
  if (modelAssetId === 'portal_1' && !directBinding) {
    const error = new Error(RF_W064_PORTAL1_NON_DIRECT_BLOCK_REASON);
    error.code = RF_W064_PORTAL1_NON_DIRECT_BLOCK_REASON;
    throw error;
  }
  if (directBinding && modelAssetId !== 'portal_1') {
    const error = new Error('direct portal_1 gate must bind portal_1');
    error.code = 'PORTAL1_DIRECT_GATE_MODEL_MISMATCH';
    throw error;
  }
  return directBinding;
}

function collectPortalGates() {
  const gates = [];
  let renderDataCount = 0;
  for (const world of WORLDS.values()) {
    renderDataCount += resolvePortalRenderData(world).length;
    for (const portal of world.portals ?? []) {
      const directBinding = resolvePortal1DirectGateBinding(portal);
      gates.push({
        gateCode: directBinding?.gateCode ?? null,
        id: portal.id,
        zoneId: String(world.id),
        destinationZoneId: String(portal.destinationZoneId),
        routeZpid: portal.routeZpid ?? null,
        exactAnchor: Boolean(portal.exactAnchor),
        visible: portal.visible,
        visibleInWorld: portal.visibleInWorld,
        modelAssetId: portal.modelAssetId,
        modelPath: portal.modelPath,
        modelSelectionSource: portal.modelSelectionSource,
        modelSelectionPolicy: portal.modelSelectionPolicy,
        animationStatus: portal.animationStatus,
        originalJoinStatus: portal.originalJoinStatus,
        runtimeVisibilityStatus: portal.runtimeVisibilityStatus ?? null,
        fallbackModelId: portal.fallbackModelId ?? null,
        proceduralFallbackVisualSource:
          portal.proceduralFallbackVisualSource ?? null,
        directBinding,
      });
    }
  }
  gates.sort((left, right) => (
    Number(left.zoneId) - Number(right.zoneId)
    || Number(left.destinationZoneId) - Number(right.destinationZoneId)
    || left.id.localeCompare(right.id)
  ));
  const counts = {
    total: gates.length,
    portal_1: gates.filter((gate) => gate.modelAssetId === 'portal_1').length,
    es_portal: gates.filter((gate) => gate.modelAssetId === 'es_portal').length,
    ge_portal: gates.filter((gate) => gate.modelAssetId === 'ge_portal').length,
    visible: gates.filter((gate) => gate.visible).length,
    visibleInWorld: gates.filter((gate) => gate.visibleInWorld).length,
    renderData: renderDataCount,
  };
  assert.deepEqual(counts, RF_W064_EXPECTED_GATE_MODEL_COUNTS);
  assert.equal(
    gates.filter((gate) => (
      gate.modelAssetId === 'portal_1' && !gate.directBinding
    )).length,
    0,
  );
  for (const gate of gates) {
    assertPortal1GateBindingPolicy(gate);
    if (gate.modelAssetId === 'portal_1') {
      assert.equal(gate.visible, false);
      assert.equal(gate.visibleInWorld, false);
      assert.equal(gate.proceduralFallbackVisualSource, null);
      assert.equal(gate.fallbackModelId, null);
      assert.equal(
        gate.modelSelectionSource,
        PORTAL_GATE_PORTAL1_MODEL_SELECTION_SOURCE,
      );
      assert.equal(
        gate.modelSelectionPolicy,
        PORTAL_GATE_PORTAL1_MODEL_SELECTION_POLICY,
      );
      assert.equal(
        gate.animationStatus,
        PORTAL_GATE_PORTAL1_ANIMATION_STATUS,
      );
      assert.equal(
        gate.originalJoinStatus,
        PORTAL_GATE_PORTAL1_ORIGINAL_JOIN_STATUS,
      );
      assert.equal(
        gate.runtimeVisibilityStatus,
        PORTAL_GATE_PORTAL1_RUNTIME_VISIBILITY_STATUS,
      );
    } else {
      assert.equal(gate.modelAssetId === 'portal_1', false);
      assert.equal(
        gate.proceduralFallbackVisualSource,
        PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE,
      );
    }
  }
  const matchedDirectGates = RF_W064_DIRECT_GATE_PINS.map((pin) => {
    const matches = gates.filter((gate) => (
      gate.zoneId === String(pin.zoneId)
      && gate.destinationZoneId === String(pin.destinationZoneId)
      && gate.routeZpid === pin.routeZpid
    ));
    assert.equal(matches.length, 1, `${pin.gateCode} match count`);
    const [gate] = matches;
    assert.equal(gate.gateCode, pin.gateCode);
    assert.equal(gate.modelAssetId, 'portal_1');
    assert.equal(gate.modelPath, RF_W064_PORTAL1_MODEL_ROUTE);
    return {
      ...pin,
      gateId: gate.id,
      exactAnchor: gate.exactAnchor,
      visible: gate.visible,
      visibleInWorld: gate.visibleInWorld,
      modelAssetId: gate.modelAssetId,
      modelPath: gate.modelPath,
      modelSelectionSource: gate.modelSelectionSource,
      modelSelectionPolicy: gate.modelSelectionPolicy,
      animationStatus: gate.animationStatus,
      originalJoinStatus: gate.originalJoinStatus,
      runtimeVisibilityStatus: gate.runtimeVisibilityStatus,
      fallbackModelId: gate.fallbackModelId,
    };
  });
  const nonDirectGate = gates.find((gate) => !gate.directBinding);
  assert.ok(nonDirectGate);
  let misbindError = null;
  try {
    assertPortal1GateBindingPolicy({
      ...nonDirectGate,
      modelAssetId: 'portal_1',
    });
  } catch (error) {
    misbindError = error;
  }
  assert.equal(
    misbindError?.code,
    RF_W064_PORTAL1_NON_DIRECT_BLOCK_REASON,
  );
  return {
    expectedCounts: { ...RF_W064_EXPECTED_GATE_MODEL_COUNTS },
    actualCounts: counts,
    directPins: RF_W064_DIRECT_GATE_PINS.map((pin) => ({ ...pin })),
    matchedDirectGates,
    nonDirectGates: gates.filter((gate) => !gate.directBinding).length,
    nonDirectMisbinds: 0,
    simulatedNonDirectMisbindRejected: true,
    gates: gates.map(({ directBinding, ...gate }) => gate),
  };
}

function collectRendererChecks() {
  assert.equal(
    portalModelUrl(RF_W064_PORTAL1_MODEL_ID),
    RF_W064_PORTAL1_MODEL_ROUTE,
  );
  assert.equal(
    portalTextureUrl(RF_W064_PORTAL1_TEXTURE_NAME),
    RF_W064_PORTAL1_TEXTURE_ROUTE,
  );
  assert.throws(() => portalModelUrl('el_portal'));
  assert.throws(() => portalModelUrl('../portal_1'));
  assert.throws(() => portalTextureUrl('portal_1_01.png'));
  assert.throws(() => portalTextureUrl('../portal_1_00.png'));
  const explicitPortal1 = resolvePortalModelId({
    exactAnchor: false,
    modelAssetId: RF_W064_PORTAL1_MODEL_ID,
  });
  const explicitInvalid = resolvePortalModelId({
    exactAnchor: true,
    modelAssetId: 'el_portal',
  });
  const legacyExact = resolvePortalModelId({ exactAnchor: true });
  const legacyDerived = resolvePortalModelId({ exactAnchor: false });
  assert.equal(explicitPortal1, 'portal_1');
  assert.equal(explicitInvalid, null);
  assert.equal(legacyExact, 'es_portal');
  assert.equal(legacyDerived, 'ge_portal');
  const blockedMissing = resolvePortalModelRenderState(
    { modelAssetId: 'portal_1' },
    null,
  );
  const blockedReady = resolvePortalModelRenderState(
    { modelAssetId: 'portal_1' },
    { status: 'ready' },
  );
  const blockedForged = resolvePortalModelRenderState(
    { modelAssetId: 'portal_1' },
    {
      status: 'error',
      error: { code: RF_W064_PORTAL1_FORGED_RENDERABLE_REASON },
    },
  );
  assert.deepEqual(blockedMissing, {
    mode: 'blocked',
    modelId: 'portal_1',
    reason: RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
  });
  assert.deepEqual(blockedReady, blockedMissing);
  assert.deepEqual(blockedForged, {
    mode: 'blocked',
    modelId: 'portal_1',
    reason: RF_W064_PORTAL1_FORGED_RENDERABLE_REASON,
  });
  const directWorld = [...WORLDS.values()]
    .flatMap((world) => world.portals.map((portal) => ({
      worldId: world.id,
      portal,
    })))
    .find(({ portal }) => portal.modelAssetId === 'portal_1');
  assert.ok(directWorld);
  const renderData = resolvePortalRenderData({
    portals: [{
      ...directWorld.portal,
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
    renderData[0].animationStatus,
    'metadata-only-runtime-blocked',
  );
  assert.equal(
    renderData[0].runtimeVisibilityStatus,
    'open-runtime-unobserved',
  );
  const rendererSource = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererSource,
    /assertPortal1MetadataOnlyPackage\(rawPackage\)/,
  );
  assert.match(
    rendererSource,
    /const PORTAL_MODEL_ID_PATTERN = \/\^\(\?:\(\?:es\|ge\)_portal\|portal_1\)\$\/;/,
  );
  assert.match(
    rendererSource,
    /if \(renderState\.mode === 'blocked'\) \{[\s\S]*?stats\.blocked \+= 1;[\s\S]*?continue;\s*\}/,
  );
  assert.match(rendererSource, /existing\?\.status === 'blocked'/);
  assert.doesNotMatch(
    rendererSource.slice(
      rendererSource.indexOf('function requestPortalModel('),
      rendererSource.indexOf('function requestVillagePropModel('),
    ),
    /ge_portal/,
  );
  return {
    urls: {
      modelUrl: portalModelUrl('portal_1'),
      textureUrl: portalTextureUrl('portal_1_00.png'),
      invalidModelRejected: true,
      invalidTextureRejected: true,
    },
    selection: {
      explicitPortal1,
      explicitInvalid,
      legacyExact,
      legacyDerived,
    },
    renderState: {
      blockedMissing,
      blockedReady,
      blockedForged,
    },
    renderData: renderData[0],
    requestGuard: {
      validatesPortal1MetadataOnlyPackage: true,
      forgedRenderableRejected: true,
      blockedCacheDoesNotUploadGpu: true,
      noProceduralFallback: true,
      noGePortalMasquerade: true,
    },
  };
}

function collectAllowlistChecks() {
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
  const assertedModel = getPortalAssetModel('PORTAL_1');
  const assertedTexture = getPortalAssetTexture('PORTAL_1_00.PNG');
  assert.equal(assertedModel?.id, 'portal_1');
  assert.equal(assertedModel?.bytes, RF_W064_PORTAL1_ARTIFACT_PINS.model.bytes);
  assert.equal(
    assertedTexture?.fileName,
    RF_W064_PORTAL1_TEXTURE_NAME,
  );
  assert.equal(assertedTexture?.bytes, RF_W064_PORTAL1_ARTIFACT_PINS.texture.bytes);
  for (const invalidModel of ['el_portal', 'ge_fire02', '../portal_1', null]) {
    assert.equal(getPortalAssetModel(invalidModel), null);
  }
  for (const invalidTexture of [
    'el_portal_00.png',
    'portal_1_01.png',
    'portal_1_00.dds',
    '../portal_1_00.png',
    null,
  ]) {
    assert.equal(getPortalAssetTexture(invalidTexture), null);
  }
  return {
    modelIds: [...PORTAL_ASSET_MODEL_IDS],
    textureNames: [...PORTAL_ASSET_TEXTURE_NAMES],
    normalizedModel: assertedModel.id,
    normalizedTexture: assertedTexture.fileName,
    rejectedModelIds: ['el_portal', 'ge_fire02', '../portal_1', null],
    rejectedTextureNames: [
      'el_portal_00.png',
      'portal_1_01.png',
      'portal_1_00.dds',
      '../portal_1_00.png',
      null,
    ],
  };
}

async function requestRoute(baseUrl, route, method = 'GET') {
  const response = await fetch(`${baseUrl}${route}`, { method });
  const buffer = Buffer.from(await response.arrayBuffer());
  let errorCode = null;
  if (
    (response.headers.get('content-type') || '').startsWith(
      'application/json',
    )
    && buffer.length > 0
  ) {
    try {
      errorCode = JSON.parse(buffer.toString('utf8'))?.error?.code ?? null;
    } catch {}
  }
  return {
    status: response.status,
    contentLength: Number(response.headers.get('content-length')),
    bodyBytes: buffer.length,
    errorCode,
  };
}

async function withPortalServer(portalAssetOptions, callback) {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
    ...(portalAssetOptions ? { portalAssetOptions } : {}),
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    return await callback(baseUrl);
  } finally {
    await app.close();
  }
}

export async function runRfW064HttpChecks() {
  const normal = await withPortalServer(null, async (baseUrl) => ({
    manifest: await requestRoute(
      baseUrl,
      '/api/portal-assets/manifest',
    ),
    model: await requestRoute(
      baseUrl,
      RF_W064_PORTAL1_MODEL_ROUTE,
    ),
    modelHead: await requestRoute(
      baseUrl,
      RF_W064_PORTAL1_MODEL_ROUTE,
      'HEAD',
    ),
    texture: await requestRoute(
      baseUrl,
      RF_W064_PORTAL1_TEXTURE_ROUTE,
    ),
    textureHead: await requestRoute(
      baseUrl,
      RF_W064_PORTAL1_TEXTURE_ROUTE,
      'HEAD',
    ),
    unknownModel: await requestRoute(
      baseUrl,
      '/api/portal-assets/meshes/el_portal.json',
    ),
    unknownTexture: await requestRoute(
      baseUrl,
      '/api/portal-assets/textures/portal_1_01.png',
    ),
  }));
  assert.equal(normal.manifest.status, 200);
  assert.equal(normal.model.status, 200);
  assert.equal(normal.modelHead.status, 200);
  assert.equal(normal.modelHead.bodyBytes, 0);
  assert.equal(normal.modelHead.contentLength, normal.model.bodyBytes);
  assert.equal(normal.texture.status, 200);
  assert.equal(normal.textureHead.status, 200);
  assert.equal(normal.textureHead.bodyBytes, 0);
  assert.equal(normal.textureHead.contentLength, normal.texture.bodyBytes);
  assert.equal(normal.unknownModel.status, 404);
  assert.equal(normal.unknownModel.errorCode, 'NOT_FOUND');
  assert.equal(normal.unknownTexture.status, 404);
  assert.equal(normal.unknownTexture.errorCode, 'NOT_FOUND');

  const tampered = await withPortalArchiveFixture(
    (context) => {
      mutatePortal1Model(context, (modelPackage) => {
        modelPackage.summary.primitiveCount = 1;
        modelPackage.lods[0].primitives = [
          { id: 'forged-portal1-primitive' },
        ];
      });
    },
    async (context) => withPortalServer(context.options, async (baseUrl) => ({
      manifest: await requestRoute(
        baseUrl,
        '/api/portal-assets/manifest',
      ),
      model: await requestRoute(
        baseUrl,
        RF_W064_PORTAL1_MODEL_ROUTE,
      ),
      texture: await requestRoute(
        baseUrl,
        RF_W064_PORTAL1_TEXTURE_ROUTE,
      ),
    })),
  );
  for (const entry of Object.values(tampered)) {
    assert.equal(entry.status, 503);
    assert.equal(entry.errorCode, 'PORTAL_ASSET_INTEGRITY_FAILED');
  }

  return {
    normal,
    tampered,
    allPassed: true,
  };
}

function collectStaticData() {
  const metadata = getPortalAssetManifest();
  const manifest = readJson(manifestPath);
  const archive = inspectPortalAssetArchive();
  const packageValue = archive.modelFiles.get('portal_1').package;
  assertPortal1MetadataOnlyPackage(packageValue);
  assertRfW064RuntimeBoundary(packageValue.runtimeBoundaries);
  assert.deepEqual(metadata.summary, EXPECTED_ARCHIVE_SUMMARY);
  assert.deepEqual(manifest.counts, {
    packages: 3,
    sourceEntries: 26,
    sourceNifs: 5,
    sourcePngs: 10,
    sourceDds: 10,
    models: 3,
    textures: 5,
    primitives: 4,
    vertices: 991,
    triangles: 1210,
  });
  assert.equal(metadata.models.length, 3);
  assert.equal(metadata.textures.length, 5);
  assert.equal(packageValue.staticRenderable.primitiveCount, 0);
  assert.equal(packageValue.staticRenderable.triangleCount, 0);
  assert.equal(packageValue.staticRenderable.vertexCount, 0);
  assert.equal(packageValue.source.collisionCandidate.blockIndex, 8);
  assert.equal(packageValue.source.collisionCandidate.vertexCount, 4);
  assert.equal(packageValue.source.collisionCandidate.triangleCount, 2);
  assert.equal(packageValue.source.collisionCandidate.renderable, false);
  assert.equal(
    packageValue.source.collisionCandidate.role,
    'collision-candidate-diagnostic-only',
  );
  assert.equal(packageValue.particleSystem.slotCount, 8060);
  assert.equal(packageValue.particleSystem.activeParticleCount, 1279);
  assert.equal(packageValue.particleSystem.runtimeStatus, 'open');
  assert.equal(packageValue.controller.payloadBytes, 322554);
  assert.equal(packageValue.controller.runtimeStatus, 'open');
  assert.equal(packageValue.growFade.targetRef, 17);
  assert.equal(packageValue.growFade.runtimeStatus, 'open');
  assert.equal(
    packageValue.runtimeBlockReason,
    RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
  );
  assert.equal(
    packageValue.runtimeBoundaries.runtimeExecutionClaim,
    false,
  );
  assert.deepEqual(packageValue.claims, {
    visible: false,
    animated: false,
    collisionClosed: false,
    eventClosed: false,
    landingClosed: false,
    reconnectClosed: false,
  });

  const modelBuffer = fs.readFileSync(
    archive.modelFiles.get('portal_1').filePath,
  );
  const textureBuffer = fs.readFileSync(
    archive.textureFiles.get('portal_1_00.png').filePath,
  );
  const textureHeader = parsePngHeader(textureBuffer, 'portal_1_00.png');
  assert.equal(modelBuffer.length, RF_W064_PORTAL1_ARTIFACT_PINS.model.bytes);
  assert.equal(sha256(modelBuffer), RF_W064_PORTAL1_ARTIFACT_PINS.model.sha256);
  assert.equal(
    textureBuffer.length,
    RF_W064_PORTAL1_ARTIFACT_PINS.texture.bytes,
  );
  assert.equal(
    sha256(textureBuffer),
    RF_W064_PORTAL1_ARTIFACT_PINS.texture.sha256,
  );
  assert.deepEqual(textureHeader, {
    width: 64,
    height: 64,
    bitDepth: 8,
    colorType: 6,
    compression: 0,
    filter: 0,
    interlace: 0,
  });

  const sourceNifPath = path.join(
    projectRoot,
    ...RF_W064_PORTAL1_SOURCE_PINS.nif.relativePath.split('/'),
  );
  const sourcePngPath = path.join(
    projectRoot,
    ...RF_W064_PORTAL1_SOURCE_PINS.texture.relativePath.split('/'),
  );
  const sourceNifBuffer = fs.readFileSync(sourceNifPath);
  const sourcePngBuffer = fs.readFileSync(sourcePngPath);
  assert.equal(
    sourceNifBuffer.length,
    RF_W064_PORTAL1_SOURCE_PINS.nif.bytes,
  );
  assert.equal(
    sha256(sourceNifBuffer),
    RF_W064_PORTAL1_SOURCE_PINS.nif.sha256,
  );
  assert.equal(
    sourcePngBuffer.length,
    RF_W064_PORTAL1_SOURCE_PINS.texture.bytes,
  );
  assert.equal(
    sha256(sourcePngBuffer),
    RF_W064_PORTAL1_SOURCE_PINS.texture.sha256,
  );
  const metadataBuffer = fs.readFileSync(metadataPath);
  const manifestBuffer = fs.readFileSync(manifestPath);
  const noconvertLine = metadata.sourceAssets.text[0].lines.find(
    (line) => line.index === 3,
  );
  assert.deepEqual(
    {
      index: noconvertLine?.index,
      file: noconvertLine?.file,
      flag: noconvertLine?.flag,
    },
    {
      index: 3,
      file: 'portal_1.NIF',
      flag: 'ani',
    },
  );

  const contractNegativeCases =
    runDirectContractNegativeCases(packageValue);
  const gates = collectPortalGates();
  const renderer = collectRendererChecks();
  const allowlist = collectAllowlistChecks();

  const checks = {
    'source-pins-verified': true,
    'archive-summary-exact': true,
    'artifact-pins-exact': true,
    'portal1-metadata-only-contract': true,
    'block8-collision-diagnostic-only': true,
    'particle-controller-growfade-open': true,
    'allowlist-exact': true,
    'renderer-portal1-blocked-no-fallback': true,
    'renderer-forged-package-guard': true,
    'direct-gates-exact-four':
      gates.matchedDirectGates.length === 4,
    'non-direct-gates-not-misbound':
      gates.nonDirectMisbinds === 0
      && gates.simulatedNonDirectMisbindRejected,
    'all-gates-hidden-no-render-data':
      gates.actualCounts.visible === 0
      && gates.actualCounts.visibleInWorld === 0
      && gates.actualCounts.renderData === 0,
    'negative-integrity-and-contract-cases': true,
    'server-routes-200-404-503': false,
    'manifest-self-exclusion': true,
    'exact-output-readback': true,
  };
  assert.equal(
    Object.keys(checks).length,
    RF_W064_ASSERTION_NAMES.length,
  );
  assert.deepEqual(
    Object.keys(checks).sort(),
    [...RF_W064_ASSERTION_NAMES].sort(),
  );
  for (const name of RF_W064_ASSERTION_NAMES) {
    if (name !== 'server-routes-200-404-503') {
      assert.equal(checks[name], true, name);
    }
  }

  return {
    packageValue,
    staticEvidence: {
      schema: `${RF_W064_SCHEMA}-asset-evidence-v1`,
      workItem: RF_W064_WORK_ITEM,
      issue: RF_W064_ISSUE,
      round: RF_W064_ROUND,
      date: RF_W064_DATE,
      generatedAt: RF_W064_GENERATED_AT,
      status: 'verified-static-asset-pipeline-runtime-blocked',
      sourcePins: RF_W064_PORTAL1_SOURCE_PINS,
      artifactPins: RF_W064_PORTAL1_ARTIFACT_PINS,
      noconvertLine,
      archive: {
        metadata: {
          bytes: metadataBuffer.length,
          sha256: sha256(metadataBuffer),
          summary: metadata.summary,
          sourceEntries: metadata.inputs.length,
          models: metadata.models.map((entry) => entry.id),
          textures: metadata.textures.map((entry) => entry.fileName),
        },
        manifest: {
          bytes: manifestBuffer.length,
          sha256: sha256(manifestBuffer),
          counts: manifest.counts,
          models: manifest.models.map((entry) => entry.id),
          textures: manifest.textures.map((entry) => entry.fileName),
        },
        verifiedFiles: {
          sourceNif: bufferRecord(
            RF_W064_PORTAL1_SOURCE_PINS.nif.relativePath,
            sourceNifBuffer,
          ),
          sourcePng: bufferRecord(
            RF_W064_PORTAL1_SOURCE_PINS.texture.relativePath,
            sourcePngBuffer,
          ),
          model: bufferRecord(
            RF_W064_PORTAL1_ARTIFACT_PINS.model.relativePath,
            modelBuffer,
          ),
          texture: bufferRecord(
            RF_W064_PORTAL1_ARTIFACT_PINS.texture.relativePath,
            textureBuffer,
          ),
        },
      },
      modelPackage: {
        id: packageValue.id,
        assetId: packageValue.assetId,
        characterId: packageValue.characterId,
        format: packageValue.format,
        packageKind: packageValue.packageKind,
        metadataOnly: packageValue.metadataOnly,
        runtimeStatus: packageValue.runtimeStatus,
        runtimeEligibility: packageValue.runtimeEligibility,
        runtimeExecutionClaim: packageValue.runtimeExecutionClaim,
        runtimeReady: packageValue.runtimeReady,
        renderingEnabled: packageValue.renderingEnabled,
        particlePlaybackEnabled: packageValue.particlePlaybackEnabled,
        runtimeBlockReason: packageValue.runtimeBlockReason,
        animationStatus: packageValue.animationStatus,
        dynamicAnimationStatus: packageValue.dynamicAnimationStatus,
        originalJoinStatus: packageValue.originalJoinStatus,
        placementSource: packageValue.placementSource,
        runtimePlacement: packageValue.runtimePlacement,
        bounds: packageValue.bounds,
        summary: packageValue.summary,
        staticRenderable: packageValue.staticRenderable,
        collisionCandidate: packageValue.source.collisionCandidate,
        particleSystem: {
          shapeBlockIndex: packageValue.particleSystem.shapeBlockIndex,
          dataBlockIndex: packageValue.particleSystem.dataBlockIndex,
          controllerBlockIndex:
            packageValue.particleSystem.controllerBlockIndex,
          slotCount: packageValue.particleSystem.slotCount,
          activeParticleCount:
            packageValue.particleSystem.activeParticleCount,
          particleRadius: packageValue.particleSystem.particleRadius,
          triangles: packageValue.particleSystem.triangles,
          vertexCount: packageValue.particleSystem.vertexCount,
          flags: packageValue.particleSystem.flags,
          runtimeStatus: packageValue.particleSystem.runtimeStatus,
        },
        controller: {
          blockIndex: packageValue.controller.blockIndex,
          payloadBytes: packageValue.controller.payloadBytes,
          payloadSha256: packageValue.controller.payloadSha256,
          recordCount: packageValue.controller.recordCount,
          nonzeroRecordCount:
            packageValue.controller.nonzeroRecordCount,
          zeroRecordCount: packageValue.controller.zeroRecordCount,
          runtimeStatus: packageValue.controller.runtimeStatus,
        },
        growFade: {
          blockIndex: packageValue.growFade.blockIndex,
          payloadBytes: packageValue.growFade.payloadBytes,
          payloadSha256: packageValue.growFade.payloadSha256,
          targetRef: packageValue.growFade.targetRef,
          grow: packageValue.growFade.grow,
          fade: packageValue.growFade.fade,
          runtimeStatus: packageValue.growFade.runtimeStatus,
        },
        directGateBindings: packageValue.directGateBindings,
        runtimeBoundaries: packageValue.runtimeBoundaries,
        claims: packageValue.claims,
      },
      texture: {
        fileName: RF_W064_PORTAL1_TEXTURE_NAME,
        bytes: textureBuffer.length,
        sha256: sha256(textureBuffer),
        ...textureHeader,
      },
    },
    gates,
    renderer,
    allowlist,
    contractNegativeCases,
    checks,
  };
}

function buildReport(staticData, routeChecks, negativeCases) {
  const { staticEvidence, gates, renderer, allowlist } = staticData;
  const pins = RF_W064_PORTAL1_SOURCE_PINS;
  const directRows = gates.matchedDirectGates.map((gate) => (
    `| ${gate.gateCode} | ${gate.zoneId}→${gate.destinationZoneId} | ${gate.routeZpid} | ${gate.tobKey} | \`${gate.modelAssetId}\` | false/false |`
  )).join('\n');
  const negativeRows = negativeCases.map((entry) => (
    `- \`${entry.name}\`: rejected (${entry.actualCode})`
  )).join('\n');
  return [
    '# RF-W064 portal_1 静态资产管线与四 direct 门绑定',
    '',
    `- Work item：\`${RF_W064_WORK_ITEM}\` / Issue \`${RF_W064_ISSUE}\` / 轮次 ${RF_W064_ROUND}`,
    `- 日期：${RF_W064_DATE}`,
    '- 结果：静态归档、allowlist、模型/贴图路由、G09/G15/G19/G24 direct 绑定与 fail-closed 边界通过；运行态仍 blocked/open。',
    '',
    '## 1. 原版证据 pin',
    '',
    `- NIF：\`${pins.nif.relativePath}\`，${pins.nif.bytes} B，SHA-256 \`${pins.nif.sha256}\`，${pins.nif.blockCount} blocks。`,
    `- PNG：\`${pins.texture.relativePath}\`，${pins.texture.bytes} B，${pins.texture.width}×${pins.texture.height}，8-bit RGBA，SHA-256 \`${pins.texture.sha256}\`。`,
    `- noconvert：index ${pins.noconvert.index} → \`${pins.noconvert.fileName}\` / \`${pins.noconvert.flag}\`。`,
    `- 输出模型：\`${RF_W064_PORTAL1_ARTIFACT_PINS.model.relativePath}\`，${RF_W064_PORTAL1_ARTIFACT_PINS.model.bytes} B，SHA-256 \`${RF_W064_PORTAL1_ARTIFACT_PINS.model.sha256}\`。`,
    `- 输出贴图：\`${RF_W064_PORTAL1_ARTIFACT_PINS.texture.relativePath}\`，${RF_W064_PORTAL1_ARTIFACT_PINS.texture.bytes} B，SHA-256 \`${RF_W064_PORTAL1_ARTIFACT_PINS.texture.sha256}\`。`,
    '',
    '## 2. metadata-only 证据包',
    '',
    `- 归档摘要：models=${staticEvidence.archive.metadata.summary.models} / primitives=${staticEvidence.archive.metadata.summary.primitives} / vertices=${staticEvidence.archive.metadata.summary.vertexCount} / triangles=${staticEvidence.archive.metadata.summary.triangleCount} / textures=${staticEvidence.archive.metadata.summary.textures}。`,
    `- \`portal_1\`：\`metadataOnly=${staticEvidence.modelPackage.metadataOnly}\`、primitive=${staticEvidence.modelPackage.staticRenderable.primitiveCount}、triangle=${staticEvidence.modelPackage.staticRenderable.triangleCount}、vertex=${staticEvidence.modelPackage.staticRenderable.vertexCount}。`,
    `- block 8：${staticEvidence.modelPackage.collisionCandidate.vertexCount} vertices / ${staticEvidence.modelPackage.collisionCandidate.triangleCount} triangles，\`renderable=${staticEvidence.modelPackage.collisionCandidate.renderable}\`，仅作 \`${staticEvidence.modelPackage.collisionCandidate.role}\`。`,
    `- block 16/23：${staticEvidence.modelPackage.particleSystem.slotCount} slots / ${staticEvidence.modelPackage.particleSystem.activeParticleCount} active / 0 triangles，runtimeStatus=\`${staticEvidence.modelPackage.particleSystem.runtimeStatus}\`。`,
    `- block 17 controller：${staticEvidence.modelPackage.controller.payloadBytes} B，SHA-256 \`${staticEvidence.modelPackage.controller.payloadSha256}\`，runtimeStatus=\`${staticEvidence.modelPackage.controller.runtimeStatus}\`。`,
    `- block 18 GrowFade：target=${staticEvidence.modelPackage.growFade.targetRef}，grow=fade=${staticEvidence.modelPackage.growFade.grow}，runtimeStatus=\`${staticEvidence.modelPackage.growFade.runtimeStatus}\`。`,
    '',
    '## 3. 四 direct 门与 36 门分布',
    '',
    '| Gate | Route | ZPID | TOB | Model | visible / visibleInWorld |',
    '| --- | --- | ---: | --- | --- | --- |',
    directRows,
    '',
    `- 36 门分布：\`portal_1=${gates.actualCounts.portal_1}\`、\`es_portal=${gates.actualCounts.es_portal}\`、\`ge_portal=${gates.actualCounts.ge_portal}\`、visible=${gates.actualCounts.visible}、visibleInWorld=${gates.actualCounts.visibleInWorld}、renderData=${gates.actualCounts.renderData}。`,
    `- 其余 ${gates.nonDirectGates} 门保持原选择且未误绑 \`portal_1\`；模拟非 direct 误绑被 \`${RF_W064_PORTAL1_NON_DIRECT_BLOCK_REASON}\` 拒绝。`,
    `- renderer：explicit portal_1 → \`${renderer.selection.explicitPortal1}\`；ready 记录仍返回 \`${renderer.renderState.blockedReady.mode}/${renderer.renderState.blockedReady.reason}\`，不进入 GPU、程序化门或 \`ge_portal\` 回退。`,
    '',
    '## 4. fail-closed 负例与路由',
    '',
    negativeRows,
    `- allowlist：models ${allowlist.modelIds.join(' / ')}；textures ${allowlist.textureNames.join(' / ')}。`,
    `- HTTP：默认归档 manifest/model/texture=${routeChecks.normal.manifest.status}/${routeChecks.normal.model.status}/${routeChecks.normal.texture.status}；未知资源=${routeChecks.normal.unknownModel.status}/${routeChecks.normal.unknownTexture.status}；篡改归档三路均=${routeChecks.tampered.manifest.status}/${routeChecks.tampered.model.status}/${routeChecks.tampered.texture.status}，错误码 \`${routeChecks.tampered.model.errorCode}\`。`,
    '',
    '## 5. 运行态 open 余项',
    '',
    '- `portal_1` 运行态可见性、粒子仿真播放、GrowFade 求值/排序、权威碰撞、逐门 Event 绑定、在线落点与重连均保持 open/null，不构成运行态闭合声明。',
    '- 模型 origin、轴向、缩放与权威接地仍 open；6 个 exact-anchor `es_portal` 与 26 个无证据 `ge_portal` 的启发式边界不被本切片覆盖。',
    '- 保留 `E165-R01` 与 `RF-W040-R01..R14`；不修改共享索引、版本、CHANGELOG、冻结上游报告或其他工作项文件。',
    '',
    '## 6. 复跑',
    '',
    '```powershell',
    `node ${RF_W064_QA_RELATIVE_PATH.replace(/^gayax-web\//, '')} --verify`,
    `node ${RF_W064_SCRIPT_RELATIVE_PATH.replace(/^gayax-web\//, '')} --verify`,
    'node --test --test-reporter=spec test/rf-w064-portal1-direct-gate-static-pipeline.test.js',
    '```',
    '',
  ].join('\n');
}

function buildBundle(staticData, routeChecks, archiveNegativeCases) {
  assert.equal(routeChecks.allPassed, true);
  const checks = {
    ...staticData.checks,
    'server-routes-200-404-503': routeChecks.allPassed,
  };
  const negativeCases = [
    ...archiveNegativeCases,
    ...staticData.contractNegativeCases,
    {
      name: 'non-direct-gate-misbind',
      rejected: true,
      actualCode: RF_W064_PORTAL1_NON_DIRECT_BLOCK_REASON,
      passed: true,
    },
    {
      name: 'unknown-model-and-texture-allowlist',
      rejected: true,
      actualCode: 'NOT_FOUND',
      passed: true,
    },
  ];
  const evidence = staticData.staticEvidence;
  const gateEvidence = staticData.gates;
  const boundaryChecks = {
    schema: `${RF_W064_SCHEMA}-boundary-checks-v1`,
    workItem: RF_W064_WORK_ITEM,
    issue: RF_W064_ISSUE,
    round: RF_W064_ROUND,
    date: RF_W064_DATE,
    generatedAt: RF_W064_GENERATED_AT,
    status: 'verified-fail-closed-static-boundary',
    runtimeExecutionClaim: false,
    assertions: checks,
    assertionCount: RF_W064_ASSERTION_NAMES.length,
    allowlist: staticData.allowlist,
    renderer: staticData.renderer,
    serverRoutes: routeChecks,
    negativeCases,
    negativeCaseCount: negativeCases.length,
    runtimeBoundaries: RF_W064_RUNTIME_BOUNDARIES,
  };
  const report = buildReport(staticData, routeChecks, negativeCases);
  const contentBuffers = new Map([
    ['asset-evidence.json', stableJson(evidence)],
    ['boundary-checks.json', stableJson(boundaryChecks)],
    ['gate-bindings.json', stableJson(gateEvidence)],
    ['report.md', Buffer.from(report, 'utf8')],
  ]);
  const manifestFiles = RF_W064_CONTENT_FILE_NAMES.map((name) => (
    bufferRecord(name, contentBuffers.get(name))
  ));
  const manifest = {
    schema: RF_W064_MANIFEST_SCHEMA,
    workItem: RF_W064_WORK_ITEM,
    issue: RF_W064_ISSUE,
    round: RF_W064_ROUND,
    date: RF_W064_DATE,
    generatedAt: RF_W064_GENERATED_AT,
    status: 'verified-static-pipeline-runtime-blocked',
    manifestFile: 'manifest.json',
    selfExcluded: true,
    fileCount: manifestFiles.length,
    totalBytes: manifestFiles.reduce((sum, entry) => sum + entry.bytes, 0),
    files: manifestFiles,
  };
  const manifestBuffer = stableJson(manifest);
  const files = new Map([
    ...contentBuffers,
    ['manifest.json', manifestBuffer],
  ]);
  assert.equal(files.size, RF_W064_VERIFIER_ARTIFACT_NAMES.length);
  assert.deepEqual(
    [...files.keys()].sort(),
    [...RF_W064_VERIFIER_ARTIFACT_NAMES].sort(),
  );
  assert.equal(
    manifest.files.some((entry) => entry.path === 'manifest.json'),
    false,
  );
  assert.equal(
    manifest.files.length,
    RF_W064_CONTENT_FILE_NAMES.length,
  );
  return {
    files,
    manifest,
    manifestBuffer,
    evidence,
    gateEvidence,
    boundaryChecks,
    staticData,
    routeChecks,
    archiveNegativeCases,
  };
}

export async function createRfW064Bundle() {
  const staticData = collectStaticData();
  const routeChecks = await runRfW064HttpChecks();
  const archiveNegativeCases =
    await runRfW064ArchiveNegativeCases(staticData.packageValue);
  return buildBundle(staticData, routeChecks, archiveNegativeCases);
}

function mismatch(code, details = {}) {
  return { code, ...details };
}

export function inspectRfW064OutputDirectory(
  directory = RF_W064_OUTPUT_DIRECTORY,
  { allowMissing = false } = {},
) {
  const resolved = path.resolve(directory);
  const mismatches = [];
  let stat = null;
  try {
    stat = fs.lstatSync(resolved);
  } catch (error) {
    if (error?.code !== 'ENOENT' || !allowMissing) {
      mismatches.push(mismatch('output-directory-missing'));
    }
    return {
      exists: false,
      inspected: {
        directory: resolved,
        entries: [],
        buffers: new Map(),
      },
      mismatches,
    };
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    mismatches.push(mismatch('output-directory-not-regular'));
    return {
      exists: true,
      inspected: {
        directory: resolved,
        entries: [],
        buffers: new Map(),
      },
      mismatches,
    };
  }
  const entries = fs.readdirSync(resolved).sort();
  const unexpected = entries.filter(
    (entry) => !RF_W064_VERIFIER_ARTIFACT_NAMES.includes(entry),
  );
  if (unexpected.length > 0) {
    mismatches.push(mismatch('unexpected-output-entry', { entries: unexpected }));
  }
  const buffers = new Map();
  for (const name of entries) {
    if (!RF_W064_VERIFIER_ARTIFACT_NAMES.includes(name)) continue;
    const filePath = path.join(resolved, name);
    const entryStat = fs.lstatSync(filePath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push(mismatch('output-entry-not-regular', { path: name }));
      continue;
    }
    buffers.set(name, fs.readFileSync(filePath));
  }
  const missing = RF_W064_VERIFIER_ARTIFACT_NAMES.filter(
    (name) => !entries.includes(name),
  );
  if (!allowMissing && missing.length > 0) {
    mismatches.push(mismatch('exact-file-set-mismatch', {
      actual: entries,
      expected: [...RF_W064_VERIFIER_ARTIFACT_NAMES].sort(),
      missing,
    }));
  }
  return {
    exists: true,
    inspected: {
      directory: resolved,
      entries,
      buffers,
    },
    mismatches,
  };
}

export function verifyRfW064OutputDirectory(
  directory = RF_W064_OUTPUT_DIRECTORY,
  { bundle } = {},
) {
  assert.ok(bundle?.files instanceof Map, 'verify requires canonical bundle');
  const observed = inspectRfW064OutputDirectory(directory);
  const mismatches = [...observed.mismatches];
  for (const name of RF_W064_VERIFIER_ARTIFACT_NAMES) {
    const expectedBuffer = bundle.files.get(name);
    const actualBuffer = observed.inspected.buffers.get(name);
    if (!actualBuffer) continue;
    if (!expectedBuffer.equals(actualBuffer)) {
      mismatches.push(mismatch('output-buffer-mismatch', {
        path: name,
        expectedSha256: sha256(expectedBuffer),
        actualSha256: sha256(actualBuffer),
      }));
    }
  }
  const manifestBuffer = observed.inspected.buffers.get('manifest.json');
  let diskManifest = null;
  if (manifestBuffer) {
    try {
      diskManifest = JSON.parse(manifestBuffer.toString('utf8'));
      assert.equal(diskManifest.schema, RF_W064_MANIFEST_SCHEMA);
      assert.equal(diskManifest.selfExcluded, true);
      assert.equal(diskManifest.manifestFile, 'manifest.json');
      assert.equal(
        Array.isArray(diskManifest.files)
        && diskManifest.files.some(
          (entry) => entry.path === 'manifest.json',
        ),
        false,
      );
      assert.deepEqual(
        diskManifest.files.map((entry) => entry.path),
        [...RF_W064_CONTENT_FILE_NAMES],
      );
      for (const entry of diskManifest.files) {
        const buffer = observed.inspected.buffers.get(entry.path);
        if (!buffer) continue;
        assert.equal(entry.bytes, buffer.length);
        assert.equal(entry.lines, countLines(buffer));
        assert.equal(entry.sha256, sha256(buffer));
      }
    } catch (error) {
      mismatches.push(mismatch('manifest-self-exclusion-invalid', {
        message: error?.message ?? String(error),
      }));
    }
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    inspected: observed.inspected,
    manifest: diskManifest,
  };
}

export async function writeRfW064Artifacts(
  directory = RF_W064_OUTPUT_DIRECTORY,
  { bundle } = {},
) {
  const canonical = bundle ?? await createRfW064Bundle();
  const before = inspectRfW064OutputDirectory(directory, {
    allowMissing: true,
  });
  if (before.mismatches.length > 0) {
    throw new Error(JSON.stringify(before.mismatches));
  }
  if (!before.exists) {
    fs.mkdirSync(directory, { recursive: true });
  }
  for (const name of RF_W064_VERIFIER_ARTIFACT_NAMES) {
    fs.writeFileSync(
      path.join(directory, name),
      canonical.files.get(name),
    );
  }
  const readback = verifyRfW064OutputDirectory(directory, {
    bundle: canonical,
  });
  if (readback.status !== 'verified') {
    throw new Error(JSON.stringify(readback.mismatches));
  }
  return readback;
}

export async function verifyRfW064RepositoryEvidence() {
  const first = await createRfW064Bundle();
  const second = await createRfW064Bundle();
  const mismatches = [];
  for (const name of RF_W064_VERIFIER_ARTIFACT_NAMES) {
    if (!first.files.get(name).equals(second.files.get(name))) {
      mismatches.push(mismatch('deterministic-double-build-mismatch', {
        path: name,
      }));
    }
  }
  return {
    bundle: first,
    mismatches,
  };
}

export function parseRfW064VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function verifierHelpText() {
  return [
    `用法：node ${RF_W064_SCRIPT_RELATIVE_PATH.replace(/^gayax-web\//, '')} [--verify|--help]`,
    '',
    '  --verify  只读复算 portal_1 静态资产管线、四 direct 门、负例、路由与 5 文件 exact-set',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify；缺文件、额外文件、符号链接或任意字节偏差均 fail-closed。',
    '',
  ].join('\n');
}

export async function runRfW064VerifierCli(
  argv = process.argv.slice(2),
  directory = RF_W064_OUTPUT_DIRECTORY,
) {
  let options;
  try {
    options = parseRfW064VerifierArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return { exitCode: 0, stdout: verifierHelpText(), stderr: '' };
  }
  try {
    const repository = await verifyRfW064RepositoryEvidence();
    const readback = verifyRfW064OutputDirectory(directory, {
      bundle: repository.bundle,
    });
    const mismatches = [
      ...repository.mismatches,
      ...readback.mismatches,
    ];
    if (mismatches.length > 0) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[verify-rf-w064-portal1-direct-gate-static-pipeline] verify-failed',
          `mismatches=${mismatches.length}`,
          `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
          JSON.stringify(mismatches),
          '',
        ].join('\n'),
      };
    }
    const { staticData } = repository.bundle;
    const manifestBuffer = readback.inspected.buffers.get('manifest.json');
    return {
      exitCode: 0,
      stdout: [
        '[verify-rf-w064-portal1-direct-gate-static-pipeline] readback-match',
        `exactFiles=${RF_W064_VERIFIER_ARTIFACT_NAMES.length}`,
        'mismatches=0',
        `assertions=${RF_W064_ASSERTION_NAMES.length}/${RF_W064_ASSERTION_NAMES.length}`,
        `negativeCases=${repository.bundle.boundaryChecks.negativeCaseCount}`,
        `gates=portal1:${staticData.gates.actualCounts.portal_1},es:${staticData.gates.actualCounts.es_portal},ge:${staticData.gates.actualCounts.ge_portal}`,
        `visible=${staticData.gates.actualCounts.visible},renderData=${staticData.gates.actualCounts.renderData}`,
        `portal1=renderable:${staticData.staticEvidence.modelPackage.staticRenderable.primitiveCount}/${staticData.staticEvidence.modelPackage.staticRenderable.triangleCount},particles:${staticData.staticEvidence.modelPackage.particleSystem.activeParticleCount}/${staticData.staticEvidence.modelPackage.particleSystem.slotCount}`,
        `routes=normal:${repository.bundle.routeChecks.normal.model.status}/${repository.bundle.routeChecks.normal.texture.status},tampered:${repository.bundle.routeChecks.tampered.model.status}`,
        `manifest.sha256=${sha256(manifestBuffer)}`,
        '',
      ].join('\n'),
      stderr: '',
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[verify-rf-w064-portal1-direct-gate-static-pipeline] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = await runRfW064VerifierCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
