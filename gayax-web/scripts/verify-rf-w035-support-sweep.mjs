#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  ORIGINAL_HORIZONTAL_SWEEP_APPLIED_TO_MOVEMENT,
  ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY,
  ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE,
  ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
  ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON,
  ORIGINAL_HORIZONTAL_SWEEP_PROBE_HALF_SCALE,
  ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN,
  ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
  ORIGINAL_HORIZONTAL_SWEEP_START_LIFT,
  ORIGINAL_HORIZONTAL_SWEEP_STEP_SCALE,
  ORIGINAL_SWEEP_DT_CLAMP,
  ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_FUNCTION_ADDRESS,
  ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_SOURCE,
} from '../public/terrain-collision.js';
import { decodePng } from '../src/magic-frame-analysis.js';
import {
  ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
  ORIGINAL_SUPPORT_DEFAULT_FACTOR,
  ORIGINAL_SUPPORT_FACTORS,
  ORIGINAL_SUPPORT_FUNCTION_ADDRESS,
  ORIGINAL_SUPPORT_LOCAL44_PADDING,
  ORIGINAL_SUPPORT_MODE2_FACTOR,
  ORIGINAL_SUPPORT_QUERY_START_DROP,
  ORIGINAL_SUPPORT_RETURN_CODE_MEANINGS,
  ORIGINAL_SUPPORT_SENTINEL,
  ORIGINAL_SUPPORT_SENTINEL_LIFT,
  ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE,
  ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
  ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT,
  ORIGINAL_SUPPORT_STATE_CAPABILITY,
  ORIGINAL_SUPPORT_STATE_SOURCE,
} from '../src/terrain-height.js';
import {
  RF_W035_BROWSER_SCENARIO_ID,
  RF_W035_BROWSER_SCHEMA,
  RF_W035_GENERATED_AT,
  RF_W035_INTERIOR_ZONE_IDS,
  RF_W035_ISSUE,
  RF_W035_MANIFEST_SCHEMA,
  RF_W035_MATRIX_SCHEMA,
  RF_W035_MISSING_ZONE_IDS,
  RF_W035_OUTDOOR_ZONE_IDS,
  RF_W035_PRE_MAPPING,
  RF_W035_PRESENT_ZONE_IDS,
  RF_W035_RESIDUAL_LEDGER,
  RF_W035_SCHEMA,
  RF_W035_SLOPE_WITNESS,
  RF_W035_STATUS,
  RF_W035_SWEEP_SCHEMA,
  RF_W035_VIEWPORT,
  RF_W035_WITNESSES,
  RF_W035_WORK_ITEM,
  RF_W035_ZONE_IDS,
  buildRfW035SupportMatrix,
  buildRfW035SweepEvidence,
} from './qa-rf-w035-support-sweep.mjs';

export const RF_W035_VERIFIER_WORK_ITEM = 'RF-W035';
export const RF_W035_VERIFIER_ISSUE = '#112';
export const RF_W035_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'browser-witness.json',
  'manifest.json',
  'report.json',
  'report.md',
  'support-matrix.json',
  'sweep-evidence.json',
  'zone299-slope-witness.png',
]);

const BROWSER_JSON = 'browser-witness.json';
const MANIFEST_JSON = 'manifest.json';
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const SUPPORT_MATRIX_JSON = 'support-matrix.json';
const SWEEP_EVIDENCE_JSON = 'sweep-evidence.json';
const SCREENSHOT_PNG = 'zone299-slope-witness.png';
const JSON_ARTIFACT_NAMES = Object.freeze([
  BROWSER_JSON,
  MANIFEST_JSON,
  REPORT_JSON,
  SUPPORT_MATRIX_JSON,
  SWEEP_EVIDENCE_JSON,
]);
const MARKDOWN_ARTIFACT_NAMES = Object.freeze([REPORT_MARKDOWN]);
const EXPECTED_SUPPORT_FIXTURE_IDS = Object.freeze([
  'support-code-2-base-terrain',
  'support-code-0-no-candidate',
  'support-code-3-primary-beyond-default',
  'support-code-4-first-auxiliary-mode2',
  'support-code-1-second-auxiliary-fallback',
  'support-code-5-secondary-attachment',
  'support-spatial-window-and-secondary',
  'support-sentinel-preliminary-hit',
  'support-sentinel-preliminary-miss',
  'support-propagate-save-set-restore',
]);
const EXPECTED_SWEEP_FIXTURE_IDS = Object.freeze([
  'sweep-zero-delta-early-return',
  'sweep-epsilon-clears-unit-minimum-100',
  'sweep-normalize-sample-endpoints',
  'sweep-matrix-three-probes',
  'sweep-probe-offset-float32-order',
  'sweep-distance-default-primary-secondary',
  'sweep-full-displacement',
  'sweep-stop-branch-boundaries',
  'sweep-asymmetric-side-slips',
  'sweep-side-step-scale-without-probe-radius',
  'sweep-preflight-block-and-propagate-restore',
  'sweep-preflight-skip',
  'sweep-query-error-propagate-restore',
  'sweep-clamp-delta-positive-only',
]);
const EXPECTED_FUNCTION_FINGERPRINTS = Object.freeze([
  Object.freeze({
    name: 'FUN_004a41f0',
    address: '0x004a41f0',
    bytes: 32,
    first32BytesSha256:
      '11e3649c52c47f39e00e6c7c63e4a3d0f9d04af9f5485099a6278e77a884a119',
  }),
  Object.freeze({
    name: 'FUN_004a36e0',
    address: '0x004a36e0',
    bytes: 32,
    first32BytesSha256:
      '1592ac54619cc26735c6ed9562c6a5553dc2ed33b610e3662d84b6fe93c329c2',
  }),
  Object.freeze({
    name: 'FUN_004a40c0',
    address: '0x004a40c0',
    bytes: 32,
    first32BytesSha256:
      'e2d00386a1bf90d63ba0e2934479ac2419aacba7cc5970d026146f0c8361baba',
  }),
  Object.freeze({
    name: 'FUN_004a4140',
    address: '0x004a4140',
    bytes: 32,
    first32BytesSha256:
      '5e4b7c188c7090271d3abd5ebcbbe54c742766367a3d0d2bfb7fd4bed1027487',
  }),
  Object.freeze({
    name: 'FUN_004a4cd0',
    address: '0x004a4cd0',
    bytes: 32,
    first32BytesSha256:
      '6523ce3d967f6d15e713c55ce172da5edb41a2462d1ef24f35957425f1e1b8a3',
  }),
  Object.freeze({
    name: 'FUN_005b9a90',
    address: '0x005b9a90',
    bytes: 32,
    first32BytesSha256:
      'daffdae6242177268784c6c91d5464c2c8b89776d78c15dba61e235e2130f55c',
  }),
]);

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w035-support-sweep',
);

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function canonicalize(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.map((entry) => canonicalize(entry));
  if (typeof value !== 'object') return String(value);
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entry]) => entry !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, canonicalize(entry)]),
  );
}

function stableJson(value) {
  return JSON.stringify(canonicalize(value));
}

function stablePrettyJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function sameValue(left, right) {
  return stableJson(left) === stableJson(right);
}

function near(left, right, tolerance = 1e-9) {
  return (
    Number.isFinite(Number(left))
    && Number.isFinite(Number(right))
    && Math.abs(Number(left) - Number(right)) <= tolerance
  );
}

function round(value, digits = 9) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function fileRecord(relativePath, buffer) {
  const binary = relativePath.toLowerCase().endsWith('.png');
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: binary ? null : lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
  };
}

function addMismatch(mismatches, code, details = {}) {
  mismatches.push({ code, ...details });
}

function checkEqual(mismatches, code, actual, expected, details = {}) {
  if (!sameValue(actual, expected)) {
    addMismatch(mismatches, code, { ...details, actual, expected });
  }
}

function checkTruthy(mismatches, code, condition, details = {}) {
  if (!condition) addMismatch(mismatches, code, details);
}

function allBooleansTrue(value) {
  return Boolean(
    value
    && typeof value === 'object'
    && Object.keys(value).length > 0
    && Object.values(value).every((entry) => entry === true),
  );
}

function artifactDisplayLines(record) {
  return record.lines === null ? 'binary' : String(record.lines);
}

function countUniqueColors(data) {
  const seen = new Set();
  for (let offset = 0; offset < data.length; offset += 4) {
    seen.add(data.readUInt32BE(offset));
  }
  return seen.size;
}

function decodeScreenshot(buffer) {
  try {
    const decoded = decodePng(buffer);
    const uniqueColorCount = countUniqueColors(decoded.data);
    const pixelsSha256 = sha256(decoded.data);
    return {
      ok: true,
      analysis: {
        bytes: buffer.length,
        lines: null,
        sha256: sha256(buffer),
        width: decoded.width,
        height: decoded.height,
        bitDepth: decoded.bitDepth,
        colorType: decoded.colorType,
        uniqueColorCount,
        nonSolid: uniqueColorCount > 1,
        pixelsSha256,
      },
    };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || String(error),
    };
  }
}

function expectedSupportConstants() {
  return {
    source: ORIGINAL_SUPPORT_STATE_SOURCE,
    functionAddress: ORIGINAL_SUPPORT_FUNCTION_ADDRESS,
    sentinel: ORIGINAL_SUPPORT_SENTINEL,
    sentinelLift: ORIGINAL_SUPPORT_SENTINEL_LIFT,
    queryStartDrop: ORIGINAL_SUPPORT_QUERY_START_DROP,
    spatialQueryHalfExtent: ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
    spatialQueryDefaultDistance:
      ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE,
    local44Padding: ORIGINAL_SUPPORT_LOCAL44_PADDING,
    clientUnitsPerWorldUnit: ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    factors: {
      half: ORIGINAL_SUPPORT_FACTORS.half,
      mode2: ORIGINAL_SUPPORT_MODE2_FACTOR,
      default: ORIGINAL_SUPPORT_DEFAULT_FACTOR,
    },
    returnCodeMeanings: { ...ORIGINAL_SUPPORT_RETURN_CODE_MEANINGS },
  };
}

function expectedSweepConstants() {
  return {
    source: ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
    functionAddress: ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
    wrapperSource: ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_SOURCE,
    wrapperFunctionAddress:
      ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_FUNCTION_ADDRESS,
    normalizeEpsilon: ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON,
    defaultDistance: ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE,
    safeMargin: ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN,
    startLift: ORIGINAL_HORIZONTAL_SWEEP_START_LIFT,
    probeHalfScale: ORIGINAL_HORIZONTAL_SWEEP_PROBE_HALF_SCALE,
    stepScale: ORIGINAL_HORIZONTAL_SWEEP_STEP_SCALE,
    dtClamp: ORIGINAL_SWEEP_DT_CLAMP,
  };
}

function expectedCapabilities() {
  return {
    support: canonicalize(ORIGINAL_SUPPORT_STATE_CAPABILITY),
    sweep: canonicalize(ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY),
    appliedToMovement: false,
    authoritativeBlockingApplied: false,
    serverJumpIntegration: 'base-only-code2-gate',
    clientUsesSupportContract: false,
    sharedSnapshotEquivalenceClaimed: false,
  };
}

function validateIdentity(mismatches, artifact, filePath) {
  checkEqual(
    mismatches,
    'schema-mismatch',
    artifact?.schema,
    filePath === SUPPORT_MATRIX_JSON
      ? RF_W035_MATRIX_SCHEMA
      : filePath === SWEEP_EVIDENCE_JSON
        ? RF_W035_SWEEP_SCHEMA
        : filePath === BROWSER_JSON
          ? RF_W035_BROWSER_SCHEMA
          : filePath === REPORT_JSON
            ? RF_W035_SCHEMA
            : RF_W035_MANIFEST_SCHEMA,
    { path: filePath, field: 'schema' },
  );
  checkEqual(
    mismatches,
    'identity-mismatch',
    {
      generatedAt: artifact?.generatedAt,
      workItem: artifact?.workItem,
      issue: artifact?.issue,
      status: artifact?.status,
      preMappedRelease: artifact?.preMappedRelease,
    },
    {
      generatedAt: RF_W035_GENERATED_AT,
      workItem: RF_W035_WORK_ITEM,
      issue: RF_W035_ISSUE,
      status: RF_W035_STATUS,
      preMappedRelease: RF_W035_PRE_MAPPING,
    },
    { path: filePath, field: 'identity' },
  );
}

function validateSupportMatrix(mismatches, matrix) {
  if (!matrix || typeof matrix !== 'object') return;
  validateIdentity(mismatches, matrix, SUPPORT_MATRIX_JSON);
  checkEqual(
    mismatches,
    'support-matrix-original-source-mismatch',
    matrix.original,
    {
      clientBinary: {
        relativePath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
        bytes: 4337664,
        sha256:
          '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
        imageBase: '0x00400000',
      },
      functionFingerprints: EXPECTED_FUNCTION_FINGERPRINTS,
    },
    { field: 'original' },
  );
  checkEqual(
    mismatches,
    'support-matrix-constants-mismatch',
    matrix.constants,
    {
      support: expectedSupportConstants(),
      sweep: expectedSweepConstants(),
    },
    { field: 'constants' },
  );
  checkEqual(
    mismatches,
    'support-matrix-capabilities-mismatch',
    matrix.capabilities,
    expectedCapabilities(),
    { field: 'capabilities' },
  );

  const zones = Array.isArray(matrix.zones) ? matrix.zones : [];
  checkEqual(
    mismatches,
    'support-matrix-zone-order-mismatch',
    zones.map((zone) => zone.zoneId),
    [...RF_W035_ZONE_IDS],
    { field: 'zones' },
  );
  checkEqual(
    mismatches,
    'support-matrix-present-zones-mismatch',
    zones
      .filter((zone) => zone.terrainAvailable === true)
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W035_PRESENT_ZONE_IDS].sort(),
    { field: 'zones' },
  );
  checkEqual(
    mismatches,
    'support-matrix-missing-zones-mismatch',
    zones
      .filter((zone) => zone.terrainAvailable === false)
      .map((zone) => zone.zoneId)
      .sort(),
    [...RF_W035_MISSING_ZONE_IDS].sort(),
    { field: 'zones' },
  );
  const witnessByZone = new Map(
    RF_W035_WITNESSES.map((entry) => [entry.zoneId, entry]),
  );
  for (const zone of zones) {
    checkTruthy(
      mismatches,
      'support-matrix-zone-contract-mismatch',
      allBooleansTrue(zone.checks),
      { field: `zones.${zone.zoneId}.checks` },
    );
    if (zone.terrainAvailable) {
      const witness = witnessByZone.get(zone.zoneId);
      checkTruthy(
        mismatches,
        'support-matrix-zone-contract-mismatch',
        Boolean(
          witness
          && zone.witness?.xWorld === witness.x
          && zone.witness?.yWorld === witness.y
          && near(
            zone.witness?.expectedGroundWorld,
            witness.expectedGround,
          )
          && zone.resolved?.returnCode === 2
          && zone.resolved?.branch === 'terrain-base-height'
          && zone.resolved?.heightSource
            === 'server-zoned-height-bilinear-v1'
          && zone.resolved?.appliedToMovement === false
          && zone.resolved?.preliminaryCalled === false
          && zone.resolved?.sentinelRestored === true
          && zone.resolved?.propagateRestored === true
          && near(zone.resolved?.baseHeightWorld, witness.expectedGround)
          && near(zone.resolved?.supportHeightWorld, witness.expectedGround)
        ),
        { field: `zones.${zone.zoneId}.resolved` },
      );
      checkTruthy(
        mismatches,
        'support-matrix-auxiliary-naming-mismatch',
        Boolean(
          zone.checks?.auxiliaryNotNamedWaterOrBridge === true
          && !Object.prototype.hasOwnProperty.call(zone.resolved ?? {}, 'water')
          && !Object.prototype.hasOwnProperty.call(zone.resolved ?? {}, 'bridge')
        ),
        { field: `zones.${zone.zoneId}.resolved` },
      );
    } else {
      checkTruthy(
        mismatches,
        'support-matrix-missing-zone-contract-mismatch',
        Boolean(
          zone.resolved?.reason === 'terrain-unavailable'
          && zone.resolved?.returnCode === null
          && zone.resolved?.supportHeight === null
          && zone.resolved?.baseHeightWorld === null
          && zone.resolved?.supportHeightWorld === null
          && zone.resolved?.appliedToMovement === false
          && zone.terrain?.fabricated === false
        ),
        { field: `zones.${zone.zoneId}.resolved` },
      );
    }
  }
  checkEqual(
    mismatches,
    'support-matrix-summary-mismatch',
    matrix.summary,
    {
      zones: 17,
      presentTerrainZones: 13,
      missingTerrainZones: 4,
      code2Witnesses: 13,
      appliedToMovement: false,
    },
    { field: 'summary' },
  );
  checkTruthy(
    mismatches,
    'support-matrix-checks-mismatch',
    allBooleansTrue(matrix.checks),
    { field: 'checks' },
  );
  checkTruthy(
    mismatches,
    'support-matrix-capability-isolation-mismatch',
    ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT === false
    && ORIGINAL_HORIZONTAL_SWEEP_APPLIED_TO_MOVEMENT === false
    && ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY
      .authoritativeBlockingApplied === false,
  );
}

function validateSweepEvidence(mismatches, sweep) {
  if (!sweep || typeof sweep !== 'object') return;
  validateIdentity(mismatches, sweep, SWEEP_EVIDENCE_JSON);
  checkEqual(
    mismatches,
    'sweep-evidence-authorities-mismatch',
    sweep.authorities,
    {
      support: 'diagnostic-pure-contract',
      horizontalSweep: 'diagnostic-pure-contract',
      appliedToMovement: false,
      authoritativeBlockingApplied: false,
      serverJumpIntegration: 'base-only-code2-gate',
      clientAuthorityChanged: false,
    },
    { field: 'authorities' },
  );
  checkEqual(
    mismatches,
    'sweep-evidence-fixture-ids-mismatch',
    {
      support: Array.isArray(sweep.supportFixtures)
        ? sweep.supportFixtures.map((entry) => entry.id)
        : null,
      sweep: Array.isArray(sweep.sweepFixtures)
        ? sweep.sweepFixtures.map((entry) => entry.id)
        : null,
    },
    {
      support: EXPECTED_SUPPORT_FIXTURE_IDS,
      sweep: EXPECTED_SWEEP_FIXTURE_IDS,
    },
    { field: 'fixtures' },
  );
  checkTruthy(
    mismatches,
    'sweep-evidence-fixture-contract-mismatch',
    Boolean(
      Array.isArray(sweep.supportFixtures)
      && sweep.supportFixtures.every(
        (entry) => entry.passed === true && entry.status === 'A-formula-spec',
      )
      && Array.isArray(sweep.sweepFixtures)
      && sweep.sweepFixtures.every(
        (entry) => entry.passed === true && entry.status === 'A-formula-spec',
      )
    ),
    { field: 'fixtures' },
  );
  checkEqual(
    mismatches,
    'sweep-evidence-jump-integration-mismatch',
    sweep.jumpIntegration?.witness,
    { ...RF_W035_SLOPE_WITNESS },
    { field: 'jumpIntegration.witness' },
  );
  checkEqual(
    mismatches,
    'sweep-evidence-jump-integration-mismatch',
    sweep.jumpIntegration?.actual,
    sweep.jumpIntegration?.expected,
    { field: 'jumpIntegration.actual' },
  );
  checkEqual(
    mismatches,
    'sweep-evidence-jump-integration-mismatch',
    sweep.jumpIntegration?.passed,
    true,
    { field: 'jumpIntegration.passed' },
  );
  checkEqual(
    mismatches,
    'sweep-evidence-jump-integration-mismatch',
    {
      source: sweep.jumpIntegration?.actual?.source,
      defaultRadiusClient:
        sweep.jumpIntegration?.actual?.defaultRadiusClient,
      returnCode: sweep.jumpIntegration?.actual?.returnCode,
      usedCode2: sweep.jumpIntegration?.actual?.usedCode2,
      appliedAuxiliaryOrCollision:
        sweep.jumpIntegration?.actual?.appliedAuxiliaryOrCollision,
      legacyKeys: sweep.jumpIntegration?.actual?.legacyKeys,
      legacyLanded: sweep.jumpIntegration?.actual?.legacyLanded,
      integratedLanded: sweep.jumpIntegration?.actual?.integratedLanded,
      integratedReturnCode:
        sweep.jumpIntegration?.actual?.integratedReturnCode,
      integratedUsedCode2:
        sweep.jumpIntegration?.actual?.integratedUsedCode2,
    },
    {
      source: 'original-client-FUN_004a41f0-base-only-code2',
      defaultRadiusClient: 180,
      returnCode: 2,
      usedCode2: true,
      appliedAuxiliaryOrCollision: false,
      legacyKeys: ['ground', 'landed'],
      legacyLanded: false,
      integratedLanded: true,
      integratedReturnCode: 2,
      integratedUsedCode2: true,
    },
    { field: 'jumpIntegration.actual.contract' },
  );
  checkTruthy(
    mismatches,
    'sweep-evidence-jump-integration-mismatch',
    Boolean(
      near(
        sweep.jumpIntegration?.actual?.ground,
        RF_W035_SLOPE_WITNESS.expectedGround,
      )
      && near(
        sweep.jumpIntegration?.actual?.baseGround,
        RF_W035_SLOPE_WITNESS.expectedGround,
      )
      && near(
        sweep.jumpIntegration?.actual?.legacyGround,
        RF_W035_SLOPE_WITNESS.expectedGround,
      )
      && near(
        sweep.jumpIntegration?.actual?.integratedGround,
        RF_W035_SLOPE_WITNESS.expectedGround,
      )
    ),
    { field: 'jumpIntegration.actual.ground' },
  );
  checkEqual(
    mismatches,
    'sweep-evidence-summary-mismatch',
    sweep.summary,
    {
      supportFixtures: 10,
      supportFixturesPassed: 10,
      sweepFixtures: 14,
      sweepFixturesPassed: 14,
      returnCodesCovered: [0, 1, 2, 3, 4, 5],
      jumpIntegrationPassed: true,
      supportAppliedToMovement: false,
      sweepAppliedToMovement: false,
      authoritativeBlockingApplied: false,
    },
    { field: 'summary' },
  );
  checkTruthy(
    mismatches,
    'sweep-evidence-checks-mismatch',
    allBooleansTrue(sweep.checks),
    { field: 'checks' },
  );
}

function validateBrowserWitness(
  mismatches,
  browser,
  screenshotAnalysis,
) {
  if (!browser || typeof browser !== 'object') return;
  validateIdentity(mismatches, browser, BROWSER_JSON);
  checkEqual(
    mismatches,
    'browser-witness-contract-mismatch',
    {
      viewport: browser.viewport,
      worldId: browser.worldId,
      scenarioId: browser.scenario?.id,
      target: browser.fixture?.target,
      expectedGround: browser.scenario?.expectedGround,
      completed: browser.completed,
    },
    {
      viewport: RF_W035_VIEWPORT,
      worldId: '299',
      scenarioId: RF_W035_BROWSER_SCENARIO_ID,
      target: {
        x: RF_W035_SLOPE_WITNESS.x,
        y: RF_W035_SLOPE_WITNESS.y,
        expectedGround: RF_W035_SLOPE_WITNESS.expectedGround,
      },
      expectedGround: RF_W035_SLOPE_WITNESS.expectedGround,
      completed: true,
    },
    { field: 'identity' },
  );
  checkTruthy(
    mismatches,
    'browser-witness-contract-mismatch',
    Boolean(
      typeof browser.browser?.product === 'string'
      && browser.browser.product.length > 0
      && typeof browser.browser?.version === 'string'
      && browser.browser.version.length > 0
      && browser.browser?.headless === true
      && browser.browser?.renderingPath === 'swiftshader-webgl'
      && browser.fixture?.mode === 'isolated-memory-db-position-fixture'
      && browser.fixture?.snapshotQuantizationTolerance === 0.01
    ),
    { field: 'browser', actual: browser.browser },
  );

  const scenario = browser.scenario;
  const movement = scenario?.movement;
  const expectedGround = RF_W035_SLOPE_WITNESS.expectedGround;
  const computedObservedGround = Number(
    movement?.jumpPrediction?.z ?? movement?.z,
  );
  const computedGroundError = Number.isFinite(computedObservedGround)
    ? Math.abs(computedObservedGround - expectedGround)
    : null;
  checkTruthy(
    mismatches,
    'browser-witness-movement-mismatch',
    Boolean(
      movement
      && near(movement.predictedX, RF_W035_SLOPE_WITNESS.x, 0.01)
      && near(movement.predictedY, RF_W035_SLOPE_WITNESS.y, 0.01)
      && movement.terrainCollisionUsable === true
      && movement.grounded === true
      && movement.jumpPrediction?.grounded === true
      && near(scenario?.observedGround, computedObservedGround, 1e-12)
      && near(scenario?.groundError, computedGroundError, 1e-12)
      && computedGroundError !== null
      && computedGroundError <= 0.1
    ),
    {
      field: 'scenario.movement',
      movement,
      observedGround: scenario?.observedGround,
      groundError: scenario?.groundError,
    },
  );
  checkTruthy(
    mismatches,
    'browser-witness-support-mismatch',
    Boolean(
      scenario?.support?.source
        === 'original-client-FUN_004a41f0-base-only-code2'
      && scenario?.support?.returnCode === 2
      && scenario?.support?.usedCode2 === true
      && scenario?.support?.appliedAuxiliaryOrCollision === false
      && scenario?.support?.stateAppliedToMovement === false
      && near(scenario?.support?.ground, expectedGround, 1e-9)
    ),
    { field: 'scenario.support', actual: scenario?.support },
  );
  checkTruthy(
    mismatches,
    'browser-witness-render-mismatch',
    Boolean(
      scenario?.terrainDraw?.drawn > 0
      && scenario?.terrainDraw?.desired > 0
      && scenario?.terrainDraw?.fallbackDrawn === 0
      && scenario?.trace?.frameCount >= 2
      && scenario?.trace?.snapshots >= 1
      && scenario?.trace?.lastFrame?.grounded === true
      && scenario?.trace?.lastFrame?.terrainCollisionUsable === true
    ),
    {
      field: 'scenario.render',
      terrainDraw: scenario?.terrainDraw,
      trace: {
        frameCount: scenario?.trace?.frameCount,
        snapshots: scenario?.trace?.snapshots,
        lastFrame: scenario?.trace?.lastFrame,
      },
    },
  );
  const diagnostics = scenario?.diagnostics;
  const diagnosticsClean = Boolean(
    diagnostics
    && Array.isArray(diagnostics.consoleErrors)
    && diagnostics.consoleErrors.length === 0
    && Array.isArray(diagnostics.pageErrors)
    && diagnostics.pageErrors.length === 0
    && Array.isArray(diagnostics.requestFailures)
    && diagnostics.requestFailures.length === 0
    && Array.isArray(diagnostics.failedResponses)
    && diagnostics.failedResponses.length === 0
    && Array.isArray(scenario?.serverErrors)
    && scenario.serverErrors.length === 0
  );
  checkTruthy(
    mismatches,
    'browser-witness-diagnostics-mismatch',
    diagnosticsClean,
    { field: 'scenario.diagnostics', diagnostics },
  );
  checkTruthy(
    mismatches,
    'browser-witness-checks-mismatch',
    allBooleansTrue(scenario?.checks)
    && allBooleansTrue(browser.checks),
    {
      scenarioChecks: scenario?.checks,
      checks: browser.checks,
    },
  );
  if (screenshotAnalysis) {
    checkEqual(
      mismatches,
      'screenshot-metadata-mismatch',
      scenario?.screenshot,
      screenshotAnalysis,
      { path: SCREENSHOT_PNG },
    );
  }
}

function buildExpectedReport(matrix, sweep, browser, screenshotAnalysis) {
  const checks = {
    supportMatrixPassed: matrix?.checks?.allPassed === true,
    sweepEvidencePassed: sweep?.checks?.allPassed === true,
    browserWitnessPassed: browser?.checks?.allChecksPassed === true,
    screenshotMatchesViewport: Boolean(
      screenshotAnalysis
      && screenshotAnalysis.width === RF_W035_VIEWPORT.width
      && screenshotAnalysis.height === RF_W035_VIEWPORT.height
    ),
    screenshotNonSolid: screenshotAnalysis?.nonSolid === true,
    diagnosticsClean:
      browser?.scenario?.checks?.diagnosticsClean === true,
    serverErrorsZero:
      browser?.scenario?.checks?.serverErrorsZero === true,
  };
  checks.allChecksPassed = Object.values(checks).every(Boolean);
  return {
    schema: RF_W035_SCHEMA,
    generatedAt: RF_W035_GENERATED_AT,
    workItem: RF_W035_WORK_ITEM,
    issue: RF_W035_ISSUE,
    status: RF_W035_STATUS,
    preMappedRelease: { ...RF_W035_PRE_MAPPING },
    summary: {
      zones: matrix?.summary?.zones,
      presentTerrainZones: matrix?.summary?.presentTerrainZones,
      missingTerrainZones: matrix?.summary?.missingTerrainZones,
      code2Witnesses: matrix?.summary?.code2Witnesses,
      supportFixtures: sweep?.summary?.supportFixtures,
      supportFixturesPassed: sweep?.summary?.supportFixturesPassed,
      sweepFixtures: sweep?.summary?.sweepFixtures,
      sweepFixturesPassed: sweep?.summary?.sweepFixturesPassed,
      returnCodesCovered: sweep?.summary?.returnCodesCovered,
      jumpIntegrationPassed: sweep?.summary?.jumpIntegrationPassed,
      browserWitnesses: 1,
      screenshots: 1,
      diagnosticsClean: checks.diagnosticsClean,
      serverErrors: browser?.scenario?.serverErrors?.length,
      appliedToMovement: false,
      authoritativeBlockingApplied: false,
      allChecksPassed: checks.allChecksPassed,
    },
    capabilities: {
      support: matrix?.capabilities?.support,
      sweep: matrix?.capabilities?.sweep,
      appliedToMovement: false,
      authoritativeBlockingApplied: false,
      serverJumpIntegration: 'base-only-code2-gate',
      clientUsesSupportContract: false,
      sharedSnapshotEquivalenceClaimed: false,
    },
    browser: {
      scenarioId: browser?.scenario?.id,
      worldId: browser?.worldId,
      viewport: browser?.viewport,
      target: browser?.fixture?.target,
      observedGround: browser?.scenario?.observedGround,
      expectedGround: browser?.scenario?.expectedGround,
      groundError: browser?.scenario?.groundError,
      screenshot: browser?.scenario?.screenshot,
      diagnostics: browser?.scenario?.diagnostics,
      serverErrors: browser?.scenario?.serverErrors,
    },
    residualLedger: RF_W035_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
    artifacts: {
      supportMatrix: SUPPORT_MATRIX_JSON,
      sweepEvidence: SWEEP_EVIDENCE_JSON,
      browserWitness: BROWSER_JSON,
      screenshot: SCREENSHOT_PNG,
    },
    checks,
  };
}

function validateReport(mismatches, report, expectedReport) {
  if (!report || typeof report !== 'object') return;
  validateIdentity(mismatches, report, REPORT_JSON);
  if (expectedReport) {
    checkEqual(
      mismatches,
      'report-semantic-mismatch',
      report,
      expectedReport,
      { path: REPORT_JSON },
    );
  }
  checkEqual(
    mismatches,
    'report-residual-ledger-mismatch',
    report.residualLedger,
    RF_W035_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
    { field: 'residualLedger' },
  );
  checkEqual(
    mismatches,
    'report-artifacts-mismatch',
    report.artifacts,
    {
      supportMatrix: SUPPORT_MATRIX_JSON,
      sweepEvidence: SWEEP_EVIDENCE_JSON,
      browserWitness: BROWSER_JSON,
      screenshot: SCREENSHOT_PNG,
    },
    { field: 'artifacts' },
  );
  checkTruthy(
    mismatches,
    'report-checks-mismatch',
    allBooleansTrue(report.checks),
    { field: 'checks', actual: report.checks },
  );
}

function buildExpectedManifest(report, fileRecords) {
  return {
    schema: RF_W035_MANIFEST_SCHEMA,
    generatedAt: RF_W035_GENERATED_AT,
    workItem: RF_W035_WORK_ITEM,
    issue: RF_W035_ISSUE,
    status: RF_W035_STATUS,
    preMappedRelease: { ...RF_W035_PRE_MAPPING },
    artifactContract: {
      expectedArtifactCount: RF_W035_VERIFIER_ARTIFACT_NAMES.length,
      regularFilesOnly: true,
      reportSelfHashIncluded: false,
      selfExcluded: MANIFEST_JSON,
      browserEvidenceKind:
        'fresh-headless-chromium-zone299-support-code2-witness',
    },
    exactFileSet: [...RF_W035_VERIFIER_ARTIFACT_NAMES],
    expectedArtifactCount: RF_W035_VERIFIER_ARTIFACT_NAMES.length,
    files: fileRecords,
    summary: report?.summary,
    repro: {
      write: 'node scripts/qa-rf-w035-support-sweep.mjs --write',
      verify: 'node scripts/verify-rf-w035-support-sweep.mjs --verify',
    },
  };
}

function validateManifest(
  mismatches,
  manifest,
  report,
  expectedReport,
  buffers,
) {
  if (!manifest || typeof manifest !== 'object') return;
  validateIdentity(mismatches, manifest, MANIFEST_JSON);
  const files = Array.isArray(manifest.files) ? manifest.files : [];
  const expectedRecordPaths = RF_W035_VERIFIER_ARTIFACT_NAMES.filter(
    (name) => name !== MANIFEST_JSON,
  );
  const actualRecordPaths = files.map((record) => record?.path);
  checkEqual(
    mismatches,
    'manifest-exact-file-set-mismatch',
    manifest.exactFileSet,
    [...RF_W035_VERIFIER_ARTIFACT_NAMES],
    { field: 'exactFileSet' },
  );
  checkEqual(
    mismatches,
    'manifest-expected-count-mismatch',
    manifest.expectedArtifactCount,
    RF_W035_VERIFIER_ARTIFACT_NAMES.length,
    { field: 'expectedArtifactCount' },
  );
  checkTruthy(
    mismatches,
    'manifest-self-included',
    !files.some((record) => record?.path === MANIFEST_JSON),
    { field: 'files' },
  );
  checkEqual(
    mismatches,
    'manifest-file-records-mismatch',
    actualRecordPaths,
    expectedRecordPaths,
    { field: 'files.path', actual: actualRecordPaths },
  );

  const actualRecords = expectedRecordPaths
    .filter((name) => buffers.has(name))
    .map((name) => fileRecord(name, buffers.get(name)));
  for (const expectedRecord of actualRecords) {
    const manifestRecord = files.find(
      (record) => record?.path === expectedRecord.path,
    );
    if (!manifestRecord) continue;
    if (manifestRecord.bytes !== expectedRecord.bytes) {
      addMismatch(mismatches, 'file-bytes-mismatch', {
        path: expectedRecord.path,
        expected: expectedRecord.bytes,
        actual: manifestRecord.bytes,
      });
    }
    if (manifestRecord.lines !== expectedRecord.lines) {
      addMismatch(mismatches, 'file-lines-mismatch', {
        path: expectedRecord.path,
        expected: expectedRecord.lines,
        actual: manifestRecord.lines,
      });
    }
    if (manifestRecord.sha256 !== expectedRecord.sha256) {
      addMismatch(mismatches, 'file-sha256-mismatch', {
        path: expectedRecord.path,
        expected: expectedRecord.sha256,
        actual: manifestRecord.sha256,
      });
    }
  }

  const reportForManifest = expectedReport ?? report;
  const expectedManifest = buildExpectedManifest(
    reportForManifest,
    actualRecords,
  );
  checkEqual(
    mismatches,
    'manifest-contract-mismatch',
    manifest,
    expectedManifest,
    { path: MANIFEST_JSON },
  );
  if (report && manifest.summary && report.summary) {
    checkEqual(
      mismatches,
      'manifest-report-mismatch',
      manifest.summary,
      report.summary,
      { field: 'summary' },
    );
  }
}

function validateReportMarkdown(
  mismatches,
  markdown,
  report,
  matrix,
  browser,
  buffers,
) {
  if (typeof markdown !== 'string') return;
  const semanticErrors = [];
  const includes = (needle, description) => {
    if (!markdown.includes(needle)) semanticErrors.push(description);
  };
  includes(
    '# RF-W035 支撑状态机与三探针水平扫掠第二切片',
    'title',
  );
  includes(`- Schema：\`${RF_W035_SCHEMA}\``, 'schema');
  includes(
    `- Work Item：\`${RF_W035_WORK_ITEM}\` / Issue \`${RF_W035_ISSUE}\``,
    'work-item',
  );
  includes(`- Status：\`${RF_W035_STATUS}\``, 'status');
  includes(`- Generated At：\`${RF_W035_GENERATED_AT}\``, 'generated-at');
  includes(
    `支撑纯契约 **10/10**、三探针扫掠纯契约 **14/14**、`
      + 'base-only code 2 跳跃接线门禁 **PASS**。',
    'fixture-summary',
  );
  includes(
    'fresh headless Chromium 场景 **1** 个，截图 **1** 张，'
      + 'console/page/request/response/server 错误均为 `0`。',
    'browser-summary',
  );
  includes(
    '所有支撑与三探针结果均保持 `appliedToMovement=false`、'
      + '`authoritativeBlockingApplied=false`',
    'isolation-boundary',
  );
  includes(
    'Exact-set 共 **7** 个普通文件；下表列 **5** 个内容哈希，'
      + '`report.md` 与自排除的 `manifest.json` 不列自哈希。',
    'exact-set-note',
  );
  includes(
    matrix?.original?.clientBinary?.sha256 ?? '__missing-binary-sha__',
    'binary-sha',
  );
  includes('缺失区为 `120/220/320/520`', 'missing-zones');
  for (const zone of matrix?.zones ?? []) {
    if (zone.terrainAvailable) {
      includes(
        `| \`${zone.zoneId}\` ${zone.name} | ${zone.category} | `
          + `\`${zone.witness.xWorld},${zone.witness.yWorld}\` | `
          + `\`${zone.resolved.returnCode}\` | `
          + `\`${zone.resolved.baseHeightWorld}\` | `
          + `\`${zone.resolved.heightSource}\` |`,
        `zone.${zone.zoneId}`,
      );
    } else {
      includes(
        `| \`${zone.zoneId}\` ${zone.name} | ${zone.category} | `
          + 'explicit-missing | n/a | n/a | '
          + `${zone.resolved.reason} |`,
        `zone.${zone.zoneId}`,
      );
    }
  }
  const scenario = browser?.scenario;
  includes(
    `| \`${scenario?.id}\` | \`${browser?.worldId}\` | `
      + `${browser?.viewport?.width}×${browser?.viewport?.height} | `
      + `\`(${browser?.fixture?.target?.x},`
      + `${browser?.fixture?.target?.y})\` | `
      + `\`${round(
        report?.browser?.groundError ?? Number.NaN,
        9,
      ) ?? '__missing-ground-error__'}\` | `
      + `\`${scenario?.screenshot?.sha256 ?? '__missing-sha__'}\` | clean |`,
    'browser-row',
  );
  for (const entry of RF_W035_RESIDUAL_LEDGER) {
    includes(
      `| \`${entry.id}\` | \`${entry.area}\` | \`${entry.status}\` | `
        + `${entry.requirement} |`,
      `residual.${entry.id}`,
    );
  }
  const tableRecords = RF_W035_VERIFIER_ARTIFACT_NAMES
    .filter(
      (name) => name !== MANIFEST_JSON && name !== REPORT_MARKDOWN,
    )
    .filter((name) => buffers.has(name))
    .map((name) => fileRecord(name, buffers.get(name)));
  for (const record of tableRecords) {
    includes(
      `| \`${record.path}\` | ${record.bytes} | `
        + `${artifactDisplayLines(record)} | \`${record.sha256}\` |`,
      `artifact-table.${record.path}`,
    );
  }
  if (markdown.includes('| `report.md` |')) {
    addMismatch(mismatches, 'report-markdown-self-hash-included', {
      path: REPORT_MARKDOWN,
    });
  }
  if (markdown.includes('| `manifest.json` |')) {
    addMismatch(mismatches, 'report-markdown-manifest-row-included', {
      path: REPORT_MARKDOWN,
    });
  }
  if (semanticErrors.length > 0) {
    addMismatch(mismatches, 'report-markdown-semantic-mismatch', {
      path: REPORT_MARKDOWN,
      detail: semanticErrors,
    });
  }
}

function readBuffers(entries, mismatches) {
  const buffers = new Map();
  for (const name of RF_W035_VERIFIER_ARTIFACT_NAMES) {
    const entry = entries.get(name);
    if (!entry) continue;
    const fullPath = entry.fullPath;
    let stat;
    try {
      stat = fs.lstatSync(fullPath);
    } catch (error) {
      addMismatch(mismatches, 'file-read-error', {
        path: name,
        detail: error?.message || String(error),
      });
      continue;
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      addMismatch(mismatches, 'non-regular-entry', {
        path: name,
        kind: stat.isSymbolicLink()
          ? 'symlink'
          : stat.isDirectory()
            ? 'directory'
            : 'other',
      });
      if (RF_W035_VERIFIER_ARTIFACT_NAMES.includes(name)) {
        addMismatch(mismatches, 'file-non-regular', { path: name });
      }
      continue;
    }
    try {
      buffers.set(name, fs.readFileSync(fullPath));
    } catch (error) {
      addMismatch(mismatches, 'file-read-error', {
        path: name,
        detail: error?.message || String(error),
      });
    }
  }
  return buffers;
}

function parseJsonBuffers(buffers, mismatches) {
  const parsed = new Map();
  for (const name of JSON_ARTIFACT_NAMES) {
    const buffer = buffers.get(name);
    if (!buffer) continue;
    const text = buffer.toString('utf8');
    let value;
    try {
      value = JSON.parse(text);
    } catch (error) {
      addMismatch(mismatches, 'json-parse-error', {
        path: name,
        detail: error?.message || String(error),
      });
      continue;
    }
    parsed.set(name, value);
    if (text !== stablePrettyJson(value)) {
      addMismatch(mismatches, 'json-canonical-mismatch', {
        path: name,
      });
    }
  }
  for (const name of MARKDOWN_ARTIFACT_NAMES) {
    const buffer = buffers.get(name);
    if (
      buffer
      && !Buffer.from(buffer.toString('utf8'), 'utf8').equals(buffer)
    ) {
      addMismatch(mismatches, 'markdown-encoding-mismatch', {
        path: name,
      });
    }
  }
  return parsed;
}

function recomputeEvidence(mismatches, matrix, sweep) {
  let recomputedMatrix = null;
  let recomputedSweep = null;
  try {
    recomputedMatrix = buildRfW035SupportMatrix();
  } catch (error) {
    addMismatch(mismatches, 'source-recomputation-error', {
      path: SUPPORT_MATRIX_JSON,
      detail: error?.message || String(error),
    });
  }
  try {
    recomputedSweep = buildRfW035SweepEvidence();
  } catch (error) {
    addMismatch(mismatches, 'source-recomputation-error', {
      path: SWEEP_EVIDENCE_JSON,
      detail: error?.message || String(error),
    });
  }
  if (matrix && recomputedMatrix) {
    checkEqual(
      mismatches,
      'support-matrix-recomputation-mismatch',
      matrix,
      recomputedMatrix,
      { path: SUPPORT_MATRIX_JSON },
    );
  }
  if (sweep && recomputedSweep) {
    checkEqual(
      mismatches,
      'sweep-evidence-recomputation-mismatch',
      sweep,
      recomputedSweep,
      { path: SWEEP_EVIDENCE_JSON },
    );
  }
}

function dedupeMismatches(mismatches) {
  const seen = new Set();
  return mismatches.filter((entry) => {
    const key = stableJson(entry);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function verifyRfW035ArtifactDirectory(
  directory = defaultOutputDirectory,
) {
  const mismatches = [];
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(directory);
  } catch {
    addMismatch(mismatches, 'output-directory-missing', { directory });
    return mismatches;
  }
  if (directoryStat.isSymbolicLink() || !directoryStat.isDirectory()) {
    addMismatch(mismatches, 'output-directory-non-regular', {
      directory,
    });
    return mismatches;
  }

  let directoryEntries;
  try {
    directoryEntries = fs.readdirSync(directory, { withFileTypes: true });
  } catch (error) {
    addMismatch(mismatches, 'output-directory-read-error', {
      directory,
      detail: error?.message || String(error),
    });
    return mismatches;
  }

  const entries = new Map(
    directoryEntries.map((entry) => [
      entry.name,
      {
        fullPath: path.join(directory, entry.name),
        directoryEntry: entry,
      },
    ]),
  );
  const actualNames = [...entries.keys()].sort();
  const expectedNames = [...RF_W035_VERIFIER_ARTIFACT_NAMES].sort();
  if (!isDeepStrictEqual(actualNames, expectedNames)) {
    addMismatch(mismatches, 'exact-file-set-mismatch', {
      expected: expectedNames,
      actual: actualNames,
    });
  }
  for (const entry of directoryEntries) {
    if (entry.isSymbolicLink() || !entry.isFile()) {
      addMismatch(mismatches, 'non-regular-entry', {
        path: entry.name,
        kind: entry.isSymbolicLink()
          ? 'symlink'
          : entry.isDirectory()
            ? 'directory'
            : 'other',
      });
      if (RF_W035_VERIFIER_ARTIFACT_NAMES.includes(entry.name)) {
        addMismatch(mismatches, 'file-non-regular', {
          path: entry.name,
        });
      }
    }
  }
  for (const name of RF_W035_VERIFIER_ARTIFACT_NAMES) {
    if (!entries.has(name)) {
      addMismatch(mismatches, 'file-missing', { path: name });
    }
  }

  const buffers = readBuffers(entries, mismatches);
  const parsed = parseJsonBuffers(buffers, mismatches);
  const matrix = parsed.get(SUPPORT_MATRIX_JSON) ?? null;
  const sweep = parsed.get(SWEEP_EVIDENCE_JSON) ?? null;
  const browser = parsed.get(BROWSER_JSON) ?? null;
  const report = parsed.get(REPORT_JSON) ?? null;
  const manifest = parsed.get(MANIFEST_JSON) ?? null;

  validateSupportMatrix(mismatches, matrix);
  validateSweepEvidence(mismatches, sweep);
  recomputeEvidence(mismatches, matrix, sweep);

  let screenshotAnalysis = null;
  if (buffers.has(SCREENSHOT_PNG)) {
    const decoded = decodeScreenshot(buffers.get(SCREENSHOT_PNG));
    if (!decoded.ok) {
      addMismatch(mismatches, 'screenshot-decode-error', {
        path: SCREENSHOT_PNG,
        detail: decoded.error,
      });
    } else {
      screenshotAnalysis = decoded.analysis;
      checkTruthy(
        mismatches,
        'screenshot-dimensions-mismatch',
        screenshotAnalysis.width === RF_W035_VIEWPORT.width
        && screenshotAnalysis.height === RF_W035_VIEWPORT.height,
        {
          path: SCREENSHOT_PNG,
          actual: {
            width: screenshotAnalysis.width,
            height: screenshotAnalysis.height,
          },
          expected: {
            width: RF_W035_VIEWPORT.width,
            height: RF_W035_VIEWPORT.height,
          },
        },
      );
      checkTruthy(
        mismatches,
        'screenshot-non-solid-mismatch',
        screenshotAnalysis.nonSolid === true,
        {
          path: SCREENSHOT_PNG,
          uniqueColorCount: screenshotAnalysis.uniqueColorCount,
        },
      );
    }
  }

  validateBrowserWitness(mismatches, browser, screenshotAnalysis);
  const expectedReport = browser
    ? buildExpectedReport(matrix, sweep, browser, screenshotAnalysis)
    : null;
  validateReport(mismatches, report, expectedReport);
  validateManifest(
    mismatches,
    manifest,
    report,
    expectedReport,
    buffers,
  );
  validateReportMarkdown(
    mismatches,
    buffers.get(REPORT_MARKDOWN)?.toString('utf8') ?? null,
    report,
    matrix,
    browser,
    buffers,
  );

  return dedupeMismatches(mismatches);
}

export function parseRfW035VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w035-support-sweep.mjs [--verify|--help]',
    '',
    '  --verify  只读验证 7 文件 exact-set、语义、截图与源证据重算',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify。',
    '',
  ].join('\n');
}

export function runRfW035VerifierCli(
  argv = process.argv.slice(2),
  directory = defaultOutputDirectory,
) {
  let options;
  try {
    options = parseRfW035VerifierArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return {
      exitCode: 0,
      stdout: helpText(),
      stderr: '',
    };
  }
  const mismatches = verifyRfW035ArtifactDirectory(directory);
  if (mismatches.length > 0) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        `[verify-rf-w035-support-sweep] verify-failed`,
        `mismatches=${mismatches.length}`,
        `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
        JSON.stringify(mismatches),
        '',
      ].join('\n'),
    };
  }
  const manifestBuffer = fs.readFileSync(
    path.join(directory, MANIFEST_JSON),
  );
  const parseRecord = (name) => JSON.parse(
    fs.readFileSync(path.join(directory, name), 'utf8'),
  );
  const report = parseRecord(REPORT_JSON);
  return {
    exitCode: 0,
    stdout: [
      '[verify-rf-w035-support-sweep] readback-match',
      `exactFiles=${RF_W035_VERIFIER_ARTIFACT_NAMES.length}`,
      'mismatches=0',
      `supportFixtures=${report.summary.supportFixturesPassed}/${report.summary.supportFixtures}`,
      `sweepFixtures=${report.summary.sweepFixturesPassed}/${report.summary.sweepFixtures}`,
      `screenshot.sha256=${report.browser.screenshot.sha256}`,
      `manifest.sha256=${sha256(manifestBuffer)}`,
      '',
    ].join('\n'),
    stderr: '',
  };
}

function main() {
  const result = runRfW035VerifierCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main();
}
