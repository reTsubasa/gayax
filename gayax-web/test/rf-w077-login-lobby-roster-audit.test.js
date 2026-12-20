import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  BROWSER_ASSERTION_KEYS,
  E189_EXPECTED_FILES,
  EXPECTED_STARTER_VILLAGES,
  RF_W077_OUTPUT_LOGICAL_ROOT,
  RF_W077_SCREENSHOTS,
  RfW077Error,
  buildRfW077AuditMatrix,
  defaultE189Directory,
  defaultRfW077OutputDirectory,
  lineCount,
  sha256,
  stableJson,
  validateBrowserWitness,
  verifyE189Freeze,
  verifyRfW077Artifacts,
  verifyRfW077SourcePins,
} from '../src/rf-w077-login-lobby-roster-audit.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const webRoot = path.resolve(testDirectory, '..');
const verifierPath = path.join(
  webRoot,
  'scripts',
  'verify-rf-w077-login-lobby-roster-audit.mjs',
);
const e189Directory = defaultE189Directory(repoRoot);
const outputDirectory = defaultRfW077OutputDirectory(repoRoot);
const obsidianReportPath = path.join(
  repoRoot,
  'Gayax逆向知识库',
  '06-分析轮次',
  '2026-12-20-179-RF-W077-E189登录大厅名册入世差距审计与真实浏览器见证.md',
);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function copyDirectory(source, target) {
  fs.cpSync(source, target, {
    recursive: true,
    errorOnExist: true,
  });
}

function runCli(args) {
  return spawnSync(process.execPath, [verifierPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    windowsHide: true,
  });
}

let temporaryRoot;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w077-test-'),
  );
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemp = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemp
    || !path.basename(resolvedRoot).startsWith('gayax-rf-w077-test-')
  ) {
    throw new Error(`refusing to remove unexpected path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('RF-W077 froze the exact E189 bundle, 15 source pins and three starter villages', () => {
  const freeze = verifyE189Freeze({
    rootDirectory: repoRoot,
    e189Directory,
  });
  assert.equal(freeze.manifestSha256, E189_EXPECTED_FILES['manifest.json'].sha256);
  assert.equal(Object.keys(freeze.files).length, 6);
  for (const [name, expected] of Object.entries(E189_EXPECTED_FILES)) {
    assert.deepEqual(freeze.files[name], expected, name);
  }

  const pins = freeze.documents['input-pins.json'].currentSourcePins;
  const sourcePins = verifyRfW077SourcePins(pins, repoRoot);
  assert.equal(sourcePins.length, 15);
  assert.ok(sourcePins.every((row) => row.matched === true));
  assert.equal(
    sourcePins.reduce((total, row) => total + row.bytes, 0),
    1458843,
  );

  const appearance = freeze.documents[
    'character-roster-appearance-contract.json'
  ];
  assert.deepEqual(
    appearance.starterVillages.map((row) => ({
      id: row.id,
      createLocationId: row.createLocationId,
      legacyZoneId: row.legacyZoneId,
      zoneId: row.zoneId,
      portalId: row.portalId,
      realmId: row.realmId,
      realmKey: row.realmKey,
      nationId: row.nationId,
      villageName: row.villageName,
      countryName: row.countryName,
      spawn: { x: row.spawn.x, y: row.spawn.y },
    })),
    EXPECTED_STARTER_VILLAGES.map((row) => ({ ...row, spawn: { ...row.spawn } })),
  );
});

test('RF-W077 matrix closes 35 rows with zero mismatch and eight open requirements', () => {
  const witness = readJson(path.join(outputDirectory, 'browser-witness.json'));
  const actual = readJson(path.join(outputDirectory, 'audit-matrix.json'));
  const rebuilt = buildRfW077AuditMatrix({
    rootDirectory: repoRoot,
    e189Directory,
    witness,
  });
  assert.equal(stableJson(actual), stableJson(rebuilt));
  assert.deepEqual(rebuilt.counts, {
    all: {
      total: 35,
      MATCH: 22,
      MISMATCH: 0,
      UNPROVEN: 13,
    },
    byGroup: {
      implementationRequirement: {
        total: 8,
        MATCH: 0,
        MISMATCH: 0,
        UNPROVEN: 8,
      },
      staticBoundary: {
        total: 15,
        MATCH: 10,
        MISMATCH: 0,
        UNPROVEN: 5,
      },
      currentWebRuntime: {
        total: 12,
        MATCH: 12,
        MISMATCH: 0,
        UNPROVEN: 0,
      },
    },
  });
  assert.deepEqual(
    rebuilt.rows
      .filter((row) => row.group === 'implementationRequirement')
      .map((row) => row.id),
    [
      'E189-I01',
      'E189-I02',
      'E189-I03',
      'E189-I04',
      'E189-I05',
      'E189-I06',
      'E189-I07',
      'E189-I08',
    ],
  );
  assert.ok(
    rebuilt.rows
      .filter((row) => row.group === 'implementationRequirement')
      .every((row) => row.status === 'UNPROVEN'),
  );
  assert.equal(rebuilt.residuals.length, 8);
  assert.ok(rebuilt.residuals.every((row) => (
    row.status === 'open'
    && row.runtimeClosed === false
    && row.acceptanceStatus === 'not-accepted'
  )));
  assert.deepEqual(rebuilt.conclusion, {
    productChangesRequired: false,
    productChangesApplied: [],
    mismatchCount: 0,
    openRequirementCount: 8,
    originalRuntimeClosedCount: 0,
    browserCurrentWebAssertionsPassed: 12,
    browserCurrentWebAssertionsTotal: 12,
  });
  assert.equal(rebuilt.originalClientExecuted, false);
  assert.equal(rebuilt.originalRuntimeClaim, false);
  assert.equal(rebuilt.productCodeModified, false);
});

test('RF-W077 real Chromium witness proves the current Web entry, 3D stage and deletion loop', () => {
  const witness = readJson(path.join(outputDirectory, 'browser-witness.json'));
  const sourcePins = verifyRfW077SourcePins(
    verifyE189Freeze({
      rootDirectory: repoRoot,
      e189Directory,
    }).documents['input-pins.json'].currentSourcePins,
    repoRoot,
  );
  const validation = validateBrowserWitness(witness, {
    sourcePins,
    e189ManifestSha256: E189_EXPECTED_FILES['manifest.json'].sha256,
  });
  assert.deepEqual(validation, {
    assertionCount: 12,
    screenshotCount: 5,
    previewModelId: 'p0008',
    previewWorldId: '299',
    lobbyModelId: 'p0008',
    lobbyWorldId: '299',
  });
  assert.deepEqual(Object.keys(witness.assertions), [...BROWSER_ASSERTION_KEYS].sort());
  assert.ok(Object.values(witness.assertions).every(Boolean));
  assert.equal(witness.status, 'passed');
  assert.equal(witness.diagnostics.clean, true);
  assert.deepEqual(witness.diagnostics.consoleErrors, []);
  assert.deepEqual(witness.diagnostics.pageErrors, []);
  assert.deepEqual(witness.diagnostics.requestFailures, []);
  assert.deepEqual(witness.diagnostics.unexpectedResponses, []);
  assert.deepEqual(witness.serverErrors, []);

  assert.equal(witness.steps.createCharacter.originVillageId, 'esfargo-维奥瓦');
  assert.equal(witness.steps.createCharacter.worldId, '299');
  assert.deepEqual(witness.steps.createCharacter.spawn, {
    x: 18611.5,
    y: 8133.400390625,
  });
  assert.equal(
    Object.hasOwn(witness.steps.createCharacter.requestBody, 'worldId'),
    false,
  );
  assert.equal(
    Object.hasOwn(witness.steps.createCharacter.requestBody, 'spawn'),
    false,
  );
  assert.deepEqual(witness.steps.equipment, {
    items: ['旅行者手杖'],
    targetBones: ['Dummy_weapon_r'],
  });
  assert.equal(witness.steps.previewStage.fallback, 0);
  assert.equal(witness.steps.lobbyStage.fallback, 0);
  assert.ok(witness.steps.lobbyStage.real > 0);
  assert.ok(witness.steps.lobbyStage.attachmentMeshes > 0);
  assert.match(witness.steps.lobbyStage.weaponAttachmentStates, /ready:\d+/);
  assert.deepEqual(witness.steps.rosterSwitch.worlds, [
    '199',
    '299',
    '199',
    '299',
  ]);
  assert.equal(witness.steps.deletion.cancelKeptCard, true);
  assert.equal(witness.steps.deletion.confirmRemovedCard, true);
  assert.equal(witness.steps.deletion.persistedAfterRelogin, true);
  assert.deepEqual(witness.steps.onlineDeletion, {
    status: 409,
    code: 'CHARACTER_ONLINE',
    characterStillPresent: true,
  });
  assert.equal(witness.steps.worldEntry.ticketRequests, 1);
  assert.equal(witness.steps.worldEntry.worldName, '辽野之国');
  assert.equal(witness.steps.worldEntry.coords, '18612, 8133');
  assert.equal(witness.steps.worldEntry.terrainCollisionUsable, true);
  assert.equal(witness.steps.offlineDeletion.rosterEmptyAfterRelogin, true);

  assert.deepEqual(
    witness.screenshots.map((row) => row.path),
    [...RF_W077_SCREENSHOTS],
  );
  for (const record of witness.screenshots) {
    assert.equal(record.width, 1440);
    assert.equal(record.height, 900);
    assert.ok(record.bytes >= 50_000);
    const buffer = fs.readFileSync(
      path.join(outputDirectory, ...record.path.split('/')),
    );
    assert.equal(buffer.length, record.bytes);
    assert.equal(sha256(buffer), record.sha256);
    assert.equal(buffer.readUInt32BE(16), 1440);
    assert.equal(buffer.readUInt32BE(20), 900);
  }
});

test('RF-W077 readback closes exact-set, canonical JSON, screenshots and manifest hashes', () => {
  assert.equal(
    path.relative(repoRoot, outputDirectory).replaceAll('\\', '/'),
    RF_W077_OUTPUT_LOGICAL_ROOT,
  );
  const result = verifyRfW077Artifacts({
    rootDirectory: repoRoot,
    e189Directory,
    outputDirectory,
  });
  assert.deepEqual(result.mismatches, []);
  assert.deepEqual(result.summary, {
    status: 'passed',
    matrix: {
      MATCH: 22,
      MISMATCH: 0,
      UNPROVEN: 13,
      total: 35,
    },
    requirements: {
      MATCH: 0,
      MISMATCH: 0,
      UNPROVEN: 8,
      total: 8,
    },
    assertions: {
      passed: 12,
      total: 12,
    },
    screenshots: {
      verified: 5,
      expected: 5,
    },
    residualsOpen: 8,
    manifestSha256: sha256(fs.readFileSync(
      path.join(outputDirectory, 'manifest.json'),
    )),
    productCodeModified: false,
  });

  const manifest = readJson(path.join(outputDirectory, 'manifest.json'));
  assert.equal(manifest.fileCount, 9);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.files['manifest.json'], undefined);
  assert.deepEqual(
    manifest.expectedFiles,
    [
      'audit-matrix.json',
      'browser-witness.json',
      'manifest.json',
      'report.md',
      ...RF_W077_SCREENSHOTS,
    ].sort(),
  );
  for (const [name, record] of Object.entries(manifest.files)) {
    const buffer = fs.readFileSync(path.join(outputDirectory, ...name.split('/')));
    assert.equal(buffer.length, record.bytes, name);
    assert.equal(sha256(buffer), record.sha256, name);
    if (!name.endsWith('.png')) {
      assert.equal(lineCount(buffer.toString('utf8')), record.lines, name);
    } else {
      assert.equal(record.lines, null, name);
    }
  }
  assert.equal(
    fs.readFileSync(path.join(outputDirectory, 'audit-matrix.json'), 'utf8'),
    stableJson(result.matrix),
  );
  assert.equal(
    fs.readFileSync(path.join(outputDirectory, 'browser-witness.json'), 'utf8'),
    stableJson(result.witness),
  );
});

test('RF-W077 E189 freeze and source pins fail closed on drift', () => {
  const frozenCopy = path.join(temporaryRoot, 'e189-tampered');
  copyDirectory(e189Directory, frozenCopy);
  fs.appendFileSync(
    path.join(frozenCopy, 'implementation-contract.json'),
    '\n',
  );
  assert.throws(
    () => verifyE189Freeze({
      rootDirectory: repoRoot,
      e189Directory: frozenCopy,
    }),
    (error) => (
      error instanceof RfW077Error
      && error.code === 'e189-output-identity-mismatch'
    ),
  );

  const extraCopy = path.join(temporaryRoot, 'e189-extra');
  copyDirectory(e189Directory, extraCopy);
  fs.writeFileSync(path.join(extraCopy, 'extra.json'), '{}\n');
  assert.throws(
    () => verifyE189Freeze({
      rootDirectory: repoRoot,
      e189Directory: extraCopy,
    }),
    (error) => (
      error instanceof RfW077Error
      && error.code === 'e189-output-exact-set-mismatch'
    ),
  );

  const pinRoot = path.join(temporaryRoot, 'source-pins');
  fs.mkdirSync(path.join(pinRoot, 'src'), { recursive: true });
  const pins = Array.from({ length: 15 }, (_, index) => {
    const relative = `src/file-${String(index).padStart(2, '0')}.js`;
    const text = `export const value = ${index};\n`;
    const buffer = Buffer.from(text, 'utf8');
    fs.writeFileSync(path.join(pinRoot, ...relative.split('/')), buffer);
    return {
      id: `pin-${index}`,
      path: relative,
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    };
  });
  assert.equal(verifyRfW077SourcePins(pins, pinRoot).length, 15);
  fs.appendFileSync(
    path.join(pinRoot, ...pins[7].path.split('/')),
    '// drift\n',
  );
  assert.throws(
    () => verifyRfW077SourcePins(pins, pinRoot),
    (error) => (
      error instanceof RfW077Error
      && error.code === 'source-pin-mismatch'
      && error.message.includes('pin-7')
    ),
  );
});

test('RF-W077 browser witness fails closed on assertions, diagnostics, baseline and source drift', () => {
  const baseline = readJson(
    path.join(outputDirectory, 'browser-witness.json'),
  );
  const options = {
    sourcePins: baseline.sourceSnapshot,
    e189ManifestSha256: baseline.e189.manifestSha256,
  };
  const cases = [
    {
      expectedCode: 'browser-assertions-mismatch',
      mutate(witness) {
        witness.assertions.accountRegistrationOpensEmptyLobbyWithoutWorldDirectory
          = false;
      },
    },
    {
      expectedCode: 'browser-diagnostics-not-clean',
      mutate(witness) {
        witness.diagnostics.clean = false;
      },
    },
    {
      expectedCode: 'browser-e189-binding-mismatch',
      mutate(witness) {
        witness.e189.manifestSha256 = '0'.repeat(64);
      },
    },
    {
      expectedCode: 'browser-source-snapshot-mismatch',
      mutate(witness) {
        witness.sourceSnapshot[0].sha256 = '1'.repeat(64);
      },
    },
    {
      expectedCode: 'browser-step-bindings-mismatch',
      mutate(witness) {
        delete witness.steps.previewStage.modelId;
      },
    },
  ];
  for (const scenario of cases) {
    const witness = structuredClone(baseline);
    scenario.mutate(witness);
    assert.throws(
      () => validateBrowserWitness(witness, options),
      (error) => (
        error instanceof RfW077Error
        && error.code === scenario.expectedCode
      ),
      scenario.expectedCode,
    );
  }
});

test('RF-W077 readback rejects screenshot, extra-file and report tampering', () => {
  const screenshotCopy = path.join(temporaryRoot, 'artifact-screenshot');
  copyDirectory(outputDirectory, screenshotCopy);
  const screenshotPath = path.join(
    screenshotCopy,
    ...RF_W077_SCREENSHOTS[0].split('/'),
  );
  const bytes = fs.readFileSync(screenshotPath);
  bytes[bytes.length - 1] ^= 0x01;
  fs.writeFileSync(screenshotPath, bytes);
  const screenshotResult = verifyRfW077Artifacts({
    rootDirectory: repoRoot,
    e189Directory,
    outputDirectory: screenshotCopy,
  });
  assert.ok(
    screenshotResult.mismatches.some(
      (row) => row.code === 'artifact-identity-mismatch',
    ),
  );
  assert.ok(
    screenshotResult.mismatches.some(
      (row) => row.code === 'witness-screenshot-identity-mismatch',
    ),
  );

  const extraCopy = path.join(temporaryRoot, 'artifact-extra');
  copyDirectory(outputDirectory, extraCopy);
  fs.writeFileSync(path.join(extraCopy, 'unexpected.txt'), 'extra\n');
  const extraResult = verifyRfW077Artifacts({
    rootDirectory: repoRoot,
    e189Directory,
    outputDirectory: extraCopy,
  });
  assert.ok(
    extraResult.mismatches.some(
      (row) => row.code === 'exact-file-set-mismatch',
    ),
  );

  const reportCopy = path.join(temporaryRoot, 'artifact-report');
  copyDirectory(outputDirectory, reportCopy);
  fs.appendFileSync(path.join(reportCopy, 'report.md'), '\n篡改\n');
  const reportResult = verifyRfW077Artifacts({
    rootDirectory: repoRoot,
    e189Directory,
    outputDirectory: reportCopy,
  });
  assert.ok(
    reportResult.mismatches.some(
      (row) => row.code === 'report-not-deterministic',
    ),
  );
});

test('RF-W077 verifier CLI keeps strict modes and prints a deterministic JSON summary', () => {
  const jsonRun = runCli(['--json']);
  assert.equal(jsonRun.status, 0, jsonRun.stderr);
  const output = JSON.parse(jsonRun.stdout);
  assert.equal(output.status, 'passed');
  assert.deepEqual(output.mismatches, []);
  assert.equal(output.summary.matrix.total, 35);
  assert.equal(output.summary.matrix.MATCH, 22);
  assert.equal(output.summary.matrix.MISMATCH, 0);
  assert.equal(output.summary.matrix.UNPROVEN, 13);
  assert.equal(output.summary.requirements.UNPROVEN, 8);
  assert.equal(output.summary.assertions.passed, 12);
  assert.equal(output.summary.residualsOpen, 8);
  assert.equal(output.summary.productCodeModified, false);

  const helpRun = runCli(['--help']);
  assert.equal(helpRun.status, 0);
  assert.match(helpRun.stdout, /deterministic artifact readback/u);

  const unknownRun = runCli(['--unknown']);
  assert.equal(unknownRun.status, 2);
  assert.match(unknownRun.stderr, /unknown argument: --unknown/u);

  const duplicateRun = runCli(['--json', '--json']);
  assert.equal(duplicateRun.status, 2);
  assert.match(duplicateRun.stderr, /duplicate argument: --json/u);
});

test('RF-W077 Obsidian report and artifact bundle stay aligned', () => {
  assert.equal(fs.existsSync(obsidianReportPath), true);
  const report = fs.readFileSync(obsidianReportPath, 'utf8');
  assert.match(report, /^---\r?\n/u);
  assert.match(report, /work_item:\s*RF-W077/u);
  assert.match(report, /issue:\s*205/u);
  assert.match(report, /source_evidence:\s*E189/u);
  assert.match(report, /product_changes:\s*0/u);
  assert.match(report, /status:\s*audited-no-product-change/u);
  assert.match(report, /MATCH=22/u);
  assert.match(report, /MISMATCH=0/u);
  assert.match(report, /UNPROVEN=13/u);
  assert.match(report, /12\/12/u);
  assert.match(report, /E189-R08/u);
  assert.match(report, /E189-I08/u);
  for (const village of EXPECTED_STARTER_VILLAGES) {
    assert.ok(report.includes(village.id), village.id);
    assert.ok(report.includes(village.zoneId), village.zoneId);
  }
  const manifestText = fs.readFileSync(
    path.join(outputDirectory, 'manifest.json'),
    'utf8',
  );
  assert.ok(report.includes(sha256(manifestText)));
  for (const name of [
    'audit-matrix.json',
    'browser-witness.json',
    'manifest.json',
    'report.md',
    ...RF_W077_SCREENSHOTS,
  ]) {
    assert.ok(report.includes(name), name);
  }
  assert.doesNotMatch(report, /[A-Za-z]:\\Users\\|AppData|\/tmp\//iu);
});
