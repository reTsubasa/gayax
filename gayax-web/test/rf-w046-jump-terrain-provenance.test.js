import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W045_REQUIRED_SUPPORT_FIELDS,
  TerrainGroundProvenanceError,
  canonicalJson,
} from '../public/rf-w045-terrain-zero-provenance-contract.js';
import {
  RF_W046_HELPER_SCHEMA,
  RF_W046_WORK_ITEM,
  isAuthoritativeJumpTerrainZero,
  isJumpGroundAuthoritative,
  jumpGroundProvenanceSummary,
  normalizeJumpGroundProvenance,
  resolveJumpGroundValue,
  validateJumpGroundProvenance,
} from '../public/rf-w046-jump-terrain-provenance.js';
import {
  JUMP_PREDICTION_DEFAULT_RULES,
  beginJumpPrediction,
  createJumpPredictionState,
  stepJumpPrediction,
} from '../public/jump-prediction.js';
import {
  createPredictionState,
  resolveBaseOnlyCode2Support,
  stepPrediction,
} from '../public/predicted-movement.js';
import {
  JUMP_PHYSICS_DEFAULTS,
  WORLD_JUMP_GRAVITY,
  WORLD_JUMP_INITIAL_SPEED_AT_100,
  initializeJumpState,
  resolveJumpPhysics,
  resolveJumpTerrainSupportProvenance,
  startJumpState,
  stepJumpState,
} from '../src/jump-physics.js';
import { publicTerrainSupport } from '../src/realtime.js';
import { getTerrain } from '../src/terrain.js';
import {
  getTerrainHeightSampler,
  resolveTerrainBaseOnlyCode2SupportState,
} from '../src/terrain-height.js';
import {
  RF_W046_ASSERTION_NAMES,
  RF_W046_OUTPUT_DIRECTORY_RELATIVE,
  RF_W046_RESIDUAL_SPECS,
  RF_W046_VERIFIER_ARTIFACT_NAMES,
  createRfW046Bundle,
  verifyRfW046BundleIntegrity,
  verifyRfW046OutputDirectory,
  writeRfW046Artifacts,
  runRfW046VerifierCli,
} from '../scripts/verify-rf-w046-jump-terrain-provenance.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(webRoot, '..');
const bundle = createRfW046Bundle();

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function tempDirectory(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function fixture(fixtureId) {
  const entry = bundle.matrix.fixtures.find(
    (candidate) => candidate.fixtureId === fixtureId,
  );
  assert.ok(entry, `missing matrix fixture: ${fixtureId}`);
  return entry.record;
}

function rawServerSupport({
  zoneId,
  x,
  y,
  z,
  fallbackGround = 0,
}) {
  return resolveTerrainBaseOnlyCode2SupportState({
    terrain: getTerrain(zoneId),
    zoneId,
    xClient: x * 20,
    yClient: y * 20,
    zClient: z * 20,
    radius: 180,
    mode: 1,
    fallbackGround,
  });
}

function rawClientSupport({
  zoneId,
  x,
  y,
  z,
  fallbackGround = 0,
}) {
  const terrain = getTerrain(zoneId);
  const baseHeight = terrain
    ? getTerrainHeightSampler(terrain).elevation(x, y)
    : null;
  return resolveBaseOnlyCode2Support({
    terrain,
    terrainAvailable: Boolean(terrain),
    x,
    y,
    z,
    baseHeight,
    radiusClient: 180,
    mode: 1,
    fallbackGround,
  });
}

function stateSnapshot(state) {
  return canonicalJson(JSON.parse(JSON.stringify(state)));
}

test('RF-W046 常量、断言、残余与 W045-R01 替代边界闭合', () => {
  assert.equal(RF_W046_WORK_ITEM, 'RF-W046');
  assert.equal(
    RF_W046_HELPER_SCHEMA,
    'gayax-rf-w046-jump-terrain-provenance-helper-v1',
  );
  assert.equal(new Set(RF_W046_ASSERTION_NAMES).size, 20);
  assert.equal(RF_W046_RESIDUAL_SPECS.length, 3);
  assert.equal(
    RF_W046_RESIDUAL_SPECS.every((entry) => entry.status === 'open'),
    true,
  );
  assert.equal(
    bundle.residualRegister.supersedes[0].residualId,
    'RF-W045-R01',
  );
  assert.equal(
    bundle.residualRegister.supersedes[0].consumerProvenanceWired,
    true,
  );
  assert.equal(
    bundle.contract.evidenceBoundary.heightOnlyRecoveryPromoted,
    false,
  );
});

test('RF-W046 120/220/320/520 保持缺失地形失败回退零且非权威', () => {
  for (const zoneId of ['120', '220', '320', '520']) {
    const server = fixture(`${zoneId}-missing-server`);
    const client = fixture(`${zoneId}-missing-client`);
    for (const record of [server, client]) {
      assert.equal(
        record.classification,
        'missing-terrain-failure-fallback-zero',
      );
      assert.equal(record.terrainAvailable, false);
      assert.equal(record.ground, 0);
      assert.equal(record.fallbackGround, 0);
      assert.equal(record.baseHeightWorld, null);
      assert.equal(record.appliedBaseHeightWorld, null);
      assert.equal(record.returnCode, null);
      assert.equal(record.usedCode2, false);
      assert.equal(record.appliedToMovement, false);
      assert.equal(record.blocker.code, 'terrain-unavailable');
      assert.equal(record.authoritativeGround, false);
      assert.equal(isJumpGroundAuthoritative(record), false);
      assert.equal(isAuthoritativeJumpTerrainZero(record), false);
      assert.equal(validateJumpGroundProvenance(record).ok, true);
    }

    const direct = resolveJumpTerrainSupportProvenance(
      { id: zoneId, terrain: null },
      100,
      200,
      30,
      JUMP_PHYSICS_DEFAULTS,
    );
    assert.equal(direct.ground, 0);
    assert.equal(
      direct.provenance.classification,
      'missing-terrain-failure-fallback-zero',
    );
    assert.equal(direct.provenance.blocker.code, 'terrain-unavailable');
    assert.equal(isJumpGroundAuthoritative(direct.provenance), false);

    const entity = {
      x: 100,
      y: 200,
      z: 30,
      effectiveMoveSpeed: 100,
    };
    initializeJumpState(
      entity,
      { id: zoneId, terrain: null },
      JUMP_PHYSICS_DEFAULTS,
    );
    assert.equal(entity.z, 0);
    assert.equal(
      entity.groundProvenance.classification,
      'missing-terrain-failure-fallback-zero',
    );
    for (const field of RF_W045_REQUIRED_SUPPORT_FIELDS) {
      assert.equal(
        Object.hasOwn(entity.terrainSupport, field),
        true,
        `${zoneId} terrainSupport missing ${field}`,
      );
    }
  }
  assert.equal(
    fixture('120-missing-fallback12-server').classification,
    'missing-terrain-failure-fallback',
  );
  assert.equal(
    fixture('120-missing-fallback12-server').authoritativeGround,
    false,
  );
});

test('RF-W046 Zone 410 权威零不受 fallback 影响且进入物理与预测', () => {
  for (const fallbackGround of [0, 999]) {
    const suffix = fallbackGround === 0 ? 'fallback0' : 'fallback999';
    for (const channel of ['server', 'client']) {
      const record = fixture(
        `410-authoritative-zero-${suffix}-${channel}`,
      );
      assert.equal(record.classification, 'authoritative-terrain-zero');
      assert.equal(record.terrainAvailable, true);
      assert.equal(record.ground, 0);
      assert.equal(record.baseGround, 0);
      assert.equal(record.baseHeightWorld, 0);
      assert.equal(record.appliedBaseHeightWorld, 0);
      assert.equal(record.fallbackGround, fallbackGround);
      assert.equal(record.returnCode, 2);
      assert.equal(record.usedCode2, true);
      assert.equal(record.appliedToMovement, true);
      assert.equal(record.blocker, null);
      assert.equal(record.reason, null);
      assert.equal(record.authoritativeGround, true);
      assert.equal(isJumpGroundAuthoritative(record), true);
      assert.equal(isAuthoritativeJumpTerrainZero(record), true);
      assert.equal(resolveJumpGroundValue(record), 0);
      assert.equal(jumpGroundProvenanceSummary(record).zeroClassification,
        'authoritative-terrain-zero');
    }
  }

  const record = fixture('410-authoritative-zero-fallback0-server');
  const state = createJumpPredictionState({
    z: 12,
    at: 1_000,
    groundSupport: record,
  });
  assert.equal(state.z, 0);
  assert.equal(state.lastGroundAuthoritative, true);
  assert.equal(canonicalJson(state.lastGroundProvenance), canonicalJson(record));
  const started = beginJumpPrediction(state, {
    seq: 1,
    timestamp: 1_000,
    groundSupport: record,
  });
  assert.equal(started.started, true);
  assert.equal(started.groundAuthoritative, true);
  const stepped = stepJumpPrediction(state, {
    timestamp: 1_050,
    groundSupport: record,
  });
  assert.equal(stepped.landed, false);
  assert.equal(stepped.groundAuthoritative, true);
  assert.equal(
    stepped.groundProvenance.classification,
    'authoritative-terrain-zero',
  );
});

test('RF-W046 Zone 199 非零权威高度在 server/client 与跳跃步进中一致', () => {
  const witness = bundle.contract.evidenceBoundary.authoritativeHeightWitness;
  const server = fixture('199-authoritative-height-server');
  const client = fixture('199-authoritative-height-client');
  assert.equal(
    canonicalJson({ ...server, fixtureId: null, channel: null }),
    canonicalJson({ ...client, fixtureId: null, channel: null }),
  );
  for (const record of [server, client]) {
    assert.equal(record.classification, 'authoritative-terrain-height');
    assert.equal(record.terrainAvailable, true);
    assert.equal(record.returnCode, 2);
    assert.equal(record.usedCode2, true);
    assert.equal(record.appliedToMovement, true);
    assert.equal(record.authoritativeGround, true);
    assert.equal(record.appliedBaseHeightWorld, witness.expectedGround);
    assert.equal(record.ground, witness.expectedGround);
    assert.equal(record.blocker, null);
  }

  const world = {
    id: '199',
    terrain: getTerrain('199'),
  };
  const entity = {
    x: witness.x,
    y: witness.y,
    effectiveMoveSpeed: 100,
  };
  initializeJumpState(entity, world, JUMP_PHYSICS_DEFAULTS);
  assert.equal(entity.z, witness.expectedGround);
  assert.equal(
    entity.groundProvenance.classification,
    'authoritative-terrain-height',
  );
  startJumpState(entity, world, 1, JUMP_PHYSICS_DEFAULTS);
  const result = stepJumpState(entity, world, {
    dt: 0.05,
    physics: JUMP_PHYSICS_DEFAULTS,
    fixedStepMs: 50,
    includeSupportState: true,
  });
  assert.equal(result.landed, false);
  assert.equal(
    result.supportProvenance.classification,
    'authoritative-terrain-height',
  );
  assert.equal(
    result.supportProvenance.ground,
    witness.expectedGround,
  );
  assert.equal(result.supportProvenance.authoritativeGround, true);
  assert.equal(validateJumpGroundProvenance(result.supportProvenance).ok, true);
  assert.equal(
    entity.groundProvenance.classification,
    'authoritative-terrain-height',
  );
});

test('RF-W046 realtime 序列化保留缺失地形 baseHeightWorld=null', () => {
  const missingSupport = resolveJumpTerrainSupportProvenance(
    { id: '120', terrain: null },
    585,
    1890,
    0,
  ).supportState;
  const publicMissing = publicTerrainSupport(missingSupport);
  assert.equal(publicMissing.baseHeightWorld, null);
  assert.equal(publicMissing.baseGround, 0);
  assert.equal(publicMissing.appliedBaseHeightWorld, null);
  const missingValidation = validateJumpGroundProvenance(publicMissing, {
    zoneId: '120',
    channel: 'server',
    role: 'jump-support',
  });
  assert.equal(missingValidation.ok, true);
  assert.equal(
    missingValidation.record.classification,
    'missing-terrain-failure-fallback-zero',
  );

  const zeroSupport = resolveJumpTerrainSupportProvenance(
    { id: '410', terrain: getTerrain('410') },
    2500,
    2500,
    0,
  ).supportState;
  const publicZero = publicTerrainSupport(zeroSupport);
  assert.equal(publicZero.baseHeightWorld, 0);
  assert.equal(publicZero.appliedBaseHeightWorld, 0);
  const zeroValidation = validateJumpGroundProvenance(publicZero, {
    zoneId: '410',
    channel: 'server',
    role: 'jump-support',
  });
  assert.equal(zeroValidation.ok, true);
  assert.equal(
    zeroValidation.record.classification,
    'authoritative-terrain-zero',
  );

  const explicitNullFallback = structuredClone(missingSupport);
  explicitNullFallback.fallbackGround = null;
  const publicNullFallback = publicTerrainSupport(explicitNullFallback);
  assert.equal(publicNullFallback.fallbackGround, null);
  assert.equal(
    validateJumpGroundProvenance(publicNullFallback, {
      zoneId: '120',
      channel: 'server',
      role: 'jump-support',
    }).code,
    'terrain-provenance-contradiction',
  );

  const explicitNullApplied = structuredClone(zeroSupport);
  explicitNullApplied.appliedBaseHeightWorld = null;
  const publicNullApplied = publicTerrainSupport(explicitNullApplied);
  assert.equal(publicNullApplied.appliedBaseHeightWorld, null);
  assert.equal(
    validateJumpGroundProvenance(publicNullApplied, {
      zoneId: '410',
      channel: 'server',
      role: 'jump-support',
    }).code,
    'terrain-provenance-contradiction',
  );
});

test('RF-W046 裸零、缺字段、矛盾与篡改记录在 create/begin/step fail-closed', () => {
  const validRaw = rawServerSupport({
    zoneId: '410',
    x: 2500,
    y: 2500,
    z: 0,
    fallbackGround: 0,
  });
  const validRecord = fixture('410-authoritative-zero-fallback0-server');
  const invalidCases = [
    {
      name: 'bare-ground-zero',
      support: { ground: 0 },
      expectedCode: 'terrain-provenance-missing-fields',
    },
    {
      name: 'missing-source',
      support: (() => {
        const copy = structuredClone(validRaw);
        delete copy.source;
        return copy;
      })(),
      expectedCode: 'terrain-provenance-missing-fields',
    },
    {
      name: 'contradictory-flags',
      support: (() => {
        const copy = structuredClone(validRaw);
        copy.terrainAvailable = false;
        return copy;
      })(),
      expectedCode: 'terrain-provenance-contradiction',
    },
    {
      name: 'tampered-canonical-record',
      support: {
        ...structuredClone(validRecord),
        classification: 'missing-terrain-failure-fallback-zero',
      },
      expectedCode: 'terrain-provenance-record-mismatch',
    },
  ];

  for (const entry of invalidCases) {
    const validation = validateJumpGroundProvenance(entry.support);
    assert.equal(validation.ok, false, entry.name);
    assert.equal(validation.code, entry.expectedCode, entry.name);

    assert.throws(
      () => createJumpPredictionState({
        at: 1_000,
        groundSupport: entry.support,
      }),
      (error) => {
        assert.ok(error instanceof TerrainGroundProvenanceError);
        assert.equal(error.code, entry.expectedCode);
        return true;
      },
      `${entry.name} create`,
    );

    const beginState = createJumpPredictionState({
      at: 1_000,
      groundSupport: validRecord,
    });
    const beginBefore = stateSnapshot(beginState);
    const beginResult = beginJumpPrediction(beginState, {
      seq: 1,
      timestamp: 1_000,
      groundSupport: entry.support,
    });
    assert.equal(beginResult.blocked, true, `${entry.name} begin`);
    assert.equal(beginResult.reason, 'terrain-provenance-invalid');
    assert.equal(beginResult.supportError.code, entry.expectedCode);
    assert.equal(stateSnapshot(beginState), beginBefore);

    const stepState = createJumpPredictionState({
      at: 1_000,
      groundSupport: validRecord,
    });
    const stepBefore = stateSnapshot(stepState);
    const stepResult = stepJumpPrediction(stepState, {
      timestamp: 1_050,
      groundSupport: entry.support,
    });
    assert.equal(stepResult.blocked, true, `${entry.name} step`);
    assert.equal(stepResult.reason, 'terrain-provenance-invalid');
    assert.equal(stepResult.supportError.code, entry.expectedCode);
    assert.equal(stateSnapshot(stepState), stepBefore);
  }

  for (const gate of [
    () => resolveJumpGroundValue({ ground: 0 }),
    () => isJumpGroundAuthoritative({ ground: 0 }),
    () => isAuthoritativeJumpTerrainZero({ ground: 0 }),
    () => jumpGroundProvenanceSummary({ ground: 0 }),
  ]) {
    assert.throws(
      gate,
      (error) => {
        assert.ok(error instanceof TerrainGroundProvenanceError);
        assert.equal(error.code, 'terrain-provenance-invalid-record');
        return true;
      },
    );
  }

  const forged = {
    ...structuredClone(validRecord),
    classification: 'missing-terrain-failure-fallback-zero',
  };
  assert.throws(
    () => resolveJumpGroundValue(forged),
    (error) => {
      assert.equal(error.code, 'terrain-provenance-record-mismatch');
      return true;
    },
  );
});

test('RF-W046 stepPrediction 无采样时保留显式 fallbackGround', () => {
  const state = createPredictionState({ x: 10, y: 20, at: 1_000 });
  stepPrediction(state, {
    timestamp: 1_050,
    terrain: null,
    terrainAvailable: false,
    z: 30,
    groundSampler: () => null,
    fallbackGround: 12.5,
  });
  assert.equal(state.ground, 12.5);
  assert.equal(state.supportState.terrainAvailable, false);
  assert.equal(state.supportState.fallbackGround, 12.5);
  assert.equal(state.supportState.appliedBaseHeightWorld, null);
  assert.equal(state.supportState.usedCode2, false);
  assert.equal(state.supportState.blocker.code, 'terrain-unavailable');
  const normalized = normalizeJumpGroundProvenance(state.supportState, {
    zoneId: '120',
    channel: 'client',
    role: 'prediction',
  });
  assert.equal(normalized.classification, 'missing-terrain-failure-fallback');
  assert.equal(normalized.ground, 12.5);
  assert.equal(normalized.authoritativeGround, false);
});

test('RF-W046 速度、重力与落地冷却保持既有原版缩放常量', () => {
  const physics = resolveJumpPhysics({});
  assert.equal(WORLD_JUMP_INITIAL_SPEED_AT_100, 25);
  assert.equal(WORLD_JUMP_GRAVITY, 49);
  assert.equal(JUMP_PHYSICS_DEFAULTS.initialSpeed, 25);
  assert.equal(JUMP_PHYSICS_DEFAULTS.gravity, 49);
  assert.equal(JUMP_PHYSICS_DEFAULTS.landingCooldownMs, 100);
  assert.equal(JUMP_PHYSICS_DEFAULTS.groundSnapDistance, 1.2);
  assert.equal(JUMP_PREDICTION_DEFAULT_RULES.initialSpeed, 25);
  assert.equal(JUMP_PREDICTION_DEFAULT_RULES.gravity, 49);
  assert.equal(JUMP_PREDICTION_DEFAULT_RULES.landingCooldownMs, 100);
  assert.equal(physics.initialSpeed, 25);
  assert.equal(physics.gravity, 49);
  assert.equal(physics.terrainFallback, 0);
  assert.equal(
    canonicalJson(bundle.contract.physicalConstants),
    canonicalJson({
      worldJumpInitialSpeedAt100: 25,
      worldJumpGravity: 49,
      landingCooldownMs: 100,
      groundSnapDistance: 1.2,
      predictionInitialSpeed: 25,
      predictionGravity: 49,
      predictionLandingCooldownMs: 100,
      resolvedInitialSpeed: 25,
      resolvedGravity: 49,
    }),
  );
});

test('RF-W046 消费者静态接线无旧数值 helper 消费且 bundle 完整', () => {
  assert.equal(bundle.contract.consumerWiring.summary.allMarkersPresent, true);
  assert.equal(bundle.contract.consumerWiring.summary.consumerCount, 5);
  assert.equal(
    bundle.contract.consumerWiring.summary.legacyHelperConsumerCount,
    0,
  );
  assert.equal(
    bundle.contract.consumerWiring.sources.every(
      (entry) => entry.auditPassed === true,
    ),
    true,
  );
  const integrity = verifyRfW046BundleIntegrity(
    createRfW046Bundle(),
  );
  assert.equal(integrity.ok, true);
  assert.equal(integrity.mismatches.length, 0);
  assert.equal(integrity.checkedAssertions, 20);
  assert.equal(bundle.contract.matrixSha256, sha256(
    Buffer.from(`${JSON.stringify(bundle.matrix, null, 2)}\n`),
  ));
});

test('RF-W046 exact-set 写入、回读、篡改拒绝与 CLI 一致', () => {
  const directory = tempDirectory('gayax-rf-w046-');
  try {
    const written = writeRfW046Artifacts(directory, { bundle });
    assert.equal(written.files.length, 5);
    assert.deepEqual(
      fs.readdirSync(directory).sort(),
      [...RF_W046_VERIFIER_ARTIFACT_NAMES].sort(),
    );
    const readback = verifyRfW046OutputDirectory(directory, { bundle });
    assert.equal(readback.ok, true);
    assert.equal(readback.exactSet, true);
    assert.equal(readback.checkedFiles, 5);
    assert.equal(readback.mismatches.length, 0);
    const cli = runRfW046VerifierCli([], { directory, bundle });
    assert.equal(cli.ok, true);
    assert.equal(cli.mode, 'readback');
    assert.equal(cli.checkedFiles, 5);

    const contractPath = path.join(directory, 'contract.json');
    const original = fs.readFileSync(contractPath);
    const tampered = JSON.parse(original.toString('utf8'));
    tampered.fixtureSummary.fallbackZero += 1;
    fs.writeFileSync(
      contractPath,
      `${JSON.stringify(tampered, null, 2)}\n`,
    );
    const failed = verifyRfW046OutputDirectory(directory, { bundle });
    assert.equal(failed.ok, false);
    assert.equal(
      failed.mismatches.some(
        (entry) => (
          entry.artifact === 'contract.json'
          && entry.code === 'artifact-bytes-mismatch'
        ),
      ),
      true,
    );
  } finally {
    const resolvedDirectory = path.resolve(directory);
    const resolvedTmp = path.resolve(os.tmpdir());
    assert.equal(
      resolvedDirectory.startsWith(`${resolvedTmp}${path.sep}`),
      true,
    );
    assert.equal(
      path.basename(resolvedDirectory).startsWith('gayax-rf-w046-'),
      true,
    );
    fs.rmSync(resolvedDirectory, { recursive: true, force: true });
  }
});

test('RF-W046 --write 双跑产物哈希与 manifest 自排除稳定', () => {
  const directory = tempDirectory('gayax-rf-w046-stable-');
  try {
    const first = runRfW046VerifierCli(['--write'], { directory });
    assert.equal(first.ok, true);
    assert.equal(first.mode, 'write+readback');
    const firstHashes = Object.fromEntries(
      fs.readdirSync(directory).sort().map((name) => [
        name,
        sha256(fs.readFileSync(path.join(directory, name))),
      ]),
    );
    const second = runRfW046VerifierCli(['--write'], {
      directory,
      bundle: createRfW046Bundle(),
    });
    assert.equal(second.ok, true);
    const secondHashes = Object.fromEntries(
      fs.readdirSync(directory).sort().map((name) => [
        name,
        sha256(fs.readFileSync(path.join(directory, name))),
      ]),
    );
    assert.deepEqual(secondHashes, firstHashes);
    const manifest = JSON.parse(
      fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'),
    );
    assert.equal(manifest.selfExcluded, true);
    assert.equal(manifest.exactSet, true);
    assert.equal(
      manifest.artifacts.some((entry) => entry.path === 'manifest.json'),
      false,
    );
    assert.deepEqual(
      manifest.artifacts.map((entry) => entry.path),
      ['contract.json', 'matrix.json', 'report.md', 'residual-register.json'],
    );
  } finally {
    const resolvedDirectory = path.resolve(directory);
    const resolvedTmp = path.resolve(os.tmpdir());
    assert.equal(
      resolvedDirectory.startsWith(`${resolvedTmp}${path.sep}`),
      true,
    );
    assert.equal(
      path.basename(resolvedDirectory).startsWith('gayax-rf-w046-stable-'),
      true,
    );
    fs.rmSync(resolvedDirectory, { recursive: true, force: true });
  }
});

test('RF-W046 工作区输出目录 exact-set 与无参回读通过', () => {
  const outputDirectory = path.join(
    repoRoot,
    RF_W046_OUTPUT_DIRECTORY_RELATIVE,
  );
  const written = runRfW046VerifierCli(['--write'], {
    directory: outputDirectory,
  });
  assert.equal(written.ok, true);
  assert.equal(fs.existsSync(outputDirectory), true);
  assert.deepEqual(
    fs.readdirSync(outputDirectory).sort(),
    [...RF_W046_VERIFIER_ARTIFACT_NAMES].sort(),
  );
  const result = runRfW046VerifierCli([], {
    directory: outputDirectory,
  });
  assert.equal(result.ok, true);
  assert.equal(result.checkedFiles, 5);
  const manifest = JSON.parse(
    fs.readFileSync(path.join(outputDirectory, 'manifest.json'), 'utf8'),
  );
  assert.equal(
    manifest.artifacts.some((entry) => entry.path === 'manifest.json'),
    false,
  );
  const matrixBuffer = fs.readFileSync(
    path.join(outputDirectory, 'matrix.json'),
  );
  assert.equal(
    manifest.artifacts.find((entry) => entry.path === 'matrix.json').sha256,
    sha256(matrixBuffer),
  );
});
