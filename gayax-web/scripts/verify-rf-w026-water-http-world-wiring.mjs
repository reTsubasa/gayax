#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { createApplication } from '../src/server.js';
import { getWaterAssetManifest } from '../src/water-assets.js';
import { auditWaterRuntimeVisibility } from '../src/water-qa.js';
import {
  WATER_RUNTIME_MODERN_ZONE_IDS,
  WATER_RUNTIME_ROUTES,
} from '../src/water-runtime-assets.js';
import {
  WATER_RUNTIME_WIRED_GATES,
  WATER_RUNTIME_WIRING_BLOCKERS,
  WATER_RUNTIME_WIRING_RESIDUALS,
  WATER_RUNTIME_WIRING_SCHEMA,
  WATER_RUNTIME_WIRING_STATUS,
  WATER_RUNTIME_WORLD_PLACEMENT_SCHEMA,
  WATER_RUNTIME_WORLD_SCENE_SCHEMA,
  createWaterRuntimeWiring,
} from '../src/water-runtime-wiring.js';
import { WORLDS, publicWorld, worldSummary } from '../src/worlds.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const WATER_HTTP_WIRING_CONTRACT_SCHEMA =
  'gayax-rf-w026-water-http-world-wiring-contract-v1';
export const WATER_HTTP_WIRING_RESIDUALS_SCHEMA =
  'gayax-rf-w026-water-http-world-wiring-residuals-v1';
export const WATER_HTTP_WIRING_MANIFEST_SCHEMA =
  'gayax-rf-w026-water-http-world-wiring-manifest-v1';
export const WATER_HTTP_WIRING_TASK = 'RF-W026';
export const WATER_HTTP_WIRING_ISSUE = 96;
export const WATER_HTTP_WIRING_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const WATER_HTTP_WIRING_VERIFICATION_STATUS =
  'loopback-http-and-world-payload-verified-runtime-open';
export const WATER_HTTP_WIRING_CONTRACT_NAME = 'wiring-contract.json';
export const WATER_HTTP_WIRING_RESIDUALS_NAME = 'residuals.json';
export const WATER_HTTP_WIRING_MANIFEST_NAME = 'manifest.json';
export const WATER_HTTP_WIRING_ARTIFACT_NAMES = Object.freeze([
  WATER_HTTP_WIRING_MANIFEST_NAME,
  WATER_HTTP_WIRING_RESIDUALS_NAME,
  WATER_HTTP_WIRING_CONTRACT_NAME,
]);
export const WATER_HTTP_WIRING_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'forward-rf-w026-water-http-world-wiring',
);

const VERIFIER_RELATIVE_PATH =
  'gayax-web/scripts/verify-rf-w026-water-http-world-wiring.mjs';
const TEST_RELATIVE_PATH =
  'gayax-web/test/rf-w026-water-http-world-wiring.test.js';
const PUBLIC_VERSION_BASELINE = '0.4.1';
const PRE_MAPPED_VERSION = '0.4.1';
const PRE_MAPPED_CHANGE = 'V041-01';
const MANIFEST_SCHEMA = 'gayax-rf-w025-water-runtime-assets-v1-manifest';
const EXPECTED_MODERN_ZONE_IDS = Object.freeze([
  199,
  299,
  399,
  410,
  499,
  599,
]);
const EXPECTED_BLOCKERS = Object.freeze([
  'renderer-fetch-and-draw',
  'realtime-water-state',
]);
const EXPECTED_WIRED_GATES = Object.freeze([
  'server-http-route',
  'world-payload',
]);
const EXPECTED_API_ROUTES = Object.freeze([
  '/api/water-assets/manifest',
  '/api/water-assets/zones/:zoneId',
  '/api/water-assets/scenes/:nifId.json',
  '/api/water-assets/nifs/:nifId.nif',
  '/api/water-assets/textures/:fileName',
]);
const EXPECTED_RESIDUAL_IDS = Object.freeze([
  'RF-W026-R01',
  'RF-W026-R02',
  'RF-W026-R03',
  'RF-W026-R04',
  'RF-W026-R05',
  'RF-W026-R06',
]);
const E133_MANIFEST_PATH =
  'gayax-web/output/reverse-e133-water-runtime-gap/manifest.json';
const E133_IMPLEMENTATION_CONTRACT_PATH =
  'gayax-web/output/reverse-e133-water-runtime-gap/implementation-contract.json';
const E133_RUNTIME_CONTRACT_PATH =
  'gayax-web/output/reverse-e133-water-runtime-gap/water-runtime-contract.json';
const E133_BASELINE_CORE_PATHS = Object.freeze([
  'gayax-web/src/server.js',
  'gayax-web/src/worlds.js',
  'gayax-web/src/realtime.js',
  'gayax-web/public/world-renderer.js',
  'gayax-web/public/game-app.js',
  'gayax-web/src/water-assets.js',
  'gayax-web/src/water-placement.js',
  'gayax-web/src/water-qa.js',
]);
const EXPECTED_CHANGED_BASELINE_PATHS = Object.freeze([
  'gayax-web/src/server.js',
  'gayax-web/src/worlds.js',
]);
const EXPECTED_UNCHANGED_BASELINE_PATHS = Object.freeze([
  'gayax-web/src/realtime.js',
  'gayax-web/public/world-renderer.js',
  'gayax-web/public/game-app.js',
  'gayax-web/src/water-assets.js',
  'gayax-web/src/water-placement.js',
  'gayax-web/src/water-qa.js',
]);
const CANONICAL_DATA_PATHS = Object.freeze([
  'gayax-web/imports/gayax-content.json',
  'gayax-web/imports/gayax-client-map.json',
  'gayax-web/imports/gayax-patrol-nodes.json',
]);
const PUBLIC_CONSUMER_PATTERN =
  /\/api\/water-assets|waterScene|waterPlacement|waterRuntime|waterMesh|waterProgram|waterMaterial|drawWater|renderWater/giu;
const REALTIME_CONSUMER_PATTERN =
  /waterBodies|waterEntities|waterHeight|swimming/giu;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function stableJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function jsonValue(value) {
  if (value === undefined) return null;
  return JSON.parse(JSON.stringify(value));
}

function lineCount(text) {
  if (text.length === 0) return 0;
  return text.split('\n').length;
}

function readRepoFile(logicalPath) {
  return fs.readFileSync(path.join(repoRoot, logicalPath));
}

function readWebFile(relativePath) {
  return fs.readFileSync(path.join(webRoot, relativePath));
}

function readWebJson(relativePath) {
  return JSON.parse(readWebFile(relativePath).toString('utf8'));
}

function fileIdentity(logicalPath, { text = true } = {}) {
  const buffer = readRepoFile(logicalPath);
  return {
    logicalPath,
    bytes: buffer.length,
    lines: text ? lineCount(buffer.toString('utf8')) : null,
    sha256: sha256(buffer),
  };
}

function outputEntryManifest(fileName, bytes) {
  const text = bytes.toString('utf8');
  return {
    fileName,
    bytes: bytes.length,
    lines: lineCount(text),
    sha256: sha256(bytes),
  };
}

function createRecorder() {
  const assertions = [];
  const seenIds = new Set();
  return {
    add(id, actual, expected) {
      if (seenIds.has(id)) {
        throw new Error(`duplicate RF-W026 assertion id: ${id}`);
      }
      seenIds.add(id);
      const normalizedActual = jsonValue(actual);
      const normalizedExpected = jsonValue(expected);
      assertions.push({
        id,
        passed: isDeepStrictEqual(normalizedActual, normalizedExpected),
        actual: normalizedActual,
        expected: normalizedExpected,
      });
    },
    list() {
      return assertions;
    },
  };
}

function parseJsonBuffer(buffer) {
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch {
    return null;
  }
}

function selectHeaders(headers) {
  return {
    contentType: headers['content-type'] ?? null,
    contentLength: headers['content-length'] === undefined
      ? null
      : Number(headers['content-length']),
    cacheControl: headers['cache-control'] ?? null,
    xContentTypeOptions: headers['x-content-type-options'] ?? null,
    allow: headers.allow ?? null,
  };
}

function compactHttpResponse(response) {
  return {
    status: response.status,
    headers: selectHeaders(response.headers),
    bodyBytes: response.body.length,
    sha256: sha256(response.body),
  };
}

function requestHttp(
  agent,
  port,
  requestPath,
  { method = 'GET', headers = {}, body = null } = {},
) {
  const bodyBuffer = body === null
    ? null
    : (Buffer.isBuffer(body) ? body : Buffer.from(body, 'utf8'));
  const requestHeaders = { ...headers };
  if (bodyBuffer) {
    requestHeaders['Content-Length'] = bodyBuffer.length;
  }
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        host: '127.0.0.1',
        port,
        path: requestPath,
        method,
        headers: requestHeaders,
        agent,
      },
      (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          resolve({
            status: response.statusCode ?? 0,
            headers: response.headers,
            body: Buffer.concat(chunks),
          });
        });
      },
    );
    request.on('error', reject);
    if (bodyBuffer) request.write(bodyBuffer);
    request.end();
  });
}

function numericSort(left, right) {
  return Number(left) - Number(right);
}

function selectRuntimeState(runtime) {
  return {
    status: runtime.status,
    boundary: runtime.boundary,
    archivedNifCount: runtime.archivedNifCount,
    httpExposed: runtime.httpExposed,
    httpExposedCount: runtime.httpExposedCount,
    worldPayloadWired: runtime.worldPayloadWired,
    worldPayloadCount: runtime.worldPayloadCount,
    rendererWired: runtime.rendererWired,
    rendererVisibleCount: runtime.rendererVisibleCount,
    realtimeWaterWired: runtime.realtimeWaterWired,
    runtimeVisible: runtime.runtimeVisible,
    runtimeVisibleCount: runtime.runtimeVisibleCount,
    runtimeBlockerCount: runtime.runtimeBlockerCount,
    blockers: runtime.blockers,
    wiredGates: runtime.wiredGates,
    unresolvedGates: runtime.unresolvedGates,
    contractChecks: runtime.contractChecks,
    runtimeIntegration: runtime.runtimeIntegration,
  };
}

function selectWiringState(wiring) {
  return {
    schema: wiring.schema,
    schemaVersion: wiring.schemaVersion,
    status: wiring.status,
    apiPrefix: wiring.apiPrefix,
    routeCount: wiring.routeCount,
    expectedApiRoutes: wiring.expectedApiRoutes,
    httpExposed: wiring.httpExposed,
    httpExposedCount: wiring.httpExposedCount,
    worldPayloadWired: wiring.worldPayloadWired,
    worldPayloadCount: wiring.worldPayloadCount,
    rendererWired: wiring.rendererWired,
    rendererVisibleCount: wiring.rendererVisibleCount,
    realtimeWaterWired: wiring.realtimeWaterWired,
    runtimeVisible: wiring.runtimeVisible,
    runtimeVisibleCount: wiring.runtimeVisibleCount,
    runtimeBlockerCount: wiring.runtimeBlockerCount,
    wiredGates: wiring.wiredGates,
    blockers: wiring.blockers,
  };
}

function selectWorldRuntimeState(runtime) {
  return {
    schema: runtime.schema,
    schemaVersion: runtime.schemaVersion,
    status: runtime.status,
    archivedNifCount: runtime.archivedNifCount,
    httpExposed: runtime.httpExposed,
    httpExposedCount: runtime.httpExposedCount,
    worldPayloadWired: runtime.worldPayloadWired,
    worldPayloadCount: runtime.worldPayloadCount,
    rendererWired: runtime.rendererWired,
    rendererVisibleCount: runtime.rendererVisibleCount,
    realtimeWaterWired: runtime.realtimeWaterWired,
    collisionWired: runtime.collisionWired,
    swimmingWired: runtime.swimmingWired,
    serverWaterEntities: runtime.serverWaterEntities,
    runtimeVisible: runtime.runtimeVisible,
    runtimeVisibleCount: runtime.runtimeVisibleCount,
    runtimeBlockerCount: runtime.runtimeBlockerCount,
    blockers: runtime.blockers,
  };
}

function expectedRuntimeState() {
  return {
    status: WATER_RUNTIME_WIRING_STATUS,
    boundary:
      'whitelist HTTP routes and explicit world payload are wired; renderer fetch/decode/draw, realtime water state, collision and swimming remain unwired, so runtimeVisible stays 0/27',
    archivedNifCount: 27,
    httpExposed: true,
    httpExposedCount: 27,
    worldPayloadWired: true,
    worldPayloadCount: 27,
    rendererWired: false,
    rendererVisibleCount: 0,
    realtimeWaterWired: false,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    runtimeBlockerCount: 27,
    blockers: [...EXPECTED_BLOCKERS],
    wiredGates: [...EXPECTED_WIRED_GATES],
    unresolvedGates: [...EXPECTED_BLOCKERS],
    contractChecks: {
      serverRouteWired: true,
      worldPayloadWired: true,
      rendererWired: false,
      realtimeWaterWired: false,
    },
    runtimeIntegration: {
      rendererWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
    },
  };
}

function expectedWiringState() {
  return {
    schema: WATER_RUNTIME_WIRING_SCHEMA,
    schemaVersion: 1,
    status: WATER_RUNTIME_WIRING_STATUS,
    apiPrefix: '/api/water-assets',
    routeCount: 5,
    expectedApiRoutes: [...EXPECTED_API_ROUTES],
    httpExposed: true,
    httpExposedCount: 27,
    worldPayloadWired: true,
    worldPayloadCount: 27,
    rendererWired: false,
    rendererVisibleCount: 0,
    realtimeWaterWired: false,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    runtimeBlockerCount: 27,
    wiredGates: [...EXPECTED_WIRED_GATES],
    blockers: [...EXPECTED_BLOCKERS],
  };
}

function expectedWorldRuntimeState() {
  return {
    schema: WATER_RUNTIME_WIRING_SCHEMA,
    schemaVersion: 1,
    status: WATER_RUNTIME_WIRING_STATUS,
    archivedNifCount: 27,
    httpExposed: true,
    httpExposedCount: 27,
    worldPayloadWired: true,
    worldPayloadCount: 27,
    rendererWired: false,
    rendererVisibleCount: 0,
    realtimeWaterWired: false,
    collisionWired: false,
    swimmingWired: false,
    serverWaterEntities: false,
    runtimeVisible: false,
    runtimeVisibleCount: 0,
    runtimeBlockerCount: 27,
    blockers: [...EXPECTED_BLOCKERS],
  };
}

function collectVersionAudit(recorder) {
  const packageJson = readWebJson('package.json');
  const packageLock = readWebJson('package-lock.json');
  const releaseMap = readWebJson('release-map.json');
  const releaseMapText = readWebFile('release-map.json').toString('utf8');
  const changelogText = readWebFile('CHANGELOG.md').toString('utf8');
  const currentRelease = releaseMap.releases.find(
    (release) => release.version === releaseMap.current,
  );
  const currentChangeIds = currentRelease?.changes?.map((change) => change.id)
    ?? [];
  const preMappedVersionInReleaseMap =
    releaseMapText.includes(PRE_MAPPED_VERSION);
  const preMappedChangeInReleaseMap =
    releaseMapText.includes(PRE_MAPPED_CHANGE);
  const preMappedVersionInChangelog =
    changelogText.includes(`## [${PRE_MAPPED_VERSION}]`);
  const preMappedChangeInChangelog =
    changelogText.includes(PRE_MAPPED_CHANGE);
  const audit = {
    publicVersionBaseline: PUBLIC_VERSION_BASELINE,
    observed: {
      packageJson: packageJson.version,
      packageLock: packageLock.version,
      packageLockRoot: packageLock.packages?.['']?.version ?? null,
      releaseMapCurrent: releaseMap.current,
      currentReleaseVersion: currentRelease?.version ?? null,
    },
    currentReleaseChangeIds: currentChangeIds,
    preMapping: {
      version: PRE_MAPPED_VERSION,
      change: PRE_MAPPED_CHANGE,
      appliedToPublicVersionFiles: true,
      releaseMapContainsVersion: preMappedVersionInReleaseMap,
      releaseMapContainsChange: preMappedChangeInReleaseMap,
      changelogContainsVersion: preMappedVersionInChangelog,
      changelogContainsChange: preMappedChangeInChangelog,
      policy:
        'RF-W026 integrated as V041-01; public version and release indexes are owned by the main agent',
    },
  };
  recorder.add('version.packageJson', packageJson.version, PUBLIC_VERSION_BASELINE);
  recorder.add('version.packageLock', packageLock.version, PUBLIC_VERSION_BASELINE);
  recorder.add(
    'version.packageLockRoot',
    packageLock.packages?.['']?.version ?? null,
    PUBLIC_VERSION_BASELINE,
  );
  recorder.add('version.releaseMapCurrent', releaseMap.current, PUBLIC_VERSION_BASELINE);
  recorder.add(
    'version.currentReleaseVersion',
    currentRelease?.version ?? null,
    PUBLIC_VERSION_BASELINE,
  );
  recorder.add(
    'version.currentReleaseChangeIds',
    currentChangeIds,
    ['V041-01', 'V041-02'],
  );
  recorder.add(
    'version.preMappedVersionInReleaseMap',
    preMappedVersionInReleaseMap,
    true,
  );
  recorder.add(
    'version.preMappedChangeInReleaseMap',
    preMappedChangeInReleaseMap,
    true,
  );
  recorder.add(
    'version.preMappedVersionInChangelog',
    preMappedVersionInChangelog,
    true,
  );
  recorder.add(
    'version.preMappedChangeInChangelog',
    preMappedChangeInChangelog,
    true,
  );
  recorder.add(
    'version.preMapMetadata',
    {
      version: audit.preMapping.version,
      change: audit.preMapping.change,
      appliedToPublicVersionFiles: audit.preMapping.appliedToPublicVersionFiles,
    },
    {
      version: PRE_MAPPED_VERSION,
      change: PRE_MAPPED_CHANGE,
      appliedToPublicVersionFiles: true,
    },
  );
  return audit;
}

function collectHistoricalAudit(recorder) {
  const manifest = JSON.parse(
    readRepoFile(E133_MANIFEST_PATH).toString('utf8'),
  );
  const implementationContract = JSON.parse(
    readRepoFile(E133_IMPLEMENTATION_CONTRACT_PATH).toString('utf8'),
  );
  const runtimeContract = JSON.parse(
    readRepoFile(E133_RUNTIME_CONTRACT_PATH).toString('utf8'),
  );
  const outputMismatches = [];
  for (const output of Object.values(manifest.outputs)) {
    const identity = fileIdentity(output.path);
    if (identity.bytes !== output.bytes || identity.sha256 !== output.sha256) {
      outputMismatches.push({
        path: output.path,
        expectedBytes: output.bytes,
        actualBytes: identity.bytes,
        expectedSha256: output.sha256,
        actualSha256: identity.sha256,
      });
    }
  }
  const baselineComparisons = E133_BASELINE_CORE_PATHS.map((logicalPath) => {
    const baseline = manifest.workspaceInputs?.[logicalPath] ?? null;
    const current = fileIdentity(logicalPath);
    const expectedChanged = EXPECTED_CHANGED_BASELINE_PATHS.includes(logicalPath);
    return {
      logicalPath,
      baselineBytes: baseline?.bytes ?? null,
      baselineSha256: baseline?.sha256 ?? null,
      currentBytes: current.bytes,
      currentSha256: current.sha256,
      changed: baseline?.sha256 !== current.sha256,
      expectedChanged,
      matchesExpectation: (baseline?.sha256 !== current.sha256) === expectedChanged,
    };
  });
  const frozenContractChecks = runtimeContract.webRuntime?.contractChecks ?? null;
  const audit = {
    e133ManifestIdentity: fileIdentity(E133_MANIFEST_PATH),
    e133ImplementationContractIdentity: fileIdentity(
      E133_IMPLEMENTATION_CONTRACT_PATH,
    ),
    e133RuntimeContractIdentity: fileIdentity(E133_RUNTIME_CONTRACT_PATH),
    outputCount: Object.keys(manifest.outputs ?? {}).length,
    outputMismatches,
    w019R06StaysOpen: manifest.w019R06StaysOpen,
    ledgerObservation: implementationContract.ledgerObservation,
    frozenRuntimeContractChecks: frozenContractChecks,
    frozenRuntimeDerived: runtimeContract.webRuntime?.derived ?? null,
    baselineComparisons,
    replayPolicy: {
      historicalArtifactsRewrittenByThisVerifier: false,
      currentSourcesExpectedToDifferFromE133DormantProbes: true,
      e133VerifierReplayAgainstCurrentSources: 'expected-fail-probe-and-blocker-snapshot',
      authoritativeCurrentVerifier: VERIFIER_RELATIVE_PATH,
    },
  };
  recorder.add('historical.e133.outputCount', audit.outputCount, 5);
  recorder.add('historical.e133.outputMismatches', outputMismatches, []);
  recorder.add('historical.e133.w019R06StaysOpen', manifest.w019R06StaysOpen, true);
  recorder.add(
    'historical.e133.ledgerObservation',
    {
      residualId: audit.ledgerObservation?.residualId ?? null,
      status: audit.ledgerObservation?.status ?? null,
      modifiedByE133: audit.ledgerObservation?.modifiedByE133 ?? null,
      ledgerStatusEffect: audit.ledgerObservation?.ledgerStatusEffect ?? null,
      doesNotChangeW019OpenStatus:
        audit.ledgerObservation?.doesNotChangeW019OpenStatus ?? null,
    },
    {
      residualId: 'W019-R06',
      status: 'open',
      modifiedByE133: false,
      ledgerStatusEffect: 'none',
      doesNotChangeW019OpenStatus: true,
    },
  );
  recorder.add(
    'historical.e133.frozenRuntimeContractChecks',
    frozenContractChecks,
    {
      serverRoute: false,
      serverImport: false,
      worldPayload: false,
      worldImport: false,
      rendererApi: false,
      clientFetch: false,
      realtimeWater: false,
    },
  );
  recorder.add(
    'historical.e133.frozenRuntimeDerived',
    audit.frozenRuntimeDerived,
    {
      httpExposed: false,
      worldPayloadWired: false,
      rendererWired: false,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: 27,
    },
  );
  recorder.add(
    'historical.baseline.changedPaths',
    baselineComparisons
      .filter((entry) => entry.changed)
      .map((entry) => entry.logicalPath),
    [...EXPECTED_CHANGED_BASELINE_PATHS],
  );
  recorder.add(
    'historical.baseline.unchangedBoundaryPaths',
    baselineComparisons
      .filter((entry) => !entry.changed)
      .map((entry) => entry.logicalPath)
      .filter((logicalPath) => (
        EXPECTED_UNCHANGED_BASELINE_PATHS.includes(logicalPath)
      )),
    [...EXPECTED_UNCHANGED_BASELINE_PATHS],
  );
  recorder.add(
    'historical.baseline.allMatchExpectation',
    baselineComparisons.every((entry) => entry.matchesExpectation),
    true,
  );
  return audit;
}

function readTextTree(directory, extensions) {
  const entries = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      entries.push(...readTextTree(absolutePath, extensions));
    } else if (entry.isFile() && extensions.includes(path.extname(entry.name))) {
      entries.push(absolutePath);
    }
  }
  return entries.sort();
}

function collectMatches(directory, extensions, pattern) {
  const matches = [];
  for (const absolutePath of readTextTree(directory, extensions)) {
    const text = fs.readFileSync(absolutePath, 'utf8');
    const found = [...new Set(text.match(pattern) ?? [])].sort();
    if (found.length > 0) {
      matches.push({
        logicalPath: `gayax-web/${path.relative(webRoot, absolutePath).replaceAll('\\', '/')}`,
        matches: found,
      });
    }
  }
  return matches;
}

function collectSourceAudit(recorder, metadata) {
  const runtimeSourcePaths = {
    server: 'gayax-web/src/server.js',
    worlds: 'gayax-web/src/worlds.js',
    renderer: 'gayax-web/public/world-renderer.js',
    gameApp: 'gayax-web/public/game-app.js',
    realtime: 'gayax-web/src/realtime.js',
  };
  const runtimeSources = Object.fromEntries(
    Object.entries(runtimeSourcePaths).map(([key, logicalPath]) => [
      key,
      readRepoFile(logicalPath).toString('utf8'),
    ]),
  );
  const visibility = auditWaterRuntimeVisibility({
    metadata,
    runtimeSources,
    placementPlan: metadata.placementPlan,
  });
  const serverImportsWiring =
    /from\s+['"]\.\/water-runtime-wiring\.js['"]/u.test(runtimeSources.server);
  const worldsImportsWiring =
    /from\s+['"]\.\/water-runtime-wiring\.js['"]/u.test(runtimeSources.worlds);
  const publicConsumerMatches = collectMatches(
    path.join(webRoot, 'public'),
    ['.js', '.html'],
    PUBLIC_CONSUMER_PATTERN,
  );
  const realtimeConsumerMatches = collectMatches(
    path.join(webRoot, 'src'),
    ['.js'],
    REALTIME_CONSUMER_PATTERN,
  ).filter((entry) => entry.logicalPath === 'gayax-web/src/realtime.js');
  const expectedChecks = {
    serverRoute: true,
    serverImport: true,
    worldPayload: true,
    worldImport: true,
    rendererApi: false,
    clientFetch: false,
    realtimeWater: false,
  };
  const audit = {
    runtimeSourcePaths,
    runtimeSourcePins: Object.fromEntries(
      Object.entries(runtimeSourcePaths).map(([key, logicalPath]) => [
        key,
        fileIdentity(logicalPath),
      ]),
    ),
    contractChecks: visibility.contractChecks,
    expectedApiRoutes: visibility.expectedApiRoutes,
    counts: {
      archivedCount: visibility.archivedCount,
      scenesAvailable: visibility.scenesAvailable,
      httpExposedCount: visibility.httpExposedCount,
      worldPayloadCount: visibility.worldPayloadCount,
      rendererVisibleCount: visibility.rendererVisibleCount,
      runtimeVisibleCount: visibility.runtimeVisibleCount,
    },
    runtimeFlags: visibility.runtimeFlags,
    assetVisibility: visibility.assetVisibility,
    serverImportsWiring,
    worldsImportsWiring,
    publicConsumerMatches,
    realtimeConsumerMatches,
  };
  recorder.add('source.contractChecks', visibility.contractChecks, expectedChecks);
  recorder.add(
    'source.expectedApiRoutes',
    visibility.expectedApiRoutes,
    [...EXPECTED_API_ROUTES],
  );
  recorder.add(
    'source.counts',
    audit.counts,
    {
      archivedCount: 27,
      scenesAvailable: 27,
      httpExposedCount: 27,
      worldPayloadCount: 27,
      rendererVisibleCount: 0,
      runtimeVisibleCount: 0,
    },
  );
  recorder.add(
    'source.runtimeFlags',
    visibility.runtimeFlags,
    {
      rendererWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
    },
  );
  recorder.add('source.assetVisibilityCount', visibility.assetVisibility.length, 27);
  recorder.add(
    'source.assetVisibilityAllThreeGateState',
    visibility.assetVisibility.every((entry) => (
      entry.archived === true
      && entry.httpExposed === true
      && entry.worldPayloadWired === true
      && entry.rendererWired === false
      && entry.realtimeWired === false
      && entry.runtimeVisible === false
      && isDeepStrictEqual(entry.blockers, [...EXPECTED_BLOCKERS])
    )),
    true,
  );
  recorder.add(
    'source.imports',
    {
      server: serverImportsWiring,
      worlds: worldsImportsWiring,
    },
    {
      server: true,
      worlds: true,
    },
  );
  recorder.add('source.publicConsumerMatches', publicConsumerMatches, []);
  recorder.add('source.realtimeConsumerMatches', realtimeConsumerMatches, []);
  return audit;
}

function createArchiveExpectations(metadata) {
  const nifs = Object.values(metadata.nifs);
  const textures = Object.values(metadata.textures);
  const exposedFiles = [
    ...nifs.flatMap((nif) => [
      {
        kind: 'scene',
        identifier: nif.id,
        url: nif.sceneUrl,
        relativePath: nif.scenePath,
        bytes: nif.sceneBytes,
        sha256: nif.sceneSha256,
        contentType: 'application/json; charset=utf-8',
        cacheControl: 'public, max-age=3600',
      },
      {
        kind: 'nif',
        identifier: nif.id,
        url: nif.url,
        relativePath: nif.path,
        bytes: nif.bytes,
        sha256: nif.sha256,
        contentType: 'application/octet-stream',
        cacheControl: 'public, max-age=3600',
      },
    ]),
    ...textures.map((texture) => ({
      kind: 'texture',
      identifier: texture.fileName,
      url: texture.url,
      relativePath: texture.path,
      bytes: texture.bytes,
      sha256: texture.sha256,
      contentType: 'image/png',
      cacheControl: 'public, max-age=3600',
    })),
  ].sort((left, right) => left.url.localeCompare(right.url));
  const archiveInputs = [
    ...nifs.flatMap((nif) => [
      {
        role: 'scene',
        logicalPath: `gayax-web/${nif.scenePath}`,
        bytes: nif.sceneBytes,
        sha256: nif.sceneSha256,
      },
      {
        role: 'nif',
        logicalPath: `gayax-web/${nif.path}`,
        bytes: nif.bytes,
        sha256: nif.sha256,
      },
    ]),
    ...textures.flatMap((texture) => [
      {
        role: 'runtime-png',
        logicalPath: `gayax-web/${texture.path}`,
        bytes: texture.bytes,
        sha256: texture.sha256,
      },
      {
        role: 'source-png',
        logicalPath: `gayax-web/${texture.png.path}`,
        bytes: texture.png.bytes,
        sha256: texture.png.sha256,
      },
      {
        role: 'source-dds',
        logicalPath: `gayax-web/${texture.dds.path}`,
        bytes: texture.dds.bytes,
        sha256: texture.dds.sha256,
      },
    ]),
  ].sort((left, right) => left.logicalPath.localeCompare(right.logicalPath));
  return {
    exposedFiles,
    archiveInputs,
    modernZones: metadata.placementPlan.modernZones,
    nifs,
    textures,
  };
}

function auditArchiveInputs(recorder, archiveExpectations) {
  const mismatches = [];
  for (const expected of archiveExpectations.archiveInputs) {
    const buffer = readRepoFile(expected.logicalPath);
    const actualBytes = buffer.length;
    const actualSha256 = sha256(buffer);
    if (actualBytes !== expected.bytes || actualSha256 !== expected.sha256) {
      mismatches.push({
        ...expected,
        actualBytes,
        actualSha256,
      });
    }
  }
  const roleCounts = Object.fromEntries(
    ['scene', 'nif', 'runtime-png', 'source-png', 'source-dds'].map((role) => [
      role,
      archiveExpectations.archiveInputs.filter(
        (entry) => entry.role === role,
      ).length,
    ]),
  );
  recorder.add('archive.inputMismatches', mismatches, []);
  recorder.add(
    'archive.roleCounts',
    roleCounts,
    {
      scene: 27,
      nif: 27,
      'runtime-png': 38,
      'source-png': 38,
      'source-dds': 38,
    },
  );
  return {
    totalInputs: archiveExpectations.archiveInputs.length,
    roleCounts,
    mismatches,
  };
}

function expectedWorldRuntimeForZone(zone) {
  const uniqueCount = new Set(zone.nifIds).size;
  return {
    placement: {
      status: 'wired-manifest-only',
      modernZoneId: zone.modernZoneId,
      loaderFamily: zone.loaderFamily,
      nifCount: zone.nifIds.length,
      httpExposed: true,
      httpExposedCount: zone.nifIds.length,
      worldPayloadWired: true,
      runtimeVisible: false,
      runtimeVisibleCount: 0,
      rendererVisibleCount: 0,
      runtimeBlockerCount: zone.nifIds.length,
      blockers: [...EXPECTED_BLOCKERS],
      wiredGates: [...EXPECTED_WIRED_GATES],
      unresolvedGates: [...EXPECTED_BLOCKERS],
    },
    scene: {
      status: 'url-published-renderer-not-wired',
      modernZoneId: zone.modernZoneId,
      loaderFamily: zone.loaderFamily,
      sceneCount: zone.nifIds.length,
      uniqueNifCount: uniqueCount,
      rendererWired: false,
      rendererVisibleCount: 0,
      runtimeVisible: false,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: zone.nifIds.length,
      blockers: [...EXPECTED_BLOCKERS],
      wiredGates: [...EXPECTED_WIRED_GATES],
      unresolvedGates: [...EXPECTED_BLOCKERS],
    },
  };
}

function selectPlacementForAudit(placement) {
  return {
    status: placement.status,
    modernZoneId: placement.modernZoneId,
    loaderFamily: placement.loaderFamily,
    nifCount: placement.nifCount,
    httpExposed: placement.httpExposed,
    httpExposedCount: placement.httpExposedCount,
    worldPayloadWired: placement.worldPayloadWired,
    runtimeVisible: placement.runtimeVisible,
    runtimeVisibleCount: placement.runtimeVisibleCount,
    rendererVisibleCount: placement.rendererVisibleCount,
    runtimeBlockerCount: placement.runtimeBlockerCount,
    blockers: placement.blockers,
    wiredGates: placement.wiredGates,
    unresolvedGates: placement.unresolvedGates,
  };
}

function selectSceneForAudit(scene) {
  return {
    status: scene.status,
    modernZoneId: scene.modernZoneId,
    loaderFamily: scene.loaderFamily,
    sceneCount: scene.sceneCount,
    uniqueNifCount: scene.uniqueNifCount,
    rendererWired: scene.rendererWired,
    rendererVisibleCount: scene.rendererVisibleCount,
    runtimeVisible: scene.runtimeVisible,
    runtimeVisibleCount: scene.runtimeVisibleCount,
    runtimeBlockerCount: scene.runtimeBlockerCount,
    blockers: scene.blockers,
    wiredGates: scene.wiredGates,
    unresolvedGates: scene.unresolvedGates,
  };
}

function collectDirectWorldAudit(
  recorder,
  metadata,
  wiring,
  archiveExpectations,
) {
  const sortedWorlds = [...WORLDS.values()].sort(
    (left, right) => numericSort(left.id, right.id),
  );
  const expectedZones = new Map(
    archiveExpectations.modernZones.map((zone) => [
      String(zone.modernZoneId),
      zone,
    ]),
  );
  const expectedNifIds = new Set(
    Object.values(metadata.nifs).map((nif) => nif.id),
  );
  const modernZones = [];
  const nonModernZones = [];
  const observedReferences = [];
  let modernRuntimeVisibleCount = 0;
  for (const world of sortedWorlds) {
    const worldId = String(world.id);
    const payload = publicWorld(world);
    const summary = worldSummary(world);
    const zone = expectedZones.get(worldId);
    if (zone) {
      const expected = expectedWorldRuntimeForZone(zone);
      const scenes = payload.waterScene.scenes.map((scene) => ({
        nifId: scene.nifId,
        family: scene.family,
        sceneUrl: scene.sceneUrl,
        nifUrl: scene.nifUrl,
        sceneStatus: scene.sceneStatus,
        runtimeVisible: scene.runtimeVisible,
        rendererWired: scene.rendererWired,
        blockers: scene.blockers,
      }));
      const placement = selectPlacementForAudit(payload.waterPlacement);
      const scene = selectSceneForAudit(payload.waterScene);
      const runtime = selectWorldRuntimeState(payload.waterRuntime);
      const warnings = payload.waterPlacement.warnings.map((warning) => ({
        code: warning.code,
        nifIds: warning.nifIds,
      }));
      const entry = {
        worldId: Number(worldId),
        status: 'wired',
        placement: {
          ...placement,
          modernZoneName: payload.waterPlacement.modernZoneName,
          evidenceGrade: payload.waterPlacement.evidenceGrade,
          requiresDynamicVerification:
            payload.waterPlacement.requiresDynamicVerification,
          clippingPolicy: payload.waterPlacement.clippingPolicy,
          manifestUrl: payload.waterPlacement.manifestUrl,
          zoneUrl: payload.waterPlacement.zoneUrl,
          nifIds: payload.waterPlacement.nifIds,
          warnings,
        },
        scene: {
          ...scene,
          manifestUrl: payload.waterScene.manifestUrl,
          zoneUrl: payload.waterScene.zoneUrl,
          scenes,
        },
        runtime,
        summary: {
          placement: selectPlacementForAudit(summary.waterPlacement),
          scene: selectSceneForAudit(summary.waterScene),
          runtime: selectWorldRuntimeState(summary.waterRuntime),
          hasSceneList: Object.hasOwn(summary.waterScene, 'scenes'),
        },
        publicCounts: {
          waterPlacementCount: payload.waterPlacementCount,
          waterSceneCount: payload.waterSceneCount,
        },
      };
      modernZones.push(entry);
      observedReferences.push(...payload.waterPlacement.nifIds);
      modernRuntimeVisibleCount += scenes.filter(
        (candidate) => candidate.runtimeVisible,
      ).length;
      recorder.add(`world.${worldId}.placement`, placement, expected.placement);
      recorder.add(`world.${worldId}.scene`, scene, expected.scene);
      recorder.add(`world.${worldId}.runtime`, runtime, expectedWorldRuntimeState());
      recorder.add(
        `world.${worldId}.nifIds`,
        payload.waterPlacement.nifIds,
        zone.nifIds,
      );
      recorder.add(
        `world.${worldId}.scenesMatchNifs`,
        scenes.every((candidate) => (
          expectedNifIds.has(candidate.nifId)
          && candidate.runtimeVisible === false
          && candidate.rendererWired === false
          && isDeepStrictEqual(candidate.blockers, [...EXPECTED_BLOCKERS])
        )),
        true,
      );
      recorder.add(
        `world.${worldId}.publicCounts`,
        entry.publicCounts,
        {
          waterPlacementCount: 1,
          waterSceneCount: zone.nifIds.length,
        },
      );
      recorder.add(
        `world.${worldId}.summary`,
        {
          status: summary.waterPlacement.status,
          modernZoneId: summary.waterPlacement.modernZoneId,
          nifCount: summary.waterPlacement.nifCount,
          sceneCount: summary.waterScene.sceneCount,
          rendererWired: summary.waterScene.rendererWired,
          runtimeVisible: summary.waterRuntime.runtimeVisible,
          runtimeBlockerCount: summary.waterRuntime.runtimeBlockerCount,
          hasSceneList: Object.hasOwn(summary.waterScene, 'scenes'),
        },
        {
          status: 'wired-manifest-only',
          modernZoneId: Number(worldId),
          nifCount: zone.nifIds.length,
          sceneCount: zone.nifIds.length,
          rendererWired: false,
          runtimeVisible: false,
          runtimeBlockerCount: 27,
          hasSceneList: false,
        },
      );
    } else {
      const expected = {
        placement: {
          status: 'not-applicable',
          modernZoneId: null,
          loaderFamily: null,
          nifCount: 0,
          httpExposed: true,
          httpExposedCount: 0,
          worldPayloadWired: true,
          runtimeVisible: false,
          runtimeVisibleCount: 0,
          rendererVisibleCount: 0,
          runtimeBlockerCount: 0,
          blockers: [...EXPECTED_BLOCKERS],
          wiredGates: [...EXPECTED_WIRED_GATES],
          unresolvedGates: [...EXPECTED_BLOCKERS],
        },
        scene: {
          status: 'not-applicable',
          modernZoneId: null,
          loaderFamily: null,
          sceneCount: 0,
          uniqueNifCount: 0,
          rendererWired: false,
          rendererVisibleCount: 0,
          runtimeVisible: false,
          runtimeVisibleCount: 0,
          runtimeBlockerCount: 0,
          blockers: [...EXPECTED_BLOCKERS],
          wiredGates: [...EXPECTED_WIRED_GATES],
          unresolvedGates: [...EXPECTED_BLOCKERS],
        },
      };
      const placement = selectPlacementForAudit(payload.waterPlacement);
      const scene = selectSceneForAudit(payload.waterScene);
      const runtime = selectWorldRuntimeState(payload.waterRuntime);
      const entry = {
        worldId: Number(worldId),
        status: 'not-applicable',
        placement: {
          ...placement,
          reason: payload.waterPlacement.reason,
          nifIds: payload.waterPlacement.nifIds,
          warnings: payload.waterPlacement.warnings,
        },
        scene: {
          ...scene,
          reason: payload.waterScene.reason,
          scenes: payload.waterScene.scenes,
        },
        runtime,
        summary: {
          placementStatus: summary.waterPlacement.status,
          sceneCount: summary.waterScene.sceneCount,
          runtimeVisible: summary.waterRuntime.runtimeVisible,
        },
        publicCounts: {
          waterPlacementCount: payload.waterPlacementCount,
          waterSceneCount: payload.waterSceneCount,
        },
      };
      nonModernZones.push(entry);
      recorder.add(`world.${worldId}.placement`, placement, expected.placement);
      recorder.add(`world.${worldId}.scene`, scene, expected.scene);
      recorder.add(`world.${worldId}.runtime`, runtime, expectedWorldRuntimeState());
      recorder.add(
        `world.${worldId}.notApplicable`,
        {
          placementReason: payload.waterPlacement.reason,
          sceneReason: payload.waterScene.reason,
          nifIds: payload.waterPlacement.nifIds,
          scenes: payload.waterScene.scenes,
          publicCounts: entry.publicCounts,
          summary: entry.summary,
        },
        {
          placementReason: 'zone-not-in-modern-six-zone-water-catalog',
          sceneReason: 'zone-not-in-modern-six-zone-water-catalog',
          nifIds: [],
          scenes: [],
          publicCounts: {
            waterPlacementCount: 0,
            waterSceneCount: 0,
          },
          summary: {
            placementStatus: 'not-applicable',
            sceneCount: 0,
            runtimeVisible: false,
          },
        },
      );
    }
  }
  const audit = {
    worldIds: sortedWorlds.map((world) => Number(world.id)),
    worldCount: sortedWorlds.length,
    modernZoneIds: modernZones.map((entry) => entry.worldId),
    nonModernZoneIds: nonModernZones.map((entry) => entry.worldId),
    modernZones,
    nonModernZones,
    totals: {
      modernWorldCount: modernZones.length,
      nonModernWorldCount: nonModernZones.length,
      referenceCount: observedReferences.length,
      uniqueNifCount: new Set(observedReferences).size,
      modernRuntimeVisibleCount,
      runtimeVisible: 0,
      runtimeVisibleCount: 0,
    },
    catalogRuntime: selectRuntimeState(wiring.catalog.runtime),
  };
  recorder.add('world.count', audit.worldCount, 17);
  recorder.add('world.modernZoneIds', audit.modernZoneIds, [...EXPECTED_MODERN_ZONE_IDS]);
  recorder.add(
    'world.nonModernZoneIds',
    audit.nonModernZoneIds,
    [120, 121, 122, 131, 220, 221, 222, 320, 321, 322, 520],
  );
  recorder.add(
    'world.totals',
    audit.totals,
    {
      modernWorldCount: 6,
      nonModernWorldCount: 11,
      referenceCount: 35,
      uniqueNifCount: 27,
      modernRuntimeVisibleCount: 0,
      runtimeVisible: 0,
      runtimeVisibleCount: 0,
    },
  );
  const zone299 = modernZones.find((entry) => entry.worldId === 299);
  recorder.add(
    'world.299.partialWarning',
    zone299?.placement.warnings.some((warning) => (
      warning.code === 'PARTIAL_MODERN_ZONE_EXTENSION'
      && warning.nifIds.join(',') === 'w202,w203'
    )) ?? false,
    true,
  );
  const zone410 = modernZones.find((entry) => entry.worldId === 410);
  recorder.add(
    'world.410.dynamicWarning',
    {
      evidenceGrade: zone410?.placement.evidenceGrade ?? null,
      requiresDynamicVerification:
        zone410?.placement.requiresDynamicVerification ?? null,
      allOutsideNifCount:
        zone410?.placement.warnings.find(
          (warning) => warning.code === 'ALL_ASSETS_OUTSIDE_MODERN_ZONE',
        )?.nifIds.length ?? 0,
    },
    {
      evidenceGrade: 'C',
      requiresDynamicVerification: true,
      allOutsideNifCount: 8,
    },
  );
  return audit;
}

function expectedManifestSummary() {
  return {
    packages: 3,
    packageEntries: 103,
    nifs: 27,
    sourcePngs: 38,
    sourceDds: 38,
    families: 5,
    modernZones: 6,
    modernZoneReferences: 35,
    uniqueModernNifs: 27,
    httpExposedCount: 27,
    worldPayloadCount: 27,
    rendererVisibleCount: 0,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    runtimeBlockerCount: 27,
  };
}

function selectManifestSummary(summary) {
  const expected = expectedManifestSummary();
  return Object.fromEntries(
    Object.keys(expected).map((key) => [key, summary[key] ?? null]),
  );
}

async function collectHttpAudit(
  recorder,
  { metadata, archiveExpectations, wiring },
) {
  const loggerErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    logger: {
      error(...args) {
        loggerErrors.push(String(args[0] ?? 'logger-error'));
      },
    },
  });
  recorder.add(
    'http.server.defaultRuntimeStatus',
    app.waterRuntime?.status ?? null,
    WATER_RUNTIME_WIRING_STATUS,
  );
  const address = await app.listen(0, '127.0.0.1');
  const port = address.port;
  const agent = new http.Agent({ keepAlive: true, maxSockets: 8 });
  const result = {
    transport: 'real-node-http-loopback',
    host: '127.0.0.1',
    manifest: null,
    zones: [],
    files: [],
    negativeCases: [],
    methodCases: [],
    safeEncodedCase: null,
    worldHttp: null,
  };
  try {
    const manifestResponse = await requestHttp(
      agent,
      port,
      '/api/water-assets/manifest?probe=rf-w026',
    );
    const manifest = parseJsonBuffer(manifestResponse.body);
    const manifestHead = await requestHttp(
      agent,
      port,
      '/api/water-assets/manifest?probe=rf-w026',
      { method: 'HEAD' },
    );
    const manifestHeaders = selectHeaders(manifestResponse.headers);
    const manifestHeadHeaders = selectHeaders(manifestHead.headers);
    result.manifest = {
      get: compactHttpResponse(manifestResponse),
      head: {
        status: manifestHead.status,
        headers: manifestHeadHeaders,
        bodyBytes: manifestHead.body.length,
        sha256: sha256(manifestHead.body),
      },
      schema: manifest?.schema ?? null,
      status: manifest?.status ?? null,
      summary: selectManifestSummary(manifest?.summary ?? {}),
      routing: manifest?.wiring ? selectWiringState(manifest.wiring) : null,
      runtime: manifest?.runtime ? selectRuntimeState(manifest.runtime) : null,
      familyCounts: (manifest?.families ?? []).map((family) => [
        family.family,
        family.nifCount,
      ]),
      modernZoneIds: (manifest?.modernZones ?? []).map(
        (zone) => zone.modernZoneId,
      ),
      modernZoneReferences: (manifest?.modernZones ?? []).reduce(
        (sum, zone) => sum + zone.nifIds.length,
        0,
      ),
      uniqueModernNifs: new Set(
        (manifest?.modernZones ?? []).flatMap((zone) => zone.nifIds),
      ).size,
      nifBindings: (manifest?.nifs ?? []).map((nif) => ({
        id: nif.id,
        runtimeVisible: nif.runtimeVisible,
        blockers: nif.blockers,
        wiredGates: nif.wiredGates,
        unresolvedGates: nif.unresolvedGates,
      })),
      textureBindings: (manifest?.textures ?? []).map((texture) => ({
        fileName: texture.fileName,
        runtimeVisible: texture.runtimeVisible,
        blockers: texture.blockers,
        wiredGates: texture.wiredGates,
        unresolvedGates: texture.unresolvedGates,
      })),
      census: manifest?.census ?? null,
      residuals: manifest?.residuals ?? [],
    };
    recorder.add('http.manifest.getStatus', manifestResponse.status, 200);
    recorder.add(
      'http.manifest.getHeaders',
      manifestHeaders,
      {
        contentType: 'application/json; charset=utf-8',
        contentLength: manifestResponse.body.length,
        cacheControl: 'public, max-age=300',
        xContentTypeOptions: 'nosniff',
        allow: null,
      },
    );
    recorder.add(
      'http.manifest.head',
      {
        status: manifestHead.status,
        headers: {
          contentType: manifestHeadHeaders.contentType,
          contentLength: manifestHeadHeaders.contentLength,
          cacheControl: manifestHeadHeaders.cacheControl,
          xContentTypeOptions: manifestHeadHeaders.xContentTypeOptions,
        },
        bodyBytes: manifestHead.body.length,
      },
      {
        status: 200,
        headers: {
          contentType: 'application/json; charset=utf-8',
          contentLength: manifestResponse.body.length,
          cacheControl: 'public, max-age=300',
          xContentTypeOptions: 'nosniff',
        },
        bodyBytes: 0,
      },
    );
    recorder.add(
      'http.manifest.identity',
      {
        schema: result.manifest.schema,
        status: result.manifest.status,
      },
      {
        schema: MANIFEST_SCHEMA,
        status: 'ready',
      },
    );
    recorder.add(
      'http.manifest.summary',
      result.manifest.summary,
      expectedManifestSummary(),
    );
    recorder.add(
      'http.manifest.routing',
      result.manifest.routing,
      expectedWiringState(),
    );
    recorder.add(
      'http.manifest.runtime',
      result.manifest.runtime,
      expectedRuntimeState(),
    );
    recorder.add(
      'http.manifest.familyCounts',
      result.manifest.familyCounts,
      [[1, 5], [2, 5], [3, 5], [4, 8], [5, 4]],
    );
    recorder.add(
      'http.manifest.modernZoneIds',
      result.manifest.modernZoneIds,
      [...EXPECTED_MODERN_ZONE_IDS],
    );
    recorder.add(
      'http.manifest.modernZoneCounts',
      {
        references: result.manifest.modernZoneReferences,
        unique: result.manifest.uniqueModernNifs,
      },
      {
        references: 35,
        unique: 27,
      },
    );
    recorder.add(
      'http.manifest.nifBindings',
      {
        count: result.manifest.nifBindings.length,
        allBoundary: result.manifest.nifBindings.every((entry) => (
          entry.runtimeVisible === false
          && isDeepStrictEqual(entry.blockers, [...EXPECTED_BLOCKERS])
          && isDeepStrictEqual(entry.wiredGates, [...EXPECTED_WIRED_GATES])
          && isDeepStrictEqual(entry.unresolvedGates, [...EXPECTED_BLOCKERS])
        )),
      },
      {
        count: 27,
        allBoundary: true,
      },
    );
    recorder.add(
      'http.manifest.textureBindings',
      {
        count: result.manifest.textureBindings.length,
        allBoundary: result.manifest.textureBindings.every((entry) => (
          entry.runtimeVisible === false
          && isDeepStrictEqual(entry.blockers, [...EXPECTED_BLOCKERS])
          && isDeepStrictEqual(entry.wiredGates, [...EXPECTED_WIRED_GATES])
          && isDeepStrictEqual(entry.unresolvedGates, [...EXPECTED_BLOCKERS])
        )),
      },
      {
        count: 38,
        allBoundary: true,
      },
    );
    recorder.add(
      'http.manifest.censusAuthoritative',
      manifest?.census?.authoritative
        ? {
          accepted: manifest.census.authoritative.accepted,
          nodes: manifest.census.authoritative.nodes,
          paths: manifest.census.authoritative.paths,
          zones: manifest.census.authoritative.zones,
        }
        : null,
      {
        accepted: true,
        nodes: 22,
        paths: 4,
        zones: [199, 399],
      },
    );
    recorder.add(
      'http.manifest.censusRejected',
      manifest?.census?.rejected
        ? {
          legacyRaw: {
            accepted: manifest.census.rejected.legacyRawRow.accepted,
            nodes: manifest.census.rejected.legacyRawRow.nodes,
            paths: manifest.census.rejected.legacyRawRow.paths,
          },
          modernComposite: {
            accepted: manifest.census.rejected.modernComposite.accepted,
            nodes: manifest.census.rejected.modernComposite.nodes,
            paths: manifest.census.rejected.modernComposite.paths,
          },
        }
        : null,
      {
        legacyRaw: { accepted: false, nodes: 43, paths: 8 },
        modernComposite: { accepted: false, nodes: 36, paths: 7 },
      },
    );
    recorder.add(
      'http.manifest.residuals',
      {
        count: result.manifest.residuals.length,
        ids: result.manifest.residuals.map((entry) => entry.id),
        allOpen: result.manifest.residuals.every((entry) => entry.status === 'open'),
      },
      {
        count: 6,
        ids: [...EXPECTED_RESIDUAL_IDS],
        allOpen: true,
      },
    );

    for (const zone of archiveExpectations.modernZones) {
      const zonePath = `/api/water-assets/zones/${zone.modernZoneId}`;
      const zoneResponse = await requestHttp(agent, port, zonePath);
      const zonePayload = parseJsonBuffer(zoneResponse.body);
      const zoneHead = await requestHttp(agent, port, zonePath, {
        method: 'HEAD',
      });
      const zoneHeaders = selectHeaders(zoneResponse.headers);
      const zoneHeadHeaders = selectHeaders(zoneHead.headers);
      const assets = zonePayload?.assets ?? [];
      const runtime = zonePayload?.runtime
        ? selectRuntimeState(zonePayload.runtime)
        : null;
      const entry = {
        modernZoneId: zone.modernZoneId,
        get: compactHttpResponse(zoneResponse),
        head: {
          status: zoneHead.status,
          headers: zoneHeadHeaders,
          bodyBytes: zoneHead.body.length,
          sha256: sha256(zoneHead.body),
        },
        schema: zonePayload?.schema ?? null,
        status: zonePayload?.status ?? null,
        loaderFamily: zonePayload?.loaderFamily ?? null,
        nifIds: zonePayload?.nifIds ?? [],
        assetCount: assets.length,
        warnings: (zonePayload?.warnings ?? []).map((warning) => ({
          code: warning.code,
          nifIds: warning.nifIds,
        })),
        rootRuntimeVisible: zonePayload?.runtimeVisible ?? null,
        rootRuntimeVisibleCount: zonePayload?.runtimeVisibleCount ?? null,
        assetsAllBoundary:
          assets.length === zone.nifIds.length
          && assets.every((asset) => (
            asset.runtimeVisible === false
            && isDeepStrictEqual(asset.blockers, [...EXPECTED_BLOCKERS])
            && isDeepStrictEqual(asset.wiredGates, [...EXPECTED_WIRED_GATES])
            && isDeepStrictEqual(asset.unresolvedGates, [...EXPECTED_BLOCKERS])
          )),
        runtime,
      };
      result.zones.push(entry);
      recorder.add(`http.zone.${zone.modernZoneId}.getStatus`, zoneResponse.status, 200);
      recorder.add(
        `http.zone.${zone.modernZoneId}.headers`,
        zoneHeaders,
        {
          contentType: 'application/json; charset=utf-8',
          contentLength: zoneResponse.body.length,
          cacheControl: 'public, max-age=300',
          xContentTypeOptions: 'nosniff',
          allow: null,
        },
      );
      recorder.add(
        `http.zone.${zone.modernZoneId}.head`,
        {
          status: zoneHead.status,
          contentType: zoneHeadHeaders.contentType,
          contentLength: zoneHeadHeaders.contentLength,
          bodyBytes: zoneHead.body.length,
        },
        {
          status: 200,
          contentType: 'application/json; charset=utf-8',
          contentLength: zoneResponse.body.length,
          bodyBytes: 0,
        },
      );
      recorder.add(
        `http.zone.${zone.modernZoneId}.payload`,
        {
          modernZoneId: entry.modernZoneId,
          loaderFamily: entry.loaderFamily,
          nifIds: entry.nifIds,
          assetCount: entry.assetCount,
          rootRuntimeVisible: entry.rootRuntimeVisible,
          rootRuntimeVisibleCount: entry.rootRuntimeVisibleCount,
          assetsAllBoundary: entry.assetsAllBoundary,
        },
        {
          modernZoneId: zone.modernZoneId,
          loaderFamily: zone.loaderFamily,
          nifIds: zone.nifIds,
          assetCount: zone.nifIds.length,
          rootRuntimeVisible: false,
          rootRuntimeVisibleCount: 0,
          assetsAllBoundary: true,
        },
      );
      recorder.add(
        `http.zone.${zone.modernZoneId}.runtime`,
        runtime,
        expectedRuntimeState(),
      );
    }

    for (const file of archiveExpectations.exposedFiles) {
      const response = await requestHttp(agent, port, file.url);
      const head = await requestHttp(agent, port, file.url, {
        method: 'HEAD',
      });
      const responseHeaders = selectHeaders(response.headers);
      const headHeaders = selectHeaders(head.headers);
      const actualSha256 = sha256(response.body);
      const matches = (
        response.status === 200
        && response.body.length === file.bytes
        && actualSha256 === file.sha256
        && responseHeaders.contentType === file.contentType
        && responseHeaders.cacheControl === file.cacheControl
        && responseHeaders.xContentTypeOptions === 'nosniff'
        && responseHeaders.contentLength === file.bytes
        && head.status === 200
        && head.body.length === 0
        && headHeaders.contentType === file.contentType
        && headHeaders.contentLength === file.bytes
      );
      result.files.push({
        kind: file.kind,
        identifier: file.identifier,
        url: file.url,
        get: {
          status: response.status,
          headers: responseHeaders,
          bodyBytes: response.body.length,
          sha256: actualSha256,
        },
        head: {
          status: head.status,
          headers: headHeaders,
          bodyBytes: head.body.length,
        },
        expected: {
          bytes: file.bytes,
          sha256: file.sha256,
          contentType: file.contentType,
          cacheControl: file.cacheControl,
        },
        matches,
      });
    }
    const expectedUrls = archiveExpectations.exposedFiles.map((file) => file.url);
    const actualUrls = result.files.map((file) => file.url);
    const expectedTotals = {
      files: 92,
      scene: 27,
      nif: 27,
      texture: 38,
      bytes: archiveExpectations.exposedFiles.reduce(
        (sum, file) => sum + file.bytes,
        0,
      ),
    };
    const actualTotals = {
      files: result.files.length,
      scene: result.files.filter((file) => file.kind === 'scene').length,
      nif: result.files.filter((file) => file.kind === 'nif').length,
      texture: result.files.filter((file) => file.kind === 'texture').length,
      bytes: result.files.reduce((sum, file) => sum + file.get.bodyBytes, 0),
    };
    recorder.add('http.files.urls', actualUrls, expectedUrls);
    recorder.add('http.files.totals', actualTotals, expectedTotals);
    recorder.add(
      'http.files.allCanonical',
      result.files.every((file) => file.matches === true),
      true,
    );
    recorder.add(
      'http.files.allHeadEmpty',
      result.files.every((file) => (
        file.head.status === 200 && file.head.bodyBytes === 0
      )),
      true,
    );

    const safeEncodedResponse = await requestHttp(
      agent,
      port,
      '/api/water-assets/nifs/%77%31%30%30.nif',
    );
    const expectedW100 = archiveExpectations.nifs.find(
      (nif) => nif.id === 'w100',
    );
    result.safeEncodedCase = {
      path: '/api/water-assets/nifs/%77%31%30%30.nif',
      status: safeEncodedResponse.status,
      bodyBytes: safeEncodedResponse.body.length,
      sha256: sha256(safeEncodedResponse.body),
      expectedBytes: expectedW100.bytes,
      expectedSha256: expectedW100.sha256,
    };
    recorder.add(
      'http.safeEncodedCase',
      {
        status: result.safeEncodedCase.status,
        bodyBytes: result.safeEncodedCase.bodyBytes,
        sha256: result.safeEncodedCase.sha256,
      },
      {
        status: 200,
        bodyBytes: expectedW100.bytes,
        sha256: expectedW100.sha256,
      },
    );

    const negativeCases = [
      {
        path: '/api/water-assets/nifs/../../package.json',
        status: 403,
        code: 'WATER_PATH_FORBIDDEN',
      },
      {
        path: '/api/water-assets/nifs/..%2fw100.nif',
        status: 403,
        code: 'WATER_PATH_FORBIDDEN',
      },
      {
        path: '/api/water-assets/scenes/%2e%2e%2fpackage.json',
        status: 403,
        code: 'WATER_PATH_FORBIDDEN',
      },
      {
        path: '/api/water-assets/textures/..%5cw100_00.png',
        status: 403,
        code: 'WATER_PATH_FORBIDDEN',
      },
      {
        path: '/api/water-assets/nifs/%252e%252e%252fpackage.json',
        status: 403,
        code: 'WATER_PATH_FORBIDDEN',
      },
      {
        path: '/api/water-assets/nifs/%ZZ',
        status: 400,
        code: 'WATER_PATH_INVALID',
      },
      {
        path: '/api/water-assets/unknown',
        status: 404,
        code: 'WATER_ROUTE_NOT_FOUND',
      },
      {
        path: '/api/water-assets/zones/120',
        status: 404,
        code: 'WATER_ASSET_NOT_FOUND',
      },
      {
        path: '/api/water-assets/nifs/w105.nif',
        status: 404,
        code: 'WATER_ASSET_NOT_FOUND',
      },
      {
        path: '/api/water-assets/scenes/w105.json',
        status: 404,
        code: 'WATER_ASSET_NOT_FOUND',
      },
      {
        path: '/api/water-assets/textures/w100_00.dds',
        status: 404,
        code: 'WATER_ASSET_NOT_FOUND',
      },
      {
        path: '/api/water-assetsx/manifest',
        status: 404,
        code: 'NOT_FOUND',
      },
    ];
    for (const expected of negativeCases) {
      const response = await requestHttp(agent, port, expected.path);
      const body = parseJsonBuffer(response.body);
      const actual = {
        path: expected.path,
        status: response.status,
        code: body?.error?.code ?? null,
        headers: selectHeaders(response.headers),
      };
      result.negativeCases.push(actual);
      recorder.add(
        `http.negative.${expected.path}`,
        {
          status: actual.status,
          code: actual.code,
        },
        {
          status: expected.status,
          code: expected.code,
        },
      );
    }
    recorder.add(
      'http.negative.headers',
      result.negativeCases.every((entry) => (
        entry.headers.contentType === 'application/json; charset=utf-8'
        && entry.headers.cacheControl === 'no-store'
        && entry.headers.xContentTypeOptions === 'nosniff'
      )),
      true,
    );

    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      const response = await requestHttp(
        agent,
        port,
        '/api/water-assets/manifest',
        { method },
      );
      const body = parseJsonBuffer(response.body);
      const headers = selectHeaders(response.headers);
      const actual = {
        method,
        status: response.status,
        code: body?.error?.code ?? null,
        allow: headers.allow,
        cacheControl: headers.cacheControl,
        xContentTypeOptions: headers.xContentTypeOptions,
      };
      result.methodCases.push(actual);
      recorder.add(
        `http.method.${method}`,
        actual,
        {
          method,
          status: 405,
          code: 'WATER_METHOD_NOT_ALLOWED',
          allow: 'GET, HEAD',
          cacheControl: 'no-store',
          xContentTypeOptions: 'nosniff',
        },
      );
    }

    const unauthorizedWorlds = await requestHttp(agent, port, '/api/worlds');
    const registration = await requestHttp(agent, port, '/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'rf_w026_verifier',
        displayName: '水体接线校验',
        password: 'water-rf-w026-password',
      }),
    });
    const registrationBody = parseJsonBuffer(registration.body);
    const token = registrationBody?.token ?? null;
    const worldsResponse = await requestHttp(agent, port, '/api/worlds', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const worldsBody = parseJsonBuffer(worldsResponse.body);
    const httpWorlds = worldsBody?.worlds ?? [];
    let matchingSummaries = 0;
    for (const httpWorld of httpWorlds) {
      const expectedWorld = WORLDS.get(String(httpWorld.id));
      if (!expectedWorld) continue;
      const expectedSummary = jsonValue(worldSummary(expectedWorld));
      const actualWater = jsonValue({
        waterPlacement: httpWorld.waterPlacement,
        waterScene: httpWorld.waterScene,
        waterRuntime: httpWorld.waterRuntime,
      });
      if (isDeepStrictEqual(actualWater, {
        waterPlacement: expectedSummary.waterPlacement,
        waterScene: expectedSummary.waterScene,
        waterRuntime: expectedSummary.waterRuntime,
      })) {
        matchingSummaries += 1;
      }
    }
    const creation = await requestHttp(agent, port, '/api/characters', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        starterVillageId: 'gerania-图本萨',
        name: '水体接线校验',
        color: '#65d6c4',
      }),
    });
    const creationBody = parseJsonBuffer(creation.body);
    const characterId = creationBody?.character?.id ?? null;
    const stageResponse = await requestHttp(
      agent,
      port,
      `/api/characters/${characterId}/stage`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    const stageBody = parseJsonBuffer(stageResponse.body);
    const expectedStageWorld = jsonValue(publicWorld(WORLDS.get('199')));
    const stageWorld = stageBody?.world ?? null;
    const stageWaterMatches = Boolean(
      stageWorld
      && isDeepStrictEqual(
        jsonValue({
          waterPlacement: stageWorld.waterPlacement,
          waterScene: stageWorld.waterScene,
          waterRuntime: stageWorld.waterRuntime,
        }),
        {
          waterPlacement: expectedStageWorld.waterPlacement,
          waterScene: expectedStageWorld.waterScene,
          waterRuntime: expectedStageWorld.waterRuntime,
        },
      )
    );
    const modernHttpWorlds = httpWorlds.filter(
      (world) => EXPECTED_MODERN_ZONE_IDS.includes(Number(world.id)),
    );
    const nonModernHttpWorlds = httpWorlds.filter(
      (world) => !EXPECTED_MODERN_ZONE_IDS.includes(Number(world.id)),
    );
    result.worldHttp = {
      unauthorizedWorldsStatus: unauthorizedWorlds.status,
      registrationStatus: registration.status,
      worldsStatus: worldsResponse.status,
      worldsCount: httpWorlds.length,
      modernWorldCount: modernHttpWorlds.length,
      nonModernWorldCount: nonModernHttpWorlds.length,
      matchingSummaryCount: matchingSummaries,
      modernReferenceCount: modernHttpWorlds.reduce(
        (sum, world) => sum + (world.waterPlacement?.nifCount ?? 0),
        0,
      ),
      modernRuntimeVisibleCount: modernHttpWorlds.reduce(
        (sum, world) => sum + (world.waterRuntime?.runtimeVisibleCount ?? 0),
        0,
      ),
      creationStatus: creation.status,
      stageStatus: stageResponse.status,
      stageWorldId: Number(stageWorld?.id ?? 0),
      stagePlacementCount: stageWorld?.waterPlacementCount ?? null,
      stageSceneCount: stageWorld?.waterSceneCount ?? null,
      stageSceneListCount:
        stageWorld?.waterScene?.scenes?.length ?? null,
      stageRuntimeVisible: stageWorld?.waterRuntime?.runtimeVisible ?? null,
      stageRuntimeVisibleCount:
        stageWorld?.waterRuntime?.runtimeVisibleCount ?? null,
      stageBlockers: stageWorld?.waterRuntime?.blockers ?? null,
      stageWaterMatches,
    };
    recorder.add('http.worlds.unauthorized', unauthorizedWorlds.status, 401);
    recorder.add('http.worlds.registration', registration.status, 201);
    recorder.add('http.worlds.getStatus', worldsResponse.status, 200);
    recorder.add(
      'http.worlds.coverage',
      {
        worldsCount: result.worldHttp.worldsCount,
        modernWorldCount: result.worldHttp.modernWorldCount,
        nonModernWorldCount: result.worldHttp.nonModernWorldCount,
        matchingSummaryCount: result.worldHttp.matchingSummaryCount,
        modernReferenceCount: result.worldHttp.modernReferenceCount,
        modernRuntimeVisibleCount: result.worldHttp.modernRuntimeVisibleCount,
      },
      {
        worldsCount: 17,
        modernWorldCount: 6,
        nonModernWorldCount: 11,
        matchingSummaryCount: 17,
        modernReferenceCount: 35,
        modernRuntimeVisibleCount: 0,
      },
    );
    recorder.add(
      'http.stage.flow',
      {
        creationStatus: result.worldHttp.creationStatus,
        stageStatus: result.worldHttp.stageStatus,
        stageWorldId: result.worldHttp.stageWorldId,
        stagePlacementCount: result.worldHttp.stagePlacementCount,
        stageSceneCount: result.worldHttp.stageSceneCount,
        stageSceneListCount: result.worldHttp.stageSceneListCount,
        stageRuntimeVisible: result.worldHttp.stageRuntimeVisible,
        stageRuntimeVisibleCount: result.worldHttp.stageRuntimeVisibleCount,
        stageBlockers: result.worldHttp.stageBlockers,
        stageWaterMatches: result.worldHttp.stageWaterMatches,
      },
      {
        creationStatus: 201,
        stageStatus: 200,
        stageWorldId: 199,
        stagePlacementCount: 1,
        stageSceneCount: 5,
        stageSceneListCount: 5,
        stageRuntimeVisible: false,
        stageRuntimeVisibleCount: 0,
        stageBlockers: [...EXPECTED_BLOCKERS],
        stageWaterMatches: true,
      },
    );
  } finally {
    agent.destroy();
    await app.close();
  }
  result.loggerErrors = loggerErrors;
  recorder.add('http.server.loggerErrors', loggerErrors, []);
  return result;
}

function collectCatalogBindingAudit(recorder, wiring, metadata) {
  const catalog = wiring.catalog;
  const adapterAssetChecks = [
    {
      url: '/api/water-assets/scenes/w100.json',
      route: 'scene',
      fileName: 'w100.json',
    },
    {
      url: '/api/water-assets/nifs/w100.nif',
      route: 'nif',
      fileName: 'w100.nif',
    },
    {
      url: '/api/water-assets/textures/w100_00.png',
      route: 'texture',
      fileName: 'w100_00.png',
    },
  ].map((expected) => {
    const response = wiring.handleRequest({
      method: 'GET',
      url: expected.url,
    });
    return {
      url: expected.url,
      status: response.status,
      route: response.route,
      fileName: response.asset?.fileName ?? null,
      runtimeVisible: response.asset?.runtimeVisible ?? null,
      blockers: response.asset?.blockers ?? null,
    };
  });
  const audit = {
    catalogStatus: catalog.status,
    wiring: selectWiringState(catalog.wiring),
    runtime: selectRuntimeState(catalog.runtime),
    summary: selectManifestSummary(catalog.summary),
    familyCounts: catalog.families.map((family) => [
      family.family,
      family.nifCount,
    ]),
    modernZoneIds: catalog.modernZones.map((zone) => zone.modernZoneId),
    modernZoneReferences: catalog.modernZones.reduce(
      (sum, zone) => sum + zone.nifIds.length,
      0,
    ),
    uniqueModernNifs: new Set(
      catalog.modernZones.flatMap((zone) => zone.nifIds),
    ).size,
    censusAuthoritative: {
      accepted: catalog.census.authoritative.accepted,
      nodes: catalog.census.authoritative.nodes,
      paths: catalog.census.authoritative.paths,
      zones: catalog.census.authoritative.zones,
    },
    censusRejected: {
      legacyRaw: {
        accepted: catalog.census.rejected.legacyRawRow.accepted,
        nodes: catalog.census.rejected.legacyRawRow.nodes,
        paths: catalog.census.rejected.legacyRawRow.paths,
      },
      modernComposite: {
        accepted: catalog.census.rejected.modernComposite.accepted,
        nodes: catalog.census.rejected.modernComposite.nodes,
        paths: catalog.census.rejected.modernComposite.paths,
      },
    },
    assetCounts: {
      nifs: catalog.assets.nifs.length,
      textures: catalog.assets.textures.length,
      nifAllBoundary: catalog.assets.nifs.every((asset) => (
        asset.runtimeVisible === false
        && isDeepStrictEqual(asset.blockers, [...EXPECTED_BLOCKERS])
        && isDeepStrictEqual(asset.wiredGates, [...EXPECTED_WIRED_GATES])
        && isDeepStrictEqual(asset.unresolvedGates, [...EXPECTED_BLOCKERS])
      )),
      textureAllBoundary: catalog.assets.textures.every((asset) => (
        asset.runtimeVisible === false
        && isDeepStrictEqual(asset.blockers, [...EXPECTED_BLOCKERS])
        && isDeepStrictEqual(asset.wiredGates, [...EXPECTED_WIRED_GATES])
        && isDeepStrictEqual(asset.unresolvedGates, [...EXPECTED_BLOCKERS])
      )),
    },
    routePatterns: wiring.routes.map((route) => route.pathPattern),
    adapterAssetChecks,
    modernZoneIdsExport: wiring.modernZoneIds,
    residualIds: catalog.residuals.map((entry) => entry.id),
    residualAllOpen: catalog.residuals.every((entry) => entry.status === 'open'),
    metadataCounts: {
      nifs: Object.keys(metadata.nifs).length,
      textures: Object.keys(metadata.textures).length,
      modernZones: metadata.placementPlan.modernZones.length,
    },
  };
  recorder.add('catalog.status', audit.catalogStatus, 'ready');
  recorder.add('catalog.wiring', audit.wiring, expectedWiringState());
  recorder.add('catalog.runtime', audit.runtime, expectedRuntimeState());
  recorder.add('catalog.summary', audit.summary, expectedManifestSummary());
  recorder.add(
    'catalog.familyCounts',
    audit.familyCounts,
    [[1, 5], [2, 5], [3, 5], [4, 8], [5, 4]],
  );
  recorder.add(
    'catalog.modernZones',
    {
      ids: audit.modernZoneIds,
      references: audit.modernZoneReferences,
      unique: audit.uniqueModernNifs,
    },
    {
      ids: [...EXPECTED_MODERN_ZONE_IDS],
      references: 35,
      unique: 27,
    },
  );
  recorder.add(
    'catalog.census',
    {
      authoritative: audit.censusAuthoritative,
      rejected: audit.censusRejected,
    },
    {
      authoritative: {
        accepted: true,
        nodes: 22,
        paths: 4,
        zones: [199, 399],
      },
      rejected: {
        legacyRaw: { accepted: false, nodes: 43, paths: 8 },
        modernComposite: { accepted: false, nodes: 36, paths: 7 },
      },
    },
  );
  recorder.add(
    'catalog.assetCounts',
    audit.assetCounts,
    {
      nifs: 27,
      textures: 38,
      nifAllBoundary: true,
      textureAllBoundary: true,
    },
  );
  recorder.add(
    'catalog.routes',
    audit.routePatterns,
    [...EXPECTED_API_ROUTES],
  );
  recorder.add(
    'catalog.adapterAssetBindings',
    adapterAssetChecks,
    [
      {
        url: '/api/water-assets/scenes/w100.json',
        status: 200,
        route: 'scene',
        fileName: 'w100.json',
        runtimeVisible: false,
        blockers: [...EXPECTED_BLOCKERS],
      },
      {
        url: '/api/water-assets/nifs/w100.nif',
        status: 200,
        route: 'nif',
        fileName: 'w100.nif',
        runtimeVisible: false,
        blockers: [...EXPECTED_BLOCKERS],
      },
      {
        url: '/api/water-assets/textures/w100_00.png',
        status: 200,
        route: 'texture',
        fileName: 'w100_00.png',
        runtimeVisible: false,
        blockers: [...EXPECTED_BLOCKERS],
      },
    ],
  );
  recorder.add(
    'catalog.modernZoneIdsExport',
    audit.modernZoneIdsExport,
    [...EXPECTED_MODERN_ZONE_IDS],
  );
  recorder.add(
    'catalog.residuals',
    {
      ids: audit.residualIds,
      allOpen: audit.residualAllOpen,
    },
    {
      ids: [...EXPECTED_RESIDUAL_IDS],
      allOpen: true,
    },
  );
  recorder.add('catalog.metadataCounts', audit.metadataCounts, {
    nifs: 27,
    textures: 38,
    modernZones: 6,
  });
  recorder.add(
    'catalog.constants',
    {
      modernZoneIds: [...WATER_RUNTIME_MODERN_ZONE_IDS],
      routes: WATER_RUNTIME_ROUTES.map((route) => route.pathPattern),
      blockers: [...WATER_RUNTIME_WIRING_BLOCKERS],
      gates: [...WATER_RUNTIME_WIRED_GATES],
      residualIds: WATER_RUNTIME_WIRING_RESIDUALS.map((entry) => entry.id),
      placementsSchema: WATER_RUNTIME_WORLD_PLACEMENT_SCHEMA,
      scenesSchema: WATER_RUNTIME_WORLD_SCENE_SCHEMA,
    },
    {
      modernZoneIds: [...EXPECTED_MODERN_ZONE_IDS],
      routes: [...EXPECTED_API_ROUTES],
      blockers: [...EXPECTED_BLOCKERS],
      gates: [...EXPECTED_WIRED_GATES],
      residualIds: [...EXPECTED_RESIDUAL_IDS],
      placementsSchema: 'gayax-rf-w026-water-world-placement-v1',
      scenesSchema: 'gayax-rf-w026-water-world-scene-v1',
    },
  );
  return audit;
}

export async function buildWaterHttpWorldWiringArtifacts() {
  const recorder = createRecorder();
  const metadata = getWaterAssetManifest();
  const wiring = createWaterRuntimeWiring({ metadata });
  const archiveExpectations = createArchiveExpectations(metadata);
  const publicVersionAudit = collectVersionAudit(recorder);
  const historicalEvidenceAudit = collectHistoricalAudit(recorder);
  const sourceBoundaryAudit = collectSourceAudit(recorder, metadata);
  const archiveIdentityAudit = auditArchiveInputs(recorder, archiveExpectations);
  const catalogBindingAudit = collectCatalogBindingAudit(
    recorder,
    wiring,
    metadata,
  );
  const worldPayloadAudit = collectDirectWorldAudit(
    recorder,
    metadata,
    wiring,
    archiveExpectations,
  );
  const httpAudit = await collectHttpAudit(recorder, {
    metadata,
    archiveExpectations,
    wiring,
  });
  const assertions = recorder.list();
  const failedAssertions = assertions.filter((entry) => !entry.passed);
  if (failedAssertions.length > 0) {
    throw new Error(
      `RF-W026 verification failed ${failedAssertions.length} assertion(s): `
      + failedAssertions.map((entry) => entry.id).join(', '),
    );
  }
  const assertionSummary = {
    total: assertions.length,
    passed: assertions.filter((entry) => entry.passed).length,
    failed: 0,
    uniqueIds: new Set(assertions.map((entry) => entry.id)).size,
  };
  const residualDocument = {
    schema: WATER_HTTP_WIRING_RESIDUALS_SCHEMA,
    schemaVersion: 1,
    task: WATER_HTTP_WIRING_TASK,
    issue: WATER_HTTP_WIRING_ISSUE,
    evidenceIds: ['E94', 'E103', 'E116', 'E133'],
    generatedAt: WATER_HTTP_WIRING_TIMESTAMP,
    status: 'explicit-open-residuals',
    runtimeClaim: false,
    visualRuntimeClaim: false,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    w019R06Status: 'open',
    w019R06ModifiedByTask: false,
    residualCount: WATER_RUNTIME_WIRING_RESIDUALS.length,
    residuals: WATER_RUNTIME_WIRING_RESIDUALS,
  };
  const contract = {
    schema: WATER_HTTP_WIRING_CONTRACT_SCHEMA,
    schemaVersion: 1,
    task: WATER_HTTP_WIRING_TASK,
    issue: WATER_HTTP_WIRING_ISSUE,
    evidenceIds: ['E94', 'E103', 'E116', 'E133'],
    generatedAt: WATER_HTTP_WIRING_TIMESTAMP,
    status: WATER_RUNTIME_WIRING_STATUS,
    verificationStatus: WATER_HTTP_WIRING_VERIFICATION_STATUS,
    staticAndLoopbackHttpOnly: true,
    deployedRuntimeVerified: false,
    visualRuntimeVerified: false,
    runtimeClaim: false,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    preMapping: {
      version: PRE_MAPPED_VERSION,
      change: PRE_MAPPED_CHANGE,
      publicVersion: PUBLIC_VERSION_BASELINE,
      appliedToPublicVersionFiles: true,
      publicIndexOrGitModified: true,
      policy:
        'RF-W026 is integrated as V041-01; the main agent owns public version, shared indexes and Git archival.',
    },
    scope: {
      changedProductFiles: [
        'gayax-web/src/server.js',
        'gayax-web/src/worlds.js',
        'gayax-web/src/water-runtime-assets.js',
      ],
      addedProductFiles: [
        'gayax-web/src/water-runtime-wiring.js',
      ],
      addedTestFiles: [
        TEST_RELATIVE_PATH,
      ],
      addedVerifierFiles: [
        VERIFIER_RELATIVE_PATH,
      ],
      excludedRuntimeFiles: Object.values(
        sourceBoundaryAudit.runtimeSourcePaths,
      ).filter((logicalPath) => (
        logicalPath !== 'gayax-web/src/server.js'
        && logicalPath !== 'gayax-web/src/worlds.js'
      )),
      note:
        'A whitelist HTTP adapter and explicit world payload are wired; no client fetch, renderer decode/upload/draw, water program, collision, swimming, oxygen, movement penalty or server water entity is wired.',
    },
    routeContract: {
      expectedApiRoutes: [...EXPECTED_API_ROUTES],
      routeSpecs: WATER_RUNTIME_ROUTES,
      methods: ['GET', 'HEAD'],
      serverDefaultRegistered: true,
      adapterHandleRequestWired: true,
      runtimeVisibleCount: 0,
    },
    bindingContract: {
      catalog: catalogBindingAudit,
      archiveInputs: archiveIdentityAudit,
      httpArchive: {
        servedFiles: 92,
        scene: 27,
        nif: 27,
        texture: 38,
        runtimePngs: 38,
        sourceDds: 38,
      },
      census: {
        authoritative: {
          nodes: 22,
          paths: 4,
          zones: [199, 399],
        },
        rejected: {
          legacyRaw: { nodes: 43, paths: 8 },
          modernComposite: { nodes: 36, paths: 7 },
        },
      },
      families: [
        { family: 1, nifCount: 5 },
        { family: 2, nifCount: 5 },
        { family: 3, nifCount: 5 },
        { family: 4, nifCount: 8 },
        { family: 5, nifCount: 4 },
      ],
      modernZones: [...EXPECTED_MODERN_ZONE_IDS],
      modernZoneReferences: 35,
      uniqueModernNifs: 27,
    },
    runtimeBoundary: {
      status: WATER_RUNTIME_WIRING_STATUS,
      wiredGates: [...EXPECTED_WIRED_GATES],
      blockers: [...EXPECTED_BLOCKERS],
      archivedNifCount: 27,
      httpExposedCount: 27,
      worldPayloadCount: 27,
      rendererVisibleCount: 0,
      rendererWired: false,
      realtimeWaterWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
      runtimeVisible: 0,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: 27,
      originalE133ResidualId: 'W019-R06',
      originalE133ResidualStatus: 'open',
      originalE133ResidualModifiedByTask: false,
    },
    httpAudit,
    worldPayloadAudit,
    sourceBoundaryAudit,
    publicVersionAudit,
    historicalEvidenceAudit,
    inputPins: {
      metadata: fileIdentity('gayax-web/imports/gayax-water-assets.json'),
      metadataManifest: fileIdentity(
        'gayax-web/imports/gayax-water-assets.manifest.json',
      ),
      e133Manifest: historicalEvidenceAudit.e133ManifestIdentity,
      e133ImplementationContract:
        historicalEvidenceAudit.e133ImplementationContractIdentity,
      e133RuntimeContract:
        historicalEvidenceAudit.e133RuntimeContractIdentity,
    },
    residuals: {
      artifact: WATER_HTTP_WIRING_RESIDUALS_NAME,
      count: WATER_RUNTIME_WIRING_RESIDUALS.length,
      ids: [...EXPECTED_RESIDUAL_IDS],
    },
    assertions,
    summary: {
      assertions: assertionSummary,
      bindings: {
        nifs: 27,
        png: 38,
        dds: 38,
        families: [5, 5, 5, 8, 4],
        modernZones: 6,
        modernZoneReferences: 35,
        uniqueModernNifs: 27,
        exposedHttpFiles: 92,
      },
      worlds: {
        total: 17,
        modern: 6,
        nonModern: 11,
        runtimeVisible: 0,
      },
      census: {
        nodes: 22,
        paths: 4,
        zones: [199, 399],
      },
      runtimeVisible: 0,
      runtimeVisibleCount: 0,
      rendererVisibleCount: 0,
      residualCount: WATER_RUNTIME_WIRING_RESIDUALS.length,
      archiveInputCount: archiveExpectations.archiveInputs.length,
    },
  };
  const contractText = stableJson(contract);
  const residualText = stableJson(residualDocument);
  const contractBytes = Buffer.from(contractText, 'utf8');
  const residualBytes = Buffer.from(residualText, 'utf8');
  const artifactEntries = [
    {
      path: WATER_HTTP_WIRING_CONTRACT_NAME,
      bytes: contractBytes.length,
      lines: lineCount(contractText),
      sha256: sha256(contractBytes),
    },
    {
      path: WATER_HTTP_WIRING_RESIDUALS_NAME,
      bytes: residualBytes.length,
      lines: lineCount(residualText),
      sha256: sha256(residualBytes),
    },
  ].sort((left, right) => left.path.localeCompare(right.path));
  const supportingInputs = [
    'gayax-web/src/server.js',
    'gayax-web/src/worlds.js',
    'gayax-web/src/water-runtime-assets.js',
    'gayax-web/src/water-runtime-wiring.js',
    'gayax-web/src/water-assets.js',
    'gayax-web/src/water-placement.js',
    'gayax-web/src/water-qa.js',
    'gayax-web/public/world-renderer.js',
    'gayax-web/public/game-app.js',
    'gayax-web/src/realtime.js',
    TEST_RELATIVE_PATH,
    VERIFIER_RELATIVE_PATH,
    'gayax-web/imports/gayax-water-assets.json',
    'gayax-web/imports/gayax-water-assets.manifest.json',
    'gayax-web/package.json',
    'gayax-web/package-lock.json',
    'gayax-web/release-map.json',
    'gayax-web/CHANGELOG.md',
    E133_MANIFEST_PATH,
    E133_IMPLEMENTATION_CONTRACT_PATH,
    E133_RUNTIME_CONTRACT_PATH,
  ].map((logicalPath) => fileIdentity(logicalPath));
  const canonicalDataInputs = CANONICAL_DATA_PATHS.map((logicalPath) => (
    fileIdentity(logicalPath, { text: false })
  ));
  const archiveInputs = archiveExpectations.archiveInputs.map((entry) => {
    const identity = fileIdentity(entry.logicalPath, {
      text: entry.role === 'scene',
    });
    return {
      role: entry.role,
      ...identity,
    };
  });
  const manifest = {
    schema: WATER_HTTP_WIRING_MANIFEST_SCHEMA,
    schemaVersion: 1,
    task: WATER_HTTP_WIRING_TASK,
    issue: WATER_HTTP_WIRING_ISSUE,
    preMappedVersion: PRE_MAPPED_VERSION,
    preMappedChange: PRE_MAPPED_CHANGE,
    publicVersionBaseline: PUBLIC_VERSION_BASELINE,
    publicVersionModified: true,
    evidenceIds: ['E94', 'E103', 'E116', 'E133'],
    generatedAt: WATER_HTTP_WIRING_TIMESTAMP,
    generatedBy: VERIFIER_RELATIVE_PATH,
    status: WATER_RUNTIME_WIRING_STATUS,
    verificationStatus: WATER_HTTP_WIRING_VERIFICATION_STATUS,
    staticAndLoopbackHttpOnly: true,
    deployedRuntimeVerified: false,
    visualRuntimeVerified: false,
    runtimeClaim: false,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    assertions: assertionSummary,
    residualCount: WATER_RUNTIME_WIRING_RESIDUALS.length,
    artifacts: artifactEntries,
    exactOutputSet: [...WATER_HTTP_WIRING_ARTIFACT_NAMES],
    selfExcluded: WATER_HTTP_WIRING_MANIFEST_NAME,
    manifestIncludesSelf: false,
    archiveInputs,
    supportingInputs,
    canonicalDataInputs,
  };
  const manifestText = stableJson(manifest);
  const manifestBytes = Buffer.from(manifestText, 'utf8');
  const files = Object.freeze({
    [WATER_HTTP_WIRING_CONTRACT_NAME]: contractBytes,
    [WATER_HTTP_WIRING_RESIDUALS_NAME]: residualBytes,
    [WATER_HTTP_WIRING_MANIFEST_NAME]: manifestBytes,
  });
  return {
    contract,
    residuals: residualDocument,
    manifest,
    files,
  };
}

export async function inspectWaterHttpWorldWiringArtifacts({
  outputDirectory = WATER_HTTP_WIRING_OUTPUT_DIRECTORY,
  built = null,
} = {}) {
  const resolved = built ?? await buildWaterHttpWorldWiringArtifacts();
  const mismatches = [];
  const unexpectedEntries = [];
  if (!fs.existsSync(outputDirectory)) {
    for (const fileName of WATER_HTTP_WIRING_ARTIFACT_NAMES) {
      mismatches.push({ fileName, reason: 'output-directory-missing' });
    }
  } else {
    const directoryStat = fs.lstatSync(outputDirectory);
    if (!directoryStat.isDirectory()) {
      mismatches.push({
        fileName: '.',
        reason: 'output-directory-not-regular-directory',
      });
    } else {
      const entries = fs.readdirSync(outputDirectory, { withFileTypes: true });
      for (const entry of entries) {
        if (!WATER_HTTP_WIRING_ARTIFACT_NAMES.includes(entry.name)) {
          unexpectedEntries.push({
            name: entry.name,
            kind: entry.isDirectory() ? 'directory' : 'file-or-other',
          });
        } else if (!entry.isFile()) {
          mismatches.push({
            fileName: entry.name,
            reason: 'non-regular-output-entry',
          });
        }
      }
      unexpectedEntries.sort(
        (left, right) => left.name.localeCompare(right.name),
      );
      for (const fileName of WATER_HTTP_WIRING_ARTIFACT_NAMES) {
        const targetPath = path.join(outputDirectory, fileName);
        if (!fs.existsSync(targetPath)) {
          mismatches.push({ fileName, reason: 'missing' });
          continue;
        }
        const stat = fs.lstatSync(targetPath);
        if (!stat.isFile()) continue;
        const diskBytes = fs.readFileSync(targetPath);
        const expectedBytes = resolved.files[fileName];
        if (!diskBytes.equals(expectedBytes)) {
          mismatches.push({
            fileName,
            reason:
              diskBytes.length !== expectedBytes.length
                ? 'length-mismatch'
                : 'byte-mismatch',
            diskBytes: diskBytes.length,
            expectedBytes: expectedBytes.length,
            diskSha256: sha256(diskBytes),
            expectedSha256: sha256(expectedBytes),
          });
        }
      }
    }
  }
  return {
    ok: mismatches.length === 0 && unexpectedEntries.length === 0,
    checked: WATER_HTTP_WIRING_ARTIFACT_NAMES.length,
    matched: WATER_HTTP_WIRING_ARTIFACT_NAMES.length - mismatches.length,
    mismatches,
    unexpectedEntries,
    outputs: Object.fromEntries(
      WATER_HTTP_WIRING_ARTIFACT_NAMES.map((fileName) => [
        fileName,
        outputEntryManifest(fileName, resolved.files[fileName]),
      ]),
    ),
    built: resolved,
  };
}

export async function verifyWaterHttpWorldWiringArtifacts({
  outputDirectory = WATER_HTTP_WIRING_OUTPUT_DIRECTORY,
  built = null,
} = {}) {
  const resolved = built ?? await buildWaterHttpWorldWiringArtifacts();
  const inspection = await inspectWaterHttpWorldWiringArtifacts({
    outputDirectory,
    built: resolved,
  });
  if (!inspection.ok) {
    const error = new Error(
      `RF-W026 artifact readback failed: `
      + JSON.stringify({
        mismatches: inspection.mismatches,
        unexpectedEntries: inspection.unexpectedEntries,
      }),
    );
    error.inspection = inspection;
    throw error;
  }
  return {
    ok: true,
    checked: inspection.checked,
    matched: inspection.matched,
    mismatches: [],
    unexpectedEntries: [],
    outputs: inspection.outputs,
  };
}

export async function writeWaterHttpWorldWiringArtifacts({
  outputDirectory = WATER_HTTP_WIRING_OUTPUT_DIRECTORY,
  built = null,
} = {}) {
  const resolved = built ?? await buildWaterHttpWorldWiringArtifacts();
  if (fs.existsSync(outputDirectory)) {
    const directoryStat = fs.lstatSync(outputDirectory);
    if (!directoryStat.isDirectory()) {
      throw new Error(
        `RF-W026 output directory is not a regular directory: ${outputDirectory}`,
      );
    }
    const unexpected = fs.readdirSync(outputDirectory)
      .filter((name) => !WATER_HTTP_WIRING_ARTIFACT_NAMES.includes(name));
    if (unexpected.length > 0) {
      throw new Error(
        `RF-W026 output directory contains unexpected entries: `
        + unexpected.sort().join(', '),
      );
    }
  } else {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }
  for (const fileName of WATER_HTTP_WIRING_ARTIFACT_NAMES) {
    const targetPath = path.join(outputDirectory, fileName);
    if (fs.existsSync(targetPath)) {
      const stat = fs.lstatSync(targetPath);
      if (!stat.isFile()) {
        throw new Error(
          `RF-W026 output path is not a regular file: ${fileName}`,
        );
      }
    }
    fs.writeFileSync(targetPath, resolved.files[fileName]);
  }
  return verifyWaterHttpWorldWiringArtifacts({
    outputDirectory,
    built: resolved,
  });
}

export function parseWaterHttpWorldWiringCliArgs(args = []) {
  const options = {
    help: false,
    write: false,
    verify: false,
    noArg: args.length === 0,
    mode: 'readback',
  };
  for (const argument of args) {
    if (argument === '--help') {
      options.help = true;
    } else if (argument === '--write') {
      options.write = true;
    } else if (argument === '--verify') {
      options.verify = true;
    } else {
      throw new Error(`unknown argument: ${argument}`);
    }
  }
  if (options.help && (options.write || options.verify)) {
    throw new Error('--help cannot be combined with --write or --verify');
  }
  if (options.write && options.verify) {
    throw new Error('--write and --verify cannot be combined');
  }
  if (options.help) {
    options.mode = 'help';
  } else if (options.write) {
    options.mode = 'write';
  } else {
    options.verify = true;
    options.mode = 'readback';
  }
  return options;
}

function buildReport({ mode, built, readback }) {
  return {
    mode,
    task: WATER_HTTP_WIRING_TASK,
    issue: WATER_HTTP_WIRING_ISSUE,
    preMappedVersion: PRE_MAPPED_VERSION,
    preMappedChange: PRE_MAPPED_CHANGE,
    publicVersionBaseline: PUBLIC_VERSION_BASELINE,
    status: WATER_RUNTIME_WIRING_STATUS,
    verificationStatus: WATER_HTTP_WIRING_VERIFICATION_STATUS,
    runtimeClaim: false,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    assertions: built.contract.summary.assertions,
    residualCount: built.contract.summary.residualCount,
    httpFilesVerified: built.contract.summary.bindings.exposedHttpFiles,
    worldsVerified: built.contract.summary.worlds.total,
    readback: {
      checked: readback.checked,
      matched: readback.matched,
      mismatches: readback.mismatches,
      unexpectedEntries: readback.unexpectedEntries,
    },
    outputs: readback.outputs,
  };
}

function printHelp() {
  process.stdout.write(
    [
      'Usage: node scripts/verify-rf-w026-water-http-world-wiring.mjs [--write|--verify|--help]',
      '',
      '  --write   build exact-set artifacts and verify byte-for-byte readback',
      '  --verify  recompute and read back existing artifacts (default)',
      '  --help    show this message',
      '',
    ].join('\n'),
  );
}

async function main() {
  const options = parseWaterHttpWorldWiringCliArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  const built = await buildWaterHttpWorldWiringArtifacts();
  if (options.write) {
    const readback = await writeWaterHttpWorldWiringArtifacts({ built });
    process.stdout.write(
      `${JSON.stringify(buildReport({
        mode: 'write',
        built,
        readback,
      }), null, 2)}\n`,
    );
    return;
  }
  try {
    const readback = await verifyWaterHttpWorldWiringArtifacts({ built });
    process.stdout.write(
      `${JSON.stringify(buildReport({
        mode: 'readback',
        built,
        readback,
      }), null, 2)}\n`,
    );
  } catch (error) {
    if (error.inspection) {
      process.stdout.write(
        `${JSON.stringify(buildReport({
          mode: 'readback',
          built,
          readback: error.inspection,
        }), null, 2)}\n`,
      );
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    process.stderr.write(`${error.stack ?? error.message}\n`);
    process.exitCode = 1;
  });
}
