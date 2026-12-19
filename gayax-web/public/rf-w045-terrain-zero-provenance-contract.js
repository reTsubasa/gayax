export const RF_W045_WORK_ITEM = 'RF-W045';
export const RF_W045_ISSUE = '#134';
export const RF_W045_ISSUE_NUMBER = 134;
export const RF_W045_ROUND = 129;
export const RF_W045_DATE = '2026-12-19';
export const RF_W045_GENERATED_AT = '2026-12-19T00:00:00.000Z';

export const RF_W045_CONTRACT_SCHEMA =
  'gayax-rf-w045-terrain-zero-provenance-contract-v1';
export const RF_W045_RECORD_SCHEMA =
  'gayax-rf-w045-terrain-ground-provenance-v1';
export const RF_W045_RESIDUAL_REGISTER_SCHEMA =
  'gayax-rf-w045-terrain-zero-provenance-residual-register-v1';

export const RF_W045_SCOPE = Object.freeze([
  'terrain-zero-provenance',
  'fallback-zero-vs-authoritative-zero',
  'consumer-provenance-audit',
  'fail-closed-validation',
  'deterministic-fixtures',
]);

export const RF_W045_FALLBACK_ZERO_ZONE_IDS = Object.freeze([
  '120',
  '220',
  '320',
  '520',
]);
export const RF_W045_AUTHORITATIVE_ZERO_ZONE_IDS = Object.freeze(['410']);

export const RF_W045_CLASSIFICATIONS = Object.freeze({
  MISSING_FALLBACK_ZERO: 'missing-terrain-failure-fallback-zero',
  MISSING_FALLBACK: 'missing-terrain-failure-fallback',
  NON_AUTHORITATIVE_FALLBACK_ZERO: 'non-authoritative-fallback-zero',
  NON_AUTHORITATIVE_FALLBACK: 'non-authoritative-fallback',
  AUTHORITATIVE_ZERO: 'authoritative-terrain-zero',
  AUTHORITATIVE_HEIGHT: 'authoritative-terrain-height',
});

export const RF_W045_REQUIRED_SUPPORT_FIELDS = Object.freeze([
  'terrainAvailable',
  'ground',
  'baseGround',
  'baseHeightWorld',
  'appliedBaseHeightWorld',
  'fallbackGround',
  'returnCode',
  'usedCode2',
  'appliedToMovement',
  'blocker',
  'reason',
  'source',
]);

export const RF_W045_ASSERTION_NAMES = Object.freeze([
  'frozen-evidence-boundaries-pinned',
  'fallback-zero-zones-120-220-320-520',
  'zone-410-authoritative-zero',
  'zone-410-zero-independent-of-fallback',
  'present-nonzero-terrain-authoritative-height',
  'non-authoritative-fallback-zero-distinguished',
  'missing-fallback-nonzero-not-zero',
  'server-client-provenance-parity',
  'collapsed-ground-zero-payload-rejected',
  'incomplete-provenance-rejected',
  'contradictory-flags-rejected',
  'record-tamper-rejected',
  'authoritative-ground-gate-fails-closed',
  'canonical-serialization-stable',
  'real-consumer-audit-records-open-risk',
  'manifest-self-exclusion-exact-set',
  'residual-register-open',
]);

export const RF_W045_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'RF-W045-R01',
    area: 'consumer-provenance-wiring',
    status: 'open',
    summary:
      '基础支撑与传输层保留来源，但 jump-physics 顶层缺少 terrainAvailable/fallbackGround/appliedBaseHeightWorld，game-app 的 jumpGroundForActor 与 jump-prediction 仍可能退化为纯数值 ground。',
    boundary: 'consumerProvenanceWired=false',
    failureRule:
      '在消费者改用完整来源记录前，禁止把仅含 ground=0 的载荷作为权威地面。',
    nextStep:
      '为跳跃链消费来源记录，并补真实 browser/server 轨迹回归；任何实现先保留 blocker 与 appliedBaseHeightWorld。',
  }),
  Object.freeze({
    id: 'RF-W045-R02',
    area: 'server-client-runtime-parity',
    status: 'open',
    summary:
      '本轮只对齐真实函数的离线输出与来源字段，未观测真实跨 Zone 的 server/client 高度、支撑和轨迹一致性。',
    boundary: 'serverClientCrossZoneRuntimeParityObserved=false',
    failureRule:
      '离线夹具通过不得宣称动态串流、跨区重连或真实长时运行已一致。',
    nextStep:
      '在独立运行态切片采集代表性跨区样本，并同时记录 terrainAvailable、returnCode、usedCode2 与 appliedBaseHeightWorld。',
  }),
  Object.freeze({
    id: 'RF-W045-R03',
    area: 'missing-terrain-promotion',
    status: 'open',
    summary:
      '120/220/320/520 继续 fail-closed；E147 对 220/320 的 height-only 恢复没有提升为可采样地形。',
    boundary: 'heightOnlyRecoveryPromoted=false',
    failureRule:
      '缺失 tinfo、Web 元数据或运行态证据时，不得用恢复出的高度替代失败回退零。',
    nextStep:
      '保持 W041/E147 历史 pin；只有独立授权形成完整 height+tinfo+运行态证据后才重评。',
  }),
  Object.freeze({
    id: 'RF-W045-R04',
    area: 'live-browser-pixel-evidence',
    status: 'open',
    summary:
      '本轮为静态源代码审计、真实确定性函数夹具与 exact-set 回读，没有浏览器像素、音频或真实客户端抓包。',
    boundary: 'liveRuntimeObserved=false',
    failureRule:
      '不得把 offline QA 通过写成原版浏览器或在线服务已 1:1。',
    nextStep:
      '根因切片接入后补浏览器运行态与固定机位/轨迹见证。',
  }),
]);

export class TerrainGroundProvenanceError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'TerrainGroundProvenanceError';
    this.code = code;
    this.details = details;
  }
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function invalid(code, message, details = {}) {
  return new TerrainGroundProvenanceError(code, message, details);
}

function finiteNumberOrNull(value, fieldName) {
  if (value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw invalid(
      'terrain-provenance-input-invalid',
      `${fieldName} 必须为有限数值或 null`,
      { field: fieldName, value },
    );
  }
  return Object.is(value, -0) ? 0 : value;
}

function requiredFiniteNumber(value, fieldName) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw invalid(
      'terrain-provenance-input-invalid',
      `${fieldName} 必须为有限数值`,
      { field: fieldName, value },
    );
  }
  return Object.is(value, -0) ? 0 : value;
}

function requiredBoolean(value, fieldName) {
  if (typeof value !== 'boolean') {
    throw invalid(
      'terrain-provenance-input-invalid',
      `${fieldName} 必须为布尔值`,
      { field: fieldName, value },
    );
  }
  return value;
}

function optionalString(value, fieldName) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') {
    throw invalid(
      'terrain-provenance-input-invalid',
      `${fieldName} 必须为字符串`,
      { field: fieldName, value },
    );
  }
  return value;
}

function returnCodeOrNull(value) {
  if (value === null) return null;
  if (!Number.isInteger(value) || value < 0 || value > 5) {
    throw invalid(
      'terrain-provenance-input-invalid',
      'returnCode 必须为 0..5 的整数或 null',
      { value },
    );
  }
  return value;
}

function normalizeBlocker(value) {
  if (value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalid(
      'terrain-provenance-input-invalid',
      'blocker 必须为对象或 null',
      { value },
    );
  }
  const code = optionalString(value.code, 'blocker.code');
  const reason = optionalString(value.reason, 'blocker.reason');
  const returnCode = returnCodeOrNull(value.returnCode ?? null);
  if (typeof code !== 'string' || code.length === 0) {
    throw invalid(
      'terrain-provenance-input-invalid',
      'blocker.code 必须为非空字符串',
      { value },
    );
  }
  return {
    code,
    reason,
    returnCode,
  };
}

function classifyRecord({
  terrainAvailable,
  usedCode2,
  ground,
}) {
  if (!terrainAvailable) {
    return ground === 0
      ? RF_W045_CLASSIFICATIONS.MISSING_FALLBACK_ZERO
      : RF_W045_CLASSIFICATIONS.MISSING_FALLBACK;
  }
  if (usedCode2) {
    return ground === 0
      ? RF_W045_CLASSIFICATIONS.AUTHORITATIVE_ZERO
      : RF_W045_CLASSIFICATIONS.AUTHORITATIVE_HEIGHT;
  }
  return ground === 0
    ? RF_W045_CLASSIFICATIONS.NON_AUTHORITATIVE_FALLBACK_ZERO
    : RF_W045_CLASSIFICATIONS.NON_AUTHORITATIVE_FALLBACK;
}

function provenanceSourceFor(classification) {
  if (classification.startsWith('missing-terrain-')) {
    return 'terrain-unavailable-fail-closed-fallback';
  }
  if (classification.startsWith('authoritative-terrain-')) {
    return 'terrain-base-height-code2';
  }
  return 'terrain-available-non-code2-fail-closed-fallback';
}

function normalizeMetadata(metadata, input) {
  const source = metadata && typeof metadata === 'object' ? metadata : {};
  const zoneId = source.zoneId ?? input?.zoneId ?? input?.state?.zoneId ?? null;
  return {
    fixtureId: optionalString(source.fixtureId, 'fixtureId'),
    zoneId: zoneId === null || zoneId === undefined ? null : String(zoneId),
    channel: optionalString(source.channel, 'channel'),
    role: optionalString(source.role, 'role'),
  };
}

export function canonicalize(value) {
  if (Array.isArray(value)) return value.map((entry) => canonicalize(entry));
  if (value && typeof value === 'object') {
    const normalized = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) {
        normalized[key] = canonicalize(value[key]);
      }
    }
    return normalized;
  }
  return value;
}

export function canonicalJson(value) {
  return JSON.stringify(canonicalize(value));
}

export function normalizeTerrainSupportProvenance(input, metadata = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw invalid(
      'terrain-provenance-input-invalid',
      '地形支撑来源必须为对象',
    );
  }
  const missingFields = RF_W045_REQUIRED_SUPPORT_FIELDS.filter(
    (field) => !hasOwn(input, field),
  );
  if (missingFields.length > 0) {
    throw invalid(
      'terrain-provenance-missing-fields',
      `地形支撑来源缺少字段：${missingFields.join(', ')}`,
      { missingFields },
    );
  }

  const terrainAvailable = requiredBoolean(
    input.terrainAvailable,
    'terrainAvailable',
  );
  const ground = requiredFiniteNumber(input.ground, 'ground');
  const baseGround = finiteNumberOrNull(input.baseGround, 'baseGround');
  const baseHeightWorld = finiteNumberOrNull(
    input.baseHeightWorld,
    'baseHeightWorld',
  );
  const appliedBaseHeightWorld = finiteNumberOrNull(
    input.appliedBaseHeightWorld,
    'appliedBaseHeightWorld',
  );
  const fallbackGround = finiteNumberOrNull(
    input.fallbackGround,
    'fallbackGround',
  );
  const returnCode = returnCodeOrNull(input.returnCode);
  const usedCode2 = requiredBoolean(input.usedCode2, 'usedCode2');
  const appliedToMovement = requiredBoolean(
    input.appliedToMovement,
    'appliedToMovement',
  );
  const blocker = normalizeBlocker(input.blocker);
  const reason = optionalString(input.reason, 'reason');
  const source = optionalString(input.source, 'source');
  const returnCodeMeaning = optionalString(
    input.returnCodeMeaning,
    'returnCodeMeaning',
  );
  if (typeof source !== 'string' || source.length === 0) {
    throw invalid(
      'terrain-provenance-input-invalid',
      'source 必须为非空来源标识',
      { source },
    );
  }

  if (appliedToMovement !== usedCode2) {
    throw invalid(
      'terrain-provenance-contradiction',
      'appliedToMovement 必须与 usedCode2 一致',
      { appliedToMovement, usedCode2 },
    );
  }
  if (
    blocker
    && blocker.returnCode !== returnCode
  ) {
    throw invalid(
      'terrain-provenance-contradiction',
      'blocker.returnCode 必须与 returnCode 一致',
      { blockerReturnCode: blocker.returnCode, returnCode },
    );
  }

  if (usedCode2) {
    if (
      !terrainAvailable
      || returnCode !== 2
      || appliedToMovement !== true
      || blocker !== null
      || reason !== null
      || baseHeightWorld === null
      || appliedBaseHeightWorld === null
      || baseGround === null
      || ground !== appliedBaseHeightWorld
      || baseHeightWorld !== appliedBaseHeightWorld
      || baseGround !== baseHeightWorld
    ) {
      throw invalid(
        'terrain-provenance-contradiction',
        'code2 权威地面必须具有一致的 terrainAvailable/returnCode/baseHeight/appliedBaseHeight/ground',
      );
    }
  } else {
    if (appliedBaseHeightWorld !== null) {
      throw invalid(
        'terrain-provenance-contradiction',
        'usedCode2=false 时 appliedBaseHeightWorld 必须为 null',
      );
    }
    if (fallbackGround === null || ground !== fallbackGround) {
      throw invalid(
        'terrain-provenance-contradiction',
        'usedCode2=false 时 ground 必须等于显式 fallbackGround',
        { ground, fallbackGround },
      );
    }
    if (blocker === null || !blocker.code || !reason) {
      throw invalid(
        'terrain-provenance-contradiction',
        'usedCode2=false 时必须保留 blocker 与 reason',
      );
    }
    if (!terrainAvailable) {
      if (
        returnCode !== null
        || baseHeightWorld !== null
        || baseGround === null
      ) {
        throw invalid(
          'terrain-provenance-contradiction',
          'terrainAvailable=false 时不得携带成功 returnCode 或采样 baseHeightWorld',
          { returnCode, baseHeightWorld, baseGround },
        );
      }
    }
  }

  const classification = classifyRecord({
    terrainAvailable,
    usedCode2,
    ground,
  });
  const metadataRecord = normalizeMetadata(metadata, input);
  const authoritativeGround = terrainAvailable && usedCode2;
  const zeroValue = ground === 0;

  return {
    schema: RF_W045_RECORD_SCHEMA,
    fixtureId: metadataRecord.fixtureId,
    zoneId: metadataRecord.zoneId,
    channel: metadataRecord.channel,
    role: metadataRecord.role,
    classification,
    zeroValue,
    zeroClassification: zeroValue ? classification : null,
    terrainAvailable,
    authoritativeGround,
    usableAsTerrainElevation: authoritativeGround,
    ground,
    baseGround,
    baseHeightWorld,
    appliedBaseHeightWorld,
    fallbackGround,
    returnCode,
    returnCodeMeaning,
    usedCode2,
    appliedToMovement,
    blocker,
    reason,
    source,
    provenanceSource: provenanceSourceFor(classification),
  };
}

export function assertTerrainGroundProvenance(record) {
  if (
    !record
    || typeof record !== 'object'
    || Array.isArray(record)
    || record.schema !== RF_W045_RECORD_SCHEMA
  ) {
    throw invalid(
      'terrain-provenance-invalid-record',
      '不是 RF-W045 规范化地面来源记录',
    );
  }
  let expected;
  try {
    expected = normalizeTerrainSupportProvenance(record, {
      fixtureId: record.fixtureId,
      zoneId: record.zoneId,
      channel: record.channel,
      role: record.role,
    });
  } catch (error) {
    throw invalid(
      'terrain-provenance-record-mismatch',
      '地面来源记录与字段/分类不一致，疑似被篡改或遗漏来源',
      {
        causeCode: error?.code ?? null,
        causeMessage: error?.message ?? String(error),
      },
    );
  }
  if (canonicalJson(record) !== canonicalJson(expected)) {
    throw invalid(
      'terrain-provenance-record-mismatch',
      '地面来源记录与字段/分类不一致，疑似被篡改或遗漏来源',
      {
        actual: record,
        expected,
      },
    );
  }
  return true;
}

function requireCanonicalRecord(record) {
  if (
    !record
    || typeof record !== 'object'
    || Array.isArray(record)
    || record.schema !== RF_W045_RECORD_SCHEMA
  ) {
    throw invalid(
      'terrain-provenance-invalid-record',
      '权威地面门禁只接受完整 RF-W045 来源记录',
    );
  }
  assertTerrainGroundProvenance(record);
  return record;
}

export function canUseGroundAsAuthoritativeSupport(record) {
  return requireCanonicalRecord(record).authoritativeGround === true;
}

export function isAuthoritativeTerrainZero(record) {
  const normalized = requireCanonicalRecord(record);
  return (
    normalized.classification
      === RF_W045_CLASSIFICATIONS.AUTHORITATIVE_ZERO
    && normalized.authoritativeGround === true
    && normalized.zeroValue === true
    && normalized.returnCode === 2
    && normalized.usedCode2 === true
    && normalized.appliedBaseHeightWorld === 0
  );
}

export function buildRfW045ResidualRegister() {
  return {
    schema: RF_W045_RESIDUAL_REGISTER_SCHEMA,
    workItem: RF_W045_WORK_ITEM,
    round: RF_W045_ROUND,
    generatedAt: RF_W045_GENERATED_AT,
    status: 'static-contract-open-runtime-residuals',
    staticOnly: true,
    runtimeClaim: false,
    residuals: RF_W045_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      status: 'open',
    })),
  };
}

export function createRfW045ResidualRegister() {
  return buildRfW045ResidualRegister();
}

export function assertRfW045ResidualRegisterInvariants(register) {
  if (
    !register
    || register.schema !== RF_W045_RESIDUAL_REGISTER_SCHEMA
    || register.workItem !== RF_W045_WORK_ITEM
    || register.round !== RF_W045_ROUND
    || register.generatedAt !== RF_W045_GENERATED_AT
    || register.staticOnly !== true
    || register.runtimeClaim !== false
    || !Array.isArray(register.residuals)
    || register.residuals.length !== RF_W045_RESIDUAL_SPECS.length
  ) {
    throw new Error('RF-W045 residual register identity or shape mismatch');
  }
  const ids = register.residuals.map((entry) => entry?.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error('RF-W045 residual ids must be unique');
  }
  if (canonicalJson(register) !== canonicalJson(buildRfW045ResidualRegister())) {
    throw new Error('RF-W045 residual register content mismatch');
  }
  return true;
}

export function assertRfW045ContractInvariants(contract) {
  if (
    !contract
    || contract.schema !== RF_W045_CONTRACT_SCHEMA
    || contract.workItem !== RF_W045_WORK_ITEM
    || contract.round !== RF_W045_ROUND
    || contract.generatedAt !== RF_W045_GENERATED_AT
    || contract.staticOnly !== true
    || contract.runtimeClaim !== false
    || !Array.isArray(contract.fixtures)
    || contract.fixtures.length === 0
    || !Array.isArray(contract.serverClientParity)
    || !contract.assertionNames
  ) {
    throw new Error('RF-W045 contract identity or shape mismatch');
  }
  if (
    canonicalJson(contract.assertionNames)
    !== canonicalJson(RF_W045_ASSERTION_NAMES)
  ) {
    throw new Error('RF-W045 assertion names mismatch');
  }
  const fixtureIds = new Set();
  for (const fixture of contract.fixtures) {
    assertTerrainGroundProvenance(fixture);
    if (!fixture.fixtureId || fixtureIds.has(fixture.fixtureId)) {
      throw new Error(`RF-W045 fixture id invalid or duplicate: ${fixture.fixtureId}`);
    }
    fixtureIds.add(fixture.fixtureId);
  }
  for (const parity of contract.serverClientParity) {
    if (
      parity.parity !== true
      || !fixtureIds.has(parity.serverFixtureId)
      || !fixtureIds.has(parity.clientFixtureId)
    ) {
      throw new Error(`RF-W045 server/client parity invalid: ${parity.id}`);
    }
  }
  return true;
}
