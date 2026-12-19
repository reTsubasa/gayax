import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';

import {
  PORTAL_1_STATIC_ASSET_PINS,
  PORTAL_RUNTIME_BLOCKERS,
  PORTAL_RUNTIME_DIRECT_BINDING_PINS,
  PORTAL_RUNTIME_HEURISTIC_PINS,
  assertPortalAdmissionMatrixInvariants,
  buildPortalRuntimeAdmissionMatrix,
} from '../src/portal-runtime-admission.js';
import {
  parseRfW039QaArgs,
  runRfW039LiveAudit,
  runRfW039QaCli,
} from '../scripts/qa-rf-w039-portal-runtime-admission.mjs';
import {
  RF_W039_ASSERTION_NAMES,
  RF_W039_VERIFIER_ARTIFACT_NAMES,
  createRfW039Bundle,
  inspectRfW039OutputDirectory,
  parseRfW039VerifierArgs,
  runRfW039VerifierCli,
  stableJson,
  verifyRfW039OutputDirectory,
  writeRfW039Artifacts,
} from '../scripts/verify-rf-w039-portal-runtime-admission.mjs';

let liveBundle;
let temporaryRoots;

before(() => {
  liveBundle = createRfW039Bundle();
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

function type6RecordsFromMatrix(matrix) {
  const records = matrix.gates
    .filter((gate) => gate.resourceBindingClass === 'direct')
    .map((gate) => ({
      key: gate.directBinding.tobKey,
      sourceFile: gate.directBinding.sourceFile,
      sourceZoneId: gate.directBinding.sourceZoneId,
      recordIndex: gate.directBinding.recordIndex,
      type: 6,
      typeId: 3,
      flags: 0,
      raw: { ...gate.placementCandidate.raw },
      serverWorld: {
        x: gate.placementCandidate.serverWorld.x,
        y: gate.placementCandidate.serverWorld.y,
        elevationWorld:
          gate.placementCandidate.serverWorld.elevationWorld,
      },
      modernZoneIds: [gate.zoneId],
      noconvert: {
        id: 3,
        fileName: 'portal_1.NIF',
        normalizedFileName: 'portal_1.nif',
        animationMarker: 'ani',
        assetId: 'noconvert-portal-1',
      },
      rawRecordSha256: gate.directBinding.rawRecordSha256,
    }));
  for (const excluded of matrix.type6Evidence.excludedRecords) {
    const serverX = -1_000_000 - records.length;
    const serverY = -1_000_000 - records.length;
    records.push({
      key: excluded.key,
      sourceFile: excluded.sourceFile,
      sourceZoneId: excluded.sourceZoneId,
      recordIndex: excluded.recordIndex,
      type: 6,
      typeId: 0,
      flags: 0,
      raw: {
        clientWorldX: serverX * 20,
        clientWorldY: serverY * 20,
        elevation: 0,
        transformA: 0,
        transformB: 1,
        boundExtent: 0,
      },
      serverWorld: {
        x: serverX,
        y: serverY,
        elevationWorld: 0,
      },
      modernZoneIds: [199],
      noconvert: {
        id: 0,
        fileName: excluded.modelFile ?? 'fake.NIF',
        normalizedFileName: String(
          excluded.modelFile ?? 'fake.NIF',
        ).toLowerCase(),
        animationMarker: null,
        assetId: null,
      },
      rawRecordSha256: excluded.rawRecordSha256,
    });
  }
  return records;
}

function rebuildWithRecords(records, overrides = {}) {
  return buildPortalRuntimeAdmissionMatrix({
    type6Records: records,
    staticAssetAudit: structuredClone(liveBundle.matrix.staticAssetAudit),
    e145Reference: null,
    ...overrides,
  });
}

test('RF-W039 36 门三层合同、当前 Web 观察与 E145 对齐', () => {
  const matrix = liveBundle.matrix;
  assert.equal(matrix.schema, 'gayax-portal-runtime-admission-matrix-v1');
  assert.equal(matrix.workItem, 'RF-W039');
  assert.equal(matrix.issue, '#120');
  assert.equal(matrix.productIntegrationApplied, false);
  assert.equal(
    matrix.runtimeWiringStatus,
    'shadow-contract-only-no-product-file-changed',
  );
  assert.equal(matrix.gates.length, 36);
  assert.deepEqual(
    matrix.gates.map((gate) => gate.gateCode),
    Array.from(
      { length: 36 },
      (_, index) => `G${String(index + 1).padStart(2, '0')}`,
    ),
  );

  const direct = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'direct',
  );
  const heuristic = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'heuristic',
  );
  const noEvidence = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'no-evidence',
  );
  assert.deepEqual(
    direct.map((gate) => gate.gateCode),
    PORTAL_RUNTIME_DIRECT_BINDING_PINS.map((entry) => entry.gateCode),
  );
  assert.deepEqual(
    direct.map((gate) => gate.gateCode),
    ['G09', 'G15', 'G19', 'G24'],
  );
  assert.deepEqual(
    heuristic.map((gate) => gate.gateCode),
    ['G01', 'G06', 'G12', 'G16', 'G21', 'G25'],
  );
  assert.equal(heuristic.length, 6);
  assert.equal(noEvidence.length, 26);
  assert.equal(
    [...heuristic, ...noEvidence].length,
    32,
  );

  assert.deepEqual(matrix.summary, {
    totalGates: 36,
    directGateCount: 4,
    heuristicGateCount: 6,
    noEvidenceGateCount: 26,
    unclosedDirectGateCount: 32,
    admissionBlockedGateCount: 36,
    webRenderableGateCount: 0,
    currentWebVisibleGateCount: 0,
    currentWebModelMismatchCount: 4,
    portal1DirectGateCount: 4,
    portal1StaticRenderablePrimitiveCount: 0,
    portal1ParticleSlotCount: 8060,
    portal1ActiveParticleCount: 1279,
    type6RecordCount: 10,
    type6MatchedCount: 4,
    type6ExcludedCount: 6,
  });
  assert.deepEqual(matrix.currentWebObservation, {
    visibleGateCount: 0,
    visibleInWorldGateCount: 0,
    renderDataGateCount: 0,
    resolvedModelCounts: {
      es_portal: 6,
      ge_portal: 30,
    },
  });
  assert.ok(
    matrix.gates.every(
      (gate) => (
        gate.admissionDecision === 'blocked'
        && gate.visible === false
        && gate.visibleInWorld === false
        && gate.modelFetchAllowed === false
        && gate.currentWeb.visible === false
        && gate.currentWeb.visibleInWorld === false
      ),
    ),
  );
  assert.equal(matrix.e145CrossCheck.status, 'matched');
  assert.deepEqual(matrix.e145CrossCheck.mismatches, []);
  assert.equal(
    matrix.e145CrossCheck.reference.sha256,
    '4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732',
  );
  assert.equal(matrix.type6Evidence.total, 10);
  assert.equal(matrix.type6Evidence.matched, 4);
  assert.equal(matrix.type6Evidence.excluded, 6);
  assert.deepEqual(matrix.type6Evidence.modelCounts, {
    'el_portal.nif': 2,
    'es_portal.nif': 2,
    'ge_portal.nif': 2,
    'portal_1.nif': 4,
  });
});

test('RF-W039 4 direct 门的 TOB 绑定与 placement 候选逐项对账', () => {
  const matrix = liveBundle.matrix;
  const direct = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'direct',
  );
  assert.deepEqual(
    direct.map((gate) => ({
      gateCode: gate.gateCode,
      zoneId: gate.zoneId,
      destinationZoneId: gate.destinationZoneId,
      routeZpid: gate.routeZpid,
      tobKey: gate.directBinding.tobKey,
      sourceFile: gate.directBinding.sourceFile,
      sourceZoneId: gate.directBinding.sourceZoneId,
      sourceRecordIndex: gate.directBinding.recordIndex,
      rawRecordSha256: gate.directBinding.rawRecordSha256,
      modelId: gate.directBinding.modelId,
      plannedOriginalModelId: gate.plannedOriginalModelId,
      modernLocal: gate.placementCandidate.modernLocal,
      elevationWorld:
        gate.placementCandidate.elevationCandidate.valueWorld,
      yawRadians:
        gate.placementCandidate.derivedTransform.yawRadians,
      scale: gate.placementCandidate.derivedTransform.scale,
      footprintRadiusClient:
        gate.placementCandidate.derivedTransform.footprintRadiusClient,
      footprintRadiusWorld:
        gate.placementCandidate.derivedTransform.footprintRadiusWorld,
      triggerBoxCenter: gate.placementCandidate.triggerBoxCenter,
      triggerBoxCenterDelta:
        gate.placementCandidate.triggerBoxCenterDelta,
    })),
    PORTAL_RUNTIME_DIRECT_BINDING_PINS.map((entry) => ({
      gateCode: entry.gateCode,
      zoneId: entry.zoneId,
      destinationZoneId: entry.destinationZoneId,
      routeZpid: entry.routeZpid,
      tobKey: entry.tobKey,
      sourceFile: `imports/gayax-client/map/tob/${
        entry.tobKey.split(':')[0]
      }.tob`,
      sourceZoneId: Number(entry.tobKey.slice(1).split(':')[0]),
      sourceRecordIndex: Number(entry.tobKey.split(':')[1]),
      rawRecordSha256: entry.rawRecordSha256,
      modelId: 'portal_1',
      plannedOriginalModelId: 'portal_1',
      modernLocal: entry.modernLocal,
      elevationWorld: entry.elevationWorld,
      yawRadians: entry.yawRadians,
      scale: entry.scale,
      footprintRadiusClient: entry.footprintRadiusClient,
      footprintRadiusWorld: entry.footprintRadiusWorld,
      triggerBoxCenter: entry.triggerBoxCenter,
      triggerBoxCenterDelta: entry.triggerBoxCenterDelta,
    })),
  );
  for (const gate of direct) {
    assert.equal(
      gate.placementCandidate.status,
      'static-candidate-only-not-admitted',
    );
    assert.equal(
      gate.placementCandidate.elevationCandidate.authoritativeGrounding,
      false,
    );
    assert.equal(
      gate.currentWeb.modelAssetId,
      'ge_portal',
    );
    assert.equal(gate.currentWeb.resolvedModelId, 'ge_portal');
    assert.equal(gate.currentWebModelMismatch, true);
    for (const blocker of [
      PORTAL_RUNTIME_BLOCKERS.STATIC_ZERO_PRIMITIVES,
      PORTAL_RUNTIME_BLOCKERS.PARTICLE_RUNTIME_OPEN,
      PORTAL_RUNTIME_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
      PORTAL_RUNTIME_BLOCKERS.PLACEMENT_ORIGIN_GROUNDING_OPEN,
      PORTAL_RUNTIME_BLOCKERS.ANIMATION_RUNTIME_OPEN,
      PORTAL_RUNTIME_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
      PORTAL_RUNTIME_BLOCKERS.EVENT_BINDING_OPEN,
      PORTAL_RUNTIME_BLOCKERS.ONLINE_LANDING_OPEN,
    ]) {
      assert.ok(gate.blockerCodes.includes(blocker));
    }
  }
});

test('RF-W039 portal_1 静态资产为 0 renderable primitive 且粒子运行态 open', () => {
  const audit = liveBundle.matrix.staticAssetAudit;
  assert.deepEqual(audit.nif, {
    relativePath: PORTAL_1_STATIC_ASSET_PINS.nif.relativePath,
    bytes: 582_544,
    sha256: PORTAL_1_STATIC_ASSET_PINS.nif.sha256,
  });
  assert.deepEqual(audit.texture, {
    relativePath: PORTAL_1_STATIC_ASSET_PINS.texture.relativePath,
    bytes: 6_368,
    sha256: PORTAL_1_STATIC_ASSET_PINS.texture.sha256,
    width: 64,
    height: 64,
    bitDepth: 8,
    colorType: 6,
  });
  assert.equal(audit.blockCount, 24);
  assert.equal(audit.shapes.length, 2);
  assert.deepEqual(
    audit.shapes.map((shape) => ({
      blockIndex: shape.blockIndex,
      type: shape.type,
      geometryType: shape.geometryType,
      vertexCount: shape.vertexCount,
      triangleCount: shape.triangleCount,
      hasBaseTexture: shape.hasBaseTexture,
      baseTexture: shape.baseTexture,
      staticPrimitiveEligible: shape.staticPrimitiveEligible,
      exclusionReason: shape.exclusionReason,
    })),
    [
      {
        blockIndex: 8,
        type: 'NiTriShape',
        geometryType: 'NiTriShapeData',
        vertexCount: 4,
        triangleCount: 2,
        hasBaseTexture: false,
        baseTexture: null,
        staticPrimitiveEligible: false,
        exclusionReason: 'no-base-texture',
      },
      {
        blockIndex: 16,
        type: 'NiRotatingParticles',
        geometryType: 'NiRotatingParticlesData',
        vertexCount: 8060,
        triangleCount: 0,
        hasBaseTexture: true,
        baseTexture: 'portal_1_00.png',
        staticPrimitiveEligible: false,
        exclusionReason: 'no-valid-triangles',
      },
    ],
  );
  assert.deepEqual(audit.staticMeshConversion, {
    status: 'blocked-particle-only',
    renderablePrimitiveCount: 0,
    renderableTriangleCount: 0,
    renderableVertexCount: 0,
    skippedShapeCount: 2,
    archivedModelJsonExists: false,
  });
  assert.equal(audit.particles.shapeBlockIndex, 16);
  assert.equal(audit.particles.dataBlockIndex, 23);
  assert.equal(audit.particles.controllerBlockIndex, 17);
  assert.equal(audit.particles.controllerType, 'NiParticleSystemController');
  assert.equal(audit.particles.controllerByteLength, 322_584);
  assert.equal(audit.particles.controllerParsed, false);
  assert.equal(audit.particles.growFadeBlockIndex, 18);
  assert.equal(audit.particles.slotCount, 8060);
  assert.equal(audit.particles.activeParticleCount, 1279);
  assert.equal(audit.particles.particleRadius, 13.5);
  assert.equal(audit.particles.hasSizes, true);
  assert.equal(audit.particles.hasRotations, true);
  assert.equal(audit.particles.runtimeStatus, 'open');
});

test('RF-W039 heuristic 与 no-evidence 保持显式 fail-closed', () => {
  const matrix = liveBundle.matrix;
  const heuristic = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'heuristic',
  );
  const noEvidence = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'no-evidence',
  );
  assert.deepEqual(
    heuristic.map((gate) => ({
      gateCode: gate.gateCode,
      zoneId: gate.zoneId,
      destinationZoneId: gate.destinationZoneId,
      routeZpid: gate.routeZpid,
      anchorPortalId: gate.heuristicEvidence.anchorPortalId,
    })),
    PORTAL_RUNTIME_HEURISTIC_PINS,
  );
  for (const gate of [...heuristic, ...noEvidence]) {
    assert.equal(gate.plannedOriginalModelId, null);
    assert.equal(gate.directBinding, null);
    assert.equal(gate.placementCandidate, null);
    assert.equal(gate.modelFetchAllowed, false);
    assert.equal(gate.admissionDecision, 'blocked');
    assert.equal(gate.visible, false);
    assert.equal(gate.visibleInWorld, false);
    assert.equal(gate.unclosedDirect, true);
    for (const blocker of [
      PORTAL_RUNTIME_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
      PORTAL_RUNTIME_BLOCKERS.MODEL_BINDING_OPEN,
      PORTAL_RUNTIME_BLOCKERS.ANIMATION_RUNTIME_OPEN,
      PORTAL_RUNTIME_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
      PORTAL_RUNTIME_BLOCKERS.EVENT_BINDING_OPEN,
      PORTAL_RUNTIME_BLOCKERS.ONLINE_LANDING_OPEN,
    ]) {
      assert.ok(gate.blockerCodes.includes(blocker));
    }
  }
  assert.ok(
    heuristic.every(
      (gate) => gate.blockerCodes.includes(
        PORTAL_RUNTIME_BLOCKERS.HEURISTIC_NOT_DIRECT,
      ),
    ),
  );
  assert.ok(
    noEvidence.every(
      (gate) => gate.blockerCodes.includes(
        PORTAL_RUNTIME_BLOCKERS.NO_DIRECT_BINDING,
      ),
    ),
  );
});

test('RF-W039 缺失、重复、伪造与未知输入均 fail-closed', () => {
  const baseRecords = type6RecordsFromMatrix(liveBundle.matrix);
  assert.equal(baseRecords.length, 10);
  const rebuilt = rebuildWithRecords(baseRecords);
  assert.equal(rebuilt.summary.directGateCount, 4);
  assert.equal(rebuilt.summary.heuristicGateCount, 6);
  assert.equal(rebuilt.summary.noEvidenceGateCount, 26);
  assert.equal(rebuilt.e145CrossCheck.status, 'not-supplied');
  assertPortalAdmissionMatrixInvariants(rebuilt);

  assert.throws(
    () => rebuildWithRecords(
      baseRecords.filter((record) => record.key !== 'z103:411'),
    ),
    /4\/6\/26|direct TOB\/placement pin/,
  );

  const duplicateGateWorlds = new Map(
    [...syntheticWorldsFromMatrix(liveBundle.matrix)].map(([key, world]) => [
      key,
      {
        ...world,
        portals: [...world.portals],
      },
    ]),
  );
  const firstWorld = duplicateGateWorlds.get('120');
  firstWorld.portals.push(structuredClone(firstWorld.portals[0]));
  assert.throws(
    () => rebuildWithRecords(baseRecords, {
      worlds: duplicateGateWorlds,
    }),
    /重复 Zone 门|Portal 门总数/,
  );

  const fakeModel = structuredClone(baseRecords);
  const directRecord = fakeModel.find(
    (record) => record.key === 'z103:411',
  );
  directRecord.noconvert.id = 99;
  directRecord.noconvert.fileName = 'unknown_portal.NIF';
  directRecord.noconvert.normalizedFileName = 'unknown_portal.nif';
  assert.throws(
    () => rebuildWithRecords(fakeModel),
    /不是 portal_1/,
  );

  const fabricatedTransform = structuredClone(baseRecords);
  fabricatedTransform.find(
    (record) => record.key === 'z103:411',
  ).raw.transformA = 99;
  assert.throws(
    () => rebuildWithRecords(fabricatedTransform),
    /direct TOB\/placement pin/,
  );

  const fabricatedProjection = structuredClone(baseRecords);
  fabricatedProjection.find(
    (record) => record.key === 'z103:411',
  ).serverWorld.x += 100;
  assert.throws(
    () => rebuildWithRecords(fabricatedProjection),
    /serverWorld 投影/,
  );

  const forgedCounts = structuredClone(liveBundle.matrix);
  forgedCounts.e145CrossCheck = {
    status: 'mismatched',
    mismatches: [{ field: 'forged', actual: 1, expected: 0 }],
    reference: forgedCounts.e145CrossCheck.reference,
  };
  assert.throws(
    () => assertPortalAdmissionMatrixInvariants(forgedCounts),
    /E145 交叉校验失配/,
  );

  const unknownClass = structuredClone(liveBundle.matrix);
  unknownClass.gates[1].resourceBindingClass = 'unknown';
  assert.throws(
    () => assertPortalAdmissionMatrixInvariants(unknownClass),
    /4\/6\/26/,
  );
});

function syntheticWorldsFromMatrix(matrix) {
  return matrix.gates.reduce(
    (map, gate) => {
      if (!map.has(String(gate.zoneId))) {
        map.set(String(gate.zoneId), { portals: [] });
      }
      map.get(String(gate.zoneId)).portals.push({
        id: gate.gateId,
        zoneId: gate.zoneId,
        destinationZoneId: gate.destinationZoneId,
        destinationName: gate.destinationName,
        routeZpid: gate.routeZpid,
        triggerBoxWorld: null,
        visible: gate.currentWeb.visible,
        visibleInWorld: gate.currentWeb.visibleInWorld,
        modelAssetId: gate.currentWeb.modelAssetId,
        exactAnchor: gate.resourceBindingClass === 'heuristic',
        anchorPortalId: gate.heuristicEvidence?.anchorPortalId ?? null,
      });
      return map;
    },
    new Map(),
  );
}

test('RF-W039 确定性双跑、4 文件 exact-set 与缺失/额外/篡改/目录/junction 负例', () => {
  const first = createRfW039Bundle();
  const second = createRfW039Bundle({
    matrix: structuredClone(first.matrix),
  });
  assert.deepEqual(
    [...first.files.keys()].sort(),
    [...RF_W039_VERIFIER_ARTIFACT_NAMES].sort(),
  );
  for (const name of RF_W039_VERIFIER_ARTIFACT_NAMES) {
    assert.ok(first.files.get(name).equals(second.files.get(name)));
  }
  assert.equal(
    stableJson(first.manifest),
    stableJson(second.manifest),
  );
  assert.equal(
    first.manifest.assertions.length,
    RF_W039_ASSERTION_NAMES.length,
  );
  assert.equal(
    first.manifest.files.some((entry) => entry.path === 'manifest.json'),
    false,
  );

  const happyRoot = makeTempDirectory('gayax-rf-w039-happy-');
  const happyDir = path.join(happyRoot, 'out');
  const written = writeRfW039Artifacts(happyDir, { bundle: first });
  assert.equal(written.status, 'verified');
  assert.deepEqual(written.mismatches, []);
  assert.deepEqual(
    inspectRfW039OutputDirectory(happyDir).entries,
    [...RF_W039_VERIFIER_ARTIFACT_NAMES].sort(),
  );

  const missingRoot = makeTempDirectory('gayax-rf-w039-missing-');
  const missingDir = path.join(missingRoot, 'out');
  writeRfW039Artifacts(missingDir, { bundle: first });
  fs.rmSync(path.join(missingDir, 'report.md'));
  const missing = verifyRfW039OutputDirectory(missingDir, { bundle: first });
  assert.equal(missing.status, 'failed');
  assert.ok(missing.mismatches.some(
    (entry) => entry.code === 'exact-file-set-mismatch',
  ));
  assert.ok(missing.mismatches.some(
    (entry) => entry.code === 'artifact-file-missing',
  ));

  const extraRoot = makeTempDirectory('gayax-rf-w039-extra-');
  const extraDir = path.join(extraRoot, 'out');
  writeRfW039Artifacts(extraDir, { bundle: first });
  fs.writeFileSync(path.join(extraDir, 'extra.txt'), 'extra\n');
  const extra = verifyRfW039OutputDirectory(extraDir, { bundle: first });
  assert.equal(extra.status, 'failed');
  assert.ok(extra.mismatches.some(
    (entry) => entry.code === 'exact-file-set-mismatch',
  ));

  const tamperRoot = makeTempDirectory('gayax-rf-w039-tamper-');
  const tamperDir = path.join(tamperRoot, 'out');
  writeRfW039Artifacts(tamperDir, { bundle: first });
  const reportPath = path.join(tamperDir, 'report.md');
  fs.writeFileSync(reportPath, `${fs.readFileSync(reportPath, 'utf8')}\n`);
  const tamper = verifyRfW039OutputDirectory(tamperDir, { bundle: first });
  assert.equal(tamper.status, 'failed');
  assert.ok(tamper.mismatches.some(
    (entry) => entry.code === 'artifact-byte-mismatch',
  ));
  assert.ok(tamper.mismatches.some(
    (entry) => entry.code === 'manifest-listed-file-sha-mismatch',
  ));

  const directoryRoot = makeTempDirectory('gayax-rf-w039-directory-');
  const directoryDir = path.join(directoryRoot, 'out');
  writeRfW039Artifacts(directoryDir, { bundle: first });
  fs.rmSync(path.join(directoryDir, 'report.md'));
  fs.mkdirSync(path.join(directoryDir, 'report.md'));
  const directory = verifyRfW039OutputDirectory(directoryDir, {
    bundle: first,
  });
  assert.equal(directory.status, 'failed');
  assert.ok(directory.mismatches.some(
    (entry) => entry.code === 'non-regular-entry'
      && entry.name === 'report.md',
  ));

  const ordinaryFileRoot = makeTempDirectory('gayax-rf-w039-file-');
  const ordinaryFilePath = path.join(ordinaryFileRoot, 'not-a-directory');
  fs.writeFileSync(ordinaryFilePath, 'not a directory\n');
  const ordinaryFile = verifyRfW039OutputDirectory(ordinaryFilePath, {
    bundle: first,
  });
  assert.equal(ordinaryFile.status, 'failed');
  assert.ok(ordinaryFile.mismatches.some(
    (entry) => entry.code === 'output-path-is-not-directory',
  ));

  const junctionRoot = makeTempDirectory('gayax-rf-w039-junction-');
  const targetDir = path.join(junctionRoot, 'target');
  writeRfW039Artifacts(targetDir, { bundle: first });
  const junctionDir = path.join(junctionRoot, 'junction');
  try {
    fs.symlinkSync(targetDir, junctionDir, 'junction');
    const junction = verifyRfW039OutputDirectory(junctionDir, {
      bundle: first,
    });
    assert.equal(junction.status, 'failed');
    assert.ok(junction.mismatches.some(
      (entry) => entry.code === 'output-directory-is-symlink-or-junction',
    ));
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }
});

test('RF-W039 QA 与 verifier CLI 只读复验及参数负例', () => {
  assert.deepEqual(parseRfW039VerifierArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW039VerifierArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW039VerifierArgs(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW039VerifierArgs(['--write']), /未知参数/);
  assert.throws(() => parseRfW039VerifierArgs(['--verify', '--help']), /一次/);

  assert.deepEqual(parseRfW039QaArgs([]), { mode: 'audit' });
  assert.deepEqual(parseRfW039QaArgs(['--write']), { mode: 'write' });
  assert.deepEqual(parseRfW039QaArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW039QaArgs(['--json']), { mode: 'json' });
  assert.throws(() => parseRfW039QaArgs(['--bad']), /未知参数/);

  const root = makeTempDirectory('gayax-rf-w039-cli-');
  const directory = path.join(root, 'out');
  const written = runRfW039QaCli(['--write'], directory);
  assert.equal(written.exitCode, 0);
  assert.match(written.stdout, /write-readback-pass/);
  assert.match(written.stdout, /direct=4,heuristic=6,noEvidence=26/);

  const verified = runRfW039VerifierCli(['--verify'], directory);
  assert.equal(verified.exitCode, 0);
  assert.match(verified.stdout, /readback-match/);
  assert.match(verified.stdout, /exactFiles=4/);
  assert.match(verified.stdout, /mismatches=0/);

  const qaVerify = runRfW039QaCli(['--verify'], directory);
  assert.equal(qaVerify.exitCode, 0);
  assert.match(qaVerify.stdout, /readback-match/);

  const help = runRfW039VerifierCli(['--help'], directory);
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /用法/);
  const unknown = runRfW039VerifierCli(['--write'], directory);
  assert.equal(unknown.exitCode, 1);
  assert.match(unknown.stderr, /未知参数/);

  fs.rmSync(path.join(directory, 'blocker-register.json'));
  const failed = runRfW039VerifierCli(['--verify'], directory);
  assert.equal(failed.exitCode, 1);
  assert.match(failed.stderr, /verify-failed/);

  const audit = runRfW039LiveAudit({
    matrix: liveBundle.matrix,
  });
  assert.equal(audit.status, 'passed-shadow-contract-runtime-blocked');
  assert.equal(audit.summary.directGates, 4);
  assert.equal(audit.summary.heuristicGates, 6);
  assert.equal(audit.summary.noEvidenceGates, 26);
  assert.equal(audit.summary.allowedVisibleGates, 0);
  assert.equal(audit.summary.portal1StaticRenderablePrimitives, 0);
  assert.equal(audit.summary.e145CrossCheck, 'matched');
});

