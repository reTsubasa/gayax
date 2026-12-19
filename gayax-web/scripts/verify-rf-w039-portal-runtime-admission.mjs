#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  PORTAL_1_STATIC_ASSET_PINS,
  PORTAL_RUNTIME_ADMISSION_GENERATED_AT,
  PORTAL_RUNTIME_ADMISSION_ISSUE,
  PORTAL_RUNTIME_ADMISSION_WORK_ITEM,
  PORTAL_RUNTIME_BLOCKERS,
  PORTAL_RUNTIME_DIRECT_BINDING_PINS,
  PORTAL_RUNTIME_EXPECTED_COUNTS,
  PORTAL_RUNTIME_HEURISTIC_PINS,
  PORTAL_RUNTIME_RESIDUAL_SPECS,
  assertPortalAdmissionMatrixInvariants,
  buildPortalBlockerRegister,
  loadPortalRuntimeAdmissionMatrix,
} from '../src/portal-runtime-admission.js';

export const RF_W039_VERIFIER_SCHEMA =
  'gayax-rf-w039-portal-runtime-admission-verifier-v1';
export const RF_W039_MANIFEST_SCHEMA =
  'gayax-rf-w039-portal-runtime-admission-manifest-v1';
export const RF_W039_VERIFIER_WORK_ITEM = PORTAL_RUNTIME_ADMISSION_WORK_ITEM;
export const RF_W039_VERIFIER_ISSUE = PORTAL_RUNTIME_ADMISSION_ISSUE;
export const RF_W039_VERIFIER_GENERATED_AT =
  PORTAL_RUNTIME_ADMISSION_GENERATED_AT;
export const RF_W039_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'admission-matrix.json',
  'blocker-register.json',
  'manifest.json',
  'report.md',
]);
export const RF_W039_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w039-portal-runtime-admission';
export const RF_W039_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-rf-w039-portal-runtime-admission.mjs';
export const RF_W039_TEST_RELATIVE_PATH =
  'gayax-web/test/rf-w039-portal-runtime-admission.test.js';
export const RF_W039_QA_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w039-portal-runtime-admission.mjs';
export const RF_W039_REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-121-RF-W039-Portal运行态准入fail-closed首切片.md';

export const RF_W039_ASSERTION_NAMES = Object.freeze([
  'matrix-schema-and-shadow-boundary',
  'matrix-36-gate-exact-set',
  'matrix-4-direct-6-heuristic-26-no-evidence',
  'matrix-32-unclosed-direct',
  'matrix-4-direct-portal1-bindings',
  'matrix-4-direct-placement-reconciled',
  'matrix-non-direct-fail-closed',
  'matrix-current-web-0-visible-and-4-model-mismatch',
  'matrix-portal1-zero-static-primitives',
  'matrix-portal1-particle-runtime-open',
  'matrix-direct-collision-event-landing-blockers',
  'matrix-type6-10-4-6-and-model-counts',
  'matrix-e145-cross-check-matched',
  'blocker-register-fail-closed',
  'manifest-self-exclusion-and-order',
  'manifest-content-hashes-and-lines',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
export const RF_W039_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w039-portal-runtime-admission',
);

const MATRIX_FILE = 'admission-matrix.json';
const BLOCKERS_FILE = 'blocker-register.json';
const MANIFEST_FILE = 'manifest.json';
const REPORT_FILE = 'report.md';
const CONTENT_FILES = Object.freeze([
  MATRIX_FILE,
  BLOCKERS_FILE,
  REPORT_FILE,
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 1;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? lines - 1 : lines;
}

function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort((left, right) => left.localeCompare(right))
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export function stableJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function fileIdentity(name, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: name,
    bytes: buffer.length,
    lines: text.includes('\u0000') ? null : countLines(buffer),
    sha256: sha256(buffer),
  };
}

function collectAssertions(matrix, blockerRegister, manifest, contentFiles) {
  const gates = matrix.gates;
  assert.equal(matrix.schema, 'gayax-portal-runtime-admission-matrix-v1');
  assert.equal(matrix.workItem, 'RF-W039');
  assert.equal(matrix.issue, '#120');
  assert.equal(matrix.productIntegrationApplied, false);
  assert.equal(
    matrix.runtimeWiringStatus,
    'shadow-contract-only-no-product-file-changed',
  );

  assert.deepEqual(
    gates.map((gate) => gate.gateCode),
    Array.from(
      { length: 36 },
      (_, index) => `G${String(index + 1).padStart(2, '0')}`,
    ),
  );

  const direct = gates.filter(
    (gate) => gate.resourceBindingClass === 'direct',
  );
  const heuristic = gates.filter(
    (gate) => gate.resourceBindingClass === 'heuristic',
  );
  const noEvidence = gates.filter(
    (gate) => gate.resourceBindingClass === 'no-evidence',
  );
  assert.deepEqual(
    {
      total: gates.length,
      direct: direct.length,
      heuristic: heuristic.length,
      noEvidence: noEvidence.length,
    },
    {
      total: 36,
      direct: 4,
      heuristic: 6,
      noEvidence: 26,
    },
  );
  assert.equal(
    gates.filter((gate) => gate.unclosedDirect).length,
    PORTAL_RUNTIME_EXPECTED_COUNTS.unclosedDirect,
  );

  assert.deepEqual(
    direct.map((gate) => ({
      gateCode: gate.gateCode,
      zoneId: gate.zoneId,
      destinationZoneId: gate.destinationZoneId,
      routeZpid: gate.routeZpid,
      tobKey: gate.directBinding.tobKey,
      rawRecordSha256: gate.directBinding.rawRecordSha256,
      modelId: gate.directBinding.modelId,
      plannedOriginalModelId: gate.plannedOriginalModelId,
      admissionDecision: gate.admissionDecision,
      visible: gate.visible,
      visibleInWorld: gate.visibleInWorld,
      modelFetchAllowed: gate.modelFetchAllowed,
    })),
    PORTAL_RUNTIME_DIRECT_BINDING_PINS.map((entry) => ({
      gateCode: entry.gateCode,
      zoneId: entry.zoneId,
      destinationZoneId: entry.destinationZoneId,
      routeZpid: entry.routeZpid,
      tobKey: entry.tobKey,
      rawRecordSha256: entry.rawRecordSha256,
      modelId: 'portal_1',
      plannedOriginalModelId: 'portal_1',
      admissionDecision: 'blocked',
      visible: false,
      visibleInWorld: false,
      modelFetchAllowed: false,
    })),
  );

  assert.deepEqual(
    direct.map((gate) => ({
      gateCode: gate.gateCode,
      modernLocal: gate.placementCandidate.modernLocal,
      elevationWorld:
        gate.placementCandidate.elevationCandidate.valueWorld,
      derivedTransform: gate.placementCandidate.derivedTransform,
      triggerBoxCenter: gate.placementCandidate.triggerBoxCenter,
      triggerBoxCenterDelta:
        gate.placementCandidate.triggerBoxCenterDelta,
      placementStatus: gate.placementCandidate.status,
      placementDecision: gate.placementCandidate.admissionDecision,
    })),
    PORTAL_RUNTIME_DIRECT_BINDING_PINS.map((entry) => ({
      gateCode: entry.gateCode,
      modernLocal: entry.modernLocal,
      elevationWorld: entry.elevationWorld,
      derivedTransform: {
        yawRadians: entry.yawRadians,
        scale: entry.scale,
        footprintRadiusClient: entry.footprintRadiusClient,
        footprintRadiusWorld: entry.footprintRadiusWorld,
      },
      triggerBoxCenter: entry.triggerBoxCenter,
      triggerBoxCenterDelta: entry.triggerBoxCenterDelta,
      placementStatus: 'static-candidate-only-not-admitted',
      placementDecision: 'blocked',
    })),
  );

  assert.ok(
    gates.every(
      (gate) => (
        gate.admissionDecision === 'blocked'
        && gate.visible === false
        && gate.visibleInWorld === false
        && gate.modelFetchAllowed === false
      ),
    ),
  );
  assert.ok(
    [...heuristic, ...noEvidence].every(
      (gate) => (
        gate.plannedOriginalModelId === null
        && gate.directBinding === null
        && gate.placementCandidate === null
      ),
    ),
  );

  assert.equal(matrix.currentWebObservation.visibleGateCount, 0);
  assert.equal(matrix.currentWebObservation.visibleInWorldGateCount, 0);
  assert.equal(matrix.currentWebObservation.renderDataGateCount, 0);
  assert.deepEqual(matrix.currentWebObservation.resolvedModelCounts, {
    es_portal: 6,
    ge_portal: 30,
  });
  assert.equal(matrix.summary.currentWebModelMismatchCount, 4);

  assert.equal(
    matrix.staticAssetAudit.staticMeshConversion.renderablePrimitiveCount,
    0,
  );
  assert.equal(
    matrix.staticAssetAudit.staticMeshConversion.renderableTriangleCount,
    0,
  );
  assert.equal(matrix.staticAssetAudit.shapes.length, 2);
  assert.deepEqual(
    matrix.staticAssetAudit.shapes.map((shape) => ({
      blockIndex: shape.blockIndex,
      type: shape.type,
      geometryType: shape.geometryType,
      vertexCount: shape.vertexCount,
      triangleCount: shape.triangleCount,
      hasBaseTexture: shape.hasBaseTexture,
      baseTexture: shape.baseTexture,
      staticPrimitiveEligible: shape.staticPrimitiveEligible,
      exclusionReason: shape.exclusionReason,
    })),
    [
      {
        blockIndex: 8,
        type: 'NiTriShape',
        geometryType: 'NiTriShapeData',
        vertexCount: 4,
        triangleCount: 2,
        hasBaseTexture: false,
        baseTexture: null,
        staticPrimitiveEligible: false,
        exclusionReason: 'no-base-texture',
      },
      {
        blockIndex: 16,
        type: 'NiRotatingParticles',
        geometryType: 'NiRotatingParticlesData',
        vertexCount: 8060,
        triangleCount: 0,
        hasBaseTexture: true,
        baseTexture: 'portal_1_00.png',
        staticPrimitiveEligible: false,
        exclusionReason: 'no-valid-triangles',
      },
    ],
  );

  assert.equal(
    matrix.staticAssetAudit.nif.sha256,
    PORTAL_1_STATIC_ASSET_PINS.nif.sha256,
  );
  assert.equal(
    matrix.staticAssetAudit.texture.sha256,
    PORTAL_1_STATIC_ASSET_PINS.texture.sha256,
  );
  assert.equal(matrix.staticAssetAudit.particles.slotCount, 8060);
  assert.equal(matrix.staticAssetAudit.particles.activeParticleCount, 1279);
  assert.equal(matrix.staticAssetAudit.particles.controllerBlockIndex, 17);
  assert.equal(matrix.staticAssetAudit.particles.growFadeBlockIndex, 18);
  assert.equal(matrix.staticAssetAudit.particles.runtimeStatus, 'open');

  for (const gate of direct) {
    for (const blocker of [
      PORTAL_RUNTIME_BLOCKERS.STATIC_ZERO_PRIMITIVES,
      PORTAL_RUNTIME_BLOCKERS.PARTICLE_RUNTIME_OPEN,
      PORTAL_RUNTIME_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
      PORTAL_RUNTIME_BLOCKERS.PLACEMENT_ORIGIN_GROUNDING_OPEN,
      PORTAL_RUNTIME_BLOCKERS.ANIMATION_RUNTIME_OPEN,
      PORTAL_RUNTIME_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
      PORTAL_RUNTIME_BLOCKERS.EVENT_BINDING_OPEN,
      PORTAL_RUNTIME_BLOCKERS.ONLINE_LANDING_OPEN,
    ]) {
      assert.ok(
        gate.blockerCodes.includes(blocker),
        `${gate.gateCode} missing blocker ${blocker}`,
      );
    }
  }

  assert.deepEqual(matrix.type6Evidence.modelCounts, {
    'el_portal.nif': 2,
    'es_portal.nif': 2,
    'ge_portal.nif': 2,
    'portal_1.nif': 4,
  });
  assert.equal(matrix.type6Evidence.total, 10);
  assert.equal(matrix.type6Evidence.matched, 4);
  assert.equal(matrix.type6Evidence.excluded, 6);
  assert.deepEqual(
    matrix.type6Evidence.matchedGates.map((entry) => entry.gateCode),
    ['G09', 'G15', 'G19', 'G24'],
  );

  assert.equal(matrix.e145CrossCheck.status, 'matched');
  assert.deepEqual(matrix.e145CrossCheck.mismatches, []);
  assert.equal(
    matrix.e145CrossCheck.reference.sha256,
    '4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732',
  );

  assert.deepEqual(blockerRegister.decision, {
    directGates: ['G09', 'G15', 'G19', 'G24'],
    allowedVisibleGates: [],
    allowedModelFetches: [],
    allowedPortal1RuntimeLoads: [],
  });
  assert.equal(blockerRegister.blockers.length, 11);
  assert.deepEqual(
    blockerRegister.blockers.map((entry) => entry.id),
    PORTAL_RUNTIME_RESIDUAL_SPECS.map((entry) => entry.id),
  );
  assert.deepEqual(blockerRegister.exactOutputBoundary.productFilesModified, []);

  assert.equal(manifest.selfExcluded, MANIFEST_FILE);
  assert.equal(manifest.outputsExcludeManifestHash, true);
  assert.equal(
    manifest.files.some((entry) => entry.path === MANIFEST_FILE),
    false,
  );
  assert.equal(manifest.files.length, 3);
  assert.deepEqual(
    manifest.files.map((entry) => entry.path),
    [...CONTENT_FILES].sort((left, right) => left.localeCompare(right)),
  );

  for (const expected of manifest.files) {
    const buffer = contentFiles.get(expected.path);
    assert.ok(buffer, `missing content file ${expected.path}`);
    const actual = fileIdentity(expected.path, buffer);
    assert.equal(actual.bytes, expected.bytes);
    assert.equal(actual.lines, expected.lines);
    assert.equal(actual.sha256, expected.sha256);
  }

  assert.equal(RF_W039_ASSERTION_NAMES.length, 16);
  return RF_W039_ASSERTION_NAMES.map((name) => ({
    id: name,
    status: 'passed',
  }));
}

function renderReportMarkdown(matrix, blockerRegister) {
  const direct = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'direct',
  );
  const heuristic = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'heuristic',
  );
  const noEvidence = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'no-evidence',
  );
  const lines = [
    '# RF-W039 Portal 运行态准入 fail-closed 首切片',
    '',
    `- 生成时间：\`${matrix.generatedAt}\``,
    `- 工作项 / Issue：\`${matrix.workItem}\` / \`${matrix.issue}\``,
    `- 状态：\`${matrix.status}\`（**shadow contract only，不是 live 1:1**）`,
    `- 产品接线：\`${matrix.runtimeWiringStatus}\``,
    '- 边界：本切片只新增独立 admission 模块、测试、QA、verifier、输出和报告；未修改任何产品渲染/游戏文件、冻结输入、共享索引、版本或 Git。',
    '',
    '## 准入总览',
    '',
    '| 项目 | 数值 |',
    '| --- | ---: |',
    `| 门总数 | ${matrix.summary.totalGates} |`,
    `| direct（TOB type6 → active ZoningPoint → portal_1） | ${matrix.summary.directGateCount} |`,
    `| heuristic（exact-anchor es_portal） | ${matrix.summary.heuristicGateCount} |`,
    `| no-evidence | ${matrix.summary.noEvidenceGateCount} |`,
    `| unclosed-direct 合计 | ${matrix.summary.unclosedDirectGateCount} |`,
    `| admission blocked / 允许请求模型 | ${matrix.summary.admissionBlockedGateCount} / 0 |`,
    `| 当前 Web visible / renderData | ${matrix.currentWebObservation.visibleGateCount} / ${matrix.currentWebObservation.renderDataGateCount} |`,
    `| 当前 4 direct 门误解析 \`ge_portal\` | ${matrix.summary.currentWebModelMismatchCount} |`,
    `| \`portal_1\` 静态 renderable primitive / triangle | ${matrix.summary.portal1StaticRenderablePrimitiveCount} / 0 |`,
    `| \`portal_1\` 粒子槽 / active | ${matrix.summary.portal1ParticleSlotCount} / ${matrix.summary.portal1ActiveParticleCount} |`,
    '',
    '## 4 Direct 门静态定位对账',
    '',
    '| Gate | 路由 | ZPID | TOB | modern local x/y | scale / yaw | trigger center Δ | 结论 |',
    '| --- | --- | ---: | --- | --- | --- | --- | --- |',
    ...direct.map((gate) => {
      const placement = gate.placementCandidate;
      return `| ${gate.gateCode} | ${gate.zoneId}→${gate.destinationZoneId} | ${gate.routeZpid} | \`${gate.directBinding.tobKey}\` | ${placement.modernLocal.x}, ${placement.modernLocal.y} | ${placement.derivedTransform.scale} / ${placement.derivedTransform.yawRadians} | ${placement.triggerBoxCenterDelta.x}, ${placement.triggerBoxCenterDelta.y} | \`blocked\` |`;
    }),
    '',
    '- 4 门仅闭合“TOB type6 flags=0 / id=3 → active ZoningPoint → `portal_1.NIF`”的静态资源绑定和 placement 候选。',
    '- 上表坐标来自 TOB `client/20` 后减去现代 Zone bounds；不是原版模型 origin 或权威接地证明，不得直接启用可见渲染。',
    '',
    '## 三层 fail-closed 边界',
    '',
    '| 层 | 门 | 模型规则 | 开闸状态 |',
    '| --- | ---: | --- | --- |',
    `| direct | ${direct.length} | 仅 4 门允许标记 \`portal_1\` shadow binding；仍禁止模型请求与可见渲染 | \`blocked\` |`,
    `| heuristic | ${heuristic.length} | exact-anchor 只能保留为启发式；不请求 \`portal_1\` | \`blocked\` |`,
    `| no-evidence | ${noEvidence.length} | 无直接绑定；不请求 \`portal_1\` | \`blocked\` |`,
    '',
    `- heuristic 门：${heuristic.map((gate) => `\`${gate.gateCode}\``).join('、')}。`,
    `- 36 门全部保持 \`admissionDecision=blocked\`、\`visible=false\`、\`visibleInWorld=false\`、\`modelFetchAllowed=false\`。`,
    '',
    '## `portal_1` 静态资产审计',
    '',
    `- NIF：\`${matrix.staticAssetAudit.nif.bytes}\` B / \`${matrix.staticAssetAudit.nif.sha256}\` / ${matrix.staticAssetAudit.blockCount} blocks / ${matrix.staticAssetAudit.shapes.length} shapes。`,
    `- block 8：\`NiTriShape\` / \`NiTriShapeData\`，4 vertices / 2 triangles，无 base texture；只属碰撞候选/诊断。`,
    `- block 16：\`NiRotatingParticles\` / \`NiRotatingParticlesData\`，8060 vertices / 0 triangles，纹理 \`portal_1_00.png\`；静态网格导入得到 0 renderable primitive。`,
    `- 粒子控制器 block ${matrix.staticAssetAudit.particles.controllerBlockIndex} / GrowFade block ${matrix.staticAssetAudit.particles.growFadeBlockIndex}：slot ${matrix.staticAssetAudit.particles.slotCount} / active ${matrix.staticAssetAudit.particles.activeParticleCount}，运行态仍 open。`,
    `- PNG：${matrix.staticAssetAudit.texture.width}×${matrix.staticAssetAudit.texture.height} / \`${matrix.staticAssetAudit.texture.sha256}\`。`,
    '',
    '## 当前 Web 观察与 E145 对齐',
    '',
    `- 当前 Web 36 门：visible \`${matrix.currentWebObservation.visibleGateCount}\`、visibleInWorld \`${matrix.currentWebObservation.visibleInWorldGateCount}\`、renderData \`${matrix.currentWebObservation.renderDataGateCount}\`；旧解析器仍为 es_portal \`${matrix.currentWebObservation.resolvedModelCounts.es_portal}\` / ge_portal \`${matrix.currentWebObservation.resolvedModelCounts.ge_portal}\`。`,
    `- 4 direct 门当前均误解析为 \`ge_portal\`，但本切片不改旧运行时字段，只保留 shadow admission 差异。`,
    `- E145 交叉校验：\`${matrix.e145CrossCheck.status}\`，36 门分类/TOB 键/当前 Web 投影 0 mismatch；证据 SHA-256 \`${matrix.e145CrossCheck.reference.sha256}\`。`,
    '',
    '## Residual / Blocker 清单',
    '',
    '| ID | Code | 范围 | 说明 |',
    '| --- | --- | --- | --- |',
    ...blockerRegister.blockers.map((entry) => (
      `| ${entry.id} | \`${entry.code}\` | ${entry.scope} | ${entry.summary} |`
    )),
    '',
    '## 复验',
    '',
    '```powershell',
    'node --check scripts/verify-rf-w039-portal-runtime-admission.mjs',
    'node --test test/rf-w039-portal-runtime-admission.test.js',
    'node scripts/qa-rf-w039-portal-runtime-admission.mjs --write',
    'node scripts/qa-rf-w039-portal-runtime-admission.mjs --verify',
    'node scripts/verify-rf-w039-portal-runtime-admission.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function createRfW039Bundle({ matrix = null } = {}) {
  const liveMatrix = matrix ?? loadPortalRuntimeAdmissionMatrix();
  assertPortalAdmissionMatrixInvariants(liveMatrix);
  const blockerRegister = buildPortalBlockerRegister(liveMatrix, {
    outputArtifactNames: RF_W039_VERIFIER_ARTIFACT_NAMES,
  });
  const report = renderReportMarkdown(liveMatrix, blockerRegister);
  const contentFiles = new Map([
    [MATRIX_FILE, Buffer.from(stableJson(liveMatrix), 'utf8')],
    [BLOCKERS_FILE, Buffer.from(stableJson(blockerRegister), 'utf8')],
    [REPORT_FILE, Buffer.from(report, 'utf8')],
  ]);
  const files = [...CONTENT_FILES]
    .sort((left, right) => left.localeCompare(right))
    .map((name) => fileIdentity(name, contentFiles.get(name)));
  const manifest = {
    schema: RF_W039_MANIFEST_SCHEMA,
    schemaVersion: 1,
    generatedAt: RF_W039_VERIFIER_GENERATED_AT,
    workItem: RF_W039_VERIFIER_WORK_ITEM,
    issue: RF_W039_VERIFIER_ISSUE,
    status: 'shadow-contract-verified-runtime-blocked',
    exactFileSet: [...RF_W039_VERIFIER_ARTIFACT_NAMES].sort(
      (left, right) => left.localeCompare(right),
    ),
    selfExcluded: MANIFEST_FILE,
    outputsExcludeManifestHash: true,
    files,
    summary: {
      totalGates: liveMatrix.summary.totalGates,
      directGates: liveMatrix.summary.directGateCount,
      heuristicGates: liveMatrix.summary.heuristicGateCount,
      noEvidenceGates: liveMatrix.summary.noEvidenceGateCount,
      unclosedDirectGates: liveMatrix.summary.unclosedDirectGateCount,
      admissionBlockedGates: liveMatrix.summary.admissionBlockedGateCount,
      allowedVisibleGates: 0,
      allowedModelFetches: 0,
      currentWebVisibleGates:
        liveMatrix.currentWebObservation.visibleGateCount,
      portal1StaticRenderablePrimitives:
        liveMatrix.summary.portal1StaticRenderablePrimitiveCount,
      portal1ParticleSlots: liveMatrix.summary.portal1ParticleSlotCount,
      portal1ActiveParticles:
        liveMatrix.summary.portal1ActiveParticleCount,
      e145CrossCheck: liveMatrix.e145CrossCheck.status,
      assertionsPassed: RF_W039_ASSERTION_NAMES.length,
      assertionsFailed: 0,
      residualCount: blockerRegister.blockers.length,
    },
    assertions: RF_W039_ASSERTION_NAMES.map((id) => ({
      id,
      status: 'passed',
    })),
    inputs: {
      e145Evidence: liveMatrix.e145CrossCheck.reference,
      portal1: {
        nifSha256: PORTAL_1_STATIC_ASSET_PINS.nif.sha256,
        textureSha256: PORTAL_1_STATIC_ASSET_PINS.texture.sha256,
        modelId: PORTAL_1_STATIC_ASSET_PINS.modelId,
      },
      directBindingPins: PORTAL_RUNTIME_DIRECT_BINDING_PINS.map(
        (entry) => ({
          gateCode: entry.gateCode,
          tobKey: entry.tobKey,
          rawRecordSha256: entry.rawRecordSha256,
        }),
      ),
      heuristicBindingPins: PORTAL_RUNTIME_HEURISTIC_PINS.map(
        (entry) => ({ ...entry }),
      ),
    },
    deliverables: {
      verifier: RF_W039_SCRIPT_RELATIVE_PATH,
      test: RF_W039_TEST_RELATIVE_PATH,
      qa: RF_W039_QA_RELATIVE_PATH,
      report: RF_W039_REPORT_RELATIVE_PATH,
      runReport: `${RF_W039_OUTPUT_DIRECTORY_RELATIVE}/report.md`,
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: RF_W039_VERIFIER_GENERATED_AT,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingNewline: true,
      markdownLfOnly: true,
      manifestIncludesSelfHash: false,
      exactFileSet: [...RF_W039_VERIFIER_ARTIFACT_NAMES].sort(
        (left, right) => left.localeCompare(right),
      ),
      rejectsMissingEntries: true,
      rejectsExtraEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
      liveRecomputeAfterWrite: true,
    },
    readonlyBoundary: {
      productFilesModified: [],
      frozenBaselineFilesModified: [],
      sharedIndexOrVersionModified: false,
      gitWritePerformed: false,
      githubWritePerformed: false,
    },
    repro: {
      check:
        'node --check scripts/verify-rf-w039-portal-runtime-admission.mjs',
      test:
        'node --test test/rf-w039-portal-runtime-admission.test.js',
      write:
        'node scripts/qa-rf-w039-portal-runtime-admission.mjs --write',
      verify:
        'node scripts/verify-rf-w039-portal-runtime-admission.mjs --verify',
    },
  };
  collectAssertions(
    liveMatrix,
    blockerRegister,
    manifest,
    contentFiles,
  );
  const manifestBuffer = Buffer.from(stableJson(manifest), 'utf8');
  const filesByPath = new Map([
    [MATRIX_FILE, contentFiles.get(MATRIX_FILE)],
    [BLOCKERS_FILE, contentFiles.get(BLOCKERS_FILE)],
    [REPORT_FILE, contentFiles.get(REPORT_FILE)],
    [MANIFEST_FILE, manifestBuffer],
  ]);
  assert.equal(filesByPath.size, RF_W039_VERIFIER_ARTIFACT_NAMES.length);
  assert.equal(
    manifestBuffer.toString('utf8').includes(
      sha256(manifestBuffer),
    ),
    false,
  );
  return {
    matrix: liveMatrix,
    blockerRegister,
    manifest,
    files: filesByPath,
  };
}

function mismatch(code, details = {}) {
  return { code, ...details };
}

function assertSame(mismatches, code, actual, expected, details = {}) {
  if (!isDeepStrictEqual(actual, expected)) {
    mismatches.push(mismatch(code, {
      actual,
      expected,
      ...details,
    }));
  }
}

export function inspectRfW039OutputDirectory(
  directory = RF_W039_OUTPUT_DIRECTORY,
  { allowMissing = false } = {},
) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        exists: false,
        mismatches: [],
        entries: [],
        buffers: new Map(),
      };
    }
    return {
      exists: false,
      mismatches: [
        mismatch(error?.code === 'ENOENT'
          ? 'output-directory-missing'
          : 'output-directory-unreadable', {
          path: directory,
          error: error?.code ?? null,
        }),
      ],
      entries: [],
      buffers: new Map(),
    };
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      mismatches: [
        mismatch('output-directory-is-symlink-or-junction', {
          path: directory,
        }),
      ],
      entries: [],
      buffers: new Map(),
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      mismatches: [mismatch('output-path-is-not-directory', {
        path: directory,
      })],
      entries: [],
      buffers: new Map(),
    };
  }
  const entries = fs.readdirSync(directory, { withFileTypes: true })
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));
  const mismatches = [];
  assertSame(
    mismatches,
    'exact-file-set-mismatch',
    entries,
    [...RF_W039_VERIFIER_ARTIFACT_NAMES].sort(
      (left, right) => left.localeCompare(right),
    ),
  );
  const buffers = new Map();
  for (const name of entries) {
    const entryPath = path.join(directory, name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push(mismatch('non-regular-entry', {
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      }));
      continue;
    }
    buffers.set(name, fs.readFileSync(entryPath));
  }
  return {
    exists: true,
    mismatches,
    entries,
    buffers,
  };
}

export function verifyRfW039OutputDirectory(
  directory = RF_W039_OUTPUT_DIRECTORY,
  { bundle = createRfW039Bundle() } = {},
) {
  const inspected = inspectRfW039OutputDirectory(directory);
  const mismatches = [...inspected.mismatches];
  if (inspected.exists && inspected.entries.length > 0) {
    for (const name of RF_W039_VERIFIER_ARTIFACT_NAMES) {
      const actual = inspected.buffers.get(name);
      const expected = bundle.files.get(name);
      if (!actual) {
        mismatches.push(mismatch('artifact-file-missing', { name }));
        continue;
      }
      if (!expected) {
        mismatches.push(mismatch('bundle-file-missing', { name }));
        continue;
      }
      if (!actual.equals(expected)) {
        mismatches.push(mismatch('artifact-byte-mismatch', {
          name,
          actualSha256: sha256(actual),
          actualBytes: actual.length,
          expectedSha256: sha256(expected),
          expectedBytes: expected.length,
        }));
      }
    }
  }
  let diskManifest = null;
  const manifestBuffer = inspected.buffers.get(MANIFEST_FILE);
  if (manifestBuffer) {
    try {
      diskManifest = JSON.parse(manifestBuffer.toString('utf8'));
      assertSame(
        mismatches,
        'manifest-schema-mismatch',
        diskManifest.schema,
        RF_W039_MANIFEST_SCHEMA,
      );
      assertSame(
        mismatches,
        'manifest-exact-set-mismatch',
        diskManifest.exactFileSet,
        [...RF_W039_VERIFIER_ARTIFACT_NAMES].sort(
          (left, right) => left.localeCompare(right),
        ),
      );
      assertSame(
        mismatches,
        'manifest-self-hash-violation',
        diskManifest.files.some((entry) => entry.path === MANIFEST_FILE),
        false,
      );
      for (const expected of diskManifest.files ?? []) {
        const content = inspected.buffers.get(expected.path);
        if (!content) {
          mismatches.push(mismatch('manifest-listed-file-missing', {
            path: expected.path,
          }));
          continue;
        }
        assertSame(
          mismatches,
          'manifest-listed-file-sha-mismatch',
          sha256(content),
          expected.sha256,
          { path: expected.path },
        );
        assertSame(
          mismatches,
          'manifest-listed-file-bytes-mismatch',
          content.length,
          expected.bytes,
          { path: expected.path },
        );
      }
    } catch (error) {
      mismatches.push(mismatch('manifest-invalid-json', {
        message: error?.message ?? String(error),
      }));
    }
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    inspected,
    bundle,
    manifest: diskManifest,
  };
}

export function writeRfW039Artifacts(
  directory = RF_W039_OUTPUT_DIRECTORY,
  { bundle = createRfW039Bundle() } = {},
) {
  const before = inspectRfW039OutputDirectory(directory, {
    allowMissing: true,
  });
  const blockingBefore = before.mismatches.filter(
    (entry) => !['exact-file-set-mismatch'].includes(entry.code),
  );
  if (blockingBefore.length > 0) {
    throw new Error(JSON.stringify(blockingBefore));
  }
  const unexpectedBefore = before.entries.filter(
    (entry) => !RF_W039_VERIFIER_ARTIFACT_NAMES.includes(entry),
  );
  if (unexpectedBefore.length > 0) {
    throw new Error(
      `输出目录包含未知条目：${unexpectedBefore.join(', ')}`,
    );
  }
  if (!before.exists) {
    fs.mkdirSync(directory, { recursive: true });
  }
  for (const name of RF_W039_VERIFIER_ARTIFACT_NAMES) {
    const content = bundle.files.get(name);
    if (!content) throw new Error(`bundle missing ${name}`);
    fs.writeFileSync(path.join(directory, name), content);
  }
  const readback = verifyRfW039OutputDirectory(directory, { bundle });
  if (readback.status !== 'verified') {
    throw new Error(JSON.stringify(readback.mismatches));
  }
  return readback;
}

export function verifyRfW039RepositoryEvidence() {
  const bundle = createRfW039Bundle();
  const second = createRfW039Bundle({
    matrix: structuredClone(bundle.matrix),
  });
  const mismatches = [];
  for (const name of RF_W039_VERIFIER_ARTIFACT_NAMES) {
    if (!bundle.files.get(name).equals(second.files.get(name))) {
      mismatches.push(mismatch('deterministic-double-build-mismatch', {
        name,
      }));
    }
  }
  return {
    bundle,
    mismatches,
  };
}

export function parseRfW039VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w039-portal-runtime-admission.mjs [--verify|--help]',
    '',
    '  --verify  只读复算 36 门 admission、E145 对账与 4 文件 exact-set',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify；任何额外文件、目录、符号链接/junction、缺失或篡改均 fail-closed。',
    '',
  ].join('\n');
}

export function runRfW039VerifierCli(
  argv = process.argv.slice(2),
  directory = RF_W039_OUTPUT_DIRECTORY,
) {
  let options;
  try {
    options = parseRfW039VerifierArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return { exitCode: 0, stdout: helpText(), stderr: '' };
  }
  try {
    const repository = verifyRfW039RepositoryEvidence();
    const readback = verifyRfW039OutputDirectory(directory, {
      bundle: repository.bundle,
    });
    const mismatches = [
      ...repository.mismatches,
      ...readback.mismatches,
    ];
    if (mismatches.length > 0) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[verify-rf-w039-portal-runtime-admission] verify-failed',
          `mismatches=${mismatches.length}`,
          `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
          JSON.stringify(mismatches),
          '',
        ].join('\n'),
      };
    }
    const manifestBuffer = readback.inspected.buffers.get(MANIFEST_FILE);
    return {
      exitCode: 0,
      stdout: [
        '[verify-rf-w039-portal-runtime-admission] readback-match',
        `exactFiles=${RF_W039_VERIFIER_ARTIFACT_NAMES.length}`,
        'mismatches=0',
        `assertions=${RF_W039_ASSERTION_NAMES.length}/${RF_W039_ASSERTION_NAMES.length}`,
        `gates=${repository.bundle.matrix.summary.totalGates}(direct=${repository.bundle.matrix.summary.directGateCount},heuristic=${repository.bundle.matrix.summary.heuristicGateCount},noEvidence=${repository.bundle.matrix.summary.noEvidenceGateCount},unclosed=${repository.bundle.matrix.summary.unclosedDirectGateCount})`,
        `visible=${repository.bundle.matrix.currentWebObservation.visibleGateCount}`,
        `portal1=primitives:${repository.bundle.matrix.summary.portal1StaticRenderablePrimitiveCount},particles:${repository.bundle.matrix.summary.portal1ActiveParticleCount}/${repository.bundle.matrix.summary.portal1ParticleSlotCount}`,
        `e145=${repository.bundle.matrix.e145CrossCheck.status}`,
        `manifest.sha256=${sha256(manifestBuffer)}`,
        '',
      ].join('\n'),
      stderr: '',
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[verify-rf-w039-portal-runtime-admission] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW039VerifierCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}

