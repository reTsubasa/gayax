# Gayax Web · 原版资源复刻

以 Gayax 原客户端资源、服务端数据与逆向证据为内容来源，复刻一款可通过浏览器游玩的 B/S 多人在线游戏。浏览器负责输入、WebGL2 3D 渲染与 UI；Node.js 服务端负责认证、角色、世界权威移动、战斗、技能、传送、聊天和持久化。

项目不再使用原创世界、剧情、怪物或物品。从原表读取的字段与坐标/ID 引用保持原样；当前尚未恢复原版公式的命中、伤害、掉落、技能效果、部分传送目标、商店成交倍率与任务剧本，分别集中在 `GAMEPLAY_RULES`、`travel-network.js` 与 `NPC_GAMEPLAY_RULES` 中，统一标记为 `web-replica-temporary`，不冒充原版公式。

当前提供两个入口：

- `/`：游戏优先的 **3D WebGL2 客户端**。登录后先进入统一角色名册与真实 3D 角色舞台，再创建/选择角色进入世界；接入真实角色/怪物 NIF 网格、装备贴图与 PNG 资源。
- `/workbench`：原版数据工作台，用于审阅解包产物、七系统资料、地图/TOB/地形证据、角色初始化归档、原版角色/怪物模型与贴图统计、装备外观资源闭包与换装接入状态，以及 NPC 台词、职责、商店货架与任务结构边界归档。

## 当前进度

已完成的数据与运行链路：

- **E62 / R-054 运行时清单优化、入口构图、可读战斗反馈与 Mob 运行态仇恨（当前）**：`/api/environment-assets/manifest` 移除重复 `records`、缓存序列化 Buffer 并返回 `Cache-Control: public, max-age=300`，本机响应由约 `27,542,510 B` 降至 `4,141,506 B`（减少 84.96%，约 6.65×）；Mob 运行时新增 `resolveMob`、战斗统计与 NPC 外观缓存，空世界跳过无开关初始化，站位数值网格优化前后 SHA 相同。性能探针 **12/12**：静置 `98.37 FPS`、gap p95/max `19.8/35.4 ms`、loop p95/max `19.2/34.1 ms`、render p95/max `18.3/33.7 ms`、慢帧 18、Long Task `0`；移动均速 `99.41`、逐帧 P05/P50/P95/max=`95.22/100/100/101.52`、`skippedFrameCount=0`、预测最大超前 `0 ms`、`predictionClockAligned=true`、首输入约 `7.9 ms`、Long Task `0`。入口镜头保留 `CreateLocID heading` 作为角色朝向，并独立寻找附近可居住建筑簇；主线命中 3 栋建筑，目标 `(958.0333, 13275.3167)`、`source=environment-building-cluster`、`fidelity=web-replica-temporary`；主线地面 baseMap/detail/decal/lighting=`5/49/20/5`、failed `0`，近场实绘 36 栋建筑、7 棵树、96 个散布。战斗反馈进入 `web-replica-readable-vfx-v2`，放大原版 PNG 并增强描边/光晕/安全区与跳字；隔离 smoke `status=passed`（无 `assertions` 数组），普攻 changed/strong `15014/11331`，Art 31 cast/hit `2612/1871`、`11232/8132`，reduced-motion `27765/22274`，移动端跳字 `20.28 px`、回收后 `recoveredSlots=0`。主线真实 UI `checks` **18/18**：移动持续均速 `99.66`、窗口 `96.257`、方向对齐 `1`，技能 19/普攻/技能 41 造成 `37/29/32` 伤害，目标 HP 快照 `63/100`、`34/100`、`2/100`；三次攻击后仍剩 `2 HP`，**未完成主线击杀验证**。装备运行态 `attachmentMeshes=4 / weaponAttachmentActors=3 / selfAttachmentMeshes=2`、附件加载与错误 `0`，隔离 `294/305/307` **16/16**、`135/189` **12/12**；主线尚无自动装备像素差断言。Mob 运行态接入总/实际伤害仇恨增量、`findMaxHateTarget`、`computeHateHvModStatus/Final`、60 tick 衰减、目标失效重选与单次 `evade`；`spawn+0xb50` 由 `runSpeed/positionType` 推导，`fixed/statue` 减 `10000`；仍保留 `attributeByte=0`、目标状态 `0`、攻击者加成 `0` 兼容默认及 `NPCSample+0x10` 未导入边界。全量 Node **535 tests / 534 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=121752.4322`），唯一失败仍为既有外部 VMDK 漂移 `zoning-points.test.js:106`（`1887 !== 1909`），不得写成全绿。详见 [docs/R054-RUNTIME-PACING-COMBAT-VISIBILITY.md](docs/R054-RUNTIME-PACING-COMBAT-VISIBILITY.md)。
- **E61 / R-053 预测时钟、Art 精确反馈、环境粒子与扩展装备闭环（历史基线）**：预测时钟只前进、不回拨，`state.at = Math.max(previousAt, now)`；快照校正不再调用 `stepPrediction`，帧步进与快照校正共用当前渲染帧 `predictionClockTimestamp`（优先 `state.lastFrameAt`），修复快照/rAF 交错造成的单帧速度 `215–310` 的突发加速。当轮性能 **12/12**：静置 `104.16 FPS`、gap p95/max `20.9/22.1 ms`、loop p95/max `7.2/14.4 ms`、render p95/max `6.3/11 ms`；移动 `116.96 FPS`、均速 `100.21`、逐帧速度 P05/P50/P95/max=`100/100/100.13/107.82`、预测最大超前 `0 ms`、`predictionClockAligned=true`、丢帧 `0`、首输入 `11 ms`、Long Task `0`。Art 按服务端 `500 ms` heartbeat 脉冲窗口解释 `visualstart` 延迟与 `visualend` 持续时间；有 bullet 阶段为 `server-cast-ticks-nominal-delay`，无 bullet 空阶段为 `web-replica-empty-bullet-placeholder`，其余阶段仍为 `web-replica-ordered-fallback`；`recastWindow` 仅在 Art 计划计算/暴露，运行时仍用 Web 固定 cooldown。`Art 3001` 无原版 VFX，主线技能 41 显式回退 `0003_01..04.png`。环境严格解析 `NiRotatingParticles / NiRotatingParticlesData`，将活跃粒子初始姿态合成三平面静态透明卡片，四元数按 `w,x,y,z` 读取并转为内部 `[x,y,z,w]`；归档更新为 **626 assets / 1,269 textures / 11,270 submeshes / 1,039,923 vertices / 706,168 triangles**，失败资产与散布实例均 `0`，可绘制散布 **`6126/6126`**，当轮环境探针 **13/13**。`294/305/307` 已通过真实 API、`:memory:` SQLite、GPU/骨骼与 Chromium 像素闭环，当轮扩展探针 **16/16**；R046 `135/189` 复跑 **12/12**。当轮 Mob 仇恨纯函数闭合并测试 **16/16**，但 `mob-runtime.js` 尚未修改，新增总伤害/实际伤害未传入，仍固定 `statusMod=100 / finalMod=1`，未接入最高仇恨重选；E62 已接入运行态。主线当轮真实 UI 登录报告 `checks` **16/16**：移动持续均速 `101.392`、窗口均速 `99.794`、方向对齐 `1`；技能 19/普攻/技能 41 分别造成 `32/23/31` 伤害，目标 HP 快照 `68/100`、`45/100`、`69/100`。当轮定向 11 文件 **126/126**（`duration_ms=35737.2273`）；全量 Node **521 tests / 520 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=176591.5054`），唯一失败为既有外部 VMDK 漂移 `zoning-points.test.js:106`（`1887 !== 1909`），不得写成全绿。详见 [docs/R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md](docs/R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md)。
- **E60 / R-052 · R-051 · R-050 · R-046 帧节奏、`lg` 地表光照、战斗反馈与装备控制器（历史基线）**：高刷/无 vsync 下的旧 `9 ms` 节流已修正为默认 `4 ms` 最小间隔与约 `0.5 ms` 抖动容差；硬件 GPU `11/11` 压力样本静置 `107.54 FPS`、移动 `116.22 FPS`、均速 `100.23`、逐帧速度 P05/P50/P95/max=`100/100/101.57/125.41`、丢帧 `0`、首输入 `8.4 ms`、Long Task `0`。`FUN_0057f820 / FUN_0057fd30` 的 `lg` 槽位语义已接入地面片元着色器：`19` 张 `lg` 覆盖 `100–104 / 200–204 / 300–304 / 500–503`，Zone 199 baseMap `5/5`、detail `49/49`、decal `20/20`、`lg 5/5`、failed `0`。战斗反馈闭环验证普攻 `-16`、Art 31 `0065_00 → 0026_00 → 0027_00` / `-20` / `2500 ms` / 原版 WAV，并覆盖缩小动态、闪避、暴击、玩家受击与移动端；`magic-assets` 候选帧预热 `41/41`，法术书补齐公共槽 `3001`、六职业第二槽及抄写/升阶/end Art 重建。新增 `public/nif-controller-runtime.js`，控制器运行时与 5 个恢复网格包覆盖 `135/189/294/305/307`，`skippedBillboardShapes=0`；导出 `14` 张原生 NIF 纹理，5 个网格包共引用 `8` 张且全部 API 可访问；当时浏览器实际装备 `135/189`，实际请求 `0135_00/01`、`0189_00` 共 `3` 张，`294/305/307` 仅经网格包 HTTP 解码与单测验证；R046 **12/12**。主线 `3000` 真实登录复验 `123123` 为 `Lv.100 / Zone 199 / (1265,12801)`，自身模型与手持附件均 ready（HP `8826/8826`、MP `93/93`、SP `137/137` 来自界面与截图，不在 live JSON 字段中）。全量 Node **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=183249.8345`），唯一失败为既有外部 VMDK `zoning-points.test.js:96/106` 的 `1887 !== 1909`；本章 14 文件定向重跑 **127/127**（地表/渲染 4 文件 **45/45**，帧节奏/战斗/法术/装备 10 文件 **82/82**），环境/植被/入口/装备近景未重跑。详见 [docs/R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](docs/R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。
- **E59 / R-051 · R-050 · R-049 环境保真与 Art 技能反馈（历史基线）**：TOB/GOB 的低位字节四向旋转与 bit15 轴切换已按 `FUN_00582ed0` 接入，`transformB` 按 `ABS` 有效缩放；6,136 条原始散布全部 `rotationBranchStatus=decoded`、unresolved `0`。环境专用 NIF 扩展块、16 个声明块表缺口与 4 张括号别名贴图已恢复，归档达到 **625 个资产 / 1,233 张 PNG / 11,189 个子网格 / 1,017,747 顶点 / 695,080 三角**，6,108 条散布可绘制（仅 `object-ge-smoke` 影响 18 条）；`type6` 10 条为 portal/fire `noconvert.txt` 诊断且不生成可见门，`type10` 636 条为颜色/效果实体且不冒充网格缺口。原版 Art 归档保留 3,889 行（3,888 有效、ArtID 0 占位）、33 个 SkillID、152/153 个 visual ID 与 54 个 WAV（6,999,334 B）；六职业默认 Art 为 `2011/5521/2511/4111/1011/31`、共享 `3001`，`artPlan` 驱动原版 PNG/WAV 与命中延迟跳字。E59 Chromium：环境 **13/13**、植被/散布 **19/19**、入口 **18/18**、性能 **10/10**、装备近景 **8/8**、R046 **10/10**、战斗与魔法 smoke 通过；硬件 GPU 压力样本静置 `46.99 FPS`、移动均速 `100.86`、首输入 `16.8 ms`、Long Task `0`。E59 全量 Node **495 tests / 494 pass / 1 fail**，唯一失败为既有外部 VMDK；上述数字与归档身份均按历史基线阅读。详见 [docs/R051-ART-RUNTIME-WORLD-FIDELITY.md](docs/R051-ART-RUNTIME-WORLD-FIDELITY.md)。
- **E58 / R-050 · R-046 · R-045 帧节奏、技能反馈与装备渲染（历史基线）**：客户端新增 `9 ms` 帧节奏器并在每帧先预约下一次 rAF；渲染器按 `100/200/250/350/500 ms` 错峰维护任务、模型解码并发 `1`、GPU 上传每帧最多 `1` 个模型、地形准备并发 `2`、动画缓存上限 `640`/TTL `120 s`，并复用 6 平面视锥裁剪。服务端以固定 `50 ms` 子步、`500 ms` 最大追赶和墙钟快照/持久化调度运行。E58 初验为 Zone 199 静置 `57.49 FPS`、loop p95 `11 ms`、移动均速 `100.37`；E59 已重跑更新性能、装备、入口与战斗报告。`NiBillboardNode` 子 shape 过滤 34 个错误特效平面，节锤运行时网格 `1/112/160`、圆月盾 `4/238/360`；装备近景与 R046 连续复跑方案、退出登录竞态修复继续有效。E58 的 9 文件 `91/91` 与全量 **479/478/1** 仅作历史，详见 [docs/R050-RUNTIME-PACING-SKILL-FEEDBACK-EQUIPMENT.md](docs/R050-RUNTIME-PACING-SKILL-FEEDBACK-EQUIPMENT.md)。
- **E57 / R-049 · R-046 · R-045 地形禁止格预测、控制器装备恢复与技能证据（历史基线）**：服务端把 `tinfo 0x80` 静态禁止格编码为 `terrain-forbidden-rle-v1`，经 `sessionPayload.movementRules.terrainCollision` 在入场与换图时下发；浏览器共享 `public/terrain-collision.js` 的坐标换算与 RLE 判定，客户端预测直接避开权威禁格。Zone 399 实测 `2560×1280 / forbiddenCount=1673855 / runCount=5733 / usable=true`；入口 **18/18**、移速均值 `100.17`、首输入 `40.3 ms`、raw gap p95/max `33.5/33.6 ms`、主循环 p95/max `9/9.3 ms`。`APPEARANCE_NIF_PARSE_OPTIONS` 恢复 5 个控制器装备 NIF，归档达到 **248/248 可解析、unsupportedItemNifs=0**（2,568 blocks / 356 shapes / 46,069 vertices / 51,522 triangles）；M9 附件探针 **10/10**，R-046 节锤/圆月盾恢复探针 **10/10**。`art.dat` 与 `spellsound.txt` 已归档；后者确认 **109 条** `effectSourceId → WAV` 映射，但 `SkillID → ArtID / magic ID / effectSourceId` 与播放时序仍未证明，统一标 `not-evidenced`。详见 [docs/R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md](docs/R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md)。
- **E56 / R-046 技能帧序、装备挂点、移动预测与性能（历史基线）**：原版魔法资源归档为 **220 NIF / 594 PNG / 621 DDS**；`SkillID → magic ID` 仍为 `B-inferred`，但运行时可回放候选帧闭包（`0176_00 → 0176_01`、`0074_00 → 0074_01`），延迟爆点在出现首帧后才推进第二帧，原版 PNG 已放大显示。装备 key `5/6/7/9/10/16/17` 映射 8 个 `Dummy_*` 非武器挂点，角色/怪物/3D 舞台均进入统一 GPU 姿态管线；Zone 499 带任一就绪附件的战斗人形 actor `1,540 → 1,635`，新增 3,270 条附件。渲染热路径继续复用集合/材料/外观/骨骼缓冲；10 Hz Mob 快照首次全量、后续增量，Zone 120/199/499 字节缩减约 **33.7× / 22× / 20.4×**。客户端预测共享边界、障碍与 `blockedX/Y` 分轴滑动；当时入口 17/17、首输入 `43.6 ms`、移速均值 `99.9`、移动帧比 `1`、帧间隔 p95/max `33.5/33.6 ms`、主循环 p95/max `6.8/7.7 ms`；E57 已推进为权威禁止格预测与入口 18/18。当时全量 Node **441 tests / 440 pass / 1 fail**，唯一失败为既有外部 VMDK `1887 B ≠ 1909 B`；详见 [docs/R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md](docs/R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md)。
- **E55 渲染性能、战斗反馈与装备叠加层（历史基线）**：固定 **24 个跳字槽 + 16 个 VFX 槽**消费真实 `combat.event`；装备 overlay 透明批次与按需加载修复后，橙色护甲像素 **1,406 → 147 → 1,404**，实际 overlay `9 actors / 28 layers / 28 draw calls`；Zone 199 draw calls 约 `478 → 115.95/帧`、frame total p50/p95 `6.3 / 8.6 ms`、主循环 total `7.3 / 10.0 ms`。其“仅 CSS 临时特效”与“非武器未渲染”口径已由 E56 推进。详见 [docs/RENDERING-PERFORMANCE-COMBAT-FEEDBACK.md](docs/RENDERING-PERFORMANCE-COMBAT-FEEDBACK.md)。
- GRS v0.1 解包器，支持单层容器解码和显式第二层资源解码；已确认 Zone 100 的 400 个 `h/w/t/lay` 原始块，并拼出 641×641 高度顶点与 640×640 `t` 字节格。
- 从只读 VMDK 提取的服务端文件与 MySQL 5.0.15 MyISAM 表已纳入 `imports/`；原始镜像未被修改。
- MySQL FRM/MYD 解析器支持列类型、枚举标签、固定行宽、状态位和 EUC-KR 字段，不再依赖猜测字段偏移。
- 17 个真实可进入 Zone，世界边界和出生点来自服务端 `ZoneData` 的 `x_min/y_min/x_max/y_max` 与 `x_org/y_org/z_org`。
- 13 个可玩区域接入原服务端 `height*.raw` 与 `tinfo*.raw`：24,442,765 个高度采样、14,713,287 个 `0x80` 静态禁止格，并生成真实高程/碰撞预览；本轮补齐了源提取已有但此前漏导的 Zone 321/322。
- 原客户端 Zone 100 的 `h/w/t/lay` 完成两层解码；641×641 高度与 `w` 顶点通过 11,619 个共享顶点接缝校验。Zone 410 导入 100 个 `h/t/lay`、97 个 `grass` 和 100 个未解析的 `g` 存在但不导入；其 GRS 无 `w`，不伪造零值辅助层。
- Zone 410 的客户端地形与可玩世界完成真实网格对齐：客户端原点 `(200000,500000)`、统一 20 倍坐标尺度；410,881 个高度顶点中 404,694 个与服务端原值完全相等，平均绝对差 1.7979999。客户端 `t bit7` 覆盖全部 102,286 个服务端禁格但额外覆盖 290,930 格，因此不替代权威 `tinfo` 碰撞。
- 真实 Zone 101 的 100 个 `grass` 块解析出 36,323 条坐标/code 记录，Zone 410 的 97 个块解析出 209,129 条记录；Zone 403 导入实际存在的 43 个 `f` 辅助高度块，并保留 `f` 存在性、双线性查询和回退 `w` 的规则。
- `grass.code` 通过已恢复的图集配置映射到当前 profile 的 0 起始区域；已导入 4 个 256×512 原版 PNG profile 及每图 19–20 个真实像素区域，越界 code 按客户端规则钳制到末区域。
- `Zone/info.grs` 的 39 个 `.tob` 已两层解码为 462,560 字节、14,455 条 32 字节记录（10/17 可玩 Zone 覆盖 1,213 条）；type 0–7 已恢复坐标/变换/包围盒字段，type 10/100 只保留原始字节。`map_png.grs` 的 `/base410.png`（1024×1024 RGB）与 `map_dds.grs` 的 `/base410.dds`（DXT1/11 mips）已导入；`npm run import:client-map` 生成带哈希清单的地图元数据，数据工作台展示 Zone 410 原始底图与 `.tob` 覆盖/记录表。
- 6 个现代区的 30 张原版底图已按旧子区 `server.bounds` 北向拼合（`B-inferred`），覆盖率为 `199=62.5% / 299=52.0833% / 399=62.5% / 410=100% / 499=45.4545% / 599=100%`，未覆盖区域保留程序化地表回退，仍是六区全景 1:1 的缺口。16 对 AABB 重叠中 `122/222/322` 为独立祭坛、`410` 为独立世界，不能拼成单一全局网格。Zone 199 刷点默认使用可逆 `relaxed-slot` 表现层疏散（2,758 实体、2,187 个位移、最大位移 120、重叠对 `3665→2725`、最小间距 `1.75→42.461`，仍有 2,479 对重叠），设置 `GAYAX_STRICT_SPAWN_LAYOUT=1` 可切回原表 1:1 坐标。
- 真实 TOB/GOB 环境已统一接入 WebGL2（E61 归档，E62 现行沿用）：统一归档为 **626 个模型资产、1,269 张纹理、11,270 个子网格、1,039,923 个顶点、706,168 个三角**；失败资产 `0`、失败散布实例 `0`，6,126 条可映射散布全部可绘制（`6126/6126`）。`28` 个资产、`81` 个粒子子网格恢复几何；`object-ge-smoke` 为 `29` 个活跃粒子、`348` 顶点、`174` 三角，bounds max Y `582.025`。`NiRotatingParticles / NiRotatingParticlesData` 严格解析，四元数按 NIF `w,x,y,z` 读取并转为内部 `[x,y,z,w]`；活跃粒子初始姿态合成三平面静态透明卡片，这不是动态 `NiParticleSystemController`，无重力、GrowFade、逐帧旋转/寿命/发射/排序，也未严格全量验证所有半透明候选绘制。TOB/GOB 低位字节四向旋转、bit15 轴切换、`transformB` 有效缩放与散布 `M_yaw × M_axis` 继续生效，6,136 条散布旋转分支全部解码；旋转后贴地按 `environmentGroundOffset` 计算，133 条非零 `flags` 实例最大误差约 `2.49e-5`；`type6` 10 条为 portal/fire 诊断且不生成可见门，`type10` 636 条归档颜色/效果字段且不伪造网格。E62 当前 Chromium 环境/地表 **13/13**，覆盖三村、移动端与 WebGL 上下文恢复；199/299/399 近场实绘建筑 `26/5/2`、draw calls `46/90/17`，主线近场 36 栋建筑、7 棵树、96 个散布；报告 JSON 1,571,439 B / SHA-256 `56d7692b8be002728289533471078313e4475ed20d2c58b0eda6528df21144b0`，MD 1,165 B / `28da7e7ac35a0bc9f88c23a7494831aa1fd1d05dea16c06b868c6e9bbda65856`。E61 的 `5/5/2`、`12/90/17` 与旧报告 `1,599,164 B / 816fa733...` 仅作历史基线。
- 经典植被与散布渲染：`UseRealTree=false` 路径恢复 `ftol(transformB)` 首匹配、`type7 → type0`、未命中/零缩放回退 `id=0, scale=1`；可渲染植被仍为 5,456 树 + 193 草，六区分布 `199=1,593/14`、`299=1,072/104`、`399=842/75`、`410=9/0`、`499=1,812/0`、`599=128/0`。SwiftShader Chromium **19/19**：199/299/399/499 近场实绘 `5/7/5/0`，`drawElements` 中位 `88/370/155/23`；零失败模型时 `skipReasons['expected-model-failure'] ?? 0` 安全取零。报告 JSON 1,861,549 B / SHA-256 `4b5467dff8179481962362df95200c1b9f0728024dd23988d33852c8945dfc71`，MD 2,479 B / `829f602748ce15825ebb26b029fe41b4bee399914570f7de7729ec12b433cf10`。`SPT/SpeedTree`、268 DDS、碰撞、动画、阴影与六区全景 1:1 仍未闭合。
- 人形怪持械浏览器探针通过：真实 `Mob #649 魔战士`（Zone 221 / 组 `2210187`）持有 `20775 邪徒长剑`（模型 131 / 纹理 49）并挂到 `Dummy_weapon_l`，击杀真实掉落 5 件装备且背包/SQLite/UI 含长剑。全量 1,314 个战斗人形 Mob 中 821 个有可渲染 primitive 骨架、350 个有 100% 武器掉落、334 个可生成 Web 手持附件；其他非 primitive 骨架与未支持 NIF 仍未覆盖，保证掉落穿戴策略标为 `web-replica-temporary` / `B-inferred`。报告 JSON 32,002 B / SHA-256 `b522360c576fb4031b643de42ed1ab75577af360fd03d448ed799a27a1762bf7`，MD 1,429 B / `ec73fd4916c539588a2711f775b599865556c405b5701fc94b93d6903473a544`。
- 多 Zone 拼合与传送审计（历史基线）：**17 节点/18 无向边/36 个触发方向** 已归档；当轮 34 个直接 `ZoningPoint` 门 **0/34** 位于自身 `triggerBox`、仅 **7/34** 到达点落入平移矩形，`handleTravel` 尚未按 `triggerCenter + delta` 落点；该问题已由 E54 的触发区穿越与命中点 + `delta` 投影修正。`120↔199` 约 261 单位边界偏差与 `499↔410` 成员边界近似仍保留。三村 800 兴趣半径内当轮可见 `78/58/75` 个实体；全量 15,621 实体固定种子重叠对经上限 120 松弛由 `29,750` 降至 `18,303`，LinkMob 含 95 个刚体组。审计 JSON 128,573 B / SHA-256 `5ae6ec992c01fc0af76095ddd3515034d92ff5a3e1bb570f294612447fa35064`，MD 20,064 B / `862f32c5dbf242d5d40851d3c6985cecb2c97639a5413e0a94dec88e364241b4`。
- 数据工作台经 `/api/client-terrain` 展示 Zone 100/410 的 `h/t/lay` 派生图（有 `w` 时显示范围）、两个真实样例和可按 code 切换/裁剪的真实 grass 图集；Zone 410 显示世界对齐与差异统计，并在 `/api/worlds`、`/api/worlds/410/content` 暴露摘要/完整对象。`t/lay` 不映射成未确认的材质或模型。
- 11,761 条真实 Item 定义，包含价格、重量、伤害、防御、属性需求、装备槽位掩码、技能、消耗、外观与分解字段。
- 4,350 条真实 Mob 定义，包含等级、属性、HP/MP/VP、AC、攻击、仇恨、掉落组、模型与 AI 基础字段。
- 16,629 个可进入 Zone 内的真实刷怪组、56,549 条怪点关联；全部引用现有 Mob 定义且位于对应 `ZoneData` 边界内。
- 65 条真实 Skill 定义、594 条技能名称、21 条 NPCSay；`string_npcsay.txt` 的 269 条中文源文本中，100 个正概率槽位有 99 个解析成功，缺失行 `1005101` 无 Mob 引用；八职业/八种族名称、别名、外观记录数与原文描述顺序冲突已从 `strdef.txt`/`lookcode.txt` 导入。
- 42 条传送点、47 条 MySQL 地点、2,378 条物件刷点、2,783 条商店商品（119 个 `MerchantID`）；HP/MP/SP 与回复表各 200 行，`exp_guideline` 完整保留 1–200 级，并导入 100/201/1001 行的 `level_def`/`warlevel_def`/`skill_def`。
- 客户端、服务端与 MySQL 内容统一生成 `imports/gayax-content.json`（schema v6，31,018,491 字节，SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`），清单记录输入路径、SHA-256、行宽与行数。
- 15,428 个 `SPAWN_NPC` 组已接入真实刷怪与重生运行时：15,308 个普通组按 `Weight` 累计单选 1 名，98 个 LinkMob 组全量生成 313 名成员，初始活动实体共 **15,621** 个（541 个带原表职能、15,080 个未标）；支持圆内拒绝采样落点、死亡后按 `respawnSeconds` 整组重生、6 秒刷新检查，以及 512 空间桶 / 800 兴趣半径逐连接裁剪。
- 从只读 VMDK/ext3 归档原版 `PatrolNode`：**1,829 节点 / 229 路径 / 20 Zone**，输出 `imports/gayax-patrol-nodes.json`（340,605 字节，SHA-256 `5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc`）；`PatrolNode.{frm,MYD,MYI}` 字节数与 SHA-256 固定。190 个非零 `patrolPathId` 刷点全部命中（184 个唯一路径键、0 未命中），真实路径优先巡逻已进入运行时。
- 角色初始化已接入原服务端证据：`CharBaseStatus` 八个种族、HP/MP/SP 公式与向零截断、64 组种族×职业初始资源、默认物品/装备、默认技能、法术书、0 基快捷栏、阵营关系与五个 `CreateLocID` 均归档到 `imports/gayax-character-init.json`；新建角色会写入真实初始属性、资源、背包与初始化快照，旧版无初始化记录的占位角色不会伪装成原版种族/职业。
- 真实登录、建角与 3D 大厅（E52/M10）：原 Windows 客户端使用专用测试账号 `gayaxweb01` 实跑登录公告 → 选服 → 空角色页 → 三页建角 → 创建 `aegis` → 进入兰蒂；SSH 只读数据库与 `gamed`/`zoned000`/`zoned399` 日志确认 `aegis` 的 `301→399` 入世；截图与脱敏日志保存在 `docs/evidence/original-client-lanti-entry-20261216.*`。Web `/` 登录后进入统一角色名册与真实 3D 舞台，创建角色带实时 3D 预览；`GET /api/characters/:id/stage` 返回当前背包/穿戴派生的真实外观，卸装后会刷新。舞台复用 `createWorldRenderer` 的 NIF 蒙皮、KF 待机、真实装备贴图与武器/盾牌挂骨，但只保留真实地形背景（`terrain-only`），移除会遮挡肖像的门、陈设、环境/室内场景与障碍层；详见 [docs/M10-LOGIN-LOBBY-CREATION.md](docs/M10-LOGIN-LOBBY-CREATION.md)。
- 三国新手村：北海之国·图本萨、辽野之国·维奥瓦、日出之国·兰蒂分别由原 `CreateLocID 1/3/5` 与旧 `Portal 10101/20101/30101` 对齐，经世界坐标投影落在现代可玩 Zone 199/299/399；旧官方参考资料 CHM 分别以 `map/beihai.html`“图本萨(新手村)”、“other/equip.html”明示“辽野新手村维奥瓦附近”和 `map/richu.html`“兰蒂(新手村)”明示三村身份，均为 A 级证据。`POST /api/characters` 未传 `starterVillageId` 时按种族 `Realm` 推荐，显式传入时可在三国任一村覆盖；接受 `worldId` 返回 `400 WORLD_SELECTION_NOT_ALLOWED`，提交出生坐标返回 `400 CLIENT_POSITION_NOT_ALLOWED`，非法村返回 `400 INVALID_STARTER_VILLAGE`；实际出生国与 `origin` 写入 `initial_state_json` 并持久化。原客户端仅实跑动态确认 `301→399`，批量 `101/201/301→199/299/399` 仍为 `B-inferred` 技术投影。
- 原版 `ZoningPoint` 与 17 图权威传送网络：解析 **110 条原始记录、17 字段、63 字节定长行**；Web 传送图为 **17 节点、18 条无向边、36 个有向触发方向**（17 条直接边 + `499↔410` 组合区成员映射），`webDerivedEdges=0`。34 个直接方向使用原版 `triggerBox`，服务端以 20 Hz 移动线段检测穿越并按原版 `delta` 投影到目标图安全落点；**36 个方向全部不可见，运行世界零可见临时门模型**。6 个原版 Portal 锚点与 `es_portal`/`ge_portal` 静态门模型仅保留为资源和历史回退证据。`199↔599` 双向票券 `2031`/`2030`（`needItemType=2/disappear`）已归档但当前临时放行、不强制、不扣除；`499↔410` 成员矩形与周边 220 单位带为 Web 近似。地图抽屉仍提供相邻逐站换图；独立 `do_event_teleport`、传送门 UV/动画、精确碰撞及跨重连冷却仍未恢复。
- 客户端 49 个 Zone 档案分层：`src/reference.js` 与工作台列出 49 条客户端 Zone 名称及资源状态——**17 个活跃可玩、29 个旧版拆分地图并入现代大区（100–104→199、200–204→299、300–304→399、400–409→499、500–503→599）、1 个 `420` 仅服务端自由市场、2 个客户端名称占位（1/107）**。这 49 条不是 49 张独立可玩地图；当前可玩世界仍只有 17 个活跃服务端 Zone。
- `TObjects` 全量归档与三村临时陈设（历史/回退层）：28 个原客户端 GRS 已归档到 `imports/gayax-tobjects.json`（5,029 个条目、757 NIF、1,911 PNG、2,160 DDS、139 SPT、14 TXT、48 GOB），`joinStatus=TOBJECTS_JOIN_UNRESOLVED`。基于该归档导出 14 个陈设资产（35 张 PNG、89 个带贴图子网格、6,135 顶点、5,475 三角）与三村 25 个临时实例（9/8/8），均标 `web-replica-temporary`、`collisionApplied=false`、无原版 `ObjectSpawn` 证据；历史 `village-props` **11/11** 仍保留为降级回退证据，但有真实 `environmentScene` 时渲染器已让其让位，不再叠加成主场景。
- 实时战斗与成长闭环：当前可执行普通攻击、已学职业技能、学习技能、背包装备/卸下、真实掉落、经验升级与金币结算；学习技能消耗 1 技能点，现行升级不新增技能点。Item 属性/槽位/需求、Mob HP/AC/手攻/延迟/掉落/expMod、阵营关系、技能职业等级门槛以及经验/HP/MP/SP 成长表直接来自原版数据；未恢复的命中、伤害缩放、掉落判定、击杀经验与技能效果映射集中标记为 `web-replica-temporary`。击杀奖励通过 SQLite 单事务写入角色与背包，背包满时逐件跳过并返回 `INVENTORY_FULL`；`combat.reward` 以 `xp` 表示本次击杀经验、`xpTotal` 表示升级后的剩余总经验。
- 技能运行时证据分层：`GAMEPLAY_RULES.skillRuntime` 对全部 65 条 Skill 归档运行时分类，只有 **23 个显式主动映射**（`18,19,20,22,23,24,26,27,32,34,35,39,41,42,43,45,46,54,55,56,59,60,63`）可施放，其伤害/治疗、MP、冷却与射程仍标 `web-replica-temporary`。原表 42 个开放记录中，剔除系统专用 `79/80` 后保留 **40 个可学习记录 = 23 主动 + 13 被动 + 3 技能系谱 + 1 未确认主动（62）**；`18` 个未闭合开放技能分为 13 `passive`、3 `skill-family`、1 `unresolved-active` 与 79 `system-only`，80 也保持 `system-only`。被动/系谱/未确认技能可持久化学习记录，但不猜测属性公式或默认伤害，移除旧默认伤害回退；施放稳定返回 `SKILL_EFFECT_UNRESOLVED`，且不调用随机数、不扣 MP、不写冷却、不结算伤害；79/80 学习或施放返回 `SKILL_NOT_AVAILABLE`。证据等级区分 A、`B-inferred` 与 `web-replica-temporary`。
- Mob 主动 AI 与巡逻：`idle / patrol / wander / chase / attack / evade` 六态状态机仍由服务端 20 Hz tick 编排；有真实路径的刷点按 `PatrolNode` 节点顺序与 `WaitTime` 巡逻，无路径的 `randomwalk` 才在 64 单位内临时游荡。E49 已将 MET 精确缩放原表 `raw aggroRange/chaseRange`、受击/自动索敌 10 点初始仇恨与重复增量规则、每 60 次 `stepAi` 仇恨衰减、LinkMob 固定 8 槽受击求援，以及跨图/死亡/脱战/重生的仇恨与接敌标记清理接入 `src/mob-runtime.js`；E62 将总/实际伤害仇恨增量、`recordHostileAction`、`findMaxHateTarget`、`computeHateHvModStatus/Final`、目标失效重选、单次 `evade` 与 `spawn+0xb50` 推导接入运行态。六态编排与 `MOB_AI_SOURCE = "web-replica-temporary"` 仍属 hybrid AI。`attributeByte=0`、目标状态标志 `0`、攻击者加成 `0` 仍为显式兼容默认，`NPCSample+0x10` 系数未导入，衰减主公式仍为 JS double；`checkNpcAggro2` 运行时映射、普通求援事件队列、wimpy/flee、MET 施法概率/16 Art 槽位、完整 `heartbeat`、怪物技能与动态阻挡仍未闭合；安全区、脱战回巢、3 秒安全点复活与 2.5 秒保护继续标为 `web-replica-temporary`，Mob 随机流与奖励随机流隔离。详见 [docs/M7-MOB-AI.md](docs/M7-MOB-AI.md)。
- 真实 NPC、商店与任务沙盒：541 个活动刷点实体带原表职责，`QuesterID 1–10` 共 10 个且均在 Zone 199；`Merchant 21` 有 24 项真实 `Goods` 货架，`QuesterID=1` 的伊昆同时具备商人/任务职责。游戏内已接入原版中文行为台词展示、服务端权威买卖与一条 `sandbox-frontier-trial` 临时三杀任务（接取→真实击杀→交付→重连持久化）；成交价与任务规则明确标记 `web-replica-temporary`。提取包缺 `Merchant`、`NewQuest`、`NewQuestStep` 数据行，当前不是原版完整任务链或真实商店倍率。
- 原客户端角色与怪物资源全量归档：7 个角色 GRS 包共解码 106 个 NIF、156 张 PNG、163 个 DDS，覆盖 95 个角色/怪物（11 个玩家模型 + 84 个怪物模型）；输出 106 个 `gayax-static-mesh-v1` 绑定姿态输入包（22 个玩家 HQ/MQ 变体 + 84 个怪物）、202 个 LOD、1,213 个材质 primitive、255,127 个顶点、273,947 个三角形与 158 张可服务 PNG，基础纹理缺失 0。`m1100` 源 NIF 没有外部 base 纹理网格，保留为空模型包；其余 105 个模型可渲染。
- KF 动画与骨骼蒙皮归档：95 个角色/怪物包共解析 **2,176 个 KF、90,056 条轨道、174,688 个数据块、75,333,460 原始解码字节**，输出 **95 个动画束（41,464,082 字节）与 590 个核心动作入口**；106 个模型变体、202 个 LOD 共保留 **1,191 个蒙皮 primitive、22 个刚性挂件、253,918 个蒙皮顶点**，每顶点最多 4 个权重并归一化，135 个顶点发生截取。`idle 94 / move 90 / walk 89 / attack 90 / cast 43 / hit 90 / death 94` 来自原 KF；缺失动作保持原数据边界。详见 [docs/M8-SKINNING-ANIMATION.md](docs/M8-SKINNING-ANIMATION.md)。
- 正式游戏画面已使用 WebGL2 绘制原版 NIF 网格与 PNG：玩家按八种族/性别映射 `p0001`–`p0023`，怪物按原 `model` 字段映射 `mXXXX`/`pXXXX`；材质按纹理与 Alpha 状态合批，接入 Alpha mask/blend、双面法线、原版 UV 不翻转、纹理缓存与缺失代理回退，第三人称环绕相机采用恢复的原作默认参数（水平 FOV 80°、距离 680、高度偏移 236、俯仰 0.19948）。
- 玩家模型保留全部可换装 primitive，基础外观暂由 `web-replica-temporary` 策略提供 8 个默认组（`Hair01/Head/Ears/Robebody/Longskirt/Gloves01/Boots/Mantle`）；实际装备会生成 32 槽 lookcode、替换互斥 primitive，并把真实装备 PNG 绑定到对应组。`p0010` 源文件缺 `Ears`，`p0019` 的 3 个胡须组默认隐藏。浏览器已通过 `public/skeletal-animation.js` 与 WebGL2 `RGBA32F` 骨骼调色板应用真实蒙皮和核心 KF 动作。
- 装备外观协议与资源闭包已接入（E40/M9/E44/E56/E57/E60/E61/E62）：**248/248 个 Item NIF 可解析、unsupportedItemNifs=0**，累计 2,568 blocks / 356 shapes / 46,069 vertices / 51,522 triangles；`135/189/294/305/307` 已恢复几何、纹理与挂点并接入控制器运行时模块/网格包。248 个 Item NIF、112 张 PNG、14 张 NIF 原生纹理（5 个网格包共引用 8 张且全部 API 可访问）与 32 槽 lookcode/22 可见组/26 primitive 预设继续生效。E62 当前主线角色初始装备计数为 `attachmentMeshes=4 / weaponAttachmentActors=3 / selfAttachmentMeshes=2`，挂点含 `Dummy_weapon_l/r`、`Dummy_shield`，装备模型 `249/116/101` 均 ready/GPU，附件加载与错误均为 `0`；主线尚无自动装备像素差断言。隔离 `:memory:` 探针继续通过：`294/305/307` **16/16**，changed/strong 更新为 `2480/814`、`5564/2503`、`4131/2919`，均绑定 `Dummy_weapon_r`，清空后回 baseline `0/0`（`294` 单通道最大 1 噪点）；R046 `135/189` **12/12**，节锤 `19234/7569`、圆月盾 `4259/2822`，清空均回 `0/0`。E61 的 `2619/934`、`5610/2528`、`4133/3036` 与 `19382/7231`、`4162/2755` 仅作历史读数。武器/盾牌挂 `Dummy_weapon_l/r`、`Dummy_shield`，非武器 key `5/6/7/9/10/16/17` 已映射 8 个 `Dummy_*` 挂点并进入统一姿态管线。仍保留 `weapon_ammo`、Path 仅平移且无 bank/roll、Billboard 非 `0/1` 全向近似、内嵌 `NiPixelData`、条件槽/逐件轴向/尺度、`TObjects` join、基础预设 `runtimeApplied: false`、精确颜色混合与索引 0 语义边界。详见 [docs/M9-EQUIPMENT-APPEARANCE.md](docs/M9-EQUIPMENT-APPEARANCE.md)。

当前在线与游戏能力（含 M1）：

- 注册、登录、退出；随机盐 + `scrypt` 密码派生。
- 短期登录会话与一次性、过期、绑定角色的 WebSocket 入场票据。
- 登录后进入统一角色名册和真实 3D 角色舞台；大厅不展示 17 图目录，已有角色展示真实模型、当前装备贴图与上次下线世界/坐标，新角色完成实时 3D 预览后在三国新手村中出生。进入世界与重登均恢复最后持久化位置，并保留创建故乡 `origin`。
- 17 个真实可玩 Zone、三个国家新手村、每服每账号最多 3 个原版角色；建角上限只统计 `initial_state_json IS NOT NULL` 的原版角色，旧占位档案不占新角色名额。
- 服务端 20 Hz 权威 tick、10 Hz 快照、Zone 边界与真实 tinfo 静态地形碰撞、输入/聊天限频。
- 浏览器 WebGL2 3D 场景、WASD/触屏移动、同屏玩家、带真实贴图与骨骼动画的角色/怪物、加权/LinkMob 刷点与服务 NPC、组重生、桌面点击/移动端轻触选怪与普通攻击、技能快捷栏与学习、移动端角色/背包/地图抽屉、背包装备/卸下、逐站传送、聊天、延迟显示与 SQLite 持久化；拥挤场景可点击可见名牌选中目标，避免模型被遮挡后无法交互。技能快捷栏只接收 5 个已映射主动技能；角色抽屉对被动/系谱/未确认技能只显示证据状态与学习记录，不生成“施放”按钮。Mob 击败后播放死亡动作并滞留实体 2,200 ms，该表现为 `web-replica-temporary`。
- 真实 Merchant/Quester NPC 的台词/职责弹层、商品购买与背包出售、临时三杀任务接取/进度/交付，以及断线重连后的任务、金币与背包持久化。
- 工作台“原版系统资料库”六标签与独立“NPC / 商店 / 任务证据归档”区，由 `/api/reference` 的七系统、`patrol`、`npcEconomy` 与 `npcArchive` 聚合数据驱动；地图卡与怪物面板展示各区/全局 `PatrolNode` 巡逻统计。详细证据见 `docs/analysis/`、`docs/M6-NPC-SHOPS-QUESTS.md` 与 `docs/M7-MOB-AI.md`。

当前尚未实现：

- 技能施法已优先接入原版 Art 表、阶段 PNG 帧、WAV 与命中延迟跳字；E61 按服务端 `500 ms` heartbeat 脉冲窗口解释 `visualstart` 延迟与 `visualend` 持续时间，有 bullet 阶段元数据为 `server-cast-ticks-nominal-delay`，无 bullet 空阶段为 `web-replica-empty-bullet-placeholder`，`start/charge/end` 等其他阶段仍为 `web-replica-ordered-fallback`。E62 新增 `COMBAT_FEEDBACK_READABILITY_MODE='web-replica-readable-vfx-v2'`，在保留原版 PNG/阶段时序的基础上放大特效并增强描边、光晕、核心渐变、屏边安全区与跳字可读性；隔离 combat-feedback smoke `status=passed`（无 `assertions` 数组）：普攻 changed/strong `15014/11331`，Art 31 `0065_00 → 0026_00 → 0027_00`、`-20`、`2500 ms`、cast/hit `2612/1871`、`11232/8132`、WAV `fire_cast1 / fire_hit2`（200/206），reduced-motion `27765/22274`，玩家受击 `-17`、闪避/暴击 `-15` 保留，移动端 `390×844` 跳字 `20.28 px`、徽章 `9.6 px`、斩击框 `70.3906 px`、回收后 `recoveredSlots=0`。主线真实角色技能 19/普攻/技能 41 伤害 `37/29/32`、目标 HP `63/100`、`34/100`、`2/100`，首反馈 `16.9/24.6/22.1 ms`；三次后仍剩 `2 HP`，未完成主线击杀验证。`recastWindow` 仅在 `src/combat-art.js` 计划中计算/暴露，运行时冷却仍由 Web 固定 cooldown 控制，未强制校验 Art `downtime/recastingtime`；`Art 3001` 无原版 VFX，主线技能 41 使用 `0003_01..04.png` 显式 Web 回退，不冒充原生特效。`SkillID → magic ID` 仍为 `B-inferred`，精确事件帧、3D 粒子、morph、内嵌 DDS、visual 108 与 sound 23/55/617/618/619/620 缺失仍未闭合；`web-replica-readable-vfx-v2` 是 Web 可读性增强，不是原版固定管线。
- 客户端 `t/lay/w/f` 到具体玩法/材质语义的映射、grass profile 选择与植物名称、`g` 条目、物件碰撞、其余 Zone 与客户端包的直接网格对应；Zone 410 底图目前仅做原始展示，尚未验证 1024×1024 像素 UV/翻转/grid 映射、未叠 `.tob`、未合成 decal/lg 或最终贴图/模型渲染；`.tob` type 10/100 与 TObject 模型映射亦未恢复。4 个缺少完整服务端 height/tinfo 的区域保持空缺（220/320 仅 height，120/520 无源）。
- Mob AI 已进入 hybrid 阶段：E49 已接入 MET 范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽受击求援及仇恨/状态清理；E54 增加 Lv.<20 低等级被动、未交战低级 LinkMob 跳过与 `×0.08` 手攻/`×0.05` AC。E62 已将精确仇恨接入运行态：攻击动作传入总伤害/实际伤害，运行时接入 `recordHostileAction`（`mob-runtime.js` 导入别名 `recordHostileHateAction`）、`findMaxHateTarget`、`computeHateHvModStatus`/`computeHateHvModFinal`、每 60 次 AI step 衰减、目标失效重选与无合法候选时单次 `enterEvade`，并清理目标/仇恨/接敌标志；`spawn+0xb50` 由 `Math.trunc(runSpeed)` 推导，`positionType=fixed/statue` 减 `10000`，缺失 `runSpeed` 显式回退并记录诊断。运行时仍保留 `attributeByte=0`、目标状态标志 `0`、攻击者加成 `0` 等兼容默认，`NPCSample+0x10` 系数未导入，仇恨衰减主公式仍为 JS double；`checkNpcAggro2` 完整映射、普通 `npc_shout_help`/`do_event_help` 事件队列、wimpy/flee、MET 施法链、16 Art 槽位、怪物技能、原版尸体/掉落事件链、动态阻挡、地形落点修正和事件触发链仍未完成。基础真实路径巡逻、主动索敌、追击、攻击、脱战回巢和玩家受击/死亡/安全复活已接入，但刷点仍不参与 `ti_node +2` 动态阻挡。NPC 对话、商店买卖与临时三杀任务沙盒已接入，银行、强化、打造、绑定、公会与摊位等其余职责尚未接入业务。
- 核心 7 类 KF 动作、骨骼蒙皮与 WebGL2 调色板已接入；其余动作尚未用于浏览器动作选择，TBC/二次插值为线性/球面近似。装备已驱动真实 primitive 轮廓、装备 PNG、武器/盾牌及 8 个非武器 `Dummy_*` 骨架挂接；248/248 装备 NIF 已可解析，人形怪与 3D 舞台会同步附件。E61/E62 已将 5 个恢复模型 `135/189/294/305/307` 的 Path/UV/Alpha/Billboard 控制器及真实 API/GPU/像素闭环收口；E62 另确认主线角色 `attachmentMeshes=4 / weaponAttachmentActors=3 / selfAttachmentMeshes=2`、附件错误 `0`，但主线没有自动像素差断言，默认 34 距离下小件装备仍可能不醒目，不能外推所有物品/视角。仍保留 `weapon_ammo`、Path 仅平移且无 bank/roll、Billboard 非 `0/1` 全向近似、内嵌 `NiPixelData`、条件槽与逐件轴向/尺度、原版精确颜色混合、`TObjects` join 与基础预设最终合并，以及其他非 primitive 骨架边界。
- 原版精确战斗/命中/伤害/掉落/技能效果公式、`Merchant` 行数据与成交倍率、`NewQuest`/`NewQuestStep` 数据与完整任务链尚未从原始提取物恢复，当前补全规则均由 `web-replica-temporary` 隔离；旧 Zone 101/201/301 未独立运行，玩家交易、组队与公会业务尚未接入。技能侧已禁止未映射技能回退为默认伤害，但 13 个被动技能的原版属性公式、3 个系谱的独立技能关系与技能 62 的施放效果仍未恢复。

## 运行

要求 Node.js 24 或更新版本，项目在 Node.js 26.15.0 验证。

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
npm install
npm start
```

打开 <http://127.0.0.1:3000> 进入 3D 游戏，<http://127.0.0.1:3000/workbench> 进入原版数据工作台。

本地演示账号（口令不进入仓库，请通过本地环境变量提供）：

```text
账号：demo_player
密码：$env:GAYAX_DEMO_PASSWORD
```

该账号只属于当前 Web 数据链路，不复用旧客户端凭据。

`demo_player` 仍含真实原版角色 `星辉旅者`（Zone 120、精灵女法师、`p0008-hq`）。主游戏 `/` 登录后进入统一角色名册并优先选中该原版角色，以真实 3D 舞台展示并恢复其上次位置；Zone 120 不再作为“大厅地图”或新建角色的默认世界。账号原有 3 个 `legacy-web-profile` 旧角色继续保留且仍可进入，但界面会明确标注“旧版占位档案 · 无原版外观”、按钮显示“进入旧版档案”，进入后显式回退为代理模型（`missing-player-race`），不会冒充原版外观；旧档案也不占 3 个原版角色的建角名额。

游戏操作：

- 创建角色时默认按种族 `Realm` 推荐图本萨、维奥瓦或兰蒂，并可显式改选三国任一新手村；选已有角色可先在 3D 舞台查看模型、装备与上次位置，再点击“继续冒险”进入世界。
- 进入世界后以 WASD/触屏移动，右键拖动旋转镜头，滚轮缩放；点击场景目标或可见名牌查看名称、等级、Mob ID 与实时血条。
- 普通攻击可点目标面板按钮或按 `1`；已学主动技能映射 `2–6`，也可从角色抽屉点击“施放”。
- 角色抽屉展示战斗属性、技能点、已学与可学技能；可花费 1 技能点学习技能。只有 23 个显式主动映射显示“施放”按钮并进入快捷栏；被动、系谱与未确认技能显示原表证据分类、仅保留学习记录，绝不因缺失效果猜测默认伤害。背包抽屉可装备/卸下物品并即时刷新属性。
- 地图抽屉列出当前节点、邻接传送卡片、原版/临时证据标签、三国新手村与 17 节点网络，并明示“17 张可玩地图均已互通，可通过相邻传送阵逐站抵达任意地图”；传送必须沿相邻边逐站进行，HUD 坐标提示会引导打开地图。
- 选中 Merchant/Quester NPC 后打开“交易 / 任务 / 对话”弹层，可查看原版台词、真实 Goods 货架、买卖物品，并接取或交付“边陲试炼（临时剧本）”。

环境变量：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | HTTP/WebSocket 监听地址 |
| `PORT` | `3000` | 监听端口 |
| `DB_PATH` | `data/gayax-web.sqlite` | SQLite 文件位置 |

## 导入与验证

```powershell
npm run import:client
npm run import:content
npm run import:character-init
npm run import:character-assets
npm run import:character-animations
npm run import:appearance-assets
npm run import:spell-evidence
npm run import:combat-art
npm run import:lookcode-presets
npm run import:patrol-nodes
npm run import:terrain
npm run import:client-terrain
npm run import:client-map
node scripts/import-gayax-tobjects.js
npm run extract:zoning-points
npm run import:zoning-points
npm run import:portal-assets
node scripts/import-gayax-village-props.js
npm test
```

- `import:client` 从已导入的原始 GRS 包恢复文本、数据表、帮助图片与 Zone 元数据。
- `import:content` 读取 `imports/gayax-server` 与 `imports/gayax-client`，重建规范化内容目录与 SHA-256 清单。
- `import:character-init` 从只读 MySQL/服务端文本与已恢复的 `zoned` 建角常量重建 `imports/gayax-character-init.json`，覆盖种族、职业、性别、公式、默认物品/技能/法术书/快捷栏和阵营。
- `import:character-assets` 从 `Resource/Character/{player_mq,player_hq,mob,player_png,mob_png,player_dds,mob_dds}.grs` 两层解码，归档 NIF/PNG/DDS 并生成绑定姿态输入包、贴图、摘要与清单；`import:character-animations` 再解码 2,176 个 KF、蒙皮与权重，生成 95 个动画束和动画清单。两步均要求字节级确定。
- `import:appearance-assets` 从 `Resource/item.grs`、`Resource/textures_png.grs` 与 `Resource/textures_dds.grs` 导出 E40 lookcode、默认装备与全部 Item 外观引用闭包，生成 248 个 NIF、112 张 PNG（含 4 张 DDS 派生）和确定性清单；E57 启用控制器块解析后 **248/248 NIF 可解析、0 unsupported**，仅缺失纹理 `121/126` 保留审计诊断。
- `import:spell-evidence` 解析并归档 `art.dat`（3,899 槽 / 3,888 非占位记录）与从 `sounds.grs` 解码的 `spellsound.txt`（109 条有效映射），输出规范化 JSON、源文件与清单；该最小切片自身不推断 Skill/Art/Magic/Sound 调用关系，未证明字段继续保持 `not-evidenced`。
- `import:combat-art` 合并 `Art.{frm,MYD}`、`art.dat`、`spellsound.txt`、`sounds.grs` 与魔法资源清单，归档 **3,889** 条物理记录（3,888 有效、ArtID 0 占位）、33 个 SkillID、**54** 个 WAV（6,999,334 B）并闭合 **152/153** 个 visual ID；生成 `gayax-combat-art.json`（32,323,450 B / SHA-256 `18839c73de481b0f89980206344fe7f6a326581f139a5b01d92d8225a957f19c`）与 manifest（9,928 B / `46cce0301e909e5d9c6c697b83c7722c5ef3c3b1c02cb85945d9a5f0e7626525`）。六职业默认 Art 为 `2011/5521/2511/4111/1011/31`、共享 `3001`；默认映射、显式 Art 校验、`combat.event.artPlan` 与 `/api/combat-art/{manifest,sounds/*.wav}` 已接入。阶段排期仍标 `web-replica-ordered-fallback`，服务端仍即时结算而客户端延迟表现；visual 108 与 sound 23/55/617/618/619/620 保留未闭合。
- `import:lookcode-presets` 把 `lookcode.txt` 的 73 条记录按 19 个原版块/记录区确定归档，保留 32 槽原始 dword、非零槽与预留槽检查；不把 `rogue`/`bard` 的 0 条职业块伪造为外观。
- `node scripts/import-gayax-tobjects.js` 归档 `TObjects` 28 个 GRS 的 5,029 个条目；`import:portal-assets` 导出 `es_portal`/`ge_portal` 静态网格与 PNG，`node scripts/import-gayax-village-props.js` 再生成三村 14 个陈设资产与 25 个临时布局实例（不是原版 `ObjectSpawn`）。
- `extract:zoning-points` 从只读 VMDK 提取并校验 `ZoningPoint.{frm,MYD,MYI}`；`import:zoning-points` 重建 110 行源记录、17 条直接双向边、票券与组合区映射归档（`imports/gayax-zoning-points.json` 236,956 字节，SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc`）。
- `import:patrol-nodes` 从只读稀疏 VMDK/ext3 提取 `PatrolNode.{frm,MYD,MYI}`，校验三文件哈希并生成 1,829 节点 / 229 路径归档，逐项对账 190 个刷点引用。
- `import:terrain` 校验 `imports/gayax-server/zoned` 原始 height/tinfo 与 `ZoneData` 尺寸，重建地形元数据、清单和派生高程 PNG。
- `import:client-terrain` 从原客户端 `Resource/Zone/{100,101,403,410}.grs` 与 `Resource/TObjects/texturegrass{,_png}.grs` 解码两层密钥流，校验并重建 Zone 100/410 的 `h/w/t/lay`（410 无 `w`）、Zone 101/410 `grass` 块、Zone 403 `f` 块、4 个真实 grass 图集 PNG、索引、统计、世界对齐、清单和预览。
- `import:client-map` 从 `Resource/Zone/{info,map_png,map_dds}.grs` 导出 39 个 `.tob`、Zone 410 PNG/DDS 与 `gayax-client-map.json` / manifest；`/api/client-map` 与大厅展示底层统计，不推定未验证的像素投影。
- **E62 当前验证**：全量 Node **535 tests / 534 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=121752.4322`），唯一失败仍为既有外部 VMDK `zoning-points.test.js:106`（`1887 !== 1909`），不得写成全绿；本轮改动对应战斗反馈、环境清单、魔法资源、Mob 仇恨/运行时、站位、实时调度与入口构图测试及相邻回归，具体定向命令提交前复跑静态检查。Chromium：性能 **12/12**（静置 `98.37 FPS`，移动均速 `99.41`、逐帧 P05/P50/P95/max=`95.22/100/100/101.52`、`skippedFrameCount=0`、首输入约 `7.9 ms`、Long Task `0`）、主线真实 UI `checks` **18/18**（目标剩 `2/100 HP`，未完成击杀）、环境 **13/13**、扩展装备 `294/305/307` **16/16**、R046 **12/12**、战斗反馈 `status=passed`（无 `assertions` 数组）。报告身份：`runtime-performance-report.json` 125,643 B / `38bc31ba00b9dbd2bfcf913acc157c6a8c12439a92089a797f436146f7af52b8`；`environment-render-report.json` 1,571,439 B / `56d7692b8be002728289533471078313e4475ed20d2c58b0eda6528df21144b0`；`r054-main-port-live-report.json` 2,285,040 B / `4f8c0f0c15f1f2ee15f1c81455fa5ef95b9ac93c795467cba9a467820af10bb0`；`r053-extended-equipment-probe-report.json` 345,638 B / `a5d914825f367b593bdd4fd547706eeb1f3313b7aca0340a3b627268576756d6`；`r046-recovered-equipment-probe-report.json` 201,520 B / `8d5bfdeff42ee89c1fdffdadcc597d5033d6138cc8712dd48bb0b88b0d2b556d`；`combat-feedback-browser-report.json` 34,532 B / `35e01dc4149a3b798463e3bf234ed7167fcdddd1ab80757687ef2b5307bfaeb9`；全量日志 `output/r054-full-node-tests.log` 49,888 B / `de4eb6329a70ad483ce059d9e67da859b9e3826cbbea97400c10d8d8e0ddc128`。严格边界：压力调度仍记录 `droppedSteps=11 / droppedMs=563.6936`，首次进入 Zone 499 同步物化暂停约 `0.41 s`，无头主端口约 `29.94 Hz`；尚无 VFX 激活期间的专门 FPS/帧耗时、低端硬件、移动端实战、WAN 或长时认证。详见 [docs/R054-RUNTIME-PACING-COMBAT-VISIBILITY.md](docs/R054-RUNTIME-PACING-COMBAT-VISIBILITY.md)。
- **E61 历史验证**：当轮定向 11 文件 **126 tests / 126 pass / 0 fail**（`duration_ms=35737.2273`）；全量 Node **521 tests / 520 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=176591.5054`），唯一失败为既有外部 VMDK `zoning-points.test.js:106`（`1887 !== 1909`），不得写成全绿。当轮 Chromium：性能 **12/12**、主线真实 UI 登录 `checks` **16/16**、环境 **13/13**、扩展装备 **16/16**、R046 **12/12**、战斗反馈 `status=passed`（无 `assertions` 数组）。主线真实 UI 登录报告 `r053-main-port-live-report.json` 为 2,498,149 B / SHA-256 `e34d88b4b75160d03559eb1b67c53afbe33d2d4e8af1efa95907f9fbb57f97fb`；全量日志 `output/r053-full-node-tests.log` 为 48,573 B / `05f2957846c7e174393330c805db23185cbf0168df687507f3e8fa4b05a1e7ce`。详见 [docs/R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md](docs/R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md)。
- **E60 历史验证**：全量 Node（`--test-concurrency=2`）为 **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=183249.8345`），唯一失败仍为既有外部 VMDK `zoning-points.test.js:96/106`（`1887 !== 1909`）；本章 14 文件定向重跑 **127/127**（地表/渲染 4 文件 **45/45**，帧节奏/战斗/法术/装备 10 文件 **82/82**）；当时性能 **11/11**、R046 **12/12**、主线、魔法资源与战斗反馈探针通过；E61 已推进至上述 521/520/1 与 5 个恢复模型 `135/189/294/305/307` 的浏览器闭环。详见 [docs/R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](docs/R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。
- **E57 历史验证（地形与资源边界）**：入口 **18/18**，Zone 399 禁止格快照 `encoding=terrain-forbidden-rle-v1`、`2560×1280`、`forbiddenCount=1673855`、`runCount=5733`、`usable=true`，移速均值 `100.17`、首输入 `40.3 ms`、raw gap p95/max `33.5/33.6 ms`、主循环 p95/max `9/9.3 ms`（报告 JSON 18,749 B / `5f5ea375f7513e7a64ecf70750c226259dd017abb0f7be7c1ac49c7f8aa8f56e`，Markdown 1,964 B / `cc1f29e08ee69c0e11560147247855da46710922391ec5ac2e09b1dee238d8d2`）。M9 附件探针 **10/10**（GPU 附件 `2 → 10 → 2 → 10`；JSON 211,417 B / `727063ed02ef44bb40f57bd4632df158bd26f2a7a54569fea5cfb48b6945d8c2`，MD 1,502 B / `e3aabe29b522efce4fd951650f482013936c29fb8ceacd2ff6ced6b8672c853b`）；R-046 恢复装备探针 **10/10**（节锤与圆月盾真实 API/GPU/像素链路；JSON 159,964 B / `867e43e98e440ff5c9353372fa616516ac18f6ad46e7226f180bf3d6cf1367b0`，MD 1,513 B / `fbfa018ed7ce50cd6712191ed852c15ade2a38d678936e692fee819f80426a63`）；`spell-evidence` **6/6**、相关 8 文件组合 **65/65**。本机 `3000` manifest 实测 `parsedItemNifs=248 / unsupportedItemNifs=0`，5 个恢复模型 HTTP 200，`demo_player` 会话已下发 `terrainCollision`。**当轮全量 Node 453 tests / 452 pass / 1 fail / 0 cancelled / 0 skipped**（`--test-concurrency=2`，`duration_ms=241668.7713`），唯一失败为既有外部 VMDK `zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`；并发复核曾出现一次 `character-assets-api.test.js` ECONNRESET，单跑 **3/3** 通过（`duration_ms=6848.1759`），排除产品失败。E58 已推进全量基线至 `479/478/1`。
- **E59 全量基线补充（历史）**：在 E58 的 `479/478/1` 之后，E59（第三十六轮）将统一全量 Node 推进至 **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`--test-concurrency=2`，`duration_ms=158476.7236`），唯一失败仍为既有外部 VMDK `zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`；该结果为 E59 历史基线，E60 为 `512/511/1`，E61 为 `521/520/1`，E62 现行基线为 **535/534/1**。
- **E56 / R-046 历史验证**：`magic-assets-smoke.mjs` 通过 220 NIF / 594 PNG / 621 DDS、`0176_00 → 0176_01`、`0074_00 → 0074_01`，并断言延迟 `600 ms` 爆点等待期保持首帧，错误 0；报告 8,717 B / `41d246cc7d099a205f4fc44e2025f4648ca05845d62f706b4116b457d6239ec4`，截图 444,146 B / `1d423d2aac4e79a36bc6b6d87b1c6f99964bb5ecb327b5074082d3f9ffb6ada5`。附件探针 **10/10**（GPU 附件 `2→10→2→10`；当时报告 209,910 B / `6ddf03c9d307bee5f62dd023ca7f8a591cbb2dc615a43cc389a9d746dab87766`）；入口 **17/17**、首输入 `43.6 ms`、移速均值 `99.9`、移动帧比 `1`、帧间隔 p95/max `33.5/33.6 ms`、主循环 p95/max `6.8/7.7 ms`（17,123 B / `8d67b5957fc4777f7dec5540955d0c6d8c1d2557a51ff22af64e411000ef8e66`）；战斗冒烟自动接近 98.003、普攻 `-16`、火控制 `-20`、三处 VFX `client-grs-magic-png-resources`、错误 0（2,054 B / `84ac5e8654f6d7458626514d10cc6014b63f159f804bcad7fe2075fc34fd5bec`）。审查修复延迟爆点首帧后定向 **13/13**；全量 Node **441 tests / 440 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=124948.4614`），唯一失败为既有外部 VMDK `zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`。
- **E55 历史验证**：重点定向初始 **52/52**、中间 **74/74**、修复后 **80/80**；`skill-effects` Chromium **12/12**；全量 **407 tests / 406 pass / 1 fail**。性能、overlay 与非武器旧边界以 E55 历史记录保留。
- **测试状态**：E53（第三十轮）最终验证已完成：`vegetation-assets + character-stage + environment-assets + world-renderer` 定向 **39/39**；最终全量 Node（`--test-concurrency=4`，`duration_ms=72795.0484`）为 **65 个测试文件、344 tests / 343 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 期望 `1909 B` 而外部 VMDK 描述符已有 `1887 B` 漂移，本轮未主动修改 VMDK。全量期间修正了建筑/植被绘制顺序的三处旧源码契约，最终 `gameplay-teleport-integration` 与 `portal-gates` 通过；植被 Chromium **12/12**、建筑 Chromium **10/10**。E52（第二十九轮）已完成服务端定向 **16/16**、扩展后端回归 **29/29**、`character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**，最终 `client-entry-flow` Chromium **14/14**（脚本 mtime `2026-12-16 14:31:00`、报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`），E52 全量为 **339 tests / 338 pass / 1 fail**；E51 的 **61 个测试文件、327/327** 为前一完整基线，历史专项报告继续按各自身份保留。
- 临时库专项冒烟：Zone 120 的 78 个实体全部真实渲染（`p0001:58 / p0002:16 / p0014:2 / p0019:2`，12 张纹理），Zone 410 玩家真实渲染（`real=1, fallback=0`，3 张纹理），Zone 299 含 10 个 `m1001`、同屏 121 个角色/怪物全部真实渲染（31 张纹理、50 次资源请求 200）。截图位于 `output/playwright/character-zone120-front.png`、`character-zone410-terrain.png`、`character-zone299-m1001-closeup-crop.png`。
- 主线 `3000` 重启后复验（`output/playwright/main-port-fixed-report.json`，`2026-12-16T00:56:28.46Z` 至 `2026-12-16T00:57:48.555Z`，9/9 断言通过；76,061 B / SHA-256 `17F5FBEE8424C205B9A48EE8457E2A5D83C58B12C7719E1048C5BD8F8DC54ED1`）：`demo_player` 的 `星辉旅者` 使用 `p0008-hq`（23 primitive、6 batches、6,252 三角形），在 Zone 120 桌面报告当次为 `76/76` 真实贴图模型、`fallback=0`、`p0008=1`、32 张纹理就绪；390×844 移动端为 `72/72` 真实贴图模型、`fallback=0`、32 张纹理。Zone 299 的 `m1001` 为 10 个且全部真实，全场可见实体 `117/117` 真实、`fallback=0`、72 张纹理 ready；可见实体数随加权刷点与位置裁剪浮动。`/workbench` “原版角色与怪物模型贴图”区展示 95 角色/怪物、106 模型包、95 动画束、4 张 256×256 原版贴图抽样与 95 行索引；桌面与移动端均无控制台错误、失败请求或横向溢出。截图：`main-port-fixed-demo-star.png`、`main-port-fixed-workbench-assets.png`、`main-port-fixed-mob-m1001.png`、`main-port-fixed-mobile-star.png`、`main-port-fixed-mobile-workbench-assets.png`。当前主线 M8 探针（`output/playwright/m8-probe-report.json`）报告当次为 `73/73` 真实模型、73 个动画实体、15 张纹理、`fallback=0`、`animationErrors={}`；实体数随加权刷点与兴趣裁剪动态浮动。
- M5 全流程 E49 历史浏览器闭环（`output/playwright/m5-full-loop-report.json`，`2026-12-16T01:01:09.507Z` 至 `2026-12-16T01:06:12.93Z`，角色 `巡境507`）：16 项断言 **16/16 全部通过**；`productIssues=[]`、`serverErrors=[]`、`error` 为空，桌面/移动端控制台、页面、请求与 HTTP ≥400 均为 0。桌面端 5 次攻击 5 次命中（25/23/26/20/6）击败红尾蜘蛛（`Mob #10586`），奖励 36 XP/80 金/掉落腐烂头装饰带并升至 Lv.3（1→2→3，余 4 XP、历史上的 3 技能点）；学习并施放双手攻击（技能点 3→2、MP 58→51），旅行者盾卸装/重装使护甲 17→16→17、武器伤害 23-30→15-20→23-30，且重连持久化通过。验收脚本采用 `exact-meter-radius-grid-a-star` 隔离选怪（警戒半径 110、score 1249.49、standDistance 95、stanceClearance 160.8、routeClearance 128.5、routeLength 709.9、gridStep 15），该策略不改变游戏运行时 AI。Zone 199 初始为 77/77 真实模型、44 张纹理；199→499→299 切图均在即时快照真实模型就绪：Zone 499 为 3/3 真实模型、11 张纹理、`loading=0`、`fallback=0`；Zone 299 为 58/58 真实模型、62 张纹理、`loading=0`、`fallback=0`；重连 Zone 299 为 59/59 真实模型、63 张纹理且坐标差 0，保留 3 已学技能与 6 件装备；移动端 Zone 299 为 59/59 真实模型、63 张纹理、`fallback=0`，390×844 无横向溢出、地图抽屉 17 节点可达、触控选中水蜥蜴。该历史报告 JSON 457,601 B / SHA-256 `83B1A8CCC554A3913EF4684397B186741ED9A17ADAEBCD23DDF3BF0CD916613A`，MD 2,257 B / SHA-256 `1105749F7C8EB814A24F8D39473C5ED532672DCAB141F175BCBCB483628B7FF0`；19 张截图见报告 `artifacts`。E60 历史口径下，`client-entry-flow` 18/18（均速 `99.85`、首输入 `43.6 ms`、raw gap p95/max `33.6/33.9 ms`、丢帧 `0`）为 E59 历史基线、当轮未重跑；E62 现行性能、移动、主线、装备与战斗 VFX 证据分别以 `runtime-performance` **12/12**、`r054-main-port-live` **18/18**、`r053-extended-equipment-probe` **16/16**、`combat-feedback` 为准，E61/E60 报告仅作历史基线。
- 工作台证据归档新拓扑 Chromium 验收（`output/playwright/workbench-npc-archive-report.json`，**12/12 断言通过**）：桌面 1440 与移动端 390×844 覆盖 NPCSay 21 组/269 条、541 个带职责实体、`QuesterID 1–10`、Merchant 21 的 24 项真实货架、17 区巡逻统计、17 节点/18 边/36 门传送网、三村到 599 的 1/2/3 跳路线、票券/组合区证据与全部 49 项 Zone 档案（17 活跃可玩/29 旧版拆分并入/1 仅服务端市场/2 客户端名称占位），无横向溢出、控制台/网络或服务端错误。报告 JSON 130,651 B / SHA-256 `293205da495da1383d5784a2a6dda542d30d5ce4be88bb3c908845467709a7fa`，MD 1,943 B / SHA-256 `9ef40c5e1a2d353e7529af89acce2ba04fa6b1450d9bffbc70b5881421dfc72d`；截图 `workbench-npc-archive-*` 与 `workbench-zone-archive-*`。
- M6 游戏主流程正式 Chromium 验收（`output/playwright/m6-npc-shop-quest-report.json`，**11/11 断言通过、0 产品问题**）：桌面完成三村选择、Zone 199 真实 NPC 台词/24 项货架、接取任务、3 只真实怪击杀推进、领取 120 金/80 经验、购买 2 件口袋扣 140 金、卖出 1 件 +17 金、任务抽屉与重连持久化；移动端 390×844 完成 NPC 弹层、任务抽屉、底部内容滚动与无横向溢出。桌面与移动端控制台、页面、网络、HTTP 与服务端错误均为 0；截图见 `m6-desktop-*.png`、`m6-mobile-*.png`，细节与边界见 [docs/M6-NPC-SHOPS-QUESTS.md](docs/M6-NPC-SHOPS-QUESTS.md)。
- 三国新手村逐村新拓扑 Chromium 复跑验收（`output/playwright/tri-village-report.json`，**7/7 断言通过**）：图本萨、维奥瓦、兰蒂分别经建角界面进入 Zone 199/299/399，精确落在 `CreateLocID 1/3/5` 投影出生坐标（`(1038,13035.6015625)`、`(18611.5,8133.400390625)`、`(3830,1375)`），出生偏差 `0.002 / 0.000 / 0.000`；当次场景分别渲染 77/77、59/59、77/77 真实贴图模型（44/62/57 张纹理，`fallback=0`）。地图抽屉三村邻居、`199→599`（1 跳）、`299→199→599`（2 跳）、`399→299→199→599`（3 跳）、票券与组合区证据断言全部通过。报告 JSON 86,246 B / SHA-256 `61BBEFC51D480D1E784AA886761C07DAFED1A5014B6C4ADB0E623FE7D07C0E03`，MD 1,362 B / SHA-256 `1A3F9C4E7DCE987BAED88E8386A993FC82AB50FDC9D7D23742D977EA7DF1579B`；截图 `tri-village-*-zone*.png`。
- 三村陈设正式 Chromium 验收（`output/playwright/village-props-report.json`，`status: passed`，**11/11 断言通过**）：Zone 199/299/399 分别渲染 9/9、8/8、8/8 个实例（8/7/7 个模型、17/21/15 张资产纹理绑定，共享 14 个资产），实体门 6/6、6/6、5/5，`fallback=0`；14 个模型 `hasGpu=true`、网格/PNG 全 200；Zone 199 拦截 8 个模型 JSON 为 404 时 9/9 实例记录 `VILLAGE_PROP_MESH_NOT_FOUND` 并安全跳过；WebGL 上下文丢失后 1307 ms 重建且无额外 GPU 请求；正常/降级 720×450 差分 `144,278/324,000=44.53%`（阈值 12）、`107,350/324,000=33.13%`（阈值 28），平均通道差 28.00；390×844 移动端渲染 9/9 实例且无异常。报告 JSON 117,143 B / `c984a1e6694db1583863c175614aca741527d65ef7904fbf2dd0606a933a99a1`，MD 2,041 B / `a8f19a960485a2127c6a4a4631ed3c65ec7ff691ba0f61ff87229800d877f3b2`；截图 `village-props-zone199.png`、`village-props-zone299.png`、`village-props-zone399.png`、`village-props-zone199-fallback.png`、`village-props-mobile-zone199.png`。落点仍为 `web-replica-temporary`、`ObjectSpawn` join 未闭合、无碰撞/阻挡。
- M7 Mob 主动 AI Chromium 验收（E49 复跑，`output/playwright/m7-mob-ai-report.json`，**9/9 断言通过**）：真实 Zone 199 路径怪 #10565 主动攻击玩家造成 6 伤害（测试 HP `16 → 10`）、追击移动目标、击杀玩家并触发死亡遮罩与输入锁，3 秒后自动在安全点满资源复活、仇恨清空且无死亡后位移。测试为缩短时长将角色 HP 调为 16、`mobRandom` 固定 0.5，报告中已明确记录；四张截图覆盖受击、追击、死亡与复活。报告 JSON 89,167 B / SHA-256 `921a480b1e11716e9fb31a58ea733211e3012e7cfdfbc547d6e113d243ca2925`，MD 981 B / SHA-256 `a7150fa5a341f5838d64eb99058427bd2478377eafab8dde408eb9e5b25c1fae`；详见 [docs/M7-MOB-AI.md](docs/M7-MOB-AI.md)。
- M8 骨骼动画 Chromium 验收（`output/playwright/m8-animation-report.json`，**9/9 断言通过**）：Zone 199 最终场景 86/86 真实模型、86 个动画实体、`fallback=0`、`animationErrors={}`，覆盖待机/移动/普通攻击/施法/受击/死亡；隐藏真实角色绘制前后模型区域变化 **261,373 / 360,000 像素（72.6%）**，跳过 1,830 次角色绘制。工作台动画归档与三国出生专项 `output/playwright/workbench-m8-report.json` 为 **6/6 断言通过**。详见 [docs/M8-SKINNING-ANIMATION.md](docs/M8-SKINNING-ANIMATION.md)。
- 装备外观 M9 Chromium 验收（`output/playwright/m9-appearance-probe-report.json`，`status: passed`）：真实角色卸下胸甲/腿甲/鞋后 150×340 区域出现 5,730 像素变化，橙色护甲像素 `1,387 → 62`，复装后回到 `1,397`；动画控制组为 3,329 像素。场景 75/75 真实模型、`fallback=0`、`animationErrors={}`，装备贴图 `0014.png` 返回 200，控制台/页面/网络错误为 0。详见 [docs/M9-EQUIPMENT-APPEARANCE.md](docs/M9-EQUIPMENT-APPEARANCE.md)。
- 工作台装备外观归档 Chromium 历史验收（`output/playwright/workbench-appearance-report.json`，E56 报告 **6/6 断言通过**）：报告当时展示 248 NIF/112 PNG、243 可解析/5 原样保留、4 张 DDS 派生、缺失 `121/126`、32→22 槽、26 项预设、3 组主动武器、3 套颜色表、73 条/19 块与 `runtimeApplied=false`、5 条已接入链路、6 项 `unresolved`、4 张真实贴图预览、4 个 NIF 样本与 360 行索引。E57 后 `/api/appearance-assets/manifest` 实测已为 **248/248 可解析、0 unsupported**；`protocol.webIntegration` 当前仍返回 `connected=5 / unresolved=6`，但旧 Chromium 报告的“243/5”数字需下次工作台 UI 复跑刷新。工作台 M8 6/6 保持通过，NPC 归档新拓扑为 12/12。
- M9 动态染色 Chromium 像素探针（`output/playwright/m9-dynamic-color-probe-report.json`，**7/7 断言通过**）：使用 `:memory:` SQLite 与独立账号在 Zone 499 安全点 `(12500, 9500)` 装备 `1214 赤炎披风`，默认颜色索引 4 `#ff9399` 改为实例索引 5 `#6868d3`；160×340 裁剪区出现粉红像素 `31,822`、蓝紫像素 `23,876`、同位粉转蓝紫 `23,664`，变化 `32,261` 像素（`59.3033%`），平均绝对通道差 `29.306317`、最大通道差 `221`。两态均 `total=3/real=3/fallback=0/animated=3`、`dynamicColorActors=1`、`dynamicColorGroups=1`，并包含默认挂接 `attachmentActors=1`、`attachmentMeshes=2`；`0004.png`/`0088.png` 均 200，控制台/页面/请求/响应/服务端错误均为 0。该探针验证 `gpu-multiply-approximation` 已进入真实 Chromium 像素链路，不等于原版精确混合；截图见 `m9-dynamic-color-pink.png`、`m9-dynamic-color-blue.png`，详见 [docs/M9-EQUIPMENT-APPEARANCE.md](docs/M9-EQUIPMENT-APPEARANCE.md)。
- M9 武器与盾牌骨架挂接 Chromium 探针（`output/playwright/m9-weapon-attachment-probe-report.json`，**10/10 断言通过**）：使用 `:memory:` SQLite 与独立账号在 Zone 499 安全点 `(12500, 9500)` 默认装备 `1206 旅行者短剑`（model 116 / texture 105）与 `1249 旅行者盾`（model 249 / texture 36）；短剑挂到 `Dummy_weapon_r`、盾牌挂到 `Dummy_shield`，持械态 `attachmentActors=1`、`attachmentMeshes=2`、`attachmentBones={"Dummy_shield":1,"Dummy_weapon_r":1}`，卸下后均为 0。250×160 裁剪区变化 `7,110` 像素（`17.775%`）、强变化 `2,341`、平均绝对通道差 `8.074175`、最大通道差 `218`；网格与纹理请求均 200，错误 0。挂点和局部轴向仍标 `web-replica-temporary` / `B-inferred`，详见 [docs/M9-EQUIPMENT-APPEARANCE.md](docs/M9-EQUIPMENT-APPEARANCE.md)。
- 3D 实体传送门新拓扑 Chromium 历史复跑验收（`output/playwright/portal-gates-report.json` **7/7**、`portal-models-report.json` **9/9**）：Zone 199 出生点原版 Portal 10101 对应 `/` 交互门，135 格提示与 `F`/按钮往返 Zone 120 通过，返回旧版大厅后地图选择同步为肯塔城堡；该“大厅地图选择”读数属于 E49 旧界面历史，E52 后 `/` 主入口已改为统一角色名册与 3D 舞台，不再提供大厅地图选择器。Zone 199 的 6/6 门（1 个 `es_portal` + 5 个 `ge_portal`）、Zone 120 返回门 1/1 `es_portal`、Zone 499 的 4/4 `ge_portal` 均为真实静态模型。显式拦截模型 JSON 返回 404 时，Zone 499 的 4 个门回退程序化门并记录 `PORTAL_MODEL_NOT_FOUND`；4 张原版 PNG 与 2 个模型 JSON 白名单响应 200，透明混合批次执行。报告 JSON/MD：`portal-gates` 497,201 B / SHA-256 `DAD5CC42648D48DA7D8FF3CD2A38E7A8B6BFCA162097A0D7E6378F01ADA4AD83`、614 B / `F0C5C9AFF1C974D4CBDAF40A65988D8AA5ECCAC48108057136D3FEB830F8AE6F`；`portal-models` 11,856 B / `9d47731d29037c2dea7ffc3ff01c306345b62f771486309c6fb07501abb4153a`、979 B / `03405dd19841be1ff49884f1d7a1f152cec3f01b29594f9baa376d053984a6ab`。该证据只证明静态模型、贴图、交互与回退，不代表 UV/动画控制器、精确碰撞或 `do_event_teleport` 已恢复。
- 技能效果证据分类 Chromium 冒烟（`output/playwright/skill-effects-report.json`，**12/12 断言通过**；JSON 18,934 B / SHA-256 `30add6a94b50d401e870e9f22fb3fd8d2d3314fb8e81b58b55bba0f228a7cbec`，MD 1,064 B / `d67d271930045fc85e10687ebaf7294d4dfc2e1f3db5a5914a639b2eb83d60cb`）：独立 `:memory:` SQLite 中 Lv.20 骑士保留主动技能 19“单手攻击”的“施放”按钮与快捷栏，学习被动技能 7“剑技巧”后技能点 `2 → 1`、学习记录持久化、战斗属性与 HP/MP/SP 不变、已学列表无“施放”按钮、快捷栏过滤 7；工作台技能标签同时验证主动 19、被动 7、系谱 57/61、未确认 62 与系统专用 79 的运行时分类与证据说明，浏览器/服务端错误均为 0。截图见 `skill-effects-game-drawer.png`、`skill-effects-workbench.png`。

## 目录

```text
gayax-web/
  imports/
    gayax-client/              GRS 解包后的原客户端资源
    gayax-server/              原服务端文本、成长表、MySQL 表与 zoned 地形
    gayax-content.json         规范化内容目录
    gayax-terrain.json         真实地形元数据、校验值和派生预览
    gayax-client-terrain.json  原客户端区块统计、来源和高度派生预览
    gayax-client-map.json      原客户端底图、DDS 与 TOB 解码元数据
    gayax-character-init.json  原版建角选项、公式、默认物品/技能/法术书/快捷栏与阵营
    gayax-character-assets.json  角色/怪物模型包索引、纹理、证据与限制
    gayax-character-assets/   106 个模型包、158 张 PNG 与 106 NIF/163 DDS 原档
    gayax-appearance-assets.json  E40 与全部 Item 外观引用闭包索引
    gayax-appearance-assets/  248 个 Item NIF 与 112 张装备 PNG
    gayax-spell-evidence.json / gayax-spell-evidence.manifest.json  art.dat 与 spellsound.txt 技能证据最小切片
    gayax-spell-evidence/source/{art.dat,spellsound.txt}  原样归档与解码文本
    gayax-combat-art.json / gayax-combat-art.manifest.json  3,889 条 Art、152/153 visual ID、54 WAV 与阶段计划归档
    gayax-combat-art/source/{Art.frm,Art.MYD,sound/*.wav}  原表与 54 个 RIFF/WAVE 闭包
    gayax-magic-assets.json / gayax-magic-assets.manifest.json  220 魔法 NIF、594 PNG、621 DDS 与 B-inferred 映射清单
    gayax-magic-assets/       魔法 NIF/PNG/DDS 原档闭包（220/594/621）
    gayax-lookcode-presets.json  lookcode.txt 73 条/19 块的候选基础外观归档
    gayax-tobjects.json / gayax-tobjects/  TObjects 28 GRS 全量归档（5,029 条目）
    gayax-environment.json / gayax-environment-assets/  E61/E62 统一环境归档（626 资产、1,269 纹理、706,168 三角）
    gayax-portal-assets.manifest.json / gayax-portal-assets/  es_portal/ge_portal 静态模型与 PNG
    gayax-village-props.manifest.json / gayax-village-props/  三村 14 个临时陈设资产与 35 张 PNG
  public/                      3D WebGL2 游戏、角色 3D 舞台、数据工作台与共享格式/相机模块
  scripts/
    grs.js                     GRS 索引与密钥流解码
    import-gayax-character-init.js  原版建角数据与公式导入、字节级确定归档
    import-gayax-character-assets.js  NIF/PNG/DDS 归档、静态模型包与清单生成
    import-gayax-appearance-assets.js  Item NIF/PNG/DDS 外观资源闭包与清单生成
    import-gayax-spell-evidence.js   art.dat / spellsound.txt 技能证据归档与边界清单
    import-gayax-combat-art.js  Art 表/WAV 归档、默认映射与阶段计划导入
    import-gayax-magic.js      三包魔法 GRS 归档、按需 NIF 解析、纹理闭包与确定性清单
    combat-feedback-smoke.mjs  真实战斗事件、Art 阶段 PNG/WAV、延迟跳字与减弱动效验收
    magic-assets-smoke.mjs     魔法清单、PNG 解码、VFX CSS 与清理 Chromium 验收
    r053-extended-equipment-probe.mjs  E61/E62 294/305/307 真实 API/SQLite/GPU/像素闭环探针
    import-gayax-lookcode-presets.js  lookcode.txt 块归档与确定性清单
    import-gayax-tobjects.js  TObjects 28 GRS 全量归档与条目清单
    import-gayax-environment.js  TOB/GOB 建筑与 trees/grass 经典植被统一网格/PNG 导入
    environment-render-smoke.mjs  三村真实建筑 Chromium 验收
    vegetation-render-smoke.mjs  三区经典植被 Chromium 验收
    import-gayax-portal-assets.js  es_portal/ge_portal 静态网格与 PNG 导入
    import-gayax-village-props.js  三村陈设资产与临时布局生成
    import-gayax-patrol-nodes.js  只读 VMDK 提取 PatrolNode、哈希校验与刷点对账
    import-gayax-client-map.js 底图、DDS 与 39 个 TOB 两层解码及清单
    import-gayax-client-terrain.js  客户端 Zone 字段、grass 图集与样例导入
    legacy-mysql.js            MySQL 5.0 FRM/MYD 只读解析
    gayax-mysql-normalizer.js  MySQL 行到游戏定义的规范化
    import-gayax-client.js     客户端资源导入
    import-gayax-content.js    统一内容导入与清单
    import-gayax-terrain.js    height/tinfo 校验、导入与预览生成
  src/
    nif-format.js             NetImmerse 4.2.1 NIF 解析与几何/材质/Alpha 提取
    character-assets.js       角色资源清单、模型与白名单贴图接口
    appearance.js             32 槽/22 视槽 lookcode、primitive 预设与颜色表解析
    appearance-assets.js      装备外观清单、NIF 与 PNG 白名单读取
    spell-evidence-format.js  art.dat 固定槽、描述字段、未知区哈希与 spellsound.txt 解析
    combat-art.js             Art 选择/校验、100 ms tick 证据与 Web 阶段计划
    combat-art-assets.js      Art 清单摘要与 WAV 白名单读取
    magic-assets.js           魔法清单、原版 PNG 白名单读取与压缩摘要
    magic-visual-map.js       B-inferred 技能主题候选帧映射与证据边界
    character-appearance.js   从真实在线装备派生角色外观与未决诊断
    lookcode-presets.js       种族/性别基础与职业覆盖的 B 级候选合成和来源追踪
    environment-layout.js     TOB/GOB 布局、坐标换算与建筑分组
    vegetation-layout.js      trees/grass/table 解析、type7 ftol 转换与六区植被布局
    environment-mesh.js       NIF 转建筑/植被 WebGL 网格与材质色几何
    environment-assets.js     统一环境归档、布局、网格与 PNG 白名单读取
    portal-assets.js          es_portal/ge_portal 静态模型与 PNG 白名单读取
    village-prop-{catalog,mesh,assets,placement}.js  三村陈设资产、网格、白名单与临时落点
    character-init.js         原版建角选项、公式、默认配置与初始化服务
    game-data.js               真实内容访问层
    worlds.js                  由真实 ZoneData 构建的权威世界
    terrain.js                 原始地形按需加载、禁止格和高程查询
    terrain-format.js          zoned 地形布局与坐标换算
    client-terrain.js          客户端地形资源公开接口
    client-map.js              客户端底图/TOB 元数据与白名单资源接口
    client-map-format.js       TOB 记录、#ENV、PNG/DDS 头部解析
    client-terrain-format.js   客户端区块拼合、位域、层、grass 与辅助高度规则
    client-world-alignment.js  客户端/服务端网格、20 倍坐标、高度与 t 掩码对照
    db.js                      账号、票据、角色、技能、战斗奖励事务、聊天与库存持久化
    realtime.js                WebSocket 世界 tick、战斗/技能/传送与快照
    mob-runtime.js             加权/LinkMob 刷点、重生状态机与空间桶
    mob-ai.js                  PatrolNode/游荡、索敌、追击、脱战与临时安全区规则
    mob-ai-exact.js            E39 精确 Mob AI 规则、证据与运行时兼容纯函数
    patrol-nodes.js            PatrolNode 查询与摘要
    travel-network.js          三国新手村投影、17 节点/18 边 ZoningPoint 传送网、票券元数据与邻接校验
    gameplay-engine.js         原版字段适配、装备/技能校验与集中临时战斗/成长规则
    npc-gameplay.js            NPCSay、Goods 货架、临时价格与任务沙盒规则
    reference.js               七系统资料检索与聚合概览
    server.js                  HTTP API、静态文件与实时入口
  test/                        自动化验收
  docs/                        架构与轮次验收
    analysis/                  地图怪物、角色成长、技能装备与装备外观协议四份深度审计
    SYSTEMS-REFERENCE.md       七系统资料总表与未知边界
    M10-LOGIN-LOBBY-CREATION.md  真实登录、统一角色名册、3D 舞台与三国起点合同
    M5-MAPS-COMBAT-LOOP.md     三国出生、17 图传送、战斗/技能/装备/掉落/升级闭环与边界
    M6-NPC-SHOPS-QUESTS.md     真实 NPC 对话、商店交易、临时任务与证据边界
    M7-MOB-AI.md               PatrolNode 真实巡逻、hybrid Mob AI 精确兼容接入、受击/死亡/复活与边界
    M9-EQUIPMENT-APPEARANCE.md 装备外观资源闭包、32 槽同步与轮廓/贴图切换
    R054-RUNTIME-PACING-COMBAT-VISIBILITY.md  E62 运行时清单、入口构图、可读 VFX、装备运行态与 Mob 仇恨
    R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md  E61 预测时钟、Art 精确反馈、环境粒子与扩展装备闭环
    R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md  E60 帧节奏、lg 地表光照、战斗反馈与装备控制器闭环
    R051-ART-RUNTIME-WORLD-FIDELITY.md  E59 原版环境保真与 Art 技能反馈闭环
    R050-RUNTIME-PACING-SKILL-FEEDBACK-EQUIPMENT.md  E58 帧节奏、Art 技能反馈与装备渲染修复
    R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md  E57 地形禁止格预测、控制器装备恢复与技能证据归档
    MAGIC-ASSETS-R045.md       R-045 原版魔法资源归档、候选帧接入、浏览器验收与未闭合边界
    M4-3D-CLIENT-CHARACTER-ASSETS.md  原版角色/怪物 NIF、贴图、WebGL2 接入与边界
    CLIENT-MAP-ASSETS.md       原版底图与 TOB 物件记录格式、接入和边界
    ENVIRONMENT-LAYOUT.md      TOB/GOB 建筑与经典植被统一归档、渲染接线与验收边界
    TOBJECTS-ARCHIVE.md        TObjects 28 GRS 全量归档、门户模型与装备 join 未决边界
    VILLAGE-PROPS.md           三村 14 个陈设资产、25 个临时实例与 WebGL 11/11 验收边界
```

- **E62 当前验证**：全量 Node **535 tests / 534 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=121752.4322`），唯一失败为既有外部 VMDK `zoning-points.test.js:106`（`1887 !== 1909`），不得写成全绿。Chromium：性能 **12/12**（静置 `98.37 FPS`，移动均速 `99.41`、逐帧 P05/P50/P95/max=`95.22/100/100/101.52`、`skippedFrameCount=0`、首输入约 `7.9 ms`、Long Task `0`）、主线真实 UI `checks` **18/18**（目标剩 `2/100 HP`，未完成击杀）、环境 **13/13**、扩展装备 `294/305/307` **16/16**、R046 **12/12**、战斗反馈 `status=passed`（无 `assertions` 数组）。报告身份：`runtime-performance-report.json` 125,643 B / `38bc31ba00b9dbd2bfcf913acc157c6a8c12439a92089a797f436146f7af52b8`；`environment-render-report.json` 1,571,439 B / `56d7692b8be002728289533471078313e4475ed20d2c58b0eda6528df21144b0`；`r054-main-port-live-report.json` 2,285,040 B / `4f8c0f0c15f1f2ee15f1c81455fa5ef95b9ac93c795467cba9a467820af10bb0`；`r053-extended-equipment-probe-report.json` 345,638 B / `a5d914825f367b593bdd4fd547706eeb1f3313b7aca0340a3b627268576756d6`；`r046-recovered-equipment-probe-report.json` 201,520 B / `8d5bfdeff42ee89c1fdffdadcc597d5033d6138cc8712dd48bb0b88b0d2b556d`；`combat-feedback-browser-report.json` 34,532 B / `35e01dc4149a3b798463e3bf234ed7167fcdddd1ab80757687ef2b5307bfaeb9`；`imports/gayax-environment.json` 61,314,468 B / `8cded1b62aab346557ee1cd6fb2e32cd7c4106524a4e4cfd0637444de8849982`；全量日志 `output/r054-full-node-tests.log` 49,888 B / `de4eb6329a70ad483ce059d9e67da859b9e3826cbbea97400c10d8d8e0ddc128`。严格边界：压力调度仍记录 `droppedSteps=11 / droppedMs=563.6936`，首次进入 Zone 499 同步物化暂停约 `0.41 s`，无头主端口约 `29.94 Hz`；尚无 VFX 激活期间的专门 FPS/帧耗时、低端硬件、移动端实战、WAN 或长时认证；全量外部 VMDK 失败不得写成全绿。
- **E61 历史验证**：当轮全量 Node **521 tests / 520 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=176591.5054`），唯一失败为既有外部 VMDK `zoning-points.test.js:106`（`1887 !== 1909`）；当轮定向 11 文件 **126/126**（`duration_ms=35737.2273`）。当轮 Chromium：性能 **12/12**（静置 `104.16 FPS`，移动 `116.96 FPS`、均速 `100.21`、丢帧 `0`、首输入 `11 ms`、Long Task `0`）、主线真实 UI 登录 `checks` **16/16**、环境 **13/13**、扩展装备 `294/305/307` **16/16**、R046 **12/12**、战斗反馈 `status=passed`（无 `assertions` 数组）。报告身份：`runtime-performance-report.json` 86,332 B / `df334bfcebd2a3ddc83ce5fe38b1733251a5ccfec95c3825c1ab9eb2cdcd9202`；`environment-render-report.json` 1,599,164 B / `816fa73304e12788ad7b6b88e8d5a3528717d53cde57112c6d7d95ce2b811933`；`r053-main-port-live-report.json` 2,498,149 B / `e34d88b4b75160d03559eb1b67c53afbe33d2d4e8af1efa95907f9fbb57f97fb`；`r053-extended-equipment-probe-report.json` 340,216 B / `a735a735cdeee6e6d5fec4dcc8e649f85c7a6c48b249b169ebc8ecefcd87f020`；`r046-recovered-equipment-probe-report.json` 198,339 B / `68116c4cfeb48415def9970d597240e675562ed0b1567031ad3cc3a01b5d95c2`；`combat-feedback-browser-report.json` 31,836 B / `52f032ec6191f5c298bf8f22ac5e0b85ba3ad9ca6dc5cd7f2b277c86db3c08cf`。上述数字与“`mob-runtime.js` 未接入”口径均仅作历史基线。
- **E60 历史验证**：全量 Node（`--test-concurrency=2`）为 **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=183249.8345`），唯一失败仍为既有外部 VMDK `zoning-points.test.js:96/106`（`1887 !== 1909`）；本章 14 文件定向重跑 **127/127**：地表/渲染 4 文件 `client-detail-runtime + client-detail + content-api + world-renderer` **45/45**，帧节奏/战斗/法术/装备 10 文件 `frame-pacing + combat-art + combat-feedback + magic-assets + skill-ui + nif-controller-runtime + appearance-assets + appearance-assets-api + weapon-attachments + world-render-performance` **82/82**。Chromium：性能 **11/11**（硬件 GPU 静置 `107.54 FPS`、移动 `116.22 FPS`、均速 `100.23`、丢帧 `0`、首输入 `8.4 ms`、Long Task `0`）、装备恢复 **12/12**（浏览器实装 `135/189` 并请求 3 张原生贴图；节锤 `19,271/7,449`、圆月盾 `4,268/2,806`、卸下对 baseline `0/0`；`294/305/307` 当时仅网格包/单测）、战斗反馈 `passed`（无 `assertions` 数组；普攻 `-16`、Art 31 `-20` / `2500 ms` / 三阶段帧与 WAV）、魔法资源 `passed`（候选帧预热 `41/41`）、主线登录 `passed`（`Lv.100`、模型与附件 ready、诊断为空）。环境 **13/13**、植被/散布 **19/19**、入口 **18/18**、装备近景 **8/8** 当时未重跑，仅作既有基线。报告身份：`runtime-performance-report.json` 80,102 B / `44e5b3816abb4f2e3a6375eabf9dcdfbe53a03074818b4f4d1bf25004710d633`；`r046-recovered-equipment-probe-report.json` 195,384 B / `15093fb475cb889dc4ff53c730e3328cf6e17a2e23ff39afd0087f649429dc91`（MD 正文残留旧 `9 ms` 文案）；`combat-feedback-browser-report.json` 31,870 B / `0e9837bd20c806062bf827558bc8ce5228593688bc15638c212bb4a05288eb24`；`magic-assets-browser-report.json` 12,077 B / `4c3a8a8168b9f1453880152a95180aed60c5a2d6af2271c7212c7636ff9c36fd`；`r052-main-port-live-report.json` 19,864 B / `fc5f735b020910582591c8eb62acfa62bd24f78dd222908b6f92767ef21847d8`；`r052-live-123123.png` 1,111,727 B / `68800a871b8d0ef61a095a07766558797ff081d9c3ad243942407c1b7e034f97`。这些读数与 E60 的“294/305/307 浏览器未实装”口径均按历史阅读。

## 数据与实现边界

- 原始客户端/服务端资源只读使用；提取产物位于 `imports/`。
- `base.dat` 仅作为外观/模型记录索引导入，未把其字段猜作战斗数值。
- `ZoneData` 边界被用作 Zone 本地权威坐标域；客户端 `zones.txt` 的尺寸仍保存在 `original.clientSize` 与 `original.grid`。
- 地形碰撞使用 `zoned` 的 `tinfo & 0x80`；角色边界与真实 terrain/tinfo 已接入，物件实体碰撞仍保留待办；建筑/植被目前 `collisionApplied=false`，不把未知 TOB/GOB flags 猜成碰撞体。
- 概率、枚举与字段名按原表保存；原版战斗/命中/伤害/掉落/技能效果公式尚未恢复，当前补全规则集中放在 `GAMEPLAY_RULES` 并标记 `web-replica-temporary`，与真实字段严格分层。
- 技能运行时分类遵循原表证据并区分 `A`、`B-inferred` 与 `web-replica-temporary`：23 个主动技能使用显式临时效果映射；13 个被动仅保存学习记录，`attributeEffectStatus = unresolved-not-applied`；3 个系谱、技能 62 与系统专用 79/80 不支持默认伤害回退。`getSkillRuntimeState()`、`/api/skills`、`/api/skills/:id`、`skill.learned` 与 `player.updated.learnableSkills` 均携带同一分类，前后端一致执行“不可施放则不发包、不结算”。
- 17 图传送网络由原 `ZoningPoint` 110 行归档恢复 17 条双向边，并由组合区成员映射补充 `499↔410`，共 18 条无向边、36 个隐藏有向触发方向，`webDerivedEdges=0`。34 个直接方向按原版 `triggerBox` 与 `delta` 自动换图；`499↔410` 是组合区成员边界近似；`199↔599` 票券已归档但 Web 当前临时放行且不扣除。运行世界不生成可见临时门，Portal 动画/碰撞/`do_event_teleport` 事件链仍未恢复。`CreateLocID` 1/3/5 投影到 Zone 199/299/399，旧 Zone 101/201/301 尚未独立运行；49 条客户端档案中仅 17 条活跃可玩。
- Mob AI 的原表字段、`PatrolNode` 路径坐标/等待时间与路径优先行为来自证据；E49 已把 MET 精确范围缩放、10 点初始仇恨、每 60 次 `stepAi` 仇恨衰减、LinkMob 固定 8 槽受击求援与仇恨/状态清理接入运行时，六态编排仍标 `MOB_AI_SOURCE = "web-replica-temporary"`（hybrid AI）。E62 在运行态接入总/实际伤害仇恨增量、`recordHostileAction`、`findMaxHateTarget`、`computeHateHvModStatus/Final`、目标失效重选、无合法候选单次 `evade` 与 `spawn+0xb50` 推导（`fixed/statue` 减 `10000`）；`attributeByte=0`、目标状态标志 `0`、攻击者加成 `0` 仍为兼容默认，`NPCSample+0x10` 系数未导入，衰减主公式仍为 double。`checkNpcAggro2` 运行时映射、普通求援事件队列、wimpy/flee、MET 施法概率与 16 Art 槽位、原版 8 槽顺序、完整 `heartbeat`、怪物技能、动态阻挡与地形落点修正仍未闭合；安全区、脱战回巢、死亡锁、3 秒复活与 2.5 秒保护继续属于 `web-replica-temporary`。
- NPC 台词、NPC 身份、Goods 货架与 `Item.cost` 来自真实原表，但 `Merchant` 数据行、`Item + 0x3c` 折扣映射与 `NewQuest/NewQuestStep` 数据缺失；因此当前商店成交价和“边陲试炼”任务仅用于验证闭环，统一标为 `web-replica-temporary`，不代表完整原版经济或任务链。
- 原版 NIF/PNG、核心 KF 动画、蒙皮与 WebGL2 调色板已接入；模型边界仍是 7 类核心动作之外的浏览器动作选择与 TBC 插值近似。玩家按装备切换真实 primitive 轮廓、装备 PNG、武器/盾牌与 8 个非武器 `Dummy_*` 挂接；非零颜色索引进入片元着色器做乘法近似；248/248 装备 NIF 可解析，保证穿戴的人形怪与 3D 舞台同步附件。E60/E61/E62 已接入 5 个恢复模型的 Path/UV/Alpha/Billboard 控制器运行时模块与网格包求值，导出 14 张原生纹理，并通过真实 API、`:memory:` SQLite、GPU/骨骼与 Chromium 像素闭环覆盖 `135/189/294/305/307`（E62 扩展探针 **16/16**、R046 **12/12**）；E62 主线只确认 `attachmentMeshes=4 / weaponAttachmentActors=3 / selfAttachmentMeshes=2`、加载/错误 0，无自动像素差断言。其余非 primitive 骨架、`weapon_ammo`、Path bank/roll、Billboard 非 `0/1` 全向近似、内嵌 `NiPixelData`、条件槽与精确轴向/尺度、原版精确颜色混合与索引 0 清除语义尚未实现。
- 原版环境/植被当前沿用 E61 归档：**626 资产 / 1,269 纹理 / 11,270 子网格 / 1,039,923 顶点 / 706,168 三角**，失败资产 `0`、失败散布实例 `0`，全部 `6126/6126` 可绘制；28 个资产、81 个粒子子网格恢复，`object-ge-smoke` 含 29 个活跃粒子、348 顶点、174 三角。`NiRotatingParticles / NiRotatingParticlesData` 四元数已按 `w,x,y,z → [x,y,z,w]` 修复，但当前仅为活跃粒子初始姿态的三平面静态透明卡片，不是动态粒子系统；无重力、GrowFade、逐帧旋转/寿命/发射/排序，也未严格全量验证全部半透明候选绘制。6,136 条散布旋转全解码，`type6` 10 条为 portal/fire 诊断且不生成可见门，`type10` 636 条为颜色/效果实体；`type7` 回退是反汇编证实的原路径。当前仍不能宣称完整原版场景碰撞、动态粒子、阴影、`SPT/SpeedTree`、268 DDS 映射或六区全景 1:1 已完成。
- E40/M9/E56/E57 已导入 248 NIF/112 PNG 并同步 32 槽 lookcode、22 槽可见组、装备纹理与钥匙槽 `5/6/7/9/10/16/17` 的 8 个非武器挂点；`TObjects` 装备 join、`weapon_ammo`、`0x83` payload、外部 framing、精确轴向/尺度与部分条件槽仍待确认；`lookcode.txt` 73 条/19 块仅完成 B 级候选合成（`runtimeApplied: false`），基础服装仍为 `web-replica-temporary`。不能表述为完整原版换装或原版二进制封包兼容。
- E57 最小切片只归档 `art.dat` 固定槽记录与 `spellsound.txt` 的 `effectSourceId → WAV` 映射；E58 已通过 `Art.{frm,MYD}` 与 `set_default_spellbook` / `set_default_shortcut` 补齐默认 Art 映射、显式 Art 校验与 `visualID → 四位 PNG stem`（152/153）；E60 接入公共槽 `3001`、六职业第二槽与抄写/升阶/end Art 重建，并完成跳字头顶定位、视口避让及缩小动态/闪避/暴击/移动端验收。E61 按服务端 `500 ms` heartbeat 脉冲窗口解释 `visualstart` 延迟与 `visualend` 持续时间，明确 bullet 阶段 `server-cast-ticks-nominal-delay`、空阶段 `web-replica-empty-bullet-placeholder` 与其他阶段 ordered fallback。E62 追加 `web-replica-readable-vfx-v2` 可读性增强（放大原版 PNG、描边/光晕/安全区与跳字强化），隔离 smoke 与主线技能 19/普攻/技能 41 均可见；主线三次攻击后目标仍剩 `2/100 HP`，未验证击杀。`recastWindow` 只在 Art 计划计算/暴露，运行时仍用 Web 固定 cooldown，未强制校验 Art `downtime/recastingtime`；`Art 3001` 无原版 VFX，主线技能 41 显式回退 `0003_01..04.png`，不冒充原生特效。精确事件帧、3D 粒子/morph/内嵌 DDS 与部分音效仍未闭合；基础回退 `skillIdToMagicId` 继续保持 `B-inferred`。
- 运行时性能与入口边界：E62 清单响应 `27,542,510 B → 4,141,506 B`（-84.96%）并缓存 5 分钟，但压力调度仍记录 `droppedSteps=11 / droppedMs=563.6936`、主线审计增加约 `6 步 / 328.9 ms`，首次进入 Zone 499 同步物化暂停约 `0.41 s`；无头主端口约 `29.94 Hz`、硬件 GPU 样本不外推低端/移动/WAN，且尚无 VFX 激活期间的专门 FPS/帧耗时认证。入口镜头 `environment-building-cluster` 是 Web 启发式，不计地形/散布遮挡，不是原版相机公式；主线近场 36 栋建筑、7 棵树、96 个散布。
- `legacy-web-profile` 旧角色是保留的兼容档案：仍可进入，但列表明确标注、排在原版角色之后，并在场景中显式回退代理模型，不伪装成原版外观。
- NIF 坐标统一按 `(x, y, z) -> (x, z, -y)` 转为 WebGL Y-up；UV 保持源数据不翻转（`UNPACK_FLIP_Y_WEBGL=false`）；Alpha 阈值来自独立字节，不与 flags 高位混读。
- 生产部署前仍需 HTTPS/WSS、反向代理、限流、备份、密钥管理、监控与管理员审计。

详细说明见 [docs/R054-RUNTIME-PACING-COMBAT-VISIBILITY.md](docs/R054-RUNTIME-PACING-COMBAT-VISIBILITY.md)、[docs/R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md](docs/R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md)、[docs/R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](docs/R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)、[docs/R051-ART-RUNTIME-WORLD-FIDELITY.md](docs/R051-ART-RUNTIME-WORLD-FIDELITY.md)、[docs/R050-RUNTIME-PACING-SKILL-FEEDBACK-EQUIPMENT.md](docs/R050-RUNTIME-PACING-SKILL-FEEDBACK-EQUIPMENT.md)、[docs/R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md](docs/R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md)、[docs/R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md](docs/R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md)、[docs/MAGIC-ASSETS-R045.md](docs/MAGIC-ASSETS-R045.md)、[docs/RENDERING-PERFORMANCE-COMBAT-FEEDBACK.md](docs/RENDERING-PERFORMANCE-COMBAT-FEEDBACK.md)、[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)、[docs/M10-LOGIN-LOBBY-CREATION.md](docs/M10-LOGIN-LOBBY-CREATION.md)、[docs/M9-EQUIPMENT-APPEARANCE.md](docs/M9-EQUIPMENT-APPEARANCE.md)、[docs/M8-SKINNING-ANIMATION.md](docs/M8-SKINNING-ANIMATION.md)、[docs/analysis/EQUIPMENT-APPEARANCE-PROTOCOL.md](docs/analysis/EQUIPMENT-APPEARANCE-PROTOCOL.md)、[docs/M7-MOB-AI.md](docs/M7-MOB-AI.md)、[docs/M5-MAPS-COMBAT-LOOP.md](docs/M5-MAPS-COMBAT-LOOP.md)、[docs/M6-NPC-SHOPS-QUESTS.md](docs/M6-NPC-SHOPS-QUESTS.md)、[docs/M4-3D-CLIENT-CHARACTER-ASSETS.md](docs/M4-3D-CLIENT-CHARACTER-ASSETS.md)、[docs/SYSTEMS-REFERENCE.md](docs/SYSTEMS-REFERENCE.md)、[docs/ENVIRONMENT-LAYOUT.md](docs/ENVIRONMENT-LAYOUT.md)、[docs/CLIENT-MAP-ASSETS.md](docs/CLIENT-MAP-ASSETS.md)、[docs/M3-MOB-RUNTIME.md](docs/M3-MOB-RUNTIME.md)、[docs/M3-CLIENT-TERRAIN.md](docs/M3-CLIENT-TERRAIN.md)、[docs/M3-TERRAIN.md](docs/M3-TERRAIN.md)、[docs/M2-DATA-IMPORT.md](docs/M2-DATA-IMPORT.md) 与 [docs/M1-ACCEPTANCE.md](docs/M1-ACCEPTANCE.md)。
