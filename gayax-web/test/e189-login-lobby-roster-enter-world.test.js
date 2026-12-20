import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  CONTENT_OUTPUT_NAMES,
  CURRENT_SOURCE_PINS,
  DEFAULT_OUTPUT_DIRECTORY,
  E189_ACCEPTANCE_COMMANDS,
  E189_DEPENDENCY_ORDER,
  E189_IMPLEMENTATION_REQUIREMENTS,
  E189_PROHIBITED_CLAIMS,
  E189_RESIDUALS,
  E189Error,
  GENERATED_AT,
  INPUT_PINS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  PRIMARY_INPUT_PINS,
  PROTOCOL_BOUNDARY_GAPS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  buildCreateCharacterVector,
  buildDeleteCharacterVector,
  buildLoginValidationVector,
  buildServerResponseHeaderVector,
  canonicalize,
  hex16,
  hex32,
  inspectOutputDirectory,
  lineCount,
  md5,
  modelDeleteResponse,
  modelDeleteServerFlow,
  modelLoginResponse,
  modelRosterNameBranch,
  rejectUnsafeOutputShape,
  resolvePinnedPath,
  sha256,
  stableJson,
  verifyArtifactInvariants,
  verifyExpectedOutputs,
  verifyManifestDocument,
  verifyPinnedFiles,
  writeArtifactsAtomically,
} from '../scripts/verify-e189-login-lobby-roster-enter-world.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e189-login-lobby-roster-enter-world.mjs',
);
const testPath = fileURLToPath(import.meta.url);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));

function bufferIdentity(buffer) {
  const text = buffer.toString('utf8');
  return {
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function fileIdentity(filePath) {
  return bufferIdentity(fs.readFileSync(filePath));
}

function outputIdentities(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fileIdentity(path.join(directory, name)),
    ]),
  );
}

function outputBuffers(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fs.readFileSync(path.join(directory, name)),
    ]),
  );
}

function runCli(
  args,
  outputDirectory,
  { useEnvironment = true } = {},
) {
  const env = { ...process.env };
  if (useEnvironment) {
    env.GAYAX_E189_OUTPUT_DIR = outputDirectory;
  } else {
    delete env.GAYAX_E189_OUTPUT_DIR;
  }
  return spawnSync(process.execPath, [verifierPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
}

function assertCliFailure(result, code) {
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, new RegExp(`E189Error: ${code}`, 'u'));
}

function parseStdout(result) {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  return JSON.parse(result.stdout);
}

function copyOutput(name) {
  const target = path.join(temporaryRoot, name);
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  return target;
}

function workspaceSiblingNoise(directory) {
  const parent = path.dirname(directory);
  const baseName = path.basename(directory);
  return fs.readdirSync(parent).filter((entry) => (
    entry.startsWith('.gayax-e189-stage-')
    || entry.startsWith(`${baseName}.gayax-e189-backup-`)
  ));
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    try {
      fs.rmdirSync(linkPath);
    } catch {
      fs.rmSync(linkPath, { recursive: false, force: true });
    }
  }
}

function cloneDocument(name) {
  return structuredClone(baselineArtifacts.contentDocuments[name]);
}

function copyPinnedFixture(rootDirectory) {
  for (const pin of INPUT_PINS) {
    const destination = path.join(
      rootDirectory,
      ...pin.path.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(
      path.join(repoRoot, ...pin.path.split('/')),
      destination,
    );
  }
  const manifestPath = path.join(
    rootDirectory,
    'gayax-web',
    'imports',
    'gayax-character-assets.json',
  );
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const playerModels = manifest.models.filter(
    (row) => row.category === 'player',
  );
  assert.equal(playerModels.length, 22);
  assert.equal(manifest.faces.textures.length, 39);
  const relativePaths = new Set();
  for (const model of playerModels) {
    relativePaths.add(model.path);
    relativePaths.add(model.source.nifPath);
  }
  for (const texture of manifest.faces.textures) {
    relativePaths.add(texture.path);
  }
  assert.equal(relativePaths.size, 83);
  for (const relativePath of relativePaths) {
    const destination = path.join(
      rootDirectory,
      'gayax-web',
      ...relativePath.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(
      path.join(repoRoot, 'gayax-web', ...relativePath.split('/')),
      destination,
    );
  }
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let baselineRun;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e189-test-'),
  );
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  baselineArtifacts = buildArtifacts({ rootDirectory: repoRoot });
  baselineRun = runCli(['--write'], baselineDirectory);
  assert.equal(baselineRun.status, 0, baselineRun.stderr);
  baselineHashes = outputIdentities(baselineDirectory);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e189-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E189 serialization, metadata, 29 primary pins and 15 source pins stay exact', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(md5(''), 'd41d8cd98f00b204e9800998ecf8427e');
  assert.equal(hex16(0x0033), '0x0033');
  assert.equal(hex32(0x004570ba), '0x004570ba');
  assert.equal(lineCount(''), 0);
  assert.equal(lineCount('one\ntwo\n'), 2);
  assert.equal(lineCount('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');

  assert.equal(ROUND.evidenceId, 'E189');
  assert.deepEqual(ROUND.parentEvidenceIds, ['E111', 'E105', 'E87']);
  assert.equal(ROUND.round, 175);
  assert.equal(ROUND.issue, 195);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-01-U05+RR-01-U07');
  assert.deepEqual(ROUND.routeIds, ['RR-01-U05', 'RR-01-U07']);
  assert.equal(
    ROUND.status,
    'static-contract-recomputed-current-web-audited-residuals-open',
  );
  assert.equal(ROUND.title, 'E189 login lobby roster and enter-world contract evidence');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');

  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierServiceStartStop, false);
  assert.equal(READONLY_BOUNDARY.verifierDatabaseUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierGuiUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierClientExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierServerExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierCompilerExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierBinaryExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierBrowserExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierOriginalClientObserved, false);
  assert.equal(READONLY_BOUNDARY.verifierPixelCompared, false);
  assert.equal(READONLY_BOUNDARY.verifierVmdkExtracted, false);
  assert.equal(READONLY_BOUNDARY.verifierTempCacheRead, false);
  assert.equal(READONLY_BOUNDARY.verifierVmwareTouched, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.sharedLedgerModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.existingArtifactsModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.githubWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.originalArchivesReadOnly, true);

  assert.deepEqual(OUTPUT_NAMES, [
    'input-pins.json',
    'login-channel-state-contract.json',
    'character-roster-appearance-contract.json',
    'implementation-contract.json',
    'evidence.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 5));
  assert.deepEqual(OUTPUT_SCHEMAS, {
    'input-pins.json': 'gayax.e189.input-pins.v1',
    'login-channel-state-contract.json':
      'gayax.e189.login-channel-state-contract.v1',
    'character-roster-appearance-contract.json':
      'gayax.e189.character-roster-appearance-contract.v1',
    'implementation-contract.json':
      'gayax.e189.implementation-contract.v1',
    'evidence.json': 'gayax.e189.evidence.v1',
    'manifest.json': 'gayax.e189.manifest.v1',
  });
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e189-login-lobby-roster-enter-world-contract',
  );
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY,
    path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e189-login-lobby-roster-enter-world-contract',
    ),
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-175-RR-01-U05-RR-01-U07-E189-登录大厅名册与入世合同静态复核.md',
  );

  assert.equal(PRIMARY_INPUT_PINS.length, 29);
  assert.equal(new Set(PRIMARY_INPUT_PINS.map((pin) => pin.id)).size, 29);
  assert.equal(new Set(PRIMARY_INPUT_PINS.map((pin) => pin.path)).size, 29);
  assert.equal(CURRENT_SOURCE_PINS.length, 15);
  assert.equal(new Set(CURRENT_SOURCE_PINS.map((pin) => pin.id)).size, 15);
  assert.equal(new Set(CURRENT_SOURCE_PINS.map((pin) => pin.path)).size, 15);
  assert.equal(INPUT_PINS.length, 44);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.id)).size, 44);
  assert.deepEqual(
    PRIMARY_INPUT_PINS.map((pin) => pin.id),
    [
      'client-binary',
      'lang-936-grs',
      'loginui-grs',
      'uidata-grs',
      'dats-grs',
      'help-grs',
      'newhelp-grs',
      'player-hq-grs',
      'player-mq-grs',
      'textures-png-grs',
      'textures-dds-grs',
      'item-grs',
      'item-png-grs',
      'item-dds-grs',
      'character-init-import',
      'character-assets-import',
      'appearance-assets-import',
      'lookcode-presets-import',
      'e111-contract',
      'e111-evidence',
      'e111-residuals',
      'e111-manifest',
      'e105-contract',
      'e105-evidence',
      'e105-residuals',
      'e105-manifest',
      'e87-evidence',
      'e87-schema',
      'w011b-browser-report',
    ],
  );
  assert.deepEqual(
    CURRENT_SOURCE_PINS.map((pin) => pin.id),
    [
      'server-js',
      'db-js',
      'realtime-js',
      'config-js',
      'travel-network-js',
      'character-init-js',
      'character-init-format-js',
      'character-assets-js',
      'character-appearance-js',
      'appearance-js',
      'lookcode-presets-js',
      'game-app-js',
      'character-stage-js',
      'world-renderer-js',
      'index-html',
    ],
  );
  const primaryPaths = new Set(PRIMARY_INPUT_PINS.map((pin) => pin.path));
  assert.ok(
    CURRENT_SOURCE_PINS.every((pin) => !primaryPaths.has(pin.path)),
  );

  const primaryPins = verifyPinnedFiles(PRIMARY_INPUT_PINS);
  const currentSourcePins = verifyPinnedFiles(CURRENT_SOURCE_PINS);
  assert.equal(primaryPins.length, 29);
  assert.equal(currentSourcePins.length, 15);
  assert.ok(primaryPins.every((pin) => pin.matched === true));
  assert.ok(currentSourcePins.every((pin) => pin.matched === true));
  assert.deepEqual(
    primaryPins.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
    PRIMARY_INPUT_PINS.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
  );
  assert.deepEqual(
    currentSourcePins.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
    CURRENT_SOURCE_PINS.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
  );

  const inputPins = baselineArtifacts.contentDocuments['input-pins.json'];
  assert.equal(inputPins.primaryPinCount, 29);
  assert.equal(inputPins.currentSourcePinCount, 15);
  assert.equal(inputPins.totalPinCount, 44);
  assert.equal(inputPins.primaryPinsSha256, sha256(stableJson(primaryPins)));
  assert.equal(
    inputPins.currentSourcePinsSha256,
    sha256(stableJson(currentSourcePins)),
  );
  assert.deepEqual(inputPins.primaryPins, primaryPins);
  assert.deepEqual(inputPins.currentSourcePins, currentSourcePins);
  assert.equal(inputPins.allPrimaryPinsMatched, true);
  assert.equal(inputPins.allCurrentSourcePinsMatched, true);
  assert.deepEqual(inputPins.matchingRule, {
    bytes: true,
    lines: true,
    sha256: true,
    failClosed: true,
    primaryAndCurrentSourceSeparate: true,
    pathTraversalAllowed: false,
  });

  const secondBuild = buildArtifacts({ rootDirectory: repoRoot });
  assert.deepEqual(
    secondBuild.expectedBuffers,
    baselineArtifacts.expectedBuffers,
  );
  assert.deepEqual(verifyPinnedFiles(PRIMARY_INPUT_PINS), primaryPins);
  assert.deepEqual(
    verifyPinnedFiles(CURRENT_SOURCE_PINS),
    currentSourcePins,
  );
});

test('E189 PE32 protocol, GRS proofs and current source audit stay exact', () => {
  const login = baselineArtifacts.contentDocuments[
    'login-channel-state-contract.json'
  ];
  assert.equal(login.staticOnly, true);
  assert.equal(login.runtimeClaim, false);
  assert.equal(login.evidenceId, 'E189');
  assert.equal(login.clientBinary.id, 'client-binary');
  assert.equal(login.clientBinary.bytes, 4337664);
  assert.equal(
    login.clientBinary.sha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );
  assert.equal(login.clientBinary.matched, true);
  assert.deepEqual(login.boundary, {
    originalStaticProtocolFactsClosed: true,
    currentWebSourceAuditClosed: true,
    originalLoginGuiRuntimeClosed: false,
    originalWireFramingClosed: false,
    originalDatabaseRuntimeClosed: false,
    runtimeClaim: false,
    syntheticVectorsAreLiveCaptures: false,
  });

  assert.equal(login.binaryAnalysis.identityMatched, true);
  assert.equal(login.binaryAnalysis.pe.format, 'PE32');
  assert.equal(login.binaryAnalysis.pe.machineValue, 332);
  assert.equal(login.binaryAnalysis.pe.optionalMagicValue, 267);
  assert.equal(login.binaryAnalysis.pe.imageBase, '0x00400000');
  assert.equal(login.binaryAnalysis.pe.entryPointVa, '0x00595bd0');
  assert.equal(login.binaryAnalysis.pe.sizeOfImage, '0x004d2000');
  assert.equal(login.binaryAnalysis.pe.sectionCount, 5);
  assert.deepEqual(
    login.binaryAnalysis.pe.sections.map((row) => row.name),
    ['.text', '.rdata', '.data', '.data1', '.rsrc'],
  );
  assert.equal(login.binaryAnalysis.spanCount, 5);
  assert.deepEqual(
    login.binaryAnalysis.spans.map((row) => row.id),
    [
      'login-scheduler',
      'login-response',
      'create-char-builder',
      'delete-char-builder',
      'delete-char-response',
    ],
  );
  assert.deepEqual(
    login.binaryAnalysis.spans.map((row) => row.anchors.length),
    [5, 8, 4, 4, 8],
  );
  assert.equal(login.binaryAnalysis.anchorCount, 29);
  assert.equal(login.binaryAnalysis.anchors.length, 29);
  assert.ok(login.binaryAnalysis.spans.every((row) => (
    row.bytes > 0
      && /^0x[0-9a-f]{8}$/u.test(row.startVa)
      && /^0x[0-9a-f]{8}$/u.test(row.endVa)
      && /^[0-9a-f]{64}$/u.test(row.sha256)
  )));
  assert.ok(login.binaryAnalysis.anchors.every((row) => (
    row.bytes > 0
      && Number.isInteger(row.fileOffset)
      && Number.isInteger(row.spanOffset)
      && /^0x[0-9a-f]{8}$/u.test(row.virtualAddress)
      && /^[0-9a-f]+$/u.test(row.hex)
      && /^[0-9a-f]{64}$/u.test(row.sha256)
  )));
  assert.deepEqual(
    login.binaryAnalysis.anchors.find((row) => row.id === 'scheduler-clear-uid'),
    {
      id: 'scheduler-clear-uid',
      spanId: 'login-scheduler',
      spanOffset: 410,
      virtualAddress: '0x004570ba',
      fileOffset: 356538,
      bytes: 10,
      hex: 'c705e4e6810000000000',
      sha256: '9ab43e900c4618e1cfddd561d82d2c7b36d166bf0e0a2be68d2c0cb228659746',
      meaning: 'clears global UID before response helper',
    },
  );

  assert.equal(login.frozenProtocolEvidence.verified, true);
  assert.equal(login.frozenProtocolEvidence.checks.length, 14);
  assert.ok(login.frozenProtocolEvidence.checks.every((row) => row.passed === true));
  assert.deepEqual(
    login.frozenProtocolEvidence.checks.map((row) => row.id),
    [
      'e111-manifest-schema',
      'e111-round',
      'e111-login-shape',
      'e111-create-delete-shape',
      'e111-roster-shape',
      'e111-enter-shape',
      'e111-evidence-shape',
      'e111-residuals-preserved',
      'e105-manifest-schema',
      'e105-round-and-residuals',
      'e105-face-page',
      'e105-evidence-shape',
      'e87-shape',
      'e87-server-login-wire',
    ],
  );
  assert.equal(login.frozenProtocolEvidence.inputIds.length, 10);

  const grs = login.grsResources;
  assert.deepEqual(grs.totals, {
    archiveCount: 13,
    entryCount: 1089,
    decodedBytes: 121280150,
    md5Matched: 1089,
    allMd5Matched: true,
    loginUiVectorCount: 7,
  });
  assert.equal(grs.archives.length, 13);
  assert.equal(
    grs.archives.reduce((total, row) => total + row.entryCount, 0),
    1089,
  );
  assert.equal(
    grs.archives.reduce((total, row) => total + row.decodedBytes, 0),
    121280150,
  );
  assert.deepEqual(
    grs.archives.map((row) => ({
      pinId: row.pinId,
      root: row.root,
      entryCount: row.entryCount,
      dataLength: row.dataLength,
      dataOffset: row.dataOffset,
      directoryOffset: row.directoryOffset,
      rootHash: row.rootHash,
      decodedBytes: row.decodedBytes,
    })),
    [
      {
        pinId: 'lang-936-grs',
        root: '/lang/936',
        entryCount: 8,
        dataLength: 54068,
        dataOffset: 396,
        directoryOffset: 75,
        rootHash: 'e55e95c1083baa778ef009838e76cefe',
        decodedBytes: 54068,
      },
      {
        pinId: 'loginui-grs',
        root: '/login_uiimage',
        entryCount: 108,
        dataLength: 20428690,
        dataOffset: 4632,
        directoryOffset: 80,
        rootHash: 'aab82f8d3cd356b5c860c7577183cc8a',
        decodedBytes: 20428690,
      },
      {
        pinId: 'uidata-grs',
        root: '/uidata',
        entryCount: 108,
        dataLength: 15911700,
        dataOffset: 4469,
        directoryOffset: 73,
        rootHash: 'c0df0bdaabe36d2d327788d13db5fbb6',
        decodedBytes: 15911700,
      },
      {
        pinId: 'dats-grs',
        root: '/dats',
        entryCount: 9,
        dataLength: 22596376,
        dataOffset: 412,
        directoryOffset: 71,
        rootHash: 'c3146778d448b1ff2f48a854425028f0',
        decodedBytes: 22596376,
      },
      {
        pinId: 'help-grs',
        root: '/help',
        entryCount: 26,
        dataLength: 249706,
        dataOffset: 1089,
        directoryOffset: 71,
        rootHash: 'dd3f0262eb92b689c1a985ed7c083d91',
        decodedBytes: 249706,
      },
      {
        pinId: 'newhelp-grs',
        root: '/newhelp',
        entryCount: 43,
        dataLength: 5308456,
        dataOffset: 1644,
        directoryOffset: 74,
        rootHash: 'efa0f06135a21f525c2589e3a9fab924',
        decodedBytes: 5308456,
      },
      {
        pinId: 'player-hq-grs',
        root: '/model/player',
        entryCount: 11,
        dataLength: 8198286,
        dataOffset: 501,
        directoryOffset: 79,
        rootHash: '964c0dd1a886f99a44b0c7d7d54d761b',
        decodedBytes: 8198286,
      },
      {
        pinId: 'player-mq-grs',
        root: '/model/player',
        entryCount: 11,
        dataLength: 7493561,
        dataOffset: 501,
        directoryOffset: 79,
        rootHash: 'b31e870dc80f98d0d01cc74b06578eef',
        decodedBytes: 7493561,
      },
      {
        pinId: 'textures-png-grs',
        root: '/textures/character',
        entryCount: 169,
        dataLength: 11103516,
        dataOffset: 6354,
        directoryOffset: 85,
        rootHash: '0782682013629c68f30113baf6e781e2',
        decodedBytes: 11103516,
      },
      {
        pinId: 'textures-dds-grs',
        root: '/textures/character',
        entryCount: 173,
        dataLength: 21364968,
        dataOffset: 6502,
        directoryOffset: 85,
        rootHash: 'e23b7b1c9678ab3b9ee663ff38bb112e',
        decodedBytes: 21364968,
      },
      {
        pinId: 'item-grs',
        root: '/model/item',
        entryCount: 325,
        dataLength: 3500370,
        dataOffset: 12070,
        directoryOffset: 77,
        rootHash: '3125d115c74777331fcf7a864fb85fe2',
        decodedBytes: 3500370,
      },
      {
        pinId: 'item-png-grs',
        root: '/textures/item',
        entryCount: 49,
        dataLength: 2948261,
        dataOffset: 2044,
        directoryOffset: 80,
        rootHash: '37cebb940c0b53e0dfa3bae3073274a7',
        decodedBytes: 2948261,
      },
      {
        pinId: 'item-dds-grs',
        root: '/textures/item',
        entryCount: 49,
        dataLength: 2122192,
        dataOffset: 2044,
        directoryOffset: 80,
        rootHash: '801313d431dd6dc2971b17debe0be596',
        decodedBytes: 2122192,
      },
    ],
  );
  assert.ok(grs.archives.every((row) => (
    row.md5Matched === row.entryCount
      && row.allMd5Matched === true
      && row.decodedBytes === row.dataLength
  )));
  assert.deepEqual(
    grs.loginUiVectors.map((row) => [
      row.name,
      row.kind,
      row.width,
      row.height,
      row.bytes,
    ]),
    [
      ['/server_list.bmp', 'bmp', 366, 404, 444456],
      ['/login.bmp', 'bmp', 352, 292, 308408],
      ['/makewindow.png', 'png', 1024, 768, 1107744],
      ['/select.png', 'png', 1024, 768, 907920],
      ['/startzone.png', 'png', 1024, 768, 1089967],
      ['/enterui.NIF', 'nif', null, null, 7682486],
      ['/make_center.NIF', 'nif', null, null, 61614],
    ],
  );
  assert.ok(grs.loginUiVectors.every((row) => (
    row.entryMd5Matched === true
      && /^[0-9a-f]{32}$/u.test(row.md5)
      && /^[0-9a-f]{64}$/u.test(row.sha256)
  )));

  const vectors = login.protocolVectors;
  assert.equal(vectors.syntheticStaticModel, true);
  assert.equal(vectors.runtimeCapture, false);
  assert.ok(vectors.timecodePolicy.includes('never a live capture'));
  assert.equal(vectors.login.packet.bytes, 88);
  assert.equal(vectors.login.packet.headerHex, '8cb354003300aa55');
  assert.equal(vectors.login.packet.fieldLabelConflict.offset, '0x08');
  assert.equal(vectors.login.packet.fieldLabelConflict.bytes, 64);
  assert.equal(
    vectors.login.packet.fieldLabelConflict.e111Label,
    'certificationKey',
  );
  assert.equal(vectors.login.packet.fieldLabelConflict.e87Label, 'username');
  assert.equal(vectors.login.packet.matchesFrozenE87FixtureWindow, true);
  assert.deepEqual(vectors.login.scheduler, {
    clearUidGlobalBeforeCall: '0x0081e6e4',
    keyCopyBytes: 64,
    keyCopyDwords: 16,
    retryTimerId: 11,
    retryTimerMs: 2000,
    successTimerId: 10,
    successTimerMs: 30000,
  });
  assert.equal(vectors.login.stateModels.length, 15);
  assert.equal(vectors.login.stateModels[0].kind, 'success');
  assert.equal(vectors.login.stateModels[12].kind, 'resource-message');
  assert.deepEqual(vectors.login.stateModels[12].resourceIds, [10, 56]);
  assert.equal(vectors.login.stateModels[14].kind, 'retry');
  assert.equal(vectors.login.stateModels[14].uid, 0);

  assert.equal(vectors.create.packet.bytes, 96);
  assert.equal(vectors.create.packet.declaredLength, 92);
  assert.equal(vectors.create.packet.opcode, '0x8341');
  assert.equal(vectors.create.packet.timecode, '0x0000');
  assert.equal(vectors.create.packet.timecodeSynthetic, true);
  assert.equal(vectors.create.packet.asciiNameOffset, 33);
  assert.equal(vectors.create.packet.unicodeNameOffset, 57);
  assert.equal(vectors.create.packet.unicodeNameReadBytes, 34);
  assert.equal(vectors.create.packet.rawAt54To5bOffset, 84);
  assert.equal(vectors.create.packet.rawAt54To5bBytes, 8);
  assert.equal(vectors.create.packet.languageDwordOffset, 92);
  assert.equal(
    vectors.create.packet.sha256,
    '74fcd4f5340b26cee8e892709b56446b1768d391a4feb42e8e825ec8dd03cd8f',
  );
  assert.equal(vectors.create.models.successAscii.totalNameBytesCopied, 48);
  assert.equal(vectors.create.models.successUnicode.totalNameBytesCopied, 58);
  assert.equal(vectors.create.models.unicodeStrictOne.result, 2);
  assert.equal(vectors.create.models.duplicate.result, 1);

  assert.equal(vectors.delete.packet.bytes, 20);
  assert.equal(vectors.delete.packet.declaredLength, 16);
  assert.equal(vectors.delete.packet.opcode, '0x8026');
  assert.equal(vectors.delete.packet.timecode, '0x0000');
  assert.equal(vectors.delete.packet.timecodeSynthetic, true);
  assert.deepEqual(vectors.delete.packet.trailingBytes, [2, 3]);
  assert.equal(
    vectors.delete.packet.sha256,
    'c44428cd0742a89c03644bdd3f9e8588080e8548983e02a3075bf33a6c912ada',
  );
  assert.equal(vectors.delete.clientResponse.opcode, '0x0039');
  assert.equal(vectors.delete.clientResponse.resourceGate, 21);
  assert.equal(vectors.delete.clientResponse.slotLimit, 5);
  assert.deepEqual(
    vectors.delete.clientResponse.middleDeleteModel.slots,
    [
      { charId: 1 },
      { charId: 3 },
      { charId: 4 },
      { charId: 5 },
      null,
    ],
  );
  assert.equal(
    vectors.delete.clientResponse.resourceMissingModel.reason,
    'resource-0x15-missing',
  );
  assert.ok(
    Object.values(vectors.delete.serverModels).every(
      (row) => row.responseBeforeGuildForward === true,
    ),
  );

  assert.deepEqual(
    vectors.enterWorld.responseVectors.map((row) => ({
      symbol: row.symbol,
      opcode: row.opcode,
      declaredLength: row.declaredLength,
      wireBytes: row.wireBytes,
    })),
    [
      {
        symbol: 'DoCreateChar',
        opcode: '0x0038',
        declaredLength: 16,
        wireBytes: 20,
      },
      {
        symbol: 'DoDeleteChar',
        opcode: '0x0039',
        declaredLength: 16,
        wireBytes: 20,
      },
      {
        symbol: 'DoCharList2',
        opcode: '0x00fa',
        declaredLength: 216,
        wireBytes: 220,
      },
      {
        symbol: 'DoEndOfCharList',
        opcode: '0x0037',
        declaredLength: 12,
        wireBytes: 16,
      },
      {
        symbol: 'DoErrCharList',
        opcode: '0x003b',
        declaredLength: 12,
        wireBytes: 16,
      },
      {
        symbol: 'DoZoneInfo',
        opcode: '0x003a',
        declaredLength: 12,
        wireBytes: 16,
      },
      {
        symbol: 'DoEnterZone',
        opcode: '0x0004',
        declaredLength: 72,
        wireBytes: 76,
      },
      {
        symbol: 'DoValidCharacterName',
        opcode: '0xa015',
        declaredLength: 12,
        wireBytes: 16,
      },
      {
        symbol: 'GDoUpDeleteCharGuildMember',
        opcode: '0xa045',
        declaredLength: 16,
        wireBytes: 20,
      },
      {
        symbol: 'GDoUpEnterZone',
        opcode: '0xa003',
        declaredLength: 88,
        wireBytes: 92,
      },
    ],
  );
  assert.ok(vectors.enterWorld.responseVectors.every((row) => (
    row.timecodeSynthetic === true
      && row.timecode === '0x0000'
      && /^[0-9a-f]{64}$/u.test(row.zeroBodySha256)
  )));
  assert.equal(vectors.enterWorld.frozenModelMatch, true);
  assert.equal(vectors.enterWorld.models.status3Normal.outputPort, 399);
  assert.equal(vectors.enterWorld.models.status3Requested520.lookupZone, 599);
  assert.equal(vectors.enterWorld.models.status1Requested520.outputPort, 520);
  assert.equal(vectors.enterWorld.models.groupMapped410.mappedZone, 499);
  assert.equal(vectors.enterWorld.models.groupMappedTypeZero.outputPort, 201);
  assert.equal(vectors.enterWorld.ownershipOrder.length, 7);
  assert.deepEqual(vectors.roster.asciiBranch, {
    usesAscii: true,
    nameBytesCopied: 24,
    outputLanguageTag: 0,
    selectedName: 'AAAAAAAAAAAAAAAAAAAAAAAA',
  });
  assert.deepEqual(vectors.roster.unicodeBranch, {
    usesAscii: false,
    nameBytesCopied: 34,
    outputLanguageTag: 7,
    selectedName: 'UUUUUUUUUUUUUUUUU',
  });
  assert.equal(vectors.roster.serverSlotLimit, 5);
  assert.equal(vectors.roster.serverSlotStrideBytes, 220);
  assert.equal(vectors.roster.lookcodeCount, 32);
  assert.equal(vectors.roster.frozenBranchesMatch, true);
  assert.deepEqual(PROTOCOL_BOUNDARY_GAPS, vectors.boundaryGaps);
  assert.deepEqual(
    vectors.boundaryGaps.map((row) => [row.id, row.residualId]),
    [
      ['E189-G01', 'E189-R01'],
      ['E189-G02', 'E189-R03'],
      ['E189-G03', 'E189-R05'],
      ['E189-G04', 'E189-R02'],
      ['E189-G05', 'E189-R03'],
    ],
  );

  const loginVector = buildLoginValidationVector();
  assert.equal(loginVector.length, 88);
  assert.equal(loginVector.subarray(0, 8).toString('hex'), '8cb354003300aa55');
  assert.equal(loginVector.subarray(0x48, 0x4c).readUInt32LE(), 0x12345678);
  assert.equal(loginVector.subarray(0x4c, 0x50).readUInt32LE(), 0);
  assert.deepEqual([...loginVector.subarray(0x50, 0x57)], [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(sha256(loginVector), vectors.login.packet.sha256);

  const createVector = buildCreateCharacterVector();
  assert.equal(createVector.length, 96);
  assert.equal(createVector.subarray(0, 8).toString('hex'), '8cb35c0041830000');
  assert.equal(createVector.subarray(0x54, 0x5c).toString('hex'), 'a0a1a2a3a4a5a6a7');
  assert.equal(createVector.readUInt32LE(0x5c), 936);
  assert.equal(sha256(createVector), vectors.create.packet.sha256);

  const deleteVector = buildDeleteCharacterVector();
  assert.equal(deleteVector.length, 20);
  assert.equal(deleteVector.subarray(0, 8).toString('hex'), '8cb3100026800000');
  assert.equal(deleteVector.readUInt32LE(0x0c), 3);
  assert.deepEqual([...deleteVector.subarray(0x12, 0x14)], [2, 3]);
  assert.equal(sha256(deleteVector), vectors.delete.packet.sha256);

  const responseVector = buildServerResponseHeaderVector({
    symbol: 'DoCreateChar',
    opcode: 0x0038,
    declaredLength: 16,
    wireBytes: 20,
    timecode: 0,
  });
  assert.deepEqual(responseVector, vectors.enterWorld.responseVectors[0]);
  assert.throws(
    () => buildServerResponseHeaderVector({
      symbol: 'bad',
      opcode: 0x0038,
      declaredLength: 16,
      wireBytes: 19,
    }),
    (error) => (
      error instanceof E189Error
        && error.code === 'protocol-vector-length-mismatch'
    ),
  );

  assert.deepEqual(modelLoginResponse({ result: 0 }), vectors.login.stateModels[0]);
  assert.deepEqual(
    modelLoginResponse({ result: 12 }),
    vectors.login.stateModels[12],
  );
  assert.deepEqual(
    modelLoginResponse({ result: 0, uid: 0 }),
    vectors.login.stateModels[14],
  );
  assert.deepEqual(modelDeleteResponse({
    result: 0,
    resourcePresent: false,
  }), {
    modified: false,
    slots: [
      { charId: 1 },
      { charId: 2 },
      { charId: 3 },
      { charId: 4 },
      { charId: 5 },
    ],
    refreshed: false,
    reason: 'resource-0x15-missing',
  });
  assert.deepEqual(
    modelDeleteResponse({
      result: 0,
      resourcePresent: true,
      charId: 2,
    }).slots,
    [
      { charId: 1 },
      { charId: 3 },
      { charId: 4 },
      { charId: 5 },
      null,
    ],
  );
  assert.deepEqual(
    modelDeleteServerFlow({ markResult: 1, guildFlag: 1 }),
    {
      responseResult: 0,
      responseBeforeGuildForward: true,
      guildForwarded: true,
      guildForwardBytes: 20,
    },
  );
  assert.deepEqual(
    modelDeleteServerFlow({ markResult: 0, guildFlag: 1 }),
    {
      responseResult: 3,
      responseBeforeGuildForward: true,
      guildForwarded: false,
      guildForwardBytes: 0,
    },
  );
  assert.deepEqual(
    modelRosterNameBranch({
      requestLanguageTag: 0,
      slotLanguageTag: 7,
    }),
    vectors.roster.unicodeBranch,
  );
  assert.deepEqual(
    modelRosterNameBranch({
      requestLanguageTag: 7,
      slotLanguageTag: 7,
    }),
    vectors.roster.asciiBranch,
  );

  const audit = login.currentWebAudit;
  assert.equal(audit.sourceIdentityCount, 15);
  assert.equal(audit.sourceIdentities.length, 15);
  assert.equal(audit.scannedBytes, 1458843);
  assert.equal(audit.anchorCount, 101);
  assert.equal(audit.anchors.length, 101);
  assert.equal(new Set(audit.anchors.map((row) => row.id)).size, 101);
  const sourceById = new Map(
    audit.sourceIdentities.map((row) => [row.id, row]),
  );
  assert.deepEqual(
    audit.sourceIdentities.map((row) => row.id),
    CURRENT_SOURCE_PINS.map((pin) => pin.id),
  );
  assert.ok(audit.anchors.every((row) => {
    const source = sourceById.get(row.pinId);
    return Boolean(
      source
        && source.path === row.path
        && Number.isInteger(row.line)
        && row.line >= 1
        && Number.isInteger(row.endLine)
        && row.endLine >= row.line
        && row.endLine <= source.lines
        && /^[0-9a-f]{64}$/u.test(row.snippetSha256),
    );
  }));
  assert.deepEqual(audit.protocolTokenAudit.forbiddenWireTokens.map(
    (row) => row.token,
  ), [
    '8cb3',
    'b38c',
    '55aa',
    '0x8022',
    '0x8023',
    '0x8026',
    '0x8341',
    '0x0033',
    '0x00fa',
    '0x0037',
    '0x0038',
    '0x0039',
    '0x003b',
    '0x003a',
    '0xa015',
    '0xa045',
    '0xa003',
    '0x0004',
    '0x8027',
  ]);
  assert.equal(audit.protocolTokenAudit.forbiddenWireTokensAbsent, true);
  assert.equal(audit.protocolTokenAudit.rawOriginalWirePresent, false);
  assert.deepEqual(audit.protocolTokenAudit.incidentalTokens, [
    {
      token: '0x8001',
      occurrences: 4,
      wireMagicOrOpcode: false,
      interpretation:
        'appearance.js uses 0x8001 as a two-handed weapon selector/bitmask branch value; it is not the original wire framing or an opcode token.',
      files: [
        {
          pinId: 'appearance-js',
          path: 'gayax-web/src/appearance.js',
          lines: [381, 452, 721, 726],
        },
      ],
    },
  ]);
  assert.deepEqual(
    audit.protocolTokenAudit.literalJsonProtocolTypes.map((row) => [
      row.token,
      row.occurrences,
    ]),
    [
      ['session.redeem', 2],
      ['session.ready', 2],
      ['travel.arrived', 4],
    ],
  );
  assert.ok(
    audit.protocolTokenAudit.positiveTokenChecks.every(
      (row) => row.presentInAllSources === true,
    ),
  );
  assert.deepEqual(audit.webLimits, {
    sessionTtlMs: 604800000,
    ticketTtlMs: 60000,
    pendingSocketTtlMs: 5000,
    maxPlayersPerWorldPerUser: 3,
    inventorySlots: 24,
    maxMessageBytes: 8192,
  });
  assert.deepEqual(audit.authAndSession, {
    passwordSaltBytes: 16,
    passwordScryptKeyBytes: 64,
    passwordComparison: 'timingSafeEqual',
    sessionTokenRandomBytes: 32,
    sessionTokenEncoding: 'base64url',
    sessionStoredAsSha256: true,
    ticketTokenRandomBytes: 32,
    ticketTokenEncoding: 'base64url',
    ticketStoredAsSha256: true,
    ticketRedeemTransaction: 'BEGIN IMMEDIATE',
    ticketSingleUseUpdate:
      'UPDATE tickets SET redeemed_at = ? WHERE token_hash = ? AND redeemed_at IS NULL',
  });
  assert.deepEqual(audit.roster, {
    characterName: 'NFC + trim; 2..12 Unicode code points; ^[\\p{L}\\p{N}_·-]+$',
    maxCharactersPerUserPerWorld: 3,
    quotaPredicate: 'initial_state_json IS NOT NULL',
    presetColorCount: 6,
    presetColorRequired: true,
    duplicateNameScope: 'world_id + name',
    hardDeleteOffline: true,
    hardDeleteSql: 'DELETE FROM characters WHERE id = ? AND user_id = ?',
    sqlOrder: 'created_at ASC, id ASC',
    uiOrder: 'non-legacy first, then parent createdAt descending; legacy rows last',
  });
  assert.deepEqual(audit.createAndDelete, {
    rejectsClientWorldId: true,
    rejectsClientPosition: true,
    worldIdErrorCode: 'WORLD_SELECTION_NOT_ALLOWED',
    positionErrorCode: 'CLIENT_POSITION_NOT_ALLOWED',
    serverDerivesWorldFromStarter: true,
    optionalStarterVillageSelection: true,
    starterVillageChoiceCount: 3,
    deleteOnlineGate: true,
    deleteOnlineStatusCode: 409,
    deleteOnlineErrorCode: 'CHARACTER_ONLINE',
    offlineDeleteIsHardSqlDelete: true,
  });
  assert.deepEqual(audit.ticketAndRealtime, {
    transport: 'versioned JSON WebSocket envelope v=1',
    ticketEndpoints: ['POST /api/tickets'],
    initialSocketMessageType: 'session.redeem',
    readyMessageType: 'session.ready',
    arrivalMessageType: 'travel.arrived',
    duplicateOnlineStatusCode: 409,
    duplicateOnlineErrorCode: 'CHARACTER_ONLINE',
    originalArcaneWireHandoffUsed: false,
    originalOpcode003aPresent: false,
    originalOpcode8027Present: false,
  });
  assert.deepEqual(audit.worlds, {
    singleProcessMap: true,
    accountdOrExternalZonedHandoffPresent: false,
    source: 'single-process worlds.values() summaries plus hub.onlineCount(world.id)',
  });
  assert.deepEqual(audit.boundaryFacts, {
    currentWebEmitsOriginalBinaryProtocol: false,
    currentWebUsesJsonEnvelope: true,
    currentWebServerListEquivalentPresent: false,
    currentWebCharacterLimit: 3,
    currentWebDeletePersistence: 'hard-delete',
    currentWebStarterVillageCount: 3,
    currentWebLobbyStageStaticWiringPresent: true,
    originalClientConsumptionObserved: false,
  });
  assert.deepEqual(
    audit.starterVillages.map((row) => [
      row.id,
      row.realmId,
      row.realmKey,
      row.zoneId,
      row.legacyZoneId,
      row.createLocationId,
      row.portalId,
    ]),
    [
      ['gerania-图本萨', 1, 'gerenia', '199', '101', 1, 10101],
      ['esfargo-维奥瓦', 2, 'esfago', '299', '201', 3, 20101],
      ['elrunie-兰蒂', 3, 'elrunia', '399', '301', 5, 30101],
    ],
  );
  assert.equal(audit.appearanceAndStageWiring.basePresetRuntimeApplied, false);
  assert.equal(
    audit.appearanceAndStageWiring.basePresetNotAppliedReason,
    'ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED',
  );
  assert.equal(audit.appearanceAndStageWiring.runtimeVisualEquivalenceClaimed, false);
  assert.equal(audit.appearanceAndStageWiring.relayStages.length, 4);
});

test('E189 192-case appearance matrix, face pages and 22-NIF census stay exact', () => {
  const appearance = baselineArtifacts.contentDocuments[
    'character-roster-appearance-contract.json'
  ];
  assert.equal(appearance.staticOnly, true);
  assert.equal(appearance.runtimeClaim, false);
  assert.deepEqual(appearance.boundary, {
    fullDefaultMatrixResolvedStatically: true,
    facePageSupplyVerified: true,
    playerNifStructureVerified: true,
    allEyeDummiesVerified: true,
    basePresetRuntimeApplied: false,
    faceColorBucketProduced: false,
    originalModelConsumptionObserved: false,
    originalEquipmentConsumptionObserved: false,
    visualRuntimeParityClaimed: false,
    currentLobbyStageWiringIsStaticOnly: true,
  });

  const matrix = appearance.appearanceMatrix;
  assert.equal(matrix.caseCount, 192);
  assert.equal(matrix.rows.length, 192);
  assert.deepEqual(matrix.axes, {
    raceCount: 8,
    classCount: 8,
    genderCount: 3,
  });
  assert.equal(new Set(matrix.rows.map(
    (row) => `${row.raceId}:${row.classId}:${row.genderId}`,
  )).size, 192);
  assert.equal(matrix.allAppearanceResolved, true);
  assert.equal(matrix.allModelResolved, true);
  assert.equal(matrix.allFaceSelectionResolved, true);
  assert.equal(matrix.allFaceTextureResolved, true);
  assert.equal(matrix.allFaceAssetsExist, true);
  assert.equal(matrix.allBasePresetRuntimeAppliedFalse, true);
  assert.equal(matrix.allFaceColorBucketsEmpty, true);
  assert.deepEqual(matrix.distributions, {
    visibleGroupCounts: { 7: 104, 8: 24, 9: 48, 10: 16 },
    equippedSlotCounts: {
      0: 26,
      1: 26,
      2: 56,
      3: 10,
      4: 26,
      5: 24,
      6: 24,
    },
    unresolvedCounts: { 9: 88, 10: 104 },
    inventoryItemCounts: {
      0: 26,
      1: 26,
      2: 56,
      3: 10,
      4: 26,
      5: 24,
      6: 24,
    },
    resolvedDefaultItemCounts: {
      2: 26,
      3: 26,
      4: 56,
      5: 10,
      6: 26,
      7: 24,
      8: 24,
    },
    basePresetNonzeroSlotCounts: {
      0: 6,
      2: 12,
      3: 10,
      4: 20,
      5: 48,
      6: 48,
      7: 48,
    },
    modelCounts: {
      p0001: 16,
      p0002: 8,
      p0004: 16,
      p0005: 8,
      p0007: 16,
      p0008: 8,
      p0010: 24,
      p0014: 24,
      p0016: 24,
      p0019: 24,
      p0023: 24,
    },
    defaultFaceCounts: {
      '0256': 16,
      '0272': 8,
      '0304': 16,
      '0320': 8,
      '0352': 16,
      '0368': 8,
      '0400': 24,
      '0464': 24,
      '0496': 24,
      '0544': 24,
      '0608': 24,
    },
  });
  assert.deepEqual(matrix.firstCell, {
    raceId: 1,
    raceKey: 'woden',
    classId: 1,
    classKey: 'knight',
    genderId: 1,
    genderKey: 'male',
    modelId: 'p0001',
    visibleGroups: [
      'Hair01',
      'Head',
      'Ears',
      'Body',
      'Legs',
      'Shortskirt',
      'Gloves01',
      'Boots',
    ],
    visibleGroupCount: 8,
    equippedSlotCount: 6,
    unresolvedCount: 9,
    inventoryItemCount: 6,
    resolvedDefaultItemCount: 8,
    basePresetNonzeroSlotCount: 7,
    basePresetRuntimeApplied: false,
    faceColorBucketCount: 0,
    face: {
      model: 1,
      characterId: 'p0001',
      faceIndex: 0,
      faceBase: 256,
      textureId: 256,
      id: '0256',
      fileName: '0256.png',
      url: '/api/character-assets/faces/0256.png',
      directPngEntry: true,
      assetBytes: 20056,
      assetSha256:
        '58a40aeb77875142da2a570deba17bd158ea50eb3beb5eba0f6ae26bebbb65c7',
    },
  });
  assert.ok(matrix.rows.every((row) => (
    row.basePresetRuntimeApplied === false
      && row.faceColorBucketCount === 0
      && row.visibleGroups.length === row.visibleGroupCount
      && row.face
      && /^[0-9a-f]{64}$/u.test(row.face.assetSha256)
      && row.face.assetBytes > 0
  )));

  const boundary = appearance.currentWebBoundary;
  assert.deepEqual(boundary.defaultBaseVisualSlotGroups, {
    1: 'Hair01',
    2: 'Head',
    3: 'Ears',
    9: 'Robebody',
    10: 'Longskirt',
    12: 'Gloves01',
    15: 'Boots',
  });
  assert.equal(boundary.appearanceSource, 'gayax-web-character-appearance-v1');
  assert.equal(boundary.baseGroupPolicySource, 'web-replica-temporary');
  assert.equal(boundary.conflictFamilyCount, 4);
  assert.equal(boundary.faceFormula, 'faceTextureId = 256 + (model - 1) * 16 + face');
  assert.equal(boundary.faceMaterialShapeName, 'Head');
  assert.equal(boundary.defaultsResolvedFromPinnedManifest, true);
  assert.equal(boundary.raceModelTableVersion, 'PLAYER_RACE_MODEL_IDS');
  assert.equal(boundary.runtimeVisualEquivalenceClaimed, false);
  assert.equal(boundary.originalClientConsumptionObserved, false);
  assert.deepEqual(boundary.initSummary.counts, {
    races: 8,
    classes: 8,
    genders: 3,
    realms: 3,
    createLocations: 5,
    resources: 64,
    spells: 36,
    skillBonusRows: 33,
    statBonusRows: 255,
    defaultItemCatalog: 43,
    factionGroups: 156,
    factionRelations: 64,
  });

  assert.equal(appearance.facePages.pageCount, 39);
  assert.equal(appearance.facePages.rows.length, 39);
  assert.equal(appearance.facePages.directPngEntryCount, 38);
  assert.equal(appearance.facePages.ddsFallbackCount, 1);
  assert.deepEqual(appearance.facePages.ddsFallbackIds, ['0546']);
  assert.equal(appearance.facePages.allAssetBytesMatched, true);
  assert.equal(appearance.facePages.allAssetSha256Matched, true);
  assert.equal(appearance.facePages.allDefinitionsMatchFrozenE105, true);
  assert.equal(appearance.facePages.allSourceEntriesMatched, true);
  assert.equal(appearance.facePages.frozenE105.modelCount, 11);
  assert.equal(appearance.facePages.frozenE105.pageCount, 39);
  assert.deepEqual(appearance.facePages.frozenE105.pageDimensions, [128, 128]);
  assert.equal(appearance.facePages.frozenE105.baseTextureId, 256);
  assert.equal(appearance.facePages.frozenE105.stride, 16);
  assert.ok(appearance.facePages.rows.every((row) => (
    row.width === 128
      && row.height === 128
      && row.bytes > 0
      && /^[0-9a-f]{64}$/u.test(row.sha256)
      && row.assetBytesMatched === true
      && row.assetSha256Matched === true
      && /^[0-9a-f]{32}$/u.test(row.sourceEntryMd5)
      && row.sourceEntryMd5Matched === true
  )));
  assert.equal(
    appearance.facePages.rows.filter((row) => !row.derivedFromDds).length,
    38,
  );
  assert.deepEqual(
    appearance.facePages.rows.filter((row) => row.derivedFromDds).map(
      (row) => [
        row.id,
        row.fileName,
        row.sourceEntryName,
        row.sourceEntryMd5,
      ],
    ),
    [['0546', '0546.png', '/0546.dds', 'b8e29af3be4e75376cacc52183f3d902']],
  );

  const characterGrs = appearance.grsCharacterArchives.archives;
  assert.equal(characterGrs.length, 7);
  assert.deepEqual(
    characterGrs.map((row) => [
      row.pinId,
      row.root,
      row.entryCount,
      row.decodedBytes,
      row.md5Matched,
    ]),
    [
      ['player-hq-grs', '/model/player', 11, 8198286, 11],
      ['player-mq-grs', '/model/player', 11, 7493561, 11],
      ['textures-png-grs', '/textures/character', 169, 11103516, 169],
      ['textures-dds-grs', '/textures/character', 173, 21364968, 173],
      ['item-grs', '/model/item', 325, 3500370, 325],
      ['item-png-grs', '/textures/item', 49, 2948261, 49],
      ['item-dds-grs', '/textures/item', 49, 2122192, 49],
    ],
  );
  assert.ok(characterGrs.every((row) => row.allMd5Matched === true));

  const census = appearance.nativePlayerNifCensus;
  assert.equal(census.frozenE105Match, true);
  assert.deepEqual(census.aggregate, {
    nifCount: 22,
    sidecarCount: 22,
    blockCount: 14542,
    parsedBlockCount: 13522,
    rawOnlyBlockCount: 1020,
    rawOnlyBlockTypes: { NiSkinPartition: 1020 },
    shapeCount: 2892,
    shapeNames: [
      'Beard01',
      'Beard02',
      'Beard03',
      'Biped Object',
      'Body',
      'Bone',
      'Bone04',
      'Bone05',
      'Bone09',
      'Bone14',
      'Bone15',
      'Bone20',
      'Bone30',
      'Boots',
      'Boots2',
      'Boots3',
      'Ears',
      'Feet',
      'Gloves01',
      'Gloves02',
      'Gloves03',
      'Hair01',
      'Hair02',
      'Hair03',
      'Hair04',
      'Hair05',
      'Hair06',
      'Hands',
      'Head',
      'Hood',
      'Legs',
      'Longskirt',
      'Mantle',
      'Robebody',
      'Shortskirt',
    ],
    lodNodeCount: 22,
    lodLevelCount: 44,
    eyeNodeBlockInstances: 88,
    eyeLeftCount: 44,
    eyeRightCount: 44,
    standaloneEyeShapeCount: 0,
    allEyeNodesEmpty: true,
    allEyeNodesScaleOne: true,
    allEyeParentsBip01Head: true,
    allNifsMatchManifest: true,
    allSidecarsMatchManifest: true,
  });
  assert.equal(census.rows.length, 22);
  assert.ok(census.rows.every((row) => (
    row.blockCount === row.parsedBlockCount + row.rawOnlyBlockCount
      && row.parsedBlockCount > 0
      && row.shapeCount > 0
      && row.lodNodeCount === 1
      && row.lodLevelCount === 2
      && row.eyeNodeBlockCount === 4
      && row.eyeLeftCount === 2
      && row.eyeRightCount === 2
      && row.eyeNodeIndices.length === 4
      && row.nifMatchesManifest === true
      && row.packageMatchesManifest === true
      && row.allEyeNodesEmpty === true
      && row.allEyeNodesScaleOne === true
      && row.allEyeParentsBip01Head === true
      && row.nifBytes > 0
      && row.packageBytes > 0
      && /^[0-9a-f]{64}$/u.test(row.nifSha256)
      && /^[0-9a-f]{64}$/u.test(row.packageSha256)
  )));
  assert.equal(
    census.rows.reduce((total, row) => total + row.blockCount, 0),
    14542,
  );
  assert.equal(
    census.rows.reduce((total, row) => total + row.shapeCount, 0),
    2892,
  );
  assert.equal(
    census.rows.reduce((total, row) => total + row.eyeNodeBlockCount, 0),
    88,
  );
  assert.equal(
    census.rows.reduce((total, row) => total + row.lodLevelCount, 0),
    44,
  );
  assert.deepEqual(census.p0001Hq, {
    assetId: 'p0001-hq',
    characterId: 'p0001',
    variant: 'hq',
    packageBytes: 595932,
    packageSha256:
      'e2a42defe766999ab559fcd6a4dcc3a3290c92458a2bb9790fabf1937f1caa20',
    packageMatchesManifest: true,
    nifBytes: 779430,
    nifSha256:
      '37eb030cd46d169de25759188fc07ac8a0f3276e2e0e374f39db962c4afabd19',
    nifMatchesManifest: true,
    blockCount: 662,
    parsedBlockCount: 616,
    rawOnlyBlockCount: 46,
    rawOnlyBlockTypes: { NiSkinPartition: 46 },
    shapeCount: 134,
    lodNodeCount: 1,
    lodLevelCount: 2,
    eyeNodeBlockCount: 4,
    eyeLeftCount: 2,
    eyeRightCount: 2,
    eyeNodeIndices: [43, 44, 401, 402],
    allEyeNodesEmpty: true,
    allEyeNodesScaleOne: true,
    allEyeParentsBip01Head: true,
  });
  assert.deepEqual(census.frozenE105, {
    nifCount: 22,
    lodCount: 44,
    eyeNodeBlockInstances: 88,
    eyeNodeNodeType: 'NiNode',
    eyeNodeParent: 'Bip01 Head',
    eyeNodeChildrenCount: 0,
    eyeNodeScale: 1,
    residualIds: ['E105-R07'],
    conclusion:
      'Player eyes are not standalone meshes. Dummy_eye_l/r are empty NiNode anchors whose parent chain terminates at Bip01 Head; visible eyes come from Head face texture.',
  });
  assert.equal(appearance.currentWebAppearanceAndStage.sourceAnchorCount, 101);
  assert.equal(appearance.currentWebAppearanceAndStage.sourceIdentityCount, 15);
  assert.equal(appearance.currentWebAppearanceAndStage.basePresetRuntimeApplied, false);
  assert.equal(appearance.currentWebAppearanceAndStage.runtimeVisualEquivalenceClaimed, false);
  assert.deepEqual(appearance.starterVillages, [
    {
      id: 'gerania-图本萨',
      nationId: 'gerania',
      realmId: 1,
      realmKey: 'gerenia',
      countryName: '北海之国',
      villageName: '图本萨',
      zoneId: '199',
      legacyZoneId: '101',
      createLocationId: 1,
      portalId: 10101,
      spawn: { x: 1038, y: 13035.6015625, z: 0 },
      confidence: 'documented',
    },
    {
      id: 'esfargo-维奥瓦',
      nationId: 'esfargo',
      realmId: 2,
      realmKey: 'esfago',
      countryName: '辽野之国',
      villageName: '维奥瓦',
      zoneId: '299',
      legacyZoneId: '201',
      createLocationId: 3,
      portalId: 20101,
      spawn: { x: 18611.5, y: 8133.400390625, z: 165.6999969482422 },
      confidence: 'documented',
    },
    {
      id: 'elrunie-兰蒂',
      nationId: 'elrunie',
      realmId: 3,
      realmKey: 'elrunia',
      countryName: '日出之国',
      villageName: '兰蒂',
      zoneId: '399',
      legacyZoneId: '301',
      createLocationId: 5,
      portalId: 30101,
      spawn: { x: 3830, y: 1375, z: 312.5 },
      confidence: 'documented',
    },
  ]);
});

test('E189 residuals, implementation contract, manifest and invariants fail closed', () => {
  const implementation = baselineArtifacts.contentDocuments[
    'implementation-contract.json'
  ];
  assert.equal(E189_RESIDUALS.length, 8);
  assert.equal(E189_IMPLEMENTATION_REQUIREMENTS.length, 8);
  assert.equal(E189_DEPENDENCY_ORDER.length, 8);
  assert.equal(E189_PROHIBITED_CLAIMS.length, 6);
  assert.equal(E189_ACCEPTANCE_COMMANDS.length, 6);
  assert.ok(E189_RESIDUALS.every((row) => (
    row.status === 'open'
      && row.runtimeClosed === false
      && row.acceptanceStatus === 'not-accepted'
      && row.evidenceGrade === 'C'
      && row.owner === 'unassigned'
  )));
  assert.deepEqual(
    E189_IMPLEMENTATION_REQUIREMENTS.map((row) => row.status),
    [
      'open-needs-original-runtime-evidence',
      'open-needs-original-runtime-evidence',
      'open-needs-original-runtime-evidence',
      'open-needs-original-runtime-evidence',
      'open-needs-product-or-runtime-decision',
      'open-needs-original-runtime-evidence',
      'open-needs-original-runtime-evidence',
      'open-needs-original-runtime-evidence',
    ],
  );
  assert.deepEqual(
    E189_IMPLEMENTATION_REQUIREMENTS.map((row) => [row.id, row.residualId]),
    Array.from({ length: 8 }, (_, index) => [
      `E189-I${String(index + 1).padStart(2, '0')}`,
      `E189-R${String(index + 1).padStart(2, '0')}`,
    ]),
  );
  assert.deepEqual(
    E189_DEPENDENCY_ORDER.map((row) => row.order),
    [1, 2, 3, 4, 5, 6, 7, 8],
  );
  const orderedRequirements = new Set(
    E189_DEPENDENCY_ORDER.flatMap((row) => row.requirementIds),
  );
  assert.equal(orderedRequirements.size, 8);
  assert.ok(E189_PROHIBITED_CLAIMS.every((row) => (
    row.prohibited === true && row.claim.length > 40
  )));
  assert.deepEqual(
    E189_ACCEPTANCE_COMMANDS,
    [
      'node --check gayax-web/scripts/verify-e189-login-lobby-roster-enter-world.mjs',
      'node --check gayax-web/test/e189-login-lobby-roster-enter-world.test.js',
      'node gayax-web/scripts/verify-e189-login-lobby-roster-enter-world.mjs --write',
      'node gayax-web/scripts/verify-e189-login-lobby-roster-enter-world.mjs --verify',
      'node gayax-web/scripts/verify-e189-login-lobby-roster-enter-world.mjs',
      'node --test --test-reporter=spec gayax-web/test/e189-login-lobby-roster-enter-world.test.js',
    ],
  );

  assert.deepEqual(implementation.residualSummary, {
    total: 8,
    open: 8,
    closed: 0,
    runtimeClosedCount: 0,
    acceptanceStatus: 'not-accepted',
  });
  assert.equal(implementation.staticOnly, true);
  assert.equal(implementation.runtimeClaim, false);
  assert.equal(implementation.evidenceId, 'E189');
  assert.equal(implementation.report.outputSetMember, false);
  assert.equal(implementation.currentWebBoundary.currentWebCharacterLimit, 3);
  assert.equal(implementation.currentWebBoundary.currentWebDeletePersistence, 'hard-delete');
  assert.equal(implementation.currentWebBoundary.currentWebEmitsOriginalBinaryProtocol, false);
  assert.equal(implementation.currentWebBoundary.currentWebServerListEquivalentPresent, false);
  assert.equal(implementation.currentWebBoundary.currentWebUsesJsonEnvelope, true);
  assert.equal(implementation.currentWebBoundary.originalClientConsumptionObserved, false);
  assert.deepEqual(implementation.staticState, {
    peSpansRecomputed: 5,
    binaryAnchorsRecomputed: 29,
    frozenBoundaryChecksPassed: 14,
    grsArchivesRecomputed: 13,
    grsEntriesMd5Matched: 1089,
    appearanceCasesResolved: 192,
    basePresetRuntimeApplied: false,
    playerNifsParsed: 22,
    currentSourcePinsAudited: 15,
    currentSourceAnchorsMatched: 101,
    forbiddenWireTokenCount: 19,
    forbiddenWireTokensFound: 0,
    currentWebJsonEnvelopeImplemented: true,
    currentWebOriginalWireImplemented: false,
    currentWebLobbyStageStaticWiringPresent: true,
    originalClientExecuted: false,
    browserExecuted: false,
    pixelComparisonExecuted: false,
  });

  const evidence = baselineArtifacts.contentDocuments['evidence.json'];
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.outputSet.reportOutsideOutputSet, true);
  assert.equal(evidence.report.outputSetMember, false);
  assert.deepEqual(evidence.totals, baselineArtifacts.totals);
  assert.equal(evidence.totals.totalInputPins, 44);
  assert.equal(evidence.totals.primaryInputPins, 29);
  assert.equal(evidence.totals.currentSourcePins, 15);
  assert.equal(evidence.totals.pinnedBytes, 133412722);
  assert.equal(evidence.totals.grsArchives, 13);
  assert.equal(evidence.totals.grsEntries, 1089);
  assert.equal(evidence.totals.grsDecodedBytes, 121280150);
  assert.equal(evidence.totals.loginUiVectors, 7);
  assert.equal(evidence.totals.frozenProtocolChecks, 14);
  assert.equal(evidence.totals.currentSourceBytes, 1458843);
  assert.equal(evidence.totals.sourceAnchors, 101);
  assert.equal(evidence.totals.appearanceMatrixCases, 192);
  assert.equal(evidence.totals.facePages, 39);
  assert.equal(evidence.totals.faceDirectPngEntries, 38);
  assert.equal(evidence.totals.faceDdsFallbackCount, 1);
  assert.equal(evidence.totals.playerNifs, 22);
  assert.equal(evidence.totals.playerNifBlocks, 14542);
  assert.equal(evidence.totals.playerNifParsedBlocks, 13522);
  assert.equal(evidence.totals.playerNifRawOnlyBlocks, 1020);
  assert.equal(evidence.totals.playerNifShapes, 2892);
  assert.equal(evidence.totals.playerNifLodNodes, 22);
  assert.equal(evidence.totals.playerNifLodLevels, 44);
  assert.equal(evidence.totals.playerEyeDummyNodes, 88);
  assert.equal(evidence.totals.implementationRequirements, 8);
  assert.equal(evidence.totals.openResiduals, 8);
  assert.equal(evidence.totals.protocolBoundaryGaps, 5);
  assert.equal(evidence.totals.protocolResponseVectors, 10);
  assert.equal(evidence.totals.protocolLoginStateModels, 15);
  assert.equal(evidence.totals.prohibitedClaims, 6);
  assert.equal(evidence.grades.overall, 'C');
  assert.equal(evidence.grades.originalRuntimeWireVisualPixelEquivalence, 'C-open');
  assert.equal(evidence.closureSummary.runtimeClaim, false);
  assert.equal(evidence.closureSummary.originalClientBrowserWireStatePixelAcceptanceClosed, false);
  assert.equal(evidence.closureSummary.playerNifStructuralCensusClosed, true);
  assert.equal(evidence.historicalCorrections.length, 6);

  const assertions = baselineArtifacts.invariants.assertions;
  assert.equal(assertions.total, 53);
  assert.equal(assertions.total, baselineArtifacts.invariants.results.length);
  assert.equal(assertions.passed, assertions.total);
  assert.equal(assertions.failed, 0);
  assert.equal(assertions.uniqueIds, assertions.total);
  assert.equal(
    new Set(baselineArtifacts.invariants.results.map((row) => row.id)).size,
    assertions.total,
  );
  assert.ok(
    baselineArtifacts.invariants.results.every((row) => row.passed === true),
  );
  assert.equal(
    baselineArtifacts.invariants.results[33].assertion,
    'default base visual slot groups and appearance boundary exact',
  );

  const manifest = baselineArtifacts.manifestDocument;
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.fileCount, 6);
  assert.equal(manifest.inputPinCount, 44);
  assert.equal(manifest.primaryInputPinCount, 29);
  assert.equal(manifest.currentSourcePinCount, 15);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(Object.keys(manifest.files), CONTENT_OUTPUT_NAMES);
  assert.equal(manifest.files['manifest.json'], undefined);
  assert.equal(manifest.assertionIds.length, assertions.total);
  assert.ok(CONTENT_OUTPUT_NAMES.every((name) => (
    manifest.files[name].bytes === baselineHashes[name].bytes
      && manifest.files[name].lines === baselineHashes[name].lines
      && manifest.files[name].sha256 === baselineHashes[name].sha256
  )));
  assert.deepEqual(
    verifyManifestDocument(
      manifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.contentDocuments['input-pins.json'],
    ),
    {
      matched: true,
      contentFileCount: 5,
      assertionCount: assertions.total,
      inputPinCount: 44,
      primaryInputPinCount: 29,
      currentSourcePinCount: 15,
      manifestSelfExcluded: true,
    },
  );

  const mutatedEvidence = cloneDocument('evidence.json');
  mutatedEvidence.readonlyBoundary.verifierNetworkUsed = true;
  mutatedEvidence.totals.protocolLoginStateModels = 1;
  mutatedEvidence.outputSet.files = ['evidence.json'];

  const mutatedPins = cloneDocument('input-pins.json');
  mutatedPins.primaryPins[0].matched = false;

  const mutatedLogin = cloneDocument('login-channel-state-contract.json');
  mutatedLogin.binaryAnalysis.pe.sectionCount = 4;
  mutatedLogin.binaryAnalysis.spans.pop();
  mutatedLogin.grsResources.totals.entryCount = 1;
  mutatedLogin.protocolVectors.login.stateModels.pop();
  mutatedLogin.protocolVectors.boundaryGaps.pop();
  mutatedLogin.currentWebAudit.anchors.pop();

  const mutatedAppearance = cloneDocument(
    'character-roster-appearance-contract.json',
  );
  mutatedAppearance.appearanceMatrix.caseCount = 1;
  mutatedAppearance.currentWebBoundary.defaultBaseVisualSlotGroups[1] =
    ['H', 'a', 'i', 'r'];
  mutatedAppearance.appearanceMatrix.firstCell.visibleGroups.pop();
  mutatedAppearance.facePages.rows.pop();
  mutatedAppearance.nativePlayerNifCensus.aggregate.nifCount = 21;
  mutatedAppearance.nativePlayerNifCensus.p0001Hq.blockCount = 999;

  const mutatedImplementation = cloneDocument('implementation-contract.json');
  mutatedImplementation.residuals[0].status = 'closed';
  mutatedImplementation.implementationRequirements.pop();
  mutatedImplementation.staticState.appearanceCasesResolved = 0;

  assert.throws(
    () => verifyArtifactInvariants({
      evidence: mutatedEvidence,
      inputPinsDocument: mutatedPins,
      loginContract: mutatedLogin,
      appearanceContract: mutatedAppearance,
      implementationContract: mutatedImplementation,
    }),
    (error) => {
      if (
        !(error instanceof E189Error)
        || error.code !== 'artifact-invariant-failed'
      ) {
        return false;
      }
      return [
        'E189-A007',
        'E189-A011',
        'E189-A013',
        'E189-A014',
        'E189-A016',
        'E189-A018',
        'E189-A022',
        'E189-A023',
        'E189-A032',
        'E189-A034',
        'E189-A035',
        'E189-A037',
        'E189-A038',
        'E189-A040',
        'E189-A043',
        'E189-A044',
        'E189-A050',
        'E189-A051',
        'E189-A053',
      ].every((id) => error.message.includes(id));
    },
  );

  const mutatedManifest = structuredClone(manifest);
  mutatedManifest.round = 1;
  mutatedManifest.files['evidence.json'].sha256 = '0'.repeat(64);
  mutatedManifest.assertions.total -= 1;
  mutatedManifest.totals.protocolLoginStateModels = 1;
  mutatedManifest.inputPinCount = 43;
  mutatedManifest.primaryInputPinCount = 28;
  mutatedManifest.currentSourcePinCount = 14;
  mutatedManifest.selfExcluded = false;
  mutatedManifest.expectedFiles.pop();
  mutatedManifest.report.path = 'wrong-report-path.md';
  mutatedManifest.files['manifest.json'] = {
    kind: 'self',
    bytes: 1,
    lines: 1,
    sha256: '0'.repeat(64),
  };
  assert.throws(
    () => verifyManifestDocument(
      mutatedManifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.contentDocuments['input-pins.json'],
    ),
    (error) => (
      error instanceof E189Error
        && error.code === 'manifest-mismatch'
        && error.message.includes('manifest-metadata')
        && error.message.includes('manifest-exact-set')
        && error.message.includes('manifest-self-exclusion')
        && error.message.includes('manifest-file-evidence.json')
        && error.message.includes('manifest-input-pins')
        && error.message.includes('manifest-assertions')
        && error.message.includes('manifest-totals')
    ),
  );
});

test('E189 CLI writes atomically, stays byte-stable and enforces strict modes', () => {
  const firstRun = parseStdout(baselineRun);
  assert.equal(firstRun.mode, 'write');
  assert.equal(firstRun.outputSource, 'environment');
  assert.deepEqual(firstRun.assertions, baselineArtifacts.invariants.assertions);
  assert.deepEqual(firstRun.assertionIds, baselineArtifacts.manifestDocument.assertionIds);
  assert.equal(firstRun.readback.checked, 6);
  assert.equal(firstRun.readback.matched, 6);
  assert.equal(firstRun.readback.manifestSelfExcluded, true);
  assert.deepEqual(firstRun.derived, baselineArtifacts.derived);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);

  const secondDirectory = path.join(temporaryRoot, 'second-write');
  const secondRun = runCli(['--write'], secondDirectory);
  assert.equal(secondRun.status, 0, secondRun.stderr);
  assert.equal(secondRun.stderr, '');
  const secondPayload = parseStdout(secondRun);
  assert.equal(secondPayload.mode, 'write');
  assert.deepEqual(secondPayload.files, firstRun.files);
  assert.deepEqual(outputIdentities(secondDirectory), baselineHashes);
  assert.deepEqual(
    outputBuffers(secondDirectory),
    outputBuffers(baselineDirectory),
  );
  assert.deepEqual(workspaceSiblingNoise(secondDirectory), []);

  const rewriteRun = runCli(['--write'], baselineDirectory);
  assert.equal(rewriteRun.status, 0, rewriteRun.stderr);
  assert.deepEqual(outputIdentities(baselineDirectory), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);

  for (const name of OUTPUT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineDirectory, name));
    assert.ok(buffer.equals(baselineArtifacts.expectedBuffers[name]));
    const text = buffer.toString('utf8');
    assert.equal(stableJson(JSON.parse(text)), text);
    assert.equal(text.endsWith('\n'), true);
    assert.equal(text.includes('\r'), false);
  }
  const manifest = JSON.parse(
    fs.readFileSync(path.join(baselineDirectory, 'manifest.json'), 'utf8'),
  );
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.files['manifest.json'], undefined);
  assert.equal(
    fs.readFileSync(path.join(baselineDirectory, 'manifest.json'), 'utf8')
      .includes(baselineHashes['manifest.json'].sha256),
    false,
  );

  const verifyRun = runCli(['--verify'], baselineDirectory);
  const verifyPayload = parseStdout(verifyRun);
  const noArgRun = runCli([], baselineDirectory);
  const noArgPayload = parseStdout(noArgRun);
  assert.equal(verifyPayload.mode, 'readback');
  assert.equal(noArgPayload.mode, 'readback');
  assert.equal(verifyPayload.outputSource, 'environment');
  assert.equal(noArgPayload.outputSource, 'environment');
  const comparable = (payload) => ({
    assertions: payload.assertions,
    assertionIds: payload.assertionIds,
    derived: payload.derived,
    files: payload.files,
    manifest: payload.manifest,
    readback: payload.readback,
    totals: payload.totals,
  });
  assert.deepEqual(comparable(verifyPayload), comparable(noArgPayload));
  assert.deepEqual(verifyPayload.files, Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      {
        ...baselineHashes[name],
        path: `${OUTPUT_LOGICAL_ROOT}/${name}`,
      },
    ]),
  ));

  for (const args of [[], ['--verify']]) {
    const defaultRun = runCli(args, null, { useEnvironment: false });
    const defaultPayload = parseStdout(defaultRun);
    assert.equal(defaultPayload.mode, 'readback');
    assert.equal(defaultPayload.outputSource, 'default');
    assert.deepEqual(defaultPayload.files, verifyPayload.files);
    assert.deepEqual(defaultPayload.readback, verifyPayload.readback);
  }

  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  for (const invalid of [
    ['--audit'],
    ['--help'],
    ['--verify', '--write'],
    ['--write', '--verify'],
    ['write'],
    ['--write', '.'],
    ['--verify', 'some-dir'],
    ['--write', 'extra-one', 'extra-two'],
  ]) {
    assert.throws(
      () => assertSupportedArguments(invalid),
      (error) => (
        error instanceof E189Error
          && error.code === 'unsupported-arguments'
      ),
    );
  }
  assertCliFailure(
    runCli(['--audit'], baselineDirectory),
    'unsupported-arguments',
  );
  assertCliFailure(
    runCli(['--write', 'some-dir'], baselineDirectory),
    'unsupported-arguments',
  );
});

test('E189 output gates reject tamper, missing, extra, non-regular, link and secret content', () => {
  const expectedTexts = baselineArtifacts.expectedTexts;
  const expectedBuffers = baselineArtifacts.expectedBuffers;

  const tampered = copyOutput('tampered-output');
  fs.appendFileSync(path.join(tampered, 'evidence.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(tampered, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E189Error && error.code === 'output-content-mismatch'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], tampered),
    'output-content-mismatch',
  );

  const malformed = copyOutput('malformed-json');
  fs.writeFileSync(
    path.join(malformed, 'implementation-contract.json'),
    '{not-json',
    'utf8',
  );
  assert.throws(
    () => verifyExpectedOutputs(malformed, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E189Error && error.code === 'output-content-mismatch'
    ),
  );

  const nonStable = copyOutput('non-stable-json');
  const evidencePath = path.join(nonStable, 'evidence.json');
  const parsedEvidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));
  fs.writeFileSync(
    evidencePath,
    `${JSON.stringify(parsedEvidence, null, 4)}\n`,
    'utf8',
  );
  assert.throws(
    () => verifyExpectedOutputs(nonStable, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E189Error && error.code === 'output-content-mismatch'
    ),
  );

  const extra = copyOutput('extra-output');
  fs.writeFileSync(path.join(extra, 'sentinel.txt'), 'unexpected\n');
  const extraShape = inspectOutputDirectory(extra);
  assert.deepEqual(extraShape.unexpectedEntries, ['sentinel.txt']);
  assert.throws(
    () => rejectUnsafeOutputShape(extraShape),
    (error) => (
      error instanceof E189Error && error.code === 'output-shape-violation'
    ),
  );
  assert.throws(
    () => verifyExpectedOutputs(extra, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E189Error && error.code === 'unexpected-output-entries'
    ),
  );
  assertCliFailure(
    runCli(['--write'], extra),
    'output-shape-violation',
  );
  assert.deepEqual(workspaceSiblingNoise(extra), []);

  const missing = copyOutput('missing-output');
  fs.rmSync(path.join(missing, 'implementation-contract.json'));
  const missingShape = inspectOutputDirectory(missing);
  assert.deepEqual(missingShape.missingExpectedEntries, [
    'implementation-contract.json',
  ]);
  assert.throws(
    () => verifyExpectedOutputs(missing, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E189Error && error.code === 'missing-output-entries'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], missing),
    'readback-incomplete',
  );

  const nonRegular = copyOutput('non-regular-output');
  const evidenceTarget = path.join(nonRegular, 'evidence.json');
  fs.rmSync(evidenceTarget);
  fs.mkdirSync(evidenceTarget);
  const nonRegularShape = inspectOutputDirectory(nonRegular);
  assert.deepEqual(nonRegularShape.expectedNonRegularEntryDetails, [
    { kind: 'directory', name: 'evidence.json' },
  ]);
  assert.throws(
    () => verifyExpectedOutputs(nonRegular, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E189Error
        && error.code === 'non-regular-output-entries'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], nonRegular),
    'output-shape-violation',
  );

  const fileRoot = path.join(temporaryRoot, 'not-a-directory.txt');
  fs.writeFileSync(fileRoot, 'plain file\n');
  const fileShape = inspectOutputDirectory(fileRoot);
  assert.equal(fileShape.directoryError, 'output-directory-is-not-a-directory');
  assert.throws(
    () => rejectUnsafeOutputShape(fileShape),
    (error) => (
      error instanceof E189Error
        && error.code === 'output-directory-is-not-a-directory'
    ),
  );

  const absent = path.join(temporaryRoot, 'absent-output');
  const absentShape = inspectOutputDirectory(absent);
  assert.equal(absentShape.exists, false);
  assert.deepEqual(absentShape.missingExpectedEntries, OUTPUT_NAMES);
  assertCliFailure(
    runCli(['--verify'], absent),
    'readback-incomplete',
  );

  const linkedRoot = path.join(temporaryRoot, 'linked-root');
  createDirectoryLink(baselineDirectory, linkedRoot);
  try {
    const linkedShape = inspectOutputDirectory(linkedRoot);
    assert.equal(
      linkedShape.directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assert.throws(
      () => rejectUnsafeOutputShape(linkedShape),
      (error) => (
        error instanceof E189Error
          && error.code === 'output-directory-is-symlink-or-junction'
      ),
    );
    assertCliFailure(
      runCli(['--verify'], linkedRoot),
      'output-directory-is-symlink-or-junction',
    );
    assertCliFailure(
      runCli(['--write'], linkedRoot),
      'output-directory-is-symlink-or-junction',
    );
  } finally {
    removeLink(linkedRoot);
  }

  const linkedLeaf = copyOutput('linked-leaf');
  const leafPath = path.join(linkedLeaf, 'evidence.json');
  const leafTarget = path.join(temporaryRoot, 'leaf-target');
  fs.rmSync(leafPath);
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    const leafShape = inspectOutputDirectory(linkedLeaf);
    assert.deepEqual(leafShape.expectedNonRegularEntryDetails, [
      { kind: 'symlink-or-junction', name: 'evidence.json' },
    ]);
    assert.throws(
      () => verifyExpectedOutputs(linkedLeaf, expectedTexts, expectedBuffers),
      (error) => (
        error instanceof E189Error
          && error.code === 'non-regular-output-entries'
      ),
    );
    assertCliFailure(
      runCli(['--write'], linkedLeaf),
      'output-shape-violation',
    );
  } finally {
    removeLink(leafPath);
  }

  const secret = copyOutput('secret-output');
  const secretEvidence = cloneDocument('evidence.json');
  secretEvidence.syntheticSecretNote =
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz';
  const secretText = stableJson(secretEvidence);
  const secretBuffer = Buffer.from(secretText, 'utf8');
  fs.writeFileSync(path.join(secret, 'evidence.json'), secretBuffer);
  assert.throws(
    () => verifyExpectedOutputs(
      secret,
      {
        ...expectedTexts,
        'evidence.json': secretText,
      },
      {
        ...expectedBuffers,
        'evidence.json': secretBuffer,
      },
    ),
    (error) => (
      error instanceof E189Error && error.code === 'secret-pattern-detected'
    ),
  );
});

test('E189 atomic writer restores prior bytes and removes stage/backup noise', () => {
  const target = path.join(temporaryRoot, 'atomic-target');
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  const marker = Buffer.from(
    '\n{"atomicRollbackSentinel":"preserve-exactly"}\n',
    'utf8',
  );
  fs.appendFileSync(
    path.join(target, 'implementation-contract.json'),
    marker,
  );
  const oldBuffers = outputBuffers(target);
  const oldHashes = outputIdentities(target);

  for (const failpoint of [
    'after-stage-ready',
    'after-backup',
    'after-switch',
    'after-verify',
  ]) {
    assert.throws(
      () => writeArtifactsAtomically(
        target,
        baselineArtifacts,
        { failpoint },
      ),
      (error) => (
        error instanceof E189Error
        && error.code === 'injected-write-failure'
        && error.message.includes(failpoint)
      ),
      failpoint,
    );
    assert.deepEqual(outputBuffers(target), oldBuffers, failpoint);
    assert.deepEqual(outputIdentities(target), oldHashes, failpoint);
    assert.deepEqual(workspaceSiblingNoise(target), [], failpoint);
  }

  assert.throws(
    () => writeArtifactsAtomically(
      target,
      baselineArtifacts,
      {
        hooks: {
          'after-switch': () => {
            throw new Error('injected-hook-failure');
          },
        },
      },
    ),
    /injected-hook-failure/u,
  );
  assert.deepEqual(outputBuffers(target), oldBuffers);
  assert.deepEqual(workspaceSiblingNoise(target), []);

  assert.throws(
    () => writeArtifactsAtomically(
      target,
      baselineArtifacts,
      { failpoint: 'not-a-failpoint' },
    ),
    (error) => (
      error instanceof E189Error
        && error.code === 'unsupported-write-failpoint'
    ),
  );
  assert.deepEqual(outputBuffers(target), oldBuffers);

  writeArtifactsAtomically(target, baselineArtifacts);
  assert.deepEqual(outputIdentities(target), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(target), []);

  const absentTarget = path.join(temporaryRoot, 'atomic-absent');
  assert.throws(
    () => writeArtifactsAtomically(
      absentTarget,
      baselineArtifacts,
      { failpoint: 'after-switch' },
    ),
    (error) => (
      error instanceof E189Error
        && error.code === 'injected-write-failure'
    ),
  );
  assert.equal(fs.existsSync(absentTarget), false);
  assert.deepEqual(workspaceSiblingNoise(absentTarget), []);
});

test('E189 all 44 pins and both pin groups fail closed independently', () => {
  const pinnedCopyRoot = path.join(temporaryRoot, 'pinned-copy');
  copyPinnedFixture(pinnedCopyRoot);
  const copiedPrimary = verifyPinnedFiles(PRIMARY_INPUT_PINS, pinnedCopyRoot);
  const copiedCurrent = verifyPinnedFiles(CURRENT_SOURCE_PINS, pinnedCopyRoot);
  assert.equal(copiedPrimary.length, 29);
  assert.equal(copiedCurrent.length, 15);
  assert.ok(copiedPrimary.every((pin) => pin.matched === true));
  assert.ok(copiedCurrent.every((pin) => pin.matched === true));

  for (const [pins, label] of [
    [PRIMARY_INPUT_PINS, 'primary'],
    [CURRENT_SOURCE_PINS, 'current-source'],
  ]) {
    for (const pin of pins) {
      const pinPath = path.join(pinnedCopyRoot, ...pin.path.split('/'));
      const original = fs.readFileSync(pinPath);
      const mutated = Buffer.from(original);
      mutated[0] ^= 0x01;
      fs.writeFileSync(pinPath, mutated);
      assert.throws(
        () => verifyPinnedFiles([pin], pinnedCopyRoot),
        (error) => (
          error instanceof E189Error
            && error.code === 'input-pin-mismatch'
            && error.message.includes(pin.id)
        ),
        `${label}:${pin.id}`,
      );
      fs.writeFileSync(pinPath, original);
    }
  }
  assert.ok(
    verifyPinnedFiles(PRIMARY_INPUT_PINS, pinnedCopyRoot)
      .every((row) => row.matched === true),
  );
  assert.ok(
    verifyPinnedFiles(CURRENT_SOURCE_PINS, pinnedCopyRoot)
      .every((row) => row.matched === true),
  );

  const pinnedBuilt = buildArtifacts({ rootDirectory: pinnedCopyRoot });
  assert.equal(pinnedBuilt.manifestDocument.fileCount, 6);
  assert.deepEqual(
    pinnedBuilt.expectedBuffers,
    baselineArtifacts.expectedBuffers,
  );

  const primaryPin = PRIMARY_INPUT_PINS.find(
    (pin) => pin.id === 'character-assets-import',
  );
  const primaryPath = path.join(
    pinnedCopyRoot,
    ...primaryPin.path.split('/'),
  );
  const primaryOriginal = fs.readFileSync(primaryPath);
  const primaryMutated = Buffer.from(primaryOriginal);
  primaryMutated[0] ^= 0x01;
  fs.writeFileSync(primaryPath, primaryMutated);
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => (
      error instanceof E189Error
        && error.code === 'input-pin-mismatch'
        && error.message.includes(primaryPin.id)
    ),
  );
  fs.writeFileSync(primaryPath, primaryOriginal);

  const currentPin = CURRENT_SOURCE_PINS.find((pin) => pin.id === 'server-js');
  const currentPath = path.join(
    pinnedCopyRoot,
    ...currentPin.path.split('/'),
  );
  const currentOriginal = fs.readFileSync(currentPath);
  const currentMutated = Buffer.from(currentOriginal);
  currentMutated[0] ^= 0x01;
  fs.writeFileSync(currentPath, currentMutated);
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => (
      error instanceof E189Error
        && error.code === 'input-pin-mismatch'
        && error.message.includes(currentPin.id)
    ),
  );
  fs.writeFileSync(currentPath, currentOriginal);
  assert.equal(
    buildArtifacts({ rootDirectory: pinnedCopyRoot })
      .manifestDocument.fileCount,
    6,
  );

  const emptyPinRoot = path.join(temporaryRoot, 'empty-pin-root');
  fs.mkdirSync(emptyPinRoot);
  assert.throws(
    () => verifyPinnedFiles([INPUT_PINS[0]], emptyPinRoot),
    (error) => (
      error instanceof E189Error
        && error.code === 'input-missing'
        && error.message.includes(INPUT_PINS[0].id)
        && error.message.includes('ENOENT')
    ),
  );
  for (const unsafe of [
    '',
    '/absolute/path',
    'C:/absolute/path',
    '../outside',
    'gayax-web/../../outside',
  ]) {
    assert.throws(
      () => resolvePinnedPath(emptyPinRoot, unsafe),
      (error) => (
        error instanceof E189Error && error.code === 'unsafe-input-path'
      ),
      unsafe,
    );
  }

  for (const secretText of [
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
    '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
    'mysql://user:supersecret@example.invalid/database',
  ]) {
    assert.throws(
      () => assertNoSecretPatterns(secretText, 'synthetic-secret'),
      (error) => (
        error instanceof E189Error && error.code === 'secret-pattern-detected'
      ),
    );
  }
  assert.doesNotThrow(() => assertNoSecretPatterns('static evidence only', 'safe'));
});

test('E189 report, verifier, test and six outputs close as one evidence bundle', () => {
  assert.equal(fs.existsSync(reportPath), true, REPORT_RELATIVE_PATH);
  const reportText = fs.readFileSync(reportPath, 'utf8');
  assert.ok(reportText.length > 12000);
  assert.match(reportText, /^---\r?\n/u);
  assert.match(reportText, /evidenceId:\s*E189/u);
  assert.match(reportText, /round:\s*175/u);
  assert.match(reportText, /issue:\s*195/u);
  assert.match(reportText, /routeKey:\s*RR-01-U05\+RR-01-U07/u);
  assert.match(reportText, /staticOnly=true/u);
  assert.match(reportText, /runtimeClaim=false/u);
  assert.match(reportText, /outputSetMember=false/u);
  assert.match(
    reportText,
    new RegExp(
      `${baselineArtifacts.invariants.assertions.total}\\/${baselineArtifacts.invariants.assertions.total}`,
      'u',
    ),
  );
  for (const token of [
    '0x004570ba',
    '0x00440610',
    '0x00435ae0',
    '0x8001',
    'RR01U06-E87-R01',
    '1,089/1,089',
    '121,280,150',
    '14,542',
    '13,522',
    '1,020',
    '2,892',
    '192/192',
    '39',
    '38',
    '0546',
    '1458843',
    '1,458,843',
    '101',
    '53/53',
    'session.redeem',
    'travel.arrived',
  ]) {
    assert.ok(reportText.includes(token), `report missing ${token}`);
  }
  for (let index = 1; index <= 8; index += 1) {
    assert.ok(reportText.includes(`E189-R${String(index).padStart(2, '0')}`));
    assert.ok(reportText.includes(`E189-I${String(index).padStart(2, '0')}`));
  }
  for (let index = 1; index <= 5; index += 1) {
    assert.ok(reportText.includes(`E189-G${String(index).padStart(2, '0')}`));
  }
  assert.doesNotMatch(reportText, /AppData/iu);
  assert.doesNotMatch(reportText, /C:\\Users\\/iu);
  assert.doesNotMatch(reportText, /\/tmp\//iu);
  assert.equal(reportText.includes(temporaryRoot), false);
  assert.equal(reportText.includes(os.tmpdir()), false);
  assert.doesNotThrow(() => assertNoSecretPatterns(reportText, 'e189-report'));

  for (const name of OUTPUT_NAMES) {
    assert.ok(reportText.includes(name), `report missing ${name}`);
    assert.ok(
      reportText.includes(baselineHashes[name].sha256),
      `report missing SHA-256 for ${name}`,
    );
    assert.ok(
      reportText.includes(String(baselineHashes[name].bytes)),
      `report missing byte count for ${name}`,
    );
    assert.ok(
      reportText.includes(String(baselineHashes[name].lines)),
      `report missing line count for ${name}`,
    );
  }
  for (const [filePath, relativePath] of [
    [
      verifierPath,
      'gayax-web/scripts/verify-e189-login-lobby-roster-enter-world.mjs',
    ],
    [
      testPath,
      'gayax-web/test/e189-login-lobby-roster-enter-world.test.js',
    ],
  ]) {
    const identity = fileIdentity(filePath);
    assert.ok(reportText.includes(relativePath));
    assert.ok(reportText.includes(identity.sha256));
    assert.ok(reportText.includes(String(identity.bytes)));
    assert.ok(reportText.includes(String(identity.lines)));
  }
  assert.equal(fs.existsSync(DEFAULT_OUTPUT_DIRECTORY), true);
  assert.deepEqual(
    outputIdentities(DEFAULT_OUTPUT_DIRECTORY),
    baselineHashes,
  );
  assert.deepEqual(
    fs.readdirSync(DEFAULT_OUTPUT_DIRECTORY).sort(),
    [...OUTPUT_NAMES].sort(),
  );
});
