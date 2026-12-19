import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  PORTAL1_DIRECT_GATE_PINS,
  PORTAL1_E145_EVIDENCE_PINS,
  PORTAL1_GROWFADE_PINS,
  PORTAL1_HEURISTIC_GATE_PINS,
  PORTAL1_PARTICLE_ASSET_PINS,
  PORTAL1_PARTICLE_BLOCKERS,
  PORTAL1_PARTICLE_CONTROLLER_PINS,
  PORTAL1_PARTICLE_EXPECTED_COUNTS,
  PORTAL1_PARTICLE_RESIDUAL_SPECS,
  assertPortal1AssetInvariants,
  assertPortal1DirectRecordInvariants,
  assertPortal1DirectRecordsInvariants,
  assertPortal1ParticleContractInvariants,
  buildPortal1BlockerRegister,
  buildPortal1ParticleContract,
  comparePortal1InitialPositionCandidates,
  inspectPortal1ParticleAsset,
  loadE145PortalParticleReference,
  loadPortal1ParticleContract,
  parsePortal1GrowFadePayload,
  parsePortal1ParticleControllerPayload,
  parsePortal1ParticleStateRecord,
} from '../src/portal1-particle-contract.js';
import {
  parseRfW040QaArgs,
  runRfW040LiveAudit,
  runRfW040QaCli,
} from '../scripts/qa-rf-w040-portal1-particle-growfade-semantics.mjs';
import {
  RF_W040_ASSERTION_NAMES,
  RF_W040_MANIFEST_SCHEMA,
  RF_W040_VERIFIER_ARTIFACT_NAMES,
  createRfW040Bundle,
  inspectRfW040OutputDirectory,
  parseRfW040VerifierArgs,
  runRfW040VerifierCli,
  stableJson,
  verifyRfW040OutputDirectory,
  writeRfW040Artifacts,
} from '../scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const nifPath = path.resolve(
  webRoot,
  PORTAL1_PARTICLE_ASSET_PINS.nif.relativePath,
);

let liveBundle;
let liveContract;
let liveReference;
let temporaryRoots;

before(() => {
  liveBundle = createRfW040Bundle();
  liveContract = liveBundle.contract;
  liveReference = loadE145PortalParticleReference();
  temporaryRoots = [];
});

after(() => {
  for (const root of temporaryRoots) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

function makeTempDirectory(prefix) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temporaryRoots.push(root);
  return root;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function rawControllerPayload() {
  const buffer = fs.readFileSync(nifPath);
  return Buffer.from(
    buffer.subarray(
      PORTAL1_PARTICLE_CONTROLLER_PINS.payloadOffset,
      PORTAL1_PARTICLE_CONTROLLER_PINS.payloadOffset
        + PORTAL1_PARTICLE_CONTROLLER_PINS.payloadBytes,
    ),
  );
}

function rawGrowFadePayload() {
  const buffer = fs.readFileSync(nifPath);
  return Buffer.from(
    buffer.subarray(
      PORTAL1_GROWFADE_PINS.payloadOffset,
      PORTAL1_GROWFADE_PINS.payloadOffset
        + PORTAL1_GROWFADE_PINS.payloadBytes,
    ),
  );
}

function rebuildContract(overrides = {}) {
  return buildPortal1ParticleContract({
    asset: structuredClone(liveContract.portal1Asset),
    reference: structuredClone(liveReference),
    directGateRecords: structuredClone(
      liveContract.directGateEvidence.gates,
    ),
    ...overrides,
  });
}

function assertInvariantFailure(mutator, pattern = /不一致|非法|越界/) {
  const asset = structuredClone(liveContract.portal1Asset);
  mutator(asset);
  assert.throws(
    () => assertPortal1AssetInvariants(asset),
    pattern,
  );
}

test('RF-W040 精确静态事实：24 blocks、2 shapes、0 renderable 与 8060/1279 粒子', () => {
  const asset = liveContract.portal1Asset;
  assert.equal(liveContract.schema, 'gayax-portal1-particle-growfade-contract-v1');
  assert.equal(liveContract.workItem, 'RF-W040');
  assert.equal(liveContract.issue, '#123');
  assert.equal(liveContract.runtimeExecutionClaim, false);
  assert.equal(liveContract.productIntegrationApplied, false);
  assert.equal(liveContract.status, 'shadow-contract-ready-runtime-blocked');
  assert.equal(asset.runtimeExecutionClaim, false);
  assert.equal(asset.nif.bytes, 582_544);
  assert.equal(asset.nif.sha256, PORTAL1_PARTICLE_ASSET_PINS.nif.sha256);
  assert.deepEqual(inspectPortal1ParticleAsset(), asset);
  assert.equal(asset.nif.blockCount, 24);
  assert.equal(asset.nif.rootIndex, 0);
  assert.deepEqual(asset.nif.footer, {
    offset: 582_536,
    byteLength: 8,
    rootCount: 1,
    roots: [0],
  });
  assert.equal(asset.texture.bytes, 6_368);
  assert.equal(asset.texture.width, 64);
  assert.equal(asset.texture.height, 64);
  assert.equal(asset.texture.bitDepth, 8);
  assert.equal(asset.texture.colorType, 6);
  assert.equal(asset.texture.sha256, PORTAL1_PARTICLE_ASSET_PINS.texture.sha256);
  assert.equal(asset.shapes.length, 2);
  assert.equal(asset.typeCounts.NiTriShape, 1);
  assert.equal(asset.typeCounts.NiRotatingParticles, 1);
  assert.equal(asset.typeCounts.NiParticleSystemController, 1);
  assert.equal(asset.typeCounts.NiParticleGrowFade, 1);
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
      vertexCount: shape.vertexCount,
      triangleCount: shape.triangleCount,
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
        vertexCount: 4,
        triangleCount: 2,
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
        vertexCount: 8060,
        triangleCount: 0,
        hasBaseTexture: true,
        baseTexture: 'portal_1_00.png',
        staticPrimitiveEligible: false,
        exclusionReason: 'no-valid-triangles',
        role: 'particle-shape',
      },
    ],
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
  assert.deepEqual(asset.visibility, {
    originalRuntimeVisibility: null,
    runtimeVisibilityStatus: 'open',
    staticShapeBlockIndexes: [8, 16],
    staticShapeCount: 2,
    collisionCandidateBlockIndexes: [8],
    collisionCandidateShapeCount: 1,
    boundary:
      '静态 shape/flags/候选投影不等同原版逐帧 m_bAppCulled、对象实例状态或权威碰撞。',
  });
});

test('RF-W040 block 17 raw header/pre-state/state header 与 block 18 GrowFade 原始字节对账', () => {
  const payload = rawControllerPayload();
  assert.equal(sha256(payload), PORTAL1_PARTICLE_CONTROLLER_PINS.payloadSha256);
  assert.equal(payload.length, 322_554);
  const parsed = parsePortal1ParticleControllerPayload(payload, {
    expectedSlotCount: 8060,
    expectedActiveCount: 1279,
  });
  assert.deepEqual(parsed.header, {
    nextControllerRef: -1,
    flags: 8,
    frequency: 1,
    phase: 0,
    startTime: 0,
    endTime: 16.666667938232422,
    targetRef: 16,
  });
  assert.deepEqual(parsed.preState, {
    offset: 26,
    bytes: 111,
    sha256:
      '6ff3718cedc0d6faa389cd32fd510442ecb7965207bd95c2c3b49890f6eda57c',
    semantics: 'opaque-candidate-prefix-not-decoded',
  });
  assert.deepEqual(parsed.stateHeader, {
    offset: 137,
    bytes: 4,
    slotCount: 8060,
    activeCount: 1279,
    activeCountWithinSlots: true,
  });
  assert.equal(
    parsed.payloadSha256,
    liveContract.portal1Asset.controller.payloadSha256,
  );
  assert.deepEqual(
    parsed.records.firstRecord,
    liveContract.portal1Asset.controller.records.firstRecord,
  );
  assert.equal(
    parsed.records.firstRecordHex,
    PORTAL1_PARTICLE_CONTROLLER_PINS.firstRecordHex,
  );
  assert.equal(parsed.trailing.offset, 322_541);
  assert.equal(parsed.trailing.bytes, 13);
  assert.equal(
    parsed.trailing.sha256,
    PORTAL1_PARTICLE_CONTROLLER_PINS.trailingSha256,
  );
  assert.equal(parsed.trailing.hex, 'ffffffff12000000ffffffff01');

  const growFadePayload = rawGrowFadePayload();
  assert.equal(growFadePayload.length, 16);
  assert.equal(
    sha256(growFadePayload),
    PORTAL1_GROWFADE_PINS.payloadSha256,
  );
  const growFade = parsePortal1GrowFadePayload(growFadePayload);
  assert.deepEqual(growFade.header, {
    nextControllerRef: -1,
    targetRef: 17,
    grow: 0.3333333432674408,
    fade: 0.3333333432674408,
  });
  assert.deepEqual(growFade.trailing, {
    bytes: 0,
    sha256:
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    hex: '',
  });
  assert.equal(growFade.payloadBytes, 16);
  assert.equal(growFade.header.targetRef, 17);
  assert.equal(growFade.header.nextControllerRef, -1);
  assert.equal(growFadePayload.readUInt32LE(0), 0xffffffff);
});

test('RF-W040 40 B candidate 记录：1315 连续前缀、6745 零后缀与 closest 候选边界', () => {
  const payload = rawControllerPayload();
  const parsed = parsePortal1ParticleControllerPayload(payload);
  assert.equal(parsed.records.nonzeroRecordCount, 1315);
  assert.equal(parsed.records.zeroRecordCount, 6745);
  assert.equal(parsed.records.zeroSuffixStartIndex, 1315);
  assert.equal(parsed.records.hasContiguousZeroSuffix, true);
  assert.equal(parsed.records.matchingSlotIndexCount, 1315);
  assert.equal(parsed.records.consecutiveSlotIndexPrefix, 1315);
  assert.equal(parsed.records.uniqueSlotIndexCount, 1315);
  assert.deepEqual(parsed.records.vectorCandidate, {
    evaluatedRecordCount: 1315,
    unitLengthRecordCount: 1315,
    minLength: 1,
    maxLength: 1,
  });
  assert.deepEqual(parsed.records.flagsFieldObservation, {
    zeroFlagsPrefixCount: 1279,
    nonzeroFlagsRecordCount: 36,
    reservedNonZeroRecordCount: 0,
    activeCount: 1279,
    relation: 'prefix-count-correlation-candidate-not-proven-active-mask',
  });
  assert.equal(parsed.records.semantics, 'candidate-layout-not-full-particle-simulator');

  let independentlyNonZero = 0;
  let independentlyZero = 0;
  let independentlyUnit = 0;
  let independentlyFlagsNonZero = 0;
  for (let index = 0; index < 8060; index += 1) {
    const offset = 141 + index * 40;
    const raw = payload.subarray(offset, offset + 40);
    if (raw.every((byte) => byte === 0)) {
      independentlyZero += 1;
    } else {
      independentlyNonZero += 1;
      const length = Math.hypot(
        raw.readFloatLE(12),
        raw.readFloatLE(16),
        raw.readFloatLE(20),
      );
      if (Math.abs(length - 1) <= 1e-6) independentlyUnit += 1;
    }
    if (raw.readUInt32LE(32) !== 0) independentlyFlagsNonZero += 1;
  }
  assert.deepEqual(
    {
      independentlyNonZero,
      independentlyZero,
      independentlyUnit,
      independentlyFlagsNonZero,
    },
    {
      independentlyNonZero: 1315,
      independentlyZero: 6745,
      independentlyUnit: 1315,
      independentlyFlagsNonZero: 36,
    },
  );
  const first = parsePortal1ParticleStateRecord(
    payload.subarray(141, 181),
    { recordIndex: 0, slotCount: 8060 },
  );
  assert.equal(first.sha256, PORTAL1_PARTICLE_CONTROLLER_PINS.firstRecordSha256);
  assert.deepEqual(first.vectorCandidate, [1, 0, 0]);
  assert.equal(first.slotIndex, 0);

  const data = liveContract.portal1Asset;
  assert.equal(data.controller.closestInitialPositionCandidate.slotIndex, 1100);
  assert.equal(
    data.controller.closestInitialPositionCandidate.maxAbsDifference,
    68.73531341552734,
  );
  assert.equal(
    data.controller.closestInitialPositionCandidate.roundedMaxAbsDifference,
    68.735313,
  );
  assert.equal(
    data.controller.closestInitialPositionCandidate
      .matchingSemanticsEstablished,
    false,
  );
  assert.equal(
    data.controller.closestInitialPositionCandidate.metric,
    'minimum-over-active-slots-of-max-component-abs-difference',
  );
  assert.equal(liveContract.runtimeExecutionClaim, false);
});

test('RF-W040 4 direct 门 raw TOB、placement 候选与 E145 对账', () => {
  const direct = liveContract.directGateEvidence.gates;
  assert.equal(direct.length, 4);
  assert.deepEqual(
    direct.map((gate) => gate.gateCode),
    PORTAL1_DIRECT_GATE_PINS.map((entry) => entry.gateCode),
  );
  assert.deepEqual(
    direct.map((gate) => ({
      gateCode: gate.gateCode,
      zoneId: gate.zoneId,
      destinationZoneId: gate.destinationZoneId,
      routeZpid: gate.routeZpid,
      tobKey: gate.tobKey,
      rawSha: gate.rawRecord.sha256,
      type: gate.rawRecord.type,
      typeId: gate.rawRecord.typeId,
      flags: gate.rawRecord.flags,
      noconvert: gate.noconvert,
      modernLocal: gate.placementCandidate.modernLocal,
      elevation:
        gate.placementCandidate.elevationCandidate.valueWorld,
      derivedTransform: gate.placementCandidate.derivedTransform,
      triggerCenter: gate.placementCandidate.triggerBoxCenter,
      triggerDelta: gate.placementCandidate.triggerBoxCenterDelta,
      status: gate.placementCandidate.status,
      decision: gate.placementCandidate.admissionDecision,
      grounded:
        gate.placementCandidate.authoritativeOriginGrounding,
    })),
    PORTAL1_DIRECT_GATE_PINS.map((pin) => ({
      gateCode: pin.gateCode,
      zoneId: pin.zoneId,
      destinationZoneId: pin.destinationZoneId,
      routeZpid: pin.routeZpid,
      tobKey: pin.tobKey,
      rawSha: pin.rawRecordSha256,
      type: 6,
      typeId: 3,
      flags: 0,
      noconvert: {
        id: 3,
        fileName: 'portal_1.NIF',
        modelId: 'portal_1',
      },
      modernLocal: { ...pin.modernLocal },
      elevation: pin.elevationWorld,
      derivedTransform: {
        yawRadians: pin.yawRadians,
        scale: pin.scale,
        footprintRadiusClient: pin.footprintRadiusClient,
        footprintRadiusWorld: pin.footprintRadiusWorld,
      },
      triggerCenter: { ...pin.triggerBoxCenter },
      triggerDelta: { ...pin.triggerBoxCenterDelta },
      status: 'static-candidate-only-not-admitted',
      decision: 'blocked',
      grounded: false,
    })),
  );
  for (const [index, pin] of PORTAL1_DIRECT_GATE_PINS.entries()) {
    const gate = direct[index];
    assert.equal(gate.placementCandidate.elevationCandidate.authoritativeGrounding, false);
    assert.equal(gate.e145ReferenceMatched, true);
    assert.equal(gate.placementCandidate.activeZoneBounds.width, pin.activeZoneBounds.maxX - pin.activeZoneBounds.minX);
    assert.equal(gate.placementCandidate.activeZoneBounds.height, pin.activeZoneBounds.maxY - pin.activeZoneBounds.minY);
    assert.equal(
      gate.placementCandidate.triggerBoxCenterDelta.x,
      Math.round(
        (gate.placementCandidate.modernLocal.x
          - gate.placementCandidate.triggerBoxCenter.x) * 1e6,
      ) / 1e6,
    );
    assert.equal(
      gate.placementCandidate.triggerBoxCenterDelta.y,
      Math.round(
        (gate.placementCandidate.modernLocal.y
          - gate.placementCandidate.triggerBoxCenter.y) * 1e6,
      ) / 1e6,
    );
  }
  assert.equal(liveContract.e145CrossCheck.status, 'matched');
  assert.deepEqual(liveContract.e145CrossCheck.mismatches, []);
  assert.equal(
    liveContract.e145CrossCheck.reference.sha256,
    PORTAL1_E145_EVIDENCE_PINS.sha256,
  );
  assert.equal(liveContract.e145CrossCheck.checkedAreas.length, 9);
  assertPortal1DirectRecordsInvariants(direct);
});

test('RF-W040 36 门 4/6/26/32 分层、当前 Web 观察与全部运行态 open/null', () => {
  const classification = liveContract.gateClassification;
  assert.deepEqual(
    {
      totalGates: classification.totalGates,
      directGates: classification.directGates,
      heuristicGates: classification.heuristicGates,
      noEvidenceGates: classification.noEvidenceGates,
      unclosedDirectGates: classification.unclosedDirectGates,
      directGateCodes: classification.directGateCodes,
      heuristicGateCodes: classification.heuristicGateCodes,
      noEvidenceCount: classification.noEvidenceGateCodes.length,
    },
    {
      totalGates: 36,
      directGates: 4,
      heuristicGates: 6,
      noEvidenceGates: 26,
      unclosedDirectGates: 32,
      directGateCodes: ['G09', 'G15', 'G19', 'G24'],
      heuristicGateCodes: [...PORTAL1_HEURISTIC_GATE_PINS],
      noEvidenceCount: 26,
    },
  );
  assert.equal(new Set(classification.noEvidenceGateCodes).size, 26);
  assert.ok(
    classification.noEvidenceGateCodes.every(
      (code) => !classification.directGateCodes.includes(code)
        && !classification.heuristicGateCodes.includes(code),
    ),
  );
  assert.deepEqual(classification.currentWeb, {
    visibleGates: 0,
    visibleInWorldGates: 0,
    renderDataGates: 0,
    resolvedModelCounts: {
      es_portal: 6,
      ge_portal: 30,
    },
    directModelMismatchCount: 4,
  });
  assert.equal(liveContract.runtimeExecutionClaim, false);
  assert.equal(liveContract.summary.residualCount, 14);
  assert.equal(
    liveContract.residuals.length,
    PORTAL1_PARTICLE_RESIDUAL_SPECS.length,
  );
  assert.deepEqual(
    liveContract.residuals.map((entry) => entry.id),
    PORTAL1_PARTICLE_RESIDUAL_SPECS.map((entry) => entry.id),
  );
  const canonicalResidualCodes = liveContract.residuals.map(
    (entry) => entry.code,
  );
  assert.equal(liveContract.residuals.length, 14);
  assert.equal(liveContract.portal1Asset.blockerCodes.length, 14);
  assert.deepEqual(
    liveContract.portal1Asset.blockerCodes,
    canonicalResidualCodes,
  );
  for (const value of Object.values(liveContract.runtimeStatus)) {
    assert.equal(value.status, 'open');
    assert.equal(value.observed, null);
  }
  const blocker = buildPortal1BlockerRegister(liveContract, {
    outputArtifactNames: RF_W040_VERIFIER_ARTIFACT_NAMES,
  });
  assert.equal(blocker.blockers.length, 14);
  assert.deepEqual(
    blocker.blockers.map((entry) => entry.code),
    canonicalResidualCodes,
  );
  assert.deepEqual(blocker.decision, {
    directGates: ['G09', 'G15', 'G19', 'G24'],
    allowedVisibleGates: [],
    allowedModelFetches: [],
    allowedPortal1RuntimeLoads: [],
    allowedParticlePlayback: false,
    allowedAuthoritativeCollision: false,
    allowedEventBinding: false,
    allowedOnlineLanding: false,
  });
  assert.equal(blocker.runtimeExecutionClaim, false);
  assert.equal(blocker.staticAsset.renderablePrimitiveCount, 0);
  assert.equal(blocker.exactOutputBoundary.manifestIncludesSelfHash, false);
  assert.equal(liveContract.summary.e145Assertions, 470);
  assert.deepEqual(
    liveContract.summary,
    {
      totalGates: 36,
      directGates: 4,
      heuristicGates: 6,
      noEvidenceGates: 26,
      unclosedDirectGates: 32,
      currentWebVisibleGates: 0,
      currentWebVisibleInWorldGates: 0,
      currentWebRenderDataGates: 0,
      currentWebModelMismatchGates: 4,
      portal1StaticRenderablePrimitives: 0,
      portal1StaticRenderableTriangles: 0,
      portal1ParticleSlots: 8060,
      portal1ActiveParticles: 1279,
      controllerPayloadBytes: 322554,
      candidateRecordCount: 8060,
      candidateNonZeroRecords: 1315,
      candidateZeroSuffixRecords: 6745,
      growFadePayloadBytes: 16,
      e145Assertions: 470,
      residualCount: 14,
    },
  );
  assert.deepEqual(PORTAL1_PARTICLE_EXPECTED_COUNTS, {
    totalGates: 36,
    directGates: 4,
    heuristicGates: 6,
    noEvidenceGates: 26,
    unclosedDirectGates: 32,
    currentWebVisibleGates: 0,
    currentWebVisibleInWorldGates: 0,
    currentWebRenderDataGates: 0,
    currentWebEsPortalGates: 6,
    currentWebGePortalGates: 30,
    currentWebModelMismatchGates: 4,
    staticRenderablePrimitives: 0,
    staticRenderableTriangles: 0,
    staticRenderableVertices: 0,
    particleSlots: 8060,
    activeParticles: 1279,
    e145Assertions: 470,
  });
});

test('RF-W040 解析器与资产合同对缺失、越界、重复、伪造字段全部 fail-closed', () => {
  const payload = rawControllerPayload();
  const baseRecord = payload.subarray(141, 181);
  assert.throws(() => parsePortal1ParticleStateRecord(baseRecord.subarray(0, 39)), /必须为 40 B/);
  const nanRecord = Buffer.from(baseRecord);
  nanRecord.writeFloatLE(Number.NaN, 0);
  assert.throws(() => parsePortal1ParticleStateRecord(nanRecord), /有限数值/);
  const outOfRange = Buffer.from(baseRecord);
  outOfRange.writeUInt16LE(8060, 38);
  assert.throws(
    () => parsePortal1ParticleStateRecord(outOfRange, { slotCount: 8060 }),
    /越界/,
  );

  assert.throws(
    () => parsePortal1ParticleControllerPayload(payload.subarray(0, 140)),
    /至少 141 B/,
  );
  const activeTooLarge = Buffer.from(payload);
  activeTooLarge.writeUInt16LE(8061, 139);
  assert.throws(
    () => parsePortal1ParticleControllerPayload(activeTooLarge),
    /超过 slotCount/,
  );
  const forgedSlotCount = Buffer.from(payload);
  forgedSlotCount.writeUInt16LE(8061, 137);
  assert.throws(
    () => parsePortal1ParticleControllerPayload(forgedSlotCount),
    /payload length/,
  );
  const forgedRecordSlot = Buffer.from(payload);
  forgedRecordSlot.writeUInt16LE(8060, 141 + 38);
  assert.throws(
    () => parsePortal1ParticleControllerPayload(forgedRecordSlot),
    /slotIndex 8060 越界/,
  );
  assert.throws(
    () => parsePortal1ParticleControllerPayload(Buffer.concat([payload, Buffer.from([0])])),
    /payload length/,
  );
  const duplicateSlot = Buffer.from(payload);
  duplicateSlot.writeUInt16LE(0, 141 + 40 + 38);
  const duplicated = parsePortal1ParticleControllerPayload(duplicateSlot);
  assert.equal(duplicated.records.matchingSlotIndexCount, 1314);
  assert.equal(duplicated.records.consecutiveSlotIndexPrefix, 1);
  assert.equal(duplicated.records.uniqueSlotIndexCount, 1314);

  assert.throws(
    () => parsePortal1GrowFadePayload(Buffer.alloc(15)),
    /至少 16 B/,
  );
  const nanGrowFade = rawGrowFadePayload();
  nanGrowFade.writeFloatLE(Number.NaN, 8);
  assert.throws(
    () => parsePortal1GrowFadePayload(nanGrowFade),
    /有限数值/,
  );
  const trailingGrowFade = Buffer.concat([
    rawGrowFadePayload(),
    Buffer.from([0]),
  ]);
  assert.equal(parsePortal1GrowFadePayload(trailingGrowFade).trailing.bytes, 1);

  assert.throws(
    () => comparePortal1InitialPositionCandidates(
      payload.subarray(0, 141 + 3 * 40),
      new Float32Array(3),
      { slotCount: 3, activeCount: 4 },
    ),
    /slotCount\/activeCount 非法/,
  );

  assertInvariantFailure(
    (asset) => { asset.particleSystem.activeParticleCount = 1280; },
  );
  assertInvariantFailure(
    (asset) => { asset.controller.payloadBytes = 322_553; },
  );
  assertInvariantFailure(
    (asset) => { asset.controller.payloadSha256 = '0'.repeat(64); },
  );
  assertInvariantFailure(
    (asset) => { asset.controller.header.targetRef = 99; },
  );
  assertInvariantFailure(
    (asset) => { asset.controller.records.consecutiveSlotIndexPrefix = 1314; },
  );
  assertInvariantFailure(
    (asset) => { asset.controller.records.matchingSlotIndexCount = 1314; },
  );
  assertInvariantFailure(
    (asset) => { asset.controller.records.hasContiguousZeroSuffix = false; },
  );
  assertInvariantFailure(
    (asset) => { asset.controller.records.vectorCandidate.maxLength = 2; },
  );
  assertInvariantFailure(
    (asset) => {
      asset.controller.records.flagsFieldObservation.relation =
        'proven-active-mask';
    },
  );
  assertInvariantFailure(
    (asset) => { asset.growFade.header.targetRef = 99; },
  );
  assertInvariantFailure(
    (asset) => { asset.growFade.header.grow = 0.5; },
  );
  assertInvariantFailure(
    (asset) => {
      asset.growFade.trailing = {
        bytes: 1,
        sha256: 'x',
        hex: '00',
      };
    },
  );
  assertInvariantFailure(
    (asset) => {
      asset.staticMeshConversion.renderablePrimitiveCount = 1;
    },
  );
  assertInvariantFailure(
    (asset) => { asset.shapes[0].hasBaseTexture = true; },
  );
  assertInvariantFailure(
    (asset) => { asset.shapes[1].triangleCount = 1; },
  );
  assertInvariantFailure(
    (asset) => { asset.visibility.originalRuntimeVisibility = 'visible'; },
  );
  assertInvariantFailure(
    (asset) => { asset.presentation.runtimeBlendSortingStatus = 'closed'; },
  );
  assertInvariantFailure(
    (asset) => { asset.animation.flipControllerCount = 1; },
  );
  assertInvariantFailure(
    (asset) => { asset.runtimeExecutionClaim = true; },
  );
  assertInvariantFailure(
    (asset) => {
      asset.blockerCodes = asset.blockerCodes.filter(
        (code) => code
          !== PORTAL1_PARTICLE_BLOCKERS.HEURISTIC_NO_EVIDENCE_OPEN,
      );
    },
  );
});

test('RF-W040 direct/E145 伪造输入、未知目标与错误证据身份全部 fail-closed', () => {
  const direct = structuredClone(liveContract.directGateEvidence.gates);
  const wrongType = structuredClone(direct);
  wrongType[0].rawRecord.typeId = 99;
  assert.throws(
    () => assertPortal1DirectRecordInvariants(wrongType[0]),
    /不一致/,
  );
  const wrongDelta = structuredClone(direct);
  wrongDelta[0].placementCandidate.triggerBoxCenterDelta.x = 0;
  assert.throws(
    () => assertPortal1DirectRecordInvariants(wrongDelta[0]),
    /不一致/,
  );
  const forgedGrounding = structuredClone(direct);
  forgedGrounding[0].placementCandidate.authoritativeOriginGrounding = true;
  assert.throws(
    () => assertPortal1DirectRecordInvariants(forgedGrounding[0]),
    /不一致/,
  );
  assert.throws(
    () => assertPortal1DirectRecordsInvariants(direct.slice(0, 3)),
    /恰好 4 条/,
  );

  const changedModel = structuredClone(liveReference);
  changedModel.portal1Model.particleSystems[0].activeParticleCount = 1280;
  assert.throws(
    () => rebuildContract({ reference: changedModel }),
    /E145 交叉校验失配|不一致/,
  );

  const changedGate = structuredClone(liveReference);
  changedGate.gates.find((gate) => gate.gateCode === 'G09').routeZpid = 999;
  assert.throws(
    () => rebuildContract({ reference: changedGate }),
    /G09|E145 交叉校验失配/,
  );

  const changedClassification = structuredClone(liveReference);
  changedClassification.classification.directGates = 3;
  assert.throws(
    () => rebuildContract({ reference: changedClassification }),
    /E145 交叉校验失配/,
  );

  const changedCounts = structuredClone(liveReference);
  changedCounts.counts.directStaticBindingGates = 3;
  assert.throws(
    () => rebuildContract({ reference: changedCounts }),
    /E145 交叉校验失配/,
  );

  const changedBounds = structuredClone(liveReference);
  changedBounds.activeWorldBounds['199'].minX = -9999;
  assert.throws(
    () => rebuildContract({ reference: changedBounds }),
    /E145 交叉校验失配/,
  );

  const wrongAsset = structuredClone(liveContract.portal1Asset);
  wrongAsset.controller.payloadSha256 = 'f'.repeat(64);
  assert.throws(
    () => rebuildContract({ asset: wrongAsset }),
    /不一致/,
  );

  const rawRecordBuffers = Object.fromEntries(
    PORTAL1_DIRECT_GATE_PINS.map((pin) => {
      const buffer = fs.readFileSync(
        path.resolve(webRoot, pin.sourceFile),
      );
      const offset = pin.recordIndex * 32;
      return [
        pin.tobKey,
        Buffer.from(buffer.subarray(offset, offset + 32)),
      ];
    }),
  );
  rawRecordBuffers['z103:411'][28] ^= 0x01;
  assert.throws(
    () => buildPortal1ParticleContract({
      asset: structuredClone(liveContract.portal1Asset),
      reference: structuredClone(liveReference),
      rawRecordBuffers,
    }),
    /G09 原始 TOB record 偏离 pin/,
  );

  const tempRoot = makeTempDirectory('gayax-rf-w040-e145-pin-');
  const forgedEvidencePath = path.join(tempRoot, 'original-evidence.json');
  const original = fs.readFileSync(
    path.resolve(webRoot, '..', PORTAL1_E145_EVIDENCE_PINS.relativePath),
  );
  fs.writeFileSync(
    forgedEvidencePath,
    Buffer.concat([original, Buffer.from('\n')]),
  );
  assert.throws(
    () => loadE145PortalParticleReference({
      evidencePath: forgedEvidencePath,
    }),
    /身份与 RF-W040 pin 不一致/,
  );
  const known = loadPortal1ParticleContract();
  assert.equal(known.runtimeExecutionClaim, false);
  assertPortal1ParticleContractInvariants(known);
});

test('RF-W040 确定性双跑、4 文件 exact-set 与缺失/额外/篡改/目录/文件/junction/符号链接负例', () => {
  const first = createRfW040Bundle();
  const second = createRfW040Bundle({
    contract: structuredClone(first.contract),
  });
  assert.deepEqual(
    [...first.files.keys()].sort(),
    [...RF_W040_VERIFIER_ARTIFACT_NAMES].sort(),
  );
  for (const name of RF_W040_VERIFIER_ARTIFACT_NAMES) {
    assert.ok(first.files.get(name).equals(second.files.get(name)));
  }
  assert.equal(stableJson(first.manifest), stableJson(second.manifest));
  assert.equal(first.manifest.schema, RF_W040_MANIFEST_SCHEMA);
  assert.equal(first.manifest.assertions.length, RF_W040_ASSERTION_NAMES.length);
  assert.equal(first.manifest.assertions.length, 20);
  assert.equal(
    first.manifest.files.some((entry) => entry.path === 'manifest.json'),
    false,
  );
  assert.equal(
    first.files.get('manifest.json').toString('utf8').includes(
      sha256(first.files.get('manifest.json')),
    ),
    false,
  );
  for (const entry of first.manifest.files) {
    const buffer = first.files.get(entry.path);
    assert.equal(buffer.length, entry.bytes);
    assert.equal(sha256(buffer), entry.sha256);
    assert.ok(entry.lines > 0);
  }

  const happyRoot = makeTempDirectory('gayax-rf-w040-happy-');
  const happyDir = path.join(happyRoot, 'out');
  const written = writeRfW040Artifacts(happyDir, { bundle: first });
  assert.equal(written.status, 'verified');
  assert.deepEqual(written.mismatches, []);
  assert.deepEqual(
    inspectRfW040OutputDirectory(happyDir).entries,
    [...RF_W040_VERIFIER_ARTIFACT_NAMES].sort(),
  );

  const missingRoot = makeTempDirectory('gayax-rf-w040-missing-');
  const missingDir = path.join(missingRoot, 'out');
  writeRfW040Artifacts(missingDir, { bundle: first });
  fs.rmSync(path.join(missingDir, 'report.md'));
  const missing = verifyRfW040OutputDirectory(missingDir, { bundle: first });
  assert.equal(missing.status, 'failed');
  assert.ok(missing.mismatches.some((entry) => entry.code === 'exact-file-set-mismatch'));
  assert.ok(missing.mismatches.some((entry) => entry.code === 'artifact-file-missing'));

  const extraRoot = makeTempDirectory('gayax-rf-w040-extra-');
  const extraDir = path.join(extraRoot, 'out');
  writeRfW040Artifacts(extraDir, { bundle: first });
  fs.writeFileSync(path.join(extraDir, 'extra.txt'), 'extra\n');
  const extra = verifyRfW040OutputDirectory(extraDir, { bundle: first });
  assert.equal(extra.status, 'failed');
  assert.ok(extra.mismatches.some((entry) => entry.code === 'exact-file-set-mismatch'));

  const tamperRoot = makeTempDirectory('gayax-rf-w040-tamper-');
  const tamperDir = path.join(tamperRoot, 'out');
  writeRfW040Artifacts(tamperDir, { bundle: first });
  const reportPath = path.join(tamperDir, 'report.md');
  fs.writeFileSync(reportPath, `${fs.readFileSync(reportPath, 'utf8')}\n`);
  const tamper = verifyRfW040OutputDirectory(tamperDir, { bundle: first });
  assert.equal(tamper.status, 'failed');
  assert.ok(tamper.mismatches.some((entry) => entry.code === 'artifact-byte-mismatch'));
  assert.ok(
    tamper.mismatches.some(
      (entry) => entry.code === 'manifest-listed-file-sha-mismatch',
    ),
  );

  const directoryRoot = makeTempDirectory('gayax-rf-w040-directory-');
  const directoryDir = path.join(directoryRoot, 'out');
  writeRfW040Artifacts(directoryDir, { bundle: first });
  fs.rmSync(path.join(directoryDir, 'report.md'));
  fs.mkdirSync(path.join(directoryDir, 'report.md'));
  const directory = verifyRfW040OutputDirectory(directoryDir, { bundle: first });
  assert.equal(directory.status, 'failed');
  assert.ok(
    directory.mismatches.some(
      (entry) => entry.code === 'non-regular-entry'
        && entry.name === 'report.md',
    ),
  );

  const ordinaryFileRoot = makeTempDirectory('gayax-rf-w040-file-');
  const ordinaryFilePath = path.join(ordinaryFileRoot, 'not-a-directory');
  fs.writeFileSync(ordinaryFilePath, 'not a directory\n');
  const ordinaryFile = verifyRfW040OutputDirectory(ordinaryFilePath, { bundle: first });
  assert.equal(ordinaryFile.status, 'failed');
  assert.ok(
    ordinaryFile.mismatches.some(
      (entry) => entry.code === 'output-path-is-not-directory',
    ),
  );

  const junctionRoot = makeTempDirectory('gayax-rf-w040-junction-');
  const targetDir = path.join(junctionRoot, 'target');
  writeRfW040Artifacts(targetDir, { bundle: first });
  const junctionDir = path.join(junctionRoot, 'junction');
  try {
    fs.symlinkSync(targetDir, junctionDir, 'junction');
    const junction = verifyRfW040OutputDirectory(junctionDir, { bundle: first });
    assert.equal(junction.status, 'failed');
    assert.ok(
      junction.mismatches.some(
        (entry) => entry.code === 'output-directory-is-symlink-or-junction',
      ),
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  const entryJunctionRoot = makeTempDirectory(
    'gayax-rf-w040-entry-junction-',
  );
  const entryJunctionDir = path.join(entryJunctionRoot, 'out');
  writeRfW040Artifacts(entryJunctionDir, { bundle: first });
  const entryJunctionTarget = path.join(entryJunctionRoot, 'target-dir');
  fs.mkdirSync(entryJunctionTarget);
  try {
    fs.rmSync(path.join(entryJunctionDir, 'report.md'));
    fs.symlinkSync(
      entryJunctionTarget,
      path.join(entryJunctionDir, 'report.md'),
      'junction',
    );
    const entryJunction = verifyRfW040OutputDirectory(
      entryJunctionDir,
      { bundle: first },
    );
    assert.equal(entryJunction.status, 'failed');
    assert.ok(
      entryJunction.mismatches.some(
        (entry) => entry.code === 'non-regular-entry'
          && entry.name === 'report.md'
          && entry.symbolicLink === true,
      ),
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  const symlinkRoot = makeTempDirectory('gayax-rf-w040-symlink-');
  const symlinkDir = path.join(symlinkRoot, 'out');
  writeRfW040Artifacts(symlinkDir, { bundle: first });
  const externalTarget = path.join(symlinkRoot, 'external-report.md');
  fs.writeFileSync(externalTarget, first.files.get('report.md'));
  try {
    fs.rmSync(path.join(symlinkDir, 'report.md'));
    fs.symlinkSync(
      externalTarget,
      path.join(symlinkDir, 'report.md'),
      'file',
    );
    const symlink = verifyRfW040OutputDirectory(symlinkDir, { bundle: first });
    assert.equal(symlink.status, 'failed');
    assert.ok(
      symlink.mismatches.some(
        (entry) => entry.code === 'non-regular-entry'
          && entry.name === 'report.md'
          && entry.symbolicLink === true,
      ),
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }
});

test('RF-W040 QA 与 verifier CLI 只读复验、JSON 输出与参数负例', () => {
  assert.deepEqual(parseRfW040VerifierArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW040VerifierArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW040VerifierArgs(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW040VerifierArgs(['--write']), /未知参数/);
  assert.throws(() => parseRfW040VerifierArgs(['--verify', '--help']), /一次/);

  assert.deepEqual(parseRfW040QaArgs([]), { mode: 'audit' });
  assert.deepEqual(parseRfW040QaArgs(['--write']), { mode: 'write' });
  assert.deepEqual(parseRfW040QaArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW040QaArgs(['--json']), { mode: 'json' });
  assert.deepEqual(parseRfW040QaArgs(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW040QaArgs(['--bad']), /未知参数/);
  assert.throws(() => parseRfW040QaArgs(['--json', '--write']), /一次/);

  const root = makeTempDirectory('gayax-rf-w040-cli-');
  const directory = path.join(root, 'out');
  const jsonRun = runRfW040QaCli(['--json'], directory);
  assert.equal(jsonRun.exitCode, 0);
  assert.equal(fs.existsSync(directory), false);
  const jsonAudit = JSON.parse(jsonRun.stdout);
  assert.equal(jsonAudit.status, 'passed-shadow-contract-runtime-blocked');
  assert.equal(jsonAudit.runtimeExecutionClaim, false);
  assert.equal(jsonAudit.summary.particleSlots, 8060);
  assert.equal(jsonAudit.summary.activeParticles, 1279);
  assert.equal(jsonAudit.summary.staticRenderablePrimitives, 0);
  assert.equal(jsonAudit.summary.growFadeTargetRef, 17);
  assert.equal(jsonAudit.summary.e145CrossCheck, 'matched');

  const written = runRfW040QaCli(['--write'], directory);
  assert.equal(written.exitCode, 0);
  assert.match(written.stdout, /write-readback-pass/);
  assert.match(written.stdout, /assertions=20\/20/);
  assert.match(written.stdout, /particles=1279\/8060/);
  assert.match(written.stdout, /exactFiles=4/);
  assert.match(written.stdout, /manifest\.sha256=[0-9a-f]{64}/);

  const verified = runRfW040VerifierCli(['--verify'], directory);
  assert.equal(verified.exitCode, 0);
  assert.match(verified.stdout, /readback-match/);
  assert.match(verified.stdout, /exactFiles=4/);
  assert.match(verified.stdout, /mismatches=0/);
  assert.match(verified.stdout, /assertions=20\/20/);
  assert.match(verified.stdout, /runtimeExecutionClaim=false/);

  const qaVerify = runRfW040QaCli(['--verify'], directory);
  assert.equal(qaVerify.exitCode, 0);
  assert.match(qaVerify.stdout, /readback-match/);

  const defaultVerify = runRfW040VerifierCli([], directory);
  assert.equal(defaultVerify.exitCode, 0);
  assert.match(defaultVerify.stdout, /mismatches=0/);

  const help = runRfW040VerifierCli(['--help'], directory);
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /用法/);
  const qaHelp = runRfW040QaCli(['--help'], directory);
  assert.equal(qaHelp.exitCode, 0);
  assert.match(qaHelp.stdout, /用法/);
  const unknown = runRfW040VerifierCli(['--write'], directory);
  assert.equal(unknown.exitCode, 1);
  assert.match(unknown.stderr, /未知参数/);
  const qaUnknown = runRfW040QaCli(['--bad'], directory);
  assert.equal(qaUnknown.exitCode, 1);
  assert.match(qaUnknown.stderr, /未知参数/);

  fs.rmSync(path.join(directory, 'blocker-register.json'));
  const failed = runRfW040VerifierCli(['--verify'], directory);
  assert.equal(failed.exitCode, 1);
  assert.match(failed.stderr, /verify-failed/);

  const audit = runRfW040LiveAudit({
    contract: liveContract,
  });
  assert.equal(audit.schema, 'gayax-rf-w040-portal1-particle-growfade-semantics-qa-v1');
  assert.equal(audit.status, 'passed-shadow-contract-runtime-blocked');
  assert.equal(audit.summary.assertionsPassed, 20);
  assert.equal(audit.summary.directGates, 4);
  assert.equal(audit.summary.heuristicGates, 6);
  assert.equal(audit.summary.noEvidenceGates, 26);
  assert.equal(audit.summary.unclosedDirectGates, 32);
  assert.equal(audit.summary.staticRenderablePrimitives, 0);
  assert.equal(audit.summary.e145CrossCheck, 'matched');
  assert.equal(audit.directPlacements.length, 4);
  assert.deepEqual(
    audit.directPlacements.map((entry) => entry.gateCode),
    ['G09', 'G15', 'G19', 'G24'],
  );
  assert.equal(audit.gateClassification.currentWeb.visibleGates, 0);
  assert.ok(
    Object.values(audit.runtimeStatus).every(
      (entry) => entry.status === 'open' && entry.observed === null,
    ),
  );
});

