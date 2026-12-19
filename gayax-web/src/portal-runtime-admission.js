import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parsePngHeader } from './client-map-format.js';
import { buildEnvironmentLayout } from './environment-layout.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
} from './environment-mesh.js';
import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  collectSceneLods,
  parseNif,
} from './nif-format.js';
import { WORLDS } from './worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(projectRoot, '..');

export const PORTAL_RUNTIME_ADMISSION_SCHEMA =
  'gayax-portal-runtime-admission-matrix-v1';
export const PORTAL_RUNTIME_ADMISSION_DATE = '2026-12-19';
export const PORTAL_RUNTIME_ADMISSION_WORK_ITEM = 'RF-W039';
export const PORTAL_RUNTIME_ADMISSION_ISSUE = '#120';
export const PORTAL_RUNTIME_ADMISSION_GENERATED_AT =
  '2026-12-19T00:00:00.000Z';

export const PORTAL_RUNTIME_ADMISSION_LAYERS = Object.freeze({
  DIRECT: 'direct',
  HEURISTIC: 'heuristic',
  NO_EVIDENCE: 'no-evidence',
});

export const PORTAL_RUNTIME_ADMISSION_DECISION = Object.freeze({
  BLOCKED: 'blocked',
});

export const PORTAL_RUNTIME_BLOCKERS = Object.freeze({
  STATIC_ZERO_PRIMITIVES:
    'portal-1-static-mesh-zero-renderable-primitives',
  PARTICLE_RUNTIME_OPEN: 'portal-1-particle-runtime-unimplemented',
  RUNTIME_VISIBILITY_OPEN: 'original-runtime-visibility-unobserved',
  PLACEMENT_ORIGIN_GROUNDING_OPEN:
    'direct-placement-origin-grounding-unconfirmed',
  ANIMATION_RUNTIME_OPEN: 'original-animation-runtime-unobserved',
  AUTHORITATIVE_COLLISION_OPEN: 'original-authoritative-collision-open',
  EVENT_BINDING_OPEN: 'original-per-gate-event-binding-open',
  ONLINE_LANDING_OPEN: 'original-online-landing-open',
  HEURISTIC_NOT_DIRECT: 'heuristic-exact-anchor-not-direct-tob-binding',
  NO_DIRECT_BINDING: 'no-direct-tob-active-zoningpoint-binding',
  MODEL_BINDING_OPEN: 'original-model-binding-open',
  FROZEN_RUNTIME_WIRING_DEFERRED:
    'frozen-baseline-runtime-wiring-deferred',
});

export const PORTAL_RUNTIME_EXPECTED_COUNTS = Object.freeze({
  total: 36,
  direct: 4,
  heuristic: 6,
  noEvidence: 26,
  unclosedDirect: 32,
  currentWebVisible: 0,
  currentWebRendered: 0,
  currentWebModelMismatch: 4,
});

export const PORTAL_1_STATIC_ASSET_PINS = Object.freeze({
  modelId: 'portal_1',
  nif: Object.freeze({
    relativePath:
      'imports/gayax-portal-assets/source/nif/portal_1.nif',
    bytes: 582_544,
    sha256:
      '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
  }),
  texture: Object.freeze({
    relativePath:
      'imports/gayax-portal-assets/source/png/portal_1_00.png',
    bytes: 6_368,
    sha256:
      'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
    width: 64,
    height: 64,
  }),
});

export const PORTAL_RUNTIME_DIRECT_BINDING_PINS = Object.freeze([
  Object.freeze({
    gateCode: 'G09',
    zoneId: 199,
    destinationZoneId: 299,
    routeZpid: 43,
    tobKey: 'z103:411',
    rawRecordSha256:
      'ea90a17082017c7c96bf4cf6afe8e2d4a512fd871c56f0ee09eb9d1e67684f14',
    modernLocal: Object.freeze({ x: 9668.055005, y: 8040.85 }),
    elevationWorld: -4.32009,
    yawRadians: 0.0625,
    scale: 0.65,
    footprintRadiusClient: 803.98291,
    footprintRadiusWorld: 40.199146,
    triggerBoxCenter: Object.freeze({ x: 9669, y: 8040.398 }),
    triggerBoxCenterDelta: Object.freeze({
      x: -0.944995,
      y: 0.452,
    }),
  }),
  Object.freeze({
    gateCode: 'G15',
    zoneId: 299,
    destinationZoneId: 199,
    routeZpid: 44,
    tobKey: 'z203:28',
    rawRecordSha256:
      'ea7e5731dff600c54dbace57a8a5f87b7a7dabdb0721e81976074f149f56f3cd',
    modernLocal: Object.freeze({ x: 13757.45, y: 968.940039 }),
    elevationWorld: -2.705275,
    yawRadians: 0,
    scale: 0.655,
    footprintRadiusClient: 810.167419,
    footprintRadiusWorld: 40.508371,
    triggerBoxCenter: Object.freeze({ x: 13756, y: 966.75 }),
    triggerBoxCenterDelta: Object.freeze({
      x: 1.45,
      y: 2.190039,
    }),
  }),
  Object.freeze({
    gateCode: 'G19',
    zoneId: 299,
    destinationZoneId: 399,
    routeZpid: 49,
    tobKey: 'z203:453',
    rawRecordSha256:
      'ebdf4e105b4e399e62209266c33caab4fe07f41ef0c9dba0e3870d4d2dd29050',
    modernLocal: Object.freeze({ x: 13718.3, y: 1293.709961 }),
    elevationWorld: -3.36,
    yawRadians: 0,
    scale: 0.595,
    footprintRadiusClient: 735.953674,
    footprintRadiusWorld: 36.797684,
    triggerBoxCenter: Object.freeze({ x: 13716.5, y: 1298.5 }),
    triggerBoxCenterDelta: Object.freeze({
      x: 1.8,
      y: -4.790039,
    }),
  }),
  Object.freeze({
    gateCode: 'G24',
    zoneId: 399,
    destinationZoneId: 299,
    routeZpid: 50,
    tobKey: 'z303:75',
    rawRecordSha256:
      '0a4d2dd87f57d680fb4433163d10ff127caa9c1934ee88aa21028fcc7e71b7e4',
    modernLocal: Object.freeze({ x: 11626.85, y: 2032.2 }),
    elevationWorld: 284.49751,
    yawRadians: 0,
    scale: 0.64,
    footprintRadiusClient: 791.613953,
    footprintRadiusWorld: 39.580698,
    triggerBoxCenter: Object.freeze({ x: 11625.5, y: 2034 }),
    triggerBoxCenterDelta: Object.freeze({ x: 1.35, y: -1.8 }),
  }),
]);

export const PORTAL_RUNTIME_HEURISTIC_PINS = Object.freeze([
  Object.freeze({
    gateCode: 'G01',
    zoneId: 120,
    destinationZoneId: 199,
    routeZpid: 36,
    anchorPortalId: 12001,
  }),
  Object.freeze({
    gateCode: 'G06',
    zoneId: 199,
    destinationZoneId: 120,
    routeZpid: 35,
    anchorPortalId: 10101,
  }),
  Object.freeze({
    gateCode: 'G12',
    zoneId: 220,
    destinationZoneId: 299,
    routeZpid: 40,
    anchorPortalId: 22001,
  }),
  Object.freeze({
    gateCode: 'G16',
    zoneId: 299,
    destinationZoneId: 220,
    routeZpid: 39,
    anchorPortalId: 20101,
  }),
  Object.freeze({
    gateCode: 'G21',
    zoneId: 320,
    destinationZoneId: 399,
    routeZpid: 48,
    anchorPortalId: 32001,
  }),
  Object.freeze({
    gateCode: 'G25',
    zoneId: 399,
    destinationZoneId: 320,
    routeZpid: 47,
    anchorPortalId: 30101,
  }),
]);

export const PORTAL_RUNTIME_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'RF-W039-R01',
    code: PORTAL_RUNTIME_BLOCKERS.STATIC_ZERO_PRIMITIVES,
    scope: 'G09/G15/G19/G24',
    summary:
      'portal_1 仅含无纹理碰撞平面与 NiRotatingParticles，静态导入可渲染 primitive 为 0。',
  }),
  Object.freeze({
    id: 'RF-W039-R02',
    code: PORTAL_RUNTIME_BLOCKERS.PARTICLE_RUNTIME_OPEN,
    scope: 'G09/G15/G19/G24',
    summary:
      'portal_1 的 8060 槽/1279 active 粒子与 GrowFade 运行态未闭合，未实现浏览器粒子模拟器。',
  }),
  Object.freeze({
    id: 'RF-W039-R03',
    code: PORTAL_RUNTIME_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
    scope: '36 门',
    summary:
      '原版逐门运行态可见性、模型载入和显示时序未观测，36 门保持 visible=false。',
  }),
  Object.freeze({
    id: 'RF-W039-R04',
    code: PORTAL_RUNTIME_BLOCKERS.PLACEMENT_ORIGIN_GROUNDING_OPEN,
    scope: 'G09/G15/G19/G24',
    summary:
      '4 direct 门已有 TOB 静态坐标/变换候选，但模型 origin、归一化与权威接地仍需原版运行态证据。',
  }),
  Object.freeze({
    id: 'RF-W039-R05',
    code: PORTAL_RUNTIME_BLOCKERS.ANIMATION_RUNTIME_OPEN,
    scope: '36 门',
    summary:
      '动画/粒子播放与贴图合成运行态未观测；静态 NIF 负载不等于运行态播放。',
  }),
  Object.freeze({
    id: 'RF-W039-R06',
    code: PORTAL_RUNTIME_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
    scope: '36 门',
    summary:
      'NIF shape flag 候选与 Web 触发盒均不等同原版 world+0xffb4 权威碰撞查询。',
  }),
  Object.freeze({
    id: 'RF-W039-R07',
    code: PORTAL_RUNTIME_BLOCKERS.EVENT_BINDING_OPEN,
    scope: '36 门',
    summary:
      '逐门 Event/skill 绑定与频率未观测；Event 表 0 行且事件队列静态链不能外推为逐门触发。',
  }),
  Object.freeze({
    id: 'RF-W039-R08',
    code: PORTAL_RUNTIME_BLOCKERS.ONLINE_LANDING_OPEN,
    scope: '36 门',
    summary:
      '在线落点/RNG 样本未观测；静态 0.1f/10f 偏移公式不等于运行态实际落点。',
  }),
  Object.freeze({
    id: 'RF-W039-R09',
    code: PORTAL_RUNTIME_BLOCKERS.HEURISTIC_NOT_DIRECT,
    scope: 'G01/G06/G12/G16/G21/G25',
    summary:
      '6 门仅有 exact-anchor es_portal 启发式，不是 TOB type6→active ZoningPoint 直接绑定。',
  }),
  Object.freeze({
    id: 'RF-W039-R10',
    code: PORTAL_RUNTIME_BLOCKERS.NO_DIRECT_BINDING,
    scope: '26 门',
    summary:
      '26 门无直接模型资源绑定，与 6 heuristic 合集为 32 unclosed-direct。',
  }),
  Object.freeze({
    id: 'RF-W039-R11',
    code: PORTAL_RUNTIME_BLOCKERS.FROZEN_RUNTIME_WIRING_DEFERRED,
    scope: 'RF-W039 首切片',
    summary:
      'E145 冻结基线监控 worlds.js/world-renderer.js/portal-assets.js/server.js 等输入，本切片只交付独立 shadow 合同，不改产品运行时。',
  }),
]);

const DIRECT_BINDING_PIN_BY_GATE = new Map(
  PORTAL_RUNTIME_DIRECT_BINDING_PINS.map((entry) => [
    entry.gateCode,
    entry,
  ]),
);
const HEURISTIC_PIN_BY_GATE = new Map(
  PORTAL_RUNTIME_HEURISTIC_PINS.map((entry) => [
    entry.gateCode,
    entry,
  ]),
);

let defaultAdmissionCache = null;

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function roundNumber(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function normalizeModelName(value) {
  return path.basename(String(value ?? '')).trim().toLowerCase();
}

function resolveLegacyWebPortalModelId(portal) {
  const explicit = String(portal?.modelAssetId ?? '')
    .trim()
    .toLowerCase();
  if (/^(?:es|ge)_portal$/.test(explicit)) {
    return explicit;
  }
  return portal?.exactAnchor ? 'es_portal' : 'ge_portal';
}

function collectPortalGates(worlds) {
  if (!(worlds instanceof Map)) {
    throw new TypeError('worlds 必须是 Map');
  }
  const gates = [];
  for (const [worldKey, world] of worlds.entries()) {
    const zoneId = Number(worldKey);
    if (!Number.isInteger(zoneId)) {
      throw new TypeError(`非法 Zone key：${worldKey}`);
    }
    if (!Array.isArray(world?.portals)) {
      throw new TypeError(`Zone ${zoneId} 缺少 portals 数组`);
    }
    for (const portal of world.portals) {
      const destinationZoneId = Number(portal?.destinationZoneId);
      if (!Number.isInteger(destinationZoneId)) {
        throw new TypeError(`Zone ${zoneId} 门目标非法`);
      }
      gates.push({
        world,
        portal,
        zoneId,
        destinationZoneId,
      });
    }
  }
  gates.sort((left, right) => (
    left.zoneId - right.zoneId
    || left.destinationZoneId - right.destinationZoneId
  ));
  const seen = new Set();
  return gates.map((entry, index) => {
    const gateCode = `G${String(index + 1).padStart(2, '0')}`;
    const key = `${entry.zoneId}->${entry.destinationZoneId}`;
    if (seen.has(key)) {
      throw new Error(`重复 Zone 门：${key}`);
    }
    seen.add(key);
    return {
      ...entry,
      gateCode,
      gateId: String(entry.portal.id ?? ''),
    };
  });
}

function validateRouteIdentity(gates) {
  if (gates.length !== PORTAL_RUNTIME_EXPECTED_COUNTS.total) {
    throw new Error(
      `Portal 门总数 ${gates.length}，期望 ${PORTAL_RUNTIME_EXPECTED_COUNTS.total}`,
    );
  }
  for (const gate of gates) {
    if (
      !gate.gateId
      || (
        !Number.isInteger(gate.portal.routeZpid ?? null)
        && gate.portal.routeZpid !== null
      )
    ) {
      throw new TypeError(`${gate.gateCode} 缺少合法门 ID/routeZpid`);
    }
    const box = gate.portal.triggerBoxWorld;
    if (
      box
      && (
        !isFiniteNumber(box.min?.x)
        || !isFiniteNumber(box.min?.y)
        || !isFiniteNumber(box.max?.x)
        || !isFiniteNumber(box.max?.y)
        || box.min.x > box.max.x
        || box.min.y > box.max.y
      )
    ) {
      throw new TypeError(`${gate.gateCode} triggerBoxWorld 非法`);
    }
  }
}

export function loadType6PortalRecords({
  environmentLayout = buildEnvironmentLayout(),
  webRoot = projectRoot,
} = {}) {
  const rawRecords = environmentLayout?.type6Noconvert?.records;
  if (!Array.isArray(rawRecords)) {
    throw new TypeError('environmentLayout.type6Noconvert.records 缺失');
  }
  const output = [];
  for (const record of rawRecords) {
    if (record?.type !== 6) {
      throw new Error(`type6 集合混入 type=${record?.type}`);
    }
    const sourcePath = path.resolve(webRoot, String(record.sourceFile ?? ''));
    const buffer = fs.readFileSync(sourcePath);
    const recordIndex = Number(record.recordIndex);
    if (!Number.isInteger(recordIndex) || recordIndex < 0) {
      throw new TypeError(`非法 TOB recordIndex：${record.recordIndex}`);
    }
    const offset = recordIndex * 32;
    const rawRecord = buffer.subarray(offset, offset + 32);
    if (rawRecord.length !== 32) {
      throw new RangeError(`${record.sourceFile}:${recordIndex} 越界`);
    }
    const rawType = rawRecord.readUInt32LE(0);
    const rawId = rawRecord.readUInt16LE(4);
    const rawFlags = rawRecord.readUInt16LE(6);
    const rawValues = {
      clientWorldX: rawRecord.readFloatLE(8),
      clientWorldY: rawRecord.readFloatLE(12),
      elevation: rawRecord.readFloatLE(16),
      transformA: rawRecord.readFloatLE(20),
      transformB: rawRecord.readFloatLE(24),
      boundExtent: rawRecord.readFloatLE(28),
    };
    if (
      rawType !== record.type
      || rawId !== record.id
      || rawFlags !== record.flags
    ) {
      throw new Error(
        `${record.sourceFile}:${recordIndex} 头字段与 environment-layout 不一致`,
      );
    }
    for (const [key, value] of Object.entries(rawValues)) {
      if (!Object.is(record.raw?.[key], value)) {
        throw new Error(
          `${record.sourceFile}:${recordIndex} ${key} 与原始字节不一致`,
        );
      }
    }
    const modelFile = record.model?.fileName ?? null;
    output.push({
      key: `z${record.sourceZoneId}:${recordIndex}`,
      sourceFile: String(record.sourceFile).replaceAll('\\', '/'),
      sourceZoneId: Number(record.sourceZoneId),
      recordIndex,
      type: record.type,
      typeId: record.id,
      flags: record.flags,
      raw: rawValues,
      serverWorld: {
        x: record.coordinate?.serverWorldX,
        y: record.coordinate?.serverWorldY,
        elevationWorld: record.coordinate?.elevationWorld,
      },
      modernZoneIds: [...(record.modernZoneIds ?? [])].map(Number),
      noconvert: {
        id: record.model?.id ?? null,
        fileName: modelFile,
        normalizedFileName: normalizeModelName(modelFile) || null,
        animationMarker: record.model?.animationFlag ?? null,
        assetId: record.model?.assetId ?? null,
      },
      rawRecordSha256: sha256(rawRecord),
    });
  }
  output.sort((left, right) => (
    left.sourceZoneId - right.sourceZoneId
    || left.recordIndex - right.recordIndex
  ));
  const duplicate = output.find(
    (entry, index) => index > 0 && output[index - 1].key === entry.key,
  );
  if (duplicate) {
    throw new Error(`重复 TOB 记录：${duplicate.key}`);
  }
  return output;
}

function assertStaticAuditInvariants(audit) {
  if (
    audit.blockCount !== 24
    || audit.shapes.length !== 2
    || audit.staticMeshConversion.renderablePrimitiveCount !== 0
    || audit.staticMeshConversion.renderableTriangleCount !== 0
    || audit.shapes[0]?.blockIndex !== 8
    || audit.shapes[0]?.geometryType !== 'NiTriShapeData'
    || audit.shapes[0]?.triangleCount !== 2
    || audit.shapes[0]?.vertexCount !== 4
    || audit.shapes[0]?.hasBaseTexture !== false
    || audit.shapes[1]?.blockIndex !== 16
    || audit.shapes[1]?.type !== 'NiRotatingParticles'
    || audit.shapes[1]?.geometryType !== 'NiRotatingParticlesData'
    || audit.shapes[1]?.triangleCount !== 0
    || audit.shapes[1]?.vertexCount !== 8060
    || audit.shapes[1]?.hasBaseTexture !== true
    || audit.shapes[1]?.baseTexture !== 'portal_1_00.png'
    || audit.particles.slotCount !== 8060
    || audit.particles.activeParticleCount !== 1279
    || audit.particles.controllerBlockIndex !== 17
    || audit.particles.controllerParsed !== false
    || audit.particles.growFadeBlockIndex !== 18
  ) {
    throw new Error('portal_1 静态审计已偏离 RF-W039 pin');
  }
  return audit;
}

export function inspectPortal1StaticAsset({
  webRoot = projectRoot,
} = {}) {
  const nifPath = path.resolve(
    webRoot,
    PORTAL_1_STATIC_ASSET_PINS.nif.relativePath,
  );
  const texturePath = path.resolve(
    webRoot,
    PORTAL_1_STATIC_ASSET_PINS.texture.relativePath,
  );
  const nifBuffer = fs.readFileSync(nifPath);
  const textureBuffer = fs.readFileSync(texturePath);
  const textureHeader = parsePngHeader(textureBuffer, 'portal_1_00.png');
  const parsed = parseNif(nifBuffer, {
    extraBlockTypes: [
      ...ENVIRONMENT_EXTRA_BLOCK_TYPES,
      ...NIF_MAGIC_BLOCK_TYPES,
    ],
    parsedExtraBlockTypes: [
      ...ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
      ...NIF_MAGIC_PARSED_BLOCK_TYPES,
    ],
  });
  const shapes = [
    ...new Map(
      collectSceneLods(parsed)
        .flatMap((lod) => lod.shapes)
        .map((shape) => [shape.blockIndex, shape]),
    ).values(),
  ]
    .sort((left, right) => left.blockIndex - right.blockIndex)
    .map((shape) => {
      const block = parsed.blocks[shape.blockIndex];
      const dataBlockIndex = block?.dataRef ?? null;
      const baseTexture =
        shape.textureInfo?.base?.file?.pngFileName ?? null;
      const triangleCount = shape.geometry?.triangleCount ?? 0;
      const eligible = Boolean(baseTexture && triangleCount > 0);
      return {
        blockIndex: shape.blockIndex,
        type: block?.type ?? null,
        name: shape.name ?? null,
        geometryType:
          shape.geometry?.type
          ?? parsed.blocks[dataBlockIndex]?.type
          ?? null,
        dataBlockIndex,
        vertexCount: shape.geometry?.vertexCount ?? 0,
        triangleCount,
        hasNormals: Boolean(shape.geometry?.hasNormals),
        uvSetCount: shape.geometry?.uvSets?.length ?? 0,
        hasBaseTexture: Boolean(baseTexture),
        baseTexture,
        staticPrimitiveEligible: eligible,
        exclusionReason: eligible
          ? null
          : !baseTexture
            ? 'no-base-texture'
            : 'no-valid-triangles',
      };
    });
  const particleShape = shapes.find((shape) => shape.blockIndex === 16);
  const particleData = parsed.blocks[particleShape?.dataBlockIndex ?? -1];
  const particle = particleData?.particleSystem ?? {};
  const staticShapes = shapes.filter(
    (shape) => shape.staticPrimitiveEligible,
  );
  const audit = {
    modelId: PORTAL_1_STATIC_ASSET_PINS.modelId,
    nif: {
      relativePath: PORTAL_1_STATIC_ASSET_PINS.nif.relativePath,
      bytes: nifBuffer.length,
      sha256: sha256(nifBuffer),
    },
    texture: {
      relativePath: PORTAL_1_STATIC_ASSET_PINS.texture.relativePath,
      bytes: textureBuffer.length,
      sha256: sha256(textureBuffer),
      width: textureHeader.width,
      height: textureHeader.height,
      bitDepth: textureHeader.bitDepth,
      colorType: textureHeader.colorType,
    },
    blockCount: parsed.blockCount,
    typeCounts: parsed.typeCounts,
    shapes,
    staticMeshConversion: {
      status: 'blocked-particle-only',
      renderablePrimitiveCount: staticShapes.length,
      renderableTriangleCount: staticShapes.reduce(
        (sum, shape) => sum + shape.triangleCount,
        0,
      ),
      renderableVertexCount: staticShapes.reduce(
        (sum, shape) => sum + shape.vertexCount,
        0,
      ),
      skippedShapeCount: shapes.length - staticShapes.length,
      archivedModelJsonExists: fs.existsSync(
        path.join(
          webRoot,
          'imports',
          'gayax-portal-assets',
          'models',
          'portal_1.json',
        ),
      ),
    },
    particles: {
      shapeBlockIndex: particleShape?.blockIndex ?? null,
      dataBlockIndex: particleShape?.dataBlockIndex ?? null,
      controllerBlockIndex:
        parsed.blocks[particleShape?.blockIndex ?? -1]?.controllerRef ?? null,
      controllerType:
        parsed.blocks[
          parsed.blocks[particleShape?.blockIndex ?? -1]?.controllerRef ?? -1
        ]?.type ?? null,
      controllerByteLength:
        parsed.blocks[
          parsed.blocks[particleShape?.blockIndex ?? -1]?.controllerRef ?? -1
        ]?.byteLength ?? 0,
      controllerParsed: Boolean(
        parsed.blocks[
          parsed.blocks[particleShape?.blockIndex ?? -1]?.controllerRef ?? -1
        ]?.parsed,
      ),
      growFadeBlockIndex: parsed.blocks.findIndex(
        (block) => block?.type === 'NiParticleGrowFade',
      ),
      slotCount: particleData?.vertexCount ?? 0,
      activeParticleCount: particle.activeParticleCount ?? 0,
      particleRadius: particle.particleRadius ?? null,
      hasSizes: Boolean(particle.hasParticleSizes),
      hasRotations: Boolean(particle.hasParticleRotations),
      runtimeStatus: 'open',
    },
    blockers: [
      PORTAL_RUNTIME_BLOCKERS.STATIC_ZERO_PRIMITIVES,
      PORTAL_RUNTIME_BLOCKERS.PARTICLE_RUNTIME_OPEN,
    ],
  };
  if (
    audit.nif.bytes !== PORTAL_1_STATIC_ASSET_PINS.nif.bytes
    || audit.nif.sha256 !== PORTAL_1_STATIC_ASSET_PINS.nif.sha256
    || audit.texture.bytes !== PORTAL_1_STATIC_ASSET_PINS.texture.bytes
    || audit.texture.sha256 !== PORTAL_1_STATIC_ASSET_PINS.texture.sha256
    || audit.texture.width !== PORTAL_1_STATIC_ASSET_PINS.texture.width
    || audit.texture.height !== PORTAL_1_STATIC_ASSET_PINS.texture.height
  ) {
    throw new Error('portal_1 归档 NIF/PNG 与 RF-W039 pin 不一致');
  }
  return assertStaticAuditInvariants(audit);
}

function validateType6Record(record, index) {
  if (
    record?.type !== 6
    || !Number.isInteger(record.recordIndex)
    || !Number.isInteger(record.sourceZoneId)
    || !Number.isInteger(record.typeId)
    || !Number.isInteger(record.flags)
    || typeof record.key !== 'string'
    || !/^[a-f0-9]{64}$/.test(String(record.rawRecordSha256 ?? ''))
    || !Array.isArray(record.modernZoneIds)
    || !record.modernZoneIds.every(Number.isInteger)
  ) {
    throw new TypeError(`第 ${index + 1} 条 type6 证据不完整`);
  }
  for (const axis of [
    'clientWorldX',
    'clientWorldY',
    'elevation',
    'transformA',
    'transformB',
    'boundExtent',
  ]) {
    if (!isFiniteNumber(record.raw?.[axis])) {
      throw new TypeError(`${record.key} raw.${axis} 非有限数`);
    }
  }
  const clientX = record.raw.clientWorldX / 20;
  const clientY = record.raw.clientWorldY / 20;
  const elevationWorld = record.raw.elevation / 20;
  if (
    !isFiniteNumber(record.serverWorld?.x)
    || !isFiniteNumber(record.serverWorld?.y)
    || !isFiniteNumber(record.serverWorld?.elevationWorld)
    || Math.abs(record.serverWorld.x - clientX) > 1e-5
    || Math.abs(record.serverWorld.y - clientY) > 1e-5
    || Math.abs(record.serverWorld.elevationWorld - elevationWorld) > 1e-5
  ) {
    throw new Error(`${record.key} serverWorld 投影与 client/20 不一致`);
  }
}

function pointInsideBox(record, box) {
  return (
    record.serverWorld.x >= box.min.x
    && record.serverWorld.x <= box.max.x
    && record.serverWorld.y >= box.min.y
    && record.serverWorld.y <= box.max.y
  );
}

function matchType6Records(gates, type6Records) {
  const byKey = new Map();
  type6Records.forEach((record, index) => {
    validateType6Record(record, index);
    if (byKey.has(record.key)) {
      throw new Error(`重复 TOB 证据 key：${record.key}`);
    }
    byKey.set(record.key, record);
  });
  const matchesByGate = new Map();
  const excluded = [];
  for (const record of type6Records) {
    const eligibleGates = gates.filter((gate) => (
      gate.portal.routeZpid !== null
      && gate.portal.routeZpid !== undefined
      && record.modernZoneIds.includes(gate.zoneId)
      && gate.portal.triggerBoxWorld
      && pointInsideBox(record, gate.portal.triggerBoxWorld)
    ));
    if (eligibleGates.length === 0) {
      excluded.push({
        key: record.key,
        sourceFile: record.sourceFile,
        sourceZoneId: record.sourceZoneId,
        recordIndex: record.recordIndex,
        modelFile: record.noconvert.fileName,
        rawRecordSha256: record.rawRecordSha256,
        reason:
          'serverWorld client/20 投影未落入任何 active ZoningPoint 触发盒',
      });
      continue;
    }
    if (eligibleGates.length > 1) {
      throw new Error(
        `${record.key} 同时命中多个门：${
          eligibleGates.map((gate) => gate.gateCode).join(',')
        }`,
      );
    }
    const gate = eligibleGates[0];
    if (matchesByGate.has(gate.gateCode)) {
      throw new Error(`${gate.gateCode} 命中多条 TOB 直接证据`);
    }
    matchesByGate.set(gate.gateCode, record);
  }
  return { matchesByGate, excluded };
}

function validateDirectMatch(gate, record) {
  const normalizedFile = normalizeModelName(record.noconvert?.fileName);
  if (
    record.type !== 6
    || record.typeId !== 3
    || record.noconvert?.id !== 3
    || record.flags !== 0
    || normalizedFile !== 'portal_1.nif'
  ) {
    throw new Error(
      `${gate.gateCode} 直接绑定 ${record.key} 不是 portal_1 type6/flags0/id3`,
    );
  }
  if (!record.modernZoneIds.includes(gate.zoneId)) {
    throw new Error(
      `${gate.gateCode} 直接绑定 ${record.key} modernZoneIds 不含 ${gate.zoneId}`,
    );
  }
}

function buildPlacementCandidate(gate, record) {
  const bounds = gate.world?.original?.server?.bounds;
  if (
    !bounds
    || !isFiniteNumber(bounds.minX)
    || !isFiniteNumber(bounds.minY)
    || !isFiniteNumber(bounds.maxX)
    || !isFiniteNumber(bounds.maxY)
    || !isFiniteNumber(bounds.width)
    || !isFiniteNumber(bounds.height)
  ) {
    throw new TypeError(`${gate.gateCode} 缺少现代 Zone bounds`);
  }
  const localX = record.serverWorld.x - bounds.minX;
  const localY = record.serverWorld.y - bounds.minY;
  const triggerCenter = {
    x: gate.portal.x,
    y: gate.portal.y,
  };
  const footprintRadiusClient = Math.abs(record.raw.boundExtent);
  return {
    status: 'static-candidate-only-not-admitted',
    source:
      'tob-type6-raw-transform-plus-modern-zone-bounds',
    clientUnitsPerWorldUnit: 20,
    raw: { ...record.raw },
    serverWorld: {
      x: roundNumber(record.serverWorld.x),
      y: roundNumber(record.serverWorld.y),
      elevationWorld: roundNumber(record.serverWorld.elevationWorld),
    },
    modernZoneBounds: {
      minX: roundNumber(bounds.minX),
      minY: roundNumber(bounds.minY),
      maxX: roundNumber(bounds.maxX),
      maxY: roundNumber(bounds.maxY),
      width: roundNumber(bounds.width),
      height: roundNumber(bounds.height),
    },
    modernLocal: {
      x: roundNumber(localX),
      y: roundNumber(localY),
    },
    derivedTransform: {
      yawRadians: roundNumber(record.raw.transformA),
      scale: roundNumber(Math.abs(record.raw.transformB) || 1),
      footprintRadiusClient: roundNumber(footprintRadiusClient),
      footprintRadiusWorld: roundNumber(footprintRadiusClient / 20),
    },
    elevationCandidate: {
      source: 'tob-elevation/20',
      valueWorld: roundNumber(record.serverWorld.elevationWorld),
      authoritativeGrounding: false,
    },
    triggerBoxCenter: {
      x: roundNumber(triggerCenter.x),
      y: roundNumber(triggerCenter.y),
    },
    triggerBoxCenterDelta: {
      x: roundNumber(localX - triggerCenter.x),
      y: roundNumber(localY - triggerCenter.y),
    },
    admissionDecision: PORTAL_RUNTIME_ADMISSION_DECISION.BLOCKED,
    blockers: [
      PORTAL_RUNTIME_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
      PORTAL_RUNTIME_BLOCKERS.PLACEMENT_ORIGIN_GROUNDING_OPEN,
    ],
  };
}

function directBlockers() {
  return [
    PORTAL_RUNTIME_BLOCKERS.STATIC_ZERO_PRIMITIVES,
    PORTAL_RUNTIME_BLOCKERS.PARTICLE_RUNTIME_OPEN,
    PORTAL_RUNTIME_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
    PORTAL_RUNTIME_BLOCKERS.PLACEMENT_ORIGIN_GROUNDING_OPEN,
    PORTAL_RUNTIME_BLOCKERS.ANIMATION_RUNTIME_OPEN,
    PORTAL_RUNTIME_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
    PORTAL_RUNTIME_BLOCKERS.EVENT_BINDING_OPEN,
    PORTAL_RUNTIME_BLOCKERS.ONLINE_LANDING_OPEN,
  ];
}

function heuristicBlockers() {
  return [
    PORTAL_RUNTIME_BLOCKERS.HEURISTIC_NOT_DIRECT,
    PORTAL_RUNTIME_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
    PORTAL_RUNTIME_BLOCKERS.MODEL_BINDING_OPEN,
    PORTAL_RUNTIME_BLOCKERS.ANIMATION_RUNTIME_OPEN,
    PORTAL_RUNTIME_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
    PORTAL_RUNTIME_BLOCKERS.EVENT_BINDING_OPEN,
    PORTAL_RUNTIME_BLOCKERS.ONLINE_LANDING_OPEN,
  ];
}

function noEvidenceBlockers() {
  return [
    PORTAL_RUNTIME_BLOCKERS.NO_DIRECT_BINDING,
    PORTAL_RUNTIME_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
    PORTAL_RUNTIME_BLOCKERS.MODEL_BINDING_OPEN,
    PORTAL_RUNTIME_BLOCKERS.ANIMATION_RUNTIME_OPEN,
    PORTAL_RUNTIME_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
    PORTAL_RUNTIME_BLOCKERS.EVENT_BINDING_OPEN,
    PORTAL_RUNTIME_BLOCKERS.ONLINE_LANDING_OPEN,
  ];
}

function directBindingEvidence(gate, record) {
  return {
    evidenceClass: 'direct',
    source: 'tob-type6-active-zoningpoint-containment',
    tobKey: record.key,
    sourceFile: record.sourceFile,
    sourceZoneId: record.sourceZoneId,
    recordIndex: record.recordIndex,
    type: record.type,
    typeId: record.typeId,
    flags: record.flags,
    rawRecordSha256: record.rawRecordSha256,
    noconvert: { ...record.noconvert },
    activeZoningPoint: {
      zoneId: gate.zoneId,
      destinationZoneId: gate.destinationZoneId,
      zpid: gate.portal.routeZpid,
    },
    modelId: 'portal_1',
    modelPins: {
      nifSha256: PORTAL_1_STATIC_ASSET_PINS.nif.sha256,
      textureFile: path.basename(
        PORTAL_1_STATIC_ASSET_PINS.texture.relativePath,
      ),
      textureSha256: PORTAL_1_STATIC_ASSET_PINS.texture.sha256,
    },
    runtimeVisibilityObserved: false,
  };
}

function buildGateRecord(gate, match, staticAssetAudit) {
  const portal = gate.portal;
  const webModelId = resolveLegacyWebPortalModelId(portal);
  const webVisible = portal.visible !== false;
  const webVisibleInWorld = portal.visibleInWorld !== false;
  if (match) {
    validateDirectMatch(gate, match);
    return {
      gateCode: gate.gateCode,
      gateId: gate.gateId,
      zoneId: gate.zoneId,
      destinationZoneId: gate.destinationZoneId,
      destinationName: portal.destinationName ?? null,
      routeZpid: portal.routeZpid,
      resourceBindingClass:
        PORTAL_RUNTIME_ADMISSION_LAYERS.DIRECT,
      unclosedDirect: false,
      admissionDecision: PORTAL_RUNTIME_ADMISSION_DECISION.BLOCKED,
      visible: false,
      visibleInWorld: false,
      modelFetchAllowed: false,
      plannedOriginalModelId: 'portal_1',
      currentWeb: {
        visible: webVisible,
        visibleInWorld: webVisibleInWorld,
        modelAssetId: portal.modelAssetId ?? null,
        resolvedModelId: webModelId,
        modelSelectionSource: portal.modelSelectionSource ?? null,
      },
      currentWebModelMismatch: webModelId !== 'portal_1',
      directBinding: directBindingEvidence(gate, match),
      placementCandidate: buildPlacementCandidate(gate, match),
      heuristicEvidence: null,
      blockerCodes: directBlockers(),
      staticAssetBlockers: [...staticAssetAudit.blockers],
    };
  }
  if (portal.exactAnchor === true) {
    return {
      gateCode: gate.gateCode,
      gateId: gate.gateId,
      zoneId: gate.zoneId,
      destinationZoneId: gate.destinationZoneId,
      destinationName: portal.destinationName ?? null,
      routeZpid: portal.routeZpid,
      resourceBindingClass:
        PORTAL_RUNTIME_ADMISSION_LAYERS.HEURISTIC,
      unclosedDirect: true,
      admissionDecision: PORTAL_RUNTIME_ADMISSION_DECISION.BLOCKED,
      visible: false,
      visibleInWorld: false,
      modelFetchAllowed: false,
      plannedOriginalModelId: null,
      currentWeb: {
        visible: webVisible,
        visibleInWorld: webVisibleInWorld,
        modelAssetId: portal.modelAssetId ?? null,
        resolvedModelId: webModelId,
        modelSelectionSource: portal.modelSelectionSource ?? null,
      },
      currentWebModelMismatch: false,
      directBinding: null,
      placementCandidate: null,
      heuristicEvidence: {
        evidenceClass: 'heuristic',
        anchorPortalId: portal.anchorPortalId ?? null,
        anchorPortalCoordinates:
          portal.anchorPortalCoordinates
            ? { ...portal.anchorPortalCoordinates }
            : null,
        anchorPortalSource: portal.anchorPortalSource ?? null,
        selectionPolicy: portal.modelSelectionPolicy ?? null,
      },
      blockerCodes: heuristicBlockers(),
      staticAssetBlockers: [],
    };
  }
  return {
    gateCode: gate.gateCode,
    gateId: gate.gateId,
    zoneId: gate.zoneId,
    destinationZoneId: gate.destinationZoneId,
    destinationName: portal.destinationName ?? null,
    routeZpid: portal.routeZpid,
    resourceBindingClass:
      PORTAL_RUNTIME_ADMISSION_LAYERS.NO_EVIDENCE,
    unclosedDirect: true,
    admissionDecision: PORTAL_RUNTIME_ADMISSION_DECISION.BLOCKED,
    visible: false,
    visibleInWorld: false,
    modelFetchAllowed: false,
    plannedOriginalModelId: null,
    currentWeb: {
      visible: webVisible,
      visibleInWorld: webVisibleInWorld,
      modelAssetId: portal.modelAssetId ?? null,
      resolvedModelId: webModelId,
      modelSelectionSource: portal.modelSelectionSource ?? null,
    },
    currentWebModelMismatch: false,
    directBinding: null,
    placementCandidate: null,
    heuristicEvidence: null,
    blockerCodes: noEvidenceBlockers(),
    staticAssetBlockers: [],
  };
}

export function loadE145PortalReference({
  evidencePath = path.join(
    projectRoot,
    'output',
    'reverse-e145-portal-runtime-evidence-closure',
    'original-evidence.json',
  ),
} = {}) {
  const buffer = fs.readFileSync(evidencePath);
  const evidence = JSON.parse(buffer.toString('utf8'));
  if (
    evidence?.evidenceId !== 'E145'
    || !Array.isArray(evidence?.gates36?.gates)
    || evidence.gates36.gates.length !== 36
  ) {
    throw new Error('E145 Portal 证据身份或 36 门集合不符');
  }
  const gates = evidence.gates36.gates
    .map((gate) => ({
      gateCode: gate.code,
      zoneId: Number(gate.zoneId),
      destinationZoneId: Number(gate.destinationZoneId),
      routeZpid: gate.routeZpid,
      resourceBindingClass: gate.resourceBindingClass,
      directModelId: gate.directTobEvidence?.modelId ?? null,
      directTobKeys:
        gate.directTobEvidence?.type6Records?.map((entry) => entry.tobKey)
        ?? [],
      currentWebResolvedModelId: gate.webCurrentResolvedModelId,
      currentWebVisible: gate.visible,
      currentWebVisibleInWorld: gate.visibleInWorld,
      currentWebRendered: gate.webCurrentRendered,
    }))
    .sort((left, right) => left.gateCode.localeCompare(right.gateCode));
  return {
    evidencePath: path.relative(repoRoot, evidencePath).replaceAll('\\', '/'),
    schema: evidence.schema,
    evidenceId: evidence.evidenceId,
    issue: evidence.issue,
    bytes: buffer.length,
    sha256: sha256(buffer),
    gates,
    summary: {
      total: gates.length,
      direct: gates.filter(
        (gate) => gate.resourceBindingClass === 'direct',
      ).length,
      heuristic: gates.filter(
        (gate) => gate.resourceBindingClass === 'heuristic',
      ).length,
      noEvidence: gates.filter(
        (gate) => gate.resourceBindingClass === 'no-evidence',
      ).length,
      currentWebVisible: gates.filter(
        (gate) => gate.currentWebVisible === true
          || gate.currentWebVisibleInWorld === true
          || gate.currentWebRendered === true,
      ).length,
    },
  };
}

function compareWithE145(matrixGates, reference) {
  if (!reference) {
    return {
      status: 'not-supplied',
      mismatches: [],
      reference: null,
    };
  }
  const mismatches = [];
  if (reference.gates.length !== matrixGates.length) {
    mismatches.push({
      field: 'gateCount',
      expected: reference.gates.length,
      actual: matrixGates.length,
    });
  }
  for (let index = 0; index < matrixGates.length; index += 1) {
    const actual = matrixGates[index];
    const expected = reference.gates[index];
    if (!expected) {
      mismatches.push({
        gateCode: actual.gateCode,
        field: 'missingReferenceGate',
      });
      continue;
    }
    const expectedTobKeys =
      actual.directBinding?.tobKey ? [actual.directBinding.tobKey] : [];
    const fields = {
      gateCode: [actual.gateCode, expected.gateCode],
      zoneId: [actual.zoneId, expected.zoneId],
      destinationZoneId: [
        actual.destinationZoneId,
        expected.destinationZoneId,
      ],
      routeZpid: [actual.routeZpid, expected.routeZpid],
      resourceBindingClass: [
        actual.resourceBindingClass,
        expected.resourceBindingClass,
      ],
      directModelId: [
        actual.directBinding?.modelId ?? null,
        expected.directModelId,
      ],
      directTobKeys: [expectedTobKeys, expected.directTobKeys],
      currentWebResolvedModelId: [
        actual.currentWeb.resolvedModelId,
        expected.currentWebResolvedModelId,
      ],
      currentWebVisible: [
        actual.currentWeb.visible,
        expected.currentWebVisible,
      ],
      currentWebVisibleInWorld: [
        actual.currentWeb.visibleInWorld,
        expected.currentWebVisibleInWorld,
      ],
    };
    for (const [field, [left, right]] of Object.entries(fields)) {
      if (JSON.stringify(left) !== JSON.stringify(right)) {
        mismatches.push({
          gateCode: actual.gateCode,
          field,
          expected: right,
          actual: left,
        });
      }
    }
  }
  return {
    status: mismatches.length === 0 ? 'matched' : 'mismatched',
    mismatches,
    reference: {
      evidencePath: reference.evidencePath,
      schema: reference.schema,
      evidenceId: reference.evidenceId,
      issue: reference.issue,
      bytes: reference.bytes,
      sha256: reference.sha256,
      summary: reference.summary,
    },
  };
}

function summarizeMatrix(gates, type6Summary, staticAssetAudit) {
  const direct = gates.filter(
    (gate) => gate.resourceBindingClass === 'direct',
  );
  const heuristic = gates.filter(
    (gate) => gate.resourceBindingClass === 'heuristic',
  );
  const noEvidence = gates.filter(
    (gate) => gate.resourceBindingClass === 'no-evidence',
  );
  return {
    totalGates: gates.length,
    directGateCount: direct.length,
    heuristicGateCount: heuristic.length,
    noEvidenceGateCount: noEvidence.length,
    unclosedDirectGateCount: gates.filter((gate) => gate.unclosedDirect).length,
    admissionBlockedGateCount: gates.filter(
      (gate) => gate.admissionDecision === 'blocked',
    ).length,
    webRenderableGateCount: 0,
    currentWebVisibleGateCount: gates.filter(
      (gate) => gate.currentWeb.visible || gate.currentWeb.visibleInWorld,
    ).length,
    currentWebModelMismatchCount: gates.filter(
      (gate) => gate.currentWebModelMismatch,
    ).length,
    portal1DirectGateCount: direct.filter(
      (gate) => gate.plannedOriginalModelId === 'portal_1',
    ).length,
    portal1StaticRenderablePrimitiveCount:
      staticAssetAudit.staticMeshConversion.renderablePrimitiveCount,
    portal1ParticleSlotCount: staticAssetAudit.particles.slotCount,
    portal1ActiveParticleCount:
      staticAssetAudit.particles.activeParticleCount,
    type6RecordCount: type6Summary.total,
    type6MatchedCount: type6Summary.matched,
    type6ExcludedCount: type6Summary.excluded,
  };
}

export function buildPortalRuntimeAdmissionMatrix({
  worlds = WORLDS,
  type6Records = loadType6PortalRecords(),
  staticAssetAudit = inspectPortal1StaticAsset(),
  e145Reference = loadE145PortalReference(),
} = {}) {
  const gates = collectPortalGates(worlds);
  validateRouteIdentity(gates);
  const matching = matchType6Records(gates, type6Records);
  const gateRecords = gates.map((gate) => buildGateRecord(
    gate,
    matching.matchesByGate.get(gate.gateCode) ?? null,
    staticAssetAudit,
  ));
  const type6ModelCounts = {};
  for (const record of type6Records) {
    const model = record.noconvert?.normalizedFileName ?? 'unresolved';
    type6ModelCounts[model] = (type6ModelCounts[model] ?? 0) + 1;
  }
  const type6Summary = {
    total: type6Records.length,
    matched: matching.matchesByGate.size,
    excluded: matching.excluded.length,
    modelCounts: type6ModelCounts,
    matchedGates: [...matching.matchesByGate.entries()]
      .map(([gateCode, record]) => ({
        gateCode,
        tobKey: record.key,
        modelFile: record.noconvert.fileName,
        rawRecordSha256: record.rawRecordSha256,
      }))
      .sort((left, right) => left.gateCode.localeCompare(right.gateCode)),
    excludedRecords: matching.excluded,
  };
  const crossCheck = compareWithE145(gateRecords, e145Reference);
  const matrix = {
    schema: PORTAL_RUNTIME_ADMISSION_SCHEMA,
    schemaVersion: 1,
    generatedAt: PORTAL_RUNTIME_ADMISSION_GENERATED_AT,
    date: PORTAL_RUNTIME_ADMISSION_DATE,
    workItem: PORTAL_RUNTIME_ADMISSION_WORK_ITEM,
    issue: PORTAL_RUNTIME_ADMISSION_ISSUE,
    status: 'shadow-contract-ready-runtime-blocked',
    productIntegrationApplied: false,
    runtimeWiringStatus:
      'shadow-contract-only-no-product-file-changed',
    originalSourcePolicy: {
      directBindingRule:
        '仅 TOB type6 flags=0 noconvert id=3 portal_1.NIF 的 client/20 坐标落入 active ZoningPoint triggerBoxWorld 才标记 direct。',
      placementRule:
        'TOB 静态坐标/变换只作为 candidate；不得把 trigger center、候选坐标或 elevation/20 直接宣称为原版模型 origin/权威接地。',
      visibilityRule:
        '原版逐门运行态可见性未观测；所有门保持 visible=false 且禁止模型请求。',
    },
    summary: summarizeMatrix(gateRecords, type6Summary, staticAssetAudit),
    currentWebObservation: {
      visibleGateCount: gateRecords.filter(
        (gate) => gate.currentWeb.visible,
      ).length,
      visibleInWorldGateCount: gateRecords.filter(
        (gate) => gate.currentWeb.visibleInWorld,
      ).length,
      renderDataGateCount: gateRecords.filter(
        (gate) => gate.currentWeb.visible && gate.currentWeb.visibleInWorld,
      ).length,
      resolvedModelCounts: {
        es_portal: gateRecords.filter(
          (gate) => gate.currentWeb.resolvedModelId === 'es_portal',
        ).length,
        ge_portal: gateRecords.filter(
          (gate) => gate.currentWeb.resolvedModelId === 'ge_portal',
        ).length,
      },
    },
    gates: gateRecords,
    type6Evidence: type6Summary,
    staticAssetAudit,
    e145CrossCheck: crossCheck,
    residuals: PORTAL_RUNTIME_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
    })),
  };
  assertPortalAdmissionMatrixInvariants(matrix);
  return matrix;
}

export function assertPortalAdmissionMatrixInvariants(matrix) {
  if (
    matrix?.schema !== PORTAL_RUNTIME_ADMISSION_SCHEMA
    || matrix?.workItem !== 'RF-W039'
    || matrix?.issue !== '#120'
    || matrix?.productIntegrationApplied !== false
  ) {
    throw new Error('RF-W039 admission 根声明不符');
  }
  if (!Array.isArray(matrix.gates) || matrix.gates.length !== 36) {
    throw new Error('RF-W039 admission 必须恰好包含 36 门');
  }
  const gateCodes = matrix.gates.map((gate) => gate.gateCode);
  if (new Set(gateCodes).size !== 36) {
    throw new Error('RF-W039 admission gateCode 不唯一');
  }
  const expectedCodes = Array.from(
    { length: 36 },
    (_, index) => `G${String(index + 1).padStart(2, '0')}`,
  );
  if (gateCodes.join(',') !== expectedCodes.join(',')) {
    throw new Error('RF-W039 admission gateCode 连续顺序不符');
  }
  const direct = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'direct',
  );
  const heuristic = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'heuristic',
  );
  const noEvidence = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'no-evidence',
  );
  if (
    direct.length !== 4
    || heuristic.length !== 6
    || noEvidence.length !== 26
    || matrix.gates.filter((gate) => gate.unclosedDirect).length !== 32
  ) {
    throw new Error('RF-W039 admission 4/6/26（32 unclosed）分层不符');
  }
  for (const gate of matrix.gates) {
    if (
      gate.admissionDecision !== 'blocked'
      || gate.visible !== false
      || gate.visibleInWorld !== false
      || gate.modelFetchAllowed !== false
    ) {
      throw new Error(`${gate.gateCode} 未保持 fail-closed`);
    }
    if (
      gate.resourceBindingClass === 'direct'
      && (
        gate.plannedOriginalModelId !== 'portal_1'
        || gate.directBinding?.modelId !== 'portal_1'
        || !gate.placementCandidate
      )
    ) {
      throw new Error(`${gate.gateCode} direct 门缺少 portal_1/placement`);
    }
    if (
      gate.resourceBindingClass !== 'direct'
      && (
        gate.plannedOriginalModelId !== null
        || gate.directBinding !== null
        || gate.placementCandidate !== null
        || gate.modelFetchAllowed !== false
      )
    ) {
      throw new Error(`${gate.gateCode} 非 direct 门不得获得 portal_1 准入`);
    }
  }
  const expectedDirectSummaries =
    PORTAL_RUNTIME_DIRECT_BINDING_PINS.map((entry) => ({
      gateCode: entry.gateCode,
      zoneId: entry.zoneId,
      destinationZoneId: entry.destinationZoneId,
      routeZpid: entry.routeZpid,
      tobKey: entry.tobKey,
      rawRecordSha256: entry.rawRecordSha256,
      modernLocal: entry.modernLocal,
      elevationWorld: entry.elevationWorld,
      yawRadians: entry.yawRadians,
      scale: entry.scale,
      footprintRadiusClient: entry.footprintRadiusClient,
      footprintRadiusWorld: entry.footprintRadiusWorld,
      triggerBoxCenter: entry.triggerBoxCenter,
      triggerBoxCenterDelta: entry.triggerBoxCenterDelta,
    }));
  const actualDirectSummaries = direct.map((gate) => ({
    gateCode: gate.gateCode,
    zoneId: gate.zoneId,
    destinationZoneId: gate.destinationZoneId,
    routeZpid: gate.routeZpid,
    tobKey: gate.directBinding.tobKey,
    rawRecordSha256: gate.directBinding.rawRecordSha256,
    modernLocal: gate.placementCandidate.modernLocal,
    elevationWorld: gate.placementCandidate.elevationCandidate.valueWorld,
    yawRadians: gate.placementCandidate.derivedTransform.yawRadians,
    scale: gate.placementCandidate.derivedTransform.scale,
    footprintRadiusClient:
      gate.placementCandidate.derivedTransform.footprintRadiusClient,
    footprintRadiusWorld:
      gate.placementCandidate.derivedTransform.footprintRadiusWorld,
    triggerBoxCenter: gate.placementCandidate.triggerBoxCenter,
    triggerBoxCenterDelta: gate.placementCandidate.triggerBoxCenterDelta,
  }));
  if (
    JSON.stringify(actualDirectSummaries)
    !== JSON.stringify(expectedDirectSummaries)
  ) {
    throw new Error('RF-W039 direct TOB/placement pin 不一致');
  }
  const actualHeuristics = heuristic.map((gate) => ({
    gateCode: gate.gateCode,
    zoneId: gate.zoneId,
    destinationZoneId: gate.destinationZoneId,
    routeZpid: gate.routeZpid,
    anchorPortalId: gate.heuristicEvidence?.anchorPortalId,
  }));
  if (
    JSON.stringify(actualHeuristics)
    !== JSON.stringify(PORTAL_RUNTIME_HEURISTIC_PINS)
  ) {
    throw new Error('RF-W039 6 heuristic exact-anchor pin 不一致');
  }
  const requiredDirectBlockers = directBlockers();
  for (const gate of direct) {
    for (const blocker of requiredDirectBlockers) {
      if (!gate.blockerCodes.includes(blocker)) {
        throw new Error(`${gate.gateCode} 缺少 direct blocker ${blocker}`);
      }
    }
    for (const blocker of [
      PORTAL_RUNTIME_BLOCKERS.STATIC_ZERO_PRIMITIVES,
      PORTAL_RUNTIME_BLOCKERS.PARTICLE_RUNTIME_OPEN,
    ]) {
      if (!gate.staticAssetBlockers.includes(blocker)) {
        throw new Error(`${gate.gateCode} 缺少 portal_1 静态资产 blocker`);
      }
    }
  }
  for (const gate of heuristic) {
    if (
      !gate.blockerCodes.includes(
        PORTAL_RUNTIME_BLOCKERS.HEURISTIC_NOT_DIRECT,
      )
    ) {
      throw new Error(`${gate.gateCode} 缺少 heuristic 边界 blocker`);
    }
  }
  for (const gate of noEvidence) {
    if (
      !gate.blockerCodes.includes(
        PORTAL_RUNTIME_BLOCKERS.NO_DIRECT_BINDING,
      )
    ) {
      throw new Error(`${gate.gateCode} 缺少无证据 blocker`);
    }
  }
  if (
    matrix.summary.webRenderableGateCount !== 0
    || matrix.currentWebObservation.visibleGateCount !== 0
    || matrix.currentWebObservation.visibleInWorldGateCount !== 0
    || matrix.currentWebObservation.renderDataGateCount !== 0
    || matrix.summary.currentWebModelMismatchCount !== 4
  ) {
    throw new Error('RF-W039 当前 Web 0/36 观察边界不符');
  }
  if (
    matrix.staticAssetAudit.staticMeshConversion.renderablePrimitiveCount !== 0
    || matrix.staticAssetAudit.staticMeshConversion.renderableTriangleCount
      !== 0
    || matrix.staticAssetAudit.particles.slotCount !== 8060
    || matrix.staticAssetAudit.particles.activeParticleCount !== 1279
    || matrix.staticAssetAudit.particles.runtimeStatus !== 'open'
  ) {
    throw new Error('RF-W039 portal_1 粒子/0 primitive 审计不符');
  }
  if (
    matrix.type6Evidence.total !== 10
    || matrix.type6Evidence.matched !== 4
    || matrix.type6Evidence.excluded !== 6
  ) {
    throw new Error('RF-W039 type6 10/4/6 证据计数不符');
  }
  if (
    matrix.e145CrossCheck.status === 'mismatched'
    || matrix.e145CrossCheck.mismatches.length !== 0
  ) {
    throw new Error(
      `RF-W039 与 E145 交叉校验失配：${
        JSON.stringify(matrix.e145CrossCheck.mismatches.slice(0, 3))
      }`,
    );
  }
  const residualIds = matrix.residuals.map((entry) => entry.id);
  const expectedResidualIds =
    PORTAL_RUNTIME_RESIDUAL_SPECS.map((entry) => entry.id);
  if (
    JSON.stringify(residualIds) !== JSON.stringify(expectedResidualIds)
  ) {
    throw new Error('RF-W039 residual 清单不完整');
  }
  return true;
}

export function loadPortalRuntimeAdmissionMatrix() {
  if (!defaultAdmissionCache) {
    defaultAdmissionCache = buildPortalRuntimeAdmissionMatrix();
  }
  return structuredClone(defaultAdmissionCache);
}

export function buildPortalBlockerRegister(matrix, {
  outputArtifactNames = [],
} = {}) {
  assertPortalAdmissionMatrixInvariants(matrix);
  return {
    schema: 'gayax-portal-runtime-blocker-register-v1',
    schemaVersion: 1,
    generatedAt: PORTAL_RUNTIME_ADMISSION_GENERATED_AT,
    workItem: PORTAL_RUNTIME_ADMISSION_WORK_ITEM,
    issue: PORTAL_RUNTIME_ADMISSION_ISSUE,
    status: 'blocked-fail-closed',
    decision: {
      directGates: PORTAL_RUNTIME_DIRECT_BINDING_PINS.map(
        (entry) => entry.gateCode,
      ),
      allowedVisibleGates: [],
      allowedModelFetches: [],
      allowedPortal1RuntimeLoads: [],
    },
    blockers: matrix.residuals.map((entry) => ({ ...entry })),
    staticAsset: {
      modelId: matrix.staticAssetAudit.modelId,
      nifSha256: matrix.staticAssetAudit.nif.sha256,
      textureSha256: matrix.staticAssetAudit.texture.sha256,
      shapeCount: matrix.staticAssetAudit.shapes.length,
      renderablePrimitiveCount:
        matrix.staticAssetAudit.staticMeshConversion.renderablePrimitiveCount,
      particleSlotCount: matrix.staticAssetAudit.particles.slotCount,
      activeParticleCount:
        matrix.staticAssetAudit.particles.activeParticleCount,
      particleRuntimeStatus: matrix.staticAssetAudit.particles.runtimeStatus,
    },
    exactOutputBoundary: {
      productFilesModified: [],
      artifactNames: [...outputArtifactNames].sort(),
      manifestIncludesSelfHash: false,
    },
  };
}

export function buildE145EvidenceSummary(matrix) {
  assertPortalAdmissionMatrixInvariants(matrix);
  return {
    status: matrix.e145CrossCheck.status,
    mismatches: matrix.e145CrossCheck.mismatches,
    reference: matrix.e145CrossCheck.reference,
  };
}

