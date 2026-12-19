---
title: "RF-W038 Issue #117 base-only code 2 权威移动接入、17 Active Zone 入口矩阵与 Chromium 闭环"
date: 2026-12-19
status: base-only-code2-authority-integrated-browser-verified-residuals-open
workItem: RF-W038
issue: 117
mappedRelease: 0.4.12
mappedChangeId: V052-01
releaseStatus: integrated
activeZones: 17
presentTerrainZones: 13
missingTerrainZones: 4
serverCode2Witnesses: 13
clientCode2Witnesses: 13
jumpCode2Witnesses: 13
browserScenarios: 5
browserPassed: 5
browserFailed: 0
exactFiles: 10
unitTests: 13
adjacentRegressionTests: 54
movementRegressionTests: 77
movementRegressionPass: 76
movementRegressionKnownFailures: 1
realtimeRegressionTests: 24
forgedCode2StateCases: 33
forgedCode2StateRejected: 33
verifierChecks: 208
verifierMismatches: 0
movementConstantsUnchanged: true
doubleRunByteIdentical: true
manifestSha256: 7e07435e1fefea98a1df5e6a903bc34efe8555db317704aad05d88de45ac2740
residuals:
  - RF-W038-R01
  - RF-W038-R02
  - RF-W038-R03
  - RF-W038-R04
  - RF-W038-R05
tags:
  - gayax
  - rf-w038
  - base-only-code2
  - terrain-authority
  - active-zone
  - chromium
  - swiftshader
  - map-qas
  - forward
---

# 2026-12-19-119：RF-W038 base-only code 2 权威移动接入、17 Active Zone 入口矩阵与 Chromium 闭环

> [!summary]
> 针对 Issue `#117 / RF-W038`，把原版 `FUN_004a41f0` 已闭合的 **base-only code 2** 支撑契约接入服务端、客户端预测移动、跳跃接线与运行态诊断，并完成 17 Active Zone 入口矩阵和 fresh Chromium 五场景闭环。
>
> 17 Active Zone 为 **13 个真实地形 + 4 个显式缺失**（`120/220/320/520`）。13 个真实区在 server / client / jump 三类入口全部为 code `2`（各 `13/13`），三类高度一致；4 个缺失区全部 `terrain-unavailable`、`returnCode=null`、`usedCode2=false`，不产生 applied base height。伪造返回码 `0/1/3/4/5` 拒绝 `5/5`，伪造 code `2` 高度改值拒绝 `1/1`；wrapper 与 nested canonical state 的 **33 类**伪造/缺失全部拒绝 `33/33`，覆盖 branch/source/address/radius/mode、坐标与别名/z、基础与支撑高度、reference/baseDelta/factor、auxiliary/collision、queryOrder/propagate/sentinel、nested state 与 distance condition。越界采样 `3/3` fail-closed，非法输入 `1/1` fail-closed。
>
> fresh headless Chrome `159.0.8154.112` + SwiftShader 在 `1440×900` 下完成 5/5 场景；每场景 18 项检查全部通过，五类错误严格为 `0/0/0/0/0`。所有场景使用固定随机源、资产/GPU/水体收敛栅栏与确定性 rAF 协议；同帧双截图 `changedPixels=0`。最终 exact-set **10/10** 文件在连续两轮 `--write` 中逐字节一致，独立 verifier `mismatches=0 / checks=208`。
>
> 本切片只把 **基础高度返回码 2** 纳入权威移动，不把 `f/w` 辅助面、三探针水平扫掠/侧滑、静态 NIF `0x85`、动态桥/墙/台阶或游泳/水位越权接入。移速 `0.1`、100 档 `10`、跳跃初速 `25`、重力 `49`、冷却 `100ms` 均保持未变；`appliedToMovement=false` 作为 W035 历史契约标记保留，W038 的权威接入范围由独立 capability 明示。`RF-W038-R01..R05` 继续 open。

## 1. 本轮范围与失败边界

| 项目 | 结果 | 说明 |
| --- | --- | --- |
| 原版 base-only code `2` | 已接入权威移动 | 只接受真实基础地形返回码 `2`，且 wrapper 与 nested original canonical state 逐字段精确自洽、无辅助面或碰撞回调；其余全部拒绝 |
| 17 Active Zone 入口 | `13 code2 + 4 missing` | server / client / jump 三个入口逐区复算 |
| 缺失地形区 | `4/4` fail-closed | 不造高度、不返回伪码、不标记 `usedCode2` |
| 运行时移动参数 | 未改 | 移速、跳跃、重力、冷却均保持原基线 |
| Chromium 运行取证 | `5/5` 场景通过 | fresh 隔离服务、固定随机源、确定性 rAF、双截图零差异 |
| 原版完整支撑等价 | **未声明** | f/w、水平扫掠、动态对象、静态 NIF `0x85`、游泳/水位均留作残余 |
| 共享发布与 Git | 已映射 `v0.4.12 / V052-01` | root 独立验收后同步 package、release-map、CHANGELOG、发布追溯测试；共享索引与 Git 由 root 集成 |

## 2. 原版定位、实现要求与验收方式

### 2.1 原版定位

| 锚点 | 地址 / 指纹 | 本轮采用事实 |
| --- | --- | --- |
| `FUN_004a41f0` | `0x004a41f0` · `11e3649c52c47f39e00e6c7c63e4a3d0f9d04af9f5485099a6278e77a884a119` | 支撑解析返回码 `0..5`；码 `2` 是基础地形高度支撑。调用者接收最终支撑 Y，并参与贴地/落地比较 |
| `FUN_0040d320` | 支撑调用点位于移动更新链 | 以实体当前坐标为采样点调用 `FUN_004a41f0`，将输出支撑高度用于垂直更新；本轮只消费其中码 `2` 的基础地形值 |
| `FUN_004a40c0 → FUN_004a36e0` | `0x004a40c0` · `e2d00386a1bf90d63ba0e2934479ac2419aacba7cc5970d026146f0c8361baba`；`0x004a36e0` · `1592ac54619cc26735c6ed9562c6a5553dc2ed33b610e3662d84b6fe93c329c2` | 原版三探针水平扫掠、停靠与侧滑；本轮明确不接入运行态，不以其替代基础高度支持 |
| 13 区纯契约证人 | W035 `support-matrix.json` / `RF-W035` | 13 个真实地形区经客户端 `×20` 单位口径均返回码 `2`；4 个区无 height/tinfo 源 |

码 `2` 的原版语义是**基础地形高度支撑**，不是“任何可站立物体”。桥面、静态碰撞、第一/第二辅助面、动态对象或水面即使经别的返回码提供支撑，也不得伪装成 code `2`；缺少基础地形时也不得像素补零。

### 2.2 实现要求

1. **统一身份**：服务端跳跃、客户端预测与游戏运行态只消费 `original-client-FUN_004a41f0-base-only-code2` 的显式 witness。
2. **严格门禁**：除 `returnCode === 2`、`usedCode2 === true` 外，wrapper 与 nested original `state` 必须逐项满足 canonical：`source`、`functionAddress=0x004a41f0`、`radius=180`、`mode=1`、原始坐标与别名/z、`baseHeight` 与 wrapper 世界值、`referenceZ/baseDelta`、code 2 distance condition、`factor=null`、`supportHeight*`、`auxiliariesCalled=false`、`collisionQueriesCalled=false`、完整 canonical `auxiliary/collision/queryOrder/propagate/sentinel`。任一不符即返回具名 blocker，并以 `usedCode2=false`、`appliedToMovement=false`、`appliedAuxiliaryOrCollision=false`、`appliedBaseHeightWorld=null` 回退 fallback ground。
3. **入口同源**：server / client / jump 三类入口对同一 Zone、同一坐标必须得到同一 code `2` 高度；不允许客户端本地近似值绕过共享复算。
4. **缺失不造数**：`120/220/320/520` 必须返回 `terrain-unavailable`、`returnCode=null`、`usedCode2=false`、`appliedBaseHeight=false`。
5. **范围克制**：只保留 `±` 基础高度见证；`f/w`、水平扫掠、NIF `0x85`、动态桥/墙/台阶、水面与游泳均保持未应用，且通过能力对象和残余台账显式暴露。
6. **运动基线不动**：不能借接入支撑状态改变移速、加速度、跳跃初速、重力或冷却来“体感修复”。
7. **确定性取证**：浏览器必须注入固定随机源，等资产、GPU、流式资源、水体收敛后再冻结 rAF；同一冻结帧两次截图必须 `changedPixels=0`。
8. **exact-set 可复算**：10 个普通文件由 manifest 固定；独立 verifier 必须复算矩阵、探针、Chromium witness、PNG 哈希与报告，不接受自指哈希或目录/junction 混入。

### 2.3 验收方式

- **静态矩阵**：逐区枚举 17 Active Zone，复算 server/client/jump 返回码、高度和缺失状态。
- **负例先行**：注入返回码 `0/1/3/4/5`、伪造 code `2` 高度、33 类 wrapper/nested canonical state 伪造或缺失、真实辅助面/碰撞回调、越界坐标与非法输入，必须全部拒绝。
- **运行态**：fresh headless Chromium 跑五场景，检查权威标记、期望高度、零错误、非空截图与双截图零像素差。
- **自动回归**：W038 专项测试、W034–W038 联合回归、移动/网络邻域回归与全部改动文件 `node --check`。
- **独立 verifier**：用 `--verify` 对 exact-set 逐文件、逐字段重算；任何篡改、缺失、额外项或目录混入都必须失败。

## 3. 实现摘要

### 3.1 支撑权威与客户端/服务端接线

- `gayax-web/public/terrain-collision.js`
  - 定义 `BASE_ONLY_CODE2_SUPPORT_*` 常量和 capability：源函数 `0x004a41f0`、20:1 单位转换、半径 `180`、mode `1`、默认距离 `10000`。
  - 声明 applied / notApplied 范围与 `RF-W038-R01..R05` 台账；不是完整 `FUN_004a41f0` 或水平扫掠的实现声明。
- `gayax-web/public/predicted-movement.js`
  - 新增 base-only code 2 权威解析与共享校验：构造 outer wrapper 与 faithful nested original `state`，并逐字段校验 source/address、radius/mode、坐标与别名/z、基础与支撑高度、reference/baseDelta、factor、auxiliary/collision、queryOrder/propagate/sentinel、nested state 与 code 2 distance condition。
  - 将 `supportReturnCode`、`supportResidualIds` 等接入预测移动状态与诊断；仅 code 2 结果参与垂直权威值，其余返回具名 blocker。
- `gayax-web/src/terrain-height.js`
  - 暴露 base-only code 2 权威 snapshot / capability 与来源身份；在实际 callback 被调用时写入 `auxiliariesCalled` / `collisionQueriesCalled`，使伪装的 code 2 辅助面或碰撞路径也被门禁拒绝。
- `gayax-web/src/jump-physics.js`
  - 服务端跳跃只把 `usedCode2=true` 的基础地形结果作为权威来源；非 code 2 或缺失维护既有回退形状，不引入辅助面或碰撞。
- `gayax-web/src/realtime.js`
  - 在运行态快照/诊断中传播 `baseOnlyCode2Support` capability，供客户端与 QA 复算范围和残余项。
- `gayax-web/public/game-app.js`
  - 客户端世界/预测链路使用同一 `BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT` 与权威解析器；在浏览器 witness 中暴露实际 applied/expected height、authority、blocker 与 capability。

### 3.2 运行态与 QA 确定性

- `gayax-web/scripts/qa-rf-w038-base-only-code2-authority.mjs`
  - 以 canonical constructor 生成合法 witness，并对 33 类字段逐项变异，验证统一具名 blocker 与 fallback ground。
  - 固定随机种子 `RF_W038_SERVER_RANDOM_SEED = 0x038c0de2`，LCG 参数 `1664525 / 1013904223 / 2^32`。
  - `random` 与 `mobRandom` 分别以 `seed`、`seed+1` 注入 `createApplication()`，消除 Mob 初始落点使用 `Math.random()` 引发的 199 桥场景跨轮像素波动。
  - 确定性 rAF：`170000` pre-warm → 至少 45 游戏帧 → 精确 ramp 24 帧回溯至 `160000` → 冻结；先等待资产、GPU、流式、地形、模型、水体与 `faceLoading` 收敛。
  - 199 场景相机固定 `yaw=-2.3123257401402455 / pitch=0.12 / distance=60`，目标 `199:z101:414 / building-ge-bridge05`。
  - 任一场景、服务、截图、哈希或五类错误失败即停止；不覆盖既有 exact-set 主目录。
- `gayax-web/scripts/verify-rf-w038-base-only-code2-authority.mjs`
  - 只读复算 17 区矩阵、33 类 canonical 一致性负例、五场景 witness、PNG 解码/非纯色/尺寸、10 文件哈希和 Markdown/report 语义。
- `gayax-web/test/rf-w038-base-only-code2-authority.test.js`
  - 覆盖 17 区矩阵、探针、33 类 canonical state 伪造/缺失、真实辅助面/碰撞回调与组合伪造 witness、五场景、CLI 与确定性随机源契约。
- `gayax-web/test/rf-w038-base-only-code2-qa.test.js`
  - 无 Chromium 依赖地用合成五场景 + 高熵 `1440×900` PNG 生成 exact-set，验证正例与缺失、额外文件、JSON/PNG/Markdown/manifest 篡改、额外目录、文件变目录、entry junction、output junction 等负例。

## 4. 17 Active Zone 入口矩阵

13 个真实区在 server / client / jump 三类入口均返回 code `2` 且高度一致；4 个缺失区全部保持显式缺失。

| Zone / 名称 | 类别 | 地形 | server | client | jump | 基础地面高度 | 结论 |
| ---: | --- | --- | ---: | ---: | ---: | ---: | --- |
| `120` 肯塔城堡 | interior | missing | `null` | `null` | `null` | `fallback 0` | `terrain-unavailable` PASS |
| `121` 遗忘的神殿 | interior | present | `2` | `2` | `2` | `-45` | code 2 / parity PASS |
| `122` 大地之祭坛 | interior | present | `2` | `2` | `2` | `-422.15` | code 2 / parity PASS |
| `131` 遗忘的神殿2 | interior | present | `2` | `2` | `2` | `-146.9` | code 2 / parity PASS |
| `199` 北海之国 | outdoor | present | `2` | `2` | `2` | `47.4279999999997` | code 2 / parity PASS |
| `220` 阿曼德城堡 | interior | missing | `null` | `null` | `null` | `fallback 0` | `terrain-unavailable` PASS |
| `221` 邪教徒的门厅 | interior | present | `2` | `2` | `2` | `-103.883632` | code 2 / parity PASS |
| `222` 风之祭坛 | interior | present | `2` | `2` | `2` | `-422.15` | code 2 / parity PASS |
| `299` 辽野之国 | outdoor | present | `2` | `2` | `2` | `-3.1` | code 2 / parity PASS |
| `320` 斐罗城堡 | interior | missing | `null` | `null` | `null` | `fallback 0` | `terrain-unavailable` PASS |
| `321` 水牢 | interior | present | `2` | `2` | `2` | `240.05` | code 2 / parity PASS |
| `322` 水系变身 | interior | present | `2` | `2` | `2` | `-422.15` | code 2 / parity PASS |
| `399` 日出之国 | outdoor | present | `2` | `2` | `2` | `468.3` | code 2 / parity PASS |
| `410` 自由城市 妮塔 | outdoor | present | `2` | `2` | `2` | `0` | code 2 / parity PASS |
| `499` 国界 | outdoor | present | `2` | `2` | `2` | `367.505984` | code 2 / parity PASS |
| `520` Ekarde's Lair | interior | missing | `null` | `null` | `null` | `fallback 0` | `terrain-unavailable` PASS |
| `599` Island of Red Desert | outdoor | present | `2` | `2` | `2` | `259.1200000000008` | code 2 / parity PASS |

### 4.1 失败闭合探针

| 探针 | 数量 | 期望 blocker / 结果 | 结果 |
| --- | ---: | --- | --- |
| 伪造返回码 `0/1/3/4/5` | 5 | `return-code-not-2` / `base-only-code2-rejected-return-code-*` | `5/5` 拒绝 |
| 伪造 code `2` 高度 | 1 | `code2-support-height-mismatch` | `1/1` 拒绝 |
| 伪造/缺失 code `2` canonical state | 33 | `support-state-*` / `return-code-not-2` / `code2-support-height-mismatch` | `33/33` fail-closed |
| 越界采样 | 3 | server `terrain-sample-unavailable`；client `base-height-unavailable`；jump `terrain-sample-unavailable` | `3/3` fail-closed |
| 非法输入 | 1 | `support-input-invalid` | `1/1` fail-closed |
| 缺失地形区 | 4 | `terrain-unavailable`、`returnCode=null`、`usedCode2=false` | `4/4` fail-closed |

33 项 canonical 一致性矩阵覆盖四组边界：身份/常量（`returnCodeMeaning`、nested `returnCode`、`branch`、`source`、`functionAddress`、`radius`、`mode`）、坐标与高度（坐标缺失、`xWorld` 别名、nested 坐标、`baseHeightWorld/baseHeightClient`、wrapper/nested `baseHeight`）、参考与距离（`referenceZOriginal=999999`、`referenceZ`、`baseDelta`、`supportHeight/supportHeightClient/supportHeightWorld`、非空 `factor`、code 2 distance condition）、辅助/碰撞与顺序（`auxiliariesCalled`、`auxiliary.usedFirst`、`collisionQueriesCalled`、`collision.preliminary.called`、`collision.primary.hit`、`collision.hasSupport`、`queryOrder` 注入、`propagate.setMode`、`sentinel.restored`、nested state 缺失）。全部拒绝结果均保持 `usedCode2=false`、`appliedToMovement=false`、`appliedAuxiliaryOrCollision=false`、`appliedBaseHeightWorld=null`、`ground=21`。此外，真实辅助面/碰撞回调调用与组合伪造 witness 也由实际 callback flag 拒绝。

## 5. Fresh Chromium 五场景闭环

### 5.1 固定浏览器与取证协议

- 浏览器：Google Chrome `159.0.8154.112`，headless，SwiftShader WebGL。
- 视口：`1440×900`、DPR `1`；每个场景独立隔离内存 SQLite 服务与固定角色位置，不使用自然漫游状态。
- 帧协议：pre-warm 时间戳 `170000`，至少 warm 45 游戏帧，精确 ramp 24 帧回溯至冻结时间戳 `160000`；资产、GPU、streaming、terrain、model、water、faceLoading 全部收敛后冻结。
- 水体栅栏：等待 `waterAssets` 进入终态且 ready 记录 `gpuReady=true`，避免异步 GPU 上传造成跨轮像素漂移。
- 截图完整性：同冻结帧双截图要求 `changedPixels=0`，每张图非纯色；五类错误分别统计 `consoleErrors / pageErrors / requestFailures / failedResponses / serverErrors`。

### 5.2 五场景结果

| 场景 | Zone / 坐标 | 期望 | 观察 | 截图字节 / 采样色 / SHA-256 | 五类错误 |
| --- | --- | --- | --- | --- | --- |
| `zone299-slope` | 299 `(18967,8378)` | code 2 @ `392.87676800000156` | code 2 @ `392.876768` / authority `true` | `1,566,549 B` / `5,298` 色 / `e70037599bd2642014943e24b412938011ec831bb6120d2e833c14cd024a6abc` | `0/0/0/0/0` |
| `zone199-bridge` | 199 `(4739.8,13258.1)` | code 2 @ `-1.4119907840000452` | code 2 @ `-1.411990784` / authority `true` | `1,085,898 B` / `5,492` 色 / `27f0935b94585eb0bcd459713420c4e3691464c1fd70aee6cced4148837b6798` | `0/0/0/0/0` |
| `zone131-interior` | 131 `(3328,1352)` | code 2 @ `-146.9` | code 2 @ `-146.9` / authority `true` | `282,760 B` / `1,778` 色 / `35d7ee43f6ef5390529c6d7357e500e699ed4b56719ba770e113a70ef5326bfa` | `0/0/0/0/0` |
| `zone410-outdoor` | 410 `(2500,2500)` | code 2 @ `0` | code 2 @ `0` / authority `true` | `1,183,855 B` / `4,240` 色 / `2b89ed68cbe5ef1d2124ba1522452768e454a46baf964cc61a991795b2e03db5` | `0/0/0/0/0` |
| `zone120-missing-failclosed` | 120 `(585,1890)` | fail-closed | `terrain-unavailable` / `usedCode2=false` | `1,628,213 B` / `6,097` 色 / `fd11bea77ba4814b293363218d95b4d40f2894b3542feb48b20910d27bcefea2` | `0/0/0/0/0` |

五场景每场景 18 项 check 全部为 `true`；`authority` 只表示本轮 base-only code 2 接入成立，不等于完整原版支撑系统或动态桥面碰撞成立。

### 5.3 水体运行态

| 场景 | 状态 | ready 记录 | shape 数 | 解释 |
| --- | --- | ---: | ---: | --- |
| `zone299-slope` | `ready` | 3 | 27 | 水体运行态已就绪且 GPU 收敛 |
| `zone199-bridge` | `ready` | 5 | 93 | 水体运行态已就绪且 GPU 收敛 |
| `zone131-interior` | `not-applicable` | 0 | 0 | 室内场景无适用水体 |
| `zone410-outdoor` | `blocked-placement` | 0 | 0 | 运行态拒绝不合格 placement；不伪造就绪 |
| `zone120-missing-failclosed` | `not-applicable` | 0 | 0 | 缺失地形场景不提供水体支撑 |

### 5.4 确定性双跑

连续两轮分别生成 Run G 与正式输出，**10/10 文件逐字节一致**；199 桥场景相机与目标在固定随机源和确定性帧协议下稳定复现。

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `matrix.json` | 101,162 | `bedd43bfde98b18ca9fc41aa7d80c2378b4ef209dc83f07eca5ab023dd7da226` |
| `browser-witness.json` | 54,781 | `ce94792ca9c940468238aa8de5cac7cc4e840d7ab4fcb0eb8008e24e84f13fd8` |
| `report.json` | 169,758 | `f411e656bbf3cd5f9b0c5fd55d2cbd6c92047a5fb97f99624320703dd17440c3` |
| `report.md` | 9,905 | `275bc776bfed06a82a9999bfab5510a15eeb5d88f391f553cc9ea5a12f364c48` |
| `zone299-slope-code2.png` | 1,566,549 | `e70037599bd2642014943e24b412938011ec831bb6120d2e833c14cd024a6abc` |
| `zone199-bridge-code2.png` | 1,085,898 | `27f0935b94585eb0bcd459713420c4e3691464c1fd70aee6cced4148837b6798` |
| `zone131-interior-code2.png` | 282,760 | `35d7ee43f6ef5390529c6d7357e500e699ed4b56719ba770e113a70ef5326bfa` |
| `zone410-outdoor-code2.png` | 1,183,855 | `2b89ed68cbe5ef1d2124ba1522452768e454a46baf964cc61a991795b2e03db5` |
| `zone120-missing-failclosed.png` | 1,628,213 | `fd11bea77ba4814b293363218d95b4d40f2894b3542feb48b20910d27bcefea2` |
| `manifest.json` | 3,347 | `7e07435e1fefea98a1df5e6a903bc34efe8555db317704aad05d88de45ac2740` |

产物目录：`gayax-web/output/rf-w038-base-only-code2-authority/`。

## 6. 验证结果

| 门禁 | 结果 | 说明 |
| --- | --- | --- |
| `node --check`（相关源码、测试、脚本） | PASS | 10 个相关文件全部通过 |
| W038 两测试文件 | **13/13 PASS** | 含 33 类 canonical state 负例、真实回调与组合 witness、确定性随机及 exact-set / 篡改负例 |
| W034–W038 七文件联合回归 | **54/54 PASS** | 支撑、扫掠、地形、跳跃与 W038 联动 |
| 八文件移动回归 | **77 tests / 76 PASS / 1 FAIL** | 唯一失败为已知 `test/jump-server.test.js:373`，未修 |
| realtime / multiplayer / reverse-jump 邻域回归 | **24/24 PASS** | 运行态与联机契约无新增失败 |
| QA 无参回读 | PASS | `files=10/10`、`zones=17`、`browser=5/5`、manifest SHA-256 一致 |
| 独立 verifier `--verify` | PASS | `exactFiles=10`、`zones=17`、`scenarios=5`、`mismatches=0`、`checks=208` |
| 连续两轮确定性输出 | PASS | 10/10 文件逐字节一致 |

### 6.1 已知既有失败

`gayax-web/test/jump-server.test.js:373` 保持已知失败：旧夹具首个 `predictedZ≈2e-17` 分支仍断言 `5e-7`，与本轮严格的支撑/落地判定不一致。按边界未修改旧夹具、未放宽产品规则；W038 不以此失败为由削减 fail-closed 门禁。

## 7. 自动正负例测试

`rf-w038-base-only-code2-qa.test.js` 在不启动 Chromium 的情况下构造合成五场景与高熵 `1440×900` PNG，实际生成并验证 exact-set：

- **正例**：10 文件 exact-set、manifest、报告与哈希全部通过独立 verifier。
- **canonical state 负例**：33 类 wrapper/nested 字段伪造或缺失逐项拒绝，真实辅助面/碰撞回调与组合伪造 witness 均不能伪装 code 2。
- **缺失 / 额外**：删除任一受管文件、增加额外文件或额外目录均拒绝。
- **内容篡改**：JSON、PNG、Markdown、manifest 任一字节变化均拒绝。
- **类型/挂载攻击**：期望文件被替换为目录、entry junction、output junction 均拒绝。
- **路径闭合**：只接受普通文件；exact-set 不允许隐藏文件或子目录混入。
- **随机源契约**：seed 与 seed+1 分别注入 `random` / `mobRandom`，LCG 输出可复算。

该测试使 exact-set 守卫独立于浏览器与 GPU，可在 CI 和普通 Node 环境稳定执行。

## 8. 源码与测试哈希

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `gayax-web/public/game-app.js` | 271,683 | `ab722f26fc11f69b89d543bb9bcd9a86acf0115c93906aded3be80f1a1e81843` |
| `gayax-web/public/predicted-movement.js` | 40,311 | `8176f3fc9be8eda315977bb5cc6c24e0b4fd5130e6922e8c5973404952795ef7` |
| `gayax-web/public/terrain-collision.js` | 39,598 | `1f9af57cb7e0de7920a5d1f08a3f85c0d7b22fbf620fa8df79fc29d1edbede57` |
| `gayax-web/src/jump-physics.js` | 10,026 | `9039ff021c7872ceac036ff523da023540c1d52096fc4e91ccf1127026b836d6` |
| `gayax-web/src/realtime.js` | 122,960 | `46e921d1f879f3732fd1d95c0aa9adefd4a8d9c170b2752a32607128fe9af781` |
| `gayax-web/src/terrain-height.js` | 42,004 | `fa5052eadbcc4f2469896e318e1179d54034562971a7a607bd1cc78b9c0bc1a3` |
| `gayax-web/scripts/qa-rf-w038-base-only-code2-authority.mjs` | 123,058 | `ca72c18542fe5766dff267752ce24fcd1ba37e6352c7335578bd3e45807ba428` |
| `gayax-web/scripts/verify-rf-w038-base-only-code2-authority.mjs` | 83,353 | `9374e3f5b721bbfdddf9e338a37d11e97e0aea739785cb65c031ad823f898274` |
| `gayax-web/test/rf-w038-base-only-code2-authority.test.js` | 32,597 | `a087178f228fdd293cefc96ce865813499923769577df28b20d952e14a1bcc12` |
| `gayax-web/test/rf-w038-base-only-code2-qa.test.js` | 24,727 | `122951e6c7ef3f45f503d937c5fd9ffac145d6edf6192c9259f4e88b48a1b6bd` |

W038 Worker 未触碰 `gayax-web/public/world-renderer.js`、W037 / E144–E146 相关文件、`gayax-web/data/`、共享索引与版本文件；root 独立验收后仅在发布集成中写入 `v0.4.12 / V052-01` 映射。

## 9. 残余台账

| ID | 领域 | 状态 | 要求 / 未闭合点 |
| --- | --- | --- | --- |
| `RF-W038-R01` | `auxiliary-surfaces-f-w` | open | 第一/第二辅助面 `f/w` 未接入；base-only code 2 不读取辅助表面，也不把 `f/w` 命名成水或桥 |
| `RF-W038-R02` | `three-probe-sweep-and-side-slip` | open | `FUN_004a36e0` 三探针水平扫掠、停靠余量与不对称侧滑未接入权威移动本切片 |
| `RF-W038-R03` | `static-nif-proxy-0x85` | open | 静态 NIF `0x85` 分派过滤、propagate 时序与运行态代理实例尚未接入 |
| `RF-W038-R04` | `dynamic-bridge-wall-step-golden` | open | 动态桥面、墙角、台阶的原版逐帧黄金轨迹未闭合；禁止用经验几何替代 |
| `RF-W038-R05` | `swimming-and-water-level` | open | 返回码 2 不代表水面、涉水或游泳；水位与游泳逻辑保持关闭 |

W035 历史字段 `stateAppliedToMovement=false` / `appliedToMovement=false` 属于“支撑状态机纯契约未应用”标记，本切片予以保留；W038 的 base-only code 2 接入由新 capability 的 applied/notApplied 范围单独表达，避免把码 `2` 接入误写成完整支撑系统接入。

## 10. 回滚边界与交接

- W038 生产改动限定于 `terrain-height.js`、`terrain-collision.js`、`predicted-movement.js`、`jump-physics.js`、`realtime.js`、`game-app.js` 的 base-only code 2 权威契约与接线。
- 若整体回滚，应恢复上述六文件在 W038 之前的基线，移除 W038 两个脚本、两个测试和 `gayax-web/output/rf-w038-base-only-code2-authority/` 整个 exact-set；不得只删除报告或保留半套产物。
- 产品回滚不涉及地形原始数据、地图资产、`world-renderer.js`、W037 / E144–E146，无需数据迁移；若回滚发布，须同时撤销 `v0.4.12 / V052-01` 的 package、release-map 与 CHANGELOG 映射。
- exact-set 10 文件必须整体保留或整体失效；重跑 `--write` 后必须复算 manifest、报告哈希与双跑一致性，不能沿用旧截图或旧哈希。
- `test/jump-server.test.js:373` 为既有失败，不随 W038 回滚或修复；后续处理需单独建项并给出原版落地语义依据。
- 本切片已由 root 独立验收并映射为 `v0.4.12 / V052-01`；Worker 阶段未写版本文件，root 集成提交负责版本文件、共享索引、Issue 与 Git，未推送远端。

## 11. 复跑命令

```powershell
cd gayax-web
node --check scripts/qa-rf-w038-base-only-code2-authority.mjs
node --check scripts/verify-rf-w038-base-only-code2-authority.mjs
node --test --test-reporter=spec test/rf-w038-base-only-code2-authority.test.js test/rf-w038-base-only-code2-qa.test.js
node scripts/qa-rf-w038-base-only-code2-authority.mjs --write
node scripts/qa-rf-w038-base-only-code2-authority.mjs
node scripts/verify-rf-w038-base-only-code2-authority.mjs --verify
```
