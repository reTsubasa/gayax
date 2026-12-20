import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  CURRENT_SOURCE_PINS,
  DEFAULT_OUTPUT_DIRECTORY,
  E190_ACCEPTANCE_COMMANDS,
  E190_DEPENDENCY_ORDER,
  E190_IMPLEMENTATION_REQUIREMENTS,
  E190_PROHIBITED_CLAIMS,
  E190_RESIDUALS,
  E190Error,
  GENERATED_AT,
  HOTBAR_LAYOUT,
  INPUT_PINS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  PACKET_SPECS,
  PRIMARY_INPUT_PINS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  SCRIPT_RELATIVE_PATH,
  TEST_RELATIVE_PATH,
  WEB_ANCHOR_SPECS,
  PROTOCOL_TOKEN_SEARCH_TERMS,
  analyzeBinaries,
  analyzeCurrentWebSources,
  assertNoSecretPatterns,
  assertPortableContent,
  assertSupportedArguments,
  buildArtifacts,
  buildCastResourceFixtures,
  buildCooldownFixtures,
  buildPacketFixtures,
  canonicalize,
  cooldownInsert,
  cooldownLookup,
  cooldownRemove,
  collectFrozenUpstream,
  computeCastCost,
  countLines,
  createCooldownState,
  decodePacket,
  decodeRawClientReads,
  encodeClientControlPacket,
  encodePacket,
  hex16,
  hex32,
  inspectOutputDirectory,
  lineCount,
  md5,
  modelActivateCooldown,
  modelCastEndCooldown,
  modelCastLifecycle,
  modelDeactivateCooldown,
  modelHotbarDigit,
  modelHotbarIncomingSlot,
  modelPageRefresh,
  modelPageWrapper,
  modelResourceNotification,
  modelSkillGate,
  modelStartCastCooldown,
  parseStabsStructures,
  rejectUnsafeOutputShape,
  resolveInputPath,
  resolvePinnedPath,
  sha256,
  stableJson,
  verifyArtifactInvariants,
  verifyExpectedOutputs,
  verifyManifestDocument,
  verifyPinnedBuffer,
  verifyPinnedFiles,
  writeArtifactsAtomically,
} from '../scripts/verify-e190-hotbar-cast-cooldown-resource-closure.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(repoRoot, ...SCRIPT_RELATIVE_PATH.split('/'));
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
    env.GAYAX_E190_OUTPUT_DIR = outputDirectory;
  } else {
    delete env.GAYAX_E190_OUTPUT_DIR;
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
  assert.match(result.stderr, new RegExp(`E190Error: ${code}`, 'u'));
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
  if (!fs.existsSync(parent)) return [];
  return fs.readdirSync(parent).filter((entry) => (
    entry.startsWith('.gayax-e190-stage-')
    || entry.startsWith(`${baseName}.gayax-e190-backup-`)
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

function cloneDocuments() {
  return Object.fromEntries(
    OUTPUT_NAMES
      .filter((name) => name !== 'manifest.json')
      .map((name) => [name, cloneDocument(name)]),
  );
}

function assertInvariantFailure(mutator, expectedIds) {
  const documents = cloneDocuments();
  mutator(documents);
  assert.throws(
    () => verifyArtifactInvariants({
      evidence: documents['evidence.json'],
      inputPinsDocument: documents['input-pins.json'],
      hotbarInputCastContract:
        documents['hotbar-input-cast-contract.json'],
      castCooldownResourceContract:
        documents['cast-cooldown-resource-contract.json'],
      implementationContract:
        documents['implementation-contract.json'],
    }),
    (error) => {
      if (
        !(error instanceof E190Error)
        || error.code !== 'artifact-invariant-failed'
      ) {
        return false;
      }
      return expectedIds.every((id) => error.message.includes(id));
    },
  );
}

function copyPinnedFixture(rootDirectory) {
  for (const inputPin of INPUT_PINS) {
    const sourcePath = resolveInputPath(inputPin, repoRoot);
    const destination = path.join(
      rootDirectory,
      ...inputPin.path.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(sourcePath, destination);
  }
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let baselineRun;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e190-test-'),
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
    || !path.basename(resolvedRoot).startsWith('gayax-e190-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E190 metadata, serialization, 21 input pins and direct helpers stay exact', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(md5(''), 'd41d8cd98f00b204e9800998ecf8427e');
  assert.equal(hex16(0x00b2), '0x00b2');
  assert.equal(hex32(0x004f90d0), '0x004f90d0');
  assert.equal(countLines(''), 0);
  assert.equal(countLines('one\ntwo\n'), 2);
  assert.equal(countLines('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');

  assert.equal(ROUND.evidenceId, 'E190');
  assert.deepEqual(ROUND.dependencyEvidenceIds, ['E130', 'E151', 'E164', 'E83']);
  assert.equal(ROUND.round, 176);
  assert.equal(ROUND.issue, 198);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-06+RR-07+RR-11+RR-16');
  assert.deepEqual(ROUND.routeIds, ['RR-06', 'RR-07', 'RR-11', 'RR-16']);
  assert.equal(ROUND.unitIds, null);
  assert.equal(
    ROUND.status,
    'static-contract-recomputed-current-web-audited-residuals-open',
  );
  assert.equal(
    ROUND.title,
    'E190 hotbar input cast cooldown and resource protocol closure evidence',
  );
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');

  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierServiceStartStop, false);
  assert.equal(READONLY_BOUNDARY.verifierDatabaseUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierGuiUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierBrowserUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierClientExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierServerExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierBinaryExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierCompilerExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierPacketCaptureUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierInjectionUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierSubagentSpawned, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.sharedIndexesModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.existingEvidenceModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.githubWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.originalBinariesReadOnly, true);

  assert.deepEqual(OUTPUT_NAMES, [
    'input-pins.json',
    'hotbar-input-cast-contract.json',
    'cast-cooldown-resource-contract.json',
    'implementation-contract.json',
    'evidence.json',
    'manifest.json',
  ]);
  assert.deepEqual(OUTPUT_SCHEMAS, {
    'input-pins.json': 'gayax.e190.input-pins.v1',
    'hotbar-input-cast-contract.json':
      'gayax.e190.hotbar-input-cast-contract.v1',
    'cast-cooldown-resource-contract.json':
      'gayax.e190.cast-cooldown-resource-contract.v1',
    'implementation-contract.json':
      'gayax.e190.implementation-contract.v1',
    'evidence.json': 'gayax.e190.evidence.v1',
    'manifest.json': 'gayax.e190.manifest.v1',
  });
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e190-hotbar-cast-cooldown-resource-closure',
  );
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY,
    path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e190-hotbar-cast-cooldown-resource-closure',
    ),
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-176-RR-06-RR-07-RR-11-RR-16-E190-快捷栏输入施法冷却与资源协议闭环.md',
  );

  assert.equal(PRIMARY_INPUT_PINS.length, 15);
  assert.equal(new Set(PRIMARY_INPUT_PINS.map((row) => row.id)).size, 15);
  assert.equal(new Set(PRIMARY_INPUT_PINS.map((row) => row.path)).size, 15);
  assert.equal(CURRENT_SOURCE_PINS.length, 6);
  assert.equal(new Set(CURRENT_SOURCE_PINS.map((row) => row.id)).size, 6);
  assert.equal(new Set(CURRENT_SOURCE_PINS.map((row) => row.path)).size, 6);
  assert.equal(INPUT_PINS.length, 21);
  assert.equal(new Set(INPUT_PINS.map((row) => row.id)).size, 21);
  assert.deepEqual(
    PRIMARY_INPUT_PINS.map((row) => row.id),
    [
      'client-binary',
      'zoned-binary',
      'e130-contract',
      'e130-evidence',
      'e130-residuals',
      'e130-manifest',
      'e151-contract',
      'e151-evidence',
      'e151-residuals',
      'e151-manifest',
      'e164-contract',
      'e164-evidence',
      'e164-residuals',
      'e164-manifest',
      'e83-evidence',
    ],
  );
  assert.deepEqual(
    CURRENT_SOURCE_PINS.map((row) => row.id),
    [
      'web-input-keymap',
      'web-skill-ui',
      'web-game-app',
      'web-rf-w051-gameplay-state',
      'web-combat-resource-feedback',
      'web-realtime',
    ],
  );

  const primaryPins = verifyPinnedFiles(PRIMARY_INPUT_PINS);
  const currentSourcePins = verifyPinnedFiles(CURRENT_SOURCE_PINS);
  assert.ok(primaryPins.every((row) => row.matched === true));
  assert.ok(currentSourcePins.every((row) => row.matched === true));
  assert.deepEqual(
    primaryPins.map((row) => [row.id, row.bytes, row.lines, row.sha256]),
    PRIMARY_INPUT_PINS.map((row) => [
      row.id,
      row.bytes,
      row.lines,
      row.sha256,
    ]),
  );

  const inputPins = baselineArtifacts.contentDocuments['input-pins.json'];
  assert.equal(inputPins.primaryPinCount, 15);
  assert.equal(inputPins.currentSourcePinCount, 6);
  assert.equal(inputPins.totalPinCount, 21);
  assert.equal(inputPins.primaryPinsSha256, sha256(stableJson(primaryPins)));
  assert.equal(
    inputPins.currentSourcePinsSha256,
    sha256(stableJson(currentSourcePins)),
  );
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

  assert.equal(PACKET_SPECS.length, 11);
  assert.equal(HOTBAR_LAYOUT.activeSlotCount, 100);
  assert.equal(HOTBAR_LAYOUT.provisionedSlotCount, 101);
  assert.equal(WEB_ANCHOR_SPECS.length, 39);
  assert.equal(PROTOCOL_TOKEN_SEARCH_TERMS.length, 25);
  assert.equal(
    baselineArtifacts.invariants.assertions.total,
    44,
  );
});

test('E190 binary anchors, STABS, dispatch and eleven packet fixtures stay exact', () => {
  const contract =
    baselineArtifacts.contentDocuments['hotbar-input-cast-contract.json'];
  const binary = contract.binaryAnalysis;
  assert.equal(contract.staticOnly, true);
  assert.equal(contract.runtimeClaim, false);
  assert.equal(contract.clientBinary.bytes, 4337664);
  assert.equal(
    contract.clientBinary.sha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );
  assert.equal(contract.zonedBinary.bytes, 3380823);
  assert.equal(
    contract.zonedBinary.sha256,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  );
  assert.equal(binary.allMatched, true);
  assert.equal(binary.client.format, 'PE32 little-endian i386');
  assert.equal(binary.client.imageBase, '0x00400000');
  assert.equal(binary.client.sectionCount, 5);
  assert.equal(binary.client.spanCount, 16);
  assert.equal(binary.client.dispatchTables.length, 6);
  assert.equal(binary.client.dispatch.length, 11);
  assert.equal(binary.client.calls.length, 10);
  assert.ok(binary.client.spans.every((row) => row.matched === true));
  assert.ok(binary.client.dispatch.every((row) => row.matched === true));
  assert.ok(binary.client.calls.every((row) => row.matched === true));
  assert.equal(binary.zoned.format, 'ELF32 little-endian ET_EXEC EM_386');
  assert.equal(binary.zoned.programHeaderCount, 6);
  assert.equal(binary.zoned.spanCount, 18);
  assert.equal(binary.zoned.calls.length, 45);
  assert.equal(binary.zoned.constructors.length, 11);
  assert.equal(binary.zoned.stabs.length, 11);
  assert.ok(binary.zoned.spans.every((row) => row.matched === true));
  assert.ok(binary.zoned.calls.every((row) => row.matched === true));
  assert.ok(binary.zoned.constructors.every((row) => row.matched === true));

  const dispatch = Object.fromEntries(
    binary.client.dispatch.map((row) => [row.key, row]),
  );
  assert.equal(dispatch.playerRecast.resolvedTarget, '0x0045fa32');
  assert.equal(dispatch.playerRecast.defaultResolved, true);
  assert.equal(dispatch.playerRecast.wrapperCall, null);
  assert.equal(dispatch.castHit.wrapperCall.actualTarget, '0x0046c4a0');
  assert.equal(dispatch.casterHit.wrapperCall.actualTarget, '0x0046c4a0');
  assert.equal(dispatch.startCast.wrapperCall.actualTarget, '0x0046bef0');
  assert.equal(dispatch.badCast.wrapperCall.actualTarget, '0x0044abe0');
  assert.equal(dispatch.castEnd.wrapperCall.actualTarget, '0x0046dba0');
  assert.equal(dispatch.deactivateCast.wrapperCall.actualTarget, '0x0044d2c0');
  assert.equal(dispatch.activateCast.wrapperCall.actualTarget, '0x0044d360');

  const zonedBuffer = fs.readFileSync(
    resolveInputPath(
      PRIMARY_INPUT_PINS.find((row) => row.id === 'zoned-binary'),
      repoRoot,
    ),
  );
  const parsedStabs = parseStabsStructures(zonedBuffer);
  assert.equal(parsedStabs.length, 11);
  assert.ok(parsedStabs.every((row) => (
    row.occurrences === 3
      && row.fields.every((field) => ![
        'magic_number',
        'PktLen',
        'opcode',
        'timecode',
      ].includes(field.name))
  )));
  assert.deepEqual(
    parsedStabs.map((row) => [row.name, row.bytes, row.fields.length]),
    [
      ['StartCastMsg', 18, 5],
      ['CastHit', 18, 5],
      ['CasterHit', 24, 6],
      ['BadCast', 18, 5],
      ['CastEnd', 24, 6],
      ['ActivateCast', 10, 1],
      ['DeactivateCast', 12, 2],
      ['PlayerRecast', 16, 2],
      ['NotifySkillExp', 28, 5],
      ['NotifyLevelSkillWarExp', 72, 16],
      ['UpdateSkillPointExp', 28, 6],
    ],
  );
  assert.deepEqual(
    parsedStabs.find((row) => row.name === 'PlayerRecast').paddingRanges,
    [{ offset: 10, bytes: 2 }],
  );
  assert.deepEqual(
    parsedStabs.find((row) => row.name === 'NotifyLevelSkillWarExp').paddingRanges,
    [
      { offset: 38, bytes: 2 },
      { offset: 50, bytes: 2 },
      { offset: 58, bytes: 2 },
      { offset: 70, bytes: 2 },
    ],
  );

  const packets = contract.packetFixtures.packets;
  assert.equal(packets.length, 11);
  assert.equal(contract.packetFixtures.framingSummary.allDeclaredPlusFour, true);
  assert.equal(contract.packetFixtures.framingSummary.fourByteTailCount, 11);
  assert.deepEqual(
    contract.packetFixtures.framingSummary.declaredShorterThanHeader,
    ['activateCast'],
  );
  assert.equal(
    contract.packetFixtures.framingSummary.playerRecastHasNoDedicatedHandler,
    true,
  );
  assert.equal(contract.packetFixtures.framingSummary.sharedHitHandlers, true);
  assert.equal(contract.packetFixtures.framingSummary.expReadersMissingSpawnId, true);
  assert.ok(packets.every((row) => (
    row.wireBytes === row.declaredLength + 4
      && row.postDeclaredBytes === 4
      && row.postDeclaredHex.length === 8
      && row.decoded.magic === '0xb38c'
      && row.decoded.wireLength === row.wireBytes
  )));
  assert.deepEqual(
    packets.map((row) => [
      row.key,
      row.opcode,
      row.declaredLength,
      row.wireBytes,
    ]),
    [
      ['startCast', '0x000b', 14, 18],
      ['castHit', '0x000c', 14, 18],
      ['casterHit', '0x0050', 20, 24],
      ['badCast', '0x000d', 14, 18],
      ['castEnd', '0x0116', 20, 24],
      ['deactivateCast', '0x00b1', 8, 12],
      ['activateCast', '0x00b2', 6, 10],
      ['playerRecast', '0x004f', 12, 16],
      ['notifySkillExp', '0x0131', 24, 28],
      ['notifyLevelSkillWarExp', '0x0133', 68, 72],
      ['updateSkillPointExp', '0x00a6', 24, 28],
    ],
  );
  assert.equal(
    packets.find((row) => row.key === 'activateCast').fixtureHex,
    '8cb30600b20034126500',
  );
  assert.equal(
    packets.find((row) => row.key === 'startCast').fixtureHex,
    '8cb30e000b00341202014e00030204030c00',
  );
  assert.equal(
    packets.find((row) => row.key === 'castEnd').fixtureHex,
    '8cb3140016013412020103024e0004034433221188776655',
  );

  const startPacket = packets.find((row) => row.key === 'startCast');
  assert.deepEqual(
    startPacket.rawReads.reads.map((row) => [
      row.label,
      row.offset,
      row.postDeclared,
      row.value,
    ]),
    [
      ['SpellId', '0x000a', false, 78],
      ['CastTime', '0x0010', true, 12],
    ],
  );
  assert.deepEqual(
    packets.find((row) => row.key === 'updateSkillPointExp')
      .rawReads.reads.map((row) => row.label),
    ['skillPoint', 'skillExp', 'skillExp100', 'upSkillPoint', 'skillExpDelta'],
  );
  assert.equal(
    packets.find((row) => row.key === 'updateSkillPointExp')
      .rawReads.reads.some((row) => row.label === 'SpawnId'),
    false,
  );

  const encoded = encodePacket('activateCast', { ArtId: 101 });
  assert.equal(encoded.toString('hex'), '8cb30600b20034126500');
  assert.deepEqual(decodePacket('activateCast', encoded), {
    key: 'activateCast',
    magic: '0xb38c',
    declaredLength: 6,
    wireLength: 10,
    opcode: '0x00b2',
    timecode: 0x1234,
    fields: { ArtId: 101 },
    postDeclaredHex: '34126500',
  });
  assert.equal(
    encodeClientControlPacket({ opcode: 0x8002, state: 100 }).sent,
    false,
  );
  assert.equal(
    encodeClientControlPacket({ opcode: 0x8002, state: 101 }).wireHex,
    '8cb308000280341201024e00',
  );
  assert.equal(
    encodeClientControlPacket({ opcode: 0x8007, state: 0 }).wireHex,
    '8cb308000780341201024e00',
  );
  assert.deepEqual(
    encodeClientControlPacket({
      opcode: 0x8007,
      state: 0,
      transportPresent: false,
    }).uninitializedRanges,
    [{ wireOffset: 6, bytes: 2, note: 'timecode producer-unwritten for null transport' }],
  );
  assert.equal(
    decodeRawClientReads(
      'updateSkillPointExp',
      Buffer.from(
        packets.find((row) => row.key === 'updateSkillPointExp').fixtureHex,
        'hex',
      ),
    ).reads.length,
    5,
  );

  const directBinary = analyzeBinaries({
    pinned: {
      byId: Object.fromEntries(INPUT_PINS.map((inputPin) => {
        const buffer = fs.readFileSync(resolveInputPath(inputPin, repoRoot));
        return [
          inputPin.id,
          {
            pin: inputPin,
            identity: verifyPinnedBuffer(inputPin, buffer),
            buffer,
          },
        ];
      })),
    },
  });
  assert.deepEqual(directBinary, binary);
});

test('E190 hotbar, skill gate, cooldown, cast cost and resource models stay exact', () => {
  assert.equal(modelHotbarDigit({ digit: 4, modifier: 'none', currentPage: 6 }).slot, 64);
  assert.deepEqual(
    modelHotbarDigit({ digit: 'Digit5', modifier: 'shift', currentPage: 2 }),
    {
      outcome: 'shift-page-set',
      page: 5,
      slot: null,
      setter: {
        accepted: true,
        changed: true,
        page: 5,
        event: 'ui-page-change',
        wrapDisplayHandled: true,
      },
      trace: ['modifier:shift', 'direct-page-setter:5'],
    },
  );
  assert.equal(
    modelHotbarDigit({ digit: 5, modifier: 'shift', uiPresent: false }).outcome,
    'shift-noop',
  );
  assert.equal(
    modelHotbarDigit({ digit: 7, modifier: 'ctrl', currentPage: 3 }).slot,
    47,
  );
  assert.equal(
    modelHotbarDigit({ digit: 1, modifier: 'ctrl', currentPage: 9, wrapEnabled: false }).slot,
    91,
  );
  assert.equal(
    modelHotbarDigit({ digit: 1, modifier: 'ctrl', currentPage: 9, wrapEnabled: true }).slot,
    1,
  );
  assert.deepEqual(modelPageWrapper({ direction: 'up', page: 9, flipFlag: 0 }), {
    changed: true,
    page: 0,
    flipFlag: 1,
    uiEventFlag69: 1,
    uiVtableCall: '0x64',
    refreshCalled: true,
    trace: ['up', 'flip:0->1', 'page:9->0', 'refresh'],
  });
  assert.equal(
    modelPageWrapper({
      direction: 'up',
      page: 2,
      flipFlag: 0,
      wrapGuardEnabled: true,
    }).changed,
    false,
  );
  assert.equal(
    modelPageWrapper({ direction: 'down', page: 2, flipFlag: 0 }).changed,
    false,
  );
  assert.deepEqual(modelPageRefresh({ page: 9, includeNextPage: true }).pages, [9, 0]);
  assert.equal(
    modelHotbarIncomingSlot({ opcode: 0x004e, slotIndex: 100 }).withinActiveRange,
    false,
  );
  assert.equal(
    modelHotbarIncomingSlot({ opcode: 0x004e, slotIndex: 101 })
      .uncheckedOutOfBoundsWrite,
    true,
  );

  const baseGate = { selfId: 1, currentId: 1, skillId: 78, targetId: 2 };
  assert.equal(modelSkillGate({ ...baseGate, currentId: 2 }).logCode, 0x4a);
  assert.equal(
    modelSkillGate({ ...baseGate, blockedMaskWord: 0x00043a8f }).outcome,
    'silent-blocked-mask',
  );
  assert.equal(
    modelSkillGate({ ...baseGate, blockedMaskWord: 0x00080000 }).outcome,
    'success-send-8007',
  );
  assert.equal(
    modelSkillGate({ ...baseGate, skillId: 0xfde9 }).outcome,
    'special-range-ui-return',
  );
  assert.equal(
    modelSkillGate({ ...baseGate, foundSkill: false }).outcome,
    'silent-skill-not-found',
  );
  assert.equal(
    modelSkillGate({ ...baseGate, targetFlagWord: 0x8000 }).errorCode,
    0xa8,
  );
  assert.equal(
    modelSkillGate({ ...baseGate, activeSkillId: 78 }).outcome,
    'silent-active-same-skill',
  );
  assert.equal(
    modelSkillGate({ ...baseGate, activeSkillId: 153 }).errorCode,
    0x9c,
  );
  assert.equal(
    modelSkillGate({ ...baseGate, cooldownResult: 2 }).outcome,
    'silent-cooldown',
  );
  assert.equal(
    modelSkillGate({ ...baseGate, targetId: 0, mode: 4 }).errorCode,
    0x6b,
  );
  assert.equal(
    modelSkillGate({
      ...baseGate,
      prerequisiteSlots: [{ id: 500, requiredLevel: 1 }],
      learnedSkills: Array.from(
        { length: 131 },
        (_, index) => ({ id: index === 130 ? 500 : index + 1, level: 1 }),
      ),
    }).prerequisiteChecks[0].scanned,
    131,
  );
  assert.equal(
    modelSkillGate({
      ...baseGate,
      prerequisiteSlots: [{ id: 500, requiredLevel: 1 }],
      learnedSkills: Array.from(
        { length: 132 },
        (_, index) => ({ id: index === 131 ? 500 : index + 1, level: 1 }),
      ),
    }).errorCode,
    0xaa,
  );
  assert.equal(
    modelSkillGate({
      ...baseGate,
      prerequisiteSlots: [{ id: 119, requiredLevel: 0xfe }],
      learnedSkills: [{ id: 119, level: 0 }],
    }).outcome,
    'success-send-8007',
  );

  const empty = createCooldownState();
  const directInsert = cooldownInsert(empty, {
    cooldownClass: 1,
    id: 78,
    durationValue: 12,
    tick: 1000,
  });
  assert.equal(directInsert.storedValue, 2200);
  assert.equal(cooldownLookup(directInsert, 78).cooldownResult, 1);
  assert.equal(cooldownRemove(directInsert, 78).changed, true);
  const class3Sentinel = cooldownInsert(empty, {
    cooldownClass: 3,
    id: 5,
    durationValue: 0xffffffff,
    tick: 1000,
  });
  assert.equal(class3Sentinel.sentinel, true);
  assert.equal(class3Sentinel.storedValue, 0xffffffff);
  assert.equal(class3Sentinel.trace.includes('class3:no-adjustment'), true);
  assert.equal(
    cooldownInsert(empty, {
      cooldownClass: 3,
      id: 5,
      durationValue: 21,
      tick: 1000,
    }).storedValue,
    1100,
  );

  const castContract =
    baselineArtifacts.contentDocuments['cast-cooldown-resource-contract.json'];
  const startModel = modelStartCastCooldown(
    empty,
    { SpellId: 78, CastTime: 12 },
    { tick: 1000 },
  );
  assert.equal(startModel.effectiveDurationMs, 2400);
  assert.equal(startModel.inserted.value, 3400);
  assert.equal(
    modelCastEndCooldown(startModel.state, {
      SpellId: 78,
      RecastTime: 1,
      DownTime: 1,
    }).hudAfter,
    '0x00008000',
  );
  assert.equal(
    modelDeactivateCooldown(startModel.state, {
      ArtId: 101,
      TimeLeft: 1,
    }).sentinelStored,
    true,
  );
  const withArt = cooldownInsert(empty, {
    cooldownClass: 2,
    id: 101,
    durationValue: 0xffffffff,
    tick: 0,
  });
  assert.equal(modelActivateCooldown(withArt, { ArtId: 101 }).removed, true);
  assert.equal(
    castContract.cooldownModels.helpers.class3Transform.sentinel.sentinel,
    true,
  );
  assert.equal(castContract.cooldownModels.entryLayout.bytes, 12);
  assert.equal(Object.keys(castContract.cooldownModels.lifecycle).length, 6);

  assert.equal(computeCastCost({ base: 100, modifier: 0 }).cost, 99);
  assert.equal(computeCastCost({ base: 100, modifier: 75 }).cost, 24);
  assert.equal(computeCastCost({ base: 100, modifier: 76 }).cost, 24);
  assert.equal(computeCastCost({ base: 100, modifier: -400 }).cost, 499);
  assert.equal(computeCastCost({ base: 100, modifier: -401 }).cost, 499);
  assert.equal(computeCastCost({ base: 1, modifier: 0 }).cost, 0);
  assert.throws(
    () => computeCastCost({ base: Number.NaN, modifier: 0 }),
    (error) => error instanceof E190Error && error.code === 'cast-cost-input-invalid',
  );
  assert.equal(
    computeCastCost({ base: 100, modifier: 0 }).factor,
    Math.fround(0.01),
  );

  const baseLife = {
    path: 'skill',
    elapsedMs: 1000,
    totalMs: 1000,
    mp: 100,
    sp: 100,
    mpCost: 25,
    spCost: 10,
    itemCount: 0,
  };
  assert.equal(
    modelCastLifecycle({ ...baseLife, elapsedMs: 999 }).mpAfter,
    100,
  );
  assert.equal(
    modelCastLifecycle(baseLife).effects.includes(
      'call:spawn_cast_msg_0x080a5308',
    ),
    true,
  );
  assert.equal(
    modelCastLifecycle({ ...baseLife, component: true }).mpAfter,
    75,
  );
  assert.equal(
    modelCastLifecycle({
      ...baseLife,
      component: true,
      failureStage: 'event-message',
    }).refunded,
    false,
  );
  assert.equal(
    modelCastLifecycle({
      ...baseLife,
      path: 'item',
      itemCount: 1,
      failureStage: 'make-cast',
    }).itemAfter,
    1,
  );
  assert.equal(
    modelCastLifecycle({
      ...baseLife,
      path: 'item',
      itemCount: 1,
      failureStage: 'make-bullet',
    }).refunded,
    false,
  );
  assert.equal(
    modelResourceNotification({
      resource: 'hp',
      attackerId: 1,
      targetId: 2,
    }).peerSpawnFieldsUpdated,
    true,
  );
  assert.equal(
    modelResourceNotification({
      resource: 'hp',
      attackerId: 2,
      targetId: 3,
    }).applied,
    false,
  );
  assert.equal(
    modelResourceNotification({
      resource: 'mp',
      attackerId: 2,
      targetId: 1,
    }).peerMpSpIgnored,
    true,
  );
  assert.equal(
    modelResourceNotification({
      resource: 'sp',
      attackerId: 1,
      targetId: 1,
    }).notificationWidthBits,
    16,
  );

  const builtPackets = buildPacketFixtures(binaryAnalysisFromBaseline());
  const builtCooldowns = buildCooldownFixtures(builtPackets);
  const builtCast = buildCastResourceFixtures();
  assert.deepEqual(builtCooldowns, castContract.cooldownModels);
  assert.deepEqual(builtCast, castContract.castResourceModels);
  assert.equal(
    builtCast.lifecycle.componentCompleted.effects.includes(
      'call:make_cast_0x080a16c8:ok',
    ),
    true,
  );
  assert.equal(
    builtCast.lifecycle.componentCompleted.effects.includes(
      'call:add_cast_0x080a1858:ok',
    ),
    true,
  );
  assert.equal(
    builtCast.lifecycle.itemCompletedConsumesAfterResources.itemConsumed,
    true,
  );
  assert.ok(
    Object.values(builtCast.lifecycle).every((row) => row.refunded === false),
  );
  assert.equal(builtCast.resourceNotify.hpSelf.notificationWidthBits, 32);
  assert.equal(builtCast.resourceNotify.hpPeer.peerSpawnFieldsUpdated, true);
  assert.equal(builtCast.resourceNotify.mpPeer.peerMpSpIgnored, true);
  assert.equal(builtCast.resourceNotify.spPeer.peerMpSpIgnored, true);
});

function binaryAnalysisFromBaseline() {
  return baselineArtifacts.contentDocuments[
    'hotbar-input-cast-contract.json'
  ].binaryAnalysis;
}

test('E190 frozen E130 E151 E164 E83 and current Web anchors stay exact', () => {
  const contract =
    baselineArtifacts.contentDocuments['hotbar-input-cast-contract.json'];
  const frozen = contract.frozenUpstream;
  assert.deepEqual(
    frozen.manifestChecks.map((row) => row.id),
    ['E130', 'E151', 'E164'],
  );
  assert.ok(frozen.manifestChecks.every((row) => (
    row.manifestMatched === true
      && row.selfExcluded === true
      && row.expectedSetMatched === true
      && row.checkedContentFiles === 3
      && row.matchedContentFiles === 3
      && row.files.every((fileRow) => fileRow.matched === true)
  )));
  assert.equal(frozen.E130.hotbarActiveSlots, 100);
  assert.equal(frozen.E130.hotbarProvisionedSlots, 101);
  assert.equal(frozen.E130.digitFixtureCount, 9);
  assert.equal(frozen.E130.skillGateFixtureCount, 15);
  assert.equal(frozen.E130.prerequisiteFixtureCount, 5);
  assert.equal(frozen.E130.residualCount, 9);
  assert.equal(frozen.E130.assertionCount, 228);
  assert.equal(frozen.E130.clientSpanChecks.length, 4);
  assert.ok(frozen.E130.clientSpanChecks.every((row) => row.matched === true));

  assert.equal(frozen.E151.frameCount, 8);
  assert.equal(frozen.E151.exactPacketHexCount, 9);
  assert.equal(frozen.E151.dispatchMappingCount, 8);
  assert.equal(frozen.E151.anchorCount, 89);
  assert.equal(frozen.E151.tableCount, 7);
  assert.equal(frozen.E151.assertionCount, 318);
  assert.equal(frozen.E151.failedAssertions, 0);
  assert.equal(frozen.E151.residualCount, 10);
  assert.equal(frozen.E164.functionCount, 47);
  assert.equal(frozen.E164.opcodeDispatchCount, 3);
  assert.equal(frozen.E164.assertionCount, 670);
  assert.equal(frozen.E164.failedAssertions, 0);
  assert.equal(frozen.E164.residualCount, 8);
  assert.equal(frozen.E164.spanChecks.length, 7);
  assert.ok(frozen.E164.spanChecks.every((row) => row.matched === true));
  assert.equal(frozen.E83.checksTotal, 223);
  assert.equal(frozen.E83.checksPassed, 223);
  assert.equal(frozen.E83.checksFailed, 0);
  assert.equal(frozen.E83.protocolCount, 8);
  assert.equal(frozen.E83.functionCount, 50);
  assert.equal(frozen.E83.residualCount, 6);
  assert.deepEqual(
    frozen.E83.residualIds,
    ['C1', 'C2', 'C3', 'C4', 'C5', 'D1'],
  );
  assert.equal(
    [
      frozen.E130.assertionCount,
      frozen.E151.assertionCount,
      frozen.E164.assertionCount,
      frozen.E83.checksTotal,
    ].reduce((sum, value) => sum + value, 0),
    1439,
  );

  const pinned = {
    byId: Object.fromEntries(INPUT_PINS.map((inputPin) => {
      const buffer = fs.readFileSync(resolveInputPath(inputPin, repoRoot));
      return [
        inputPin.id,
        {
          pin: inputPin,
          identity: verifyPinnedBuffer(inputPin, buffer),
          buffer,
        },
      ];
    })),
  };
  assert.deepEqual(
    collectFrozenUpstream({ pinned }).facts,
    frozen,
  );
  const audit = analyzeCurrentWebSources({ pinned });
  assert.deepEqual(audit, contract.currentWebAudit);
  assert.equal(audit.sourceIdentityCount, 6);
  assert.equal(audit.scannedBytes, 511778);
  assert.equal(audit.anchorCount, 39);
  assert.equal(audit.anchors.length, 39);
  assert.equal(audit.allAnchorsMatched, true);
  assert.ok(audit.anchors.every((row) => (
    row.matched === true
      && row.occurrences >= 1
      && Number.isInteger(row.line)
      && row.line > 0
  )));
  assert.equal(audit.protocolTokenAudit.searchTermCount, 25);
  assert.equal(audit.protocolTokenAudit.totalOccurrences, 0);
  assert.ok(audit.protocolTokenAudit.occurrences.every((row) => (
    row.occurrences === 0 && row.matched === true
  )));
  assert.deepEqual(
    {
      hotbarSlotCount: audit.webFacts.inputKeymap.hotbarSlotCount,
      originalPagesImplemented: audit.webFacts.inputKeymap.originalPagesImplemented,
      binaryFramesRejected: audit.webFacts.realtime.binaryFramesRejected,
      jsonCombatSkillType: audit.webFacts.realtime.jsonCombatSkillType,
      usesClientDateNow: audit.webFacts.gameplayState.usesClientDateNow,
      originalCooldownClassesImplemented:
        audit.webFacts.realtime.originalCooldownClassesImplemented,
      currentWebUsesJsonEnvelope: audit.boundaryFacts.currentWebUsesJsonEnvelope,
      currentWebImplementsOriginalHotbar:
        audit.boundaryFacts.currentWebImplementsOriginalHotbar,
      currentWebImplementsOriginalCastOpcodes:
        audit.boundaryFacts.currentWebImplementsOriginalCastOpcodes,
      currentWebResourceReducerMatchesHpMpSpBoundary:
        audit.boundaryFacts.currentWebResourceReducerMatchesHpMpSpBoundary,
    },
    {
      hotbarSlotCount: 10,
      originalPagesImplemented: false,
      binaryFramesRejected: true,
      jsonCombatSkillType: true,
      usesClientDateNow: true,
      originalCooldownClassesImplemented: false,
      currentWebUsesJsonEnvelope: true,
      currentWebImplementsOriginalHotbar: false,
      currentWebImplementsOriginalCastOpcodes: false,
      currentWebResourceReducerMatchesHpMpSpBoundary: true,
    },
  );
  assert.deepEqual(audit.originalVsWebHotbar, {
    originalActiveSlots: 100,
    webSlotCount: 10,
    originalPages: 10,
    webPages: 1,
    originalKeyOrder: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    webKeyOrder: [
      'Digit1',
      'Digit2',
      'Digit3',
      'Digit4',
      'Digit5',
      'Digit6',
      'Digit7',
      'Digit8',
      'Digit9',
      'Digit0',
    ],
    originalShiftPageSetterPresent: true,
    webShiftPageSetterPresent: false,
    originalCtrlPageWrapPresent: true,
    webCtrlPageWrapPresent: false,
    originalNetworkSlotSentinelsPresent: true,
    webNetworkSlotSentinelsPresent: false,
  });
});

test('E190 residuals, implementation contract, manifest and invariants fail closed', () => {
  const implementation =
    baselineArtifacts.contentDocuments['implementation-contract.json'];
  const evidence = baselineArtifacts.contentDocuments['evidence.json'];
  assert.equal(E190_RESIDUALS.length, 8);
  assert.equal(E190_IMPLEMENTATION_REQUIREMENTS.length, 8);
  assert.equal(E190_DEPENDENCY_ORDER.length, 4);
  assert.equal(E190_PROHIBITED_CLAIMS.length, 6);
  assert.equal(E190_ACCEPTANCE_COMMANDS.length, 6);
  assert.deepEqual(implementation.residualSummary, {
    total: 8,
    open: 8,
    closed: 0,
    runtimeClosedCount: 0,
    acceptanceStatus: 'not-accepted',
  });
  assert.ok(implementation.residuals.every((row, index) => (
    row.id === `E190-R${String(index + 1).padStart(2, '0')}`
      && row.status === 'open'
      && row.evidenceGrade === 'C'
      && row.runtimeClosed === false
      && row.acceptanceStatus === 'not-accepted'
      && row.relatedResidualIds.length > 0
  )));
  assert.ok(implementation.implementationRequirements.every((row, index) => (
    row.id === `E190-I${String(index + 1).padStart(2, '0')}`
      && row.residualId === `E190-R${String(index + 1).padStart(2, '0')}`
      && row.status === 'open-needs-original-runtime-evidence'
      && row.owner === 'unassigned'
      && row.acceptanceEvidence.length === 3
  )));
  assert.deepEqual(
    implementation.implementationOrder.flatMap((row) => row.requirementIds).sort(),
    E190_IMPLEMENTATION_REQUIREMENTS.map((row) => row.id).sort(),
  );
  assert.ok(implementation.prohibitedClaims.every((row) => row.prohibited === true));
  assert.deepEqual(
    implementation.acceptanceCommands,
    [...E190_ACCEPTANCE_COMMANDS],
  );
  assert.equal(implementation.staticState.frozenOfflineAssertionsPassed, 1439);
  assert.equal(implementation.staticState.cooldownHelperFixturesRecomputed, 10);
  assert.equal(implementation.staticState.forbiddenWireTokensFound, 0);
  assert.equal(implementation.staticState.originalClientExecuted, false);
  assert.equal(implementation.staticState.packetCaptureExecuted, false);
  assert.equal(evidence.grades.overall, 'C');
  assert.equal(evidence.closureSummary.originalHotbarRuntimeClosed, false);
  assert.equal(
    evidence.closureSummary.originalWireFramingAndCaptureClosed,
    false,
  );
  assert.equal(evidence.historicalCorrections.length, 6);
  assert.deepEqual(evidence.totals, baselineArtifacts.totals);

  const assertions = baselineArtifacts.invariants.assertions;
  assert.deepEqual(assertions, {
    total: 44,
    passed: 44,
    failed: 0,
    uniqueIds: 44,
  });
  assert.equal(baselineArtifacts.invariants.results.length, 44);
  assert.ok(baselineArtifacts.invariants.results.every((row) => row.passed === true));

  const manifest = baselineArtifacts.manifestDocument;
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.fileCount, 6);
  assert.equal(manifest.inputPinCount, 21);
  assert.equal(manifest.primaryInputPinCount, 15);
  assert.equal(manifest.currentSourcePinCount, 6);
  assert.deepEqual(Object.keys(manifest.files), [
    'input-pins.json',
    'hotbar-input-cast-contract.json',
    'cast-cooldown-resource-contract.json',
    'implementation-contract.json',
    'evidence.json',
  ]);
  assert.equal(manifest.files['manifest.json'], undefined);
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
      assertionCount: 44,
      inputPinCount: 21,
      primaryInputPinCount: 15,
      currentSourcePinCount: 6,
      manifestSelfExcluded: true,
    },
  );
  for (const name of OUTPUT_NAMES.slice(0, 5)) {
    assert.equal(manifest.files[name].bytes, baselineHashes[name].bytes);
    assert.equal(manifest.files[name].lines, baselineHashes[name].lines);
    assert.equal(manifest.files[name].sha256, baselineHashes[name].sha256);
  }

  assertInvariantFailure((documents) => {
    documents['evidence.json'].readonlyBoundary.verifierNetworkUsed = true;
    documents['evidence.json'].totals.packetFixtures = 1;
    documents['evidence.json'].outputSet.files = ['evidence.json'];
    documents['input-pins.json'].primaryPins[0].matched = false;
    documents['hotbar-input-cast-contract.json'].binaryAnalysis.client
      .spans.pop();
    documents['hotbar-input-cast-contract.json'].packetFixtures.packets
      .find((row) => row.key === 'startCast').fixtureHex = '00';
    documents['hotbar-input-cast-contract.json'].skillGateModels
      .prereqLow.errorCode = 0;
    documents['cast-cooldown-resource-contract.json'].cooldownModels.helpers
      .class3Transform.sentinel.sentinel = false;
    documents['implementation-contract.json'].residuals[0].status = 'closed';
    documents['implementation-contract.json'].implementationOrder.pop();
    documents['implementation-contract.json'].staticState
      .forbiddenWireTokensFound = 1;
  }, [
    'E190-A007',
    'E190-A011',
    'E190-A014',
    'E190-A018',
    'E190-A022',
    'E190-A023',
    'E190-A034',
    'E190-A036',
    'E190-A041',
    'E190-A042',
    'E190-A044',
  ]);

  const mutatedManifest = structuredClone(manifest);
  mutatedManifest.round = 1;
  mutatedManifest.files['evidence.json'].sha256 = '0'.repeat(64);
  mutatedManifest.assertions.total -= 1;
  mutatedManifest.totals.packetFixtures = 1;
  mutatedManifest.inputPinCount = 20;
  mutatedManifest.primaryInputPinCount = 14;
  mutatedManifest.currentSourcePinCount = 5;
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
      error instanceof E190Error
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

test('E190 CLI writes atomically, stays byte-stable and enforces strict modes', () => {
  const firstRun = parseStdout(baselineRun);
  assert.equal(firstRun.mode, 'write');
  assert.equal(firstRun.outputSource, 'environment');
  assert.deepEqual(firstRun.assertions, baselineArtifacts.invariants.assertions);
  assert.deepEqual(
    firstRun.assertionIds,
    baselineArtifacts.manifestDocument.assertionIds,
  );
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

  const verifyPayload = parseStdout(
    runCli(['--verify'], baselineDirectory),
  );
  const noArgPayload = parseStdout(runCli([], baselineDirectory));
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
  assert.deepEqual(
    verifyPayload.files,
    Object.fromEntries(
      OUTPUT_NAMES.map((name) => [
        name,
        {
          ...baselineHashes[name],
          path: `${OUTPUT_LOGICAL_ROOT}/${name}`,
        },
      ]),
    ),
  );

  for (const args of [[], ['--verify']]) {
    const defaultPayload = parseStdout(
      runCli(args, null, { useEnvironment: false }),
    );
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
        error instanceof E190Error
        && error.code === 'unsupported-arguments'
      ),
    );
  }
  assertCliFailure(runCli(['--audit'], baselineDirectory), 'unsupported-arguments');
  assertCliFailure(
    runCli(['--write', 'some-dir'], baselineDirectory),
    'unsupported-arguments',
  );
});

test('E190 output gates reject tamper, malformed, extra, missing, non-regular and link inputs', () => {
  const expectedTexts = baselineArtifacts.expectedTexts;
  const expectedBuffers = baselineArtifacts.expectedBuffers;

  const tampered = copyOutput('tampered-output');
  fs.appendFileSync(path.join(tampered, 'evidence.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(tampered, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E190Error && error.code === 'output-content-mismatch'
    ),
  );
  assertCliFailure(runCli(['--verify'], tampered), 'output-content-mismatch');

  const malformed = copyOutput('malformed-json');
  fs.writeFileSync(
    path.join(malformed, 'implementation-contract.json'),
    '{not-json',
    'utf8',
  );
  assert.throws(
    () => verifyExpectedOutputs(malformed, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E190Error && error.code === 'output-content-mismatch'
    ),
  );
  assertCliFailure(runCli(['--verify'], malformed), 'output-content-mismatch');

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
      error instanceof E190Error && error.code === 'output-content-mismatch'
    ),
  );

  const extra = copyOutput('extra-output');
  fs.writeFileSync(path.join(extra, 'sentinel.txt'), 'unexpected\n');
  const extraShape = inspectOutputDirectory(extra);
  assert.deepEqual(extraShape.unexpectedEntries, ['sentinel.txt']);
  assert.throws(
    () => rejectUnsafeOutputShape(extraShape),
    (error) => (
      error instanceof E190Error && error.code === 'output-shape-violation'
    ),
  );
  assert.throws(
    () => verifyExpectedOutputs(extra, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E190Error && error.code === 'unexpected-output-entries'
    ),
  );
  assertCliFailure(runCli(['--write'], extra), 'output-shape-violation');
  assert.deepEqual(workspaceSiblingNoise(extra), []);

  const missing = copyOutput('missing-output');
  fs.rmSync(path.join(missing, 'implementation-contract.json'));
  const missingShape = inspectOutputDirectory(missing);
  assert.deepEqual(
    missingShape.missingExpectedEntries,
    ['implementation-contract.json'],
  );
  assert.throws(
    () => verifyExpectedOutputs(missing, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E190Error && error.code === 'missing-output-entries'
    ),
  );
  assertCliFailure(runCli(['--verify'], missing), 'readback-incomplete');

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
      error instanceof E190Error
        && error.code === 'non-regular-output-entries'
    ),
  );
  assertCliFailure(runCli(['--verify'], nonRegular), 'output-shape-violation');

  const fileRoot = path.join(temporaryRoot, 'not-a-directory.txt');
  fs.writeFileSync(fileRoot, 'plain file\n');
  const fileShape = inspectOutputDirectory(fileRoot);
  assert.equal(fileShape.directoryError, 'output-directory-is-not-a-directory');
  assert.throws(
    () => rejectUnsafeOutputShape(fileShape),
    (error) => (
      error instanceof E190Error
        && error.code === 'output-directory-is-not-a-directory'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], fileRoot),
    'output-directory-is-not-a-directory',
  );

  const absent = path.join(temporaryRoot, 'absent-output');
  const absentShape = inspectOutputDirectory(absent);
  assert.equal(absentShape.exists, false);
  assert.deepEqual(absentShape.missingExpectedEntries, OUTPUT_NAMES);
  assertCliFailure(runCli(['--verify'], absent), 'readback-incomplete');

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
        error instanceof E190Error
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
        error instanceof E190Error
          && error.code === 'non-regular-output-entries'
      ),
    );
    assertCliFailure(runCli(['--write'], linkedLeaf), 'output-shape-violation');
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
      { ...expectedTexts, 'evidence.json': secretText },
      { ...expectedBuffers, 'evidence.json': secretBuffer },
    ),
    (error) => (
      error instanceof E190Error && error.code === 'secret-pattern-detected'
    ),
  );

  const portable = copyOutput('portable-output');
  const portableEvidence = cloneDocument('evidence.json');
  portableEvidence.syntheticPathNote = '/tmp/not-portable';
  const portableText = stableJson(portableEvidence);
  const portableBuffer = Buffer.from(portableText, 'utf8');
  fs.writeFileSync(path.join(portable, 'evidence.json'), portableBuffer);
  assert.throws(
    () => verifyExpectedOutputs(
      portable,
      { ...expectedTexts, 'evidence.json': portableText },
      { ...expectedBuffers, 'evidence.json': portableBuffer },
    ),
    (error) => (
      error instanceof E190Error
        && error.code === 'non-portable-path-detected'
    ),
  );
});

test('E190 atomic writer restores prior bytes for every failpoint and removes transient siblings', () => {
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
        error instanceof E190Error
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
      error instanceof E190Error
        && error.code === 'unsupported-write-failpoint'
    ),
  );
  assert.throws(
    () => writeArtifactsAtomically(
      target,
      baselineArtifacts,
      { hooks: { 'after-switch': true } },
    ),
    (error) => (
      error instanceof E190Error
        && error.code === 'invalid-write-hook'
    ),
  );
  assert.deepEqual(outputBuffers(target), oldBuffers);

  writeArtifactsAtomically(target, baselineArtifacts);
  assert.deepEqual(outputIdentities(target), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(target), []);

  for (const failpoint of [
    'after-stage-ready',
    'after-backup',
    'after-switch',
    'after-verify',
  ]) {
    const absentTarget = path.join(
      temporaryRoot,
      `atomic-absent-${failpoint}`,
    );
    assert.throws(
      () => writeArtifactsAtomically(
        absentTarget,
        baselineArtifacts,
        { failpoint },
      ),
      (error) => (
        error instanceof E190Error
          && error.code === 'injected-write-failure'
      ),
      failpoint,
    );
    assert.equal(fs.existsSync(absentTarget), false, failpoint);
    assert.deepEqual(workspaceSiblingNoise(absentTarget), [], failpoint);
  }

  assert.throws(
    () => writeArtifactsAtomically(path.parse(repoRoot).root, baselineArtifacts),
    (error) => (
      error instanceof E190Error && error.code === 'unsafe-output-directory'
    ),
  );
  assert.throws(
    () => writeArtifactsAtomically(target, {}),
    (error) => (
      error instanceof E190Error && error.code === 'expected-bundle-invalid'
    ),
  );
});

test('E190 all 21 pins independently fail closed and input/path/secret guards hold', () => {
  const pinnedCopyRoot = path.join(temporaryRoot, 'pinned-copy');
  copyPinnedFixture(pinnedCopyRoot);
  const copiedPrimary = verifyPinnedFiles(PRIMARY_INPUT_PINS, pinnedCopyRoot);
  const copiedCurrent = verifyPinnedFiles(CURRENT_SOURCE_PINS, pinnedCopyRoot);
  assert.equal(copiedPrimary.length, 15);
  assert.equal(copiedCurrent.length, 6);
  assert.ok(copiedPrimary.every((row) => row.matched === true));
  assert.ok(copiedCurrent.every((row) => row.matched === true));

  for (const inputPin of INPUT_PINS) {
    const pinPath = path.join(
      pinnedCopyRoot,
      ...inputPin.path.split('/'),
    );
    const original = fs.readFileSync(pinPath);
    const mutated = Buffer.from(original);
    mutated[0] ^= 0x01;
    fs.writeFileSync(pinPath, mutated);
    assert.throws(
      () => verifyPinnedFiles([inputPin], pinnedCopyRoot),
      (error) => (
        error instanceof E190Error
          && error.code === 'input-pin-mismatch'
          && error.message.includes(inputPin.id)
      ),
      inputPin.id,
    );
    fs.writeFileSync(pinPath, original);
  }
  assert.ok(
    verifyPinnedFiles(INPUT_PINS, pinnedCopyRoot)
      .every((row) => row.matched === true),
  );

  const pinnedBuilt = buildArtifacts({ rootDirectory: pinnedCopyRoot });
  assert.equal(pinnedBuilt.manifestDocument.fileCount, 6);
  assert.deepEqual(
    pinnedBuilt.expectedBuffers,
    baselineArtifacts.expectedBuffers,
  );

  for (const inputPin of [
    PRIMARY_INPUT_PINS.find((row) => row.id === 'client-binary'),
    CURRENT_SOURCE_PINS.find((row) => row.id === 'web-realtime'),
  ]) {
    const pinPath = path.join(
      pinnedCopyRoot,
      ...inputPin.path.split('/'),
    );
    const original = fs.readFileSync(pinPath);
    const mutated = Buffer.from(original);
    mutated[0] ^= 0x01;
    fs.writeFileSync(pinPath, mutated);
    assert.throws(
      () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
      (error) => (
        error instanceof E190Error
          && error.code === 'input-pin-mismatch'
          && error.message.includes(inputPin.id)
      ),
    );
    fs.writeFileSync(pinPath, original);
  }
  assert.equal(
    buildArtifacts({ rootDirectory: pinnedCopyRoot })
      .manifestDocument.fileCount,
    6,
  );

  const samplePin = INPUT_PINS[0];
  const sampleBuffer = Buffer.from('sample');
  assert.throws(
    () => verifyPinnedBuffer(
      { ...samplePin, bytes: sampleBuffer.length + 1 },
      sampleBuffer,
    ),
    (error) => (
      error instanceof E190Error && error.code === 'input-pin-mismatch'
    ),
  );
  assert.throws(
    () => verifyPinnedBuffer(
      { ...samplePin, lines: 99 },
      sampleBuffer,
    ),
    (error) => (
      error instanceof E190Error && error.code === 'input-pin-mismatch'
    ),
  );
  assert.throws(
    () => verifyPinnedBuffer(
      { ...samplePin, sha256: '0'.repeat(64) },
      sampleBuffer,
    ),
    (error) => (
      error instanceof E190Error && error.code === 'input-pin-mismatch'
    ),
  );

  const emptyPinRoot = path.join(temporaryRoot, 'empty-pin-root');
  fs.mkdirSync(emptyPinRoot);
  assert.throws(
    () => verifyPinnedFiles([INPUT_PINS[0]], emptyPinRoot),
    (error) => (
      error instanceof E190Error
        && error.code === 'input-missing'
        && error.message.includes(INPUT_PINS[0].id)
        && error.message.includes('ENOENT')
    ),
  );
  for (const unsafe of [
    '',
    '/absolute/path',
    'C:/absolute/path',
    'C:\\absolute\\path',
    '../outside',
    'gayax-web/../../outside',
    'gayax-web\\scripts\\file.js',
  ]) {
    assert.throws(
      () => resolvePinnedPath(emptyPinRoot, unsafe),
      (error) => (
        error instanceof E190Error && error.code === 'unsafe-input-path'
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
        error instanceof E190Error && error.code === 'secret-pattern-detected'
      ),
    );
  }
  for (const nonPortable of [
    'C:\\Users\\example\\file',
    '/AppData/Local/example',
    '/tmp/example',
  ]) {
    assert.throws(
      () => assertPortableContent(nonPortable, 'synthetic-portable'),
      (error) => (
        error instanceof E190Error
          && error.code === 'non-portable-path-detected'
      ),
    );
  }
  assert.doesNotThrow(() => assertNoSecretPatterns('static evidence only', 'safe'));
  assert.doesNotThrow(() => assertPortableContent('relative/path only', 'safe'));
});

test('E190 report, verifier, test and six outputs close as one evidence bundle', () => {
  assert.equal(fs.existsSync(reportPath), true, REPORT_RELATIVE_PATH);
  const reportText = fs.readFileSync(reportPath, 'utf8');
  assert.ok(reportText.length > 12000);
  assert.match(reportText, /^---\r?\n/u);
  assert.match(reportText, /evidenceId:\s*E190/u);
  assert.match(reportText, /round:\s*176/u);
  assert.match(reportText, /issue:\s*198/u);
  assert.match(reportText, /routeKey:\s*RR-06\+RR-07\+RR-11\+RR-16/u);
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
  assert.match(reportText, /Node tests:\s*10/u);

  for (const token of [
    '0x0046bef0',
    '0x004f8f90',
    '0x004f90d0',
    '0x004f9040',
    '0x004f90d0',
    '0x0046c4a0',
    '0x0045fa32',
    '0x080a1a18',
    '0x080a4854',
    '0x080a3f1c',
    '0x080a3004',
    '0x080a5a04',
    '0x080a5934',
    '0xb38c',
    '0x00b2',
    '0x004f',
    '0x000c',
    '0x0050',
    '0xffffffff',
    '0x8000',
    '0x8007',
    '0x8335',
    '0x8355',
    '99.99999776482582',
    '100',
    '101',
    '11',
    '21',
    '39',
    '44/44',
    '511778',
    '11,032,673',
    '1,439',
    '10',
  ]) {
    assert.ok(reportText.includes(token), `report missing ${token}`);
  }
  for (let index = 1; index <= 8; index += 1) {
    assert.ok(reportText.includes(`E190-R${String(index).padStart(2, '0')}`));
    assert.ok(reportText.includes(`E190-I${String(index).padStart(2, '0')}`));
  }
  for (let index = 1; index <= 6; index += 1) {
    assert.ok(reportText.includes(`E190-C0${index}`));
    assert.ok(reportText.includes(`E190-P0${index}`));
  }
  assert.doesNotMatch(reportText, /AppData/iu);
  assert.doesNotMatch(reportText, /C:\\Users\\/iu);
  assert.doesNotMatch(reportText, /\/tmp\//iu);
  assert.equal(reportText.includes(temporaryRoot), false);
  assert.equal(reportText.includes(os.tmpdir()), false);
  assert.doesNotThrow(() => assertNoSecretPatterns(reportText, 'e190-report'));
  assert.doesNotThrow(() => assertPortableContent(reportText, 'e190-report'));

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
    [verifierPath, SCRIPT_RELATIVE_PATH],
    [testPath, TEST_RELATIVE_PATH],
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
