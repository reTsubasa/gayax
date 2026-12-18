import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  RF_W029_MANIFEST_SCHEMA,
  RF_W029_SCHEMA,
  RF_W029_VIEWPORT,
  buildCameraInputPlan,
  buildRfW029ProbePlan,
  buildRfW029Report,
  cameraYawTowardPoint,
  classifyProbe,
  normalizeAngle,
  renderRfW029Markdown,
  verifyArtifactDirectory,
} from '../scripts/qa-rf-w029-grounding-browser-probe.mjs';

let planPromise = null;

function getPlan() {
  if (!planPromise) {
    planPromise = Promise.resolve().then(() => buildRfW029ProbePlan());
  }
  return planPromise;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function syntheticPng(width = RF_W029_VIEWPORT.width, height = RF_W029_VIEWPORT.height) {
  const buffer = Buffer.alloc(52_000, 0x5a);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    .copy(buffer, 0);
  buffer.writeUInt32BE(13, 8);
  buffer.write('IHDR', 12, 'ascii');
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return buffer;
}

function syntheticProbe(overrides = {}) {
  const screenshot = overrides.screenshot ?? {
    path: 'probe.png',
    bytes: 52_000,
    width: RF_W029_VIEWPORT.width,
    height: RF_W029_VIEWPORT.height,
    sha256: 'a'.repeat(64),
  };
  return {
    id: 'synthetic-probe',
    zoneId: '199',
    title: '合成固定探针',
    category: 'environment-aabb-overlap',
    originalLocator: {
      evidenceRefs: ['E70', 'E131'],
      w027ResidualIds: ['RF-W027-R01'],
      w027: { attributionCode: 'world-aabb-overlap-screening' },
    },
    requirement: '固定观察，不修改几何。',
    acceptance: '截图与哈希闭环。',
    observer: { worldId: '199', x: 10, y: 20, terrainZ: 30 },
    target: { kind: 'bounds-overlap', assetIds: ['asset-a'] },
    cameraRequest: { yaw: 0, pitch: 0.2, distance: 34 },
    observed: {
      camera: {
        target: [10, 30, 20],
        eye: [10, 40, 50],
        effectiveDistance: 34,
      },
      environment: {
        targetDrawn: { 'asset-a': 1 },
      },
      websocket: { targetMob: null },
      nameplate: { visible: false, requiredForVisualCheck: false },
      diagnostics: {
        consoleErrors: [],
        pageErrors: [],
        requestFailures: [],
        failedResponses: [],
        serverErrors: [],
      },
      screenshot,
    },
    classification: {
      status: 'rule-preserved-browser-frame-captured',
      policyDisposition: 'e70-source-elevation-pivot-preserved',
      visualDefectStatus: 'open-visual-arbitration-single-fixed-frame',
      evidenceGrade: 'C-browser-frame-screening-not-original-proof',
      confirmedVisibleDefect: false,
      openReason: '等待原版同机位证据。',
    },
    ...overrides,
  };
}

test('固定相机手势将任意初始 yaw 收敛到同一目标且 wheel 距离一致', () => {
  const desiredYaw = cameraYawTowardPoint(
    { x: 1045, y: 13094.05 },
    { x: 970.825, y: 13094.05 },
  );
  assert.ok(Math.abs(desiredYaw - Math.PI / 2) < 1e-9);
  const plan = buildCameraInputPlan(
    { yaw: 2.8196, pitch: 0.19948, distance: 34 },
    { yaw: -2.9, pitch: 0.38, distance: 58 },
  );
  const movedYaw = normalizeAngle(
    2.8196 - ((plan.drag.endX - plan.drag.startX) * 0.005),
  );
  const movedPitch = 0.19948
    + ((plan.drag.endY - plan.drag.startY) * 0.004);
  assert.ok(
    Math.abs(normalizeAngle(movedYaw - -2.9)) < 1e-5,
  );
  assert.ok(Math.abs(movedPitch - 0.38) < 1e-9);
  const zoomed = 34 * Math.exp(plan.wheel.deltaY * 0.0012);
  assert.ok(Math.abs(zoomed - 58) < 1e-6);
  assert.ok(plan.drag.endX >= 12);
  assert.ok(plan.drag.endX <= RF_W029_VIEWPORT.width - 12);
  assert.ok(plan.drag.endY >= 12);
  assert.ok(plan.drag.endY <= RF_W029_VIEWPORT.height - 12);
});

test('RF-W029 探针矩阵绑定 W027 实际候选、运行态 mock 与固定观察点', async () => {
  const plan = await getPlan();
  assert.equal(plan.length, 7);
  assert.deepEqual(plan.map((probe) => probe.id), [
    'zone199-spawn-building-overlap',
    'zone199-bridge-ge-bridge05',
    'zone199-npc-land-1991328',
    'zone199-npc-radius-zero-1991158',
    'zone299-spawn-building-fence',
    'zone299-bridge-titanbridge02',
    'zone599-patrol-5990310',
  ]);
  const overlap = plan.find((probe) => (
    probe.id === 'zone199-spawn-building-overlap'
  ));
  assert.deepEqual(overlap.target.instanceIds, [
    '199:z101:134',
    '199:z101:139',
  ]);
  assert.equal(overlap.target.overlapWorld.maxAxis, 'y');
  assert.equal(overlap.observationFixture.naturalTraversalClaimed, false);
  assert.equal(overlap.observationFixture.geometryModified, false);

  const bridge = plan.find((probe) => (
    probe.id === 'zone199-bridge-ge-bridge05'
  ));
  assert.equal(bridge.target.instanceId, '199:z101:414');
  assert.equal(bridge.target.bridgeGeometry.placementPolicy,
    'source-elevation-authoritative');
  assert.equal(bridge.target.bridgeGeometry.elevationWorld, 10.761);

  const land = plan.find((probe) => probe.category === 'npc-sampled-land');
  assert.equal(land.target.entityId, 'mob:1991328');
  assert.equal(land.target.runtimeExpected.resolutionReason,
    'sampled-land-terrain-z');
  assert.ok(
    Math.abs(
      land.target.runtimeExpected.z - land.target.runtimeExpected.terrainZ,
    ) < 0.001,
  );

  const radiusZero = plan.find((probe) => probe.category === 'npc-radius-zero');
  assert.equal(radiusZero.target.entityId, 'mob:1991158');
  assert.equal(radiusZero.target.runtimeExpected.z, 118.425);
  assert.ok(
    radiusZero.target.runtimeExpected.terrainZ < -150,
  );

  const patrol = plan.find((probe) => probe.category === 'patrol-radius-zero-runtime');
  assert.equal(patrol.target.patrolNodes.length, 5);
  assert.deepEqual(patrol.target.w027.staticOutlierSerials, [2, 3, 4, 5]);
  assert.ok(
    patrol.target.patrolNodes.some((node) => (
      Math.abs(node.staticTerrainMinusTableZ) > 10
    )),
  );
});

test('归因分类保持规则保留、运行态共形与原版语义未决三分法', async () => {
  const plan = await getPlan();
  const land = plan.find((probe) => probe.category === 'npc-sampled-land');
  const landResult = classifyProbe(land, {
    targetMob: land.target.runtimeExpected,
  });
  assert.equal(
    landResult.status,
    'runtime-branch-conforms-browser-frame-captured',
  );
  assert.equal(landResult.confirmedVisibleDefect, false);

  const radiusZero = plan.find((probe) => probe.category === 'npc-radius-zero');
  const radiusResult = classifyProbe(radiusZero, {
    targetMob: radiusZero.target.runtimeExpected,
  });
  assert.equal(
    radiusResult.status,
    'runtime-table-z-preserved-browser-frame-captured',
  );
  assert.equal(radiusResult.visualDefectStatus,
    'open-original-semantics-not-proven-by-frame');
  assert.equal(radiusResult.confirmedVisibleDefect, false);

  const bridge = plan.find((probe) => probe.category === 'source-elevation-bridge');
  const bridgeResult = classifyProbe(bridge, {});
  assert.equal(bridgeResult.status, 'rule-preserved-browser-frame-captured');
  assert.equal(bridgeResult.policyDisposition,
    'e77-bridge-source-transform-preserved');
  assert.equal(bridgeResult.confirmedVisibleDefect, false);
});

test('Markdown 与 report 汇总保留残余、截图哈希和零修改边界', () => {
  const probe = syntheticProbe();
  const report = buildRfW029Report({ probes: [probe] });
  assert.equal(report.schema, RF_W029_SCHEMA);
  assert.equal(report.summary.probes, 1);
  assert.equal(report.summary.browserPassed, 1);
  assert.equal(report.summary.confirmedVisibleDefects, 0);
  assert.equal(report.summary.heightPivotChangesAuthorized, 0);
  const markdown = renderRfW029Markdown(report);
  assert.match(markdown, /RF-W029/);
  assert.match(markdown, /synthetic-probe/);
  assert.match(markdown, new RegExp(probe.observed.screenshot.sha256));
  assert.match(markdown, /confirmed visible defects/);
  assert.match(markdown, /授权高度 \/ pivot 修改/);
  assert.match(markdown, /RF-W029-R05/);
});

test('只读回读实现 exact-set、PNG 尺寸和 SHA-256 门禁', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w029-'));
  const png = syntheticPng();
  const report = {
    schema: RF_W029_SCHEMA,
    summary: {
      probes: 1,
      browserPassed: 1,
      screenshots: 1,
      confirmedVisibleDefects: 0,
      heightPivotChangesAuthorized: 0,
    },
    probes: [{
      id: 'probe',
      observed: {
        screenshot: {
          path: 'probe.png',
          bytes: png.length,
          sha256: sha256(png),
        },
      },
    }],
  };
  const reportJson = `${JSON.stringify(report, null, 2)}\n`;
  const markdown = '# probe\n';
  const manifest = {
    schema: RF_W029_MANIFEST_SCHEMA,
    exactFileSet: ['manifest.json', 'probe.png', 'report.json', 'report.md'],
    files: [
      {
        path: 'report.json',
        bytes: Buffer.byteLength(reportJson),
        sha256: sha256(Buffer.from(reportJson)),
      },
      {
        path: 'report.md',
        bytes: Buffer.byteLength(markdown),
        sha256: sha256(Buffer.from(markdown)),
      },
      {
        path: 'probe.png',
        bytes: png.length,
        sha256: sha256(png),
      },
    ],
    summary: report.summary,
  };
  fs.writeFileSync(path.join(directory, 'report.json'), reportJson);
  fs.writeFileSync(path.join(directory, 'report.md'), markdown);
  fs.writeFileSync(path.join(directory, 'probe.png'), png);
  fs.writeFileSync(
    path.join(directory, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  assert.deepEqual(verifyArtifactDirectory(directory), []);

  fs.writeFileSync(path.join(directory, 'extra.txt'), 'unexpected');
  const extraMismatch = verifyArtifactDirectory(directory);
  assert.ok(
    extraMismatch.some((entry) => entry.code === 'exact-file-set-mismatch'),
  );
  fs.unlinkSync(path.join(directory, 'extra.txt'));

  fs.appendFileSync(path.join(directory, 'probe.png'), Buffer.from([0]));
  const hashMismatch = verifyArtifactDirectory(directory);
  assert.ok(
    hashMismatch.some((entry) => entry.code === 'file-bytes-mismatch'),
  );
  assert.ok(
    hashMismatch.some((entry) => entry.code === 'file-sha256-mismatch'),
  );
  fs.rmSync(directory, { recursive: true, force: true });
});
