import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { deflateSync } from 'node:zlib';

import { BASE_ONLY_SUPPORT_STATE_SOURCE } from '../src/jump-physics.js';
import {
  RF_W035_BROWSER_SCENARIO_ID,
  RF_W035_BROWSER_SCHEMA,
  RF_W035_GENERATED_AT,
  RF_W035_INTERIOR_ZONE_IDS,
  RF_W035_ISSUE,
  RF_W035_MANIFEST_SCHEMA,
  RF_W035_MATRIX_SCHEMA,
  RF_W035_MISSING_ZONE_IDS,
  RF_W035_OUTDOOR_ZONE_IDS,
  RF_W035_PRE_MAPPING,
  RF_W035_PRESENT_ZONE_IDS,
  RF_W035_SCHEMA,
  RF_W035_SLOPE_WITNESS,
  RF_W035_STATUS,
  RF_W035_SWEEP_SCHEMA,
  RF_W035_VIEWPORT,
  RF_W035_WORK_ITEM,
  RF_W035_ZONE_IDS,
  analyzeRfW035Screenshot,
  buildRfW035ArtifactNames,
  buildRfW035Artifacts,
  buildRfW035SupportMatrix,
  buildRfW035SweepEvidence,
  parseRfW035Args,
} from '../scripts/qa-rf-w035-support-sweep.mjs';
import {
  RF_W035_VERIFIER_ARTIFACT_NAMES,
  parseRfW035VerifierArgs,
  runRfW035VerifierCli,
  verifyRfW035ArtifactDirectory,
} from '../scripts/verify-rf-w035-support-sweep.mjs';

const EXPECTED_ARTIFACTS = Object.freeze([
  'browser-witness.json',
  'manifest.json',
  'report.json',
  'report.md',
  'support-matrix.json',
  'sweep-evidence.json',
  'zone299-slope-witness.png',
]);
const EXPECTED_SUPPORT_IDS = Object.freeze([
  'support-code-2-base-terrain',
  'support-code-0-no-candidate',
  'support-code-3-primary-beyond-default',
  'support-code-4-first-auxiliary-mode2',
  'support-code-1-second-auxiliary-fallback',
  'support-code-5-secondary-attachment',
  'support-spatial-window-and-secondary',
  'support-sentinel-preliminary-hit',
  'support-sentinel-preliminary-miss',
  'support-propagate-save-set-restore',
]);
const EXPECTED_SWEEP_IDS = Object.freeze([
  'sweep-zero-delta-early-return',
  'sweep-epsilon-clears-unit-minimum-100',
  'sweep-normalize-sample-endpoints',
  'sweep-matrix-three-probes',
  'sweep-probe-offset-float32-order',
  'sweep-distance-default-primary-secondary',
  'sweep-full-displacement',
  'sweep-stop-branch-boundaries',
  'sweep-asymmetric-side-slips',
  'sweep-side-step-scale-without-probe-radius',
  'sweep-preflight-block-and-propagate-restore',
  'sweep-preflight-skip',
  'sweep-query-error-propagate-restore',
  'sweep-clamp-delta-positive-only',
]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) !== 0
        ? (value >>> 1) ^ 0xedb88320
        : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

let cachedMatrix = null;
let cachedSweep = null;
let cachedArtifacts = null;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value = CRC_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([length, typeBytes, data, crc]);
}

function encodePng(width, height, pixelAt) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * (stride + 1);
    raw[rowOffset] = 0;
    for (let x = 0; x < width; x += 1) {
      const [red, green, blue, alpha] = pixelAt(x, y);
      const offset = rowOffset + 1 + x * 4;
      raw[offset] = red;
      raw[offset + 1] = green;
      raw[offset + 2] = blue;
      raw[offset + 3] = alpha;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function syntheticScreenshot() {
  return encodePng(
    RF_W035_VIEWPORT.width,
    RF_W035_VIEWPORT.height,
    (x, y) => (
      (x + y) % 3 === 0
        ? [24, 72, 108, 255]
        : [182, 201, 194, 255]
    ),
  );
}

function matrix() {
  if (!cachedMatrix) cachedMatrix = buildRfW035SupportMatrix();
  return cachedMatrix;
}

function sweep() {
  if (!cachedSweep) cachedSweep = buildRfW035SweepEvidence();
  return cachedSweep;
}

function syntheticBrowserWitness(screenshotBuffer) {
  const target = { ...RF_W035_SLOPE_WITNESS };
  const screenshot = analyzeRfW035Screenshot(screenshotBuffer);
  const movement = {
    at: 2000,
    x: target.x,
    y: target.y,
    predictedX: target.x,
    predictedY: target.y,
    authoritativeX: target.x,
    authoritativeY: target.y,
    z: target.expectedGround,
    grounded: true,
    terrainCollisionUsable: true,
    jumpPrediction: {
      z: target.expectedGround,
      grounded: true,
      source: BASE_ONLY_SUPPORT_STATE_SOURCE,
      authoritySeq: 1,
    },
  };
  const lastFrame = {
    sampleAt: 1010,
    at: 1000,
    x: target.x,
    y: target.y,
    predictedX: target.x,
    predictedY: target.y,
    z: target.expectedGround,
    grounded: true,
    jumpZ: target.expectedGround,
    jumpGrounded: true,
    terrainCollisionUsable: true,
  };
  const checks = {
    fixturePositionMatchesTarget: true,
    initialGroundMatchesCode2Support: true,
    code2BaseOnlyResolved: true,
    isolatedMovementContracts: true,
    collisionSnapshotUsable: true,
    rendererTerrainDrawObserved: true,
    runtimeFramesObserved: true,
    runtimeFrameGrounded: true,
    screenshotMatchesViewport: true,
    screenshotNonSolid: true,
    diagnosticsClean: true,
    serverErrorsZero: true,
    allPassed: true,
  };
  return {
    schema: RF_W035_BROWSER_SCHEMA,
    generatedAt: RF_W035_GENERATED_AT,
    workItem: RF_W035_WORK_ITEM,
    issue: RF_W035_ISSUE,
    status: RF_W035_STATUS,
    preMappedRelease: { ...RF_W035_PRE_MAPPING },
    viewport: { ...RF_W035_VIEWPORT },
    browser: {
      product: 'Google Chrome',
      version: '143.0.0.0',
      headless: true,
      renderingPath: 'swiftshader-webgl',
    },
    worldId: '299',
    zoneName: matrix().zones.find((zone) => zone.zoneId === '299').name,
    fixture: {
      mode: 'isolated-memory-db-position-fixture',
      target: {
        x: target.x,
        y: target.y,
        expectedGround: target.expectedGround,
      },
      snapshotQuantizationTolerance: 0.01,
    },
    scenario: {
      id: RF_W035_BROWSER_SCENARIO_ID,
      movement,
      camera: { yaw: 0, pitch: 0.7, distance: 12 },
      terrainDraw: {
        drawn: 1,
        desired: 1,
        fallbackDrawn: 0,
      },
      trace: {
        frameCount: 2,
        snapshots: 1,
        lastFrame,
      },
      observedGround: target.expectedGround,
      expectedGround: target.expectedGround,
      groundError: 0,
      support: {
        source: BASE_ONLY_SUPPORT_STATE_SOURCE,
        returnCode: 2,
        usedCode2: true,
        ground: target.expectedGround,
        appliedAuxiliaryOrCollision: false,
        stateAppliedToMovement: false,
      },
      screenshot,
      diagnostics: {
        consoleErrors: [],
        pageErrors: [],
        requestFailures: [],
        failedResponses: [],
      },
      serverErrors: [],
      checks,
    },
    checks: {
      scenarioPassed: true,
      diagnosticsClean: true,
      serverErrorsZero: true,
      allChecksPassed: true,
    },
    completed: true,
  };
}

function artifacts() {
  if (!cachedArtifacts) {
    const screenshotBuffer = syntheticScreenshot();
    cachedArtifacts = buildRfW035Artifacts({
      supportMatrix: matrix(),
      sweepEvidence: sweep(),
      browserWitness: syntheticBrowserWitness(screenshotBuffer),
      screenshotBuffer,
    });
  }
  return cachedArtifacts;
}

function writeArtifactDirectory(t, name, mutate = null) {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), `gayax-rf-w035-${name}-`),
  );
  t.after(() => fs.rmSync(directory, {
    recursive: true,
    force: true,
  }));
  for (const artifactName of RF_W035_VERIFIER_ARTIFACT_NAMES) {
    fs.writeFileSync(
      path.join(directory, artifactName),
      artifacts().buffers[artifactName],
    );
  }
  mutate?.(directory);
  return directory;
}

function readJson(directory, name) {
  return JSON.parse(
    fs.readFileSync(path.join(directory, name), 'utf8'),
  );
}

function writeJson(directory, name, value) {
  fs.writeFileSync(
    path.join(directory, name),
    `${JSON.stringify(value, null, 2)}\n`,
  );
}

function mismatchCodes(directory) {
  return new Set(
    verifyRfW035ArtifactDirectory(directory).map((entry) => entry.code),
  );
}

test('RF-W035 17 Zone 支撑矩阵锁定真实地形、缺失区与隔离能力', () => {
  const result = matrix();
  assert.equal(result.schema, RF_W035_MATRIX_SCHEMA);
  assert.equal(result.generatedAt, RF_W035_GENERATED_AT);
  assert.equal(result.workItem, RF_W035_WORK_ITEM);
  assert.equal(result.issue, RF_W035_ISSUE);
  assert.equal(result.status, RF_W035_STATUS);
  assert.deepEqual(result.preMappedRelease, { ...RF_W035_PRE_MAPPING });
  assert.deepEqual(
    result.zones.map((zone) => zone.zoneId),
    [...RF_W035_ZONE_IDS],
  );
  assert.deepEqual(
    result.zones
      .filter((zone) => zone.terrainAvailable)
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W035_PRESENT_ZONE_IDS].sort(),
  );
  assert.deepEqual(
    result.zones
      .filter((zone) => !zone.terrainAvailable)
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W035_MISSING_ZONE_IDS].sort(),
  );
  assert.deepEqual(
    result.zones
      .filter((zone) => zone.category === 'outdoor')
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W035_OUTDOOR_ZONE_IDS].sort(),
  );
  assert.deepEqual(
    result.zones
      .filter((zone) => zone.category === 'interior')
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W035_INTERIOR_ZONE_IDS].sort(),
  );
  assert.equal(result.summary.zones, 17);
  assert.equal(result.summary.presentTerrainZones, 13);
  assert.equal(result.summary.missingTerrainZones, 4);
  assert.equal(result.summary.code2Witnesses, 13);
  assert.equal(result.original.clientBinary.bytes, 4337664);
  assert.equal(
    result.original.clientBinary.sha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );
  assert.equal(result.original.functionFingerprints.length, 6);
  assert.equal(result.checks.allPassed, true);
  assert.equal(result.capabilities.appliedToMovement, false);
  assert.equal(result.capabilities.authoritativeBlockingApplied, false);
  assert.equal(result.capabilities.clientUsesSupportContract, false);

  for (const zone of result.zones.filter((entry) => entry.terrainAvailable)) {
    assert.equal(zone.resolved.returnCode, 2);
    assert.equal(zone.resolved.branch, 'terrain-base-height');
    assert.equal(
      zone.resolved.heightSource,
      'server-zoned-height-bilinear-v1',
    );
    assert.equal(zone.resolved.appliedToMovement, false);
    assert.equal(zone.resolved.preliminaryCalled, false);
    assert.equal(zone.resolved.sentinelRestored, true);
    assert.equal(zone.resolved.propagateRestored, true);
    assert.equal(zone.checks.allPassed, true);
    assert.ok(
      Math.abs(
        zone.resolved.baseHeightWorld - zone.witness.expectedGroundWorld,
      ) <= 1e-9,
    );
  }
  for (const zone of result.zones.filter((entry) => !entry.terrainAvailable)) {
    assert.equal(zone.resolved.reason, 'terrain-unavailable');
    assert.equal(zone.resolved.returnCode, null);
    assert.equal(zone.resolved.supportHeight, null);
    assert.equal(zone.terrain.fabricated, false);
    assert.equal(zone.checks.allPassed, true);
  }
});

test('RF-W035 纯契约夹具锁定 10 支撑、14 扫掠与 base-only code 2 门禁', () => {
  const evidence = sweep();
  assert.equal(evidence.schema, RF_W035_SWEEP_SCHEMA);
  assert.equal(evidence.generatedAt, RF_W035_GENERATED_AT);
  assert.equal(evidence.workItem, RF_W035_WORK_ITEM);
  assert.equal(evidence.issue, RF_W035_ISSUE);
  assert.deepEqual(
    evidence.supportFixtures.map((entry) => entry.id),
    EXPECTED_SUPPORT_IDS,
  );
  assert.deepEqual(
    evidence.sweepFixtures.map((entry) => entry.id),
    EXPECTED_SWEEP_IDS,
  );
  assert.equal(evidence.summary.supportFixtures, 10);
  assert.equal(evidence.summary.supportFixturesPassed, 10);
  assert.equal(evidence.summary.sweepFixtures, 14);
  assert.equal(evidence.summary.sweepFixturesPassed, 14);
  assert.deepEqual(
    evidence.summary.returnCodesCovered,
    [0, 1, 2, 3, 4, 5],
  );
  assert.equal(evidence.summary.jumpIntegrationPassed, true);
  assert.equal(evidence.summary.supportAppliedToMovement, false);
  assert.equal(evidence.summary.sweepAppliedToMovement, false);
  assert.equal(evidence.summary.authoritativeBlockingApplied, false);
  assert.equal(evidence.checks.allPassed, true);
  assert.ok(evidence.supportFixtures.every((entry) => entry.passed));
  assert.ok(evidence.sweepFixtures.every((entry) => entry.passed));
  assert.deepEqual(evidence.jumpIntegration.actual, {
    source: 'original-client-FUN_004a41f0-base-only-code2',
    defaultRadiusClient: 180,
    ground: RF_W035_SLOPE_WITNESS.expectedGround,
    baseGround: RF_W035_SLOPE_WITNESS.expectedGround,
    returnCode: 2,
    usedCode2: true,
    appliedAuxiliaryOrCollision: false,
    legacyKeys: ['ground', 'landed'],
    legacyGround: RF_W035_SLOPE_WITNESS.expectedGround,
    legacyLanded: false,
    integratedGround: RF_W035_SLOPE_WITNESS.expectedGround,
    integratedLanded: true,
    integratedReturnCode: 2,
    integratedUsedCode2: true,
    integratedAppliedAuxiliaryOrCollision: false,
  });
  const noCandidate = evidence.supportFixtures.find(
    (entry) => entry.id === 'support-code-0-no-candidate',
  );
  assert.equal(noCandidate.actual.primaryCalled, true);
  assert.equal(noCandidate.actual.secondaryCalled, true);
  const offset = evidence.sweepFixtures.find(
    (entry) => entry.id === 'sweep-probe-offset-float32-order',
  );
  assert.equal(offset.passed, true);
});

test('RF-W035 产物固定 7 文件 exact-set、自排除 manifest 与 Markdown 摘要', () => {
  const built = artifacts();
  assert.deepEqual(buildRfW035ArtifactNames(), EXPECTED_ARTIFACTS);
  assert.deepEqual(RF_W035_VERIFIER_ARTIFACT_NAMES, EXPECTED_ARTIFACTS);
  assert.deepEqual(
    Object.keys(built.buffers).sort(),
    [...EXPECTED_ARTIFACTS].sort(),
  );
  assert.equal(built.manifest.schema, RF_W035_MANIFEST_SCHEMA);
  assert.deepEqual(built.manifest.exactFileSet, EXPECTED_ARTIFACTS);
  assert.equal(built.manifest.expectedArtifactCount, 7);
  assert.equal(built.manifest.files.length, 6);
  assert.deepEqual(
    built.manifest.files.map((record) => record.path),
    EXPECTED_ARTIFACTS.filter((name) => name !== 'manifest.json'),
  );
  assert.equal(
    built.manifest.files.some((record) => record.path === 'manifest.json'),
    false,
  );
  for (const record of built.manifest.files) {
    const buffer = built.buffers[record.path];
    assert.equal(record.bytes, buffer.length);
    assert.equal(record.sha256, sha256(buffer));
    if (record.path.endsWith('.png')) {
      assert.equal(record.lines, null);
    } else {
      assert.equal(
        record.lines,
        lineCount(buffer.toString('utf8')),
      );
    }
  }
  assert.equal(built.report.schema, RF_W035_SCHEMA);
  assert.equal(built.report.summary.zones, 17);
  assert.equal(built.report.summary.presentTerrainZones, 13);
  assert.equal(built.report.summary.missingTerrainZones, 4);
  assert.equal(built.report.summary.supportFixtures, 10);
  assert.equal(built.report.summary.supportFixturesPassed, 10);
  assert.equal(built.report.summary.sweepFixtures, 14);
  assert.equal(built.report.summary.sweepFixturesPassed, 14);
  assert.equal(built.report.summary.browserWitnesses, 1);
  assert.equal(built.report.summary.screenshots, 1);
  assert.equal(built.report.summary.allChecksPassed, true);
  assert.equal(built.report.summary.diagnosticsClean, true);
  assert.equal(built.report.summary.appliedToMovement, false);
  assert.equal(
    built.report.summary.authoritativeBlockingApplied,
    false,
  );
  assert.match(
    built.reportMarkdown,
    /RF-W035 支撑状态机与三探针水平扫掠第二切片/,
  );
  assert.match(
    built.reportMarkdown,
    /支撑纯契约 \*\*10\/10\*\*、三探针扫掠纯契约 \*\*14\/14\*\*/,
  );
  assert.match(
    built.reportMarkdown,
    /Exact-set 共 \*\*7\*\* 个普通文件；下表列 \*\*5\*\* 个内容哈希/,
  );
  assert.match(
    built.reportMarkdown,
    new RegExp(built.report.browser.screenshot.sha256),
  );
  assert.doesNotMatch(built.reportMarkdown, /\| `report\.md` \|/);
  assert.doesNotMatch(built.reportMarkdown, /\| `manifest\.json` \|/);
  assert.match(built.reportMarkdown, /\| `report\.json` \|/);
  assert.match(built.reportMarkdown, /\| `zone299-slope-witness\.png` \|/);
});

test('RF-W035 独立 verifier 只读回读 7 文件并返回零差异', (t) => {
  const directory = writeArtifactDirectory(t, 'clean');
  assert.deepEqual(
    fs.readdirSync(directory).sort(),
    [...EXPECTED_ARTIFACTS].sort(),
  );
  assert.deepEqual(verifyRfW035ArtifactDirectory(directory), []);
  const cli = runRfW035VerifierCli(['--verify'], directory);
  assert.equal(cli.exitCode, 0);
  assert.equal(cli.stderr, '');
  assert.match(cli.stdout, /readback-match/);
  assert.match(cli.stdout, /exactFiles=7/);
  assert.match(cli.stdout, /mismatches=0/);
  assert.match(cli.stdout, /supportFixtures=10\/10/);
  assert.match(cli.stdout, /sweepFixtures=14\/14/);
});

test('RF-W035 独立 verifier 拒绝文件集、语义、截图与源证据篡改', (t) => {
  const cases = [
    {
      name: 'extra-file',
      mutate(directory) {
        fs.writeFileSync(path.join(directory, 'extra.txt'), 'unexpected');
      },
      codes: ['exact-file-set-mismatch'],
    },
    {
      name: 'missing-file',
      mutate(directory) {
        fs.unlinkSync(path.join(directory, 'report.md'));
      },
      codes: ['exact-file-set-mismatch', 'file-missing'],
    },
    {
      name: 'extra-directory',
      mutate(directory) {
        fs.mkdirSync(path.join(directory, 'nested'));
      },
      codes: ['exact-file-set-mismatch', 'non-regular-entry'],
    },
    {
      name: 'non-regular-expected-file',
      mutate(directory) {
        fs.unlinkSync(path.join(directory, 'report.md'));
        fs.mkdirSync(path.join(directory, 'report.md'));
      },
      codes: ['non-regular-entry', 'file-non-regular'],
    },
    {
      name: 'bytes-lines-hash-change',
      mutate(directory) {
        fs.appendFileSync(
          path.join(directory, 'sweep-evidence.json'),
          '\n',
        );
      },
      codes: [
        'json-canonical-mismatch',
        'file-bytes-mismatch',
        'file-lines-mismatch',
        'file-sha256-mismatch',
      ],
    },
    {
      name: 'report-semantic-change',
      mutate(directory) {
        const reportPath = path.join(directory, 'report.json');
        const text = fs.readFileSync(reportPath, 'utf8');
        const tampered = text.replace(
          '"browserWitnesses": 1',
          '"browserWitnesses": 2',
        );
        assert.notEqual(tampered, text);
        fs.writeFileSync(reportPath, tampered);
      },
      codes: [
        'file-sha256-mismatch',
        'report-semantic-mismatch',
      ],
    },
    {
      name: 'manifest-change',
      mutate(directory) {
        const manifest = readJson(directory, 'manifest.json');
        manifest.summary.zones = 16;
        writeJson(directory, 'manifest.json', manifest);
      },
      codes: [
        'manifest-contract-mismatch',
        'manifest-report-mismatch',
      ],
    },
    {
      name: 'markdown-self-hash',
      mutate(directory) {
        fs.appendFileSync(
          path.join(directory, 'report.md'),
          `\n| \`report.md\` | 1 | 1 | \`${'0'.repeat(64)}\` |\n`,
        );
      },
      codes: [
        'file-sha256-mismatch',
        'report-markdown-self-hash-included',
      ],
    },
    {
      name: 'support-recomputation',
      mutate(directory) {
        const supportMatrix = readJson(directory, 'support-matrix.json');
        supportMatrix.zones.find(
          (zone) => zone.zoneId === '121',
        ).resolved.returnCode = 0;
        writeJson(directory, 'support-matrix.json', supportMatrix);
      },
      codes: [
        'support-matrix-zone-contract-mismatch',
        'support-matrix-recomputation-mismatch',
      ],
    },
    {
      name: 'screenshot-dimensions-and-decode',
      mutate(directory) {
        const tiny = encodePng(
          2,
          2,
          (x, y) => [x * 80, y * 90, 110, 255],
        );
        fs.writeFileSync(
          path.join(directory, 'zone299-slope-witness.png'),
          tiny,
        );
      },
      codes: [
        'file-sha256-mismatch',
        'screenshot-dimensions-mismatch',
        'screenshot-metadata-mismatch',
      ],
    },
    {
      name: 'screenshot-solid',
      mutate(directory) {
        const solid = encodePng(
          RF_W035_VIEWPORT.width,
          RF_W035_VIEWPORT.height,
          () => [10, 20, 30, 255],
        );
        fs.writeFileSync(
          path.join(directory, 'zone299-slope-witness.png'),
          solid,
        );
      },
      codes: [
        'file-sha256-mismatch',
        'screenshot-non-solid-mismatch',
        'screenshot-metadata-mismatch',
      ],
    },
    {
      name: 'screenshot-decode-error',
      mutate(directory) {
        const broken = Buffer.from(
          artifacts().buffers['zone299-slope-witness.png'],
        );
        broken[1] = 0;
        fs.writeFileSync(
          path.join(directory, 'zone299-slope-witness.png'),
          broken,
        );
      },
      codes: ['file-sha256-mismatch', 'screenshot-decode-error'],
    },
  ];
  for (const testCase of cases) {
    const directory = writeArtifactDirectory(
      t,
      testCase.name,
      testCase.mutate,
    );
    const codes = mismatchCodes(directory);
    assert.ok(codes.size > 0, testCase.name);
    for (const code of testCase.codes) {
      assert.ok(codes.has(code), `${testCase.name}: ${code}`);
    }
  }
});

test('RF-W035 QA 与独立 verifier CLI 参数契约保持显式', (t) => {
  assert.deepEqual(parseRfW035Args([]), { mode: 'verify' });
  assert.deepEqual(parseRfW035Args(['--write']), { mode: 'write' });
  assert.deepEqual(parseRfW035Args(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW035Args(['--help']), { mode: 'help' });
  assert.deepEqual(parseRfW035Args(['-h']), { mode: 'help' });
  assert.throws(() => parseRfW035Args(['--unknown']), /未知参数/);
  assert.throws(
    () => parseRfW035Args(['--write', '--verify']),
    /一次只能/,
  );

  assert.deepEqual(parseRfW035VerifierArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW035VerifierArgs(['--verify']), {
    mode: 'verify',
  });
  assert.deepEqual(parseRfW035VerifierArgs(['--help']), { mode: 'help' });
  assert.deepEqual(parseRfW035VerifierArgs(['-h']), { mode: 'help' });
  assert.throws(
    () => parseRfW035VerifierArgs(['--unknown']),
    /未知参数/,
  );
  assert.throws(
    () => parseRfW035VerifierArgs(['--verify', '--help']),
    /一次只能/,
  );

  const directory = writeArtifactDirectory(t, 'cli');
  const help = runRfW035VerifierCli(['--help'], directory);
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /--verify/);
  const invalid = runRfW035VerifierCli(['--unknown'], directory);
  assert.equal(invalid.exitCode, 1);
  assert.match(invalid.stderr, /未知参数/);
  fs.appendFileSync(
    path.join(directory, 'browser-witness.json'),
    '\n',
  );
  const failed = runRfW035VerifierCli(['--verify'], directory);
  assert.equal(failed.exitCode, 1);
  assert.match(failed.stderr, /verify-failed/);
  assert.match(failed.stderr, /mismatches=/);
});
