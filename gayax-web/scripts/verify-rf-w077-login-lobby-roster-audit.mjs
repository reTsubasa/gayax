#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  defaultRfW077OutputDirectory,
  verifyRfW077Artifacts,
} from '../src/rf-w077-login-lobby-roster-audit.js';

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const repoRoot = path.resolve(webRoot, '..');
const defaultOutput = defaultRfW077OutputDirectory(repoRoot);

export function parseVerifyRfW077Args(
  argv = [],
  { cwd = process.cwd() } = {},
) {
  if (!Array.isArray(argv)) throw new TypeError('argv must be an array');
  const args = argv.filter((entry) => entry !== '--');
  let help = false;
  let json = false;
  let outputDirectory = defaultOutput;
  const seen = new Set();
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (seen.has(argument) && argument !== '--output') {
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
    if (argument === '--output') {
      const value = args[index + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('--output requires a directory path');
      }
      outputDirectory = path.resolve(cwd, value);
      index += 1;
      continue;
    }
    throw new Error(`unknown argument: ${argument}`);
  }
  if (help && (json || seen.has('--output'))) {
    throw new Error('--help cannot be combined with other arguments');
  }
  return {
    help,
    json,
    outputDirectory,
  };
}

function helpText() {
  return [
    'RF-W077 E189 login/lobby/roster deterministic artifact readback',
    '',
    'Usage:',
    '  node scripts/verify-rf-w077-login-lobby-roster-audit.mjs',
    '  node scripts/verify-rf-w077-login-lobby-roster-audit.mjs --json',
    '',
    'Options:',
    '  --output <directory>  Override RF-W077 artifact directory',
    '  --json                Print the complete readback result as JSON',
    '  --help                Show this help',
    '',
  ].join('\n');
}

function summaryText(result) {
  const summary = result.summary ?? {};
  const matrix = summary.matrix ?? {};
  const requirements = summary.requirements ?? {};
  const assertions = summary.assertions ?? {};
  const screenshots = summary.screenshots ?? {};
  const lines = [
    '[rf-w077] readback',
    `status=${summary.status ?? 'invalid'}`,
    `matrix=${matrix.MATCH ?? 0}/${matrix.MISMATCH ?? 0}/${matrix.UNPROVEN ?? 0} (${matrix.total ?? 0})`,
    `requirements=${requirements.MATCH ?? 0}/${requirements.MISMATCH ?? 0}/${requirements.UNPROVEN ?? 0} (${requirements.total ?? 0})`,
    `assertions=${assertions.passed ?? 0}/${assertions.total ?? 0}`,
    `screenshots=${screenshots.verified ?? 0}/${screenshots.expected ?? 0}`,
    `residualsOpen=${summary.residualsOpen ?? 0}`,
    `productCodeModified=${summary.productCodeModified ?? 'null'}`,
    `manifest.sha256=${summary.manifestSha256 ?? 'null'}`,
    `mismatches=${result.mismatches.length}`,
  ];
  for (const mismatch of result.mismatches) {
    lines.push(`mismatch=${JSON.stringify(mismatch)}`);
  }
  return `${lines.join('\n')}\n`;
}

export function runRfW077Verify(
  argv = [],
  {
    cwd = process.cwd(),
    stdout = (chunk) => process.stdout.write(chunk),
  } = {},
) {
  const options = parseVerifyRfW077Args(argv, { cwd });
  if (options.help) {
    stdout(helpText());
    return { exitCode: 0, mode: 'help' };
  }
  const result = verifyRfW077Artifacts({
    rootDirectory: repoRoot,
    outputDirectory: options.outputDirectory,
  });
  if (options.json) {
    stdout(`${JSON.stringify(result.summary ? {
      status: result.summary.status,
      summary: result.summary,
      mismatches: result.mismatches,
    } : {
      status: 'failed',
      summary: null,
      mismatches: result.mismatches,
    }, null, 2)}\n`);
  } else {
    stdout(summaryText(result));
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
    const run = runRfW077Verify(process.argv.slice(2));
    process.exitCode = run.exitCode;
  } catch (error) {
    process.stderr.write(
      `[rf-w077] ERROR: ${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 2;
  }
}
