import assert from 'node:assert/strict';
import test from 'node:test';

import {
  RF_W044_ASSERTION_NAMES,
  RF_W044_RESIDUAL_SPECS,
  RF_W044_SCHEDULER_CONTRACT,
  RF_W044_TITLE_DELAY_ARGUMENTS,
  RF_W044_TITLE_STEPS,
  RF_W044_TITLE_STYLE,
  RF_W044_TITLE_Y_VALUES,
  assertClassicTitleAnimationInvariants,
  createClassicTitleAnimationPlan,
  createClassicTitleAnimationRegistrations,
  createClassicTitleAnimationRunner,
} from '../public/rf-w044-classic-title-animation.js';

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
  assert.equal(assertClassicTitleAnimationInvariants(), true);
  assert.equal(Object.isFrozen(RF_W044_ASSERTION_NAMES), true);
});

test('RF-W044 计划仅接受字符串名称并拒绝伪称浏览器接线', () => {
  const plan = createClassicTitleAnimationPlan('图本萨');
  assert.equal(plan.schema, 'gayax-rf-w044-classic-title-animation-plan-v1');
  assert.equal(plan.name, '图本萨');
  assert.equal(plan.stepCount, 14);
  assert.equal(plan.browserWiringApplied, false);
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

test('RF-W044 残余登记保持浏览器接线、实时证据与 W043 pin 解耦开放', () => {
  assert.deepEqual(
    RF_W044_RESIDUAL_SPECS.map((entry) => [
      entry.id,
      entry.status,
      entry.boundary,
    ]),
    [
      ['RF-W044-R01', 'open', 'classicTitleAnimationWired=false'],
      ['RF-W044-R02', 'open', 'liveRuntimeObserved=false'],
      ['RF-W044-R03', 'open', 'w043LiveSourcePinDecoupled=false'],
    ],
  );
});
