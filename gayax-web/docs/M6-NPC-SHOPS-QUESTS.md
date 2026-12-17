# M6 · 真实 NPC 对话、商店交易与任务沙盒

## 结论

本轮把原版 NPC 身份、中文行为台词与可交易商品接入 3D Web 客户端，并完成一条明确标注为临时规则的“接取任务 → 击杀真实敌对 Mob → 交付领奖”闭环。数据来源、反汇编结论和 Web 补全规则严格分层，不把缺失的原版任务表或商店倍率表伪装成已恢复内容。

- `string_npcsay.txt` 以 GBK 导入，并合并到 21 条 `NPCSay` 定义。269 个源文本 ID 中，100 个正概率槽位有 99 个能解析中文原文；唯一缺失为 `1005101`（`SayID 1005`），且该 SayID 没有 Mob 引用。
- `Goods` 全量导入 2,783 行、覆盖 119 个 `MerchantID`；`merchantId=147` 有 36 项、`merchantId=21` 有 24 项。玩家现在可以在真实 `MerchantID` NPC 处看到原版货架、购买、出售背包物品。
- 反汇编已恢复 `Merchant` 字段语义、普通商店 60 槽 / 二手商店 10 槽容量，以及买入和卖出价格公式结构；但提取包没有 `Merchant` 表数据，且 `Item` 折扣字节到命名列的映射尚未闭合。因此当前 Web 价格只使用 `Item.cost`：原价买入、`floor(Item.cost × 0.25)` 且最低 1 金币卖出，均由 `web-replica-temporary` 明确标记。
- 反汇编已恢复 `NewQuest` / `NewQuestStep` 查询结构、9 种输入、执行条件、12 个运行任务、64 条提供列表上限、1–2048 完成任务位图和 `QuestID > 2048` 瞬时任务语义；但提取包没有 `NewQuest` / `NewQuestStep` 数据，只有 3 个旧 `.qst` 样本，且可玩区没有 `QuestProviderID=1`。因此当前任务目标是临时沙盒剧本，而不是原版任务线。
- NPCSay 来自 `NPCSay` 表与中文文本，商店物品身份来自 `Goods` / `Item`，任务 NPC 锚点来自 `NPCSpawn.QuesterID`；这三类真实引用与 Web 临时规则在协议、数据库和界面中分别标注。
- SQLite 新增 `character_quests` 表与索引。购买、出售、任务接取、击杀进度、任务奖励均使用事务；任务击杀进度与战斗掉落同事务提交或在背满时整体回滚，避免重复推进。
- 工作台新增“NPC / 商店 / 任务证据归档”，以统一 `/api/reference` 数据展示 NPC 职责、`QuesterID 1–10`、Merchant 21 全部货架、NPCSay 原文及任务证据边界；并入 M7 的 17 区真实巡逻统计与全部 49 项 Zone 档案后，E49 历史工作台 Chromium **12/12** 通过。E54 当前地图卡展示 17 节点/18 边/36 个触发方向元数据，旧“36 个实体门”报告仅作历史。
- 测试口径：E54 最终全量 Node（`--test-concurrency=2`，`duration_ms=302995.0656`）为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍是既有 `zoning-points.test.js:106` 外部 VMDK 描述符 `1887 B ≠ 1909 B`；E54 `client-entry-flow` **17/17**、建筑/地表 **13/13**、植被/散布 **19/19**、`portal-gates` **6/6**、`gameplay-teleport-integration` **4/4**，战斗/传送定向 **86/86**。M6 主流程 **11/11**、工作台 **12/12**、旧门模型 9/9、实体门 7/7、M7 9/9 等保留为 E49/E54 前历史基线；此前 E44 42/220、E49 51/274、E52 339/338/1、E53 344/343/1 均不得冒充当前全量。

## 1. 内容导入与证据边界

### 1.1 当前内容快照

| 项目 | 当前值 |
| --- | --- |
| 产物 | `imports/gayax-content.json` |
| schema | `schemaVersion: 6` |
| 输出大小 | 31,018,491 字节 |
| SHA-256 | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` |
| NPCSay 定义 | 21 |
| `string_npcsay.txt` 非空条目 | 269 |
| 正概率槽位 / 已解析 | 100 / 99 |
| 缺失正概率行 | `[1005101]` |
| Goods 行 / 不同 MerchantID | 2,783 / 119 |
| 可玩区 `QuestProviderID=1` | 0 个 |

`imports/gayax-content.manifest.json` 记录了 `string_npcsay.txt` 输入路径与 SHA-256 `8feac8c6818e78eac150090f6e7a2d6e2edaec41247cd093a768e7ef58b6036d`，并输出 `npcSayText` 审计块：

```json
{
  "sourceEntries": 269,
  "nonEmptySourceEntries": 269,
  "referencedPositiveSlots": 100,
  "resolvedPositiveSlots": 99,
  "missingPositiveLineIds": [1005101]
}
```

### 1.2 可直接使用的真实数据

- NPC 身份与位置：`NPCSpawn -> SpawnGroup -> Mob`，保留 `QuesterID`、`MerchantID` 等原表职责字段。
- NPC 中文行为台词：`NPCSay` 的事件槽位、概率、行号与 `string_npcsay.txt` 原文。
- 商店货架：`Goods.MerchantID / ItemID / flag / num` 与 `Item.cost`。
- 可玩区任务 NPC 锚点：`QuesterID 1–10` 均位于 Zone 199；其中 `QuesterID=1` 的 NPC 同时承担 `MerchantID=21`。

### 1.3 明确缺失的原始数据

- 提取包中没有 `Merchant` 表 FRM/MYD 行数据，无法计算各商人的真实 `sellrate / buyrate / flag / sold / bought / welcome / nonwelcome / bye`。
- 提取包中没有 `NewQuest`、`NewQuestStep` 数据表；只有 `100.providing_stone_head.qst`、`124.ita_errand.qst`、`125.mito_training.qst` 三个旧样本和 `qsttool_manual.txt`。样本还使用旧韩文文本和旧 QuesterID，不能直接构成当前可玩区的中文任务链。
- `NPCSay` 是行为播报，不是按按钮展开的系统对话树。`string_npcsay.txt` 中 100–607 的系统对话 ID 也没有被冒充成已恢复的交互协议。
- `QuestProviderID=1` 在可玩刷点中不存在；当前只以真实 `QuesterID` 作为临时试炼的发布/交付锚点。

## 2. NPC 交互与真实台词

### 2.1 交互规则

| 规则 | 当前值 | 来源/边界 |
| --- | --- | --- |
| 交互距离 | 180 世界单位 | `NPC_GAMEPLAY_RULES.interactionRange`，Web 临时值 |
| NPC 动作限频 | 12 次/秒/连接 | `allowNpcAction()`，Web 防护规则 |
| 目标必须存活 | 是 | 服务端从当前 Zone runtime 重新解析目标 |
| 职责校验 | 目标必须有正整数 `merchantId` 或 `questerId` | 服务端按操作分别校验 |
| 客户端可信输入 | 仅目标/物品/数量/任务 ID | 商店编号、报价、商品归属、任务奖励均由服务端生成 |

`npc.interact` 返回的 `npc.dialog` 包含：

- `targetId`、`npcName`、`mobId`、`roles`；
- `originalSay[]`：按 `idle → patrol → agro → battle → flee → kill → killed` 顺序输出正概率且文本非空的真实槽位，含 `event / slot / lineId / probability / text`；
- `quests[]`：仅当目标有 `questerId` 时返回任务摘要；
- `shop`：仅当目标有 `merchantId` 时返回商品目录和背包出售报价；
- `player` 与 `ruleSources`，用于原子刷新前端和区分 `NPCSay`、商店、任务的证据来源。

### 2.2 前端展示

NPC 弹层分为四个可审计区块：

1. **真实服务身份**：展示 Mob、Zone 与全部正数职责 ID；银行、强化、公会等未恢复业务只展示身份。
2. **原版行为台词**：原样展示中文台词、事件名、概率与行号，并明确“原版随机触发函数未恢复，因此这里仅原样展示”。
3. **任务委托**：展示状态、目标进度、奖励与 `web-replica-temporary` 说明，并从服务端事件刷新。
4. **商店**：显示 `MerchantID`、真实 `Goods` 商品、`Item` 属性、原表数量、服务端报价、背包出售价与不可出售原因。

所有内容通过 `textContent` 与 DOM 节点创建，不使用 `innerHTML`。弹层可用关闭按钮、遮罩、Escape 或传送/退服流程清理。

## 3. 商店与交易

### 3.1 原版反汇编证据

`zoned` 的商店反汇编已恢复以下结构，证据等级为 A（函数与查询结构）/ C（缺数据行）：

- `read_merchant_table`（`0x080d2bd8`）查询：
  `MerchantID, sellrate, buyrate, flag, sold, bought, welcome, nonwelcome, bye`。
- 普通商店（`flag & 8 == 0`）加载上限 60，只读取 `Goods.ItemID`，忽略 `flag / num / GoodsID`，因此是无限货架。
- 二手商店（`flag & 8 != 0`）加载上限 10，从 `Goods` 读取 `GoodsID / num / ItemID`，`num` 截钳到 99，并支持上架、减量、售罄、重排与持久化。
- 价格公式结构：

```text
F = clamp((factionRelation - 300) / 3, -100, 100)
L = clamp(2 * (level - 50), -100, 100)
Q = (400 - F - L) / 400

P_buy  = round(basePrice * (100 + Q * sellrate) / 100)
P_sell = round(basePrice * (100 - Q * buyrate) / 100 * (100 - discount) / 100)
```

其中 `sellrate` 与 `buyrate` 来自 `Merchant` 行；卖出公式还使用 `Item + 0x3c` 处的折扣字节。由于 `Merchant` 数据行与 `Item + 0x3c` 到命名列的映射尚未闭合，Web 端没有把上述公式用于真实成交。

### 3.2 当前 Web 临时规则

`src/npc-gameplay.js` 的 `NPC_GAMEPLAY_RULES` 固定标记 `source: "web-replica-temporary"`：

| 规则 | 当前实现 | 未恢复部分 |
| --- | --- | --- |
| 商品来源 | `Goods` 中该 `MerchantID` 的条目 | `Merchant` 表与真实库存策略 |
| 买入价 | 严格取 `Item.cost`，忽略 `Item.cost_reduction` | `Merchant.sellrate`、阵营与等级修正 |
| 单次购买上限 | 1–10 件 | 原版可堆叠最高 99、非堆叠 1 件与真实货源 |
| 货架补充 | 无限货架 | 普通商店 `num/flag`、二手商店动态库存 |
| 卖出价 | `max(1, floor(Item.cost × 0.25))` | `Merchant.buyrate` 与折扣字节 |
| 出售限制 | 已装备、数量不足、未知物品或无有效价格的物品不可卖 | 原版装备/绑定/ lore item 等额外约束 |

目录生成遇到不存在 `Item` 或 `cost <= 0` 时不会丢弃审计记录，而是进入 `skipped[]` 并保留 `goodsId / itemId / reason`。

### 3.3 实时协议与事务

客户端消息：

| 消息 | 载荷 |
| --- | --- |
| `shop.buy` | `{ targetId, merchantId?, itemId, quantity }` |
| `shop.sell` | `{ targetId, merchantId?, inventoryItemId, quantity }` |

服务端在交易前重新验证：

1. 目标仍是当前 Zone runtime 中的存活 NPC，距离不超过 180；
2. 目标确实有 `merchantId`，且客户端附带 `merchantId` 时二者一致；
3. 买入物品确实属于该商人货架，数量为 1–10；
4. 卖出物品属于当前角色、未装备、数量足够且可报价。

`buyFromMerchant()` 与 `sellInventoryItem()` 均使用 `BEGIN IMMEDIATE`：

- 购买按逐件非堆叠物品写入背包，先验证金币与全部槽位；余额不足或背满时整笔回滚；
- 出售按数量删除或扣减对应物品行，同时增加金币；任何归属或状态错误都整笔回滚；
- 成功后同步连接中的 `character`、`inventory` 与战斗属性，再发送 `shop.updated`。

`shop.updated` 字段：

- `reason: "buy" | "sell"`、`targetId`、`merchantId`、`quantity`；
- `offer` 或 `sold`、`goldDelta`、`goldTotal`；
- `items`、完整 `shop`、`quests`、`player`；
- 前端成交提示统一读取 `goldDelta`，避免使用旧字段造成金额显示错误。

## 4. 任务沙盒

### 4.1 原版任务系统证据

反汇编恢复的流程为“提供列表 → 详情 → 登记 → 运行任务/步骤 → QnA 或事件输入 → 下一步 → 奖励 → 完成态 → 保存”。关键函数：

- `read_newquest_table`（`0x08059044`）读取 `QuestID / ProvideType / ProvideArg1–2 / ExeCndCharLevelMin–Max / ExeCndRace / ExeCndClass / ExeCndPreQuestID / StartQuestStepID / Title / Description1–2 / RewardItem1–2 / RewardExp / RewardMoney`。
- `read_newqueststep_table`（`0x080595d0`）读取 `QuestStepID / QuestID / QuesterID / InputType / Question / Answer1–5 / OutputType / OutputArg1–3 / Reply / RewardExp / RewardAdvnExp / RewardWarExp / RewardMoney / RewardItem1–2 / RewardArt / NextStepID / Description`。
- 9 种输入：`dclick / qna / giveitem / givemoney / gotoarea / gotonpc / getitem / killnpc / levelup`。
- 条件：角色等级、种族、职业、前置任务；`repeatable` 特性控制完成后的再次接取。
- 限制：12 个运行任务槽、单次提供列表最多 64 条、完成任务使用 256 字节位图且 `QuestID` 断言范围 1–2048、`QuestID > 2048` 为瞬时任务；`NextStepID < 10` 进入终止分支。
- 事件输入：`killnpc` 最多登记 3 个目标，`gotoarea/gotonpc` 最多登记 2 个目标；QnA 答案与步骤输出均由步骤记录驱动。
- `ICharQuest` 旧 DDL 是 `CompleteQuest1/2 char(128)` 加两个活动任务；当前 `zoned` 运行态已扩展为 12 个运行任务槽与独立完成位图，说明 schema 存在版本漂移。

### 4.2 当前临时任务

当前公开的唯一任务为 `sandbox-frontier-trial`：

| 字段 | 值 |
| --- | --- |
| 标题 | 边陲试炼（临时剧本） |
| 目标 | 击退任意 3 只敌对生物 |
| 奖励 | 120 金币 + 80 经验 |
| 发布/交付 | 任意具有正整数 `QuesterID` 的真实 NPC |
| 来源 | `web-replica-temporary` |
| 明确边界 | 原版没有任务定义、步骤条件与奖励记录；只用于验证接取、进度与交付闭环 |

任务状态：

```text
not_started -> active -> ready -> rewarded
```

- 接取写入 `character_quests(status='active', progress_json='{"kills":0}')`，重复接取返回 `QUEST_ALREADY_ACCEPTED`。
- 击杀真实敌对 Mob 时，由实时服务从任务摘要取出当前 `active` 任务，生成 `{ kills: n + 1, status: n + 1 >= 3 ? 'ready' : 'active' }`。
- 击杀经验、金币、掉落、角色运行态与任务进度通过 `applyCombatReward(..., questUpdate)` 在同一次 `BEGIN IMMEDIATE` 中提交。
- 背满导致掉落事务回滚时，角色奖励与任务进度一起回滚；外层逐件跳过不可容纳掉落后重试，因此不会重复计数。
- 交付前服务端再次校验 `ready` 与任务 NPC 职责；奖励、角色升级/资源与 `rewarded` 状态在 `turnInQuest()` 单事务内提交，重复交付返回 `QUEST_ALREADY_REWARDED`。
- `session.ready`、`travel.arrived` 与 `quest.list` 都返回当前任务摘要；断线重连保留状态、进度、等级与金币。
- 拥挤城镇中可见名牌现在可直接点击选中对应角色/NPC，优先于被其他模型遮挡的身体像素拾取；自身名牌不拦截事件。该入口由 M6 浏览器验收实际使用，避免只能命中前景 NPC。

### 4.3 任务协议

客户端消息：

- `quest.list {}`
- `quest.accept { targetId, questId }`
- `quest.turnIn { targetId, questId }`

服务端事件 `quest.updated` 的 `reason` 为：

- `sync`：抽屉或连接同步；
- `accept`：成功接取；
- `progress`：击杀推进但尚未完成；
- `ready`：击杀目标完成，可返回交付；
- `turnIn`：交付成功，附 `reward / goldDelta / xpTotal / levelUps / skillPoints`。

所有任务动作都重新验证 NPC 存活、职责、当前 runtime 与 180 距离，并与商店共用 12 次/秒的动作限频。

## 5. 持久化

新增表：

```sql
CREATE TABLE character_quests (
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  quest_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active', 'ready', 'rewarded')),
  progress_json TEXT NOT NULL DEFAULT '{}',
  accepted_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  ready_at INTEGER,
  rewarded_at INTEGER,
  PRIMARY KEY (character_id, quest_id)
);
```

索引为 `(character_id, status)`。现有角色运行态新增/使用金币、经验与技能点字段；战斗奖励与任务进度共事务，商店交易不改角色位置。任务表按角色级持久化，不依赖客户端本地状态。

## 6. 自动化验证

新增 NPCSay / 商店 / 任务专项：

- `test/npc-gameplay.test.js`：6 项，覆盖规则标记与 180 距离、Goods 目录与价格边界（商家 147 共 36 项、21 共 24 项）、25% 卖价与最低 1 金币、正概率 NPCSay、任务进度规范化与只对 Quester 暴露。
- `test/npc-gameplay-db.test.js`：5 项，覆盖购买原子性/余额不足/背满回滚、出售归属/装备/部分数量、任务接取防重与击杀同事务、背满回滚不推进任务、交付一次性发奖。
- `test/npc-shop-quest-integration.test.js`：3 项，覆盖真实 Quester/Merchant NPC 对话与买卖/重连持久化、临时任务三杀接取交付/重连持久化、职责与目标类型伪造拦截/背满重试不重复计数。
- `test/content.test.js`：扩展 NPCSay 中文映射与 manifest 审计断言；`test/game-shell.test.js`：补充卖单 `goldDelta`、混合职责入口、弹层焦点/滚动保护、可点击名牌与移动端触控契约断言。
- `test/reference-npc-archive.test.js`：1 项，覆盖工作台 NPC 职责、NPCSay、Merchant 21 货架、QuesterID 与缺失表/临时规则边界；`test/content-api.test.js` 同步校验真实归档接口。

测试口径：E54 最终全量 Node 为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=302995.0656`，唯一失败为既有 `zoning-points.test.js:106` VMDK 描述符漂移）；E54 `client-entry-flow` **17/17**、建筑/地表 **13/13**、植被/散布 **19/19**、`portal-gates` **6/6**、`gameplay-teleport-integration` **4/4**。历史 E44 42/220、E49 51/274、E52 339/338/1、E53 344/343/1，以及门模型/实体门/工作台/M7 9/9、M6 11/11 等旧 Chromium 报告仅作历史基线。

### 6.1 正式 Chromium 验收

`output/playwright/m6-npc-shop-quest-report.json` 与 `.md` 记录 **11/11 断言通过、0 产品问题**：

- 桌面 1440×900：三新手村选项齐全；图本萨建角进入 Zone 199，初始场景 76/76 真实模型、14 张纹理、`fallback=0`；点击真实伊昆 NPC，看到两条原版台词、24 项 Goods 商品和临时任务。
- 真实 UI 接取任务后，以普攻击杀 3 只“徘徊之人形”，进度依次为 `1/3 active → 2/3 active → 3/3 ready`；三次攻击/命中为 `5/5、5/5、6/5`（前两次各 5 次命中；第三次 6 次攻击、5 次命中，含 1 次落空），每次 12 经验、80 金币。击杀后审计客户端、服务端与 HUD 均仍在 Zone 199，未发送 `world.travel` 或收到 `travel.arrived`。
- UI 交付任务获得 120 金币与 80 经验；购买“口袋”×2 扣 140 金，卖出 1 件加 17 金并显示 `+17 金`；任务抽屉、重连后完成状态、金币与剩余物品均持久化。
- 移动端 390×844：同一角色进入 Zone 199，报告当次 71/71 可见模型真实、15 张纹理、`fallback=0`（实体数随加权刷点与可见范围动态浮动）；NPC 弹层显示已完成任务、24 项商品、可滚动至底部说明，任务抽屉与页面均无横向溢出。
- 桌面与移动端控制台错误、页面错误、请求失败、HTTP ≥400 及服务端 `logger.error` 均为 0。

证据截图：`m6-desktop-zone199.png`、`m6-desktop-npc-dialog.png`、`m6-desktop-quest-accepted.png`、`m6-desktop-quest-ready.png`、`m6-desktop-quest-turnin.png`、`m6-desktop-shop-buy.png`、`m6-desktop-shop-sell.png`、`m6-desktop-quest-drawer.png`、`m6-desktop-reconnected-npc.png`、`m6-mobile-npc-dialog.png`、`m6-mobile-npc-dialog-bottom.png`、`m6-mobile-quest-drawer.png`。

本轮新拓扑工作台归档验收见 `output/playwright/workbench-npc-archive-report.json`：**12/12 断言通过**（130,651 B / SHA-256 `293205da495da1383d5784a2a6dda542d30d5ce4be88bb3c908845467709a7fa`；`.md` 1,943 B / SHA-256 `9ef40c5e1a2d353e7529af89acce2ba04fa6b1450d9bffbc70b5881421dfc72d`），截图与完整报告位于同目录 `workbench-npc-archive-*.png` 与 `workbench-zone-archive-*.png`；报告同时断言 `PatrolNode` 229 路径 / 1,829 节点与 17 区巡逻统计可见、17 节点/18 边/36 门网络与三村 1/2/3 跳路线正确、49 项 Zone 档案完整（17 活跃可玩/29 旧版拆分并入/1 仅服务端市场/2 客户端名称占位），并确认旧的“主动 AI 未恢复”文案已移除。

## 7. 仍未完成

- 提取 `Merchant` 行数据，闭合 `Item + 0x3c` 折扣字段和阵营/等级修正，再将 Web 成交价从 `Item.cost` 切换到原版公式。
- 恢复普通商店/二手商店的原版库存、上架、售罄、重排与 `sold/bought` 统计；当前仍为无限货架与临时数量上限。
- 恢复 `NewQuest` / `NewQuestStep` 数据与完整 QnA、物品/金币/区域/等级步骤、分支、重复任务和 256 字节完成位图；当前只有一条临时击杀试炼。
- `QuestProviderID` 业务、自动接取任务、任务详情对话、战斗事件以外的任务进度来源、任务物品扣除与奖励物品尚未实现。
- `NPCSay` 原版概率抽取与行为触发时机未恢复；当前只按正概率槽位展示原文。
- 银行、强化、公会、绑定、交易摊位等其余 NPC 职责只展示真实身份，未接入业务。

