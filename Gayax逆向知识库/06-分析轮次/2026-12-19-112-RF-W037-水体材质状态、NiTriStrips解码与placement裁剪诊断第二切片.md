---
title: "RF-W037 Issue #116 水体材质状态、NiTriStrips 解码与 placement 裁剪诊断第二切片"
date: 2026-12-19
status: archived-v0.4.11
preMappedOnly: true
issue: 116
workItem: RF-W037
release: 0.4.11
changeId: V051-01
evidence:
  - E133
  - E136
  - E140
  - RF-W031
unitTests: 8
regressionTests: 7
browserScenarios: 4
browserChecks: 13
browserRegressionScenarios: 2
browserRegressionChecks: 14
browserExactFiles: 9
originalParityClaim: false
realtimeWaterWired: false
collisionWired: false
swimmingWired: false
serverWaterEntities: false
w019R06Status: open
residuals:
  - RF-W037-R01
  - RF-W037-R02
  - RF-W037-R03
  - RF-W037-R04
  - RF-W037-R05
  - RF-W037-R06
tags:
  - gayax
  - rf-w037
  - water
  - nif
  - zbuffer
  - tristrips
  - placement
  - chromium
  - swiftshader
  - forward
---

# 2026-12-19-112：RF-W037 水体材质状态、NiTriStrips 解码与 placement 裁剪诊断第二切片

> [!summary]
> 针对 Issue `#116 / RF-W037`，本轮把 W031 首切片中仅按透明兼容路径处理的水体扩展到原始 NIF 合同：独立复算 27 NIF / 229 source shapes，闭合 219 个可渲染 mesh（10 个 `NiRotatingParticlesData` 继续 deferred），其中 6 个不透明 shape 开启原始 depth write，213 个透明 shape 保留 `SRC_ALPHA / ONE_MINUS_SRC_ALPHA` 与 W031 `depthWrite=false` 兼容；31 个原始 `NiZBufferProperty` 块全部读取到 `function=3`（`LEQUAL`，B 级推断），flags 分布为 27 个 `3`（test+write）与 4 个 `1`（test-only）。Zone `599` 的 6 个 `NiTriStripsData` 已按 canonical odd/even winding 展开为 14,065 triangles / 5,220 vertices。
>
> placement 继续采用整族 fail-closed 与 `geometryClipped=false`：Zone `299` 阻断 `w202/w203` 且不请求其 scene/NIF/texture；Zone `410` 将 8 个 outside-modern-zone 资产全部标为 `placement-requires-dynamic-verification`，主运行水体请求为 **0**，作为本轮明确的失败/未验证区门禁。Zone `499` 放行 8 资产并启用 6 个 opaque shape，Zone `599` 放行 4 资产并绘制 6 个 strips；Zone `199` 的 `w104`、Zone `499` 的 `w409`、Zone `599` 的 `w501/w503` 保留 boundary tolerance 标记，但均不执行现代区几何裁剪。
>
> 真实 headless Chromium + SwiftShader、`1440×900`、DPR=`1`、固定相机与冻结 rAF 时间戳 `300200 ms` 完成四场景 9 文件 exact-set：主运行 console/page/request/HTTP≥400/server 全为 `0/0/0/0/0`，6 张截图双拍均 `changedPixels=0`；Zone `499` A/B 变化 `385,844`（强变化 `371,835`），Zone `599` A/B 变化 `22,945`（强变化 `20,776`）。此前连续完整复跑得到另一组成功结果（manifest `6918837f…2586c`，`499=385532/371816`、`599=23136/20927`），证明连续运行可完成，但 SwiftShader 跨会话 PNG 与像素计数会小幅波动，故不宣称跨会话逐字节一致。
>
> 为补齐 Root 门禁，本轮另增 `--w031-regression`：全新 Chromium 仅内存回归 Zone `199/399`，不写截图、不改既有 9 文件目录。实测 `199=93 draws / 28,499 tris / 16,988 verts / 7 textures`，`399=27 / 7,439 / 4,814 / 7`；A/B 变化分别为 `199,420 (199,040)` 与 `19,280 (16,219)`，14/14 回归断言通过，运行前后 `manifest.sha256=a842fd38…5f9f0b` 与全部 9 文件哈希保持不变。QA 与独立 verifier 的无参默认回读及 `--verify` 均为 `0 mismatches`；缺失、额外文件、篡改、目录替换、额外目录、sibling failure artifact、junction 与普通文件输出路径八类负例全部 fail-closed。W037 专项测试 **8/8 PASS**，W031 回归 **7/7 PASS**，合计 **15/15 PASS**；9 份历史 output 摘要 **9/9 PASS**（其中 E144 在 W038 产品源码改动后重冻，旧 pin 保留为 provenance，当前 pin 显式迁移至重冻后的 6 文件 exact-set；其余 8 份保持不变）。

## 1. 证据口径与验收

| 证据 | 本轮采用的最小事实 | 实现与门禁 |
| --- | --- | --- |
| E133 / RF-W031 | 27 NIF、229 source shapes、canonical 27 NIF / 38 PNG 闭包，`NiTriShapeData` 透明首切片与 `nif(x,y,z) -> webgl(x/20,z/20,+y/20)` | 保留五路由白名单、W031 透明兼容与四 gameplay 标志 `false`；新增 opaque、ZBuffer、strips 与 placement 诊断 |
| E136 | 地图材质链含 alpha/diffuse/wrap/filter；`z-buffer` 等固定管线状态未完整绑定，不能用缺纹理静默透明 | 仅闭合 27 个水体 NIF 的原始 `NiZBufferProperty` 与 material policy；不扩张到环境材质或原版 fixed-function 等价 |
| E140 | 499 为 Web combined-parent 11 层 `400..410`，standalone 410 必须继续分离；raw 组合不能冒充原版父组证明 | Zone `499` 放行 family 4 水体并按 `w409` tolerance；Zone `410` 单独进入时 8 资产全 fail-closed，不把 499 政策偷渡到 410 |
| Issue #116 / Root 门禁 | 新 Chromium `199/399`、一个 failure/unverified 区、连续复跑、无参回读、完整 exact-set 负例 | Zone `199/399` 用独立 `--w031-regression` fresh session；failure/unverified 区为 Zone `410`；不把 `13/13` 当成唯一结论 |

验收口径：

1. 原始 NIF 独立 census 为 `27 / 229 / 219 / 10`，opaque=`6`、alpha=`213`、raw write=`203`、raw read-only=`16`、effective depth write=`6`、strips=`6`。
2. 31 个 `NiZBufferProperty` 全部解析 `flags∈{1,3}`、`function=3`；非法 flags/function 必须 fail-closed。
3. Zone `599` 的 6 个 strips 的 strip 数、索引数、triangle 数与 odd/even winding 逐 shape 与原始字节重算一致。
4. Zone `299/410` 阻断资产不得 fetch，不得裁剪几何；Zone `499/599` 可渲染且 depth/material 状态精确。
5. 四场景 exact-set 固定 9 文件；fresh Chromium `199/399` 证据只输出内存结果，不改变 9 文件字节与哈希。
6. QA 与独立 verifier 支持无参与 `--verify` 只读回读；exact-set、PNG、A/B 像素、历史摘要与源码漂移都可独立复算。

## 2. 实现内容

### 2.1 原始 ZBuffer 与材质状态

- `public/world-renderer.js` 直接读取 `NiZBufferProperty` 的 `name.length/name/extraDataRef/controllerRef/flags(u16)/function(u32)`，要求 flags 为 `1` 或 `3`、function 为 `3`，并映射 `functionName=LEQUAL`，同时显式记录 `functionEnumEvidence='inferred-B'`。
- 不透明 shape 要求 `material.alpha=1`、无 alpha blend、`rawDepthWrite=true` 且 `effective depthWrite=true`，策略为 `opaque-raw-zbuffer`；Zone `499` 的 6 个键为 `w400#7`、`w403#7`、`w403#16`、`w403#22`、`w403#28`、`w404#20`。
- 透明 shape 保留 `SRC_ALPHA / ONE_MINUS_SRC_ALPHA`、`alphaTest=false`、`depthTest=true`，虽然原始 ZBuffer 中 `203/219` shape 引用 write 块，仍按 W031 兼容合同输出 `depthWrite=false` 与 `w031-transparent-compat`，不擅自改变透明排序或原版 fixed-function 语义。
- 非法 opaque opacity/flags/function 由 `WATER_OPAQUE_*` 或 `WATER_NIF_ZBUFFER_*` 错误 fail-closed；独立测试对 `w400` 原始字节篡改 `function=4` 验证拒绝。

### 2.2 `NiTriStripsData` 确定性展开

- 解析 head 后按原文件读取 `triangleCount`、`stripCount`、全部 `stripLengths` 与 `stripIndices`，逐项断言 `Σ(length-2)=triangleCount`、`Σlength=stripPointCount`、索引小于 `vertexCount`。
- 每条 strip 以 `index` 从 0 递增：偶数窗口输出 `(first, second, third)`，奇数窗口输出 `(first, third, second)`；跨 strip 后 offset 精确推进。该展开完全由原始索引决定，不依赖 GPU 驱动或字典遍历。
- Zone `599` 6 个 strips 的逐 shape 结果：

| NIF / block | Vertices | Strips | Strip points | Triangles | Expanded indices |
| --- | ---: | ---: | ---: | ---: | ---: |
| `w500#7` | 1,340 | 1 | 3,610 | 3,608 | 10,824 |
| `w500#22` | 39 | 1 | 105 | 103 | 309 |
| `w501#7` | 915 | 1 | 2,425 | 2,423 | 7,269 |
| `w502#7` | 1,111 | 1 | 2,962 | 2,960 | 8,880 |
| `w502#22` | 82 | 1 | 231 | 229 | 687 |
| `w503#5` | 1,733 | 1 | 4,744 | 4,742 | 14,226 |

### 2.3 Placement 与裁剪诊断

- `resolveWaterRuntimeZonePlan` 输出 `policy='whole-family-fail-closed'`、`clippingPolicy='unresolved-runtime-not-implemented'`、`geometryClipped=false` 与 `modernZoneGeometryClippingImplemented=false`，并附逐资产 `eligible/blockReason/placementStatus/boundaryToleranceApplied/outsideArea/outsideRatio/boundaryContactOnly/requestEligible`。
- Zone `299`：`w200/w201/w204` eligible；`w202/w203` 为 `partial-outside-modern-zone`，`outsideArea=5,000,000`，`outsideRatio=0.125/0.192308`，整族阻断且浏览器请求清单中无两者 scene/NIF/texture。
- Zone `410`：family 4 的 `w400/w401/w402/w403/w404/w406/w407/w409` 全部 `outside-modern-zone` 且 `placement-requires-dynamic-verification`；浏览器状态 `blocked-placement`、`manifestFetched=false`、`zoneFetched=false`、`drawCalls=0`、水体请求 **0**。
- Zone `499`：8/8 eligible，`w409` `outsideArea=0.761719` 仅标记 tolerance；Zone `599`：4/4 eligible，`w501/w503` `outsideArea=11.915568/11.718751` 仅标记 tolerance；Zone `199`：5/5 eligible，`w104` `outsideArea=3.90625` 仅标记 tolerance。所有区 `geometryClipped=false`。

### 2.4 QA、verifier 与负例门禁

- `scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs` 保留四场景 9 文件 exact-set，新增 `--w031-regression` fresh Chromium 只读取证；无参数与 `--verify` 等价，`--write` 与 `--verify`/`--w031-regression` 冲突时拒绝。
- exact-set 校验拒绝输出目录缺失、非目录、symlink/junction、额外文件或目录、期望文件被目录或链接替换、manifest/report/PNG 字节与 SHA 篡改、report.md 非文本/不可读、A/B 像素重算不符、sibling `rf-w037-browser-failure.json` 存在。
- 独立 verifier `scripts/verify-rf-w037-water-runtime-material-placement.mjs` 不调用 QA 产出的诊断作真值：自行扫描 NIF block、原始 ZBuffer/geometry 字节、27 scene census、六区 plan、loopback loader、PNG 像素、历史 output 树、renderer 源码漂移；无参与 `--verify` 均为只读模式。
- E144 pin 迁移：E144 目录在 W038 产品源码改动后重冻，verifier 仅将当前 6 文件 exact-set 的 `sha256` 更新为 `8e65a1d735da4bc39070d0b6d3cd880c04ed04531f1c23b2fbc504e1290c655d`；旧值 `b5d07d0a865fcd4f0a08333bcbde3bff3bc3ed7500f39df954804083198a5661` 保留在 `previousSha256` 与迁移说明中，只作历史 provenance，不参与通过判定。
- browser 失败路径仍只写 `gayax-web/output/rf-w037-browser-failure.json`，不覆盖既有 9 文件 exact-set；成功回归要求该 artifact 不存在且 9 文件前后逐哈希一致。

## 3. 原始 census 与 placement 结果

### 3.1 27 NIF 原始 census

| 指标 | 数量 | 说明 |
| --- | ---: | --- |
| scenes | 27 | canonical 5/5/5/8/4 六族 |
| source shapes | 229 | `NiTriShapeData` + `NiTriStripsData` + particles |
| rendered meshes | 219 | 全部经独立 raw geometry 重算 |
| skipped particles | 10 | `NiRotatingParticlesData`，`particle-evaluation-deferred` |
| opaque shapes | 6 | 全部位于 Zone `499` |
| alpha-blended shapes | 213 | W031 透明兼容路径 |
| raw ZBuffer write shapes | 203 | 参考 27 个 flags=3 块的多 shape 共享 |
| raw ZBuffer read-only shapes | 16 | 引用 4 个 flags=1 块 |
| effective depth-write shapes | 6 | 仅 opaque 开启，透明全部关闭 |
| `NiTriStripsData` shapes | 6 | 全部位于 Zone `599` |

原始 `NiZBufferProperty` 块独立复算：总计 `31`，`flags=3` 为 `27`，`flags=1` 为 `4`，`function=3` 为 `31`，unsupported=`0`。独立 verifier 另以纯字节扫描重新计算 strips 展开、opaque key 集合与六区 stats，全部 `0 mismatches`。

### 3.2 六区 placement 汇总

| Zone | status | eligible | blocked | block reason / tolerance | geometryClipped |
| ---: | --- | ---: | ---: | --- | --- |
| 199 | `ready` | 5 | 0 | tolerance `w104` | `false` |
| 299 | `ready` | 3 | 2 | `partial-outside-modern-zone`：`w202/w203` | `false` |
| 399 | `ready` | 5 | 0 | 无 | `false` |
| 410 | `blocked-placement` | 0 | 8 | `placement-requires-dynamic-verification` | `false` |
| 499 | `ready` | 8 | 0 | tolerance `w409` | `false` |
| 599 | `ready` | 4 | 0 | tolerance `w501/w503` | `false` |

## 4. Chromium 实测

### 4.1 四场景 exact-set

| Zone | 场景 | Shape / Tri / Vert | 纹理 | Draw | opaque / alpha | depth write | Strips | A/B 变化像素（强） |
| ---: | --- | --- | ---: | ---: | --- | ---: | ---: | ---: |
| 299 | `zone299-placement-request-boundary` | 27 / 9,878 / 5,964 | 4 | 27 | 0 / 27 | 0 | 0 | single |
| 410 | `zone410-blocked-placement` | 0 / 0 / 0 | 0 | 0 | 0 / 0 | 0 | 0 | 无（请求=0） |
| 499 | `zone499-material-state` | 13 / 3,852 / 2,537 | 9 | 13 | 6 / 7 | 6 | 0 | `385,844 (371,835)` |
| 599 | `zone599-tristrips` | 6 / 14,065 / 5,220 | 4 | 6 | 0 / 6 | 0 | 6 | `22,945 (20,776)` |

- 场景/捕获/截图：`4 / 6 / 6`；冻结帧双拍稳定 `6/6`，全部 `changedPixels=0`。
- 主运行诊断：console/page/request failure/HTTP≥400/server=`0/0/0/0/0`；Zone `499/599` water-off 的 4 个预期 manifest 404 单独归类，baseline 其他诊断=`0`。
- Zone `299/410/499/599` 水体请求数分别 `24/0/54/28`；Zone `299` 无 `w202/w203` 任何资源请求，Zone `410` 为 0。
- QA 与独立 verifier 当前断言均为 `13/13`，但门禁结论来自 raw census、placement、PNG 像素重算、exact-set 与负例矩阵，不只引用断言计数。

### 4.2 连续完整复跑

| 顺序 | manifest SHA-256 | Zone `499` A/B | Zone `599` A/B | 结果 |
| ---: | --- | --- | --- | --- |
| 先前完整运行 | `6918837f14fe22a0383251c3dd62cf37908240d5977a59c5f83e56c5fcc2586c` | `385,532 / 371,816` | `23,136 / 20,927` | 四场景完成，SwiftShader 跨会话小幅波动 |
| 当前保留运行 | `a842fd38a7112f8c4718ff1602a899e2d48f9e6b5ab0ba748b44f5e3625f9f0b` | `385,844 / 371,835` | `22,945 / 20,776` | 13/13，6 截图稳定，exact-set 保留 |

两次会话均未出现场景失败或非预期诊断；截图像素计数与 PNG 字节跨会话不稳定，同一冻结帧内的 double screenshot 稳定为 `changedPixels=0`。

### 4.3 Fresh Chromium Zone `199/399` 回归

执行 `node scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs --w031-regression` 启动独立 Chromium 进程；全部截图只放内存，`persistedScreenshots=0`。

| Zone | 相机 | Shape / Tri / Vert / Textures | Draw | A/B 变化（强） | 平均通道差 | 主请求 | 结果 |
| ---: | --- | --- | ---: | ---: | ---: | ---: | --- |
| 199 | `(5950,10500)→(5910,10560)`，yaw `2.553589`，pitch `0.32`，d `52` | 93 / 28,499 / 16,988 / 7 | 93 | `199,420 (199,040)` | `6.44389674` | 38 | 5 scenes，5 skipped，raw write `77`，tolerance `w104` |
| 399 | `(5850,4300)→(5790,4340)`，yaw `2.158798`，pitch `0.32`，d `52` | 27 / 7,439 / 4,814 / 7 | 27 | `19,280 (16,219)` | `0.38799001` | 38 | 5 scenes，4 skipped，raw write `27`，无 tolerance |

- 两区均 `status=ready`、opaque=`0`、effective depth write=`0`、baseline 预期 manifest 404 各 `2`、其他诊断=`0`、两 mode 帧时间均为 `300200 ms`。
- 回归断言 `14/14` 通过：精确 counts、主网络与 server 干净、baseline fail-closed 与预期 404、相机/冻结帧一致、双截图稳定、A/B 可见性阈值、placement 未裁剪。
- 运行前后 `output/rf-w037-water-runtime-material-placement/` 仍为 9 文件且逐文件摘要一致，manifest SHA-256 保持 `a842fd38…5f9f0b`；未产生 failure artifact。

### 4.4 Exact-set 负例矩阵

| 负例 | QA verifier | 独立 verifier | 结论 |
| --- | --- | --- | --- |
| 缺失 `report.md` | `exact-file-set-mismatch` + `file-missing` | 同左 | PASS（拒绝） |
| 额外文件 | `exact-file-set-mismatch` | `exact-file-set-mismatch` | PASS（拒绝） |
| 篡改 `report.json` 与 PNG | `file-sha256-mismatch`；PNG 同时 bytes/lines 检查 | `file-sha256-mismatch` + `screenshot-sha256-mismatch` | PASS（拒绝） |
| `report.md` 替换为目录 | `non-regular-entry` + `report-markdown-unreadable` | `non-regular-entry` + `file-missing`/manifest 检查 | PASS（拒绝，不抛穿） |
| 额外目录 | `exact-file-set-mismatch` | `exact-file-set-mismatch` | PASS（拒绝） |
| sibling failure artifact 存在 | `failure-artifact-present` | `failure-artifact-present` | PASS（拒绝） |
| 输出目录 junction | `output-directory-is-symlink-or-junction` | `output-directory-is-symlink-or-junction` | PASS（拒绝） |
| 输出路径为普通文件 | `output-path-is-not-directory` | `output-path-is-not-directory` | PASS（拒绝） |

无参默认回读与 `--verify` 均通过；测试使用临时目录副本完成全部变更，未污染真实 9 文件输出。

## 5. 测试、哈希与回归

### 5.1 自动化检查

| 门禁 | 结果 | 说明 |
| --- | --- | --- |
| `node --check` | PASS | renderer、W037 test、QA、独立 verifier |
| RF-W037 专项测试 | **8/8 PASS** | raw census、499 opaque、599 strips、非法合同、placement、199/399、clean readback、exact-set 负例；E144 pin 迁移后默认复跑 `52.99s` |
| RF-W031 回归测试 | **7/7 PASS** | 既有 raw/loader/GPU/fail-closed/diagnostics 未回退 |
| 两者合跑 | **15/15 PASS** | `115,499 ms`，0 fail/skip |
| QA `--verify` / 无参 | PASS | `13/13`，6 截图，manifest `a842fd38…5f9f0b` |
| 独立 verifier `--verify` / 无参 | PASS | `mismatches=0`，raw `219/229`，zBuffer `31(27/4,f3=31)`，strips `6`，`historicalOutputs=9/9` |
| Fresh `--w031-regression` | **14/14 PASS** | 199/399，不改 exact-set |
| E144 pin 迁移 | PASS | 旧 `b5d07d0a…a5661` 仅作 `previousSha256` provenance；current pin 为 6 文件 / 20,100,188 B / `8e65a1d7…c655d`，其余 8 个 pin 未动 |
| 历史 output 摘要 | **9/9 PASS** | W031/W033/W036/E141/E143/E145 未改写；E144 由上游重冻并显式迁移 W037 当前 pin |

### 5.2 实现文件

| 文件 | 字节 | 行 | SHA-256 |
| --- | ---: | ---: | --- |
| `gayax-web/public/world-renderer.js` | 561,013 | 17,718 | `1f6fb8c03a24afb35e70c5ee78b76020dc9d2ccb0d6dcaa1d404ff2450b15fb0` |
| `gayax-web/test/rf-w037-water-runtime-material-placement.test.js` | 31,112 | 946 | `3534fd0d5c12a2e44b2052595fecb2bdeddc1edd0ceef99f31c0a010b28013ac` |
| `gayax-web/scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs` | 115,134 | 3,443 | `7b01a5dc71194af2a23628b26017c96c497bade76e36ba5921cd3c65114fe696` |
| `gayax-web/scripts/verify-rf-w037-water-runtime-material-placement.mjs` | 78,137 | 2,410 | `f51bf22742c558f7a62d64266456f3c66e1b6c09b76e31bccc9de429892a7956` |

源码哈希漂移显式记录：

| 基线 | renderer 字节 / 行 / SHA-256 | 结论 |
| --- | --- | --- |
| W031 | 528,641 / 16,751 / `6029c04b181c55b25c2ff55d873447cddeea39591bb60e6b510121dae5c9bc04` | 历史 pin 不变，与 W037 当前源存在显式 drift |
| W033/E143/E144 | 545,852 / 17,256 / `b6cefb2cfd705d31bafcef807493eb92fd489090722ad3140ca25f3061d8412d` | 历史 pin 不变，与 W037 当前源存在显式 drift |

### 5.3 浏览器 exact-set（9 文件）

| 文件 | 字节 | 行 | SHA-256 |
| --- | ---: | ---: | --- |
| `manifest.json` | 2,644 | 89 | `a842fd38a7112f8c4718ff1602a899e2d48f9e6b5ab0ba748b44f5e3625f9f0b` |
| `report.json` | 107,804 | 3,483 | `1d5b71153877b6eea0ba342bd8b090623e58b66b2f8969299ea56d86b4590927` |
| `report.md` | 4,947 | 74 | `4efb64f3990e037a1c8cde2c3944a6077cd91c4878093302bf13abff6c095de5` |
| `zone299-placement-request-boundary.png` | 1,269,005 | — | `9931d3f939be2dba1f11602869506aa477085582f74e36901c9eb5a7176fd9c6` |
| `zone410-blocked-placement.png` | 1,076,011 | — | `c4c807047f72859d9ab35ff90522b32b60e0462dba728541a54ec166d02ca4ab` |
| `zone499-opaque-water-on.png` | 1,466,805 | — | `7a309398c4b4b1bcc8eed14c3f404b218c65948bbccf960becdd186bc4dfefff` |
| `zone499-opaque-water-off.png` | 1,542,034 | — | `763eef2dd15665b9ea8369669b8cbba82c1119949be7fd35a2f8e0eab6e295e5` |
| `zone599-tristrips-water-on.png` | 1,304,161 | — | `54a7cc7ea5fb2dfe514aab03ce58e93aa45d182de1a58050858d2eca9643dcb6` |
| `zone599-tristrips-water-off.png` | 1,300,084 | — | `d8498df16b6967770e17f10d245e8d294a721ffbf8cb82727902a157ca1cc681` |

`gayax-web/output/rf-w037-browser-failure.json` 当前不存在；failure artifact 出现会被无参回读直接拒绝。

### 5.4 历史 output 冻结摘要与 E144 pin 迁移

| 历史目录 | 文件 | 字节 | SHA-256 |
| --- | ---: | ---: | --- |
| `rf-w031-water-runtime-renderer` | 3 | 68,177 | `7243e714dc1a0874229eee1431bd375e9db97660aa91a46df9a4bd8b2c3549e2` |
| `rf-w031-water-runtime-browser` | 7 | 4,347,854 | `7d471c5019ba2bb04bf2361ae6a26eeecf2bbc8b2a96c9f4f4cee207db48fa2b` |
| `rf-w033-map-texture-authority` | 7 | 122,175 | `04ce25a96f19a5976127cb6473ce53072697de26e00f5c332f5a97d79758dbeb` |
| `rf-w033-map-texture-browser` | 10 | 4,581,913 | `dd81d2ec775f95473fbcd115487a651a6e2060ed31dd2bf000988149ad4439fe` |
| `rf-w036-scene-grounding-alignment` | 9 | 4,585,845 | `2ab5ce07af1eef72584aac47d01fe69e79cf07b165a329090a96f7f5ac496f8f` |
| `reverse-e141-portal-gates-resource-binding-closure` | 4 | 576,016 | `253f345d29c70ebbe1c38e094eb3faba72a73b0989fcf2a99cdb73b1c1f53c8a` |
| `reverse-e143-map-loader-neighborhood-state-closure` | 6 | 713,015 | `8806a2c5a4a92ab39e8df133b885966be465d02c0bf99c4eb1d0b13336dd62e0` |
| `reverse-e144-active-interior-grounding-baseline` | 6 | 20,100,188 | `8e65a1d735da4bc39070d0b6d3cd880c04ed04531f1c23b2fbc504e1290c655d` |
| `reverse-e145-portal-runtime-evidence-closure` | 4 | 992,263 | `405545ed2631cb97d3924b53b34bd2aa620621c5d97280dfd08f1aa04cf3a860` |

> E144 pin 迁移 provenance：E144 的 6 文件 exact-set 在 W038 产品源码改动后由 E144 工作流重冻。旧摘要 `b5d07d0a865fcd4f0a08333bcbde3bff3bc3ed7500f39df954804083198a5661` 保留在 verifier 的 `previousSha256` 与迁移说明中，已失效且不会作为当前值被接受；当前 pin 严格指向 `8e65a1d735da4bc39070d0b6d3cd880c04ed04531f1c23b2fbc504e1290c655d`（仍为 6 文件 / 20,100,188 B）。其余 8 个历史 output pin 未改动，W037 的 9 文件 exact-set 与 manifest `a842fd38…5f9f0b` 未改写。

## 6. 残余、边界与回退

| ID | 领域 | 状态 | 说明 |
| --- | --- | --- | --- |
| `RF-W037-R01` | fixed-function stages / sorting | open | 原版光照、雾、反射/折射、detail/dark texture stage、UV controller 与透明排序未运行态复现 |
| `RF-W037-R02` | ZBuffer / transparent depth policy | open | 枚举 `3→LEQUAL` 为 B 级推断；213 个透明 shape 中 197 个原始 write 仍按 W031 合同 `depthWrite=false`，不宣称原版透明深度行为已闭合 |
| `RF-W037-R03` | Zone `299` placement | open | `w202/w203` partial-outside 整族阻断，不做几何裁剪；需原版动态 clipping/子场景证据 |
| `RF-W037-R04` | Zone `410` / tolerance | open | Zone `410` 8 资产保持动态验证阻断；`w104/w409/w501/w503` 仅保留 tolerance，`geometryClipped=false` |
| `RF-W037-R05` | realtime gameplay / visual parity | open | 水位/体积、碰撞、游泳、氧气、水深、移速、服务器水体实体仍全部 `false`；当前 Web 固定机位不是原版像素 1:1，也不关闭 `W019-R06` |
| `RF-W037-R06` | historical pinned probes | open | 历史产物渲染器 hash 不同且保持冻结；本项通过 live verifier 记录显式 source-hash drift，不改写历史目录。E144 目录由上游在 W038 后重冻，W037 仅显式迁移当前 pin 并保留旧摘要 provenance |

边界与回退：

- 原始授权改动仅含 `gayax-web/public/world-renderer.js`、W037 专项测试/QA/独立 verifier、`gayax-web/output/rf-w037-water-runtime-material-placement/`、条件 failure artifact 与本报告 112；本次 E144 pin 维护仅改独立 verifier 与本报告，产品 runtime 与 9 文件 exact-set 逐字节不变。
- 未改写 W031/W033/W036/E141/E143/E145 历史 output；E144 目录由上游在 W038 后重冻，本次只更新 W037 当前 pin 并保留旧摘要 provenance；未修改 W038/E144-E147 证据文件、E145/E149/E150、W040、共享索引、版本文件、资产或 Git/GitHub。
- 失败立即停止，不伪造/复用截图，不覆盖既有 9 文件 exact-set；回退应仅撤销上述 W037 文件与报告，不得回退并行工作流文件。

## 7. 复跑

```powershell
cd C:\Users\hyc\Documents\gayax
node --check gayax-web/public/world-renderer.js
node --check gayax-web/test/rf-w037-water-runtime-material-placement.test.js
node --check gayax-web/scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs
node --check gayax-web/scripts/verify-rf-w037-water-runtime-material-placement.mjs
node --test --test-reporter=spec gayax-web/test/rf-w037-water-runtime-material-placement.test.js gayax-web/test/rf-w031-water-runtime-renderer.test.js
node gayax-web/scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs
node gayax-web/scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs --verify
node gayax-web/scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs --w031-regression
node gayax-web/scripts/verify-rf-w037-water-runtime-material-placement.mjs
node gayax-web/scripts/verify-rf-w037-water-runtime-material-placement.mjs --verify
```

`--write` 仅用于经授权重新生成 9 文件 exact-set；`--w031-regression` 只读既有 exact-set 并在内存采集 `199/399`，不会改写 9 文件或遗留截图。
