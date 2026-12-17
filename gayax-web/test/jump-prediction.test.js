import test from 'node:test';
import assert from 'node:assert/strict';

import {
  JUMP_PREDICTION_DEFAULT_RULES,
  beginJumpPrediction,
  canStartJumpPrediction,
  createJumpPredictionState,
  evaluateJumpTrajectory,
  expireJumpPrediction,
  normalizeJumpRules,
  reconcileJumpAck,
  reconcileJumpSnapshot,
  rejectJumpPrediction,
  stepJumpPrediction,
} from '../public/jump-prediction.js';

function near(actual, expected, tolerance = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

test('jump rules default to the original-client RR-W006D contract', () => {
  const rules = normalizeJumpRules({});
  assert.equal(rules.source, 'original-client-rr-w006d');
  assert.equal(rules.units, 'world-units');
  assert.equal(rules.initialSpeed, 25);
  assert.equal(rules.gravity, 49);
  assert.equal(rules.landingCooldownMs, 100);
  assert.equal(rules.groundSnapDistance, 1.2);
  assert.equal(rules.terrainFallback, 0);
  assert.equal(rules.airControl, 'same-as-ground');
  assert.deepEqual(normalizeJumpRules(null), JUMP_PREDICTION_DEFAULT_RULES);
});

test('analytic jump trajectory matches 50ms server integration and is frame-rate independent', () => {
  const rules = JUMP_PREDICTION_DEFAULT_RULES;
  let serverZ = 0;
  let serverVz = rules.initialSpeed;
  for (let step = 0; step < 4; step += 1) {
    serverZ += serverVz * 0.05 - 0.5 * rules.gravity * 0.05 * 0.05;
    serverVz -= rules.gravity * 0.05;
  }
  const atSixtyHz = evaluateJumpTrajectory({
    startZ: 0,
    startVz: rules.initialSpeed,
    gravity: rules.gravity,
    startedAt: 0,
    timestamp: 200,
  });
  assert.ok(Math.abs(atSixtyHz.z - serverZ) < 1e-9);
  near(atSixtyHz.vz, serverVz);

  for (const frameRate of [30, 60, 144]) {
    const state = createJumpPredictionState({ z: 12, at: 0, rules });
    beginJumpPrediction(state, {
      seq: 1,
      timestamp: 0,
      z: 12,
      groundZ: 12,
    });
    const frameMs = 1000 / frameRate;
    let timestamp = 0;
    while (timestamp < 350) {
      timestamp += frameMs;
      stepJumpPrediction(state, { timestamp, groundZ: 12 });
    }
    const expected = evaluateJumpTrajectory({
      startZ: 12,
      startVz: rules.initialSpeed,
      gravity: rules.gravity,
      startedAt: 0,
      timestamp,
    });
    near(state.z, expected.z, 1e-6);
    near(state.vz, expected.vz, 1e-6);
  }
});

test('local jump prediction starts immediately, lands on terrain and enforces cooldown', () => {
  const state = createJumpPredictionState({ z: 18, at: 1000 });
  assert.equal(canStartJumpPrediction(state, 1000), true);
  const started = beginJumpPrediction(state, {
    seq: 1,
    timestamp: 1000,
    z: 18,
    groundZ: 18,
  });
  assert.equal(started.started, true);
  assert.equal(state.grounded, false);
  assert.equal(state.vz, 25);
  assert.equal(state.pendingSeq, 1);
  assert.equal(canStartJumpPrediction(state, 1016), false);

  reconcileJumpAck(state, {
    jumpSeq: 1,
    accepted: true,
    z: 18,
    vz: 25,
    grounded: false,
    timestamp: 1040,
  });
  stepJumpPrediction(state, { timestamp: 1100, groundZ: 18 });
  near(state.z, 18 + 2.5 - 0.245);
  near(state.vz, 20.1);
  assert.equal(state.visualZ, state.z);

  const rules = JUMP_PREDICTION_DEFAULT_RULES;
  const landedAt = 1000 + Math.ceil(
    2 * rules.initialSpeed / rules.gravity * 1000,
  );
  const landing = stepJumpPrediction(state, { timestamp: landedAt, groundZ: 18 });
  assert.equal(landing.landed, true);
  assert.equal(state.grounded, true);
  assert.equal(state.z, 18);
  assert.equal(state.vz, 0);
  assert.equal(canStartJumpPrediction(state, landedAt + 99), false);
  assert.equal(canStartJumpPrediction(state, landedAt + 100), true);
});

test('grounded prediction follows steep terrain without entering fake free fall', () => {
  const state = createJumpPredictionState({ z: 10, at: 1_000 });
  const followed = stepJumpPrediction(state, {
    timestamp: 1_016,
    groundZ: 14,
  });
  assert.equal(followed.grounded, true);
  assert.equal(followed.z, 14);
  assert.equal(state.z, 14);
  assert.equal(state.vz, 0);
  assert.equal(state.lastGroundZ, 14);

  const descended = stepJumpPrediction(state, {
    timestamp: 1_032,
    groundZ: -20,
  });
  assert.equal(descended.grounded, true);
  assert.equal(state.grounded, true);
  assert.equal(descended.z, -20);
  assert.equal(state.z, -20);
  assert.equal(state.vz, 0);
  assert.equal(state.source, 'grounded');
});

test('ack confirms the pending sequence without duplicating or cancelling a local jump', () => {
  const state = createJumpPredictionState({ z: 0, at: 100 });
  beginJumpPrediction(state, { seq: 2, timestamp: 100, z: 0, groundZ: 0 });
  stepJumpPrediction(state, { timestamp: 150, groundZ: 0 });
  const beforeAck = state.z;
  const ack = reconcileJumpAck(state, {
    jumpSeq: 2,
    accepted: true,
    z: 0,
    vz: 25,
    grounded: false,
    timestamp: 160,
  });
  assert.equal(ack.accepted, true);
  assert.equal(ack.realigned, false);
  assert.equal(state.pendingSeq, null);
  assert.equal(state.confirmedSeq, 2);
  assert.equal(state.ackLatencyMs, 60);
  near(state.z, beforeAck);
});

test('ack mismatch realigns to authoritative z/vz and stale snapshots cannot cancel pending', () => {
  const state = createJumpPredictionState({ z: 0, at: 100 });
  beginJumpPrediction(state, { seq: 3, timestamp: 100, z: 0, groundZ: 0 });
  stepJumpPrediction(state, { timestamp: 140, groundZ: 0 });
  const pendingZ = state.z;

  const ignored = reconcileJumpSnapshot(state, {
    jumpSeq: 2,
    z: 0,
    vz: 0,
    grounded: true,
    timestamp: 145,
  });
  assert.equal(ignored.ignored, true);
  assert.equal(ignored.reason, 'awaiting-pending-ack');
  assert.equal(state.pendingSeq, 3);
  assert.equal(state.grounded, false);
  near(state.z, pendingZ);

  const realigned = reconcileJumpAck(state, {
    jumpSeq: 3,
    accepted: true,
    z: 2.4,
    vz: 8,
    grounded: false,
    timestamp: 170,
  });
  assert.equal(realigned.realigned, true);
  assert.equal(state.startZ, 2.4);
  assert.equal(state.startVz, 8);
  assert.equal(state.z, 2.4);
  assert.equal(state.vz, 8);
  assert.equal(state.pendingSeq, null);
});

test('airborne snapshot becomes passive extrapolation and grounded snapshot snaps to ground', () => {
  const state = createJumpPredictionState({ z: 0, at: 0 });
  const air = reconcileJumpSnapshot(state, {
    jumpSeq: 4,
    z: 2,
    vz: 10,
    grounded: false,
    timestamp: 500,
  });
  assert.equal(air.accepted, true);
  assert.equal(air.realigned, true);
  assert.equal(state.grounded, false);
  assert.equal(state.startZ, 2);
  assert.equal(state.startVz, 10);
  assert.equal(state.confirmedSeq, 4);

  stepJumpPrediction(state, { timestamp: 550, groundZ: 0 });
  near(
    state.z,
    2 + 10 * 0.05 - 0.5 * JUMP_PREDICTION_DEFAULT_RULES.gravity * 0.05 ** 2,
  );
  const landing = reconcileJumpSnapshot(state, {
    jumpSeq: 4,
    z: 0.5,
    vz: 0,
    grounded: true,
    timestamp: 900,
  });
  assert.equal(landing.landed, true);
  assert.equal(state.grounded, true);
  assert.equal(state.z, 0.5);
  assert.equal(state.visualZ, 0.5);
  assert.equal(state.visualOffset, 0);
});

test('late start ack cannot relaunch a jump already confirmed as landed by a snapshot', () => {
  const state = createJumpPredictionState({ z: 0, at: 0 });
  beginJumpPrediction(state, { seq: 6, timestamp: 0, z: 0, groundZ: 0 });
  const landing = reconcileJumpSnapshot(state, {
    jumpSeq: 6,
    z: 0,
    vz: 0,
    grounded: true,
    timestamp: 900,
  });
  assert.equal(landing.landed, true);
  const ack = reconcileJumpAck(state, {
    jumpSeq: 6,
    accepted: true,
    z: 0,
    vz: 25,
    grounded: false,
    timestamp: 950,
  });
  assert.equal(ack.accepted, true);
  assert.equal(ack.grounded, true);
  assert.equal(state.grounded, true);
  assert.equal(state.z, 0);
});

test('late start ack cannot overwrite a newer airborne snapshot for the same sequence', () => {
  const state = createJumpPredictionState({ z: 0, at: 0 });
  beginJumpPrediction(state, { seq: 6, timestamp: 0, z: 0, groundZ: 0 });
  stepJumpPrediction(state, { timestamp: 500, groundZ: 0 });
  near(state.z, 6.375);
  const snapshot = reconcileJumpSnapshot(state, {
    jumpSeq: 6,
    z: 2.4,
    vz: 8,
    grounded: false,
    timestamp: 500,
  });
  assert.equal(snapshot.ignored, false);
  const ack = reconcileJumpAck(state, {
    jumpSeq: 6,
    accepted: true,
    z: 0,
    vz: 25,
    grounded: false,
    timestamp: 550,
  });
  assert.equal(ack.ignored, true);
  assert.equal(ack.reason, 'already-confirmed-seq');
  assert.equal(ack.grounded, false);
  assert.equal(state.confirmedSeq, 6);
  assert.equal(state.startZ, 0);
  assert.equal(state.startVz, 25);
  near(state.z, 6.375);
  near(state.vz, 0.5);
});

test('stale rejection cannot cancel a newer pending jump or an already confirmed jump', () => {
  const state = createJumpPredictionState({ z: 0, at: 0 });
  beginJumpPrediction(state, { seq: 2, timestamp: 0, z: 0, groundZ: 0 });
  reconcileJumpAck(state, {
    jumpSeq: 2,
    accepted: true,
    z: 0,
    vz: 25,
    grounded: false,
    timestamp: 40,
  });
  stepJumpPrediction(state, { timestamp: 1_200, groundZ: 0 });
  beginJumpPrediction(state, { seq: 3, timestamp: 1_400, z: 0, groundZ: 0 });
  const staleRejection = reconcileJumpAck(state, {
    jumpSeq: 2,
    accepted: false,
    timestamp: 1_420,
  });
  assert.equal(staleRejection.ignored, true);
  assert.equal(state.pendingSeq, 3);
  assert.equal(state.grounded, false);
});

test('rejection, accepted=false and timeout restore authoritative ground without confirming sequence', () => {
  const rejectedState = createJumpPredictionState({ z: 14, at: 0 });
  beginJumpPrediction(rejectedState, { seq: 1, timestamp: 0, z: 14, groundZ: 14 });
  stepJumpPrediction(rejectedState, { timestamp: 80, groundZ: 14 });
  const rejected = rejectJumpPrediction(rejectedState, {
    timestamp: 90,
    z: 14,
    vz: 0,
    grounded: true,
  });
  assert.equal(rejected.rejected, true);
  assert.equal(rejectedState.pendingSeq, null);
  assert.equal(rejectedState.confirmedSeq, 0);
  assert.equal(rejectedState.grounded, true);
  assert.equal(rejectedState.z, 14);
  assert.equal(rejectedState.visualZ, 14);

  const deniedState = createJumpPredictionState({ z: 0, at: 0 });
  beginJumpPrediction(deniedState, { seq: 5, timestamp: 0, z: 0, groundZ: 0 });
  const denied = reconcileJumpAck(deniedState, {
    jumpSeq: 5,
    accepted: false,
    timestamp: 25,
  });
  assert.equal(denied.accepted, false);
  assert.equal(denied.rejected, true);
  assert.equal(deniedState.pendingSeq, null);

  const expiredState = createJumpPredictionState({ z: 3, at: 0 });
  beginJumpPrediction(expiredState, { seq: 1, timestamp: 0, z: 3, groundZ: 3 });
  stepJumpPrediction(expiredState, { timestamp: 100, groundZ: 3 });
  assert.equal(expireJumpPrediction(expiredState, { timestamp: 1000 }), false);
  assert.equal(expireJumpPrediction(expiredState, { timestamp: 1900 }), true);
  assert.equal(expiredState.pendingSeq, null);
  assert.equal(expiredState.grounded, true);
  assert.equal(expiredState.z, 3);
});

test('stale or duplicate snapshot ticks cannot pull an airborne prediction back to old ground', () => {
  const state = createJumpPredictionState({ z: 0, at: 1_000 });
  beginJumpPrediction(state, {
    seq: 1,
    timestamp: 1_000,
    z: 0,
    groundZ: 0,
  });
  stepJumpPrediction(state, { timestamp: 1_500, groundZ: 0 });
  near(state.z, 6.375);

  const accepted = reconcileJumpSnapshot(state, {
    jumpSeq: 1,
    z: 2.4,
    vz: 8,
    grounded: false,
    timestamp: 1_500,
    tick: 20,
  });
  assert.equal(accepted.accepted, true);
  assert.equal(accepted.realigned, false);
  assert.equal(state.authorityTick, 20);
  near(state.z, 6.375);

  for (const staleTick of [19, 20]) {
    const stale = reconcileJumpSnapshot(state, {
      jumpSeq: 1,
      z: 0,
      vz: 0,
      grounded: true,
      timestamp: 1_516,
      tick: staleTick,
    });
    assert.equal(stale.ignored, true);
    assert.equal(stale.reason, 'stale-authority-tick');
    assert.equal(state.grounded, false);
    assert.equal(state.authorityTick, 20);
  }
  stepJumpPrediction(state, { timestamp: 1_550, groundZ: 0 });
  near(state.z, 6.33875, 1e-6);
  assert.ok(Math.abs(state.vz - (25 - 49 * 0.55)) < 1e-9);
});

test('jittered delayed airborne snapshots preserve one continuous g=49 trajectory', () => {
  const rules = JUMP_PREDICTION_DEFAULT_RULES;
  const state = createJumpPredictionState({ z: 100, at: 1_000 });
  const first = reconcileJumpSnapshot(state, {
    jumpSeq: 0,
    z: 100,
    vz: 0,
    grounded: false,
    timestamp: 1_000,
    tick: 10,
  });
  assert.equal(first.realigned, true);
  const startedAt = state.startedAt;
  const startZ = state.startZ;
  const startVz = state.startVz;

  let previousAt = 1_000;
  let previousVz = 0;
  const arrivals = [1_023, 1_087, 1_172, 1_190, 1_324, 1_401, 1_516, 1_583];
  arrivals.forEach((arrival, index) => {
    const serverElapsed = Math.max(0, (arrival - 80 - 1_000) / 1000);
    const authoritativeZ = 100 - 0.5 * rules.gravity * serverElapsed ** 2;
    const authoritativeVz = -rules.gravity * serverElapsed;
    const result = reconcileJumpSnapshot(state, {
      jumpSeq: 0,
      z: authoritativeZ,
      vz: authoritativeVz,
      grounded: false,
      timestamp: arrival,
      tick: 10 + index + 1,
    });
    assert.equal(result.ignored, false);
    assert.equal(result.realigned, false);
    stepJumpPrediction(state, { timestamp: arrival, groundZ: -1_000 });
    const elapsed = (arrival - 1_000) / 1000;
    near(state.z, 100 - 0.5 * rules.gravity * elapsed ** 2, 1e-6);
    near(state.vz, -rules.gravity * elapsed, 1e-6);
    near(
      (state.vz - previousVz) / ((arrival - previousAt) / 1000),
      -rules.gravity,
      1e-6,
    );
    assert.equal(state.startedAt, startedAt);
    assert.equal(state.startZ, startZ);
    assert.equal(state.startVz, startVz);
    assert.ok(Math.abs(state.visualOffset) < 1e-6);
    previousAt = arrival;
    previousVz = state.vz;
  });
});

test('fixed ground heights +12, +40 and Zone 299 cliff use exact g=49 descent', () => {
  const rules = JUMP_PREDICTION_DEFAULT_RULES;
  const dt = 1 / 120;
  for (const groundZ of [12, 40]) {
    const state = createJumpPredictionState({ z: groundZ, at: 0 });
    beginJumpPrediction(state, {
      seq: 1,
      timestamp: 0,
      z: groundZ,
      groundZ,
    });
    let airborne = false;
    let landedAt = null;
    let previousVz = state.vz;
    for (let step = 1; step <= 140; step += 1) {
      const timestamp = step * dt * 1000;
      const result = stepJumpPrediction(state, { timestamp, groundZ });
      if (!result.grounded) {
        airborne = true;
        near(result.vz, 25 - rules.gravity * step * dt, 1e-6);
        near(previousVz - result.vz, rules.gravity * dt, 1e-6);
      }
      if (airborne && result.landed) {
        landedAt = step * dt;
        break;
      }
      previousVz = result.vz;
    }
    assert.ok(airborne);
    assert.ok(landedAt !== null);
    near(landedAt, 50 / 49, dt + 1e-6);
    assert.equal(state.grounded, true);
    assert.equal(state.z, groundZ);
    assert.equal(state.vz, 0);
  }

  const cliff = {
    startZ: 431.8497756066661,
    groundZ: 259.48005719491755,
  };
  const state = createJumpPredictionState({ z: cliff.startZ, at: 1_000 });
  reconcileJumpSnapshot(state, {
    jumpSeq: 0,
    z: cliff.startZ,
    vz: 0,
    grounded: false,
    timestamp: 1_000,
    tick: 1,
  });
  let landedAt = null;
  let previousVz = 0;
  for (let step = 1; step <= 400; step += 1) {
    const timestamp = 1_000 + step * dt * 1000;
    const result = stepJumpPrediction(state, {
      timestamp,
      groundZ: cliff.groundZ,
    });
    if (!result.grounded) {
      near(
        (result.vz - previousVz) / dt,
        -rules.gravity,
        1e-5,
      );
      previousVz = result.vz;
    }
    if (result.landed) {
      landedAt = step * dt;
      break;
    }
  }
  const expectedSeconds = Math.sqrt(
    2 * (cliff.startZ - cliff.groundZ) / rules.gravity,
  );
  assert.ok(landedAt !== null);
  near(landedAt, expectedSeconds, dt + 1e-6);
  assert.equal(state.grounded, true);
  assert.equal(state.z, cliff.groundZ);
  assert.equal(state.vz, 0);
});

test('RR-W006F airborne prediction lands only when current support exceeds predictedZ', () => {
  const predictedZ = evaluateJumpTrajectory({
    startZ: 0,
    startVz: 25,
    gravity: 49,
    startedAt: 0,
    timestamp: 50,
  }).z;
  const predictedVz = 25 - 49 * 0.05;
  const vectors = [
    { supportY: 0.001, landed: false },
    { supportY: 0.4, landed: false },
    { supportY: 1, landed: false },
    { supportY: 1.188, landed: false },
    { supportY: predictedZ, landed: false },
    { supportY: predictedZ + 1e-6, landed: true },
    { supportY: 2, landed: true },
    { supportY: 4, landed: true },
  ];

  for (const { supportY, landed } of vectors) {
    const state = createJumpPredictionState({ z: 0, at: 0 });
    const started = beginJumpPrediction(state, {
      seq: 1,
      timestamp: 0,
      z: 0,
      groundZ: 0,
    });
    assert.equal(started.started, true);
    const result = stepJumpPrediction(state, {
      timestamp: 50,
      groundZ: supportY,
    });
    assert.equal(result.landed, landed);
    assert.equal(result.grounded, landed);
    assert.equal(state.lastGroundZ, supportY);
    if (landed) {
      assert.equal(result.z, supportY);
      assert.equal(result.vz, 0);
    } else {
      near(result.z, predictedZ);
      near(result.vz, predictedVz);
    }
  }
});

test('RR-W006F authoritative realignment uses current support terrain', () => {
  const state = createJumpPredictionState({ z: 100, at: 1_000 });
  beginJumpPrediction(state, {
    seq: 1,
    timestamp: 1_000,
    z: 100,
    groundZ: 100,
  });
  stepJumpPrediction(state, { timestamp: 1_100, groundZ: 100 });
  const realigned = reconcileJumpAck(state, {
    jumpSeq: 1,
    accepted: true,
    z: 80,
    vz: 25,
    grounded: false,
    timestamp: 1_100,
  });
  assert.equal(realigned.realigned, true);
  assert.equal(state.z, 80);
  assert.equal(state.lastGroundZ, 80);

  const first = stepJumpPrediction(state, {
    timestamp: 1_116,
    groundZ: 95,
  });
  assert.equal(first.landed, true);
  assert.equal(first.grounded, true);
  assert.equal(first.z, 95);
  assert.equal(state.vz, 0);
  assert.equal(state.lastGroundZ, 95);
});
