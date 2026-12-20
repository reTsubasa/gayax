#!/usr/bin/env node

import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W065_IMPORT_ROOT_LOGICAL,
  RfW065Error,
  buildRfW065ActiveInteriorExport,
  jsonBuffer,
  sha256,
} from '../src/rf-w065-active-interior-scatter.js';
import {
  verifyRfW065OutputDirectory,
} from '../src/rf-w065-active-interior-scatter-qa.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const defaultRepoRoot = path.resolve(scriptDirectory, '..', '..');

export const RF_W065_VERIFY_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-rf-w065-active-interior-scatter.mjs';

function helpText() {
  return [
    'RF-W065 active-interior static scatter verifier',
    '',
    `Usage: node ${RF_W065_VERIFY_SCRIPT_RELATIVE_PATH} [options]`,
    '',
    'Options:',
    '  --verify               Verify readback and canonical rebuild (default)',
    '  --json                 Emit the complete deterministic QA report JSON',
    '  --repo-root <path>     Repository root override',
    '  --imports-root <path>  Imports directory override',
    '  --client-root <path>   Original client directory override',
    '  --output-root <path>   Passive export directory override',
    '  --help, -h             Show help without reading inputs',
    '',
  ].join('\n');
}

function valueAfter(argv, index, flag, cwd) {
  const value = argv[index + 1];
  if (
    value === undefined
    || String(value).trim() === ''
    || String(value).startsWith('--')
  ) {
    throw new RfW065Error(
      'unsupported-argument-value',
      `${flag} requires a path`,
    );
  }
  return path.resolve(cwd, value);
}

export function parseRfW065VerifyArgs(
  argv = process.argv.slice(2),
  { repoRoot = defaultRepoRoot, cwd = process.cwd() } = {},
) {
  const resolvedRepoRoot = path.resolve(cwd, repoRoot);
  const options = {
    repoRoot: resolvedRepoRoot,
    importsRoot: path.join(resolvedRepoRoot, 'gayax-web', 'imports'),
    clientRoot: path.join(
      resolvedRepoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
    ),
    outputRoot: path.join(
      resolvedRepoRoot,
      'gayax-web',
      'imports',
      'gayax-active-interior-scatter',
    ),
    verify: true,
    json: false,
    help: false,
  };
  if (argv.length === 0) return options;
  if (
    argv.length === 1
    && (argv[0] === '--help' || argv[0] === '-h')
  ) {
    options.help = true;
    return options;
  }
  const seen = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const argument = String(argv[index]);
    if (argument === '--verify') {
      if (seen.has(argument)) {
        throw new RfW065Error('duplicate-argument', argument);
      }
      seen.add(argument);
      options.verify = true;
    } else if (argument === '--json') {
      if (seen.has(argument)) {
        throw new RfW065Error('duplicate-argument', argument);
      }
      seen.add(argument);
      options.json = true;
    } else if (argument === '--repo-root') {
      if (seen.has(argument)) {
        throw new RfW065Error('duplicate-argument', argument);
      }
      seen.add(argument);
      options.repoRoot = valueAfter(argv, index, argument, cwd);
      index += 1;
    } else if (argument === '--imports-root') {
      if (seen.has(argument)) {
        throw new RfW065Error('duplicate-argument', argument);
      }
      seen.add(argument);
      options.importsRoot = valueAfter(argv, index, argument, cwd);
      index += 1;
    } else if (argument === '--client-root') {
      if (seen.has(argument)) {
        throw new RfW065Error('duplicate-argument', argument);
      }
      seen.add(argument);
      options.clientRoot = valueAfter(argv, index, argument, cwd);
      index += 1;
    } else if (argument === '--output-root') {
      if (seen.has(argument)) {
        throw new RfW065Error('duplicate-argument', argument);
      }
      seen.add(argument);
      options.outputRoot = valueAfter(argv, index, argument, cwd);
      index += 1;
    } else {
      throw new RfW065Error('unsupported-arguments', argument);
    }
  }
  return options;
}

export function verifyRfW065ActiveInteriorScatter(options = {}) {
  const repoRoot = path.resolve(options.repoRoot ?? defaultRepoRoot);
  const outputRoot = path.resolve(
    options.outputRoot
      ?? path.join(
        repoRoot,
        'gayax-web',
        'imports',
        'gayax-active-interior-scatter',
      ),
  );
  const canonicalExport = buildRfW065ActiveInteriorExport({
    repoRoot,
    importsRoot: options.importsRoot ?? null,
    clientRoot: options.clientRoot ?? null,
    outputRoot,
  });
  const verified = verifyRfW065OutputDirectory({
    repoRoot,
    outputRoot,
    canonicalExport,
  });
  const reportBuffer = jsonBuffer(verified.report);
  const manifestBuffer = verified.inspected.entries.get('manifest.json');
  return {
    ...verified,
    reportBuffer,
    reportSha256: sha256(reportBuffer),
    manifestSha256: sha256(manifestBuffer),
    outputRoot,
  };
}

export function formatRfW065VerifySummary(result) {
  const { report } = result;
  return [
    '[rf-w065] verified',
    `outputRoot=${RF_W065_IMPORT_ROOT_LOGICAL}`,
    `status=${report.status}`,
    `files=${report.summary.outputFiles}`,
    `rows=${report.summary.targetType4Rows}`,
    `models=${report.summary.targetModels}`,
    `newModels=${report.summary.newModels}`,
    `vertices=${report.summary.newVertices}`,
    `triangles=${report.summary.newTriangles}`,
    `sourceShapes=${report.summary.sourceShapes}`,
    `visibleShapes=${report.summary.visibleShapes}`,
    `staticCulledShapes=${report.summary.staticCulledShapes}`,
    `textureSlots=${report.summary.serializedTextureSlots}`,
    `uniqueDds=${report.summary.uniqueDdsReferences}`,
    `secondaryUvSets=${report.summary.secondaryUvSets}`,
    `runtimeOpenResiduals=${report.runtimeBoundaries.openCount}`,
    `runtimeClosedResiduals=${report.runtimeBoundaries.closedCount}`,
    `canonicalRebuildMatched=${report.output.canonicalRebuildMatched}`,
    `manifestSha256=${result.manifestSha256}`,
    `reportSha256=${result.reportSha256}`,
    '',
  ].join('\n');
}

export function runRfW065Verifier(
  argv = process.argv.slice(2),
  { cwd = process.cwd() } = {},
) {
  try {
    const options = parseRfW065VerifyArgs(argv, { cwd });
    if (options.help) {
      return {
        exitCode: 0,
        stdout: helpText(),
        stderr: '',
        result: null,
      };
    }
    const result = verifyRfW065ActiveInteriorScatter(options);
    return {
      exitCode: 0,
      stdout: options.json
        ? result.reportBuffer.toString('utf8')
        : formatRfW065VerifySummary(result),
      stderr: '',
      result,
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error?.stack || error?.message || String(error)}\n`,
      result: null,
    };
  }
}

export function main(argv = process.argv.slice(2)) {
  const result = runRfW065Verifier(argv);
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  return result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  process.exitCode = main();
}
