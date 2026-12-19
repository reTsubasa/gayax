#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  RF_W045_FALLBACK_ZERO_ZONE_IDS,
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
import {
  getTerrain,
} from '../src/terrain.js';
import {
  getTerrainHeightSampler,
  resolveTerrainBaseOnlyCode2SupportState,
} from '../src/terrain-height.js';

export const RF_W046_ISSUE = '#141';
export const RF_W046_ISSUE_NUMBER = 141;
export const RF_W046_ROUND = 130;
export const RF_W046_DATE = '2026-12-19';
export const RF_W046_GENERATED_AT = '2026-12-19T00:00:00.000Z';

export const RF_W046_VERIFIER_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-verifier-v1';
export const RF_W046_CONTRACT_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-contract-v1';
export const RF_W046_MATRIX_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-matrix-v1';
export const RF_W046_MANIFEST_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-manifest-v1';
export const RF_W046_RESIDUAL_REGISTER_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-residual-register-v1';

export const RF_W046_SCOPE = Object.freeze([
  'jump-consumer-full-provenance-wiring',
  'missing-terrain-fallback-zero-preserved',
  'zone-410-code2-authoritative-zero',
  'zone-199-nonzero-authoritative-ground',
  'invalid-provenance-fail-closed',
  'speed-gravity-cooldown-unchanged',
  'deterministic-contract-matrix-exact-set',
]);

export const RF_W046_FALLBACK_ZERO_ZONE_IDS = Object.freeze([
  ...RF_W045_FALLBACK_ZERO_ZONE_IDS,
]);
export const RF_W046_AUTHORITATIVE_ZERO_ZONE_IDS = Object.freeze(['410']);
export const RF_W046_AUTHORITATIVE_HEIGHT_WITNESS = Object.freeze({
  zoneId: '199',
  x: 7655,
  y: 15000,
  expectedGround: 47.4279999999997,
});

export const RF_W046_ASSERTION_NAMES = Object.freeze([
  'missing-terrain-zones-120-220-320-520-retain-fallback-zero-provenance',
  'missing-terrain-zero-is-not-authoritative',
  'zone-410-code2-zero-independent-of-fallback-ground',
  'zone-410-prediction-and-physics-mark-code2-zero-authoritative',
  'zone-199-nonzero-ground-is-authoritative',
  'server-client-provenance-parity',
  'jump-physics-initialize-reset-start-step-persist-full-provenance',
  'jump-physics-step-result-carries-support-provenance',
  'jump-prediction-create-begin-step-consume-full-provenance',
  'predicted-movement-preserves-explicit-fallback-ground',
  'bare-ground-zero-fails-closed',
  'missing-field-provenance-fails-closed',
  'contradictory-provenance-fails-closed',
  'tampered-canonical-record-fails-closed',
  'invalid-support-does-not-mutate-prediction-state',
  'consumer-wiring-static-audit-passes',
  'speed-gravity-cooldown-unchanged',
  'w045-r01-offline-wiring-superseded-with-runtime-residuals-open',
  'manifest-self-exclusion-exact-set',
  'residual-register-open',
]);

export const RF_W046_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'RF-W046-R01',
    area: 'cross-zone-long-running-runtime-parity',
    status: 'open',
    summary:
      '本轮只在隔离内存服务、本地浏览器夹具与固定代表样本上验证，尚未观测跨 Zone 长时间运行、重连、流式补丁与高延迟重放。',
    boundary: 'crossZoneLongRunRuntimeParityObserved=false',
    failureRule:
      '固定夹具通过不得宣称跨区动态串流、真实网络抖动或长时运行已与原版 1:1。',
    nextStep:
      '由独立运行态切片采集跨 Zone 传送、重连与持续跳跃轨迹，并比较 server/client 来源字段。',
  }),
  Object.freeze({
    id: 'RF-W046-R02',
    area: 'height-only-promotion',
    status: 'open',
    summary:
      '120/220/320/520 继续按缺失地形 fail-closed；E147 对 220/320 的 height-only 恢复未提升为可采样地形。',
    boundary: 'heightOnlyRecoveryPromoted=false',
    failureRule:
      '缺少 tinfo、Web 元数据与运行态证据时，不得将恢复高度替代失败回退零。',
    nextStep:
      '保持 W041/E147 历史 pin，只有完整授权与三重证据齐备后重评。',
  }),
  Object.freeze({
    id: 'RF-W046-R03',
    area: 'original-client-dynamic-trace',
    status: 'open',
    summary:
      '本轮没有新的原版二进制动态录像或在线抓包；原版定位沿用 RR-W006D、RR-W006F、W038 与 W041 证据边界。',
    boundary: 'originalClientDynamicTraceObserved=false',
    failureRule:
      '本地浏览器见证不得写成原版客户端逐帧 1:1；原版动态证据缺失时保持边界。',
    nextStep:
      '在后续运行态轮次以固定机位、输入录屏和原版轨迹对拍补齐动态证据。',
  }),
]);

export const RF_W046_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w046-jump-terrain-provenance';
export const RF_W046_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'manifest.json',
  'matrix.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W046_CONTENT_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'matrix.json',
  'report.md',
  'residual-register.json',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const RF_W046_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w046-jump-terrain-provenance',
);

const EVIDENCE_INPUTS = Object.freeze([
  'gayax-web/public/rf-w045-terrain-zero-provenance-contract.js',
  'gayax-web/output/rf-w038-base-only-code2-authority/matrix.json',
  'gayax-web/output/rf-w041-map-evidence-alignment/alignment-contract.json',
  'gayax-web/output/rf-w041-map-evidence-alignment/residual-register.json',
]);

const CONSUMER_SOURCES = Object.freeze([
  Object.freeze({
    id: 'jump-physics-full-provenance-adapter',
    path: 'gayax-web/src/jump-physics.js',
    markers: Object.freeze([
      'export function resolveJumpTerrainSupportProvenance',
      'normalizeJumpGroundProvenance(rawSupport',
      'entity.groundProvenance = support.provenance',
      'entity.terrainSupport = support.supportState',
      'supportProvenance: supportResolution.provenance',
    ]),
    callPattern: 'resolveJumpTerrainSupportProvenance(',
    minimumResolvedCalls: 7,
  }),
  Object.freeze({
    id: 'jump-prediction-fail-closed-provenance',
    path: 'gayax-web/public/jump-prediction.js',
    markers: Object.freeze([
      "from './rf-w046-jump-terrain-provenance.js'",
      'function optionalGroundSupport(groundSupport)',
      "reason: 'terrain-provenance-invalid'",
      'groundProvenance: resolvedSupport',
    ]),
    callPattern: 'optionalGroundSupport(',
    minimumResolvedCalls: 4,
  }),
  Object.freeze({
    id: 'game-app-jump-ground-provenance',
    path: 'gayax-web/public/game-app.js',
    markers: Object.freeze([
      'function resolveActorJumpGroundProvenance(',
      'function validateActorJumpGroundProvenance(',
      'actor.jumpGroundProvenance = resolved.provenance',
      'groundSupport: self.jumpGroundProvenance',
      'const groundSupportValidation = validateActorJumpGroundProvenance(',
    ]),
    callPattern: 'resolveActorJumpGroundProvenance(',
    minimumResolvedCalls: 3,
  }),
  Object.freeze({
    id: 'predicted-movement-explicit-fallback',
    path: 'gayax-web/public/predicted-movement.js',
    markers: Object.freeze([
      'fallbackGround = null,',
      'fallbackGround:',
      '?? optionalFiniteNumber(fallbackGround),',
    ]),
    callPattern: null,
    minimumResolvedCalls: 0,
  }),
  Object.freeze({
    id: 'realtime-public-terrain-support-provenance',
    path: 'gayax-web/src/realtime.js',
    markers: Object.freeze([
      'export function publicTerrainSupport(support)',
      "Object.hasOwn(support, 'baseHeightWorld')",
      'const appliedBaseHeightWorld = Object.hasOwn(',
      "Object.hasOwn(support, 'fallbackGround')",
      'baseHeightWorld: finiteOrNull(baseHeightWorld),',
      'fallbackGround: finiteOrNull(fallbackGround),',
    ]),
    callPattern: null,
    minimumResolvedCalls: 0,
  }),
]);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function normalizeRelative(filePath) {
  return filePath.replaceAll('\\', '/');
}

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 1;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? lines - 1 : lines;
}

function prettyJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function artifactIdentity(name, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: name,
    bytes: buffer.length,
    lines: text.includes('\u0000') ? null : countLines(buffer),
    sha256: sha256(buffer),
  };
}

function fileIdentity(relativePath) {
  const buffer = fs.readFileSync(path.join(repoRoot, relativePath));
  const text = buffer.toString('utf8');
  return {
    id: normalizeRelative(relativePath),
    path: normalizeRelative(relativePath),
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
    text,
  };
}

function publicFileIdentity(identity) {
  const { text: _text, ...record } = identity;
  return record;
}

function captureError(fn) {
  try {
    fn();
    return null;
  } catch (error) {
    return {
      code:
        error instanceof TerrainGroundProvenanceError
        || typeof error?.code === 'string'
          ? error.code
          : null,
      message: error?.message ?? String(error),
      missingFields: Array.isArray(error?.details?.missingFields)
        ? [...error.details.missingFields]
        : null,
    };
  }
}

function near(actual, expected, tolerance = 1e-9) {
  return (
    Number.isFinite(Number(actual))
    && Number.isFinite(Number(expected))
    && Math.abs(Number(actual) - Number(expected))
      <= tolerance * Math.max(1, Math.abs(Number(expected)))
  );
}

function rawServerSupport({
  zoneId,
  x,
  y,
  z,
  fallbackGround = 0,
}) {
  const terrain = getTerrain(zoneId);
  return resolveTerrainBaseOnlyCode2SupportState({
    terrain,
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

function stripChannelMetadata(record) {
  const comparable = { ...record };
  delete comparable.fixtureId;
  delete comparable.channel;
  return comparable;
}

function normalizedMatrixEntry({
  fixtureId,
  zoneId,
  channel,
  role,
  support,
}) {
  const record = normalizeJumpGroundProvenance(support, {
    fixtureId,
    zoneId,
    channel,
    role,
  });
  const validation = validateJumpGroundProvenance(record);
  if (!validation.ok) {
    throw new Error(
      `RF-W046 normalized fixture failed validation: ${fixtureId}`,
    );
  }
  return {
    fixtureId,
    zoneId,
    channel,
    role,
    record,
    summary: jumpGroundProvenanceSummary(record),
    validation: {
      ok: validation.ok,
      code: validation.code ?? null,
    },
  };
}

function parityRecord(id, serverEntry, clientEntry) {
  const parity = canonicalJson(stripChannelMetadata(serverEntry.record))
    === canonicalJson(stripChannelMetadata(clientEntry.record));
  return {
    id,
    serverFixtureId: serverEntry.fixtureId,
    clientFixtureId: clientEntry.fixtureId,
    parity,
    classification: serverEntry.record.classification,
    ground: serverEntry.record.ground,
  };
}

function buildFixtureCollection() {
  const fixtures = [];
  const serverClientParity = [];
  const add = (entry) => {
    fixtures.push(entry);
    return entry;
  };

  for (const zoneId of RF_W046_FALLBACK_ZERO_ZONE_IDS) {
    const server = add(normalizedMatrixEntry({
      fixtureId: `${zoneId}-missing-server`,
      zoneId,
      channel: 'server',
      role: 'jump-support',
      support: rawServerSupport({
        zoneId,
        x: 100,
        y: 200,
        z: 30,
        fallbackGround: 0,
      }),
    }));
    const client = add(normalizedMatrixEntry({
      fixtureId: `${zoneId}-missing-client`,
      zoneId,
      channel: 'client',
      role: 'jump-support',
      support: rawClientSupport({
        zoneId,
        x: 100,
        y: 200,
        z: 30,
        fallbackGround: 0,
      }),
    }));
    serverClientParity.push(parityRecord(`${zoneId}-missing`, server, client));
    for (const entry of [server, client]) {
      if (
        entry.record.classification
          !== 'missing-terrain-failure-fallback-zero'
        || entry.record.terrainAvailable !== false
        || entry.record.ground !== 0
        || entry.record.baseGround !== 0
        || entry.record.baseHeightWorld !== null
        || entry.record.appliedBaseHeightWorld !== null
        || entry.record.fallbackGround !== 0
        || entry.record.returnCode !== null
        || entry.record.usedCode2 !== false
        || entry.record.appliedToMovement !== false
        || entry.record.authoritativeGround !== false
        || entry.record.usableAsTerrainElevation !== false
        || entry.record.blocker?.code !== 'terrain-unavailable'
        || isJumpGroundAuthoritative(entry.record) !== false
        || isAuthoritativeJumpTerrainZero(entry.record) !== false
      ) {
        throw new Error(
          `RF-W046 missing-terrain provenance mismatch: ${entry.fixtureId}`,
        );
      }
    }
  }

  add(normalizedMatrixEntry({
    fixtureId: '120-missing-fallback12-server',
    zoneId: '120',
    channel: 'server',
    role: 'jump-support',
    support: rawServerSupport({
      zoneId: '120',
      x: 100,
      y: 200,
      z: 30,
      fallbackGround: 12,
    }),
  }));
  const fallbackNonzero = fixtures[fixtures.length - 1];
  if (
    fallbackNonzero.record.classification
      !== 'missing-terrain-failure-fallback'
    || fallbackNonzero.record.ground !== 12
    || fallbackNonzero.record.zeroValue !== false
    || fallbackNonzero.record.zeroClassification !== null
    || fallbackNonzero.record.authoritativeGround !== false
  ) {
    throw new Error('RF-W046 missing nonzero fallback classification failed');
  }

  for (const fallbackGround of [0, 999]) {
    const suffix = fallbackGround === 0 ? 'fallback0' : 'fallback999';
    const server = add(normalizedMatrixEntry({
      fixtureId: `410-authoritative-zero-${suffix}-server`,
      zoneId: '410',
      channel: 'server',
      role: 'jump-support',
      support: rawServerSupport({
        zoneId: '410',
        x: 2500,
        y: 2500,
        z: 0,
        fallbackGround,
      }),
    }));
    const client = add(normalizedMatrixEntry({
      fixtureId: `410-authoritative-zero-${suffix}-client`,
      zoneId: '410',
      channel: 'client',
      role: 'jump-support',
      support: rawClientSupport({
        zoneId: '410',
        x: 2500,
        y: 2500,
        z: 0,
        fallbackGround,
      }),
    }));
    serverClientParity.push(
      parityRecord(`410-authoritative-zero-${suffix}`, server, client),
    );
    for (const entry of [server, client]) {
      if (
        entry.record.classification !== 'authoritative-terrain-zero'
        || entry.record.terrainAvailable !== true
        || entry.record.ground !== 0
        || entry.record.baseGround !== 0
        || entry.record.baseHeightWorld !== 0
        || entry.record.appliedBaseHeightWorld !== 0
        || entry.record.fallbackGround !== fallbackGround
        || entry.record.returnCode !== 2
        || entry.record.usedCode2 !== true
        || entry.record.appliedToMovement !== true
        || entry.record.authoritativeGround !== true
        || entry.record.usableAsTerrainElevation !== true
        || entry.record.blocker !== null
        || entry.record.reason !== null
        || isJumpGroundAuthoritative(entry.record) !== true
        || isAuthoritativeJumpTerrainZero(entry.record) !== true
        || resolveJumpGroundValue(entry.record) !== 0
      ) {
        throw new Error(
          `RF-W046 authoritative-zero provenance mismatch: ${entry.fixtureId}`,
        );
      }
    }
  }

  const witness = RF_W046_AUTHORITATIVE_HEIGHT_WITNESS;
  const heightServer = add(normalizedMatrixEntry({
    fixtureId: '199-authoritative-height-server',
    zoneId: witness.zoneId,
    channel: 'server',
    role: 'jump-support',
    support: rawServerSupport({
      zoneId: witness.zoneId,
      x: witness.x,
      y: witness.y,
      z: witness.expectedGround,
      fallbackGround: 999,
    }),
  }));
  const heightClient = add(normalizedMatrixEntry({
    fixtureId: '199-authoritative-height-client',
    zoneId: witness.zoneId,
    channel: 'client',
    role: 'jump-support',
    support: rawClientSupport({
      zoneId: witness.zoneId,
      x: witness.x,
      y: witness.y,
      z: witness.expectedGround,
      fallbackGround: 999,
    }),
  }));
  serverClientParity.push(
    parityRecord('199-authoritative-height', heightServer, heightClient),
  );
  for (const entry of [heightServer, heightClient]) {
    if (
      entry.record.classification !== 'authoritative-terrain-height'
      || entry.record.terrainAvailable !== true
      || entry.record.returnCode !== 2
      || entry.record.usedCode2 !== true
      || entry.record.appliedToMovement !== true
      || entry.record.authoritativeGround !== true
      || entry.record.appliedBaseHeightWorld
        !== witness.expectedGround
      || !near(entry.record.ground, witness.expectedGround, 1e-12)
      || entry.record.blocker !== null
      || isJumpGroundAuthoritative(entry.record) !== true
      || isAuthoritativeJumpTerrainZero(entry.record) !== false
    ) {
      throw new Error(
        `RF-W046 authoritative-height provenance mismatch: ${entry.fixtureId}`,
      );
    }
  }

  if (!serverClientParity.every((entry) => entry.parity === true)) {
    throw new Error('RF-W046 server/client provenance parity failed');
  }
  return {
    fixtures,
    serverClientParity,
    anchors: {
      heightServer,
      heightClient,
      zeroServer: fixtures.find(
        (entry) => (
          entry.fixtureId === '410-authoritative-zero-fallback999-server'
        ),
      ),
    },
  };
}

function buildJumpPhysicsWitnesses() {
  const physics = resolveJumpPhysics({});
  if (
    physics.initialSpeed !== 25
    || physics.gravity !== 49
    || physics.landingCooldownMs !== 100
    || physics.groundSnapDistance !== 1.2
  ) {
    throw new Error('RF-W046 physical constants drifted');
  }

  const scenarios = [
    ...RF_W046_FALLBACK_ZERO_ZONE_IDS.map((zoneId) => ({
      id: `${zoneId}-missing-jump-physics`,
      zoneId,
      x: 100,
      y: 200,
      z: 30,
      expectedClassification: 'missing-terrain-failure-fallback-zero',
      expectedGround: 0,
    })),
    {
      id: '410-authoritative-zero-jump-physics',
      zoneId: '410',
      x: 2500,
      y: 2500,
      z: 0,
      expectedClassification: 'authoritative-terrain-zero',
      expectedGround: 0,
    },
    {
      id: '199-authoritative-height-jump-physics',
      zoneId: '199',
      x: RF_W046_AUTHORITATIVE_HEIGHT_WITNESS.x,
      y: RF_W046_AUTHORITATIVE_HEIGHT_WITNESS.y,
      z: RF_W046_AUTHORITATIVE_HEIGHT_WITNESS.expectedGround,
      expectedClassification: 'authoritative-terrain-height',
      expectedGround: RF_W046_AUTHORITATIVE_HEIGHT_WITNESS.expectedGround,
    },
  ];

  return scenarios.map((scenario) => {
    const terrain = getTerrain(scenario.zoneId);
    const world = {
      id: scenario.zoneId,
      terrain,
    };
    const entity = {
      x: scenario.x,
      y: scenario.y,
      z: scenario.z,
      effectiveMoveSpeed: 100,
    };
    initializeJumpState(entity, world, physics);
    const initialized = {
      z: entity.z,
      vz: entity.vz,
      grounded: entity.grounded,
      rating: entity.jumpRating,
      provenance: entity.groundProvenance,
      terrainSupportPresent: Boolean(entity.terrainSupport),
      blockingFieldMissing: RF_W045_REQUIRED_SUPPORT_FIELDS.filter(
        (field) => !Object.hasOwn(entity.terrainSupport ?? {}, field),
      ),
    };
    startJumpState(entity, world, 1, physics);
    const started = {
      z: entity.z,
      vz: entity.vz,
      grounded: entity.grounded,
      jumpSeq: entity.jumpSeq,
      provenance: entity.groundProvenance,
    };
    const step = stepJumpState(entity, world, {
      dt: 0.05,
      physics,
      fixedStepMs: 50,
      includeSupportState: true,
    });
    const witness = {
      ...scenario,
      initialized,
      started,
      step: {
        ground: step.ground,
        landed: step.landed,
        supportReturnCode: step.supportReturnCode,
        supportStatePresent: Boolean(step.supportState),
        supportProvenance: step.supportProvenance,
        supportProvenanceValid:
          validateJumpGroundProvenance(step.supportProvenance).ok,
        entityZ: entity.z,
        entityVz: entity.vz,
        entityGrounded: entity.grounded,
        entityProvenance: entity.groundProvenance,
      },
    };
    if (
      initialized.z !== scenario.expectedGround
      || initialized.vz !== 0
      || initialized.grounded !== true
      || initialized.rating !== 100
      || initialized.provenance.classification
        !== scenario.expectedClassification
      || initialized.blockingFieldMissing.length !== 0
      || started.z !== scenario.expectedGround
      || started.vz !== 25
      || started.grounded !== false
      || started.jumpSeq !== 1
      || started.provenance.classification
        !== scenario.expectedClassification
      || step.landed !== false
      || !witness.step.supportStatePresent
      || !witness.step.supportProvenanceValid
      || !near(
        entity.z,
        scenario.expectedGround + 25 * 0.05 - 0.5 * 49 * 0.05 ** 2,
        1e-12,
      )
      || !near(entity.vz, 25 - 49 * 0.05, 1e-12)
      || entity.groundProvenance.classification
        !== scenario.expectedClassification
      || step.supportProvenance.classification
        !== scenario.expectedClassification
    ) {
      throw new Error(`RF-W046 jump-physics witness failed: ${scenario.id}`);
    }
    return witness;
  });
}

function buildPredictionWitnesses(fixtures) {
  const targetFixtures = [
    ...RF_W046_FALLBACK_ZERO_ZONE_IDS.map((zoneId) => (
      fixtures.find((entry) => entry.fixtureId === `${zoneId}-missing-client`)
    )),
    fixtures.find(
      (entry) => entry.fixtureId === '410-authoritative-zero-fallback999-client',
    ),
    fixtures.find(
      (entry) => entry.fixtureId === '199-authoritative-height-client',
    ),
  ];

  return targetFixtures.map((entry) => {
    const support = entry.record;
    const rules = JUMP_PREDICTION_DEFAULT_RULES;
    const state = createJumpPredictionState({
      z: support.ground,
      at: 1_000,
      rules,
      groundSupport: support,
    });
    const initial = {
      z: state.z,
      vz: state.vz,
      grounded: state.grounded,
      groundProvenance: state.lastGroundProvenance,
      groundAuthoritative: state.lastGroundAuthoritative,
    };
    const started = beginJumpPrediction(state, {
      seq: 1,
      timestamp: 1_000,
      z: support.ground,
      groundZ: support.ground,
      groundSupport: support,
      rules,
    });
    const stepped = stepJumpPrediction(state, {
      timestamp: 1_050,
      groundZ: support.ground,
      groundSupport: support,
    });
    const expectedZ = support.ground
      + rules.initialSpeed * 0.05
      - 0.5 * rules.gravity * 0.05 ** 2;
    const witness = {
      fixtureId: entry.fixtureId,
      zoneId: entry.zoneId,
      classification: support.classification,
      supportGround: support.ground,
      rules: {
        initialSpeed: rules.initialSpeed,
        gravity: rules.gravity,
        landingCooldownMs: rules.landingCooldownMs,
      },
      initial,
      started,
      stepped,
      finalState: {
        z: state.z,
        vz: state.vz,
        grounded: state.grounded,
        lastGroundZ: state.lastGroundZ,
        lastGroundProvenance: state.lastGroundProvenance,
        lastGroundAuthoritative: state.lastGroundAuthoritative,
      },
    };
    if (
      initial.z !== support.ground
      || initial.vz !== 0
      || initial.grounded !== true
      || canonicalJson(initial.groundProvenance) !== canonicalJson(support)
      || initial.groundAuthoritative
        !== (support.authoritativeGround === true)
      || started.started !== true
      || started.groundProvenance.classification !== support.classification
      || stepped.landed !== false
      || stepped.grounded !== false
      || stepped.groundProvenance.classification !== support.classification
      || !near(state.z, expectedZ, 1e-12)
      || !near(state.vz, rules.initialSpeed - rules.gravity * 0.05, 1e-12)
      || state.lastGroundZ !== support.ground
      || canonicalJson(state.lastGroundProvenance) !== canonicalJson(support)
    ) {
      throw new Error(
        `RF-W046 jump prediction witness failed: ${entry.fixtureId}`,
      );
    }
    return witness;
  });
}

function buildPredictionFallbackWitness() {
  const state = createPredictionState({ x: 10, y: 20, at: 1_000 });
  stepPrediction(state, {
    timestamp: 1_050,
    terrain: null,
    terrainAvailable: false,
    z: 30,
    groundSampler: () => null,
    fallbackGround: 12.5,
  });
  const support = state.supportState;
  const witness = {
    fallbackInput: 12.5,
    sampledGround: null,
    terrainAvailable: support?.terrainAvailable ?? null,
    returnCode: support?.returnCode ?? null,
    usedCode2: support?.usedCode2 ?? null,
    appliedBaseHeightWorld: support?.appliedBaseHeightWorld ?? null,
    fallbackGround: support?.fallbackGround ?? null,
    ground: support?.ground ?? null,
    blocker: support?.blocker
      ? {
          code: support.blocker.code ?? null,
          reason: support.blocker.reason ?? null,
          returnCode: support.blocker.returnCode ?? null,
        }
      : null,
    validation: validateJumpGroundProvenance(support),
  };
  if (
    state.ground !== 12.5
    || support?.ground !== 12.5
    || support?.fallbackGround !== 12.5
    || support?.terrainAvailable !== false
    || support?.usedCode2 !== false
    || support?.blocker?.code !== 'terrain-unavailable'
    || witness.validation.ok !== true
  ) {
    throw new Error('RF-W046 explicit fallback ground was lost');
  }
  return witness;
}

function snapshotPredictionState(state) {
  return JSON.parse(JSON.stringify(state));
}

function evaluateBlockedPredictionCase({
  id,
  invalidSupport,
  operation,
}) {
  const valid = buildFixtureCollection().anchors.zeroServer.record;
  const state = createJumpPredictionState({
    z: valid.ground,
    at: 1_000,
    groundSupport: valid,
  });
  const before = snapshotPredictionState(state);
  const beforeJson = canonicalJson(before);
  let result = null;
  let error = null;
  if (operation === 'create') {
    error = captureError(() => createJumpPredictionState({
      z: 0,
      at: 1_000,
      groundSupport: invalidSupport(),
    }));
  } else if (operation === 'begin') {
    result = beginJumpPrediction(state, {
      seq: 1,
      timestamp: 1_000,
      groundSupport: invalidSupport(),
    });
  } else {
    result = stepJumpPrediction(state, {
      timestamp: 1_050,
      groundSupport: invalidSupport(),
    });
  }
  const unchanged = operation === 'create'
    ? true
    : canonicalJson(snapshotPredictionState(state)) === beforeJson;
  return {
    id,
    operation,
    blocked: operation === 'create'
      ? error !== null
      : result?.blocked === true && result?.reason === 'terrain-provenance-invalid',
    code: operation === 'create'
      ? error?.code ?? null
      : result?.supportError?.code ?? null,
    stateUnchanged: unchanged,
    error,
    result: result
      ? {
          blocked: result.blocked === true,
          reason: result.reason ?? null,
          supportError: result.supportError ?? null,
          z: result.z,
          vz: result.vz,
          grounded: result.grounded,
        }
      : null,
  };
}

function buildFailClosedMatrix(fixtures) {
  const rawAuthoritative = rawServerSupport({
    zoneId: '410',
    x: 2500,
    y: 2500,
    z: 0,
    fallbackGround: 0,
  });
  const validRecord = fixtures.find(
    (entry) => entry.fixtureId === '410-authoritative-zero-fallback0-server',
  ).record;
  const bare = () => ({ ground: 0 });
  const missingField = () => {
    const record = structuredClone(rawAuthoritative);
    delete record.source;
    return record;
  };
  const contradictory = () => {
    const record = structuredClone(rawAuthoritative);
    record.terrainAvailable = false;
    return record;
  };
  const tampered = () => ({
    ...structuredClone(validRecord),
    classification: 'missing-terrain-failure-fallback-zero',
  });

  const validationCases = [
    {
      id: 'bare-ground-zero',
      input: bare,
      expectedCode: 'terrain-provenance-missing-fields',
    },
    {
      id: 'missing-source-field',
      input: missingField,
      expectedCode: 'terrain-provenance-missing-fields',
    },
    {
      id: 'contradictory-terrain-flags',
      input: contradictory,
      expectedCode: 'terrain-provenance-contradiction',
    },
    {
      id: 'tampered-canonical-classification',
      input: tampered,
      expectedCode: 'terrain-provenance-record-mismatch',
    },
  ].map((entry) => {
    const validation = validateJumpGroundProvenance(entry.input());
    const error = captureError(() => normalizeJumpGroundProvenance(entry.input()));
    const create = evaluateBlockedPredictionCase({
      id: `${entry.id}-create`,
      invalidSupport: entry.input,
      operation: 'create',
    });
    const begin = evaluateBlockedPredictionCase({
      id: `${entry.id}-begin`,
      invalidSupport: entry.input,
      operation: 'begin',
    });
    const step = evaluateBlockedPredictionCase({
      id: `${entry.id}-step`,
      invalidSupport: entry.input,
      operation: 'step',
    });
    const actualCode = validation.code
      ?? error?.code
      ?? create.code
      ?? begin.code
      ?? step.code;
    if (
      validation.ok !== false
      || actualCode !== entry.expectedCode
      || create.blocked !== true
      || create.code !== entry.expectedCode
      || begin.blocked !== true
      || begin.code !== entry.expectedCode
      || begin.stateUnchanged !== true
      || step.blocked !== true
      || step.code !== entry.expectedCode
      || step.stateUnchanged !== true
    ) {
      throw new Error(`RF-W046 fail-closed case failed: ${entry.id}`);
    }
    return {
      id: entry.id,
      expectedCode: entry.expectedCode,
      validation,
      normalizeError: error,
      create,
      begin,
      step,
    };
  });

  const gates = [
    {
      id: 'bare-resolve-ground-value',
      expectedCode: 'terrain-provenance-invalid-record',
      error: captureError(() => resolveJumpGroundValue(bare())),
    },
    {
      id: 'bare-authoritative-ground-gate',
      expectedCode: 'terrain-provenance-invalid-record',
      error: captureError(() => isJumpGroundAuthoritative(bare())),
    },
    {
      id: 'bare-authoritative-zero-gate',
      expectedCode: 'terrain-provenance-invalid-record',
      error: captureError(() => isAuthoritativeJumpTerrainZero(bare())),
    },
    {
      id: 'bare-provenance-summary',
      expectedCode: 'terrain-provenance-invalid-record',
      error: captureError(() => jumpGroundProvenanceSummary(bare())),
    },
    {
      id: 'tampered-record-ground-value',
      expectedCode: 'terrain-provenance-record-mismatch',
      error: captureError(() => resolveJumpGroundValue(tampered())),
    },
  ];
  for (const gate of gates) {
    if (gate.error?.code !== gate.expectedCode) {
      throw new Error(`RF-W046 gate failed: ${gate.id}`);
    }
  }

  return {
    validationCases,
    gates,
    summary: {
      validationCases: validationCases.length,
      gates: gates.length,
      allRejected: true,
      stateMutationCount: 0,
    },
  };
}

function markerEvidence(sourceText, marker) {
  const lines = sourceText.split(/\r?\n/);
  const index = lines.findIndex((line) => line.includes(marker));
  return {
    marker,
    present: index >= 0,
    line: index >= 0 ? index + 1 : null,
  };
}

function inspectConsumerWiring() {
  const sources = CONSUMER_SOURCES.map((spec) => {
    const identity = fileIdentity(spec.path);
    const markers = spec.markers.map((marker) => (
      markerEvidence(identity.text, marker)
    ));
    const resolvedCalls = spec.callPattern
      ? identity.text.split(spec.callPattern).length - 1
      : 0;
    if (
      markers.some((entry) => entry.present !== true)
      || resolvedCalls < spec.minimumResolvedCalls
    ) {
      throw new Error(`RF-W046 consumer wiring marker drift: ${spec.id}`);
    }
    return {
      id: spec.id,
      sourcePath: identity.path,
      sourceBytes: identity.bytes,
      sourceLines: identity.lines,
      sourceSha256: identity.sha256,
      markers,
      resolvedCallCount: resolvedCalls,
      minimumResolvedCalls: spec.minimumResolvedCalls,
      auditPassed: true,
    };
  });
  const gameApp = fileIdentity('gayax-web/public/game-app.js');
  const jumpPrediction = fileIdentity('gayax-web/public/jump-prediction.js');
  const legacyHelperConsumers = [
    {
      id: 'game-app-no-legacy-resolveBaseOnlySupportState',
      present:
        gameApp.text.includes('resolveBaseOnlySupportState(')
        || gameApp.text.includes('resolveBaseOnlySupportState;'),
    },
    {
      id: 'jump-prediction-no-legacy-resolveBaseOnlySupportState',
      present:
        jumpPrediction.text.includes('resolveBaseOnlySupportState(')
        || jumpPrediction.text.includes('resolveBaseOnlySupportState;'),
    },
  ];
  if (legacyHelperConsumers.some((entry) => entry.present)) {
    throw new Error('RF-W046 legacy jump helper still consumed');
  }
  return {
    sources,
    legacyHelperConsumers,
    summary: {
      consumerCount: sources.length,
      allMarkersPresent: true,
      legacyHelperConsumerCount: 0,
    },
  };
}

function inspectEvidenceBoundary() {
  const inputs = EVIDENCE_INPUTS.map((relativePath) => {
    const identity = fileIdentity(relativePath);
    return publicFileIdentity(identity);
  });
  const w038Matrix = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, EVIDENCE_INPUTS[1]),
      'utf8',
    ),
  );
  const entries = new Map(
    w038Matrix.entries.map((entry) => [String(entry.zoneId), entry]),
  );
  for (const zoneId of RF_W046_FALLBACK_ZERO_ZONE_IDS) {
    const entry = entries.get(zoneId);
    if (
      !entry
      || entry.terrainAvailable !== false
      || entry.server?.ground !== 0
      || entry.server?.usedCode2 !== false
      || entry.server?.appliedBaseHeightWorld !== null
      || entry.server?.blocker?.code !== 'terrain-unavailable'
    ) {
      throw new Error(`RF-W046 W038 missing-terrain boundary drift: ${zoneId}`);
    }
  }
  const zero = entries.get('410');
  if (
    !zero
    || zero.terrainAvailable !== true
    || zero.server?.ground !== 0
    || zero.server?.returnCode !== 2
    || zero.server?.usedCode2 !== true
    || zero.server?.appliedBaseHeightWorld !== 0
    || zero.server?.blocker !== null
  ) {
    throw new Error('RF-W046 W038 Zone 410 boundary drift');
  }
  return {
    inputs,
    fallbackZeroZoneIds: [...RF_W046_FALLBACK_ZERO_ZONE_IDS],
    authoritativeZeroZoneIds: [...RF_W046_AUTHORITATIVE_ZERO_ZONE_IDS],
    authoritativeHeightWitness: {
      ...RF_W046_AUTHORITATIVE_HEIGHT_WITNESS,
    },
    heightOnlyRecoveryPromoted: false,
    rule:
      'ground=0 只有在 terrainAvailable=true、returnCode=2、usedCode2=true 且 appliedBaseHeightWorld=0 时才是权威零；缺失地形的 0 必须保留 terrain-unavailable blocker。',
  };
}

function buildPhysicalConstantsWitness() {
  const physics = resolveJumpPhysics({});
  const values = {
    worldJumpInitialSpeedAt100: WORLD_JUMP_INITIAL_SPEED_AT_100,
    worldJumpGravity: WORLD_JUMP_GRAVITY,
    landingCooldownMs: JUMP_PHYSICS_DEFAULTS.landingCooldownMs,
    groundSnapDistance: JUMP_PHYSICS_DEFAULTS.groundSnapDistance,
    predictionInitialSpeed: JUMP_PREDICTION_DEFAULT_RULES.initialSpeed,
    predictionGravity: JUMP_PREDICTION_DEFAULT_RULES.gravity,
    predictionLandingCooldownMs:
      JUMP_PREDICTION_DEFAULT_RULES.landingCooldownMs,
    resolvedInitialSpeed: physics.initialSpeed,
    resolvedGravity: physics.gravity,
  };
  if (
    values.worldJumpInitialSpeedAt100 !== 25
    || values.worldJumpGravity !== 49
    || values.landingCooldownMs !== 100
    || values.groundSnapDistance !== 1.2
    || values.predictionInitialSpeed !== 25
    || values.predictionGravity !== 49
    || values.predictionLandingCooldownMs !== 100
    || values.resolvedInitialSpeed !== 25
    || values.resolvedGravity !== 49
  ) {
    throw new Error('RF-W046 speed/gravity/cooldown constants changed');
  }
  return values;
}

function buildResidualRegister() {
  return {
    schema: RF_W046_RESIDUAL_REGISTER_SCHEMA,
    workItem: RF_W046_WORK_ITEM,
    issue: RF_W046_ISSUE,
    issueNumber: RF_W046_ISSUE_NUMBER,
    round: RF_W046_ROUND,
    generatedAt: RF_W046_GENERATED_AT,
    status: 'offline-wiring-verified-runtime-residuals-open',
    staticOnly: false,
    offlineVerifierOnly: true,
    runtimeClaim: false,
    supersedes: [
      {
        workItem: 'RF-W045',
        residualId: 'RF-W045-R01',
        scope: 'jump-consumer-provenance-wiring',
        status: 'superseded-by-rf-w046-offline-wiring',
        consumerProvenanceWired: true,
        remainingRuntimeTrackedBy: [
          'RF-W046-R01',
          'RF-W046-R03',
        ],
      },
    ],
    residuals: RF_W046_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      status: 'open',
    })),
  };
}

function buildContract({
  fixtures,
  serverClientParity,
  jumpPhysicsWitnesses,
  predictionWitnesses,
  predictionFallbackWitness,
  failClosed,
  consumerWiring,
  evidenceBoundary,
  physicalConstants,
  matrix,
}) {
  const classificationCounts = {};
  for (const entry of fixtures) {
    classificationCounts[entry.record.classification] =
      (classificationCounts[entry.record.classification] ?? 0) + 1;
  }
  const matrixSha256 = sha256(
    Buffer.from(prettyJson(matrix)),
  );
  return {
    schema: RF_W046_CONTRACT_SCHEMA,
    verifierSchema: RF_W046_VERIFIER_SCHEMA,
    helperSchema: RF_W046_HELPER_SCHEMA,
    workItem: RF_W046_WORK_ITEM,
    issue: RF_W046_ISSUE,
    issueNumber: RF_W046_ISSUE_NUMBER,
    round: RF_W046_ROUND,
    generatedAt: RF_W046_GENERATED_AT,
    status: 'full-jump-provenance-wiring-verified-offline-runtime-open',
    staticOnly: false,
    offlineVerifierOnly: true,
    runtimeClaim: false,
    scope: [...RF_W046_SCOPE],
    assertionNames: [...RF_W046_ASSERTION_NAMES],
    evidenceBoundary,
    physicalConstants,
    fixtureSummary: {
      total: fixtures.length,
      fallbackZero: classificationCounts[
        'missing-terrain-failure-fallback-zero'
      ] ?? 0,
      authoritativeZero: classificationCounts[
        'authoritative-terrain-zero'
      ] ?? 0,
      authoritativeHeight: classificationCounts[
        'authoritative-terrain-height'
      ] ?? 0,
      missingFallbackNonzero: classificationCounts[
        'missing-terrain-failure-fallback'
      ] ?? 0,
      classificationCounts,
      serverClientParityCount: serverClientParity.length,
      serverClientParityAllPassed:
        serverClientParity.every((entry) => entry.parity === true),
      jumpPhysicsWitnessCount: jumpPhysicsWitnesses.length,
      predictionWitnessCount: predictionWitnesses.length,
      expectedVerified: true,
    },
    predictionFallbackWitness,
    failClosedSummary: failClosed.summary,
    consumerWiringSummary: consumerWiring.summary,
    consumerWiring,
    w045Supersession: {
      residualId: 'RF-W045-R01',
      offlineConsumerWiringClosed: true,
      consumerProvenanceWired: true,
      historicalW045ArtifactsRewritten: false,
      runtimeResidualsStillOpen: ['RF-W046-R01', 'RF-W046-R03'],
    },
    matrixSha256,
  };
}

function buildMatrix({
  fixtures,
  serverClientParity,
  jumpPhysicsWitnesses,
  predictionWitnesses,
  predictionFallbackWitness,
  failClosed,
}) {
  return {
    schema: RF_W046_MATRIX_SCHEMA,
    workItem: RF_W046_WORK_ITEM,
    issue: RF_W046_ISSUE,
    round: RF_W046_ROUND,
    generatedAt: RF_W046_GENERATED_AT,
    fixtures,
    serverClientParity,
    jumpPhysicsWitnesses,
    predictionWitnesses,
    predictionFallbackWitness,
    failClosed,
  };
}

function renderReport(contract, matrix, residualRegister) {
  const row = (cells) => `| ${cells.join(' | ')} |`;
  const fixtureRows = Object.entries(
    contract.fixtureSummary.classificationCounts,
  )
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([classification, count]) => row([
      `\`${classification}\``,
      String(count),
    ]))
    .join('\n');
  const parityRows = matrix.serverClientParity
    .map((entry) => row([
      `\`${entry.id}\``,
      entry.parity ? 'PASS' : 'FAIL',
      `\`${entry.classification}\``,
      String(entry.ground),
    ]))
    .join('\n');
  const failureRows = matrix.failClosed.validationCases
    .map((entry) => row([
      `\`${entry.id}\``,
      `\`${entry.expectedCode}\``,
      entry.begin.stateUnchanged ? 'unchanged' : 'MUTATED',
      entry.step.stateUnchanged ? 'unchanged' : 'MUTATED',
    ]))
    .join('\n');
  const consumerRows = contract.consumerWiring.sources
    .map((entry) => row([
      `\`${entry.id}\``,
      `\`${entry.sourcePath}\``,
      `${entry.markers.length}/${entry.markers.length}`,
      String(entry.resolvedCallCount),
    ]))
    .join('\n');
  const residualRows = residualRegister.residuals
    .map((entry) => row([
      `\`${entry.id}\``,
      `\`${entry.area}\``,
      `\`${entry.boundary}\``,
      entry.nextStep,
    ]))
    .join('\n');
  const constants = contract.physicalConstants;
  return `---
title: RF-W046 跳跃链完整地形来源迁移与权威零回归
date: ${RF_W046_DATE}
status: offline-verifier-passed-runtime-residuals-open
workItem: ${RF_W046_WORK_ITEM}
issue: ${RF_W046_ISSUE}
round: ${RF_W046_ROUND}
offlineVerifierOnly: true
runtimeClaim: false
---

# RF-W046 跳跃链完整地形来源迁移与权威零回归

> [!summary]
> 本轮把跳跃链从纯数值地面迁移到完整 RF-W045 来源记录：\`jump-physics\`、\`jump-prediction\`、\`predicted-movement\`、\`game-app\` 与 \`realtime\` 均保留分类、blocker、returnCode 与 appliedBaseHeightWorld。缺失地形 \`120/220/320/520\` 的失败回退零与 Zone \`410\` 的 code 2 权威零继续严格分离；裸 \`{ ground: 0 }\`、缺字段、矛盾与篡改记录全部失败闭合。

## 原版定位与证据边界

- RR-W006D：原版跳跃初速等价 \`500 * (rating / 100)^0.25\`，重力 \`980\`，经 20:1 世界缩放保持 \`25/49\`；评级来自 \`effectiveMoveSpeed\`。
- RR-W006F：同 tick 先水平移动/碰撞更新 X/Y，再采样当前支撑 Y；仅 \`ground > predictedZ\` 落地，相等仍保持空中。
- RF-W038 / RF-W041：Zone \`120/220/320/520\` 为 \`terrainAvailable=false\`、\`ground=0\`、\`fallbackGround=0\`、\`returnCode=null\`、\`usedCode2=false\`、\`blocker.code="terrain-unavailable"\`；Zone \`410\` 为 \`returnCode=2\`、\`usedCode2=true\`、\`appliedBaseHeightWorld=0\`。
- 本轮未新增原版二进制动态取证；原版定位来自既有 A 级链与冻结输入，不能把本地浏览器/离线夹具称为原版逐帧 1:1。

## 实现要求与接线

1. 跳跃物理的 \`initialize/reset/start/step\` 均调用完整来源解析器，写入 \`entity.z\`、\`entity.groundProvenance\` 与 \`entity.terrainSupport\`；\`stepJumpState(..., includeSupportState=true)\` 返回 \`supportProvenance\`。
2. 跳跃预测在 \`create/begin/step\` 接受完整 \`groundSupport\`；缺字段、矛盾或篡改记录必须以 \`terrain-provenance-invalid\` 阻断，且不得修改既有状态。
3. \`game-app\` 的 \`jumpGroundForActor\` 必须生成并保存完整 \`jumpGroundProvenance\`；发送跳跃、重置预测、死亡与预测步进均传递完整来源，而不是只传数值。
4. \`stepPrediction\` 在没有地形采样时保留显式 \`fallbackGround\`，不得静默退回 \`0\`。
5. 速度和重力固定为 \`${constants.resolvedInitialSpeed}/${constants.resolvedGravity}\`、落地冷却 \`${constants.landingCooldownMs} ms\`；本轮不修改物理手感常量。

| 消费者 | 源码 | 标记 | resolved 调用 |
| --- | --- | ---: | ---: |
${consumerRows}

## 夹具矩阵

来源矩阵共 **${contract.fixtureSummary.total}** 条，分类如下：

| 分类 | 数量 |
| --- | ---: |
${fixtureRows}

Server/client 来源一致性（仅剔除 \`fixtureId/channel\`）：

| 场景 | 一致性 | 分类 | ground |
| --- | --- | --- | ---: |
${parityRows}

- \`120/220/320/520\` 的 server/client 与真实 \`jump-physics\` 夹具均保持 \`missing-terrain-failure-fallback-zero\`，\`authoritativeGround=false\`，\`isAuthoritativeJumpTerrainZero=false\`。
- Zone \`410\` 在 \`fallbackGround=0\` 与 \`999\` 下均保持 \`authoritative-terrain-zero\`，证明权威零来自 code 2 来源链而非数值猜测。
- Zone \`199\` 真实样本 \`(${RF_W046_AUTHORITATIVE_HEIGHT_WITNESS.x}, ${RF_W046_AUTHORITATIVE_HEIGHT_WITNESS.y})\` 保持 \`${RF_W046_AUTHORITATIVE_HEIGHT_WITNESS.expectedGround}\` 权威高度与 20:1 支撑来源。
- \`stepPrediction\` 在无地形采样时保留显式回退地面 \`${matrix.predictionFallbackWitness.fallbackInput}\`，结果仍为 \`terrain-unavailable\` 非权威来源。
- 真实预测步进使用 \`vz=25\`、\`g=49\`；50 ms 后高度严格等于解析轨迹，来源记录在起跳与空中步进后均保持不变。

## 失败断言

| 失败夹具 | 预期错误码 | begin 状态 | step 状态 |
| --- | --- | --- | --- |
${failureRows}

- 裸 \`{ ground: 0 }\`：\`terrain-provenance-missing-fields\`；删除 \`source\` 同码。
- 矛盾 \`terrainAvailable/usedCode2\`：\`terrain-provenance-contradiction\`。
- 篡改规范记录 classification：\`terrain-provenance-record-mismatch\`，不再因重新规范化而误放行。
- 纯数值载荷进入 \`resolveJumpGroundValue/isJumpGroundAuthoritative/isAuthoritativeJumpTerrainZero/jumpGroundProvenanceSummary\` 均为 \`terrain-provenance-invalid-record\`。
- 全部失败分支的预测状态零变更：\`stateMutationCount=${matrix.failClosed.summary.stateMutationCount}\`。

## 残余与回退

本轮在离线消费者接线范围替代 \`RF-W045-R01\`；不重写 RF-W045 历史产物，也不宣称运行态完全闭合。

| 残余 | 领域 | 边界 | 下一步 |
| --- | --- | --- | --- |
${residualRows}

回退规则：字段缺失、来源矛盾或记录被篡改时必须保持阻断并保留旧状态；不得退回到“只比较数值 ground”的路径，也不得将缺失地形的失败回退 0 升格为权威零。物理常量如出现意外漂移，立即停止发布并保留上一版已知基线。

## 验收

- \`node scripts/verify-rf-w046-jump-terrain-provenance.mjs --write\`
- \`node scripts/verify-rf-w046-jump-terrain-provenance.mjs\`
- \`node --test --test-reporter=spec test/rf-w046-jump-terrain-provenance.test.js\`
- exact-set 固定 5 项：\`contract.json\`、\`manifest.json\`、\`matrix.json\`、\`report.md\`、\`residual-register.json\`。
- 本目录为离线确定性验证；原生浏览器轨迹见证与截图单独归档，不伪称原版在线 1:1。
`;
}

function contentBuffersFromObjects(contents) {
  return new Map([
    ['contract.json', Buffer.from(prettyJson(contents.contract))],
    ['matrix.json', Buffer.from(prettyJson(contents.matrix))],
    ['report.md', Buffer.from(contents.reportMarkdown)],
    [
      'residual-register.json',
      Buffer.from(prettyJson(contents.residualRegister)),
    ],
  ]);
}

function manifestForContentBuffers(contentBuffers) {
  const contentNames = [...contentBuffers.keys()].sort();
  return {
    schema: RF_W046_MANIFEST_SCHEMA,
    workItem: RF_W046_WORK_ITEM,
    issue: RF_W046_ISSUE,
    round: RF_W046_ROUND,
    generatedAt: RF_W046_GENERATED_AT,
    selfExcluded: true,
    exactSet: true,
    artifactNames: [...RF_W046_VERIFIER_ARTIFACT_NAMES],
    contentNames,
    artifacts: contentNames.map((name) => (
      artifactIdentity(name, contentBuffers.get(name))
    )),
  };
}

function buildArtifactBuffersFromBundle(bundle) {
  const contentBuffers = contentBuffersFromObjects(bundle);
  const manifest = manifestForContentBuffers(contentBuffers);
  const allBuffers = new Map(contentBuffers);
  allBuffers.set('manifest.json', Buffer.from(prettyJson(manifest)));
  return { allBuffers, manifest };
}

export function createRfW046Bundle() {
  const {
    fixtures,
    serverClientParity,
    anchors: _anchors,
  } = buildFixtureCollection();
  const jumpPhysicsWitnesses = buildJumpPhysicsWitnesses();
  const predictionWitnesses = buildPredictionWitnesses(fixtures);
  const predictionFallbackWitness = buildPredictionFallbackWitness();
  const failClosed = buildFailClosedMatrix(fixtures);
  const consumerWiring = inspectConsumerWiring();
  const evidenceBoundary = inspectEvidenceBoundary();
  const physicalConstants = buildPhysicalConstantsWitness();
  const matrix = buildMatrix({
    fixtures,
    serverClientParity,
    jumpPhysicsWitnesses,
    predictionWitnesses,
    predictionFallbackWitness,
    failClosed,
  });
  const contract = buildContract({
    fixtures,
    serverClientParity,
    jumpPhysicsWitnesses,
    predictionWitnesses,
    predictionFallbackWitness,
    failClosed,
    consumerWiring,
    evidenceBoundary,
    physicalConstants,
    matrix,
  });
  const residualRegister = buildResidualRegister();
  const reportMarkdown = renderReport(contract, matrix, residualRegister);
  const contentBuffers = contentBuffersFromObjects({
    contract,
    matrix,
    reportMarkdown,
    residualRegister,
  });
  const manifest = manifestForContentBuffers(contentBuffers);
  return {
    contract,
    matrix,
    residualRegister,
    reportMarkdown,
    manifest,
  };
}

function assertContractInvariants(contract) {
  if (
    !contract
    || contract.schema !== RF_W046_CONTRACT_SCHEMA
    || contract.helperSchema !== RF_W046_HELPER_SCHEMA
    || contract.workItem !== RF_W046_WORK_ITEM
    || contract.issue !== RF_W046_ISSUE
    || contract.round !== RF_W046_ROUND
    || contract.generatedAt !== RF_W046_GENERATED_AT
    || contract.runtimeClaim !== false
  ) {
    throw new Error('RF-W046 contract identity mismatch');
  }
  if (
    canonicalJson(contract.assertionNames)
      !== canonicalJson(RF_W046_ASSERTION_NAMES)
  ) {
    throw new Error('RF-W046 assertion list mismatch');
  }
  if (
    contract.fixtureSummary.fallbackZero !== 8
    || contract.fixtureSummary.authoritativeZero !== 4
    || contract.fixtureSummary.authoritativeHeight !== 2
    || contract.fixtureSummary.missingFallbackNonzero !== 1
    || contract.fixtureSummary.total !== 15
    || contract.fixtureSummary.serverClientParityAllPassed !== true
    || contract.fixtureSummary.serverClientParityCount !== 7
    || contract.fixtureSummary.jumpPhysicsWitnessCount !== 6
    || contract.fixtureSummary.predictionWitnessCount !== 6
  ) {
    throw new Error('RF-W046 fixture summary mismatch');
  }
  if (
    contract.w045Supersession.residualId !== 'RF-W045-R01'
    || contract.w045Supersession.consumerProvenanceWired !== true
    || contract.w045Supersession.historicalW045ArtifactsRewritten !== false
  ) {
    throw new Error('RF-W046 W045 supersession mismatch');
  }
  return true;
}

function assertMatrixInvariants(matrix, contract) {
  if (
    !matrix
    || matrix.schema !== RF_W046_MATRIX_SCHEMA
    || matrix.workItem !== RF_W046_WORK_ITEM
    || matrix.issue !== RF_W046_ISSUE
    || matrix.round !== RF_W046_ROUND
    || matrix.generatedAt !== RF_W046_GENERATED_AT
  ) {
    throw new Error('RF-W046 matrix identity mismatch');
  }
  if (
    matrix.fixtures.length !== 15
    || matrix.fixtures.some(
      (entry) => validateJumpGroundProvenance(entry.record).ok !== true,
    )
    || matrix.serverClientParity.length !== 7
    || matrix.serverClientParity.some((entry) => entry.parity !== true)
    || matrix.jumpPhysicsWitnesses.length !== 6
    || matrix.predictionWitnesses.length !== 6
    || matrix.failClosed.validationCases.length !== 4
    || matrix.failClosed.gates.length !== 5
    || matrix.failClosed.summary.stateMutationCount !== 0
  ) {
    throw new Error('RF-W046 matrix content mismatch');
  }
  if (
    contract.matrixSha256
      !== sha256(Buffer.from(prettyJson(matrix)))
  ) {
    throw new Error('RF-W046 contract matrix hash mismatch');
  }
  return true;
}

function assertResidualRegisterInvariants(register) {
  if (
    !register
    || register.schema !== RF_W046_RESIDUAL_REGISTER_SCHEMA
    || register.workItem !== RF_W046_WORK_ITEM
    || register.round !== RF_W046_ROUND
    || register.generatedAt !== RF_W046_GENERATED_AT
    || register.runtimeClaim !== false
    || register.residuals.length !== RF_W046_RESIDUAL_SPECS.length
    || register.residuals.some((entry) => entry.status !== 'open')
  ) {
    throw new Error('RF-W046 residual register mismatch');
  }
  if (
    register.supersedes.length !== 1
    || register.supersedes[0].residualId !== 'RF-W045-R01'
    || register.supersedes[0].consumerProvenanceWired !== true
  ) {
    throw new Error('RF-W046 supersession record mismatch');
  }
  return true;
}

export function verifyRfW046BundleIntegrity(bundle) {
  const mismatches = [];
  try {
    assertContractInvariants(bundle?.contract);
  } catch (error) {
    mismatches.push({
      code: 'contract-invariant-failed',
      message: error.message,
    });
  }
  try {
    assertMatrixInvariants(bundle?.matrix, bundle?.contract);
  } catch (error) {
    mismatches.push({
      code: 'matrix-invariant-failed',
      message: error.message,
    });
  }
  try {
    assertResidualRegisterInvariants(bundle?.residualRegister);
  } catch (error) {
    mismatches.push({
      code: 'residual-invariant-failed',
      message: error.message,
    });
  }
  const expected = createRfW046Bundle();
  for (const key of [
    'contract',
    'matrix',
    'residualRegister',
    'manifest',
  ]) {
    if (!isDeepStrictEqual(bundle?.[key], expected[key])) {
      mismatches.push({
        code: `${key}-mismatch`,
        key,
      });
    }
  }
  if (bundle?.reportMarkdown !== expected.reportMarkdown) {
    mismatches.push({
      code: 'report-markdown-mismatch',
      field: 'reportMarkdown',
    });
  }
  return {
    ok: mismatches.length === 0,
    mismatches,
    checkedAssertions: RF_W046_ASSERTION_NAMES.length,
    offlineVerifierOnly: true,
    runtimeClaim: false,
  };
}

export function verifyRfW046OutputDirectory(
  directory = RF_W046_OUTPUT_DIRECTORY,
  { bundle = createRfW046Bundle() } = {},
) {
  const mismatches = [];
  if (!fs.existsSync(directory)) {
    return {
      ok: false,
      exactSet: false,
      checkedFiles: RF_W046_VERIFIER_ARTIFACT_NAMES.length,
      mismatches: [{
        code: 'output-directory-missing',
        artifact: null,
        directory: normalizeRelative(directory),
      }],
    };
  }
  const actualNames = fs.readdirSync(directory).sort();
  const expectedNames = [...RF_W046_VERIFIER_ARTIFACT_NAMES].sort();
  const exactSet = isDeepStrictEqual(actualNames, expectedNames);
  if (!exactSet) {
    mismatches.push({
      code: 'exact-set-mismatch',
      artifact: null,
      actual: actualNames,
      expected: expectedNames,
    });
  }
  const integrity = verifyRfW046BundleIntegrity(bundle);
  if (!integrity.ok) {
    mismatches.push({
      code: 'bundle-integrity-failed',
      artifact: null,
      details: integrity.mismatches,
    });
  }
  const { allBuffers, manifest } = buildArtifactBuffersFromBundle(bundle);
  for (const name of expectedNames) {
    const filePath = path.join(directory, name);
    if (!fs.existsSync(filePath)) {
      mismatches.push({
        code: 'artifact-missing',
        artifact: name,
      });
      continue;
    }
    const actual = fs.readFileSync(filePath);
    const expected = allBuffers.get(name);
    if (!expected || !actual.equals(expected)) {
      mismatches.push({
        code: 'artifact-bytes-mismatch',
        artifact: name,
        actualBytes: actual.length,
        expectedBytes: expected?.length ?? null,
        actualSha256: sha256(actual),
        expectedSha256: expected ? sha256(expected) : null,
      });
    }
  }
  if (fs.existsSync(path.join(directory, 'manifest.json'))) {
    const actualManifest = JSON.parse(
      fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'),
    );
    if (!isDeepStrictEqual(actualManifest, manifest)) {
      mismatches.push({
        code: 'manifest-content-mismatch',
        artifact: 'manifest.json',
      });
    }
    if (
      Array.isArray(actualManifest.artifacts)
      && actualManifest.artifacts.some(
        (entry) => entry?.path === 'manifest.json',
      )
    ) {
      mismatches.push({
        code: 'manifest-self-reference',
        artifact: 'manifest.json',
      });
    }
  }
  return {
    ok: mismatches.length === 0,
    exactSet,
    checkedFiles: expectedNames.length,
    mismatches,
  };
}

export function writeRfW046Artifacts(
  directory = RF_W046_OUTPUT_DIRECTORY,
  { bundle = createRfW046Bundle() } = {},
) {
  if (fs.existsSync(directory)) {
    const unexpected = fs.readdirSync(directory).filter(
      (name) => !RF_W046_VERIFIER_ARTIFACT_NAMES.includes(name),
    );
    if (unexpected.length > 0) {
      throw new Error(
        `RF-W046 output directory contains unexpected entries: ${unexpected.join(', ')}`,
      );
    }
  } else {
    fs.mkdirSync(directory, { recursive: true });
  }
  const { allBuffers } = buildArtifactBuffersFromBundle(bundle);
  for (const name of RF_W046_VERIFIER_ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(directory, name), allBuffers.get(name));
  }
  const readback = verifyRfW046OutputDirectory(directory, { bundle });
  if (!readback.ok) {
    throw new Error(
      `RF-W046 write readback failed: ${canonicalJson(readback.mismatches)}`,
    );
  }
  return {
    ok: true,
    files: RF_W046_VERIFIER_ARTIFACT_NAMES.map((name) => (
      artifactIdentity(name, allBuffers.get(name))
    )),
    checkedFiles: RF_W046_VERIFIER_ARTIFACT_NAMES.length,
    readback,
  };
}

export function parseRfW046VerifierArgs(argv = []) {
  let write = false;
  for (const argument of argv) {
    if (argument === '--write') {
      write = true;
      continue;
    }
    throw new Error(`Unknown RF-W046 verifier argument: ${argument}`);
  }
  return { write };
}

export function runRfW046VerifierCli(
  argv = [],
  {
    directory = RF_W046_OUTPUT_DIRECTORY,
    bundle = null,
  } = {},
) {
  const options = parseRfW046VerifierArgs(argv);
  const resolvedBundle = bundle ?? createRfW046Bundle();
  if (options.write) {
    const written = writeRfW046Artifacts(directory, {
      bundle: resolvedBundle,
    });
    return {
      ok: written.readback.ok,
      mode: 'write+readback',
      checkedFiles: written.checkedFiles,
      mismatches: written.readback.mismatches,
      files: written.files,
    };
  }
  const readback = verifyRfW046OutputDirectory(directory, {
    bundle: resolvedBundle,
  });
  return {
    ok: readback.ok,
    mode: 'readback',
    checkedFiles: readback.checkedFiles,
    mismatches: readback.mismatches,
  };
}

if (
  process.argv[1]
  && import.meta.url
    === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    const result = runRfW046VerifierCli(process.argv.slice(2));
    if (!result.ok) {
      console.error(
        `RF-W046 verifier failed: ${canonicalJson(result.mismatches)}`,
      );
      process.exitCode = 1;
    } else {
      console.log(
        `RF-W046 verifier passed: checked=${result.checkedFiles} exactSet=true assertions=${RF_W046_ASSERTION_NAMES.length}`,
      );
    }
  } catch (error) {
    console.error(error?.stack ?? error);
    process.exitCode = 1;
  }
}
