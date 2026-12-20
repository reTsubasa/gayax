import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W075_ACCOUNT,
  RF_W075_SCHEMA,
  buildInventoryExpectation,
  parseRfW075CliArgs,
} from '../scripts/rf-w075-inventory-full-matrix-browser.mjs';
import {
  parseVerifyRfW075Args,
  runRfW075Verify,
} from '../scripts/verify-rf-w075-inventory-full-matrix.mjs';
import {
  RF_W075_CONTRACT,
  verifyRfW075Witness,
} from '../src/rf-w075-inventory-full-matrix-contract.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const witnessPath = path.join(
  webRoot,
  'output',
  'forward-rf-w075-inventory-full-matrix-browser',
  'round-178',
  'browser-witness.json',
);
const screenshotDirectory = path.join(path.dirname(witnessPath), 'screenshots');
const witness = JSON.parse(fs.readFileSync(witnessPath, 'utf8'));

test('RF-W075 browser CLI accepts isolated write options and rejects duplicates', () => {
  const defaults = parseRfW075CliArgs([]);
  assert.equal(defaults.help, false);
  assert.equal(defaults.write, false);
  assert.equal(defaults.outputPath.endsWith('browser-witness.json'), true);
  assert.equal(
    defaults.screenshotDirectory.endsWith(path.join('round-178', 'screenshots')),
    true,
  );
  assert.equal(fs.existsSync(defaults.sourceDb), true);

  const explicit = parseRfW075CliArgs([
    '--write',
    '--output',
    'custom/witness.json',
    '--screenshots',
    'custom/shots',
    '--source-db',
    'custom/source.sqlite',
  ]);
  assert.equal(explicit.write, true);
  assert.equal(explicit.outputPath, path.resolve('custom/witness.json'));
  assert.equal(explicit.screenshotDirectory, path.resolve('custom/shots'));
  assert.equal(explicit.sourceDb, path.resolve('custom/source.sqlite'));
  assert.throws(
    () => parseRfW075CliArgs(['--write', '--write']),
    /duplicate argument/u,
  );
  assert.throws(
    () => parseRfW075CliArgs(['--unknown']),
    /unknown argument/u,
  );
});

test('RF-W075 real witness matrix matches evidence-gated card expectations', () => {
  assert.equal(witness.schema, RF_W075_SCHEMA);
  assert.equal(witness.fixture.account.username, RF_W075_ACCOUNT.username);
  assert.equal(witness.cardMatrix.length, 24);
  assert.equal(witness.initialInventory.length, 24);
  for (const card of witness.cardMatrix) {
    const entry = witness.initialInventory.find(
      (row) => row.id === card.inventoryItemId,
    );
    assert.ok(entry, `missing initial inventory row ${card.inventoryItemId}`);
    const expected = buildInventoryExpectation(entry);
    assert.equal(card.name, expected.name);
    assert.deepEqual(card.actionKinds, expected.actionKinds);
    assert.deepEqual(card.notes, expected.notes);
  }
});

test('RF-W075 verifier reads back a clean witness, source hash and all screenshots', () => {
  const result = verifyRfW075Witness(witness, {
    witnessPath,
    screenshotDirectory,
    sourceDbPath: witness.fixture.sourceDb.path,
    verifyFiles: true,
  });
  assert.deepEqual(result.mismatches, []);
  assert.equal(result.summary.status, 'passed');
  assert.equal(result.witness.bytes, fs.statSync(witnessPath).size);
  assert.equal(result.summary.assertions.passed, 14);
  assert.equal(result.summary.assertions.total, 14);
  assert.equal(result.summary.scenarioCount, 14);
  assert.equal(result.summary.cardMatrixRows, 24);
  assert.deepEqual(result.summary.cardCounts, RF_W075_CONTRACT.cardCounts);
  assert.equal(result.summary.initialInventoryRows, 24);
  assert.equal(result.summary.finalInventoryRows, 18);
  assert.equal(result.summary.mobileRemainingRows, 17);
  assert.equal(result.summary.sourceDb.verified, true);
  assert.equal(
    result.summary.screenshots.verifiedFiles,
    RF_W075_CONTRACT.screenshotFiles.length,
  );
});

test('RF-W075 verifier reports tampered status, matrix and evidence hashes', () => {
  const tampered = structuredClone(witness);
  tampered.status = 'failed';
  tampered.scenarios[1].details.usableConsumables = 3;
  tampered.cardMatrix[0].actionKinds = [];
  tampered.screenshots[0].sha256 = '0'.repeat(64);
  const result = verifyRfW075Witness(tampered, {
    witnessPath,
    screenshotDirectory,
    sourceDbPath: witness.fixture.sourceDb.path,
    verifyFiles: true,
  });
  const codes = new Set(result.mismatches.map((entry) => entry.code));
  assert.ok(codes.has('status'));
  assert.ok(codes.has('full-card-matrix-counts'));
  assert.ok(codes.has('card-matrix-derived-counts'));
  assert.ok(codes.has('screenshot-file-sha256-mismatch'));
  assert.ok(result.mismatches.length >= 4);

  const malformed = verifyRfW075Witness(null, { verifyFiles: false });
  assert.equal(malformed.summary, null);
  assert.equal(malformed.mismatches[0].code, 'witness-root-not-object');
});

test('RF-W075 readback CLI resolves overrides and returns JSON readback', () => {
  const parsed = parseVerifyRfW075Args([
    '--witness',
    'foo/witness.json',
    '--screenshots',
    'foo/shots',
    '--source-db',
    'foo/source.sqlite',
    '--json',
  ]);
  assert.equal(parsed.witnessPath, path.resolve('foo/witness.json'));
  assert.equal(parsed.screenshotDirectory, path.resolve('foo/shots'));
  assert.equal(parsed.sourceDbPath, path.resolve('foo/source.sqlite'));
  assert.equal(parsed.json, true);
  assert.throws(
    () => parseVerifyRfW075Args(['--help', '--json']),
    /--help cannot be combined/u,
  );

  const chunks = [];
  const result = runRfW075Verify(['--json'], {
    stdout: (chunk) => chunks.push(chunk),
  });
  assert.equal(result.exitCode, 0);
  assert.equal(result.result.mismatches.length, 0);
  const printed = JSON.parse(chunks.join(''));
  assert.equal(printed.summary.assertions.passed, 14);
  assert.equal(printed.mismatches.length, 0);
});
