# M3-M 真实刷怪与重生运行时

## 结论

本轮已把可玩 Zone 的 NPC 刷点从“保守静态存在态”升级为有逆向依据的刷怪运行时：普通组按 `Weight` 累计单选，LinkMob 组全量生成，成员死亡后按 `respawnSeconds` 计时，整组清空后重生。初始快照共 **15,621** 个活动实体，覆盖 16 个有 NPC 刷点的可玩 Zone。

以上是 M3-M 当时的刷点基线。后续 M4–M7、E49 与 E54 已接入真实 NIF/PNG 外观、玩家攻击/击杀/掉落/经验升级、整组死亡重生、真实 NPC 身份/台词、Goods 商店买卖与临时三杀任务，并从只读 VMDK 恢复 `PatrolNode`，接入真实路径巡逻、hybrid 索敌/追击/攻击、玩家受击、死亡锁操作与安全复活；E49 已接入 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽受击求援与仇恨/接敌标记清理；E54 使用 `lowLevelPassiveThreshold=20`，未交战 Lv.<20 不主动索敌、不响应 LinkMob 求援，受击后仍正常反击，并恢复 Mob 手攻 `×0.08`、AC `×0.05` 缩放。当前仍未闭合的是 `checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链/16 Art 槽位、原版 LinkMob 槽序、怪物技能、动态阻挡、地形落点修正、事件触发链、对象/物品刷点，以及银行/强化/公会等其余服务 NPC 业务。

## 逆向证据

原始只读输入：`%TEMP%\gayax-re\server\home\game\newworld\zoned\zoned`，3,380,823 字节，ELF32 x86，SHA-256 `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb`。

| 机制 | 符号 / 依据 | 已确认行为 |
| --- | --- | --- |
| 普通组选怪 | `spawn_npc_in_group` `0x0808b740`；`number` `0x08064f94` | 只生成 1 名 NPC；累计同组 `NPCSpawn.Weight`，取 `r = number(1,totalWeight)`，选择首个累计前缀 `>= r` 的候选；`Weight` 是候选权重，不是实例数或概率百分比 |
| 随机取整 | `number` `0x08064f94` | x87 控制字高字节 `0x0c`，向零截断；正数范围等价 `min + floor(random() * (max-min+1))` |
| 普通组容量 | 生成缓冲 | 固定 10 个候选槽；当前可玩数据普通组最大正好 10 |
| 刷新条件 | `tick_spawngroup_repop_check` `0x08061db4` | `activeCount == 0`、`EventID == 0`、`respawnSeconds <= now - lastRefresh`、`disabled == 0` 同时满足才重生；倒数第二项使用秒级 `time()` |
| 刷新节拍 | `tick_update` / `heartbeat` | 心跳计数 `% 60 == 0` 调用检查；原主循环 `select` 约 100ms，名义每 6 秒检查一次 |
| 初始状态 | `lastRefresh = 0` | 首批在首次刷新检查时生成；当前所有 `EventId = 0` |
| 死亡计时 | NPC 死亡处理 | 活动数减 1（下限 0），将 `lastRefresh` 写为死亡时间；只有组活动数归零后才开始整组重生等待 |
| LinkMob | `spawn_linkmob_in_group` `0x08116f28` | `LinkMobFlag != 0` 为开关，加载时按区内顺序重编为 `1..N`；全量生成组内所有候选并忽略 `Weight`，活动数等于成功成员数；固定 8 槽，当前数据最大 5 |
| LinkMob 首领 | `spawn_linkmob_in_group` | 首个成功成员为 chief；后续成员以 chief 生成点为中心、`floor(LinkMobRadius)` 为半径做圆内拒绝采样 |
| 圆内落点 | 刷点生成路径 | `R = floor(radius)`；`R = 0` 用组中心，否则在 `[0,2R]` 取整数 `dx,dy`，拒绝 `(dx-R)^2+(dy-R)^2 > R^2`，落点为 `center + (dx-R, dy-R)` |
| 事件禁用 | 事件效果处理 | 效果类型 12 将组禁用标志写 1，类型 13 写 0；运行时检查该标志 |

已恢复并接入的周边语义：`PatrolNode` 1,829 个节点、229 条路径，190 个非零 `patrolPathId` 刷点全部命中；有路径的怪物优先按原版路径顺序与 `WaitTime` 巡逻，`randomwalk` 无路径时仅在 Web 层临时游荡。`patrolPathId` 与 `territoryRadius` 已进入基础 AI，但往返方向、领地限制、索敌/追击半径缩放与脱战恢复属于 `web-replica-temporary`。仍未恢复的是 `EventID != 0` 的触发/关闭流程、LinkMob 仇恨/目标传播、`ti_node +2` 动态阻挡、`relocate_spawn_on_tinfo` 的落点修正，以及带高度图时避开水中再取地形 Z 的水体判定。

## 全量口径

17 个可玩 Zone 共导入 16,629 个 SpawnGroup 与 56,549 条 NPCSpawn 关联：

| 项目 | 数量 |
| --- | ---: |
| SpawnGroup | 16,629 |
| `SPAWN_NPC` / `SPAWN_OBJECT` / `SPAWN_ITEM` | 15,428 / 1,174 / 27 |
| 有效普通 NPC 组（单实体） | 15,308 |
| LinkMob 组 / 成员实体 | 98 / 313 |
| 可生成组合计 | 15,406 |
| 初始活动实体 | **15,621** |
| 其中带原表职能 / 未标职能 | 541 / 15,080 |
| 非 NPC 跳过 | 1,201 |
| 无 NPCSpawn 关联跳过 | 22 |
| 无效坐标 / 事件组 / 无效权重 / 缺失 Mob | 0 / 0 / 0 / 0 |

LinkMob 仅存在于 Zone 199（58 组、153 成员）与 Zone 499（40 组、160 成员）；成员数分布为 1 人 3 组、2 人 23 组、3 人 26 组、4 人 44 组、5 人 2 组。`LinkMobRadius` 仅有 30 与 40，当前成员 `Weight` 均为 100，但实现仍按二进制证据忽略该字段。

普通 NPC 组 `respawnSeconds` 为 20–518,400 秒、中位数 300；全体组的 0 秒仅来自 27 个 Item 组。16,629 组中 `floor(radius)=0` 有 4,035 个；NPC 组中 4,005 个为 0、11,423 个大于 0。

## 运行时实现

`src/mob-runtime.js`：

- `MOB_MATERIALIZATION = "weighted-npcspawn-group"`；`MOB_LINKMOB_MATERIALIZATION = "linkmob-full-group"`；总策略 `MOB_MATERIALIZATION_POLICY = "weighted-single-or-linkmob-full"`。
- `createZoneMobRuntime(zoneId, options)` 支持注入 `spawnGroups`、`resolveMob`、`bucketSize`、`random`、`now`（毫秒）、`resolveSpawnZ`、`initialSpawning` 与 `disabledGroupIds`；默认使用真实 `getMob`、`Math.random`、`Date.now`。
- 普通组：过滤可解析 Mob 与正权重候选，累计权重抽取 1 名；在 `floor(radius)` 圆内采样落点。
- LinkMob 组：按候选原始顺序生成全部可解析成员；首位为 chief，其余成员在 `floor(linkMobRadius)` 圆内围绕 chief 采样，`Weight` 不参与选择。
- 每个实体保留 `spawnGroupId`、`npcSpawnId`、`mobId`、等级、基础 HP、模型、类型、定位、来源头向、`roles`、`linkMobFlag`、`isChief`、`memberIndex`、`spawnOriginMode` 与 `materialization`。
- 状态接口：`tick(nowMs)` / `advanceTo(nowMs)`、`killEntity(id, atMs)`、`killGroup(groupId, atMs)`、`setGroupDisabled(groupId, disabled)`、`getGroupState(groupId)`。
- 空间索引使用 `512` 世界单位桶；实体死亡与重生时同步增删桶成员；`queryNear` 按组 ID、成员序号、NPCSpawn ID 稳定排序。
- 时间按 `Math.floor(nowMs / 1000)` 对齐原服务端的秒级 `time()`；`tick()` 代表一次刷新检查，不在内部硬编码 6 秒节拍。

`src/realtime.js`：

- `GameHub` 支持注入 `now` 与 `random`；懒创建 Zone 刷怪运行时并执行首批生成。
- `GameHub.tick()` 每 `config.mobRepopCheckIntervalMs = 6000` 毫秒调用一次 `mobRuntime.tick(wallNowMs)`。
- 死亡与重生均更新空间索引；`session.ready.mobs` 与 `world.snapshot.mobs` 只返回距玩家 800 单位内的活动实体。
- Mob 仍不进入玩家 `runtime.entities`、不增加在线人数、不保存位置；玩家移动不将其视为动态阻挡。

`src/reference.js` 与工作台：

- `/api/reference` 的 `maps` 与 `monsters` 暴露 `spawnableNpcGroups=15,406`、`weightedNpcGroups=15,308`、`linkMobGroups=98`、`linkMobEntities=313`、`materializedMobs=15,621`、`materializedWithNpcRoles=541`、`materializedWithoutNpcRoles=15,080`。
- 地图卡逐区显示初始实体、带职能数与加权/LinkMob 组数；Mob 搜索显示“可生成候选组”。
- HUD 与悬停显示活动刷点数量、加权/LinkMob 类型、落点模式、重生秒数与服务 NPC 职能；当前已接入真实外观模型、玩家战斗、`PatrolNode` 巡逻与 hybrid 索敌/仇恨追击（Lv.<20 未交战时保持被动、受击后正常反击；E49 已接入 MET 范围缩放、10 点初始仇恨、60 tick 衰减与 LinkMob 8 槽求援；E54 手攻 `×0.08`、AC `×0.05`），并明确标注其余精确 AI 分支、怪物技能与动态阻挡仍未闭合。工作台另增 NPC / 商店 / 任务证据归档，展示 541 个带职责实体与 `QuesterID 1–10`。

## 验证

M3-M 当时 `node --test --test-reporter=spec` 为 **46 项通过、0 失败**；历史 E44 **42/220**、技能分类轮 **48/248**、E49 **51/274**、E52 **339/338/1**、E53 **344/343/1** 均作历史，上述 46 项持续包含在其中。E54 最终全量 Node（`--test-concurrency=2`，`duration_ms=302995.0656`）为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍是既有 `zoning-points.test.js:106` VMDK 描述符 `1887 B ≠ 1909 B`；E54 增加 `lowLevelPassiveThreshold=20`、未交战低级 LinkMob 跳过与手攻 `0.08`/AC `0.05` 缩放。

新增或重写覆盖：

- 普通组累计权重边界、单候选任意正权重、10 候选与非法随机值。
- 无效组统计、非 NPC/无关联/无效坐标/事件组/无效权重/缺失 Mob 分类。
- LinkMob 忽略权重全量生成、首成功成员成为 chief、跟随者半径/整数偏移与真实 Zone 499 采样。
- 组内多人分时死亡、最后一名死亡后重新计时、整组重生；60 秒级边界 `respawnSeconds - 1` 与精确到期。
- 事件禁用阻止重生、恢复后重生与首次 `lastRefresh=0` 行为。
- 空间桶随死亡/重生迁移；`resolveSpawnZ` 回调与回退。
- 全量 15,621 实体、541 职能 / 15,080 未标、16 个有刷点 Zone 分布。
- GameHub 6 秒检查节拍、到期后快照广播与 Mob 不计在线人数。
- M7 新增 `PatrolNode` 三源文件哈希/重复提取/190 刷点命中，以及真实路径优先巡逻、主动索敌、追击攻击、脱战回巢、玩家死亡与安全复活集成用例；E49 再新增精确规则纯函数与运行时接线用例。

## 当前仍未完成

- 事件触发/结束状态机、`checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链/16 Art 槽位、原版 LinkMob 槽序、怪物技能与尸体流程。
- `ti_node +2` 动态阻挡与 `relocate_spawn_on_tinfo` 落点修正；水体判定与地形 Z 接线。
- LinkMob 已接入固定 8 槽受击求援与状态清理，原版槽序和其他传播路径仍未闭合；`territoryRadius` 的完整原版语义、`runSpeed → spawn+0xb50` 与逃跑阈值尚未恢复。
- `SPAWN_OBJECT` 与 `SPAWN_ITEM` 的实例生成与业务。
- 银行、合成/打造、传授、绑定、公会与摊位的完整业务；真实 NPC 台词、Goods 买卖与一条临时三杀任务已接入，但原版任务数据表/完整任务链和真实成交倍率仍缺失。

Mob 真实外观/模型、玩家战斗/经验/掉落、整组重生、基础 NPC 交互、`PatrolNode` 真实巡逻与 hybrid Mob AI 已由后续轮次接入，不再列为缺口；边界与证据见 [M4-3D-CLIENT-CHARACTER-ASSETS.md](M4-3D-CLIENT-CHARACTER-ASSETS.md)、[M5-MAPS-COMBAT-LOOP.md](M5-MAPS-COMBAT-LOOP.md)、[M6-NPC-SHOPS-QUESTS.md](M6-NPC-SHOPS-QUESTS.md) 与 [M7-MOB-AI.md](M7-MOB-AI.md)。
