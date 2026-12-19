#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { decodePng } from '../src/magic-frame-analysis.js';
import { WORLDS } from '../src/worlds.js';
import {
  RF_W036_ACTIVE_ZONE_IDS,
  RF_W036_ACTIVE_ZONE_SCHEMA,
  RF_W036_AUDITED_OUTDOOR_ZONE_IDS,
  RF_W036_BROWSER_SCHEMA,
  RF_W036_CATEGORY_IDS,
  RF_W036_CLASSIFICATION_SCHEMA,
  RF_W036_GENERATED_AT,
  RF_W036_ISSUE,
  RF_W036_MANIFEST_SCHEMA,
  RF_W036_SCHEMA,
  RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS,
  RF_W036_WORK_ITEM,
  renderRfW036Markdown,
  serializeRfW036Report,
} from '../src/scene-grounding-attribution-qa.js';
import {
  RF_W036_EXPECTED_FILES,
  RF_W036_MINIMUM_SCREENSHOT_BYTES,
  RF_W036_VIEWPORT,
} from './qa-rf-w036-scene-grounding-browser.mjs';

export const RF_W036_VERIFIER_SCHEMA =
  'gayax-rf-w036-scene-grounding-alignment-verifier-v1';
export const RF_W036_VERIFIER_WORK_ITEM = RF_W036_WORK_ITEM;
export const RF_W036_VERIFIER_ISSUE = RF_W036_ISSUE;
export const RF_W036_VERIFIER_EXPECTED_FILES = Object.freeze([
  ...RF_W036_EXPECTED_FILES,
]);

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const SCRIPT_DIRECTORY = path.dirname(SCRIPT_PATH);
const WEB_ROOT = path.resolve(SCRIPT_DIRECTORY, '..');
const DEFAULT_OUTPUT_DIRECTORY = path.join(
  WEB_ROOT,
  'output',
  'rf-w036-scene-grounding-alignment',
);
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const EXPECTED_CATEGORY_ROWS = Object.freeze([
  Object.freeze({
    id: 'building',
    rawRecords: 749,
    mappedRecords: 744,
    rawExceptionRecords: 5,
    diagnosticOnlyRecords: 0,
    groundingMismatchRecords: 552,
  }),
  Object.freeze({
    id: 'bridge',
    rawRecords: 52,
    mappedRecords: 52,
    rawExceptionRecords: 0,
    diagnosticOnlyRecords: 0,
    groundingMismatchRecords: 52,
  }),
  Object.freeze({
    id: 'environment-group',
    rawRecords: 306,
    mappedRecords: 302,
    rawExceptionRecords: 4,
    diagnosticOnlyRecords: 0,
    groundingMismatchRecords: 279,
  }),
  Object.freeze({
    id: 'type0-tree',
    rawRecords: 1_972,
    mappedRecords: 1_968,
    rawExceptionRecords: 4,
    diagnosticOnlyRecords: 0,
    groundingMismatchRecords: 1_444,
  }),
  Object.freeze({
    id: 'type1-grass',
    rawRecords: 193,
    mappedRecords: 193,
    rawExceptionRecords: 0,
    diagnosticOnlyRecords: 0,
    groundingMismatchRecords: 0,
  }),
  Object.freeze({
    id: 'type3-scatter-object',
    rawRecords: 5_053,
    mappedRecords: 5_051,
    rawExceptionRecords: 2,
    diagnosticOnlyRecords: 0,
    groundingMismatchRecords: 278,
  }),
  Object.freeze({
    id: 'type4-scatter-special',
    rawRecords: 1_083,
    mappedRecords: 1_075,
    rawExceptionRecords: 8,
    diagnosticOnlyRecords: 0,
    groundingMismatchRecords: 118,
  }),
  Object.freeze({
    id: 'type6-noconvert',
    rawRecords: 10,
    mappedRecords: 0,
    rawExceptionRecords: 0,
    diagnosticOnlyRecords: 10,
    groundingMismatchRecords: 0,
  }),
  Object.freeze({
    id: 'type7-tree',
    rawRecords: 3_488,
    mappedRecords: 3_488,
    rawExceptionRecords: 0,
    diagnosticOnlyRecords: 0,
    groundingMismatchRecords: 1_835,
  }),
  Object.freeze({
    id: 'type10-color-effect',
    rawRecords: 366,
    mappedRecords: 0,
    rawExceptionRecords: 0,
    diagnosticOnlyRecords: 366,
    groundingMismatchRecords: 0,
  }),
  Object.freeze({
    id: 'unknown-tob-type',
    rawRecords: 0,
    mappedRecords: 0,
    rawExceptionRecords: 0,
    diagnosticOnlyRecords: 0,
    groundingMismatchRecords: 0,
  }),
]);

const EXPECTED_LAYER_TOTALS = Object.freeze({
  environment: Object.freeze({
    raw: 1_483,
    mapped: 1_098,
    rawExceptions: 9,
    diagnosticOnly: 376,
  }),
  vegetation: Object.freeze({
    raw: 5_653,
    mapped: 5_649,
    rawExceptions: 4,
    diagnosticOnly: 0,
  }),
  scatter: Object.freeze({
    raw: 6_136,
    mapped: 6_126,
    rawExceptions: 10,
    diagnosticOnly: 0,
  }),
});

const EXPECTED_BASELINE_INVARIANTS = Object.freeze({
  groundedChecked: 12_873,
  environmentChecked: 1_098,
  vegetationChecked: 5_649,
  scatterChecked: 6_126,
  floatingCandidates: 80,
  terrainPenetrationCandidates: 3_986,
  unevenSupportCandidates: 3_235,
  groundingMismatchCandidates: 4_558,
  webTransformDrift: 3_675,
  sourceGeometryDesign: 883,
  bridgeRelated: 52,
  boundsOverlapPairs: 609,
  npcOver10Groups: 1_056,
  patrolOver10Nodes: 4,
  rawExceptions: 23,
});

const EXPECTED_AUDITED_ZONES = Object.freeze([
  Object.freeze({
    zoneId: '199',
    raw: 4_623,
    mapped: 4_475,
    rawExceptions: 12,
    diagnosticOnly: 136,
    mismatch: 1_017,
    layerTotals: Object.freeze({
      environment: Object.freeze({ raw: 443, mapped: 307, rawExceptions: 0, diagnosticOnly: 136 }),
      vegetation: Object.freeze({ raw: 1_611, mapped: 1_607, rawExceptions: 4, diagnosticOnly: 0 }),
      scatter: Object.freeze({ raw: 2_569, mapped: 2_561, rawExceptions: 8, diagnosticOnly: 0 }),
    }),
  }),
  Object.freeze({
    zoneId: '299',
    raw: 3_875,
    mapped: 3_758,
    rawExceptions: 4,
    diagnosticOnly: 113,
    mismatch: 920,
    layerTotals: Object.freeze({
      environment: Object.freeze({ raw: 501, mapped: 384, rawExceptions: 4, diagnosticOnly: 113 }),
      vegetation: Object.freeze({ raw: 1_176, mapped: 1_176, rawExceptions: 0, diagnosticOnly: 0 }),
      scatter: Object.freeze({ raw: 2_198, mapped: 2_198, rawExceptions: 0, diagnosticOnly: 0 }),
    }),
  }),
  Object.freeze({
    zoneId: '399',
    raw: 1_701,
    mapped: 1_612,
    rawExceptions: 7,
    diagnosticOnly: 82,
    mismatch: 759,
    layerTotals: Object.freeze({
      environment: Object.freeze({ raw: 243, mapped: 156, rawExceptions: 5, diagnosticOnly: 82 }),
      vegetation: Object.freeze({ raw: 917, mapped: 917, rawExceptions: 0, diagnosticOnly: 0 }),
      scatter: Object.freeze({ raw: 541, mapped: 539, rawExceptions: 2, diagnosticOnly: 0 }),
    }),
  }),
  Object.freeze({
    zoneId: '410',
    raw: 30,
    mapped: 30,
    rawExceptions: 0,
    diagnosticOnly: 0,
    mismatch: 8,
    layerTotals: Object.freeze({
      environment: Object.freeze({ raw: 8, mapped: 8, rawExceptions: 0, diagnosticOnly: 0 }),
      vegetation: Object.freeze({ raw: 9, mapped: 9, rawExceptions: 0, diagnosticOnly: 0 }),
      scatter: Object.freeze({ raw: 13, mapped: 13, rawExceptions: 0, diagnosticOnly: 0 }),
    }),
  }),
  Object.freeze({
    zoneId: '499',
    raw: 2_519,
    mapped: 2_474,
    rawExceptions: 0,
    diagnosticOnly: 45,
    mismatch: 1_632,
    layerTotals: Object.freeze({
      environment: Object.freeze({ raw: 208, mapped: 163, rawExceptions: 0, diagnosticOnly: 45 }),
      vegetation: Object.freeze({ raw: 1_812, mapped: 1_812, rawExceptions: 0, diagnosticOnly: 0 }),
      scatter: Object.freeze({ raw: 499, mapped: 499, rawExceptions: 0, diagnosticOnly: 0 }),
    }),
  }),
  Object.freeze({
    zoneId: '599',
    raw: 524,
    mapped: 524,
    rawExceptions: 0,
    diagnosticOnly: 0,
    mismatch: 222,
    layerTotals: Object.freeze({
      environment: Object.freeze({ raw: 80, mapped: 80, rawExceptions: 0, diagnosticOnly: 0 }),
      vegetation: Object.freeze({ raw: 128, mapped: 128, rawExceptions: 0, diagnosticOnly: 0 }),
      scatter: Object.freeze({ raw: 316, mapped: 316, rawExceptions: 0, diagnosticOnly: 0 }),
    }),
  }),
]);

const AUDITED_ZONE_BY_ID = new Map(
  EXPECTED_AUDITED_ZONES.map((entry) => [entry.zoneId, entry]),
);

const EXPECTED_RESIDUAL_ROWS = Object.freeze([
  Object.freeze({
    id: 'RF-W036-R01',
    status: 'open',
    candidateCount: 3_675,
  }),
  Object.freeze({
    id: 'RF-W036-R02',
    status: 'open',
    candidateCount: 883,
  }),
  Object.freeze({
    id: 'RF-W036-R03',
    status: 'open',
    candidateCount: 1_835,
  }),
  Object.freeze({
    id: 'RF-W036-R04',
    status: 'open',
    candidateCount: 3_675,
  }),
  Object.freeze({
    id: 'RF-W036-R05',
    status: 'open',
    candidateCount: 609,
  }),
  Object.freeze({
    id: 'RF-W036-R06',
    status: 'open',
    candidateCount: 11,
  }),
  Object.freeze({
    id: 'RF-W036-R07',
    status: 'closed-web-diagnostics-original-proof-open',
    candidateCount: 0,
  }),
  Object.freeze({
    id: 'RF-W036-R08',
    status: 'open',
    candidateCount: 1_060,
  }),
]);

const EXPECTED_CHECK_IDS = Object.freeze([
  'worldNameExact',
  'fixturePositionExact',
  'environmentReady',
  'vegetationReady',
  'scatterReady',
  'sceneDrawn',
  'targetAssetReady',
  'characterRenderReady',
  'baseMapWorldExact',
  'baseMapLayersExact',
  'baseMapTextureReady',
  'clientDetailReady',
  'cameraExact',
  'diagnosticsClean',
  'screenshotValid',
  'viewportExact',
]);

const EXPECTED_DIAGNOSTIC_KEYS = Object.freeze([
  'consoleErrors',
  'pageErrors',
  'requestFailures',
  'failedResponses',
  'serverErrors',
]);

const EXPECTED_BROWSER_SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'zone499-guojie',
    zoneId: '499',
    position: Object.freeze({ x: 15028, y: 12585 }),
    sourceZoneIds: Object.freeze([
      '400', '401', '402', '403', '404', '405',
      '406', '407', '408', '409', '410',
    ]),
    layerCount: 11,
    targetInstanceId: null,
    targetAssetId: null,
    screenshot: 'zone499-guojie.png',
    cameraRequest: null,
  }),
  Object.freeze({
    id: 'zone410-nita',
    zoneId: '410',
    position: Object.freeze({ x: 2500, y: 2500 }),
    sourceZoneIds: Object.freeze(['410']),
    layerCount: 1,
    targetInstanceId: null,
    targetAssetId: null,
    screenshot: 'zone410-nita.png',
    cameraRequest: null,
  }),
  Object.freeze({
    id: 'zone299-village-weiowa',
    zoneId: '299',
    position: Object.freeze({ x: 18612, y: 8133 }),
    sourceZoneIds: Object.freeze(['200', '201', '202', '203', '204']),
    layerCount: 5,
    targetInstanceId: null,
    targetAssetId: null,
    screenshot: 'zone299-village-weiowa.png',
    cameraRequest: null,
  }),
  Object.freeze({
    id: 'zone199-bridge-ge-bridge05',
    zoneId: '199',
    position: Object.freeze({ x: 4739.8, y: 13258.1 }),
    sourceZoneIds: Object.freeze(['100', '101', '102', '103', '104']),
    layerCount: 5,
    targetInstanceId: '199:z101:414',
    targetAssetId: 'building-ge-bridge05',
    screenshot: 'zone199-bridge-ge-bridge05.png',
    cameraRequest: Object.freeze({
      pitch: 0.12,
      distance: 60,
    }),
  }),
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function pngDimensions(buffer) {
  if (
    !Buffer.isBuffer(buffer)
    || buffer.length < 24
    || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)
    || buffer.subarray(12, 16).toString('ascii') !== 'IHDR'
  ) {
    return null;
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function sampledColorCount(buffer, stride = 13) {
  const decoded = decodePng(buffer);
  const colors = new Set();
  for (let y = 0; y < decoded.height; y += stride) {
    for (let x = 0; x < decoded.width; x += stride) {
      const offset = (y * decoded.width + x) * 4;
      colors.add(
        (decoded.data[offset] << 16)
        | (decoded.data[offset + 1] << 8)
        | decoded.data[offset + 2],
      );
    }
  }
  return colors.size;
}

function normalizeAngle(radians) {
  const turn = Math.PI * 2;
  return ((radians % turn) + turn + Math.PI) % turn - Math.PI;
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function createRecorder() {
  const mismatches = [];
  let checks = 0;
  return {
    check(code, passed, detail = null) {
      checks += 1;
      if (!passed) {
        mismatches.push({
          code,
          ...(detail === null
            ? {}
            : isObject(detail)
              ? detail
              : { detail }),
        });
      }
      return Boolean(passed);
    },
    equal(code, actual, expected) {
      const passed = isDeepStrictEqual(actual, expected);
      return this.check(
        code,
        passed,
        passed ? null : { actual, expected },
      );
    },
    mismatches,
    get checks() {
      return checks;
    },
  };
}

function parseJsonFile(filePath, recorder, code) {
  let text;
  try {
    text = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    recorder.check(code, false, {
      message: error instanceof Error ? error.message : String(error),
    });
    return { text: null, value: null };
  }
  try {
    return { text, value: JSON.parse(text) };
  } catch (error) {
    recorder.check(code, false, {
      message: error instanceof Error ? error.message : String(error),
    });
    return { text, value: null };
  }
}

function verifyManifestFileSet(
  manifest,
  recorder,
) {
  const expectedNonManifest = RF_W036_VERIFIER_EXPECTED_FILES.filter(
    (name) => name !== 'manifest.json',
  );
  recorder.equal(
    'manifest.schema',
    manifest?.schema,
    RF_W036_MANIFEST_SCHEMA,
  );
  recorder.equal('manifest.generatedAt', manifest?.generatedAt, RF_W036_GENERATED_AT);
  recorder.equal('manifest.workItem', manifest?.workItem, RF_W036_WORK_ITEM);
  recorder.equal('manifest.issue', manifest?.issue, RF_W036_ISSUE);
  recorder.equal(
    'manifest.exactFileSet',
    manifest?.exactFileSet,
    [...RF_W036_VERIFIER_EXPECTED_FILES],
  );
  recorder.equal('manifest.selfExcluded', manifest?.selfExcluded, 'manifest.json');
  recorder.equal(
    'manifest.outputsExcludeManifestHash',
    manifest?.outputsExcludeManifestHash,
    true,
  );
  const listedPaths = Array.isArray(manifest?.files)
    ? manifest.files.map((entry) => entry?.path)
    : null;
  recorder.equal(
    'manifest.fileList',
    listedPaths,
    expectedNonManifest,
  );
  recorder.equal(
    'manifest.summary',
    manifest?.summary,
    {
      rawModernRecords: 13_272,
      mappedSceneRecords: 12_873,
      rawExceptions: 23,
      diagnosticOnlyRecords: 376,
      activeZoneCount: 17,
      auditedMappedZoneCount: 6,
      explicitlyUnauditedActiveInteriorCount: 11,
      browserScenarios: 4,
      browserPassed: 4,
      browserFailed: 0,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
    },
  );
}

function verifyClassificationMatrix(matrix, recorder) {
  recorder.equal('classification.present', isObject(matrix), true);
  if (!isObject(matrix)) return;
  recorder.equal('classification.schema', matrix.schema, RF_W036_CLASSIFICATION_SCHEMA);
  recorder.equal('classification.generatedAt', matrix.generatedAt, RF_W036_GENERATED_AT);
  recorder.equal('classification.workItem', matrix.workItem, RF_W036_WORK_ITEM);
  recorder.equal('classification.issue', matrix.issue, RF_W036_ISSUE);
  recorder.equal(
    'classification.status',
    matrix.status,
    'classification-complete-runtime-correction-blocked',
  );
  recorder.equal(
    'classification.scope',
    matrix.scope,
    {
      auditedZoneIds: [...RF_W036_AUDITED_OUTDOOR_ZONE_IDS],
      activeZoneIds: [...RF_W036_ACTIVE_ZONE_IDS],
      explicitlyUnauditedActiveInteriorIds: [
        ...RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS,
      ],
      staticOnly: true,
      runtimeProbeUsed: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
    },
  );
  recorder.equal(
    'classification.runtimeCorrectionApprovedCount',
    matrix.summary?.runtimeCorrectionApprovedCount,
    0,
  );
  recorder.equal(
    'classification.runtimeCorrectionApplied',
    matrix.summary?.runtimeCorrectionApplied,
    false,
  );
  recorder.equal(
    'classification.assetRelocationApplied',
    matrix.summary?.assetRelocationApplied,
    0,
  );
  recorder.equal(
    'classification.defaultPlacementPolicyChanged',
    matrix.summary?.defaultPlacementPolicyChanged,
    false,
  );
  recorder.equal(
    'classification.rawReconciliation',
    matrix.summary?.rawReconciliation,
    {
      rawModernRecords: 13_272,
      mappedSceneRecords: 12_873,
      rawExceptions: 23,
      diagnosticOnlyRecords: 376,
      reconciledRawRecords: 13_272,
      unclassifiedRawRecords: 0,
      rawEqualsMappedPlusExceptionsPlusDiagnostics: true,
    },
  );
  recorder.equal(
    'classification.layerTotals',
    matrix.summary?.layerTotals,
    EXPECTED_LAYER_TOTALS,
  );
  recorder.equal(
    'classification.baselineInvariants',
    matrix.baselineInvariants,
    EXPECTED_BASELINE_INVARIANTS,
  );
  recorder.equal(
    'classification.capabilityDeclaration',
    matrix.capabilityDeclaration,
    {
      applied: [
        'classification-matrix',
        'fail-closed-approval-gate',
        'active-zone-matrix',
        'chromium-runtime-diagnostics',
      ],
      notApplied: [
        'runtime-relocation',
        'asset-height-edit',
        'pivot-rewrite',
        'default-placement-policy-change',
        'collision-change',
        'terrain-movement-change',
        'importer-change',
        'canonical-499-change',
        'npc-portal-water-change',
      ],
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      note:
        'applied 仅指分类矩阵、blocker 门禁、Active17 矩阵与浏览器诊断；'
        + '不代表任何运行态高度、pivot、碰撞或默认落点策略已修改。',
    },
  );
  recorder.equal(
    'classification.typeDispatch.sourceTypes',
    matrix.typeDispatch?.sourceTypes,
    [0, 1, 2, 3, 4, 6, 7, 10, 100, 101, 102, 103],
  );
  recorder.equal(
    'classification.typeDispatch.unknownPolicy.failClosed',
    matrix.typeDispatch?.unknownPolicy?.failClosed,
    true,
  );

  const categories = Array.isArray(matrix.categories) ? matrix.categories : [];
  recorder.equal(
    'classification.categoryOrder',
    categories.map((entry) => entry?.id),
    [...RF_W036_CATEGORY_IDS],
  );
  for (const expected of EXPECTED_CATEGORY_ROWS) {
    const row = categories.find((entry) => entry?.id === expected.id);
    const expectedCounts = {
      rawRecords: expected.rawRecords,
      mappedRecords: expected.mappedRecords,
      rawExceptionRecords: expected.rawExceptionRecords,
      diagnosticOnlyRecords: expected.diagnosticOnlyRecords,
      groundingMismatchRecords: expected.groundingMismatchRecords,
    };
    recorder.equal(
      `classification.category.${expected.id}.counts`,
      row
        ? {
          rawRecords: row.rawRecords,
          mappedRecords: row.mappedRecords,
          rawExceptionRecords: row.rawExceptionRecords,
          diagnosticOnlyRecords: row.diagnosticOnlyRecords,
          groundingMismatchRecords: row.groundingMismatchRecords,
        }
        : null,
      expectedCounts,
    );
    recorder.equal(
      `classification.category.${expected.id}.runtimeFlags`,
      row
        ? {
          runtimeCorrectionApproved: row.runtimeCorrectionApproved,
          runtimeCorrectionApplied: row.runtimeCorrectionApplied,
          assetRelocationApproved: row.assetRelocationApproved,
          assetRelocationApplied: row.assetRelocationApplied,
          defaultPlacementPolicyChanged: row.defaultPlacementPolicyChanged,
          applied: row.applied,
          notApplied: row.notApplied,
        }
        : null,
      {
        runtimeCorrectionApproved: false,
        runtimeCorrectionApplied: false,
        assetRelocationApproved: false,
        assetRelocationApplied: 0,
        defaultPlacementPolicyChanged: false,
        applied: false,
        notApplied: true,
      },
    );
    recorder.check(
      `classification.category.${expected.id}.evidence`,
      Boolean(
        row
        && Array.isArray(row.originalLocator)
        && row.originalLocator.length > 0
        && typeof row.requirement === 'string'
        && row.requirement.length > 0
        && typeof row.acceptance === 'string'
        && row.acceptance.length > 0
        && typeof row.blocker?.code === 'string'
        && row.blocker.code.length > 0,
      ),
    );
  }
  const unknown = categories.find((entry) => entry?.id === 'unknown-tob-type');
  recorder.check(
    'classification.unknownTobTypeFailClosed',
    Boolean(
      unknown
      && unknown.failClosed === true
      && unknown.approvalDecision === 'fail-closed-unclassified'
      && unknown.renderable === false
      && unknown.blocker?.code === 'unknown-tob-type-fail-closed',
    ),
  );
  const categorySums = categories.reduce((sums, row) => ({
    raw: sums.raw + Number(row?.rawRecords ?? 0),
    mapped: sums.mapped + Number(row?.mappedRecords ?? 0),
    exceptions: sums.exceptions + Number(row?.rawExceptionRecords ?? 0),
    diagnostic: sums.diagnostic + Number(row?.diagnosticOnlyRecords ?? 0),
    mismatch: sums.mismatch + Number(row?.groundingMismatchRecords ?? 0),
  }), { raw: 0, mapped: 0, exceptions: 0, diagnostic: 0, mismatch: 0 });
  recorder.equal('classification.categorySums', categorySums, {
    raw: 13_272,
    mapped: 12_873,
    exceptions: 23,
    diagnostic: 376,
    mismatch: 4_558,
  });

  const zones = isObject(matrix.zones) ? matrix.zones : {};
  recorder.equal(
    'classification.zoneKeys',
    Object.keys(zones),
    [...RF_W036_AUDITED_OUTDOOR_ZONE_IDS],
  );
  for (const expected of EXPECTED_AUDITED_ZONES) {
    const zone = zones[expected.zoneId];
    recorder.equal(
      `classification.zone.${expected.zoneId}.counts`,
      zone
        ? {
          auditStatus: zone.auditStatus,
          mappedBaselineZone: zone.mappedBaselineZone,
          rawTotal: zone.rawTotal,
          mappedTotal: zone.mappedTotal,
          rawExceptionTotal: zone.rawExceptionTotal,
          diagnosticOnlyTotal: zone.diagnosticOnlyTotal,
          groundingMismatch: zone.grounding?.groundingMismatch,
          layerTotals: zone.layerTotals,
        }
        : null,
      {
        auditStatus: 'audited-mapped-outdoor',
        mappedBaselineZone: true,
        rawTotal: expected.raw,
        mappedTotal: expected.mapped,
        rawExceptionTotal: expected.rawExceptions,
        diagnosticOnlyTotal: expected.diagnosticOnly,
        groundingMismatch: expected.mismatch,
        layerTotals: expected.layerTotals,
      },
    );
  }
}

function verifyActiveZoneMatrix(active, classificationMatrix, recorder) {
  recorder.equal('active.present', isObject(active), true);
  if (!isObject(active)) return;
  recorder.equal('active.schema', active.schema, RF_W036_ACTIVE_ZONE_SCHEMA);
  recorder.equal('active.generatedAt', active.generatedAt, RF_W036_GENERATED_AT);
  recorder.equal('active.workItem', active.workItem, RF_W036_WORK_ITEM);
  recorder.equal('active.issue', active.issue, RF_W036_ISSUE);
  recorder.equal('active.activeZoneIds', active.activeZoneIds, [
    ...RF_W036_ACTIVE_ZONE_IDS,
  ]);
  recorder.equal(
    'active.auditedOutdoorZoneIds',
    active.auditedOutdoorZoneIds,
    [...RF_W036_AUDITED_OUTDOOR_ZONE_IDS],
  );
  recorder.equal(
    'active.explicitlyUnauditedActiveInteriorZoneIds',
    active.explicitlyUnauditedActiveInteriorZoneIds,
    [...RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS],
  );
  recorder.equal('active.summary', active.summary, {
    activeZoneCount: 17,
    auditedMappedZoneCount: 6,
    explicitlyUnauditedActiveInteriorCount: 11,
    unauditedCountsRepresentZero: false,
    runtimeCorrectionApplied: false,
    assetRelocationApplied: 0,
  });
  const zones = Array.isArray(active.zones) ? active.zones : [];
  recorder.equal(
    'active.zoneOrder',
    zones.map((zone) => zone?.zoneId),
    [...RF_W036_ACTIVE_ZONE_IDS],
  );
  const classificationZones = isObject(classificationMatrix?.zones)
    ? classificationMatrix.zones
    : {};
  for (const zone of zones) {
    const expected = AUDITED_ZONE_BY_ID.get(zone?.zoneId);
    if (expected) {
      recorder.equal(
        `active.zone.${expected.zoneId}.counts`,
        zone
          ? {
            auditStatus: zone.auditStatus,
            mappedBaselineZone: zone.mappedBaselineZone,
            rawTotal: zone.counts?.rawTotal,
            mappedTotal: zone.counts?.mappedTotal,
            rawExceptions: zone.counts?.rawExceptions,
            diagnosticOnlyRecords: zone.counts?.diagnosticOnlyRecords,
            groundingMismatch: zone.grounding?.groundingMismatch,
            layerTotals: zone.counts?.layerTotals,
          }
          : null,
        {
          auditStatus: 'audited-mapped-outdoor',
          mappedBaselineZone: true,
          rawTotal: expected.raw,
          mappedTotal: expected.mapped,
          rawExceptions: expected.rawExceptions,
          diagnosticOnlyRecords: expected.diagnosticOnly,
          groundingMismatch: expected.mismatch,
          layerTotals: expected.layerTotals,
        },
      );
      recorder.equal(
        `active.zone.${expected.zoneId}.classificationCounts`,
        zone?.classificationCounts,
        zone?.counts?.mappedByCategory ?? null,
      );
      recorder.equal(
        `active.zone.${expected.zoneId}.groundingCrossCheck`,
        zone?.grounding ?? null,
        classificationZones[expected.zoneId]?.grounding ?? null,
      );
    } else {
      recorder.equal(
        `active.zone.${zone?.zoneId}.explicitNull`,
        {
          auditStatus: zone?.auditStatus,
          mappedBaselineZone: zone?.mappedBaselineZone,
          counts: zone?.counts,
          classificationCounts: zone?.classificationCounts,
          grounding: zone?.grounding,
        },
        {
          auditStatus: 'explicitly-unaudited-active-interior',
          mappedBaselineZone: false,
          counts: null,
          classificationCounts: null,
          grounding: null,
        },
      );
    }
  }
}

function verifyScreenshotMetadata(
  spec,
  scenario,
  buffer,
  recorder,
) {
  const metadata = scenario?.screenshotMetadata;
  const prefix = `browser.scenario.${spec.id}.screenshot`;
  recorder.equal(`${prefix}.path`, metadata?.path, spec.screenshot);
  recorder.equal(`${prefix}.width`, metadata?.width, RF_W036_VIEWPORT.width);
  recorder.equal(`${prefix}.height`, metadata?.height, RF_W036_VIEWPORT.height);
  recorder.equal(`${prefix}.withinRunChangedPixels`, metadata?.withinRunChangedPixels, 0);
  recorder.check(
    `${prefix}.bufferPresent`,
    Buffer.isBuffer(buffer),
  );
  if (!Buffer.isBuffer(buffer)) return;
  recorder.equal(`${prefix}.bytes`, metadata?.bytes, buffer.length);
  recorder.check(
    `${prefix}.minimumBytes`,
    buffer.length >= RF_W036_MINIMUM_SCREENSHOT_BYTES,
    { actual: buffer.length, minimum: RF_W036_MINIMUM_SCREENSHOT_BYTES },
  );
  recorder.equal(`${prefix}.sha256`, metadata?.sha256, sha256(buffer));
  recorder.equal(
    `${prefix}.dimensions`,
    pngDimensions(buffer),
    { width: RF_W036_VIEWPORT.width, height: RF_W036_VIEWPORT.height },
  );
  let colors = null;
  try {
    colors = sampledColorCount(buffer);
  } catch (error) {
    recorder.check(`${prefix}.decode`, false, {
      message: error instanceof Error ? error.message : String(error),
    });
  }
  recorder.check(
    `${prefix}.nonSolid`,
    finite(colors) && colors > 1,
    { sampledColorCount: colors },
  );
  recorder.equal(
    `${prefix}.metadataColorCount`,
    metadata?.sampledColorCount,
    colors,
  );
}

function verifyBrowserScenario(
  spec,
  scenario,
  screenshotBuffer,
  matrix,
  recorder,
) {
  const prefix = `browser.scenario.${spec.id}`;
  recorder.equal(`${prefix}.present`, isObject(scenario), true);
  if (!isObject(scenario)) return;
  const expectedZoneName = WORLDS.get(spec.zoneId)?.name;
  const expectedZoneCounts = AUDITED_ZONE_BY_ID.get(spec.zoneId);
  recorder.equal(
    `${prefix}.identity`,
    {
      id: scenario.id,
      zoneId: scenario.zoneId,
      zoneName: scenario.zoneName,
      position: scenario.position,
      sourceZoneIds: scenario.sourceZoneIds,
      layerCount: scenario.layerCount,
      targetInstanceId: scenario.targetInstanceId,
      targetAssetId: scenario.targetAssetId,
      screenshot: scenario.screenshot,
    },
    {
      id: spec.id,
      zoneId: spec.zoneId,
      zoneName: expectedZoneName,
      position: { ...spec.position },
      sourceZoneIds: [...spec.sourceZoneIds],
      layerCount: spec.layerCount,
      targetInstanceId: spec.targetInstanceId,
      targetAssetId: spec.targetAssetId,
      screenshot: spec.screenshot,
    },
  );
  verifyScreenshotMetadata(spec, scenario, screenshotBuffer, recorder);

  const fixture = scenario.fixture;
  recorder.equal(
    `${prefix}.fixture`,
    fixture
      ? {
        mode: fixture.mode,
        worldId: fixture.worldId,
        x: fixture.x,
        y: fixture.y,
        naturalTraversalClaimed: fixture.naturalTraversalClaimed,
        geometryModified: fixture.geometryModified,
      }
      : null,
    {
      mode: 'isolated-memory-db-position-fixture',
      worldId: spec.zoneId,
      x: spec.position.x,
      y: spec.position.y,
      naturalTraversalClaimed: false,
      geometryModified: false,
    },
  );

  const expectedCheckKeys = [...EXPECTED_CHECK_IDS];
  const checks = isObject(scenario.checks) ? scenario.checks : {};
  recorder.equal(
    `${prefix}.checkKeys`,
    Object.keys(checks),
    expectedCheckKeys,
  );
  recorder.equal(
    `${prefix}.checksAllTrue`,
    Object.values(checks),
    expectedCheckKeys.map(() => true),
  );

  const diagnostics = isObject(scenario.diagnostics)
    ? scenario.diagnostics
    : {};
  recorder.equal(
    `${prefix}.diagnosticKeys`,
    Object.keys(diagnostics),
    [...EXPECTED_DIAGNOSTIC_KEYS],
  );
  recorder.equal(
    `${prefix}.diagnosticCounts`,
    Object.fromEntries(EXPECTED_DIAGNOSTIC_KEYS.map((key) => [
      key,
      Array.isArray(diagnostics[key]) ? diagnostics[key].length : null,
    ])),
    Object.fromEntries(EXPECTED_DIAGNOSTIC_KEYS.map((key) => [key, 0])),
  );

  const observed = isObject(scenario.observed) ? scenario.observed : null;
  recorder.equal(`${prefix}.observedPresent`, Boolean(observed), true);
  if (!observed) return;
  const baseMap = observed.baseMap;
  recorder.equal(
    `${prefix}.baseMap`,
    baseMap
      ? {
        worldId: String(baseMap.worldId),
        layerCount: baseMap.layerCount,
        textureReady: baseMap.textureReady,
        uploadedLayerCount: baseMap.uploadedLayerCount,
        failedLayerCount: baseMap.failedLayerCount,
        errorCount: baseMap.errorCount,
        errors: baseMap.errors,
        blockers: baseMap.blockers,
        layerOrder: (baseMap.layers ?? []).map((layer) => layer?.sourceZoneId),
        layerIndexes: (baseMap.layers ?? []).map((layer) => layer?.layerIndex),
        layerStatuses: (baseMap.layers ?? []).map((layer) => layer?.status),
        requestedAssetUrlsValid: (baseMap.layers ?? []).every((layer) => (
          typeof layer?.requestedAssetUrl === 'string'
          && layer.requestedAssetUrl.length > 0
        )),
      }
      : null,
    {
      worldId: spec.zoneId,
      layerCount: spec.layerCount,
      textureReady: true,
      uploadedLayerCount: spec.layerCount,
      failedLayerCount: 0,
      errorCount: 0,
      errors: {},
      blockers: [],
      layerOrder: [...spec.sourceZoneIds],
      layerIndexes: spec.sourceZoneIds.map((_, index) => index),
      layerStatuses: spec.sourceZoneIds.map(() => 'ready'),
      requestedAssetUrlsValid: true,
    },
  );
  recorder.check(
    `${prefix}.baseMapLayerCount`,
    Array.isArray(baseMap?.layers)
      && baseMap.layers.length === spec.layerCount,
  );
  recorder.check(
    `${prefix}.environmentCount`,
    Number(observed.environment?.total) >= expectedZoneCounts.layerTotals.environment.mapped
      && observed.environment?.loading === 0
      && Object.keys(observed.environment?.errors ?? {}).length === 0,
    {
      actual: observed.environment?.total,
      minimum: expectedZoneCounts.layerTotals.environment.mapped,
    },
  );
  recorder.check(
    `${prefix}.vegetationCount`,
    Number(observed.vegetation?.total) >= expectedZoneCounts.layerTotals.vegetation.mapped
      && observed.vegetation?.loading === 0
      && Object.keys(observed.vegetation?.errors ?? {}).length === 0,
    {
      actual: observed.vegetation?.total,
      minimum: expectedZoneCounts.layerTotals.vegetation.mapped,
    },
  );
  recorder.check(
    `${prefix}.scatterCount`,
    Number(observed.scatter?.total) >= expectedZoneCounts.layerTotals.scatter.mapped
      && observed.scatter?.loading === 0
      && Object.keys(observed.scatter?.errors ?? {}).length === 0,
    {
      actual: observed.scatter?.total,
      minimum: expectedZoneCounts.layerTotals.scatter.mapped,
    },
  );
  recorder.check(
    `${prefix}.sceneDrawn`,
    Number(observed.environment?.real) > 0
      || Number(observed.vegetation?.real) > 0
      || Number(observed.scatter?.real) > 0
      || Number(observed.terrainDraw?.drawn) > 0,
  );
  recorder.equal(
    `${prefix}.render`,
    observed.render
      ? {
        loading: observed.render.loading,
        fallback: observed.render.fallback,
        realPositive: Number(observed.render.real) > 0,
        errors: observed.render.errors,
      }
      : null,
    {
      loading: 0,
      fallback: 0,
      realPositive: true,
      errors: {},
    },
  );
  recorder.equal(
    `${prefix}.clientDetail`,
    observed.clientDetail
      ? {
        texturesReady: observed.clientDetail.texturesReady,
        errors: observed.clientDetail.errors,
      }
      : null,
    { texturesReady: true, errors: {} },
  );
  recorder.equal(
    `${prefix}.targetModel`,
    spec.targetAssetId
      ? {
        assetId: observed.targetModel?.assetId,
        status: observed.targetModel?.status,
        hasGpu: observed.targetModel?.hasGpu,
        error: observed.targetModel?.error,
      }
      : observed.targetModel,
    spec.targetAssetId
      ? {
        assetId: spec.targetAssetId,
        status: 'ready',
        hasGpu: true,
        error: null,
      }
      : null,
  );
  if (spec.targetAssetId) {
    recorder.check(
      `${prefix}.targetDrawn`,
      Number(observed.environment?.targetDrawn) > 0,
      { targetDrawn: observed.environment?.targetDrawn },
    );
  }
  recorder.check(
    `${prefix}.movementPosition`,
    finite(observed.movement?.authoritativeX)
      && finite(observed.movement?.authoritativeY)
      && Math.abs(observed.movement.authoritativeX - spec.position.x) <= 0.5
      && Math.abs(observed.movement.authoritativeY - spec.position.y) <= 0.5,
    {
      actual: {
        x: observed.movement?.authoritativeX,
        y: observed.movement?.authoritativeY,
      },
      expected: spec.position,
    },
  );
  recorder.equal(
    `${prefix}.pixelDiff`,
    observed.withinRunPixelDiff
      ? {
        dimensionsEqual: observed.withinRunPixelDiff.dimensionsEqual,
        changedPixels: observed.withinRunPixelDiff.changedPixels,
        width: observed.withinRunPixelDiff.width,
        height: observed.withinRunPixelDiff.height,
      }
      : null,
    {
      dimensionsEqual: true,
      changedPixels: 0,
      width: RF_W036_VIEWPORT.width,
      height: RF_W036_VIEWPORT.height,
    },
  );
  recorder.check(
    `${prefix}.overlayHidden`,
    observed.overlayState?.elementCount > 0
      && observed.overlayState?.visibleOverlayCount === 0,
    observed.overlayState,
  );
  recorder.equal(`${prefix}.raf`, observed.raf, {
    mode: 'frozen',
    fixedTimestamp: 160_000,
  });
  recorder.check(
    `${prefix}.viewport`,
    observed.viewport?.innerWidth === RF_W036_VIEWPORT.width
      && observed.viewport?.innerHeight === RF_W036_VIEWPORT.height
      && observed.viewport?.scrollWidth <= RF_W036_VIEWPORT.width,
    observed.viewport,
  );

  if (spec.cameraRequest) {
    recorder.equal(
      `${prefix}.cameraRequest`,
      scenario.cameraRequest
        ? {
          yawFinite: finite(scenario.cameraRequest.yaw),
          yawRadiansMatch:
            scenario.cameraRequest.yawRadians === scenario.cameraRequest.yaw,
          pitch: scenario.cameraRequest.pitch,
          distance: scenario.cameraRequest.distance,
          viewport: scenario.cameraRequest.viewport,
        }
        : null,
      {
        yawFinite: true,
        yawRadiansMatch: true,
        pitch: spec.cameraRequest.pitch,
        distance: spec.cameraRequest.distance,
        viewport: { ...RF_W036_VIEWPORT },
      },
    );
    recorder.check(
      `${prefix}.cameraSetup`,
      isObject(scenario.cameraSetup?.gesture?.drag)
        && isObject(scenario.cameraSetup?.gesture?.wheel),
    );
    const camera = observed.camera;
    recorder.check(
      `${prefix}.cameraMatch`,
      Boolean(
        camera
        && finite(camera.yaw)
        && finite(scenario.cameraRequest?.yaw)
        && Math.abs(
          normalizeAngle(camera.yaw - scenario.cameraRequest.yaw),
        ) <= 0.0005
        && Math.abs(camera.pitch - spec.cameraRequest.pitch) <= 0.0005
        && Math.abs(camera.distance - spec.cameraRequest.distance) <= 0.01
      ),
      { camera, request: scenario.cameraRequest },
    );
  } else {
    recorder.equal(`${prefix}.cameraRequest`, scenario.cameraRequest, null);
    recorder.equal(`${prefix}.cameraSetup`, scenario.cameraSetup, null);
    recorder.check(
      `${prefix}.cameraFinite`,
      finite(observed.camera?.yaw)
        && finite(observed.camera?.pitch)
        && finite(observed.camera?.distance),
    );
  }

  const matrixZone = matrix?.zones?.[spec.zoneId];
  recorder.equal(
    `${prefix}.matrixLayerTotals`,
    matrixZone?.layerTotals,
    expectedZoneCounts.layerTotals,
  );
}

export function verifyRfW036OutputDirectory(directory) {
  const recorder = createRecorder();
  const resolvedDirectory = path.resolve(directory);
  let actualFiles;
  let directoryEntries;
  try {
    directoryEntries = fs.readdirSync(resolvedDirectory);
    actualFiles = [...directoryEntries].sort();
  } catch (error) {
    recorder.check('output-directory-readable', false, {
      message: error instanceof Error ? error.message : String(error),
    });
    return {
      schema: RF_W036_VERIFIER_SCHEMA,
      passed: false,
      checkedFiles: RF_W036_VERIFIER_EXPECTED_FILES.length,
      matchedFiles: 0,
      checks: recorder.checks,
      mismatches: recorder.mismatches,
    };
  }
  const expectedSorted = [...RF_W036_VERIFIER_EXPECTED_FILES].sort();
  recorder.equal('exact-file-set-mismatch', actualFiles, expectedSorted);

  const fileBuffers = new Map();
  const fileTexts = new Map();
  for (const fileName of RF_W036_VERIFIER_EXPECTED_FILES) {
    const filePath = path.join(resolvedDirectory, fileName);
    let stat;
    try {
      stat = fs.statSync(filePath);
    } catch {
      recorder.check('expected-file-missing', false, { path: fileName });
      continue;
    }
    if (!stat.isFile()) {
      recorder.check('expected-file-not-regular', false, { path: fileName });
      continue;
    }
    try {
      const buffer = fs.readFileSync(filePath);
      fileBuffers.set(fileName, buffer);
      if (!fileName.endsWith('.png')) {
        fileTexts.set(fileName, buffer.toString('utf8'));
      }
    } catch (error) {
      recorder.check('expected-file-readable', false, {
        path: fileName,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const manifestPath = path.join(resolvedDirectory, 'manifest.json');
  const manifestRead = parseJsonFile(
    manifestPath,
    recorder,
    'manifest.json',
  );
  const manifest = manifestRead.value;
  if (isObject(manifest)) {
    verifyManifestFileSet(manifest, recorder);
    recorder.equal(
      'manifest.canonicalJson',
      manifestRead.text,
      `${JSON.stringify(manifest, null, 2)}\n`,
    );
    const records = Array.isArray(manifest.files) ? manifest.files : [];
    const recordByPath = new Map(
      records
        .filter((record) => typeof record?.path === 'string')
        .map((record) => [record.path, record]),
    );
    for (const expectedName of RF_W036_VERIFIER_EXPECTED_FILES) {
      if (expectedName === 'manifest.json') continue;
      const record = recordByPath.get(expectedName);
      recorder.check(
        `manifest.record.${expectedName}.present`,
        Boolean(record),
      );
      const buffer = fileBuffers.get(expectedName);
      if (!record || !buffer) continue;
      recorder.check(
        'file-bytes-mismatch',
        record.bytes === buffer.length,
        {
          path: expectedName,
          actual: buffer.length,
          expected: record.bytes,
        },
      );
      recorder.check(
        'file-sha256-mismatch',
        record.sha256 === sha256(buffer),
        {
          path: expectedName,
          actual: sha256(buffer),
          expected: record.sha256,
        },
      );
      recorder.equal(
        `manifest.record.${expectedName}.lines`,
        record.lines,
        expectedName.endsWith('.png')
          ? null
          : lineCount(buffer.toString('utf8')),
      );
    }
    for (const record of records) {
      if (typeof record?.path !== 'string') continue;
      const targetPath = path.resolve(resolvedDirectory, record.path);
      const isInsideDirectory = targetPath.startsWith(
        `${resolvedDirectory}${path.sep}`,
      );
      recorder.check(
        `manifest.record.${record.path}.insideOutput`,
        isInsideDirectory,
      );
      if (!isInsideDirectory) continue;
      const buffer = fileBuffers.get(record.path);
      if (!buffer) continue;
      recorder.equal(
        `manifest.record.${record.path}.crossCheckBytes`,
        record.bytes,
        buffer.length,
      );
      recorder.equal(
        `manifest.record.${record.path}.crossCheckSha256`,
        record.sha256,
        sha256(buffer),
      );
    }
  }

  for (const screenshot of RF_W036_VERIFIER_EXPECTED_FILES.filter((name) => (
    name.endsWith('.png')
  ))) {
    const buffer = fileBuffers.get(screenshot);
    if (!buffer) continue;
    recorder.equal(
      `screenshot.${screenshot}.dimensions`,
      pngDimensions(buffer),
      { width: RF_W036_VIEWPORT.width, height: RF_W036_VIEWPORT.height },
    );
    recorder.check(
      `screenshot.${screenshot}.minimumBytes`,
      buffer.length >= RF_W036_MINIMUM_SCREENSHOT_BYTES,
      { actual: buffer.length, minimum: RF_W036_MINIMUM_SCREENSHOT_BYTES },
    );
    try {
      const colors = sampledColorCount(buffer);
      recorder.check(
        `screenshot.${screenshot}.nonSolid`,
        colors > 1,
        { sampledColorCount: colors },
      );
    } catch (error) {
      recorder.check(`screenshot.${screenshot}.decode`, false, {
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const classificationRead = parseJsonFile(
    path.join(resolvedDirectory, 'classification-matrix.json'),
    recorder,
    'classification.json',
  );
  const activeRead = parseJsonFile(
    path.join(resolvedDirectory, 'active-zone-matrix.json'),
    recorder,
    'activeZoneMatrix.json',
  );
  const reportRead = parseJsonFile(
    path.join(resolvedDirectory, 'report.json'),
    recorder,
    'report.json',
  );
  const classification = classificationRead.value;
  const active = activeRead.value;
  const report = reportRead.value;
  if (classificationRead.text !== null && isObject(classification)) {
    recorder.equal(
      'classification.canonicalJson',
      classificationRead.text,
      `${JSON.stringify(classification, null, 2)}\n`,
    );
  }
  if (activeRead.text !== null && isObject(active)) {
    recorder.equal(
      'active.canonicalJson',
      activeRead.text,
      `${JSON.stringify(active, null, 2)}\n`,
    );
  }
  if (reportRead.text !== null && isObject(report)) {
    recorder.equal(
      'report.canonicalJson',
      reportRead.text,
      serializeRfW036Report(report),
    );
  }

  verifyClassificationMatrix(classification, recorder);
  verifyActiveZoneMatrix(active, classification, recorder);

  recorder.equal('report.present', isObject(report), true);
  if (isObject(report)) {
    recorder.equal('report.schema', report.schema, RF_W036_SCHEMA);
    recorder.equal('report.generatedAt', report.generatedAt, RF_W036_GENERATED_AT);
    recorder.equal('report.workItem', report.workItem, RF_W036_WORK_ITEM);
    recorder.equal('report.issue', report.issue, RF_W036_ISSUE);
    recorder.equal(
      'report.status',
      report.status,
      'classification-blocked-browser-diagnostics-complete-original-proof-open',
    );
    recorder.equal(
      'report.scope',
      report.scope,
      {
        activeZoneIds: [...RF_W036_ACTIVE_ZONE_IDS],
        auditedOutdoorZoneIds: [...RF_W036_AUDITED_OUTDOOR_ZONE_IDS],
        explicitlyUnauditedActiveInteriorIds: [
          ...RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS,
        ],
        browser: 'headless Chromium + SwiftShader WebGL',
        viewport: { ...RF_W036_VIEWPORT },
        fixture: '隔离内存服务固定角色位置；不宣称自然漫游',
        naturalTraversalClaimed: false,
        runtimeCorrectionApproved: false,
        runtimeCorrectionApplied: false,
        assetRelocationApplied: 0,
        defaultPlacementPolicyChanged: false,
        productRuntimeSourceModified: false,
      },
    );
    recorder.equal(
      'report.capabilityDeclaration',
      report.capabilityDeclaration,
      classification?.capabilityDeclaration,
    );
    recorder.equal(
      'report.baselineInvariants',
      report.baselineInvariants,
      EXPECTED_BASELINE_INVARIANTS,
    );
    recorder.equal(
      'report.classificationMatrixCrossCheck',
      report.classificationMatrix,
      classification,
    );
    recorder.equal(
      'report.activeZoneMatrixCrossCheck',
      report.activeZoneMatrix,
      active,
    );
    const residualRows = Array.isArray(report.residualLedger)
      ? report.residualLedger.map((entry) => ({
        id: entry?.id,
        status: entry?.status,
        candidateCount: entry?.candidateCount,
      }))
      : [];
    recorder.equal(
      'report.residualLedger',
      residualRows,
      EXPECTED_RESIDUAL_ROWS,
    );
    recorder.check(
      'report.boundaries',
      Array.isArray(report.boundaries)
        && report.boundaries.length >= 6
        && report.boundaries.some((entry) => (
          String(entry).includes('runtimeCorrectionApproved=false')
        ))
        && report.boundaries.some((entry) => (
          String(entry).includes('Active Interior')
        )),
    );
    recorder.equal(
      'report.markdownCanonical',
      fileTexts.get('report.md'),
      renderRfW036Markdown(report),
    );
    const markdown = fileTexts.get('report.md') ?? '';
    recorder.check(
      'report.markdownEvidence',
      markdown.includes('# RF-W036')
        && markdown.includes('13272 / 12873 / 23 / 376')
        && markdown.includes('17 / 6 / 11')
        && markdown.includes('4 / 0')
        && markdown.includes('runtimeCorrectionApproved=false')
        && markdown.includes('assetRelocationApplied=0'),
    );
    const browserEvidence = report.browserEvidence;
    recorder.equal(
      'browser.present',
      isObject(browserEvidence),
      true,
    );
    if (isObject(browserEvidence)) {
      recorder.equal(
        'browser.identity',
        {
          schema: browserEvidence.schema,
          generatedAt: browserEvidence.generatedAt,
          workItem: browserEvidence.workItem,
          issue: browserEvidence.issue,
          reportSchema: browserEvidence.reportSchema,
          browser: browserEvidence.browser,
          viewport: browserEvidence.viewport,
          fixedRafTimestamp: browserEvidence.fixedRafTimestamp,
        },
        {
          schema: RF_W036_BROWSER_SCHEMA,
          generatedAt: RF_W036_GENERATED_AT,
          workItem: RF_W036_WORK_ITEM,
          issue: RF_W036_ISSUE,
          reportSchema: RF_W036_SCHEMA,
          browser: 'headless Chromium + SwiftShader WebGL',
          viewport: { ...RF_W036_VIEWPORT },
          fixedRafTimestamp: 160_000,
        },
      );
      const scenarios = Array.isArray(browserEvidence.scenarios)
        ? browserEvidence.scenarios
        : [];
      recorder.equal(
        'browser.scenarioOrder',
        scenarios.map((scenario) => scenario?.id),
        EXPECTED_BROWSER_SCENARIOS.map((scenario) => scenario.id),
      );
      for (const spec of EXPECTED_BROWSER_SCENARIOS) {
        const scenario = scenarios.find((entry) => entry?.id === spec.id);
        verifyBrowserScenario(
          spec,
          scenario,
          fileBuffers.get(spec.screenshot),
          classification,
          recorder,
        );
      }
      const errorCounts = Object.fromEntries(
        EXPECTED_DIAGNOSTIC_KEYS.map((key) => [
          key,
          scenarios.reduce((sum, scenario) => (
            sum + (Array.isArray(scenario?.diagnostics?.[key])
              ? scenario.diagnostics[key].length
              : 0)
          ), 0),
        ]),
      );
      recorder.equal(
        'browser.summary',
        browserEvidence.summary,
        {
          scenarios: 4,
          passed: 4,
          failed: 0,
          screenshots: 4,
          ...errorCounts,
        },
      );
    }
  }

  const matchedFiles = RF_W036_VERIFIER_EXPECTED_FILES.filter((fileName) => {
    if (!fileBuffers.has(fileName)) return false;
    return !recorder.mismatches.some((mismatch) => (
      mismatch.detail?.path === fileName
      || String(mismatch.code ?? '').includes(fileName)
    ));
  }).length;
  return {
    schema: RF_W036_VERIFIER_SCHEMA,
    passed: recorder.mismatches.length === 0,
    checkedFiles: RF_W036_VERIFIER_EXPECTED_FILES.length,
    matchedFiles: recorder.mismatches.length === 0
      ? RF_W036_VERIFIER_EXPECTED_FILES.length
      : matchedFiles,
    checks: recorder.checks,
    mismatches: recorder.mismatches,
  };
}

function printHelp() {
  process.stdout.write([
    '用法：node scripts/verify-rf-w036-scene-grounding-alignment.mjs [--verify]',
    '',
    '只读校验 RF-W036 的 9 文件 exact-set、manifest、矩阵、Active17 null、',
    '四场景 Chromium 证据、五类错误计数、截图哈希与报告一致性。',
    '',
  ].join('\n'));
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }
  const unknown = args.filter((argument) => argument !== '--verify');
  if (unknown.length > 0) {
    throw new Error(`未知参数：${unknown.join(' ')}`);
  }
  const result = verifyRfW036OutputDirectory(DEFAULT_OUTPUT_DIRECTORY);
  if (!result.passed) {
    process.stderr.write(
      `[verify-rf-w036-scene-grounding-alignment] FAIL checks=${result.checks} mismatches=${result.mismatches.length}\n`,
    );
    for (const mismatch of result.mismatches) {
      process.stderr.write(`${JSON.stringify(mismatch)}\n`);
    }
    process.exitCode = 1;
    return;
  }
  const manifestBuffer = fs.readFileSync(
    path.join(DEFAULT_OUTPUT_DIRECTORY, 'manifest.json'),
  );
  process.stdout.write([
    '[verify-rf-w036-scene-grounding-alignment] PASS',
    `files=${result.matchedFiles}/${result.checkedFiles}`,
    `checks=${result.checks}`,
    'mismatches=0',
    `raw/mapped/exceptions/diagnostic=13272/12873/23/376`,
    'active17=6-audited+11-null',
    'scenarios=4/4',
    'errors=0/0/0/0/0',
    `manifest.sha256=${sha256(manifestBuffer)}`,
    `output=${DEFAULT_OUTPUT_DIRECTORY}`,
  ].join('\n'));
  process.stdout.write('\n');
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    main();
  } catch (error) {
    process.stderr.write(
      `RF-W036 verifier 失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  }
}
