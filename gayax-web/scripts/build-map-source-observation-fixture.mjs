#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.dirname(projectRoot);

export const FIXTURE_RELATIVE_ROOT =
  'gayax-web/fixtures/map-source-observation-v1';
export const SNAPSHOT_INDEX_NAME = 'snapshot-index.json';
export const FIXED_TIMESTAMP = '2026-12-20T00:00:00.000Z';
export const ORIGIN_COMMITS = Object.freeze({
  E137: '14cc7f5d45906be6f2917933a731c793da4af3aa',
  E140: '2b4f23c57035ffe3d96376ea16e0258bde7a025e',
  E140_RENDERER: '9a8c9191abb68af9907a746afe6a359b5b4eabb1',
  E183: 'bd43aeea42dd7b2623fa223e58b53b2dd3a4922e',
});

export const E137_WORKSPACE_SOURCE_PATHS = Object.freeze([
  'gayax-web/src/map-zone-authority.js',
  'gayax-web/src/client-map.js',
  'gayax-web/src/reference.js',
  'gayax-web/src/server.js',
  'gayax-web/src/travel-network.js',
  'gayax-web/src/worlds.js',
  'gayax-web/public/app.js',
  'gayax-web/public/game-app.js',
  'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
  'gayax-web/scripts/verify-rf-w020-portal-transaction.mjs',
  'gayax-web/scripts/audit-zone-authority-drift.mjs',
]);

const E137_EXTRA_PRODUCTION_PATHS = Object.freeze([
  'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
  'gayax-web/scripts/verify-rf-w020-portal-transaction.mjs',
  'gayax-web/scripts/audit-zone-authority-drift.mjs',
]);

export const E140_SOURCE_SPECS = Object.freeze([
  Object.freeze({
    logicalPath: 'gayax-web/src/client-map.js',
    originCommit: ORIGIN_COMMITS.E140,
  }),
  Object.freeze({
    logicalPath: 'gayax-web/src/map-zone-authority.js',
    originCommit: ORIGIN_COMMITS.E140,
  }),
  Object.freeze({
    logicalPath: 'gayax-web/src/environment-assets.js',
    originCommit: ORIGIN_COMMITS.E140,
  }),
  Object.freeze({
    logicalPath: 'gayax-web/src/environment-layout.js',
    originCommit: ORIGIN_COMMITS.E140,
  }),
  Object.freeze({
    logicalPath: 'gayax-web/src/client-detail.js',
    originCommit: ORIGIN_COMMITS.E140,
  }),
  Object.freeze({
    logicalPath: 'gayax-web/src/worlds.js',
    originCommit: ORIGIN_COMMITS.E140,
  }),
  Object.freeze({
    logicalPath: 'gayax-web/public/world-renderer.js',
    originCommit: ORIGIN_COMMITS.E140_RENDERER,
  }),
  Object.freeze({
    logicalPath: 'gayax-web/public/zone-map-ux.js',
    originCommit: ORIGIN_COMMITS.E140,
  }),
  Object.freeze({
    logicalPath: 'gayax-web/scripts/map-seam-qa.mjs',
    originCommit: ORIGIN_COMMITS.E140,
  }),
]);

export const E183_SOURCE_PATHS = Object.freeze([
  'gayax-web/src/map-zone-authority.js',
]);

const LEGACY_E140_OBSERVATION_ARTIFACT = path.join(
  projectRoot,
  'output',
  'reverse-e140-499-410-authority-composition-seam-closure',
  'authority-composition-matrix.json',
);
const E140_OBSERVATION_RELATIVE_PATH =
  'observations/e140-current-web-v1.json';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const lineCount = (text) => (
  text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length
);

function runGit(args) {
  return execFileSync(
    'git',
    ['-c', `safe.directory=${repoRoot.replaceAll('\\', '/')}`, ...args],
    {
      cwd: repoRoot,
      maxBuffer: 32 * 1024 * 1024,
    },
  );
}

function gitShow(originCommit, logicalPath) {
  return runGit(['show', `${originCommit}:${logicalPath}`]);
}

function listProductionSourcePaths() {
  const listing = runGit([
    'ls-tree',
    '-r',
    '--name-only',
    '-z',
    ORIGIN_COMMITS.E137,
    '--',
    'gayax-web/src',
    'gayax-web/public',
  ]).toString('utf8');
  const production = listing
    .split('\0')
    .filter((logicalPath) => /\.(?:js|mjs)$/u.test(logicalPath));
  const all = [
    ...production,
    ...E137_EXTRA_PRODUCTION_PATHS,
  ].sort((left, right) => (
    left < right ? -1 : left > right ? 1 : 0
  ));
  return {
    productionSourcePaths: production.sort((left, right) => (
      left < right ? -1 : left > right ? 1 : 0
    )),
    sourcePaths: all,
  };
}

function buildSourceEntry({
  section,
  logicalPath,
  originCommit,
  roles,
}) {
  const buffer = gitShow(originCommit, logicalPath);
  const text = buffer.toString('utf8');
  return {
    entry: {
      logicalPath,
      fixturePath: `source/${section}/${logicalPath}`,
      originCommit,
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
      roles,
    },
    buffer,
  };
}

function loadObservation() {
  const destination = path.join(
    projectRoot,
    'fixtures',
    'map-source-observation-v1',
    ...E140_OBSERVATION_RELATIVE_PATH.split('/'),
  );
  if (fs.existsSync(destination)) {
    const buffer = fs.readFileSync(destination);
    const parsed = JSON.parse(buffer.toString('utf8'));
    return { buffer, parsed };
  }
  if (!fs.existsSync(LEGACY_E140_OBSERVATION_ARTIFACT)) {
    throw new Error(
      `missing legacy E140 observation source: ${LEGACY_E140_OBSERVATION_ARTIFACT}`,
    );
  }
  const legacy = JSON.parse(
    fs.readFileSync(LEGACY_E140_OBSERVATION_ARTIFACT, 'utf8'),
  );
  if (!legacy?.currentWeb || typeof legacy.currentWeb !== 'object') {
    throw new Error('legacy E140 artifact does not contain currentWeb');
  }
  const parsed = legacy.currentWeb;
  const buffer = Buffer.from(stableJson(parsed), 'utf8');
  return { buffer, parsed };
}

export function buildFixture() {
  const e137 = listProductionSourcePaths();
  const sourceSnapshotSet = new Set(E137_WORKSPACE_SOURCE_PATHS);
  const productionSet = new Set(e137.productionSourcePaths);
  const e137Built = e137.sourcePaths.map((logicalPath) => (
    buildSourceEntry({
      section: 'e137',
      logicalPath,
      originCommit: ORIGIN_COMMITS.E137,
      roles: [
        ...(sourceSnapshotSet.has(logicalPath)
          ? ['workspace-source-snapshot']
          : []),
        ...(productionSet.has(logicalPath)
          ? ['production-consumer-scan']
          : []),
      ],
    })
  ));
  const e140Built = E140_SOURCE_SPECS.map(({ logicalPath, originCommit }) => (
    buildSourceEntry({
      section: 'e140',
      logicalPath,
      originCommit,
      roles: ['workspace-source-snapshot'],
    })
  ));
  const e183Built = E183_SOURCE_PATHS.map((logicalPath) => (
    buildSourceEntry({
      section: 'e183',
      logicalPath,
      originCommit: ORIGIN_COMMITS.E183,
      roles: ['workspace-source-snapshot'],
    })
  ));
  const observation = loadObservation();
  const e140Observation = {
    logicalPath:
      'gayax-web/output/reverse-e140-499-410-authority-composition-seam-closure/authority-composition-matrix.json#currentWeb',
    fixturePath: E140_OBSERVATION_RELATIVE_PATH,
    originCommit: ORIGIN_COMMITS.E140,
    derivedWithoutReexecutingHistoricalWebModules: true,
    bytes: observation.buffer.length,
    lines: lineCount(observation.buffer.toString('utf8')),
    sha256: sha256(observation.buffer),
  };

  const sourceFiles = [
    ...e137Built.map((entry) => entry.entry),
    ...e140Built.map((entry) => entry.entry),
    ...e183Built.map((entry) => entry.entry),
    e140Observation,
  ].map((entry) => entry.fixturePath);

  const index = {
    schema: 'gayax.rf-w073.historical-map-source-snapshot.v1',
    schemaVersion: 1,
    fixtureIdentifier: 'map-source-observation-v1',
    evidenceId: 'RF-W073',
    generatedAt: FIXED_TIMESTAMP,
    snapshotScope: 'historical-frozen-for-E137-E140-E183',
    supersededBy:
      'RF-W073 runtime authority and metadata correction without historical rewriting',
    currentSourceDriftDoesNotInvalidateHistory: true,
    staticOnly: true,
    runtimeClaim: false,
    originCommits: { ...ORIGIN_COMMITS },
    exactFileSet: [
      SNAPSHOT_INDEX_NAME,
      ...sourceFiles,
    ].sort((left, right) => (
      left < right ? -1 : left > right ? 1 : 0
    )),
    fileCount: sourceFiles.length + 1,
    e137: {
      originCommit: ORIGIN_COMMITS.E137,
      workspaceSourceSnapshotPaths: [...E137_WORKSPACE_SOURCE_PATHS],
      productionSourcePaths: [...e137.productionSourcePaths],
      sourceFileCount: e137Built.length,
      productionFileCount: e137.productionSourcePaths.length,
      workspaceSourceCount: E137_WORKSPACE_SOURCE_PATHS.length,
      sources: e137Built.map((entry) => entry.entry),
    },
    e140: {
      originCommit: ORIGIN_COMMITS.E140,
      rendererOriginCommit: ORIGIN_COMMITS.E140_RENDERER,
      sourceFileCount: e140Built.length,
      sources: e140Built.map((entry) => entry.entry),
      currentWebObservation: e140Observation,
    },
    e183: {
      originCommit: ORIGIN_COMMITS.E183,
      sourceFileCount: e183Built.length,
      sources: e183Built.map((entry) => entry.entry),
    },
  };
  const buffers = new Map();
  for (const entry of [
    ...e137Built,
    ...e140Built,
    ...e183Built,
  ]) {
    buffers.set(entry.entry.fixturePath, entry.buffer);
  }
  buffers.set(E140_OBSERVATION_RELATIVE_PATH, observation.buffer);
  buffers.set(SNAPSHOT_INDEX_NAME, Buffer.from(stableJson(index), 'utf8'));
  return { index, buffers };
}

function main() {
  const args = process.argv.slice(2);
  const verifyOnly = args.length === 1 && args[0] === '--verify';
  if (args.length > 0 && !verifyOnly) {
    throw new Error(`unsupported arguments: ${args.join(' ')}`);
  }
  const fixtureRoot = path.join(
    projectRoot,
    'fixtures',
    'map-source-observation-v1',
  );
  const built = buildFixture();
  if (!verifyOnly) {
    for (const [relativePath, buffer] of built.buffers) {
      const destination = path.join(
        fixtureRoot,
        ...relativePath.split('/'),
      );
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, buffer);
    }
  }
  const mismatches = [];
  for (const [relativePath, expected] of built.buffers) {
    const destination = path.join(fixtureRoot, ...relativePath.split('/'));
    let actual = null;
    try {
      actual = fs.readFileSync(destination);
    } catch {
      mismatches.push({ path: relativePath, code: 'missing' });
      continue;
    }
    if (!actual.equals(expected)) {
      mismatches.push({
        path: relativePath,
        code: 'mismatch',
        actualBytes: actual.length,
        expectedBytes: expected.length,
        actualSha256: sha256(actual),
        expectedSha256: sha256(expected),
      });
    }
  }
  if (mismatches.length > 0) {
    throw new Error(JSON.stringify(mismatches, null, 2));
  }
  const indexBuffer = built.buffers.get(SNAPSHOT_INDEX_NAME);
  process.stdout.write(stableJson({
    mode: verifyOnly ? 'verify' : 'write-and-verify',
    fixture: FIXTURE_RELATIVE_ROOT,
    fileCount: built.buffers.size,
    e137SourceFileCount: built.index.e137.sourceFileCount,
    e137ProductionFileCount: built.index.e137.productionFileCount,
    e140SourceFileCount: built.index.e140.sourceFileCount,
    e183SourceFileCount: built.index.e183.sourceFileCount,
    indexBytes: indexBuffer.length,
    indexLines: lineCount(indexBuffer.toString('utf8')),
    indexSha256: sha256(indexBuffer),
  }));
}

const isDirectExecution = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(scriptPath);
if (isDirectExecution) {
  main();
}
