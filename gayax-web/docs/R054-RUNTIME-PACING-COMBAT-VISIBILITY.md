# R-054 · 运行时卡顿、战斗反馈、入口构图与 Mob 运行态

> 日期：2026-12-17
> 证据：E62（续接 E61；R-054）
> 链路：C49
> 范围：降低环境清单与 Mob 热路径开销，稳定入口镜头构图，增强技能特效/伤害跳字可读性，复核主线角色装备可见性，并将精确仇恨增量、最高仇恨重选与 `spawn+0xb50` 映射接入 Mob 运行态。未操作虚拟机 GUI，未修改原客户端、旧服务端、资源包或 VMDK。

## 1. 结论

1. **运行时与清单开销继续下降**：`/api/environment-assets/manifest` 去除重复的大 `records` 载荷、缓存序列化 Buffer，并返回 `Cache-Control: public, max-age=300`；本机响应从约 27,542,510 B 降至 4,141,506 B（减少 84.96%，约 6.65×）。Mob 运行时新增 `resolveMob`、战斗统计与 NPC 外观缓存，空世界无 Mob runtime 时跳过初始化；站位数值网格优化后站位 SHA 保持不变。主线 `3000` 移动持续均速 `99.66`、窗口均速 `96.257`、方向对齐 `1`，无 Long Task。
2. **入口镜头改为面向真实建筑簇**：`resolveEntryCameraFraming()` 保留 `CreateLocID heading` 作为角色朝向，镜头独立寻找附近可居住建筑簇；当前主线恢复位置命中 3 栋建筑，目标 `(958.0333, 13275.3167)`、`source=environment-building-cluster`、`fidelity=web-replica-temporary`。该构图是 Web 启发式，不是原版相机公式。
3. **战斗 VFX 与伤害跳字已增强到主端口可见**：新增 `COMBAT_FEEDBACK_READABILITY_MODE='web-replica-readable-vfx-v2'`，放大原版 PNG、增加描边/光环/底色与屏边安全区。隔离 smoke 的像素差分普攻 changed/strong `15014/11331`，Art 31 施法 `2612/1871`、命中 `11232/8132`，reduced-motion `27765/22274`；移动端跳字 `20.28 px`、徽章 `9.6 px`、斩击框 `70.3906 px`，槽位回收后 `recoveredSlots=0`。该模式是可读性增强，不是原版固定管线。
4. **主线真实角色已确认装备挂点与渲染资源就绪**：`demo_player / 123123` 初始画面 `attachmentMeshes=4`、`weaponAttachmentActors=3`、`selfAttachmentMeshes=2`，装备附件加载与错误均为 `0`；近场实绘 36 栋建筑、7 棵树、96 个散布。隔离装备探针继续验证 `294/305/307` 与 `135/189`，但主线尚无自动装备像素差断言，不能据此宣称所有物品和所有视角都足够显眼。
5. **Mob 运行态接入精确仇恨与脱战路径**：接入总/实际伤害仇恨增量、`findMaxHateTarget`、`computeHateHvModStatus/Final`、60 tick 衰减、目标失效重选与无候选单次 `evade`；`spawn+0xb50` 由 `runSpeed/positionType` 推导，`fixed/statue` 减 `10000`。仍存在 `attributeByte=0`、目标状态标志 `0`、攻击者加成 `0` 的显式兼容默认，`NPCSample+0x10` 系数未导入。
6. **回归基线必须保留失败与边界**：全量 Node 为 **535 tests / 534 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=121752.4322`），唯一失败仍是外部 VMDK 漂移 `zoning-points.test.js:106` 的 `1887 !== 1909`，不得写成全绿。主线 live 为 **18/18**，但三次攻击后目标还剩 `2/100 HP`，本轮未完成主线击杀验证。

**严格边界**：性能数据来自本机 Intel UHD Graphics 630 / Chromium 抽样，不外推低端硬件、移动端、WAN 或长时认证；压力调度仍记录 `droppedSteps=11`、`droppedMs=563.6936`，主线审计期间约 `6 步 / 328.9 ms`。无头主端口 rAF 约 `29.94 Hz`；首次进入 Zone 499 的同步物化暂停约 `0.41 s` 仍存在。尚未在战斗 VFX 激活期间专门测 FPS/帧耗时，多重 `drop-shadow` 与放大特效存在额外 GPU 成本风险。

## 2. 原版实现对照

| 子系统 | 原版 / 逆向证据 | E62 Web 实现 | 保留边界 |
| --- | --- | --- | --- |
| 入口镜头 | `CreateLocID heading` 为角色朝向；原版镜头选取公式未完整恢复 | 角色朝向保持；镜头在附近可居住环境中寻找建筑簇，输出 `entryFraming` 诊断 | `environment-building-cluster` 为 `web-replica-temporary` 启发式；不计地形/散布遮挡 |
| 技能与普攻反馈 | Art/Magic PNG、`combat.event`、固定槽位 VFX/跳字 | `web-replica-readable-vfx-v2` 放大、描边、光环、安全区与跳字增强 | 非原版尺寸/混合管线；Art 3001 使用显式回退 |
| 装备外观 | `item.grs` NIF、`Dummy_*` 骨骼、贴图与控制器 | 主线确认挂点/GPU/请求就绪；隔离 Chromium 像素探针验证卸装回 baseline | 挂点轴向/尺度、条件槽、`NiPixelData`、`weapon_ammo` 未闭合；主线无像素自动断言 |
| Mob 仇恨 | `recordHostileAction`、raw/HV modifier、`findMaxHateTarget` 与 60 tick 衰减 | 总/实际伤害进入运行态，接入最高仇恨重选、目标失效处理与单次 evade | 多项兼容默认与 double 精度边界仍在 |
| Mob timing | `make_spawn_npc` 将 `NPC+0x3c` 写入 `spawn+0xb50`，`positionType=0/3` 减 10000 | `runSpeed/positionType` 推导 `spawn+0xb50`，缺省时显式回退 | 推导映射不是直接读取二进制字段 |
| 环境清单 | 原版资源为构建/归档输入，不存在此 Web HTTP 接口 | 移除重复 `records`、缓存 Buffer、5 分钟公开缓存 | 只影响工程清单接口，不是客户端主循环卡顿的单一根因 |

## 3. 卡顿、清单与移动

### 3.1 服务端与 Mob 热路径

- `/api/environment-assets/manifest` 不再重复发送大 `records` 数组，序列化结果缓存为 Buffer，并返回 `Cache-Control: public, max-age=300`。本机实测 27,542,510 B → 4,141,506 B，减少 23,401,004 B（84.96%）。
- `src/mob-runtime.js` 缓存 `resolveMob`、战斗统计与 NPC 外观；没有世界或没有 Mob runtime 时跳过初始化；`src/mob-ai.js` 与 `src/realtime.js` 同步接入。
- `src/mob-presentation-spacing.js` 改用数值网格加速站位查询；优化前后站位 SHA 相同，不改变权威出生坐标语义。
- `src/realtime.js` 保留固定 20 Hz 调度与既有快照/持久化合并策略。清单缓存收益与客户端/Mob 热路径收益来自不同采样，不能包装成严格 A/B 因果证明。

### 3.2 性能与移动实测

- `runtime-performance-report.json`：**12/12** 断言通过。
- 静置：`98.37 FPS`；frame gap p95/max `19.8/35.4 ms`；主循环 p95/max `19.2/34.1 ms`；render p95/max `18.3/33.7 ms`；慢帧 18 次；Long Task `0`。
- 移动：均速 `99.41`；逐帧速度 P05/P50/P95/max `95.22/100/100/101.52`；`skippedFrameCount=0`；最大预测超前 `0 ms`；`predictionClockAligned=true`；首输入等待约 `7.9 ms`；Long Task `0`。
- 主线 `r054-main-port-live-report.json`：真实 UI 登录 `demo_player / 123123`，Lv.100、Zone 199；移动持续均速 `99.66`、窗口均速 `96.257`、方向对齐 `1`、预测/权威位置最终一致、无 Long Task。
- 无头主端口 rAF 中位数约 `33.4 ms`，即 `29.94 Hz`；这是无头采样环境，不可写成 60 FPS。
- 服务端压力调度 `droppedSteps=11`、`droppedMs=563.6936`；主线 live 前后增量约 `6 步 / 328.9 ms`。因此不能宣称全场景零丢步。
- 首次进入 Zone 499 的同步物化暂停约 `0.41 s`；本轮未消除该冷启毛刺。
- 尚无战斗特效激活期间的专门 FPS/帧耗时、低端硬件、移动端实战、WAN 延迟/丢包或长时稳定性认证。

## 4. 技能特效与伤害展示

### 4.1 可读性模式

- `public/combat-feedback.js` 导出 `COMBAT_FEEDBACK_READABILITY_MODE = 'web-replica-readable-vfx-v2'`，VFX 层、跳字节点与诊断状态统一携带该模式。
- 原版 PNG 被放大并增强亮度/对比度，附加描边、光晕、核心渐变与安全的屏边偏移；`public/game.css` 同时强化跳字字号、描边、徽章与斩击/爆点生命周期。
- 该增强目标是让真实现有资源在默认第三人称距离下可辨认；资源与帧序列来源不因此升级为 1:1，仍保留 `web-replica-temporary` 边界。

### 4.2 Chromium 隔离烟测

- `combat-feedback-browser-report.json`：`status=passed`，报告没有 `assertions` 数组，不得写成“N/N 断言”。
- 普攻：`-16`、`0003_01.png`，像素 changed/strong `15014/11331`。
- Art 31：`0065_00 → 0026_00 → 0027_00`、`-20`、`2500 ms`；cast changed/strong `2612/1871`，hit `11232/8132`；WAV `fire_cast1 / fire_hit2` 返回 `200/206`。
- reduced-motion：`-20`，changed/strong `27765/22274`；玩家受击 `-17`，闪避与暴击 `-15` 展示保留。
- 移动端 `390×844`：跳字字号 `20.28 px`、徽章 `9.6 px`、斩击框 `70.3906 px`；槽位回收后 `recoveredSlots=0`，浏览器/服务端错误 `0`。
- 隔离 smoke 将角色固定为 20 级并抬高目标 HP；它只证明反馈呈现与槽位生命周期，不证明击杀、平衡或掉宝。

### 4.3 主线真实角色动作

`r054-main-port-live-report.json` 在主线 `3000` 对 Lv.1“徘徊之人形”依次施放：

| 动作 | 目标伤害 | 目标 HP 快照 | 首反馈 | 视觉资源 |
| --- | ---: | --- | ---: | --- |
| 技能 19 | `37` | `63/100` | `16.9 ms` | 原生 `0042_00..03.png` |
| 普攻 | `29` | `34/100` | `24.6 ms` | `0003_01..04.png` |
| 技能 41 | `32` | `2/100` | `22.1 ms` | Art 3001 显式回退 `0003_01..04.png` |

- 三次动作均满足 `readability=web-replica-readable-vfx-v2`，主线事件与截图可见 VFX/跳字。
- 目标最终还剩 `2 HP`，**本轮未完成主线击杀验证**；不能据此宣称击杀/掉宝闭环已重新通过。
- `Art 3001` 没有已解析的原版 VFX，使用 `0003_01..04.png` 是明确回退，不冒充 Art 3001 原生特效。
- 尚无高密度多人/多怪同屏且 VFX 持续激活时的帧耗时认证；CSS 多重 `drop-shadow` 与混合模式需纳入后续性能门控。

## 5. 装备与入口画面

### 5.1 主线装备运行态

- 主线角色初始装备计数：`attachmentMeshes=4`、`weaponAttachmentActors=3`、`selfAttachmentMeshes=2`；挂点含 `Dummy_weapon_l`、`Dummy_weapon_r`、`Dummy_shield`。
- 装备模型 `249/116/101` 均 `ready` 且 `hasGpu=true`；相关网格/纹理请求返回 200，装备附件加载中与错误均为 `0`。
- 近景复位截图可人工核对武器/盾牌，但主线没有自动像素差断言；默认 34 距离下小尺寸装备仍可能不醒目，不能外推所有物品可见性。
- 隔离 `:memory:` 场景探针：`294/305/307` **16/16**，changed/strong `2480/814`、`5564/2503`、`4131/2919`，均绑定 `Dummy_weapon_r`，清空回 baseline `0/0`（`294` 单通道最大 1 噪点）；`135/189` **12/12**，节锤 `19234/7569`、圆月盾 `4259/2822`，清空 `0/0`。
- 这些隔离探针证明资源、API、SQLite、GPU、骨骼和像素链路；Path bank/roll、Billboard 非 `0/1` 全向近似、内嵌 `NiPixelData`、条件槽、`weapon_ammo` 与逐件轴向/尺度仍未闭合。

### 5.2 入口构图与地面

- `public/world-renderer.js` 的 `resolveEntryCameraFraming()` 在 `CreateLocID heading` 之外独立查找可居住建筑簇，排除 `building-ge-tru-ston*` 等岩石/地貌资产；当前主线命中 3 栋建筑簇，镜头目标 `(958.0333, 13275.3167)`，距离约 `466.4`。
- 无建筑簇时回退 `spawn` 朝向，非新手村无密集建筑时回退 `spawnHeading`。该启发式只使用建筑位置，不计算地形或散布遮挡。
- 主线地面状态：baseMap `5/5`、detail `49/49`、decal `20/20`、lighting `5/5`、failed `0`。主线初始相机附近实绘 36 栋建筑、7 棵树、96 个散布；镜头移动后会随流式/视锥变化。
- `environment-render-report.json`：**13/13**；Zone `199/299/399` 近场实绘建筑 `26/5/2`，draw calls `46/90/17`，桌面/移动端、WebGL 上下文恢复、网络与服务端日志均无错误。

## 6. Mob 运行态仇恨与 timing

### 6.1 已接入运行态

- 攻击动作将总伤害与实际伤害传入运行态仇恨增量；目标建立/切换调用 `findMaxHateTarget`，并按 `computeHateHvModStatus` / `computeHateHvModFinal` 计算状态与最终系数。
- 每 60 次 AI step 执行一次仇恨衰减；当前目标死亡、失效或不再有合法候选时，先解析已存在仇恨节点，再重选合法目标；无候选立即单次 `enterEvade`，清理目标/仇恨/接敌标志，不重复求援或攻击。
- `spawn+0xb50` 从 `Math.trunc(runSpeed)` 推导；`positionType` 为 `fixed` 或 `statue` 时减 `10000`；缺失 `runSpeed` 时显式使用兼容默认并记录 `compat-missing-run-speed-default-0`，保留真实 `null` 与负值。
- 拒绝掩码分层：`findMaxHateTarget` 默认只拒绝 `0x2000`，运行时显式传入 `0x2200` 以同时执行战斗阶段的 `0x200` 过滤；导出常量保留组合掩码。

### 6.2 兼容近似与未闭合

- `attributeByte=0` 来自 `compat-approximation-default-0`，`runtime-hate-hv-final` 当前仍是显式兼容近似；`NPCSample+0x10` 系数尚未导入。
- 目标状态标志默认 `0`、攻击者仇恨加成默认 `0` 均是兼容输入，不是已证实的原版全字段映射。
- 仇恨衰减主公式仍使用 JS double；float32/x87/FMA 顺序只有边界夹具（如 `rawHate=833, met=0, statusMod=1, finalMod=10` 的 1 与 0.49999997 差异），尚未替换主公式。
- `spawn+0xb50` 是推导结果而非直接读取二进制字段；`MOB_AI_SOURCE` 整体仍为 `web-replica-temporary`。完整 `heartbeat`、普通求援事件队列、wimpy/flee、MET 施法槽位与怪物技能仍未闭合。

## 7. 验证状态与产物身份

### 7.1 Node

| 验证 | 结果 | 口径 |
| --- | --- | --- |
| 全量 Node | **535 tests / 534 pass / 1 fail / 0 cancelled / 0 skipped**，`duration_ms=121752.4322` | 唯一失败为既有外部 VMDK 漂移 `zoning-points.test.js:106` 的 `1887 !== 1909`；不得写成全绿 |
| 定向改动测试 | **129 tests / 129 pass / 0 fail / 0 cancelled / 0 skipped**，`duration_ms=30747.7857` | 覆盖战斗反馈、环境清单、魔法资源、Mob 仇恨/运行时、站位、实时调度与入口构图对应的 8 个测试文件 |
| 静态检查 | 改动 JS **18/18** `node --check` 通过；`git diff --check` 通过 | 仅保留仓库既有 LF/CRLF 提示，无空白错误 |

全量日志：`gayax-web/output/r054-full-node-tests.log`，**49,888 B**，SHA-256 `de4eb6329a70ad483ce059d9e67da859b9e3826cbbea97400c10d8d8e0ddc128`。

### 7.2 Chromium / 探针

| 验证 | 结果 | 说明 |
| --- | --- | --- |
| 性能 | **12/12** | 本机硬件 GPU 抽样；仍记录调度丢步与首次 Zone 499 冷启暂停 |
| 主线 live | **18/18** | `checks` 18 项全真；目标剩 2 HP，未完成击杀 |
| 战斗反馈 | `status=passed` | 隔离内存夹具，无 `assertions` 数组 |
| 环境 | **13/13** | 三村、移动端与上下文恢复 |
| 扩展装备 | **16/16** | 隔离 `:memory:` 场景 |
| R046 装备 | **12/12** | 隔离 `:memory:` 场景 |

### 7.3 产物与归档哈希

| 产物 | 字节 | SHA-256 |
| --- | ---: | --- |
| `gayax-web/output/r054-full-node-tests.log` | 49,888 | `de4eb6329a70ad483ce059d9e67da859b9e3826cbbea97400c10d8d8e0ddc128` |
| `gayax-web/output/playwright/environment-render-report.json` | 1,571,439 | `56d7692b8be002728289533471078313e4475ed20d2c58b0eda6528df21144b0` |
| `gayax-web/output/playwright/environment-render-report.md` | 1,165 | `28da7e7ac35a0bc9f88c23a7494831aa1fd1d05dea16c06b868c6e9bbda65856` |
| `gayax-web/output/playwright/runtime-performance-report.json` | 125,643 | `38bc31ba00b9dbd2bfcf913acc157c6a8c12439a92089a797f436146f7af52b8` |
| `gayax-web/output/playwright/runtime-performance-report.md` | 2,726 | `af1131576ec2e754302194f4af0873a2c32d691fad7d52d2235ebf5cdddeae18` |
| `gayax-web/output/playwright/r053-extended-equipment-probe-report.json` | 345,638 | `a5d914825f367b593bdd4fd547706eeb1f3313b7aca0340a3b627268576756d6` |
| `gayax-web/output/playwright/r053-extended-equipment-probe-report.md` | 4,784 | `6bd960c3e98ced78fabf6cc33b929bc960a28cf31a17640a1d995118de05f2b3` |
| `gayax-web/output/playwright/r046-recovered-equipment-probe-report.json` | 201,520 | `8d5bfdeff42ee89c1fdffdadcc597d5033d6138cc8712dd48bb0b88b0d2b556d` |
| `gayax-web/output/playwright/r046-recovered-equipment-probe-report.md` | 2,081 | `0e6a1623106df13d7513fe817ecd74240bee7704bd810cf470bf0bcea9cd86c5` |
| `gayax-web/output/playwright/r054-main-port-live-report.json` | 2,285,040 | `4f8c0f0c15f1f2ee15f1c81455fa5ef95b9ac93c795467cba9a467820af10bb0` |
| `gayax-web/output/playwright/combat-feedback-browser-report.json` | 34,532 | `35e01dc4149a3b798463e3bf234ed7167fcdddd1ab80757687ef2b5307bfaeb9` |
| `r054-main-port-live-baseline.png` | 1,235,551 | `e050aad7aeb57190d39967422f2a47f2b7351f417e5cb12cd418707e30feb3a6` |
| `r054-main-port-live-equipment.png` | 1,209,888 | `4d68a788525c1c6d307ae3055e8f8f02cb7b23d827ef2e13db813b46e8363721` |
| `r054-main-port-live-movement.png` | 1,128,528 | `6fdd14432351f4b49f285a44fc126bafd1403834e53c861f3e4370961cb77ee5` |
| `r054-main-port-live-skill19.png` | 1,186,078 | `3a8fca2877d1ee8843d75b1468c3e06b3160b0b05db6531776dda701ebf120cc` |
| `r054-main-port-live-skill19-float.png` | 1,353,028 | `8c0c74d5342d24bf47f575be2668f5d4485a0a503209cf56c4ed1a4815fea026` |
| `r054-main-port-live-basic.png` | 1,139,385 | `d124a39e8a20813a9e9cc7f48216dd1506b500f3b486cf0d8759da1ff3ddabe9` |
| `r054-main-port-live-skill41.png` | 1,141,923 | `a67d286d661ec46d3218f8dc99b4d255cb92d1fe859a883a6891a64563690b91` |

`r054-main-port-live-audit.mjs` 位于 ignored 的 `gayax-web/output/playwright/`，只是本机一次性探针，不是仓库内可复现脚本。

### 7.4 本轮代码与测试修改

- 战斗反馈：`public/combat-feedback.js`、`public/game.css`、`scripts/combat-feedback-smoke.mjs`。
- 入口构图：`public/world-renderer.js`。
- 清单与性能：`src/environment-assets.js`、`src/server.js`、`src/mob-presentation-spacing.js`、`src/realtime.js`。
- Mob 运行态：`src/mob-ai-exact.js`、`src/mob-ai.js`、`src/mob-runtime.js`。
- 测试：`test/combat-feedback.test.js`、`test/environment-assets.test.js`、`test/magic-assets.test.js`、`test/mob-ai-exact.test.js`、`test/mob-ai-runtime-exact.test.js`、`test/mob-ai.test.js`、`test/realtime-scheduler.test.js`、`test/world-renderer.test.js`。

## 8. 严格边界与下一轮入口

1. **命中与击杀**：主线三动作将目标打至 `2/100 HP`，未验证击杀；隔离战斗 smoke 使用固定等级与抬高 HP，只适合反馈呈现回归。
2. **性能**：战斗 VFX 激活时无专门 FPS/帧耗时断言；CSS 多重阴影与放大 PNG 的 GPU 成本、低端硬件、移动端实战、WAN 与长时测试仍未覆盖。
3. **装备**：主线只确认资源/GPU/挂点/错误清零，没有自动像素差；隔离探针不能外推所有物品和默认 34 距离视角。
4. **Mob AI**：兼容默认与 double 精度边界仍在；完整 `heartbeat`、普通求援队列、wimpy/flee、MET 施法槽位与怪物技能未闭合。
5. **入口构图**：`environment-building-cluster` 是 Web 启发式，未计算地形/散布遮挡，不是原版相机公式。
6. **VFX**：`web-replica-readable-vfx-v2` 是放大与可读性增强；Art 3001 仍使用显式回退，原版精确事件帧/3D 粒子/morph/内嵌 DDS/部分音效未闭合。
7. **测试**：全量唯一失败仍是外部 VMDK 漂移，不得写成 535/535 全绿。
8. **归档**：本轮只写入本机 `Gayax逆向知识库`；未声称复制或核对远端 Obsidian 主库哈希。

## 9. 未执行的操作

- 未操作虚拟机 GUI；未修改原客户端、旧服务端、资源包或 VMDK。
- 未将主线 `2/100 HP` 写成已击杀，未将隔离 smoke 写成掉落/平衡验证。
- 未将性能压力调度写成零丢步，也未将无头 `29.94 Hz` 写成 60 FPS。
- 未将入口建筑簇启发式写成原版镜头公式。
- 未将 `web-replica-readable-vfx-v2` 写成原版固定管线，未将 Art 3001 回退写成原生 VFX。
- 未将主线装备挂点就绪写成所有物品、所有视角与精确挂点轴向均已闭合。
- 未将 Mob 兼容默认写成完整原版 `heartbeat` 或逐浮点精确实现。
- 未将全量外部 VMDK 失败写成全绿。
