# R-050 · 运行时帧节奏、技能反馈与装备渲染修复

> 日期：2026-12-17
> 证据：E58（续接 E57；R-050 / R-046 / R-045）
> 链路：C45
> 范围：针对“玩起来卡、技能特效与伤害展示缺失、装备渲染异常”的反馈，收口浏览器与服务端调度、地形/模型渲染负载、原版 Art 表与 PNG/WAV 战斗反馈、伤害跳字、装备 `NiBillboardNode` 错误平面过滤与装备近景查看；未修改原客户端、旧服务端、资源包或 VMDK，未操作虚拟机 GUI。

> **E60 / R-052 现行更新（2026-12-17）**：本文的 `9 ms` 帧节奏、Billboard 静态平面过滤、E58 性能读数、E59 产物身份/R046 **10/10** 与 **495 tests / 494 pass / 1 fail** 均按历史快照阅读。现行实现为默认 `4 ms` 帧节奏、19 张 `lg` 地表光照、Art 阶段 PNG/WAV/延迟跳字、5 个恢复装备 NIF 的控制器运行时求值与 R046 **12/12**；14 张原生纹理中 5 个网格包引用 8 张且全部 API 可访问，浏览器实装 `135/189` 实际请求 3 张，`294/305/307` 仅网格包/单测验证。本章 14 文件定向重跑 **127/127**，全量 Node **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（唯一既有外部 VMDK 失败）。详见 [R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。

## 1. 结论

1. **客户端与服务端调度已从“瞬时补算”改为有界节拍**：客户端新增 `9 ms` 帧节奏器并在每帧先预约下一次 `requestAnimationFrame`；渲染器按间隔错开维护任务、串行异步解码模型、每帧最多上传 1 个模型 GPU 资源、限制地形准备并发并复用预计算视锥平面裁剪；服务端改为固定 `50 ms` 子步与 `500 ms` 最大追赶窗口，快照/持久化按墙钟到期触发。Zone 199 压力采样 **10/10** 通过：静置 `57.49 FPS`、主循环 total p95 `11 ms`、渲染 total p95 `9.7 ms`；移动均速/中位 `100.37/100`、主循环 p95 `11 ms`、丢帧 `0`；Long Task `0`。
2. **技能特效、音效与伤害反馈进入原版 Art 链路**：新增 `src/combat-art.js`、`src/combat-art-assets.js` 与 `scripts/import-gayax-combat-art.js`，归档 `Art.frm` / `Art.MYD` 3,889 行（3,888 条有效、1 条占位）、54 个 WAV，并闭合 152/153 个 visual ID；实时施法按原版默认映射与显式 Art 校验生成 `combat.event.artPlan`。客户端以 Art 阶段原版 PNG 帧与 WAV 驱动特效和音效，按命中时刻延迟伤害跳字，`loop: false` 帧序停在末帧，减弱动效模式保持数字与 VFX 可见。Chromium 冒烟确认普攻 `-16` / `0003_01.png`，火控制技能 `-20` / Art 31：`start` visual 65 → `0065_00.png`、`charge` visual 26 → `0026_00.png`、`hit` visual 27 → `0027_00.png`，WAV `fire_cast1.wav` / `fire_hit2.wav`，伤害跳字延迟 `2500 ms`；像素变化、音效加载与槽位回收均通过，浏览器与服务端错误 `0`。
3. **装备错误贴图已定位并过滤**：NIF 解析记录祖先块类型与 `underBillboard`，运行时装备包跳过 `NiBillboardNode` 下的特效平面，不再把这些 Billboard 几何错误静态投影为巨大矩形贴图；原始 NIF 归档仍完整保留，5 个恢复模型合计跳过 `34` 个特效平面。真实节锤模型 `135` 运行时输出 `1 primitive / 112 vertices / 160 triangles`，圆月盾 `189` 保持 `4 / 238 / 360`。
4. **角色装备可近景检查且退出登录无 401 竞态**：角色抽屉新增“近景查看装备 / 复位镜头”，对真实持械角色按朝向对齐正面；装备近景探针 **8/8**，默认→近景变化 `262,043` 像素、近景→复位变化 `261,009` 像素、默认→复位基线漂移 `1,788`。退出登录改为先静默离世并销毁角色舞台，再撤销会话；地形 patch 在真正 fetch 前复核 generation/disposed，入口流程 **18/18**、均速/中位 `100.25/100`、移动帧比 `1`、最大帧间隔 `33.5 ms` 且诊断清白。

**严格边界**：默认 ArtID 映射、显式 Art 校验、Art 表与 `art.dat` 对齐及 152/153 个 visual ID → 四位 PNG stem 已有表级/客户端证据；但 Art 阶段排期 `start/charge/hit` 仍为显式 `web-replica-ordered-fallback`，`visualstart/visualend` 仅保留原值、不解释为 PNG 帧号，视觉 slot 1..4 的业务语义尚未取证。visual 108（涉及 Art 3151..3160）缺失，sound 23/55/617/618/619/620 无映射；服务端仍即时结算并广播 HP，当前只由客户端按 Art 命中时刻延迟展示，原版 delayed hit / bullet / recast tick 调度未恢复。基础普攻与无 Art 计划时的 `SkillID → magic ID` 仍为基于视觉相似度的 `B-inferred` 回退；`NiBillboardNode` 下的动态 billboard 特效尚未渲染，当前只是安全跳过静态错误平面。`NiPathController`、`NiUVController`、`NiAlphaController` 的运行时求值仍未实现；性能结果代表本机压力采样，不替代六区全量硬件与长时稳定性认证。

## 2. 原版实现对照

| 子系统 | 原版 / 逆向证据 | E58 Web 实现 | 保留边界 |
| --- | --- | --- | --- |
| 移动与战斗节拍 | 原版服务端固定 tick 驱动移动、AI、快照与持久化；客户端以稳定帧率采样输入和渲染 | 服务端 `src/realtime.js` 使用 `fixedStepMs=50`、`tickRate=20`、`maxCatchUpMs=500` 精确补齐子步；维护任务按墙钟触发并合并错窗；客户端 `public/frame-pacing.js` 将异常高刷新节拍收敛到 `9 ms` 最小间隔 | 子步与追赶窗口仍属 Web 调度适配，不等同原版逐线程/逐包时序 |
| 地形与场景加载 | 原客户端按区块流式准备地形与对象，可见集合受视锥和距离裁剪 | `public/terrain-culling.js` 复用 6 平面/24 系数视锥裁剪；地形准备并发上限 `2` 并在任务间让出；维护扫描按 `100/200/250/350/500 ms` 错峰 | 区块预载策略与线程模型为 Web 实现；不代表六区最坏负载 |
| 原版 Art 表与主题资源 | `Art.frm` / `Art.MYD` 3,889 行（`0xfd` 与 `0xff` 均活跃）、`art.dat` 3,888 个非占位 ArtID、`spellsound.txt → WAV` 54 条；默认映射来自 `set_default_spellbook` / `set_default_shortcut` | `src/combat-art.js` 负责 Art 选择、校验与阶段计划；`src/realtime.js` 将 `artPlan` 写入 `combat.event`；浏览器按阶段播放 PNG 帧与 WAV，并按 `hitAtMs` 延迟跳字 | `start/charge/hit` 延迟为 ordered fallback；`visualstart/visualend` 不映射 PNG 帧号；visual 108 与 6 个 sound ID 缺失；3D NIF/粒子/精确事件帧未恢复 |
| 原版魔法帧（回退） | `magic.grs` / `magic_png.grs` / `magic_dds.grs` 归档 `220 NIF / 594 PNG / 621 DDS`；候选帧来自 PNG 闭包 | 服务端实时分析候选帧透明/黑底/图集并预热；客户端按候选帧序号轮询、裁剪图集、应用 `screen` 或 `normal` 混合；用于基础普攻和无 Art 计划回退 | `SkillID → magic ID` 为 `B-inferred`；3D 粒子、morph、DDS 与精确事件帧未恢复 |
| 装备 NIF | 原客户端 `item.grs` 中真实武器/盾牌 NIF；`NiBillboardNode` 原本应由引擎按相机动态朝向绘制 | `src/nif-format.js` 输出 `ancestorBlockTypes/underBillboard`；`src/appearance-mesh.js` 跳过 billboard 子 shape 并输出跳过诊断；真实静态武器/盾牌保留并挂到 `Dummy_*` 骨骼 | `NiBillboardNode` 动态绘制、三类控制器运行时、逐件轴向/尺度仍未闭合 |
| 客户端退出 | 原客户端离世后停止旧场景更新并注销会话 | `public/game-app.js` 先 `leaveWorld({ silent: true })`、`disposeCharacterStages()`，再 `/api/logout`；`public/world-renderer.js` 在 fetch 前再次检查 `requestGeneration !== generation || disposed` | 旧连接清理与服务端会话撤销顺序为 Web 适配，不宣称原版协议逐包一致 |

## 3. 卡顿治理与性能实测

### 3.1 客户端帧节奏与渲染调度

- 新增 `public/frame-pacing.js`：`GAME_FRAME_MIN_INTERVAL_MS=9`；60/90 Hz 保留正常刷新，120/144 Hz 与无 vsync 的密集 rAF 被节流到约 60–72 FPS。主循环每帧先预约下一次 rAF，再决定是否渲染，避免一次跳过导致循环链中断。
- `public/world-renderer.js` 新增 `createStaggeredMaintenanceScheduler()`：每帧最多运行一类维护任务，`streaming / actors / environment / vegetation / scatter` 分别按 `100 / 200 / 250 / 350 / 500 ms` 错峰，并记录任务次数与耗时。
- 模型请求改为串行异步解码（并发 `1`、任务间让出）；GPU 上传独立排队并限制每帧最多 `1` 个模型，最终队列可排空。地形准备并发上限 `2`；动画缓存上限 `640`、TTL `120 s`，过期/超限时释放 GL 纹理。
- 地形绘制复用每帧预计算的 6 个视锥平面，并用 patch AABB/包围球裁剪；本机压力样本中 `42` 个期望 patch 测试后实际绘制 `15`、视锥裁剪 `27`、fallback `0`、invalid `0`。

### 3.2 服务端固定步长调度

- `src/realtime.js` 以单调时钟驱动固定 `50 ms` 子步，真实经过时间按子步累积；不足一个子步的时间保留到下一 tick，`200–500 ms` 调度延迟按完整子步精确补齐位移与 tick。
- 最长停顿最多补 `500 ms` 并执行重同步，避免苏醒后无限追赶；快照与持久化由墙钟绝对到期时间触发并合并错过的窗口，墙钟回拨时重建下一窗口而不冻结维护。
- `/api/health` 暴露 `scheduler` 诊断；性能探针断言 `fixedStepMs=50 / tickRate=20 / maxCatchUpMs=500`。

### 3.3 E58 初次实测与产物（历史；E59 复跑见 R051，E60 现行见 R052）

- 环境：本机 `127.0.0.1` 进程内服务、Chrome headless、`ANGLE (Intel UHD Graphics 630 / D3D11)`；压力采样保留 `--disable-frame-rate-limit` 与 `--disable-gpu-vsync`，用于验证 `9 ms` 节奏器能稳定异常高刷新。
- 静置：游戏帧 `243`、平均 `57.49 FPS`，去重帧间隔 p50/p95/max `16.2/25.7/27.7 ms`，主循环 total p50/p95/max `6.4/11/25.5 ms`，渲染 total `5.6/9.7/20.2 ms`，慢帧 `1`。
- 移动：首输入延迟 `24.3 ms`、均速/中位 `100.37/100`、权威速度 `100`、移动帧比 `1`、丢帧 `0`；帧间隔 p50/p95/max `16.2/25.7/26.3 ms`，主循环 `4.9/11/12.5 ms`，慢帧 `0`。
- 运行时：地形准备最大并发 `1`；模型解码 `90` 次、最大并发 `1`、最大单次 `14.1 ms`；GPU 上传完成 `86`、最大队列 `46`、最大上传 `3.3 ms`；动画缓存占用 `6/640`、驱逐 `0`；Long Task `0`，浏览器/服务端错误 `0`。
- 报告：`output/playwright/runtime-performance-report.json` **76,549 B / SHA-256 `58ca5e9875ac7a32103dbb5dec2346f0c83faea10d6b15424beff10e68ee35bc`**；Markdown **1,447 B / SHA-256 `00f210838fe02e4c0ee7922cf2d25ca382b610b1bddff40f15ca5239d4a263d4`**；`runtime-performance-zone199.png` **1,869,691 B / SHA-256 `9b9856aa2643b16f74ea878fd9f5af5297795b11f404986a0d37c601bc4a896c`**。

## 4. 技能特效、音效与伤害展示

### 4.1 Art 数据归档与选择规则

- `npm run import:combat-art` 读取已归档的 `Art.{frm,MYD}`、`art.dat`、`spellsound.txt` 与 `sounds.grs`，生成 `imports/gayax-combat-art.json`（32,323,450 B / SHA-256 `18839c73de481b0f89980206344fe7f6a326581f139a5b01d92d8225a957f19c`）与 `imports/gayax-combat-art.manifest.json`（9,928 B / `46cce0301e909e5d9c6c697b83c7722c5ef3c3b1c02cb85945d9a5f0e7626525`）；原档闭包位于 `imports/gayax-combat-art/source/`。
- 归档保留全部 **3,889** 条物理记录（`0xff` 1,734 行、`0xfd` 2,155 行；ArtID 0 为唯一占位），**3,888** 个非占位 ArtID 与 `art.dat` 一一匹配；覆盖 33 个 SkillID、6,388 个阶段视觉引用、4,825 个阶段声音引用。153 个引用 visual ID 中 152 个可解析为同名四位 NIF 与 PNG 帧，108 缺失（涉及 Art 3151..3160）；60 个引用 sound ID 中 54 个由 `spellsound.txt` 映射并提取为有效 RIFF/WAVE，合计 6,999,334 B，23/55/617/618/619/620 缺失；10 个 Art 仍有未闭合视觉，128 个 Art 仍有未闭合声音。
- 默认映射来自服务端 `set_default_spellbook` / `set_default_shortcut`：六职业 `(1,19→2011) / (2,56→5521) / (3,18→2511) / (4,34→4111) / (5,26→1011) / (6,20→31)`，共享 `(41→3001)`；未显式指定 Art 时仅使用默认映射或唯一的 `scribe_type=2` 候选，显式 ArtID 必须存在、与 SkillID 匹配、职业兼容、技能等级符合并已抄写在角色法术书中。
- `GET|HEAD /api/combat-art/manifest` 返回压缩摘要，`GET|HEAD /api/combat-art/sounds/:file.wav` 按 54 个白名单文件返回缓存 WAV；两者拒绝未登记名称与路径穿越。

### 4.2 浏览器运行时

- `src/combat-art.js` 保留 `castingtime / downtime / recastingtime / mintime / maxtime` 的 `100 ms` tick 原值及 `travelTicks = round(200 * distance / bulletspeed)` 证据，同时把 `start / charge / cast / bullet / hit / end` 排期显式标为 `web-replica-ordered-fallback`；`visualstart/visualend` 原样保存但不解释为 PNG 帧号。
- `src/realtime.js` 在 `combat.skill` 后生成 `artPlan` 并随 `combat.event` 广播；显式 `artId` 的失败路径分别返回 `ART_NOT_FOUND / ART_SKILL_MISMATCH / ART_CLASS_INCOMPATIBLE / ART_NOT_SCRIBED / ART_LEVEL_INCOMPATIBLE`，失败时不扣蓝、不造成伤害。
- `public/combat-feedback.js` 优先使用 `artPlan` 的原版阶段 PNG 与 WAV：每个阶段支持最长 10 秒延迟，VFX 与伤害跳字使用 `--fx-delay / --combat-delay`，音效按阶段排期并在 `clear()` 时取消；`loop: false` 帧序停在末帧，旧多帧资源未声明 `loop` 时继续循环；闪避仍走旧逻辑，不生成 Art VFX/WAV/延迟跳字。
- `public/game-app.js` 将白名单 WAV 注入 `combatFeedback` 的 `playSound`，使用 `Audio` 播放并捕获自动播放/构造失败；`public/magic-assets.js` 以语义 `visualId` 直接解析四位 stem 的原版 PNG 帧。
- 魔法候选帧分析与回退继续保留：`src/magic-frame-analysis.js` 识别透明边界、黑底与图集切片，`manifest.frameAnalysis` 预热 `41/41` 候选帧；用于基础普攻与无 Art 计划的旧链路。

### 4.3 实测

- E59 复跑普攻：真实目标 `Lv.1 徘徊之人形`，服务端权威伤害 `-16`，真实 `0003_01.png`；`760×520` 裁切区变化 `2,020` 像素、强变化 `1,345`。
- E59 复跑火控制技能（`skillId=20`，显式 Art 31）：服务端权威伤害 `-20`，冻结跳字延迟 `--combat-delay: 2500ms`、计算样式 `animationDelay: 2.5s`；三个阶段实际绘制 `start / visual 65 / 0065_00.png`、`charge / visual 26 / 0026_00.png`、`hit / visual 27 / 0027_00.png`。`cast` 裁切变化 `2,303 / 1,549`，`hit` 裁切变化 `4,704 / 1,712`。
- 音效请求 `fire_cast1.wav` 与 `fire_hit2.wav` 均成功（HTTP 200 / 206）；减弱动效模式下保留 `-20`、三阶段 PNG 与受击 `-17` 闪光，动画全部为 `none`，裁切变化 `10,607 / 7,779`。
- 活动槽位回收 `0`；控制台、页面、请求失败、HTTP≥400、服务端错误均为 `0`。E59 复跑产物：`combat-feedback-browser-report.json` **26,198 B / SHA-256 `1e2e6f1e573bbf84e1ec5ae454ecf7588d9f51e4a874e28ed5434ca83a581cff`**；`combat-feedback-basic.png` **476,703 B / `131fd0f08d595a6e71a2d302c9514b9934487d6eafe701f2b820aa0dd86c5c85`**；`combat-feedback-skill.png` **477,539 B / `02777df3b633bbcd1db3eadd92ead28a738410064d616f8963c0775d1b145d0a`**；`combat-feedback-skill-burst.png` **481,339 B / `83e58e55daef98a66a6096d5ceab4cc0c121d859f187892bc852b0733bbd04b2`**；`combat-feedback-reduced-motion.png` **486,424 B / `9a98c292bec8e8aee8ad41b61daa57fa15b7ead30d58e350a40878f7d87dc991`**。E58 初次快照仅作历史上下文，不再作为现行产物身份。
- 魔法资源专项 `magic-assets-smoke.mjs` 仍通过：`220 NIF / 594 PNG / 621 DDS`，`analyzedFrameCount=50`，`41/41` 候选帧预加载；`0176`、`0074`、`0003`、`0093`、`0203` 真实 PNG 均 HTTP 200 且浏览器解码成功。产物：`magic-assets-browser-report.json` **11,853 B / SHA-256 `543e2aba29bbd9bd7b7d7144b216b516b4b05421fc87be8e9c7aca6fcf8b2dd1`**，`magic-assets-browser-smoke.png` **429,137 B / SHA-256 `01b300b86c13b274e70f073cbab15bbec7282cb86908c1e67548a95b879be88c`**。

## 5. 装备渲染与近景查看

### 5.1 `NiBillboardNode` 错误平面过滤

- `src/nif-format.js` 递归保留 `ancestorBlockTypes`，为 shape 输出 `underBillboard` 与祖先块类型；`src/appearance-mesh.js` 跳过 `NiBillboardNode` 子 shape，并在 `lods[].skippedBillboardShapes`、`summary.skippedBillboardShapes` 暴露诊断。
- 原始 NIF 归档不变，运行时装备包过滤如下：

| 模型 | 原始 NIF Shapes / Vertices / Triangles | 跳过 Billboard Shapes | 运行时 Shapes / Vertices / Triangles |
| --- | --- | ---: | --- |
| `135` | `15 / 168 / 188` | `14` | `1 / 112 / 160` |
| `189` | `4 / 238 / 360` | `0` | `4 / 238 / 360` |
| `294` | `13 / 203 / 206` | `12` | `1 / 155 / 182` |
| `305` | `9 / 392 / 620` | `4` | `5 / 376 / 612` |
| `307` | `13 / 360 / 592` | `4` | `9 / 344 / 584` |

### 5.2 装备近景 UI 实测

- 角色抽屉新增“近景查看装备”与“复位镜头”按钮和状态摘要；`world-renderer.js` 保存原相机，按角色朝向对齐到正面，规格为距离 `15`、俯仰 `0.14`、高度偏移 `7.25`，复位恢复原相机。
- E59 复跑 `equipment-view-smoke.mjs` **8/8** 通过：真实节锤 `1039`（model `135` / texture `49`）挂在 `Dummy_weapon_r`，GPU ready（`112` 顶点 / `160` 三角形）；默认距离 `34` → 近景 `15`、yaw `-π`。
- E59 `680×680` 像素差分：默认→近景变化 `264,909`（强变化 `119,713`）；近景→复位 `263,878`（`119,280`）；默认→复位基线漂移 `1,796`（`442`）。
- E59 产物：`equipment-view-report.json` **17,702 B / SHA-256 `45f958011ab9b5b797174cc74151f5d393a36d000f9693336922162574f374a4`**；`equipment-view-report.md` **725 B / SHA-256 `7ba33bb3336561818b31e17b6afdfd81739a2bf66e6fa48d3c6f15ff974c358a`**；`equipment-view-focused.png` **1,133,557 B / SHA-256 `8d652505843de510a5da1084bab6635e4c9cd8d4550527bffc5a570f1867190f`**。
- `scripts/r046-recovered-equipment-probe.mjs` 同步校验五个模型运行时网格、Billboard 跳过计数与真实节锤/圆月盾挂接；探针关闭世界 Mob AI、用近景镜头固定视角，并将测试渲染时钟按 `2,000 ms`（`p0001` 待机完整周期）单调步进，既对齐姿态相位又不会与 `9 ms` 帧节奏器冲突。此前直接把 rAF timestamp 固定为常量会被帧节奏器判定为“未到下一帧”而停住渲染，已由单调步进方案修正。
- E59 R046 复跑 **10/10**，阈值保持 `1.5×` 基线漂移：节锤基础→穿戴变化 `9,662`（强变化 `3,479`）、圆月盾基础→穿戴 `9,471/6,053`；卸下对称，基线漂移均 `0/0`，错误 `0`。
- E59 R046 产物：`r046-recovered-equipment-probe-report.json` **190,337 B / SHA-256 `4861ce9d061cea22aac55e7811817d7a84f50f59054fcf9a88551e88fffec7b1`**；`r046-recovered-equipment-probe-report.md` **2,017 B / SHA-256 `712911fd8bb90e348e8b585bb52722e86adebb19cf2014fb1de57ce330c95655`**。

## 6. 退出登录竞态修复

- `public/game-app.js` 的 `logout()` 在会话仍有效时先静默离开世界并销毁角色舞台，再请求 `/api/logout`，阻止旧世界继续请求已撤销会话的资源。
- `public/world-renderer.js` 的 `loadTerrainPatch()` 在 fetch 前复核 `requestGeneration !== generation || disposed`，过期请求直接以 `STALE_PATCH_REQUEST` 退出；退出后不再发送旧地形切片请求。
- E59 复跑 `scripts/client-entry-flow-smoke.mjs` **18/18** 通过，移速均值 `99.85`、首输入 `43.6 ms`、raw gap p95/max `33.6/33.9 ms`、丢帧 `0`，浏览器/服务端诊断 `0`。`client-entry-flow-report.json` **19,104 B / SHA-256 `ec9aec08e69985e54c4e27a93ffe30a7a30c9db278085fa9a6bca708b94e0161`**；Markdown **1,963 B / SHA-256 `3dca38b3664566f19d65396d3d59766edf6bc88341dc7180a2c0f2973fd36369`**。

## 7. 验证状态

- Art 与建角/反馈定向：`legacy-mysql`、`character-init`、`character-init-api`、`combat-art`、`combat-feedback`、`magic-assets`、`spell-evidence` 共 **7 个文件、52/52 通过**（`combat-art.test.js` 7/7）。
- E59 刷新外观归档依赖后，R050 合并 10 文件复跑：`frame-pacing`、`terrain-culling`、`realtime-scheduler`、`world-render-performance`、`world-renderer`、`combat-feedback`、`combat-art`、`magic-assets`、`appearance-assets`、`weapon-attachments` 为 **105/105 通过**；`appearance-assets.test.js` **4/4**。E58 曾出现的 `702f6909... / 16ef3c6f...` 归档哈希漂移已随 E59 重导消除，仅作历史。
- Chromium：E59 环境 **13/13**、植被/散布 **19/19**、`runtime-performance-smoke` **10/10**、`client-entry-flow-smoke` **18/18**、`equipment-view-smoke` **8/8**、`r046-recovered-equipment-probe` **10/10**、`combat-feedback-smoke` 与 `magic-assets-smoke` 通过。
- 全量 Node 基线为 **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`--test-concurrency=2`，`duration_ms=158476.7236`）；唯一失败是既有外部 VMDK 描述符 `zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`。E58 的 **479/478/1** 与 9 文件 **91/91** 仅作历史。

## 8. 未完成边界

1. `NiBillboardNode` 只做安全过滤，尚未按相机朝向动态绘制附着特效；`NiPathController`、`NiUVController`、`NiAlphaController` 仍未运行时求值。
2. Art 运行时当前只播放原版 PNG 帧与 WAV：`start/charge/hit` 排期为 ordered fallback，`visualstart/visualend` 仅保留原值，slot 1..4 业务语义未取证；visual 108 与 sound 23/55/617/618/619/620 缺失。服务端仍即时结算伤害，客户端仅延迟表现；原版 delayed hit / bullet / recast tick、3D NIF、粒子、morph 与 DDS 运行时未恢复。
3. 基础普攻与无 Art 计划回退仍使用 `B-inferred` 的 `SkillID → magic ID` 视觉映射；精确事件帧与多阶段时序尚未闭合。
4. 性能仅记录 Zone 199 单机压力样本；六区全景、不同 GPU、移动端、WebGL 丢失、长时间运行与多人同屏仍待专项验证。
5. 装备逐件原版轴向/尺度、`weapon_ammo`、条件 key 槽、精确动态颜色混合与 `TObjects` join 仍未完成。

## 9. 复现

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node scripts/import-gayax-combat-art.js
node scripts/import-gayax-environment.js
node --test --test-reporter=spec test/legacy-mysql.test.js test/character-init.test.js test/character-init-api.test.js test/combat-art.test.js test/combat-feedback.test.js test/magic-assets.test.js test/spell-evidence.test.js
node --test --test-reporter=spec test/frame-pacing.test.js test/terrain-culling.test.js test/realtime-scheduler.test.js test/world-render-performance.test.js test/world-renderer.test.js test/combat-feedback.test.js test/combat-art.test.js test/magic-assets.test.js test/appearance-assets.test.js test/weapon-attachments.test.js
node scripts/environment-render-smoke.mjs
node scripts/vegetation-render-smoke.mjs
node scripts/runtime-performance-smoke.mjs
node scripts/client-entry-flow-smoke.mjs
node scripts/equipment-view-smoke.mjs
node scripts/combat-feedback-smoke.mjs
node scripts/magic-assets-smoke.mjs
node scripts/r046-recovered-equipment-probe.mjs
node --test --test-reporter=spec --test-concurrency=2
```
