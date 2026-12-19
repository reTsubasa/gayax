# RF-W064：portal_1 静态资产管线与四 direct 门绑定

- 工作项：`RF-W064`；Issue：`#183`；优先级：`P0`；轮次：`171`
- 日期：`2026-12-20`
- 状态：静态资产归档、allowlist、模型/贴图路由、`G09/G15/G19/G24` direct 门绑定与 fail-closed 边界已闭合；运行态保持 `blocked/open`
- 只读边界：本轮没有联网、SSH、访问生产数据库、修改版本号、`CHANGELOG`、共享索引、冻结上游报告、`E182/E184/W062` 文件或 `world-renderer.js` 粒子运行态；没有执行 Git/GitHub 写操作，也没有派生子 Agent。

> [!summary]
> `portal_1` 已按原版 NIF、PNG 与 `noconvert` 证据进入静态资产管线，输出严格 metadata-only 包，不导出任何可渲染 primitive。只有 `G09/G15/G19/G24` 四扇经 `E165` direct TOB 证据确认的门绑定 `portal_1`；其余 32 门保持 `es_portal=6`、`ge_portal=26`，未发生误绑。全部 36 门继续 `visible=false`、`visibleInWorld=false`、`renderData=0`，renderer 对合法 `portal_1` 包返回 `blocked`，对伪造 renderable 包 fail-closed，不进入 GPU 队列，也不会回退到程序化门或 `ge_portal`。

## 1. 原版证据与口径

### 1.1 源文件与导入身份

| 证据 | 路径 / 索引 | 精确值 |
| --- | --- | --- |
| 原版 NIF | `gayax-web/imports/gayax-portal-assets/source/nif/portal_1.nif` | 582,544 B；SHA-256 `1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a`；24 blocks |
| 原版 PNG | `gayax-web/imports/gayax-portal-assets/source/png/portal_1_00.png` | 6,368 B；64×64；8-bit RGBA；SHA-256 `cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f` |
| `noconvert` | index `3` | `3 portal_1.NIF ani` |
| 源贴图身份 | `portal_1_00.dds` → `portal_1_00.png` | PNG IHDR：width=64、height=64、bitDepth=8、colorType=6、compression=0、filter=0、interlace=0 |

### 1.2 输出 artifact pins

| Artifact | 路径 | 字节 | SHA-256 |
| --- | --- | ---: | --- |
| metadata-only 模型 | `gayax-web/imports/gayax-portal-assets/models/portal_1.json` | 12,205 | `675d5111f6a63610177ae157c0b694436cb028cd63572c40ca94b0c53704b98c` |
| 归档贴图 | `gayax-web/imports/gayax-portal-assets/textures/portal_1_00.png` | 6,368 | `cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f` |

### 1.3 NIF block 与 metadata-only 约束

- `portal_1.json` 为 `packageKind=portal1-metadata-only`、`metadataOnly=true`、`runtimeEligibility=blocked`、`runtimeBlockReason=PORTAL_1_RUNTIME_BLOCKED_METADATA_ONLY`；`primitiveCount=0`、`vertexCount=0`、`triangleCount=0`、`bounds=null`、`runtimePlacement=null`、`runtimeReady=false`。
- block 8：`Plane`，4 vertices / 2 triangles，`renderable=false`，仅保留为 `collision-candidate-diagnostic-only`，不得伪造成 renderable primitive 或权威碰撞。
- block 16/17/23：粒子 shape/controller/data 仍为 `open`；controller 记录 8,060 slots，其中 active 1,279、nonzero 1,315、zero 6,745；payload 322,554 B，SHA-256 `f7ac57fc88a35f55de89855c448d48c69b0a229747800be570b896da8f52df4d`。粒子 data 为 8,060 vertices / 0 triangles，`particlePlaybackEnabled=false`。
- block 18：GrowFade 指向 block 17，`grow=fade=0.3333333432674408`，payload 16 B，SHA-256 `baf065e33702fd71e5c0f7a7d63dc5c35bb8474b88c6ff243a2de6640d032561`，`runtimeStatus=open`。
- 所有运行态 claim 显式固定为 false：`visible`、`animated`、`collisionClosed`、`eventClosed`、`landingClosed`、`reconnectClosed`；未知或闭合口径均由契约拒绝。

## 2. 实施变更

### 2.1 新增契约与 verifier

- `gayax-web/public/rf-w064-portal1-direct-gate-contract.js`
  - 固定原版 NIF/PNG/noconvert/block/controller/GrowFade/particle 及四条 direct 门 pins。
  - 固定 `portal_1.json` 与 `portal_1_00.png` 的字节数和 SHA-256。
  - 强化 `validatePortal1MetadataOnlyPackage()`：逐字段校验四条 direct binding（含 `sourceZoneId/recordIndex/rawRecordSha256/source`）、运行态资格/阻断原因、模型角色、放置边界、动画状态、claims 与 `runtimeBoundaries`。
  - 提供 `resolvePortal1DirectGateBinding()`、`assertPortal1MetadataOnlyPackage()`、`assertRfW064RuntimeBoundary()` 等 fail-closed 入口。
- `gayax-web/scripts/verify-rf-w064-portal1-direct-gate-static-pipeline.mjs`
  - 验证原版输入、归档完整集合、四门精确映射、36 门分布、renderer blocked 状态、路由 200/404/503 与 output exact-set/readback。
- `gayax-web/scripts/qa-rf-w064-portal1-direct-gate-static-pipeline.mjs`
  - 可执行 `--write` / `--verify`，生成并就磁盘读回 5 个 output artifact。

### 2.2 资产与门控主链路

- `gayax-web/scripts/import-gayax-portal-assets.js`
  - 接入 `portal_1` metadata-only 生成、原版输入 pins、输出 artifact pins、重复 NIF/PNG/model 检查及 blocked 边界。
  - 正式归档重跑摘要：packages `3`、sourceEntries `26`、parsedModelNifs `3`、models `3`、modelsWithPrimitives `2`、primitives `4`、vertices `991`、triangles `1,210`、textures `5`、sourceShapes `44`、sourceVertices `9,301`、sourceTriangles `1,448`、skippedShapes `40`。
- `gayax-web/src/portal-assets.js`
  - 模型 allowlist 精确为 `es_portal/ge_portal/portal_1`；纹理 allowlist 精确为 5 张 PNG。
  - 每次读取完整校验 metadata/manifest、精确文件集合、字节数与 SHA-256、PNG IHDR、模型身份、`portal_1` 源 pins、metadata/manifest 交叉引用和 metadata-only 契约。
  - 统一抛出 `PortalAssetIntegrityError` 及细分错误码，避免缺失、替换、重复或伪造资产静默降级。
- `gayax-web/src/server.js`
  - 模型 / 贴图路由支持 `portal_1.json`、`portal_1_00.png`；HEAD 与 GET 行为一致。
  - `PortalAssetIntegrityError` 统一映射为 HTTP `503` 与 `PORTAL_ASSET_INTEGRITY_FAILED`。
  - 新增 `portalAssetOptions` 注入入口，供隔离篡改归档测试验证 fail-closed，不影响默认服务路径。
- `gayax-web/src/worlds.js`
  - 仅当 `(zoneId, destinationZoneId, routeZpid)` 与四门 direct pins 精确一致时绑定 `portal_1`。
  - `portal_1` direct 门固定：`modelSelectionSource='e165-direct-tob-type6-active-zoningpoint'`、`modelSelectionPolicy='original-direct-tob-type6-active-zoningpoint'`、`originalJoinStatus='e165-static-direct-binding-evidenced'`、`animationStatus='metadata-only-runtime-blocked'`、`runtimeVisibilityStatus='open-runtime-unobserved'`、`fallbackModelId=null`、`proceduralFallbackVisualSource=null`。
  - 实测 36 门分布为 `portal_1=4`、`es_portal=6`、`ge_portal=26`；全部 `visible=false`、`visibleInWorld=false`、`renderData=0`。
- `gayax-web/public/world-renderer.js`
  - 支持 `portal_1.json` / `portal_1_00.png` 路径；显式非法 `modelAssetId` 返回 `null`，不再静默换成 `es_portal/ge_portal`；无显式 ID 时保留旧 exact-anchor 兼容分支。
  - `requestPortalModel()` 调用 `assertPortal1MetadataOnlyPackage()`；合法 `portal_1` 包标记为 `blocked`，不请求贴图、不加入 GPU 队列；伪造 renderable 包透传 `PORTAL_1_FORGED_RENDERABLE_REJECTED`。
  - `drawPortals()` 将 blocked 门计入 `stats.blocked/blockedReasons` 并跳过，不进入 `fallbackPortals`，不会 procedural fallback。
  - 未修改粒子运行态逻辑；未改 `resolvePortalPlacement()` 的默认计算。

### 2.3 测试更新与新增

- 更新既有回归：
  - `gayax-web/test/portal-assets.test.js`
  - `gayax-web/test/portal-assets-api.test.js`
  - `gayax-web/test/portal-gates.test.js`
  - `gayax-web/test/world-renderer.test.js`
- 新增专项测试：
  - `gayax-web/test/rf-w064-portal1-direct-gate-static-pipeline.test.js`

## 3. 四 direct 门映射

| Gate | Zone → Destination | Route ZPID | Source TOB | Model | visible | visibleInWorld | renderData |
| --- | --- | ---: | --- | --- | --- | --- | ---: |
| `G09` | `199 → 299` | 43 | `z103:411` | `portal_1` | false | false | 0 |
| `G15` | `299 → 199` | 44 | `z203:28` | `portal_1` | false | false | 0 |
| `G19` | `299 → 399` | 49 | `z203:453` | `portal_1` | false | false | 0 |
| `G24` | `399 → 299` | 50 | `z303:75` | `portal_1` | false | false | 0 |

- 四门 raw TOB 记录哈希依次为：
  - G09：`ea90a17082017c7c96bf4cf6afe8e2d4a512fd871c56f0ee09eb9d1e67684f14`
  - G15：`ea7e5731dff600c54dbace57a8a5f87b7a7dabdb0721e81976074f149f56f3cd`
  - G19：`ebdf4e105b4e399e62209266c33caab4fe07f41ef0c9dba0e3870d4d2dd29050`
  - G24：`0a4d2dd87f57d680fb4433163d10ff127caa9c1934ee88aa21028fcc7e71b7e4`
- 非 direct 门误绑计数为 `0`；模拟非 direct 误绑被 `PORTAL_1_NON_DIRECT_GATE_FORBIDDEN` 拒绝。
- 其余 32 门保持原选择策略：6 个 exact-anchor `es_portal` 与 26 个无证据 `ge_portal` 不被本切片覆盖或重写。

## 4. fail-closed 负例覆盖

`boundary-checks.json` 固化 19 个负例，全部符合预期拒绝行为：

| 分组 | 负例 |
| --- | --- |
| 输入 / artifact 缺失与篡改 | `missing-source-nif`、`missing-source-png`、`missing-model-artifact`、`model-hash-mismatch`、`model-size-mismatch`、`png-ihdr-mismatch` |
| 身份 / 集合错误 | `wrong-model-package`、`duplicate-model-entry`、`forged-ge-portal-identity-masquerade`、`forged-ge-portal-texture-masquerade` |
| 伪造 renderable / block8 | `forged-renderable-archive-model`、`forged-renderable-archive-binding`、`forged-renderable-package-validator`、`forged-block8-collision-plane` |
| 伪造运行态 / 错绑 | `forged-runtime-claim-archive`、`forged-runtime-visibility-closure`、`forged-direct-gate-binding-pin`、`non-direct-gate-misbind` |
| allowlist 与 HTTP | `unknown-model-and-texture-allowlist`；未知模型/贴图 `404`，篡改归档 manifest/model/texture 三路均 `503 PORTAL_ASSET_INTEGRITY_FAILED` |

- 正常路由：manifest / model / texture 均 `200`，model 与 texture 的 HEAD 为 `200` 且 `Content-Length` 分别为 12,205 / 6,368；未知模型与贴图均 `404 NOT_FOUND`。
- 篡改归档：manifest / model / texture 三路均 `503`，错误码均为 `PORTAL_ASSET_INTEGRITY_FAILED`。

## 5. 输出 artifact、哈希与校验

- 输出目录：`gayax-web/output/rf-w064-portal1-direct-gate-static-pipeline/`
- exact 文件集合为 5 个；`manifest.json` 自排除（`fileCount=4`、`selfExcluded=true`），连同 manifest 共 5 个文件：

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `asset-evidence.json` | 10,535 | `65ed1d63aae14463c9227c76bb6161b6a46571f6c7655dd42589a1b260da16cb` |
| `boundary-checks.json` | 9,740 | `770e5001d84a0f7696505f0c3665aa80217214abc3c2597ba1335fb9087f05bb` |
| `gate-bindings.json` | 29,501 | `2de8fd192ec8b704247d76319eac806359d6018b5215a1f259d2e5360913bd54` |
| `report.md` | 4,990 | `e197fead6c81db3c19a65cedfb9c6fbe09f35386cbc925355a56c32ed91e8371` |
| `manifest.json` | 1,069 | `74d52bcf6b73ce1b6cac637b8e2a2e1eaa2622142567872eeb52375ed8da4702` |

- `asset-evidence.json`、`boundary-checks.json`、`gate-bindings.json`、`report.md` 合计 `54,766 B`；`manifest.json` 记录上述四文件大小、行数与哈希并自排除。
- QA 固化断言：`assertionCount=16`、`negativeCaseCount=19`；全部 16 条断言为 true，19 个负例全部 rejected。
- `qa --write` 完成正式写出与读回，`exact-output-readback=true`；`qa --verify` 与 `verifier --verify` 均以 `mismatches=0` 核验磁盘内容。

## 6. 验证结果

### 6.1 专项与相邻回归

- `node --test --test-reporter=spec test/rf-w064-portal1-direct-gate-static-pipeline.test.js`：**8/8 PASS**（9.0 s）。
- 五文件定向回归（`portal-assets`、`portal-assets-api`、`portal-gates`、`world-renderer`、`rf-w064...`）：**55/55 PASS**（Node 报告 14.336 s，进程墙钟 14.607 s）。

### 6.2 QA / verifier

- `node scripts/qa-rf-w064-portal1-direct-gate-static-pipeline.mjs --write`：完成 16/16 assertions、19 个负例、正常路由 200/200/200、篡改路由 503/503/503、exact 5 文件写入与读回。
- `node scripts/qa-rf-w064-portal1-direct-gate-static-pipeline.mjs --verify`：exit `0`，`readback-match`、`exactFiles=5`、`mismatches=0`、`assertions=16/16`、`negativeCases=19`、`gates=portal1:4,es:6,ge:26`、`visible=0`、`renderData=0`、`portal1=renderable:0/0,particles:1279/8060`、`routes=normal:200/200,tampered:503`（6.802 s）。
- `node scripts/verify-rf-w064-portal1-direct-gate-static-pipeline.mjs --verify`：exit `0`，`readback-match`、`exactFiles=5`、`mismatches=0`、`assertions=16/16`、`negativeCases=19`、`gates=portal1:4,es:6,ge:26`、`visible=0`、`renderData=0`、`portal1=renderable:0/0,particles:1279/8060`、`routes=normal:200/200,tampered:503`（6.835 s）。
- manifest SHA-256：`74d52bcf6b73ce1b6cac637b8e2a2e1eaa2622142567872eeb52375ed8da4702`。

## 7. 运行态 open 余项与边界

- `portal_1` 可见性仍为 `open-runtime-unobserved`；metadata-only 归档与 `blocked` renderer 状态不构成可见闭合。
- 粒子 controller（block 17）、particle data（block 23）和 GrowFade（block 18）均保持 `open`；未实现或声称粒子仿真播放、GrowFade 求值/排序、动态动画闭合。
- 权威碰撞、逐门 Event 绑定、在线落点、重连均保持 `open-runtime-unobserved`；block 8 仅作碰撞候选诊断，不构成碰撞闭环。
- 模型 origin、轴向、缩放与权威接地仍 open；`portal_1` 的 `placementSource='web-replica-temporary'`、`runtimePlacement=null`，不声称放置闭合。
- 6 个 exact-anchor `es_portal` 与 26 个无证据 `ge_portal` 的启发式边界不属于本切片闭合范围。
- 保留 upstream open 项：`E165-R01` 与 `RF-W040-R01..R14`。
- 本切片不修改共享索引、版本号、`CHANGELOG`、release map、冻结上游报告或 `E182/E184/W062` 文件。

### 7.1 历史 verifier 基线漂移说明

`portal_1` 正式进入 allowlist / 归档并收紧 metadata-only 契约后，旧快照出现预期基线漂移。本轮已只读复跑 6 个旧测试文件，合计 53 项中 18 PASS / 35 FAIL；全部失败均由当前产品/归档 pin 与旧快照差异触发，不应通过修改上游证据或重新 pin 来“修绿”：

- `test/e141-portal-gate-resource-binding-closure.test.js`：**0/10**，metadata 实际 53,234 B / 旧 pin 43,625 B。
- `test/e145-portal-runtime-evidence-closure.test.js`：**0/10**，同一 metadata 字节 pin 漂移（53,234 / 43,625）。
- `test/e150-e145-portal-history.test.js`：**13/13 PASS**；冻结历史归档仍可读回。
- `test/e155-portal-static-binding.test.js`：**0/9**，`worlds.js` 实际 34,930 B / 旧 pin 33,415 B。
- `test/e165-portal-gate-service-matrix.test.js`：**0/4**，portal asset manifest 实际 53,234 B / SHA-256 `095c4183dc52df11156f076e3e79093e4a4d38102fb96f40789823cdcd41e13f` 与旧 pin 不一致。
- `test/rf-w039-portal-runtime-admission.test.js`：**5/7**；2 项旧口径失败，分别期待四 direct 门仍为 `ge_portal`、以及期待 `archivedModelJsonExists=false`，当前合法结果已是 `portal_1` 与 `archivedModelJsonExists=true`。
- 相关旧 verifier 入口：`verify-e141-*`、`verify-e155-*`、`qa/verify-e165-*`、`verify-rf-w039-*`；旧快照字段位于 `gayax-web/src/portal1-particle-contract.js` 与 `gayax-web/src/portal-runtime-admission.js`。

本轮保持全部冻结上游报告、旧脚本与旧告警不变；后续是否迁移历史基线由维护者单独决策。

## 8. 复跑命令与版本建议

```powershell
cd gayax-web
node --test --test-reporter=spec `
  test/portal-assets.test.js `
  test/portal-assets-api.test.js `
  test/portal-gates.test.js `
  test/world-renderer.test.js `
  test/rf-w064-portal1-direct-gate-static-pipeline.test.js
node scripts/qa-rf-w064-portal1-direct-gate-static-pipeline.mjs --verify
node scripts/verify-rf-w064-portal1-direct-gate-static-pipeline.mjs --verify
```

- 版本建议仅作为后续发布流程输入：本轮属于 P0 静态资产管线与 fail-closed 行为补齐，建议由维护者评估 patch 级发布；本轮不自行修改版本号或 `CHANGELOG`。
