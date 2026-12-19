#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  RF_W044_ASSERTION_NAMES,
  RF_W044_CONTRACT_SCHEMA,
  RF_W044_GENERATED_AT,
  RF_W044_RESIDUAL_REGISTER_SCHEMA,
  RF_W044_RESIDUAL_SPECS,
  RF_W044_ROUND,
  RF_W044_SCHEDULER_CONTRACT,
  RF_W044_SOURCE_ANCHORS,
  RF_W044_TITLE_DELAY_ARGUMENTS,
  RF_W044_TITLE_STEPS,
  RF_W044_TITLE_STYLE,
  RF_W044_TITLE_Y_VALUES,
  RF_W044_WORK_ITEM,
  assertClassicTitleAnimationInvariants,
  createClassicTitleAnimationPlan,
  createClassicTitleAnimationRegistrations,
  createClassicTitleAnimationRunner,
} from '../public/rf-w044-classic-title-animation.js';

export const RF_W044_VERIFIER_SCHEMA =
  'gayax-rf-w044-classic-title-animation-verifier-v1';
export const RF_W044_MANIFEST_SCHEMA =
  'gayax-rf-w044-classic-title-animation-manifest-v1';
export const RF_W044_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'manifest.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W044_CONTENT_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W044_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w044-classic-title-animation';

export const RF_W044_E123_REPORT_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-74-RR-06-RR-07-E123-地区公告与2D地图UI静态复核.md';
export const RF_W044_E110_REPORT_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-60-RR-06-U08-U09-E110-zone-reconnect-ring-tinfo-ui-contract.md';
export const RF_W044_E123_VERIFIER_PATH =
  'gayax-web/scripts/verify-e123-zone-map-ui-announcement.mjs';
export const RF_W044_MODULE_PATH =
  'gayax-web/public/rf-w044-classic-title-animation.js';

export const RF_W044_SOURCE_INPUT_PATHS = Object.freeze([
  RF_W044_E123_REPORT_PATH,
  RF_W044_E110_REPORT_PATH,
  RF_W044_E123_VERIFIER_PATH,
  RF_W044_MODULE_PATH,
]);

const PINNED_EVIDENCE = Object.freeze({
  [RF_W044_E123_REPORT_PATH]: Object.freeze({
    bytes: 24_642,
    sha256: 'd1b76753499f332541e7b65a90b0c0d5e6303a2e48e35c93fa316e4a37a4e708',
  }),
  [RF_W044_E110_REPORT_PATH]: Object.freeze({
    bytes: 24_521,
    sha256: '9ebdfdad1871a163bd8987fb4b7b30977ffb9b5abd869adbe12023ad0ebcbbe4',
  }),
  [RF_W044_E123_VERIFIER_PATH]: Object.freeze({
    bytes: 130_319,
    sha256: '6c3f8df962fd1024d4961483a4f9fd71a871365cbdb7d8120eab76c38d16b777',
  }),
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const RF_W044_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w044-classic-title-animation',
);

const CONTRACT_FILE = 'contract.json';
const MANIFEST_FILE = 'manifest.json';
const REPORT_FILE = 'report.md';
const RESIDUAL_FILE = 'residual-register.json';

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
  return {
    path: name,
    bytes: buffer.length,
    lines: countLines(buffer),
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
  return [...RF_W044_VERIFIER_ARTIFACT_NAMES].sort();
}

function expectedContentSet() {
  return [...RF_W044_CONTENT_ARTIFACT_NAMES].sort();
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

export function inspectRfW044SourceInputs(overrides = new Map()) {
  const lookup = overrides instanceof Map ? overrides : new Map();
  return new Map(RF_W044_SOURCE_INPUT_PATHS.map((relativePath) => {
    const normalized = normalizeRelative(relativePath);
    const override = lookup.get(normalized) ?? lookup.get(relativePath);
    const buffer = override === undefined
      ? fs.readFileSync(path.join(repoRoot, relativePath))
      : Buffer.isBuffer(override)
        ? Buffer.from(override)
        : Buffer.from(String(override), 'utf8');
    return [normalized, buffer];
  }));
}

function parseNumericArray(source, constantName) {
  const pattern = new RegExp(
    `${constantName}\\s*=\\s*Object\\.freeze\\(\\[([\\s\\S]*?)\\]\\)`,
    'm',
  );
  const match = source.match(pattern);
  if (!match) throw new Error(`missing ${constantName} in E123 verifier`);
  return match[1]
    .match(/-?\d+/g)
    ?.map((value) => Number(value)) ?? [];
}

function createManualScheduler() {
  let nextHandle = 1;
  const records = [];
  const clearedHandles = [];
  return {
    records,
    clearedHandles,
    schedule(registration, deliver) {
      const record = {
        handle: nextHandle,
        registration,
        deliver,
        cleared: false,
        delivered: false,
      };
      nextHandle += 1;
      records.push(record);
      return record.handle;
    },
    cancelScheduled(handle) {
      clearedHandles.push(handle);
      const record = records.find((entry) => entry.handle === handle);
      if (record) record.cleared = true;
    },
    deliverHandle(handle) {
      const record = records.find((entry) => entry.handle === handle);
      if (!record) throw new Error(`missing handle ${handle}`);
      if (record.cleared) throw new Error(`handle ${handle} was cancelled`);
      if (record.delivered) return;
      record.delivered = true;
      record.deliver();
    },
    deliverAll() {
      [...records]
        .sort((left, right) => (
          left.registration.dueAt - right.registration.dueAt
          || left.handle - right.handle
        ))
        .forEach((record) => {
          if (!record.cleared && !record.delivered) record.deliver();
        });
    },
  };
}

function evaluateAssertions(sourceBuffers) {
  const assertions = [];
  const push = (name, condition, detail) => {
    assertions.push({
      name,
      passed: Boolean(condition),
      detail,
    });
  };

  const e123Buffer = sourceBuffers.get(RF_W044_E123_REPORT_PATH);
  const e110Buffer = sourceBuffers.get(RF_W044_E110_REPORT_PATH);
  const e123VerifierBuffer = sourceBuffers.get(RF_W044_E123_VERIFIER_PATH);
  const moduleBuffer = sourceBuffers.get(RF_W044_MODULE_PATH);
  const e123Text = e123Buffer.toString('utf8');
  const e110Text = e110Buffer.toString('utf8');
  const e123VerifierText = e123VerifierBuffer.toString('utf8');

  const evidencePins = [
    [RF_W044_E123_REPORT_PATH, e123Buffer],
    [RF_W044_E110_REPORT_PATH, e110Buffer],
    [RF_W044_E123_VERIFIER_PATH, e123VerifierBuffer],
  ];
  const evidencePinned = evidencePins.every(([relativePath, buffer]) => (
    buffer.length === PINNED_EVIDENCE[relativePath].bytes
    && sha256(buffer) === PINNED_EVIDENCE[relativePath].sha256
  ));
  push(
    'frozen-evidence-inputs-pinned',
    evidencePinned && moduleBuffer.length > 0,
    `E123=${sha256(e123Buffer).slice(0, 12)},E110=${sha256(e110Buffer).slice(0, 12)},module=${sha256(moduleBuffer).slice(0, 12)}`,
  );

  const parsedY = parseNumericArray(
    e123VerifierText,
    'TITLE_ANIMATION_Y',
  );
  const parsedDelays = parseNumericArray(
    e123VerifierText,
    'TITLE_ANIMATION_DELAYS',
  );
  const stepArraysMatch = (
    parsedY.length === 14
    && parsedDelays.length === 14
    && isDeepStrictEqual(parsedY, [...RF_W044_TITLE_Y_VALUES])
    && isDeepStrictEqual(parsedDelays, [...RF_W044_TITLE_DELAY_ARGUMENTS])
    && RF_W044_TITLE_STEPS.every((step, index) => (
      step.y === parsedY[index]
      && step.delayArgument === parsedDelays[index]
    ))
  );
  push(
    'e123-title-steps-match-exact-array',
    stepArraysMatch,
    `steps=${RF_W044_TITLE_STEPS.length},y=${RF_W044_TITLE_Y_VALUES.join('/')},delays=${RF_W044_TITLE_DELAY_ARGUMENTS.join('/')}`,
  );

  const styleTextPinned = [
    'FUN_004f3490(name,0x14,0xff00c800)',
    'Arial',
    '权重 700',
    'FUN_004fa150(0x80, y, 0x49, delay, 0, 0)',
  ].every((marker) => e123Text.includes(marker));
  const styleMatches = (
    RF_W044_TITLE_STYLE.fontFamily === 'Arial'
    && RF_W044_TITLE_STYLE.fontWeight === 700
    && RF_W044_TITLE_STYLE.fontArgument === 20
    && RF_W044_TITLE_STYLE.colorRaw === 0xff00c800
    && RF_W044_TITLE_STYLE.x === 0x80
    && RF_W044_TITLE_STYLE.thirdArgument === 0x49
  );
  push(
    'title-helper-style-arguments-pinned',
    styleTextPinned && styleMatches,
    'Arial/700/0x14/0xff00c800/x=0x80/third=0x49',
  );

  const timingTextPinned = [
    '0x4fa150',
    'GetTickCount()+delay',
    '高队列',
    'due <= now+0x14',
  ].every((marker) => e110Text.includes(marker));
  const timingContractMatches = (
    RF_W044_SCHEDULER_CONTRACT.dueExpression
      === 'GetTickCount()+delayArgument'
    && RF_W044_SCHEDULER_CONTRACT.queue === 'high-priority-timer-queue'
    && RF_W044_SCHEDULER_CONTRACT.eventRecordDueFieldOffset === 0x14
    && RF_W044_SCHEDULER_CONTRACT.queueReadinessWindowMs === 20
  );
  push(
    'schedule-due-rule-matches-e110',
    timingTextPinned && timingContractMatches,
    '0x4fa150 -> GetTickCount()+delay -> high queue +0x14 -> due<=now+0x14',
  );

  const delaySum = RF_W044_TITLE_DELAY_ARGUMENTS.reduce(
    (total, value) => total + value,
    0,
  );
  const serialBoundary = (
    delaySum === 46_500
    && RF_W044_SCHEDULER_CONTRACT.serialDelaySumMilliseconds === delaySum
    && RF_W044_SCHEDULER_CONTRACT.registrationMode
      === 'register-all-synchronously'
    && RF_W044_SCHEDULER_CONTRACT.serialWaitSemantics === false
    && RF_W044_SCHEDULER_CONTRACT.maximumDelayArgument === 5000
  );
  push(
    'schedule-register-all-not-serial-waits',
    serialBoundary,
    '14 calls registered synchronously; last offset 5000ms; serial sum would be 46500ms',
  );

  let plan = null;
  try {
    plan = createClassicTitleAnimationPlan('图本萨');
  } catch {
    plan = null;
  }
  const planInvariant = (
    plan !== null
    && plan.schema === 'gayax-rf-w044-classic-title-animation-plan-v1'
    && plan.stepCount === 14
    && plan.browserWiringApplied === false
    && plan.liveRuntimeClaim === false
    && Object.isFrozen(plan)
    && Object.isFrozen(plan.steps)
    && plan.steps.every((step) => Object.isFrozen(step))
    && plan.steps[0] !== RF_W044_TITLE_STEPS[0]
    && assertClassicTitleAnimationInvariants() === true
  );
  push(
    'plan-schema-and-immutability',
    planInvariant,
    'plan frozen; step copies isolated; browserWiringApplied=false',
  );

  let nullThrew = false;
  let numberThrew = false;
  let emptyAccepted = false;
  try {
    createClassicTitleAnimationPlan(null);
  } catch (error) {
    nullThrew = error instanceof TypeError;
  }
  try {
    createClassicTitleAnimationPlan(12);
  } catch (error) {
    numberThrew = error instanceof TypeError;
  }
  try {
    emptyAccepted = createClassicTitleAnimationPlan('').name === '';
  } catch {
    emptyAccepted = false;
  }
  push(
    'name-type-boundary',
    nullThrew && numberThrew && emptyAccepted,
    'non-string rejected; string including empty preserved',
  );

  const ticks = Array.from({ length: 14 }, (_, index) => 1000 + index);
  let tickIndex = 0;
  const registrations = createClassicTitleAnimationRegistrations(plan, {
    now: () => ticks[tickIndex++],
  });
  const registrationOrder = (
    registrations.length === 14
    && registrations.every((entry, index) => (
      entry.step === index + 1
      && entry.y === RF_W044_TITLE_Y_VALUES[index]
      && entry.delayArgument === RF_W044_TITLE_DELAY_ARGUMENTS[index]
    ))
    && registrations.every((entry, index) => (
      index === 0 || entry.dueAt > registrations[index - 1].dueAt
    ))
  );
  push(
    'registrations-preserve-step-order',
    registrationOrder,
    `due=[${registrations.map((entry) => entry.dueAt).join(',')}]`,
  );

  const dueCalculation = (
    tickIndex === 14
    && registrations.every((entry, index) => (
      entry.registeredAt === 1000 + index
      && entry.dueAt === entry.registeredAt + RF_W044_TITLE_DELAY_ARGUMENTS[index]
      && entry.queue === 'high-priority-timer-queue'
      && entry.earlyPollingWindowMs === 20
    ))
    && registrations[0].dueAt === 1100
    && registrations[13].dueAt === 6013
    && registrations[13].dueAt - registrations[0].registeredAt !== 46_500
  );
  push(
    'due-times-use-per-registration-clock-plus-delay',
    dueCalculation,
    'first=1000+100; last=1013+5000; never serial sum 46500',
  );

  const constantRegistrations = createClassicTitleAnimationRegistrations(
    plan,
    { now: () => 5000 },
  );
  const constantDue = constantRegistrations.map((entry) => entry.dueAt);
  const synchronousScheduler = createManualScheduler();
  const synchronousSteps = [];
  const synchronousCompleted = [];
  const synchronousRunner = createClassicTitleAnimationRunner({
    now: () => 5000,
    schedule: synchronousScheduler.schedule,
    cancelScheduled: synchronousScheduler.cancelScheduled,
    onStep(step, context) {
      synchronousSteps.push([context.runId, context.plan.name, step.step]);
    },
    onComplete(entryPlan, context) {
      synchronousCompleted.push([context.runId, entryPlan.name]);
    },
  });
  synchronousRunner.play('图本萨');
  const synchronouslyRegistered = (
    synchronousScheduler.records.length === 14
    && synchronousSteps.length === 0
    && isDeepStrictEqual(
      synchronousScheduler.records.map(
        (entry) => entry.registration.dueAt,
      ),
      constantDue,
    )
  );
  push(
    'runner-registers-all-steps-synchronously',
    synchronouslyRegistered,
    `registered=14,due=[${constantDue.join(',')}]`,
  );

  synchronousScheduler.deliverAll();
  const deliveredInOrder = (
    synchronousSteps.length === 14
    && synchronousSteps.every((entry, index) => (
      entry[0] === 1
      && entry[1] === '图本萨'
      && entry[2] === index + 1
    ))
  );
  push(
    'runner-delivers-steps-in-schedule-order',
    deliveredInOrder,
    `steps=${synchronousSteps.map((entry) => entry[2]).join(',')}`,
  );
  push(
    'runner-completes-once-after-last-step',
    synchronousCompleted.length === 1
      && synchronousCompleted[0][0] === 1
      && synchronousCompleted[0][1] === '图本萨'
      && synchronousRunner.getSnapshot().completedRuns === 1,
    'onComplete=1 after step 14',
  );

  const cancelScheduler = createManualScheduler();
  const cancelledSteps = [];
  const cancelEntries = [];
  const cancelRunner = createClassicTitleAnimationRunner({
    now: () => 1000,
    schedule: cancelScheduler.schedule,
    cancelScheduled: cancelScheduler.cancelScheduled,
    onStep: (step) => cancelledSteps.push(step.step),
    onCancel: (entry) => cancelEntries.push(entry),
  });
  const cancellableRun = cancelRunner.play('图本萨');
  cancelScheduler.deliverHandle(1);
  cancelScheduler.deliverHandle(2);
  cancelScheduler.deliverHandle(3);
  const cancelled = cancellableRun.cancel('route-cleared');
  const expectedCancelledHandles = Array.from(
    { length: 11 },
    (_, index) => index + 4,
  );
  const cancellationWorked = (
    cancelled === true
    && isDeepStrictEqual(
      cancelScheduler.clearedHandles,
      expectedCancelledHandles,
    )
    && cancelEntries.length === 1
    && cancelEntries[0].runId === 1
    && cancelEntries[0].reason === 'route-cleared'
    && cancelEntries[0].firedCount === 3
    && cancelEntries[0].totalSteps === 14
    && cancelRunner.getSnapshot().cancelledRuns === 1
    && cancelRunner.getSnapshot().completedRuns === 0
  );
  push(
    'runner-cancels-pending-handles',
    cancellationWorked,
    'fired=3,cleared=11,reason=route-cleared',
  );

  const reentrantScheduler = createManualScheduler();
  const reentrantSteps = [];
  const reentrantCompleted = [];
  const reentrantCancelled = [];
  let reentrantRunner;
  reentrantRunner = createClassicTitleAnimationRunner({
    now: () => 2000,
    schedule: reentrantScheduler.schedule,
    cancelScheduled: reentrantScheduler.cancelScheduled,
    onStep(step, context) {
      reentrantSteps.push([context.runId, context.plan.name, step.step]);
      if (context.runId === 1 && step.step === 1) {
        reentrantRunner.play('维奥瓦');
      }
    },
    onComplete(entryPlan, context) {
      reentrantCompleted.push([context.runId, entryPlan.name]);
    },
    onCancel: (entry) => reentrantCancelled.push(entry),
  });
  reentrantRunner.play('图本萨');
  reentrantScheduler.deliverHandle(1);
  const reentrantBeforeDelivery = (
    reentrantScheduler.records.length === 28
    && reentrantScheduler.clearedHandles.length === 13
    && reentrantCancelled.length === 1
    && reentrantCancelled[0].runId === 1
    && reentrantCancelled[0].reason === 'superseded'
    && reentrantCancelled[0].firedCount === 1
  );
  for (const record of reentrantScheduler.records.slice(0, 14)) {
    record.deliver();
  }
  reentrantScheduler.deliverAll();
  const reentrantFinished = (
    reentrantSteps.length === 15
    && reentrantSteps[0][0] === 1
    && reentrantSteps.slice(1).every((entry) => entry[0] === 2)
    && reentrantSteps.slice(1).every((entry) => entry[1] === '维奥瓦')
    && reentrantCompleted.length === 1
    && reentrantCompleted[0][0] === 2
    && reentrantRunner.getSnapshot().cancelledRuns === 1
    && reentrantRunner.getSnapshot().completedRuns === 1
  );
  push(
    'runner-supersedes-active-run-on-reentry',
    reentrantBeforeDelivery && reentrantFinished,
    'run1 superseded after step1; run2 alone completes 14/14',
  );

  for (const record of cancelScheduler.records) record.deliver();
  const staleCallbacksIgnored = (
    cancelledSteps.length === 3
    && cancelRunner.getSnapshot().cancelledRuns === 1
    && cancelRunner.getSnapshot().completedRuns === 0
  );
  push(
    'runner-ignores-stale-callbacks',
    staleCallbacksIgnored,
    'post-cancel deliveries ignored; no completion',
  );

  const disposeScheduler = createManualScheduler();
  const disposeRunner = createClassicTitleAnimationRunner({
    now: () => 3000,
    schedule: disposeScheduler.schedule,
    cancelScheduled: disposeScheduler.cancelScheduled,
  });
  disposeRunner.play('图本萨');
  const firstDispose = disposeRunner.dispose();
  const secondDispose = disposeRunner.dispose();
  let disposedPlayThrew = false;
  try {
    disposeRunner.play('维奥瓦');
  } catch (error) {
    disposedPlayThrew = /disposed/i.test(error.message);
  }
  push(
    'runner-dispose-blocks-play',
    firstDispose === true
      && secondDispose === false
      && disposedPlayThrew
      && disposeScheduler.clearedHandles.length === 14
      && disposeRunner.getSnapshot().disposed === true
      && disposeRunner.getSnapshot().active === false,
    'dispose clears 14 handles and blocks future play',
  );

  const errorScheduler = createManualScheduler();
  const errorMessages = [];
  let scheduleCalls = 0;
  const errorRunner = createClassicTitleAnimationRunner({
    now: () => 4000,
    cancelScheduled: errorScheduler.cancelScheduled,
    schedule(registration, deliver) {
      scheduleCalls += 1;
      if (scheduleCalls === 5) throw new Error('scheduler exploded');
      return errorScheduler.schedule(registration, deliver);
    },
    onError: (error) => errorMessages.push(error.message),
  });
  let thrownMessage = null;
  try {
    errorRunner.play('图本萨');
  } catch (error) {
    thrownMessage = error.message;
  }
  push(
    'runner-schedule-error-cleans-up',
    thrownMessage === 'scheduler exploded'
      && scheduleCalls === 5
      && isDeepStrictEqual(errorScheduler.clearedHandles, [1, 2, 3, 4])
      && isDeepStrictEqual(errorMessages, ['scheduler exploded'])
      && errorRunner.getSnapshot().active === false
      && errorRunner.getSnapshot().cancelledRuns === 1,
    'fifth schedule error clears handles 1..4 and rethrows',
  );

  const manifestSetBoundary = (
    isDeepStrictEqual(
      expectedArtifactSet(),
      [
        'contract.json',
        'manifest.json',
        'report.md',
        'residual-register.json',
      ],
    )
    && isDeepStrictEqual(
      expectedContentSet(),
      [
        'contract.json',
        'report.md',
        'residual-register.json',
      ],
    )
    && !expectedContentSet().includes(MANIFEST_FILE)
    && expectedArtifactSet().includes(MANIFEST_FILE)
  );
  push(
    'manifest-self-exclusion-exact-set',
    manifestSetBoundary,
    '4-file exact-set; 3 content files; manifest self-excluded',
  );

  const actualNames = assertions.map((entry) => entry.name);
  if (!isDeepStrictEqual(actualNames, [...RF_W044_ASSERTION_NAMES])) {
    throw new Error('RF-W044 assertion-name contract mismatch');
  }
  const failed = assertions.filter((entry) => !entry.passed);
  if (failed.length > 0) {
    throw new Error(JSON.stringify(failed));
  }

  return {
    assertions,
    registrations,
    constantDue,
    stepCount: RF_W044_TITLE_STEPS.length,
  };
}

export function assertRfW044ContractInvariants(contract) {
  if (!contract || contract.schema !== RF_W044_CONTRACT_SCHEMA) {
    throw new Error('RF-W044 contract schema mismatch');
  }
  if (
    contract.workItem !== RF_W044_WORK_ITEM
    || contract.round !== RF_W044_ROUND
    || contract.generatedAt !== RF_W044_GENERATED_AT
  ) {
    throw new Error('RF-W044 contract identity mismatch');
  }
  if (
    contract.originalParityClaim !== false
    || contract.browserWiringApplied !== false
    || contract.liveRuntimeClaim !== false
  ) {
    throw new Error('RF-W044 contract overstates runtime closure');
  }
  if (
    !Array.isArray(contract.scheduleSteps)
    || contract.scheduleSteps.length !== 14
    || contract.assertions.length !== RF_W044_ASSERTION_NAMES.length
    || contract.assertions.some((entry) => entry.passed !== true)
  ) {
    throw new Error('RF-W044 contract schedule/assertion mismatch');
  }
  return true;
}

export function assertRfW044ResidualRegisterInvariants(register) {
  if (
    !register
    || register.schema !== RF_W044_RESIDUAL_REGISTER_SCHEMA
    || register.workItem !== RF_W044_WORK_ITEM
  ) {
    throw new Error('RF-W044 residual register identity mismatch');
  }
  if (
    register.residuals.length !== 3
    || register.residuals.some((entry) => (
      entry.status !== 'open'
      || entry.remainsOpen !== true
      || entry.closedByEvidence.length !== 0
    ))
  ) {
    throw new Error('RF-W044 residual register boundary mismatch');
  }
  return true;
}

export function buildRfW044ResidualRegister() {
  const register = {
    schema: RF_W044_RESIDUAL_REGISTER_SCHEMA,
    workItem: RF_W044_WORK_ITEM,
    round: RF_W044_ROUND,
    generatedAt: RF_W044_GENERATED_AT,
    classicTitleAnimationModuleImplemented: true,
    browserWiringApplied: false,
    liveRuntimeClaim: false,
    residuals: RF_W044_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      closedByEvidence: [],
      remainsOpen: true,
    })),
  };
  assertRfW044ResidualRegisterInvariants(register);
  return register;
}

export function renderRfW044Report(contract, residualRegister) {
  const lines = [
    '# RF-W044 原版 14 步地区标题动画调度合同与最小实现',
    '',
    `- Work item：\`${contract.workItem}\`；Round：\`${contract.round}\`；生成时间：\`${contract.generatedAt}\`。`,
    '- 本轮只落地独立纯模块、调度语义、TDD 夹具与确定性 verifier；未修改 `game-app.js`，未进行浏览器接线。',
    '- 原版证据边界：E123/E110 为静态二进制合同；实时字体光栅、ACP 字形、像素、音频和真实帧节奏仍未观察。',
    '',
    '## 原版定位',
    '',
    '- E123：`0x0047bd2e -> 0x00555fc0` 在地区名称变化后执行标题动画；`0x00555feb -> 0x004f3490(name,0x14,0xff00c800)` 创建标题文本，字体 `Arial`、权重 `700`。',
    '- E123：`0x00555fc0` 连续发出 14 次 `0x004fa150(x,y,third,delay,0,0)`，参数为 `x=0x80`、`third=0x49`，并固定下列 y/delay 序列。',
    '- E110 + 原版字节复核：`0x004fa150` 在 delay 非零时读取 `GetTickCount()`，计算 `due=GetTickCount()+delay` 后写入高优先队列记录 `+0x14`；轮询在 `due <= now+0x14`（20ms 窗口）时弹出。',
    '- 因 14 次调用在函数内同步注册而非逐项等待，`delayArgument` 是相对各次注册时刻的到期偏移；正确序列最后一个事件约为起始后 5,000ms，而不是将 14 项 delay 串行相加的 46,500ms。',
    '',
    '## 固定调度步骤',
    '',
    '| step | x | y | third | delay | fifth | sixth |',
    '| ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...contract.scheduleSteps.map((step) => (
      `| ${step.step} | ${step.x} | ${step.y} | ${step.thirdArgument} | ${step.delayArgument} | ${step.fifthArgument} | ${step.sixthArgument} |`
    )),
    '',
    '## 本轮实现',
    '',
    '- `public/rf-w044-classic-title-animation.js`：冻结 14 步、标题样式与调度合同；`createClassicTitleAnimationPlan()` 返回隔离且不可变的计划。',
    '- `createClassicTitleAnimationRegistrations()`：对每一步独立读取注入时钟并计算 `dueAt=registeredAt+delayArgument`，同时保留高优先队列与 20ms readiness 元数据。',
    '- `createClassicTitleAnimationRunner()`：开始时同步注册全部 14 步；支持外部调度器注入、取消清理、重入取代、过期回调丢弃、`dispose()` 与调度异常回滚。',
    '- 默认浏览器调度器只在触发时使用 `delayArgument` 交给 `setTimeout`；未实现原版 20ms 高优先队列轮询，因此该边界继续开放。',
    '- 设计边界：只接受字符串名称并原样保留（包括空字符串）；非字符串 fail-closed。模块不自己生成 DOM、字体或音频。',
    '',
    '## 确定性夹具',
    '',
    `- 14 项 delay 串行和为 \`${RF_W044_SCHEDULER_CONTRACT.serialDelaySumMilliseconds}\` ms；该值仅作反例，不是本实现调度长度。`,
    `- 固定时钟 \`5000ms\` 的 14 个 dueAt：\`${contract.fixtures.constantClockDueAt.join(', ')}\`。`,
    `- 逐次递增时钟 \`1000..1013ms\` 时，首项 dueAt=\`${contract.fixtures.incrementingClockRegistrations[0].dueAt}\`，末项 dueAt=\`${contract.fixtures.incrementingClockRegistrations[13].dueAt}\`，距首项注册仅 ${contract.fixtures.lastDueAt - contract.fixtures.incrementingClockRegistrations[0].registeredAt} ms。`,
    '- 取消夹具：触发前 3 步后取消，剩余 11 个 handle 全部清理，旧回调即使迟到也不会增加步数或触发完成。',
    '- 重入夹具：第 1 步回调内启动新标题，旧运行以 `superseded` 清理，只有新运行完成 14/14。',
    '',
    '## 验证结论',
    '',
    `- 断言：\`${contract.assertions.length}/${contract.assertions.length}\`；无参 verifier 只读复算并对 4 文件 exact-set 回读。`,
    `- 证据源：E123 ${contract.sources.e123.bytes} B / \`${contract.sources.e123.sha256}\`；E110 ${contract.sources.e110.bytes} B / \`${contract.sources.e110.sha256}\`；E123 verifier ${contract.sources.e123Verifier.bytes} B / \`${contract.sources.e123Verifier.sha256}\`。`,
    `- 模块：${contract.sources.module.bytes} B / \`${contract.sources.module.sha256}\`。`,
    `- 原版锚点：\`${RF_W044_SOURCE_ANCHORS.titleAnimation.start}..${RF_W044_SOURCE_ANCHORS.titleAnimation.endExclusive}\`、\`${RF_W044_SOURCE_ANCHORS.scheduler.start}..${RF_W044_SOURCE_ANCHORS.scheduler.endExclusive}\`。`,
    '',
    '## 具名残余',
    '',
    '| ID | 区域 | 状态 | 边界 | 说明 |',
    '| --- | --- | --- | --- | --- |',
    ...residualRegister.residuals.map((entry) => (
      `| ${entry.id} | ${entry.area} | ${entry.status} | \`${entry.boundary}\` | ${entry.summary} |`
    )),
    '',
    '## 失败断言与回退',
    '',
    '- 首次运行测试因模块不存在而红灯；实现后 9/9 测试转绿，再经确定性 verifier 复算。',
    '- 任何 E123/E110 哈希漂移、14 步数组漂移、串行等待语义、取消/重入清理不完整或 exact-set 不匹配均 fail-closed。',
    '- 回退：删除本轮新增模块、测试、verifier、输出目录与报告；不改 W043、产品入口、共享索引、版本或 Git。',
    '',
    '## 复验',
    '',
    '```powershell',
    'node --check gayax-web/public/rf-w044-classic-title-animation.js',
    'node --check gayax-web/scripts/verify-rf-w044-classic-title-animation.mjs',
    'node --test --test-reporter=spec gayax-web/test/rf-w044-classic-title-animation.test.js',
    'node gayax-web/scripts/verify-rf-w044-classic-title-animation.mjs --write',
    'node gayax-web/scripts/verify-rf-w044-classic-title-animation.mjs',
    '```',
    '',
  ];
  return lines.join('\n');
}

export function createRfW044Bundle({ sourceOverrides = new Map() } = {}) {
  const sourceBuffers = inspectRfW044SourceInputs(sourceOverrides);
  const sourceInputs = [...sourceBuffers.entries()]
    .map(([relativePath, buffer]) => sourceIdentity(relativePath, buffer))
    .sort((left, right) => (
      left.path < right.path ? -1 : left.path > right.path ? 1 : 0
    ));
  const {
    assertions,
    registrations,
    constantDue,
  } = evaluateAssertions(sourceBuffers);
  const byPath = new Map(sourceInputs.map((entry) => [entry.path, entry]));
  const contract = {
    schema: RF_W044_CONTRACT_SCHEMA,
    workItem: RF_W044_WORK_ITEM,
    round: RF_W044_ROUND,
    generatedAt: RF_W044_GENERATED_AT,
    originalParityClaim: false,
    browserWiringApplied: false,
    liveRuntimeClaim: false,
    classicTitleAnimationModuleImplemented: true,
    sources: {
      e123: byPath.get(RF_W044_E123_REPORT_PATH),
      e110: byPath.get(RF_W044_E110_REPORT_PATH),
      e123Verifier: byPath.get(RF_W044_E123_VERIFIER_PATH),
      module: byPath.get(RF_W044_MODULE_PATH),
    },
    sourceAnchors: RF_W044_SOURCE_ANCHORS,
    titleStyle: RF_W044_TITLE_STYLE,
    schedulerContract: RF_W044_SCHEDULER_CONTRACT,
    scheduleSteps: RF_W044_TITLE_STEPS,
    fixtures: {
      constantClockDueAt: constantDue,
      incrementingClockRegistrations: registrations.map((entry) => ({
        step: entry.step,
        registeredAt: entry.registeredAt,
        delayArgument: entry.delayArgument,
        dueAt: entry.dueAt,
      })),
      lastDueAt: registrations[13].dueAt,
      serialDelaySumMilliseconds:
        RF_W044_SCHEDULER_CONTRACT.serialDelaySumMilliseconds,
      serialWaitSemantics: false,
      binaryByteRecheck: {
        performedReadOnly: true,
        anchoredInTrackedEvidenceVerifier: false,
        anchors: [
          '0x004fa1b5: ff1528e16600 (GetTickCount import call)',
          '0x004fa1bf: 03d0 (add due by delay)',
          '0x004fa1c3: 8954241c (store due record+0x14)',
          '0x004fa1c9: e8e2a3ffff -> 0x004f45b0 (high queue insert)',
          '0x004fa1db: e820adffff -> 0x004f4f00 (high queue pop)',
        ],
      },
    },
    residuals: RF_W044_RESIDUAL_SPECS,
    assertions,
  };
  assertRfW044ContractInvariants(contract);
  const residualRegister = buildRfW044ResidualRegister();
  const report = renderRfW044Report(contract, residualRegister);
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
    schema: RF_W044_MANIFEST_SCHEMA,
    workItem: RF_W044_WORK_ITEM,
    round: RF_W044_ROUND,
    generatedAt: RF_W044_GENERATED_AT,
    exactFileSet: expectedArtifactSet(),
    contentFiles: expectedContentSet(),
    selfExcluded: true,
    assertions: assertions.map((entry) => ({ ...entry })),
    sourceInputs,
    files: artifactFiles,
    summary: {
      assertionsPassed: passed,
      assertionsTotal: RF_W044_ASSERTION_NAMES.length,
      sourceInputCount: sourceInputs.length,
      stepCount: RF_W044_TITLE_STEPS.length,
      delayArgumentSumMilliseconds:
        RF_W044_SCHEDULER_CONTRACT.serialDelaySumMilliseconds,
      maximumDelayArgumentMilliseconds:
        RF_W044_SCHEDULER_CONTRACT.maximumDelayArgument,
      queueReadinessWindowMs:
        RF_W044_SCHEDULER_CONTRACT.queueReadinessWindowMs,
      residualCount: residualRegister.residuals.length,
      browserWiringApplied: false,
      liveRuntimeClaim: false,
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
  };
}

export function verifyRfW044BundleIntegrity(bundle) {
  const mismatches = [];
  try {
    assertRfW044ContractInvariants(bundle.contract);
  } catch (error) {
    mismatches.push(mismatch('contract-invariant-failed', {
      message: error?.message ?? String(error),
    }));
  }
  try {
    assertRfW044ResidualRegisterInvariants(bundle.residualRegister);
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
  if (manifest?.schema !== RF_W044_MANIFEST_SCHEMA) {
    mismatches.push(mismatch('manifest-schema-mismatch', {
      actual: manifest?.schema ?? null,
      expected: RF_W044_MANIFEST_SCHEMA,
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
  assertSame(
    mismatches,
    'manifest-assertions-mismatch',
    manifest?.assertions,
    bundle.contract.assertions,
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
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
  };
}

export function inspectRfW044OutputDirectory(
  directory = RF_W044_OUTPUT_DIRECTORY,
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

export function verifyRfW044OutputDirectory(
  directory = RF_W044_OUTPUT_DIRECTORY,
  { bundle = createRfW044Bundle() } = {},
) {
  const inspected = inspectRfW044OutputDirectory(directory);
  const integrity = verifyRfW044BundleIntegrity(bundle);
  const mismatches = [
    ...inspected.mismatches,
    ...integrity.mismatches,
  ];
  if (inspected.exists) {
    for (const name of RF_W044_VERIFIER_ARTIFACT_NAMES) {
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
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    inspected,
    bundle,
  };
}

export function writeRfW044Artifacts(
  directory = RF_W044_OUTPUT_DIRECTORY,
  { bundle = createRfW044Bundle() } = {},
) {
  const before = inspectRfW044OutputDirectory(directory, {
    allowMissing: true,
  });
  const blocking = before.mismatches.filter(
    (entry) => entry.code !== 'exact-file-set-mismatch',
  );
  if (blocking.length > 0) throw new Error(JSON.stringify(blocking));
  const unexpected = before.entries.filter(
    (entry) => !RF_W044_VERIFIER_ARTIFACT_NAMES.includes(entry),
  );
  if (unexpected.length > 0) {
    throw new Error(`输出目录包含未知条目：${unexpected.join(', ')}`);
  }
  if (!before.exists) fs.mkdirSync(directory, { recursive: true });
  for (const name of RF_W044_VERIFIER_ARTIFACT_NAMES) {
    const buffer = bundle.files.get(name);
    if (!buffer) throw new Error(`bundle missing ${name}`);
    fs.writeFileSync(path.join(directory, name), buffer);
  }
  const readback = verifyRfW044OutputDirectory(directory, { bundle });
  if (readback.status !== 'verified') {
    throw new Error(JSON.stringify(readback.mismatches));
  }
  return readback;
}

export function parseRfW044VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) throw new Error('一次只能指定一个参数');
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--write') return { mode: 'write' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w044-classic-title-animation.mjs [--verify|--write|--help]',
    '',
    '  --verify  只读复算 RF-W044 证据/14步/runner，并校验 4 文件 exact-set',
    '  --write   确定性写入 4 文件 exact-set 后立即回读',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify；缺失、额外、目录/普通文件、链接或篡改均 fail-closed。',
    '',
  ].join('\n');
}

export function runRfW044VerifierCli(
  argv = process.argv.slice(2),
  directory = RF_W044_OUTPUT_DIRECTORY,
  { bundle: injectedBundle = null } = {},
) {
  let options;
  try {
    options = parseRfW044VerifierArgs(argv);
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
    const bundle = injectedBundle ?? createRfW044Bundle();
    const second = injectedBundle
      ? createRfW044Bundle({
          sourceOverrides: new Map(bundle.sourceBuffers),
        })
      : createRfW044Bundle();
    const mismatches = [];
    for (const name of RF_W044_VERIFIER_ARTIFACT_NAMES) {
      if (!bundle.files.get(name)?.equals(second.files.get(name))) {
        mismatches.push(mismatch('deterministic-double-build-mismatch', {
          name,
        }));
      }
    }
    let readback;
    if (options.mode === 'write') {
      readback = writeRfW044Artifacts(directory, { bundle });
    } else {
      readback = verifyRfW044OutputDirectory(directory, { bundle });
    }
    mismatches.push(...readback.mismatches);
    if (mismatches.length > 0) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[verify-rf-w044-classic-title-animation] verify-failed',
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
        '[verify-rf-w044-classic-title-animation] readback-match',
        `mode=${options.mode}`,
        `exactFiles=${RF_W044_VERIFIER_ARTIFACT_NAMES.length}`,
        'mismatches=0',
        `assertions=${summary.assertionsPassed}/${summary.assertionsTotal}`,
        `steps=${summary.stepCount},maxDelay=${summary.maximumDelayArgumentMilliseconds},serialSum=${summary.delayArgumentSumMilliseconds},readinessWindow=${summary.queueReadinessWindowMs}`,
        `residuals=${summary.residualCount}`,
        `module.sha256=${bundle.contract.sources.module.sha256}`,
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
        '[verify-rf-w044-classic-title-animation] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW044VerifierCli();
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
