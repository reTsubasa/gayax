# R-051 · 原版环境保真恢复与 Art 技能反馈闭环

> 日期：2026-12-17
> 证据：E59（续接 E58；R-051 / R-050 / R-049 / R-046 / R-045）
> 链路：C46
> 范围：以原客户端/服务端只读资源与既有逆向证据为基础，恢复 TOB/GOB 环境旋转与缩放、环境 NIF 块与贴图别名、`type6/type10` 分类，接入原版 `Art.{frm,MYD}` 技能阶段 PNG/WAV/延迟跳字，并重跑环境、植被、入口、性能、装备与战斗验收；未修改原客户端、旧服务端、资源包或 VMDK，未操作虚拟机 GUI。

> **E60 / R-052 现行更新（2026-12-17）**：本文 E59 数据、`10/10` 探针口径与 **495 tests / 494 pass / 1 fail** 均保留为历史基线。E60 已将高刷默认帧节奏修正为 `4 ms`、把 `19` 张原版 `lg` 地表光照接入真实地面着色器、完成 Art/魔法战斗反馈与 5 个恢复装备 NIF 的 Path/UV/Alpha/Billboard 控制器运行时求值，并完成主线 `3000` 真实登录复验；原生纹理导出 `14` 张、5 个网格包共引用 `8` 张且全部 API 可访问，浏览器实装 `135/189` 实际请求 `3` 张，`294/305/307` 仅网格包/单测验证，R046 **12/12**。本章 14 文件定向重跑 **127/127**；全量 Node 为 **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍是既有外部 VMDK 漂移，不得写成全绿。现行实现、产物哈希与边界见 [R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。

## 1. 结论

1. **TOB/GOB 变换与环境资源恢复**：`flags` 的低位字节四向旋转与 bit15 轴切换已按 `FUN_00582ed0` 接入，`transformB` 按 `0 → 1`、负值取绝对值作为有效缩放；6,136 条原始散布记录全部 `rotationBranchStatus=decoded`、`rotationBranchUnresolvedRecordCount=0`。环境专用 NIF 扩展块、16 个声明块表缺口和括号贴图安全别名已恢复。统一环境归档达到 **625 个资产、1,233 张 PNG、11,189 个子网格、1,017,747 个顶点、695,080 个三角形**，6,108 条散布可绘制；仅 `object-ge-smoke` 影响 18 条实例。
2. **`type6/type10` 按原版调用链分类**：10 条 `type6` 经 `noconvert.txt` 映射为 portal/fire 诊断，全部 `renderable=false`，不生成可见门，36 个 `ZoningPoint` 不可见触发区保持不变；636 条 `type10` 由 `FUN_0057d7b0` 归类为颜色/效果实体，恢复三组 `uint8×3 × 0.01` 颜色标量与四个客户端浮点字段，`modelBound=false`、`meshGap=false`。
3. **原版 Art 技能阶段反馈接入**：新增 `src/combat-art.js`、`src/combat-art-assets.js` 与 `scripts/import-gayax-combat-art.js`，归档 `Art.frm/MYD` 3,889 条物理记录（3,888 有效、ArtID 0 占位）、33 个 SkillID、152/153 个 visual ID 与 54 个有效 WAV（6,999,334 B）。六职业默认 Art 为 `1→2011 / 2→5521 / 3→2511 / 4→4111 / 5→1011 / 6→31`，共享 `41→3001`；显式 Art 校验与 `combat.event.artPlan` 已接入。
4. **浏览器验收与烟雾测试口径修复**：环境 `13/13`、植被/散布 `19/19`、入口 `18/18`、性能 `10/10`、装备近景 `8/8`、R046 恢复装备探针 `10/10`、战斗与魔法资源 smoke 均通过。环境 smoke 改为校验 `frustumTested / real / real+culledByFrustum / total` 的视锥守恒；植被 smoke 对零失败实例使用 `skipReasons['expected-model-failure'] ?? 0`，不再因失败原因被 JSON 省略而误报。
5. **最终 Node 基线**：Art/建角/反馈 7 文件 **52/52**；R050 相关 10 文件 **105/105**；`appearance-assets` **4/4**、`combat-art` **7/7**。全量 Node（`--test-concurrency=2`）为 **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=158476.7236`），唯一失败仍是既有外部 VMDK 描述符 `zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`，不得写成全绿。

**严格边界**：Art 阶段 `start/charge/hit` 排期仍为 `web-replica-ordered-fallback`，`visualstart/visualend` 只保留原值、不解释为 PNG 帧号；服务端仍即时结算伤害，客户端只按 `hitAtMs` 延迟展示。visual 108（Art 3151..3160）与 sound 23/55/617/618/619/620 仍未闭合；动态 `NiBillboardNode`、`NiPathController`、`NiUVController`、`NiAlphaController` 运行时求值、3D NIF/粒子、SPT/SpeedTree、268 DDS、场景碰撞、动画、阴影和六区全景 1:1 均未完成。

## 2. 原版实现对照

| 子系统 | 原版 / 逆向证据 | E59 Web 实现 | 保留边界 |
| --- | --- | --- | --- |
| TOB/GOB 变换 | 客户端 `gayax.bin` 的 `FUN_00582ed0` 及矩阵辅助函数；`transformB === 0 ? 1 : ABS(transformB)` | `src/environment-layout.js` 解码 low-byte 四向旋转与 bit15 轴切换；Z-up 到 WebGL 使用 `M_yaw × M_axis` 共轭矩阵 | 非低位/bit15 标志的碰撞、阴影与动画语义未确认 |
| 环境 NIF/贴图 | `building/objects/specials/trees/grass` 与对应 PNG GRS | `src/nif-format.js`、`src/environment-mesh.js` 环境专用启用 `NiDirectionalLight / NiShadeProperty / NiPalette / NiGeomMorpherController / NiMorphData`；恢复 16 个块表缺口及 4 张括号别名贴图 | 全局块表仍严格校验；仅环境导入路径允许上述扩展 |
| `type6/type10` | `noconvert.txt`、`FUN_0057d7b0` | 10 条 `type6` 作为 portal 诊断且 `renderable=false`；636 条 `type10` 归档颜色/效果字段并保留 32 B `rawHex` | `type10` 视觉语义命名未确认，不伪造网格或可见门 |
| Art 表与默认映射 | `Art.{frm,MYD}`、`art.dat`、`spellsound.txt`、`set_default_spellbook / set_default_shortcut` | `scripts/import-gayax-combat-art.js` 归档 3,889 行、152/153 visual、54 WAV；`src/combat-art.js` 生成默认/显式 Art 校验与阶段计划 | visual 108、6 个缺失 sound ID、`visualstart/visualend` 语义和精确事件帧未闭合 |
| 战斗表现 | 原版 visual PNG、WAV、客户端显示节奏 | `src/realtime.js` 写入 `combat.event.artPlan`；`public/combat-feedback.js` 播放阶段 PNG/WAV 并按 `hitAtMs` 延迟跳字 | 服务端即时结算；阶段排期为 ordered fallback，3D NIF/粒子与 bullet/recast tick 未恢复 |
| 装备渲染 | `item.grs` NIF 及 `NiBillboardNode` 语义 | `src/nif-format.js` 输出祖先块类型；`src/appearance-mesh.js` 跳过 Billboard 子 shape；角色抽屉提供装备近景/复位 | 动态 Billboard 与三类 NIF 控制器运行时未求值 |

## 3. 环境保真恢复

### 3.1 旋转、缩放与资源闭包

- `src/environment-layout.js` 对 6,136 条原始散布记录全部完成旋转分支解码；TOB 单体/散布及 GOB 组件共用同一 low-byte/bit15 分支和有效缩放规则。
- 旋转后贴地通过 `environmentGroundOffset(bounds, yawRadians, flags)` 计算；133 条非零 `flags` 实例最大误差约 `2.49e-5`。
- 环境 NIF 解析补齐 16 个声明块表缺口，且扩展类型不进入全局 `NIF_OBSERVED_BLOCK_TYPES`。
- `object-es-cart01-c`、`object-es-cart02-w2` 等括号贴图通过白名单安全别名导出，保留 `sourceFileName`、`sourceNifFileName`、`aliasStatus`，并对输出名冲突做拒绝检查。
- 统一环境归档：
  - `imports/gayax-environment.json`：**61,254,863 B** / SHA-256 `1972bc63c6983960a7b527769d94040f05b955f72983960b31d48e15098811b9`
  - `imports/gayax-environment.manifest.json`：**44,851 B** / SHA-256 `29d52654d3f76d95a855973ecc08b38e0ee7e66e9d6810a0875fc4f7c321eaf4`
- 资产构成：240 个建筑/物件/特殊单体、259 个仅散布模型、40 个 GOB 组合、86 个经典植被模型，共 **625**；散布 6,126 条可映射记录中 **6,108** 条可绘制。唯一网格失败资产为 `object-ge-smoke`，影响 18 条实例。

### 3.2 浏览器验收

- `environment-render-smoke.mjs` **13/13** 通过（SwiftShader）；Zone `199/299/399` 近场实绘 `5/5/2`，并验证 `frustumTested / real / culledByFrustum / total` 视锥守恒及三村 detail/decal 上传。
- 报告：`environment-render-report.json` **1,573,367 B** / SHA-256 `0014917d9152c97933287b4b35bdcbb2dcb0ea3e35a6023a37fb4287c5df8ee5`；Markdown **1,164 B** / SHA-256 `ebae1c1758f2c7451a3055687a5a75b12a7cfdb0a56bf2c806567d16b559d6f5`。
- `vegetation-render-smoke.mjs` **19/19** 通过（SwiftShader）；Zone `199/299/399/499` 近场实绘 `5/7/5/0`，`drawElements` 中位 `88/370/155/23`；零失败模型时 `skipReasons['expected-model-failure'] ?? 0` 安全取零。
- 报告：`vegetation-render-report.json` **1,861,549 B** / SHA-256 `4b5467dff8179481962362df95200c1b9f0728024dd23988d33852c8945dfc71`；Markdown **2,479 B** / SHA-256 `829f602748ce15825ebb26b029fe41b4bee399914570f7de7729ec12b433cf10`。

## 4. Art 技能反馈与运行时重跑

### 4.1 Art 归档与规则

- `npm run import:combat-art` 读取既有 `Art.{frm,MYD}`、`art.dat`、`spellsound.txt`、`sounds.grs` 与魔法资源清单，归档 3,889 条物理记录、33 个 SkillID、152/153 个 visual ID 与 54 个 RIFF/WAVE（6,999,334 B）。
- 归档字段拼写已修正为 `startsWithUnresolvedVisuals` / `startsWithUnresolvedSounds`；未闭合为 visual 108 与 sound 23/55/617/618/619/620。
- 归档：
  - `imports/gayax-combat-art.json`：**32,323,450 B** / SHA-256 `18839c73de481b0f89980206344fe7f6a326581f139a5b01d92d8225a957f19c`
  - `imports/gayax-combat-art.manifest.json`：**9,928 B** / SHA-256 `46cce0301e909e5d9c6c697b83c7722c5ef3c3b1c02cb85945d9a5f0e7626525`
- 六职业默认 Art：`1→2011`、`2→5521`、`3→2511`、`4→4111`、`5→1011`、`6→31`，共享 `41→3001`；`combat.skill` 支持显式 ArtID 并返回 `ART_NOT_FOUND / ART_SKILL_MISMATCH / ART_CLASS_INCOMPATIBLE / ART_NOT_SCRIBED / ART_LEVEL_INCOMPATIBLE`。
- 空法术书的职业 7/8 正常进入 `ART_NOT_SCRIBED`，非法显式 Art 在任何 RNG、MP、冷却、目标血量或战斗事件变更前拒绝；缺失 visual 保留显式降级诊断，不误报完整播放。
- `artPlan` 驱动 `start/charge/hit` 原版 PNG 帧、WAV 播放与命中时刻延迟跳字；阶段排期仍为 `web-replica-ordered-fallback`，服务端仍即时结算，客户端仅延迟展示。

### 4.2 战斗、魔法与入口实测

- `combat-feedback-smoke.mjs` 通过：普攻 `-16`、Art 31 火控制 `-20`、visual 65/26/27、WAV `fire_cast1.wav` / `fire_hit2.wav`、`2500 ms` 延迟跳字；`recoveredSlots=0`，浏览器、请求、HTTP≥400 与服务端错误均为 0。
- 本次像素结果：basic `2,020/1,345`、cast `2,303/1,549`、hit `4,704/1,712`、reduced `10,607/7,779`（changed/strongly changed）。
- `combat-feedback-browser-report.json`：**26,198 B** / `1e2e6f1e573bbf84e1ec5ae454ecf7588d9f51e4a874e28ed5434ca83a581cff`
- `combat-feedback-basic.png`：**476,703 B** / `131fd0f08d595a6e71a2d302c9514b9934487d6eafe701f2b820aa0dd86c5c85`
- `combat-feedback-skill.png`：**477,539 B** / `02777df3b633bbcd1db3eadd92ead28a738410064d616f8963c0775d1b145d0a`
- `combat-feedback-skill-burst.png`：**481,339 B** / `83e58e55daef98a66a6096d5ceab4cc0c121d859f187892bc852b0733bbd04b2`
- `combat-feedback-reduced-motion.png`：**486,424 B** / `9a98c292bec8e8aee8ad41b61daa57fa15b7ead30d58e350a40878f7d87dc991`
- `magic-assets-browser-report.json`：**11,853 B** / `543e2aba29bbd9bd7b7d7144b216b516b4b05421fc87be8e9c7aca6fcf8b2dd1`；PNG **429,137 B** / `01b300b86c13b274e70f073cbab15bbec7282cb86908c1e67548a95b879be88c`
- `client-entry-flow-smoke.mjs` **18/18**：移速均值 `99.85`、首输入 `43.6 ms`、raw gap p95/max `33.6/33.9 ms`、丢帧 `0`；JSON **19,104 B** / `ec9aec08e69985e54c4e27a93ffe30a7a30c9db278085fa9a6bca708b94e0161`，MD **1,963 B** / `3dca38b3664566f19d65396d3d59766edf6bc88341dc7180a2c0f2973fd36369`。

### 4.3 运行时性能

- `runtime-performance-smoke.mjs` **10/10**（硬件 GPU `Intel UHD Graphics 630`）：静置 `46.99 FPS`、loop p50/p95/max `2.2/3.6/6.3 ms`、render `1.9/3.2/5.2 ms`；移动均速 `100.86`、首输入 `16.8 ms`、gap p95/max `23/27.1 ms`、Long Task `0`。
- JSON **73,858 B** / `612ad71da141569c516cb89c68189fcc2f81b9ffd4fafbe73ebc143381da6846`；MD **1,305 B** / `6cb67a4bd7493751319de5f84eb3507454d4fa4161a6bbdfb6631288d0c160c8`。

## 5. 装备渲染与归档刷新

- `scripts/import-gayax-appearance-assets.js` 刷新依赖 `gayax-character-init.json` 的归档身份：
  - `imports/gayax-character-init.json`：**1,292,677 B** / `16ef3c6f3bb8a9087df4a6f78f88af7a828b6160d28b195e108eb3d08bab35f6`
  - `imports/gayax-appearance-assets.json`：**347,874 B** / `ebea7871a64bb063f385ce69de8cc5be02c11cb9df23d54660ee3f61bdca973d`
  - `imports/gayax-appearance-assets.manifest.json`：**285,651 B** / `fe6f84eba97d53d71b1c880847bdf94fa40c4f7ceea902199834527cd6ae1ccf`
- `equipment-view-smoke.mjs` **8/8**：baseline→focused `264,909/119,713`、focused→reset `263,878/119,280`、baseline→reset drift `1,796/442`；JSON **17,702 B** / `45f958011ab9b5b797174cc74151f5d393a36d000f9693336922162574f374a4`，MD **725 B** / `7ba33bb3336561818b31e17b6afdfd81739a2bf66e6fa48d3c6f15ff974c358a`。
- `r046-recovered-equipment-probe.mjs` **10/10**：节锤 `9,662/3,479`、圆月盾 `9,471/6,053`，卸下对称，基线漂移 `0/0`；JSON **190,337 B** / `4861ce9d061cea22aac55e7811817d7a84f50f59054fcf9a88551e88fffec7b1`，MD **2,017 B** / `712911fd8bb90e348e8b585bb52722e86adebb19cf2014fb1de57ce330c95655`。
- 节锤运行时网格 `1/112/160`、圆月盾 `4/238/360`；5 个恢复模型仍合计跳过 34 个 `NiBillboardNode` 静态特效平面。

## 6. 验证与边界

### 6.1 Node 验证

- Art/建角/反馈 7 文件：**52/52**（`combat-art.test.js` **7/7**）。
- R050 相关 10 文件：**105/105**；`appearance-assets.test.js` **4/4**。
- 全量 Node（`--test-concurrency=2`）：**495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**，`duration_ms=158476.7236`；唯一失败为外部 VMDK 描述符 `1887 B ≠ 1909 B` 漂移。

### 6.2 未完成边界

1. `NiBillboardNode` 仅安全过滤静态错误平面，动态朝向绘制未实现；`NiPathController`、`NiUVController`、`NiAlphaController` 仍只解析归档，运行时未求值。
2. Art visual 108 与 sound 23/55/617/618/619/620 缺失；阶段排期为 ordered fallback，服务端即时结算、客户端延迟展示，精确事件帧、3D NIF/粒子、morph、DDS 与 bullet/recast tick 未恢复。
3. `SPT/SpeedTree`、268 DDS、环境碰撞/动画/阴影、全部六区逐机位 1:1 与固定管线 `ColorOp/AlphaOp`、decal RGB、`lg` 语义仍未闭合。
4. 性能与渲染结果分别来自本机硬件 GPU/SwiftShader；不替代六区全量、低端与移动端、WebGL 丢失和长时稳定性认证。

## 7. 复现

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node scripts/import-gayax-environment.js
node scripts/import-gayax-combat-art.js
node scripts/import-gayax-appearance-assets.js
node --test --test-reporter=spec test/environment-assets.test.js test/vegetation-assets.test.js test/world-renderer.test.js
node --test --test-reporter=spec test/legacy-mysql.test.js test/character-init.test.js test/character-init-api.test.js test/combat-art.test.js test/combat-feedback.test.js test/magic-assets.test.js test/spell-evidence.test.js
node --test --test-reporter=spec test/frame-pacing.test.js test/terrain-culling.test.js test/realtime-scheduler.test.js test/world-render-performance.test.js test/world-renderer.test.js test/combat-feedback.test.js test/combat-art.test.js test/magic-assets.test.js test/appearance-assets.test.js test/weapon-attachments.test.js
node scripts/environment-render-smoke.mjs
node scripts/vegetation-render-smoke.mjs
node scripts/client-entry-flow-smoke.mjs
node scripts/runtime-performance-smoke.mjs
node scripts/equipment-view-smoke.mjs
node scripts/combat-feedback-smoke.mjs
node scripts/magic-assets-smoke.mjs
node scripts/r046-recovered-equipment-probe.mjs
node --test --test-reporter=spec --test-concurrency=2
```
