#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W060_DEFAULT_INPUT_PATHS_RELATIVE,
  RF_W060_DEFAULT_OUTPUT_RELATIVE_PATH,
  RF_W060_FAILURE_FALLBACK,
  RF_W060_WORK_ITEM,
  evaluateRfW060BuildingTerrainStateQA,
  loadLiveRfW060Inputs,
  validateRfW060Report,
} from '../src/rf-w060-building-terrain-state-qa.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const defaultRepoRoot = path.resolve(webRoot, '..');

export const RF_W060_QA_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w060-building-terrain-state.mjs';

export const RF_W060_DEFAULT_OUTPUT_PATH = path.join(
  defaultRepoRoot,
  ...RF_W060_DEFAULT_OUTPUT_RELATIVE_PATH.split('/'),
);

const INPUT_FLAGS = Object.freeze({
  '--client-bin': 'clientBinary',
  '--building-grs': 'buildingGrs',
  '--group0-grs': 'group0Grs',
  '--objects-grs': 'objectsGrs',
  '--specials-grs': 'specialsGrs',
  '--environment': 'environmentJson',
  '--terrain': 'terrainJson',
});

function helpText() {
  return [
    `Building/terrain/state static QA (${RF_W060_WORK_ITEM})`,
    '',
    `Usage: node ${RF_W060_QA_SCRIPT_RELATIVE_PATH} [options]`,
    '',
    'Options:',
    '  --write                       Write the validated report atomically',
    '  --no-write                    Evaluate without writing a report',
    '  --json                        Emit the complete report JSON to stdout',
    '  --output <path>               Override the report output path',
    '  --generated-at <ISO>          Set a deterministic report timestamp',
    '  --client-bin <path>           Override frozen gayax.bin',
    '  --building-grs <path>         Override frozen building.grs',
    '  --group0-grs <path>           Override frozen group0.grs',
    '  --objects-grs <path>          Override frozen objects.grs',
    '  --specials-grs <path>         Override frozen specials.grs',
    '  --environment <path>          Override frozen environment JSON',
    '  --terrain <path>              Override frozen terrain JSON',
    '  --help, -h                    Show help without loading inputs',
    '',
    'Exit codes: 0=PASS, 1=candidate/residual FAIL, 2=input/runtime error.',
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

function normalizeGeneratedAt(value) {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    throw new Error('--generated-at must be a valid ISO date-time');
  }
  return new Date(parsed).toISOString();
}

export function parseRfW060Args(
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
    generatedAt: null,
    outputPath: path.join(
      resolvedRepoRoot,
      ...RF_W060_DEFAULT_OUTPUT_RELATIVE_PATH.split('/'),
    ),
    inputPaths: Object.fromEntries(
      Object.entries(RF_W060_DEFAULT_INPUT_PATHS_RELATIVE).map(([
        key,
        relativePath,
      ]) => [
        key,
        path.join(resolvedRepoRoot, ...relativePath.split('/')),
      ]),
    ),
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
    } else if (argument === '--generated-at') {
      singleUse(argument);
      options.generatedAt = normalizeGeneratedAt(
        valueAfter(argv, index, argument),
      );
      index += 1;
    } else if (Object.hasOwn(INPUT_FLAGS, argument)) {
      singleUse(argument);
      const inputKey = INPUT_FLAGS[argument];
      options.inputPaths[inputKey] = path.resolve(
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

export function formatRfW060Summary(
  report,
  {
    outputPath = null,
    sha256: digest = null,
    written = false,
  } = {},
) {
  const checks = report.checks ?? {};
  const summary = report.summary ?? {};
  const counts = summary.decompositionCounts ?? {};
  const supportGap = summary.supportGap ?? {};
  const rawParity = summary.rawParity ?? {};
  const census = summary.nifStateCensus ?? {};
  const lines = [
    `RF-W060 Building/Terrain/State Static QA (${report.evidenceGrade})`,
    `status=${report.status}`,
    `candidates=${summary.rawCandidateCount} `
      + `(environment-group:${summary.candidateClassCounts?.['environment-group'] ?? 0}, `
      + `building:${summary.candidateClassCounts?.building ?? 0}, `
      + `bridge:${summary.candidateClassCounts?.bridge ?? 0})`,
    `terms=anchor:${counts.anchorBelow3},`
      + `wholeGeometry:${counts.wholeGeometryBelow3},`
      + `worstVertex:${counts.worstVertexBelow3},`
      + `terrainRise:${counts.terrainRiseAtWorstVertexOver3},`
      + `any:${counts.anyTermExceeds3},`
      + `noTerm:${counts.noTermExceeds3},`
      + `residualBeyond3:${counts.residualBeyond3}`,
    `supportGap=min:${supportGap.min},p05:${supportGap.p05},`
      + `median:${supportGap.median},p95:${supportGap.p95},`
      + `max:${supportGap.max}`,
    `rawParity=instances:${rawParity.groupInstances},`
      + `components:${rawParity.components},`
      + `primitives:${rawParity.primitives},`
      + `vertices:${rawParity.vertices},`
      + `maxAbs:${rawParity.exactMaxAbsError},`
      + `preFloat32Client:${rawParity.preFloat32WebTwoStageMaxAbsClientUnits}`,
    `nifStates=model:${census.modelShapes}/`
      + `${census.modelAppCulledShapes}/${census.modelVisibleShapes},`
      + `lookups:${census.lookupShapes}/${census.lookupAppCulledShapes}/`
      + `${census.lookupVisibleShapes},`
      + `explicitStencil:${census.lookupExplicitStencilShapes},`
      + `missingStencil:${census.lookupMissingStencilShapes},`
      + `zBuffer:${census.lookupZBufferCoveredShapes}`,
    `defaultDescriptorChain=${summary.defaultPropertyDescriptorChainStatus}`,
    `checks=${Object.entries(checks)
      .map(([checkId, check]) => `${checkId}:${check.status}`)
      .join(',')}`,
    `failureCodes=${report.failureCodes.join(',') || 'none'}`,
    `fallback=${RF_W060_FAILURE_FALLBACK.mode}`,
    `staticOnly=${report.evidenceBoundary.staticOnly},`
      + `runtimeClaim=${report.evidenceBoundary.runtimeClaim},`
      + `originalParityClaimed=${report.evidenceBoundary.originalParityClaimed},`
      + `productChangesApplied=${report.evidenceBoundary.productChangesApplied},`
      + `productMutationAllowed=${report.evidenceBoundary.productMutationAllowed}`,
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

export async function runRfW060QaCli(
  argv = process.argv.slice(2),
  {
    parseArgs = parseRfW060Args,
    loadInputs = loadLiveRfW060Inputs,
    evaluate = evaluateRfW060BuildingTerrainStateQA,
    validate = validateRfW060Report,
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
    generatedAt: options.generatedAt ?? now(),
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
    : formatRfW060Summary(report, {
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
    const result = await runRfW060QaCli(argv);
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    return result.exitCode;
  } catch (error) {
    const code = error?.code ? ` ${error.code}` : '';
    const details = error?.details
      ? ` ${JSON.stringify(error.details)}`
      : '';
    process.stderr.write(
      `[rf-w060-building-terrain-state-qa] ERROR${code}: `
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
