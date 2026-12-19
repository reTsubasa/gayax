import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';

import {
  ALL_GATE_CODES,
  CURRENT_WEB_PORTAL_CAPABILITIES,
  DIRECT_GATE_CODES,
  E155_ARTIFACT_NAMES,
  E155_CONTRACT_SCHEMA,
  E155_DECISION_TABLE_SCHEMA,
  E155_GATE_SPECS,
  E155_GENERATED_AT,
  E155_GATE_SPECS_BY_CODE,
  E155_ISSUE,
  E155_MANIFEST_SCHEMA,
  E155_OUTPUT_DIRECTORY_RELATIVE,
  E155_RESIDUAL_IDS,
  E155_ROUND,
  E155_STATIC_ONLY_PHRASE,
  E155_WORK_ITEM,
  HEURISTIC_GATE_CODES,
  NO_EVIDENCE_GATE_CODES,
  assertPortalEvidenceSeparation,
  assertPortalStaticDecisionTable,
  assertPortalWebApplyBoundary,
  evaluatePortalWebApplyGate,
} from '../public/rf-e155-portal-static-binding-contract.js';
import {
  INPUT_PINS,
  REPORT_RELATIVE_PATH,
  buildPortalStaticBindingBundle,
  inspectExactOutputDirectory,
  parseCliArgs,
  runCli,
  verifyPortalStaticBindingArtifacts,
  writePortalStaticBindingArtifacts,
} from '../scripts/verify-e155-portal-static-binding.mjs';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const cloneJson = (value) => JSON.parse(JSON.stringify(value));

function directoryHashes(directory) {
  if (!fs.existsSync(directory)) return null;
  return Object.fromEntries(
    fs.readdirSync(directory, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((entry) => {
        const filePath = path.join(directory, entry.name);
        return [
          entry.name,
          entry.isFile()
            ? sha256(fs.readFileSync(filePath))
            : `<${entry.isFile() ? 'file' : 'non-file'}>`,
        ];
      }),
  );
}

let liveBundle;
let temporaryRoot;

before(async () => {
  liveBundle = await buildPortalStaticBindingBundle();
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e155-portal-static-'),
  );
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E155 根身份、静态-only 边界与 exact 决议集合固定', () => {
  const { contract, decisionTable, manifest, reportMarkdown } = liveBundle;
  assert.equal(contract.schema, E155_CONTRACT_SCHEMA);
  assert.equal(contract.workItem, E155_WORK_ITEM);
  assert.equal(contract.issue, E155_ISSUE);
  assert.equal(contract.round, E155_ROUND);
  assert.equal(contract.generatedAt, E155_GENERATED_AT);
  assert.equal(contract.staticOnly, true);
  assert.equal(contract.runtimeClaim, false);
  assert.equal(
    contract.status,
    'static-portal-binding-reconciled-web-blocked-runtime-open',
  );
  assert.deepEqual(contract.routeIds, ['RR-06', 'RR-07']);
  assert.deepEqual(
    contract.assertions.map((entry) => entry.id),
    contract.assertions.map((entry) => entry.id),
  );
  assert.equal(
    new Set(contract.assertions.map((entry) => entry.id)).size,
    contract.assertions.length,
  );
  assert.ok(contract.assertions.length >= 55);
  assert.equal(
    contract.verification.assertions,
    contract.assertions.length,
  );
  assert.equal(contract.verification.failedAssertions, 0);
  assert.equal(
    contract.verification.passedAssertions,
    contract.verification.assertions,
  );
  assert.equal(contract.verification.uniqueAssertionIds, contract.assertions.length);
  assert.equal(contract.readonlyBoundary.staticInputsOnly, true);
  assert.equal(contract.readonlyBoundary.runtimeClaims, false);
  assert.equal(contract.readonlyBoundary.networkAccess, false);
  assert.equal(contract.readonlyBoundary.serviceOrServerStarted, false);
  assert.equal(contract.readonlyBoundary.databaseServiceStarted, false);
  assert.equal(contract.readonlyBoundary.vmStarted, false);
  assert.equal(contract.readonlyBoundary.guiStarted, false);
  assert.equal(contract.readonlyBoundary.liveGameplay, false);
  assert.equal(contract.readonlyBoundary.browserRuntimeAccepted, false);
  assert.equal(contract.readonlyBoundary.productCodeModified, false);
  assert.equal(contract.readonlyBoundary.assetsModified, false);
  assert.equal(contract.readonlyBoundary.gitMutation, false);
  assert.equal(contract.readonlyBoundary.sharedIndexCsvRoadmapModified, false);

  assert.equal(decisionTable.schema, E155_DECISION_TABLE_SCHEMA);
  assert.equal(decisionTable.staticOnly, true);
  assert.equal(decisionTable.runtimeClaim, false);
  assert.equal(decisionTable.gates.length, 36);
  assert.deepEqual(
    [...E155_ARTIFACT_NAMES].sort(),
    ['contract.json', 'decision-table.json', 'manifest.json', 'report.md'],
  );
  assert.deepEqual(
    ALL_GATE_CODES,
    E155_GATE_SPECS.map((entry) => entry.code),
  );
  assert.deepEqual(
    DIRECT_GATE_CODES,
    ['G09', 'G15', 'G19', 'G24'],
  );
  assert.deepEqual(
    HEURISTIC_GATE_CODES,
    ['G01', 'G06', 'G12', 'G16', 'G21', 'G25'],
  );
  assert.equal(NO_EVIDENCE_GATE_CODES.length, 26);
  assert.deepEqual(E155_RESIDUAL_IDS, [
    'E155-R01',
    'E155-R02',
    'E155-R03',
    'E155-R04',
    'E155-R05',
    'E155-R06',
    'E155-R07',
  ]);
  assert.equal(manifest.schema, E155_MANIFEST_SCHEMA);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(reportMarkdown.includes(E155_STATIC_ONLY_PHRASE), true);
  assert.equal(reportMarkdown.includes('8 direct'), false);
  assert.equal(E155_OUTPUT_DIRECTORY_RELATIVE.endsWith(
    'reverse-e155-portal-static-binding-contract',
  ), true);
  assert.equal(REPORT_RELATIVE_PATH.includes('2026-12-19-131-'), true);
});

test('上游 pin、TOB type6 四直连、E141/138/134/135/94/107/112 闭环', () => {
  const { contract } = liveBundle;
  assert.equal(INPUT_PINS.length, 32);
  assert.equal(
    new Set(INPUT_PINS.map((entry) => entry.path)).size,
    INPUT_PINS.length,
  );
  for (const pin of INPUT_PINS) {
    const buffer = fs.readFileSync(pin.path);
    assert.equal(buffer.length, pin.bytes, pin.path);
    assert.equal(sha256(buffer), pin.sha256, pin.path);
  }
  assert.equal(contract.upstreamPins.length, INPUT_PINS.length);
  assert.equal(contract.counts.directDeterminateGates, 4);
  assert.equal(contract.counts.heuristicUnconfirmedGates, 6);
  assert.equal(contract.counts.noEvidenceUnboundGates, 26);
  assert.equal(contract.counts.unclosedDirectGates, 32);
  assert.equal(contract.counts.gates, 36);
  assert.equal(contract.counts.activeWorlds, 17);
  assert.equal(contract.counts.runtimeVisibilityObservedGates, 0);
  assert.equal(contract.counts.currentWebRenderedGates, 0);
  assert.equal(contract.counts.currentWebEsPortalGates, 6);
  assert.equal(contract.counts.currentWebGePortalGates, 30);
  assert.equal(contract.counts.directCurrentWebMismatchGates, 4);

  assert.equal(contract.tobDirectEvidence.records.length, 4);
  assert.equal(contract.tobDirectEvidence.excludedRecords, 6);
  assert.equal(contract.tobDirectEvidence.totalType6Records, 10);
  assert.deepEqual(
    contract.tobDirectEvidence.records.map((entry) => [
      entry.gateCode,
      entry.tobKey,
      entry.recordIndex,
      entry.rawRecordSha256,
      entry.noconvertFileName,
    ]),
    [
      [
        'G09',
        'z103:411',
        411,
        'ea90a17082017c7c96bf4cf6afe8e2d4a512fd871c56f0ee09eb9d1e67684f14',
        'portal_1.NIF',
      ],
      [
        'G15',
        'z203:28',
        28,
        'ea7e5731dff600c54dbace57a8a5f87b7a7dabdb0721e81976074f149f56f3cd',
        'portal_1.NIF',
      ],
      [
        'G19',
        'z203:453',
        453,
        'ebdf4e105b4e399e62209266c33caab4fe07f41ef0c9dba0e3870d4d2dd29050',
        'portal_1.NIF',
      ],
      [
        'G24',
        'z303:75',
        75,
        '0a4d2dd87f57d680fb4433163d10ff127caa9c1934ee88aa21028fcc7e71b7e4',
        'portal_1.NIF',
      ],
    ],
  );
  assert.deepEqual(contract.tobDirectEvidence.files.map((entry) => [
    entry.fileName,
    entry.recordBytes,
    entry.recordCount,
  ]), [
    ['z103.tob', 32, 826],
    ['z203.tob', 32, 639],
    ['z303.tob', 32, 403],
  ]);
  assert.deepEqual(
    contract.layering,
    {
      direct: {
        count: 4,
        gateCodes: ['G09', 'G15', 'G19', 'G24'],
        modelId: 'portal_1',
      },
      heuristic: {
        count: 6,
        gateCodes: ['G01', 'G06', 'G12', 'G16', 'G21', 'G25'],
        candidateModelId: 'es_portal',
        subsetOfUnclosedDirect: true,
      },
      noEvidence: {
        count: 26,
        gateCodes: [
          'G02', 'G03', 'G04', 'G05', 'G07', 'G08', 'G10', 'G11',
          'G13', 'G14', 'G17', 'G18', 'G20', 'G22', 'G23', 'G26',
          'G27', 'G28', 'G29', 'G30', 'G31', 'G32', 'G33', 'G34',
          'G35', 'G36',
        ],
        subsetOfUnclosedDirect: true,
      },
      unclosedDirect: {
        count: 32,
        containsHeuristicCount: 6,
        containsNoEvidenceCount: 26,
      },
    },
  );
  assert.deepEqual(contract.upstreamSummary, {
    e94EventTableRows: 0,
    e107DoorStateMachineClosed: true,
    e112DoorStateAndRequestClosed: true,
    e134PortalAnchorAndCombinedBoundary: true,
    e135Active17Ownership: true,
    e138PortalAnchorAndEventMsg: true,
    e141ResourceBindingClasses: [4, 6, 26],
    e145EvidenceClasses: [4, 6, 26],
  });
});

test('36 门决定表完整、身份稳定且模型选择 fail-closed', () => {
  const { decisionTable, contract } = liveBundle;
  assertPortalStaticDecisionTable(decisionTable);
  assert.equal(decisionTable.gates.length, 36);
  assert.deepEqual(
    decisionTable.gates.map((gate) => gate.code),
    ALL_GATE_CODES,
  );

  for (const gate of decisionTable.gates) {
    const spec = E155_GATE_SPECS_BY_CODE.get(gate.code);
    assert.equal(gate.identity.gateId, `gate-zone-${spec.destinationZoneId}`);
    assert.equal(gate.identity.zoneId, spec.zoneId);
    assert.equal(gate.identity.destinationZoneId, spec.destinationZoneId);
    assert.equal(gate.identity.routeKind, spec.routeKind);
    assert.equal(gate.identity.routeZpid, spec.routeZpid);
    assert.equal(gate.identity.anchorPortalId, spec.anchorPortalId);
    assert.equal(gate.bindingClass, spec.bindingClass);
    assert.equal(gate.modelSelection.appliedModelId, null);
    assert.equal(gate.modelSelection.webApplyAllowed, false);
    assert.equal(gate.modelSelection.currentWebModelId, spec.currentWebModelId);

    if (spec.bindingClass === 'direct') {
      assert.equal(gate.modelSelection.status, 'determinate-static-model');
      assert.equal(gate.modelSelection.selectedModelId, 'portal_1');
      assert.equal(gate.modelSelection.currentWebModelId, 'ge_portal');
      assert.equal(
        gate.modelSelection.currentWebSelectionStatus,
        'wrong-must-not-apply',
      );
      assert.equal(gate.modelSelection.currentWebMismatch, true);
      assert.equal(
        gate.modelSelection.directEvidence.tobKey,
        spec.directTobKey,
      );
      assert.equal(
        gate.modelSelection.directEvidence.rawRecordSha256,
        spec.directRawRecordSha256,
      );
      assert.equal(
        gate.modelSelection.directEvidence.activeZoningPointPhysicalIndex,
        spec.activeZoningPointPhysicalIndex,
      );
    } else if (spec.bindingClass === 'heuristic') {
      assert.equal(
        gate.modelSelection.status,
        'unconfirmed-heuristic-must-stay-open',
      );
      assert.equal(gate.modelSelection.selectedModelId, null);
      assert.equal(gate.modelSelection.candidateModelId, 'es_portal');
      assert.equal(gate.modelSelection.promotableToDirect, false);
      assert.equal(gate.modelSelection.currentWebModelId, 'es_portal');
      assert.equal(
        gate.modelSelection.currentWebSelectionStatus,
        'heuristic-not-authoritative-must-not-apply',
      );
      assert.equal(
        gate.modelSelection.heuristicEvidence.anchorPortalId,
        spec.anchorPortalId,
      );
    } else {
      assert.equal(gate.modelSelection.status, 'must-stay-open');
      assert.equal(gate.modelSelection.selectedModelId, null);
      assert.equal(gate.modelSelection.candidateModelId, null);
      assert.equal(gate.modelSelection.currentWebModelId, 'ge_portal');
      assert.equal(
        gate.modelSelection.currentWebSelectionStatus,
        'unsubstantiated-must-not-apply',
      );
      assert.equal(gate.modelSelection.heuristicEvidence, null);
      assert.equal(gate.modelSelection.directEvidence, null);
    }
  }

  assert.deepEqual(contract.currentWebProjection, {
    activeWorlds: 17,
    portalCount: 36,
    renderDataCount: 0,
    renderedGates: 0,
    visibleGates: 0,
    visibleInWorldGates: 0,
    resolvedModelCounts: { es_portal: 6, ge_portal: 30 },
    directCurrentModelMismatchCount: 4,
    filter: 'portal?.visible !== false && portal?.visibleInWorld !== false',
    filterOccurrences: 3,
    modelIdSource: 'explicit es/ge modelAssetId else exactAnchor ? es_portal : ge_portal',
    routeZpidSource: 'neighbor.direction.zpid ?? null',
  });
});

test('36 门可见性、动画、碰撞、Event 与落点全部保持 open', () => {
  const { decisionTable, contract } = liveBundle;
  for (const gate of decisionTable.gates) {
    assert.deepEqual(gate.visibility, {
      status: 'open-must-not-render',
      observed: null,
      runtimeClosed: false,
      inferenceFromStaticFlagsAllowed: false,
      currentWebVisible: false,
      currentWebVisibleInWorld: false,
      currentWebRendered: false,
    });
    assert.equal(gate.animation.status, 'open');
    assert.equal(gate.animation.runtimeObserved, null);
    assert.equal(gate.animation.runtimeClosed, false);
    assert.equal(gate.collision.status, 'open');
    assert.equal(gate.collision.authoritative, false);
    assert.equal(gate.collision.candidateAuthority, 'candidate-diagnostic-only');
    assert.equal(gate.event.status, 'open');
    assert.equal(gate.event.observed, null);
    assert.equal(gate.event.perGateBindingObserved, false);
    assert.equal(gate.landing.status, 'open');
    assert.equal(gate.landing.observed, null);
    assert.equal(gate.landing.rngSeed, null);
  }
  assert.equal(contract.closureMatrix.runtimeVisibility.observedGates, 0);
  assert.equal(contract.closureMatrix.runtimeVisibility.status, 'open');
  assert.equal(contract.closureMatrix.runtimeAnimation.status, 'open');
  assert.equal(contract.closureMatrix.runtimeCollision.status, 'open');
  assert.equal(contract.closureMatrix.runtimeEvent.status, 'open');
  assert.equal(contract.closureMatrix.runtimeLanding.status, 'open');
  assert.equal(contract.appCullBoundary.staticOnly, true);
  assert.equal(contract.appCullBoundary.runtimeVisibilityInferred, false);
  assert.deepEqual(contract.appCullBoundary.staticScanCounts, {
    clearByteBit0: 5,
    clearWordBit0: 37,
    directByteWriteOne: 7,
    orBit0: 44,
    readBit0: 13,
  });
  assert.equal(contract.residuals.every((entry) => entry.status === 'open'), true);
});

test('portal_1 归档证据与当前 Web es/ge-only 能力边界失败即阻断', () => {
  const { contract } = liveBundle;
  assert.equal(contract.portal1Archive.bytes, 582_544);
  assert.equal(
    contract.portal1Archive.sha256,
    '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
  );
  assert.equal(contract.portal1Archive.texture.fileName, 'portal_1_00.png');
  assert.equal(
    contract.portal1Archive.texture.sha256,
    'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
  );
  assert.equal(contract.portal1Archive.parser.blockCount, 24);
  assert.deepEqual(contract.portal1Archive.parser.shapeBlockIndexes, [8, 16]);
  assert.deepEqual(contract.portal1Archive.parser.textureFileNames, [
    'portal_1_00.png',
  ]);
  assert.deepEqual(contract.portal1Archive.parser.particleShapeBlockIndexes, [
    16,
  ]);
  assert.deepEqual(contract.nifModels.es_portal.renderableShapeBlockIndexes, [
    9, 17,
  ]);
  assert.deepEqual(contract.nifModels.ge_portal.renderableShapeBlockIndexes, [
    7, 18,
  ]);
  assert.deepEqual(contract.nifModels.el_portal.renderableShapeBlockIndexes, [
    4, 11,
  ]);
  assert.deepEqual(contract.nifModels.ge_fire02.renderableShapeBlockIndexes, []);
  assert.deepEqual(contract.nifModels.ge_fire02.texturedShapeBlockIndexes, [
    22, 34, 46,
  ]);
  assert.equal(contract.portal1Archive.particles.slotCount, 8060);
  assert.equal(contract.portal1Archive.particles.activeParticleCount, 1279);
  assert.equal(contract.portal1Archive.staticRenderablePrimitiveCount, 0);
  assert.equal(contract.portal1Archive.collisionCandidates.count, 1);
  assert.equal(contract.portal1Archive.collisionCandidates.triangleCount, 2);
  assert.equal(
    contract.portal1Archive.collisionCandidates.authority,
    'candidate-diagnostic-only',
  );
  assert.equal(contract.portal1Archive.webConversion.converted, false);
  assert.equal(contract.portal1Archive.webConversion.archived, true);
  assert.equal(contract.portal1Archive.webConversion.allowlisted, false);
  assert.equal(contract.portal1Archive.webConversion.modelRouteRegistered, false);
  assert.equal(contract.portal1Archive.webConversion.textureRouteRegistered, false);
  assert.equal(contract.portal1Archive.webConversion.importerModelSpecPresent, false);
  assert.equal(contract.portal1Archive.webConversion.runtimePackagePresent, false);
  assert.equal(contract.portal1Archive.webConversion.portalModelUrlAccepted, false);

  const baseRequest = {
    action: 'apply-direct-random-binding',
    targetModelId: 'portal_1',
    requestedGateCodes: ['G09', 'G15', 'G19', 'G24'],
    requestedVisibility: true,
    contractOnlyBoundary: true,
  };
  const evaluation = evaluatePortalWebApplyGate(
    baseRequest,
    CURRENT_WEB_PORTAL_CAPABILITIES,
  );
  assert.equal(evaluation.allowed, false);
  assert.deepEqual(evaluation.blockers, [
    'portal-model-not-allowlisted:portal_1',
    'portal-model-route-missing:portal_1',
    'portal-texture-route-missing:portal_1_00.png',
    'portal-importer-spec-missing:portal_1',
    'portal-model-not-converted:portal_1',
    'portal-runtime-package-missing:portal_1',
    'portal-visibility-runtime-unobserved',
    'e155-contract-only-no-product-wiring',
  ]);
  assert.throws(
    () => assertPortalWebApplyBoundary(
      baseRequest,
      CURRENT_WEB_PORTAL_CAPABILITIES,
    ),
    /E155_WEB_APPLY_REJECTED:portal-model-not-allowlisted:portal_1/u,
  );

  const expanded = cloneJson(CURRENT_WEB_PORTAL_CAPABILITIES);
  expanded.allowlistedModelIds.push('portal_1');
  expanded.importerModelIds.push('portal_1');
  expanded.convertedModelIds.push('portal_1');
  expanded.modelRouteModelIds.push('portal_1');
  expanded.textureRouteFileNames.push('portal_1_00.png');
  expanded.runtimePackageModelIds.push('portal_1');
  const stillBlocked = evaluatePortalWebApplyGate(baseRequest, expanded);
  assert.equal(stillBlocked.allowed, false);
  assert.deepEqual(stillBlocked.blockers, [
    'portal-visibility-runtime-unobserved',
    'e155-contract-only-no-product-wiring',
  ]);
});

test('door state、Event、NIF 候选碰撞与 Portal 可见性严格分离', () => {
  const { contract, evidenceSeparation } = liveBundle;
  assertPortalEvidenceSeparation(evidenceSeparation);
  assert.deepEqual(evidenceSeparation, {
    portalVisibility: {
      source: 'portal-nif-m-appculled-propagate-frame-state',
      observed: null,
      staticFlagsInferenceAllowed: false,
      currentWebFilterCannotProveOriginal: true,
    },
    doorState: {
      ownerEvidenceIds: ['E107', 'E112'],
      serverState: 'spawn+0x170',
      clientRequestOpcode: '0x8002',
      scope: 'door-state-and-client-request-only',
      equivalentToPortalVisibility: false,
    },
    collision: {
      nifCandidateAuthority: 'candidate-diagnostic-only',
      nifCandidateAuthoritativeBlockingApplied: false,
      webCanOccupyIntegrated: false,
      triggerBoxIsNotOriginalSpatialTree: true,
    },
    event: {
      e94EventTableRows: 0,
      e94SpawnGroupEventIdZeroRows: 32069,
      genericEventMsgStaticChainOnly: true,
      perGateBindingObserved: false,
      eventMsgQueueIsNotE94EventTable: true,
    },
    morphProjection: {
      morphExcludedRuntimeInferenceAllowed: false,
      originalRuntimeVisibility: null,
    },
  });
  assert.equal(contract.evidenceSeparation, evidenceSeparation);

  const badDoor = cloneJson(evidenceSeparation);
  badDoor.doorState.equivalentToPortalVisibility = true;
  assert.throws(
    () => assertPortalEvidenceSeparation(badDoor),
    /E155_DOOR_STATE_VISIBILITY_CONFLATION/u,
  );

  const badCollision = cloneJson(evidenceSeparation);
  badCollision.collision.nifCandidateAuthoritativeBlockingApplied = true;
  assert.throws(
    () => assertPortalEvidenceSeparation(badCollision),
    /E155_NIF_COLLISION_AUTHORITY_CONFLATION/u,
  );

  const badEvent = cloneJson(evidenceSeparation);
  badEvent.event.perGateBindingObserved = true;
  assert.throws(
    () => assertPortalEvidenceSeparation(badEvent),
    /E155_EVENT_PER_GATE_BINDING_CONFLATION/u,
  );

  const badEventRows = cloneJson(evidenceSeparation);
  badEventRows.event.e94EventTableRows = 1;
  assert.throws(
    () => assertPortalEvidenceSeparation(badEventRows),
    /E155_EVENT_TABLE_ROWS_MISMATCH/u,
  );

  const badVisibility = cloneJson(evidenceSeparation);
  badVisibility.portalVisibility.staticFlagsInferenceAllowed = true;
  assert.throws(
    () => assertPortalEvidenceSeparation(badVisibility),
    /E155_STATIC_FLAGS_RUNTIME_VISIBILITY_INFERENCE/u,
  );
});

test('负例：直接/启发式/无证据决定与可见性篡改全部拒绝', () => {
  const { decisionTable } = liveBundle;

  const badDirect = cloneJson(decisionTable);
  badDirect.gates.find((gate) => gate.code === 'G09').modelSelection
    .selectedModelId = 'es_portal';
  assert.throws(
    () => assertPortalStaticDecisionTable(badDirect),
    /E155_DIRECT_GATE_MODEL_MUST_BE_PORTAL_1:G09/u,
  );

  const badHeuristic = cloneJson(decisionTable);
  badHeuristic.gates.find((gate) => gate.code === 'G01').modelSelection
    .selectedModelId = 'es_portal';
  assert.throws(
    () => assertPortalStaticDecisionTable(badHeuristic),
    /E155_HEURISTIC_MODEL_PROMOTED:G01/u,
  );

  const badNoEvidence = cloneJson(decisionTable);
  badNoEvidence.gates.find((gate) => gate.code === 'G02').modelSelection
    .selectedModelId = 'ge_portal';
  assert.throws(
    () => assertPortalStaticDecisionTable(badNoEvidence),
    /E155_NO_EVIDENCE_MODEL_ASSIGNED:G02/u,
  );

  const badVisible = cloneJson(decisionTable);
  badVisible.gates[5].visibility.currentWebRendered = true;
  assert.throws(
    () => assertPortalStaticDecisionTable(badVisible),
    /E155_GATE_VISIBILITY_MUST_STAY_OPEN:G06/u,
  );

  const badInference = cloneJson(decisionTable);
  badInference.gates[0].visibility.inferenceFromStaticFlagsAllowed = true;
  assert.throws(
    () => assertPortalStaticDecisionTable(badInference),
    /E155_STATIC_FLAGS_CANNOT_PROVE_VISIBILITY:G01/u,
  );

  const badAnimation = cloneJson(decisionTable);
  badAnimation.gates[8].animation.status = 'closed-runtime';
  assert.throws(
    () => assertPortalStaticDecisionTable(badAnimation),
    /E155_GATE_ANIMATION_MUST_STAY_OPEN:G09/u,
  );

  const badRuntimeClaim = cloneJson(decisionTable);
  badRuntimeClaim.runtimeClaim = true;
  assert.throws(
    () => assertPortalStaticDecisionTable(badRuntimeClaim),
    /E155_RUNTIME_CLAIM_MUST_BE_FALSE/u,
  );

  const badCounts = cloneJson(decisionTable);
  badCounts.counts.directDeterminateGates = 5;
  assert.throws(
    () => assertPortalStaticDecisionTable(badCounts),
    /E155_COUNTS_DIRECT_MISMATCH/u,
  );

  const badCombinedZpid = cloneJson(decisionTable);
  badCombinedZpid.gates.find((gate) => gate.code === 'G29').identity.routeZpid = 61;
  assert.throws(
    () => assertPortalStaticDecisionTable(badCombinedZpid),
    /E155_COMBINED_ZONE_ROUTE_ZPID_MUST_BE_NULL:G29/u,
  );

  const missingGate = cloneJson(decisionTable);
  missingGate.gates.pop();
  assert.throws(
    () => assertPortalStaticDecisionTable(missingGate),
    /E155_GATE_SEQUENCE_MISMATCH/u,
  );
});

test('输出四件 exact-set、双写确定性、manifest 自排除与 CLI 回读', async () => {
  const outputDirectory = path.join(temporaryRoot, 'exact-output');
  const first = await writePortalStaticBindingArtifacts({ outputDirectory });
  assert.equal(first.status, 'written-double-write-readback-verified');
  assert.equal(first.doubleWriteStable, true);
  assert.equal(first.readbackPasses, 2);
  const exact = inspectExactOutputDirectory(outputDirectory);
  assert.equal(exact.ok, true);
  assert.deepEqual(exact.entries, [...E155_ARTIFACT_NAMES].sort());
  assert.deepEqual(exact.missing, []);
  assert.deepEqual(exact.extra, []);
  assert.equal(exact.nonRegular.length, 0);

  const manifestPath = path.join(outputDirectory, 'manifest.json');
  const manifestBuffer = fs.readFileSync(manifestPath);
  const manifest = JSON.parse(manifestBuffer.toString('utf8'));
  assert.equal(manifest.selfExcluded, true);
  assert.equal(
    manifest.artifacts.some((entry) => entry.name === 'manifest.json'),
    false,
  );
  assert.deepEqual(
    manifest.artifacts.map((entry) => entry.name),
    ['contract.json', 'decision-table.json', 'report.md'],
  );
  for (const artifact of manifest.artifacts) {
    const buffer = fs.readFileSync(path.join(outputDirectory, artifact.name));
    assert.equal(buffer.length, artifact.bytes);
    assert.equal(sha256(buffer), artifact.sha256);
  }

  const second = await writePortalStaticBindingArtifacts({ outputDirectory });
  assert.equal(second.assertEqual, true);
  assert.equal(second.doubleWriteStable, true);
  assert.equal(
    sha256(fs.readFileSync(manifestPath)),
    sha256(manifestBuffer),
  );

  const before = directoryHashes(outputDirectory);
  const verify = await runCli([], { outputDirectory });
  assert.equal(verify.mode, 'verify');
  assert.equal(verify.exitCode, 0);
  assert.equal(verify.noArg, true);
  assert.equal(verify.status, 'verified');
  assert.equal(verify.readbackMatch, true);
  assert.equal(verify.assertionsCount >= 55, true);
  assert.equal(verify.failedAssertions, 0);
  assert.deepEqual(directoryHashes(outputDirectory), before);

  const verifyFlag = await runCli(['--verify'], { outputDirectory });
  assert.equal(verifyFlag.mode, 'verify');
  assert.equal(verifyFlag.exitCode, 0);
  assert.equal(verifyFlag.noArg, false);

  const verifyFunction = await verifyPortalStaticBindingArtifacts({
    outputDirectory,
  });
  assert.equal(verifyFunction.status, 'verified');
  assert.equal(verifyFunction.readbackMatch, true);
});

test('CLI 参数互斥、帮助、未知参数与不安全输出目录 fail-closed', async () => {
  assert.deepEqual(parseCliArgs([]), {
    mode: 'verify',
    noArg: true,
    verify: true,
    write: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--help']), {
    mode: 'help',
    noArg: false,
    verify: false,
    write: false,
    help: true,
  });
  assert.deepEqual(parseCliArgs(['--write']), {
    mode: 'write',
    noArg: false,
    verify: false,
    write: true,
    help: false,
  });
  assert.throws(() => parseCliArgs('--write'), /argv must be an array/u);
  assert.throws(
    () => parseCliArgs(['--write', '--verify']),
    /--verify cannot be combined with --write/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--verify']),
    /--help cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );

  const stdout = [];
  const stderr = [];
  const help = await runCli(['--help'], {
    stdout: (value) => stdout.push(value),
    stderr: (value) => stderr.push(value),
  });
  assert.equal(help.mode, 'help');
  assert.equal(help.exitCode, 0);
  assert.deepEqual(stderr, []);
  assert.match(stdout.join(''), /--write/u);
  assert.match(stdout.join(''), /--verify/u);

  const errorOut = [];
  const errorErr = [];
  const error = await runCli(['--unknown'], {
    stdout: (value) => errorOut.push(value),
    stderr: (value) => errorErr.push(value),
  });
  assert.equal(error.mode, 'error');
  assert.equal(error.exitCode, 1);
  assert.deepEqual(errorOut, []);
  assert.deepEqual(errorErr, ['unknown or positional argument: --unknown\n']);

  const unsafeOutput = path.join(temporaryRoot, 'unsafe-output');
  fs.mkdirSync(unsafeOutput, { recursive: true });
  const sentinel = path.join(unsafeOutput, 'sentinel.txt');
  fs.writeFileSync(sentinel, 'do-not-delete\n');
  await assert.rejects(
    () => writePortalStaticBindingArtifacts({ outputDirectory: unsafeOutput }),
    /E155_OUTPUT_EXTRA_ENTRY:.*|E155_OUTPUT_EXACT_SET_MISMATCH|unexpected output entry/u,
  );
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'do-not-delete\n');
  assert.deepEqual(fs.readdirSync(unsafeOutput), ['sentinel.txt']);

  const missingOut = path.join(temporaryRoot, 'missing-output');
  await assert.rejects(
    () => verifyPortalStaticBindingArtifacts({ outputDirectory: missingOut }),
    /E155_OUTPUT_DIRECTORY_MISSING|ENOENT/u,
  );
  assert.equal(fs.existsSync(missingOut), false);
});
