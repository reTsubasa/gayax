import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W071_ACCEPTANCE_VECTORS,
  RF_W071_ACTIVE_ZONE_IDS,
  RF_W071_CANONICAL_INTERIOR_ZONE_IDS,
  RF_W071_EVIDENCE_GRADE,
  RF_W071_FAILURE_CODES,
  RF_W071_FAILURE_FALLBACK,
  RF_W071_GENERATED_AT,
  RF_W071_INTERIOR_ZONE_IDS,
  RF_W071_ISSUE,
  RF_W071_MANIFEST_SCHEMA,
  RF_W071_OUTDOOR_ZONE_IDS,
  RF_W071_PRODUCT_CHANGES_APPLIED,
  RF_W071_PRODUCT_MUTATION_AUTHORIZED,
  RF_W071_ROUND,
  RF_W071_SCHEMA,
  RF_W071_STARTER_VILLAGES,
  RF_W071_TERRAIN_AUTHORITATIVE_ZERO_ZONE_IDS,
  RF_W071_TERRAIN_MISSING_ZONE_IDS,
  RF_W071_W059_STATUS,
  RF_W071_WORK_ITEM,
  buildRfW071Manifest,
  renderRfW071Markdown,
  sha256,
  sortGroundingCandidates,
  sortOverlapCandidates,
  sortRepairQueue,
  validateRfW071Report,
} from '../src/rf-w071-active-zone-map-alignment-qa.js';
import {
  RF_W071_DEFAULT_OUTPUT_DIRECTORY,
  RF_W071_INPUT_SPECS,
  RF_W071_QA_SCRIPT_RELATIVE_PATH,
  buildLiveRfW071Report,
  loadLiveRfW071Inputs,
  main,
  parseArgs,
  readPinnedInput,
  runRfW071QaCli,
  verifyArtifactDirectory,
  verifyRfW071InputPins,
  writeRfW071Artifacts,
} from '../scripts/qa-rf-w071-active-zone-map-alignment.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repositoryRoot = path.resolve(webRoot, '..');
const temporaryRoots = [];
let liveReport;

before(async () => {
  liveReport = await buildLiveRfW071Report({
    generatedAt: RF_W071_GENERATED_AT,
  });
});

after(() => {
  for (const root of temporaryRoots) {
    const resolvedRoot = path.resolve(root);
    const resolvedTmp = path.resolve(os.tmpdir());
    if (
      resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
      && path.basename(resolvedRoot).startsWith('gayax-rf-w071-')
    ) {
      fs.rmSync(resolvedRoot, { recursive: true, force: true });
    }
  }
});

function makeTempDirectory() {
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w071-'),
  );
  temporaryRoots.push(root);
  return root;
}

function cloneLiveReport() {
  return structuredClone(liveReport);
}

function assertInvalidReport(mutator, expectedFailure) {
  const forged = cloneLiveReport();
  mutator(forged);
  const validation = validateRfW071Report(forged);
  assert.equal(validation.valid, false);
  assert.ok(
    validation.failures.some((failure) => failure.includes(expectedFailure)),
    `expected ${expectedFailure}, got ${validation.failures.join(',')}`,
  );
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

test('RF-W071 全量覆盖 17 Active Zone，并保持缺失地形与证据边界 fail-closed', () => {
  assert.equal(liveReport.schema, RF_W071_SCHEMA);
  assert.equal(liveReport.workItem, RF_W071_WORK_ITEM);
  assert.equal(liveReport.issue, RF_W071_ISSUE);
  assert.equal(liveReport.round, RF_W071_ROUND);
  assert.equal(liveReport.generatedAt, RF_W071_GENERATED_AT);
  assert.equal(liveReport.status, 'FAIL');
  assert.equal(liveReport.evidenceGrade, RF_W071_EVIDENCE_GRADE);
  assert.equal(
    liveReport.productChangesApplied,
    RF_W071_PRODUCT_CHANGES_APPLIED,
  );
  assert.equal(
    liveReport.productMutationAuthorized,
    RF_W071_PRODUCT_MUTATION_AUTHORIZED,
  );
  assert.equal(liveReport.staticOnly, true);
  assert.equal(liveReport.runtimeClaim, false);
  assert.equal(liveReport.originalParityClaimed, false);

  assert.deepEqual(
    liveReport.zones.map((zone) => zone.zoneId),
    RF_W071_ACTIVE_ZONE_IDS,
  );
  assert.equal(liveReport.zones.length, 17);
  assert.deepEqual(
    liveReport.zones
      .filter((zone) => zone.category === 'outdoor')
      .map((zone) => zone.zoneId),
    RF_W071_OUTDOOR_ZONE_IDS,
  );
  assert.deepEqual(
    liveReport.zones
      .filter((zone) => zone.category === 'interior')
      .map((zone) => zone.zoneId),
    RF_W071_INTERIOR_ZONE_IDS,
  );
  assert.deepEqual(
    liveReport.scope.canonicalInteriorZoneIds,
    RF_W071_CANONICAL_INTERIOR_ZONE_IDS,
  );
  assert.equal(liveReport.scope.canonicalInteriorZoneIds.length, 9);
  assert.deepEqual(liveReport.scope.starterVillages, RF_W071_STARTER_VILLAGES);
  assert.equal(liveReport.scope.starterVillages.length, 3);

  assert.equal(liveReport.summary.activeZonesEvaluated, 17);
  assert.equal(liveReport.summary.zonesPassed, 0);
  assert.equal(liveReport.summary.zonesFailed, 13);
  assert.equal(liveReport.summary.zonesBlocked, 4);
  assert.equal(liveReport.summary.terrainMissingZones, 4);
  assert.equal(liveReport.summary.terrainAuthoritativeZeroZones, 1);
  assert.equal(liveReport.summary.w057ZonePassCount, 4);
  assert.equal(liveReport.summary.w057ZoneFailCount, 13);
  assert.equal(liveReport.summary.groundingCandidateCount, 1154);
  assert.equal(liveReport.summary.outdoorGroundingCandidateCount, 883);
  assert.equal(liveReport.summary.interiorGroundingCandidateCount, 271);
  assert.deepEqual(liveReport.summary.groundingTriggerCounts, {
    supportFloating: 290,
    terrainPenetration: 848,
    unevenSupport: 47,
    bridgeCandidate: 52,
  });
  assert.equal(liveReport.summary.overlapCandidateCount, 3369);
  assert.deepEqual(liveReport.summary.overlapByDomain, {
    outdoor: 609,
    interior: 2760,
  });
  assert.equal(liveReport.summary.footprintOverflowCandidateCount, 10);
  assert.equal(liveReport.summary.unresolvedRecordCount, 5);
  assert.equal(liveReport.summary.type4RecordCount, 64);

  const missingRows = liveReport.zones.filter((zone) => (
    RF_W071_TERRAIN_MISSING_ZONE_IDS.includes(zone.zoneId)
  ));
  assert.deepEqual(
    missingRows.map((zone) => zone.zoneId),
    RF_W071_TERRAIN_MISSING_ZONE_IDS,
  );
  for (const zone of missingRows) {
    assert.equal(zone.status, 'BLOCKED');
    assert.equal(zone.terrain.available, false);
    assert.equal(zone.terrain.missing, true);
    assert.equal(zone.terrain.runtimeGroundAuthoritative, false);
    assert.equal(zone.grounding.w052.interior.effectiveStatus, 'BLOCKED');
    assert.equal(
      zone.grounding.w052.interior.missingTerrainMasksPass,
      true,
    );
    assert.ok(zone.blockers.includes('server-terrain-missing'));
  }
  assert.deepEqual(
    RF_W071_TERRAIN_AUTHORITATIVE_ZERO_ZONE_IDS,
    ['410'],
  );
  const zone410 = liveReport.zones.find((zone) => zone.zoneId === '410');
  assert.equal(zone410.status, 'FAIL');
  assert.equal(zone410.terrain.available, true);
  assert.equal(zone410.terrain.authoritativeZero, true);
  assert.equal(zone410.terrain.runtimeGroundAuthoritative, true);
  assert.equal(zone410.terrain.missing, false);

  assert.equal(liveReport.summary.seams.legacySeams, 29);
  assert.equal(liveReport.summary.seams.canonical499Seams, 32);
  assert.deepEqual(
    liveReport.summary.seams.highContrastFocusSeams
      .filter((entry) => entry.highContrast)
      .map((entry) => entry.zoneId),
    ['199', '299', '499'],
  );
  assert.equal(liveReport.summary.e162.mappingRows, 12873);
  assert.equal(liveReport.summary.e162.candidateRows, 4558);
  assert.equal(liveReport.summary.e162.candidateNumericComparisons, 77486);
  assert.equal(liveReport.summary.e162.candidateNumericMismatches, 0);
  assert.equal(liveReport.summary.w052.rawInteriorPassed, 6);
  assert.equal(liveReport.summary.w052.rawInteriorFailed, 5);
  assert.deepEqual(
    liveReport.summary.w052.missingTerrainMaskedPassZoneIds,
    ['120', '220', '320', '520'],
  );
  assert.equal(liveReport.summary.e172.assertionsPassed, 1761);
  assert.equal(liveReport.summary.e172.assertionsTotal, 1761);
  assert.equal(liveReport.summary.e172.fusedHeight499Comparison.different, 109);
  assert.equal(liveReport.summary.w063.targetDrawMatched, 5);
  assert.equal(liveReport.summary.w063.sourceElevationPreserved, 5);
  assert.equal(liveReport.summary.selectors.anomalyCount, 16);
  assert.equal(liveReport.summary.gates.renderedCount, 0);
  assert.deepEqual(liveReport.summary.water.coveredZoneIds, [
    '299',
    '410',
    '499',
    '599',
  ]);
  assert.deepEqual(liveReport.summary.water.blockedPlacementZoneIds, ['410']);
  assert.equal(liveReport.summary.water.realtimeWaterWired, false);
  assert.equal(liveReport.summary.water.collisionWired, false);
  assert.equal(liveReport.summary.water.swimmingWired, false);
  assert.equal(liveReport.summary.water.serverWaterEntities, false);

  assert.deepEqual(liveReport.scope.w059, RF_W071_W059_STATUS);
  assert.deepEqual(liveReport.summary.w059, RF_W071_W059_STATUS);
  assert.equal(liveReport.scope.w059.status, 'absent-alias-unresolved');
  assert.equal(liveReport.scope.w059.directArtifactCount, 0);
  assert.deepEqual(liveReport.scope.w059.directArtifactPaths, []);
  assert.equal(
    liveReport.authorization.productMutationAllowed,
    false,
  );
  assert.equal(liveReport.authorization.productChangesApplied, false);
  assert.deepEqual(liveReport.failureCodes, RF_W071_FAILURE_CODES);
  assert.deepEqual(liveReport.failureFallback, RF_W071_FAILURE_FALLBACK);
  assert.deepEqual(
    liveReport.acceptanceVectors,
    RF_W071_ACCEPTANCE_VECTORS,
  );

  assert.equal(liveReport.sourcePins.length, 24);
  assert.deepEqual(
    liveReport.sourcePins.map((pin) => pin.key).sort(),
    Object.keys(RF_W071_INPUT_SPECS).sort(),
  );
  assert.deepEqual(
    verifyRfW071InputPins({ repoRoot: repositoryRoot }),
    liveReport.sourcePins,
  );
  assert.deepEqual(validateRfW071Report(liveReport), {
    valid: true,
    failures: [],
  });
});

test('RF-W071 接地、重叠候选和修复队列排序具有确定性', () => {
  const groundingInput = [
    {
      domain: 'outdoor',
      zoneId: '199',
      instanceId: 'outdoor-a',
      assetId: 'asset-a',
      severityMeters: 5,
    },
    {
      domain: 'outdoor',
      zoneId: '199',
      instanceId: 'outdoor-b',
      assetId: 'asset-b',
      severityMeters: 10,
    },
    {
      domain: 'interior',
      zoneId: '299',
      recordIndex: 2,
      type: 3,
      id: 10,
      absoluteDeltaMeters: 10,
    },
    {
      domain: 'interior',
      zoneId: '120',
      recordIndex: 1,
      type: 2,
      id: 20,
      absoluteDeltaMeters: 10,
    },
  ];
  const groundingSnapshot = structuredClone(groundingInput);
  const sortedGrounding = sortGroundingCandidates(groundingInput);
  assert.deepEqual(groundingInput, groundingSnapshot);
  assert.deepEqual(
    sortedGrounding.map((entry) => (
      entry.domain === 'outdoor'
        ? entry.instanceId
        : `${entry.zoneId}:${entry.recordIndex}`
    )),
    ['120:1', '299:2', 'outdoor-b', 'outdoor-a'],
  );
  assert.deepEqual(
    sortGroundingCandidates([...groundingInput].reverse()),
    sortedGrounding,
  );

  const overlapInput = [
    {
      domain: 'outdoor',
      pairId: 'p2-high',
      triage: { priority: 'P2' },
      overlap: { volume: 100 },
    },
    {
      domain: 'outdoor',
      pairId: 'p1-low',
      triage: { priority: 'P1' },
      overlap: { volume: 2 },
    },
    {
      domain: 'interior',
      pairId: 'p1-high',
      threshold: 9,
    },
    {
      domain: 'interior',
      pairId: 'p1-high-tie',
      threshold: 9,
    },
  ];
  const overlapSnapshot = structuredClone(overlapInput);
  const sortedOverlap = sortOverlapCandidates(overlapInput);
  assert.deepEqual(overlapInput, overlapSnapshot);
  assert.deepEqual(
    sortedOverlap.map((entry) => entry.pairId),
    ['p1-high', 'p1-high-tie', 'p1-low', 'p2-high'],
  );
  assert.deepEqual(
    sortOverlapCandidates([...overlapInput].reverse()),
    sortedOverlap,
  );

  const queueInput = [
    {
      id: 'W072-Z199-OVERLAP',
      priority: 'P1',
      category: 'footprint-overlap',
      sequence: 2,
    },
    {
      id: 'W072-G02',
      priority: 'P0',
      category: 'selector-authority',
      sequence: 2,
    },
    {
      id: 'W072-G01',
      priority: 'P0',
      category: 'terrain-authority',
      sequence: 1,
    },
    {
      id: 'W072-G00',
      priority: 'P0',
      category: 'terrain-authority',
      sequence: 1,
    },
  ];
  assert.deepEqual(
    sortRepairQueue(queueInput).map((item) => item.id),
    ['W072-G00', 'W072-G01', 'W072-G02', 'W072-Z199-OVERLAP'],
  );
  const reversedQueue = [...liveReport.w072RepairQueue].reverse();
  assert.deepEqual(sortRepairQueue(reversedQueue), liveReport.w072RepairQueue);
  assert.deepEqual(
    liveReport.w072RepairQueue.slice(0, 6).map((item) => item.id),
    [
      'W072-G01',
      'W072-G02',
      'W072-G03',
      'W072-G04',
      'W072-G05',
      'W072-G06',
    ],
  );
});

test('RF-W071 Markdown 与 manifest 可确定性重建', () => {
  const markdown = renderRfW071Markdown(liveReport);
  assert.equal(markdown, renderRfW071Markdown(liveReport));
  assert.ok(markdown.endsWith('\n'));
  assert.equal(markdown.endsWith('\n\n'), false);
  assert.match(markdown, /^---\n/u);
  assert.match(markdown, /work_item: RF-W071/u);
  assert.match(markdown, /product_changes_applied: false/u);
  assert.match(markdown, /# RF-W071：17 Active Zone/u);
  assert.match(markdown, /## 1\. 原版定位、实现要求与验收/u);
  assert.match(markdown, /## 3\. 17 Active Zone 全量表/u);
  assert.match(markdown, /## 5\. W072\+ 修复队列/u);
  assert.match(markdown, /## 6\. 固定输入指纹/u);
  assert.match(markdown, /absent-alias-unresolved/u);
  for (const zoneId of RF_W071_ACTIVE_ZONE_IDS) {
    assert.ok(
      markdown.includes(`| \`${zoneId}\` |`),
      `missing zone row ${zoneId}`,
    );
  }

  const reportBuffer = Buffer.from(
    `${JSON.stringify(liveReport, null, 2)}\n`,
    'utf8',
  );
  const markdownBuffer = Buffer.from(markdown, 'utf8');
  const manifestA = buildRfW071Manifest({
    files: {
      'report.md': markdownBuffer,
      'report.json': reportBuffer,
    },
    generatedAt: liveReport.generatedAt,
  });
  const manifestB = buildRfW071Manifest({
    files: {
      'report.json': reportBuffer,
      'report.md': markdownBuffer,
    },
    generatedAt: liveReport.generatedAt,
  });
  assert.deepEqual(manifestA, manifestB);
  assert.equal(manifestA.schema, RF_W071_MANIFEST_SCHEMA);
  assert.deepEqual(
    manifestA.files.map((entry) => entry.name),
    ['report.json', 'report.md'],
  );
  assert.equal(manifestA.files[0].sha256, sha256(reportBuffer));
  assert.equal(manifestA.files[1].sha256, sha256(markdownBuffer));
});

test('RF-W071 报告校验器拒绝伪造边界且面对畸形对象不抛异常', () => {
  assertInvalidReport(
    (report) => {
      report.productChangesApplied = true;
    },
    'productChangesApplied',
  );
  assertInvalidReport(
    (report) => {
      report.authorization.productMutationAllowed = true;
    },
    'authorization-boundary',
  );
  assertInvalidReport(
    (report) => {
      report.zones.find((zone) => zone.zoneId === '120').terrain.available = true;
    },
    'missing-terrain-fail-closed',
  );
  assertInvalidReport(
    (report) => {
      report.zones.reverse();
    },
    'zones.ids',
  );
  assertInvalidReport(
    (report) => {
      report.w072RepairQueue.reverse();
    },
    'repairQueue-order',
  );
  assertInvalidReport(
    (report) => {
      report.scope.w059.status = 'w060-alias';
    },
    'scope.w059',
  );
  assertInvalidReport(
    (report) => {
      report.sourcePins = null;
    },
    'sourcePins-shape',
  );

  assert.doesNotThrow(() => validateRfW071Report({}));
  assert.equal(validateRfW071Report({}).valid, false);
  assert.equal(validateRfW071Report(null).valid, false);
});

test('RF-W071 固定输入拒绝缺失、字节漂移、哈希漂移和畸形内容', () => {
  const root = makeTempDirectory();
  const missingPath = path.join(root, 'missing.json');
  assert.throws(
    () => readPinnedInput(missingPath, 'fixture', {
      bytes: 2,
      sha256: sha256(Buffer.from('{}')),
    }),
    (error) => (
      error?.code === 'RF_W071_INPUT_ERROR'
      && /fixture not found/.test(error.message)
    ),
  );

  const validPath = path.join(root, 'valid.json');
  const validBuffer = Buffer.from('{"ok":true}', 'utf8');
  fs.writeFileSync(validPath, validBuffer);
  const valid = readPinnedInput(validPath, 'fixture', {
    bytes: validBuffer.length,
    sha256: sha256(validBuffer),
  });
  assert.deepEqual(valid.value, { ok: true });
  assert.equal(valid.bytes, validBuffer.length);
  assert.equal(valid.sha256, sha256(validBuffer));

  assert.throws(
    () => readPinnedInput(validPath, 'fixture', {
      bytes: validBuffer.length + 1,
      sha256: sha256(validBuffer),
    }),
    /fixture bytes mismatch/u,
  );
  assert.throws(
    () => readPinnedInput(validPath, 'fixture', {
      bytes: validBuffer.length,
      sha256: '0'.repeat(64),
    }),
    /fixture sha256 mismatch/u,
  );

  const malformedPath = path.join(root, 'malformed.json');
  const malformedBuffer = Buffer.from('{', 'utf8');
  fs.writeFileSync(malformedPath, malformedBuffer);
  assert.throws(
    () => readPinnedInput(malformedPath, 'fixture', {
      bytes: malformedBuffer.length,
      sha256: sha256(malformedBuffer),
    }),
    /fixture is not valid JSON/u,
  );
  const arrayPath = path.join(root, 'array.json');
  const arrayBuffer = Buffer.from('[]', 'utf8');
  fs.writeFileSync(arrayPath, arrayBuffer);
  assert.throws(
    () => readPinnedInput(arrayPath, 'fixture', {
      bytes: arrayBuffer.length,
      sha256: sha256(arrayBuffer),
    }),
    /JSON root must be an object/u,
  );

  const sourcePath = path.join(root, 'source.mjs');
  const sourceBuffer = Buffer.from('#!/usr/bin/env node\n', 'utf8');
  fs.writeFileSync(sourcePath, sourceBuffer);
  const source = readPinnedInput(sourcePath, 'source', {
    kind: 'source',
    bytes: sourceBuffer.length,
    sha256: sha256(sourceBuffer),
  });
  assert.equal(source.value, sourceBuffer.toString('utf8'));

  const invalidSourcePath = path.join(root, 'invalid-source.mjs');
  const invalidSourceBuffer = Buffer.from([0xff, 0xfe]);
  fs.writeFileSync(invalidSourcePath, invalidSourceBuffer);
  assert.throws(
    () => readPinnedInput(invalidSourcePath, 'source', {
      kind: 'source',
      bytes: invalidSourceBuffer.length,
      sha256: sha256(invalidSourceBuffer),
    }),
    /not valid UTF-8 source/u,
  );

  const emptyRepository = path.join(root, 'empty-repository');
  fs.mkdirSync(emptyRepository);
  assert.throws(
    () => loadLiveRfW071Inputs({ repoRoot: emptyRepository }),
    (error) => (
      error?.code === 'RF_W071_INPUT_ERROR'
      && /input\.w049Contract not found/.test(error.message)
    ),
  );
});

test('RF-W071 产物写入、回读、篡改检测与失败保护', () => {
  const root = makeTempDirectory();
  const firstDirectory = path.join(root, 'first');
  const secondDirectory = path.join(root, 'second');
  const first = writeRfW071Artifacts({
    outputDirectory: firstDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  const second = writeRfW071Artifacts({
    outputDirectory: secondDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  assert.deepEqual(first.mismatches, []);
  assert.equal(first.reportSha256, second.reportSha256);
  assert.equal(first.markdownSha256, second.markdownSha256);
  assert.equal(first.manifestSha256, second.manifestSha256);
  assert.deepEqual(
    fs.readdirSync(firstDirectory).sort(),
    ['manifest.json', 'report.json', 'report.md'],
  );
  assert.equal(
    fs.readFileSync(path.join(firstDirectory, 'report.md'), 'utf8'),
    renderRfW071Markdown(liveReport),
  );
  const manifest = readJson(path.join(firstDirectory, 'manifest.json'));
  assert.equal(
    manifest.files.find((entry) => entry.name === 'report.json').sha256,
    createHash('sha256')
      .update(fs.readFileSync(path.join(firstDirectory, 'report.json')))
      .digest('hex'),
  );
  assert.deepEqual(
    verifyArtifactDirectory(firstDirectory, {
      repoRoot: repositoryRoot,
    }),
    [],
  );

  const emptyRepository = path.join(root, 'empty-repository');
  fs.mkdirSync(emptyRepository);
  const missingPins = verifyArtifactDirectory(firstDirectory, {
    repoRoot: emptyRepository,
  });
  assert.equal(
    missingPins.filter((entry) => entry.code === 'source-pin-missing').length,
    24,
  );
  assert.deepEqual(
    verifyArtifactDirectory(firstDirectory, {
      repoRoot: emptyRepository,
      verifySourcePins: false,
    }),
    [],
  );

  const tamperedDirectory = path.join(root, 'tampered');
  writeRfW071Artifacts({
    outputDirectory: tamperedDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  const tamperedPath = path.join(tamperedDirectory, 'report.json');
  const tamperedText = fs.readFileSync(tamperedPath, 'utf8')
    .replace(
      '"productChangesApplied": false',
      '"productChangesApplied": true',
    );
  fs.writeFileSync(tamperedPath, tamperedText);
  const tamperedMismatches = verifyArtifactDirectory(tamperedDirectory, {
    repoRoot: repositoryRoot,
  });
  assert.ok(tamperedMismatches.some((entry) => (
    entry.code === 'artifact-bytes-mismatch'
  )));
  assert.ok(tamperedMismatches.some((entry) => (
    entry.code === 'artifact-sha256-mismatch'
  )));
  assert.ok(tamperedMismatches.some((entry) => (
    entry.code.startsWith('report-invariant:productChangesApplied')
  )));
  assert.ok(tamperedMismatches.some((entry) => (
    entry.code === 'markdown-content-mismatch'
  )));

  const extraDirectory = path.join(root, 'extra');
  writeRfW071Artifacts({
    outputDirectory: extraDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  fs.writeFileSync(path.join(extraDirectory, 'unexpected.txt'), 'x');
  assert.ok(
    verifyArtifactDirectory(extraDirectory, {
      repoRoot: repositoryRoot,
    }).some((entry) => entry.code === 'artifact-set-mismatch'),
  );
  assert.throws(
    () => writeRfW071Artifacts({
      outputDirectory: extraDirectory,
      report: liveReport,
      repoRoot: repositoryRoot,
    }),
    /unexpected entries/u,
  );

  const missingManifestDirectory = path.join(root, 'missing-manifest');
  writeRfW071Artifacts({
    outputDirectory: missingManifestDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  fs.rmSync(path.join(missingManifestDirectory, 'manifest.json'));
  assert.ok(
    verifyArtifactDirectory(missingManifestDirectory, {
      repoRoot: repositoryRoot,
    }).some((entry) => entry.code === 'manifest-missing'),
  );
  assert.ok(
    verifyArtifactDirectory(path.join(root, 'absent'), {
      repoRoot: repositoryRoot,
    }).some((entry) => entry.code === 'output-missing'),
  );

  const structuralReportDirectory = path.join(root, 'structural-report');
  writeRfW071Artifacts({
    outputDirectory: structuralReportDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  fs.writeFileSync(
    path.join(structuralReportDirectory, 'report.json'),
    '{}\n',
  );
  const structuralReportMismatches = verifyArtifactDirectory(
    structuralReportDirectory,
    { repoRoot: repositoryRoot },
  );
  assert.ok(structuralReportMismatches.some((entry) => (
    entry.code === 'markdown-render-failed'
  )));
  assert.ok(structuralReportMismatches.some((entry) => (
    entry.code.startsWith('report-invariant:')
  )));

  const structuralManifestDirectory = path.join(root, 'structural-manifest');
  writeRfW071Artifacts({
    outputDirectory: structuralManifestDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  fs.writeFileSync(
    path.join(structuralManifestDirectory, 'manifest.json'),
    'null\n',
  );
  assert.ok(
    verifyArtifactDirectory(structuralManifestDirectory, {
      repoRoot: repositoryRoot,
    }).some((entry) => entry.code === 'manifest-header-invalid'),
  );

  const forged = cloneLiveReport();
  forged.productChangesApplied = true;
  const rejectedDirectory = path.join(root, 'rejected');
  assert.throws(
    () => writeRfW071Artifacts({
      outputDirectory: rejectedDirectory,
      report: forged,
      repoRoot: repositoryRoot,
    }),
    /report invariant failure before write/u,
  );
  assert.equal(fs.existsSync(rejectedDirectory), false);

  assert.deepEqual(
    verifyArtifactDirectory(RF_W071_DEFAULT_OUTPUT_DIRECTORY, {
      repoRoot: repositoryRoot,
    }),
    [],
  );
});

test('RF-W071 CLI 参数、写入/回读退出码与输入错误映射', async () => {
  assert.deepEqual(parseArgs([], { cwd: repositoryRoot }), {
    mode: 'verify',
    outputDirectory: RF_W071_DEFAULT_OUTPUT_DIRECTORY,
    generatedAt: RF_W071_GENERATED_AT,
    jsonOutput: false,
  });
  assert.equal(parseArgs(['--help'], { cwd: repositoryRoot }).mode, 'help');
  assert.equal(parseArgs(['-h'], { cwd: repositoryRoot }).mode, 'help');
  const parsedWrite = parseArgs([
    '--write',
    '--output',
    'qa-out',
    '--generated-at',
    '2026-12-20T08:30:00+08:00',
    '--json',
  ], { cwd: repositoryRoot });
  assert.equal(parsedWrite.mode, 'write');
  assert.equal(
    parsedWrite.outputDirectory,
    path.join(repositoryRoot, 'qa-out'),
  );
  assert.equal(parsedWrite.generatedAt, '2026-12-20T00:30:00.000Z');
  assert.equal(parsedWrite.jsonOutput, true);
  assert.equal(
    parseArgs(['--verify', '--output', 'qa-out'], {
      cwd: repositoryRoot,
    }).mode,
    'verify',
  );

  assert.throws(() => parseArgs('--verify'), /argv must be an array/u);
  assert.throws(() => parseArgs(['--bad']), /unknown argument/u);
  assert.throws(
    () => parseArgs(['--write', '--output']),
    /--output requires a non-empty path/u,
  );
  assert.throws(
    () => parseArgs(['--write', '--output', '--verify']),
    /--output requires a non-empty path/u,
  );
  assert.throws(
    () => parseArgs(['--write', '--output', 'a', '--output', 'b']),
    /duplicate argument: --output/u,
  );
  assert.throws(
    () => parseArgs(['--write', '--generated-at']),
    /requires an ISO timestamp/u,
  );
  assert.throws(
    () => parseArgs(['--write', '--generated-at', 'not-a-date']),
    /requires an ISO timestamp/u,
  );
  assert.throws(
    () => parseArgs([
      '--verify',
      '--generated-at',
      '2026-12-20T00:00:00.000Z',
    ]),
    /only valid with --write/u,
  );
  assert.throws(
    () => parseArgs(['--write', '--write']),
    /duplicate mode argument/u,
  );
  assert.throws(
    () => parseArgs(['--write', '--help']),
    /cannot be combined/u,
  );
  assert.throws(
    () => parseArgs(['--verify', 'extra']),
    /unknown argument/u,
  );

  const root = makeTempDirectory();
  const outputDirectory = path.join(root, 'cli-output');
  const timestamp = '2026-12-20T01:02:03.000Z';
  const buildReport = async ({ generatedAt }) => ({
    ...cloneLiveReport(),
    generatedAt,
  });
  const written = await runRfW071QaCli([
    '--write',
    '--output',
    outputDirectory,
    '--generated-at',
    timestamp,
  ], {
    buildReport,
    repoRoot: repositoryRoot,
  });
  assert.equal(written.exitCode, 1);
  assert.equal(written.written, true);
  assert.equal(written.report.status, 'FAIL');
  assert.equal(written.report.generatedAt, timestamp);
  assert.deepEqual(written.mismatches, []);
  assert.match(written.stdout, /\[rf-w071\] written/u);
  assert.match(written.stdout, /status=FAIL/u);
  assert.match(written.stdout, /mismatches=0/u);

  const verified = await runRfW071QaCli([
    '--verify',
    '--output',
    outputDirectory,
    '--json',
  ], {
    buildReport,
    repoRoot: repositoryRoot,
  });
  assert.equal(verified.exitCode, 0);
  assert.equal(verified.written, false);
  assert.equal(verified.report.status, 'FAIL');
  assert.equal(verified.report.generatedAt, timestamp);
  assert.deepEqual(verified.mismatches, []);
  const verifyPayload = JSON.parse(verified.stdout);
  assert.equal(verifyPayload.mode, 'verify');
  assert.equal(verifyPayload.mismatches.length, 0);
  assert.equal(verifyPayload.summary.activeZonesEvaluated, 17);

  const help = await runRfW071QaCli(['--help'], {
    buildReport,
    repoRoot: repositoryRoot,
  });
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /Usage:/u);
  assert.match(help.stdout, new RegExp(
    RF_W071_QA_SCRIPT_RELATIVE_PATH.replaceAll('/', '\\/'),
  ));
  assert.equal(help.written, false);

  await assert.rejects(
    () => runRfW071QaCli([
      '--write',
      '--output',
      outputDirectory,
    ], {
      buildReport: async () => {
        throw new Error('simulated malformed input');
      },
      repoRoot: repositoryRoot,
    }),
    /simulated malformed input/u,
  );
  assert.deepEqual(
    verifyArtifactDirectory(outputDirectory, {
      repoRoot: repositoryRoot,
    }),
    [],
  );

  const emptyRepository = path.join(root, 'missing-inputs');
  fs.mkdirSync(emptyRepository);
  let stderr = '';
  const exitCode = await main([
    '--verify',
    '--output',
    outputDirectory,
  ], {
    run: () => runRfW071QaCli([
      '--verify',
      '--output',
      outputDirectory,
    ], {
      repoRoot: emptyRepository,
    }),
    writeStdout: () => {},
    writeStderr: (text) => {
      stderr += text;
    },
  });
  assert.equal(exitCode, 2);
  assert.match(stderr, /\[rf-w071\] ERROR/u);
  assert.match(stderr, /input\.w049Contract not found/u);
  assert.match(stderr, /RF_W071_INPUT_ERROR/u);
  assert.equal(fs.existsSync(path.join(emptyRepository, 'output')), false);
});
