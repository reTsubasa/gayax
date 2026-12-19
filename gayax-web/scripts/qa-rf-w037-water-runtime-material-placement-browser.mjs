#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { decodePng } from '../src/magic-frame-analysis.js';
import { createApplication } from '../src/server.js';
import { WORLDS, publicWorld } from '../src/worlds.js';

export const RF_W037_BROWSER_SCHEMA =
  'gayax-rf-w037-water-runtime-material-placement-browser-v1';
export const RF_W037_BROWSER_MANIFEST_SCHEMA =
  'gayax-rf-w037-water-runtime-material-placement-browser-manifest-v1';
export const RF_W037_WORK_ITEM = 'RF-W037';
export const RF_W037_ISSUE = '#116';
export const RF_W037_GENERATED_AT = '2026-12-19T12:00:00.000Z';
export const RF_W037_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W037_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W037_FIXED_RAF_TIMESTAMP = 300_000;
export const RF_W037_FROZEN_FRAME_COUNT = 12;
export const RF_W037_CAMERA_TOLERANCE = Object.freeze({
  yaw: 0.0006,
  pitch: 0.0006,
  distance: 0.02,
});
export const RF_W037_PIXEL_THRESHOLDS = Object.freeze({
  minimumChangedPixels: 500,
  minimumStronglyChangedPixels: 250,
  strongChannelDelta: 18,
  minimumMeanAbsoluteChannelDelta: 0.08,
});
export const RF_W037_IGNORED_UI_REGIONS = Object.freeze([
  Object.freeze({ x: 0, y: 0, width: 410, height: 150 }),
  Object.freeze({ x: 500, y: 0, width: 500, height: 160 }),
  Object.freeze({ x: 1090, y: 0, width: 350, height: 430 }),
  Object.freeze({ x: 0, y: 780, width: 410, height: 120 }),
  Object.freeze({ x: 410, y: 700, width: 600, height: 200 }),
]);
export const RF_W037_EXPECTED_FILES = Object.freeze([
  'manifest.json',
  'report.json',
  'report.md',
  'zone299-placement-request-boundary.png',
  'zone410-blocked-placement.png',
  'zone499-opaque-water-on.png',
  'zone499-opaque-water-off.png',
  'zone599-tristrips-water-on.png',
  'zone599-tristrips-water-off.png',
]);
export const RF_W037_EXPECTED_SCENARIOS = Object.freeze([
  'zone299-placement-request-boundary',
  'zone410-blocked-placement',
  'zone499-material-state',
  'zone599-tristrips',
]);
export const RF_W037_SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'zone299-placement-request-boundary',
    mode: 'single',
    zoneId: '299',
    name: '辽野之国',
    loaderFamily: 2,
    observer: Object.freeze({ x: 18611.5, y: 8133.400390625 }),
    waterTarget: Object.freeze({ x: 18125, y: 9500 }),
    camera: Object.freeze({ pitch: 0.32, distance: 52 }),
    screenshot: 'zone299-placement-request-boundary.png',
    nifIds: Object.freeze(['w200', 'w201', 'w204']),
    blockedNifIds: Object.freeze(['w202', 'w203']),
    textures: Object.freeze([
      'w200_00.png',
      'w201_00.png',
      'w201_01.png',
      'w204_00.png',
    ]),
    expected: Object.freeze({
      status: 'ready',
      sceneCount: 3,
      decodedShapeCount: 27,
      skippedShapeCount: 1,
      gpuUploadedShapeCount: 27,
      textureUploadedCount: 4,
      materialInstanceCount: 27,
      drawCalls: 27,
      drawnShapeCount: 27,
      drawnNifCount: 3,
      triangles: 9878,
      vertices: 5964,
      materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 27 }),
      depthStateCounts: Object.freeze({
        tested: 27,
        writeEnabled: 0,
        writeDisabled: 27,
        rawWriteRequested: 27,
      }),
      deferredParticleShapeCount: 1,
      tristripsShapeCount: 0,
      eligibleEntryCount: 3,
      blockedEntryCount: 2,
      blockReasons: Object.freeze(['placement-partial-outside-modern-zone']),
      boundaryToleranceNifIds: Object.freeze([]),
      records: Object.freeze([
        Object.freeze({
          nifId: 'w200',
          shapeCount: 1,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 1,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w201',
          shapeCount: 15,
          skippedShapeCount: 1,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 15,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 1,
        }),
        Object.freeze({
          nifId: 'w204',
          shapeCount: 11,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 11,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
      ]),
    }),
  }),
  Object.freeze({
    id: 'zone410-blocked-placement',
    mode: 'single',
    zoneId: '410',
    name: '自由城市 妮塔',
    loaderFamily: 4,
    observer: Object.freeze({ x: 2500, y: 2500 }),
    waterTarget: Object.freeze({ x: 2500, y: 4000 }),
    camera: Object.freeze({ pitch: 0.32, distance: 52 }),
    screenshot: 'zone410-blocked-placement.png',
    nifIds: Object.freeze([]),
    blockedNifIds: Object.freeze([
      'w400',
      'w401',
      'w402',
      'w403',
      'w404',
      'w406',
      'w407',
      'w409',
    ]),
    textures: Object.freeze([]),
    expected: Object.freeze({
      status: 'blocked-placement',
      sceneCount: 0,
      decodedShapeCount: 0,
      skippedShapeCount: 0,
      gpuUploadedShapeCount: 0,
      textureUploadedCount: 0,
      materialInstanceCount: 0,
      drawCalls: 0,
      drawnShapeCount: 0,
      drawnNifCount: 0,
      triangles: 0,
      vertices: 0,
      materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 0 }),
      depthStateCounts: Object.freeze({
        tested: 0,
        writeEnabled: 0,
        writeDisabled: 0,
        rawWriteRequested: 0,
      }),
      deferredParticleShapeCount: 0,
      tristripsShapeCount: 0,
      eligibleEntryCount: 0,
      blockedEntryCount: 8,
      blockReasons: Object.freeze([
        'placement-requires-dynamic-verification',
      ]),
      boundaryToleranceNifIds: Object.freeze([]),
      records: Object.freeze([]),
    }),
  }),
  Object.freeze({
    id: 'zone499-material-state',
    mode: 'ab',
    zoneId: '499',
    name: '国界',
    loaderFamily: 4,
    observer: Object.freeze({ x: 17000, y: 12000 }),
    waterTarget: Object.freeze({ x: 17400, y: 11000 }),
    camera: Object.freeze({ pitch: 0.55, distance: 70 }),
    onScreenshot: 'zone499-opaque-water-on.png',
    offScreenshot: 'zone499-opaque-water-off.png',
    nifIds: Object.freeze([
      'w400',
      'w401',
      'w402',
      'w403',
      'w404',
      'w406',
      'w407',
      'w409',
    ]),
    blockedNifIds: Object.freeze([]),
    textures: Object.freeze([
      'w400_00.png',
      'w401_00.png',
      'w402_00.png',
      'w403_00.png',
      'w404_00.png',
      'w404_01.png',
      'w406_00.png',
      'w407_00.png',
      'w409_00.png',
    ]),
    expected: Object.freeze({
      status: 'ready',
      sceneCount: 8,
      decodedShapeCount: 13,
      skippedShapeCount: 0,
      gpuUploadedShapeCount: 13,
      textureUploadedCount: 9,
      materialInstanceCount: 13,
      drawCalls: 13,
      drawnShapeCount: 13,
      drawnNifCount: 8,
      triangles: 3852,
      vertices: 2537,
      materialStateCounts: Object.freeze({ opaque: 6, alphaBlended: 7 }),
      depthStateCounts: Object.freeze({
        tested: 13,
        writeEnabled: 6,
        writeDisabled: 7,
        rawWriteRequested: 13,
      }),
      deferredParticleShapeCount: 0,
      tristripsShapeCount: 0,
      eligibleEntryCount: 8,
      blockedEntryCount: 0,
      blockReasons: Object.freeze([]),
      boundaryToleranceNifIds: Object.freeze(['w409']),
      records: Object.freeze([
        Object.freeze({
          nifId: 'w400',
          shapeCount: 1,
          skippedShapeCount: 0,
          opaqueShapeCount: 1,
          alphaBlendedShapeCount: 0,
          depthWriteShapeCount: 1,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w401',
          shapeCount: 1,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 1,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w402',
          shapeCount: 2,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 2,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w403',
          shapeCount: 4,
          skippedShapeCount: 0,
          opaqueShapeCount: 4,
          alphaBlendedShapeCount: 0,
          depthWriteShapeCount: 4,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w404',
          shapeCount: 2,
          skippedShapeCount: 0,
          opaqueShapeCount: 1,
          alphaBlendedShapeCount: 1,
          depthWriteShapeCount: 1,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w406',
          shapeCount: 1,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 1,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w407',
          shapeCount: 1,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 1,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w409',
          shapeCount: 1,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 1,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
      ]),
    }),
  }),
  Object.freeze({
    id: 'zone599-tristrips',
    mode: 'ab',
    zoneId: '599',
    name: 'Island of Red Desert',
    loaderFamily: 5,
    observer: Object.freeze({ x: 6465, y: 3057 }),
    waterTarget: Object.freeze({ x: 8200, y: 6500 }),
    camera: Object.freeze({ pitch: 0.55, distance: 70 }),
    onScreenshot: 'zone599-tristrips-water-on.png',
    offScreenshot: 'zone599-tristrips-water-off.png',
    nifIds: Object.freeze(['w500', 'w501', 'w502', 'w503']),
    blockedNifIds: Object.freeze([]),
    textures: Object.freeze([
      'w500_00.png',
      'w501_00.png',
      'w502_00.png',
      'w503_00.png',
    ]),
    expected: Object.freeze({
      status: 'ready',
      sceneCount: 4,
      decodedShapeCount: 6,
      skippedShapeCount: 0,
      gpuUploadedShapeCount: 6,
      textureUploadedCount: 4,
      materialInstanceCount: 6,
      drawCalls: 6,
      drawnShapeCount: 6,
      drawnNifCount: 4,
      triangles: 14065,
      vertices: 5220,
      materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 6 }),
      depthStateCounts: Object.freeze({
        tested: 6,
        writeEnabled: 0,
        writeDisabled: 6,
        rawWriteRequested: 6,
      }),
      deferredParticleShapeCount: 0,
      tristripsShapeCount: 6,
      eligibleEntryCount: 4,
      blockedEntryCount: 0,
      blockReasons: Object.freeze([]),
      boundaryToleranceNifIds: Object.freeze(['w501', 'w503']),
      records: Object.freeze([
        Object.freeze({
          nifId: 'w500',
          shapeCount: 2,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 2,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 2,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w501',
          shapeCount: 1,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 1,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 1,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w502',
          shapeCount: 2,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 2,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 2,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w503',
          shapeCount: 1,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 1,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 1,
          deferredParticleShapeCount: 0,
        }),
      ]),
    }),
  }),
]);

export const RF_W037_W031_REGRESSION_SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'zone199-w031-regression',
    mode: 'ab',
    zoneId: '199',
    name: '北海之国',
    loaderFamily: 1,
    observer: Object.freeze({ x: 5950, y: 10500 }),
    waterTarget: Object.freeze({ x: 5910, y: 10560 }),
    camera: Object.freeze({ pitch: 0.32, distance: 52 }),
    onScreenshot: 'zone199-w031-regression-water-on.png',
    offScreenshot: 'zone199-w031-regression-water-off.png',
    nifIds: Object.freeze(['w100', 'w101', 'w102', 'w103', 'w104']),
    blockedNifIds: Object.freeze([]),
    textures: Object.freeze([
      'w100_00.png',
      'w101_00.png',
      'w102_00.png',
      'w102_01.png',
      'w103_00.png',
      'w103_01.png',
      'w104_00.png',
    ]),
    expected: Object.freeze({
      status: 'ready',
      sceneCount: 5,
      decodedShapeCount: 93,
      skippedShapeCount: 5,
      gpuUploadedShapeCount: 93,
      textureUploadedCount: 7,
      materialInstanceCount: 93,
      drawCalls: 93,
      drawnShapeCount: 93,
      drawnNifCount: 5,
      triangles: 28499,
      vertices: 16988,
      materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 93 }),
      depthStateCounts: Object.freeze({
        tested: 93,
        writeEnabled: 0,
        writeDisabled: 93,
        rawWriteRequested: 77,
      }),
      deferredParticleShapeCount: 5,
      tristripsShapeCount: 0,
      eligibleEntryCount: 5,
      blockedEntryCount: 0,
      blockReasons: Object.freeze([]),
      boundaryToleranceNifIds: Object.freeze(['w104']),
      records: Object.freeze([
        Object.freeze({
          nifId: 'w100',
          shapeCount: 2,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 2,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w101',
          shapeCount: 9,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 9,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w102',
          shapeCount: 33,
          skippedShapeCount: 3,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 33,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 3,
        }),
        Object.freeze({
          nifId: 'w103',
          shapeCount: 36,
          skippedShapeCount: 2,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 36,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 2,
        }),
        Object.freeze({
          nifId: 'w104',
          shapeCount: 13,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 13,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
      ]),
    }),
  }),
  Object.freeze({
    id: 'zone399-w031-regression',
    mode: 'ab',
    zoneId: '399',
    name: '日出之国',
    loaderFamily: 3,
    observer: Object.freeze({ x: 5850, y: 4300 }),
    waterTarget: Object.freeze({ x: 5790, y: 4340 }),
    camera: Object.freeze({ pitch: 0.32, distance: 52 }),
    onScreenshot: 'zone399-w031-regression-water-on.png',
    offScreenshot: 'zone399-w031-regression-water-off.png',
    nifIds: Object.freeze(['w300', 'w301', 'w302', 'w303', 'w304']),
    blockedNifIds: Object.freeze([]),
    textures: Object.freeze([
      'w300_00.png',
      'w301_00.png',
      'w301_01.png',
      'w302_00.png',
      'w302_01.png',
      'w303_00.png',
      'w304_00.png',
    ]),
    expected: Object.freeze({
      status: 'ready',
      sceneCount: 5,
      decodedShapeCount: 27,
      skippedShapeCount: 4,
      gpuUploadedShapeCount: 27,
      textureUploadedCount: 7,
      materialInstanceCount: 27,
      drawCalls: 27,
      drawnShapeCount: 27,
      drawnNifCount: 5,
      triangles: 7439,
      vertices: 4814,
      materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 27 }),
      depthStateCounts: Object.freeze({
        tested: 27,
        writeEnabled: 0,
        writeDisabled: 27,
        rawWriteRequested: 27,
      }),
      deferredParticleShapeCount: 4,
      tristripsShapeCount: 0,
      eligibleEntryCount: 5,
      blockedEntryCount: 0,
      blockReasons: Object.freeze([]),
      boundaryToleranceNifIds: Object.freeze([]),
      records: Object.freeze([
        Object.freeze({
          nifId: 'w300',
          shapeCount: 2,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 2,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w301',
          shapeCount: 11,
          skippedShapeCount: 2,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 11,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 2,
        }),
        Object.freeze({
          nifId: 'w302',
          shapeCount: 8,
          skippedShapeCount: 2,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 8,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 2,
        }),
        Object.freeze({
          nifId: 'w303',
          shapeCount: 3,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 3,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
        Object.freeze({
          nifId: 'w304',
          shapeCount: 3,
          skippedShapeCount: 0,
          opaqueShapeCount: 0,
          alphaBlendedShapeCount: 3,
          depthWriteShapeCount: 0,
          tristripsShapeCount: 0,
          deferredParticleShapeCount: 0,
        }),
      ]),
    }),
  }),
]);

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w037-water-runtime-material-placement',
);
const failureArtifactPath = path.join(
  projectRoot,
  'output',
  'rf-w037-browser-failure.json',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const STORAGE_KEY = 'gayax-web-session-v1';
const EXPECTED_BASELINE_MANIFEST_CONSOLE_ERROR =
  'Failed to load resource: the server responded with a status of 404 (Not Found)';
const EXPECTED_BASELINE_ERROR = Object.freeze({
  code: 'WATER_RUNTIME_FETCH_FAILED',
  message: '水体资源响应失败：/api/water-assets/manifest (404)',
  status: 404,
});
const EXPECTED_COMMON_RESIDUALS = Object.freeze([
  'uv-controller-runtime-deferred',
  'detail-and-dark-texture-stages-deferred',
  'original-lighting-fog-reflection-refraction-deferred',
  'transparent-sorting-deferred',
  'depth-function-enum-label-inferred',
  'transparent-depth-write-policy-deferred',
]);
const EXPECTED_PLACEMENT_ENTRIES = Object.freeze({
  '199': Object.freeze([
    ['w100', false, 0],
    ['w101', false, 0],
    ['w102', false, 0],
    ['w103', false, 0],
    ['w104', true, 3.90625],
  ].map(([nifId, boundaryToleranceApplied, outsideArea]) => Object.freeze({
    nifId,
    eligible: true,
    blockReason: null,
    placementStatus: 'within-modern-zone',
    boundaryToleranceApplied,
    outsideArea,
    outsideRatio: 0,
    boundaryContactOnly: false,
    requestEligible: true,
    geometryClipped: false,
  }))),
  '299': Object.freeze([
    Object.freeze({
      nifId: 'w200',
      eligible: true,
      blockReason: null,
      placementStatus: 'within-modern-zone',
      boundaryToleranceApplied: false,
      outsideArea: 0,
      outsideRatio: 0,
      boundaryContactOnly: false,
      requestEligible: true,
      geometryClipped: false,
    }),
    Object.freeze({
      nifId: 'w201',
      eligible: true,
      blockReason: null,
      placementStatus: 'within-modern-zone',
      boundaryToleranceApplied: false,
      outsideArea: 0,
      outsideRatio: 0,
      boundaryContactOnly: false,
      requestEligible: true,
      geometryClipped: false,
    }),
    Object.freeze({
      nifId: 'w202',
      eligible: false,
      blockReason: 'placement-partial-outside-modern-zone',
      placementStatus: 'partial-outside-modern-zone',
      boundaryToleranceApplied: false,
      outsideArea: 5_000_000,
      outsideRatio: 0.125,
      boundaryContactOnly: false,
      requestEligible: false,
      geometryClipped: false,
    }),
    Object.freeze({
      nifId: 'w203',
      eligible: false,
      blockReason: 'placement-partial-outside-modern-zone',
      placementStatus: 'partial-outside-modern-zone',
      boundaryToleranceApplied: false,
      outsideArea: 5_000_000,
      outsideRatio: 0.192308,
      boundaryContactOnly: false,
      requestEligible: false,
      geometryClipped: false,
    }),
    Object.freeze({
      nifId: 'w204',
      eligible: true,
      blockReason: null,
      placementStatus: 'within-modern-zone',
      boundaryToleranceApplied: false,
      outsideArea: 0,
      outsideRatio: 0,
      boundaryContactOnly: false,
      requestEligible: true,
      geometryClipped: false,
    }),
  ]),
  '399': Object.freeze([
    'w300',
    'w301',
    'w302',
    'w303',
    'w304',
  ].map((nifId) => Object.freeze({
    nifId,
    eligible: true,
    blockReason: null,
    placementStatus: 'within-modern-zone',
    boundaryToleranceApplied: false,
    outsideArea: 0,
    outsideRatio: 0,
    boundaryContactOnly: false,
    requestEligible: true,
    geometryClipped: false,
  }))),
  '410': Object.freeze([
    ['w400', false, 540_000],
    ['w401', false, 450_000],
    ['w402', false, 2_860_000],
    ['w403', true, 13_759_999.550781],
    ['w404', false, 5_600_000],
    ['w406', false, 5_890_000],
    ['w407', false, 14_000_000],
    ['w409', false, 16_380_000],
  ].map(([nifId, boundaryContactOnly, outsideArea]) => Object.freeze({
    nifId,
    eligible: false,
    blockReason: 'placement-requires-dynamic-verification',
    placementStatus: 'outside-modern-zone',
    boundaryToleranceApplied: false,
    outsideArea,
    outsideRatio: 1,
    boundaryContactOnly,
    requestEligible: false,
    geometryClipped: false,
  }))),
  '499': Object.freeze([
    'w400',
    'w401',
    'w402',
    'w403',
    'w404',
    'w406',
    'w407',
    'w409',
  ].map((nifId) => Object.freeze({
    nifId,
    eligible: true,
    blockReason: null,
    placementStatus: 'within-modern-zone',
    boundaryToleranceApplied: nifId === 'w409',
    outsideArea: nifId === 'w409' ? 0.761719 : 0,
    outsideRatio: 0,
    boundaryContactOnly: false,
    requestEligible: true,
    geometryClipped: false,
  }))),
  '599': Object.freeze([
    ['w500', false, 0, 0],
    ['w501', true, 11.915568, 0.000001],
    ['w502', false, 0, 0],
    ['w503', true, 11.718751, 0],
  ].map(([
    nifId,
    boundaryToleranceApplied,
    outsideArea,
    outsideRatio,
  ]) => Object.freeze({
    nifId,
    eligible: true,
    blockReason: null,
    placementStatus: 'within-modern-zone',
    boundaryToleranceApplied,
    outsideArea,
    outsideRatio,
    boundaryContactOnly: false,
    requestEligible: true,
    geometryClipped: false,
  }))),
});

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function normalizeAngle(radians) {
  const fullTurn = Math.PI * 2;
  return ((radians % fullTurn) + fullTurn + Math.PI) % fullTurn - Math.PI;
}

export function cameraYawTowardPoint(from, target) {
  const dx = Number(target.x) - Number(from.x);
  const dy = Number(target.y) - Number(from.y);
  if (![dx, dy].every(Number.isFinite)) {
    throw new TypeError('相机目标坐标必须是有限数值');
  }
  if (Math.hypot(dx, dy) <= 0.001) return 0;
  return normalizeAngle(Math.atan2(-dx, -dy));
}

export function buildCameraInputPlan(
  currentCamera,
  desiredCamera,
  viewport = RF_W037_VIEWPORT,
) {
  const currentYaw = Number(currentCamera?.yaw);
  const currentPitch = Number(currentCamera?.pitch);
  const currentDistance = Number(currentCamera?.distance);
  const desiredYaw = Number(desiredCamera?.yaw);
  const desiredPitch = Number(desiredCamera?.pitch);
  const desiredDistance = Number(desiredCamera?.distance);
  if (
    ![currentYaw, currentPitch, currentDistance].every(Number.isFinite)
    || ![desiredYaw, desiredPitch, desiredDistance].every(Number.isFinite)
  ) {
    throw new TypeError('相机输入计划需要六个有限数值');
  }
  const width = Number(viewport.width);
  const height = Number(viewport.height);
  const startX = Math.round(width * 0.5);
  const startY = Math.round(height * 0.5);
  const deltaYaw = normalizeAngle(desiredYaw - currentYaw);
  const deltaPitch = desiredPitch - currentPitch;
  const endX = Number((startX - deltaYaw / 0.005).toFixed(3));
  const endY = Number((startY + deltaPitch / 0.004).toFixed(3));
  if (
    endX < 12
    || endX > width - 12
    || endY < 12
    || endY > height - 12
  ) {
    throw new RangeError(`固定相机手势超出视口：(${endX}, ${endY})`);
  }
  const wheelDeltaY = desiredDistance > 0 && currentDistance > 0
    ? Math.log(desiredDistance / currentDistance) / 0.0012
    : 0;
  return {
    drag: {
      button: 'right',
      startX,
      startY,
      endX,
      endY,
    },
    wheel: {
      x: startX,
      y: startY,
      deltaY: Number(wheelDeltaY.toFixed(6)),
    },
    expected: {
      yaw: normalizeAngle(desiredYaw),
      pitch: desiredPitch,
      distance: desiredDistance,
    },
  };
}

function round(value, digits = 4) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundNullable(value, digits = 4) {
  if (value === null || value === undefined || value === '') return null;
  return round(value, digits);
}

function roundPoint(point, digits = 4) {
  if (!Array.isArray(point)) return null;
  return point.map((value) => roundNullable(value, digits));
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

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function fileRecord(relativePath, buffer) {
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: relativePath.endsWith('.png')
      ? null
      : lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
  };
}

function compareText(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function sortedObjectKeys(value) {
  if (Array.isArray(value)) return value.map(sortedObjectKeys);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort(compareText)
      .map((key) => [key, sortedObjectKeys(value[key])]),
  );
}

function isInsideIgnoredUiRegion(x, y) {
  return RF_W037_IGNORED_UI_REGIONS.some((region) => (
    x >= region.x
    && x < region.x + region.width
    && y >= region.y
    && y < region.y + region.height
  ));
}

function comparePng(leftBuffer, rightBuffer, crop = null) {
  const left = decodePng(leftBuffer);
  const right = decodePng(rightBuffer);
  if (left.width !== right.width || left.height !== right.height) {
    throw new Error('水面截图尺寸不一致');
  }
  const minX = Math.max(0, Math.floor(crop?.x ?? 0));
  const minY = Math.max(0, Math.floor(crop?.y ?? 0));
  const maxX = Math.min(
    left.width,
    Math.ceil((crop?.x ?? 0) + (crop?.width ?? left.width)),
  );
  const maxY = Math.min(
    left.height,
    Math.ceil((crop?.y ?? 0) + (crop?.height ?? left.height)),
  );
  let comparedPixels = 0;
  let ignoredUiPixels = 0;
  let changedPixels = 0;
  let stronglyChangedPixels = 0;
  let sumAbsoluteRgbDelta = 0;
  let maxChannelDelta = 0;
  let changedMinX = left.width;
  let changedMinY = left.height;
  let changedMaxX = -1;
  let changedMaxY = -1;
  for (let y = minY; y < maxY; y += 1) {
    for (let x = minX; x < maxX; x += 1) {
      if (isInsideIgnoredUiRegion(x, y)) {
        ignoredUiPixels += 1;
        continue;
      }
      comparedPixels += 1;
      const offset = (y * left.width + x) * 4;
      let pixelMaxDelta = 0;
      for (let channel = 0; channel < 3; channel += 1) {
        const delta = Math.abs(
          left.data[offset + channel] - right.data[offset + channel],
        );
        sumAbsoluteRgbDelta += delta;
        if (delta > maxChannelDelta) maxChannelDelta = delta;
        if (delta > pixelMaxDelta) pixelMaxDelta = delta;
      }
      if (pixelMaxDelta > 0) {
        changedPixels += 1;
        changedMinX = Math.min(changedMinX, x);
        changedMinY = Math.min(changedMinY, y);
        changedMaxX = Math.max(changedMaxX, x);
        changedMaxY = Math.max(changedMaxY, y);
      }
      if (pixelMaxDelta > RF_W037_PIXEL_THRESHOLDS.strongChannelDelta) {
        stronglyChangedPixels += 1;
      }
    }
  }
  return {
    width: left.width,
    height: left.height,
    comparedPixels,
    ignoredUiPixels,
    ignoredUiRegions: RF_W037_IGNORED_UI_REGIONS.map((entry) => ({
      ...entry,
    })),
    changedPixels,
    changedRatio: round(changedPixels / Math.max(1, comparedPixels), 8),
    stronglyChangedPixels,
    stronglyChangedRatio: round(
      stronglyChangedPixels / Math.max(1, comparedPixels),
      8,
    ),
    meanAbsoluteChannelDelta: round(
      sumAbsoluteRgbDelta / Math.max(1, comparedPixels * 3),
      8,
    ),
    maxChannelDelta,
    changedBounds: changedPixels > 0
      ? {
          minX: changedMinX,
          minY: changedMinY,
          maxX: changedMaxX,
          maxY: changedMaxY,
        }
      : null,
  };
}

function createDiagnostics() {
  return {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
    waterRequests: [],
    requestCategories: {
      total: 0,
      waterAssets: 0,
      terrain: 0,
      environment: 0,
      character: 0,
    },
  };
}

function canonicalizeDiagnostics(diagnostics) {
  return {
    consoleErrors: [...diagnostics.consoleErrors].sort(),
    pageErrors: [...diagnostics.pageErrors].sort(),
    requestFailures: [...diagnostics.requestFailures].sort(),
    failedResponses: diagnostics.failedResponses
      .map((entry) => ({ ...entry }))
      .sort((left, right) => (
        compareText(left.pathname, right.pathname)
        || compareText(left.method, right.method)
        || left.status - right.status
      )),
    waterRequests: diagnostics.waterRequests
      .map((entry) => ({ ...entry }))
      .sort((left, right) => (
        compareText(left.pathname, right.pathname)
        || compareText(left.method, right.method)
      )),
    requestCategories: {
      waterAssets: diagnostics.requestCategories.waterAssets,
    },
  };
}

function attachDiagnostics(page, diagnostics) {
  page.on('console', (message) => {
    if (message.type() === 'error') {
      diagnostics.consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    diagnostics.pageErrors.push(error.message);
  });
  page.on('request', (request) => {
    const pathname = new URL(request.url()).pathname;
    diagnostics.requestCategories.total += 1;
    if (pathname.startsWith('/api/water-assets/')) {
      diagnostics.requestCategories.waterAssets += 1;
      diagnostics.waterRequests.push({
        method: request.method(),
        pathname,
      });
    }
    if (pathname.includes('/terrain')) diagnostics.requestCategories.terrain += 1;
    if (pathname.startsWith('/api/environment-assets/')) {
      diagnostics.requestCategories.environment += 1;
    }
    if (pathname.startsWith('/api/character-assets/')) {
      diagnostics.requestCategories.character += 1;
    }
  });
  page.on('requestfailed', (request) => {
    const pathname = new URL(request.url()).pathname;
    diagnostics.requestFailures.push(
      `${request.method()} ${pathname} `
      + `${request.failure()?.errorText || 'request-failed'}`.trim(),
    );
  });
  page.on('response', (response) => {
    const pathname = new URL(response.url()).pathname;
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        method: response.request().method(),
        pathname,
        status: response.status(),
      });
    }
  });
}

async function api(baseUrl, pathname, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      `${method} ${pathname}: ${response.status} ${data.error?.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
}

async function createScenarioIdentity(app, baseUrl, scenario, index) {
  const suffix = `${index + 1}`.padStart(2, '0');
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `w037water${scenario.zoneId}p${suffix}`,
      displayName: `W037水体${suffix}`,
      password: 'W037-Water-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `W037观察${suffix}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: scenario.zoneId === '399'
        ? 'elrunie-兰蒂'
        : 'gerania-图本萨',
    },
  });
  app.database.teleportCharacter(created.character.id, {
    worldId: scenario.zoneId,
    x: scenario.observer.x,
    y: scenario.observer.y,
  });
  const persisted = app.database.getCharacter(created.character.id);
  assert.equal(persisted.worldId, scenario.zoneId);
  assert.ok(Math.abs(persisted.x - scenario.observer.x) < 0.01);
  assert.ok(Math.abs(persisted.y - scenario.observer.y) < 0.01);
  return {
    token: registration.token,
    character: created.character,
    persisted: {
      worldId: persisted.worldId,
      x: round(persisted.x),
      y: round(persisted.y),
    },
  };
}

async function attachDeterministicContext(context, token) {
  await context.addInitScript(({
    sessionToken,
    fixedTimestamp,
    storageKey,
  }) => {
    localStorage.setItem(storageKey, sessionToken);
    window.__gayaxCaptureCamera = true;
    const nativeRaf = window.requestAnimationFrame.bind(window);
    const step = 1000 / 60;
    const state = {
      mode: 'native',
      synthetic: fixedTimestamp,
      remaining: 0,
      frozenFrames: 0,
      totalFrames: 0,
      lastTimestamp: fixedTimestamp,
    };
    window.__w037FrameState = state;
    window.__w037FreezeFrames = (count = 48) => {
      state.mode = 'stepping';
      state.synthetic = fixedTimestamp;
      state.remaining = Math.max(1, Number(count) || 1);
      state.frozenFrames = 0;
    };
    window.requestAnimationFrame = (callback) => nativeRaf((nativeTimestamp) => {
      state.totalFrames += 1;
      let timestamp = nativeTimestamp;
      if (state.mode === 'stepping') {
        timestamp = state.synthetic;
        state.synthetic += step;
        state.remaining -= 1;
        if (state.remaining <= 0) state.mode = 'frozen';
      } else if (state.mode === 'frozen') {
        timestamp = state.synthetic;
        state.frozenFrames += 1;
      }
      state.lastTimestamp = timestamp;
      callback(timestamp);
    });
  }, {
    sessionToken: token,
    fixedTimestamp: RF_W037_FIXED_RAF_TIMESTAMP,
    storageKey: STORAGE_KEY,
  });
}

async function waitForWorldReady(page, scenario) {
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
  await page.waitForFunction(({ zoneName }) => {
    const error = document.querySelector('#gameError');
    const errorText = error?.hidden === false
      ? document.querySelector('#gameErrorText')?.textContent?.trim() ?? ''
      : '';
    if (errorText) throw new Error(zoneName + ' 进入失败：' + errorText);
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim() === zoneName
      && document.querySelector('#gameLoading')?.hidden === true
      && error?.hidden === true
      && assets.environment?.loading === 0
      && assets.render?.loading === 0
      && Number(assets.render?.real || 0) > 0
      && Number(assets.render?.fallback || 0) === 0
    );
  }, { zoneName: scenario.name }, { timeout: 180_000, polling: 250 });
}

async function waitForLobbyStage(page, { actorId, worldId }) {
  await page.waitForFunction(({
    expectedActorId,
    expectedWorldId,
  }) => {
    const canvas = document.querySelector('#lobbyStageCanvas');
    if (!canvas || canvas.dataset.stageReady !== 'true') return false;
    return (
      canvas.dataset.stageActorId === String(expectedActorId)
      && canvas.dataset.stageWorldId === String(expectedWorldId)
      && Number(canvas.dataset.stageReal || 0) > 0
      && Number(canvas.dataset.stageFallback || 0) === 0
      && Number(canvas.dataset.stageLoading || 0) === 0
    );
  }, {
    expectedActorId: actorId,
    expectedWorldId: worldId,
  }, { timeout: 120_000, polling: 100 });
  return page.evaluate(() => {
    const canvas = document.querySelector('#lobbyStageCanvas');
    return {
      actorId: canvas?.dataset.stageActorId ?? null,
      worldId: canvas?.dataset.stageWorldId ?? null,
      modelId: canvas?.dataset.stageModelId ?? null,
      real: Number(canvas?.dataset.stageReal || 0),
      fallback: Number(canvas?.dataset.stageFallback || 0),
      loading: Number(canvas?.dataset.stageLoading || 0),
    };
  });
}

async function readCamera(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    if (!canvas) return null;
    if (canvas.__gayaxCameraState) return canvas.__gayaxCameraState;
    const assets = JSON.parse(canvas.dataset.characterAssets || '{}');
    return assets.camera ?? null;
  });
}

async function waitForCamera(page, desired, timeout = 20_000) {
  try {
    await page.waitForFunction(({ expected, tolerance }) => {
      const canvas = document.querySelector('#gameCanvas');
      const camera = canvas?.__gayaxCameraState
        ?? JSON.parse(canvas?.dataset.characterAssets || '{}').camera
        ?? null;
      if (!camera) return false;
      const normalize = (radians) => {
        const turn = Math.PI * 2;
        return ((radians % turn) + turn + Math.PI) % turn - Math.PI;
      };
      return (
        Math.abs(normalize(camera.yaw - expected.yaw)) <= tolerance.yaw
        && Math.abs(camera.pitch - expected.pitch) <= tolerance.pitch
        && Math.abs(camera.distance - expected.distance) <= tolerance.distance
      );
    }, { expected: desired, tolerance: RF_W037_CAMERA_TOLERANCE }, {
      timeout,
      polling: 50,
    });
  } catch (error) {
    const actual = await readCamera(page);
    throw new Error(
      `相机等待失败 expected=${JSON.stringify(desired)} actual=${JSON.stringify(actual)}；${error?.message ?? error}`,
    );
  }
}

async function applyFixedCamera(page, scenario) {
  const current = await readCamera(page);
  assert.ok(current, `Zone ${scenario.zoneId} 初始相机不可读`);
  const desired = {
    yaw: cameraYawTowardPoint(scenario.observer, scenario.waterTarget),
    pitch: scenario.camera.pitch,
    distance: scenario.camera.distance,
  };
  const plan = buildCameraInputPlan(current, desired, RF_W037_VIEWPORT);
  await page.mouse.move(plan.drag.startX, plan.drag.startY);
  await page.mouse.down({ button: plan.drag.button });
  await page.mouse.move(plan.drag.endX, plan.drag.endY, { steps: 1 });
  await page.mouse.up({ button: plan.drag.button });
  await page.waitForTimeout(120);
  const afterDrag = await readCamera(page);
  const yawError = Math.abs(
    normalizeAngle(afterDrag.yaw - plan.expected.yaw),
  );
  const pitchError = Math.abs(afterDrag.pitch - plan.expected.pitch);
  if (
    yawError > RF_W037_CAMERA_TOLERANCE.yaw
    || pitchError > RF_W037_CAMERA_TOLERANCE.pitch
  ) {
    throw new Error(
      `Zone ${scenario.zoneId} 相机拖拽未命中：yaw=${yawError}, pitch=${pitchError}`,
    );
  }
  const wheelPlan = buildCameraInputPlan(
    afterDrag,
    desired,
    RF_W037_VIEWPORT,
  );
  await page.mouse.move(wheelPlan.wheel.x, wheelPlan.wheel.y);
  await page.mouse.wheel(0, wheelPlan.wheel.deltaY);
  await waitForCamera(page, wheelPlan.expected);
  return {
    initial: {
      yaw: roundNullable(current.yaw, 6),
      pitch: roundNullable(current.pitch, 6),
      distance: roundNullable(current.distance),
      target: roundPoint(current.target),
      eye: roundPoint(current.eye),
    },
    gesture: {
      drag: plan.drag,
      wheel: wheelPlan.wheel,
    },
    expected: {
      yaw: roundNullable(desired.yaw, 6),
      pitch: roundNullable(desired.pitch, 6),
      distance: roundNullable(desired.distance),
    },
  };
}

async function readWaterState(page) {
  const state = await page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const raw = canvas?.dataset.waterAssets;
    let waterAssets = null;
    try {
      waterAssets = raw ? JSON.parse(raw) : null;
    } catch {
      waterAssets = null;
    }
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const rect = canvas?.getBoundingClientRect();
    const frameState = window.__w037FrameState ?? null;
    const camera = canvas?.__gayaxCameraState
      ?? assets.camera
      ?? null;
    return {
      waterAssets,
      camera,
      frameState: frameState
        ? {
            mode: frameState.mode,
            timestamp: Number.isFinite(frameState.lastTimestamp)
              ? frameState.lastTimestamp
              : null,
          }
        : null,
      canvasRect: rect
        ? {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
          }
        : null,
      render: assets.render ?? null,
      environment: assets.environment ?? null,
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      scheduler: assets.scheduler ?? null,
    };
  });
  if (state.frameState) {
    state.frameState.timestamp = roundNullable(
      state.frameState.timestamp,
      6,
    );
  }
  return state;
}

async function waitForWaterState(page, mode) {
  await page.waitForFunction(({ expectedMode }) => {
    const canvas = document.querySelector('#gameCanvas');
    if (!canvas?.dataset.waterAssets) return false;
    let diagnostics;
    try {
      diagnostics = JSON.parse(canvas.dataset.waterAssets);
    } catch {
      return false;
    }
    if (expectedMode === 'ready') {
      return (
        diagnostics.status === 'ready'
        && diagnostics.rendererWired === true
        && diagnostics.runtimeVisible === true
        && diagnostics.drawCalls > 0
        && diagnostics.errors?.length === 0
      );
    }
    if (expectedMode === 'blocked-placement') {
      return (
        diagnostics.status === 'blocked-placement'
        && diagnostics.manifestFetched === false
        && diagnostics.zoneFetched === false
        && diagnostics.drawCalls === 0
        && diagnostics.placementDiagnostics?.blockedEntryCount === 8
        && diagnostics.errors?.length === 0
      );
    }
    return (
      diagnostics.status === 'error'
      && diagnostics.rendererWired === false
      && diagnostics.runtimeVisible === false
      && diagnostics.drawCalls === 0
      && diagnostics.errors?.length > 0
    );
  }, { expectedMode: mode }, { timeout: 90_000, polling: 200 });
}

async function readSchedulerSummary(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {}
    const scheduler = assets.scheduler ?? {};
    return {
      environmentLoading: assets.environment?.loading ?? null,
      vegetationLoading: assets.vegetation?.loading ?? null,
      scatterLoading: assets.scatter?.loading ?? null,
      renderLoading: assets.render?.loading ?? null,
      modelDecode: scheduler.modelDecode ?? null,
      gpuUpload: scheduler.gpuUpload ?? null,
      streaming: scheduler.streaming ?? null,
      terrainPreparation: scheduler.terrainPreparation ?? null,
    };
  });
}

async function waitForSchedulerSettled(page) {
  try {
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#gameCanvas');
      let assets = {};
      try {
        assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
      } catch {
        return false;
      }
      const scheduler = assets.scheduler ?? {};
      return (
        (assets.environment?.loading ?? 0) === 0
        && (assets.vegetation?.loading ?? 0) === 0
        && (assets.scatter?.loading ?? 0) === 0
        && (assets.render?.loading ?? 0) === 0
        && (scheduler.modelDecode?.active ?? 0) === 0
        && (scheduler.modelDecode?.queued ?? 0) === 0
        && (scheduler.gpuUpload?.queueLength ?? 0) === 0
        && (scheduler.gpuUpload?.queued ?? 0) === 0
        && (scheduler.streaming?.pendingPatchCount ?? 0) === 0
        && (scheduler.streaming?.queuedPatchCount ?? 0) === 0
        && (scheduler.terrainPreparation?.activeCount ?? 0) === 0
        && (scheduler.terrainPreparation?.queuedCount ?? 0) === 0
      );
    }, undefined, { timeout: 180_000, polling: 100 });
  } catch (error) {
    throw new Error(
      `调度器未在冻结前收敛：${JSON.stringify(await readSchedulerSummary(page))}；${error?.message ?? error}`,
    );
  }
}

async function freezeAndWait(page, mode) {
  await page.evaluate((frameCount) => {
    window.__w037FreezeFrames(frameCount);
  }, RF_W037_FROZEN_FRAME_COUNT);
  try {
    await page.waitForFunction(() => {
      const state = window.__w037FrameState;
      return state?.mode === 'frozen' && state.frozenFrames >= 8;
    }, undefined, { timeout: 180_000, polling: 100 });
  } catch (error) {
    const frameDiagnostics = await page.evaluate(() => ({
      frameState: window.__w037FrameState ?? null,
      loopTimings: document.querySelector('#gameCanvas')?.__gayaxLoopTimings ?? null,
      loadingHidden: document.querySelector('#gameLoading')?.hidden ?? null,
      errorHidden: document.querySelector('#gameError')?.hidden ?? null,
      waterStatus: (() => {
        try {
          return JSON.parse(
            document.querySelector('#gameCanvas')?.dataset.waterAssets || '{}',
          ).status ?? null;
        } catch {
          return 'invalid-json';
        }
      })(),
    }));
    throw new Error(
      `冻结帧等待失败：${JSON.stringify(frameDiagnostics)}；${error?.message ?? error}`,
    );
  }
  await waitForWaterState(page, mode);
  await waitForSchedulerSettled(page);
}

async function captureStableScreenshot(
  page,
  scenario,
  mode,
  screenshotBuffers,
) {
  const relativePath = mode === 'on'
    ? (scenario.mode === 'ab' ? scenario.onScreenshot : scenario.screenshot)
    : scenario.offScreenshot;
  const name = relativePath.replace(/\.png$/u, '');
  await page.waitForTimeout(250);
  const first = await page.screenshot({ type: 'png', fullPage: false });
  await page.waitForTimeout(250);
  const second = await page.screenshot({ type: 'png', fullPage: false });
  const dimensions = pngDimensions(first);
  assert.deepEqual(dimensions, {
    width: RF_W037_VIEWPORT.width,
    height: RF_W037_VIEWPORT.height,
  }, `${relativePath} 尺寸错误`);
  assert.ok(
    first.length >= MINIMUM_SCREENSHOT_BYTES,
    `${relativePath} 过小：${first.length}`,
  );
  assert.deepEqual(pngDimensions(second), dimensions);
  const stability = comparePng(first, second, {
    x: 0,
    y: 0,
    width: RF_W037_VIEWPORT.width,
    height: RF_W037_VIEWPORT.height,
  });
  assert.equal(
    stability.changedPixels,
    0,
    `${relativePath} 冻结帧二次截图像素变化：${stability.changedPixels}`,
  );
  const record = {
    name,
    path: relativePath,
    zoneId: scenario.zoneId,
    mode,
    kind: scenario.mode,
    bytes: first.length,
    width: dimensions.width,
    height: dimensions.height,
    sha256: sha256(first),
    repeatScreenshot: {
      bytes: second.length,
      sha256: sha256(second),
      byteIdentical: first.equals(second),
      pixelDiff: stability,
    },
  };
  screenshotBuffers.set(relativePath, first);
  return record;
}

function expectedMainWaterRequests(scenario) {
  if (scenario.expected.status !== 'ready') return [];
  const paths = [
    '/api/water-assets/manifest',
    `/api/water-assets/zones/${scenario.zoneId}`,
    ...scenario.nifIds.map((nifId) => `/api/water-assets/scenes/${nifId}.json`),
    ...scenario.nifIds.map((nifId) => `/api/water-assets/nifs/${nifId}.nif`),
    ...scenario.textures.map((fileName) => (
      `/api/water-assets/textures/${fileName}`
    )),
  ].flatMap((pathname) => [pathname, pathname]).sort(compareText);
  return paths.map((pathname) => ({
    method: 'GET',
    pathname,
  }));
}

function assertMainDiagnostics(scenario, diagnostics, label) {
  assert.deepEqual(diagnostics.consoleErrors, [], `${label} console error`);
  assert.deepEqual(diagnostics.pageErrors, [], `${label} page error`);
  assert.deepEqual(diagnostics.requestFailures, [], `${label} request failure`);
  assert.deepEqual(diagnostics.failedResponses, [], `${label} HTTP>=400`);
  const expectedRequests = expectedMainWaterRequests(scenario);
  assert.deepEqual(diagnostics.waterRequests, expectedRequests);
  assert.equal(
    diagnostics.requestCategories.waterAssets,
    expectedRequests.length,
  );
  for (const blockedNifId of scenario.blockedNifIds) {
    assert.equal(
      diagnostics.waterRequests.some((entry) => (
        entry.pathname.includes(`/${blockedNifId}.`)
        || entry.pathname.includes(`/${blockedNifId}_`)
      )),
      false,
      `${label} 不得请求被阻断水体：${blockedNifId}`,
    );
  }
}

function assertBaselineDiagnostics(diagnostics, label) {
  assert.deepEqual(
    diagnostics.consoleErrors,
    [
      EXPECTED_BASELINE_MANIFEST_CONSOLE_ERROR,
      EXPECTED_BASELINE_MANIFEST_CONSOLE_ERROR,
    ],
    `${label} 仅允许两次预期 manifest 404 console error`,
  );
  assert.deepEqual(diagnostics.pageErrors, [], `${label} page error`);
  assert.deepEqual(diagnostics.requestFailures, [], `${label} request failure`);
  assert.deepEqual(
    diagnostics.failedResponses,
    [
      {
        method: 'GET',
        pathname: '/api/water-assets/manifest',
        status: 404,
      },
      {
        method: 'GET',
        pathname: '/api/water-assets/manifest',
        status: 404,
      },
    ],
    `${label} 仅允许大厅舞台与游戏 renderer 各一次 manifest 404`,
  );
  assert.deepEqual(
    diagnostics.waterRequests,
    [
      {
        method: 'GET',
        pathname: '/api/water-assets/manifest',
      },
      {
        method: 'GET',
        pathname: '/api/water-assets/manifest',
      },
    ],
  );
  assert.equal(diagnostics.requestCategories.waterAssets, 2);
}

function assertPlacementDiagnostics(scenario, waterAssets) {
  const placement = waterAssets?.placementDiagnostics;
  assert.ok(placement, `Zone ${scenario.zoneId} 缺少 placementDiagnostics`);
  assert.equal(placement.policy, 'whole-family-fail-closed');
  assert.equal(
    placement.clippingPolicy,
    'unresolved-runtime-not-implemented',
  );
  assert.equal(placement.geometryClipped, false);
  assert.equal(placement.modernZoneGeometryClippingImplemented, false);
  assert.equal(
    placement.eligibleEntryCount,
    scenario.expected.eligibleEntryCount,
  );
  assert.equal(
    placement.blockedEntryCount,
    scenario.expected.blockedEntryCount,
  );
  assert.deepEqual(
    placement.blockedNifIds,
    [...scenario.blockedNifIds],
  );
  assert.deepEqual(
    placement.blockReasons,
    [...scenario.expected.blockReasons],
  );
  assert.equal(waterAssets.geometryClipped, false);
  const actualEntries = placement.entries.map((entry) => ({
    nifId: entry.nifId,
    eligible: entry.eligible,
    blockReason: entry.blockReason,
    placementStatus: entry.placementStatus,
    boundaryToleranceApplied: entry.boundaryToleranceApplied,
    outsideArea: entry.outsideArea,
    outsideRatio: entry.outsideRatio,
    boundaryContactOnly: entry.boundaryContactOnly,
    requestEligible: entry.requestEligible,
    geometryClipped: entry.geometryClipped,
  }));
  assert.deepEqual(actualEntries, [...EXPECTED_PLACEMENT_ENTRIES[scenario.zoneId]]);
  for (const entry of placement.entries) {
    assert.equal(entry.clippingPolicy, placement.clippingPolicy);
  }
}

function assertWaterDiagnostics(scenario, waterAssets) {
  const expected = scenario.expected;
  assert.ok(waterAssets, `Zone ${scenario.zoneId} 缺少水体诊断`);
  assert.equal(
    waterAssets.schema,
    'gayax-rf-w031-water-runtime-renderer-v1',
  );
  assert.equal(waterAssets.status, expected.status);
  assert.equal(waterAssets.worldId, scenario.zoneId);
  assert.equal(Number(waterAssets.modernZoneId), Number(scenario.zoneId));
  assert.equal(waterAssets.loaderFamily, scenario.loaderFamily);
  assert.equal(
    waterAssets.coordinates?.conversion,
    'nif(x,y,z) -> webgl(x/20,z/20,+y/20)',
  );
  assert.equal(waterAssets.manifestFetched, expected.status === 'ready');
  assert.equal(waterAssets.zoneFetched, expected.status === 'ready');
  assert.equal(
    waterAssets.manifestNifCount,
    expected.status === 'ready' ? 27 : 0,
  );
  assert.equal(
    waterAssets.manifestPngCount,
    expected.status === 'ready' ? 38 : 0,
  );
  for (const key of [
    'sceneCount',
    'decodedShapeCount',
    'skippedShapeCount',
    'gpuUploadedShapeCount',
    'textureUploadedCount',
    'materialInstanceCount',
    'drawCalls',
    'drawnShapeCount',
    'drawnNifCount',
    'triangles',
    'vertices',
    'deferredParticleShapeCount',
    'tristripsShapeCount',
  ]) {
    assert.equal(waterAssets[key], expected[key], `Zone ${scenario.zoneId} ${key}`);
  }
  assert.deepEqual(waterAssets.materialStateCounts, expected.materialStateCounts);
  assert.deepEqual(waterAssets.depthStateCounts, expected.depthStateCounts);
  assert.deepEqual(
    waterAssets.drawnNifIds,
    expected.status === 'ready' ? [...scenario.nifIds] : [],
  );
  assert.equal(waterAssets.realtimeWaterWired, false);
  assert.equal(waterAssets.collisionWired, false);
  assert.equal(waterAssets.swimmingWired, false);
  assert.equal(waterAssets.serverWaterEntities, false);
  assert.deepEqual(waterAssets.errors, []);
  assertPlacementDiagnostics(scenario, waterAssets);

  if (expected.status === 'ready') {
    assert.equal(waterAssets.rendererWired, true);
    assert.equal(waterAssets.runtimeVisible, true);
    assert.equal(waterAssets.runtimeVisibleCount, scenario.nifIds.length);
    assert.deepEqual(waterAssets.blockers, ['realtime-water-state']);
    assert.equal(waterAssets.records.length, expected.records.length);
    const actualRecords = waterAssets.records.map((record) => ({
      nifId: record.nifId,
      shapeCount: record.gpuShapeCount,
      skippedShapeCount: record.skippedShapeCount,
      opaqueShapeCount: record.opaqueShapeCount,
      alphaBlendedShapeCount: record.alphaBlendedShapeCount,
      depthWriteShapeCount: record.depthWriteShapeCount,
      tristripsShapeCount: record.tristripsShapeCount,
      deferredParticleShapeCount: record.deferredParticleShapeCount,
    }));
    assert.deepEqual(actualRecords, [...expected.records]);
    for (const [index, record] of waterAssets.records.entries()) {
      const fixture = expected.records[index];
      assert.equal(record.status, 'ready');
      assert.equal(record.gpuReady, true);
      assert.equal(record.drawCalls, fixture.shapeCount);
      assert.equal(record.renderedShapeCount, fixture.shapeCount);
      assert.equal(record.error, null);
    }
    const residualSet = new Set(waterAssets.residuals);
    for (const residual of EXPECTED_COMMON_RESIDUALS) {
      assert.ok(
        residualSet.has(residual),
        `Zone ${scenario.zoneId} 缺少残余 ${residual}`,
      );
    }
    assert.equal(
      residualSet.has('modern-zone-clipping-deferred'),
      expected.boundaryToleranceNifIds.length > 0,
    );
    if (expected.deferredParticleShapeCount > 0) {
      assert.equal(residualSet.has('particle-evaluation-deferred'), true);
    }
    if (scenario.zoneId === '299') {
      assert.equal(
        residualSet.has('placement-blocked-assets-deferred'),
        true,
      );
    }
  } else {
    assert.equal(waterAssets.rendererWired, false);
    assert.equal(waterAssets.runtimeVisible, false);
    assert.equal(waterAssets.runtimeVisibleCount, 0);
    assert.deepEqual(waterAssets.blockers, [
      'renderer-fetch-and-draw',
      'realtime-water-state',
    ]);
    assert.deepEqual(
      [...waterAssets.residuals].sort(compareText),
      [
        'placement-blocked-assets-deferred',
        'placement-requires-dynamic-verification',
      ].sort(compareText),
    );
    assert.deepEqual(waterAssets.records, []);
  }
}

function assertBaselineWaterDiagnostics(scenario, waterAssets) {
  assert.ok(waterAssets, `Zone ${scenario.zoneId} A/B baseline 缺少水体诊断`);
  assert.equal(waterAssets.status, 'error');
  assert.equal(waterAssets.worldId, scenario.zoneId);
  assert.equal(waterAssets.manifestFetched, false);
  assert.equal(waterAssets.zoneFetched, false);
  assert.equal(waterAssets.manifestNifCount, 0);
  assert.equal(waterAssets.manifestPngCount, 0);
  assert.equal(waterAssets.sceneCount, 0);
  assert.equal(waterAssets.decodedShapeCount, 0);
  assert.equal(waterAssets.skippedShapeCount, 0);
  assert.equal(waterAssets.gpuUploadedShapeCount, 0);
  assert.equal(waterAssets.textureUploadedCount, 0);
  assert.equal(waterAssets.materialInstanceCount, 0);
  assert.equal(waterAssets.drawCalls, 0);
  assert.equal(waterAssets.drawnShapeCount, 0);
  assert.equal(waterAssets.drawnNifCount, 0);
  assert.equal(waterAssets.rendererWired, false);
  assert.equal(waterAssets.runtimeVisible, false);
  assert.equal(waterAssets.runtimeVisibleCount, 0);
  assert.equal(waterAssets.triangles, 0);
  assert.equal(waterAssets.vertices, 0);
  assert.deepEqual(waterAssets.materialStateCounts, {
    opaque: 0,
    alphaBlended: 0,
  });
  assert.deepEqual(waterAssets.depthStateCounts, {
    tested: 0,
    writeEnabled: 0,
    writeDisabled: 0,
    rawWriteRequested: 0,
  });
  assert.equal(waterAssets.deferredParticleShapeCount, 0);
  assert.equal(waterAssets.tristripsShapeCount, 0);
  assert.equal(waterAssets.geometryClipped, false);
  assertPlacementDiagnostics(scenario, waterAssets);
  assert.deepEqual(waterAssets.blockers, [
    'renderer-fetch-and-draw',
    'realtime-water-state',
  ]);
  assert.deepEqual(waterAssets.residuals, []);
  assert.deepEqual(waterAssets.errors, [{ ...EXPECTED_BASELINE_ERROR }]);
  assert.deepEqual(waterAssets.records, []);
}

function summarizeRenderState(render) {
  if (!render || typeof render !== 'object') return null;
  return sortedObjectKeys({
    total: render.total ?? null,
    real: render.real ?? null,
    fallback: render.fallback ?? null,
    loading: render.loading ?? null,
    fallbackReasons: render.fallbackReasons ?? {},
  });
}

function summarizeEnvironmentState(environment) {
  if (!environment || typeof environment !== 'object') return null;
  return sortedObjectKeys({
    total: environment.total ?? null,
    real: environment.real ?? null,
    loading: environment.loading ?? null,
    drawCalls: environment.drawCalls ?? null,
    recordCount: environment.recordCount ?? null,
    eligibleCount: environment.eligibleCount ?? null,
    pendingCount: environment.pendingCount ?? null,
    byKind: environment.byKind ?? {},
    byAsset: environment.byAsset ?? {},
  });
}

function cameraRecord(camera) {
  return {
    yaw: roundNullable(camera?.yaw, 6),
    pitch: roundNullable(camera?.pitch, 6),
    distance: roundNullable(camera?.distance),
    target: roundPoint(camera?.target),
    eye: roundPoint(camera?.eye),
  };
}

async function runContextCapture({
  browser,
  baseUrl,
  scenario,
  identity,
  mode,
  screenshotBuffers,
}) {
  const waterEnabled = mode === 'on';
  const context = await browser.newContext({
    viewport: {
      width: RF_W037_VIEWPORT.width,
      height: RF_W037_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W037_VIEWPORT.deviceScaleFactor,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    reducedMotion: 'reduce',
  });
  await attachDeterministicContext(context, identity.token);
  const page = await context.newPage();
  const diagnostics = createDiagnostics();
  attachDiagnostics(page, diagnostics);
  if (!waterEnabled) {
    await page.route('**/api/water-assets/**', (route) => route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({
        error: {
          code: 'WATER_RUNTIME_DISABLED_FOR_AB_COMPARISON',
          message: 'RF-W037 water-off A/B baseline',
        },
      }),
    }));
  }
  try {
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    const card = page.locator('#characterList .character-card').filter({
      hasText: identity.character.name,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 20_000 });
    await card.locator('.character-card-select[aria-pressed="true"]').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    const lobbyStage = await waitForLobbyStage(page, {
      actorId: identity.character.id,
      worldId: scenario.zoneId,
    });
    await card.locator('.enter-button').click();
    await waitForWorldReady(page, scenario);
    const cameraSetup = await applyFixedCamera(page, scenario);
    const expectedWaterMode = !waterEnabled
      ? 'error'
      : scenario.expected.status;
    await waitForWaterState(page, expectedWaterMode);
    await waitForSchedulerSettled(page);
    await freezeAndWait(page, expectedWaterMode);
    const state = await readWaterState(page);
    assert.equal(state.worldName, scenario.name);
    assert.equal(state.frameState?.mode, 'frozen');
    assert.equal(
      state.frameState.timestamp,
      round(
        RF_W037_FIXED_RAF_TIMESTAMP
        + RF_W037_FROZEN_FRAME_COUNT * (1000 / 60),
        6,
      ),
    );
    const stableDiagnostics = canonicalizeDiagnostics(diagnostics);
    if (waterEnabled) {
      assertWaterDiagnostics(scenario, state.waterAssets);
      assertMainDiagnostics(
        scenario,
        stableDiagnostics,
        `Zone ${scenario.zoneId} ${mode}`,
      );
    } else {
      assertBaselineWaterDiagnostics(scenario, state.waterAssets);
      assertBaselineDiagnostics(
        stableDiagnostics,
        `Zone ${scenario.zoneId} water-off`,
      );
    }
    const screenshot = await captureStableScreenshot(
      page,
      scenario,
      mode,
      screenshotBuffers,
    );
    return {
      lobbyStage,
      cameraSetup,
      camera: cameraRecord(state.camera),
      frameState: state.frameState,
      canvasRect: state.canvasRect,
      waterAssets: state.waterAssets,
      render: summarizeRenderState(state.render),
      environment: summarizeEnvironmentState(state.environment),
      diagnostics: stableDiagnostics,
      screenshot,
    };
  } finally {
    await context.close();
  }
}

function assertCameraMatchesExpected(scenario, camera) {
  assert.ok(camera, `Zone ${scenario.zoneId} 相机缺失`);
  const expectedYaw = cameraYawTowardPoint(
    scenario.observer,
    scenario.waterTarget,
  );
  assert.ok(
    Math.abs(normalizeAngle(camera.yaw - expectedYaw))
      <= RF_W037_CAMERA_TOLERANCE.yaw,
  );
  assert.ok(
    Math.abs(camera.pitch - scenario.camera.pitch)
      <= RF_W037_CAMERA_TOLERANCE.pitch,
  );
  assert.ok(
    Math.abs(camera.distance - scenario.camera.distance)
      <= RF_W037_CAMERA_TOLERANCE.distance,
  );
}

function assertAbStable(scenario, on, off) {
  assert.deepEqual(on.lobbyStage, off.lobbyStage);
  assert.deepEqual(on.render, off.render);
  assert.deepEqual(on.environment, off.environment);
  assert.ok(
    Math.abs(on.camera.yaw - off.camera.yaw) <= 0.000001,
    `Zone ${scenario.zoneId} A/B yaw 不一致`,
  );
  assert.ok(
    Math.abs(on.camera.pitch - off.camera.pitch) <= 0.000001,
    `Zone ${scenario.zoneId} A/B pitch 不一致`,
  );
  assert.ok(
    Math.abs(on.camera.distance - off.camera.distance) <= 0.0001,
    `Zone ${scenario.zoneId} A/B distance 不一致`,
  );
  assert.deepEqual(on.camera.target, off.camera.target);
  assert.deepEqual(on.camera.eye, off.camera.eye);
  assert.deepEqual(on.frameState, off.frameState);
  assert.deepEqual(on.canvasRect, off.canvasRect);
}

async function runScenario({
  browser,
  baseUrl,
  app,
  scenario,
  index,
  screenshotBuffers,
}) {
  const identity = await createScenarioIdentity(
    app,
    baseUrl,
    scenario,
    index,
  );
  const identityRecord = {
    characterId: identity.character.id,
    characterName: identity.character.name,
    persisted: identity.persisted,
  };
  if (scenario.mode === 'single') {
    const capture = await runContextCapture({
      browser,
      baseUrl,
      scenario,
      identity,
      mode: 'on',
      screenshotBuffers,
    });
    assertCameraMatchesExpected(scenario, capture.camera);
    return {
      id: scenario.id,
      mode: scenario.mode,
      zoneId: scenario.zoneId,
      name: scenario.name,
      observer: { ...scenario.observer },
      waterTarget: { ...scenario.waterTarget },
      identity: identityRecord,
      capture,
    };
  }
  const on = await runContextCapture({
    browser,
    baseUrl,
    scenario,
    identity,
    mode: 'on',
    screenshotBuffers,
  });
  const off = await runContextCapture({
    browser,
    baseUrl,
    scenario,
    identity,
    mode: 'off',
    screenshotBuffers,
  });
  assertCameraMatchesExpected(scenario, on.camera);
  assertCameraMatchesExpected(scenario, off.camera);
  assertAbStable(scenario, on, off);
  const pixelDiff = comparePng(
    screenshotBuffers.get(scenario.onScreenshot),
    screenshotBuffers.get(scenario.offScreenshot),
    on.canvasRect,
  );
  assert.ok(
    pixelDiff.changedPixels
      >= RF_W037_PIXEL_THRESHOLDS.minimumChangedPixels,
    `Zone ${scenario.zoneId} A/B 变化像素过少：${JSON.stringify(pixelDiff)}`,
  );
  assert.ok(
    pixelDiff.stronglyChangedPixels
      >= RF_W037_PIXEL_THRESHOLDS.minimumStronglyChangedPixels,
    `Zone ${scenario.zoneId} A/B 强变化像素过少：${JSON.stringify(pixelDiff)}`,
  );
  assert.ok(
    pixelDiff.meanAbsoluteChannelDelta
      >= RF_W037_PIXEL_THRESHOLDS.minimumMeanAbsoluteChannelDelta,
    `Zone ${scenario.zoneId} A/B 平均绝对差过小：${JSON.stringify(pixelDiff)}`,
  );
  return {
    id: scenario.id,
    mode: scenario.mode,
    zoneId: scenario.zoneId,
    name: scenario.name,
    observer: { ...scenario.observer },
    waterTarget: { ...scenario.waterTarget },
    identity: identityRecord,
    waterOn: on,
    waterOff: off,
    pixelDiff,
  };
}

export function buildRfW037BrowserMarkdown(report) {
  const lines = [
    '# RF-W037 水体材质状态、NiTriStrips 与 placement 边界浏览器验收',
    '',
    `- 工作项：\`${report.workItem}\`；Issue：\`${report.issue}\``,
    `- 状态：\`${report.status}\``,
    `- 生成的固定时间戳：\`${report.generatedAt}\``,
    `- 浏览器：\`${report.browser}\`；视口：\`${report.viewport.width}×${report.viewport.height}\`；DPR=\`${report.viewport.deviceScaleFactor}\``,
    '',
    '## 浏览器实测',
    '',
    '| Zone | 场景 | Shape / Tri / Vert | 纹理 | Draw | 材质 (opaque / alpha) | Depth write | Strips | A/B 变化像素（强） |',
    '| ---: | --- | --- | ---: | ---: | --- | ---: | ---: | ---: |',
    ...report.scenarios.map((entry) => {
      const assets = entry.waterOn?.waterAssets ?? entry.capture.waterAssets;
      const pixel = entry.pixelDiff
        ? `${entry.pixelDiff.changedPixels} (${entry.pixelDiff.stronglyChangedPixels})`
        : 'single';
      return `| ${entry.zoneId} | ${entry.id} | ${assets.drawnShapeCount}/${assets.triangles}/${assets.vertices} | ${assets.textureUploadedCount} | ${assets.drawCalls} | ${assets.materialStateCounts.opaque}/${assets.materialStateCounts.alphaBlended} | ${assets.depthStateCounts.writeEnabled} | ${assets.tristripsShapeCount} | ${pixel} |`;
    }),
    '',
    `- 断言：\`${report.summary.assertionsPassed}/${report.summary.assertionsTotal}\``,
    `- 场景 / 截图：\`${report.summary.scenarios}/${report.summary.screenshots}\``,
    `- 主运行诊断：console \`${report.summary.mainConsoleErrors}\` / page \`${report.summary.mainPageErrors}\` / request \`${report.summary.mainRequestFailures}\` / HTTP≥400 \`${report.summary.mainFailedResponses}\` / server \`${report.summary.serverErrors}\``,
    `- A/B 基线：\`${report.summary.baselineExpectedWater404}\` 个预期 manifest 404，其余诊断 \`${report.summary.baselineOtherDiagnostics}\``,
    `- 双截图稳定：\`${report.summary.stableDoubleCaptures}/${report.summary.screenshots}\` 次冻结帧非 HUD 像素零变化`,
    '',
    '## 场景摘要',
    '',
    ...report.scenarios.map((entry) => {
      const capture = entry.waterOn ?? entry.capture;
      const assets = capture.waterAssets;
      const boundary = assets.placementDiagnostics.blockedNifIds.length > 0
        ? `blocked=${assets.placementDiagnostics.blockedNifIds.join(',')}`
        : 'blocked=none';
      return `- Zone ${entry.zoneId} \`${entry.id}\`：status=\`${assets.status}\`，draw=\`${assets.drawCalls}\`，opaque=\`${assets.materialStateCounts.opaque}\`，alpha=\`${assets.materialStateCounts.alphaBlended}\`，strips=\`${assets.tristripsShapeCount}\`，${boundary}，geometryClipped=\`${assets.geometryClipped}\`。`;
    }),
    '',
    '## 断言清单',
    '',
    ...Object.entries(report.assertions).map(([key, value]) => (
      `- ${value ? 'PASS' : 'FAIL'} \`${key}\``
    )),
    '',
    '## 产物',
    '',
    ...report.screenshots.map((entry) => (
      `- \`${entry.path}\` · ${entry.bytes} B · ${entry.width}×${entry.height} · \`${entry.sha256}\``
    )),
    '',
    '## 残余与边界',
    '',
    ...report.residuals.map((entry) => `- ${entry}`),
    ...report.boundaries.map((entry) => `- ${entry}`),
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs',
    'node scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs --write',
    'node scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

function assertSafeW037OutputDirectory(directory) {
  const resolved = path.resolve(directory);
  const base = path.basename(resolved);
  if (
    resolved === path.parse(resolved).root
    || !/^rf-w037(?:-|$)/u.test(base)
  ) {
    throw new Error(`拒绝写入非 RF-W037 专用目录：${resolved}`);
  }
  try {
    const stat = fs.lstatSync(resolved);
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error(`拒绝写入符号链接/junction 或非目录路径：${resolved}`);
    }
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  return resolved;
}

export function buildRfW037BrowserArtifacts(report, screenshotBuffers) {
  const orderedScreenshots = RF_W037_EXPECTED_FILES
    .filter((fileName) => fileName.endsWith('.png'))
    .map((fileName) => {
      const buffer = screenshotBuffers.get(fileName);
      assert.ok(Buffer.isBuffer(buffer), `缺少截图缓存 ${fileName}`);
      return {
        ...fileRecord(fileName, buffer),
        name: fileName.replace(/\.png$/u, ''),
        zoneId: fileName.match(/^zone(\d+)/u)?.[1] ?? null,
        mode: fileName.includes('-off') ? 'off' : 'on',
      };
    });
  const finalizedReport = {
    ...report,
    screenshots: orderedScreenshots.map((entry) => {
      const source = report.screenshotMetadata?.[entry.path] ?? {};
      return {
        name: entry.name,
        path: entry.path,
        zoneId: entry.zoneId,
        mode: source.mode ?? entry.mode,
        kind: source.kind ?? null,
        bytes: entry.bytes,
        width: source.width ?? RF_W037_VIEWPORT.width,
        height: source.height ?? RF_W037_VIEWPORT.height,
        sha256: entry.sha256,
        repeatScreenshot: source.repeatScreenshot ?? null,
      };
    }),
  };
  delete finalizedReport.screenshotMetadata;
  const assertions = Object.values(finalizedReport.assertions);
  const mainCaptures = finalizedReport.scenarios.flatMap((entry) => (
    entry.mode === 'ab' ? [entry.waterOn] : [entry.capture]
  ));
  const baselineCaptures = finalizedReport.scenarios.flatMap((entry) => (
    entry.mode === 'ab' ? [entry.waterOff] : []
  ));
  finalizedReport.summary = {
    assertionsPassed: assertions.filter(Boolean).length,
    assertionsTotal: assertions.length,
    scenarios: finalizedReport.scenarios.length,
    captures: mainCaptures.length + baselineCaptures.length,
    screenshots: orderedScreenshots.length,
    stableDoubleCaptures: [
      ...mainCaptures,
      ...baselineCaptures,
    ].filter((capture) => (
      capture.screenshot.repeatScreenshot?.pixelDiff?.changedPixels === 0
    )).length,
    mainConsoleErrors: mainCaptures.reduce(
      (sum, capture) => sum + capture.diagnostics.consoleErrors.length,
      0,
    ),
    mainPageErrors: mainCaptures.reduce(
      (sum, capture) => sum + capture.diagnostics.pageErrors.length,
      0,
    ),
    mainRequestFailures: mainCaptures.reduce(
      (sum, capture) => sum + capture.diagnostics.requestFailures.length,
      0,
    ),
    mainFailedResponses: mainCaptures.reduce(
      (sum, capture) => sum + capture.diagnostics.failedResponses.length,
      0,
    ),
    baselineExpectedWater404: baselineCaptures.reduce(
      (sum, capture) => sum + capture.diagnostics.failedResponses.length,
      0,
    ),
    baselineOtherDiagnostics: baselineCaptures.reduce(
      (sum, capture) => (
        sum
        + Math.max(
          0,
          capture.diagnostics.consoleErrors.length
            - capture.diagnostics.consoleErrors.filter(
              (message) => (
                message === EXPECTED_BASELINE_MANIFEST_CONSOLE_ERROR
              ),
            ).length,
        )
        + capture.diagnostics.pageErrors.length
        + capture.diagnostics.requestFailures.length
        + capture.diagnostics.failedResponses.filter((failed) => !(
          failed.method === 'GET'
          && failed.pathname === '/api/water-assets/manifest'
          && failed.status === 404
        )).length
      ),
      0,
    ),
    serverErrors: finalizedReport.serverErrors.length,
  };
  const reportJson = `${JSON.stringify(finalizedReport, null, 2)}\n`;
  const reportMarkdown = buildRfW037BrowserMarkdown(finalizedReport);
  const buffers = new Map([
    [REPORT_JSON, Buffer.from(reportJson)],
    [REPORT_MARKDOWN, Buffer.from(reportMarkdown)],
    ...orderedScreenshots.map((entry) => [
      entry.path,
      screenshotBuffers.get(entry.path),
    ]),
  ]);
  const orderedNonManifestFiles = RF_W037_EXPECTED_FILES
    .filter((fileName) => fileName !== MANIFEST_JSON);
  const files = orderedNonManifestFiles.map((fileName) => (
    fileRecord(fileName, buffers.get(fileName))
  ));
  const exactFileSet = [...RF_W037_EXPECTED_FILES].sort(compareText);
  const manifest = {
    schema: RF_W037_BROWSER_MANIFEST_SCHEMA,
    generatedAt: RF_W037_GENERATED_AT,
    workItem: RF_W037_WORK_ITEM,
    issue: RF_W037_ISSUE,
    status: finalizedReport.status,
    exactFileSet,
    selfExcluded: MANIFEST_JSON,
    outputsExcludeManifestHash: true,
    files,
    summary: finalizedReport.summary,
    repro: {
      write: 'node scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs --write',
      verify: 'node scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs --verify',
    },
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  buffers.set(MANIFEST_JSON, Buffer.from(manifestJson));
  return {
    report: finalizedReport,
    reportJson,
    reportMarkdown,
    manifest,
    manifestJson,
    buffers,
  };
}

export function verifyRfW037BrowserArtifacts(
  outputDirectory = defaultOutputDirectory,
) {
  const mismatches = [];
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
    return [{ code: 'output-directory-missing', path: outputDirectory }];
  }
  if (directoryStat.isSymbolicLink()) {
    return [{
      code: 'output-directory-is-symlink-or-junction',
      path: outputDirectory,
    }];
  }
  if (!directoryStat.isDirectory()) {
    return [{ code: 'output-path-is-not-directory', path: outputDirectory }];
  }
  const siblingFailureArtifactPath = path.join(
    path.dirname(path.resolve(outputDirectory)),
    'rf-w037-browser-failure.json',
  );
  try {
    fs.lstatSync(siblingFailureArtifactPath);
    mismatches.push({
      code: 'failure-artifact-present',
      path: siblingFailureArtifactPath,
    });
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  const actualFiles = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .map((entry) => entry.name)
    .sort(compareText);
  const expectedSet = [...RF_W037_EXPECTED_FILES].sort(compareText);
  if (JSON.stringify(actualFiles) !== JSON.stringify(expectedSet)) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected: expectedSet,
      actual: actualFiles,
    });
  }
  for (const fileName of expectedSet) {
    const filePath = path.join(outputDirectory, fileName);
    let entryStat;
    try {
      entryStat = fs.lstatSync(filePath);
    } catch (error) {
      if (error?.code === 'ENOENT') continue;
      throw error;
    }
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push({
        code: 'non-regular-entry',
        path: fileName,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      });
    }
  }
  const manifestPath = path.join(outputDirectory, MANIFEST_JSON);
  let manifestStat;
  try {
    manifestStat = fs.lstatSync(manifestPath);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
    return [...mismatches, { code: 'manifest-missing', path: MANIFEST_JSON }];
  }
  if (manifestStat.isSymbolicLink() || !manifestStat.isFile()) {
    return [...mismatches, {
      code: 'manifest-non-regular',
      path: MANIFEST_JSON,
    }];
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    return [...mismatches, { code: 'manifest-invalid-json', path: MANIFEST_JSON }];
  }
  if (manifest.schema !== RF_W037_BROWSER_MANIFEST_SCHEMA) {
    mismatches.push({ code: 'manifest-schema-mismatch' });
  }
  if (manifest.generatedAt !== RF_W037_GENERATED_AT) {
    mismatches.push({ code: 'manifest-generated-at-mismatch' });
  }
  if (manifest.workItem !== RF_W037_WORK_ITEM || manifest.issue !== RF_W037_ISSUE) {
    mismatches.push({ code: 'manifest-identity-mismatch' });
  }
  if (manifest.status !== 'passed') {
    mismatches.push({ code: 'manifest-status-not-passed' });
  }
  if (manifest.selfExcluded !== MANIFEST_JSON) {
    mismatches.push({ code: 'manifest-self-exclusion-invalid' });
  }
  if (manifest.outputsExcludeManifestHash !== true) {
    mismatches.push({ code: 'manifest-includes-self-hash' });
  }
  if (
    JSON.stringify([...(manifest.exactFileSet ?? [])].sort(compareText))
    !== JSON.stringify(expectedSet)
  ) {
    mismatches.push({ code: 'manifest-exact-set-mismatch' });
  }
  const expectedFileRecords = RF_W037_EXPECTED_FILES
    .filter((fileName) => fileName !== MANIFEST_JSON);
  const listedPaths = (manifest.files ?? []).map((entry) => entry.path);
  if (JSON.stringify(listedPaths) !== JSON.stringify(expectedFileRecords)) {
    mismatches.push({
      code: 'manifest-file-list-mismatch',
      expected: expectedFileRecords,
      actual: listedPaths,
    });
  }
  for (const record of manifest.files ?? []) {
    const filePath = path.join(outputDirectory, record.path);
    let entryStat;
    try {
      entryStat = fs.lstatSync(filePath);
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
      mismatches.push({ code: 'file-missing', path: record.path });
      continue;
    }
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push({ code: 'file-non-regular', path: record.path });
      continue;
    }
    const buffer = fs.readFileSync(filePath);
    if (buffer.length !== record.bytes) {
      mismatches.push({
        code: 'file-bytes-mismatch',
        path: record.path,
        expected: record.bytes,
        actual: buffer.length,
      });
    }
    const digest = sha256(buffer);
    if (digest !== record.sha256) {
      mismatches.push({
        code: 'file-sha256-mismatch',
        path: record.path,
        expected: record.sha256,
        actual: digest,
      });
    }
    const actualLines = record.path.endsWith('.png')
      ? null
      : lineCount(buffer.toString('utf8'));
    if (record.lines !== actualLines) {
      mismatches.push({
        code: 'file-lines-mismatch',
        path: record.path,
        expected: record.lines,
        actual: actualLines,
      });
    }
    if (record.path.endsWith('.png')) {
      const dimensions = pngDimensions(buffer);
      if (!dimensions) {
        mismatches.push({ code: 'screenshot-invalid-png', path: record.path });
      } else if (
        dimensions.width !== RF_W037_VIEWPORT.width
        || dimensions.height !== RF_W037_VIEWPORT.height
      ) {
        mismatches.push({
          code: 'screenshot-dimensions-mismatch',
          path: record.path,
          actual: dimensions,
        });
      }
      if (buffer.length < MINIMUM_SCREENSHOT_BYTES) {
        mismatches.push({
          code: 'screenshot-too-small',
          path: record.path,
          bytes: buffer.length,
        });
      }
    }
    if (record.path === REPORT_JSON) {
      let report;
      try {
        report = JSON.parse(buffer.toString('utf8'));
      } catch {
        mismatches.push({ code: 'report-invalid-json' });
        continue;
      }
      if (report.schema !== RF_W037_BROWSER_SCHEMA) {
        mismatches.push({ code: 'report-schema-mismatch' });
      }
      if (report.workItem !== RF_W037_WORK_ITEM || report.issue !== RF_W037_ISSUE) {
        mismatches.push({ code: 'report-identity-mismatch' });
      }
      if (report.generatedAt !== RF_W037_GENERATED_AT) {
        mismatches.push({ code: 'report-generated-at-mismatch' });
      }
      if (report.status !== 'passed') {
        mismatches.push({ code: 'report-status-not-passed' });
      }
      if (report.browser !== RF_W037_CHROME_PATH) {
        mismatches.push({ code: 'report-browser-mismatch' });
      }
      if (
        JSON.stringify(report.viewport) !== JSON.stringify(RF_W037_VIEWPORT)
      ) {
        mismatches.push({ code: 'report-viewport-mismatch' });
      }
      if (
        report.fixedRafTimestamp !== RF_W037_FIXED_RAF_TIMESTAMP
        || report.frozenFrameCount !== RF_W037_FROZEN_FRAME_COUNT
      ) {
        mismatches.push({ code: 'report-frame-contract-mismatch' });
      }
      if (!Object.values(report.assertions ?? {}).every(Boolean)) {
        mismatches.push({ code: 'report-assertions-not-all-passed' });
      }
      if (report.summary?.assertionsPassed !== report.summary?.assertionsTotal) {
        mismatches.push({ code: 'report-assertion-summary-mismatch' });
      }
      if (JSON.stringify(report.summary) !== JSON.stringify(manifest.summary)) {
        mismatches.push({ code: 'manifest-summary-mismatch' });
      }
      if (report.summary?.mainConsoleErrors !== 0) {
        mismatches.push({ code: 'report-main-console-errors' });
      }
      if (report.summary?.mainPageErrors !== 0) {
        mismatches.push({ code: 'report-main-page-errors' });
      }
      if (report.summary?.mainRequestFailures !== 0) {
        mismatches.push({ code: 'report-main-request-failures' });
      }
      if (report.summary?.mainFailedResponses !== 0) {
        mismatches.push({ code: 'report-main-failed-responses' });
      }
      if (report.summary?.baselineOtherDiagnostics !== 0) {
        mismatches.push({ code: 'report-baseline-unexpected-diagnostics' });
      }
      if (report.summary?.serverErrors !== 0) {
        mismatches.push({ code: 'report-server-errors' });
      }
      if (
        JSON.stringify((report.scenarios ?? []).map((entry) => entry.id))
        !== JSON.stringify([...RF_W037_EXPECTED_SCENARIOS])
      ) {
        mismatches.push({ code: 'report-scenario-list-mismatch' });
      }
      const expectedMarkdown = buildRfW037BrowserMarkdown(report);
      let actualMarkdown = null;
      try {
        actualMarkdown = fs.readFileSync(
          path.join(outputDirectory, REPORT_MARKDOWN),
          'utf8',
        );
      } catch (error) {
        mismatches.push({
          code: 'report-markdown-unreadable',
          message: error?.message ?? String(error),
        });
      }
      if (actualMarkdown !== null && actualMarkdown !== expectedMarkdown) {
        mismatches.push({ code: 'report-markdown-mismatch' });
      }
      const blocked = report.scenarios?.find((entry) => entry.zoneId === '410');
      if (
        blocked?.capture?.diagnostics?.waterRequests?.length !== 0
        || blocked?.capture?.waterAssets?.status !== 'blocked-placement'
      ) {
        mismatches.push({ code: 'report-zone410-boundary-mismatch' });
      }
      const placementBoundary = report.scenarios?.find(
        (entry) => entry.zoneId === '299',
      );
      if (
        placementBoundary?.capture?.diagnostics?.waterRequests?.some(
          (entry) => /w20[23](?:\.|_)/u.test(entry.pathname),
        )
      ) {
        mismatches.push({ code: 'report-zone299-blocked-request' });
      }
      for (const scenario of report.scenarios ?? []) {
        if (scenario.mode === 'ab') {
          const onBuffer = fs.readFileSync(
            path.join(outputDirectory, scenario.waterOn.screenshot.path),
          );
          const offBuffer = fs.readFileSync(
            path.join(outputDirectory, scenario.waterOff.screenshot.path),
          );
          const expectedDiff = comparePng(
            onBuffer,
            offBuffer,
            scenario.waterOn.canvasRect,
          );
          if (JSON.stringify(expectedDiff) !== JSON.stringify(scenario.pixelDiff)) {
            mismatches.push({
              code: 'report-pixel-diff-mismatch',
              zoneId: scenario.zoneId,
            });
          }
          if (
            expectedDiff.changedPixels
              < RF_W037_PIXEL_THRESHOLDS.minimumChangedPixels
            || expectedDiff.stronglyChangedPixels
              < RF_W037_PIXEL_THRESHOLDS.minimumStronglyChangedPixels
            || expectedDiff.meanAbsoluteChannelDelta
              < RF_W037_PIXEL_THRESHOLDS.minimumMeanAbsoluteChannelDelta
          ) {
            mismatches.push({
              code: 'report-pixel-diff-below-threshold',
              zoneId: scenario.zoneId,
            });
          }
        }
      }
      for (const screenshot of report.screenshots ?? []) {
        const recordEntry = (manifest.files ?? []).find(
          (entry) => entry.path === screenshot.path,
        );
        if (
          !recordEntry
          || recordEntry.bytes !== screenshot.bytes
          || recordEntry.sha256 !== screenshot.sha256
          || screenshot.repeatScreenshot?.pixelDiff?.changedPixels !== 0
        ) {
          mismatches.push({
            code: 'screenshot-manifest-or-stability-mismatch',
            path: screenshot.path,
          });
        }
      }
    }
  }
  return mismatches;
}

export function buildRfW037FailureArtifact({
  scenario = null,
  error,
  completedScenarioIds = [],
} = {}) {
  const message = error instanceof Error
    ? error.stack || error.message
    : String(error);
  return {
    schema: 'gayax-rf-w037-browser-failure-v1',
    generatedAt: RF_W037_GENERATED_AT,
    workItem: RF_W037_WORK_ITEM,
    issue: RF_W037_ISSUE,
    status: 'fail-closed',
    scenario: {
      id: scenario?.id ?? null,
      zoneId: scenario?.zoneId ?? null,
      mode: scenario?.mode ?? null,
    },
    completedScenarioIds: [...completedScenarioIds],
    message,
    rule:
      '任一 Chromium 场景、服务器、截图、A/B 像素或诊断失败均立即停止；不伪造截图、不复用旧图、不覆盖既有 9 文件 exact-set。',
  };
}

function createInitialReport() {
  return {
    schema: RF_W037_BROWSER_SCHEMA,
    generatedAt: RF_W037_GENERATED_AT,
    status: 'running',
    workItem: RF_W037_WORK_ITEM,
    issue: RF_W037_ISSUE,
    browser: RF_W037_CHROME_PATH,
    node: process.version,
    viewport: { ...RF_W037_VIEWPORT },
    fixedRafTimestamp: RF_W037_FIXED_RAF_TIMESTAMP,
    frozenFrameCount: RF_W037_FROZEN_FRAME_COUNT,
    scenarios: [],
    assertions: {},
    serverErrors: [],
    screenshotMetadata: {},
    residuals: [
      'RF-W037-R01：原版光照、雾、反射、折射、detail/dark texture stage 与透明排序仍未运行态复现。',
      'RF-W037-R02：透明 shape 虽在 NIF ZBuffer 中写入 203/219，仍按 W031 兼容合同保持 depthWrite=false；ZBuffer 枚举 3→LEQUAL 为 B 级推断，未动态复现原版渲染器。',
      'RF-W037-R03：Zone 299 的 w202/w203 partial-outside 与 Zone 410 的 8 个 outside-modern-zone 资产仅做 placement 诊断并整族 fail-closed，不做几何裁剪、不请求被阻断资产。',
      'RF-W037-R04：Zone 499 w409 与 Zone 599 w501/w503 保持 historical boundary tolerance 标记，geometryClipped=false，不实现现代区动态裁剪。',
      'RF-W037-R05：realtime 水位/体积状态、碰撞、游泳、氧气、水深、移速与服务器水体实体仍为 false；固定机位不等同原版同机位像素 1:1。',
      'RF-W037-R06：W031/W033/W036/E141/E143/E144/E145 历史产物不改写；其 pinned renderer hash 与本轮授权后的 renderer hash 不同，属于显式 source-hash drift。',
    ],
    boundaries: [
      '本轮仅修改 `public/world-renderer.js`，新增 RF-W037 单元测试、Chromium QA、独立 verifier、9 文件 exact-set 与唯一报告 112。',
      '真实 Chromium 仅访问 127.0.0.1 内存服务；Zones 499/599 A/B 的 water-off 使用 404 隔离全部 `/api/water-assets/**`，并单独归因两次预期 manifest 404。',
      '未修改 W031/W033/W036/E141/E143/E144/E145 产物、其他产品文件、共享索引、版本文件、原图或 Git/GitHub。',
    ],
  };
}

function recordScreenshotMetadata(report, scenarios) {
  const metadata = {};
  for (const scenario of scenarios) {
    const captures = scenario.mode === 'ab'
      ? [scenario.waterOn, scenario.waterOff]
      : [scenario.capture];
    for (const capture of captures) {
      metadata[capture.screenshot.path] = {
        ...capture.screenshot,
        repeatScreenshot: sortedObjectKeys(capture.screenshot.repeatScreenshot),
      };
    }
  }
  report.screenshotMetadata = metadata;
}

async function runBrowserEvidence(outputDirectory) {
  const safeOutputDirectory = assertSafeW037OutputDirectory(outputDirectory);
  const report = createInitialReport();
  const screenshotBuffers = new Map();
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    logger: {
      error(...args) {
        serverErrors.push(args.map(String).join(' '));
      },
      warn() {},
      info() {},
      log() {},
    },
  });
  let browser = null;
  let currentScenario = null;
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    browser = await chromium.launch({
      executablePath: RF_W037_CHROME_PATH,
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    });
    const selectedScenarios = RF_W037_SCENARIOS;
    for (let index = 0; index < selectedScenarios.length; index += 1) {
      currentScenario = selectedScenarios[index];
      process.stdout.write(
        `[rf-w037] running ${index + 1}/${selectedScenarios.length} ${currentScenario.id}\n`,
      );
      const result = await runScenario({
        browser,
        baseUrl,
        app,
        scenario: currentScenario,
        index,
        screenshotBuffers,
      });
      report.scenarios.push(result);
      const assets = result.mode === 'ab'
        ? result.waterOn.waterAssets
        : result.capture.waterAssets;
      if (currentScenario.id === 'zone299-placement-request-boundary') {
        report.assertions.zone299PlacementBoundaryExact = (
          assets.status === 'ready'
          && assets.drawCalls === 27
          && assets.placementDiagnostics.blockedEntryCount === 2
          && assets.geometryClipped === false
        );
        const requests = result.capture.diagnostics.waterRequests;
        report.assertions.zone299NoBlockedWaterRequests = !requests.some(
          (entry) => /w20[23](?:\.|_)/u.test(entry.pathname),
        );
      }
      if (currentScenario.id === 'zone410-blocked-placement') {
        report.assertions.zone410BlockedPlacementFailClosed = (
          assets.status === 'blocked-placement'
          && assets.manifestFetched === false
          && assets.zoneFetched === false
          && assets.drawCalls === 0
          && assets.placementDiagnostics.blockedEntryCount === 8
          && assets.geometryClipped === false
        );
        report.assertions.zone410ZeroWaterRequests = (
          result.capture.diagnostics.waterRequests.length === 0
        );
      }
      if (currentScenario.id === 'zone499-material-state') {
        report.assertions.zone499MaterialStateAndDepthCountsExact = (
          assets.materialStateCounts.opaque === 6
          && assets.materialStateCounts.alphaBlended === 7
          && assets.depthStateCounts.writeEnabled === 6
          && assets.depthStateCounts.writeDisabled === 7
          && assets.depthStateCounts.rawWriteRequested === 13
          && assets.triangles === 3852
        );
        report.assertions.zone499OpaqueVisibleOverBaseline = (
          result.pixelDiff.changedPixels
            >= RF_W037_PIXEL_THRESHOLDS.minimumChangedPixels
          && result.pixelDiff.stronglyChangedPixels
            >= RF_W037_PIXEL_THRESHOLDS.minimumStronglyChangedPixels
        );
      }
      if (currentScenario.id === 'zone599-tristrips') {
        report.assertions.zone599TriStripsCountsExact = (
          assets.tristripsShapeCount === 6
          && assets.triangles === 14065
          && assets.vertices === 5220
          && assets.materialStateCounts.alphaBlended === 6
        );
        report.assertions.zone599TriStripsVisibleOverBaseline = (
          result.pixelDiff.changedPixels
            >= RF_W037_PIXEL_THRESHOLDS.minimumChangedPixels
          && result.pixelDiff.stronglyChangedPixels
            >= RF_W037_PIXEL_THRESHOLDS.minimumStronglyChangedPixels
        );
      }
    }
    assert.deepEqual(serverErrors, []);
    report.assertions.allCapturesStableDoubleScreenshots = true;
    report.assertions.allCapturesFixedCameraAndFrozenFrame = true;
    report.assertions.mainBrowserNetworkAndServerDiagnosticsClean = true;
    report.assertions.baselineContainsOnlyExpectedLobbyAndGameManifest404 = true;
    report.assertions.screenshotsExactSetAndReadbackReady = false;
    recordScreenshotMetadata(report, report.scenarios);
    report.serverErrors = [...serverErrors];
    report.status = 'passed';
    const artifacts = buildRfW037BrowserArtifacts(report, screenshotBuffers);
    if (fs.existsSync(safeOutputDirectory)) {
      for (const entry of fs.readdirSync(safeOutputDirectory)) {
        fs.rmSync(path.join(safeOutputDirectory, entry), {
          recursive: true,
          force: true,
        });
      }
    } else {
      fs.mkdirSync(safeOutputDirectory, { recursive: true });
    }
    for (const fileName of RF_W037_EXPECTED_FILES) {
      const buffer = artifacts.buffers.get(fileName);
      assert.ok(Buffer.isBuffer(buffer), `缺少待写产物 ${fileName}`);
      fs.writeFileSync(path.join(safeOutputDirectory, fileName), buffer);
    }
    const finalizedAssertions = {
      ...artifacts.report.assertions,
      screenshotsExactSetAndReadbackReady: true,
    };
    const finalArtifacts = buildRfW037BrowserArtifacts(
      {
        ...artifacts.report,
        assertions: finalizedAssertions,
        screenshotMetadata: report.screenshotMetadata,
      },
      screenshotBuffers,
    );
    for (const fileName of [REPORT_JSON, REPORT_MARKDOWN, MANIFEST_JSON]) {
      fs.writeFileSync(
        path.join(safeOutputDirectory, fileName),
        finalArtifacts.buffers.get(fileName),
      );
    }
    const mismatches = verifyRfW037BrowserArtifacts(safeOutputDirectory);
    if (mismatches.length > 0) {
      throw new Error(
        `RF-W037 写入后 exact-set 回读失败：${JSON.stringify(mismatches)}`,
      );
    }
    if (fs.existsSync(failureArtifactPath)) fs.rmSync(failureArtifactPath);
    return finalArtifacts;
  } catch (error) {
    report.status = 'failed';
    report.error = error?.stack || error?.message || String(error);
    const failure = buildRfW037FailureArtifact({
      scenario: currentScenario,
      error,
      completedScenarioIds: report.scenarios.map((entry) => entry.id),
    });
    fs.mkdirSync(path.dirname(failureArtifactPath), { recursive: true });
    fs.writeFileSync(
      failureArtifactPath,
      `${JSON.stringify(failure, null, 2)}\n`,
    );
    throw error;
  } finally {
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
  }
}

function snapshotExactArtifactDirectory(outputDirectory) {
  const mismatches = verifyRfW037BrowserArtifacts(outputDirectory);
  if (mismatches.length > 0) {
    throw new Error(
      `RF-W037 既有 exact-set 在回归前后不可用：${JSON.stringify(mismatches)}`,
    );
  }
  const files = {};
  for (const fileName of [...RF_W037_EXPECTED_FILES].sort(compareText)) {
    const buffer = fs.readFileSync(path.join(outputDirectory, fileName));
    files[fileName] = {
      bytes: buffer.length,
      sha256: sha256(buffer),
    };
  }
  return {
    exactFiles: Object.keys(files).length,
    files,
    manifestSha256: files[MANIFEST_JSON].sha256,
  };
}

function summarizeW031RegressionScenario(scenario, result, serverErrors) {
  const on = result.waterOn;
  const off = result.waterOff;
  const assets = on.waterAssets;
  const expected = scenario.expected;
  const expectedRequests = expectedMainWaterRequests(scenario);
  const assertions = {
    exactWaterCounts:
      assets.status === expected.status
      && assets.sceneCount === expected.sceneCount
      && assets.decodedShapeCount === expected.decodedShapeCount
      && assets.skippedShapeCount === expected.skippedShapeCount
      && assets.drawCalls === expected.drawCalls
      && assets.triangles === expected.triangles
      && assets.vertices === expected.vertices
      && assets.textureUploadedCount === expected.textureUploadedCount
      && JSON.stringify(assets.materialStateCounts)
        === JSON.stringify(expected.materialStateCounts)
      && JSON.stringify(assets.depthStateCounts)
        === JSON.stringify(expected.depthStateCounts),
    mainNetworkAndServerClean:
      serverErrors.length === 0
      && on.diagnostics.consoleErrors.length === 0
      && on.diagnostics.pageErrors.length === 0
      && on.diagnostics.requestFailures.length === 0
      && on.diagnostics.failedResponses.length === 0
      && on.diagnostics.waterRequests.length === expectedRequests.length,
    baselineFailClosedAndExpected404:
      off.waterAssets.status === 'error'
      && off.waterAssets.manifestFetched === false
      && off.waterAssets.zoneFetched === false
      && off.waterAssets.drawCalls === 0
      && off.diagnostics.failedResponses.length === 2
      && off.diagnostics.failedResponses.every((entry) => (
        entry.pathname === '/api/water-assets/manifest'
        && entry.status === 404
      )),
    cameraAndFrozenFrameExact:
      on.frameState.mode === 'frozen'
      && off.frameState.mode === 'frozen'
      && JSON.stringify(on.frameState) === JSON.stringify(off.frameState)
      && JSON.stringify(on.camera) === JSON.stringify(off.camera),
    stableDoubleScreenshots:
      on.screenshot.repeatScreenshot.pixelDiff.changedPixels === 0
      && off.screenshot.repeatScreenshot.pixelDiff.changedPixels === 0,
    waterVisibleOverBaseline:
      result.pixelDiff.changedPixels
        >= RF_W037_PIXEL_THRESHOLDS.minimumChangedPixels
      && result.pixelDiff.stronglyChangedPixels
        >= RF_W037_PIXEL_THRESHOLDS.minimumStronglyChangedPixels
      && result.pixelDiff.meanAbsoluteChannelDelta
        >= RF_W037_PIXEL_THRESHOLDS.minimumMeanAbsoluteChannelDelta,
    placementUnclipped:
      assets.placementDiagnostics.geometryClipped === false
      && assets.placementDiagnostics.modernZoneGeometryClippingImplemented === false
      && assets.placementDiagnostics.blockedEntryCount
        === expected.blockedEntryCount,
  };
  assert.ok(
    Object.values(assertions).every(Boolean),
    `Zone ${scenario.zoneId} W031 回归断言失败：${JSON.stringify(assertions)}`,
  );
  const boundaryToleranceNifIds = assets.placementDiagnostics.entries
    .filter((entry) => entry.boundaryToleranceApplied)
    .map((entry) => entry.nifId);
  return {
    id: scenario.id,
    zoneId: scenario.zoneId,
    name: scenario.name,
    observer: { ...scenario.observer },
    waterTarget: { ...scenario.waterTarget },
    actual: {
      status: assets.status,
      sceneCount: assets.sceneCount,
      renderedShapeCount: assets.drawnShapeCount,
      skippedShapeCount: assets.skippedShapeCount,
      vertices: assets.vertices,
      triangles: assets.triangles,
      textures: assets.textureUploadedCount,
      drawCalls: assets.drawCalls,
      materialStateCounts: assets.materialStateCounts,
      depthStateCounts: assets.depthStateCounts,
      deferredParticleShapeCount: assets.deferredParticleShapeCount,
      tristripsShapeCount: assets.tristripsShapeCount,
      eligibleEntryCount: assets.placementDiagnostics.eligibleEntryCount,
      blockedEntryCount: assets.placementDiagnostics.blockedEntryCount,
      boundaryToleranceNifIds,
      geometryClipped: assets.geometryClipped,
    },
    camera: on.camera,
    frameState: on.frameState,
    requests: {
      mainWater: on.diagnostics.waterRequests.length,
      baselineWater: off.diagnostics.waterRequests.length,
      baselineExpected404: off.diagnostics.failedResponses.length,
    },
    diagnostics: {
      mainConsoleErrors: on.diagnostics.consoleErrors.length,
      mainPageErrors: on.diagnostics.pageErrors.length,
      mainRequestFailures: on.diagnostics.requestFailures.length,
      mainFailedResponses: on.diagnostics.failedResponses.length,
      baselineOtherDiagnostics: off.diagnostics.consoleErrors.filter(
        (message) => message !== EXPECTED_BASELINE_MANIFEST_CONSOLE_ERROR,
      ).length
        + off.diagnostics.pageErrors.length
        + off.diagnostics.requestFailures.length,
    },
    ab: {
      changedPixels: result.pixelDiff.changedPixels,
      stronglyChangedPixels: result.pixelDiff.stronglyChangedPixels,
      meanAbsoluteChannelDelta: result.pixelDiff.meanAbsoluteChannelDelta,
      waterOnScreenshot: {
        bytes: on.screenshot.bytes,
        sha256: on.screenshot.sha256,
        repeatChangedPixels: on.screenshot.repeatScreenshot.pixelDiff.changedPixels,
      },
      waterOffScreenshot: {
        bytes: off.screenshot.bytes,
        sha256: off.screenshot.sha256,
        repeatChangedPixels: off.screenshot.repeatScreenshot.pixelDiff.changedPixels,
      },
    },
    assertions,
  };
}

export async function runRfW037W031Regression(
  outputDirectory = defaultOutputDirectory,
) {
  const before = snapshotExactArtifactDirectory(outputDirectory);
  const screenshotBuffers = new Map();
  const completedScenarioIds = [];
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    logger: {
      error(...args) {
        serverErrors.push(args.map(String).join(' '));
      },
      warn() {},
      info() {},
      log() {},
    },
  });
  let browser = null;
  let currentScenario = null;
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    browser = await chromium.launch({
      executablePath: RF_W037_CHROME_PATH,
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    });
    const results = [];
    for (let index = 0; index < RF_W037_W031_REGRESSION_SCENARIOS.length; index += 1) {
      currentScenario = RF_W037_W031_REGRESSION_SCENARIOS[index];
      process.stdout.write(
        `[rf-w037] w031-regression ${index + 1}/${RF_W037_W031_REGRESSION_SCENARIOS.length} ${currentScenario.id}\n`,
      );
      const result = await runScenario({
        browser,
        baseUrl,
        app,
        scenario: currentScenario,
        index,
        screenshotBuffers,
      });
      completedScenarioIds.push(currentScenario.id);
      results.push(result);
    }
    assert.deepEqual(serverErrors, []);
    const after = snapshotExactArtifactDirectory(outputDirectory);
    assert.deepEqual(after.files, before.files, 'W031 回归改动了既有 9 文件 exact-set');
    assert.equal(
      fs.existsSync(failureArtifactPath),
      false,
      'W031 回归成功后不得残留 failure artifact',
    );
    const scenarios = RF_W037_W031_REGRESSION_SCENARIOS.map(
      (scenario, index) => summarizeW031RegressionScenario(
        scenario,
        results[index],
        serverErrors,
      ),
    );
    return {
      schema: 'gayax-rf-w037-w031-regression-v1',
      generatedAt: RF_W037_GENERATED_AT,
      workItem: RF_W037_WORK_ITEM,
      issue: RF_W037_ISSUE,
      status: 'passed',
      mode: 'fresh-chromium-in-memory',
      browser: RF_W037_CHROME_PATH,
      headless: true,
      freshBrowserLaunch: true,
      viewport: { ...RF_W037_VIEWPORT },
      fixedRafTimestamp: RF_W037_FIXED_RAF_TIMESTAMP,
      frozenFrameCount: RF_W037_FROZEN_FRAME_COUNT,
      persistedScreenshots: 0,
      outputExactSet: {
        directory: path
          .relative(projectRoot, path.resolve(outputDirectory))
          .replaceAll('\\', '/'),
        exactFiles: before.exactFiles,
        manifestSha256: before.manifestSha256,
        unchanged: true,
        failureArtifactAbsent: true,
      },
      scenarios,
      summary: {
        scenarios: scenarios.length,
        assertionsPassed: scenarios.reduce(
          (sum, entry) => (
            sum + Object.values(entry.assertions).filter(Boolean).length
          ),
          0,
        ),
        assertionsTotal: scenarios.reduce(
          (sum, entry) => sum + Object.keys(entry.assertions).length,
          0,
        ),
        baselineExpectedWater404: scenarios.reduce(
          (sum, entry) => sum + entry.requests.baselineExpected404,
          0,
        ),
        serverErrors: serverErrors.length,
      },
    };
  } catch (error) {
    const failure = buildRfW037FailureArtifact({
      scenario: currentScenario,
      error,
      completedScenarioIds,
    });
    fs.mkdirSync(path.dirname(failureArtifactPath), { recursive: true });
    fs.writeFileSync(
      failureArtifactPath,
      `${JSON.stringify(failure, null, 2)}\n`,
    );
    throw error;
  } finally {
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
  }
}

export function parseRfW037BrowserArgs(argv) {
  const options = {
    write: false,
    verify: false,
    regression: false,
    help: false,
  };
  for (const argument of argv) {
    if (argument === '--write') options.write = true;
    else if (argument === '--verify') options.verify = true;
    else if (argument === '--w031-regression') options.regression = true;
    else if (argument === '--help' || argument === '-h') options.help = true;
    else throw new Error(`未知参数：${argument}`);
  }
  if (options.write && options.verify) {
    throw new Error('--write 与 --verify 不能同时使用');
  }
  if (options.regression && (options.write || options.verify)) {
    throw new Error('--w031-regression 不能与 --write 或 --verify 同时使用');
  }
  return options;
}

function printHelp() {
  process.stdout.write([
    '用法：node scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs [选项]',
    '',
    '  --write   运行真实 headless Chromium 四场景取证并写 9 文件 exact-set',
    '  --verify  只读回读既有 9 文件 exact-set',
    '  --w031-regression  用全新 Chromium 仅内存回归 Zones 199/399，不改 9 文件 exact-set',
    '  --help    显示帮助',
    '',
    '无参数等同于 --verify；任一浏览器/服务器/截图失败均 fail-closed。',
    '',
  ].join('\n'));
}

async function main() {
  let options;
  try {
    options = parseRfW037BrowserArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    printHelp();
    return;
  }
  if (options.write) {
    const artifacts = await runBrowserEvidence(defaultOutputDirectory);
    const report = artifacts.report;
    process.stdout.write([
      '[qa-rf-w037-water-runtime-material-placement-browser] written',
      `status=${report.status}`,
      `assertions=${report.summary.assertionsPassed}/${report.summary.assertionsTotal}`,
      `scenarios=${report.summary.scenarios}`,
      `screenshots=${report.summary.screenshots}`,
      ...report.scenarios
        .filter((entry) => entry.mode === 'ab')
        .map((entry) => (
          `zone${entry.zoneId}.diff=${entry.pixelDiff.changedPixels}/${entry.pixelDiff.stronglyChangedPixels}`
        )),
      `manifest.sha256=${sha256(artifacts.manifestJson)}`,
    ].join('\n') + '\n');
    return;
  }
  if (options.regression) {
    const evidence = await runRfW037W031Regression(defaultOutputDirectory);
    process.stdout.write([
      '[qa-rf-w037-water-runtime-material-placement-browser] w031-regression-pass',
      'status=passed',
      'mode=fresh-chromium-in-memory',
      `scenarios=${evidence.summary.scenarios}`,
      `assertions=${evidence.summary.assertionsPassed}/${evidence.summary.assertionsTotal}`,
      `outputExactSetUnchanged=${evidence.outputExactSet.unchanged}`,
      `manifest.sha256=${evidence.outputExactSet.manifestSha256}`,
      ...evidence.scenarios.map((entry) => (
        `zone${entry.zoneId}.counts=${entry.actual.sceneCount}/${entry.actual.renderedShapeCount}/${entry.actual.triangles}/${entry.actual.vertices}/${entry.actual.textures}`
      )),
      ...evidence.scenarios.map((entry) => (
        `zone${entry.zoneId}.diff=${entry.ab.changedPixels}/${entry.ab.stronglyChangedPixels}`
      )),
      `evidence=${JSON.stringify(evidence)}`,
      '',
    ].join('\n'));
    return;
  }
  const mismatches = verifyRfW037BrowserArtifacts(defaultOutputDirectory);
  if (mismatches.length > 0) {
    process.stderr.write(`${JSON.stringify(mismatches, null, 2)}\n`);
    process.exitCode = 1;
    return;
  }
  const report = JSON.parse(
    fs.readFileSync(path.join(defaultOutputDirectory, REPORT_JSON), 'utf8'),
  );
  const manifestText = fs.readFileSync(
    path.join(defaultOutputDirectory, MANIFEST_JSON),
    'utf8',
  );
  process.stdout.write([
    '[qa-rf-w037-water-runtime-material-placement-browser] readback-match',
    `status=${report.status}`,
    `assertions=${report.summary.assertionsPassed}/${report.summary.assertionsTotal}`,
    `screenshots=${report.summary.screenshots}`,
    `manifest.sha256=${sha256(manifestText)}`,
  ].join('\n') + '\n');
}

const invokedDirectly = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(modulePath);
if (
  invokedDirectly
  || pathToFileURL(process.argv[1] ?? '').href === import.meta.url
) {
  main().catch((error) => {
    process.stderr.write(`${error?.stack || error}\n`);
    process.exitCode = 1;
  });
}
