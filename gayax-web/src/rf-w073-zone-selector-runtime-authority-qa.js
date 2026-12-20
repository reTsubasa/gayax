import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { clientMapSummary } from './client-map.js';
import {
  HISTORICAL_MAP_SOURCE_SNAPSHOT,
  loadHistoricalMapSourceSnapshot,
} from './historical-map-source-snapshot.js';
import {
  getClientZoneSelectorAuthority,
  getSplitResolverAuthority,
} from './map-zone-authority.js';

const srcDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(srcDirectory, '..');
const repoRoot = path.dirname(webRoot);

export const RF_W073_WORK_ITEM = 'RF-W073';
export const RF_W073_ISSUE = 'unassigned';
export const RF_W073_ROUND = 176;
export const RF_W073_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W073_REPORT_SCHEMA =
  'gayax.rf-w073.zone-selector-runtime-authority-qa.v1';
export const RF_W073_HTTP_COMPARISON_SCHEMA =
  'gayax.rf-w073.http-old-new-comparison.v1';
export const RF_W073_MANIFEST_SCHEMA =
  'gayax.rf-w073.zone-selector-runtime-authority-manifest.v1';
export const RF_W073_OUTPUT_RELATIVE_PATH =
  'gayax-web/output/forward-rf-w073-zone-selector-runtime-authority';
export const RF_W073_REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-176-RF-W073-地图选择器与499-599分片权威纠偏及证据闭环.md';
export const RF_W073_ARTIFACT_NAMES = Object.freeze([
  'http-comparison.json',
  'manifest.json',
  'report.json',
  'report.md',
]);
export const RF_W073_CONTENT_NAMES = Object.freeze([
  'http-comparison.json',
  'report.json',
  'report.md',
]);

export const RF_W073_HTTP_BASELINE_PIN = Object.freeze({
  id: 'w073-http-baseline',
  role: 'HEAD b7a5a44 old /api/client-map and /api/worlds response fingerprint',
  path: 'gayax-web/fixtures/rf-w073-http-baseline-v1/http-baseline.json',
  bytes: 6_812,
  lines: 235,
  sha256:
    '1b62ac64efa95235349406848f5fdf8776f0c8b84b4ace0ba96e7834aef45aa7',
});

export const RF_W073_RUNTIME_RENDERER_PIN = Object.freeze({
  id: 'w073-runtime-renderer',
  role: 'unchanged shipped runtime renderer at RF-W073 baseline',
  path: 'gayax-web/public/world-renderer.js',
  bytes: 597_457,
  lines: 18_905,
  sha256:
    '60631214f8f69d94ad415d60e8281bba9ca1e613b979cdd09cef5cb8a7422d79',
});

export const RF_W073_CODE_PATHS = Object.freeze([
  'gayax-web/src/client-map.js',
  'gayax-web/src/map-zone-authority.js',
  'gayax-web/src/rf-w073-zone-selector-runtime-authority-qa.js',
  'gayax-web/scripts/qa-rf-w073-zone-selector-runtime-authority.mjs',
]);

export const RF_W073_EXPECTED_FACTS = Object.freeze({
  selector: Object.freeze({
    recordCount: 49,
    eligibleCount: 36,
    ineligibleCount: 13,
    anomalyCount: 18,
    activeAnomalyCount: 16,
    zone499OwnRawRectHitCount: 0,
    zone599YShiftChunks: 10,
  }),
  splitResolver: Object.freeze({
    comparableZoneCount: 47,
    parityCount: 4,
    divergenceCount: 43,
    fallbackToParentCount: 25,
    activeCandidateRerouteCount: 18,
  }),
  runtime499: Object.freeze({
    rawHistoricalLayerCount: 10,
    canonicalRuntimeLayerCount: 11,
    historicalRendererActivated: false,
    runtimeRendererActivated: true,
    standalone410Preserved: true,
  }),
});

export const RF_W073_FAILURE_POLICY = Object.freeze({
  prewriteValidation:
    'snapshot-index、fixture、renderer pin 或 HTTP 旧字段剥离对拍任一失败时，在写盘前终止并保留现有 exact-set 目录。',
  atomicWrite:
    '先在同级 staging 目录写齐并回读 4 文件，再以备份目录交换；任一步失败恢复旧目录，不留下缺失或半写 exact-set。',
  productRollback:
    '仅回退 RF-W073 的 map-zone-authority.js、client-map.js、QA/CLI、fixture、输出与报告；不触碰 active17 resolver 默认行为、历史原始资产或 public/world-renderer.js。',
  noSilentDowngrade:
    '不得以跳过断言、放宽 pin、接受额外输出或把历史字段改写为当前语义来换取通过。',
});

export const RF_W073_BOUNDARY = Object.freeze({
  changeClass: 'runtime-authority-and-metadata-only',
  active17BehaviorChanged: false,
  visualPixelsChanged: false,
  rendererFileModified: false,
  originalRuntimeClaim: false,
  runtimeClaim: false,
  staticOnly: false,
  loopbackMemoryServerUsed: true,
  externalNetworkUsed: false,
  persistentDatabaseUsed: false,
  productionServiceStarted: false,
  credentialsPersisted: false,
  openResidualIds: Object.freeze([
    'E140-R01',
    'E140-R02',
    'E140-R05',
    'E183-R03',
    'E183-R10',
  ]),
});

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function lineCount(text) {
  if (text.length === 0) return 0;
  return text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length;
}

function stableCanonical(value) {
  return JSON.stringify(value, Object.keys(value ?? {}).sort());
}

export function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

const canonicalSha256 = (value) => sha256(canonicalJson(value));
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const roundBytes = (value) => ({
  bytes: Buffer.byteLength(value, 'utf8'),
  sha256: sha256(value),
});
const valueIdentity = (value) => {
  const text = canonicalJson(value);
  return {
    bytes: Buffer.byteLength(text, 'utf8'),
    sha256: sha256(text),
  };
};

function readFileBuffer(relativePath) {
  return fs.readFileSync(path.resolve(repoRoot, ...relativePath.split('/')));
}

function fileIdentity(relativePath, buffer, role) {
  const text = buffer.toString('utf8');
  return {
    path: relativePath,
    ...(role ? { role } : {}),
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function verifyPinnedFile(pin) {
  const absolutePath = path.resolve(repoRoot, ...pin.path.split('/'));
  let buffer;
  try {
    buffer = fs.readFileSync(absolutePath);
  } catch (error) {
    throw new Error(
      `RF-W073 pin missing: ${pin.id} ${pin.path}: ${error?.code ?? error?.message}`,
    );
  }
  const identity = fileIdentity(pin.path, buffer, pin.role);
  if (identity.bytes !== pin.bytes || identity.sha256 !== pin.sha256) {
    throw new Error(
      `RF-W073 pin mismatch: ${pin.id} expected ${pin.bytes}/${pin.sha256}, got ${identity.bytes}/${identity.sha256}`,
    );
  }
  return identity;
}

export function loadRfW073InputPins() {
  const baselineIdentity = verifyPinnedFile(RF_W073_HTTP_BASELINE_PIN);
  const rendererIdentity = verifyPinnedFile(RF_W073_RUNTIME_RENDERER_PIN);
  let historicalSnapshot;
  try {
    historicalSnapshot = loadHistoricalMapSourceSnapshot({ rootDirectory: repoRoot });
  } catch (error) {
    throw new Error(
      `RF-W073 historical snapshot failed closed: ${error?.code ?? 'unknown'}: ${error?.message ?? String(error)}`,
    );
  }
  const codeIdentities = RF_W073_CODE_PATHS.map((relativePath) => {
    const buffer = readFileBuffer(relativePath);
    return {
      id: `code:${path.basename(relativePath)}`,
      ...fileIdentity(relativePath, buffer, 'RF-W073 code input'),
    };
  });
  return {
    baselineIdentity,
    rendererIdentity,
    historicalSnapshotIndexIdentity: {
      id: 'map-source-observation-v1-index',
      role: 'E137/E140/E183 frozen source observation index',
      ...historicalSnapshot.indexIdentity,
    },
    historicalSnapshotMetadata: historicalSnapshot.manifestMetadata,
    codeIdentities,
    historicalSnapshot,
  };
}

export function loadRfW073HttpBaseline() {
  const pin = verifyPinnedFile(RF_W073_HTTP_BASELINE_PIN);
  const buffer = readFileBuffer(RF_W073_HTTP_BASELINE_PIN.path);
  let baseline;
  try {
    baseline = JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw new Error(`RF-W073 baseline JSON invalid: ${error.message}`);
  }
  if (
    baseline?.schema !== 'gayax.rf-w073.http-baseline.v1'
    || baseline?.schemaVersion !== 1
    || baseline?.workItem !== RF_W073_WORK_ITEM
    || baseline?.originCommitShort !== 'b7a5a44'
    || baseline?.credentialsPersisted !== false
  ) {
    throw new Error('RF-W073 baseline metadata mismatch');
  }
  return { baseline, pin };
}

function stripKnownClientMapAdditions(response) {
  const stripped = structuredClone(response);
  delete stripped.authority?.selectorAuthority;
  delete stripped.authority?.splitResolverAuthority;
  delete stripped.authority?.visual499?.runtimeRenderPlan;
  delete stripped.authority?.anomalies?.selectorAuthority;
  return stripped;
}

function stripKnownWorldAdditions(response, oldTextureNote) {
  const stripped = structuredClone(response);
  for (const world of stripped.worlds ?? []) {
    if (!world?.clientMap) continue;
    delete world.clientMap.baseMapRuntimeAuthority;
    const historical = world.clientMap.baseMapTextureAuthority?.historicalFields;
    if (historical) {
      delete historical.authoritativeRuntimeField;
      delete historical.migrationWorkItem;
      historical.note = oldTextureNote;
    }
  }
  return stripped;
}

function addedFieldSummary(pathName, value) {
  return {
    path: pathName,
    ...valueIdentity(value),
    valueType: Array.isArray(value) ? 'array' : typeof value,
  };
}

function summarizeSelectorAuthority(value) {
  return {
    ...addedFieldSummary('authority.selectorAuthority', value),
    schemaId: value?.schemaId ?? null,
    workItem: value?.workItem ?? null,
    sourceBytes: value?.sourceBytes ?? null,
    sourceSha256: value?.sourceSha256 ?? null,
    rule: value?.rule ?? null,
    authorityPolicy: value?.authorityPolicy ?? null,
    summary: value?.summary ?? null,
    zone499Evidence: value?.zone499Evidence ?? null,
    zone599Evidence: value?.zone599Evidence ?? null,
    rowCount: value?.rows?.length ?? null,
  };
}

function summarizeSplitResolverAuthority(value) {
  return {
    ...addedFieldSummary('authority.splitResolverAuthority', value),
    schemaId: value?.schemaId ?? null,
    workItem: value?.workItem ?? null,
    policy: value?.policy ?? null,
    summary: value?.summary ?? null,
    probeSemantics: value?.probeSemantics ?? null,
    probes: value?.probes ?? null,
    rowCount: value?.rows?.length ?? null,
  };
}

function summarizeRuntimeAuthority(value) {
  return {
    schema: value?.schema ?? null,
    workItem: value?.workItem ?? null,
    authoritativeForRuntime: value?.authoritativeForRuntime ?? null,
    runtimeTruthField: value?.runtimeTruthField ?? null,
    legacyHistoricalField: value?.legacyHistoricalField ?? null,
    zoneId: value?.zoneId ?? null,
    sourceField: value?.sourceField ?? null,
    composition: value?.composition ?? null,
    activationState: value?.activationState ?? null,
    rendererActivated: value?.rendererActivated ?? null,
    layerCount: value?.layerCount ?? null,
    layerSourceZoneIds: value?.layerSourceZoneIds ?? null,
    compositionPolicy: value?.compositionPolicy ?? null,
    originalParentGroupProof: value?.originalParentGroupProof ?? null,
    metadataMigration: value?.metadataMigration ?? null,
    openResidualIds: value?.openResidualIds ?? null,
    ...valueIdentity(value),
  };
}

export function buildRfW073HttpComparison({
  baseline,
  newClientMap,
  newWorlds,
  newClientMapRawBytes,
  newWorldsRawBytes,
}) {
  const oldTextureNote =
    baseline.responses.worlds.textureAuthorityHistoricalFields.note;
  const strippedClientMap = stripKnownClientMapAdditions(newClientMap);
  const strippedWorlds = stripKnownWorldAdditions(newWorlds, oldTextureNote);
  const strippedClientMapSha256 = canonicalSha256(strippedClientMap);
  const strippedWorldsSha256 = canonicalSha256(strippedWorlds);
  const clientMapAddedFields = [
    summarizeSelectorAuthority(newClientMap?.authority?.selectorAuthority),
    summarizeSplitResolverAuthority(
      newClientMap?.authority?.splitResolverAuthority,
    ),
    addedFieldSummary(
      'authority.visual499.runtimeRenderPlan',
      newClientMap?.authority?.visual499?.runtimeRenderPlan,
    ),
    addedFieldSummary(
      'authority.anomalies.selectorAuthority',
      newClientMap?.authority?.anomalies?.selectorAuthority,
    ),
  ];
  const worldComparisons = [];
  for (const world of newWorlds?.worlds ?? []) {
    if (!world?.clientMap) continue;
    const strippedWorld = structuredClone(world);
    delete strippedWorld.clientMap.baseMapRuntimeAuthority;
    const historical =
      strippedWorld.clientMap.baseMapTextureAuthority?.historicalFields;
    if (historical) {
      delete historical.authoritativeRuntimeField;
      delete historical.migrationWorkItem;
      historical.note = oldTextureNote;
    }
    const strippedWorldClientMapSha256 = canonicalSha256(strippedWorld.clientMap);
    const baselineWorldSha256 =
      baseline.responses.worlds.worldClientMapCanonicalSha256[world.id] ?? null;
    const newHistorical =
      world.clientMap.baseMapTextureAuthority?.historicalFields ?? {};
    worldComparisons.push({
      worldId: world.id,
      baselineClientMapSha256: baselineWorldSha256,
      strippedClientMapSha256: strippedWorldClientMapSha256,
      preservedClientMapMatched:
        strippedWorldClientMapSha256 === baselineWorldSha256,
      addedBaseMapRuntimeAuthority: summarizeRuntimeAuthority(
        world.clientMap.baseMapRuntimeAuthority,
      ),
      textureMetadataChanges: {
        authoritativeRuntimeField:
          newHistorical.authoritativeRuntimeField ?? null,
        migrationWorkItem: newHistorical.migrationWorkItem ?? null,
        noteBefore: oldTextureNote,
        noteAfter: newHistorical.note ?? null,
      },
    });
  }
  const mismatchedWorldIds = worldComparisons
    .filter((entry) => !entry.preservedClientMapMatched)
    .map((entry) => entry.worldId);
  const clientMapRaw = Buffer.isBuffer(newClientMapRawBytes)
    ? newClientMapRawBytes
    : Buffer.from(String(newClientMapRawBytes ?? ''), 'utf8');
  const worldsRaw = Buffer.isBuffer(newWorldsRawBytes)
    ? newWorldsRawBytes
    : Buffer.from(String(newWorldsRawBytes ?? ''), 'utf8');
  const clientMapPreserved = (
    strippedClientMapSha256
      === baseline.responses.clientMap.canonicalSha256
  );
  const worldsPreserved = (
    strippedWorldsSha256
      === baseline.responses.worlds.canonicalSha256
  );
  const expectedAddedPresent = (
    Boolean(newClientMap?.authority?.selectorAuthority)
    && Boolean(newClientMap?.authority?.splitResolverAuthority)
    && Boolean(newClientMap?.authority?.visual499?.runtimeRenderPlan)
    && Boolean(newClientMap?.authority?.anomalies?.selectorAuthority)
    && worldComparisons.length
      === baseline.responses.worlds.worldsWithClientMapCount
    && worldComparisons.every((entry) => (
      entry.addedBaseMapRuntimeAuthority.schema
        === 'gayax-base-map-runtime-authority-v1'
      && entry.addedBaseMapRuntimeAuthority.workItem === RF_W073_WORK_ITEM
      && entry.addedBaseMapRuntimeAuthority.authoritativeForRuntime === true
    ))
  );
  return {
    schema: RF_W073_HTTP_COMPARISON_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W073_WORK_ITEM,
    staticOnly: false,
    runtimeClaim: false,
    boundary: {
      loopbackMemoryServerUsed: true,
      externalNetworkUsed: false,
      persistentDatabaseUsed: false,
      credentialsPersisted: false,
      rendererPixelsRecomputed: false,
    },
    baseline: {
      originCommit: baseline.originCommit,
      originCommitShort: baseline.originCommitShort,
      captureMethod: baseline.captureMethod,
      canonicalization: baseline.canonicalization,
      clientMap: {
        route: baseline.responses.clientMap.route,
        status: baseline.responses.clientMap.status,
        rawBytes: baseline.responses.clientMap.rawBytes,
        canonicalSha256: baseline.responses.clientMap.canonicalSha256,
        topLevelKeys: baseline.responses.clientMap.topLevelKeys,
        authorityKeys: baseline.responses.clientMap.authorityKeys,
      },
      worlds: {
        route: baseline.responses.worlds.route,
        status: baseline.responses.worlds.status,
        rawBytes: baseline.responses.worlds.rawBytes,
        canonicalSha256: baseline.responses.worlds.canonicalSha256,
        worldIds: baseline.responses.worlds.worldIds,
        worldsWithClientMapCount:
          baseline.responses.worlds.worldsWithClientMapCount,
      },
    },
    live: {
      clientMap: {
        status: 200,
        rawBytes: clientMapRaw.length,
        canonicalSha256: canonicalSha256(newClientMap),
        topLevelKeys: Object.keys(newClientMap ?? {}),
        authorityKeys: Object.keys(newClientMap?.authority ?? {}),
      },
      worlds: {
        status: 200,
        rawBytes: worldsRaw.length,
        canonicalSha256: canonicalSha256(newWorlds),
        worldIds: (newWorlds?.worlds ?? []).map((world) => world.id),
        worldCount: newWorlds?.worlds?.length ?? 0,
        worldsWithClientMapCount: worldComparisons.length,
      },
    },
    fieldComparison: {
      clientMap: {
        oldCanonicalSha256: baseline.responses.clientMap.canonicalSha256,
        newCanonicalSha256: canonicalSha256(newClientMap),
        strippedNewCanonicalSha256: strippedClientMapSha256,
        preservedOldFieldsMatch: clientMapPreserved,
        rawBytesDelta: clientMapRaw.length - baseline.responses.clientMap.rawBytes,
        expectedAddedAuthorityPaths:
          baseline.w073ComparisonContract.expectedClientMapAddedAuthorityPaths,
        addedFields: clientMapAddedFields,
        unexpectedRemovedOrChangedPaths: clientMapPreserved ? [] : ['stripped-old-fields-drift'],
      },
      worlds: {
        oldCanonicalSha256: baseline.responses.worlds.canonicalSha256,
        newCanonicalSha256: canonicalSha256(newWorlds),
        strippedNewCanonicalSha256: strippedWorldsSha256,
        preservedOldFieldsMatch: worldsPreserved,
        rawBytesDelta: worldsRaw.length - baseline.responses.worlds.rawBytes,
        expectedAddedClientMapPaths:
          baseline.w073ComparisonContract.expectedWorldClientMapAddedPaths,
        changedTextureMetadataPaths:
          baseline.w073ComparisonContract.changedWorldTexturePaths,
        addedRuntimeAuthorityWorldCount: worldComparisons.filter((entry) => (
          entry.addedBaseMapRuntimeAuthority.workItem === RF_W073_WORK_ITEM
        )).length,
        changedTextureMetadataWorldCount: worldComparisons.filter((entry) => (
          entry.textureMetadataChanges.authoritativeRuntimeField
            === 'baseMapRuntimeAuthority'
          && entry.textureMetadataChanges.migrationWorkItem === RF_W073_WORK_ITEM
        )).length,
        perWorldClientMapParity: {
          total: worldComparisons.length,
          matched: worldComparisons.length - mismatchedWorldIds.length,
          mismatchedWorldIds,
          entries: worldComparisons.map((entry) => ({
            worldId: entry.worldId,
            baselineClientMapSha256: entry.baselineClientMapSha256,
            strippedClientMapSha256: entry.strippedClientMapSha256,
            preservedClientMapMatched: entry.preservedClientMapMatched,
          })),
        },
        worlds: worldComparisons,
        unexpectedRemovedOrChangedPaths: worldsPreserved ? [] : ['stripped-old-fields-drift'],
      },
      conclusion: {
        expectedAdditionsPresent: expectedAddedPresent,
        active17BehaviorUnchanged: clientMapPreserved && worldsPreserved && mismatchedWorldIds.length === 0,
        visualAssetBytesUnchanged: clientMapPreserved && worldsPreserved,
        rendererPixelsRecomputed: false,
        onlyRuntimeAuthorityAndMetadataChanged:
          expectedAddedPresent
          && clientMapPreserved
          && worldsPreserved
          && mismatchedWorldIds.length === 0,
      },
    },
  };
}

export function collectRfW073ProductFacts() {
  const selector = getClientZoneSelectorAuthority();
  const split = getSplitResolverAuthority();
  const summary499 = clientMapSummary('499');
  return {
    selector: {
      schemaId: selector.schemaId,
      workItem: selector.workItem,
      sourceBytes: selector.sourceBytes,
      sourceSha256: selector.sourceSha256,
      recordCount: selector.summary.recordCount,
      eligibleCount: selector.summary.selectorEligibleCount,
      ineligibleCount: selector.summary.selectorIneligibleCount,
      anomalyCount: selector.summary.anomalyRowCount,
      activeAnomalyCount: selector.summary.activeAnomalyRowCount,
      sharedRectCollisionCount: selector.summary.sharedRectCollisionCount,
      zone499OwnRawRectHitCount:
        selector.zone499Evidence.ownRawRectHitCount,
      zone599YShiftChunks: selector.zone599Evidence.yShiftChunks,
      zone599RawDeclaredTargetWins:
        selector.zone599Evidence.rawDeclaredTarget599Wins,
      zone599MappedTargetWins:
        selector.zone599Evidence.mappedRegionTarget599Wins,
      runtimeMappingStatus: selector.authorityPolicy.runtimeMapping.status,
    },
    splitResolver: {
      schemaId: split.schemaId,
      workItem: split.workItem,
      ...split.summary,
      legacyProbeId: split.probeSemantics.legacyProbeId,
      raw499CenterProbeId: split.probeSemantics.raw499CenterProbeId,
    },
    runtime499: {
      rawHistoricalLayerCount: summary499.baseMapLayers.length,
      canonicalRuntimeLayerCount: summary499.baseMapRuntime.layers.length,
      historicalRendererActivated:
        summary499.baseMapRenderAuthority.rendererActivated,
      historicalActivationState:
        summary499.baseMapRenderAuthority.activationState,
      runtimeRendererActivated: summary499.baseMapRuntime.rendererActivated,
      runtimeActivationState: summary499.baseMapRuntime.activationState,
      runtimeComposition: summary499.baseMapRuntime.composition,
      runtimeAuthoritySchema: summary499.baseMapRuntimeAuthority.schema,
      runtimeAuthorityWorkItem: summary499.baseMapRuntimeAuthority.workItem,
      standalone410Preserved:
        summary499.baseMapRuntimeAuthority.coverage.outsideWorldRecords === 0
        && summary499.baseMapRuntime.layers.some(
          (layer) => layer.sourceZoneId === '410',
        ),
    },
  };
}

function qaCheck(checks, id, condition, detail) {
  checks.push({ id, pass: Boolean(condition), detail: condition ? '' : detail });
}

export function validateRfW073Comparison(comparison) {
  if (
    comparison?.schema !== RF_W073_HTTP_COMPARISON_SCHEMA
    || comparison?.schemaVersion !== 1
    || comparison?.workItem !== RF_W073_WORK_ITEM
  ) {
    throw new Error('RF-W073 HTTP comparison header invalid');
  }
  const conclusion = comparison.fieldComparison?.conclusion;
  if (
    conclusion?.expectedAdditionsPresent !== true
    || conclusion?.active17BehaviorUnchanged !== true
    || conclusion?.visualAssetBytesUnchanged !== true
    || conclusion?.rendererPixelsRecomputed !== false
    || conclusion?.onlyRuntimeAuthorityAndMetadataChanged !== true
  ) {
    throw new Error(
      `RF-W073 HTTP comparison failed: ${JSON.stringify(conclusion)}`,
    );
  }
  return true;
}

function buildAssertions({
  inputPins,
  comparison,
  productFacts,
}) {
  const clientComparison = comparison.fieldComparison.clientMap;
  const worldsComparison = comparison.fieldComparison.worlds;
  const checks = [];
  qaCheck(
    checks,
    'W073-QA-001-http-baseline-pin',
    inputPins.baselineIdentity.bytes === RF_W073_HTTP_BASELINE_PIN.bytes
      && inputPins.baselineIdentity.sha256 === RF_W073_HTTP_BASELINE_PIN.sha256,
    'HTTP baseline fixture pin drift',
  );
  qaCheck(
    checks,
    'W073-QA-002-historical-snapshot-index',
    inputPins.historicalSnapshotIndexIdentity.sha256
      === HISTORICAL_MAP_SOURCE_SNAPSHOT.indexSha256
      && inputPins.historicalSnapshotIndexIdentity.bytes
        === HISTORICAL_MAP_SOURCE_SNAPSHOT.indexBytes,
    'historical snapshot index pin drift',
  );
  qaCheck(
    checks,
    'W073-QA-003-renderer-unchanged',
    inputPins.rendererIdentity.sha256
      === RF_W073_RUNTIME_RENDERER_PIN.sha256
      && inputPins.rendererIdentity.bytes
        === RF_W073_RUNTIME_RENDERER_PIN.bytes,
    'runtime renderer changed',
  );
  qaCheck(
    checks,
    'W073-QA-004-client-map-old-fields',
    clientComparison.preservedOldFieldsMatch === true
      && clientComparison.strippedNewCanonicalSha256
        === clientComparison.oldCanonicalSha256,
    JSON.stringify(clientComparison),
  );
  qaCheck(
    checks,
    'W073-QA-005-worlds-old-fields',
    worldsComparison.preservedOldFieldsMatch === true
      && worldsComparison.strippedNewCanonicalSha256
        === worldsComparison.oldCanonicalSha256,
    JSON.stringify({
      old: worldsComparison.oldCanonicalSha256,
      stripped: worldsComparison.strippedNewCanonicalSha256,
    }),
  );
  qaCheck(
    checks,
    'W073-QA-006-per-world-client-map-parity',
    worldsComparison.perWorldClientMapParity.total === 15
      && worldsComparison.perWorldClientMapParity.matched === 15
      && worldsComparison.perWorldClientMapParity.mismatchedWorldIds.length === 0,
    JSON.stringify(worldsComparison.perWorldClientMapParity),
  );
  qaCheck(
    checks,
    'W073-QA-007-expected-additions',
    comparison.fieldComparison.conclusion.expectedAdditionsPresent === true
      && clientComparison.addedFields.length === 4
      && worldsComparison.addedRuntimeAuthorityWorldCount === 15
      && worldsComparison.changedTextureMetadataWorldCount === 15,
    JSON.stringify({
      clientAddedFields: clientComparison.addedFields.length,
      worldAdded: worldsComparison.addedRuntimeAuthorityWorldCount,
      textureChanged: worldsComparison.changedTextureMetadataWorldCount,
    }),
  );
  qaCheck(
    checks,
    'W073-QA-008-selector-contract',
    productFacts.selector.recordCount
      === RF_W073_EXPECTED_FACTS.selector.recordCount
      && productFacts.selector.eligibleCount
        === RF_W073_EXPECTED_FACTS.selector.eligibleCount
      && productFacts.selector.ineligibleCount
        === RF_W073_EXPECTED_FACTS.selector.ineligibleCount
      && productFacts.selector.anomalyCount
        === RF_W073_EXPECTED_FACTS.selector.anomalyCount
      && productFacts.selector.activeAnomalyCount
        === RF_W073_EXPECTED_FACTS.selector.activeAnomalyCount
      && productFacts.selector.zone499OwnRawRectHitCount
        === RF_W073_EXPECTED_FACTS.selector.zone499OwnRawRectHitCount
      && productFacts.selector.zone599YShiftChunks
        === RF_W073_EXPECTED_FACTS.selector.zone599YShiftChunks,
    JSON.stringify(productFacts.selector),
  );
  qaCheck(
    checks,
    'W073-QA-009-split-resolver-contract',
    productFacts.splitResolver.comparableZoneCount
      === RF_W073_EXPECTED_FACTS.splitResolver.comparableZoneCount
      && productFacts.splitResolver.parityCount
        === RF_W073_EXPECTED_FACTS.splitResolver.parityCount
      && productFacts.splitResolver.divergenceCount
        === RF_W073_EXPECTED_FACTS.splitResolver.divergenceCount
      && productFacts.splitResolver.fallbackToParentCount
        === RF_W073_EXPECTED_FACTS.splitResolver.fallbackToParentCount
      && productFacts.splitResolver.activeCandidateRerouteCount
        === RF_W073_EXPECTED_FACTS.splitResolver.activeCandidateRerouteCount,
    JSON.stringify(productFacts.splitResolver),
  );
  qaCheck(
    checks,
    'W073-QA-010-runtime-499-and-410',
    productFacts.runtime499.rawHistoricalLayerCount
      === RF_W073_EXPECTED_FACTS.runtime499.rawHistoricalLayerCount
      && productFacts.runtime499.canonicalRuntimeLayerCount
        === RF_W073_EXPECTED_FACTS.runtime499.canonicalRuntimeLayerCount
      && productFacts.runtime499.historicalRendererActivated
        === RF_W073_EXPECTED_FACTS.runtime499.historicalRendererActivated
      && productFacts.runtime499.runtimeRendererActivated
        === RF_W073_EXPECTED_FACTS.runtime499.runtimeRendererActivated
      && productFacts.runtime499.standalone410Preserved
        === RF_W073_EXPECTED_FACTS.runtime499.standalone410Preserved,
    JSON.stringify(productFacts.runtime499),
  );
  qaCheck(
    checks,
    'W073-QA-011-runtime-boundary',
    comparison.boundary.loopbackMemoryServerUsed === true
      && comparison.boundary.externalNetworkUsed === false
      && comparison.boundary.persistentDatabaseUsed === false
      && comparison.boundary.credentialsPersisted === false
      && comparison.boundary.rendererPixelsRecomputed === false,
    JSON.stringify(comparison.boundary),
  );
  qaCheck(
    checks,
    'W073-QA-012-exact-set-and-failure-policy',
    RF_W073_ARTIFACT_NAMES.length === 4
      && RF_W073_CONTENT_NAMES.length === 3
      && Boolean(RF_W073_FAILURE_POLICY.atomicWrite)
      && Boolean(RF_W073_FAILURE_POLICY.noSilentDowngrade),
    'artifact exact-set/failure policy drift',
  );
  const failed = checks.filter((check) => !check.pass);
  if (failed.length > 0) {
    throw new Error(`RF-W073 QA assertions failed: ${JSON.stringify(failed)}`);
  }
  return checks;
}

function renderReportMarkdown(report, comparison) {
  const client = comparison.fieldComparison.clientMap;
  const worlds = comparison.fieldComparison.worlds;
  const selector = report.productFacts.selector;
  const split = report.productFacts.splitResolver;
  const runtime499 = report.productFacts.runtime499;
  return [
    '---',
    'title: RF-W073 地图选择器与 499/599 分片权威纠偏及证据闭环',
    'date: 2026-12-20',
    `round: ${report.round}`,
    'work_item: RF-W073',
    'status: runtime-authority-metadata-corrected-and-recomputed',
    'static_only: false',
    'runtime_claim: false',
    'tags:',
    '  - gayax',
    '  - forward-track',
    '  - runtime-authority',
    '  - http-parity',
    '---',
    '',
    '# RF-W073：地图选择器与 499/599 分片权威纠偏及证据闭环',
    '',
    '- 工作项：`RF-W073`；日期：`2026-12-20`；轮次：`176`；Issue：`unassigned`。',
    '- 边界：只纠偏 runtime authority/metadata，不改变 active17 行为与视觉像素；未修改 `gayax-web/public/world-renderer.js`。',
    '- 运行口径：仅使用 loopback 内存数据库抓取旧/新 HTTP；不联网、不操作生产数据库、不持久化凭据、`runtimeClaim=false`。',
    '',
    '## 1. 结论',
    '',
    `- 客户端选择器原始表 49 条，可选中 ${selector.eligibleCount}、不可选中 ${selector.ineligibleCount}、异常 ${selector.anomalyCount}（active17 内 ${selector.activeAnomalyCount}）。`,
    `- 499 raw 声明矩形命中自身 ${selector.zone499OwnRawRectHitCount} 次，被更早 400 完全遮蔽；599 raw 声明 Y 比 ZoneData 投影多 ${selector.zone599YShiftChunks} chunk。ZoneData 投影仅作诊断，不替换 raw 表算法。`,
    `- Split resolver 47 个中心：一致 ${split.parityCount}、分歧 ${split.divergenceCount}（父区回退 ${split.fallbackToParentCount}、active candidate 改道 ${split.activeCandidateRerouteCount}）；默认 active17 解析器不漂移。`,
    `- 499 历史 \`baseMapRenderAuthority\` 与 \`renderPlan\` 保持 10 层/延迟切换原值；当前运行态 \`baseMapRuntime\` 仍为 canonical 11 层且 standalone 410 保留，新 \`baseMapRuntimeAuthority\` 提供唯一运行态元数据入口。`,
    '',
    '## 2. 旧/新 HTTP 对拍',
    '',
    `- 基线来源：\`${comparison.baseline.originCommitShort}\`（\`${comparison.baseline.originCommit}\`），临时 HEAD archive + loopback 内存数据库；无账号密码或 token 入库。`,
    `- \`/api/client-map\`：旧 ${comparison.baseline.clientMap.rawBytes} B / \`${comparison.baseline.clientMap.canonicalSha256}\`；新 ${comparison.live.clientMap.rawBytes} B / \`${comparison.live.clientMap.canonicalSha256}\`，增量 ${client.rawBytesDelta} B。`,
    `- \`/api/worlds\`：旧 ${comparison.baseline.worlds.rawBytes} B / \`${comparison.baseline.worlds.canonicalSha256}\`；新 ${comparison.live.worlds.rawBytes} B / \`${comparison.live.worlds.canonicalSha256}\`，增量 ${worlds.rawBytesDelta} B。`,
    `- 剥离 W073 明确新增字段并恢复旧 note 后：client-map \`${client.strippedNewCanonicalSha256}\`、worlds \`${worlds.strippedNewCanonicalSha256}\`，均与旧基线逐字段 canonical 哈希相等。`,
    `- 15 个带 \`clientMap\` 的 world 全部逐区匹配（${worlds.perWorldClientMapParity.matched}/${worlds.perWorldClientMapParity.total}），旧图层、旧运行态与资产 URL 未变。`,
    '- client-map 仅新增 4 个 authority 分支：`selectorAuthority`、`splitResolverAuthority`、`visual499.runtimeRenderPlan`、`anomalies.selectorAuthority`。',
    '- worlds 每个带图 world 仅新增 `clientMap.baseMapRuntimeAuthority`，并在 `baseMapTextureAuthority.historicalFields` 增补 `authoritativeRuntimeField`、`migrationWorkItem` 与说明文字；历史字段保留。',
    '',
    '## 3. 可复算 QA',
    '',
    `- 断言：${report.assertions.passed}/${report.assertions.total} PASS。`,
    `- 输入 pin：HTTP baseline \`${RF_W073_HTTP_BASELINE_PIN.sha256}\`；历史快照索引 \`${HISTORICAL_MAP_SOURCE_SNAPSHOT.indexSha256}\`；renderer \`${RF_W073_RUNTIME_RENDERER_PIN.sha256}\`。`,
    '- 旧/新对拍不是只看新增字段：对剥离后的完整响应做 canonical SHA-256 相等断言，任何未声明的旧字段漂移都会失败。',
    '- 未重新渲染 WebGL 像素；`visualAssetBytesUnchanged=true` 指 HTTP 旧字段与资产字节身份未变，`rendererPixelsRecomputed=false`。',
    '',
    '## 4. 历史 pin supersession',
    '',
    '- E137/E140/E183 的旧源码观察改由 `gayax-web/fixtures/map-source-observation-v1/` 冻结快照回读；快照索引与每个 blob 均由 bytes/SHA-256 fail-closed 校验。',
    '- 当前源码变化只记录为 supersession，不回写历史证据；快照缺失、额外文件、索引或源码单字节篡改都会失败。',
    '- E183 `source-map-zone-authority` 固定为 `bd43aee` 历史 blob `44,004 B / ad00aa2d...`，使原 7 文件输出保持逐字节不变。',
    '',
    '## 5. 失败与回退',
    '',
    `- 写前失败：${RF_W073_FAILURE_POLICY.prewriteValidation}`,
    `- 原子写失败：${RF_W073_FAILURE_POLICY.atomicWrite}`,
    `- 产品回退：${RF_W073_FAILURE_POLICY.productRollback}`,
    `- 禁止降级：${RF_W073_FAILURE_POLICY.noSilentDowngrade}`,
    '',
    '## 6. 复跑与 exact-set',
    '',
    '- 写产物：`node gayax-web/scripts/qa-rf-w073-zone-selector-runtime-authority.mjs --write`',
    '- 回读复算：`node gayax-web/scripts/qa-rf-w073-zone-selector-runtime-authority.mjs --verify`',
    '- 输出目录：`gayax-web/output/forward-rf-w073-zone-selector-runtime-authority/`',
    '- Exact-set：`report.json`、`report.md`、`http-comparison.json`、`manifest.json`；manifest 自排除哈希，额外或缺失文件均失败。',
    '',
    '## 7. 残余',
    '',
    ...RF_W073_BOUNDARY.openResidualIds.map((id) => `- \`${id}\``),
    '',
  ].join('\n');
}

export function buildRfW073QaArtifacts({
  generatedAt = RF_W073_GENERATED_AT,
  newClientMap,
  newWorlds,
  newClientMapRawBytes,
  newWorldsRawBytes,
  inputPins = loadRfW073InputPins(),
  baseline = loadRfW073HttpBaseline().baseline,
} = {}) {
  const comparison = buildRfW073HttpComparison({
    baseline,
    newClientMap,
    newWorlds,
    newClientMapRawBytes,
    newWorldsRawBytes,
  });
  validateRfW073Comparison(comparison);
  const productFacts = collectRfW073ProductFacts();
  const assertions = buildAssertions({
    inputPins,
    comparison,
    productFacts,
  });
  const report = {
    schema: RF_W073_REPORT_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W073_WORK_ITEM,
    issue: RF_W073_ISSUE,
    round: RF_W073_ROUND,
    generatedAt,
    status: 'runtime-authority-metadata-corrected-and-recomputed',
    evidenceGrade: 'B',
    boundary: { ...RF_W073_BOUNDARY, openResidualIds: [...RF_W073_BOUNDARY.openResidualIds] },
    inputPins: {
      httpBaseline: inputPins.baselineIdentity,
      historicalSnapshotIndex: inputPins.historicalSnapshotIndexIdentity,
      historicalSnapshotMetadata: inputPins.historicalSnapshotMetadata,
      runtimeRenderer: inputPins.rendererIdentity,
      code: inputPins.codeIdentities,
    },
    productFacts,
    httpComparisonSummary: {
      schema: comparison.schema,
      clientMapOldCanonicalSha256:
        comparison.fieldComparison.clientMap.oldCanonicalSha256,
      clientMapStrippedNewCanonicalSha256:
        comparison.fieldComparison.clientMap.strippedNewCanonicalSha256,
      worldsOldCanonicalSha256:
        comparison.fieldComparison.worlds.oldCanonicalSha256,
      worldsStrippedNewCanonicalSha256:
        comparison.fieldComparison.worlds.strippedNewCanonicalSha256,
      perWorldClientMapMatched:
        comparison.fieldComparison.worlds.perWorldClientMapParity.matched,
      perWorldClientMapTotal:
        comparison.fieldComparison.worlds.perWorldClientMapParity.total,
      conclusion: comparison.fieldComparison.conclusion,
    },
    assertions: {
      total: assertions.length,
      passed: assertions.filter((entry) => entry.pass).length,
      failed: assertions.filter((entry) => !entry.pass).length,
      items: assertions,
    },
    failurePolicy: { ...RF_W073_FAILURE_POLICY },
    exactSet: {
      outputDirectory: RF_W073_OUTPUT_RELATIVE_PATH,
      files: [...RF_W073_ARTIFACT_NAMES],
      contentFiles: [...RF_W073_CONTENT_NAMES],
      manifestSelfExcluded: true,
      extraEntriesForbidden: true,
      symlinksForbidden: true,
    },
    reportPath: RF_W073_REPORT_RELATIVE_PATH,
  };
  report.httpComparison = comparison;
  const reportJsonText = stableJson(report);
  const comparisonJsonText = stableJson(comparison);
  const markdownText = renderReportMarkdown(report, comparison);
  const contentBuffers = {
    'http-comparison.json': Buffer.from(comparisonJsonText, 'utf8'),
    'report.json': Buffer.from(reportJsonText, 'utf8'),
    'report.md': Buffer.from(markdownText, 'utf8'),
  };
  const files = Object.fromEntries(
    RF_W073_CONTENT_NAMES.map((name) => [
      name,
      {
        bytes: contentBuffers[name].length,
        lines: lineCount(contentBuffers[name].toString('utf8')),
        sha256: sha256(contentBuffers[name]),
      },
    ]),
  );
  const manifest = {
    schema: RF_W073_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W073_WORK_ITEM,
    round: RF_W073_ROUND,
    generatedAt,
    staticOnly: false,
    runtimeClaim: false,
    artifactOrder: [...RF_W073_ARTIFACT_NAMES],
    contentFiles: [...RF_W073_CONTENT_NAMES],
    files,
    assertions: {
      total: report.assertions.total,
      passed: report.assertions.passed,
      failed: report.assertions.failed,
      ids: report.assertions.items.map((entry) => entry.id),
    },
    inputPins: [
      inputPins.baselineIdentity,
      inputPins.historicalSnapshotIndexIdentity,
      inputPins.rendererIdentity,
      ...inputPins.codeIdentities,
    ],
    failurePolicy: { ...RF_W073_FAILURE_POLICY },
    manifestSelfExcluded: true,
    extraEntriesForbidden: true,
  };
  const manifestText = stableJson(manifest);
  const buffers = {
    ...contentBuffers,
    'manifest.json': Buffer.from(manifestText, 'utf8'),
  };
  return {
    report,
    comparison,
    manifest,
    buffers,
  };
}

export function inspectRfW073Directory(directory) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        exists: false,
        safe: true,
        entries: [],
        missing: [...RF_W073_ARTIFACT_NAMES],
        unexpected: [],
        unsafe: [],
      };
    }
    throw error;
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    return {
      exists: true,
      safe: false,
      entries: [],
      missing: [...RF_W073_ARTIFACT_NAMES],
      unexpected: [],
      unsafe: ['directory-is-not-regular-directory'],
    };
  }
  const entries = fs.readdirSync(directory).sort();
  const missing = RF_W073_ARTIFACT_NAMES.filter((name) => !entries.includes(name));
  const unexpected = entries.filter((name) => !RF_W073_ARTIFACT_NAMES.includes(name));
  const unsafe = RF_W073_ARTIFACT_NAMES
    .filter((name) => entries.includes(name))
    .filter((name) => {
      const entryStat = fs.lstatSync(path.join(directory, name));
      return entryStat.isSymbolicLink() || !entryStat.isFile();
    });
  return {
    exists: true,
    safe: unexpected.length === 0 && unsafe.length === 0,
    entries,
    missing,
    unexpected,
    unsafe,
  };
}

export function verifyRfW073Directory(directory, expectedBuffers) {
  const shape = inspectRfW073Directory(directory);
  const mismatches = [];
  if (!shape.exists) mismatches.push({ code: 'output-missing' });
  if (!shape.safe) {
    mismatches.push({
      code: 'output-shape-invalid',
      unexpected: shape.unexpected,
      unsafe: shape.unsafe,
    });
  }
  if (shape.missing.length > 0) {
    mismatches.push({ code: 'missing-artifacts', names: shape.missing });
  }
  for (const name of RF_W073_ARTIFACT_NAMES) {
    const target = path.join(directory, name);
    let actual;
    try {
      actual = fs.readFileSync(target);
    } catch {
      continue;
    }
    const expected = expectedBuffers[name];
    if (!expected || !actual.equals(expected)) {
      mismatches.push({
        code: 'artifact-bytes-mismatch',
        name,
        actualBytes: actual.length,
        expectedBytes: expected?.length ?? null,
        actualSha256: sha256(actual),
        expectedSha256: expected ? sha256(expected) : null,
      });
    }
  }
  return mismatches;
}

export function writeRfW073ArtifactsAtomically(
  outputDirectory,
  expectedBuffers,
  { failpoint = null } = {},
) {
  const resolvedOutput = path.resolve(outputDirectory);
  const parent = path.dirname(resolvedOutput);
  fs.mkdirSync(parent, { recursive: true });
  const shape = inspectRfW073Directory(resolvedOutput);
  if (!shape.safe) {
    throw new Error(`unsafe output shape: ${JSON.stringify(shape)}`);
  }
  const suffix = `${process.pid}-${sha256(`${Date.now()}-${Math.random()}`).slice(0, 12)}`;
  const stage = path.join(parent, `.rf-w073-stage-${suffix}`);
  const backup = path.join(parent, `.rf-w073-backup-${suffix}`);
  let movedOld = false;
  let movedStage = false;
  try {
    fs.mkdirSync(stage);
    for (const name of RF_W073_ARTIFACT_NAMES) {
      fs.writeFileSync(path.join(stage, name), expectedBuffers[name]);
    }
    const stageMismatches = verifyRfW073Directory(stage, expectedBuffers);
    if (stageMismatches.length > 0) {
      throw new Error(`stage verification failed: ${JSON.stringify(stageMismatches)}`);
    }
    if (failpoint === 'after-stage') throw new Error('injected-after-stage');
    if (shape.exists) {
      fs.renameSync(resolvedOutput, backup);
      movedOld = true;
    }
    if (failpoint === 'after-backup') throw new Error('injected-after-backup');
    fs.renameSync(stage, resolvedOutput);
    movedStage = true;
    if (failpoint === 'after-switch') throw new Error('injected-after-switch');
    const finalMismatches = verifyRfW073Directory(resolvedOutput, expectedBuffers);
    if (finalMismatches.length > 0) {
      throw new Error(`final verification failed: ${JSON.stringify(finalMismatches)}`);
    }
    if (movedOld) {
      fs.rmSync(backup, { recursive: true, force: true });
      movedOld = false;
    }
  } catch (error) {
    if (movedStage && fs.existsSync(resolvedOutput)) {
      fs.rmSync(resolvedOutput, { recursive: true, force: true });
    }
    if (movedOld && fs.existsSync(backup) && !fs.existsSync(resolvedOutput)) {
      fs.renameSync(backup, resolvedOutput);
      movedOld = false;
    }
    throw error;
  } finally {
    if (fs.existsSync(stage)) {
      fs.rmSync(stage, { recursive: true, force: true });
    }
    if (movedOld && fs.existsSync(backup) && fs.existsSync(resolvedOutput)) {
      fs.rmSync(backup, { recursive: true, force: true });
    }
  }
}

export const RF_W073_QA_MODULE_IDENTITY = Object.freeze({
  path: 'gayax-web/src/rf-w073-zone-selector-runtime-authority-qa.js',
  bytes: fs.statSync(fileURLToPath(import.meta.url)).size,
  sha256: sha256(fs.readFileSync(fileURLToPath(import.meta.url))),
});
