import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ACCEPTANCE_VECTOR_SPECS,
  CLIENT_CALL_SPECS,
  CLIENT_INTERNAL_ANCHOR_SPECS,
  CLIENT_SPAN_SPECS,
  CONTENT_OUTPUT_NAMES,
  E188Error,
  ELF_CALL_SPECS,
  ELF_SPAN_SPECS,
  GENERATED_AT,
  IMPLEMENTATION_REQUIREMENT_SPECS,
  INPUT_PINS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  RESIDUAL_SPECS,
  ROUND,
  SCHEMA_VERSION,
  SCRIPT_RELATIVE_PATH,
  TEST_RELATIVE_PATH,
  W067_WITNESS_SUPERSESSION,
  WEB_ANCHOR_SPECS,
  WEB_GAP_FINDING_SPECS,
  WEB_SOURCE_PIN_IDS,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  buildModelFixtures,
  canonicalize,
  countLines,
  encodeDestroyHeldPacket,
  encodeDropHeldPacket,
  encodeItemCastLayout,
  encodeTakeHeldPacket,
  encodeUseItemLayout,
  inspectOutputDirectory,
  modelArtZoneGate,
  modelDestroyStateGate,
  modelDropStateGate,
  modelItemConsumption,
  modelItemProcGate,
  modelNoDropDecision,
  normalizeSlotNo,
  parseCliArguments,
  rejectUnsafeOutputShape,
  resolveInputPath,
  sha256,
  stableJson,
  verifyArtifactInvariants,
  verifyExpectedOutputs,
  verifyManifestDocument,
  verifyPinnedBuffer,
  verifyPinnedFiles,
} from '../scripts/verify-e188-inventory-action-protocol-closure.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  ...SCRIPT_RELATIVE_PATH.split('/'),
);
const testPath = fileURLToPath(import.meta.url);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));
const defaultOutputDirectory = path.join(
  repoRoot,
  'gayax-web',
  'output',
  'reverse-e188-inventory-action-protocol-closure',
);

function bufferIdentity(buffer) {
  const text = buffer.toString('utf8');
  return {
    bytes: buffer.length,
    lines: countLines(text),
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

function runCli(args, outputDirectory) {
  const environment = { ...process.env };
  if (outputDirectory) {
    environment.GAYAX_E188_OUTPUT_DIR = outputDirectory;
  } else {
    delete environment.GAYAX_E188_OUTPUT_DIR;
  }
  return spawnSync(process.execPath, [verifierPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: environment,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
}

function assertCliFailure(result, code) {
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, new RegExp(`E188Error: ${code}`, 'u'));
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
    entry.startsWith('.gayax-e188-stage-')
    || entry.startsWith(`${baseName}.gayax-e188-backup-`)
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
    CONTENT_OUTPUT_NAMES.map((name) => [name, cloneDocument(name)]),
  );
}

function assertInvariantFailure(mutator, expectedId) {
  const documents = cloneDocuments();
  mutator(documents);
  assert.throws(
    () => verifyArtifactInvariants({
      evidence: documents['evidence.json'],
      clientContract: documents['client-ui-protocol-contract.json'],
      serverContract: documents['server-state-machine-contract.json'],
      webAudit: documents['w067-current-web-gap-audit.json'],
      residuals: documents['residuals-and-acceptance.json'],
      implementation: documents['implementation-contract.json'],
    }),
    (error) => (
      error instanceof E188Error
      && error.code === 'artifact-invariant-failed'
      && error.message.includes(expectedId)
    ),
  );
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let baselineRun;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e188-test-'),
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
    || !path.basename(resolvedRoot).startsWith('gayax-e188-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E188 serialization, frozen metadata, 39 pins and direct models stay exact', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(countLines(''), 0);
  assert.equal(countLines('one\ntwo\n'), 2);
  assert.equal(countLines('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');

  assert.equal(ROUND.evidenceId, 'E188');
  assert.equal(ROUND.round, 175);
  assert.equal(ROUND.issue, 194);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-16+RR-11');
  assert.deepEqual(ROUND.routeIds, ['RR-16', 'RR-11']);
  assert.deepEqual(
    ROUND.parentEvidenceIds,
    ['E106', 'E170', 'E174', 'E178', 'RF-W067'],
  );
  assert.equal(ROUND.status, 'B-partial');
  assert.equal(ROUND.evidenceGrade, 'B');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');

  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'client-ui-protocol-contract.json',
    'server-state-machine-contract.json',
    'w067-current-web-gap-audit.json',
    'residuals-and-acceptance.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 6));
  assert.equal(Object.keys(OUTPUT_SCHEMAS).length, 7);
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e188-inventory-action-protocol-closure',
  );
  assert.equal(SCRIPT_RELATIVE_PATH, 'gayax-web/scripts/verify-e188-inventory-action-protocol-closure.mjs');
  assert.equal(TEST_RELATIVE_PATH, 'gayax-web/test/e188-inventory-action-protocol-closure.test.js');
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-175-RR-16-RR-11-E188-背包消耗品使用与装备丢弃穿戴协议闭环.md',
  );

  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  for (const key of [
    'verifierNetworkUsed',
    'verifierSshUsed',
    'verifierDatabaseUsed',
    'verifierServiceStartStop',
    'verifierGuiUsed',
    'verifierBrowserUsed',
    'verifierBinaryExecuted',
    'verifierClientExecuted',
    'verifierServerExecuted',
    'verifierGitWritePerformed',
    'verifierGitHubWritePerformed',
    'productCodeModifiedByVerifier',
    'existingEvidenceModifiedByVerifier',
    'sharedIndexModifiedByVerifier',
    'credentialsReadByVerifier',
    'credentialsRecordedInAnyOutput',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }
  assert.equal(READONLY_BOUNDARY.originalArchivesReadOnly, true);

  assert.equal(INPUT_PINS.length, 39);
  assert.equal(new Set(INPUT_PINS.map((entry) => entry.id)).size, 39);
  assert.equal(new Set(INPUT_PINS.map((entry) => entry.path)).size, 39);
  const w067WitnessPin = INPUT_PINS.find((entry) => entry.id === 'w067_witness');
  assert.equal(w067WitnessPin.path, W067_WITNESS_SUPERSESSION.current.path);
  assert.equal(w067WitnessPin.bytes, W067_WITNESS_SUPERSESSION.current.bytes);
  assert.equal(w067WitnessPin.lines, W067_WITNESS_SUPERSESSION.current.lines);
  assert.equal(w067WitnessPin.sha256, W067_WITNESS_SUPERSESSION.current.sha256);
  assert.equal(
    W067_WITNESS_SUPERSESSION.current.storageEncoding,
    'canonical-json-minified',
  );
  assert.ok(w067WitnessPin.bytes < 5 * 1024 * 1024);
  assert.deepEqual(w067WitnessPin.supersession, W067_WITNESS_SUPERSESSION);
  assert.equal(
    INPUT_PINS.some((entry) => (
      entry.path === W067_WITNESS_SUPERSESSION.previous.path
    )),
    false,
  );
  assert.ok(INPUT_PINS.every((entry) => (
    entry.bytes > 0
    && entry.lines > 0
    && /^[a-f0-9]{64}$/u.test(entry.sha256)
  )));
  const pinned = verifyPinnedFiles(repoRoot);
  assert.equal(pinned.length, 39);
  assert.ok(pinned.every((entry) => entry.matched === true));
  assert.throws(
    () => verifyPinnedBuffer(INPUT_PINS[0], Buffer.from('drifted-byte\n')),
    (error) => (
      error instanceof E188Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('client')
    ),
  );

  const scriptText = fs.readFileSync(verifierPath, 'utf8');
  assert.doesNotMatch(
    scriptText,
    /from\s+['"](?:node:)?(?:child_process|http|https|net|tls|dgram|sqlite|playwright|ssh2)/u,
  );
  assert.doesNotMatch(scriptText, /\bfetch\s*\(/u);
  assert.doesNotMatch(scriptText, /\bssh\s/u);

  assert.equal(encodeDropHeldPacket().toString('hex'), '8cb30600298044333412');
  assert.equal(encodeDestroyHeldPacket().toString('hex'), '8cb306002f8055443412');
  assert.equal(encodeTakeHeldPacket().toString('hex'), '8cb308003080222234120605');
  assert.equal(encodeItemCastLayout().toString('hex'), '8cb308003583222205aa0700');
  assert.equal(encodeUseItemLayout().toString('hex'), '8cb30a005e802222341206aa0500');
  assert.equal(modelItemProcGate({ itemProcCategoryRaw: 4, packetCategory: 4 }).allowed, false);
  assert.equal(modelItemProcGate({ itemProcCategoryRaw: 4, packetCategory: 5 }).allowed, true);
  assert.equal(modelItemProcGate({ itemProcCategoryRaw: 4, packetCategory: 8 }).allowed, false);
  assert.equal(modelItemProcGate({ itemProcCategoryRaw: 3, packetCategory: 6 }).allowed, false);
  assert.equal(modelArtZoneGate({ artZonetypeRaw: 2, zoneType: 1 }).allowed, true);
  assert.equal(modelArtZoneGate({ artZonetypeRaw: 2, zoneType: 2 }).badArt, 0x17);
  assert.throws(
    () => modelArtZoneGate({ artZonetypeRaw: 4, zoneType: 1 }),
    (error) => error instanceof E188Error && error.code === 'art-zone-type-invalid',
  );
  assert.equal(
    modelItemConsumption({
      itemCategory: 13,
      chargeRaw: 0xffff,
      packetCategory: 5,
    }).saveRequested,
    false,
  );
  assert.equal(
    modelItemConsumption({
      itemCategory: 13,
      chargeRaw: 0x00ff,
      packetCategory: 5,
    }).chargeAfterWord,
    254,
  );
  assert.equal(modelDropStateGate({ state: 2, substate: 13 }).pass, false);
  assert.equal(modelDestroyStateGate({ state: 2, substate: 13 }).pass, true);
  assert.equal(modelDropStateGate({ state: 2, substate: 9 }).pass, false);
  assert.equal(modelDropStateGate({ spawnFlag: 0x200 }).pass, false);
  assert.equal(modelDestroyStateGate({ state: 6 }).pass, false);
  assert.deepEqual(modelNoDropDecision(1), {
    attributeResult: 1,
    rejected: true,
    sentMessage: { opcode: 0xc7, args: [0x82, 0x10] },
  });
  assert.equal(modelNoDropDecision(0).rejected, false);
  assert.equal(modelNoDropDecision(-1).rejected, false);
  assert.equal(normalizeSlotNo(6, 5).normalizedSlotNo, 4);
  assert.equal(normalizeSlotNo(6, 0).normalizedSlotNo, 0);
  assert.equal(normalizeSlotNo(6, 9).valid, false);
  assert.equal(normalizeSlotNo(5, 31).valid, true);
  assert.equal(normalizeSlotNo(5, 32).valid, false);
  assert.equal(normalizeSlotNo(13, 1).valid, true);

  const models = buildModelFixtures();
  assert.equal(models.packetFixtures.drop.hex, '8cb30600298044333412');
  assert.equal(models.consumption.scrollMultiStackPacket6.slotForNotification, 8);
  assert.equal(models.consumption.unlimitedWordFfff.saved, false);
  assert.equal(models.consumption.rawWord00ff.chargeAfterWord, 254);
  assert.equal(models.stateGates.destroyState2Substate13.pass, true);
  assert.equal(models.slots.type6Guard.normalizedSlotNo, 7);
});

test('E188 original anchors, contracts and model artifacts stay evidence-gated', () => {
  assert.deepEqual(baselineArtifacts.invariants.assertions, {
    total: 61,
    passed: 61,
    failed: 0,
    uniqueIds: 61,
  });
  assert.equal(baselineArtifacts.invariants.assertionIds.length, 61);
  assert.equal(new Set(baselineArtifacts.invariants.assertionIds).size, 61);

  const evidence = baselineArtifacts.contentDocuments['evidence.json'];
  assert.equal(evidence.inputPins.length, 39);
  assert.ok(evidence.inputPins.every((entry) => entry.matched === true));
  assert.deepEqual(
    evidence.inputPins.find((entry) => entry.id === 'w067_witness').supersession,
    W067_WITNESS_SUPERSESSION,
  );
  assert.equal(evidence.binaryAnchors.client.spans.length, CLIENT_SPAN_SPECS.length);
  assert.equal(evidence.binaryAnchors.client.calls.length, CLIENT_CALL_SPECS.length);
  assert.equal(
    evidence.binaryAnchors.client.internalAnchors.length,
    CLIENT_INTERNAL_ANCHOR_SPECS.length,
  );
  assert.equal(evidence.binaryAnchors.zoned.spans.length, ELF_SPAN_SPECS.length);
  assert.equal(evidence.binaryAnchors.zoned.calls.length, ELF_CALL_SPECS.length);
  assert.equal(evidence.binaryAnchors.zoned.calls.length, 21);
  assert.equal(
    evidence.binaryAnchors.client.spans.find(
      (entry) => entry.id === 'item_cast_builder',
    ).actualSha256,
    'a9d98105b0ed9be452ab2b3abb0f9dfc05f239689a27827830c720613cd214b3',
  );
  assert.equal(
    evidence.binaryAnchors.client.spans.find(
      (entry) => entry.id === 'item_cast_builder',
    ).address,
    '0x004536e0',
  );
  assert.equal(
    evidence.binaryAnchors.client.calls.find(
      (entry) => entry.id === 'event_case_to_item_cast_builder',
    ).site,
    '0x0047d239',
  );
  assert.equal(
    evidence.binaryAnchors.zoned.spans.find(
      (entry) => entry.id === 'DoUpDestroyHeld',
    ).address,
    '0x080cd8e4',
  );
  assert.equal(
    evidence.binaryAnchors.zoned.calls.find(
      (entry) => entry.id === 'destroy_find_session_spawn',
    ).target,
    '0x0808858c',
  );
  assert.equal(evidence.upstreamManifestChecks.length, 4);
  assert.ok(evidence.upstreamManifestChecks.every((entry) => (
    entry.checked === 4 && entry.matched === 4
  )));
  assert.deepEqual(
    evidence.upstreamCrossCheck.map((entry) => [
      entry.id,
      entry.residualCount,
      entry.residualOpenCount,
    ]),
    [
      ['E106', 10, 10],
      ['E170', 7, 7],
      ['E174', 13, 13],
      ['E178', 9, 9],
    ],
  );
  assert.equal(evidence.totals.parentOpenResiduals, 39);
  assert.equal(evidence.totals.itemRows, 11_761);
  assert.equal(evidence.totals.noDropRows, 315);
  assert.equal(evidence.totals.binaryAnchors, 62);

  const client = baselineArtifacts.contentDocuments['client-ui-protocol-contract.json'];
  assert.deepEqual(
    client.packets.map((packet) => [
      packet.id,
      packet.opcode,
      packet.declaredLength,
      packet.wireBytes,
      packet.declaredPayloadBytes,
      packet.payloadBytesAfterHeader,
    ]),
    [
      ['item_cast_8335', '0x8335', 8, 12, 8, 4],
      ['use_item_805e', '0x805e', 10, 14, 10, 6],
      ['take_held_8030', '0x8030', 8, 12, 8, 4],
      ['drop_held_8029', '0x8029', 6, 10, 6, 2],
      ['destroy_held_802f', '0x802f', 6, 10, 6, 2],
      ['pick_item_8013', '0x8013', 10, 14, 10, 6],
    ],
  );
  assert.ok(client.packets.every((packet) => packet.payloadBytes === undefined));
  assert.match(
    client.framing.payloadNamingBoundary,
    /E178.*E106/u,
  );
  const itemCast = client.packets[0];
  assert.equal(itemCast.clientProducers.inventoryUiProducerStatus, 'open');
  assert.equal(itemCast.clientProducers.eventCase.address, '0x0047d0f3');
  assert.equal(itemCast.clientProducers.eventToBuilderCall.target, '0x004536e0');
  assert.deepEqual(itemCast.serverGateSummary, {
    runtimeProcCategory: 3,
    acceptedPacketCategories: [5, 6, 7],
    rejectedExamples: [4, 8],
  });
  assert.equal(client.routing.conflictStatus, 'open');
  assert.equal(client.routing.conflictResidualId, 'E188-R01');
  assert.deepEqual(
    client.routing.actionTable.entries.map((entry) => entry.command),
    ['0x300b', '0x300c', '0x3015', '0x302b', '0x302d', '0x302e'],
  );
  assert.equal(client.routing.keymap.runtimeRows, 78);
  assert.equal(client.routing.keymap.sourceRows, 47);
  assert.equal(client.routing.keymap.relevantRows.row39.action, '0x300b');
  assert.equal(client.routing.keymap.relevantRows.row40.action, '0x3015');
  assert.equal(client.modelFixtures.itemCastLayout.fixtureHex, '8cb308003583222205aa0700');
  assert.equal(client.modelFixtures.useItemLayout.fixtureHex, '8cb30a005e802222341206aa0500');
  assert.equal(client.explicitNonEquivalences.length, 4);

  const server = baselineArtifacts.contentDocuments['server-state-machine-contract.json'];
  assert.deepEqual(Object.keys(server.stateMachines), [
    'itemCast_8335',
    'useItem_805e',
    'dropHeld_8029',
    'destroyHeld_802f',
    'takeHeld_8030',
  ]);
  assert.equal(server.stateMachines.itemCast_8335.incomingSpan.address, '0x080a3f1c');
  assert.equal(server.stateMachines.useItem_805e.handlerSpan.address, '0x08098370');
  assert.equal(server.stateMachines.dropHeld_8029.spawnLookup, 'find_spawn(packet.spawnId); session argument is not read');
  assert.equal(server.stateMachines.destroyHeld_802f.spawnLookup, 'find_spawn_skey(session)');
  assert.deepEqual(server.stateMachines.dropHeld_8029.gates.state2SubstateReject, [1, 5, 9, 13]);
  assert.deepEqual(server.stateMachines.destroyHeld_802f.gates.state2SubstateReject, [1, 5, 9]);
  assert.equal(server.stateMachines.destroyHeld_802f.gates.state2Substate13, 'allowed');
  assert.equal(
    server.stateMachines.destroyHeld_802f.noDropCheck.checkSlotItemAttributeCalled,
    false,
  );
  assert.equal(server.stateMachines.dropHeld_8029.audit.cause, 11);
  assert.equal(server.stateMachines.destroyHeld_802f.audit.cause, 15);
  assert.equal(server.stateMachines.takeHeld_8030.tailSaveSites.length, 6);
  assert.deepEqual(server.stateMachines.takeHeld_8030.tradeTail.types, [8, 9, 13, 14]);
  assert.equal(server.itemCensus.geometry.rowCount, 11_761);
  assert.equal(server.itemCensus.geometry.columnCount, 97);
  assert.equal(server.itemCensus.geometry.recordLength, 882);
  assert.equal(server.itemCensus.noDropRows, 315);
  assert.deepEqual(server.itemCensus.noDropByCategory, {
    accessory: 2,
    armor: 215,
    scroll: 12,
    weapon: 86,
  });
  assert.equal(server.itemCensus.featureRows.nopick, 29);
  assert.equal(server.itemCensus.featureRows.lore, 694);
  assert.equal(server.itemCensus.featureRows.stackable, 1_297);
  assert.equal(server.persistenceAndAudit.requestSavePlayerItem.dirtyMask, '0x20');
  assert.match(
    server.persistenceAndAudit.requestSavePlayerItem.behavior,
    /does not synchronously write DB or send an ACK/u,
  );

  const residuals = baselineArtifacts.contentDocuments['residuals-and-acceptance.json'];
  assert.equal(residuals.residuals.length, 11);
  assert.equal(residuals.residuals.filter((entry) => entry.status === 'open').length, 11);
  assert.equal(residuals.acceptanceVectors.length, 12);
  assert.equal(residuals.summary.implementationRequirementCount, 12);
  assert.equal(residuals.coverage.allResidualsHaveAcceptance, true);
  assert.equal(residuals.coverage.allResidualsHaveImplementationOwner, true);
  assert.equal(residuals.closurePolicy.staticSynthesisClosesResiduals, false);

  const implementation = baselineArtifacts.contentDocuments['implementation-contract.json'];
  assert.equal(implementation.implementationRequirements.length, 12);
  assert.ok(implementation.implementationRequirements.every((entry) => (
    entry.implementationStatus === 'open-evidence-gated'
  )));
  assert.equal(
    implementation.releasePolicy.residualClosureRequiresRuntimeEvidence,
    true,
  );
  assert.equal(
    implementation.releasePolicy.unsupportedInventoryItemsRemainFailClosed,
    true,
  );

  const repeated = buildArtifacts({ rootDirectory: repoRoot });
  for (const name of OUTPUT_NAMES) {
    assert.ok(
      repeated.expectedBuffers[name].equals(baselineArtifacts.expectedBuffers[name]),
      name,
    );
  }
});

test('E188 current Web audit pins JSON/binary boundaries, schema and W067 continuity', () => {
  const webAudit = baselineArtifacts.contentDocuments['w067-current-web-gap-audit.json'];
  const source = webAudit.sourceContract;
  assert.equal(source.sourcePinCount, WEB_SOURCE_PIN_IDS.length);
  assert.equal(source.sourcePinCount, 6);
  assert.equal(source.anchorCount, WEB_ANCHOR_SPECS.length);
  assert.equal(source.anchorCount, 39);
  assert.ok(source.anchors.every((entry) => (
    entry.matched === true
    && entry.line > 0
    && entry.fileSha256.length === 64
    && entry.lineSha256.length === 64
  )));
  assert.deepEqual(
    source.anchors.map((entry) => [entry.id, entry.line, entry.occurrences]),
    [
      ['item-use-source-tag', 9, 1],
      ['item-use-effect19-gate', 194, 1],
      ['item-use-reset-skill-branch', 306, 1],
      ['item-use-plan-entry', 279, 1],
      ['realtime-binary-rejected', 980, 1],
      ['realtime-inventory-use-case', 1081, 1],
      ['realtime-inventory-use-handler', 2234, 1],
      ['realtime-use-started', 2316, 1],
      ['realtime-complete-item-cast', 3235, 1],
      ['realtime-commit-resources', 3130, 2],
      ['realtime-persist-before-consume', 610, 14],
      ['realtime-consume-item', 3253, 2],
      ['realtime-reset-skill-send', 3282, 1],
      ['realtime-travel-arrived-send', 3378, 2],
      ['server-discard-route', 1824, 1],
      ['server-discard-delete', 1833, 1],
      ['server-equip-route', 1839, 1],
      ['server-unequip-route', 1884, 1],
      ['server-usable-capability', 696, 1],
      ['db-inventory-table', 265, 1],
      ['db-consume-function', 1525, 1],
      ['db-consume-equip-guard', 1537, 1],
      ['db-consume-delete-last', 1546, 1],
      ['db-equip-function', 1563, 1],
      ['db-unequip-function', 1591, 1],
      ['item-card-model', 139, 1],
      ['item-card-discard-one', 292, 1],
      ['item-card-equipped-unequip', 263, 1],
      ['item-card-open-tile', 926, 1],
      ['game-app-item-action-dispatch', 599, 1],
      ['game-app-use-inventory', 8058, 1],
      ['game-app-discard-inventory', 8084, 1],
      ['game-app-permanent-delete-copy', 8086, 1],
      ['game-app-equip-inventory', 8112, 1],
      ['game-app-unequip-inventory', 8140, 1],
      ['game-app-render-character', 7805, 1],
      ['game-app-pinned-card-reopen', 8047, 1],
      ['game-app-remaining-quantity', 8015, 1],
      ['game-app-discard-toast', 8030, 1],
    ],
  );
  const presentProtocolTokens = source.protocolTokenSearch.filter(
    (entry) => entry.present,
  );
  assert.deepEqual(presentProtocolTokens, [
    { token: '0x8335', occurrences: 1, present: true },
  ]);
  assert.equal(source.protocolTokenSearch.length, 16);
  assert.equal(source.sourceTagIsProvenanceOnly, true);
  assert.equal(source.binaryTransportExplicitlyRejected, true);
  assert.equal(source.plannerScope.supportedInventoryItems, 42);
  assert.equal(source.plannerScope.supportedTeleportItems, 40);
  assert.equal(source.plannerScope.supportedResetSkillItems, 2);
  assert.equal(source.plannerScope.unsupportedInventoryItems, 44);
  assert.equal(source.plannerScope.inventoryProcCatalogItems, 86);
  assert.equal(
    sha256(Buffer.from(source.plannerScope.supportedIds.join(','))),
    '8bf60fc55031617bda9f8770601f557ecf5b8371cf484222c37bbea94f246f19',
  );
  assert.equal(
    sha256(Buffer.from(source.plannerScope.unsupportedIds.join(','))),
    '6c2a2a0022f842e550365c16127f86c7935ec15eac310b937e164fd552327c7d',
  );
  assert.equal(source.realtimeTransport.jsonTextOnly, true);
  assert.equal(source.realtimeTransport.binaryRejectedCode, 'BINARY_UNSUPPORTED');
  assert.equal(source.realtimeTransport.flowOrdered, true);
  assert.equal(source.realtimeTransport.persistenceAndConsumptionSeparate, true);
  assert.equal(source.realtimeTransport.refundAfterConsumptionFailurePresent, false);
  assert.deepEqual(
    source.realtimeTransport.flowOrder.map((entry) => entry.id),
    [
      'commitResources',
      'emitPlayerUpdate',
      'persistConnection',
      'consumeInventoryItem',
      'inventorySerialization',
      'resetSkillBranch',
      'teleportBranch',
    ],
  );
  assert.equal(source.httpInventoryRoutes.discard, true);
  assert.equal(source.httpInventoryRoutes.equip, true);
  assert.equal(source.httpInventoryRoutes.unequip, true);
  assert.equal(source.httpInventoryRoutes.usableServerComputed, true);
  assert.equal(source.sqliteInventorySchema.columnCount, 9);
  assert.deepEqual(source.sqliteInventorySchema.columns, [
    'id',
    'character_id',
    'item_key',
    'quantity',
    'slot',
    'equipped_slot',
    'instance_color',
    'acquired_at',
    'updated_at',
  ]);
  assert.equal(source.sqliteInventorySchema.originalHeldSlotColumnsPresent, false);
  assert.equal(source.sqliteInventorySchema.originalDirtySaveColumnsPresent, false);
  assert.equal(source.sqliteInventorySchema.auditTablePresent, false);
  assert.equal(source.sqliteStoreOperations.consumeUsesBeginImmediate, true);
  assert.equal(source.sqliteStoreOperations.equipUsesBeginImmediate, true);
  assert.equal(source.sqliteStoreOperations.unequipUsesExplicitTransaction, false);
  assert.equal(source.itemCardAndClientActions.unifiedModelPresent, true);
  assert.equal(source.itemCardAndClientActions.w067ReopenContinuityPresent, true);
  assert.equal(source.itemCardAndClientActions.w067RemainingQuantityFeedbackPresent, true);
  assert.equal(source.w067Evidence.reportRelease, 'v0.5.9 / V082-01');
  assert.equal(source.w067Evidence.witnessPinId, 'w067_witness');
  assert.deepEqual(source.w067Evidence.witnessPinIdentity, {
    path: W067_WITNESS_SUPERSESSION.current.path,
    bytes: W067_WITNESS_SUPERSESSION.current.bytes,
    lines: W067_WITNESS_SUPERSESSION.current.lines,
    sha256: W067_WITNESS_SUPERSESSION.current.sha256,
  });
  assert.deepEqual(
    source.w067Evidence.witnessSupersession,
    W067_WITNESS_SUPERSESSION,
  );
  assert.deepEqual(source.w067Evidence.reportMentionedWebPins, [
    'web_item_card',
    'web_game_app',
  ]);
  assert.equal(source.w067Evidence.reportMentionsEveryWebPin, false);
  assert.equal(source.w067Evidence.assertions.passed, 13);
  assert.equal(source.w067Evidence.assertions.total, 13);
  assert.equal(source.w067Evidence.assertions.allPassed, true);
  assert.equal(source.w067Evidence.scenarioCount, 13);
  assert.ok(source.w067Evidence.scenarioStatuses.every((status) => status === 'passed'));
  assert.equal(source.w067Evidence.serverErrorCount, 0);
  assert.equal(source.w067Evidence.dialogCount, 2);
  assert.equal(source.w067Evidence.fatalError, null);
  assert.equal(webAudit.findings.length, 11);
  assert.deepEqual(
    webAudit.findings.map((finding) => finding.id),
    WEB_GAP_FINDING_SPECS.map((finding) => finding.id),
  );
  assert.ok(webAudit.findings.every((finding) => (
    finding.status === 'open'
    && finding.runtimeClosed === false
    && finding.runtimeClaim === false
    && finding.residualIds.length > 0
  )));
  assert.match(webAudit.w067Evidence.nonEquivalenceBoundary, /0x8335/u);
  assert.equal(webAudit.w067Evidence.continuityFixesConfirmed.length, 7);
  assert.equal(webAudit.summary.runtimeClaim, false);
});

test('E188 artifact invariants and manifest reject targeted mutations', () => {
  const original = baselineArtifacts.contentDocuments;
  assert.doesNotThrow(() => verifyArtifactInvariants({
    evidence: original['evidence.json'],
    clientContract: original['client-ui-protocol-contract.json'],
    serverContract: original['server-state-machine-contract.json'],
    webAudit: original['w067-current-web-gap-audit.json'],
    residuals: original['residuals-and-acceptance.json'],
    implementation: original['implementation-contract.json'],
  }));

  assertInvariantFailure((documents) => {
    documents['evidence.json'].inputPins[0].sha256 = '0'.repeat(64);
  }, 'E188-A012-evidence-input-pins');
  assertInvariantFailure((documents) => {
    documents['evidence.json'].inputPins.find(
      (entry) => entry.id === 'w067_witness',
    ).supersession.current.sha256 = '0'.repeat(64);
  }, 'E188-A012-evidence-input-pins');
  assertInvariantFailure((documents) => {
    documents['evidence.json'].binaryAnchors.client.spans[0].matched = false;
  }, 'E188-A016-evidence-client-spans');
  assertInvariantFailure((documents) => {
    documents['client-ui-protocol-contract.json']
      .packets[0].declaredPayloadBytes = 4;
  }, 'E188-A026-client-packet-lengths');
  assertInvariantFailure((documents) => {
    documents['client-ui-protocol-contract.json'].routing.conflictStatus = 'closed';
  }, 'E188-A031-client-action-routing-and-keymap-conflict');
  assertInvariantFailure((documents) => {
    documents['server-state-machine-contract.json'].itemCensus.noDropRows = 0;
  }, 'E188-A044-server-item-census');
  assertInvariantFailure((documents) => {
    documents['w067-current-web-gap-audit.json']
      .summary.supportedInventoryItems = 43;
  }, 'E188-A046-web-source-pins-and-anchors');
  assertInvariantFailure((documents) => {
    documents['w067-current-web-gap-audit.json']
      .w067Evidence.witnessSupersession.previous.sha256 = '0'.repeat(64);
  }, 'E188-A054-web-w067-evidence');
  assertInvariantFailure((documents) => {
    documents['residuals-and-acceptance.json'].residuals[0].status = 'closed';
  }, 'E188-A056-residuals-fixed-open-set');
  assertInvariantFailure((documents) => {
    documents['implementation-contract.json'].dependencyOrder[0].dependsOn = [
      'E188-I12',
    ];
  }, 'E188-A060-implementation-dependency-order');
  assertInvariantFailure((documents) => {
    documents['implementation-contract.json'].guardrails.pop();
  }, 'E188-A061-implementation-release-policy');
  assertInvariantFailure((documents) => {
    documents['w067-current-web-gap-audit.json'].readonlyBoundary.verifierNetworkUsed = true;
  }, 'E188-A007-web-metadata-and-boundary');
  assertInvariantFailure((documents) => {
    documents['implementation-contract.json'].runtimeClaim = true;
  }, 'E188-A010-implementation-metadata');

  const manifest = baselineArtifacts.manifestDocument;
  assert.doesNotThrow(() => verifyManifestDocument(
    manifest,
    original,
    baselineArtifacts.invariants,
    baselineArtifacts.totals,
    baselineArtifacts.gates,
  ));
  const changedFile = structuredClone(manifest);
  changedFile.files['evidence.json'].sha256 = '0'.repeat(64);
  assert.throws(
    () => verifyManifestDocument(
      changedFile,
      original,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.gates,
    ),
    (error) => (
      error instanceof E188Error
      && error.code === 'manifest-mismatch'
      && error.message.includes('manifest-file-evidence.json')
    ),
  );
  const changedSupersession = structuredClone(manifest);
  changedSupersession.inputPinSupersessions[0].current.sha256 = '0'.repeat(64);
  assert.throws(
    () => verifyManifestDocument(
      changedSupersession,
      original,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.gates,
    ),
    (error) => (
      error instanceof E188Error
      && error.code === 'manifest-mismatch'
      && error.message.includes('manifest-input-pin-supersessions')
    ),
  );
  const changedTotals = structuredClone(manifest);
  changedTotals.totals.residualCount = 0;
  assert.throws(
    () => verifyManifestDocument(
      changedTotals,
      original,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.gates,
    ),
    (error) => (
      error instanceof E188Error
      && error.code === 'manifest-mismatch'
      && error.message.includes('manifest-totals')
    ),
  );
  const selfHash = structuredClone(manifest);
  selfHash.selfExcluded = false;
  selfHash.files['manifest.json'] = {
    kind: 'self',
    bytes: 1,
    lines: 1,
    sha256: '0'.repeat(64),
  };
  assert.throws(
    () => verifyManifestDocument(
      selfHash,
      original,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.gates,
    ),
    (error) => (
      error instanceof E188Error
      && error.code === 'manifest-mismatch'
      && error.message.includes('manifest-output-set')
      && error.message.includes('manifest-self-exclusion')
    ),
  );
  const changedMetadata = structuredClone(manifest);
  changedMetadata.purpose = 'changed-manifest-purpose';
  assert.throws(
    () => verifyManifestDocument(
      changedMetadata,
      original,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.gates,
    ),
    (error) => (
      error instanceof E188Error
      && error.code === 'manifest-mismatch'
      && error.message.includes('manifest-metadata')
    ),
  );
});

test('E188 CLI writes atomically, stays byte-stable and enforces strict modes', () => {
  assert.ok(baselineRun.stdout.length > 0);
  const firstRun = JSON.parse(baselineRun.stdout);
  assert.equal(firstRun.mode, 'write');
  assert.equal(firstRun.evidenceId, 'E188');
  assert.equal(firstRun.round, 175);
  assert.equal(firstRun.issue, 194);
  assert.deepEqual(firstRun.assertions, baselineArtifacts.invariants.assertions);
  assert.equal(firstRun.assertions.total, 61);
  assert.equal(firstRun.assertions.passed, 61);
  assert.equal(firstRun.assertions.failed, 0);
  assert.equal(firstRun.readback.checked, 7);
  assert.equal(firstRun.readback.matched, 7);
  assert.equal(firstRun.readback.manifestSelfExcluded, true);
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);

  const secondRun = runCli(['--write'], baselineDirectory);
  assert.equal(secondRun.status, 0, secondRun.stderr);
  assert.deepEqual(outputIdentities(baselineDirectory), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);
  const buffers = outputBuffers(baselineDirectory);
  for (const name of OUTPUT_NAMES) {
    assert.ok(buffers[name].equals(baselineArtifacts.expectedBuffers[name]));
    assert.equal(
      stableJson(JSON.parse(buffers[name].toString('utf8'))),
      buffers[name].toString('utf8'),
    );
  }
  const manifest = JSON.parse(buffers['manifest.json'].toString('utf8'));
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...CONTENT_OUTPUT_NAMES].sort(),
  );
  assert.equal(manifest.files['manifest.json'], undefined);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.deepEqual(
    manifest.inputPinSupersessions,
    [W067_WITNESS_SUPERSESSION],
  );
  for (const name of CONTENT_OUTPUT_NAMES) {
    assert.equal(manifest.files[name].sha256, baselineHashes[name].sha256);
    assert.equal(manifest.files[name].bytes, baselineHashes[name].bytes);
    assert.equal(manifest.files[name].lines, baselineHashes[name].lines);
  }

  const verifyRun = runCli(['--verify'], baselineDirectory);
  assert.equal(verifyRun.status, 0, verifyRun.stderr);
  const noArgRun = runCli([], baselineDirectory);
  assert.equal(noArgRun.status, 0, noArgRun.stderr);
  const verifyPayload = JSON.parse(verifyRun.stdout);
  const noArgPayload = JSON.parse(noArgRun.stdout);
  assert.equal(verifyPayload.mode, 'readback');
  assert.equal(noArgPayload.mode, 'readback');
  const comparable = (payload) => ({
    assertions: payload.assertions,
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
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);

  const helpRun = runCli(['--help']);
  assert.equal(helpRun.status, 0, helpRun.stderr);
  const help = JSON.parse(helpRun.stdout);
  assert.equal(help.evidenceId, 'E188');
  assert.equal(help.usage.length, 4);
  assert.equal(help.outputDirectory, OUTPUT_LOGICAL_ROOT);
  assert.equal(help.readbackChecks, 7);

  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.equal(assertSupportedArguments(['--help']), '--help');
  assert.deepEqual(parseCliArguments([]), { mode: '--verify' });
  assert.deepEqual(parseCliArguments(['--help']), { mode: '--help' });
  for (const invalid of [
    ['--audit'],
    ['--verify', '--write'],
    ['write'],
    ['--write', '.'],
    ['--help', '--verify'],
  ]) {
    assert.throws(
      () => assertSupportedArguments(invalid),
      (error) => (
        error instanceof E188Error && error.code === 'unsupported-arguments'
      ),
    );
  }
  assertCliFailure(runCli(['--audit'], baselineDirectory), 'unsupported-arguments');
});

test('E188 output gates reject tamper, missing, extra, non-regular, link and secret content', () => {
  const expectedTexts = baselineArtifacts.expectedTexts;

  const tamperedDirectory = copyOutput('tampered-output');
  fs.appendFileSync(path.join(tamperedDirectory, 'evidence.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(
      tamperedDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => error instanceof E188Error && error.code === 'output-content-mismatch',
  );
  assertCliFailure(runCli(['--verify'], tamperedDirectory), 'output-content-mismatch');

  const extraDirectory = copyOutput('extra-output');
  const extraEvidenceBefore = fs.readFileSync(path.join(extraDirectory, 'evidence.json'));
  fs.writeFileSync(path.join(extraDirectory, 'sentinel.txt'), 'unexpected\n');
  const extraShape = inspectOutputDirectory(extraDirectory);
  assert.deepEqual(extraShape.unexpectedEntries, ['sentinel.txt']);
  assert.throws(
    () => rejectUnsafeOutputShape(extraShape),
    (error) => (
      error instanceof E188Error && error.code === 'output-shape-violation'
    ),
  );
  assert.throws(
    () => verifyExpectedOutputs(
      extraDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E188Error && error.code === 'unexpected-output-entries'
    ),
  );
  assertCliFailure(runCli(['--write'], extraDirectory), 'output-shape-violation');
  assert.ok(
    fs.readFileSync(path.join(extraDirectory, 'evidence.json'))
      .equals(extraEvidenceBefore),
  );
  assert.deepEqual(workspaceSiblingNoise(extraDirectory), []);

  const missingDirectory = copyOutput('missing-output');
  fs.rmSync(path.join(missingDirectory, 'implementation-contract.json'));
  const missingShape = inspectOutputDirectory(missingDirectory);
  assert.deepEqual(missingShape.missingExpectedEntries, [
    'implementation-contract.json',
  ]);
  assert.throws(
    () => verifyExpectedOutputs(
      missingDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E188Error && error.code === 'missing-output-entries'
    ),
  );
  assertCliFailure(runCli(['--verify'], missingDirectory), 'readback-incomplete');

  const nonRegularDirectory = copyOutput('non-regular-output');
  const evidenceTarget = path.join(nonRegularDirectory, 'evidence.json');
  fs.rmSync(evidenceTarget);
  fs.mkdirSync(evidenceTarget);
  const nonRegularShape = inspectOutputDirectory(nonRegularDirectory);
  assert.deepEqual(nonRegularShape.expectedNonRegularEntries, ['evidence.json']);
  assert.throws(
    () => verifyExpectedOutputs(
      nonRegularDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E188Error
      && error.code === 'non-regular-output-entries'
    ),
  );
  assertCliFailure(runCli(['--verify'], nonRegularDirectory), 'output-shape-violation');

  const filePath = path.join(temporaryRoot, 'not-a-directory.txt');
  fs.writeFileSync(filePath, 'plain file\n');
  const fileShape = inspectOutputDirectory(filePath);
  assert.equal(fileShape.directoryError, 'output-directory-is-not-a-directory');
  assert.throws(
    () => rejectUnsafeOutputShape(fileShape),
    (error) => (
      error instanceof E188Error
      && error.code === 'output-directory-is-not-a-directory'
    ),
  );
  assert.throws(
    () => verifyExpectedOutputs(
      filePath,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E188Error && error.code === 'output-directory-invalid'
    ),
  );

  const absentDirectory = path.join(temporaryRoot, 'absent-output');
  const absentShape = inspectOutputDirectory(absentDirectory);
  assert.equal(absentShape.exists, false);
  assert.deepEqual(absentShape.missingExpectedEntries, OUTPUT_NAMES);
  assertCliFailure(runCli(['--verify'], absentDirectory), 'readback-incomplete');

  const linkPath = path.join(temporaryRoot, 'linked-output');
  createDirectoryLink(baselineDirectory, linkPath);
  try {
    const linkShape = inspectOutputDirectory(linkPath);
    assert.equal(
      linkShape.directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assertCliFailure(
      runCli(['--verify'], linkPath),
      'output-directory-is-symlink-or-junction',
    );
  } finally {
    removeLink(linkPath);
  }

  const secretDirectory = copyOutput('secret-output');
  const secretEvidence = cloneDocument('evidence.json');
  secretEvidence.syntheticSecretNote =
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz';
  const secretText = stableJson(secretEvidence);
  const secretBuffer = Buffer.from(secretText, 'utf8');
  fs.writeFileSync(path.join(secretDirectory, 'evidence.json'), secretBuffer);
  assert.throws(
    () => verifyExpectedOutputs(
      secretDirectory,
      {
        ...expectedTexts,
        'evidence.json': secretText,
      },
      {
        ...baselineArtifacts.expectedBuffers,
        'evidence.json': secretBuffer,
      },
    ),
    (error) => error instanceof E188Error && error.code === 'secret-pattern-detected',
  );
});

test('E188 pin drift, missing inputs, non-regular inputs and secrets fail closed', () => {
  const pinnedCopyRoot = path.join(temporaryRoot, 'pinned-copy');
  for (const pin of INPUT_PINS) {
    const destination = path.join(
      pinnedCopyRoot,
      ...pin.path.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(resolveInputPath(pin, repoRoot), destination);
  }
  const copiedPins = verifyPinnedFiles(pinnedCopyRoot);
  assert.equal(copiedPins.length, 39);
  assert.ok(copiedPins.every((entry) => entry.matched === true));
  const copiedArtifacts = buildArtifacts({ rootDirectory: pinnedCopyRoot });
  assert.deepEqual(
    copiedArtifacts.invariants.assertions,
    baselineArtifacts.invariants.assertions,
  );

  const targetPin = INPUT_PINS.find((entry) => entry.id === 'web_item_use');
  const targetPath = path.join(pinnedCopyRoot, ...targetPin.path.split('/'));
  const original = fs.readFileSync(targetPath);
  const mutated = Buffer.from(original);
  mutated[0] ^= 0x01;
  fs.writeFileSync(targetPath, mutated);
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => (
      error instanceof E188Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('web_item_use')
    ),
  );
  fs.writeFileSync(targetPath, original);
  assert.doesNotThrow(() => buildArtifacts({ rootDirectory: pinnedCopyRoot }));

  const nonRegularRoot = path.join(temporaryRoot, 'non-regular-pin-root');
  const clientPin = INPUT_PINS.find((entry) => entry.id === 'client');
  const clientDestination = path.join(
    nonRegularRoot,
    ...clientPin.path.split('/'),
  );
  fs.mkdirSync(clientDestination, { recursive: true });
  assert.throws(
    () => verifyPinnedFiles(nonRegularRoot),
    (error) => (
      error instanceof E188Error
      && error.code === 'input-not-regular-file'
      && error.message.includes('client')
    ),
  );

  const emptyPinRoot = path.join(temporaryRoot, 'empty-pin-root');
  fs.mkdirSync(emptyPinRoot);
  assert.throws(
    () => verifyPinnedFiles(emptyPinRoot),
    (error) => (
      error instanceof E188Error
      && error.code === 'input-missing'
      && error.message.includes('client')
      && error.message.includes('ENOENT')
    ),
  );
  assert.throws(
    () => buildArtifacts({ rootDirectory: emptyPinRoot }),
    (error) => (
      error instanceof E188Error
      && error.code === 'input-missing'
      && error.message.includes('client')
    ),
  );

  for (const secretText of [
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
    '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
    'mysql://user:supersecret@example.invalid/database',
  ]) {
    assert.throws(
      () => assertNoSecretPatterns(secretText, 'synthetic-secret'),
      (error) => (
        error instanceof E188Error && error.code === 'secret-pattern-detected'
      ),
    );
  }
  assert.doesNotThrow(() => assertNoSecretPatterns('static evidence only', 'safe'));
});

test('E188 report, script, test and seven output artifacts close as one bundle', () => {
  assert.equal(fs.existsSync(reportPath), true, REPORT_RELATIVE_PATH);
  const reportText = fs.readFileSync(reportPath, 'utf8');
  assert.ok(reportText.length > 15_000);
  assert.match(reportText, /^---\r?\n/u);
  assert.match(reportText, /evidenceId:\s*E188/u);
  assert.match(reportText, /round:\s*175/u);
  assert.match(reportText, /issue:\s*194/u);
  assert.match(reportText, /#194/u);
  assert.match(reportText, /staticOnly=true/u);
  assert.match(reportText, /runtimeClaim=false/u);
  assert.match(reportText, /61\/61/u);
  assert.match(reportText, /7\/7/u);
  assert.match(reportText, /39/u);
  assert.match(reportText, /11,761/u);
  assert.match(reportText, /315/u);
  assert.match(reportText, /0x8335/u);
  assert.match(reportText, /0xb38c/u);
  assert.match(reportText, /0x805e/u);
  assert.match(reportText, /0x8029/u);
  assert.match(reportText, /0x802f/u);
  assert.match(reportText, /0x8030/u);
  assert.match(reportText, /DoUpItemCast/u);
  assert.match(reportText, /DoUpDestroyHeld/u);
  assert.match(reportText, /no_drop/u);
  assert.match(reportText, /0xffff/u);
  assert.match(reportText, /0x00ff/u);
  assert.match(reportText, /request_save_player_item/u);
  assert.match(reportText, /BINARY_UNSUPPORTED/u);
  assert.match(reportText, /42\/44/u);
  assert.match(reportText, /inventory_items/u);
  assert.match(reportText, /13\/13/u);
  assert.match(reportText, /RF-W067/u);
  assert.match(reportText, /W067-WITNESS-SUPERSESSION-V2/u);
  assert.ok(reportText.includes(W067_WITNESS_SUPERSESSION.current.path));
  assert.ok(reportText.includes(W067_WITNESS_SUPERSESSION.current.sha256));
  assert.ok(
    reportText.includes(
      W067_WITNESS_SUPERSESSION.current.reconstructsOriginal.sha256,
    ),
  );
  assert.ok(reportText.includes(W067_WITNESS_SUPERSESSION.previous.sha256));
  assert.match(reportText, /300b/u);
  assert.match(reportText, /3015/u);
  for (const residual of RESIDUAL_SPECS.map((entry) => entry.id)) {
    assert.ok(reportText.includes(residual), `report missing ${residual}`);
  }
  for (const vector of ACCEPTANCE_VECTOR_SPECS.map((entry) => entry.id)) {
    assert.ok(reportText.includes(vector), `report missing ${vector}`);
  }
  for (const requirement of IMPLEMENTATION_REQUIREMENT_SPECS.map((entry) => entry.id)) {
    assert.ok(reportText.includes(requirement), `report missing ${requirement}`);
  }
  for (const finding of WEB_GAP_FINDING_SPECS.map((entry) => entry.id)) {
    assert.ok(reportText.includes(finding), `report missing ${finding}`);
  }
  assert.doesNotMatch(reportText, /AppData/iu);
  assert.doesNotMatch(reportText, /C:\\Users\\/iu);
  assert.doesNotMatch(reportText, /\/tmp\//iu);
  assert.equal(reportText.includes(temporaryRoot), false);
  assert.equal(reportText.includes(os.tmpdir()), false);
  assert.doesNotThrow(() => assertNoSecretPatterns(reportText, 'e188-report'));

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
  assert.equal(fs.existsSync(defaultOutputDirectory), true);
  assert.deepEqual(
    outputIdentities(defaultOutputDirectory),
    baselineHashes,
  );
  assert.deepEqual(
    fs.readdirSync(defaultOutputDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );
  assert.equal(fs.existsSync(path.join(defaultOutputDirectory, 'manifest.json')), true);
  assert.equal(
    fs.readdirSync(defaultOutputDirectory).includes(path.basename(reportPath)),
    false,
  );
});
