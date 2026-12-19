import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  BYTE_ANCHORS,
  CONSTANT_SPECS,
  CONTENT_ARTIFACT_NAMES,
  CORRECTIONS,
  DIRECT_CALL_EDGES,
  DISPATCH_SPECS,
  FIXED_TIMESTAMP,
  FUNCTION_SPECS,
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
  basedummyChaseHealAllowed,
  basedummyFleeHealAllowed,
  casterCastingChance,
  countLines,
  dispatchMobPattern,
  doEventHelpHealAllowed,
  doEventHelpHealStartSlot,
  findHealSlot,
  fleePointSpeed,
  hpPercent,
  interruptRollSuccess,
  meleeCastingChance,
  modelDoEventHelp,
  modelFindMaxHateTarget,
  modelFleeEnemyPathAdvance,
  modelFleeGoalPatrolBranch,
  modelIsHpWimpy,
  modelSelectBattleTarget,
  parseCliArgs,
  parseElf32,
  performChaseAllowed,
  performFleeOuterAllowed,
  performFleeTemplateAllowed,
  planLinkMobHelp,
  planShoutHelp,
  resolveInterruptSlots,
  rotateAttackMagicSlots,
  routeRequestAction,
  runCli,
  runMobAiStateMachineModels,
  scanEscapeSlots,
  sha256,
  stableJson,
  templarChaseHealStartSlot,
  templarFleeHealAllowed,
  verifyMobAiStateMachineEvidence,
  verifyMobAiStateMachineOutputArtifacts,
  wimpyThreshold,
  writeMobAiStateMachineArtifacts,
  assertAllAssertionsPassed,
} from '../scripts/verify-e154-mob-ai-state-machine.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e154-mob-ai-state-machine.mjs',
);
const testPath = path.join(
  webRoot,
  'test',
  'e154-mob-ai-state-machine.test.js',
);

const expectedAreaCounts = Object.freeze({
  dependency: 15,
  'elf.anchor': 38,
  'elf.call': 144,
  'elf.constant': 18,
  'elf.dispatch': 36,
  'elf.header': 5,
  'elf.program-header': 2,
  'elf.section': 7,
  'elf.span': 62,
  'frozen.summary': 4,
  'model.chase': 3,
  'model.dispatch': 3,
  'model.eventHelp': 5,
  'model.flee': 4,
  'model.fleeMovement': 3,
  'model.hate': 4,
  'model.heal': 7,
  'model.linkmob': 3,
  'model.probability': 11,
  'model.shout': 1,
  'model.slots': 6,
  'model.wimpy': 8,
});

const baseSlots = () => Array.from({ length: 16 }, (_, index) => `s${index}`);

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
      sha256(fs.readFileSync(
        spec.absolutePath
          ?? path.join(repoRoot, ...spec.logicalPath.split('/')),
      )),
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

let temporaryRoot;
let baselineOutputDirectory;
let baselineWritten;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e154-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineWritten = writeMobAiStateMachineArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E154 固定身份、14 输入与 331+58=389 断言 census', () => {
  assert.equal(WORK_ITEM, 'E154');
  assert.equal(ISSUE, 131);
  assert.equal(ROUND_INDEX, 127);
  assert.equal(ROUND_DATE, '2026-12-19');
  assert.equal(FIXED_TIMESTAMP, '2026-12-19T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e154-mob-ai-state-machine',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e154-mob-ai-state-machine.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e154-mob-ai-state-machine.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-127-RR-11-E154-怪物索敌仇恨LinkMob逃跑与施法模式状态机残余静态闭环.md',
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
  assert.equal(INPUT_SPECS.length, 14);
  assert.deepEqual(INPUT_SPECS.map((spec) => spec.id), [
    'zoned',
    'e104_script',
    'e104_evidence',
    'e104_report',
    'e125_script',
    'e125_evidence',
    'e125_report',
    'e128_script',
    'e128_evidence',
    'e128_report',
    'e151_script',
    'e151_evidence',
    'e151_report',
    'e39_report',
  ]);
  assert.equal(INPUT_SPECS[0].logicalPath, 'server/home/game/newworld/zoned/zoned');
  assert.equal(INPUT_SPECS[0].bytes, 3_380_823);
  assert.equal(INPUT_SPECS[0].lines, 10_243);
  assert.equal(
    INPUT_SPECS[0].sha256,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  );
  assert.equal(
    INPUT_SPECS[13].logicalPath,
    'Gayax逆向知识库/06-分析轮次/2026-12-16-13-E39精确MobAI兼容接入.md',
  );
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.id)).size, 14);
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size, 14);

  const evidence = verifyMobAiStateMachineEvidence();
  assert.equal(evidence.status, 'static-and-model-verified');
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.verification.staticAssertions, 331);
  assert.equal(evidence.verification.modelAssertions, 58);
  assert.equal(evidence.verification.assertionsCount, 389);
  assert.equal(evidence.verification.passedAssertions, 389);
  assert.equal(evidence.verification.failedAssertions, 0);
  assert.equal(evidence.verification.uniqueAssertionIds, 389);
  assert.deepEqual(evidence.verification.failedAssertionIds, []);
  assert.deepEqual(evidence.verification.areas, expectedAreaCounts);
  assert.equal(evidence.verification.assertions.length, 389);
  assert.equal(
    new Set(evidence.verification.assertions.map((entry) => entry.id)).size,
    389,
  );
  assert.ok(evidence.verification.assertions.every((entry) => entry.pass === true));
  assert.doesNotThrow(() => assertAllAssertionsPassed(evidence.verification.assertions));
  assert.throws(() => assertAllAssertionsPassed(null), /assertions必须是数组/u);
  assert.throws(
    () => assertAllAssertionsPassed([{ id: 'failed.sample', pass: false }]),
    /assertion gate failed: failed\.sample/u,
  );

  assert.deepEqual(FUNCTION_SPECS.map((entry) => entry.name).slice(0, 5), [
    'heartbeat',
    'perform_violence',
    'perform_cast',
    'battle_body',
    'update_spawn_position_chase',
  ]);
  assert.equal(FUNCTION_SPECS.length, 61);
  assert.equal(CONSTANT_SPECS.length, 18);
  assert.equal(BYTE_ANCHORS.length, 37);
  assert.equal(DIRECT_CALL_EDGES.length, 142);
  assert.equal(DISPATCH_SPECS.length, 2);
  assert.equal(RESIDUALS.length, 10);
  assert.equal(CORRECTIONS.length, 14);
  assert.ok(RESIDUALS.every((entry) => entry.status === 'open'));

  assert.equal(evidence.frozenSummaries.e104.total, 1015);
  assert.equal(evidence.frozenSummaries.e104.passed, 1015);
  assert.equal(evidence.frozenSummaries.e104.failed, 0);
  assert.equal(evidence.frozenSummaries.e125.assertionCount, 183);
  assert.equal(evidence.frozenSummaries.e125.passedAssertions, 183);
  assert.equal(evidence.frozenSummaries.e128.assertionCount, 275);
  assert.equal(evidence.frozenSummaries.e128.passedAssertions, 275);
  assert.equal(evidence.frozenSummaries.e151.assertionsCount, 318);
  assert.equal(evidence.frozenSummaries.e151.passedAssertions, 318);

  const elf = evidence.staticEvidence.elf;
  assert.equal(elf.header.type, 2);
  assert.equal(elf.header.machine, 3);
  assert.equal(elf.header.entry, 0x0804a250);
  assert.equal(elf.header.programHeaderCount, 6);
  assert.equal(elf.header.sectionHeaderCount, 29);
  assert.equal(elf.functionSymbolCount, 2_982);
  assert.equal(elf.allSymbolCount, 3_862);
  assert.equal(evidence.staticEvidence.spans.length, 61);
  assert.equal(evidence.staticEvidence.constants.length, 18);
  assert.equal(evidence.staticEvidence.anchors.length, 37);
  assert.equal(evidence.staticEvidence.calls.length, 142);
  assert.equal(evidence.staticEvidence.dispatch.chase.rows.length, 18);
  assert.equal(evidence.staticEvidence.dispatch.flee.rows.length, 18);
  assert.ok(evidence.staticEvidence.spans.every((entry) => entry.matched));
  assert.ok(evidence.staticEvidence.constants.every((entry) => entry.matched));
  assert.ok(evidence.staticEvidence.anchors.every((entry) => entry.matched));
  assert.ok(evidence.staticEvidence.calls.every((entry) => entry.matched));
  assert.ok(
    evidence.staticEvidence.dispatch.chase.rows
      .concat(evidence.staticEvidence.dispatch.flee.rows)
      .every((entry) => entry.matched),
  );

  assert.throws(() => parseElf32('not-a-buffer'), /ELF buffer too small/u);
  assert.throws(() => parseElf32(Buffer.alloc(52)), /ELF magic mismatch/u);
  assert.equal(countLines(Buffer.from('')), 0);
  assert.equal(countLines(Buffer.from('a\nb\n')), 2);
  assert.equal(countLines(Buffer.from('a\nb')), 2);
});

test('wimpy、双层门、概率与槽位边界遵循静态证据', () => {
  assert.equal(hpPercent(1, 3), 33);
  assert.equal(hpPercent(2, 3), 66);
  assert.equal(hpPercent(299, 1000), 29);
  assert.throws(() => hpPercent(1, 0), /maxHp 必须大于 0/u);
  assert.equal(wimpyThreshold(33, 100), 33);
  assert.equal(wimpyThreshold(50, 100), 50);
  assert.equal(wimpyThreshold(33.3, 100), 33);

  const nullTarget = modelIsHpWimpy({
    type: 4,
    target: null,
    selfHp: 1,
    targetHp: 100,
    pureVitHp: 100,
    rate: 100,
    stateFlags: 1,
  });
  assert.equal(nullTarget.applicable, true);
  assert.equal(nullTarget.stateFlags, 1);
  assert.equal(nullTarget.changed, false);
  assert.equal(nullTarget.pathClean, false);
  const weakEnemy = modelIsHpWimpy({
    type: 0x18,
    target: { id: 9 },
    selfHp: 40,
    targetHp: 39,
    pureVitHp: 100,
    rate: 50,
    stateFlags: 1,
    spawn170Flags: 0x10,
  });
  assert.equal(weakEnemy.stateFlags, 0);
  assert.equal(weakEnemy.changed, true);
  assert.equal(weakEnemy.pathClean, true);
  const noPathClean = modelIsHpWimpy({
    type: 4,
    target: { id: 9 },
    selfHp: 40,
    targetHp: 40,
    pureVitHp: 100,
    rate: 50,
    stateFlags: 0,
    spawn170Flags: 0,
  });
  assert.equal(noPathClean.stateFlags, 1);
  assert.equal(noPathClean.pathClean, false);
  assert.equal(modelIsHpWimpy({
    type: 4,
    target: { id: 9 },
    selfHp: 1,
    targetHp: 100,
    pureVitHp: 100,
    rate: 100,
    spawnNull: true,
  }).applicable, false);

  assert.equal(performFleeOuterAllowed({
    type: 4,
    b54: 2,
    spawn170: 0x10,
    stateFlags: 2,
  }).allowed, true);
  assert.equal(performFleeTemplateAllowed({
    type: 4,
    stateFlags: 2,
  }).allowed, false);
  assert.equal(performFleeOuterAllowed({
    type: 4,
    b54: 2,
    spawn170: 0x10,
    stateFlags: 0,
  }).allowed, false);
  assert.equal(performFleeTemplateAllowed({
    type: 4,
    stateFlags: 0,
  }).allowed, true);
  assert.equal(performFleeOuterAllowed({
    type: 2,
    b54: 2,
    spawn170: 0x10,
    stateFlags: 1,
  }).allowed, true);
  assert.equal(performFleeTemplateAllowed({
    type: 2,
    stateFlags: 1,
  }).allowed, false);
  assert.equal(performFleeOuterAllowed({
    type: 4,
    b54: 2,
    spawn170: 0x210,
    stateFlags: 1,
  }).allowed, false);
  assert.equal(performChaseAllowed({
    spawnType: 4,
    b54: 2,
    spawn170: 0x10,
    stateFlags: 0,
    target: { type: 2, spawn170: 0 },
  }).allowed, true);
  assert.equal(performChaseAllowed({
    spawnType: 4,
    b54: 2,
    spawn170: 0x10,
    stateFlags: 2,
    target: { type: 2, spawn170: 0 },
  }).allowed, false);
  assert.equal(performChaseAllowed({
    spawnType: 4,
    b54: 2,
    spawn170: 0x10,
    stateFlags: 0,
    casting: true,
    target: { type: 2, spawn170: 0 },
  }).allowed, false);

  assert.deepEqual(meleeCastingChance({
    distance: 10,
    attackable: 5,
  }), { threshold: 0, draws: 0, triggered: false, roll: null });
  assert.deepEqual(meleeCastingChance({
    distance: 5,
    attackable: 5,
    roll: 50,
  }), { threshold: 50, draws: 1, triggered: false, roll: 50 });
  assert.equal(meleeCastingChance({
    distance: 5,
    attackable: 5,
    roll: 49,
  }).triggered, true);
  assert.throws(
    () => meleeCastingChance({ distance: 5, attackable: 5, roll: 0 }),
    /roll 必须在 1\.\.100/u,
  );

  assert.equal(casterCastingChance({
    met: 0,
    rawChase: 0,
    b50: 1,
    distance: 1,
    attackable: 10,
  }).earlyReturn, 'zero-rawChase');
  assert.throws(
    () => casterCastingChance({
      met: 0,
      rawChase: -1,
      b50: 1,
      distance: 1,
      attackable: 10,
    }),
    /rawChase必须非负/u,
  );
  const autoSuccess = casterCastingChance({
    met: 0,
    rawChase: 1,
    b50: 0,
    distance: 10,
    attackable: 10,
  });
  assert.equal(autoSuccess.autoSuccess, true);
  assert.equal(autoSuccess.draws, 0);
  assert.equal(autoSuccess.desired, 108);
  assert.equal(casterCastingChance({
    met: 0,
    rawChase: 1,
    b50: 1,
    distance: 100,
    attackable: 10,
    roll: 49,
  }).threshold, 50);
  assert.equal(casterCastingChance({
    met: 0,
    rawChase: 1,
    b50: 1,
    distance: 100,
    attackable: 10,
    roll: 50,
  }).triggered, false);
  assert.equal(casterCastingChance({
    met: 0,
    rawChase: 1,
    b50: 1,
    distance: 90,
    attackable: 20,
    roll: 9,
  }).threshold, 10);
  assert.equal(casterCastingChance({
    met: 0,
    rawChase: 1,
    b50: 1,
    distance: 5,
    attackable: 10,
    roll: 5,
  }).threshold, 6);
  assert.equal(casterCastingChance({
    met: 0,
    rawChase: 1,
    b50: 1,
    distance: 100,
    attackable: 10,
    roll: 49,
  }).draws, 1);
  assert.throws(
    () => casterCastingChance({
      met: 0,
      rawChase: 1,
      b50: 1,
      distance: 100,
      attackable: 10,
      roll: 101,
    }),
    /roll 必须在 1\.\.100/u,
  );

  assert.deepEqual(interruptRollSuccess({ met: 0, roll: 0 }), {
    draws: 1,
    success: true,
    roll: 0,
    met: 0,
  });
  assert.equal(interruptRollSuccess({ met: 100, roll: 100 }).success, true);
  assert.equal(interruptRollSuccess({ met: 100, roll: 101 }).success, false);
  assert.throws(
    () => interruptRollSuccess({ met: 1, roll: 256 }),
    /roll 必须在 0\.\.255/u,
  );

  const rotated = rotateAttackMagicSlots({ slots: baseSlots(), startSlot: 6 });
  assert.equal(rotated.movedFrom, 6);
  assert.equal(rotated.movedTo, 11);
  assert.equal(rotated.changed, true);
  assert.equal(rotated.slots[6], 's7');
  assert.equal(rotated.slots[11], 's6');
  const unchanged = rotateAttackMagicSlots({ slots: baseSlots(), startSlot: 11 });
  assert.equal(unchanged.changed, false);
  assert.deepEqual(unchanged.slots, baseSlots());
  assert.throws(
    () => rotateAttackMagicSlots({ slots: baseSlots(), startSlot: 5 }),
    /startSlot 必须在 6\.\.11/u,
  );
  assert.throws(
    () => rotateAttackMagicSlots({ slots: [], startSlot: 6 }),
    /slots 必须包含 16 个槽位/u,
  );

  const interruptFirst = resolveInterruptSlots({
    slots: baseSlots(),
    shouldCast: (slot) => slot === 's14' || slot === 's15',
  });
  assert.equal(interruptFirst.selectedSlot, 14);
  assert.equal(interruptFirst.swapped, true);
  assert.equal(interruptFirst.slots[14], 's15');
  assert.equal(interruptFirst.slots[15], 's14');
  const interruptSecond = resolveInterruptSlots({
    slots: baseSlots(),
    shouldCast: (slot) => slot === 's15',
  });
  assert.equal(interruptSecond.selectedSlot, 15);
  assert.equal(interruptSecond.swapped, false);
  assert.deepEqual(interruptSecond.slots, baseSlots());
  assert.throws(
    () => resolveInterruptSlots({ slots: baseSlots(), shouldCast: null }),
    /shouldCast必须是函数/u,
  );

  assert.equal(findHealSlot({
    slots: baseSlots(),
    startSlot: 0,
    shouldCast: (slot) => slot === 's1',
  }).selectedSlot, 1);
  assert.equal(findHealSlot({
    slots: baseSlots(),
    startSlot: 1,
    shouldCast: (slot) => slot === 's0',
  }).selectedSlot, null);
  assert.throws(
    () => findHealSlot({ slots: baseSlots(), startSlot: 2, shouldCast: () => true }),
    /startSlot 必须在 0\.\.1/u,
  );
  assert.equal(scanEscapeSlots({
    slots: baseSlots(),
    shouldCast: (slot) => slot === 's12' || slot === 's13',
  }).selectedSlot, 12);
  assert.equal(scanEscapeSlots({
    slots: baseSlots(),
    shouldCast: (slot) => slot === 's13',
  }).selectedSlot, 13);

  assert.deepEqual(
    [25, 26, 29, 30, 55, 56, 59, 60].map(doEventHelpHealAllowed),
    [false, true, true, false, false, true, true, false],
  );
  assert.equal(doEventHelpHealStartSlot(5), 1);
  assert.equal(doEventHelpHealStartSlot(4), 0);
  assert.deepEqual(
    [20, 21, 29, 30, 50, 51, 59, 60].map(templarChaseHealStartSlot),
    [null, 0, 0, null, null, 1, 1, null],
  );
  assert.deepEqual([10, 11, 19, 20].map(templarFleeHealAllowed), [false, true, true, false]);
  assert.deepEqual([20, 21, 29, 30].map(basedummyChaseHealAllowed), [false, true, true, false]);
  assert.deepEqual([10, 11, 19, 20].map(basedummyFleeHealAllowed), [false, true, true, false]);
  assert.throws(() => doEventHelpHealAllowed(101), /hpPercent 必须在 0\.\.100/u);
});

test('LinkMob、普通求援、事件治疗、仇恨与逃跑移动模型覆盖反例', () => {
  const linkMob = planLinkMobHelp({
    sourceId: 10,
    attackerId: 90,
    groupIndex: 1,
    groupCount: 2,
    slots: [
      { id: 0, present: true },
      { id: 10, present: true },
      { id: 11, present: true, spawn170: 0, participateResult: true, offset6: 1 },
      { id: 12, present: true, spawn170: 0x10, participateResult: true, offset6: 1 },
      { id: 13, present: true, spawn170: 0, participateResult: false, offset6: 1 },
      { id: 14, present: false },
      { id: 90, present: true },
      { id: 15, present: true, spawn170: 0, participateResult: true, offset6: 0 },
      { id: 16, present: true },
      { id: 17, present: true },
    ],
  });
  assert.equal(linkMob.groupIndex, 1);
  assert.equal(linkMob.slotLimit, 8);
  assert.equal(linkMob.overflowCount, 2);
  assert.equal(linkMob.eligibleCount, 4);
  assert.deepEqual(linkMob.actions.map((entry) => entry.action), [
    'skip-zero',
    'skip-self',
    'record-hate-and-participate',
    'record-hate-only',
    'record-hate-and-participate',
    'skip-missing',
    'skip-attacker',
    'record-hate-and-participate',
  ]);
  assert.equal(linkMob.actions[3].targetChange, false);
  assert.equal(linkMob.actions[3].c14Written, null);
  assert.equal(linkMob.actions[4].participateSucceeded, false);
  assert.equal(linkMob.actions[4].c14Written, null);
  assert.equal(linkMob.actions[7].c14Written, 1);
  assert.equal(linkMob.actions[7].professionalCalled, false);
  assert.throws(
    () => planLinkMobHelp({ sourceId: 1, attackerId: 2, groupIndex: 1, groupCount: 1 }),
    /groupIndex 必须在 0\.\.groupCount-1/u,
  );
  assert.throws(
    () => planLinkMobHelp({ sourceId: 1, attackerId: 2, slots: [42] }),
    /slots\[0\]必须是对象/u,
  );

  const source = { id: 10, type: 4, spawn170: 0 };
  const target = { id: 90, type: 2, spawn170: 0 };
  assert.deepEqual(planShoutHelp({ source, target, helpRange: 0 }), {
    events: [],
    scanned: 0,
  });
  assert.equal(planShoutHelp({
    source,
    target,
    helpRange: 100,
    candidates: [
      { id: 11, type: 4, spawn170: 0, friendly: true, distance: 100.99 },
      { id: 12, type: 4, spawn170: 0, friendly: true, distance: 101 },
    ],
  }).events.map((entry) => entry.helperId).join(','), '11');
  assert.equal(planShoutHelp({
    source,
    target,
    helpRange: 100,
    candidates: [
      { id: 11, type: 4, spawn170: 0x200, friendly: true, distance: 1 },
      { id: 12, type: 2, spawn170: 0, friendly: true, distance: 1 },
      { id: 13, type: 4, spawn170: 0, friendly: false, distance: 1 },
      { id: 14, type: 4, spawn170: 0, friendly: true, distance: 1, makeEventCreated: false },
    ],
  }).events.length, 0);
  const cappedCandidates = Array.from(
    { length: 151 },
    (_, index) => index === 150
      ? { id: 99, type: 4, spawn170: 0, friendly: true, distance: 1 }
      : { id: 10, type: 4, spawn170: 0, friendly: true, distance: 1 },
  );
  const capped = planShoutHelp({ source, target, helpRange: 100, candidates: cappedCandidates });
  assert.equal(capped.scanned, 150);
  assert.equal(capped.events.length, 0);
  assert.throws(
    () => planShoutHelp({
      source,
      target,
      helpRange: 100,
      candidates: [{ id: 11, type: 4, spawn170: 0, friendly: true, distance: -1 }],
    }),
    /candidate\.distance不能为负数/u,
  );

  const requester = {
    id: 1,
    type: 4,
    spawn170: 0,
    hp: 26,
    maxHp: 100,
  };
  const helper = {
    id: 2,
    type: 4,
    spawn170: 0,
    npPresent: true,
    consider: 1,
    participateResult: true,
    offset6: 1,
    offset30: 5,
    slot0Present: true,
    slot1Present: true,
  };
  const attacker = { id: 90, type: 2, spawn170: 0 };
  const healed = modelDoEventHelp({
    requester,
    helper,
    attacker,
    factionRequesterHelper: 9000,
    factionAttackerHelper: 8999,
  });
  assert.equal(healed.applicable, true);
  assert.equal(healed.healRequested, true);
  assert.equal(healed.percent, 26);
  assert.equal(healed.healStartSlot, 1);
  assert.equal(healed.healTargetId, 1);
  assert.equal(healed.c14Written, 1);
  assert.equal(healed.professionalCalled, true);
  assert.equal(healed.hateChecked, true);
  assert.equal(modelDoEventHelp({
    requester: { ...requester, type: 2 },
    helper,
    attacker,
    factionRequesterHelper: 9000,
    factionAttackerHelper: 8999,
  }).applicable, false);
  assert.equal(modelDoEventHelp({
    requester,
    helper: { ...helper, npPresent: false },
    attacker,
    factionRequesterHelper: 9000,
    factionAttackerHelper: 8999,
  }).applicable, false);
  assert.equal(modelDoEventHelp({
    requester,
    helper: { ...helper, spawn170: 0x1000 },
    attacker,
    factionRequesterHelper: 9000,
    factionAttackerHelper: 8999,
  }).applicable, false);
  const considerEarly = modelDoEventHelp({
    requester,
    helper: { ...helper, consider: 3 },
    attacker,
    factionRequesterHelper: 9000,
    factionAttackerHelper: 8999,
    hateBefore: true,
  });
  assert.equal(considerEarly.earlyReturn, 'consider-gt-2');
  assert.equal(considerEarly.hateChecked, false);
  assert.equal(considerEarly.healRequested, false);
  const engagedHealed = modelDoEventHelp({
    requester: { ...requester, hp: 56 },
    helper: {
      ...helper,
      spawn170: 0x10,
      consider: 99,
      offset30: 0,
      slot0Present: false,
      slot1Present: true,
    },
    attacker,
    factionRequesterHelper: 9000,
    factionAttackerHelper: 8999,
    hateBefore: true,
  });
  assert.equal(engagedHealed.initialBlockSkipped, true);
  assert.equal(engagedHealed.hateChecked, true);
  assert.equal(engagedHealed.healRequested, true);
  assert.equal(engagedHealed.percent, 56);
  assert.equal(engagedHealed.healStartSlot, 0);
  assert.equal(engagedHealed.c14Written, null);
  assert.equal(engagedHealed.professionalCalled, false);
  const engagedNoHate = modelDoEventHelp({
    requester,
    helper: { ...helper, spawn170: 0x10 },
    attacker,
    factionRequesterHelper: 9000,
    factionAttackerHelper: 8999,
    hateBefore: false,
  });
  assert.equal(engagedNoHate.hateChecked, true);
  assert.equal(engagedNoHate.healRequested, false);
  const casting = modelDoEventHelp({
    requester,
    helper,
    attacker,
    factionRequesterHelper: 9000,
    factionAttackerHelper: 8999,
    casting: true,
  });
  assert.equal(casting.professionalCalled, true);
  assert.equal(casting.hateChecked, true);
  assert.equal(casting.healRequested, false);

  const nearest = modelFindMaxHateTarget({
    b50: 0,
    met: 0,
    rawAggro: 0,
    rawChase: 0,
    candidates: [
      { id: 1, distance: 0, hostile: true, flags: 0 },
      { id: 2, distance: 0.1, hostile: true, flags: 0 },
    ],
  });
  assert.equal(nearest.selectedId, 1);
  assert.equal(nearest.eligibleCount, 1);
  const aggroBypass = modelFindMaxHateTarget({
    b50: 1,
    met: 0,
    rawAggro: 10,
    rawChase: 100,
    candidates: [
      { id: 1, distance: 50, hostile: true, flags: 0, nodeField2: 0, nodeField3: 1 },
      { id: 2, distance: 50, hostile: true, flags: 0, nodeField2: 1, nodeField3: 2 },
      { id: 3, distance: 101, hostile: true, flags: 0, nodeField2: 1, nodeField3: 99 },
      { id: 4, distance: 1, hostile: false, flags: 0, nodeField3: 99 },
      { id: 5, distance: 1, hostile: true, flags: 0x2000, nodeField3: 99 },
    ],
  });
  assert.equal(aggroBypass.selectedId, 2);
  assert.equal(aggroBypass.eligibleCount, 1);
  const scaled = modelFindMaxHateTarget({
    b50: 1,
    met: 100,
    rawAggro: 40,
    rawChase: 40,
    candidates: [
      { id: 1, distance: 100, hostile: true, flags: 0, nodeField3: 1 },
      { id: 2, distance: 100.1, hostile: true, flags: 0, nodeField3: 2 },
    ],
  });
  assert.equal(scaled.scaledChase, 100);
  assert.equal(scaled.selectedId, 1);
  const baselineBug = modelFindMaxHateTarget({
    b50: 0,
    rawAggro: 200,
    rawChase: 200,
    candidates: [
      { id: 1, distance: 10.9, hostile: true, flags: 0 },
      { id: 2, distance: 10.1, hostile: true, flags: 0 },
      { id: 3, distance: 9.9, hostile: true, flags: 0 },
    ],
  });
  assert.equal(baselineBug.distanceBaseline, 10);
  assert.equal(baselineBug.selectedId, 3);
  assert.equal(baselineBug.baselineNotRefreshedDefect, true);
  const baselineTie = modelFindMaxHateTarget({
    b50: 0,
    rawAggro: 200,
    rawChase: 200,
    candidates: [
      { id: 1, distance: 10.9, hostile: true, flags: 0 },
      { id: 2, distance: 10.1, hostile: true, flags: 0 },
    ],
  });
  assert.equal(baselineTie.selectedId, 1);
  const hateTie = modelFindMaxHateTarget({
    b50: 1,
    rawAggro: 200,
    rawChase: 200,
    candidates: [
      { id: 1, distance: 10, hostile: true, flags: 0, nodeField3: 100 },
      { id: 2, distance: 5, hostile: true, flags: 0, nodeField3: 100 },
    ],
  });
  assert.equal(hateTie.selectedId, 1);
  assert.deepEqual(modelSelectBattleTarget({
    selectedId: null,
    currentTargetId: 77,
  }), {
    battleNodeTarget: 0,
    changeTargetCalled: false,
    spawnTargetId: 77,
  });
  assert.deepEqual(modelSelectBattleTarget({
    selectedId: 9,
    currentTargetId: 9,
  }), {
    battleNodeTarget: 9,
    changeTargetCalled: false,
    spawnTargetId: 9,
  });
  assert.equal(modelSelectBattleTarget({
    selectedId: 10,
    currentTargetId: 9,
  }).changeTargetCalled, true);

  assert.deepEqual(
    [0, 1, 2, 17, 18].map((mode) => dispatchMobPattern('chase', mode)?.kind ?? null),
    [null, 'dummy', 'knight', 'basedummy', null],
  );
  assert.equal(dispatchMobPattern('flee', 17).functionName, 'mobclass_basedummy_pattern_flee');
  assert.throws(() => dispatchMobPattern('idle', 1), /phase必须为 chase 或 flee/u);
  assert.equal(routeRequestAction({
    source: { type: 4, spawn170: 0 },
    target: { type: 2, spawn170: 0 },
    linkMobIndex: 2,
  }).route, 'linkmob');
  assert.equal(routeRequestAction({
    source: { type: 4, spawn170: 0 },
    target: { type: 2, spawn170: 0 },
  }).route, 'shout-help');
  assert.equal(routeRequestAction({
    source: { type: 4, spawn170: 0x200 },
    target: { type: 2, spawn170: 0 },
  }).route, 'none');

  assert.deepEqual(modelFleeGoalPatrolBranch({
    hasPatrol: true,
    distance: 5.5242719650268555,
  }), { branch: 'second-nearest-patrol' });
  assert.deepEqual(modelFleeGoalPatrolBranch({
    hasPatrol: true,
    distance: 5.524272,
  }), { branch: 'current-goal' });
  assert.deepEqual(modelFleeGoalPatrolBranch({ hasPatrol: false }), {
    branch: 'non-patrol',
  });
  assert.deepEqual(modelFleeEnemyPathAdvance({
    pathIndex: 0,
    pathCount: 3,
    pathDistances: [5.5, 6, 1],
  }), { pathIndex: 1, advanced: 1, atLastNode: false });
  assert.deepEqual(modelFleeEnemyPathAdvance({
    pathIndex: 0,
    pathCount: 3,
    pathDistances: [5.5242719650268555, 1, 1],
  }), { pathIndex: 0, advanced: 0, atLastNode: false });
  assert.deepEqual(modelFleeEnemyPathAdvance({
    pathIndex: 0,
    pathCount: 3,
    pathDistances: [1, 5.5, 0],
  }), { pathIndex: 2, advanced: 2, atLastNode: true });
  assert.deepEqual(modelFleeEnemyPathAdvance({
    pathIndex: 0,
    pathCount: 0,
    pathDistances: [],
  }), { pathIndex: 0, advanced: 0, atLastNode: false });
  assert.throws(
    () => modelFleeEnemyPathAdvance({ pathIndex: 0, pathCount: 2, pathDistances: [1] }),
    /pathDistances长度必须等于pathCount/u,
  );
  assert.throws(
    () => modelFleeEnemyPathAdvance({ pathIndex: 2, pathCount: 2, pathDistances: [1, 1] }),
    /pathIndex必须小于pathCount/u,
  );
  assert.deepEqual(fleePointSpeed({ b50: 256, type1c4: 1 }), {
    speed: 255,
    linear: 1275,
    movingFlags: 1,
  });
  assert.deepEqual(fleePointSpeed({ b50: 100, type1c4: 3 }), {
    speed: 0,
    linear: 0,
    movingFlags: 1,
  });

  const generated = runMobAiStateMachineModels();
  assert.equal(generated.linkMob.eligibleCount, 4);
  assert.equal(generated.eventHelp.requesterHpDrivesTargetAndMode5Slot.percent, 26);
  assert.equal(generated.eventHelp.requesterHpDrivesTargetAndMode5Slot.c14Written, 1);
  assert.equal(generated.fleeGates.state0OuterBlocks.outer.allowed, false);
  assert.equal(generated.fleeGates.state0OuterBlocks.template.allowed, true);
  assert.equal(generated.shoutHelp.events[0].helperId, 11);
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
    assert.equal(pin.lines, countLines(buffer));
    assert.equal(pin.sha256, sha256(buffer));
  }

  const manifest = parsed['manifest.json'];
  assert.equal(manifest.schema, 'gayax-e154-mob-ai-state-machine-manifest-v1');
  assert.equal(manifest.schemaVersion, 1);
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
  assert.deepEqual(manifest.expectedFiles, ARTIFACT_NAMES);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.deepEqual(manifest.evidenceSummary, {
    assertionsFailed: 0,
    assertionsPassed: 389,
    assertionsTotal: 389,
    byteAnchors: 37,
    constants: 18,
    corrections: 14,
    directCallEdges: 142,
    dispatchMappings: 36,
    functionSpans: 61,
    modelAssertions: 58,
    residualsOpen: 10,
    residualsTotal: 10,
    staticAssertions: 331,
    uniqueAssertionIds: 389,
  });
  assert.equal(manifest.inputs.count, 14);
  assert.deepEqual(manifest.deliverables, {
    report: { logicalPath: REPORT_RELATIVE, outputSetMember: false },
    script: { logicalPath: SCRIPT_RELATIVE, outputSetMember: false },
    test: { logicalPath: TEST_RELATIVE, outputSetMember: false },
  });
  assert.deepEqual(manifest.readbackContract, {
    canonicalJsonKeys: 'recursive-ascending',
    deterministic: true,
    exactSet: ARTIFACT_NAMES,
    fixedTimestamp: FIXED_TIMESTAMP,
    jsonIndent: 2,
    liveByteReadback: true,
    manifestIncludesSelfHash: false,
    manifestsOnlyContentFiles: true,
    readbackPasses: 2,
    rejectsDirectoriesAndNonRegularEntries: true,
    rejectsExtraEntries: true,
    rejectsMissingEntries: true,
    rejectsSymlinksAndJunctions: true,
    sameRunDoubleWrite: true,
    trailingLf: true,
  });
  assert.deepEqual(manifest.readonlyBoundary, READONLY_BOUNDARY);

  const scriptBuffer = fs.readFileSync(scriptPath);
  assert.deepEqual(manifest.script, {
    bytes: scriptBuffer.length,
    lines: countLines(scriptBuffer),
    sha256: sha256(scriptBuffer),
  });
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const output = manifest.outputs[name];
    assert.equal(output.path, `${OUTPUT_DIRECTORY_RELATIVE}/${name}`);
    assert.equal(output.bytes, baselineWritten.filePins[name].bytes);
    assert.equal(output.lines, baselineWritten.filePins[name].lines);
    assert.equal(output.sha256, baselineWritten.filePins[name].sha256);
  }
  const manifestHash = sha256(Buffer.from(stableJson(manifest), 'utf8'));
  for (const name of CONTENT_ARTIFACT_NAMES) {
    assert.equal(
      fs.readFileSync(path.join(baselineOutputDirectory, name), 'utf8')
        .includes(manifestHash),
      false,
    );
  }

  assert.deepEqual(parsed['schema.json'].inventoryContract, {
    byteAnchors: 37,
    corrections: 14,
    directCallEdges: 142,
    dispatchMappings: 36,
    dispatchPhases: 2,
    floatAndDoubleConstants: 18,
    frozenInputs: 14,
    functionSpans: 61,
    modelFixtures: 58,
    residuals: 10,
  });
  assert.deepEqual(
    parsed['schema.json'].assertionContract.areas,
    expectedAreaCounts,
  );
  assert.equal(parsed['schema.json'].assertionContract.assertionsCount, 389);
  assert.equal(parsed['schema.json'].assertionContract.failedAssertions, 0);
  assert.equal(parsed['contract.json'].corrections.length, 14);
  assert.equal(parsed['contract.json'].implementationRequirements.length, 11);
  assert.deepEqual(
    parsed['contract.json'].residualIds,
    RESIDUALS.map((entry) => entry.id),
  );
  assert.equal(parsed['evidence.json'].inputs.length, 14);
  assert.equal(parsed['evidence.json'].staticEvidence.spans.length, 61);
  assert.equal(parsed['evidence.json'].staticEvidence.constants.length, 18);
  assert.equal(parsed['evidence.json'].staticEvidence.anchors.length, 37);
  assert.equal(parsed['evidence.json'].staticEvidence.calls.length, 142);
  assert.equal(
    parsed['evidence.json'].staticEvidence.dispatch.chase.rows.length,
    18,
  );
  assert.equal(
    parsed['evidence.json'].staticEvidence.dispatch.flee.rows.length,
    18,
  );
  assert.equal(parsed['evidence.json'].verification.assertions.length, 389);
  assert.equal(
    parsed['evidence.json'].modelEvidence.eventHelp
      .requesterHpDrivesTargetAndMode5Slot.percent,
    26,
  );
  assert.equal(
    parsed['evidence.json'].modelEvidence.fleeMovement
      .pathAdvancesThroughMultipleNodes.pathIndex,
    2,
  );
  assert.deepEqual(
    parsed['residuals.json'].openIds,
    RESIDUALS.map((entry) => entry.id),
  );
  assert.equal(parsed['residuals.json'].allOpen, true);
  assert.deepEqual(parsed['residuals.json'].counts, {
    closed: 0,
    open: 10,
    total: 10,
  });

  const verified = verifyMobAiStateMachineOutputArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
  assert.equal(verified.mode, 'verify');
  assert.equal(verified.status, 'verified');
  assert.equal(verified.exactFileCount, 5);
  assert.equal(verified.verification.assertions, 389);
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
    () => verifyMobAiStateMachineOutputArtifacts({
      outputDirectory: missingDirectory,
    }),
    /output directory is missing/u,
  );

  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'x');
  assert.throws(
    () => verifyMobAiStateMachineOutputArtifacts({ outputDirectory: fileRoot }),
    /output path is not a directory/u,
  );

  const missing = path.join(temporaryRoot, 'output-missing');
  copyDirectory(baselineOutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'schema.json'));
  assert.throws(
    () => verifyMobAiStateMachineOutputArtifacts({ outputDirectory: missing }),
    /missing output entries: schema\.json/u,
  );

  const extra = path.join(temporaryRoot, 'output-extra');
  copyDirectory(baselineOutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyMobAiStateMachineOutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'output-directory-entry');
  copyDirectory(baselineOutputDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'residuals.json'));
  fs.mkdirSync(path.join(directoryEntry, 'residuals.json'));
  assert.throws(
    () => verifyMobAiStateMachineOutputArtifacts({
      outputDirectory: directoryEntry,
    }),
    /non-regular output entries: residuals\.json/u,
  );

  const linkedRoot = path.join(temporaryRoot, 'output-linked-root');
  createDirectoryLink(baselineOutputDirectory, linkedRoot);
  try {
    assert.throws(
      () => verifyMobAiStateMachineOutputArtifacts({ outputDirectory: linkedRoot }),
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
      () => verifyMobAiStateMachineOutputArtifacts({
        outputDirectory: linkedLeaf,
      }),
      /non-regular output entries: contract\.json/u,
    );
  } finally {
    removeLink(leafPath);
  }

  const tamperedContent = path.join(temporaryRoot, 'output-tampered-content');
  copyDirectory(baselineOutputDirectory, tamperedContent);
  fs.appendFileSync(path.join(tamperedContent, 'contract.json'), '\n');
  assert.throws(
    () => verifyMobAiStateMachineOutputArtifacts({
      outputDirectory: tamperedContent,
    }),
    /contract\.json byte mismatch/u,
  );

  const tamperedManifest = path.join(temporaryRoot, 'output-tampered-manifest');
  copyDirectory(baselineOutputDirectory, tamperedManifest);
  fs.appendFileSync(path.join(tamperedManifest, 'manifest.json'), '\n');
  assert.throws(
    () => verifyMobAiStateMachineOutputArtifacts({
      outputDirectory: tamperedManifest,
    }),
    /manifest\.json byte mismatch/u,
  );

  const writeExtra = path.join(temporaryRoot, 'output-write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'extra.txt'), 'x');
  assert.throws(
    () => writeMobAiStateMachineArtifacts({ outputDirectory: writeExtra }),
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
  assert.equal(defaultResult.verification.assertions, 389);
  assert.equal(defaultResult.verification.staticAssertions, 331);
  assert.equal(defaultResult.verification.modelAssertions, 58);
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
    'liveRuntimeObserved',
    'productionEquivalentClaimed',
    'productCodeModified',
    'sharedIndexesModified',
    'databaseModified',
    'gitModifiedByScript',
    'networkUsed',
    'servicesStarted',
    'sourceBinaryExecuted',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }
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

test('静态只读实现边界：仅 Node builtins、唯一写入点与无产品接线', () => {
  const scriptText = fs.readFileSync(scriptPath, 'utf8');
  const imports = [...scriptText.matchAll(/^import\s.+?\sfrom\s+['"]([^'"]+)['"];?/gmu)]
    .map((match) => match[1]);
  assert.deepEqual(imports.sort(), [
    'node:crypto',
    'node:fs',
    'node:os',
    'node:path',
    'node:url',
    'node:util',
  ]);
  assert.doesNotMatch(scriptText, /import\s*\(/u);
  assert.doesNotMatch(scriptText, /createRequire\s*\(/u);
  assert.doesNotMatch(scriptText, /\bfetch\s*\(/u);
  assert.doesNotMatch(
    scriptText,
    /from\s+['"](?:node:)?(?:child_process|net|tls|http|https|ssh)/u,
  );
  assert.doesNotMatch(
    scriptText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
  assert.equal((scriptText.match(/fs\.writeFileSync/gu) ?? []).length, 1);
  assert.equal((scriptText.match(/fs\.mkdirSync/gu) ?? []).length, 1);
  assert.doesNotMatch(scriptText, /fs\.(?:rmSync|unlinkSync|renameSync|copyFileSync)/u);
  assert.doesNotMatch(scriptText, /\b(?:execFile|spawn|exec)\s*\(/u);
  assert.match(scriptText, /function isDirectExecution\(\)/u);
  assert.match(scriptText, /realpathSync\.native\(scriptPath\)/u);
  assert.equal(parseCliArgs(['--help']).help, true);
  assert.equal(TEST_RELATIVE.endsWith('.test.js'), true);

  const testText = fs.readFileSync(testPath, 'utf8');
  assert.doesNotMatch(
    testText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
});
