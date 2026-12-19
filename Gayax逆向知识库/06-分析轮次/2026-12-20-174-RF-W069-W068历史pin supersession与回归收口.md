---
title: RF-W069 W068 历史 pin supersession 与回归收口
date: 2026-12-20
round: 174
issue: 191
work_item: RF-W069
evidence_id: E181 / E182 / RF-W065 / RF-W066 / RF-W068
status: static-compatible-historical-snapshot-closed-e185-cross-owner-open
static_only: true
runtime_claim: false
tags:
  - gayax
  - forward-track
  - historical-snapshot
  - supersession
  - regression
---

# RF-W069：W068 历史 pin supersession 与回归收口

- 工作项：`RF-W069`；Issue：`#191`；日期：`2026-12-20`；轮次：`174`
- 边界：只收口 `RF-W068` 引发的旧证据输入 pin/行为漂移；不修改 W068 产品实现，不修改 `E183/E184/E185/E186/E187` 文件，不联网、不启停服务、不操作数据库、不执行 Git/GitHub 写操作。
- 状态：历史快照兼容、W065 重建与同槽回归闭合；`E185` 仍固定旧 E181 报告，交给跨所有者后继槽更新。

## 1. 根因与结论

`RF-W068` 为环境 NIF 导出补充了 `rawNifState`、双面状态证据与消费者校验，导致三个源码文件字节/哈希变化。此前 E181/E182 将“当前源码文本观察”与历史结论直接绑定，W065 也直接 pin 旧 exporter/importer；在 W068 工作树上因此出现：

1. E181 的旧源码 pin 与旧 exporter 执行结果不再匹配 W068 当前源码；
2. E182 冻结的是 `environment-mesh.js` / `world-renderer.js` 的历史文本观察，W068 后当前行号与状态 token 必然变化；
3. W065 的 exporter/importer 只读 pin 过期，且新导出应携带 W068 的 `rawNifState`；
4. 若直接把旧断言改成 W068 新语义，就会把历史结论改写成“追认”，破坏已有证据边界。

本轮采用历史快照 supersession，而不是放宽 pin、删除测试或改写历史结论：旧源码观察冻结于 `22787ee`，E181 从冻结旧模块执行旧 exporter 行为，E182 从冻结旧文本复核旧合同；W065 则作为正向产物更新到 W068 当前 pin 并重建归档。

## 2. 历史源码快照

固定快照根：`gayax-web/fixtures/e181-e182-source-observation-v1/`

- `snapshot-index.json`：`3,125 B`、`84` 行、SHA-256 `ae8e6431ef4f5e38eb6d0814db4f201abc0c81f0d641c24a56ad54b90c3d513c`
- 来源提交：`22787ee`
- `snapshotScope=historical-frozen-for-E181-E182`
- `supersededBy=RF-W068`
- `currentSourceDriftDoesNotInvalidateHistory=true`
- 共 `6` 个冻结源码文件：3 个历史观察目标 + 3 个供 E181 冻结旧 exporter 直接执行的最小相对依赖闭包。

| 逻辑路径 | 字节 | 行数 | SHA-256 | 用途 |
|---|---:|---:|---|---|
| `gayax-web/src/environment-mesh.js` | 36,679 | 1,032 | `13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe` | E181 旧 exporter 可执行快照 / E182 旧源码观察 |
| `gayax-web/scripts/import-gayax-environment.js` | 41,217 | 1,052 | `661d78a5be56779e5ddbc05fd49b90d13826b6b7ca6c9a8e73a6d86fd2659dfa` | E181 旧 importer 观察 |
| `gayax-web/public/world-renderer.js` | 593,495 | 18,796 | `df176e6a977b523865b1ffbc14a59f4a2b395cb658ae94c7cf3a6da183d999ed` | E182 旧 renderer 观察 |
| `gayax-web/public/character-mesh-format.js` | 8,671 | 273 | `e2fc63ab59f6e8015e8d6c23e2e152a08f67b442c25a3aaa1245120b22db6130` | E181 旧 exporter import 依赖 |
| `gayax-web/src/environment-layout.js` | 82,187 | 2,430 | `63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0` | E181 旧 exporter import 依赖 |
| `gayax-web/src/nif-format.js` | 72,067 | 2,412 | `0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd` | E181 旧 exporter import 依赖 |

### 2.1 W068 supersession 对照

| 逻辑路径 | E181/E182 历史 pin | W068 当前文件（本轮开始基线） |
|---|---|---|
| `environment-mesh.js` | 36,679 / `13856dd8...` | 38,148 / `3c19c814ec9699172302f8e5285d137863620691f09f7c6ac123330f2166c117` |
| `import-gayax-environment.js` | 41,217 / `661d78a5...` | 42,961 / `a50e6e52aada1e2bcbbd08e4482699792006b27061a7ec6fef77820290bd355c` |
| `world-renderer.js` | 593,495 / `df176e6a...` | 597,457 / `60631214f8f69d94ad415d60e8281bba9ca1e613b979cdd09cef5cb8a7422d79` |

E181 仅从快照执行旧 `buildEnvironmentMeshPackage`，因此历史口径的 6 个缺失模型仍为 `709` 顶点 / `947` 三角形，旧 exporter 缺字段断言保持原样；E182 仅对旧快照读取行号与状态 token，历史 `doubleSided=true` 行 `[755,777]`、旧 renderer 行号范围与 219/72 地形结论不被 W068 覆盖。

### 2.2 Fail-closed

- 快照源码缺失仍失败：E181 为 `input-pin-mismatch`，E182 为 `input-missing`。
- 快照单字节篡改仍失败：E181/E182 均为 `input-pin-mismatch`。
- 自定义 `rootDirectory` 必须同时携带快照文件与原 pin；测试复制物理快照路径后正例通过，篡改或删件后负例拒绝。
- 当前 W068 源码与旧快照不同被测试显式识别，不作为历史证据失败条件。

## 3. W065 / W066 正向兼容

`RF-W065_READONLY_SOURCE_PINS` 中仅更新 W068 实际改变的两个当前源：

- `environment-mesh.js`：`38,148 B / 3c19c814ec9699172302f8e5285d137863620691f09f7c6ac123330f2166c117`
- `import-gayax-environment.js`：`42,961 B / a50e6e52aada1e2bcbbd08e4482699792006b27061a7ec6fef77820290bd355c`

其余 `environment-layout.js`、`nif-format.js`、`grs.js` pin 与历史 W065 报告记录保持。

已重建 gitignored 归档 `gayax-web/imports/gayax-active-interior-scatter/`：

- 22 文件、`671,121 B`；6 个新 mesh 由 `171,675 B` 增至 `183,003 B`，新增逐 primitive `rawNifState` 与双面状态证据；纹理仍为 `52,998 B`。
- `layout.json` 不变：`232,773 B / 6,901` 行、SHA-256 `99bace1d109bfb7e5a09ce78548e5199ee9df317f9f91c0a54a3c5795a7852a6`。
- `manifest.json`：`202,347 B / 5,992` 行、SHA-256 `3850356c8727eb5d66fcbbbdcbc253cd07ad7f25e827d6658a5fe36f431d6123`。
- QA report SHA-256：`b5dca1307b602e9a3b92e6115ee59e6d255b954c9cfb12969176f8e36f9aa794`。
- 64 行归属、15 模型、29 槽 / 26 DDS、360 shapes（21 visible / 339 culled）及 7 条运行态 open 边界不变。

## 4. 验证结果

| 套件 | 结果 | 关键计数 |
|---|---|---|
| `RF-W068` 专项 + verifier | PASS | `6/6`；`18/18`；626 资产 / 626 consumer / 11,270 primitive |
| `environment-assets` | PASS | `13/13` |
| `RF-W065` 专项 + importer/verifier | PASS | `10/10`；22 文件；64 行；规范重建匹配 |
| `RF-W066` 专项 + verifier | PASS | `8/8`；`22/22`；三 host zone 41/13/10 行 |
| `E181` 专项 + verifier | PASS | `12/12`；`100/100`；`6/6` exact readback；72 行 / 360 shapes / 7 open |
| `E182` 专项 + verifier | PASS | `9/9`；`64/64` artifact invariants；`6/6` exact readback；219/72 地形分解 |
| `E183` 专项 + verifier | PASS | `11/11`；`60/60`；`7/7` readback（相邻只读回归） |
| `.github/scripts/run-core-tests.mjs` | PASS | `116/116` |
| `E185` | BLOCKED（跨所有者 pin） | 其 `e181-report` 旧 pin `15,200 B / 139 行 / 7a51ff9b...` 已变为 `15,787 B / 140 行 / a523fd090a014b694c0774fc3035b4f0c71f474f69c042cf15f6557a385cf8ec`；其 `e182-report` 旧 pin `24,382 B / 352 行 / 639f2ca8...` 已变为 `25,034 B / 354 行 / ed4eb2565bdeeb83df8b156c653214c80647923855022f5709c44544e65a46a8`；本轮不修改 E185 |

`E185` 不是 W068 产品逻辑失败，而是其 `INPUT_PINS` 直接冻结 E181/E182 两份报告。Root 需安排 E185 所有者更新这两个 pin，按既有 verifier 流程再生 E185 输出并回填报告指纹；E181/E182 的既有内容产物本身均未改变。在此之前不得宣称 E185 回归通过。

## 5. 改动文件

| 类别 | 路径 |
|---|---|
| 历史快照 | `gayax-web/fixtures/e181-e182-source-observation-v1/snapshot-index.json` 及 6 个冻结 source 文件 |
| E181 | `gayax-web/scripts/verify-e181-map-scatter-export-gap.mjs`、`gayax-web/test/e181-map-scatter-export-gap.test.js`、原 E181 报告 |
| E182 | `gayax-web/scripts/verify-e182-building-terrain-nif-state.mjs`、`gayax-web/test/e182-building-terrain-nif-state.test.js`、原 E182 报告 |
| W065 | `gayax-web/src/rf-w065-active-interior-scatter-qa.js`、原 W065 报告；gitignored 归档重建 |
| W069 | 本报告 |

## 6. 复跑命令

```powershell
node --check gayax-web/scripts/verify-e181-map-scatter-export-gap.mjs
node --check gayax-web/test/e181-map-scatter-export-gap.test.js
node --check gayax-web/scripts/verify-e182-building-terrain-nif-state.mjs
node --check gayax-web/test/e182-building-terrain-nif-state.test.js
node --test gayax-web/test/e181-map-scatter-export-gap.test.js
node --test gayax-web/test/e182-building-terrain-nif-state.test.js
node --test gayax-web/test/rf-w065-active-interior-scatter.test.js
node --test gayax-web/test/rf-w066-active-interior-scatter-api.test.js gayax-web/test/rf-w066-active-interior-scatter-assets.test.js
node --test gayax-web/test/rf-w068-environment-nif-state.test.js
node --test gayax-web/test/environment-assets.test.js
node --test gayax-web/test/e183-zone49-complete-contract.test.js
node .github/scripts/run-core-tests.mjs
```

## 7. 剩余边界

- `E185`：跨所有者更新旧 E181/E182 报告 pin、再生其输出与报告指纹。
- E181/E182 的静态历史结论保持不变；W068 的 `rawNifState` 仍仅保真与校验，GPU 应用继续归 `E182-R01..R04/R07/R08` 等运行态/产品迁移边界。
- 本轮未执行客户端运行态、D3D8 捕获、数据库或部署；`runtimeClaim=false`。
