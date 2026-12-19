#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  RF_W049_ACTIVE_ZONE_IDS,
  RF_W049_ALIAS_MAP,
  RF_W049_AUTHORITATIVE_ZERO_ZONE_IDS,
  RF_W049_CANONICAL_SCENE_IDS,
  RF_W049_CONTRACT_SCHEMA,
  RF_W049_DATE,
  RF_W049_E147_HEIGHT_ONLY_RECOVERY_IDS,
  RF_W049_FROZEN_INPUT_AGGREGATE_SHA256,
  RF_W049_FROZEN_INPUT_BYTES,
  RF_W049_FROZEN_INPUT_COUNT,
  RF_W049_GENERATED_AT,
  RF_W049_INTERIOR_ZONE_IDS,
  RF_W049_ISSUE,
  RF_W049_ISSUE_BACKFILL_NOTE,
  RF_W049_ISSUE_NUMBER,
  RF_W049_ISSUE_STATUS,
  RF_W049_OUTDOOR_ZONE_IDS,
  RF_W049_REPO_ROOT,
  RF_W049_RESIDUAL_REGISTER_SCHEMA,
  RF_W049_ROUND,
  RF_W049_SEMANTIC_BRIDGE_LABELS,
  RF_W049_SERVER_TERRAIN_MISSING_IDS,
  RF_W049_SERVER_TERRAIN_PRESENT_IDS,
  RF_W049_SHADOW_ZONE_IDS,
  RF_W049_STARTER_VILLAGES,
  RF_W049_STATUS,
  RF_W049_TICKET_REQUIRED_ZONE_IDS,
  RF_W049_W037_COVERED_ZONE_IDS,
  RF_W049_W037_UNCOVERED_ZONE_IDS,
  RF_W049_WORK_ITEM,
  RF_W049_WORK_RECORD_PATH,
  assertRfW049ContractInvariants,
  assertRfW049ResidualRegisterInvariants,
  buildRfW049Contract,
  buildRfW049ResidualRegister,
  loadRf049FrozenInputs,
  sha256,
  stableJson,
} from '../src/rf-w049-active-zone-grounding-contract.js';

export const RF_W049_QA_SCHEMA =
  'gayax-rf-w049-active-zone-grounding-qa-v1';
export const RF_W049_MANIFEST_SCHEMA =
  'gayax-rf-w049-active-zone-grounding-manifest-v1';
export const RF_W049_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'grounding-contract.json',
  'manifest.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W049_CONTENT_ARTIFACT_NAMES = Object.freeze([
  'grounding-contract.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W049_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w049-active-zone-grounding';
export const RF_W049_MODULE_RELATIVE_PATH =
  'gayax-web/src/rf-w049-active-zone-grounding-contract.js';
export const RF_W049_QA_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w049-active-zone-grounding.mjs';
export const RF_W049_TEST_RELATIVE_PATH =
  'gayax-web/test/rf-w049-active-zone-grounding.test.js';

export const RF_W049_ASSERTION_NAMES = Object.freeze([
  'contract-schema-issue-placeholder-and-readonly-boundary',
  'active17-outdoor6-interior11-canonical9-alias2-shadow420-excluded',
  'frozen-inputs-30-exact-set-and-aggregate-hash',
  'raw-model-nine-scenes-and-eleven-route-resource-recomputation',
  'raw-tob-1183-904-899-5-279-and-five-invalid-records',
  'terrain-present13-and-server-missing4',
  'missing-four-fail-closed-null-no-fallback-zero',
  'zone410-authoritative-code2-zero-and-220-320-not-promoted',
  'e147-client-terrain-absence-and-presentation-only-boundary',
  'w036-eleven-historical-interior-null-rows-preserved',
  'w036-raw-13272-reconciliation-and-12873-mapped-rows',
  'w036-mismatch-4558-split-3675-883-and-aabb609-screening',
  'e144-footprint-2760-overlap-10-overflow-and-pair-classes',
  'e144-type4-64-and-bridge-semantic-null',
  'e144-npc-patrol-and-missing-terrain-comparisons-null',
  'w023-historical-fixed-frame-10-assertions-11-screenshots',
  'routes-17-three-starter-villages-18-edges-and-ticket2031',
  'water-w037-four-zone-captures-13-of-13-assertions',
  'water-uncovered13-not-folded-to-zero-and-runtime-flags-false',
  'e148-mapping-and-bridge-zone-count-alignment-52',
  'e148-bridge-semantic-labels-null-and-25-assets',
  'e148-bridge-collision-5426-5115-311-and-template510-instance12339',
  'e148-ordinary-type7-no-terrain-sampling-and-no-product-change',
  'routes-fixed-camera-not-original-pixel-parity',
  'runtime-original-parity-product-integration-all-false',
  'residual-register-eight-open-and-prior-41-preserved',
  'manifest-self-exclusion-ordering-hashes-and-exact-set',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const RF_W049_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w049-active-zone-grounding',
);

const MANIFEST_FILE = 'manifest.json';

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 1;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? lines - 1 : lines;
}

function fileIdentity(name, buffer) {
  return {
    path: name,
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function mismatch(code, details = {}) {
  return { code, ...details };
}

function normalizeRelative(filePath) {
  return filePath.replaceAll('\\', '/');
}

function sortedArtifactNames() {
  return [...RF_W049_VERIFIER_ARTIFACT_NAMES].sort(
    (left, right) => left.localeCompare(right),
  );
}

function sortedContentNames() {
  return [...RF_W049_CONTENT_ARTIFACT_NAMES].sort(
    (left, right) => left.localeCompare(right),
  );
}

function requireCondition(condition, message) {
  if (!condition) throw new Error(`RF-W049 QA: ${message}`);
}

function requireEqual(actual, expected, label) {
  if (!Object.is(actual, expected)) {
    throw new Error(
      `RF-W049 QA: ${label} 期望 ${String(expected)}，实际 ${String(actual)}`,
    );
  }
}

function requireDeepEqual(actual, expected, label) {
  if (!isDeepStrictEqual(actual, expected)) {
    throw new Error(`RF-W049 QA: ${label} 不一致`);
  }
}

export function inspectRfW049WorkRecord({
  filePath = path.join(RF_W049_REPO_ROOT, ...RF_W049_WORK_RECORD_PATH.split('/')),
} = {}) {
  const mismatches = [];
  let stat;
  try {
    stat = fs.lstatSync(filePath);
  } catch (error) {
    return {
      exists: false,
      identity: null,
      checks: {},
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
      text: null,
    };
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    return {
      exists: true,
      identity: null,
      checks: {},
      mismatches: [
        mismatch('work-record-not-regular-file', {
          path: normalizeRelative(filePath),
          symbolicLink: stat.isSymbolicLink(),
          directory: stat.isDirectory(),
        }),
      ],
      text: null,
    };
  }
  const buffer = fs.readFileSync(filePath);
  const text = buffer.toString('utf8');
  const checks = {
    frontmatterWorkItem: /^workItem:\s*RF-W049\s*$/m.test(text),
    frontmatterIssueTracked:
      /^issue:\s*["']?#147["']?\s*$/m.test(text),
    frontmatterIssueNumberTracked:
      /^issueNumber:\s*147\s*$/m.test(text),
    frontmatterRound: /^round:\s*138\s*$/m.test(text),
    frontmatterDate: /^date:\s*2026-12-19\s*$/m.test(text),
    runtimeExecutionFalse:
      /^runtimeExecutionClaim:\s*false\s*$/m.test(text),
    originalParityFalse:
      /^originalParityClaim:\s*false\s*$/m.test(text),
    productIntegrationFalse:
      /^productIntegrationApplied:\s*false\s*$/m.test(text),
    originalLocator: text.includes('## 原版定位与证据边界'),
    implementationRequirements: text.includes('## 实现要求'),
    acceptance: text.includes('## 验收方式'),
    activeCoverage: text.includes('## 17/17 覆盖'),
    resourceGrounding: text.includes('## 资源、建筑与接地证据'),
    routesWater: text.includes('## 路线、传送与水体'),
    residualsAndFallback: text.includes('## 残余与回退规则'),
    testAndRepro: text.includes('## 测试结果与复验'),
    issueTrackedMention: text.includes('GitHub Issue `#147`'),
    rootBackfillMention: text.includes('由 root 创建并绑定'),
  };
  for (const [field, passed] of Object.entries(checks)) {
    if (!passed) {
      mismatches.push(mismatch('work-record-field-mismatch', { field }));
    }
  }
  const identity = {
    logicalPath: normalizeRelative(path.relative(repoRoot, filePath)),
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
    checks,
  };
  return {
    exists: true,
    identity,
    checks,
    mismatches,
    text,
  };
}

function renderReportMarkdown(contract, residualRegister) {
  const summary = contract.summary;
  const lines = [
    '# RF-W049 17 Active Zone 接地与地图证据对齐 QA 报告',
    '',
    `- Work item：\`${contract.workItem}\`；Issue：\`${contract.issue}\`；Issue 状态：\`${contract.issueStatus}\`；Round：\`${contract.round}\`；日期：\`${contract.date}\`。`,
    `- Issue 回填说明：${contract.issueBackfillNote}`,
    `- 状态：\`${contract.status}\`；staticOnly=\`${contract.staticOnly}\`；runtimeExecutionClaim=\`${contract.runtimeExecutionClaim}\`；originalParityClaim=\`${contract.originalParityClaim}\`。`,
    `- 伴随 Obsidian 报告：\`${contract.workRecord.path}\`（Issue \`${contract.issue}\` 已由 root 回填）。`,
    '',
    '## 原版定位与证据边界',
    '',
    '- 原版证据入口：E144（11 个 Active Interior 的接地/资源/TOB/筛查找表）、E147（9 个 canonical 场景图、变换与地形恢复）、E148（原版 loader/旋转/高程与桥碰撞静态证据）、W038（base-only returnCode=2 权威）、W036/RF-W028/RF-W037（当前 Web 固定机位基线）。',
    `- 本轮固定输入 \`${contract.inputs.exactFileCount}\` 个、\`${contract.inputs.aggregateBytes}\` B，聚合 SHA-256 \`${contract.inputs.aggregateManifestSha256}\`；并独立解析 9 个原始模型 JSON、9 个 TOB 与地形 metadata。`,
    '- 静态/冻结证据复算，不代表新鲜浏览器、原版客户端运行态、可见缺陷仲裁或整体 1:1 已闭合。',
    '- 未修改产品源码、资源、版本、共享索引、Issue、Git 或任何既有 W023/W028/W036/W037/W038/E144/E147/E148 产物。',
    '',
    '## 17/17 覆盖',
    '',
    `- Active ${summary.activeZones} = Outdoor ${summary.outdoorZones} + Interior ${summary.interiorZones}；Canonical scene ${summary.canonicalInteriorScenes}；别名 \`122→222\`、\`322→222\`；shadow \`420\` 排除。`,
    `- 地形可用 \`${summary.terrainPresent}\` 区、缺失 \`${summary.terrainMissing}\` 区；\`120/220/320/520\` 为 \`terrain=null / server-terrain-missing / fallbackZeroApplied=false\`，其中 \`220/320\` 仅 height-only 可恢复但仍不提升。`,
    `- \`410\` 为 \`terrainAvailable=true / returnCode=2 / usedCode2=true / appliedBaseHeightWorld=0\` 的权威零；未将 W038 的 raw fallbackGround=0 当作落地零。`,
    '',
    '| Zone | 类别 | Canonical | Terrain | 零/阻塞来源 | W036 历史 null | 路线 | 水体 | 桥语义 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...contract.activeZones.map((row) => {
      const route = row.route.plannedPath.join('→');
      const water = row.water.status;
      const bridge = row.category === 'interior'
        ? `labels=null / ${row.indoorGrounding.semanticBridge.blocker}`
        : 'labels=null / static-candidate-only';
      return `| ${row.zoneId} | ${row.category} | ${row.canonicalSceneId ?? '—'} | ${row.terrain.terrainAvailable} | \`${row.terrain.zeroAuthority}\`${row.terrain.blocker ? ` / \`${row.terrain.blocker}\`` : ''} | ${row.w036Historical.preservedNullForInterior} | ${route} | ${water} | ${bridge} |`;
    }),
    '',
    '## 实现要求',
    '',
    '- 冻结输入按 logicalPath 排序，以 `sha256  bytes  logicalPath\\n` 聚合；任一字节、字节数、SHA-256 或聚合哈希不符必须 fail-closed。',
    '- 11 个 interior 必须逐区有来源行；9 个 canonical 模型与 11 条路由分别复算；别名共享 `z222`，shadow `420` 不得进入 Active visual set。',
    '- `120/220/320/520` 必须输出 `terrainAvailable=false`、`terrain=null`、`blocker=server-terrain-missing`、`fallbackZeroApplied=false`；`410` 必须保留 code2 权威零三项证据。',
    '- 9 个原始模型必须独立复算 primitives/vertices/triangles/textures；9 个 TOB 必须按 32 B、known types `[0,1,2,3,4,6,7]`、有限坐标且绝对值 `< 2000000` 复算 1183/904/899/5/279。',
    '- W036 的 11 个 interior 历史 null 行必须保留；6 个 outdoor 行的 13272 raw / 12873 mapped / 23 exceptions / 376 diagnostics 必须对账。',
    '- AABB overlap/overflow、type4 reference、bridge 名称候选只能标为 C 级筛查或静态候选；不得写成三角碰撞、可见穿模或运行态权威。',
    '- 桥 `deck/pier/approachSlab` 全为 `null`；52 candidate / 25 asset / 5426=5115+311 collision shape / 510 templates / 12339 instances 仅作静态清单。',
    '- W037 仅覆盖 `299/410/499/599`；`199/399` 保留 manifest-only，11 个 interior 为 not-applicable，13 个未覆盖区不得折算水体为零。',
    '',
    '## 验收方式',
    '',
    `- \`${RF_W049_QA_RELATIVE_PATH}\` 提供无参数审计、\`--write\`、\`--verify\`、\`--json\`、\`--help\`；一次只允许一个参数。`,
    '- 输出 exact-set 固定 4 文件：`grounding-contract.json`、`residual-register.json`、`report.md`、`manifest.json`；manifest 自排除且不写自身哈希。',
    '- `--write` 先在内存完成构建、不变量、work record、断言与确定性校验，再写 staging 并替换；失败不得覆盖旧 exact-set。',
    '- `--verify` 只读回读，拒绝缺失、额外文件、目录/文件互换、符号链接、内容篡改、manifest 清单或哈希不一致。',
    `- 合同断言 ${RF_W049_ASSERTION_NAMES.length} 项；任一失败时退出码为 1 且保留既有安全基线。`,
    '',
    '## 资源、建筑与接地证据',
    '',
    `- 9 canonical scenes：\`${summary.canonicalModelPrimitives}\` primitives / \`${summary.canonicalModelVertices}\` vertices / \`${summary.canonicalModelTriangles}\` triangles / \`${summary.canonicalUsedTextures}\` used textures；11 条 interior route 合计 12226 / 1075832 / 751446 / 184 used / 194 referenced+runtime。`,
    `- TOB：\`${summary.tobAllRecords}\` all / \`${summary.tobKnownLayoutRecords}\` known-layout / \`${summary.tobValidInBoundsRecords}\` valid / \`${summary.tobInvalidCoordinateRecords}\` invalid / \`${summary.tobUnknownTypeRecords}\` unknown；5 条 invalid 均在 recordIndex=0。`,
    `- W036：\`${summary.w036RawRecords}\` raw = \`${summary.w036MappedRecords}\` mapped + 23 raw exceptions + 376 diagnostic-only；\`${summary.w036MismatchCandidates}\` mismatch = \`${summary.w036TerrainAnchoredOrigin}\` terrain-anchored + \`${summary.w036SourceElevationAuthoritative}\` source-elevation。`,
    `- Outdoor 建筑候选：\`${contract.w036.classificationTotals.building}\`；桥候选：\`${contract.w036.classificationTotals.bridge}\`；AABB overlap 候选：\`${summary.w036AabbOverlapCandidates}\`；均未施加 runtime correction/relocation。`,
    `- Active Interior：AABB overlap candidates=\`${summary.interiorAabbOverlapCandidates}\`、overflow=\`${summary.interiorAabbOverflowCandidates}\`；type4 references=\`${summary.interiorType4References}\`；NPC over10=\`${summary.interiorNpcOver10}\`、floating=\`${summary.interiorNpcFloating}\`、embedded=\`${summary.interiorNpcEmbedded}\`；patrol over10=\`${summary.interiorPatrolOver10}\`。`,
    `- 11 个欠缺地形 NPC 组为 \`${contract.e144InteriorGrounding.npc.missingTerrainGroups}\`（with mobs \`${contract.e144InteriorGrounding.npc.missingTerrainGroupsWithMobs}\`），比较值均为 \`null\`；W023 历史固定帧 10/10 assertions、11 张 1440×900、confirmedVisibleDefects=0。`,
    '',
    '### Canonical 资源与 TOB',
    '',
    '| Scene | Primitives | Vertices | Triangles | Used | Ref | Runtime | TOB all | Known | Valid | Invalid | Unknown |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...contract.resources.canonicalScenes.map((scene) => {
      const tob = contract.tob.canonicalScenes.find(
        (entry) => entry.zoneId === scene.zoneId,
      );
      return `| ${scene.zoneId} | ${scene.primitiveCount} | ${scene.vertexCount} | ${scene.triangleCount} | ${scene.usedTextureCount} | ${scene.referencedSourceTextureCount} | ${scene.runtimeTextureCount} | ${tob.allRecordCount} | ${tob.knownLayoutRecordCount} | ${tob.validInBoundsRecordCount} | ${tob.invalidCoordinateRecordCount} | ${tob.unknownTypeRecordCount} |`;
    }),
    '',
    '### Outdoor 接地对账',
    '',
    '| Zone | Raw | Mapped | Exceptions | Diagnostic | Mismatch | Terrain-anchored | Source-elevation | AABB overlap | Buildings | Bridges |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...contract.w036.outdoorRows.map((row) => (
      `| ${row.zoneId} | ${row.rawTotal} | ${row.mappedTotal} | ${row.rawExceptions} | ${row.diagnosticOnlyRecords} | ${row.grounding.groundingMismatch} | ${row.grounding.mismatchPolicies['terrain-anchored-origin']} | ${row.grounding.mismatchPolicies['source-elevation-authoritative']} | ${row.grounding.boundsOverlap} | ${row.classificationCounts.building} | ${row.classificationCounts.bridge} |`
    )),
    '',
    '## 路线、传送与水体',
    '',
    `- W028 17/17 路线、3 个新手村（\`199 gerania-图本萨\`、\`299 esfargo-维奥瓦\`、\`399 elrunie-兰蒂\`）；travel graph 17 nodes / 18 edges，票券 2031 仅用于 \`599/520\` 两条方向。`,
    `- 固定机位基线不是原版像素 1:1：跨会话 changedPixels=\`${contract.routes.parityBoundary.crossRunChangedPixels}\`（ratio=\`${contract.routes.parityBoundary.crossRunChangedRatio}\`），PNG byte equal=false。`,
    `- W037 仅 4 区运行材料捕获且 13/13 assertions 通过；其余 13 区中 2 区 manifest-only、11 区 not-applicable，未伪造水体覆盖或零值。`,
    '- W037 所有 realtime water / collision / swim / server entities 均为 false；固定帧不等同原版光照、雾、反射、折射或透明排序 1:1。',
    '',
    '| Zone | Starter village | Planned path | Ticket | Water status | Water evidence |',
    '| --- | --- | --- | --- | --- | --- |',
    ...contract.routes.zoneRoutes.map((route) => (
      `| ${route.zoneId} | ${route.starterVillageId} | ${route.plannedPath.join('→')} | ${route.ticket?.itemKey ?? '—'} | ${contract.water.rows[route.zoneId].status} | ${contract.water.rows[route.zoneId].evidenceSource} |`
    )),
    '',
    '### 桥与碰撞候选',
    '',
    `- 52 个 name-rule candidate join 25 个复算 asset；分区 \`${JSON.stringify(contract.bridgeSemantics.zoneCounts)}\`；语义 labels 全为 null。`,
    `- Collision \`${contract.bridgeSemantics.collisionAggregate.classifiedShapeCount}\` classified = \`${contract.bridgeSemantics.collisionAggregate.usableShapeCount}\` usable + \`${contract.bridgeSemantics.collisionAggregate.skippedShapeCount}\` skipped；模板 \`${contract.bridgeSemantics.collisionJoin.templateCount}\`、实例 \`${contract.bridgeSemantics.collisionJoin.instanceCount}\`；NIF 复算 \`${contract.bridgeSemantics.rawNifReconciliation.fieldMatchCount}/${contract.bridgeSemantics.rawNifReconciliation.fieldComparisons}\`、mismatch=0。`,
    '- E147 presentationOnly=true / authoritativeCollision=false；E148 ordinary 与 type7 loader 直接地形采样均为 false，productChangesAuthorized=false。',
    `- E148 的 11775 条逐项 delta 位于未纳入本轮 30 文件冻结切片的矩阵，标记 \`${contract.w036.outOfSliceEvidence.blocker}\`，未以摘要冒充复算。`,
    '',
    '## 残余与回退规则',
    '',
    '| ID | Code | 状态 | 摘要 |',
    '| --- | --- | --- | --- |',
    ...residualRegister.residuals.map((entry) => (
      `| ${entry.id} | \`${entry.code}\` | ${entry.status} | ${entry.summary} |`
    )),
    '',
    `- 本轮新增残余 ${residualRegister.summary.residualCount} 项全 open；保留既有 7 族 ${residualRegister.summary.priorResidualEntryCount} 条残余，不覆写历史 ledger。`,
    '- 任一冻结输入、不变量、断言、work record、exact-set 或回读失败：不写盘或保留原 exact-set，退出码 1，禁止降级为零、伪造地形、推断桥语义或宣称运行态完成。',
    '',
    '## 测试结果与复验',
    '',
    '```powershell',
    `node --check src/rf-w049-active-zone-grounding-contract.js`,
    `node --check scripts/qa-rf-w049-active-zone-grounding.mjs`,
    `node --test test/rf-w049-active-zone-grounding.test.js`,
    `node scripts/qa-rf-w049-active-zone-grounding.mjs`,
    `node scripts/qa-rf-w049-active-zone-grounding.mjs --write`,
    `node scripts/qa-rf-w049-active-zone-grounding.mjs --verify`,
    `node scripts/qa-rf-w049-active-zone-grounding.mjs --json`,
    '```',
    '',
    `- 断言：${RF_W049_ASSERTION_NAMES.length}/${RF_W049_ASSERTION_NAMES.length} passed；残余：${residualRegister.summary.residualCount} open；Issue：\`${contract.issue}\`。`,
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function assembleRf049ContentFiles({
  contract,
  residualRegister,
  workRecord,
}) {
  assertRfW049ContractInvariants(contract);
  assertRfW049ResidualRegisterInvariants(residualRegister, contract);
  requireCondition(
    workRecord?.identity,
    'assembleRf049ContentFiles 需要有效 workRecord.identity',
  );
  const contentBuffers = new Map([
    [
      'grounding-contract.json',
      Buffer.from(stableJson(contract), 'utf8'),
    ],
    [
      'report.md',
      Buffer.from(
        renderReportMarkdown(contract, residualRegister),
        'utf8',
      ),
    ],
    [
      'residual-register.json',
      Buffer.from(stableJson(residualRegister), 'utf8'),
    ],
  ]);
  const files = sortedContentNames().map((name) => (
    fileIdentity(name, contentBuffers.get(name))
  ));
  const manifest = {
    schema: RF_W049_MANIFEST_SCHEMA,
    schemaVersion: 1,
    evidenceId: 'RF-W049',
    workItem: RF_W049_WORK_ITEM,
    issue: RF_W049_ISSUE,
    issueNumber: RF_W049_ISSUE_NUMBER,
    issueStatus: RF_W049_ISSUE_STATUS,
    issueBackfillNote: RF_W049_ISSUE_BACKFILL_NOTE,
    round: RF_W049_ROUND,
    date: RF_W049_DATE,
    generatedAt: RF_W049_GENERATED_AT,
    status: contract.status,
    staticOnly: true,
    runtimeExecutionClaim: false,
    originalParityClaim: false,
    productIntegrationApplied: false,
    exactFileSet: sortedArtifactNames(),
    selfExcluded: MANIFEST_FILE,
    outputsExcludeManifestHash: true,
    files,
    summary: contract.summary,
    assertions: RF_W049_ASSERTION_NAMES.map((id) => ({
      id,
      status: 'passed',
    })),
    inputs: contract.inputs,
    workRecordDocument: workRecord.identity,
    deliverables: {
      module: RF_W049_MODULE_RELATIVE_PATH,
      qa: RF_W049_QA_RELATIVE_PATH,
      test: RF_W049_TEST_RELATIVE_PATH,
      roundReport: RF_W049_WORK_RECORD_PATH,
      runReport: `${RF_W049_OUTPUT_DIRECTORY_RELATIVE}/report.md`,
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: RF_W049_GENERATED_AT,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingNewline: true,
      markdownLfOnly: true,
      manifestIncludesSelfHash: false,
      exactFileSet: sortedArtifactNames(),
      rejectsMissingEntries: true,
      rejectsExtraEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
      validatesWorkRecordMetadataAndRequiredSections: true,
      liveRecomputeAfterWrite: true,
      independentBundleReassembly: true,
    },
    readonlyBoundary: {
      freshBrowserUsed: false,
      sshUsed: false,
      networkUsed: false,
      serviceStarted: false,
      originalClientExecuted: false,
      gitWritePerformed: false,
      githubWritePerformed: false,
      issueCreated: false,
      sharedIndexModified: false,
      versionModified: false,
      productSourceFilesModified: [],
      frozenInputFilesModified: [],
      priorEvidenceFilesModified: [],
    },
    failurePolicy: contract.failurePolicy,
    boundaries: contract.boundaries,
  };
  const manifestBuffer = Buffer.from(stableJson(manifest), 'utf8');
  const allFiles = new Map(contentBuffers);
  allFiles.set(MANIFEST_FILE, manifestBuffer);
  return {
    files: allFiles,
    manifest,
    contentBuffers,
    manifestBuffer,
  };
}

export function evaluateRf049Assertions({
  contract,
  residualRegister,
  manifest = null,
  files = null,
}) {
  const missingRows = contract.terrainAuthority.rows.filter(
    (row) => RF_W049_SERVER_TERRAIN_MISSING_IDS.includes(row.zoneId),
  );
  const interiorRows = contract.activeZones.filter(
    (row) => row.category === 'interior',
  );
  const z410 = contract.terrainAuthority.rows.find(
    (row) => row.zoneId === '410',
  );
  const w037Rows = RF_W049_W037_COVERED_ZONE_IDS.map(
    (zoneId) => contract.water.rows[zoneId],
  );
  const uncoveredRows = RF_W049_W037_UNCOVERED_ZONE_IDS.map(
    (zoneId) => contract.water.rows[zoneId],
  );
  const routeChecks = contract.routes.zoneRoutes.every((route) => {
    if (RF_W049_TICKET_REQUIRED_ZONE_IDS.includes(route.zoneId)) {
      return route.ticket?.itemKey === '2031';
    }
    return route.ticket === null;
  });
  const manifestBuffer = files?.get(MANIFEST_FILE) ?? null;
  const manifestSha = manifestBuffer ? sha256(manifestBuffer) : null;
  const checks = {
    'contract-schema-issue-placeholder-and-readonly-boundary':
      contract.schema === RF_W049_CONTRACT_SCHEMA
      && contract.issue === RF_W049_ISSUE
      && contract.issueNumber === RF_W049_ISSUE_NUMBER
      && contract.staticOnly === true
      && contract.runtimeExecutionClaim === false
      && contract.originalParityClaim === false
      && contract.productIntegrationApplied === false,
    'active17-outdoor6-interior11-canonical9-alias2-shadow420-excluded':
      contract.activeZones.length === 17
      && contract.activeSet.outdoorCount === 6
      && contract.activeSet.interiorCount === 11
      && contract.activeSet.canonicalSceneCount === 9
      && contract.activeSet.aliasRouteCount === 2
      && isDeepStrictEqual(contract.activeSet.aliasMap, RF_W049_ALIAS_MAP)
      && isDeepStrictEqual(contract.activeSet.shadowZoneIds, ['420'])
      && !contract.activeZones.some((row) => row.zoneId === '420'),
    'frozen-inputs-30-exact-set-and-aggregate-hash':
      contract.inputs.exactFileCount === RF_W049_FROZEN_INPUT_COUNT
      && contract.inputs.aggregateBytes === RF_W049_FROZEN_INPUT_BYTES
      && contract.inputs.aggregateManifestSha256
        === RF_W049_FROZEN_INPUT_AGGREGATE_SHA256
      && contract.inputs.identities.length === 30,
    'raw-model-nine-scenes-and-eleven-route-resource-recomputation':
      contract.resources.canonicalSceneCount === 9
      && contract.resources.activeRouteCount === 11
      && contract.resources.canonicalTotals.primitiveCount === 12_000
      && contract.resources.canonicalTotals.vertexCount === 1_048_758
      && contract.resources.canonicalTotals.triangleCount === 727_206
      && contract.resources.activeRouteTotals.primitiveCount === 12_226
      && contract.resources.activeRouteTotals.vertexCount === 1_075_832
      && contract.resources.activeRouteTotals.triangleCount === 751_446
      && contract.resources.bridgeTokenScan.canonicalModelMatchCount === 0,
    'raw-tob-1183-904-899-5-279-and-five-invalid-records':
      contract.tob.totals.allRecordCount === 1_183
      && contract.tob.totals.knownLayoutRecordCount === 904
      && contract.tob.totals.validInBoundsRecordCount === 899
      && contract.tob.totals.invalidCoordinateRecordCount === 5
      && contract.tob.totals.unknownTypeRecordCount === 279
      && contract.tob.invalidRecords.length === 5,
    'terrain-present13-and-server-missing4':
      contract.terrainAuthority.rows.filter(
        (row) => row.terrainAvailable,
      ).length === 13
      && missingRows.length === 4
      && isDeepStrictEqual(
        contract.terrainAuthority.serverTerrainPresentIds,
        RF_W049_SERVER_TERRAIN_PRESENT_IDS,
      )
      && isDeepStrictEqual(
        contract.terrainAuthority.serverTerrainMissingIds,
        RF_W049_SERVER_TERRAIN_MISSING_IDS,
      ),
    'missing-four-fail-closed-null-no-fallback-zero':
      missingRows.length === 4
      && missingRows.every((row) => (
        row.terrainAvailable === false
        && row.terrain === null
        && row.blocker === 'server-terrain-missing'
        && row.fallbackZeroApplied === false
        && row.returnCode === null
        && row.usedCode2 === false
        && row.appliedBaseHeightWorld === null
      )),
    'zone410-authoritative-code2-zero-and-220-320-not-promoted':
      z410?.terrainAvailable === true
      && z410?.returnCode === 2
      && z410?.usedCode2 === true
      && z410?.appliedBaseHeightWorld === 0
      && z410?.blocker === null
      && z410?.fallbackZeroApplied === false
      && RF_W049_E147_HEIGHT_ONLY_RECOVERY_IDS.every((zoneId) => {
        const row = contract.terrainAuthority.rows.find(
          (entry) => entry.zoneId === zoneId,
        );
        return row?.terrainAvailable === false
          && row?.heightOnlyRecoveryNotPromoted === true
          && row?.terrain === null;
      }),
    'e147-client-terrain-absence-and-presentation-only-boundary':
      interiorRows.every((row) => (
        row.terrain.e147Recovery?.clientTerrainRegistered === false
        && row.terrain.e147Recovery?.clientTerrainPackagePresent === false
      ))
      && contract.terrainAuthority.e147TransformLevelClientTerrainAbsence
        .registered === 0
      && contract.transforms.presentationPolicy.presentationOnly === true
      && contract.transforms.presentationPolicy.authoritativeCollision
        === false
      && contract.transforms.presentationPolicy.runtimeAuthority === false,
    'w036-eleven-historical-interior-null-rows-preserved':
      contract.w036.historicalNullInteriorRows.length === 11
      && contract.w036.historicalNullInteriorRows.every((row) => (
        row.counts === null
        && row.classificationCounts === null
        && row.grounding === null
        && row.preserved === true
      ))
      && interiorRows.every((row) => (
        row.w036Historical.preservedNullForInterior === true
        && row.w036Historical.counts === null
        && row.w036Historical.classificationCounts === null
        && row.w036Historical.grounding === null
      )),
    'w036-raw-13272-reconciliation-and-12873-mapped-rows':
      contract.w036.rawReconciliation.rawRecords === 13_272
      && contract.w036.rawReconciliation.mappedRecords === 12_873
      && contract.w036.rawReconciliation.rawExceptions === 23
      && contract.w036.rawReconciliation.diagnosticOnlyRecords === 376
      && contract.w036.rawReconciliation.rawRecords
        === contract.w036.rawReconciliation.mappedPlusExceptionsPlusDiagnostics
      && contract.w036.rawReconciliation.unclassifiedRawRecords === 0,
    'w036-mismatch-4558-split-3675-883-and-aabb609-screening':
      contract.w036.mapping.mismatchCandidates === 4_558
      && contract.w036.mapping.terrainAnchoredOrigin === 3_675
      && contract.w036.mapping.sourceElevationAuthoritative === 883
      && contract.w036.mapping.boundsOverlapCandidates === 609
      && contract.w036.mapping.runtimeCorrectionApplied === false
      && contract.w036.mapping.assetRelocationApplied === 0
      && contract.w036.mapping.defaultPlacementPolicyChanged === false,
    'e144-footprint-2760-overlap-10-overflow-and-pair-classes':
      contract.e144InteriorGrounding.footprint.overlapCount === 2_760
      && contract.e144InteriorGrounding.footprint.overflowCount === 10
      && Object.values(
        contract.e144InteriorGrounding.footprint.overlapByPairClass,
      ).reduce((total, value) => total + value, 0) === 2_760
      && contract.e144InteriorGrounding.footprint.runtimeCorrectionApplied
        === false
      && contract.e144InteriorGrounding.footprint.assetRelocationApplied
        === 0,
    'e144-type4-64-and-bridge-semantic-null':
      contract.e144InteriorGrounding.type4.nonModernRecordCount === 64
      && contract.e144InteriorGrounding.type4.exactE88Join === true
      && contract.e144InteriorGrounding.semanticBridge.value === null
      && contract.e144InteriorGrounding.semanticBridge.tokenMatchCount === 0
      && isDeepStrictEqual(
        contract.e144InteriorGrounding.semanticBridge.semanticLabels,
        RF_W049_SEMANTIC_BRIDGE_LABELS,
      ),
    'e144-npc-patrol-and-missing-terrain-comparisons-null':
      contract.e144InteriorGrounding.npc.groups === 1_554
      && contract.e144InteriorGrounding.npc.missingTerrainGroups === 265
      && contract.e144InteriorGrounding.npc.over10 === 17
      && contract.e144InteriorGrounding.npc.floatingCandidates === 20
      && contract.e144InteriorGrounding.npc.embeddedCandidates === 1
      && contract.e144InteriorGrounding.patrol.pathCount === 59
      && contract.e144InteriorGrounding.patrol.nodeCount === 301
      && contract.e144InteriorGrounding.patrol.over10 === 1
      && missingRows.every((row) => {
        const match = interiorRows.find(
          (entry) => entry.zoneId === row.zoneId,
        );
        return match.indoorGrounding.npc.comparison === null
          && match.indoorGrounding.npc.blocker
            === 'server-terrain-missing'
          && match.indoorGrounding.patrol.comparison === null
          && match.indoorGrounding.patrol.terrainSamplingClaim === false;
      }),
    'w023-historical-fixed-frame-10-assertions-11-screenshots':
      contract.e144InteriorGrounding.w023.status === 'passed'
      && contract.e144InteriorGrounding.w023.assertionCount === 10
      && contract.e144InteriorGrounding.w023.allAssertionsTrue === true
      && contract.e144InteriorGrounding.w023.screenshotCount === 11
      && contract.e144InteriorGrounding.w023.allScreenshots1440x900 === true
      && contract.e144InteriorGrounding.w023.confirmedVisibleDefects === 0,
    'routes-17-three-starter-villages-18-edges-and-ticket2031':
      contract.routes.zoneRoutes.length === 17
      && contract.routes.starterVillages.length === 3
      && isDeepStrictEqual(
        contract.routes.starterVillages,
        RF_W049_STARTER_VILLAGES.map((entry) => ({ ...entry })),
      )
      && contract.routes.travelNetwork.nodes === 17
      && contract.routes.travelNetwork.edges === 18
      && contract.routes.travelNetwork.zoningPointEdges === 17
      && contract.routes.travelNetwork.ticketRequiredEdges === 1
      && contract.routes.travelNetwork.ticketRequiredDirections === 2
      && routeChecks,
    'water-w037-four-zone-captures-13-of-13-assertions':
      w037Rows.length === 4
      && w037Rows.every((row) => (
        row.catalogCovered === true
        && row.captured === true
        && row.evidenceSource === 'RF-W037'
      ))
      && contract.water.summary.w037AssertionsPassed === 13
      && contract.water.summary.w037AssertionsTotal === 13
      && contract.water.rows['299'].active.runtimeVisibleCount === 3
      && contract.water.rows['410'].status === 'blocked-placement'
      && contract.water.rows['499'].pixelDiff.changedPixels === 385_844
      && contract.water.rows['599'].pixelDiff.changedPixels === 22_945,
    'water-uncovered13-not-folded-to-zero-and-runtime-flags-false':
      uncoveredRows.length === 13
      && uncoveredRows.every((row) => (
        row.catalogCovered === false
        && row.w037Captured === false
      ))
      && contract.water.summary.manifestOnlyCount === 2
      && contract.water.summary.notApplicableCount === 11
      && contract.water.summary.coveredCount
        + contract.water.summary.uncoveredCount === 17
      && contract.water.summary.realtimeWaterWired === false
      && contract.water.summary.collisionWired === false
      && contract.water.summary.swimmingWired === false
      && contract.water.summary.serverWaterEntities === false,
    'e148-mapping-and-bridge-zone-count-alignment-52':
      contract.w036.mapping.bridgeRelated === 52
      && contract.bridgeSemantics.candidateCount === 52
      && contract.bridgeSemantics.zoneCounts['199'] === 17
      && contract.bridgeSemantics.zoneCounts['299'] === 15
      && contract.bridgeSemantics.zoneCounts['399'] === 9
      && contract.bridgeSemantics.zoneCounts['499'] === 8
      && contract.bridgeSemantics.zoneCounts['599'] === 3
      && contract.w036.mapping.mismatchCandidates === 4_558
      && contract.w036.outOfSliceEvidence.recomputed === false,
    'e148-bridge-semantic-labels-null-and-25-assets':
      contract.bridgeSemantics.uniqueAssetCount === 25
      && isDeepStrictEqual(
        contract.bridgeSemantics.semanticLabels,
        RF_W049_SEMANTIC_BRIDGE_LABELS,
      )
      && contract.bridgeSemantics.semanticAuthority === false
      && contract.bridgeSemantics.runtimeCollisionAuthority === false
      && contract.bridgeSemantics.rawNifReconciliation.templateMismatchCount
        === 0,
    'e148-bridge-collision-5426-5115-311-and-template510-instance12339':
      contract.bridgeSemantics.collisionAggregate.classifiedShapeCount
        === 5_426
      && contract.bridgeSemantics.collisionAggregate.usableShapeCount
        === 5_115
      && contract.bridgeSemantics.collisionAggregate.skippedShapeCount
        === 311
      && contract.bridgeSemantics.collisionJoin.templateCount === 510
      && contract.bridgeSemantics.collisionJoin.instanceCount === 12_339
      && contract.bridgeSemantics.collisionAuthorityClaim === false,
    'e148-ordinary-type7-no-terrain-sampling-and-no-product-change':
      contract.transforms.originalLoaderBoundary
        .ordinaryLoaderSamplesTerrain === false
      && contract.transforms.originalLoaderBoundary.type7LoaderSamplesTerrain
        === false
      && contract.transforms.originalLoaderBoundary.functionSpanCount === 16
      && contract.transforms.originalLoaderBoundary.spanDirectCallCount
        === 176
      && contract.transforms.originalLoaderBoundary.terrainSamplerTarget
        ?.directCallCount === 0
      && contract.transforms.originalLoaderBoundary.productChangesAuthorized
        === false,
    'routes-fixed-camera-not-original-pixel-parity':
      contract.routes.parityBoundary.routesVerified === 17
      && contract.routes.parityBoundary.fixedCameraContracts === 17
      && contract.routes.parityBoundary.crossRunChangedPixels === 2_487
      && contract.routes.parityBoundary.crossRunPngByteEqual === false
      && contract.routes.parityBoundary.originalPixelParityClaim === false,
    'runtime-original-parity-product-integration-all-false':
      contract.runtimeExecutionClaim === false
      && contract.originalParityClaim === false
      && contract.productIntegrationApplied === false
      && Object.entries(contract.runtimeBoundary)
        .filter(([, value]) => typeof value === 'boolean')
        .every(([, value]) => value === false)
      && contract.runtimeBoundary.assetRelocationApplied === 0,
    'residual-register-eight-open-and-prior-41-preserved':
      residualRegister.summary.residualCount === 8
      && residualRegister.summary.openCount === 8
      && residualRegister.summary.priorFamilyCount === 7
      && residualRegister.summary.priorResidualEntryCount === 41
      && residualRegister.residuals.every((entry) => entry.status === 'open')
      && residualRegister.issue === RF_W049_ISSUE
      && residualRegister.issueNumber === RF_W049_ISSUE_NUMBER,
    'manifest-self-exclusion-ordering-hashes-and-exact-set':
      manifest !== null
      && isDeepStrictEqual(manifest.exactFileSet, sortedArtifactNames())
      && manifest.selfExcluded === MANIFEST_FILE
      && manifest.outputsExcludeManifestHash === true
      && isDeepStrictEqual(
        manifest.files.map((entry) => entry.path),
        sortedContentNames(),
      )
      && !manifest.files.some((entry) => entry.path === MANIFEST_FILE)
      && files instanceof Map
      && isDeepStrictEqual(
        [...files.keys()].sort(),
        sortedArtifactNames(),
      )
      && files.size === 4
      && manifestBuffer !== null
      && !manifestBuffer.toString('utf8').includes(manifestSha),
  };
  const assertions = RF_W049_ASSERTION_NAMES.map((id) => ({
    id,
    passed: checks[id] === true,
    status: checks[id] === true ? 'passed' : 'failed',
  }));
  const failed = assertions.filter((entry) => !entry.passed);
  return {
    passed: failed.length === 0,
    assertionsPassed: assertions.length - failed.length,
    assertionsTotal: assertions.length,
    failed,
    assertions,
    checks,
  };
}

export function createRfW049Bundle({
  repoRoot: inputRepoRoot = RF_W049_REPO_ROOT,
  workRecordPath = path.join(
    inputRepoRoot,
    ...RF_W049_WORK_RECORD_PATH.split('/'),
  ),
  checkWorkRecord = true,
  deterministicCheck = true,
  frozenInputs = null,
  documents = null,
  workRecord = null,
} = {}) {
  const loaded = frozenInputs ?? loadRf049FrozenInputs({
    repoRoot: inputRepoRoot,
  });
  const effectiveDocuments = documents ?? loaded.documents;
  const contract = buildRfW049Contract({
    frozenInputs: loaded,
    documents: effectiveDocuments,
  });
  if (deterministicCheck) {
    const secondContract = buildRfW049Contract({
      frozenInputs: loaded,
      documents: effectiveDocuments,
    });
    requireCondition(
      stableJson(contract) === stableJson(secondContract),
      '合同双跑不确定',
    );
  }
  const residualRegister = buildRfW049ResidualRegister({ contract });
  assertRfW049ResidualRegisterInvariants(residualRegister, contract);
  const effectiveWorkRecord = workRecord ?? inspectRfW049WorkRecord({
    filePath: workRecordPath,
  });
  if (checkWorkRecord) {
    requireCondition(
      effectiveWorkRecord.exists
        && effectiveWorkRecord.identity
        && effectiveWorkRecord.mismatches.length === 0,
      `work record 校验失败: ${JSON.stringify(effectiveWorkRecord.mismatches)}`,
    );
  }
  const assembled = assembleRf049ContentFiles({
    contract,
    residualRegister,
    workRecord: effectiveWorkRecord,
  });
  const evaluation = evaluateRf049Assertions({
    contract,
    residualRegister,
    manifest: assembled.manifest,
    files: assembled.files,
  });
  requireCondition(
    evaluation.passed,
    `断言失败: ${JSON.stringify(evaluation.failed)}`,
  );
  return {
    repoRoot: inputRepoRoot,
    frozenInputs: loaded,
    documents: effectiveDocuments,
    contract,
    residualRegister,
    workRecord: effectiveWorkRecord,
    manifest: assembled.manifest,
    manifestBuffer: assembled.manifestBuffer,
    contentBuffers: assembled.contentBuffers,
    files: assembled.files,
    evaluation,
  };
}

export function validateRfW049Bundle(bundle) {
  requireCondition(bundle && typeof bundle === 'object', 'bundle 必须是对象');
  assertRfW049ContractInvariants(bundle.contract);
  assertRfW049ResidualRegisterInvariants(
    bundle.residualRegister,
    bundle.contract,
  );
  const workRecord = inspectRfW049WorkRecord({
    filePath: path.join(
      repoRoot,
      ...RF_W049_WORK_RECORD_PATH.split('/'),
    ),
  });
  requireCondition(
    workRecord.exists
      && workRecord.identity
      && workRecord.mismatches.length === 0,
    `work record 校验失败: ${JSON.stringify(workRecord.mismatches)}`,
  );
  const assembled = assembleRf049ContentFiles({
    contract: bundle.contract,
    residualRegister: bundle.residualRegister,
    workRecord,
  });
  requireDeepEqual(
    [...bundle.files.keys()].sort(),
    sortedArtifactNames(),
    'bundle exact-set',
  );
  for (const name of sortedArtifactNames()) {
    requireCondition(
      Buffer.isBuffer(bundle.files.get(name))
        && bundle.files.get(name).equals(assembled.files.get(name)),
      `bundle 文件与独立重组不一致: ${name}`,
    );
  }
  const evaluation = evaluateRf049Assertions({
    contract: bundle.contract,
    residualRegister: bundle.residualRegister,
    manifest: assembled.manifest,
    files: assembled.files,
  });
  requireCondition(
    evaluation.passed,
    `bundle 断言失败: ${JSON.stringify(evaluation.failed)}`,
  );
  return {
    valid: true,
    assembled,
    workRecord,
    evaluation,
  };
}

export function inspectRfW049OutputDirectory(directory) {
  const resolvedDirectory = path.resolve(directory);
  const mismatches = [];
  const entries = [];
  const buffers = new Map();
  let stat;
  try {
    stat = fs.lstatSync(resolvedDirectory);
  } catch (error) {
    return {
      directory: resolvedDirectory,
      exists: false,
      exactFileSet: sortedArtifactNames(),
      entries,
      buffers,
      mismatches: [
        mismatch(
          error?.code === 'ENOENT'
            ? 'output-directory-missing'
            : 'output-directory-unreadable',
          {
            path: normalizeRelative(resolvedDirectory),
            error: error?.code ?? null,
          },
        ),
      ],
    };
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    return {
      directory: resolvedDirectory,
      exists: true,
      exactFileSet: sortedArtifactNames(),
      entries,
      buffers,
      mismatches: [
        mismatch('output-directory-not-real-directory', {
          path: normalizeRelative(resolvedDirectory),
          symbolicLink: stat.isSymbolicLink(),
          directory: stat.isDirectory(),
        }),
      ],
    };
  }
  let directoryEntries;
  try {
    directoryEntries = fs.readdirSync(resolvedDirectory, {
      withFileTypes: true,
    });
  } catch (error) {
    return {
      directory: resolvedDirectory,
      exists: true,
      exactFileSet: sortedArtifactNames(),
      entries,
      buffers,
      mismatches: [
        mismatch('output-directory-read-failed', {
          path: normalizeRelative(resolvedDirectory),
          error: error?.code ?? null,
        }),
      ],
    };
  }
  const names = directoryEntries.map((entry) => entry.name).sort();
  const expected = sortedArtifactNames();
  for (const name of names) {
    if (!expected.includes(name)) {
      mismatches.push(mismatch('unexpected-output-entry', { name }));
    }
  }
  for (const name of expected) {
    if (!names.includes(name)) {
      mismatches.push(mismatch('missing-output-entry', { name }));
    }
  }
  for (const name of expected) {
    const absolutePath = path.join(resolvedDirectory, name);
    let fileStat;
    try {
      fileStat = fs.lstatSync(absolutePath);
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        mismatches.push(mismatch('output-entry-stat-failed', {
          name,
          error: error?.code ?? null,
        }));
      }
      continue;
    }
    if (fileStat.isSymbolicLink() || !fileStat.isFile()) {
      mismatches.push(mismatch('output-entry-not-regular-file', {
        name,
        symbolicLink: fileStat.isSymbolicLink(),
        directory: fileStat.isDirectory(),
        regularFile: fileStat.isFile(),
      }));
      continue;
    }
    const buffer = fs.readFileSync(absolutePath);
    buffers.set(name, buffer);
    entries.push(fileIdentity(name, buffer));
  }
  entries.sort((left, right) => left.path.localeCompare(right.path));
  return {
    directory: resolvedDirectory,
    exists: true,
    exactFileSet: expected,
    entries,
    buffers,
    mismatches,
  };
}

export function verifyRfW049OutputDirectory(
  directory,
  { bundle = createRfW049Bundle() } = {},
) {
  const inspected = inspectRfW049OutputDirectory(directory);
  const mismatches = [...inspected.mismatches];
  if (inspected.mismatches.length === 0) {
    for (const name of sortedArtifactNames()) {
      const expectedBuffer = bundle.files.get(name);
      const actualBuffer = inspected.buffers.get(name);
      if (!expectedBuffer || !actualBuffer) {
        mismatches.push(mismatch('artifact-missing-for-comparison', { name }));
        continue;
      }
      if (!actualBuffer.equals(expectedBuffer)) {
        mismatches.push(mismatch('artifact-bytes-mismatch', {
          name,
          expectedSha256: sha256(expectedBuffer),
          actualSha256: sha256(actualBuffer),
        }));
      }
    }
  }
  let parsedManifest = null;
  const manifestBuffer = inspected.buffers.get(MANIFEST_FILE);
  if (manifestBuffer) {
    try {
      parsedManifest = JSON.parse(manifestBuffer.toString('utf8'));
    } catch (error) {
      mismatches.push(mismatch('manifest-invalid-json', {
        error: error.message,
      }));
    }
  }
  if (parsedManifest) {
    if (parsedManifest.schema !== RF_W049_MANIFEST_SCHEMA) {
      mismatches.push(mismatch('manifest-schema-mismatch'));
    }
    if (!isDeepStrictEqual(
      parsedManifest.exactFileSet,
      sortedArtifactNames(),
    )) {
      mismatches.push(mismatch('manifest-exact-set-mismatch'));
    }
    if (
      parsedManifest.selfExcluded !== MANIFEST_FILE
      || parsedManifest.outputsExcludeManifestHash !== true
    ) {
      mismatches.push(mismatch('manifest-self-exclusion-mismatch'));
    }
    if (!Array.isArray(parsedManifest.files)) {
      mismatches.push(mismatch('manifest-files-not-array'));
    } else {
      if (!isDeepStrictEqual(
        parsedManifest.files.map((entry) => entry.path),
        sortedContentNames(),
      )) {
        mismatches.push(mismatch('manifest-files-order-mismatch'));
      }
      if (parsedManifest.files.some((entry) => (
        entry.path === MANIFEST_FILE
      ))) {
        mismatches.push(mismatch('manifest-includes-self-hash'));
      }
      const diskManifestSha256 = sha256(manifestBuffer);
      if (
        manifestBuffer.toString('utf8').includes(diskManifestSha256)
      ) {
        mismatches.push(mismatch('manifest-self-hash-violation'));
      }
      for (const entry of parsedManifest.files) {
        const buffer = inspected.buffers.get(entry.path);
        if (!buffer) {
          mismatches.push(mismatch('manifest-listed-file-missing', {
            path: entry.path,
          }));
          continue;
        }
        const identity = fileIdentity(entry.path, buffer);
        if (identity.bytes !== entry.bytes) {
          mismatches.push(mismatch('manifest-listed-bytes-mismatch', {
            path: entry.path,
          }));
        }
        if (identity.lines !== entry.lines) {
          mismatches.push(mismatch('manifest-listed-lines-mismatch', {
            path: entry.path,
          }));
        }
        if (identity.sha256 !== entry.sha256) {
          mismatches.push(mismatch('manifest-listed-sha256-mismatch', {
            path: entry.path,
          }));
        }
      }
    }
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    inspected,
    manifest: parsedManifest,
  };
}

function assertOwnedTemporaryPath(targetPath, parentPath) {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedParent = path.resolve(parentPath);
  requireCondition(
    path.dirname(resolvedTarget) === resolvedParent
      && path.basename(resolvedTarget).startsWith('.rf-w049-'),
    `拒绝清理非受控临时路径 ${resolvedTarget}`,
  );
}

export function writeRfW049Artifacts(
  directory,
  { bundle = createRfW049Bundle() } = {},
) {
  validateRfW049Bundle(bundle);
  const resolvedDirectory = path.resolve(directory);
  let existingStat = null;
  try {
    existingStat = fs.lstatSync(resolvedDirectory);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (
    existingStat
    && (existingStat.isSymbolicLink() || !existingStat.isDirectory())
  ) {
    throw new Error('RF-W049 QA: 输出路径必须是真实目录');
  }
  const parent = path.dirname(resolvedDirectory);
  fs.mkdirSync(parent, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parent, '.rf-w049-stage-'),
  );
  let backupDirectory = null;
  try {
    for (const name of sortedArtifactNames()) {
      fs.writeFileSync(
        path.join(stageDirectory, name),
        bundle.files.get(name),
      );
    }
    if (existingStat) {
      backupDirectory = fs.mkdtempSync(
        path.join(parent, '.rf-w049-backup-'),
      );
      fs.rmdirSync(backupDirectory);
      fs.renameSync(resolvedDirectory, backupDirectory);
    }
    try {
      fs.renameSync(stageDirectory, resolvedDirectory);
    } catch (error) {
      if (backupDirectory && fs.existsSync(backupDirectory)) {
        fs.renameSync(backupDirectory, resolvedDirectory);
        backupDirectory = null;
      }
      throw error;
    }
    if (backupDirectory) {
      assertOwnedTemporaryPath(backupDirectory, parent);
      fs.rmSync(backupDirectory, { recursive: true, force: true });
      backupDirectory = null;
    }
  } catch (error) {
    if (fs.existsSync(stageDirectory)) {
      assertOwnedTemporaryPath(stageDirectory, parent);
      fs.rmSync(stageDirectory, { recursive: true, force: true });
    }
    throw error;
  }
  const inspected = inspectRfW049OutputDirectory(resolvedDirectory);
  requireCondition(
    inspected.mismatches.length === 0,
    `写入后 exact-set 回读失败: ${JSON.stringify(inspected.mismatches)}`,
  );
  return {
    written: true,
    directory: resolvedDirectory,
    inspected,
    manifest: JSON.parse(
      inspected.buffers.get(MANIFEST_FILE).toString('utf8'),
    ),
  };
}

export function runRfW049LiveAudit({
  bundle = createRfW049Bundle(),
} = {}) {
  assertRfW049ContractInvariants(bundle.contract);
  assertRfW049ResidualRegisterInvariants(
    bundle.residualRegister,
    bundle.contract,
  );
  return {
    schema: RF_W049_QA_SCHEMA,
    status: 'passed-static-frozen-alignment-runtime-open',
    workItem: RF_W049_WORK_ITEM,
    issue: RF_W049_ISSUE,
    issueNumber: RF_W049_ISSUE_NUMBER,
    issueStatus: RF_W049_ISSUE_STATUS,
    round: RF_W049_ROUND,
    date: RF_W049_DATE,
    staticOnly: true,
    runtimeExecutionClaim: false,
    originalParityClaim: false,
    productIntegrationApplied: false,
    summary: {
      assertionsPassed: bundle.evaluation.assertionsPassed,
      assertionsTotal: bundle.evaluation.assertionsTotal,
      ...bundle.contract.summary,
      residualCount: bundle.residualRegister.summary.residualCount,
      residualOpenCount: bundle.residualRegister.summary.openCount,
      priorResidualFamilyCount:
        bundle.residualRegister.summary.priorFamilyCount,
      priorResidualEntryCount:
        bundle.residualRegister.summary.priorResidualEntryCount,
      inputFileCount: bundle.contract.inputs.exactFileCount,
      inputBytes: bundle.contract.inputs.aggregateBytes,
      inputAggregateSha256:
        bundle.contract.inputs.aggregateManifestSha256,
      manifestSha256: sha256(bundle.manifestBuffer),
    },
    activeSet: bundle.contract.activeSet,
    terrainAuthority: {
      rows: bundle.contract.terrainAuthority.rows,
      authoritativeZeroZoneIds:
        bundle.contract.terrainAuthority.authoritativeZeroZoneIds,
      heightOnlyRecoveryNotPromotedIds:
        bundle.contract.terrainAuthority
          .heightOnlyRecoveryNotPromotedIds,
    },
    routes: bundle.contract.routes,
    waterSummary: bundle.contract.water.summary,
    bridgeSemantics: bundle.contract.bridgeSemantics,
    runtimeBoundary: bundle.contract.runtimeBoundary,
    residuals: bundle.residualRegister.residuals,
    workRecord: bundle.workRecord.identity,
    assertions: bundle.evaluation.assertions,
  };
}

export function parseRfW049QaArgs(argv) {
  if (argv.length === 0) return { mode: 'audit' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--write') return { mode: 'write' };
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--json') return { mode: 'json' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/qa-rf-w049-active-zone-grounding.mjs [--write|--verify|--json|--help]',
    '',
    '  无参数   只读复算冻结证据并输出摘要',
    '  --write  确定性写入 4 文件 exact-set 并立即回读校验',
    '  --verify 只读校验输出目录、manifest 与内存独立重建',
    '  --json   输出审计 JSON，不写盘',
    '  --help   显示帮助',
    '',
  ].join('\n');
}

function liveAuditText(audit) {
  const summary = audit.summary;
  return [
    '[qa-rf-w049-active-zone-grounding] live-audit-pass',
    `assertions=${summary.assertionsPassed}/${summary.assertionsTotal}`,
    `inputs=${summary.inputFileCount},bytes=${summary.inputBytes},sha256=${summary.inputAggregateSha256}`,
    `active=17,outdoor:6,interior:11,canonical:9,alias:2,shadow420:excluded`,
    `terrain=present:13,missing:4,authZero:410,heightOnlyNotPromoted:220/320`,
    `models=12000/1048758/727206,used:172,activeRoute:12226/1075832/751446`,
    `tob=1183/904/899/5/279`,
    `w036=raw:13272,mapped:12873,mismatch:4558,anchored:3675,source:883`,
    `interior=overlap:2760,overflow:10,type4:64,npcOver10:17,patrolOver10:1`,
    `routes=17,villages:3,edges:18,tickets:1/2`,
    `water=covered:4,manifestOnly:2,notApplicable:11,uncovered:13`,
    `bridge=52/25,labels:null,collision:5426/5115/311,templates:510,instances:12339`,
    `issue=${audit.issue},issueNumber=${String(audit.issueNumber)},runtimeExecutionClaim=false,originalParityClaim=false`,
    `residuals=${summary.residualCount},open:${summary.residualOpenCount},priorFamilies:${summary.priorResidualFamilyCount}/${summary.priorResidualEntryCount}`,
    '',
  ].join('\n');
}

export function runRfW049QaCli(
  argv = process.argv.slice(2),
  directory = RF_W049_OUTPUT_DIRECTORY,
  cliOptions = {},
) {
  let options;
  try {
    options = parseRfW049QaArgs(argv);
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
    const bundle = createRfW049Bundle(cliOptions);
    const audit = runRfW049LiveAudit({ bundle });
    if (options.mode === 'json') {
      return {
        exitCode: 0,
        stdout: `${JSON.stringify(audit, null, 2)}\n`,
        stderr: '',
      };
    }
    if (options.mode === 'verify') {
      const verified = verifyRfW049OutputDirectory(directory, { bundle });
      if (verified.status !== 'verified') {
        return {
          exitCode: 1,
          stdout: '',
          stderr: [
            '[qa-rf-w049-active-zone-grounding] verify-failed',
            JSON.stringify(verified.mismatches, null, 2),
            '',
          ].join('\n'),
        };
      }
      const manifestBuffer = verified.inspected.buffers.get(MANIFEST_FILE);
      return {
        exitCode: 0,
        stdout: [
          liveAuditText(audit),
          '[qa-rf-w049-active-zone-grounding] verify-pass',
          `exactFiles=${RF_W049_VERIFIER_ARTIFACT_NAMES.length}`,
          `directory=${normalizeRelative(path.relative(repoRoot, path.resolve(directory)))}`,
          `manifest.sha256=${sha256(manifestBuffer)}`,
          '',
        ].join('\n'),
        stderr: '',
      };
    }
    if (options.mode === 'write') {
      const written = writeRfW049Artifacts(directory, { bundle });
      const verified = verifyRfW049OutputDirectory(directory, { bundle });
      if (verified.status !== 'verified') {
        throw new Error(JSON.stringify(verified.mismatches));
      }
      const manifestBuffer = verified.inspected.buffers.get(MANIFEST_FILE);
      return {
        exitCode: 0,
        stdout: [
          liveAuditText(audit),
          '[qa-rf-w049-active-zone-grounding] write-readback-pass',
          `exactFiles=${RF_W049_VERIFIER_ARTIFACT_NAMES.length}`,
          `directory=${normalizeRelative(path.relative(repoRoot, written.directory))}`,
          `manifest.sha256=${sha256(manifestBuffer)}`,
          '',
        ].join('\n'),
        stderr: '',
      };
    }
    return {
      exitCode: 0,
      stdout: liveAuditText(audit),
      stderr: '',
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[qa-rf-w049-active-zone-grounding] qa-failed',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW049QaCli();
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
