export const RF_W064_SCHEMA =
  'gayax-rf-w064-portal1-direct-gate-static-pipeline-v1';
export const RF_W064_WORK_ITEM = 'RF-W064';
export const RF_W064_ISSUE = '#183';
export const RF_W064_DATE = '2026-12-20';
export const RF_W064_ROUND = 171;
export const RF_W064_GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const RF_W064_PORTAL1_MODEL_ID = 'portal_1';
export const RF_W064_PORTAL1_TEXTURE_NAME = 'portal_1_00.png';
export const RF_W064_PORTAL1_MODEL_ROUTE =
  '/api/portal-assets/meshes/portal_1.json';
export const RF_W064_PORTAL1_TEXTURE_ROUTE =
  '/api/portal-assets/textures/portal_1_00.png';

export const RF_W064_PORTAL1_RUNTIME_BLOCK_REASON =
  'PORTAL_1_RUNTIME_BLOCKED_METADATA_ONLY';
export const RF_W064_PORTAL1_NON_DIRECT_BLOCK_REASON =
  'PORTAL_1_NON_DIRECT_GATE_FORBIDDEN';
export const RF_W064_PORTAL1_FORGED_RENDERABLE_REASON =
  'PORTAL_1_FORGED_RENDERABLE_REJECTED';

export const RF_W064_PORTAL1_SOURCE_PINS = Object.freeze({
  modelId: RF_W064_PORTAL1_MODEL_ID,
  noconvert: Object.freeze({
    index: 3,
    fileName: 'portal_1.NIF',
    flag: 'ani',
  }),
  nif: Object.freeze({
    relativePath:
      'imports/gayax-portal-assets/source/nif/portal_1.nif',
    bytes: 582_544,
    sha256:
      '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
    blockCount: 24,
    rootIndex: 0,
    footerOffset: 582_536,
    footerBytes: 8,
  }),
  texture: Object.freeze({
    relativePath:
      'imports/gayax-portal-assets/source/png/portal_1_00.png',
    bytes: 6_368,
    sha256:
      'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
    width: 64,
    height: 64,
    bitDepth: 8,
    colorType: 6,
    sourceFileName: 'portal_1_00.dds',
  }),
  blocks: Object.freeze({
    collisionShape: 8,
    collisionData: 10,
    particleShape: 16,
    controller: 17,
    growFade: 18,
    texturing: 19,
    sourceTexture: 20,
    alpha: 21,
    particleMaterial: 22,
    particleData: 23,
  }),
  controller: Object.freeze({
    blockIndex: 17,
    payloadBytes: 322_554,
    payloadSha256:
      'f7ac57fc88a35f55de89855c448d48c69b0a229747800be570b896da8f52df4d',
    slotCount: 8_060,
    activeCount: 1_279,
    recordBytes: 40,
    recordCount: 8_060,
    nonzeroRecordCount: 1_315,
    zeroRecordCount: 6_745,
    trailingBytes: 13,
    trailingSha256:
      'ec8f9299c91bdd0f38c397ddf4ac7cf95b4dbc06ffb954c7443abdac57666264',
  }),
  growFade: Object.freeze({
    blockIndex: 18,
    payloadBytes: 16,
    payloadSha256:
      'baf065e33702fd71e5c0f7a7d63dc5c35bb8474b88c6ff243a2de6640d032561',
    targetRef: 17,
    grow: 0.3333333432674408,
    fade: 0.3333333432674408,
  }),
  particleData: Object.freeze({
    blockIndex: 23,
    slotCount: 8_060,
    activeParticleCount: 1_279,
    particleRadius: 13.5,
    sizesCount: 8_060,
    sizesNonUnitCount: 266,
    rotationsQuaternionCount: 8_060,
    rotationsNonIdentityCount: 0,
  }),
});

export const RF_W064_PORTAL1_ARTIFACT_PINS = Object.freeze({
  model: Object.freeze({
    relativePath: 'imports/gayax-portal-assets/models/portal_1.json',
    route: RF_W064_PORTAL1_MODEL_ROUTE,
    bytes: 12_205,
    sha256:
      '675d5111f6a63610177ae157c0b694436cb028cd63572c40ca94b0c53704b98c',
  }),
  texture: Object.freeze({
    relativePath: 'imports/gayax-portal-assets/textures/portal_1_00.png',
    route: RF_W064_PORTAL1_TEXTURE_ROUTE,
    bytes: 6_368,
    sha256:
      'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
    width: 64,
    height: 64,
    bitDepth: 8,
    colorType: 6,
  }),
});

export const RF_W064_DIRECT_GATE_PINS = Object.freeze([
  Object.freeze({
    gateCode: 'G09',
    zoneId: 199,
    destinationZoneId: 299,
    routeZpid: 43,
    tobKey: 'z103:411',
    sourceZoneId: 103,
    recordIndex: 411,
    rawRecordSha256:
      'ea90a17082017c7c96bf4cf6afe8e2d4a512fd871c56f0ee09eb9d1e67684f14',
  }),
  Object.freeze({
    gateCode: 'G15',
    zoneId: 299,
    destinationZoneId: 199,
    routeZpid: 44,
    tobKey: 'z203:28',
    sourceZoneId: 203,
    recordIndex: 28,
    rawRecordSha256:
      'ea7e5731dff600c54dbace57a8a5f87b7a7dabdb0721e81976074f149f56f3cd',
  }),
  Object.freeze({
    gateCode: 'G19',
    zoneId: 299,
    destinationZoneId: 399,
    routeZpid: 49,
    tobKey: 'z203:453',
    sourceZoneId: 203,
    recordIndex: 453,
    rawRecordSha256:
      'ebdf4e105b4e399e62209266c33caab4fe07f41ef0c9dba0e3870d4d2dd29050',
  }),
  Object.freeze({
    gateCode: 'G24',
    zoneId: 399,
    destinationZoneId: 299,
    routeZpid: 50,
    tobKey: 'z303:75',
    sourceZoneId: 303,
    recordIndex: 75,
    rawRecordSha256:
      '0a4d2dd87f57d680fb4433163d10ff127caa9c1934ee88aa21028fcc7e71b7e4',
  }),
]);

export const RF_W064_EXPECTED_GATE_MODEL_COUNTS = Object.freeze({
  total: 36,
  portal_1: 4,
  es_portal: 6,
  ge_portal: 26,
  visible: 0,
  visibleInWorld: 0,
  renderData: 0,
});

export const RF_W064_RUNTIME_BOUNDARIES = Object.freeze({
  runtimeExecutionClaim: false,
  runtimeVisibility: 'open-runtime-unobserved',
  modelPlayback: 'open-runtime-unobserved',
  particlePlayback: 'open-runtime-unobserved',
  authoritativeCollision: 'open-runtime-unobserved',
  eventBinding: 'open-runtime-unobserved',
  onlineLanding: 'open-runtime-unobserved',
  reconnect: 'open-runtime-unobserved',
});

const DIRECT_GATE_BY_CODE = new Map(
  RF_W064_DIRECT_GATE_PINS.map((entry) => [entry.gateCode, entry]),
);

function normalizedInteger(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

function normalizedText(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function isRfW064Portal1ModelId(value) {
  return normalizedText(value) === RF_W064_PORTAL1_MODEL_ID;
}

export function resolvePortal1DirectGateBinding(gate) {
  const zoneId = normalizedInteger(gate?.zoneId ?? gate?.fromZoneId);
  const destinationZoneId = normalizedInteger(
    gate?.destinationZoneId ?? gate?.toZoneId,
  );
  const routeZpid = normalizedInteger(gate?.routeZpid ?? gate?.zpid);
  if (
    zoneId === null
    || destinationZoneId === null
    || routeZpid === null
  ) {
    return null;
  }
  for (const pin of RF_W064_DIRECT_GATE_PINS) {
    if (
      pin.zoneId === zoneId
      && pin.destinationZoneId === destinationZoneId
      && pin.routeZpid === routeZpid
    ) {
      return pin;
    }
  }
  return null;
}

export function isRfW064Portal1DirectGateBinding(gate) {
  return resolvePortal1DirectGateBinding(gate) !== null;
}

export function resolveDirectGatePin(gateCode) {
  return DIRECT_GATE_BY_CODE.get(String(gateCode ?? '').trim().toUpperCase())
    ?? null;
}

function violation(code, path, message) {
  return { code, path, message };
}

function sameNumber(actual, expected) {
  return Number.isFinite(actual) && actual === expected;
}

function sameString(actual, expected) {
  return typeof actual === 'string' && actual === expected;
}

function hasOnlyZeroGeometryCounters(value) {
  return sameNumber(value?.primitiveCount, 0)
    && sameNumber(value?.triangleCount, 0)
    && sameNumber(value?.vertexCount, 0);
}

export function validatePortal1MetadataOnlyPackage(modelPackage) {
  const violations = [];
  const push = (code, path, message) => {
    violations.push(violation(code, path, message));
  };
  const pins = RF_W064_PORTAL1_SOURCE_PINS;
  if (!modelPackage || typeof modelPackage !== 'object') {
    push('package-not-object', '$', 'portal_1 模型包必须是对象');
    return violations;
  }
  if (modelPackage.schema !== 1) {
    push('package-schema-mismatch', '$.schema', '模型包 schema 必须为 1');
  }
  if (modelPackage.format !== 'gayax-static-mesh-v1') {
    push('package-format-mismatch', '$.format', '模型包格式不受支持');
  }
  if (
    modelPackage.id !== pins.modelId
    || modelPackage.assetId !== pins.modelId
    || modelPackage.characterId !== pins.modelId
  ) {
    push(
      'package-model-id-mismatch',
      '$.id',
      'portal_1 模型包 ID/assetId/characterId 必须一致',
    );
  }
  if (modelPackage.category !== 'portal') {
    push('package-category-mismatch', '$.category', '模型包分类必须为 portal');
  }
  if (modelPackage.metadataOnly !== true) {
    push(
      'metadata-only-flag-missing',
      '$.metadataOnly',
      'portal_1 必须声明 metadataOnly=true',
    );
  }
  if (modelPackage.packageKind !== 'portal1-metadata-only') {
    push(
      'package-kind-mismatch',
      '$.packageKind',
      'portal_1 包类型必须为 portal1-metadata-only',
    );
  }
  if (modelPackage.runtimeStatus !== 'blocked-metadata-only') {
    push(
      'runtime-status-not-blocked',
      '$.runtimeStatus',
      'portal_1 运行态必须保持 blocked-metadata-only',
    );
  }
  if (
    modelPackage.runtimeEligibility !== 'blocked'
    || modelPackage.runtimeBlockReason
      !== RF_W064_PORTAL1_RUNTIME_BLOCK_REASON
    || modelPackage.modelRole !== 'metadata-only-runtime-blocked'
  ) {
    push(
      'runtime-eligibility-mismatch',
      '$.runtimeStatus',
      'portal_1 必须保持 blocked/metadata-only 运行态资格',
    );
  }
  if (
    modelPackage.placementSource !== 'web-replica-temporary'
    || modelPackage.runtimePlacement !== null
    || modelPackage.bounds !== null
  ) {
    push(
      'placement-boundary-mismatch',
      '$.placementSource',
      'portal_1 不得宣称权威放置、包围盒或接地',
    );
  }
  if (
    modelPackage.originalJoinStatus
      !== 'e165-static-direct-binding-evidenced'
    || modelPackage.animationStatus
      !== 'metadata-only-runtime-blocked'
    || modelPackage.dynamicAnimationStatus !== 'open'
  ) {
    push(
      'static-join-animation-boundary-mismatch',
      '$.animationStatus',
      'portal_1 静态绑定与 open 动画边界不符',
    );
  }
  for (const field of [
    'runtimeExecutionClaim',
    'runtimeReady',
    'renderingEnabled',
    'particlePlaybackEnabled',
  ]) {
    if (modelPackage[field] !== false) {
      push(
        `runtime-claim-${field}`,
        `$.${field}`,
        `${field} 必须显式为 false`,
      );
    }
  }
  if (!hasOnlyZeroGeometryCounters(modelPackage.summary)) {
    push(
      'renderable-summary-nonzero',
      '$.summary',
      'portal_1 summary 的 primitive/triangle/vertex 必须全为 0',
    );
  }
  if (!Array.isArray(modelPackage.lods) || modelPackage.lods.length !== 1) {
    push(
      'lod-layout-mismatch',
      '$.lods',
      'portal_1 必须保留恰好 1 个纯诊断 LOD',
    );
  } else {
    const [lod] = modelPackage.lods;
    if (!Array.isArray(lod.primitives) || lod.primitives.length !== 0) {
      push(
        'forged-renderable-primitives',
        '$.lods[0].primitives',
        'portal_1 不得含任何 renderable primitive',
      );
    }
    if (
      lod.primitiveCount !== 0
      || lod.triangleCount !== 0
      || lod.vertexCount !== 0
    ) {
      push(
        'lod-renderable-counters-nonzero',
        '$.lods[0]',
        'portal_1 LOD 计数必须全为 0',
      );
    }
  }
  if (!Array.isArray(modelPackage.materials) || modelPackage.materials.length !== 0) {
    push(
      'renderable-materials-present',
      '$.materials',
      'portal_1 metadata-only 包不得含 renderable materials',
    );
  }
  const nif = modelPackage.source?.nif ?? {};
  if (
    modelPackage.source?.nifBytes !== pins.nif.bytes
    || modelPackage.source?.nifSha256 !== pins.nif.sha256
    || nif.bytes !== pins.nif.bytes
    || nif.sha256 !== pins.nif.sha256
    || nif.blockCount !== pins.nif.blockCount
  ) {
    push(
      'source-nif-pin-mismatch',
      '$.source',
      'portal_1 源 NIF 尺寸/摘要/块数不符合原版 pin',
    );
  }
  if (modelPackage.source?.noconvertTxtIndex !== pins.noconvert.index) {
    push(
      'noconvert-index-mismatch',
      '$.source.noconvertTxtIndex',
      'noconvert.txt 中 portal_1 必须保持 index=3',
    );
  }
  if (
    !Array.isArray(modelPackage.textures)
    || modelPackage.textures.length !== 1
    || modelPackage.textures[0]?.fileName !== pins.texture.sourceFileName.replace(
      '.dds',
      '.png',
    )
    || modelPackage.textures[0]?.bytes !== pins.texture.bytes
    || modelPackage.textures[0]?.sha256 !== pins.texture.sha256
    || modelPackage.textures[0]?.width !== pins.texture.width
    || modelPackage.textures[0]?.height !== pins.texture.height
    || modelPackage.textures[0]?.bitDepth !== pins.texture.bitDepth
    || modelPackage.textures[0]?.colorType !== pins.texture.colorType
    || modelPackage.textures[0]?.url !== RF_W064_PORTAL1_TEXTURE_ROUTE
  ) {
    push(
      'portal1-texture-pin-mismatch',
      '$.textures',
      'portal_1 贴图元数据必须唯一且匹配原版 PNG pin',
    );
  }
  const staticRenderable =
    modelPackage.staticRenderable ?? modelPackage.staticMeshConversion;
  const staticPrimitiveCount =
    staticRenderable?.primitiveCount
    ?? staticRenderable?.renderablePrimitiveCount;
  const staticTriangleCount =
    staticRenderable?.triangleCount
    ?? staticRenderable?.renderableTriangleCount;
  const staticVertexCount =
    staticRenderable?.vertexCount
    ?? staticRenderable?.renderableVertexCount;
  if (
    staticPrimitiveCount !== 0
    || staticTriangleCount !== 0
    || staticVertexCount !== 0
    || staticRenderable?.status !== 'metadata-only-runtime-blocked'
  ) {
    push(
      'static-renderable-boundary-mismatch',
      '$.staticRenderable',
      '静态 renderable 必须为 0 且状态为 metadata-only-runtime-blocked',
    );
  }
  if (
    modelPackage.source?.collisionCandidate?.blockIndex
      !== pins.blocks.collisionShape
    || modelPackage.source?.collisionCandidate?.triangleCount !== 2
    || modelPackage.source?.collisionCandidate?.renderable !== false
    || modelPackage.source?.collisionCandidate?.role
      !== 'collision-candidate-diagnostic-only'
  ) {
    push(
      'collision-candidate-boundary-mismatch',
      '$.source.collisionCandidate',
      'block 8 只能作为 collision-candidate-diagnostic-only',
    );
  }
  if (
    modelPackage.particleSystem?.shapeBlockIndex !== pins.blocks.particleShape
    || modelPackage.particleSystem?.dataBlockIndex !== pins.blocks.particleData
    || modelPackage.particleSystem?.controllerBlockIndex
      !== pins.blocks.controller
    || modelPackage.particleSystem?.slotCount !== pins.controller.slotCount
    || modelPackage.particleSystem?.activeParticleCount
      !== pins.controller.activeCount
    || modelPackage.particleSystem?.runtimeStatus !== 'open'
    || modelPackage.particleSystem?.triangles !== 0
  ) {
    push(
      'particle-system-pin-mismatch',
      '$.particleSystem',
      'portal_1 粒子系统必须保持 8060/1279 且 runtimeStatus=open',
    );
  }
  if (
    modelPackage.controller?.blockIndex !== pins.controller.blockIndex
    || modelPackage.controller?.payloadBytes !== pins.controller.payloadBytes
    || modelPackage.controller?.payloadSha256 !== pins.controller.payloadSha256
    || modelPackage.controller?.recordCount !== pins.controller.recordCount
    || modelPackage.controller?.runtimeStatus !== 'open'
  ) {
    push(
      'particle-controller-pin-mismatch',
      '$.controller',
      'NiParticleSystemController 原始证据与 open 状态不符',
    );
  }
  if (
    modelPackage.growFade?.blockIndex !== pins.growFade.blockIndex
    || modelPackage.growFade?.payloadBytes !== pins.growFade.payloadBytes
    || modelPackage.growFade?.payloadSha256 !== pins.growFade.payloadSha256
    || modelPackage.growFade?.targetRef !== pins.growFade.targetRef
    || Math.abs(modelPackage.growFade?.grow - pins.growFade.grow) > 1e-12
    || Math.abs(modelPackage.growFade?.fade - pins.growFade.fade) > 1e-12
    || modelPackage.growFade?.runtimeStatus !== 'open'
  ) {
    push(
      'growfade-pin-mismatch',
      '$.growFade',
      'NiParticleGrowFade 静态字段或 open 状态不符',
    );
  }
  const bindings = modelPackage.directGateBindings;
  if (!Array.isArray(bindings) || bindings.length !== RF_W064_DIRECT_GATE_PINS.length) {
    push(
      'direct-gate-binding-count-mismatch',
      '$.directGateBindings',
      'portal_1 必须精确绑定四条 direct 门',
    );
  } else {
    for (let index = 0; index < RF_W064_DIRECT_GATE_PINS.length; index += 1) {
      const pin = RF_W064_DIRECT_GATE_PINS[index];
      const binding = bindings[index];
      if (
        binding?.gateCode !== pin.gateCode
        || binding?.zoneId !== pin.zoneId
        || binding?.destinationZoneId !== pin.destinationZoneId
        || binding?.routeZpid !== pin.routeZpid
        || binding?.tobKey !== pin.tobKey
        || binding?.sourceZoneId !== pin.sourceZoneId
        || binding?.recordIndex !== pin.recordIndex
        || binding?.rawRecordSha256 !== pin.rawRecordSha256
        || binding?.source !== 'e165-direct-tob-type6-active-zoningpoint'
        || binding?.runtimeStatus !== 'blocked'
      ) {
        push(
          'direct-gate-binding-mismatch',
          `$.directGateBindings[${index}]`,
          `${pin.gateCode} 静态绑定或 blocked 状态不符`,
        );
      }
    }
  }
  const boundary = modelPackage.runtimeBoundaries;
  const claimKeys = [
    'visible',
    'animated',
    'collisionClosed',
    'eventClosed',
    'landingClosed',
    'reconnectClosed',
  ];
  const boundaryKeys = [
    'runtimeVisibility',
    'modelPlayback',
    'particlePlayback',
    'authoritativeCollision',
    'eventBinding',
    'onlineLanding',
    'reconnect',
  ];
  if (
    Object.keys(boundary ?? {}).length !== boundaryKeys.length + 1
    || boundary?.runtimeExecutionClaim !== false
    || boundaryKeys.some(
      (key) => boundary?.[key] !== RF_W064_RUNTIME_BOUNDARIES[key],
    )
  ) {
    push(
      'runtime-boundary-claim-invalid',
      '$.runtimeBoundaries',
      '运行态边界必须保持 open/null 且不得宣称闭合',
    );
  }
  if (
    Object.keys(modelPackage.claims ?? {}).length !== claimKeys.length
    || claimKeys.some((key) => modelPackage.claims?.[key] !== false)
  ) {
    push(
      'forbidden-runtime-claim',
      '$.claims',
      'portal_1 静态包不得宣称可见、动画、碰撞、Event、落点或重连闭合',
    );
  }
  return violations;
}

export function assertPortal1MetadataOnlyPackage(modelPackage) {
  const violations = validatePortal1MetadataOnlyPackage(modelPackage);
  if (violations.length > 0) {
    const error = new Error(
      `portal_1 metadata-only 模型包不合法：${
        violations.map((entry) => entry.code).join(', ')
      }`,
    );
    error.code = 'PORTAL1_MODEL_PACKAGE_INVALID';
    error.violations = violations;
    throw error;
  }
  return true;
}

export function assertRfW064RuntimeBoundary(boundaries) {
  if (
    boundaries?.runtimeExecutionClaim !== false
    || boundaries?.runtimeVisibility !== RF_W064_RUNTIME_BOUNDARIES.runtimeVisibility
    || boundaries?.modelPlayback !== RF_W064_RUNTIME_BOUNDARIES.modelPlayback
    || boundaries?.particlePlayback !== RF_W064_RUNTIME_BOUNDARIES.particlePlayback
    || boundaries?.authoritativeCollision
      !== RF_W064_RUNTIME_BOUNDARIES.authoritativeCollision
    || boundaries?.eventBinding !== RF_W064_RUNTIME_BOUNDARIES.eventBinding
    || boundaries?.onlineLanding !== RF_W064_RUNTIME_BOUNDARIES.onlineLanding
    || boundaries?.reconnect !== RF_W064_RUNTIME_BOUNDARIES.reconnect
  ) {
    const error = new Error('RF-W064 运行态边界不得越界宣称闭合');
    error.code = 'RF_W064_RUNTIME_BOUNDARY_INVALID';
    throw error;
  }
  return true;
}
