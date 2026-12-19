#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readLegacyTableBuffers } from './legacy-mysql.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 76,
  evidenceId: 'E124',
  routeKey: 'RR-06-RR-07-E124',
  routes: Object.freeze(['RR-06', 'RR-07']),
  status: 'blocked',
  evidenceGrade: 'D',
  liveEvidenceAvailable: false,
  staticOnly: true,
  runtimeClaim: false,
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e124-zone-runtime-evidence.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e124-zone-runtime-evidence';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e124-zone-runtime-evidence');
const captureRelativePath = `${outputDirectoryRelative}/ssh-probe-capture.json`;
const capturePath = path.join(outputDirectory, 'ssh-probe-capture.json');
const writeMode = process.argv.includes('--write');
const unknownArgs = process.argv.slice(2).filter((argument) => argument !== '--write');

if (unknownArgs.length > 0) {
  throw new Error(`unsupported arguments: ${unknownArgs.join(' ')}`);
}

const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'known-static-facts.json',
  'live-runtime-status.json',
  'manifest.json',
  'ssh-probe-capture.json',
  'zone-runtime-checklist.json',
]);
const EXPECTED_OUTPUT_NAMES = [...OUTPUT_NAMES].sort();

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const sha1 = (value) => createHash('sha1').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;

const assertions = [];
const assertionIds = new Set();
function check(id, condition, detail = '') {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({ id, pass: Boolean(condition), detail: String(detail) });
}
function assertEqual(id, actual, expected, detail = null) {
  const pass = Object.is(actual, expected);
  check(id, pass, detail ?? `${actual} == ${expected}`);
  if (!pass) throw new Error(`${id}: ${actual} != ${expected}`);
}
function assertJsonEqual(id, actual, expected, detail = null) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  const pass = actualText === expectedText;
  check(id, pass, detail ?? `${actualText} == ${expectedText}`);
  if (!pass) throw new Error(`${id}: JSON mismatch: actual=${actualText} expected=${expectedText}`);
}

function outputDirectoryEntries() {
  if (!fs.existsSync(outputDirectory)) return [];
  const directoryStat = fs.lstatSync(outputDirectory);
  if (directoryStat.isSymbolicLink()) {
    throw new Error(`output directory must not be a symbolic link: ${outputDirectory}`);
  }
  if (!directoryStat.isDirectory()) {
    throw new Error(`output path must be a directory: ${outputDirectory}`);
  }
  return fs.readdirSync(outputDirectory, { withFileTypes: true });
}

function assertSafeOutputDirectory() {
  const entries = outputDirectoryEntries();
  const symlinks = entries.filter((entry) => entry.isSymbolicLink()).map((entry) => entry.name);
  if (symlinks.length > 0) {
    throw new Error(`output directory contains symbolic links: ${JSON.stringify(symlinks)}`);
  }
  const unexpected = entries
    .filter((entry) => !EXPECTED_OUTPUT_NAMES.includes(entry.name))
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));
  if (unexpected.length > 0) {
    throw new Error(`unexpected output entries: ${JSON.stringify(unexpected)}`);
  }
  for (const entry of entries) {
    const entryPath = path.join(outputDirectory, entry.name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink()) {
      throw new Error(`output entry is a symbolic link: ${entryPath}`);
    }
    if (!entryStat.isFile()) {
      throw new Error(`output entry is not a regular file: ${entryPath}`);
    }
  }
  return entries.map((entry) => entry.name).sort((left, right) => left.localeCompare(right));
}

if (fs.existsSync(outputDirectory)) {
  assertSafeOutputDirectory();
}

const INPUT_SPECS = Object.freeze({
  zoned: {
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: path.join(os.tmpdir(), 'gayax-re', 'server', 'home', 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  zoneDataFrm: {
    role: 'zonedata-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoneData.frm'),
    bytes: 9_409,
    sha256: '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  },
  zoneDataMyd: {
    role: 'zonedata-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoneData.MYD'),
    bytes: 18_755,
    sha256: '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  },
  zoningPointFrm: {
    role: 'zoningpoint-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoningPoint.frm'),
    bytes: 9_112,
    sha256: '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
  },
  zoningPointMyd: {
    role: 'zoningpoint-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoningPoint.MYD'),
    bytes: 6_930,
    sha256: 'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
  },
  content: {
    role: 'archive-content-json',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  zoningPointsJson: {
    role: 'archive-zoningpoint-json',
    logicalPath: 'gayax-web/imports/gayax-zoning-points.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-zoning-points.json'),
    bytes: 236_956,
    sha256: '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
  },
  activeZoneList: {
    role: 'archived-test-zone-list',
    logicalPath: 'gayax-web/imports/gayax-server/zone_list/test',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'zone_list', 'test'),
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
  },
  e92RemoteInventory: {
    role: 'historical-ssh-inventory',
    logicalPath: 'gayax-web/output/reverse-e92-protocol-capture/remote-inventory.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e92-protocol-capture', 'remote-inventory.json'),
    bytes: 3_606,
    sha256: '5e7ba086559f835c550ae571acc4daa886c4b2fdaeca6e30940dbf062e87bfb1',
  },
  e93OpsContract: {
    role: 'frozen-ops-contract',
    logicalPath: 'gayax-web/output/reverse-e93-recovery-lease/ops-contract.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e93-recovery-lease', 'ops-contract.json'),
    bytes: 20_709,
    sha256: '8d3319935f5622ba6ea3b0af78e84fef63d5e4507881bc9bd7786c7500cc6a8d',
  },
  e122Evidence: {
    role: 'frozen-e122-evidence',
    logicalPath: 'gayax-web/output/reverse-e122-zone-split-resolution/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e122-zone-split-resolution', 'evidence.json'),
    bytes: 382_953,
    sha256: '635121710ad6f04b76163c0be966ce4270900ed3c816354bcf6f851f680b5adc',
  },
  e122Manifest: {
    role: 'frozen-e122-manifest',
    logicalPath: 'gayax-web/output/reverse-e122-zone-split-resolution/manifest.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e122-zone-split-resolution', 'manifest.json'),
    bytes: 5_815,
    sha256: '92b93e0ec3197dc2834bdbe037e9afdeae3c8eec7ca4957034b864c6b168b04e',
  },
  e122SplitResolution: {
    role: 'frozen-e122-split-resolution-contract',
    logicalPath:
      'gayax-web/output/reverse-e122-zone-split-resolution/split-resolution-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e122-zone-split-resolution',
      'split-resolution-contract.json',
    ),
    bytes: 393_893,
    sha256: 'e9ca9e279c4a392cd3d2223e1f725b3b27bc7e74e1d48f68ceef8e6b4c7420f0',
  },
  e122ZoneData: {
    role: 'frozen-e122-zone-data-contract',
    logicalPath: 'gayax-web/output/reverse-e122-zone-split-resolution/zone-data-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e122-zone-split-resolution',
      'zone-data-contract.json',
    ),
    bytes: 79_156,
    sha256: '9d2ef8915583ec9f94b344d5b27b591f4f4e5b72a7c2e20c477bfe1096fde71e',
  },
  e122StatusZoningPoint: {
    role: 'frozen-e122-status-zoningpoint-contract',
    logicalPath:
      'gayax-web/output/reverse-e122-zone-split-resolution/zone-status-zoningpoint-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e122-zone-split-resolution',
      'zone-status-zoningpoint-contract.json',
    ),
    bytes: 125_589,
    sha256: '7b346e391642aacd6d0953933d668d55a0a32d27c21c5b6ebd4343f6ad2f2a7e',
  },
  e122RuntimeFlags: {
    role: 'frozen-e122-runtimeflags-contract',
    logicalPath:
      'gayax-web/output/reverse-e122-zone-split-resolution/zones-runtimeflags-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e122-zone-split-resolution',
      'zones-runtimeflags-contract.json',
    ),
    bytes: 30_266,
    sha256: 'be718381e78e0eb227432346fdcda1e09250676577e9ed30891eacee5ee21763',
  },
  e122Script: {
    role: 'frozen-e122-verifier',
    logicalPath: 'gayax-web/scripts/verify-e122-zone-split-resolution.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-e122-zone-split-resolution.mjs'),
    bytes: 121_418,
    sha256: '0b56802f7973db5be1f0e0a38e7e9d599d4dbcad33c96141278f4974eeb32906',
  },
});

const inputBuffers = {};
const inputArtifacts = {};
for (const [key, spec] of Object.entries(INPUT_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  inputBuffers[key] = buffer;
  const digest = sha256(buffer);
  inputArtifacts[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: digest,
  };
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, digest, spec.sha256);
}

const CAPTURE_SPEC = Object.freeze({
  role: 'frozen-single-attempt-ssh-probe-capture',
  logicalPath: captureRelativePath,
  bytes: 2_572,
  sha256: '0f91cb67fbee77ef2f4d03093c9167e096c19ec6bc211ef4b579bd4dda98c3e8',
});

const captureBuffer = fs.readFileSync(capturePath);
const captureDigest = sha256(captureBuffer);
const captureText = captureBuffer.toString('utf8');
const capture = JSON.parse(captureText);
const captureArtifact = {
  role: CAPTURE_SPEC.role,
  logicalPath: CAPTURE_SPEC.logicalPath,
  bytes: captureBuffer.length,
  sha256: captureDigest,
};
assertEqual('capture.bytes', captureBuffer.length, CAPTURE_SPEC.bytes);
assertEqual('capture.sha256', captureDigest, CAPTURE_SPEC.sha256);
check(
  'capture.utf8ByteExact',
  Buffer.from(captureText, 'utf8').equals(captureBuffer),
  `${captureBuffer.length} bytes`,
);

assertEqual('capture.schema', capture.schema, 'gayax.e124.ssh-probe-capture.v1');
assertEqual('capture.evidenceId', capture.evidenceId, 'E124');
assertEqual('capture.attemptId', capture.attemptId, 'E124-SSH-01');
assertEqual('capture.toolChunkId', capture.toolChunkId, '2924ab');
assertEqual('capture.attemptCount', capture.attemptCount, 1);
assertEqual('capture.retryCount', capture.retryCount, 0);
assertEqual('capture.failClosedAfterFirstAttempt', capture.failClosedAfterFirstAttempt, true);
assertEqual('capture.target.address', capture.target.address, '192.168.150.128');
assertEqual('capture.target.port', capture.target.port, 22);
assertEqual('capture.target.login', capture.target.login, 'root');
assertEqual('capture.target.destination', capture.target.destination, 'root@192.168.150.128');
assertEqual('capture.target.historicalHostname', capture.target.historicalHostname, 'test.gayax.com');
assertEqual('capture.target.liveHostnameObserved', capture.target.liveHostnameObserved, false);
assertEqual('capture.transport.mode', capture.transport.mode, 'SSH CLI');
assertEqual('capture.transport.readOnly', capture.transport.readOnly, true);
assertJsonEqual(
  'capture.transport.cliOptions',
  capture.transport.cliOptions,
  [
    'BatchMode=no',
    'ConnectTimeout=8',
    'NumberOfPasswordPrompts=1',
    'PreferredAuthentications=password',
    'PubkeyAuthentication=no',
    'StrictHostKeyChecking=yes',
    'UserKnownHostsFile=$HOME/.ssh/known_hosts',
    'KexAlgorithms=+diffie-hellman-group1-sha1',
    'HostKeyAlgorithms=+ssh-rsa',
    'Ciphers=+aes128-cbc,aes256-cbc,3des-cbc',
    'MACs=+hmac-sha1,hmac-md5',
  ],
);
assertEqual(
  'capture.transport.remoteCommand',
  capture.transport.remoteCommand,
  'printf "SSH_OK user=%s host=%s\\n" "$(id -un)" "$(hostname)"; date -u; uname -s',
);
assertEqual('capture.transport.remoteCommandExecuted', capture.transport.remoteCommandExecuted, false);
assertEqual('capture.credentialSource.inlineCredentialFound', capture.credentialSource.inlineCredentialFound, true);
assertEqual('capture.credentialSource.credentialValueRecorded', capture.credentialSource.credentialValueRecorded, false);
assertEqual('capture.credentialSource.credentialLengthRecorded', capture.credentialSource.credentialLengthRecorded, false);
assertEqual('capture.credentialSource.readIntoProcessMemoryOnly', capture.credentialSource.readIntoProcessMemoryOnly, true);
assertEqual('capture.credentialSource.transientAskpassHelperRemoved', capture.credentialSource.transientAskpassHelperRemoved, true);
assertEqual('capture.run.wrapperStartedAtUtc', capture.run.wrapperStartedAtUtc, '2026-12-18T12:12:31.2150116Z');
assertEqual('capture.run.wrapperFinishedAtUtc', capture.run.wrapperFinishedAtUtc, '2026-12-18T12:12:39.3171442Z');
assertEqual('capture.run.wrapperExitCode', capture.run.wrapperExitCode, 0);
assertEqual('capture.run.sshExitCode', capture.run.sshExitCode, 255);
assertEqual('capture.run.result', capture.run.result, 'connection-timeout');
assertEqual('capture.run.durationMilliseconds', capture.run.durationMilliseconds, 8_102);
const wrapperStartMilliseconds = Date.parse(capture.run.wrapperStartedAtUtc);
const wrapperFinishMilliseconds = Date.parse(capture.run.wrapperFinishedAtUtc);
assertEqual(
  'capture.run.timestampDeltaMilliseconds',
  wrapperFinishMilliseconds - wrapperStartMilliseconds,
  8_102,
);
const expectedDiagnosticText =
  'ssh: connect to host 192.168.150.128 port 22: Connection timed out\r\n';
assertEqual('capture.output.text', capture.output.text, expectedDiagnosticText);
const diagnosticBuffer = Buffer.from(capture.output.text, 'utf8');
assertEqual('capture.output.bytes', diagnosticBuffer.length, 68);
assertEqual(
  'capture.output.sha256',
  sha256(diagnosticBuffer),
  'a193127d2a6f739a0977fe14de414b2b3fa7f9fcb13230341ddb4229efe8c8a7',
);
assertEqual('capture.output.streamsMergedInWrapper', capture.output.streamsMergedInWrapper, true);
assertEqual('capture.output.encoding', capture.output.encoding, 'utf-8');
check(
  'capture.noDisallowedSensitiveKeys',
  ['password', 'secret', 'credentialValue', 'credentialLength'].every(
    (key) => !Object.hasOwn(capture, key) && !Object.hasOwn(capture.credentialSource, key),
  ),
  'capture contains handling flags only',
);

const zoned = inputBuffers.zoned;
const content = JSON.parse(inputBuffers.content.toString('utf8'));
const zoningPointsJson = JSON.parse(inputBuffers.zoningPointsJson.toString('utf8'));
const e92Inventory = JSON.parse(inputBuffers.e92RemoteInventory.toString('utf8'));
const e93OpsContract = JSON.parse(inputBuffers.e93OpsContract.toString('utf8'));
const e122Evidence = JSON.parse(inputBuffers.e122Evidence.toString('utf8'));
const e122Manifest = JSON.parse(inputBuffers.e122Manifest.toString('utf8'));
const e122SplitResolution = JSON.parse(inputBuffers.e122SplitResolution.toString('utf8'));
const e122ZoneData = JSON.parse(inputBuffers.e122ZoneData.toString('utf8'));
const e122StatusZoningPoint = JSON.parse(inputBuffers.e122StatusZoningPoint.toString('utf8'));
const e122RuntimeFlags = JSON.parse(inputBuffers.e122RuntimeFlags.toString('utf8'));

assertEqual('dependency.e122Evidence.staticOnly', e122Evidence.staticOnly, true);
assertEqual('dependency.e122Evidence.runtimeClaim', e122Evidence.runtimeClaim, false);
assertEqual('dependency.e122Evidence.status', e122Evidence.status, 'static-contract-closed-runtime-open');
assertEqual('dependency.e122RuntimeFlags.evidenceId', e122RuntimeFlags.evidenceId, 'E122');
assertEqual('dependency.e122Manifest.selfExcluded', e122Manifest.selfExcluded, 'manifest.json');
assertEqual('dependency.e122Manifest.script.sha256', e122Manifest.script.sha256, INPUT_SPECS.e122Script.sha256);
assertEqual(
  'dependency.e122Manifest.evidence.sha256',
  e122Manifest.outputs.evidence.sha256,
  INPUT_SPECS.e122Evidence.sha256,
);
for (const [key, expectedManifestKey] of [
  ['e122ZoneData', 'zoneDataContract'],
  ['e122SplitResolution', 'splitResolutionContract'],
  ['e122StatusZoningPoint', 'statusAndZoningContract'],
  ['e122RuntimeFlags', 'runtimeFlagsContract'],
]) {
  assertEqual(
    `dependency.e122Manifest.${expectedManifestKey}.sha256`,
    e122Manifest.outputs[expectedManifestKey].sha256,
    INPUT_SPECS[key].sha256,
  );
  assertEqual(
    `dependency.e122Manifest.${expectedManifestKey}.bytes`,
    e122Manifest.outputs[expectedManifestKey].bytes,
    INPUT_SPECS[key].bytes,
  );
}

assertEqual('historical.e92.snapshotAtUtc', e92Inventory.snapshotAtUtc, '2026-12-17T20:05:09Z');
assertEqual('historical.e92.host.hostname', e92Inventory.host.hostname, 'test.gayax.com');
assertEqual('historical.e92.host.address', e92Inventory.host.address, '192.168.150.128');
assertEqual('historical.e92.gameProcesses', e92Inventory.gameProcesses.length, 0);
assertEqual('historical.e92.targetPorts.observedListening', e92Inventory.targetPorts.observedListening.length, 0);
assertEqual('historical.e92.liveCaptureGate.attempted', e92Inventory.liveCaptureGate.attempted, false);
assertEqual('historical.e92.liveCaptureGate.captured', e92Inventory.liveCaptureGate.captured, false);
const e92ZonedIdentity = e92Inventory.binaryIdentity.find(
  (entry) => entry.relativePath === 'game/newworld/zoned/zoned',
);
if (!e92ZonedIdentity) throw new Error('E92 inventory does not contain zoned binary identity');
assertEqual('historical.e92.zoned.sha1', e92ZonedIdentity.remoteSha1, sha1(zoned));
assertEqual('historical.e92.zoned.localSha1Match', e92ZonedIdentity.match, true);
assertEqual('historical.e93.credentialsStored', e93OpsContract.provenance.credentialsStored, false);
assertEqual('historical.e93.zoneCount', e93OpsContract.zoneList.zoneCount, 18);
assertEqual(
  'historical.e93.zoneList.path',
  e93OpsContract.zoneList.path,
  'game/newworld/zoned/zone_list/test',
);

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/ssh-probe-capture.json`,
    `${outputDirectoryRelative}/live-runtime-status.json`,
    `${outputDirectoryRelative}/zone-runtime-checklist.json`,
    `${outputDirectoryRelative}/known-static-facts.json`,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/manifest.json`,
  ],
  notModified: [
    'runtime source code',
    'product implementation code',
    'shared indexes, CSV files, scorecards, or roadmaps',
    'original archives and game assets',
    'other analysis rounds or output directories',
    'git history or branches',
  ],
  probeBoundary: {
    sshAttempts: 1,
    retryCount: 0,
    alternateHostsUsed: 0,
    remoteCommandsExecuted: 0,
    liveDatabaseQueriesExecuted: 0,
    liveProcessOrListenerSnapshotsCollected: 0,
    liveLogsCollected: 0,
    packetCapturesCollected: 0,
    guiOrVmActions: 0,
    serviceOrDatabaseMutations: 0,
  },
  verifierExcludedActions: [
    'network access',
    'SSH',
    'remote command execution',
    'live database queries',
    'live process, listener, log, or packet collection',
    'VM boot or guest execution',
    'GUI interaction',
    'runtime load of the server binary',
    'modification of E122 artifacts or shared project state',
  ],
});

function parseElf32(buffer) {
  check(
    'elf.magic',
    buffer.subarray(0, 4).toString('hex') === '7f454c46',
    buffer.subarray(0, 4).toString('hex'),
  );
  assertEqual('elf.class32', buffer[4], 1);
  assertEqual('elf.littleEndian', buffer[5], 1);
  assertEqual('elf.executable', buffer.readUInt16LE(16), 2);
  assertEqual('elf.i386', buffer.readUInt16LE(18), 3);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameStringIndex = buffer.readUInt16LE(50);

  const programHeaders = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    programHeaders.push({
      index,
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
    });
  }

  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      index,
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNameTable = sections[sectionNameStringIndex];
  for (const section of sections) {
    const start = sectionNameTable.fileOffset + section.nameOffset;
    section.name = buffer.subarray(start, buffer.indexOf(0, start)).toString('latin1');
  }

  const symbolTable = sections.find((section) => section.name === '.symtab');
  if (!symbolTable) throw new Error('ELF .symtab section is missing');
  const stringTable = sections[symbolTable.link];
  const symbols = [];
  for (let index = 0; index < symbolTable.size / symbolTable.entrySize; index += 1) {
    const offset = symbolTable.fileOffset + index * symbolTable.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    if (nameOffset === 0) continue;
    const nameStart = stringTable.fileOffset + nameOffset;
    const name = buffer.subarray(nameStart, buffer.indexOf(0, nameStart)).toString('latin1');
    const info = buffer[offset + 12];
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    if ((info & 15) === 2 && value !== 0) {
      symbols.push({ name, value, size });
    }
  }

  function virtualAddressToFileOffset(address) {
    for (const header of programHeaders) {
      if (header.type !== 1) continue;
      if (address >= header.virtualAddress && address < header.virtualAddress + header.fileSize) {
        return header.fileOffset + (address - header.virtualAddress);
      }
    }
    throw new Error(`ELF VA ${hex(address)} is not file-backed`);
  }

  return {
    programHeaders,
    sections,
    symbols,
    virtualAddressToFileOffset,
  };
}

const zonedElf = parseElf32(zoned);
const ZONED_IMAGE_BASE = 0x0804_8000;
const firstLoad = zonedElf.programHeaders.find((header) => header.type === 1);
assertEqual('elf.firstLoad.virtualAddress', firstLoad.virtualAddress, ZONED_IMAGE_BASE);
assertEqual('elf.firstLoad.fileOffset', firstLoad.fileOffset, 0);
assertEqual('elf.firstLoad.fileSize', firstLoad.fileSize, 1_172_706);
assertEqual('elf.firstLoad.memorySize', firstLoad.memorySize, 1_172_706);

const textSection = zonedElf.sections.find((section) => section.name === '.text');
if (!textSection) throw new Error('ELF .text section is missing');
assertEqual('elf.text.fileOffset', textSection.fileOffset, 8_784);
assertEqual('elf.text.address', textSection.address, 0x0804_a250);
assertEqual('elf.text.size', textSection.size, 1_004_384);
assertEqual(
  'elf.text.sha256',
  sha256(zoned.subarray(textSection.fileOffset, textSection.fileOffset + textSection.size)),
  '37b1797a06fb8c1fb2583896cbb94b30ad6b8efe806d1dd0d3130111e38b2e2f',
);

function zonedSlice(address, size) {
  const offset = zonedElf.virtualAddressToFileOffset(address);
  return zoned.subarray(offset, offset + size);
}
function zonedBytesAt(address, size) {
  return zonedSlice(address, size).toString('hex');
}

const FUNCTION_SPECS = Object.freeze([
  {
    name: 'read_zonedata_table',
    address: 0x0805_233c,
    size: 1_054,
    sha256: 'feaf45272c50d9793c9c37bd63232b463b21c7ed28115133ecfc5cedc509c1e9',
    role: 'loads ZoneData; owns order by ZoneID SQL',
  },
  {
    name: 'read_zoning_points',
    address: 0x080e_57a0,
    size: 999,
    sha256: '235bebd26b0b906d3e3e876dfaacb8b06abea6e7068108dfc19998534b44f9ae',
    role: 'loads ZoningPoint; owns ORDER BY Priority SQL',
  },
  {
    name: 'read_zone_bounds',
    address: 0x080f_9300,
    size: 881,
    sha256: 'b320d997cdf4b7eb3d69d3aba74fc77e32569b3cd0b7ea0c548d7a3424b8cbaf',
    role: 'reads bounds, Name, Motd; copies row[4] Name',
  },
  {
    name: 'get_zoning_dest_zoneid',
    address: 0x080e_5b88,
    size: 753,
    sha256: '3e0b88f990143b6f60997239965a9b4ba7b485c181815c533330ca385fab15a1',
    role: 'checks ZoningPoint trigger and zonestatus target gate',
  },
  {
    name: 'reset_zonestatus',
    address: 0x0805_eccc,
    size: 101,
    sha256: '659985874c5244b242fe98f3c1c164ab0bb88d8db3caa8f71a6694f687ff99c5',
    role: 'initializes 600 zonestatus entries',
  },
  {
    name: 'GDoZoneStatus',
    address: 0x0806_e1fc,
    size: 299,
    sha256: '0e4dd915ac023d547d559b7e32e24850f771190ac5d74b473bec4938390e2f39',
    role: 'unpacks 300-byte packet into 600 status nibbles',
  },
  {
    name: 'send_enter_zone',
    address: 0x080e_6748,
    size: 241,
    sha256: '1e007314897fa42c219e953000fdcd5dced5673579a518871ba6ca07f71b84d9',
    role: 'copies global Name buffer into EnterZone packet',
  },
  {
    name: 'system_msg_current_zone',
    address: 0x080d_e1cc,
    size: 314,
    sha256: '2315dbc84aeba3999efc86e3b6d3dd8b4ee9e18a47897e506d485c98f9fbe374',
    role: 'current-zone system message target used for direct-call census',
  },
]);

const functionEvidence = {};
for (const spec of FUNCTION_SPECS) {
  const symbolMatches = zonedElf.symbols.filter(
    (symbol) => symbol.name === spec.name && symbol.value === spec.address && symbol.size === spec.size,
  );
  check(`function.${spec.name}.symbol`, symbolMatches.length >= 1, `${symbolMatches.length}`);
  const bytes = zonedSlice(spec.address, spec.size);
  const digest = sha256(bytes);
  assertEqual(`function.${spec.name}.sha256`, digest, spec.sha256);
  functionEvidence[spec.name] = {
    name: spec.name,
    address: hex(spec.address),
    size: spec.size,
    sha256: digest,
    entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    role: spec.role,
  };
}

const SQL_SPECS = Object.freeze([
  {
    id: 'read_zonedata',
    address: 0x0814_1920,
    owner: 'read_zonedata_table',
    xref: 0x0805_2352,
    text:
      'select ZoneID, Name, x_min, y_min, x_max, y_max, x_org, y_org, z_org, Mode, Type+0, exp_mod, Nation+0, \t\tis_belong \t    from ZoneData \t    order by ZoneID limit %d',
    normalizedText:
      'select ZoneID, Name, x_min, y_min, x_max, y_max, x_org, y_org, z_org, Mode, Type+0, exp_mod, Nation+0, is_belong from ZoneData order by ZoneID limit %d',
    textByteLength: 163,
    nulTerminatedByteLength: 164,
    sha256IncludingNul: 'c89002f232358ddcaede735ff2a87bae71e356696dec7414467f908310aaafe5',
  },
  {
    id: 'read_zoning_points',
    address: 0x0815_67e0,
    owner: 'read_zoning_points',
    xref: 0x080e_57bd,
    text:
      'SELECT ToZoneID, x_min, y_min, z_min, x_max, y_max, z_max, dx, dy, dz, dh, need_itemid, need_itemtype+0 FROM ZoningPoint WHERE ZoneID = %hu ORDER BY Priority LIMIT %d',
    normalizedText:
      'SELECT ToZoneID, x_min, y_min, z_min, x_max, y_max, z_max, dx, dy, dz, dh, need_itemid, need_itemtype+0 FROM ZoningPoint WHERE ZoneID = %hu ORDER BY Priority LIMIT %d',
    textByteLength: 166,
    nulTerminatedByteLength: 167,
    sha256IncludingNul: '2adadf2781a3f0efb357f3a664e37c0480477eb6490610a3d358113e47e6d3e0',
  },
  {
    id: 'read_zone_bounds',
    address: 0x0815_9700,
    owner: 'read_zone_bounds',
    xref: 0x080f_9362,
    text: 'select x_min, y_min, x_max, y_max, Name, Motd from ZoneData where ZoneID=%hu',
    normalizedText: 'select x_min, y_min, x_max, y_max, Name, Motd from ZoneData where ZoneID=%hu',
    textByteLength: 76,
    nulTerminatedByteLength: 77,
    sha256IncludingNul: 'a1bd94671d832cb02f97e4e707c582bcbf9a1ba97fa55dc2d1774dbacb662982',
  },
]);

const sqlEvidence = {};
for (const spec of SQL_SPECS) {
  const offset = zonedElf.virtualAddressToFileOffset(spec.address);
  const nulEnd = zoned.indexOf(0, offset);
  const withNul = zoned.subarray(offset, nulEnd + 1);
  const textBytes = zoned.subarray(offset, nulEnd);
  assertEqual(`sql.${spec.id}.text`, textBytes.toString('latin1'), spec.text);
  assertEqual(`sql.${spec.id}.textByteLength`, textBytes.length, spec.textByteLength);
  assertEqual(`sql.${spec.id}.nulTerminatedByteLength`, withNul.length, spec.nulTerminatedByteLength);
  assertEqual(`sql.${spec.id}.sha256IncludingNul`, sha256(withNul), spec.sha256IncludingNul);
  assertEqual(
    `sql.${spec.id}.normalizedText`,
    spec.text.replace(/\s+/g, ' ').trim(),
    spec.normalizedText,
  );
  const pointerBytes = Buffer.alloc(4);
  pointerBytes.writeUInt32LE(spec.address, 0);
  assertEqual(
    `sql.${spec.id}.xrefPointer`,
    zonedBytesAt(spec.xref, 4),
    pointerBytes.toString('hex'),
  );
  sqlEvidence[spec.id] = {
    address: hex(spec.address),
    fileOffset: hex(offset),
    owner: spec.owner,
    xref: hex(spec.xref),
    textByteLength: textBytes.length,
    nulTerminatedByteLength: withNul.length,
    sha256IncludingNul: sha256(withNul),
    text: spec.text,
    normalizedText: spec.normalizedText,
  };
}
check(
  'sql.read_zonedata.explicitOrderByZoneId',
  /order by ZoneID limit %d$/i.test(sqlEvidence.read_zonedata.text),
  sqlEvidence.read_zonedata.normalizedText,
);
check(
  'sql.read_zoning_points.explicitOrderByPriority',
  /ORDER BY Priority LIMIT %d$/.test(sqlEvidence.read_zoning_points.text),
  sqlEvidence.read_zoning_points.normalizedText,
);

const ANCHOR_SPECS = Object.freeze([
  ['zoning.statusArray', 0x080e_5e18, 'ba80873e08'],
  ['zoning.targetStatusMustBe1', 0x080e_5e20, '803c1001'],
  ['zoning.statusMismatchSkip', 0x080e_5e24, '7522'],
  ['zoning.fallbackWritesZero', 0x080e_5e60, 'b800000000'],
  ['status.reset.limit599', 0x0805_ece0, '817dfc57020000'],
  ['status.zoneStatus.limit599', 0x0806_e220, '817df457020000'],
  ['status.zoneStatus.lowNibble', 0x0806_e255, '83e00f'],
  ['status.zoneStatus.lowWrite', 0x0806_e285, '880433'],
  ['status.zoneStatus.highNibble', 0x0806_e2c1, '25f0000000'],
  ['status.zoneStatus.highShift', 0x0806_e2c6, 'c0e804'],
  ['status.zoneStatus.highWrite', 0x0806_e2fc, '88041e'],
  ['bounds.strncpyLen480', 0x080f_9452, '68e0010000'],
  ['bounds.nameRow4', 0x080f_945a, '83c010'],
  ['bounds.globalNameDest', 0x080f_945f, '68e08b3e08'],
  ['bounds.strncpyCall', 0x080f_9464, 'e8e70cf5ff'],
  ['enter.copy32', 0x080e_67ef, '6a20'],
  ['enter.globalNameSource', 0x080e_67f1, '68e08b3e08'],
  ['enter.strncpyCall', 0x080e_67fd, 'e84e39f6ff'],
  ['enter.strlenCall', 0x080e_680d, 'e82e36f6ff'],
]);
const anchorEvidence = {};
for (const [id, address, expectedHex] of ANCHOR_SPECS) {
  const actualHex = zonedBytesAt(address, expectedHex.length / 2);
  assertEqual(`anchor.${id}`, actualHex, expectedHex);
  anchorEvidence[id] = { address: hex(address), bytesHex: actualHex };
}

function findContainingSymbol(site) {
  let best = null;
  for (const symbol of zonedElf.symbols) {
    if (!symbol.size) continue;
    if (site >= symbol.value && site < symbol.value + symbol.size) {
      if (!best || symbol.size < best.size) best = symbol;
    }
  }
  return best;
}

function scanDirectCallsTo(targetAddress) {
  const textStart = textSection.fileOffset;
  const textEnd = textSection.fileOffset + textSection.size;
  const matches = [];
  for (let offset = textStart; offset <= textEnd - 5; offset += 1) {
    if (zoned[offset] !== 0xe8) continue;
    const relative = zoned.readInt32LE(offset + 1);
    const site = textSection.address + (offset - textStart);
    if (((site + 5 + relative) >>> 0) !== (targetAddress >>> 0)) continue;
    const caller = findContainingSymbol(site);
    matches.push({
      site,
      siteHex: hex(site),
      target: targetAddress,
      targetHex: hex(targetAddress),
      caller: caller ? `${caller.name}@${hex(caller.value)}` : null,
      bytesHex: zoned.subarray(offset, offset + 5).toString('hex'),
    });
  }
  return matches.sort((left, right) => left.site - right.site);
}

const systemMsgCalls = scanDirectCallsTo(0x080d_e1cc);
const EXPECTED_SYSTEM_MSG_CALL_SITES = Object.freeze([
  0x0806_24fd,
  0x0812_e74f,
  0x0812_f015,
]);
assertJsonEqual(
  'binary.systemMsgCurrentZone.callSites',
  systemMsgCalls.map((entry) => entry.site),
  EXPECTED_SYSTEM_MSG_CALL_SITES,
);
assertJsonEqual(
  'binary.systemMsgCurrentZone.callers',
  systemMsgCalls.map((entry) => entry.caller),
  [
    'tick_castle_manage@0x0806240c',
    'change_castle_nation@0x0812e218',
    'process_castle_claim@0x0812ee68',
  ],
);
assertJsonEqual(
  'binary.systemMsgCurrentZone.callBytes',
  systemMsgCalls.map((entry) => entry.bytesHex),
  ['e8cabc0700', 'e878fafaff', 'e8b2f1faff'],
);

const EXPECTED_RUNTIME_ORDER = Object.freeze([
  3, 4, 5, 6, 7, 8, 99, 100, 101, 102, 103, 104, 120, 121, 122, 131, 199, 200, 201,
  202, 203, 204, 205, 220, 221, 222, 299, 300, 301, 302, 303, 304, 320, 321, 322, 399,
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 420, 499, 500, 501, 502, 503,
  520, 599,
]);
const EXPECTED_PHYSICAL_ORDER = Object.freeze([
  3, 4, 5, 6, 7, 100, 101, 102, 103, 104, 300, 301, 302, 303, 304, 8, 120, 99, 199, 399,
  201, 202, 203, 204, 200, 299, 420, 121, 220, 122, 221, 400, 401, 402, 403, 404, 405,
  406, 407, 408, 409, 410, 499, 321, 320, 222, 322, 500, 501, 502, 503, 599, 205, 131,
  520,
]);
const EXPECTED_ACTIVE_RAW_TOKENS = Object.freeze([
  '000', '120', '121', '122', '131', '199', '220', '221', '222', '299', '320', '321',
  '322', '399', '410', '499', '599', '520',
]);
const EXPECTED_ACTIVE_IDS = Object.freeze([
  120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399, 410, 499, 599, 520,
]);
const EXPECTED_MOTD_IDS = Object.freeze([
  100, 101, 102, 103, 104, 120, 121, 122, 131, 199, 200, 205, 221, 222, 299, 320, 321,
  322, 399, 420, 500, 501, 502, 503, 599,
]);
const EXPECTED_ZONE_DATA_CORE = Object.freeze([
  [3, 11000, 8000, 16000, 13000, 0],
  [4, 11000, 3000, 16000, 8000, 0],
  [5, 6000, 1000, 11000, 6000, 0],
  [6, 1000, 3000, 6000, 8000, 0],
  [7, 6000, 6000, 11000, 11000, 0],
  [8, 1000, 1000, 16000, 13000, 0],
  [99, 1000, 1000, 16000, 13000, 0],
  [100, -5000, 45000, 0, 50000, 0],
  [101, -10000, 42500, -5000, 47500, 0],
  [102, -5000, 40000, 0, 45000, 0],
  [103, -5000, 35000, 0, 40000, 0],
  [104, -5000, 30000, 0, 35000, 0],
  [120, -3577.39990234375, 45916.1015625, -2537.39990234375, 48166.1015625, 1],
  [121, -10000, 42500, -5000, 47500, 5],
  [122, 11000, 3000, 16000, 8000, 5],
  [131, -10000, 45000, -5000, 50000, 5],
  [199, -10000, 30000, 0, 50000, 0],
  [200, -4000, 5500, 1000, 10500, 0],
  [201, 11000, 8000, 16000, 13000, 0],
  [202, 11000, 3000, 16000, 8000, 0],
  [203, 6000, 1000, 11000, 6000, 0],
  [204, 1000, 3000, 6000, 8000, 0],
  [205, -4000, 5500, 1000, 10500, 0],
  [220, -4000, 5500, 1000, 10500, 5],
  [221, 3500, 3000, 8500, 8000, 5],
  [222, 11000, 3000, 16000, 8000, 5],
  [299, -4000, 1000, 16000, 13000, 0],
  [300, 25000, 25000, 30000, 30000, 0],
  [301, 25000, 20000, 30000, 25000, 0],
  [302, 30000, 22500, 35000, 27500, 0],
  [303, 35000, 20000, 40000, 25000, 0],
  [304, 40000, 22500, 45000, 27500, 0],
  [320, 25000, 25000, 30000, 30000, 5],
  [321, 35000, 19000, 40000, 24000, 5],
  [322, 11000, 3000, 16000, 8000, 5],
  [399, 25000, 20000, 45000, 30000, 0],
  [400, 10000, 20000, 15000, 25000, 0],
  [401, 0, 30000, 5000, 35000, 0],
  [402, 0, 25000, 5000, 30000, 0],
  [403, 5000, 23000, 10000, 28000, 0],
  [404, 5000, 18000, 10000, 23000, 0],
  [405, 6000, 13000, 11000, 18000, 0],
  [406, 11000, 13000, 16000, 18000, 0],
  [407, 15000, 22500, 20000, 27500, 0],
  [408, 20000, 25000, 25000, 30000, 0],
  [409, 20000, 20000, 25000, 25000, 0],
  [410, 10000, 25000, 15000, 30000, 0],
  [420, 10000, 25000, 15000, 30000, 5],
  [499, 0, 13000, 25000, 35000, 0],
  [500, -20000, 3000, -15000, 8000, 0],
  [501, -15000, 3000, -10000, 8000, 0],
  [502, -20000, -2000, -15000, 3000, 0],
  [503, -15000, -2000, -10000, 3000, 0],
  [520, -13000, 2000, -8000, 7000, 1],
  [599, -20000, -2000, -10000, 8000, 0],
]);
const EXPECTED_OVERLAP_PAIRS = Object.freeze([
  { ZoneID: 4, priority: 1, leftZPID: 6, leftToZoneID: 5, rightZPID: 9, rightToZoneID: 7 },
  { ZoneID: 7, priority: 1, leftZPID: 10, leftToZoneID: 4, rightZPID: 13, rightToZoneID: 3 },
  { ZoneID: 101, priority: 1, leftZPID: 17, leftToZoneID: 100, rightZPID: 18, rightToZoneID: 102 },
  { ZoneID: 302, priority: 1, leftZPID: 29, leftToZoneID: 300, rightZPID: 30, rightToZoneID: 301 },
  { ZoneID: 403, priority: 1, leftZPID: 61, leftToZoneID: 410, rightZPID: 63, rightToZoneID: 400 },
  { ZoneID: 400, priority: 1, leftZPID: 64, leftToZoneID: 403, rightZPID: 66, rightToZoneID: 404 },
  { ZoneID: 407, priority: 1, leftZPID: 73, leftToZoneID: 408, rightZPID: 75, rightToZoneID: 409 },
  { ZoneID: 407, priority: 1, leftZPID: 86, leftToZoneID: 410, rightZPID: 88, rightToZoneID: 400 },
]);
const EXPECTED_ACTIVE_DIRECTED_ROWS = Object.freeze([
  [35, 199, 120], [36, 120, 199], [37, 121, 199], [38, 199, 121], [39, 299, 220],
  [40, 220, 299], [41, 299, 221], [42, 221, 299], [43, 199, 299], [44, 299, 199],
  [45, 399, 321], [46, 321, 399], [47, 399, 320], [48, 320, 399], [49, 299, 399],
  [50, 399, 299], [51, 299, 222], [52, 222, 299], [53, 199, 499], [54, 499, 199],
  [71, 499, 299], [72, 299, 499], [79, 499, 399], [80, 399, 499], [89, 199, 122],
  [90, 122, 199], [91, 399, 322], [92, 322, 399], [103, 121, 131], [104, 131, 121],
  [106, 599, 520], [107, 520, 599], [111, 599, 199], [112, 199, 599],
]);
const EXPECTED_OLD5_SOURCE_ROWS = Object.freeze([
  [35, 199, 120], [38, 199, 121], [39, 299, 220], [41, 299, 221], [43, 199, 299],
  [44, 299, 199], [45, 399, 321], [47, 399, 320], [49, 299, 399], [50, 399, 299],
  [51, 299, 222], [53, 199, 499], [54, 499, 199], [71, 499, 299], [72, 299, 499],
  [79, 499, 399], [80, 399, 499], [89, 199, 122], [91, 399, 322], [106, 599, 520],
  [111, 599, 199], [112, 199, 599],
]);
const EXPECTED_CRITICAL_ZP_ROWS = Object.freeze([
  [61, 403, 410, 1, 10050, 25000, -1500, 12500, 28000, 5000, 0, 0, 50, 0, 0, 1],
  [62, 410, 403, 1, 7500, 25000, -1500, 9950, 30000, 5000, 0, 0, 50, 0, 0, 1],
  [63, 403, 400, 1, 10050, 23000, -1500, 15000, 25000, 5000, 0, 0, 50, 0, 0, 1],
  [81, 410, 400, 1, 10000, 20000, -1500, 15000, 24950, 5000, 0, 0, 50, 0, 0, 1],
  [82, 400, 410, 1, 10000, 25050, -1500, 15000, 30000, 5000, 0, 0, 50, 0, 0, 1],
  [85, 410, 407, 1, 15050, 25000, -1500, 20000, 27500, 5000, 0, 0, 50, 0, 0, 1],
  [86, 407, 410, 1, 10000, 25000, -1500, 14950, 30000, 5000, 0, 0, 50, 0, 0, 1],
  [106, 599, 520, 1, -12426, 3824, -475, -12301, 3949, -275, 0, 0, 0, 0, 0, 1],
  [107, 520, 599, 1, -10607.099609375, 3869, -499, -10572.099609375, 3904, -394.43499755859375, -1937.9200439453125, 0, 360, 0, 0, 1],
  [110, 501, 503, 2, -12426, 3824, -475, -12301, 3949, -275, 0, 0, 0, 0, 0, 1],
  [111, 599, 199, 1, -12845.5, 713.2000122070312, -115, -12796.599609375, 745.5999755859375, -95, 9355.099609375, 40680.19921875, 65, 0, 2030, 2],
  [112, 199, 599, 1, -3447.39990234375, 41590.80078125, -155, -3399, 41637, -135, -9460.599609375, -40780.80078125, 48.400001525878906, 0, 2031, 2],
]);
const EXPECTED_ZPID_ORDER = Object.freeze([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
  24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44,
  45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65,
  66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86,
  87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105,
  106, 107, 112, 111, 110,
]);
const LEGACY30_IDS = Object.freeze([
  100, 101, 102, 103, 104, 200, 201, 202, 203, 204, 300, 301, 302, 303, 304, 400, 401,
  402, 403, 404, 405, 406, 407, 408, 409, 410, 500, 501, 502, 503,
]);
const OLD5_IDS = Object.freeze([199, 299, 399, 499, 599]);
const EXPECTED_COVERAGE_599_IDS = Object.freeze([500, 501, 502, 503]);

const zoneDataTable = readLegacyTableBuffers(inputBuffers.zoneDataFrm, inputBuffers.zoneDataMyd);
const zoningPointTable = readLegacyTableBuffers(
  inputBuffers.zoningPointFrm,
  inputBuffers.zoningPointMyd,
);

assertEqual('zoneData.recordLength', zoneDataTable.recordLength, 341);
assertEqual('zoneData.physicalRows', zoneDataTable.physicalRowCount, 55);
assertEqual('zoneData.activeRows', zoneDataTable.rows.length, 55);
assertEqual('zoneData.columnCount', zoneDataTable.columns.length, 23);
assertJsonEqual('zoneData.columns', zoneDataTable.columns.map((column) => column.name), [
  'ZoneID', 'GameID', 'Name', 'ShortName', 'exp_mod', 'IP', 'Port',
  'x_min', 'y_min', 'x_max', 'y_max', 'Mode', 'MuxIP', 'MuxPort',
  'NetdIP', 'NetdPort', 'Type', 'Motd', 'x_org', 'y_org', 'z_org',
  'Nation', 'is_belong',
]);
assertEqual('zoneData.primaryMarkerOffset', inputBuffers.zoneDataFrm.indexOf(Buffer.from('PRIMARY', 'latin1')), 0x1021);

const rawZoneRows = zoneDataTable.rows.map((row, physicalIndex) => {
  const recordStart = physicalIndex * zoneDataTable.recordLength;
  const record = inputBuffers.zoneDataMyd.subarray(
    recordStart,
    recordStart + zoneDataTable.recordLength,
  );
  assertEqual(`zoneData.row.${physicalIndex}.status`, record[0], 0xff);
  return {
    ...row,
    physicalIndex,
    sourceOffset: recordStart,
    sourceStatusByte: record[0],
    sourceRecordSha256: sha256(record),
  };
});
const rawPhysicalOrder = rawZoneRows.map((row) => row.ZoneID);
const rawRuntimeRows = [...rawZoneRows].sort((left, right) => left.ZoneID - right.ZoneID);
const rawRuntimeOrder = rawRuntimeRows.map((row) => row.ZoneID);
const rawZoneCore = rawRuntimeRows.map((row) => [
  row.ZoneID,
  row.x_min,
  row.y_min,
  row.x_max,
  row.y_max,
  row.Type,
]);
const rawMotdIds = rawRuntimeRows.filter((row) => row.Motd.length > 0).map((row) => row.ZoneID);

assertEqual('zoneData.uniqueIds', new Set(rawRuntimeOrder).size, 55);
assertJsonEqual('zoneData.physicalOrder', rawPhysicalOrder, EXPECTED_PHYSICAL_ORDER);
assertJsonEqual('zoneData.runtimeOrder', rawRuntimeOrder, EXPECTED_RUNTIME_ORDER);
assertJsonEqual('zoneData.coreBoundsAndTypes', rawZoneCore, EXPECTED_ZONE_DATA_CORE);
assertJsonEqual('zoneData.motdIds', rawMotdIds, EXPECTED_MOTD_IDS);
check(
  'zoneData.physicalOrderDiffersFromRuntime',
  JSON.stringify(rawPhysicalOrder) !== JSON.stringify(rawRuntimeOrder),
  `${rawPhysicalOrder.length} rows`,
);
assertEqual(
  'zoneData.410Before420Runtime',
  rawRuntimeOrder.indexOf(410) < rawRuntimeOrder.indexOf(420),
  true,
);
assertEqual(
  'zoneData.420Before410Physical',
  rawPhysicalOrder.indexOf(420) < rawPhysicalOrder.indexOf(410),
  true,
);

assertEqual('e122.zoneData.status', e122ZoneData.status, 'static-contract-closed');
assertJsonEqual(
  'e122.zoneData.runtimeAscendingOrder',
  e122ZoneData.runtimeOrdering.runtimeAscendingOrder,
  EXPECTED_RUNTIME_ORDER,
);
assertJsonEqual(
  'e122.zoneData.physicalOrder',
  e122ZoneData.runtimeOrdering.physicalOrder,
  EXPECTED_PHYSICAL_ORDER,
);
assertJsonEqual(
  'e122.zoneData.coreBoundsAndTypes',
  e122ZoneData.rows.map((row) => [
    row.ZoneID,
    row.x_min,
    row.y_min,
    row.x_max,
    row.y_max,
    row.TypeMaskRaw,
  ]),
  EXPECTED_ZONE_DATA_CORE,
);
assertJsonEqual(
  'e122.zoneData.motdIds',
  e122ZoneData.rows.filter((row) => row.motdPresent).map((row) => row.ZoneID).sort((left, right) => left - right),
  EXPECTED_MOTD_IDS,
);
assertEqual(
  'e122.zoneData.sql.sha256',
  e122ZoneData.runtimeOrdering.sql.sha256IncludingNul,
  sqlEvidence.read_zonedata.sha256IncludingNul,
);
for (const rawRow of rawZoneRows) {
  const frozenRow = e122ZoneData.rows.find((row) => row.ZoneID === rawRow.ZoneID);
  check(`e122.zoneData.${rawRow.ZoneID}.present`, Boolean(frozenRow), frozenRow ? 'present' : 'missing');
  if (frozenRow) {
    assertEqual(`e122.zoneData.${rawRow.ZoneID}.physicalIndex`, frozenRow.physicalIndex, rawRow.physicalIndex);
    assertEqual(`e122.zoneData.${rawRow.ZoneID}.sourceRecordSha256`, frozenRow.sourceRecordSha256, rawRow.sourceRecordSha256);
    assertEqual(`e122.zoneData.${rawRow.ZoneID}.Name`, frozenRow.Name, rawRow.Name);
    assertEqual(`e122.zoneData.${rawRow.ZoneID}.ShortName`, frozenRow.ShortName, rawRow.ShortName);
    assertEqual(`e122.zoneData.${rawRow.ZoneID}.Motd`, frozenRow.Motd, rawRow.Motd);
    assertEqual(`e122.zoneData.${rawRow.ZoneID}.Mode`, frozenRow.ModeRaw, rawRow.Mode);
    assertEqual(`e122.zoneData.${rawRow.ZoneID}.Nation`, frozenRow.NationRaw, rawRow.Nation);
    assertEqual(`e122.zoneData.${rawRow.ZoneID}.isBelong`, frozenRow.is_belong, rawRow.is_belong);
  }
}

const contentZoneRows = new Map((content.zoneData ?? []).map((row) => [row.zoneId, row]));
assertEqual('content.zoneData.count', contentZoneRows.size, 55);
for (const rawRow of rawRuntimeRows) {
  const contentRow = contentZoneRows.get(rawRow.ZoneID);
  check(`content.zoneData.${rawRow.ZoneID}.present`, Boolean(contentRow), contentRow ? 'present' : 'missing');
  if (contentRow) {
    const maxDelta = Math.max(
      Math.abs(contentRow.bounds.minX - rawRow.x_min),
      Math.abs(contentRow.bounds.minY - rawRow.y_min),
      Math.abs(contentRow.bounds.maxX - rawRow.x_max),
      Math.abs(contentRow.bounds.maxY - rawRow.y_max),
    );
    check(`content.zoneData.${rawRow.ZoneID}.bounds`, maxDelta <= 0.001, `${maxDelta}`);
  }
}

const activeZoneText = inputBuffers.activeZoneList.toString('utf8');
const activeZoneMatch = activeZoneText.match(/^ZONES="(?<zones>[^"]+)"/m);
if (!activeZoneMatch?.groups?.zones) throw new Error('zone_list/test does not contain ZONES assignment');
const activeZoneTokens = activeZoneMatch.groups.zones.trim().split(/\s+/).filter(Boolean);
const activeZoneIds = activeZoneTokens
  .filter((token) => token !== '000')
  .map((token) => Number(token));
assertJsonEqual('activeZoneList.rawTokens', activeZoneTokens, EXPECTED_ACTIVE_RAW_TOKENS);
assertJsonEqual('activeZoneList.effectiveIds', activeZoneIds, EXPECTED_ACTIVE_IDS);
assertEqual('activeZoneList.rawTokenCount', activeZoneTokens.length, 18);
assertEqual('activeZoneList.effectiveCount', activeZoneIds.length, 17);
assertJsonEqual('e122.activeZoneList.rawTokens', e122ZoneData.activeZoneList.rawTokens, EXPECTED_ACTIVE_RAW_TOKENS);
assertJsonEqual('e122.activeZoneList.ids', e122ZoneData.activeZoneList.ids, EXPECTED_ACTIVE_IDS);
assertJsonEqual('historical.e93.zoneTokens', e93OpsContract.zoneList.zones, EXPECTED_ACTIVE_RAW_TOKENS);
assertEqual(
  'historical.e93.zoneRawValue',
  e93OpsContract.zoneList.rawValue,
  EXPECTED_ACTIVE_RAW_TOKENS.join(' '),
);

assertEqual('zoningPoint.recordLength', zoningPointTable.recordLength, 63);
assertEqual('zoningPoint.physicalRows', zoningPointTable.physicalRowCount, 110);
assertEqual('zoningPoint.activeRows', zoningPointTable.rows.length, 110);
assertEqual('zoningPoint.columnCount', zoningPointTable.columns.length, 17);
assertJsonEqual('zoningPoint.columns', zoningPointTable.columns.map((column) => column.name), [
  'ZoneID', 'GameID', 'ToZoneID', 'x_min', 'y_min', 'z_min', 'x_max', 'y_max', 'z_max',
  'dx', 'dy', 'dz', 'dh', 'ZPID', 'need_itemid', 'need_itemtype', 'Priority',
]);

const zoningPointFields = [
  'ZoneID', 'GameID', 'ToZoneID', 'x_min', 'y_min', 'z_min', 'x_max', 'y_max', 'z_max',
  'dx', 'dy', 'dz', 'dh', 'ZPID', 'need_itemid', 'need_itemtype', 'Priority',
];
const rawZoningRows = zoningPointTable.rows.map((row, physicalIndex) => {
  const recordStart = physicalIndex * zoningPointTable.recordLength;
  const record = inputBuffers.zoningPointMyd.subarray(
    recordStart,
    recordStart + zoningPointTable.recordLength,
  );
  assertEqual(`zoningPoint.row.${physicalIndex}.status`, record[0], 0xff);
  const jsonRow = zoningPointsJson.records[physicalIndex];
  for (const field of zoningPointFields) {
    assertEqual(
      `zoningPoint.row.${physicalIndex}.${field}`,
      row[field],
      jsonRow[field],
    );
  }
  assertEqual(
    `zoningPoint.row.${physicalIndex}.jsonPhysicalIndex`,
    jsonRow.sourcePhysicalIndex,
    physicalIndex,
  );
  assertEqual(`zoningPoint.row.${physicalIndex}.jsonOffset`, jsonRow.sourceOffset, recordStart);
  assertEqual(
    `zoningPoint.row.${physicalIndex}.jsonSha256`,
    jsonRow.sourceRecordSha256,
    sha256(record),
  );
  return {
    ...row,
    physicalIndex,
    sourceOffset: recordStart,
    sourceStatusByte: record[0],
    sourceRecordSha256: sha256(record),
  };
});
assertEqual('zoningPoint.uniqueZpid', new Set(rawZoningRows.map((row) => row.ZPID)).size, 110);
assertJsonEqual('zoningPoint.zpidOrder', rawZoningRows.map((row) => row.ZPID), EXPECTED_ZPID_ORDER);
const rawZoningRowsByZpid = [...rawZoningRows].sort((left, right) => left.ZPID - right.ZPID);

function zoningCore(row) {
  return [
    row.ZPID,
    row.ZoneID,
    row.ToZoneID,
    row.Priority,
    row.x_min,
    row.y_min,
    row.z_min,
    row.x_max,
    row.y_max,
    row.z_max,
    row.dx,
    row.dy,
    row.dz,
    row.dh,
    row.need_itemid,
    row.need_itemtype,
  ];
}
function frozenZoningCore(row) {
  return [
    row.ZPID,
    row.from,
    row.to,
    row.priority,
    row.triggerBox.min.x,
    row.triggerBox.min.y,
    row.triggerBox.min.z,
    row.triggerBox.max.x,
    row.triggerBox.max.y,
    row.triggerBox.max.z,
    row.delta.dx,
    row.delta.dy,
    row.delta.dz,
    row.delta.dh,
    row.needItemId,
    row.needItemType,
  ];
}
const rawZoningCore = rawZoningRowsByZpid.map(zoningCore);
const frozenZoningCoreRows = e122StatusZoningPoint.rows.map(frozenZoningCore);
assertJsonEqual('zoningPoint.rawVsE122AllRows', rawZoningCore, frozenZoningCoreRows);
for (const expectedRow of EXPECTED_CRITICAL_ZP_ROWS) {
  const rawMatch = rawZoningCore.find((row) => row[0] === expectedRow[0]);
  const frozenMatch = frozenZoningCoreRows.find((row) => row[0] === expectedRow[0]);
  assertJsonEqual(`zoningPoint.raw.${expectedRow[0]}.critical`, rawMatch, expectedRow);
  assertJsonEqual(`zoningPoint.e122.${expectedRow[0]}.critical`, frozenMatch, expectedRow);
}

const rowsBySource = new Map();
for (const row of rawZoningRows) {
  if (!rowsBySource.has(row.ZoneID)) rowsBySource.set(row.ZoneID, []);
  rowsBySource.get(row.ZoneID).push(row);
}
let maxRowsPerSource = 0;
for (const [zoneId, rows] of rowsBySource) {
  maxRowsPerSource = Math.max(maxRowsPerSource, rows.length);
  check(`zoningPoint.source.${zoneId}.limit10`, rows.length <= 10, rows.length);
}
assertEqual('zoningPoint.maxRowsPerSource', maxRowsPerSource, 6);

function zoningBoxesOverlap(left, right) {
  return (
    left.x_min <= right.x_max
    && right.x_min <= left.x_max
    && left.y_min <= right.y_max
    && right.y_min <= left.y_max
    && left.z_min <= right.z_max
    && right.z_min <= left.z_max
  );
}
const sameSourceSamePriorityOverlaps = [];
for (let leftIndex = 0; leftIndex < rawZoningRowsByZpid.length; leftIndex += 1) {
  for (let rightIndex = leftIndex + 1; rightIndex < rawZoningRowsByZpid.length; rightIndex += 1) {
    const left = rawZoningRowsByZpid[leftIndex];
    const right = rawZoningRowsByZpid[rightIndex];
    if (left.ZoneID !== right.ZoneID || left.Priority !== right.Priority) continue;
    if (!zoningBoxesOverlap(left, right)) continue;
    sameSourceSamePriorityOverlaps.push({
      ZoneID: left.ZoneID,
      priority: left.Priority,
      leftZPID: left.ZPID,
      leftToZoneID: left.ToZoneID,
      rightZPID: right.ZPID,
      rightToZoneID: right.ToZoneID,
    });
  }
}
assertJsonEqual(
  'zoningPoint.sameSourceSamePriorityOverlaps',
  sameSourceSamePriorityOverlaps,
  EXPECTED_OVERLAP_PAIRS,
);
assertJsonEqual(
  'e122.zoningPoint.sameSourceSamePriorityOverlaps',
  e122StatusZoningPoint.runtimeLoading.sameSourceSamePriorityOverlappingPairs,
  EXPECTED_OVERLAP_PAIRS,
);
assertEqual(
  'zoningPoint.old5SameSourceSamePriorityOverlaps',
  sameSourceSamePriorityOverlaps.filter((entry) => OLD5_IDS.includes(entry.ZoneID)).length,
  0,
);

const activeZoneSet = new Set(EXPECTED_ACTIVE_IDS);
const old5Set = new Set(OLD5_IDS);
const legacy30Set = new Set(LEGACY30_IDS);
const rawActiveDirectedRows = rawZoningRowsByZpid
  .filter((row) => activeZoneSet.has(row.ZoneID) && activeZoneSet.has(row.ToZoneID))
  .map((row) => [row.ZPID, row.ZoneID, row.ToZoneID]);
const rawOld5SourceRows = rawZoningRowsByZpid
  .filter((row) => old5Set.has(row.ZoneID))
  .map((row) => [row.ZPID, row.ZoneID, row.ToZoneID]);
const rawLegacy30BothRows = rawZoningRowsByZpid.filter(
  (row) => legacy30Set.has(row.ZoneID) && legacy30Set.has(row.ToZoneID),
);
const rawRowsTouching410 = rawZoningRowsByZpid.filter(
  (row) => row.ZoneID === 410 || row.ToZoneID === 410,
);
const rawPriority2Rows = rawZoningRowsByZpid.filter((row) => row.Priority === 2);
const rawTicketRows = rawZoningRowsByZpid.filter((row) => row.need_itemid !== 0);

assertJsonEqual('zoningPoint.activeDirectedRows', rawActiveDirectedRows, EXPECTED_ACTIVE_DIRECTED_ROWS);
assertJsonEqual('zoningPoint.old5SourceRows', rawOld5SourceRows, EXPECTED_OLD5_SOURCE_ROWS);
assertEqual('zoningPoint.legacy30BothEndpointRows', rawLegacy30BothRows.length, 62);
assertEqual('zoningPoint.rowsTouching410', rawRowsTouching410.length, 6);
assertJsonEqual('zoningPoint.priority2ZPIDs', rawPriority2Rows.map((row) => row.ZPID), [110]);
assertJsonEqual('zoningPoint.ticketZPIDs', rawTicketRows.map((row) => row.ZPID).sort((left, right) => left - right), [111, 112]);
assertEqual(
  'e122.zoningPoint.activeDirectedRowCount',
  e122StatusZoningPoint.graphSummary.activeDirectedRowCount,
  EXPECTED_ACTIVE_DIRECTED_ROWS.length,
);
assertEqual(
  'e122.zoningPoint.activeUndirectedEdgeCount',
  e122StatusZoningPoint.graphSummary.activeUndirectedEdgeCount,
  17,
);
assertJsonEqual('e122.zoningPoint.activeIsolatedZones', e122StatusZoningPoint.graphSummary.activeIsolatedZones, [410]);
assertEqual('e122.zoningPoint.old5SourceRows', e122StatusZoningPoint.graphSummary.old5.sourceRows, 22);
assertEqual('e122.zoningPoint.legacy30BothEndpointRows', e122StatusZoningPoint.graphSummary.legacy30.bothEndpointRows, 62);
assertEqual('e122.zoningPoint.rowsTouching410', e122StatusZoningPoint.graphSummary.legacy30.rowsTouching410, 6);
assertEqual(
  'e122.zoningPoint.sql.sha256',
  e122StatusZoningPoint.runtimeLoading.sql.sha256IncludingNul,
  sqlEvidence.read_zoning_points.sha256IncludingNul,
);
assertEqual('e122.zoningPoint.orderByTieBreak.declaresNoSecondaryKey', /no secondary key/i.test(e122StatusZoningPoint.runtimeLoading.orderByTieBreak), true);
assertEqual('e122.zoningPoint.targetGate', e122StatusZoningPoint.destinationResolver.targetGate, 'zonestatus[ToZoneID] == 1');
assertEqual('e122.status.globalAddress', e122StatusZoningPoint.statusArrayContract.globalAddress, '0x083e8780');
assertJsonEqual('e122.status.indexRangeInclusive', e122StatusZoningPoint.statusArrayContract.indexRangeInclusive, [0, 599]);
assertEqual('e122.status.entryCount', e122StatusZoningPoint.statusArrayContract.entryCount, 600);
assertEqual('e122.status.noActive17Whitelist', e122StatusZoningPoint.statusArrayContract.noActive17Whitelist, true);

const toZoneModel = (row) => ({
  ZoneID: row.ZoneID,
  x_min: row.x_min,
  y_min: row.y_min,
  x_max: row.x_max,
  y_max: row.y_max,
  Type: row.Type,
});
const runtimeModelRows = rawRuntimeRows.map(toZoneModel);
const physicalModelRows = rawZoneRows.map(toZoneModel);
function isCombinedZone(zoneId) {
  return zoneId % 100 > 89 ? 1 : 0;
}
function pointInBounds(row, x, y) {
  return x >= row.x_min && x <= row.x_max && y >= row.y_min && y <= row.y_max;
}
function resolveSplitZone(zoneId, x, y, order) {
  if (!isCombinedZone(zoneId)) return zoneId;
  const blockStart = Math.floor(zoneId / 100) * 100;
  for (const candidate of order) {
    if (candidate.ZoneID >= zoneId || candidate.ZoneID < blockStart) continue;
    if (pointInBounds(candidate, x, y)) return candidate.ZoneID;
  }
  return zoneId;
}
const runtime499Witness = resolveSplitZone(499, 12500, 27500, runtimeModelRows);
const physical499Witness = resolveSplitZone(499, 12500, 27500, physicalModelRows);
assertEqual('coordinate.runtime499.witness', runtime499Witness, 410);
assertEqual('coordinate.physical499.witness', physical499Witness, 420);
assertJsonEqual(
  'coordinate.499.boundaries',
  [
    resolveSplitZone(499, 10000, 25000, runtimeModelRows),
    resolveSplitZone(499, 10000, 25001, runtimeModelRows),
    resolveSplitZone(499, 15000, 27500, runtimeModelRows),
    resolveSplitZone(499, 15000, 27501, runtimeModelRows),
  ],
  [400, 403, 407, 410],
);

const zoneBoundsById = new Map(rawRuntimeRows.map((row) => [row.ZoneID, row]));
const parent599 = zoneBoundsById.get(599);
const coverage599Rows = EXPECTED_COVERAGE_599_IDS.map((zoneId) => zoneBoundsById.get(zoneId));
const coverage599Area = coverage599Rows.reduce(
  (total, row) => total + (row.x_max - row.x_min) * (row.y_max - row.y_min),
  0,
);
assertEqual(
  'coordinate.599.coverageArea',
  coverage599Area,
  (parent599.x_max - parent599.x_min) * (parent599.y_max - parent599.y_min),
);
check(
  'coordinate.599.seamAlignment',
  coverage599Rows.every(
    (row) => row.x_min >= parent599.x_min && row.x_max <= parent599.x_max
      && row.y_min >= parent599.y_min && row.y_max <= parent599.y_max,
  )
    && Math.min(...coverage599Rows.map((row) => row.x_min)) === parent599.x_min
    && Math.max(...coverage599Rows.map((row) => row.x_max)) === parent599.x_max
    && Math.min(...coverage599Rows.map((row) => row.y_min)) === parent599.y_min
    && Math.max(...coverage599Rows.map((row) => row.y_max)) === parent599.y_max
    && zoneBoundsById.get(500).x_max === zoneBoundsById.get(501).x_min
    && zoneBoundsById.get(500).x_max === zoneBoundsById.get(502).x_max
    && zoneBoundsById.get(500).y_min === zoneBoundsById.get(501).y_min
    && zoneBoundsById.get(500).y_min === zoneBoundsById.get(502).y_max
    && zoneBoundsById.get(501).y_min === zoneBoundsById.get(503).y_max,
  '500..503 tile the 599 parent rectangle',
);
assertJsonEqual(
  'coordinate.599.samples',
  [
    resolveSplitZone(599, -17500, 5000, runtimeModelRows),
    resolveSplitZone(599, -12500, 5000, runtimeModelRows),
    resolveSplitZone(599, -17500, 500, runtimeModelRows),
    resolveSplitZone(599, -12500, 500, runtimeModelRows),
    resolveSplitZone(599, -15000, 3000, runtimeModelRows),
  ],
  [500, 501, 502, 503, 500],
);

const frozenParent499 = e122SplitResolution.parents.find((entry) => entry.parentId === 499);
const frozenParent599 = e122SplitResolution.parents.find((entry) => entry.parentId === 599);
if (!frozenParent499 || !frozenParent599) throw new Error('E122 split contract lacks 499/599 parents');
const frozen499Runtime410 = frozenParent499.runtimeParentWinners.find((entry) => entry.zoneId === 410);
const frozen499Runtime420 = frozenParent499.runtimeParentWinners.find((entry) => entry.zoneId === 420);
const frozen499Physical410 = frozenParent499.physicalOrderComparison.winners.find((entry) => entry.zoneId === 410);
const frozen499Physical420 = frozenParent499.physicalOrderComparison.winners.find((entry) => entry.zoneId === 420);
assertEqual('e122.split.499.runtime410Area', frozen499Runtime410?.area, 25_000_000);
assertEqual('e122.split.499.runtime420Absent', frozen499Runtime420, undefined);
assertEqual('e122.split.499.physical420Area', frozen499Physical420?.area, 25_000_000);
assertEqual('e122.split.499.physical410Absent', frozen499Physical410, undefined);
assertEqual('e122.split.499.fallbackArea', frozenParent499.fallbackParent?.area, 275_000_000);
assertJsonEqual(
  'e122.split.599.runtimeWinnerIds',
  frozenParent599.runtimeParentWinners.map((entry) => entry.zoneId),
  EXPECTED_COVERAGE_599_IDS,
);
assertJsonEqual(
  'e122.split.599.runtimeWinnerAreas',
  frozenParent599.runtimeParentWinners.map((entry) => entry.area),
  [25_000_000, 25_000_000, 25_000_000, 25_000_000],
);
assertEqual('e122.split.599.fallback', frozenParent599.fallbackParent, null);
assertEqual(
  'e122.split.physicalOrderNegativeFixture',
  e122SplitResolution.physicalOrderNegativeFixture.runtimeOrderResult,
  410,
);
assertEqual(
  'e122.split.physicalOrderNegativePhysicalFixture',
  e122SplitResolution.physicalOrderNegativeFixture.physicalOrderResult,
  420,
);

assertEqual('e122.evidence.status', e122Evidence.status, 'static-contract-closed-runtime-open');
assertEqual('e122.evidence.staticOnly', e122Evidence.staticOnly, true);
assertEqual('e122.evidence.runtimeClaim', e122Evidence.runtimeClaim, false);
assertJsonEqual(
  'e122.evidence.strings.read_zonedata.sha256',
  e122Evidence.strings.read_zonedata.sha256IncludingNul,
  sqlEvidence.read_zonedata.sha256IncludingNul,
);
assertJsonEqual(
  'e122.evidence.strings.read_zoning_points.sha256',
  e122Evidence.strings.read_zoning_points.sha256IncludingNul,
  sqlEvidence.read_zoning_points.sha256IncludingNul,
);
assertJsonEqual(
  'e122.evidence.strings.read_zone_bounds.sha256',
  e122Evidence.strings.read_zone_bounds.sha256IncludingNul,
  sqlEvidence.read_zone_bounds.sha256IncludingNul,
);
assertJsonEqual(
  'e122.evidence.systemMsgCurrentZone.callSites',
  e122Evidence.directCalls.system_msg_current_zone.map((entry) => entry.site),
  EXPECTED_SYSTEM_MSG_CALL_SITES,
);
for (const [anchorId, anchorValue] of Object.entries(anchorEvidence)) {
  assertJsonEqual(`e122.evidence.anchor.${anchorId}`, e122Evidence.rawAnchors[anchorId], anchorValue);
}
assertJsonEqual(
  'e122.evidence.residualIds',
  e122Evidence.residualResolution.map((entry) => entry.id),
  ['E122-R01', 'E122-R02', 'E122-R03', 'E122-R04', 'E122-R05'],
);

const LIVE_RUNTIME_OBSERVATIONS = Object.freeze({
  reachable: false,
  remoteIdentityObserved: false,
  remoteCommandExecuted: false,
  canonicalBinaryIdentityObservedLive: false,
  activeZoneListObservedLive: false,
  processListObserved: false,
  listenerListObserved: false,
  liveZoneDataQueryObserved: false,
  liveZoningPointQueryObserved: false,
  livePriorityTieOrderObserved: false,
  liveZonestatusObserved: false,
  liveLegacyZoneStatusObserved: false,
  liveTransportExecutionObserved: false,
  liveMotdBroadcastObserved: false,
  liveLogsObserved: false,
  livePacketCaptureObserved: false,
});

const LIVE_QUESTIONS = Object.freeze([
  {
    id: 'E124-L01',
    residualIds: [],
    severity: 'C',
    title: 'SSH 传输与远端身份闭环',
    question: '获批的只读 SSH 探测能否到达目标主机并执行纯只读身份命令？',
    requiredObservation:
      '一次 SSH CLI 连接返回 exit 0，并原样保留身份命令输出、开始/结束 UTC 时间戳、目标主机与传输诊断。',
    acceptanceCriteria: [
      'SSH exit code 为 0，且不是仅传输层成功。',
      '输出包含 SSH_OK、登录用户、主机名、UTC 时间与内核标识。',
      '主机身份与受控历史清单一致，或在差异时显式记录而不静默覆盖。',
      '凭据值、长度与临时 askpass 路径不进入 stdout、日志或产物。',
    ],
    staticContext:
      '唯一一次 E124 探测已以 connection timed out / exit 255 失败；远端命令未执行，不能由历史 SSH 清单代替当前身份。',
    origin: 'E124-SSH-01',
    nextAcceptance: '恢复经授权的只读网络路径后，作为新轮次批准单次探测并满足全部身份/时间/脱敏条件。',
  },
  {
    id: 'E124-L02',
    residualIds: [],
    severity: 'C',
    title: '远端二进制与 zone_list/test 身份一致性',
    question: '当前目标主机上的 zoned 与 zone_list/test 是否与冻结本地副本一致？',
    requiredObservation:
      '只读校验远端 game/newworld/zoned/zoned 的 SHA-1、zone_list/test 的字节/哈希与原始 token，并记录 UTC 时间。',
    acceptanceCriteria: [
      '远端 zoned SHA-1 为 a460eada6b55f606eedebff3fe4522239d943152。',
      'zone_list/test 原始值含 18 个 token（包括 000），过滤后为 effective active17。',
      '若任一哈希或 token 不同，记录差异并阻止把 E122 数据直接外推到该主机。',
    ],
    staticContext:
      '本地 zoned SHA-256 37296c8c… / SHA-1 a460eada…；E92 历史清单曾记录相同 SHA-1，但历史记录不是本轮实时观测。',
    origin: 'E92 frozen inventory; E122 raw pin',
    nextAcceptance: 'SSH 前提成立后执行只读 sha1sum/cat，并将输出哈希绑定到同一时间戳的清单。',
  },
  {
    id: 'E124-L03',
    residualIds: [],
    severity: 'C',
    title: '当前游戏进程与监听端口快照',
    question: '目标主机当前有哪些 zoned/gamed/MySQL 进程与 target ports 监听？',
    requiredObservation:
      '只读采集带 UTC 时间戳的 ps 进程表与 netstat 监听表，完整保留相关 PID、命令行、端口与进程名。',
    acceptanceCriteria: [
      'snapshot 必须包含命令、时间、退出码与原始文本哈希。',
      '明确区分 MySQL/sshd 等基础设施监听与 E92 所列游戏 target ports。',
      '若与 E92 历史快照（gameProcesses=[]、target ports 未监听）不同，记录变化，不推测变化原因。',
    ],
    staticContext:
      'E92 仅提供 2026-12-17T20:05:09Z 的历史快照；E124 未采集任何当前进程或监听表。',
    origin: 'E92 historical snapshot; E124 blocked transport',
    nextAcceptance: 'SSH 前提成立后执行只读 ps/netstat 快照，并按相同 schema 保存原始输出与哈希。',
  },
  {
    id: 'E124-L04',
    residualIds: [],
    severity: 'C',
    title: '实时数据库 ZoneData/ZoningPoint 行数与加载输出',
    question: '实时数据库中的行数、字段与 ORDER BY 返回结果是否与 E122 冻结表一致？',
    requiredObservation:
      '只读 SELECT count、ZoneData 的 ORDER BY ZoneID 查询结果，以及 ZoningPoint 按 source 的 ORDER BY Priority 查询结果。',
    acceptanceCriteria: [
      '记录服务端时间、数据库版本/会话参数、原始查询文本与逐行结果/哈希。',
      '核对 ZoneData=55 行、ZoningPoint=110 行及运行期 ZoneID 升序；任何差异都必须保留。',
      '不得把静态 MYD 物理顺序当作 SQL 返回顺序。',
    ],
    staticContext:
      'E122 已字节级验证 SQL 含 order by ZoneID limit %d 与 ORDER BY Priority LIMIT %d；实时数据库是否仍加载同一数据未验证。',
    origin: 'E122 static SQL/table contract',
    nextAcceptance: 'SSH 与数据库审批前提成立后，仅执行只读 SELECT 并保存完整结果及返回顺序。',
  },
  {
    id: 'E124-L05',
    residualIds: ['E122-R05'],
    severity: 'B',
    title: '8 对同 source / 同 Priority=1 交叠行的实时返回顺序',
    question: '实时 MySQL 对 8 对同 source、同 Priority=1、三维框交叠的 ZoningPoint 行实际按什么顺序返回？',
    requiredObservation:
      '对 source 4/7/101/302/403/400/407 及对应 ZPID（6/9、10/13、17/18、29/30、61/63、64/66、73/75、86/88）记录原始 SELECT 返回顺序。',
    acceptanceCriteria: [
      '逐 source 记录完整返回序列；不能从静态 ZPID 大小推导。',
      '若出现稳定顺序，需有原始输出、查询文本、会话信息与时间戳支持。',
      '若顺序不稳定或未知，保持 E122-R05 开放，并明确 Web 的 (Priority,ZPID) 只是新实现规则。',
    ],
    staticContext:
      'SQL 仅规定 ORDER BY Priority，没有次级键；E122 的纯数据模拟使用 (Priority,ZPID) 仅为确定性复现。',
    origin: 'E122-R05; raw overlap recomputation',
    nextAcceptance: '在获批只读数据库会话中重现查询并保存逐行顺序；在此之前不得宣称真实 tie-break 已闭合。',
  },
  {
    id: 'E124-L06',
    residualIds: ['E122-R01'],
    severity: 'C',
    title: '实时 zonestatus 与 legacy 目标状态',
    question: '当前运行态中 400/403/407 等旧区是否会向 zonestatus 报告 1，从而允许 410 的原始出边命中？',
    requiredObservation:
      '通过获批的只读诊断快照、被动抓包或隔离回放，记录相关 ZoneID 的当前 zonestatus 值与时间。',
    acceptanceCriteria: [
      '至少覆盖 400/403/407/410/420/520/599 与 active17 目标。',
      '记录状态来源（报告包、重置日志或等价可审计观测），而不是仅引用 zone_list/test。',
      '验证目标门确实要求 zonestatus[ToZoneID]==1，并明确 600 项表没有 active17 白名单。',
    ],
    staticContext:
      'E122 已静态确认目标门为 zonestatus[ToZoneID]==1、状态表 600 项且无 active17 白名单；实时值未知。',
    origin: 'E122-R01; status gate anchors',
    nextAcceptance: '在获批运行态环境中采集时间相关状态观测；若旧区未运行/未报 1，则 410 原始出边按静态逻辑失败。',
  },
  {
    id: 'E124-L07',
    residualIds: ['E122-R01', 'E122-R03'],
    severity: 'C',
    title: '410 与 legacy30 的显式传送执行路径',
    question: '在线客户端进入 410 或触发 410↔400/403/407 时，实际命中的行、目标门与结果是什么？',
    requiredObservation:
      '在获批隔离客户端/被动回放中观测 source、触发坐标、匹配 ZPID/Priority、目标 zonestatus、接受或回退结果及位置变化。',
    acceptanceCriteria: [
      '输出必须能关联到具体 ZPID 与时间，不把坐标解析结果替代显式 ZoningPoint 目标。',
      '若目标状态不满足 1，记录继续扫描/回退源区与零 delta 的实际表现。',
      '不声称未测试的其他传送边、票券扣除或冷却行为。',
    ],
    staticContext:
      'E122 确认 410 有 6 条触碰旧区 400/403/407 的原始行，但在 active17 诱导图中孤立；在线执行未验证。',
    origin: 'E122-R01/R03; raw 410 rows',
    nextAcceptance: '在隔离运行态中用授权测试角色/被动回放覆盖 410 与至少一条旧区边，并保存可复核轨迹。',
  },
  {
    id: 'E124-L08',
    residualIds: ['E122-R02'],
    severity: 'C',
    title: 'Motd 存储、入区包与自动网络播报边界',
    question: 'ZoneData Name/Motd 在入区包的 Name 字段之外，是否会自动触发 Motd 播报？',
    requiredObservation:
      '在获批客户端登录并进入选定区域时进行被动抓包，逐包比对 Name、Motd 与 system_msg_current_zone 相关消息。',
    acceptanceCriteria: [
      '记录 ZoneID、进入时间、EnterZone 包字段与所有候选 Motd 系统消息。',
      '区分“ZoneData 中存有 Motd”“包内 Name 来自 row[4]”与“入区自动播报 Motd”。',
      '未观察到不等于不存在；结论限定于测试区域/路径和时间窗口。',
    ],
    staticContext:
      'E122 验证 read_zone_bounds 复制 row[4] Name、send_enter_zone 拷贝该缓冲，system_msg_current_zone 直接调用点只有 3 个 castle 路径；Motd 自动线上播报未证明。',
    origin: 'E122-R02; direct-call census',
    nextAcceptance: '在获批隔离回放中执行一次进入区域的被动抓包，并发布带时间/区域边界的观察报告。',
  },
  {
    id: 'E124-L09',
    residualIds: ['E122-R04'],
    severity: 'C',
    title: 'legacy 区与 420 的运行态/产品策略分类',
    question: '29 个 legacy 候选与 420 是否曾/正在运行，Web 应呈现为可玩节点还是蛰伏元数据？',
    requiredObservation:
      '同时取得运行态证据（进程/日志/状态/回放）与产品层决策记录；两者分开保存。',
    acceptanceCriteria: [
      '运行态事实必须独立于归档 active17 与几何可达性。',
      '若产品选择激活某 legacy/420 ZoneID，应标注为产品策略/派生实现，而非归档部署事实。',
      '未取得运行态与产品决策前，不把静态表存在扩张为可独立游玩。',
    ],
    staticContext:
      'E122 区分了旧区身份、active17、坐标选择与显式传送；当前运行态与 Web 产品策略均未闭合。',
    origin: 'E122-R04',
    nextAcceptance: '先完成 L03/L06/L07 的运行态观测，再记录独立产品决策；本轮不修改共享路线图或 scorecard。',
  },
]);

assertEqual('checklist.itemCount', LIVE_QUESTIONS.length, 9);
check(
  'checklist.uniqueIds',
  new Set(LIVE_QUESTIONS.map((entry) => entry.id)).size === LIVE_QUESTIONS.length,
  `${LIVE_QUESTIONS.length}`,
);
assertJsonEqual(
  'checklist.residualCoverage',
  [...new Set(LIVE_QUESTIONS.flatMap((entry) => entry.residualIds))].sort(),
  ['E122-R01', 'E122-R02', 'E122-R03', 'E122-R04', 'E122-R05'],
);

const liveRuntimeStatus = {
  schema: 'gayax.e124.live-runtime-status.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: ROUND.routes,
  date: ROUND.date,
  status: ROUND.status,
  evidenceGrade: ROUND.evidenceGrade,
  liveEvidenceAvailable: ROUND.liveEvidenceAvailable,
  staticOnly: ROUND.staticOnly,
  runtimeClaim: ROUND.runtimeClaim,
  title: 'E124 live runtime gate is blocked by SSH connection timeout',
  attempt: {
    attemptId: capture.attemptId,
    toolChunkId: capture.toolChunkId,
    attemptCount: capture.attemptCount,
    retryCount: capture.retryCount,
    failClosedAfterFirstAttempt: capture.failClosedAfterFirstAttempt,
    transport: capture.transport,
    target: capture.target,
    credentialHandling: {
      sourceLogicalPath: capture.credentialSource.logicalPath,
      inlineCredentialFound: capture.credentialSource.inlineCredentialFound,
      credentialValueRecorded: capture.credentialSource.credentialValueRecorded,
      credentialLengthRecorded: capture.credentialSource.credentialLengthRecorded,
      readIntoProcessMemoryOnly: capture.credentialSource.readIntoProcessMemoryOnly,
      transientAskpassHelperRemoved: capture.credentialSource.transientAskpassHelperRemoved,
      circulationRisk: capture.credentialSource.circulationRisk,
    },
    run: {
      ...capture.run,
      toolWallTimeSeconds: capture.toolWallTimeSeconds,
    },
    diagnostic: {
      bytes: diagnosticBuffer.length,
      sha256: sha256(diagnosticBuffer),
      text: capture.output.text,
    },
  },
  observations: LIVE_RUNTIME_OBSERVATIONS,
  blockers: [
    {
      id: 'E124-B01',
      code: 'SSH_CONNECT_TIMEOUT',
      stage: 'transport',
      status: 'blocked',
      summary: 'SSH CLI could not connect to 192.168.150.128:22 within ConnectTimeout=8.',
      detail: capture.output.text.trim(),
      consequence:
        'The remote identity command never executed; no live host identity, process, listener, database, zonestatus, log, transport, or packet observation exists in E124.',
    },
  ],
  proven: [
    {
      id: 'E124-P01',
      claim:
        'Exactly one SSH CLI probe was attempted, retryCount=0, sshExitCode=255, result=connection-timeout, remoteCommandExecuted=false.',
      evidence: `${captureRelativePath}#E124-SSH-01`,
      evidenceClass: 'captured external CLI observation',
      liveRuntimeClaim: false,
    },
    {
      id: 'E124-P02',
      claim:
        'The E122 static dependencies and raw ZoneData/ZoningPoint inputs were independently pinned and recomputed without network, SSH, DB, process, listener, log, or GUI access.',
      evidence: 'evidence.json#staticRecomputation',
      evidenceClass: 'static byte/data verification',
      liveRuntimeClaim: false,
    },
  ],
  unproven: [
    'Current SSH reachability, current remote hostname, and current operating-system identity.',
    'Current remote zoned binary, zone_list/test bytes, running processes, and listening ports.',
    'Live MySQL availability, schema, 55/110 row counts, and live query return order.',
    'Actual live order for the eight same-source Priority=1 overlapping ZoningPoint pairs.',
    'Current zonestatus values, including whether legacy 400/403/407 report status 1.',
    'Live 410 and legacy transport execution, target-gate acceptance or fallback, and position deltas.',
    'Automatic per-entry Motd wire broadcast.',
    'Whether legacy30 or 420 currently runs or should be selectable in Web.',
  ],
  origin: {
    probeObservation: {
      path: captureRelativePath,
      bytes: captureBuffer.length,
      sha256: captureDigest,
      source: capture.captureSource,
    },
    staticDependency: {
      evidenceId: 'E122',
      evidencePath: INPUT_SPECS.e122Evidence.logicalPath,
      evidenceSha256: INPUT_SPECS.e122Evidence.sha256,
      manifestSha256: INPUT_SPECS.e122Manifest.sha256,
      rawRecomputation: 'E124 independently reparsed the frozen raw FRM/MYD/ELF inputs.',
    },
    historicalOnly: [
      {
        path: INPUT_SPECS.e92RemoteInventory.logicalPath,
        snapshotAtUtc: e92Inventory.snapshotAtUtc,
        sha256: INPUT_SPECS.e92RemoteInventory.sha256,
      },
      {
        path: INPUT_SPECS.e93OpsContract.logicalPath,
        snapshotAtUtc: e93OpsContract.provenance.sourceSnapshot,
        sha256: INPUT_SPECS.e93OpsContract.sha256,
      },
    ],
  },
  nextAcceptance: {
    gateId: 'E124-A01',
    currentStatus: 'blocked',
    condition:
      'An authorized new round must first satisfy E124-L01 SSH reachability and then collect the read-only observations in E124-L02 through E124-L09 with UTC timestamps and raw fingerprints.',
    failClosedRule:
      'Until every accepted gate has live evidence, keep status=blocked, evidenceGrade=D, liveEvidenceAvailable=false, staticOnly=true, runtimeClaim=false.',
    requiredChecklistIds: LIVE_QUESTIONS.map((entry) => entry.id),
  },
  checklistReference: `${outputDirectoryRelative}/zone-runtime-checklist.json`,
  readonlyBoundary: READONLY_BOUNDARY,
};

const knownStaticFacts = {
  schema: 'gayax.e124.known-static-facts.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: ROUND.routes,
  date: ROUND.date,
  status: ROUND.status,
  evidenceGrade: ROUND.evidenceGrade,
  liveEvidenceAvailable: ROUND.liveEvidenceAvailable,
  staticOnly: ROUND.staticOnly,
  runtimeClaim: ROUND.runtimeClaim,
  staticVerificationStatus: 'verified',
  title: 'E124 preserved static facts and explicit static-only limits',
  facts: [
    {
      id: 'E124-F01',
      grade: 'A',
      claim:
        'The recovered zoned SQL explicitly orders ZoneData by ZoneID and ZoningPoint by Priority without a secondary tie-break key.',
      evidence: ['sql.read_zonedata', 'sql.read_zoning_points', 'anchor.zoning.targetStatusMustBe1'],
      staticRecomputation:
        'Raw ELF SQL bytes and function spans were rehashed; normalized queries match E122.',
      runtimeClaim: false,
    },
    {
      id: 'E124-F02',
      grade: 'A',
      claim:
        'ZoneData has 55 rows; runtime ascending order is 3,4,5,6,7,8,99,100..104,120..122,131,199..205,220..222,299..304,320..322,399..410,420,499..503,520,599.',
      evidence: ['zoneData.runtimeOrder', 'zoneData.coreBoundsAndTypes'],
      staticRecomputation:
        'Raw FRM/MYD decoding equals hardcoded expectations and frozen E122 rows.',
      runtimeClaim: false,
    },
    {
      id: 'E124-F03',
      grade: 'A',
      claim: 'Physical MYD order differs from SQL runtime order; 420 is physically earlier than 410, while 410 precedes 420 at runtime.',
      evidence: ['zoneData.physicalOrder', 'coordinate.runtime499.witness', 'coordinate.physical499.witness'],
      staticRecomputation:
        'Runtime order resolves (12500,27500) inside 499 to 410; physical-order negative fixture resolves it to 420.',
      runtimeClaim: false,
    },
    {
      id: 'E124-F04',
      grade: 'A',
      claim:
        'The raw zone_list/test ZONES value contains 18 tokens including leading 000; filtering the established placeholder yields effective active17.',
      evidence: ['activeZoneList.rawTokens', 'activeZoneList.effectiveIds', 'historical.e93.zoneTokens'],
      staticRecomputation:
        'Raw file, E93 frozen rawValue, and E122 active list agree; this is archived configuration, not proof of current process state.',
      runtimeClaim: false,
    },
    {
      id: 'E124-F05',
      grade: 'A',
      claim:
        'Eight same-source, Priority=1, 3D-overlapping ZoningPoint pairs exist; SQL establishes no ordering between pair members.',
      evidence: ['zoningPoint.sameSourceSamePriorityOverlaps'],
      staticRecomputation:
        'All 110 raw ZoningPoint rows were reparsed and compared field-by-field to archive JSON and E122; inclusive 3D overlap detection returns the same 8 pairs.',
      runtimeClaim: false,
    },
    {
      id: 'E124-F06',
      grade: 'A',
      claim:
        'E122 local simulations sort same-priority rows by (Priority,ZPID) only for deterministic reproduction; this is not a SQL or live-MySQL tie-break fact.',
      evidence: ['e122.zoningPoint.orderByTieBreak.declaresNoSecondaryKey', 'zoningPoint.sameSourceSamePriorityOverlaps'],
      staticRecomputation:
        'The SQL text contains only ORDER BY Priority; E122 runtimeLoading.orderByTieBreak explicitly says no secondary key.',
      runtimeClaim: false,
    },
    {
      id: 'E124-F07',
      grade: 'A',
      claim:
        'get_zoning_dest_zoneid checks zonestatus[ToZoneID]==1 against a 600-entry status array with no active17 whitelist.',
      evidence: [
        'anchor.zoning.statusArray',
        'anchor.zoning.targetStatusMustBe1',
        'anchor.status.reset.limit599',
        'anchor.status.zoneStatus.limit599',
      ],
      staticRecomputation:
        'Raw instruction anchors and function hashes were verified; E122 status/destination fields match.',
      runtimeClaim: false,
    },
    {
      id: 'E124-F08',
      grade: 'A',
      claim:
        'The 599 parent bounds are fully covered by 500..503 for coordinate fallback; no positive area falls back to 599.',
      evidence: ['coordinate.599.coverageArea', 'coordinate.599.seamAlignment', 'coordinate.599.samples'],
      staticRecomputation:
        'Raw bounds 500..503 tile [-20000,-10000]x[-2000,8000] exactly (4 x 25M area); E122 split winners match.',
      runtimeClaim: false,
    },
    {
      id: 'E124-F09',
      grade: 'A',
      claim:
        'Direct system_msg_current_zone call sites in .text are only 0x080624fd, 0x0812e74f, and 0x0812f015 (castle paths).',
      evidence: ['binary.systemMsgCurrentZone.callSites', 'e122.evidence.systemMsgCurrentZone.callSites'],
      staticRecomputation:
        'The full .text section was hashed and scanned for direct relative call encodings to 0x080de1cc.',
      runtimeClaim: false,
    },
    {
      id: 'E124-F10',
      grade: 'B',
      claim:
        'ZoneData stores Motd and read_zone_bounds queries Name/Motd, but read_zone_bounds copies row[4] Name to the global name buffer; automatic Motd wire broadcast is not proven.',
      evidence: [
        'sql.read_zone_bounds',
        'anchor.bounds.strncpyLen480',
        'anchor.bounds.nameRow4',
        'anchor.bounds.globalNameDest',
        'anchor.enter.globalNameSource',
      ],
      staticRecomputation:
        'Raw query/anchor bytes and function hashes verify the static boundary; no live Motd capture exists.',
      runtimeClaim: false,
    },
  ],
  correctionsAndNonClaims: [
    'Do not use physical MYD order as runtime SQL order; 410 precedes 420 at runtime.',
    'Do not treat (Priority,ZPID) as a SQL tie-break; it is an E122 deterministic simulation convention only.',
    'Do not treat raw active18 tokens as 18 effective active zones; 000 is filtered to effective active17.',
    'Do not treat static ZoneData membership, active17 membership, or client flags as proof of current runtime activation.',
    'Do not promote stored Motd or row[4] Name copy into proven automatic Motd wire broadcast.',
  ],
  staticOnlyCaveat:
    'All facts above are byte/data-anchored static findings or pure-data coordinate checks. They are not observations from a running server, database, client, or packet capture.',
  proven: [
    'E124 raw inputs, E122 dependencies, function spans, SQL bytes, anchors, FRM/MYD rows, overlap pairs, and coordinate coverage agree with the hardcoded static expectations.',
    'The single E124 transport probe failed at SSH connection with exit 255 and time out; no remote command executed.',
  ],
  unproven: [
    'Current host reachability and identity.',
    'Current process, listener, binary, config, database, zonestatus, transport, Motd-broadcast, and product-policy runtime states.',
  ],
  origin: {
    staticEvidence: 'E122 frozen outputs plus independent E124 raw recomputation.',
    observationBoundary: 'No runtime observation is available for E124.',
    probeCapture: captureArtifact,
  },
  nextAcceptance: {
    checklistReference: `${outputDirectoryRelative}/zone-runtime-checklist.json`,
    requiredFirstGate: 'E124-L01',
    rule: 'Use these facts only as acceptance hypotheses for an approved live round; never cite them as live runtime proof.',
  },
  readonlyBoundary: READONLY_BOUNDARY,
};

const zoneRuntimeChecklist = {
  schema: 'gayax.e124.zone-runtime-checklist.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: ROUND.routes,
  date: ROUND.date,
  status: ROUND.status,
  evidenceGrade: ROUND.evidenceGrade,
  liveEvidenceAvailable: ROUND.liveEvidenceAvailable,
  staticOnly: ROUND.staticOnly,
  runtimeClaim: ROUND.runtimeClaim,
  title: 'E124 runtime acceptance checklist (blocked, fail-closed)',
  executionProtocol: {
    transport: 'approved read-only SSH CLI only',
    credentials:
      'Use the protected bundled operations source through process memory and a transient helper; never record the value or length in artifacts.',
    defaultBehaviorOnTransportFailure:
      'Fail closed after the approved attempt, preserve stderr/stdout diagnostic bytes/hash, and do not infer remote state.',
    requiredMetadata: [
      'UTC start/end timestamps',
      'exact command and CLI options',
      'exit codes',
      'raw output byte length and SHA-256',
      'target identity and historical-vs-live separation',
    ],
    forbidden: [
      'silent retries or alternate hosts',
      'writes, restarts, DB updates, or service mutations',
      'recording credential values or lengths',
      'treating historical E92/E93 or static E122 data as current runtime evidence',
    ],
  },
  acceptanceSummary: {
    total: LIVE_QUESTIONS.length,
    passed: 0,
    blocked: LIVE_QUESTIONS.length,
    failed: 0,
    allBlockedBy: 'E124-B01',
    liveEvidenceAvailable: false,
    runtimeClaim: false,
  },
  items: LIVE_QUESTIONS.map((entry) => ({
    ...entry,
    currentStatus: entry.id === 'E124-L01' ? 'blocked' : 'blocked-by-precondition',
    blockedBy: 'E124-B01',
    liveEvidenceAvailable: false,
    runtimeClaim: false,
  })),
  proven: [
    'The checklist maps every E122 residual E122-R01 through E122-R05 to an explicit live acceptance item.',
    'No checklist item has live evidence; all nine are blocked by the SSH transport gate.',
  ],
  unproven: LIVE_RUNTIME_OBSERVATIONS,
  origin: {
    residuals: ['E122-R01', 'E122-R02', 'E122-R03', 'E122-R04', 'E122-R05'],
    prerequisiteObservation: `${captureRelativePath}#E124-SSH-01`,
    staticContext: `${outputDirectoryRelative}/known-static-facts.json`,
  },
  nextAcceptance: {
    gateId: 'E124-A01',
    entryCondition: 'A new approved round reaches E124-L01 with SSH exit 0 and verified remote identity.',
    completionRule:
      'Only accept each item when its exact required observation and acceptance criteria are met; preserve partial/blocked status otherwise.',
    requiredItemOrder: LIVE_QUESTIONS.map((entry) => entry.id),
  },
  readonlyBoundary: READONLY_BOUNDARY,
};

const evidenceBullets = {
  probeFacts: [
    'E124-SSH-01 attempted exactly one read-only SSH CLI identity probe against root@192.168.150.128:22; no retry or alternate host was used.',
    'SSH exited 255 after 8,102 ms with diagnostic "ssh: connect to host 192.168.150.128 port 22: Connection timed out\\r\\n" (68 bytes, SHA-256 a193127d…).',
    'remoteCommandExecuted=false; no remote identity, process, listener, database, zonestatus, log, transport, or packet observation was collected.',
  ],
  staticFacts: knownStaticFacts.facts.map((entry) => `${entry.id}: ${entry.claim}`),
};

assertJsonEqual('output.names', [...OUTPUT_NAMES].sort(), EXPECTED_OUTPUT_NAMES);
assertEqual(
  'output.captureRegeneratesFrozenBytes',
  Buffer.from(captureText, 'utf8').equals(captureBuffer),
  true,
);

const beforeEvidenceAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  uniqueIds: assertionIds.size,
};
if (beforeEvidenceAssertionSummary.failed !== 0) {
  throw new Error(`assertions failed: ${JSON.stringify(assertions.filter((entry) => !entry.pass))}`);
}

const counts = Object.freeze({
  inputArtifacts: Object.keys(inputArtifacts).length,
  captureArtifacts: 1,
  sshAttempts: 1,
  sshRetries: 0,
  remoteCommandsExecuted: 0,
  zoneDataRows: 55,
  zoningPointRows: 110,
  active17: 17,
  samePriorityOverlapPairs: 8,
  activeDirectedZoningRows: 34,
  checklistItems: LIVE_QUESTIONS.length,
  blockedChecklistItems: LIVE_QUESTIONS.length,
  passedChecklistItems: 0,
  liveEvidenceAvailable: false,
});

const evidence = {
  schema: 'gayax.e124.zone-runtime-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: ROUND.routes,
  date: ROUND.date,
  status: ROUND.status,
  evidenceGrade: ROUND.evidenceGrade,
  liveEvidenceAvailable: ROUND.liveEvidenceAvailable,
  staticOnly: ROUND.staticOnly,
  runtimeClaim: ROUND.runtimeClaim,
  title: 'E124 Zone runtime SSH read-only gate blocked; E122 static evidence pinned and independently recomputed',
  scope: [
    'Attempt one approved read-only SSH CLI probe and fail closed on transport failure.',
    'Independently pin and recompute E122 static ZoneData, ZoningPoint, SQL, and call-site evidence.',
    'Publish explicit blocked runtime acceptance checklist without extrapolating static facts to live behavior.',
  ],
  summary: {
    conclusion:
      'Runtime evidence is unavailable because the sole SSH probe timed out before remote command execution. E122 static findings remain statically verified only.',
    proposedStatus: 'blocked',
    evidenceGrade: 'D',
    staticEvidenceStatus: 'verified-static-only',
    liveRuntimeStatus: 'blocked-ssh-connect-timeout',
    counts,
  },
  proven: [
    ...evidenceBullets.probeFacts,
    'Raw zoned SQL strings, function spans, anchors, ZoneData FRM/MYD, ZoningPoint FRM/MYD, active zone list, and coordinate fixtures match hardcoded expectations and pinned E122 outputs.',
    'E122 remains staticOnly=true and runtimeClaim=false; E124 does not promote any static or historical item to a live observation.',
  ],
  unproven: [
    'Live SSH reachability and remote identity.',
    'Live binary/config identity, processes, listeners, logs, and packet capture.',
    'Live MySQL ZoneData/ZoningPoint queries and live same-Priority tie order.',
    'Live zonestatus, legacy 400/403/407 status, 410 transport execution, and target-gate outcomes.',
    'Automatic Motd wire broadcast and current legacy30/420 runtime/product policy.',
  ],
  origin: {
    evidencePackage: 'E124 deterministic verifier',
    probeCapture: captureArtifact,
    staticPrimary: {
      evidenceId: 'E122',
      evidence: inputArtifacts.e122Evidence,
      manifest: inputArtifacts.e122Manifest,
      splitResolution: inputArtifacts.e122SplitResolution,
      zoneData: inputArtifacts.e122ZoneData,
      statusZoningPoint: inputArtifacts.e122StatusZoningPoint,
      runtimeFlags: inputArtifacts.e122RuntimeFlags,
      verifier: inputArtifacts.e122Script,
    },
    rawInputsReparsed: Object.fromEntries(
      [
        'zoned',
        'zoneDataFrm',
        'zoneDataMyd',
        'zoningPointFrm',
        'zoningPointMyd',
        'content',
        'zoningPointsJson',
        'activeZoneList',
      ].map((key) => [key, inputArtifacts[key]]),
    ),
    historicalContext: {
      e92: inputArtifacts.e92RemoteInventory,
      e93: inputArtifacts.e93OpsContract,
      currentRuntimeClaim: false,
    },
    credentialBoundary: {
      logicalPath: capture.credentialSource.logicalPath,
      inlineCredentialFound: capture.credentialSource.inlineCredentialFound,
      credentialValueRecorded: capture.credentialSource.credentialValueRecorded,
      credentialLengthRecorded: capture.credentialSource.credentialLengthRecorded,
      readIntoProcessMemoryOnly: capture.credentialSource.readIntoProcessMemoryOnly,
      transientAskpassHelperRemoved: capture.credentialSource.transientAskpassHelperRemoved,
    },
  },
  nextAcceptance: {
    gateId: 'E124-A01',
    currentStatus: 'blocked',
    prerequisites: [
      'Authorized new round approved for a read-only probe.',
      'SSH transport reaches the target and remoteCommandExecuted becomes true.',
      'UTC time correlation and raw output fingerprints remain attached to every subsequent observation.',
    ],
    requiredItemIds: LIVE_QUESTIONS.map((entry) => entry.id),
    promotedClaimRule:
      'No runtimeClaim is allowed until all required item acceptance criteria are met and independently read back.',
    checklistReference: `${outputDirectoryRelative}/zone-runtime-checklist.json`,
  },
  evidenceLayers: {
    A: 'Pinned raw inputs, independently recomputed FRM/MYD rows, exact ELF SQL/function/span/anchor hashes, direct-call census, hardcoded expectation cross-checks, and frozen E122 cross-checks.',
    B: 'Static interpretation boundaries such as Name-vs-Motd copy semantics and deterministic coordinate fixtures; no live behavior.',
    C: 'Unobserved live reachability, process/listener state, database order, zonestatus, portal execution, Motd wire behavior, and product policy.',
    D: 'Blocked live gate: the single approved SSH transport probe timed out with exit 255 before executing the remote command.',
  },
  staticRecomputation: {
    rawInputPinsVerified: true,
    e122DependencyPinsVerified: true,
    capturePinVerified: true,
    binary: {
      elf: {
        imageBase: hex(ZONED_IMAGE_BASE),
        textFileOffset: textSection.fileOffset,
        textAddress: hex(textSection.address),
        textSize: textSection.size,
        textSha256: sha256(
          zoned.subarray(textSection.fileOffset, textSection.fileOffset + textSection.size),
        ),
      },
      functions: functionEvidence,
      sql: sqlEvidence,
      anchors: anchorEvidence,
      systemMsgCurrentZoneCalls: systemMsgCalls,
    },
    tables: {
      zoneData: {
        recordLength: zoneDataTable.recordLength,
        physicalRows: rawZoneRows.length,
        uniqueIds: new Set(rawRuntimeOrder).size,
        physicalOrderMatchesHardcoded: JSON.stringify(rawPhysicalOrder) === JSON.stringify(EXPECTED_PHYSICAL_ORDER),
        runtimeOrderMatchesHardcoded: JSON.stringify(rawRuntimeOrder) === JSON.stringify(EXPECTED_RUNTIME_ORDER),
        boundsAndTypeMatchesHardcoded: JSON.stringify(rawZoneCore) === JSON.stringify(EXPECTED_ZONE_DATA_CORE),
        motdIds: rawMotdIds,
        activeZoneRawTokens: activeZoneTokens,
        effectiveActiveZoneIds: activeZoneIds,
      },
      zoningPoint: {
        recordLength: zoningPointTable.recordLength,
        physicalRows: rawZoningRows.length,
        uniqueZpids: new Set(rawZoningRows.map((row) => row.ZPID)).size,
        rawRowsEqualE122: JSON.stringify(rawZoningCore) === JSON.stringify(frozenZoningCoreRows),
        sameSourceSamePriorityOverlaps,
        activeDirectedRows: rawActiveDirectedRows,
        old5SourceRows: rawOld5SourceRows,
        legacy30BothEndpointRows: rawLegacy30BothRows,
        rowsTouching410: rawRowsTouching410,
        priority2Rows: rawPriority2Rows,
        ticketRows: rawTicketRows,
      },
      coordinateChecks: {
        runtimeOrder499Witness: runtime499Witness,
        physicalOrder499Witness: physical499Witness,
        coverage599: {
          parentBounds: {
            minX: parent599.x_min,
            minY: parent599.y_min,
            maxX: parent599.x_max,
            maxY: parent599.y_max,
          },
          coveringZoneIds: EXPECTED_COVERAGE_599_IDS,
          coveredArea: coverage599Area,
          parentArea: (parent599.x_max - parent599.x_min) * (parent599.y_max - parent599.y_min),
          fullyCovered: coverage599Area === (parent599.x_max - parent599.x_min) * (parent599.y_max - parent599.y_min),
        },
      },
    },
    normalizationCorrections: [
      'Physical MYD order is not runtime order; SQL ORDER BY ZoneID places 410 before 420.',
      'The 18 raw zone_list/test tokens include 000 and reduce to effective active17.',
      'Local deterministic (Priority,ZPID) simulation is not an SQL tie-break; eight Priority=1 overlap pairs remain live-order questions.',
      '599 is fully covered by 500..503 for coordinate fallback and therefore has zero fallback area.',
      'Stored Motd and row[4] Name copy do not prove automatic Motd wire broadcast.',
    ],
  },
  runtimeAttempt: {
    artifact: captureArtifact,
    attemptId: capture.attemptId,
    status: 'blocked',
    sshExitCode: capture.run.sshExitCode,
    durationMilliseconds: capture.run.durationMilliseconds,
    diagnostic: {
      bytes: diagnosticBuffer.length,
      sha256: sha256(diagnosticBuffer),
      text: capture.output.text,
    },
    remoteCommandExecuted: false,
    observations: LIVE_RUNTIME_OBSERVATIONS,
    blockers: liveRuntimeStatus.blockers,
  },
  checklist: {
    artifact: {
      path: `${outputDirectoryRelative}/zone-runtime-checklist.json`,
      schema: zoneRuntimeChecklist.schema,
    },
    summary: zoneRuntimeChecklist.acceptanceSummary,
    mappedResiduals: ['E122-R01', 'E122-R02', 'E122-R03', 'E122-R04', 'E122-R05'],
    itemIds: LIVE_QUESTIONS.map((entry) => entry.id),
  },
  knownStaticFacts: {
    artifact: {
      path: `${outputDirectoryRelative}/known-static-facts.json`,
      schema: knownStaticFacts.schema,
    },
    factIds: knownStaticFacts.facts.map((entry) => entry.id),
    staticOnly: true,
    runtimeClaim: false,
  },
  historicalContext: {
    e92: {
      snapshotAtUtc: e92Inventory.snapshotAtUtc,
      hostname: e92Inventory.host.hostname,
      address: e92Inventory.host.address,
      gameProcesses: e92Inventory.gameProcesses.length,
      targetPortsObservedListening: e92Inventory.targetPorts.observedListening.length,
      currentEvidence: false,
    },
    e93: {
      sourceSnapshot: e93OpsContract.provenance.sourceSnapshot,
      rawZoneTokenCount: e93OpsContract.zoneList.zoneCount,
      credentialsStored: e93OpsContract.provenance.credentialsStored,
      currentEvidence: false,
    },
  },
  readonlyBoundary: READONLY_BOUNDARY,
  assertions,
  assertionSummary: {
    total: beforeEvidenceAssertionSummary.total,
    passed: beforeEvidenceAssertionSummary.passed,
    failed: beforeEvidenceAssertionSummary.failed,
    uniqueIds: beforeEvidenceAssertionSummary.uniqueIds,
    counts,
  },
};

const liveRuntimeStatusText = stableJson(liveRuntimeStatus);
const zoneRuntimeChecklistText = stableJson(zoneRuntimeChecklist);
const knownStaticFactsText = stableJson(knownStaticFacts);
const evidenceText = stableJson(evidence);

function textManifest(relativePath, text) {
  const buffer = Buffer.from(text, 'utf8');
  return { path: relativePath, bytes: buffer.length, sha256: sha256(buffer) };
}

const scriptText = fs.readFileSync(scriptPath, 'utf8');
const scriptManifest = textManifest(scriptRelativePath, scriptText);
const captureManifest = textManifest(captureRelativePath, captureText);
const liveRuntimeStatusManifest = textManifest(
  `${outputDirectoryRelative}/live-runtime-status.json`,
  liveRuntimeStatusText,
);
const zoneRuntimeChecklistManifest = textManifest(
  `${outputDirectoryRelative}/zone-runtime-checklist.json`,
  zoneRuntimeChecklistText,
);
const knownStaticFactsManifest = textManifest(
  `${outputDirectoryRelative}/known-static-facts.json`,
  knownStaticFactsText,
);
const evidenceManifest = textManifest(`${outputDirectoryRelative}/evidence.json`, evidenceText);

const manifest = {
  schema: 'gayax.e124.zone-runtime-evidence-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e124-zone-runtime-evidence-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: ROUND.routes,
  date: ROUND.date,
  status: ROUND.status,
  evidenceGrade: ROUND.evidenceGrade,
  liveEvidenceAvailable: ROUND.liveEvidenceAvailable,
  staticOnly: ROUND.staticOnly,
  runtimeClaim: ROUND.runtimeClaim,
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  capture: captureManifest,
  inputs: inputArtifacts,
  outputs: {
    sshProbeCapture: captureManifest,
    liveRuntimeStatus: liveRuntimeStatusManifest,
    zoneRuntimeChecklist: zoneRuntimeChecklistManifest,
    knownStaticFacts: knownStaticFactsManifest,
    evidence: evidenceManifest,
  },
  expectedFiles: EXPECTED_OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  hashScope: {
    manifestIncludes: ['script', 'capture', 'allInputs', 'allNonManifestOutputs'],
    manifestExcludes: ['manifest.json'],
    evidenceExcludes: ['evidence.json', 'manifest.json'],
  },
  readbackContract: {
    deterministic: true,
    byteExact: true,
    checkedFileCount: EXPECTED_OUTPUT_NAMES.length,
    manifestIncludesSelf: false,
    captureIncludedAsOutput: true,
    unexpectedTopLevelEntriesForbidden: true,
    symbolicLinksRejected: true,
    evidenceExcludesSelfAndManifestHashes: true,
  },
  readonlyBoundary: READONLY_BOUNDARY,
};
const manifestText = stableJson(manifest);

const outputTexts = {
  'evidence.json': evidenceText,
  'known-static-facts.json': knownStaticFactsText,
  'live-runtime-status.json': liveRuntimeStatusText,
  'manifest.json': manifestText,
  'ssh-probe-capture.json': captureText,
  'zone-runtime-checklist.json': zoneRuntimeChecklistText,
};
const actualOutputNames = Object.keys(outputTexts).sort();
if (JSON.stringify(actualOutputNames) !== JSON.stringify(EXPECTED_OUTPUT_NAMES)) {
  throw new Error(`actual output names differ: ${JSON.stringify(actualOutputNames)}`);
}
const serializedOutputs = Object.fromEntries(
  actualOutputNames.map((fileName) => {
    const buffer = Buffer.from(outputTexts[fileName], 'utf8');
    return [fileName, { buffer, bytes: buffer.length, sha256: sha256(buffer) }];
  }),
);
if (!serializedOutputs['ssh-probe-capture.json'].buffer.equals(captureBuffer)) {
  throw new Error('serialized capture bytes differ from the frozen capture input');
}

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  assertSafeOutputDirectory();
  for (const fileName of actualOutputNames) {
    const targetPath = path.join(outputDirectory, fileName);
    if (fs.existsSync(targetPath)) {
      const targetStat = fs.lstatSync(targetPath);
      if (targetStat.isSymbolicLink() || !targetStat.isFile()) {
        throw new Error(`refusing to overwrite non-regular output entry: ${targetPath}`);
      }
    }
    fs.writeFileSync(targetPath, serializedOutputs[fileName].buffer);
  }
}

const entriesAfterWrite = assertSafeOutputDirectory();
const readbackMismatches = [];
for (const fileName of actualOutputNames) {
  const targetPath = path.join(outputDirectory, fileName);
  if (!fs.existsSync(targetPath)) {
    readbackMismatches.push({ fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = serializedOutputs[fileName].buffer;
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      fileName,
      reason: onDisk.length !== expected.length ? 'length-mismatch' : 'byte-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}
const unexpectedEntries = entriesAfterWrite.filter(
  (entryName) => !actualOutputNames.includes(entryName),
);

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
if (
  finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
) {
  throw new Error(`assertion summary failed: ${stableJson(finalAssertionSummary)}`);
}
if (readbackMismatches.length !== 0) {
  throw new Error(`readback mismatches: ${stableJson(readbackMismatches)}`);
}
if (unexpectedEntries.length !== 0) {
  throw new Error(`unexpected output entries: ${stableJson(unexpectedEntries)}`);
}

const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  evidenceGrade: ROUND.evidenceGrade,
  liveEvidenceAvailable: ROUND.liveEvidenceAvailable,
  staticOnly: ROUND.staticOnly,
  runtimeClaim: ROUND.runtimeClaim,
  assertions: finalAssertionSummary,
  readback: {
    checked: actualOutputNames.length,
    matched: actualOutputNames.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
    symbolicLinksRejected: true,
  },
  outputs: {
    script: scriptManifest,
    ...Object.fromEntries(
      actualOutputNames.map((fileName) => [
        fileName,
        {
          bytes: serializedOutputs[fileName].bytes,
          sha256: serializedOutputs[fileName].sha256,
        },
      ]),
    ),
  },
  counts,
};

process.stdout.write(`${stableJson(report)}`);
