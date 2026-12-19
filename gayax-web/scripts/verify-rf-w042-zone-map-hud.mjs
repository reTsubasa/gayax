#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

export const RF_W042_VERIFIER_SCHEMA =
  'gayax-rf-w042-zone-map-hud-verifier-v1';
export const RF_W042_MANIFEST_SCHEMA =
  'gayax-rf-w042-zone-map-hud-manifest-v1';
export const RF_W042_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'manifest.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W042_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w042-zone-map-hud';
export const RF_W042_SOURCE_INPUT_PATHS = Object.freeze([
  'gayax-web/public/game-app.js',
  'gayax-web/public/index.html',
  'gayax-web/public/rf-w042-zone-map-hud-contract.js',
  'gayax-web/public/zone-map-ux.js',
  'gayax-web/scripts/qa-rf-w042-zone-map-hud-browser.mjs',
  'gayax-web/scripts/qa-rf-w042-zone-map-hud.mjs',
  'gayax-web/scripts/verify-rf-w042-zone-map-hud.mjs',
  'gayax-web/test/rf-w042-zone-map-hud.test.js',
]);
export const RF_W042_SOURCE_FIXTURE_SCHEMA =
  'gayax-rf-w042-zone-map-hud-evidence-fixture-v1';
export const RF_W042_SOURCE_FIXTURE_IDENTIFIER =
  'rf-w042-zone-map-hud/source-observation-v1';
export const RF_W042_SOURCE_FIXTURE_DIRECTORY =
  `gayax-web/fixtures/${RF_W042_SOURCE_FIXTURE_IDENTIFIER}`;
export const RF_W042_SOURCE_FIXTURE_INDEX_FILE = 'snapshot-index.json';
export const RF_W042_SOURCE_FIXTURE_INDEX_PATH =
  `${RF_W042_SOURCE_FIXTURE_DIRECTORY}/${RF_W042_SOURCE_FIXTURE_INDEX_FILE}`;
export const RF_W042_SOURCE_FIXTURE_INDEX_PIN = Object.freeze({
  bytes: 12_573,
  lines: 369,
  sha256:
    'fc2bf963002e87f627327f3e3d4fc504944ac2bbd7dfdce5e23c8e8c4e447b28',
});
export const RF_W042_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES = 487_568;
export const RF_W042_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES = 8_276_002;
export const RF_W042_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256 =
  '6208da9ba62febe4ff434e43f39035575b31484f69d19490ca0c3ac7fbf3849f';
export const RF_W042_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256 =
  '77782caa55cb3840c049fe175a4811378a355e35598d7562595a76aae4003e55';
export const RF_W042_SOURCE_OBSERVATION_BINDING = Object.freeze({
  mode: 'immutable-historical-source-and-browser-witness-fixture',
  schema: RF_W042_SOURCE_FIXTURE_SCHEMA,
  fixtureIdentifier: RF_W042_SOURCE_FIXTURE_IDENTIFIER,
  fixtureDirectory: RF_W042_SOURCE_FIXTURE_DIRECTORY,
  snapshotIndexPath: RF_W042_SOURCE_FIXTURE_INDEX_PATH,
  snapshotIndexPin: RF_W042_SOURCE_FIXTURE_INDEX_PIN,
  exactFileCount: 19,
  sourceFileCount: 8,
  browserWitnessFileCount: 10,
  totalSourceBytes: RF_W042_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
  totalBrowserWitnessBytes:
    RF_W042_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
  aggregateSourceManifestSha256:
    RF_W042_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
  aggregateBrowserWitnessManifestSha256:
    RF_W042_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
  fixedTimestamp: '2026-12-19T00:00:00.000Z',
  historicalSourceBytesFrozen: true,
  historicalBrowserWitnessFrozen: true,
  currentWorkingTreeUsedForHistoricalReadback: false,
  currentWorkingTreeParticipatesInHistoricalExitCode: false,
  currentSourceDiagnosticMode: '--source-drift',
  browserWriteFailClosedOnSourceDrift: true,
  browserWriteFailClosedOnW043Supersession: true,
});
export const RF_W042_HISTORICAL_SOURCE_PINS = Object.freeze([
  Object.freeze({
    key: 'gameApp',
    logicalPath: 'gayax-web/public/game-app.js',
    fixturePath: 'source/gayax-web/public/game-app.js',
    role: 'w042-runtime-game-app-pointer-telemetry-and-cleanup',
    bytes: 273_173,
    lines: 8_342,
    sha256:
      '633bd91cba5854e3030328c007bb0cc46e40e8a71babc1d6b34771c4b3452a3d',
    anchors: Object.freeze([
      "} from './rf-w042-zone-map-hud-contract.js';",
      'canvas.dataset.pointerRotationSource = telemetry.rotationSource;',
      'delete canvas.dataset.pointerRotationSource;',
    ]),
  }),
  Object.freeze({
    key: 'indexHtml',
    logicalPath: 'gayax-web/public/index.html',
    fixturePath: 'source/gayax-web/public/index.html',
    role: 'w042-player-map-shell-and-canvas-surface',
    bytes: 38_054,
    lines: 839,
    sha256:
      'e848252e5cace9db9ad0e05d6e7f26584dc729a0ae91298d47f5a47bac92ef56',
    anchors: Object.freeze(['id="zoneMapCard"', 'id="zoneMapCanvas"']),
  }),
  Object.freeze({
    key: 'w042Contract',
    logicalPath: 'gayax-web/public/rf-w042-zone-map-hud-contract.js',
    fixturePath: 'source/gayax-web/public/rf-w042-zone-map-hud-contract.js',
    role: 'w042-frozen-contract-pointer-descriptor-and-residuals',
    bytes: 30_010,
    lines: 878,
    sha256:
      'a815bef7a9b166640b96645bed9514055362f459c2bd11ec9201c787308a644f',
    anchors: Object.freeze([
      '进入水牢地区。',
      'RF-W042-R01',
      'RF-W042-R06',
    ]),
  }),
  Object.freeze({
    key: 'zoneMapUx',
    logicalPath: 'gayax-web/public/zone-map-ux.js',
    fixturePath: 'source/gayax-web/public/zone-map-ux.js',
    role: 'w042-shared-projection-arrow-and-announcement-model',
    bytes: 11_654,
    lines: 393,
    sha256:
      'a6b488b788151274a6930a6f3df958ffe0939736ec44225663f1fd99097f302f',
    anchors: Object.freeze([
      'export function fitZoneMapLayout(',
      'export function resolveZoneMapArrow(',
      'export function resolveZoneEntryAnnouncement(',
    ]),
  }),
  Object.freeze({
    key: 'browserQa',
    logicalPath:
      'gayax-web/scripts/qa-rf-w042-zone-map-hud-browser.mjs',
    fixturePath:
      'source/gayax-web/scripts/qa-rf-w042-zone-map-hud-browser.mjs',
    role: 'w042-chromium-historical-witness-runner',
    bytes: 54_718,
    lines: 1_456,
    sha256:
      '355ccee2a41d2ced830e68dd1ae7b9204172d78892ac21810fb83d700eeb2817',
    anchors: Object.freeze([
      'crossZoneReplacesMainMapAndAnnouncesOnce',
      '进入水牢地区。',
      '--verify',
    ]),
  }),
  Object.freeze({
    key: 'qa',
    logicalPath: 'gayax-web/scripts/qa-rf-w042-zone-map-hud.mjs',
    fixturePath: 'source/gayax-web/scripts/qa-rf-w042-zone-map-hud.mjs',
    role: 'w042-qa-deterministic-bundle-audit',
    bytes: 8_766,
    lines: 265,
    sha256:
      'cd24ba8cffce3963c8362ef4d5907dde984f15d93a7aaea69be1e59239c0cbfd',
    anchors: Object.freeze([
      'runRfW042LiveAudit',
      'RF_W042_VERIFIER_ARTIFACT_NAMES',
    ]),
  }),
  Object.freeze({
    key: 'verifier',
    logicalPath: 'gayax-web/scripts/verify-rf-w042-zone-map-hud.mjs',
    fixturePath: 'source/gayax-web/scripts/verify-rf-w042-zone-map-hud.mjs',
    role: 'w042-verifier-contract-assertions-and-exact-set',
    bytes: 45_317,
    lines: 1_353,
    sha256:
      'a4e71f142016b4bb12f95e688d6b78a1e1a019757529f2c824057b382b66e4c3',
    anchors: Object.freeze([
      'RF_W042_SOURCE_INPUT_PATHS',
      'RF_W042_ASSERTION_NAMES',
      'gayax-rf-w042-zone-map-hud-manifest-v1',
    ]),
  }),
  Object.freeze({
    key: 'unitTest',
    logicalPath: 'gayax-web/test/rf-w042-zone-map-hud.test.js',
    fixturePath: 'source/gayax-web/test/rf-w042-zone-map-hud.test.js',
    role: 'w042-original-unit-contract-and-source-wiring-tests',
    bytes: 25_876,
    lines: 754,
    sha256:
      'b8c91646b8c9e60a51564367b08bb9ec217057352beeac3626b1ebaa11bb1eb8',
    anchors: Object.freeze([
      'runtime-wiring-is-present-and-source-bounded',
      '399→321',
      'QA/verifier 确定性 4 文件 exact-set',
    ]),
  }),
]);
export const RF_W042_HISTORICAL_BROWSER_WITNESS_PINS = Object.freeze([
  Object.freeze({
    key: 'manifest',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/manifest.json',
    fixturePath: 'browser-witness/manifest.json',
    role: 'w042-browser-artifact-exact-set-and-summary',
    bytes: 2_519,
    lines: 91,
    sha256:
      '065c18921c8383ffff28589bec0b98a49d6aed77c5d53b219a0a1dca961ba817',
  }),
  Object.freeze({
    key: 'reportJson',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/report.json',
    fixturePath: 'browser-witness/report.json',
    role: 'w042-recorded-browser-witness-facts',
    bytes: 45_304,
    lines: 1_355,
    sha256:
      'c17aef9de778ebd2726cb17b446b8f3182f760e6f2768bdedfee853bf8a9e1e0',
  }),
  Object.freeze({
    key: 'reportMarkdown',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/report.md',
    fixturePath: 'browser-witness/report.md',
    role: 'w042-recorded-browser-witness-report',
    bytes: 6_307,
    lines: 79,
    sha256:
      '2bf972c4e5cac5b0c4be802e448e6709e83da40d985f4cbd78f953f52cddbffc',
  }),
  Object.freeze({
    key: 'zone199Screenshot',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/w042-zone-199.png',
    fixturePath: 'browser-witness/w042-zone-199.png',
    role: 'w042-zone199-main-map-initial-pointer',
    bytes: 1_238_319,
    lines: null,
    sha256:
      '1f0ec744171b4398baaf79270f0f87b5065e7d578e1dd649e97f060cda9ebcf2',
  }),
  Object.freeze({
    key: 'zone299Screenshot',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/w042-zone-299.png',
    fixturePath: 'browser-witness/w042-zone-299.png',
    role: 'w042-zone299-main-map-initial-pointer',
    bytes: 1_482_115,
    lines: null,
    sha256:
      '7673f0fb96d73591923303fe154969b90c27988baafe8bb2a752a4dfa3623c2e',
  }),
  Object.freeze({
    key: 'zone399Screenshot',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/w042-zone-399.png',
    fixturePath: 'browser-witness/w042-zone-399.png',
    role: 'w042-zone399-main-map-initial-pointer',
    bytes: 1_278_273,
    lines: null,
    sha256:
      '7d3759201436645b3b6fd7627e08485c6de4f47da5a49dfb71858bfcba583552',
  }),
  Object.freeze({
    key: 'zone399MovingScreenshot',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/w042-zone-399-moving.png',
    fixturePath: 'browser-witness/w042-zone-399-moving.png',
    role: 'w042-zone399-moving-pointer-frame',
    bytes: 1_268_483,
    lines: null,
    sha256:
      '92e673557be631940740e8c12492232d16cc984048ee9915ef9459c91adafa79',
  }),
  Object.freeze({
    key: 'zone399StoppedScreenshot',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/w042-zone-399-stopped.png',
    fixturePath: 'browser-witness/w042-zone-399-stopped.png',
    role: 'w042-zone399-stopped-retained-rotation',
    bytes: 1_262_774,
    lines: null,
    sha256:
      '89e87a85189f3902d560f2b1ca8c172d9009a117bedac92a8cf11d9abd1b20b2',
  }),
  Object.freeze({
    key: 'reconnectScreenshot',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/w042-reconnect-399.png',
    fixturePath: 'browser-witness/w042-reconnect-399.png',
    role: 'w042-reconnect399-initial-frame0',
    bytes: 1_266_807,
    lines: null,
    sha256:
      'e03bbadd105e569515af2ea009938a48ae9a6c319369fcb1280259f9bb5c0be3',
  }),
  Object.freeze({
    key: 'zone321Screenshot',
    logicalOutputPath:
      'gayax-web/output/forward-rf-w042-browser/w042-zone-321.png',
    fixturePath: 'browser-witness/w042-zone-321.png',
    role: 'w042-zone321-cross-zone-map-and-announcement',
    bytes: 425_101,
    lines: null,
    sha256:
      'd445a6e0277caa77f7e8cf4b075cf567a13ac2f61fd7e09c7f84e0699d4a661a',
  }),
]);
export const RF_W042_SOURCE_FIXTURE_EXPECTED_FILES = Object.freeze([
  RF_W042_SOURCE_FIXTURE_INDEX_FILE,
  ...RF_W042_HISTORICAL_SOURCE_PINS.map((entry) => entry.fixturePath),
  ...RF_W042_HISTORICAL_BROWSER_WITNESS_PINS.map(
    (entry) => entry.fixturePath,
  ),
].sort());

const RF_W042_BROWSER_ASSERTION_NAMES = Object.freeze([
  'threeVillagesSeededByPublicApi',
  'zone199MainMapAndInitialPointer',
  'zone299MainMapAndInitialPointer',
  'zone399MainMapAndInitialPointer',
  'mainMapIsNotWorldDrawerOrMinimap',
  'movementProjectsPointerAndRotation',
  'stopRetainsPositionAndRotation',
  'offlineReconnectRestoresCoordinatesAndInitialPointer',
  'crossZoneReplacesMainMapAndAnnouncesOnce',
  'cleanupClearsAllHudTelemetry',
  'browserNetworkAndServerDiagnosticsClean',
]);
const RF_W042_BROWSER_SCREENSHOT_NAMES = Object.freeze([
  'w042-zone-199.png',
  'w042-zone-299.png',
  'w042-zone-399.png',
  'w042-zone-399-moving.png',
  'w042-zone-399-stopped.png',
  'w042-reconnect-399.png',
  'w042-zone-321.png',
]);
const RF_W042_HISTORICAL_FACTS = Object.freeze({
  workItem: 'RF-W042',
  issueRef: '#128',
  round: 124,
  browserWitnessSchema: 'gayax-rf-w042-zone-map-hud-browser-v1',
  browserAssertionsPassed: 11,
  browserAssertionsTotal: 11,
  browserScreenshots: 7,
  browserDiagnosticsClean: true,
  starterZoneIds: Object.freeze(['199', '299', '399']),
  crossZone: Object.freeze({
    fromZoneId: '399',
    toZoneId: '321',
    previousGeneration: 8,
    generation: 9,
    coordsText: '4612, 1814',
    baseMapLayers: 0,
    hasTerrainFallback: true,
    announcementText: '进入水牢地区。',
    announcementMode: 'travel',
    announcementOccurrencesInChat: 1,
  }),
  residualIds: Object.freeze([
    'RF-W042-R01',
    'RF-W042-R02',
    'RF-W042-R03',
    'RF-W042-R04',
    'RF-W042-R05',
    'RF-W042-R06',
  ]),
  zone321SuppressionBoundary:
    'RF-W042-R06 classic321SuppressionMatched=false; modern travel announcement retained historically',
});
const RF_W042_SUPERSESSION_EXISTENCE_PATHS = Object.freeze([
  'gayax-web/public/rf-w043-zone-announcement-contract.js',
  'gayax-web/public/rf-w043-zone-announcement-browser-contract.js',
  'gayax-web/src/zone-announcement-authority.js',
]);
const RF_W042_SUPERSESSION_CONTENT_PATHS = Object.freeze([
  'gayax-web/public/game-app.js',
  'gayax-web/public/index.html',
  'gayax-web/src/realtime.js',
  'gayax-web/src/server.js',
]);
const RF_W042_SUPERSESSION_PATTERN =
  /RF-W043|rf-w043-zone-announcement|zoneAnnouncementAuthority|zone-announcement-authority/;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const RF_W042_BROWSER_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
});
const RF_W042_BROWSER_MIN_SCREENSHOT_BYTES = 50_000;

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W042_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w042-zone-map-hud',
);

const CONTRACT_FILE = 'contract.json';
const MANIFEST_FILE = 'manifest.json';
const REPORT_FILE = 'report.md';
const RESIDUAL_FILE = 'residual-register.json';
const CONTENT_FILES = Object.freeze([
  CONTRACT_FILE,
  REPORT_FILE,
  RESIDUAL_FILE,
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 1;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? lines - 1 : lines;
}

function normalizeRelative(filePath) {
  return filePath.replaceAll('\\', '/');
}

function artifactIdentity(name, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: name,
    bytes: buffer.length,
    lines: text.includes('\u0000') ? null : countLines(buffer),
    sha256: sha256(buffer),
  };
}

function sourceIdentity(relativePath, buffer) {
  return {
    path: normalizeRelative(relativePath),
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function expectedArtifactSet() {
  return [...RF_W042_VERIFIER_ARTIFACT_NAMES].sort();
}

function expectedContentSet() {
  return [...CONTENT_FILES].sort();
}

function mismatch(code, details = {}) {
  return { code, ...details };
}

function assertSame(mismatches, code, actual, expected, details = {}) {
  if (!isDeepStrictEqual(actual, expected)) {
    mismatches.push(mismatch(code, {
      actual,
      expected,
      ...details,
    }));
  }
}

function fixtureReject(code, details = {}) {
  const suffix = Object.keys(details).length > 0
    ? `: ${JSON.stringify(details)}`
    : '';
  const error = new Error(`${code}${suffix}`);
  error.code = code;
  error.details = details;
  throw error;
}

function fixtureGuard(condition, code, details = {}) {
  if (!condition) fixtureReject(code, details);
}

function fixtureEqual(actual, expected, code, details = {}) {
  if (!isDeepStrictEqual(actual, expected)) {
    fixtureReject(code, { actual, expected, ...details });
  }
}

function expectedDirectoriesForFiles(files) {
  const directories = new Set(['']);
  for (const filePath of files) {
    const segments = filePath.split('/');
    segments.pop();
    for (let index = 1; index <= segments.length; index += 1) {
      directories.add(segments.slice(0, index).join('/'));
    }
  }
  return [...directories].sort((left, right) => left.localeCompare(right));
}

function inspectFixtureTree(sourceFixtureRoot, expectedFiles) {
  let rootStat;
  try {
    rootStat = fs.lstatSync(sourceFixtureRoot);
  } catch (error) {
    fixtureReject('source-fixture-directory-unreadable', {
      sourceFixtureRoot,
      reason: error?.code ?? error?.message ?? String(error),
    });
  }
  fixtureGuard(
    !rootStat.isSymbolicLink(),
    'source-fixture-root-is-symlink-or-junction',
    { sourceFixtureRoot },
  );
  fixtureGuard(
    rootStat.isDirectory(),
    'source-fixture-root-not-directory',
    { sourceFixtureRoot },
  );

  const expectedFileSet = [...expectedFiles]
    .sort((left, right) => left.localeCompare(right));
  const expectedDirectorySet = expectedDirectoriesForFiles(expectedFileSet);
  const seenFiles = [];
  const seenDirectories = [];
  const walk = (absoluteDirectory, relativeDirectory) => {
    seenDirectories.push(relativeDirectory);
    const entries = fs.readdirSync(absoluteDirectory, {
      withFileTypes: true,
    }).map((entry) => entry.name).sort(
      (left, right) => left.localeCompare(right),
    );
    for (const name of entries) {
      const relativePath = relativeDirectory
        ? `${relativeDirectory}/${name}`
        : name;
      const absolutePath = path.join(absoluteDirectory, name);
      const entryStat = fs.lstatSync(absolutePath);
      const scope = entryStat.isDirectory() ? 'directory' : 'leaf';
      fixtureGuard(
        !entryStat.isSymbolicLink(),
        'source-fixture-entry-is-symlink-or-junction',
        { relativePath, scope },
      );
      if (entryStat.isDirectory()) {
        fixtureGuard(
          expectedDirectorySet.includes(relativePath),
          'source-fixture-extra-directory',
          { relativePath },
        );
        walk(absolutePath, relativePath);
        continue;
      }
      fixtureGuard(
        entryStat.isFile(),
        'source-fixture-entry-not-regular-file',
        { relativePath },
      );
      fixtureGuard(
        expectedFileSet.includes(relativePath),
        'source-fixture-extra-file',
        { relativePath },
      );
      seenFiles.push(relativePath);
    }
  };
  walk(sourceFixtureRoot, '');
  seenFiles.sort((left, right) => left.localeCompare(right));
  seenDirectories.sort((left, right) => left.localeCompare(right));
  fixtureEqual(
    seenFiles,
    expectedFileSet,
    'source-fixture-exact-file-set-mismatch',
  );
  fixtureEqual(
    seenDirectories,
    expectedDirectorySet,
    'source-fixture-exact-directory-set-mismatch',
  );
  return {
    fileSet: seenFiles,
    directorySet: seenDirectories,
  };
}

function sourceAnchorMetadata(text, anchor) {
  const firstIndex = text.indexOf(anchor);
  return {
    anchor,
    occurrences: text.split(anchor).length - 1,
    firstLine: firstIndex === -1
      ? null
      : text.slice(0, firstIndex).split('\n').length,
  };
}

function aggregateManifestSha256(rows, pathKey) {
  return sha256(Buffer.from(
    [...rows]
      .sort((left, right) => left[pathKey].localeCompare(right[pathKey]))
      .map(
        (entry) => (
          `${entry[pathKey]}\t${entry.bytes}\t${entry.sha256}\n`
        ),
      )
      .join(''),
    'utf8',
  ));
}

function buildExpectedHistoricalIndex({ sourceRows, browserWitnesses }) {
  return {
    schema: RF_W042_SOURCE_FIXTURE_SCHEMA,
    schemaVersion: 1,
    fixtureIdentifier: RF_W042_SOURCE_FIXTURE_IDENTIFIER,
    fixtureStatus:
      'immutable-historical-source-and-browser-witness',
    fixedTimestamp: '2026-12-19T00:00:00.000Z',
    observedWorkItem: 'RF-W042',
    observedIssue: 128,
    observedIssueRef: '#128',
    observedRound: 124,
    snapshotScope: 'observed-w042-working-tree-and-browser-witness',
    claimedGloballyFrozen: true,
    selfExcludedFromFiles: RF_W042_SOURCE_FIXTURE_INDEX_FILE,
    exactFileSet: [...RF_W042_SOURCE_FIXTURE_EXPECTED_FILES],
    sourceCount: sourceRows.length,
    browserWitnessCount: browserWitnesses.length,
    totalSourceBytes: RF_W042_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
    totalBrowserWitnessBytes:
      RF_W042_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
    aggregateSourceManifestSha256:
      RF_W042_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
    aggregateBrowserWitnessManifestSha256:
      RF_W042_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
    sources: sourceRows,
    browserWitnesses,
    historicalFacts: {
      ...RF_W042_HISTORICAL_FACTS,
      starterZoneIds: [...RF_W042_HISTORICAL_FACTS.starterZoneIds],
      crossZone: { ...RF_W042_HISTORICAL_FACTS.crossZone },
      residualIds: [...RF_W042_HISTORICAL_FACTS.residualIds],
    },
  };
}

function pngDimensions(buffer) {
  if (
    !Buffer.isBuffer(buffer)
    || buffer.length < 24
    || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)
    || buffer.subarray(12, 16).toString('ascii') !== 'IHDR'
  ) {
    return null;
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function inspectHistoricalBrowserWitness({
  rows,
  buffersByKey,
  index,
}) {
  const mismatches = [];
  const reject = (code, details = {}) => {
    mismatches.push({ code, ...details });
  };
  const requireWitness = (condition, code, details = {}) => {
    if (!condition) reject(code, details);
  };
  const rowByKey = new Map(rows.map((entry) => [entry.key, entry]));
  const rowByFixturePath = new Map(
    rows.map((entry) => [entry.fixturePath, entry]),
  );
  const manifestRow = rowByKey.get('manifest');
  const reportJsonRow = rowByKey.get('reportJson');
  const reportMarkdownRow = rowByKey.get('reportMarkdown');
  requireWitness(Boolean(manifestRow), 'manifest-row-missing');
  requireWitness(Boolean(reportJsonRow), 'report-json-row-missing');
  requireWitness(Boolean(reportMarkdownRow), 'report-md-row-missing');
  if (!manifestRow || !reportJsonRow || !reportMarkdownRow) {
    fixtureReject('source-fixture-browser-witness-invalid', {
      mismatches,
    });
  }
  const manifestBuffer = buffersByKey.get('manifest');
  const reportJsonBuffer = buffersByKey.get('reportJson');
  const reportMarkdownBuffer = buffersByKey.get('reportMarkdown');
  let manifest = null;
  let report = null;
  try {
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    reject('manifest-invalid-json', {
      message: error?.message ?? String(error),
    });
  }
  try {
    report = JSON.parse(reportJsonBuffer.toString('utf8'));
  } catch (error) {
    reject('report-invalid-json', {
      message: error?.message ?? String(error),
    });
  }
  if (!manifest || !report) {
    fixtureReject('source-fixture-browser-witness-invalid', {
      mismatches,
    });
  }

  const expectedWitnessFileSet = rows
    .map((entry) => entry.fixturePath.replace(/^browser-witness\//, ''))
    .sort();
  const manifestFileSet = Array.isArray(manifest.exactFileSet)
    ? [...manifest.exactFileSet].sort()
    : [];
  requireWitness(
    isDeepStrictEqual(expectedWitnessFileSet, manifestFileSet),
    'manifest-exact-file-set-mismatch',
    { expected: expectedWitnessFileSet, actual: manifestFileSet },
  );
  requireWitness(
    manifest.schema === 'gayax-rf-w042-zone-map-hud-browser-manifest-v1',
    'manifest-schema-mismatch',
  );
  requireWitness(
    manifest.selfExcluded === 'manifest.json',
    'manifest-self-exclusion-mismatch',
  );
  requireWitness(
    manifest.outputsExcludeManifestHash === true,
    'manifest-self-hash-policy-mismatch',
  );
  requireWitness(
    manifest.generatedAt === '2026-12-19T00:00:00.000Z',
    'manifest-generated-at-mismatch',
  );
  requireWitness(
    manifest.workItem === 'RF-W042' && manifest.issue === '#128',
    'manifest-identity-mismatch',
  );
  requireWitness(manifest.status === 'passed', 'manifest-status-not-passed');
  requireWitness(
    !manifestBuffer.toString('utf8').includes(sha256(manifestBuffer)),
    'manifest-self-hash-violation',
  );
  const manifestFileRecords = Array.isArray(manifest.files)
    ? manifest.files
    : [];
  const expectedManifestRecords = rows.filter(
    (entry) => entry.key !== 'manifest',
  );
  requireWitness(
    manifestFileRecords.length === expectedManifestRecords.length,
    'manifest-file-record-count-mismatch',
    {
      actual: manifestFileRecords.length,
      expected: expectedManifestRecords.length,
    },
  );
  const manifestRecordByPath = new Map();
  for (const entry of expectedManifestRecords) {
    const relativeName = entry.fixturePath.replace(/^browser-witness\//, '');
    const record = manifestFileRecords.find(
      (candidate) => candidate.path === relativeName,
    );
    if (!record) {
      reject('manifest-file-record-missing', { path: relativeName });
      continue;
    }
    manifestRecordByPath.set(relativeName, record);
    requireWitness(
      record.bytes === entry.bytes
        && record.lines === entry.lines
        && record.sha256 === entry.sha256,
      'manifest-file-record-mismatch',
      { path: relativeName },
    );
  }

  for (const row of rows.filter((entry) => entry.fixturePath.endsWith('.png'))) {
    const buffer = buffersByKey.get(row.key);
    const dimensions = pngDimensions(buffer);
    requireWitness(
      Boolean(dimensions),
      'screenshot-invalid-png',
      { path: row.fixturePath },
    );
    if (dimensions) {
      requireWitness(
        dimensions.width === RF_W042_BROWSER_VIEWPORT.width
          && dimensions.height === RF_W042_BROWSER_VIEWPORT.height,
        'screenshot-dimensions-mismatch',
        { path: row.fixturePath, dimensions },
      );
    }
    requireWitness(
      buffer.length >= RF_W042_BROWSER_MIN_SCREENSHOT_BYTES,
      'screenshot-too-small',
      { path: row.fixturePath, bytes: buffer.length },
    );
  }

  const expectedBrowserSummary = {
    assertionsPassed: 11,
    assertionsTotal: 11,
    screenshots: 7,
    browserConsoleErrors: 0,
    browserPageErrors: 0,
    requestFailures: 0,
    failedResponses: 0,
    serverErrors: 0,
  };
  requireWitness(
    isDeepStrictEqual(manifest.summary, expectedBrowserSummary),
    'manifest-summary-mismatch',
    { actual: manifest.summary, expected: expectedBrowserSummary },
  );
  requireWitness(
    report.schema === 'gayax-rf-w042-zone-map-hud-browser-v1',
    'report-schema-mismatch',
  );
  requireWitness(
    report.generatedAt === '2026-12-19T00:00:00.000Z',
    'report-generated-at-mismatch',
  );
  requireWitness(
    report.workItem === 'RF-W042'
      && report.issue === '#128'
      && report.issueNumber === 128
      && report.round === 124,
    'report-identity-mismatch',
  );
  requireWitness(report.status === 'passed', 'report-status-not-passed');
  const assertionNames = Object.keys(report.assertions ?? {}).sort();
  requireWitness(
    isDeepStrictEqual(
      assertionNames,
      [...RF_W042_BROWSER_ASSERTION_NAMES].sort(),
    ),
    'report-assertion-set-mismatch',
  );
  requireWitness(
    Object.values(report.assertions ?? {}).every(
      (value) => value === true,
    ),
    'report-assertions-not-all-passed',
  );
  requireWitness(
    report.diagnosticsSummary?.clean === true
      && ['consoleErrors', 'pageErrors', 'requestFailures', 'failedResponses']
        .every(
          (key) => Array.isArray(report.diagnosticsSummary?.[key])
            && report.diagnosticsSummary[key].length === 0,
        ),
    'report-diagnostics-not-clean',
  );
  requireWitness(
    isDeepStrictEqual(report.summary, expectedBrowserSummary),
    'report-summary-mismatch',
    { actual: report.summary, expected: expectedBrowserSummary },
  );
  requireWitness(
    isDeepStrictEqual(manifest.summary, report.summary),
    'manifest-report-summary-mismatch',
  );
  requireWitness(
    isDeepStrictEqual(
      Object.keys(report.steps?.villages ?? {}).sort(),
      ['199', '299', '399'],
    ),
    'report-starter-village-set-mismatch',
  );
  requireWitness(
    report.steps?.seededCharacters?.length === 3
      && report.steps.seededCharacters.every(
        (entry) => ['199', '299', '399'].includes(String(entry.zoneId)),
      ),
    'report-seeded-characters-mismatch',
  );
  const crossZone = report.steps?.crossZone;
  requireWitness(Boolean(crossZone), 'report-cross-zone-missing');
  if (crossZone) {
    requireWitness(
      crossZone.zoneId === '321'
        && crossZone.previousGeneration === 8
        && crossZone.generation === 9
        && crossZone.announcementOccurrencesInChat === 1,
      'report-cross-zone-transition-mismatch',
    );
    requireWitness(
      crossZone.state?.world === '水牢'
        && crossZone.state?.coords === '4612, 1814'
        && crossZone.state?.title === '水牢'
        && crossZone.state?.source === '区域地形图'
        && crossZone.state?.aria
          === '当前区域主地图：水牢。区域地形图。'
        && crossZone.state?.coverage === '0.000'
        && crossZone.state?.layers === 0
        && crossZone.state?.fallback === 'true',
      'report-zone321-state-mismatch',
    );
    requireWitness(
      crossZone.state?.announcement === '进入水牢地区。'
        && crossZone.state?.announcementZone === '321'
        && crossZone.state?.announcementMode === 'travel'
        && crossZone.state?.announcementOccurrencesInChat === 1
        && crossZone.state?.chat === '进入水牢地区。',
      'report-zone321-announcement-mismatch',
    );
  }
  const reportResiduals = Array.isArray(report.residuals)
    ? report.residuals
    : [];
  requireWitness(
    reportResiduals.length === 6
      && RF_W042_HISTORICAL_FACTS.residualIds.every(
        (id, position) => reportResiduals[position].startsWith(`${id} `),
      ),
    'report-residual-set-mismatch',
  );
  requireWitness(
    (report.boundaries ?? []).some(
      (entry) => entry.includes('RF-W042-R06')
        && entry.includes('bit0'),
    ),
    'report-zone321-boundary-missing',
  );
  const screenshotNames = (report.screenshots ?? [])
    .map((entry) => entry.path)
    .sort();
  requireWitness(
    isDeepStrictEqual(
      screenshotNames,
      [...RF_W042_BROWSER_SCREENSHOT_NAMES].sort(),
    ),
    'report-screenshot-set-mismatch',
  );
  for (const screenshot of report.screenshots ?? []) {
    const fixturePath = `browser-witness/${screenshot.path}`;
    const row = rowByFixturePath.get(fixturePath);
    const manifestRecord = manifestRecordByPath.get(screenshot.path);
    if (!row || !manifestRecord) {
      reject('report-screenshot-row-missing', {
        path: screenshot.path,
      });
      continue;
    }
    requireWitness(
      screenshot.bytes === row.bytes
        && screenshot.sha256 === row.sha256
        && screenshot.width === RF_W042_BROWSER_VIEWPORT.width
        && screenshot.height === RF_W042_BROWSER_VIEWPORT.height,
      'report-screenshot-identity-mismatch',
      { path: screenshot.path },
    );
    requireWitness(
      manifestRecord.bytes === screenshot.bytes
        && manifestRecord.sha256 === screenshot.sha256,
      'screenshot-manifest-mismatch',
      { path: screenshot.path },
    );
  }
  const reportMarkdownText = reportMarkdownBuffer.toString('utf8');
  requireWitness(
    reportMarkdownText.includes('进入水牢地区。')
      && reportMarkdownText.includes('11/11')
      && reportMarkdownText.includes('RF-W042-R06'),
    'report-markdown-content-mismatch',
  );
  if (mismatches.length > 0) {
    fixtureReject('source-fixture-browser-witness-invalid', {
      mismatches,
    });
  }
  return {
    schema: 'gayax-rf-w042-historical-browser-witness-v1',
    status: 'verified',
    fixtureIdentifier: RF_W042_SOURCE_FIXTURE_IDENTIFIER,
    manifestPin: {
      bytes: manifestRow.bytes,
      lines: manifestRow.lines,
      sha256: manifestRow.sha256,
    },
    reportJsonPin: {
      bytes: reportJsonRow.bytes,
      lines: reportJsonRow.lines,
      sha256: reportJsonRow.sha256,
    },
    reportMarkdownPin: {
      bytes: reportMarkdownRow.bytes,
      lines: reportMarkdownRow.lines,
      sha256: reportMarkdownRow.sha256,
    },
    assertionsPassed: 11,
    assertionsTotal: 11,
    screenshotCount: 7,
    diagnosticsClean: true,
    crossZone: { ...RF_W042_HISTORICAL_FACTS.crossZone },
    residualIds: [...RF_W042_HISTORICAL_FACTS.residualIds],
    manifest,
    report,
  };
}

export function loadRfW042HistoricalFixture({
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
  bufferOverrides = new Map(),
} = {}) {
  const resolvedRoot = path.resolve(
    rootDirectory,
    sourceFixtureRoot ?? RF_W042_SOURCE_FIXTURE_DIRECTORY,
  );
  const tree = inspectFixtureTree(
    resolvedRoot,
    RF_W042_SOURCE_FIXTURE_EXPECTED_FILES,
  );
  const overrides = bufferOverrides instanceof Map
    ? bufferOverrides
    : new Map();
  const files = new Map();
  for (const relativePath of tree.fileSet) {
    const absolutePath = path.join(resolvedRoot, relativePath);
    const diskBuffer = fs.readFileSync(absolutePath);
    const override = overrides.get(relativePath)
      ?? overrides.get(normalizeRelative(absolutePath));
    files.set(
      relativePath,
      override === undefined
        ? diskBuffer
        : Buffer.isBuffer(override)
          ? Buffer.from(override)
          : Buffer.from(String(override), 'utf8'),
    );
  }
  const indexBuffer = files.get(RF_W042_SOURCE_FIXTURE_INDEX_FILE);
  const indexIdentity = artifactIdentity(
    RF_W042_SOURCE_FIXTURE_INDEX_FILE,
    indexBuffer,
  );
  fixtureEqual(
    {
      bytes: indexIdentity.bytes,
      lines: indexIdentity.lines,
      sha256: indexIdentity.sha256,
    },
    RF_W042_SOURCE_FIXTURE_INDEX_PIN,
    'source-fixture-index-identity-mismatch',
  );
  let storedIndex;
  try {
    storedIndex = JSON.parse(indexBuffer.toString('utf8'));
  } catch (error) {
    fixtureReject('source-fixture-index-invalid-json', {
      message: error?.message ?? String(error),
    });
  }
  const sourceRows = RF_W042_HISTORICAL_SOURCE_PINS.map((pin) => {
    const buffer = files.get(pin.fixturePath);
    const identity = {
      bytes: buffer.length,
      lines: countLines(buffer),
      sha256: sha256(buffer),
    };
    fixtureEqual(
      identity,
      { bytes: pin.bytes, lines: pin.lines, sha256: pin.sha256 },
      'source-fixture-source-identity-mismatch',
      { path: pin.logicalPath },
    );
    const text = buffer.toString('utf8');
    const anchors = pin.anchors.map((anchor) => (
      sourceAnchorMetadata(text, anchor)
    ));
    fixtureGuard(
      anchors.every(
        (entry) => entry.occurrences > 0
          && Number.isInteger(entry.firstLine),
      ),
      'source-fixture-anchor-missing',
      { path: pin.logicalPath },
    );
    return {
      key: pin.key,
      logicalPath: pin.logicalPath,
      fixturePath: pin.fixturePath,
      role: pin.role,
      bytes: identity.bytes,
      lines: identity.lines,
      sha256: identity.sha256,
      anchors,
    };
  });
  const browserWitnesses = RF_W042_HISTORICAL_BROWSER_WITNESS_PINS.map(
    (pin) => {
      const buffer = files.get(pin.fixturePath);
      const identity = {
        bytes: buffer.length,
        lines: pin.fixturePath.endsWith('.png')
          ? null
          : countLines(buffer),
        sha256: sha256(buffer),
      };
      fixtureEqual(
        identity,
        { bytes: pin.bytes, lines: pin.lines, sha256: pin.sha256 },
        'source-fixture-browser-witness-identity-mismatch',
        { path: pin.logicalOutputPath },
      );
      return {
        key: pin.key,
        logicalOutputPath: pin.logicalOutputPath,
        fixturePath: pin.fixturePath,
        role: pin.role,
        bytes: identity.bytes,
        lines: identity.lines,
        sha256: identity.sha256,
      };
    },
  );
  const totalSourceBytes = sourceRows.reduce(
    (total, entry) => total + entry.bytes,
    0,
  );
  const totalBrowserWitnessBytes = browserWitnesses.reduce(
    (total, entry) => total + entry.bytes,
    0,
  );
  fixtureEqual(
    {
      totalSourceBytes,
      aggregateSourceManifestSha256:
        aggregateManifestSha256(sourceRows, 'logicalPath'),
      totalBrowserWitnessBytes,
      aggregateBrowserWitnessManifestSha256:
        aggregateManifestSha256(browserWitnesses, 'logicalOutputPath'),
    },
    {
      totalSourceBytes: RF_W042_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
      aggregateSourceManifestSha256:
        RF_W042_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
      totalBrowserWitnessBytes:
        RF_W042_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
      aggregateBrowserWitnessManifestSha256:
        RF_W042_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
    },
    'source-fixture-aggregate-mismatch',
  );
  const expectedIndex = buildExpectedHistoricalIndex({
    sourceRows,
    browserWitnesses,
  });
  fixtureEqual(
    storedIndex,
    expectedIndex,
    'source-fixture-index-content-mismatch',
  );
  fixtureGuard(
    storedIndex.selfExcludedFromFiles
      === RF_W042_SOURCE_FIXTURE_INDEX_FILE
      && storedIndex.exactFileSet.includes(
        RF_W042_SOURCE_FIXTURE_INDEX_FILE,
      )
      && !storedIndex.sources.some(
        (entry) => entry.fixturePath === RF_W042_SOURCE_FIXTURE_INDEX_FILE,
      ),
    'source-fixture-index-self-exclusion-mismatch',
  );
  const sourceBuffersByKey = new Map(
    sourceRows.map((entry) => [entry.key, files.get(entry.fixturePath)]),
  );
  const sourceBuffersByLogicalPath = new Map(
    sourceRows.map(
      (entry) => [entry.logicalPath, files.get(entry.fixturePath)],
    ),
  );
  const browserWitnessBuffersByKey = new Map(
    browserWitnesses.map(
      (entry) => [entry.key, files.get(entry.fixturePath)],
    ),
  );
  const browserWitness = inspectHistoricalBrowserWitness({
    rows: browserWitnesses,
    buffersByKey: browserWitnessBuffersByKey,
    index: storedIndex,
  });
  return {
    schema: RF_W042_SOURCE_FIXTURE_SCHEMA,
    fixtureIdentifier: RF_W042_SOURCE_FIXTURE_IDENTIFIER,
    fixtureDirectory: RF_W042_SOURCE_FIXTURE_DIRECTORY,
    resolvedRoot,
    browserWitnessDirectory: path.join(resolvedRoot, 'browser-witness'),
    exactFileSet: tree.fileSet,
    directorySet: tree.directorySet,
    index: storedIndex,
    indexIdentity,
    files,
    sourceRows,
    sourceBuffersByKey,
    sourceBuffersByLogicalPath,
    browserWitnesses,
    browserWitnessBuffersByKey,
    browserWitness,
  };
}

async function loadRfW042HistoricalModules(fixture) {
  const zoneMapUxPath = path.join(
    fixture.resolvedRoot,
    'source',
    'gayax-web',
    'public',
    'zone-map-ux.js',
  );
  const contractPath = path.join(
    fixture.resolvedRoot,
    'source',
    'gayax-web',
    'public',
    'rf-w042-zone-map-hud-contract.js',
  );
  const zoneMapUx = await import(pathToFileURL(zoneMapUxPath).href);
  const contract = await import(pathToFileURL(contractPath).href);
  const zoneMapPin = RF_W042_HISTORICAL_SOURCE_PINS.find(
    (entry) => entry.key === 'zoneMapUx',
  );
  fixtureGuard(
    contract.RF_W042_ZONE_MAP_UX_SHA256 === zoneMapPin.sha256,
    'source-fixture-zone-map-ux-hash-binding-mismatch',
  );
  const requiredContractExports = [
    'RF_W042_ASSERTION_NAMES',
    'RF_W042_CLASSIC_EVIDENCE',
    'RF_W042_CONTRACT_SCHEMA',
    'RF_W042_GENERATED_AT',
    'RF_W042_HUD_DATASET_ATTRIBUTES',
    'RF_W042_HUD_DATASET_KEYS',
    'RF_W042_ISSUE',
    'RF_W042_ISSUE_NUMBER',
    'RF_W042_RESIDUAL_REGISTER_SCHEMA',
    'RF_W042_RESIDUAL_SPECS',
    'RF_W042_ROUND',
    'RF_W042_WORK_ITEM',
    'assertRfW042ContractInvariants',
    'assertRfW042ResidualRegisterInvariants',
    'buildRfW042Contract',
    'buildRfW042ResidualRegister',
    'inspectRfW042SourceWiring',
    'resolveZoneMapPointerTelemetry',
    'stableJson',
  ];
  const requiredZoneMapUxExports = [
    'fitZoneMapLayout',
    'resolveZoneEntryAnnouncement',
    'resolveZoneMapArrow',
    'worldToZoneMapCanvasPoint',
  ];
  fixtureGuard(
    requiredContractExports.every(
      (name) => contract[name] !== undefined,
    ),
    'source-fixture-contract-exports-mismatch',
  );
  fixtureGuard(
    requiredZoneMapUxExports.every(
      (name) => zoneMapUx[name] !== undefined,
    ),
    'source-fixture-zone-map-ux-exports-mismatch',
  );
  return { contract, zoneMapUx };
}

const DEFAULT_HISTORICAL_FIXTURE = loadRfW042HistoricalFixture();
const DEFAULT_HISTORICAL_MODULES = await loadRfW042HistoricalModules(
  DEFAULT_HISTORICAL_FIXTURE,
);

export function getRfW042HistoricalFixture() {
  return DEFAULT_HISTORICAL_FIXTURE;
}

export function getRfW042HistoricalModules() {
  return DEFAULT_HISTORICAL_MODULES;
}

export function inspectRfW042SourceInputs(
  overrides = new Map(),
  fixture = DEFAULT_HISTORICAL_FIXTURE,
) {
  const lookup = overrides instanceof Map ? overrides : new Map();
  return new Map(fixture.sourceRows.map((row) => {
    const normalized = normalizeRelative(row.logicalPath);
    const override = lookup.get(normalized) ?? lookup.get(row.logicalPath);
    const historical = fixture.sourceBuffersByLogicalPath.get(normalized);
    const buffer = override === undefined
      ? Buffer.from(historical)
      : Buffer.isBuffer(override)
        ? Buffer.from(override)
        : Buffer.from(String(override), 'utf8');
    return [normalized, buffer];
  }));
}

function inspectCurrentSourceRootBoundary(currentSourceRoot) {
  fixtureGuard(
    typeof currentSourceRoot === 'string'
      && currentSourceRoot.trim().length > 0,
    'current-source-root-invalid',
  );
  const resolvedRoot = path.resolve(currentSourceRoot);
  let rootStat;
  try {
    rootStat = fs.lstatSync(resolvedRoot);
  } catch (error) {
    fixtureReject('current-source-root-unreadable', {
      currentSourceRoot: resolvedRoot,
      reason: error?.code ?? error?.message ?? String(error),
    });
  }
  fixtureGuard(
    !rootStat.isSymbolicLink(),
    'current-source-root-is-symlink-or-junction',
    { currentSourceRoot: resolvedRoot },
  );
  fixtureGuard(
    rootStat.isDirectory(),
    'current-source-root-not-directory',
    { currentSourceRoot: resolvedRoot },
  );
  return resolvedRoot;
}

function pathContains(root, target) {
  const relative = path.relative(root, target);
  return (
    relative === ''
    || (
      relative !== '..'
      && !relative.startsWith(`..${path.sep}`)
      && !path.isAbsolute(relative)
    )
  );
}

function inspectCurrentSourcePathBoundary(
  resolvedRoot,
  logicalPath,
) {
  fixtureGuard(
    typeof logicalPath === 'string' && logicalPath.length > 0,
    'current-source-logical-path-invalid',
    { logicalPath },
  );
  const normalizedPath = logicalPath.replaceAll('\\', '/');
  fixtureGuard(
    !path.isAbsolute(logicalPath)
      && normalizedPath === logicalPath
      && !normalizedPath.split('/').some(
        (segment) => segment === '' || segment === '.' || segment === '..',
      ),
    'current-source-logical-path-invalid',
    { logicalPath },
  );
  const segments = logicalPath.split('/');
  let cursor = resolvedRoot;
  for (let index = 0; index < segments.length; index += 1) {
    cursor = path.join(cursor, segments[index]);
    fixtureGuard(
      pathContains(resolvedRoot, cursor),
      'current-source-path-escapes-root',
      { logicalPath },
    );
    let stat;
    try {
      stat = fs.lstatSync(cursor);
    } catch (error) {
      if (error?.code === 'ENOENT') {
        return {
          target: cursor,
          stat: null,
          boundary: 'missing',
        };
      }
      fixtureReject('current-source-path-unreadable', {
        logicalPath,
        reason: error?.code ?? error?.message ?? String(error),
      });
    }
    if (stat.isSymbolicLink()) {
      fixtureReject(
        index === segments.length - 1
          ? 'current-source-leaf-is-symlink-or-junction'
          : 'current-source-nested-is-symlink-or-junction',
        { logicalPath, target: cursor },
      );
    }
    if (index < segments.length - 1 && !stat.isDirectory()) {
      fixtureReject('current-source-ancestor-not-directory', {
        logicalPath,
        segment: segments.slice(0, index + 1).join('/'),
      });
    }
    if (index === segments.length - 1) {
      return {
        target: cursor,
        stat,
        boundary: stat.isFile() ? 'regular-file' : 'non-regular',
      };
    }
  }
  fixtureReject('current-source-path-unresolved', { logicalPath });
}

export function inspectRfW042SourceDrift({
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
  currentSourceRoot = rootDirectory,
} = {}) {
  const fixture = loadRfW042HistoricalFixture({
    repoRoot: rootDirectory,
    sourceFixtureRoot,
  });
  const historicalBundle = (
    fixture.resolvedRoot
    === path.resolve(repoRoot, RF_W042_SOURCE_FIXTURE_DIRECTORY)
  )
    ? createRfW042Bundle()
    : createRfW042Bundle({
      sourceFixtureRoot: fixture.resolvedRoot,
    });
  const historicalIntegrity = verifyRfW042BundleIntegrity(
    historicalBundle,
  );
  fixtureEqual(
    historicalIntegrity.status,
    'verified',
    'source-drift-historical-readback-not-verified',
    { mismatches: historicalIntegrity.mismatches },
  );
  const resolvedCurrentRoot = inspectCurrentSourceRootBoundary(
    currentSourceRoot,
  );
  const sourceEntries = [];
  const anchorEntries = [];
  for (const historical of fixture.sourceRows) {
    const boundary = inspectCurrentSourcePathBoundary(
      resolvedCurrentRoot,
      historical.logicalPath,
    );
    let status;
    let reason = null;
    let actual = null;
    let currentText = null;
    if (!boundary.stat) {
      status = 'missing';
      reason = 'missing';
    } else if (!boundary.stat.isFile()) {
      status = 'drifted';
      reason = 'non-regular';
    } else {
      const buffer = fs.readFileSync(boundary.target);
      actual = {
        bytes: buffer.length,
        lines: countLines(buffer),
        sha256: sha256(buffer),
      };
      currentText = buffer.toString('utf8');
      status = (
        actual.bytes === historical.bytes
        && actual.lines === historical.lines
        && actual.sha256 === historical.sha256
      )
        ? 'unchanged'
        : 'drifted';
      reason = status === 'unchanged'
        ? null
        : 'source-identity-mismatch';
    }
    const currentAnchors = historical.anchors.map((anchor) => {
      const current = typeof currentText === 'string'
        ? sourceAnchorMetadata(currentText, anchor.anchor)
        : {
          anchor: anchor.anchor,
          occurrences: 0,
          firstLine: null,
        };
      const occurrenceDrift = current.occurrences !== anchor.occurrences;
      const lineDrift = current.firstLine !== anchor.firstLine;
      const entry = {
        sourceKey: historical.key,
        logicalPath: historical.logicalPath,
        anchor: anchor.anchor,
        historicalOccurrences: anchor.occurrences,
        currentOccurrences: current.occurrences,
        historicalFirstLine: anchor.firstLine,
        currentFirstLine: current.firstLine,
        occurrenceDrift,
        lineDrift,
        exact: !occurrenceDrift && !lineDrift,
      };
      anchorEntries.push(entry);
      return entry;
    });
    sourceEntries.push({
      key: historical.key,
      logicalPath: historical.logicalPath,
      fixturePath: historical.fixturePath,
      status,
      reason,
      byteDrift: status !== 'unchanged',
      expected: {
        bytes: historical.bytes,
        lines: historical.lines,
        sha256: historical.sha256,
      },
      actual,
      anchors: {
        checkedCount: currentAnchors.length,
        exactCount: currentAnchors.filter((entry) => entry.exact).length,
        driftCount: currentAnchors.filter((entry) => !entry.exact).length,
        entries: currentAnchors,
      },
    });
  }
  const byteDrift = {
    sourceRootBoundary: 'current-working-tree-read-only',
    rootLstatRegularDirectory: true,
    nestedJunctionsRejected: true,
    leafJunctionsRejected: true,
    lexicalPathContainmentVerified: true,
    checkedSourceCount: sourceEntries.length,
    unchangedSourceCount: sourceEntries.filter(
      (entry) => entry.status === 'unchanged',
    ).length,
    driftedSourceCount: sourceEntries.filter(
      (entry) => entry.status === 'drifted',
    ).length,
    missingSourceCount: sourceEntries.filter(
      (entry) => entry.status === 'missing',
    ).length,
    totalHistoricalBytes: fixture.index.totalSourceBytes,
    totalCurrentBytes: sourceEntries.reduce(
      (total, entry) => total + (entry.actual?.bytes ?? 0),
      0,
    ),
    entries: sourceEntries,
  };
  const anchorDrift = {
    checkedCount: anchorEntries.length,
    exactCount: anchorEntries.filter((entry) => entry.exact).length,
    driftCount: anchorEntries.filter((entry) => !entry.exact).length,
    entries: anchorEntries,
  };
  const driftDetected = (
    byteDrift.driftedSourceCount > 0
    || byteDrift.missingSourceCount > 0
    || anchorDrift.driftCount > 0
  );
  return {
    mode: 'source-drift',
    workItem: 'RF-W042',
    issue: '#132',
    sourceDriftIssue: '#132',
    status: driftDetected ? 'drift-detected' : 'no-drift',
    driftDetected,
    historicalReadback: {
      status: historicalIntegrity.status,
      assertions:
        historicalBundle.manifest.summary.assertionsPassed,
      assertionsTotal:
        historicalBundle.manifest.summary.assertionsTotal,
      fixtureOnly: true,
      currentWorkingTreeRead: false,
      fixtureIdentifier: RF_W042_SOURCE_FIXTURE_IDENTIFIER,
      snapshotIndexSha256: fixture.indexIdentity.sha256,
      browserWitnessStatus: fixture.browserWitness.status,
    },
    sourceFixture: {
      schema: RF_W042_SOURCE_FIXTURE_SCHEMA,
      fixtureIdentifier: RF_W042_SOURCE_FIXTURE_IDENTIFIER,
      fixtureDirectory: RF_W042_SOURCE_FIXTURE_DIRECTORY,
      snapshotIndexPin: { ...RF_W042_SOURCE_FIXTURE_INDEX_PIN },
      exactFileCount: RF_W042_SOURCE_FIXTURE_EXPECTED_FILES.length,
      sourceFileCount: fixture.sourceRows.length,
      browserWitnessFileCount: fixture.browserWitnesses.length,
      totalSourceBytes: RF_W042_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
      totalBrowserWitnessBytes:
        RF_W042_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
      aggregateSourceManifestSha256:
        RF_W042_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
      aggregateBrowserWitnessManifestSha256:
        RF_W042_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
    },
    byteDrift,
    anchorDrift,
    readonlyBoundary: {
      currentProductModulesImported: false,
      currentSourcesParticipateInHistoricalExitCode: false,
      historicalFixtureModified: false,
      currentSourceRoot: resolvedCurrentRoot,
    },
  };
}

export function inspectRfW042Supersession({
  repoRoot: rootDirectory = repoRoot,
  currentSourceRoot = rootDirectory,
} = {}) {
  const resolvedRoot = inspectCurrentSourceRootBoundary(
    currentSourceRoot,
  );
  const signals = [];
  for (const logicalPath of RF_W042_SUPERSESSION_EXISTENCE_PATHS) {
    const boundary = inspectCurrentSourcePathBoundary(
      resolvedRoot,
      logicalPath,
    );
    if (!boundary.stat) continue;
    signals.push({
      kind: boundary.stat.isFile()
        ? 'rf-w043-module-present'
        : 'rf-w043-module-non-regular',
      path: logicalPath,
    });
  }
  for (const logicalPath of RF_W042_SUPERSESSION_CONTENT_PATHS) {
    const boundary = inspectCurrentSourcePathBoundary(
      resolvedRoot,
      logicalPath,
    );
    if (!boundary.stat) continue;
    if (!boundary.stat.isFile()) {
      signals.push({
        kind: 'supersession-source-non-regular',
        path: logicalPath,
      });
      continue;
    }
    const text = fs.readFileSync(boundary.target, 'utf8');
    const matches = [...new Set(
      text.match(
        new RegExp(RF_W042_SUPERSESSION_PATTERN.source, 'g'),
      ) ?? [],
    )];
    if (matches.length > 0) {
      signals.push({
        kind: 'rf-w043-runtime-reference',
        path: logicalPath,
        markers: matches,
      });
    }
  }
  return {
    schema: 'gayax-rf-w042-w043-supersession-check-v1',
    checkedRoot: resolvedRoot,
    superseded: signals.length > 0,
    supersededBy: signals.length > 0 ? 'RF-W043' : null,
    signals,
    readonlyBoundary: {
      writesPerformed: false,
      w043FilesModified: false,
    },
  };
}

export function inspectRfW042BrowserWriteGuard({
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
  currentSourceRoot = rootDirectory,
  supersessionRoot = currentSourceRoot,
} = {}) {
  const blockingReasons = [];
  let drift = null;
  let supersession = null;
  try {
    drift = inspectRfW042SourceDrift({
      repoRoot: rootDirectory,
      sourceFixtureRoot,
      currentSourceRoot,
    });
    if (drift.driftDetected) {
      blockingReasons.push({
        code: 'source-drift-detected',
        unchanged: drift.byteDrift.unchangedSourceCount,
        drifted: drift.byteDrift.driftedSourceCount,
        missing: drift.byteDrift.missingSourceCount,
        driftedPaths: drift.byteDrift.entries
          .filter((entry) => entry.status !== 'unchanged')
          .map((entry) => ({
            path: entry.logicalPath,
            status: entry.status,
          })),
      });
    }
  } catch (error) {
    blockingReasons.push({
      code: 'source-drift-check-failed',
      message: error?.message ?? String(error),
    });
  }
  try {
    supersession = inspectRfW042Supersession({
      repoRoot: rootDirectory,
      currentSourceRoot: supersessionRoot,
    });
    if (supersession.superseded) {
      blockingReasons.push({
        code: 'rf-w043-superseded',
        supersededBy: supersession.supersededBy,
        signals: supersession.signals,
      });
    }
  } catch (error) {
    blockingReasons.push({
      code: 'supersession-check-failed',
      message: error?.message ?? String(error),
    });
  }
  return {
    schema: 'gayax-rf-w042-browser-write-guard-v1',
    allowed: blockingReasons.length === 0,
    blockingCodes: blockingReasons.map((entry) => entry.code),
    blockingReasons,
    drift,
    supersession,
    policy: {
      failClosedBeforeOutputDeletion: true,
      failClosedOnSourceDrift: true,
      failClosedOnW043Supersession: true,
      historicalFixtureWriteAllowed: false,
      currentRuntimeObservationMustBeLabelled: true,
    },
  };
}

export function verifyRfW042HistoricalBrowserWitness({
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
} = {}) {
  try {
    const fixture = loadRfW042HistoricalFixture({
      repoRoot: rootDirectory,
      sourceFixtureRoot,
    });
    return {
      status: 'verified',
      mismatches: [],
      fixture,
      witness: fixture.browserWitness,
      sourceObservation: RF_W042_SOURCE_OBSERVATION_BINDING,
    };
  } catch (error) {
    return {
      status: 'failed',
      mismatches: [mismatch('historical-browser-witness-invalid', {
        code: error?.code ?? null,
        message: error?.message ?? String(error),
      })],
      fixture: null,
      witness: null,
      sourceObservation: RF_W042_SOURCE_OBSERVATION_BINDING,
    };
  }
}

function projectVillagePoint(village, zoneMapUx) {
  const layout = zoneMapUx.fitZoneMapLayout({
    canvasWidth: 264,
    canvasHeight: 148,
    worldWidth: village.worldSize.width,
    worldHeight: village.worldSize.height,
    padding: 7,
  });
  const point = zoneMapUx.worldToZoneMapCanvasPoint(
    village.spawn.x,
    village.spawn.y,
    {
      worldWidth: village.worldSize.width,
      worldHeight: village.worldSize.height,
      layout,
    },
  );
  return { layout, point };
}

function assertNear(actual, expected, tolerance = 1e-9, detail = '') {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${detail || 'value'} ${actual} != ${expected} (±${tolerance})`,
  );
}

export function renderRfW042Report(
  contract,
  residualRegister,
  sourceWiring = null,
) {
  const villages = contract.starterVillages;
  const cross = contract.crossZoneAcceptance;
  const classic = contract.classicEvidence;
  const wired = sourceWiring?.wired === true;
  const lines = [
    '# RF-W042 所在 Zone 主地图、方向箭头与地区播报',
    '',
    `- Work item：\`${contract.workItem}\`；Issue：\`${contract.issue}\`；Round：\`${contract.round}\`；生成时间：\`${contract.generatedAt}\`。`,
    '- 玩家主图仅指 `#zoneMapCard #zoneMapCanvas`；不把 `#utilityDrawer` 世界地图或 Minimap 冒充主图。',
    `- 历史源码冻结接线守卫：\`${wired ? 'passed' : 'failed'}\`；默认回读只消费 W042 时点 fixture，仍不宣称原版 HUD、五区 PNG 路由或运行态像素已 1:1。`,
    '',
    '## 原版定位',
    '',
    `- E123：Map \`${classic.hudGeometry.mainMapSize.join('×')}\`、MapFrame \`${classic.hudGeometry.mapFrameSize.join('×')}\`、Minimap \`${classic.hudGeometry.minimapSize.join('×')}\`、Direction \`${classic.hudGeometry.directionAtlasSize.join('×')}\` / cell \`${classic.hudGeometry.directionCellSize.join('×')}\`；公告 messageId \`${classic.announcement.messageId}\`，模板 \`${classic.announcement.template}\`（${classic.announcement.colorName}）。`,
    '- E126：主图与 throttle 均按 `ge → noImageBand → ep → el → es → fr` 顺序和开区间判定；EP/ES 图像交叉接线、`noImageBand` throttle 未初始化尺寸风险保留为静态边界。',
    '- E126：原版投影为 `(targetX + worldX, targetY - worldY) / (4 / scale)`；main marker 相对偏移为 `projected - halfRect`，throttle 为 `projected + offset`。本轮现代 HUD 继续使用归一化 Y-down fit，不据此猜改原版路由。',
    '- E127：Direction 初始量化 frame cache 为 `0`，公式 `floor((rawAngle >>> 0) * f32(1/15))` 且仅 `24→0`；heading `100` 为 sentinel，live MinDirection atlas 像素方向仍开放。',
    '- E129：Minimap child IDs 为 `1..4`、无 id0；tier 表 8 行且 writer 无边界检查；`UseMinimapExt` 只写 `+0xf8/+0xfc/+0x100`，不改路由、zoom、tier 或 flags。',
    '',
    '## 实现要求',
    '',
    '- 在原版基线之上做最小、可回滚的可观测性接线：保留现有主图绘制、文案、覆盖率和视觉样式，只增加当前主角指针的确定性 dataset 投影合同。',
    '- 指针旋转必须复用 `resolveZoneMapArrow` 与 `zoneMap.selfRotation`：移动时取实时向量；松键后保持最后方向；首次入场及重连从 frame 0 开始。',
    '- 跨区必须递增 generation、替换当前 Zone 主图与坐标投影，并只播报一次 `进入目标地区。`；321 的现代播报与原版 bit0 抑制差异继续显式保留。',
    '- `cleanupGame()` 必须清除全部 W042 dataset，不能让离场、换区或重连复用旧指针遥测。',
    '',
    '## 失败断言',
    '',
    '- TDD 基线命令 `node --test --test-reporter=spec gayax-web/test/rf-w042-zone-map-hud.test.js` 必须在未接线时失败于 `runtime-wiring-is-present-and-source-bounded`。',
    '- 失败原因必须仅指向缺少 W042 import / pointer dataset / cleanup 标记，而不是既有三村、地图连通性或 shell 回归。',
    '- 任何经典 PNG 名称（五区图、MapFrame、Minimap、Direction）进入当前运行态主图路径即失败；任何将 `#utilityDrawer` dataset 当主图遥测的实现也即失败。',
    '',
    '## 最小实现',
    '',
    '- 新增 `public/rf-w042-zone-map-hud-contract.js` 冻结证据、量纲、残差与遥测描述器；运行时仅由 `game-app.js` 引入 `resolveZoneMapPointerTelemetry`。',
    '- `drawZoneMap()` 在绘制 completed 的 self arrow 后写入 11 个 dataset：`data-map-kind`、`data-zone-id`、`data-zone-map-generation`、`data-pointer-projection`、`data-pointer-x/y`、`data-pointer-world-x/y`、`data-pointer-rotation`、`data-pointer-state`、`data-pointer-rotation-source`。',
    '- `cleanupGame()` 删除上述 11 个 dataset；不修改 canvas 尺寸、配色、底图算法、HTML、CSS、服务器、数据库或共享索引。',
    '- W041 曾固定修改前 `game-app.js`（271,683 B / SHA-256 `ab722f26fc11f69b89d543bb9bcd9a86ac0115c93906aded3be80f1a1e81843`）；本切片不编辑 W041，最终由 root 协调 post-W042 重 pin。',
    '',
    '## 验收矩阵',
    '',
    '| Zone | 地名 | 出生坐标 | 世界尺寸 | 覆盖率 | 层数 | 播报 |',
    '| --- | --- | --- | --- | --- | ---: | --- |',
    ...villages.map((village) => (
      `| ${village.zoneId} | ${village.placeName} | (${village.spawn.x}, ${village.spawn.y}) | ${village.worldSize.width}×${village.worldSize.height} | \`${village.coverage}\` | ${village.baseMapLayers} | ${village.announcement} |`
    )),
    `| ${cross.toZoneId} | ${cross.toPlaceName} | (${cross.spawn.x}, ${cross.spawn.y}) | ${cross.worldSize.width}×${cross.worldSize.height} | \`${cross.coverage}\` | ${cross.baseMapLayers} | ${cross.announcement} |`,
    '',
    '- 初始入场：`stationary / initial-frame0 / rotation=0`，位置等于当前 Zone 归一化 Y-down 投影。',
    '- 移动：`moving / motion`，投影与旋转随角色位置和向量变化；松键：`stationary / retained-rotation`，位置与最后旋转保持。',
    '- `399→321`：generation 递增，标题/ARIA 切到水牢 `区域地形图`，0 层底图 + 地形回退，播报与聊天各仅一条 `进入水牢地区。`。',
    '- 重连：服务端恢复存档坐标，初始 dir 归零，dataset 回到 `stationary / initial-frame0`。',
    '- 浏览器历史见证冻结于 `gayax-web/fixtures/rf-w042-zone-map-hud/source-observation-v1/browser-witness/`：11/11 断言、7 张 1440×900 截图、零诊断，399→321 的 `进入水牢地区。` 在聊天中恰好一次。',
    '',
    '## RF-W042B 历史回读边界',
    '',
    `- 不可变 fixture：\`${RF_W042_SOURCE_FIXTURE_DIRECTORY}/\`，exact-set \`${RF_W042_SOURCE_FIXTURE_EXPECTED_FILES.length}\` 文件 = \`${RF_W042_SOURCE_FIXTURE_INDEX_FILE}\` + 8 个 W042 时点完整源码 + 10 个浏览器历史见证。`,
    `- snapshot index 自身 pin：${RF_W042_SOURCE_FIXTURE_INDEX_PIN.bytes} B / ${RF_W042_SOURCE_FIXTURE_INDEX_PIN.lines} 行 / SHA-256 \`${RF_W042_SOURCE_FIXTURE_INDEX_PIN.sha256}\`；源码合计 ${RF_W042_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES} B，浏览器见证合计 ${RF_W042_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES} B。`,
    '- 默认 unit/verifier/QA 只回读历史 fixture；当前工作树 8 源变化或缺失由独立只读 `--source-drift` 报告 `unchanged | drifted | missing`，不改变历史退出码。',
    '- browser `--verify` 只回读历史 manifest/report 与 7 PNG；browser `--write` 在删除任何旧产物前同时检查 source drift 与 RF-W043 supersession 信号，任一命中即 fail-closed。',
    '',
    '## 具名残余',
    '',
    '| ID | 区域 | 状态 | 边界 | 说明 |',
    '| --- | --- | --- | --- | --- |',
    ...residualRegister.residuals.map((entry) => (
      `| ${entry.id} | ${entry.area} | ${entry.status} | \`${entry.boundary}\` | ${entry.summary} |`
    )),
    '',
    '## 回滚',
    '',
    '- 仅移除 `game-app.js` 中 W042 import、pointer descriptor/dataset 写入和 cleanup 删除块，即可恢复基线绘制行为。',
    '- 回滚时同步删除本切片新增的 contract/test/QA/verifier 与输出目录；不得回滚 W041 或触碰其夹具、共享索引和 Git 状态。',
    '- 若已协调 W041 重 pin，回滚后须再次由 root 协调恢复旧 `game-app.js` pin，而非修改 W041 证据内容。',
    '',
    '## 复验',
    '',
    '```powershell',
    'node --check public/rf-w042-zone-map-hud-contract.js',
    'node --check scripts/verify-rf-w042-zone-map-hud.mjs',
    'node --check scripts/qa-rf-w042-zone-map-hud.mjs',
    'node --test --test-reporter=spec test/rf-w042-zone-map-hud.test.js',
    'node scripts/qa-rf-w042-zone-map-hud.mjs --write',
    'node scripts/verify-rf-w042-zone-map-hud.mjs --verify',
    'node scripts/verify-rf-w042-zone-map-hud.mjs --source-drift',
    'node scripts/qa-rf-w042-zone-map-hud-browser.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

function collectAssertions({
  contract,
  residualRegister,
  manifest,
  contentFiles,
  sourceBuffers,
  sourceWiring,
  historicalModules,
  fixture,
}) {
  const {
    RF_W042_ASSERTION_NAMES,
    RF_W042_HUD_DATASET_ATTRIBUTES,
    RF_W042_HUD_DATASET_KEYS,
    RF_W042_RESIDUAL_SPECS,
    assertRfW042ContractInvariants,
    assertRfW042ResidualRegisterInvariants,
    resolveZoneMapPointerTelemetry,
  } = historicalModules.contract;
  const {
    fitZoneMapLayout,
    resolveZoneEntryAnnouncement,
    resolveZoneMapArrow,
    worldToZoneMapCanvasPoint,
  } = historicalModules.zoneMapUx;
  assertRfW042ContractInvariants(contract);
  assertRfW042ResidualRegisterInvariants(residualRegister);
  const classic = contract.classicEvidence;

  assert.deepEqual(classic.hudGeometry.mainMapSize, [512, 512]);
  assert.deepEqual(classic.hudGeometry.mapFrameSize, [540, 540]);
  assert.deepEqual(classic.hudGeometry.minimapSize, [141, 146]);
  assert.deepEqual(classic.hudGeometry.directionAtlasSize, [480, 20]);
  assert.deepEqual(classic.hudGeometry.directionCellSize, [20, 20]);
  assert.equal(classic.hudGeometry.directionChildId, 4);
  assert.equal(classic.hudGeometry.directionResource, 'uidata\\Direction.png');

  assert.deepEqual(
    classic.regionRouting.priorityOrder,
    ['ge', 'noImageBand', 'ep', 'el', 'es', 'fr'],
  );
  assert.equal(classic.regionRouting.openIntervals, true);
  assert.equal(classic.regionRouting.swaps[0].requested, 'uidata\\map-es.png');
  assert.equal(classic.regionRouting.swaps[1].requested, 'uidata\\map-ep.png');
  assert.equal(
    classic.regionRouting.noImageBand.releasesAllFiveCachedGlobals,
    true,
  );
  assert.equal(
    classic.regionRouting.noImageBand.throttleUninitializedDimensionRisk,
    true,
  );
  assert.equal(classic.projection.divisor, '4/scale');
  assert.deepEqual(
    classic.projection.throttleDivergenceFixture.mainRelative,
    [456, 406],
  );
  assert.deepEqual(
    classic.projection.throttleDivergenceFixture.throttleRelative,
    [344, 1194],
  );

  const quantizerFixtures = [
    [0, 0],
    [14, 0],
    [15, 1],
    [345, 23],
    [360, 0],
    [375, 25],
    [-1, 286331167],
  ];
  for (const [angle, expected] of quantizerFixtures) {
    const frame = Math.floor(
      (Math.trunc(angle) >>> 0) * Math.fround(1 / 15),
    );
    assert.equal(
      frame === 24 ? 0 : frame,
      expected,
    );
  }
  assert.equal(classic.direction.initialQuantizedFrameCache, 0);
  assert.equal(classic.direction.frame24WrapsTo, 0);

  const location = classic.locationTrigger;
  assert.equal(location.recordCount, 47);
  assert.equal(location.boundaryInclusive, false);
  assert.deepEqual(location.radiusValues, [0, 200]);
  assert.ok(location.bit0SetZoneIds.includes(321));
  assert.ok(location.directNameWhitelist.includes(321));
  assert.equal(location.bit0WhitelistSuppressesResolverAndAnnouncement, true);
  assert.equal(19999 < 200 * 100, true);
  assert.equal(20000 < 200 * 100, false);

  assert.equal(classic.announcement.messageId, 26);
  assert.equal(classic.announcement.template, '进入%s地区。');
  assert.equal(classic.announcement.colorIndex, 4);
  assert.equal(classic.announcement.colorName, 'CLOG_GREEN');

  assert.deepEqual(classic.minimap.childIds, [1, 2, 3, 4]);
  assert.equal(classic.minimap.hasId0Sentinel, false);
  assert.equal(classic.minimap.tierRowCount, 8);
  assert.deepEqual(classic.minimap.tierRowsValidRange, [0, 7]);
  assert.equal(classic.minimap.tierWriterHasBoundsCheck, false);
  assert.equal(classic.minimap.useMinimapExtChangesRoutingZoomTierOrFlags, false);
  assert.deepEqual(
    classic.minimap.useMinimapExtWriterFields,
    ['+0xf8', '+0xfc', '+0x100'],
  );

  assert.equal(contract.starterVillages.length, 3);
  for (const village of contract.starterVillages) {
    const { layout, point } = projectVillagePoint(
      village,
      historicalModules.zoneMapUx,
    );
    const independentPoint = {
      x: layout.originX
        + (village.spawn.x / village.worldSize.width) * layout.drawWidth,
      y: layout.originY
        + (village.spawn.y / village.worldSize.height) * layout.drawHeight,
    };
    assertNear(point.x, independentPoint.x, 1e-12, `${village.zoneId} x`);
    assertNear(point.y, independentPoint.y, 1e-12, `${village.zoneId} y`);
    assert.ok(
      point.y > layout.originY
      && point.y < layout.originY + layout.drawHeight,
      `${village.zoneId} must project Y downward`,
    );
    const descriptor = resolveZoneMapPointerTelemetry({
      zoneId: village.zoneId,
      generation: 1,
      actor: {
        x: village.spawn.x,
        y: village.spawn.y,
        rx: village.spawn.x,
        ry: village.spawn.y,
        dirX: 0,
        dirY: 0,
        isMoving: false,
      },
      point,
      fallbackRotation: 0,
    });
    assert.equal(descriptor.state, 'stationary');
    assert.equal(descriptor.rotationSource, 'initial-frame0');
    assert.equal(descriptor.initialFrameZero, true);
    assert.equal(descriptor.rotation, 0);
  }

  const movingArrow = resolveZoneMapArrow({
    dirX: 0.6,
    dirY: 0.8,
    moving: true,
  });
  const moving = resolveZoneMapPointerTelemetry({
    zoneId: '399',
    generation: 1,
    actor: {
      x: 3831,
      y: 1380,
      rx: 3831,
      ry: 1380,
      dirX: 0.6,
      dirY: 0.8,
      isMoving: true,
    },
    point: { x: 55, y: 29 },
  });
  assert.equal(moving.state, 'moving');
  assert.equal(moving.rotationSource, 'motion');
  assert.equal(moving.hasDirection, true);
  assertNear(moving.rotation, movingArrow.rotation, 1e-12);

  const retained = resolveZoneMapPointerTelemetry({
    zoneId: '399',
    generation: 1,
    actor: {
      x: 3831,
      y: 1380,
      rx: 3831,
      ry: 1380,
      dirX: 0.6,
      dirY: 0.8,
      isMoving: false,
    },
    point: { x: 55, y: 29 },
    fallbackRotation: movingArrow.rotation,
  });
  assert.equal(retained.state, 'stationary');
  assert.equal(retained.rotationSource, 'retained-rotation');
  assertNear(retained.rotation, movingArrow.rotation, 1e-12);
  assert.deepEqual(retained.world, moving.world);
  assert.deepEqual(retained.point, moving.point);

  const cross = contract.crossZoneAcceptance;
  const crossLayout = fitZoneMapLayout({
    canvasWidth: 264,
    canvasHeight: 148,
    worldWidth: cross.worldSize.width,
    worldHeight: cross.worldSize.height,
    padding: 7,
  });
  const crossPoint = worldToZoneMapCanvasPoint(cross.spawn.x, cross.spawn.y, {
    worldWidth: cross.worldSize.width,
    worldHeight: cross.worldSize.height,
    layout: crossLayout,
  });
  const crossDescriptor = resolveZoneMapPointerTelemetry({
    zoneId: cross.toZoneId,
    generation: 2,
    actor: {
      x: cross.spawn.x,
      y: cross.spawn.y,
      rx: cross.spawn.x,
      ry: cross.spawn.y,
      dirX: 0,
      dirY: 0,
      isMoving: false,
    },
    point: crossPoint,
    fallbackRotation: 0,
  });
  assert.equal(crossDescriptor.zoneId, '321');
  assert.equal(crossDescriptor.generation, 2);
  assert.equal(crossDescriptor.rotationSource, 'initial-frame0');
  assert.equal(cross.hasTerrainFallback, true);
  assert.equal(cross.baseMapLayers, 0);
  assert.equal(cross.ariaLabel, '当前区域主地图：水牢。区域地形图。');

  const announcementPayload = {
    world: {
      id: '321',
      name: '水牢',
      spawn: { ...cross.spawn },
    },
    entrySequence: 7,
  };
  const firstAnnouncement = resolveZoneEntryAnnouncement(announcementPayload);
  const duplicateAnnouncement = resolveZoneEntryAnnouncement(
    announcementPayload,
    { previousKey: firstAnnouncement.key },
  );
  assert.equal(firstAnnouncement.text, '进入水牢地区。');
  assert.equal(firstAnnouncement.shouldAnnounce, true);
  assert.equal(duplicateAnnouncement.shouldAnnounce, false);
  assert.equal(duplicateAnnouncement.duplicate, true);

  const reconnectPoint = worldToZoneMapCanvasPoint(3828, 1392, {
    worldWidth: 20000,
    worldHeight: 10000,
    layout: fitZoneMapLayout({
      canvasWidth: 264,
      canvasHeight: 148,
      worldWidth: 20000,
      worldHeight: 10000,
      padding: 7,
    }),
  });
  const reconnectDescriptor = resolveZoneMapPointerTelemetry({
    zoneId: '399',
    generation: 4,
    actor: {
      x: 3828,
      y: 1392,
      rx: 3828,
      ry: 1392,
      dirX: 0,
      dirY: 0,
      isMoving: false,
    },
    point: reconnectPoint,
    fallbackRotation: 0,
  });
  assert.deepEqual(reconnectDescriptor.world, { x: 3828, y: 1392 });
  assert.equal(reconnectDescriptor.rotationSource, 'initial-frame0');

  assert.equal(contract.scope.mainMapOnly, true);
  assert.equal(contract.scope.worldMapDrawerUsedAsMainMap, false);
  assert.equal(contract.scope.minimapUsedAsMainMap, false);
  assert.equal(contract.scope.classicHudAssetsWired, false);
  assert.equal(contract.scope.classicRegionRoutingWired, false);
  assert.equal(contract.scope.locationTriggerWired, false);
  assert.equal(contract.scope.useMinimapExtWired, false);
  assert.equal(contract.scope.originalParityClaim, false);
  assert.deepEqual(contract.modernRuntime.datasetKeys, RF_W042_HUD_DATASET_KEYS);
  assert.deepEqual(
    contract.modernRuntime.datasetAttributes,
    RF_W042_HUD_DATASET_ATTRIBUTES,
  );
  assert.equal(sourceWiring.wired, true);
  assert.equal(sourceWiring.checks.mainMapDatasetWiring, true);
  assert.equal(sourceWiring.checks.cleanupWiring, true);
  assert.equal(sourceWiring.checks.legacyHudAssetsAbsent, true);
  assert.equal(sourceWiring.checks.worldDrawerNotUsedForTelemetry, true);

  assert.equal(residualRegister.residuals.length, 6);
  assert.deepEqual(
    residualRegister.residuals.map((entry) => entry.id),
    RF_W042_RESIDUAL_SPECS.map((entry) => entry.id),
  );
  assert.equal(
    residualRegister.residuals.every((entry) => entry.status === 'open'),
    true,
  );

  assert.deepEqual(manifest.exactFileSet, expectedArtifactSet());
  assert.equal(manifest.selfExcluded, MANIFEST_FILE);
  assert.equal(
    manifest.files.some((entry) => entry.path === MANIFEST_FILE),
    false,
  );
  assert.deepEqual(
    manifest.assertions.map((entry) => entry.id),
    RF_W042_ASSERTION_NAMES,
  );
  assert.equal(manifest.assertions.every((entry) => entry.passed === true), true);
  for (const entry of manifest.files) {
    const buffer = contentFiles.get(entry.path);
    assert.ok(buffer);
    assert.equal(buffer.length, entry.bytes);
    assert.equal(sha256(buffer), entry.sha256);
    assert.equal(countLines(buffer), entry.lines);
  }
  assert.equal(manifest.schema, RF_W042_MANIFEST_SCHEMA);
  assert.equal(manifest.summary.assertionsPassed, RF_W042_ASSERTION_NAMES.length);
  assert.equal(manifest.summary.assertionsTotal, RF_W042_ASSERTION_NAMES.length);
  assert.equal(manifest.summary.residualCount, 6);
  assert.equal(manifest.summary.starterVillageCount, 3);
  assert.equal(manifest.summary.sourceInputCount, RF_W042_SOURCE_INPUT_PATHS.length);
  assert.equal(
    manifest.sourceInputs.some(
      (entry) => entry.path === 'gayax-web/public/game-app.js',
    ),
    true,
  );
  assert.equal(
    sourceBuffers.get('gayax-web/public/game-app.js').toString('utf8')
      .includes("from './rf-w042-zone-map-hud-contract.js'"),
    true,
  );
  assert.deepEqual(
    manifest.sourceObservation,
    RF_W042_SOURCE_OBSERVATION_BINDING,
  );
  assert.equal(manifest.summary.historicalFixtureFileCount, 19);
  assert.equal(manifest.summary.historicalSourceFileCount, 8);
  assert.equal(manifest.summary.historicalBrowserWitnessFileCount, 10);
  assert.equal(manifest.summary.browserAssertionsPassed, 11);
  assert.equal(manifest.summary.browserAssertionsTotal, 11);
  assert.equal(manifest.summary.browserScreenshots, 7);
  assert.equal(manifest.summary.browserDiagnosticsClean, true);
  assert.equal(fixture.browserWitness.assertionsPassed, 11);
  assert.equal(fixture.browserWitness.assertionsTotal, 11);
  assert.equal(fixture.browserWitness.screenshotCount, 7);
  assert.equal(fixture.browserWitness.diagnosticsClean, true);
  assert.deepEqual(
    fixture.browserWitness.crossZone,
    RF_W042_HISTORICAL_FACTS.crossZone,
  );
  assert.equal(
    fixture.browserWitness.crossZone.announcementText,
    '进入水牢地区。',
  );
  assert.equal(
    fixture.browserWitness.crossZone.announcementOccurrencesInChat,
    1,
  );
  assert.deepEqual(
    fixture.browserWitness.residualIds,
    RF_W042_HISTORICAL_FACTS.residualIds,
  );
}

function buildManifest({
  contract,
  residualRegister,
  contentFiles,
  sourceBuffers,
  sourceWiring,
  historicalModules,
  fixture,
}) {
  const {
    RF_W042_ASSERTION_NAMES,
    RF_W042_GENERATED_AT,
    RF_W042_ISSUE,
    RF_W042_ISSUE_NUMBER,
    RF_W042_ROUND,
    RF_W042_WORK_ITEM,
  } = historicalModules.contract;
  const files = expectedContentSet().map((name) => (
    artifactIdentity(name, contentFiles.get(name))
  ));
  const sourceInputs = RF_W042_SOURCE_INPUT_PATHS.map((relativePath) => (
    sourceIdentity(relativePath, sourceBuffers.get(normalizeRelative(relativePath)))
  ));
  const gameApp = sourceInputs.find(
    (entry) => entry.path === 'gayax-web/public/game-app.js',
  );
  return {
    schema: RF_W042_MANIFEST_SCHEMA,
    schemaVersion: 1,
    generatedAt: RF_W042_GENERATED_AT,
    workItem: RF_W042_WORK_ITEM,
    issue: RF_W042_ISSUE,
    issueNumber: RF_W042_ISSUE_NUMBER,
    round: RF_W042_ROUND,
    status: 'passed-contract-and-source-wiring',
    scope: contract.scope,
    exactFileSet: expectedArtifactSet(),
    selfExcluded: MANIFEST_FILE,
    outputsExcludeManifestHash: true,
    files,
    sourceInputs,
    sourceObservation: RF_W042_SOURCE_OBSERVATION_BINDING,
    sourceWiring,
    coordination: contract.coordination,
    assertions: RF_W042_ASSERTION_NAMES.map((id) => ({
      id,
      passed: true,
    })),
    summary: {
      assertionsPassed: RF_W042_ASSERTION_NAMES.length,
      assertionsTotal: RF_W042_ASSERTION_NAMES.length,
      residualCount: residualRegister.residuals.length,
      starterVillageCount: contract.starterVillages.length,
      sourceInputCount: sourceInputs.length,
      sourceWiringWired: sourceWiring.wired,
      gameAppBytes: gameApp.bytes,
      gameAppSha256: gameApp.sha256,
      priorW041GameAppBytes:
        contract.coordination.priorW041GameAppPin.bytes,
      priorW041GameAppSha256:
        contract.coordination.priorW041GameAppPin.sha256,
      historicalFixtureFileCount: fixture.exactFileSet.length,
      historicalSourceFileCount: fixture.sourceRows.length,
      historicalBrowserWitnessFileCount:
        fixture.browserWitnesses.length,
      browserAssertionsPassed: fixture.browserWitness.assertionsPassed,
      browserAssertionsTotal: fixture.browserWitness.assertionsTotal,
      browserScreenshots: fixture.browserWitness.screenshotCount,
      browserDiagnosticsClean: fixture.browserWitness.diagnosticsClean,
    },
    historicalBrowserWitness: {
      manifestPin: fixture.browserWitness.manifestPin,
      reportJsonPin: fixture.browserWitness.reportJsonPin,
      reportMarkdownPin: fixture.browserWitness.reportMarkdownPin,
      assertionsPassed: fixture.browserWitness.assertionsPassed,
      assertionsTotal: fixture.browserWitness.assertionsTotal,
      screenshots: fixture.browserWitness.screenshotCount,
      diagnosticsClean: fixture.browserWitness.diagnosticsClean,
      crossZone: fixture.browserWitness.crossZone,
      residualIds: fixture.browserWitness.residualIds,
    },
    repro: {
      write: 'node scripts/qa-rf-w042-zone-map-hud.mjs --write',
      verify: 'node scripts/verify-rf-w042-zone-map-hud.mjs --verify',
      sourceDrift:
        'node scripts/verify-rf-w042-zone-map-hud.mjs --source-drift',
      browserWrite:
        'node scripts/qa-rf-w042-zone-map-hud-browser.mjs --write',
      browserVerify:
        'node scripts/qa-rf-w042-zone-map-hud-browser.mjs --verify',
    },
  };
}

export function verifyRfW042BundleIntegrity(bundle) {
  const mismatches = [];
  if (!bundle || !(bundle.files instanceof Map)) {
    return {
      status: 'failed',
      mismatches: [mismatch('bundle-invalid')],
    };
  }
  const historicalModules = bundle.historicalModules
    ?? DEFAULT_HISTORICAL_MODULES;
  const fixture = bundle.fixture ?? DEFAULT_HISTORICAL_FIXTURE;
  const {
    assertRfW042ContractInvariants,
    assertRfW042ResidualRegisterInvariants,
    inspectRfW042SourceWiring,
    stableJson,
  } = historicalModules.contract;
  try {
    assertRfW042ContractInvariants(bundle.contract);
    assertRfW042ResidualRegisterInvariants(bundle.residualRegister);
  } catch (error) {
    mismatches.push(mismatch('bundle-contract-invalid', {
      message: error?.message ?? String(error),
    }));
  }
  assertSame(
    mismatches,
    'bundle-source-observation-binding-mismatch',
    stableJson(bundle.sourceObservation),
    stableJson(RF_W042_SOURCE_OBSERVATION_BINDING),
  );
  if (!bundle.sourceOverridesApplied) {
    for (const row of fixture.sourceRows) {
      const expected = fixture.sourceBuffersByLogicalPath.get(
        row.logicalPath,
      );
      const actual = bundle.sourceBuffers?.get(row.logicalPath);
      if (!actual || !actual.equals(expected)) {
        mismatches.push(mismatch(
          'bundle-historical-source-buffer-mismatch',
          { path: row.logicalPath },
        ));
      }
    }
  }
  assert.deepEqual(
    [...bundle.files.keys()].sort(),
    expectedArtifactSet(),
  );
  const parsedContract = JSON.parse(
    bundle.files.get(CONTRACT_FILE).toString('utf8'),
  );
  const parsedResiduals = JSON.parse(
    bundle.files.get(RESIDUAL_FILE).toString('utf8'),
  );
  assertSame(
    mismatches,
    'bundle-contract-reassembly-mismatch',
    stableJson(parsedContract),
    stableJson(bundle.contract),
  );
  assertSame(
    mismatches,
    'bundle-residual-reassembly-mismatch',
    stableJson(parsedResiduals),
    stableJson(bundle.residualRegister),
  );
  const gameAppBuffer = bundle.sourceBuffers?.get(
    'gayax-web/public/game-app.js',
  );
  if (!gameAppBuffer) {
    mismatches.push(mismatch('bundle-game-app-source-missing'));
  }
  const sourceWiring = gameAppBuffer
    ? inspectRfW042SourceWiring(gameAppBuffer.toString('utf8'))
    : { wired: false };
  assertSame(
    mismatches,
    'bundle-source-wiring-not-passed',
    sourceWiring.wired,
    true,
  );
  assertSame(
    mismatches,
    'bundle-source-wiring-reassembly-mismatch',
    stableJson(sourceWiring),
    stableJson(bundle.sourceWiring),
  );
  const expectedReport = Buffer.from(
    renderRfW042Report(
      parsedContract,
      parsedResiduals,
      sourceWiring,
    ),
    'utf8',
  );
  if (!bundle.files.get(REPORT_FILE).equals(expectedReport)) {
    mismatches.push(mismatch('bundle-report-reassembly-mismatch', {
      actualSha256: sha256(bundle.files.get(REPORT_FILE)),
      expectedSha256: sha256(expectedReport),
    }));
  }
  const contentFiles = new Map(CONTENT_FILES.map((name) => [
    name,
    bundle.files.get(name),
  ]));
  const expectedManifest = buildManifest({
    contract: parsedContract,
    residualRegister: parsedResiduals,
    contentFiles,
    sourceBuffers: bundle.sourceBuffers,
    sourceWiring,
    historicalModules,
    fixture,
  });
  const expectedManifestBuffer = Buffer.from(
    stableJson(expectedManifest),
    'utf8',
  );
  const actualManifestBuffer = bundle.files.get(MANIFEST_FILE);
  if (!actualManifestBuffer || !actualManifestBuffer.equals(expectedManifestBuffer)) {
    mismatches.push(mismatch('bundle-manifest-reassembly-mismatch', {
      actualSha256: actualManifestBuffer
        ? sha256(actualManifestBuffer)
        : null,
      expectedSha256: sha256(expectedManifestBuffer),
    }));
  }
  if (
    actualManifestBuffer
    && actualManifestBuffer.toString('utf8').includes(sha256(actualManifestBuffer))
  ) {
    mismatches.push(mismatch('manifest-self-hash-violation'));
  }
  if (
    expectedManifest.files.some((entry) => entry.path === MANIFEST_FILE)
  ) {
    mismatches.push(mismatch('manifest-files-include-self'));
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    reassembled: {
      files: new Map([
        ...contentFiles,
        [MANIFEST_FILE, expectedManifestBuffer],
      ]),
      manifest: expectedManifest,
    },
  };
}

export function createRfW042Bundle({
  sourceOverrides = new Map(),
  contract = null,
  residualRegister = null,
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
} = {}) {
  const resolvedRootDirectory = path.resolve(rootDirectory);
  const usesDefaultFixture = (
    sourceFixtureRoot === undefined
    && resolvedRootDirectory === path.resolve(repoRoot)
  );
  const fixture = usesDefaultFixture
    ? DEFAULT_HISTORICAL_FIXTURE
    : loadRfW042HistoricalFixture({
      repoRoot: resolvedRootDirectory,
      sourceFixtureRoot,
    });
  const historicalModules = DEFAULT_HISTORICAL_MODULES;
  const { contract: contractApi } = historicalModules;
  const sourceBuffers = inspectRfW042SourceInputs(sourceOverrides, fixture);
  const sourceWiring = contractApi.inspectRfW042SourceWiring(
    sourceBuffers.get('gayax-web/public/game-app.js').toString('utf8'),
  );
  if (!sourceWiring.wired) {
    const missing = Object.entries(sourceWiring.checks)
      .filter(([, passed]) => !passed)
      .map(([name]) => name);
    throw new Error(`RF-W042 runtime wiring incomplete: ${missing.join(', ')}`);
  }
  const liveContract = contract ?? contractApi.buildRfW042Contract();
  contractApi.assertRfW042ContractInvariants(liveContract);
  const liveResiduals = residualRegister
    ?? contractApi.buildRfW042ResidualRegister();
  contractApi.assertRfW042ResidualRegisterInvariants(liveResiduals);
  const stableJson = contractApi.stableJson;
  const contentFiles = new Map([
    [CONTRACT_FILE, Buffer.from(stableJson(liveContract), 'utf8')],
    [
      REPORT_FILE,
      Buffer.from(
        renderRfW042Report(liveContract, liveResiduals, sourceWiring),
        'utf8',
      ),
    ],
    [RESIDUAL_FILE, Buffer.from(stableJson(liveResiduals), 'utf8')],
  ]);
  const manifest = buildManifest({
    contract: liveContract,
    residualRegister: liveResiduals,
    contentFiles,
    sourceBuffers,
    sourceWiring,
    historicalModules,
    fixture,
  });
  collectAssertions({
    contract: liveContract,
    residualRegister: liveResiduals,
    manifest,
    contentFiles,
    sourceBuffers,
    sourceWiring,
    historicalModules,
    fixture,
  });
  const files = new Map([
    ...contentFiles,
    [MANIFEST_FILE, Buffer.from(stableJson(manifest), 'utf8')],
  ]);
  const bundle = {
    contract: liveContract,
    residualRegister: liveResiduals,
    manifest,
    files,
    sourceBuffers,
    sourceWiring,
    sourceOverridesApplied:
      sourceOverrides instanceof Map && sourceOverrides.size > 0,
    sourceObservation: RF_W042_SOURCE_OBSERVATION_BINDING,
    historicalModules,
    fixture,
  };
  const integrity = verifyRfW042BundleIntegrity(bundle);
  assert.equal(
    integrity.status,
    'verified',
    JSON.stringify(integrity.mismatches),
  );
  return bundle;
}

export function inspectRfW042OutputDirectory(
  directory = RF_W042_OUTPUT_DIRECTORY,
  { allowMissing = false } = {},
) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        exists: false,
        entries: [],
        buffers: new Map(),
        mismatches: [],
      };
    }
    return {
      exists: false,
      entries: [],
      buffers: new Map(),
      mismatches: [mismatch(
        error?.code === 'ENOENT'
          ? 'output-directory-missing'
          : 'output-directory-unreadable',
        {
          path: normalizeRelative(directory),
          error: error?.code ?? null,
        },
      )],
    };
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      entries: [],
      buffers: new Map(),
      mismatches: [mismatch('output-directory-is-symlink-or-junction', {
        path: normalizeRelative(directory),
      })],
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      entries: [],
      buffers: new Map(),
      mismatches: [mismatch('output-path-is-not-directory', {
        path: normalizeRelative(directory),
      })],
    };
  }
  const entries = fs.readdirSync(directory)
    .sort();
  const mismatches = [];
  assertSame(
    mismatches,
    'exact-file-set-mismatch',
    entries,
    expectedArtifactSet(),
  );
  const buffers = new Map();
  for (const name of entries) {
    const filePath = path.join(directory, name);
    const entryStat = fs.lstatSync(filePath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push(mismatch('non-regular-entry', {
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      }));
      continue;
    }
    buffers.set(name, fs.readFileSync(filePath));
  }
  return {
    exists: true,
    entries,
    buffers,
    mismatches,
  };
}

export function verifyRfW042OutputDirectory(
  directory = RF_W042_OUTPUT_DIRECTORY,
  { bundle = createRfW042Bundle() } = {},
) {
  const inspected = inspectRfW042OutputDirectory(directory);
  const integrity = verifyRfW042BundleIntegrity(bundle);
  const mismatches = [
    ...inspected.mismatches,
    ...integrity.mismatches,
  ];
  if (inspected.exists) {
    for (const name of RF_W042_VERIFIER_ARTIFACT_NAMES) {
      const actual = inspected.buffers.get(name);
      const expected = bundle.files.get(name);
      if (!actual) {
        mismatches.push(mismatch('artifact-file-missing', { name }));
        continue;
      }
      if (!expected) {
        mismatches.push(mismatch('bundle-file-missing', { name }));
        continue;
      }
      if (!actual.equals(expected)) {
        mismatches.push(mismatch('artifact-byte-mismatch', {
          name,
          actualBytes: actual.length,
          expectedBytes: expected.length,
          actualSha256: sha256(actual),
          expectedSha256: sha256(expected),
        }));
      }
    }
  }
  let diskManifest = null;
  const manifestBuffer = inspected.buffers.get(MANIFEST_FILE);
  if (manifestBuffer) {
    try {
      diskManifest = JSON.parse(manifestBuffer.toString('utf8'));
      assertSame(
        mismatches,
        'manifest-schema-mismatch',
        diskManifest.schema,
        RF_W042_MANIFEST_SCHEMA,
      );
      assertSame(
        mismatches,
        'manifest-exact-set-mismatch',
        diskManifest.exactFileSet,
        expectedArtifactSet(),
      );
      assertSame(
        mismatches,
        'manifest-self-exclusion-mismatch',
        diskManifest.files.some((entry) => entry.path === MANIFEST_FILE),
        false,
      );
      assertSame(
        mismatches,
        'manifest-self-hash-violation',
        manifestBuffer.toString('utf8').includes(sha256(manifestBuffer)),
        false,
      );
      for (const record of diskManifest.files ?? []) {
        const content = inspected.buffers.get(record.path);
        if (!content) {
          mismatches.push(mismatch('manifest-listed-file-missing', {
            path: record.path,
          }));
          continue;
        }
        assertSame(
          mismatches,
          'manifest-listed-file-bytes-mismatch',
          content.length,
          record.bytes,
          { path: record.path },
        );
        assertSame(
          mismatches,
          'manifest-listed-file-sha256-mismatch',
          sha256(content),
          record.sha256,
          { path: record.path },
        );
        assertSame(
          mismatches,
          'manifest-listed-file-lines-mismatch',
          countLines(content),
          record.lines,
          { path: record.path },
        );
      }
    } catch (error) {
      mismatches.push(mismatch('manifest-invalid-json', {
        message: error?.message ?? String(error),
      }));
    }
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    inspected,
    bundle,
    manifest: diskManifest,
  };
}

export function writeRfW042Artifacts(
  directory = RF_W042_OUTPUT_DIRECTORY,
  { bundle = createRfW042Bundle() } = {},
) {
  const before = inspectRfW042OutputDirectory(directory, {
    allowMissing: true,
  });
  const blocking = before.mismatches.filter(
    (entry) => entry.code !== 'exact-file-set-mismatch',
  );
  if (blocking.length > 0) throw new Error(JSON.stringify(blocking));
  const unexpected = before.entries.filter(
    (entry) => !RF_W042_VERIFIER_ARTIFACT_NAMES.includes(entry),
  );
  if (unexpected.length > 0) {
    throw new Error(`输出目录包含未知条目：${unexpected.join(', ')}`);
  }
  if (!before.exists) fs.mkdirSync(directory, { recursive: true });
  for (const name of RF_W042_VERIFIER_ARTIFACT_NAMES) {
    const buffer = bundle.files.get(name);
    if (!buffer) throw new Error(`bundle missing ${name}`);
    fs.writeFileSync(path.join(directory, name), buffer);
  }
  const readback = verifyRfW042OutputDirectory(directory, { bundle });
  if (readback.status !== 'verified') {
    throw new Error(JSON.stringify(readback.mismatches));
  }
  return readback;
}

export function runRfW042OutputMutationChecks(
  bundle = createRfW042Bundle(),
) {
  const temporaryRoots = [];
  const makeTempRoot = (name) => {
    const root = fs.mkdtempSync(
      path.join(os.tmpdir(), `gayax-rf-w042-${name}-`),
    );
    temporaryRoots.push(root);
    return root;
  };
  const checks = [];
  const record = (name, result, detected) => {
    checks.push({
      name,
      status: detected ? 'detected' : 'missed',
      mismatches: result.mismatches,
    });
  };
  try {
    const missingDir = path.join(makeTempRoot('missing'), 'out');
    writeRfW042Artifacts(missingDir, { bundle });
    fs.rmSync(path.join(missingDir, REPORT_FILE));
    const missingResult = verifyRfW042OutputDirectory(
      missingDir,
      { bundle },
    );
    record(
      'missing-entry',
      missingResult,
      missingResult.mismatches.some(
        (entry) => entry.code === 'artifact-file-missing',
      ),
    );

    const extraDir = path.join(makeTempRoot('extra'), 'out');
    writeRfW042Artifacts(extraDir, { bundle });
    fs.writeFileSync(path.join(extraDir, 'extra.txt'), 'extra\n');
    const extraResult = verifyRfW042OutputDirectory(extraDir, { bundle });
    record(
      'extra-entry',
      extraResult,
      extraResult.mismatches.some(
        (entry) => entry.code === 'exact-file-set-mismatch',
      ),
    );

    const tamperDir = path.join(makeTempRoot('tamper'), 'out');
    writeRfW042Artifacts(tamperDir, { bundle });
    fs.appendFileSync(path.join(tamperDir, REPORT_FILE), '\n');
    const tamperResult = verifyRfW042OutputDirectory(tamperDir, { bundle });
    record(
      'tampered-entry',
      tamperResult,
      tamperResult.mismatches.some(
        (entry) => entry.code === 'artifact-byte-mismatch',
      ),
    );

    const dirDir = path.join(makeTempRoot('directory'), 'out');
    writeRfW042Artifacts(dirDir, { bundle });
    fs.rmSync(path.join(dirDir, REPORT_FILE));
    fs.mkdirSync(path.join(dirDir, REPORT_FILE));
    const dirResult = verifyRfW042OutputDirectory(dirDir, { bundle });
    record(
      'file-replaced-by-directory',
      dirResult,
      dirResult.mismatches.some(
        (entry) => entry.code === 'non-regular-entry'
          && entry.name === REPORT_FILE,
      ),
    );

    const ordinaryPath = path.join(
      makeTempRoot('ordinary'),
      'not-a-directory',
    );
    fs.writeFileSync(ordinaryPath, 'not a directory\n');
    const ordinaryResult = verifyRfW042OutputDirectory(
      ordinaryPath,
      { bundle },
    );
    record(
      'output-path-ordinary-file',
      ordinaryResult,
      ordinaryResult.mismatches.some(
        (entry) => entry.code === 'output-path-is-not-directory',
      ),
    );

    const junctionRoot = makeTempRoot('junction');
    const junctionTarget = path.join(junctionRoot, 'target');
    writeRfW042Artifacts(junctionTarget, { bundle });
    const junctionDir = path.join(junctionRoot, 'junction');
    try {
      fs.symlinkSync(junctionTarget, junctionDir, 'junction');
      const junctionResult = verifyRfW042OutputDirectory(
        junctionDir,
        { bundle },
      );
      record(
        'junction-directory',
        junctionResult,
        junctionResult.mismatches.some(
          (entry) => (
            entry.code === 'output-directory-is-symlink-or-junction'
          ),
        ),
      );
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) throw error;
      checks.push({
        name: 'junction-directory',
        status: 'platform-skipped',
        reason: error.code,
      });
    }

    const symlinkRoot = makeTempRoot('symlink');
    const symlinkDir = path.join(symlinkRoot, 'out');
    writeRfW042Artifacts(symlinkDir, { bundle });
    const externalReport = path.join(symlinkRoot, 'external-report.md');
    fs.writeFileSync(externalReport, bundle.files.get(REPORT_FILE));
    try {
      fs.rmSync(path.join(symlinkDir, REPORT_FILE));
      fs.symlinkSync(
        externalReport,
        path.join(symlinkDir, REPORT_FILE),
        'file',
      );
      const symlinkResult = verifyRfW042OutputDirectory(
        symlinkDir,
        { bundle },
      );
      record(
        'symlink-file',
        symlinkResult,
        symlinkResult.mismatches.some(
          (entry) => entry.code === 'non-regular-entry'
            && entry.name === REPORT_FILE
            && entry.symbolicLink === true,
        ),
      );
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) throw error;
      checks.push({
        name: 'symlink-file',
        status: 'platform-skipped',
        reason: error.code,
      });
    }

    const accepted = checks.every((entry) => (
      entry.status === 'detected' || entry.status === 'platform-skipped'
    ));
    const skipped = checks.some((entry) => entry.status === 'platform-skipped');
    return {
      status: accepted
        ? skipped
          ? 'complete-with-platform-skips'
          : 'all-detected'
        : 'failed',
      checks,
    };
  } finally {
    for (const root of temporaryRoots) {
      const resolvedRoot = path.resolve(root);
      const resolvedTmp = path.resolve(os.tmpdir());
      if (
        resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
        && path.basename(resolvedRoot).startsWith('gayax-rf-w042-')
      ) {
        fs.rmSync(resolvedRoot, { recursive: true, force: true });
      }
    }
  }
}

export function parseRfW042VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) throw new Error('一次只能指定一个参数');
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--source-drift') return { mode: 'source-drift' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w042-zone-map-hud.mjs [--verify|--source-drift|--help]',
    '',
    '  --verify        只读回读 RF-W042 历史 fixture 与 4 文件 exact-set',
    '  --source-drift  只读比较历史 fixture 与当前工作树 8 个源；漂移不改变历史退出码',
    '  --help          显示帮助',
    '',
    '无参数等价于 --verify；fixture 缺失、额外、目录/普通文件、链接、篡改或未接线均 fail-closed。',
    '',
  ].join('\n');
}

function sourceDriftText(result) {
  const byteDrift = result.byteDrift;
  const anchorDrift = result.anchorDrift;
  return [
    '[verify-rf-w042-zone-map-hud] source-drift',
    `status=${result.status}`,
    `driftDetected=${result.driftDetected}`,
    `historicalReadback=${result.historicalReadback.status}`,
    `assertions=${result.historicalReadback.assertions}/${result.historicalReadback.assertionsTotal}`,
    `browserWitness=${result.historicalReadback.browserWitnessStatus}`,
    `sources=${byteDrift.checkedSourceCount},unchanged:${byteDrift.unchangedSourceCount},drifted:${byteDrift.driftedSourceCount},missing:${byteDrift.missingSourceCount}`,
    `anchors=${anchorDrift.checkedCount},exact:${anchorDrift.exactCount},drifted:${anchorDrift.driftCount}`,
    ...byteDrift.entries.map((entry) => (
      `source.${entry.key}[${entry.logicalPath}]=${entry.status},reason:${entry.reason ?? 'none'},bytes:${entry.actual?.bytes ?? 'null'},sha256:${entry.actual?.sha256 ?? 'null'}`
    )),
    'currentSourcesParticipateInHistoricalExitCode=false',
    '',
  ].join('\n');
}

export function runRfW042VerifierCli(
  argv = process.argv.slice(2),
  directory = RF_W042_OUTPUT_DIRECTORY,
  {
    bundle: injectedBundle = null,
    repoRoot: rootDirectory = repoRoot,
    sourceFixtureRoot = undefined,
    currentSourceRoot = rootDirectory,
  } = {},
) {
  let options;
  try {
    options = parseRfW042VerifierArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return { exitCode: 0, stdout: helpText(), stderr: '' };
  }
  try {
    if (options.mode === 'source-drift') {
      const drift = inspectRfW042SourceDrift({
        repoRoot: rootDirectory,
        sourceFixtureRoot,
        currentSourceRoot,
      });
      return {
        exitCode: 0,
        stdout: sourceDriftText(drift),
        stderr: '',
      };
    }
    const resolvedFixtureRoot = sourceFixtureRoot === undefined
      ? undefined
      : path.resolve(rootDirectory, sourceFixtureRoot);
    const bundle = injectedBundle ?? createRfW042Bundle({
      repoRoot: rootDirectory,
      sourceFixtureRoot: resolvedFixtureRoot,
    });
    const second = injectedBundle
      ? createRfW042Bundle({
          repoRoot: rootDirectory,
          sourceOverrides: new Map(bundle.sourceBuffers),
          contract: structuredClone(bundle.contract),
          residualRegister: structuredClone(bundle.residualRegister),
          sourceFixtureRoot: resolvedFixtureRoot,
        })
      : createRfW042Bundle({
          repoRoot: rootDirectory,
          contract: structuredClone(bundle.contract),
          residualRegister: structuredClone(bundle.residualRegister),
          sourceFixtureRoot: resolvedFixtureRoot,
        });
    const mismatches = [];
    for (const name of RF_W042_VERIFIER_ARTIFACT_NAMES) {
      if (!bundle.files.get(name).equals(second.files.get(name))) {
        mismatches.push(mismatch('deterministic-double-build-mismatch', {
          name,
        }));
      }
    }
    const readback = verifyRfW042OutputDirectory(directory, { bundle });
    mismatches.push(...readback.mismatches);
    if (mismatches.length > 0) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[verify-rf-w042-zone-map-hud] verify-failed',
          `mismatches=${mismatches.length}`,
          `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
          JSON.stringify(mismatches),
          '',
        ].join('\n'),
      };
    }
    const manifestBuffer = readback.inspected.buffers.get(MANIFEST_FILE);
    const manifest = bundle.manifest;
    return {
      exitCode: 0,
      stdout: [
        '[verify-rf-w042-zone-map-hud] readback-match',
        `exactFiles=${RF_W042_VERIFIER_ARTIFACT_NAMES.length}`,
        'mismatches=0',
        `assertions=${manifest.summary.assertionsPassed}/${manifest.summary.assertionsTotal}`,
        'villages=3,crossZone=399->321,residuals=6',
        `gameApp.bytes=${manifest.summary.gameAppBytes}`,
        `gameApp.sha256=${manifest.summary.gameAppSha256}`,
        `priorW041Pin.sha256=${manifest.summary.priorW041GameAppSha256}`,
        `fixture.identifier=${bundle.fixture.fixtureIdentifier}`,
        `fixture.files=${bundle.fixture.exactFileSet.length}`,
        `historicalSources=${bundle.fixture.sourceRows.length}/8,sourceDrift=isolated`,
        `browserWitness=${bundle.fixture.browserWitness.status},assertions=${bundle.fixture.browserWitness.assertionsPassed}/${bundle.fixture.browserWitness.assertionsTotal},screenshots=${bundle.fixture.browserWitness.screenshotCount},diagnostics=${
          bundle.fixture.browserWitness.diagnosticsClean ? 'clean' : 'dirty'
        }`,
        `manifest.sha256=${sha256(manifestBuffer)}`,
        '',
      ].join('\n'),
      stderr: '',
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[verify-rf-w042-zone-map-hud] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW042VerifierCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
