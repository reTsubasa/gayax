#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  RF_W052_DEFAULT_CAMERA_PROBE_ID,
  RF_W052_DEFAULT_TOLERANCE_METERS,
  evaluateGroundingRegressionQA,
  formatRfW052Report,
} from '../src/rf-w052-grounding-regression-qa.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');

export const RF_W052_DEFAULT_PATHS = Object.freeze({
  w028Report: path.join(
    webRoot,
    'output',
    'rf-w028-17-zone-fixed-cameras',
    'report.json',
  ),
  w029Report: path.join(
    webRoot,
    'output',
    'rf-w029-grounding-browser-probe',
    'report.json',
  ),
  sceneGroundingReport: path.join(
    webRoot,
    'output',
    'scene-grounding-qa.json',
  ),
  e144Matrix: path.join(
    webRoot,
    'output',
    'reverse-e144-active-interior-grounding-baseline',
    'active-interior-coverage-matrix.json',
  ),
  e162Matrix: path.join(
    webRoot,
    'output',
    'reverse-e162-terrain-grounding-reconciliation',
    'grounding-reconciliation-matrix.json',
  ),
  w049Contract: path.join(
    webRoot,
    'output',
    'rf-w049-active-zone-grounding',
    'grounding-contract.json',
  ),
});

function usage() {
  return [
    'RF-W052 Grounding Regression QA',
    '',
    'Usage: node scripts/qa-rf-w052-grounding-regression.mjs [options]',
    '',
    'Options:',
    '  --w028 <path>             RF-W028 17-zone fixed-camera report',
    '  --w029 <path>             RF-W029 grounding browser-probe report',
    '  --scene-grounding <path>  Scene-grounding QA report (all bridge AABBs)',
    '  --e144 <path>             E144 active interior coverage matrix',
    '  --e162 <path>             E162 terrain grounding reconciliation matrix',
    '  --w049 <path>             RF-W049 grounding contract',
    `  --probe <id>              Camera probe id (default: ${RF_W052_DEFAULT_CAMERA_PROBE_ID})`,
    `  --tolerance <meters>      Interior vertical tolerance (default: ${RF_W052_DEFAULT_TOLERANCE_METERS})`,
    '  --json                    Emit JSON instead of text',
    '  --help                    Show this help',
  ].join('\n');
}

export function parseRfW052Args(argv = process.argv.slice(2)) {
  const options = {
    paths: { ...RF_W052_DEFAULT_PATHS },
    probeId: RF_W052_DEFAULT_CAMERA_PROBE_ID,
    tolerance: RF_W052_DEFAULT_TOLERANCE_METERS,
    json: false,
    help: false,
  };
  const pathFlags = new Map([
    ['--w028', 'w028Report'],
    ['--w029', 'w029Report'],
    ['--scene-grounding', 'sceneGroundingReport'],
    ['--e144', 'e144Matrix'],
    ['--e162', 'e162Matrix'],
    ['--w049', 'w049Contract'],
  ]);
  const valueAfter = (index, flag) => {
    const value = argv[index + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`${flag} requires a value`);
    }
    return value;
  };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (pathFlags.has(argument)) {
      options.paths[pathFlags.get(argument)] = path.resolve(
        valueAfter(index, argument),
      );
      index += 1;
      continue;
    }
    if (argument === '--probe') {
      options.probeId = valueAfter(index, argument);
      index += 1;
      continue;
    }
    if (argument === '--tolerance') {
      const raw = valueAfter(index, argument);
      const tolerance = Number(raw);
      if (!Number.isFinite(tolerance) || tolerance < 0) {
        throw new Error('--tolerance must be a non-negative number');
      }
      options.tolerance = tolerance;
      index += 1;
      continue;
    }
    if (argument === '--json') {
      options.json = true;
      continue;
    }
    if (argument === '--help' || argument === '-h') {
      options.help = true;
      continue;
    }
    throw new Error(`Unknown argument: ${argument}`);
  }
  return options;
}

function readJson(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} not found: ${filePath}`);
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    throw new Error(`${label} is not valid JSON: ${filePath}: ${error.message}`);
  }
}

export function loadRfW052Reports(paths = RF_W052_DEFAULT_PATHS) {
  return {
    w028Report: readJson(paths.w028Report, 'RF-W028 report'),
    w029Report: readJson(paths.w029Report, 'RF-W029 report'),
    sceneGroundingReport: readJson(
      paths.sceneGroundingReport,
      'scene-grounding report',
    ),
    e144Matrix: readJson(paths.e144Matrix, 'E144 matrix'),
    e162Matrix: readJson(paths.e162Matrix, 'E162 matrix'),
    w049Contract: readJson(paths.w049Contract, 'RF-W049 contract'),
  };
}

export function runRfW052QaCli(argv = process.argv.slice(2)) {
  const options = parseRfW052Args(argv);
  if (options.help) {
    return {
      exitCode: 0,
      stdout: `${usage()}\n`,
      stderr: '',
      report: null,
    };
  }
  const inputs = loadRfW052Reports(options.paths);
  const report = evaluateGroundingRegressionQA({
    ...inputs,
    probeId: options.probeId,
    tolerance: options.tolerance,
  });
  const stdout = options.json
    ? `${JSON.stringify(report, null, 2)}\n`
    : formatRfW052Report(report);
  return {
    exitCode: report.status === 'PASS' ? 0 : 1,
    stdout,
    stderr: '',
    report,
  };
}

export function main(argv = process.argv.slice(2)) {
  try {
    const result = runRfW052QaCli(argv);
    process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    return result.exitCode;
  } catch (error) {
    process.stderr.write(`RF-W052 QA failed to run: ${error.message}\n`);
    return 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  process.exitCode = main();
}
