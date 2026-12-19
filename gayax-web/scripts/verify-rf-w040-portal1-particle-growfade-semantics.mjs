#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  PORTAL1_DIRECT_GATE_PINS,
  PORTAL1_E145_EVIDENCE_PINS,
  PORTAL1_GROWFADE_PINS,
  PORTAL1_PARTICLE_ASSET_PINS,
  PORTAL1_PARTICLE_BLOCKERS,
  PORTAL1_PARTICLE_CONTROLLER_PINS,
  PORTAL1_PARTICLE_GENERATED_AT,
  PORTAL1_PARTICLE_ISSUE,
  PORTAL1_PARTICLE_RESIDUAL_SPECS,
  PORTAL1_PARTICLE_WORK_ITEM,
  buildPortal1BlockerRegister,
  assertPortal1ParticleContractInvariants,
  loadPortal1ParticleContract,
} from '../src/portal1-particle-contract.js';

export const RF_W040_VERIFIER_SCHEMA =
  'gayax-rf-w040-portal1-particle-growfade-semantics-verifier-v1';
export const RF_W040_MANIFEST_SCHEMA =
  'gayax-rf-w040-portal1-particle-growfade-semantics-manifest-v1';
export const RF_W040_VERIFIER_WORK_ITEM = PORTAL1_PARTICLE_WORK_ITEM;
export const RF_W040_VERIFIER_ISSUE = PORTAL1_PARTICLE_ISSUE;
export const RF_W040_VERIFIER_GENERATED_AT =
  PORTAL1_PARTICLE_GENERATED_AT;
export const RF_W040_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'blocker-register.json',
  'manifest.json',
  'particle-contract.json',
  'report.md',
]);
export const RF_W040_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w040-portal1-particle-growfade-semantics';
export const RF_W040_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs';
export const RF_W040_TEST_RELATIVE_PATH =
  'gayax-web/test/rf-w040-portal1-particle-growfade-semantics.test.js';
export const RF_W040_QA_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w040-portal1-particle-growfade-semantics.mjs';
export const RF_W040_REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-122-RF-W040-portal1粒子与GrowFade原版语义首切片.md';

export const RF_W040_ASSERTION_NAMES = Object.freeze([
  'contract-schema-and-shadow-boundary',
  'asset-identity-and-png-pin',
  'nif-24-blocks-two-shapes-zero-renderable',
  'collision-plane-block-8-diagnostic-only',
  'particle-shape-and-data-8060-1279',
  'controller-header-pre-state-state-header-reconciled',
  'controller-candidate-records-1315-prefix-and-6745-zero-suffix',
  'controller-record-hash-and-closest-initial-candidate',
  'growfade-block-18-exact-payload-and-target',
  'static-animation-and-texture-binding-boundaries',
  'alpha-blending-material-sorting-open',
  'runtime-visibility-collision-event-landing-all-open',
  'direct-gates-4-tob-raw-reconciled',
  'direct-gates-4-placement-candidates-fail-closed',
  'classification-4-direct-6-heuristic-26-no-evidence-32-unclosed',
  'current-web-0-visible-0-render-data-4-model-mismatch',
  'e145-cross-check-matched',
  'residuals-14-and-runtime-execution-claim-false',
  'manifest-self-exclusion-and-order',
  'manifest-content-hashes-and-lines',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
export const RF_W040_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w040-portal1-particle-growfade-semantics',
);

const CONTRACT_FILE = 'particle-contract.json';
const BLOCKERS_FILE = 'blocker-register.json';
const MANIFEST_FILE = 'manifest.json';
const REPORT_FILE = 'report.md';
const CONTENT_FILES = Object.freeze([
  BLOCKERS_FILE,
  CONTRACT_FILE,
  REPORT_FILE,
]);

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
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function fileIdentity(name, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: name,
    bytes: buffer.length,
    lines: text.includes('\u0000') ? null : countLines(buffer),
    sha256: sha256(buffer),
  };
}

function collectAssertions(
  contract,
  blockerRegister,
  manifest,
  contentFiles,
) {
  const asset = contract.portal1Asset;
  const controller = asset.controller;
  const growFade = asset.growFade;
  assert.equal(
    contract.schema,
    'gayax-portal1-particle-growfade-contract-v1',
  );
  assert.equal(contract.workItem, 'RF-W040');
  assert.equal(contract.issue, '#123');
  assert.equal(contract.productIntegrationApplied, false);
  assert.equal(contract.runtimeExecutionClaim, false);
  assert.equal(
    contract.runtimeWiringStatus,
    'shadow-contract-only-no-product-file-changed',
  );
  assert.equal(contract.status, 'shadow-contract-ready-runtime-blocked');

  assert.deepEqual(asset.nif, {
    relativePath: PORTAL1_PARTICLE_ASSET_PINS.nif.relativePath,
    bytes: 582_544,
    sha256: PORTAL1_PARTICLE_ASSET_PINS.nif.sha256,
    format: 'NetImmerse File Format, Version 4.2.1.0',
    version: '4.2.1.0',
    versionHex: '0x04020100',
    blockCount: 24,
    rootIndex: 0,
    footer: {
      offset: 582_536,
      byteLength: 8,
      rootCount: 1,
      roots: [0],
    },
  });
  assert.deepEqual(asset.texture, {
    relativePath: PORTAL1_PARTICLE_ASSET_PINS.texture.relativePath,
    bytes: 6_368,
    sha256: PORTAL1_PARTICLE_ASSET_PINS.texture.sha256,
    width: 64,
    height: 64,
    bitDepth: 8,
    colorType: 6,
    sourceFileName: 'portal_1_00.dds',
    resolvedExternalPng: 'portal_1_00.png',
    embeddedPixelDataRef: -1,
  });

  assert.equal(asset.typeCounts.NiTriShape, 1);
  assert.equal(asset.typeCounts.NiRotatingParticles, 1);
  assert.equal(asset.typeCounts.NiParticleSystemController, 1);
  assert.equal(asset.typeCounts.NiParticleGrowFade, 1);
  assert.equal(asset.shapes.length, 2);
  assert.deepEqual(asset.staticMeshConversion, {
    status: 'blocked-particle-only',
    renderablePrimitiveCount: 0,
    renderableTriangleCount: 0,
    renderableVertexCount: 0,
    skippedShapeCount: 2,
    archivedModelJsonExists: false,
  });

  assert.deepEqual(
    asset.shapes.map((shape) => ({
      blockIndex: shape.blockIndex,
      type: shape.type,
      name: shape.name,
      flags: shape.flags,
      dataBlockIndex: shape.dataBlockIndex,
      geometryType: shape.geometryType,
      vertexCount: shape.vertexCount,
      triangleCount: shape.triangleCount,
      hasNormals: shape.hasNormals,
      uvSetCount: shape.uvSetCount,
      hasBaseTexture: shape.hasBaseTexture,
      baseTexture: shape.baseTexture,
      staticPrimitiveEligible: shape.staticPrimitiveEligible,
      exclusionReason: shape.exclusionReason,
      role: shape.role,
    })),
    [
      {
        blockIndex: 8,
        type: 'NiTriShape',
        name: 'Plane',
        flags: 132,
        dataBlockIndex: 10,
        geometryType: 'NiTriShapeData',
        vertexCount: 4,
        triangleCount: 2,
        hasNormals: true,
        uvSetCount: 0,
        hasBaseTexture: false,
        baseTexture: null,
        staticPrimitiveEligible: false,
        exclusionReason: 'no-base-texture',
        role: 'collision-candidate-diagnostic-only',
      },
      {
        blockIndex: 16,
        type: 'NiRotatingParticles',
        name: 'Blizzard',
        flags: 148,
        dataBlockIndex: 23,
        geometryType: 'NiRotatingParticlesData',
        vertexCount: 8060,
        triangleCount: 0,
        hasNormals: false,
        uvSetCount: 0,
        hasBaseTexture: true,
        baseTexture: 'portal_1_00.png',
        staticPrimitiveEligible: false,
        exclusionReason: 'no-valid-triangles',
        role: 'particle-shape',
      },
    ],
  );
  assert.deepEqual(asset.visibility.collisionCandidateBlockIndexes, [8]);
  assert.equal(asset.visibility.collisionCandidateShapeCount, 1);
  assert.equal(
    asset.shapes[0].role,
    'collision-candidate-diagnostic-only',
  );

  assert.deepEqual(asset.particleSystem, {
    shapeBlockIndex: 16,
    dataBlockIndex: 23,
    controllerBlockIndex: 17,
    slotCount: 8060,
    activeParticleCount: 1279,
    particleRadius: 13.5,
    boundingSphere: {
      valid: true,
      center: [
        0.12529802322387695,
        -0.05941799655556679,
        -481.944580078125,
      ],
      radius: 1225.5916748046875,
    },
    positions: { floatCount: 24180, invalidCount: 0 },
    sizes: {
      present: true,
      count: 8060,
      nonUnitCount: 266,
      nonFiniteCount: 0,
    },
    rotations: {
      present: true,
      floatCount: 32240,
      quaternionCount: 8060,
      nonIdentityQuaternionCount: 0,
      nonFiniteCount: 0,
    },
    flags: 148,
    runtimeStatus: 'open',
  });

  assert.equal(controller.blockIndex, 17);
  assert.equal(controller.rawBlockBytes, 322_584);
  assert.equal(controller.tokenLengthBytes, 26);
  assert.equal(controller.payloadOffset, 1_693);
  assert.equal(controller.payloadBytes, 322_554);
  assert.equal(
    controller.payloadSha256,
    PORTAL1_PARTICLE_CONTROLLER_PINS.payloadSha256,
  );
  assert.deepEqual(controller.header, {
    nextControllerRef: -1,
    flags: 8,
    frequency: 1,
    phase: 0,
    startTime: 0,
    endTime: 16.666667938232422,
    targetRef: 16,
  });
  assert.deepEqual(controller.tail, {
    offset: 26,
    bytes: 322_528,
    sha256:
      '883a7f6d25f5b01b0806cc1627f0feeead1cf424c05dc4c664234bc9d64f3d1b',
  });
  assert.deepEqual(controller.preState, {
    offset: 26,
    bytes: 111,
    sha256:
      '6ff3718cedc0d6faa389cd32fd510442ecb7965207bd95c2c3b49890f6eda57c',
    semantics: 'opaque-candidate-prefix-not-decoded',
  });
  assert.deepEqual(controller.stateHeader, {
    offset: 137,
    bytes: 4,
    slotCount: 8060,
    activeCount: 1279,
    activeCountWithinSlots: true,
  });

  assert.deepEqual(
    {
      offset: controller.records.offset,
      bytes: controller.records.bytes,
      count: controller.records.count,
      regionBytes: controller.records.regionBytes,
      regionSha256: controller.records.regionSha256,
      matchingSlotIndexCount:
        controller.records.matchingSlotIndexCount,
      consecutiveSlotIndexPrefix:
        controller.records.consecutiveSlotIndexPrefix,
      uniqueSlotIndexCount:
        controller.records.uniqueSlotIndexCount,
      nonzeroRecordCount: controller.records.nonzeroRecordCount,
      zeroRecordCount: controller.records.zeroRecordCount,
      zeroSuffixStartIndex:
        controller.records.zeroSuffixStartIndex,
      hasContiguousZeroSuffix:
        controller.records.hasContiguousZeroSuffix,
      vectorCandidate: controller.records.vectorCandidate,
      flagsFieldObservation:
        controller.records.flagsFieldObservation,
      semantics: controller.records.semantics,
    },
    {
      offset: 141,
      bytes: 40,
      count: 8060,
      regionBytes: 322_400,
      regionSha256:
        '3877e04f5826a36aa8cf8120f885bdae433af46edbd66cec2e9a9c3894d1196a',
      matchingSlotIndexCount: 1315,
      consecutiveSlotIndexPrefix: 1315,
      uniqueSlotIndexCount: 1315,
      nonzeroRecordCount: 1315,
      zeroRecordCount: 6745,
      zeroSuffixStartIndex: 1315,
      hasContiguousZeroSuffix: true,
      vectorCandidate: {
        evaluatedRecordCount: 1315,
        unitLengthRecordCount: 1315,
        minLength: 1,
        maxLength: 1,
      },
      flagsFieldObservation: {
        zeroFlagsPrefixCount: 1279,
        nonzeroFlagsRecordCount: 36,
        reservedNonZeroRecordCount: 0,
        activeCount: 1279,
        relation:
          'prefix-count-correlation-candidate-not-proven-active-mask',
      },
      semantics:
        'candidate-layout-not-full-particle-simulator',
    },
  );
  assert.equal(
    controller.records.firstRecord.sha256,
    '30829aa7640af3152ed6b9f232713f8dbb42482d402259b7e2c23c4be8e95d8d',
  );
  assert.equal(
    controller.records.firstRecordHex,
    '29d994b7c4919e1f05f84ac30000803f0000000000000000535a634049018f400000000000000000',
  );
  assert.equal(
    controller.closestInitialPositionCandidate.slotIndex,
    1100,
  );
  assert.equal(
    controller.closestInitialPositionCandidate.maxAbsDifference,
    68.73531341552734,
  );
  assert.equal(
    controller.closestInitialPositionCandidate
      .matchingSemanticsEstablished,
    false,
  );
  assert.deepEqual(controller.trailing, {
    offset: 322_541,
    bytes: 13,
    sha256:
      'ec8f9299c91bdd0f38c397ddf4ac7cf95b4dbc06ffb954c7443abdac57666264',
    hex: 'ffffffff12000000ffffffff01',
  });

  assert.deepEqual(growFade, {
    blockIndex: 18,
    type: 'NiParticleGrowFade',
    parsedByNifParser: false,
    rawBlockBytes: 38,
    tokenLengthBytes: 18,
    payloadOffset: 324_269,
    payloadBytes: 16,
    payloadSha256: PORTAL1_GROWFADE_PINS.payloadSha256,
    headerBytes: 16,
    header: {
      nextControllerRef: -1,
      targetRef: 17,
      grow: 0.3333333432674408,
      fade: 0.3333333432674408,
    },
    trailing: {
      bytes: 0,
      sha256:
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      hex: '',
    },
    staticTargetMatchesController: true,
    semantics:
      'static-fields-only-units-formula-clamp-ordering-open',
    runtimeStatus: 'open',
  });

  assert.deepEqual(asset.presentation.texturing.baseSlot, {
    slot: 'base',
    sourceRef: 20,
    clampMode: 3,
    filterMode: 2,
    uvSet: 0,
  });
  assert.equal(
    asset.presentation.sourceTexture.sourceFileName,
    'portal_1_00.dds',
  );
  assert.equal(asset.presentation.sourceTexture.externalPng, 'portal_1_00.png');
  assert.equal(asset.presentation.sourceTexture.pixelDataRef, -1);
  assert.deepEqual(asset.animation, {
    staticKinds: [
      'NiParticleSystemController/NiRotatingParticlesData',
      'NiParticleGrowFade',
    ],
    keyframeDataCount: 0,
    flipControllerCount: 0,
    morphControllerCount: 0,
    uvControllerCount: 0,
    pixelDataCount: 0,
    staticControllerReferences: [
      {
        blockIndex: 18,
        targetRef: 17,
        nextControllerRef: -1,
      },
      {
        blockIndex: 17,
        targetRef: 16,
        nextControllerRef: -1,
      },
    ],
    runtimePlaybackObserved: null,
    runtimeStatus: 'open',
  });

  assert.deepEqual(asset.presentation.alphaProperty, {
    blockIndex: 21,
    flags: 4109,
    threshold: 0,
    decoded: {
      blend: true,
      sourceBlend: 6,
      destinationBlend: 0,
      test: false,
      testFunction: 4,
      noSorter: false,
    },
  });
  assert.equal(asset.presentation.material.alphaFloat32, 0.800000011920929);
  assert.equal(asset.presentation.runtimeBlendSortingStatus, 'open');

  assert.deepEqual(contract.runtimeStatus, {
    particlePlayback: { status: 'open', observed: null },
    growFade: { status: 'open', observed: null },
    visibility: {
      status: 'open',
      observed: null,
      currentWebVisibleGates: 0,
      currentWebRenderDataGates: 0,
    },
    authoritativeCollision: {
      status: 'open',
      observed: null,
      collisionCandidateBlockIndexes: [8],
      authority: 'candidate-diagnostic-only-not-runtime-collision',
    },
    eventBinding: {
      status: 'open',
      observed: null,
      eventTableActiveRows: 0,
      contentEventIdZeroRows: 16629,
      objectEventIdZeroRows: 32069,
      perGateBinding: null,
    },
    onlineLanding: {
      status: 'open',
      observed: null,
      rngSeed: null,
      sampleTrace: null,
    },
    alphaBlendingSorting: { status: 'open', observed: null },
    authoritativePlacement: {
      status: 'open',
      observed: null,
      candidateGateCodes: ['G09', 'G15', 'G19', 'G24'],
    },
  });
  assert.equal(asset.visibility.originalRuntimeVisibility, null);
  assert.equal(asset.visibility.runtimeVisibilityStatus, 'open');

  const direct = contract.directGateEvidence.gates;
  assert.equal(direct.length, 4);
  assert.deepEqual(
    direct.map((gate) => ({
      gateCode: gate.gateCode,
      zoneId: gate.zoneId,
      destinationZoneId: gate.destinationZoneId,
      routeZpid: gate.routeZpid,
      tobKey: gate.tobKey,
      rawRecordSha256: gate.rawRecord.sha256,
      type: gate.rawRecord.type,
      typeId: gate.rawRecord.typeId,
      flags: gate.rawRecord.flags,
      noconvertId: gate.noconvert.id,
      noconvertFileName: gate.noconvert.fileName,
      modelId: gate.noconvert.modelId,
      modernLocal: gate.placementCandidate.modernLocal,
      elevationWorld:
        gate.placementCandidate.elevationCandidate.valueWorld,
      derivedTransform:
        gate.placementCandidate.derivedTransform,
      triggerBoxCenter:
        gate.placementCandidate.triggerBoxCenter,
      triggerBoxCenterDelta:
        gate.placementCandidate.triggerBoxCenterDelta,
      admissionDecision:
        gate.placementCandidate.admissionDecision,
      authoritativeOriginGrounding:
        gate.placementCandidate.authoritativeOriginGrounding,
      e145ReferenceMatched: gate.e145ReferenceMatched,
    })),
    PORTAL1_DIRECT_GATE_PINS.map((entry) => ({
      gateCode: entry.gateCode,
      zoneId: entry.zoneId,
      destinationZoneId: entry.destinationZoneId,
      routeZpid: entry.routeZpid,
      tobKey: entry.tobKey,
      rawRecordSha256: entry.rawRecordSha256,
      type: 6,
      typeId: 3,
      flags: 0,
      noconvertId: 3,
      noconvertFileName: 'portal_1.NIF',
      modelId: 'portal_1',
      modernLocal: { ...entry.modernLocal },
      elevationWorld: entry.elevationWorld,
      derivedTransform: {
        yawRadians: entry.yawRadians,
        scale: entry.scale,
        footprintRadiusClient: entry.footprintRadiusClient,
        footprintRadiusWorld: entry.footprintRadiusWorld,
      },
      triggerBoxCenter: { ...entry.triggerBoxCenter },
      triggerBoxCenterDelta: { ...entry.triggerBoxCenterDelta },
      admissionDecision: 'blocked',
      authoritativeOriginGrounding: false,
      e145ReferenceMatched: true,
    })),
  );
  for (const gate of direct) {
    assert.equal(
      gate.placementCandidate.status,
      'static-candidate-only-not-admitted',
    );
    assert.equal(
      gate.placementCandidate.elevationCandidate
        .authoritativeGrounding,
      false,
    );
  }

  assert.deepEqual(
    {
      totalGates: contract.gateClassification.totalGates,
      directGates: contract.gateClassification.directGates,
      heuristicGates: contract.gateClassification.heuristicGates,
      noEvidenceGates: contract.gateClassification.noEvidenceGates,
      unclosedDirectGates:
        contract.gateClassification.unclosedDirectGates,
      directGateCodes: contract.gateClassification.directGateCodes,
      heuristicGateCodes:
        contract.gateClassification.heuristicGateCodes,
      noEvidenceCount:
        contract.gateClassification.noEvidenceGateCodes.length,
    },
    {
      totalGates: 36,
      directGates: 4,
      heuristicGates: 6,
      noEvidenceGates: 26,
      unclosedDirectGates: 32,
      directGateCodes: ['G09', 'G15', 'G19', 'G24'],
      heuristicGateCodes: [
        'G01',
        'G06',
        'G12',
        'G16',
        'G21',
        'G25',
      ],
      noEvidenceCount: 26,
    },
  );
  assert.deepEqual(contract.gateClassification.currentWeb, {
    visibleGates: 0,
    visibleInWorldGates: 0,
    renderDataGates: 0,
    resolvedModelCounts: {
      es_portal: 6,
      ge_portal: 30,
    },
    directModelMismatchCount: 4,
  });

  assert.equal(contract.e145CrossCheck.status, 'matched');
  assert.deepEqual(contract.e145CrossCheck.mismatches, []);
  assert.equal(
    contract.e145CrossCheck.reference.sha256,
    PORTAL1_E145_EVIDENCE_PINS.sha256,
  );

  assert.equal(contract.residuals.length, 14);
  assert.deepEqual(
    contract.residuals.map((entry) => entry.id),
    PORTAL1_PARTICLE_RESIDUAL_SPECS.map((entry) => entry.id),
  );
  assert.equal(contract.runtimeExecutionClaim, false);
  assert.equal(
    asset.staticMeshConversion.renderablePrimitiveCount,
    0,
  );
  assert.ok(
    contract.residuals.some(
      (entry) => entry.code
        === PORTAL1_PARTICLE_BLOCKERS.STATE_LAYOUT_CANDIDATE,
    ),
  );

  assert.deepEqual(blockerRegister.decision, {
    directGates: ['G09', 'G15', 'G19', 'G24'],
    allowedVisibleGates: [],
    allowedModelFetches: [],
    allowedPortal1RuntimeLoads: [],
    allowedParticlePlayback: false,
    allowedAuthoritativeCollision: false,
    allowedEventBinding: false,
    allowedOnlineLanding: false,
  });
  assert.equal(blockerRegister.runtimeExecutionClaim, false);
  assert.equal(blockerRegister.blockers.length, 14);
  assert.equal(
    blockerRegister.staticAsset.renderablePrimitiveCount,
    0,
  );

  assert.equal(manifest.selfExcluded, MANIFEST_FILE);
  assert.equal(manifest.outputsExcludeManifestHash, true);
  assert.equal(
    manifest.files.some((entry) => entry.path === MANIFEST_FILE),
    false,
  );
  assert.equal(manifest.files.length, 3);
  assert.deepEqual(
    manifest.files.map((entry) => entry.path),
    [...CONTENT_FILES].sort((left, right) => left.localeCompare(right)),
  );
  for (const expected of manifest.files) {
    const buffer = contentFiles.get(expected.path);
    assert.ok(buffer, `missing content file ${expected.path}`);
    const actual = fileIdentity(expected.path, buffer);
    assert.equal(actual.bytes, expected.bytes);
    assert.equal(actual.lines, expected.lines);
    assert.equal(actual.sha256, expected.sha256);
  }
  assert.equal(RF_W040_ASSERTION_NAMES.length, 20);
  return RF_W040_ASSERTION_NAMES.map((name) => ({
    id: name,
    status: 'passed',
  }));
}

function renderReportMarkdown(contract, blockerRegister) {
  const asset = contract.portal1Asset;
  const controller = asset.controller;
  const growFade = asset.growFade;
  const direct = contract.directGateEvidence.gates;
  const classification = contract.gateClassification;
  const lines = [
    '# RF-W040 `portal_1` 粒子与 GrowFade 原版语义首切片',
    '',
    `- 生成时间：\`${contract.generatedAt}\``,
    `- 工作项 / Issue：\`${contract.workItem}\` / \`${contract.issue}\``,
    `- 状态：\`${contract.status}\`（**shadow contract only，不是 live 1:1**）`,
    `- 运行态执行声明：\`${contract.runtimeExecutionClaim}\``,
    `- 产品接线：\`${contract.runtimeWiringStatus}\``,
    '- 边界：本切片只新增独立合同模块、测试、QA、verifier、四件输出与报告；未修改产品运行时、E145 冻结输入、共享索引、版本、Git 或数据库。',
    '',
    '## 证据总览',
    '',
    '| 项目 | 数值 |',
    '| --- | ---: |',
    `| NIF blocks / static shapes | ${asset.nif.blockCount} / ${asset.shapes.length} |`,
    `| static renderable primitive / triangle / vertex | ${asset.staticMeshConversion.renderablePrimitiveCount} / ${asset.staticMeshConversion.renderableTriangleCount} / ${asset.staticMeshConversion.renderableVertexCount} |`,
    `| particle slots / active | ${asset.particleSystem.slotCount} / ${asset.particleSystem.activeParticleCount} |`,
    `| particle radius / sizes / quaternion rotations | ${asset.particleSystem.particleRadius} / ${asset.particleSystem.sizes.count} / ${asset.particleSystem.rotations.quaternionCount} |`,
    `| controller payload bytes / records | ${controller.payloadBytes} / ${controller.records.count} |`,
    `| nonzero / zero-suffix candidate records | ${controller.records.nonzeroRecordCount} / ${controller.records.zeroRecordCount} |`,
    `| GrowFade grow / fade | ${growFade.header.grow} / ${growFade.header.fade} |`,
    `| direct / heuristic / no-evidence / unclosed-direct | ${classification.directGates} / ${classification.heuristicGates} / ${classification.noEvidenceGates} / ${classification.unclosedDirectGates} |`,
    `| current Web visible / renderData / model mismatch | ${classification.currentWeb.visibleGates} / ${classification.currentWeb.renderDataGates} / ${classification.currentWeb.directModelMismatchCount} |`,
    '',
    '## 原始资产与静态边界',
    '',
    `- \`portal_1.nif\`：${asset.nif.bytes} B，SHA-256 \`${asset.nif.sha256}\`，${asset.nif.blockCount} blocks，root ${asset.nif.rootIndex}，footer ${asset.nif.footer.offset}/${asset.nif.footer.byteLength} B。`,
    `- \`portal_1_00.png\`：${asset.texture.width}×${asset.texture.height} RGBA/${asset.texture.bitDepth}-bit，${asset.texture.bytes} B，SHA-256 \`${asset.texture.sha256}\`。`,
    '- block 8 `NiTriShape`/`NiTriShapeData`：4 vertices / 2 triangles，有 normals、无 UV、无 base texture；只属碰撞候选诊断，不计入 renderable。',
    '- block 16 `NiRotatingParticles`/block 23 `NiRotatingParticlesData`：8060 vertices、0 triangles、无 normals/UV，纹理通过 block 19 base slot → block 20 `portal_1_00.dds` → 归档 PNG `portal_1_00.png`。',
    `- 粒子数组：sizes ${asset.particleSystem.sizes.count} 项（${asset.particleSystem.sizes.nonUnitCount} 项非 1）；rotations ${asset.particleSystem.rotations.quaternionCount} 组（非 identity ${asset.particleSystem.rotations.nonIdentityQuaternionCount} 组）；两者均 finite。`,
    '- 静态转换保持 `0` renderable primitive/triangle/vertex；`models/portal_1.json` 不存在，未用 collision plane 或 procedure fallback 冒充可见模型。',
    '',
    '## Controller block 17',
    '',
    `- 原始 block：offset ${PORTAL1_PARTICLE_CONTROLLER_PINS.rawBlockOffset}，${controller.rawBlockBytes} B；token length ${controller.tokenLengthBytes} B；payload offset ${controller.payloadOffset}，${controller.payloadBytes} B，SHA-256 \`${controller.payloadSha256}\`。`,
    `- 26 B header：next=${controller.header.nextControllerRef}，flags=${controller.header.flags}，frequency=${controller.header.frequency}，phase=${controller.header.phase}，start=${controller.header.startTime}，end=${controller.header.endTime}，target=${controller.header.targetRef}。`,
    `- 111 B pre-state：offset ${controller.preState.offset}，SHA-256 \`${controller.preState.sha256}\`；字段语义仍是 opaque candidate，未反推。`,
    `- 4 B state header：offset ${controller.stateHeader.offset}，slotCount=${controller.stateHeader.slotCount}，activeCount=${controller.stateHeader.activeCount}。`,
    `- 40 B candidate records：offset ${controller.records.offset}，${controller.records.count} 条，region SHA-256 \`${controller.records.regionSha256}\`；first SHA-256 \`${controller.records.firstRecord.sha256}\`。`,
    `- 非零记录 ${controller.records.nonzeroRecordCount} 条、零后缀 ${controller.records.zeroRecordCount} 条（从 slot ${controller.records.zeroSuffixStartIndex} 起）；slotIndex 连续前缀 ${controller.records.consecutiveSlotIndexPrefix}。`,
    `- flags/active 静态相关：前 ${controller.records.flagsFieldObservation.zeroFlagsPrefixCount} 条 flags=0，其后 ${controller.records.flagsFieldObservation.nonzeroFlagsRecordCount} 条 flags 非 0；这只是前缀计数相关候选，不是 active mask 语义证明。`,
    `- 非零记录 vectorCandidate 长度均为 1（${controller.records.vectorCandidate.unitLengthRecordCount}/${controller.records.vectorCandidate.evaluatedRecordCount}）；该事实不闭合其运动学含义。`,
    `- E145 \`initialPositionCorrelation\` 实际是 active 槽内最大分量绝对差的**最小值**：slot ${controller.closestInitialPositionCandidate.slotIndex}，${controller.closestInitialPositionCandidate.maxAbsDifference}（rounded ${controller.closestInitialPositionCandidate.roundedMaxAbsDifference}）。距离仍显著非零，不能当作初始位置吻合或 40 B 布局证明。`,
    `- 13 B trailing：offset ${controller.trailing.offset}，hex \`${controller.trailing.hex}\`，SHA-256 \`${controller.trailing.sha256}\`；字段语义 open。`,
    '',
    '## GrowFade block 18',
    '',
    `- 原始 block：offset ${PORTAL1_GROWFADE_PINS.rawBlockOffset}，${growFade.rawBlockBytes} B；token ${growFade.tokenLengthBytes} B；payload offset ${growFade.payloadOffset}，${growFade.payloadBytes} B，SHA-256 \`${growFade.payloadSha256}\`。`,
    `- header：nextControllerRef=${growFade.header.nextControllerRef}，targetRef=${growFade.header.targetRef}，grow=${growFade.header.grow}，fade=${growFade.header.fade}，trailing=${growFade.trailing.bytes} B。`,
    '- 静态引用闭合为 GrowFade(18) → controller(17) → shape(16)；单位、公式、归一化/夹取、死亡关系与多 controller 顺序仍 open。',
    '',
    '## 呈现与混合静态事实',
    '',
    `- block 21 \`NiAlphaProperty\`：flags ${asset.presentation.alphaProperty.flags}，blend=${asset.presentation.alphaProperty.decoded.blend}，source=${asset.presentation.alphaProperty.decoded.sourceBlend}，dest=${asset.presentation.alphaProperty.decoded.destinationBlend}，noSorter=${asset.presentation.alphaProperty.decoded.noSorter}。`,
    `- block 22 material alpha=${asset.presentation.material.alphaFloat32}（rounded ${asset.presentation.material.alphaRounded}）；block 19 applyMode=${asset.presentation.texturing.applyMode}；NiZBufferProperty=${asset.presentation.zBufferPropertyCount}。`,
    '- 以上仅是静态字段；运行态 alpha 方程、深度写入、混合顺序与排序仍 open，不能据此接产品渲染。',
    '',
    '## 4 Direct 门原始 TOB 与 placement 候选',
    '',
    '| Gate | 路由 | ZPID | TOB raw | modern local x/y | scale / yaw | trigger center Δ | 结论 |',
    '| --- | --- | ---: | --- | --- | --- | --- | --- |',
    ...direct.map((gate) => {
      const placement = gate.placementCandidate;
      return `| ${gate.gateCode} | ${gate.zoneId}→${gate.destinationZoneId} | ${gate.routeZpid} | \`${gate.tobKey}\` / \`${gate.rawRecord.sha256.slice(0, 12)}…\` | ${placement.modernLocal.x}, ${placement.modernLocal.y} | ${placement.derivedTransform.scale} / ${placement.derivedTransform.yawRadians} | ${placement.triggerBoxCenterDelta.x}, ${placement.triggerBoxCenterDelta.y} | \`blocked\` |`;
    }),
    '',
    '- 4 条均为 raw TOB `type=6 / typeId=3 / flags=0`，经 E145 的 active ZoningPoint 与 noconvert `3 → portal_1.NIF` 对账；trigger center Δ 定义为 `modernLocal − triggerCenter`。',
    '- `client/20 − bounds.min`、`elevation/20`、scale/yaw/boundExtent 仅作为 placement candidate；模型 origin、归一化、轴向与权威接地未闭合。',
    '',
    '## 36 门分层与运行态边界',
    '',
    `- direct ${classification.directGates}：${classification.directGateCodes.join('、')}；heuristic ${classification.heuristicGates}：${classification.heuristicGateCodes.join('、')}；no-evidence ${classification.noEvidenceGates}；unclosed-direct ${classification.unclosedDirectGates}。`,
    `- 当前 Web：visible ${classification.currentWeb.visibleGates}、visibleInWorld ${classification.currentWeb.visibleInWorldGates}、renderData ${classification.currentWeb.renderDataGates}；解析为 es_portal ${classification.currentWeb.resolvedModelCounts.es_portal} / ge_portal ${classification.currentWeb.resolvedModelCounts.ge_portal}；4 direct 均仍误解析为 \`ge_portal\`。`,
    '- 允许可见门、模型请求、portal_1 runtime load、粒子播放、权威碰撞、逐门 Event、在线落点全部为空/关闭/open。',
    '- Event 表 0 行、content 16629 行与 objects 32069 行 EventID 全 0；28 B eventmsg 链只属静态调用证据，不代表逐门 pump 或触发。',
    '',
    '## Residual / Blocker 清单',
    '',
    '| ID | Code | 范围 | 说明 |',
    '| --- | --- | --- | --- |',
    ...blockerRegister.blockers.map((entry) => (
      `| ${entry.id} | \`${entry.code}\` | ${entry.scope} | ${entry.summary} |`
    )),
    '',
    '## E145 对账与复验',
    '',
    `- E145 交叉校验：\`${contract.e145CrossCheck.status}\`，${contract.e145CrossCheck.checkedAreas.length} 个检查域、0 mismatch；证据 SHA-256 \`${contract.e145CrossCheck.reference.sha256}\`。`,
    `- Residual 对齐：\`portal1Asset.blockerCodes\`、\`contract.residuals\` 与 blocker register 均为 ${contract.residuals.length}/${blockerRegister.blockers.length} 且逐项一致。`,
    '- 负例说明：本次 Windows 复验中，普通文件 symlink 分支因创建权限 `EPERM` 按测试设计跳过；输出目录 junction 与条目级目录 junction 已验证同一 `non-regular-entry` / `symbolicLink` 失败闭合路径。',
    '',
    '```powershell',
    'node --check src/portal1-particle-contract.js',
    'node --check scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs',
    'node --test test/rf-w040-portal1-particle-growfade-semantics.test.js',
    'node scripts/qa-rf-w040-portal1-particle-growfade-semantics.mjs --write',
    'node scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function createRfW040Bundle({ contract = null } = {}) {
  const liveContract = contract ?? loadPortal1ParticleContract();
  assertPortal1ParticleContractInvariants(liveContract);
  const blockerRegister = buildPortal1BlockerRegister(liveContract, {
    outputArtifactNames: RF_W040_VERIFIER_ARTIFACT_NAMES,
  });
  const report = renderReportMarkdown(liveContract, blockerRegister);
  const contentFiles = new Map([
    [BLOCKERS_FILE, Buffer.from(stableJson(blockerRegister), 'utf8')],
    [CONTRACT_FILE, Buffer.from(stableJson(liveContract), 'utf8')],
    [REPORT_FILE, Buffer.from(report, 'utf8')],
  ]);
  const files = [...CONTENT_FILES]
    .sort((left, right) => left.localeCompare(right))
    .map((name) => fileIdentity(name, contentFiles.get(name)));
  const manifest = {
    schema: RF_W040_MANIFEST_SCHEMA,
    schemaVersion: 1,
    generatedAt: RF_W040_VERIFIER_GENERATED_AT,
    workItem: RF_W040_VERIFIER_WORK_ITEM,
    issue: RF_W040_VERIFIER_ISSUE,
    status: 'shadow-contract-verified-runtime-blocked',
    runtimeExecutionClaim: false,
    exactFileSet: [...RF_W040_VERIFIER_ARTIFACT_NAMES].sort(
      (left, right) => left.localeCompare(right),
    ),
    selfExcluded: MANIFEST_FILE,
    outputsExcludeManifestHash: true,
    files,
    summary: {
      ...liveContract.summary,
      allowedVisibleGates: 0,
      allowedModelFetches: 0,
      assertionsPassed: RF_W040_ASSERTION_NAMES.length,
      assertionsFailed: 0,
      residualCount: blockerRegister.blockers.length,
    },
    assertions: RF_W040_ASSERTION_NAMES.map((id) => ({
      id,
      status: 'passed',
    })),
    inputs: {
      e145Evidence: {
        evidencePath:
          liveContract.e145CrossCheck.reference.evidencePath,
        schema: liveContract.e145CrossCheck.reference.schema,
        evidenceId: liveContract.e145CrossCheck.reference.evidenceId,
        issue: liveContract.e145CrossCheck.reference.issue,
        round: liveContract.e145CrossCheck.reference.round,
        bytes: liveContract.e145CrossCheck.reference.bytes,
        sha256: liveContract.e145CrossCheck.reference.sha256,
        summary: liveContract.e145CrossCheck.reference.summary,
      },
      portal1: {
        modelId: PORTAL1_PARTICLE_ASSET_PINS.modelId,
        nifBytes: PORTAL1_PARTICLE_ASSET_PINS.nif.bytes,
        nifSha256: PORTAL1_PARTICLE_ASSET_PINS.nif.sha256,
        textureBytes: PORTAL1_PARTICLE_ASSET_PINS.texture.bytes,
        textureSha256: PORTAL1_PARTICLE_ASSET_PINS.texture.sha256,
      },
      controller: {
        blockIndex: PORTAL1_PARTICLE_CONTROLLER_PINS.blockIndex,
        payloadBytes:
          PORTAL1_PARTICLE_CONTROLLER_PINS.payloadBytes,
        payloadSha256:
          PORTAL1_PARTICLE_CONTROLLER_PINS.payloadSha256,
        recordCount:
          PORTAL1_PARTICLE_CONTROLLER_PINS.recordCount,
        nonzeroRecordCount:
          PORTAL1_PARTICLE_CONTROLLER_PINS.nonzeroRecordCount,
      },
      growFade: {
        blockIndex: PORTAL1_GROWFADE_PINS.blockIndex,
        targetRef: PORTAL1_GROWFADE_PINS.header.targetRef,
        grow: PORTAL1_GROWFADE_PINS.header.grow,
        fade: PORTAL1_GROWFADE_PINS.header.fade,
        payloadSha256: PORTAL1_GROWFADE_PINS.payloadSha256,
      },
      directBindingPins: PORTAL1_DIRECT_GATE_PINS.map((entry) => ({
        gateCode: entry.gateCode,
        tobKey: entry.tobKey,
        rawRecordSha256: entry.rawRecordSha256,
      })),
    },
    deliverables: {
      module: 'gayax-web/src/portal1-particle-contract.js',
      verifier: RF_W040_SCRIPT_RELATIVE_PATH,
      test: RF_W040_TEST_RELATIVE_PATH,
      qa: RF_W040_QA_RELATIVE_PATH,
      report: RF_W040_REPORT_RELATIVE_PATH,
      runReport: `${RF_W040_OUTPUT_DIRECTORY_RELATIVE}/report.md`,
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: RF_W040_VERIFIER_GENERATED_AT,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingNewline: true,
      markdownLfOnly: true,
      manifestIncludesSelfHash: false,
      exactFileSet: [...RF_W040_VERIFIER_ARTIFACT_NAMES].sort(
        (left, right) => left.localeCompare(right),
      ),
      rejectsMissingEntries: true,
      rejectsExtraEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
      liveRecomputeAfterWrite: true,
    },
    readonlyBoundary: {
      productFilesModified: [],
      frozenBaselineFilesModified: [],
      sharedIndexOrVersionModified: false,
      databaseWritePerformed: false,
      gitWritePerformed: false,
      githubWritePerformed: false,
    },
    repro: {
      moduleCheck:
        'node --check src/portal1-particle-contract.js',
      check:
        'node --check scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs',
      test:
        'node --test test/rf-w040-portal1-particle-growfade-semantics.test.js',
      write:
        'node scripts/qa-rf-w040-portal1-particle-growfade-semantics.mjs --write',
      verify:
        'node scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs --verify',
    },
  };
  collectAssertions(
    liveContract,
    blockerRegister,
    manifest,
    contentFiles,
  );
  const manifestBuffer = Buffer.from(stableJson(manifest), 'utf8');
  const filesByPath = new Map([
    [BLOCKERS_FILE, contentFiles.get(BLOCKERS_FILE)],
    [CONTRACT_FILE, contentFiles.get(CONTRACT_FILE)],
    [REPORT_FILE, contentFiles.get(REPORT_FILE)],
    [MANIFEST_FILE, manifestBuffer],
  ]);
  assert.equal(filesByPath.size, RF_W040_VERIFIER_ARTIFACT_NAMES.length);
  assert.equal(
    manifestBuffer.toString('utf8').includes(sha256(manifestBuffer)),
    false,
  );
  return {
    contract: liveContract,
    blockerRegister,
    manifest,
    files: filesByPath,
  };
}

function mismatch(code, details = {}) {
  return { code, ...details };
}

function assertSame(mismatches, code, actual, expected, details = {}) {
  if (!isDeepStrictEqual(actual, expected)) {
    mismatches.push(mismatch(code, {
      actual,
      expected,
      ...details,
    }));
  }
}

export function inspectRfW040OutputDirectory(
  directory = RF_W040_OUTPUT_DIRECTORY,
  { allowMissing = false } = {},
) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        exists: false,
        mismatches: [],
        entries: [],
        buffers: new Map(),
      };
    }
    return {
      exists: false,
      mismatches: [
        mismatch(
          error?.code === 'ENOENT'
            ? 'output-directory-missing'
            : 'output-directory-unreadable',
          {
            path: directory,
            error: error?.code ?? null,
          },
        ),
      ],
      entries: [],
      buffers: new Map(),
    };
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      mismatches: [
        mismatch('output-directory-is-symlink-or-junction', {
          path: directory,
        }),
      ],
      entries: [],
      buffers: new Map(),
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      mismatches: [
        mismatch('output-path-is-not-directory', {
          path: directory,
        }),
      ],
      entries: [],
      buffers: new Map(),
    };
  }
  const entries = fs.readdirSync(directory, { withFileTypes: true })
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));
  const mismatches = [];
  assertSame(
    mismatches,
    'exact-file-set-mismatch',
    entries,
    [...RF_W040_VERIFIER_ARTIFACT_NAMES].sort(
      (left, right) => left.localeCompare(right),
    ),
  );
  const buffers = new Map();
  for (const name of entries) {
    const entryPath = path.join(directory, name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push(mismatch('non-regular-entry', {
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      }));
      continue;
    }
    buffers.set(name, fs.readFileSync(entryPath));
  }
  return {
    exists: true,
    mismatches,
    entries,
    buffers,
  };
}

export function verifyRfW040OutputDirectory(
  directory = RF_W040_OUTPUT_DIRECTORY,
  { bundle = createRfW040Bundle() } = {},
) {
  const inspected = inspectRfW040OutputDirectory(directory);
  const mismatches = [...inspected.mismatches];
  if (inspected.exists && inspected.entries.length > 0) {
    for (const name of RF_W040_VERIFIER_ARTIFACT_NAMES) {
      const actual = inspected.buffers.get(name);
      const expected = bundle.files.get(name);
      if (!actual) {
        mismatches.push(mismatch('artifact-file-missing', { name }));
        continue;
      }
      if (!expected) {
        mismatches.push(mismatch('bundle-file-missing', { name }));
        continue;
      }
      if (!actual.equals(expected)) {
        mismatches.push(mismatch('artifact-byte-mismatch', {
          name,
          actualSha256: sha256(actual),
          actualBytes: actual.length,
          expectedSha256: sha256(expected),
          expectedBytes: expected.length,
        }));
      }
    }
  }
  let diskManifest = null;
  const manifestBuffer = inspected.buffers.get(MANIFEST_FILE);
  if (manifestBuffer) {
    try {
      diskManifest = JSON.parse(manifestBuffer.toString('utf8'));
      assertSame(
        mismatches,
        'manifest-schema-mismatch',
        diskManifest.schema,
        RF_W040_MANIFEST_SCHEMA,
      );
      assertSame(
        mismatches,
        'manifest-exact-set-mismatch',
        diskManifest.exactFileSet,
        [...RF_W040_VERIFIER_ARTIFACT_NAMES].sort(
          (left, right) => left.localeCompare(right),
        ),
      );
      assertSame(
        mismatches,
        'manifest-self-hash-violation',
        diskManifest.files.some((entry) => entry.path === MANIFEST_FILE),
        false,
      );
      for (const expected of diskManifest.files ?? []) {
        const content = inspected.buffers.get(expected.path);
        if (!content) {
          mismatches.push(mismatch('manifest-listed-file-missing', {
            path: expected.path,
          }));
          continue;
        }
        assertSame(
          mismatches,
          'manifest-listed-file-sha-mismatch',
          sha256(content),
          expected.sha256,
          { path: expected.path },
        );
        assertSame(
          mismatches,
          'manifest-listed-file-bytes-mismatch',
          content.length,
          expected.bytes,
          { path: expected.path },
        );
      }
    } catch (error) {
      mismatches.push(mismatch('manifest-invalid-json', {
        message: error?.message ?? String(error),
      }));
    }
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    inspected,
    bundle,
    manifest: diskManifest,
  };
}

export function writeRfW040Artifacts(
  directory = RF_W040_OUTPUT_DIRECTORY,
  { bundle = createRfW040Bundle() } = {},
) {
  const before = inspectRfW040OutputDirectory(directory, {
    allowMissing: true,
  });
  const blockingBefore = before.mismatches.filter(
    (entry) => !['exact-file-set-mismatch'].includes(entry.code),
  );
  if (blockingBefore.length > 0) {
    throw new Error(JSON.stringify(blockingBefore));
  }
  const unexpectedBefore = before.entries.filter(
    (entry) => !RF_W040_VERIFIER_ARTIFACT_NAMES.includes(entry),
  );
  if (unexpectedBefore.length > 0) {
    throw new Error(
      `输出目录包含未知条目：${unexpectedBefore.join(', ')}`,
    );
  }
  if (!before.exists) {
    fs.mkdirSync(directory, { recursive: true });
  }
  for (const name of RF_W040_VERIFIER_ARTIFACT_NAMES) {
    const content = bundle.files.get(name);
    if (!content) throw new Error(`bundle missing ${name}`);
    fs.writeFileSync(path.join(directory, name), content);
  }
  const readback = verifyRfW040OutputDirectory(directory, { bundle });
  if (readback.status !== 'verified') {
    throw new Error(JSON.stringify(readback.mismatches));
  }
  return readback;
}

export function verifyRfW040RepositoryEvidence() {
  const bundle = createRfW040Bundle();
  const second = createRfW040Bundle({
    contract: structuredClone(bundle.contract),
  });
  const mismatches = [];
  for (const name of RF_W040_VERIFIER_ARTIFACT_NAMES) {
    if (!bundle.files.get(name).equals(second.files.get(name))) {
      mismatches.push(mismatch('deterministic-double-build-mismatch', {
        name,
      }));
    }
  }
  return {
    bundle,
    mismatches,
  };
}

export function parseRfW040VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs [--verify|--help]',
    '',
    '  --verify  只读复算 portal_1 粒子/GrowFade、4 direct TOB/E145 对账与 4 文件 exact-set',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify；任何额外文件、目录、符号链接/junction、缺失或篡改均 fail-closed。',
    '',
  ].join('\n');
}

export function runRfW040VerifierCli(
  argv = process.argv.slice(2),
  directory = RF_W040_OUTPUT_DIRECTORY,
) {
  let options;
  try {
    options = parseRfW040VerifierArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return { exitCode: 0, stdout: helpText(), stderr: '' };
  }
  try {
    const repository = verifyRfW040RepositoryEvidence();
    const readback = verifyRfW040OutputDirectory(directory, {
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
          '[verify-rf-w040-portal1-particle-growfade-semantics] verify-failed',
          `mismatches=${mismatches.length}`,
          `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
          JSON.stringify(mismatches),
          '',
        ].join('\n'),
      };
    }
    const manifestBuffer = readback.inspected.buffers.get(MANIFEST_FILE);
    const contract = repository.bundle.contract;
    return {
      exitCode: 0,
      stdout: [
        '[verify-rf-w040-portal1-particle-growfade-semantics] readback-match',
        `exactFiles=${RF_W040_VERIFIER_ARTIFACT_NAMES.length}`,
        'mismatches=0',
        `assertions=${RF_W040_ASSERTION_NAMES.length}/${RF_W040_ASSERTION_NAMES.length}`,
        `asset=${contract.portal1Asset.particleSystem.slotCount} slots/${contract.portal1Asset.particleSystem.activeParticleCount} active`,
        `controller=payload:${contract.portal1Asset.controller.payloadBytes},records:${contract.portal1Asset.controller.records.count},prefix:${contract.portal1Asset.controller.records.consecutiveSlotIndexPrefix}`,
        `growfade=grow:${contract.portal1Asset.growFade.header.grow}/fade:${contract.portal1Asset.growFade.header.fade}`,
        `gates=direct:${contract.gateClassification.directGates},heuristic:${contract.gateClassification.heuristicGates},noEvidence:${contract.gateClassification.noEvidenceGates},unclosed:${contract.gateClassification.unclosedDirectGates}`,
        `visible=${contract.gateClassification.currentWeb.visibleGates},renderData=${contract.gateClassification.currentWeb.renderDataGates}`,
        `e145=${contract.e145CrossCheck.status}`,
        `runtimeExecutionClaim=${contract.runtimeExecutionClaim}`,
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
        '[verify-rf-w040-portal1-particle-growfade-semantics] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW040VerifierCli();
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

