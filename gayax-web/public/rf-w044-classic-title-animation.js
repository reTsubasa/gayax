export const RF_W044_WORK_ITEM = 'RF-W044';
export const RF_W044_ROUND = 128;
export const RF_W044_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W044_CONTRACT_SCHEMA =
  'gayax-rf-w044-classic-title-animation-contract-v1';
export const RF_W044_PLAN_SCHEMA =
  'gayax-rf-w044-classic-title-animation-plan-v1';
export const RF_W044_RUNNER_SNAPSHOT_SCHEMA =
  'gayax-rf-w044-classic-title-animation-runner-snapshot-v1';
export const RF_W044_RESIDUAL_REGISTER_SCHEMA =
  'gayax-rf-w044-classic-title-animation-residual-register-v1';

export const RF_W044_TITLE_Y_VALUES = Object.freeze([
  10, 50, 70, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0,
]);

export const RF_W044_TITLE_DELAY_ARGUMENTS = Object.freeze([
  100, 200, 300, 400, 4100, 4200, 4300, 4400, 4500, 4600, 4700, 4800, 4900,
  5000,
]);

export const RF_W044_TITLE_STYLE = Object.freeze({
  fontFamily: 'Arial',
  fontWeight: 700,
  fontArgument: 20,
  colorRaw: 0xff00c800,
  colorHex: '0xff00c800',
  acpSource: 'client ACP global or GetACP()',
  x: 0x80,
  thirdArgument: 0x49,
  fifthArgument: 0,
  sixthArgument: 0,
});

export const RF_W044_TITLE_STEPS = Object.freeze(
  RF_W044_TITLE_Y_VALUES.map((y, index) => Object.freeze({
    step: index + 1,
    x: RF_W044_TITLE_STYLE.x,
    y,
    thirdArgument: RF_W044_TITLE_STYLE.thirdArgument,
    delayArgument: RF_W044_TITLE_DELAY_ARGUMENTS[index],
    fifthArgument: RF_W044_TITLE_STYLE.fifthArgument,
    sixthArgument: RF_W044_TITLE_STYLE.sixthArgument,
  })),
);

export const RF_W044_SCHEDULER_CONTRACT = Object.freeze({
  queue: 'high-priority-timer-queue',
  dueExpression: 'GetTickCount()+delayArgument',
  dueFunction: 'GetTickCount',
  registrationMode: 'register-all-synchronously',
  delayUnit: 'milliseconds',
  eventRecordDueFieldOffset: 0x14,
  queueReadinessWindowMs: 20,
  serialWaitSemantics: false,
  serialDelaySumMilliseconds: 46_500,
  maximumDelayArgument: 5000,
  browserPollingWindowApplied: false,
});

export const RF_W044_SOURCE_ANCHORS = Object.freeze({
  caller: Object.freeze({
    callsite: '0x0047bd2e',
    target: '0x00555fc0',
  }),
  titleAnimation: Object.freeze({
    start: '0x00555fc0',
    endExclusive: '0x0055627d',
    bytes: 701,
  }),
  titleHelper: Object.freeze({
    callsite: '0x00555feb',
    start: '0x004f3490',
    endExclusive: '0x004f35bb',
  }),
  firstSchedule: Object.freeze({
    callsite: '0x00556041',
    target: '0x004fa150',
  }),
  lastSchedule: Object.freeze({
    callsite: '0x00556272',
    target: '0x004fa150',
  }),
  scheduler: Object.freeze({
    start: '0x004fa150',
    endExclusive: '0x004fa1ef',
    bytes: 159,
  }),
  dueNow: Object.freeze({
    callsite: '0x004fa1b5',
    importPointer: '0x0066e128',
  }),
  dueAdd: Object.freeze({
    address: '0x004fa1bf',
    bytesHex: '03d0',
  }),
  dueStore: Object.freeze({
    address: '0x004fa1c3',
    bytesHex: '8954241c',
  }),
  highQueueInsert: Object.freeze({
    callsite: '0x004fa1c9',
    target: '0x004f45b0',
  }),
  highQueuePop: Object.freeze({
    callsite: '0x004fa1db',
    target: '0x004f4f00',
  }),
});

export const RF_W044_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'RF-W044-R01',
    area: 'browser-wiring',
    status: 'open',
    summary:
      'The reusable 14-step scheduler is implemented, but game-app.js, HUD rendering, and the event-manager 20ms polling window are not wired.',
    boundary: 'classicTitleAnimationWired=false',
  }),
  Object.freeze({
    id: 'RF-W044-R02',
    area: 'live-runtime-evidence',
    status: 'open',
    summary:
      'Live client pixels, font rasterization, ACP glyph selection, audio, and timer cadence were not observed; evidence is static binary analysis plus deterministic JavaScript fixtures.',
    boundary: 'liveRuntimeObserved=false',
  }),
  Object.freeze({
    id: 'RF-W044-R03',
    area: 'w043-live-source-pin',
    status: 'open',
    summary:
      'RF-W043 verifier and tests still pin the live SHA-256 of game-app.js; W043B must freeze historical sources before W044 edits that file.',
    boundary: 'w043LiveSourcePinDecoupled=false',
  }),
]);

export const RF_W044_ASSERTION_NAMES = Object.freeze([
  'frozen-evidence-inputs-pinned',
  'e123-title-steps-match-exact-array',
  'title-helper-style-arguments-pinned',
  'schedule-due-rule-matches-e110',
  'schedule-register-all-not-serial-waits',
  'plan-schema-and-immutability',
  'name-type-boundary',
  'registrations-preserve-step-order',
  'due-times-use-per-registration-clock-plus-delay',
  'runner-registers-all-steps-synchronously',
  'runner-delivers-steps-in-schedule-order',
  'runner-completes-once-after-last-step',
  'runner-cancels-pending-handles',
  'runner-supersedes-active-run-on-reentry',
  'runner-ignores-stale-callbacks',
  'runner-dispose-blocks-play',
  'runner-schedule-error-cleans-up',
  'manifest-self-exclusion-exact-set',
]);

function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }
  Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

function assertNonNegativeFiniteTime(value, label) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new RangeError(`${label} must return a finite non-negative number`);
  }
  return numeric;
}

function assertPlan(plan) {
  if (
    !plan
    || typeof plan !== 'object'
    || plan.schema !== RF_W044_PLAN_SCHEMA
    || typeof plan.name !== 'string'
    || !Array.isArray(plan.steps)
    || plan.steps.length !== RF_W044_TITLE_STEPS.length
  ) {
    throw new TypeError('RF-W044 requires a valid classic title animation plan');
  }
  assertClassicTitleAnimationInvariants();
}

function validateOptionalCallback(value, name) {
  if (value !== undefined && typeof value !== 'function') {
    throw new TypeError(`RF-W044 ${name} must be a function`);
  }
}

function defaultNow() {
  return Date.now();
}

function defaultSchedule(registration, deliver) {
  if (typeof globalThis.setTimeout !== 'function') {
    throw new Error('RF-W044 default schedule requires global setTimeout');
  }
  return globalThis.setTimeout(deliver, registration.delayArgument);
}

function defaultCancelScheduled(handle) {
  if (typeof globalThis.clearTimeout === 'function') {
    globalThis.clearTimeout(handle);
  }
}

export function assertClassicTitleAnimationInvariants() {
  const expectedY = [
    10, 50, 70, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0,
  ];
  const expectedDelays = [
    100, 200, 300, 400, 4100, 4200, 4300, 4400, 4500, 4600, 4700, 4800,
    4900, 5000,
  ];
  if (
    RF_W044_TITLE_Y_VALUES.length !== 14
    || RF_W044_TITLE_DELAY_ARGUMENTS.length !== 14
    || RF_W044_TITLE_STEPS.length !== 14
    || expectedY.some((value, index) => RF_W044_TITLE_Y_VALUES[index] !== value)
    || expectedDelays.some(
      (value, index) => RF_W044_TITLE_DELAY_ARGUMENTS[index] !== value,
    )
  ) {
    throw new Error('RF-W044 title schedule constants drifted');
  }
  if (
    RF_W044_TITLE_STYLE.fontFamily !== 'Arial'
    || RF_W044_TITLE_STYLE.fontWeight !== 700
    || RF_W044_TITLE_STYLE.fontArgument !== 20
    || RF_W044_TITLE_STYLE.colorRaw !== 0xff00c800
    || RF_W044_TITLE_STYLE.acpSource !== 'client ACP global or GetACP()'
  ) {
    throw new Error('RF-W044 title style constants drifted');
  }
  let sum = 0;
  RF_W044_TITLE_STEPS.forEach((step, index) => {
    sum += step.delayArgument;
    if (
      step.step !== index + 1
      || step.x !== 0x80
      || step.y !== expectedY[index]
      || step.thirdArgument !== 0x49
      || step.delayArgument !== expectedDelays[index]
      || step.fifthArgument !== 0
      || step.sixthArgument !== 0
    ) {
      throw new Error(`RF-W044 title step ${index + 1} drifted`);
    }
  });
  if (
    sum !== RF_W044_SCHEDULER_CONTRACT.serialDelaySumMilliseconds
    || sum !== 46_500
    || RF_W044_SCHEDULER_CONTRACT.dueExpression
      !== 'GetTickCount()+delayArgument'
    || RF_W044_SCHEDULER_CONTRACT.queueReadinessWindowMs !== 20
    || RF_W044_SCHEDULER_CONTRACT.serialWaitSemantics !== false
  ) {
    throw new Error('RF-W044 scheduler contract drifted');
  }
  return true;
}

export function createClassicTitleAnimationPlan(name) {
  if (typeof name !== 'string') {
    throw new TypeError('RF-W044 title name must be a string');
  }
  assertClassicTitleAnimationInvariants();
  return deepFreeze({
    schema: RF_W044_PLAN_SCHEMA,
    workItem: RF_W044_WORK_ITEM,
    name,
    style: { ...RF_W044_TITLE_STYLE },
    schedule: { ...RF_W044_SCHEDULER_CONTRACT },
    steps: RF_W044_TITLE_STEPS.map((step) => ({ ...step })),
    stepCount: RF_W044_TITLE_STEPS.length,
    browserWiringApplied: false,
    liveRuntimeClaim: false,
  });
}

export function createClassicTitleAnimationRegistrations(
  plan,
  { now = defaultNow } = {},
) {
  assertPlan(plan);
  if (typeof now !== 'function') {
    throw new TypeError('RF-W044 now must be a function');
  }
  return deepFreeze(plan.steps.map((step) => {
    const registeredAt = assertNonNegativeFiniteTime(
      now(),
      'RF-W044 clock',
    );
    return {
      ...step,
      name: plan.name,
      registeredAt,
      dueAt: registeredAt + step.delayArgument,
      queue: RF_W044_SCHEDULER_CONTRACT.queue,
      earlyPollingWindowMs:
        RF_W044_SCHEDULER_CONTRACT.queueReadinessWindowMs,
    };
  }));
}

export function createClassicTitleAnimationRunner({
  now = defaultNow,
  schedule = defaultSchedule,
  cancelScheduled = defaultCancelScheduled,
  onStep = undefined,
  onComplete = undefined,
  onCancel = undefined,
  onError = undefined,
} = {}) {
  if (typeof now !== 'function') {
    throw new TypeError('RF-W044 now must be a function');
  }
  if (typeof schedule !== 'function') {
    throw new TypeError('RF-W044 schedule must be a function');
  }
  if (typeof cancelScheduled !== 'function') {
    throw new TypeError('RF-W044 cancelScheduled must be a function');
  }
  validateOptionalCallback(onStep, 'onStep');
  validateOptionalCallback(onComplete, 'onComplete');
  validateOptionalCallback(onCancel, 'onCancel');
  validateOptionalCallback(onError, 'onError');

  let disposed = false;
  let nextRunId = 0;
  let activeRun = null;
  let completedRuns = 0;
  let cancelledRuns = 0;

  function cancelHandle(entry) {
    if (entry.fired || !entry.hasHandle || entry.handleCancelled) return;
    entry.handleCancelled = true;
    const handle = entry.handle;
    entry.handle = null;
    entry.hasHandle = false;
    cancelScheduled(handle);
  }

  function abortRun(run, reason, { emitCancel = true } = {}) {
    if (!run.active) return false;
    run.active = false;
    run.cancelReason = reason;
    if (activeRun === run) activeRun = null;
    run.entries.forEach(cancelHandle);
    cancelledRuns += 1;
    if (emitCancel && onCancel) {
      onCancel(Object.freeze({
        runId: run.id,
        reason,
        firedCount: run.firedCount,
        totalSteps: run.entries.length,
      }));
    }
    return true;
  }

  function failRun(run, error) {
    if (run.active) abortRun(run, 'scheduler-error');
    if (onError) onError(error);
  }

  function finishRun(run) {
    if (!run.active || run.firedCount !== run.entries.length) return;
    run.active = false;
    if (activeRun === run) activeRun = null;
    run.entries.forEach(cancelHandle);
    completedRuns += 1;
    if (onComplete) {
      onComplete(run.plan, Object.freeze({ runId: run.id }));
    }
  }

  function fire(run, entry) {
    if (
      disposed
      || !run.active
      || activeRun !== run
      || entry.fired
    ) {
      return;
    }
    entry.fired = true;
    entry.handle = null;
    entry.hasHandle = false;
    run.firedCount += 1;
    try {
      if (onStep) {
        onStep(entry.registration, Object.freeze({
          runId: run.id,
          plan: run.plan,
        }));
      }
      finishRun(run);
    } catch (error) {
      failRun(run, error);
      throw error;
    }
  }

  function play(name) {
    if (disposed) throw new Error('RF-W044 runner is disposed');
    if (activeRun) abortRun(activeRun, 'superseded');
    const plan = createClassicTitleAnimationPlan(name);
    const registrations = createClassicTitleAnimationRegistrations(
      plan,
      { now },
    );
    const run = {
      id: nextRunId + 1,
      plan,
      registrations,
      entries: registrations.map((registration) => ({
        registration,
        handle: null,
        hasHandle: false,
        handleCancelled: false,
        fired: false,
      })),
      firedCount: 0,
      active: true,
      cancelReason: null,
    };
    nextRunId = run.id;
    activeRun = run;

    try {
      for (const entry of run.entries) {
        if (disposed || !run.active || activeRun !== run) break;
        const deliver = () => fire(run, entry);
        const handle = schedule(entry.registration, deliver);
        entry.handle = handle;
        entry.hasHandle = handle !== undefined && handle !== null;
        if (!run.active && !entry.fired) cancelHandle(entry);
      }
    } catch (error) {
      failRun(run, error);
      throw error;
    }

    return Object.freeze({
      runId: run.id,
      plan: run.plan,
      registrations: run.registrations,
      cancel(reason = 'cancelled') {
        return abortRun(run, String(reason));
      },
    });
  }

  function cancel(reason = 'cancelled') {
    return activeRun ? abortRun(activeRun, String(reason)) : false;
  }

  function dispose() {
    if (disposed) return false;
    disposed = true;
    if (activeRun) abortRun(activeRun, 'disposed');
    return true;
  }

  function getSnapshot() {
    return Object.freeze({
      schema: RF_W044_RUNNER_SNAPSHOT_SCHEMA,
      disposed,
      active: Boolean(activeRun),
      activeRunId: activeRun?.id ?? null,
      completedRuns,
      cancelledRuns,
    });
  }

  return Object.freeze({
    play,
    cancel,
    dispose,
    getSnapshot,
  });
}
