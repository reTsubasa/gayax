import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { deflateSync } from 'node:zlib';

import {
  BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA,
  BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
  BASE_ONLY_CODE2_SUPPORT_MODE,
  BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER,
  BASE_ONLY_CODE2_SUPPORT_SCHEMA,
  BASE_ONLY_CODE2_SUPPORT_SOURCE,
} from '../public/terrain-collision.js';
import { decodePng } from '../src/magic-frame-analysis.js';
import {
  RF_W038_BROWSER_SCHEMA,
  RF_W038_EXPECTED_FILES,
  RF_W038_FIXED_RAF_TIMESTAMP,
  RF_W038_GENERATED_AT,
  RF_W038_ISSUE,
  RF_W038_MATRIX_SCHEMA,
  RF_W038_PRE_WARM_RAF_TIMESTAMP,
  RF_W038_RAMP_FRAMES,
  RF_W038_SERVER_RANDOM_SEED,
  RF_W038_VIEWPORT,
  RF_W038_WARM_FRAMES,
  RF_W038_WORK_ITEM,
  buildRfW038BrowserEvidence,
  buildRfW038BrowserScenarios,
  buildRfW038EntryMatrix,
  buildRfW038OutputArtifacts,
  createRfW038Random,
  parseRfW038Args,
  verifyRfW038QaDirectory,
  writeRfW038OutputDirectory,
} from '../scripts/qa-rf-w038-base-only-code2-authority.mjs';
import {
  RF_W038_VERIFIER_ARTIFACT_NAMES,
  parseRfW038VerifierArgs,
  runRfW038VerifierCli,
  verifyRfW038ArtifactDirectory,
} from '../scripts/verify-rf-w038-base-only-code2-authority.mjs';

const CHECK_KEYS = Object.freeze([
  'worldNameExact',
  'errorTextEmpty',
  'fixturePositionExact',
  'terrainSupportExact',
  'terrainZExact',
  'baseMapExact',
  'waterRuntimeSettled',
  'interiorReady',
  'outdoorSceneReady',
  'targetAssetReady',
  'sceneDrawn',
  'terrainDrawExact',
  'characterRenderReady',
  'cameraExact',
  'frozenRafExact',
  'diagnosticsClean',
  'screenshotValid',
  'viewportExact',
]);

const RESIDUAL_IDS = BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER.map(
  (entry) => entry.id,
);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) !== 0
        ? (value >>> 1) ^ 0xedb88320
        : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

let cachedMatrix = null;
let cachedArtifactFixture = null;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value = CRC_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([length, typeBytes, data, crc]);
}

function syntheticScreenshot(seed) {
  const { width, height } = RF_W038_VIEWPORT;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  const blockSize = 8;
  const blockWidth = Math.ceil(width / blockSize);
  const blockHeight = Math.ceil(height / blockSize);
  for (let blockY = 0; blockY < blockHeight; blockY += 1) {
    const row = Buffer.alloc(stride + 1);
    for (let blockX = 0; blockX < blockWidth; blockX += 1) {
      let mixed = (
        Math.imul(blockX + 1, 73856093)
        ^ Math.imul(blockY + 1, 19349663)
        ^ Math.imul(seed, 83492791)
      ) >>> 0;
      mixed ^= mixed >>> 13;
      mixed = Math.imul(mixed, 1274126177) >>> 0;
      mixed ^= mixed >>> 16;
      const red = mixed & 0xff;
      const green = (mixed >>> 8) & 0xff;
      const blue = (mixed >>> 16) & 0xff;
      const startX = blockX * blockSize;
      const endX = Math.min(width, startX + blockSize);
      for (let x = startX; x < endX; x += 1) {
        const offset = 1 + x * 4;
        row[offset] = red;
        row[offset + 1] = green;
        row[offset + 2] = blue;
        row[offset + 3] = 255;
      }
    }
    const startY = blockY * blockSize;
    const endY = Math.min(height, startY + blockSize);
    for (let y = startY; y < endY; y += 1) {
      const offset = y * (stride + 1);
      row.copy(raw, offset);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sampledColorCount(buffer) {
  const decoded = decodePng(buffer);
  const colors = new Set();
  for (let y = 0; y < decoded.height; y += 13) {
    for (let x = 0; x < decoded.width; x += 13) {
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

function entryMatrix() {
  if (!cachedMatrix) cachedMatrix = buildRfW038EntryMatrix();
  return cachedMatrix;
}

function syntheticSupport(scenario) {
  const available = scenario.terrainAvailable === true;
  const ground = available ? scenario.expectedGround : 0;
  return {
    schema: BASE_ONLY_CODE2_SUPPORT_SCHEMA,
    source: BASE_ONLY_CODE2_SUPPORT_SOURCE,
    functionAddress: BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
    scope: 'base-height-only-return-code-2',
    terrainAvailable: available,
    coordinates: {
      x: scenario.position.x,
      y: scenario.position.y,
      z: ground,
    },
    radiusClient: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
    mode: BASE_ONLY_CODE2_SUPPORT_MODE,
    returnCode: available ? 2 : null,
    returnCodeMeaning: available
      ? 'terrain-base-height'
      : 'terrain-unavailable',
    supported: available,
    usedCode2: available,
    appliedToMovement: available,
    appliedAuxiliaryOrCollision: false,
    baseGround: available ? scenario.expectedGround : null,
    baseHeightWorld: available ? scenario.expectedGround : null,
    appliedBaseHeightWorld: available ? scenario.expectedGround : null,
    fallbackGround: available ? scenario.expectedGround : 0,
    ground,
    reason: available ? null : 'terrain-unavailable',
    blocker: available
      ? null
      : {
          code: 'terrain-unavailable',
          reason: 'terrain-unavailable',
          returnCode: null,
        },
    residualIds: [...RESIDUAL_IDS],
  };
}

function syntheticAuthority(scenario) {
  const available = scenario.terrainAvailable === true;
  return {
    schema: BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA,
    source: BASE_ONLY_CODE2_SUPPORT_SOURCE,
    functionAddress: BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
    scope: 'base-height-only-return-code-2',
    radiusClient: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
    mode: BASE_ONLY_CODE2_SUPPORT_MODE,
    ready: available,
    residualIds: [...RESIDUAL_IDS],
    applied: {
      baseHeightOnly: true,
      returnCode2Only: true,
      otherReturnCodesFailClosed: true,
      terrainUnavailableFailClosed: true,
      invalidInputFailClosed: true,
    },
    notApplied: {
      auxiliarySurfacesFOrW: true,
      threeProbeSweepAndSideSlip: true,
      staticNifProxy0x85: true,
      dynamicBridgeStepWallGoldenTrajectories: true,
      swimmingOrWaterLevel: true,
    },
    snapshot: available ? { mode: 1, returnCode: 2 } : null,
  };
}

function syntheticScene(scenario) {
  const layerCount = scenario.layerCount;
  const target = scenario.targetAssetId;
  const baseMap = layerCount === 0
    ? {
        worldId: scenario.zoneId,
        layerCount: 0,
        textureReady: false,
        uploadedLayerCount: 0,
        failedLayerCount: 0,
        errorCount: 0,
        blockers: [],
        layers: [],
        requestLog: [],
      }
    : {
        worldId: scenario.zoneId,
        layerCount,
        textureReady: true,
        uploadedLayerCount: layerCount,
        failedLayerCount: 0,
        errorCount: 0,
        blockers: [],
        layers: scenario.sourceZoneIds.map((sourceZoneId, layerIndex) => ({
          layerIndex,
          sourceZoneId,
          status: 'ready',
        })),
        requestLog: scenario.sourceZoneIds.map((sourceZoneId) => ({
          sourceZoneId,
          status: 'ready',
        })),
      };
  return {
    baseMap,
    clientDetail: {
      texturesReady: layerCount > 0,
      errors: {},
    },
    water: {
      status: scenario.waterApplicable ? 'ready' : 'not-applicable',
      worldId: scenario.zoneId,
      records: scenario.waterApplicable
        ? [{
            nifId: `synthetic-water-${scenario.zoneId}`,
            status: 'ready',
            gpuReady: true,
          }]
        : [],
    },
    interiorScene: scenario.interiorModelId
      ? {
          total: 1,
          real: 1,
          loading: 0,
          failed: 0,
          errors: {},
          textureErrors: {},
        }
      : null,
    interiorModel: scenario.interiorModelId
      ? {
          id: scenario.interiorModelId,
          status: 'ready',
          hasGpu: true,
          error: null,
          missingTextures: [],
          textureErrors: [],
        }
      : null,
    environment: {
      total: scenario.environmentTotal,
      loading: 0,
      real: scenario.kind === 'outdoor' ? 1 : 0,
      errors: {},
      targetDrawn: target ? 1 : null,
    },
    vegetation: {
      total: scenario.vegetationTotal,
      loading: 0,
      real: 0,
      errors: {},
    },
    scatter: {
      total: scenario.scatterTotal,
      loading: 0,
      real: 0,
      errors: {},
    },
    targetModel: target
      ? {
          assetId: target,
          status: 'ready',
          hasGpu: true,
          error: null,
        }
      : null,
    characterRender: {
      loading: 0,
      fallback: 0,
      real: 1,
      errors: {},
      animationErrors: {},
      faceLoading: 0,
    },
    terrainDraw: {
      drawn: scenario.terrainAvailable ? 1 : 0,
      fallbackDrawn: 0,
    },
  };
}

function syntheticBrowserFixture() {
  if (cachedArtifactFixture) return cachedArtifactFixture;
  const scenarios = buildRfW038BrowserScenarios();
  const screenshotBuffers = new Map();
  const records = [];
  scenarios.forEach((scenario, index) => {
    const buffer = syntheticScreenshot(RF_W038_SERVER_RANDOM_SEED + index);
    const colors = sampledColorCount(buffer);
    assert.equal(buffer.length >= 50_000, true);
    assert.equal(colors > 1, true);
    screenshotBuffers.set(scenario.screenshot, buffer);
    const support = syntheticSupport(scenario);
    const authority = syntheticAuthority(scenario);
    records.push({
      id: scenario.id,
      zoneId: scenario.zoneId,
      zoneName: scenario.zoneName,
      kind: scenario.kind,
      position: { ...scenario.position },
      terrainAvailable: scenario.terrainAvailable,
      expectedGround: scenario.expectedGround,
      sourceZoneIds: [...scenario.sourceZoneIds],
      layerCount: scenario.layerCount,
      environmentTotal: scenario.environmentTotal,
      vegetationTotal: scenario.vegetationTotal,
      scatterTotal: scenario.scatterTotal,
      interiorModelId: scenario.interiorModelId,
      targetInstanceId: scenario.targetInstanceId,
      targetAssetId: scenario.targetAssetId,
      screenshot: scenario.screenshot,
      fixture: {
        mode: 'isolated-memory-db-position-fixture',
        worldId: scenario.zoneId,
        x: scenario.position.x,
        y: scenario.position.y,
      },
      cameraRequest: scenario.cameraRequest
        ? {
            ...scenario.cameraRequest,
            viewport: { ...RF_W038_VIEWPORT },
          }
        : null,
      observed: {
        worldName: scenario.zoneName,
        errorText: '',
        camera: scenario.cameraRequest
          ? {
              yaw: scenario.cameraRequest.yaw,
              pitch: scenario.cameraRequest.pitch,
              distance: scenario.cameraRequest.distance,
            }
          : null,
        movement: {
          grounded: true,
          speed: 10,
          terrainCollisionUsable: scenario.terrainAvailable,
          authoritativeX: scenario.position.x,
          authoritativeY: scenario.position.y,
          rz: scenario.terrainAvailable ? scenario.expectedGround : 0,
          terrainSupport: support,
          terrainSupportAuthority: authority,
        },
        scene: syntheticScene(scenario),
        raf: {
          mode: 'frozen',
          fixedTimestamp: RF_W038_FIXED_RAF_TIMESTAMP,
          preWarmTimestamp: RF_W038_PRE_WARM_RAF_TIMESTAMP,
          warmFramesRequired: RF_W038_WARM_FRAMES,
          warmFramesSatisfied: true,
          rampFrames: RF_W038_RAMP_FRAMES,
          rampFramesRequired: RF_W038_RAMP_FRAMES,
        },
        viewport: {
          innerWidth: RF_W038_VIEWPORT.width,
          innerHeight: RF_W038_VIEWPORT.height,
          scrollWidth: RF_W038_VIEWPORT.width,
          scrollHeight: RF_W038_VIEWPORT.height,
        },
        canvas: {
          width: RF_W038_VIEWPORT.width,
          height: RF_W038_VIEWPORT.height,
          clientWidth: RF_W038_VIEWPORT.width,
          clientHeight: RF_W038_VIEWPORT.height,
        },
      },
      diagnostics: {
        consoleErrors: [],
        pageErrors: [],
        requestFailures: [],
        failedResponses: [],
        serverErrors: [],
      },
      screenshotMetadata: {
        path: scenario.screenshot,
        width: RF_W038_VIEWPORT.width,
        height: RF_W038_VIEWPORT.height,
        bytes: buffer.length,
        sha256: sha256(buffer),
        sampledColorCount: colors,
        withinRunChangedPixels: 0,
        overlayVisibleCount: 0,
      },
      checks: Object.fromEntries(CHECK_KEYS.map((key) => [key, true])),
    });
  });
  const browserEvidence = buildRfW038BrowserEvidence(
    records,
    {
      product: 'Google Chrome',
      version: '148.0.7778.96',
      headless: true,
      renderingPath: 'swiftshader-webgl',
    },
  );
  cachedArtifactFixture = {
    matrix: entryMatrix(),
    browserEvidence,
    screenshotBuffers,
  };
  return cachedArtifactFixture;
}

function writeSyntheticArtifacts(directory) {
  const fixture = syntheticBrowserFixture();
  return writeRfW038OutputDirectory(directory, fixture);
}

function copyArtifactDirectory(source, parent, name) {
  const directory = path.join(parent, name);
  fs.cpSync(source, directory, { recursive: true });
  return directory;
}

function mismatchCodes(directory) {
  return new Set(
    verifyRfW038ArtifactDirectory(directory).map((entry) => entry.code),
  );
}

test('RF-W038 17 区矩阵、探针、场景定义、CLI 与确定性随机源契约闭合', () => {
  const matrix = entryMatrix();
  assert.equal(matrix.schema, RF_W038_MATRIX_SCHEMA);
  assert.equal(matrix.workItem, RF_W038_WORK_ITEM);
  assert.equal(matrix.issue, RF_W038_ISSUE);
  assert.equal(matrix.entries.length, 17);
  assert.equal(matrix.summary.activeZones, 17);
  assert.equal(matrix.summary.presentTerrainZones, 13);
  assert.equal(matrix.summary.missingTerrainZones, 4);
  assert.equal(matrix.summary.serverCode2Witnesses, 13);
  assert.equal(matrix.summary.clientCode2Witnesses, 13);
  assert.equal(matrix.summary.jumpCode2Witnesses, 13);
  assert.equal(matrix.summary.missingFailClosedEntries, 4);
  assert.equal(matrix.summary.forgedReturnCodesRejected, 5);
  assert.equal(matrix.summary.forgedCode2HeightMismatchRejected, 1);
  assert.equal(matrix.summary.forgedCode2StateCasesTotal, 33);
  assert.equal(matrix.summary.forgedCode2StateRejected, 33);
  assert.equal(matrix.summary.outOfBoundsFailClosed, 3);
  assert.equal(matrix.summary.invalidInputFailClosed, 1);
  assert.equal(matrix.checks.allPassed, true);
  assert.deepEqual(
    matrix.probes.forged.forgedReturnCodes.map((entry) => entry.returnCode),
    [0, 1, 3, 4, 5],
  );
  assert.ok(
    matrix.probes.forged.forgedReturnCodes.every((entry) => entry.passed),
  );
  assert.equal(matrix.probes.forged.returnCode2HeightMismatch.passed, true);
  assert.equal(matrix.probes.forged.forgedStateConsistency.length, 33);
  assert.ok(
    matrix.probes.forged.forgedStateConsistency.every((entry) => (
      entry.passed
      && entry.usedCode2 === false
      && entry.appliedToMovement === false
      && entry.appliedAuxiliaryOrCollision === false
      && entry.appliedBaseHeightWorld === null
      && entry.ground === 21
      && entry.actualBlocker === entry.expectedBlocker
    )),
  );
  assert.deepEqual(
    matrix.entries.map((entry) => entry.zoneId),
    ['120', '121', '122', '131', '199', '220', '221', '222',
      '299', '320', '321', '322', '399', '410', '499', '520', '599'],
  );
  assert.deepEqual(
    matrix.entries
      .filter((entry) => !entry.terrainAvailable)
      .map((entry) => entry.zoneId),
    ['120', '220', '320', '520'],
  );

  const scenarios = buildRfW038BrowserScenarios();
  assert.deepEqual(
    scenarios.map((scenario) => scenario.screenshot),
    [
      'zone299-slope-code2.png',
      'zone199-bridge-code2.png',
      'zone131-interior-code2.png',
      'zone410-outdoor-code2.png',
      'zone120-missing-failclosed.png',
    ],
  );
  assert.equal(scenarios[1].cameraRequest.yaw, -2.3123257401402455);
  assert.equal(scenarios[1].cameraRequest.pitch, 0.12);
  assert.equal(scenarios[1].cameraRequest.distance, 60);
  assert.equal(scenarios[1].targetAssetId, 'building-ge-bridge05');
  assert.equal(scenarios[2].waterApplicable, false);
  assert.equal(scenarios[2].interiorModelId, 'z131');
  assert.equal(scenarios[4].terrainAvailable, false);
  assert.equal(scenarios[4].interiorModelId, 'z120');

  assert.deepEqual(RF_W038_EXPECTED_FILES, RF_W038_VERIFIER_ARTIFACT_NAMES);
  assert.equal(RF_W038_EXPECTED_FILES.length, 10);
  assert.deepEqual(parseRfW038Args([]), { mode: 'verify' });
  assert.deepEqual(parseRfW038Args(['--write']), { mode: 'write' });
  assert.deepEqual(parseRfW038Args(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW038Args(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW038Args(['--write', '--verify']), /一次只能/u);
  assert.throws(() => parseRfW038Args(['--bogus']), /未知参数/u);
  assert.deepEqual(parseRfW038VerifierArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW038VerifierArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW038VerifierArgs(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW038VerifierArgs(['--write']), /未知参数/u);

  const firstRandom = createRfW038Random(RF_W038_SERVER_RANDOM_SEED);
  const secondRandom = createRfW038Random(RF_W038_SERVER_RANDOM_SEED);
  const firstSequence = Array.from({ length: 8 }, () => firstRandom());
  const secondSequence = Array.from({ length: 8 }, () => secondRandom());
  assert.deepEqual(firstSequence, secondSequence);
  assert.ok(firstSequence.every((value) => value >= 0 && value < 1));
  assert.notDeepEqual(
    firstSequence,
    Array.from(
      { length: 8 },
      createRfW038Random(RF_W038_SERVER_RANDOM_SEED + 1),
    ),
  );
});

test('RF-W038 合成五场景与高熵 PNG 生成 exact-set 并通过独立 verifier 正例', (context) => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'w038-positive-'));
  context.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
  const outputDirectory = path.join(tempRoot, 'rf-w038-synthetic-output');
  const artifacts = writeSyntheticArtifacts(outputDirectory);

  assert.equal(artifacts.manifestJson, `${JSON.stringify(artifacts.manifest, null, 2)}\n`);
  assert.deepEqual(
    fs.readdirSync(outputDirectory).sort(),
    [...RF_W038_EXPECTED_FILES].sort(),
  );
  assert.deepEqual(verifyRfW038ArtifactDirectory(outputDirectory), []);
  assert.deepEqual(verifyRfW038QaDirectory(outputDirectory), {
    passed: true,
    checkedFiles: 10,
    matchedFiles: 10,
    mismatches: [],
  });
  const cli = runRfW038VerifierCli(['--verify'], outputDirectory);
  assert.equal(cli.exitCode, 0);
  assert.match(cli.stdout, /readback-match/u);
  assert.match(cli.stdout, /exactFiles=10/u);
  assert.match(cli.stdout, /zones=17 scenarios=5/u);
  assert.match(cli.stdout, /mismatches=0/u);
  assert.equal(cli.stderr, '');
  const help = runRfW038VerifierCli(['--help'], outputDirectory);
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /--verify/u);
  const invalid = runRfW038VerifierCli(['--bogus'], outputDirectory);
  assert.equal(invalid.exitCode, 1);
  assert.match(invalid.stderr, /未知参数/u);
  assert.throws(
    () => writeSyntheticArtifacts(
      path.join(tempRoot, 'unsafe-output-name'),
    ),
    /拒绝写入非 RF-W038 专用目录/u,
  );

  const rebuilt = buildRfW038OutputArtifacts({
    matrix: entryMatrix(),
    browserEvidence: syntheticBrowserFixture().browserEvidence,
    screenshotBuffers: syntheticBrowserFixture().screenshotBuffers,
  });
  assert.deepEqual(
    rebuilt.buffers.get('manifest.json'),
    artifacts.buffers.get('manifest.json'),
  );
});

test('RF-W038 exact-set 负例拒绝缺失、额外项、篡改、目录与 junction', (context) => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'w038-negative-'));
  context.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
  const positive = path.join(tempRoot, 'rf-w038-positive');
  writeSyntheticArtifacts(positive);
  assert.deepEqual(verifyRfW038ArtifactDirectory(positive), []);

  let index = 0;
  const mutated = (mutate) => {
    index += 1;
    const directory = copyArtifactDirectory(
      positive,
      tempRoot,
      `rf-w038-case-${index}`,
    );
    mutate(directory);
    return directory;
  };

  const missing = mismatchCodes(mutated((directory) => {
    fs.rmSync(path.join(directory, 'report.md'));
  }));
  assert.ok(missing.has('exact-file-set-mismatch'));
  assert.ok(missing.has('file-missing'));

  const extra = mismatchCodes(mutated((directory) => {
    fs.writeFileSync(path.join(directory, 'extra.txt'), 'unexpected\n');
  }));
  assert.ok(extra.has('exact-file-set-mismatch'));
  assert.ok(extra.has('unexpected-entry'));

  const tamperedJson = mismatchCodes(mutated((directory) => {
    fs.appendFileSync(path.join(directory, 'report.json'), '\n');
  }));
  assert.ok(tamperedJson.has('file-sha256-mismatch'));
  assert.ok(tamperedJson.has('report-markdown-mismatch'));

  const tamperedPng = mismatchCodes(mutated((directory) => {
    fs.appendFileSync(
      path.join(directory, 'zone199-bridge-code2.png'),
      Buffer.from([0]),
    );
  }));
  assert.ok(tamperedPng.has('file-sha256-mismatch'));
  assert.ok(tamperedPng.has('screenshot-metadata-mismatch'));

  const tamperedMarkdown = mismatchCodes(mutated((directory) => {
    fs.appendFileSync(path.join(directory, 'report.md'), '\n');
  }));
  assert.ok(tamperedMarkdown.has('file-sha256-mismatch'));
  assert.ok(tamperedMarkdown.has('report-markdown-mismatch'));

  const tamperedManifest = mismatchCodes(mutated((directory) => {
    const manifestPath = path.join(directory, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.status = 'tampered';
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  }));
  assert.ok(tamperedManifest.has('manifest-metadata-mismatch'));
  assert.ok(tamperedManifest.has('manifest-contract-mismatch'));

  const extraDirectory = mismatchCodes(mutated((directory) => {
    fs.mkdirSync(path.join(directory, 'unexpected-directory'));
  }));
  assert.ok(extraDirectory.has('exact-file-set-mismatch'));
  assert.ok(extraDirectory.has('non-regular-entry'));

  const replacedByDirectory = mismatchCodes(mutated((directory) => {
    const reportPath = path.join(directory, 'report.md');
    fs.rmSync(reportPath);
    fs.mkdirSync(reportPath);
  }));
  assert.ok(replacedByDirectory.has('non-regular-entry'));
  assert.ok(replacedByDirectory.has('file-non-regular'));

  const junctionDirectory = path.join(tempRoot, 'junction-target');
  fs.mkdirSync(junctionDirectory);
  const entryJunction = mutated((directory) => {
    const reportPath = path.join(directory, 'report.md');
    fs.rmSync(reportPath);
    fs.symlinkSync(junctionDirectory, reportPath, 'junction');
  });
  const entryJunctionCodes = mismatchCodes(entryJunction);
  assert.ok(entryJunctionCodes.has('symlink-entry'));
  assert.ok(entryJunctionCodes.has('file-symlink'));

  const outputJunction = path.join(tempRoot, 'rf-w038-output-junction');
  fs.symlinkSync(positive, outputJunction, 'junction');
  assert.ok(
    mismatchCodes(outputJunction).has('output-directory-symlink'),
  );
  assert.equal(verifyRfW038QaDirectory(outputJunction).passed, false);
});
