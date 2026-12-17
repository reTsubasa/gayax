import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const webRoot = path.join(projectRoot, 'gayax-web');
const historicalVersion = '0.2.4';
const expectedHashes = {
  'release-map.json': '160108387fb207d91957f7c854629738c41f840da705204bfd2ef25bc2e69a0f',
  'package.json': '5e939e62859de0b8aea7f2b374ab38b3f5f147f653693e688e8da579b9c8281b',
  'CHANGELOG.md': 'c251749ea50aea9d845ddf8dbfecea11e811aae550d8b1cf5dad95146c1a93f7',
};

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function historicalReleaseMap(source) {
  const releasesArray = source.indexOf('[', source.indexOf('"releases"'));
  const historicalStart = source.indexOf(
    `    {\n      "version": "${historicalVersion}"`,
    releasesArray,
  );
  assert.ok(releasesArray >= 0, 'release map is missing releases[]');
  assert.ok(historicalStart > releasesArray, 'release map is missing v0.2.4');
  return source
    .replace(/"current": "\d+\.\d+\.\d+"/, `"current": "${historicalVersion}"`)
    .slice(0, releasesArray + 1)
    .concat('\n', source.slice(historicalStart));
}

function historicalPackage(source) {
  let replacements = 0;
  const result = source.replace(
    /("version": ")\d+\.\d+\.\d+(")/,
    (_match, prefix, suffix) => {
      replacements += 1;
      return `${prefix}${historicalVersion}${suffix}`;
    },
  );
  assert.equal(replacements, 1, 'package.json must expose one version');
  return result;
}

function historicalPackageLock(source) {
  let replacements = 0;
  const result = source.replace(
    /("version": ")\d+\.\d+\.\d+(")/g,
    (_match, prefix, suffix) => {
      replacements += 1;
      return `${prefix}${historicalVersion}${suffix}`;
    },
  );
  assert.ok(replacements >= 2, 'package-lock.json is missing root versions');
  return result;
}

function historicalChangelog(source) {
  const introEnd = source.indexOf('## [');
  const historicalStart = source.indexOf(`## [${historicalVersion}]`);
  assert.ok(introEnd >= 0 && historicalStart >= introEnd, 'CHANGELOG is missing v0.2.4');
  return source.slice(0, introEnd).concat(source.slice(historicalStart));
}

const historicalFiles = {
  'release-map.json': historicalReleaseMap(
    fs.readFileSync(path.join(webRoot, 'release-map.json'), 'utf8'),
  ),
  'package.json': historicalPackage(
    fs.readFileSync(path.join(webRoot, 'package.json'), 'utf8'),
  ),
  'package-lock.json': historicalPackageLock(
    fs.readFileSync(path.join(webRoot, 'package-lock.json'), 'utf8'),
  ),
  'CHANGELOG.md': historicalChangelog(
    fs.readFileSync(path.join(webRoot, 'CHANGELOG.md'), 'utf8'),
  ),
};

for (const [fileName, expectedHash] of Object.entries(expectedHashes)) {
  assert.equal(
    sha256(historicalFiles[fileName]),
    expectedHash,
    `reconstructed historical ${fileName} does not match E93 input identity`,
  );
}

const releaseMap = JSON.parse(historicalFiles['release-map.json']);
const replayRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e93-replay-'));

try {
  const replayWebRoot = path.join(replayRoot, 'gayax-web');
  for (const [fileName, contents] of Object.entries(historicalFiles)) {
    const target = path.join(replayWebRoot, fileName);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, contents, 'utf8');
  }

  const refs = releaseMap.releases.flatMap((release) =>
    release.changes.flatMap((change) => change.refs ?? []),
  );
  for (const ref of refs) {
    assert.ok(
      typeof ref === 'string'
        && ref.length > 0
        && !path.isAbsolute(ref)
        && !ref.split(/[\\/]/).includes('..'),
      `unsafe release ref: ${ref}`,
    );
    const target = path.join(replayRoot, ref);
    if (!fs.existsSync(target)) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, '');
    }
  }

  const validatorTarget = path.join(
    replayRoot,
    '.github',
    'scripts',
    'verify-release-version.mjs',
  );
  fs.mkdirSync(path.dirname(validatorTarget), { recursive: true });
  fs.copyFileSync(
    path.join(projectRoot, '.github', 'scripts', 'verify-release-version.mjs'),
    validatorTarget,
  );

  const replayScriptTarget = path.join(
    replayWebRoot,
    'scripts',
    'verify-recovery-lease-drill.mjs',
  );
  fs.mkdirSync(path.dirname(replayScriptTarget), { recursive: true });
  fs.copyFileSync(
    path.join(webRoot, 'scripts', 'verify-recovery-lease-drill.mjs'),
    replayScriptTarget,
  );

  const sourceOutput = path.join(
    webRoot,
    'output',
    'reverse-e93-recovery-lease',
  );
  const replayOutput = path.join(
    replayWebRoot,
    'output',
    'reverse-e93-recovery-lease',
  );
  fs.mkdirSync(replayOutput, { recursive: true });
  for (const fileName of fs.readdirSync(sourceOutput)) {
    if (fileName.endsWith('.json')) {
      fs.copyFileSync(
        path.join(sourceOutput, fileName),
        path.join(replayOutput, fileName),
      );
    }
  }

  const result = spawnSync(
    process.execPath,
    [path.relative(replayRoot, replayScriptTarget)],
    {
      cwd: replayRoot,
      env: process.env,
      encoding: 'utf8',
    },
  );
  process.stdout.write(result.stdout ?? '');
  process.stderr.write(result.stderr ?? '');
  assert.equal(
    result.status,
    0,
    `historical E93 replay failed with exit code ${result.status}`,
  );
} finally {
  fs.rmSync(replayRoot, { recursive: true, force: true });
}
