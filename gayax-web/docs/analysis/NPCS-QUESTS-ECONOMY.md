---
title: NPC、商店经济与任务系统逆向审计
date: 2026-12-15
status: completed
tags:
  - gayax
  - audit
  - npc
  - shop
  - economy
  - quest
  - reverse-engineering
---

# NPC、商店经济与任务系统逆向审计

> **当前实施状态同步（2026-12-16，E49 精确 Mob AI 兼容接入轮）**：本文保留 2026-12-15 首轮逆向审计记录；涉及“当前 Web”时以本段为准。统一内容快照仍为 **schema v6、31,018,491 字节、SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`**；传送拓扑另用 `imports/gayax-zoning-points.json`（110 原始行，236,956 字节，SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc`）。测试口径：历史 E44 为 **42 个测试文件、220/220 通过**，技能分类轮 **48 个测试文件、248/248 通过**，上一轮 **48 个测试文件、249/249 通过**；当前最终全量 Node 回归为 **51 个测试文件、274/274 通过、0 失败、0 跳过**（含 E49 Mob AI 新增 20 项）。
>
> NPC 身份/台词、Goods 商品、Item.cost 与 QuesterID 锚点直接使用；交互距离 180、买入原价、25% 卖出、单次最多 10 件、击杀 3 只奖励 120 金币与 80 经验、任务接取/进度/交付与买卖事务均标记 `web-replica-temporary`，游戏内 M6 独立历史基线 Chromium 11/11，新拓扑工作台证据归档 **12/12**。后续 M7 已接入真实 `PatrolNode` 巡逻与主动 Mob AI，E49 进一步接入 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽求援及状态清理，整体为 hybrid AI（按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链/16 Art 槽位与怪物技能尚未闭合）；M8 已接入 95 个 KF 动画束、1,191 个蒙皮 primitive 与 WebGL2 骨骼调色板，Chromium 9/9。M9 已接入装备驱动 32 槽 lookcode、互斥 primitive 轮廓、真实装备 PNG 与工作台专项 6/6（工作台 `connected=5`），E44 已将 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 的真实 `item.grs` NIF 通过 GPU 静态网格与角色姿态骨骼矩阵挂接（`web-replica-temporary` / `B-inferred`），`m9-weapon-attachment-probe` 10/10。非零颜色索引已接入 WebGL 片元着色器乘法近似（`web-replica-temporary` / `gpu-multiply-approximation`；重跑动态颜色探针 7/7）；外观定向 6 文件 **30/30**、技能证据分类 6 文件 **35/35**、技能 UI Chromium **12/12**，另列 `world-renderer` **16/16**、`dynamic-color-rendering` **4/4**；新拓扑 `portal-gates` **7/7**、`portal-models` **9/9**、技能证据 **12/12**，M7 已按 E49 复跑 **9/9**。
>
> 地图传送现为 17 节点/18 条无向边/36 个有向门：17 条边直接来自原 `ZoningPoint`（110 行恢复 17 条活跃子图双向边/34 条有向记录），第 18 条 `499↔410` 为组合区 499 到子区 410 的成员映射，`webDerivedEdges=0`。已删除 `199↔131` 与 `410↔599`，新增 `121↔131`、`199↔299`、`299↔399`、`199↔599`；三村到 Zone 599 为 1/2/3 跳。`199→599` 需票券 2031 `[票]赤色沙漠之岛`，反向需 2030 `[票]荷雷森港口`（`needItemType=2/disappear`），当前 Web 临时放行且不强制、不扣除。6 个原版 Portal 锚点门使用 `es_portal`，30 个 Web 实体门位使用 `ge_portal`，404 回退与交互保持；Node 已逐门遍历 36 门，本轮新拓扑 Chromium 门模型 **9/9**、实体门 **7/7** 已通过。49 条客户端 Zone 中仅 17 活跃可玩；实体门位/触发时点仍属 Web 实现，UV/动画控制器、精确碰撞/动态阻挡及 `do_event_teleport` 事件链未恢复。
>
> `TObjects` 已全量只读归档：28 个 GRS、5,029 条，`TOBJECTS_JOIN_UNRESOLVED`；据此导出 14 个共享陈设资产与三村 25 个临时实例，已真实绘入 WebGL 并通过本轮新拓扑 `village-props` **11/11**、`tri-village` **7/7**；`ObjectSpawn` join 与原版布局仍未恢复，装备 `TObjects` join 未闭合。技能 65 条均有 `skillRuntime`，23 主动、13 被动、3 系谱、1 未确认 `62` 与 2 系统专用 `79/80`，可学习 40；23 个主动仍为 `web-replica-temporary`，不可施放技能稳定返回 `SKILL_EFFECT_UNRESOLVED`。
>
> 基础预设最终应用、NPC 外观、`weapon_ammo`、不支持模型 `135/189/294/305/307` 与非武器 key 槽（`ITEM_KEY_ATTACHMENT_NOT_RENDERED`）仍未闭合；原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍标 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`，不得写成原版精确染色已恢复。关键缺失边界未变：`Merchant` 行数据、`Item + 0x3c` 折扣映射、`NewQuest/NewQuestStep` 数据与完整原版任务链仍未恢复。

## 1. 范围、方法与结论摘要

本审计只读检查 Gayax 的服务端提取数据、MySQL 5.0 FRM/MYD、`zoned` 静态反汇编、`qst_files` 与当前 Web 实现，不启动原服务或原客户端，不修改原始客户端/服务端和 VMDK。目标是把“NPC 台词、商店经济、任务系统”中可直接使用的原版数据、已恢复但缺数据行的代码结构、以及 Web 临时补全边界分开记录。

证据等级：

- **A-确认**：表结构、查询字符串、函数路径、真实数据行、哈希或自动化测试直接可核验。
- **B-推断**：多个独立证据一致，但缺少运行时或完整数据验证。
- **C-待验证**：只有局部字段、函数片段或候选列映射，尚未闭合。

### 核心结论

1. **NPC 行为台词已真实接入，但默认对话树未恢复。** `NPCSay.frm/MYD` 可解析为 21 行、66 列、424 字节固定行宽；`string_npcsay.txt` GBK 文本有 269 个非空条目。21 条 NPC 行为定义中共有 100 个正概率槽位，99 个能映射到中文原文，唯一缺失行号是 `1005101`（SayID 1005，且无 Mob 引用）。`determine_npcsay_id_by_prob` 等行为播报函数只证明随机播报机制，不能冒充按按钮展开的商店/任务对话协议。
2. **商品与任务 NPC 身份来自真实引用，但服务业务表缺数据。** `Goods` 有 2,783 行，覆盖 119 个 MerchantID；`NPCSpawn` 保留 `MerchantID / QuesterID / QuestProviderID` 等职责。可玩区 `QuesterID 1–10` 均在 Zone 199，但没有任何 `QuestProviderID=1`。因此 Web 端可以基于真实 NPC 锚点提供临时服务，却不能声称恢复了原版任务发布链。
3. **商店容量与价格公式结构已反汇编，但真实价格不可计算。** `read_merchant_table` 证明普通商店 60 槽、二手商店（`flag & 8`）10 槽；普通商店加载器忽略 `Goods.flag / num / GoodsID`，只读取 `ItemID`，是无限货架。`calculate_price` / `calculate_price_selected` 已还原阵营/等级修正与 `sellrate / buyrate` 的价格结构，但提取包没有 `Merchant` 表行，且 `Item + 0x3c` 折扣字节到命名列的映射未闭合，不能计算或宣称某个真实成交价。
4. **任务状态机已恢复，但任务内容缺失。** `read_newquest_table` / `read_newqueststep_table` 已恢复 17 个 Quest 字段、24 个 QuestStep 查询字段、9 种输入、等级/种族/职业/前置任务条件、12 个运行任务槽、64 条提供列表上限、1–2048 完成位图、`QuestID > 2048` 瞬时任务和 `NextStepID < 10` 终止语义。提取包没有 `NewQuest` / `NewQuestStep` 表行，只有 3 个旧 `.qst` 样本与 `qsttool_manual.txt`，不能据此编造当前中文原版任务线。
5. **当前 Web 已把可用原版引用接成闭环，临时规则透明隔离。** NPC 身份/台词、Goods 商品、Item.cost 与 QuesterID 锚点直接使用；交互距离 180、买入原价、25% 卖出、单次最多 10 件、击杀 3 只奖励 120 金币与 80 经验、任务接取/进度/交付与买卖事务均标记 `web-replica-temporary`。SQLite 的 `character_quests` 与战斗奖励同事务，防止背满重试或重复交付造成状态漂移。

## 2. 输入与数据可得性

### 2.1 输入文件

| 输入 | 当前证据 | 等级 | 说明 |
| --- | --- | --- | --- |
| `gayax-web/imports/gayax-content.json` | schema v6，31,018,491 字节，SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` | A | 21 NPCSay、2,783 Goods、4,350 Mob 等规范化内容 |
| `imports/gayax-server/lang/936/string_npcsay.txt` | SHA-256 `8feac8c6818e78eac150090f6e7a2d6e2edaec41247cd093a768e7ef58b6036d`；269 个非空条目 | A | GBK 文本，按 lineId 映射到 NPCSay 槽位 |
| `imports/gayax-server/mysql/NewWorld/NPCSay.{frm,myd}` | 66 列、424 字节行宽、21 行 | A | 行为播报事件槽位与概率 |
| `imports/gayax-server/mysql/NewWorld/Goods.{frm,myd}` | 5 列、21 字节行宽、2,783 行、119 个 MerchantID | A | 商品仅含 `GoodsID / MerchantID / ItemID / flag / num` |
| `imports/gayax-server/mysql/NewWorld/Item.{frm,myd}` | 97 列、882 字节行宽、11,761 行 | A | 本节使用稳定字段 `Item.cost`，并保留 `cost_reduction` 未采用边界 |
| `NewWorld/Merchant.{frm,myd}` | **当前提取包中不存在** | C | 缺真实倍率、flag 与买卖统计行 |
| `NewWorld/NewQuest.{frm,myd}`、`NewQuestStep.{frm,myd}` | **当前提取包中不存在** | C | 只能通过反汇编查询与 3 个旧 `.qst` 文件研究结构 |
| `qst_files/*.qst` | 3 个真实样本 + `qsttool_manual.txt` | A（样本）/ C（当前任务） | 样本为旧韩文文本，含旧 QuesterID，不能冒充当前中文任务链 |
| `zoned` | ELF32 x86，SHA-256 `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` | A | 商店、任务函数与字符串可直接核对 |

### 2.2 数据矩阵

| 能力 | 原版证据 | 当前可用数据 | 合规状态 | 等级 |
| --- | --- | --- | --- | --- |
| NPC 身份与职责 | `NPCSpawn` 字段、`read_npcspawn_table` | 541 个初始实体带原表职责 | 已作为运行实体公开 | A |
| NPC 行为台词 | `NPCSay`、`string_npcsay.txt`、`determine_npcsay_id_by_prob` | 21 条定义、99/100 正概率槽位中文 | 已原样展示；随机触发函数未接入 | A / C |
| 普通货架 | `read_merchant_table` 查询 `Goods` | 2,783 条、119 MerchantID | 基于真实 `Goods`/`Item.cost` 报价 | A（货架）/ C（价格） |
| 真实买入/卖出价 | `calculate_price*` 公式结构 | 缺 `Merchant` 行与折扣列闭合 | 暂用 `web-replica-temporary` | A（结构）/ C（数值） |
| 二手商店库存 | 10 槽结构、上下架/减量/重排/保存函数 | 缺运行时实例与持久化文件 | 未实现 | A（机制）/ C（数据） |
| 任务结构 | `NewQuest` / `NewQuestStep` 查询和状态机 | 表行缺失、3 个旧 `.qst` | 临时沙盒任务 | A（结构）/ C（内容） |
| 原版任务链 | `QuestProviderID`、QnA/物品/金币/区域/等级步骤 | 可玩区无 `QuestProviderID=1` | 未实现 | A（边界） |
| Web 闭环 | SQLite 事务、WS 协议、前端弹层、测试 | 购买/出售/任务接取/击杀/交付 | 已实现并标记临时规则 | A |

## 3. NPCSay 行为台词

### 3.1 数据结构与事件

`NPCSay` 表保存 7 类行为事件的若干槽位：`idle / patrol / agro / battle / flee / kill / killed`。每个槽位有行号和概率，中文文本位于 `lang/936/string_npcsay.txt`。

当前规范化做两件事：

1. 把 269 个 `lineId -> text` 建立映射；
2. 对 `probability > 0` 且有非空文本的槽位写入 `text`。

结果：

- 正概率槽位：100；
- 成功映射：99；
- 缺失：`1005101`（属于 `SayID=1005`）；
- `SayID=1005` 没有 Mob 引用，因此缺失不会破坏当前 NPC 展示。

例如 `Mob 50099` 的 `SayID` 能解析出两条正概率 `idle` 行：

```text
1001101 / 40% / 便宜点卖给你，来看看吧。
1001102 / 40% / 今天打折！
```

### 3.2 不能越级推断的部分

- 行为台词说明 NPC 在相应事件下可能说什么，不证明玩家点击 NPC 后会弹哪一段。
- `determine_npcsay_id_by_prob` 证明按概率选择播报的代码存在，但全局随机源、调用节拍与客户端显示时序尚未全部闭合。
- `lang/936/string_npcsay.txt` 中的系统对话文本并不自动等于原版商店欢迎语或任务对话；其中 `welcome / nonwelcome / bye` 应由 `Merchant` 行内的数值索引解释，而该表缺失。

因此 Web 端只把正概率原文作为“原版行为台词”展示，不把「便宜点卖给你」伪装成按按钮触发的商店欢迎语。

## 4. 商店与经济

### 4.1 `Goods` 真实数据

当前 `Goods` 每行仅保留：

```text
GoodsID, MerchantID, ItemID, flag, num
```

2,783 行商品覆盖 119 个 MerchantID。代表性统计：

- `MerchantID=147`：36 行；
- `MerchantID=21`：24 行；
- 商品 21 的第一行：`GoodsID=251, ItemID=1224, flag=0, num=100`。

`Goods` 不含真实买入/卖出倍率、欢迎语索引或商店类型；这些字段在缺失的 `Merchant` 行中。商品定义还依赖 `Item.cost`、槽位、属性等字段，运行时不得信任客户端提交价格。

### 4.2 反汇编恢复的容量和库存语义

`read_merchant_table`（`0x080d2bd8`）的 SQL 为：

```sql
select distinct Merchant.MerchantID, sellrate, buyrate, flag, sold, bought,
       welcome, nonwelcome, bye
from SpawnGroup
left join NPCSpawn on ...
left join Merchant on NPCSpawn.MerchantID=Merchant.MerchantID
where SpawnGroup.type=2 and ZoneID=? and NPCSpawn.MerchantID!=0
  and Merchant.MerchantID is not null
order by Merchant.MerchantID limit ?
```

字段语义：

| 字段 | 语义 | 证据 |
| --- | --- | --- |
| `sellrate` | 玩家买入修正 | `calculate_price` 买入分支使用 `Merchant + 0x04` |
| `buyrate` | 玩家卖出修正 | `calculate_price` 卖出分支使用 `Merchant + 0x08` |
| `flag` | 商店特性位；bit 3 (`& 8`) 为二手商店 | `read_merchant_table` / `DoUpSellItem` |
| `sold / bought` | 商店买卖统计或序号 | 查询字段与后续公告函数 |
| `welcome / nonwelcome / bye` | 欢迎、非欢迎与离开文本索引 | 查询字段，待文本加载函数闭合 |

加载规则：

- `flag & 8 == 0`：普通商店上限 **60**；查询 `Goods` 后只保存 `ItemID`，不保存 `Goods.flag / num / GoodsID`，因此视为无限货架。
- `flag & 8 != 0`：二手商店上限 **10**；保存 `GoodsID / ItemID / num`，其中 `num` 截钳到 99，并维护 `sold / bought` 与二手商品槽。
- `get_empty_merchant_slot` 只检查 10 个二手槽；空槽返回 -1 表达满货架。
- `begin_shop` 为首个普通货架调用 `calculate_price(..., 0)`，为二手货架读取 `Goods.num`；关闭商店时减少访客数，访客归零时二手货架执行 `rearrange_merchant_goods` 与 `save_merchant_goods2nd`。
- `DoUpSellItem` 在二手货架计数达到 10 时拒绝继续收购；这属于二手商店行为，不应错误套用到所有商人。

### 4.3 买入数量语义

`adjust_buy_num` 显示：

- 数量为 0 时钳制到 1；
- 普通货架若 `Item` 不可堆叠，强制 1；可堆叠最高 99；
- 二手货架数量不得超过当前货架余量，不可堆叠同样强制 1。

当前 Web 对所有商品统一限制单次 1–10 且逐件非堆叠，这是为复用现有 24 槽背包与交易事务而设的临时规则，并非原版规则。

### 4.4 价格公式结构

`calculate_price`（`0x080d3f7c`）与 `calculate_price_selected`（`0x080d4188`）都先计算阵营与等级修正。按函数常量与结构整理为：

```text
R = spawnfaction_vs_spawnfaction(playerSpawn, merchantSpawn)
level = player.level

F = clamp((R - 300) / 3, -100, 100)
L = clamp(2 * (level - 50), -100, 100)
Q = (400 - F - L) / 400

P_buy  = round(basePrice * (100 + Q * sellrate) / 100)
P_sell = round(basePrice * (100 - Q * buyrate) / 100 * (100 - discount) / 100)
```

`calculate_price` 的普通买入分支使用 `Merchant.sellrate`，卖出分支使用 `Merchant.buyrate` 与 `Item + 0x3c` 字节。`calculate_price_selected` 对玩家背包物品使用同样结构，并在堆叠物品分支调用 `calc_bag_contents_buying_price`。

### 4.5 尚未闭合的部分

以下缺口阻止把公式直接用于真实成交：

1. 提取包没有 `Merchant` 行，无法获得 21、147 等商人的真实 `sellrate / buyrate / flag`；
2. `Item + 0x3c` 折扣字节虽很可能对应规范化对象中的折扣/减价字段，但尚未通过 FRM 列偏移与真实交易逐项对照闭合；
3. `spawnfaction_vs_spawnfaction` 返回值的数值范围与阵营表解释仍需动态或更完整调用链确认；
4. 二手店库存由运行时实例、公告和保存函数共同维护，当前没有原服库存快照；
5. 堆叠/不可堆叠、lore item、装备状态与重量约束未全部接入。

因而 Web 当前成交策略是：

- 买入价：`Item.cost`，不采用 `cost_reduction`；
- 卖出价：`max(1, floor(Item.cost * 0.25))`；
- 单次购买 1–10；
- 普通货架无限，二手库存与买卖统计未启用；
- 所有字段由服务端生成并在 UI 中标明 `web-replica-temporary`。

## 5. 任务系统

### 5.1 旧 DDL 与当前运行态的结构漂移

`CharDev.sql` 的 `ICharQuest` 有 8 列：

```text
CharID, CompleteQuest1 char(128), CompleteQuest2 char(128),
ActiveQuest1Id, ActiveQuest1Step, ActiveQuest2Id, ActiveQuest2Step, ServerID
```

`CompleteQuest1/2` 共 256 字节，可承载 1–2048 的完成位图；旧 DDL 只显式保存 2 个活动任务。但当前 `zoned` 运行态：

- `alloc_runningquest_idx` 遍历 12 个槽；
- `send_player_quests` 固定初始化 12 个运行任务索引；
- `check_stepinput_runningquest` 遍历 12 个运行步骤；
- `is_quest_completed` 断言 `quest_id > 0 && quest_id <= 2048`，以 `(quest_id - 1) >> 3` 查 256 字节位图；
- `is_quest_instant` 对 `QuestID > 2048` 返回真。

这说明旧 DDL 只能作为历史结构参考，不能当作当前完整的持久化布局。

### 5.2 `NewQuest` 与 `NewQuestStep` 字段

`read_newquest_table`（`0x08059044`）查询：

```text
QuestID, ProvideType, ProvideArg1, ProvideArg2,
ExeCndCharLevelMin, ExeCndCharLevelMax, ExeCndRace, ExeCndClass,
ExeCndPreQuestID, StartQuestStepID, Title, Description1, Description2,
RewardItem1, RewardItem2, RewardExp, RewardMoney
```

`read_newqueststep_table`（`0x080595d0`）查询：

```text
QuestStepID, QuestID, QuesterID,
InputType, Question, Answer1, Answer2, Answer3, Answer4, Answer5,
OutputType, OutputArg1, OutputArg2, OutputArg3,
Reply, RewardExp, RewardAdvnExp, RewardWarExp, RewardMoney,
RewardItem1, RewardItem2, RewardArt, NextStepID, Description
```

标题、描述、问题、回答分别通过 `string_quest_title / string_quest_desc / string_queststep_desc / string_queststep_question / string_queststep_answer` 加载；这些中文表存在，但缺少 `NewQuest` / `NewQuestStep` 的 ID 到文本行的绑定数据。

### 5.3 条件、状态与 9 种输入

`check_quest_execute_condition_for_player` 依次检查：

1. 角色等级落在 `ExeCndCharLevelMin..Max`；
2. 种族位掩码匹配；
3. 职业位掩码匹配；
4. 前置任务在完成位图中。

提供列表还跳过瞬时任务、非 provider 类型、已完成且不可重复任务，并把运行中任务排除；匹配超过 64 条时会截断并记录 `<QUEST> ... > 64`。

任务支持 9 种输入：

| InputType | 语义 | 证据/限制 |
| --- | --- | --- |
| `dclick` | 点击/直接操作触发 | `.qst` 标签枚举 |
| `qna` | 问题与 1–5 个答案 | `send_queststep_qna`、`.qst` 样本 |
| `giveitem` | 向 NPC 提交物品 | `.qst` 样本 `10285:3`、`10789:2` |
| `givemoney` | 提交金币 | 输入枚举与 `quest_input_item_money` 分支 |
| `gotoarea` | 到达目标坐标/半径 | `quest_input_gotommm`，最多登记 2 个 |
| `gotonpc` | 到达指定 NPC 附近 | `.qst` 样本 `50097:50` |
| `getitem` | 获取指定物品 | `.qst` 样本 `10285:3`、`10789:2` |
| `killnpc` | 击杀指定 Mob 范围达到次数 | `quest_input_killnpc`，最多登记 3 个 |
| `levelup` | 达到目标等级 | `.qst` 样本 `10565:10567:3` 与 `levelup=3` |

状态转移：

```text
提供列表 -> 登记运行任务 -> 当前步骤
  -> 输入未满足：重发输入或保留进度
  -> 输入满足：执行输出、发步骤奖励、处理 NextStepID
       NextStepID < 10 -> 终止分支；9 为特殊完成码
       NextStepID >= 10 -> 切换到下一步骤
  -> 非瞬时任务写入 256 字节完成位图 -> 保存 ICharQuest
```

`process_stepinput_runningquest` 在发送下一步骤后，若步骤类型为 `gotoarea/gotonpc/killnpc`，会注册对应的 MMM 索引：击杀最多 3 个，区域/NPC 最多 2 个。

### 5.4 当前任务数据为什么不能直接运行

- `NewQuest` / `NewQuestStep` 表行不在提取包中，无法得到任务 ID、条件、步骤链、奖励和 QuesterID 的绑定。
- 三个 `.qst` 样本（100、124、125）是旧韩文数据，显示完整语法示例，但其 NPC ID、奖励数值和时代与当前可玩世界未建立可审计映射。
- 可玩区没有任何 `QuestProviderID=1`，所以“提供任务列表”的原版职责入口在当前可玩范围不存在。
- 可玩区存在 `QuesterID 1–10`，可作为临时任务的发布/交付锚点，但 QuesterID 原本属于步骤记录，不应被当成完整 provider 系统。

因此当前只实现一条 `sandbox-frontier-trial`：

- 目标：击杀任意 3 只真实敌对 Mob；
- 奖励：120 金币、80 经验；
- 发布/交付：有 `QuesterID` 的原版 NPC；
- 标注：`web-replica-temporary`，并在 NPC 弹层、任务抽屉、协议和文档中重复说明。

## 6. Web 实现映射

| 原版证据 | Web 实现 | 明确边界 |
| --- | --- | --- |
| `NPCSay` + 中文表 | `getOriginalNpcSayLines()`、`npc.dialog.originalSay`、弹层原文 | 不模拟概率抽取与行为触发 |
| `Goods` + `Item` | `getMerchantCatalog()`、`shop.updated` | 只用 `Item.cost`，无 Merchant 倍率 |
| `Merchant` 公式结构 | 文档与规则说明保留 | 不用于当前成交数值 |
| `NPCSpawn` 职责 | `resolveNpcTarget()`、`merchantId/questerId` 校验 | 银行/绑定/强化等只展示身份 |
| `QuesterID` | 临时试炼发布/交付锚点 | 不是原版 NewQuest 数据 |
| 任务状态机结构 | `character_quests` + active/ready/rewarded | 不做 12 槽位图与 QnA 步骤链 |
| `ICharQuest` 旧字段 | 不复用旧二进制布局 | 使用独立 SQLite 关系表 |

关键模块：

- `src/npc-gameplay.js`：规则集中、目录/报价、台词筛选、临时任务与进度纯逻辑；
- `src/game-data.js`：`GAYAX_GOODS`、`listGoodsByMerchant()`；
- `src/db.js`：`character_quests`、购买/出售/接取/交付事务及 `applyCombatReward()` 任务更新；
- `src/realtime.js`：NPC 目标解析、距离/职责/限频、协议与状态同步；
- `public/game-app.js`：NPC 弹层、商品/出售、任务与 HUD、错误和 pending 清理；
- `test/npc-*`：规则、事务与实时端到端回归。

## 7. 风险、验证与下一步

### 7.1 已覆盖验证

- Goods 条数、商家 21/147 货架、Item.cost 与 `cost_reduction` 不被误用；
- 180 距离边界、正概率台词过滤与缺失 `1005101`；
- 余额不足/背满/归属/已装备/部分数量交易的原子性；
- 任务接取防重、真实击杀推进、背满重试不重复计数、交付防重与重连持久化；
- 责任门禁：非 Merchant 不可买、非 Quester 不可接、敌对 Mob 不可当作 NPC；
- 内容快照 v6 与 manifest 台词审计。

### 7.2 下一步取证顺序

1. 从原始 VMDK/MySQL 镜像只读恢复 `Merchant.frm/MYD`，核对 21、147 等活跃商人的倍率、flag 与 welcome 索引。
2. 通过 FRM 列偏移和 `calculate_price` 的反编译对照，闭合 `Item + 0x3c` 折扣字节，并用真实 Item 样本验证浮点取整规则。
3. 恢复 `NewQuest` / `NewQuestStep` 表或当前服务器生成的 `.qst` 文件，先只做只读解析与引用校验，再决定是否导入。
4. 追踪 `QuestProviderID`、`QuesterID`、QnA 与 `killnpc/getitem/giveitem/levelup` 的完整消息协议，避免把旧 `CharDev.sql` 的 2 任务布局当作当前 12 槽运行态。
5. 先补齐二手商店库存生命周期，再设计可回滚的 Web 交易与任务物品流水，保留真实原版与临时规则的双层审计。

