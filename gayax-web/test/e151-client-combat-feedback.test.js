import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  CONTENT_ARTIFACT_NAMES,
  EXACT_PACKET_HEX,
  FIXED_TIMESTAMP,
  FRAME_SPECS,
  INPUT_SPECS,
  ISSUE,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESIDUALS,
  ROUND_DATE,
  ROUND_INDEX,
  SCRIPT_RELATIVE,
  STATUS,
  TEST_RELATIVE,
  WORK_ITEM,
  buildCorpseFrame,
  buildDamageFrame,
  buildPacketFixtureSet,
  buildPackedResourceFrame,
  buildPlayerKilledFrame,
  classifyBadCastDistance,
  computeHpTargetPercent,
  createRecorder,
  decodeCorpsePayload,
  decodeKillPayload,
  decodeResourcePayload,
  mapSpawnRawKind,
  matchCastSlot,
  modelBadCast,
  modelDamageFeedback,
  modelDeathFeedback,
  modelMessageGate,
  modelPlayerKilled,
  modelResourceUpdate,
  parseCliArgs,
  parseClientPe,
  parseCombatFrame,
  runCli,
  sha256,
  stableJson,
  transformedAttackerKind,
  verifyClientStaticEvidence,
  verifyCombatFeedbackEvidence,
  verifyCombatFeedbackModels,
  verifyCombatFeedbackOutputArtifacts,
  writeCombatFeedbackArtifacts,
} from '../scripts/verify-e151-client-combat-feedback.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(webRoot, 'scripts', 'verify-e151-client-combat-feedback.mjs');
const testPath = path.join(webRoot, 'test', 'e151-client-combat-feedback.test.js');

const expectedAreaCounts = Object.freeze({
  'binary.anchor': 90,
  'binary.calls': 17,
  'binary.client': 1,
  'binary.decode': 8,
  'binary.dispatch': 14,
  'binary.kind_map': 13,
  'binary.section': 6,
  'binary.span': 61,
  'binary.table': 8,
  dependency: 21,
  'frozen.summary': 17,
  'model.badCast': 8,
  'model.damage': 5,
  'model.death': 8,
  'model.frame': 11,
  'model.playerKilled': 2,
  'model.resource': 9,
  'packet.fixture': 19,
});

function directoryHashes(directory) {
  return Object.fromEntries(
    fs.readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((entry) => [
        entry.name,
        sha256(fs.readFileSync(path.join(directory, entry.name))),
      ]),
  );
}

function inputHashes() {
  return Object.fromEntries(
    INPUT_SPECS.map((spec) => [
      spec.id,
      sha256(fs.readFileSync(path.join(
        repoRoot,
        ...spec.logicalPath.split('/'),
      ))),
    ]),
  );
}

function copyDirectory(source, target) {
  fs.cpSync(source, target, { recursive: true, errorOnExist: true });
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

const playbackSlots = (length = 10) => Array.from({ length }, () => null);
const partyIds = [9, 10, 11, 12, 13, 14, 15, 16];
const partyRecordIds = [109, 110, 111, 112, 113, 114, 115, 116];
const deathSpawn = Object.freeze({
  present: true,
  rawKind: 2,
  subkind: 0,
  f0: 0,
  artKind: 0x67,
  value5a8Present: true,
  storedNameFirstByte: 0x41,
  value5b0Present: false,
  secondaryTargetF4: 0,
});
const deathPayload = Object.freeze({
  victimId: 2,
  corpseNameBytes: Buffer.alloc(24, 0),
});
const badCastPayload = Object.freeze({
  spawnId: 5,
  spellId: 0x0304,
  timeId: 0x0506,
  cause: 7,
  targetId: 0x090a,
});
const badCastSpawn = Object.freeze({
  present: true,
  rawKind: 2,
  artKind: 0x71,
  value5b0Present: true,
  f0: 0,
});

let temporaryRoot;
let baselineOutputDirectory;
let baselineWritten;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e151-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineWritten = writeCombatFeedbackArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E151 固定身份、20 输入与 318/275/43 断言 census', () => {
  assert.equal(WORK_ITEM, 'E151');
  assert.equal(ISSUE, 125);
  assert.equal(ROUND_INDEX, 124);
  assert.equal(ROUND_DATE, '2026-12-19');
  assert.equal(FIXED_TIMESTAMP, '2026-12-19T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e151-client-combat-feedback',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e151-client-combat-feedback.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e151-client-combat-feedback.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-124-RR-06-RR-07-RR-16-E151-客户端战斗反馈八类下行帧解包消费静态闭环.md',
  );
  assert.deepEqual(ARTIFACT_NAMES, [
    'schema.json',
    'contract.json',
    'evidence.json',
    'residuals.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_ARTIFACT_NAMES, [
    'schema.json',
    'contract.json',
    'evidence.json',
    'residuals.json',
  ]);
  assert.equal(INPUT_SPECS.length, 20);
  assert.deepEqual(INPUT_SPECS[0], {
    id: 'client',
    role: 'canonical-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    lines: 19_324,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    binary: true,
  });
  assert.equal(INPUT_SPECS[19].id, 'e150_report');

  const evidence = verifyCombatFeedbackEvidence();
  assert.equal(evidence.status, 'static-and-model-verified');
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.verification.staticAssertions, 275);
  assert.equal(evidence.verification.modelAssertions, 43);
  assert.equal(evidence.verification.assertionsCount, 318);
  assert.equal(evidence.verification.passedAssertions, 318);
  assert.equal(evidence.verification.failedAssertions, 0);
  assert.equal(evidence.verification.uniqueAssertionIds, 318);
  assert.deepEqual(evidence.verification.areas, expectedAreaCounts);
  assert.equal(evidence.assertions.length, 318);
  assert.equal(new Set(evidence.assertions.map((entry) => entry.id)).size, 318);
  assert.ok(evidence.assertions.every((entry) => entry.passed === true));

  assert.equal(evidence.staticEvidence.dependencies.length, 20);
  assert.equal(evidence.staticEvidence.pe.entryPoint, '0x00595bd0');
  assert.equal(evidence.staticEvidence.pe.entryPointRva, '0x00195bd0');
  assert.equal(evidence.staticEvidence.pe.sections.length, 5);
  assert.equal(evidence.staticEvidence.spans.length, 60);
  assert.equal(evidence.staticEvidence.tables.length, 7);
  assert.equal(evidence.staticEvidence.anchors.length, 89);
  assert.equal(evidence.staticEvidence.dispatch.mappings.length, 8);
  assert.equal(evidence.staticEvidence.calls.directEdges, 55);
  assert.equal(evidence.staticEvidence.calls.indirectEdges, 17);
  assert.equal(evidence.staticEvidence.packets.frames.length, 9);
  assert.equal(evidence.staticEvidence.packets.e128PacketFrames.length, 8);

  assert.equal(FRAME_SPECS.length, 8);
  assert.equal(new Set(FRAME_SPECS.map((frame) => frame.opcode)).size, 8);
  assert.deepEqual(
    FRAME_SPECS.map((frame) => [frame.key, frame.opcode, frame.wireLength]),
    [
      ['damage', 0x012f, 16],
      ['hp', 0x000f, 20],
      ['mp', 0x0010, 14],
      ['sp', 0x0054, 14],
      ['kill', 0x0011, 20],
      ['corpse', 0x005a, 34],
      ['playerKilled', 0x004d, 56],
      ['badCast', 0x000d, 18],
    ],
  );
  assert.deepEqual(evidence.modelEvidence, {
    packetFixtureCount: 8,
    parsedFrameKeys: [
      'badCast',
      'corpse',
      'damage',
      'hp',
      'kill',
      'killNegativeKind',
      'mp',
      'playerKilled',
      'sp',
    ],
    damageChecked: 7,
    resourceChecked: 7,
    deathChecked: 10,
    playerKilledChecked: 2,
    badCastChecked: 8,
    distanceChecked: 4,
    messageModeChecked: 11,
  });
  assert.equal(RESIDUALS.length, 10);
  assert.deepEqual(
    RESIDUALS.map((entry) => entry.id),
    Array.from({ length: 10 }, (_, index) => `E151-R${String(index + 1).padStart(2, '0')}`),
  );
  assert.ok(RESIDUALS.every((entry) => entry.status === 'open'));
});

test('公共帧解析负例、九组精确 wire fixture 与解码边界', () => {
  const packetSet = buildPacketFixtureSet();
  assert.deepEqual(
    Object.keys(packetSet.frames).sort(),
    Object.keys(EXACT_PACKET_HEX).sort(),
  );
  for (const [key, expectedHex] of Object.entries(EXACT_PACKET_HEX)) {
    const frame = packetSet.frames[key];
    assert.equal(frame.toString('hex'), expectedHex);
    const parsed = parseCombatFrame(frame);
    assert.equal(parsed.magic, '0xb38c');
    assert.equal(parsed.wireLength, frame.length);
    assert.equal(parsed.declaredLength, frame.length - 4);
    assert.equal(parsed.payload.length, frame.length - 8);
    assert.equal(parsed.timecode, 0x1234);
  }

  assert.throws(
    () => parseCombatFrame('not-a-buffer'),
    /frame must be a Buffer/u,
  );
  assert.throws(
    () => parseCombatFrame(Buffer.alloc(7)),
    /frame shorter than 8-byte common header/u,
  );
  const badMagic = Buffer.from(packetSet.frames.damage);
  badMagic.writeUInt16LE(0, 0);
  assert.throws(() => parseCombatFrame(badMagic), /frame magic mismatch: 0x0000/u);
  const badOpcode = Buffer.from(packetSet.frames.damage);
  badOpcode.writeUInt16LE(1, 4);
  assert.throws(
    () => parseCombatFrame(badOpcode),
    /unsupported combat-feedback opcode: 0x0001/u,
  );
  assert.throws(
    () => parseCombatFrame(packetSet.frames.damage.subarray(0, 15)),
    /frame wire length mismatch: actual=15 declared\+4=16/u,
  );
  assert.throws(
    () => parseCombatFrame(
      Buffer.concat([packetSet.frames.damage, Buffer.from([0])]),
    ),
    /frame wire length mismatch: actual=17 declared\+4=16/u,
  );
  const declaredMismatch = Buffer.from(packetSet.frames.damage);
  declaredMismatch.writeUInt16LE(0x0d, 2);
  assert.throws(
    () => parseCombatFrame(declaredMismatch),
    /frame wire length mismatch: actual=16 declared\+4=17/u,
  );
  const nonStrict = parseCombatFrame(
    Buffer.concat([packetSet.frames.damage, Buffer.from([0x7f])]),
    { strict: false },
  );
  assert.equal(nonStrict.wireLength, 16);
  assert.equal(nonStrict.payload.length, 9);

  assert.equal(packetSet.frames.damage.readUInt16LE(12), 0x0004);
  assert.equal(packetSet.frames.kill.readInt16LE(12), 2);
  assert.equal(packetSet.frames.killNegativeKind.readInt16LE(12), -1);
  assert.equal(packetSet.frames.playerKilled.length, 56);
  assert.equal(packetSet.frames.playerKilled.subarray(8).length, 48);
  assert.ok(packetSet.frames.playerKilled.subarray(8).every((byte) => byte === 0xaa));
  assert.equal(transformedAttackerKind(0x0004), 2);
  assert.equal(transformedAttackerKind(0x0044), 34);
  assert.equal(transformedAttackerKind(0xfffe), -1);
  assert.equal(transformedAttackerKind(0xffff), -1);
  assert.equal(classifyBadCastDistance(1999.999), true);
  assert.equal(classifyBadCastDistance(2000), false);
  assert.equal(classifyBadCastDistance(2000.001), false);
  assert.equal(classifyBadCastDistance(Number.NaN), true);

  assert.deepEqual(decodeResourcePayload('hp', Buffer.from('020100004433221188776655', 'hex')), {
    spawnId: 0x0102,
    padding: 0,
    current: 0x11223344,
    max: 0x55667788,
  });
  assert.deepEqual(decodeResourcePayload('mp', Buffer.from('020134127856', 'hex')), {
    spawnId: 0x0102,
    current: 0x1234,
    max: 0x5678,
  });
  const killDecoded = decodeKillPayload(packetSet.frames.kill.subarray(8));
  assert.equal(killDecoded.victimId, 0x0102);
  assert.equal(killDecoded.transformedAttackerKind, 2);
  const corpseDecoded = decodeCorpsePayload(packetSet.corpsePayload);
  assert.equal(corpseDecoded.victimId, 0x0100);
  assert.equal(corpseDecoded.corpseNameHex, '02030405060708090a0b0c0d0e0f10111213141516171819');

  assert.throws(
    () => buildDamageFrame([1, 2, 3]),
    /damage fields must contain four u16 values/u,
  );
  assert.throws(
    () => buildPackedResourceFrame({
      opcode: 0x012f,
      spawnId: 1,
      current: 2,
      max: 3,
    }),
    /packed resource opcode must be 0x0010 or 0x0054/u,
  );
  assert.throws(
    () => buildCorpseFrame(Buffer.alloc(25)),
    /corpse payload must be a 26-byte Buffer/u,
  );
  assert.throws(
    () => buildPlayerKilledFrame(Buffer.alloc(47)),
    /player-killed payload must be a 48-byte Buffer/u,
  );
  assert.throws(
    () => parseClientPe(Buffer.alloc(64), (condition, message) => {
      if (!condition) throw new Error(message);
    }),
    /client MZ header/u,
  );
});

test('伤害、资源、死亡、PlayerKilled 与 BadCast 模型边界', () => {
  const damageZero = modelDamageFeedback({
    fields: [0, 0, 0, 0],
    previousLow: [0xffffffff, 0x80000000],
  });
  assert.deepEqual(damageZero.highPair, [0, 0]);
  assert.deepEqual(damageZero.lowPairAfter, [0xffffffff, 0x80000000]);
  assert.equal(damageZero.formatted, '-2147483648--1');
  assert.equal(damageZero.fourValueMode, false);
  const damageFour = modelDamageFeedback({
    fields: [10, 20, 0xffff, 1],
    previousLow: [0xffffffff, 0],
  });
  assert.equal(damageFour.fourValueMode, true);
  assert.equal(damageFour.formatted, '1-65535, 10-20');
  const damageMissingSlot = modelDamageFeedback({
    fields: [1, 2, 3, 4],
    feedbackSlotPresent: false,
  });
  assert.deepEqual(damageMissingSlot.highPair, [3, 4]);
  assert.deepEqual(damageMissingSlot.lowPairAfter, [0, 0]);
  assert.equal(damageMissingSlot.faultResidual, 'dereference-of-null-feedback-slot-unexecuted');

  assert.equal(mapSpawnRawKind(0x64), 8);
  assert.equal(mapSpawnRawKind(0x6e), 8);
  assert.equal(mapSpawnRawKind(0x6f), 0x6f);
  assert.equal(mapSpawnRawKind(0x70), 8);
  assert.equal(mapSpawnRawKind(0x71), 0x71);
  assert.equal(
    computeHpTargetPercent({
      rawKind: 0x64,
      subkind: 7,
      current: 25,
      max: 100,
    }),
    -1,
  );
  assert.equal(
    computeHpTargetPercent({
      rawKind: 0x6f,
      subkind: 7,
      current: 25,
      max: 100,
    }),
    9,
  );
  assert.equal(
    computeHpTargetPercent({
      rawKind: 2,
      subkind: 0,
      current: 0,
      max: 0,
    }),
    100,
  );
  assert.equal(
    computeHpTargetPercent({
      rawKind: 2,
      subkind: 0,
      current: 1,
      max: 2,
    }),
    18,
  );
  assert.deepEqual(
    computeHpTargetPercent({
      rawKind: 2,
      subkind: 0,
      current: 0x20000000,
      max: 0xffffffff,
    }),
    {
      fault: 'idiv-overflow',
      mappedKind: 2,
      rawNumerator: -2147483648,
      denominator: -1,
    },
  );

  const hpPartyHit = modelResourceUpdate({
    resource: 'hp',
    payload: { spawnId: 16, padding: 0, current: 40, max: 80 },
    selfId: 1,
    targetId: 0,
    spawn: { present: true, rawKind: 2 },
    self: {
      partyActive: true,
      partyIds,
      partyRecordIds,
      partyOldMax: 77,
    },
    hud: {
      partyWidgetPresent: true,
      partyCommitWidgetPresent: true,
    },
  });
  assert.equal(hpPartyHit.outcome, 'processed');
  assert.deepEqual(hpPartyHit.partyMatch, { index: 7, partyId: 116 });
  assert.deepEqual(hpPartyHit.writes, {
    spawn: { '+0x198': 40, '+0x19c': 80 },
  });
  assert.deepEqual(hpPartyHit.commands[0].fields, {
    '+0xc8': 77,
    '+0x50': 40,
    '+0x54': 80,
  });
  const hpPartyNinthMiss = modelResourceUpdate({
    resource: 'hp',
    payload: { spawnId: 99, padding: 0, current: 40, max: 80 },
    selfId: 1,
    targetId: 0,
    spawn: { present: true, rawKind: 2 },
    self: {
      partyActive: true,
      partyIds: [...partyIds, 99],
      partyRecordIds: [...partyRecordIds, 199],
      partyOldMax: 77,
    },
    hud: {
      partyWidgetPresent: true,
      partyCommitWidgetPresent: true,
    },
  });
  assert.equal(hpPartyNinthMiss.partyMatch, null);
  assert.deepEqual(hpPartyNinthMiss.commands, []);
  assert.equal(
    modelResourceUpdate({
      resource: 'sp',
      payload: { spawnId: 0, current: 1, max: 2 },
      selfId: 1,
      targetId: 1,
      spawn: { rawKind: 2 },
    }).outcome,
    'invalid-id',
  );

  const staleDeath = modelDeathFeedback({
    opcode: 0x0011,
    payload: deathPayload,
    selfId: 1,
    targetId: 0,
    spawn: { ...deathSpawn, f0: 0x201 },
  });
  assert.equal(staleDeath.outcome, 'processed-already-stale');
  assert.equal(staleDeath.mutationSkipped, true);
  assert.equal(staleDeath.f0After, 0x201);
  const corpseEarly = modelDeathFeedback({
    opcode: 0x005a,
    payload: deathPayload,
    selfId: 99,
    targetId: 0,
    spawn: { ...deathSpawn, value5a8Present: false, f0: 1 },
  });
  assert.equal(corpseEarly.outcome, 'processed-mutation-skipped');
  assert.equal(corpseEarly.statusCleanupCalled, true);
  assert.equal(corpseEarly.mutationSkipReason, 'spawn+0x5a8-zero');
  assert.equal(corpseEarly.f0After, 0x201);
  assert.equal(
    modelDeathFeedback({
      opcode: 0x0011,
      payload: deathPayload,
      selfId: 1,
      targetId: 0,
      spawn: { ...deathSpawn, rawKind: 8, subkind: 0 },
    }).outcome,
    'rejected-kind',
  );
  assert.equal(
    modelDeathFeedback({
      opcode: 0x0011,
      payload: deathPayload,
      selfId: 1,
      targetId: 0,
      spawn: { ...deathSpawn, rawKind: 8, subkind: 12 },
    }).outcome,
    'kill-processed',
  );

  const playerPayload = Buffer.alloc(48);
  playerPayload.writeUInt16LE(0xbeef, 44);
  playerPayload.writeUInt16LE(0xdead, 46);
  const playerResult = modelPlayerKilled({
    payload48: playerPayload,
    selfId: 0x1234,
    hud: { present: true, ecPresent: true },
    group: {
      present: true,
      slots: [
        { plus0: 1, plus10: 1 },
        { plus0: 5, plus10: 1 },
        { plus0: 7, plus10: 1 },
        { plus0: 9, plus10: 1 },
      ],
    },
    conn: { flag44: true },
    connectResult: true,
  });
  assert.equal(playerResult.reconnectToken, 0xbeef);
  assert.equal(playerResult.ignoredPayloadSuffixHex, 'adde');
  assert.deepEqual(playerResult.activeGroupSlotIndices, [0, 1, 2]);
  assert.equal(playerResult.groupPreActions.length, 3);
  assert.equal(playerResult.connectSucceeded, true);
  const playerFailure = modelPlayerKilled({
    payload48: playerPayload,
    hud: { present: false, ecPresent: true },
    group: { present: false },
    conn: { flag44: false },
    connectResult: false,
  });
  assert.equal(playerFailure.deathUiCall, null);
  assert.equal(playerFailure.closeCalled, false);
  assert.equal(playerFailure.connectCalled, true);
  assert.equal(playerFailure.connectSucceeded, false);
  assert.equal(playerFailure.groupReset, false);

  const slots = playbackSlots();
  slots[3] = { plus60: 0x0304, plus64: 0x0506, plus68: 1 };
  const badCastBase = modelBadCast({
    payload: badCastPayload,
    selfId: 1,
    spawn: badCastSpawn,
    message: { mode: 0, localId: 1, partyIds: [] },
    castSlots: slots,
  });
  assert.equal(badCastBase.outcome, 'cleanup-processed');
  assert.equal(badCastBase.errorId, 0x9b);
  assert.equal(badCastBase.cleanup.castSlot.matchedIndex, 3);
  assert.equal(badCastBase.cleanup.spawnField34Cleared, true);
  const badCastCause8 = modelBadCast({
    payload: { ...badCastPayload, spawnId: 1, cause: 8 },
    selfId: 1,
    spawn: badCastSpawn,
    message: { mode: 0, localId: 1, partyIds: [] },
    castSlots: slots,
  });
  assert.equal(badCastCause8.outcome, 'cause8-cleanup-skipped');
  assert.equal(badCastCause8.cleanup.skipped, true);
  assert.equal(badCastCause8.messageAttempt.messageGate.passed, true);
  const badCastStrange = modelBadCast({
    payload: { ...badCastPayload, cause: 0x1a },
    selfId: 1,
    spawn: badCastSpawn,
    castSlots: slots,
  });
  assert.equal(badCastStrange.errorId, null);
  assert.equal(badCastStrange.strangeLog, true);
  assert.equal(badCastStrange.cleanup.skipped, false);

  const thresholdMessage = modelBadCast({
    payload: { ...badCastPayload, cause: 4 },
    selfId: 1,
    spawn: badCastSpawn,
    positions: { player: [0, 0, 0], victim: [2000, 0, 0] },
    message: { mode: 0, localId: 1, partyIds: [] },
  });
  assert.equal(thresholdMessage.messageAttempt, null);
  const nanMessage = modelBadCast({
    payload: { ...badCastPayload, cause: 4 },
    selfId: 1,
    spawn: badCastSpawn,
    positions: { player: [0, 0, 0], victim: [Number.NaN, 0, 0] },
    message: { mode: 0, localId: 1, partyIds: [] },
  });
  assert.equal(nanMessage.messageAttempt.errorId, 0x98);
  assert.equal(nanMessage.messageAttempt.messageGate.passed, true);

  const fallbackSlots = playbackSlots();
  fallbackSlots[7] = { plus60: 0x0304, plus64: 1, plus68: 0x0506 };
  assert.deepEqual(
    matchCastSlot({
      slots: fallbackSlots,
      spellId: 0x0304,
      timeId: 0x0506,
    }),
    {
      matchedIndex: 7,
      mode: 'fallback',
      primaryIndex: -1,
      fallbackIndex: 7,
      clearHelper: '430520',
      clearIndex: 7,
    },
  );

  assert.equal(
    modelMessageGate({
      mode: 3,
      firstId: 0,
      secondId: 1,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }).normalizedMode,
    0,
  );
  assert.equal(
    modelMessageGate({
      mode: 2,
      firstId: 98,
      secondId: 99,
      localId: 1,
      partyIds: [...partyIds, 99],
      errorId: 5,
    }).passed,
    false,
  );
  assert.equal(
    modelMessageGate({
      mode: 4,
      firstId: 10,
      secondId: 20,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }).passed,
    false,
  );
});

test('五文件 exact-set 双写稳定、canonical JSON 与 manifest 自排除', () => {
  assert.equal(
    baselineWritten.status,
    'written-double-write-readback-verified',
  );
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.equal(baselineWritten.exactFileCount, 5);
  assert.deepEqual(
    fs.readdirSync(baselineOutputDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    Object.keys(baselineWritten.filePins).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    directoryHashes(baselineOutputDirectory),
    Object.fromEntries(
      Object.entries(baselineWritten.filePins).map(([name, pin]) => [
        name,
        pin.sha256,
      ]),
    ),
  );

  const parsed = {};
  for (const name of ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
    const text = buffer.toString('utf8');
    assert.equal(text.includes('\r'), false);
    assert.equal(text.endsWith('\n'), true);
    parsed[name] = JSON.parse(text);
    assert.equal(stableJson(parsed[name]), text);
    const pin = baselineWritten.filePins[name];
    assert.equal(pin.bytes, buffer.length);
    assert.equal(pin.sha256, sha256(buffer));
  }

  const manifest = parsed['manifest.json'];
  assert.equal(manifest.schema, 'gayax-e151-client-combat-feedback-manifest-v1');
  assert.equal(manifest.workItem, WORK_ITEM);
  assert.equal(manifest.issue, ISSUE);
  assert.equal(manifest.round, ROUND_INDEX);
  assert.equal(manifest.date, ROUND_DATE);
  assert.equal(manifest.generatedAt, FIXED_TIMESTAMP);
  assert.equal(manifest.status, 'B-partial');
  assert.equal(manifest.staticOnly, true);
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(Object.hasOwn(manifest, 'manifestSha256'), false);
  assert.equal(Object.hasOwn(manifest, 'selfSha256'), false);
  assert.equal(Object.hasOwn(manifest, 'manifestHash'), false);
  assert.deepEqual(manifest.expectedFiles, ARTIFACT_NAMES);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.deepEqual(manifest.evidenceSummary, {
    anchors: 89,
    assertionsFailed: 0,
    assertionsPassed: 318,
    assertionsTotal: 318,
    directCalls: 55,
    dispatchMappings: 8,
    frameClasses: 8,
    indirectCalls: 17,
    modelAssertions: 43,
    residualsOpen: 10,
    residualsTotal: 10,
    spans: 60,
    staticAssertions: 275,
    tables: 7,
    uniqueAssertionIds: 318,
    wireFixtures: 9,
  });
  assert.equal(manifest.inputs.count, 20);
  assert.deepEqual(manifest.deliverables, {
    report: { logicalPath: REPORT_RELATIVE, outputSetMember: false },
    script: { logicalPath: SCRIPT_RELATIVE, outputSetMember: false },
    test: { logicalPath: TEST_RELATIVE, outputSetMember: false },
  });
  assert.deepEqual(manifest.readbackContract.exactSet, ARTIFACT_NAMES);
  assert.equal(manifest.readbackContract.manifestIncludesSelfHash, false);
  assert.equal(manifest.readbackContract.sameRunDoubleWrite, true);
  assert.equal(manifest.readbackContract.readbackPasses, 2);
  assert.deepEqual(manifest.readonlyBoundary, READONLY_BOUNDARY);

  const scriptBuffer = fs.readFileSync(scriptPath);
  assert.deepEqual(manifest.script, {
    path: SCRIPT_RELATIVE,
    bytes: scriptBuffer.length,
    lines: scriptBuffer.toString('utf8').split('\n').length - 1,
    sha256: sha256(scriptBuffer),
  });
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const output = manifest.outputs[name];
    assert.equal(output.path, `${OUTPUT_DIRECTORY_RELATIVE}/${name}`);
    assert.equal(output.bytes, baselineWritten.filePins[name].bytes);
    assert.equal(output.lines, baselineWritten.filePins[name].lines);
    assert.equal(output.sha256, baselineWritten.filePins[name].sha256);
  }
  const manifestHash = sha256(
    Buffer.from(stableJson(manifest), 'utf8'),
  );
  for (const name of CONTENT_ARTIFACT_NAMES) {
    assert.equal(
      fs.readFileSync(path.join(baselineOutputDirectory, name), 'utf8')
        .includes(manifestHash),
      false,
    );
  }

  assert.equal(parsed['schema.json'].inventoryContract.frozenInputs, 20);
  assert.equal(parsed['schema.json'].assertionContract.expectedTotalAssertions, 318);
  assert.equal(parsed['contract.json'].findings.length, 12);
  assert.equal(parsed['contract.json'].corrections.length, 16);
  assert.equal(parsed['contract.json'].frozenInputs.length, 20);
  assert.equal(parsed['evidence.json'].dependencies.length, 20);
  assert.equal(parsed['evidence.json'].binaryEvidence.spans.length, 60);
  assert.equal(parsed['evidence.json'].verification.assertions.length, 318);
  assert.deepEqual(parsed['residuals.json'].openIds, RESIDUALS.map((entry) => entry.id));
  assert.equal(parsed['residuals.json'].allOpen, true);
  assert.equal(parsed['residuals.json'].counts.total, 10);
  assert.equal(parsed['residuals.json'].counts.open, 10);
  assert.equal(parsed['residuals.json'].counts.closed, 0);

  const verified = verifyCombatFeedbackOutputArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
  assert.equal(verified.mode, 'verify');
  assert.equal(verified.status, 'verified');
  assert.equal(verified.exactFileCount, 5);
  assert.equal(verified.verification.assertions, 318);
  assert.equal(verified.verification.failedAssertions, 0);
  assert.deepEqual(
    directoryHashes(baselineOutputDirectory),
    Object.fromEntries(
      Object.entries(baselineWritten.filePins).map(([name, pin]) => [
        name,
        pin.sha256,
      ]),
    ),
  );
});

test('输出目录门禁拒绝缺失、额外、目录、根/叶 junction、文件根与篡改', () => {
  const missingDirectory = path.join(temporaryRoot, 'does-not-exist');
  assert.throws(
    () => verifyCombatFeedbackOutputArtifacts({
      outputDirectory: missingDirectory,
    }),
    /output directory is missing/u,
  );

  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'x');
  assert.throws(
    () => verifyCombatFeedbackOutputArtifacts({ outputDirectory: fileRoot }),
    /output path is not a directory/u,
  );

  const missing = path.join(temporaryRoot, 'output-missing');
  copyDirectory(baselineOutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'schema.json'));
  assert.throws(
    () => verifyCombatFeedbackOutputArtifacts({ outputDirectory: missing }),
    /missing output entries: schema\.json/u,
  );

  const extra = path.join(temporaryRoot, 'output-extra');
  copyDirectory(baselineOutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyCombatFeedbackOutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'output-directory-entry');
  copyDirectory(baselineOutputDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'residuals.json'));
  fs.mkdirSync(path.join(directoryEntry, 'residuals.json'));
  assert.throws(
    () => verifyCombatFeedbackOutputArtifacts({ outputDirectory: directoryEntry }),
    /non-regular output entries: residuals\.json/u,
  );

  const linkedRoot = path.join(temporaryRoot, 'output-linked-root');
  createDirectoryLink(baselineOutputDirectory, linkedRoot);
  try {
    assert.throws(
      () => verifyCombatFeedbackOutputArtifacts({ outputDirectory: linkedRoot }),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }

  const linkedLeaf = path.join(temporaryRoot, 'output-linked-leaf');
  copyDirectory(baselineOutputDirectory, linkedLeaf);
  const leafPath = path.join(linkedLeaf, 'contract.json');
  fs.unlinkSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'output-leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    assert.throws(
      () => verifyCombatFeedbackOutputArtifacts({ outputDirectory: linkedLeaf }),
      /non-regular output entries: contract\.json/u,
    );
  } finally {
    removeLink(leafPath);
  }

  const tamperedContent = path.join(temporaryRoot, 'output-tampered-content');
  copyDirectory(baselineOutputDirectory, tamperedContent);
  fs.appendFileSync(path.join(tamperedContent, 'contract.json'), '\n');
  assert.throws(
    () => verifyCombatFeedbackOutputArtifacts({ outputDirectory: tamperedContent }),
    /contract\.json byte mismatch/u,
  );

  const tamperedManifest = path.join(temporaryRoot, 'output-tampered-manifest');
  copyDirectory(baselineOutputDirectory, tamperedManifest);
  fs.appendFileSync(path.join(tamperedManifest, 'manifest.json'), '\n');
  assert.throws(
    () => verifyCombatFeedbackOutputArtifacts({ outputDirectory: tamperedManifest }),
    /manifest\.json byte mismatch/u,
  );

  const writeExtra = path.join(temporaryRoot, 'output-write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'extra.txt'), 'x');
  assert.throws(
    () => writeCombatFeedbackArtifacts({ outputDirectory: writeExtra }),
    /unexpected output entries: extra\.txt/u,
  );
  assert.deepEqual(fs.readdirSync(writeExtra), ['extra.txt']);
});

test('无参/--verify 读取 exact output 且不改写任何输入或输出', async () => {
  const beforeInputs = inputHashes();
  const beforeOutputs = directoryHashes(baselineOutputDirectory);
  const defaultStdout = [];
  const defaultStderr = [];
  const defaultResult = await runCli([], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => defaultStdout.push(value),
    stderr: (value) => defaultStderr.push(value),
  });
  assert.equal(defaultResult.mode, 'verify');
  assert.equal(defaultResult.exitCode, 0);
  assert.equal(defaultResult.noArg, true);
  assert.equal(defaultResult.status, 'verified');
  assert.equal(defaultResult.exactFileCount, 5);
  assert.equal(defaultResult.verification.assertions, 318);
  assert.equal(defaultResult.verification.staticAssertions, 275);
  assert.equal(defaultResult.verification.modelAssertions, 43);
  assert.equal(defaultResult.verification.failedAssertions, 0);
  assert.deepEqual(defaultStderr, []);
  assert.equal(JSON.parse(defaultStdout.join('')).noArg, true);

  const verifyStdout = [];
  const verifyStderr = [];
  const verifyResult = await runCli(['--verify'], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => verifyStdout.push(value),
    stderr: (value) => verifyStderr.push(value),
  });
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.noArg, false);
  assert.equal(verifyResult.status, 'verified');
  assert.deepEqual(verifyStderr, []);
  assert.equal(JSON.parse(verifyStdout.join('')).noArg, false);

  assert.deepEqual(inputHashes(), beforeInputs);
  assert.deepEqual(directoryHashes(baselineOutputDirectory), beforeOutputs);
  assert.equal(READONLY_BOUNDARY.staticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  for (const key of [
    'liveCapture',
    'networkAccess',
    'sshAccess',
    'dbAccess',
    'vmOrGuiInvocation',
    'serviceStartStop',
    'injectionOrCapture',
    'originalCodeExecution',
    'productCodeModified',
    'sharedRoutesModified',
    'sharedScorecardModified',
    'originalAssetsModified',
    'gitMutated',
    'githubMutated',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }
  assert.equal(READONLY_BOUNDARY.syntheticModelExecution, true);
});

test('CLI 参数拒绝、帮助无输入加载、错误通道与 direct-execution guard', async () => {
  assert.deepEqual(parseCliArgs([]), {
    mode: 'verify',
    noArg: true,
    verify: true,
    write: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--verify']), {
    mode: 'verify',
    noArg: false,
    verify: true,
    write: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--write']), {
    mode: 'write',
    noArg: false,
    verify: false,
    write: true,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--help']), {
    mode: 'help',
    noArg: false,
    verify: false,
    write: false,
    help: true,
  });
  assert.throws(() => parseCliArgs('--verify'), /argv must be an array/u);
  assert.throws(
    () => parseCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--write']),
    /--verify cannot be combined with --write/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--verify']),
    /--help cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--verify']),
    /duplicate argument: --verify/u,
  );

  const helpOutput = [];
  const helpErrors = [];
  const absentDirectory = path.join(temporaryRoot, 'help-must-not-touch');
  const help = await runCli(['--help'], {
    outputDirectory: absentDirectory,
    stdout: (value) => helpOutput.push(value),
    stderr: (value) => helpErrors.push(value),
  });
  assert.equal(help.mode, 'help');
  assert.equal(help.exitCode, 0);
  assert.deepEqual(helpErrors, []);
  assert.match(helpOutput.join(''), /--verify/u);
  assert.match(helpOutput.join(''), /--write/u);
  assert.match(helpOutput.join(''), /No arguments/u);
  assert.equal(fs.existsSync(absentDirectory), false);

  const errorStdout = [];
  const errorStderr = [];
  const badArgs = await runCli(['--write', '--verify'], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => errorStdout.push(value),
    stderr: (value) => errorStderr.push(value),
  });
  assert.equal(badArgs.mode, 'error');
  assert.equal(badArgs.exitCode, 1);
  assert.deepEqual(errorStdout, []);
  assert.deepEqual(errorStderr, ['--verify cannot be combined with --write\n']);

  const missingOutput = await runCli(['--verify'], {
    outputDirectory: absentDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(missingOutput.mode, 'error');
  assert.equal(missingOutput.exitCode, 1);
  assert.match(missingOutput.error, /output directory is missing/u);

  const cliWriteDirectory = path.join(temporaryRoot, 'cli-write');
  const cliWriteStdout = [];
  const cliWriteStderr = [];
  const cliWrite = await runCli(['--write'], {
    outputDirectory: cliWriteDirectory,
    stdout: (value) => cliWriteStdout.push(value),
    stderr: (value) => cliWriteStderr.push(value),
  });
  assert.equal(cliWrite.mode, 'write');
  assert.equal(cliWrite.exitCode, 0);
  assert.equal(cliWrite.noArg, false);
  assert.equal(cliWrite.status, 'written-double-write-readback-verified');
  assert.equal(cliWrite.doubleWriteStable, true);
  assert.equal(cliWrite.readbackPasses, 2);
  assert.equal(cliWrite.exactFileCount, 5);
  assert.deepEqual(cliWriteStderr, []);
  assert.equal(JSON.parse(cliWriteStdout.join('')).mode, 'write');
  assert.deepEqual(
    fs.readdirSync(cliWriteDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );

  const directHelp = spawnSync(process.execPath, [scriptPath, '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directHelp.status, 0);
  assert.equal(directHelp.stderr, '');
  assert.match(directHelp.stdout, /Usage: node/u);

  const directError = spawnSync(process.execPath, [scriptPath, '--unknown'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directError.status, 1);
  assert.equal(directError.stdout, '');
  assert.match(directError.stderr, /unknown or positional argument/u);
});

test('静态只读实现边界：仅 Node builtins、无动态加载、唯一写入点与测试基线', () => {
  const scriptText = fs.readFileSync(scriptPath, 'utf8');
  const imports = [...scriptText.matchAll(/^import\s.+?\sfrom\s+['"]([^'"]+)['"];?/gmu)]
    .map((match) => match[1]);
  assert.deepEqual(imports.sort(), [
    'node:crypto',
    'node:fs',
    'node:path',
    'node:url',
    'node:util',
  ]);
  assert.doesNotMatch(scriptText, /import\s*\(/u);
  assert.doesNotMatch(scriptText, /createRequire\s*\(/u);
  assert.doesNotMatch(scriptText, /\bfetch\s*\(/u);
  assert.doesNotMatch(
    scriptText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
  assert.equal((scriptText.match(/fs\.writeFileSync/gu) ?? []).length, 1);
  assert.equal((scriptText.match(/fs\.mkdirSync/gu) ?? []).length, 1);
  assert.doesNotMatch(scriptText, /fs\.(?:rmSync|unlinkSync|renameSync|copyFileSync)/u);
  assert.match(scriptText, /function isDirectExecution\(\)/u);
  assert.match(scriptText, /realpathSync\.native\(scriptPath\)/u);

  const testText = fs.readFileSync(testPath, 'utf8');
  assert.doesNotMatch(
    testText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );

  const recorder = createRecorder();
  const staticEvidence = verifyClientStaticEvidence(recorder);
  const staticSummary = recorder.summary();
  assert.equal(staticSummary.total, 275);
  assert.equal(staticSummary.passed, 275);
  assert.equal(staticSummary.failed, 0);
  assert.equal(staticEvidence.frozenSummaries.e150Report.declares87, true);
  const modelEvidence = verifyCombatFeedbackModels(recorder);
  const totalSummary = recorder.summary();
  assert.equal(totalSummary.total, 318);
  assert.equal(totalSummary.passed, 318);
  assert.equal(totalSummary.failed, 0);
  assert.equal(totalSummary.uniqueIds, 318);
  assert.equal(modelEvidence.packetFixtureCount, 8);
});
