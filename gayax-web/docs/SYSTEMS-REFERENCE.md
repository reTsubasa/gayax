# 七系统真实资料总表

快照：`imports/gayax-content.json` schema v6，31,018,491 字节，SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`；角色初始化使用 `imports/gayax-character-init.json`，传送拓扑使用 `imports/gayax-zoning-points.json`（110 原始行 / 17 字段；236,956 字节，SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc`），角色/怪物外观与蒙皮使用 `imports/gayax-character-assets.json`，装备外观资源使用 `imports/gayax-appearance-assets.json`，`lookcode.txt` 73 条/19 块候选预设使用 `imports/gayax-lookcode-presets.json`，KF 动画清单使用 `imports/gayax-character-animations.manifest.json`，真实巡逻使用 `imports/gayax-patrol-nodes.json`，`TObjects` 归档使用 `imports/gayax-tobjects.json`，统一环境/建筑/经典植被使用 `imports/gayax-environment.json`（40,231,720 字节，SHA-256 `1080330493efd9f8fc9f7add6b52cd67cb156342c1f2cd10da7ae431bf061e63`），原版传送门静态模型使用 `imports/gayax-portal-assets.manifest.json`，三村临时陈设使用 `imports/gayax-village-props.manifest.json`。本表完整覆盖地图、怪物、职业、种族、技能、装备、经验与账号登录，并与 `/workbench` 的“原版系统资料库”“NPC / 商店 / 任务证据归档”、`/api/reference`、真实建角与 3D 游戏入口对齐；登录、统一角色名册、3D 舞台与三国起点闭环见 [M10-LOGIN-LOBBY-CREATION.md](M10-LOGIN-LOBBY-CREATION.md)，传送与新手村见 [M5-MAPS-COMBAT-LOOP.md](M5-MAPS-COMBAT-LOOP.md)，NPC/商店/任务见 [M6-NPC-SHOPS-QUESTS.md](M6-NPC-SHOPS-QUESTS.md)，Mob AI 见 [M7-MOB-AI.md](M7-MOB-AI.md)，骨骼动画见 [M8-SKINNING-ANIMATION.md](M8-SKINNING-ANIMATION.md)，装备外观落地见 [M9-EQUIPMENT-APPEARANCE.md](M9-EQUIPMENT-APPEARANCE.md) 与 [EQUIPMENT-APPEARANCE-PROTOCOL.md](analysis/EQUIPMENT-APPEARANCE-PROTOCOL.md)，环境与经典植被见 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md)，TObjects 与陈设见 [TOBJECTS-ARCHIVE.md](TOBJECTS-ARCHIVE.md) 与 [VILLAGE-PROPS.md](VILLAGE-PROPS.md)，详细证据与逐项清单见 `docs/analysis/` 与 [M4-3D-CLIENT-CHARACTER-ASSETS.md](M4-3D-CLIENT-CHARACTER-ASSETS.md)。

入口分工：`/` 为游戏优先的 WebGL2 3D MMO 客户端；`/workbench` 为原版数据抽取、审计与归档工作台。

## 1. 地图

- 客户端 Zone 元数据 49 条：17 个活跃可玩、29 个旧版拆分并入现代大区、1 个 `420` 仅服务端自由市场、2 个客户端名称占位（1/107）；进入当前世界的可玩 Zone 仍为 17 个。三国新手村 3 个；原版 `ZoningPoint` 110 条原始记录恢复 17 条活跃子图双向边 / 34 条有向记录，另有 1 条组合区成员映射；原版 Portal 锚点门 6 个。
- 三国新手村投影到现代可玩 Zone：北海之国·图本萨（`CreateLocID 1`、旧 Zone 101/Portal 10101 → Zone 199）、辽野之国·维奥瓦（`CreateLocID 3`、旧 Zone 201/Portal 20101 → Zone 299）、日出之国·兰蒂（`CreateLocID 5`、旧 Zone 301/Portal 30101 → Zone 399）。旧官方参考资料 CHM `map/beihai.html`、`other/equip.html` 与 `map/richu.html` 分别明示三村身份（A）；旧区批量映射与 `CreateLocID` 投影仍为 `B-inferred`，E52 原客户端实跑动态证实 `aegis` 的 `301→399` 入世。Web 建角 `starterVillageId` 可选：未传时按种族 `Realm` 推荐三村之一，显式传入时可在三国任一新手村覆盖推荐；拒绝裸 `worldId`、客户端坐标与非法村，实际出生关系写入 `initial_state_json.origin`。
- 17 个可玩 Zone 现组成 17 节点、18 条无向边、36 个有向门的全连通传送网，`webDerivedEdges=0`。17 条边直接来自原 `ZoningPoint`；第 18 条 `499↔410` 是原组合区 499 通过 `get_player_split_zoneid` 映射到子区 410 的成员边界，不是直接 ZoningPoint 行。已移除错误边 `199↔131` 与无证据边 `410↔599`，加入真实边 `121↔131`、`199↔299`、`299↔399`、`199↔599`。三村到全部地图仍均在 4 跳内；`199→599` 直达，`299→599` 经 `199`，`399→599` 经 `299→199`。`199→599` 需票券 2031 `[票]赤色沙漠之岛`，`599→199` 需票券 2030 `[票]荷雷森港口`（`needItemType=2/disappear`）；当前 Web 策略为 `web-replica-temporary-allow-without-enforcing-or-consuming`，票券条件已归档展示但暂不强制、不扣除。17 个节点中仅 6 个有 Portal 锚点，其余 11 个无锚点。17 图共生成 36 个有向 3D 实体门：6 个原版 Portal 锚点门使用 `es_portal` 静态模型（494 顶点、428 三角、2 张 PNG），30 个 Web 实体门位使用 `ge_portal` 静态模型（497 顶点、782 三角、2 张 PNG；Zone 199 为 1+5）；模型 JSON 404 时回退程序化门并记录 `PORTAL_MODEL_NOT_FOUND`。支持 135 格内按 `F` 或点击提示经 `world.gateTravel` 传送，并保留地图抽屉 `world.travel` 逐站入口；两种入口统一执行邻接校验、1,500 ms 冷却、安全落点、事务持久化与重连保留。Node 已逐门遍历 36 个有向门并返回起点；本轮新拓扑 Chromium `portal-models` **9/9**、`portal-gates` 复跑 **7/7**（JSON 497,201 B / SHA-256 `DAD5CC42648D48DA7D8FF3CD2A38E7A8B6BFCA162097A0D7E6378F01ADA4AD83`；MD 614 B / `F0C5C9AFF1C974D4CBDAF40A65988D8AA5ECCAC48108057136D3FEB830F8AE6F`）、`tri-village` 复跑 **7/7**（JSON 86,246 B / SHA-256 `61BBEFC51D480D1E784AA886761C07DAFED1A5014B6C4ADB0E623FE7D07C0E03`；MD 1,362 B / `1A3F9C4E7DCE987BAED88E8386A993FC82AB50FDC9D7D23742D977EA7DF1579B`，三村渲染 77/77+44、59/59+62、77/77+57，出生偏差 0.002/0.000/0.000）、`village-props` **11/11**、工作台归档 **12/12** 均已通过。实体门位/精确触发时点仍属 Web 实现；传送门 UV/动画控制器、门附近精确原版碰撞/动态阻挡与 `do_event_teleport` 事件链尚未接入。
- 真实环境与经典植被已进入 3D 世界：统一归档 **364 模型（278 建筑 + 86 植被）、727 PNG、7,211 子网格、405 材质色子网格**。6 区建筑共 1,098 条界内建筑/组实例；默认 `UseRealTree=false` 树 **5,456**、草 **193**，其中 `type7` 3,409 映射 + 79 回退，Zone 199 的 4 条 `type0 id=41–44` 越表保持 unresolved；六区树/草为 `199=1593/14`、`299=1072/104`、`399=842/75`、`410=9/0`、`499=1812/0`、`599=128/0`。建筑与植被分别进入独立近场预载/绘制 pass，材质色 primitive 不推导伪 PNG 请求；3D 舞台清空植被以保持 `terrain-only`。最新建筑 Chromium **10/10**（199/299/399 绘制 `62/29/18`），植被 Chromium **12/12**（199/299/499 绘制 `106/56/10`、材质色 `106/54/10`、draw calls `1902/1760/1000`）；边界为 `SPT/SpeedTree`、268 DDS 映射、`type3/4/6/10`、碰撞、动画与阴影未完成，详见 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md)。
- 服务端真实 `height + tinfo` 覆盖 **13/17** 区：121、122、131、199、221、222、299、321、322、399、410、499、599。共 24,442,765 个高度采样、14,713,287 个 `0x80` 静态禁止格。
- 审计发现原始提取已存在 321、322 的完整地形，但此前 Web 仅导入 11 区；本轮已复制并重建导入，现为 13 区。
- Zone 220、320 只有 `height`，缺 `tinfo`；Zone 120、520 没有对应原始地形文件，不伪造碰撞。
- 客户端数字 Zone 包与可玩 Zone 的唯一交集是 Zone 410；已完成 `h/t/lay`、97 块 grass 与 20 倍坐标/高度/`t bit7` 对照。原版 `base410.png`（1024×1024 RGB）与 `base410.dds`（DXT1/11 mips）已导入并接入数据工作台原始展示；`info.grs` 的 39 个 `.tob` 已两层解码为 14,455 条 32 字节记录，覆盖 10/17 可玩 Zone，type 0–7 布局已恢复、type 10/100 仅保留原始字节。像素映射与 `.tob` 叠点未验证，页面明确只展示原始底图；完整证据见 [CLIENT-MAP-ASSETS.md](CLIENT-MAP-ASSETS.md)。
- 完整证据：[MAPS-AND-MONSTERS.md](analysis/MAPS-AND-MONSTERS.md)。

## 2. 怪物

- Mob 定义 4,350 条，名称文本 4,348 条，其中本地化名称 4,143 条；NPCSay 定义 21 条、中文源文本 269 条，正概率槽位 99/100 已解析（缺 `1005101`，无 Mob 引用）。
- 类型分布：humanoid 2,824、animal 852、etc 433、undead 241；定位分布：randomwalk 4,105、guarding 207、fixed 21、statue 17。
- 可玩刷点组 16,629 个、NPCSpawn 关联 56,549 条。刷点运行时按已恢复的 `zoned` 机制工作：15,308 个普通 NPC 组累计 `Weight` 单选 1 名，98 个 LinkMob 组忽略权重全量生成 313 名成员，初始活动实体共 **15,621** 个（541 个带原表职能、15,080 个未标）；成员死亡后按秒级 `respawnSeconds` 计时，整组清空后由 6 秒刷新节拍检查重生。Zone 199 有 2,758 个初始实体，Zone 499 有 4,515 个。
- 从原只读 VMDK 归档 `PatrolNode` **1,829 节点 / 229 路径 / 20 Zone**，输出 340,605 字节，SHA-256 `5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc`；190 个非零 `patrolPathId` 刷点全部命中（184 个唯一路径键、0 未命中、45 条未引用旧路径）。三源文件字节与哈希固定：`PatrolNode.frm` 8,798 B、`PatrolNode.MYD` 49,383 B、`PatrolNode.MYI` 30,720 B。
- 原表保留等级、HP/MP/VP、AC、手攻、攻击延迟、跑速、模型、掉落、阵营、职责、仇恨与定位字段。模型与贴图已接入：84 个怪物 NIF（与 11 个玩家模型合计 106 个模型包、158 张可服务 PNG）通过 WebGL2 按 `model` 编号渲染；95 个原版 KF 动画束、106 个蒙皮模型、1,191 个蒙皮 primitive、22 个刚性挂件与 253,918 个蒙皮顶点已在浏览器通过 `RGBA32F` 骨骼调色板应用核心蒙皮动作。M8 主游戏 Chromium 9/9、数据工作台 6/6，模型像素可见性为 261,373/360,000（72.6%）；E52 起主入口 `/` 的统一名册与建角 3D 舞台也复用真实蒙皮、KF 待机、装备贴图与持械挂骨，见 [M10-LOGIN-LOBBY-CREATION.md](M10-LOGIN-LOBBY-CREATION.md)；玩家已接入装备驱动 primitive 轮廓与装备 PNG 切换（M9）。武装人形探针已验证真实 Mob #649 手持长剑、击杀 5 件掉落与背包/SQLite/UI 回读，全量 1,314 个战斗人形中 821 个有 primitive 骨架、350 个有 100% 武器掉落、334 个可生成 Web 手持附件；其他非 primitive 骨架与未支持 NIF 仍未覆盖，保证掉落穿戴为 `web-replica-temporary` / `B-inferred`。
- 玩家已可对敌对 Mob 执行普通攻击与技能并触发死亡、真实掉落、经验/金币和整组重生；敌对性沿用原阵营关系，城镇友好 NPC 不可攻击。15,621 个初始活动实体中 541 个带原表职责，11 个承担多职责；真实 Merchant/Quester 可打开台词/买卖/任务弹层，拥挤场景可点击可见名牌选中被模型遮挡的目标。Mob 已接入真实 `PatrolNode` 路径优先巡逻与 hybrid AI：E49 已接入 MET 精确范围缩放、受击/自动索敌 10 点初始仇恨、每 60 次 `stepAi` 仇恨衰减、LinkMob 固定 8 槽受击求援及仇恨/接敌标记清理，六态 `idle / patrol / wander / chase / attack / evade` 仍为 Web 编排层并继续保留 `MOB_AI_SOURCE = "web-replica-temporary"`。玩家受击后可被击杀并在当前地图安全出生点复活；Mob 击败后播放死亡动作并滞留实体 2,200 ms，该尸体滞留为 `web-replica-temporary`。`checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链、16 Art 槽位、怪物技能、动态阻挡与地形落点修正仍未闭合；当前补全规则集中在 `GAMEPLAY_RULES`，统一标记 `web-replica-temporary`。
- 已知数据异常包括 Mob 52046 的 `hp=-1`、29 条负跑速、312 条负延迟、Mob 50320 的唯一失效掉落引用，以及 10 条艾卡龙记录引用缺失的 `battle_pattern_bone_dragon.txt`。
- 完整证据：[MAPS-AND-MONSTERS.md](analysis/MAPS-AND-MONSTERS.md)。

## 3. 职业

- 八个职业内部键：`knight, warlock, slaughter, mystic, templar, wizard, rogue, bard`。
- `strdef.txt` 名称：骑士、妖术师、狂战士、德鲁伊、祭司、法师、盗贼、吟游诗人；`lookcode.txt` 对部分职业使用蛮、巫师、浪人、游吟诗人等别名，已原样保留。
- `lookcode` 外观记录数：7、5、7、5、6、6、0、0；`rogue`/`bard` 仅有标题无外观条目。
- Skill 表非零技能上限覆盖数：12、11、10、8、8、9、9、11；仅按 `max_skill_level > 0` 的开放技能统计，前七职业学习等级范围 1–20、吟游诗人 1–30，技能等级上限均为 30。原始列另有 `101/0` 不可学哨兵，若不筛选单元格会把范围误报为 1–101；哨兵仍保留在技能明细中。
- 建角选项与初始化已接入：每角色有 30 点自由属性分配；默认物品按最高可用槽位装备；八个职业的默认技能、法术书、0 基快捷栏与 `levelOneBase` 已从原表/恢复逻辑归档。五个 `CreateLocID` 已归档，其中 1/3/5 投影为三国新手村。角色击杀可获得经验和金币、按真实成长表升级并重算 HP/MP/SP；击杀经验公式、满资源恢复与每级 1 技能点为 `web-replica-temporary` 补全规则。完整证据：[CHARACTER-RACE-TRAINING-EXP.md](analysis/CHARACTER-RACE-TRAINING-EXP.md)。

## 4. 种族

- `Mob.race`/`Item.race` 的 32 项枚举中，前八项可玩种族为：`woden, pelithian, elf, cyclops, titan, gnome, dwarf, halfling`。
- `strdef.txt` 对应名称：蛮族、人类、精灵、独眼巨人、修罗、地仙、矮人、妖精；外观记录数：8、8、6、2、2、4、3、4。
- 性别文本为男性、女性、中性；枚举值 0–3 与创建包的精确允许规则仍待函数级确认。
- `strdef.txt` 的旧标识描述顺序与表枚举顺序不同；资料库按原标识顺序保留 8+8 段描述，不强行按编号配对。
- `CharBaseStatus` 八行已恢复并归档：按 `Race` 查询五种基础属性与 `Bonus`，保留每行原始 `Realm`。`FactionGroup` 源记录状态为 `0xfd`，初始关系按 `base(id=1)+race(Race+10)+class(Class+18)` 合成并截限到 `[-32000, 32000]`；阵营块 11..18 的原始描述顺序与 `Race` 数字顺序不强行配对。建角时累计属性、HP/MP/SP 与默认配置已走这套恢复口径。

## 5. 技能

- Skill 定义 65 条、技能名称 594 条；SkillID 为 1–63、79、80，名称文本 ID 为 2000–2719。
- 65/65 行的 `class` SET 存储值均为 256（`all`）；实际职业差异在八组 `min_learnlevel/max_skilllevel` 列。42/65 行至少对一个职业有非零上限。
- 每行还保留韩文描述与 `iconid`，但业务描述列在 65 行中均无中文玩法文本。
- 没有冷却、施法时间、消耗、伤害、范围、前置技能或点数消耗列；不得从名称或图标猜测技能效果。
- 当前 Web 已按原 `min_learnlevel/max_skilllevel` 校验学习门槛，消耗 1 技能点并持久化已学技能。42 个原表开放记录中，系统专用 `79/80` 不再向玩家开放学习或施放（`SKILL_NOT_AVAILABLE`），余下 **40 个可学习记录 = 23 主动 + 13 被动 + 3 技能系谱 + 1 未确认主动（62）**；18 个未闭合开放技能分类为 `13 passive / 3 skill-family / 1 unresolved-active / 1 system-only（79）`，80 同样为 `system-only`。
- 仅 **23 个显式主动映射**（`18,19,20,22,23,24,26,27,32,34,35,39,41,42,43,45,46,54,55,56,59,60,63`）可对敌对目标施放或自我治疗；MP、冷却、射程与伤害/治疗量来自 `GAMEPLAY_RULES.skillEffects`，不是原版公式，统一标记 `web-replica-temporary`。
- 被动技能（`6,7,8,9,13,16,17,33,36,44,48,49,53`）保留学习记录与技能点消耗，但属性效果状态固定为 `unresolved-not-applied`，学习不改变战斗属性或 HP/MP/SP；技能系谱（`57,58,61`）只保留系谱/学习记录；技能 62 标为 `unresolved-active`。三类均不生成默认伤害：`castSkill` 与实时协议在随机数、MP、冷却和伤害结算之前稳定返回 `SKILL_EFFECT_UNRESOLVED`，`diagnostics.guessedDamageApplied = false`。
- 证据等级严格区分：主动映射为 `web-replica-temporary`；被动 7/8/9/13/16/17/33/36/53、系谱 57/58 与系统专用 80 为原表职业描述/名称明确支持的 `A`；被动 6/44/48/49、系谱 61、未确认 62 与系统专用 79 为 `B-inferred`。`GAMEPLAY_RULES.skillRuntime`、`getSkillRuntimeState()`、`/api/skills`、`/api/skills/:id`、`skill.learned` 与 `player.updated.learnableSkills` 共享同一分类。
- 前端 `public/skill-ui.js` 只把 `runtime.castable && skillEffects[id]` 的主动技能放入快捷栏或显示“施放”按钮；被动、系谱与未确认技能不展示误导性施放入口，即使客户端错误附带效果也不会被显示为可施放。
- 完整证据：[SKILLS-AND-EQUIPMENT.md](analysis/SKILLS-AND-EQUIPMENT.md)。

## 6. 装备

- Item 定义 11,761 条、名称文本 10,059 条；9,168 条带非零装备槽掩码。
- 分类计数：weapon 3,265、armor 5,772、accessory 830，其余分类与计数保留在 `/api/reference`。
- 可装备需求等级范围 0–130；保留了 18 种非零槽掩码模式与 22 个槽标签，`chest`/`legs` 从未出现，`weapon_ammo` 仅 1 条。
- Item 与 Skill 有 12 条可解析引用，均为 `gather` 工具指向匕首/剑/斧技巧；业务调用语义仍待确认。
- 装备外观字位于 `ItemBase + 0x04`（32-bit：feature/objectColor/trans/sound/effect/texture/model）；实例 `+0x16` 的 1..63 颜色值覆盖 bits `2..7`。服务端装备态有 32 槽 lookcode，客户端按 22 槽解析并使用 primitive 预设与三套动态颜色表；`0x30` 同步完整 lookcode，`0xaf` 只切换主动武器组。M9/E44 已从 `Resource/item.grs` / `textures_png.grs` / `textures_dds.grs` 导入 **248 个 Item 外观 NIF、112 张 PNG**（243 个 NIF 可解析，`135/189/294/305/307` 原样保留，`121/126` 缺纹理，`136..139` 由 DDS 派生），并把 `weapon_L/R`、`weapon_2hand`、`weapon_range` 的真实 NIF 通过 GPU 静态网格与角色姿态骨骼矩阵挂接（`web-replica-temporary` / `B-inferred`）；`TObjects` 28 个 GRS 已全量归档（5,029 条目、757 NIF、1,911 PNG、2,160 DDS），其中约 40 件 `ge_*`/`es_*` 独立装备的 `look_model/look_texture → TObjects` join 尚未闭合。完整协议与未决项见 [EQUIPMENT-APPEARANCE-PROTOCOL.md](analysis/EQUIPMENT-APPEARANCE-PROTOCOL.md) 与 [M9-EQUIPMENT-APPEARANCE.md](M9-EQUIPMENT-APPEARANCE.md)。
- 当前库存/装备 API 校验拥有关系、真实槽位、需求等级、种族、职业与双手互斥；武器伤害/延迟/射程、护甲、物品属性及 `hp/mp/vp` 直接进入战斗面板与资源上限，装备/卸下后主动推送在线角色更新并广播世界快照。服务端从真实装备派生 32 槽 lookcode、可见组、装备纹理选择器、`weaponAttachments[]` 与颜色数据，浏览器按角色切换真实 primitive 轮廓、绑定装备 PNG，并通过 `actorModel * boneWeb` 把武器/盾牌挂到 `Dummy_weapon_l/r`、`Dummy_shield`；非零颜色索引已按 `web-replica-temporary` / `gpu-multiply-approximation` 进入 WebGL 片元着色器 `uDynamicColor`。M9 Chromium 已验证卸装/复装产生像素与护甲色变化，动态染色探针重跑 **7/7**；武器/盾牌骨架挂接探针 **10/10**。`lookcode.txt` 73 条已确定归档为 19 块并生成 B 级候选，但 `runtimeApplied: false`，当前可见基础组仍为 Web 临时策略。真实 Merchant 可按 `Goods` 货架买卖背包物品。武装人形探针 **PASS**（`Mob #649`，武器 `20775` 模型 131/纹理 49 挂 `Dummy_weapon_l`，击杀掉落 5 件）；其他非 primitive humanoid 与未支持装备 NIF 仍不在手持渲染范围。耐久、套装、强化、附魔、消耗效果、玩家交易、`weapon_ammo`、不可解析模型、非武器 key 槽（`ITEM_KEY_ATTACHMENT_NOT_RENDERED`）、原版 `replace/multiply/diffuse` 精确颜色混合与索引 0 清除语义（`DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`）、装备 `look_model/look_texture → TObjects` join与基础预设最终应用仍未接入。

## 7. 经验与成长

- `hp/mp/sp` 与对应回复表各 200 行、八职业列；保留原表 `warkock` 拼写并保留 raw 列名。HP/MP/SP 与回复值均只确认到职业×等级维度。
- `exp_guideline.txt` 完整保留 1–200 级共 200 行：1–100 有值，101–200 为 `null`；此前导入器在第 107 行截断为 106 行，本轮已修复。
- `level_def` 100 行、`warlevel_def` 201 行、`skill_def` 1001 行已从 CharDev SQL 导入统一目录。
- 差异已由数据计算并展示：`level_def` 与经验指引 99/100 一致，L100 SQL 为 `4294967296`、文本为 `0`；`level_def`/`skill_def` 累计严格吻合；`warlevel_def` 有 160/201 行累计差 −2 至 +3；`skill_exp` 从 701 级起共 300 行饱和于 `4294967296`。
- `CharDev.sql` 有 47 张 DDL 表、0 条 INSERT，且与 `zoned` 存在版本漂移；`CharBaseStatus` 不在旧 dump 中，运行数据缺失。
- 当前 Web 新建角色已接入真实 Lv.1 初始属性、HP/MP/SP、默认背包/装备、技能、法术书、快捷栏与初始化快照，不再使用统一 `HP=100` 占位；3 角色上限仅统计 `initial_state_json IS NOT NULL` 的原版角色。旧数据库中的占位角色明确标记为 `legacy-web-profile`，继续可进入但排在原版角色之后、显式回退代理模型，不冒充原版外观。
- 当前升级闭环以原 `exp_guideline.txt` 的逐级门槛和真实 HP/MP/SP 表重算资源，升级后满血满蓝满体力并每级奖励 1 技能点；击杀经验使用 `round(12 × max(1, mob.minLevel) × max(0, expMod) / 100)`，金币取 Mob `money`，掉落按真实掉落槽独立百分比判定，这些均标记 `web-replica-temporary`。击杀奖励与背包写入同事务，背包满时逐件跳过并报告 `INVENTORY_FULL`。成长表冲突和原版精确升级/击杀经验函数仍待 `zoned` 反编译确认。

## 8. NPC、商店与任务（M6 增量）

- NPC 身份与位置来自 `NPCSpawn → SpawnGroup → Mob`；活动实体保留 `merchantId / questerId / masterId / crafterId / binderId / bankerId / itemEnchanterId / guildHelperId / nationalityOfficerId / questProviderId` 等原表职责。`QuesterID 1–10` 共 10 个实体且均在 Zone 199，其中 `QuesterID=1` 的伊昆同时是 `MerchantID=21`。
- 行为台词直接来自 21 条 `NPCSay` 与 GBK `string_npcsay.txt`；269 条源文本中 100 个正概率槽位解析 99 个，唯一缺失 `1005101` 无 Mob 引用。当前原样展示事件、槽位、概率、行号与中文原文，不伪造未恢复的随机触发时机。
- 商店货架直接来自 2,783 条 `Goods` / 119 个 `MerchantID` 与真实 `Item.cost`；Merchant 21 有 24 项商品（含 `Item #1247 口袋`，原价 70）。当前买入按 `Item.cost`、卖出按 `max(1, floor(cost × 0.25))`、单次 1–10 件且普通货架无限补给，均是 `web-replica-temporary`；反汇编恢复的普通 60 槽/二手 10 槽与价格公式结构、缺失的 `Merchant` 行和 `Item + 0x3c` 折扣列映射在工作台明示。
- 原版 `NewQuest/NewQuestStep` 结构已恢复：9 种输入、等级/种族/职业/前置条件、12 个运行任务槽、64 条提供列表上限、1–2048 完成位图与 `QuestID > 2048` 瞬时任务；但数据表缺失且可玩区 `QuestProviderID=1` 为 0。当前唯一可玩任务 `sandbox-frontier-trial` 为三杀交付（120 金币 + 80 经验），只用于验证接取→击杀→交付→重连持久化，不声称恢复原版任务线。
- 购买、出售、接取、击杀进度和领奖均由服务端权威校验并使用 SQLite 事务；`character_quests` 保存 `active / ready / rewarded` 与进度，`shop.updated.goldDelta` 与 `quest.updated` 驱动前端原子刷新。银行、强化、打造、绑定、公会、摊位等剩余职责仅展示真实身份。

## 9. PatrolNode 与 Mob 主动 AI（M7 增量）

- `Mob` 原始字段 `aggroRange / chaseRange / helpRange / runSpeed / wimpyRate / territoryRadius / patrolPathId` 全部进入运行时实体；同时保留原表 `positionType=randomwalk/guarding/fixed/statue`。服务 NPC 与不可攻击职责实体不参与主动索敌和巡逻。
- `PatrolNode` 全局坐标按 Zone 服务端边界转为本地坐标，节点按 `Serial` 排序并遵守 `WaitTime`；有真实路径的刷点优先巡逻，包括 `guarding` 带路径的刷点。无路径且 `positionType=randomwalk` 时才在出生点 64 单位内临时游荡。
- 六态状态机为 `idle / patrol / wander / chase / attack / evade`：E49 在 `src/mob-ai-exact.js` / `src/mob-runtime.js` 中用 MET 精确缩放 raw `aggroRange/chaseRange`，公式为 `(100 + 1.5 × MET) × raw / 100`；缺失、`null` 或空串时回退旧区间规整（索敌 30–300、追击 60–900），`aggroRange=0` 保持被动。领地半径默认 300 且约束脱战；移速取原 `runSpeed` 截限 60–180，回巢为 1.15 倍。三村出生点半径 150 为临时安全区，Mob 不主动索敌且目标进入后脱战。目标重选、槽顺序、端点往返、安全区、死亡与复活仍标为 `web-replica-temporary`。
- 服务端 20 Hz tick 驱动 hybrid Mob AI 与权威伤害；受击与自动索敌建立 10 点初始仇恨，重复零增量不累加，已有目标被第二攻击者命中时只补仇恨、不立即切换目标；每 60 次 `stepAi` 衰减，缺失 MET 时跳过，因 `get_hate_hv_mod_final` 尚未闭合而暂用 `web-replica-temporary-neutral-100x1`（`statusMod=100, finalMod=1`）。LinkMob 受击按当前 Web 活跃成员顺序取前 8 槽、无距离检查求援，空闲成员切目标，已战斗成员只补仇恨，跳过 NPC 职责/evade 成员。玩家死亡时锁定移动/攻击/技能/NPC/商店/任务/传送/学习，3 秒后自动或到期手动在当前地图安全点满资源复活并获得 2.5 秒保护；跨图、死亡、脱战与重生清除仇恨/目标/接敌标志/求援抑制，`evade` 中受击不重新接敌。随机源 `mobRandom` 与掉落/奖励随机流隔离。
- 原版知识证据与 Web 运行时严格分开：`heartbeat` 顺序、`battle_list` 与 60 tick 衰减、`check_npc_aggro2` 完整公式、`find_max_hate_hv` 距离模式 `local_18` 不更新缺陷、`do_event_help` 对已战斗候选不补仇恨、LinkMob 8 槽且已战斗仍补、`npc_shout_help` 仅 PC/最多 8/delay 10、`npc_shout_yell` 谓词恒假、Templar chase 治疗窗口 `21..29/51..59`（`26..29` 仅属于 `do_event_help`）、施法概率使用 MET 且严格 `<`、wimpy/flee 门控与 16 个 MobSample/Art 槽位，均已由 Ghidra/x86 恢复并归档在 `docs/M7-MOB-AI.md`。E49 已接入其中 MET 范围缩放、初始/重复仇恨、60 tick 衰减与 LinkMob 求援；`checkNpcAggro2` 运行时映射、`findMaxHateTarget` 重选目标、普通求援事件队列、wimpy/flee（`pureVitHp`、`spawn+0x1b8` 未闭合）、MET 施法概率/完整 `number1_100()`/16 Art 槽位、`get_hate_hv_mod_final` 全字段及原版 LinkMob 8 槽顺序仍未接入；怪物技能、`ti_node +2` 动态阻挡与地形落点修正也尚未接入。

## 10. 账号、认证与登录（现行摘要）

- 本地演示账号：`demo_player` / `GayaxDemo-2026!`；该账号只属于当前 Web 数据链路，不复用旧客户端凭据，注册与登录入口为 `http://127.0.0.1:3000`。
- 认证流程：注册、登录、退出；密码使用随机盐 + `scrypt` 派生而不明文保存；登录会话为短期会话，WebSocket 入场使用一次性、带过期时间且绑定角色的票据，重放、过期与跨 Zone 票据会被拒绝。
- 角色归属与入口：每服每账号最多 3 个原版角色，额度只统计 `initial_state_json IS NOT NULL` 的记录；旧 `legacy-web-profile` 档案可继续进入、排在原版角色之后且不占新角色额度。`demo_player` 含真实原版角色 `星辉旅者`；E52 后 `/` 登录进入统一角色名册并优先选中原版角色，3D 舞台按该角色当前最后世界加载，不再有旧“大厅地图选择器”或默认 Zone 120 大厅；`/workbench` 始终是数据归档页面，不是玩家大厅。
- 登录与 3D 舞台（E52）：原客户端用专用测试账号 `gayaxweb01` 实跑登录 → 公告/选服 → 空角色页 → 三页建角 → 创建 `aegis` → 进入兰蒂；旧服务端仅经 SSH CLI 只读查日志与数据库，没有操作虚拟机 GUI。Web 新建角色先经 `POST /api/character-preview` 获取真实 3D 预览、`origin` 与 `stageWorld`，再以推荐/显式 `starterVillageId` 调用 `POST /api/characters`；已有角色经 `GET /api/characters/:id/stage` 获取归属隔离的 `{ character, appearance, world }`。重登按 SQLite 最后世界/坐标恢复并保留 `origin`，不返回大厅地图。3D 舞台复用真实 NIF 蒙皮、KF 待机、装备贴图与持械挂骨，但只保留 `terrain-only` 地形背景，机位/灯光/布局与现代认证/API/WebSocket 均标 `web-replica-temporary`，不是原版 UI 1:1。
- 现行主线历史基线：E49 复跑 `main-port-fixed-report.json` **9/9**（76,061 B / SHA-256 `17F5FBEE8424C205B9A48EE8457E2A5D83C58B12C7719E1048C5BD8F8DC54ED1`）只证明当时主线旧入口；E52 新入口的最终 Chromium 报告在两项交互缺陷修复后统一回填，不能沿用该旧报告冒充。

## 访问入口与复现

- 游戏入口 `/`：注册/登录后进入统一角色名册与真实 3D 角色舞台，选中已有角色查看模型/装备/最后位置并继续冒险；建角先实时 3D 预览，再从推荐或显式三村起点进入世界，重登恢复上次世界与坐标。进入世界后提供真实角色/怪物 NIF 网格、PNG 贴图与核心 KF 骨骼动画、原版第三人称相机、WebGL2 地形、真实建筑与 `UseRealTree=false` 经典植被、目标/名牌选取、攻击/技能快捷栏、技能学习、背包装备、真实 NPC 台词与商店买卖、临时三杀任务、17 图逐站传送与 36 个 3D 实体传送门（6 个 `es_portal` 锚点门、30 个 `ge_portal` Web 实体门位，`F`/按钮走近触发）、Mob 主动追击/受击/死亡复活与聊天；快捷栏与角色抽屉按运行时分类只开放 23 个显式主动技能的施放入口。有真实 `environmentScene` 时三村 `web-replica-temporary` 陈设让位；历史 `village-props` 11/11 仍作为 404 降级回退证据，不代表当前主场景布局。
- 数据工作台 `/workbench`：原版数据归档页面，不是玩家大厅；“原版系统资料库”地图、怪物、职业与种族、技能、装备、经验与成长六标签与 49 行客户端 Zone 档案表，技能卡片展示 `runtime` 分类、证据等级与说明，地图区展示 17 节点/18 边/36 门、票券条件与组合区映射；其余区展示 95 角色/怪物、106 模型包、273,947 三角形、158 张 PNG、95 个动画束、2,176 个 KF、1,191 个蒙皮 primitive、248 个外观 NIF/112 张装备 PNG、32→22 槽、26 项预设、3 套颜色表、73 条/19 块与 `runtimeApplied=false`、5 条已接入链路（含 GPU 乘法近似染色与武器/盾牌 NIF 骨架挂接）、6 项 `unresolved`、21 组台词、541 个职责实体、QuesterID 1–10、Merchant 21 的 24 项货架、缺失表与 `web-replica-temporary` 边界。
- API：`/api/reference`（含 `summary.npcEconomy` 与 `npcArchive`）、`/api/client-map`、`/api/travel-network`、`/api/gameplay/rules`、`/api/mobs`、`/api/mobs/:id`、`/api/skills`、`/api/skills/:id`（返回 `{ skill, runtime }`，并保留技能 `runtime` 字段）、`/api/items`、`/api/items/:id`、`/api/character-options`、`/api/character-init`、`POST /api/character-preview`、`GET /api/characters/:id/stage`、`/api/character-assets/*`（含 `/animations/:id.json`）、`/api/appearance-assets/*`（manifest、NIF、PNG、`meshes/:id.json?texture=NNNN` 白名单）、`/api/environment-assets/*`（manifest、建筑 `layouts/:zone.json`、植被 `vegetation-layouts/:zone.json`、统一 `meshes/:id.json` 与 PNG 白名单）、`/api/portal-assets/*`（`manifest`、`meshes/(es_portal|ge_portal).json`、`textures/(es|ge)_portal_0[01].png`）、`/api/village-prop-assets/*`（14 个陈设网格与 35 张 PNG 白名单）；世界内容含 `travel.node/neighbors`，装备/卸下会更新 `appearance` 并主动推送自身与快照。
- 重建：`npm run import:character-init`、`npm run extract:zoning-points`、`npm run import:zoning-points`、`npm run import:character-assets`、`npm run import:character-animations`、`npm run import:appearance-assets`、`npm run import:environment`、`npm run import:portal-assets`、`node scripts/import-gayax-tobjects.js`、`node scripts/import-gayax-village-props.js`、`npm run import:lookcode-presets`、`npm run import:patrol-nodes`、`npm run import:terrain`、`npm run import:content`、`npm run import:client-map`；验证：E53 最终全量 Node（`--test-concurrency=4`，`duration_ms=72795.0484`）为 **65 个测试文件、344 tests / 343 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 为外部 VMDK 描述符 `1887 B` 对 `1909 B` 的既有漂移；R-031 定向 Node **39/39**；最新建筑 Chromium **10/10**（JSON 529,742 B / `afffe685dc525cad2b057d538107406f2e47f35dc767b909a5bd1fa650c5ac19`）与植被 Chromium **12/12**（JSON 371,206 B / `cff4bd71a017cd0870b7c285664c3ed77486c80623a1177f1fc4bf8358b5f142`）。E52 历史验证包括服务端定向 **16/16**、扩展后端 **29/29**、组合 **34/34**、前端/渲染 **44/44**、全量 **339 tests / 338 pass / 1 fail** 与 `client-entry-flow` **14/14**，历史专项报告身份继续按各自文档保留。
