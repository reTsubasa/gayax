import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  E165_ARTIFACT_NAMES,
  E165_ARTIFACT_ROLES,
  E165_DIRECT_GATES,
  E165_GATE_DIRECTIONS,
  E165_HEURISTIC_GATES,
  E165_INPUT_PINS,
  E165_ISSUE,
  E165_OUTPUT_DIRECTORY_RELATIVE,
  E165_REPORT_RELATIVE_PATH,
  E165_RESIDUAL_IDS,
  E165_ROUND,
  E165_RUNTIME_COMPONENTS,
  E165_SCHEMAS,
  E165_SCRIPT_RELATIVE_PATH,
  E165_TEST_RELATIVE_PATH,
  E165_WORK_ITEM,
  OUTPUT_DIRECTORY,
  REPORT_FILE_PATH,
  assert410InactiveRowBoundaries,
  assertNifRuntimeBoundary,
  assertPortalGateMatrixCore,
  assertSyntheticAndBlockedRuntime,
  assertTobBindingInvariants,
  buildPortalGateServiceMatrixBundle,
  inspectExactOutputDirectory,
  parseCliArgs,
  readPinnedInput,
  runCli,
  validateE165Manifest,
  validatePinnedBuffer,
  verifyOutputAgainstBundle,
  verifyPortalGateMatrixInvariants,
  writeBundleToDirectory,
  writePortalGateServiceMatrixArtifacts,
} from '../scripts/e165-verify-portal-gate-service-matrix.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const testPath = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.resolve(repoRoot, E165_SCRIPT_RELATIVE_PATH);
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

function copyDirectory(source, destination) {
  fs.cpSync(source, destination, { recursive: true });
}

function removeLink(target) {
  try {
    fs.unlinkSync(target);
  } catch {
    try {
      fs.rmdirSync(target);
    } catch {
      if (fs.existsSync(target)) {
        fs.rmSync(target, { force: true, recursive: true });
      }
    }
  }
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    path.resolve(target),
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

let temporaryRoot;
let baselineOutputDirectory;
let liveBundle;
let secondBundle;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e165-portal-gate-matrix-'),
  );
  baselineOutputDirectory = path.join(temporaryRoot, 'baseline-output');
  liveBundle = buildPortalGateServiceMatrixBundle();
  secondBundle = buildPortalGateServiceMatrixBundle();
  writeBundleToDirectory(baselineOutputDirectory, liveBundle);
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { force: true, recursive: true });
  }
});

test('E165 身份、五文件 exact-set、自排除 manifest 与报告尾节固定', () => {
  const {
    artifactPins,
    artifacts,
    buffers,
    evidence,
    files,
    manifest,
    verification,
  } = liveBundle;
  const expectedArtifactNames = [
    'e165-evidence-criteria.json',
    'e165-manifest.json',
    'e165-portal-36-gate-matrix.json',
    'e165-report.md',
    'e165-residual-register.json',
  ];
  assert.deepEqual([...E165_ARTIFACT_NAMES].sort(), expectedArtifactNames);
  assert.deepEqual([...files.keys()].sort(), expectedArtifactNames);
  assert.equal(E165_WORK_ITEM, 'E165');
  assert.equal(E165_ISSUE, '#157');
  assert.equal(E165_ROUND, 162);
  assert.equal(E165_INPUT_PINS.length, 49);
  assert.deepEqual(
    [...E165_RUNTIME_COMPONENTS].sort(),
    ['animation', 'collision', 'event', 'landing', 'reconnect', 'visibility'],
  );
  assert.equal(
    E165_OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/e165-reverse-portal-gate-matrix',
  );
  assert.equal(
    OUTPUT_DIRECTORY,
    path.resolve('gayax-web/output/e165-reverse-portal-gate-matrix'),
  );
  assert.equal(REPORT_FILE_PATH, path.resolve(E165_REPORT_RELATIVE_PATH));
  assert.equal(
    scriptPath,
    path.resolve(repoRoot, 'gayax-web/scripts/e165-verify-portal-gate-service-matrix.mjs'),
  );
  assert.equal(
    testPath,
    path.resolve(repoRoot, 'gayax-web/test/e165-portal-gate-service-matrix.test.js'),
  );

  assert.equal(
    artifacts.gateMatrix.schema,
    E165_SCHEMAS.gateMatrix,
  );
  assert.equal(
    artifacts.evidenceCriteria.schema,
    E165_SCHEMAS.evidenceCriteria,
  );
  assert.equal(
    artifacts.residualRegister.schema,
    E165_SCHEMAS.residualRegister,
  );
  assert.equal(manifest.schema, E165_SCHEMAS.manifest);
  for (const [label, document] of Object.entries({
    evidenceCriteria: artifacts.evidenceCriteria,
    gateMatrix: artifacts.gateMatrix,
    manifest,
    residualRegister: artifacts.residualRegister,
  })) {
    assert.equal(document.workItem, E165_WORK_ITEM, label);
    assert.equal(document.issue, E165_ISSUE, label);
    assert.equal(document.round, E165_ROUND, label);
    assert.equal(document.runtimeClaim, false, label);
    assert.equal(document.originalParityClaim, false, label);
    assert.equal(document.staticOnly, true, label);
  }

  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfExcluded, true);
  assert.equal(manifest.inputPinCount, 49);
  assert.equal(manifest.inputPins.length, 49);
  assert.equal(manifest.implementationPins.length, 2);
  assert.deepEqual(manifest.expectedFiles, expectedArtifactNames);
  assert.deepEqual(
    manifest.artifacts.map((entry) => entry.name),
    expectedArtifactNames.filter((name) => name !== 'e165-manifest.json'),
  );
  assert.equal(
    manifest.artifacts.some((entry) => entry.name === 'e165-manifest.json'),
    false,
  );
  const ownedBuffers = { ...buffers };
  delete ownedBuffers['e165-manifest.json'];
  assert.equal(validateE165Manifest(manifest, ownedBuffers), true);
  for (const pin of artifactPins) {
    assert.equal(files.get(pin.name).length, pin.bytes);
    assert.equal(sha256(files.get(pin.name)), pin.sha256);
    assert.equal(pin.role, E165_ARTIFACT_ROLES[pin.name]);
  }
  for (const sourcePin of manifest.implementationPins) {
    const buffer = fs.readFileSync(
      path.resolve(repoRoot, sourcePin.logicalPath),
    );
    assert.equal(buffer.length, sourcePin.bytes);
    assert.equal(sha256(buffer), sourcePin.sha256);
  }

  assert.equal(verification.assertions, 139);
  assert.equal(verification.passedAssertions, 139);
  assert.equal(verification.failedAssertions, 0);
  assert.equal(verification.uniqueAssertionIds, 139);
  assert.deepEqual(evidence.invariants, {
    gateCount: 36,
    runtimeComponentCount: 216,
    runtimeClosedCount: 0,
  });

  const matrix = artifacts.gateMatrix;
  assert.equal(matrix.gates.length, 36);
  assert.deepEqual(matrix.summary.bindingClassCounts, {
    direct: 4,
    heuristic: 6,
    'no-evidence': 26,
  });
  assert.deepEqual(matrix.summary.currentWebModelCounts, {
    es_portal: 6,
    ge_portal: 30,
  });
  assert.deepEqual(
    matrix.summary.directGateCodes,
    [...E165_DIRECT_GATES],
  );
  assert.deepEqual(
    matrix.summary.heuristicGateCodes,
    [...E165_HEURISTIC_GATES],
  );
  assert.deepEqual(
    matrix.summary.currentWebMismatchGateCodes,
    [...E165_DIRECT_GATES],
  );
  assert.equal(matrix.summary.runtimeClosedGateCount, 0);
  assert.equal(matrix.summary.runtimeOpenComponentCount, 216);
  assert.equal(matrix.rawDatabase.portal.activeRowCount, 42);
  assert.equal(matrix.rawDatabase.zoningPoints.activeRowCount, 110);
  assert.equal(matrix.rawDatabase.zoningPoints.activeBothCount, 34);
  assert.equal(matrix.rawDatabase.zoningPoints.inactiveCount, 76);
  assert.equal(matrix.rawDatabase.zones.physicalRowCount, 55);
  assert.deepEqual(
    matrix.rawDatabase.zoningPoints.zone410InactiveTargetRows.map(
      (entry) => [
        entry.physicalIndex,
        entry.destinationZoneId,
        entry.zpid,
      ],
    ),
    [
      [61, 403, 62],
      [80, 400, 81],
      [84, 407, 85],
    ],
  );
  assert.equal(matrix.tob.summary.type6RecordCount, 10);
  assert.equal(matrix.tob.summary.directRecordCount, 4);
  assert.equal(matrix.tob.summary.excludedRecordCount, 6);
  assert.deepEqual(
    matrix.tob.records
      .filter((entry) => !entry.direct)
      .map((entry) => entry.inactiveZoningPointOverlaps.length),
    [3, 1, 2, 2, 2, 2],
  );
  assert.equal(matrix.nif.portal_1.staticRenderable.primitiveCount, 0);
  assert.equal(matrix.nif.portal_1.collision.candidateCount, 1);
  assert.equal(matrix.nif.portal_1.collision.triangleCount, 2);
  assert.equal(matrix.nif.portal_1.particle.activeParticleCount, 1279);
  assert.equal(matrix.nif.portal_1.particle.slotCount, 8060);
  assert.equal(matrix.nif.es_portal.staticRenderable.primitiveCount, 2);
  assert.equal(matrix.nif.ge_portal.staticRenderable.primitiveCount, 2);
  assert.equal(matrix.currentWeb.renderDataCount, 0);
  assert.equal(matrix.currentWeb.filterOccurrences, 3);
  assert.equal(matrix.currentWeb.portal1WebPosture.allowlisted, false);
  assert.equal(
    matrix.currentWeb.portal1WebPosture.convertedModelPackagePresent,
    false,
  );
  assert.equal(
    matrix.currentWeb.portal1WebPosture.rendererPortal1Accepted,
    false,
  );
  assert.equal(matrix.eventBoundary.e94.activeEventRows, 0);
  assert.equal(matrix.eventBoundary.e177.counts['NewWorld.Event'], 0);
  assert.equal(
    matrix.eventBoundary.e177.spawnGroupEventAggregate[0],
    32_069,
  );
  assert.equal(matrix.reconnectBoundary.e97.syntheticOnly, true);
  assert.equal(matrix.reconnectBoundary.e97.liveCapture, false);
  assert.equal(matrix.reconnectBoundary.e177.accounting.runtimeOpenCount, 39);
  assert.equal(matrix.landingAndSafepoint.safepoint.threshold, -500);
  assert.equal(
    matrix.landingAndSafepoint.persistenceGap.saveCharacterRuntimePersistsZ,
    false,
  );
  assert.equal(
    matrix.landingAndSafepoint.persistenceGap.teleportCharacterPersistsZ,
    false,
  );
  assert.equal(
    matrix.gates.find((gate) => gate.code === 'G29').rawZoningPoint,
    null,
  );
  assert.equal(
    matrix.gates.find((gate) => gate.code === 'G33').rawZoningPoint,
    null,
  );
  assert.equal(
    matrix.gates.find((gate) => gate.code === 'G34').routeTicket.runtimeRequired,
    false,
  );
  assert.deepEqual(
    matrix.gates
      .filter((gate) => gate.routeTicket.runtimeRequired)
      .map((gate) => [
        gate.code,
        gate.rawZoningPoint.zpid,
        gate.rawZoningPoint.needItemId,
        gate.rawZoningPoint.needItemType,
      ]),
    [
      ['G11', 112, 2031, 2],
      ['G35', 111, 2030, 2],
    ],
  );
  for (const gate of matrix.gates) {
    assert.equal(gate.runtimeClosed, false, gate.code);
    for (const component of E165_RUNTIME_COMPONENTS) {
      assert.deepEqual(
        {
          observed: gate.runtime[component].observed,
          runtimeClosed: gate.runtime[component].runtimeClosed,
          status: gate.runtime[component].status,
        },
        {
          observed: null,
          runtimeClosed: false,
          status: 'open',
        },
        `${gate.code}:${component}`,
      );
    }
  }

  const criteria = artifacts.evidenceCriteria;
  assert.equal(criteria.componentAcceptanceCriteria.length, 6);
  assert.equal(criteria.gateEvidenceContracts.length, 36);
  assert.equal(criteria.runtimeMethods.length, 6);
  assert.equal(criteria.closureRules.currentClosedComponentCount, 0);
  assert.equal(criteria.closureRules.runtimeOpenComponentCount, 216);

  const residuals = artifacts.residualRegister;
  assert.deepEqual(
    residuals.residuals.map((entry) => entry.id),
    [...E165_RESIDUAL_IDS],
  );
  assert.equal(residuals.summary.totalCount, 10);
  assert.equal(residuals.summary.openCount, 10);
  assert.equal(residuals.summary.closedCount, 0);
  for (const residual of residuals.residuals) {
    assert.equal(residual.status, 'open');
    assert.equal(residual.runtimeClaim, false);
    assert.equal(residual.requiredEvidenceGrade, 'R-runtime');
    assert.equal(residual.positiveClosureRequirement.length > 0, true);
    assert.equal(residual.prohibitedShortcut.length > 0, true);
  }

  const report = files.get('e165-report.md').toString('utf8');
  const headings = report
    .split(/\r?\n/u)
    .filter((line) => line.startsWith('## '))
    .slice(-5);
  assert.deepEqual(headings, [
    '## 原版定位',
    '## 实现要求',
    '## 验收方式',
    '## 关键新发现',
    '## 残余',
  ]);
  assert.equal(report.includes('轮次：`162`'), true);
  assert.equal(report.includes('`runtimeClaim=false`'), true);
  assert.equal(report.includes('`originalParityClaim=false`'), true);
  assert.equal(report.includes('139/139'), true);
  assert.equal(report.includes('E165-R10'), true);
  assert.equal(fs.existsSync(REPORT_FILE_PATH), true);
  assert.equal(
    fs.readFileSync(REPORT_FILE_PATH).equals(files.get('e165-report.md')),
    true,
  );
  assert.equal(
    artifacts.gateMatrix.gates
      .map((gate) => gate.identity.routeDirectionId)
      .every((direction, index) => (
        direction === E165_GATE_DIRECTIONS[index]
      )),
    true,
  );
});

test('E165 pin 篡改与各类运行态升格负向不变量均失败即阻断', () => {
  const firstPin = E165_INPUT_PINS[0];
  const buffer = readPinnedInput(firstPin);
  assert.equal(validatePinnedBuffer(firstPin, buffer).bytes, buffer.length);
  assert.throws(
    () => validatePinnedBuffer(
      { ...firstPin, bytes: firstPin.bytes + 1 },
      buffer,
    ),
    /E165_INPUT_PIN_MISMATCH/u,
  );
  const tampered = Buffer.from(buffer);
  tampered[tampered.length - 1] ^= 0xff;
  assert.throws(
    () => validatePinnedBuffer(firstPin, tampered),
    /E165_INPUT_PIN_MISMATCH/u,
  );

  const linkTarget = path.join(temporaryRoot, 'pin-link-target');
  fs.mkdirSync(linkTarget);
  const linkPath = path.join(temporaryRoot, 'pin-link');
  createDirectoryLink(linkTarget, linkPath);
  try {
    assert.throws(
      () => readPinnedInput({
        ...firstPin,
        bytes: 0,
        logicalPath: linkPath,
        sha256: buffer ? sha256(Buffer.alloc(0)) : '',
      }),
      /E165_INPUT_NON_REGULAR/u,
    );
  } finally {
    removeLink(linkPath);
  }

  const coreGates = structuredClone(liveBundle.evidence.gateMatrix.gates);
  coreGates.find((gate) => gate.code === 'G01')
    .binding.evidenceClass = 'direct';
  assert.throws(
    () => assertPortalGateMatrixCore(coreGates),
    /E165_INVARIANT_BINDING_CLASS:G01/u,
  );

  const promotedHeuristic = structuredClone(
    liveBundle.evidence.gateMatrix.gates,
  );
  promotedHeuristic.find((gate) => gate.code === 'G01')
    .binding.selectedModelId = 'es_portal';
  assert.throws(
    () => assertPortalGateMatrixCore(promotedHeuristic),
    /E165_INVARIANT_HEURISTIC_PROMOTION:G01/u,
  );

  const observedVisibility = structuredClone(
    liveBundle.evidence.gateMatrix.gates,
  );
  observedVisibility.find((gate) => gate.code === 'G09')
    .runtime.visibility.observed = { visible: true };
  assert.throws(
    () => assertPortalGateMatrixCore(observedVisibility),
    /E165_INVARIANT_RUNTIME_OPEN:G09:visibility/u,
  );

  const extrapolatedTob = structuredClone(liveBundle.evidence.tob);
  const excludedRecord = extrapolatedTob.records.find(
    (entry) => !entry.direct,
  );
  excludedRecord.activeMatches = [
    {
      gateCode: 'G02',
      physicalIndex: 103,
      zpid: 103,
    },
  ];
  assert.throws(
    () => assertTobBindingInvariants(
      extrapolatedTob,
      liveBundle.evidence.gateMatrix.gates,
    ),
    /E165_INVARIANT_TOB_EXTRAPOLATION/u,
  );

  const inactive410 = structuredClone(liveBundle.evidence.rawDb);
  inactive410.zoningPoints.zone410InactiveTargetRows[0]
    .destinationZoneId = 499;
  assert.throws(
    () => assert410InactiveRowBoundaries(
      inactive410,
      liveBundle.evidence.gateMatrix.gates,
    ),
    /E165_INVARIANT_410_INACTIVE_ROWS/u,
  );

  const misusedGate = structuredClone(
    liveBundle.evidence.gateMatrix.gates,
  );
  misusedGate[0].identity.destinationZoneId = 403;
  assert.throws(
    () => assert410InactiveRowBoundaries(
      liveBundle.evidence.rawDb,
      misusedGate,
    ),
    /E165_INVARIANT_410_GATE_MISUSE:G01/u,
  );

  const promotedNif = structuredClone(liveBundle.evidence.nif);
  promotedNif.portal_1.visibility.runtimeVisibilityObserved = false;
  assert.throws(
    () => assertNifRuntimeBoundary(promotedNif),
    /E165_INVARIANT_NIF_RUNTIME_BOUNDARY:portal_1/u,
  );

  const promotedE97 = structuredClone(liveBundle.evidence.reconnect);
  promotedE97.e97.syntheticOnly = false;
  assert.throws(
    () => assertSyntheticAndBlockedRuntime(
      promotedE97,
      liveBundle.evidence.gateMatrix.gates,
    ),
    /E165_INVARIANT_E97_SYNTHETIC_BOUNDARY/u,
  );

  const unblockedE177 = structuredClone(liveBundle.evidence.reconnect);
  unblockedE177.e177.gates.find(
    (entry) => entry.id === 'E177-G05',
  ).status = 'closed';
  assert.throws(
    () => assertSyntheticAndBlockedRuntime(
      unblockedE177,
      liveBundle.evidence.gateMatrix.gates,
    ),
    /E165_INVARIANT_E177_GATES/u,
  );

  const closedAccounting = structuredClone(liveBundle.evidence.reconnect);
  closedAccounting.e177.accounting.runtimeClosedCount = 1;
  assert.throws(
    () => assertSyntheticAndBlockedRuntime(
      closedAccounting,
      liveBundle.evidence.gateMatrix.gates,
    ),
    /E165_INVARIANT_E177_ACCOUNTING/u,
  );

  const promotedEvent = structuredClone(
    liveBundle.evidence.gateMatrix.gates,
  );
  promotedEvent[0].runtime.event.perGateBindingObserved = true;
  assert.throws(
    () => assertSyntheticAndBlockedRuntime(
      liveBundle.evidence.reconnect,
      promotedEvent,
    ),
    /E165_INVARIANT_RUNTIME_PROMOTION:G01/u,
  );

  const invalidEvidence = structuredClone(liveBundle.evidence);
  invalidEvidence.nif.ge_portal.visibility.runtimeVisibilityObserved = false;
  assert.throws(
    () => verifyPortalGateMatrixInvariants(invalidEvidence),
    /E165_INVARIANT_NIF_RUNTIME_BOUNDARY:ge_portal/u,
  );
});

test('E165 exact-set 拒绝缺失、额外、普通文件根、目录叶、junction 与篡改', () => {
  const exact = inspectExactOutputDirectory(baselineOutputDirectory);
  assert.equal(exact.directoryError, null);
  assert.equal(exact.exists, true);
  assert.deepEqual(exact.entries, [...E165_ARTIFACT_NAMES].sort());
  assert.deepEqual(exact.extra, []);
  assert.deepEqual(exact.missing, []);
  assert.deepEqual(exact.nonRegular, []);
  assert.equal(
    verifyOutputAgainstBundle(baselineOutputDirectory, liveBundle)
      .readbackMatch,
    true,
  );

  const missingRoot = path.join(temporaryRoot, 'missing-root');
  assert.throws(
    () => verifyOutputAgainstBundle(missingRoot, liveBundle),
    /E165_OUTPUT_DIRECTORY_MISSING/u,
  );
  assert.equal(
    inspectExactOutputDirectory(missingRoot).directoryError,
    'output-directory-missing',
  );
  assert.throws(
    () => writeBundleToDirectory(
      path.join(temporaryRoot, 'wrong-bundle'),
      { files: new Map([['wrong.json', Buffer.from('x')]]) },
    ),
    /E165_BUNDLE_EXACT_SET_MISMATCH/u,
  );

  const fileRoot = path.join(temporaryRoot, 'file-root');
  fs.writeFileSync(fileRoot, 'not-a-directory', 'utf8');
  assert.throws(
    () => verifyOutputAgainstBundle(fileRoot, liveBundle),
    /E165_OUTPUT_NON_REGULAR_ENTRY:verify:root:not-directory/u,
  );
  assert.throws(
    () => writeBundleToDirectory(fileRoot, liveBundle),
    /E165_OUTPUT_NON_REGULAR_ENTRY:write:root:not-directory/u,
  );

  const missing = path.join(temporaryRoot, 'missing-entry');
  copyDirectory(baselineOutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'e165-report.md'));
  assert.deepEqual(
    inspectExactOutputDirectory(missing).missing,
    ['e165-report.md'],
  );
  assert.throws(
    () => verifyOutputAgainstBundle(missing, liveBundle),
    /E165_OUTPUT_MISSING_ENTRY:verify:e165-report\.md/u,
  );
  assert.throws(
    () => writeBundleToDirectory(missing, liveBundle),
    /E165_OUTPUT_EXACT_SET_MISMATCH:write:missing:e165-report\.md/u,
  );

  const extra = path.join(temporaryRoot, 'extra-entry');
  copyDirectory(baselineOutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x', 'utf8');
  assert.deepEqual(inspectExactOutputDirectory(extra).extra, ['extra.txt']);
  assert.throws(
    () => verifyOutputAgainstBundle(extra, liveBundle),
    /E165_OUTPUT_EXTRA_ENTRY:verify:extra\.txt/u,
  );
  assert.throws(
    () => writeBundleToDirectory(extra, liveBundle),
    /E165_OUTPUT_EXTRA_ENTRY:write:extra\.txt/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'directory-entry');
  copyDirectory(baselineOutputDirectory, directoryEntry);
  const directoryLeaf = path.join(
    directoryEntry,
    'e165-residual-register.json',
  );
  fs.unlinkSync(directoryLeaf);
  fs.mkdirSync(directoryLeaf);
  assert.equal(
    inspectExactOutputDirectory(directoryEntry).nonRegular[0].reason,
    'not-file',
  );
  assert.throws(
    () => verifyOutputAgainstBundle(directoryEntry, liveBundle),
    /E165_OUTPUT_NON_REGULAR_ENTRY:verify:e165-residual-register\.json:not-file/u,
  );
  assert.throws(
    () => writeBundleToDirectory(directoryEntry, liveBundle),
    /E165_OUTPUT_NON_REGULAR_ENTRY:write:e165-residual-register\.json:not-file/u,
  );

  const tamperedJson = path.join(temporaryRoot, 'tampered-json');
  copyDirectory(baselineOutputDirectory, tamperedJson);
  fs.appendFileSync(
    path.join(tamperedJson, 'e165-residual-register.json'),
    '\n',
  );
  assert.throws(
    () => verifyOutputAgainstBundle(tamperedJson, liveBundle),
    /E165_OUTPUT_BYTE_MISMATCH:e165-residual-register\.json/u,
  );

  const tamperedManifest = path.join(temporaryRoot, 'tampered-manifest');
  copyDirectory(baselineOutputDirectory, tamperedManifest);
  fs.appendFileSync(
    path.join(tamperedManifest, 'e165-manifest.json'),
    '\n',
  );
  assert.throws(
    () => verifyOutputAgainstBundle(tamperedManifest, liveBundle),
    /E165_OUTPUT_BYTE_MISMATCH:e165-manifest\.json/u,
  );

  const linkedRoot = path.join(temporaryRoot, 'linked-root');
  createDirectoryLink(baselineOutputDirectory, linkedRoot);
  try {
    assert.equal(
      inspectExactOutputDirectory(linkedRoot).directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assert.throws(
      () => verifyOutputAgainstBundle(linkedRoot, liveBundle),
      /E165_OUTPUT_NON_REGULAR_ENTRY:verify:root:symlink-or-junction/u,
    );
    assert.throws(
      () => writeBundleToDirectory(linkedRoot, liveBundle),
      /E165_OUTPUT_NON_REGULAR_ENTRY:write:root:symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }

  const linkedLeafDirectory = path.join(temporaryRoot, 'linked-leaf');
  copyDirectory(baselineOutputDirectory, linkedLeafDirectory);
  const linkedLeafPath = path.join(linkedLeafDirectory, 'e165-report.md');
  fs.unlinkSync(linkedLeafPath);
  const leafTarget = path.join(temporaryRoot, 'leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, linkedLeafPath);
  try {
    const shape = inspectExactOutputDirectory(linkedLeafDirectory);
    assert.equal(shape.nonRegular.length, 1);
    assert.equal(shape.nonRegular[0].name, 'e165-report.md');
    assert.equal(shape.nonRegular[0].reason, 'symlink-or-junction');
    assert.throws(
      () => verifyOutputAgainstBundle(linkedLeafDirectory, liveBundle),
      /E165_OUTPUT_NON_REGULAR_ENTRY:verify:e165-report\.md:symlink-or-junction/u,
    );
    assert.throws(
      () => writeBundleToDirectory(linkedLeafDirectory, liveBundle),
      /E165_OUTPUT_NON_REGULAR_ENTRY:write:e165-report\.md:symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedLeafPath);
  }
});

test('E165 manifest 自排除、双内存构建、CLI 双写与报告副本不触碰真实 OB', () => {
  for (const name of E165_ARTIFACT_NAMES) {
    assert.equal(
      liveBundle.files.get(name).equals(secondBundle.files.get(name)),
      true,
      name,
    );
  }
  assert.deepEqual(liveBundle.artifactPins, secondBundle.artifactPins);

  const ownedBuffers = { ...liveBundle.buffers };
  delete ownedBuffers['e165-manifest.json'];
  const selfReferenced = structuredClone(liveBundle.manifest);
  selfReferenced.artifacts.push({
    bytes: liveBundle.buffers['e165-manifest.json'].length,
    name: 'e165-manifest.json',
    role: E165_ARTIFACT_ROLES['e165-manifest.json'],
    sha256: sha256(liveBundle.buffers['e165-manifest.json']),
  });
  assert.throws(
    () => validateE165Manifest(selfReferenced, ownedBuffers),
    /E165_MANIFEST_SELF_EXCLUSION/u,
  );
  const unmarked = structuredClone(liveBundle.manifest);
  unmarked.selfExcluded = false;
  assert.throws(
    () => validateE165Manifest(unmarked, ownedBuffers),
    /E165_MANIFEST_EXACT_SET/u,
  );
  const tamperedManifest = structuredClone(liveBundle.manifest);
  tamperedManifest.artifacts[0].sha256 = '0'.repeat(64);
  assert.throws(
    () => validateE165Manifest(tamperedManifest, ownedBuffers),
    /E165_MANIFEST_PIN_MISMATCH/u,
  );

  assert.deepEqual(parseCliArgs([]), {
    help: false,
    json: false,
    mode: 'verify',
    noArg: true,
    verify: true,
    write: false,
  });
  assert.deepEqual(parseCliArgs(['--verify']), {
    help: false,
    json: false,
    mode: 'verify',
    noArg: false,
    verify: true,
    write: false,
  });
  assert.deepEqual(parseCliArgs(['--write']), {
    help: false,
    json: false,
    mode: 'write',
    noArg: false,
    verify: false,
    write: true,
  });
  assert.deepEqual(parseCliArgs(['--json']), {
    help: false,
    json: true,
    mode: 'json',
    noArg: false,
    verify: false,
    write: false,
  });
  assert.deepEqual(parseCliArgs(['--help']), {
    help: true,
    json: false,
    mode: 'help',
    noArg: false,
    verify: false,
    write: false,
  });
  assert.throws(() => parseCliArgs('--write'), /argv must be an array/u);
  assert.throws(
    () => parseCliArgs(['--write', '--verify']),
    /--verify cannot be combined with --write/u,
  );
  assert.throws(
    () => parseCliArgs(['--write', '--json']),
    /--write cannot be combined with --json/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--json']),
    /--verify cannot be combined with --json/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--json']),
    /--help cannot be combined with other arguments/u,
  );
  assert.throws(
    () => parseCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parseCliArgs(['--write', '--write']),
    /duplicate argument: --write/u,
  );

  const realReportBefore = fs.readFileSync(REPORT_FILE_PATH);
  const helpSpawn = spawnSync(process.execPath, [scriptPath, '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E165_OUTPUT_DIR: path.join(temporaryRoot, 'must-not-be-used'),
    },
  });
  assert.equal(helpSpawn.status, 0);
  assert.equal(helpSpawn.stderr, '');
  assert.equal(helpSpawn.stdout.includes('--json'), true);
  assert.equal(helpSpawn.stdout.includes('--write'), true);
  assert.equal(
    fs.existsSync(path.join(temporaryRoot, 'must-not-be-used')),
    false,
  );

  const badOut = [];
  const badErr = [];
  const badResult = runCli(['--unknown'], {
    stdout: (text) => badOut.push(text),
    stderr: (text) => badErr.push(text),
  });
  assert.equal(badResult.exitCode, 1);
  assert.equal(badResult.mode, 'error');
  assert.equal(badOut.length, 0);
  assert.equal(
    badErr.join(''),
    'unknown or positional argument: --unknown\n',
  );

  const cliOutputDirectory = path.join(temporaryRoot, 'cli-write');
  const firstOut = [];
  const firstErr = [];
  const firstWrite = runCli(['--write'], {
    outputDirectory: cliOutputDirectory,
    stdout: (text) => firstOut.push(text),
    stderr: (text) => firstErr.push(text),
  });
  assert.equal(firstWrite.exitCode, 0);
  assert.equal(firstErr.length, 0);
  assert.equal(firstWrite.mode, 'write');
  assert.equal(
    firstWrite.status,
    'written-double-write-readback-verified',
  );
  assert.equal(firstWrite.assertEqual, true);
  assert.equal(firstWrite.doubleWriteStable, true);
  assert.equal(firstWrite.readbackMatch, true);
  assert.equal(firstWrite.readbackPasses, 2);
  assert.equal(firstWrite.reportCopy, null);
  assert.equal(firstWrite.assertions, 139);
  assert.equal(firstWrite.failedAssertions, 0);
  assert.equal(firstWrite.gateCount, 36);
  assert.equal(firstWrite.inputPinCount, 49);
  assert.equal(firstWrite.openResidualCount, 10);
  assert.equal(firstWrite.runtimeClosedGateCount, 0);
  assert.equal(firstOut.join('').endsWith('\n'), true);
  assert.equal(JSON.parse(firstOut.join('')).files.length, 5);
  assert.deepEqual(
    fs.readFileSync(REPORT_FILE_PATH),
    realReportBefore,
  );

  const inspected = inspectExactOutputDirectory(cliOutputDirectory);
  assert.equal(inspected.directoryError, null);
  assert.deepEqual(inspected.entries, [...E165_ARTIFACT_NAMES].sort());
  for (const name of E165_ARTIFACT_NAMES) {
    assert.equal(
      fs.readFileSync(path.join(cliOutputDirectory, name))
        .equals(liveBundle.files.get(name)),
      true,
      name,
    );
  }

  const reportOutputDirectory = path.join(temporaryRoot, 'report-write');
  const temporaryReportPath = path.join(
    temporaryRoot,
    'obsidian-copy',
    'e165-report.md',
  );
  const reportWrite = writePortalGateServiceMatrixArtifacts({
    outputDirectory: reportOutputDirectory,
    reportFilePath: temporaryReportPath,
  });
  assert.equal(reportWrite.exitCode, 0);
  assert.equal(reportWrite.reportCopy.verified, true);
  assert.equal(
    reportWrite.reportCopy.sha256,
    sha256(liveBundle.files.get('e165-report.md')),
  );
  assert.equal(
    fs.readFileSync(temporaryReportPath)
      .equals(liveBundle.files.get('e165-report.md')),
    true,
  );
  assert.equal(
    fs.readFileSync(REPORT_FILE_PATH).equals(realReportBefore),
    true,
  );

  const jsonOut = [];
  const jsonErr = [];
  const mustNotTouch = path.join(temporaryRoot, 'json-must-not-touch');
  const jsonResult = runCli(['--json'], {
    outputDirectory: mustNotTouch,
    stdout: (text) => jsonOut.push(text),
    stderr: (text) => jsonErr.push(text),
  });
  assert.equal(jsonResult.exitCode, 0);
  assert.equal(jsonResult.mode, 'json');
  assert.equal(jsonResult.status, 'memory-verified');
  assert.equal(jsonResult.readbackMatch, null);
  assert.equal(jsonResult.outputDirectory, null);
  assert.equal(jsonErr.length, 0);
  assert.equal(fs.existsSync(mustNotTouch), false);
  assert.equal(JSON.parse(jsonOut.join('')).outputSet.length, 5);

  const verifyOut = [];
  const verifyErr = [];
  const verifyResult = runCli([], {
    outputDirectory: cliOutputDirectory,
    stdout: (text) => verifyOut.push(text),
    stderr: (text) => verifyErr.push(text),
  });
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.noArg, true);
  assert.equal(verifyResult.status, 'verified');
  assert.equal(verifyResult.readbackMatch, true);
  assert.equal(verifyErr.length, 0);
  assert.equal(JSON.parse(verifyOut.join('')).noArg, true);
});
