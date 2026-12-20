#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  verifyRfW075Witness,
} from '../src/rf-w075-inventory-full-matrix-contract.js';

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const defaultWitnessPath = path.join(
  webRoot,
  'output',
  'forward-rf-w075-inventory-full-matrix-browser',
  'round-178',
  'browser-witness.json',
);

function resolveCliPath(value, cwd) {
  return path.resolve(cwd, value);
}

export function parseVerifyRfW075Args(argv = [], { cwd = process.cwd() } = {}) {
  if (!Array.isArray(argv)) throw new TypeError('argv must be an array');
  const args = argv.filter((entry) => entry !== '--');
  let help = false;
  let json = false;
  let witnessPath = defaultWitnessPath;
  let screenshotDirectory = null;
  let sourceDbPath = null;
  const seen = new Set();
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (
      seen.has(argument)
      && argument !== '--witness'
      && argument !== '--screenshots'
      && argument !== '--source-db'
    ) {
      throw new Error(`duplicate argument: ${argument}`);
    }
    seen.add(argument);
    if (argument === '--help' || argument === '-h') {
      help = true;
      continue;
    }
    if (argument === '--json') {
      json = true;
      continue;
    }
    if (
      argument === '--witness'
      || argument === '--screenshots'
      || argument === '--source-db'
    ) {
      const value = args[index + 1];
      if (!value || value.startsWith('--')) {
        throw new Error(`${argument} requires a path`);
      }
      if (argument === '--witness') {
        witnessPath = resolveCliPath(value, cwd);
      } else if (argument === '--screenshots') {
        screenshotDirectory = resolveCliPath(value, cwd);
      } else {
        sourceDbPath = resolveCliPath(value, cwd);
      }
      index += 1;
      continue;
    }
    throw new Error(`unknown argument: ${argument}`);
  }
  if (help && (json || seen.has('--witness') || seen.has('--screenshots') || seen.has('--source-db'))) {
    throw new Error('--help cannot be combined with other arguments');
  }
  if (screenshotDirectory === null) {
    screenshotDirectory = path.join(path.dirname(witnessPath), 'screenshots');
  }
  return {
    help,
    json,
    witnessPath,
    screenshotDirectory,
    sourceDbPath,
  };
}

function helpText() {
  return [
    'RF-W075 inventory full-matrix Chromium witness readback',
    '',
    'Usage:',
    '  node scripts/verify-rf-w075-inventory-full-matrix.mjs',
    '  node scripts/verify-rf-w075-inventory-full-matrix.mjs --json',
    '',
    'Options:',
    '  --witness <path>       Override browser-witness.json path',
    '  --screenshots <dir>    Override screenshot directory',
    '  --source-db <path>     Override source SQLite path for hash recheck',
    '  --json                 Print the complete readback summary as JSON',
    '  --help                 Show this help',
    '',
  ].join('\n');
}

function printSummary(result) {
  const summary = result.summary;
  const lines = [
    '[rf-w075] readback',
    `status=${summary?.status ?? 'invalid'}`,
    `assertions=${summary?.assertions?.passed ?? 0}/${summary?.assertions?.total ?? 0}`,
    `scenarios=${summary?.scenarioCount ?? 0}`,
    `cards=${summary?.cardMatrixRows ?? 0}`,
    `inventory=${summary?.initialInventoryRows ?? 0}->${summary?.finalInventoryRows ?? 0}`,
    `mobileRemainingRows=${summary?.mobileRemainingRows ?? 'null'}`,
    `screenshots=${summary?.screenshots?.verifiedFiles ?? 0}/${summary?.screenshots?.expected ?? 0}`,
    `sourceDbVerified=${summary?.sourceDb?.verified ?? false}`,
    `witness.bytes=${result.witness.bytes ?? 'null'}`,
    `witness.sha256=${result.witness.sha256 ?? 'null'}`,
    `mismatches=${result.mismatches.length}`,
  ];
  for (const mismatch of result.mismatches) {
    lines.push(`mismatch=${JSON.stringify(mismatch)}`);
  }
  return `${lines.join('\n')}\n`;
}

export function runRfW075Verify(
  argv = [],
  {
    cwd = process.cwd(),
    stdout = (chunk) => process.stdout.write(chunk),
  } = {},
) {
  const options = parseVerifyRfW075Args(argv, { cwd });
  if (options.help) {
    stdout(helpText());
    return { exitCode: 0, mode: 'help' };
  }
  let witness;
  try {
    witness = JSON.parse(fs.readFileSync(options.witnessPath, 'utf8'));
  } catch (error) {
    throw new Error(
      `cannot read witness ${options.witnessPath}: ${error?.message || error}`,
    );
  }
  const result = verifyRfW075Witness(witness, {
    witnessPath: options.witnessPath,
    screenshotDirectory: options.screenshotDirectory,
    sourceDbPath: options.sourceDbPath,
    verifyFiles: true,
  });
  if (options.json) {
    stdout(`${JSON.stringify(result, null, 2)}\n`);
  } else {
    stdout(printSummary(result));
  }
  return {
    exitCode: result.mismatches.length === 0 ? 0 : 1,
    mode: 'verify',
    result,
  };
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    const result = runRfW075Verify(process.argv.slice(2));
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(
      `[rf-w075] ERROR: ${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 2;
  }
}
