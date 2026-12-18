import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import { validateTravel } from '../src/travel-network.js';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e139-zone-status-activation-contract.mjs',
);
const expectedOutputNames = [
  'acceptance-contract.json',
  'activation-boundary-matrix.json',
  'binary-lifecycle-matrix.json',
  'client-zoneinfo-chain.json',
  'evidence.json',
  'manifest.json',
];

let temporaryRoot;
let baselineDirectory;
let firstResult;
let firstHashes;
let artifacts;

function runVerifier(args, outputDirectory) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E139_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 16 * 1024 * 1024,
  });
}

function readJson(name, directory = baselineDirectory) {
  return JSON.parse(
    fs.readFileSync(path.join(directory, name), 'utf8'),
  );
}

function hashDirectory(directory) {
  return Object.fromEntries(expectedOutputNames.map((name) => [
    name,
    sha256(fs.readFileSync(path.join(directory, name))),
  ]));
}

function copyBaseline(name) {
  const target = path.join(temporaryRoot, name);
  fs.cpSync(baselineDirectory, target, { recursive: true });
  return target;
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e139-'));
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  firstResult = runVerifier(['--write'], baselineDirectory);
  assert.equal(
    firstResult.status,
    0,
    `baseline write failed\nstdout=${firstResult.stdout}\nstderr=${firstResult.stderr}`,
  );
  firstHashes = hashDirectory(baselineDirectory);
  artifacts = {
    acceptance: readJson('acceptance-contract.json'),
    activation: readJson('activation-boundary-matrix.json'),
    binary: readJson('binary-lifecycle-matrix.json'),
    client: readJson('client-zoneinfo-chain.json'),
    evidence: readJson('evidence.json'),
    manifest: readJson('manifest.json'),
  };
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E139 binary lifecycle fixtures cover reset, nibble, transitions, tick, closing and ZoneInfo remap', () => {
  const { binary } = artifacts;
  assert.equal(binary.evidenceId, 'E139');
  assert.equal(binary.round, 96);
  assert.equal(binary.issue, 102);
  assert.equal(binary.staticOnly, true);
  assert.equal(binary.runtimeClaim, false);

  const semantics = binary.lifecycleSemantics;
  assert.deepEqual(
    semantics.resetZonestatus.fixture.assignments.map((entry) => [
      entry.currentZoneId,
      entry.assignedValue,
      entry.zeroCount,
      entry.nonzeroZoneIds,
    ]),
    [
      [0, 1, 599, [0]],
      [599, 1, 599, [599]],
    ],
  );
  assert.deepEqual(
    {
      statusSlotCount: semantics.nibbleStatusCodec.fixture.statusSlotCount,
      packedByteCount: semantics.nibbleStatusCodec.fixture.packedByteCount,
      packedFirstBytesHex:
        semantics.nibbleStatusCodec.fixture.packedFirstBytesHex,
      packedLastByteHex:
        semantics.nibbleStatusCodec.fixture.packedLastByteHex,
      roundTripExact: semantics.nibbleStatusCodec.fixture.roundTripExact,
    },
    {
      statusSlotCount: 600,
      packedByteCount: 300,
      packedFirstBytesHex: ['21', 'f3', '90'],
      packedLastByteHex: 'fa',
      roundTripExact: true,
    },
  );

  assert.deepEqual(
    semantics.gamedDoUpZoneStatus.fixtures.map((entry) => [
      entry.id,
      entry.accepted,
      entry.changed ?? null,
      entry.storedByte ?? null,
      entry.deleteCharsInZone ?? null,
      entry.deliverServerAttribute ?? null,
    ]),
    [
      ['zero-to-zero', true, false, 0, false, false],
      ['zero-to-one', true, true, 1, true, true],
      ['zero-to-257', true, true, 1, true, false],
      ['one-to-257', true, true, 1, false, false],
      ['one-to-zero', true, true, 0, true, false],
      ['reject-zone-negative-one', false, null, null, null, null],
      ['reject-zone-600', false, null, null, null, null],
      ['reject-zone-65535', false, null, null, null, null],
    ],
  );
  assert.deepEqual(
    {
      packedByteLength: semantics.gamedTickUpdate.fixture.packedByteLength,
      packedFirstByteHex:
        semantics.gamedTickUpdate.fixture.packedFirstByteHex,
      packedLastByteHex:
        semantics.gamedTickUpdate.fixture.packedLastByteHex,
      emittedEntries: semantics.gamedTickUpdate.fixture.emittedEntries,
      dirtyAfter: semantics.gamedTickUpdate.fixture.dirtyAfter,
    },
    {
      packedByteLength: 300,
      packedFirstByteHex: '21',
      packedLastByteHex: 'f0',
      emittedEntries: [
        { zoneId: 0, storedStatus: 1 },
        { zoneId: 1, storedStatus: 2 },
        { zoneId: 599, storedStatus: 15 },
      ],
      dirtyAfter: false,
    },
  );
  assert.deepEqual(
    semantics.closingZone.branchFixtures
      .filter((entry) => entry.branchMatched)
      .map((entry) => [
        entry.savedZoneBefore,
        entry.savedZoneStoredStatus,
        entry.currentZone,
        entry.savedZoneAfter,
      ]),
    [
      [520, 3, 503, 503],
      [520, 3, 599, 599],
    ],
  );
  assert.deepEqual(
    semantics.closingZone.reportGuardFixtures.map((entry) => [
      entry.id,
      entry.reportSent,
      entry.reportStatus,
      entry.sent3After,
    ]),
    [
      ['first-closing', true, 3, true],
      ['repeat-closing', false, null, true],
    ],
  );
  assert.deepEqual(
    semantics.endpointRemap.fixtures.map((entry) => [
      entry.id,
      entry.lookupZone,
      entry.remapApplied,
    ]),
    [
      ['zone520-status3', 599, true],
      ['zone520-status1', 520, false],
      ['zone503-status3', 503, false],
    ],
  );
  assert.deepEqual(
    semantics.zoningDestinationGate.fixtures.map((entry) => [
      entry.id,
      entry.active17Membership,
      entry.allowed,
    ]),
    [
      ['legacy100-status1', false, true],
      ['active410-status1', true, true],
      ['shadow420-status0', false, false],
      ['zone599-status1', true, true],
    ],
  );
  assert.equal(semantics.checkZoneStatus.fixture.alwaysReturnsOne, true);
  assert.deepEqual(binary.packets.upZoneStatusReport, {
    producer: 'report_zonestatus',
    sender: 'GDoUpZoneStatus',
    magicValue: '0xb38c',
    declaredLength: 8,
    opcodeHex: '0xa001',
    zonePayloadOffset: 8,
    zoneWidthByte: 2,
    statusPayloadOffset: 10,
    statusWidthByte: 2,
    fixture: binary.packets.upZoneStatusReport.fixture,
  });
  assert.deepEqual(
    binary.reportSources.map((entry) => [
      entry.caller,
      entry.site,
      entry.status,
    ]),
    [
      ['shutdown_zone', '0x0805f1a8', 0],
      ['game_loop', '0x0805f3c1', 1],
      ['game_loop', '0x0805f567', 1],
      ['old_game_loop', '0x0805fabd', 1],
      ['interpret_and_execute_eventeffect', '0x08063cc4', 1],
      ['check_and_process_closing_zone', '0x08064361', 3],
    ],
  );
  assert.equal(binary.callChainBoundaries.oldGameLoopIncomingCalls.length, 0);
  assert.equal(binary.callChainBoundaries.gamedResetZstatusIncomingCalls.length, 0);
  assert.equal(binary.callChainBoundaries.getZoningDestZoneidCalls.length, 1);
  assert.equal(binary.callChainBoundaries.checkZoneStatusCalls.length, 1);
});

test('E139 active17 Web policy rejects inactive classes and preserves 420/410 boundaries', () => {
  const { activation } = artifacts;
  assert.deepEqual(activation.active17Policy.activeZoneIds, [
    120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399,
    410, 499, 520, 599,
  ]);
  assert.equal(activation.active17Policy.activeZoneIds.length, 17);
  assert.equal(activation.clientActivationRows.length, 49);
  assert.deepEqual(
    activation.rawOnlyActivationRows.map((entry) => entry.zoneId),
    [3, 4, 5, 6, 7, 8, 99, 205],
  );

  const expectations = [
    ['1', 'CLIENT_NAME_ONLY_NOT_PLAYABLE'],
    ['107', 'CLIENT_NAME_ONLY_NOT_PLAYABLE'],
    ['100', 'LEGACY_REGION_UNAVAILABLE'],
    ['503', 'LEGACY_REGION_UNAVAILABLE'],
    ['420', 'SERVER_ONLY_OVERLAY_NOT_PLAYABLE'],
    ['205', 'DESTINATION_ZONE_NOT_PLAYABLE'],
  ];
  for (const [zoneId, expectedCode] of expectations) {
    const liveResult = validateTravel('199', zoneId);
    assert.equal(liveResult.ok, false);
    assert.equal(liveResult.code, expectedCode);
    assert.equal(
      activation.webPolicy.travel.rejectionFixtures.find(
        (entry) => entry.destinationZoneId === zoneId,
      ).code,
      expectedCode,
    );
  }
  assert.deepEqual(
    activation.webPolicy.travel.excludedRawRejectionCodeCounts,
    {
      LEGACY_REGION_UNAVAILABLE: 29,
      SERVER_ONLY_OVERLAY_NOT_PLAYABLE: 1,
      DESTINATION_ZONE_NOT_PLAYABLE: 8,
    },
  );
  assert.equal(
    activation.webPolicy.zone420Overlay.silentMergeAllowed,
    false,
  );
  assert.equal(
    activation.webPolicy.zone420Overlay.shadowRecord
      .clientSelectorCenter.resolvedZoneId,
    '410',
  );
  assert.equal(activation.webPolicy.travel.combinedEdges.length, 1);
  assert.equal(activation.webPolicy.travel.combinedEdges[0].pairKey, '410-499');
  assert.equal(
    activation.webPolicy.travel.legacyAuthority.availableForOnlineTravel,
    false,
  );
  assert.equal(
    activation.webPolicy.travel.legacyAuthority.consumedByOnlineGraph,
    false,
  );
  assert.equal(
    activation.active17Policy.policyFixture
      .active17IsBinaryWhitelistClaim,
    false,
  );
});

test('E139 historical archive evidence remains strictly historical and separate from current Web policy', () => {
  const { binary, activation, evidence } = artifacts;
  const logs = binary.historicalRuntimeLogs;
  assert.equal(logs.historicalOnly, true);
  assert.equal(logs.runtimeClaim, false);
  assert.equal(logs.boundary.historicalOnly, true);
  assert.equal(logs.boundary.runtimeClaim, false);
  assert.equal(logs.boundary.currentRuntimeStateProven, false);
  assert.equal(evidence.historicalRuntimeLogs.historicalOnly, true);
  assert.equal(evidence.historicalRuntimeLogs.runtimeClaim, false);
  assert.equal(
    activation.historicalLiveSeparation.historicalArchive.historicalOnly,
    true,
  );
  assert.equal(
    activation.historicalLiveSeparation.historicalArchive.runtimeClaim,
    false,
  );
  assert.equal(
    activation.historicalLiveSeparation.crossChecks
      .archiveIncludedInActive17Decision,
    false,
  );

  assert.equal(logs.fileCount, 114);
  assert.equal(logs.files.length, 114);
  assert.equal(logs.totalBytes, 103_435_037);
  assert.equal(logs.totalRecordLines, 1_771_710);
  assert.equal(logs.totalNonEmptyLfLines, 1_771_677);
  assert.equal(logs.zeroByteFileCount, 33);
  assert.equal(logs.nonEmptyFileCount, 81);
  assert.equal(logs.zonedPrefixFileCount, 108);
  assert.equal(logs.otherSyslogFileCount, 6);
  assert.deepEqual(logs.observedDates, [
    '20180716',
    '20180717',
    '20180720',
    '20180721',
    '20180722',
  ]);
  assert.equal(
    logs.files.every((entry, index) => (
      index === 0 || logs.files[index - 1].name < entry.name
    )),
    true,
  );
  assert.deepEqual(logs.aggregates.startup.byZone, {
    0: 8,
    120: 8,
    121: 8,
    122: 7,
    131: 7,
    199: 7,
    220: 7,
    221: 7,
    222: 7,
    299: 7,
    320: 7,
    321: 7,
    322: 7,
    399: 7,
    410: 7,
    499: 7,
    520: 7,
    599: 7,
  });
  assert.equal(logs.aggregates.startup.total, 129);
  assert.equal(logs.aggregates.statusReports.total, 146);
  assert.equal(logs.aggregates.statusReports.status0Total, 18);
  assert.equal(logs.aggregates.statusReports.status1Total, 128);
  assert.equal(logs.aggregates.statusReports.status3Total, 0);
  assert.equal(logs.aggregates.statusChanged.total, 2_304);
  assert.equal(logs.aggregates.gamedStatusReports.total, 144);
  assert.deepEqual(
    logs.files
      .filter((entry) => entry.family === 'zoned' && entry.zoneId !== null)
      .reduce((zones, entry) => {
        zones.add(entry.zoneId);
        return zones;
      }, new Set()),
    new Set([
      0, 120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322,
      399, 410, 499, 520, 599,
    ]),
  );
  assert.deepEqual(
    logs.anomalies.map((entry) => entry.id),
    [
      'E139-H01-zone121-startup-gap',
      'E139-H02-zone0-absent-from-current-zone-data',
    ],
  );
  assert.equal(logs.anomalies[0].gap, 1);
  assert.equal(logs.anomalies[1].currentZoneDataRowPresent, false);
  assert.equal(
    logs.representativeFile.sha256,
    '13cbf953b8de06ea41db095d97c79228f5b997fc0ccf93fddc6ed44b4681d4a9',
  );
  assert.equal(logs.representativeFile.bytes, 1_018_683);
  assert.equal(logs.representativeFile.lines, 12_057);
});

test('E139 client ZoneInfo request, dispatch, response and availability-storage chain stay pinned', () => {
  const { client } = artifacts;
  assert.equal(client.staticOnly, true);
  assert.equal(client.runtimeClaim, false);
  assert.deepEqual(client.chain.requestBuilder.packet, {
    totalBytes: 10,
    declaredLength: 6,
    magicBytesHex: '8cb3',
    magicValue: '0xb38c',
    opcodeHex: '0x8027',
    zoneOffset: 8,
    zoneWidthByte: 2,
    offsetsWrittenByBuilder: [0, 1, 2, 3, 4, 5, 8, 9],
    offsetsNotWrittenByBuilder: [6, 7],
  });
  assert.deepEqual(client.chain.dispatch, {
    registryPointer: '0x0066ed1c',
    dispatcher: '0x0043fe00',
    opcodeCompareHex: '0x003a',
    switchTable: '0x00440404',
    switchIndex: 5,
    switchEntryAddress: '0x00440418',
    switchTarget: '0x004401fa',
    callSite: '0x00440204',
    handler: '0x00442080',
  });
  assert.deepEqual(
    client.chain.responseHandler.payloadCopy,
    {
      sourceLength: 16,
      destinationOffset: '0x0530',
      destinationRange: ['0x0530', '0x053f'],
    },
  );
  assert.deepEqual(
    client.chain.responseHandler.fields.availability,
    {
      payloadOffset: 14,
      widthByte: 1,
      receiverOffset: '0x053e',
      storageProof:
        '16-byte bulk copy stores payload[14] at receiver+0x53e',
      consumptionProof: false,
    },
  );
  assert.equal(
    client.chain.responseHandler.fixture.storedIpv4Bytes.join('.'),
    '192.168.1.9',
  );
  assert.equal(client.chain.responseHandler.fixture.portRawU16, 0x1f90);
  assert.equal(client.chain.responseHandler.fixture.storedAvailability, 1);
  assert.equal(client.chain.responseHandler.fixture.storedReadyState, 1);
  assert.deepEqual(
    client.chain.responseHandler.residualIds,
    ['E139-R04'],
  );
});

test('E139 manifest self-exclusion, assertion ledger and six-file exact set are coherent', () => {
  const { acceptance, evidence, manifest } = artifacts;
  assert.equal(acceptance.assertionSummary.failed, 0);
  assert.equal(
    acceptance.assertionSummary.total,
    acceptance.assertions.length,
  );
  assert.equal(
    acceptance.assertionSummary.uniqueIds,
    acceptance.assertions.length,
  );
  assert.equal(
    manifest.assertionCounts.beforeSerialization.total,
    acceptance.assertionSummary.total,
  );
  assert.equal(evidence.summary.assertionsExecutedBeforeSerialization,
    acceptance.assertionSummary.total);
  assert.deepEqual(manifest.expectedFiles, expectedOutputNames);
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    expectedOutputNames.filter((name) => name !== 'manifest.json'),
  );
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.readbackContract.checkedFileCount, 6);
  assert.equal(manifest.readbackContract.manifestIncludesSelf, false);

  const manifestHash = sha256(
    fs.readFileSync(path.join(baselineDirectory, 'manifest.json')),
  );
  for (const name of expectedOutputNames) {
    const raw = fs.readFileSync(path.join(baselineDirectory, name), 'utf8');
    assert.equal(raw.endsWith('\n'), true);
    assert.equal(/[ \t]+$/mu.test(raw), false);
    assert.doesNotThrow(() => JSON.parse(raw));
    if (name !== 'manifest.json') {
      assert.equal(raw.includes(manifestHash), false);
    }
  }
  assert.deepEqual(
    evidence.residuals.map((entry) => entry.id),
    [
      'E139-R01',
      'E139-R02',
      'E139-R03',
      'E139-R04',
      'E139-R05',
      'E139-R06',
      'E139-R07',
      'E139-R08',
    ],
  );
});

test('E139 consecutive writes are deterministic and no-arg mode is byte-exact readback-only', () => {
  const secondResult = runVerifier(['--write'], baselineDirectory);
  assert.equal(
    secondResult.status,
    0,
    `second write failed\nstdout=${secondResult.stdout}\nstderr=${secondResult.stderr}`,
  );
  assert.equal(secondResult.stderr, '');
  assert.equal(secondResult.stdout, firstResult.stdout);
  assert.deepEqual(hashDirectory(baselineDirectory), firstHashes);

  const readbackResult = runVerifier([], baselineDirectory);
  assert.equal(
    readbackResult.status,
    0,
    `readback failed\nstdout=${readbackResult.stdout}\nstderr=${readbackResult.stderr}`,
  );
  assert.equal(readbackResult.stderr, '');
  const readback = JSON.parse(readbackResult.stdout);
  assert.equal(readback.mode, 'readback');
  assert.equal(readback.readback.checked, 6);
  assert.equal(readback.readback.matched, 6);
  assert.deepEqual(readback.readback.mismatches, []);
  assert.deepEqual(readback.files, Object.fromEntries(
    expectedOutputNames.map((name) => [
      name,
      (() => {
        const raw = fs.readFileSync(path.join(baselineDirectory, name));
        const text = raw.toString('utf8');
        return {
          bytes: raw.length,
          lines: text.endsWith('\n')
            ? text.split('\n').length - 1
            : text.split('\n').length,
          sha256: sha256(raw),
        };
      })(),
    ]),
  ));
  assert.deepEqual(hashDirectory(baselineDirectory), firstHashes);
});

test('E139 exact-set readback rejects missing, extra, tampered, directory and symlink entries', () => {
  const missing = copyBaseline('missing');
  fs.unlinkSync(path.join(missing, 'evidence.json'));
  const missingResult = runVerifier([], missing);
  assert.equal(missingResult.status, 1);
  assert.match(missingResult.stderr, /"reason": "missing"/u);

  const extra = copyBaseline('extra');
  fs.writeFileSync(path.join(extra, 'unexpected.txt'), 'x', 'utf8');
  const extraResult = runVerifier([], extra);
  assert.equal(extraResult.status, 1);
  assert.match(extraResult.stderr, /pre-write output shape violation/u);

  const tampered = copyBaseline('tampered');
  const contractPath = path.join(tampered, 'acceptance-contract.json');
  const contractText = fs.readFileSync(contractPath, 'utf8');
  fs.writeFileSync(
    contractPath,
    contractText.replace('"schema"', '"Schema"'),
    'utf8',
  );
  const tamperedResult = runVerifier([], tampered);
  assert.equal(tamperedResult.status, 1);
  assert.match(tamperedResult.stderr, /"reason": "byte-mismatch"/u);

  const directoryEntry = copyBaseline('directory-entry');
  fs.unlinkSync(path.join(directoryEntry, 'client-zoneinfo-chain.json'));
  fs.mkdirSync(path.join(directoryEntry, 'client-zoneinfo-chain.json'));
  const directoryResult = runVerifier([], directoryEntry);
  assert.equal(directoryResult.status, 1);
  assert.match(directoryResult.stderr, /pre-write output shape violation/u);

  const linkedOutput = path.join(temporaryRoot, 'linked-output');
  fs.symlinkSync(
    baselineDirectory,
    linkedOutput,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    const linkedResult = runVerifier([], linkedOutput);
    assert.equal(linkedResult.status, 1);
    assert.match(
      linkedResult.stderr,
      /output-directory-is-symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedOutput);
  }
});
