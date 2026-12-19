#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  RF_W041_ACTIVE_ZONE_IDS,
  RF_W041_CONTRACT_SCHEMA,
  RF_W041_FROZEN_INPUTS,
  RF_W041_GAME_APP_EVIDENCE_TIME_SNAPSHOT,
  RF_W041_GENERATED_AT,
  RF_W041_ISSUE,
  RF_W041_ISSUE_NUMBER,
  RF_W041_RESIDUAL_REGISTER_SCHEMA,
  RF_W041_RESIDUAL_SPECS,
  RF_W041_ROUND,
  RF_W041_SOURCE_FIXTURE_DIRECTORY,
  RF_W041_SOURCE_FIXTURE_IDENTIFIER,
  RF_W041_SOURCE_OBSERVATION_BINDING,
  RF_W041_WORK_ITEM,
  RF_W041_WORK_RECORD,
  RF_W041_WORK_RECORD_PATH,
  assertRfW041ContractInvariants,
  assertRfW041ResidualRegisterInvariants,
  buildRfW041Contract,
  buildRfW041ResidualRegister,
  inspectRfW041SourceDrift as inspectRfW041SourceDriftFromFixture,
  loadRfW041FrozenInputs,
  stableJson,
} from '../src/rf-w041-map-evidence-alignment-contract.js';

export const RF_W041_VERIFIER_SCHEMA =
  'gayax-rf-w041-map-evidence-alignment-verifier-v1';
export const RF_W041_MANIFEST_SCHEMA =
  'gayax-rf-w041-map-evidence-alignment-manifest-v1';
export const RF_W041_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'alignment-contract.json',
  'manifest.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W041_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w041-map-evidence-alignment';
export const RF_W041_MODULE_RELATIVE_PATH =
  'gayax-web/src/rf-w041-map-evidence-alignment-contract.js';
export const RF_W041_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-rf-w041-map-evidence-alignment.mjs';
export const RF_W041_TEST_RELATIVE_PATH =
  'gayax-web/test/rf-w041-map-evidence-alignment.test.js';
export const RF_W041_QA_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w041-map-evidence-alignment.mjs';
export const RF_W041_SOURCE_FIXTURE_RELATIVE_PATH =
  RF_W041_SOURCE_FIXTURE_DIRECTORY;
export const RF_W041B_ROUND_REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-125-RF-W041B-历史工作区快照与源码漂移解耦.md';

export const RF_W041_ASSERTION_NAMES = Object.freeze([
  'contract-schema-shadow-boundary-and-work-record',
  'active17-alias-shadow-and-canonical-nine',
  'frozen-inputs-37-game-files-and-7-workspace-sources',
  'terrain-present-13-and-missing-4',
  'missing-fallback-zero-vs-authoritative-410-zero',
  'e147-height-only-recovery-220-320-not-promoted',
  'client-terrain-package-absent-from-11-interiors',
  'w036-historical-null-rows-preserved',
  'e148-mapping-12873-and-candidates-4558',
  'e148-collision-5426-5115-311-candidate-scope',
  'bridge-52-candidates-25-assets-labels-null',
  'presentation-transform-11-routes-not-authoritative',
  'canonical-resource-totals-nine-scenes',
  'rotation-eight-fixtures-and-512-periodicity',
  'ground-offset-four-fixtures',
  'original-loader-176-direct-calls-zero-terrain',
  'workspace-sources-seven-live-pinned-plus-one-snapshot',
  'runtime-correction-relocation-collision-all-open',
  'residual-register-twelve-open',
  'residual-prior-families-30-entries',
  'manifest-self-exclusion-and-order',
  'manifest-content-hashes-and-lines',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W041_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w041-map-evidence-alignment',
);

const CONTRACT_FILE = 'alignment-contract.json';
const MANIFEST_FILE = 'manifest.json';
const REPORT_FILE = 'report.md';
const RESIDUAL_FILE = 'residual-register.json';
const CONTENT_FILES = Object.freeze([
  CONTRACT_FILE,
  REPORT_FILE,
  RESIDUAL_FILE,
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

function fileIdentity(name, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: name,
    bytes: buffer.length,
    lines: text.includes('\u0000') ? null : countLines(buffer),
    sha256: sha256(buffer),
  };
}

function normalizeRelative(filePath) {
  return filePath.replaceAll('\\', '/');
}

function expectedArtifactSet() {
  return [...RF_W041_VERIFIER_ARTIFACT_NAMES].sort(
    (left, right) => left.localeCompare(right),
  );
}

function expectedContentSet() {
  return [...CONTENT_FILES].sort(
    (left, right) => left.localeCompare(right),
  );
}

export function inspectRfW041WorkRecord({
  filePath = path.join(repoRoot, RF_W041_WORK_RECORD_PATH),
} = {}) {
  const mismatches = [];
  let stat;
  try {
    stat = fs.lstatSync(filePath);
  } catch (error) {
    return {
      exists: false,
      identity: null,
      mismatches: [
        mismatch(
          error?.code === 'ENOENT'
            ? 'work-record-missing'
            : 'work-record-unreadable',
          {
            path: normalizeRelative(filePath),
            error: error?.code ?? null,
          },
        ),
      ],
    };
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    return {
      exists: true,
      identity: null,
      mismatches: [
        mismatch('work-record-not-regular-file', {
          path: normalizeRelative(filePath),
          symbolicLink: stat.isSymbolicLink(),
          directory: stat.isDirectory(),
          regularFile: stat.isFile(),
        }),
      ],
    };
  }
  const buffer = fs.readFileSync(filePath);
  const text = buffer.toString('utf8');
  const checks = {
    frontmatterWorkItem: /^workItem:\s*RF-W041\s*$/m.test(text),
    frontmatterIssue: /^issue:\s*124\s*$/m.test(text),
    frontmatterRound: /^round:\s*123\s*$/m.test(text),
    originalLocator: text.includes('## 原版定位'),
    implementationRequirement: text.includes('## 实现要求'),
    failingAssertion: text.includes('## 失败断言'),
    minimalImplementation: text.includes('## 最小实现'),
    productIntegrationFalse:
      /^productIntegrationApplied:\s*false\s*$/m.test(text),
    runtimeExecutionFalse:
      /^runtimeExecutionClaim:\s*false\s*$/m.test(text),
    originalParityFalse:
      /^originalParityClaim:\s*false\s*$/m.test(text),
  };
  for (const [key, passed] of Object.entries(checks)) {
    if (!passed) {
      mismatches.push(mismatch('work-record-field-mismatch', {
        field: key,
      }));
    }
  }
  const identity = {
    logicalPath: normalizeRelative(
      path.relative(repoRoot, filePath),
    ),
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
    checks,
  };
  return {
    exists: true,
    identity,
    mismatches,
    text,
  };
}

function renderReportMarkdown(contract, residualRegister) {
  const rows = contract.crossEvidence.activeZoneMatrix;
  const bridge = contract.bridgeAlignment;
  const transform = contract.transformAlignment;
  const inputs = contract.inputs;
  const evidenceTimeObservation =
    transform.shippedPolicy.workspaceSources
      .evidenceTimeObservations[0];
  const lines = [
    '# RF-W041 地图证据对齐与失败闭合合同',
    '',
    `- Work item：\`${contract.workItem}\`；Issue：\`${contract.issue}\`；Round：\`${contract.round}\`；日期：\`${contract.date}\`。`,
    `- 状态：\`${contract.status}\`；shadowOnly=\`${contract.shadowOnly}\`；runtimeExecutionClaim=\`${contract.runtimeExecutionClaim}\`；originalParityClaim=\`${contract.originalParityClaim}\`。`,
    `- 冻结输入：\`${inputs.exactFileCount}\` 个 exact-set 文件、\`${inputs.aggregateBytes}\` B，聚合 SHA-256 \`${inputs.aggregateManifestSha256}\`；\`${inputs.workspaceSourceCount}\` 个历史 workspace source 从不可变 fixture 字节读取，原 W041 pins 保持不变，当前工作树不参与历史合同。`,
    `- 历史源码 fixture：\`${inputs.sourceObservation.fixtureDirectory}/\`，\`${inputs.sourceObservation.exactFileCount}\` 个 exact-set 文件（7 完整源码 + \`snapshot-index.json\`），源码合计 \`${inputs.sourceObservation.totalSourceBytes}\` B；index ${inputs.sourceObservation.snapshotIndexPin.bytes} B / ${inputs.sourceObservation.snapshotIndexPin.lines} 行 / SHA-256 \`${inputs.sourceObservation.snapshotIndexPin.sha256}\`。`,
    `- 证据时间点 observation：\`${evidenceTimeObservation.logicalPath}\`，bytes=\`${evidenceTimeObservation.evidenceTimeBytes}\`，SHA-256=\`${evidenceTimeObservation.evidenceTimeSha256}\`，anchor=\`${evidenceTimeObservation.anchor}\`；\`excludedFromFrozenInputs=true\`，避免与后续产品接线形成冻结级联。`,
    '- 默认 verifier/QA 只回读历史 fixture 与既有证据，不读取当前 7 个产品源；当前源码仅由独立只读 `--source-drift` 诊断，漂移不改变默认历史退出码。',
    '- 本切片只读对齐 E144/E147/E148/RF-W036/RF-W038；未修改产品运行时、碰撞、资产、地形、数据库、共享索引、版本、Git 或既有证据。',
    '',
    '## Active17 与失败闭合',
    '',
    `- Active17 共 ${rows.length} 区：6 个 outdoor + 11 个 interior；canonical scene ${contract.activeSet.canonicalInteriorSceneCount} 个；别名 ${Object.entries(contract.activeSet.aliasMap).map(([from, to]) => `\`${from}→${to}\``).join('、')}；shadow \`420\` 不进入 Active17。`,
    `- 地形可用 ${contract.summary.presentTerrainZoneCount} 区、缺失 ${contract.summary.missingTerrainZoneCount} 区；E147 对 \`220/320\` 仅 height-only 可恢复，tinfo/Web metadata 均缺失，未提升为 terrainAvailable。`,
    `- \`120/220/320/520\` 的 ground=0 是 \`terrain-unavailable\` fail-closed 回退；Zone \`410\` 的 ground=0 是 \`terrainAvailable=true / returnCode=2 / usedCode2=true / appliedBaseHeightWorld=0\` 权威零。`,
    '',
    '| Zone | 类别 | Canonical | W038 available | 零来源 | 历史 null |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows.map((row) => (
      `| ${row.zoneId} | ${row.category} | ${row.canonicalSceneId ?? '—'} | ${row.terrain.available} | \`${row.terrain.zeroClassification}\` | ${row.w036Historical.counts === null} |`
    )),
    '',
    '## 映射、桥与碰撞候选',
    '',
    `- E148 映射 \`${contract.summary.e148MappingRowCount}\` 行；mismatch 候选 \`${contract.summary.e148MismatchCandidateCount}\`，其中 terrain-anchored \`${contract.summary.e148TerrainAnchoredCount}\`、source-elevation \`${contract.summary.e148SourceElevationCount}\`；terrain delta \`${contract.summary.e148TerrainDeltaCount}\`。`,
    `- 桥：\`52\` candidate / \`25\` asset 仅为 name-rule candidate；\`deck/pier/approachSlab\` 全为 \`null\`，semanticBridgeCount=\`null\`。E147 \`42\` 个 \`brg\` 短 token 不提升为语义桥。`,
    `- 碰撞：\`${contract.summary.e148BridgeClassifiedShapeCount}\` classified = \`${contract.summary.e148BridgeUsableShapeCount}\` usable + \`${contract.summary.e148BridgeSkippedShapeCount}\` skipped；\`m_ePropagate=2\` 与 usable 几何不构成 authoritative blocking。`,
    '',
    '## 变换与运行态边界',
    '',
    `- 展示变换：11 条 interior route 对齐 9 个 canonical scene，\`presentationOnly=true\`、\`scale=0.05\`、\`axisSigns=[1,1,-1]\`、\`authoritativeCollision=false\`；E148 原版 loader 16 spans/176 direct calls，0 个直接目标 \`0x00581850\`。`,
    `- 公式夹具：rotation \`8\` 项 + \`${transform.rotation.lowBytePeriodicity.checkedFlagCount}\` 个低字节周期等价检查；groundOffset \`4\` 项；均与冻结 E148 值复算一致。`,
    `- 运行态：runtimeCorrectionApproved=\`false\`、runtimeCorrectionApplied=\`false\`、assetRelocationApplied=\`0\`、authoritativeCollisionApplied=\`false\`、bridgeSemanticLabelsInferred=\`false\`。`,
    '',
    '## 具名残余',
    '',
    '| ID | Code | 说明 |',
    '| --- | --- | --- |',
    ...residualRegister.residuals.map((entry) => (
      `| ${entry.id} | \`${entry.code}\` | ${entry.summary} |`
    )),
    '',
    `- 本切片 ${residualRegister.summary.residualCount} 项全部 open；既有残余族 E144(8) / E147(4) / E148(5) / RF-W036(8) / RF-W038(5) 保留。`,
    '',
    '## 复验',
    '',
    '```powershell',
    'node --check src/rf-w041-map-evidence-alignment-contract.js',
    'node --check scripts/verify-rf-w041-map-evidence-alignment.mjs',
    'node --check scripts/qa-rf-w041-map-evidence-alignment.mjs',
    'node --test test/rf-w041-map-evidence-alignment.test.js',
    'node scripts/qa-rf-w041-map-evidence-alignment.mjs --write',
    'node scripts/verify-rf-w041-map-evidence-alignment.mjs --verify',
    'node scripts/verify-rf-w041-map-evidence-alignment.mjs --source-drift',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

function collectAssertions({
  contract,
  residualRegister,
  manifest,
  contentFiles,
  workRecord,
}) {
  assert.equal(contract.schema, RF_W041_CONTRACT_SCHEMA);
  assert.equal(contract.workItem, RF_W041_WORK_ITEM);
  assert.equal(contract.issue, RF_W041_ISSUE);
  assert.equal(contract.issueNumber, RF_W041_ISSUE_NUMBER);
  assert.equal(contract.round, RF_W041_ROUND);
  assert.equal(contract.shadowOnly, true);
  assert.equal(contract.productIntegrationApplied, false);
  assert.equal(contract.runtimeExecutionClaim, false);
  assert.equal(contract.originalParityClaim, false);
  assert.deepEqual(contract.workRecord, {
    logicalPath: RF_W041_WORK_RECORD_PATH,
    ...RF_W041_WORK_RECORD,
  });
  assert.equal(workRecord.mismatches.length, 0);
  assert.deepEqual(contract.activeSet.activeZoneIds, [
    ...RF_W041_ACTIVE_ZONE_IDS,
  ]);
  assert.equal(contract.activeSet.activeZoneIds.includes('420'), false);
  assert.deepEqual(contract.activeSet.aliasMap, {
    122: '222',
    322: '222',
  });
  assert.equal(contract.summary.canonicalInteriorSceneCount, 9);
  assert.equal(contract.inputs.exactFileCount, 37);
  assert.deepEqual(
    contract.inputs.groups.map((group) => (
      `${group.id}:${group.exactFileSet.length}`
    )),
    [
      'E144:6',
      'E147:6',
      'E148:6',
      'RF-W036:9',
      'RF-W038:10',
    ],
  );
  assert.equal(contract.inputs.workspaceSourceCount, 7);
  assert.deepEqual(
    contract.inputs.sourceObservation,
    RF_W041_SOURCE_OBSERVATION_BINDING,
  );
  assert.equal(contract.summary.presentTerrainZoneCount, 13);
  assert.equal(contract.summary.missingTerrainZoneCount, 4);
  const zoneById = new Map(
    contract.crossEvidence.activeZoneMatrix.map((row) => [
      row.zoneId,
      row,
    ]),
  );
  for (const zoneId of ['120', '220', '320', '520']) {
    const row = zoneById.get(zoneId);
    assert.equal(row.terrain.available, false);
    assert.equal(row.w038.server.returnCode, null);
    assert.equal(row.w038.server.usedCode2, false);
    assert.equal(row.w038.server.appliedToMovement, false);
    assert.equal(row.w038.server.appliedBaseHeightWorld, null);
    assert.equal(row.w038.server.ground, 0);
    assert.equal(
      row.terrain.zeroClassification,
      'missing-terrain-failure-fallback-zero',
    );
  }
  for (const zoneId of ['220', '320']) {
    const row = zoneById.get(zoneId);
    assert.equal(row.e147.vmdkHeightRecoverable, true);
    assert.equal(row.e147.vmdkTinfoPresent, false);
    assert.equal(row.e147.webTerrainMetadataPresent, false);
    assert.equal(row.e147.mutationAllowed, false);
    assert.equal(row.alignment.e147RecoverableHeightNotPromoted, true);
  }
  const zone410 = zoneById.get('410');
  assert.deepEqual(
    {
      available: zone410.terrain.available,
      returnCode: zone410.w038.server.returnCode,
      usedCode2: zone410.w038.server.usedCode2,
      appliedBaseHeightWorld:
        zone410.w038.server.appliedBaseHeightWorld,
      ground: zone410.w038.server.ground,
      zeroClassification: zone410.terrain.zeroClassification,
    },
    {
      available: true,
      returnCode: 2,
      usedCode2: true,
      appliedBaseHeightWorld: 0,
      ground: 0,
      zeroClassification: 'authoritative-terrain-zero',
    },
  );
  assert.equal(contract.summary.e147ActiveInteriorClientTerrainPackageCount, 0);
  assert.deepEqual(
    contract.crossEvidence.w036HistoricalNullProvenance
      .historicalNullZoneIds,
    contract.activeSet.interiorZoneIds,
  );
  for (const zoneId of contract.activeSet.interiorZoneIds) {
    assert.equal(zoneById.get(zoneId).w036Historical.counts, null);
    assert.equal(zoneById.get(zoneId).alignment.w036HistoricalNullPreserved, true);
  }
  assert.equal(contract.summary.e148MappingRowCount, 12_873);
  assert.equal(contract.summary.e148MismatchCandidateCount, 4_558);
  assert.equal(contract.summary.e148TerrainAnchoredCount, 3_675);
  assert.equal(contract.summary.e148SourceElevationCount, 883);
  assert.deepEqual(
    {
      classified: contract.summary.e148BridgeClassifiedShapeCount,
      usable: contract.summary.e148BridgeUsableShapeCount,
      skipped: contract.summary.e148BridgeSkippedShapeCount,
      blocking: bridgeBlocking(contract),
    },
    {
      classified: 5_426,
      usable: 5_115,
      skipped: 311,
      blocking: false,
    },
  );
  assert.equal(contract.bridgeAlignment.candidateCount, 52);
  assert.equal(contract.bridgeAlignment.uniqueAssetCount, 25);
  assert.deepEqual(contract.bridgeAlignment.semanticLabels, {
    deck: null,
    pier: null,
    approachSlab: null,
    status: 'open-not-inferred-from-name-or-ancestor-tokens',
  });
  assert.equal(contract.bridgeAlignment.semanticBridgeCount, null);
  assert.equal(
    contract.bridgeAlignment.candidateCountPromotedToSemanticCount,
    false,
  );
  assert.equal(
    contract.bridgeAlignment.w036BridgeCategory.mappedRecords,
    52,
  );
  assert.equal(contract.bridgeAlignment.bridgeW036Boundary.semanticBridgeCount, null);
  assert.equal(contract.transformAlignment.presentation.allMatched, true);
  assert.equal(
    contract.transformAlignment.presentation.canonicalSceneComparisonCount,
    9,
  );
  assert.equal(contract.transformAlignment.presentation.commonPolicy.presentationOnly, true);
  assert.equal(contract.transformAlignment.presentation.commonPolicy.authoritativeCollision, false);
  assert.equal(contract.transformAlignment.canonicalResources.totals.primitiveCount, 12_000);
  assert.equal(contract.transformAlignment.canonicalResources.totals.vertexCount, 1_048_758);
  assert.equal(contract.transformAlignment.canonicalResources.totals.triangleCount, 727_206);
  assert.equal(contract.transformAlignment.rotation.fixtureCount, 8);
  assert.equal(
    contract.transformAlignment.rotation.lowBytePeriodicity
      .checkedFlagCount,
    512,
  );
  assert.equal(contract.transformAlignment.groundOffset.fixtureCount, 4);
  assert.equal(
    contract.transformAlignment.originalLoaderBoundary.directCallScan
      .totalDirectCallCount,
    176,
  );
  assert.equal(
    contract.transformAlignment.originalLoaderBoundary.directCallScan
      .terrainSamplerDirectCallCount,
    0,
  );
  assert.equal(
    contract.transformAlignment.shippedPolicy.workspaceSources.sourceCount,
    7,
  );
  assert.deepEqual(
    contract.transformAlignment.shippedPolicy.workspaceSources
      .evidenceTimeObservations,
    [RF_W041_GAME_APP_EVIDENCE_TIME_SNAPSHOT],
  );
  const runtime = contract.runtimeBoundary;
  assert.deepEqual(
    {
      correctionApproved: runtime.runtimeCorrectionApproved,
      correctionApplied: runtime.runtimeCorrectionApplied,
      relocationApproved: runtime.assetRelocationApproved,
      relocationApplied: runtime.assetRelocationApplied,
      placementChanged: runtime.defaultPlacementPolicyChanged,
      collisionApplied: runtime.authoritativeCollisionApplied,
      bridgeInferred: runtime.bridgeSemanticLabelsInferred,
      tinfoMutation: runtime.terrainTinfoMutationApplied,
      relocationPolicy: runtime.terrainRelocationApproved,
    },
    {
      correctionApproved: false,
      correctionApplied: false,
      relocationApproved: false,
      relocationApplied: 0,
      placementChanged: false,
      collisionApplied: false,
      bridgeInferred: false,
      tinfoMutation: false,
      relocationPolicy: false,
    },
  );
  assert.equal(residualRegister.residuals.length, 12);
  assert.deepEqual(
    residualRegister.residuals.map((entry) => entry.id),
    RF_W041_RESIDUAL_SPECS.map((entry) => entry.id),
  );
  assert.equal(
    residualRegister.residuals.every((entry) => entry.status === 'open'),
    true,
  );
  assert.equal(
    residualRegister.priorResidualFamilies.reduce(
      (total, family) => total + family.residuals.length,
      0,
    ),
    30,
  );
  assert.deepEqual(
    [...manifest.exactFileSet],
    expectedArtifactSet(),
  );
  assert.equal(
    manifest.files.some((entry) => entry.path === MANIFEST_FILE),
    false,
  );
  for (const entry of manifest.files) {
    const buffer = contentFiles.get(entry.path);
    assert.ok(buffer);
    assert.equal(buffer.length, entry.bytes);
    assert.equal(sha256(buffer), entry.sha256);
    assert.ok(entry.lines > 0);
  }
  return true;
}

function bridgeBlocking(contract) {
  return contract.bridgeAlignment.collisionCandidateScope
    .authoritativeBlockingApplied;
}

function buildManifest({
  contract,
  residualRegister,
  contentFiles,
  workRecord,
}) {
  const files = expectedContentSet().map((name) => (
    fileIdentity(name, contentFiles.get(name))
  ));
  return {
    schema: RF_W041_MANIFEST_SCHEMA,
    schemaVersion: 1,
    generatedAt: RF_W041_GENERATED_AT,
    date: contract.date,
    workItem: RF_W041_WORK_ITEM,
    issue: RF_W041_ISSUE,
    issueNumber: RF_W041_ISSUE_NUMBER,
    round: RF_W041_ROUND,
    status: contract.status,
    runtimeExecutionClaim: false,
    originalParityClaim: false,
    exactFileSet: expectedArtifactSet(),
    selfExcluded: MANIFEST_FILE,
    outputsExcludeManifestHash: true,
    files,
    summary: {
      ...contract.summary,
      assertionsPassed: RF_W041_ASSERTION_NAMES.length,
      assertionsFailed: 0,
      residualCount: residualRegister.residuals.length,
      priorResidualFamilyCount: residualRegister.priorResidualFamilies.length,
      priorResidualEntryCount:
        residualRegister.priorResidualFamilies.reduce(
          (total, family) => total + family.residuals.length,
          0,
        ),
      exactInputFileCount: contract.inputs.exactFileCount,
      workspaceSourceCount: contract.inputs.workspaceSourceCount,
      sourceFixtureFileCount:
        contract.inputs.sourceObservation.exactFileCount,
      sourceFixtureBytes:
        contract.inputs.sourceObservation.totalSourceBytes,
      sourceFixtureIndexSha256:
        contract.inputs.sourceObservation.snapshotIndexPin.sha256,
    },
    assertions: RF_W041_ASSERTION_NAMES.map((id) => ({
      id,
      status: 'passed',
    })),
    inputs: contract.inputs,
    workRecordDocument: workRecord.identity,
    deliverables: {
      module: RF_W041_MODULE_RELATIVE_PATH,
      verifier: RF_W041_SCRIPT_RELATIVE_PATH,
      test: RF_W041_TEST_RELATIVE_PATH,
      qa: RF_W041_QA_RELATIVE_PATH,
      report: RF_W041_WORK_RECORD_PATH,
      roundReport: RF_W041B_ROUND_REPORT_RELATIVE_PATH,
      runReport: `${RF_W041_OUTPUT_DIRECTORY_RELATIVE}/report.md`,
      sourceFixture: RF_W041_SOURCE_FIXTURE_RELATIVE_PATH,
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: RF_W041_GENERATED_AT,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingNewline: true,
      markdownLfOnly: true,
      manifestIncludesSelfHash: false,
      exactFileSet: expectedArtifactSet(),
      rejectsMissingEntries: true,
      rejectsExtraEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
      liveRecomputeAfterWrite: true,
      verifiesWorkRecordMetadataAndFourRequiredSections: true,
      independentBundleReassembly: true,
      historicalWorkspaceSourcesFromImmutableFixture: true,
      currentWorkingTreeUsedForHistoricalReadback: false,
      currentSourceDiagnosticMode: '--source-drift',
      sourceDriftParticipatesInDefaultExitCode: false,
    },
    readonlyBoundary: {
      productFilesModified: [],
      productSourceFilesModified: [],
      frozenInputFilesModified: [],
      sourceFixtureModified: false,
      priorEvidenceFilesModified: [],
      sharedIndexOrVersionModified: false,
      databaseWritePerformed: false,
      gitWritePerformed: false,
      githubWritePerformed: false,
    },
    repro: {
      moduleCheck:
        'node --check src/rf-w041-map-evidence-alignment-contract.js',
      verifierCheck:
        'node --check scripts/verify-rf-w041-map-evidence-alignment.mjs',
      qaCheck:
        'node --check scripts/qa-rf-w041-map-evidence-alignment.mjs',
      test:
        'node --test test/rf-w041-map-evidence-alignment.test.js',
      write:
        'node scripts/qa-rf-w041-map-evidence-alignment.mjs --write',
      verify:
        'node scripts/verify-rf-w041-map-evidence-alignment.mjs --verify',
      sourceDrift:
        'node scripts/verify-rf-w041-map-evidence-alignment.mjs --source-drift',
    },
  };
}

export function verifyRfW041BundleIntegrity(bundle) {
  const mismatches = [];
  const parseJsonFile = (name) => {
    const buffer = bundle.files.get(name);
    if (!buffer) {
      mismatches.push(mismatch('bundle-file-missing', { name }));
      return null;
    }
    try {
      return JSON.parse(buffer.toString('utf8'));
    } catch (error) {
      mismatches.push(mismatch('bundle-json-invalid', {
        name,
        message: error?.message ?? String(error),
      }));
      return null;
    }
  };
  const parsedContract = parseJsonFile(CONTRACT_FILE);
  const parsedResiduals = parseJsonFile(RESIDUAL_FILE);
  if (!parsedContract || !parsedResiduals) {
    return {
      status: 'failed',
      mismatches,
      reassembled: null,
    };
  }
  try {
    assertRfW041ContractInvariants(parsedContract);
    assertRfW041ResidualRegisterInvariants(parsedResiduals);
  } catch (error) {
    mismatches.push(mismatch('bundle-contract-invariant-failed', {
      message: error?.message ?? String(error),
    }));
  }
  if (mismatches.length > 0) {
    return {
      status: 'failed',
      mismatches,
      reassembled: null,
    };
  }
  const reassembledReport = Buffer.from(
    renderReportMarkdown(parsedContract, parsedResiduals),
    'utf8',
  );
  const reassembledFiles = new Map([
    [
      CONTRACT_FILE,
      Buffer.from(stableJson(parsedContract), 'utf8'),
    ],
    [REPORT_FILE, reassembledReport],
    [
      RESIDUAL_FILE,
      Buffer.from(stableJson(parsedResiduals), 'utf8'),
    ],
  ]);
  for (const name of CONTENT_FILES) {
    const actual = bundle.files.get(name);
    const expected = reassembledFiles.get(name);
    if (!actual || !expected || !actual.equals(expected)) {
      mismatches.push(mismatch('bundle-independent-reassembly-mismatch', {
        name,
        actualSha256: actual ? sha256(actual) : null,
        expectedSha256: expected ? sha256(expected) : null,
      }));
    }
  }
  const workRecord = bundle.workRecord
    ?? inspectRfW041WorkRecord();
  const reassembledManifest = buildManifest({
    contract: parsedContract,
    residualRegister: parsedResiduals,
    contentFiles: reassembledFiles,
    workRecord,
  });
  const manifestBuffer = bundle.files.get(MANIFEST_FILE);
  const expectedManifestBuffer = Buffer.from(
    stableJson(reassembledManifest),
    'utf8',
  );
  if (!manifestBuffer || !manifestBuffer.equals(expectedManifestBuffer)) {
    mismatches.push(mismatch('bundle-manifest-reassembly-mismatch', {
      actualSha256: manifestBuffer ? sha256(manifestBuffer) : null,
      expectedSha256: sha256(expectedManifestBuffer),
    }));
  }
  if (
    manifestBuffer
    && manifestBuffer.toString('utf8').includes(sha256(manifestBuffer))
  ) {
    mismatches.push(mismatch('manifest-self-hash-violation'));
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    reassembled: {
      files: new Map([
        ...reassembledFiles,
        [MANIFEST_FILE, expectedManifestBuffer],
      ]),
      manifest: reassembledManifest,
    },
  };
}

export function createRfW041Bundle({
  frozenInputs = null,
  sourceFixtureRoot = undefined,
  contract = null,
  residualRegister = null,
  workRecord = null,
} = {}) {
  const liveFrozenInputs = frozenInputs ?? loadRfW041FrozenInputs(
    sourceFixtureRoot === undefined
      ? {}
      : { sourceFixtureRoot },
  );
  const liveWorkRecord = workRecord ?? inspectRfW041WorkRecord();
  if (liveWorkRecord.mismatches.length > 0) {
    throw new Error(JSON.stringify(liveWorkRecord.mismatches));
  }
  const liveContract = contract ?? buildRfW041Contract({
    frozenInputs: liveFrozenInputs,
  });
  assertRfW041ContractInvariants(liveContract);
  const liveResiduals = residualRegister
    ?? buildRfW041ResidualRegister({
      frozenInputs: liveFrozenInputs,
      contract: liveContract,
    });
  assertRfW041ResidualRegisterInvariants(liveResiduals);
  const contentFiles = new Map([
    [
      CONTRACT_FILE,
      Buffer.from(stableJson(liveContract), 'utf8'),
    ],
    [
      REPORT_FILE,
      Buffer.from(
        renderReportMarkdown(liveContract, liveResiduals),
        'utf8',
      ),
    ],
    [
      RESIDUAL_FILE,
      Buffer.from(stableJson(liveResiduals), 'utf8'),
    ],
  ]);
  const manifest = buildManifest({
    contract: liveContract,
    residualRegister: liveResiduals,
    contentFiles,
    workRecord: liveWorkRecord,
  });
  collectAssertions({
    contract: liveContract,
    residualRegister: liveResiduals,
    manifest,
    contentFiles,
    workRecord: liveWorkRecord,
  });
  const files = new Map([
    ...contentFiles,
    [MANIFEST_FILE, Buffer.from(stableJson(manifest), 'utf8')],
  ]);
  assert.equal(files.size, RF_W041_VERIFIER_ARTIFACT_NAMES.length);
  const bundle = {
    contract: liveContract,
    residualRegister: liveResiduals,
    manifest,
    files,
    workRecord: liveWorkRecord,
  };
  const integrity = verifyRfW041BundleIntegrity(bundle);
  if (integrity.status !== 'verified') {
    throw new Error(JSON.stringify(integrity.mismatches));
  }
  return bundle;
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

export function inspectRfW041OutputDirectory(
  directory = RF_W041_OUTPUT_DIRECTORY,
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
        mismatch(
          error?.code === 'ENOENT'
            ? 'output-directory-missing'
            : 'output-directory-unreadable',
          {
            path: directory,
            error: error?.code ?? null,
          },
        ),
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
      mismatches: [
        mismatch('output-path-is-not-directory', {
          path: directory,
        }),
      ],
      entries: [],
      buffers: new Map(),
    };
  }
  const entries = fs.readdirSync(directory, {
    withFileTypes: true,
  }).map((entry) => entry.name).sort((left, right) => (
    left.localeCompare(right)
  ));
  const mismatches = [];
  assertSame(
    mismatches,
    'exact-file-set-mismatch',
    entries,
    expectedArtifactSet(),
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

export function verifyRfW041OutputDirectory(
  directory = RF_W041_OUTPUT_DIRECTORY,
  { bundle = createRfW041Bundle() } = {},
) {
  const inspected = inspectRfW041OutputDirectory(directory);
  const mismatches = [...inspected.mismatches];
  const integrity = verifyRfW041BundleIntegrity(bundle);
  mismatches.push(...integrity.mismatches);
  if (inspected.exists && inspected.entries.length > 0) {
    for (const name of RF_W041_VERIFIER_ARTIFACT_NAMES) {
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
        RF_W041_MANIFEST_SCHEMA,
      );
      assertSame(
        mismatches,
        'manifest-exact-set-mismatch',
        diskManifest.exactFileSet,
        expectedArtifactSet(),
      );
      assertSame(
        mismatches,
        'manifest-self-hash-violation',
        diskManifest.files.some((entry) => (
          entry.path === MANIFEST_FILE
        )),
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
        assertSame(
          mismatches,
          'manifest-listed-file-lines-mismatch',
          countLines(content),
          expected.lines,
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

export function writeRfW041Artifacts(
  directory = RF_W041_OUTPUT_DIRECTORY,
  { bundle = createRfW041Bundle() } = {},
) {
  const before = inspectRfW041OutputDirectory(directory, {
    allowMissing: true,
  });
  const blockingBefore = before.mismatches.filter(
    (entry) => entry.code !== 'exact-file-set-mismatch',
  );
  if (blockingBefore.length > 0) {
    throw new Error(JSON.stringify(blockingBefore));
  }
  const unexpectedBefore = before.entries.filter(
    (entry) => !RF_W041_VERIFIER_ARTIFACT_NAMES.includes(entry),
  );
  if (unexpectedBefore.length > 0) {
    throw new Error(
      `输出目录包含未知条目：${unexpectedBefore.join(', ')}`,
    );
  }
  if (!before.exists) {
    fs.mkdirSync(directory, { recursive: true });
  }
  for (const name of RF_W041_VERIFIER_ARTIFACT_NAMES) {
    const content = bundle.files.get(name);
    if (!content) throw new Error(`bundle missing ${name}`);
    fs.writeFileSync(path.join(directory, name), content);
  }
  const readback = verifyRfW041OutputDirectory(directory, { bundle });
  if (readback.status !== 'verified') {
    throw new Error(JSON.stringify(readback.mismatches));
  }
  return readback;
}

export function verifyRfW041RepositoryEvidence({
  frozenInputs = null,
  sourceFixtureRoot = undefined,
} = {}) {
  const liveFrozenInputs = frozenInputs ?? loadRfW041FrozenInputs(
    sourceFixtureRoot === undefined
      ? {}
      : { sourceFixtureRoot },
  );
  const bundle = createRfW041Bundle({
    frozenInputs: liveFrozenInputs,
  });
  const second = createRfW041Bundle({
    frozenInputs: liveFrozenInputs,
    contract: structuredClone(bundle.contract),
    residualRegister: structuredClone(bundle.residualRegister),
    workRecord: bundle.workRecord,
  });
  const mismatches = [];
  for (const name of RF_W041_VERIFIER_ARTIFACT_NAMES) {
    if (!bundle.files.get(name).equals(second.files.get(name))) {
      mismatches.push(mismatch('deterministic-double-build-mismatch', {
        name,
      }));
    }
  }
  const liveIntegrity = verifyRfW041BundleIntegrity(bundle);
  mismatches.push(...liveIntegrity.mismatches);
  return {
    bundle,
    mismatches,
  };
}

export function runRfW041OutputMutationChecks(
  bundle = createRfW041Bundle(),
) {
  const temporaryRoots = [];
  const makeTempRoot = (name) => {
    const root = fs.mkdtempSync(
      path.join(os.tmpdir(), `gayax-rf-w041-${name}-`),
    );
    temporaryRoots.push(root);
    return root;
  };
  const checks = [];
  const record = (name, result, predicate) => {
    const detected = predicate(result);
    checks.push({
      name,
      status: detected ? 'detected' : 'missed',
      mismatches: result.mismatches,
    });
  };
  try {
    const missingRoot = makeTempRoot('missing');
    const missingDir = path.join(missingRoot, 'out');
    writeRfW041Artifacts(missingDir, { bundle });
    fs.rmSync(path.join(missingDir, REPORT_FILE));
    record(
      'missing-entry',
      verifyRfW041OutputDirectory(missingDir, { bundle }),
      (result) => result.mismatches.some(
        (entry) => entry.code === 'artifact-file-missing',
      ),
    );

    const extraRoot = makeTempRoot('extra');
    const extraDir = path.join(extraRoot, 'out');
    writeRfW041Artifacts(extraDir, { bundle });
    fs.writeFileSync(path.join(extraDir, 'extra.txt'), 'extra\n');
    record(
      'extra-entry',
      verifyRfW041OutputDirectory(extraDir, { bundle }),
      (result) => result.mismatches.some(
        (entry) => entry.code === 'exact-file-set-mismatch',
      ),
    );

    const tamperRoot = makeTempRoot('tamper');
    const tamperDir = path.join(tamperRoot, 'out');
    writeRfW041Artifacts(tamperDir, { bundle });
    const reportPath = path.join(tamperDir, REPORT_FILE);
    fs.writeFileSync(
      reportPath,
      `${fs.readFileSync(reportPath, 'utf8')}\n`,
    );
    record(
      'tampered-entry',
      verifyRfW041OutputDirectory(tamperDir, { bundle }),
      (result) => result.mismatches.some(
        (entry) => entry.code === 'artifact-byte-mismatch',
      ),
    );

    const directoryRoot = makeTempRoot('directory');
    const directoryDir = path.join(directoryRoot, 'out');
    writeRfW041Artifacts(directoryDir, { bundle });
    fs.rmSync(path.join(directoryDir, REPORT_FILE));
    fs.mkdirSync(path.join(directoryDir, REPORT_FILE));
    record(
      'file-replaced-by-directory',
      verifyRfW041OutputDirectory(directoryDir, { bundle }),
      (result) => result.mismatches.some(
        (entry) => entry.code === 'non-regular-entry'
          && entry.name === REPORT_FILE,
      ),
    );

    const ordinaryRoot = makeTempRoot('ordinary');
    const ordinaryPath = path.join(ordinaryRoot, 'not-a-directory');
    fs.writeFileSync(ordinaryPath, 'not a directory\n');
    record(
      'output-path-ordinary-file',
      verifyRfW041OutputDirectory(ordinaryPath, { bundle }),
      (result) => result.mismatches.some(
        (entry) => entry.code === 'output-path-is-not-directory',
      ),
    );

    const junctionRoot = makeTempRoot('junction');
    const targetDir = path.join(junctionRoot, 'target');
    writeRfW041Artifacts(targetDir, { bundle });
    const junctionDir = path.join(junctionRoot, 'junction');
    try {
      fs.symlinkSync(targetDir, junctionDir, 'junction');
      record(
        'junction-directory',
        verifyRfW041OutputDirectory(junctionDir, { bundle }),
        (result) => result.mismatches.some(
          (entry) => (
            entry.code
              === 'output-directory-is-symlink-or-junction'
          ),
        ),
      );
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
        throw error;
      }
      checks.push({
        name: 'junction-directory',
        status: 'platform-skipped',
        reason: error.code,
      });
    }

    const symlinkRoot = makeTempRoot('symlink');
    const symlinkDir = path.join(symlinkRoot, 'out');
    writeRfW041Artifacts(symlinkDir, { bundle });
    const externalReport = path.join(symlinkRoot, 'external-report.md');
    fs.writeFileSync(externalReport, bundle.files.get(REPORT_FILE));
    try {
      fs.rmSync(path.join(symlinkDir, REPORT_FILE));
      fs.symlinkSync(
        externalReport,
        path.join(symlinkDir, REPORT_FILE),
        'file',
      );
      record(
        'symlink-file',
        verifyRfW041OutputDirectory(symlinkDir, { bundle }),
        (result) => result.mismatches.some(
          (entry) => entry.code === 'non-regular-entry'
            && entry.name === REPORT_FILE
            && entry.symbolicLink === true,
        ),
      );
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
        throw error;
      }
      checks.push({
        name: 'symlink-file',
        status: 'platform-skipped',
        reason: error.code,
      });
    }

    const allAccepted = checks.every((entry) => (
      entry.status === 'detected'
      || entry.status === 'platform-skipped'
    ));
    const hasPlatformSkip = checks.some(
      (entry) => entry.status === 'platform-skipped',
    );
    return {
      status: allAccepted
        ? (
          hasPlatformSkip
            ? 'complete-with-platform-skips'
            : 'all-detected'
        )
        : 'failed',
      checks,
    };
  } finally {
    for (const root of temporaryRoots) {
      const resolvedRoot = path.resolve(root);
      const resolvedTmp = path.resolve(os.tmpdir());
      if (
        resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
        && path.basename(resolvedRoot).startsWith(
          'gayax-rf-w041-',
        )
      ) {
        fs.rmSync(resolvedRoot, { recursive: true, force: true });
      }
    }
  }
}

export function inspectRfW041SourceDrift({
  sourceFixtureRoot = undefined,
  currentSourceRoot = repoRoot,
  frozenInputs = null,
} = {}) {
  const repository = verifyRfW041RepositoryEvidence({
    frozenInputs,
    sourceFixtureRoot,
  });
  const drift = inspectRfW041SourceDriftFromFixture({
    ...(sourceFixtureRoot === undefined
      ? {}
      : { sourceFixtureRoot }),
    currentSourceRoot,
  });
  const historicalVerified = repository.mismatches.length === 0;
  return {
    ...drift,
    status: historicalVerified
      ? drift.status
      : 'historical-readback-failed',
    historicalVerified,
    historicalReadback: {
      status: historicalVerified ? 'verified' : 'failed',
      assertions: RF_W041_ASSERTION_NAMES.length,
      assertionsCount: RF_W041_ASSERTION_NAMES.length,
      mismatches: repository.mismatches,
      currentWorkingTreeRead: false,
      fixtureOnly: true,
      outputDirectoryChecked: false,
      exactFileCount:
        repository.bundle.contract.inputs.exactFileCount,
      workspaceSourceCount:
        repository.bundle.contract.inputs.workspaceSourceCount,
      sourceFixtureFileCount:
        repository.bundle.contract.inputs.sourceObservation
          .exactFileCount,
      fixtureIdentifier:
        RF_W041_SOURCE_FIXTURE_IDENTIFIER,
    },
    currentSourcesParticipateInHistoricalExitCode: false,
  };
}

export function parseRfW041VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--source-drift') {
    return { mode: 'source-drift' };
  }
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w041-map-evidence-alignment.mjs [--verify|--source-drift|--help]',
    '',
    '  --verify        只读回读 RF-W041 历史 fixture、5 组冻结输入、工作记录与 4 文件 exact-set',
    '  --source-drift  只读比较历史 fixture 与当前工作树 7 个产品源；漂移不改变默认历史退出码',
    '  --help          显示帮助',
    '',
    '无参数等价于 --verify；历史 fixture 任何缺失、额外、目录/普通文件、符号链接/junction、篡改或伪造对齐均 fail-closed。',
    '',
  ].join('\n');
}

function sourceDriftText(result) {
  const byteDrift = result.byteDrift;
  const anchorDrift = result.anchorDrift;
  return [
    '[verify-rf-w041-map-evidence-alignment] source-drift',
    `status=${result.status}`,
    `driftDetected=${result.driftDetected}`,
    `historicalReadback=${result.historicalReadback.status}`,
    `assertions=${result.historicalReadback.assertions}/${RF_W041_ASSERTION_NAMES.length}`,
    `sources=${byteDrift.checkedSourceCount},unchanged:${byteDrift.unchangedSourceCount},drifted:${byteDrift.driftedSourceCount},missing:${byteDrift.missingSourceCount}`,
    `anchors=${anchorDrift.checkedCount},exact:${anchorDrift.exactCount},drifted:${anchorDrift.driftCount}`,
    ...byteDrift.entries.map((entry) => (
      `source.${entry.key}[${entry.logicalPath}]=${entry.status},reason:${entry.reason ?? 'none'},bytes:${entry.actual?.bytes ?? 'null'},sha256:${entry.actual?.sha256 ?? 'null'}`
    )),
    'currentSourcesParticipateInHistoricalExitCode=false',
    '',
  ].join('\n');
}

export function runRfW041VerifierCli(
  argv = process.argv.slice(2),
  directory = RF_W041_OUTPUT_DIRECTORY,
  {
    sourceFixtureRoot = undefined,
    currentSourceRoot = repoRoot,
  } = {},
) {
  let options;
  try {
    options = parseRfW041VerifierArgs(argv);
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
    if (options.mode === 'source-drift') {
      const drift = inspectRfW041SourceDrift({
        sourceFixtureRoot,
        currentSourceRoot,
      });
      if (!drift.historicalVerified) {
        return {
          exitCode: 1,
          stdout: '',
          stderr: [
            '[verify-rf-w041-map-evidence-alignment] source-drift-failed',
            JSON.stringify(drift.historicalReadback.mismatches),
            '',
          ].join('\n'),
        };
      }
      return {
        exitCode: 0,
        stdout: sourceDriftText(drift),
        stderr: '',
      };
    }
    const repository = verifyRfW041RepositoryEvidence({
      sourceFixtureRoot,
    });
    const readback = verifyRfW041OutputDirectory(directory, {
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
          '[verify-rf-w041-map-evidence-alignment] verify-failed',
          `mismatches=${mismatches.length}`,
          `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
          JSON.stringify(mismatches),
          '',
        ].join('\n'),
      };
    }
    const manifestBuffer = readback.inspected.buffers.get(
      MANIFEST_FILE,
    );
    const contract = repository.bundle.contract;
    return {
      exitCode: 0,
      stdout: [
        '[verify-rf-w041-map-evidence-alignment] readback-match',
        `exactFiles=${RF_W041_VERIFIER_ARTIFACT_NAMES.length}`,
        'mismatches=0',
        `assertions=${RF_W041_ASSERTION_NAMES.length}/${RF_W041_ASSERTION_NAMES.length}`,
        `inputs=game:${contract.inputs.exactFileCount},workspace:${contract.inputs.workspaceSourceCount},bytes:${contract.inputs.aggregateBytes}`,
        `inputs.sha256=${contract.inputs.aggregateManifestSha256}`,
        `sourceFixture=historical:${contract.inputs.sourceObservation.exactFileCount},sourceBytes:${contract.inputs.sourceObservation.totalSourceBytes},indexSha256:${contract.inputs.sourceObservation.snapshotIndexPin.sha256}`,
        `active=17,outdoor:6,interior:11,canonical:9,aliases:2,shadow420:excluded`,
        `terrain=present:13,missing:4,fallbackZero:4,authoritativeZero:1`,
        `mapping=rows:12873,candidates:4558,anchored:3675,source:883`,
        `bridge=candidates:52,assets:25,semantic:null,classified:5426,usable:5115,skipped:311`,
        `fixtures=rotation:8,periodicity:512,groundOffset:4,directCalls:176,terrainSampler:0`,
        `runtimeExecutionClaim=false,residuals=${contract.residuals.length}`,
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
        '[verify-rf-w041-map-evidence-alignment] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW041VerifierCli();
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
