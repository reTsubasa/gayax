# M5 · 三国新手村、全图传送与实时战斗闭环

## 结论

本链路把“角色创建 → 3D 入世 → 移动/攻击 → 掉落/装备 → 经验升级 → 学习/施放技能 → 跨图传送 → 断线持久化”接成了可运行闭环，并把新角色出生点改为三个国家的新手村。全流程优先复用已恢复的原版数据字段；未恢复的战斗、掉落、技能效果规则仍以 `web-replica-temporary` 明确标注。

**E54 传送/移动基线（2026-12-16）**：传送按 `NewWorld.ZoningPoint` AABB 触发区自动换图，命中源坐标叠加原版 `delta` 投影到目标图并避让触发区；36 个方向全部 `visible=false` / `visibleInWorld=false`，出生点无临时实体门。`499↔410` 使用成员矩形与 220 单位带近似。移动使用原版 HP 百分比跑速表、服务端 20 Hz 权威积分与浏览器插值；Mob 手攻 `0.08`、AC `0.05`、Lv.<20 被动与 detail/decal 候选 A 已接入。E54 报告仍作历史基线：`portal-gates` 6/6、`gameplay-teleport-integration` 4/4、`client-entry-flow` 17/17。

**E55 历史增量（2026-12-16）**：战斗闭环继续接入固定容量战斗反馈：`game-app.js` 消费真实 `combat.event`，显示伤害/治疗跳字以及斩击、投射物、命中爆点、治疗光环与击杀反馈；Chromium 冒烟以真实普攻 `-16` 与火控制 `skillId=20` `-20` 验证，结束后活动槽位归零、错误为 0。E55 当时表现标 `web-replica-temporary` / `MAGIC_GRS_NOT_RUNTIME_INTEGRATED`；E56 已接入原版 PNG 候选帧闭包多帧回放，精确事件帧、命中时刻与音效仍未恢复。同轮 Zone 199 渲染探针将 draw calls 从约 `478` 降至 `115.95/帧`，渲染器 frame total p50/p95 `6.3/8.6 ms`、主循环 total `7.3/10.0 ms`；装备 overlay 透明批次修复使护甲像素卸装/复装为 `1,406 → 147 → 1,404`，实际 overlay `9 actors / 28 layers / 28 draw calls`。传送、移动、低级被动与地形结论继续以 E54 为准；详见 [RENDERING-PERFORMANCE-COMBAT-FEEDBACK.md](RENDERING-PERFORMANCE-COMBAT-FEEDBACK.md)。

**E59 / C46 当前状态（2026-12-17）**：服务端从 `zoned/tinfo & 0x80` 生成 `terrain-forbidden-rle-v1`，经 `session.ready` / `travel.arrived` 的 `movementRules.terrainCollision` 下发；浏览器 `public/terrain-collision.js` 与 `public/predicted-movement.js` 共享坐标映射与禁格判定。入口 **18/18**，Zone 399 `width=2560 / height=1280 / forbiddenCount=1673855 / runCount=5733 / usable=true`；E59 实测移速均值 `99.85`、首输入 `43.6 ms`、raw gap p95/max `33.6/33.9 ms`、丢帧 `0`。原版 `Art.{frm,MYD}` 已归档 3,889 行（3,888 有效、ArtID 0 占位）、33 个 SkillID、152/153 个 visual ID 与 54 个 WAV（6,999,334 B），六职业默认 Art 与显式校验、`combat.event.artPlan`、原版 PNG/WAV 和 `hitAtMs` 延迟跳字已接入；阶段排期仍为 `web-replica-ordered-fallback`，visual 108 与 sound `23/55/617/618/619/620` 未闭合。装备侧 248/248 NIF 可解析，5 个控制器模型已恢复静态几何，装备近景 **8/8**、R-046 节锤/圆月盾恢复探针 **10/10**。详见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md)。

**E56 / R-046 历史状态（2026-12-16）**：`combat.event` 的 VFX 按 `magic_png.grs` 候选帧闭包多帧回放（`0176_00 → 0176_01`、`0074_00 → 0074_01`），延迟爆点在出现首帧后才推进，原版 PNG 已放大；自动接近 98.003 单位，普攻 `-16`、火控制 `-20`，VFX 来源 `client-grs-magic-png-resources`。移动预测共享世界边界、障碍与 `moveBlockedX/Y` 分轴滑动；当时入口 **17/17**、实测移速均值 `99.9`、移动帧比 `1`、首输入 `43.6 ms`、帧间隔 p95/max `33.5/33.6 ms`、主循环 p95/max `6.8/7.7 ms`。10 Hz Mob 快照改为首次全量、后续增量，Zone 120/199/499 缩减约 `33.7× / 22× / 20.4×`。详见 [R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md](R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md)。

- 三个新手村分别投影到当前可玩的 Zone 199、299、399，出生坐标来自原版 `CreateLocID 1/3/5` 的世界坐标投影。
- 17 个可玩 Zone 现组成 17 节点、18 条无向边、36 个有向衔接方向的连通传送网络；17 条边直接来自原 `ZoningPoint`，第 18 条 `499↔410` 是原组合区 499 映射到子区 410 的成员边界，`webDerivedEdges=0`。36 个方向均为不可见触发区，不再实例化临时门模型。
- 实时协议增加 `combat.attack`、`combat.skill`、`skill.learn`、`world.travel`、`world.gateTravel`、`player.refresh` 与对应服务端事件；击杀奖励与掉落通过 SQLite 单事务持久化。
- 技能运行时按证据分层：仅 23 个显式主动映射可施放；42 个原表开放记录排除系统专用 79/80 后，40 个可学习记录分为 23 主动、13 被动、3 技能系谱与 1 未确认主动（62）。被动、系谱与未确认技能只保留学习记录，不改变属性、不生成默认伤害；施放返回 `SKILL_EFFECT_UNRESOLVED`，79/80 返回 `SKILL_NOT_AVAILABLE`。
- 游戏前端已接入目标血条、普通攻击、动态技能栏、技能学习、背包装备/卸下、走入触发区自动换图、地图抽屉相邻逐站传送和三国新手村创建选项；E52 起 `/` 登录先进入统一角色名册与真实 3D 角色舞台，建角先实时 3D 预览，不再由大厅提供 17 图目录；`/workbench` 继续承担原版数据归档与审阅。
- M5 之后已依次接入 M6 NPC 台词/商店/临时任务、M7 巡逻与 hybrid AI、M8 KF 蒙皮、M9/E44 装备外观与武器骨架挂接；E54 恢复 Mob 手攻/AC 缩放、Lv.<20 被动门控、原版 HP 跑速表与连续插值、脸部贴图、删除角色、自动触发区换图，并接入 detail/decal 地表层。E59 建立并沿用至 E60 的环境归档为 **625 网格/1,233 PNG**、6,108 可绘制散布，6,136 条散布旋转全部解码；经典植被、散布物、建筑与地表进入近场 WebGL，环境 **13/13**、植被/散布 **19/19**。E54 的 607/1,208 与旧浏览器读数仅作历史；`SPT/SpeedTree`、268 DDS、场景碰撞与六区全景 1:1 仍未完成。完整原版任务链、精确战斗/掉落/技能公式与真实商店倍率也仍未恢复，详见 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md) 与各专项文档。

## 1. 三国新手村与证据等级

服务端 `lang/936/string_name.txt` 明确存在三个国家 ID `1002/1003/1004`：北海之国、辽野之国、日出之国。原服务端恢复的 `CreateLocID` 位于旧 Zone `101/201/301`；这些旧 Zone 未被当前 17 个运行 Zone 的完整服务端地形覆盖，因此本轮把原世界坐标投影到包含旧区边界的现代可玩 Zone `199/299/399`。

坐标投影公式：

```text
localX = modernOrigin.localX + (legacyWorldX - modernOrigin.worldX)
localY = modernOrigin.localY + (legacyWorldY - modernOrigin.worldY)
```

| 国家 | 新手村 | starterVillageId | CreateLocID | 旧 Zone / Portal | 现代 Zone | 本地出生坐标 | 证据等级 |
| --- | --- | --- | ---: | --- | ---: | --- | --- |
| 北海之国 | 图本萨 | `gerania-图本萨` | 1 | 101 / 10101 | 199 | `(1038, 13035.6015625)` | A：CHM `map/beihai.html` 明示“图本萨(新手村)”，CreateLocID、Portal 与 Zone 包含关系一致 |
| 辽野之国 | 维奥瓦 | `esfargo-维奥瓦` | 3 | 201 / 20101 | 299 | `(18611.5, 8133.400390625)` | A：CHM `other/equip.html` 明示“辽野新手村维奥瓦附近”，CreateLocID、Portal 与 Zone 包含关系一致 |
| 日出之国 | 兰蒂 | `elrunie-兰蒂` | 5 | 301 / 30101 | 399 | `(3830, 1375)` | A：CHM `map/richu.html` 明示“兰蒂(新手村)”，CreateLocID、Portal 与 Zone 包含关系一致 |

三个坐标均通过 `canOccupy(..., 18)` 校验。E52 起服务端 `POST /api/characters` 的 `starterVillageId` 为可选：未传时按种族 `Realm` 推荐图本萨/维奥瓦/兰蒂，显式传入时可在三国任一新手村覆盖推荐；实际出生国/村与 `raceRealmId` 写入 `initial_state_json.origin`。携带 `worldId` 返回 `400 WORLD_SELECTION_NOT_ALLOWED`，携带 `x/y/z/spawn/spawnX/spawnY/position/coordinates` 返回 `400 CLIENT_POSITION_NOT_ALLOWED`，非法村返回 `400 INVALID_STARTER_VILLAGE`，服务端不接受客户端坐标。`POST /api/character-preview` 与建角共用同一套校验，返回 `origin`、默认装备派生的 `appearance` 与所选村 `stageWorld`；详见 [M10-LOGIN-LOBBY-CREATION.md](M10-LOGIN-LOBBY-CREATION.md)。

旧 Zone `101/201/301` 没有在本轮另行运行；当前做法是以原 `CreateLocID` 坐标投影到已导入完整地形和刷怪数据的现代 Zone。若未来补齐旧区独立地形和刷怪映射，可进一步替换为旧 Zone 原生运行。

## 2. 17 图传送网络

### 2.1 规则来源与边界

- 原只读 VMDK/MySQL 的 `NewWorld.ZoningPoint` 已归档为 `imports/gayax-zoning-points.json`：110 条原始记录、63 字节定长行、17 个字段；活跃 Zone 子图恢复 17 条双向边 / 34 条有向记录，包含 ZPID、触发 AABB、到达 `delta` 与票券条件。原 `Portal` 表仍只提供目的地落点；`do_event_teleport` 从事件包取 `portalId` 后读取落点，不能单独替代 `ZoningPoint` 边证据。
- `499↔410` 不是直接 ZoningPoint 行：Ghidra 只读证据确认 `is_combined_zone 0x080e6d34` 按 `zoneId % 100 > 0x59` 识别组合区，`get_player_split_zoneid 0x080e6d84` 按玩家坐标匹配子区，`adjust_current_zone_location 0x08072d34` / `adjust_current_zone_location_97 0x08072e40` 在无地点名时调用；Zone 410 边界完整落在 499 内。Web 因此用 1 条 `server-combined-zone-split-mapping` 显式门表达该成员边界。
- 17 个可玩节点中仅 6 个拥有 Portal 锚点；Portal 锚点只作为地点与证据元数据保留，不再决定换图交互。按 18 条无向边生成的 36 个有向衔接记录全部改为原版 `ZoningPoint.triggerBox` 投影触发区，并在 3D 渲染中标记 `visible=false` / `visibleInWorld=false`；`routeZpid`、`delta`、票券、Portal 锚点与证据字段仍完整保留。`499↔410` 没有直接 ZoningPoint 行，Web 在 499 使用 410 成员矩形映射的入口区，在 410 使用四周 220 单位边界带，均明确标为 `server-combined-zone-split-mapping` 的 Web 近似。当前未恢复原版独立 `do_event_teleport` 事件链、传送门 UV/动画控制器与动态阻挡。
- 旧官方参考资料 CHM `map/beihai.html`、`map/liaoye.html`、`map/richu.html` 确认了 122/222/322 的国别叙事与三村身份；当前传送连接已改由 `ZoningPoint` 直接证明，不再使用 `nation-semantic-route` 作为边依据。
- 原 `Location` 表的 `ZoneID` 全为 0，坐标口径也与当前 Zone 本地坐标不同，未作为传送边依据。
- 原客户端 `location.txt` 有 Esfargo/Gerenia/Elrunie 方向文字，但缺少旧 Zone 事件绑定，未提升为确定边。

### 2.2 边表

| 边 | 类型 | 来源标记 | 依据 |
| --- | --- | --- | --- |
| `199↔499` | gateway | `server-zoning-point` | ZPID 53/54，真实双向触发与落点 |
| `299↔499` | gateway | `server-zoning-point` | ZPID 72/71 |
| `399↔499` | gateway | `server-zoning-point` | ZPID 80/79 |
| `199↔120` | gateway | `server-zoning-point` | ZPID 35/36；120 含真实 Portal 12001 锚点 |
| `199↔121`、`199↔122` | dungeon | `server-zoning-point` | ZPID 38/37、89/90 |
| `121↔131` | dungeon | `server-zoning-point` | ZPID 103（121→131）/104（131→121）；取代旧错误边 `199↔131` |
| `199↔299`、`299↔399` | gateway | `server-zoning-point` | ZPID 43/44、49/50；真实国境连接 |
| `299↔220`、`299↔221`、`299↔222` | gateway / dungeon | `server-zoning-point` | ZPID 39/40、41/42、51/52 |
| `399↔320`、`399↔321`、`399↔322` | gateway / dungeon | `server-zoning-point` | ZPID 47/48、45/46、91/92 |
| `199↔599` | island | `server-zoning-point` | ZPID 112/111；`199→599` 需物品 2031 `[票]赤色沙漠之岛`，`599→199` 需物品 2030 `[票]荷雷森港口`，`needItemType=2/disappear` |
| `499↔410` | hub | `server-combined-zone-split-mapping` | 组合区 499 内子区 410 的成员边界，不是直接 ZoningPoint 行 |
| `599↔520` | dungeon | `server-zoning-point` | ZPID 106/107 |

旧错误边 `199↔131` 与无证据边 `410↔599` 均已删除。

`validateTravel()` 默认只允许相邻节点，返回明确的 `CURRENT_ZONE_NOT_PLAYABLE`、`DESTINATION_ZONE_NOT_PLAYABLE`、`ALREADY_THERE`、`TRAVEL_NOT_ADJACENT` 或 `OK`；`allowFromAnywhere` 仅作为模块能力保留，实时游戏未开启全局直飞。`findTravelPath()` 使用 BFS 给出逐站最短路线；测试确认从任意三国新手村到全部 17 图均可到达，最远 4 跳。

三村到 Zone 599 的最短路线：图本萨 `199→599` 1 跳；维奥瓦 `299→199→599` 2 跳；兰蒂 `399→299→199→599` 3 跳。票券条件已进入图与 API，但运行策略为 `web-replica-temporary-allow-without-enforcing-or-consuming`，当前临时放行、不强制、不扣除，不能宣称票券玩法已恢复。

当前可玩传送网 18 条边全部有服务端证据（17 ZoningPoint + 1 组合区映射），`webDerivedEdges=0`。服务端在 20 Hz 移动 tick 中以移动线段检测触发区，避免高速移动穿透；36 个方向均保留可达触发区且不再生成可见门模型。浏览器环境 smoke 逐村断言 `portals.total/real/fallback/placements = 0`；Node `test/portal-gates.test.js` **6/6** 覆盖触发区、真实 WebSocket 自动换图与 delta 落点、`499↔410` 组合区进出，并保留兼容门协议的 36 向遍历/距离校验；`test/gameplay-teleport-integration.test.js` **4/4** 覆盖跨图与重连持久化。历史上 3D 静态门模型与 `F` 交互的 9/9、7/7 报告只作旧实现快照，不再描述当前玩法。

### 2.3 实时传送流程

1. 当前地图的相邻路线以不可见 2D 触发盒保存在 `world.portals[].triggerBoxes`；底部提示条只在角色靠近触发区中心 135 格内时显示目标地图、Zone、距离与路线证据，小地图高亮同一衔接区，但不绘制临时门模型，也不再接受 `F`/按钮手动触门。
2. 服务端 20 Hz tick 在碰撞移动后，以 `(previousX, previousY) → (nextX, nextY)` 线段调用 `findWorldTransitionCrossed()`；走到或穿过触发盒即自动触发目标地图。命中点取线段首次进入矩形的坐标，避免帧率/步长导致漏判。
3. 到达投影使用 `source.bounds.min + hitPoint + delta - target.bounds.min`，保留原版 `ZoningPoint.delta` 的跨图偏移；`499↔410` 为组合区成员矩形/边界带的 Web 近似。地图抽屉仍可通过 `world.travel { worldId }` 沿相邻边逐站传送。
4. 自动换图与地图抽屉共用邻接、目标 runtime 与 1,500 ms 连接级冷却校验；冷却保存在内存，重连后重置。兼容协议 `world.gateTravel` 仍保留在服务端与测试中，但玩家主界面按钮已隐藏，正常玩法由触发区驱动。
5. `findSafeArrivalPoint()` 以 `canOccupy` 校验投影落点，并要求不落在目标地图任何触发区内；不可用时以 24 单位步进向外环形搜索至 720 单位，最终回退目标世界出生点。
6. 服务端先保存当前位置与角色运行态，再在事务中更新 `world_id/x/y`，清理旧图仇恨、将实体移出旧 Zone 并加入目标 Zone，发送 `travel.arrived`；客户端重建目标图场景，资源、技能、经验与装备保留。
7. 断线重连和重新申请票据后，角色位于持久化后的目标 Zone 与安全落点；E57 `client-entry-flow` **18/18** 已实测移动后离线坐标在重登恢复。

## 3. 角色战斗属性与装备

### 3.1 直接使用原版字段

- Item：`WeaponDamage`、`AttackDelay`、`AttackRange`、`ArmorAC`、五维属性、`hp/mp/vp`、`EquipmentSlotMask`、`compatibleLevel`、`raceMask`、`classMask`。
- Mob：`resources.hp`、`ac`、`handDamage`、`delay`、`level`、`money`、`expMod`、`drops[].itemId/probability`、阵营组关系。
- Skill：逐职业 `minLearnLevel/maxSkillLevel`、默认技能与职业归属。
- 成长：`exp_guideline.txt` 的逐级 `levelup_exp`，以及 HP/MP/SP 成长表和 `CharBaseStatus + stat_bonus/skill_bonus` 资源公式。
- 阵营：沿用 `CharBaseStatus/FactionGroup` 合成的关系判断敌对性；关系非敌对的城镇 NPC 与普通玩家不可作为攻击目标。

### 3.2 Web 临时规则

所有未恢复原版公式的值集中在 `GAMEPLAY_RULES` 与 `GET /api/gameplay/rules`，`source` 固定为 `web-replica-temporary`：

- 徒手伤害 `3–6`；力量伤害加值 `floor(STR/25)`；法术基础伤害 `4+floor(MET/20)` 至再加 `ceil(MET/30)`。
- 武器攻击间隔：`clamp(round(rawAttackDelay × 50ms), 800ms, 4000ms)`；射程默认 55，武器 55–1200。
- 装备护甲及 Item `ArmorAC` 汇总；减伤 `min(0.65, armor/(armor+60))`。
- Mob 手攻乘 `0.08`、AC 乘 `0.05`、延迟乘 `20ms` 后钳制到 1000–4000 ms；真实 HP 不缩放。E54 确认该缩放必须同时进入显示面板与服务端真实伤害：`get_npc_damage` 适配使用缩放手攻并叠加武器伤害/等级/属性，反击造成与面板一致的伤害。Lv.<20 的怪物不主动索敌；玩家先命中后仍建立仇恨并正常反击、追击。
- 普通攻击 5% 落空、5% 暴击、暴击倍率 1.5；每次攻击校验冷却、距离、敌对关系与目标存活。
- 击杀经验：`round(12 × max(1, mob.minLevel) × max(0, expMod) / 100)`；金币使用 Mob `money`；每个真实掉落槽按 `probability ∈ [0,100]` 独立百分比判定。
- 至少升一级后按真实成长表重算 HP/MP/SP 并恢复满血满蓝满体力；现行升级**不新增技能点**，不能把历史“每级 +1”口径当作现行为。
- 技能学习消耗 1 技能点；只有 `GAMEPLAY_RULES.skillEffects` 中显式列出的 23 个主动技能使用临时伤害/治疗、MP 消耗、冷却与射程映射。未配置技能**不使用任何默认伤害回退**：13 个被动仅保存学习记录且 `attributeEffectStatus = unresolved-not-applied`，3 个系谱仅保留系谱/学习记录，技能 62 保持 `unresolved-active`，79/80 为 `system-only`；不可施放技能稳定返回 `SKILL_EFFECT_UNRESOLVED`，且不调用随机数、不扣 MP、不写冷却。
- `compatibleLevel=0` 解释为无等级要求；Item 的 `hp/mp/vp` 直接加到最大资源池。

## 4. 实时战斗闭环

### 4.1 协议

客户端消息：

| 消息 | 载荷 | 服务端校验 |
| --- | --- | --- |
| `combat.attack` | `{ targetId }` | 敌对关系、存活、射程、冷却、限频、命中/暴击 |
| `combat.skill` | `{ skillId, targetId? }` | 先核对运行时分类：系统专用返回 `SKILL_NOT_AVAILABLE`，非显式主动映射返回 `SKILL_EFFECT_UNRESOLVED`；之后才校验目标、已学、职业等级、MP、冷却与射程；治疗技能可无目标 |
| `skill.learn` | `{ skillId }` | 职业、等级、重复学习、技能点与乐观并发 |
| `world.travel` | `{ worldId }` | 邻接、冷却、安全落点与目标 runtime |
| `world.gateTravel` | `{ gateId }` | 兼容协议；仍校验当前地图触发区、135 格元数据半径、绑定目标、邻接、冷却与安全落点。主界面不再显示按钮，正常移动由服务端触发区自动换图 |
| `player.refresh` | `{}` | 从数据库背包重算装备驱动的战斗属性 |

服务端事件：

- `player.updated`：角色完整战斗面板、资源、经验、金币、技能点、已学/可学技能。
- `combat.event`：普通攻击或技能的攻击者、目标、命中/暴击、伤害/治疗、目标剩余 HP、击败状态。
- `combat.reward`：`xp` 为本次击杀获得的经验、`xpTotal` 为升级后的剩余总经验，并含金币、真实掉落、升级状态与 `skillPointsAwarded: 0`（兼容字段），以及背包满时跳过的掉落。
- `skill.learned`：习得技能、剩余技能点与更新后的已学列表。
- `travel.arrived`：与 `session.ready` 同构的新地图载荷、节点、邻居与玩家/怪物快照。

服务端对战斗动作执行每秒 20 次上限的限频；连接剩余 HP/MP、冷却时间、技能点与技能列表随运行态保留。

### 4.2 持久化与事务

`characters` 新增 `skill_points`、`learned_skills_json`；旧档案迁移时若技能列表为空，会从 `initial_state_json.skillIds` 回填。角色运行态每 5 秒、停机、断线、传送、治疗、技能学习与击杀时保存。

击杀结算通过 `applyCombatReward()` 在单个 `BEGIN IMMEDIATE` 事务中同时更新角色等级/经验/金币/HP/MP/SP/技能点与背包掉落。背包已满时逐件跳过并回滚重试，经验、金币和已接纳掉落仍原子落库；响应通过 `skippedDrops[].reason = INVENTORY_FULL` 明示。

装备/卸下 HTTP API 使用 `validateEquipItem()` 执行槽位、等级、种族、职业与双手武器互斥校验。装备变更成功后服务端主动刷新在线连接并推送 `player.updated`，不再只依赖客户端额外声明。

### 4.3 前端操作

- 角色名册的新建角色表单先按种族显示推荐的图本萨、维奥瓦或兰蒂，并允许显式改选任一村；表单实时展示默认装备的 3D 预览、`origin`、`CreateLocID` 与证据说明，不展示 17 图目录。
- 进入 3D 世界后，WASD/触屏摇杆移动，右键拖动旋转镜头，滚轮缩放；桌面点击场景中角色/怪物选定目标，移动端以 9px 位移阈值区分轻触选怪与镜头拖动，目标面板展示名称、等级、Mob ID 与实时 HP 条。
- 快捷栏 `1` 为普通攻击，`2–6` 只映射已学且 `runtime.castable` 的主动技能；也可点击目标面板“普通攻击”或角色抽屉中的“施放”。
- 普攻、主动技能、受击、治疗与击杀由固定槽位 `combat-feedback` 呈现伤害数字与临时 VFX；普攻/近战技能使用斩击，火控制 `skillId=20` 使用火焰投射物与目标命中爆点，治疗使用光环，切图/退出/`pagehide` 释放活动槽位与计时器。
- 角色抽屉显示战斗属性、技能点、已学技能与可学技能；“学习 · 1 点”消耗技能点并展示运行时分类。只有 23 个显式主动映射显示“施放”按钮并进入快捷栏；被动技巧、技能系谱与未确认技能显示证据状态、仅保留学习记录，不展示误导性施放入口。
- 背包抽屉展示真实 Item 属性、可用槽位、“装备/卸下”按钮；操作后战斗属性即时刷新。
- 3D 场景不绘制临时实体门；靠近触发区时小地图和目标提示条显示目标地图、路线证据与“走入后自动换图”，按钮保持隐藏。
- 地图抽屉展示当前传送节点、原版 Portal 锚点、可直接传送的邻接地图、三国新手村和全大陆 17 节点网络；桌面与移动端均保留角色/背包/地图入口，每站须沿相邻边逐站换乘。

## 5. 自动化与验收边界

- `test/travel-network.test.js`：6 项，覆盖三国锚点与 CHM 证据、17 节点坐标/国别/边界、18 边全连通与 ZoningPoint/组合区证据、票券元数据、三国到全图 4 跳内可达、邻接校验与返回副本隔离。
- `test/gameplay-engine.test.js`：**29 项**，覆盖规则标记、装备战斗属性与资源池、槽位/职业/等级/双手校验、技能门槛与学习、未闭合技能分类、基础/技能攻击、Mob `0.08/0.05` 缩放、Lv.1 击杀闭环、掉落/经验与连续升级。
- `test/skill-ui.test.js`：4 项，覆盖显式主动技能展示、被动/系谱/未确认无施放按钮文案、快捷栏过滤以及错误附带效果也不能绕过运行时分类。
- `test/gameplay-teleport-integration.test.js`：4 项端到端，覆盖三国出生、非法边界、友好 NPC 拒绝、真实敌对 Mob 击杀/掉落/升级/技能/装备/持久化、`xp`/`xpTotal` 奖励协议、邻接与多跳传送及重连保留，并沿相邻传送阵访问全部 17 图、验证当前地图安全点复活。
- `test/portal-gates.test.js`：**6 项**，覆盖 17 图触发区元数据与零可见门、36 个方向覆盖全部有向边且从出生点可达、真实 WebSocket 走入触发区自动换图并应用原版 `delta`、`499↔410` 成员矩形/边界带往返、兼容门协议沿 36 向遍历，以及距离/冷却/伪造目标校验。
- `test/zoning-points.test.js`：4 项，覆盖原始 VMDK 可重复提取与哈希、110 行/63 字节定长行/17 字段归档、17 条活跃子图双向边与票券/Zone 410 边界、导入器逐字节重复构建。
- `test/realtime-edge-cases.test.js`：5 项，覆盖配置注入、零起点时钟、装备自动刷新、失败票据不消耗与持久化异常隔离。
- **E59 / C46 历史验收**：`client-entry-flow-smoke.mjs` **18/18**，验证 `terrain-forbidden-rle-v1`、Zone 399 `2560×1280 / forbiddenCount=1673855 / runCount=5733 / usable=true`、移速均值 `99.85`、首输入 `43.6 ms`、raw gap p95/max `33.6/33.9 ms`、丢帧 `0`；JSON 19,104 B / SHA-256 `ec9aec08e69985e54c4e27a93ffe30a7a30c9db278085fa9a6bca708b94e0161`，MD 1,963 B / `3dca38b3664566f19d65396d3d59766edf6bc88341dc7180a2c0f2973fd36369`。环境/地表 **13/13**、植被/散布 **19/19**、硬件 GPU 性能 **10/10**（静置 `46.99 FPS`、移动均速 `100.86`、首输入 `16.8 ms`、Long Task `0`）、装备近景 **8/8**、R-046 恢复装备探针 **10/10**、战斗与魔法 smoke 通过；Art/建角/反馈 7 文件 **52/52**，R050 相关 10 文件 **105/105**。E59 历史全量 Node **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`--test-concurrency=2`，`duration_ms=158476.7236`），唯一失败为既有外部 VMDK `zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`；E60 现行全量 Node **512/511/1**、本章 14 文件定向 **127/127**，详见 [R052](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。E57 的 **453/452/1**、入口 `100.17` 与 M9 附件探针 **10/10** 仅作历史基线。
- **E56 / R-046 历史验收**：`magic-assets-smoke.mjs` 验证 220 NIF / 594 PNG / 621 DDS、多帧推进与延迟爆点首帧；附件探针 **10/10**；入口 **17/17**、移动帧比 `1`、速度均值 `99.9`、首输入 `43.6 ms`、主循环 p95/max `6.8/7.7 ms`；战斗反馈自动接近 98.003 与 `-16/-20`、错误 0。审查修复后 `magic-assets` + `combat-feedback` 定向 **13/13**；当时全量 Node **441 tests / 440 pass / 1 fail / 0 cancelled / 0 skipped**（`--test-concurrency=2`，`duration_ms=124948.4614`），唯一失败为既有外部 VMDK `zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`。E55 的 `80/80` 与 `407/406/1` 仅作历史基线。旧 `m5-full-loop` 脚本依赖 E52 前大厅地图选择器，仍为过期 artifact。
- **E54 历史验收**：`client-detail` / `movement` / 脸部 / 删除 / 舞台等定向 **32/32**；战斗与传送定向 **86/86**；`portal-gates` **6/6**、`gameplay-teleport-integration` **4/4**；`environment-render` Chromium **13/13**（真实建筑 `55/13/10`、出生点可见临时门 `0`）；`vegetation-render` Chromium **19/19**；`client-entry-flow` Chromium **17/17**（真实 3D 建角/大厅、移动平均 `100.36` 单位/秒、删角、重连位置恢复）。
- E54 报告身份：`client-entry-flow-report.json` 16,017 B / `ec6023a8817bb181d772915ce4543cc1641cfa1a641c5200b41be94fc27e1b1a`；`environment-render-report.json` 1,522,587 B / `f514f5b1b0ec2f4311b4af6cab4baab714cfed2ff6109b95ebc0488428997d03`；`vegetation-render-report.json` 1,790,660 B / `4189f46c58936995968997e86c8b12967c3b7a54c7243e5d0c0e63cbe2558bf3`；`portal-gates-report.json` 6,526,633 B / `fa9e58e7c313f68594f0ba88141031efe2a8a891fd1cdc893a8ab54c0bc20965`。
- 技能效果证据分类定向 6 文件 **35/35 通过**（`gameplay-engine`、`skill-ui`、`multiplayer`、`game-shell`、`content-api`、`gameplay-teleport-integration`）；Chromium `output/playwright/skill-effects-report.json` **12/12 通过**，验证主动 19 保留施放、学习被动 7 后学习记录持久化且属性/资源不变、已学列表无施放按钮、快捷栏过滤以及工作台五类证据展示。
> 以下 E52/E51/R-031 报告段落保留为历史验收快照；其中“36 个可见实体门”“`F` 交互”“10/10、12/12 环境”均不代表当前实现，当前口径以本节上方 E59/E54 验收、[R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md) 与 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md) 为准。
- E52 最终验收已完成服务端定向 **16/16**、扩展后端回归 **29/29**、`character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**；最终全量 Node（`--test-concurrency=2`，`duration_ms=155236.3944`）为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 期望 `1909 B` 而外部 VMDK 描述符已有 `1887 B` 漂移，本轮未主动修改 VMDK。E51 的 **61 个测试文件、327/327** 为前一完整基线。新版 `client-entry-flow` Chromium 在两处交互缺陷修复后复跑，最终 **14/14**（脚本 mtime `2026-12-16 14:31:00`、报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`；新增 `createdCharacterResetsManualStarterAndRefreshesPreview` 与 `duplicateEntryClickOpensOnlyOneTicket`，大厅 `1407/4221`、预览 `1343/2829`、背景 `0`，错误均 0）；修复前 `14:18:20` 的 12/12 为历史快照。E51 当轮传送集成复跑 **4/4**、真实环境定向 **25/25 + 14/14**、`content-api` **1/1**；历史 E49 Mob AI 定向继续保留。历史基线 E44 42/220、技能分类轮 48/248 仅作历史。
- 正式 Chromium 全流程验收 `output/playwright/m5-full-loop-report.json`（`2026-12-16T01:01:09.507Z` 至 `2026-12-16T01:06:12.93Z`，角色 `巡境507`）：16 项断言 **16/16 全部通过**，`productIssues=[]`、`serverErrors=[]`、`error` 为空，桌面/移动端控制台、页面、请求与 HTTP ≥400 均为 0。桌面端 5 次攻击 5 次命中（25/23/26/20/6）击败红尾蜘蛛（`Mob #10586`，初始 100 HP），奖励 36 XP/80 金/掉落腐烂头装饰带并升至 Lv.3（1→2→3，余 4 XP、3 技能点）；学习双手攻击后技能点 3→2 并加入快捷栏 3，施放消耗 7 MP（58→51），对另一只红尾蜘蛛造成 37 伤害后撤至安全点且 `activeAggroMobs=[]`；旅行者盾卸装/重装使护甲 17→16→17、武器伤害 23-30→15-20→23-30，并持久化 6 件已装备物品。选怪隔离采用 `exact-meter-radius-grid-a-star`（score 1249.49、standDistance 95、stanceClearance 160.8、routeClearance 128.5、routeLength 709.9、gridStep 15），仅属测试脚本候选/站位/路径净空评分与 A* 绕行，不改游戏运行时 AI。三村选择与 Zone 199 初始 77/77 真实模型、44 张纹理通过；199→499→299 切图均在即时快照达到真实模型就绪：Zone 499 为 3/3 真实模型、11 张纹理、`loading=0`、`fallback=0`；Zone 299 为 58/58 真实模型、62 张纹理、`loading=0`、`fallback=0`；重连稳定在 Zone 299（`18611.5, 8133.4`、坐标差 0），59/59 真实模型、63 张纹理，保留 Lv.3/4 XP/80 金/2 技能点/3 已学技能/6 件装备；移动端 Zone 299 为 59/59 真实模型、63 张纹理、`fallback=0`，390×844 无横向溢出、四个抽屉按钮可达、地图抽屉 17 节点可达、触控选中水蜥蜴。报告 JSON 457,601 B / SHA-256 `83B1A8CCC554A3913EF4684397B186741ED9A17ADAEBCD23DDF3BF0CD916613A`，MD 2,257 B / SHA-256 `1105749F7C8EB814A24F8D39473C5ED532672DCAB141F175BCBCB483628B7FF0`；19 张截图见报告 `artifacts`（`m5-desktop-*`、`m5-mobile-*`）。

M6 在 M5 闭环上追加了真实 NPC 台词、Goods 买卖与一条 `web-replica-temporary` 三杀任务；M7 再追加真实 `PatrolNode` 与主动 Mob AI；E49 将 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽求援与状态清理接入 hybrid AI；M8 追加原版 KF、蒙皮与动作；M9/E44 追加装备外观、GPU 乘法近似染色与武器/盾牌骨架挂接；E51 追加真实环境建筑近场渲染与 Mob #649 手持武器/掉落探针；E52 追加统一角色名册、3D 舞台、建角预览与可选推荐三村。E52 最终全量 Node（`--test-concurrency=2`，`duration_ms=155236.3944`）为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 为外部 VMDK 描述符 `1887 B` 漂移；E51 的 **61 个测试文件、327/327** 为前一完整基线。Chromium 历史报告继续独立保留；真实环境报告为 **10/10**（JSON 411,122 B / `53b65ce2fa7c9b00038b836b5f88a15172fd8e3a5e7fada0d1cdc083101f3017`，MD 930 B / `5a5891d656306aa0828e2ba5bcdfb21b79d87a5a2e2fbe1b6f8ad48081269a14`），武装人形探针 PASS（JSON 32,002 B / `b522360c576fb4031b643de42ed1ab75577af360fd03d448ed799a27a1762bf7`）。

本轮新拓扑实体传送门 Chromium 复跑：`output/playwright/portal-gates-report.json` **7/7**（JSON 497,201 B / SHA-256 `DAD5CC42648D48DA7D8FF3CD2A38E7A8B6BFCA162097A0D7E6378F01ADA4AD83`；MD 614 B / `F0C5C9AFF1C974D4CBDAF40A65988D8AA5ECCAC48108057136D3FEB830F8AE6F`），验证 Zone 199 原版 Portal 10101 的 `/` 交互门、`F`/按钮往返 Zone 120、135 格提示与 E49 当轮返回旧地图大厅后的自动选图（该“地图大厅”口径已被 E52 统一名册/3D 舞台取代，仅作历史行为）；`portal-models-report.json` **9/9**（JSON 11,856 B / `9d47731d29037c2dea7ffc3ff01c306345b62f771486309c6fb07501abb4153a`；MD 979 B / `03405dd19841be1ff49884f1d7a1f152cec3f01b29594f9baa376d053984a6ab`），验证 Zone 199 6/6（1 `es_portal` + 5 `ge_portal`）、Zone 120 返回门 1/1 `es_portal`、Zone 499 4/4 `ge_portal` 真实模型及模型 JSON 404 时 4 门回退并记录 `PORTAL_MODEL_NOT_FOUND`。Node 现有 `test/portal-gates.test.js` **5/5** 与 `test/zoning-points.test.js` **4/4** 通过。

E54 环境/植被复跑：建筑/地表 `environment-render-smoke.mjs` **13/13**（199/299/399 真实建筑 `55/13/10`、真实 detail/decal 下载与上传就绪、出生点可见临时门 `0`；JSON 1,522,587 B / SHA-256 `F514F5B1B0EC2F4311B4AF6CAB4BAAB714CFED2FF6109B95EBC0488428997D03`）；植被/散布 `vegetation-render-smoke.mjs` **19/19**，199/299/399/499 真实植被 `29/11/13/2`、散布物 `211/163/163/1`，三村及 Zone 499 零可见门，上下文恢复、移动端、预算与网络错误均通过（JSON 1,790,660 B / SHA-256 `4189F46C58936995968997E86C8B12967C3B7A54C7243E5D0C0E63CBE2558BF3`）。R-031 的旧 10/10、12/12 数字仅作历史；当前不代表 SpeedTree 或六区全景 1:1。

本轮新拓扑三国新手村逐村 Chromium 复跑 `output/playwright/tri-village-report.json` 为 **7/7**（JSON 86,246 B / SHA-256 `61BBEFC51D480D1E784AA886761C07DAFED1A5014B6C4ADB0E623FE7D07C0E03`；MD 1,362 B / `1A3F9C4E7DCE987BAED88E8386A993FC82AB50FDC9D7D23742D977EA7DF1579B`），三村经建角 UI 进入 Zone 199/299/399，`CreateLocID` 投影出生偏差 `0.002 / 0.000 / 0.000`，当次分别渲染 77/77、59/59、77/77 真实贴图模型（44/62/57 张纹理，`fallback=0`）。新邻居（199：120/121/122/299/499/599；299：199/220/221/222/399/499；399：299/320/321/322/499）、票券直达与三村到 599 的 1/2/3 跳路线均通过断言。

本轮新拓扑三村陈设浏览器验收 `output/playwright/village-props-report.json`（`status: passed`）为 **11/11 通过**：14 个原版静态陈设资产形成 25 个 `web-replica-temporary` 实例（9/8/8），三村场景分别渲染 8/7/7 个模型与 9/9、8/8、8/8 个实例，角色/怪物当次为 75/75、60/60、76/76 真实模型，实体门 6/6、6/6、5/5；14 个模型全部 `hasGpu=true`，网格 JSON 与 PNG 请求 200，`fallback=0`。Zone 199 显式拦截 8 个模型 JSON 为 404 时 9/9 实例安全跳过并记录 `VILLAGE_PROP_MESH_NOT_FOUND`；WebGL 上下文丢失后 **1307 ms** 重建且无额外 GPU 请求；正常/降级 720×450 差分 `144,278/324,000 = 44.53%`（阈值 12）与 `107,350/324,000 = 33.13%`（阈值 28），平均通道差 28.00；390×844 移动端渲染 9/9 实例且错误 0。报告 JSON 117,143 B / SHA-256 `c984a1e6694db1583863c175614aca741527d65ef7904fbf2dd0606a933a99a1`，MD 2,041 B / `a8f19a960485a2127c6a4a4631ed3c65ec7ff691ba0f61ff87229800d877f3b2`；五张截图见 [VILLAGE-PROPS.md](VILLAGE-PROPS.md)。陈设落点仍为临时规则、`ObjectSpawn` join 未闭合，且不参与碰撞或动态阻挡。

截至当前版本仍未完成（技能侧已明确禁止未映射技能猜测默认伤害；13 个被动的原版属性公式、3 个系谱的独立技能关系与技能 62 的施放效果仍未恢复）：

- Mob AI 当前为 hybrid：E49 已接入 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽求援及仇恨/接敌标记清理；六态状态机仍为 Web 编排层并保留 `MOB_AI_SOURCE = "web-replica-temporary"`。`checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法概率/16 Art 槽位、怪物技能、原版尸体/掉落事件链仍未接入。基础真实路径巡逻、主动索敌、追击、攻击、脱战回巢与玩家死亡安全复活已由 M7 接入；Mob 击败后的 2,200 ms 实体滞留是 `web-replica-temporary`。
- 核心 KF 蒙皮与动作由 M8 接入；M9/E44/E56/E57 已接入 32 槽 lookcode、互斥 primitive 轮廓、真实装备 PNG、非零颜色索引 GPU 乘法近似、武器/盾牌与 key `5/6/7/9/10/16/17` 的 8 个非武器挂点，角色/NPC/3D 舞台同步附件，248/248 装备 NIF 可解析；仍保留路径/UV/Alpha 控制器运行时求值、`weapon_ammo`、逐装备原版轴向/尺度、精确颜色混合与索引 0、`TObjects` join、基础预设最终应用与其他非 primitive humanoid 边界。
- 原版精确战斗/命中/伤害/掉落/技能效果公式；所有补全值均由 `web-replica-temporary` 标签隔离。
- 17 图拓扑现由 17 条 `ZoningPoint` 边 + 1 条组合区映射组成，`webDerivedEdges=0`；36 个方向全部为不可见触发区，走入/穿越后按命中点 + 原版 `delta` 自动换图，游戏不再绘制临时门模型。`499↔410` 为组合区成员矩形/边界带的 Web 近似；`199↔599` 票券条件已归档但当前临时放行且不扣除。原版独立 `do_event_teleport` 事件链、传送门 UV/动画控制器、精确动态阻挡仍未恢复。49 条客户端 Zone 中仅 17 条活跃可玩，其余 29 条旧版拆分并入现代大区、420 仅服务端市场、1/107 为名称占位；6 个现代世界含 16 对 AABB 重叠，但 122/222/322 与 410 逻辑独立，不能拼成单一全局网格。
- 旧 Zone 101/201/301 仍未独立运行；客户端地图 1024 像素叠点/轮廓 UV 对齐未验证，`detail/decal` 候选混合已运行但精确固定管线、decal RGB 与 `lg` 用途未闭合，建筑/散布物碰撞与动态阻挡仍未接入。
- 原版完整任务链与 QnA/物品/金币/区域/等级步骤、`Merchant` 缺失行与真实成交倍率、二手商店库存、玩家交易、组队与公会业务；当前仅有真实 NPC 身份/台词、Goods 临时成交与一条三杀任务沙盒。
