#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W057_ACTIVE_ZONE_IDS,
  RF_W057_DEFAULT_INPUT_PATHS_RELATIVE,
  RF_W057_DEFAULT_OUTPUT_RELATIVE_PATH,
  RF_W057_FAILURE_FALLBACK,
  RF_W057_WORK_ITEM,
  evaluateRfW057AllZoneBuildingGroundingQA,
  loadLiveRfW057Inputs,
  validateRfW057Report,
} from '../src/rf-w057-all-zone-building-grounding-qa.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const defaultRepoRoot = path.resolve(webRoot, '..');

export const RF_W057_QA_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w057-all-zone-building-grounding.mjs';

export const RF_W057_DEFAULT_OUTPUT_PATH = path.join(
  defaultRepoRoot,
  ...RF_W057_DEFAULT_OUTPUT_RELATIVE_PATH.split('/'),
);

function helpText() {
  return [
    `All-zone building/grounding QA (${RF_W057_WORK_ITEM})`,
    '',
    `Usage: node ${RF_W057_QA_SCRIPT_RELATIVE_PATH} [options]`,
    '',
    'Options:',
    '  --write                       Write the validated report atomically',
    '  --no-write                    Evaluate without writing a report',
    '  --json                        Emit the complete report JSON to stdout',
    '  --output <path>               Override the report output path',
    '  --e144-coverage <path>        Override the E144 coverage matrix input',
    '  --e144-grounding <path>       Override the E144 grounding matrix input',
    '  --e162 <path>                 Override the E162 reconciliation matrix input',
    '  --help, -h                    Show help without loading inputs',
    '',
    'Exit codes: 0=PASS, 1=candidate/coverage FAIL, 2=input/runtime error.',
    '',
  ].join('\n');
}

function valueAfter(argv, index, flag) {
  const value = argv[index + 1];
  if (
    value === undefined
    || String(value).trim() === ''
    || String(value).startsWith('--')
  ) {
    throw new Error(`${flag} requires a non-empty value`);
  }
  return String(value);
}

export function parseRfW057Args(
  argv = process.argv.slice(2),
  {
    repoRoot = defaultRepoRoot,
    cwd = process.cwd(),
  } = {},
) {
  if (!Array.isArray(argv)) {
    throw new TypeError('argv must be an array');
  }
  const resolvedRepoRoot = path.resolve(repoRoot);
  const resolvedCwd = path.resolve(cwd);
  const options = {
    repoRoot: resolvedRepoRoot,
    write: true,
    json: false,
    help: false,
    outputPath: path.join(
      resolvedRepoRoot,
      ...RF_W057_DEFAULT_OUTPUT_RELATIVE_PATH.split('/'),
    ),
    inputPaths: {
      e144CoverageMatrix: path.join(
        resolvedRepoRoot,
        ...RF_W057_DEFAULT_INPUT_PATHS_RELATIVE.e144CoverageMatrix.split('/'),
      ),
      e144GroundingMatrix: path.join(
        resolvedRepoRoot,
        ...RF_W057_DEFAULT_INPUT_PATHS_RELATIVE.e144GroundingMatrix.split('/'),
      ),
      e162Matrix: path.join(
        resolvedRepoRoot,
        ...RF_W057_DEFAULT_INPUT_PATHS_RELATIVE.e162Matrix.split('/'),
      ),
    },
  };
  const seen = new Set();
  const singleUse = (flag) => {
    if (seen.has(flag)) throw new Error(`duplicate argument: ${flag}`);
    seen.add(flag);
  };

  if (
    argv.length === 1
    && (argv[0] === '--help' || argv[0] === '-h')
  ) {
    options.help = true;
    return options;
  }

  for (let index = 0; index < argv.length; index += 1) {
    const argument = String(argv[index]);
    if (argument === '--write') {
      singleUse(argument);
      if (seen.has('--no-write')) {
        throw new Error('--write cannot be combined with --no-write');
      }
      options.write = true;
    } else if (argument === '--no-write') {
      singleUse(argument);
      if (seen.has('--write')) {
        throw new Error('--write cannot be combined with --no-write');
      }
      options.write = false;
    } else if (argument === '--json') {
      singleUse(argument);
      options.json = true;
    } else if (argument === '--output') {
      singleUse(argument);
      options.outputPath = path.resolve(
        resolvedCwd,
        valueAfter(argv, index, argument),
      );
      index += 1;
    } else if (argument === '--e144-coverage') {
      singleUse(argument);
      options.inputPaths.e144CoverageMatrix = path.resolve(
        resolvedCwd,
        valueAfter(argv, index, argument),
      );
      index += 1;
    } else if (argument === '--e144-grounding') {
      singleUse(argument);
      options.inputPaths.e144GroundingMatrix = path.resolve(
        resolvedCwd,
        valueAfter(argv, index, argument),
      );
      index += 1;
    } else if (argument === '--e162') {
      singleUse(argument);
      options.inputPaths.e162Matrix = path.resolve(
        resolvedCwd,
        valueAfter(argv, index, argument),
      );
      index += 1;
    } else if (argument === '--help' || argument === '-h') {
      throw new Error('--help cannot be combined with other arguments');
    } else {
      throw new Error(`unknown argument: ${argument}`);
    }
  }

  return options;
}

function writeReportFile(outputPath, serialized, validateReport) {
  const resolved = path.resolve(outputPath);
  let existing = null;
  try {
    existing = fs.lstatSync(resolved);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (existing?.isSymbolicLink()) {
    throw new Error(`refusing to overwrite symlink report: ${resolved}`);
  }
  if (existing && !existing.isFile()) {
    throw new Error(`report output is not a regular file: ${resolved}`);
  }
  const directory = path.dirname(resolved);
  fs.mkdirSync(directory, { recursive: true });
  const temporaryPath = path.join(
    directory,
    `.${path.basename(resolved)}.${process.pid}.${Date.now()}.tmp`,
  );
  try {
    fs.writeFileSync(temporaryPath, serialized, 'utf8');
    fs.renameSync(temporaryPath, resolved);
  } catch (error) {
    if (fs.existsSync(temporaryPath)) {
      fs.rmSync(temporaryPath, { force: true });
    }
    throw error;
  }
  const readbackText = fs.readFileSync(resolved, 'utf8');
  if (readbackText !== serialized) {
    throw new Error(`report readback text mismatch: ${resolved}`);
  }
  let readback;
  try {
    readback = JSON.parse(readbackText);
  } catch (error) {
    throw new Error(
      `report readback JSON invalid: ${resolved}: ${error?.message ?? error}`,
    );
  }
  const validation = validateReport(readback);
  if (!validation?.valid) {
    throw new Error(
      `report readback invariant failure: ${resolved}: `
      + `${(validation?.failures ?? []).join(',')}`,
    );
  }
  return resolved;
}

export function formatRfW057Summary(
  report,
  {
    outputPath = null,
    sha256: digest = null,
    written = false,
  } = {},
) {
  const checks = report.checks ?? {};
  const summary = report.summary ?? {};
  const lines = [
    `RF-W057 All-Zone Building/Grounding QA (${report.evidenceGrade})`,
    `status=${report.status}`,
    `zones=${summary.zonesPassed}/${summary.zonesEvaluated} passed, `
      + `${summary.zonesFailed} failed`,
    `outdoor=${summary.outdoorEnvironmentCheckedCount}/`
      + `${summary.outdoorEnvironmentInstanceCount} checked, `
      + `grounding=${summary.outdoorGroundingCandidateCount}, `
      + `overlap=${summary.outdoorOverlapCandidateCount}`,
    `interiorModels=${summary.interiorModelCount}, `
      + `validTob=${summary.interiorValidLayoutRecordCount}/`
      + `${summary.interiorKnownLayoutRecordCount}, `
      + `footprintOverlap=${summary.interiorFootprintOverlapPairCount}, `
      + `footprintOverflow=${summary.interiorFootprintOverflowCount}`,
    `terrainCompared=${summary.interiorTerrainComparedRecordCount}, `
      + `missingTerrain=${summary.terrainMissingZoneIds.join('/')}`,
    `candidates=grounding:${summary.groundingCandidateCount},`
      + `floating:${summary.supportFloatingCandidateCount},`
      + `penetration:${summary.terrainPenetrationCandidateCount},`
      + `uneven:${summary.unevenSupportCandidateCount},`
      + `overlap:${summary.overlapCandidateCount},`
      + `overflow:${summary.footprintOverflowCandidateCount},`
      + `unresolved:${summary.unresolvedInstanceCount}`,
    `checks=${Object.entries(checks)
      .map(([checkId, check]) => `${checkId}:${check.status}`)
      .join(',')}`,
    `failureCodes=${report.failureCodes.join(',') || 'none'}`,
    `fallback=${RF_W057_FAILURE_FALLBACK.mode}`,
    `staticOnly=${report.evidenceBoundary.staticOnly},`
      + `runtimeClaim=${report.evidenceBoundary.runtimeClaim},`
      + `productChangesApplied=${report.evidenceBoundary.productChangesApplied}`,
  ];
  if (outputPath) {
    lines.push(
      `report=${path.relative(process.cwd(), outputPath).replaceAll('\\', '/')}`,
    );
  }
  if (digest) lines.push(`sha256=${digest}`);
  lines.push(`written=${written}`);
  return `${lines.join('\n')}\n`;
}

export async function runRfW057QaCli(
  argv = process.argv.slice(2),
  {
    parseArgs = parseRfW057Args,
    loadInputs = loadLiveRfW057Inputs,
    evaluate = evaluateRfW057AllZoneBuildingGroundingQA,
    validate = validateRfW057Report,
    now = () => new Date().toISOString(),
  } = {},
) {
  const options = parseArgs(argv);
  if (options.help) {
    return {
      exitCode: 0,
      stdout: helpText(),
      stderr: '',
      report: null,
      written: false,
      outputPath: options.outputPath,
      sha256: null,
    };
  }

  const bundle = await loadInputs({
    paths: options.inputPaths,
    repoRoot: options.repoRoot,
    webRoot: path.join(options.repoRoot, 'gayax-web'),
    generatedAt: now(),
  });
  const report = evaluate(bundle);
  const validation = validate(report);
  if (!validation?.valid) {
    throw new Error(
      `report invariant failure: ${(validation?.failures ?? []).join(',')}`,
    );
  }

  const serialized = `${JSON.stringify(report, null, 2)}\n`;
  const digest = createHash('sha256').update(serialized).digest('hex');
  let written = false;
  let outputPath = options.outputPath;
  if (options.write) {
    outputPath = writeReportFile(options.outputPath, serialized, validate);
    written = true;
  }
  const stdout = options.json
    ? serialized
    : formatRfW057Summary(report, {
      outputPath,
      sha256: digest,
      written,
    });
  return {
    exitCode: report.status === 'PASS' ? 0 : 1,
    stdout,
    stderr: '',
    report,
    written,
    outputPath,
    sha256: digest,
  };
}

export async function main(argv = process.argv.slice(2)) {
  try {
    const result = await runRfW057QaCli(argv);
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    return result.exitCode;
  } catch (error) {
    const code = error?.code ? ` ${error.code}` : '';
    const details = error?.details
      ? ` ${JSON.stringify(error.details)}`
      : '';
    process.stderr.write(
      `[rf-w057-all-zone-building-grounding] ERROR${code}: `
      + `${error?.message ?? String(error)}${details}\n`,
    );
    return 2;
  }
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  process.exitCode = await main();
}
