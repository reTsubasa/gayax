import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  RF_W034_BROWSER_SCHEMA,
  RF_W034_GENERATED_AT,
  RF_W034_HISTORICAL_SLOPE_WITNESS_Z,
  RF_W034_INTERIOR_ZONE_IDS,
  RF_W034_ISSUE,
  RF_W034_MANIFEST_SCHEMA,
  RF_W034_MATRIX_SCHEMA,
  RF_W034_MISSING_ZONE_IDS,
  RF_W034_MOVEMENT_SCHEMA,
  RF_W034_OUTDOOR_ZONE_IDS,
  RF_W034_PRESENT_ZONE_IDS,
  RF_W034_PRE_MAPPING,
  RF_W034_RESIDUAL_LEDGER,
  RF_W034_SCHEMA,
  RF_W034_STATUS,
  RF_W034_WORK_ITEM,
  RF_W034_ZONE_IDS,
  buildRfW034ArtifactNames,
  buildRfW034Artifacts,
  buildRfW034MovementEvidence,
  buildRfW034TerrainMatrix,
  parseRfW034Args,
  verifyRfW034ArtifactDirectory,
} from '../scripts/qa-rf-w034-terrain-movement.mjs';

const EXPECTED_ARTIFACTS = Object.freeze([
  'browser-probe.json',
  'manifest.json',
  'movement-evidence.json',
  'report.json',
  'report.md',
  'terrain-matrix.json',
]);

const EXPECTED_RLE = Object.freeze({
  121: {
    runs: 1377,
    forbiddenCount: 397575,
    sha256:
      '83cef8ee59d95465cf976c1afa9987abdfe6e29c3d9566b266e3cd9076e380da',
  },
  122: {
    runs: 127,
    forbiddenCount: 404278,
    sha256:
      'e4856ac4321c192f767c8a71c884c10783a3682e7ea8b0e7946ba695cb7a4ed3',
  },
  131: {
    runs: 2237,
    forbiddenCount: 392674,
    sha256:
      '7907cf476be8867a93846885df1c83b33fb3f97821a2f02ceea94d8a5fcb240c',
  },
  199: {
    runs: 7332,
    forbiddenCount: 1483506,
    sha256:
      '24990dba3b9d3c5315a8e680832af90ad8b460fc2a9738d71fe946a781d05502',
  },
  221: {
    runs: 2099,
    forbiddenCount: 400083,
    sha256:
      '2e9023b9d82168c5778c5fcafb805b16749df35201f524a838ccd1b3fbda7bd5',
  },
  222: {
    runs: 127,
    forbiddenCount: 404278,
    sha256:
      'e4856ac4321c192f767c8a71c884c10783a3682e7ea8b0e7946ba695cb7a4ed3',
  },
  299: {
    runs: 6045,
    forbiddenCount: 2413760,
    sha256:
      '2f27f3fd70864f02a4a864b21b76e495abc85611fefbba9210a7da9a5c30f2d8',
  },
  321: {
    runs: 3397,
    forbiddenCount: 387806,
    sha256:
      '98fed57a5d67712c8db3c4241b43c2984df45910106082580e2810cbd6d093fb',
  },
  322: {
    runs: 127,
    forbiddenCount: 404278,
    sha256:
      'e4856ac4321c192f767c8a71c884c10783a3682e7ea8b0e7946ba695cb7a4ed3',
  },
  399: {
    runs: 5733,
    forbiddenCount: 1673855,
    sha256:
      'f684811e58418b3220c5b1e9d3105b37323ffda365fc3f050323318ac5e5b33b',
  },
  410: {
    runs: 1351,
    forbiddenCount: 102286,
    sha256:
      '057c69e38a11fe64b3b26e00d0a51da22d8a88300c0154da2e4a84c908296dc6',
  },
  499: {
    runs: 16453,
    forbiddenCount: 5765452,
    sha256:
      'be3b9cf6904ae772972dbaee7cd5ae77551940c877d8a2faf0d873df54d5bb6c',
  },
  599: {
    runs: 3405,
    forbiddenCount: 483456,
    sha256:
      '51a66393a87c4cedbe0cb9296b6f48ad9f681cbf3a3b8e4e63855af899cbb650',
  },
});

let cachedMatrix = null;
let cachedMovement = null;
let cachedArtifacts = null;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function terrainMatrix() {
  if (!cachedMatrix) cachedMatrix = buildRfW034TerrainMatrix();
  return cachedMatrix;
}

function movementEvidence() {
  if (!cachedMovement) cachedMovement = buildRfW034MovementEvidence();
  return cachedMovement;
}

function syntheticBrowserProbe() {
  return {
    schema: RF_W034_BROWSER_SCHEMA,
    generatedAt: RF_W034_GENERATED_AT,
    workItem: RF_W034_WORK_ITEM,
    issue: RF_W034_ISSUE,
    status: RF_W034_STATUS,
    preMappedRelease: { ...RF_W034_PRE_MAPPING },
    completed: true,
    scenarios: [
      {
        id: 'slope-ground-follow-strict-jump',
        checks: { allPassed: true },
        summary: {
          description: '坡面贴地跟随 + Space 腾空 + 严格落地',
          metricSummary:
            'walk=4.2u, maxGroundError=0, airFrames=2, landingError=0',
        },
      },
      {
        id: 'forbidden-boundary-axis-slide',
        checks: { allPassed: true },
        summary: {
          description: '禁止格边界 X 阻挡、Y 轴滑移（服务端与客户端）',
          metricSummary:
            'authΔ=(0,4.6), predΔ=(0,4.6), groundError=0',
        },
      },
    ],
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
    },
    serverErrors: [],
    summary: {
      scenarios: 2,
      slopeWalkingFrameCount: 3,
      slopeMaxGroundError: 0,
      slopeAirborneFrameCount: 2,
      slopePeakZ: 464.664285595,
      slopeLandingGroundError: 0,
      slopeServerLandingGroundError: 0.004636646,
      slopeCurrentInitialZ: 392.87676800000156,
      slopeHistoricalReferenceZ: RF_W034_HISTORICAL_SLOPE_WITNESS_Z,
      slopeCurrentMinusHistoricalZ:
        392.87676800000156 - RF_W034_HISTORICAL_SLOPE_WITNESS_Z,
      boundaryAuthoritativeDeltaX: 0,
      boundaryAuthoritativeDeltaY: 4.6,
      boundaryPredictedDeltaX: 0,
      boundaryPredictedDeltaY: 4.6,
      diagnostics: {
        consoleErrors: 0,
        pageErrors: 0,
        requestFailures: 0,
        failedResponses: 0,
      },
      serverErrors: 0,
    },
    checks: {
      bothScenariosPresent: true,
      slopeScenarioPassed: true,
      boundaryScenarioPassed: true,
      diagnosticsClean: true,
      serverErrorsZero: true,
      allChecksPassed: true,
    },
  };
}

function artifacts() {
  if (!cachedArtifacts) {
    cachedArtifacts = buildRfW034Artifacts({
      terrainMatrix: terrainMatrix(),
      movementEvidence: movementEvidence(),
      browserProbe: syntheticBrowserProbe(),
    });
  }
  return cachedArtifacts;
}

function writeArtifactDirectory(t, name) {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), `gayax-rf-w034-${name}-`),
  );
  t.after(() => fs.rmSync(directory, {
    recursive: true,
    force: true,
  }));
  for (const artifactName of buildRfW034ArtifactNames()) {
    fs.writeFileSync(
      path.join(directory, artifactName),
      artifacts().buffers[artifactName],
    );
  }
  return directory;
}

test('RF-W034 17 Zone 矩阵锁定 13 区 RLE 段数、禁止格与快照哈希', () => {
  const matrix = terrainMatrix();
  assert.equal(matrix.schema, RF_W034_MATRIX_SCHEMA);
  assert.equal(matrix.generatedAt, RF_W034_GENERATED_AT);
  assert.equal(matrix.workItem, RF_W034_WORK_ITEM);
  assert.equal(matrix.issue, RF_W034_ISSUE);
  assert.equal(matrix.checks.allPassed, true);
  assert.deepEqual(
    matrix.zones.map((zone) => zone.zoneId),
    [...RF_W034_ZONE_IDS],
  );
  assert.deepEqual(
    matrix.zones
      .filter((zone) => zone.terrainPresent)
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W034_PRESENT_ZONE_IDS].sort(),
  );
  assert.deepEqual(
    matrix.zones
      .filter((zone) => !zone.terrainPresent)
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W034_MISSING_ZONE_IDS].sort(),
  );
  assert.deepEqual(
    matrix.zones
      .filter((zone) => zone.category === 'outdoor')
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W034_OUTDOOR_ZONE_IDS].sort(),
  );
  assert.deepEqual(
    matrix.zones
      .filter((zone) => zone.category === 'interior')
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W034_INTERIOR_ZONE_IDS].sort(),
  );
  assert.equal(matrix.summary.zones, 17);
  assert.equal(matrix.summary.presentTerrainZones, 13);
  assert.equal(matrix.summary.missingTerrainZones, 4);
  assert.equal(matrix.summary.outdoorZones, 6);
  assert.equal(matrix.summary.interiorZones, 11);
  assert.equal(matrix.summary.usableCollisionSnapshots, 13);
  assert.equal(matrix.summary.totalHeightSamples, 24442765);
  assert.equal(matrix.summary.totalHeightFileBytes, 48885530);
  assert.equal(matrix.summary.totalTinfoFileBytes, 24412160);
  assert.equal(matrix.summary.totalForbiddenTiles, 14713287);
  assert.equal(matrix.summary.totalRleRuns, 49810);

  for (const zone of matrix.zones.filter((entry) => entry.terrainPresent)) {
    const expected = EXPECTED_RLE[zone.zoneId];
    const snapshot = zone.terrain.collisionSnapshot;
    assert.ok(expected, `未锁定 RLE 证据：${zone.zoneId}`);
    assert.equal(zone.terrain.vertexSpacingX, 7.8125);
    assert.equal(zone.terrain.vertexSpacingY, 7.8125);
    assert.equal(snapshot.runCount, expected.runs);
    assert.equal(snapshot.forbiddenCount, expected.forbiddenCount);
    assert.equal(snapshot.rleSnapshotSha256, expected.sha256);
    assert.equal(snapshot.usable, true);
  }
  for (const zone of matrix.zones.filter((entry) => !entry.terrainPresent)) {
    assert.deepEqual(zone.terrain, {
      status: 'explicit-missing',
      reason: 'no-terrain-source',
      heightFile: null,
      tinfoFile: null,
      fabricated: false,
    });
  }
});

test('RF-W034 移动证据可重复重算并锁定严格落地、边界滑移与诊断坡度', () => {
  const evidence = movementEvidence();
  assert.deepEqual(evidence, buildRfW034MovementEvidence());
  assert.equal(evidence.schema, RF_W034_MOVEMENT_SCHEMA);
  assert.equal(evidence.checks.allPassed, true);
  assert.deepEqual(
    Object.entries(evidence.checks).filter(([, passed]) => !passed),
    [],
  );
  assert.deepEqual(
    evidence.slopeAndJump.witness.points.map((point) => ({
      name: point.name,
      x: point.x,
      y: point.y,
      groundZ: point.groundZ,
    })),
    [
      {
        name: 'low',
        x: 18967,
        y: 8365,
        groundZ: 302.0441920000024,
      },
      {
        name: 'witness',
        x: 18967,
        y: 8378,
        groundZ: 392.87676800000156,
      },
      {
        name: 'high',
        x: 18967,
        y: 8390,
        groundZ: 479.57328000000433,
      },
    ],
  );
  for (const side of ['server', 'client']) {
    assert.equal(evidence.slopeAndJump[side].equality.landed, false);
    assert.equal(evidence.slopeAndJump[side].equality.grounded, false);
    assert.equal(evidence.slopeAndJump[side].supportJustAbove.landed, true);
    assert.equal(
      evidence.slopeAndJump[side].supportJustBelow.landed,
      false,
    );
  }
  assert.deepEqual(evidence.collisionBoundary.slide.server, {
    x: 4582.03125,
    y: 7662.109375,
  });
  assert.deepEqual(
    evidence.collisionBoundary.slide.client,
    evidence.collisionBoundary.slide.server,
  );
  assert.equal(
    evidence.originalSlopeDiagnostic.constants.probeStep,
    0.10000000149011612,
  );
  assert.equal(
    evidence.originalSlopeDiagnostic.constants.atanScale,
    0.06400000303983688,
  );
  assert.equal(
    evidence.originalSlopeDiagnostic.constants.orthogonalOffset,
    1.5707600116729736,
  );
  assert.equal(
    evidence.originalSlopeDiagnostic.witnessSample.appliedToMovement,
    false,
  );
  assert.equal(
    evidence.originalSlopeDiagnostic.witnessSample.headingSemantics,
    'B-inferred-not-authoritative',
  );
  assert.equal(evidence.authorities.notApplied.slopeSpeedOrSupport, true);
  assert.equal(evidence.authorities.notApplied.auxiliarySurfacesFOrW, true);
  assert.equal(evidence.authorities.notApplied.supportReturnCodes, true);
  assert.equal(
    evidence.authorities.notApplied.originalDynamicBridgeStepWallGoldenTrajectories,
    true,
  );
});

test('RF-W034 产物生成器固定 exact-set、哈希与只读回读契约', (t) => {
  const built = artifacts();
  assert.deepEqual(buildRfW034ArtifactNames(), EXPECTED_ARTIFACTS);
  assert.deepEqual(Object.keys(built.buffers).sort(), EXPECTED_ARTIFACTS);
  assert.equal(built.manifest.schema, RF_W034_MANIFEST_SCHEMA);
  assert.deepEqual(built.manifest.exactFileSet, EXPECTED_ARTIFACTS);
  assert.equal(built.manifest.expectedArtifactCount, 6);
  assert.equal(built.manifest.files.length, 5);
  assert.deepEqual(
    built.manifest.files.map((record) => record.path),
    EXPECTED_ARTIFACTS.filter((name) => name !== 'manifest.json'),
  );
  for (const record of built.manifest.files) {
    const buffer = built.buffers[record.path];
    assert.equal(record.bytes, buffer.length);
    assert.equal(record.sha256, sha256(buffer));
  }
  assert.equal(built.report.schema, RF_W034_SCHEMA);
  assert.equal(built.report.summary.zones, 17);
  assert.equal(built.report.summary.presentTerrainZones, 13);
  assert.equal(built.report.summary.missingTerrainZones, 4);
  assert.equal(built.report.summary.browserScenarios, 2);
  assert.equal(built.report.summary.allChecksPassed, true);
  assert.equal(built.report.summary.diagnosticsClean, true);
  assert.equal(built.report.summary.slopeDiagnosticAppliedToMovement, false);
  assert.deepEqual(built.report.preMappedRelease, {
    ...RF_W034_PRE_MAPPING,
  });
  assert.deepEqual(
    built.report.residualLedger,
    RF_W034_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
  );
  assert.match(built.reportMarkdown, /RF-W034 17 Active Zone/);
  assert.match(built.reportMarkdown, /slope-ground-follow-strict-jump/);
  assert.match(built.reportMarkdown, /forbidden-boundary-axis-slide/);

  const directory = writeArtifactDirectory(t, 'exact-set');
  assert.deepEqual(fs.readdirSync(directory).sort(), EXPECTED_ARTIFACTS);
  assert.deepEqual(verifyRfW034ArtifactDirectory(directory), []);
});

test('RF-W034 回读拒绝 extra、缺件、字节/哈希、报告字段与 manifest 篡改', (t) => {
  const cases = [
    {
      name: 'extra-file',
      tamper(directory) {
        fs.writeFileSync(path.join(directory, 'extra.txt'), 'unexpected');
      },
      codes: ['exact-file-set-mismatch'],
    },
    {
      name: 'deleted-file',
      tamper(directory) {
        fs.unlinkSync(path.join(directory, 'report.md'));
      },
      codes: ['exact-file-set-mismatch', 'file-missing'],
    },
    {
      name: 'changed-bytes',
      tamper(directory) {
        fs.appendFileSync(path.join(directory, 'movement-evidence.json'), '\n');
      },
      codes: ['file-bytes-mismatch', 'file-sha256-mismatch', 'file-lines-mismatch'],
    },
    {
      name: 'changed-manifest-hash',
      tamper(directory) {
        const manifestPath = path.join(directory, 'manifest.json');
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        const record = manifest.files.find(
          (entry) => entry.path === 'browser-probe.json',
        );
        record.sha256 = '0'.repeat(64);
        fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
      },
      codes: ['file-sha256-mismatch'],
    },
    {
      name: 'changed-report-field',
      tamper(directory) {
        const reportPath = path.join(directory, 'report.json');
        const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
        report.summary.zones = 16;
        fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
      },
      codes: [
        'file-sha256-mismatch',
        'manifest-report-contract-mismatch',
      ],
    },
  ];
  for (const testCase of cases) {
    const directory = writeArtifactDirectory(t, testCase.name);
    testCase.tamper(directory);
    const mismatches = verifyRfW034ArtifactDirectory(directory);
    const codes = new Set(mismatches.map((entry) => entry.code));
    assert.ok(mismatches.length > 0, testCase.name);
    for (const code of testCase.codes) {
      assert.ok(codes.has(code), `${testCase.name}: ${code}`);
    }
  }
});

test('RF-W034 CLI 参数仅接受 write、verify 与 help', () => {
  assert.deepEqual(parseRfW034Args([]), { mode: 'verify' });
  assert.deepEqual(parseRfW034Args(['--write']), { mode: 'write' });
  assert.deepEqual(parseRfW034Args(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW034Args(['--help']), { mode: 'help' });
  assert.deepEqual(parseRfW034Args(['-h']), { mode: 'help' });
  assert.throws(() => parseRfW034Args(['--unknown']), /未知参数/);
  assert.throws(() => parseRfW034Args(['--write', '--verify']), /一次只能/);
});
