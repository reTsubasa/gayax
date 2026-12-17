# M2 真实数据导入验收

日期：2026-12-15

## 本轮目标

优先完成 GRS 与真实服务端数据导入，替换原创占位内容；不凭字段名或经验值补写未确认的游戏内容。

## 完成内容

### GRS 与客户端资源

- 确认 GRS header、目录项、真实大小异或规则、16 字节哈希和 Park–Miller 密钥流。
- 验证种子 `0x6fd9418`，密钥表为 16,384 个 32 位小端值（64 KiB）。
- 导入 `lang/936` 文本、`dats` 数据表、26 张帮助图片、39 个 Zone 元数据以及 Zone 高度块。

### 服务端 MySQL

原始只读镜像中 `/var/lib/mysql/NewWorld` 的表已提取到：

`imports/gayax-server/mysql/NewWorld/`

解析结果：

| 表 | 记录宽度 | 有效行数 | 用途 |
| --- | ---: | ---: | --- |
| Item | 882 | 11,761 | 物品玩法与外观属性 |
| Mob | 1,990 | 4,350 | 怪物属性、掉落、AI 基础字段 |
| SpawnGroup | 46 | 32,069 | 全服刷怪组；17 个可进入 Zone 中保留 16,629 个 |
| NPCSpawn | 77 | 107,559 | 可进入 Zone 刷怪组关联 56,549 条 |
| Portal | 31 | 42 | 传送点坐标与半径 |
| ZoneData | 341 | 55 | 世界边界、原点、模式与说明 |
| Location | 151 | 47 | 服务端地点 |
| ObjectSpawn | 17 | 2,378 | 物件刷点 |
| Goods | 21 | 2,783 | 商店商品 |
| Skill | 2,087 | 65 | 八职业学习等级、上限、图标与原始描述 |
| NPCSay | 424 | 21 | ID/巡逻/激动/战斗/逃跑等事件文本与待机动画 |

关键校验：

- `Item.MYD` 长度严格等于 `11761 × 882`。
- `Mob.MYD` 长度严格等于 `4350 × 1990`。
- 每个 `.MYD` 长度都必须是解析记录宽度的整数倍，否则导入失败。
- 记录首字节为 MyISAM 状态位；有效行为 `0xff`。
- 列数据偏移为 `recpos - 1`，字符字段按 EUC-KR 解码，中文名由本地化字符串表覆盖。
- FRM interval 区提供真实 ENUM/SET 标签，例如 Item `category=weapon`、`slot` 位标签与 Mob `position_type`。

### 内容与引用

- 17 个可进入 Zone 均有服务端 `ZoneData`。
- 16,629 个刷怪组全部位于对应服务端边界内。
- 56,549 条怪点关联全部指向现有 Mob 定义，缺失数为 0。
- `Item` 11,761 条与 `base.dat` 11,761 条记录总数一致；物品 ID 重合计 10,055，怪物 ID 重合计 2,110。
- `base.dat` 当前只导入记录 ID，没有把外观/动画字段猜作战斗数值。
- HP/MP/SP 与三类回复表各保留 200 行；`exp_guideline.txt` 完整保留 1–200 共 200 行（1–100 有值，101–200 为 `null`），不再在 107 行截断。
- 本轮新增 `level.sql` 100 行、`warlevel.sql` 201 行、`skill.sql` 1001 行；`CharDev.sql` 作为 47 张表、0 条 INSERT 的旧 schema 证据保留。
- 八职业/八种族名称、`lookcode` 别名与外观记录数、性别文本以及 `strdef.txt` 原文描述顺序冲突已进入 `characterReference`。

### 运行时接入

- 可进入世界改由 `ZoneData` 的 `x_min/y_min/x_max/y_max` 构建坐标域。
- 出生点改为 `x_org/y_org/z_org` 减去边界最小值后的 Zone 本地坐标。
- 新增 Item 查询、Zone 传送点/刷怪组内容 API、库存查询与基于真实槽位掩码的装备/卸下 API。
- 新增 `/api/reference`、Mob/Skill/Item 检索 API、真实刷点运行时与大厅七系统资料库；Zone 321/322 地形补齐至 13 区。
- 移除了角色升级时无来源的 `90 + level * 10` 最大生命公式；职业成长联动完成前不伪造属性。

## 导入产物（M2 初始快照）

- 输出：`imports/gayax-content.json`
- 大小：30,720,697 字节
- SHA-256：`0e9acfd24cc53d2a716a948c7542d7bdda8f5c98b3d721f34de89374235502c2`
- 清单：`imports/gayax-content.manifest.json`

重建命令：

```powershell
npm run import:client
npm run import:content
```

## 自动化验收

```powershell
npm test
```

当时 M2 验收为 15 项通过。历史全量基线：E44 **42/220**、技能分类轮 **48/248**、E49 **51/274**、E51 **61 文件 327/327**、E52 **339/338/1**、E53 **344/343/1**、E54 **388/387/1** 均作历史。E59 历史全量 Node（`--test-concurrency=2`，`duration_ms=158476.7236`）为 **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍是既有 `zoning-points.test.js:106` VMDK 描述符 `1887 B ≠ 1909 B`；现行 E60 全量为 **512/511/1**（同一既有 VMDK 失败），本章 14 文件定向 **127/127**。当前覆盖已扩展到 `ZoningPoint` 自动触发区换图、detail/decal 地表、**625 网格/1,233 PNG** 环境与 6,108 可绘制散布、旋转与缩放、`type6/type10`、Art 3,889 记录与 54 WAV、角色/怪物资源、KF 蒙皮、建角/删角/脸部贴图、移动插值、刷点重生、Lv.<20 被动与手攻/AC 缩放等链路。

新增覆盖：

- MySQL 5.0 FRM 版本、列数、类型和 interval 标签。
- Item/Mob/SpawnGroup/NPCSpawn 固定行宽与真实样本值。
- Item 1001（刀）：价格 3790、伤害 17–21、装备槽位掩码 3、英文 `Knife`、源韩文名 `나이프`。
- Mob 1（百年小鸡）：等级 40–42、HP 90、伤害 99–109、11 个掉落实体。
- Zone 120：服务端边界 1040×2250，出生点本地坐标 `(585, 1890)`。
- Zone 120 的 82 个刷怪组全部位于边界内，关联 Mob 全部可解析。
- 内容 API 与真实 Item 槽位校验：`刀` 可装备到 `weapon_L`，不可装备到 `neck`。

## M2 当时尚未完成（后续状态见文末）

> 以下清单保留 M2 初始验收时的边界。后续 M3–M7 与 E49 已接入真实角色初始化、带贴图 NIF 模型、玩家战斗/装备/技能/掉落/成长、17 图逐站传送与三国新手村、真实 NPC 台词、Goods 买卖、一条临时三杀任务，以及 `PatrolNode` 真实巡逻和 hybrid Mob AI；当前仍缺的内容见文末快照与 `SYSTEMS-REFERENCE.md`。

- 客户端最终贴图/模型渲染、物件/桥梁碰撞与 `ti_node +2` 动态阻挡。
- Mob AI 已进入 hybrid 阶段：E49 接入 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽求援及状态清理；`checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链/16 Art 槽位、怪物技能、动态阻挡、地形落点修正和其余服务 NPC 业务仍未完成。刷点加权/LinkMob、真实 `PatrolNode` 巡逻、玩家战斗/经验掉落已接入。
- `CharBaseStatus` 行数据、种族/职业/性别驱动的建角初始化和可执行成长公式。
- 技能、任务、NPC 对话、商店购买、交易与跨 Zone 迁移。
- 当前 Mob 已按兴趣半径裁剪；大规模同图玩家集合仍需空间分区。

## 当前增量快照（2026-12-16，E54）

> 环境归档（E59 建立，E60 沿用）：**61,254,863 B / SHA-256 `1972bc63c6983960a7b527769d94040f05b955f72983960b31d48e15098811b9`**，含 **625 网格、1,233 PNG、11,189 子网格、1,017,747 顶点、695,080 三角**、6,108 可绘制散布物与 5,649 经典植被；环境/地表 **13/13**、植被/散布 **19/19**（SwiftShader）。Art 归档为 **3,889 行 / 152/153 visual / 54 WAV**；E59 历史全量 Node **495/494/1**，E60 现行全量 Node **512/511/1**、本章 14 文件定向 **127/127**。E54 的 607/1,208 与旧浏览器读数仅作历史（E54 当时记录为 58,650,757 B / `744bab45...`、全量 388/387/1）。传送 36 个方向仍为不可见 `triggerBox` 自动换图与零可见门模型，`type6` 10 条为 portal 诊断且不生成可见门，`type10` 636 条为颜色/效果实体；下方 E49 段保留为历史快照。

- 输出：`imports/gayax-content.json`，schema v6
- 大小：31,018,491 字节
- SHA-256：`f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`
- 地形：13 区，24,442,765 高度采样、14,713,287 静态禁止格
- 刷点：15,621 个初始活动实体（15,308 普通组 + 98 LinkMob 组/313 成员），541 带职能 / 15,080 未标，支持整组重生
- 巡逻与 AI：`PatrolNode` 1,829 节点 / 229 路径 / 190 引用刷点全部命中；hybrid 主动索敌/追击/攻击、受击、死亡锁与安全复活已接入；E49 接入 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减与 LinkMob 8 槽求援
- NPC/商店/任务：NPCSay 21 组 / 269 条中文源文本 / 正概率槽位 99 个已解析（缺 `1005101`）；Goods 2,783 条 / 119 个 MerchantID，Merchant 21 有 24 项；`QuesterID 1–10` 共 10 个实体均在 Zone 199。`Merchant`、`NewQuest`、`NewQuestStep` 原始数据行缺失，成交价与三杀任务均标 `web-replica-temporary`
- E49 历史传送快照：`ZoningPoint` 归档仍固定 110 原始行 / 17 字段 / 17 条活跃双向边 + 1 条 `499↔410` 组合区映射（17 节点/18 边/36 方向），`webDerivedEdges=0`；三村到 599 为 1/2/3 跳，票券暂不强制/扣除。E49 旧实现为 6 `es_portal` + 30 `ge_portal` 可见门与 `F` 交互（旧 `portal-models` 9/9、`portal-gates` 7/7）；E54 已改为 36 方向不可见触发区，按 `triggerBox` 穿越与命中点 + `delta` 投影自动换图，零可见门模型，`499↔410` 以成员矩形/220 单位带近似，当前 `portal-gates` **6/6**。
- TObjects 与陈设：`imports/gayax-tobjects.json` 已全量只读归档 28 个 GRS、5,029 个条目、757 NIF、1,911 PNG、2,160 DDS、139 SPT、14 TXT、48 GOB，`TOBJECTS_JOIN_UNRESOLVED`；据此导出 14 个共享陈设资产、4 个源包、35 张 PNG、89 个带贴图子网格、6,135 顶点、5,475 三角（444 个无基础槽贴图子网格跳过），为三村形成 25 个 `web-replica-temporary` 临时实例（9/8/8，`collisionApplied=false`、`blocksMovement=false`）。三村陈设已真实绘入 WebGL 并通过新拓扑 `village-props` **11/11**（`status=passed`）：Zone 199/299/399 渲染 8/7/7 个模型，实例命中 9/9、8/8、8/8，实体门 6/6、6/6、5/5，全部 `hasGpu=true`，网格/PNG 请求 200；正常/降级 720×450 差分为 `144,278/324,000=44.53%`（差≥12）、`107,350/324,000=33.13%`（差≥28）、平均绝对通道差 28.00；拦截 8 个模型为 404 时 Zone 199 9/9 实例安全跳过并记 `VILLAGE_PROP_MESH_NOT_FOUND`，WebGL 上下文丢失 1307 ms 重建且无额外 GPU 请求，移动端 390×844 仍命中 9/9。报告固定为 JSON 117,143 B / SHA-256 `c984a1e6694db1583863c175614aca741527d65ef7904fbf2dd0606a933a99a1`、MD 2,041 B / SHA-256 `a8f19a960485a2127c6a4a4631ed3c65ec7ff691ba0f61ff87229800d877f3b2`；落点仍非原版布局，`ObjectSpawn` join 未闭合。
- E59 环境快照：`scripts/import-gayax-environment.js` 生成 `imports/gayax-environment.json`（61,254,863 B / `1972bc63...8811b9`）与 manifest（44,851 B / `29d52654...321eaf4`），含 625 网格、1,233 PNG、11,189 子网格、1,017,747 顶点、695,080 三角；6,108 可绘制散布实例、5,456 经典树与 193 草，6,136 条散布旋转全部解码。E59 SwiftShader Chromium 环境/地表 **13/13**（199/299/399 绘制 `5/5/2`）、植被/散布 **19/19**（植被 `5/7/5/0`）。E54 的 607/1,208、6,028、`55/13/10`、`29/11/13/2` 与 `211/163/163/1` 均仅作历史；SPT/268 DDS/碰撞/动画/阴影仍未完成。
- 技能分类：65 条 Skill 全有 `skillRuntime`；42 条原表开放记录为 23 主动 + 13 被动 + 3 系谱 + 1 未确认 `62` + 2 系统专用 `79/80`，可学习 40；23 个主动映射仍为 `web-replica-temporary`，不可施放技能稳定返回 `SKILL_EFFECT_UNRESOLVED`。
- E54 验证：最终全量 **388 tests / 387 pass / 1 fail**（`--test-concurrency=2`，`duration_ms=302995.0656`，唯一失败既有 VMDK 漂移）；战斗/传送定向 **86/86**；`client-entry-flow` **17/17**、建筑/地表 **13/13**、植被/散布 **19/19**、`portal-gates` **6/6**、`gameplay-teleport-integration` **4/4**。E49 的 51/274、83/83 Chromium、旧门模型 9/9、实体门 7/7、M7 9/9、建筑 10/10、植被 12/12 均仅作历史。
- 在线复核：正式 `3000` 当前源码可访问，`/api/health` 返回 17 个可玩世界；`/`、`/workbench` 与 `demo_player` 登录可用；鉴权 `/api/travel-network` 为 17 节点/18 边/17 条直接 ZoningPoint 边 + 1 条组合区映射、`webDerivedEdges=0`；陈设 API 为 14 资产/35 贴图/89 个带贴图子网格，传送门 API 为 2 模型/4 贴图。
- 测试基线：E44 42/220、技能分类 48/248、E49 51/274、E51 327/327、E52 339/338/1、E53 344/343/1 均作历史；E54 最终全量 Node 为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**。
- 详细七系统与 M6/M7 结论：[SYSTEMS-REFERENCE.md](SYSTEMS-REFERENCE.md)、[M6-NPC-SHOPS-QUESTS.md](M6-NPC-SHOPS-QUESTS.md)、[M7-MOB-AI.md](M7-MOB-AI.md)
