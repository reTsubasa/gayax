# 架构与真实数据链路

## 目标与原则

项目目标是以原客户端/服务端资源复刻 Gayax 的可浏览器游玩版本，而不是继续扩展原创占位内容。

1. 内容优先来自原始资源与逆向证据。
2. 未确认的字段或公式不伪装成原版证据；Web 复刻临时规则集中声明并标记为 `web-replica-temporary`。
3. 导入产物可重建，并记录输入 SHA-256、行宽、列数和行数。
4. 服务端保持权威模拟；浏览器只提交意图。
5. 游戏入口 `/` 与数据工作台 `/workbench` 职责分离：前者服务游玩，后者服务原版资料抽取、审计与归档。

> **E63 / R-055 当前状态（2026-12-17）**：战斗反馈升级为 `web-replica-readable-vfx-v3`，以 `WEB_COMBAT_FEEDBACK_TIMELINE_MS=320` / `web-readable-accelerated-art-timeline` 将 Art 31 原始 `400/750/2900 ms` 映射为约 `44/83/320 ms`；伤害跳字立即出现，待显命中爆点在显形时按移动目标当前投影重算（名字牌移动 `168.8 px`、偏差 `0 px`）。移除 `.combat-fx-layer` 的 `isolation: isolate` 后原版黑底 PNG `screen` 混合恢复，普攻/火命中 near-black `0.001/0.0025`。渲染面按 3.6M 像素预算与 1.2M MSAA 门槛，1440×900/DPR1=`1,296,000 px / antialias=false`；骨骼采样 scratch/pose/palette 原地复用，`ACTOR_POSE_UPDATES_PER_FRAME=2`，无高亮目标时跳过候选排序。`runtime-performance-smoke.mjs` **14/14**：静置 `88.34 FPS`、移动 `122.89 FPS`、均速 `100.58`、逐帧 P05/中位/P95=`100/100/103.9`、loop P95 `4.9 ms`、Long Task `0`；战斗基线/战斗期 `29.96/29.97 FPS`、loop P95 `5.8 ms`、render P95 `4.2 ms`、`actorPoseUpdates.max=2`。装备显示真实挂载名 `1039 节锤`、自身高亮 `0.64/0.82`，新增聚焦/复位相机；`equipment-view-smoke.mjs` **10/10**，聚焦 changed/strong `267,952/123,126`、复位漂移 `1,296/462,400`。附带接入 `uidata.grs` 4 组 13 张 `320×320` 图集 / 1,300 个 `32 px` 单元，Item/Skill `0x00GGSSRC` 图标进入背包/装备/快捷栏/技能列表；`ui-icons-smoke.mjs` 覆盖 6 张装备卡/8 个背包项/6 个响应。定向渲染/骨骼/挂载 **69/69**、战斗/UI/壳层 **25/25**、18 个 JS `node --check` 通过；全量 Node **549 tests / 548 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=68004.4381`），唯一失败为既有外部 VMDK `zoning-points.test.js:106`（`1887 !== 1909`），不得写全绿。严格边界：v3 不是原版时序；性能仅本机无头 Chrome 样本（战斗夹具约 30 Hz）；装备只验证 `1039 节锤` 与聚焦视角；图标未做 1,300 单元逐格像素矩阵；未核对远端 Obsidian 主库同步。现行证据见 [R055-COMBAT-FEEDBACK-PERFORMANCE-EQUIPMENT.md](R055-COMBAT-FEEDBACK-PERFORMANCE-EQUIPMENT.md)。

> **E62 / R-054 历史状态（2026-12-17）**：`/api/environment-assets/manifest` 移除重复 `records`、缓存序列化 Buffer 并设置 `Cache-Control: public, max-age=300`，本机响应由约 `27,542,510 B` 降至 `4,141,506 B`（减少 84.96%，约 6.65×）；Mob 运行时缓存 `resolveMob`、战斗统计与 NPC 外观，空世界/无 Mob runtime 跳过初始化，站位数值网格优化前后 SHA 相同。性能 **12/12**：静置 `98.37 FPS`、gap p95/max `19.8/35.4 ms`、loop p95/max `19.2/34.1 ms`、render p95/max `18.3/33.7 ms`、慢帧 18、Long Task `0`；移动均速 `99.41`、逐帧速度 P05/P50/P95/max=`95.22/100/100/101.52`、`skippedFrameCount=0`、预测最大超前 `0 ms`、`predictionClockAligned=true`、首输入约 `7.9 ms`、Long Task `0`。入口镜头保留 `CreateLocID heading`，独立寻找附近可居住建筑簇；主线命中 3 栋建筑，目标 `(958.0333, 13275.3167)`、`source=environment-building-cluster`、`fidelity=web-replica-temporary`；近场实绘 36 栋建筑、7 棵树、96 个散布，地表 baseMap/detail/decal/lighting=`5/49/20/5`、failed `0`。战斗反馈进入 `web-replica-readable-vfx-v2`：隔离 smoke `status=passed`（无 `assertions` 数组），普攻 changed/strong `15014/11331`、Art 31 cast/hit `2612/1871`、`11232/8132`、reduced-motion `27765/22274`；主线 `checks` **18/18**，移动持续均速 `99.66`、窗口 `96.257`、方向对齐 `1`，技能 19/普攻/技能 41 伤害 `37/29/32`、目标 HP `63/34/2`，三次后仍剩 `2/100 HP`，未完成主线击杀。装备运行态 `attachmentMeshes=4 / weaponAttachmentActors=3 / selfAttachmentMeshes=2`、加载/错误 `0`；隔离 `294/305/307` **16/16**、`135/189` **12/12**，主线无自动像素差断言。Mob 运行态接入总/实际伤害仇恨增量、`findMaxHateTarget`、`computeHateHvModStatus/Final`、60 tick 衰减、目标失效重选与单次 `evade`；`spawn+0xb50` 由 `runSpeed/positionType` 推导，`fixed/statue` 减 `10000`，仍保留 `attributeByte=0 / 状态 0 / 攻击者加成 0` 兼容默认与 `NPCSample+0x10` 未导入边界。全量 Node **535 tests / 534 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=121752.4322`），唯一失败为既有外部 VMDK `zoning-points.test.js:106`（`1887 !== 1909`），不得写全绿。历史证据见 [R054-RUNTIME-PACING-COMBAT-VISIBILITY.md](R054-RUNTIME-PACING-COMBAT-VISIBILITY.md)。

> **E61 / R-053 历史状态（2026-12-17）**：预测时钟只前进、不回拨，`state.at = Math.max(previousAt, now)`；快照校正不再调用 `stepPrediction`，帧步进与快照校正共用当前渲染帧 `predictionClockTimestamp`（优先 `state.lastFrameAt`），修复快照/rAF 交错的单帧速度 `215–310` 的突发加速。当轮性能 **12/12**：静置 `104.16 FPS`、gap p95/max `20.9/22.1 ms`、loop p95/max `7.2/14.4 ms`、render p95/max `6.3/11 ms`；移动 `116.96 FPS`、均速 `100.21`、逐帧速度 P05/P50/P95/max=`100/100/100.13/107.82`、预测最大超前 `0 ms`、`predictionClockAligned=true`、丢帧 `0`、首输入 `11 ms`、Long Task `0`。Art 按服务端 `500 ms` heartbeat 脉冲窗口解释 `visualstart` 延迟与 `visualend` 持续时间；bullet 阶段为 `server-cast-ticks-nominal-delay`、无 bullet 空阶段为 `web-replica-empty-bullet-placeholder`，其他阶段仍为 `web-replica-ordered-fallback`；`recastWindow` 仅计划暴露，运行时仍用 Web 固定 cooldown。环境归档更新为 **626 assets / 1,269 textures / 11,270 submeshes / 1,039,923 vertices / 706,168 triangles**，失败资产与散布实例均 `0`，可绘制散布 **`6126/6126`**，当轮环境探针 **13/13**。`294/305/307` 经真实 API、`:memory:` SQLite、GPU/骨骼与 Chromium 像素闭环，当轮扩展探针 **16/16**；R046 `135/189` **12/12**。当轮 Mob 仇恨纯函数 **16/16**，但 `mob-runtime.js` 尚未修改，新增总伤害/实际伤害未传入，仍固定 `statusMod=100/finalMod=1`，未接入最高仇恨重选；E62 已接入运行态。主线当轮真实 UI 报告 `checks` **16/16**。当轮定向 11 文件 **126/126**；全量 Node **521 tests / 520 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败为既有外部 VMDK `zoning-points.test.js:106`（`1887 !== 1909`），不得写全绿。E61 证据见 [R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md](R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md)。

> **E60 / R-052 历史状态（2026-12-17）**：默认帧节奏由历史 `9 ms` 改为 `4 ms` 最小间隔与约 `0.5 ms` 抖动容差，硬件 GPU 性能 **11/11**（静置 `107.54 FPS`、移动 `116.22 FPS`、均速 `100.23`、丢帧 `0`、首输入 `8.4 ms`、Long Task `0`）。原版 `lg` 已按 `FUN_0057f820 / FUN_0057fd30` 接入地面片元着色器：19 张覆盖 `100–104 / 200–204 / 300–304 / 500–503`，Zone 199 baseMap `5/5`、detail `49/49`、decal `20/20`、`lg 5/5`、failed `0`。战斗反馈完成普攻/Art 31 三阶段 PNG+WAV/延迟跳字、缩小动态、闪避、暴击、受击与移动端，并接入公共 Art 槽 `3001`、六职业第二槽及抄写/升阶/end Art 重建；魔法候选帧预热 `41/41`。新增 `public/nif-controller-runtime.js`，控制器运行时与 5 个恢复网格包对 `135/189/294/305/307` 求值，`skippedBillboardShapes=0`；导出 14 张原生纹理，5 个网格包共引用 8 张且全部 API 可访问，当时浏览器实装 `135/189` 实际请求 3 张，`294/305/307` 仅网格包/单测验证，R046 **12/12**。当时归档：`gayax-client-detail.json` **7,385,445 B / `b2cdc455...faf3933`**、`gayax-combat-art.json` **32,324,872 B / `dc1c5a1e...367576a7`**、`gayax-appearance-assets.json` **358,238 B / `6c82c827...90b646`**。主线 `3000` 登录复验 `123123` 为 `Lv.100 / Zone 199 / (1265,12801)`；当时 14 文件定向重跑 **127/127**，全量 Node **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（唯一既有外部 VMDK 失败），环境/植被/入口/装备近景当时未重跑。后文 E55–E59 中的 `9 ms`、`lg` 用途未定、装备控制器运行时未求值、R046 `10/10` 与旧归档哈希均按历史阅读；E63 现行证据见 [R055-COMBAT-FEEDBACK-PERFORMANCE-EQUIPMENT.md](R055-COMBAT-FEEDBACK-PERFORMANCE-EQUIPMENT.md)。

> **E55 历史基线（2026-12-16）**：渲染热路径已消除逐节点 `subarray()`、逐 primitive 矩阵/调色板分配、每帧 DOM 尺寸读取与无变化名牌/传送标签写入，并增加静态场景包围球、视锥裁剪、预载扫描键与节流、静态场景记录 `WeakMap` 元数据缓存及失败资产 `Set` 缓存；Zone 199 4 秒同场景探针 draw calls 约 `478 → 115.95/帧`，渲染器 frame total p50/p95 `6.3 ms / 8.6 ms`，主循环 `renderMs` p50/p95 `6.6 ms / 9.4 ms`，主循环 total p50/p95 `7.3 ms / 10.0 ms`，解锁探针平均 `12.53 ms`（约 `79.8 FPS`）。E55 当时 `public/combat-feedback.js` 以固定 24 跳字槽 + 16 VFX 槽消费真实 `combat.event`，仍为 `web-replica-temporary`；E56 已接入原版 PNG 候选帧闭包多帧回放，但精确事件帧与音效仍未恢复。装备 overlay 改用独立 alpha 状态并按可见/视锥 candidate 按需加载，卸装/复装橙色护甲像素 `1,406 → 147 → 1,404`，卸装/复装差分 `10,114 / 1,064`、卸下→复装 `10,139`，实际 overlay `9 actors / 28 layers / 28 draw calls`；控制帧差分 `1,490`。817 条无几何装备归档为 137 条视觉槽缺几何、679 条纯属性饰品与 1 条非视觉槽；当时非武器 key 槽未渲染，E56 已接入已确认的 8 个 Dummy 挂点。详见 [RENDERING-PERFORMANCE-COMBAT-FEEDBACK.md](RENDERING-PERFORMANCE-COMBAT-FEEDBACK.md)。

> **E57 / R-049 · R-046 · R-045 历史状态（2026-12-17）**：服务端从 `tinfo 0x80` 生成 `terrain-forbidden-rle-v1` 快照，经 `session.ready` / `travel.arrived` 的 `movementRules.terrainCollision` 下发，浏览器 `public/terrain-collision.js` 与预测移动共享坐标换算和禁格判定；入口 **18/18**，Zone 399 `2560×1280 / forbiddenCount=1673855 / runCount=5733 / usable=true`，移速均值 `100.17`、首输入 `40.3 ms`、raw gap p95/max `33.5/33.6 ms`、主循环 p95/max `9/9.3 ms`。`APPEARANCE_NIF_PARSE_OPTIONS` 恢复 `135/189/294/305/307` 5 个控制器装备 NIF 的静态几何，归档达到 **248/248 可解析、0 unsupported**；M9 附件探针与 R-046 恢复装备探针均 **10/10**。`art.dat` / `spellsound.txt` 技能证据切片已归档（109 条 `effectSourceId → WAV`），但 `SkillID → ArtID / magic ID / effectSourceId`、Art 到资源映射与播放时序当轮仍为 `not-evidenced`。详见 [R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md](R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md)。

> **E56 / R-046 历史基线（2026-12-16）**：魔法 VFX 已从首帧候选推进为 `B-inferred` 候选帧闭包多帧回放，延迟爆点在 `delayMs + frameDurationMs` 后才推进第二帧；装备 key `5/6/7/9/10/16/17` 的非武器附件进入统一 `actorModel * boneWeb` GPU 管线，NPC 保证掉落与 3D 舞台同步等待附件；10 Hz Mob 快照改为首次全量、后续变化字段增量，Zone 120/199/499 字节缩减约 `33.7× / 22× / 20.4×`；客户端移动预测加入世界边界、障碍与 `blockedX/Y` 分轴滑动。当时入口 **17/17**、首输入 `43.6 ms`、移速均值 `99.9`、移动帧比 `1`、原始帧间隔 p95/max `33.5/33.6 ms`、主循环 p95/max `6.8/7.7 ms`；附件探针 `10/10`、延迟帧修复后定向 `13/13`，全量 Node **441/440/1**（唯一失败仍为外部 VMDK `1887 B ≠ 1909 B`）。E57 已推进为权威禁止格预测与 248/248 装备解析。详见 [R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md](R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md)。

## 数据流

```text
原客户端 GRS
  └─ scripts/grs.js
       └─ imports/gayax-client
            ├─ lang/936/*.txt
            ├─ lang/936/dats/*.dat
            ├─ lang/936/help/*.png
            └─ zone/info/*.tob

只读 VMDK 提取的服务端资源
  ├─ imports/gayax-server/lang/936/*.txt
  ├─ imports/gayax-server/*.txt（成长表）
  ├─ imports/gayax-server/mysql/NewWorld/*.frm + *.MYD
  └─ imports/gayax-server/mysql/CharDev/{CharDev,level,warlevel,skill}.sql
       └─ scripts/legacy-mysql.js
            └─ scripts/gayax-mysql-normalizer.js

上述输入
  └─ scripts/import-gayax-content.js
       ├─ imports/gayax-content.json
       └─ imports/gayax-content.manifest.json
            └─ src/game-data.js
                 ├─ src/worlds.js
                 ├─ src/reference.js
                 ├─ src/server.js
                 └─ src/realtime.js

原客户端名称/外观文本
  ├─ imports/gayax-client/lang/936/strdef.txt
  └─ imports/gayax-client/lang/936/lookcode.txt
       └─ characterReference（八种族/八职业、别名、外观记录数、原文顺序冲突）

原服务端 zoned 地形
  ├─ imports/gayax-server/zoned/{height,tinfo}<zone>.raw
  └─ scripts/import-gayax-terrain.js
       ├─ imports/gayax-terrain.json
       └─ imports/gayax-terrain.manifest.json
            └─ src/terrain-format.js + src/terrain.js + public/terrain-collision.js
                 ├─ src/worlds.js（权威碰撞与公开地形）
                 ├─ src/server.js（内容 API）
                 ├─ src/realtime.js（sessionPayload.movementRules.terrainCollision RLE 快照）
                 ├─ public/predicted-movement.js + public/game-app.js（入场/换图更新与客户端禁格预测）
                 └─ public/app.js（真实高程/禁止格预览）

真实刷点与 Mob 定义
  ├─ 只读 VMDK/ext3 PatrolNode.{frm,MYD,MYI}
  │    └─ scripts/import-gayax-patrol-nodes.js
  │         ├─ imports/gayax-patrol-nodes.json（1,829 节点 / 229 路径）
  │         └─ src/patrol-nodes.js
  └─ src/mob-runtime.js
       ├─ 普通组累计权重单选 + LinkMob 全量生成 + 圆内落点采样
       ├─ 秒级死亡计时与整组重生状态机（512 空间桶动态增删）
       ├─ PatrolNode 全局坐标转 Zone 本地并与刷点绑定
       ├─ 512 空间桶 / 800 兴趣半径
       ├─ src/mob-ai.js（六态编排：真实巡逻 / 游荡 / 索敌 / 追击 / 攻击 / 脱战）
       ├─ src/mob-ai-exact.js（精确仇恨增量、HV 状态/最终系数、最高仇恨选择与 timing 推导）
       ├─ src/realtime.js（20 Hz AI tick、总/实际伤害传入、目标失效重选、死亡锁、安全复活与逐连接裁剪）
       └─ public/app.js（琥珀色刷点 / 青色服务 NPC 与悬停证据）

可玩地图、新手村与实时玩法
  ├─ imports/gayax-content.json + imports/gayax-character-init.json + imports/gayax-zoning-points.json
  ├─ src/travel-network.js（CreateLocID 投影、17 节点/18 边 ZoningPoint 拓扑、票券元数据与邻接校验）
  ├─ src/gameplay-engine.js（原版字段适配、装备/技能校验、集中临时战斗与成长规则）
  ├─ src/npc-gameplay.js（NPCSay、Goods 货架、临时成交价与任务沙盒规则）
  ├─ src/db.js（技能点/已学技能、击杀奖励、商店与任务事务、传送持久化）
  └─ src/realtime.js + src/server.js + public/game-app.js

真实 NPC、商店与任务证据归档
  ├─ NPCSay + string_npcsay.txt（21 组 / 269 条 / 正概率 99/100）
  ├─ Goods + Item.cost（2,783 条 / 119 MerchantID）
  ├─ SpawnGroup/NPCSpawn 职责（541 个活动实体；QuesterID 1–10）
  └─ src/npc-gameplay.js → src/reference.js（npcEconomy + npcArchive）
       ├─ /api/reference → public/app.js（NPC / 商店 / 任务证据归档）
       └─ src/realtime.js + public/game-app.js（npc.dialog / shop.updated / quest.updated）

原客户端 Zone 区块
  ├─ Resource/Zone/{100,101,403,410}.grs
  ├─ Resource/TObjects/texturegrass{,_png}.grs
  └─ scripts/grs.js（容器层 + 资源层）
       └─ scripts/import-gayax-client-terrain.js
            ├─ imports/gayax-client/terrain/z100/{h,w,t,lay}.raw
            ├─ imports/gayax-client/terrain/z410/{h,t,lay,grass.blocks.*}
            ├─ imports/gayax-client/terrain/z101/grass.blocks.*
            ├─ imports/gayax-client/terrain/z403/f.blocks.*
            ├─ imports/gayax-client/grass-atlas/{texture.txt,*.png}
            ├─ imports/gayax-client-terrain.json
            └─ imports/gayax-client-terrain.manifest.json
                 └─ src/client-terrain.js
                      ├─ src/client-world-alignment.js（网格、坐标、高度/t 对照）
                      ├─ src/worlds.js（Zone 410 对齐挂载）
                      ├─ src/server.js（/api/client-terrain）
                      ├─ src/server.js（世界目录与世界内容）
                      └─ public/app.js（真实字段派生视图）

原客户端底图与 `.tob` 物件记录
  ├─ Resource/Zone/{info,map_png,map_dds}.grs
  └─ scripts/grs.js（容器层 + 资源层）
       └─ scripts/import-gayax-client-map.js
            ├─ imports/gayax-client/map/base410.{png,dds}
            ├─ imports/gayax-client/map/tob/z*.tob（39 个）
            ├─ imports/gayax-client-map.json
            └─ imports/gayax-client-map.manifest.json
                 └─ src/client-map-format.js（PNG/DDS/TOB 解析）
                      └─ src/client-map.js
                           ├─ src/worlds.js（clientMap 摘要）
                           ├─ src/reference.js（底图/TOB 计数）
                           ├─ src/server.js（/api/client-map 与资源端点）
                           └─ public/app.js（原始底图、覆盖与记录表）

原客户端地表 Detail / Decal / Lay 层
  ├─ detailinfo_dds.grs + detailmap_dds.grs + map_dds.grs + 30 Zone lay*.raw
  └─ scripts/import-gayax-client-detail.js
       ├─ imports/gayax-client-detail.json + detail/decal/lg/lay 资源归档
       └─ src/client-detail-format.js + src/client-detail.js
            ├─ src/worlds.js（world.clientDetail）
            ├─ src/server.js（GET /api/client-detail 与白名单 DDS）
            └─ public/client-detail-runtime.js + public/world-renderer.js（WebGL2 候选 A 地表层）

原客户端技能证据最小切片
  ├─ lang/936/dats/art.dat + Resource/sounds.grs → /spellsound.txt
  └─ scripts/import-gayax-spell-evidence.js
       ├─ imports/gayax-spell-evidence.json + manifest.json + source/
       └─ src/spell-evidence-format.js（固定槽/描述/未知区哈希与严格 not-evidenced 边界）

原服务端角色初始化资料
  ├─ CharBaseStatus、FactionGroup、Spell、StatBonus、SkillBonus、LevelBase
  ├─ 原服务端文本与已恢复的 zoned 建角常量/公式
  └─ scripts/import-gayax-character-init.js
       ├─ imports/gayax-character-init.json
       └─ src/character-init.js
            ├─ src/server.js（/api/character-options、/api/character-init、/api/character-preview）
            ├─ src/server.js（POST /api/characters 真实初始化与事务回滚）
            └─ src/db.js（角色、属性、资源、默认背包）

原客户端角色与怪物 3D 资源
  ├─ Resource/Character/{player_mq,player_hq,mob}_{png,dds}.grs
  └─ scripts/import-gayax-character-assets.js
       ├─ src/nif-format.js（NetImmerse 4.2.1 解析）
       ├─ imports/gayax-character-assets/{models,textures,source}/
       ├─ imports/gayax-character-assets.json + animations manifest
       ├─ imports/gayax-character-assets/animations/*.json（gayax-kf-skeletal-animation-v1）
       ├─ public/character-mesh-format.js（gayax-static-mesh-v1）
       ├─ public/skeletal-animation.js（KF 采样、骨骼层级、绑定矩阵与调色板）
            ├─ src/character-assets.js + src/server.js（清单、模型、动画束、PNG 白名单端点）
            ├─ public/camera-math.js（原作相机与投影）
            ├─ public/world-renderer.js（WebGL2 RGBA32F 蒙皮调色板、模型/UV/PNG/Alpha/地形）
            ├─ public/game-app.js + public/index.html（3D 游戏入口）
            └─ public/workbench.html + public/app.js（动画归档统计、模型贴图、抽样与 95 行索引）

原客户端装备外观资源
  ├─ Resource/{item,textures_png,textures_dds}.grs + lookcode.txt
  └─ scripts/import-gayax-appearance-assets.js + import-gayax-lookcode-presets.js
       ├─ imports/gayax-appearance-assets/{nif,textures}/ + 确定性清单
       ├─ imports/gayax-lookcode-presets.json / manifest.json（73 条 / 19 块）
       ├─ src/appearance.js + src/lookcode-presets.js + src/character-appearance.js + src/appearance-mesh.js
       ├─ src/realtime.js（登录/重连/装备/卸下同步 appearance）
       ├─ public/world-renderer.js（全 primitive 保留、互斥组过滤、装备 PNG、动态颜色近似、武器/盾牌静态网格与姿态骨骼挂接）
       └─ src/server.js + /api/appearance-assets/* + /workbench（248/248 NIF 可解析、5 条接入链路、6 项 unresolved、4 张贴图、4 个 NIF 样本、360 行索引）
```

浏览器侧采用双入口：`/` 加载 `index.html`/`game-app.js`/`world-renderer.js` 与 WebGL2 3D 世界，提供三国新手村建角、角色删除、目标攻击与血条、真实 Merchant/Quester NPC 台词/买卖/临时任务、技能快捷栏/学习、背包装备、走入触发区自动换图、Mob 受击后追击/死亡复活、带骨骼动画的角色/怪物、真实建筑与经典植被/散布物、地图逐站传送和聊天；E62 入口镜头独立框取附近可居住建筑簇，战斗反馈以 `web-replica-readable-vfx-v2` 放大原版 PNG 并强化描边/光晕/安全区与跳字，点击可见名牌也能选中被模型遮挡的目标。`/workbench` 加载 `workbench.html`/`app.js` 审阅真实内容、地形、底图、七系统资料、“原版角色与怪物模型贴图”区、“原版装备外观与换装协议”归档区、49 项客户端 Zone 档案及独立“NPC / 商店 / 任务证据归档”区。49 项档案分层为 17 个活跃可玩、29 个旧版拆分并入现代大区、1 个 420 仅服务端自由市场、2 个客户端名称占位（1/107），不伪装成 49 张独立可玩地图。模型贴图区直接读取 `/api/character-assets/manifest`，显示 95 角色/怪物、106 模型包、273,947 三角形、158 张可服务 PNG、95 个动画束、2,176 个 KF、1,191 个蒙皮 primitive、4 张 256×256 原版贴图抽样和 95 行模型/贴图索引；装备外观区读取 `/api/appearance-assets/manifest` 的 `protocol`/`webIntegration`，E62 当前 manifest 延续 **248/248 NIF 可解析、0 unsupported**，并继续展示 32→22 槽、26 项预设、3 组主动武器、3 套颜色表、5 条已接入链路、6 项 `unresolved`、4 张真实装备贴图与 360 行索引；旧 UI 验收报告的“243/5”数字仅作历史，需下次工作台 Chromium 复跑刷新。`/api/environment-assets/manifest` 在 E62 去除重复 `records` 并缓存 Buffer，本机响应由约 `27,542,510 B` 降至 `4,141,506 B`、`Cache-Control: public, max-age=300`。NPC 归档、PatrolNode 统计与 17 节点/18 边/36 方向传送元数据由 `/api/reference` 的 `patrol`、`npcEconomy`、`npcArchive`、`zoneArchive` 与 `/api/travel-network` 驱动。工作台与游戏共享服务端只读归档，但不再把资料管理页面混入游戏主画面。

## MySQL 5.0 解析

`scripts/legacy-mysql.js` 以只读方式解析 MySQL 5.0.15 的 `.frm` 与固定长度 MyISAM `.MYD`：

- 从 FRM header 读取 IO block、临时键长度、记录宽度、键信息长度与版本号。
- 在 FormInfo 中读取列数、每屏字段数、跨屏列名和 17 字节列元数据。
- 从 interval 区恢复 ENUM/SET 标签，例如 Item 的 `category`、`slot` 与 Mob 的 `type`、`position_type`。
- MyISAM 每条固定记录以 1 字节状态位开头；FRM 的 `recpos` 从状态位之后计起，因此实际数据偏移为 `recpos - 1`。
- `.MYD` 长度必须整除记录宽度；仅保留状态位为 `0xff` 的有效行。
- 字符列按 EUC-KR 解码；面向玩家的中文名称仍以 `lang/936/string_item.txt`、`string_mob.txt` 为准。

已验证的表布局：

| 表 | 列数 | 行宽 | 有效行数 |
| --- | ---: | ---: | ---: |
| Item | 97 | 882 | 11,761 |
| Mob | 124 | 1,990 | 4,350 |
| SpawnGroup | 14 | 46 | 32,069 |
| NPCSpawn | 19 | 77 | 107,559 |
| Portal | 8 | 31 | 42 |
| ZoneData | 23 | 341 | 55 |
| Location | 8 | 151 | 47 |
| ObjectSpawn | 4 | 17 | 2,378 |
| Goods | 5 | 21 | 2,783 |
| Skill | 28 | 2,087 | 65 |
| NPCSay | 66 | 424 | 21 |
| PatrolNode | 8 | 27 | 1,829 |

另从 MySQL 3.23.57 旧转储导入 CharDev 资料：`CharDev.sql` 仅作为 47 张表的 DDL 与版本漂移证据（0 条 INSERT）；`level.sql`、`warlevel.sql`、`skill.sql` 分别解析 100、201、1001 行定义，与文本成长表并列保留，不用来猜测升级公式。

## 规范化内容

`imports/gayax-content.json` 当前 schema 版本为 6（31,018,491 字节，SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`），主要分区：

- `zones`：客户端 Zone 元数据，并附加服务端 `ZoneData` bounds/origin/motd/type。
- `itemDefinitions`：完整 Item 表行规范化为真实玩法与外观字段。
- `mobDefinitions`：完整 Mob 表行规范化，保留属性、资源、攻击、掉落、AI 基础字段。
- `skillDefinitions`、`npcSayDefinitions`、`npcSayTextAudit`：65 条 Skill、21 条 NPCSay 及 `string_npcsay.txt` GBK 文本审计（269 条源文本、100 个正概率槽位、99 个已解析、缺失行 `1005101`），保留职业门槛、图标、事件文本、概率与行号。
- `spawnGroups`：只保留可进入 Zone 的 16,629 个刷怪组，并嵌套 56,549 条 NPCSpawn→Mob 关联。
- `portals`、`mysqlLocations`、`objectSpawns`、`goods`：保留服务端 ID、坐标与 2,783 条 Goods 货架（119 个 MerchantID）。
- `enums`：来自 FRM interval 区的真实 ENUM/SET 标签。
- `levelTables`：HP、MP、SP 与完整 200 级 `expGuideline`（1–100 有值，101–200 为 null）。
- `growthTables`：回复、战功、技能经验与技能点表。
- `legacyProgressionTables`、`characterSchema`：CharDev SQL 的 100/201/1001 行定义与 47 表空 DDL 摘要。
- `characterReference`：8 种族/8 职业内部键、中文名、`lookcode` 别名/外观记录数、性别文本与原文描述顺序。
- `base`：`base.dat` 记录 ID，与 Item/Mob 字符串表做重合计，不猜字段含义。

## 世界坐标

可进入 Zone 的权威坐标域来自服务端 `ZoneData`：

```text
localX = serverX - x_min
localY = serverY - y_min
width  = x_max - x_min
height = y_max - y_min
spawn  = (x_org - x_min, y_org - y_min)
```

所有可进入 Zone 的 SpawnGroup 都落在对应边界内，证明该坐标域与服务端刷点一致。客户端 `zones.txt` 的 `width/height/grid` 不是同一坐标单位，保留在 `original.clientSize` 与 `original.grid`。

## 真实地形

`zoned` 中 `read_zone_heightmap`、`read_zone_tinfo`、`get_zPos_on_map_position`、`is_forbid*` 的符号、反汇编和原始运行日志共同确认：

- 地形网格每格世界宽 `7.8125`；tinfo 为 `floor(width/7.8125) × floor(height/7.8125)` 字节。
- height 为 `(tilesWidth+1) × (tilesHeight+1)` 个小端 `uint16`，无文件头。
- 两种文件均按 Y 从大到小存储；运行时只翻转逻辑索引，不改原始导入文件。
- `tinfoByte & 0x80` 是静态禁止格；`ti_node +2` 是运行中阻挡实体计数，当前刷怪运行时尚未接入该动态计数。
- 高度世界 Z 为 `(sample - 10000) / 20`，位置采样为四点双线性插值。

13 个拥有完整 height/tinfo 的可玩区域已接入 `canOccupy`、HTTP/WS 世界内容与工作台预览：24,442,765 个高度采样、14,713,287 个静态禁止格。审计发现源提取中的 Zone 321/322 此前漏导，现已复制原始文件并重建导入。派生 PNG 明确来自真实服务端高程和禁止格，不冒充尚未解码的原客户端 Zone 高度块/贴图。E57 起 `terrainCollisionSnapshot()` 将每区 `tinfo & 0x80` 缓存为 `terrain-forbidden-rle-v1` 并随 `session.ready` / `travel.arrived` 下发，浏览器共享 `public/terrain-collision.js` 对禁格做预测阻挡。

碰撞仍保留 Zone 边界、角色半径与 `tinfo & 0x80`；E57 已让浏览器预测消费权威禁止格快照，但物件碰撞、桥梁/水体规则、建筑/植被阻挡和 `ti_node +2` 动态阻挡计数尚未实现，未知字段不猜作碰撞体。

## 真实刷点与重生运行时

`src/mob-runtime.js` 按已恢复的 `zoned` 机制生成 NPC 刷点：普通组累计 `NPCSpawn.Weight` 后单选 1 名，LinkMob 组忽略 `Weight` 全量生成且首位成员为 chief；初始活动实体共 15,621 个（15,308 个普通组 + 98 个 LinkMob 组共 313 名成员），其中 541 个带原表职能、15,080 个未标。组活动数归零且 `EventID == 0`、`disabled == 0`、`respawnSeconds <= 秒级 now - lastRefresh` 时整组重生。

落点按 `floor(radius)` 圆内拒绝采样，LinkMob 跟随者围绕 chief 在 `floor(linkMobRadius)` 内采样；`z` 当前沿用组坐标并保留可注入 `resolveSpawnZ` 接口，地形高度/水体修正尚未接入。每个 Zone 使用会随死亡/重生增删成员的 512 空间桶，`/api/reference` 与实时连接按 800 半径裁剪；`GameHub` 每 6 秒调用一次刷新检查。

Mob 实体保留来源 ID、等级、基础 HP、模型、类型、定位、`roles`、LinkMob 元数据、仇恨/目标与落点模式，由 `mob-runtime` 单独管理，不进入玩家 `runtime.entities`、不增加在线人数、不保存位置；E62 起其运行态仇恨、最高仇恨重选、目标失效与单次 `evade` 由 `mob-ai.js`/`realtime.js` 在 20 Hz tick 驱动，并缓存 `resolveMob`、战斗统计与 NPC 外观，空世界跳过 Mob runtime 初始化。玩家攻击、死亡移除、掉落与经验结算仍由 `realtime.js` 调用 `gameplay-engine.js` 完成，计数归零后的整组重生由刷点状态机推进；角色边界、建筑/植被与 `ti_node +2` 动态阻挡仍未进入移动碰撞。对象/物品组与无关联组仍跳过并计入统计。

## 客户端 Zone 区块

`Resource/Zone/100.grs` 的二进制条目在 GRS 容器层之后还需一层资源密钥流。`gayax.bin` 中 `FUN_005918b0` 从密钥偏移 0 解密整块资源，`FUN_005919b0` 使用当前资源位置流式解密；对真实 PNG 与高度块再次应用固定 Park–Miller 密钥流后分别恢复 PNG 签名和合理 `uint16`。

- `FUN_0057b520` 以 `/zone/%03d/%c%04d%04d.raw` 读取 `h/w/f`，每块请求 8,450 字节。
- `FUN_0057fd30` 把 `h` 当作 65×65 小端 `uint16`，索引拆为 `%65` 与 `/65`，局部坐标乘 156.25，原始 Z 为客户端的 `raw - 10000`。
- Zone 100 的 10×10 区块按 x 快轴、y 慢轴拼合，90 条横向和 90 条纵向边界全部逐点一致，11,619 个共享顶点无冲突。
- `w`、`f` 均为 65×65 小端 `uint16` 辅助表面并做双线性查询；两者统一返回 `raw - 10000`。`f` 按区块存在性读取，缺失或查询得 -10000 时回退 `w`。
- `t` 为 64×64 位字段网格：bit7 参与受阻/命中结果，bit6 触发隐藏位置状态，字节还拆为 `(value >> 3) & 7` 与 `value & 7`；不把三位值猜作地形名称。
- `lay` 每字节低四位展开为 64 宏单元 × 4 布尔通道，高四位完全忽略。
- Zone 101 的 100 个 `grass` 块按 `byte >= 0x80 && (byte & 0x3f) < 20` 解析出 36,323 条 `{x, y, code}` 记录，格宽 78.125。
- `FUN_0057bbe0` 把 `grass.code` 交给 `FUN_00424e40`；后者把请求值钳制为当前 profile 的 0 起始图集区域索引。`FUN_00424298` 从 `/TObjects/texturegrass/texture.txt` 加载区域边界与两个 flags。
- `Resource/TObjects/texturegrass.grs` 与 `texturegrass_png.grs` 导入 4 个 256×512 profile（分别 20、20、19、20 区域）及真实 PNG；不把区域扩写成植物学名称，也不猜 profile 的选择规则。
- Zone 403 仅导入实际存在的 43 个 `f` 区块，保留缺失位置与存在标志，不用零值补齐。
- Zone 410 导入 100 个 `h/t/lay` 与 97 个 `grass` 区块；包内没有 `w`，导入器不生成伪补块，`wStats` 保持 `null`。
- Zone 410 的客户端世界原点为 `(200000,500000)`，客户端顶点步长 `156.25` 与服务端 `5000/640=7.8125` 统一相差 20 倍。`src/client-world-alignment.js` 只有在 640×640 格与 641×641 顶点同时匹配后才接受该映射。
- Zone 410 的 410,881 个高度顶点中 404,694 个与服务端解码原值相等，平均绝对差 `1.7979999`、最大差 390。客户端 `t bit7` 覆盖全部 102,286 个服务端禁止格，但另外覆盖 290,930 格，因此 `bit7` 不加入静态碰撞。
- Zone 410 的 97 个 grass 块解析出 209,129 条记录；导入文件与统计进入 `worldAlignment`/`grass` 元数据，供世界 API 和后续渲染使用。

客户端 Zone 100、410 及 Zone 101 `grass`、Zone 403 `f` 样例作为真实原版资产经 `/api/client-terrain` 展示；4 张真实 grass 图集 PNG 经白名单端点提供并按 code 裁剪，派生 PNG 仍只表达原字段统计或布尔结构。Zone 410 通过真实网格比较接入对应可玩世界；所有可玩区域仍由服务端 height/tinfo 裁决碰撞，`g` 尚未定位可靠加载入口，不导入或猜测用途。

## 客户端底图与 `.tob` 物件记录

`scripts/import-gayax-client-map.js` 对 `info.grs`、`map_png.grs`、`map_dds.grs` 执行资源层解码并输出 `gayax-client-map.json`。39 个 `.tob` 共 462,560 字节、14,455 条 32 字节记录；加载器 `FUN_0056f980` 在 `0x570048–0x570102` 读取记录，type 0、1、2、3、4、6、7 可解析 `type/id/flags` 与六个 f32 字段，type 10/100 只保存头字段和 `rawHex`。`#ENV` 分支对应 0x140 字节环境矩阵，但当前 39 个文件均未出现。

Zone 410 的 `/base410.png` 为 1024×1024 RGB PNG（SHA-256 `1ac501de...bf8ff`），`/base410.dds` 为 1024×1024 DXT1、11 级 mipmap；410 没有 decal/lg 条目。数据工作台只展示原始 PNG，不把 `.tob` 叠到图像上：客户端世界坐标到图像 UV 的原点、翻转和 grid 映射尚未通过像素级对照。`clientMap` 摘要进入 `/api/worlds`、世界内容与 `/api/reference`；`tob-only` 的可玩 Zone 明确返回 10/17 覆盖与缺失列表。

## 角色初始化

`scripts/import-gayax-character-init.js` 将只读 MySQL 表、原服务端文本与从 `zoned` 恢复的建角规则统一归档到 `imports/gayax-character-init.json`：

- 八种族各自的五维基础属性、`Bonus=30` 与三领域归属；`CharBaseStatus` 按 `Race` 查询并保留每行原始 `Realm`。
- 64 组种族×职业的 HP/MP/SP 计算明细；截断采用向零方向的整数截断，MP 只在最终结果截断一次。
- 默认随身物品、按最高可用槽位分配的默认装备、每职业默认技能/法术书/0 基快捷栏，以及 `base(id=1)+race(Race+10)+class(Class+18)` 合成的阵营关系并截限 `[-32000, 32000]`。
- 五个 `CreateLocID` 原始出生参考与 `faction_group=1`、等级 1、零经验、技能点等初始字段。`CreateLocID` 1/3/5 分别投影到现代可玩 Zone 199/299/399，作为三国新手村出生锚点；旧 Zone 101/201/301 未独立运行。

`POST /api/characters` 在一个事务内写入真实角色字段、初始化快照、默认背包与装备；任何校验/写入失败会整笔回滚。`starterVillageId` 为可选参数：未传时按种族 `Realm` 推荐图本萨/维奥瓦/兰蒂，显式传入时可在三国任一新手村中覆盖推荐。请求含 `worldId` 返回 `400 WORLD_SELECTION_NOT_ALLOWED`，含 `x/y/z/spawn/spawnX/spawnY/position/coordinates` 返回 `400 CLIENT_POSITION_NOT_ALLOWED`，非法村返回 `400 INVALID_STARTER_VILLAGE`；服务端只写入所选/推荐新手村的投影落点，并把实际出生国、所选村与 `raceRealmId` 写入 `initial_state_json.origin` 持久化。每服每账号最多 3 个角色的上限仅统计 `initial_state_json IS NOT NULL` 的原版角色，旧占位档案不占用新角色名额。

旧版无 `initialState` 的占位角色在读取时明确返回 `creationSource: "legacy-web-profile"`，其种族/职业/性别和初始化对象均为 `null`。`game-app.js` 与工作台 `app.js` 均把原版角色排在旧档案之前，旧档案继续允许进入，但明确显示“旧版占位档案 · 无原版外观”与“进入旧版档案”按钮；进入世界后按 `missing-player-race` 显式回退代理模型，不冒充原版外观。演示库保留原 3 个旧档案，并含真实原版角色 `星辉旅者`（Zone 120、精灵女法师、`p0008-hq`）；主入口 `/` 登录后进入统一角色名册并优先选中首个原版角色，以真实 3D 舞台展示其当前装备与最后位置，Zone 120 不再是“大厅地图”或新建角色默认世界。

## 登录、统一角色名册与 3D 舞台（M10 / E52）

主游戏 `/` 已从旧地图大厅改为客户端入口闭环：注册/登录 → 统一角色名册 → 选中角色真实 3D 舞台 → 创建角色实时 3D 预览 → 三国新手村 → 进入世界 → 重登恢复最后位置。大厅不再展示 17 图目录；工作台 `/workbench` 继续承担原版数据归档。

- 原客户端动态证据：Windows 原客户端使用专用测试账号 `gayaxweb01` 实跑登录公告 → 选服 → 空角色页 → 三页建角 → 创建 `aegis` → 进入兰蒂。SSH CLI 只读查询 `CharDev.IChar` 与 `gamed`/`zoned000`/`zoned399` 日志确认 `CharID=5`、旧 `ZoneID=301`、`DoUpGetZoneInfo` 返回 48399 端口与最终 `zone:399` 入世；截图与脱敏摘录位于 `docs/evidence/original-client-lanti-entry-20261216.*`。只动态证实 `301→399`；旧 `101/201/301 → 199/299/399` 批量映射仍是 `B-inferred` 技术投影，完整入世握手与外观滑条映射尚未采集。详见 [M10-LOGIN-LOBBY-CREATION.md](M10-LOGIN-LOBBY-CREATION.md)。
- `POST /api/character-preview` 要求认证并复用同一建角与起点校验，返回 `origin`、由默认装备派生的真实 `appearance`（可见 primitive 组、装备贴图选择、武器/盾牌挂点）及所选村的 `stageWorld`；切换种族、职业、性别、属性或新手村后刷新预览。
- `GET /api/characters/:id/stage` 需要认证并校验角色归属：未登录返回 `401 AUTH_REQUIRED`，他人角色返回 `404 CHARACTER_NOT_FOUND`；返回 `{ character, appearance, world }`，外观从当前真实背包与穿戴派生，卸装后刷新即移除武器挂点。
- `public/character-stage.js` 复用 `createWorldRenderer` 的 WebGL2 管线，支持真实 NIF 蒙皮、KF 待机、真实装备贴图、武器/盾牌挂骨、拖拽旋转、滚轮/按钮缩放、双击复位、响应式、WebGL 上下文恢复、并发旧请求防覆盖与 `dispose()`。
- 舞台只保留真实地形背景以突出人物肖像，显式移除 `portals`、`props`、`environmentScene`、`vegetationScene`、`interiorScene`、`obstacles`，并在状态标 `presentation.worldLayers = "terrain-only"`。舞台机位、灯光、布局、现代认证/API/WebSocket 均属 `web-replica-temporary`，不是原版大厅 UI 1:1。
- 进入世界后新角色落在所选/推荐新手村；移动、跨图、断线、周期与重登保存都恢复最后世界和坐标，创建故乡 `origin` 在跨图后继续保留。

## 三国新手村与地图传送

`src/travel-network.js` 从 `gayax-character-init.json` 的 `CreateLocID`、`gayax-content.json` 的 `Portal` 与 `ZoneData` 边界构建出生锚点和传送图：

- 北海之国·图本萨：`CreateLocID 1`、旧 Zone 101 / Portal 10101 → 现代 Zone 199；旧官方参考资料 CHM `map/beihai.html` 明示“图本萨(新手村)”，证据等级 A。
- 辽野之国·维奥瓦：`CreateLocID 3`、旧 Zone 201 / Portal 20101 → 现代 Zone 299；CHM `other/equip.html` 明示“辽野新手村维奥瓦附近”，证据等级 A。
- 日出之国·兰蒂：`CreateLocID 5`、旧 Zone 301 / Portal 30101 → 现代 Zone 399；CHM `map/richu.html` 明示“兰蒂(新手村)”，证据等级 A。

投影公式为 `modernOrigin.local + (legacyWorld - modernOrigin.world)`；三个出生点与全部节点到达点均验证在服务端边界内并通过 `canOccupy(..., 18)`。原 MySQL `Portal` 表没有 `fromZone/toZone/trigger` 字段，但原服务端 `NewWorld.ZoningPoint` 已从只读 VMDK 完整恢复：110 条原始记录、63 字节定长行、17 个字段；活跃 Zone 子图得到 17 条双向边 / 34 条有向记录，包含触发 AABB、到达偏移和票券条件（`imports/gayax-zoning-points.json` 236,956 字节 / SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc`）。Web 图现有 17 节点、18 条无向边、36 个有向衔接方向：17 条直接来自 `ZoningPoint`，第 18 条 `499↔410` 来自组合区成员映射（`is_combined_zone 0x080e6d34` → `get_player_split_zoneid 0x080e6d84` → `adjust_current_zone_location(_97)`；它是组合区 499 内子区 410 的显式边界，不是直接 ZoningPoint 行），`webDerivedEdges=0`。旧错误边 `199↔131` 和无证据边 `410↔599` 已移除；新增真实边 `121↔131`、`199↔299`、`299↔399`、`199↔599`。从任一新手村到全部 17 图最远 4 跳；17 个节点中 6 个有原版 Portal 锚点，其余 11 个无锚点。

`199→599`（ZPID 112）原版要求物品 2031 `[票]赤色沙漠之岛`，`599→199`（ZPID 111）要求物品 2030 `[票]荷雷森港口`，两者 `needItemType=2`（`disappear`）。当前 Web 运行策略是 `web-replica-temporary-allow-without-enforcing-or-consuming`：票券条件已归档并展示，但暂时允许直接通行，不强制也不扣除票券，不能宣称票券玩法已恢复。`199→599` 为 1 跳，`299→599` 为 `299→199→599`，`399→599` 为 `399→299→199→599`。

E54 起 36 个方向全部改为不可见触发区与穿越检测：34 个直接 `ZoningPoint` 方向使用原版 `triggerBox`，服务端在 20 Hz 移动 tick 中以移动线段检测穿越，到达投影使用 `source.bounds.min + hitPoint + delta - target.bounds.min`，随后在 `canOccupy` 搜索 24..720 的安全落点并避开目标触发区。`499↔410` 没有直接 `ZoningPoint` 行，Web 以 499 成员矩形与 410 周边 220 单位边界带近似，明确标为 `server-combined-zone-split-mapping`。所有 36 个方向均为 `visible=false` / `visibleInWorld=false`，不生成 `es_portal` / `ge_portal` 或程序化临时门，出生点不再出现堆叠门模型。地图抽屉仍可发送 `world.travel { worldId }` 沿相邻边逐站换图；兼容协议 `world.gateTravel { gateId }` 继续保留并通过 135 格元数据半径、邻接、1,500 ms 冷却与安全落点校验，但主界面按钮已隐藏，正常玩法由触发区驱动。自动换图与地图抽屉都会在事务中更新 `world_id/x/y`、移除旧 Zone 实体并加入目标 Zone，发送与 `session.ready` 同构的 `travel.arrived` 载荷并刷新两侧快照；角色资源、技能、经验与装备保持，重连后从持久化的目标 Zone 恢复。`findTravelPath()` 提供 BFS 最短逐站路径，实时游戏未开启全局直飞。E49 的 6 个 `es_portal` + 30 个 `ge_portal` 可见门、`F` 交互及 `portal-models` **9/9** / `portal-gates` **7/7** 报告只保留为历史实现快照；独立 `do_event_teleport` 事件链、传送门 UV/动画控制器、精确动态阻挡与跨重连冷却持久化尚未接入。

E52 后主入口不再使用领地卡片或大厅地图选择器：已有角色进入统一名册与 3D 舞台，新角色默认按种族推荐、可在建角表单显式切换三国任一新手村并以 `starterVillageId` 提交。E49 的历史 `output/playwright/tri-village-report.json` 仍为 **7/7**（86,246 B / SHA-256 `61BBEFC51D480D1E784AA886761C07DAFED1A5014B6C4ADB0E623FE7D07C0E03`；MD 1,362 B / SHA-256 `1A3F9C4E7DCE987BAED88E8386A993FC82AB50FDC9D7D23742D977EA7DF1579B`），证明三村经旧建角 UI 进入 Zone 199/299/399 及历史场景读数，出生点精确落在 `(1038,13035.6015625)`、`(18611.5,8133.400390625)`、`(3830,1375)`，出生偏差 `0.002 / 0.000 / 0.000`；该旧报告不证明 E52 新 3D 名册舞台。地图抽屉邻居（Zone 199：120/121/122/299/499/599；299：199/220/221/222/399/499；399：299/320/321/322/499）与到 Zone 599 的 1/2/3 跳路线、票券和组合区证据保持有效。旧 Zone 101/201/301 仍未独立运行；49 条客户端 Zone 档案中只有 17 条活跃可玩。

真实环境建筑、散布物与默认经典植被已由 `src/environment-assets.js`、`src/vegetation-layout.js`、`worlds.js`、`world-renderer.js` 与 `game-app.js` 接通。E62 沿用 E61 统一归档 `imports/gayax-environment.json` 为 **61,314,468 B / SHA-256 `8cded1b62aab346557ee1cd6fb2e32cd7c4106524a4e4cfd0637444de8849982`**，含 **626 个资产、1,269 张纹理、11,270 个子网格、1,039,923 个顶点、706,168 个三角**；失败资产与失败散布实例均为 `0`，可绘制散布 **`6126/6126`**。`src/nif-format.js` 严格解析 `NiRotatingParticles / NiRotatingParticlesData`，修复四元数顺序为 NIF `w,x,y,z → [x,y,z,w]`；`src/environment-mesh.js` 将活跃粒子初始姿态合成三平面静态透明卡片。`28` 个资产、`81` 个粒子子网格恢复，`object-ge-smoke` 为 `29` 个活跃粒子、`348` 顶点、`174` 三角、bounds max Y `582.025`。该实现是初始姿态静态三平面快照，不是动态 `NiParticleSystemController`，无重力、GrowFade、逐帧旋转/寿命/发射/排序，也未严格全量验证所有半透明候选绘制。TOB/GOB low-byte 四向旋转、bit15 轴切换、`transformB` 有效缩放及 `M_yaw × M_axis` 继续生效，6,136 条散布旋转全部解码，旋转贴地最大误差约 `2.49e-5`；`type6` 10 条为 portal/fire 诊断且不生成可见门，`type10` 636 条归档颜色/效果字段且不冒充网格。E62 入口镜头由 `resolveEntryCameraFraming()` 独立寻找附近可居住建筑簇，排除 `building-ge-tru-ston*` 等岩石资产；主线命中 3 栋建筑，目标 `(958.0333, 13275.3167)`、距离约 `466.4`、`source=environment-building-cluster`、`fidelity=web-replica-temporary`；无簇时回退 `spawn`/`spawnHeading`，该启发式不计地形或散布遮挡。主线地面 baseMap/detail/decal/lighting=`5/49/20/5`、failed `0`，近场实绘 36 栋建筑、7 棵树、96 个散布。E62 Chromium 环境/地表 **13/13**，覆盖三村、移动端与上下文恢复；199/299/399 近场实绘建筑 `26/5/2`、draw calls `46/90/17`（JSON 1,571,439 B / `56d7692b8be002728289533471078313e4475ed20d2c58b0eda6528df21144b0`，MD 1,165 B / `28da7e7ac35a0bc9f88c23a7494831aa1fd1d05dea16c06b868c6e9bbda65856`）；E61 的 `5/5/2`、`12/90/17` 与旧报告 `1,599,164 B / 816fa733...` 仅作历史。植被/散布 **19/19**（199/299/399/499 实绘 `5/7/5/0`、`drawElements` 中位 `88/370/155/23`）。有真实环境时临时陈设让位；`SPT/SpeedTree`、268 DDS、场景碰撞、动态粒子、阴影与六区全景 1:1 仍未闭合。

三村临时陈设历史回退由 `world-renderer` 按 `world.props` 从 `/api/village-prop-assets/*` 加载：14 个静态陈设资产形成 25 个 `web-replica-temporary` 实例（199/299/399 为 9/8/8）。历史 `village-props` Chromium **11/11**（报告 117,143 B / `c984a1e6694db1583863c175614aca741527d65ef7904fbf2dd0606a933a99a1`，MD 2,041 B / `a8f19a960485a2127c6a4a4631ed3c65ec7ff691ba0f61ff87229800d877f3b2`）仍作为 404 降级、上下文恢复与临时回退基线；正常三村已有真实 `environmentScene`，不再把临时陈设绘成主场景。

多 Zone 覆盖与换图审计（历史 JSON 128,573 B / `5ae6ec992c01fc0af76095ddd3515034d92ff5a3e1bb570f294612447fa35064`，MD 20,064 B / `862f32c5dbf242d5d40851d3c6985cecb2c97639a5413e0a94dec88e364241b4`）曾指出：6 个现代世界由 30 张旧区底图拼成 mosaic，覆盖率 `62.5/52.0833/62.5/100/45.4545/100%`，未覆盖区为程序化回退；16 对 AABB 重叠中 122/222/322 为独立祭坛、410 为独立世界，不能合并成单一全局网格；当时 34 个直接 `ZoningPoint` 门 0/34 位于自身 `triggerBox`、7/34 到达点落入平移矩形，换图尚未使用命中点 + `delta`。E54 已改为穿越原版触发盒并按命中点 + `delta` 投影，`499↔410` 仍为成员矩形/220 单位边界带近似，`120↔199` 约 261 单位边界偏差尚未消除。三村 800 兴趣半径内有 78/58/75 个可见实体，全量 15,621 实体固定种子重叠对由 29,750 经上限 120 松弛降至 18,303，LinkMob 95 个刚体组；截图堆叠不能解释为“全部刷到全局一点”。

## 实时战斗与成长闭环

`src/gameplay-engine.js` 将原版字段适配与临时补全规则严格分离；`GET /api/gameplay/rules` 返回 `source: "web-replica-temporary"` 的完整规则及对应原版字段清单：

- 原版输入：Item 的 `WeaponDamage/AttackDelay/AttackRange/ArmorAC`、槽位掩码、等级/种族/职业限制与资源加成；Mob 的 HP/AC/手攻/延迟/等级/`money`/`expMod`/掉落表；Skill 的逐职业学习等级与默认技能；`exp_guideline` 与 HP/MP/SP 成长表；阵营关系判断敌对性。
- 集中临时规则：徒手伤害与力量加值、武器攻击间隔和射程、护甲减伤 `min(0.65, armor/(armor+60))`、Mob 手攻/AC/延迟缩放、5% 落空与 5% 暴击 ×1.5、击杀经验 `round(12 × max(1, minLevel) × max(0, expMod) / 100)`、掉落按 `probability ∈ [0,100]` 独立百分比判定、技能伤害/治疗/MP/冷却/射程映射，以及满血满蓝满体力；升级不新增技能点。
- 攻击链路：`combat.attack`/`combat.skill` 经 20 次/秒限频、敌对/存活/距离/冷却/已学与 MP 校验后结算；`combat.event` 广播命中、暴击、伤害/治疗与目标剩余 HP。目标死亡后 `grantKillRewards()` 调用真实掉落和经验表，`applyCombatReward()` 在单个 `BEGIN IMMEDIATE` SQLite 事务中写入等级/经验/金币/HP/MP/SP、既有技能点与背包；`combat.reward` 以 `xp` 返回本次击杀经验、`xpTotal` 返回升级后的剩余经验。背包装不下时逐件加入 `skippedDrops[].reason = INVENTORY_FULL`，其余奖励仍原子提交。
- 装备与技能：`validateEquipItem()` 校验真实槽位、等级、种族、职业与双手互斥；HTTP 装备/卸下成功后服务端主动刷新在线连接并推送 `player.updated`。`skill.learn` 消耗 1 技能点并持久化 `learned_skills_json`，`player.updated` 返回完整战斗面板、资源、技能点与可学技能。
- 浏览器交互：桌面可点击画布目标或可见名牌选中目标；移动端将位移 `<9px` 的触摸视为轻触选怪、超过阈值才拖动镜头，并在 HUD 底部保留角色/背包/地图入口，避免被聊天、摇杆或技能栏遮挡。名牌只接收针对自身的点击，不拦截场景镜头拖动。
- 当前边界：敌对 Mob 已由 M7 接入真实 `PatrolNode` 路径优先巡逻与 hybrid AI：E49 已把 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 固定 8 槽受击求援及仇恨/接敌标记清理接入运行时；E54 增加 `level < 20` 低等级被动（不主动索敌、不响应未交战 LinkMob 求援，受击后仍反击）、手攻 `×0.08`、AC `×0.05`；E62 将总/实际伤害仇恨增量、`findMaxHateTarget`、`computeHateHvModStatus/Final`、目标失效重选、单次 `evade` 与 `spawn+0xb50` 推导接入运行态，玩家受击、死亡锁操作与安全复活可用；六态状态机仍为 Web 编排层，整体保留 `MOB_AI_SOURCE = "web-replica-temporary"`。`attributeByte=0`、目标状态标志 `0`、攻击者加成 `0` 仍为兼容默认，`NPCSample+0x10` 未导入，衰减主公式仍为 double；`checkNpcAggro2` 运行时映射、完整 `heartbeat`、普通求援事件队列、wimpy/flee、MET 施法链、16 Art 槽位、怪物技能与动态阻挡仍未闭合。角色/怪物已由 M8 接入蒙皮与核心 KF 动作，E40/M9/E44/E56/E57/E60/E61/E62 已接入装备驱动的真实 primitive 轮廓、装备 PNG 切换、非零颜色索引 GPU 乘法近似、武器/盾牌及已确认 key `5/6/7/9/10/16/17` 的 8 个非武器挂点，5 个恢复 NIF `135/189/294/305/307` 已完成控制器运行时、网格包与浏览器闭环；E62 主线确认 `attachmentMeshes=4 / weaponAttachmentActors=3 / selfAttachmentMeshes=2` 且附件错误 `0`，但无自动像素差断言。E54 另接脸部贴图、删除角色与 20 Hz 权威移动插值；Mob #649 已通过 NPC 手持长剑、击杀 5 件掉落与背包/SQLite/UI 回读探针，全量 1,314 个战斗人形中 334 个可生成 Web 手持附件，保证掉落人形怪还派生可渲染非武器附件，但其他非 primitive 骨架仍受限，保证掉落穿戴标为 `web-replica-temporary` / `B-inferred`；`weapon_ammo`、条件槽、原版精确颜色混合与索引 0 清除语义仍未完成，Mob 击败后的 2,200 ms 尸体滞留为 `web-replica-temporary`。

## PatrolNode 与 Mob 主动 AI

`imports/gayax-patrol-nodes.json` 由原只读稀疏 VMDK/ext3 中的 `PatrolNode.{frm,MYD,MYI}` 提取并校验三文件 SHA-256：1,829 行、229 路径、20 Zone，文件 340,605 字节、SHA-256 `5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc`。190 个非零 `patrolPathId` 刷点覆盖 184 个唯一路径键，190/190 命中、0 未命中，45 条旧路径未被当前可玩刷点引用。

`src/patrol-nodes.js` 提供查询与摘要，`src/mob-runtime.js` 按 Zone 服务端边界把节点全局坐标转换成世界本地坐标，并在刷点生成时为实体绑定路径。`src/mob-ai.js` 保留 `idle / patrol / wander / chase / attack / evade` 六态编排，`src/mob-ai-exact.js` 保存精确仇恨增量、HV 状态/最终系数、最高仇恨选择与 timing 推导；E49/E62 将可安全映射的分支接入 `src/mob-runtime.js`/`realtime.js`，整体仍为 `MOB_AI_SOURCE = "web-replica-temporary"` 的 hybrid AI：

- 有 `PatrolNode` 路径的实体优先按 `Serial` 顺序移动并遵守 `WaitTime`，包括 `guarding` 但带路径的刷点；无路径且 `positionType=randomwalk` 时围绕出生点 64 单位做确定性临时游荡。
- 原字段 `aggroRange / chaseRange / helpRange / runSpeed / wimpyRate / territoryRadius / patrolPathId` 保持可审计；`Mob.stats.met` 与 raw `aggroRange/chaseRange` 存在时，E49 按 `(100 + 1.5 × MET) × raw / 100` 精确缩放，缺失、`null` 或空串时回退旧区间规整（索敌 30–300、追击 60–900），`aggroRange=0` 仍为被动。E54 起 `MOB_AI_RULES.lowLevelPassiveThreshold=20`：`level < 20` 不主动索敌、不响应未交战 LinkMob 求援，Lv.20 起主动；受击后仍建立仇恨、追击与反击。`runSpeed` 截限 60–180、回巢 1.15 倍、目标重选、端点往返、三村 150 单位安全区、死亡与复活仍标为 `web-replica-temporary`。
- 服务端在 20 Hz 世界 tick 中对候选半径 1000 及已有仇恨的 Mob 执行 AI，把攻击意图交回权威 `handleMobAttack`；命中使用独立 `mobRandom`，不消耗掉落/奖励流。Mob 手攻乘 `0.08`、AC 乘 `0.05`，显示面板与服务端真实伤害共用缩放。受击与自动索敌建立 10 点初始仇恨，重复零增量不累加，已有目标被第二攻击者命中时只补仇恨；E62 将总伤害与实际伤害传入 `recordHostileAction`（`mob-runtime.js` 导入别名 `recordHostileHateAction`），目标建立/切换调用 `findMaxHateTarget`，并以 `computeHateHvModStatus` / `computeHateHvModFinal` 计算状态与最终系数；每 60 次 `stepAi` 衰减，缺失 MET 时跳过。目标死亡、失效或不存在合法候选时先解析既有仇恨节点再重选合法目标；无候选立即单次 `enterEvade`，清理目标/仇恨/接敌标志，不重复求援或攻击；`findMaxHateTarget` 默认拒绝 `0x2000`，运行时显式传 `0x2200` 以执行 battle 阶段 `0x200` 过滤。`attributeByte=0`、目标状态标志 `0`、攻击者仇恨加成 `0` 仍为显式兼容默认，`NPCSample+0x10` 未导入，主衰减公式仍为 double（float32/x87/FMA 顺序仅边界夹具）。LinkMob 受击仍按当前 Web 活跃成员顺序取前 8 槽、无距离检查求援；被攻击成员仍正常求援，跳过 NPC 职责、evade 与未交战低等级被动成员，空闲成员切目标、已战斗成员只补仇恨。跨图、死亡、脱战与重生清理玩家仇恨、目标、接敌标志与求援抑制；`evade` 中受击不重新接敌。`spawn+0xb50` 由 `Math.trunc(runSpeed)` 推导，`positionType=fixed/statue` 减 `10000`，缺失 `runSpeed` 时显式使用兼容默认并记录 `compat-missing-run-speed-default-0`。
- 玩家生命归零后进入死亡锁，拒绝移动、攻击、技能、NPC、商店、任务、传送与学习；3 秒后自动或到期手动在当前地图安全出生点满 HP/MP/SP 复活，并获得 2.5 秒保护。`player.died`、`player.respawn`、`player.respawned` 与 `player.updated` 驱动前端遮罩、倒计时和操作锁。
- 知识证据与运行时边界：原版 `heartbeat` 顺序、`battle_list`、60 tick 仇恨衰减、`check_npc_aggro2` 完整公式、`find_max_hate_hv`、`do_event_help`、LinkMob 8 槽、`npc_shout_help/yell`、wimpy/flee、Templar 治疗窗口与 16 个 MobSample/Art 槽位已通过 `zoned` 反编译恢复。E49 已接入 MET 范围缩放、初始/重复仇恨、60 tick 衰减、LinkMob 受击求援及状态清理；E62 接入总/实际伤害仇恨增量、`findMaxHateTarget` 重选目标、状态/最终系数、目标失效单次 `evade` 与 `spawn+0xb50` 推导。当前仍未闭合：多项兼容默认与 `NPCSample+0x10` 系数、double 与 float32/x87/FMA 精度边界（样例 `rawHate=833, met=0, statusMod=1, finalMod=10` 得 `1` vs `0.49999997`）、`checkNpcAggro2` 运行时 `type/consider/flags/faction` 映射、完整 `heartbeat`、普通求援事件队列、wimpy/flee（`pureVitHp`、`spawn+0x1b8` 未闭合）、MET 施法概率/完整 `number1_100()`/16 Art 槽位及原版 LinkMob 8 槽顺序。怪物技能、`ti_node +2` 动态阻挡与地形落点修正仍未接入。

## NPC 对话、商店交易与任务沙盒

`src/npc-gameplay.js` 把真实原版引用与 Web 补全规则严格分层，规则源固定为 `web-replica-temporary`：

- 真实数据：NPC 身份与位置来自 `NPCSpawn → SpawnGroup → Mob`；行为台词来自 21 条 `NPCSay` 与 GBK `string_npcsay.txt`（269 条源文本，100 个正概率槽位解析 99 个；`1005101` 无 Mob 引用）；商品归属来自 2,783 条 `Goods` / 119 个 `MerchantID` 与真实 `Item.cost`；任务锚点来自 `QuesterID 1–10`（10 个实体均在 Zone 199）。活动刷点中共有 541 个带职责实体，11 个承担多职责；伊昆同时具有 `merchantId=21` 与 `questerId=1`。
- 明确缺失：提取包没有 `Merchant` 数据行、`Item + 0x3c` 到命名折扣列的映射，也没有 `NewQuest`/`NewQuestStep` 数据表，且可玩区 `QuestProviderID=1` 为 0。反汇编恢复的 60/10 槽容量、价格公式结构、9 种任务输入与 12 任务槽只作为证据与边界展示，不冒充已恢复原版业务。
- 当前临时规则：NPC 交互距离 180、动作限频 12 次/秒/连接；买入严格取 `Item.cost`，单次 1–10 件；卖出 `max(1, floor(Item.cost × 0.25))`；唯一任务 `sandbox-frontier-trial` 为击退 3 只敌对 Mob，奖励 120 金币 + 80 经验。所有值与证据说明由 `NPC_GAMEPLAY_RULES` 和 `GET /api/gameplay/rules` 暴露。

实时协议：`npc.interact` → `npc.dialog`；`shop.buy` / `shop.sell` → `shop.updated`；`quest.list` / `quest.accept` / `quest.turnIn` → `quest.updated`（`sync / accept / progress / ready / turnIn`）。服务端在每次动作前重新校验目标存活、当前 Zone runtime、职责、距离与限频；客户端只提交目标、物品、数量或任务 ID，不提交价格、奖励或结果。

`buyFromMerchant()`、`sellInventoryItem()`、`acceptQuest()`、`turnInQuest()` 与击杀推进均使用 SQLite `BEGIN IMMEDIATE`。击杀奖励、掉落和任务进度同事务提交；背满导致掉落回滚时任务进度一起回滚。`shop.updated` 的买卖响应统一用 `goldDelta` / `goldTotal`，前端成交提示兼容旧 `earned` 字段但不再显示 `+0 金`。NPC 弹层具备焦点记忆/恢复、Tab 焦点陷阱、背景 `inert`、重复交互守卫、重渲染滚动保持与 390×844 移动端触控尺寸；交易、任务和对话共享“交易 / 任务 / 对话”入口。

工作台 `/workbench` 的“NPC / 商店 / 任务证据归档”区展示职责分布、`QuesterID 1–10`、Merchant 21 全部 24 项货架、21 组 NPCSay 原文、缺失表边界与临时任务卡；系统资料库地图卡同时显示各区真实巡逻路径/节点/刷点组、49 项 Zone 档案、17 节点/18 边/36 方向传送网、票券与组合区证据及三村卡。历史工作台验收为 **12/12**（`workbench-npc-archive-report.json` 130,651 B / SHA-256 `293205da495da1383d5784a2a6dda542d30d5ce4be88bb3c908845467709a7fa`；MD 1,943 B / SHA-256 `9ef40c5e1a2d353e7529af89acce2ba04fa6b1450d9bffbc70b5881421dfc72d`），桌面与 390×844 移动端无横向溢出及网络/控制台错误，并验证 49 项 Zone 档案（17 活跃/29 旧版并入/1 仅服务端市场/2 名称占位）。游戏内 M6 主流程历史验收为 Chromium **11/11**：桌面真实 NPC 台词、24 项货架、三杀任务、买卖与重连持久化，移动端弹层/任务抽屉及滚动无溢出，详见 `docs/M6-NPC-SHOPS-QUESTS.md`；M7 的 E49 **9/9** 同样降级为历史报告，E54 低等级被动、受击反击与缩放见 `docs/M7-MOB-AI.md`。

## 角色与怪物 3D 资产管线

`scripts/import-gayax-character-assets.js` 读取 7 个原客户端角色 GRS 包，执行容器层与资源层解码并归档 106 个 NIF、156 张 PNG、163 个 DDS。`src/nif-format.js` 解析 NetImmerse 4.2.1、LOD 节点、`NiTriShape`、材质与文本属性、Alpha 和纹理引用；浏览器契约 `public/character-mesh-format.js` 定义 `gayax-static-mesh-v1`：

- 只选择 LOD0/LOD1 中带外部 base 纹理的网格；玩家保留全部互斥服装/发型 primitive，同时在预设中写入 `adventurer` 白名单与隐藏组。怪物通常只保留角色本体网格。
- 源 NIF 的 `(x,y,z)` 以保手性映射 `(x,z,-y)` 转为 WebGL Y-up；UV 原样保留，上传纹理时设置 `UNPACK_FLIP_Y_WEBGL=false`。
- 法线在节点世界矩阵下使用真正的旋转逆转置；`m1038` 的 19 个 NaN 哨兵顶点与 34 个引用三角形被剔除并在元数据记录。其余越界 match group、NaN 包围球和 `m1099` 内嵌 `NiPixelData` 保留为证据边界。
- 输出 106 个模型包（11 玩家角色各有 HQ/MQ 变体，84 个怪物）、202 个 LOD、1,213 个 primitive、255,127 个顶点、273,947 个三角形与 158 张可服务 PNG（2 张由 DXT5 DDS 回退转换）。`m1100` 源 NIF 无外部 base 纹理网格，保留空模型包。
- Alpha 阈值读取独立字节而非 `flags >> 8`；当前 `p0001` 的真实阈值是 `0x80=128`（归一化约 0.502），旧原型曾误读为 50。GLSL 对 `!gl_FrontFacing` 翻转法线以支持原版双面标记。

浏览器按八种族/性别映射玩家模型，按 Mob `model` 映射 `mXXXX`/`pXXXX`。`public/world-renderer.js` 以模型/材质缓存、纹理合批、UV/法线/Alpha 属性与索引绘制网格；缺失或旧角色明确回退到代理模型并计入诊断，不冒充原版资源。`/workbench` 的模型贴图区同步展示同一归档的统计、4 张原版 PNG 抽样与 95 行索引。相机采用恢复的原作第三人称环绕参数：水平 FOV 80° 按宽高比换算垂直 FOV，默认距离 680、高度偏移 236、俯仰 0.19948、近远裁剪 3/30000，并沿目标到机位射线执行地形碰撞。

`scripts/import-gayax-character-animations.js` 与 `public/skeletal-animation.js` 接入 95 个原版 KF 动画束：2,176 个 KF、90,056 条轨道、174,688 个数据块；106 个蒙皮模型、202 个 LOD、1,191 个蒙皮 primitive、22 个刚性挂件与 253,918 个蒙皮顶点。运行时按 WXYZ 四元数、平移/缩放轨道与骨骼层级构造姿态，使用 `C * BoneWorld_anim * bindMatrix * C^-1` 生成列主序调色板，经 `RGBA32F` 纹理和 `texelFetch` 在顶点着色器中完成四权重 GPU 蒙皮。核心动作共 590 个入口：`idle 94 / move 90 / walk 89 / attack 90 / cast 43 / hit 90 / death 94`；缺失动作按显式回退链处理或保留绑定姿态。

E54 接入脸部贴图：`public/character-face-format.js` 以 `textureId = 256 + (model - 1) * 16 + face` 映射 11 个玩家模型、39 张脸页，经 `/api/character-assets/faces/NNNN.png` 提供，仅替换 `Head` 槽材质而不是覆盖整件服装；默认男/女验脸为 `0256.png` / `0272.png`。角色移动由 `src/movement.js` 恢复原版 HP 百分比跑速表（`50/70/84/100`，默认基准 `100`），服务端 20 Hz 权威积分，浏览器以 120 ms 延迟、最多 6 个样本插值；`client-entry-flow` 实测平均 `100.36` 单位/秒、移动帧占比 `1`、帧中位 `99.39`、最大帧间隔 `33.9ms`。

首次接入时曾把整个 `pose` 对象误传为 `computePrimitivePalette()` 的矩阵数组，并由空 `catch` 吞掉异常，导致调色板全零、模型顶点塌缩不可见；现已改由 `updateActorPaletteTexture()` 把完整 `pose` 交给 `fillActorPaletteData()`，由 helper 显式校验并读取 `pose.worldMatrices` 调用 `computePrimitivePalette()`，同时把错误写入 `animationErrors` 并加入 `fillActorPaletteData` 单测与真实像素可见性断言。M8 Chromium 为 **9/9 PASS**，隐藏角色绘制后模型区域变化 261,373/360,000 像素（72.6%）；工作台为 **6/6 PASS**。完整证据见 `docs/M8-SKINNING-ANIMATION.md`。

当前模型边界：绑定姿态模型包仍是稳定静态输入，蒙皮与 7 类核心 KF 在运行时应用；TBC/二次切线用线性/球面近似，每顶点最多 4 权重，135 个顶点发生截取。玩家保留全部命名 primitive，由装备 lookcode 切换互斥轮廓并替换装备 PNG；非零颜色索引已进入 WebGL 片元着色器按 `web-replica-temporary` / `gpu-multiply-approximation` 做乘法近似；武器/盾牌与 key `5/6/7/9/10/16/17` 的 8 个非武器 `Dummy_*` 挂点均经 `actorModel * boneWeb` 渲染（`web-replica-temporary` / `B-inferred`），原版 `replace/multiply/diffuse` 精确混合、索引 0 清除语义与材质参数组合仍未闭合。基础默认 8 组仍由 `web-replica-temporary` 策略提供，`lookcode.txt` 基础预设虽已归档并候选合成但尚未应用；E61/E62 后 248/248 装备 NIF 均可解析，5 个恢复模型 `135/189/294/305/307` 已完成控制器运行时与浏览器闭环，`weapon_ammo`、条件槽、逐件精确轴向/尺度仍未完成。

### 装备外观协议与运行时（E40/M9）

原服务端 `ItemBase + 0x04` 保存 32-bit lookcode：bits `0..1` feature、`2..7` objectColor、`8` trans、`9..10` sound、`11..13` effect、`14..21` texture、`22..31` model；物品实例 `+0x16` 为 `1..63` 时覆盖 bits `2..7`。`itemid_to_lookcode` 将值写入 `spawn + 0xc0 + slot*4` 的 32 槽数组；`0x30` 携带 `spawnId + 32×u32 lookcode`，`0xaf` 只携带 `spawnId + activeWeapon` 并重放既有 lookcode。主动武器组为 `0 -> 槽0+1`、`1 -> 槽2`、`2 -> 槽3+4`；`Item.slot` 是 22-bit 槽位掩码，而 `slot_number` 只在 `bag` 分类下表示 1..10 容量。

客户端 `lookcode.txt` 有 73 条记录，运行时按 22 个 dword 解析；22 个视觉槽依次覆盖 Hair/Head/Ears/Beard/Body/Legs/Hands/Feet/Robebody/Longskirt/Shortskirt/Gloves01..03/Boots..Boots3/Surcoat/Mantle/Hood/All。模型选择器 `<100` 使用 primitive 预设表，`>=100` 使用物品 NIF；动态颜色分为 `hairBeard33`（槽 1/4）、`body65`（槽 0/2/3/5..20）与 `slot21_17`（槽 21）。当前 lookcode 引用的物品 NIF 在 `Resource/item.grs`，约 40 件 `ge_*`/`es_*` 独立装备 NIF 在 `Resource/TObjects/objects.grs` 及 `objects_png/dds.grs`；`TObjects` 28 个 GRS 已全量归档并导出 14 个历史回退陈设，真实环境另由 `gayax-environment.json` 恢复，两条资源链不能混同，`look_model/look_texture` 到 `TObjects` 组与 NIF 的最终装备 join 尚未闭合。

该协议现已部分进入 Web：`src/appearance.js` 提供 lookcode 编解码、32 槽构建、22 视觉槽解析、26 项 primitive 预设、三套颜色表与武器挂点规则；`src/lookcode-presets.js` 将 `lookcode.txt` 73 条确定归档为 19 块（8 职业块 36 条、11 种族/性别块 37 条），按 B 级推断做 `race-gender-base + class-overlay` 候选合成并输出逐槽来源与告警，但 `runtimeApplied: false`（`ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED`），不覆盖当前可见部件。`src/appearance-assets.js`、`src/appearance-mesh.js` 与导入器归档 **248 个 Item NIF、112 张 PNG**；E57 通过 `APPEARANCE_NIF_PARSE_OPTIONS` 启用 6 类控制器/数据块后达到 **248/248 可解析、0 unsupported**、2,568 blocks / 356 shapes / 46,069 vertices / 51,522 triangles（`121/126` 缺纹理；`136..139` 由 DDS 派生）。`src/character-appearance.js` 从在线装备派生 `appearance`、`weaponAttachments[]` 并附带基础预设候选诊断，`src/realtime.js` 在入场、重连、装备/卸下与连接刷新时同步给自身、快照及广播。`public/world-renderer.js` 以 `includeAllPrimitives` 保留全部命名部件，按 `visibleGroups` 过滤互斥组，按 `selectorTexture` 绑定 `/api/appearance-assets/textures/NNNN.png`，并通过 `resolveActorDynamicColors()` 把已解析的非零颜色索引映射到可见组，在片元着色器光照前按 `texel.rgb * uDynamicColor` 做 `gpu-multiply-approximation` 片元染色；E44 又通过 `/api/appearance-assets/meshes/NNNN.json?texture=NNNN` 获取 `gayax-equipment-mesh-package-v1`，以 `actorModel * boneWeb` 把 `weapon_L/R`、`weapon_2hand`、`weapon_range` 附件挂到 `Dummy_weapon_l/r` 与 `Dummy_shield`，含 alpha blend 的附件按实际世界位置参与透明排序；不再固定 `adventurer`，装备/卸下后的轮廓、贴图、动态颜色与武器/盾牌变化均已通过像素断言验证。

当前尚未闭合：`weapon_ammo` 无确定挂点；E62 主线角色初始装备计数为 `attachmentMeshes=4 / weaponAttachmentActors=3 / selfAttachmentMeshes=2`，挂点含 `Dummy_weapon_l/r`、`Dummy_shield`，模型 `249/116/101` 均 ready/GPU 且附件加载/错误 `0`；主线无自动装备像素差断言，默认 34 距离下小件装备仍可能不醒目。隔离探针在 Zone 499 `(12500, 9500)` 经真实 API、`:memory:` SQLite、GPU/骨骼与 Chromium 像素验证：`294/305/307` **16/16**，changed/strong `2480/814`、`5564/2503`、`4131/2919`；R046 `135/189` **12/12**，节锤 `19234/7569`、圆月盾 `4259/2822`；清空后均回 baseline `0/0`（`294` 单通道最大 1 噪点）。E61 的 `2619/934`、`5610/2528`、`4133/3036` 与 `19382/7231`、`4162/2755` 仅作历史读数。`305` 运行时求值 8 primitive / 4 Billboard / 4 UV / 4 Alpha（392 顶点/620 三角），`307` 为 12/4/8/4（360/592），`294` 为 12 primitive/12 Billboard/12 Path（203/206），三者绑定 `Dummy_weapon_r`。Path 仅平移且无 bank/roll；Billboard 非 `0/1` 为全向近似；内嵌 `NiPixelData` 未支持；未知/条件 key 槽继续输出诊断。key `5/6/7/9/10/16/17` 已接入 8 个 `Dummy_*` 挂点，但仍未完成逐装备原版局部轴向/尺度、条件分支与 11 个透明附件网格逐件验收。精确颜色混合、索引 0 清除、`TObjects` 装备 join、`lookcode.txt` 基础预设最终应用、槽 `22..31`、`0x83` payload 与外部 framing 仍未闭合。NPC 保证掉落与 3D 舞台已派生并绘制非武器附件，但其他非 primitive humanoid 仍未完整覆盖。不能写成“完整原版换装”或原版二进制封包兼容。

R-055 当前装备观察：角色抽屉显示真实挂载名 `1039 节锤`，自身装备高亮默认 `0.64` / 近景 `0.82`，并增加装备聚焦/复位相机；`equipment-view-smoke.mjs` **10/10**，聚焦 changed/strong `267,952/123,126`、复位漂移 `1,296/462,400`。该验证只覆盖当前角色、`1039 节锤` 与聚焦视角，不能外推全物品/动作/默认距离；`weapon_ammo`、条件槽、内嵌 `NiPixelData`、Path bank/roll 与逐件原版轴向/尺度仍未闭合。

### E63 低延迟战斗反馈、渲染预算、骨骼热路径、装备高亮与 UI 图标（当前）

- **战斗反馈 v3**：`public/combat-feedback.js` 导出 `COMBAT_FEEDBACK_READABILITY_MODE='web-replica-readable-vfx-v3'`、`WEB_COMBAT_FEEDBACK_TIMELINE_MS=320` 与 `WEB_COMBAT_FACTOR_PROVENANCE='web-readable-accelerated-art-timeline'`。Art 31 原始延迟 `400/750/2900 ms` 映射为约 `44/83/320 ms`，伤害跳字 `webDelayMs=0`；`pendingVfx` 显形时按目标当前屏幕投影重算，样本名字牌移动 `168.8 px` 后命中偏差 `0 px`；`clear()` 同时清理 DOM/帧/WAV 定时器。移除 `.combat-fx-layer` 的 `isolation: isolate` 后原版黑底 PNG `screen` 混合恢复，普攻/火命中 near-black `0.001/0.0025`；`combat-feedback-smoke.mjs` `status=passed`（无 `assertions` 数组），Art 31 cast/hit `10,457/7,357`、`13,435/9,231`，WAV `fire_cast1/fire_hit2` 返回 `200/206`，移动端跳字 `20.28 px`、槽位回收 `0`。v3 是 Web 可读性加速而非原版时序，精确事件帧/3D 粒子/morph/内嵌 DDS/缺失音效仍未闭合。
- **渲染面与骨骼热路径**：`world-renderer.js` 以 3.6M 像素预算、1.2M 像素 + DPR<1.5 的 MSAA 门槛和 `1440×900/DPR1` 预计算画布尺寸避免重复布局读取，样本 `1,296,000 px / antialias=false`。`skeletal-animation.js` 提供 `createSkeletalSamplingScratch()` / `buildSkeletalPoseInto()`，热路径原地复用采样、pose 与调色板缓冲；`ACTOR_POSE_UPDATES_PER_FRAME=2`，其余角色记 `actorPoseBudgetDeferred`，无高亮时跳过候选排序。`runtime-performance-smoke.mjs` **14/14**：静置 `88.34 FPS`、移动 `122.89 FPS`、均速 `100.58`、逐帧 P05/中位/P95=`100/100/103.9`、loop P95 `4.9 ms`、Long Task `0`；战斗基线/战斗期 `29.96/29.97 FPS`、loop P95 `5.8 ms`、render P95 `4.2 ms`、`actorPoseUpdates.max=2`。样本只代表本机 1440×900 无头 Chrome，无头战斗夹具约 30 Hz，不外推低端/MSAA 跨机/移动/WAN/高密度/长时。
- **装备高亮**：角色抽屉列出真实挂载名 `1039 节锤` 并确认真实网格进入 GPU；自身装备高亮 `0.64/0.82`，聚焦相机 `yaw=-π / pitch=0.14 / distance=15 / heightOffset=7.25`，复位恢复原镜头。`equipment-view-smoke.mjs` **10/10**，聚焦 changed/strong `267,952/123,126`、复位漂移 `1,296/462,400`；边界见上文 R-055 装备观察。
- **原版 UI 图标**：`Resource/Lang/936/uidata.grs`（`15,916,169 B / ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c`）归档为 4 组 13 张 `320×320` 图集 / 1,300 个 `32 px` 单元；`src/ui-icons.js` 解码 `0x00GGSSRC`，`public/ui-icons.js` 生成 CSS sprite，`game-app.js` 接入背包、当前装备、快捷栏与技能列表；`GET/HEAD /api/ui-icons/manifest` 与白名单图集路由拒绝未知组/页与路径穿越，`0x10000` 等占位返回 `null`。图标 API/解码 **8/8**、壳层 **1/1**，`ui-icons-smoke.mjs` 覆盖 6 张装备卡/8 个背包项/6 个响应，未做 1,300 单元逐格自动像素矩阵。
- **验证与产物**：定向渲染/骨骼/挂载 4 文件 **69/69**、战斗/UI/壳层 4 文件 **25/25**、18 个 JS `node --check`；全量 Node **549 tests / 548 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=68004.4381`），唯一失败仍为既有外部 VMDK `zoning-points.test.js:106` 的 `1887 !== 1909`，不得写全绿。`runtime-performance-report.json` 94,016 B / `6c0c769911356d847ab8909365a3e314462d78a220ce1fc78e23f9f13de9b5b7`；`combat-feedback-browser-report.json` 48,701 B / `43f499f22c0df28e2f54be66ab66dc4b1935fd54eb469cfb822403c048e58de2`；`equipment-view-report.json` 20,803 B / `78f5fe88172e2660403cf7f568692c5029c2905874f669028b09c7c41e7cb67d`；`ui-icons-report.json` 3,969 B / `c0e87c77085d76b817d5232b3bd623c3b6a72bec78241bd5cff9d199081ebcd4`；`imports/gayax-ui-icons.json` 11,047 B / `a326265c2d8c99a706bada297b94dade81b046f4196d4ad2e567dc7b9b6453c3`；`r055-full-node-tests.log` 51,244 B / `23ea831cfc44181e60bbd42693c12f69aadd78d680d9a8d7deeb407e5f2d78ac`。详见 [R055-COMBAT-FEEDBACK-PERFORMANCE-EQUIPMENT.md](R055-COMBAT-FEEDBACK-PERFORMANCE-EQUIPMENT.md)。

### E62 运行时清单、入口构图、可读 VFX、装备运行态与 Mob 仇恨（历史基线）

- **清单与热路径**：`src/environment-assets.js` 与 `src/server.js` 的 `/api/environment-assets/manifest` 去除重复 `records`、缓存序列化 Buffer 并返回 `Cache-Control: public, max-age=300`；本机响应约 `27,542,510 B → 4,141,506 B`（减少 84.96%，约 6.65×）。`src/mob-runtime.js` 缓存 `resolveMob`、战斗统计与 NPC 外观，空世界/无 Mob runtime 跳过初始化；`mob-presentation-spacing.js` 以数值网格优化站位查询，优化前后站位 SHA 相同。清单缓存与客户端/Mob 热路径来自不同采样，不能当作严格 A/B 因果实验。
- **性能与移动**：`runtime-performance-report.json` **12/12**：静置 `98.37 FPS`、gap p95/max `19.8/35.4 ms`、loop p95/max `19.2/34.1 ms`、render p95/max `18.3/33.7 ms`、慢帧 18、Long Task `0`；移动均速 `99.41`、逐帧 P05/P50/P95/max=`95.22/100/100/101.52`、`skippedFrameCount=0`、预测最大超前 `0 ms`、`predictionClockAligned=true`、首输入约 `7.9 ms`、Long Task `0`。主线 `r054-main-port-live-report.json` 真实 UI 登录 `demo_player / 123123`（Lv.100、Zone 199），移动持续均速 `99.66`、窗口 `96.257`、方向对齐 `1`、预测/权威最终一致、Long Task `0`。压力调度仍记录 `droppedSteps=11 / droppedMs=563.6936`，主线审计期间约 `6 步 / 328.9 ms`；首次进入 Zone 499 同步物化暂停约 `0.41 s`；无头主端口 rAF 中位数约 `33.4 ms`（`29.94 Hz`），不可写成 60 FPS，也不外推低端硬件、移动端、WAN 或长时认证。
- **入口构图与地面**：`public/world-renderer.js` 的 `resolveEntryCameraFraming()` 保留 `CreateLocID heading` 作为角色朝向，独立搜索附近可居住建筑簇并排除 `building-ge-tru-ston*` 等岩石/地貌资产；主线命中 3 栋建筑簇，目标 `(958.0333, 13275.3167)`、距离约 `466.4`，`source=environment-building-cluster`、`fidelity=web-replica-temporary`，无簇时回退 `spawn`/`spawnHeading`。主线地面 baseMap/detail/decal/lighting=`5/49/20/5`、failed `0`，近场实绘 36 栋建筑、7 棵树、96 个散布；`environment-render-report.json` **13/13**，199/299/399 近场建筑 `26/5/2`、draw calls `46/90/17`。该入口构图是 Web 启发式，不计算地形/散布遮挡，不是原版相机公式。
- **战斗 VFX/跳字**：`public/combat-feedback.js` 导出 `COMBAT_FEEDBACK_READABILITY_MODE='web-replica-readable-vfx-v2'`，放大原版 PNG 并增强亮度/对比度、描边、光晕、核心渐变、屏边安全区与跳字；`public/game.css` 强化字号、描边、徽章与生命周期。隔离 `combat-feedback-browser-report.json` `status=passed`（无 `assertions` 数组）：普攻 `-16` / `0003_01.png` changed/strong `15014/11331`；Art 31 `0065_00 → 0026_00 → 0027_00` / `-20` / `2500 ms` / cast `2612/1871` / hit `11232/8132` / WAV `fire_cast1`、`fire_hit2`（200/206）；reduced-motion `27765/22274`；移动端跳字 `20.28 px`、徽章 `9.6 px`、斩击框 `70.3906 px`、`recoveredSlots=0`。主线技能 19/普攻/技能 41 伤害 `37/29/32`，目标 HP `63/100`、`34/100`、`2/100`，首反馈 `16.9/24.6/22.1 ms`，均记录 `readability=web-replica-readable-vfx-v2`；三次后仍剩 `2 HP`，**未完成主线击杀**。该模式是 Web 可读性增强，不是原版固定管线；尚无高密度/持续 VFX 激活时的专门 FPS/帧耗时认证，CSS 多重 `drop-shadow` 与混合模式仍有 GPU 成本风险。
- **装备运行态**：主线初始 `attachmentMeshes=4 / weaponAttachmentActors=3 / selfAttachmentMeshes=2`，挂点含 `Dummy_weapon_l/r`、`Dummy_shield`；`249/116/101` 模型均 ready/GPU，网格/纹理请求 200，加载与错误 `0`。主线近景截图可人工核对武器/盾牌，但无自动像素差断言，不能外推所有物品/视角；隔离探针与控制器边界见装备章节。
- **Mob 运行态与 timing**：`src/mob-runtime.js` 将总/实际伤害传入 `recordHostileAction`（导入别名 `recordHostileHateAction`），目标建立/切换调用 `findMaxHateTarget` 与 `computeHateHvModStatus/Final`，每 60 tick 衰减；目标死亡/失效先解析已有仇恨节点再重选，无合法候选立即单次 `enterEvade` 并清空目标/仇恨/接敌状态；`findMaxHateTarget` 默认拒绝 `0x2000`，运行时传 `0x2200`。`spawn+0xb50` 由 `Math.trunc(runSpeed)` 推导，`positionType=fixed/statue` 减 `10000`，缺失 `runSpeed` 回退 `compat-missing-run-speed-default-0`。`attributeByte=0`（`compat-approximation-default-0`）、目标状态 `0`、攻击者加成 `0` 仍为显式兼容默认，`NPCSample+0x10` 未导入，主公式仍为 double；完整 `heartbeat`、普通求援队列、wimpy/flee、MET 施法槽位与怪物技能未闭合。
- **验证**：全量 Node **535 tests / 534 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=121752.4322`），唯一失败为既有外部 VMDK 漂移 `zoning-points.test.js:106` 的 `1887 !== 1909`，不得写成全绿；Chromium 性能 **12/12**、主线 `checks` **18/18**、环境 **13/13**、扩展装备 **16/16**、R046 **12/12**、战斗反馈 `status=passed`（无 `assertions` 数组）。全量日志 `r054-full-node-tests.log` 49,888 B / `de4eb6329a70ad483ce059d9e67da859b9e3826cbbea97400c10d8d8e0ddc128`。详见 [R054-RUNTIME-PACING-COMBAT-VISIBILITY.md](R054-RUNTIME-PACING-COMBAT-VISIBILITY.md)。

### E61 预测时钟、Art 精确反馈、环境粒子与扩展装备（历史基线）

- **预测时钟**：`public/predicted-movement.js` 以 `state.at = Math.max(previousAt, now)` 保证预测只前进不回拨；`public/game-app.js` 的帧步进与快照校正共用当前渲染帧 `predictionClockTimestamp`（优先 `state.lastFrameAt`），快照校正不再调用 `stepPrediction`，修复快照/rAF 交错造成的单帧速度 `215–310` 的突发加速。性能探针 **12/12**：静置 `104.16 FPS`、gap p95/max `20.9/22.1 ms`、loop p95/max `7.2/14.4 ms`、render p95/max `6.3/11 ms`；移动 `116.96 FPS`、均速 `100.21`、逐帧速度 P05/P50/P95/max=`100/100/100.13/107.82`、预测最大超前 `0 ms`、`predictionClockAligned=true`、丢帧 `0`、首输入 `11 ms`、Long Task `0`。服务端压力调度仍有 `droppedSteps=38`、`droppedMs=1971.07`，单机解锁帧率样本不外推全硬件、移动端或长时认证。
- **Art 反馈**：`visualstart` 为延迟，`visualend` 为持续时间，统一按服务端 `500 ms` heartbeat 脉冲窗口解释。有 bullet 阶段元数据为 `server-cast-ticks-nominal-delay`，无 bullet 空阶段为 `web-replica-empty-bullet-placeholder`，`start/charge/end` 等其他阶段仍为 `web-replica-ordered-fallback`；`hit` 使用 `500 ms` 脉冲上界，PNG 帧间隔仍为 Web 推算。`recastWindow` 只在 `src/combat-art.js` 计划中计算/暴露，运行时冷却仍由 Web 固定 cooldown 控制，未强制校验 Art `downtime/recastingtime`。`Art 3001` 无原版 VFX，主线技能 41 用 `0003_01..04.png` 显式回退。战斗反馈报告 `status=passed`，无 `assertions` 数组：Art 31 `0065_00 → 0026_00 → 0027_00`、`-20`、`2500 ms`、WAV `fire_cast1 / fire_hit2`（200/206），普攻 `-16`、闪避、暴击 `-15`、玩家受击 `-17`、reduced-motion `31104/25728` 与移动端 `390×844` 通过；`SkillID → magic ID` 仍 `B-inferred`，精确事件帧、3D 粒子、morph、内嵌 DDS 与部分音效未闭合。
- **环境粒子**：严格解析 `NiRotatingParticles / NiRotatingParticlesData`，NIF 四元数按 `w,x,y,z` 读取并转内部 `[x,y,z,w]`；测试覆盖恒等、输入 `[half,0,0,half]`（数学上 Z 轴 90°）与 `hasVertices=false → null`，源码另有 `vertexCount > 65_535 → null` 防护但无独立越界测试。活跃粒子初始姿态合成三平面静态透明卡片；不是动态 `NiParticleSystemController`，无重力、GrowFade、逐帧旋转/寿命/发射/排序，也未严格全量验证所有半透明候选绘制。
- **扩展装备**：`294/305/307` 经真实 API、`:memory:` SQLite、GPU/骨骼与 Chromium 像素闭环，扩展探针 **16/16**；R046 `135/189` 复跑 **12/12**。全部绑定 `Dummy_weapon_r`，清空回 baseline `0/0`（`294` 单通道最大 1 噪点）；保存边界为 Path 仅平移无 bank/roll、Billboard 非 `0/1` 全向近似、`NiPixelData` 未支持、条件槽/`weapon_ammo`/逐件轴向尺度未闭合。

### E57 权威地形预测、控制器装备恢复与技能证据（历史基线）

- `src/terrain.js` 生成每区缓存的 `terrain-forbidden-rle-v1` 快照；`src/realtime.js` 将其放入 `movementRules.terrainCollision`，`public/game-app.js` 在入场与换图载荷中刷新，`public/predicted-movement.js` 调用 `public/terrain-collision.js` 避开权威 `tinfo & 0x80` 禁格。入口 **18/18**，Zone 399 `forbiddenCount=1673855 / runCount=5733`，移速均值 `100.17`、首输入 `40.3 ms`、raw gap p95/max `33.5/33.6 ms`、主循环 p95/max `9/9.3 ms`。
- `src/appearance-mesh.js` 与导入器共用 `APPEARANCE_NIF_PARSE_OPTIONS`，恢复 135/189/294/305/307 的静态几何；`src/appearance.js` 的 unsupported 名单清空。M9 附件探针 **10/10**，新增 `scripts/r046-recovered-equipment-probe.mjs` **10/10**，节锤/圆月盾经真实 API 与 GPU 像素链路验证。
- `src/spell-evidence-format.js` 与 `scripts/import-gayax-spell-evidence.js` 归档 `art.dat`（3,899 槽 / 3,888 非占位）与 `spellsound.txt`（109 条有效映射）；所有 Skill/Art/Magic/Sound 调用、字段到资源与播放时序保持 `not-evidenced`。完整证据与边界见 [R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md](R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md)。

### E56 技能帧序、附件、移动预测与性能（历史基线）

- `public/combat-feedback.js` 按 `magicAsset.frames[]` 推进原版 PNG 帧并清理帧计时器；`startMagicFrameSequence(..., delayMs)` 在 `delayMs + frameDurationMs` 后才切换第二帧，修复延迟爆点在隐藏期跳过首帧。`magic-assets-smoke` 验证 `0176_00 → 0176_01`、`0074_00 → 0074_01`，错误 0；映射仍为 `B-inferred`，3D 粒子/morph/DDS/事件帧/音效未接入。
- `src/character-appearance.js` 与 `src/npc-appearance.js` 为 key `5/6/7/9/10/16/17` 输出可渲染附件，且 NPC 保证掉落同样派生；`character-stage.js` 同时等待/统计数据集武器与非武器附件。Zone 499 带就绪附件的战斗人形 actor `1,540 → 1,635`，新增 3,270 条就绪非武器附件；附件浏览器探针 **10/10**、GPU 附件 `2 → 10 → 2 → 10`。
- `src/realtime.js` 新增 Mob 快照增量缓存；100 Actor 热路径缓存复用、预载微基准约 7.5×、外观解析约 3.22×、待机姿态约 1.48×；客户端预测共享边界、障碍与 `moveBlockedX/Y`，入口移动帧比 `1`、速度均值 `99.9`、首输入 `43.6 ms`。
- `src/magic-assets.js`/`public/magic-assets.js`/导入器提供 220 NIF、594 PNG、621 DDS 归档与白名单 API；`SkillID → magic ID` 仍为 `B-inferred`。完整证据、原版 `EffectManager` / `FUN_00428c10` / `OUT_OF_RANGE` 对照与边界见 [R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md](R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md)。

### E55 性能、战斗反馈与外观叠加层（历史基线）

- `public/skeletal-animation.js` 新增 `createPrimitivePalettePlan()`、`computePalettePlanInto()` 与无分配 `multiplyMatrix4RowOffsets()`，`buildSkeletalPose()` 不再逐节点创建 `subarray()`；`world-renderer.js` 以 `WeakMap` 缓存 primitive 调色板计划、复用 scratch，并缓存静态包围球、视锥裁剪与预载扫描键；静态场景记录另有 `WeakMap` 元数据缓存，失败资产以 `Set` 缓存，CPU profile 中 `collectSceneModelEntries` 样本显著下降。
- `public/game-app.js` 主循环缓存视口尺寸，名牌/传送标签仅在文本、位置或显隐变化时写 DOM；诊断发布失败不打断 RAF。`public/combat-feedback.js` 固定槽位消费 `combat.event`，切图、退出与 `pagehide` 清理槽位和计时器；普攻实测 `-16` + slash，火控制 `skillId=20` 实测 `-20` + projectile + burst，动画结束后活动槽位为 0。
- `world-renderer.js` 对装备 overlay 使用独立 `CHARACTER_MODEL_OVERLAY_ALPHA_STATE = { cutoff: 0, mask: false, blend: true, opacity: 1 }`，将可见 overlay 纳入透明 pass，按需请求/等待/重试纹理，并分别统计 `appearanceOverlayRequested*/Actors/Layers/DrawCalls`。
- `src/appearance.js` 将 `model=0 || texture=0` 装备归为 `ITEM_LOOK_HAS_NO_GEOMETRY` 并拆分 `visual-slot-missing-geometry / attribute-only-accessory / non-visual-slot`；E56 已将 key `5/6/7/9/10/16/17` 的附件接入同一姿态骨骼绘制管线，无几何装备继续显式诊断。
- 审查修复：`computePrimitivePalette()` 兼容普通数组；overlay-only 可独立绘制；新增 `nonWeaponAttachmentRecordCount` 区分原始记录数与逻辑附件数；E57 后 248 个 NIF 全部可解析。
- 装备 overlay 最新 Chromium 报告 `m9-appearance-probe-report.json` 为 16,935 B / `e7a220eafd2c229854c030df8c53e141a8db76e0fba75ad2d23b46810a41534c`，`星辉旅者` 橙色护甲像素 **1,406 → 147 → 1,404**，差分 **10,114 / 1,064 / 10,139**、控制 **1,490**，实际 overlay **9 actors / 28 layers / 28 draw calls**；战斗反馈最新报告 `combat-feedback-browser-report.json` 为 1,507 B / `d200e407e95544d316d3ad37c239bd3d255448817d5aee8c4af0385cbece41c2`。此前 `1,384 → 118 → 1,385`、`7/22/22`、`15,470 B / 5ddfbe11...` 与 `1,405 → 143 → 1,480`、`2/10/10` 均标为历史复跑。
- E55 定向 **80/80**、`skill-effects` Chromium **12/12**、全量 **407/406/1** 均作为历史；E56 审查修复后魔法/反馈定向 **13/13**，全量 **441/440/1**（`duration_ms=124948.4614`，唯一失败仍为 VMDK `1887 B ≠ 1909 B`）。

## HTTP 与实时接口

M1 接口继续保持：

- `POST /api/register`、`POST /api/login`、`POST /api/logout`
- `GET /api/worlds`、`GET/POST/DELETE /api/characters`（创建支持 `starterVillageId` 可选推荐与显式三国覆盖，拒绝 `worldId`/客户端坐标；`DELETE /api/characters/:id` 校验归属，在线返回 `409 CHARACTER_ONLINE`，离线级联删除并返回 `{ok:true, deletedCharacterId}`）
- `POST /api/tickets`
- WebSocket `session.redeem`、`input.move`、`chat.send`、`ping`、`combat.attack`、`combat.skill`、`skill.learn`、`world.travel`、`world.gateTravel`、`player.refresh`、`player.respawn`、`npc.interact`、`shop.buy`、`shop.sell`、`quest.list`、`quest.accept`、`quest.turnIn`

新增真实内容与库存接口：

- `GET /api/reference`：七系统聚合计数、地图 17 区明细、成长表样本及差异审计，顶层含完整 `patrol`（1,829 节点 / 229 路径 / 190 命中引用），另含 `summary.npcEconomy` 与完整 `npcArchive`（NPCSay、职责、Merchant 21 货架、Quester 锚点、缺失表与临时任务边界）。
- `GET /api/mobs`、`GET /api/mobs/:id`：Mob 定义检索/详情，详情附 `npcSay`。
- `GET /api/skills`、`GET /api/skills/:id`：Skill 定义与八职业门槛。
- `GET /api/items`、`GET /api/items/:id`：Item 分类/关键词检索与真实定义。
- `GET /api/worlds/:worldId/content?spawnLimit=1..500`：返回真实传送点、限量刷怪组与 `travel.node/neighbors`，附 Mob 名称与路线证据；Zone 410 额外返回完整客户端地形的对齐、统计、grass 摘要与真实预览，其他区域为 `null`。
- 上述世界内容接口同时返回已导入地形的尺寸、禁止格统计、高度范围、原文件路径和派生 PNG。
- `GET /api/worlds`：每个世界附小型 `clientTerrain` 对齐摘要，Zone 410 含坐标尺度、高度比较、`t bit7` 对照和 grass 计数。
- `GET /api/character-options`、`GET /api/character-init`、`POST /api/character-preview`：认证后的真实建角选项、完整归档与预览计算；`character-options` 同时返回 `starterVillages`、`travel` 与 `gameplayRules`。`character-preview` 接受 `starterVillageId`，返回 `origin`、真实默认装备 `appearance` 与 `stageWorld`。
- `GET /api/characters/:id/stage`：认证并校验归属后返回 `{ character, appearance, world }`，供统一角色名册的 3D 舞台展示当前装备外观与最后位置地形。
- `GET /api/travel-network`：返回三国新手村、17 个传送节点、18 条边、36 个方向元数据（ZPID、triggerBox、delta、票券）、`webDerivedEdges=0` 与节点邻接。
- `GET /api/gameplay/rules`：返回 `GAMEPLAY_RULES`、`mobAi` 数值、原版字段/`PatrolNode` 映射与 `web-replica-temporary` 临时补全规则。
- `GET /api/characters/:id/initialization`：返回角色真实初始化快照；旧占位档案明确返回 `null`。
- `GET /api/character-assets/manifest`、`GET|HEAD /api/character-assets/models/:id.json`、`GET|HEAD /api/character-assets/animations/:id.json`、`GET|HEAD /api/character-assets/textures/:name.png`、`GET|HEAD /api/character-assets/faces/NNNN.png`：按正则白名单提供模型清单、模型包、动画束、贴图与 39 张脸页，不暴露整个 `imports` 目录。
- `GET /api/portal-assets/manifest`、`GET|HEAD /api/portal-assets/meshes/(es_portal|ge_portal).json`、`GET|HEAD /api/portal-assets/textures/(es|ge)_portal_0[01].png`：提供原版静态传送门模型清单、两个 NIF 转换网格包与 4 张白名单 PNG，供 `es_portal`/`ge_portal` 门渲染与 404 回退使用。
- `GET /api/village-prop-assets/manifest`、`GET|HEAD /api/village-prop-assets/meshes/:assetId.json`、`GET|HEAD /api/village-prop-assets/textures/:file.png`：提供三村临时陈设的 14 个静态网格包、35 张 PNG 与来源/布置元数据，按 manifest 白名单和路径约束读取；`world-renderer` 已通过该 API 将 25 个实例真实绘入 WebGL，`village-props` **11/11** 验证 GPU 上传、纹理、404 降级、上下文恢复与像素差。
- `GET /api/appearance-assets/manifest`、`GET|HEAD /api/appearance-assets/nifs/:id.nif`、`GET|HEAD /api/appearance-assets/textures/:id.png`、`GET|HEAD /api/appearance-assets/meshes/:id.json?texture=NNNN`：按 `\d{1,4}` 白名单提供装备外观摘要、NIF、PNG 与 `gayax-equipment-mesh-package-v1` 网格包；网格路由保留 400/404/422 语义（非法 texture、缺失模型、未来不可解析 NIF）。E57 manifest 实测 `parsedItemNifs=248`、`unsupportedItemNifs=0`，并提供 32→22 槽、26 项预设、3 组主动武器、3 套颜色表、基础预设归档（73 条/19 块、`runtimeApplied: false`）及 `webIntegration`（`connected=5`、`unresolved=6`），不开放任意 `imports` 路径。
- `GET /api/client-terrain`：返回原客户端 Zone 100、410 的区块边界、641×641 高度统计、`t/lay` 结构统计与派生 PNG（可用时含 `w`），以及 Zone 101/410 `grass`、Zone 403 `f` 统计和派生 PNG。
- `GET /api/client-terrain/assets/:key.png`：按导入元数据白名单返回真实 grass 图集 PNG。
- `GET /api/client-map`：返回地图包哈希/条目、39 个 `.tob` 覆盖与类型分布、Zone 410 PNG/DDS 头和 30 条记录。
- `GET /api/client-map/assets/base410.png` / `.dds`：按导入元数据白名单返回原始底图资源。
- `GET /api/client-detail`：返回 30 Zone detailinfo、268 detail DDS、76 decal、19 lg、30×100 `lay` 区块与候选混合说明。
- `GET /api/client-detail/assets/(detail|decal)/:key.dds`：按归档白名单返回真实 detail/decal DDS，拒绝任意路径。
- `GET /api/inventory?characterId=`：返回背包并关联 Item 定义。
- `POST /api/inventory/equip`：校验槽位、等级、种族、职业、拥有关系与双手互斥，成功后主动推送在线角色更新。
- `POST /api/inventory/unequip`：卸下指定槽位，回滚双手状态并主动推送在线角色更新。

实时服务端事件为 `player.updated`、`player.died`、`player.respawned`、`combat.event`、`combat.reward`、`skill.learned`、`travel.arrived`、`npc.dialog`、`shop.updated` 与 `quest.updated`；除原有快照、聊天和阶段事件外，攻击/技能动作受每秒 20 次限频，NPC 动作受每秒 12 次限频。`session.ready`、`player.updated`、公开实体与快照始终携带 `appearance`（可显式为 `null`）；装备/卸下会更新自身并广播 `world.snapshot`。`session.ready` 与 `player.updated` 含 `dead`、`respawnAt`；`session.ready` / `travel.arrived` 的 `movementRules.terrainCollision` 携带 `terrain-forbidden-rle-v1`。

## 持久化与实时

SQLite 继续保存账号、会话、票据、角色、初始化快照、聊天和库存，并为角色增加 `skill_points`、`learned_skills_json`；旧档案技能列表为空时从 `initial_state_json.skillIds` 回填。NPC 任务新增 `character_quests`（主键 `character_id + quest_id`，状态 `active / ready / rewarded`、`progress_json` 与时间戳）及 `(character_id, status)` 索引。角色运行态在每 5 秒、停机、断线、传送、治疗、技能学习、击杀与 NPC 交易时保存。

击杀奖励与任务进度由 `applyCombatReward()` 单事务保存角色进度、背包物品和 `character_quests`；买卖与任务接取/领奖各自在事务内提交并回滚异常。传送先用 `teleportCharacter()` 写入目标 Zone/安全落点，再切换内存运行时。`session.ready.mobs` 与 `world.snapshot.mobs` 按连接兴趣半径裁剪；在线玩家集合仍完整发送，重连从 SQLite 恢复所在 Zone、位置、任务、金币与背包。

## 已知限制

- 已生成 15,621 个加权/LinkMob 活动刷点并支持整组重生，且可被玩家攻击/击杀并结算掉落与经验；NPC 原版台词展示、真实 Goods 商店买卖与临时三杀任务已接入。M7 已接入 1,829 节点/229 路径的真实 `PatrolNode` 巡逻、hybrid 主动索敌/追击/攻击、受击、死亡锁操作与安全复活；E49/E54 已接入 MET 范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽求援、Lv.<20 被动、未交战低级 LinkMob 跳过、手攻 `×0.08` 与 AC `×0.05`。E62 已将总/实际伤害仇恨增量、`findMaxHateTarget`、`computeHateHvModStatus/Final`、目标失效重选、单次 `evade` 与 `spawn+0xb50` 推导接入运行态；`attributeByte=0`、目标状态 `0`、攻击者加成 `0` 仍为兼容默认，`NPCSample+0x10` 未导入，主衰减公式仍为 double。状态机仍是 Web 编排层，整体保留 `web-replica-temporary` 标记；`checkNpcAggro2` 运行时映射、完整 `heartbeat`、普通求援事件队列、wimpy/flee、MET 施法链、16 Art 槽位、怪物技能、事件触发链、动态阻挡、地形落点修正，以及银行/强化/打造/绑定/公会/摊位等其余 NPC 职责尚未实现。
- 性能与入口构图仍有边界：E62 将 `/api/environment-assets/manifest` 本机响应由约 `27,542,510 B` 降至 `4,141,506 B`（-84.96%）并缓存 5 分钟，性能样本静置 `98.37 FPS`、移动均速 `99.41`、Long Task `0`，但服务端压力调度仍记录 `droppedSteps=11 / droppedMs=563.6936`（主线审计增量约 `6 步 / 328.9 ms`），首次进入 Zone 499 同步物化暂停约 `0.41 s`，无头主端口约 `29.94 Hz`，且尚未在持续 VFX 激活期间专门测 FPS/帧耗时。入口镜头 `environment-building-cluster` 是 `web-replica-temporary` 启发式，不计地形/散布遮挡，不是原版相机公式；主线真实角色三次攻击后目标仍剩 `2/100 HP`，本轮未验证击杀/掉宝闭环，隔离 smoke 也不证明击杀或平衡。
- 客户端 Zone 100 的 `h/w/t/lay`、Zone 410 的可玩世界对齐 `h/t/lay/grass`、Zone 101 `grass` 图集区域与 Zone 403 `f` 样例已解码并展示；`w/f` 回退已确认，`g` 与其余客户端区到可玩世界的对应、grass profile 选择与植物名称尚未完成。E54 已把 30 区 detailinfo/detail/decal/lg/lay 归档中的 detail/decal 候选 A 接入 WebGL2，E60 又接入 `lg` 槽位语义；但原版精确 `ColorOp/AlphaOp`、decal RGB、`.tob` 叠点与像素 UV/翻转仍未闭合。可玩 3D 世界碰撞继续使用原服务端 height/tinfo。
- 环境粒子当前是活跃粒子初始姿态的三平面静态透明卡片，不是动态 `NiParticleSystemController`；未模拟重力、GrowFade、逐帧旋转、寿命、发射器或粒子排序，也未严格全量验证所有半透明候选绘制。`object-ge-smoke` 的 29 粒子几何已恢复，但动态粒子、场景碰撞、动画、阴影、`SPT/SpeedTree`、268 DDS 与六区全景 1:1 仍未闭合。
- 4 个可玩区域缺少完整 height/tinfo（Zone 220/320 只有高度，Zone 120/520 无源文件），保持无地形状态。
- 3D 角色舞台和建角预览当前只保留真实地形背景（`terrain-only`），移除门、陈设、环境/植被/室内场景与障碍层以突出人物肖像；这属于 `web-replica-temporary` 展示选择，不是原版大厅布局或完整世界画面 1:1。原版外观滑条到模型/材质的逐项映射、三村批量 `101/201/301→199/299/399` 的独立动态实跑与完整入世握手抓包仍未完成；详见 [M10-LOGIN-LOBBY-CREATION.md](M10-LOGIN-LOBBY-CREATION.md)。
- 原版角色/怪物已接入 NIF 网格、PNG 贴图、核心 KF 动画与 NiSkin 蒙皮；7 类动作之外的浏览器动作与 TBC 插值近似未完成。E40/M9/E44/E56/E57/E60/E61/E62 已将 248 个 Item 外观 NIF/112 张 PNG、32 槽 lookcode、22 槽可见组、装备贴图、非零颜色索引的 GPU 乘法近似、武器/盾牌及 key `5/6/7/9/10/16/17` 的 8 个非武器挂点接入登录/装备/重连、NPC 与 WebGL2 渲染，且 248/248 NIF 可解析；5 个恢复模型 `135/189/294/305/307` 已完成控制器运行时模块/网格包与真实浏览器闭环。E62 主线确认 `attachmentMeshes=4 / weaponAttachmentActors=3 / selfAttachmentMeshes=2`、加载/错误 `0`，但无自动装备像素差断言，不能外推所有物品/视角；隔离探针 **16/16** 与 **12/12** 仅证明对应资源、API、SQLite、GPU、骨骼与像素链路。`lookcode.txt` 73 条/19 块已完成候选合成归档但 `runtimeApplied: false`。仍保留 `weapon_ammo`、Path bank/roll、Billboard 非 `0/1` 全向近似、`NiPixelData`、条件槽、逐装备原版轴向/尺度、原版精确颜色混合与索引 0 清除、装备 `TObjects` join、基础预设最终应用与其他非 primitive humanoid 边界。
- 建角属性、HP/MP/SP、默认装备/技能/法术书/快捷栏与阵营、三国新手村投影、逐站传送、装备限制、技能学习/施放、掉落/经验升级与成长表联动、NPCSay 展示、Goods 买卖和临时任务沙盒已实现；原版精确命中/伤害/掉落/技能效果/击杀经验公式、旧 Zone 101/201/301 独立运行、成长表冲突调用语义、`Merchant`/`NewQuest`/`NewQuestStep` 缺失数据与完整原版商店/任务链仍待完成。
- **测试状态**：E63 现行全量 Node 为 **549 tests / 548 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=68004.4381`），唯一失败为既有外部 VMDK `zoning-points.test.js:106` 的 `1887 !== 1909`，不得写成全绿。Chromium：性能 **14/14**、战斗反馈 `status=passed`（无 `assertions` 数组）、装备近景 **10/10**、UI 图标冒烟通过（6 张装备卡/8 个背包项/6 个响应）。E62 历史全量 **535/534/1**、主线 `checks` **18/18**、环境 **13/13**、扩展装备 **16/16**、R046 **12/12**；E61 **521/520/1**、E60 **512/511/1**、E57 **453/452/1**、E59 **495/494/1**、E58 **479/478/1**、E56 **441/440/1**、E54 **388/387/1**、E53 **344/343/1**、E52 **339/338/1**、E51 **327/327** 均按历史基线阅读；历史 Chromium 报告按各轮证据保留。完整证据见 `docs/R055-COMBAT-FEEDBACK-PERFORMANCE-EQUIPMENT.md`、`docs/R054-RUNTIME-PACING-COMBAT-VISIBILITY.md`、`docs/R053-RUNTIME-PACING-FEEDBACK-FIDELITY.md`、`docs/R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md`、`docs/R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md`、`docs/M10-LOGIN-LOBBY-CREATION.md`、`docs/ENVIRONMENT-LAYOUT.md`、`docs/M6-NPC-SHOPS-QUESTS.md`、`docs/M7-MOB-AI.md`、`docs/M8-SKINNING-ANIMATION.md`、`docs/M9-EQUIPMENT-APPEARANCE.md` 与 `docs/VILLAGE-PROPS.md`。
- 当前 Mob 已按兴趣裁剪，但同图玩家集合仍完整发送；扩大玩家规模前仍需玩家空间分区。
- 单进程 SQLite 适合开发；生产部署需拆分认证、世界协调、存储、监控与备份。
