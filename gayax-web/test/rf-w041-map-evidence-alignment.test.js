import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W041_ACTIVE_ZONE_IDS,
  RF_W041_ALIAS_MAP,
  RF_W041_CONTRACT_SCHEMA,
  RF_W041_FROZEN_INPUTS,
  RF_W041_GAME_APP_EVIDENCE_TIME_SNAPSHOT,
  RF_W041_GROUND_OFFSET_FIXTURE_IDS,
  RF_W041_RESIDUAL_REGISTER_SCHEMA,
  RF_W041_RESIDUAL_SPECS,
  RF_W041_ROTATION_FIXTURE_IDS,
  RF_W041_WORK_RECORD_PATH,
  assertRfW041ContractInvariants,
  assertRfW041ResidualRegisterInvariants,
  axisSwapRotation,
  buildRfW041Contract,
  buildRfW041ResidualRegister,
  clientRotationFromTrig,
  loadRfW041FrozenInputs,
  rebuildRfW041ContractFromDocuments,
  recomputeEnvironmentGroundOffset,
  recomputeEnvironmentModelMatrix,
  stableJson,
  webglRotationQuarter,
} from '../src/rf-w041-map-evidence-alignment-contract.js';
import {
  RF_W041_ASSERTION_NAMES,
  RF_W041_MANIFEST_SCHEMA,
  RF_W041_OUTPUT_DIRECTORY_RELATIVE,
  RF_W041_VERIFIER_ARTIFACT_NAMES,
  createRfW041Bundle,
  inspectRfW041WorkRecord,
  parseRfW041VerifierArgs,
  runRfW041OutputMutationChecks,
  runRfW041VerifierCli,
  verifyRfW041BundleIntegrity,
  verifyRfW041OutputDirectory,
  writeRfW041Artifacts,
} from '../scripts/verify-rf-w041-map-evidence-alignment.mjs';
import {
  parseRfW041QaArgs,
  runRfW041LiveAudit,
  runRfW041QaCli,
} from '../scripts/qa-rf-w041-map-evidence-alignment.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(webRoot, '..');
const e148ContractPath = path.resolve(
  webRoot,
  'output',
  'reverse-e148-original-transform-elevation-bridge-closure',
  'original-transform-elevation-contract.json',
);

let liveInputs;
let liveBundle;
let liveContract;
let liveResiduals;
let liveE148Contract;
let temporaryRoots;

before(() => {
  temporaryRoots = [];
  liveInputs = loadRfW041FrozenInputs();
  liveBundle = createRfW041Bundle({ frozenInputs: liveInputs });
  liveContract = liveBundle.contract;
  liveResiduals = liveBundle.residualRegister;
  liveE148Contract = JSON.parse(
    fs.readFileSync(e148ContractPath, 'utf8'),
  );
});

after(() => {
  for (const root of temporaryRoots) {
    const resolvedRoot = path.resolve(root);
    const resolvedTmp = path.resolve(os.tmpdir());
    if (
      resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
      && path.basename(resolvedRoot).startsWith(
        'gayax-rf-w041-',
      )
    ) {
      fs.rmSync(resolvedRoot, { recursive: true, force: true });
    }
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

function round(value, digits = 12) {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function independentClientRotation(yawRadians, flags) {
  const yawCosine = Math.cos(yawRadians);
  const yawSine = Math.sin(yawRadians);
  const yaw = [
    yawCosine,
    yawSine,
    0,
    -yawSine,
    yawCosine,
    0,
    0,
    0,
    1,
  ];
  if (flags === 0) return yaw;
  const quarterTurn = (flags & 0xff) % 4;
  const axisCosine = [1, 0, -1, 0][quarterTurn];
  const axisSine = [0, 1, 0, -1][quarterTurn];
  const axis = (flags & 0x8000) === 0
    ? [
      1,
      0,
      0,
      0,
      axisCosine,
      axisSine,
      0,
      -axisSine,
      axisCosine,
    ]
    : [
      axisCosine,
      0,
      -axisSine,
      0,
      1,
      0,
      axisSine,
      0,
      axisCosine,
    ];
  return Array.from({ length: 9 }, (_, index) => {
    const row = Math.floor(index / 3);
    const column = index % 3;
    return (
      yaw[row * 3] * axis[column]
      + yaw[row * 3 + 1] * axis[3 + column]
      + yaw[row * 3 + 2] * axis[6 + column]
    );
  });
}

function independentGroundOffset(bounds, yawRadians, flags) {
  if (!bounds?.min || !bounds?.max) return 0;
  const rotation = axisSwapRotation(
    independentClientRotation(yawRadians, flags),
  );
  const minimumY =
    Math.min(
      rotation[1] * bounds.min[0],
      rotation[1] * bounds.max[0],
    )
    + Math.min(
      rotation[4] * bounds.min[1],
      rotation[4] * bounds.max[1],
    )
    + Math.min(
      rotation[7] * bounds.min[2],
      rotation[7] * bounds.max[2],
    );
  return -minimumY;
}

function zoneRow(contract, zoneId) {
  return contract.crossEvidence.activeZoneMatrix.find(
    (row) => row.zoneId === zoneId,
  );
}

function assertContractFailure(
  mutator,
  pattern = /RF-W041/,
) {
  const forged = structuredClone(liveContract);
  mutator(forged);
  assert.throws(
    () => assertRfW041ContractInvariants(forged),
    pattern,
  );
}

function assertDocumentFailure(mutator, pattern = /RF-W041/) {
  const documents = structuredClone(liveInputs.documents);
  mutator(documents);
  assert.throws(
    () => rebuildRfW041ContractFromDocuments({
      frozenInputs: liveInputs,
      documents,
    }),
    pattern,
  );
}

function assertFrozenInputFailure(mutator, pattern = /RF-W041/) {
  const frozenInputs = {
    ...liveInputs,
    groups: structuredClone(liveInputs.groups),
    workspaceSources: structuredClone(liveInputs.workspaceSources),
  };
  mutator(frozenInputs);
  assert.throws(
    () => buildRfW041Contract({ frozenInputs }),
    pattern,
  );
}

function makePinnedFixtureGroups() {
  const contents = new Map([
    [
      'E144',
      {
        'acceptance-contract.json': '{}\n',
        'active-interior-coverage-matrix.json': '{}\n',
        'evidence.json': '{}\n',
        'grounding-candidate-matrix.json': '{}\n',
        'manifest.json': '{}\n',
        'source-transform-contract.json': '{}\n',
      },
    ],
    [
      'E147',
      {
        'acceptance-contract.json': '{}\n',
        'bridge-footprint-candidate-matrix.json': '{}\n',
        'evidence.json': '{}\n',
        'manifest.json': '{}\n',
        'scene-graph-transform-matrix.json': '{}\n',
        'terrain-recovery-matrix.json': '{}\n',
      },
    ],
    [
      'E148',
      {
        'acceptance-contract.json': '{}\n',
        'bridge-semantics-matrix.json': '{}\n',
        'evidence.json': '{}\n',
        'manifest.json': '{}\n',
        'mismatch-step-mapping-matrix.json': '{}\n',
        'original-transform-elevation-contract.json': '{}\n',
      },
    ],
    [
      'RF-W036',
      {
        'active-zone-matrix.json': '{}\n',
        'classification-matrix.json': '{}\n',
        'manifest.json': '{}\n',
        'report.json': '{}\n',
        'report.md': '{}\n',
        'zone199-bridge-ge-bridge05.png': '{}\n',
        'zone299-village-weiowa.png': '{}\n',
        'zone410-nita.png': '{}\n',
        'zone499-guojie.png': '{}\n',
      },
    ],
    [
      'RF-W038',
      {
        'browser-witness.json': '{}\n',
        'manifest.json': '{}\n',
        'matrix.json': '{}\n',
        'report.json': '{}\n',
        'report.md': '{}\n',
        'zone120-missing-failclosed.png': '{}\n',
        'zone131-interior-code2.png': '{}\n',
        'zone199-bridge-code2.png': '{}\n',
        'zone299-slope-code2.png': '{}\n',
        'zone410-outdoor-code2.png': '{}\n',
      },
    ],
  ]);
  return [...contents].map(([id, files]) => ({
    id,
    role: `${id}-fixture`,
    directory: `fixture/${id}`,
    files: Object.fromEntries(
      Object.entries(files).map(([name, text]) => {
        const buffer = Buffer.from(text, 'utf8');
        return [
          name,
          {
            bytes: buffer.length,
            sha256: sha256(buffer),
          },
        ];
      }),
    ),
  }));
}

function buildPinnedFixture() {
  const root = makeTempDirectory('gayax-rf-w041-inputs-');
  const groups = makePinnedFixtureGroups();
  for (const group of groups) {
    const directory = path.join(root, group.directory);
    fs.mkdirSync(directory, { recursive: true });
    for (const name of Object.keys(group.files)) {
      fs.writeFileSync(
        path.join(directory, name),
        '{}\n',
      );
    }
  }
  return { root, groups };
}

test('RF-W041 真实跨证据事实：37 输入、Active17、13/4 地形与 4558/5426 候选', () => {
  assert.equal(liveContract.schema, RF_W041_CONTRACT_SCHEMA);
  assert.equal(liveContract.workItem, 'RF-W041');
  assert.equal(liveContract.issue, '#124');
  assert.equal(liveContract.round, 123);
  assert.equal(liveContract.shadowOnly, true);
  assert.equal(liveContract.productIntegrationApplied, false);
  assert.equal(liveContract.runtimeExecutionClaim, false);
  assert.equal(liveContract.originalParityClaim, false);
  assert.deepEqual(liveContract.activeSet.activeZoneIds, [
    ...RF_W041_ACTIVE_ZONE_IDS,
  ]);
  assert.deepEqual(liveContract.activeSet.aliasMap, RF_W041_ALIAS_MAP);
  assert.equal(liveContract.activeSet.activeSetContainsShadow420, false);
  assert.equal(
    liveContract.crossEvidence.activeZoneMatrix.some(
      (row) => row.zoneId === '420',
    ),
    false,
  );
  assert.equal(liveContract.inputs.exactFileCount, 37);
  assert.equal(liveContract.inputs.aggregateBytes, 60_240_200);
  assert.equal(
    liveContract.inputs.aggregateManifestSha256,
    'da18463be200598bb939f45f3ba02fe6b1b01532766720d03bbb656da7738917',
  );
  assert.deepEqual(
    liveContract.inputs.groups.map((group) => [
      group.id,
      group.exactFileSet.length,
      group.totalBytes,
    ]),
    [
      [
        'E144',
        6,
        20_100_188,
      ],
      [
        'E147',
        6,
        2_334_823,
      ],
      [
        'E148',
        6,
        27_133_182,
      ],
      [
        'RF-W036',
        9,
        4_585_845,
      ],
      [
        'RF-W038',
        10,
        6_086_162,
      ],
    ],
  );
  assert.equal(liveContract.inputs.workspaceSourceCount, 7);
  assert.equal(
    liveContract.inputs.workspaceSources.some(
      (entry) => entry.logicalPath
        === 'gayax-web/public/game-app.js',
    ),
    false,
  );
  assert.equal(
    liveContract.transformAlignment.shippedPolicy
      .workspaceSources.allPinnedAndAnchored,
    true,
  );
  assert.deepEqual(
    liveContract.transformAlignment.shippedPolicy.workspaceSources
      .evidenceTimeObservations,
    [RF_W041_GAME_APP_EVIDENCE_TIME_SNAPSHOT],
  );
  assert.equal(
    RF_W041_GAME_APP_EVIDENCE_TIME_SNAPSHOT
      .excludedFromFrozenInputs,
    true,
  );
  assert.equal(liveContract.summary.presentTerrainZoneCount, 13);
  assert.equal(liveContract.summary.missingTerrainZoneCount, 4);
  assert.equal(liveContract.summary.e148MappingRowCount, 12_873);
  assert.equal(liveContract.summary.e148MismatchCandidateCount, 4_558);
  assert.equal(liveContract.summary.e148TerrainAnchoredCount, 3_675);
  assert.equal(liveContract.summary.e148SourceElevationCount, 883);
  assert.equal(liveContract.summary.e148TerrainDeltaCount, 11_775);
  assert.equal(liveContract.summary.e148BridgeClassifiedShapeCount, 5_426);
  assert.equal(liveContract.summary.e148BridgeUsableShapeCount, 5_115);
  assert.equal(liveContract.summary.e148BridgeSkippedShapeCount, 311);
  assert.equal(liveContract.bridgeAlignment.semanticBridgeCount, null);
  assert.equal(
    liveContract.bridgeAlignment.candidateCountPromotedToSemanticCount,
    false,
  );
  assert.deepEqual(liveContract.bridgeAlignment.semanticLabels, {
    deck: null,
    pier: null,
    approachSlab: null,
    status: 'open-not-inferred-from-name-or-ancestor-tokens',
  });
  assert.equal(
    liveContract.transformAlignment.originalLoaderBoundary
      .directCallScan.totalDirectCallCount,
    176,
  );
  assert.equal(
    liveContract.transformAlignment.originalLoaderBoundary
      .directCallScan.terrainSamplerDirectCallCount,
    0,
  );
  assert.equal(liveResiduals.schema, RF_W041_RESIDUAL_REGISTER_SCHEMA);
  assert.equal(liveResiduals.residuals.length, 12);
  assert.deepEqual(
    liveResiduals.residuals.map((entry) => entry.id),
    RF_W041_RESIDUAL_SPECS.map((entry) => entry.id),
  );
  assert.equal(
    liveResiduals.residuals.every((entry) => entry.status === 'open'),
    true,
  );
  const workRecord = inspectRfW041WorkRecord();
  assert.deepEqual(workRecord.mismatches, []);
  assert.equal(
    workRecord.identity.logicalPath,
    RF_W041_WORK_RECORD_PATH,
  );
});

test('RF-W041 E148 8 个旋转与 4 个 groundOffset 夹具独立复算', () => {
  const transformEvidence = liveE148Contract.transformEvidence;
  assert.deepEqual(
    transformEvidence.rotationFixtures.map((entry) => entry.id),
    [...RF_W041_ROTATION_FIXTURE_IDS],
  );
  for (const fixture of transformEvidence.rotationFixtures) {
    const client = independentClientRotation(
      fixture.yawRadians,
      fixture.flags,
    );
    const webgl = axisSwapRotation(client);
    assert.deepEqual(
      client.map((value) => round(value, 12)),
      fixture.clientRotationFlatRowMajor,
      `${fixture.id} client`,
    );
    assert.deepEqual(
      webgl.map((value) => round(value, 12)),
      fixture.webglRotationFlatRowMajor,
      `${fixture.id} webgl`,
    );
    const moduleClient = clientRotationFromTrig(
      fixture.yawRadians,
      fixture.flags,
    );
    const moduleWebgl = webglRotationQuarter(
      fixture.yawRadians,
      fixture.flags,
    );
    assert.ok(
      client.every(
        (value, index) => Math.abs(value - moduleClient[index]) <= 1e-12,
      ),
    );
    assert.ok(
      webgl.every(
        (value, index) => Math.abs(value - moduleWebgl[index]) <= 1e-12,
      ),
    );
    const maxDifference = Math.max(
      ...axisSwapRotation(moduleClient).map((value, index) => (
        Math.abs(value - moduleWebgl[index])
      )),
    );
    assert.equal(maxDifference, fixture.maxAbsDifference);
  }

  assert.deepEqual(
    transformEvidence.groundOffsetFixtures.map((entry) => entry.id),
    [...RF_W041_GROUND_OFFSET_FIXTURE_IDS],
  );
  for (const fixture of transformEvidence.groundOffsetFixtures) {
    const rotation = axisSwapRotation(
      independentClientRotation(fixture.yawRadians, fixture.flags),
    );
    const offset = independentGroundOffset(
      fixture.bounds,
      fixture.yawRadians,
      fixture.flags,
    );
    const effectiveScale = 0.05 * 2;
    const appliedOffset = fixture.anchorToTerrain ? offset : 0;
    const baseY = 10 + appliedOffset * effectiveScale;
    const matrix = [
      rotation[0] * effectiveScale,
      rotation[1] * effectiveScale,
      rotation[2] * effectiveScale,
      0,
      rotation[3] * effectiveScale,
      rotation[4] * effectiveScale,
      rotation[5] * effectiveScale,
      0,
      rotation[6] * effectiveScale,
      rotation[7] * effectiveScale,
      rotation[8] * effectiveScale,
      0,
      100,
      baseY,
      200,
      1,
    ].map((value) => round(value, 6));
    assert.deepEqual(matrix, fixture.expectedWebglMatrix);
    assert.equal(
      round(appliedOffset, 6),
      fixture.expectedGroundOffset,
    );
    assert.equal(round(baseY, 6), fixture.expectedPlacementBaseY);
    const moduleOffset = recomputeEnvironmentGroundOffset(
      fixture.bounds,
      fixture.yawRadians,
      fixture.flags,
    );
    assert.equal(
      round(moduleOffset, 6),
      round(offset, 6),
    );
    const rebuilt = recomputeEnvironmentModelMatrix(
      {
        x: 100,
        y: 200,
        yawRadians: fixture.yawRadians,
        flags: fixture.flags,
        scale: 2,
      },
      {
        elevation: 10,
        bounds: fixture.bounds,
        recommendedScale: 0.05,
        anchorToTerrain: fixture.anchorToTerrain,
      },
    );
    assert.deepEqual(
      rebuilt.matrix.map((value) => round(value, 6)),
      fixture.expectedWebglMatrix,
    );
  }
  assert.equal(
    liveContract.transformAlignment.rotation.fixtureCount,
    8,
  );
  assert.equal(
    liveContract.transformAlignment.rotation.lowBytePeriodicity
      .checkedFlagCount,
    512,
  );
  assert.equal(
    liveContract.transformAlignment.groundOffset.fixtureCount,
    4,
  );
});

test('RF-W041 失败闭合：220/320 不提升、失败零不合并、别名与历史 null 保留', () => {
  const zone220 = zoneRow(liveContract, '220');
  const zone320 = zoneRow(liveContract, '320');
  for (const row of [zone220, zone320]) {
    assert.equal(row.e147.vmdkHeightRecoverable, true);
    assert.equal(row.e147.vmdkTinfoPresent, false);
    assert.equal(row.e147.existingTinfoFile, false);
    assert.equal(row.e147.mutationAllowed, false);
    assert.equal(row.e147.webTerrainMetadataPresent, false);
    assert.equal(row.terrain.available, false);
    assert.equal(row.w038.terrainAvailable, false);
    assert.equal(row.w038.server.returnCode, null);
    assert.equal(row.w038.server.usedCode2, false);
    assert.equal(row.w038.server.appliedToMovement, false);
    assert.equal(row.w038.server.appliedBaseHeightWorld, null);
    assert.equal(row.w038.server.ground, 0);
    assert.equal(
      row.terrain.zeroClassification,
      'missing-terrain-failure-fallback-zero',
    );
    assert.equal(row.alignment.e147RecoverableHeightNotPromoted, true);
  }
  for (const zoneId of ['120', '220', '320', '520']) {
    const row = zoneRow(liveContract, zoneId);
    assert.equal(
      row.terrain.zeroClassification,
      'missing-terrain-failure-fallback-zero',
    );
    assert.equal(row.w038.server.blocker.code, 'terrain-unavailable');
  }
  const zone410 = zoneRow(liveContract, '410');
  assert.deepEqual(
    {
      available: zone410.w038.terrainAvailable,
      returnCode: zone410.w038.server.returnCode,
      usedCode2: zone410.w038.server.usedCode2,
      appliedToMovement: zone410.w038.server.appliedToMovement,
      appliedBaseHeightWorld:
        zone410.w038.server.appliedBaseHeightWorld,
      fallbackGround: zone410.w038.server.fallbackGround,
      ground: zone410.w038.server.ground,
      blocker: zone410.w038.server.blocker,
      zeroClassification: zone410.terrain.zeroClassification,
    },
    {
      available: true,
      returnCode: 2,
      usedCode2: true,
      appliedToMovement: true,
      appliedBaseHeightWorld: 0,
      fallbackGround: 0,
      ground: 0,
      blocker: null,
      zeroClassification: 'authoritative-terrain-zero',
    },
  );
  assert.equal(zoneRow(liveContract, '122').canonicalSceneId, '222');
  assert.equal(zoneRow(liveContract, '322').canonicalSceneId, '222');
  assert.equal(zoneRow(liveContract, '122').isAlias, true);
  assert.equal(zoneRow(liveContract, '322').isAlias, true);
  for (const row of liveContract.crossEvidence.activeZoneMatrix.filter(
    (entry) => entry.category === 'interior',
  )) {
    assert.equal(row.w036Historical.counts, null);
    assert.equal(row.w036Historical.grounding, null);
    assert.equal(row.w036Historical.mappedBaselineZone, false);
    assert.equal(row.alignment.w036HistoricalNullPreserved, true);
  }
  assert.equal(
    liveContract.crossEvidence.w036HistoricalNullProvenance
      .historicalNullsRepresentZero,
    false,
  );
  assert.equal(
    liveContract.terrainAlignment.e147HeightOnlyRecoveryPromoted,
    false,
  );
  assert.equal(
    liveContract.terrainAlignment.activeInteriorClientTerrainPackageIds
      .length,
    0,
  );
});

test('RF-W041 伪造对齐合同全部 fail-closed', () => {
  assertContractFailure(
    (contract) => {
      const row = zoneRow(contract, '220');
      row.terrain.available = true;
      row.w038.terrainAvailable = true;
      row.w038.server.returnCode = 2;
      row.w038.server.usedCode2 = true;
      row.w038.server.appliedToMovement = true;
      row.w038.server.appliedBaseHeightWorld = 0;
      row.alignment.e147RecoverableHeightNotPromoted = false;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      const row = zoneRow(contract, '120');
      row.terrain.zeroClassification = 'authoritative-terrain-zero';
      row.w038.server.appliedBaseHeightWorld = 0;
      row.w038.server.usedCode2 = true;
      row.w038.server.returnCode = 2;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.activeSet.activeZoneIds.push('420');
      contract.activeSet.activeZoneCount = 18;
      contract.crossEvidence.activeZoneMatrix.push(
        structuredClone(zoneRow(contract, '410')),
      );
      contract.crossEvidence.activeZoneMatrix.at(-1).zoneId = '420';
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.activeSet.aliasMap['322'] = '321';
      zoneRow(contract, '322').canonicalSceneId = '321';
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      const row = zoneRow(contract, '121');
      row.w036Historical.counts = { mappedTotal: 0 };
      row.alignment.w036HistoricalNullPreserved = false;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.bridgeAlignment.semanticLabels.deck = 'inferred-deck';
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.bridgeAlignment.semanticBridgeCount = 52;
      contract.bridgeAlignment.candidateCountPromotedToSemanticCount = true;
      contract.bridgeAlignment.bridgeW036Boundary.semanticBridgeCount = 52;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.presentation.commonPolicy.scale = 0.1;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.presentation.commonPolicy
        .authoritativeCollision = true;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.presentation.comparisons[0].matched = false;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.originalLoaderBoundary
        .directCallScan.terrainSamplerDirectCallCount = 1;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.runtimeBoundary.runtimeCorrectionApproved = true;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.runtimeBoundary.runtimeCorrectionApplied = true;
      contract.runtimeBoundary.assetRelocationApplied = 1;
    },
    /RF-W041/,
  );
  assertContractFailure(
    (contract) => {
      contract.workRecord.originalLocator[0] = 'forged locator';
    },
    /RF-W041/,
  );

  const forgedResiduals = structuredClone(liveResiduals);
  forgedResiduals.residuals[0].status = 'closed';
  assert.throws(
    () => assertRfW041ResidualRegisterInvariants(forgedResiduals),
    /RF-W041/,
  );
  const promotedResiduals = structuredClone(liveResiduals);
  promotedResiduals.summary.assetRelocationApplied = 1;
  assert.throws(
    () => assertRfW041ResidualRegisterInvariants(promotedResiduals),
    /RF-W041/,
  );
});

test('RF-W041 源文档篡改：E148 桥标签、直接调用与 E147 tinfo 提升均被拒绝', () => {
  const forgedBridge = structuredClone(liveInputs.documents);
  forgedBridge.e148.bridgeMatrix.bridgeContract
    .semanticLabelContract.deck = 'inferred';
  assert.throws(
    () => rebuildRfW041ContractFromDocuments({
      frozenInputs: liveInputs,
      documents: forgedBridge,
    }),
    /e148-bridge-label-contract-mismatch/,
  );

  const forgedDirectCall = structuredClone(liveInputs.documents);
  const ordinarySpan = forgedDirectCall.e148
    .originalTransformContract.binaryEvidence.functionSpans.find(
      (span) => span.id === 'loadSceneTransform',
    );
  ordinarySpan.directCalls[0].resolvedTarget = '0x00581850';
  assert.throws(
    () => rebuildRfW041ContractFromDocuments({
      frozenInputs: liveInputs,
      documents: forgedDirectCall,
    }),
    /e148-direct-call/,
  );

  const forgedE147 = structuredClone(liveInputs.documents);
  const row220 = forgedE147.e147.terrainRecoveryMatrix
    .recoveryRows.find((row) => row.zoneId === '220');
  row220.tinfoRecoverable = true;
  row220.existingTinfoFile = true;
  assert.throws(
    () => rebuildRfW041ContractFromDocuments({
      frozenInputs: liveInputs,
      documents: forgedE147,
    }),
    /e147-recovery-row-mismatch/,
  );

  const forgedW038 = structuredClone(liveInputs.documents);
  const row220W038 = forgedW038.w038.matrix.entries.find(
    (row) => row.zoneId === '220',
  );
  row220W038.terrainAvailable = true;
  assert.throws(
    () => rebuildRfW041ContractFromDocuments({
      frozenInputs: liveInputs,
      documents: forgedW038,
    }),
    /w038-terrain-availability-mismatch/,
  );
});

test('RF-W041 E147 深字段篡改：inventory、summary、tinfo、pinned raw 与 recovery rows 均 fail-closed', () => {
  assertDocumentFailure(
    (documents) => {
      documents.e147.terrainRecoveryMatrix.rawVmdkInventory
        .directory.path = '/forged/zoned';
    },
    /e147-raw-vmdk-inventory-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e147.terrainRecoveryMatrix.rawVmdkInventory
        .height220.decodedStats.zeroCells += 1;
    },
    /e147-raw-vmdk-inventory-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e147.terrainRecoveryMatrix.summary
        .syntheticTinfoPredictionCount = 1;
    },
    /e147-terrain-summary-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e147.terrainRecoveryMatrix.policy.mutationAllowed = true;
    },
    /e147-terrain-policy-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e147.terrainRecoveryMatrix
        .syntheticTinfoPredictions[0].predictedHistogram[0] += 1;
    },
    /e147-synthetic-tinfo-contract-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e147.terrainRecoveryMatrix.pinnedFrozenRaw[0]
        .decodedHeightStats.cells += 1;
    },
    /e147-pinned-frozen-raw-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.e147.terrainRecoveryMatrix
        .recoveryRows.find((entry) => entry.zoneId === '220');
      row.recoveryClass = 'frozen-archived';
    },
    /e147-recovery-row-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e147.terrainRecoveryMatrix.clientTerrainInventory
        .fingerprintSha256 = '0'.repeat(64);
    },
    /e147-client-terrain-inventory-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e147.evidence.residuals[0].area = 'forged-area';
    },
    /e147-evidence-residual-mismatch/,
  );
});

test('RF-W041 E148 深字段篡改：top-level scan、nonordinary span、bridge classification 与 residual area 均 fail-closed', () => {
  assertDocumentFailure(
    (documents) => {
      documents.e148.originalTransformContract.binaryEvidence
        .spanDirectCallScan.instructionCount += 1;
    },
    /e148-top-level-span-scan-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.e148.originalTransformContract
        .binaryEvidence.spanDirectCallScan.spans.find(
          (entry) => entry.id === 'axisX',
        );
      row.decodedByteCount += 1;
    },
    /e148-top-level-span-scan-rows-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const span = documents.e148.originalTransformContract
        .binaryEvidence.functionSpans.find(
          (entry) => entry.id === 'axisX',
        );
      span.name = 'FUN_forged';
    },
    /e148-direct-call-span-metadata-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e148.bridgeMatrix.bridgeContract
        .classificationRule = 'inferred-by-name';
    },
    /e148-bridge-classification-contract-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e148.bridgeMatrix.bridgeContract
        .classificationEvidenceGrade = 'A-runtime';
    },
    /e148-bridge-classification-contract-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e148.originalTransformContract.terrainContract
        .zones[0].width += 1;
    },
    /e148-terrain-geometry-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e148.evidence.residuals[0].area = 'forged-area';
    },
    /e148-residual-evidence-mismatch/,
  );
});

test('RF-W041 E144/W036/W038 深字段篡改：资源、分类、地形、witness、probe 与 ledger 均 fail-closed', () => {
  assertDocumentFailure(
    (documents) => {
      const row = documents.e144.coverageMatrix.zones.find(
        (entry) => String(entry.zoneId) === '120',
      );
      row.counts.resources.primitives += 1;
    },
    /e144-coverage-resource-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.e144.coverageMatrix.zones.find(
        (entry) => String(entry.zoneId) === '121',
      );
      row.counts.assetZoneId = '120';
    },
    /e144-coverage-resource-identity-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.e144.sourceTransformContract.resources
        .activeRouteResourceRows.find(
          (entry) => String(entry.zoneId) === '120',
        );
      row.primitives += 1;
    },
    /e144-coverage-resource-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e144.sourceTransformContract.transform.perZone
        .find((entry) => String(entry.zoneId) === '120')
        .transform.scale = 0.1;
    },
    /e144-presentation-row-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e144.sourceTransformContract.transform.scale = 0.1;
    },
    /e144-transform-document-digest-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e144.evidence.residuals[0].area = 'forged-area';
    },
    /e144-evidence-residual-mismatch/,
  );

  assertDocumentFailure(
    (documents) => {
      documents.w036.classificationMatrix.categories.pop();
    },
    /w036-category-contract-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w036.classificationMatrix.categories.push(
        structuredClone(
          documents.w036.classificationMatrix.categories[0],
        ),
      );
    },
    /w036-category-contract-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const categories =
        documents.w036.classificationMatrix.categories;
      [categories[0], categories[1]] = [categories[1], categories[0]];
    },
    /w036-category-contract-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.w036.activeZoneMatrix.zones.find(
        (entry) => String(entry.zoneId) === '199',
      );
      row.counts.mappedTotal += 1;
    },
    /w036-active-classification-zone-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.w036.activeZoneMatrix.zones.find(
        (entry) => String(entry.zoneId) === '199',
      );
      row.grounding.checked += 1;
      documents.w036.classificationMatrix.zones['199']
        .grounding.checked += 1;
    },
    /w036-outdoor-checked-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w036.classificationMatrix.baselineInvariants
        .groundedChecked += 1;
    },
    /w036-baseline-invariants-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w036.classificationMatrix.typeDispatch
        .unknownPolicy.renderable = true;
    },
    /w036-type-dispatch-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w036.report.residualLedger[0].area = 'forged-area';
    },
    /w036-report-residual-mismatch/,
  );

  assertDocumentFailure(
    (documents) => {
      const row = documents.w038.matrix.entries.find(
        (entry) => String(entry.zoneId) === '199',
      );
      row.terrain.width += 1;
    },
    /w038-terrain-object-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.w038.matrix.entries.find(
        (entry) => String(entry.zoneId) === '199',
      );
      row.witness.x += 1;
    },
    /w038-entry-metadata-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.w038.matrix.entries.find(
        (entry) => String(entry.zoneId) === '410',
      );
      row.witness.expectedGround = 5;
      row.witness.sampleZ = 5;
      row.server.appliedBaseHeightWorld = 5;
      row.server.ground = 5;
      row.client.appliedBaseHeightWorld = 5;
      row.client.ground = 5;
      row.jump.ground = 5;
    },
    /w038-entry-metadata-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.w038.matrix.entries.find(
        (entry) => String(entry.zoneId) === '120',
      );
      row.server.usedCode2 = true;
    },
    /w038-missing-server-failclosed-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.w038.matrix.entries.find(
        (entry) => String(entry.zoneId) === '120',
      );
      row.client.blocker.code = 'forged-blocker';
    },
    /w038-missing-client-failclosed-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      const row = documents.w038.matrix.entries.find(
        (entry) => String(entry.zoneId) === '120',
      );
      row.jump.blocker.returnCode = 2;
    },
    /w038-missing-jump-failclosed-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w038.matrix.summary.serverCode2Witnesses = 12;
    },
    /w038-summary-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w038.manifest.artifactContract.regularFilesOnly = false;
    },
    /w038-manifest-contract-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w038.manifest.files[0].sha256 = '0'.repeat(64);
    },
    /w038-manifest-files-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w038.matrix.probes.invalidInput.ground = 34;
    },
    /w038-invalid-input-probe-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w038.matrix.authority.radiusClient = 181;
    },
    /w038-authority-scalars-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w038.matrix.authority.residualLedger[0].area =
        'forged-area';
    },
    /w038-authority-residual-ledger-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w038.matrix.movementConstants.values
        .worldJumpGravity = 50;
    },
    /w038-movement-constants-changed/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.w038.matrix.checks.allEntryChecksPassed = false;
    },
    /w038-checks-mismatch/,
  );
});

test('RF-W041 容差、冻结输入 identity 与 residual areas 全部 fail-closed', () => {
  assertDocumentFailure(
    (documents) => {
      documents.e148.originalTransformContract.transformEvidence
        .rotationFixtures[0].clientRotationFlatRowMajor[0] += 1e-10;
    },
    /rotation-fixture-client-mismatch/,
  );
  assertDocumentFailure(
    (documents) => {
      documents.e148.originalTransformContract.transformEvidence
        .groundOffsetFixtures[0].expectedWebglMatrix[0] += 1e-5;
    },
    /ground-offset-fixture-matrix-mismatch/,
  );

  assertFrozenInputFailure(
    (frozenInputs) => {
      frozenInputs.groups = [];
    },
    /frozen-inputs-identity-mismatch/,
  );
  assertFrozenInputFailure(
    (frozenInputs) => {
      frozenInputs.workspaceSources = [];
    },
    /frozen-inputs-identity-mismatch/,
  );
  assertFrozenInputFailure(
    (frozenInputs) => {
      frozenInputs.groups[0].role = 'forged-role';
    },
    /frozen-input-groups-digest-mismatch/,
  );
  assertFrozenInputFailure(
    (frozenInputs) => {
      frozenInputs.workspaceSources[0].sha256 = '0'.repeat(64);
    },
    /frozen-input-workspace-sources-digest-mismatch/,
  );
  assert.throws(
    () => buildRfW041ResidualRegister({
      frozenInputs: {
        ...liveInputs,
        groups: [],
      },
    }),
    /frozen-inputs-identity-mismatch/,
  );

  const forgedArea = structuredClone(liveResiduals);
  forgedArea.priorResidualFamilies[2].residuals[0].area =
    'forged-area';
  assert.throws(
    () => assertRfW041ResidualRegisterInvariants(forgedArea),
    /residual-register-prior-family-mismatch/,
  );
  const forgedArtifact = structuredClone(liveResiduals);
  forgedArtifact.priorResidualFamilies[4].artifact =
    'gayax-web/output/forged/matrix.json';
  assert.throws(
    () => assertRfW041ResidualRegisterInvariants(forgedArtifact),
    /residual-register-prior-family-mismatch/,
  );
  const forgedForbidden = structuredClone(liveResiduals);
  forgedForbidden.forbiddenPromotions[0].claim =
    'forged allowed claim';
  assert.throws(
    () => assertRfW041ResidualRegisterInvariants(forgedForbidden),
    /residual-register-forbidden-promotions-mismatch/,
  );
});

test('RF-W041 输出合同深字段 mutation 均被独立校验或摘要拒绝', () => {
  assertContractFailure(
    (contract) => {
      contract.inputs.groups[0].files[0].sha256 = '0'.repeat(64);
    },
    /frozen-input-groups-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.inputs.workspaceSources[0].sha256 = '0'.repeat(64);
    },
    /frozen-input-workspace-sources-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.summary.e148MappingRowCount += 1;
    },
    /contract-summary-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.title = 'forged title';
    },
    /contract-shadow-boundary-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.crossEvidence.w036HistoricalNullProvenance
        .historicalNullsRepresentZero = true;
    },
    /contract-w036-null-provenance-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.crossEvidence.w036AndE148Alignment.mappedRowCount = 1;
    },
    /contract-w036-e148-alignment-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.terrainAlignment.zeroProvenanceRule = 'forged rule';
    },
    /contract-terrain-alignment-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.presentation.comparisons[0]
        .assetZoneId = '999';
    },
    /contract-presentation-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.canonicalResources.boundary =
        'forged boundary';
    },
    /contract-canonical-resources-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.shippedPolicy.workspaceSources
        .evidenceTimeObservations[0].evidenceTimeSha256 =
        '0'.repeat(64);
    },
    /contract-workspace-source-output-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '120').e144.primitives += 1;
    },
    /contract-e144-zone-resource-or-presentation-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '120').e144.presentationTransform.scale = 0.1;
    },
    /contract-e144-zone-resource-or-presentation-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '199').name = 'forged name';
    },
    /contract-zone-row-identity-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '199').w036Historical.counts.mappedTotal += 1;
    },
    /contract-w036-outdoor-row-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '199').w036Historical.grounding.floating += 1;
    },
    /contract-w036-outdoor-row-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '199').w036Historical.disposition =
        'forged disposition';
    },
    /contract-w036-outdoor-row-metadata-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '221').w036Historical.auditStatus =
        'forged-status';
    },
    /contract-zone-row-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '199').e148.mappedRows += 1;
    },
    /contract-zone-row-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '199').w038.witness.x += 1;
    },
    /contract-w038-output-row-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      zoneRow(contract, '120').w038.server.usedCode2 = true;
    },
    /contract-w038-missing-output-row-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.rotation.fixtures[0].flags = 99;
    },
    /contract-rotation-fixtures-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.groundOffset.fixtures[0]
        .placementBaseY += 1;
    },
    /contract-ground-offset-fixtures-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.transformAlignment.originalLoaderBoundary
        .directCallScan.verifiedSpans[0].targetValues.push('0x0');
    },
    /contract-verified-spans-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.bridgeAlignment.classificationRule = 'forged rule';
    },
    /contract-bridge-semantic-promotion-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.bridgeAlignment.collisionCandidateScope.usableShapes += 1;
    },
    /contract-bridge-alignment-digest-mismatch/,
  );
  assertContractFailure(
    (contract) => {
      contract.runtimeBoundary.runtimeStatus.relocation.status =
        'closed';
    },
    /contract-runtime-status-mismatch/,
  );
});

test('RF-W041 输入 exact-set：缺失、额外、篡改、目录、普通文件、junction 与 symlink 拒绝', () => {
  const happy = buildPinnedFixture();
  const loaded = loadRfW041FrozenInputs({
    repoRoot: happy.root,
    pins: happy.groups,
    workspaceSourcePins: {},
  });
  assert.equal(loaded.groups.length, 5);
  assert.equal(
    loaded.groups.reduce(
      (total, group) => total + group.files.length,
      0,
    ),
    37,
  );

  const missing = buildPinnedFixture();
  fs.rmSync(
    path.join(
      missing.root,
      'fixture',
      'E144',
      'evidence.json',
    ),
  );
  assert.throws(
    () => loadRfW041FrozenInputs({
      repoRoot: missing.root,
      pins: missing.groups,
      workspaceSourcePins: {},
    }),
    /input-exact-file-set-mismatch/,
  );

  const extra = buildPinnedFixture();
  fs.writeFileSync(
    path.join(extra.root, 'fixture', 'E144', 'extra.txt'),
    'extra\n',
  );
  assert.throws(
    () => loadRfW041FrozenInputs({
      repoRoot: extra.root,
      pins: extra.groups,
      workspaceSourcePins: {},
    }),
    /input-exact-file-set-mismatch/,
  );

  const tampered = buildPinnedFixture();
  const tamperedPath = path.join(
    tampered.root,
    'fixture',
    'E148',
    'evidence.json',
  );
  fs.writeFileSync(tamperedPath, '# tampered\n');
  assert.throws(
    () => loadRfW041FrozenInputs({
      repoRoot: tampered.root,
      pins: tampered.groups,
      workspaceSourcePins: {},
    }),
    /input-artifact-identity-mismatch/,
  );

  const directory = buildPinnedFixture();
  const replacedFile = path.join(
    directory.root,
    'fixture',
    'RF-W038',
    'matrix.json',
  );
  fs.rmSync(replacedFile);
  fs.mkdirSync(replacedFile);
  assert.throws(
    () => loadRfW041FrozenInputs({
      repoRoot: directory.root,
      pins: directory.groups,
      workspaceSourcePins: {},
    }),
    /input-entry-not-regular-file/,
  );

  const ordinary = buildPinnedFixture();
  fs.rmSync(
    path.join(ordinary.root, 'fixture', 'RF-W036'),
    { recursive: true },
  );
  fs.writeFileSync(
    path.join(ordinary.root, 'fixture', 'RF-W036'),
    'not a directory\n',
  );
  assert.throws(
    () => loadRfW041FrozenInputs({
      repoRoot: ordinary.root,
      pins: ordinary.groups,
      workspaceSourcePins: {},
    }),
    /input-path-is-not-directory/,
  );

  const junction = buildPinnedFixture();
  const junctionDirectory = path.join(
    junction.root,
    'fixture',
    'E147',
  );
  const junctionTarget = path.join(junction.root, 'target-e147');
  fs.renameSync(junctionDirectory, junctionTarget);
  try {
    fs.symlinkSync(junctionTarget, junctionDirectory, 'junction');
    assert.throws(
      () => loadRfW041FrozenInputs({
        repoRoot: junction.root,
        pins: junction.groups,
        workspaceSourcePins: {},
      }),
      /input-directory-is-symlink-or-junction/,
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  const symlink = buildPinnedFixture();
  const symlinkFile = path.join(
    symlink.root,
    'fixture',
    'E144',
    'manifest.json',
  );
  const externalFile = path.join(
    symlink.root,
    'external-manifest.json',
  );
  fs.renameSync(symlinkFile, externalFile);
  try {
    fs.symlinkSync(externalFile, symlinkFile, 'file');
    assert.throws(
      () => loadRfW041FrozenInputs({
        repoRoot: symlink.root,
        pins: symlink.groups,
        workspaceSourcePins: {},
      }),
      /input-entry-not-regular-file/,
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  const e148EvidencePath = liveContract.inputs.groups
    .find((group) => group.id === 'E148')
    .files.find(
      (entry) => entry.logicalPath.endsWith('/evidence.json'),
    ).logicalPath;
  assert.throws(
    () => loadRfW041FrozenInputs({
      bufferOverrides: new Map([
        [
          e148EvidencePath,
          Buffer.from('{}\n', 'utf8'),
        ],
      ]),
    }),
    /input-artifact-identity-mismatch/,
  );
});

test('RF-W041 确定性双跑、4 文件 exact-set、独立重组与我 I/O 负例', () => {
  const second = createRfW041Bundle({
    frozenInputs: liveInputs,
    contract: structuredClone(liveContract),
    residualRegister: structuredClone(liveResiduals),
    workRecord: liveBundle.workRecord,
  });
  assert.deepEqual(
    [...liveBundle.files.keys()].sort(),
    [...RF_W041_VERIFIER_ARTIFACT_NAMES].sort(),
  );
  for (const name of RF_W041_VERIFIER_ARTIFACT_NAMES) {
    assert.ok(liveBundle.files.get(name).equals(second.files.get(name)));
  }
  assert.equal(
    stableJson(liveBundle.manifest),
    stableJson(second.manifest),
  );
  assert.equal(liveBundle.manifest.schema, RF_W041_MANIFEST_SCHEMA);
  assert.equal(
    liveBundle.manifest.assertions.length,
    RF_W041_ASSERTION_NAMES.length,
  );
  assert.equal(
    liveBundle.manifest.files.some(
      (entry) => entry.path === 'manifest.json',
    ),
    false,
  );
  assert.equal(
    liveBundle.files.get('manifest.json').toString('utf8').includes(
      sha256(liveBundle.files.get('manifest.json')),
    ),
    false,
  );
  for (const entry of liveBundle.manifest.files) {
    const buffer = liveBundle.files.get(entry.path);
    assert.equal(buffer.length, entry.bytes);
    assert.equal(sha256(buffer), entry.sha256);
    assert.ok(entry.lines > 0);
  }
  assert.equal(
    verifyRfW041BundleIntegrity(liveBundle).status,
    'verified',
  );
  const tamperedBundle = {
    ...liveBundle,
    files: new Map(liveBundle.files),
  };
  tamperedBundle.files.set(
    'report.md',
    Buffer.concat([liveBundle.files.get('report.md'), Buffer.from('\n')]),
  );
  assert.equal(
    verifyRfW041BundleIntegrity(tamperedBundle).status,
    'failed',
  );

  const mutationMatrix = runRfW041OutputMutationChecks(liveBundle);
  assert.ok(
    ['all-detected', 'complete-with-platform-skips'].includes(
      mutationMatrix.status,
    ),
  );
  assert.ok(mutationMatrix.checks.length >= 7);
  assert.equal(
    mutationMatrix.checks.every(
      (entry) => [
        'detected',
        'platform-skipped',
      ].includes(entry.status),
    ),
    true,
  );
  assert.equal(
    mutationMatrix.checks.some(
      (entry) => entry.name === 'symlink-file',
    ),
    true,
  );
  assert.ok(
    mutationMatrix.checks.some(
      (entry) => entry.name === 'missing-entry',
    ),
  );
  assert.ok(
    mutationMatrix.checks.some(
      (entry) => entry.name === 'extra-entry',
    ),
  );
  assert.ok(
    mutationMatrix.checks.some(
      (entry) => entry.name === 'tampered-entry',
    ),
  );
  assert.ok(
    mutationMatrix.checks.some(
      (entry) => entry.name === 'file-replaced-by-directory',
    ),
  );
  assert.ok(
    mutationMatrix.checks.some(
      (entry) => entry.name === 'output-path-ordinary-file',
    ),
  );
});

test('RF-W041 QA 与 verifier CLI：--json、确定性 --write、严格回读与参数负例', () => {
  assert.deepEqual(parseRfW041VerifierArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW041VerifierArgs(['--verify']), {
    mode: 'verify',
  });
  assert.deepEqual(parseRfW041VerifierArgs(['--help']), {
    mode: 'help',
  });
  assert.throws(
    () => parseRfW041VerifierArgs(['--write']),
    /未知参数/,
  );
  assert.throws(
    () => parseRfW041VerifierArgs(['--verify', '--help']),
    /一次/,
  );

  assert.deepEqual(parseRfW041QaArgs([]), { mode: 'audit' });
  assert.deepEqual(parseRfW041QaArgs(['--write']), {
    mode: 'write',
  });
  assert.deepEqual(parseRfW041QaArgs(['--verify']), {
    mode: 'verify',
  });
  assert.deepEqual(parseRfW041QaArgs(['--json']), {
    mode: 'json',
  });
  assert.deepEqual(parseRfW041QaArgs(['--help']), {
    mode: 'help',
  });
  assert.throws(
    () => parseRfW041QaArgs(['--bad']),
    /未知参数/,
  );
  assert.throws(
    () => parseRfW041QaArgs(['--json', '--write']),
    /一次/,
  );

  const root = makeTempDirectory('gayax-rf-w041-cli-');
  const directory = path.join(root, 'out');
  const jsonRun = runRfW041QaCli(['--json'], directory);
  assert.equal(jsonRun.exitCode, 0);
  assert.equal(fs.existsSync(directory), false);
  const jsonAudit = JSON.parse(jsonRun.stdout);
  assert.equal(
    jsonAudit.status,
    'passed-shadow-alignment-runtime-open',
  );
  assert.equal(jsonAudit.runtimeExecutionClaim, false);
  assert.equal(jsonAudit.summary.activeZoneCount, 17);
  assert.equal(jsonAudit.summary.e148MismatchCandidateCount, 4_558);
  assert.equal(jsonAudit.summary.e148BridgeClassifiedShapeCount, 5_426);
  assert.equal(jsonAudit.summary.residualCount, 12);

  const written = runRfW041QaCli(['--write'], directory);
  assert.equal(written.exitCode, 0);
  assert.match(written.stdout, /write-readback-pass/);
  assert.match(written.stdout, /assertions=22\/22/);
  assert.match(written.stdout, /exactFiles=4/);
  assert.match(written.stdout, /manifest\.sha256=[0-9a-f]{64}/);
  const verified = runRfW041VerifierCli(['--verify'], directory);
  assert.equal(verified.exitCode, 0);
  assert.match(verified.stdout, /readback-match/);
  assert.match(verified.stdout, /exactFiles=4/);
  assert.match(verified.stdout, /mismatches=0/);
  assert.match(verified.stdout, /assertions=22\/22/);
  assert.match(verified.stdout, /runtimeExecutionClaim=false/);

  const qaVerify = runRfW041QaCli(['--verify'], directory);
  assert.equal(qaVerify.exitCode, 0);
  assert.match(qaVerify.stdout, /readback-match/);
  const defaultVerify = runRfW041VerifierCli([], directory);
  assert.equal(defaultVerify.exitCode, 0);
  assert.match(defaultVerify.stdout, /mismatches=0/);

  const help = runRfW041VerifierCli(['--help'], directory);
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /用法/);
  const qaHelp = runRfW041QaCli(['--help'], directory);
  assert.equal(qaHelp.exitCode, 0);
  assert.match(qaHelp.stdout, /用法/);
  const unknown = runRfW041VerifierCli(['--write'], directory);
  assert.equal(unknown.exitCode, 1);
  assert.match(unknown.stderr, /未知参数/);
  const qaUnknown = runRfW041QaCli(['--bad'], directory);
  assert.equal(qaUnknown.exitCode, 1);
  assert.match(qaUnknown.stderr, /未知参数/);

  const audit = runRfW041LiveAudit({ bundle: liveBundle });
  assert.equal(
    audit.schema,
    'gayax-rf-w041-map-evidence-alignment-qa-v1',
  );
  assert.equal(audit.summary.assertionsPassed, 22);
  assert.equal(audit.summary.priorResidualEntryCount, 30);
  assert.equal(audit.summary.workspaceSourceCount, 7);
  assert.equal(audit.summary.evidenceTimeObservationCount, 1);
  assert.equal(audit.terrainAlignment.presentTerrainZoneCount, 13);
  assert.equal(audit.bridgeAlignment.semanticBridgeCount, null);
  assert.equal(
    audit.runtimeBoundary.runtimeCorrectionApplied,
    false,
  );

  fs.rmSync(path.join(directory, 'report.md'));
  const failed = runRfW041VerifierCli(['--verify'], directory);
  assert.equal(failed.exitCode, 1);
  assert.match(failed.stderr, /verify-failed/);
});
