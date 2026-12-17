# M7 · 真实 PatrolNode 巡逻与 Mob 主动 AI

## 结论

本轮从原只读稀疏 VMDK/ext3 中恢复 `PatrolNode.{frm,MYD,MYI}` 并归档到 `imports/gayax-patrol-nodes.json`，把可玩刷点从“主动 AI 尚未恢复”推进到“真实路径优先巡逻 + 基础主动索敌/追击/攻击 + 玩家受击/死亡/安全复活”。随后通过 Ghidra 反编译与原始 x86 反汇编复核，恢复了原版 `zoned` 的精确心跳、仇恨、求援、LinkMob、wimpy/flee 与职业施法槽位行为。E49 已把这些规则拆到 `src/mob-ai-exact.js`，并将 MET 范围缩放、10 点初始仇恨、60 tick 衰减与 LinkMob 求援接入 `src/mob-runtime.js`；六态状态机仍是 Web 编排层，完整 `zoned` 心跳、按最大仇恨重选目标、求援事件队列与施法模板尚未接入，整体继续保留 `MOB_AI_SOURCE = "web-replica-temporary"` 的 hybrid AI 标记。

**E54 当前状态（2026-12-16）**：`MOB_AI_RULES.lowLevelPassiveThreshold = 20`，`level < 20` 的怪物不主动索敌，也不响应未交战 LinkMob 求援；`level >= 20` 维持主动索敌。低级怪物受击后仍建立仇恨、追击并正常反击；被攻击的 LinkMob 成员仍会正常求援，只跳过未交战的低等级被动成员，并计入 `passiveSkipped / linkMobHelpPassiveSkipped`。Mob 手攻恢复 `×0.08`、AC 恢复 `×0.05` 缩放，显示面板与服务端真实反击伤害一致。该低等级被动阈值属于 `web-replica-temporary` 运行时规则，不是从 `zoned` 恢复出的原版条件。

- `PatrolNode` 归档共 **1,829 节点 / 229 路径 / 20 Zone**，产物 340,605 字节，SHA-256 `5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc`。
- 当前 `gayax-content.json` 中 190 个非零 `patrolPathId` 刷点覆盖 184 个唯一路径键，**190/190 命中、0 未命中**；45 条旧路径未被当前可玩刷点引用。
- 有路径刷点优先按 `Serial` 顺序与 `WaitTime` 移动，包括 `guarding` 带路径刷点；无路径且 `positionType=randomwalk` 时才围绕出生点 64 单位临时游荡。
- 服务端 20 Hz tick 权威驱动索敌、追击、攻击、脱战回巢；玩家受击同步 HP，生命归零后锁操作，3 秒自动/到期手动在当前地图安全出生点满资源复活，并获得 2.5 秒保护。
- E49 接入部分为 MET 精确缩放 `raw aggro/chase`、受击/自动索敌初始 10 点仇恨、60 tick 衰减、LinkMob 受击求援，以及跨图/断线/死亡/重生的仇恨与接敌标记清理；`checkNpcAggro2` 运行时映射、`findMaxHateTarget` 重选目标、普通 `npc_shout_help`/`do_event_help` 事件队列、wimpy/flee、MET 施法概率与 16 Art 槽位仍是纯函数或知识证据。
- E54 Chromium 临时探针验证了 Lv.1 被动与受击反击：Lv.1 蚂蚁 2.6 秒内不主动攻击、玩家未损血；玩家命中后反击 2 次、每次 8 点；4 击击杀，命中序列 `26/26/26/22`；玩家 HP `218→202`；奖励 `5 XP / 80 金`；其他低级怪未参战，`SERVER_ERRORS=[]`。该探针为临时验证且已清理，不是归档的正式浏览器报告。
- E49 的 M7 Chromium **9/9** 与“新拓扑八份基线报告合计 83/83”保留为 E54 前历史快照：工作台归档 **12/12**、三国新手村 `tri-village` **7/7**、三村陈设 `village-props` **11/11**、旧实体门 `portal-gates` **7/7**、门模型 **9/9**、技能证据 **12/12**、主线修复 **9/9**、M5 全流程 **16/16**；其中旧 9/9 的 Lv.1 主动接敌假设不代表 E54 当前行为。
- 当前 Node 定向口径：`mob-ai-exact` **14/14**、`mob-ai-runtime-exact` **7/7**、`mob-ai` **14/14**、`mob-ai-integration` **3/3**、`gameplay-engine` **29/29**，战斗/传送定向合计 **86/86**；E54 最终全量 Node（`--test-concurrency=2`，`duration_ms=302995.0656`）为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍为既有 `zoning-points.test.js:106` 的 VMDK 描述符 `1887 B ≠ 1909 B`；历史 E49 全量 **51 个测试文件、274/274 通过、0 失败、0 跳过**不代表 E54 结果。

## 1. 原版证据与归档

### 1.1 PatrolNode 来源校验

| 文件 | 原路径 | 字节 | SHA-256 |
| --- | --- | ---: | --- |
| `PatrolNode.frm` | `/lib/mysql/NewWorld/PatrolNode.frm` | 8,798 | `2536d040237be5cb03e828d5f96c72044fcb5cf072efa35b0604915592913bb2` |
| `PatrolNode.MYD` | `/lib/mysql/NewWorld/PatrolNode.MYD` | 49,383 | `f64be71ca9c6595ca7d514e242f23a1af4d4a56ff59738f83568fcc71e899a69` |
| `PatrolNode.MYI` | `/lib/mysql/NewWorld/PatrolNode.MYI` | 30,720 | `c386aeea8499b29b66f93e390d06f47388e7b9ff5eede820a4ebc6ffff8e8139` |

`scripts/import-gayax-patrol-nodes.js` 在稀疏 VMDK ext3 第 3 分区的 MySQL 数据目录中读取三文件，逐文件校验字节数与 SHA-256，并通过 `scripts/legacy-mysql.js::readLegacyTableBuffers()` 解析 8 列、27 字节行宽：

`ZoneID / PatrolPathID / Serial / WaitTime / X / Y / Z / SayStringID`。

归档路径以 `zoneId + patrolPathId` 分组、节点按 `Serial` 升序；坐标保留 3 位小数。导入结果与当前内容快照的刷点引用逐项对账，输出：

```json
{
  "rows": 1829,
  "paths": 229,
  "zones": 20,
  "spawnGroupReferences": 190,
  "uniquePathKeys": 184,
  "matchedSpawnGroups": 190,
  "matchedPathKeys": 184,
  "unmatchedPathKeys": [],
  "unusedPaths": 45
}
```

Zone 199 共 4 条路径 / 38 节点；例如路径 `1992867` 为 4 节点、等待时间 `30/0/0/30` 秒，`1992628` 为 15 节点并含两个 10 秒等待点。重复提取产物字节级一致。

### 1.2 原版字段与巡逻优先证据

- `Mob` 原字段 `aggroRange / chaseRange / helpRange / runSpeed / wimpyRate / positionType` 与 `SpawnGroup` 的 `patrolPathId / territoryRadius` 均保留到运行时实体和诊断数据。
- E49 还保留 `Mob.stats.met`、`rawAggroRange`、`rawChaseRange` 与 `subclass`，供精确范围缩放和后续模板接线使用。
- `zoned` 的 `spawn_get_new_goal_point` 证据显示路径优先于普通定位分支；因此带真实路径的 `guarding` 刷点也会沿路径移动，而不是被固定为原地静止。
- 路径节点使用服务器全局坐标；运行时按对应 Zone `server.bounds.minX/minY` 转成本地世界坐标。测试验证 Zone 199 路径节点转换与查询隔离。
- `PatrolNode.WaitTime` 的单位按秒处理；端点往返方向与停顿时长为 Web 临时决策，不能声称为完整原版函数复刻。

## 2. 服务端权威 AI 与死亡复活

### 2.1 状态机

`src/mob-ai.js` 暴露 `MOB_AI_SOURCE = "web-replica-temporary"`，状态为：

`idle / patrol / wander / chase / attack / evade`。

有服务职责（`hasNpcRoles`）的实体永不主动索敌、追击或沿路径移动。固定与雕像实体不移动，但攻击距离内仍可由受击后的仇恨驱动反击。E54 起 `level < 20` 的怪物为低等级被动：不主动索敌，也不响应未交战 LinkMob 求援；玩家先命中后仍建立仇恨、追击并反击。每步 `dt` 截限 250 ms，攻击冷却来自实体原 `attackDelayMs`。

`src/mob-ai-exact.js` 是与 E39 函数一一对应的纯函数与证据层；`src/mob-ai.js` 保留六态编排，`src/mob-runtime.js` 负责把已确认分支接入权威运行时。`hates`、`aiFlags`、`runtimeFlags` 与 `helpSuppressionCount` 只在服务端实体上保存，不进入 `publicMobEntity()` 快照。

| 机制 | 原版输入/证据 | 当前 Web 规则 | 来源标记 |
| --- | --- | --- | --- |
| 路径巡逻 | `PatrolNode` 1,829 行；路径优先证据 | 节点按 `Serial`、遵守 `WaitTime`，端点往返 | 路径数据原版；往返/移动为 `web-replica-temporary` |
| 无路径游荡 | `positionType=randomwalk` | 出生点 64 单位内确定性临时目标，到达停 2.5 秒 | `web-replica-temporary` |
| 低等级被动 | E54 运行时规则 | `MOB_AI_RULES.lowLevelPassiveThreshold=20`；`level < 20` 不主动索敌、不响应未交战 LinkMob 求援，`level >= 20` 主动；受击后仍建立仇恨、追击与反击 | `web-replica-temporary` |
| 主动索敌 | `Mob.stats.met`、`Mob.aggroRange` | 先过阵营/保护/安全区/等级资格；`level >= 20` 且有 MET 与 raw 范围时用 `(100 + 1.5 × MET) × raw / 100`；缺失/null 时回退截限 30–300；`0` 保持被动；仍锁最近合格目标 | 范围缩放 E39；目标选择、等级门控与阵营资格接线为 Web 兼容 |
| 目标资格 | 原阵营关系、存活、保护期、三村安全区 | 排除死亡/保护期/安全区/友好目标 | 敌对性原版；安全区与保护期为临时 |
| 追击与领地 | `chaseRange`、`territoryRadius` | 有 MET 与 raw 范围时精确缩放 chase；缺失时回退 60–900；领地默认 300 并约束离巢半径 | chase 缩放 E39；领地约束为 `web-replica-temporary` |
| 移动速度 | `Mob.runSpeed` | 截限 60–180；回巢 1.15 倍 | `web-replica-temporary` |
| 脱战 | `evade` | 目标超追击/领地范围、进安全区、死亡或断线时回巢；抵巢回满血 | `web-replica-temporary` |
| 安全区 | 三个 `starterVillage.spawn` | 半径 150 内不主动索敌，已锁定目标进入即脱战 | `web-replica-temporary` |
| 仇恨与衰减 | E39 初始 10 点、60 tick 衰减 | 命中/自动索敌建立仇恨，重复零增量不累加；每 60 次 `stepAi` 衰减；修正项暂用 `web-replica-temporary-neutral-100x1` | E39 公式；修正项与目标选择为兼容规则 |
| LinkMob 求援 | E39 8 槽、无距离检查 | 仅 LinkMob 组，按当前活跃成员顺序取前 8；空闲成员切目标，已战斗成员只补仇恨；跳过 NPC 职责、evade 与未交战低等级被动成员，并累计 `passiveSkipped / linkMobHelpPassiveSkipped` | 8 槽/无距离/已战斗行为 E39；槽顺序与低等级被动跳过为 Web 兼容 |
| 手攻与 AC 缩放 | Mob 原始手攻/AC 与 E54 运行时恢复 | 手攻 `×0.08`、AC `×0.05`；面板与服务端真实结算使用同一缩放，Lv.1 蚂蚁反击 8 点/次 | `web-replica-temporary` |

`src/mob-runtime.js` 向实体增加 `homeX/homeY/homeZ`、巡逻节点、`patrolPathId`、`aiState`、`aggroTargetId`、`hates`、精确元数据与朝向状态，并提供 `stepAi()`、`moveEntity()`、`recordHateAgainst()`、`applyLinkMobHelpTrigger()`、`decayHateEntities()`、`clearAggroForPlayer()` 与 `listAggroEntities()`。AI 候选只覆盖玩家 1,000 单位内及当前已有仇恨的实体，移动继续使用服务端碰撞函数。

### 2.2 权威攻击、仇恨与随机流

- `GameHub` 在每个 20 Hz tick 调用 `stepRuntimeMobs()`，把攻击意图交回 `handleMobAttack()`；服务端重新校验存活、同区、攻击距离与冷却，再以 `×0.08` 后的 Mob 手攻与 `×0.05` 后的 AC 结算真实伤害和 5% 落空。显示面板与反击伤害共用缩放，避免“面板可见但实际打不动/伤害不一致”。
- 玩家击中 Mob 时，若目标尚无仇恨则创建 10 点初始仇恨；已有目标不因零增量变化。已有当前目标的怪物被另一玩家攻击时只补该玩家仇恨，不立即切换当前目标；无目标或自动索敌时才切入 `chase`。
- E54 起 `level < 20` 的未交战怪物不会主动索敌，也不会响应未交战 LinkMob 求援；但它们受击后仍会建立 10 点初始仇恨、进入 `chase` 并按权威冷却攻击。Lv.20 起保持主动索敌。
- LinkMob 受击会触发固定 8 槽、无距离检查的组内求援：被攻击成员仍会正常求援；空闲的合格成员切目标并进入交战，已战斗成员只补仇恨且不换目标；带 NPC 职责、`evade`、未交战低等级被动或不存在的成员跳过，并分别累计 `passiveSkipped / linkMobHelpPassiveSkipped`。当前前 8 槽顺序明确采用 Web 活跃实体顺序，不能冒充原版槽位顺序。
- 每次 `stepAi()` 递增运行时 `aiTick`，每 60 次调用执行仇恨衰减；缺失/null MET 时跳过并计数。因 `get_hate_hv_mod_final` 字段尚未闭合，运行时以 `MOB_HATE_DECAY_MODIFIER_MODE = "web-replica-temporary-neutral-100x1"`（`statusMod=100, finalMod=1`）显式兼容，不伪装成完整原版修正。
- 当前六态状态机仍锁定首个目标；`hates` 与 60 tick 衰减已记录，但尚未由 `find_max_hate_hv` 驱动重新选目标。
- Mob 命中玩家时广播 `combat.event` 并同步 `player.updated`。
- Mob 攻击使用独立 `mobRandom`（`src/server.js` 将配置传入 `GameHub`），不会消耗掉落/奖励使用的 `random` 流；测试验证既有奖励序列不变。
- 跨图、断线、死亡会删除对应玩家全部 `hates` 节点；若该玩家正是当前目标，则保留既有脱战回巢语义。脱战、死亡与重生会清空仇恨、目标、接敌标志与求援抑制计数，重生实体从空状态开始；`evade` 途中受击不会重新接敌。Mob 死亡、重生继续走既有整组重生状态机并同步空间桶。

### 2.3 玩家死亡与复活协议

1. 玩家生命归零后服务端设置 `dead=true`、`hp=0`、`diedAt`、`respawnAt=now+3000`，并发送 `player.died`（含 `cause`、`respawnAt`、`respawnDelayMs`）。
2. 死亡期间服务端拒绝移动、普通攻击、技能、NPC 交互、商店、任务、传送与学习技能；前端显示死亡遮罩、死因与倒计时。
3. 到达 `respawnAt` 后服务端自动复活；客户端也可在倒计时结束后发送 `player.respawn`。`handleRespawn()` 校验死亡状态与时间，避免提前复活。
4. `respawnConnection()` 以 `findSafeArrivalPoint()` 在当前地图 `world.spawn` 寻找安全落点，恢复满 HP/MP/SP、清空冷却与受击状态、给予 2.5 秒保护，持久化并发送 `player.respawned` / `player.updated`。
5. 离线角色若数据库恢复时 `hp<=0`，进入时在当前区安全出生点满资源复活。`session.ready` 与重连载荷携带死亡与 `respawnAt`，刷新页面不会绕过死亡锁。

死亡/复活是当前 Web 的运行时补全，不包含原版死亡经验、掉落惩罚或回城规则。复活定位为当前地图安全出生点；在三国新手村入口区即回到对应国家的新手村。

### 2.4 `zoned` 精确 AI 逆向证据（E39 原版行为与 E49 接入边界）

目标二进制为 `%TEMP%\gayax-re\server\home\game\newworld\zoned\zoned`，SHA-256 `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb`。以下结论来自 Ghidra 反编译、原始 x86 指令与调用者扫描。E49 已把可安全映射的规则放入 `src/mob-ai-exact.js` 并接入 MET 范围缩放、初始/重复仇恨、60 tick 衰减与 LinkMob 求援；E54 的低等级被动门控与手攻/AC 数值缩放是 Web 运行时补全，不属于本节原版证据；其余章节仍是原版证据或纯函数，不代表已在六态运行时生效。

#### 心跳顺序、战斗节点与仇恨衰减

`heartbeat` `0x080632b0` 顺序为：

```text
perform_get_neighbor        ((tick + 2) % 20 == 0)
perform_pathfinding
perform_idlenpc
perform_flee
perform_chase
perform_localspawn
perform_managing_turning_spawn
perform_cast / perform_bullet / perform_recast  (tick % 5 == 0)
perform_violence
```

`perform_flee` 先于 `perform_chase`；`perform_violence` 调用 `battle_body`，若 `battle_list != 0` 且 `tick % 60 == 0`，再调用 `reduce_hate_over_time`。`battle_list` 全局位于 `0x083e9ab0`，节点大小 `0x14`：`+0x00` attacker、`+0x04` 当前目标、`+0x08` 剩余调度计数、`+0x0c` 初始最大计数、`+0x10` next。`make_battle` 拒绝 `flags & 0x200`，PC 目标取 `attacker+0x24`，NPC 调 `npc_select_vs_battle_target`；`add_battle` 置 `spawn+0x170 |= 0x10`，`delete_battle` 恢复 `spawn+0xe50` 并清位；type `4/0x18` 每轮由 `battle_body` 刷新 `node+4`。`spawn+0xc14` 为求援/喊叫抑制短计数，`general_hp_damage` 清零，帮助事件接收者置 1，值大于 59 后归零。

仇恨节点同为 `0x14` 字节：`+0x00` target、`+0x04` 附加累计字段、`+0x08` raw hate、`+0x0c` final/modified hate、`+0x10` next。AI 常用的零增量 `npc_memory_spawn_hostile_action(self,target,0,0)` 在新建节点时调用 `make_hate(target, 10)`；已有目标不增加。每 60 tick 衰减：

```text
decay = clamp(0.6 + MET / 500.0, 0.5, 0.99)
raw   = trunc(raw * decay)
final = trunc(0.01 * statusMod * finalMod * raw)
```

原版另有一个缺陷：`final > 200000000` 时把 `200000000` 写回 `raw(+8)` 而不是 `final(+0xc)`；实现兼容模式时应显式记录，不能静默“修正”后声称与原版一致。

#### `check_npc_aggro2` 与目标选择

`check_npc_aggro2` `0x08090e58` 先要求 `faction = spawnfaction_vs_spawnfaction(self,target) <= -3000`。若 `consider > 2` 且目标 `flags & 1 == 0` 直接返回 0；若 `self.level >= target.level` 返回 `faction`。否则：

```text
targetScaled = max(0, 250.0 * target.hp / target.maxHp)
selfScaled   = max(0, 250.0 * self.hp   / self.maxHp)
temp = trunc(
    (250.0 * (self.level - target.level) / (trunc(self.level / 10) + 2)) / 3.0
    - 250.0 + targetScaled - selfScaled
)
value = temp * 10
return value > faction ? value : 0
```

最终是整段截断后乘 10，返回值通常为 10 的倍数；调用者实际只判断非零。`scaledAggro = (100 + 1.5 * MET) * npcbase[0x38] / 100`，`scaledChase = (100 + 1.5 * MET) * npcbase[0xf0] / 100`。`find_max_hate_hv` 过滤 hostile、存活与 flags 后，在 `spawn+0xb50 > 0` 时按 `hate+0x0c` 取严格更大；`spawn+0xb50 <= 0` 时记录首个候选的 `local_18 = trunc(distance)`，之后只与这个不更新的 `local_18` 比较，而且替换目标时不更新它，因此并非真正全局最近目标。这是原版可见缺陷，不应当作“最近敌人”理想化。

#### 接敌、求援、LinkMob 与 yell

- `idle_npc_hate_aggro` 扫描现有仇恨并按 hostile/flags/距离筛选；`idle_npc_visible_aggro` 以 `scaledAggro` 查邻居、执行 `check_npc_aggro2`，成功后写入初始 10 点仇恨并进入战斗；`chase_npc_aggro` 对已战斗 NPC 附近符合条件的目标只补初始仇恨，不立即切换当前目标。
- `npc_request_action` 先读取 LinkMob 索引：若存在则走 LinkMob，否则普通求援。`ask_help_linkmob_fellow` 固定 8 槽、无距离检查；对除自己与 victim 外的有效成员先调用 `npc_memory_spawn_hostile_action(linked,victim,0,0)`，因此**已在战斗中的成员仍会获得/创建仇恨**；未处于 `spawn+0x170 & 0x10` 的成员再切目标、参战并设 `+0xc14=1`。
- `npc_shout_help` 仅当传入目标为 PC（`(type & 0xfffe) == 2`）、helper/candidate type 为 `4/0x18`、flags 合格且 `helpRange = ushort[npcbase+0x114]` 非零时广播；最多 8 个候选，要求 friendly、`trunc(distance) <= helpRange`，事件 type 2、延迟 10 pulse。
- `do_event_help` 仅在候选**未处于战斗**（`+0x170 & 0x10 == 0`）时检查 `get_consider <= 2`、写入初始 10 仇恨、切目标并参战。候选已在战斗时跳过上述步骤，**不补记仇恨**，只继续检查既有 `find_hate` 与治疗分支。因此 LinkMob 与 `do_event_help` 的已战斗行为不同，必须分别测试。
- `npc_shout_yell` 的候选谓词在 `0x08112d08..0x08112d34` 连续要求同一 `(type & 0xfffe)` 同时等于 `4` 与 `0x18`，条件恒假；正常路径创建 **0 个 type 3 事件**。`do_event_yell` 仅对人工伪造事件可达。

#### wimpy、逃跑与追击

- 活动路径 `is_hp_wimpy` 只在 `type ∈ {4,0x18}` 且目标非空时工作；阈值为 `round(pureVitHp * runtime[+0x2ea8] / 100.0)`（先 `+0.5` 再向零截断）。低于阈值时若目标 HP 小于自己 HP 则清 `spawn+0x1b8` bit0，否则置 bit0；恢复到阈值以上则清 bit0；状态变化且处于战斗会清路径。
- 遗留无调用者 `is_wimpy` 另有“enemy 离巢半径”与“敌我 3D 距离 `> 900`”检查；不得把它与活动 `is_hp_wimpy` 混为同一公式。
- `perform_chase` 要求 `spawn+0x1b8 == 0`，`perform_flee` 要求非零；flee 模板还要求 `(spawn+0x1b8 & 2) == 0`。若仅 bit1 置位会进入 flee 判定但跳过职业 flee 模板。`flee_to_point` 速度为 `5.0 * clamp(spawn+0xb50,0,255)`，方向/速度变化才调用 `spawn_set_moving`；chase 每 5 tick 才按目标情况重算逃跑点。
- `npc_shout_yell` 只在 `tick % 5 == 0 && spawn+0xc14 == 0` 的 flee 模板中尝试；因前述恒假谓词，正常不会产生事件。

#### Templar、Basedummy 与施法概率

- `chasenpc_castertype_casting_probability` 使用 `spawn+0x5c` 的 **MET** 而非 level。期望距离 `desired = ((MET * 3 + 100) * 0.8 * chaseRange) / 100`，若 `<= 90` 则改为 `108`。若 `spawn+0xb50 <= 0 && dist >= atk` 直接返回 1；否则 chance 为：`dist <= atk → 6`、`atk < dist <= 90 → 10`、`90 < dist < desired → 50`、其他 `0`，严格按查表值 `roll < chance` 判定。`number1_100()` 使用启动装载的 1,000 项表，不等同 `rand() % 100`；表中分布尚未完整恢复，因此不把 6/10/50 直接写成严格百分比。
- 近战模板 `chasenpc_meleetype_casting_probability` 仅在 `dist <= atk` 时 chance=50，同样 strict `<`。
- Templar chase 先尝试打断；若未打断且 `castertype_casting_probability` 成功，再按自身 HP 整百分比：**`21..29` 用槽位 0 治疗，`51..59` 用槽位 1 治疗**；概率未过时不会治疗。`26..29 / 56..59` 只属于 `do_event_help` 内对 helper 的治疗窗口，不能写成 chase 窗口。
- Basedummy chase 的 `21..29` 治疗在概率检查之前；未治疗时才按相同概率尝试攻击法术。逃跑模板中 Templar 与 Basedummy 的自我治疗窗口为 `11..19`。
- `battlenpc_heal_cast_spawn` 自身没有距离或 stack-buff 检查；实际距离限制只能来自下游 `npc_say_the_magic_words`。

#### 16 个 MobSample / Art 槽位

`runtimeNPC+0x48c` 起连续 16 个 Art 指针由 NpcBase 与 NpcSample 交错组装：

| 槽位 | 来源 | 用途 |
| --- | --- | --- |
| 0–1 | `NpcBase art_id_1` / `NpcSample.art_id_1` | 治疗/求援治疗，start=0 扫 0–1、start=1 只扫 1 |
| 2–5 | 后续 NpcBase / NpcSample 交替 | 保留槽位 |
| 6–11 | 后续交替 | 追击攻击魔法，成功后滑动排列把选中槽移向槽 11 |
| 12–13 | 后续交替 | 逃跑/逃生魔法 |
| 14–15 | 最后两对 | 打断施法，槽 14 成功后与槽 15 交换 |

上述槽位是 `make_npc`/`find_art_table` 的原版布局。Web 当前没有逐项实现该 16 槽选择与重排；在精确兼容实现前必须保留为独立待办。

## 3. 浏览器与工作台

- `public/game-app.js` 处理 Mob→玩家的 `combat.event`，即时更新 HP、浮动伤害/闪避、受击闪层与 HUD 抖动；`player.died` 展示遮罩和倒计时，`player.respawn`、`player.respawned`、`player.updated` 与 `session.ready` 完整恢复状态。
- `public/index.html` 与 `public/game.css` 新增 `#playerDamageFlash`、`#deathOverlay` 及 390×844 移动端布局；死亡文案明确为“当前地图的安全复活点”，避免错误承诺跨图送回最近新手村。
- `GET /api/reference` 顶层新增 `patrol` 完整摘要；`summary.maps` / `summary.monsters` 含 1,829 节点、229 路径、190 引用刷点、184 匹配键、0 未匹配；`maps[]` 含各区 `patrolPaths / patrolNodes / groupsWithPatrolPath`。
- 工作台概要、地图卡与怪物面板展示真实巡逻统计，并明确“E49 的 MET 范围缩放、10 点初始仇恨、60 tick 衰减与 LinkMob 求援已接入运行时；逃跑/职业施法、怪物技能与动态阻挡尚未恢复”。

## 4. 验证

### 4.1 Node 自动化

- `test/patrol-nodes.test.js`：4 项，覆盖 VMDK 重复提取与三文件哈希、190 引用全部命中、Zone 199 路径内容/顺序、查询隔离。
- `test/mob-ai-exact.test.js`：14 项，覆盖 E39 常量、截断、`checkNpcAggro2`、初始/重复仇恨、衰减字段误写缺陷、`findMaxHateTarget` 距离缺陷、LinkMob/求援事件、治疗窗口、wimpy、施法概率与 Art 槽位。
- `test/mob-ai-runtime-exact.test.js`：**7 项**，覆盖 MET 范围浏览器/运行时边界、重复与多 attacker 仇恨、LinkMob 空闲切换/已战斗仅补仇恨/NPC 与低级被动跳过、60 tick 衰减及兼容修正、非当前目标仇恨清理、死亡/重生状态清理。
- `test/mob-ai.test.js`：**14 项**，覆盖状态初始化、参数归一化、低等级被动阈值（`level < 20` 不主动、Lv.20 主动）、安全区、索敌资格、路径优先、等待、游荡、追击、领地、脱战、固定/雕像与 NPC 保护。
- `test/mob-ai-integration.test.js`：3 项，覆盖主动攻击/玩家死亡/自动复活、安全区脱战回巢、真实 Zone 199 路径优先巡逻；`test/gameplay-teleport-integration.test.js` 第 4 项另从新手村沿当前 18 边/36 门逐站访问全部 17 图，并验证跨图死亡回到当前地图安全出生点。
- `test/gameplay-engine.test.js`：**29 项**，覆盖 Mob 手攻 `0.08` / AC `0.05` 缩放的显示和真实结算一致性等规则。
- E54 战斗与传送定向 **86/86**；`portal-gates` **6/6**、`gameplay-teleport-integration` **4/4**。E54 最终全量 Node（`--test-concurrency=2`，`duration_ms=302995.0656`）为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍是既有 `zoning-points.test.js:106` 外部 VMDK 描述符 `1887 B ≠ 1909 B`；历史 E49 的 **51 个测试文件、274/274** 不得代替当前结果。

### 4.2 Chromium 端到端

- E54 临时 Chromium 探针（临时脚本与运行数据已清理，不是归档报告）：Zone 199 Lv.1 蚂蚁在 2.6 秒观察窗内未主动攻击且玩家未损血；玩家命中后它反击 2 次、每次 8 点；4 击击杀，命中序列 `26/26/26/22`；玩家 HP `218→202`；奖励 `5 XP / 80 金`；其他低级怪未参战，`SERVER_ERRORS=[]`。
- `output/playwright/m7-mob-ai-report.json` / `.md`：E49 复跑 **9/9 断言通过**（89,167 B / SHA-256 `921a480b1e11716e9fb31a58ea733211e3012e7cfdfbc547d6e113d243ca2925`；MD 981 B / `a7150fa5a341f5838d64eb99058427bd2478377eafab8dde408eb9e5b25c1fae`）。该报告属于 E54 前历史假设，当时 Lv.1 会自动接敌，不能作为 E54 当前“20 级以下不主动攻击”的证据。
- 历史报告目标为 Zone 199 的真实路径怪 `#mob:1990417`（`Mob #10565`、SpawnGroup/PatrolPath `1992867`、4 节点）。当时实测其主动攻击造成 6 伤害、玩家 HP `16 → 10`、追击移动目标、再次命中致死、死亡遮罩与移动锁生效、3 秒后自动复活到 `218/218` 并回到出生点、Mob 仇恨清空且无死亡后位移；这些结果仅说明受击/死亡/复活链，不外推到 E54 低级被动行为。
- 为把流程压到约 10 秒，验收将测试角色 HP 调为 16、`mobRandom` 固定 0.5；报告 `testSetup` 已显式记录，不把该加速值当作游戏默认值。
- 四张截图：`m7-player-hit.png`、`m7-mob-chase.png`、`m7-player-death.png`、`m7-player-respawn.png`。
- 本轮新拓扑工作台与三国逐村 Chromium 分别为 **12/12**（`workbench-npc-archive-report.json`，130,651 B / SHA-256 `293205da495da1383d5784a2a6dda542d30d5ce4be88bb3c908845467709a7fa`）与复跑 **7/7**（`tri-village-report.json`，86,246 B / SHA-256 `61BBEFC51D480D1E784AA886761C07DAFED1A5014B6C4ADB0E623FE7D07C0E03`；MD 1,362 B / SHA-256 `1A3F9C4E7DCE987BAED88E8386A993FC82AB50FDC9D7D23742D977EA7DF1579B`），覆盖 17 区地图卡 PatrolNode、全部 49 项 Zone 档案、18 边/36 门、Zone 199 六邻居、票券/组合区说明及三村到 599 的 1/2/3 跳路线；三村当次分别渲染 77/77、59/59、77/77 真实贴图模型（44/62/57 张纹理，`fallback=0`）。
- 本轮新拓扑三村陈设 `village-props-report.json` 为 **11/11 断言通过、`status=passed`**：14 个共享陈设资产在三村形成 25 个 `web-replica-temporary` 临时实例（9/8/8），Zone 199/299/399 分别渲染 8/7/7 个模型并命中实例 9/9、8/8、8/8，实体门 6/6、6/6、5/5，全部 `hasGpu=true`，网格/PNG 请求均 200。正常/降级 720×450 差分为 `144,278/324,000=44.53%`（差≥12）与 `107,350/324,000=33.13%`（差≥28），平均绝对通道差 28.00；拦截 8 个模型为 404 时 Zone 199 9/9 实例跳过并记录 `VILLAGE_PROP_MESH_NOT_FOUND`；WebGL 上下文丢失后 1307 ms 重建且无额外 GPU 请求；移动端 390×844 仍渲染 9/9。落点仍非原版布局，`ObjectSpawn` join 未闭合，`collisionApplied=false`、`blocksMovement=false`。
- M8 骨骼动画 `m8-animation-report.json` 为 **9/9**，工作台动画归档与三国出生 `workbench-m8-report.json` 为 **6/6**；Mob 被击败后的死亡动作可见，击败实体滞留 2,200 ms 为 `web-replica-temporary`。
- 本轮新拓扑门模型 `portal-models-report.json` 为 **9/9**、实体门复跑 `portal-gates-report.json` 为 **7/7**（497,201 B / SHA-256 `DAD5CC42648D48DA7D8FF3CD2A38E7A8B6BFCA162097A0D7E6378F01ADA4AD83`；MD 614 B / SHA-256 `F0C5C9AFF1C974D4CBDAF40A65988D8AA5ECCAC48108057136D3FEB830F8AE6F`）；当前拓扑为 17 节点/18 边/36 门，6 个 Portal 锚点门用 `es_portal`、30 个 Web 实体门位用 `ge_portal`，Zone 199 6/6、Zone 120 返回门 1/1、Zone 499 4/4 均为真实模型，模型 JSON 404 时 4 门回退并记录 `PORTAL_MODEL_NOT_FOUND`，Node 已逐门遍历。该证据只证明静态模型、贴图、交互与回退，不代表 UV/动画控制器、精确碰撞/动态阻挡或 `do_event_teleport` 事件链已恢复。
- E49 复跑 M5 全流程 `m5-full-loop-report.json` 为 **16/16 断言全 true**（`2026-12-16T01:01:09.507Z` 至 `2026-12-16T01:06:12.93Z`，角色 `巡境507`）：桌面 5 次攻击全部命中（25/23/26/20/6）并击败红尾蜘蛛（`Mob #10586`），经验 +36、金币 +80、掉落 `腐烂头装饰带` 并升至 Lv.3（1→2→3，余 4 XP、3 技能点）；学习 `双手攻击`（技能点 3→2）后施放消耗 7 MP（58→51），对另一只红尾蜘蛛造成 37 伤害；`旅行者盾` 卸装/重装使护甲 17→16→17、武器伤害 23-30→15-20→23-30。为避开其他主动怪，验收脚本采用 `exact-meter-radius-grid-a-star` 隔离选怪（警戒半径 110、score 1249.49、standDistance 95、stanceClearance 160.8、routeClearance 128.5、routeLength 709.9、gridStep 15，A* 绕行），该策略仅属浏览器验收脚本，不改游戏运行时 AI。Zone 199 初始 77/77 真实模型、44 张纹理；199→499→299 切图均在即时快照就绪：Zone 499 为 3/3 真实模型、11 张纹理、`loading=0`、`fallback=0`；Zone 299 为 58/58 真实模型、62 张纹理、`loading=0`、`fallback=0`；重连 Zone 299 稳定在 `18611.5, 8133.4`（坐标差 0）且为 59/59 真实模型、63 张纹理，保留 3 已学技能、6 件装备与 Lv.3/4 XP/80 金/2 技能点；移动端 Zone 299 为 59/59 真实模型、63 张纹理、`fallback=0`，390×844 无横向溢出、地图抽屉 17 节点可达、触控选中水蜥蜴。

以下为 E49 新拓扑交付报告与输入快照历史清单，不代表 E54 的自动触发区、13/13 建筑/地表与 19/19 植被/散布现状。报告未单独保存数值 `exitCode`；8 份基线报告均全断言为 `true`、无脚本异常，合计 **83/83** 断言通过；其中 `tri-village`、`portal-gates`、`main-port-fixed` 与 M5 在 E49 时更新。M5 的 `error=null`、`productIssues=[]`、`serverErrors=[]`；`main-port-fixed-report.json` 未单列 `serverErrors` 字段，但桌面/移动端网络错误数组均为空，其余 7 份均为 `serverErrors=[]`。历史主流程浏览器/网络/服务端错误均为 0；`portal-models` 与 `village-props` 的 404/回退分支为测试主动注入的预期诊断，不是产品异常。以下表大小与 SHA-256 固定为 E49 历史身份，当前 E54 报告见 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md) 与 [M5-MAPS-COMBAT-LOOP.md](M5-MAPS-COMBAT-LOOP.md)：

| 产物 | 退出/结果 | 断言 | serverErrors | 大小 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `output/playwright/portal-gates-report.json` | 通过 · `passed` | 7/7 | 0 | 497,201 B | `DAD5CC42648D48DA7D8FF3CD2A38E7A8B6BFCA162097A0D7E6378F01ADA4AD83` |
| `output/playwright/portal-gates-report.md` | 通过 | — | — | 614 B | `F0C5C9AFF1C974D4CBDAF40A65988D8AA5ECCAC48108057136D3FEB830F8AE6F` |
| `output/playwright/portal-models-report.json` | 通过 · `passed` | 9/9 | 0 | 11,856 B | `9d47731d29037c2dea7ffc3ff01c306345b62f771486309c6fb07501abb4153a` |
| `output/playwright/portal-models-report.md` | 通过 | — | — | 979 B | `03405dd19841be1ff49884f1d7a1f152cec3f01b29594f9baa376d053984a6ab` |
| `output/playwright/tri-village-report.json` | 通过 · 7 断言全 true | 7/7 | 0 | 86,246 B | `61BBEFC51D480D1E784AA886761C07DAFED1A5014B6C4ADB0E623FE7D07C0E03` |
| `output/playwright/tri-village-report.md` | 通过 | — | — | 1,362 B | `1A3F9C4E7DCE987BAED88E8386A993FC82AB50FDC9D7D23742D977EA7DF1579B` |
| `output/playwright/village-props-report.json` | 通过 · `passed` | 11/11 | 0 | 117,143 B | `c984a1e6694db1583863c175614aca741527d65ef7904fbf2dd0606a933a99a1` |
| `output/playwright/village-props-report.md` | 通过 | — | — | 2,041 B | `a8f19a960485a2127c6a4a4631ed3c65ec7ff691ba0f61ff87229800d877f3b2` |
| `output/playwright/workbench-npc-archive-report.json` | 通过 · 12 断言全 true | 12/12 | 0 | 130,651 B | `293205da495da1383d5784a2a6dda542d30d5ce4be88bb3c908845467709a7fa` |
| `output/playwright/workbench-npc-archive-report.md` | 通过 | — | — | 1,943 B | `9ef40c5e1a2d353e7529af89acce2ba04fa6b1450d9bffbc70b5881421dfc72d` |
| `output/playwright/skill-effects-report.json` | 通过 · `passed` | 12/12 | 0 | 18,934 B | `30add6a94b50d401e870e9f22fb3fd8d2d3314fb8e81b58b55bba0f228a7cbec` |
| `output/playwright/skill-effects-report.md` | 通过 | — | — | 1,064 B | `d67d271930045fc85e10687ebaf7294d4dfc2e1f3db5a5914a639b2eb83d60cb` |
| `output/playwright/m5-full-loop-report.json` | 通过 · 16 断言全 true | 16/16 | 0 | 457,601 B | `83B1A8CCC554A3913EF4684397B186741ED9A17ADAEBCD23DDF3BF0CD916613A` |
| `output/playwright/m5-full-loop-report.md` | 通过 · 执行完成 | 16/16 | — | 2,257 B | `1105749F7C8EB814A24F8D39473C5ED532672DCAB141F175BCBCB483628B7FF0` |
| `output/playwright/main-port-fixed-report.json` | 通过 · 9 断言全 true | 9/9 | 未记录（网络错误数组为空） | 76,061 B | `17F5FBEE8424C205B9A48EE8457E2A5D83C58B12C7719E1048C5BD8F8DC54ED1` |
| `imports/gayax-patrol-nodes.json` | 输入快照 | — | — | 340,605 B | `5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc` |
| `imports/gayax-zoning-points.json` | 输入快照 | — | — | 236,956 B | `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc` |

独立基线：`m6-npc-shop-quest-report.json` 历史 11/11、753,968 B / `6c75b049091baa9b694b3070ca11877f2ab58cc55379df3994d74920c131806c`；`m7-mob-ai-report.json` 的 E49 9/9（89,167 B / `921a480b1e11716e9fb31a58ea733211e3012e7cfdfbc547d6e113d243ca2925`）同样保留为 E54 前历史证据。修改代码或重新运行浏览器脚本会更新时间戳与报告哈希；交付时必须重新计算，不复用旧哈希。

## 5. 明确未完成

1. 将 `heartbeat` 完整顺序与 `battle_list` 编排移植到运行时；接入 `checkNpcAggro2` 的可靠 `type/consider/flags/faction` 映射，并由 `find_max_hate_hv`（保留原 `local_18` 缺陷）驱动重选目标。
2. 接入普通 `npc_shout_help`/`do_event_help` 事件队列与 `npc_shout_yell` 恒假边界；当前只接入 LinkMob 路径，且当前 8 槽顺序只能标为 Web 活跃实体顺序。
3. 接入 `wimpy/flee`（`pureVitHp` 未归档、`spawn+0x1b8` 状态位未闭合）、MET 施法概率与完整 `number1_100()` 序列、16 Art 槽位与 `npc_say_the_magic_words` 下游技能链。
4. 接入 `get_hate_hv_mod_final` 以替换当前 `web-replica-temporary-neutral-100x1` 衰减修正；核对 `runSpeed → spawn+0xb50` 的完整语义与负面值边界。
5. 怪物技能、`battle_pattern_bone_dragon.txt` 缺失行为、原版尸体/掉落触发链与事件 `EventID != 0`。
6. `ti_node +2` 动态阻挡、`relocate_spawn_on_tinfo` 落点修正、水体/地形 Z 规则。
7. 原版精确命中、伤害、掉落、经验、死亡惩罚与升级公式；现有补全继续由 `GAMEPLAY_RULES.temporary` 与 `MOB_AI_RULES` 隔离。
8. E54 的 `lowLevelPassiveThreshold=20`、低级 LinkMob 跳过与 Mob 手攻/AC 缩放均为当前 Web 规则；原版是否另有等级差或具体玩家等级门控，尚需继续从 `zoned` 与运行日志取证。
