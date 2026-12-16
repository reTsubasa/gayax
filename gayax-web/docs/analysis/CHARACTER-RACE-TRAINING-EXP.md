---
title: 种族、职业与角色初始化 / 经验成长系统审计
date: 2026-12-15
status: completed
tags:
  - gayax
  - audit
  - character
  - progression
  - reverse-engineering
---

# 种族、职业与角色初始化 / 经验成长系统审计

> **当前实施状态同步（2026-12-16，E52 真实登录、统一名册与 3D 舞台轮）**：本文保留首轮只读取证与各历史轮次记录；涉及“当前 Web”时以本块与后续最新同步为准。原客户端用专用测试账号 `gayaxweb01` 实跑登录 → 公告/选服 → 空角色页 → 三页建角 → 创建 `aegis` → 进入兰蒂；旧服务端仅经 SSH CLI 只读查询日志/数据库，未操作虚拟机 GUI。建角第 3 页三国起点为图本萨/维奥瓦/兰蒂，蛮族角色可显式改兰蒂，说明种族推荐与玩家改选必须分开建模；本次动态只证实 `301→399`，旧 `101/201/301 → 199/299/399` 批量映射与 `CreateLocID 1/3/5` 归档关系仍为 `B-inferred`。`CharDev.IChar` 为 `CharID=5`、`UID=318420873`、`nativename=aegis`、`race/gender/class/model=1/1/8/0`、`level/exp=1/0`、`maxhp/maxmana/maxstam=200/99/50`、`ZoneID/BindZoneId=301/301`、`(28830,21375,312.5)`、`gold/skillpoint/total_skillpoint=0/0/0`，带 6 件初始物品 `1250,1254,1237,1238,1264,1652`。证据文件 `original-client-lanti-entry-20261216.png`（330,819 B / `B0FC3C5B69C58849F36F17E7EB138A99B53FBA3F581F469FD74C989FEC11B10B`）与 `.log`（2,677 B / `42C5A7AF76FAA9A687ADBE3C94C5775099716A206098692BC5394EFA07D386B3`）。Web 建角改为 `starterVillageId` 可选：未传按种族 `Realm` 推荐，显式传入可覆盖三国任一村，实际选择写入 `initial_state_json.origin`；拒绝裸 `worldId`（`400 WORLD_SELECTION_NOT_ALLOWED`）、客户端坐标（`400 CLIENT_POSITION_NOT_ALLOWED`）与非法村（`400 INVALID_STARTER_VILLAGE`）。`POST /api/character-preview` 与 `GET /api/characters/:id/stage` 复用真实 NIF 蒙皮、KF 待机、装备贴图与持械挂骨；大厅舞台只保留 `terrain-only` 地形，`/workbench` 仅作数据归档。E52 最终验收已完成服务端定向 **16/16**、扩展后端回归 **29/29**、`character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**；最终全量 Node（`--test-concurrency=2`，`duration_ms=155236.3944`）为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 期望 `1909 B` 而外部 VMDK 描述符已有 `1887 B` 漂移，本轮未主动修改 VMDK。E51 的 **61 文件 327/327** 为前一完整基线；新版 `client-entry-flow` Chromium 在两处交互缺陷修复后复跑，最终 **14/14**（脚本 mtime `2026-12-16 14:31:00`、报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`；新增 `createdCharacterResetsManualStarterAndRefreshesPreview` 与 `duplicateEntryClickOpensOnlyOneTicket`，大厅 `1407/4221`、预览 `1343/2829`、背景 `0`，错误均 0）。详见 [M10-LOGIN-LOBBY-CREATION.md](../../M10-LOGIN-LOBBY-CREATION.md)。
>
> **E49 历史实施状态同步（2026-12-16，精确 Mob AI 兼容接入轮）**：本文保留首轮只读取证记录；下方“首轮审计”结论中的缺失项与 Web 占位状态不能直接当作当前实现。统一内容快照现为 **schema v6、31,018,491 字节、SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`**；传送拓扑使用 `imports/gayax-zoning-points.json`（110 原始行，236,956 字节，SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc`）。当轮测试口径：历史 E44 为 **42 个测试文件、220/220 通过**，技能分类轮 **48 个测试文件、248/248 通过**，上一轮 **48 个测试文件、249/249 通过**；E49 当时全量 Node 回归为 **51 个测试文件、274/274 通过、0 失败、0 跳过**，含 E49 新增 `mob-ai-exact` 14 项与 `mob-ai-runtime-exact` 6 项。
>
> 后续已从原服务端证据恢复并归档 `CharBaseStatus` 八行、64 组种族×职业 HP/MP/SP 公式、30 点自由属性、默认物品/装备、技能/法术书/0 基快捷栏、阵营与五个 `CreateLocID`；E49 当轮 Web 建角曾强制固定 `starterVillageId`，`CreateLocID 1/3/5` 投影为图本萨/维奥瓦/兰蒂三个新手村（Zone 199/299/399），未提供或试图以裸 `worldId` 绕过均被拒绝；E52 已改为按种族 `Realm` 推荐、允许显式覆盖三村任一村并保留 `origin`。角色/怪物已接入 106 个原版模型包、158 张 PNG、95 个 KF 动画束、1,191 个蒙皮 primitive 与 WebGL2 骨骼调色板；M8 Chromium 9/9、工作台 6/6，像素可见性 261,373/360,000（72.6%）。M9 已接入装备驱动 32 槽 lookcode、互斥 primitive 轮廓与装备 PNG，工作台 6/6；E44 已将 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 的真实 `item.grs` NIF 通过 GPU 静态网格与角色姿态骨骼矩阵 `actorModel * boneWeb` 挂接（`web-replica-temporary` / `B-inferred`），`m9-weapon-attachment-probe` 10/10。非零颜色索引已接入 WebGL 片元着色器乘法近似（`web-replica-temporary` / `gpu-multiply-approximation`，重跑动态颜色探针 7/7）；原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍标 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`，不得写成原版精确染色已恢复。
>
> 地图传送现为 17 节点/18 条无向边/36 个有向门：17 条边来自原 `ZoningPoint`（110 原始行恢复 17 条活跃子图双向边/34 条有向记录），第 18 条 `499↔410` 是原组合区 499 到子区 410 的成员映射，不是直接 ZoningPoint 行，`webDerivedEdges=0`。`199→599` 需票券 2031 `[票]赤色沙漠之岛`，反向需 2030 `[票]荷雷森港口`（`needItemType=2/disappear`），当前 Web 临时放行且不强制、不扣除；三村到 599 分别为 1/2/3 跳。6 个原版 Portal 锚点门使用 `es_portal`，30 个 Web 实体门位使用 `ge_portal`，404 回退与交互保持；Node 已逐门遍历 36 门，本轮新拓扑 Chromium 门模型 **9/9**、实体门 **7/7** 已通过。49 条客户端 Zone 中仅 17 条活跃可玩，29 条旧版拆分并入大区，420 仅服务端市场，1/107 为名称占位。实体门位/触发时点仍为 Web 实现，UV/动画控制器、精确碰撞/动态阻挡及 `do_event_teleport` 事件链未恢复。
>
> `TObjects` 已全量归档（28 个 GRS、5,029 条、757 NIF、1,911 PNG、2,160 DDS、139 SPT、14 TXT、48 GOB；`TOBJECTS_JOIN_UNRESOLVED`）并导出 14 个共享陈设资产/35 张 PNG/89 个带贴图子网格；三村 25 个 `web-replica-temporary` 临时实例（9/8/8，`collisionApplied=false`、`blocksMovement=false`）已真实绘入 WebGL，本轮新拓扑 `village-props` **11/11**（Zone 199/299/399 渲染 8/7/7 个模型、实例 9/9、8/8、8/8，实体门 6/6、6/6、5/5，全部 `hasGpu=true`，网格/PNG 200）且 `tri-village` 复跑 **7/7**（7 个断言全 true，JSON 顶层 `status` 为空；JSON 86,246 B / SHA-256 `61BBEFC51D480D1E784AA886761C07DAFED1A5014B6C4ADB0E623FE7D07C0E03`，MD 1,362 B / `1A3F9C4E7DCE987BAED88E8386A993FC82AB50FDC9D7D23742D977EA7DF1579B`；出生偏差 0.002/0.000/0.000；当次渲染 77/77+44、59/59+62、77/77+57，`fallback=0`）；`ObjectSpawn` join 与原版布局仍未闭合，装备 `look_model/look_texture → TObjects` join 未闭合。技能方面，65 条 Skill 全有 `skillRuntime`；42 条原表开放记录为 23 主动 + 13 被动 + 3 系谱 + 1 未确认 `62` + 2 系统专用 `79/80`，可学习 40；23 个主动映射仍为 `web-replica-temporary`，不可施放技能稳定返回 `SKILL_EFFECT_UNRESOLVED`。
>
> 玩家已可战斗、掉落真实装备、学习/施放技能、获得经验金币并按真实成长表升级，Mob 已接入真实 `PatrolNode` 巡逻与 hybrid AI：E49 已接入 MET 精确范围缩放、10 点初始仇恨、每 60 次 `stepAi` 衰减、LinkMob 固定 8 槽受击求援及仇恨/接敌标记清理，六态状态机仍为 Web 编排层并保留 `MOB_AI_SOURCE = "web-replica-temporary"`。`checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链、16 Art 槽位、怪物技能与动态阻挡尚未闭合。基础服装仍为 `web-replica-temporary`，`weapon_ammo`、不支持模型 `135/189/294/305/307`、非武器 key 槽、`TObjects` 装备 join、基础预设最终应用与 NPC 外观仍未完成。外观定向 6 文件 30/30、技能证据分类 6 文件 35/35，传送定向 5 文件 21/21；`world-renderer` 16/16、`dynamic-color-rendering` 4/4。原版精确命中/伤害/掉落/技能效果/升级函数、101–200 级经验空值、战争经验/技能经验与死亡惩罚仍未恢复，当前补全公式统一标为 `web-replica-temporary`。NPCSay、Goods 商店买卖与临时任务已接入；Chromium 独立历史基线 M6 11/11、技能 UI 12/12、M8 9/9，M7 已按 E49 复跑 9/9；新拓扑技能证据 12/12、工作台归档 12/12、门模型 9/9、实体门 7/7、三国逐村 7/7、陈设 11/11、主线修复 9/9、M5 全流程 16/16（E49 现行复跑）均已通过，合计 83/83 断言；主流程浏览器/网络/服务端错误均为 0，`portal-models` 与 `village-props` 的 404/回退分支为测试主动注入的预期诊断。`Merchant`、`NewQuest/NewQuestStep` 数据与完整原版任务链仍缺失。

## 1. 范围、方法与结论摘要

本审计以静态、只读取证与交叉校验为基础；首轮发现的问题已在当轮配套修复中落入导入器、内容 JSON、`/api/reference`、参考 UI 与测试，后续实现状态由顶部同步块说明。本文同步记录原始发现、修复后产物和仍未恢复的边界。审计过程未启动虚拟机、未运行客户端或服务端。目标是对照原始客户端/服务端资源、MySQL dump/MyISAM 表、`zoned` 静态字符串与当前 Web 实现，回答以下问题：

- 种族、职业、性别、外观、初始属性及角色初始化有哪些直接数据。
- 哪些表/字段/枚举已能从 FRM/MYD 或 SQL dump 解析，哪些数据完全缺失。
- `hp/mp/sp/exp_guideline/war_exp/skill_exp/skill_point/strength` 等成长表的结构、数值和互相关系。
- 首轮 Web 角色模型与成长系统的占位值、差距及下一步合规实现边界（后续实现见顶部同步）。

证据等级：

- **A-确认**：文件、FRM/MYD、SQL、协议定义或二进制字符串直接读到并已用脚本核验。
- **B-推断**：多源一致但尚缺创建/结算函数或动态数据验证。
- **C-待验证**：只有函数名、单一查询/错误串或未导出的数据线索。

### 核心结论（首轮审计基线）

1. **8 种族/8 职业与描述资料已结构化导入，数字映射仍待建角函数确认。** `Item/Mob/Skill` 的 ENUM/SET 标签、`lookcode.txt` 的 `CB0..7/RM/RW/RB` 和 `strdef.txt` 的 8 种族/8 职业名称在顺序上高度一致，已生成 `characterReference`（8 种族、8 职业、3 个性别名称与原文描述顺序）并在 `/api/reference` 与参考 UI 只读展示。但 `string_name.txt` 的连续 ID 顺序、`strdef.txt` 的旧内部标识顺序与 `lookcode.txt` 的用词并不一致，不能不加说明地建立唯一“名称 ID”映射；创建包 `Race/Class/Gender` 数值仍需 `DoCreateChar`/抓包确认。
2. **`Skill.frm/MYD` 可完整解析。** 共 65 行、28 列、记录宽 2087 字节；`class` SET 的 9 个标签为 `knight,warlock,slaughter,mystic,templar,wizard,rogue,bard,all`，但 65 行的存储值全为 `256`（`all`）。实际职业差异在各职业 `*_min_learnlevel/*_max_skilllevel` 列中。
3. **首轮发现 `CharBaseStatus` 行数据不在 `CharDev.sql` 中；后续已从原服务端证据恢复。** `zoned` 明确查询 `select STR,DEX,VIT,MET,CHA,Bonus from CharBaseStatus where Race=%hu`；`CharDev.sql` 仍只有 47 表 DDL、0 INSERT 且没有该表行。后续归档已恢复八个种族行与实际 `STR/DEX/VIT/MET/CHA/Bonus`，存入 `gayax-character-init.json`；当前版本原数据库表本身仍未导出，需保留来源边界。
4. **初始 HP/MP/SP 表仍只确认到职业×等级，但 Web 已不再固定 100。** `hp/mp/sp` 与三类 `_regen` 均为 200 行，列为 `level + 8 职业`，没有种族、性别、五行、装备或 Realm 列。后续已恢复 `CharBaseStatus + stat_bonus/skill_bonus` 的建角资源公式并向零截断，新建角色按真实种族/职业生成不同 HP/MP/SP；公式与表关系的调用语义仍标注为恢复口径而非完整动态抓包验证。
5. **首轮仅见初始化函数线索；后续已归档并接入默认物品、技能、法术书、快捷栏、阵营与五处出生点。** 默认配置来自对 `set_default_*`/`take_default_item` 的反编译与表引用；当前建角事务会写入默认装备/背包、技能、法术书、0 基快捷栏、阵营关系与初始化快照。五个 `CreateLocID` 均已归档，其中 1/3/5 投影为三国新手村；旧 Zone 101/201/301 的原生运行仍未实现。
6. **成长表来源与差异已保留，`exp_guideline` 截断问题已修复。** 源文件有等级 1–200 的 200 个数据行：1–100 有完整数值（100 行为 `0,0`），101–106 后两列为空，107–200 只剩等级号。首轮审计发现旧 `parseNumericTsv` 在 107 行因列数不符 `break`，导致内容 JSON 只导入 106 行；本轮对 `exp_guideline` 启用 `allowMissingColumns: true` 后，200 行全部保留（1–100 完整、101–200 为 `null`）。`level_def` 第 100 级为 `4294967296`，与文本的 `0` 不一致；`warlevel_sum` 也不是简单的整数逐级累加（201 行中 160 行与严格累计相差 1–3）。这些差异仍必须由 `zoned` 的读表/升级函数解释。
7. **首轮 Web 建角/成长占位已由后续实现替换。** E52 起 `POST /api/characters` 接收种族、职业、性别、30 点自由属性与可选 `starterVillageId`（缺省按种族 `Realm` 推荐，显式选择可覆盖三国任一村）并保留 `origin`，事务写入真实初始化与默认物品/技能；WebSocket/HTTP 已接战斗、掉落、技能学习施放、装备属性重算、经验升级与持久化。`characterCreationDataStatus` 为 `'imported'`；旧 `legacy-web-profile` 记录仍可进入但明确标注并回退代理模型。

**本轮发现与修复**

- 原始审计发现 `exp_guideline.txt` 后 94 行（107–200）被旧解析器静默丢弃；修复后 `gayax-content.json` 的 `levelTables.expGuideline` 为完整 200 行，`level=107` 与 `level=200` 均可检索。
- `legacyProgressionTables` 已导入 `levelDef` 100 行、`warlevelDef` 201 行、`skillDef` 1001 行；`characterSchema` 已汇总 `CharDev.sql` 的 47 表、0 INSERT、缺失 `CharBaseStatus`，三份数据 SQL 与 schema dump 均进入 manifest。
- `characterReference` 已通过 `strdef.txt`、`lookcode.txt` 与 `Mob.race`/`Mob.class` 前 8 项生成；`lookcode` 的 CB6/CB7 为空、外观记录数差异、原文标识顺序与术语冲突均原样保留。
- `/api/reference` 的 `war_exp` 对账键已从误用的 `war_lvl` 修正为 `war_record_level`，并排除 L0 哨兵；当前审计输出 `warlevelDef.pointMatchesAgainstWarExp=200`（`comparedPointRows=200`）、`skillDef.pointMatchesAgainstSkillExp=1000`（`comparedPointRows=1000`）。
- 首轮尚未恢复的 `CharBaseStatus`、建角默认配置、资源公式、角色/怪物 NIF/PNG 与核心蒙皮/KF 动画已在后续轮次归档并接入；M9 已补齐装备驱动的 primitive 轮廓与装备 PNG，E44 已补齐 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 的真实 NIF 骨架挂接（`web-replica-temporary` / `B-inferred`）。当前仍未恢复的是原版精确命中/伤害/掉落/技能效果/升级函数、当前版本 CharDev 完整 schema、旧 Zone 原生出生、`weapon_ammo`、不支持模型与非武器 key 附件、`TObjects` join、基础预设最终应用、NPC 外观和完整 NPC/任务数据；动态颜色方面，非零颜色索引已接入 GPU 乘法近似（`web-replica-temporary` / `gpu-multiply-approximation`），但原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍标 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。

---

## 2. 数据可得性矩阵

| 领域 | 当前可用证据 | 当前缺口 | 等级 | 合规动作/当前状态 |
| --- | --- | --- | --- | --- |
| 种族/职业/性别名称与描述 | `Item/Mob/Skill` 枚举、`lookcode.txt`、`strdef.txt`、`string_name.txt`，已生成 `characterReference` | 跨文件顺序/术语冲突；客户端实际发送的数字需建角函数确认 | A / B | 已只读展示于 reference API/UI；继续保留来源与冲突说明 |
| 角色创建/列表协议结构 | `t_UpCreateChar(.2)`、`t_UpGetCharacterBaseStatus`、`t_CharacterBaseStatus`、创建/读取 SQL | 未反编译处理函数，未动态抓包 | A（结构）/ C（语义） | 生成字段表、协议对照，不改线上 API 语义 |
| `IChar` 与附属表结构 | `CharDev.sql` 47 个 `CREATE TABLE`、0 个 INSERT，已汇总为 `characterSchema` | 与当前 `zoned` 有字段/表漂移，且无数据行 | A（旧 schema）/ B（版本边界） | 已作为离线参考 schema 展示，不作为最终迁移脚本 |
| `CharBaseStatus` | 查询 SQL、错误串、协议、函数；后续从原服务端证据恢复八行 | `CharDev.sql` 仍无该表；当前版本原始表文件未导出 | A（恢复归档）/ A-确认（来源边界） | 已归档到 `gayax-character-init.json` 并接入建角；保留原始表来源说明 |
| 初始属性/HP/MP/SP/位置/物品/技能/阵营 | 成长表、`set_default_*` 反编译、`CharacterInit` 归档 | 个别原版函数分支与旧区原生坐标仍待确认 | A（归档与接入）/ B（个别字段语义） | 30 点自由属性、资源公式、默认配置、阵营与五个 `CreateLocID` 已归档；1/3/5 投影为三国新手村 |
| `Skill` 职业/学习等级 | 65 行 FRM/MYD，已进入内容清单 | `class=all` 的统一含义、完整技能效果公式 | A（表）/ C（效果公式） | 学习门槛、默认技能、Lv.1 学习与持久化已接入；技能升级/技能经验未接入 |
| HP/MP/SP/回复 | 6 张表，各 200 行 × 8 职业，均已进入内容 JSON | 原版精确动态修正与升级函数细节 | A（数据）/ B（用途） | 建角与升级按归档公式重算资源；`warkock -> warlock` 显式归一化 |
| 经验/军功/技能经验 | `exp_guideline`、`war_exp`、`skill_exp`、`skill_point` 与 3 张 legacy SQL 表均已导入并逐行核验；`strength*.txt` 仍未导入 | 2^32 饱和/终值语义、`lose_exp` 算法、完整原版升级/战功/技能经验函数 | A（数据）/ C（公式） | 当前普通升级消费 1–100 级经验指引与成长表；击杀经验/满资源/每级 1 技能点为临时规则，战功/技能经验未接线 |
| 外观/模型资源 | 106 个绑定姿态输入模型包、158 张 PNG、95 个动画束、2,176 个 KF、1,191 个蒙皮 primitive；M9 另导入 248 Item NIF/112 PNG | `lookcode` 的 CB6/CB7 为空；7 类核心动作之外的浏览器动作、完整建角外观字段、`weapon_ammo`、不支持模型、非武器 key 附件、`TObjects` join、基础预设最终应用、NPC 外观及原版动态颜色精确混合未完成（非零颜色索引 GPU 乘法近似已接入；精确混合、索引 0 清除与材质组合仍为 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`） | A（模型/贴图/KF/蒙皮/部分换装） | WebGL2 已渲染原版网格、核心 KF 与 `RGBA32F` 骨骼蒙皮；M9 按真实装备切换互斥 primitive 轮廓与装备 PNG，E44 将 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 真实 NIF 挂到角色姿态骨骼（`web-replica-temporary` / `B-inferred`）；非零颜色索引已由片元着色器乘法近似着色（`web-replica-temporary` / `gpu-multiply-approximation`），基础组仍为 `web-replica-temporary` |
| Web 角色与成长 | SQLite、建角/资源公式、默认配置、战斗/掉落/技能/装备/升级/持久化与三国新手村 | 原版精确公式、旧区原生运行、动态动画与外观 | A | 真实建角与临时规则闭环已上线；旧占位档案保留但显式标记与回退 |

---

## 3. 角色创建、登录、数据库与协议证据

### 3.1 `CharDev.sql` 的性质

当前文件已落盘于：

- `gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql`
- `gayax-web/imports/gayax-server/mysql/CharDev/level.sql`
- `gayax-web/imports/gayax-server/mysql/CharDev/warlevel.sql`
- `gayax-web/imports/gayax-server/mysql/CharDev/skill.sql`

其临时目录副本位于 `%TEMP%\gayax-re\mysql\`，与项目副本哈希一致。四份文件目前均已被 `scripts/import-gayax-content.js` 读取并记录在 `gayax-content.manifest.json` 的 `inputs` 中：

- `CharDev.sql` 只生成 `characterSchema` 元数据摘要（47 表、0 INSERT、缺 `CharBaseStatus`），不导入业务数据行；
- `level.sql` 生成 `legacyProgressionTables.levelDef`（100 行）；
- `warlevel.sql` 生成 `legacyProgressionTables.warlevelDef`（201 行）；
- `skill.sql` 生成 `legacyProgressionTables.skillDef`（1001 行）。

`CharDev.sql` 头为：

```text
-- MySQL dump 8.22
-- Host: localhost    Database: CharDev
-- Server version 3.23.57-Max-log
```

脚本核验结果：

- `CREATE TABLE` 47 个，`INSERT INTO` **0 个**。
- 当前 `characterSchema` 摘要为 `{tableCount:47, insertCount:0, mysqlServerVersion:'3.23.57-Max-log', hasCharacterBaseStatusTable:false}`。
- 关键表列数：`IChar` 91、`ICharItem` 26、`ICharSkill` 82、`ICharSpellBook` 252、`ICharEquipCarryBank` 265、`ICharHeldItem` 8、`ICharBuff` 16、`ICharShortcut` 5、`ICharQuest` 8、`ICharRecast` 4、`ICharFaction` 202、`ICharLog` 11、`LastChar` 3、`Realm` 3、`char_list` 2、`level_def` 3、`warlevel_def` 3、`skill_def` 3。
- `IChar` 定义在 `CharDev.sql:87-184`，含创建所需的：
  - 身份/外观：`CharID, UID, nativename, engname, race, gender, class, model, deity, codepage`。
  - 成长/能力：`maxhp, maxmana, maxstam, curhp, curmana, curstam, level, exp, STR, VIT, CHA, DEX, MET, Wood, Fire, Earth, Metal, Water, AC`。
  - 货币：`plat, gold, silver, copper` 与四类 `bank*`。
  - 技能/军事：`skills, skillpoint, skillexp, skillexp_portion, total_skillpoint, warexp, total_warpoint, warpoint`。
  - 位置/绑定：`ServerID, ZoneID, xPos, yPos, zPos, Heading, BindZoneId, BindXPos, BindYPos, BindZPos`。
  - 外观：`Height, Face, HairStyle, HairColor, BeardStyle, BeardColor`。
  - 主键为 `(CharID, ServerID)`；`UID`、`nativename`、`engname`、`GuildID` 有普通索引。
- `Realm`（`CharDev.sql:1441-1446`）：`enum('Gerenia','Esfago','Elrunie')`，默认 `Gerenia`，主键 `(UID, ServerID)`。
- `ICharLog`（`CharDev.sql:808-821`）：
  - `ObjectType`: `uid,item_id,level`
  - `Action`: `spawn,despawn,got,put,move`
  - `Cause`: `enter,leave,disconn,duplicate,shutdown,loot,trade,buy,sell,pick,drop,quest,moving,teleport,release,levelup`
- `LastChar` 为 `(UID, ServerID, CharID)`；`char_list` 为 `(UID, nativename)`，无主键。
- **重要边界**：DDL 中的默认值几乎全是 `0` 或空串，这是持久化列默认值，不是已确认的新角色初始值。对应用户属性、HP/MP/SP、物品、技能、位置等应由创建/初始化函数写入；后续已从原服务端证据恢复初始化归档，但 DDL 默认值仍不能当作初始值。

### 3.2 `zoned` 的静态创建/登录证据

输入：`%TEMP%\gayax-re\server\home\game\newworld\zoned\zoned`，3,380,823 字节，SHA-256 `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb`，未启动。

直接 ASCII 字符串定位（字节偏移）：

- `0x1016768` / 起：`insert into IChar set ServerID=%u, UID=%lu,nativename='%s',codepage=%u,race=%d,gender=%d,class=%d,model=%u,deity=%lu,maxhp=%d,maxmana=%u,maxstam=%u,curhp=%d,curmana=%u,curstam=%u,level=%d,exp=%d,STR=%d,VIT=%d,CHA=%d,DEX=%d,MET=%d,Wood=%d,Fire=%d,Earth=%d,Metal=%d,Water=%d,AC=%d,plat=%lu,gold=%lu,silver=%lu,copper=%lu,...Height=%d,Face=%d,HairStyle=%d,HairColor=%d,BeardStyle=%d,BeardColor=%d,engname=0x...`
  - `0x1017184` 续接 `bankplat/bankgold/banksilver/bankcopper, ZoneID, xPos, yPos, zPos, Heading, damage_min, damage_max, delay, CreateDate=now()`。
- `0x1017632`：`insert into %s set ServerID=%u,CharID=%lu`，配合 `0x1016547` 起的表名列表 `ICharSpellBook, ICharSkill, ICharFaction, ICharEquipCarryBank`，表明创建后会初始化附属表；但初始值内容仍需反编译。
- `0x1016448`：`replace into LastChar set UID=%lu, ServerID=%d, CharID=%lu`。
- `0x1016608` / `0x1017472`：按 `ServerID + nativename` 查重并取 `CharID`。
- `0x1046816`：`set_default_location(), unknown race(%d) gender`；附近有 `0x1046912` `take_default_item(): item %lu not found`。
- `0x1047584`、`0x1047744`、`0x1047904`、`0x1048640`、`0x1048992`、`0x1051104`：读取 `ICharSkill/ICharFaction/ICharSpellBook/ICharCraftSkill/ICharCraftArtBook/ICharQuest` 时未找到记录的补零/初始化路径。
- `0x1104096`：`select STR,DEX,VIT,MET,CHA,Bonus from CharBaseStatus where Race=%hu`。
- `0x1104192`：`read_character_base_status(realm=%hu, race=%hu) %s`。
- `0x1104896`–`0x1105304`：`is_valid_base_status()` 的错误串：`invalid race`、`invalid STR/VIT/CHA/DEX/MET`（逐项分别为 `invalid STR`、`invalid VIT`、`invalid CHA`、`invalid DEX`、`invalid MET`）及 `invalid summation of base status`。
- `0x2514250` / `0x2568890`：响应 `t_CharacterBaseStatus`（`UID, Bonus, Str, Vit, Cha, Dex, Met, Err`）与请求 `t_UpGetCharacterBaseStatus`（`UID, Realm, Race`）。
- `0x2555186` / `0x2555723`：请求 `t_UpCreateChar` / `t_UpCreateChar2` 字段为 `UID, Race, Model, Class, CreateLocID, Height, Gender, Face, HairStyle, HairColor, BeardStyle, BeardColor, STR, DEX, VIT, MET, CHA, charName, engName, codepage`。
- 符号表：`DoCreateChar`、`DoUpCreateChar`、`DoUpCreateChar2`、`process_up_create_char`、`create_newchar`、`set_default_location`、`set_default_stat`、`set_default_faction`、`find_vacant_items_idx`、`take_default_item`、`set_default_item`、`set_default_skill`、`set_default_spellbook`、`set_default_shortcut`、`DoCharacterBaseStatus`、`DoUpGetCharacterBaseStatus`。
- 编译单元/符号线索：`0x2900487` 有 `chardefault.h`，`0x2915178`/`0x3309716` 有 `chardefault.c`；当前 `%TEMP%\gayax-re\decompiled\zoned\` 为空，尚无对应函数反编译。

### 3.3 Schema 漂移：`CharDev.sql` 不能视为当前权威结构

`zoned` 在 `0x1053408` 的保存 SQL 和 `0x1176608` 的读取 SQL 都明确使用：

- `IChar.TimeLastRelease`
- `IChar.ConfigBitFlags`

两者均不在 `CharDev.sql:87-184` 的 `IChar` DDL 中。另 `zoned` 在 `0x1048384`、`0x1048727` 查询 `ICharCraftSkill`、`ICharCraftArtBook`，而 `CharDev.sql` 47 张表中没有这两张表。

同时，`NewWorld` 的 FRM 来自 MySQL 5.0.15 线索（见证据台账 E20 与当前 manifest），而 `CharDev.sql` 是 `3.23.57-Max-log` dump。两者属于不同版本/来源的证据，当前应记录为“结构参考 + 版本漂移”，不得直接据此写 Web 迁移或宣称当前服务端完整 schema。恢复当前 `CharDev` FRM/MYD 或反编译 `read_player/save_player_basic` 是必要补证。

---

## 4. 种族、职业、性别与外观资料

### 4.1 可确认的枚举与编号

#### 性别

- `zoned` 类型字符串（偏移 `0x2414140`）：
  `eGENDER_UNKNOWN:0, GENDER_MALE:1, GENDER_FEMALE:2, GENDER_NEUTRAL:3, GENDER_MAXNUMBER:4`。
- `strdef.txt:49-51` 提供三个界面名称：男性、女性、中性。
- `lookcode.txt` 用 `M/W` 表示男/女外观，`B` 表示 bisexual/中性外观。
- 结论：性别枚举值 0–3（A-确认）；0 为未知，1/2/3 对应男/女/中性是命名与界面标签一致（B-推断）；客户端/服务端创建时是否允许 0、各职业可选性别未验证（C-待验证）。

#### 种族（8 项）

交叉证据：

- `Item/Mob` 的 `race` ENUM 顺序（来自已导入 FRM）：`woden, pelithian, elf, cyclops, titan, gnome, dwarf, halfling, ...`（前 8 项）。
- `lookcode.txt:47-90`：`RM0/RW0` 蛮族、`RM1/RW1` 人类、`RM2/RW2` 精灵、`RB3` 独眼巨人、`RB4` 修罗、`RB5` 地仙、`RB6` 矮人、`RB7` 妖精。
- `strdef.txt:1-8` 的种族名称顺序：蛮族、人类、精灵、独眼巨人、修罗、地仙、矮人、妖精。

因此当前最一致的数字映射为（A：名称/顺序证据；B：创建包 `Race` 采用该索引，尚待 `DoCreateChar`/抓包确认）：

| 数字 | 内部键 | 中文名（`lookcode/strdef`） | `strdef` 旧标识（语义说明） |
| --- | --- | --- | --- |
| 0 | `woden` | 蛮族 | `WODEN`：北部山岳人类分支 |
| 1 | `pelithian` | 人类 | `PELITHIAN`：均衡的人类 |
| 2 | `elf` | 精灵 | `ELF`：纤细、魔法天赋 |
| 3 | `cyclops` | 独眼巨人 | `CYCLOPS`：高大独眼 |
| 4 | `titan` | 修罗 | `TITAN`：古老人种、适合德鲁伊/法师/祭司 |
| 5 | `gnome` | 地仙 | `GNOME`：矮小灵巧、工匠 |
| 6 | `dwarf` | 矮人 | `DWARF`：体魄强、擅金属 |
| 7 | `halfling` | 妖精 | `HALFLING`：半人、聪慧 |

注意：

- `string_name.txt` 的 ID `1011-1018` 顺序为：蛮族、人类、独眼巨人、矮人、修罗、地仙、精灵、妖精，与上述枚举顺序不同；这只能证明名称存在，不能按连续 ID 直接当种族索引。
- `strdef.txt:69` 的标识顺序为 `PELITHIAN, WODEN, TITAN, CYCLOPS, GNOME, DWARF, ELF, HALFLING`，且 `strdef.txt:70-77` 的说明依次对应该标识顺序；这意味着 `strdef` 文件内“名称列表”和“标识列表”本身不是同序，若按行号硬配对会错误。

#### 职业（8 项）

交叉证据：

- `Skill` 的 `class` SET 标签顺序：`knight, warlock, slaughter, mystic, templar, wizard, rogue, bard, all`；`Item/Mob` 的 `class` ENUM 前 8 项相同。
- `lookcode.txt:2-45`：`CB0` 骑士、`CB1` 妖术师、`CB2` 野蛮人、`CB3` 德鲁伊、`CB4` 祭司、`CB5` 巫师、`CB6` 浪人、`CB7` 游吟诗人。
- `strdef.txt:33-48` 的职业名称顺序为：骑士、妖术师、狂战士、德鲁伊、祭司、法师、盗贼、吟游诗人。

当前最一致的映射（A：表枚举与 `lookcode` 编号；B：`Class` 包字段与内部键；`lookcode` 用词与 `strdef/string_name` 不同，需要保留别名）：

| 数字 | 内部键 | `lookcode` | `strdef` 名称 | `string_name` 名称 |
| --- | --- | --- | --- | --- |
| 0 | `knight` | 骑士 | 骑士 | 骑士 |
| 1 | `warlock` | 妖术师 | 妖术师 | 妖术师 |
| 2 | `slaughter` | 野蛮人 | 狂战士 | 狂战士 |
| 3 | `mystic` | 德鲁伊 | 德鲁伊 | 德鲁伊 |
| 4 | `templar` | 祭司 | 祭司 | 祭司 |
| 5 | `wizard` | 巫师 | 法师 | 法师 |
| 6 | `rogue` | 浪人 | 盗贼 | 盗贼 |
| 7 | `bard` | 游吟诗人 | 吟游诗人 | 吟游诗人 |

`strdef.txt:78` 的旧标识顺序是 `KNIGHT, WIZARD, TEMPLER, BARD, LOG, WOROCK, MYTHICK, SEULERTHER`，与 `strdef.txt:33-48` 及表枚举均不同，且 `string_name.txt` 的 `1019-1026` 顺序为骑士、祭司、法师、德鲁伊、狂战士、妖术师、盗贼、吟游诗人。**不得把 `string_name` 连续 ID 自动当作职业编号。**

### 4.2 `Skill.frm/MYD` 解析结果

路径：`gayax-web/imports/gayax-server/mysql/NewWorld/Skill.frm`、`Skill.MYD`，已进入当前内容清单：

- FRM：10,274 字节，SHA-256 `34eeccb2...c261da8`。
- MYD：135,655 字节，SHA-256 `9f914c90...4e0b`。
- 记录宽：2,087 字节；物理记录/有效行：65；列数：28。
- 关键列：
  - `SkillID:int`、`name:int`、`iconid:int`。
  - `class:set`，标签 `knight,warlock,slaughter,mystic,templar,wizard,rogue,bard,all`，宽 2 字节。
  - 每个职业都有 `*_min_learnlevel:smallint`、`*_max_skilllevel:smallint`，以及 `*_description:char(255)`。
- 核验发现：
  - **65/65 行的 `class` 值均为 256，即 `all`**；原始 MYD 对应两字节也为 `00 01`。因此不能用 `class` 区分技能的职业归属。
  - 按各职业 `max_skilllevel > 0` 统计，42/65 行至少对一个职业开放，23/65 行八职业上限均为 0：
    `knight 12、warlock 11、slaughter 10、mystic 8、templar 8、wizard 9、rogue 9、bard 11`（存在一行多职业，不能相加当唯一行数）。
  - 这些记录中同时出现 `min_learnlevel=101, max=0` 的不可用哨兵，以及 `0/0` 未配置值；`max>0` 是否等价于“可学习”、默认技能是否必须从该表生成，仍需 `set_default_skill`/学习函数验证（B-推断/C-待验证）。
  - `SkillID` 为 `1..63,79,80`，`name` 为 `string_skill.txt` 的 `2000..2558,2702,2711`；所引用名称中 9 个为 `N/A`（nameId 11/12/14/21/25/28/37/38/40）；`SkillID 47` 的 nameId 2414 实际为“妖术师戟”。
  - 描述列存的是韩文（解析器以 EUC-KR 解码成功），中文名由 `string_skill.txt` 提供；当前 `gayax-content.json` 的 `skillDefinitions` 已导入 65 行及每个职业的 `minLearnLevel/maxSkillLevel/sourceDescription`。

### 4.3 外观与模型资源

本轮 `strdef.txt` 与 `lookcode.txt` 已进入 manifest，并与 `Mob.race`/`Mob.class` 前 8 项生成 `gayax-content.json.characterReference`：包含 8 个种族、8 个职业、3 个性别名称（男性、女性、中性）与两份原文描述顺序。`lookcode` 外观块记录数统计 `#CB/#RM/#RW/#RB` 标题之后形如 `数字 数字` 的数据行，结果如下：

| 种族索引 | 内部键 | `strdef` 名称 | `lookcode` 外观块（记录数） | 合计 |
| ---: | --- | --- | --- | ---: |
| 0 | `woden` | 蛮族 | `M` 4 + `W` 4 | 8 |
| 1 | `pelithian` | 人类 | `M` 4 + `W` 4 | 8 |
| 2 | `elf` | 精灵 | `M` 3 + `W` 3 | 6 |
| 3 | `cyclops` | 独眼巨人 | `B` 2 | 2 |
| 4 | `titan` | 修罗 | `B` 2 | 2 |
| 5 | `gnome` | 地仙 | `B` 4 | 4 |
| 6 | `dwarf` | 矮人 | `B` 3 | 3 |
| 7 | `halfling` | 妖精 | `B` 4 | 4 |

| 职业索引 | 内部键 | `strdef` 名称 | `lookcode` 名称 | 外观记录 |
| ---: | --- | --- | --- | ---: |
| 0 | `knight` | 骑士 | 骑士 | 7 |
| 1 | `warlock` | 妖术师 | 妖术师 | 5 |
| 2 | `slaughter` | 狂战士 | 野蛮人 | 7 |
| 3 | `mystic` | 德鲁伊 | 德鲁伊 | 5 |
| 4 | `templar` | 祭司 | 祭司 | 6 |
| 5 | `wizard` | 法师 | 巫师 | 6 |
| 6 | `rogue` | 盗贼 | 浪人 | 0 |
| 7 | `bard` | 吟游诗人 | 游吟诗人 | 0 |

- `CB0..CB5` 有外观数据，`CB6`（浪人）与 `CB7`（游吟诗人）只有标题、没有条目，因此 `characterReference.classes[6..7].appearanceRecordCount` 为 0。
- `RM/RW` 只覆盖种族 0–2，`RB` 覆盖种族 3–7；各块记录数不等，但 8 个种族的 `appearanceRecordCount` 已按原文件逐块统计。
- `characterReference.sourceDescriptionOrder.races` 保留原文件标识顺序 `CHARMSG_PELITHIAN, CHARMSG_WODEN, CHARMSG_TITAN, CHARMSG_CYCLOPS, CHARMSG_GNOME, CHARMSG_DWARF, CHARMSG_ELF, CHARMSG_HALFLING`；`classes` 保留 `CHARMSG_KNIGHT, CHARMSG_WIZARD, CHARMSG_TEMPLER, CHARMSG_BARD, CHARMSG_LOG, CHARMSG_WOROCK, CHARMSG_MYTHICK, CHARMSG_SEULERTHER`。描述按原标识与原文顺序展示，不按上方数字索引强行配对。
- `string_name.txt` 的种族 ID `1011-1018` 与职业 ID `1019-1026` 顺序仍与枚举不同，未被合并为唯一“名称 ID”。
- 原客户端 `Resource/Character/` 的 7 个 GRS 已在后续轮次全量导入：106 NIF、156 PNG、163 DDS 生成 95 个角色/怪物、106 个模型包与 158 张可服务 PNG。玩家已按八种族/性别映射 `p0001`–`p0023`，怪物按 `model` 映射；M8 已接入骨骼蒙皮与核心 KF 动作，M9 已按真实装备切换互斥 primitive 轮廓与装备 PNG，E44 已按 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 挂接真实武器/盾牌 NIF（`web-replica-temporary` / `B-inferred`），但当前可见基础组仍为 `web-replica-temporary` 8 组。服务端完整建角外观字段（`Height/Face/HairStyle/...`）逐项驱动、`weapon_ammo`、不支持模型、非武器 key 附件、`TObjects` join、基础预设最终应用、NPC 外观、7 类外动作及事件帧仍未完成；动态颜色方面，非零颜色索引已接入 WebGL 片元着色器乘法近似（`web-replica-temporary` / `gpu-multiply-approximation`），原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍标 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。

---

## 5. 哪些初始数据直接存在，哪些缺失

### 5.1 直接存在、可原样读取或展示

| 数据 | 文件/位置 | 状态 |
| --- | --- | --- |
| 8 种族/8 职业名称、描述、旧标识与外观记录数 | `imports/gayax-client/lang/936/strdef.txt`、`lookcode.txt`、`imports/gayax-server/lang/936/string_name.txt` | 已汇总为 `characterReference`，reference API/UI 已展示；存在顺序/用词冲突 |
| 65 条技能基础定义、每职业学习等级/上限/描述 | `NewWorld/Skill.frm/.MYD`、`string_skill.txt` | 已解析并进入内容 JSON/manifest |
| 8 职业 L1–L200 HP/MP/SP 与回复 | `imports/gayax-server/hp*.txt,mp*.txt,sp*.txt` | 6 张表各 200 行全数值，已进入内容 JSON/manifest |
| 角色/技能基础经验与军功数据 | `exp_guideline.txt`、`war_exp.txt`、`skill_exp.txt`、`skill_point.txt` | 已导入；`exp_guideline` 修复后 200 行，完整度/终值/算法见第 6 节 |
| 三张 CharDev 经验定义表 | `mysql/CharDev/{level,warlevel,skill}.sql` | 已导入 `legacyProgressionTables`（100/201/1001 行）并记录哈希 |
| 强度（con/难度）修正 | `strength.txt`、`strength_mod.txt` | 存在且可解析；尚未导入 |
| 旧角色/附属表 schema、Realm 枚举 | `mysql/CharDev/CharDev.sql` | 已汇总为 `characterSchema`：47 表、0 数据行、缺 `CharBaseStatus`；可作参考，不代表当前版本 |
| 创建/读取/保存、基础属性查询、协议定义 | `zoned` 字符串/符号 | 可直接定位字段，不等于可执行语义 |
| 真实角色 GRS 资源与帮助图 | 原客户端 `Resource/Character/`、`lang/936/help` | 7 个资源包已解码归档，95 个角色/怪物模型、158 张 PNG、骨骼蒙皮与核心 KF 动作已接入 WebGL2；M9 已接入装备轮廓/PNG，E44 已接入 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 武器/盾牌挂接；完整建角外观字段、`weapon_ammo`、不支持模型、非武器 key 附件、基础预设与 NPC 外观仍待完成；非零颜色索引 GPU 乘法近似已接入，原版精确混合、索引 0 清除语义与材质参数组合仍为 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED` |

### 5.2 原版初始化缺口的关闭状态

1. **`CharBaseStatus` 八种族行已恢复。** 首轮只见查询结构与错误串；后续从原服务端证据恢复八条 `STR/DEX/VIT/MET/CHA/Bonus` 并存入 `gayax-character-init.json`。`CharDev.sql` 本身仍无该表，当前版本原始表文件与部分 Realm 分支语义仍是来源边界。
2. **初始属性与 30 点自由分配已接入。** 建角选项提供 30 点自由属性；服务端累计 `CharBaseStatus`、`Bonus`、五维与资源公式并持久化到角色，API 测试覆盖合法范围、重复/越界与回滚；原客户端包级限制仍需抓包验证。
3. **建角 HP/MP/SP 与默认战斗值已接入。** 64 组种族×职业资源按恢复的 `stat_bonus/skill_bonus` 公式向零截断写入；默认可装备物品经真实槽位/需求规则生成武器伤害、延迟、射程与护甲并进入战斗面板。原版精确缓存写入函数仍未完整反编译。
4. **默认物品与装备已恢复并写入事务。** 43 个默认物品目录条目及按最高可用槽位分配的默认装备已归档；新建角色立即获得背包/装备，失败时整笔回滚。
5. **默认技能、法术书与 0 基快捷栏已恢复并写入。** 每职业配置来自原表/反编译归档；新角色拥有初始技能列表，可通过技能点学习符合职业等级门槛的技能并持久化。
6. **五个 `CreateLocID` 已归档，其中三个投影为三国新手村。** `CreateLocID 1/3/5`、旧 Zone 101/201/301 与 Portal 10101/20101/30101 投影至 Zone 199/299/399；CHM 确认图本萨/维奥瓦/兰蒂为新手村，E52 起建角按种族 `Realm` 推荐并允许显式覆盖任一村，同时保留 `origin`。本次原客户端只动态证实 `301→399`，批量映射仍为 `B-inferred`；旧 Zone 原生运行、其余两个 `CreateLocID` 的业务语义仍待确认。
7. **阵营已归档并接入；初始货币与 Realm 分配边界仍需核对。** `FactionGroup` 按 `base + race + class` 合成并截限到 `[-32000,32000]`，用于敌对性判断；默认货币为零、更细的 Realm/四币制建角规则尚无完整证据。
8. **当前版本完整 CharDev schema 与部分角色数据仍是缺口。** `CharDev.sql` 无 INSERT 且与 `zoned` 有字段漂移；`IChar/ICharItem/ICharSkill/ICharRecast` 无当前版本真实行，物品实例/耐久与动态外观仍需后续取证。

### 5.3 直接把 `hp/mp/sp` 首行当建角结果为何不成立

`hp/mp/sp` 的 L1 数据确实可按职业读取：

| 职业列名（原表） | HP L1 | MP L1 | SP L1 | HP 回复 L1 | MP 回复 L1 | SP 回复 L1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `knight` | 218 | 50 | 70 | 27 | 5 | 1260 |
| `warkock`（原文拼写） | 200 | 125 | 40 | 20 | 13 | 720 |
| `slaughter` | 210 | 50 | 83 | 22 | 5 | 1494 |
| `mystic` | 210 | 125 | 40 | 21 | 13 | 720 |
| `templar` | 210 | 125 | 40 | 21 | 13 | 720 |
| `wizard` | 170 | 125 | 40 | 17 | 13 | 720 |
| `rogue` | 210 | 100 | 70 | 20 | 10 | 900 |
| `bard` | 200 | 100 | 50 | 20 | 10 | 900 |

限制：表不含种族/性别/五行/装备字段，且没有证据确认 `set_default_stat` 是直接查表、按公式缩放，还是加上 `CharBaseStatus.Bonus`。因此只能作为“职业基准候选”，不能无说明地写死为最终建角属性。

---

## 6. 成长表全面审计

### 6.1 资料位置与导入状态

`imports/gayax-server/` 与 `imports/gayax-client/` 中当前已导入部分：

- `levelTables`：`hp, mp, sp, exp_guideline`，各 200 行；`exp_guideline` 已在修复后保留全部 200 行。
- `growthTables`：`hp_regen, mp_regen, sp_regen, war_exp, skill_exp, skill_point`。
- `legacyProgressionTables`：`levelDef` 100 行、`warlevelDef` 201 行、`skillDef` 1001 行，来源为 `CharDev/level.sql`、`warlevel.sql`、`skill.sql`。
- `characterReference`：来自 `strdef.txt`、`lookcode.txt` 与 `Mob.race`/`Mob.class` 前 8 项。
- `characterSchema`：来自 `CharDev.sql` 的 47 表/0 INSERT/缺失 `CharBaseStatus` 摘要。
- 源文件存在但**尚未导入内容 JSON**：`strength.txt`、`strength_mod.txt`。
- 原服务端目录中另有未拷入 `imports/` 且未导入的：`stat_bonus.txt`、`melee_base_dps.txt`、`skill_bonus.txt`、`war_point.txt`、`hp_run_speed.txt`、`dps_compatiblelevel.txt`、`war_balance_mod.txt`、`consider.txt`、`comp_lvl_weapon_dam_bonus.txt`。
- `CharDev.sql` 内同名的 `level_def`、`warlevel_def`、`skill_def` 三张表只有空 DDL；独立数据 SQL 与 schema dump 分别建模，不能混为一谈。

### 6.2 HP/MP/SP 与回复表

共同结构：

- 6 个文件各有 200 个数据行，完整列均为 9，等级严格为 1–200 连续，无缺级、无非数值。
- 列顺序固定为 `level, knight, warkock, slaughter, mystic, templar, wizard, rogue, bard`。
- 注意原文件将 `warlock` 拼成 **`warkock`**；`Skill` 表和 `Item/Mob` ENUM 使用 `warlock`。导入时应保留 raw 字段并显式做标识符归一化，不能静默按读到的表头写错键。

数值性质：

- `hp`：8 职业均严格递增；L100 为 `8826/3656/7355/3839/3839/2463/5134/3656`；L200 为 `27092/9309/22576/9775/9775/5819/14351/9309`。
- `mp`：单调不减但常出现平台；L200 为 `94/237/94/237/237/237/189/189`。
- `sp`：单调不减但常出现平台；L200 为 `171/98/203/98/98/98/171/122`。
- `hp_regen`：严格递增；L200 为 `2383/819/1986/860/860/512/819/819`。
- `mp_regen`：200 级恒定为 `5/13/5/13/13/13/10/10`。
- `sp_regen`：200 级恒定为 `1260/720/1494/720/720/720/900/900`。

### 6.3 经验/军功/技能经验表

#### `exp_guideline.txt`

- 源文件 200 个数据行（等级 1–200）：
  - 等级 1–100：`lose_exp/levelup_exp` 均有值；`lose_exp` 为 0 的有 11 行（1–10 及 100），非零 89 行，首次非零为 L11 `22`。
  - 等级 100：`100	0	0`。
  - 等级 101–106：`101`–`106` 后为两个空字段。
  - 等级 107–200：只有等级号一列。
- **修复前（原始审计）：** 旧 `parseNumericTsv` 要求列数等于表头列数，在第一条不匹配处 `break`，因此 `gayax-content.json` 只有 **106 行**，其中 101–106 变成 `null`，107–200 被静默丢弃。
- **修复后（当前产物）：** `parseNumericTsv(text, { allowMissingColumns = false })`（`gayax-web/scripts/import-gayax-content.js:75-104`）对缺列补空字符串并转为 `null`；只有 `expGuideline` 调用启用 `allowMissingColumns: true`（`:511`），超长行或未启用缺列选项的短行会抛错、非数值也会抛错。当前 `schemaVersion 6` 的内容 JSON 中 `levelTables.expGuideline` 仍为 **200 行、等级 1–200**：1–100 完整 100 行，101–200 两个值均为 `null`（`expGuideline[106].level === 107`，末行为 `{level:200, lose_exp:null, levelup_exp:null}`）。
- `level.sql`（`level_def`，已导入 `legacyProgressionTables.levelDef`）有 100 行、等级 1–100：
  - `level_point` 与 `exp_guideline.txt` 的 `levelup_exp` 在等级 1–99 **99/99 完全一致**。
  - 等级 100：文本为 `0`，SQL 为 `4294967296`（`2^32`），唯一不一致。
  - `level_sum` 的 100 行全部等于“之前所有 `level_point` 之和”；等级 100 的 `level_sum=14,214,634,730`。若把等级 100 的 `4294967296` 也累计，总和为 `18,509,602,026`。
  - `exp_guideline.lose_exp` 与 `level_sum` 不是同一概念（99/100 不一致，例如 L11 `lose_exp=22` 而 `level_sum=1363`）；其真实用途需反编译 `levelup`/惩罚函数。

#### `war_exp.txt` / `warlevel.sql`

- `war_exp.txt`：200 行，等级 1–200 连续，3 列；L1 `(500,10)`，L200 `(159532084,31906)`。
- `warlevel.sql`（已导入 `legacyProgressionTables.warlevelDef`）：201 行，等级 0–200。
- `warlevel_point` 与 `war_record_exp` 在 1–200 级 **200/200 一致**。
- `warlevel_sum` 与“之前 `warlevel_point` 的精确整数累计”并不完全一致：
  - 201 行中有 160 行不同，最大绝对差 3。
  - 首次差异在 L4：累计应为 `1856`，表为 `1857`。
  - L200：累计应为 `2,528,719,614`，表为 `2,528,719,615`，差 1。
  - 因而它可能来自带舍入的生成公式或另一套累计，不能直接写成简单累加；需反编译 `war_exp` 读取/计算函数。
- `loss_war_exp` 与 `warlevel_sum` 也没有数值等价关系；两者应分别保留。
- **参考 API 审计：** `src/reference.js:93-125` 已按实际字段 `war_record_level` 建立索引，并在比较时排除 L0 哨兵；`/api/reference` 当前输出 `warlevelDef.pointMatchesAgainstWarExp: 200, comparedPointRows: 200`，与源表 1–200 级 200/200 一致；`skillDef` 则输出 `pointMatchesAgainstSkillExp: 1000, comparedPointRows: 1000`。

#### `skill_exp.txt` / `skill.sql`

- `skill_exp.txt`：1,000 行，技能等级 1–1000 连续，2 列。
  - L1 `21`、L10 `428`、L100 `119718`、L600 `1038609348`、L700 `3900278946`。
  - **L701–L1000 共 300 行全部为 `4294967296`（`2^32`）**；看起来是上限哨兵/截断，不能假定 701 级后仍按普通经验增长（B-推断）。
- `skill.sql`（已导入 `legacyProgressionTables.skillDef`）：1,001 行，技能等级 0–1000。
  - `skill_point` 与 `skill_exp` 在 1–1000 级 **1000/1000 一致**。
  - `skill_sum` 的 1,001 行全部等于之前 `skill_point` 的精确累计；末行 `level=1000` 的 `sum=1,625,356,374,279`（即 L1–L999 累计），若将末行 `point=4,294,967,296` 也累计则为 `1,629,651,341,575`。
- `skill_point.txt` 是另一张 30 行表（技能等级 1–30）：前 12 级为 `1,2,4,8,12,16,20,25,30,35,60,100`，13–30 级均为 `1000`。它与 `skill_def.skill_sum` 不是同一字段，不能合并。

### 6.4 `strength.txt` 与 `strength_mod.txt`

- `strength.txt`：100 行，等级 1–100 连续，9 列：
  `level, none min, none max, easy min, easy max, middle min, middle max, hard min, hard max`。
  - 所有 min ≤ max，所有数值在 0–200 内，各列非递减。
  - 例：L1 `none 0–0, easy 1–1, middle 2–11, hard 12–200`；L50 `0–29, 30–50, 51–85, 86–200`；L100 `0–64, 65–100, 101–160, 161–200`。
- `strength_mod.txt`：表头 + 4 行，7 列：
  `consider, melee hit adjust, magic resist adjust, melee damage adjust, magic damage adjust, magic value adjust, buff time adjust`。
  - `none`: `125,120,100,100,100,100`
  - `easy`: `115,110,100,100,100,100`
  - `middle`: `85,90,75,70,95,75`
  - `hard`: `60,60,50,40,85,50`。
- 这两张表目前只存在源文件，未进入 `gayax-content.json`；其与 `consider.txt` 和战斗攻击公式的接线属于后续战斗系统任务。

### 6.5 原服务端目录中的其他相关表（尚未进入 `imports/`）

以下文件位于 `%TEMP%\gayax-re\server\home\game\newworld\zoned\`，均为原服务端静态文件线索，但当前项目 `imports/gayax-server/` 与 manifest 中没有：

| 文件 | 行数（含表头） | 结构/样例 |
| --- | ---: | --- |
| `stat_bonus.txt` | 256（1 表头 + 255 行） | `stat` + 32 项属性/战斗修正；1–255 级；与 VIT/MNT/STR/DEX/CHA 等级加成高度相关 |
| `melee_base_dps.txt` | 201 | 等级 1–200 + 8 职业 × `1h/2h` 共 16 列 |
| `skill_bonus.txt` | 34 | 技能等级 -2..30 + 11 个修正列 |
| `war_point.txt` | 31 | 等级 1–30；表头 `war level, war_point`，与 `skill_point.txt` 形状相同 |
| `hp_run_speed.txt` | 101 | HP 1–100 + PC/NPC 移速 |
| `dps_compatiblelevel.txt` | 401 | DPS×5 1–400 + 1H/2H 兼容等级 |
| `war_balance_mod.txt` | 5 | `fac1..fac4` + 6 项调整 |
| `consider.txt` | 201 | 等级 1–200 + grey/green/yellow/red 边界 |
| `comp_lvl_weapon_dam_bonus.txt` | 201 | 兼容等级 1–200 + 武器伤害加成 |

这些文件在本次审计中只做只读结构核验，未参与任何数值公式推断。

---

## 7. Web 建角、成长与外观：当前实现及剩余差距

### 7.1 角色建立、数据与 API

首轮审计时 `characters` 仅有位置/等级/XP/HP/金币/颜色，`POST /api/characters` 只接受 `worldId, name, color`，新角色固定 `hp=max_hp=100`；该状态已被后续实现替换。当前建角 API 与 SQLite 事务已持久化八种族、八职业、性别、30 点自由属性、五维、HP/MP/SP、默认装备/背包、默认技能/法术书/快捷栏、阵营与初始化快照，并拒绝未知选项或无效属性分配。每服每账号三个原版角色额度只统计 `initial_state_json IS NOT NULL` 的记录；旧 `legacy-web-profile` 档案继续兼容但不占额度、显式回退代理外观。

当前角色/怪物渲染已使用原版 NIF、PNG、核心 KF 动画与骨骼蒙皮；M9 已用真实装备驱动 32 槽 lookcode、互斥 primitive 轮廓与装备 PNG，E44 已将 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 的真实 `item.grs` NIF 通过 GPU 静态网格与角色姿态骨骼矩阵 `actorModel * boneWeb` 挂接（`web-replica-temporary` / `B-inferred`）。但建角的完整外观字段（`Height/Face/HairStyle/HairColor/BeardStyle/BeardColor/model`）仍未被逐项驱动，当前可见基础组仍为 `web-replica-temporary` 8 组，`weapon_ammo`、不支持模型 `135/189/294/305/307`、非武器 key 附件（`ITEM_KEY_ATTACHMENT_NOT_RENDERED`）、`TObjects` join、基础预设最终应用与 NPC 外观仍未完成；非零颜色索引已接入 WebGL 片元着色器乘法近似（`web-replica-temporary` / `gpu-multiply-approximation`），原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍标 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。名字规则仍为 Web 现代校验，原客户端 `strdef.txt` 提示与 `IChar.nativename/engname/codepage` 的权威服务端规则仍需抓包确认。

### 7.2 三国新手村与出生点

首轮审计时角色出生在所选 Zone 的 `ZoneData` 原点；E52 起主游戏 `/` 与建角预览围绕三个新手村建立现代出生合同：北海之国·图本萨（`CreateLocID 1` → Zone 199）、辽野之国·维奥瓦（`CreateLocID 3` → Zone 299）、日出之国·兰蒂（`CreateLocID 5` → Zone 399）。`starterVillageId` 可选，未传时按种族 `Realm`（1→图本萨、2→维奥瓦、3→兰蒂）推荐，显式传入可在三国任一村覆盖；实际出生国/村与 `raceRealmId` 写入 `initial_state_json.origin`，服务端使用固定坐标并校验可站立，不接受客户端坐标。携带 `worldId` 返回 `400 WORLD_SELECTION_NOT_ALLOWED`，携带坐标字段返回 `400 CLIENT_POSITION_NOT_ALLOWED`，非法村返回 `400 INVALID_STARTER_VILLAGE`。`POST /api/character-preview` 返回同源 `origin`、真实默认装备 `appearance` 与 `stageWorld`；`GET /api/characters/:id/stage` 鉴权并隔离归属后返回 `{ character, appearance, world }`。三村身份由 CHM、`CreateLocID`、旧 Portal 与 Zone 包含关系共同支持（A 级）；原客户端 E52 只动态证实 `aegis` 的 `301→399`，旧 `101/201/301 → 199/299/399` 批量映射仍为 `B-inferred`；旧 Zone 101/201/301 尚未独立运行，当前为现代 Zone 投影。

### 7.3 升级、经验与持久化

- 当前普通成长已接入 `exp_guideline.txt` 的 1–100 级等级门槛与 HP/MP/SP 成长表；击杀真实敌对 Mob 后，经验、金币、真实掉落、角色资源与任务进度通过单个 SQLite `BEGIN IMMEDIATE` 事务提交，背满时逐件跳过并报告 `INVENTORY_FULL`。
- 装备/卸下通过 HTTP API 校验真实槽位、需求等级、种族、职业与双手互斥，重新汇总武器伤害/延迟/射程、护甲、五维与 `hp/mp/vp`，并主动推送 `player.updated`。技能按原版职业等级门槛学习、消耗 1 技能点并持久化，主动技能/治疗可施放；MP、冷却、射程、伤害/治疗映射为 `web-replica-temporary`。
- 击杀经验 `round(12 × max(1, minLevel) × max(0, expMod) / 100)`、真实掉落槽独立百分比判定、升级满资源与每级 +1 技能点均为临时补全规则，集中在 `GAMEPLAY_RULES` 并由 `/api/gameplay/rules` 暴露；原版精确命中/伤害/护甲/掉落/技能效果/升级函数仍未恢复。
- 战功（`war_exp`）、技能成长（`skill_exp`）、死亡扣经验、`lose_exp`、101–200 级经验空值与 L100 `2^32` 冲突仍未被运行时完整消费；这些数据继续作为可审计参考保留。角色位置、等级、经验、金币、HP/MP/SP、技能点/已学技能、装备/背包与任务状态均支持断线重连和跨图持久化。
- `test/content.test.js` 仍校验 `expGuideline` 完整 200 行、三张 legacy 表、`characterSchema`、`characterReference` 与原文顺序；`test/content-api.test.js` 校验 `/api/reference` 对账；新增的 `character-init`、`character-assets`、`keyframe-format`、`character-animation-assets`、`skeletal-animation`、`world-renderer`、`gameplay-engine`、`gameplay-teleport-integration`、`dynamic-color-rendering`、`portal-gates`、`appearance*`、`weapon-attachments`、`lookcode-presets`、`skill-ui`、NPC/商店/任务、`patrol-nodes`、`mob-ai*` 与工作台归档测试覆盖后续运行闭环。
- 测试口径：历史 E44 **42 文件 220/220**、技能分类轮 **48 文件 248/248**、E48 **49 文件 254/254**、E49 **51 文件 274/274** 均作历史；E51 的 **61 个测试文件、327/327** 为前一完整基线。E52 最终验收已完成服务端定向 **16/16**、扩展后端回归 **29/29**、`character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**；最终全量 Node（`--test-concurrency=2`，`duration_ms=155236.3944`）为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 期望 `1909 B` 而外部 VMDK 描述符已有 `1887 B` 漂移，本轮未主动修改 VMDK。新版 `client-entry-flow` Chromium 在两处交互缺陷修复后复跑，最终 **14/14**（脚本 mtime `2026-12-16 14:31:00`、报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`；新增 `createdCharacterResetsManualStarterAndRefreshesPreview` 与 `duplicateEntryClickOpensOnlyOneTicket`，大厅 `1407/4221`、预览 `1343/2829`、背景 `0`，错误均 0）。E49 当轮定向：传送 5 文件 **21/21**、技能证据分类 6 文件 **35/35**、外观/武器 6 文件 **30/30**，另列 `world-renderer` **16/16**、`dynamic-color-rendering` **4/4**。Chromium 独立历史基线：技能 UI 12/12、M6 11/11、M8 9/9，M7 已按 E49 复跑 9/9（JSON 89,167 B / SHA-256 `921a480b1e11716e9fb31a58ea733211e3012e7cfdfbc547d6e113d243ca2925`）；新拓扑：技能证据 12/12、门模型 9/9、实体门 7/7、工作台归档 12/12、三国逐村 7/7、陈设 11/11、主线修复 9/9、M5 全流程 16/16（E49 历史复跑），合计 83/83 断言；主流程浏览器/网络/服务端错误均为 0，`portal-models` 与 `village-props` 的 404/回退分支为测试主动注入的预期诊断。
- 内容 manifest 已记录 `strdef.txt`、`lookcode.txt`、4 个 CharDev SQL、`NPCSay` 中文源与统一 schema v6 输出；仍不包含 `strength*.txt` 的运行接线，`CharDev.sql` 只有 DDL、没有当前版本角色行。

---

## 8. 合规下一步

### 8.1 已完成导入/展示与剩余只读项

1. **已完成：** `hp/mp/sp/hp_regen/mp_regen/sp_regen` 全部 200 级已导入，并保留 `warkock` 原始列名；后续消费方仍必须按 `warkock -> warlock` 显式归一化。
2. **已完成：** `parseNumericTsv` 已支持 `allowMissingColumns`，`exp_guideline` 原样保留 101–200 空值而不截断；`level_def` 的 L100 `4294967296` 与文本 `0` 的冲突继续保留，不自动覆盖。
3. **部分完成：** `war_exp/skill_exp/skill_point` 与 `level.sql/warlevel.sql/skill.sql` 已作为版本化参考数据进入 JSON/manifest 并展示；其中 `exp_guideline` 与 `hp/mp/sp` 现已驱动普通升级和资源重算，`war_exp/skill_exp` 仍未接线。`strength.txt`、`strength_mod.txt` 及临时成长/战斗表仍保留为后续原版公式取证输入。
4. **已完成：** `characterReference` 已汇总种族/职业别名、外观记录数、`genderNames` 与原文描述顺序，并由 `/api/reference` 与参考 UI 展示；`lookcode/strdef/string_name` 的冲突明确保留，不自动合并为唯一名称 ID。
5. **已完成：** `CharDev.sql` 已作为“历史 schema 参考”汇总进 `characterSchema` 而非运行迁移，并标注 47 表/0 INSERT/缺 `CharBaseStatus`；`TimeLastRelease/ConfigBitFlags` 漂移、`ICharCraftSkill/ArtBook` 缺失仍须在后续取证中解决。
6. **部分完成：** `lookcode` 职业/种族目录已展示；客户端已解码并渲染 95 个角色/怪物的 NIF/PNG、核心 KF 动作与骨骼蒙皮（106 模型包、158 PNG、95 动画束、1,191 蒙皮 primitive），八族/性别与 Mob `model` 基础映射已接入；M9 又接入装备驱动的 32 槽 lookcode、互斥 primitive 轮廓与真实装备 PNG，E44 已接入 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 武器/盾牌骨架挂接（`web-replica-temporary` / `B-inferred`），当前可见基础组仍为 `web-replica-temporary` 8 组。非零颜色索引已接入 WebGL 片元着色器乘法近似（`web-replica-temporary` / `gpu-multiply-approximation`），但原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍标 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。`Height/Face/HairStyle/...` 全字段驱动、`weapon_ammo`、不支持模型、非武器 key 附件、`TObjects` join、E41 基础预设最终应用、NPC 外观、7 类动作之外的浏览器动作与 `CB6/CB7` 缺失外观仍待补齐。
7. **已完成：** `src/reference.js` 的 `warExpByLevel` 已按实际字段 `war_record_level` 建索引并排除 L0 哨兵，`/api/reference` 与回归测试均确认 `warlevelDef.pointMatchesAgainstWarExp=200`、`comparedPointRows=200`；`skillDef.pointMatchesAgainstSkillExp=1000`、`comparedPointRows=1000`。

### 8.2 原版取证优先级（已关闭项与剩余项）

1. **已关闭基础缺口并保留来源边界：** `CharBaseStatus` 八行与 `STR/DEX/VIT/MET/CHA/Bonus` 已归档到 `gayax-character-init.json`，并接入建角；`CharDev.sql` 本身仍缺该表，当前版本原始表文件和 Realm 分支语义可继续只读核对。
2. **部分完成：** `chardefault.c` 对应的初始化函数已反编译并转化为建角归档与事务；尚未闭合的字段语义应继续核对：
   `DoCreateChar/DoUpCreateChar/DoUpCreateChar2`、`set_default_stat`、`set_default_location`、`set_default_faction`、`set_default_item/take_default_item`、`set_default_skill`、`set_default_spellbook`、`set_default_shortcut`。
   目标产物：每个函数的输入字段、常量/查表来源、对 `IChar`/附属表的写入、边界条件与错误码。
3. **部分完成：** 普通升级路径已消费 1–100 级经验指引与资源表，以下原版函数仍待完整反编译与替代临时规则：
   `get_exp_guideline_table_value`、`save_player_level_exp`、升级处理、`get_war_exp`/军功表读取、`get_skill_def`/技能经验与技能点处理；解释 `exp_guideline` 101–200 空值、L100 `2^32`、`skill_exp` 701+ 饱和、`warlevel_sum` 的 1–3 舍入差、`lose_exp` 用法。
4. **验证建角网络链路。** 在复制环境和快照下抓取或静态追踪 `t_UpCreateChar(.2)`、`t_UpGetCharacterBaseStatus`、`t_CharacterBaseStatus`，确认 `Race/Class/Gender` 数字与上面映射完全一致，并确认 `CreateLocID`、属性点范围、`Bonus` 校验规则及名称编码。
5. **取得当前版本 CharDev schema。** 当前版本 `IChar`、`ICharItem`、`ICharSkill`、`ICharRecast` 与两张 Craft 表的 FRM/MYD 仍未导出；不要将旧 `CharDev.sql` 当权威 schema。
6. **剩余外观映射。** 模型/贴图、核心蒙皮/KF、八族/性别及 Mob `model` 映射已接入，M9 已补齐装备驱动的 primitive 轮廓与装备 PNG，E44 已补齐 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 真实 NIF 骨架挂接；仍需用 `lookcode.txt` 与服务端 `Height/Face/HairStyle/HairColor/BeardStyle/BeardColor/model` 闭合角色外观选择，补齐 `weapon_ammo`、不支持模型、非武器 key 附件、`TObjects` join、基础预设最终合并、NPC 外观、扩展动作语义并解释 `CB6/CB7` 空块；动态颜色方面，非零颜色索引已接入 GPU 乘法近似，仍需闭合原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合（`DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`）。

### 8.3 推荐接入顺序

1. 数据层（已基本完成）：文本/成长表/`Skill`/legacy SQL/`characterReference`/`characterSchema` 已导入、校验并保留 provenance；reference API 审计也已与源表对账；后续只需按需补 `strength*.txt` 等战斗相关表。
2. 证据补齐：恢复 `CharBaseStatus`，反编译 `chardefault.c` 与升级函数。
3. **建角已完成主体：** race/class/gender、30 点属性、真实资源、默认装备/技能/法术书/快捷栏、阵营与三村投影已在事务内落地；后续只补全外观字段和旧区原生运行。
4. **成长部分完成：** `exp_guideline` 1–100 与 `hp/mp/sp` 已驱动升级；继续恢复原版击杀经验/命中/伤害/掉落/技能效果、`skill_exp`、`war_exp` 与死亡惩罚，逐项替换 `web-replica-temporary`。
5. **呈现原则：** 界面与文档必须区分“原版数据/已恢复结构”“Web 临时公式”与“缺失原数据”，不得把职业 L1 表、基础核心动作或临时数值包装成完整原版复刻。

---

## 9. 可复现命令与输入哈希

以下命令均从仓库根目录 `C:\Users\hyc\Documents\gayax` 执行，用于只读复现或运行现有测试。

### 9.1 SQL 表数、INSERT 数与 `IChar` 列数

```powershell
@'
import fs from 'node:fs';
for (const f of ['CharDev.sql','level.sql','warlevel.sql','skill.sql']) {
  const p = `gayax-web/imports/gayax-server/mysql/CharDev/${f}`;
  const s = fs.readFileSync(p, 'utf8');
  const cs = [...s.matchAll(/^CREATE TABLE ([^ (]+)/gm)].map(m => m[1]);
  const ins = [...s.matchAll(/^INSERT INTO ([^ (]+)/gm)];
  console.log(f, { creates: cs.length, inserts: ins.length, tables: cs });
}
const s = fs.readFileSync('gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql', 'utf8');
const body = s.match(/CREATE TABLE IChar \((.*?)\n\) TYPE=InnoDB;/s)?.[1] ?? '';
const cols = body.split('\n').map(x => x.trim()).filter(x => /^[A-Za-z_][A-Za-z0-9_]*\s/.test(x) && !/^(PRIMARY|KEY|UNIQUE|FOREIGN|CONSTRAINT)\b/i.test(x));
console.log('IChar columns =', cols.length);
'@ | node --input-type=module -
```

### 9.2 成长表行数/列数与 `exp_guideline` 空值保留

```powershell
@'
import fs from 'node:fs';
const root = 'gayax-web/imports/gayax-server';
for (const f of ['hp.txt','mp.txt','sp.txt','hp_regen.txt','mp_regen.txt','sp_regen.txt','exp_guideline.txt','war_exp.txt','skill_exp.txt','skill_point.txt','strength.txt','strength_mod.txt']) {
  const ls = fs.readFileSync(`${root}/${f}`,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());
  const h = ls[0].split('\t').length;
  const rows = ls.slice(1).map(x=>x.split('\t').length);
  console.log(f, { headerCols:h, rows:rows.length, colHistogram:[...new Set(rows)].map(n=>`${n}:${rows.filter(x=>x===n).length}`).join(',') });
}
const exp = fs.readFileSync(`${root}/exp_guideline.txt`,'utf8').split(/\r?\n/).filter(x=>x.trim());
console.log('exp lines 99-108:', exp.slice(98,108));
const content = JSON.parse(fs.readFileSync('gayax-web/imports/gayax-content.json','utf8'));
console.log('content', {
  schemaVersion: content.schemaVersion,
  expGuidelineRows: content.levelTables.expGuideline.length,
  expGuideline101: content.levelTables.expGuideline[100],
  expGuideline107: content.levelTables.expGuideline[106],
  expGuideline200: content.levelTables.expGuideline.at(-1),
  legacyProgressionTableRows: Object.fromEntries(
    Object.entries(content.legacyProgressionTables).map(([name, rows]) => [name, rows.length]),
  ),
  characterReference: {
    races: content.characterReference.races.length,
    classes: content.characterReference.classes.length,
  },
  characterSchema: content.characterSchema,
});
'@ | node --input-type=module -
```

### 9.3 文本表与 level/warlevel/skill SQL 逐行对账

```powershell
@'
import fs from 'node:fs';
const root = 'gayax-web/imports/gayax-server';
const raw = f => fs.readFileSync(`${root}/${f}`,'utf8').split(/\r?\n/).filter(x=>x.trim()).slice(1).map(x=>x.split('\t').map(v=>v.trim()));
const sql = (f,t) => [...fs.readFileSync(`${root}/mysql/CharDev/${f}`,'utf8').matchAll(new RegExp(`INSERT INTO ${t} VALUES \\((.*?)\\);`,'g'))]
  .map(m=>m[1].match(/'(?:\\.|[^'])*'|[^,]+/g).map(v=>v.startsWith("'")?v.slice(1,-1).replace(/\\r/g,'').trim():v.trim()).map(Number));
const exp = raw('exp_guideline.txt'), lvl = sql('level.sql','level_def');
console.log('level_point mismatches', exp.slice(0,100).map((r,i)=>[i+1,Number(r[2]),lvl[i][1]]).filter(x=>x[1]!==x[2]));
const war = raw('war_exp.txt'), wl = sql('warlevel.sql','warlevel_def');
console.log('war_point mismatches', Array.from({length:200},(_,i)=>i+1).filter(i=>Number(war[i-1][1])!==wl[i][1]));
let wcum=0, bad=0; for(const [,p,sum] of wl){ if(sum!==wcum)bad++; wcum+=p; }
console.log('warlevel_sum non-cumulative rows', bad);
const sk = raw('skill_exp.txt'), sl = sql('skill.sql','skill_def');
console.log('skill_point mismatches', Array.from({length:1000},(_,i)=>i+1).filter(i=>Number(sk[i-1][1])!==sl[i][1]).length);
'@ | node --input-type=module -
```

### 9.4 `Skill.frm/MYD` 解析与职业计数

```powershell
@'
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const mod = await import(pathToFileURL(path.resolve('gayax-web/scripts/legacy-mysql.js')).href);
const root = 'gayax-web/imports/gayax-server/mysql/NewWorld';
const t = mod.readLegacyTable(`${root}/Skill.frm`, `${root}/Skill.MYD`);
const classes = ['knight','warlock','slaughter','mystic','templar','wizard','rogue','bard'];
console.log({ recordLength:t.recordLength, columns:t.columns.length, rows:t.rows.length, masks:[...new Set(t.rows.map(r=>r.class))] });
console.log(Object.fromEntries(classes.map(c=>[c, t.rows.filter(r=>r[`${c}_max_skilllevel`]>0).length])));
console.log('usable rows', t.rows.filter(r=>classes.some(c=>r[`${c}_max_skilllevel`]>0)).length);
'@ | node --input-type=module -
```

### 9.5 `zoned` 关键字符串偏移

```powershell
@'
import fs from 'node:fs';
const p = `${process.env.TEMP}/gayax-re/server/home/game/newworld/zoned/zoned`;
const b = fs.readFileSync(p);
for (const key of ['insert into IChar set','CharBaseStatus','TimeLastRelease','ConfigBitFlags','eGENDER_UNKNOWN','t_UpCreateChar','set_default_location','take_default_item']) {
  console.log(key, b.indexOf(Buffer.from(key,'latin1')));
}
'@ | node --input-type=module -
```

### 9.6 首轮占位检索与当前验证入口

```powershell
rg -n "CREATE TABLE IF NOT EXISTS characters|DEFAULT 100|createCharacter\(|awardProgress|saveCharacterState|saveCharacterPosition" gayax-web/src/db.js gayax-web/src/realtime.js
rg -n "CHARACTER_COLORS|function validateCharacter|POST.*/api/characters|spawnSource" gayax-web/src/server.js gayax-web/src/worlds.js
rg -n "raceCatalog|classCatalog|sourceDescriptionOrder|legacyTables|characterCreationDataStatus|war_record_level|warlevelComparable" gayax-web/src/reference.js
rg -n "characterCreationDataStatus|expRows|levelDefRows|characterSchemaTables" gayax-web/src/reference.js gayax-web/imports/gayax-content.manifest.json
```

上述命令保留首轮占位/接线核查用途；当前应同时检索 `starterVillageId`、`character-init`、`initialState`、`GAMEPLAY_RULES`、`applyCombatReward` 与 `equipInventoryItem`，并以测试与 `/api/character-options`、`/api/gameplay/rules` 为准。

### 9.7 测试与参考 API 复现

当前在 `gayax-web` 目录直接使用 Node 测试运行器复现；首轮审计基线为 46/46，历史 E44 **42 文件 220/220**、技能分类轮 **48 文件 248/248**、E48 **49 文件 254/254**、E49 **51 文件 274/274** 均作历史；E51 的 **61 个测试文件、327/327** 为前一完整基线。E52 最终验收已完成服务端定向 **16/16**、扩展后端回归 **29/29**、`character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**；最终全量 Node（`--test-concurrency=2`，`duration_ms=155236.3944`）为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 期望 `1909 B` 而外部 VMDK 描述符已有 `1887 B` 漂移，本轮未主动修改 VMDK。新版 `client-entry-flow` Chromium 在两处交互缺陷修复后复跑，最终 **14/14**（脚本 mtime `2026-12-16 14:31:00`、报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`；新增 `createdCharacterResetsManualStarterAndRefreshesPreview` 与 `duplicateEntryClickOpensOnlyOneTicket`，大厅 `1407/4221`、预览 `1343/2829`、背景 `0`，错误均 0）。E49 当轮定向：传送 5 文件 **21/21**、技能证据分类 6 文件 **35/35**、外观/武器 6 文件 **30/30**，另列 `world-renderer` **16/16**、`dynamic-color-rendering` **4/4**；Chromium 独立历史基线：技能 UI 12/12、M6 11/11、M8 9/9，M7 已按 E49 复跑 9/9；新拓扑：技能证据 12/12、门模型 9/9、实体门 7/7、工作台归档 12/12、三国逐村 7/7、陈设 11/11、主线修复 9/9、M5 全流程 16/16（E49 历史复跑），合计 83/83 断言；主流程浏览器/网络/服务端错误均为 0，`portal-models` 与 `village-props` 的 404/回退分支为测试主动注入的预期诊断：

```powershell
Push-Location gayax-web
node --test --test-reporter=spec
Pop-Location
```

从仓库根目录只读调用 `referenceOverview()`，可复现 reference API 的行数与审计统计（应看到 `warlevelDef.pointMatchesAgainstWarExp=200, comparedPointRows=200` 与 `skillDef.pointMatchesAgainstSkillExp=1000, comparedPointRows=1000`）：

```powershell
@'
import { referenceOverview } from './gayax-web/src/reference.js';
const overview = referenceOverview();
console.log(JSON.stringify({
  characterReference: {
    races: overview.summary.characters.raceCatalog.length,
    classes: overview.summary.characters.classCatalog.length,
  },
  progression: overview.summary.progression,
}, null, 2));
'@ | node --input-type=module -
```

### 9.8 输入哈希（SHA-256）

当前 `gayax-content.json` 为 **`schemaVersion 6`、`outputSize: 31018491`、SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`**，`manifest` 生成时间 `2026-12-15T14:49:33.431Z`。第十四轮在同一 manifest 中追加 NPCSay 中文源与商店/任务审计；下表原始输入文件哈希保持不变。

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-client/lang/936/lookcode.txt` | 1,241 | `1a205618fb76ef83a7353f151b62e666e6e30f55473e8c1ab0b7f75d11ed2bd9` |
| `imports/gayax-client/lang/936/strdef.txt` | 17,794 | `90a2d19661d04a86b60ff2ffeee7098556f25ec9b401f6582d465776e7d76692` |
| `imports/gayax-server/lang/936/string_name.txt` | 6,571 | `3700e08ab2d39abc1234c8e982cb040d8cc06b45484fa1a0090d1e135f108868` |
| `imports/gayax-server/lang/936/string_skill.txt` | 11,805 | `440f765eb498d3bd4483e1d3b2b297ebcde57b13d4ea4626681fa415b61ca6d2` |
| `imports/gayax-server/hp.txt` | 8,729 | `28c7918fc0ea6144eb6c68b2136112a2915a08f24c6f7d28efe520dba8fce2df` |
| `imports/gayax-server/mp.txt` | 6,756 | `a3890d2d25beec559c29548f8fb31501f21c14009aa05f5b7137524612222441` |
| `imports/gayax-server/sp.txt` | 6,179 | `45b0ca06fdab2df5fd9ef917d6ad152fdb831ebfe61d043f0ba80025fc8c7ad2` |
| `imports/gayax-server/hp_regen.txt` | 7,053 | `18a96e8f13385a037fba8a039233e4d3830b81cbc3481fc8a380c19c40078360` |
| `imports/gayax-server/mp_regen.txt` | 5,155 | `c3048ac03490449a31d61d261e17dfe46674d364f8a985962b9a04aa12841001` |
| `imports/gayax-server/sp_regen.txt` | 7,556 | `d901f429aabcd49edd16a166d185c62dcb03744a2b058c74b3abfa94798f9a43` |
| `imports/gayax-server/exp_guideline.txt` | 2,027 | `431aa51f8e00a4d55168ce7709f4104b97662689d34c6d57d7c6898ee69bcd89` |
| `imports/gayax-server/war_exp.txt` | 3,314 | `bded781e1ba63a0088970337dddd8eae99b4b0b17594c86b67ee5aa6fa31beee` |
| `imports/gayax-server/skill_exp.txt` | 14,242 | `8e48b25e49631e4c9705d3ce2d96dff5d5824a985c8e2ef0eafdbde97f84a6ed` |
| `imports/gayax-server/skill_point.txt` | 227 | `f33454b33ca22e6dc49dfcbc4f0147048552e8891848f9c7d97a47066fba2742` |
| `imports/gayax-server/strength.txt` | 2,799 | `f2cb79669c4492633270b4967075ba2da6124323de2b986b29096a4a5627c3e8` |
| `imports/gayax-server/strength_mod.txt` | 227 | `d1422f89d98ab7ff4ab45746ec657186f16395fbd404f2e9d920cb08925b5292` |
| `imports/gayax-server/mysql/CharDev/CharDev.sql` | 73,761 | `2f8dfb4dd0c5a23b019288c0dabeda9a252ebe338b4bfd2ea6727a6945962776` |
| `imports/gayax-server/mysql/CharDev/level.sql` | 6,099 | `798aa8dfadc6845db23805eeb9f25a3542a6d821dbb0aadb565539dec03a4295` |
| `imports/gayax-server/mysql/CharDev/warlevel.sql` | 12,782 | `c37855d172ab317b2a50d1d07722a44a7f77baa9084ab74e9a09c8e77ed80564` |
| `imports/gayax-server/mysql/CharDev/skill.sql` | 63,983 | `d988541d3f406a17860b29b16a22558fbc59aa25d015f15bf957c2f657f774ec` |
| `imports/gayax-server/mysql/NewWorld/Skill.frm` | 10,274 | `34eeccb25fd3025aa43585ec9526d1e57b44a0125b313c790dc49c605c261da8` |
| `imports/gayax-server/mysql/NewWorld/Skill.MYD` | 135,655 | `9f914c90ac2d42ab9492143c8155dd9f27581fd79f352301597b6837a2c94e0b` |
| `imports/gayax-content.json` | 31,018,491 | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` |
| `imports/gayax-content.manifest.json` | 10,206 | `8c6f6149331dc1dfe8c37bfc80973d7586e1e5ad789ac5aa26b5389d72368550` |
| `%TEMP%/gayax-re/server/home/game/newworld/zoned/zoned` | 3,380,823 | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` |

---

## 10. 证据路径索引

- 原始服务端二进制：`%TEMP%\gayax-re\server\home\game\newworld\zoned\zoned`
- 原始服务端文本：`gayax-web/imports/gayax-server/`（成长表与语言表；`strength*.txt` 存在但尚未接入玩法）；`%TEMP%\gayax-re\server\home\game\newworld\zoned\`（未拷入/未导入的成长/战斗表）
- 原始客户端文本：`gayax-web/imports/gayax-client/lang/936/{lookcode.txt,strdef.txt}`（已进入 manifest 并生成 `characterReference`）
- 原始客户端资源：`Gayax辉煌客户端/Gayax辉煌客户端/Resource/Character/`
- SQL dump：`gayax-web/imports/gayax-server/mysql/CharDev/{CharDev.sql,level.sql,warlevel.sql,skill.sql}`（`CharDev.sql` 为 schema 摘要；其余三份为 `legacyProgressionTables` 数据源）
- NewWorld FRM/MYD：`gayax-web/imports/gayax-server/mysql/NewWorld/`（当前 11 对表，包含 `Skill` 与 `NPCSay`）
- 当前内容：`gayax-web/imports/gayax-content.json`、`gayax-web/imports/gayax-content.manifest.json`
- 导入/解析：`gayax-web/scripts/import-gayax-content.js`、`gayax-web/scripts/gayax-mysql-normalizer.js`、`gayax-web/scripts/legacy-mysql.js`
- Web 角色/成长与参考页：`gayax-web/src/db.js`、`gayax-web/src/game-data.js`、`gayax-web/src/server.js`、`gayax-web/src/worlds.js`、`gayax-web/src/realtime.js`、`gayax-web/src/reference.js`、`gayax-web/public/app.js`
- 回归测试：`gayax-web/test/content.test.js`
- 既有知识库：`Gayax逆向知识库/02-系统与协议.md`、`03-证据台账.md`（E12/E20）、`05-后续分析任务.md`（R-007/R-016/R-017）

