import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W042_ASSERTION_NAMES,
  RF_W042_CLASSIC_EVIDENCE,
  RF_W042_CONTRACT_SCHEMA,
  RF_W042_CROSS_ZONE_ACCEPTANCE,
  RF_W042_HUD_DATASET_ATTRIBUTES,
  RF_W042_HUD_DATASET_KEYS,
  RF_W042_HUD_DESCRIPTOR_SCHEMA,
  RF_W042_MAIN_MAP_KIND,
  RF_W042_PRIOR_W041_GAME_APP_PIN,
  RF_W042_PROJECTION_KIND,
  RF_W042_REQUIRED_SOURCE_MARKERS,
  RF_W042_RESIDUAL_REGISTER_SCHEMA,
  RF_W042_RESIDUAL_SPECS,
  RF_W042_THREE_STARTER_VILLAGES,
  assertRfW042ContractInvariants,
  assertRfW042HudDescriptor,
  assertRfW042ResidualRegisterInvariants,
  buildRfW042Contract,
  buildRfW042ResidualRegister,
  classicDirectionFrame,
  classicLocationInsideRadius,
  inspectRfW042SourceWiring,
  resolveZoneMapPointerTelemetry,
  stableJson,
} from '../public/rf-w042-zone-map-hud-contract.js';
import {
  resolveZoneEntryAnnouncement,
  resolveZoneMapArrow,
} from '../public/zone-map-ux.js';
import {
  RF_W042_MANIFEST_SCHEMA,
  RF_W042_VERIFIER_ARTIFACT_NAMES,
  createRfW042Bundle,
  inspectRfW042OutputDirectory,
  parseRfW042VerifierArgs,
  runRfW042OutputMutationChecks,
  runRfW042VerifierCli,
  verifyRfW042BundleIntegrity,
  verifyRfW042OutputDirectory,
  writeRfW042Artifacts,
} from '../scripts/verify-rf-w042-zone-map-hud.mjs';
import {
  RF_W042_QA_SCHEMA,
  parseRfW042QaArgs,
  runRfW042LiveAudit,
  runRfW042QaCli,
} from '../scripts/qa-rf-w042-zone-map-hud.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const liveGameAppPath = path.join(
  webRoot,
  'public',
  'game-app.js',
);
const temporaryRoots = [];

const WIRED_GAME_APP_FIXTURE = [
  "import {",
  '  resolveZoneMapPointerTelemetry,',
  "} from './rf-w042-zone-map-hud-contract.js';",
  'function drawZoneMapFixture(canvas, pointer) {',
  '  canvas.dataset.mapKind = pointer.mapKind;',
  '  canvas.dataset.zoneId = pointer.zoneId;',
  '  canvas.dataset.zoneMapGeneration = String(pointer.generation);',
  '  canvas.dataset.pointerProjection = pointer.projectionKind;',
  '  canvas.dataset.pointerX = String(pointer.point.x);',
  '  canvas.dataset.pointerY = String(pointer.point.y);',
  '  canvas.dataset.pointerWorldX = String(pointer.world.x);',
  '  canvas.dataset.pointerWorldY = String(pointer.world.y);',
  '  canvas.dataset.pointerRotation = String(pointer.rotation);',
  '  canvas.dataset.pointerState = pointer.state;',
  '  canvas.dataset.pointerRotationSource = pointer.rotationSource;',
  '}',
  'function cleanupGameFixture(canvas) {',
  '  delete canvas.dataset.mapKind;',
  '  delete canvas.dataset.zoneId;',
  '  delete canvas.dataset.zoneMapGeneration;',
  '  delete canvas.dataset.pointerProjection;',
  '  delete canvas.dataset.pointerX;',
  '  delete canvas.dataset.pointerY;',
  '  delete canvas.dataset.pointerWorldX;',
  '  delete canvas.dataset.pointerWorldY;',
  '  delete canvas.dataset.pointerRotation;',
  '  delete canvas.dataset.pointerState;',
  '  delete canvas.dataset.pointerRotationSource;',
  '}',
  '',
].join('\n');

after(() => {
  for (const root of temporaryRoots) {
    const resolvedRoot = path.resolve(root);
    const resolvedTmp = path.resolve(os.tmpdir());
    if (
      resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
      && path.basename(resolvedRoot).startsWith('gayax-rf-w042-test-')
    ) {
      fs.rmSync(resolvedRoot, { recursive: true, force: true });
    }
  }
});

function makeTempDirectory(prefix = 'cli') {
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), `gayax-rf-w042-test-${prefix}-`),
  );
  temporaryRoots.push(root);
  return root;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function close(actual, expected, tolerance = 1e-9) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} should be within ${tolerance} of ${expected}`,
  );
}

function makeFixtureBundle() {
  return createRfW042Bundle({
    sourceOverrides: new Map([
      ['gayax-web/public/game-app.js', WIRED_GAME_APP_FIXTURE],
    ]),
  });
}

test('RF-W042 合同冻结经典证据、三村、跨区与六项开放残余', () => {
  const contract = buildRfW042Contract();
  const residuals = buildRfW042ResidualRegister();
  assert.equal(assertRfW042ContractInvariants(contract), true);
  assert.equal(assertRfW042ResidualRegisterInvariants(residuals), true);
  assert.equal(contract.schema, RF_W042_CONTRACT_SCHEMA);
  assert.equal(contract.workItem, 'RF-W042');
  assert.equal(contract.issue, '#128');
  assert.equal(contract.issueNumber, 128);
  assert.equal(contract.round, 124);
  assert.equal(contract.scope.mainMapOnly, true);
  assert.equal(contract.scope.playerMapSurface, '#zoneMapCard #zoneMapCanvas');
  assert.equal(contract.scope.classicHudAssetsWired, false);
  assert.equal(contract.scope.classicRegionRoutingWired, false);
  assert.equal(contract.scope.locationTriggerWired, false);
  assert.equal(contract.scope.useMinimapExtWired, false);
  assert.equal(contract.scope.liveMinDirectionPixelsClosed, false);
  assert.equal(contract.scope.originalParityClaim, false);
  assert.deepEqual(
    contract.modernRuntime.datasetKeys,
    RF_W042_HUD_DATASET_KEYS,
  );
  assert.deepEqual(
    contract.modernRuntime.datasetAttributes,
    RF_W042_HUD_DATASET_ATTRIBUTES,
  );
  assert.equal(contract.modernRuntime.mapKind, RF_W042_MAIN_MAP_KIND);
  assert.equal(
    contract.modernRuntime.projectionKind,
    RF_W042_PROJECTION_KIND,
  );
  assert.deepEqual(
    contract.starterVillages.map((village) => [
      village.zoneId,
      village.placeName,
      village.spawn.x,
      village.spawn.y,
    ]),
    [
      ['199', '图本萨', 1038, 13036],
      ['299', '维奥瓦', 18612, 8133],
      ['399', '兰蒂', 3830, 1375],
    ],
  );
  assert.equal(
    contract.starterVillages.map((village) => village.zoneId).join(','),
    RF_W042_THREE_STARTER_VILLAGES.map((village) => village.zoneId).join(','),
  );
  assert.equal(contract.crossZoneAcceptance.toZoneId, '321');
  assert.equal(contract.crossZoneAcceptance.baseMapLayers, 0);
  assert.equal(contract.crossZoneAcceptance.hasTerrainFallback, true);
  assert.equal(
    contract.crossZoneAcceptance.ariaLabel,
    '当前区域主地图：水牢。区域地形图。',
  );
  assert.deepEqual(contract.classicEvidence.evidenceIds, [
    'E123',
    'E126',
    'E127',
    'E129',
  ]);
  assert.deepEqual(
    contract.classicEvidence.hudGeometry.mainMapSize,
    [512, 512],
  );
  assert.deepEqual(
    contract.classicEvidence.hudGeometry.mapFrameSize,
    [540, 540],
  );
  assert.deepEqual(
    contract.classicEvidence.hudGeometry.minimapSize,
    [141, 146],
  );
  assert.deepEqual(
    contract.classicEvidence.hudGeometry.directionAtlasSize,
    [480, 20],
  );
  assert.deepEqual(
    contract.classicEvidence.regionRouting.priorityOrder,
    ['ge', 'noImageBand', 'ep', 'el', 'es', 'fr'],
  );
  assert.equal(contract.classicEvidence.regionRouting.openIntervals, true);
  assert.equal(contract.classicEvidence.locationTrigger.recordCount, 47);
  assert.equal(contract.classicEvidence.announcement.messageId, 26);
  assert.equal(contract.classicEvidence.announcement.template, '进入%s地区。');
  assert.deepEqual(contract.classicEvidence.minimap.childIds, [1, 2, 3, 4]);
  assert.equal(contract.classicEvidence.minimap.hasId0Sentinel, false);
  assert.equal(residuals.schema, RF_W042_RESIDUAL_REGISTER_SCHEMA);
  assert.equal(residuals.residuals.length, 6);
  assert.deepEqual(
    residuals.residuals.map((entry) => entry.id),
    [
      'RF-W042-R01',
      'RF-W042-R02',
      'RF-W042-R03',
      'RF-W042-R04',
      'RF-W042-R05',
      'RF-W042-R06',
    ],
  );
  assert.equal(residuals.residuals.every((entry) => entry.status === 'open'), true);
  assert.equal(
    contract.coordination.priorW041GameAppPin.sha256,
    RF_W042_PRIOR_W041_GAME_APP_PIN.sha256,
  );
  assert.deepEqual(
    buildRfW042Contract(),
    structuredClone(contract),
  );
  assert.equal(
    stableJson(buildRfW042ResidualRegister()),
    stableJson(buildRfW042ResidualRegister()),
  );

  const forgedContract = structuredClone(contract);
  forgedContract.scope.worldMapDrawerUsedAsMainMap = true;
  assert.throws(
    () => assertRfW042ContractInvariants(forgedContract),
    /main-map-scope-violation/,
  );
  const forgedEvidence = structuredClone(contract);
  forgedEvidence.classicEvidence.regionRouting.priorityOrder.reverse();
  assert.throws(
    () => assertRfW042ContractInvariants(forgedEvidence),
    /classic-region-routing-mismatch/,
  );
  const forgedResiduals = structuredClone(residuals);
  forgedResiduals.residuals[5].status = 'closed';
  assert.throws(
    () => assertRfW042ResidualRegisterInvariants(forgedResiduals),
    /residual-register-content-mismatch|residual-promoted-closed/,
  );
});

test('RF-W042 Direction 量化、location 严格半径边界与地图矩形口径', () => {
  const fixtures = [
    [0, 0],
    [1, 0],
    [14, 0],
    [15, 1],
    [29, 1],
    [30, 2],
    [344, 22],
    [345, 23],
    [359, 23],
    [360, 0],
    [374, 0],
    [375, 25],
    [719, 47],
    [720, 48],
    [2147483648, 143165584],
    [4294967295, 286331167],
    [-1, 286331167],
  ];
  for (const [input, expected] of fixtures) {
    assert.equal(classicDirectionFrame(input), expected, `angle ${input}`);
  }
  assert.equal(classicDirectionFrame(null), 0);
  assert.equal(classicDirectionFrame(undefined), null);
  assert.equal(classicDirectionFrame(Number.NaN), null);
  assert.equal(classicDirectionFrame(Number.POSITIVE_INFINITY), null);
  assert.equal(
    RF_W042_CLASSIC_EVIDENCE.direction.quantizerFormula,
    'frame = floor((rawAngle >>> 0) * f32(1/15)); frame = (frame == 24) ? 0 : frame',
  );

  assert.equal(classicLocationInsideRadius(0, 0), false);
  assert.equal(classicLocationInsideRadius(-1, 0), false);
  assert.equal(classicLocationInsideRadius(0, 200), true);
  assert.equal(classicLocationInsideRadius(19999, 200), true);
  assert.equal(classicLocationInsideRadius(20000, 200), false);
  assert.equal(classicLocationInsideRadius(20000.001, 200), false);
  assert.equal(classicLocationInsideRadius(Number.NaN, 200), false);
  assert.equal(classicLocationInsideRadius(20, Number.NaN), false);
  assert.equal(
    RF_W042_CLASSIC_EVIDENCE.locationTrigger.radiusRule,
    'nearestDistance < radius * 100',
  );
  assert.equal(
    RF_W042_CLASSIC_EVIDENCE.locationTrigger.boundaryInclusive,
    false,
  );
  assert.equal(
    RF_W042_CLASSIC_EVIDENCE.locationTrigger.nearestTiePolicy,
    'strictly smaller squared distance replaces',
  );
  assert.equal(
    RF_W042_CLASSIC_EVIDENCE.locationTrigger.zoneCoordinateRule,
    'floor((coord + 10000000) * 0.0001)',
  );
  assert.equal(
    RF_W042_CLASSIC_EVIDENCE.locationTrigger.zoneRectangleRule,
    'half-open [xMin,xMin+width) x [yMin,yMin+height)',
  );
  const zoneCoordinate = (value) => Math.floor((value + 10_000_000) * 0.0001);
  assert.equal(zoneCoordinate(-10_000_000), 0);
  assert.equal(zoneCoordinate(-9_990_000), 1);
  assert.equal(zoneCoordinate(-9_989_999.999), 1);
  for (const zoneId of [107, 120, 121, 131, 122, 221, 222, 321, 322, 420, 520]) {
    assert.ok(
      RF_W042_CLASSIC_EVIDENCE.locationTrigger.bit0SetZoneIds.includes(zoneId),
    );
  }
  for (const zoneId of [120, 121, 122, 221, 222, 321, 322]) {
    assert.ok(
      RF_W042_CLASSIC_EVIDENCE.locationTrigger.directNameWhitelist
        .includes(zoneId),
    );
  }
  assert.equal(
    RF_W042_CLASSIC_EVIDENCE.locationTrigger
      .bit0WhitelistSuppressesResolverAndAnnouncement,
    true,
  );
});

test('RF-W042 三村 Y-down 投影、初始 frame0、移动与停止保持遥测', () => {
  for (const village of RF_W042_THREE_STARTER_VILLAGES) {
    const scale = Math.min(
      (264 - 14) / village.worldSize.width,
      (148 - 14) / village.worldSize.height,
    );
    const drawWidth = village.worldSize.width * scale;
    const drawHeight = village.worldSize.height * scale;
    const originX = (264 - drawWidth) / 2;
    const originY = (148 - drawHeight) / 2;
    const expectedPoint = {
      x: originX + (village.spawn.x / village.worldSize.width) * drawWidth,
      y: originY + (village.spawn.y / village.worldSize.height) * drawHeight,
    };
    assert.ok(expectedPoint.y > originY);
    assert.ok(expectedPoint.y < originY + drawHeight);
    const initial = resolveZoneMapPointerTelemetry({
      zoneId: village.zoneId,
      generation: 1,
      actor: {
        x: village.spawn.x,
        y: village.spawn.y,
        rx: village.spawn.x,
        ry: village.spawn.y,
        dirX: 0,
        dirY: 0,
        isMoving: false,
      },
      point: expectedPoint,
      fallbackRotation: 0,
    });
    assert.equal(initial.mapKind, RF_W042_MAIN_MAP_KIND);
    assert.equal(initial.projectionKind, RF_W042_PROJECTION_KIND);
    assert.deepEqual(initial.world, village.spawn);
    close(initial.point.x, expectedPoint.x, 1e-12);
    close(initial.point.y, expectedPoint.y, 1e-12);
    assert.equal(initial.state, 'stationary');
    assert.equal(initial.rotationSource, 'initial-frame0');
    assert.equal(initial.initialFrameZero, true);
    assert.equal(initial.rotation, 0);
    assert.equal(assertRfW042HudDescriptor(initial), true);

    const retained = resolveZoneMapPointerTelemetry({
      zoneId: village.zoneId,
      generation: 1,
      actor: {
        x: village.spawn.x,
        y: village.spawn.y,
        rx: village.spawn.x,
        ry: village.spawn.y,
        dirX: 1,
        dirY: 0,
        isMoving: false,
      },
      point: expectedPoint,
      fallbackRotation: Math.PI / 2,
    });
    assert.equal(retained.state, 'stationary');
    assert.equal(retained.rotationSource, 'retained-rotation');
    close(retained.rotation, Math.PI / 2);
    assert.deepEqual(retained.point, initial.point);
  }

  const directionCases = [
    [{ dirX: 0, dirY: 1 }, Math.PI],
    [{ dirX: 1, dirY: 0 }, Math.PI / 2],
    [{ dirX: 0, dirY: -1 }, 0],
    [{ dirX: -1, dirY: 0 }, -Math.PI / 2],
    [{ dirX: 1, dirY: 1 }, 3 * Math.PI / 4],
  ];
  for (const [direction, expectedRotation] of directionCases) {
    const arrow = resolveZoneMapArrow({ ...direction, moving: true });
    const descriptor = resolveZoneMapPointerTelemetry({
      zoneId: '399',
      generation: 2,
      actor: {
        x: 3831.25,
        y: 1380.75,
        rx: 3831.25,
        ry: 1380.75,
        ...direction,
        isMoving: true,
      },
      point: { x: 54.89, y: 28.76 },
    });
    assert.equal(descriptor.state, 'moving');
    assert.equal(descriptor.rotationSource, 'motion');
    assert.equal(descriptor.hasDirection, true);
    assert.equal(descriptor.isMoving, true);
    close(descriptor.rotation, expectedRotation, 1e-12);
    assert.equal(descriptor.rotation, arrow.rotation);
  }

  assert.throws(
    () => resolveZoneMapPointerTelemetry({
      zoneId: '',
      generation: 1,
      actor: { x: 0, y: 0 },
      point: { x: 0, y: 0 },
    }),
    /zone-id-required/,
  );
  assert.throws(
    () => assertRfW042HudDescriptor({
      schema: RF_W042_HUD_DESCRIPTOR_SCHEMA,
      mapKind: 'utility-drawer',
      projectionKind: RF_W042_PROJECTION_KIND,
      zoneId: '399',
      generation: 1,
      world: { x: 0, y: 0 },
      point: { x: 0, y: 0 },
      rotation: 0,
      state: 'stationary',
      rotationSource: 'initial-frame0',
      hasDirection: false,
      isMoving: false,
    }),
    /hud-descriptor-must-be-main-map/,
  );
});

test('RF-W042 399→321 换图指针、唯一播报与重连 frame0 合同', () => {
  const cross = RF_W042_CROSS_ZONE_ACCEPTANCE;
  const scale = Math.min(250 / cross.worldSize.width, 134 / cross.worldSize.height);
  const layout = {
    originX: (264 - cross.worldSize.width * scale) / 2,
    originY: (148 - cross.worldSize.height * scale) / 2,
    drawWidth: cross.worldSize.width * scale,
    drawHeight: cross.worldSize.height * scale,
  };
  const point = {
    x: layout.originX + (cross.spawn.x / cross.worldSize.width) * layout.drawWidth,
    y: layout.originY + (cross.spawn.y / cross.worldSize.height) * layout.drawHeight,
  };
  const descriptor = resolveZoneMapPointerTelemetry({
    zoneId: cross.toZoneId,
    generation: 3,
    actor: {
      x: cross.spawn.x,
      y: cross.spawn.y,
      rx: cross.spawn.x,
      ry: cross.spawn.y,
      dirX: 0,
      dirY: 0,
      isMoving: false,
    },
    point,
    fallbackRotation: 0,
  });
  assert.equal(descriptor.zoneId, '321');
  assert.equal(descriptor.generation, 3);
  assert.equal(descriptor.state, 'stationary');
  assert.equal(descriptor.rotationSource, 'initial-frame0');
  assert.equal(descriptor.rotation, 0);
  assert.deepEqual(descriptor.world, { x: 4612, y: 1814 });
  close(descriptor.point.x, 188.6016, 1e-9);
  close(descriptor.point.y, 55.6152, 1e-9);
  assert.equal(cross.coverage, '0.000');
  assert.equal(cross.baseMapLayers, 0);
  assert.equal(cross.hasTerrainFallback, true);

  const payload = {
    world: {
      id: '321',
      name: '水牢',
      spawn: { ...cross.spawn },
    },
    travel: {
      node: { id: '321', name: '水牢' },
      entrySequence: 11,
    },
  };
  const first = resolveZoneEntryAnnouncement(payload, { mode: 'travel' });
  const second = resolveZoneEntryAnnouncement(payload, {
    mode: 'travel',
    previousKey: first.key,
  });
  assert.equal(first.text, '进入水牢地区。');
  assert.equal(first.shouldAnnounce, true);
  assert.equal(second.text, '进入水牢地区。');
  assert.equal(second.shouldAnnounce, false);
  assert.equal(second.duplicate, true);
  assert.equal(first.key, second.key);

  const reconnectScale = Math.min(250 / 20000, 134 / 10000);
  const reconnectLayout = {
    originX: (264 - 20000 * reconnectScale) / 2,
    originY: (148 - 10000 * reconnectScale) / 2,
    drawWidth: 20000 * reconnectScale,
    drawHeight: 10000 * reconnectScale,
  };
  const reconnectPoint = {
    x: reconnectLayout.originX + (3828 / 20000) * reconnectLayout.drawWidth,
    y: reconnectLayout.originY + (1392 / 10000) * reconnectLayout.drawHeight,
  };
  const reconnect = resolveZoneMapPointerTelemetry({
    zoneId: '399',
    generation: 9,
    actor: {
      x: 3828,
      y: 1392,
      rx: 3828,
      ry: 1392,
      dirX: 0,
      dirY: 0,
      isMoving: false,
    },
    point: reconnectPoint,
    fallbackRotation: 0,
  });
  assert.deepEqual(reconnect.world, { x: 3828, y: 1392 });
  assert.equal(reconnect.state, 'stationary');
  assert.equal(reconnect.rotationSource, 'initial-frame0');
  close(reconnect.point.x, 54.85, 1e-9);
  close(reconnect.point.y, 28.9, 1e-9);
});

test('RF-W042 runtime-wiring-is-present-and-source-bounded', () => {
  assert.equal(inspectRfW042SourceWiring(WIRED_GAME_APP_FIXTURE).wired, true);
  for (const [name, marker] of Object.entries(
    RF_W042_REQUIRED_SOURCE_MARKERS,
  )) {
    const mutated = WIRED_GAME_APP_FIXTURE.replaceAll(marker, '/* removed */');
    assert.notEqual(mutated, WIRED_GAME_APP_FIXTURE, `marker ${name}`);
    assert.equal(
      inspectRfW042SourceWiring(mutated).wired,
      false,
      `marker ${name} must be required`,
    );
  }
  const forbidden = inspectRfW042SourceWiring(
    `${WIRED_GAME_APP_FIXTURE}\nconst forge = 'MapFrame.png';\n`,
  );
  assert.equal(forbidden.checks.legacyHudAssetsAbsent, false);
  assert.deepEqual(forbidden.forbiddenRuntimeMarkersFound, ['MapFrame.png']);
  const drawer = inspectRfW042SourceWiring(
    `${WIRED_GAME_APP_FIXTURE}\nconst wrong = document.querySelector('#utilityDrawer').dataset.mapKind;\n`,
  );
  assert.equal(drawer.checks.worldDrawerNotUsedForTelemetry, false);

  const liveSource = fs.readFileSync(liveGameAppPath, 'utf8');
  const liveWiring = inspectRfW042SourceWiring(liveSource);
  assert.equal(
    liveWiring.wired,
    true,
    `TDD failure: game-app.js W042 wiring incomplete: ${Object.entries(
      liveWiring.checks,
    ).filter(([, passed]) => !passed).map(([name]) => name).join(', ')}`,
  );
});

test('RF-W042 QA/verifier 确定性 4 文件 exact-set、自排除与篡改闭合', () => {
  const bundle = makeFixtureBundle();
  const second = createRfW042Bundle({
    sourceOverrides: new Map(bundle.sourceBuffers),
    contract: structuredClone(bundle.contract),
    residualRegister: structuredClone(bundle.residualRegister),
  });
  assert.deepEqual(
    [...bundle.files.keys()].sort(),
    [...RF_W042_VERIFIER_ARTIFACT_NAMES].sort(),
  );
  for (const name of RF_W042_VERIFIER_ARTIFACT_NAMES) {
    assert.ok(bundle.files.get(name).equals(second.files.get(name)), name);
  }
  assert.equal(stableJson(bundle.manifest), stableJson(second.manifest));
  assert.equal(bundle.manifest.schema, RF_W042_MANIFEST_SCHEMA);
  assert.equal(
    bundle.manifest.assertions.length,
    RF_W042_ASSERTION_NAMES.length,
  );
  assert.equal(
    bundle.manifest.files.some((entry) => entry.path === 'manifest.json'),
    false,
  );
  assert.equal(
    bundle.files.get('manifest.json').toString('utf8').includes(
      sha256(bundle.files.get('manifest.json')),
    ),
    false,
  );
  for (const entry of bundle.manifest.files) {
    const buffer = bundle.files.get(entry.path);
    assert.equal(buffer.length, entry.bytes);
    assert.equal(sha256(buffer), entry.sha256);
    assert.ok(entry.lines > 0);
  }
  assert.equal(verifyRfW042BundleIntegrity(bundle).status, 'verified');
  const tamperedBundle = {
    ...bundle,
    files: new Map(bundle.files),
  };
  tamperedBundle.files.set(
    'report.md',
    Buffer.concat([bundle.files.get('report.md'), Buffer.from('\n')]),
  );
  assert.equal(verifyRfW042BundleIntegrity(tamperedBundle).status, 'failed');

  const root = makeTempDirectory('output');
  const directory = path.join(root, 'out');
  const written = writeRfW042Artifacts(directory, { bundle });
  assert.equal(written.status, 'verified');
  const inspection = inspectRfW042OutputDirectory(directory);
  assert.deepEqual(
    inspection.entries,
    [...RF_W042_VERIFIER_ARTIFACT_NAMES].sort(),
  );
  assert.equal(inspection.mismatches.length, 0);
  assert.equal(
    verifyRfW042OutputDirectory(directory, { bundle }).status,
    'verified',
  );

  const mutationMatrix = runRfW042OutputMutationChecks(bundle);
  assert.ok(
    ['all-detected', 'complete-with-platform-skips'].includes(
      mutationMatrix.status,
    ),
  );
  assert.ok(mutationMatrix.checks.length >= 7);
  for (const name of [
    'missing-entry',
    'extra-entry',
    'tampered-entry',
    'file-replaced-by-directory',
    'output-path-ordinary-file',
    'symlink-file',
  ]) {
    assert.ok(
      mutationMatrix.checks.some((entry) => entry.name === name),
      name,
    );
  }

  assert.deepEqual(parseRfW042VerifierArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW042VerifierArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW042VerifierArgs(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW042VerifierArgs(['--write']), /未知参数/);
  assert.throws(
    () => parseRfW042VerifierArgs(['--verify', '--help']),
    /一次/,
  );
  assert.deepEqual(parseRfW042QaArgs([]), { mode: 'audit' });
  assert.deepEqual(parseRfW042QaArgs(['--write']), { mode: 'write' });
  assert.deepEqual(parseRfW042QaArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW042QaArgs(['--json']), { mode: 'json' });
  assert.deepEqual(parseRfW042QaArgs(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW042QaArgs(['--bad']), /未知参数/);
  assert.throws(() => parseRfW042QaArgs(['--json', '--write']), /一次/);

  const audit = runRfW042LiveAudit({ bundle });
  assert.equal(audit.schema, RF_W042_QA_SCHEMA);
  assert.equal(audit.summary.assertionsPassed, RF_W042_ASSERTION_NAMES.length);
  assert.equal(audit.summary.residualCount, 6);
  assert.equal(audit.summary.starterVillageCount, 3);
  assert.equal(audit.browserRuntimeClaimedHere, false);

  const cliDir = path.join(makeTempDirectory('cli'), 'out');
  const jsonRun = runRfW042QaCli(['--json'], cliDir, { bundle });
  assert.equal(jsonRun.exitCode, 0, jsonRun.stderr);
  assert.equal(fs.existsSync(cliDir), false);
  assert.equal(JSON.parse(jsonRun.stdout).schema, RF_W042_QA_SCHEMA);

  const writeRun = runRfW042QaCli(['--write'], cliDir, { bundle });
  assert.equal(writeRun.exitCode, 0, writeRun.stderr);
  assert.match(writeRun.stdout, /write-readback-pass/);
  assert.match(writeRun.stdout, /assertions=17\/17/);
  assert.match(writeRun.stdout, /manifest\.sha256=[0-9a-f]{64}/);
  const verifyRun = runRfW042VerifierCli(['--verify'], cliDir, { bundle });
  assert.equal(verifyRun.exitCode, 0, verifyRun.stderr);
  assert.match(verifyRun.stdout, /readback-match/);
  assert.match(verifyRun.stdout, /mismatches=0/);
  const qaVerify = runRfW042QaCli(
    ['--verify'],
    cliDir,
    { verifierBundle: bundle },
  );
  assert.equal(qaVerify.exitCode, 0, qaVerify.stderr);
  assert.match(qaVerify.stdout, /readback-match/);
  const help = runRfW042VerifierCli(['--help'], cliDir, { bundle });
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /用法/);
  const qaHelp = runRfW042QaCli(['--help'], cliDir, { bundle });
  assert.equal(qaHelp.exitCode, 0);
  assert.match(qaHelp.stdout, /用法/);
  const unknown = runRfW042VerifierCli(['--write'], cliDir, { bundle });
  assert.equal(unknown.exitCode, 1);
  assert.match(unknown.stderr, /未知参数/);
  const qaUnknown = runRfW042QaCli(['--bad'], cliDir, { bundle });
  assert.equal(qaUnknown.exitCode, 1);
  assert.match(qaUnknown.stderr, /未知参数/);

  fs.rmSync(path.join(cliDir, 'report.md'));
  const missing = runRfW042VerifierCli(['--verify'], cliDir, { bundle });
  assert.equal(missing.exitCode, 1);
  assert.match(missing.stderr, /verify-failed/);
});
