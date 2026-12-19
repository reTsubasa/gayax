export const RF_W044_WORK_ITEM = 'RF-W044';
export const RF_W044_ROUND = 133;
export const RF_W044_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W044_CONTRACT_SCHEMA =
  'gayax-rf-w044-classic-title-animation-contract-v1';
export const RF_W044_PLAN_SCHEMA =
  'gayax-rf-w044-classic-title-animation-plan-v1';
export const RF_W044_RUNNER_SNAPSHOT_SCHEMA =
  'gayax-rf-w044-classic-title-animation-runner-snapshot-v1';
export const RF_W044_RESIDUAL_REGISTER_SCHEMA =
  'gayax-rf-w044-classic-title-animation-residual-register-v1';
export const RF_W044_HIGH_PRIORITY_QUEUE_SCHEMA =
  'gayax-rf-w044-classic-title-high-priority-queue-v1';
export const RF_W044_BROWSER_CONTROLLER_SCHEMA =
  'gayax-rf-w044-classic-title-browser-controller-v1';
export const RF_W044_BROWSER_EVENT_NAMES = Object.freeze({
  play: 'rf-w044:classic-title-play',
  step: 'rf-w044:classic-title-step',
  complete: 'rf-w044:classic-title-complete',
  cancel: 'rf-w044:classic-title-cancel',
  error: 'rf-w044:classic-title-error',
});
export const RF_W044_HIGH_PRIORITY_QUEUE_CAPACITY = 500;
export const RF_W044_BROWSER_POLL_INTERVAL_MS = 20;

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
  browserColorCss: '#00c800',
  browserFontSizeCss: '20px',
  browserLineHeightCss: '20px',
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
  browserPollingWindowApplied: true,
  browserQueueCapacity: RF_W044_HIGH_PRIORITY_QUEUE_CAPACITY,
  browserPollIntervalMs: RF_W044_BROWSER_POLL_INTERVAL_MS,
  browserQueueReadinessExpression: 'dueAt <= now + 20',
  browserQueueDeliveryMode: 'head-only-single-pop',
  browserDomDriver: '20ms-interval-readiness-queue',
  exactOriginalLoopCadenceObserved: false,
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
    status: 'closed',
    summary:
      'The 14-step scheduler is wired to game-app.js, the dedicated HUD DOM/CSS overlay, and a 20ms high-priority readiness queue driver.',
    boundary: 'classicTitleAnimationWired=true',
    closedByEvidence: [
      'gayax-web/public/rf-w044-classic-title-animation.js',
      'gayax-web/public/game-app.js',
      'gayax-web/public/index.html',
      'gayax-web/public/game.css',
      'gayax-web/output/rf-w044-classic-title-animation-browser/report.json',
    ],
  }),
  Object.freeze({
    id: 'RF-W044-R02',
    area: 'live-runtime-evidence',
    status: 'open',
    summary:
      'The original live client pixels, ACP font rasterization, audio, and frame cadence were not observed; evidence remains static binary analysis plus deterministic browser fixtures.',
    boundary: 'liveRuntimeObserved=false',
    closedByEvidence: [],
  }),
  Object.freeze({
    id: 'RF-W044-R03',
    area: 'w043-live-source-pin',
    status: 'closed',
    summary:
      'RF-W043B froze the historical W043 sources and browser witness before W044 edits to game-app.js, so W043 default readback is fixture-only.',
    boundary: 'w043LiveSourcePinDecoupled=true',
    closedByEvidence: [
      'gayax-web/fixtures/rf-w043-zone-announcement/source-observation-v1/snapshot-index.json',
      'Gayax逆向知识库/06-分析轮次/2026-12-19-132-RF-W043B-W043历史源码与浏览器见证解耦.md',
    ],
  }),
  Object.freeze({
    id: 'RF-W044-R04',
    area: 'browser-pixel-mapping',
    status: 'open',
    summary:
      'The raw color 0xff00c800 is mapped conservatively to #00c800 and raw x/y values map to CSS pixels with a 100px clipping band; original channel semantics, baseline, clipping, and exact raster remain unobserved.',
    boundary: 'exactOriginalPixelMappingClaim=false',
    closedByEvidence: [],
  }),
  Object.freeze({
    id: 'RF-W044-R05',
    area: 'event-loop-cadence',
    status: 'open',
    summary:
      'The 20ms readiness window and inclusive due boundary are anchored, but the original application poll cadence and browser timer jitter were not observed live; the browser driver polls every 20ms.',
    boundary: 'exactOriginalLoopCadenceObserved=false',
    closedByEvidence: [],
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
  'browser-queue-uses-20ms-inclusive-readiness',
  'browser-queue-pops-head-only-fifo',
  'browser-queue-capacity-and-cancel-cleanup',
  'browser-controller-arms-fourteen-steps-synchronously',
  'browser-controller-applies-exact-x-y-steps-to-dom',
  'browser-controller-uses-20ms-poll-driver',
  'browser-controller-completes-and-clears-dom',
  'browser-controller-reentry-cancels-old-run',
  'browser-controller-suppression-cancels-and-clears',
  'browser-controller-dispose-blocks-and-cleans',
  'browser-controller-error-cleans-without-leak',
  'game-app-wires-classic-title-animation',
  'index-and-css-expose-classic-title-overlay',
  'browser-wiring-claims-remain-bounded',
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
    || RF_W044_TITLE_STYLE.browserColorCss !== '#00c800'
    || RF_W044_TITLE_STYLE.browserFontSizeCss !== '20px'
    || RF_W044_TITLE_STYLE.browserLineHeightCss !== '20px'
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
    || RF_W044_SCHEDULER_CONTRACT.browserPollingWindowApplied !== true
    || RF_W044_SCHEDULER_CONTRACT.browserQueueCapacity !== 500
    || RF_W044_SCHEDULER_CONTRACT.browserPollIntervalMs !== 20
    || RF_W044_SCHEDULER_CONTRACT.exactOriginalLoopCadenceObserved !== false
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
    browserWiringApplied: true,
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

function defaultSetIntervalFn(handler, delay) {
  if (typeof globalThis.setInterval !== 'function') {
    throw new Error('RF-W044 browser queue requires global setInterval');
  }
  return globalThis.setInterval(handler, delay);
}

function defaultClearIntervalFn(handle) {
  if (typeof globalThis.clearInterval === 'function') {
    globalThis.clearInterval(handle);
  }
}

function defaultBrowserNow() {
  if (typeof globalThis.performance?.now === 'function') {
    return globalThis.performance.now();
  }
  return Date.now();
}

function queueError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

export function createClassicTitleHighPriorityQueue({
  capacity = RF_W044_HIGH_PRIORITY_QUEUE_CAPACITY,
  readinessWindowMs = RF_W044_SCHEDULER_CONTRACT.queueReadinessWindowMs,
  pollIntervalMs = RF_W044_BROWSER_POLL_INTERVAL_MS,
  now = defaultBrowserNow,
  setIntervalFn = defaultSetIntervalFn,
  clearIntervalFn = defaultClearIntervalFn,
} = {}) {
  if (
    !Number.isSafeInteger(capacity)
    || capacity < 1
    || capacity > RF_W044_HIGH_PRIORITY_QUEUE_CAPACITY
  ) {
    throw new RangeError(
      `RF-W044 queue capacity must be an integer in 1..${RF_W044_HIGH_PRIORITY_QUEUE_CAPACITY}`,
    );
  }
  if (readinessWindowMs !== 20 || pollIntervalMs !== 20) {
    throw new RangeError('RF-W044 queue requires the 20ms readiness contract');
  }
  if (typeof now !== 'function') {
    throw new TypeError('RF-W044 queue now must be a function');
  }
  if (typeof setIntervalFn !== 'function' || typeof clearIntervalFn !== 'function') {
    throw new TypeError('RF-W044 queue timer functions must be functions');
  }

  let nextHandle = 1;
  let timerHandle = null;
  let scheduledCount = 0;
  let cancelledCount = 0;
  let deliveredCount = 0;
  let rejectedOverflowCount = 0;
  const records = [];

  function schedule(registration, deliver) {
    if (
      !registration
      || typeof registration !== 'object'
      || !Number.isFinite(registration.dueAt)
      || registration.dueAt < 0
      || typeof deliver !== 'function'
    ) {
      throw new TypeError(
        'RF-W044 high queue requires a registration with dueAt and a deliver callback',
      );
    }
    if (records.length >= capacity) {
      rejectedOverflowCount += 1;
      throw queueError(
        'RF_W044_QUEUE_CAPACITY_EXCEEDED',
        `RF-W044 high queue capacity ${capacity} exceeded`,
      );
    }
    const handle = nextHandle;
    nextHandle += 1;
    records.push({
      handle,
      registration,
      deliver,
    });
    scheduledCount += 1;
    return handle;
  }

  function cancelScheduled(handle) {
    const index = records.findIndex((entry) => entry.handle === handle);
    if (index < 0) return false;
    records.splice(index, 1);
    cancelledCount += 1;
    return true;
  }

  function poll(nowOverride = now()) {
    const current = assertNonNegativeFiniteTime(
      nowOverride,
      'RF-W044 queue poll clock',
    );
    const head = records[0];
    if (!head) return null;
    if (head.registration.dueAt > current + readinessWindowMs) return null;
    records.shift();
    deliveredCount += 1;
    return Object.freeze({
      handle: head.handle,
      registration: head.registration,
      deliver: head.deliver,
      polledAt: current,
      dueAt: head.registration.dueAt,
      earlyByMs: head.registration.dueAt - current,
    });
  }

  function startPump({ onError = undefined } = {}) {
    validateOptionalCallback(onError, 'queue onError');
    if (timerHandle !== null) return false;
    if (records.length === 0) return false;
    try {
      timerHandle = setIntervalFn(() => {
        let ready = null;
        try {
          ready = poll();
          if (ready) ready.deliver();
        } catch (error) {
          stopPump();
          if (onError) onError(error);
        }
      }, pollIntervalMs);
    } catch (error) {
      stopPump();
      if (onError) onError(error);
      return false;
    }
    return true;
  }

  function stopPump() {
    if (timerHandle === null) return false;
    const handle = timerHandle;
    timerHandle = null;
    clearIntervalFn(handle);
    return true;
  }

  function clear() {
    const removed = records.length;
    records.length = 0;
    cancelledCount += removed;
    return removed;
  }

  function getSnapshot() {
    return Object.freeze({
      schema: RF_W044_HIGH_PRIORITY_QUEUE_SCHEMA,
      capacity,
      readinessWindowMs,
      pollIntervalMs,
      running: timerHandle !== null,
      pending: records.length,
      scheduledCount,
      cancelledCount,
      deliveredCount,
      rejectedOverflowCount,
    });
  }

  return Object.freeze({
    schedule,
    cancelScheduled,
    poll,
    startPump,
    stopPump,
    clear,
    getSnapshot,
  });
}

function setDomStyleProperty(style, property, value) {
  if (!style || typeof style !== 'object') return;
  if (typeof style.setProperty === 'function') {
    style.setProperty(property, value);
  } else {
    style[property] = value;
  }
}

function removeDomStyleProperty(style, property) {
  if (!style || typeof style !== 'object') return;
  if (typeof style.removeProperty === 'function') {
    style.removeProperty(property);
  } else {
    delete style[property];
  }
}

function getDomStyleProperty(style, property) {
  if (!style || typeof style !== 'object') return '';
  if (typeof style.getPropertyValue === 'function') {
    return style.getPropertyValue(property) ?? '';
  }
  return String(style[property] ?? '');
}

function clearClassicTitleDataset(element) {
  if (!element?.dataset) return;
  for (const key of Object.keys(element.dataset)) {
    if (key.startsWith('classicTitle')) delete element.dataset[key];
  }
}

function readClassicTitleDomState(root, textElement) {
  const dataset = {};
  if (root?.dataset) {
    for (const key of Object.keys(root.dataset).sort()) {
      if (key.startsWith('classicTitle')) dataset[key] = root.dataset[key];
    }
  }
  return Object.freeze({
    hidden: Boolean(root?.hidden),
    visible: Boolean(root?.classList?.contains?.('is-visible')),
    text: textElement?.textContent ?? '',
    x: getDomStyleProperty(root?.style, '--classic-title-x'),
    y: getDomStyleProperty(root?.style, '--classic-title-y'),
    dataset: Object.freeze(dataset),
  });
}

function dispatchClassicTitleDomEvent(root, type, detail) {
  if (!root || typeof root.dispatchEvent !== 'function') return false;
  const frozenDetail = Object.freeze({ ...detail });
  const event = typeof globalThis.CustomEvent === 'function'
    ? new globalThis.CustomEvent(type, {
        bubbles: true,
        detail: frozenDetail,
      })
    : { type, detail: frozenDetail };
  root.dispatchEvent(event);
  return true;
}

export function createClassicTitleAnimationDomController({
  root,
  textElement = null,
  now = defaultBrowserNow,
  setIntervalFn = defaultSetIntervalFn,
  clearIntervalFn = defaultClearIntervalFn,
  onStep = undefined,
  onComplete = undefined,
  onCancel = undefined,
  onError = undefined,
} = {}) {
  if (
    !root
    || typeof root !== 'object'
    || !root.classList
    || !root.dataset
    || !root.style
  ) {
    throw new TypeError(
      'RF-W044 DOM controller requires a classic title root element',
    );
  }
  const resolvedTextElement = textElement
    ?? root.querySelector?.('.classic-zone-title__text')
    ?? root;
  if (!resolvedTextElement || !('textContent' in resolvedTextElement)) {
    throw new TypeError(
      'RF-W044 DOM controller requires a classic title text element',
    );
  }
  validateOptionalCallback(onStep, 'onStep');
  validateOptionalCallback(onComplete, 'onComplete');
  validateOptionalCallback(onCancel, 'onCancel');
  validateOptionalCallback(onError, 'onError');

  const queue = createClassicTitleHighPriorityQueue({
    now,
    setIntervalFn,
    clearIntervalFn,
  });
  let disposed = false;
  let scheduledRuns = 0;
  let failedRuns = 0;
  let lastStep = null;
  let lastCancelReason = null;
  let lastCompletedName = null;
  let lastError = null;
  let errorRecordedSincePlay = false;

  function emit(type, detail) {
    dispatchClassicTitleDomEvent(root, type, detail);
  }

  function clearDom() {
    root.hidden = true;
    root.classList.remove('is-visible');
    resolvedTextElement.textContent = '';
    removeDomStyleProperty(root.style, '--classic-title-x');
    removeDomStyleProperty(root.style, '--classic-title-y');
    removeDomStyleProperty(root.style, '--classic-title-third-argument');
    clearClassicTitleDataset(root);
  }

  function stopQueue() {
    queue.stopPump();
  }

  function recordError(error) {
    stopQueue();
    if (runner.getSnapshot().active) {
      queue.clear();
      runner.cancel('controller-error');
    }
    clearDom();
    if (errorRecordedSincePlay) return;
    errorRecordedSincePlay = true;
    failedRuns += 1;
    lastError = Object.freeze({
      name: error?.name ?? 'Error',
      code: error?.code ?? null,
      message: error?.message ?? String(error),
    });
    emit(RF_W044_BROWSER_EVENT_NAMES.error, {
      code: lastError.code,
      message: lastError.message,
      dom: readClassicTitleDomState(root, resolvedTextElement),
    });
    if (onError) onError(error);
  }

  function applyStep(registration, context) {
    root.hidden = false;
    root.classList.add('is-visible');
    setDomStyleProperty(root.style, '--classic-title-x', `${registration.x}px`);
    setDomStyleProperty(root.style, '--classic-title-y', `${registration.y}px`);
    setDomStyleProperty(
      root.style,
      '--classic-title-third-argument',
      String(registration.thirdArgument),
    );
    resolvedTextElement.textContent = context.plan.name;
    root.dataset.classicTitleState = 'running';
    root.dataset.classicTitleRunId = String(context.runId);
    root.dataset.classicTitleName = context.plan.name;
    root.dataset.classicTitleStep = String(registration.step);
    root.dataset.classicTitleX = String(registration.x);
    root.dataset.classicTitleY = String(registration.y);
    root.dataset.classicTitleThirdArgument = String(registration.thirdArgument);
    root.dataset.classicTitleDelayArgument = String(registration.delayArgument);
    root.dataset.classicTitleRegisteredAt = String(registration.registeredAt);
    root.dataset.classicTitleDueAt = String(registration.dueAt);
    lastStep = registration.step;
    const dom = readClassicTitleDomState(root, resolvedTextElement);
    emit(RF_W044_BROWSER_EVENT_NAMES.step, {
      runId: context.runId,
      name: context.plan.name,
      step: registration.step,
      x: registration.x,
      y: registration.y,
      thirdArgument: registration.thirdArgument,
      delayArgument: registration.delayArgument,
      registeredAt: registration.registeredAt,
      dueAt: registration.dueAt,
      dom,
    });
    if (onStep) onStep(registration, { ...context, dom });
  }

  function finish(plan, context) {
    lastCompletedName = plan.name;
    stopQueue();
    clearDom();
    const dom = readClassicTitleDomState(root, resolvedTextElement);
    emit(RF_W044_BROWSER_EVENT_NAMES.complete, {
      runId: context.runId,
      name: plan.name,
      totalSteps: plan.stepCount,
      dom,
    });
    if (onComplete) onComplete(plan, { ...context, dom });
  }

  function cancelRun(entry) {
    lastCancelReason = entry.reason;
    stopQueue();
    clearDom();
    const dom = readClassicTitleDomState(root, resolvedTextElement);
    const detail = Object.freeze({ ...entry, dom });
    emit(RF_W044_BROWSER_EVENT_NAMES.cancel, detail);
    if (onCancel) onCancel(detail);
  }

  const runner = createClassicTitleAnimationRunner({
    now,
    schedule: queue.schedule,
    cancelScheduled: queue.cancelScheduled,
    onStep: applyStep,
    onComplete: finish,
    onCancel: cancelRun,
    onError: recordError,
  });

  clearDom();

  function play(name) {
    if (disposed) throw new Error('RF-W044 DOM controller is disposed');
    errorRecordedSincePlay = false;
    lastStep = null;
    let handle;
    try {
      handle = runner.play(name);
    } catch (error) {
      recordError(error);
      return null;
    }
    scheduledRuns += 1;
    clearDom();
    setDomStyleProperty(root.style, '--classic-title-x', `${RF_W044_TITLE_STYLE.x}px`);
    root.dataset.classicTitleState = 'armed';
    root.dataset.classicTitleRunId = String(handle.runId);
    root.dataset.classicTitleName = handle.plan.name;
    const dom = readClassicTitleDomState(root, resolvedTextElement);
    emit(RF_W044_BROWSER_EVENT_NAMES.play, {
      runId: handle.runId,
      name: handle.plan.name,
      totalSteps: handle.plan.stepCount,
      pending: queue.getSnapshot().pending,
      dom,
    });
    if (!queue.startPump({ onError: recordError })) {
      recordError(
        queueError(
          'RF_W044_QUEUE_PUMP_START_FAILED',
          'RF-W044 queue pump failed to start',
        ),
      );
      return null;
    }
    return handle;
  }

  function cancel(reason = 'cancelled') {
    const normalizedReason = String(reason);
    let cancelled = false;
    if (runner.getSnapshot().active) {
      cancelled = runner.cancel(normalizedReason);
    }
    if (!cancelled) {
      stopQueue();
      queue.clear();
      clearDom();
    }
    return cancelled;
  }

  function dispose() {
    if (disposed) return false;
    disposed = true;
    runner.dispose();
    stopQueue();
    queue.clear();
    clearDom();
    return true;
  }

  function getSnapshot() {
    const runnerSnapshot = runner.getSnapshot();
    return Object.freeze({
      schema: RF_W044_BROWSER_CONTROLLER_SCHEMA,
      disposed,
      active: runnerSnapshot.active,
      activeRunId: runnerSnapshot.activeRunId,
      scheduledRuns,
      completedRuns: runnerSnapshot.completedRuns,
      cancelledRuns: runnerSnapshot.cancelledRuns,
      failedRuns,
      lastStep,
      lastCancelReason,
      lastCompletedName,
      lastError,
      queue: queue.getSnapshot(),
      dom: readClassicTitleDomState(root, resolvedTextElement),
    });
  }

  return Object.freeze({
    play,
    cancel,
    dispose,
    getSnapshot,
  });
}
