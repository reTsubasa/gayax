export const E155_WORK_ITEM = 'E155';
export const E155_ISSUE = 135;
export const E155_ROUND = 131;
export const E155_DATE = '2026-12-19';
export const E155_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const E155_STATIC_ONLY_PHRASE = '仅静态契约闭环，不是 live 1:1';

export const E155_CONTRACT_SCHEMA =
  'gayax-e155-portal-static-binding-contract-v1';
export const E155_DECISION_TABLE_SCHEMA =
  'gayax-e155-portal-static-binding-decision-table-v1';
export const E155_MANIFEST_SCHEMA =
  'gayax-e155-portal-static-binding-manifest-v1';
export const E155_REPORT_SCHEMA =
  'gayax-e155-portal-static-binding-report-v1';

export const E155_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e155-portal-static-binding-contract';
export const E155_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'decision-table.json',
  'manifest.json',
  'report.md',
].sort());

export const E155_RESIDUAL_IDS = Object.freeze([
  'E155-R01',
  'E155-R02',
  'E155-R03',
  'E155-R04',
  'E155-R05',
  'E155-R06',
  'E155-R07',
]);

export const DIRECT_GATE_CODES = Object.freeze([
  'G09',
  'G15',
  'G19',
  'G24',
]);

export const HEURISTIC_GATE_CODES = Object.freeze([
  'G01',
  'G06',
  'G12',
  'G16',
  'G21',
  'G25',
]);

export const NO_EVIDENCE_GATE_CODES = Object.freeze([
  'G02',
  'G03',
  'G04',
  'G05',
  'G07',
  'G08',
  'G10',
  'G11',
  'G13',
  'G14',
  'G17',
  'G18',
  'G20',
  'G22',
  'G23',
  'G26',
  'G27',
  'G28',
  'G29',
  'G30',
  'G31',
  'G32',
  'G33',
  'G34',
  'G35',
  'G36',
]);

export const DEPENDENCY_CHAIN_IDS = Object.freeze([
  'L1-original-zone-loader-type6-record',
  'L2-server-active-zoningpoint-aabb-join',
  'L3-noconvert-id-to-nif-texture',
  'L4-nif-avobject-appculled-propagate',
  'L5-runtime-instance-frame-visibility',
  'L6-web-resolver-assets-routes',
]);

export const CURRENT_WEB_PORTAL_CAPABILITIES = Object.freeze({
  allowlistedModelIds: Object.freeze(['es_portal', 'ge_portal']),
  importerModelIds: Object.freeze(['es_portal', 'ge_portal']),
  convertedModelIds: Object.freeze(['es_portal', 'ge_portal']),
  modelRouteModelIds: Object.freeze(['es_portal', 'ge_portal']),
  textureRouteFileNames: Object.freeze([
    'es_portal_00.png',
    'es_portal_01.png',
    'ge_portal_00.png',
    'ge_portal_01.png',
  ]),
  runtimePackageModelIds: Object.freeze(['es_portal', 'ge_portal']),
  runtimeVisibilityObservedGateCodes: Object.freeze([]),
});

const GATE_IDENTITY_FIELDS = Object.freeze([
  ['G01', 120, 199, 'gateway', 36, 12001, false],
  ['G02', 121, 131, 'dungeon', 103, null, false],
  ['G03', 121, 199, 'dungeon', 37, null, false],
  ['G04', 122, 199, 'dungeon', 90, null, false],
  ['G05', 131, 121, 'dungeon', 104, null, false],
  ['G06', 199, 120, 'gateway', 35, 10101, false],
  ['G07', 199, 121, 'dungeon', 38, null, false],
  ['G08', 199, 122, 'dungeon', 89, null, false],
  ['G09', 199, 299, 'gateway', 43, null, false],
  ['G10', 199, 499, 'gateway', 53, null, false],
  ['G11', 199, 599, 'island', 112, null, false],
  ['G12', 220, 299, 'gateway', 40, 22001, false],
  ['G13', 221, 299, 'dungeon', 42, null, false],
  ['G14', 222, 299, 'dungeon', 52, null, false],
  ['G15', 299, 199, 'gateway', 44, null, false],
  ['G16', 299, 220, 'gateway', 39, 20101, false],
  ['G17', 299, 221, 'dungeon', 41, null, false],
  ['G18', 299, 222, 'dungeon', 51, null, false],
  ['G19', 299, 399, 'gateway', 49, null, false],
  ['G20', 299, 499, 'gateway', 72, null, false],
  ['G21', 320, 399, 'gateway', 48, 32001, false],
  ['G22', 321, 399, 'dungeon', 46, null, false],
  ['G23', 322, 399, 'dungeon', 92, null, false],
  ['G24', 399, 299, 'gateway', 50, null, false],
  ['G25', 399, 320, 'gateway', 47, 30101, false],
  ['G26', 399, 321, 'dungeon', 45, null, false],
  ['G27', 399, 322, 'dungeon', 91, null, false],
  ['G28', 399, 499, 'gateway', 80, null, false],
  ['G29', 410, 499, 'hub', null, null, true],
  ['G30', 499, 199, 'gateway', 54, null, false],
  ['G31', 499, 299, 'gateway', 71, null, false],
  ['G32', 499, 399, 'gateway', 79, null, false],
  ['G33', 499, 410, 'hub', null, null, true],
  ['G34', 520, 599, 'dungeon', 107, null, false],
  ['G35', 599, 199, 'island', 111, null, false],
  ['G36', 599, 520, 'dungeon', 106, null, false],
]);

const DIRECT_SPECS = Object.freeze({
  G09: Object.freeze({
    activeZoningPointPhysicalIndex: 42,
    activeZpid: 43,
    flags: 0,
    noconvertFileName: 'portal_1.NIF',
    noconvertId: 3,
    recordIndex: 411,
    rawRecordSha256:
      'ea90a17082017c7c96bf4cf6afe8e2d4a512fd871c56f0ee09eb9d1e67684f14',
    sourceFile: 'z103.tob',
    tobKey: 'z103:411',
    type: 6,
    typeId: 3,
  }),
  G15: Object.freeze({
    activeZoningPointPhysicalIndex: 43,
    activeZpid: 44,
    flags: 0,
    noconvertFileName: 'portal_1.NIF',
    noconvertId: 3,
    recordIndex: 28,
    rawRecordSha256:
      'ea7e5731dff600c54dbace57a8a5f87b7a7dabdb0721e81976074f149f56f3cd',
    sourceFile: 'z203.tob',
    tobKey: 'z203:28',
    type: 6,
    typeId: 3,
  }),
  G19: Object.freeze({
    activeZoningPointPhysicalIndex: 48,
    activeZpid: 49,
    flags: 0,
    noconvertFileName: 'portal_1.NIF',
    noconvertId: 3,
    recordIndex: 453,
    rawRecordSha256:
      'ebdf4e105b4e399e62209266c33caab4fe07f41ef0c9dba0e3870d4d2dd29050',
    sourceFile: 'z203.tob',
    tobKey: 'z203:453',
    type: 6,
    typeId: 3,
  }),
  G24: Object.freeze({
    activeZoningPointPhysicalIndex: 49,
    activeZpid: 50,
    flags: 0,
    noconvertFileName: 'portal_1.NIF',
    noconvertId: 3,
    recordIndex: 75,
    rawRecordSha256:
      '0a4d2dd87f57d680fb4433163d10ff127caa9c1934ee88aa21028fcc7e71b7e4',
    sourceFile: 'z303.tob',
    tobKey: 'z303:75',
    type: 6,
    typeId: 3,
  }),
});

export const E155_GATE_SPECS = Object.freeze(
  GATE_IDENTITY_FIELDS.map(([
    code,
    zoneId,
    destinationZoneId,
    routeKind,
    routeZpid,
    anchorPortalId,
    routeCombinedZoneMapping,
  ]) => {
    const bindingClass = DIRECT_GATE_CODES.includes(code)
      ? 'direct'
      : HEURISTIC_GATE_CODES.includes(code)
        ? 'heuristic'
        : 'no-evidence';
    return Object.freeze({
      activeZoningPointPhysicalIndex:
        bindingClass === 'direct'
          ? DIRECT_SPECS[code].activeZoningPointPhysicalIndex
          : null,
      anchorPortalId,
      bindingClass,
      code,
      currentWebModelId: bindingClass === 'heuristic'
        ? 'es_portal'
        : 'ge_portal',
      destinationZoneId,
      directRawRecordSha256:
        bindingClass === 'direct' ? DIRECT_SPECS[code].rawRecordSha256 : null,
      directTobKey:
        bindingClass === 'direct' ? DIRECT_SPECS[code].tobKey : null,
      gateId: `gate-zone-${destinationZoneId}`,
      routeCombinedZoneMapping,
      routeDirectionId: `${zoneId}->${destinationZoneId}`,
      routeKind,
      routeZpid,
      zoneId,
    });
  }),
);

export const E155_GATE_SPECS_BY_CODE = new Map(
  E155_GATE_SPECS.map((spec) => [spec.code, spec]),
);

export const ALL_GATE_CODES = Object.freeze(
  E155_GATE_SPECS.map((spec) => spec.code),
);

export const E155_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'E155-R01',
    area: 'direct-four-model-selection-web-correction',
    status: 'open',
    owner: 'RR-06+RR-07',
    summary:
      'G09/G15/G19/G24 的静态直接模型为 portal_1；当前 Web 仍解析为 ge_portal，且 portal_1 未转换、未列入白名单、未注册路由。',
    boundary: 'webCorrectionApplied=false',
    nextStep:
      '先取得逐门运行态可见性与碰撞证据，再完成 portal_1 转换/路由/贴图/粒子接线；不得直接切模型或强行显示。',
  }),
  Object.freeze({
    id: 'E155-R02',
    area: 'heuristic-six-exact-anchor-unconfirmed',
    status: 'open',
    owner: 'RR-06+RR-07',
    summary:
      'G01/G06/G12/G16/G21/G25 仅有 exact-anchor es_portal 启发式，不是 TOB type6→active ZoningPoint 的直接模型绑定。',
    boundary: 'promotedToDirect=false',
    nextStep:
      '寻找 source-zone TOB/运行时加载记录或逐门可见模型证据，证明 es_portal 后才可提升。',
  }),
  Object.freeze({
    id: 'E155-R03',
    area: 'no-evidence-twenty-six-unbound',
    status: 'open',
    owner: 'RR-06+RR-07',
    summary:
      '26 门既无 TOB type6 直接绑定，也无 exact-anchor 启发式；当前 Web 的 ge_portal 是临时猜测，不是原版事实。',
    boundary: 'modelSelectionMustStayOpen=true',
    nextStep:
      '逐门补齐原版加载/场景树/运行时对象证据；补证前保持模型选择未决。',
  }),
  Object.freeze({
    id: 'E155-R04',
    area: 'live-portal-visibility-frame-state',
    status: 'open',
    owner: 'RR-07+RR-16',
    summary:
      '36/36 门原版运行态可见性未观测；m_bAppCulled/propagate 只有静态扫描，当前 Web 0/36 渲染不是原版可见性结论。',
    boundary: 'runtimeVisibilityObserved=false',
    nextStep:
      '采集原版逐门实例、场景邻域、帧时序与可见状态见证，再决定 Web 是否允许渲染。',
  }),
  Object.freeze({
    id: 'E155-R05',
    area: 'runtime-animation-particle-texture',
    status: 'open',
    owner: 'RR-07+RR-16',
    summary:
      'portal_1 的 8060 槽/1279 活跃粒子、GrowFade 与 portal_1_00.png 只有静态归档；es/ge 的 keyframe/UV 运行播放同样未观测。',
    boundary: 'runtimePlaybackObserved=false',
    nextStep:
      '先验证 NIF 转换与贴图/粒子运行态，再实现浏览器动画和材质合成。',
  }),
  Object.freeze({
    id: 'E155-R06',
    area: 'authoritative-collision-and-per-gate-event',
    status: 'open',
    owner: 'RR-06+RR-16',
    summary:
      'NIF 碰撞仅 diagnostic candidate，原版 world+0xffb4 空间树运行查询未闭合；E94 Event 表 0 行，泛化 eventmsg 链不构成逐门 Event/skill 绑定。',
    boundary: 'authoritativeCollisionObserved=false; perGateEventObserved=false',
    nextStep:
      '分别采集原版碰撞接触、door/Event 运行路径与逐门触发数据；禁止把 E107/E112 door state 或 eventmsg 混作 Portal 可见/触发证据。',
  }),
  Object.freeze({
    id: 'E155-R07',
    area: 'current-web-wiring-not-applied',
    status: 'open',
    owner: 'RR-06+RR-07+RR-16',
    summary:
      '本轮只形成静态决定表；没有修改产品源码、模型导入器、资源白名单、HTTP 路由或渲染器，也没有开启任何门。',
    boundary: 'productWiringApplied=false',
    nextStep:
      '待 R01–R06 证据与实现完成后再按版本化任务接线，并以逐门 QA 与视觉对照验收。',
  }),
]);

const EXPECTED_RESIDUAL_IDS = Object.freeze(
  E155_RESIDUAL_SPECS.map((entry) => entry.id),
);

const EXPECTED_VISIBILITY = Object.freeze({
  currentWebRendered: false,
  currentWebVisible: false,
  currentWebVisibleInWorld: false,
  inferenceFromStaticFlagsAllowed: false,
  observed: null,
  runtimeClosed: false,
  status: 'open-must-not-render',
});

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sameValue(left, right) {
  return canonicalJson(left) === canonicalJson(right);
}

export function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map((entry) => canonicalJson(entry)).join(',')}]`;
  }
  if (isObject(value)) {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

export function buildGateResidualIds(bindingClass) {
  if (bindingClass === 'direct') {
    return [
      'E155-R01',
      'E155-R04',
      'E155-R05',
      'E155-R06',
      'E155-R07',
    ];
  }
  if (bindingClass === 'heuristic') {
    return [
      'E155-R02',
      'E155-R04',
      'E155-R05',
      'E155-R06',
      'E155-R07',
    ];
  }
  if (bindingClass === 'no-evidence') {
    return [
      'E155-R03',
      'E155-R04',
      'E155-R05',
      'E155-R06',
      'E155-R07',
    ];
  }
  throw new Error(`E155_UNKNOWN_BINDING_CLASS:${bindingClass}`);
}

export function assertPortalEvidenceSeparation(snapshot) {
  if (!isObject(snapshot)) {
    throw new Error('E155_EVIDENCE_SEPARATION_SNAPSHOT_REQUIRED');
  }
  const { portalVisibility, doorState, collision, event, morphProjection } =
    snapshot;
  if (!isObject(portalVisibility)) {
    throw new Error('E155_PORTAL_VISIBILITY_BOUNDARY_REQUIRED');
  }
  if (
    portalVisibility.source
      !== 'portal-nif-m-appculled-propagate-frame-state'
    || portalVisibility.observed !== null
    || portalVisibility.currentWebFilterCannotProveOriginal !== true
  ) {
    throw new Error('E155_PORTAL_VISIBILITY_RUNTIME_BOUNDARY_MISMATCH');
  }
  if (portalVisibility.staticFlagsInferenceAllowed !== false) {
    throw new Error(
      'E155_STATIC_FLAGS_RUNTIME_VISIBILITY_INFERENCE',
    );
  }

  if (
    !isObject(doorState)
    || sameValue(doorState.ownerEvidenceIds, ['E107', 'E112']) !== true
    || doorState.serverState !== 'spawn+0x170'
    || doorState.clientRequestOpcode !== '0x8002'
    || doorState.scope !== 'door-state-and-client-request-only'
  ) {
    throw new Error('E155_DOOR_STATE_BOUNDARY_MISMATCH');
  }
  if (doorState.equivalentToPortalVisibility !== false) {
    throw new Error('E155_DOOR_STATE_VISIBILITY_CONFLATION');
  }

  if (
    !isObject(collision)
    || collision.nifCandidateAuthority !== 'candidate-diagnostic-only'
    || collision.webCanOccupyIntegrated !== false
    || collision.triggerBoxIsNotOriginalSpatialTree !== true
  ) {
    throw new Error('E155_COLLISION_BOUNDARY_MISMATCH');
  }
  if (collision.nifCandidateAuthoritativeBlockingApplied !== false) {
    throw new Error('E155_NIF_COLLISION_AUTHORITY_CONFLATION');
  }

  if (!isObject(event)) {
    throw new Error('E155_EVENT_BOUNDARY_REQUIRED');
  }
  if (
    event.e94EventTableRows !== 0
    || event.e94SpawnGroupEventIdZeroRows !== 32069
  ) {
    throw new Error('E155_EVENT_TABLE_ROWS_MISMATCH');
  }
  if (event.perGateBindingObserved !== false) {
    throw new Error('E155_EVENT_PER_GATE_BINDING_CONFLATION');
  }
  if (
    event.genericEventMsgStaticChainOnly !== true
    || event.eventMsgQueueIsNotE94EventTable !== true
  ) {
    throw new Error('E155_EVENT_MSG_AND_EVENT_TABLE_CONFLATION');
  }

  if (
    !isObject(morphProjection)
    || morphProjection.morphExcludedRuntimeInferenceAllowed !== false
    || morphProjection.originalRuntimeVisibility !== null
  ) {
    throw new Error('E155_MORPH_PROJECTION_RUNTIME_CONFLATION');
  }
  return true;
}

function assertCounts(counts) {
  if (!isObject(counts)) {
    throw new Error('E155_COUNTS_REQUIRED');
  }
  if (counts.directDeterminateGates !== 4) {
    throw new Error('E155_COUNTS_DIRECT_MISMATCH');
  }
  if (counts.heuristicUnconfirmedGates !== 6) {
    throw new Error('E155_COUNTS_HEURISTIC_MISMATCH');
  }
  if (counts.noEvidenceUnboundGates !== 26) {
    throw new Error('E155_COUNTS_NO_EVIDENCE_MISMATCH');
  }
  if (counts.unclosedDirectGates !== 32) {
    throw new Error('E155_COUNTS_UNCLOSED_DIRECT_MISMATCH');
  }
  if (counts.gates !== 36) {
    throw new Error('E155_COUNTS_GATES_MISMATCH');
  }
  if (counts.activeWorlds !== 17) {
    throw new Error('E155_COUNTS_WORLDS_MISMATCH');
  }
  if (counts.currentWebVisibleGates !== 0) {
    throw new Error('E155_COUNTS_CURRENT_WEB_VISIBLE_MISMATCH');
  }
  if (counts.currentWebRenderedGates !== 0) {
    throw new Error('E155_COUNTS_CURRENT_WEB_RENDERED_MISMATCH');
  }
  if (counts.currentWebEsPortalGates !== 6) {
    throw new Error('E155_COUNTS_CURRENT_WEB_ES_MISMATCH');
  }
  if (counts.currentWebGePortalGates !== 30) {
    throw new Error('E155_COUNTS_CURRENT_WEB_GE_MISMATCH');
  }
  if (counts.directCurrentWebMismatchGates !== 4) {
    throw new Error('E155_COUNTS_DIRECT_CURRENT_WEB_MISMATCH');
  }
  if (counts.runtimeVisibilityObservedGates !== 0) {
    throw new Error('E155_COUNTS_RUNTIME_VISIBILITY_MISMATCH');
  }
  if (counts.runtimeClaimedClosedGates !== 0) {
    throw new Error('E155_COUNTS_RUNTIME_CLOSED_MISMATCH');
  }
  if (counts.residuals !== 7) {
    throw new Error('E155_COUNTS_RESIDUALS_MISMATCH');
  }
}

function assertGateIdentity(gate, spec) {
  if (spec.routeZpid === null && gate.identity?.routeZpid !== null) {
    throw new Error(`E155_COMBINED_ZONE_ROUTE_ZPID_MUST_BE_NULL:${gate.code}`);
  }
  const expected = {
    anchorPortalId: spec.anchorPortalId,
    destinationZoneId: spec.destinationZoneId,
    gateId: spec.gateId,
    routeCombinedZoneMapping: spec.routeCombinedZoneMapping,
    routeDirectionId: spec.routeDirectionId,
    routeKind: spec.routeKind,
    routeZpid: spec.routeZpid,
    zoneId: spec.zoneId,
  };
  if (!sameValue(gate.identity, expected)) {
    throw new Error(`E155_GATE_IDENTITY_MISMATCH:${gate.code}`);
  }
}

function assertGateModelSelection(gate, spec) {
  const selection = gate.modelSelection;
  if (!isObject(selection)) {
    throw new Error(`E155_GATE_MODEL_SELECTION_REQUIRED:${gate.code}`);
  }
  if (
    selection.appliedModelId !== null
    || selection.webApplyAllowed !== false
    || selection.currentWebModelId !== spec.currentWebModelId
  ) {
    throw new Error(`E155_GATE_MODEL_SELECTION_BOUNDARY_MISMATCH:${gate.code}`);
  }

  if (spec.bindingClass === 'direct') {
    if (selection.selectedModelId !== 'portal_1') {
      throw new Error(`E155_DIRECT_GATE_MODEL_MUST_BE_PORTAL_1:${gate.code}`);
    }
    if (
      selection.status !== 'determinate-static-model'
      || selection.candidateModelId !== null
      || selection.promotableToDirect !== false
      || selection.currentWebModelId !== 'ge_portal'
      || selection.currentWebSelectionStatus !== 'wrong-must-not-apply'
      || selection.currentWebMismatch !== true
      || selection.heuristicEvidence !== null
    ) {
      throw new Error(
        `E155_DIRECT_GATE_MODEL_SELECTION_MISMATCH:${gate.code}`,
      );
    }
    const expectedEvidence = {
      activeZoningPointPhysicalIndex: spec.activeZoningPointPhysicalIndex,
      activeZpid: spec.routeZpid,
      directModelId: 'portal_1',
      flags: 0,
      noconvertFileName: 'portal_1.NIF',
      noconvertId: 3,
      rawRecordSha256: spec.directRawRecordSha256,
      recordIndex: Number(spec.directTobKey.split(':')[1]),
      sourceFile: `${spec.directTobKey.split(':')[0]}.tob`,
      tobKey: spec.directTobKey,
      type: 6,
      typeId: 3,
    };
    if (!sameValue(selection.directEvidence, expectedEvidence)) {
      throw new Error(`E155_DIRECT_GATE_TOB_EVIDENCE_MISMATCH:${gate.code}`);
    }
    return;
  }

  if (spec.bindingClass === 'heuristic') {
    if (selection.selectedModelId !== null) {
      throw new Error(`E155_HEURISTIC_MODEL_PROMOTED:${gate.code}`);
    }
    if (
      selection.status !== 'unconfirmed-heuristic-must-stay-open'
      || selection.candidateModelId !== 'es_portal'
      || selection.promotableToDirect !== false
      || selection.currentWebModelId !== 'es_portal'
      || selection.currentWebSelectionStatus
        !== 'heuristic-not-authoritative-must-not-apply'
      || selection.currentWebMismatch !== false
      || selection.directEvidence !== null
      || !isObject(selection.heuristicEvidence)
      || selection.heuristicEvidence.anchorPortalId !== spec.anchorPortalId
      || selection.heuristicEvidence.source
        !== 'web-replica-temporary-exact-anchor'
      || selection.heuristicEvidence.authoritative !== false
    ) {
      throw new Error(
        `E155_HEURISTIC_GATE_MODEL_SELECTION_MISMATCH:${gate.code}`,
      );
    }
    return;
  }

  if (selection.selectedModelId !== null) {
    throw new Error(`E155_NO_EVIDENCE_MODEL_ASSIGNED:${gate.code}`);
  }
  if (
    selection.status !== 'must-stay-open'
    || selection.candidateModelId !== null
    || selection.promotableToDirect !== false
    || selection.currentWebModelId !== 'ge_portal'
    || selection.currentWebSelectionStatus
      !== 'unsubstantiated-must-not-apply'
    || selection.currentWebMismatch !== false
    || selection.directEvidence !== null
    || selection.heuristicEvidence !== null
  ) {
    throw new Error(
      `E155_NO_EVIDENCE_MODEL_SELECTION_MISMATCH:${gate.code}`,
    );
  }
}

function assertGateRuntimeBoundaries(gate, spec) {
  const visibility = gate.visibility;
  if (
    isObject(visibility)
    && visibility.inferenceFromStaticFlagsAllowed !== false
  ) {
    throw new Error(
      `E155_STATIC_FLAGS_CANNOT_PROVE_VISIBILITY:${gate.code}`,
    );
  }
  if (!sameValue(visibility, EXPECTED_VISIBILITY)) {
    throw new Error(
      `E155_GATE_VISIBILITY_MUST_STAY_OPEN:${gate.code}`,
    );
  }

  const candidateModelId = spec.bindingClass === 'direct'
    ? 'portal_1'
    : spec.bindingClass === 'heuristic'
      ? 'es_portal'
      : null;
  const expectedAnimation = {
    candidateModelId,
    runtimeClosed: false,
    runtimeObserved: null,
    status: 'open',
  };
  if (!sameValue(gate.animation, expectedAnimation)) {
    throw new Error(`E155_GATE_ANIMATION_MUST_STAY_OPEN:${gate.code}`);
  }

  const expectedCollision = {
    authoritative: false,
    candidateAuthority: 'candidate-diagnostic-only',
    runtimeClosed: false,
    status: 'open',
  };
  if (!sameValue(gate.collision, expectedCollision)) {
    throw new Error(`E155_GATE_COLLISION_MUST_STAY_OPEN:${gate.code}`);
  }

  const expectedEvent = {
    observed: null,
    perGateBindingObserved: false,
    runtimeClosed: false,
    status: 'open',
  };
  if (!sameValue(gate.event, expectedEvent)) {
    throw new Error(`E155_GATE_EVENT_MUST_STAY_OPEN:${gate.code}`);
  }

  const expectedLanding = {
    observed: null,
    rngSeed: null,
    runtimeClosed: false,
    status: 'open',
  };
  if (!sameValue(gate.landing, expectedLanding)) {
    throw new Error(`E155_GATE_LANDING_MUST_STAY_OPEN:${gate.code}`);
  }

  const expectedResidualIds = buildGateResidualIds(spec.bindingClass);
  if (!sameValue(gate.residualIds, expectedResidualIds)) {
    throw new Error(`E155_GATE_RESIDUAL_IDS_MISMATCH:${gate.code}`);
  }
}

export function assertPortalResidualRegister(residuals) {
  if (!Array.isArray(residuals)) {
    throw new Error('E155_RESIDUAL_REGISTER_REQUIRED');
  }
  if (
    !sameValue(
      residuals.map((entry) => entry?.id),
      EXPECTED_RESIDUAL_IDS,
    )
  ) {
    throw new Error('E155_RESIDUAL_IDS_MISMATCH');
  }
  for (const residual of residuals) {
    if (residual.status !== 'open') {
      throw new Error(`E155_RESIDUAL_MUST_STAY_OPEN:${residual.id}`);
    }
  }
  return true;
}

export function assertPortalStaticDecisionTable(decisionTable) {
  if (!isObject(decisionTable)) {
    throw new Error('E155_DECISION_TABLE_REQUIRED');
  }
  if (decisionTable.schema !== E155_DECISION_TABLE_SCHEMA) {
    throw new Error('E155_DECISION_TABLE_SCHEMA_MISMATCH');
  }
  if (decisionTable.workItem !== E155_WORK_ITEM) {
    throw new Error('E155_WORK_ITEM_MISMATCH');
  }
  if (decisionTable.runtimeClaim !== false) {
    throw new Error('E155_RUNTIME_CLAIM_MUST_BE_FALSE');
  }
  if (decisionTable.staticOnly !== true) {
    throw new Error('E155_STATIC_ONLY_MUST_BE_TRUE');
  }
  assertCounts(decisionTable.counts);
  if (!Array.isArray(decisionTable.gates)) {
    throw new Error('E155_GATE_ARRAY_REQUIRED');
  }
  if (
    decisionTable.gates.length !== ALL_GATE_CODES.length
    || !sameValue(
      decisionTable.gates.map((gate) => gate?.code),
      ALL_GATE_CODES,
    )
  ) {
    throw new Error('E155_GATE_SEQUENCE_MISMATCH');
  }

  for (const gate of decisionTable.gates) {
    const spec = E155_GATE_SPECS_BY_CODE.get(gate.code);
    if (!spec) {
      throw new Error(`E155_UNKNOWN_GATE:${gate.code}`);
    }
    if (gate.bindingClass !== spec.bindingClass) {
      throw new Error(`E155_BINDING_CLASS_MISMATCH:${gate.code}`);
    }
    assertGateIdentity(gate, spec);
    assertGateModelSelection(gate, spec);
    assertGateRuntimeBoundaries(gate, spec);
  }
  assertPortalResidualRegister(decisionTable.residuals);
  assertPortalEvidenceSeparation(decisionTable.evidenceSeparation);
  return true;
}

export function evaluatePortalWebApplyGate(
  request,
  capabilities = CURRENT_WEB_PORTAL_CAPABILITIES,
) {
  if (!isObject(request)) {
    throw new Error('E155_WEB_APPLY_REQUEST_REQUIRED');
  }
  if (!isObject(capabilities)) {
    throw new Error('E155_WEB_CAPABILITIES_REQUIRED');
  }
  const targetModelId = String(request.targetModelId ?? '').trim().toLowerCase();
  if (!targetModelId) {
    throw new Error('E155_WEB_APPLY_TARGET_MODEL_REQUIRED');
  }
  const blockers = [];
  const set = (values) => new Set(Array.isArray(values) ? values : []);

  if (!set(capabilities.allowlistedModelIds).has(targetModelId)) {
    blockers.push(`portal-model-not-allowlisted:${targetModelId}`);
  }
  if (!set(capabilities.modelRouteModelIds).has(targetModelId)) {
    blockers.push(`portal-model-route-missing:${targetModelId}`);
  }
  if (targetModelId === 'portal_1') {
    if (!set(capabilities.textureRouteFileNames).has('portal_1_00.png')) {
      blockers.push('portal-texture-route-missing:portal_1_00.png');
    }
  }
  if (!set(capabilities.importerModelIds).has(targetModelId)) {
    blockers.push(`portal-importer-spec-missing:${targetModelId}`);
  }
  if (!set(capabilities.convertedModelIds).has(targetModelId)) {
    blockers.push(`portal-model-not-converted:${targetModelId}`);
  }
  if (!set(capabilities.runtimePackageModelIds).has(targetModelId)) {
    blockers.push(`portal-runtime-package-missing:${targetModelId}`);
  }

  const requestedGates = Array.isArray(request.requestedGateCodes)
    ? request.requestedGateCodes
    : [];
  const observedGates = set(
    capabilities.runtimeVisibilityObservedGateCodes,
  );
  if (
    request.requestedVisibility === true
    && (
      requestedGates.length === 0
      || requestedGates.some((code) => !observedGates.has(code))
    )
  ) {
    blockers.push('portal-visibility-runtime-unobserved');
  }
  blockers.push('e155-contract-only-no-product-wiring');

  return {
    allowed: false,
    blockers,
    contractOnly: true,
    evaluatedTargetModelId: targetModelId,
  };
}

export function assertPortalWebApplyBoundary(
  request,
  capabilities = CURRENT_WEB_PORTAL_CAPABILITIES,
) {
  const evaluation = evaluatePortalWebApplyGate(request, capabilities);
  if (evaluation.allowed !== false) {
    throw new Error('E155_WEB_APPLY_MUST_FAIL_CLOSED');
  }
  if (evaluation.blockers[0] !== 'e155-contract-only-no-product-wiring') {
    throw new Error(
      `E155_WEB_APPLY_REJECTED:${evaluation.blockers[0]}`,
    );
  }
  return evaluation;
}

export function assertPortalStaticContract(contract, decisionTable) {
  if (!isObject(contract)) {
    throw new Error('E155_CONTRACT_REQUIRED');
  }
  if (contract.schema !== E155_CONTRACT_SCHEMA) {
    throw new Error('E155_CONTRACT_SCHEMA_MISMATCH');
  }
  if (contract.runtimeClaim !== false) {
    throw new Error('E155_RUNTIME_CLAIM_MUST_BE_FALSE');
  }
  if (contract.staticOnly !== true) {
    throw new Error('E155_STATIC_ONLY_MUST_BE_TRUE');
  }
  if (
    contract.workItem !== E155_WORK_ITEM
    || contract.issue !== E155_ISSUE
    || contract.round !== E155_ROUND
    || contract.date !== E155_DATE
    || contract.generatedAt !== E155_GENERATED_AT
  ) {
    throw new Error('E155_ROOT_IDENTITY_MISMATCH');
  }
  if (
    !Array.isArray(contract.dependencyChain)
    || !sameValue(
      contract.dependencyChain.map((entry) => entry?.id),
      DEPENDENCY_CHAIN_IDS,
    )
  ) {
    throw new Error('E155_DEPENDENCY_CHAIN_MISMATCH');
  }
  for (const stage of contract.dependencyChain) {
    if (stage.runtimeClosed !== false) {
      throw new Error(`E155_DEPENDENCY_RUNTIME_MUST_STAY_OPEN:${stage.id}`);
    }
  }
  assertPortalResidualRegister(contract.residuals);
  assertPortalEvidenceSeparation(contract.evidenceSeparation);
  assertPortalStaticDecisionTable(decisionTable);
  return true;
}
