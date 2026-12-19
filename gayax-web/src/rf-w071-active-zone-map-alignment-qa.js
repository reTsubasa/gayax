import { createHash } from 'node:crypto';

export const RF_W071_SCHEMA =
  'gayax-rf-w071-active-zone-map-alignment-qa-v1';
export const RF_W071_MANIFEST_SCHEMA =
  'gayax-rf-w071-active-zone-map-alignment-manifest-v1';
export const RF_W071_WORK_ITEM = 'RF-W071';
export const RF_W071_ISSUE = '#193';
export const RF_W071_ROUND = 175;
export const RF_W071_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W071_EVIDENCE_GRADE = 'C';
export const RF_W071_PRODUCT_CHANGES_APPLIED = false;
export const RF_W071_PRODUCT_MUTATION_AUTHORIZED = false;
export const RF_W071_OUTPUT_RELATIVE_PATH =
  'gayax-web/output/forward-rf-w071-active-zone-map-alignment';
export const RF_W071_ACTIVE_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '199',
  '220',
  '221',
  '222',
  '299',
  '320',
  '321',
  '322',
  '399',
  '410',
  '499',
  '520',
  '599',
]);
export const RF_W071_OUTDOOR_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);
export const RF_W071_INTERIOR_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '220',
  '221',
  '222',
  '320',
  '321',
  '322',
  '520',
]);
export const RF_W071_CANONICAL_INTERIOR_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '131',
  '220',
  '221',
  '222',
  '320',
  '321',
  '520',
]);
export const RF_W071_TERRAIN_MISSING_ZONE_IDS = Object.freeze([
  '120',
  '220',
  '320',
  '520',
]);
export const RF_W071_TERRAIN_AUTHORITATIVE_ZERO_ZONE_IDS = Object.freeze([
  '410',
]);
export const RF_W071_ALIAS_MAP = Object.freeze({
  122: '222',
  322: '222',
});
export const RF_W071_STARTER_VILLAGES = Object.freeze([
  Object.freeze({
    nationZoneId: '199',
    nationName: '北海之国',
    starterVillageId: 'gerania-图本萨',
    sourcePortalId: 10101,
  }),
  Object.freeze({
    nationZoneId: '299',
    nationName: '辽野之国',
    starterVillageId: 'esfargo-维奥瓦',
    sourcePortalId: 20101,
  }),
  Object.freeze({
    nationZoneId: '399',
    nationName: '日出之国',
    starterVillageId: 'elrunie-兰蒂',
    sourcePortalId: 30101,
  }),
]);
export const RF_W071_THRESHOLDS = Object.freeze({
  buildingGroundingGapMeters: 3,
  overlapToleranceMeters: 0.5,
  interiorGroundingGapMeters: 0.25,
  highContrastSeamMismatchRatio: 2,
  matrixElevationTolerance: 0.002,
  e162NumericTolerance: 0.0002,
  e162AnchorMaxError: 0.0001,
  w063CameraYawTolerance: 0.0005,
  w063CameraPitchTolerance: 0.0005,
  w063CameraDistanceTolerance: 0.02,
  w063CameraPositionTolerance: 0.5,
  seamBlendWidth: 220,
});
export const RF_W071_W059_STATUS = Object.freeze({
  status: 'absent-alias-unresolved',
  directArtifactCount: 0,
  directArtifactPaths: Object.freeze([]),
  planningReference:
    '地图 3D 几何保真继续由 W060/W059 跟踪',
  rule:
    'W059 仅有规划文档引用、无直接证据产物；不得虚构 W059 报告、计数或与其它 work item 进行未证实的别名映射。',
});
export const RF_W071_EVIDENCE_ARTIFACTS = Object.freeze({
  W028:
    'gayax-web/output/rf-w028-17-zone-fixed-cameras/report.json',
  W029:
    'gayax-web/output/rf-w029-grounding-browser-probe/report.json',
  W032:
    'gayax-web/output/rf-w032-map-seam-diagnostics/report.json',
  W041:
    'gayax-web/output/rf-w041-map-evidence-alignment/alignment-contract.json',
  W049:
    'gayax-web/output/rf-w049-active-zone-grounding/grounding-contract.json',
  W049_RESIDUALS:
    'gayax-web/output/rf-w049-active-zone-grounding/residual-register.json',
  W050:
    'gayax-web/output/rf-w050-active-zone-map-runtime/runtime-gate.json',
  W050_ACTIONABLE:
    'gayax-web/output/rf-w050-active-zone-map-runtime/actionable-diagnostics.json',
  W052_EVALUATOR:
    'gayax-web/src/rf-w052-grounding-regression-qa.js',
  W057:
    'gayax-web/output/rf-w057-all-zone-building-grounding/report.json',
  W060:
    'gayax-web/output/rf-w060-building-terrain-state/report.json',
  W063:
    'gayax-web/output/forward-rf-w063-building-terrain-visual-qa/report.json',
  E142:
    'gayax-web/output/reverse-e142-map-grounding-source-attribution/zone-attribution-matrix.json',
  E144:
    'gayax-web/output/reverse-e144-active-interior-grounding-baseline/active-interior-coverage-matrix.json',
  E148:
    'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/original-transform-elevation-contract.json',
  E148_BRIDGE:
    'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/bridge-semantics-matrix.json',
  E162:
    'gayax-web/output/reverse-e162-terrain-grounding-reconciliation/grounding-reconciliation-matrix.json',
  E163_ROUTE:
    'gayax-web/output/e163-reverse-map-scene/e163-zone-route-portal-boundary.json',
  E163_MATRIX:
    'gayax-web/output/e163-reverse-map-scene/e163-bridge-interior-water-matrix.json',
  E172_VERIFIER:
    'gayax-web/scripts/verify-e172-building-source-elevation-static-matrix-closure.mjs',
  E183_MASTER:
    'gayax-web/output/reverse-e183-zone49-complete-contract/zone49-master-matrix.json',
  E183_COMPOSITION:
    'gayax-web/output/reverse-e183-zone49-complete-contract/large-zone-composition.json',
  E183_TELEPORT:
    'gayax-web/output/reverse-e183-zone49-complete-contract/teleport-interaction-layer-graph.json',
  SCENE_GROUNDING:
    'gayax-web/output/scene-grounding-qa.json',
});
export const RF_W071_ORIGINAL_LOCATOR = Object.freeze({
  clientBinary: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  clientBinarySha256:
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  parentEvidenceIds: Object.freeze([
    'E142',
    'E144',
    'E148',
    'E162',
    'E163',
    'E172',
    'E183',
    'W028',
    'W029',
    'W032',
    'W041',
    'W049',
    'W050',
    'W052',
    'W057',
    'W060',
    'W063',
  ]),
  functions: Object.freeze([
    Object.freeze({
      name: 'FUN_00582f90',
      role: 'load scene transform',
    }),
    Object.freeze({
      name: 'FUN_00582ed0',
      role: 'construct client yaw * axis rotation transform',
    }),
    Object.freeze({
      name: 'FUN_0056f0f0',
      role: 'TOB building source transform/elevation load',
    }),
    Object.freeze({
      name: 'FUN_005b7c90',
      role: 'local/parent SRT composition',
    }),
    Object.freeze({
      name: 'FUN_00611010',
      role: 'explicit NiStencilProperty/tableC cull commit',
    }),
    Object.freeze({
      name: 'FUN_00610620',
      role: 'descriptor read; default receiver chain unresolved',
    }),
  ]),
  unresolved:
    '仍缺原版同机位截图/深度、D3D8 draw-state trace、原版场景碰撞与传送触发运行态；'
    + '当前 Web 固定帧、静态矩阵和 C 级候选不能替代原版 A 级 oracle。',
});
export const RF_W071_FAILURE_CODES = Object.freeze([
  'terrain-missing-four-active-interiors',
  'map-selector-shadowing-or-drift',
  'map-seam-high-contrast-open',
  'canonical-499-composition-and-runtime-drift',
  'portal-gates-unrendered-and-portal-coverage-incomplete',
  'water-runtime-collision-swim-server-unwired',
  'e172-fused-height-delta-109',
  'original-runtime-oracle-missing',
  'w059-evidence-absent-alias-unresolved',
  'no-a-grade-product-fix-authorized',
]);
export const RF_W071_FAILURE_FALLBACK = Object.freeze({
  mode: 'fail-closed-read-only-product',
  productMutationAllowed: false,
  onMissingInput:
    'fail before writing and preserve the previously verified output',
  onMissingTerrain:
    'keep terrainAvailable=false and status=BLOCKED; never replace missing terrain with authoritative zero',
  onUnresolvedOriginalSemantics:
    'retain source transforms, source elevation, texture state and collision; emit FAIL/C',
  onTamperedOrMissingArtifact:
    'verify returns mismatches=1 exit code and refuses PASS',
  onMalformedTamperedOrMissingInput:
    'exit code 2 before any product or artifact write',
});
export const RF_W071_ACCEPTANCE_VECTORS = Object.freeze([
  Object.freeze({
    id: 'V-W071-01',
    title: '17 Active Zone 身份、归属与 W059 边界',
    assertions: Object.freeze([
      '17/17 Active Zone 全覆盖：6 室外、11 室内、9 canonical interior',
      'E183 49 Zone 分区为 17 active / 29 legacy / 1 shadow 420 / 2 placeholders',
      '三新手村锚点为 199 图本萨、299 维奥瓦、399 兰蒂',
      'W059 直接证据缺失且别名未解析，不伪造报告或计数',
    ]),
  }),
  Object.freeze({
    id: 'V-W071-02',
    title: '静态接地、重叠、溢出与地形可用性',
    assertions: Object.freeze([
      '室外 1,098 实例；平衡接地候选 1,154 = 290 浮空 / 848 穿地 / 47 不均 / 52 桥',
      '重叠候选 3,369 = 609 室外 + 2,760 室内；溢出 10；unresolved 5',
      'E162 12,873 行、4,558 候选、77,486 数值比较 0 mismatch',
      '缺失地形 120/220/320/520 保持 BLOCKED；410 为独立 authoritative-zero',
    ]),
  }),
  Object.freeze({
    id: 'V-W071-03',
    title: '运行态与建筑源高程复算',
    assertions: Object.freeze([
      'W052 原始 1/3 checks PASS、室内 6/11 PASS；其中 4 PASS 被缺地形遮蔽，必须标记 BLOCKED',
      'W052 camera eye 位于 299:z201:47 桥 AABB 内 16.9462m；室内 122/131/222/321/322 失败',
      'E172 1,761/1,761 PASS；Zone 499 z400 27 建筑中 26 非桥建筑距地形至少 +4.36384m',
      'W063 5/5 真实 GPU 固定帧命中并保留源高程，但原版同机位对照仍 open',
    ]),
  }),
  Object.freeze({
    id: 'V-W071-04',
    title: '地图分片、选择器与接缝',
    assertions: Object.freeze([
      'W032 17/17 运行态稳定；legacy 29 seams / canonical 499 32 seams',
      '高对比焦点接缝 199=21.95、299=3.06、499=2.35 均超过阈值 2',
      '499 的 407/410 在 DDS=2.47、PNG=2.35；canonical 11 层覆盖率 0.5',
      'E183 选择器在 11 室内不可选、3 父区矩形漂移、499 被 400 遮蔽、599 需修正 +10 chunks',
    ]),
  }),
  Object.freeze({
    id: 'V-W071-05',
    title: '传送图、Portal 与水体边界',
    assertions: Object.freeze([
      'ZoningPoint 110 行 / 50 节点 / 110 directed；Active 34 directed / 17 reciprocal pairs',
      'Active raw 16 节点 + 410 isolated；499↔410 为 combined-zone 映射边；票券方向 199↔599 共 2 条',
      '36 gates 仅 4 direct / 6 heuristic / 26 no-evidence，Web rendered=0；Portal 42 行仅 3 Active 目的地',
      '水体 captured 4、manifest-only 2、visible 3、blocked 410 1、runtime/collision/swim/server 均未闭合',
    ]),
  }),
  Object.freeze({
    id: 'V-W071-06',
    title: 'Fail-closed 与可验证产物',
    assertions: Object.freeze([
      '报告固定 FAIL/C、productChangesApplied=false、productMutationAuthorized=false',
      '24 个输入固定 bytes/SHA-256；缺失、篡改或畸形输入在写前以退出码 2 拒绝',
      'report.json/report.md/manifest.json 精确集合；verify 匹配退出 0、漂移退出 1',
      'W072+ 队列按优先级确定性排序，每项含原版证据、实现要求、验收与失败回退',
    ]),
  }),
]);

const ACTIVE_ZONE_SET = new Set(RF_W071_ACTIVE_ZONE_IDS);
const OUTDOOR_ZONE_SET = new Set(RF_W071_OUTDOOR_ZONE_IDS);
const MISSING_TERRAIN_SET = new Set(RF_W071_TERRAIN_MISSING_ZONE_IDS);
const STARTER_BY_ZONE = new Map(
  RF_W071_STARTER_VILLAGES.map((entry) => [
    entry.nationZoneId,
    entry,
  ]),
);
const QUEUE_CATEGORY_ORDER = new Map([
  ['terrain-authority', 10],
  ['selector-authority', 20],
  ['canonical-499-seams', 30],
  ['portal-runtime', 40],
  ['original-runtime-oracle', 50],
  ['w059-alias-resolution', 60],
  ['building-grounding', 100],
  ['footprint-overlap', 110],
  ['tob-integrity', 120],
  ['seam-repair', 130],
  ['water-runtime', 140],
]);

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function round(value, digits = 4) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function numericOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function mapByZoneId(rows) {
  return new Map((rows ?? []).map((row) => [String(row.zoneId), row]));
}

function requireZoneRow(map, zoneId, label) {
  const row = map.get(String(zoneId));
  if (!row) throw new Error(`${label} missing zone ${zoneId}`);
  return row;
}

function compareStrings(left, right) {
  return String(left).localeCompare(String(right));
}

function compareZoneIds(left, right) {
  return Number(left) - Number(right);
}

function uniqueSorted(values, comparator = compareStrings) {
  return [...new Set(values.map(String))].sort(comparator);
}

function rectObject(rect) {
  if (!rect) return null;
  const value = rect.x !== undefined
    ? {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    }
    : {
      xMin: rect.xMin ?? rect.minX,
      yMin: rect.yMin ?? rect.minY,
      xMaxExclusive: rect.xMaxExclusive ?? rect.maxX,
      yMaxExclusive: rect.yMaxExclusive ?? rect.maxY,
    };
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      numericOrNull(entry),
    ]),
  );
}

function compactCandidateBase(candidate) {
  return {
    instanceId: candidate.instanceId ?? null,
    assetId: candidate.assetId ?? null,
    assetClass: candidate.assetClass ?? null,
  };
}

function compactGroundingCandidate(candidate, rank) {
  if (candidate.domain === 'outdoor') {
    return {
      rank,
      domain: candidate.domain,
      zoneId: String(candidate.zoneId),
      instanceId: candidate.instanceId,
      assetId: candidate.assetId,
      assetClass: candidate.assetClass,
      sourceZoneId: candidate.sourceZoneId ?? null,
      placementPolicy: candidate.placementPolicy ?? null,
      elevationWorld: numericOrNull(candidate.elevationWorld),
      originTerrainZ: numericOrNull(candidate.originTerrainZ),
      supportGapMin: numericOrNull(candidate.supportGapMin),
      supportGapMax: numericOrNull(candidate.supportGapMax),
      penetrationDepthMeters: numericOrNull(
        candidate.penetrationDepthMeters,
      ),
      floatingGapMeters: numericOrNull(candidate.floatingGapMeters),
      severityMeters: numericOrNull(candidate.severityMeters),
      triggerCodes: [...(candidate.triggerCodes ?? [])].sort(),
      triagePriority: candidate.triage?.priority ?? null,
      triageBucket: candidate.triage?.bucket ?? null,
      reasonCodes: [...(candidate.triage?.reasonCodes ?? [])].sort(),
      evidenceGrade: candidate.evidenceGrade ?? null,
    };
  }
  return {
    rank,
    domain: candidate.domain,
    zoneId: String(candidate.zoneId),
    assetZoneId: String(candidate.assetZoneId ?? candidate.zoneId),
    recordIndex: candidate.recordIndex,
    type: candidate.type,
    id: candidate.id,
    coordinates: candidate.coordinates ?? null,
    elevationWorld: numericOrNull(candidate.elevationWorld),
    terrainZ: numericOrNull(candidate.terrainZ),
    signedDeltaMeters: numericOrNull(candidate.signedDeltaMeters),
    absoluteDeltaMeters: numericOrNull(candidate.absoluteDeltaMeters),
    triggerCodes: [...(candidate.triggerCodes ?? [])].sort(),
    evidenceGrade: candidate.evidenceGrade ?? null,
    rule: candidate.rule ?? null,
  };
}

function groundingSeverity(candidate) {
  if (candidate.domain === 'outdoor') {
    return Math.abs(
      numericOrNull(candidate.severityMeters)
        ?? numericOrNull(candidate.supportGapMin)
        ?? 0,
    );
  }
  return Math.abs(
    numericOrNull(candidate.absoluteDeltaMeters)
      ?? numericOrNull(candidate.signedDeltaMeters)
      ?? 0,
  );
}

function groundingTieKey(candidate) {
  if (candidate.domain === 'outdoor') {
    return `${candidate.instanceId}|${candidate.assetId ?? ''}`;
  }
  return `${candidate.zoneId}|${candidate.recordIndex}|${candidate.type}|${candidate.id}`;
}

export function sortGroundingCandidates(candidates) {
  return [...candidates].sort((left, right) => {
    const severity = groundingSeverity(right) - groundingSeverity(left);
    if (severity !== 0) return severity;
    return compareStrings(
      groundingTieKey(left),
      groundingTieKey(right),
    );
  });
}

function overlapSeverity(candidate) {
  if (candidate.domain === 'outdoor') {
    return Math.abs(
      numericOrNull(candidate.overlap?.volume)
        ?? numericOrNull(candidate.overlap?.maxExtent)
        ?? 0,
    );
  }
  return Math.abs(
    numericOrNull(candidate.threshold)
      ?? numericOrNull(candidate.centerDistance)
      ?? 0,
  );
}

function overlapTieKey(candidate) {
  return `${candidate.domain}|${candidate.pairId}`;
}

export function sortOverlapCandidates(candidates) {
  return [...candidates].sort((left, right) => {
    const priorityLeft = left.triage?.priority ?? '';
    const priorityRight = right.triage?.priority ?? '';
    const priorityOrder = priorityLeft.localeCompare(priorityRight);
    if (priorityOrder !== 0) return priorityOrder;
    const severity = overlapSeverity(right) - overlapSeverity(left);
    if (severity !== 0) return severity;
    return compareStrings(
      overlapTieKey(left),
      overlapTieKey(right),
    );
  });
}

function compactOverlapCandidate(candidate, rank) {
  if (candidate.domain === 'outdoor') {
    return {
      rank,
      domain: candidate.domain,
      zoneId: String(candidate.zoneId),
      pairId: candidate.pairId,
      pairType:
        candidate.pairType ?? candidate.triage?.pairType ?? 'untriaged',
      left: compactCandidateBase(candidate.left ?? {}),
      right: compactCandidateBase(candidate.right ?? {}),
      overlap: {
        x: numericOrNull(candidate.overlap?.x),
        y: numericOrNull(candidate.overlap?.y),
        z: numericOrNull(candidate.overlap?.z),
        maxAxis: candidate.overlap?.maxAxis ?? null,
        maxExtent: numericOrNull(candidate.overlap?.maxExtent),
        volume: numericOrNull(candidate.overlap?.volume),
      },
      triagePriority: candidate.triage?.priority ?? 'untriaged',
      triageBucket: candidate.triage?.bucket ?? 'untriaged',
      reasonCodes: [...(candidate.triage?.reasonCodes ?? [])].sort(),
      evidenceGrade: candidate.evidenceGrade ?? null,
    };
  }
  return {
    rank,
    domain: candidate.domain,
    zoneId: String(candidate.zoneId),
    pairId: candidate.pairId,
    typePair: candidate.typePair ?? 'unknown|unknown',
    first: candidate.first ?? null,
    second: candidate.second ?? null,
    deltaX: numericOrNull(candidate.deltaX),
    deltaZ: numericOrNull(candidate.deltaZ),
    threshold: numericOrNull(candidate.threshold),
    centerDistance: numericOrNull(candidate.centerDistance),
    gapMeters: round(
      (numericOrNull(candidate.centerDistance) ?? 0)
        - (numericOrNull(candidate.threshold) ?? 0),
      4,
    ),
    classification: candidate.classification ?? null,
    triagePriority: 'interior-untriaged',
    evidenceGrade: candidate.evidenceGrade ?? null,
  };
}

function aggregateTriggerCounts(candidates) {
  const counts = {
    supportFloating: 0,
    terrainPenetration: 0,
    unevenSupport: 0,
    bridgeCandidate: 0,
  };
  for (const candidate of candidates) {
    for (const key of Object.keys(counts)) {
      if (candidate.triggers?.[key] === true) counts[key] += 1;
    }
  }
  return counts;
}

function aggregateOverlapPriorities(candidates) {
  const counts = {};
  for (const candidate of candidates) {
    const key = candidate.domain === 'interior'
      ? 'interior-untriaged'
      : String(candidate.triage?.priority ?? 'untriaged');
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) => (
      compareStrings(left, right)
    )),
  );
}

function compactGate(gate) {
  return {
    code: gate.code,
    zoneId: String(gate.zoneId),
    destinationZoneId: String(gate.destinationZoneId),
    zpid: gate.zpid ?? null,
    evidenceClass: gate.evidenceClass,
    anchorPortalId: gate.anchorPortalId ?? null,
    exactAnchor: gate.exactAnchor === true,
    currentWebModelId: gate.currentWebModelId ?? null,
    currentWebMismatch: gate.currentWebMismatch === true,
    rendered: gate.rendered === true,
    visible: gate.visible === true,
    visibleInWorld: gate.visibleInWorld === true,
    runtimeClosed: gate.runtimeClosed === true,
    runtimeOpenComponentCount:
      numericOrNull(gate.runtimeOpenComponentCount),
    ticketRequired: gate.ticket?.required === true,
    ticketRawNeedItemId: numericOrNull(gate.ticket?.rawNeedItemId),
    ticketRuntimeEnforcementStatus:
      gate.ticket?.runtimeEnforcementStatus ?? null,
    routeDirectionId: gate.routeDirectionId ?? null,
  };
}

function compactZoningEdge(edge) {
  return {
    zpid: edge.zpid,
    sourceZoneId: String(edge.sourceZoneId),
    targetZoneId: String(edge.targetZoneId),
    edgeClass: edge.edgeClass,
    ticketRequired: edge.ticketRequired === true,
    needItemId: edge.needItemId ?? 0,
    needItemTypeLabel: edge.needItemTypeLabel ?? null,
    sourceBounds: edge.sourceBounds ?? null,
    destinationOffset: edge.destinationOffset ?? null,
    priority: edge.priority ?? null,
  };
}

function compactPortalDestination(row) {
  return {
    portalId: row.portalId,
    portalName: row.portalName ?? null,
    destinationZoneId: String(row.destinationZoneId),
    destinationClassification: row.destinationClassification,
    activeDestination: row.activeDestination === true,
    consumedBy: row.consumedBy ?? null,
    consumedByCurrentWeb: row.consumedByCurrentWeb === true,
    area: row.area,
    radius: row.radius,
    x: row.x,
    y: row.y,
    z: row.z,
    semantics: row.semantics,
    runtimeTriggerClosed: row.runtimeTriggerClosed === true,
    recordSha256: row.recordSha256,
  };
}

function compactW029Probe(probe) {
  const classification = probe.classification ?? {};
  return {
    id: probe.id,
    zoneId: String(probe.zoneId),
    status: classification.status ?? null,
    policyDisposition: classification.policyDisposition ?? null,
    visualDefectStatus: classification.visualDefectStatus ?? null,
    confirmedVisibleDefect:
      classification.confirmedVisibleDefect === true,
    evidenceGrade: classification.evidenceGrade ?? null,
    openReason: classification.openReason ?? null,
  };
}

function compactW063Probe(probe) {
  const screen = probe.plan?.w060Screen ?? {};
  const screenshot = probe.observed?.screenshot ?? null;
  return {
    id: probe.id,
    zoneId: String(probe.zoneId),
    instanceId: probe.instanceId,
    assetId: probe.assetId,
    title: probe.title,
    sourceElevationWorld: numericOrNull(screen.elevationWorld),
    anchorTerrainZ: numericOrNull(screen.anchorTerrainZ),
    anchorGap: numericOrNull(screen.anchorGap),
    footprintXzAabb: screen.footprintXzAabb ?? null,
    terrainGrid: screen.grid ?? null,
    observedCamera:
      probe.observed?.camera
        ? {
          yaw: numericOrNull(probe.observed.camera.yaw),
          pitch: numericOrNull(probe.observed.camera.pitch),
          distance: numericOrNull(probe.observed.camera.distance),
          effectiveDistance: numericOrNull(
            probe.observed.camera.effectiveDistance,
          ),
          target: probe.observed.camera.target ?? null,
          eye: probe.observed.camera.eye ?? null,
        }
        : null,
    targetModel: probe.observed?.environmentModel ?? null,
    screenshot: screenshot
      ? {
        path: screenshot.path ?? null,
        width: screenshot.width ?? null,
        height: screenshot.height ?? null,
        bytes: screenshot.bytes ?? null,
        sha256: screenshot.sha256 ?? null,
      }
      : null,
    checks: probe.checks ?? null,
    classification: probe.classification ?? null,
  };
}

function compactW049Route(route) {
  if (!route) return null;
  return {
    category: route.category ?? null,
    starterVillageId: route.starterVillageId ?? null,
    startZoneId: route.startZoneId ? String(route.startZoneId) : null,
    plannedPath: (route.plannedPath ?? []).map(String),
    routeReached: route.routeReached === true,
    fixedCameraContract: route.fixedCameraContract === true,
    routeText: route.routeText ?? null,
    ticket: route.ticket ?? null,
  };
}

function compactW028Route(route) {
  if (!route) return null;
  return {
    starterVillageId: route.starterVillageId ?? null,
    startZoneId: route.startZoneId ? String(route.startZoneId) : null,
    plannedPath: (route.plannedPath ?? []).map(String),
    visited: (route.visited ?? []).map(String),
    routeHopText: route.routeHopText ?? null,
    routeText: route.routeText ?? null,
    ticket: route.ticket ?? null,
  };
}

function compactMap(zoneMap) {
  return {
    activationState: zoneMap.activationState,
    baseMapLayerCount: zoneMap.baseMapLayerCount,
    clientMapStatus: zoneMap.clientMapStatus,
    composition: zoneMap.composition,
    coverageRatio: numericOrNull(zoneMap.coverageRatio),
    hasTerrainFallback: zoneMap.hasTerrainFallback === true,
    mapSourceLayerCount: zoneMap.mapSourceLayerCount,
    mapSourceStatus: zoneMap.mapSourceStatus,
    rendererLayerCount: zoneMap.rendererLayerCount,
    runtimeLayerCount: zoneMap.runtimeLayerCount,
    sourceField: zoneMap.sourceField,
    textureAuthorityLayerCount: zoneMap.textureAuthorityLayerCount,
  };
}

function compactSelector(selector) {
  if (!selector) return null;
  return {
    anomaly: selector.anomaly ?? null,
    selectorEligible: selector.selectorEligible === true,
    declaredRect: rectObject(selector.declaredRect),
    mappedZoneDataRect: rectObject(selector.mappedZoneDataRect),
    correctedSelectorRect: rectObject(selector.correctedSelectorRect),
    rawRectMatchesMappedZoneData:
      selector.rawRectMatchesMappedZoneData === true,
    ownCenterProbe: selector.ownCenterProbe ?? null,
    flags: selector.flags,
    runtimeFlags: selector.runtimeFlags,
    type: selector.type,
    typeBits: selector.typeBits,
    orderOneBased: selector.orderOneBased,
    zoneId: selector.zoneId,
  };
}

function compactFocusSeam(focusSeam, threshold) {
  if (!focusSeam) return null;
  const ratio = numericOrNull(focusSeam.mismatchRatio);
  return {
    worldZoneId: String(focusSeam.worldZoneId),
    layers: (focusSeam.layers ?? []).map(String),
    layerIndices: focusSeam.layerIndices ?? [],
    axis: focusSeam.axis,
    coordinate: focusSeam.coordinate,
    segment: focusSeam.segment ?? null,
    samples: focusSeam.samples,
    rawSeamMeanAbsRgb: numericOrNull(focusSeam.rawSeamMeanAbsRgb),
    rawSeamMaxAbsRgb: numericOrNull(focusSeam.rawSeamMaxAbsRgb),
    nearbyEdgeGradientMeanAbsRgb: numericOrNull(
      focusSeam.nearbyEdgeGradientMeanAbsRgb,
    ),
    mismatchRatio: ratio,
    threshold,
    highContrast: ratio !== null && ratio >= threshold,
  };
}

function compactWater(w050Water, w049Zone) {
  const source = w049Zone?.water ?? {};
  const active = source.active ?? {};
  return {
    applicable: w050Water.applicable === true,
    status: w050Water.status,
    eligibleCount: w050Water.eligibleCount,
    blockedCount: w050Water.blockedCount,
    blockedNifIds: [...(w050Water.blockedNifIds ?? [])],
    placementPolicy: w050Water.placementPolicy ?? null,
    scenarioIds: [...(w050Water.scenarioIds ?? [])],
    w037Captured: w050Water.w037Captured === true,
    realtimeWaterWired: w050Water.realtimeWaterWired === true,
    collisionWired: w050Water.collisionWired === true,
    swimmingWired: w050Water.swimmingWired === true,
    serverWaterEntities: w050Water.serverWaterEntities === true,
    zeroIsNotCoverageEvidence:
      w050Water.zeroIsNotCoverageEvidence === true,
    w049Status: source.status ?? null,
    runtimeVisible: numericOrNull(
      source.runtimeVisible ?? active.runtimeVisible,
    ),
    runtimeVisibleCount: numericOrNull(
      source.runtimeVisibleCount ?? active.runtimeVisibleCount,
    ),
    blockers: source.blocker
      ? [source.blocker]
      : [...(active.blockers ?? [])],
  };
}

function compactToolEvidenceLocators(zoneId, {
  isOutdoor,
  w029Probes,
  w063Probes,
}) {
  return {
    originalStatic: [
      `E142:zones[zoneId=${zoneId}]`,
      `E144:zones[zoneId=${zoneId}]`,
      'E148:original-transform-elevation-contract',
      `E162:mappingRows[zoneId=${zoneId}]`,
      `E163:zone-route-portal-boundary[zoneId=${zoneId}]`,
      'E172:zone499-z400-building-source-elevation',
      `E183:zone49-master-matrix[zoneId=${zoneId}]`,
    ],
    currentWebStatic: [
      `W028:zones[route/starter/camera,zoneId=${zoneId}]`,
      `W032:zones[seam/composition,zoneId=${zoneId}]`,
      `W041:alignment-contract[zoneId=${zoneId}]`,
      `W049:activeZones[zoneId=${zoneId}]`,
      `W050:zones[zoneId=${zoneId}]`,
      `W052:grounding-regression[zoneId=${zoneId}]`,
      `W057:zones[zoneId=${zoneId}]`,
      ...(isOutdoor
        ? [`W060:terrainDecomposition.byZone.${zoneId}`]
        : []),
    ],
    currentWebRuntime: [
      `W028:zones[zoneId=${zoneId}]`,
      `W032:zones[zoneId=${zoneId}]`,
      ...(w029Probes.length > 0
        ? [`W029:probes[zoneId=${zoneId}]`]
        : []),
      ...(w063Probes.length > 0
        ? [`W063:probes[zoneId=${zoneId}]`]
        : []),
    ],
  };
}

function buildBaselineSnapshots(inputs, derived) {
  const {
    w041,
    w049Contract,
    w050Gate,
    w050Actionable,
    w028,
    w029,
    w032,
    e142,
    e144,
    e148Contract,
    e162,
    e163Route,
    e163Matrix,
    e183Master,
    e183Composition,
    e183Teleport,
    w057,
    w060,
    w063,
  } = inputs;
  return {
    W041: {
      status: w041.status,
      summary: w041.summary,
      coverage: {
        activeZoneCount: w041.activeSet.activeZoneCount,
        outdoorZoneCount: w041.activeSet.outdoorZoneCount,
        interiorZoneCount: w041.activeSet.interiorZoneCount,
        canonicalInteriorSceneCount:
          w041.activeSet.canonicalInteriorSceneCount,
        aliasRouteCount: w041.activeSet.aliasRouteCount,
      },
    },
    W049: {
      status: w049Contract.status,
      summary: w049Contract.summary,
      activeSet: w049Contract.activeSet,
      runtimeBoundary: w049Contract.runtimeBoundary,
    },
    W050: {
      status: w050Gate.status,
      assertionsPassed: w050Gate.assertionsPassed,
      assertionsTotal: w050Gate.assertionsTotal,
      summary: w050Gate.summary,
      openBlockerQueueItems:
        w050Actionable.blockerQueue?.length ?? 0,
    },
    W028: {
      status: w028.status,
      summary: w028.summary,
      determinism: w028.determinism,
    },
    W029: {
      status: w029.status,
      summary: w029.summary,
    },
    W032: {
      status: w032.status,
      summary: w032.summary,
    },
    W052: {
      status: derived.w052.status,
      summary: derived.w052.summary,
    },
    W057: {
      status: w057.status,
      evidenceGrade: w057.evidenceGrade,
      summary: w057.summary,
    },
    W060: {
      status: w060.status,
      evidenceGrade: w060.evidenceGrade,
      summary: {
        zonesEvaluated: w060.summary.zonesEvaluated,
        rawCandidateCount: w060.summary.rawCandidateCount,
        candidateClassCounts: w060.summary.candidateClassCounts,
        candidateZoneCounts: w060.summary.candidateZoneCounts,
        decompositionCounts: w060.summary.decompositionCounts,
        supportGap: w060.summary.supportGap,
        rawParity: w060.summary.rawParity,
        nifStateCensus: w060.summary.nifStateCensus,
        defaultPropertyDescriptorChainStatus:
          w060.summary.defaultPropertyDescriptorChainStatus,
      },
    },
    W063: {
      status: w063.status,
      evidenceGrade: w063.evidenceGrade,
      summary: w063.summary,
      failureCodes: w063.failureCodes,
    },
    E142: {
      status: e142.status,
      coverage: e142.coverage,
      aggregate: e142.aggregate,
    },
    E144: {
      status: e144.status,
      coverage: e144.coverage,
      aggregate: {
        footprint: e144.aggregate.footprint,
        type4: e144.aggregate.type4,
        npc: e144.aggregate.npc,
        patrol: e144.aggregate.patrol,
        w023: e144.aggregate.w023,
      },
    },
    E148: {
      status: e148Contract.status,
      conclusions: e148Contract.conclusions,
      binaryFunctions: e148Contract.binaryEvidence.functionSpans.map(
        (entry) => ({
          id: entry.id,
          name: entry.name,
          start: entry.start,
          endInclusive: entry.endInclusive,
          role: entry.role,
          evidenceGrade: entry.evidenceGrade,
        }),
      ),
    },
    E162: {
      status: e162.status,
      summary: e162.summary,
    },
    E163: {
      status: e163Route.status,
      zoningPoints: {
        rawRecordCount: e163Route.zoningPoints.rawRecordCount,
        activeDirectedCount:
          e163Route.zoningPoints.activeDirectedCount,
        reciprocalPairCount:
          e163Route.zoningPoints.reciprocalPairCount,
        reciprocalMissingCount:
          e163Route.zoningPoints.reciprocalMissingCount,
        zone410DirectEdgeCount:
          e163Route.zoningPoints.zone410DirectEdgeCount,
        combinedEdge: e163Route.zoningPoints.combinedEdge,
        combinedUndirectedPairs:
          e163Route.zoningPoints.combinedUndirectedPairs,
        combinedUndirectedEdgeCount:
          e163Route.zoningPoints.combinedUndirectedEdgeCount,
        tickets: e163Route.zoningPoints.tickets,
        starterVillages: e163Route.zoningPoints.starterVillages,
      },
      portalRuntimeBoundary: e163Route.portalRuntimeBoundary,
      water: e163Matrix.water.summary,
      interior: e163Matrix.interior.summary,
    },
    E172: {
      status: derived.e172.status,
      verification: {
        total: derived.e172.verification.total,
        passed: derived.e172.verification.passed,
        failed: derived.e172.verification.failed,
      },
      staticMatrixClosure: {
        productionAlignmentMismatches:
          derived.e172.staticMatrixClosure.productionAlignmentMismatches,
        vertexCount: derived.e172.staticMatrixClosure.vertexCount,
        matrixCompareCount:
          derived.e172.staticMatrixClosure.matrixCompareCount,
        rawTobReference: {
          maxError:
            derived.e172.staticMatrixClosure.rawTobReference.maxError,
        },
        derivedReference: {
          maxError:
            derived.e172.staticMatrixClosure.derivedReference.maxError,
        },
        rendererPath:
          derived.e172.staticMatrixClosure.rendererPath,
      },
      sourceElevation: derived.e172.sourceElevation,
      fusedHeight499Comparison:
        derived.e172.terrainWorldChain.fusedHeight499Comparison,
      residuals: derived.e172.residuals,
    },
    E183: {
      master: {
        status: e183Master.status,
        matrixRowCount: e183Master.matrixRowCount,
        uniqueZoneIdCount: e183Master.uniqueZoneIdCount,
        activeZoneIds: e183Master.activeZoneIds,
        legacySplitZoneIds: e183Master.legacySplitZoneIds,
        shadowZoneIds: e183Master.shadowZoneIds,
        placeholderZoneIds: e183Master.placeholderZoneIds,
        partition: e183Master.partition,
        activeRoles: e183Master.activeRoles,
      },
      composition: {
        status: e183Composition.status,
        familyCount: e183Composition.familyCount,
        mapComposition: e183Composition.mapComposition,
        selectorAudit: {
          selectorEligibleCount:
            e183Composition.selectorAudit.selectorEligibleCount,
          selectorIneligibleCount:
            e183Composition.selectorAudit.selectorIneligibleCount,
          ineligibleZoneIds:
            e183Composition.selectorAudit.ineligibleZoneIds,
          sharedRectCollisions:
            e183Composition.selectorAudit.sharedRectCollisions,
          unreachableEligibleZoneIds:
            e183Composition.selectorAudit.unreachableEligibleZoneIds,
          zone599Correction:
            e183Composition.selectorAudit.zone599Correction,
        },
        seamAudit: e183Composition.seamAudit,
        splitResolverComparison:
          e183Composition.splitResolverComparison,
        terrainArchiveAudit:
          e183Composition.terrainArchiveAudit,
      },
      teleport: {
        status: e183Teleport.status,
        gates: {
          gateCount: e183Teleport.gates.gateCount,
          bindingClassCounts:
            e183Teleport.gates.bindingClassCounts,
          directGateCodes: e183Teleport.gates.directGateCodes,
          heuristicGateCodes: e183Teleport.gates.heuristicGateCodes,
          noEvidenceGateCodes:
            e183Teleport.gates.noEvidenceGateCodes,
          renderedCount: e183Teleport.gates.renderedCount,
          runtimeClosedComponentCount:
            e183Teleport.gates.runtimeClosedComponentCount,
          runtimeOpenComponentCount:
            e183Teleport.gates.runtimeClosedComponentCount,
        },
        portal: {
          rawRowCount: e183Teleport.portal.rawRowCount,
          activeDestinationRowCount:
            e183Teleport.portal.activeDestinationRowCount,
          consumedRowCount: e183Teleport.portal.consumedRowCount,
          unconsumedRowCount: e183Teleport.portal.unconsumedRowCount,
          activeDestinationPortalIds:
            e183Teleport.portal.activeDestinationPortalIds,
          coverageComplete: e183Teleport.portal.coverageComplete,
          destinationAnchorOnly:
            e183Teleport.portal.destinationAnchorOnly,
          formsCrossZoneEdge: e183Teleport.portal.formsCrossZoneEdge,
        },
        zoningPointTable: {
          rawRowCount: e183Teleport.zoningPointTable.rawRowCount,
          nodeCount: e183Teleport.zoningPointTable.nodeCount,
          directedEdgeCount:
            e183Teleport.zoningPointTable.directedEdgeCount,
          undirectedEdgeCount:
            e183Teleport.zoningPointTable.undirectedEdgeCount,
          componentCount:
            e183Teleport.zoningPointTable.componentCount,
          edgeClassCounts:
            e183Teleport.zoningPointTable.edgeClassCounts,
          components: e183Teleport.zoningPointTable.components,
        },
        tickets: e183Teleport.tickets,
      },
    },
  };
}

function buildZoneRow({
  zoneId,
  inputs,
  derived,
  groundingCandidates,
  overlapCandidates,
  gatesBySourceZone,
  portalRowsByDestination,
  zoningEdgesByZone,
  w029ProbesByZone,
  w063ProbesByZone,
}) {
  const {
    w050Gate,
    w050Actionable,
    w028,
    w032,
    w049Contract,
    w057,
    w060,
    w063,
    e142,
    e144,
    e183Master,
    e183Composition,
    e183Teleport,
  } = inputs;
  const w050ById = mapByZoneId(w050Gate.zones);
  const w028ById = mapByZoneId(w028.zones);
  const w032ById = mapByZoneId(w032.zones);
  const w049ById = mapByZoneId(w049Contract.activeZones);
  const w057ById = mapByZoneId(w057.zones);
  const e142ById = mapByZoneId(e142.zones);
  const e144ById = mapByZoneId(e144.zones);
  const e183ById = mapByZoneId(e183Master.rows);
  const z050 = requireZoneRow(w050ById, zoneId, 'W050');
  const z028 = requireZoneRow(w028ById, zoneId, 'W028');
  const z032 = requireZoneRow(w032ById, zoneId, 'W032');
  const z049 = requireZoneRow(w049ById, zoneId, 'W049');
  const z057 = requireZoneRow(w057ById, zoneId, 'W057');
  const z142 = requireZoneRow(e142ById, zoneId, 'E142');
  const z144 = requireZoneRow(e144ById, zoneId, 'E144');
  const z183 = requireZoneRow(e183ById, zoneId, 'E183');
  const isOutdoor = OUTDOOR_ZONE_SET.has(zoneId);
  const missing = MISSING_TERRAIN_SET.has(zoneId);
  const name = z183.name ?? z050.zoneName ?? z028.zoneName ?? zoneId;
  const starter = STARTER_BY_ZONE.get(zoneId) ?? null;
  const waterZone = (w050Actionable.water.zones ?? []).find(
    (entry) => String(entry.zoneId) === zoneId,
  );
  if (!waterZone) throw new Error(`W050 water row missing ${zoneId}`);
  const w052Coverage =
    derived.w052.checks.activeZoneCoverage.rows.find(
      (entry) => String(entry.zoneId) === zoneId,
    );
  if (!w052Coverage) throw new Error(`W052 coverage row missing ${zoneId}`);
  const w052Interior =
    derived.w052.checks.interiorGrounding.results.find(
      (entry) => String(entry.zoneId) === zoneId,
    ) ?? null;
  const cameraIssue =
    String(derived.w052.checks.cameraBridgeAabb.worldId) === zoneId
      ? {
        status: derived.w052.checks.cameraBridgeAabb.status,
        probeId: derived.w052.checks.cameraBridgeAabb.probeId,
        targetInstanceId:
          derived.w052.checks.cameraBridgeAabb.targetInstanceId,
        targetAssetId:
          derived.w052.checks.cameraBridgeAabb.targetAssetId,
        eye: derived.w052.checks.cameraBridgeAabb.eye,
        target: derived.w052.checks.cameraBridgeAabb.target,
        checkedCount:
          derived.w052.checks.cameraBridgeAabb.checkedCount,
        collisionCount:
          derived.w052.checks.cameraBridgeAabb.collisionCount,
        collisions:
          derived.w052.checks.cameraBridgeAabb.collisions,
        failures: derived.w052.checks.cameraBridgeAabb.failures,
      }
      : null;
  const zoneGrounding = groundingCandidates.filter(
    (entry) => String(entry.zoneId) === zoneId,
  );
  const zoneOverlaps = overlapCandidates.filter(
    (entry) => String(entry.zoneId) === zoneId,
  );
  const terrainPresent =
    z049.terrain?.serverTerrainPresent === true
    && z057.terrain?.available === true;
  if (terrainPresent === missing) {
    throw new Error(`terrain availability mismatch for zone ${zoneId}`);
  }
  const selector = compactSelector(z183.clientSelector);
  const focusSeam = compactFocusSeam(
    z032.focusSeam,
    RF_W071_THRESHOLDS.highContrastSeamMismatchRatio,
  );
  const addedPngSeams = (
    e183Composition.seamAudit.pngSeamAugmentation.addedSeams ?? []
  ).filter((entry) => String(entry.worldZoneId) === zoneId);
  const addedDdsSeams = (
    e183Composition.seamAudit.ddsSeamAugmentation.addedSeams ?? []
  ).filter((entry) => String(entry.worldZoneId) === zoneId);
  const canonical499Layer = zoneId === '499'
    ? {
      canonicalLayerCount:
        e183Composition.seamAudit.canonical499LayerCount,
      canonicalLayerZoneIds:
        e183Composition.seamAudit.canonical499Layers,
      coverageRatio:
        e183Composition.seamAudit.canonical499CoverageRatio,
      coveredArea:
        e183Composition.seamAudit.canonical499CoveredArea,
      legacyLayerCount:
        e183Composition.seamAudit.legacy499LayerCount,
      legacyCoverageRatio:
        e183Composition.seamAudit.legacy499CoverageRatio,
      addedPngSeams,
      addedDdsSeams,
      seam407To410:
        e183Composition.seamAudit.seam407To410,
      openResidualIds:
        e183Composition.seamAudit.openResidualIds,
    }
    : zoneId === '410'
      ? {
        standaloneRuntimeLayerCount: 1,
        includedAsCanonical499ExtraLayer:
          e183Composition.mapComposition.canonical499
            .canonicalLayerZoneIds.includes('410'),
        canonical499LayerCount:
          e183Composition.seamAudit.canonical499LayerCount,
        addedPngSeams,
        addedDdsSeams,
        seam407To410:
          e183Composition.seamAudit.seam407To410,
        openResidualIds:
          e183Composition.seamAudit.openResidualIds,
      }
      : null;
  const zoneGates = gatesBySourceZone.get(zoneId) ?? [];
  const incidentEdges = zoningEdgesByZone.get(zoneId) ?? [];
  const activeNeighbors = uniqueSorted(
    incidentEdges
      .map((edge) => (
        edge.sourceZoneId === zoneId
          ? edge.targetZoneId
          : edge.sourceZoneId
      ))
      .filter((neighbor) => ACTIVE_ZONE_SET.has(neighbor)),
    compareZoneIds,
  );
  const allNeighbors = uniqueSorted(
    incidentEdges
      .map((edge) => (
        edge.sourceZoneId === zoneId
          ? edge.targetZoneId
          : edge.sourceZoneId
      ))
      .filter((neighbor) => neighbor !== zoneId),
    compareZoneIds,
  );
  const combinedEdge =
    zoneId === '499' || zoneId === '410'
      ? e183Teleport.zoningPointTable.rows.find(
        (row) => (
          row.sourceZoneId === '499'
          && row.targetZoneId === '410'
        ),
      ) ?? null
      : null;
  const zoneW029Probes = w029ProbesByZone.get(zoneId) ?? [];
  const zoneW063Probes = w063ProbesByZone.get(zoneId) ?? [];
  const rawInteriorStatus = w052Interior?.status ?? null;
  const effectiveInteriorStatus =
    rawInteriorStatus === null
      ? null
      : missing
        ? 'BLOCKED'
        : rawInteriorStatus;
  const w060Zone = isOutdoor
    ? w060.terrainDecomposition.byZone[zoneId]
    : null;
  if (isOutdoor && !w060Zone) {
    throw new Error(`W060 zone aggregate missing ${zoneId}`);
  }
  const worldRow = e183Composition.mapComposition.worldRows.find(
    (entry) => String(entry.worldZoneId) === zoneId,
  ) ?? null;
  const blockers = [];
  if (missing) blockers.push('server-terrain-missing');
  if (rawInteriorStatus === 'FAIL') {
    blockers.push('interior-bounds-grounding-gap');
  }
  if (zoneGrounding.length > 0) {
    blockers.push('grounding-candidates-open');
  }
  if (zoneOverlaps.length > 0) {
    blockers.push('footprint-overlap-candidates-open');
  }
  if (z057.overflowCandidateCount > 0) {
    blockers.push('footprint-overflow-candidates-open');
  }
  if (z057.unresolvedRecordCount > 0) {
    blockers.push('invalid-tob-coordinate');
  }
  if (selector?.anomaly) blockers.push('map-selector-anomaly');
  if (focusSeam?.highContrast || addedPngSeams.some((entry) => entry.highContrast)) {
    blockers.push('high-contrast-map-seam');
  }
  if (
    isOutdoor
    && numericOrNull(z050.map?.coverageRatio) !== null
    && Number(z050.map.coverageRatio) < 1
  ) {
    blockers.push('map-mosaic-coverage-incomplete');
  }
  if (zoneGates.length > 0 && zoneGates.every((gate) => !gate.rendered)) {
    blockers.push('portal-gates-runtime-unrendered');
  }
  if (
    waterZone.applicable
    && !(
      waterZone.realtimeWaterWired
      && waterZone.collisionWired
      && waterZone.swimmingWired
      && waterZone.serverWaterEntities
    )
  ) {
    blockers.push('water-runtime-semantics-open');
  }
  if (zoneId === '499') {
    blockers.push('canonical-499-composition-open');
    blockers.push('e172-fused-height-delta-open');
  }
  if (zoneW063Probes.length > 0) {
    blockers.push('original-same-view-arbitration-open');
  }
  blockers.push('original-runtime-oracle-open');
  const evidenceLocators = compactToolEvidenceLocators(zoneId, {
    isOutdoor,
    w029Probes: zoneW029Probes,
    w063Probes: zoneW063Probes,
  });
  const topGrounding = sortGroundingCandidates(zoneGrounding)
    .slice(0, 3)
    .map((candidate, index) => compactGroundingCandidate(candidate, index + 1));
  const topOverlaps = sortOverlapCandidates(zoneOverlaps)
    .slice(0, 2)
    .map((candidate, index) => compactOverlapCandidate(candidate, index + 1));
  const ticketDirections = e183Teleport.tickets.rows.filter(
    (row) => (
      String(row.sourceZoneId) === zoneId
      || String(row.targetZoneId) === zoneId
    ),
  );
  return {
    zoneId,
    name,
    category: isOutdoor ? 'outdoor' : 'interior',
    activeRole: z183.activeRole,
    status: missing ? 'BLOCKED' : 'FAIL',
    blockers,
    identity: {
      authorityClass: z144.authorityClass ?? null,
      parentZoneId: z183.owner?.familyParentZoneId === null
        ? null
        : String(z183.owner?.familyParentZoneId ?? ''),
      ownershipHostZoneId: z183.owner?.ownershipHostZoneId === null
        ? null
        : String(z183.owner?.ownershipHostZoneId ?? ''),
      runtimeIdentityZoneId:
        String(z183.owner?.runtimeIdentityZoneId ?? zoneId),
      canonicalSceneId: String(
        z050.canonicalSceneId ?? z183.owner?.assetZoneId ?? zoneId,
      ),
      isAlias: z050.isAlias === true,
      aliasOf: Object.hasOwn(RF_W071_ALIAS_MAP, Number(zoneId))
        ? RF_W071_ALIAS_MAP[Number(zoneId)]
        : null,
      starterVillage: starter,
      homeStarterVillageId: z028.route?.starterVillageId ?? null,
    },
    terrain: {
      available: terrainPresent,
      missing,
      authoritativeZero:
        RF_W071_TERRAIN_AUTHORITATIVE_ZERO_ZONE_IDS.includes(zoneId),
      blocker: missing ? 'server-terrain-missing' : null,
      serverTerrainPresent:
        z049.terrain?.serverTerrainPresent === true,
      clientTerrainPresent:
        z049.terrain?.clientTerrainMetadataPresent === true
        || z144.terrain?.clientTerrainPresent === true,
      runtimeGroundY:
        numericOrNull(w052Coverage.runtimeGroundY),
      runtimeGroundAuthoritative: !missing,
      zeroAuthority: z049.terrain?.zeroAuthority ?? null,
      recoveredHeightOnlyPromoted:
        z049.terrain?.heightOnlyRecoveryNotPromoted === true,
      recoveryClass:
        z049.terrain?.e147Recovery?.recoveryClass ?? null,
    },
    selector,
    resources: {
      canonicalSceneId: String(
        z049.resources?.canonicalSceneId
          ?? z050.interiorScene?.assetZoneId
          ?? zoneId,
      ),
      primitives: numericOrNull(z049.resources?.primitives),
      vertices: numericOrNull(z049.resources?.vertices),
      triangles: numericOrNull(z049.resources?.triangles),
      usedTextures: numericOrNull(z049.resources?.usedTextures),
      runtimeTextures: numericOrNull(z049.resources?.runtimeTextures),
      directResources: z183.resources?.direct ?? null,
      effectiveResources: z183.resources?.effective ?? null,
      tob: z049.tob
        ? {
          allRecordCount: z049.tob.allRecordCount ?? null,
          layoutRecordCount: z049.tob.layoutRecordCount ?? null,
          validRecordCount: z049.tob.validRecordCount ?? null,
          invalidRecordCount: z049.tob.invalidRecordCount ?? null,
          bridgeTokenMatchCount:
            z049.tob.bridgeTokenMatchCount ?? null,
        }
        : null,
    },
    route: {
      w028: compactW028Route(z028.route),
      w049: compactW049Route(z049.route),
      w050: z050.route
        ? {
          starterVillageId: z050.route.starterVillageId ?? null,
          startZoneId: z050.route.startZoneId
            ? String(z050.route.startZoneId)
            : null,
          plannedPath: (z050.route.plannedPath ?? []).map(String),
          livePath: (z050.route.livePath ?? []).map(String),
          pathMatches: z050.route.pathMatches === true,
          reachable: z050.route.reachable === true,
          ticket: z050.route.ticket ?? null,
          ticketRequiredHopCount:
            z050.route.ticketRequiredHopCount ?? 0,
        }
        : null,
      w028Checks: z028.checks ?? null,
    },
    map: {
      w050: compactMap(z050.map),
      w032Composition: z032.composition,
      w032RuntimeSelection: z032.runtimeSelection ?? null,
      e183WorldRow: worldRow,
      canonical499Layer,
    },
    seams: {
      applicable: isOutdoor,
      composition: z032.composition,
      focusSeam,
      allW032ChecksPassed:
        Object.values(z032.checks ?? {}).every(Boolean),
      w032Checks: z032.checks ?? null,
      e183AddedPngSeams: addedPngSeams,
      e183AddedDdsSeams: addedDdsSeams,
      canonical499Layer,
    },
    grounding: {
      w057: {
        status: z057.status,
        failureCodes: [...(z057.failureCodes ?? [])],
        terrainStatus: z057.terrain?.status ?? null,
        terrainAvailable: z057.terrain?.available === true,
        terrainMissing: z057.terrain?.missing === true,
        modelCount: z057.modelCount ?? 0,
        instanceCount: z057.instanceCount ?? 0,
        checkedCount: z057.checkedCount ?? 0,
        classCounts: z057.classCounts ?? null,
        triggerCounts: z057.triggerCounts
          ?? aggregateTriggerCounts(zoneGrounding),
        groundingCandidateCount:
          z057.groundingCandidateCount ?? zoneGrounding.length,
        overlapCandidateCount:
          z057.overlapCandidateCount ?? zoneOverlaps.length,
        overflowCandidateCount:
          z057.overflowCandidateCount ?? 0,
        unresolvedRecordCount:
          z057.unresolvedRecordCount ?? 0,
      },
      w060:
        isOutdoor
          ? {
            count: w060Zone.count,
            supportGap: w060Zone.supportGap,
            anchorGap: w060Zone.anchorGap,
            terrainRiseAtWorstVertex:
              w060Zone.terrainRiseAtWorstVertex,
            residualVsAnchorPlusMin:
              w060Zone.residualVsAnchorPlusMin,
            counts: w060Zone.counts,
            categories: w060Zone.categories,
          }
          : null,
      w052: {
        coverage: w052Coverage,
        interior: w052Interior
          ? {
            rawStatus: rawInteriorStatus,
            effectiveStatus: effectiveInteriorStatus,
            terrainAvailable:
              w052Interior.terrainAvailable === true,
            gap: w052Interior.gap,
            side: w052Interior.side,
            groundY: w052Interior.groundY,
            sceneMinY: w052Interior.sceneMinY,
            sceneMaxY: w052Interior.sceneMaxY,
            tolerance: w052Interior.tolerance,
            reason: w052Interior.reason,
            missingTerrainMasksPass: missing
              && rawInteriorStatus === 'PASS',
          }
          : null,
        cameraIssue,
      },
      e142: {
        auditStatus: z142.auditStatus,
        mappedBaselineZone: z142.mappedBaselineZone === true,
        unauditedCountsRepresentZero:
          z142.auditStatus !== 'explicitly-unaudited-active-interior',
        residualIds: [...(z142.residualIds ?? [])],
        auditBoundary: z142.auditBoundary ?? null,
      },
      e144: {
        auditStatus: z144.auditStatus,
        mappedBaselineZone: z144.mappedBaselineZone === true,
        footprint: z144.counts?.footprint ?? null,
        npc: z144.counts?.npc ?? null,
        patrol: z144.counts?.patrol ?? null,
        terrain: z144.counts?.terrain ?? null,
      },
      e162:
        w052Coverage.e162MappingRecordCount > 0
          ? {
            mappingRecordCount:
              w052Coverage.e162MappingRecordCount,
            candidateCount: w052Coverage.e162CandidateCount,
            sourceElevationAuthoritativeCount:
              w052Coverage.sourceElevationAuthoritativeCount,
            terrainAnchoredOriginCount:
              w052Coverage.terrainAnchoredOriginCount,
            bridgeCandidateCount:
              w052Coverage.bridgeCandidateCount,
          }
          : null,
      triggerCounts: aggregateTriggerCounts(zoneGrounding),
      overlapPriorityCounts:
        aggregateOverlapPriorities(zoneOverlaps),
      topGroundingCandidates: topGrounding,
      topOverlapCandidates: topOverlaps,
    },
    probes: {
      w029: zoneW029Probes,
      w063: zoneW063Probes,
      w063ZoneStatus: w063.status ?? null,
    },
    transport: {
      seat: 'active-zone',
      gates: zoneGates.map(compactGate),
      gateCounts: {
        total: zoneGates.length,
        direct: zoneGates.filter(
          (gate) => gate.evidenceClass === 'direct',
        ).length,
        heuristic: zoneGates.filter(
          (gate) => gate.evidenceClass === 'heuristic',
        ).length,
        noEvidence: zoneGates.filter(
          (gate) => gate.evidenceClass === 'no-evidence',
        ).length,
        rendered: zoneGates.filter((gate) => gate.rendered).length,
        runtimeClosed: zoneGates.filter(
          (gate) => gate.runtimeClosed,
        ).length,
      },
      incidentZoningEdges:
        incidentEdges.map(compactZoningEdge),
      activeNeighbors,
      allNeighbors,
      combinedZoneEdge: combinedEdge
        ? compactZoningEdge(combinedEdge)
        : null,
      portalDestinationRows: (
        portalRowsByDestination.get(zoneId) ?? []
      ).map(compactPortalDestination),
      ticketDirections: ticketDirections.map((row) => ({
        directionId: row.directionId,
        from: String(row.from),
        to: String(row.to),
        zpid: row.zpid,
        needItemId: row.needItemId,
        needItemType: row.needItemType,
        needItemTypeLabel: row.needItemTypeLabel,
      })),
    },
    water: compactWater(waterZone, z049),
    evidenceLocators,
    boundaries: [
      'C-static-or-current-web-diagnostic',
      'original-runtime-oracle-open',
      'no-product-mutation-authorized',
      ...(missing ? ['missing-terrain-never-zero'] : []),
    ],
    repairQueueIds: [],
  };
}

function queueItem({
  id,
  priority,
  category,
  zoneIds,
  title,
  originalEvidence,
  implementationRequirement,
  expectedArtifact,
  acceptance,
  failureFallback,
  sequence,
}) {
  return {
    id,
    priority,
    category,
    zoneIds: [...zoneIds],
    title,
    originalEvidence: [...originalEvidence],
    implementationRequirement,
    expectedArtifact,
    acceptance: [...acceptance],
    failureFallback,
    productMutationAuthorized: false,
    sequence,
  };
}

function buildRepairQueue(zoneRows, e183Composition, e183Teleport) {
  const queue = [];
  const selectorAnomalyIds = zoneRows
    .filter((zone) => zone.selector?.anomaly)
    .map((zone) => zone.zoneId);
  queue.push(queueItem({
    id: 'W072-G01',
    priority: 'P0',
    category: 'terrain-authority',
    zoneIds: RF_W071_TERRAIN_MISSING_ZONE_IDS,
    title: '恢复或取得 4 个缺失权威地形的 Active Interior 证据',
    originalEvidence: ['E144', 'E148', 'E183', 'W052', 'W057'],
    implementationRequirement:
      '按原版 height/tinfo 或 A 级等价证据恢复；缺失期间保持 terrainAvailable=false，'
      + '禁止把 Web fallback Y=0 提升为权威地形。',
    expectedArtifact:
      'W072+ terrain recovery evidence、产品差异与版本映射',
    acceptance: [
      '120/220/320/520 逐区给出原版地形证据或继续明确 BLOCKED',
      'W052 不得把无地形 fallback 的 PASS 当作接地通过',
      '不得以合成 tinfo 或零值替代缺失地形',
    ],
    failureFallback:
      '保持 BLOCKED 与 fail-closed；任何缺项不进入产品修复。',
    sequence: 1,
  }));
  queue.push(queueItem({
    id: 'W072-G02',
    priority: 'P0',
    category: 'selector-authority',
    zoneIds: selectorAnomalyIds,
    title: '收口 16 个 Active Zone 的原版地图选择器与分片归属',
    originalEvidence: ['E163', 'E183', 'W028', 'W032', 'W050'],
    implementationRequirement:
      '以原版 zones.txt 顺序、flags、typeBits 与 mapped zone-data rect 为准，解决 11 室内不可选、'
      + '199/299/399 矩形漂移、499 被 400 遮蔽和 599 +10 chunks 修正；不得用 Web 猜测重排。',
    expectedArtifact:
      'selector static oracle + current-vs-original selector matrix + 产品修复/版本映射',
    acceptance: [
      '16 个异常 Zone 的原始 rect、mapped rect、own-center probe 与修正规则逐项固定',
      '499 可由自身面积或综合父区规则到达，410 canonical 共享层边界明确',
      '所有选择器 probe 由脚本复算且与运行态一致',
    ],
    failureFallback:
      '保留现有 legacy/canonical 行为并标记 open，不按视觉猜测改分片。',
    sequence: 2,
  }));
  queue.push(queueItem({
    id: 'W072-G03',
    priority: 'P0',
    category: 'canonical-499-seams',
    zoneIds: ['410', '499'],
    title: '闭合 canonical 499 的 11 层合成、authority/runtime 漂移与 407/410 接缝',
    originalEvidence: ['E140', 'E183', 'W032', 'W050'],
    implementationRequirement:
      '明确原版 499 是否包含 410 层及加载顺序，保留源图方向/比例；'
      + '对齐 authority 10 层与 runtime 11 层漂移，并用原版同机位证据裁决 407/410 高对比接缝。',
    expectedArtifact:
      'canonical 499 composition/seam oracle、运行态同机位对照与版本映射',
    acceptance: [
      '407/410 PNG ratio=2.35、DDS ratio=2.47 与 3 条新增 seam 全部有裁决',
      '499 authority/runtime layer count 与 rendererActivated 状态一致',
      'E140/E183-R10 关闭前报告仍保持 open',
    ],
    failureFallback:
      '保留 11 层运行态与既有 evidence，不以贴图混合掩盖接缝或恢复错误层。',
    sequence: 3,
  }));
  queue.push(queueItem({
    id: 'W072-G04',
    priority: 'P0',
    category: 'portal-runtime',
    zoneIds: RF_W071_ACTIVE_ZONE_IDS,
    title: '收口 36 个 Active Zone gates、Portal 目的地表与票券运行态',
    originalEvidence: ['E163', 'E183', 'W028', 'W049', 'W050'],
    implementationRequirement:
      '绑定原始 ZoningPoint、Portal 目的地落点、实体门模型与触发组件；'
      + '为 4 direct / 6 heuristic / 26 no-evidence gates 建立原版运行态证据，'
      + '并验证 199↔599 票券 2031/2030 的消耗与方向。',
    expectedArtifact:
      '36 gate runtime matrix、Portal trigger/source-zone 映射与票券回归脚本',
    acceptance: [
      '当前 Web rendered=0 的 gate 按证据逐项接入或明确标为不可达',
      'Portal 42 行中 36 unconsumed 行与原版运行态差异归因明确',
      '499↔410 combined-zone 映射与 raw ZoningPoint 边界分列记录',
    ],
    failureFallback:
      '不猜测门坐标或触发时机；未取得原版证据前保持现有传送策略与 open。',
    sequence: 4,
  }));
  queue.push(queueItem({
    id: 'W072-G05',
    priority: 'P0',
    category: 'original-runtime-oracle',
    zoneIds: RF_W071_ACTIVE_ZONE_IDS,
    title: '建立 17 Zone 原版运行态地图/建筑/接缝/碰撞统一 oracle',
    originalEvidence: [
      'E142',
      'E144',
      'E148',
      'E162',
      'E172',
      'E183',
      'W028',
      'W032',
      'W063',
    ],
    implementationRequirement:
      '取得原版同机位截图、D3D8 draw-state、场景碰撞与传送触发 trace，'
      + '按 Zone 建档并与当前 Web 固定相机、源高程矩阵和碰撞结果做 A/B。',
    expectedArtifact:
      '17-zone original runtime capture pack、同机位 A/B 与边界归因报告',
    acceptance: [
      '每个 Zone 均能区分原版设计、当前 Web 漂移和静态候选误报',
      '桥梁桥面/桥墩/引桥、默认 NIF 状态、相机透明与水体语义获得运行态裁决',
      '没有 A 级证据的候选不得转为产品改动',
    ],
    failureFallback:
      '继续保留 source transform/elevation/texture/collision 与 FAIL/C。',
    sequence: 5,
  }));
  queue.push(queueItem({
    id: 'W072-G06',
    priority: 'P0',
    category: 'w059-alias-resolution',
    zoneIds: RF_W071_ACTIVE_ZONE_IDS,
    title: '解析 W059 规划引用与直接证据缺失的别名关系',
    originalEvidence: ['W060', 'W057', 'E148', 'E183'],
    implementationRequirement:
      '回溯 W059 引用来源，确认是否存在独立产物、别名或已被后续 Work Item 取代；'
      + '只有可验证路径和哈希才可建立映射。',
    expectedArtifact:
      'W059 provenance/alias disposition 记录或明确 deprecated 说明',
    acceptance: [
      '不虚构 W059 报告、计数或 zone 行',
      '若存在别名，必须给出路径、字节、SHA-256 与取代关系',
      '后续路线图不再把 W059 当作直接运行态证据',
    ],
    failureFallback:
      '维持 absent-alias-unresolved，禁止推断 W059 内容。',
    sequence: 6,
  }));
  const categoryRank = {
    GROUNDING: 100,
    OVERLAP: 110,
    TOB: 120,
    SEAM: 130,
    WATER: 140,
  };
  let zoneSequence = 100;
  for (const zone of zoneRows) {
    const prefix = `W072-Z${zone.zoneId}`;
    if (
      zone.grounding.w057.groundingCandidateCount > 0
      || zone.grounding.w052.interior?.effectiveStatus === 'FAIL'
    ) {
      zoneSequence += 1;
      queue.push(queueItem({
        id: `${prefix}-GROUNDING`,
        priority: 'P1',
        category: 'building-grounding',
        zoneIds: [zone.zoneId],
        title: `${zone.zoneId} ${zone.name}: 收口接地候选与源高程/地形关系`,
        originalEvidence: [
          'E148',
          'E162',
          'E172',
          'W057',
          'W060',
          'W052',
          ...(zone.probes.w063.length > 0 ? ['W063'] : []),
        ],
        implementationRequirement:
          '逐实例区分原版 source-elevation、terrain-anchored、组/桥子部件语义，'
          + '先取得原版矩阵/碰撞/同机位证据，再决定产品修复。',
        expectedArtifact:
          `${zone.zoneId} grounding disposition matrix、必要产品 patch 与版本映射`,
        acceptance: [
          `当前 ${zone.grounding.w057.groundingCandidateCount} 个 W057 候选与 W052 结果逐项归因`,
          '不得用统一 terrain anchor 或经验 Y offset 覆盖源高程',
          '修复前后 QA 复算和原版 A/B 均可追溯',
        ],
        failureFallback:
          '保留源变换/高程与 C 级候选，不自动施加高度修正。',
        sequence: zoneSequence,
      }));
    }
    if (zone.grounding.w057.overlapCandidateCount > 0) {
      zoneSequence += 1;
      queue.push(queueItem({
        id: `${prefix}-OVERLAP`,
        priority: 'P1',
        category: 'footprint-overlap',
        zoneIds: [zone.zoneId],
        title: `${zone.zoneId} ${zone.name}: 收口 ${zone.grounding.w057.overlapCandidateCount} 个重叠候选`,
        originalEvidence: ['E144', 'W027', 'W057', 'W050'],
        implementationRequirement:
          zone.category === 'outdoor'
            ? '逐对核对实例 AABB/网格与原版碰撞/通行语义，区分群组资产内部细节与真实建筑重叠。'
            : '把室内 footprint AABB 候选转为逐对三角/通道与原版碰撞检查，保留 type4/特殊对象边界。',
        expectedArtifact:
          `${zone.zoneId} overlap triage、三角级或运行态证据与必要修复`,
        acceptance: [
          '所有候选获得原版语义、当前 Web 漂移或非缺陷三类裁决',
          '不得仅凭 AABB 候选择隐藏实例或挪动建筑',
          '修复后重叠候选计数可解释且不新增回归',
        ],
        failureFallback:
          '保留候选为 open，不将 AABB 重叠直接升级为产品缺陷。',
        sequence: zoneSequence,
      }));
    }
    if (
      zone.grounding.w057.overflowCandidateCount > 0
      || zone.grounding.w057.unresolvedRecordCount > 0
    ) {
      zoneSequence += 1;
      queue.push(queueItem({
        id: `${prefix}-TOB`,
        priority: 'P1',
        category: 'tob-integrity',
        zoneIds: [zone.zoneId],
        title: `${zone.zoneId} ${zone.name}: 收口溢出与无效 TOB 坐标`,
        originalEvidence: ['E144', 'W057', 'E162', 'E183'],
        implementationRequirement:
          '逐记录复核原版 TOB raw 字段、类型、变换与 footprint 边界；'
          + '无效坐标必须回到原版字节或运行态确认，不得静默丢弃。',
        expectedArtifact:
          `${zone.zoneId} TOB overflow/unresolved ledger 与修复决策`,
        acceptance: [
          `解释 overflow=${zone.grounding.w057.overflowCandidateCount}、invalid=${zone.grounding.w057.unresolvedRecordCount}`,
          '原始 invalid 记录拥有字节/路径/索引与裁决',
          '产品修复不得吞掉错误记录',
        ],
        failureFallback:
          '保留 UNRESOLVED/FAIL 并继续隔离对应记录。',
        sequence: zoneSequence,
      }));
    }
    const hasHighSeam =
      zone.seams.focusSeam?.highContrast === true
      || zone.seams.e183AddedPngSeams.some(
        (entry) => entry.highContrast === true,
      );
    if (hasHighSeam) {
      zoneSequence += 1;
      queue.push(queueItem({
        id: `${prefix}-SEAM`,
        priority: 'P1',
        category: 'seam-repair',
        zoneIds: [zone.zoneId],
        title: `${zone.zoneId} ${zone.name}: 裁决高对比地图接缝`,
        originalEvidence: ['E136', 'E140', 'E183', 'W032'],
        implementationRequirement:
          '复核源 PNG/DDS、world bounds、240/220 blend 与运行态采样层，'
          + '取得原版同机位或原版混合实现后再确定修复。',
        expectedArtifact:
          `${zone.zoneId} seam source/runtime delta、混合公式证据与修复版本映射`,
        acceptance: [
          '高对比 seam 与 normal seam 使用同一确定性 probe 复算',
          '修复不能改变源图比例、方向或遮挡关系',
          '前后截图、层权重与像素指标可复核',
        ],
        failureFallback:
          '保持当前接缝状态与 E140 open，不以人工修补贴图掩盖。',
        sequence: zoneSequence,
      }));
    }
    if (zone.water.applicable) {
      zoneSequence += 1;
      queue.push(queueItem({
        id: `${prefix}-WATER`,
        priority: 'P1',
        category: 'water-runtime',
        zoneIds: [zone.zoneId],
        title: `${zone.zoneId} ${zone.name}: 收口水体渲染、碰撞与游泳语义`,
        originalEvidence: ['W037', 'W049', 'W050', 'E163', 'E183'],
        implementationRequirement:
          '以原版水位、材质/深度状态、碰撞和游泳/服务端规则建设运行态合同，'
          + (zone.zoneId === '410'
            ? '先解决 8 个 blocked placement NIF。'
            : '将 manifest/capture 状态推进到可复算运行态。'),
        expectedArtifact:
          `${zone.zoneId} water runtime contract、原版证据与产品修复`,
        acceptance: [
          `当前 status=${zone.water.status}、eligible=${zone.water.eligibleCount}、blocked=${zone.water.blockedCount}`,
          'realtime/collision/swimming/server 状态逐项明确',
          '可见水体与原版同机位 A/B 可追溯',
        ],
        failureFallback:
          '保持 manifest-only/blocked/open，不把零可见状态当作水体闭环。',
        sequence: zoneSequence,
      }));
    }
  }
  return sortRepairQueue(queue);
}

export function sortRepairQueue(queue) {
  return [...queue].sort((left, right) => {
    const priorityOrder = compareStrings(left.priority, right.priority);
    if (priorityOrder !== 0) return priorityOrder;
    const leftCategory = QUEUE_CATEGORY_ORDER.get(left.category) ?? 999;
    const rightCategory = QUEUE_CATEGORY_ORDER.get(right.category) ?? 999;
    if (leftCategory !== rightCategory) return leftCategory - rightCategory;
    if (left.sequence !== right.sequence) return left.sequence - right.sequence;
    return compareStrings(left.id, right.id);
  });
}

export function buildRfW071Report({
  generatedAt = RF_W071_GENERATED_AT,
  sourcePins,
  inputs,
  derived,
} = {}) {
  if (!Array.isArray(sourcePins) || sourcePins.length === 0) {
    throw new TypeError('sourcePins must be a non-empty array');
  }
  if (!inputs || !derived?.w052 || !derived?.e172) {
    throw new TypeError('inputs and derived W052/E172 evidence are required');
  }
  const {
    w050Gate,
    w050Actionable,
    w028,
    w032,
    e183Master,
    e183Composition,
    e183Teleport,
    w057,
    w060,
    w063,
    e162,
    e163Route,
    e163Matrix,
  } = inputs;
  const groundingCandidates = w057.groundingCandidates ?? [];
  const overlapCandidates = w057.overlapCandidates ?? [];
  const gatesBySourceZone = new Map();
  for (const gate of e183Teleport.gates.rows ?? []) {
    const key = String(gate.zoneId);
    if (!gatesBySourceZone.has(key)) gatesBySourceZone.set(key, []);
    gatesBySourceZone.get(key).push(gate);
  }
  const portalRowsByDestination = new Map();
  for (const row of e183Teleport.portal.rows ?? []) {
    const key = String(row.destinationZoneId);
    if (!portalRowsByDestination.has(key)) {
      portalRowsByDestination.set(key, []);
    }
    portalRowsByDestination.get(key).push(row);
  }
  const zoningEdgesByZone = new Map();
  for (const edge of e183Teleport.zoningPointTable.rows ?? []) {
    for (const key of [
      String(edge.sourceZoneId),
      String(edge.targetZoneId),
    ]) {
      if (!ACTIVE_ZONE_SET.has(key)) continue;
      if (!zoningEdgesByZone.has(key)) zoningEdgesByZone.set(key, []);
      zoningEdgesByZone.get(key).push(edge);
    }
  }
  const w029ProbesByZone = new Map();
  for (const probe of inputs.w029.probes ?? []) {
    const key = String(probe.zoneId);
    if (!w029ProbesByZone.has(key)) w029ProbesByZone.set(key, []);
    w029ProbesByZone.get(key).push(compactW029Probe(probe));
  }
  const w063ProbesByZone = new Map();
  for (const probe of w063.probes ?? []) {
    const key = String(probe.zoneId);
    if (!w063ProbesByZone.has(key)) w063ProbesByZone.set(key, []);
    w063ProbesByZone.get(key).push(compactW063Probe(probe));
  }
  const zoneRows = RF_W071_ACTIVE_ZONE_IDS.map((zoneId) => (
    buildZoneRow({
      zoneId,
      inputs,
      derived,
      groundingCandidates,
      overlapCandidates,
      gatesBySourceZone,
      portalRowsByDestination,
      zoningEdgesByZone,
      w029ProbesByZone,
      w063ProbesByZone,
    })
  ));
  const repairQueue = buildRepairQueue(
    zoneRows,
    e183Composition,
    e183Teleport,
  );
  for (const zone of zoneRows) {
    zone.repairQueueIds = repairQueue
      .filter((item) => item.zoneIds.includes(zone.zoneId))
      .map((item) => item.id);
  }
  const w052InteriorResults =
    derived.w052.checks.interiorGrounding.results ?? [];
  const missingTerrainMaskedPassZoneIds = w052InteriorResults
    .filter((row) => (
      MISSING_TERRAIN_SET.has(String(row.zoneId))
      && row.status === 'PASS'
    ))
    .map((row) => String(row.zoneId))
    .sort(compareZoneIds);
  const effectiveInteriorPassCount = w052InteriorResults
    .filter((row) => (
      row.status === 'PASS'
      && !MISSING_TERRAIN_SET.has(String(row.zoneId))
    ))
    .length;
  const effectiveInteriorFailedCount = w052InteriorResults
    .filter((row) => row.status === 'FAIL')
    .length;
  const triggerTotals = aggregateTriggerCounts(groundingCandidates);
  const overlapPriorityCounts =
    aggregateOverlapPriorities(overlapCandidates);
  const highContrastFocusSeams = zoneRows
    .filter((zone) => zone.seams.focusSeam)
    .map((zone) => ({
      zoneId: zone.zoneId,
      layers: zone.seams.focusSeam.layers,
      axis: zone.seams.focusSeam.axis,
      coordinate: zone.seams.focusSeam.coordinate,
      mismatchRatio: zone.seams.focusSeam.mismatchRatio,
      threshold: zone.seams.focusSeam.threshold,
      highContrast: zone.seams.focusSeam.highContrast,
    }));
  const waterZones = w050Actionable.water.zones ?? [];
  const selectorAnomalyRows = zoneRows
    .filter((zone) => zone.selector?.anomaly)
    .map((zone) => ({
      zoneId: zone.zoneId,
      anomaly: zone.selector.anomaly,
      selectorEligible: zone.selector.selectorEligible,
      ownCenterProbe: zone.selector.ownCenterProbe,
    }));
  const activeGateRows = (e183Teleport.gates.rows ?? []).filter(
    (gate) => ACTIVE_ZONE_SET.has(String(gate.zoneId)),
  );
  const activeEdgeRows = (e183Teleport.zoningPointTable.rows ?? []).filter(
    (edge) => (
      ACTIVE_ZONE_SET.has(String(edge.sourceZoneId))
      && ACTIVE_ZONE_SET.has(String(edge.targetZoneId))
    ),
  );
  const activePortalDestinationRows =
    (e183Teleport.portal.rows ?? []).filter(
      (row) => ACTIVE_ZONE_SET.has(String(row.destinationZoneId)),
    );
  const summary = {
    activeZonesEvaluated: zoneRows.length,
    activeZonesExpected: RF_W071_ACTIVE_ZONE_IDS.length,
    zonesPassed: zoneRows.filter((zone) => zone.status === 'PASS').length,
    zonesFailed: zoneRows.filter((zone) => zone.status === 'FAIL').length,
    zonesBlocked: zoneRows.filter((zone) => zone.status === 'BLOCKED').length,
    outdoorZones: zoneRows.filter((zone) => zone.category === 'outdoor').length,
    interiorZones: zoneRows.filter((zone) => zone.category === 'interior').length,
    starterVillages: RF_W071_STARTER_VILLAGES.length,
    terrainPresentZones: zoneRows.filter((zone) => zone.terrain.available).length,
    terrainMissingZones: zoneRows.filter((zone) => zone.terrain.missing).length,
    terrainAuthoritativeZeroZones:
      zoneRows.filter((zone) => zone.terrain.authoritativeZero).length,
    terrainMissingIds: zoneRows
      .filter((zone) => zone.terrain.missing)
      .map((zone) => zone.zoneId),
    w057ZonePassCount: w057.summary.zonesPassed,
    w057ZoneFailCount: w057.summary.zonesFailed,
    outdoorEnvironmentInstanceCount:
      w057.summary.outdoorEnvironmentInstanceCount,
    groundingCandidateCount: groundingCandidates.length,
    outdoorGroundingCandidateCount: groundingCandidates.filter(
      (entry) => entry.domain === 'outdoor',
    ).length,
    interiorGroundingCandidateCount: groundingCandidates.filter(
      (entry) => entry.domain === 'interior',
    ).length,
    groundingTriggerCounts: triggerTotals,
    overlapCandidateCount: overlapCandidates.length,
    overlapByDomain: {
      outdoor: overlapCandidates.filter(
        (entry) => entry.domain === 'outdoor',
      ).length,
      interior: overlapCandidates.filter(
        (entry) => entry.domain === 'interior',
      ).length,
    },
    overlapPriorityCounts,
    footprintOverflowCandidateCount:
      w057.summary.footprintOverflowCandidateCount,
    unresolvedRecordCount: w057.summary.unresolvedInstanceCount,
    type4RecordCount: w057.summary.interiorType4RecordCount,
    adjacentEdges: {
      zoningPointRawRows:
        e183Teleport.zoningPointTable.rawRowCount,
      zoningPointNodes: e183Teleport.zoningPointTable.nodeCount,
      zoningPointDirectedEdges:
        e183Teleport.zoningPointTable.directedEdgeCount,
      zoningPointUndirectedEdges:
        e183Teleport.zoningPointTable.undirectedEdgeCount,
      zoningPointComponents:
        e183Teleport.zoningPointTable.componentCount,
      activeDirectedEdges: activeEdgeRows.length,
      activeReciprocalPairs:
        e163Route.zoningPoints.reciprocalPairCount,
      activeRawNodes: e163Route.zoningPoints.activeDirectedCount > 0
        ? uniqueSorted(
          activeEdgeRows.flatMap((edge) => [
            String(edge.sourceZoneId),
            String(edge.targetZoneId),
          ]),
          compareZoneIds,
        )
        : [],
      activeIsolatedZoneIds: ['410'],
      combinedUndirectedEdges:
        e163Route.zoningPoints.combinedUndirectedEdgeCount,
      combinedEdge: e163Route.zoningPoints.combinedEdge,
      ticketDirections: e163Route.zoningPoints.tickets.directionCount,
      ticketUndirectedEdges:
        e163Route.zoningPoints.tickets.undirectedEdgeCount,
      ticketRows: e163Route.zoningPoints.tickets.directions.map(
        (entry) => ({
          directionId: entry.directionId,
          zpid: entry.zpid,
          needItemId: entry.needItemId,
        }),
      ),
    },
    portals: {
      rawRows: e183Teleport.portal.rawRowCount,
      activeDestinationRows: activePortalDestinationRows.length,
      activeDestinationPortalIds:
        e183Teleport.portal.activeDestinationPortalIds,
      consumedRows: e183Teleport.portal.consumedRowCount,
      unconsumedRows: e183Teleport.portal.unconsumedRowCount,
      coverageComplete: e183Teleport.portal.coverageComplete,
      destinationAnchorOnly: e183Teleport.portal.destinationAnchorOnly,
      formsCrossZoneEdge: e183Teleport.portal.formsCrossZoneEdge,
    },
    gates: {
      activeGateCount: activeGateRows.length,
      bindingClassCounts:
        e183Teleport.gates.bindingClassCounts,
      directGateCodes: e183Teleport.gates.directGateCodes,
      heuristicGateCodes: e183Teleport.gates.heuristicGateCodes,
      noEvidenceGateCodes: e183Teleport.gates.noEvidenceGateCodes,
      renderedCount: activeGateRows.filter((gate) => gate.rendered).length,
      visibleCount: activeGateRows.filter((gate) => gate.visible).length,
      visibleInWorldCount:
        activeGateRows.filter((gate) => gate.visibleInWorld).length,
      runtimeClosedCount:
        activeGateRows.filter((gate) => gate.runtimeClosed).length,
    },
    water: {
      applicableZones:
        waterZones.filter((row) => row.applicable).length,
      notApplicableZones:
        waterZones.filter((row) => !row.applicable).length,
      coveredZoneIds:
        w050Actionable.water.coveredZoneIds,
      manifestOnlyZoneIds:
        w050Actionable.water.manifestOnlyZoneIds,
      runtimeVisibleZoneIds: e163Matrix.water.summary.runtimeVisibleZoneIds,
      blockedPlacementZoneIds: waterZones
        .filter((row) => row.status === 'blocked-placement')
        .map((row) => String(row.zoneId)),
      uncoveredZoneIds: w050Actionable.water.uncoveredZoneIds,
      uncoveredCount: w050Actionable.water.uncoveredZoneIds.length,
      realtimeWaterWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
    },
    seams: {
      w032StableZones: w032.zones.length,
      legacySeams: w032.summary.legacySeams,
      canonical499Seams: w032.summary.canonical499Seams,
      highContrastFocusSeams,
      canonical499LayerCount:
        e183Composition.seamAudit.canonical499LayerCount,
      legacy499LayerCount:
        e183Composition.seamAudit.legacy499LayerCount,
      canonical499CoverageRatio:
        e183Composition.seamAudit.canonical499CoverageRatio,
      legacy499CoverageRatio:
        e183Composition.seamAudit.legacy499CoverageRatio,
      seam407To410PngRatio:
        e183Composition.seamAudit.seam407To410.png.mismatchRatio,
      seam407To410DdsRatio:
        e183Composition.seamAudit.seam407To410.dds.mismatchRatio,
      e140Closed: false,
    },
    selectors: {
      anomalyCount: selectorAnomalyRows.length,
      anomalyRows: selectorAnomalyRows,
      selectorEligibleCount:
        e183Composition.selectorAudit.selectorEligibleCount,
      selectorIneligibleCount:
        e183Composition.selectorAudit.selectorIneligibleCount,
      sharedRectCollisions:
        e183Composition.selectorAudit.sharedRectCollisions,
      unreachableEligibleZoneIds:
        e183Composition.selectorAudit.unreachableEligibleZoneIds,
      zone599Correction:
        e183Composition.selectorAudit.zone599Correction,
    },
    e162: {
      mappingRows: e162.summary.mappingRows,
      mappingMismatchCount: e162.summary.mappingMismatchCount,
      candidateRows: e162.summary.candidateCount,
      candidateExactSetMatched:
        e162.summary.candidateExactSetMatched,
      candidateNumericComparisons:
        e162.summary.candidateNumericComparisons,
      candidateNumericMismatches:
        e162.summary.candidateNumericMismatches,
      sourceElevationCandidates:
        e162.summary.sourceElevationCandidates,
      terrainAnchoredCandidates:
        e162.summary.terrainAnchoredCandidates,
      candidateClassCounts:
        e162.summary.candidateSummary.assetClassCounts,
    },
    w060: {
      rawCandidateCount: w060.summary.rawCandidateCount,
      candidateClassCounts:
        w060.summary.candidateClassCounts,
      candidateZoneCounts:
        w060.summary.candidateZoneCounts,
      residualBeyond3:
        w060.summary.decompositionCounts.residualBeyond3,
      noTermExceeds3:
        w060.summary.decompositionCounts.noTermExceeds3,
      defaultPropertyDescriptorChainStatus:
        w060.summary.defaultPropertyDescriptorChainStatus,
    },
    w052: {
      status: derived.w052.status,
      checksTotal: derived.w052.summary.checks,
      checksPassed: derived.w052.summary.passed,
      checksFailed: derived.w052.summary.failed,
      failedChecks: [...derived.w052.summary.failedChecks],
      rawInteriorChecked:
        derived.w052.checks.interiorGrounding.checkedCount,
      rawInteriorPassed:
        derived.w052.checks.interiorGrounding.passedCount,
      rawInteriorFailed:
        derived.w052.checks.interiorGrounding.failedCount,
      rawInteriorFailedZoneIds:
        derived.w052.checks.interiorGrounding.failedZoneIds,
      effectiveInteriorPassed: effectiveInteriorPassCount,
      effectiveInteriorFailed: effectiveInteriorFailedCount,
      missingTerrainMaskedPassZoneIds,
      cameraBridgeAabbStatus:
        derived.w052.checks.cameraBridgeAabb.status,
      cameraBridgeAabbCollisions:
        derived.w052.checks.cameraBridgeAabb.collisionCount,
      coverageStatus:
        derived.w052.checks.activeZoneCoverage.status,
    },
    e172: {
      status: derived.e172.status,
      assertionsPassed: derived.e172.verification.passed,
      assertionsTotal: derived.e172.verification.total,
      assertionsFailed: derived.e172.verification.failed,
      productionAlignmentMismatches:
        derived.e172.staticMatrixClosure.productionAlignmentMismatches,
      matrixCompareCount:
        derived.e172.staticMatrixClosure.matrixCompareCount,
      sourceElevationAllTwentySeven:
        derived.e172.sourceElevation.allTwentySeven,
      fusedHeight499Comparison: {
        total:
          derived.e172.terrainWorldChain.fusedHeight499Comparison.total,
        exact:
          derived.e172.terrainWorldChain.fusedHeight499Comparison.exact,
        different:
          derived.e172.terrainWorldChain.fusedHeight499Comparison.different,
        diffRows:
          derived.e172.terrainWorldChain.fusedHeight499Comparison.diffRows,
        diffMinX:
          derived.e172.terrainWorldChain.fusedHeight499Comparison.diffMinX,
        diffMaxX:
          derived.e172.terrainWorldChain.fusedHeight499Comparison.diffMaxX,
      },
    },
    w063: {
      status: w063.status,
      evidenceGrade: w063.evidenceGrade,
      probes: w063.summary.probes,
      runtimeCaptured: w063.summary.runtimeCaptured,
      targetDrawMatched: w063.summary.targetDrawMatched,
      sourceElevationPreserved:
        w063.summary.sourceElevationPreserved,
      withinRunPixelStable: w063.summary.withinRunPixelStable,
      cleanDiagnostics: w063.summary.cleanDiagnostics,
    },
    repairQueue: {
      total: repairQueue.length,
      p0: repairQueue.filter((item) => item.priority === 'P0').length,
      p1: repairQueue.filter((item) => item.priority === 'P1').length,
      p2: repairQueue.filter((item) => item.priority === 'P2').length,
      byCategory: Object.fromEntries(
        Object.entries(
          repairQueue.reduce((counts, item) => {
            counts[item.category] = (counts[item.category] ?? 0) + 1;
            return counts;
          }, {}),
        ).sort(([left], [right]) => compareStrings(left, right)),
      ),
    },
    w059: RF_W071_W059_STATUS,
    sourcePinCount: sourcePins.length,
    allSourcePinsMatch: true,
  };
  const globalW063Probes = (inputs.w063.probes ?? []).map(compactW063Probe);
  const topGroundingOffenders = sortGroundingCandidates(groundingCandidates)
    .slice(0, 12)
    .map((candidate, index) => compactGroundingCandidate(candidate, index + 1));
  const topOverlapOffenders = sortOverlapCandidates(overlapCandidates)
    .slice(0, 12)
    .map((candidate, index) => compactOverlapCandidate(candidate, index + 1));
  const report = {
    schema: RF_W071_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W071_WORK_ITEM,
    issue: RF_W071_ISSUE,
    round: RF_W071_ROUND,
    generatedAt,
    title:
      'RF-W071 17 Active Zone 地图对齐、建筑接地与接缝 QA',
    status: 'FAIL',
    evidenceGrade: RF_W071_EVIDENCE_GRADE,
    statusReason:
      '17/17 Active Zone 已全量扫描；4 个室内区缺权威地形、1,154 个接地候选、'
      + '3,369 个重叠候选、选择器/传送/水体与 29/32 接缝残差保持开放，'
      + '且缺原版同机位/D3D8/碰撞运行态 oracle，禁止凭观感修改产品。',
    productChangesApplied: RF_W071_PRODUCT_CHANGES_APPLIED,
    productMutationAuthorized:
      RF_W071_PRODUCT_MUTATION_AUTHORIZED,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    scope: {
      activeZoneIds: RF_W071_ACTIVE_ZONE_IDS,
      activeZoneCount: RF_W071_ACTIVE_ZONE_IDS.length,
      outdoorZoneIds: RF_W071_OUTDOOR_ZONE_IDS,
      interiorZoneIds: RF_W071_INTERIOR_ZONE_IDS,
      canonicalInteriorZoneIds:
        RF_W071_CANONICAL_INTERIOR_ZONE_IDS,
      aliasMap: RF_W071_ALIAS_MAP,
      terrainMissingZoneIds:
        RF_W071_TERRAIN_MISSING_ZONE_IDS,
      terrainAuthoritativeZeroZoneIds:
        RF_W071_TERRAIN_AUTHORITATIVE_ZERO_ZONE_IDS,
      starterVillages: RF_W071_STARTER_VILLAGES,
      w059: RF_W071_W059_STATUS,
    },
    thresholds: RF_W071_THRESHOLDS,
    originalLocator: RF_W071_ORIGINAL_LOCATOR,
    evidenceArtifacts: RF_W071_EVIDENCE_ARTIFACTS,
    boundaries: [
      {
        id: 'static-screening',
        grade: 'C',
        rule:
          'W057/W060/E162/E144/E183 及 AABB/选择器/传送图为静态筛查，'
          + '不证明原版运行态可见碰撞或入口语义。',
      },
      {
        id: 'current-web-runtime',
        grade: 'C',
        rule:
          'W028/W029/W032/W052/W063 只证明当前 Web 本地运行态与固定帧，'
          + '不是原版客户端像素/碰撞 oracle。',
      },
      {
        id: 'original-runtime-open',
        grade: 'open',
        rule:
          '原版同机位截图、D3D8 draw-state、场景碰撞、传送触发与水体运行态仍未闭合。',
      },
      {
        id: 'missing-terrain',
        grade: 'fail-closed',
        rule:
          '120/220/320/520 缺权威地形，fallback Y=0 不构成接地通过；410 是独立 authoritative-zero。',
      },
      {
        id: 'w059-absent',
        grade: 'fail-closed',
        rule: RF_W071_W059_STATUS.rule,
      },
      {
        id: 'product-boundary',
        grade: 'read-only',
        rule:
          '本轮不修改产品代码、地图、资源、碰撞、数据库、版本、Git 或共享索引；'
          + '任何修复须先补 A 级原版证据并建立版本映射。',
      },
    ],
    authorization: {
      readOnly: true,
      productMutationAllowed: false,
      networkUsed: false,
      sshUsed: false,
      browserUsed: false,
      serviceStarted: false,
      databaseAccess: false,
      gitWritePerformed: false,
      originalClientExecuted: false,
      productChangesApplied: false,
    },
    inputIntegrity: {
      pinnedInputCount: sourcePins.length,
      allPinnedInputsMatch: true,
      pinRule:
        '每个输入在加载前校验固定 bytes 与 SHA-256；缺失、篡改或 JSON 畸形在写前退出 2。',
    },
    sourcePins,
    summary,
    baselines: buildBaselineSnapshots(inputs, derived),
    zones: zoneRows,
    offenders: {
      topGrounding: topGroundingOffenders,
      topOverlaps: topOverlapOffenders,
      highContrastSeams: highContrastFocusSeams,
      w063Probes: globalW063Probes,
    },
    w072RepairQueue: repairQueue,
    acceptanceVectors: RF_W071_ACCEPTANCE_VECTORS,
    failureCodes: RF_W071_FAILURE_CODES,
    failureFallback: RF_W071_FAILURE_FALLBACK,
  };
  return report;
}

export function buildRfW071Manifest({
  files,
  generatedAt,
} = {}) {
  if (!files || typeof files !== 'object') {
    throw new TypeError('files must be an object');
  }
  const order = ['report.json', 'report.md'];
  return {
    schema: RF_W071_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W071_WORK_ITEM,
    issue: RF_W071_ISSUE,
    round: RF_W071_ROUND,
    generatedAt,
    files: order.map((name) => {
      const value = files[name];
      if (!Buffer.isBuffer(value)) {
        throw new TypeError(`manifest file ${name} must be a Buffer`);
      }
      return {
        name,
        bytes: value.length,
        sha256: sha256(value),
      };
    }),
  };
}

function markdownTable(headers, rows) {
  const lines = [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
  ];
  for (const row of rows) {
    lines.push(`| ${row.map((value) => String(value)).join(' | ')} |`);
  }
  return lines;
}

function yesNo(value) {
  return value ? '是' : '否';
}

function formatNumber(value) {
  if (value === null || value === undefined) return '—';
  return Number(value).toLocaleString('en-US');
}

function formatRatio(value) {
  if (value === null || value === undefined) return '—';
  return Number(value).toFixed(2);
}

export function renderRfW071Markdown(report) {
  const lines = [
    '---',
    `title: ${report.title}`,
    `date: ${String(report.generatedAt).slice(0, 10)}`,
    `round: ${report.round}`,
    `work_item: ${report.workItem}`,
    `issue: ${report.issue}`,
    `status: ${String(report.status).toLowerCase()}-c-original-runtime-open`,
    `static_only: ${report.staticOnly}`,
    `runtime_claim: ${report.runtimeClaim}`,
    `product_changes_applied: ${report.productChangesApplied}`,
    'tags:',
    '  - gayax',
    '  - forward-track',
    '  - map',
    '  - active-zone',
    '  - grounding-qa',
    '  - seam-qa',
    '---',
    '',
    `# ${report.workItem}：17 Active Zone 地图对齐、建筑接地与接缝 QA（round ${report.round}）`,
    '',
    '> [!summary]',
    `> ${report.statusReason}`,
    '>',
    `> 17/17 Zone（6 室外 / 11 室内）；W057 基准 \`${report.summary.w057ZonePassCount} PASS / ${report.summary.w057ZoneFailCount} FAIL\`；`
      + `接地候选 \`${formatNumber(report.summary.groundingCandidateCount)}\`、`
      + `重叠 \`${formatNumber(report.summary.overlapCandidateCount)}\`、`
      + `溢出 \`${report.summary.footprintOverflowCandidateCount}\`、unresolved \`${report.summary.unresolvedRecordCount}\`；`
      + `地形缺失 \`${report.summary.terrainMissingIds.join('/')}\`；`
      + `W032 legacy/canonical seams \`${report.summary.seams.legacySeams}/${report.summary.seams.canonical499Seams}\`。`,
    '',
    '## 1. 原版定位、实现要求与验收',
    '',
    '### 1.1 原版定位',
    '',
    `- 客户端：\`${report.originalLocator.clientBinary}\``,
    `- 客户端 SHA-256：\`${report.originalLocator.clientBinarySha256}\``,
    `- 关联证据：${report.originalLocator.parentEvidenceIds.map((id) => `\`${id}\``).join('、')}`,
    ...report.originalLocator.functions.map(
      (entry) => `- \`${entry.name}\`：${entry.role}`,
    ),
    `- 未闭合：${report.originalLocator.unresolved}`,
    '',
    '### 1.2 实现要求',
    '',
    '1. 地图选择器、分片归属、传送点与建筑接地必须沿原版字节/运行态证据实现，不以 Web 观感重写。',
    '2. 缺失地形、缺失 W059 证据、原版同机位像素与碰撞 trace 必须 fail-closed。',
    '3. 源高程、TOB 变换、源图方向/比例和材质状态在取得 A 级证据前保持不动。',
    '4. 每种修复必须关联原版定位、验收脚本、版本号和回退方式；本轮只产出 QA 与 W072+ 队列。',
    '',
    '### 1.3 验收向量',
    '',
    ...report.acceptanceVectors.flatMap((vector) => [
      `- \`${vector.id}\` ${vector.title}`,
      ...vector.assertions.map((entry) => `  - ${entry}`),
    ]),
    '',
    '### 1.4 失败回退',
    '',
    `- 模式：\`${report.failureFallback.mode}\`；\`productMutationAllowed=${report.failureFallback.productMutationAllowed}\`。`,
    `- 缺输入：${report.failureFallback.onMissingInput}。`,
    `- 缺地形：${report.failureFallback.onMissingTerrain}。`,
    `- 原版语义未决：${report.failureFallback.onUnresolvedOriginalSemantics}。`,
    `- 产物篡改/缺失：${report.failureFallback.onTamperedOrMissingArtifact}。`,
    '',
    '## 2. 总览',
    '',
    ...markdownTable(
      ['指标', '结果'],
      [
        ['Active Zone', `${report.summary.activeZonesEvaluated}/${report.summary.activeZonesExpected}（FAIL ${report.summary.zonesFailed} / BLOCKED ${report.summary.zonesBlocked} / PASS ${report.summary.zonesPassed}）`],
        ['分类', `室外 ${report.summary.outdoorZones} / 室内 ${report.summary.interiorZones} / canonical interior ${report.scope.canonicalInteriorZoneIds.length}`],
        ['地形', `可用 ${report.summary.terrainPresentZones} / 缺失 ${report.summary.terrainMissingZones}（${report.summary.terrainMissingIds.join(', ')}）/ authoritative-zero ${report.summary.terrainAuthoritativeZeroZones}（410）`],
        ['W057 接地', `${formatNumber(report.summary.groundingCandidateCount)}（室外 ${report.summary.outdoorGroundingCandidateCount} / 室内 ${report.summary.interiorGroundingCandidateCount}）`],
        ['触发类型', `浮空 ${report.summary.groundingTriggerCounts.supportFloating} / 穿地 ${report.summary.groundingTriggerCounts.terrainPenetration} / 不均 ${report.summary.groundingTriggerCounts.unevenSupport} / 桥 ${report.summary.groundingTriggerCounts.bridgeCandidate}`],
        ['重叠', `${formatNumber(report.summary.overlapCandidateCount)}（室外 ${report.summary.overlapByDomain.outdoor} / 室内 ${report.summary.overlapByDomain.interior}）`],
        ['E162', `${formatNumber(report.summary.e162.mappingRows)} 行 / ${formatNumber(report.summary.e162.candidateRows)} 候选 / ${formatNumber(report.summary.e162.candidateNumericComparisons)} 比较 / mismatch ${report.summary.e162.candidateNumericMismatches}`],
        ['W052', `原始 ${report.summary.w052.checksPassed}/${report.summary.w052.checksTotal} checks；室内原始 ${report.summary.w052.rawInteriorPassed}/11，其中 ${report.summary.w052.missingTerrainMaskedPassZoneIds.join('/')} 被缺地形遮蔽`],
        ['E172', `${report.summary.e172.assertionsPassed}/${report.summary.e172.assertionsTotal} PASS；499 z400 融合高度差异 ${report.summary.e172.fusedHeight499Comparison.different}/${report.summary.e172.fusedHeight499Comparison.total}`],
        ['W063', `${report.summary.w063.status}/${report.summary.w063.evidenceGrade}；${report.summary.w063.targetDrawMatched}/${report.summary.w063.probes} target draw 命中，源高程保留 ${report.summary.w063.sourceElevationPreserved}/${report.summary.w063.probes}`],
        ['接缝', `legacy ${report.summary.seams.legacySeams} / canonical499 ${report.summary.seams.canonical499Seams}；407/410 PNG ${formatRatio(report.summary.seams.seam407To410PngRatio)} / DDS ${formatRatio(report.summary.seams.seam407To410DdsRatio)}`],
        ['传送', `ZoningPoint ${report.summary.adjacentEdges.zoningPointRawRows} 行 / Active ${report.summary.adjacentEdges.activeDirectedEdges} directed；36 gates，rendered ${report.summary.gates.renderedCount}；Portal 42 行，Active 目的地 ${report.summary.portals.activeDestinationRows}`],
        ['水体', `适用 ${report.summary.water.applicableZones}；captured ${report.summary.water.coveredZoneIds.length}；visible ${report.summary.water.runtimeVisibleZoneIds.length}；blocked 410 1；runtime/collision/swim/server 全未接线`],
        ['W059', `\`${report.summary.w059.status}\`；直接产物 ${report.summary.w059.directArtifactCount}`],
        ['W072+ 队列', `${report.summary.repairQueue.total} 项（P0 ${report.summary.repairQueue.p0} / P1 ${report.summary.repairQueue.p1}）`],
      ],
    ),
    '',
    '## 3. 17 Active Zone 全量表',
    '',
    ...markdownTable(
      [
        'Zone',
        '名称',
        '类型/父区',
        '地形',
        'W057',
        '接地',
        '重叠/溢出',
        'W052',
        '选择器异常',
        '焦接缝 ratio',
        '门 rendered',
        '水体',
        '状态',
      ],
      report.zones.map((zone) => {
        const selectors = zone.selector?.anomaly ?? 'none';
        const seam = zone.seams.focusSeam
          ? `${formatRatio(zone.seams.focusSeam.mismatchRatio)}${zone.seams.focusSeam.highContrast ? ' HIGH' : ''}`
          : '—';
        const water = zone.water.applicable
          ? `${zone.water.status}/${zone.water.eligibleCount}${zone.water.blockedCount ? `/${zone.water.blockedCount}-blocked` : ''}`
          : 'N/A';
        return [
          `\`${zone.zoneId}\``,
          zone.name,
          `${zone.category}/${zone.identity.parentZoneId ?? '—'}`,
          zone.terrain.available ? '有' : '**缺**',
          zone.grounding.w057.status,
          zone.grounding.w057.groundingCandidateCount,
          `${zone.grounding.w057.overlapCandidateCount}/${zone.grounding.w057.overflowCandidateCount}`,
          zone.grounding.w052.interior?.effectiveStatus
            ?? (zone.grounding.w052.cameraIssue ? 'FAIL(camera)' : 'PASS(coverage)'),
          selectors,
          seam,
          `${zone.transport.gateCounts.rendered}/${zone.transport.gateCounts.total}`,
          water,
          `**${zone.status}**`,
        ];
      }),
    ),
    '',
    '## 4. 关键异常与证据簇',
    '',
    '### 4.1 原版分片选择器与接缝',
    '',
    ...markdownTable(
      ['Zone', '选择器异常', 'declared → mapped / corrected', '焦点接缝'],
      report.summary.selectors.anomalyRows.map((row) => {
        const zone = report.zones.find((entry) => entry.zoneId === row.zoneId);
        const selector = zone.selector;
        const rect = selector.correctedSelectorRect
          ? `corrected=${JSON.stringify(selector.correctedSelectorRect)}`
          : `mapped=${JSON.stringify(selector.mappedZoneDataRect)}`;
        return [
          `\`${row.zoneId}\``,
          row.anomaly,
          rect,
          zone.seams.focusSeam
            ? `${zone.seams.focusSeam.layers.join('/')} ${zone.seams.focusSeam.axis}@${zone.seams.focusSeam.coordinate}=${formatRatio(zone.seams.focusSeam.mismatchRatio)}`
            : '—',
        ];
      }),
    ),
    '',
    '- W032 17/17 Zone 运行态稳定；legacy 29 / canonical499 32 seams；E140 open。',
    `- 高对比焦点接缝：${report.summary.seams.highContrastFocusSeams
      .filter((entry) => entry.highContrast)
      .map((entry) => `${entry.zoneId}(${entry.mismatchRatio})`)
      .join('、')}；阈值 ${report.thresholds.highContrastSeamMismatchRatio}。`,
    `- canonical 499：运行态 ${report.summary.seams.canonical499LayerCount} 层、覆盖率 ${report.summary.seams.canonical499CoverageRatio}；legacy ${report.summary.seams.legacy499LayerCount} 层、覆盖率 ${report.summary.seams.legacy499CoverageRatio}。`,
    '',
    '### 4.2 W052 / E172 / W063 接地与源高程',
    '',
    `- W052 原始室内 PASS ${report.summary.w052.rawInteriorPassed}/11；其中 \`${report.summary.w052.missingTerrainMaskedPassZoneIds.join('/')}\` 缺权威地形，effective status 必须视为 \`BLOCKED\`。`,
    `- W052 失败室内区：\`${report.summary.w052.rawInteriorFailedZoneIds.join('/')}\`；相机 eye 位于 \`299:z201:47\` bridge AABB 内 \`16.9462m\`。`,
    `- E172：\`${report.summary.e172.assertionsPassed}/${report.summary.e172.assertionsTotal}\`；499 z400 共 \`${report.summary.e172.sourceElevationAllTwentySeven.count}\` 个建筑，非桥 \`${report.summary.e172.sourceElevationAllTwentySeven.nonBridgeCount}\` 个，最小源高程-地形差 \`+${report.summary.e172.sourceElevationAllTwentySeven.nonBridgeMin.toFixed(5)}m\`。`,
    `- E172 499 z400 融合高度：\`${report.summary.e172.fusedHeight499Comparison.exact}\` 精确、\`${report.summary.e172.fusedHeight499Comparison.different}\` 差异（行 \`${report.summary.e172.fusedHeight499Comparison.diffRows.join(',')}\`，x \`${report.summary.e172.fusedHeight499Comparison.diffMinX}..${report.summary.e172.fusedHeight499Comparison.diffMaxX}\`）。`,
    '',
    ...markdownTable(
      ['Probe', 'Zone/实例', '资产', '源高程', '地形', 'gap', 'target draw', '源高程保留'],
      report.offenders.w063Probes.map((probe) => [
        `\`${probe.id}\``,
        `\`${probe.zoneId}\` / \`${probe.instanceId}\``,
        `\`${probe.assetId}\``,
        probe.sourceElevationWorld,
        probe.anchorTerrainZ,
        probe.anchorGap,
        yesNo(probe.checks?.targetDrawMatched),
        yesNo(probe.checks?.sourceElevationPreserved),
      ]),
    ),
    '',
    '### 4.3 最高严重度候选',
    '',
    ...markdownTable(
      ['#', '域/Zone', '实例或记录', '资产', '严重度', '触发'],
      report.offenders.topGrounding.slice(0, 8).map((entry) => [
        entry.rank,
        `${entry.domain}/${entry.zoneId}`,
        entry.domain === 'outdoor'
          ? `\`${entry.instanceId}\``
          : `record ${entry.recordIndex}/type ${entry.type}/id ${entry.id}`,
        entry.assetId ? `\`${entry.assetId}\`` : entry.assetClass ?? '—',
        entry.domain === 'outdoor'
          ? entry.severityMeters
          : entry.absoluteDeltaMeters,
        entry.triggerCodes.join(', '),
      ]),
    ),
    '',
    ...markdownTable(
      ['#', '域/Zone', 'pair', '类型', 'priority', '体积或阈值'],
      report.offenders.topOverlaps.slice(0, 8).map((entry) => [
        entry.rank,
        `${entry.domain}/${entry.zoneId}`,
        `\`${entry.pairId}\``,
        entry.pairType ?? entry.typePair,
        entry.triagePriority,
        entry.domain === 'outdoor'
          ? entry.overlap.volume
          : entry.threshold,
      ]),
    ),
    '',
    '### 4.4 传送图与水体',
    '',
    `- ZoningPoint：110 raw rows、50 nodes、110 directed edges、54 undirected、7 components；Active 34 directed / 17 reciprocal pairs；410 无 direct active edge。`,
    `- 499↔410：combined-zone mapping，不是 raw ZoningPoint 行；静态图证据来自 \`get_player_split_zoneid@0x080e6d84\`。`,
    '- 票券：`199 → 599` item 2031、`599 → 199` item 2030；2 directed / 1 undirected edge。',
    `- Gates：36 个（4 direct / 6 heuristic / 26 no-evidence）；Web rendered ${report.summary.gates.renderedCount}、visible ${report.summary.gates.visibleCount}、runtimeClosed ${report.summary.gates.runtimeClosedCount}。`,
    `- Portal：42 行，Active 目的地仅 ${report.summary.portals.activeDestinationPortalIds.map(String).join('/')}；consumed 6 / unconsumed 36；destination anchor 不是 source-zone/trigger 证据。`,
    `- 水体：applicable 6、manifest-only 2（199/399）、captured 4（299/410/499/599）、runtime visible 3（299/499/599）、blocked 410 1；realtime/collision/swim/server 全部 false。`,
    '',
    '## 5. W072+ 修复队列',
    '',
    ...markdownTable(
      ['ID', '优先级', '类别', 'Zone', '要求', '验收/回退'],
      report.w072RepairQueue.map((item) => [
        `\`${item.id}\``,
        item.priority,
        item.category,
        item.zoneIds.length === 17 ? '17 Active' : item.zoneIds.join(', '),
        item.title,
        `${item.acceptance[0]}；回退：${item.failureFallback}`,
      ]),
    ),
    '',
    '## 6. 固定输入指纹',
    '',
    ...markdownTable(
      ['Key', 'Path', 'Bytes', 'SHA-256'],
      report.sourcePins.map((pin) => [
        pin.key,
        `\`${pin.path}\``,
        formatNumber(pin.bytes),
        `\`${pin.sha256}\``,
      ]),
    ),
    '',
    '## 7. 验证与边界',
    '',
    '- 写产物：`node gayax-web/scripts/qa-rf-w071-active-zone-map-alignment.mjs --write`',
    '- 回读：`node gayax-web/scripts/qa-rf-w071-active-zone-map-alignment.mjs --verify`',
    `- 写语义：报告 \`${report.status}/${report.evidenceGrade}\`，正常退出码 1；回读匹配退出 0，产物漂移退出 1，输入缺失/篡改/畸形退出 2。`,
    '- 本轮没有执行网络、SSH、浏览器、服务、数据库、原版客户端、Git 写操作或产品文件修改。',
    '- 所有 W072+ 项都必须先补原版证据与验收脚本，再由产品槽位修改代码并映射版本号。',
    '',
  ];
  return `${lines.join('\n').replace(/\n+$/u, '')}\n`;
}

function validateRfW071ReportUnsafe(report) {
  const failures = [];
  const check = (condition, failure) => {
    if (!condition) failures.push(failure);
  };
  const equal = (actual, expected, failure) => {
    check(
      JSON.stringify(actual) === JSON.stringify(expected),
      `${failure}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`,
    );
  };
  if (!report || typeof report !== 'object') {
    return { valid: false, failures: ['report-not-object'] };
  }
  equal(report.schema, RF_W071_SCHEMA, 'schema');
  equal(report.schemaVersion, 1, 'schemaVersion');
  equal(report.workItem, RF_W071_WORK_ITEM, 'workItem');
  equal(report.issue, RF_W071_ISSUE, 'issue');
  equal(report.round, RF_W071_ROUND, 'round');
  equal(report.status, 'FAIL', 'status');
  equal(report.evidenceGrade, RF_W071_EVIDENCE_GRADE, 'evidenceGrade');
  equal(report.productChangesApplied, false, 'productChangesApplied');
  equal(report.productMutationAuthorized, false, 'productMutationAuthorized');
  equal(report.staticOnly, true, 'staticOnly');
  equal(report.runtimeClaim, false, 'runtimeClaim');
  equal(report.originalParityClaimed, false, 'originalParityClaimed');
  check(
    typeof report.generatedAt === 'string'
      && Number.isFinite(Date.parse(report.generatedAt)),
    'generatedAt-invalid',
  );
  equal(
    report.scope?.activeZoneIds,
    RF_W071_ACTIVE_ZONE_IDS,
    'scope.activeZoneIds',
  );
  equal(
    report.scope?.outdoorZoneIds,
    RF_W071_OUTDOOR_ZONE_IDS,
    'scope.outdoorZoneIds',
  );
  equal(
    report.scope?.interiorZoneIds,
    RF_W071_INTERIOR_ZONE_IDS,
    'scope.interiorZoneIds',
  );
  equal(
    report.scope?.canonicalInteriorZoneIds,
    RF_W071_CANONICAL_INTERIOR_ZONE_IDS,
    'scope.canonicalInteriorZoneIds',
  );
  equal(
    report.scope?.terrainMissingZoneIds,
    RF_W071_TERRAIN_MISSING_ZONE_IDS,
    'scope.terrainMissingZoneIds',
  );
  equal(
    report.scope?.terrainAuthoritativeZeroZoneIds,
    RF_W071_TERRAIN_AUTHORITATIVE_ZERO_ZONE_IDS,
    'scope.terrainAuthoritativeZeroZoneIds',
  );
  equal(report.scope?.aliasMap, RF_W071_ALIAS_MAP, 'scope.aliasMap');
  equal(
    report.scope?.starterVillages,
    RF_W071_STARTER_VILLAGES,
    'scope.starterVillages',
  );
  equal(
    report.scope?.w059,
    RF_W071_W059_STATUS,
    'scope.w059',
  );
  equal(report.thresholds, RF_W071_THRESHOLDS, 'thresholds');
  const sourcePins = Array.isArray(report.sourcePins)
    ? report.sourcePins
    : [];
  check(
    Array.isArray(report.sourcePins)
      && sourcePins.length === 24
      && new Set(sourcePins.map((pin) => pin?.key)).size === 24,
    'sourcePins-shape',
  );
  check(
    sourcePins.length === 24
      && sourcePins.every((pin) => (
        typeof pin?.key === 'string'
        && typeof pin?.path === 'string'
        && Number.isInteger(pin?.bytes)
        && pin.bytes > 0
        && /^[0-9a-f]{64}$/.test(String(pin?.sha256))
    )),
    'sourcePins-metadata',
  );
  check(
    report.inputIntegrity?.allPinnedInputsMatch === true
      && report.inputIntegrity?.pinnedInputCount === sourcePins.length,
    'inputIntegrity',
  );
  check(
    report.authorization?.readOnly === true
      && report.authorization?.productMutationAllowed === false
      && report.authorization?.networkUsed === false
      && report.authorization?.sshUsed === false
      && report.authorization?.browserUsed === false
      && report.authorization?.serviceStarted === false
      && report.authorization?.databaseAccess === false
      && report.authorization?.gitWritePerformed === false
      && report.authorization?.originalClientExecuted === false
      && report.authorization?.productChangesApplied === false,
    'authorization-boundary',
  );
  check(Array.isArray(report.zones), 'zones-not-array');
  const zones = Array.isArray(report.zones) ? report.zones : [];
  equal(zones.length, 17, 'zones.length');
  equal(
    zones.map((zone) => zone.zoneId),
    RF_W071_ACTIVE_ZONE_IDS,
    'zones.ids',
  );
  check(
    zones.every((zone) => (
      typeof zone.name === 'string'
      && ['FAIL', 'BLOCKED'].includes(zone.status)
      && Array.isArray(zone.blockers)
      && zone.blockers.length > 0
      && Array.isArray(zone.repairQueueIds)
      && Array.isArray(zone.evidenceLocators?.originalStatic)
      && zone.evidenceLocators.originalStatic.length >= 7
      && Array.isArray(zone.evidenceLocators?.currentWebStatic)
      && zone.evidenceLocators.currentWebStatic.length >= 6
    )),
    'zones-shape',
  );
  const missingRows = zones.filter((zone) => (
    MISSING_TERRAIN_SET.has(zone.zoneId)
  ));
  check(
    missingRows.length === 4
      && missingRows.every((zone) => (
        zone.status === 'BLOCKED'
        && zone.terrain.available === false
        && zone.terrain.missing === true
        && zone.terrain.runtimeGroundAuthoritative === false
        && zone.grounding.w052.interior?.effectiveStatus === 'BLOCKED'
        && zone.grounding.w052.interior?.missingTerrainMasksPass === true
      )),
    'missing-terrain-fail-closed',
  );
  const unauthorizedZeroRows = zones.filter((zone) => (
    !MISSING_TERRAIN_SET.has(zone.zoneId)
      && !RF_W071_TERRAIN_AUTHORITATIVE_ZERO_ZONE_IDS.includes(zone.zoneId)
      && zone.terrain.available !== true
  ));
  check(unauthorizedZeroRows.length === 0, 'terrain-availability-incomplete');
  const summary = report.summary ?? {};
  equal(summary.activeZonesEvaluated, 17, 'summary.activeZonesEvaluated');
  equal(summary.activeZonesExpected, 17, 'summary.activeZonesExpected');
  equal(summary.zonesPassed, 0, 'summary.zonesPassed');
  equal(summary.zonesFailed, 13, 'summary.zonesFailed');
  equal(summary.zonesBlocked, 4, 'summary.zonesBlocked');
  equal(summary.outdoorZones, 6, 'summary.outdoorZones');
  equal(summary.interiorZones, 11, 'summary.interiorZones');
  equal(summary.starterVillages, 3, 'summary.starterVillages');
  equal(summary.terrainPresentZones, 13, 'summary.terrainPresentZones');
  equal(summary.terrainMissingZones, 4, 'summary.terrainMissingZones');
  equal(summary.terrainAuthoritativeZeroZones, 1, 'summary.terrainAuthoritativeZeroZones');
  equal(summary.terrainMissingIds, RF_W071_TERRAIN_MISSING_ZONE_IDS, 'summary.terrainMissingIds');
  equal(summary.w057ZonePassCount, 4, 'summary.w057ZonePassCount');
  equal(summary.w057ZoneFailCount, 13, 'summary.w057ZoneFailCount');
  equal(summary.outdoorEnvironmentInstanceCount, 1098, 'summary.outdoorEnvironmentInstanceCount');
  equal(summary.groundingCandidateCount, 1154, 'summary.groundingCandidateCount');
  equal(summary.outdoorGroundingCandidateCount, 883, 'summary.outdoorGroundingCandidateCount');
  equal(summary.interiorGroundingCandidateCount, 271, 'summary.interiorGroundingCandidateCount');
  equal(
    summary.groundingTriggerCounts,
    {
      supportFloating: 290,
      terrainPenetration: 848,
      unevenSupport: 47,
      bridgeCandidate: 52,
    },
    'summary.groundingTriggerCounts',
  );
  equal(summary.overlapCandidateCount, 3369, 'summary.overlapCandidateCount');
  equal(
    summary.overlapByDomain,
    { outdoor: 609, interior: 2760 },
    'summary.overlapByDomain',
  );
  equal(summary.footprintOverflowCandidateCount, 10, 'summary.footprintOverflowCandidateCount');
  equal(summary.unresolvedRecordCount, 5, 'summary.unresolvedRecordCount');
  equal(summary.type4RecordCount, 64, 'summary.type4RecordCount');
  equal(summary.e162.mappingRows, 12873, 'summary.e162.mappingRows');
  equal(summary.e162.mappingMismatchCount, 0, 'summary.e162.mappingMismatchCount');
  equal(summary.e162.candidateRows, 4558, 'summary.e162.candidateRows');
  equal(summary.e162.candidateNumericComparisons, 77486, 'summary.e162.candidateNumericComparisons');
  equal(summary.e162.candidateNumericMismatches, 0, 'summary.e162.candidateNumericMismatches');
  equal(summary.w052.status, 'FAIL', 'summary.w052.status');
  equal(summary.w052.checksPassed, 1, 'summary.w052.checksPassed');
  equal(summary.w052.checksFailed, 2, 'summary.w052.checksFailed');
  equal(summary.w052.rawInteriorChecked, 11, 'summary.w052.rawInteriorChecked');
  equal(summary.w052.rawInteriorPassed, 6, 'summary.w052.rawInteriorPassed');
  equal(summary.w052.rawInteriorFailed, 5, 'summary.w052.rawInteriorFailed');
  equal(
    summary.w052.rawInteriorFailedZoneIds,
    ['122', '131', '222', '321', '322'],
    'summary.w052.rawInteriorFailedZoneIds',
  );
  equal(
    summary.w052.missingTerrainMaskedPassZoneIds,
    ['120', '220', '320', '520'],
    'summary.w052.missingTerrainMaskedPassZoneIds',
  );
  equal(summary.e172.status, 'PASS', 'summary.e172.status');
  equal(summary.e172.assertionsPassed, 1761, 'summary.e172.assertionsPassed');
  equal(summary.e172.assertionsTotal, 1761, 'summary.e172.assertionsTotal');
  equal(summary.e172.assertionsFailed, 0, 'summary.e172.assertionsFailed');
  equal(summary.e172.productionAlignmentMismatches, 0, 'summary.e172.productionAlignmentMismatches');
  equal(summary.e172.sourceElevationAllTwentySeven.count, 27, 'summary.e172.allTwentySeven.count');
  equal(summary.e172.sourceElevationAllTwentySeven.nonBridgeCount, 26, 'summary.e172.allTwentySeven.nonBridgeCount');
  equal(summary.e172.fusedHeight499Comparison.different, 109, 'summary.e172.fused.different');
  equal(summary.w063.status, 'FAIL', 'summary.w063.status');
  equal(summary.w063.probes, 5, 'summary.w063.probes');
  equal(summary.w063.targetDrawMatched, 5, 'summary.w063.targetDrawMatched');
  equal(summary.w063.sourceElevationPreserved, 5, 'summary.w063.sourceElevationPreserved');
  equal(summary.seams.w032StableZones, 17, 'summary.seams.w032StableZones');
  equal(summary.seams.legacySeams, 29, 'summary.seams.legacySeams');
  equal(summary.seams.canonical499Seams, 32, 'summary.seams.canonical499Seams');
  equal(summary.seams.canonical499LayerCount, 11, 'summary.seams.canonical499LayerCount');
  equal(summary.seams.legacy499LayerCount, 10, 'summary.seams.legacy499LayerCount');
  equal(summary.seams.e140Closed, false, 'summary.seams.e140Closed');
  equal(
    summary.seams.highContrastFocusSeams
      .filter((entry) => entry.highContrast)
      .map((entry) => entry.zoneId),
    ['199', '299', '499'],
    'summary.seams.highContrastFocusSeams',
  );
  equal(summary.selectors.anomalyCount, 16, 'summary.selectors.anomalyCount');
  equal(summary.adjacentEdges.zoningPointRawRows, 110, 'summary.adjacentEdges.zoningPointRawRows');
  equal(summary.adjacentEdges.zoningPointNodes, 50, 'summary.adjacentEdges.zoningPointNodes');
  equal(summary.adjacentEdges.activeDirectedEdges, 34, 'summary.adjacentEdges.activeDirectedEdges');
  equal(summary.adjacentEdges.combinedUndirectedEdges, 18, 'summary.adjacentEdges.combinedUndirectedEdges');
  equal(summary.adjacentEdges.ticketDirections, 2, 'summary.adjacentEdges.ticketDirections');
  equal(summary.portals.rawRows, 42, 'summary.portals.rawRows');
  equal(summary.portals.activeDestinationRows, 3, 'summary.portals.activeDestinationRows');
  equal(summary.portals.consumedRows, 6, 'summary.portals.consumedRows');
  equal(summary.portals.unconsumedRows, 36, 'summary.portals.unconsumedRows');
  equal(summary.portals.coverageComplete, false, 'summary.portals.coverageComplete');
  equal(summary.gates.activeGateCount, 36, 'summary.gates.activeGateCount');
  equal(
    summary.gates.bindingClassCounts,
    { direct: 4, heuristic: 6, 'no-evidence': 26 },
    'summary.gates.bindingClassCounts',
  );
  equal(summary.gates.renderedCount, 0, 'summary.gates.renderedCount');
  equal(summary.gates.runtimeClosedCount, 0, 'summary.gates.runtimeClosedCount');
  equal(
    summary.water.coveredZoneIds,
    ['299', '410', '499', '599'],
    'summary.water.coveredZoneIds',
  );
  equal(
    summary.water.manifestOnlyZoneIds,
    ['199', '399'],
    'summary.water.manifestOnlyZoneIds',
  );
  equal(
    summary.water.runtimeVisibleZoneIds,
    ['299', '499', '599'],
    'summary.water.runtimeVisibleZoneIds',
  );
  equal(
    summary.water.blockedPlacementZoneIds,
    ['410'],
    'summary.water.blockedPlacementZoneIds',
  );
  equal(summary.water.uncoveredCount, 13, 'summary.water.uncoveredCount');
  equal(summary.water.realtimeWaterWired, false, 'summary.water.realtimeWaterWired');
  equal(summary.water.collisionWired, false, 'summary.water.collisionWired');
  equal(summary.water.swimmingWired, false, 'summary.water.swimmingWired');
  equal(summary.water.serverWaterEntities, false, 'summary.water.serverWaterEntities');
  equal(summary.w059, RF_W071_W059_STATUS, 'summary.w059');
  check(
    summary.repairQueue?.total
      === report.w072RepairQueue?.length
      && summary.repairQueue.total > 0,
    'summary.repairQueue-total',
  );
  check(Array.isArray(report.w072RepairQueue), 'repairQueue-not-array');
  const queue = Array.isArray(report.w072RepairQueue)
    ? report.w072RepairQueue
    : [];
  check(
    new Set(queue.map((item) => item.id)).size === queue.length,
    'repairQueue-duplicate-id',
  );
  equal(
    queue,
    sortRepairQueue(queue),
    'repairQueue-order',
  );
  check(
    queue.every((item) => (
      ['P0', 'P1', 'P2'].includes(item.priority)
      && Array.isArray(item.zoneIds)
      && item.zoneIds.length > 0
      && item.zoneIds.every((zoneId) => ACTIVE_ZONE_SET.has(zoneId))
      && Array.isArray(item.originalEvidence)
      && item.originalEvidence.length > 0
      && typeof item.implementationRequirement === 'string'
      && item.implementationRequirement.length > 0
      && typeof item.expectedArtifact === 'string'
      && item.expectedArtifact.length > 0
      && Array.isArray(item.acceptance)
      && item.acceptance.length > 0
      && typeof item.failureFallback === 'string'
      && item.failureFallback.length > 0
      && item.productMutationAuthorized === false
    )),
    'repairQueue-shape',
  );
  const queueIds = new Set(queue.map((item) => item.id));
  check(
    zones.every((zone) => (
      zone.repairQueueIds.length > 0
      && zone.repairQueueIds.every((id) => queueIds.has(id))
    )),
    'zone-repairQueue-refs',
  );
  equal(report.failureCodes, RF_W071_FAILURE_CODES, 'failureCodes');
  equal(report.failureFallback, RF_W071_FAILURE_FALLBACK, 'failureFallback');
  equal(report.acceptanceVectors, RF_W071_ACCEPTANCE_VECTORS, 'acceptanceVectors');
  return {
    valid: failures.length === 0,
    failures,
  };
}

export function validateRfW071Report(report) {
  try {
    return validateRfW071ReportUnsafe(report);
  } catch (error) {
    return {
      valid: false,
      failures: [
        `validation-exception:${error?.message ?? String(error)}`,
      ],
    };
  }
}
