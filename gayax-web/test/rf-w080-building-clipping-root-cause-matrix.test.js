import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  RF_W080_ACTIVE_ZONE_IDS,
  RF_W080_EVIDENCE_GRADE,
  RF_W080_EXPECTED,
  RF_W080_ISSUE,
  RF_W080_ISSUE_NUMBER,
  RF_W080_MANIFEST_SCHEMA,
  RF_W080_OUTPUT_NAMES,
  RF_W080_PROBE_IDS,
  RF_W080_ROUND,
  RF_W080_SCHEMA,
  RF_W080_STATUS,
  analyzeBuildingClippingRootCauseMatrix,
  createRfW080Manifest,
  groundingCandidateKey,
  overlapCandidateKey,
  recordCandidateKey,
  renderRfW080Markdown,
  sha256,
  stableJson,
  validateRfW080Manifest,
  validateRfW080Report,
} from '../src/rf-w080-building-clipping-root-cause-matrix.js';
import {
  RF_W080_INPUT_SPECS,
  generateRfW080Bundle,
  parseRfW080Args,
  verifyRfW080Bundle,
  verifyRfW080PinnedFile,
  writeRfW080Bundle,
} from '../scripts/verify-rf-w080-building-clipping-root-cause-matrix.mjs';

const defaults = parseRfW080Args([]);
const referenceBundle = generateRfW080Bundle(defaults);

function removeSafeTestDirectory(directory) {
  const resolved = path.resolve(directory);
  const tempRoot = path.resolve(os.tmpdir());
  const relative = path.relative(tempRoot, resolved);
  assert.equal(relative.startsWith('..'), false);
  assert.equal(path.isAbsolute(relative), false);
  fs.rmSync(resolved, { recursive: true, force: true });
}

function cloneReport() {
  return structuredClone(referenceBundle.report);
}

test('RF-W080 identity, CLI parser and mode isolation are fail-closed', () => {
  const report = referenceBundle.report;
  assert.equal(report.schema, RF_W080_SCHEMA);
  assert.equal(report.workItem, 'RF-W080');
  assert.equal(report.issue, RF_W080_ISSUE);
  assert.equal(report.issueNumber, RF_W080_ISSUE_NUMBER);
  assert.equal(report.round, RF_W080_ROUND);
  assert.equal(report.status, RF_W080_STATUS);
  assert.equal(report.evidenceGrade, RF_W080_EVIDENCE_GRADE);

  assert.equal(defaults.write, false);
  assert.equal(defaults.verify, false);
  assert.equal(defaults.json, false);
  assert.equal(
    defaults.outputDirectory.endsWith(
      path.join('forward-rf-w080-building-clipping-root-cause-matrix'),
    ),
    true,
  );

  const explicit = parseRfW080Args([
    '--write',
    '--repo-root',
    'fixture/repo',
    '--output-dir',
    'fixture/out',
  ]);
  assert.equal(explicit.write, true);
  assert.equal(explicit.repoRoot, path.resolve('fixture/repo'));
  assert.equal(explicit.outputDirectory, path.resolve('fixture/out'));
  assert.equal(parseRfW080Args(['--verify', '--json']).verify, true);
  assert.equal(parseRfW080Args(['--help']).help, true);

  assert.throws(
    () => parseRfW080Args(['--write', '--verify']),
    /不能同时使用/u,
  );
  assert.throws(() => parseRfW080Args(['--unknown']), /未知参数/u);
  assert.throws(
    () => parseRfW080Args(['--output-dir', 'a', '--output-dir', 'b']),
    /重复参数/u,
  );
  assert.throws(() => parseRfW080Args(['--help', '--json']), /不能与其他参数/u);
  assert.throws(() => parseRfW080Args(['--output-dir']), /缺少路径/u);
});

test('RF-W080 frozen pins cover reports, live source, E192 manifest and five meshes', () => {
  const integrity = referenceBundle.report.inputIntegrity;
  assert.equal(Object.keys(RF_W080_INPUT_SPECS).length, 26);
  assert.equal(integrity.pinnedInputCount, 26);
  assert.equal(integrity.allPinnedInputsMatch, true);
  assert.equal(integrity.clientBinary.sha256, RF_W080_INPUT_SPECS.clientBinary.sha256);
  assert.equal(integrity.w071SourcePinCount, 24);
  assert.equal(integrity.w071SourcePinsMatch, true);
  assert.equal(integrity.w071ManifestFileCount, 2);
  assert.equal(integrity.w071ManifestMatch, true);
  assert.equal(integrity.w072RuntimePinCount, 9);
  assert.equal(integrity.w072RuntimePinsMatch, true);
  assert.equal(integrity.w072ManifestFileCount, 17);
  assert.equal(integrity.w072ManifestMatch, true);
  assert.equal(integrity.e192ManifestFileCount, 4);
  assert.equal(integrity.e192ManifestMatch, true);
  assert.equal(integrity.e192MeshPinCount, 5);
  assert.equal(integrity.e192MeshPinsMatch, true);
  assert.equal(
    integrity.pins.every((entry) => entry.matched === true),
    true,
  );
  assert.equal(
    integrity.w071SourcePins.every((entry) => entry.matched === true),
    true,
  );
  assert.equal(
    integrity.e192ManifestFiles.every((entry) => entry.matched === true),
    true,
  );
});

test('RF-W080 independently recomputes W057 leaves and the 17 Active Zone matrix', () => {
  const report = referenceBundle.report;
  assert.deepEqual(
    report.zones.map((zone) => zone.zoneId),
    RF_W080_ACTIVE_ZONE_IDS,
  );
  assert.equal(report.summary.activeZones, 17);
  assert.equal(report.summary.outdoorZones, 6);
  assert.equal(report.summary.interiorZones, 11);
  assert.equal(report.summary.w057PassZones, 4);
  assert.equal(report.summary.w057FailZones, 13);
  assert.equal(report.summary.w071FailZones, 13);
  assert.equal(report.summary.w071BlockedZones, 4);
  assert.equal(report.summary.groundingCandidates, 1_154);
  assert.equal(report.summary.overlapCandidates, 3_369);
  assert.equal(report.summary.overflowCandidates, 10);
  assert.equal(report.summary.unresolvedCandidates, 5);
  assert.equal(report.summary.supportFloatingCandidates, 290);
  assert.equal(report.summary.terrainPenetrationCandidates, 848);
  assert.equal(report.summary.unevenSupportCandidates, 47);
  assert.equal(report.summary.bridgeCandidates, 52);
  assert.equal(report.summary.e192RenderedShapes, 98);
  assert.equal(report.summary.e192Vertices, 6_099);
  assert.equal(report.summary.e192Triangles, 4_224);

  const byZone = new Map(report.zones.map((zone) => [zone.zoneId, zone]));
  for (const zoneId of ['120', '220', '320', '520']) {
    assert.equal(byZone.get(zoneId).w071Status, 'BLOCKED');
    assert.equal(byZone.get(zoneId).terrain.missing, true);
    assert.equal(
      byZone.get(zoneId).classification.primaryDisposition,
      'terrain-authority-missing-static-candidates-open',
    );
  }
  for (const zoneId of ['122', '131', '222', '322']) {
    assert.equal(byZone.get(zoneId).w057Status, 'PASS');
    assert.equal(byZone.get(zoneId).w071Status, 'FAIL');
    assert.equal(
      byZone.get(zoneId).classification.primaryDisposition,
      'w057-geometry-clean-map-oracle-open',
    );
  }
  for (const zoneId of ['299', '399', '599']) {
    assert.equal(
      byZone.get(zoneId).classification.primaryDisposition,
      'browser-visible-contact-source-preserved-runtime-open',
    );
    assert.ok(byZone.get(zoneId).browserProbeIds.length > 0);
  }

  assert.equal(
    report.candidateEvidence.grounding.browserAdjudicated,
    RF_W080_EXPECTED.browserAdjudicatedGroundingCandidates,
  );
  assert.equal(report.candidateEvidence.grounding.staticOnly, 1_149);
  assert.equal(report.candidateEvidence.overlap.browserProbeInvolving, 8);
  assert.equal(report.candidateEvidence.overlap.staticOnly, 3_361);
  assert.equal(report.candidateEvidence.overflow.staticOnly, 10);
  assert.equal(report.candidateEvidence.unresolved.staticOnly, 5);
  assert.equal(report.candidateEvidence.priorityQueue.length, 20);
  assert.equal(
    report.candidateEvidence.priorityQueue.every(
      (entry) => entry.productMutationAuthorized === false,
    ),
    true,
  );
});

test('RF-W080 reconciles all five browser probes, including the stone02 expanded gap', () => {
  const report = referenceBundle.report;
  assert.deepEqual(
    report.probes.map((probe) => probe.probeId),
    RF_W080_PROBE_IDS,
  );
  assert.equal(report.summary.browserTargetDrawMatched, 5);
  assert.equal(report.summary.browserSourceElevationPreserved, 5);
  assert.equal(report.summary.browserChangedPixelsTotal, 742_836);
  assert.equal(report.summary.browserInteriorChangedPixelsTotal, 731_786);
  assert.equal(report.summary.browserContactTrianglesTotal, 411);
  assert.equal(report.summary.browserConfirmedOriginalDefects, 0);
  assert.equal(report.summary.browserProductFixesAuthorized, 0);

  for (const probe of report.probes) {
    assert.equal(probe.source.preserved, true);
    assert.equal(probe.source.matrixMaxAbsError <= 1e-7, true);
    assert.equal(probe.e192.runtimeContainsRawNifState, false);
    assert.equal(probe.e192.stencil, null);
    assert.deepEqual(probe.e192.zBuffer, {
      blockIndex: 1,
      flags: 3,
      function: 3,
    });
    assert.equal(
      probe.browser.classification.visibleCurrentWebIntersectionObserved,
      true,
    );
    assert.equal(probe.browser.classification.confirmedOriginalDefect, false);
    assert.equal(probe.browser.classification.productChangesAuthorized, false);
    assert.equal(
      Object.values(probe.crossChecks).every((value) => value === true),
      true,
    );
  }

  const stone = report.probes.find(
    (probe) => probe.probeId === 'zone299-stone02-72-cliff',
  );
  assert.equal(stone.w057Candidate.supportVertexCount, 12);
  assert.equal(stone.w057Candidate.meshVertexCount, 93);
  assert.equal(stone.w057Candidate.supportMinimumGap, -84.8388);
  assert.equal(stone.w057Candidate.w072AllVertexMinimumGap, -89.6664);
  assert.equal(stone.w057Candidate.gapDifference, -4.8276);
  assert.equal(
    stone.w057Candidate.gapComparison,
    'w072-full-vertex-scan-finds-deeper-gap',
  );
});

test('RF-W080 recomputes E192 hashes, raw states and conditional default boundary', () => {
  const { e192, rootCauseLedger } = referenceBundle.report;
  assert.equal(e192.assets.length, 5);
  assert.equal(e192.recomputedSummary.renderedShapes, 98);
  assert.equal(e192.recomputedSummary.exactVertexMatchedShapes, 98);
  assert.equal(e192.recomputedSummary.exactIndexMatchedShapes, 98);
  assert.equal(e192.recomputedSummary.missingStencilShapes, 98);
  assert.equal(e192.recomputedSummary.zBufferFlags3Function3Shapes, 98);
  assert.equal(e192.recomputedSummary.controllerBackedRenderedShapes, 0);
  assert.equal(e192.recomputedSummary.billboardRenderedShapes, 0);
  assert.equal(e192.recomputedSummary.maximumPositionAbsError, 0);
  assert.equal(e192.recomputedSummary.indexMismatchCount, 0);

  const descriptor = e192.descriptorBoundary;
  assert.equal(descriptor.runtimeClaimsClosed, 0);
  assert.equal(descriptor.runtimeOpen, true);
  assert.equal(
    descriptor.conditionallyDerivedDefaultContract.cullModeRaw,
    2,
  );
  assert.equal(
    descriptor.conditionallyDerivedDefaultContract.zFuncRaw,
    8,
  );
  assert.match(
    descriptor.conditionallyDerivedDefaultContract.status,
    /runtime-selection-open/u,
  );
  assert.equal(
    rootCauseLedger.lanes.every(
      (lane) => lane.closed === false && lane.productMutationAuthorized === false,
    ),
    true,
  );
  assert.equal(rootCauseLedger.causalClaimAllowed, false);
});

test('RF-W080 analyzer rejects W057 count drift and W072/E192 tampering', () => {
  const evidence = referenceBundle.evidence;
  const missingCandidate = {
    ...evidence,
    w057: {
      ...evidence.w057,
      groundingCandidates: evidence.w057.groundingCandidates.slice(1),
    },
  };
  assert.throws(
    () => analyzeBuildingClippingRootCauseMatrix(missingCandidate),
    /计数与叶节点不一致/u,
  );

  const unauthorizedProbe = {
    ...evidence,
    w072: {
      ...evidence.w072,
      probes: evidence.w072.probes.map((probe, index) =>
        index === 2
          ? {
              ...probe,
              classification: {
                ...probe.classification,
                productChangesAuthorized: true,
              },
            }
          : probe,
      ),
    },
  };
  assert.throws(
    () => analyzeBuildingClippingRootCauseMatrix(unauthorizedProbe),
    /探针交叉对账失败/u,
  );

  const tamperedE192 = {
    ...evidence,
    e192Matrix: {
      ...evidence.e192Matrix,
      assets: evidence.e192Matrix.assets.map((asset, index) =>
        index === 0
          ? {
              ...asset,
              shapes: asset.shapes.map((shape, shapeIndex) =>
                shapeIndex === 0
                  ? {
                      ...shape,
                      exactGeometryMatch: {
                        ...shape.exactGeometryMatch,
                        positions: false,
                      },
                    }
                  : shape,
              ),
            }
          : asset,
      ),
    },
  };
  assert.throws(
    () => analyzeBuildingClippingRootCauseMatrix(tamperedE192),
    /E192 asset/u,
  );
});

test('RF-W080 report validation rejects promotion, authorization and count tampering', () => {
  const report = referenceBundle.report;
  assert.equal(validateRfW080Report(report), true);

  const promotedStatus = cloneReport();
  promotedStatus.status = 'PASS';
  assert.throws(() => validateRfW080Report(promotedStatus), /status 必须为 FAIL/u);

  const promotedProduct = cloneReport();
  promotedProduct.productChangesApplied = true;
  assert.throws(
    () => validateRfW080Report(promotedProduct),
    /fail-closed 声明被破坏/u,
  );

  const promotedZone = cloneReport();
  promotedZone.zones[0].classification.productMutationAuthorized = true;
  assert.throws(
    () => validateRfW080Report(promotedZone),
    /分类未保持 fail-closed/u,
  );

  const promotedProbe = cloneReport();
  promotedProbe.probes[0].browser.classification.confirmedOriginalDefect = true;
  assert.throws(
    () => validateRfW080Report(promotedProbe),
    /交叉对账或 fail-closed 状态不符/u,
  );

  const changedSummary = cloneReport();
  changedSummary.summary.browserAdjudicatedGroundingCandidates = 1_154;
  assert.throws(
    () => validateRfW080Report(changedSummary),
    /report summary/u,
  );

  const openedLane = cloneReport();
  openedLane.rootCauseLedger.lanes[0].closed = true;
  assert.throws(
    () => validateRfW080Report(openedLane),
    /rootCauseLedger fail-closed/u,
  );

  const missingCrossCheck = cloneReport();
  missingCrossCheck.crossChecks.e192AllShapesExact = false;
  assert.throws(
    () => validateRfW080Report(missingCrossCheck),
    /总 crossChecks 不完整/u,
  );
});

test('RF-W080 manifest and Markdown are deterministic and tamper-evident', () => {
  const { report, manifest, files, reportText } = referenceBundle;
  assert.equal(manifest.schema, RF_W080_MANIFEST_SCHEMA);
  assert.equal(manifest.files.length, 2);
  assert.deepEqual(
    manifest.files.map((entry) => entry.name),
    ['root-cause-matrix.json', 'report.md'],
  );
  assert.equal(manifest.files[0].sha256, sha256(files['root-cause-matrix.json']));
  assert.equal(manifest.files[1].sha256, sha256(files['report.md']));
  assert.equal(
    validateRfW080Manifest(manifest, {
      'root-cause-matrix.json': files['root-cause-matrix.json'],
      'report.md': files['report.md'],
    }),
    true,
  );
  assert.equal(
    reportText,
    renderRfW080Markdown(report),
  );
  assert.match(reportText, /FAIL \/ C/u);
  assert.match(reportText, /产品零改动/u);
  assert.match(reportText, /5\/1154 已做浏览器裁决/u);
  assert.match(reportText, /w072-full-vertex-scan-finds-deeper-gap/u);
  assert.match(reportText, /条件性静态默认链/u);

  const tamperedManifest = structuredClone(manifest);
  tamperedManifest.files[0].sha256 = '0'.repeat(64);
  assert.throws(
    () => validateRfW080Manifest(tamperedManifest, {
      'root-cause-matrix.json': files['root-cause-matrix.json'],
      'report.md': files['report.md'],
    }),
    /指纹不匹配/u,
  );
  const reordered = structuredClone(manifest);
  reordered.files.reverse();
  assert.throws(
    () => validateRfW080Manifest(reordered, {
      'root-cause-matrix.json': files['root-cause-matrix.json'],
      'report.md': files['report.md'],
    }),
    /顺序或名称不符/u,
  );
  assert.throws(
    () => createRfW080Manifest(
      { ...report, status: 'PASS' },
      {
        matrixBytes: files['root-cause-matrix.json'],
        reportBytes: files['report.md'],
      },
    ),
    /status 必须为 FAIL/u,
  );
});

test('RF-W080 write/readback/verify is exact-set, deterministic and tamper-evident', () => {
  const outputDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w080-'));
  const options = { ...defaults, outputDirectory };
  try {
    const written = writeRfW080Bundle(options);
    assert.equal(written.mode, 'write');
    assert.deepEqual(
      fs.readdirSync(outputDirectory).sort(),
      [...RF_W080_OUTPUT_NAMES].sort(),
    );
    for (const name of RF_W080_OUTPUT_NAMES) {
      assert.deepEqual(
        fs.readFileSync(path.join(outputDirectory, name)),
        referenceBundle.files[name],
      );
    }
    const secondWrite = writeRfW080Bundle(options);
    assert.equal(secondWrite.reportText, referenceBundle.reportText);
    assert.deepEqual(secondWrite.files, referenceBundle.files);

    const verified = verifyRfW080Bundle(options);
    assert.equal(verified.mode, 'verify');
    assert.equal(verified.report.status, RF_W080_STATUS);
    assert.equal(verified.manifest.schema, RF_W080_MANIFEST_SCHEMA);

    fs.appendFileSync(
      path.join(outputDirectory, 'root-cause-matrix.json'),
      '\n',
    );
    assert.throws(() => verifyRfW080Bundle(options), /不一致/u);

    fs.writeFileSync(
      path.join(outputDirectory, 'root-cause-matrix.json'),
      referenceBundle.files['root-cause-matrix.json'],
    );
    fs.copyFileSync(
      path.join(outputDirectory, 'report.md'),
      path.join(outputDirectory, 'report.extra.md'),
    );
    assert.throws(() => verifyRfW080Bundle(options), /exact-set/u);
  } finally {
    removeSafeTestDirectory(outputDirectory);
  }
});

test('RF-W080 fails closed before writing on missing or drifted pinned inputs', () => {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w080-root-'));
  const outputDirectory = path.join(fixtureRoot, 'out');
  try {
    assert.throws(
      () => generateRfW080Bundle({ ...defaults, repoRoot: fixtureRoot }),
      /固定输入缺失/u,
    );
    assert.throws(
      () => writeRfW080Bundle({
        ...defaults,
        repoRoot: fixtureRoot,
        outputDirectory,
      }),
      /固定输入缺失/u,
    );
    assert.equal(fs.existsSync(outputDirectory), false);

    const missingPath = path.join(fixtureRoot, 'missing.json');
    assert.throws(
      () => verifyRfW080PinnedFile(
        { ...RF_W080_INPUT_SPECS.w057Report, path: missingPath },
        fixtureRoot,
      ),
      /固定输入缺失/u,
    );

    const driftPath = path.join(fixtureRoot, 'drift.json');
    fs.writeFileSync(driftPath, '{}');
    assert.throws(
      () => verifyRfW080PinnedFile(
        { ...RF_W080_INPUT_SPECS.w057Report, path: driftPath },
        fixtureRoot,
      ),
      /字节数漂移/u,
    );
  } finally {
    removeSafeTestDirectory(fixtureRoot);
  }
});

test('RF-W080 candidate key helpers are deterministic and unambiguous', () => {
  assert.equal(
    groundingCandidateKey({ instanceId: '299:z201:456', zoneId: '299' }),
    '299:z201:456',
  );
  assert.equal(
    groundingCandidateKey({ zoneId: '321', recordIndex: 6, type: 3, id: 250 }),
    '321:6:3:250',
  );
  assert.equal(
    overlapCandidateKey({ pairId: '120:1:7', zoneId: '120' }),
    '120:1:7',
  );
  assert.equal(
    overlapCandidateKey({
      zoneId: '120',
      first: { recordIndex: 1, type: 2, id: 7 },
      second: { recordIndex: 2, type: 3, id: 9 },
    }),
    '120:1:2:7|2:3:9',
  );
  assert.equal(
    recordCandidateKey({ zoneId: '120', recordIndex: 8, type: 3, id: 111 }),
    '120:8:3:111',
  );
  assert.equal(
    stableJson({ b: 1, a: 2 }),
    '{\n  "b": 1,\n  "a": 2\n}\n',
  );
});
