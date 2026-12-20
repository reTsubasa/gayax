import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  BASE_MAP_RUNTIME_AUTHORITY_SCHEMA,
  clientMapSummary,
  getClientMapOverview,
} from '../src/client-map.js';
import {
  RF_W073_ARTIFACT_NAMES,
  RF_W073_GENERATED_AT,
  buildRfW073HttpComparison,
  buildRfW073QaArtifacts,
  loadRfW073HttpBaseline,
  validateRfW073Comparison,
  verifyRfW073Directory,
  writeRfW073ArtifactsAtomically,
} from '../src/rf-w073-zone-selector-runtime-authority-qa.js';
import {
  ACTIVE_ZONE_IDS,
  CLIENT_ZONE_SELECTOR_AUTHORITY_SCHEMA,
  CLIENT_ZONE_SELECTOR_RULE,
  SPLIT_RESOLVER_AUTHORITY_SCHEMA,
  getClientZoneSelectorAuthority,
  getSplitResolverAuthority,
  getZoneAnomalyAuthority,
  getZoneAuthorityModel,
  parseClientZoneSelectors,
  resolveClientSelectorZoneId,
  resolveClientSelectorZoneIdFromWorldPosition,
  resolveOriginalFullTableSplitZoneId,
  resolveServerSplitZoneId,
} from '../src/map-zone-authority.js';
import { referenceOverview } from '../src/reference.js';
import { createApplication } from '../src/server.js';
import { WORLDS } from '../src/worlds.js';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const zonesTextPath = path.join(
  webRoot,
  'imports',
  'gayax-client',
  'lang',
  '936',
  'zones.txt',
);

const EXPECTED_499_IDS = Object.freeze([
  '400',
  '401',
  '402',
  '403',
  '404',
  '405',
  '406',
  '407',
  '408',
  '409',
  '410',
]);

async function request(baseUrl, route, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const rawBytes = Buffer.from(text, 'utf8');
  return {
    status: response.status,
    data: text ? JSON.parse(text) : null,
    rawBytes,
  };
}

test('RF-W073 客户端选择器权威固定原始字节、规则、资格与 17 区异常集', () => {
  const source = fs.readFileSync(zonesTextPath);
  const sourceSha256 = createHash('sha256').update(source).digest('hex');
  assert.equal(source.length, 2_090);
  assert.equal(
    sourceSha256,
    '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  );

  const authority = getClientZoneSelectorAuthority();
  assert.equal(authority.schemaId, CLIENT_ZONE_SELECTOR_AUTHORITY_SCHEMA);
  assert.equal(authority.workItem, 'RF-W073');
  assert.equal(authority.sourceBytes, 2_090);
  assert.equal(authority.sourceSha256, sourceSha256);
  assert.deepEqual(authority.rule, CLIENT_ZONE_SELECTOR_RULE);
  assert.deepEqual(authority.rule, {
    coordinateSpace: 'integer-client-chunk-cell',
    worldUnitsPerChunk: 500,
    chunkGridOrigin: 1000,
    worldToChunkMapping: 'floor(worldCoordinate / 500) + 1000',
    flagGate: '(runtimeFlags & 2) !== 0',
    rectangleConvention: 'half-open-integer-rectangle',
    precedence: 'zones.txt-file-order-first-match',
    outsideResult: 0,
  });
  assert.deepEqual(authority.authorityPolicy, {
    rawDeclaredRect: {
      role: 'client-selector-static-table-authority',
      authoritativeForRawTableAlgorithm: true,
      runtimeClaim: false,
      evidenceIds: ['E140', 'E183'],
    },
    mappedZoneDataRect: {
      role: 'diagnostic-coordinate-projection-only',
      authoritativeForClientSelector: false,
      runtimeClaim: false,
      reason:
        'ZoneData 投影矩形用于解释 499/599 等偏移；E183-R03 尚未取得原版运行态 chunk 映射证据，不得用它替换 zones.txt 声明矩形。',
    },
    runtimeMapping: {
      status: 'open-needs-original-runtime-evidence',
      residualId: 'E183-R03',
    },
  });
  assert.deepEqual(authority.summary, {
    recordCount: 49,
    selectorEligibleCount: 36,
    selectorIneligibleCount: 13,
    ineligibleZoneIds: [
      107, 120, 121, 131, 122, 220, 221, 222, 320, 321, 322, 420, 520,
    ],
    rawRectMatchesMappedCount: 30,
    rawRectDiffersFromMappedCount: 17,
    rawRectWithoutZoneDataCount: 2,
    anomalyRowCount: 18,
    activeAnomalyRowCount: 16,
    activeAnomalyZoneIds: [
      120, 121, 122, 131, 199, 220, 221, 222, 299,
      320, 321, 322, 399, 499, 520, 599,
    ],
    sharedRectCollisionCount: 4,
    unreachableEligibleZoneIds: [199, 299, 399, 499],
  });
  assert.deepEqual(authority.sharedRectCollisions, [
    { rect: '990,1090,10,10', zoneIds: [100, 199] },
    { rect: '992,1011,10,10', zoneIds: [200, 299] },
    { rect: '1050,1050,10,10', zoneIds: [300, 399] },
    { rect: '1020,1040,10,10', zoneIds: [400, 499] },
  ]);
  assert.equal(authority.rows.length, 49);
  assert.equal(
    parseClientZoneSelectors().every(
      (record) => record.zeroArea === (record.width === 0 || record.height === 0),
    ),
    true,
  );
  const anomalyAuthority = getZoneAnomalyAuthority();
  assert.equal(
    anomalyAuthority.selectorAuthority.authorityPolicy.rawDeclaredRect
      .authoritativeForRawTableAlgorithm,
    true,
  );
  assert.equal(
    anomalyAuthority.selectorAuthority.authorityPolicy.mappedZoneDataRect
      .authoritativeForClientSelector,
    false,
  );
  assert.equal(
    anomalyAuthority.selectorAuthority.zone599Evidence.yShiftChunks,
    10,
  );
});

test('RF-W073 499/599 保留 raw 声明事实并把 ZoneData 投影限定为诊断证据', () => {
  const authority = getClientZoneSelectorAuthority();
  assert.deepEqual(authority.zone499Evidence, {
    rawDeclaredRect: {
      xMin: 1020,
      yMin: 1040,
      xMaxExclusive: 1030,
      yMaxExclusive: 1050,
      width: 10,
      height: 10,
      zeroArea: false,
    },
    mappedZoneDataRect: {
      xMin: 1000,
      yMin: 1026,
      xMaxExclusive: 1050,
      yMaxExclusive: 1070,
      width: 50,
      height: 44,
    },
    rawDeclaredRegionCounts: { 400: 100 },
    mappedRegionIntegerCounts: {
      0: 1100,
      400: 100,
      401: 100,
      402: 100,
      403: 100,
      404: 100,
      405: 100,
      406: 100,
      407: 100,
      408: 100,
      409: 100,
      410: 100,
    },
    ownRawRectHitCount: 0,
    shadowedByEarlierZoneId: 400,
    mappedRectAuthoritativeForSelector: false,
  });
  assert.deepEqual(authority.zone599Evidence, {
    rawDeclaredRect: {
      xMin: 960,
      yMin: 1006,
      xMaxExclusive: 980,
      yMaxExclusive: 1026,
      width: 20,
      height: 20,
      zeroArea: false,
    },
    mappedZoneDataRect: {
      xMin: 960,
      yMin: 996,
      xMaxExclusive: 980,
      yMaxExclusive: 1016,
      width: 20,
      height: 20,
    },
    rawDeclaredRegionCounts: { 500: 100, 501: 100, 599: 200 },
    mappedRegionIntegerCounts: {
      500: 100,
      501: 100,
      502: 100,
      503: 100,
    },
    rawDeclaredTarget599Wins: 200,
    mappedRegionTarget599Wins: 0,
    yShiftChunks: 10,
    mappedRectAuthoritativeForSelector: false,
  });
  assert.equal(authority.zone599Evidence.rawDeclaredTarget599Wins, 200);
  assert.equal(authority.zone599Evidence.mappedRegionTarget599Wins, 0);

  const records = parseClientZoneSelectors();
  assert.equal(resolveClientSelectorZoneId(records, 1025, 1045), 400);
  assert.equal(resolveClientSelectorZoneId(records, 1020, 1050), 410);
  assert.equal(resolveClientSelectorZoneId(records, 970, 1016), 599);
  assert.equal(resolveClientSelectorZoneId(records, 970, 1020), 599);
  assert.equal(resolveClientSelectorZoneId(records, 0, 0), 0);
  assert.equal(resolveClientSelectorZoneIdFromWorldPosition(12_500, 24_000), 400);
  assert.equal(resolveClientSelectorZoneIdFromWorldPosition(10_000, 25_000), 410);
  assert.equal(resolveClientSelectorZoneIdFromWorldPosition(12_500, 27_500), 410);
  assert.equal(
    resolveClientSelectorZoneIdFromWorldPosition(-3106.775, 45_837.602),
    100,
  );
  assert.equal(resolveClientSelectorZoneIdFromWorldPosition(Number.NaN, 0), 0);
});

test('RF-W073 split 双账本固定 47 中心 4/43 与 25/18 分解且不静默改 active17', () => {
  const authority = getSplitResolverAuthority();
  assert.equal(authority.schemaId, SPLIT_RESOLVER_AUTHORITY_SCHEMA);
  assert.equal(authority.workItem, 'RF-W073');
  assert.deepEqual(authority.policy, {
    webDefault: {
      resolver: 'active17-split-resolver',
      mode: 'active17-only',
      currentBaseline: true,
      openResidualIds: ['E140-R07', 'E183-R01', 'E183-R02'],
    },
    originalFullTable: {
      resolver: 'resolveOriginalFullTableSplitZoneId',
      mode: 'original-static-full-table',
      runtimeClaim: false,
      evidenceIds: ['E137', 'E140', 'E183'],
    },
  });
  assert.deepEqual(authority.summary, {
    comparableZoneCount: 47,
    parityCount: 4,
    divergenceCount: 43,
    fallbackToParentCount: 25,
    activeCandidateRerouteCount: 18,
    parityZoneIds: [122, 322, 410, 420],
    fallbackToParentZoneIds: [
      100, 102, 103, 104, 199, 201, 301, 302, 304, 399,
      400, 401, 402, 403, 404, 405, 406, 407, 408, 409,
      499, 500, 502, 503, 599,
    ],
    activeCandidateRerouteZoneIds: [
      101, 120, 121, 131, 200, 202, 203, 204, 220, 221,
      222, 299, 300, 303, 320, 321, 501, 520,
    ],
  });
  assert.equal(authority.rows.length, 47);
  assert.equal(
    authority.rows.filter((row) => row.originalWinnerIsActive17).length,
    4,
  );
  assert.deepEqual(
    authority.probes.map((probe) => [
      probe.id,
      probe.clientSelectorResult,
      probe.originalFullTableResult,
      probe.webActive17Result,
      probe.parity,
    ]),
    [
      ['499-raw-center', 400, 400, 499, false],
      ['410-420-shared-center', 410, 410, 410, true],
      ['499-min-boundary', 410, 400, 410, false],
      ['499-left-boundary', 410, 403, 410, false],
      ['499-max-boundary', 0, 410, 410, true],
      ['499-outside-left-in-403', 403, 403, 499, false],
      ['499-outside-parent', 0, 499, 499, true],
      ['499-right-edge-in-407', 0, 407, 410, false],
    ],
  );
  assert.deepEqual(authority.probeSemantics, {
    legacyProductField: 'overlays.zone420.shadowRecord.split499CenterResult',
    legacyProbeId: '410-420-shared-center',
    legacyProbeWorld: { x: 12_500, y: 27_500 },
    raw499CenterProbeId: '499-raw-center',
    raw499CenterWorld: { x: 12_500, y: 24_000 },
    warning:
      'legacy split499CenterResult 描述的是 410/420 共框中心，不是原始 Zone 499 中心；不得据此宣称 499 全边界与 active17 或原版一致。',
  });

  assert.equal(resolveServerSplitZoneId(499, 12_500, 24_000), 499);
  assert.equal(resolveOriginalFullTableSplitZoneId(499, 12_500, 24_000), 400);
  assert.equal(resolveServerSplitZoneId(499, 12_500, 27_500), 410);
  assert.equal(resolveOriginalFullTableSplitZoneId(499, 12_500, 27_500), 410);
  assert.equal(resolveServerSplitZoneId(499, 10_000, 25_000), 410);
  assert.equal(resolveOriginalFullTableSplitZoneId(499, 10_000, 25_000), 400);
  assert.equal(resolveServerSplitZoneId(499, -1, 13_000), 499);
  assert.equal(resolveOriginalFullTableSplitZoneId(499, -1, 13_000), 499);
  assert.equal(resolveOriginalFullTableSplitZoneId(499, Number.NaN, 0), 499);
});

test('RF-W073 499 运行态权威与 canonical 11 层对齐而不抹除历史 provenance', () => {
  const summary = clientMapSummary('499');
  assert.ok(summary);
  assert.equal(summary.baseMapLayers.length, 10);
  assert.equal(summary.baseMapRenderAuthority.rendererActivated, false);
  assert.equal(
    summary.baseMapRenderAuthority.activationState,
    'deferred-renderer-cutover',
  );
  assert.equal(summary.baseMapRuntime.layers.length, 11);
  assert.equal(summary.baseMapRuntime.rendererActivated, true);
  assert.equal(summary.baseMapRuntime.composition, 'canonical');
  assert.equal(
    summary.baseMapRuntime.activationState,
    'canonical-runtime-active',
  );
  assert.deepEqual(
    summary.baseMapRuntime.layers.map((layer) => layer.sourceZoneId),
    EXPECTED_499_IDS,
  );

  assert.equal(
    summary.baseMapRuntimeAuthority.schema,
    BASE_MAP_RUNTIME_AUTHORITY_SCHEMA,
  );
  assert.equal(summary.baseMapRuntimeAuthority.workItem, 'RF-W073');
  assert.equal(summary.baseMapRuntimeAuthority.authoritativeForRuntime, true);
  assert.equal(summary.baseMapRuntimeAuthority.runtimeTruthField, 'baseMapRuntime');
  assert.equal(
    summary.baseMapRuntimeAuthority.legacyHistoricalField,
    'baseMapRenderAuthority',
  );
  assert.equal(summary.baseMapRuntimeAuthority.sourceField, 'canonicalBaseMapLayers');
  assert.equal(summary.baseMapRuntimeAuthority.composition, 'canonical');
  assert.equal(
    summary.baseMapRuntimeAuthority.activationState,
    'canonical-runtime-active',
  );
  assert.equal(summary.baseMapRuntimeAuthority.rendererActivated, true);
  assert.equal(summary.baseMapRuntimeAuthority.layerCount, 11);
  assert.deepEqual(
    summary.baseMapRuntimeAuthority.layerSourceZoneIds,
    EXPECTED_499_IDS,
  );
  assert.equal(summary.baseMapRuntimeAuthority.coverage.coverageRatio, 0.5);
  assert.equal(
    summary.baseMapRuntimeAuthority.compositionPolicy,
    'web-combined-parent-composition-policy',
  );
  assert.equal(
    summary.baseMapRuntimeAuthority.originalParentGroupProof,
    false,
  );
  assert.deepEqual(summary.baseMapRuntimeAuthority.historicalProvenance, {
    field: 'baseMapRenderAuthority',
    rawRendererLayerCount: 10,
    canonicalLayerCount: 11,
    rendererActivated: false,
    activationState: 'deferred-renderer-cutover',
    historicalOnly: true,
  });
  assert.deepEqual(summary.baseMapRuntimeAuthority.metadataMigration, {
    workItem: 'RF-W073',
    residualId: 'E140-R03',
    legacyResidualId: 'RF-W016-U03',
    status: 'runtime-authority-aligned',
    historicalFieldsPreserved: true,
    originalParentGroupProofStillOpen: true,
  });
  assert.deepEqual(summary.baseMapRuntimeAuthority.openResidualIds, [
    'E140-R01',
    'E140-R02',
    'E140-R05',
    'E183-R03',
    'E183-R10',
  ]);
  assert.equal(
    summary.baseMapTextureAuthority.historicalFields.authoritativeRuntimeField,
    'baseMapRuntimeAuthority',
  );
  assert.equal(
    summary.baseMapTextureAuthority.historicalFields.migrationWorkItem,
    'RF-W073',
  );

  const model = getZoneAuthorityModel();
  assert.equal(model.visual499.renderPlan.rendererActivated, false);
  assert.equal(
    model.visual499.renderPlan.activationState,
    'deferred-renderer-cutover',
  );
  assert.deepEqual(model.visual499.runtimeRenderPlan, {
    runtimeTruthField: 'baseMapRuntime',
    authoritativeRuntimeField: 'baseMapRuntimeAuthority',
    sourceField: 'canonicalBaseMapLayers',
    canonicalLayerCount: 11,
    layerCount: 11,
    rendererActivated: true,
    activationState: 'canonical-runtime-active',
    activationOwner: 'RF-W073',
    compositionPolicy: 'web-combined-parent-composition-policy',
    originalParentGroupProof: false,
    historicalRenderPlanField: 'renderPlan',
    historicalRenderPlanState: 'deferred-renderer-cutover',
    standalone410WorldPreserved: true,
    openResidualIds: [
      'E140-R01',
      'E140-R02',
      'E140-R05',
      'E183-R03',
      'E183-R10',
    ],
  });
  assert.deepEqual(
    model.unresolved.find((entry) => entry.id === 'RF-W016-U03'),
    {
      id: 'RF-W016-U03',
      status: 'deferred-renderer-cutover',
      scope: '499-canonical-visual-renderer',
      detail: '499 canonical 11 层权威已建模，runtime renderer 仍读取 raw 10 层，切至 E123。',
    },
  );
});

test('RF-W073 17 Active Zone 与 410 standalone/420 shadow 运行态保持不漂移', () => {
  const expectedLayers = new Map([
    [199, 5],
    [299, 5],
    [399, 5],
    [410, 1],
    [499, 11],
    [599, 4],
  ]);
  let presentCount = 0;
  for (const zoneId of ACTIVE_ZONE_IDS) {
    const summary = clientMapSummary(String(zoneId));
    if (!summary) {
      assert.equal([122, 322].includes(zoneId), true);
      continue;
    }
    presentCount += 1;
    const runtimeAuthority = summary.baseMapRuntimeAuthority;
    assert.ok(runtimeAuthority, `Zone ${zoneId} 缺 baseMapRuntimeAuthority`);
    assert.equal(runtimeAuthority.workItem, 'RF-W073');
    assert.equal(runtimeAuthority.authoritativeForRuntime, true);
    assert.equal(runtimeAuthority.zoneId, String(zoneId));
    assert.equal(runtimeAuthority.sourceField, summary.baseMapRuntime.sourceField);
    assert.equal(runtimeAuthority.composition, summary.baseMapRuntime.composition);
    assert.equal(
      runtimeAuthority.activationState,
      summary.baseMapRuntime.activationState,
    );
    assert.equal(
      runtimeAuthority.rendererActivated,
      summary.baseMapRuntime.rendererActivated,
    );
    assert.equal(runtimeAuthority.layerCount, summary.baseMapRuntime.layers.length);
    assert.deepEqual(
      runtimeAuthority.layerSourceZoneIds,
      summary.baseMapRuntime.layers.map((layer) => layer.sourceZoneId),
    );
    if (zoneId !== 499) {
      assert.deepEqual(
        runtimeAuthority.layerSourceZoneIds,
        summary.baseMapLayers.map((layer) => layer.sourceZoneId),
      );
    }
    if (expectedLayers.has(zoneId)) {
      assert.equal(
        runtimeAuthority.layerCount,
        expectedLayers.get(zoneId),
        `Zone ${zoneId} 运行态图层数漂移`,
      );
    }
  }
  assert.equal(presentCount, 15);

  const summary410 = clientMapSummary('410');
  assert.equal(summary410.baseMapRuntimeAuthority.composition, 'standalone');
  assert.equal(
    summary410.baseMapRuntimeAuthority.activationState,
    'playable-standalone',
  );
  assert.deepEqual(summary410.baseMapRuntimeAuthority.layerSourceZoneIds, ['410']);
  assert.equal(
    summary410.baseMapRuntimeAuthority.compositionPolicy,
    'standalone-runtime-composition-policy',
  );
  assert.equal(
    summary410.baseMapRuntimeAuthority.historicalProvenance.rendererActivated,
    true,
  );

  const overview = getClientMapOverview();
  assert.equal(overview.worldBaseMaps.length, 6);
  assert.equal(
    overview.worldBaseMaps.reduce((sum, world) => sum + world.layers.length, 0),
    30,
  );
  assert.equal(
    overview.canonicalWorldBaseMaps
      .find((world) => world.worldZoneId === '499')
      .layers.length,
    11,
  );
  assert.equal(overview.authority.selectorAuthority.summary.recordCount, 49);
  assert.equal(
    overview.authority.splitResolverAuthority.summary.comparableZoneCount,
    47,
  );

  const world499 = WORLDS.get('499');
  assert.equal(world499.clientMap.baseMapRuntimeAuthority.layerCount, 11);
  assert.deepEqual(
    world499.clientMap.baseMapRuntime.layers.map((layer) => layer.sourceZoneId),
    EXPECTED_499_IDS,
  );
  assert.equal(
    world499.clientMap.baseMapRenderAuthority.rendererActivated,
    false,
  );

  const reference = referenceOverview();
  assert.equal(reference.zoneAuthority.selectorAuthority.zone599Evidence.yShiftChunks, 10);
  assert.equal(
    reference.zoneAuthority.splitResolverAuthority.summary.fallbackToParentCount,
    25,
  );
  assert.equal(
    reference.zoneAuthority.visual499.runtimeRenderPlan.rendererActivated,
    true,
  );
});

test('RF-W073 权威模型只读副本隔离且 /api/client-map 暴露纠偏结果', async () => {
  const selectorFirst = getClientZoneSelectorAuthority();
  selectorFirst.rows.length = 0;
  selectorFirst.zone599Evidence.yShiftChunks = 0;
  assert.equal(getClientZoneSelectorAuthority().rows.length, 49);
  assert.equal(
    getClientZoneSelectorAuthority().zone599Evidence.yShiftChunks,
    10,
  );

  const splitFirst = getSplitResolverAuthority();
  splitFirst.rows.length = 0;
  assert.equal(getSplitResolverAuthority().rows.length, 47);

  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'w073_map_authority',
        displayName: 'W073 地图权威',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;

    const clientMap = await request(baseUrl, '/api/client-map', { token });
    assert.equal(clientMap.status, 200);
    assert.equal(
      clientMap.data.authority.selectorAuthority.sourceSha256,
      '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
    );
    assert.equal(
      clientMap.data.authority.selectorAuthority.zone499Evidence.ownRawRectHitCount,
      0,
    );
    assert.equal(
      clientMap.data.authority.selectorAuthority.zone599Evidence.yShiftChunks,
      10,
    );
    assert.equal(
      clientMap.data.authority.splitResolverAuthority.probeSemantics.raw499CenterWorld.x,
      12_500,
    );
    assert.equal(
      clientMap.data.authority.visual499.runtimeRenderPlan.layerCount,
      11,
    );
    assert.equal(
      clientMap.data.authority.visual499.runtimeRenderPlan.canonicalLayerCount,
      11,
    );
    assert.equal(
      clientMap.data.authority.visual499.runtimeRenderPlan.rendererActivated,
      true,
    );

    const worlds = await request(baseUrl, '/api/worlds', { token });
    assert.equal(worlds.status, 200);
    const world499 = worlds.data.worlds.find((world) => world.id === '499');
    assert.equal(world499.clientMap.baseMapRuntimeAuthority.layerCount, 11);
    assert.equal(
      world499.clientMap.baseMapRuntimeAuthority.activationState,
      'canonical-runtime-active',
    );
    assert.equal(
      world499.clientMap.baseMapRenderAuthority.rendererActivated,
      false,
    );

    const baseline = loadRfW073HttpBaseline().baseline;
    const comparison = buildRfW073HttpComparison({
      baseline,
      newClientMap: clientMap.data,
      newWorlds: worlds.data,
      newClientMapRawBytes: clientMap.rawBytes,
      newWorldsRawBytes: worlds.rawBytes,
    });
    assert.equal(validateRfW073Comparison(comparison), true);
    assert.equal(
      comparison.fieldComparison.clientMap.strippedNewCanonicalSha256,
      baseline.responses.clientMap.canonicalSha256,
    );
    assert.equal(
      comparison.fieldComparison.worlds.strippedNewCanonicalSha256,
      baseline.responses.worlds.canonicalSha256,
    );
    assert.equal(
      comparison.fieldComparison.worlds.perWorldClientMapParity.total,
      15,
    );
    assert.equal(
      comparison.fieldComparison.worlds.perWorldClientMapParity.matched,
      15,
    );
    assert.equal(
      comparison.fieldComparison.conclusion.active17BehaviorUnchanged,
      true,
    );
    assert.equal(
      comparison.fieldComparison.conclusion.onlyRuntimeAuthorityAndMetadataChanged,
      true,
    );

    const qa = buildRfW073QaArtifacts({
      generatedAt: RF_W073_GENERATED_AT,
      newClientMap: clientMap.data,
      newWorlds: worlds.data,
      newClientMapRawBytes: clientMap.rawBytes,
      newWorldsRawBytes: worlds.rawBytes,
      baseline,
    });
    assert.equal(qa.report.assertions.total, 12);
    assert.equal(qa.report.assertions.passed, 12);
    assert.equal(qa.report.assertions.failed, 0);
    assert.deepEqual(
      Object.keys(qa.buffers).sort(),
      [...RF_W073_ARTIFACT_NAMES].sort(),
    );

    const atomicRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w073-qa-'));
    const atomicTarget = path.join(atomicRoot, 'exact-set');
    try {
      const prior = buildRfW073QaArtifacts({
        generatedAt: '2026-12-20T00:00:01.000Z',
        newClientMap: clientMap.data,
        newWorlds: worlds.data,
        newClientMapRawBytes: clientMap.rawBytes,
        newWorldsRawBytes: worlds.rawBytes,
        baseline,
      });
      writeRfW073ArtifactsAtomically(atomicTarget, prior.buffers);
      const priorReport = fs.readFileSync(
        path.join(atomicTarget, 'report.json'),
      );
      assert.throws(
        () => writeRfW073ArtifactsAtomically(
          atomicTarget,
          qa.buffers,
          { failpoint: 'after-switch' },
        ),
        /injected-after-switch/u,
      );
      assert.equal(
        fs.readFileSync(path.join(atomicTarget, 'report.json')).equals(priorReport),
        true,
      );
      assert.deepEqual(verifyRfW073Directory(atomicTarget, prior.buffers), []);
    } finally {
      fs.rmSync(atomicRoot, { recursive: true, force: true });
    }
  } finally {
    await app.close();
  }
});
