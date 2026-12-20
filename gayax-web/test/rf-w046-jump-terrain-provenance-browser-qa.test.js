import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W046_BROWSER_EXPECTED_FILES,
  RF_W046_BROWSER_PROVENANCE_NUMERIC_TOLERANCE,
  buildRfW046BrowserScenarioDefinitions,
  parseRfW046BrowserArgs,
  verifyRfW046BrowserDirectory,
} from '../scripts/qa-rf-w046-jump-terrain-provenance-browser.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDirectory = path.join(
  webRoot,
  'output',
  'rf-w046-jump-terrain-provenance-browser',
);

test('RF-W046 浏览器取证场景定义固定为 120/410/199 三类来源', () => {
  const scenarios = buildRfW046BrowserScenarioDefinitions();
  assert.equal(scenarios.length, 3);
  assert.deepEqual(
    scenarios.map((entry) => entry.expectedClassification),
    [
      'missing-terrain-failure-fallback-zero',
      'authoritative-terrain-zero',
      'authoritative-terrain-height',
    ],
  );
  assert.deepEqual(
    scenarios.map((entry) => entry.expectedGround),
    [0, 0, 47.4279999999997],
  );
  assert.equal(RF_W046_BROWSER_PROVENANCE_NUMERIC_TOLERANCE, 1e-12);
  assert.deepEqual(parseRfW046BrowserArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW046BrowserArgs(['--write']), { mode: 'write' });
});

test('RF-W046 浏览器工作区 6 文件 exact-set 与只读回读通过', () => {
  assert.equal(fs.existsSync(outputDirectory), true);
  assert.deepEqual(
    fs.readdirSync(outputDirectory).sort(),
    [...RF_W046_BROWSER_EXPECTED_FILES].sort(),
  );
  const mismatches = verifyRfW046BrowserDirectory(outputDirectory);
  assert.deepEqual(mismatches, []);
  const witness = JSON.parse(
    fs.readFileSync(
      path.join(outputDirectory, 'browser-witness.json'),
      'utf8',
    ),
  );
  assert.equal(witness.summary.passed, 3);
  assert.equal(witness.summary.failed, 0);
  assert.equal(witness.summary.parityPassed, 3);
  assert.equal(witness.originalParityClaim, false);
  assert.equal(witness.crossZoneLongRunRuntimeParityObserved, false);
  assert.equal(
    witness.scenarios.every((scenario) => (
      scenario.server.projection.classification
        === scenario.expectedClassification
      && scenario.client.projection.classification
        === scenario.expectedClassification
      && scenario.parity.projectionEqual === true
      && scenario.screenshotMetadata.withinRunChangedPixels === 0
    )),
    true,
  );
});
