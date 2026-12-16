# R-053 · 预测时钟、Art 精确反馈、环境粒子与扩展装备闭环

> 日期：2026-12-17
> 证据：E61（续接 E60；R-053 系列 / R-052 / R-046 / R-045）
> 链路：C48
> 范围：修正移动预测时钟回拨与快照/rAF 交错突发；按服务端 `500 ms` heartbeat 时间窗重解释 Art 阶段并复核精确 metadata；恢复 `NiRotatingParticles` 初始姿态三平面静态卡片并修正四元数转换；完成扩展装备 `294/305/307` 真实浏览器闭环；补齐 Mob 仇恨四组纯函数并复验主线 `3000` 真实 UI 登录。未操作虚拟机 GUI，未修改原客户端、旧服务端、资源包或 VMDK。

## 1. 结论

1. **预测时钟保持单调，移动与帧节奏重新稳定**：`public/predicted-movement.js` 使用 `state.at = Math.max(previousAt, now)`，保证预测时间只前进、不回拨；`public/game-app.js` 让帧步进与快照校正共用当前渲染帧 `predictionClockTimestamp`（优先 `state.lastFrameAt`），快照校正不再额外调用 `stepPrediction`，修复快照与 rAF 交错造成的单帧速度 `215–310` 的突发加速。性能探针 **12/12**：静置 `104.16 FPS`、gap p95/max `20.9/22.1 ms`、loop p95/max `7.2/14.4 ms`、render p95/max `6.3/11 ms`；移动 `116.96 FPS`、均速 `100.21`、逐帧速度 P05/P50/P95/max `100/100/100.13/107.82`、预测最大超前 `0 ms`、`predictionClockAligned=true`、丢帧 `0`、首输入 `11 ms`、Long Task `0`。
2. **`294/305/307` 已完成真实浏览器装备闭环**：`scripts/r053-extended-equipment-probe.mjs` 在 Zone 499 `(12500, 9500)` 经真实 API 装备/卸下、`:memory:` SQLite、GPU/骨骼与 Chromium 像素验证。三个模型均绑定 `Dummy_weapon_r`；`294/305/307` changed/strong 分别为 `2619/934`、`5610/2528`、`4133/3036`，清空后相对 baseline 均为 `0/0`（`294` 单通道最大 1 噪点）。扩展装备探针 **16/16**；R046 `135/189` 复跑 **12/12**，节锤/圆月盾 changed/strong `19382/7231`、`4162/2755`，卸下均回 baseline `0/0`。
3. **环境旋转粒子恢复为初始姿态三平面静态透明卡片**：`src/nif-format.js` 严格解析 `NiRotatingParticles / NiRotatingParticlesData`；NIF 四元数按 `w,x,y,z` 读取并转换为内部 `[x,y,z,w]`。`src/environment-mesh.js` 将活跃粒子初始姿态合成三平面静态卡片。统一环境归档为 **626 assets / 1,269 textures / 11,270 submeshes / 1,039,923 vertices / 706,168 triangles**，失败资产与失败散布实例均为 `0`，可绘制散布 **`6126/6126`**；`28` 个资产、`81` 个粒子子网格恢复几何，`object-ge-smoke` 为 `29` 个活跃粒子、`348` 顶点、`174` 三角、bounds max Y `582.025`。现有测试覆盖恒等四元数、输入 `[half,0,0,half]` 的 NIF `w,x,y,z` 四分之一转（转换后数学上为 Z 轴 90°）、`hasVertices=false → null`；源码另有 `vertexCount > 65_535 → null` 防护，但当前没有独立的 `65,535` 越界测试。
4. **Mob 仇恨纯函数闭合，但完整运行时路径仍未接入**：`src/mob-ai-exact.js` 闭合 `recordHostileAction`、`computeHateRawIncrement`、`computeHateHvModFinal`、`findMaxHateTarget`，覆盖初始 10 仇恨、范围缩放、raw hate 过滤、当前目标/HP/等级/距离因子与钳制，并保留 `local_18` 距离模式不更新的原版缺陷；专项 **16/16**。`src/mob-runtime.js` 本轮未修改，现有代码会调用 `recordHostileHateAction`；但新增的总伤害/实际伤害参数尚未传入，仍固定 `statusMod=100 / finalMod=1`，未接入最高仇恨重选、`computeHateHvModFinal` 与完整 `findMaxHateTarget` 运行时路径。
5. **Art 反馈统一按 `500 ms` heartbeat 时间窗，主线真实登录复验通过**：`visualstart` 解释为延迟，`visualend` 解释为持续时间；有 bullet 的阶段使用 `server-cast-ticks-nominal-delay`，无 bullet 的空阶段使用 `web-replica-empty-bullet-placeholder`，`start/charge/end` 等其他阶段仍为 `web-replica-ordered-fallback`。`recastWindow` 仅在 `src/combat-art.js` 的 Art 计划中计算/暴露，运行时冷却仍由 Web 固定 cooldown 控制。战斗反馈报告为 `status=passed`（无 `assertions` 数组）：普攻 `-16`、Art 31 `0065_00 → 0026_00 → 0027_00` / `-20` / `2500 ms` / WAV `fire_cast1 / fire_hit2`、暴击 `-15`、玩家受击 `-17`、reduced-motion changed/strong `31104/25728`、移动端 `390×844` 均通过。主线 `3000` 真实 UI 登录 `demo_player / 123123`，`checks` **16/16**；移动持续均速 `101.392`、窗口均速 `99.794`、方向对齐 `1`；技能 19、普攻、技能 41 分别造成 `32/23/31` 伤害，目标 HP 快照为 `68/100`、`45/100`、`69/100`。
6. **最终回归基线**：定向 11 文件 **126 tests / 126 pass / 0 fail**（`duration_ms=35737.2273`）；全量 Node **521 tests / 520 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=176591.5054`），唯一失败仍是既有外部 VMDK 漂移 `zoning-points.test.js:106`（`1887 !== 1909`），**不得写成全绿**。Chromium 性能 **12/12**、主线 live `checks` **16/16**、环境 **13/13**、扩展装备 **16/16**、R046 **12/12**，战斗反馈 `status=passed`。

**严格边界**：服务端压力调度仍记录 `droppedSteps=38`、`droppedMs=1971.07`，固定子步断言通过不等于整个压力场景零丢步；单机解锁帧率样本不外推所有硬件、移动端或长时认证。环境粒子只是初始姿态三平面静态快照，不是 `NiParticleSystemController` 动态模拟。装备 Path 仅平移、无完整 bank/roll；Billboard 非 `0/1` 为全向近似；内嵌 `NiPixelData` 未支持。Art 的 PNG 帧间隔仍为 Web 推算，`Art 3001` 无原版 VFX，主线技能 41 使用 `0003_01..04.png` 显式回退；`SkillID → magic ID` 仍为 `B-inferred`。

## 2. 原版实现对照

| 子系统 | 原版 / 逆向证据 | E61 Web 实现 | 保留边界 |
| --- | --- | --- | --- |
| 客户端预测时钟 | 渲染 rAF 时间戳推进本地预测；快照校正不得制造回拨或额外步进 | `predicted-movement.js` 单调时间戳；`game-app.js` 帧步进与快照校正共用 `predictionClockTimestamp`；输出 `predictionAt` | Web 修复；压力调度仍有丢弃步长记录，不外推全场景 |
| Art 时间窗与实时端口 | 服务端 `500 ms` heartbeat、`Art.{frm,MYD}`、`visualstart/visualend`、实际 `combat.event` | `combat-art.js` / `combat-feedback.js` 按 heartbeat 脉冲窗口解释阶段；精确 bullet metadata；主线真实登录复验三动作 | ordered fallback、PNG 间隔 Web 推算、服务端即时结算、`recastWindow` 未在运行时强制 |
| 环境旋转粒子 | NIF `NiRotatingParticles / NiRotatingParticlesData`、初始粒子变换、四元数 `w,x,y,z` | 严格解析、四元数转内部 `[x,y,z,w]`，活跃粒子初始姿态合成三平面静态透明卡片 | 非动态粒子模拟器；无重力、GrowFade、逐帧旋转、寿命、发射与排序 |
| 扩展装备控制器与纹理 | `item.grs` 中 `294/305/307` 的 Billboard/Path/UV/Alpha 与 `item_png/item_dds` | 真实 API、`:memory:` SQLite、GPU/骨骼与 Chromium 像素闭环；全部绑定 `Dummy_weapon_r` | Path 仅平移；Billboard 非 `0/1` 近似；内嵌 `NiPixelData` 未支持 |
| Mob 仇恨 | `zoned` hostile action 仇恨增量、HV modifier 与 `findMaxHateTarget` 规则 | `mob-ai-exact.js` 闭合四组纯函数、范围缩放、raw hate 过滤与 `local_18` 缺陷；16/16 | `mob-runtime.js` 仅保留既有 `recordHostileHateAction` 调用，新增完整分支未接线 |

## 3. 预测时钟与性能

### 3.1 根因与修复

- 快照接收时刻可能早于当前渲染 rAF 时间戳；旧路径在快照校正时以 `receivedAt` 额外步进预测，造成时间回拨、双倍位移或单帧速度异常冲高。
- `public/predicted-movement.js` 使用 `state.at = Math.max(previousAt, now)`，保证预测时钟只前进、不回拨。
- `public/game-app.js` 让渲染帧步进与快照校正共用当前渲染帧时间戳：`predictionClockTimestamp` 优先取 `state.lastFrameAt`。快照校正不再调用 `stepPrediction`。
- 修复快照/rAF 交错导致的单帧速度 `215–310` 的突发加速；实际探针记录预测最大超前 `0 ms` 与 `predictionClockAligned=true`。
- 单测覆盖回拨样本、单调推进与 `predictionAt` 对齐；主线移动连续性与压力探针均复核。

### 3.2 最终性能读数

- 环境：本机 Chromium / WebGL2；压力采样启用 `--disable-frame-rate-limit` 与 `--disable-gpu-vsync`。无头 Chromium 约 30 Hz，解锁帧率样本不代表所有硬件、移动端或长时认证。
- 静置：`104.16 FPS`；gap p95/max `20.9/22.1 ms`；loop p95/max `7.2/14.4 ms`；render p95/max `6.3/11 ms`。
- 移动：`116.96 FPS`；均速 `100.21`；逐帧速度 P05/P50/P95/max `100/100/100.13/107.82`；最大超前 `0 ms`；丢帧 `0`；首输入 `11 ms`；Long Task `0`。
- 性能探针报告 `assertions` 为单个对象、内含 12 个布尔项，全部为 `true`，即 **12/12**。
- 服务端压力调度仍记录 `droppedSteps=38`、`droppedMs=1971.07`；固定子步断言通过不等于整个压力场景零丢步。
- 证据等级：A-实现/单测/Chromium/报告；B-跨硬件与长时外推。

## 4. 环境旋转粒子静态恢复

### 4.1 NIF 解析与四元数

- `src/nif-format.js` 严格解析 `NiRotatingParticles / NiRotatingParticlesData`，读取活跃粒子数量与初始姿态。
- 修正 NIF 四元数顺序：源数据按 `w,x,y,z` 读取，内部转换为 `[x,y,z,w]`。
- `src/environment-mesh.js` 将活跃粒子的初始位置、尺度与旋转合成三平面静态透明卡片，并纳入环境网格与纹理闭包。

### 4.2 测试口径与防护

- `environment-assets.test.js:944-992` 当前覆盖：
  - 恒等四元数；
  - 四分之一转：输入 NIF `w,x,y,z` 的 `[half, 0, 0, half]`，内部转换后数学上对应 Z 轴 90°；
  - `hasVertices=false` 返回 `null`。
- `environment-mesh.js:174-187` 按 NIF `w,x,y,z` 读取并转换内部 `[x,y,z,w]`；`environment-mesh.js:230-231` 有 `vertexCount > 65_535` 时返回 `null` 的源码防护，但现有测试中未找到独立的 `65,535` 越界测试。

### 4.3 归档与运行态

- 归档：**626 assets / 1,269 textures / 11,270 submeshes / 1,039,923 vertices / 706,168 triangles**。
- 失败资产 `0`；失败散布实例 `0`；可绘制散布 **`6126/6126`**，不再沿用旧的 `6108/6126`。
- `28` 个资产、`81` 个粒子子网格恢复；`object-ge-smoke` 为 `29` 个活跃粒子、`348` 个顶点、`174` 个三角，bounds max Y `582.025`。
- 环境浏览器探针 **13/13**，覆盖三村、移动端与 WebGL 上下文恢复。三村近场实绘实例 `5/5/2`，draw calls `12/90/17`；baseMap `5/5`、detail `49/77/83`、decal `20/20/20`、`lg 5/5/5`、failed `0`。

### 4.4 环境保留边界

- 当前是粒子**初始姿态**的三平面静态透明卡片快照，不是动态 `NiParticleSystemController` 模拟。
- 未模拟重力、GrowFade、逐帧旋转、寿命、发射器与粒子排序。
- `environment-render-smoke.mjs` 对按需加载、尚未选中的半透明候选放宽了判定，不得表述为“所有半透明候选都已被严格验证绘制”。

## 5. 扩展装备浏览器闭环

### 5.1 `294/305/307`

`scripts/r053-extended-equipment-probe.mjs` 在 Zone 499 `(12500, 9500)` 经真实装备/卸下 API、`:memory:` SQLite、GPU/骨骼绑定与 Chromium 像素探针验证：

| 模型 | 几何 shapes / vertices / triangles | 运行时求值 | 绑定 | 像素 changed / strong | 清空后对 baseline |
| --- | --- | --- | --- | ---: | --- |
| `294` warlock | `13 / 203 / 206` | primitive 12 / Billboard 12 / Path 12 | `Dummy_weapon_r` | `2619 / 934` | changed `0 / 0`，单通道最大 1 噪点 |
| `305` knight | `9 / 392 / 620` | primitive 8 / Billboard 4 / UV 4 / Alpha 4 | `Dummy_weapon_r` | `5610 / 2528` | changed `0 / 0` |
| `307` knight | `13 / 360 / 592` | primitive 12 / Billboard 4 / UV 8 / Alpha 4 | `Dummy_weapon_r` | `4133 / 3036` | changed `0 / 0` |

- 控制器声明计数与运行时遍历/采样计数不同，不代表新增或缺失控制器。
- 原生纹理 `0294_00`、`0305_00/01`、`0307_00/01` 与基础纹理 `106/107` 均返回 `200`。
- 扩展装备探针 **16/16**；“仅 HTTP/单测”旧口径不再适用。
- 证据同时覆盖真实 API、SQLite 持久化、GPU 上传、骨骼挂点与 Chromium 像素闭环，不是只跑 HTTP 或单测。

### 5.2 R046 `135/189`

| 模型 | 几何 shapes / vertices / triangles | 绑定 | 像素 changed / strong | 卸下后对 baseline |
| --- | --- | --- | ---: | --- |
| `135` 节锤 | `15 / 168 / 188` | `Dummy_weapon_r` | `19382 / 7231` | `0 / 0` |
| `189` 圆月盾 | `4 / 238 / 360` | `Dummy_shield` | `4162 / 2755` | `0 / 0` |

- 浏览器实际请求 `0135_00/01`、`0189_00`；R046 `assertions` 12 项全部为 `true`，即 **12/12**。
- 装备/卸下、GPU ready、骨骼绑定与像素闭环均复跑通过。

### 5.3 装备保留边界

- Path 仅应用平移，没有完整 bank/roll。
- Billboard 非 `0/1` 模式使用全向近似。
- 内嵌 `NiPixelData` 仍未支持；条件槽、`weapon_ammo` 与逐件轴向/尺度校准尚未闭合。

## 6. Mob 仇恨纯函数

### 6.1 已闭合规则

- `recordHostileAction`：首次/每次 hostile action 维护初始 10 仇恨，并累加 raw/aux 仇恨增量。
- `computeHateRawIncrement`：使用 `round((100 + attackerHateBonus) / 100 × totalDamage)`。
- `computeHateHvModFinal`：按当前目标、HP、等级、距离四因子计算并钳制最终 modifier。
- `findMaxHateTarget`：支持可选缩放追击/警戒范围、raw hate 过滤，并保留 `local_18` 距离模式不更新的原版缺陷。
- `src/mob-ai-exact.js` 相关单测 **16/16** 通过。

### 6.2 运行时精确边界

- `src/mob-runtime.js` 本轮未修改；现有运行时仍会调用 `recordHostileHateAction` 维护基础仇恨记录。
- 但新增的总伤害/实际伤害参数尚未传入精确函数，仍固定 `statusMod=100 / finalMod=1`。
- 尚未接入最高仇恨重选、`computeHateHvModFinal` 与完整 `findMaxHateTarget` 运行时路径；`spawn + 0xe78/0xb50/0xb54` 等字段映射未闭合。
- 因此只能表述为“仇恨纯函数闭合”，不得写成整个 `mob-runtime.js` 完全未调用任何仇恨函数，也不得写成完整运行时 AI 或原版 `heartbeat` 已接入。

## 7. Art 时间窗与主线 `3000` 复验

### 7.1 Art 时间窗、metadata 与反馈

- `visualstart` 解释为延迟，`visualend` 解释为持续时间；阶段时序统一按服务端 `500 ms` heartbeat 脉冲窗口解释，而非直接当作连续毫秒或 PNG 帧号。
- bullet/阶段 metadata：
  - 有 bullet 阶段：`server-cast-ticks-nominal-delay`；
  - 无 bullet 的空阶段：`web-replica-empty-bullet-placeholder`；
  - `start/charge/end` 等其他阶段：`web-replica-ordered-fallback`。
- `hit` 使用服务端 `500 ms` pulse 上界；PNG 帧间隔仍是 Web 推算。
- `recastWindow` 仅在 `src/combat-art.js:1106-1112,1298-1303` 计算并暴露于 Art 计划；运行时仍使用 Web 固定 cooldown，未强制校验 Art `downtime/recastingtime`。
- `combat-feedback-browser-report.json`：`status=passed`，报告没有 `assertions` 数组，不得写成“N/N 断言”。
- 普攻：伤害 `-16`，像素 changed/strong `2672/1650`。
- Art 31：`0065_00 → 0026_00 → 0027_00`、伤害 `-20`、延迟 `2500 ms`、WAV `fire_cast1 / fire_hit2` 响应 `200/206`；cast `2616/1573`、hit `5724/3350`。
- 闪避、暴击 `-15`、玩家受击 `-17`、reduced-motion changed/strong `31104/25728`、移动端 `390×844` 均通过；`recoveredSlots=0`、错误 `0`。
- `Art 3001` 无原版 VFX；主线技能 41 使用 `0003_01..04.png` 显式 Web 回退。`SkillID → magic ID` 仍为 `B-inferred`；精确事件帧、3D 粒子、morph、内嵌 DDS 与部分音效仍未闭合。

### 7.2 主线真实 UI 登录与移动

- 真实 UI 登录 `demo_player`，角色 `123123`：Lv.100、Zone 199（Nord / 北海之国）；名册 3 张卡，选中角色 ID `10`；初始 87 个 Mob；最终坐标 `(1227, 13014)`。
- UI 初始 HP `8404/8826`、MP `72/93`、SP `137/137`、技能点 `1`。
- 移动：输入时长 `1306.4 ms`，持续均速 `101.392`，窗口均速 `99.794`，位移/路径 `130.371`，方向对齐 `1`，无 Long Task。
- 报告字段名为 `checks`，16 项全部为 `true`，即 **16/16**。

### 7.3 主线战斗动作

按最终 JSON action 快照记录，**不把怪物反击 `-8` 混入目标伤害展示**：

| 动作 | 目标伤害 | 目标 HP 快照 | 首反馈 | 视觉资源 |
| --- | ---: | --- | ---: | --- |
| 技能 19 | `32` | `68/100` | `15.6 ms` | 原生 `0042_00..03.png`，Art `2011` |
| 普攻 | `23` | `45/100` | `24.5 ms` | `0003_01..04.png` |
| 技能 41 | `31` | `69/100` | `26.7 ms` | Art `3001` 无原版 VFX，显式回退 `0003_01..04.png` |

- 本轮未击杀目标；Lv.1 徘徊之人形受击后反击。
- 装备模型 `249/116` GPU ready，角色无 fallback，骨骼含 `Dummy_weapon_r / Dummy_shield`。
- 唯一 issue：装备正面近景截图被出生点建筑遮挡；可见性由专项装备探针、baseline、GPU 与骨骼绑定证明。
- 最终 `limitations` 按目标 actor 动态生成，不混入怪物反击或负延迟。

## 8. 验证状态与产物身份

### 8.1 Node

| 验证 | 结果 | 口径 |
| --- | --- | --- |
| 定向 11 文件组合 | **126 tests / 126 pass / 0 fail**，`duration_ms=35737.2273` | `mob-ai-exact / mob-ai-runtime-exact / mob-ai-integration / weapon-attachments / world-renderer / environment-assets / combat-art / combat-feedback / frame-pacing / predicted-movement / terrain-collision` |
| 全量 Node | **521 tests / 520 pass / 1 fail / 0 cancelled / 0 skipped**，`duration_ms=176591.5054` | 唯一失败为既有外部 VMDK 漂移 `zoning-points.test.js:106`（`1887 !== 1909`）；不得写成全绿 |
| Mob 仇恨纯函数 | **16/16** | `mob-ai-exact.test.js` 通过；不代表完整运行时接线 |

全量日志：`gayax-web/output/r053-full-node-tests.log`，**48,573 B**，SHA-256 `05f2957846c7e174393330c805db23185cbf0168df687507f3e8fa4b05a1e7ce`。

### 8.2 Chromium / 探针

| 验证 | 结果 | 说明 |
| --- | --- | --- |
| 性能探针 | **12/12** | 预测时钟对齐、移动/静置指标与压力样本约束 |
| 主线真实 UI 登录 | **16/16** | `checks` 16 项；`demo_player / 123123`、移动与三动作战斗 |
| 环境浏览器探针 | **13/13** | 三村、移动端、上下文恢复；近场 `5/5/2` |
| 扩展装备 `294/305/307` | **16/16** | 真实 API、`:memory:` SQLite、GPU/骨骼与像素闭环 |
| R046 装备恢复 `135/189` | **12/12** | 真实 API、原生纹理、GPU 与像素闭环 |
| 战斗反馈 | `status=passed` | 无 `assertions` 数组；不得写成“N/N 断言” |

### 8.3 产物与归档哈希

| 产物 | 字节 | SHA-256 |
| --- | ---: | --- |
| `gayax-web/output/playwright/runtime-performance-report.json` | 86,332 | `df334bfcebd2a3ddc83ce5fe38b1733251a5ccfec95c3825c1ab9eb2cdcd9202` |
| `gayax-web/output/playwright/runtime-performance-report.md` | 1,913 | `6bc241c91127e2686751156a4387144e96ecdd9175b694d0555dbd6c5aa5b732` |
| `gayax-web/output/playwright/environment-render-report.json` | 1,599,164 | `816fa73304e12788ad7b6b88e8d5a3528717d53cde57112c6d7d95ce2b811933` |
| `gayax-web/output/playwright/environment-render-report.md` | 1,164 | `cd17ce14461b69e4556ecc363c27b65b487d3343d27975c54364e0839d7d5cd5` |
| `gayax-web/output/playwright/r053-main-port-live-report.json` | 2,498,149 | `e34d88b4b75160d03559eb1b67c53afbe33d2d4e8af1efa95907f9fbb57f97fb` |
| `gayax-web/output/playwright/r053-main-port-live-baseline.png` | 1,052,769 | `15dd230abf756a3945c6a7da8df2fc845a84d43c0968305e514706659edd4924` |
| `gayax-web/output/playwright/r053-main-port-live-movement.png` | 1,118,671 | `3983c4cd51f3df3b52dee63208dcfae36b532fee22546bdefb1f91f1d56d2e7c` |
| `gayax-web/output/playwright/r053-main-port-live-equipment.png` | 1,113,498 | `48795dcb8502c43cc29629e1c745c1c812b2311d178d6975f64f3c966cf1f2a0` |
| `gayax-web/output/playwright/r053-main-port-live-skill19.png` | 1,212,877 | `3d9ca6a979a2ec8532e8895565fa87ebeb010b908264d26818d2c1a370a083df` |
| `gayax-web/output/playwright/r053-main-port-live-skill19-float.png` | 1,273,494 | `8c9fc0f4c3d669379b1e043ed761fe97262ff33bf187d89d1e492718fda01946` |
| `gayax-web/output/playwright/r053-main-port-live-basic.png` | 1,244,366 | `456175ead09a460082d98fcafc709401c4fe117ea4e9c9f3815ace6c4f8bdecf` |
| `gayax-web/output/playwright/r053-main-port-live-skill41.png` | 1,278,977 | `e7206ccc2eb4b33020abdf7ed69a3fd88297a1b1533bb4f6e4aaba880c2ff73b` |
| `gayax-web/output/playwright/r046-recovered-equipment-probe-report.json` | 198,339 | `68116c4cfeb48415def9970d597240e675562ed0b1567031ad3cc3a01b5d95c2` |
| `gayax-web/output/playwright/r053-extended-equipment-probe-report.json` | 340,216 | `a735a735cdeee6e6d5fec4dcc8e649f85c7a6c48b249b169ebc8ecefcd87f020` |
| `gayax-web/output/playwright/combat-feedback-browser-report.json` | 31,836 | `52f032ec6191f5c298bf8f22ac5e0b85ba3ad9ca6dc5cd7f2b277c86db3c08cf` |
| `gayax-web/output/r053-full-node-tests.log` | 48,573 | `05f2957846c7e174393330c805db23185cbf0168df687507f3e8fa4b05a1e7ce` |
| `imports/gayax-environment.json` | 61,314,468 | `8cded1b62aab346557ee1cd6fb2e32cd7c4106524a4e4cfd0637444de8849982` |
| `imports/gayax-environment.manifest.json` | 44,849 | `629c626423c78f505b5352333d942c0704237f6d0d44d35be1ade31bbd8420f2` |
| `imports/gayax-environment-assets/meshes/object-ge-smoke.json` | 27,367 | `7b57ab03b660b9434dd3ee121ded8b2dd1461546be3a3fe1e5c5a81dd4accb66` |
| `imports/gayax-environment-assets/textures/ge_smoke_00.png` | 5,453 | `ca1b6fa2393c4dbf6e0c9245f3c4c283cb56f50f4169b6d53f52ee8767ec225e` |

### 8.4 本轮 code / test 修改（按 `git status`）

- 公开实现修改：`public/combat-feedback.js`、`public/game-app.js`、`public/predicted-movement.js`、`public/world-renderer.js`。
- 服务端实现修改：`src/combat-art.js`、`src/environment-mesh.js`、`src/mob-ai-exact.js`、`src/nif-format.js`。
- 脚本修改：`scripts/environment-render-smoke.mjs`、`scripts/runtime-performance-smoke.mjs`；新增 `scripts/r053-extended-equipment-probe.mjs`。
- 测试修改：`test/combat-art.test.js`、`test/combat-feedback.test.js`、`test/environment-assets.test.js`、`test/mob-ai-exact.test.js`、`test/predicted-movement.test.js`、`test/weapon-attachments.test.js`、`test/world-renderer.test.js`。

## 9. 严格边界与下一轮入口

1. **装备**：Path 仅平移、无完整 bank/roll；Billboard 非 `0/1` 全向近似；内嵌 `NiPixelData`、`weapon_ammo`、条件 key 槽、逐件轴向/尺度与精确动态混合未闭合。
2. **环境粒子**：当前只是初始姿态三平面静态快照，不是动态粒子系统；未模拟重力、GrowFade、逐帧旋转、寿命、发射和排序；未严格全量验证全部半透明候选。六区全景/性能、`SPT/SpeedTree`、268 DDS、碰撞/动画/阴影仍未闭合。
3. **Mob AI**：仇恨纯函数已闭合，但运行态只保留既有 `recordHostileHateAction` 调用；仍需接入总/实际伤害、`computeHateHvModFinal`、完整 `findMaxHateTarget`、字段映射、`heartbeat`、普通求援队列、wimpy/flee、MET 施法和槽位重排。
4. **Art**：`recastWindow` 仅在计划中暴露，运行时冷却未接入；`start/charge/end` 仍为 ordered fallback，精确事件帧、3D 粒子、morph、内嵌 DDS、`Art 3001` 原版 VFX 与部分音效未闭合。
5. **性能**：压力调度仍有 `droppedSteps=38`、`droppedMs=1971.07`；样本来自单机解锁帧率 Chromium，无头环境约 30 Hz，需继续六区、移动端、低端硬件与长时认证。
6. **测试**：全量唯一失败仍是既有外部 VMDK 漂移 `1887 !== 1909`；不得写成 521/521 全绿。

## 10. 未执行的操作

- 未操作虚拟机 GUI；未修改原客户端、旧服务端、资源包或 VMDK。
- 未将 Mob 纯函数写成运行时已完整接线或原版 `heartbeat` 已接入。
- 未将静态三平面粒子快照写成动态 `NiParticleSystemController`，也未宣称存在独立的 `65_535` 越界测试。
- 未将 `294/305/307` 写成仅网格包/单测；三模型真实浏览器闭环已经完成。
- 未将 `recastWindow` 暴露写成运行时冷却强制校验，也未将 `Art 3001` 回退写成原版 VFX。
- 未将 `combat-feedback-browser-report.json` 写成“N/N 断言”；该报告没有 `assertions` 数组。
- 未将主线目标伤害与怪物反击 `-8` 混写，未将 `limitations` 写成静态旧文案。
- 未将全量 Node 的外部 VMDK 失败写成全绿，也未将本机压力样本外推为全硬件/移动端认证。
