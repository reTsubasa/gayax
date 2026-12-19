import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  RF_W044_BROWSER_ASSERTION_NAMES,
  RF_W044_BROWSER_VIEWPORT,
  RF_W044_CHROME_PATH,
  buildRfW044BrowserArtifacts,
  parseRfW044BrowserArgs,
  sha256,
  verifyRfW044BrowserArtifacts,
} from '../scripts/qa-rf-w044-classic-title-animation-browser.mjs';
import {
  RF_W044_RESIDUAL_SPECS,
} from '../public/rf-w044-classic-title-animation.js';

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function syntheticPng(width, height, bytes = 60_000) {
  const buffer = Buffer.alloc(bytes, 0x5a);
  PNG_SIGNATURE.copy(buffer, 0);
  buffer.write('IHDR', 12, 'ascii');
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return buffer;
}

function buildFixture(tempDirectory) {
  const screenshotNames = [
    'w044-zone-299-step4',
    'w044-zone-399-reentry-step4',
    'w044-zone-321-suppressed',
  ];
  const screenshots = screenshotNames.map((name) => {
    const buffer = syntheticPng(
      RF_W044_BROWSER_VIEWPORT.width,
      RF_W044_BROWSER_VIEWPORT.height,
      60_000 + name.length,
    );
    fs.writeFileSync(path.join(tempDirectory, `${name}.png`), buffer);
    return {
      name,
      path: `${name}.png`,
      bytes: buffer.length,
      width: RF_W044_BROWSER_VIEWPORT.width,
      height: RF_W044_BROWSER_VIEWPORT.height,
      sha256: sha256(buffer),
    };
  });
  const assertions = Object.fromEntries(
    RF_W044_BROWSER_ASSERTION_NAMES.map((name) => [name, true]),
  );
  const report = {
    schema: 'gayax-rf-w044-classic-title-animation-browser-v1',
    generatedAt: '2026-12-19T00:00:00.000Z',
    startedAt: '2026-12-19T00:00:00.000Z',
    finishedAt: '2026-12-19T00:00:01.000Z',
    status: 'passed',
    version: '0.4.22',
    workItem: 'RF-W044',
    round: 133,
    command:
      'node gayax-web/scripts/qa-rf-w044-classic-title-animation-browser.mjs --write',
    browser: RF_W044_CHROME_PATH,
    node: process.version,
    originalLocator: [
      'E123/E110 原版 14 步标题动画合同。',
    ],
    requirements: [],
    acceptance: [],
    contract: {},
    steps: {},
    assertions,
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
      unexpectedResponses: [],
      serverErrors: [],
      clean: true,
    },
    serverErrors: [],
    screenshots,
    residuals: RF_W044_RESIDUAL_SPECS.map((entry) => ({
      id: entry.id,
      status: entry.status,
      boundary: entry.boundary,
      remainsOpen: entry.status !== 'closed',
    })),
    boundaries: ['browser fixture boundary'],
    summary: {
      status: 'passed',
      assertionsPassed: RF_W044_BROWSER_ASSERTION_NAMES.length,
      assertionsTotal: RF_W044_BROWSER_ASSERTION_NAMES.length,
      warmupFullRuns: 2,
      fullStepCount: 14,
      visibleSpanMs: 4900,
      screenshotCount: 3,
      screenshotNames,
      diagnosticsClean: true,
      residualIds: RF_W044_RESIDUAL_SPECS.map((entry) => entry.id),
    },
  };
  return { report, screenshots };
}

test('RF-W044 浏览器 QA 参数只接受 write/verify/help', () => {
  assert.deepEqual(parseRfW044BrowserArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW044BrowserArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW044BrowserArgs(['--write']), { mode: 'write' });
  assert.deepEqual(parseRfW044BrowserArgs(['--help']), { mode: 'help' });
  assert.deepEqual(parseRfW044BrowserArgs(['-h']), { mode: 'help' });
  assert.throws(() => parseRfW044BrowserArgs(['--write', '--verify']));
  assert.throws(() => parseRfW044BrowserArgs(['--unknown']));
});

test('RF-W044 浏览器 manifest 自排除、exact-set、截图哈希可回读且篡改会失败', () => {
  const tempDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-w044-browser-'),
  );
  assert.ok(
    path.resolve(tempDirectory).startsWith(path.resolve(os.tmpdir())),
  );
  try {
    const { report, screenshots } = buildFixture(tempDirectory);
    const artifacts = buildRfW044BrowserArtifacts(
      report,
      screenshots,
      tempDirectory,
    );
    assert.equal(artifacts.manifest.selfExcluded, 'manifest.json');
    assert.equal(
      artifacts.manifest.files.some((entry) => entry.path === 'manifest.json'),
      false,
    );
    assert.equal(
      artifacts.manifest.exactFileSet.includes('manifest.json'),
      true,
    );
    assert.equal(artifacts.manifest.files.length, 5);
    assert.equal(artifacts.manifest.sourceInputs.length, 10);
    assert.equal(
      artifacts.manifestJson.includes(
        sha256(Buffer.from(artifacts.manifestJson, 'utf8')),
      ),
      false,
    );
    fs.writeFileSync(
      path.join(tempDirectory, 'report.json'),
      artifacts.reportJson,
    );
    fs.writeFileSync(
      path.join(tempDirectory, 'report.md'),
      artifacts.reportMarkdown,
    );
    fs.writeFileSync(
      path.join(tempDirectory, 'manifest.json'),
      artifacts.manifestJson,
    );
    const verified = verifyRfW044BrowserArtifacts(tempDirectory);
    assert.equal(
      verified.status,
      'verified',
      JSON.stringify(verified.mismatches),
    );

    const screenshotPath = path.join(
      tempDirectory,
      screenshots[0].path,
    );
    const original = fs.readFileSync(screenshotPath);
    fs.writeFileSync(screenshotPath, Buffer.concat([original, Buffer.from([0])]));
    const tampered = verifyRfW044BrowserArtifacts(tempDirectory);
    assert.equal(tampered.status, 'failed');
    assert.ok(
      tampered.mismatches.some((entry) => entry.code === 'file-bytes-mismatch'),
    );
    assert.ok(
      tampered.mismatches.some((entry) => entry.code === 'file-sha256-mismatch'),
    );
  } finally {
    if (fs.existsSync(tempDirectory)) {
      for (const entry of fs.readdirSync(tempDirectory)) {
        fs.unlinkSync(path.join(tempDirectory, entry));
      }
      fs.rmdirSync(tempDirectory);
    }
  }
});
