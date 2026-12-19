import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W044_ASSERTION_NAMES,
  RF_W044_BROWSER_CONTROLLER_SCHEMA,
  RF_W044_BROWSER_EVENT_NAMES,
  RF_W044_BROWSER_POLL_INTERVAL_MS,
  RF_W044_HIGH_PRIORITY_QUEUE_CAPACITY,
  RF_W044_HIGH_PRIORITY_QUEUE_SCHEMA,
  RF_W044_RESIDUAL_SPECS,
  RF_W044_SCHEDULER_CONTRACT,
  RF_W044_TITLE_DELAY_ARGUMENTS,
  RF_W044_TITLE_STEPS,
  RF_W044_TITLE_STYLE,
  RF_W044_TITLE_Y_VALUES,
  assertClassicTitleAnimationInvariants,
  createClassicTitleAnimationPlan,
  createClassicTitleAnimationRegistrations,
  createClassicTitleAnimationDomController,
  createClassicTitleAnimationRunner,
  createClassicTitleHighPriorityQueue,
} from '../public/rf-w044-classic-title-animation.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');

function createManualScheduler() {
  let nextHandle = 1;
  const records = [];
  const clearedHandles = [];

  return {
    records,
    clearedHandles,
    schedule(registration, deliver) {
      const handle = nextHandle;
      nextHandle += 1;
      const record = {
        handle,
        registration,
        deliver,
        cleared: false,
        delivered: false,
      };
      records.push(record);
      return handle;
    },
    cancelScheduled(handle) {
      clearedHandles.push(handle);
      const record = records.find((entry) => entry.handle === handle);
      if (record) record.cleared = true;
    },
    deliverHandle(handle) {
      const record = records.find((entry) => entry.handle === handle);
      assert.ok(record, `missing scheduled handle ${handle}`);
      assert.equal(record.cleared, false, `handle ${handle} was cancelled`);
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

function createFakeDom() {
  const classes = new Set();
  const properties = new Map();
  const events = [];
  const listeners = new Map();
  const root = {
    hidden: true,
    dataset: {},
    classList: {
      add(name) {
        classes.add(name);
      },
      remove(name) {
        classes.delete(name);
      },
      contains(name) {
        return classes.has(name);
      },
    },
    style: {
      setProperty(name, value) {
        properties.set(name, String(value));
      },
      getPropertyValue(name) {
        return properties.get(name) ?? '';
      },
      removeProperty(name) {
        properties.delete(name);
      },
    },
    dispatchEvent(event) {
      events.push(event);
      for (const handler of listeners.get(event.type) ?? []) {
        handler(event);
      }
      return true;
    },
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(handler);
    },
  };
  const textElement = { textContent: '' };
  root.querySelector = () => textElement;
  return {
    root,
    textElement,
    events,
    properties,
    classes,
  };
}

function createFakeTimers() {
  let nextHandle = 1;
  const records = new Map();
  const scheduled = [];
  const cleared = [];
  return {
    records,
    scheduled,
    cleared,
    setIntervalFn(handler, delay) {
      const handle = nextHandle;
      nextHandle += 1;
      const record = {
        handle,
        handler,
        delay,
        cleared: false,
      };
      records.set(handle, record);
      scheduled.push({ handle, delay });
      return handle;
    },
    clearIntervalFn(handle) {
      cleared.push(handle);
      const record = records.get(handle);
      if (record) record.cleared = true;
    },
    active() {
      return [...records.values()].filter((entry) => !entry.cleared);
    },
    tickAll() {
      for (const record of this.active()) record.handler();
    },
  };
}

test('RF-W044 原版 14 步数值、样式与调度合同逐项闭合', () => {
  assert.equal(RF_W044_TITLE_Y_VALUES.length, 14);
  assert.equal(RF_W044_TITLE_DELAY_ARGUMENTS.length, 14);
  assert.deepEqual(RF_W044_TITLE_Y_VALUES, [
    10, 50, 70, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0,
  ]);
  assert.deepEqual(RF_W044_TITLE_DELAY_ARGUMENTS, [
    100, 200, 300, 400, 4100, 4200, 4300, 4400, 4500, 4600, 4700, 4800,
    4900, 5000,
  ]);
  assert.equal(
    RF_W044_TITLE_DELAY_ARGUMENTS.reduce((total, value) => total + value, 0),
    46_500,
  );
  assert.equal(RF_W044_TITLE_STEPS.length, 14);
  RF_W044_TITLE_STEPS.forEach((step, index) => {
    assert.equal(step.step, index + 1);
    assert.equal(step.x, 0x80);
    assert.equal(step.y, RF_W044_TITLE_Y_VALUES[index]);
    assert.equal(step.thirdArgument, 0x49);
    assert.equal(step.delayArgument, RF_W044_TITLE_DELAY_ARGUMENTS[index]);
    assert.equal(step.fifthArgument, 0);
    assert.equal(step.sixthArgument, 0);
    assert.equal(Object.isFrozen(step), true);
  });
  assert.deepEqual(RF_W044_TITLE_STYLE, {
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
  assert.equal(Object.isFrozen(RF_W044_TITLE_STYLE), true);
  assert.equal(RF_W044_SCHEDULER_CONTRACT.queue, 'high-priority-timer-queue');
  assert.equal(
    RF_W044_SCHEDULER_CONTRACT.dueExpression,
    'GetTickCount()+delayArgument',
  );
  assert.equal(
    RF_W044_SCHEDULER_CONTRACT.registrationMode,
    'register-all-synchronously',
  );
  assert.equal(RF_W044_SCHEDULER_CONTRACT.delayUnit, 'milliseconds');
  assert.equal(RF_W044_SCHEDULER_CONTRACT.eventRecordDueFieldOffset, 0x14);
  assert.equal(RF_W044_SCHEDULER_CONTRACT.queueReadinessWindowMs, 20);
  assert.equal(RF_W044_SCHEDULER_CONTRACT.serialWaitSemantics, false);
  assert.equal(
    RF_W044_SCHEDULER_CONTRACT.browserPollingWindowApplied,
    true,
  );
  assert.equal(RF_W044_SCHEDULER_CONTRACT.browserQueueCapacity, 500);
  assert.equal(RF_W044_SCHEDULER_CONTRACT.browserPollIntervalMs, 20);
  assert.equal(
    RF_W044_SCHEDULER_CONTRACT.browserQueueReadinessExpression,
    'dueAt <= now + 20',
  );
  assert.equal(
    RF_W044_SCHEDULER_CONTRACT.browserQueueDeliveryMode,
    'head-only-single-pop',
  );
  assert.equal(
    RF_W044_SCHEDULER_CONTRACT.browserDomDriver,
    '20ms-interval-readiness-queue',
  );
  assert.equal(
    RF_W044_SCHEDULER_CONTRACT.exactOriginalLoopCadenceObserved,
    false,
  );
  assert.equal(assertClassicTitleAnimationInvariants(), true);
  assert.equal(Object.isFrozen(RF_W044_ASSERTION_NAMES), true);
  assert.equal(RF_W044_ASSERTION_NAMES.length, 32);
});

test('RF-W044 计划仅接受字符串名称并保留有界浏览器接线声明', () => {
  const plan = createClassicTitleAnimationPlan('图本萨');
  assert.equal(plan.schema, 'gayax-rf-w044-classic-title-animation-plan-v1');
  assert.equal(plan.name, '图本萨');
  assert.equal(plan.stepCount, 14);
  assert.equal(plan.browserWiringApplied, true);
  assert.equal(plan.liveRuntimeClaim, false);
  assert.equal(Object.isFrozen(plan), true);
  assert.equal(Object.isFrozen(plan.steps), true);
  plan.steps.forEach((step) => assert.equal(Object.isFrozen(step), true));
  assert.notEqual(plan.steps[0], RF_W044_TITLE_STEPS[0]);
  assert.equal(createClassicTitleAnimationPlan('').name, '');

  assert.throws(() => createClassicTitleAnimationPlan(null), TypeError);
  assert.throws(() => createClassicTitleAnimationPlan(42), TypeError);
  assert.throws(
    () => createClassicTitleAnimationPlan({ name: '图本萨' }),
    TypeError,
  );
});

test('RF-W044 注册器逐项调用时钟并保留 GetTickCount()+delay 到期语义', () => {
  let tick = 1000;
  const registrations = createClassicTitleAnimationRegistrations(
    createClassicTitleAnimationPlan('图本萨'),
    {
      now() {
        const current = tick;
        tick += 1;
        return current;
      },
    },
  );
  assert.equal(registrations.length, 14);
  assert.equal(Object.isFrozen(registrations), true);
  registrations.forEach((registration, index) => {
    assert.equal(Object.isFrozen(registration), true);
    assert.equal(registration.name, '图本萨');
    assert.equal(registration.step, index + 1);
    assert.equal(registration.registeredAt, 1000 + index);
    assert.equal(
      registration.dueAt,
      registration.registeredAt + RF_W044_TITLE_DELAY_ARGUMENTS[index],
    );
    assert.equal(
      registration.earlyPollingWindowMs,
      RF_W044_SCHEDULER_CONTRACT.queueReadinessWindowMs,
    );
    assert.equal(registration.queue, RF_W044_SCHEDULER_CONTRACT.queue);
  });
  assert.equal(registrations[0].dueAt, 1100);
  assert.equal(registrations[13].dueAt, 6013);
  assert.notEqual(
    registrations[13].dueAt - registrations[0].registeredAt,
    46_500,
  );
  assert.throws(
    () => createClassicTitleAnimationRegistrations({ invalid: true }),
    /plan/i,
  );
  assert.throws(
    () => createClassicTitleAnimationRegistrations(
      createClassicTitleAnimationPlan('图本萨'),
      { now: 123 },
    ),
    TypeError,
  );
  assert.throws(
    () => createClassicTitleAnimationRegistrations(
      createClassicTitleAnimationPlan('图本萨'),
      { now: () => Number.NaN },
    ),
    /finite/i,
  );
});

test('RF-W044 runner 开始时同步注册 14 步并在全部回调后完成一次', () => {
  const scheduler = createManualScheduler();
  const stepCalls = [];
  const completed = [];
  const cancelled = [];
  const runner = createClassicTitleAnimationRunner({
    now: () => 5000,
    schedule: scheduler.schedule,
    cancelScheduled: scheduler.cancelScheduled,
    onStep(step, context) {
      stepCalls.push({
        step: step.step,
        delayArgument: step.delayArgument,
        runId: context.runId,
        name: context.plan.name,
      });
    },
    onComplete(plan, context) {
      completed.push({ name: plan.name, runId: context.runId });
    },
    onCancel(entry) {
      cancelled.push(entry);
    },
  });
  const handle = runner.play('图本萨');
  assert.equal(handle.runId, 1);
  assert.equal(handle.plan.name, '图本萨');
  assert.equal(scheduler.records.length, 14);
  assert.deepEqual(
    scheduler.records.map((entry) => entry.registration.dueAt),
    [
      5100, 5200, 5300, 5400, 9100, 9200, 9300, 9400, 9500, 9600, 9700,
      9800, 9900, 10000,
    ],
  );
  assert.equal(stepCalls.length, 0);
  assert.equal(completed.length, 0);

  scheduler.deliverAll();
  assert.deepEqual(
    stepCalls.map((entry) => entry.step),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  );
  assert.equal(stepCalls.every((entry) => entry.runId === 1), true);
  assert.equal(stepCalls.every((entry) => entry.name === '图本萨'), true);
  assert.deepEqual(completed, [{ name: '图本萨', runId: 1 }]);
  assert.equal(cancelled.length, 0);
  assert.deepEqual(runner.getSnapshot(), {
    schema: 'gayax-rf-w044-classic-title-animation-runner-snapshot-v1',
    disposed: false,
    active: false,
    activeRunId: null,
    completedRuns: 1,
    cancelledRuns: 0,
  });
});

test('RF-W044 runner 取消会清理所有未触发 handle 并忽略后续回调', () => {
  const scheduler = createManualScheduler();
  const observed = [];
  const cancelled = [];
  const runner = createClassicTitleAnimationRunner({
    now: () => 1000,
    schedule: scheduler.schedule,
    cancelScheduled: scheduler.cancelScheduled,
    onStep: (step) => observed.push(step.step),
    onCancel: (entry) => cancelled.push(entry),
  });
  const handle = runner.play('图本萨');
  scheduler.deliverHandle(1);
  scheduler.deliverHandle(2);
  scheduler.deliverHandle(3);
  assert.equal(scheduler.clearedHandles.length, 0);
  assert.equal(handle.cancel('route-cleared'), true);
  assert.deepEqual(scheduler.clearedHandles, [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  for (const record of scheduler.records) record.deliver();
  assert.deepEqual(observed, [1, 2, 3]);
  assert.deepEqual(cancelled, [{
    runId: 1,
    reason: 'route-cleared',
    firedCount: 3,
    totalSteps: 14,
  }]);
  assert.equal(handle.cancel('again'), false);
  assert.equal(runner.getSnapshot().cancelledRuns, 1);
  assert.equal(runner.getSnapshot().completedRuns, 0);
});

test('RF-W044 runner 重入会取代旧运行且旧回调不会污染新运行', () => {
  const scheduler = createManualScheduler();
  const observed = [];
  const completed = [];
  const cancelled = [];
  let runner;
  runner = createClassicTitleAnimationRunner({
    now: () => 2000,
    schedule: scheduler.schedule,
    cancelScheduled: scheduler.cancelScheduled,
    onStep(step, context) {
      observed.push([context.runId, context.plan.name, step.step]);
      if (context.runId === 1 && step.step === 1) {
        runner.play('维奥瓦');
      }
    },
    onComplete(plan, context) {
      completed.push([context.runId, plan.name]);
    },
    onCancel(entry) {
      cancelled.push(entry);
    },
  });
  const first = runner.play('图本萨');
  assert.equal(scheduler.records.length, 14);
  scheduler.deliverHandle(1);
  assert.equal(scheduler.records.length, 28);
  assert.equal(scheduler.clearedHandles.length, 13);
  assert.deepEqual(cancelled, [{
    runId: first.runId,
    reason: 'superseded',
    firedCount: 1,
    totalSteps: 14,
  }]);
  for (const record of scheduler.records.slice(0, 14)) record.deliver();
  scheduler.deliverAll();
  assert.deepEqual(observed[0], [1, '图本萨', 1]);
  assert.equal(observed.slice(1).every((entry) => entry[0] === 2), true);
  assert.equal(observed.filter((entry) => entry[0] === 2).length, 14);
  assert.deepEqual(completed, [[2, '维奥瓦']]);
  assert.equal(runner.getSnapshot().active, false);
  assert.equal(runner.getSnapshot().cancelledRuns, 1);
  assert.equal(runner.getSnapshot().completedRuns, 1);
});

test('RF-W044 runner dispose 清理活动运行并阻止继续播放', () => {
  const scheduler = createManualScheduler();
  const runner = createClassicTitleAnimationRunner({
    now: () => 3000,
    schedule: scheduler.schedule,
    cancelScheduled: scheduler.cancelScheduled,
  });
  runner.play('图本萨');
  assert.equal(runner.dispose(), true);
  assert.equal(scheduler.clearedHandles.length, 14);
  assert.equal(runner.dispose(), false);
  assert.throws(() => runner.play('维奥瓦'), /disposed/i);
  assert.equal(runner.getSnapshot().disposed, true);
  assert.equal(runner.getSnapshot().active, false);
});

test('RF-W044 runner 调度异常会清理已注册 handle 并抛出原错误', () => {
  const scheduler = createManualScheduler();
  const errors = [];
  let scheduleCount = 0;
  const runner = createClassicTitleAnimationRunner({
    now: () => 4000,
    cancelScheduled: scheduler.cancelScheduled,
    schedule(registration, deliver) {
      scheduleCount += 1;
      if (scheduleCount === 5) throw new Error('scheduler exploded');
      return scheduler.schedule(registration, deliver);
    },
    onError(error) {
      errors.push(error.message);
    },
  });
  assert.throws(() => runner.play('图本萨'), /scheduler exploded/);
  assert.equal(scheduleCount, 5);
  assert.deepEqual(scheduler.clearedHandles, [1, 2, 3, 4]);
  assert.deepEqual(errors, ['scheduler exploded']);
  assert.equal(runner.getSnapshot().active, false);
  assert.equal(runner.getSnapshot().cancelledRuns, 1);
});

test('RF-W044 残余登记按证据闭合 R01/R03 并保留 R02/R04/R05 开放', () => {
  assert.deepEqual(
    RF_W044_RESIDUAL_SPECS.map((entry) => [
      entry.id,
      entry.status,
      entry.boundary,
    ]),
    [
      ['RF-W044-R01', 'closed', 'classicTitleAnimationWired=true'],
      ['RF-W044-R02', 'open', 'liveRuntimeObserved=false'],
      ['RF-W044-R03', 'closed', 'w043LiveSourcePinDecoupled=true'],
      ['RF-W044-R04', 'open', 'exactOriginalPixelMappingClaim=false'],
      ['RF-W044-R05', 'open', 'exactOriginalLoopCadenceObserved=false'],
    ],
  );
  assert.equal(RF_W044_RESIDUAL_SPECS[0].closedByEvidence.length, 5);
  assert.equal(RF_W044_RESIDUAL_SPECS[1].closedByEvidence.length, 0);
  assert.equal(RF_W044_RESIDUAL_SPECS[2].closedByEvidence.length, 2);
  assert.equal(RF_W044_RESIDUAL_SPECS[3].closedByEvidence.length, 0);
  assert.equal(RF_W044_RESIDUAL_SPECS[4].closedByEvidence.length, 0);
});

test('RF-W044 高优先队列执行 20ms 含边界就绪与队头单弹语义', () => {
  const timers = createFakeTimers();
  const queue = createClassicTitleHighPriorityQueue({
    capacity: 2,
    now: () => 1000,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
  });
  assert.equal(queue.getSnapshot().schema, RF_W044_HIGH_PRIORITY_QUEUE_SCHEMA);
  assert.equal(queue.getSnapshot().capacity, 2);
  assert.equal(queue.getSnapshot().readinessWindowMs, 20);
  assert.equal(queue.getSnapshot().pollIntervalMs, 20);

  const delivered = [];
  const firstHandle = queue.schedule(
    { dueAt: 1100, label: 'first' },
    () => delivered.push('first'),
  );
  assert.equal(firstHandle, 1);
  assert.equal(queue.poll(1079), null);
  const firstReady = queue.poll(1080);
  assert.equal(firstReady.handle, firstHandle);
  assert.equal(firstReady.polledAt, 1080);
  assert.equal(firstReady.dueAt, 1100);
  assert.equal(firstReady.earlyByMs, 20);
  assert.equal(delivered.length, 0);
  firstReady.deliver();
  assert.deepEqual(delivered, ['first']);
  assert.equal(queue.getSnapshot().deliveredCount, 1);
  assert.equal(queue.getSnapshot().pending, 0);

  const headOnlyQueue = createClassicTitleHighPriorityQueue({
    now: () => 1000,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
  });
  headOnlyQueue.schedule({ dueAt: 1200, label: 'head' }, () => {});
  headOnlyQueue.schedule({ dueAt: 1000, label: 'later-row' }, () => {});
  assert.equal(headOnlyQueue.poll(1080), null);
  const head = headOnlyQueue.poll(1180);
  assert.equal(head.registration.label, 'head');
  const second = headOnlyQueue.poll(1180);
  assert.equal(second.registration.label, 'later-row');
  assert.equal(headOnlyQueue.getSnapshot().deliveredCount, 2);

  const boundedQueue = createClassicTitleHighPriorityQueue({
    capacity: 2,
    now: () => 1000,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
  });
  const secondHandle = boundedQueue.schedule({ dueAt: 1100 }, () => {});
  boundedQueue.schedule({ dueAt: 1200 }, () => {});
  assert.throws(
    () => boundedQueue.schedule({ dueAt: 1300 }, () => {}),
    (error) => (
      error.code === 'RF_W044_QUEUE_CAPACITY_EXCEEDED'
      && /capacity 2/.test(error.message)
    ),
  );
  assert.equal(boundedQueue.getSnapshot().rejectedOverflowCount, 1);
  assert.equal(boundedQueue.cancelScheduled(secondHandle), true);
  assert.equal(boundedQueue.cancelScheduled(secondHandle), false);
  boundedQueue.schedule({ dueAt: 1300 }, () => {});
  assert.equal(boundedQueue.getSnapshot().pending, 2);
  assert.equal(boundedQueue.clear(), 2);
  assert.equal(boundedQueue.getSnapshot().pending, 0);
  assert.equal(boundedQueue.getSnapshot().cancelledCount, 3);

  assert.throws(
    () => createClassicTitleHighPriorityQueue({
      readinessWindowMs: 19,
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn,
    }),
    /20ms/,
  );
  assert.throws(
    () => createClassicTitleHighPriorityQueue({
      capacity: RF_W044_HIGH_PRIORITY_QUEUE_CAPACITY + 1,
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn,
    }),
    /capacity/,
  );
});

test('RF-W044 DOM 控制器同步武装 14 步并按 20ms 轮询精确回放', () => {
  const dom = createFakeDom();
  const timers = createFakeTimers();
  const clock = { value: 1000 };
  const stepObservations = [];
  const completions = [];
  dom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.step, (event) => {
    stepObservations.push({
      time: clock.value,
      step: event.detail.step,
      x: event.detail.x,
      y: event.detail.y,
      thirdArgument: event.detail.thirdArgument,
      delayArgument: event.detail.delayArgument,
      registeredAt: event.detail.registeredAt,
      dueAt: event.detail.dueAt,
      domHidden: dom.root.hidden,
      domVisible: dom.classes.has('is-visible'),
      text: dom.textElement.textContent,
      styleX: dom.properties.get('--classic-title-x'),
      styleY: dom.properties.get('--classic-title-y'),
      thirdStyle: dom.properties.get('--classic-title-third-argument'),
      dataset: { ...dom.root.dataset },
    });
  });
  dom.root.addEventListener(
    RF_W044_BROWSER_EVENT_NAMES.complete,
    (event) => completions.push(event.detail),
  );
  const controller = createClassicTitleAnimationDomController({
    root: dom.root,
    textElement: dom.textElement,
    now: () => clock.value,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
  });
  const handle = controller.play('图本萨');
  assert.equal(handle.runId, 1);
  assert.equal(handle.plan.stepCount, 14);

  const armed = controller.getSnapshot();
  assert.equal(armed.schema, RF_W044_BROWSER_CONTROLLER_SCHEMA);
  assert.equal(armed.active, true);
  assert.equal(armed.scheduledRuns, 1);
  assert.equal(armed.completedRuns, 0);
  assert.equal(armed.queue.pending, 14);
  assert.equal(armed.queue.deliveredCount, 0);
  assert.equal(armed.dom.hidden, true);
  assert.equal(armed.dom.visible, false);
  assert.equal(armed.dom.text, '');
  assert.equal(armed.dom.x, '128px');
  assert.equal(armed.dom.dataset.classicTitleState, 'armed');
  assert.equal(armed.dom.dataset.classicTitleRunId, '1');
  assert.equal(armed.dom.dataset.classicTitleName, '图本萨');
  assert.equal(timers.scheduled.length, 1);
  assert.equal(timers.scheduled[0].delay, RF_W044_BROWSER_POLL_INTERVAL_MS);
  assert.equal(timers.active().length, 1);
  assert.deepEqual(
    dom.events.map((event) => event.type),
    [RF_W044_BROWSER_EVENT_NAMES.play],
  );
  assert.equal(dom.events[0].detail.pending, 14);
  assert.equal(dom.events[0].detail.totalSteps, 14);

  for (let current = 1020; current <= 6100; current += 20) {
    clock.value = current;
    timers.tickAll();
    if (completions.length > 0) break;
  }

  assert.equal(stepObservations.length, 14);
  assert.deepEqual(
    stepObservations.map((entry) => entry.step),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  );
  assert.deepEqual(
    stepObservations.map((entry) => entry.y),
    [...RF_W044_TITLE_Y_VALUES],
  );
  assert.deepEqual(
    stepObservations.map((entry) => entry.time),
    [1080, 1180, 1280, 1380, 5080, 5180, 5280, 5380, 5480, 5580, 5680, 5780, 5880, 5980],
  );
  assert.equal(stepObservations[0].time - 1000, 80);
  assert.equal(stepObservations[13].time - 1000, 4980);
  assert.equal(
    stepObservations[13].time - stepObservations[0].time,
    4900,
  );
  stepObservations.forEach((entry, index) => {
    assert.equal(entry.x, 0x80);
    assert.equal(entry.thirdArgument, 0x49);
    assert.equal(entry.delayArgument, RF_W044_TITLE_DELAY_ARGUMENTS[index]);
    assert.equal(entry.registeredAt, 1000);
    assert.equal(entry.dueAt, 1000 + RF_W044_TITLE_DELAY_ARGUMENTS[index]);
    assert.equal(entry.domHidden, false);
    assert.equal(entry.domVisible, true);
    assert.equal(entry.text, '图本萨');
    assert.equal(entry.styleX, '128px');
    assert.equal(entry.styleY, `${entry.y}px`);
    assert.equal(entry.thirdStyle, '73');
    assert.deepEqual(entry.dataset, {
      classicTitleState: 'running',
      classicTitleRunId: '1',
      classicTitleName: '图本萨',
      classicTitleStep: String(index + 1),
      classicTitleX: '128',
      classicTitleY: String(entry.y),
      classicTitleThirdArgument: '73',
      classicTitleDelayArgument: String(entry.delayArgument),
      classicTitleRegisteredAt: '1000',
      classicTitleDueAt: String(entry.dueAt),
    });
  });
  assert.equal(stepObservations[3].y, 100);

  assert.equal(completions.length, 1);
  assert.equal(completions[0].runId, 1);
  assert.equal(completions[0].name, '图本萨');
  assert.equal(completions[0].totalSteps, 14);
  assert.equal(completions[0].dom.hidden, true);
  assert.equal(completions[0].dom.text, '');
  const completed = controller.getSnapshot();
  assert.equal(completed.active, false);
  assert.equal(completed.completedRuns, 1);
  assert.equal(completed.cancelledRuns, 0);
  assert.equal(completed.lastStep, 14);
  assert.equal(completed.lastCompletedName, '图本萨');
  assert.equal(completed.queue.pending, 0);
  assert.equal(completed.queue.deliveredCount, 14);
  assert.equal(completed.queue.running, false);
  assert.equal(completed.dom.hidden, true);
  assert.equal(completed.dom.visible, false);
  assert.equal(completed.dom.text, '');
  assert.deepEqual(completed.dom.dataset, {});
  assert.equal(timers.active().length, 0);
  assert.equal(dom.root.hidden, true);
  assert.equal(dom.textElement.textContent, '');
  assert.equal(dom.properties.get('--classic-title-x'), undefined);
  assert.equal(dom.properties.get('--classic-title-y'), undefined);
  assert.equal(dom.properties.get('--classic-title-third-argument'), undefined);
});

test('RF-W044 DOM 控制器重入取消旧运行且旧步骤不再污染新标题', () => {
  const dom = createFakeDom();
  const timers = createFakeTimers();
  const clock = { value: 1000 };
  const steps = [];
  const cancels = [];
  const plays = [];
  const completes = [];
  let controller;
  let reentry = null;
  dom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.step, (event) => {
    steps.push({
      time: clock.value,
      runId: event.detail.runId,
      name: event.detail.name,
      step: event.detail.step,
      datasetRunId: dom.root.dataset.classicTitleRunId,
    });
    if (event.detail.runId === 1 && event.detail.step === 1) {
      reentry = controller.play('维奥瓦');
    }
  });
  dom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.play, (event) => {
    plays.push({ ...event.detail });
  });
  dom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.cancel, (event) => {
    cancels.push({ ...event.detail });
  });
  dom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.complete, (event) => {
    completes.push({ ...event.detail });
  });
  controller = createClassicTitleAnimationDomController({
    root: dom.root,
    textElement: dom.textElement,
    now: () => clock.value,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
  });
  const first = controller.play('图本萨');

  clock.value = 1080;
  timers.tickAll();

  assert.equal(reentry.runId, 2);
  assert.equal(first.cancel('late'), false);
  assert.deepEqual(
    steps.map((entry) => [entry.runId, entry.name, entry.step, entry.time]),
    [
      [1, '图本萨', 1, 1080],
    ],
  );
  assert.equal(cancels.length, 1);
  assert.equal(cancels[0].runId, 1);
  assert.equal(cancels[0].reason, 'superseded');
  assert.equal(cancels[0].firedCount, 1);
  assert.equal(cancels[0].dom.hidden, true);
  assert.equal(cancels[0].dom.text, '');
  assert.equal(plays.length, 2);
  assert.equal(plays[1].runId, 2);
  assert.equal(plays[1].name, '维奥瓦');
  assert.equal(plays[1].pending, 14);
  assert.equal(timers.scheduled.length, 2);
  assert.equal(timers.cleared.length, 1);
  assert.equal(timers.active().length, 1);
  assert.equal(timers.active()[0].delay, 20);
  assert.equal(controller.getSnapshot().activeRunId, 2);
  assert.equal(controller.getSnapshot().queue.pending, 14);
  assert.equal(dom.root.dataset.classicTitleRunId, '2');
  assert.equal(dom.root.dataset.classicTitleName, '维奥瓦');

  for (let current = 1100; current <= 6200; current += 20) {
    clock.value = current;
    timers.tickAll();
    if (completes.length > 0) break;
  }

  assert.equal(steps.filter((entry) => entry.runId === 1).length, 1);
  const run2Steps = steps.filter((entry) => entry.runId === 2);
  assert.equal(run2Steps.length, 14);
  assert.deepEqual(
    run2Steps.map((entry) => entry.step),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  );
  assert.equal(run2Steps.every((entry) => entry.name === '维奥瓦'), true);
  assert.equal(run2Steps.every((entry) => entry.datasetRunId === '2'), true);
  assert.equal(run2Steps[0].time, 1160);
  assert.equal(run2Steps[13].time, 6060);
  assert.deepEqual(completes.map((entry) => entry.runId), [2]);
  assert.equal(completes[0].name, '维奥瓦');
  const snapshot = controller.getSnapshot();
  assert.equal(snapshot.active, false);
  assert.equal(snapshot.completedRuns, 1);
  assert.equal(snapshot.cancelledRuns, 1);
  assert.equal(snapshot.lastCancelReason, 'superseded');
  assert.equal(snapshot.queue.pending, 0);
  assert.equal(timers.active().length, 0);
  assert.equal(dom.root.hidden, true);
  assert.equal(dom.textElement.textContent, '');
});

test('RF-W044 DOM 抑制取消会停表清空 DOM 且不泄漏迟到步骤', () => {
  const dom = createFakeDom();
  const timers = createFakeTimers();
  const clock = { value: 1000 };
  const cancels = [];
  const steps = [];
  dom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.cancel, (event) => {
    cancels.push({ ...event.detail });
  });
  dom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.step, (event) => {
    steps.push(event.detail.step);
  });
  const controller = createClassicTitleAnimationDomController({
    root: dom.root,
    textElement: dom.textElement,
    now: () => clock.value,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
  });
  controller.play('图本萨');
  clock.value = 1080;
  timers.tickAll();
  assert.deepEqual(steps, [1]);
  assert.equal(dom.root.hidden, false);
  assert.equal(dom.textElement.textContent, '图本萨');

  assert.equal(controller.cancel('zone-suppressed'), true);
  assert.equal(controller.cancel('zone-suppressed-again'), false);
  assert.equal(cancels.length, 1);
  assert.equal(cancels[0].runId, 1);
  assert.equal(cancels[0].reason, 'zone-suppressed');
  assert.equal(cancels[0].firedCount, 1);
  assert.equal(cancels[0].dom.hidden, true);
  assert.equal(cancels[0].dom.visible, false);
  assert.equal(cancels[0].dom.text, '');
  assert.deepEqual(cancels[0].dom.dataset, {});
  assert.equal(dom.root.hidden, true);
  assert.equal(dom.classes.has('is-visible'), false);
  assert.equal(dom.textElement.textContent, '');
  assert.equal(dom.properties.size, 0);
  assert.deepEqual(dom.root.dataset, {});
  assert.equal(timers.active().length, 0);
  assert.equal(timers.cleared.length, 1);
  const snapshot = controller.getSnapshot();
  assert.equal(snapshot.active, false);
  assert.equal(snapshot.cancelledRuns, 1);
  assert.equal(snapshot.completedRuns, 0);
  assert.equal(snapshot.lastCancelReason, 'zone-suppressed');
  assert.equal(snapshot.queue.pending, 0);
  assert.equal(snapshot.queue.running, false);

  for (let current = 1100; current <= 7000; current += 20) {
    clock.value = current;
    timers.tickAll();
  }
  assert.deepEqual(steps, [1]);
  assert.equal(controller.getSnapshot().queue.deliveredCount, 1);
});

test('RF-W044 DOM dispose 停表清空并永久阻止再播', () => {
  const dom = createFakeDom();
  const timers = createFakeTimers();
  const controller = createClassicTitleAnimationDomController({
    root: dom.root,
    textElement: dom.textElement,
    now: () => 1000,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
  });
  controller.play('图本萨');
  assert.equal(timers.active().length, 1);
  assert.equal(controller.dispose(), true);
  assert.equal(controller.dispose(), false);
  assert.equal(timers.active().length, 0);
  assert.equal(timers.cleared.length, 1);
  assert.equal(dom.root.hidden, true);
  assert.equal(dom.textElement.textContent, '');
  assert.deepEqual(dom.root.dataset, {});
  assert.deepEqual(dom.properties.size, 0);
  assert.equal(controller.getSnapshot().disposed, true);
  assert.equal(controller.getSnapshot().active, false);
  assert.throws(() => controller.play('维奥瓦'), /disposed/i);
  assert.equal(timers.scheduled.length, 1);
});

test('RF-W044 DOM 异常清理定时器与状态且不会重复计入失败', () => {
  const invalidDom = createFakeDom();
  const invalidTimers = createFakeTimers();
  const invalidErrors = [];
  invalidDom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.error, (event) => {
    invalidErrors.push({ ...event.detail });
  });
  const invalidController = createClassicTitleAnimationDomController({
    root: invalidDom.root,
    textElement: invalidDom.textElement,
    now: () => 1000,
    setIntervalFn: invalidTimers.setIntervalFn,
    clearIntervalFn: invalidTimers.clearIntervalFn,
  });
  assert.equal(invalidController.play(123), null);
  assert.equal(invalidErrors.length, 1);
  assert.equal(invalidErrors[0].code, null);
  assert.match(invalidErrors[0].message, /string/i);
  assert.equal(invalidController.getSnapshot().failedRuns, 1);
  assert.equal(invalidController.getSnapshot().active, false);
  assert.equal(invalidTimers.scheduled.length, 0);
  assert.equal(invalidDom.root.hidden, true);

  const dom = createFakeDom();
  const timers = createFakeTimers();
  const clock = { value: 1000 };
  const errors = [];
  const cancels = [];
  const originalSetProperty = dom.root.style.setProperty;
  let stepPropertyWrites = 0;
  dom.root.style.setProperty = (name, value) => {
    if (name === '--classic-title-x') stepPropertyWrites += 1;
    if (name === '--classic-title-y') throw new Error('DOM write exploded');
    originalSetProperty(name, value);
  };
  dom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.error, (event) => {
    errors.push({ ...event.detail });
  });
  dom.root.addEventListener(RF_W044_BROWSER_EVENT_NAMES.cancel, (event) => {
    cancels.push({ ...event.detail });
  });
  const controller = createClassicTitleAnimationDomController({
    root: dom.root,
    textElement: dom.textElement,
    now: () => clock.value,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
  });
  assert.ok(controller.play('图本萨'));
  assert.equal(stepPropertyWrites, 1);
  clock.value = 1080;
  assert.doesNotThrow(() => timers.tickAll());
  assert.equal(stepPropertyWrites, 2);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].message, 'DOM write exploded');
  assert.equal(errors[0].dom.hidden, true);
  assert.equal(errors[0].dom.text, '');
  assert.equal(cancels.length, 1);
  assert.equal(cancels[0].reason, 'scheduler-error');
  const snapshot = controller.getSnapshot();
  assert.equal(snapshot.active, false);
  assert.equal(snapshot.failedRuns, 1);
  assert.equal(snapshot.lastError.message, 'DOM write exploded');
  assert.equal(snapshot.queue.pending, 0);
  assert.equal(snapshot.queue.running, false);
  assert.equal(timers.active().length, 0);
  assert.equal(dom.root.hidden, true);
  assert.equal(dom.classes.has('is-visible'), false);
  assert.equal(dom.textElement.textContent, '');
  assert.deepEqual(dom.root.dataset, {});
  assert.equal(dom.properties.size, 0);
});

test('RF-W044 真实入口、HUD DOM 与 CSS 接线保持有界且可审计', () => {
  const repositoryRoot = path.resolve(webRoot, '..');
  const moduleText = fs.readFileSync(
    path.join(webRoot, 'public', 'rf-w044-classic-title-animation.js'),
    'utf8',
  );
  const appText = fs.readFileSync(
    path.join(webRoot, 'public', 'game-app.js'),
    'utf8',
  );
  const htmlText = fs.readFileSync(
    path.join(webRoot, 'public', 'index.html'),
    'utf8',
  );
  const cssText = fs.readFileSync(
    path.join(webRoot, 'public', 'game.css'),
    'utf8',
  );
  assert.ok(fs.statSync(repositoryRoot).isDirectory());
  assert.match(moduleText, /createClassicTitleHighPriorityQueue/);
  assert.match(moduleText, /createClassicTitleAnimationDomController/);
  assert.match(moduleText, /dueAt > current \+ readinessWindowMs/);
  assert.match(moduleText, /browserWiringApplied: true/);

  assert.match(
    appText,
    /import\s*\{\s*createClassicTitleAnimationDomController,?\s*\}\s*from\s*['"]\.\/rf-w044-classic-title-animation\.js['"]/,
  );
  assert.match(
    appText,
    /createClassicTitleAnimationDomController\(\{\s*root:\s*\$\('#classicZoneTitle'\),\s*textElement:\s*\$\('#classicZoneTitleText'\),\s*\}\)/,
  );
  assert.equal(
    (appText.match(/classicTitleController\.play\(/g) ?? []).length,
    2,
  );
  for (const reason of [
    'session-reconnect',
    'session-transition',
    'zone-suppressed',
    'cleanup-game',
    'pagehide',
  ]) {
    assert.ok(
      appText.includes(`classicTitleController.cancel('${reason}')`),
      `missing cancel reason ${reason}`,
    );
  }
  assert.ok(
    appText.includes('function resolveZoneTitleTransitionCancelReason(payload)'),
  );
  assert.ok(
    appText.includes(
      "return resolution.shouldAnnounce ? 'session-transition' : 'zone-suppressed';",
    ),
  );
  assert.match(
    appText,
    /classicTitleController\.cancel\(\s*resolveZoneTitleTransitionCancelReason\(payload\),?\s*\);/,
  );
  const startSession = appText.slice(
    appText.indexOf('async function startGameSession(payload)'),
    appText.indexOf('function announceZoneEntry(', appText.indexOf('async function startGameSession(payload)')),
  );
  const loadingHiddenIndex = startSession.indexOf("$('#gameLoading').hidden = true;");
  const announceIndex = startSession.indexOf(
    'announceZoneEntry(payload, { mode: zoneEntryMode });',
  );
  assert.ok(loadingHiddenIndex > 0);
  assert.ok(
    announceIndex > loadingHiddenIndex,
    'zone title must start only after loading is hidden',
  );

  const htmlRoot = htmlText.indexOf('id="classicZoneTitle"');
  assert.ok(htmlRoot > 0);
  assert.ok(htmlText.indexOf('class="classic-zone-title"', htmlRoot) > htmlRoot);
  assert.ok(htmlText.indexOf('id="classicZoneTitleText"', htmlRoot) > htmlRoot);
  assert.ok(htmlText.indexOf('aria-hidden="true"', htmlRoot) > htmlRoot);
  assert.ok(htmlText.indexOf('hidden', htmlRoot) > htmlRoot);

  for (const marker of [
    '.classic-zone-title {',
    '--classic-title-x: 128px;',
    '--classic-title-y: 0px;',
    'width: calc(100% - 128px);',
    'height: 100px;',
    'overflow: hidden;',
    'left: var(--classic-title-x);',
    'bottom: calc(100% - var(--classic-title-y));',
    'color: #00c800;',
    'font-family: Arial, Helvetica, sans-serif;',
    'font-size: 20px;',
    'font-weight: 700;',
    'line-height: 20px;',
  ]) {
    assert.ok(cssText.includes(marker), `missing CSS marker ${marker}`);
  }
  assert.equal(
    RF_W044_SCHEDULER_CONTRACT.browserPollingWindowApplied,
    true,
  );
  assert.equal(
    RF_W044_SCHEDULER_CONTRACT.exactOriginalLoopCadenceObserved,
    false,
  );
  assert.equal(RF_W044_RESIDUAL_SPECS[1].status, 'open');
  assert.equal(RF_W044_RESIDUAL_SPECS[3].status, 'open');
  assert.equal(RF_W044_RESIDUAL_SPECS[4].status, 'open');
});
