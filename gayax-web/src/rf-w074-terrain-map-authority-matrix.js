import { createHash } from 'node:crypto';

export const RF_W074_SCHEMA = 'gayax-rf-w074-terrain-map-authority-matrix-v1';
export const RF_W074_MANIFEST_SCHEMA = 'gayax-rf-w074-manifest-v1';
export const RF_W074_WORK_ITEM = 'RF-W074';
export const RF_W074_ISSUE = '#199';
export const RF_W074_ISSUE_NUMBER = 199;
export const RF_W074_ROUND = 177;
export const RF_W074_DATE = '2026-12-20';
export const RF_W074_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W074_TITLE =
  'RF-W074 120/220/320/520 缺失地形与主地图权威资源恢复';
export const RF_W074_STATUS = 'BLOCKED';
export const RF_W074_STATUS_REASON = 'original-authoritative-resource-missing';
export const RF_W074_ZONE_IDS = Object.freeze(['120', '220', '320', '520']);
export const RF_W074_OUTPUT_NAMES = Object.freeze([
  'terrain-map-authority-matrix.json',
  'report.md',
  'manifest.json',
]);

export const RF_W074_FAILURE_CODES = Object.freeze([
  'missing-or-tampered-client-input',
  'missing-or-tampered-server-input',
  'missing-or-tampered-frozen-report',
  'missing-decompile-token',
  'authority-matrix-invariant-violation',
  'manifest-digest-mismatch',
]);

export const RF_W074_FAILURE_FALLBACK = Object.freeze({
  mode: 'fail-closed',
  productMutationAuthorized: false,
  onMissingInput: 'abort before writing any artifact; preserve previous output directory',
  onAuthoritativeResourceMissing:
    'keep terrainAvailable=false; never synthesize tinfo, zero-fill terrain or promote vNNN.raw',
  onLoaderOrAlignmentUncertainty:
    'keep authorityClosed=false and preserve the original runtime oracle requirement',
  onDetailPoolOnlyTexture:
    'treat detailmap DDS as detail-pool evidence only; never promote it to a zone main map',
  onTamperedOutput: 'reject verification and do not overwrite or repair the tampered bundle',
});

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => canonicalJson(entry)).join(',')}]`;
  }
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
    .join(',')}}`;
}

export function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export function parseIndoorText(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('indoor.txt 输入必须是 Buffer');
  }
  const lines = buffer.toString('latin1').replace(/\r/g, '').trim().split('\n');
  const records = lines.filter(Boolean).map((line, index) => {
    const values = line.trim().split(/\s+/).map(Number);
    if (values.length !== 6 || !values.every(Number.isInteger)) {
      throw new Error(`indoor.txt 第 ${index + 1} 行格式无效：${line}`);
    }
    const [zoneId, minX, minY, maxX, maxY, gridSize] = values;
    return {
      zoneId: String(zoneId),
      minX,
      minY,
      maxX,
      maxY,
      gridSize,
    };
  });
  return {
    bytes: buffer.length,
    sha256: sha256(buffer),
    records,
  };
}

const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);

export function parseZonesText(rawBuffer) {
  if (!Buffer.isBuffer(rawBuffer)) {
    throw new TypeError('zones.txt 输入必须是 Buffer');
  }
  const text = new TextDecoder('gbk').decode(rawBuffer).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const records = [];
  let lineIndex = 0;
  while (lineIndex < lines.length) {
    const idLine = lines[lineIndex];
    if (!idLine.trim()) {
      lineIndex += 1;
      continue;
    }
    if (!idLine.startsWith('#')) {
      throw new Error(`zones.txt 第 ${lineIndex + 1} 行不是 #ZoneID：${idLine}`);
    }
    const id = Number(idLine.slice(1));
    const name = lines[lineIndex + 1] ?? '';
    const flagLine = lines[lineIndex + 2] ?? '';
    const typeLine = lines[lineIndex + 3] ?? '';
    const originLine = lines[lineIndex + 4] ?? '';
    const sizeLine = lines[lineIndex + 5] ?? '';
    const [xMin, yMin] = originLine.trim().split(/\s+/).map(Number);
    const [width, height] = sizeLine.trim().split(/\s+/).map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    if (
      !Number.isInteger(id)
      || ![xMin, yMin, width, height].every(Number.isInteger)
      || !PE_TYPE_BITS.has(type)
    ) {
      throw new Error(`zones.txt 记录解析失败：${idLine}`);
    }
    const flags = (flagLine[0] === '1' ? 1 : 0)
      | (flagLine[2] === '1' ? 8 : 0);
    records.push({
      order: records.length,
      orderOneBased: records.length + 1,
      id: String(id),
      name,
      type,
      flags,
      runtimeFlags: flags | PE_TYPE_BITS.get(type),
      xMin,
      yMin,
      width,
      height,
    });
    lineIndex += 6;
  }
  return {
    bytes: rawBuffer.length,
    sha256: sha256(rawBuffer),
    records,
  };
}

export function resolveRawLoaderBranch(selectorRecord) {
  const runtimeFlags = Number(selectorRecord?.runtimeFlags);
  if (!Number.isInteger(runtimeFlags)) {
    throw new TypeError('selectorRecord.runtimeFlags 必须是整数');
  }
  const bit1 = (runtimeFlags & 2) !== 0;
  const bit2 = (runtimeFlags & 4) !== 0;
  const entersDirectEntry = !bit1;
  return {
    function: 'FUN_0057A0E0',
    runtimeFlags,
    runtimeFlagsHex: `0x${runtimeFlags.toString(16)}`,
    bit1,
    bit2,
    entersDirectEntry,
    entersRawAllocationBranch: entersDirectEntry && bit2,
    branchRule:
      'FUN_00587060(bit1)==0 -> direct-entry; FUN_00587080(bit2)!=0 && bit1==0 -> allocate /vNNN.raw',
    consumesClientRawAtKnownDirectEntry:
      entersDirectEntry && bit2 && selectorRecord.rawPresent === true,
  };
}

function authorityReasonFlags({
  server,
  clientRaw,
  loaderBranch,
  crossPath,
  mainMap,
  detailMap,
}) {
  const blockers = [];
  if (!server.height.present) blockers.push('server-height-missing');
  if (!server.tinfo.present) blockers.push('server-tinfo-missing');
  if (server.height.present && !server.tinfo.present) {
    blockers.push('height-only-not-promotable');
  }
  if (clientRaw.present && !loaderBranch.entersRawAllocationBranch) {
    blockers.push('client-raw-not-consumed-by-known-direct-entry-branch');
  }
  if (clientRaw.present && crossPath?.exactRatio === 0) {
    blockers.push('client-raw-cross-path-zero-match');
  }
  if (!mainMap.pngPresent && !mainMap.ddsPresent) {
    blockers.push('zone-main-map-missing');
  }
  if (detailMap.ddsPresent && detailMap.oldZoneReferences.length > 0) {
    blockers.push('detail-pool-id-not-main-map');
  }
  return blockers;
}

export function classifyZoneAuthority(evidence) {
  const zoneId = String(evidence.zoneId);
  const selectorRecord = evidence.selectorRecord;
  if (String(selectorRecord.id) !== zoneId) {
    throw new Error(`selector zoneId mismatch: ${selectorRecord.id} != ${zoneId}`);
  }
  const server = {
    height: evidence.server?.height ?? { present: false, bytes: null, sha256: null, stats: null },
    tinfo: evidence.server?.tinfo ?? { present: false, bytes: null, sha256: null, stats: null },
  };
  const clientRaw = evidence.client?.raw ?? {
    present: false,
    entryName: `/v${zoneId}.raw`,
    bytes: null,
    sha256: null,
    stats: null,
  };
  const loaderBranch = resolveRawLoaderBranch({
    ...selectorRecord,
    rawPresent: clientRaw.present,
  });
  const mainMap = evidence.map?.main ?? {
    pngEntryName: `/base${zoneId}.png`,
    pngPresent: false,
    ddsEntryName: `/base${zoneId}.dds`,
    ddsPresent: false,
  };
  const detailMap = evidence.map?.detail ?? {
    entryName: `/${zoneId}.dds`,
    ddsPresent: false,
    ownDetailInfoPresent: false,
    oldZoneReferences: [],
  };
  const crossPath = evidence.crossPath ?? null;
  const blockers = authorityReasonFlags({
    server,
    clientRaw,
    loaderBranch,
    crossPath,
    mainMap,
    detailMap,
  });
  const terrainAuthorityClosed = Boolean(
    server.height.present
    && server.tinfo.present
    && clientRaw.present
    && clientRaw.coordinateAlignment === 'verified'
    && loaderBranch.entersRawAllocationBranch
    && crossPath?.exactRatio > 0,
  );
  const mapAuthorityClosed = Boolean(mainMap.pngPresent || mainMap.ddsPresent);
  const authorityClosed = terrainAuthorityClosed && mapAuthorityClosed;
  const detailAuthorship =
    detailMap.oldZoneReferences.length > 0
      ? 'referenced-detail-pool-texture'
      : detailMap.ddsPresent
        ? 'unreferenced-detail-pool-texture'
        : 'absent';
  return {
    zoneId,
    name: selectorRecord.name,
    status: authorityClosed ? 'READY-FOR-IMPLEMENTATION' : RF_W074_STATUS,
    authorityClosed,
    terrainAvailable: terrainAuthorityClosed,
    originalParityClaimed: false,
    selector: {
      orderOneBased: selectorRecord.orderOneBased,
      type: selectorRecord.type,
      flags: selectorRecord.flags,
      runtimeFlags: selectorRecord.runtimeFlags,
      rect: {
        xMin: selectorRecord.xMin,
        yMin: selectorRecord.yMin,
        width: selectorRecord.width,
        height: selectorRecord.height,
      },
      indoor: evidence.indoor ?? null,
      loaderBranch,
    },
    terrain: {
      authorityClosed: terrainAuthorityClosed,
      authoritative: terrainAuthorityClosed,
      recoveryClass: evidence.e162?.recoveryClass ?? null,
      serverHeightPresent: server.height.present,
      serverTinfoPresent: server.tinfo.present,
      clientRawPresent: clientRaw.present,
      clientRawConsumedByKnownLoaderBranch:
        loaderBranch.entersRawAllocationBranch && clientRaw.present,
      clientRawCoordinateAlignment:
        clientRaw.coordinateAlignment ?? (
          clientRaw.present ? 'unverified' : 'not-applicable'
        ),
      server: {
        height: server.height,
        tinfo: server.tinfo,
      },
      client: {
        raw: clientRaw,
        sceneNif: evidence.client?.sceneNif ?? null,
        auxiliaryNif: evidence.client?.auxiliaryNif ?? null,
        tob: evidence.client?.tob ?? null,
      },
      crossPath,
      requiredAuthorityEvidence: [
        'server-heightNNN.raw',
        'server-tinfoNNN.raw',
        'verified-client-server-coordinate-alignment',
      ],
      failClosed: true,
      promotionAllowed: false,
      blockers,
    },
    map: {
      authoritative: mapAuthorityClosed,
      main: mainMap,
      detail: {
        ...detailMap,
        authority: detailAuthorship,
      },
      classification: mapAuthorityClosed
        ? 'zone-main-map-present'
        : detailMap.ddsPresent
          ? 'detail-pool-not-zone-main-map'
          : 'no-zone-main-map',
      blockers: mapAuthorityClosed ? [] : ['zone-main-map-missing'],
    },
    currentWeb: evidence.w071
      ? {
          status: evidence.w071.status,
          blockers: evidence.w071.blockers,
          terrainAvailable: evidence.w071.terrainAvailable,
          mapSourceStatus: evidence.w071.mapSourceStatus,
          activationState: evidence.w071.activationState,
        }
      : null,
    evidenceLocators: [
      `etc.grs:/v${zoneId}.raw, /z${zoneId}.NIF, /v${zoneId}.NIF`,
      `info.grs:/z${zoneId}.tob`,
      `map_png.grs:/base${zoneId}.png`,
      `map_dds.grs:/base${zoneId}.dds`,
      `detailmap_dds.grs:/${zoneId}.dds`,
      `detailinfo_dds.grs:old-zone-references-to-${zoneId}`,
      `zones.txt:#${zoneId}`,
      `indoor.txt:${evidence.indoor ? 'present' : 'absent'}`,
      `VMDK:/game/newworld/zoned/height${zoneId}.raw`,
      `VMDK:/game/newworld/zoned/tinfo${zoneId}.raw`,
    ],
  };
}

export function createTerrainMapAuthorityMatrix(evidence) {
  if (!Array.isArray(evidence.zones) || evidence.zones.length !== 4) {
    throw new Error('RF-W074 必须提供恰好 4 个 Active Interior 证据行');
  }
  const zones = evidence.zones.map(classifyZoneAuthority);
  const ids = zones.map((zone) => zone.zoneId);
  if (ids.join(',') !== RF_W074_ZONE_IDS.join(',')) {
    throw new Error(`RF-W074 zone 顺序不符：${ids.join(',')}`);
  }
  const authorityClosedCount = zones.filter((zone) => zone.authorityClosed).length;
  const terrainAuthoritativeCount = zones.filter(
    (zone) => zone.terrain.authoritative,
  ).length;
  const mainMapCount = zones.filter((zone) => zone.map.authoritative).length;
  const status = authorityClosedCount === 4
    ? 'READY-FOR-IMPLEMENTATION'
    : RF_W074_STATUS;
  const productMutationAuthorized = status === 'READY-FOR-IMPLEMENTATION';
  const summary = {
    zoneCount: zones.length,
    authorityClosedCount,
    blockedCount: zones.length - authorityClosedCount,
    terrainAuthoritativeCount,
    terrainUnavailableCount: zones.length - terrainAuthoritativeCount,
    serverHeightPresentIds: zones
      .filter((zone) => zone.terrain.serverHeightPresent)
      .map((zone) => zone.zoneId),
    serverTinfoPresentIds: zones
      .filter((zone) => zone.terrain.serverTinfoPresent)
      .map((zone) => zone.zoneId),
    clientRawPresentIds: zones
      .filter((zone) => zone.terrain.clientRawPresent)
      .map((zone) => zone.zoneId),
    rawLoaderBranchIds: zones
      .filter((zone) => zone.selector.loaderBranch.entersRawAllocationBranch)
      .map((zone) => zone.zoneId),
    mainMapPresentIds: zones
      .filter((zone) => zone.map.authoritative)
      .map((zone) => zone.zoneId),
    detailPoolPresentIds: zones
      .filter((zone) => zone.map.detail.ddsPresent)
      .map((zone) => zone.zoneId),
    w071BlockedIds: zones
      .filter((zone) => zone.currentWeb?.status === RF_W074_STATUS)
      .map((zone) => zone.zoneId),
  };
  return {
    schema: RF_W074_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W074_WORK_ITEM,
    issue: RF_W074_ISSUE,
    issueNumber: RF_W074_ISSUE_NUMBER,
    round: RF_W074_ROUND,
    date: RF_W074_DATE,
    generatedAt: RF_W074_GENERATED_AT,
    title: RF_W074_TITLE,
    status,
    statusReason: status === RF_W074_STATUS
      ? RF_W074_STATUS_REASON
      : 'authoritative-resources-closed',
    evidenceGrade: 'A-resource-identity+A-static-loader/B-runtime-open',
    productChangesApplied: false,
    productMutationAuthorized,
    terrainAvailable: terrainAuthoritativeCount === 4,
    originalParityClaimed: false,
    staticOnly: true,
    runtimeClaim: false,
    scope: {
      zoneIds: [...RF_W074_ZONE_IDS],
      purpose:
        'Recover or fail closed on authoritative terrain and zone main-map sources for 120/220/320/520 without synthesizing resources.',
      excludes: [
        'runtime client execution',
        'D3D8 frame capture',
        'terrain synthesis',
        'product asset mutation',
      ],
    },
    readonlyBoundary: {
      browserUsed: false,
      clientExecuted: false,
      networkUsed: false,
      sshUsed: false,
      serviceStarted: false,
      databaseAccess: false,
      gitWritePerformed: false,
      productSourceModified: false,
      resourceOrImportModified: false,
      outputArtifactsOnlyWritten: true,
    },
    policy: {
      failClosed: true,
      syntheticTerrainPromotionAllowed: false,
      zeroFillPromotionAllowed: false,
      heightOnlyPromotionAllowed: false,
      detailPoolAsMainMapAllowed: false,
      sourceOfTruth: 'original-client-grs-and-server-vmdk-files-plus-frozen-static-reports',
    },
    originalLocator: evidence.originalLocator,
    inputPins: evidence.inputPins,
    clientPackages: evidence.clientPackages,
    serverTerrainInventory: evidence.serverTerrainInventory,
    detailInfoReferenceMatrix: evidence.detailInfoReferenceMatrix,
    zones,
    crossCheck: evidence.crossCheck,
    implementationRequirement: {
      status,
      allowedChanges: productMutationAuthorized
        ? ['importer/terrain assets backed by closed authoritative sources']
        : [],
      forbiddenChanges: [
        'synthesize tinfo from height',
        'promote v220/v320/v520.raw without coordinate and semantic proof',
        'treat detailmap /120.dds,/220.dds,/320.dds as zone main maps',
        'change BLOCKED to PASS without original runtime oracle',
      ],
      requiredBeforeImplementation: [
        'obtain missing authoritative server tinfo120/220/320/520.raw',
        'obtain missing server height120/520.raw and client v120.raw',
        'prove coordinate alignment between client raw and server height/tinfo',
        'prove original runtime consumption for v520.raw outside the known direct-entry branch',
        'identify authoritative main-map entries for all four zones',
      ],
    },
    acceptance: {
      vectors: [
        {
          id: 'W074-A1',
          assertion: 'Every zone remains fail-closed while height/tinfo/alignment/main-map evidence is incomplete.',
        },
        {
          id: 'W074-A2',
          assertion: 'FUN_0057A0E0 branch truth table matches runtimeFlags and direct NIF/raw resource presence.',
        },
        {
          id: 'W074-A3',
          assertion: 'Client GRS, server VMDK and frozen W071/E162 reports reconcile by pinned bytes and SHA-256.',
        },
        {
          id: 'W074-A4',
          assertion: 'Detail-pool textures are never promoted to zone main maps.',
        },
        {
          id: 'W074-A5',
          assertion: 'Generated JSON, Markdown and manifest are deterministic and tamper-evident.',
        },
      ],
      requiredCommands: [
        'node gayax-web/scripts/verify-rf-w074-terrain-map-authority-matrix.mjs --verify',
        'node --test --test-reporter=spec gayax-web/test/rf-w074-terrain-map-authority-matrix.test.js',
      ],
    },
    summary,
    failureCodes: [...RF_W074_FAILURE_CODES],
    failureFallback: RF_W074_FAILURE_FALLBACK,
  };
}

export function validateTerrainMapAuthorityMatrix(matrix) {
  if (!matrix || typeof matrix !== 'object') {
    throw new Error('RF-W074 matrix 必须是对象');
  }
  if (matrix.schema !== RF_W074_SCHEMA || matrix.schemaVersion !== 1) {
    throw new Error('RF-W074 matrix schema 不匹配');
  }
  if (matrix.workItem !== RF_W074_WORK_ITEM || matrix.issueNumber !== RF_W074_ISSUE_NUMBER) {
    throw new Error('RF-W074 work item 身份不匹配');
  }
  if (matrix.staticOnly !== true || matrix.runtimeClaim !== false) {
    throw new Error('RF-W074 必须保持 staticOnly=true 且 runtimeClaim=false');
  }
  if (matrix.productChangesApplied !== false) {
    throw new Error('RF-W074 不得宣称已应用产品修改');
  }
  if (!Array.isArray(matrix.zones) || matrix.zones.length !== 4) {
    throw new Error('RF-W074 必须包含 4 个 zone');
  }
  const zoneIds = matrix.zones.map((zone) => zone.zoneId);
  if (zoneIds.join(',') !== RF_W074_ZONE_IDS.join(',')) {
    throw new Error(`RF-W074 zone 顺序不符：${zoneIds.join(',')}`);
  }
  const authorityClosedCount = matrix.zones.filter(
    (zone) => zone.authorityClosed === true,
  ).length;
  const allClosed = authorityClosedCount === 4;
  if (matrix.status !== (allClosed ? 'READY-FOR-IMPLEMENTATION' : RF_W074_STATUS)) {
    throw new Error('RF-W074 status 与 zone authority 不一致');
  }
  if (matrix.productMutationAuthorized !== allClosed) {
    throw new Error('RF-W074 productMutationAuthorized 与 authority 不一致');
  }
  if (!allClosed && (matrix.terrainAvailable || matrix.statusReason !== RF_W074_STATUS_REASON)) {
    throw new Error('RF-W074 缺失权威资源时必须 fail-closed');
  }
  for (const zone of matrix.zones) {
    if (!allClosed && (zone.terrainAvailable || zone.terrain.authoritative)) {
      throw new Error(`RF-W074 Zone ${zone.zoneId} 不得在缺失权威资源时提升地形`);
    }
    if (!allClosed && (zone.map.authoritative || zone.map.classification === 'zone-main-map-present')) {
      throw new Error(`RF-W074 Zone ${zone.zoneId} 不得把 detail pool 当作主地图`);
    }
    if (zone.selector.loaderBranch.function !== 'FUN_0057A0E0') {
      throw new Error(`RF-W074 Zone ${zone.zoneId} loader branch 定位缺失`);
    }
    const expectedRawBranch =
      !zone.selector.loaderBranch.bit1 && zone.selector.loaderBranch.bit2;
    if (zone.selector.loaderBranch.entersRawAllocationBranch !== expectedRawBranch) {
      throw new Error(`RF-W074 Zone ${zone.zoneId} raw loader 分支真值表错误`);
    }
  }
  if (matrix.policy?.failClosed !== true || matrix.policy?.syntheticTerrainPromotionAllowed !== false) {
    throw new Error('RF-W074 policy 必须禁止合成地形并 fail-closed');
  }
  return true;
}

export function createRfW074Manifest(matrix, documents) {
  validateTerrainMapAuthorityMatrix(matrix);
  const matrixBytes = Buffer.from(stableJson(matrix), 'utf8');
  const reportText = documents.reportText ?? renderRfW074Report(matrix);
  const reportBytes = Buffer.from(reportText, 'utf8');
  return {
    schema: RF_W074_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W074_WORK_ITEM,
    issue: RF_W074_ISSUE,
    round: RF_W074_ROUND,
    generatedAt: RF_W074_GENERATED_AT,
    status: matrix.status,
    statusReason: matrix.statusReason,
    productChangesApplied: false,
    files: [
      {
        name: 'terrain-map-authority-matrix.json',
        bytes: matrixBytes.length,
        sha256: sha256(matrixBytes),
      },
      {
        name: 'report.md',
        bytes: reportBytes.length,
        sha256: sha256(reportBytes),
      },
    ],
  };
}

export function validateRfW074Manifest(manifest, files) {
  if (manifest?.schema !== RF_W074_MANIFEST_SCHEMA || manifest.schemaVersion !== 1) {
    throw new Error('RF-W074 manifest schema 不匹配');
  }
  if (manifest.workItem !== RF_W074_WORK_ITEM || manifest.issue !== RF_W074_ISSUE) {
    throw new Error('RF-W074 manifest work item 不匹配');
  }
  if (!Array.isArray(manifest.files) || manifest.files.length !== 2) {
    throw new Error('RF-W074 manifest 文件清单不完整');
  }
  for (const entry of manifest.files) {
    const bytes = files?.[entry.name];
    if (!Buffer.isBuffer(bytes)) {
      throw new Error(`RF-W074 manifest 缺少文件：${entry.name}`);
    }
    if (bytes.length !== entry.bytes || sha256(bytes) !== entry.sha256) {
      throw new Error(`RF-W074 产物指纹不匹配：${entry.name}`);
    }
  }
  return true;
}

function formatIdList(ids) {
  return ids.length > 0 ? ids.join(', ') : '无';
}

function bitText(value) {
  return value ? '1' : '0';
}

export function renderRfW074Report(matrix) {
  validateTerrainMapAuthorityMatrix(matrix);
  const lines = [];
  lines.push('---');
  lines.push('work_item: RF-W074');
  lines.push('issue: 199');
  lines.push('round: 177');
  lines.push(`status: ${matrix.status.toLowerCase()}`);
  lines.push('static_only: true');
  lines.push('runtime_claim: false');
  lines.push('product_changes_applied: false');
  lines.push('terrain_available: false');
  lines.push('original_parity_claimed: false');
  lines.push('---');
  lines.push('');
  lines.push(`# ${matrix.title}`);
  lines.push('');
  lines.push('## 结论');
  lines.push('');
  lines.push(
    `- **裁决：${matrix.status} / ${matrix.statusReason}。** 120/220/320/520 的权威地形与 zone 主地图均未闭合，当前禁止修改地形资产或提升 \`terrainAvailable\`。`,
  );
  lines.push(
    `- 服务端 VMDK：仅 220/320 存在 \`heightNNN.raw\`，四区均无 \`tinfoNNN.raw\`；客户端 raw 存在 220/320/520，但 520 不在已知 direct-entry raw 分配分支内。`,
  );
  lines.push(
    '- 主地图：`map_png.grs` 与 `map_dds.grs` 都没有四区条目；`detailmap_dds.grs` 的 `/120.dds`、`/220.dds`、`/320.dds` 只属于 detail pool，不能冒充主地图。',
  );
  lines.push(
    `- 当前 Web 基线保持 W071/E162 的 fail-closed：${formatIdList(matrix.summary.w071BlockedIds)} 仍为 \`BLOCKED\`，本产物未修改任何产品源、导入数据或共享索引。`,
  );
  lines.push('');
  lines.push('## 原版定位与加载分支');
  lines.push('');
  lines.push(
    `- 客户端：\`${matrix.originalLocator.clientBinary.logicalPath}\`，${matrix.originalLocator.clientBinary.bytes} B，SHA-256 \`${matrix.originalLocator.clientBinary.sha256}\`。`,
  );
  for (const fn of matrix.originalLocator.functions) {
    if (fn.vaRange && fn.functionSha256) {
      lines.push(
        `- \`${fn.id}\` ${fn.vaRange}，函数跨度 ${fn.functionBytes} B，跨度 SHA-256 \`${fn.functionSha256}\`。`,
      );
    } else {
      lines.push(`- \`${fn.id}\`：${fn.role ?? fn.function}（${fn.source ?? '静态证据'}）。`);
    }
  }
  lines.push(
    '- 反编译控制流：`FUN_00587060` 读取 runtimeFlags bit1（`& 2`），`FUN_00587080` 读取 bit2（`& 4`）。bit1=0 进入 `FUN_0057A0E0` direct-entry；仅当 bit1=0 且 bit2!=0 时分配 `iVar9*iVar9*2` 并调用 `FUN_0057B2F0` 加载 `/vNNN.raw`。',
  );
  lines.push('');
  lines.push('| Zone | zones.txt type | runtimeFlags | bit1 | bit2 | direct-entry | raw 分配分支 | raw 条目 | 判定 |');
  lines.push('| --- | ---: | ---: | ---: | ---: | --- | --- | --- | --- |');
  for (const zone of matrix.zones) {
    const branch = zone.selector.loaderBranch;
    lines.push(
      `| ${zone.zoneId} | ${zone.selector.type} | 0x${branch.runtimeFlagsHex.slice(2)} | ${bitText(branch.bit1)} | ${bitText(branch.bit2)} | ${branch.entersDirectEntry ? '是' : '否'} | ${branch.entersRawAllocationBranch ? '是' : '否'} | ${zone.terrain.clientRawPresent ? '存在' : '缺失'} | ${zone.terrain.clientRawPresent && !branch.entersRawAllocationBranch ? '资源存在但当前 direct-entry 不消费' : branch.entersRawAllocationBranch ? '加载分支存在，仍缺 tinfo/对齐' : '无 raw 与 tinfo'} |`,
    );
  }
  lines.push('');
  lines.push('## 四区权威资源矩阵');
  lines.push('');
  lines.push('| Zone | 名称 | server height | server tinfo | client raw | raw 对齐 | raw 加载分支 | 地形权威 | 主地图 | detail pool | 结论 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const zone of matrix.zones) {
    lines.push(
      `| ${zone.zoneId} | ${zone.name} | ${zone.terrain.serverHeightPresent ? `有 (${zone.terrain.server.height.bytes} B)` : '缺失'} | ${zone.terrain.serverTinfoPresent ? '有' : '缺失'} | ${zone.terrain.clientRawPresent ? `有 (${zone.terrain.client.raw.bytes} B)` : '缺失'} | ${zone.terrain.clientRawCoordinateAlignment} | ${zone.selector.loaderBranch.entersRawAllocationBranch ? '消费' : '不消费'} | 否 | 缺失 | ${zone.map.detail.ddsPresent ? zone.map.detail.authority : '缺失'} | ${zone.status} |`,
    );
  }
  lines.push('');
  lines.push('## 服务端 VMDK 与客户端 raw 对账');
  lines.push('');
  lines.push(`- 服务端 VMDK：\`${matrix.serverTerrainInventory.logicalPath}\`，目录条目 ${matrix.serverTerrainInventory.directoryEntryCount}，terrain 文件 ${matrix.serverTerrainInventory.terrainFileCount}（height ${matrix.serverTerrainInventory.heightCount} + tinfo ${matrix.serverTerrainInventory.tinfoCount}）。`);
  lines.push(`- Height 存在：${formatIdList(matrix.summary.serverHeightPresentIds)}；Tinfo 存在：${formatIdList(matrix.summary.serverTinfoPresentIds)}；客户端 raw 存在：${formatIdList(matrix.summary.clientRawPresentIds)}。`);
  lines.push('');
  lines.push('| Zone | 服务端 height SHA-256 / 统计 | 服务端 tinfo | 客户端 raw SHA-256 / 统计 | 跨源 exact / within2 | 判定 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const zone of matrix.zones) {
    const height = zone.terrain.server.height;
    const raw = zone.terrain.client.raw;
    const heightText = height.present
      ? `\`${height.sha256}\`；zero=${height.stats.zeroCells}, nonZero=${height.stats.nonZeroCells}, max=${height.stats.maxRaw}`
      : '缺失';
    const rawText = raw.present
      ? `\`${raw.sha256}\`；zero=${raw.stats.zeroCells}, nonZero=${raw.stats.nonZeroCells}, max=${raw.stats.maxRaw}`
      : '缺失';
    const cross = zone.terrain.crossPath;
    const crossText = cross
      ? `${cross.exact}/${cross.comparedNonZero} (${(cross.exactRatio * 100).toFixed(2)}%) / ${cross.within2}/${cross.comparedNonZero} (${(cross.within2Ratio * 100).toFixed(2)}%)`
      : '不适用';
    lines.push(
      `| ${zone.zoneId} | ${heightText} | ${zone.terrain.serverTinfoPresent ? '有' : '缺失'} | ${rawText} | ${crossText} | ${zone.terrain.authorityClosed ? '可实施' : 'BLOCKED'} |`,
    );
  }
  lines.push('');
  lines.push(
    `- 220/320 的 \`heightNNN.raw\` 只是单源高度文件；E162/RF-W059 已将其标为 height-only，不得据 height 合成 tinfo，且 E80/E162 确认客户端 indoor raw 与服务端 height 的 exact 率为 0%。`,
  );
  lines.push(
    `- 520 的 \`/v520.raw\` 存在于 \`etc.grs\`，但 \`zones.txt\` 为 type 0、\`runtimeFlags=0x1\`：bit1=0、bit2=0，因此不进入 \`FUN_0057A0E0\` 的 raw 分配分支；不能因文件名相同就提升为地形。`,
  );
  lines.push('');
  lines.push('## 主地图与 detail pool 边界');
  lines.push('');
  lines.push(`- \`map_png.grs\` 条目 ${matrix.crossCheck.mapPool.mapPngEntryCount}，四区 \`baseNNN.png\` 命中：${formatIdList(matrix.zones.filter((zone) => zone.map.main.pngPresent).map((zone) => zone.zoneId))}。`);
  lines.push(`- \`map_dds.grs\` 条目 ${matrix.crossCheck.mapPool.mapDdsEntryCount}，四区 \`baseNNN.dds\` 命中：${formatIdList(matrix.zones.filter((zone) => zone.map.main.ddsPresent).map((zone) => zone.zoneId))}。`);
  lines.push(`- \`detailinfo_dds.grs\` 仅 ${matrix.crossCheck.mapPool.detailInfoEntryCount} 个旧区文件，不含 \`/120.txt\`..\`/520.txt\`；其旧区记录对四区 detail 编号的反向引用如下。`);
  lines.push('');
  lines.push('| 编号 | detailmap 条目 | 旧区 detailinfo 反向引用 | 权威解释 |');
  lines.push('| --- | --- | --- | --- |');
  for (const zone of matrix.zones) {
    lines.push(
      `| ${zone.zoneId} | ${zone.map.detail.ddsPresent ? `存在 \`/${zone.zoneId}.dds\`` : '缺失'} | ${formatIdList(zone.map.detail.oldZoneReferences)} | ${zone.map.detail.authority} |`,
    );
  }
  lines.push('');
  lines.push('## 与 E162 / W071 正向基线对齐');
  lines.push('');
  lines.push('| Zone | E162 recoveryClass | W071 状态 | W071 terrainAvailable | W071 map source | W071 activation | W074 判定 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  for (const zone of matrix.zones) {
    lines.push(
      `| ${zone.zoneId} | ${zone.terrain.recoveryClass} | ${zone.currentWeb?.status ?? '—'} | ${String(zone.currentWeb?.terrainAvailable)} | ${zone.currentWeb?.mapSourceStatus ?? '—'} | ${zone.currentWeb?.activationState ?? '—'} | ${zone.status} |`,
    );
  }
  lines.push('');
  lines.push('## 实现要求与验收');
  lines.push('');
  lines.push('- 在以下条件同时满足前，允许修改清单为空：');
  for (const item of matrix.implementationRequirement.requiredBeforeImplementation) {
    lines.push(`  - ${item}`);
  }
  lines.push('- 禁止事项：');
  for (const item of matrix.implementationRequirement.forbiddenChanges) {
    lines.push(`  - ${item}`);
  }
  lines.push('');
  for (const vector of matrix.acceptance.vectors) {
    lines.push(`- \`${vector.id}\`：${vector.assertion}`);
  }
  lines.push('');
  lines.push('## 最小只读取证与复跑命令');
  lines.push('');
  lines.push('```powershell');
  lines.push('node gayax-web/scripts/verify-rf-w074-terrain-map-authority-matrix.mjs --verify');
  lines.push('node --test --test-reporter=spec gayax-web/test/rf-w074-terrain-map-authority-matrix.test.js');
  lines.push('# 重新从原版 GRS、VMDK 提取目录与我方冻结报告生成（仅写 W074 输出目录）：');
  lines.push('node gayax-web/scripts/verify-rf-w074-terrain-map-authority-matrix.mjs --write');
  lines.push('```');
  lines.push('');
  lines.push('## 失败回退与边界');
  lines.push('');
  for (const [key, value] of Object.entries(matrix.failureFallback)) {
    if (key === 'mode' || key === 'productMutationAuthorized') continue;
    lines.push(`- \`${key}\`：${value}`);
  }
  lines.push('- 本报告是静态资源/loader 证据裁决，不声称执行过原版客户端、D3D8 oracle 或运行态地形加载；未创建 Git 提交。');
  lines.push('');
  lines.push('## 冻结输入与产物');
  lines.push('');
  for (const pin of matrix.inputPins) {
    lines.push(`- \`${pin.logicalPath}\`：${pin.bytes} B，SHA-256 \`${pin.sha256}\`（${pin.role}）。`);
  }
  lines.push('');
  lines.push(
    `- 四区摘要：server height=${formatIdList(matrix.summary.serverHeightPresentIds)}，server tinfo=${formatIdList(matrix.summary.serverTinfoPresentIds)}，client raw=${formatIdList(matrix.summary.clientRawPresentIds)}，raw 分配分支=${formatIdList(matrix.summary.rawLoaderBranchIds)}，detail pool=${formatIdList(matrix.summary.detailPoolPresentIds)}。`,
  );
  return `${lines.join('\n')}\n`;
}
