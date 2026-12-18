import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildDeterministicCalibration,
  buildSourceEvidence,
} from '../scripts/verify-rf-w017-movement-calibration.mjs';

const source = buildSourceEvidence();
const calibration = buildDeterministicCalibration();

test('RF-W017 原版证据身份、HP 表与漏脉冲调度公式可复核', () => {
  if (source.originalInputs.zoned.exists) {
    assert.equal(
      source.originalInputs.zoned.sha256,
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
    );
    assert.equal(
      source.missedPulse.function.sha256,
      'c2029b1438730023c44707ed5f199306c55b9f32465e8236109db13598a37b26',
    );
    assert.deepEqual(source.missedPulse.caller.callSites, ['0x0805f88c']);
    assert.equal(source.missedPulse.globals.pulse.address, '0x081673b0');
    assert.equal(source.missedPulse.globals.missedPulses.address, '0x081673b4');
    assert.deepEqual(source.missedPulse.verifiedAddresses, {
      pulseAddressImmediate: '0x0805ed89',
      signedDivideBy10Magic: '0x0805ed90',
      signedDivideBy100000Magic: '0x0805ee38',
      missedPulsesAddressImmediate: '0x0805f897',
    });
    assert.match(
      source.missedPulse.semantics.join(' '),
      /no 500ms cap/u,
    );
  }
  if (source.originalInputs.hpRunSpeed.exists) {
    assert.equal(source.originalInputs.hpRunSpeed.sha256, '6aa1208e5ff81d5863f1e8daf26f3da02105b690350dc1907178b78596336b03');
    assert.equal(source.originalHpTable.rowCount, 100);
    assert.equal(source.originalHpTable.matchesWebTables, true);
    assert.deepEqual(source.originalHpTable.pcRanges.map((entry) => entry.value[0]), [50, 70, 84, 100]);
    assert.deepEqual(source.originalHpTable.npcRanges.map((entry) => entry.value[0]), [30, 50, 70, 83, 100]);
  }
  assert.equal(source.originalFormula.displacementPerSecond, '200 * (effectiveMoveSpeed / 100) / 20 = 0.1 * effectiveMoveSpeed');
});

test('RF-W017 服务端权威位移覆盖 100、120、贫血、超重、夹取与固定 NPC', () => {
  const byId = Object.fromEntries(
    calibration.serverAuthority.pcRuntimeCases.map((entry) => [entry.id, entry]),
  );
  assert.equal(byId.pc_full_hp_base100.displacement, 10);
  assert.equal(byId.pc_speed_mod_plus20.displacement, 12);
  assert.equal(byId.pc_hp_25_percent.displacement, 8.4);
  assert.equal(byId.pc_hp_5_percent.displacement, 5);
  assert.equal(byId.pc_overweight_125_100.displacement, 7.5);
  assert.equal(byId.pc_overweight_150_100.displacement, 5);
  assert.equal(byId.pc_additive_combo.displacement, 2);
  assert.equal(byId.pc_overspeed_clamp.displacement, 25.5);
  assert.equal(byId.pc_negative_clamp.displacement, 0);

  const npc = Object.fromEntries(
    calibration.serverAuthority.npcProfileVectors.map((entry) => [entry.id, entry]),
  );
  assert.equal(npc.npc_wounded_hp10.actual.worldUnitsPerSecond, 3);
  assert.equal(npc.npc_wounded_hp25.actual.worldUnitsPerSecond, 9);
  assert.equal(npc.npc_fixed_type.actual.rawModSpeed, -9873);
  assert.equal(npc.npc_fixed_type.actual.effectiveMoveSpeed, 0);
  assert.equal(npc.npc_statue_type.actual.rawModSpeed, -20000);
  assert.equal(npc.npc_statue_type.actual.effectiveMoveSpeed, 0);
});

test('RF-W017 服务端固定子步在 500ms 内无漂移，长停顿按配置丢步', () => {
  const byId = Object.fromEntries(
    calibration.scheduler.map((entry) => [entry.id, entry]),
  );
  assert.equal(byId.regular_20hz.displacement, 10);
  assert.equal(byId.regular_20hz.scheduler.droppedMs, 0);
  assert.equal(byId.jitter_within_catchup_window.measuredAverageSpeedOverElapsed, 10);
  assert.equal(byId.jitter_within_catchup_window.scheduler.droppedMs, 0);
  assert.equal(byId.single_350ms_stall.displacement, 10);
  assert.equal(byId.single_350ms_stall.scheduler.droppedMs, 0);
  assert.equal(byId.single_500ms_stall.displacement, 10);
  assert.equal(byId.single_500ms_stall.scheduler.droppedMs, 0);
  assert.equal(byId.single_1000ms_stall.displacement, 5);
  assert.equal(byId.single_1000ms_stall.scheduler.droppedMs, 500);
  assert.equal(byId.single_2000ms_stall.displacement, 5);
  assert.equal(byId.single_2000ms_stall.scheduler.droppedMs, 1_500);
});

test('RF-W017 客户端预测 60/120/144Hz 零延迟一致，并记录延迟与卡帧边界', () => {
  const zeroLatency = calibration.prediction.latencyMatrix.filter(
    (entry) => entry.roundTripLatencyMs === 0,
  );
  assert.deepEqual(
    zeroLatency.map((entry) => entry.frameRate),
    [60, 120, 144],
  );
  const zeroSpeeds = zeroLatency.map((entry) => entry.averagePredictedSpeed);
  assert.ok(Math.max(...zeroSpeeds) - Math.min(...zeroSpeeds) < 0.04);
  assert.ok(zeroSpeeds.every((speed) => Math.abs(speed - 10) < 0.05));

  const highLatency = calibration.prediction.latencyMatrix.filter(
    (entry) => entry.roundTripLatencyMs === 200,
  );
  assert.equal(highLatency.length, 3);
  assert.ok(highLatency.every((entry) => entry.averagePredictedSpeed < 9.9));
  assert.ok(highLatency.every((entry) => entry.steadyPredictedSpeed < 9.95));
  assert.ok(highLatency.every((entry) => entry.averagePredictedSpeed > 9.6));

  const gaps = Object.fromEntries(
    calibration.prediction.longGapCases.map((entry) => [entry.id, entry]),
  );
  assert.equal(gaps.gap_100ms.predictedStepDistance, 1);
  assert.equal(gaps.gap_250ms.predictedStepDistance, 2.5);
  assert.equal(gaps.gap_300ms.predictedStepDistance, 2.5);
  assert.equal(gaps.gap_300ms.deficit, 0.5);
  assert.equal(gaps.gap_1000ms.deficit, 7.5);
  assert.equal(calibration.prediction.maxStepSeconds, 0.25);

  assert.equal(calibration.prediction.snapshotLossCases.length, 3);
  assert.ok(calibration.prediction.snapshotLossCases.every(
    (entry) => entry.averagePredictedSpeed > 9.8
      && entry.effectiveSnapshotDropRatio === 0.02,
  ));
  assert.equal(calibration.prediction.snapshotLossComparison.length, 3);
  assert.ok(calibration.prediction.snapshotLossComparison.every((entry) => (
    entry.baseline.durationMs === entry.withLoss.durationMs
    && entry.baseline.roundTripLatencyMs === entry.withLoss.roundTripLatencyMs
    && Math.abs(entry.delta.averagePredictedSpeed) < 0.25
  )));
});

test('RF-W017 视觉阻尼与相机不产生持续减速或永久位置缺失', () => {
  for (const entry of calibration.visualCamera.cases) {
    assert.ok(Math.abs(entry.maxVisualLag - 1) < 0.01);
    assert.ok(Math.abs(entry.maxCameraLag - 1.1111) < 0.01);
    assert.equal(entry.finalVisualX, 50);
    assert.equal(entry.finalCameraX, 50);
    assert.ok(entry.visualSettleAfterReleaseMs < 400);
    assert.ok(entry.cameraSettleAfterReleaseMs < 400);
  }
});

test('RF-W017 40/s 移动输入限流可让拖动相机期间的服务端方向滞后', () => {
  const caseResult = calibration.inputRateLimit;
  assert.equal(caseResult.requestCount, 45);
  assert.equal(caseResult.acceptedCount, 40);
  assert.equal(caseResult.rateLimitedCount, 5);
  assert.equal(caseResult.firstRejectedSeq, 41);
  assert.deepEqual(caseResult.finalRequestedVector, { dx: 0, dy: 1 });
  assert.deepEqual(caseResult.serverRetainedVector, { dx: 1, dy: 0 });
});
