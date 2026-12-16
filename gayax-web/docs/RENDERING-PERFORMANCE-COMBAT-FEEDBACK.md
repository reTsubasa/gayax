# 实时卡顿、战斗反馈与装备外观渲染修复（E55 历史基线）

> 日期：2026-12-16  
> 证据：E55（续接 E54）  
> 链路：C42  
> 范围：只读使用既有原客户端/服务端归档与浏览器报告；本轮修改 Web 渲染、战斗反馈、外观诊断、测试与浏览器验收脚本，未修改原客户端、旧服务端、原始资源包或 VMDK。

> **E59 / C46 当前状态（2026-12-17）**：本文保留 E55 性能与 overlay 修复基线；E59 硬件 GPU 性能 **10/10**（静置 `46.99 FPS`、主循环 p50/p95/max `2.2/3.6/6.3 ms`、render `1.9/3.2/5.2 ms`；移动均速 `100.86`、首输入 `16.8 ms`、raw gap p95/max `23/27.1 ms`、Long Task `0`），入口 **18/18**（均速 `99.85`、首输入 `43.6 ms`、raw gap p95/max `33.6/33.9 ms`、丢帧 `0`）。原版 `Art.{frm,MYD}` 归档 3,889 行（3,888 有效）、33 个 SkillID、152/153 个 visual 与 54 个 WAV，六职业默认 Art 与显式 Art 校验、阶段 PNG/WAV 和 `hitAtMs` 延迟跳字已接入；阶段排期仍为 `web-replica-ordered-fallback`，visual 108 与 sound `23/55/617/618/619/620` 未闭合。装备归档 **248/248 NIF 可解析、0 unsupported**，装备近景 **8/8**、R-046 恢复装备探针 **10/10**，运行时继续过滤 34 个 `NiBillboardNode` 静态特效平面。最新全量 Node **495 tests / 494 pass / 1 fail**（`duration_ms=158476.7236`），唯一失败仍为外部 VMDK `1887 B ≠ 1909 B`。详见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md)。
>
> **E56 / R-046 历史状态（2026-12-16）**：战斗 VFX 已从“仅 CSS 临时表现”推进为原版 `magic_png.grs` 的 `B-inferred` 候选帧闭包多帧回放（`0176_00 → 0176_01`、`0074_00 → 0074_01`），并修复延迟爆点在隐藏期跳过首帧的问题。非武器 key `5/6/7/9/10/16/17` 的 8 个 `Dummy_*` 挂点、NPC 保证掉落附件与 3D 舞台附件已进入统一 GPU 姿态管线，附件探针 **10/10**、GPU 附件 `2 → 10 → 2 → 10`。渲染热路径进一步复用 Actor/材料/外观缓存与姿态缓冲；10 Hz Mob 快照改为首次全量、后续增量（Zone 120/199/499 缩减约 `33.7× / 22× / 20.4×`）；入口 **17/17**、移动帧比 `1`、速度均值 `99.9`、首输入 `43.6 ms`。当轮全量 Node 为 **441/440/1**。详见 [R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md](R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md)。

## 1. 结论

本轮针对用户反馈的“玩起来卡、技能没有特效和伤害展示、装备渲染像没生效”完成三项修复：

1. **渲染热路径减负**：消除逐节点 `subarray()`、逐 primitive 矩阵/调色板分配，缓存静态场景包围球、预载扫描键、静态场景记录 `WeakMap` 元数据与失败资产 `Set`，减少每帧 DOM 尺寸读取与名牌/传送标签无变化写入。Zone 199 同场景 4 秒归档探针的 draw calls 从约 **478/帧降至 116/帧**，渲染器 frame total p50/p95 为 **6.3 ms / 8.6 ms**（主循环 `renderMs` p50/p95 为 **6.6 ms / 9.4 ms**），主循环 total p50/p95 从约 **14 ms / 23.8 ms 降至 7.3 ms / 10.0 ms**。
2. **真实战斗反馈**：新增固定容量跳字与 VFX 运行时，把真实 `combat.event` 的普攻、技能、暴击、闪避、治疗、击杀与受击转为可见伤害数字、斩击、投射物、命中爆点或治疗光环；真实 Chromium 冒烟覆盖普攻 `-16` 与火控制投射物/爆点 `-20`。
3. **装备叠加层真正可见**：修复装备 overlay 误继承基础身体 alpha mask 的问题，使装备纹理进入独立透明批次并按可见/视锥 candidate 请求贴图和等待加载，overlay-only 可独立绘制；最新 Chromium 探针中，卸装/复装橙色护甲像素为 **1,406 → 147 → 1,404**，卸装/复装差分 **10,114 / 1,064**、卸下→复装 **10,139**，控制帧差分 **1,490**，实际 overlay 绘制 **9 actors / 28 layers / 28 draw calls**。上一轮 `1,405 → 143 → 1,480`、`2/10/10` 与中间缓存复跑 `1,384 → 118 → 1,385`、`7/22/22` 仅作历史记录。

同时补齐非武器附件的可审计边界：全量 **817** 条 `model=0 || texture=0` 的装备行为被拆分为 **137** 条视觉槽缺几何、**679** 条纯属性饰品与 **1** 条非视觉槽；E55 当时非武器 key 槽尚未闭合，E56 已进一步接入 key `5/6/7/9/10/16/17` 的 8 个 `Dummy_*` 挂点，条件分支、精确轴向/尺度与资源 join 边界仍保留。

## 2. 性能优化与实测

### 2.1 实现

- `public/skeletal-animation.js`：新增 `createPrimitivePalettePlan()`、`computePalettePlanInto()` 与无分配 `multiplyMatrix4RowOffsets()`；`buildSkeletalPose()` 改用偏移矩阵乘法，不再逐节点创建 `subarray()`；`computePrimitivePalette()` API 保持兼容并兼容普通数组。
- `public/world-renderer.js`：以 `WeakMap` 缓存每个子图元的调色板计划并复用 scratch，不再逐子图元分配矩阵/调色板；补齐场景包围球、视锥裁剪、预载扫描键与节流；加入静态场景记录 `WeakMap` 元数据缓存与失败资产 `Set` 缓存，CPU profile 中 `collectSceneModelEntries` 样本显著下降；外观 overlay 按需加载并参与透明 pass。
- `public/game-app.js`：主循环不再逐帧 `getBoundingClientRect()`；名牌/传送标签只在文本、位置或显隐变化时写 DOM；诊断发布失败不再中断 RAF，成功后才更新时间戳。

### 2.2 Zone 199 同场景探针

| 指标 | 优化前基线 | 优化后现行 | 说明 |
| --- | ---: | ---: | --- |
| draw calls / frame | 约 478 | **115.95（约 116）** | 4 秒、121 帧 |
| frame render total p50 / p95 | — | **6.3 ms / 8.6 ms** | 渲染器内部探针 |
| 主循环 `renderMs` p50 / p95 | 约 13 ms / — | **6.6 ms / 9.4 ms** | 主循环计时段 |
| actors p50 / p95 | 约 6.7 ms / 12.2 ms | **3.6 ms / 4.7 ms** | 蒙皮与附件主要受益项 |
| 主循环 total p50 / p95 | 约 14 ms / 23.8 ms | **7.3 ms / 10.0 ms** | 不含浏览器 30 Hz vsync 等待 |

Headless Chrome 默认锁定约 30 Hz，4 秒采样 `121` 帧、平均 `33.37 ms`；这是显示时钟限制，不是主循环仍耗时 33 ms。解锁帧率探针取得 `323` 帧、平均 `12.53 ms`（约 `79.8 FPS`）、p50 `9.9 ms`。

报告身份：`output/playwright/_issues-probe.json`（18,167 B / SHA-256 `9f61dc3de0e175bd0577d2d5debb1a589e2d7648fbe2c2b03acfb85bbc3b360a`）；解锁报告 `_issues-probe-unlocked.json`（17,961 B / `852a70cfeacf3037064337df9cda58b631e5e41cd99fafc608aa2974bf16d525`）。探针为当前本机 Chrome/D3D11 读数，不等同所有硬件或三区/六区性能认证。

新增场景缓存后的单轮 30 Hz 探针受偶发环境波动影响读到 `render p50 6.9 ms / p95 10.6 ms`、`total p50 7.9 ms / p95 12.4 ms`；该单轮读数仅作波动记录，不覆盖上述已归档报告身份与 6.3/7.3 ms 口径。

## 3. 战斗特效与伤害展示

### 3.1 运行时合同

- `public/combat-feedback.js` 是纯数据规格 + 固定槽位 DOM 运行时：跳字 `24` 槽、VFX `16` 槽；槽满时复用旧槽并切换动画相位，不创建无限节点。
- `buildCombatFeedback()` 不修改服务端载荷；支持普攻、技能伤害、暴击、闪避、治疗、击杀、玩家受击与无效事件降级。
- 火控制 `skillId=20` 映射为施法者到目标的火焰投射物与目标命中爆点；近战技能/普攻使用斩击；治疗使用施法者与目标光环。
- `game-app.js` 将真实 WebSocket `combat.event` 接入反馈运行时；切图、退出与 `pagehide` 清理槽位和计时器。
- E55 当时所有反馈显式标记 `web-replica-temporary` 与 `MAGIC_GRS_NOT_RUNTIME_INTEGRATED`；E56 已接入原版 PNG 候选帧闭包多帧回放（`visualSource=client-grs-magic-png-resources`）并修复延迟爆点首帧，但仍未把 `NiFlipController` 精确时序、3D 粒子、morph、DDS、事件帧/命中时刻与音效按原版逐项接入。

### 3.2 浏览器验收

脚本 `scripts/combat-feedback-smoke.mjs` 使用进程内 `:memory:` SQLite、独立账号与真实服务端 `handleBasicAttack()` / `handleSkill()` 广播：

- 普攻：目标 HP `5,000 → 4,964`，DOM 激活 `-16` 跳字与 `slash` VFX。
- 火控制：DOM 激活 `-20` 跳字（badge `火控制`）、`projectile`（`skillId=20`、`tone=fire`、有 `from/to` 投影坐标）与 `burst`。
- 动画结束后 `recoveredSlots=0`；浏览器控制台、页面、请求失败、HTTP ≥400 与服务端错误均为 `0`。
- 当前报告：`output/playwright/combat-feedback-browser-report.json`（1,507 B / `d200e407e95544d316d3ad37c239bd3d255448817d5aee8c4af0385cbece41c2`）。更早 `c96e1945...deaf5f9` 与 `6013016e...e3ff594` 仅作历史。
- 当前截图：`combat-feedback-basic.png`（1,614,480 B / `94b9cd45cb43c47bda4a708ff8b4ca4fb5f788c3d8eb030b9393a99adcf1084a`）、`combat-feedback-skill.png`（1,619,954 B / `59dfc3e3a5f437620320f810e4354b7ee94ccbdfa91d4015cfcb7c2e2f692302`）。更早截图身份仅作历史。

既有技能证据分类专项 `skill-effects-smoke.mjs` 继续通过 **12/12**：23 个显式主动映射仍标临时效果，13 个被动、3 个系谱、技能 62 与系统专用 79/80 仍按 E54 门控，不因新增表现而冒充精确原版技能效果。

## 4. 装备外观叠加层修复

### 4.1 根因与修复

- 旧逻辑让装备 overlay 继承基础身体材质的 Alpha mask/alpha 状态，透明装备纹理在部分部件上被裁掉或无法进入正确的透明绘制阶段。
- `world-renderer.js` 现使用独立常量 `CHARACTER_MODEL_OVERLAY_ALPHA_STATE = { cutoff: 0, mask: false, blend: true, opacity: 1 }`；`entryHasBlendedPass()` 会把存在独立外观纹理的可见 primitive 纳入透明 pass。
- `drawCharacterModelPass()` 单独统计实际 overlay：`appearanceOverlayRequestedActors/Layers`、`appearanceOverlayActors/Layers`、`appearanceOverlayDrawCalls`；审查修复后 overlay-only 可独立绘制，不再依赖基础层同时标记 blended。
- 可见/视锥内 actor candidate 会按需请求 overlay 贴图，覆盖原先 2,000–10,000 client units 的加载空档；失败模型可重试，`preloadCharacterAssets({ awaitLoads: true })` 会等待 overlay 加载完成。

### 4.2 Chromium 像素验收

`output/playwright/m9-appearance-probe-report.json` 最新状态 `passed`：

- 角色 `星辉旅者` 卸下 `armor_chest / armor_legs / armor_feet`，橙色护甲像素 **1,406 → 147**；复装后 **1,404**。
- 卸装差分 **10,114** 像素，复装差分 **1,064** 像素，卸下→复装 **10,139** 像素；控制帧差分为 **1,490**。上一轮 `1,405 → 143 → 1,480`、`3,465 / 10,873 / 754`、`2 actors / 10 layers / 10 draw calls` 与中间缓存复跑 `1,384 → 118 → 1,385`、`4,095 / 8,655 / 9,284`、`7/22/22` 均为历史读数。
- 实际外观叠加绘制：`appearanceOverlayRequestedActors=9`、`RequestedLayers=28`、`Actors=9`、`Layers=28`、`DrawCalls=28`；无浏览器/动画错误，7 次外观纹理请求均 HTTP 200。
- 报告：16,935 B / `e7a220eafd2c229854c030df8c53e141a8db76e0fba75ad2d23b46810a41534c`；更早报告身份仅作历史。
- 最新截图：`m9-appearance-equipped.png`（388,685 B / `b25070d466c590f08700ab92213afd699257fab8a8a84e79bdedadaa4243784f`）、`m9-appearance-unequipped.png`（477,748 B / `2d2444d0e65faa78856cdf338583f84c82ce025043b1e6720832e249831b756b`）、`m9-appearance-restored.png`（458,434 B / `8ae9e5d65f1eeb4a00ce22dc2f5cab9ff3d9194a755ff17423081e2fa85f52c8`）；更早截图身份仅作历史。

### 4.3 非武器附件与无几何审计

- `src/appearance.js` 为无几何装备新增稳定分类：`ITEM_LOOK_HAS_NO_GEOMETRY`，原因区分 `MODEL_AND_TEXTURE_ZERO / MODEL_ZERO / TEXTURE_ZERO`，种类区分 `visual-slot-missing-geometry / attribute-only-accessory / non-visual-slot`；不可解析 NIF 不再重复报 `ITEM_KEY_ATTACHMENT_NOT_RENDERED`。
- 全量 Item 审计：**817** 条无几何记录 = **137** 条视觉槽缺几何 + **679** 条纯属性饰品 + **1** 条非视觉槽。视觉槽缺几何的结果必须保留在诊断里，不再静默丢失。
- `src/character-appearance.js` 输出统一 `attachments[]` schema、未渲染原因与细分诊断，并新增 `nonWeaponAttachmentRecordCount` 区分原始记录数与逻辑附件数；`world-renderer.js` 可将未来闭合的非武器附件接入同一姿态骨骼绘制管线并保留 `weaponAttachments` 契约。
- E55 当时非武器 key 槽处于未决；E56 已把 key `5/6/7/9/10/16/17` 映射到 `Dummy_ear_l/r`、`Dummy_necklace`、`Dummy_wrist_l/r`、`Dummy_helm`、`Dummy_shoulder_l/r` 8 个挂点并实际绘制。Zone 499 带就绪附件的战斗人形 actor `1,540 → 1,635`、新增 3,270 条就绪附件；浏览器探针 GPU 附件数 `2 → 10 → 2 → 10`。E57 又恢复 `135/189/294/305/307` 的静态几何；`weapon_ammo`、控制器运行时求值、条件分支、`b0/bit8/effect/sound` 与逐装备轴向/尺度仍需保留诊断。

## 5. 自动化与边界

- 重点定向回归：`skeletal-animation`、`world-renderer`、`world-render-performance`、`game-shell`、`weapon-attachments`、`combat-feedback` 初始 **52/52**、中间轮 **74/74**，审查修复后最新定向 **80/80** 通过；`skill-effects` Chromium **12/12**。
- 新增测试：`test/combat-feedback.test.js`、`test/world-render-performance.test.js`，并扩展 `appearance`、`character-appearance`、`game-shell`、`world-renderer` 回归。
- E55 全量为 **407/406/1**、E56 为 **441/440/1**、E57 为 **453/452/1**、E58 为 **479/478/1**、E59 为 **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=158476.7236`），均仅作历史；E60 现行全量为 **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=183249.8345`），本章 14 文件定向 **127/127**（`45/45 + 82/82`）。全量唯一失败均为既有外部 VMDK 描述符的 `1887 !== 1909` 环境漂移，不得写成全量全绿。
- 既有 M5 全闭环旧脚本仍依赖 E52 之前的大厅内地图选择器，已属过时 artifact；本轮不改产品 UI 去迁就旧脚本，改用新的 `combat-feedback-smoke.mjs` 验证真实战斗反馈。
- 性能优化只证明 Zone 199 当前同场景读数改善；`SPT/SpeedTree`、268 DDS、散布物剩余类型、场景碰撞/动画/阴影、全六区全景与更广硬件压测仍未完成。
- E56 已把 `magic_png.grs` 候选 PNG 帧闭包与放大接入 VFX；精确 `SkillID → magic ID`、控制器求值、3D 粒子/morph/DDS、事件帧/命中时刻与音效仍未闭合。
- 装备基础轮廓/PNG、武器与 8 个非武器挂点、动态染色及五个控制器 NIF 的静态几何已接入；`NiPathController` / `NiUVController` / `NiAlphaController` 运行时求值、`weapon_ammo`、条件分支、精确轴向/尺度、`TObjects` join 与精确混合仍未闭合。

## 6. 复现

```powershell
Push-Location gayax-web
node --test test/skeletal-animation.test.js test/world-renderer.test.js test/world-render-performance.test.js test/game-shell.test.js test/weapon-attachments.test.js test/combat-feedback.test.js
node scripts/combat-feedback-smoke.mjs
Pop-Location
```

相关报告与截图位于 `gayax-web/output/playwright/`；本轮记录同时写入 `Gayax逆向知识库/06-分析轮次/2026-12-16-19-性能优化战斗反馈与装备渲染修复.md`。
