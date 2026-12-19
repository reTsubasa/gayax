#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  loadRfW042HistoricalFixture as loadRfW042BHistoricalFixture,
} from './verify-rf-w042-zone-map-hud.mjs';

export const RF_W043_VERIFIER_SCHEMA =
  'gayax-rf-w043-zone-announcement-verifier-v1';
export const RF_W043_MANIFEST_SCHEMA =
  'gayax-rf-w043-zone-announcement-manifest-v1';
export const RF_W043_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'manifest.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W043_CONTENT_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W043_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w043-zone-announcement';
export const RF_W043_SOURCE_INPUT_PATHS = Object.freeze([
  'gayax-web/imports/gayax-client/lang/936/location.txt',
  'gayax-web/imports/gayax-client/lang/936/zones.txt',
  'gayax-web/public/game-app.js',
  'gayax-web/public/rf-w043-zone-announcement-browser-contract.js',
  'gayax-web/public/rf-w043-zone-announcement-contract.js',
  'gayax-web/scripts/qa-rf-w043-zone-announcement-browser.mjs',
  'gayax-web/scripts/qa-rf-w043-zone-announcement.mjs',
  'gayax-web/scripts/verify-rf-w043-zone-announcement.mjs',
  'gayax-web/src/realtime.js',
  'gayax-web/src/zone-announcement-authority.js',
  'gayax-web/test/rf-w043-zone-announcement-browser.test.js',
  'gayax-web/test/rf-w043-zone-announcement.test.js',
]);
export const RF_W043_SOURCE_FIXTURE_SCHEMA =
  'gayax-rf-w043-zone-announcement-evidence-fixture-v1';
export const RF_W043_SOURCE_FIXTURE_IDENTIFIER =
  'rf-w043-zone-announcement/source-observation-v1';
export const RF_W043_SOURCE_FIXTURE_DIRECTORY =
  `gayax-web/fixtures/${RF_W043_SOURCE_FIXTURE_IDENTIFIER}`;
export const RF_W043_SOURCE_FIXTURE_INDEX_FILE =
  'snapshot-index.json';
export const RF_W043_SOURCE_FIXTURE_INDEX_PATH =
  `${RF_W043_SOURCE_FIXTURE_DIRECTORY}/${RF_W043_SOURCE_FIXTURE_INDEX_FILE}`;
export const RF_W043_SOURCE_FIXTURE_INDEX_PIN = Object.freeze({
  bytes: 17_275,
  lines: 513,
  sha256:
    '1ebe3f369734891020cee1a53e4bd551f3c61d503f2ad9a3a4146eb3f78525a1',
});
export const RF_W043_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES = 590_325;
export const RF_W043_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES =
  4_387_496;
export const RF_W043_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256 =
  '0f1d4f46d286792a6be1947a96f16a612e012c307ab9b2d687c89480ae22466f';
export const RF_W043_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256 =
  '06951a3423553cc842786f9deda32f2e00532120a8cb5f1142d4871d53780e23';
export const RF_W043_SOURCE_OBSERVATION_BINDING = Object.freeze({
  mode: 'immutable-historical-source-and-browser-witness-fixture',
  schema: RF_W043_SOURCE_FIXTURE_SCHEMA,
  fixtureIdentifier: RF_W043_SOURCE_FIXTURE_IDENTIFIER,
  fixtureDirectory: RF_W043_SOURCE_FIXTURE_DIRECTORY,
  snapshotIndexPath: RF_W043_SOURCE_FIXTURE_INDEX_PATH,
  snapshotIndexPin: RF_W043_SOURCE_FIXTURE_INDEX_PIN,
  exactFileCount: 20,
  sourceFileCount: 12,
  browserWitnessFileCount: 7,
  totalSourceBytes: RF_W043_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
  totalBrowserWitnessBytes:
    RF_W043_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
  aggregateSourceManifestSha256:
    RF_W043_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
  aggregateBrowserWitnessManifestSha256:
    RF_W043_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
  fixedTimestamp: '2026-12-19T00:00:00.000Z',
  historicalSourceBytesFrozen: true,
  historicalBrowserWitnessFrozen: true,
  currentWorkingTreeUsedForHistoricalReadback: false,
  currentWorkingTreeParticipatesInHistoricalExitCode: false,
  currentSourceDiagnosticMode: '--source-drift',
  browserWriteFailClosedOnSourceDrift: true,
  browserWriteFailClosedOnRfW044Supersession: true,
});
export const RF_W043_HISTORICAL_SOURCE_PINS = Object.freeze([
  Object.freeze({
    key: 'locationArchive',
    logicalPath:
      'gayax-web/imports/gayax-client/lang/936/location.txt',
    fixturePath:
      'source/gayax-web/imports/gayax-client/lang/936/location.txt',
    role: 'w043-frozen-gbk-location-table',
    bytes: 2_097,
    lines: 142,
    sha256:
      '1a9f05233ad0cc20e3b98834a0d8fb28573ad26ad0d769b0e879301d38fe0975',
    anchors: Object.freeze([
      'trupenza',
      'viyorva',
      '-1830 8620 0 200 1101',
    ]),
  }),
  Object.freeze({
    key: 'zonesArchive',
    logicalPath:
      'gayax-web/imports/gayax-client/lang/936/zones.txt',
    fixturePath:
      'source/gayax-web/imports/gayax-client/lang/936/zones.txt',
    role: 'w043-frozen-gbk-zone-table',
    bytes: 2_090,
    lines: 296,
    sha256:
      '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
    anchors: Object.freeze([
      '#199',
      '#299',
      '#321',
      '#399',
      '#599',
    ]),
  }),
  Object.freeze({
    key: 'gameApp',
    logicalPath: 'gayax-web/public/game-app.js',
    fixturePath: 'source/gayax-web/public/game-app.js',
    role: 'w043-browser-authority-consumer-and-cleanup',
    bytes: 275_662,
    lines: 8_415,
    sha256:
      '3d067c20124e9e8cd5b1d8c7a9c896235df907c8fee367139b578e32d8ac0cc6',
    anchors: Object.freeze([
      "} from './rf-w043-zone-announcement-contract.js';",
      'const authority = payload.zoneAnnouncementAuthority ?? null;',
      'liveRegion.dataset.zoneAnnouncementSuppressed = String(',
      'delete zoneAnnouncement.dataset.zoneAnnouncementName;',
    ]),
  }),
  Object.freeze({
    key: 'browserContract',
    logicalPath:
      'gayax-web/public/rf-w043-zone-announcement-browser-contract.js',
    fixturePath:
      'source/gayax-web/public/rf-w043-zone-announcement-browser-contract.js',
    role: 'w043-browser-scenario-and-wiring-contract',
    bytes: 7_147,
    lines: 219,
    sha256:
      '3d03a48c2b183f0a517a40b02fe3768e91a5390e1c6b473080fed247e52c493c',
    anchors: Object.freeze([
      'export const RF_W043_BROWSER_STARTERS = Object.freeze([',
      "'zone321DirectNameSuppressesClassicAnnouncement'",
      'export function inspectRfW043BrowserWiring(sourceText) {',
    ]),
  }),
  Object.freeze({
    key: 'contract',
    logicalPath:
      'gayax-web/public/rf-w043-zone-announcement-contract.js',
    fixturePath:
      'source/gayax-web/public/rf-w043-zone-announcement-contract.js',
    role: 'w043-location-resolver-and-state-machine-contract',
    bytes: 21_296,
    lines: 703,
    sha256:
      '1e26e1dc39c8c711b3bf4db5b295f682cbcb5b6f7dbaafc21f1e1a28867a7ed0',
    anchors: Object.freeze([
      'export const RF_W043_ASSERTION_NAMES = Object.freeze([',
      'export function resolveZoneRefresh(state, authority, input = {}) {',
      'export function assertRfW043ContractInvariants(contract) {',
    ]),
  }),
  Object.freeze({
    key: 'browserQa',
    logicalPath:
      'gayax-web/scripts/qa-rf-w043-zone-announcement-browser.mjs',
    fixturePath:
      'source/gayax-web/scripts/qa-rf-w043-zone-announcement-browser.mjs',
    role: 'w043-chromium-historical-witness-runner',
    bytes: 52_974,
    lines: 1_449,
    sha256:
      '275e632e3c978f931b14c6cf831b60df54b206da1195d4ca37dbfd65d329311e',
    anchors: Object.freeze([
      'export async function runRfW043BrowserEvidence(',
      'rf-w043-zone-321-suppressed',
      'export function parseRfW043BrowserArgs(argv) {',
    ]),
  }),
  Object.freeze({
    key: 'qa',
    logicalPath:
      'gayax-web/scripts/qa-rf-w043-zone-announcement.mjs',
    fixturePath:
      'source/gayax-web/scripts/qa-rf-w043-zone-announcement.mjs',
    role: 'w043-deterministic-bundle-qa',
    bytes: 7_508,
    lines: 235,
    sha256:
      '0669841cbd276da8354601a43936a47eb99a7e766c836d8af9d45756cb66143d',
    anchors: Object.freeze([
      'export function runRfW043LiveAudit(',
      'RF_W043_VERIFIER_ARTIFACT_NAMES',
      'writeRfW043Artifacts',
    ]),
  }),
  Object.freeze({
    key: 'verifier',
    logicalPath:
      'gayax-web/scripts/verify-rf-w043-zone-announcement.mjs',
    fixturePath:
      'source/gayax-web/scripts/verify-rf-w043-zone-announcement.mjs',
    role: 'w043-verifier-assertions-and-exact-set',
    bytes: 61_408,
    lines: 1_751,
    sha256:
      '9f7ab21f5e9fd5076a77461fc169049b5db965554e3b1256418eb8c761ceab3e',
    anchors: Object.freeze([
      'RF_W043_SOURCE_INPUT_PATHS',
      'RF_W043_ASSERTION_NAMES',
      'gayax-rf-w043-zone-announcement-manifest-v1',
    ]),
  }),
  Object.freeze({
    key: 'realtime',
    logicalPath: 'gayax-web/src/realtime.js',
    fixturePath: 'source/gayax-web/src/realtime.js',
    role: 'w043-session-payload-authority-wiring',
    bytes: 123_133,
    lines: 3_930,
    sha256:
      '5d4b891e4e5954704aa1c8265736b2d073b462bb6f1c541f698e425f4eef6240',
    anchors: Object.freeze([
      'getZoneAnnouncementAuthority,',
      'zoneAnnouncementAuthority:',
      'getZoneAnnouncementAuthority(runtime.world.id),',
    ]),
  }),
  Object.freeze({
    key: 'authority',
    logicalPath: 'gayax-web/src/zone-announcement-authority.js',
    fixturePath:
      'source/gayax-web/src/zone-announcement-authority.js',
    role: 'w043-server-authority-and-frozen-table-loader',
    bytes: 10_033,
    lines: 344,
    sha256:
      'de67bff5eb2e8949005705f5fa31541c57594b7ff66fb46b91de91870e1a9e72',
    anchors: Object.freeze([
      'function loadParsedArchive() {',
      'export function getZoneAnnouncementAuthority(zoneId) {',
      'currentZoneBounds: currentZoneServerBounds(numericZoneId),',
    ]),
  }),
  Object.freeze({
    key: 'browserTest',
    logicalPath:
      'gayax-web/test/rf-w043-zone-announcement-browser.test.js',
    fixturePath:
      'source/gayax-web/test/rf-w043-zone-announcement-browser.test.js',
    role: 'w043-original-browser-contract-and-wiring-tests',
    bytes: 6_424,
    lines: 167,
    sha256:
      'ed19c019ef947cdb1ebd9906c38faa4d9f3570b69bb155d246de28fb58cb8ce9',
    anchors: Object.freeze([
      'RF-W043 browser runtime wiring is present and source-bounded',
      'liveGameAppPath',
      'RF_W043_BROWSER_ZONE321_SCENARIO',
    ]),
  }),
  Object.freeze({
    key: 'unitTest',
    logicalPath:
      'gayax-web/test/rf-w043-zone-announcement.test.js',
    fixturePath:
      'source/gayax-web/test/rf-w043-zone-announcement.test.js',
    role: 'w043-original-unit-contract-and-session-tests',
    bytes: 20_553,
    lines: 617,
    sha256:
      'b795ab98919a694e5535dd2adb4a61c4507d12cf627146af8930d5f6bcfbb131',
    anchors: Object.freeze([
      'RF-W043 sessionPayload 随当前世界下发 authority 且保持可序列化',
      'RF-W043 verifier 18 项断言、4 文件 exact-set 与篡改 fail-closed',
      'getZoneAnnouncementAuthority',
    ]),
  }),
]);
export const RF_W043_HISTORICAL_BROWSER_WITNESS_PINS = Object.freeze([
  Object.freeze({
    key: 'manifest',
    logicalOutputPath:
      'gayax-web/output/rf-w043-zone-announcement-browser/manifest.json',
    fixturePath: 'browser-witness/manifest.json',
    role: 'w043-browser-artifact-exact-set-and-summary',
    bytes: 1_973,
    lines: 70,
    sha256:
      '2bcc28cd6952b3a87317a089d0c0a95f786cce86c9cf277243219bb1495c3dd2',
  }),
  Object.freeze({
    key: 'reportJson',
    logicalOutputPath:
      'gayax-web/output/rf-w043-zone-announcement-browser/report.json',
    fixturePath: 'browser-witness/report.json',
    role: 'w043-recorded-browser-witness-facts',
    bytes: 33_664,
    lines: 1_126,
    sha256:
      '294e9e805d34446dfb9a8e5516da25df47270493b6393cbd22afd0a8795fff02',
  }),
  Object.freeze({
    key: 'reportMarkdown',
    logicalOutputPath:
      'gayax-web/output/rf-w043-zone-announcement-browser/report.md',
    fixturePath: 'browser-witness/report.md',
    role: 'w043-recorded-browser-witness-report',
    bytes: 4_618,
    lines: 66,
    sha256:
      '7faf0ecd364a2580b0396b490c98b0bc2fffcc201da04985f1d3adc7bf25c467',
  }),
  Object.freeze({
    key: 'zone199Screenshot',
    logicalOutputPath:
      'gayax-web/output/rf-w043-zone-announcement-browser/rf-w043-zone-199-initial.png',
    fixturePath:
      'browser-witness/rf-w043-zone-199-initial.png',
    role: 'w043-zone199-initial-announcement',
    bytes: 1_358_487,
    lines: null,
    sha256:
      '88448f21546b47adf45744b52143a35b494f790f5ee661d2b799c3a8bc56c20f',
  }),
  Object.freeze({
    key: 'zone399InitialScreenshot',
    logicalOutputPath:
      'gayax-web/output/rf-w043-zone-announcement-browser/rf-w043-zone-399-initial.png',
    fixturePath:
      'browser-witness/rf-w043-zone-399-initial.png',
    role: 'w043-zone399-initial-announcement',
    bytes: 1_284_908,
    lines: null,
    sha256:
      'd14d7741de4f4e65a5040d7e95e03b473b1ea57de6fb219bd3065a45e3c9d5e2',
  }),
  Object.freeze({
    key: 'zone399TravelScreenshot',
    logicalOutputPath:
      'gayax-web/output/rf-w043-zone-announcement-browser/rf-w043-zone-399-travel.png',
    fixturePath:
      'browser-witness/rf-w043-zone-399-travel.png',
    role: 'w043-zone399-ordinary-travel-announcement',
    bytes: 1_283_765,
    lines: null,
    sha256:
      '9034ee09fece76bdc75d88aaa2b3bfa7b14d0893ca8ee49df9926fb1de6f9d3b',
  }),
  Object.freeze({
    key: 'zone321SuppressedScreenshot',
    logicalOutputPath:
      'gayax-web/output/rf-w043-zone-announcement-browser/rf-w043-zone-321-suppressed.png',
    fixturePath:
      'browser-witness/rf-w043-zone-321-suppressed.png',
    role: 'w043-zone321-suppressed-announcement',
    bytes: 420_081,
    lines: null,
    sha256:
      '45843e9a81f023aeace59ac3b0b41918b5d26db504b1bf39c9267bae030277e6',
  }),
]);
export const RF_W043_SOURCE_FIXTURE_EXPECTED_FILES = Object.freeze([
  RF_W043_SOURCE_FIXTURE_INDEX_FILE,
  ...RF_W043_HISTORICAL_SOURCE_PINS.map(
    (entry) => entry.fixturePath,
  ),
  ...RF_W043_HISTORICAL_BROWSER_WITNESS_PINS.map(
    (entry) => entry.fixturePath,
  ),
].sort());

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W043_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w043-zone-announcement',
);

const CONTRACT_FILE = 'contract.json';
const MANIFEST_FILE = 'manifest.json';
const REPORT_FILE = 'report.md';
const RESIDUAL_FILE = 'residual-register.json';
const PE_TYPE_BITS = new Map([
  [0, 0],
  [1, 2],
  [2, 6],
  [3, 4],
]);
const RF_W043_BROWSER_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
const RF_W043_BROWSER_MIN_SCREENSHOT_BYTES = 50_000;
const RF_W043_BROWSER_ASSERTION_NAMES = Object.freeze([
  'threeStarterVillagesSeededFromPublicApi',
  'websocketSessionPayloadsCarryZoneAnnouncementAuthority',
  'zone199InitialMatchesW043Contract',
  'zone299InitialMatchesW043Contract',
  'zone399InitialMatchesW043Contract',
  'ordinaryTravelToZone399AnnouncesOnce',
  'zone321ArrivesWithFeedbackPreserved',
  'zone321DirectNameSuppressesClassicAnnouncement',
  'cleanupClearsAllAnnouncementTelemetry',
  'browserNetworkAndServerDiagnosticsClean',
]);
const RF_W043_BROWSER_SCREENSHOT_NAMES = Object.freeze([
  'rf-w043-zone-199-initial.png',
  'rf-w043-zone-321-suppressed.png',
  'rf-w043-zone-399-initial.png',
  'rf-w043-zone-399-travel.png',
]);
const RF_W043_HISTORICAL_FACTS = Object.freeze({
  workItem: 'RF-W043',
  issueRef: '#130',
  issueNumber: 130,
  round: 126,
  contractSchema: 'gayax-rf-w043-zone-announcement-contract-v1',
  browserContractSchema:
    'gayax-rf-w043-zone-announcement-browser-contract-v1',
  browserReportSchema:
    'gayax-rf-w043-zone-announcement-browser-report-v1',
  browserManifestSchema:
    'gayax-rf-w043-zone-announcement-browser-manifest-v1',
  verifierAssertionsPassed: 18,
  verifierAssertionsTotal: 18,
  browserAssertionsPassed: 10,
  browserAssertionsTotal: 10,
  browserScreenshots: 4,
  browserWebsocketMessages: 5,
  browserDiagnosticsClean: true,
  starterZoneIds: Object.freeze(['199', '299', '399']),
  scenarioFacts: Object.freeze({
    zone199Initial: Object.freeze({
      zoneId: '199',
      placeName: '图本萨',
      branch: 'location-resolver',
      changed: true,
      suppressed: false,
      announcement: '进入图本萨地区。',
      nearestRecordId: 1101,
    }),
    zone299Initial: Object.freeze({
      zoneId: '299',
      placeName: '维奥瓦',
      branch: 'location-resolver',
      changed: true,
      suppressed: false,
      announcement: '进入维奥瓦地区。',
      nearestRecordId: 1201,
    }),
    zone399Initial: Object.freeze({
      zoneId: '399',
      placeName: '兰蒂',
      branch: 'location-resolver',
      changed: true,
      suppressed: false,
      announcement: '进入兰蒂地区。',
      nearestRecordId: 1301,
    }),
    zone399Travel: Object.freeze({
      fromZoneId: '299',
      toZoneId: '399',
      placeName: '兰蒂',
      branch: 'location-resolver',
      changed: true,
      suppressed: false,
      announcement: '进入兰蒂地区。',
      nearestRecordId: 1301,
      toast: '已传送至 日出之国',
    }),
    zone321Travel: Object.freeze({
      fromZoneId: '399',
      toZoneId: '321',
      placeName: '水牢',
      branch: 'zone-direct-name',
      changed: true,
      suppressed: true,
      announcement: null,
      toast: '已传送至 水牢',
    }),
  }),
  residualIds: Object.freeze([
    'RF-W043-R01/R02',
    'RF-W043-R03',
    'location-movement-live-boundary',
  ]),
});
const RF_W043_SUPERSESSION_EXISTENCE_PATHS = Object.freeze([
  'gayax-web/public/rf-w044-classic-title-animation.js',
  'gayax-web/test/rf-w044-classic-title-animation.test.js',
  'gayax-web/scripts/verify-rf-w044-classic-title-animation.mjs',
]);
const RF_W043_SUPERSESSION_CONTENT_PATHS = Object.freeze([
  'gayax-web/public/game-app.js',
  'gayax-web/src/realtime.js',
  'gayax-web/src/zone-announcement-authority.js',
  'gayax-web/public/rf-w043-zone-announcement-contract.js',
  'gayax-web/public/rf-w043-zone-announcement-browser-contract.js',
  'gayax-web/scripts/qa-rf-w043-zone-announcement.mjs',
  'gayax-web/scripts/qa-rf-w043-zone-announcement-browser.mjs',
  'gayax-web/scripts/verify-rf-w043-zone-announcement.mjs',
]);
const RF_W043_SUPERSESSION_PATTERN =
  /RF-W044|rf-w044-classic-title-animation/;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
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

function canonicalize(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => canonicalize(entry));
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonicalize(value[key])]),
  );
}

function prettyJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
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
  return [...RF_W043_VERIFIER_ARTIFACT_NAMES].sort();
}

function expectedContentSet() {
  return [...RF_W043_CONTENT_ARTIFACT_NAMES].sort();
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
  const expectedDirectorySet = expectedDirectoriesForFiles(
    expectedFileSet,
  );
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

function buildExpectedHistoricalIndex({
  sourceRows,
  browserWitnesses,
}) {
  return {
    schema: RF_W043_SOURCE_FIXTURE_SCHEMA,
    schemaVersion: 1,
    fixtureIdentifier: RF_W043_SOURCE_FIXTURE_IDENTIFIER,
    fixtureStatus:
      'immutable-historical-source-and-browser-witness',
    fixedTimestamp: '2026-12-19T00:00:00.000Z',
    observedWorkItem: 'RF-W043',
    observedIssue: 130,
    observedIssueRef: '#130',
    observedRound: 126,
    snapshotScope: 'observed-w043-working-tree-and-browser-witness',
    claimedGloballyFrozen: true,
    selfExcludedFromFiles: RF_W043_SOURCE_FIXTURE_INDEX_FILE,
    exactFileSet: [...RF_W043_SOURCE_FIXTURE_EXPECTED_FILES],
    sourceCount: sourceRows.length,
    browserWitnessCount: browserWitnesses.length,
    totalSourceBytes: RF_W043_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
    totalBrowserWitnessBytes:
      RF_W043_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
    aggregateSourceManifestSha256:
      RF_W043_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
    aggregateBrowserWitnessManifestSha256:
      RF_W043_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
    sources: sourceRows,
    browserWitnesses,
    historicalFacts: {
      ...RF_W043_HISTORICAL_FACTS,
      starterZoneIds: [...RF_W043_HISTORICAL_FACTS.starterZoneIds],
      scenarioFacts: Object.fromEntries(
        Object.entries(RF_W043_HISTORICAL_FACTS.scenarioFacts).map(
          ([key, value]) => [key, { ...value }],
        ),
      ),
      residualIds: [...RF_W043_HISTORICAL_FACTS.residualIds],
    },
  };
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
}) {
  const mismatches = [];
  const reject = (code, details = {}) => {
    mismatches.push({ code, ...details });
  };
  const requireWitness = (condition, code, details = {}) => {
    if (!condition) reject(code, details);
  };
  const rowByKey = new Map(rows.map((entry) => [entry.key, entry]));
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
    isDeepStrictEqual(manifestFileSet, expectedWitnessFileSet),
    'manifest-exact-file-set-mismatch',
    {
      expected: expectedWitnessFileSet,
      actual: manifestFileSet,
    },
  );
  requireWitness(
    manifest.schema === RF_W043_HISTORICAL_FACTS.browserManifestSchema,
    'manifest-schema-mismatch',
  );
  requireWitness(
    manifest.selfExcluded === 'manifest.json',
    'manifest-self-exclusion-mismatch',
  );
  requireWitness(
    manifest.generatedAt
      === RF_W043_SOURCE_OBSERVATION_BINDING.fixedTimestamp,
    'manifest-generated-at-mismatch',
  );
  requireWitness(
    manifest.workItem === RF_W043_HISTORICAL_FACTS.workItem
      && manifest.issue === RF_W043_HISTORICAL_FACTS.issueRef,
    'manifest-identity-mismatch',
  );
  requireWitness(
    manifest.status === 'passed',
    'manifest-status-not-passed',
  );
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
    const relativeName = entry.fixturePath.replace(
      /^browser-witness\//,
      '',
    );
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
  requireWitness(
    manifestFileRecords.some(
      (entry) => entry.path === 'manifest.json',
    ) === false,
    'manifest-files-include-self',
  );

  for (const row of rows.filter(
    (entry) => entry.fixturePath.endsWith('.png'),
  )) {
    const buffer = buffersByKey.get(row.key);
    const dimensions = pngDimensions(buffer);
    requireWitness(
      Boolean(dimensions),
      'screenshot-invalid-png',
      { path: row.fixturePath },
    );
    if (dimensions) {
      requireWitness(
        dimensions.width === RF_W043_BROWSER_VIEWPORT.width
          && dimensions.height === RF_W043_BROWSER_VIEWPORT.height,
        'screenshot-dimensions-mismatch',
        { path: row.fixturePath, dimensions },
      );
    }
    requireWitness(
      buffer.length >= RF_W043_BROWSER_MIN_SCREENSHOT_BYTES,
      'screenshot-too-small',
      { path: row.fixturePath, bytes: buffer.length },
    );
  }

  const expectedBrowserSummary = {
    assertionsPassed: RF_W043_HISTORICAL_FACTS.browserAssertionsPassed,
    assertionsTotal: RF_W043_HISTORICAL_FACTS.browserAssertionsTotal,
    screenshots: RF_W043_HISTORICAL_FACTS.browserScreenshots,
    browserConsoleErrors: 0,
    browserPageErrors: 0,
    requestFailures: 0,
    failedResponses: 0,
    serverErrors: 0,
    websocketMessages:
      RF_W043_HISTORICAL_FACTS.browserWebsocketMessages,
  };
  requireWitness(
    isDeepStrictEqual(manifest.summary, expectedBrowserSummary),
    'manifest-summary-mismatch',
    {
      actual: manifest.summary,
      expected: expectedBrowserSummary,
    },
  );
  requireWitness(
    report.schema === RF_W043_HISTORICAL_FACTS.browserReportSchema,
    'report-schema-mismatch',
  );
  requireWitness(
    report.generatedAt
      === RF_W043_SOURCE_OBSERVATION_BINDING.fixedTimestamp,
    'report-generated-at-mismatch',
  );
  requireWitness(
    report.workItem === RF_W043_HISTORICAL_FACTS.workItem
      && report.issue === RF_W043_HISTORICAL_FACTS.issueRef
      && report.issueNumber === RF_W043_HISTORICAL_FACTS.issueNumber
      && report.round === RF_W043_HISTORICAL_FACTS.round,
    'report-identity-mismatch',
  );
  requireWitness(
    report.status === 'passed',
    'report-status-not-passed',
  );
  const assertionNames = Object.keys(report.assertions ?? {}).sort();
  requireWitness(
    isDeepStrictEqual(
      assertionNames,
      [...RF_W043_BROWSER_ASSERTION_NAMES].sort(),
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
    isDeepStrictEqual(report.assertionErrors ?? {}, {}),
    'report-assertion-errors-present',
  );
  requireWitness(
    isDeepStrictEqual(report.failedAssertions ?? [], []),
    'report-failed-assertions-present',
  );
  requireWitness(
    report.diagnosticsSummary?.clean === true
      && [
        'consoleErrors',
        'pageErrors',
        'requestFailures',
        'failedResponses',
        'unexpectedResponses',
        'serverErrors',
      ].every(
        (key) => Array.isArray(report.diagnosticsSummary?.[key])
          && report.diagnosticsSummary[key].length === 0,
      ),
    'report-diagnostics-not-clean',
  );
  requireWitness(
    ['consoleErrors', 'pageErrors', 'requestFailures', 'failedResponses']
      .every(
        (key) => Array.isArray(report.diagnostics?.[key])
          && report.diagnostics[key].length === 0,
      )
      && Array.isArray(report.serverErrors)
      && report.serverErrors.length === 0,
    'report-raw-diagnostics-not-clean',
  );
  requireWitness(
    isDeepStrictEqual(report.summary, expectedBrowserSummary),
    'report-summary-mismatch',
    {
      actual: report.summary,
      expected: expectedBrowserSummary,
    },
  );

  const screenshotNames = (report.screenshots ?? [])
    .map((entry) => entry.path)
    .sort();
  requireWitness(
    isDeepStrictEqual(
      screenshotNames,
      [...RF_W043_BROWSER_SCREENSHOT_NAMES].sort(),
    ),
    'report-screenshot-set-mismatch',
  );
  for (const screenshot of report.screenshots ?? []) {
    const row = rows.find(
      (entry) => entry.fixturePath
        === `browser-witness/${screenshot.path}`,
    );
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
        && screenshot.width === RF_W043_BROWSER_VIEWPORT.width
        && screenshot.height === RF_W043_BROWSER_VIEWPORT.height,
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

  const seededCharacters = report.steps?.seededCharacters ?? [];
  const expectedSeededCharacters = [
    {
      id: '1',
      name: 'W043图本萨',
      zoneId: '199',
      world: '北海之国',
      originVillageId: 'gerania-图本萨',
      x: 1038,
      y: 13035.6015625,
    },
    {
      id: '2',
      name: 'W043维奥瓦',
      zoneId: '299',
      world: '辽野之国',
      originVillageId: 'esfargo-维奥瓦',
      x: 18611.5,
      y: 8133.400390625,
    },
    {
      id: '3',
      name: 'W043兰蒂',
      zoneId: '399',
      world: '日出之国',
      originVillageId: 'elrunie-兰蒂',
      x: 3830,
      y: 1375,
    },
  ];
  requireWitness(
    isDeepStrictEqual(seededCharacters, expectedSeededCharacters),
    'report-seeded-characters-mismatch',
  );

  const scenarios = report.steps?.scenarios ?? {};
  requireWitness(
    isDeepStrictEqual(
      Object.keys(scenarios).sort(),
      Object.keys(RF_W043_HISTORICAL_FACTS.scenarioFacts).sort(),
    ),
    'report-scenario-set-mismatch',
  );
  const expectedDataset = (scenario, expected) => ({
    zoneId: expected.zoneId ?? expected.toZoneId,
    mode: scenario === 'zone399Travel' || scenario === 'zone321Travel'
      ? 'travel'
      : 'initial',
    zoneAnnouncementBranch: expected.branch,
    zoneAnnouncementChanged: String(expected.changed),
    zoneAnnouncementSuppressed: String(expected.suppressed),
    zoneAnnouncementName: expected.placeName,
  });
  const datasetPresence = Object.fromEntries(
    [
      'zoneId',
      'mode',
      'zoneAnnouncementBranch',
      'zoneAnnouncementChanged',
      'zoneAnnouncementSuppressed',
      'zoneAnnouncementName',
    ].map((key) => [key, true]),
  );
  for (const [scenarioKey, expected] of Object.entries(
    RF_W043_HISTORICAL_FACTS.scenarioFacts,
  )) {
    const scenario = scenarios[scenarioKey];
    if (!scenario) {
      reject('report-scenario-missing', { scenarioKey });
      continue;
    }
    const expectedReportScenario = {
      key: scenarioKey,
      zoneId: expected.zoneId ?? expected.toZoneId,
      branch: expected.branch,
      changed: expected.changed,
      shouldAnnounce: !expected.suppressed,
      suppressed: expected.suppressed,
      name: expected.placeName,
      text: expected.announcement,
      nearestRecordId: expected.nearestRecordId ?? null,
    };
    requireWitness(
      isDeepStrictEqual(scenario.expected, expectedReportScenario),
      'report-scenario-expected-mismatch',
      { scenarioKey },
    );
    const observation = scenario.observation ?? {};
    const announcedText = expected.announcement ?? '';
    const shouldAnnounce = !expected.suppressed;
    const mode = scenarioKey === 'zone399Travel'
      || scenarioKey === 'zone321Travel'
      ? 'travel'
      : 'initial';
    requireWitness(
      observation.zoneMapTitle === expected.placeName
        && observation.announcement?.text === announcedText
        && observation.announcement?.isVisible === shouldAnnounce
        && isDeepStrictEqual(
          observation.announcement?.dataset,
          expectedDataset(scenarioKey, expected),
        )
        && isDeepStrictEqual(
          observation.announcement?.datasetPresence,
          datasetPresence,
        )
        && observation.chatText === announcedText,
      'report-scenario-observation-mismatch',
      { scenarioKey, mode },
    );
    requireWitness(
      observation.canvas?.zoneId === (expected.zoneId ?? expected.toZoneId)
        && observation.canvas?.terrainFallback === 'true',
      'report-scenario-canvas-mismatch',
      { scenarioKey },
    );
    const history = Array.isArray(observation.announcementHistory)
      ? observation.announcementHistory
      : [];
    const matchingTravelEntries = history.filter(
      (entry) => (
        String(entry.zoneId ?? '') === (expected.zoneId ?? expected.toZoneId)
        && entry.mode === mode
        && entry.text === announcedText
      ),
    );
    requireWitness(
      matchingTravelEntries.length === 1,
      'report-scenario-announcement-count-mismatch',
      { scenarioKey, actual: matchingTravelEntries.length },
    );
    if (scenarioKey === 'zone199Initial') {
      requireWitness(
        observation.worldName === '北海之国'
          && observation.coords === '1038, 13036'
          && observation.canvas?.coverage === '0.625'
          && observation.canvas?.baseMapLayers === 5
          && observation.toast?.text === ''
          && observation.toast?.isVisible === false,
        'report-zone199-mismatch',
      );
    } else if (scenarioKey === 'zone299Initial') {
      requireWitness(
        observation.worldName === '辽野之国'
          && observation.coords === '18612, 8133'
          && observation.canvas?.coverage === '0.521'
          && observation.canvas?.baseMapLayers === 5
          && observation.toast?.text === ''
          && observation.toast?.isVisible === false,
        'report-zone299-mismatch',
      );
    } else if (scenarioKey === 'zone399Initial') {
      requireWitness(
        observation.worldName === '日出之国'
          && observation.coords === '3830, 1375'
          && observation.canvas?.coverage === '0.625'
          && observation.canvas?.baseMapLayers === 5
          && observation.toast?.text === ''
          && observation.toast?.isVisible === false,
        'report-zone399-initial-mismatch',
      );
    } else if (scenarioKey === 'zone399Travel') {
      requireWitness(
        observation.worldName === '日出之国'
          && observation.coords === '3830, 1375'
          && observation.canvas?.coverage === '0.625'
          && observation.canvas?.baseMapLayers === 5
          && observation.toast?.text === expected.toast
          && observation.toast?.isVisible === true,
        'report-zone399-travel-mismatch',
      );
    } else if (scenarioKey === 'zone321Travel') {
      const forbidden = '进入水牢地区。';
      requireWitness(
        observation.worldName === '水牢'
          && observation.coords === '4612, 1814'
          && observation.canvas?.coverage === '0.000'
          && observation.canvas?.baseMapLayers === 0
          && observation.toast?.text === expected.toast
          && observation.toast?.isVisible === true
          && observation.announcement?.text === ''
          && observation.announcement?.isVisible === false
          && observation.chatText === ''
          && !JSON.stringify(observation.appearance ?? null)
            .includes(forbidden)
          && !JSON.stringify(observation.announcement ?? {})
            .includes(forbidden)
          && !String(observation.chatText ?? '').includes(forbidden)
          && !JSON.stringify(observation.toast ?? {})
            .includes(forbidden),
        'report-zone321-suppression-mismatch',
      );
      const zone321History = history.filter(
        (entry) => String(entry.zoneId ?? '') === '321',
      );
      requireWitness(
        zone321History.length === 1
          && zone321History[0].text === ''
          && zone321History[0].visible === false
          && zone321History[0].mode === 'travel'
          && zone321History[0].branch === 'zone-direct-name'
          && zone321History[0].changed === 'true'
          && zone321History[0].suppressed === 'true'
          && zone321History[0].name === '水牢',
        'report-zone321-history-mismatch',
      );
    }
  }
  requireWitness(
    !JSON.stringify(scenarios.zone321Travel?.observation ?? {})
      .includes('进入水牢地区。'),
    'report-zone321-forbidden-announcement-present',
  );

  const clearedDatasetPresence = Object.fromEntries(
    Object.keys(datasetPresence).map((key) => [key, false]),
  );
  for (const key of ['cleanup', 'cleanupAfter199']) {
    const cleanup = report.steps?.[key];
    requireWitness(
      cleanup?.announcement?.text === ''
        && cleanup?.announcement?.isVisible === false
        && isDeepStrictEqual(cleanup?.announcement?.dataset, {})
        && isDeepStrictEqual(
          cleanup?.announcement?.datasetPresence,
          clearedDatasetPresence,
        ),
      'report-cleanup-telemetry-mismatch',
      { key },
    );
  }

  const websocketMessages = report.steps?.websocketMessages ?? [];
  const expectedWebsocketIdentity = [
    ['session.ready', '199', '199', '1'],
    ['session.ready', '399', '399', '3'],
    ['session.ready', '299', '299', '2'],
    ['travel.arrived', '399', '399', '2'],
    ['travel.arrived', '321', '321', '2'],
  ];
  requireWitness(
    websocketMessages.length === expectedWebsocketIdentity.length,
    'report-websocket-count-mismatch',
    { actual: websocketMessages.length },
  );
  websocketMessages.forEach((message, index) => {
    const expected = expectedWebsocketIdentity[index];
    requireWitness(
      expected
      && message.sequence === index
      && message.type === expected[0]
      && message.worldId === expected[1]
      && message.authority?.schema
        === 'gayax-rf-w043-zone-announcement-authority-v1'
      && message.authority?.locationRecordCount === 47
      && message.authority?.zoneRecordCount === 49
      && message.authority?.currentZoneId === expected[2]
      && message.selfId === expected[3],
      'report-websocket-message-mismatch',
      { index },
    );
  });

  const reportResiduals = Array.isArray(report.residuals)
    ? report.residuals
    : [];
  requireWitness(
    reportResiduals.length
      === RF_W043_HISTORICAL_FACTS.residualIds.length,
    'report-residual-count-mismatch',
  );
  for (const [index, prefix] of RF_W043_HISTORICAL_FACTS.residualIds
    .entries()) {
    const residual = reportResiduals[index];
    requireWitness(
      typeof residual === 'string'
        && (
          index === RF_W043_HISTORICAL_FACTS.residualIds.length - 1
            ? residual.includes('location 解析器')
            : residual.startsWith(`${prefix}：`)
        ),
      'report-residual-mismatch',
      { index },
    );
  }
  requireWitness(
    (report.boundaries ?? []).some(
      (entry) => (
        entry.includes('Zone 321')
        && entry.includes('进入水牢地区。')
      ),
    ),
    'report-zone321-boundary-missing',
  );
  const reportMarkdownText = reportMarkdownBuffer.toString('utf8');
  requireWitness(
    [...RF_W043_BROWSER_ASSERTION_NAMES].every(
      (name) => reportMarkdownText.includes(`PASS \`${name}\``),
    )
      && reportMarkdownText.includes('399→321')
      && reportMarkdownText.includes('进入兰蒂地区。')
      && reportMarkdownText.includes('进入水牢地区。')
      && reportMarkdownText.includes('RF-W043-R03'),
    'report-markdown-content-mismatch',
  );

  if (mismatches.length > 0) {
    fixtureReject('source-fixture-browser-witness-invalid', {
      mismatches,
    });
  }
  return {
    schema: 'gayax-rf-w043-historical-browser-witness-v1',
    status: 'verified',
    fixtureIdentifier: RF_W043_SOURCE_FIXTURE_IDENTIFIER,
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
    assertionsPassed: RF_W043_HISTORICAL_FACTS.browserAssertionsPassed,
    assertionsTotal: RF_W043_HISTORICAL_FACTS.browserAssertionsTotal,
    screenshotCount: RF_W043_HISTORICAL_FACTS.browserScreenshots,
    diagnosticsClean:
      RF_W043_HISTORICAL_FACTS.browserDiagnosticsClean,
    websocketMessageCount:
      RF_W043_HISTORICAL_FACTS.browserWebsocketMessages,
    starterZoneIds: [...RF_W043_HISTORICAL_FACTS.starterZoneIds],
    scenarioFacts: Object.fromEntries(
      Object.entries(RF_W043_HISTORICAL_FACTS.scenarioFacts).map(
        ([key, value]) => [key, { ...value }],
      ),
    ),
    residualIds: [...RF_W043_HISTORICAL_FACTS.residualIds],
    manifest,
    report,
  };
}

function parseLocationArchive(buffer) {
  const decoded = new TextDecoder('gbk').decode(buffer);
  const lines = decoded.split(/\r?\n/);
  const records = [];
  let lineIndex = 0;
  while (lineIndex < lines.length) {
    const line = lines[lineIndex];
    if (line.startsWith('#')) {
      lineIndex += 1;
      continue;
    }
    if (line.startsWith('$')) break;
    if (line === '' && lineIndex >= lines.length - 1) break;
    const cnName = line;
    const enName = lines[lineIndex + 1] ?? '';
    const columns = lines[lineIndex + 2]
      ?.trim()
      .split(/\s+/)
      .map(Number) ?? [];
    if (
      columns.length !== 5
      || columns.some((value) => !Number.isInteger(value))
    ) {
      throw new Error(`location.txt parse failure at line ${lineIndex + 1}`);
    }
    const [x, y, third, radius, id] = columns;
    const order = records.length;
    records.push({
      order,
      id,
      cnName,
      enName,
      x,
      y,
      third,
      radius,
      cnRef: `loc:${order}:cn`,
      enRef: `loc:${order}:en`,
    });
    lineIndex += 3;
  }
  return records;
}

function parseZoneArchive(buffer) {
  const text = new TextDecoder('gbk').decode(buffer).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const records = [];
  let lineIndex = 0;
  while (lineIndex < lines.length) {
    if (!lines[lineIndex].trim()) {
      lineIndex += 1;
      continue;
    }
    const idLine = lines[lineIndex];
    if (!idLine.startsWith('#')) {
      throw new Error(`zones.txt line ${lineIndex + 1} is not #ZoneID`);
    }
    const id = Number(idLine.slice(1));
    const name = lines[lineIndex + 1] ?? '';
    const flagLine = lines[lineIndex + 2] ?? '';
    const typeLine = lines[lineIndex + 3] ?? '';
    const [xMin, yMin] = (lines[lineIndex + 4] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const [width, height] = (lines[lineIndex + 5] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    if (
      !Number.isInteger(id)
      || ![xMin, yMin, width, height].every(Number.isInteger)
      || !PE_TYPE_BITS.has(type)
    ) {
      throw new Error(`zones.txt parse failure at line ${lineIndex + 1}`);
    }
    const flags = (flagLine[0] === '1' ? 1 : 0)
      | (flagLine[2] === '1' ? 8 : 0);
    const runtimeFlags = flags | PE_TYPE_BITS.get(type);
    records.push({
      order: records.length,
      id,
      name,
      type,
      runtimeFlags,
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: xMin + width,
      yMaxExclusive: yMin + height,
      nameRef: `zone:${id}`,
    });
    lineIndex += 6;
  }
  return records;
}

export function loadRfW043HistoricalFixture({
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
  bufferOverrides = new Map(),
} = {}) {
  const resolvedRoot = path.resolve(
    rootDirectory,
    sourceFixtureRoot ?? RF_W043_SOURCE_FIXTURE_DIRECTORY,
  );
  const tree = inspectFixtureTree(
    resolvedRoot,
    RF_W043_SOURCE_FIXTURE_EXPECTED_FILES,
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
  const indexBuffer = files.get(
    RF_W043_SOURCE_FIXTURE_INDEX_FILE,
  );
  const indexIdentity = artifactIdentity(
    RF_W043_SOURCE_FIXTURE_INDEX_FILE,
    indexBuffer,
  );
  fixtureEqual(
    {
      bytes: indexIdentity.bytes,
      lines: indexIdentity.lines,
      sha256: indexIdentity.sha256,
    },
    RF_W043_SOURCE_FIXTURE_INDEX_PIN,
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
  const sourceRows = RF_W043_HISTORICAL_SOURCE_PINS.map((pin) => {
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
    const anchors = pin.anchors.map(
      (anchor) => sourceAnchorMetadata(text, anchor),
    );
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
      anchors,
      bytes: identity.bytes,
      lines: identity.lines,
      sha256: identity.sha256,
    };
  });
  const browserWitnesses = RF_W043_HISTORICAL_BROWSER_WITNESS_PINS.map(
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
        aggregateManifestSha256(
          browserWitnesses,
          'logicalOutputPath',
        ),
    },
    {
      totalSourceBytes: RF_W043_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
      aggregateSourceManifestSha256:
        RF_W043_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
      totalBrowserWitnessBytes:
        RF_W043_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
      aggregateBrowserWitnessManifestSha256:
        RF_W043_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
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
      === RF_W043_SOURCE_FIXTURE_INDEX_FILE
      && storedIndex.exactFileSet.includes(
        RF_W043_SOURCE_FIXTURE_INDEX_FILE,
      )
      && !storedIndex.sources.some(
        (entry) => entry.fixturePath
          === RF_W043_SOURCE_FIXTURE_INDEX_FILE,
      ),
    'source-fixture-index-self-exclusion-mismatch',
  );
  const sourceBuffersByKey = new Map(
    sourceRows.map(
      (entry) => [entry.key, files.get(entry.fixturePath)],
    ),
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
  });
  return {
    schema: RF_W043_SOURCE_FIXTURE_SCHEMA,
    fixtureIdentifier: RF_W043_SOURCE_FIXTURE_IDENTIFIER,
    fixtureDirectory: RF_W043_SOURCE_FIXTURE_DIRECTORY,
    resolvedRoot,
    browserWitnessDirectory: path.join(
      resolvedRoot,
      'browser-witness',
    ),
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

const RF_W043_HISTORICAL_GAME_DATA_MODULE_SOURCE = [
  'const boundsByZoneId = Object.freeze({',
  "  '199': Object.freeze({ minX: -10000, minY: 30000, maxX: 0, maxY: 50000, width: 10000, height: 20000 }),",
  "  '299': Object.freeze({ minX: -4000, minY: 1000, maxX: 16000, maxY: 13000, width: 20000, height: 12000 }),",
  "  '321': Object.freeze({ minX: 35000, minY: 19000, maxX: 40000, maxY: 24000, width: 5000, height: 5000 }),",
  "  '399': Object.freeze({ minX: 25000, minY: 20000, maxX: 45000, maxY: 30000, width: 20000, height: 10000 }),",
  '});',
  'export function getZone(zoneId) {',
  '  const id = Number(zoneId);',
  '  if (!Number.isFinite(id)) return null;',
  '  const bounds = boundsByZoneId[String(id)];',
  '  return { id, server: bounds ? { bounds: { ...bounds } } : null };',
  '}',
  'export function getZoneData(zoneId) {',
  '  return null;',
  '}',
].join('\n');
const RF_W043_HISTORICAL_GAME_DATA_MODULE_URL =
  `data:text/javascript;base64,${
    Buffer.from(
      RF_W043_HISTORICAL_GAME_DATA_MODULE_SOURCE,
      'utf8',
    ).toString('base64')
  }`;
const RF_W043_HISTORICAL_AUTHORITY_URLS = new Set();
let rfW043HistoricalGameDataHookRegistered = false;

function ensureRfW043HistoricalGameDataHook() {
  if (rfW043HistoricalGameDataHookRegistered) return;
  fixtureGuard(
    typeof registerHooks === 'function',
    'historical-module-hooks-unavailable',
  );
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (
        specifier === './game-data.js'
        && RF_W043_HISTORICAL_AUTHORITY_URLS.has(context.parentURL)
      ) {
        return {
          url: RF_W043_HISTORICAL_GAME_DATA_MODULE_URL,
          shortCircuit: true,
        };
      }
      return nextResolve(specifier, context);
    },
  });
  rfW043HistoricalGameDataHookRegistered = true;
}

async function loadRfW043HistoricalModules(fixture) {
  const sourceRoot = path.join(
    fixture.resolvedRoot,
    'source',
    'gayax-web',
  );
  const contractPath = path.join(
    sourceRoot,
    'public',
    'rf-w043-zone-announcement-contract.js',
  );
  const browserContractPath = path.join(
    sourceRoot,
    'public',
    'rf-w043-zone-announcement-browser-contract.js',
  );
  const authorityPath = path.join(
    sourceRoot,
    'src',
    'zone-announcement-authority.js',
  );
  const expectedPins = new Map(
    fixture.sourceRows.map((entry) => [entry.key, entry.sha256]),
  );
  for (const [key, filePath] of [
    ['contract', contractPath],
    ['browserContract', browserContractPath],
    ['authority', authorityPath],
  ]) {
    const actualSha256 = sha256(fs.readFileSync(filePath));
    fixtureGuard(
      actualSha256 === expectedPins.get(key),
      'source-fixture-module-pin-binding-mismatch',
      { key, actualSha256, expectedSha256: expectedPins.get(key) },
    );
  }
  const authorityUrl = pathToFileURL(authorityPath).href;
  RF_W043_HISTORICAL_AUTHORITY_URLS.add(authorityUrl);
  ensureRfW043HistoricalGameDataHook();
  const [contract, browserContract, authority] = await Promise.all([
    import(pathToFileURL(contractPath).href),
    import(pathToFileURL(browserContractPath).href),
    import(authorityUrl),
  ]);
  const requiredContractExports = [
    'RF_W043_ANNOUNCEMENT_TEMPLATE',
    'RF_W043_ASSERTION_NAMES',
    'RF_W043_BIT0_ZONE_IDS',
    'RF_W043_CONTRACT_SCHEMA',
    'RF_W043_DIRECT_NAME_WHITELIST',
    'RF_W043_GENERATED_AT',
    'RF_W043_ISSUE',
    'RF_W043_ISSUE_NUMBER',
    'RF_W043_LOCATION_SOURCE',
    'RF_W043_MESSAGE_ID',
    'RF_W043_RESIDUAL_REGISTER_SCHEMA',
    'RF_W043_RESIDUAL_SPECS',
    'RF_W043_ROUND',
    'RF_W043_SCOPE',
    'RF_W043_WORK_ITEM',
    'RF_W043_ZONE_SOURCE',
    'assertRfW043ContractInvariants',
    'assertRfW043ResidualRegisterInvariants',
    'createZoneAnnouncementState',
    'resolveClassicLocation',
    'resolveZoneRefresh',
  ];
  fixtureGuard(
    requiredContractExports.every(
      (name) => contract[name] !== undefined,
    ),
    'source-fixture-contract-exports-mismatch',
  );
  fixtureGuard(
    typeof browserContract.inspectRfW043BrowserWiring === 'function',
    'source-fixture-browser-contract-exports-mismatch',
  );
  fixtureGuard(
    typeof authority.createZoneAnnouncementAuthority === 'function'
      && typeof authority.getZoneAnnouncementAuthority === 'function',
    'source-fixture-authority-exports-mismatch',
  );
  return {
    contract: {
      ...contract,
      createZoneAnnouncementAuthority:
        authority.createZoneAnnouncementAuthority,
      getZoneAnnouncementAuthority:
        authority.getZoneAnnouncementAuthority,
    },
    browserContract,
    authority,
  };
}

const DEFAULT_HISTORICAL_FIXTURE =
  loadRfW043HistoricalFixture();
const DEFAULT_W042B_HISTORICAL_FIXTURE =
  loadRfW042BHistoricalFixture();
const DEFAULT_HISTORICAL_MODULES =
  await loadRfW043HistoricalModules(DEFAULT_HISTORICAL_FIXTURE);
const {
  RF_W043_ANNOUNCEMENT_TEMPLATE,
  RF_W043_ASSERTION_NAMES,
  RF_W043_BIT0_ZONE_IDS,
  RF_W043_CONTRACT_SCHEMA,
  RF_W043_DIRECT_NAME_WHITELIST,
  RF_W043_GENERATED_AT,
  RF_W043_ISSUE,
  RF_W043_ISSUE_NUMBER,
  RF_W043_LOCATION_SOURCE,
  RF_W043_MESSAGE_ID,
  RF_W043_RESIDUAL_REGISTER_SCHEMA,
  RF_W043_RESIDUAL_SPECS,
  RF_W043_ROUND,
  RF_W043_SCOPE,
  RF_W043_WORK_ITEM,
  RF_W043_ZONE_SOURCE,
  assertRfW043ContractInvariants,
  assertRfW043ResidualRegisterInvariants,
  createZoneAnnouncementState,
  resolveClassicLocation,
  resolveZoneRefresh,
} = DEFAULT_HISTORICAL_MODULES.contract;
const {
  inspectRfW043BrowserWiring,
} = DEFAULT_HISTORICAL_MODULES.browserContract;
const {
  createZoneAnnouncementAuthority,
} = DEFAULT_HISTORICAL_MODULES.authority;
const historicalAuthorityCache = new Map();

export function getRfW043HistoricalFixture() {
  return DEFAULT_HISTORICAL_FIXTURE;
}

export function getRfW043HistoricalModules() {
  return DEFAULT_HISTORICAL_MODULES;
}

export function getRfW043HistoricalAuthority(zoneId) {
  const cacheKey = String(zoneId);
  if (!historicalAuthorityCache.has(cacheKey)) {
    historicalAuthorityCache.set(
      cacheKey,
      DEFAULT_HISTORICAL_MODULES.authority
        .getZoneAnnouncementAuthority(zoneId),
    );
  }
  return structuredClone(historicalAuthorityCache.get(cacheKey));
}

export function inspectRfW043SourceInputs(
  overrides = new Map(),
  fixture = DEFAULT_HISTORICAL_FIXTURE,
) {
  const lookup = overrides instanceof Map ? overrides : new Map();
  return new Map(fixture.sourceRows.map((row) => {
    const normalized = normalizeRelative(row.logicalPath);
    const override = lookup.get(normalized) ?? lookup.get(row.logicalPath);
    const historical = fixture.sourceBuffersByLogicalPath.get(
      normalized,
    );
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
        (segment) => (
          segment === ''
          || segment === '.'
          || segment === '..'
        ),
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

export function inspectRfW043SourceDrift({
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
  currentSourceRoot = rootDirectory,
} = {}) {
  const fixture = loadRfW043HistoricalFixture({
    repoRoot: rootDirectory,
    sourceFixtureRoot,
  });
  const historicalBundle = (
    fixture.resolvedRoot
    === path.resolve(repoRoot, RF_W043_SOURCE_FIXTURE_DIRECTORY)
  )
    ? createRfW043Bundle()
    : createRfW043Bundle({
      repoRoot: rootDirectory,
      sourceFixtureRoot: fixture.resolvedRoot,
    });
  const historicalIntegrity = verifyRfW043BundleIntegrity(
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
      const occurrenceDrift =
        current.occurrences !== anchor.occurrences;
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
      boundary: boundary.boundary,
      byteDrift: status !== 'unchanged',
      expected: {
        bytes: historical.bytes,
        lines: historical.lines,
        sha256: historical.sha256,
      },
      actual,
      anchors: {
        checkedCount: currentAnchors.length,
        exactCount: currentAnchors.filter(
          (entry) => entry.exact,
        ).length,
        driftCount: currentAnchors.filter(
          (entry) => !entry.exact,
        ).length,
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
    nonRegularSourceCount: sourceEntries.filter(
      (entry) => entry.boundary === 'non-regular',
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
    exactCount: anchorEntries.filter(
      (entry) => entry.exact,
    ).length,
    driftCount: anchorEntries.filter(
      (entry) => !entry.exact,
    ).length,
    entries: anchorEntries,
  };
  const driftDetected = (
    byteDrift.driftedSourceCount > 0
    || byteDrift.missingSourceCount > 0
    || anchorDrift.driftCount > 0
  );
  return {
    mode: 'source-drift',
    workItem: 'RF-W043',
    issue: '#130',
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
      fixtureIdentifier: RF_W043_SOURCE_FIXTURE_IDENTIFIER,
      snapshotIndexSha256: fixture.indexIdentity.sha256,
      browserWitnessStatus: fixture.browserWitness.status,
    },
    sourceFixture: {
      schema: RF_W043_SOURCE_FIXTURE_SCHEMA,
      fixtureIdentifier: RF_W043_SOURCE_FIXTURE_IDENTIFIER,
      fixtureDirectory: RF_W043_SOURCE_FIXTURE_DIRECTORY,
      snapshotIndexPin: {
        ...RF_W043_SOURCE_FIXTURE_INDEX_PIN,
      },
      exactFileCount: RF_W043_SOURCE_FIXTURE_EXPECTED_FILES.length,
      sourceFileCount: fixture.sourceRows.length,
      browserWitnessFileCount: fixture.browserWitnesses.length,
      totalSourceBytes:
        RF_W043_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
      totalBrowserWitnessBytes:
        RF_W043_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
      aggregateSourceManifestSha256:
        RF_W043_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
      aggregateBrowserWitnessManifestSha256:
        RF_W043_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
    },
    byteDrift,
    anchorDrift,
    readonlyBoundary: {
      currentProductModulesImported: false,
      currentSourcesParticipateInHistoricalExitCode: false,
      historicalFixtureModified: false,
      currentSourceRoot: resolvedCurrentRoot,
      symlinkAndJunctionPolicy:
        'fail-closed-on-root-nested-and-leaf-links',
    },
  };
}

export function inspectRfW043Supersession({
  repoRoot: rootDirectory = repoRoot,
  currentSourceRoot = rootDirectory,
} = {}) {
  const resolvedRoot = inspectCurrentSourceRootBoundary(
    currentSourceRoot,
  );
  const signals = [];
  for (const logicalPath of RF_W043_SUPERSESSION_EXISTENCE_PATHS) {
    const boundary = inspectCurrentSourcePathBoundary(
      resolvedRoot,
      logicalPath,
    );
    if (!boundary.stat) continue;
    signals.push({
      kind: boundary.stat.isFile()
        ? 'rf-w044-module-present'
        : 'rf-w044-module-non-regular',
      path: logicalPath,
    });
  }
  for (const logicalPath of RF_W043_SUPERSESSION_CONTENT_PATHS) {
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
        new RegExp(RF_W043_SUPERSESSION_PATTERN.source, 'g'),
      ) ?? [],
    )];
    if (matches.length > 0) {
      signals.push({
        kind: 'rf-w044-runtime-reference',
        path: logicalPath,
        markers: matches,
      });
    }
  }
  return {
    schema: 'gayax-rf-w043-rf-w044-supersession-check-v1',
    checkedRoot: resolvedRoot,
    superseded: signals.length > 0,
    supersededBy: signals.length > 0 ? 'RF-W044' : null,
    signals,
    readonlyBoundary: {
      writesPerformed: false,
      rfW044FilesModified: false,
    },
  };
}

export function inspectRfW043BrowserWriteGuard({
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
  currentSourceRoot = rootDirectory,
  supersessionRoot = currentSourceRoot,
} = {}) {
  const blockingReasons = [];
  let drift = null;
  let supersession = null;
  try {
    drift = inspectRfW043SourceDrift({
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
    supersession = inspectRfW043Supersession({
      repoRoot: rootDirectory,
      currentSourceRoot: supersessionRoot,
    });
    if (supersession.superseded) {
      blockingReasons.push({
        code: 'rf-w044-superseded',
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
    schema: 'gayax-rf-w043-browser-write-guard-v1',
    allowed: blockingReasons.length === 0,
    blockingCodes: blockingReasons.map((entry) => entry.code),
    blockingReasons,
    drift,
    supersession,
    policy: {
      failClosedBeforeOutputDeletion: true,
      failClosedOnSourceDrift: true,
      failClosedOnRfW044Supersession: true,
      historicalFixtureWriteAllowed: false,
      currentRuntimeObservationMustBeLabelled: true,
    },
  };
}

export function verifyRfW043HistoricalBrowserWitness({
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
} = {}) {
  try {
    const fixture = loadRfW043HistoricalFixture({
      repoRoot: rootDirectory,
      sourceFixtureRoot,
    });
    return {
      status: 'verified',
      mismatches: [],
      fixture,
      witness: fixture.browserWitness,
      sourceObservation: RF_W043_SOURCE_OBSERVATION_BINDING,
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
      sourceObservation: RF_W043_SOURCE_OBSERVATION_BINDING,
    };
  }
}

function localFromClassicWorld(worldX, worldY, bounds) {
  return {
    x: worldX / 20 - bounds.minX,
    y: worldY / 20 - bounds.minY,
  };
}

function syntheticAuthority({
  locations,
  zones,
  currentZoneId,
  bounds = { minX: 0, minY: 0, width: 10000, height: 10000 },
}) {
  const orderedLocations = locations.map((record, order) => ({
    order,
    id: record.id ?? order + 1,
    cnName: record.cnName,
    enName: record.enName ?? record.cnName,
    x: record.x,
    y: record.y,
    third: record.third ?? 0,
    radius: record.radius,
    ...(record.cnRef ? { cnRef: record.cnRef } : {}),
    ...(record.enRef ? { enRef: record.enRef } : {}),
  }));
  const orderedZones = zones.map((zone, order) => ({
    order,
    id: zone.id,
    name: zone.name,
    type: zone.type ?? 2,
    runtimeFlags: zone.runtimeFlags,
    xMin: zone.xMin,
    yMin: zone.yMin,
    width: zone.width,
    height: zone.height,
    xMaxExclusive: zone.xMin + zone.width,
    yMaxExclusive: zone.yMin + zone.height,
    ...(zone.nameRef ? { nameRef: zone.nameRef } : {}),
  }));
  const current = orderedZones.find((zone) => zone.id === currentZoneId);
  return createZoneAnnouncementAuthority({
    locationRecords: orderedLocations,
    zones: orderedZones,
    currentZoneId,
    currentZoneBounds: current ? bounds : null,
    source: {
      locationSha256: 'synthetic-location',
      zonesSha256: 'synthetic-zones',
      locationBytes: 0,
      zonesBytes: 0,
      acp: 936,
    },
  });
}

function rounded(value, digits = 6) {
  return Number(Number(value).toFixed(digits));
}

function evaluateAssertions({
  locationBuffer,
  zonesBuffer,
  locationRecords,
  zones,
  gameAppBuffer,
  w042ContractBuffer,
  w042TestBuffer,
}) {
  const context = {};
  const definitions = [
    [RF_W043_ASSERTION_NAMES[0], () => {
      assert.equal(locationBuffer.length, RF_W043_LOCATION_SOURCE.bytes);
      assert.equal(sha256(locationBuffer), RF_W043_LOCATION_SOURCE.sha256);
      assert.equal(zonesBuffer.length, RF_W043_ZONE_SOURCE.bytes);
      assert.equal(sha256(zonesBuffer), RF_W043_ZONE_SOURCE.sha256);
      context.sourceBytes = {
        location: locationBuffer.length,
        zones: zonesBuffer.length,
      };
      return `${locationBuffer.length}/${zonesBuffer.length} bytes pinned`;
    }],
    [RF_W043_ASSERTION_NAMES[1], () => {
      assert.equal(locationRecords.length, 47);
      assert.equal(new Set(locationRecords.map((record) => record.id)).size, 47);
      assert.deepEqual(
        [...new Set(locationRecords.map((record) => record.radius))]
          .sort((left, right) => left - right),
        [0, 200],
      );
      const authority = getRfW043HistoricalAuthority(199);
      assert.equal(authority.locationRecords.length, 47);
      assert.deepEqual(
        authority.locationRecords.map((record) => ({
          order: record.order,
          id: record.id,
          cnName: record.cnName,
          enName: record.enName,
          x: record.x,
          y: record.y,
          third: record.third,
          radius: record.radius,
        })),
        locationRecords.map((record) => ({
          order: record.order,
          id: record.id,
          cnName: record.cnName,
          enName: record.enName,
          x: record.x,
          y: record.y,
          third: record.third,
          radius: record.radius,
        })),
      );
      context.locationCount = locationRecords.length;
      context.locationUniqueIds = 47;
      context.locationRadiusValues = [0, 200];
      return '47 records / 47 unique IDs / radius [0,200]';
    }],
    [RF_W043_ASSERTION_NAMES[2], () => {
      assert.equal(zones.length, 49);
      assert.equal(new Set(zones.map((zone) => zone.id)).size, 49);
      const authority = getRfW043HistoricalAuthority(199);
      assert.equal(authority.zones.length, 49);
      assert.deepEqual(
        authority.zones.map((zone) => ({
          order: zone.order,
          id: zone.id,
          name: zone.name,
          type: zone.type,
          runtimeFlags: zone.runtimeFlags,
          xMin: zone.xMin,
          yMin: zone.yMin,
          width: zone.width,
          height: zone.height,
          xMaxExclusive: zone.xMaxExclusive,
          yMaxExclusive: zone.yMaxExclusive,
        })),
        zones.map((zone) => ({
          order: zone.order,
          id: zone.id,
          name: zone.name,
          type: zone.type,
          runtimeFlags: zone.runtimeFlags,
          xMin: zone.xMin,
          yMin: zone.yMin,
          width: zone.width,
          height: zone.height,
          xMaxExclusive: zone.xMaxExclusive,
          yMaxExclusive: zone.yMaxExclusive,
        })),
      );
      const zone199 = zones.find((zone) => zone.id === 199);
      const zone321 = zones.find((zone) => zone.id === 321);
      const zone599 = zones.find((zone) => zone.id === 599);
      assert.equal(zone199?.runtimeFlags, 6);
      assert.equal(zone321?.runtimeFlags, 5);
      assert.equal(zone599?.runtimeFlags, 6);
      context.zoneCount = zones.length;
      context.zoneUniqueIds = 49;
      return '49 records / 49 unique IDs / flags 199=6,321=5,599=6';
    }],
    [RF_W043_ASSERTION_NAMES[3], () => {
      const bit0 = zones
        .filter((zone) => (zone.runtimeFlags & 1) !== 0)
        .map((zone) => zone.id);
      assert.deepEqual(bit0, [...RF_W043_BIT0_ZONE_IDS]);
      assert.deepEqual(
        RF_W043_BIT0_ZONE_IDS.filter((zoneId) => (
          RF_W043_DIRECT_NAME_WHITELIST.includes(zoneId)
        )),
        [...RF_W043_DIRECT_NAME_WHITELIST],
      );
      assert.deepEqual(
        RF_W043_BIT0_ZONE_IDS.filter((zoneId) => (
          !RF_W043_DIRECT_NAME_WHITELIST.includes(zoneId)
        )),
        [107, 131, 420, 520],
      );
      context.bit0ZoneIds = bit0;
      context.directNameWhitelist = [...RF_W043_DIRECT_NAME_WHITELIST];
      return 'bit0=11, direct whitelist=7, unlisted=107/131/420/520';
    }],
    [RF_W043_ASSERTION_NAMES[4], () => {
      const authority = getRfW043HistoricalAuthority(321);
      const zone321 = authority.zones.find((zone) => zone.id === 321);
      assert.equal(zone321?.name, '水牢');
      assert.equal(zone321?.type, 3);
      assert.equal(zone321?.runtimeFlags, 5);
      assert.deepEqual(authority.currentZone?.serverBounds, {
        minX: 35000,
        minY: 19000,
        maxX: 40000,
        maxY: 24000,
        width: 5000,
        height: 5000,
      });
      const first = resolveZoneRefresh(
        createZoneAnnouncementState(),
        authority,
        { zoneId: '321', x: 4611.5, y: 1814.301, acp: 936 },
      );
      const second = resolveZoneRefresh(
        first.state,
        authority,
        { zoneId: '321', x: 4611.5, y: 1814.301, acp: 936 },
      );
      assert.equal(first.branch, 'zone-direct-name');
      assert.equal(first.name, '水牢');
      assert.equal(first.changed, true);
      assert.equal(first.shouldAnnounce, false);
      assert.equal(first.text, null);
      assert.equal(second.changed, false);
      assert.equal(second.shouldAnnounce, false);
      assert.equal(first.state.cachedName, '水牢');
      context.zone321 = {
        id: 321,
        name: '水牢',
        type: 3,
        runtimeFlags: 5,
        serverBounds: authority.currentZone.serverBounds,
        branch: first.branch,
        suppressesAnnouncement: true,
        repeatedChanged: second.changed,
      };
      return 'Zone 321 type=3 runtimeFlags=5 direct-name only';
    }],
    [RF_W043_ASSERTION_NAMES[5], () => {
      const expected = [
        { zoneId: '199', name: '图本萨', x: 1038, y: 13035.6015625, id: 1101 },
        { zoneId: '299', name: '维奥瓦', x: 18611.5, y: 8133.400390625, id: 1201 },
        { zoneId: '399', name: '兰蒂', x: 3830, y: 1375, id: 1301 },
      ];
      context.starterSpawns = expected.map((entry) => {
        const authority = getRfW043HistoricalAuthority(entry.zoneId);
        const result = resolveZoneRefresh(
          createZoneAnnouncementState(),
          authority,
          { zoneId: entry.zoneId, x: entry.x, y: entry.y, acp: 936 },
        );
        assert.equal(result.branch, 'location-resolver');
        assert.equal(result.name, entry.name);
        assert.equal(result.text, `进入${entry.name}地区。`);
        assert.equal(result.shouldAnnounce, true);
        assert.equal(result.changed, true);
        assert.equal(result.nearestRecordId, entry.id);
        assert.equal(result.flag, true);
        assert.ok(result.nearestDistance < result.nearestRadius);
        return {
          zoneId: entry.zoneId,
          local: { x: entry.x, y: entry.y },
          name: result.name,
          recordId: result.nearestRecordId,
          nearestDistance: rounded(result.nearestDistance),
          nearestRadius: result.nearestRadius,
          announcement: result.text,
        };
      });
      return '199 图本萨 / 299 维奥瓦 / 399 兰蒂';
    }],
    [RF_W043_ASSERTION_NAMES[6], () => {
      const bounds = { minX: -100000, minY: 0, width: 200000, height: 10000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 100,
        zones: [{
          id: 100,
          name: 'Fallback',
          runtimeFlags: 0,
          xMin: 0,
          yMin: 0,
          width: 1,
          height: 1,
        }],
        locations: [
          { id: 1, cnName: '第一地点', enName: 'First Place', x: 0, y: 0, radius: 200 },
          { id: 2, cnName: '第二地点', enName: 'Second Place', x: 200, y: 0, radius: 200 },
        ],
      });
      const point = localFromClassicWorld(10000, 0, bounds);
      const result = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        { x: point.x, y: point.y, acp: 936 },
      );
      assert.equal(result.nearestRecordId, 1);
      assert.equal(result.name, '第一地点');
      assert.equal(result.nearestDistance, 10000);
      context.tie = {
        world: { x: 10000, y: 0 },
        nearestRecordId: result.nearestRecordId,
        nearestDistance: result.nearestDistance,
        name: result.name,
      };
      context.tieAuthority = authority;
      context.tiePoint = point;
      return 'equidistant midpoint keeps first record at distance 10000';
    }],
    [RF_W043_ASSERTION_NAMES[7], () => {
      const english = resolveClassicLocation(
        createZoneAnnouncementState(),
        context.tieAuthority,
        { x: context.tiePoint.x, y: context.tiePoint.y, acp: 1252 },
      );
      assert.equal(english.name, 'First Place');
      assert.equal(english.nearestRecordId, 1);
      context.locale = {
        acp1252: english.name,
        acp936: context.tie.name,
        selection: 'acp===1252 uses enName; all other ACP uses cnName',
      };
      return 'ACP 1252 -> First Place; ACP 936 -> 第一地点';
    }],
    [RF_W043_ASSERTION_NAMES[8], () => {
      const bounds = { minX: -100000, minY: 0, width: 200000, height: 10000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 100,
        zones: [{
          id: 100,
          name: 'Boundary Zone',
          runtimeFlags: 0,
          xMin: 0,
          yMin: 0,
          width: 1,
          height: 1,
        }],
        locations: [{
          id: 7,
          cnName: '界内地点',
          x: 0,
          y: 0,
          radius: 200,
        }],
      });
      const insidePoint = localFromClassicWorld(-19999, 0, bounds);
      const boundaryPoint = localFromClassicWorld(-20000, 0, bounds);
      const inside = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        { x: insidePoint.x, y: insidePoint.y },
      );
      const boundary = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        { x: boundaryPoint.x, y: boundaryPoint.y },
      );
      assert.equal(inside.nearestDistance, 19999);
      assert.equal(inside.insideRadius, true);
      assert.equal(inside.flag, true);
      assert.equal(boundary.nearestDistance, 20000);
      assert.equal(boundary.insideRadius, false);
      assert.equal(boundary.flag, false);
      assert.equal(boundary.name, 'Boundary Zone');
      assert.equal(boundary.fallback.used, true);
      context.strictRadius = {
        rule: 'nearestDistance < radius * 100',
        inside: { distance: 19999, insideRadius: true, flag: true },
        boundary: {
          distance: 20000,
          insideRadius: false,
          flag: false,
          fallbackUsed: true,
        },
      };
      return '19999 inside; 20000 exact boundary outside';
    }],
    [RF_W043_ASSERTION_NAMES[9], () => {
      const bounds = { minX: -10000, minY: 30000, width: 10000, height: 20000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 998,
        zones: [{
          id: 998,
          name: 'Fallback A',
          runtimeFlags: 0,
          xMin: 0,
          yMin: 0,
          width: 1,
          height: 1,
        }],
        locations: [
          { id: 1101, cnName: '图本萨', enName: 'trupenza', x: -1830, y: 8620, radius: 200 },
          { id: 1102, cnName: '哈尔克', enName: 'hark', x: -1180, y: 8830, radius: 200 },
        ],
      });
      let state = createZoneAnnouncementState();
      const inputs = [
        { point: [-183000, 862000], name: '图本萨', changed: true, flag: true, event: 'radius-name-change' },
        { point: [-183000, 862000], name: '图本萨', changed: false, flag: true, event: 'radius-cached' },
        { point: [-163000, 862000], name: 'Fallback A', changed: true, flag: false, event: 'zone-fallback-name-change' },
        { point: [-163000, 862000], name: 'Fallback A', changed: false, flag: false, event: 'zone-fallback-cached' },
        { point: [-183000, 862000], name: '图本萨', changed: true, flag: true, event: 'radius-name-change' },
      ];
      const steps = inputs.map((entry) => {
        const local = localFromClassicWorld(entry.point[0], entry.point[1], bounds);
        const result = resolveClassicLocation(
          state,
          authority,
          { x: local.x, y: local.y, acp: 936 },
        );
        state = result.state;
        assert.equal(result.name, entry.name);
        assert.equal(result.changed, entry.changed);
        assert.equal(result.flag, entry.flag);
        assert.equal(result.event, entry.event);
        return {
          name: result.name,
          changed: result.changed,
          flag: result.flag,
          event: result.event,
        };
      });
      context.sequence = steps;
      return steps.map((step) => step.event).join(' -> ');
    }],
    [RF_W043_ASSERTION_NAMES[10], () => {
      const bounds = { minX: -10000, minY: 30000, width: 10000, height: 20000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 998,
        zones: [{
          id: 998,
          name: '图本萨',
          nameRef: 'loc:0:cn',
          runtimeFlags: 0,
          xMin: 0,
          yMin: 0,
          width: 10,
          height: 10,
        }],
        locations: [{
          id: 1101,
          cnName: '图本萨',
          enName: 'trupenza',
          x: -1830,
          y: 8620,
          radius: 200,
        }],
      });
      const center = localFromClassicWorld(-183000, 862000, bounds);
      const boundary = localFromClassicWorld(-163000, 862000, bounds);
      const first = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        { x: center.x, y: center.y, acp: 936 },
      );
      const second = resolveClassicLocation(
        first.state,
        authority,
        { x: boundary.x, y: boundary.y, acp: 936 },
      );
      const third = resolveClassicLocation(
        second.state,
        authority,
        { x: center.x, y: center.y, acp: 936 },
      );
      assert.equal(first.changed, true);
      assert.equal(first.flag, true);
      assert.equal(second.changed, false);
      assert.equal(second.flag, false);
      assert.equal(second.event, 'zone-fallback-cached');
      assert.equal(third.changed, false);
      assert.equal(third.flag, false);
      assert.equal(third.source, 'radius-same-pointer-flag-clear-zone-cached');
      context.samePointer = {
        enter: { changed: first.changed, flag: first.flag },
        exit: { changed: second.changed, flag: second.flag, event: second.event },
        reenter: {
          changed: third.changed,
          flag: third.flag,
          source: third.source,
        },
      };
      return 'shared nameRef retains cache identity; flag remains cleared';
    }],
    [RF_W043_ASSERTION_NAMES[11], () => {
      const bounds = { minX: -100000, minY: -100000, width: 200000, height: 200000 };
      const zones = [
        { id: 300, name: 'No Bit One', runtimeFlags: 4, xMin: 1000, yMin: 1000, width: 20, height: 20 },
        { id: 100, name: 'Alpha Zone', runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 10, height: 10 },
        { id: 200, name: 'Beta Zone', runtimeFlags: 2, xMin: 1010, yMin: 1000, width: 10, height: 10 },
        { id: 400, name: 'Beta Zone', runtimeFlags: 2, xMin: 1000, yMin: 1010, width: 10, height: 10 },
        { id: 500, name: 'Gamma Zone', runtimeFlags: 2, xMin: 999, yMin: 1000, width: 1, height: 10 },
      ];
      const resolvePoint = (zoneId, worldX, worldY, zoneList = zones) => {
        const authority = syntheticAuthority({
          bounds,
          currentZoneId: zoneId,
          zones: zoneList,
          locations: [{ id: 1, cnName: 'Far Place', x: 9000, y: 9000, radius: 0 }],
        });
        const local = localFromClassicWorld(worldX, worldY, bounds);
        return resolveClassicLocation(
          createZoneAnnouncementState(),
          authority,
          { x: local.x, y: local.y },
        );
      };
      const lower = resolvePoint(100, 0, 0);
      const xUpper = resolvePoint(100, 100000, 0);
      const yUpper = resolvePoint(100, 0, 100000);
      const negative = resolvePoint(500, -1, 0, [zones[4], zones[1], zones[2], zones[3]]);
      const noMatch = resolvePoint(100, 100000, 100000);
      const currentNoBitOne = resolvePoint(300, 0, 0);
      const bitOneRequired = resolveClassicLocation(
        createZoneAnnouncementState(),
        syntheticAuthority({
          bounds,
          currentZoneId: 100,
          zones: [
            { id: 300, name: 'No Bit One', runtimeFlags: 4, xMin: 1000, yMin: 1000, width: 20, height: 20 },
            { id: 100, name: 'Alpha Zone', runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 10, height: 10 },
          ],
          locations: [{ id: 1, cnName: 'Far Place', x: 9000, y: 9000, radius: 0 }],
        }),
        localFromClassicWorld(0, 0, bounds),
      );
      assert.equal(lower.name, 'Alpha Zone');
      assert.equal(lower.fallback.matchedRecordIndex, 1);
      assert.equal(xUpper.name, 'Beta Zone');
      assert.equal(xUpper.fallback.zoneX, 1010);
      assert.equal(yUpper.name, 'Beta Zone');
      assert.equal(yUpper.fallback.zoneY, 1010);
      assert.equal(negative.name, 'Gamma Zone');
      assert.equal(negative.fallback.zoneX, 999);
      assert.equal(noMatch.fallback.matchedRecordIndex, null);
      assert.equal(noMatch.name, 'Alpha Zone');
      assert.equal(currentNoBitOne.fallback.scanned, false);
      assert.equal(currentNoBitOne.name, 'No Bit One');
      assert.equal(bitOneRequired.fallback.matchedRecordIndex, 1);
      assert.equal(bitOneRequired.fallback.matchedZoneId, 100);
      assert.equal(bitOneRequired.name, 'Alpha Zone');
      context.zoneFallback = {
        rectangleRule: 'half-open [xMin,xMaxExclusive) x [yMin,yMaxExclusive)',
        order: 'zones.txt file order',
        bit1Gate: 'runtimeFlags & 2',
        lower: lower.fallback,
        xUpper: xUpper.fallback,
        yUpper: yUpper.fallback,
        negative: negative.fallback,
        noMatch: noMatch.fallback,
        currentNoBitOne: currentNoBitOne.fallback,
      };
      return 'lower/xUpper/yUpper/negative/no-match/bit1/current-no-bit1';
    }],
    [RF_W043_ASSERTION_NAMES[12], () => {
      const bounds = { minX: -100000, minY: -100000, width: 200000, height: 200000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 100,
        zones: [
          { id: 0, name: 'Zero Row', runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 5, height: 5 },
          { id: 100, name: 'Alpha Zone', runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 10, height: 10 },
        ],
        locations: [{ id: 1, cnName: 'Far', x: 9000, y: 9000, radius: 0 }],
      });
      const result = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        localFromClassicWorld(0, 0, bounds),
      );
      assert.equal(result.fallback.matchedRecordIndex, 0);
      assert.equal(result.fallback.matchedZoneId, 0);
      assert.equal(Object.hasOwn(result.fallback, 'name'), false);
      assert.equal(result.name, 'Alpha Zone');
      context.zoneIdZero = {
        matchedRecordIndex: result.fallback.matchedRecordIndex,
        matchedZoneId: result.fallback.matchedZoneId,
        resolvedName: result.name,
        currentNameReused: true,
      };
      return 'zoneId=0 first hit reuses current zone name';
    }],
    [RF_W043_ASSERTION_NAMES[13], () => {
      const zone199 = getRfW043HistoricalAuthority(199).zones.find((zone) => zone.id === 199);
      const zone321 = getRfW043HistoricalAuthority(321).zones.find((zone) => zone.id === 321);
      assert.equal(zone199?.runtimeFlags & 1, 0);
      assert.equal(zone321?.runtimeFlags & 1, 1);
      const resolver = resolveZoneRefresh(
        createZoneAnnouncementState(),
        getRfW043HistoricalAuthority(199),
        { zoneId: '199', x: 1038, y: 13035.6015625, acp: 936 },
      );
      const direct = resolveZoneRefresh(
        createZoneAnnouncementState(),
        getRfW043HistoricalAuthority(321),
        { zoneId: '321', x: 4611.5, y: 1814.301, acp: 936 },
      );
      assert.equal(resolver.branch, 'location-resolver');
      assert.equal(resolver.shouldAnnounce, true);
      assert.equal(direct.branch, 'zone-direct-name');
      assert.equal(direct.shouldAnnounce, false);
      context.bit0Routing = {
        zone199RuntimeFlags: zone199.runtimeFlags,
        zone321RuntimeFlags: zone321.runtimeFlags,
        zone199Branch: resolver.branch,
        zone321Branch: direct.branch,
        announcementTemplate: RF_W043_ANNOUNCEMENT_TEMPLATE,
        messageId: RF_W043_MESSAGE_ID,
      };
      return 'bit0=0 resolver announces; bit0=1 whitelist refreshes name only';
    }],
    [RF_W043_ASSERTION_NAMES[14], () => {
      const initial = createZoneAnnouncementState({
        cachedName: '既有名称',
        cachedRef: 'existing-ref',
        radiusFlag: false,
      });
      const result = resolveZoneRefresh(
        initial,
        getRfW043HistoricalAuthority(107),
        { zoneId: '107', x: 100, y: 100, acp: 936 },
      );
      assert.equal(result.branch, 'zone-direct-name-unlisted');
      assert.equal(result.directNameRefresh, false);
      assert.equal(result.changed, false);
      assert.equal(result.shouldAnnounce, false);
      assert.equal(result.text, null);
      assert.equal(result.name, '既有名称');
      assert.deepEqual(result.state, initial);
      context.unlistedBit0 = {
        zoneId: 107,
        branch: result.branch,
        name: result.name,
        changed: result.changed,
      };
      return 'Zone 107 returns without resolver or name update';
    }],
    [RF_W043_ASSERTION_NAMES[15], () => {
      const realtimeSource = DEFAULT_HISTORICAL_FIXTURE
        .sourceBuffersByLogicalPath
        .get('gayax-web/src/realtime.js')
        .toString('utf8');
      const authoritySource = DEFAULT_HISTORICAL_FIXTURE
        .sourceBuffersByLogicalPath
        .get('gayax-web/src/zone-announcement-authority.js')
        .toString('utf8');
      assert.match(
        realtimeSource,
        /zoneAnnouncementAuthority:\s*getZoneAnnouncementAuthority\(runtime\.world\.id\)/,
      );
      assert.match(
        realtimeSource,
        /getZoneAnnouncementAuthority,\s*\n\}\s*from '\.\/zone-announcement-authority\.js';/,
      );
      assert.match(
        authoritySource,
        /export function getZoneAnnouncementAuthority\(zoneId\)/,
      );
      const authority = getRfW043HistoricalAuthority(199);
      assert.equal(authority.schema, 'gayax-rf-w043-zone-announcement-authority-v1');
      assert.equal(authority.locationRecords.length, 47);
      assert.equal(authority.zones.length, 49);
      assert.equal(authority.currentZone.id, 199);
      assert.deepEqual(
        JSON.parse(JSON.stringify(authority)),
        authority,
      );
      const resolved = resolveZoneRefresh(
        createZoneAnnouncementState(),
        authority,
        { zoneId: '199', x: 1038, y: 13035.6015625 },
      );
      assert.equal(resolved.name, '图本萨');
      assert.equal(resolved.shouldAnnounce, true);
      context.sessionAuthority = {
        schema: authority.schema,
        locationRecords: authority.locationRecords.length,
        zones: authority.zones.length,
        currentZoneId: authority.currentZone.id,
        serializable: true,
        starterResolution: resolved.name,
      };
      return 'sessionPayload carries serializable 47/49 authority for Zone 199';
    }],
    [RF_W043_ASSERTION_NAMES[16], () => {
      const gameApp = gameAppBuffer.toString('utf8');
      const w042Contract = w042ContractBuffer.toString('utf8');
      const w042Test = w042TestBuffer.toString('utf8');
      const wiring = inspectRfW043BrowserWiring(gameApp);
      assert.equal(wiring.wired, true, JSON.stringify(wiring.checks));
      assert.deepEqual(wiring.forbiddenMarkersFound, []);
      assert.equal(w042Contract.includes('进入水牢地区。'), true);
      assert.equal(w042Test.includes('进入水牢地区。'), true);
      context.browserBoundary = {
        w042HistoricalWitnessFrozen: true,
        w043WiredInGameApp: true,
        gameApp: sourceIdentity(
          'gayax-web/public/game-app.js',
          gameAppBuffer,
        ),
        wiringChecks: wiring.checks,
        w042HistoricalCrossZoneAnnouncement: '进入水牢地区。',
        browserEvidence:
          'gayax-web/output/rf-w043-zone-announcement-browser/report.json',
      };
      return 'game-app.js consumes W043 authority and telemetry; W042 historical witness remains frozen';
    }],
    [RF_W043_ASSERTION_NAMES[17], () => {
      assert.deepEqual(
        [...RF_W043_VERIFIER_ARTIFACT_NAMES].sort(),
        expectedArtifactSet(),
      );
      assert.deepEqual(
        [...RF_W043_CONTENT_ARTIFACT_NAMES].sort(),
        expectedContentSet(),
      );
      assert.equal(
        RF_W043_CONTENT_ARTIFACT_NAMES.includes(MANIFEST_FILE),
        false,
      );
      assert.equal(new Set(RF_W043_VERIFIER_ARTIFACT_NAMES).size, 4);
      context.exactSet = {
        files: expectedArtifactSet(),
        contentFiles: expectedContentSet(),
        manifestSelfExcluded: true,
      };
      return '4-file exact-set with 3 content files; manifest self-excluded';
    }],
  ];

  const assertions = definitions.map(([name, run]) => {
    try {
      const detail = run();
      return { name, passed: true, detail };
    } catch (error) {
      return {
        name,
        passed: false,
        detail: error?.message ?? String(error),
      };
    }
  });
  const failures = assertions.filter((entry) => !entry.passed);
  if (failures.length > 0) {
    throw new Error(
      `RF-W043 assertion failure: ${JSON.stringify(failures)}`,
    );
  }
  return { assertions, context };
}

function buildContract({
  sourceInputs,
  assertions,
  context,
}) {
  const byPath = new Map(sourceInputs.map((entry) => [entry.path, entry]));
  return {
    schema: RF_W043_CONTRACT_SCHEMA,
    workItem: RF_W043_WORK_ITEM,
    issue: RF_W043_ISSUE,
    issueNumber: RF_W043_ISSUE_NUMBER,
    round: RF_W043_ROUND,
    generatedAt: RF_W043_GENERATED_AT,
    scope: [...RF_W043_SCOPE],
    status: 'server-authority-state-machine-and-browser-wiring-verified',
    originalParityClaim: false,
    browserRuntimeClaimedHere: false,
    browserWiringApplied: true,
    evidenceIds: ['E123', 'E126', 'E127', 'E129'],
    classicContract: {
      locationFile: 'location.txt',
      zoneFile: 'zones.txt',
      nearestDistance: 'hypot(record.x*100-worldX, record.y*100-worldY)',
      tieBreaker: 'strictly smaller replaces; equal keeps earlier',
      radiusRule: 'nearestDistance < radius*100',
      zoneCoordinateRule: 'floor((worldCoordinate+10000000)*0.0001)',
      zoneRectangleRule: 'half-open [xMin,xMaxExclusive) x [yMin,yMaxExclusive)',
      bit0ZoneIds: [...RF_W043_BIT0_ZONE_IDS],
      directNameWhitelist: [...RF_W043_DIRECT_NAME_WHITELIST],
      announcement: {
        messageId: RF_W043_MESSAGE_ID,
        template: RF_W043_ANNOUNCEMENT_TEMPLATE,
        receiver: '0x1a',
      },
      modernCoordinateMapping: {
        clientWorldX: '(localX+serverBounds.minX)*20',
        clientWorldY: '(localY+serverBounds.minY)*20',
      },
    },
    sources: {
      location: byPath.get('gayax-web/imports/gayax-client/lang/936/location.txt'),
      zones: byPath.get('gayax-web/imports/gayax-client/lang/936/zones.txt'),
      sourceInputs: sourceInputs.map((entry) => ({ ...entry })),
    },
    authoritySummary: {
      schema: 'gayax-rf-w043-zone-announcement-authority-v1',
      acp: 936,
      locationRecordCount: context.locationCount,
      locationUniqueIdCount: context.locationUniqueIds,
      radiusValues: context.locationRadiusValues,
      zoneRecordCount: context.zoneCount,
      zoneUniqueIdCount: context.zoneUniqueIds,
      bit0ZoneIds: context.bit0ZoneIds,
      directNameWhitelist: context.directNameWhitelist,
    },
    zone321: context.zone321,
    starterSpawns: context.starterSpawns,
    stateMachineFixtures: {
      tie: context.tie,
      locale: context.locale,
      strictRadius: context.strictRadius,
      sequence: context.sequence,
      samePointer: context.samePointer,
      zoneFallback: context.zoneFallback,
      zoneIdZero: context.zoneIdZero,
      bit0Routing: context.bit0Routing,
      unlistedBit0: context.unlistedBit0,
    },
    sessionAuthority: context.sessionAuthority,
    browserBoundary: context.browserBoundary,
    exactSet: context.exactSet,
    assertions,
  };
}

function buildResidualRegister() {
  return {
    schema: RF_W043_RESIDUAL_REGISTER_SCHEMA,
    workItem: RF_W043_WORK_ITEM,
    issue: RF_W043_ISSUE,
    issueNumber: RF_W043_ISSUE_NUMBER,
    round: RF_W043_ROUND,
    generatedAt: RF_W043_GENERATED_AT,
    originalParityClaim: false,
    browserWiringApplied: true,
    residuals: RF_W043_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      closedByEvidence: entry.status === 'closed'
        ? [
            'gayax-web/public/game-app.js',
            'gayax-web/output/rf-w043-zone-announcement-browser/report.json',
          ]
        : [],
      remainsOpen: entry.status === 'open',
    })),
  };
}

export function renderRfW043Report(contract, residualRegister) {
  const lines = [
    '# RF-W043 地区播报与 location 触发权威',
    '',
    `- Work item：\`${contract.workItem}\`；Issue：\`${contract.issue}\`；Round：\`${contract.round}\`；生成时间：\`${contract.generatedAt}\`。`,
    '- 本轮落地服务端 authority、公开纯状态机、会话载荷、`game-app.js` 最小接线与确定性验证；W042 历史见证保持冻结。',
    '- 原版证据边界：E123/E126 为静态二进制合同；浏览器接线由 W043 浏览器验收独立见证，实时客户端像素或音频仍未观测。',
    '',
    '## 原版定位',
    '',
    '- E123 `0x0047bca1..0x0047bdcf` 先读取 `zones.txt` bit0：bit0=0 进入 `0x00587b70` 地区解析器，名称变化时做标题动画并发送消息 `0x1a`；bit0=1 只对七 ID 白名单做直接名称刷新。',
    '- E126 `0x00587b70`：`hypot(record.x*100-worldX, record.y*100-worldY)` 取最近点，等距严格保留前项；半径判定严格 `< radius*100`；离开半径先清 flag，再执行 zone 回退且不恢复 flag。',
    '- E126 zone 回退：世界坐标按 `floor((coord+10000000)*0.0001)` 转网格；当前区与候选均须 `runtimeFlags & 2`；按 `zones.txt` 文件序扫描半开矩形；`zoneId=0` 复用当前区名。',
    `- E123 消息：messageId \`${contract.classicContract.announcement.messageId}\`，模板 \`${contract.classicContract.announcement.template}\`。Zone 321 为 \`type=${contract.zone321.type}\`、\`runtimeFlags=${contract.zone321.runtimeFlags}\`，命中直接名称刷新且抑制 \`0x1a\`。`,
    '',
    '## 实现范围',
    '',
    '- `src/zone-announcement-authority.js`：只读解析 GBK `location.txt`（47 条）与 `zones.txt`（49 条），校验冻结 bytes/SHA-256，构造当前 Zone 服务端边界与纯 JSON authority。',
    '- `public/rf-w043-zone-announcement-contract.js`：实现现代本地坐标到原版 client world 的 `(local+min)*20` 映射、严格最近点/半径、五步 flag 序列、同指针边界、zone 回退、bit0 与七 ID 白名单分流。',
    '- `src/realtime.js`：在 `sessionPayload()` 下发 `zoneAnnouncementAuthority`；不修改 W042 的 `zone-map-ux.js` 与历史见证。',
    '- `public/game-app.js`：消费 session/travel `zoneAnnouncementAuthority`，调用 W043 状态机并按 branch/changed/suppressed/name 输出可回读遥测，离场时对称清理；Zone 321 保留 HUD、主地图、generation 与到达 toast。',
    '- 现代坐标映射：`clientWorldX=(localX+serverBounds.minX)*20`，`clientWorldY=(localY+serverBounds.minY)*20`。',
    '',
    '## 验收矩阵',
    '',
    '| Zone | 出生本地坐标 | 原版记录 | 最近点命中 | 距离 | 半径 | 播报 |',
    '| --- | --- | ---: | --- | ---: | ---: | --- |',
    ...contract.starterSpawns.map((entry) => (
      `| ${entry.zoneId} | (${entry.local.x}, ${entry.local.y}) | ${entry.recordId} | ${entry.name} | ${entry.nearestDistance} | ${entry.nearestRadius} | ${entry.announcement} |`
    )),
    '',
    '- 严格边界：距离 `19999` 命中半径 `200*100=20000`；距离 `20000` 不命中并进入回退。',
    '- 五步序列：`半径入内改名 → 同点缓存 → 离开回退改名 → 同点回退缓存 → 重新入半径改名`，flag 仅在进入新名称半径时置真。',
    '- Zone 321：`branch=zone-direct-name`、`changed=true`、`shouldAnnounce=false`、`text=null`；重复刷新 `changed=false`。',
    '- 会话载荷：`/199` session 下发 47/49 records、当前 Zone bounds 与可 JSON round-trip 的 authority。',
    '',
    '## 验证结论',
    '',
    `- 断言：\`${contract.assertions.length}/${contract.assertions.length}\`；全部由 verifier 独立解析原表与纯状态机复算。`,
    `- 固定输入：\`location.txt\` ${contract.sources.location.bytes} B / \`${contract.sources.location.sha256}\`；\`zones.txt\` ${contract.sources.zones.bytes} B / \`${contract.sources.zones.sha256}\`。`,
    `- bit0 集合：\`${contract.authoritySummary.bit0ZoneIds.join(',')}\`；直接刷新白名单：\`${contract.authoritySummary.directNameWhitelist.join(',')}\`。`,
    `- 浏览器接线边界：\`game-app.js\` SHA-256 \`${contract.browserBoundary.gameApp.sha256}\`，已消费 W043 authority 并输出四项遥测；W042 历史见证仍保持冻结，动态证据见 \`${contract.browserBoundary.browserEvidence}\`。`,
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
    '- 解除接线：移除 `realtime.js` 中的 `getZoneAnnouncementAuthority` import 与 `sessionPayload()` 的 `zoneAnnouncementAuthority` 字段，并撤回 `game-app.js` 的 W043 状态机消费、遥测写入与清理。',
    '- 完全回滚：删除本轮两个新增源码、verifier/QA、测试、输出目录与本报告；不改动 W042、W041、共享索引、版本文件、数据库或 Git。',
    '',
    '## 复验',
    '',
    '```powershell',
    'node --check gayax-web/public/rf-w043-zone-announcement-contract.js',
    'node --check gayax-web/src/zone-announcement-authority.js',
    'node --check gayax-web/scripts/verify-rf-w043-zone-announcement.mjs',
    'node --check gayax-web/scripts/qa-rf-w043-zone-announcement.mjs',
    'node --test --test-reporter=spec gayax-web/test/rf-w043-zone-announcement.test.js',
    'node --test --test-reporter=spec gayax-web/test/rf-w043-zone-announcement-browser.test.js',
    'node gayax-web/scripts/qa-rf-w043-zone-announcement.mjs --write',
    'node gayax-web/scripts/verify-rf-w043-zone-announcement.mjs --verify',
    'node gayax-web/scripts/qa-rf-w043-zone-announcement.mjs --verify',
    'node gayax-web/scripts/qa-rf-w043-zone-announcement-browser.mjs --write',
    'node gayax-web/scripts/qa-rf-w043-zone-announcement-browser.mjs --verify',
    '```',
    '',
  ];
  return lines.join('\n');
}

export function createRfW043Bundle({
  repoRoot: rootDirectory = repoRoot,
  sourceFixtureRoot = undefined,
  sourceOverrides = new Map(),
} = {}) {
  const fixture = loadRfW043HistoricalFixture({
    repoRoot: rootDirectory,
    sourceFixtureRoot,
  });
  const sourceBuffers = inspectRfW043SourceInputs(
    sourceOverrides,
    fixture,
  );
  const sourceInputs = [...sourceBuffers.entries()]
    .map(([relativePath, buffer]) => (
      sourceIdentity(relativePath, buffer)
    ))
    .sort((left, right) => (
      left.path < right.path ? -1 : left.path > right.path ? 1 : 0
    ));
  const locationBuffer = sourceBuffers.get(
    'gayax-web/imports/gayax-client/lang/936/location.txt',
  );
  const zonesBuffer = sourceBuffers.get(
    'gayax-web/imports/gayax-client/lang/936/zones.txt',
  );
  const locationRecords = parseLocationArchive(locationBuffer);
  const zones = parseZoneArchive(zonesBuffer);
  const gameAppBuffer = sourceBuffers.get(
    'gayax-web/public/game-app.js',
  );
  const w042ContractBuffer =
    DEFAULT_W042B_HISTORICAL_FIXTURE.sourceBuffersByLogicalPath.get(
      'gayax-web/public/rf-w042-zone-map-hud-contract.js',
    );
  const w042TestBuffer =
    DEFAULT_W042B_HISTORICAL_FIXTURE.sourceBuffersByLogicalPath.get(
      'gayax-web/test/rf-w042-zone-map-hud.test.js',
    );
  const { assertions, context } = evaluateAssertions({
    locationBuffer,
    zonesBuffer,
    locationRecords,
    zones,
    gameAppBuffer,
    w042ContractBuffer,
    w042TestBuffer,
  });
  const contract = buildContract({
    sourceInputs,
    assertions,
    context,
  });
  assertRfW043ContractInvariants(contract);
  const residualRegister = buildResidualRegister();
  assertRfW043ResidualRegisterInvariants(residualRegister);
  const report = renderRfW043Report(contract, residualRegister);
  const files = new Map();
  files.set(CONTRACT_FILE, Buffer.from(prettyJson(contract), 'utf8'));
  files.set(REPORT_FILE, Buffer.from(report, 'utf8'));
  files.set(
    RESIDUAL_FILE,
    Buffer.from(prettyJson(residualRegister), 'utf8'),
  );
  const artifactFiles = [...files.entries()]
    .map(([name, buffer]) => artifactIdentity(name, buffer))
    .sort((left, right) => (
      left.path < right.path ? -1 : left.path > right.path ? 1 : 0
    ));
  const passed = assertions.filter((entry) => entry.passed).length;
  const manifest = {
    schema: RF_W043_MANIFEST_SCHEMA,
    workItem: RF_W043_WORK_ITEM,
    issue: RF_W043_ISSUE,
    issueNumber: RF_W043_ISSUE_NUMBER,
    round: RF_W043_ROUND,
    generatedAt: RF_W043_GENERATED_AT,
    exactFileSet: expectedArtifactSet(),
    contentFiles: expectedContentSet(),
    selfExcluded: true,
    assertions: assertions.map((entry) => ({ ...entry })),
    sourceInputs,
    files: artifactFiles,
    summary: {
      assertionsPassed: passed,
      assertionsTotal: RF_W043_ASSERTION_NAMES.length,
      sourceInputCount: sourceInputs.length,
      locationBytes: locationBuffer.length,
      locationSha256: RF_W043_LOCATION_SOURCE.sha256,
      zonesBytes: zonesBuffer.length,
      zonesSha256: RF_W043_ZONE_SOURCE.sha256,
      locationRecordCount: 47,
      zoneRecordCount: 49,
      bit0ZoneCount: RF_W043_BIT0_ZONE_IDS.length,
      directNameWhitelistCount: RF_W043_DIRECT_NAME_WHITELIST.length,
      starterSpawnCount: contract.starterSpawns.length,
      residualCount: residualRegister.residuals.length,
      browserWiringApplied: true,
    },
  };
  const manifestBuffer = Buffer.from(prettyJson(manifest), 'utf8');
  files.set(MANIFEST_FILE, manifestBuffer);
  const orderedFiles = new Map(
    expectedArtifactSet().map((name) => [name, files.get(name)]),
  );
  return {
    contract,
    residualRegister,
    manifest,
    files: orderedFiles,
    sourceBuffers,
    sourceInputs,
    fixture,
    historicalModules: DEFAULT_HISTORICAL_MODULES,
  };
}

export function verifyRfW043BundleIntegrity(bundle) {
  const mismatches = [];
  try {
    assertRfW043ContractInvariants(bundle.contract);
  } catch (error) {
    mismatches.push(mismatch('contract-invariant-failed', {
      message: error?.message ?? String(error),
    }));
  }
  try {
    assertRfW043ResidualRegisterInvariants(bundle.residualRegister);
  } catch (error) {
    mismatches.push(mismatch('residual-invariant-failed', {
      message: error?.message ?? String(error),
    }));
  }
  const actualNames = [...bundle.files.keys()].sort();
  assertSame(
    mismatches,
    'bundle-exact-file-set-mismatch',
    actualNames,
    expectedArtifactSet(),
  );
  const manifest = bundle.manifest;
  if (manifest?.schema !== RF_W043_MANIFEST_SCHEMA) {
    mismatches.push(mismatch('manifest-schema-mismatch', {
      actual: manifest?.schema ?? null,
      expected: RF_W043_MANIFEST_SCHEMA,
    }));
  }
  assertSame(
    mismatches,
    'manifest-exact-set-mismatch',
    manifest?.exactFileSet,
    expectedArtifactSet(),
  );
  assertSame(
    mismatches,
    'manifest-content-set-mismatch',
    manifest?.contentFiles,
    expectedContentSet(),
  );
  assertSame(
    mismatches,
    'manifest-self-exclusion-mismatch',
    manifest?.files?.some((entry) => entry.path === MANIFEST_FILE),
    false,
  );
  for (const record of manifest?.files ?? []) {
    const content = bundle.files.get(record.path);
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
  const manifestBuffer = bundle.files.get(MANIFEST_FILE);
  if (!manifestBuffer) {
    mismatches.push(mismatch('artifact-file-missing', {
      name: MANIFEST_FILE,
    }));
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
  };
}

export function inspectRfW043OutputDirectory(
  directory = RF_W043_OUTPUT_DIRECTORY,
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
  const entries = fs.readdirSync(directory).sort();
  const mismatches = [];
  assertSame(
    mismatches,
    'exact-file-set-mismatch',
    entries,
    expectedArtifactSet(),
  );
  const buffers = new Map();
  for (const name of entries) {
    const entryPath = path.join(directory, name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push(mismatch('non-regular-entry', {
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      }));
      continue;
    }
    buffers.set(name, fs.readFileSync(entryPath));
  }
  return {
    exists: true,
    entries,
    buffers,
    mismatches,
  };
}

export function verifyRfW043OutputDirectory(
  directory = RF_W043_OUTPUT_DIRECTORY,
  { bundle = createRfW043Bundle() } = {},
) {
  const inspected = inspectRfW043OutputDirectory(directory);
  const integrity = verifyRfW043BundleIntegrity(bundle);
  const mismatches = [
    ...inspected.mismatches,
    ...integrity.mismatches,
  ];
  if (inspected.exists) {
    for (const name of RF_W043_VERIFIER_ARTIFACT_NAMES) {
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
        RF_W043_MANIFEST_SCHEMA,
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
        diskManifest.files?.some((entry) => entry.path === MANIFEST_FILE),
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

export function writeRfW043Artifacts(
  directory = RF_W043_OUTPUT_DIRECTORY,
  { bundle = createRfW043Bundle() } = {},
) {
  const before = inspectRfW043OutputDirectory(directory, {
    allowMissing: true,
  });
  const blocking = before.mismatches.filter(
    (entry) => entry.code !== 'exact-file-set-mismatch',
  );
  if (blocking.length > 0) throw new Error(JSON.stringify(blocking));
  const unexpected = before.entries.filter(
    (entry) => !RF_W043_VERIFIER_ARTIFACT_NAMES.includes(entry),
  );
  if (unexpected.length > 0) {
    throw new Error(`输出目录包含未知条目：${unexpected.join(', ')}`);
  }
  if (!before.exists) fs.mkdirSync(directory, { recursive: true });
  for (const name of RF_W043_VERIFIER_ARTIFACT_NAMES) {
    const buffer = bundle.files.get(name);
    if (!buffer) throw new Error(`bundle missing ${name}`);
    fs.writeFileSync(path.join(directory, name), buffer);
  }
  const readback = verifyRfW043OutputDirectory(directory, { bundle });
  if (readback.status !== 'verified') {
    throw new Error(JSON.stringify(readback.mismatches));
  }
  return readback;
}

export function parseRfW043VerifierArgs(argv) {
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
    '用法：node scripts/verify-rf-w043-zone-announcement.mjs [--verify|--source-drift|--help]',
    '',
    '  --verify        只读回读 RF-W043 历史 fixture 与 4 文件 exact-set',
    '  --source-drift  只读比较历史 fixture 与当前工作树 12 个源；漂移不改变历史退出码',
    '  --help          显示帮助',
    '',
    '无参数等价于 --verify；fixture 缺失、额外、目录/普通文件、链接或篡改均 fail-closed。',
    '',
  ].join('\n');
}

function sourceDriftText(result) {
  const byteDrift = result.byteDrift;
  const anchorDrift = result.anchorDrift;
  return [
    '[verify-rf-w043-zone-announcement] source-drift',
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

export function runRfW043VerifierCli(
  argv = process.argv.slice(2),
  directory = RF_W043_OUTPUT_DIRECTORY,
  {
    bundle: injectedBundle = null,
    repoRoot: rootDirectory = repoRoot,
    sourceFixtureRoot = undefined,
    currentSourceRoot = rootDirectory,
  } = {},
) {
  let options;
  try {
    options = parseRfW043VerifierArgs(argv);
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
      const drift = inspectRfW043SourceDrift({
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
    const fixtureOptions = {
      repoRoot: rootDirectory,
      ...(sourceFixtureRoot === undefined
        ? {}
        : { sourceFixtureRoot }),
    };
    const bundle = injectedBundle
      ?? createRfW043Bundle(fixtureOptions);
    const second = injectedBundle
      ? createRfW043Bundle({
          sourceOverrides: new Map(bundle.sourceBuffers),
          ...fixtureOptions,
        })
      : createRfW043Bundle(fixtureOptions);
    const mismatches = [];
    for (const name of RF_W043_VERIFIER_ARTIFACT_NAMES) {
      if (!bundle.files.get(name)?.equals(second.files.get(name))) {
        mismatches.push(mismatch('deterministic-double-build-mismatch', {
          name,
        }));
      }
    }
    const readback = verifyRfW043OutputDirectory(directory, { bundle });
    mismatches.push(...readback.mismatches);
    if (mismatches.length > 0) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[verify-rf-w043-zone-announcement] verify-failed',
          `mismatches=${mismatches.length}`,
          `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
          JSON.stringify(mismatches),
          '',
        ].join('\n'),
      };
    }
    const manifestBuffer = readback.inspected.buffers.get(MANIFEST_FILE);
    const summary = bundle.manifest.summary;
    return {
      exitCode: 0,
      stdout: [
        '[verify-rf-w043-zone-announcement] readback-match',
        `exactFiles=${RF_W043_VERIFIER_ARTIFACT_NAMES.length}`,
        'mismatches=0',
        `assertions=${summary.assertionsPassed}/${summary.assertionsTotal}`,
        `locations=${summary.locationRecordCount},zones=${summary.zoneRecordCount},bit0=${summary.bit0ZoneCount},whitelist=${summary.directNameWhitelistCount}`,
        `residuals=${summary.residualCount}`,
        `location.sha256=${summary.locationSha256}`,
        `zones.sha256=${summary.zonesSha256}`,
        `fixture.identifier=${bundle.fixture.fixtureIdentifier}`,
        `fixture.files=${bundle.fixture.exactFileSet.length}`,
        `historicalSources=${bundle.fixture.sourceRows.length}/12,sourceDrift=isolated`,
        `browserWitness=${bundle.fixture.browserWitness.status}`,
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
        '[verify-rf-w043-zone-announcement] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW043VerifierCli();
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
