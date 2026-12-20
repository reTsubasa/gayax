import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const moduleRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultRepoRoot = path.dirname(moduleRoot);

export const HISTORICAL_MAP_SOURCE_SNAPSHOT = Object.freeze({
  fixtureIdentifier: 'map-source-observation-v1',
  fixtureRelativeRoot: 'gayax-web/fixtures/map-source-observation-v1',
  indexRelativePath:
    'gayax-web/fixtures/map-source-observation-v1/snapshot-index.json',
  indexBytes: 62_423,
  indexLines: 1_597,
  indexSha256:
    '36710bf941fb8cac9a0778ca152437e44fd7cc6672463b0ba47fa9cdfe602e19',
  originCommits: Object.freeze({
    E137: '14cc7f5d45906be6f2917933a731c793da4af3aa',
    E140: '2b4f23c57035ffe3d96376ea16e0258bde7a025e',
    E140_RENDERER: '9a8c9191abb68af9907a746afe6a359b5b4eabb1',
    E183: 'bd43aeea42dd7b2623fa223e58b53b2dd3a4922e',
  }),
  snapshotScope: 'historical-frozen-for-E137-E140-E183',
  currentSourceDriftDoesNotInvalidateHistory: true,
});

export class HistoricalMapSourceSnapshotError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'HistoricalMapSourceSnapshotError';
    this.code = code;
  }
}

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const lineCount = (text) => (
  text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length
);
const isSafeRelativePath = (relativePath) => (
  typeof relativePath === 'string'
  && relativePath.length > 0
  && !path.isAbsolute(relativePath)
  && !relativePath.includes('\0')
  && !relativePath.split(/[\\/]/u).includes('..')
);
const resolveRelativePath = (rootDirectory, relativePath) => path.resolve(
  rootDirectory,
  ...relativePath.split('/'),
);
const fixtureRelativePath = (relativePath) => (
  relativePath.startsWith('snapshot-index.json')
    ? HISTORICAL_MAP_SOURCE_SNAPSHOT.fixtureRelativeRoot
    : `${HISTORICAL_MAP_SOURCE_SNAPSHOT.fixtureRelativeRoot}/${relativePath}`
);

function fail(code, message) {
  throw new HistoricalMapSourceSnapshotError(code, message);
}

function readFixtureBuffer(
  rootDirectory,
  relativePath,
  { readFile = fs.readFileSync } = {},
) {
  if (!isSafeRelativePath(relativePath)) {
    fail('historical-snapshot-unsafe-path', String(relativePath));
  }
  const absolutePath = resolveRelativePath(rootDirectory, relativePath);
  try {
    return readFile(absolutePath);
  } catch (error) {
    fail(
      'historical-snapshot-missing',
      `${relativePath}: ${error?.code ?? error?.message ?? String(error)}`,
    );
  }
}

function collectFixtureFiles(directory, prefix = '') {
  if (!fs.existsSync(directory)) return [];
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFixtureFiles(absolutePath, relativePath));
    } else {
      files.push(relativePath);
    }
  }
  return files;
}

function validateIndexShape(index, indexRelativePath) {
  if (
    index?.schema !== 'gayax.rf-w073.historical-map-source-snapshot.v1'
    || index?.schemaVersion !== 1
    || index?.fixtureIdentifier
      !== HISTORICAL_MAP_SOURCE_SNAPSHOT.fixtureIdentifier
    || index?.evidenceId !== 'RF-W073'
    || index?.snapshotScope !== HISTORICAL_MAP_SOURCE_SNAPSHOT.snapshotScope
    || index?.currentSourceDriftDoesNotInvalidateHistory !== true
    || index?.staticOnly !== true
    || index?.runtimeClaim !== false
  ) {
    fail(
      'historical-snapshot-index-invalid',
      `${indexRelativePath}: metadata drift`,
    );
  }
  if (
    !Array.isArray(index.exactFileSet)
    || index.exactFileSet.length !== index.fileCount
    || new Set(index.exactFileSet).size !== index.exactFileSet.length
    || index.exactFileSet.some((relativePath) => !isSafeRelativePath(relativePath))
    || !index.exactFileSet.includes('snapshot-index.json')
  ) {
    fail(
      'historical-snapshot-index-invalid',
      `${indexRelativePath}: exactFileSet`,
    );
  }
  for (const [key, commit] of Object.entries(
    HISTORICAL_MAP_SOURCE_SNAPSHOT.originCommits,
  )) {
    if (index?.originCommits?.[key] !== commit) {
      fail(
        'historical-snapshot-index-invalid',
        `${indexRelativePath}: originCommits.${key}`,
      );
    }
  }
  const entries = [
    ...(index?.e137?.sources ?? []),
    ...(index?.e140?.sources ?? []),
    index?.e140?.currentWebObservation,
    ...(index?.e183?.sources ?? []),
  ].filter(Boolean);
  const declaredPaths = entries.map((entry) => entry.fixturePath);
  if (
    new Set(declaredPaths).size !== declaredPaths.length
    || index.e137.sources.length !== index.e137.sourceFileCount
    || index.e140.sources.length !== index.e140.sourceFileCount
    || index.e183.sources.length !== index.e183.sourceFileCount
  ) {
    fail(
      'historical-snapshot-index-invalid',
      `${indexRelativePath}: source counts`,
    );
  }
}

function buildSnapshotReader(rootDirectory) {
  const indexRelativePath = HISTORICAL_MAP_SOURCE_SNAPSHOT.indexRelativePath;
  const indexBuffer = readFixtureBuffer(rootDirectory, indexRelativePath);
  if (
    indexBuffer.length !== HISTORICAL_MAP_SOURCE_SNAPSHOT.indexBytes
    || sha256(indexBuffer) !== HISTORICAL_MAP_SOURCE_SNAPSHOT.indexSha256
  ) {
    fail(
      'historical-snapshot-index-mismatch',
      `${indexRelativePath}: expected ${HISTORICAL_MAP_SOURCE_SNAPSHOT.indexBytes} bytes / ${HISTORICAL_MAP_SOURCE_SNAPSHOT.indexSha256}, got ${indexBuffer.length} bytes / ${sha256(indexBuffer)}`,
    );
  }
  let index;
  try {
    index = JSON.parse(indexBuffer.toString('utf8'));
  } catch (error) {
    fail(
      'historical-snapshot-index-invalid',
      `${indexRelativePath}: ${error.message}`,
    );
  }
  validateIndexShape(index, indexRelativePath);

  const fixtureRoot = resolveRelativePath(
    rootDirectory,
    HISTORICAL_MAP_SOURCE_SNAPSHOT.fixtureRelativeRoot,
  );
  const actualFiles = collectFixtureFiles(fixtureRoot)
    .sort((left, right) => (
      left < right ? -1 : left > right ? 1 : 0
    ));
  const expectedFiles = [...index.exactFileSet]
    .sort((left, right) => (
      left < right ? -1 : left > right ? 1 : 0
    ));
  if (
    actualFiles.length !== expectedFiles.length
    || actualFiles.some((relativePath, indexPosition) => (
      relativePath !== expectedFiles[indexPosition]
    ))
  ) {
    fail(
      'historical-snapshot-file-set-mismatch',
      JSON.stringify({
        missing: expectedFiles.filter((relativePath) => (
          !actualFiles.includes(relativePath)
        )),
        unexpected: actualFiles.filter((relativePath) => (
          !expectedFiles.includes(relativePath)
        )),
      }),
    );
  }

  const entriesByFixturePath = new Map();
  for (const section of ['e137', 'e140', 'e183']) {
    for (const entry of index[section].sources) {
      entriesByFixturePath.set(entry.fixturePath, entry);
    }
  }
  entriesByFixturePath.set(
    index.e140.currentWebObservation.fixturePath,
    index.e140.currentWebObservation,
  );
  const loadedByFixturePath = new Map();
  for (const [fixturePath, entry] of entriesByFixturePath) {
    const relativePath = fixtureRelativePath(fixturePath);
    const buffer = readFixtureBuffer(rootDirectory, relativePath);
    if (
      buffer.length !== entry.bytes
      || sha256(buffer) !== entry.sha256
      || lineCount(buffer.toString('utf8')) !== entry.lines
    ) {
      fail(
        'historical-snapshot-source-mismatch',
        `${relativePath}: expected ${entry.bytes} bytes / ${entry.sha256}, got ${buffer.length} bytes / ${sha256(buffer)}`,
      );
    }
    loadedByFixturePath.set(fixturePath, { entry, buffer });
  }

  const sectionSources = Object.fromEntries(
    ['e137', 'e140', 'e183'].map((section) => [
      section,
      index[section].sources.map((entry) => {
        const loaded = loadedByFixturePath.get(entry.fixturePath);
        return Object.freeze({ ...entry, buffer: loaded.buffer });
      }),
    ]),
  );
  const observationLoaded = loadedByFixturePath.get(
    index.e140.currentWebObservation.fixturePath,
  );
  let observationValue;
  try {
    observationValue = JSON.parse(observationLoaded.buffer.toString('utf8'));
  } catch (error) {
    fail(
      'historical-snapshot-observation-invalid',
      `${observationLoaded.entry.fixturePath}: ${error.message}`,
    );
  }

  return Object.freeze({
    index,
    indexIdentity: Object.freeze({
      fixture: HISTORICAL_MAP_SOURCE_SNAPSHOT.fixtureRelativeRoot,
      path: indexRelativePath,
      bytes: indexBuffer.length,
      lines: lineCount(indexBuffer.toString('utf8')),
      sha256: sha256(indexBuffer),
    }),
    manifestMetadata: Object.freeze({
      fixture: HISTORICAL_MAP_SOURCE_SNAPSHOT.fixtureRelativeRoot,
      indexPath: indexRelativePath,
      indexBytes: indexBuffer.length,
      indexLines: lineCount(indexBuffer.toString('utf8')),
      indexSha256: sha256(indexBuffer),
      snapshotScope: index.snapshotScope,
      supersededBy: index.supersededBy,
      currentSourceDriftDoesNotInvalidateHistory:
        index.currentSourceDriftDoesNotInvalidateHistory,
      originCommits: { ...index.originCommits },
      exactFileCount: index.fileCount,
      sourceFileCount:
        index.e137.sourceFileCount
        + index.e140.sourceFileCount
        + index.e183.sourceFileCount
        + 1,
    }),
    getSources(section) {
      if (!(section in sectionSources)) {
        fail('historical-snapshot-section-missing', String(section));
      }
      return sectionSources[section];
    },
    getSourceMap(section) {
      return new Map(
        this.getSources(section).map((entry) => [entry.logicalPath, entry]),
      );
    },
    getE140CurrentWebObservation() {
      return {
        entry: observationLoaded.entry,
        value: observationValue,
      };
    },
  });
}

export function loadHistoricalMapSourceSnapshot({
  rootDirectory = defaultRepoRoot,
} = {}) {
  const resolvedRoot = path.resolve(rootDirectory);
  return buildSnapshotReader(resolvedRoot);
}
