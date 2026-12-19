---
title: "RF-W036 Issue #113 17 Active Zone 场景接地分类批准矩阵与 Chromium 对齐"
date: 2026-12-19
status: classification-and-chromium-diagnostics-closed-runtime-correction-blocked
workItem: RF-W036
issue: 113
mappedRelease: pending-root-release
releaseStatus: proposed-not-integrated
activeZones: 17
auditedOutdoorZones: 6
explicitlyUnauditedInteriors: 11
rawModernRecords: 13272
mappedSceneRecords: 12873
rawExceptions: 23
diagnosticOnlyRecords: 376
groundingMismatchCandidates: 4558
browserScenarios: 4
browserScenarioChecks: 64
verifierAssertions: 349
exactFiles: 9
unitTests: 4
adjacentRegressionTests: 78
runtimeCorrectionApproved: false
runtimeCorrectionApplied: false
assetRelocationApplied: 0
defaultPlacementPolicyChanged: false
manifestSha256: e5c8ed1f29938fab714a0d4047decb02d299bdf35ba16e0f8087c88240a65d5e
residuals:
  - RF-W036-R01
  - RF-W036-R02
  - RF-W036-R03
  - RF-W036-R04
  - RF-W036-R05
  - RF-W036-R06
  - RF-W036-R07
  - RF-W036-R08
tags:
  - gayax
  - rf-w036
  - scene-grounding
  - active-zone
  - chromium
  - swiftshader
  - map-qas
  - forward
---

# 2026-12-19-107：RF-W036 17 Active Zone 场景接地分类批准矩阵与 Chromium 对齐

> [!summary]
> 针对 Issue `#113 / RF-W036`，在地图基础最高优先级下完成 17 Active Zone 场景接地的**分类批准矩阵、失败闭合门禁、Active17 显式 null 边界与 fresh Chromium 运行诊断**。
>
> 6 个已映射户外区的 raw / mapped / raw exceptions / diagnostic 精确闭合为 **13,272 / 12,873 / 23 / 376**；11 个 Active Interior（`120/121/122/131/220/221/222/320/321/322/520`）保持显式 `null`，不得写成 0 或已覆盖。4,558 条接地 mismatch 候选被分解为 `3,675 terrain-anchored-origin + 883 source-elevation-authoritative`；桥相关 52、AABB 重叠 609、NPC over10 1,056、巡逻 over10 4 均有具名残余。
>
> 真实 headless Chrome `159.0.8154.112` + SwiftShader 在 `1440×900` 下连续双跑完成 4/4 场景：499 国界、410 自由城市妮塔、299 辽野之国、199 北海之国 bridge05。每场景 16/16 检查全通过，五类错误严格为 `0/0/0/0/0`；9 文件 exact-set 在两次 `--write` 后逐字节一致。独立 verifier **349/349** checks、`mismatches=0`；专项测试 **4/4 PASS**；相邻 7 文件回归 **78/78 PASS**。
>
> 所有落点与批准结果永久保持 `runtimeCorrectionApproved=false / runtimeCorrectionApplied=false / assetRelocationApplied=0 / defaultPlacementPolicyChanged=false`。本切片只完成分类、门禁与当前 Web 的 C 级运行诊断，**不是**原版 1:1 落点证明、可见穿模责任裁定或运行态高度修正；`RF-W036-R01..R06/R08` 继续 open，`RF-W036-R07` 仅关闭当前 Web 的 Chromium 诊断缺口。

## 1. 本轮范围与硬边界

| 项目 | 结果 | 说明 |
| --- | --- | --- |
| 17 Active Zone | 6 已映射 + 11 显式未审计 | 未映射室内区必须继续为 `null` |
| 原版静态分类 | 11 类完整覆盖 | 未知 TOB type 走 fail-closed，不继承默认策略 |
| Chromium 运行诊断 | 4/4 场景通过 | 只证明当前 Web 场景可加载、可绘制、无五类错误 |
| 运行态修正 | **0** | 不改高度、不重排资产、不改 pivot、不改默认落点策略 |
| 产品运行时代码 | 未改 | 未触碰 `world-renderer.js`、terrain、movement、collision、NPC resolver、importer 或 canonical 499 |
| 共享发布 | 未改 | 版本、release map、共享索引、Issue 与 Git/GitHub 由 root 独占；本轮无 Git 写操作 |

## 2. 原版证据锚点、实现要求与验收

### 2.1 原版定位

| 类别 / 链路 | 原版定位 | 本轮采用事实 | 仍开放 |
| --- | --- | --- | --- |
| `building`（type2 direct） | `E142`：`FUN_00582f90 / FUN_00583220`；`E131`：`FUN_00582ed0` | 普通 TOB loader 写入 raw client XYZ 并应用 TOB transform；当前 Web 保留源 pivot/elevation | 最终 GPU pivot、三角地形接触、碰撞分支 |
| `bridge`（bridge 子类） | `E142 / E77`；重点实例 `199:z101:414 / building-ge-bridge05` | 桥体不得被强行贴地；必须保留源 transform | 桥墩/支撑面、平台碰撞、原版渲染对照 |
| `environment-group` | `E142`：group0..3 / GOB composition | 组记录由普通 loader 读源位置，GOB 组件组合；当前保留 group 源变换 | GOB 最终组件安装、pivot 与碰撞 |
| `type0-tree` | `E142 / E131`；ordinary loader | raw XYZ 已定位，但当前 Web 地形锚定不能冒充原版行为 | 最终 pivot、锚定 vs 源高程、碰撞/可见接触 |
| `type1-grass` | `E142`；`E88-COR-04`：`FUN_0057cc70` | grass/terrain family metadata 调用地形采样器；不等于 type1 实例完整落点链 | TOB→grass family matrix、最终 pivot/culling/draw |
| `type3-scatter-object` | `E142`；ordinary loader | raw XYZ 已定位；当前 Web 使用 terrain anchor | 最终 object pivot、碰撞与可见接触 |
| `type4-scatter-special` | `E142`：`FUN_00584fd0 / FUN_005834d0`；`FUN_005823b0 / FUN_005843f0` | specials dispatcher 已与 grass/terrain family 4 分离；实际安装矩阵未闭合 | 最终 install transform、pivot/draw、碰撞 |
| `type6-noconvert` | `E142`：`FUN_00584670` | portal/fire 类 noconvert，仅诊断、不渲染 | 独立 portal/fire 运行态 |
| `type7-tree` | `E142`；`0x0058309f..0x005830c0 -> FUN_005749f0` | 准备路径直接调用 `FUN_005749f0`；函数体、输出矩阵和 `PI_F32` 初值未闭合 | 函数体、输出矩阵、BSS 初值、最终 draw/碰撞 |
| `type10-color-effect` | `E142`：`FUN_0057d7b0` | 颜色效果实体，无静态可见网格绑定；仅诊断 | 独立颜色效果运行态 |
| `unknown-tob-type` | 无已恢复 loader / matrix 证据 | 必须 fail-closed，禁止归入 building/scatter 或静默跳过 | loader dispatch、坐标变换、render/collision |

### 2.2 实现要求与验收

1. 每个类别输出 `originalLocator / originalBehavior / requirement / acceptance / downstreamOpen / blocker`，不接受无证据默认落点。
2. 未知 TOB type 返回 `unknown-tob-type-fail-closed`，`failClosed=true`，批准与 relocation 均为 0。
3. 任何分类都不得自动触发高度修改、pivot 重写、资产搬移或碰撞修改；所有 runtime 修正字段固定为 false / 0。
4. 17 Active Zone 中只有 6 个映射户外区可给数值；11 个室内区必须显式 `null`。
5. 浏览器取证只使用 fresh Chromium + 隔离内存 DB 固定角色位置；不得宣称自然漫游、原版像素等价或单帧截图证明穿模。

## 3. 分类批准矩阵

| 类别 | raw | mapped | exceptions | diagnostic | mismatch | 当前 Web 策略 | blocker |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `building` | 749 | 744 | 5 | 0 | 552 | preserve-origin + source elevation | `direct-building-final-render-collision-open` |
| `bridge` | 52 | 52 | 0 | 0 | 52 | preserve-origin，禁止贴地 | `bridge-source-pivot-preserve-proof-open` |
| `environment-group` | 306 | 302 | 4 | 0 | 279 | preserve-origin + source elevation | `environment-group-component-install-open` |
| `type0-tree` | 1,972 | 1,968 | 4 | 0 | 1,444 | preserve-xz-bottom-y + terrain anchor | `type0-tree-downstream-pivot-open` |
| `type1-grass` | 193 | 193 | 0 | 0 | 0 | preserve-xz-bottom-y + terrain anchor | `type1-grass-end-to-end-placement-open` |
| `type3-scatter-object` | 5,053 | 5,051 | 2 | 0 | 278 | preserve-xz-bottom-y + terrain anchor | `type3-scatter-object-downstream-pivot-open` |
| `type4-scatter-special` | 1,083 | 1,075 | 8 | 0 | 118 | preserve-xz-bottom-y + terrain anchor | `type4-specials-install-transform-open` |
| `type6-noconvert` | 10 | 0 | 0 | 10 | 0 | diagnostic-only | `type6-diagnostic-only-not-rendered` |
| `type7-tree` | 3,488 | 3,488 | 0 | 0 | 1,835 | preserve-xz-bottom-y + terrain anchor | `fun-005749f0-downstream-open` |
| `type10-color-effect` | 366 | 0 | 0 | 366 | 0 | diagnostic-only | `type10-diagnostic-only-not-rendered` |
| `unknown-tob-type` | 0 | 0 | 0 | 0 | 0 | fail-closed | `unknown-tob-type-fail-closed` |
| **合计** | **13,272** | **12,873** | **23** | **376** | **4,558** | 全部 blocked | 运行态批准数 **0** |

闭合式：`13,272 = 12,873 + 23 + 376`。

基线不变量：groundedChecked `12,873`、environment `1,098`、vegetation `5,649`、scatter `6,126`、floating `80`、terrain penetration `3,986`、uneven support `3,235`、web transform drift `3,675`、source geometry design `883`、bridge `52`、AABB overlap `609`、NPC over10 `1,056`、patrol over10 `4`。

## 4. Active17 矩阵

| Zone | 类型 | 状态 | raw | mapped | exceptions | diagnostic | mismatch |
| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 120 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 121 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 122 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 131 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 199 | Outdoor | audited-mapped | 4,623 | 4,475 | 12 | 136 | 1,017 |
| 220 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 221 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 222 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 299 | Outdoor | audited-mapped | 3,875 | 3,758 | 4 | 113 | 920 |
| 320 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 321 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 322 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 399 | Outdoor | audited-mapped | 1,701 | 1,612 | 7 | 82 | 759 |
| 410 | Outdoor | audited-mapped | 30 | 30 | 0 | 0 | 8 |
| 499 | Outdoor | audited-mapped | 2,519 | 2,474 | 0 | 45 | 1,632 |
| 520 | Active Interior | explicitly-unaudited | null | null | null | null | null |
| 599 | Outdoor | audited-mapped | 524 | 524 | 0 | 0 | 222 |

`unauditedCountsRepresentZero=false`；11 个 null 不是零值、不是静默忽略，也不是本轮已完成审计。

## 5. Fresh Chromium 运行诊断

### 5.1 固定条件

- 浏览器：Google Chrome `159.0.8154.112`，headless，SwiftShader WebGL。
- 视口：`1440×900`、DPR `1`；固定 rAF 时间戳 `160000`，ramp 24 帧后冻结。
- 服务：每个场景独立隔离内存 SQLite 服务，注册新账号/角色，仅做测试位置 fixture。
- 取证：隐藏 HUD 并阻止其恢复；同冻结帧连续两次截图要求 `changedPixels=0`；非纯色且字节数 ≥ 50,000。
- 失败规则：任一场景、服务、截图、哈希或五类错误失败即停止；写 `gayax-web/output/rf-w036-browser-failure.json`，**不覆盖既有 9 文件主 exact-set**。

### 5.2 四场景结果

| 场景 | Zone / 坐标 | 观察目标 | Base map / Detail | 场景绘制观察 | 截图字节 / 采样色 / SHA-256 | 错误 |
| --- | --- | --- | --- | --- | --- | --- |
| `zone499-guojie` | 499 国界 `(15028,12585)` | 户外斜坡与角色 | 11 层 DDS/DXT1；detail runtime-ready | terrain `16/49`，fallback `0`；env/veg/scatter 全视锥裁剪 | 919,620 B / 2,077 色 / `f8d951cbbd45ab3054e689825b252f6f7aa6bb75cf6b4b2ca3305f8570d0a1b2` | 0/0/0/0/0 |
| `zone410-nita` | 410 自由城市妮塔 `(2500,2500)` | 草地、岩石、树木与角色 | 1 层 DDS/DXT1；detail runtime-ready | terrain `14/49`；env `1/8`、veg `2/9`、scatter `5/13` | 1,183,730 B / 4,239 色 / `2075002470b405a1e43f2b12e5870e35ecceee930fed8581b1f9c7f88a249729` | 0/0/0/0/0 |
| `zone299-village-weiowa` | 299 辽野之国 `(18612,8133)` | 新手村建筑、巨树、NPC 与角色 | 5 层 DDS/DXT1；detail runtime-ready | terrain `15/42`；env `6/384`、veg `6/1,176`、scatter `110/2,198` | 1,148,960 B / 5,168 色 / `126352611564b9fc51b1e402059fe68e8670206903e2b7ff3c6950d8b62d464f` | 0/0/0/0/0 |
| `zone199-bridge-ge-bridge05` | 199 北海之国 `(4739.8,13258.1)` | `199:z101:414 / building-ge-bridge05` | 5 层 DDS/DXT1；detail runtime-ready | targetDrawn `1`；terrain `15/49`；env `2/307`、veg `4/1,607`、scatter `29/2,561`；相机 pitch `0.12` / distance `60` | 1,085,368 B / 5,492 色 / `b730bf91393edff1c5a7bb9991a3b83c653b6f86b684174aee22c49251c74b75` | 0/0/0/0/0 |

四场景权威位置、相机/角色状态、base map 层序、资源加载、角色 `render.fallback=0`、HUD 隐藏（`visibleOverlayCount=0`）、`withinRunPixelDiff.changedPixels=0`、冻结 rAF 与五类错误均由独立 verifier 逐项复算。目视复核确认截图非空、具有真实地形/角色/建筑/桥体画面；该事实只作为 C 级当前 Web 观察，不升级为原版 1:1 证明。

截图哈希：

- `zone499-guojie.png`: `f8d951cbbd45ab3054e689825b252f6f7aa6bb75cf6b4b2ca3305f8570d0a1b2`
- `zone410-nita.png`: `2075002470b405a1e43f2b12e5870e35ecceee930fed8581b1f9c7f88a249729`
- `zone299-village-weiowa.png`: `126352611564b9fc51b1e402059fe68e8670206903e2b7ff3c6950d8b62d464f`
- `zone199-bridge-ge-bridge05.png`: `b730bf91393edff1c5a7bb9991a3b83c653b6f86b684174aee22c49251c74b75`

## 6. 实现摘要

### 6.1 分类与门禁

- `gayax-web/src/environment-layout.js`
  - 新增 `SCENE_GROUNDING_CATEGORY_POLICY`、`SCENE_GROUNDING_UNKNOWN_TOB_TYPE_POLICY`、`SCENE_GROUNDING_TOB_TYPE_CATEGORY_MAP`、`resolveSceneGroundingTobTypePolicy`。
  - 11 类策略逐类保留原版定位、行为、要求、验收、下游开放项与 blocker。
  - 所有类别 `runtimeCorrectionApproved=false`、`runtimeCorrectionApplied=false`、`assetRelocationApproved=false`、`assetRelocationApplied=0`、`defaultPlacementPolicyChanged=false`。
  - type2 按已解析资产区分为 `bridge` / `building`；type6、type10 固定 diagnostic-only；未知类型 fail-closed。
  - 未改既有 TOB/GOB 解析、变换、摆点默认值与旧导出。

### 6.2 矩阵、报告与 Active17

- `gayax-web/src/scene-grounding-attribution-qa.js`
  - 新增 `classifySceneGroundingRecord`、`buildRfW036ClassificationMatrix`、`buildRfW036ActiveZoneMatrix`、`buildRfW036ResidualLedger`、`buildRfW036Report`、`renderRfW036Markdown`、`serializeRfW036Report`。
  - 以 E142/W027 静态归因为输入，完成原始/映射/例外/诊断和按类型、按 Zone、按层、按 mismatch 的闭合。
  - 对 11 个 Active Interior 固化为显式 null；对 6 个 Outdoor 固化审计计数。
  - 未改 RF-W027 既有函数、字段、候选或结论。

### 6.3 Chromium QA 与独立 verifier

- `gayax-web/scripts/qa-rf-w036-scene-grounding-browser.mjs`
  - 四场景固定相机取证、角色/场景/baseMap/clientDetail/scheduler 就绪门禁、五类错误采集、稳定双截图和 exact-set 写入。
  - 写入前先构建并验证 9 文件产物；失败不回退旧图、不清空主输出，另写具名 failure artifact。
  - 成功完成后移除 failure artifact。
- `gayax-web/scripts/verify-rf-w036-scene-grounding-alignment.mjs`
  - 独立复算 exact-set、manifest 自排除、字节/行数/SHA-256、PNG 尺寸/大小/解码/非纯色、分类与 Active17 精确计数、runtime false/0、四场景、五类错误、截图元数据以及 report/Markdown 同构。
  - 对 extra、missing、篡改文件、错误哈希、错误矩阵与报告不一致均 fail-closed。

## 7. 验证、确定性与失败闭合

| 门禁 | 结果 |
| --- | --- |
| `node --check`（5 个 W036 实现/QA/verifier/test 文件） | PASS |
| `test/rf-w036-scene-grounding-alignment.test.js` | **4/4 PASS** |
| 相邻回归：W027 / E142 / scene-grounding / environment-assets / world-renderer / W029 / W033 | **78/78 PASS** |
| `qa-rf-w036-scene-grounding-browser.mjs --write` 连续两次 | 均 4/4、错误 `0/0/0/0/0` |
| 双跑 9 文件 SHA-256 对比 | **9/9 逐字节一致** |
| 无参 QA 回读 / `--verify` | `files=9/9`、`scenarios=4/4`、`mismatches=0` |
| 独立 verifier / `--verify` | **349/349 checks**、`mismatches=0` |
| 负例覆盖 | extra file、missing file、篡改 PNG hash 均被拒绝并给出具名 mismatch |
| failure 路径 | 首次场景异常已实证写 `rf-w036-browser-failure.json` 且主输出保持 absent；修复后 success run 自动移除 |

双跑 9 文件哈希：

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `active-zone-matrix.json` | 24,621 | `852209d1d0c1a8290aaef1b9a5149defff58c84be6992ff5f23d87e7aa4396bd` |
| `classification-matrix.json` | 63,695 | `d1ca7f5d6a26988167adc197462774a0f6cfdef9e6cb8009f6148f69114e5a5c` |
| `report.json` | 136,361 | `63c099faf329b8ec5b28b911fda02a975f7780ab68c59d445f8dcafdd2528669` |
| `report.md` | 21,170 | `637aff853578af062954919c54d389c668034b395b23e71630a68189fac7b33b` |
| `zone199-bridge-ge-bridge05.png` | 1,085,368 | `b730bf91393edff1c5a7bb9991a3b83c653b6f86b684174aee22c49251c74b75` |
| `zone299-village-weiowa.png` | 1,148,960 | `126352611564b9fc51b1e402059fe68e8670206903e2b7ff3c6950d8b62d464f` |
| `zone410-nita.png` | 1,183,730 | `2075002470b405a1e43f2b12e5870e35ecceee930fed8581b1f9c7f88a249729` |
| `zone499-guojie.png` | 919,620 | `f8d951cbbd45ab3054e689825b252f6f7aa6bb75cf6b4b2ca3305f8570d0a1b2` |
| `manifest.json` | 2,320 | `e5c8ed1f29938fab714a0d4047decb02d299bdf35ba16e0f8087c88240a65d5e` |

## 8. 残余台账

| ID | 领域 | 状态 | 候选数 | 要求 / 接受口径 |
| --- | --- | --- | ---: | --- |
| `RF-W036-R01` | web transform drift product policy | open | 3,675 | 当前 scatter/vegetation 地形锚定政策影响；按资产闭合原版 matrix/pivot/渲染/碰撞并获批准前不得改政策 |
| `RF-W036-R02` | source elevation building/group/bridge | open | 883 | building 552 / group 279 / bridge 52；桥不得强行贴地；逐资产原版接触仲裁 |
| `RF-W036-R03` | type7 `FUN_005749f0` downstream | open | 1,835 | 函数体、输出矩阵、pivot 与 `PI_F32` BSS 初值未闭合 |
| `RF-W036-R04` | type0/1/3/4 final install | open | 3,675 | 四类最终 install/pivot/draw/collision 均未逐一端到端闭合 |
| `RF-W036-R05` | AABB overlap / triangle contact | open | 609 | AABB 仅筛查；逐对三角相交与原版多视角仲裁前不得宣称可见穿模 |
| `RF-W036-R06` | eleven Active Interiors | open | 11 | 11 区尚无映射接地基线；保持显式 null |
| `RF-W036-R07` | Chromium runtime diagnostics | closed-web-diagnostics-original-proof-open | 0 | 当前 Web 四场景 fresh 取证与五类错误均通过；原版运行态证明仍开放 |
| `RF-W036-R08` | NPC / patrol runtime semantics | open | 1,060 | NPC over10 1,056 + patrol 4；服务端 spawn/movement 与客户端 packet/render 尚未闭合 |

## 9. 文件与产物

### 9.1 实现、QA、verifier 与测试

| 文件 | 字节 | 行数 | SHA-256 |
| --- | ---: | ---: | --- |
| `gayax-web/src/environment-layout.js` | 82,187 | 2,430 | `63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0` |
| `gayax-web/src/scene-grounding-attribution-qa.js` | 102,849 | 2,810 | `137d6ed402e803dc7b92668a8a4c708b395c6eb3aeba9589984be17407466888` |
| `gayax-web/scripts/qa-rf-w036-scene-grounding-browser.mjs` | 59,256 | 1,785 | `09cb99c630d8f453facc90b92654f1ad088ac3354726be41d178129b5cfe068d` |
| `gayax-web/scripts/verify-rf-w036-scene-grounding-alignment.mjs` | 52,031 | 1,720 | `33de44392adb5dc2870db0d3414225a5ba0a96497b44b3a1d31b3fa906d03200` |
| `gayax-web/test/rf-w036-scene-grounding-alignment.test.js` | 21,827 | 687 | `2d1db5cfe5aa4c92c630466142b7294c2b1655d2bedd7d1d8857a33c097f9495` |

`environment-layout.js` 净增 503 行；`scene-grounding-attribution-qa.js` 净增 955 行；其余为 W036 新增文件。

### 9.2 exact-set 输出目录

`gayax-web/output/rf-w036-scene-grounding-alignment/` 固定 9 个普通文件：

1. `active-zone-matrix.json`
2. `classification-matrix.json`
3. `report.json`
4. `report.md`
5. `zone199-bridge-ge-bridge05.png`
6. `zone299-village-weiowa.png`
7. `zone410-nita.png`
8. `zone499-guojie.png`
9. `manifest.json`

`manifest.json` 自排除且不包含自身 hash；其列出的 8 条记录逐一对应前 8 个文件，PNG `lines=null`。

## 10. 复跑与回滚

### 10.1 复跑

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node --check src/environment-layout.js
node --check src/scene-grounding-attribution-qa.js
node --check scripts/qa-rf-w036-scene-grounding-browser.mjs
node --check scripts/verify-rf-w036-scene-grounding-alignment.mjs
node --test --test-reporter=spec test/rf-w036-scene-grounding-alignment.test.js
node scripts/qa-rf-w036-scene-grounding-browser.mjs --write
node scripts/qa-rf-w036-scene-grounding-browser.mjs --verify
node scripts/verify-rf-w036-scene-grounding-alignment.mjs
```

### 10.2 回滚边界

- 生产实现增量仅位于 `gayax-web/src/environment-layout.js` 与 `gayax-web/src/scene-grounding-attribution-qa.js`；回滚时移除两组 W036 新增 exports，并删除新增测试、QA、verifier、输出目录与本报告。旧 W027/E142 解析与报告不改。
- 9 文件输出目录必须整体保留或整体删除，不能单独替换 PNG、report 或 manifest；任何重新 `--write` 都会刷新截图哈希，必须同步更新 manifest 与报告。
- 本轮不提交 Git、不推远端、不开 PR、不改共享索引/版本/CHANGELOG；root 集成前保持 `RF-W036-R01..R06/R08` open，且不得将本切片写成原版 1:1 或运行态高度修正已落地。

## 11. Root 独立验收与版本归档

- Root 独立复跑 5 个 W036 文件 `node --check`、专项测试与相邻回归：**82/82 PASS**；QA `--verify` 为 `9/9` 文件、`4/4` 场景，独立 verifier 为 **349/349**、`mismatches=0`。
- 四个固定机位截图均完成目视与哈希回读：Zone `199` 桥/建筑、`299` 新手村、`410` 与 `499` 均为真实 WebGL 画面且五类错误 `0/0/0/0/0`；截图也明确显示 `410` 浮空石块、`499` 地形构图等待修差距，按既有残余保留，不写成已修。
- 数据口径固定为 raw/mapped/exceptions/diagnostic `13,272/12,873/23/376`、Active17 `6 audited + 11 null`；`runtimeCorrectionApproved=false`、`runtimeCorrectionApplied=false`、`assetRelocationApplied=0` 不变。
- 本项映射为 **`v0.4.10 / V050-01`**；`RF-W036-R01..R06/R08` 全部 open，`RF-W036-R07` 仅关闭当前 Web 四场景诊断缺口。
- 正向槽切换至 `#117 RF-W038`：把已闭合的 base-only code 2 支撑状态接入权威地形移动/预测链路，保持 f/w、水平扫掠与动态对象不越权接入。
