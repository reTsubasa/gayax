#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W065_IMPORT_ROOT_LOGICAL,
  RF_W065_PATHS,
  RfW065Error,
  buildRfW065ActiveInteriorExport,
  jsonBuffer,
  sha256,
} from '../src/rf-w065-active-interior-scatter.js';
import {
  RF_W065_EXPECTED_DIRECTORIES,
  RF_W065_EXPECTED_OUTPUT_FILES,
  RfW065VerifyError,
  verifyRfW065OutputDirectory,
} from '../src/rf-w065-active-interior-scatter-qa.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const defaultRepoRoot = path.resolve(scriptDirectory, '..', '..');
const defaultWebRoot = path.join(defaultRepoRoot, 'gayax-web');

export const RF_W065_IMPORT_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/import-rf-w065-active-interior-scatter.js';

function helpText() {
  return [
    `RF-W065 active-interior static scatter importer`,
    '',
    `Usage: node ${RF_W065_IMPORT_SCRIPT_RELATIVE_PATH} [options]`,
    '',
    'Options:',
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

export function parseRfW065ImportArgs(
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
    if (argument === '--repo-root') {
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

function assertManagedSiblingPath(parentDirectory, candidatePath, prefix) {
  const resolvedParent = path.resolve(parentDirectory);
  const resolvedCandidate = path.resolve(candidatePath);
  if (
    path.dirname(resolvedCandidate) !== resolvedParent
    || !path.basename(resolvedCandidate).startsWith(prefix)
  ) {
    throw new RfW065VerifyError(
      'unsafe-managed-output-path',
      resolvedCandidate,
    );
  }
  return resolvedCandidate;
}

function inspectWritableOutputRoot(outputRoot) {
  const resolved = path.resolve(outputRoot);
  let stat;
  try {
    stat = fs.lstatSync(resolved);
  } catch (error) {
    if (error?.code === 'ENOENT') return;
    throw error;
  }
  if (stat.isSymbolicLink()) {
    throw new RfW065VerifyError(
      'output-symlink-forbidden',
      resolved,
    );
  }
  if (!stat.isDirectory()) {
    throw new RfW065VerifyError(
      'output-directory-required',
      resolved,
    );
  }
  const allowedFiles = new Set(RF_W065_EXPECTED_OUTPUT_FILES);
  const allowedDirectories = new Set(RF_W065_EXPECTED_DIRECTORIES);
  const walk = (directory, relativePrefix) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const absolutePath = path.join(directory, entry.name);
      const relativePath = relativePrefix
        ? `${relativePrefix}/${entry.name}`
        : entry.name;
      const entryStat = fs.lstatSync(absolutePath);
      if (entryStat.isSymbolicLink()) {
        throw new RfW065VerifyError(
          'output-symlink-forbidden',
          relativePath,
        );
      }
      if (entryStat.isDirectory()) {
        if (!allowedDirectories.has(relativePath)) {
          throw new RfW065VerifyError(
            'output-shape-violation',
            `unexpected-directory:${relativePath}`,
          );
        }
        walk(absolutePath, relativePath);
      } else if (entryStat.isFile()) {
        if (!allowedFiles.has(relativePath)) {
          throw new RfW065VerifyError(
            'output-shape-violation',
            `unexpected-file:${relativePath}`,
          );
        }
      } else {
        throw new RfW065VerifyError(
          'output-shape-violation',
          `non-regular-entry:${relativePath}`,
        );
      }
    }
  };
  walk(resolved, '');
}

function writeFilesToDirectory(outputRoot, files) {
  for (const relativePath of RF_W065_EXPECTED_OUTPUT_FILES) {
    const logicalPath = `${RF_W065_IMPORT_ROOT_LOGICAL}/${relativePath}`;
    const buffer = files.get(logicalPath);
    if (!Buffer.isBuffer(buffer)) {
      throw new RfW065Error(
        'canonical-file-missing',
        logicalPath,
      );
    }
    const absolutePath = path.join(
      outputRoot,
      ...relativePath.split('/'),
    );
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, buffer);
  }
}

function removeManagedDirectory(directory, parentDirectory, prefix) {
  const resolved = assertManagedSiblingPath(
    parentDirectory,
    directory,
    prefix,
  );
  if (fs.existsSync(resolved)) {
    fs.rmSync(resolved, { recursive: true, force: true });
  }
}

export function writeRfW065ActiveInteriorScatter(options = {}) {
  const resolvedRepoRoot = path.resolve(
    options.repoRoot ?? defaultRepoRoot,
  );
  const resolvedOutputRoot = path.resolve(
    options.outputRoot
      ?? path.join(
        resolvedRepoRoot,
        'gayax-web',
        'imports',
        'gayax-active-interior-scatter',
      ),
  );
  inspectWritableOutputRoot(resolvedOutputRoot);
  const built = buildRfW065ActiveInteriorExport({
    repoRoot: resolvedRepoRoot,
    importsRoot: options.importsRoot ?? null,
    clientRoot: options.clientRoot ?? null,
    outputRoot: resolvedOutputRoot,
  });
  if (built.files.size !== RF_W065_EXPECTED_OUTPUT_FILES.length) {
    throw new RfW065Error(
      'canonical-export-shape-mismatch',
      String(built.files.size),
    );
  }
  const parentDirectory = path.dirname(resolvedOutputRoot);
  fs.mkdirSync(parentDirectory, { recursive: true });
  const parentStat = fs.lstatSync(parentDirectory);
  if (parentStat.isSymbolicLink() || !parentStat.isDirectory()) {
    throw new RfW065VerifyError(
      'output-parent-invalid',
      parentDirectory,
    );
  }
  const nonce = `${process.pid}-${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}`;
  const temporaryDirectory = assertManagedSiblingPath(
    parentDirectory,
    path.join(
      parentDirectory,
      `.gayax-active-interior-scatter.tmp-${nonce}`,
    ),
    '.gayax-active-interior-scatter.tmp-',
  );
  const backupDirectory = assertManagedSiblingPath(
    parentDirectory,
    path.join(
      parentDirectory,
      `.gayax-active-interior-scatter.backup-${nonce}`,
    ),
    '.gayax-active-interior-scatter.backup-',
  );
  let movedExistingToBackup = false;
  let installedOutput = false;
  fs.mkdirSync(temporaryDirectory);
  try {
    writeFilesToDirectory(temporaryDirectory, built.files);
    const temporaryVerification = verifyRfW065OutputDirectory({
      repoRoot: resolvedRepoRoot,
      outputRoot: temporaryDirectory,
      canonicalExport: built,
    });
    if (fs.existsSync(resolvedOutputRoot)) {
      fs.renameSync(resolvedOutputRoot, backupDirectory);
      movedExistingToBackup = true;
    }
    fs.renameSync(temporaryDirectory, resolvedOutputRoot);
    installedOutput = true;
    const outputVerification = verifyRfW065OutputDirectory({
      repoRoot: resolvedRepoRoot,
      outputRoot: resolvedOutputRoot,
      canonicalExport: built,
    });
    if (movedExistingToBackup) {
      removeManagedDirectory(
        backupDirectory,
        parentDirectory,
        '.gayax-active-interior-scatter.backup-',
      );
      movedExistingToBackup = false;
    }
    const reportBuffer = jsonBuffer(temporaryVerification.report);
    return {
      export: built,
      report: outputVerification.report,
      reportBuffer,
      reportSha256: sha256(reportBuffer),
      outputRoot: resolvedOutputRoot,
      fileCount: built.files.size,
      totalBytes: [...built.files.values()].reduce(
        (total, buffer) => total + buffer.length,
        0,
      ),
    };
  } catch (error) {
    if (fs.existsSync(temporaryDirectory)) {
      removeManagedDirectory(
        temporaryDirectory,
        parentDirectory,
        '.gayax-active-interior-scatter.tmp-',
      );
    }
    if (installedOutput && fs.existsSync(resolvedOutputRoot)) {
      removeManagedDirectory(
        resolvedOutputRoot,
        parentDirectory,
        path.basename(resolvedOutputRoot),
      );
    }
    if (movedExistingToBackup) {
      if (fs.existsSync(resolvedOutputRoot)) {
        removeManagedDirectory(
          resolvedOutputRoot,
          parentDirectory,
          path.basename(resolvedOutputRoot),
        );
      }
      fs.renameSync(backupDirectory, resolvedOutputRoot);
    }
    throw error;
  }
}

export function formatRfW065ImportSummary(result) {
  const { report } = result;
  return [
    '[rf-w065] imported',
    `output=${path
      .relative(process.cwd(), result.outputRoot)
      .replaceAll('\\', '/')}`,
    `status=${report.status}`,
    `files=${result.fileCount}`,
    `rows=${report.summary.targetType4Rows}`,
    `models=${report.summary.targetModels}`,
    `newModels=${report.summary.newModels}`,
    `textureSlots=${report.summary.serializedTextureSlots}`,
    `uniqueDds=${report.summary.uniqueDdsReferences}`,
    `reportSha256=${result.reportSha256}`,
    '',
  ].join('\n');
}

export function runRfW065Importer(
  argv = process.argv.slice(2),
  { cwd = process.cwd() } = {},
) {
  const options = parseRfW065ImportArgs(argv, { cwd });
  if (options.help) {
    return {
      exitCode: 0,
      stdout: helpText(),
      stderr: '',
      result: null,
    };
  }
  try {
    const result = writeRfW065ActiveInteriorScatter(options);
    return {
      exitCode: 0,
      stdout: formatRfW065ImportSummary(result),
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
  const result = runRfW065Importer(argv);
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

export {
  RF_W065_PATHS,
  defaultRepoRoot,
  defaultWebRoot,
};
