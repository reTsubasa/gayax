# Gayax Web 重制目标与现状

目标：基于 Gayax 原客户端/服务端资源与逆向证据，复刻一款可通过 Web 浏览器游玩的 B/S 架构多人在线游戏。它是持续工程目标，但不以兼容旧服运营环境或旧二进制封包为第一优先。

> **2026-12-16 第三十轮现行口径（E53）**：默认 `UseRealTree=false` 经典植被已接入游戏世界。`src/vegetation-layout.js` 锁定 5,456 树、193 草、3,409 条 `type7` 映射与 79 条回退；Zone 199 四条 `type0 id=41..44` 保持未决。统一环境归档为 364 资产（278 建筑 + 86 植被）、727 贴图、7,211 输出子网格、405 材质色子网格、593,983 顶点、432,642 三角；主归档 40,231,720 B / `1080330493efd9f8fc9f7add6b52cd67cb156342c1f2cd10da7ae431bf061e63`。Chromium `vegetation-render-report` **12/12**：199/299/499 实绘植被 `106/56/10`、材质色 `106/54/10`、draw calls `1,902/1,760/1,000`，模型 JSON 单次请求、无伪贴图请求、Zone 499 约 969.8 ms 上下文恢复、移动端错误 0；`environment-render-report` 复跑 **10/10**。定向回归 **39/39**；最终全量 Node 65 文件 **344 tests / 343 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败为外部 VMDK 描述符 `1887 B` 对 `1909 B` 漂移。这是三区近场功能验收，软件渲染平均帧时仍为 673.4/632.6/315.0 ms，不代表性能达标或全图 1:1；SPT/268 DDS/type3/4/6/10/碰撞/阴影/动画与全景逐机位仍未完成。以下 E52 口径为上一轮历史上下文。
>
> **2026-12-16 第二十九轮现行口径（E52）**：原 Windows 客户端经用户授权实跑登录、公告/选服、空角色页、三页建角与 `aegis` 经 `301→399` 入兰蒂；旧服务端仅经 SSH CLI 只读查询。数据库 `CharDev.IChar`、`gamed`/`zoned000`/`zoned399` 日志和截图闭合该单条链路，`101→199`、`201→299` 与批量三村投影仍为 `B-inferred`。Web `/` 已从“地图大厅”改为统一角色名册 + 真实 3D 舞台 + 建角实时 3D 预览；`starterVillageId` 可选，按种族 `Realm` 推荐并允许显式覆盖三国任一村，故乡写入 `initial_state_json.origin`，重登按最后世界/坐标恢复；`/workbench` 只作数据归档。定向 16/16、扩展后端 29/29、`character-stage` 8/8、组合 34/34、修复后前端/渲染定向 44/44；最终 `client-entry-flow` Chromium 报告 **14/14**（脚本 mtime `2026-12-16 14:31:00`、报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C16CF7ABC6793A3D9DE62984D342084F0D6AFC17548601D37E895B9DA`，MD 1,441 B / `3C4165D609A5B19318C201CC863FBFE15CBF6BC978C74D6128B6C3FAFBB0C6BD`），两处交互修复后新增 `createdCharacterResetsManualStarterAndRefreshesPreview`、`duplicateEntryClickOpensOnlyOneTicket`，并保留女性法师腿部肤色断言与 `world-renderer` 修复 base skin underlay + appearance overlay（预览 `1343/2829`、大厅 `1407/4221`、背景 `0`）。最终全量 Node（`--test-concurrency=2`，`duration_ms=155236.3944`）**339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 期望 `1909 B` 而外部 VMDK 描述符已有 `1887 B` 漂移；本轮未主动修改 VMDK。E51 **61 文件 327/327** 为前一完整基线；正文中 E49 的 51/274 与更早读数均按历史快照理解。详见 [第二十九轮实现记录](06-分析轮次/2026-12-16-16-真实登录建角与3D大厅.md)。
> **2026-12-16 第二十七轮历史口径（E50）**：30 张原版底图已按旧子区 bounds 北向拼入 6 个现代区（`B-inferred`），Zone 199 通过 `relaxed-slot` 将重叠对 `3665→2725`、最小间距 `1.75→42.461`，但仍是表现层临时策略且存在 2,479 对残留重叠；严格 1:1 模式可由 `GAYAX_STRICT_SPAWN_LAYOUT=1` 开启。四区室内场景 Chromium **12/12** 通过。`399` 补回旧区 `300` 后，6 区归档 1,098 条界内建筑/组实例、278 个真实网格、632 PNG；本轮只完成归档、`world.environmentScene` 载荷与 renderer 辅助函数，真实建筑绘制、`type0/1/3/4` 植被/散布物、人形怪持械和最新 Chromium 验收尚未完成。全量 Node 保留上一轮 **51 文件 274/274** 基线；本轮地图/环境/相机定向 **10/10**、刷点/边界定向 **19/19**。地图传送仍由 E48 确立为 **17 节点 / 18 边 / 36 门**、49 Zone 分层 17/29/1/2；Mob AI 精确接入保持 E49 边界。详见 [第二十七轮实现记录](06-分析轮次/2026-12-16-14-地图拼合疏散与真实建筑归档.md)。
> **2026-12-16 第二十八轮上一阶段基线（E51）**：真实 TOB/GOB 建筑已由 `world-renderer`/`game-app` 接入 WebGL2 近场绘制（三村 Chromium **10/10**，199/299/399=`62/30/18`，`terrain-not-ready` 跳过 15/16/4，399 透明 pass 2，临时陈设让位），但只覆盖近场，不是六区全景 1:1。植被默认 `UseRealTree=false`，应渲染 5,456 经典树/193 草；当前 `type0/1/7` 未接入，草类 97.9% 三角面为无贴图材质色真实几何，不能丢弃。Mob #649 手持 `20775 邪徒长剑`、击杀 5 件掉落实证通过，1,314 个战斗人形中 334 个可生成 Web 手持附件。多 Zone 审计确认 30 底图/6 现代世界、34 直接门 0/34 在 `triggerBox`、7/34 到达平移矩形；三村 800 半径 78/58/75 实体、全量重叠 29,750→18,303，截图遮挡并非全部同点。全量 Node **61 文件 327/327** 是最后完整基线；E50 的 51/274 与“renderer 待接线”仅作历史。详见 [第二十八轮实现记录](06-分析轮次/2026-12-16-15-真实建筑施工与植被持械审计.md)。

## 当前内容原则

- 游戏内容优先来自原客户端 GRS、原服务端文本、MySQL 表、图片、模型和地图资源。
- 不再新增原创世界、剧情、怪物、物品或数值。
- 字段或公式未确认时不伪装成原版证据；Web 复刻补全规则集中声明并统一标记 `web-replica-temporary`。
- 原始 VMDK、客户端目录和数据库镜像保持只读，项目只读取导入副本；本轮未主动修改 VMDK，但运行环境中的 VMDK 描述符已有 `1887 B` 漂移（测试期望 `1909 B`），导致 `zoning-points.test.js` 出现环境性失败。
- 现代账号安全、一次性票据和 WebSocket 协议仍由 Web 服务端实现，不复用旧的不安全认证方式。

## 里程碑

| 阶段 | 目标 | 状态 |
| --- | --- | --- |
| M0 | 逆向目标、架构、证据与路线 | 完成 |
| M1 | 注册、登录、角色名册、建角 3D 预览、3D 大厅舞台、票据入场、移动、聊天、保存恢复 | 完成：`/` 已实现注册/登录 → 统一角色名册 → 真实 3D 角色舞台 → 新建角色实时 3D 预览 → 三国新手村 → 进入世界；新角色按种族 `Realm` 推荐并允许显式覆盖三国村，`origin` 持久化，重登恢复最后世界/坐标；旧 `legacy-web-profile` 保留并显式标注/回退，不占 3 个原版角色额度；`/workbench` 仅作数据归档 |
| M2-D | GRS 解包、真实 Item/Mob/Zone/传送点/刷怪组导入 | 完成 |
| M2 | 真实实体生成、服务端战斗、经验升级、掉落、背包与装备玩法 | 进行中：15,621 个初始刷点实体与整组重生已上线；1,829 `PatrolNode` 节点/229 路径已恢复，190 个巡逻刷点全命中；`spawn_get_new_goal_point` 真实路径优先的六态 Mob AI、主动索敌/追击/攻击、玩家受击/死亡/复活与动作锁已接成权威闭环；玩家普攻、技能、装备校验/属性重算、真实掉落、经验升级、金币、技能点与任务奖励持久化已接成闭环；E49 已建立 E39 精确 AI 纯函数/缺陷夹具并接入 MET 范围缩放、10 点初始仇恨、LinkMob 求援、60 tick 衰减与清理，但完整 `heartbeat`、运行时最高仇恨重选、普通求援队列、wimpy/flee、MET 施法与槽位重排仍未接入；精确战斗公式与其余 AI 运行参数仍以 `web-replica-temporary` 隔离，怪物技能与动态阻挡待完成 |
| M3 | 技能、任务、NPC、商店和经济流水 | 进行中：已学技能校验、技能点学习与快捷栏已上线；`GAMEPLAY_RULES.skillRuntime` 完成 65 条 Skill 运行时证据分类，仅 23 个显式主动映射可施放/治疗，13 被动只保存记录且不应用属性，3 系谱、技能 62 与系统专用 79/80 禁止默认伤害（`SKILL_EFFECT_UNRESOLVED` / `SKILL_NOT_AVAILABLE`）；真实 NPC 职责/NPCSay、Goods 货架买卖、`character_quests` 与一条明确标记临时规则的三杀任务接取→进度→交付→重连已成闭环；缺失 `Merchant`/`NewQuest`/`NewQuestStep` 原行、真实成交倍率/完整任务链、NPCSay 随机触发和其他 NPC 业务待完成 |
| M4 | 组队、好友、公会与聊天频道 | 待开始 |
| M5 | 真实地形碰撞与高程、客户端地图/角色/怪物渲染、Zone 迁移与失败恢复 | 进行中：13 区服务端地形、30 底图/6 现代世界、39 `.tob`、四区室内 12/12、106 蒙皮模型/95 KF、装备轮廓/PNG/武器盾牌挂接；真实环境建筑已接入近场 WebGL（E51 三村 10/10，临时陈设让位），E53 默认经典树/草与 405 材质色子网格已接入三区近场并 Chromium 12/12（199/299/499 实绘 106/56/10；106 实例 1,902 draw calls、性能未达标），Mob #649 手持/掉落通过，334/1,314 战斗人形可生成 Web 附件；E52 完成统一角色名册、3D 舞台与建角 3D 预览；`ZoningPoint` 拓扑为 17 节点/18 边/36 门，但 34 直接门 0/34 在 `triggerBox`、7/34 到达平移矩形，精确触发/落点未恢复；SPT/268 DDS/type3/4/6/10 散布物、碰撞/动画/阴影、固定机位密度/遮挡、未覆盖底图区、其他非 primitive humanoid 与装备边界仍待完成 |
| M6 | Gateway 拆分、监控、后台、备份与压测（生产运维；与项目文档中 M6 NPC/商店/任务功能轮次区分） | 待开始 |

## 当前可运行架构

```text
浏览器
  ├─ `/` 玩家入口与 WebGL2 3D 客户端：注册/登录 → 统一角色名册 → 真实 3D 角色舞台 → 新建角色实时 3D 预览 → 选择/创建角色入世；原版蒙皮模型/PNG、KF 动作、E43/E44 乘法近似动态染色、武器/盾牌骨架挂接、278 网格/632 PNG 真实环境建筑近场绘制、相机、地形与 HUD；大厅不展示 17 图目录
  ├─ `/workbench` 纯数据归档工作台：七系统资料、1,829 节点/229 路径巡逻档案、49 个客户端 Zone 分层档案、ZoningPoint 110 行/18 边/36 门与票券条件、地形、底图、TOB、初始化归档、蒙皮/KF 动画、模型贴图、原版装备外观 E40/M9/E44 归档（248 NIF/112 PNG、5 条接入/6 未决、4 张真实贴图、4 个 NIF 样本、360 行索引）、E45/E46 传送门与三村陈设归档及 NPC/商店/任务证据归档
  ├─ JSON API：认证、角色名册、`POST /api/character-preview` 建角 3D 预览、`GET /api/characters/:id/stage` 3D 舞台、三国推荐/显式覆盖出生、传送网与实体门、玩法规则、初始化、票据、真实内容与 reference 归档、模型/贴图/动画、传送门资产（2 模型/4 纹理）、三村陈设资产（14 资产/35 PNG/89 网格）、装备外观资源（manifest 含 `protocol`/`webIntegration`、网格包 `/api/appearance-assets/meshes/:id.json`）、库存/装备
  └─ WebSocket：session.redeem / input.move / chat.send / combat.* / skill.* / world.travel / world.gateTravel / npc.interact / shop.buy|sell / quest.* / player.respawn / player.refresh / world.snapshot；事件含 combat.event / player.died / player.respawned；`session.ready`、`player.updated`、实体与快照携带 `appearance`
          │
          ▼
Node.js 模块化服务
  ├─ HTTP API 与认证
  ├─ 一次性票据服务
  ├─ WebSocket 网关
  ├─ 世界运行时：20 Hz tick、10 Hz 快照、权威边界与真实 tinfo 地形移动
  ├─ 刷点与巡逻运行时：15,621 初始实体、加权单选/LinkMob、6 秒整组重生、512 空间桶、800 兴趣半径裁剪；1,829 `PatrolNode` 节点/229 路径
  ├─ Mob AI：idle/patrol/wander/chase/attack/evade 六态、真实巡逻优先、主动仇恨/追击/攻击、脱战回巢、安全区；权威受击、死亡动作锁与安全点复活
  ├─ 角色入口与建角初始化：CharBaseStatus、资源公式、默认装备/技能/法术书/快捷栏与事务；名册鉴权与角色归属隔离、实时 3D 预览/大厅舞台、`starterVillageId` 按 Realm 推荐/显式覆盖校验、`initial_state_json.origin` 持久化与最后位置恢复
  ├─ 传送网络：三国 CreateLocID 投影、可选 `starterVillageId` 推荐/显式覆盖并拒绝 `worldId`/客户端坐标、`ZoningPoint` 110 行原表归档、17 节点/18 边/36 个有向实体门（17 条 ZoningPoint 双向边 + `499↔410` 组合区映射，`webDerivedEdges=0`；6 原版锚点门/30 门位，`es_portal`/`ge_portal` 静态门与 404 回退）、票券元数据归档但临时放行、135 格 `F`/按钮交互与 `world.gateTravel` 距离/固定目标校验，保留 `world.travel`、1,500 ms 冷却、安全落点与事务换图；三村陈设通过 E46 白名单 API 进入 WebGL 透明批次
  ├─ 玩法引擎：原版 Item/Mob/Skill/阵营/成长字段 + 集中 web-replica-temporary 战斗与成长规则
  ├─ 技能证据分类：`getSkillRuntimeState()` / `GAMEPLAY_RULES.skillRuntime` 覆盖 65 条；23 主动临时映射、13 被动、3 系谱、1 未确认主动、2 系统专用；前后端共用运行时门控，未映射技能禁止默认伤害
  ├─ NPC/商店/任务：真实职责、NPCSay 与 Goods 货架；服务端报价、180 距离与限频；临时价格/三杀任务与 `character_quests` 事务
  ├─ 角色资源层：106 个蒙皮 NIF 模型包、95 个 KF 动画束、158 张 PNG 白名单、骨骼调色板 RGBA32F 与错误观测
  ├─ 装备外观运行时（E40/M9/E41/E43/E44/E46）：248 Item NIF/112 PNG、32 槽 lookcode、22 视觉槽、26 项 primitive 预设、三套颜色表；互斥 primitive 轮廓/装备 PNG 同步与工作台归档已上线；E43 非零颜色索引乘法近似已上线（`web-replica-temporary` / `gpu-multiply-approximation`）；E44 将武器/盾牌真实 NIF 经 `actorModel * boneWeb` 挂到 `Dummy_weapon_l/r`/`Dummy_shield`；E46 已全量归档 TObjects（28 GRS/5,029 条）并用于三村陈设 WebGL；E41 73 条/19 块候选 `runtimeApplied:false`，`weapon_ammo`、非武器 key 槽、逐武器校准、原版精确混合/索引 0/材质组合、装备 TObjects join/NPC 未闭合
  ├─ 七系统资料层：地图/Mob/职业/种族/Skill/Item/成长表与差异审计
  └─ SQLite 持久化（角色位置/世界与 `origin` 故乡、`character_quests`、商店交易与任务奖励事务）
```

当前 `/` 是玩家入口：用户注册或登录后先进入统一角色名册，不展示 17 图出生目录；选中角色调用 `GET /api/characters/:id/stage` 在真实 3D 舞台显示模型、当前装备贴图、持械挂骨与最后下线地形，新建角色用 `POST /api/character-preview` 实时预览并以推荐或显式选择的三国新手村创建。新角色按种族 `Realm` 推荐图本萨/维奥瓦/兰蒂，可显式覆盖三国任一村，但 `worldId` 与客户端坐标被服务端拒绝；实际故乡写入 `initial_state_json.origin`，跨图后保留，重新登录按数据库最后世界和坐标恢复而非回到地图大厅。`/workbench` 只做原版数据抽取、审计与归档，不承担玩家大厅。当前可进入世界为 17 个真实 Gayax Zone（49 个客户端 Zone 元数据中的 17 个活跃区；另有 29 个旧拆分并入现代大区、1 个仅服务端自由市场 Zone 420、2 个客户端占位 Zone 1/107），其中 Zone 199/299/399 承载北海之国·图本萨、辽野之国·维奥瓦、日出之国·兰蒂三个投影新手村。进入世界后使用带真实贴图、骨架蒙皮与 KF 动作的 3D 世界，移动、被主动追击/攻击、攻击敌对 Mob、习得并施放技能、装备/卸下真实 Item、拾取真实掉落、升级、死亡后在当前地图安全出生点复活，并通过 **36 个有向实体门或地图抽屉沿 18 条权威无向边逐站访问全部 17 图**。权威传送依据为 `NewWorld.ZoningPoint` 110 条原始行（17 条双向边/34 条有向记录）与组合区函数闭合的 `499↔410` 子区映射，`webDerivedEdges=0`；旧的 `410↔599`、`199↔131` 已删除，新增 `121↔131`、`199↔299`、`299↔399`、`199↔599`。`199→599` 1 跳需 `[票]赤色沙漠之岛`，`299→599` 为 `299→199→599` 2 跳，`399→599` 为 `399→299→199→599` 3 跳；反向 `599→199` 归档 `[票]荷雷森港口`，两向 `needItemType=2(disappear)` 但当前 Web 临时放行、不强制、不消耗。36 个门位中 6 个与既有 Portal 锚点重合并以 `es_portal` 渲染，其余 30 个以 `ge_portal` 渲染，模型 JSON 404 时回退程序化门并记 `PORTAL_MODEL_NOT_FOUND`；135 格内 `F`/按钮发 `world.gateTravel`，服务端重验距离并固定目标、忽略伪造 `worldId`，保留地图抽屉 `world.travel`。三村陈设沿用 E46 的 14 个真实资产/25 个临时实例 WebGL 渲染；当前门仍为静态模型 + 透明混合，UV/动画控制器、其余门资源、精确碰撞/动态阻挡、`do_event_teleport` 事件链、跨重连冷却持久化以及 29 个旧拆分/非活跃 Zone 的独立可玩性仍待完成。每服每账号 3 角色上限只统计 `initial_state_json IS NOT NULL` 的原版角色；旧占位档案不占额度但显式标注并回退代理模型。大厅 3D 舞台当前只保留真实地形背景（`presentation.worldLayers="terrain-only"`），机位/灯光/现代认证/API 为 `web-replica-temporary`，非原版大厅 UI 1:1；外观/武器与动态颜色运行时保持 E43/E44 的已有边界。

## 已导入真实数据

| 数据 | 数量 | 来源 |
| --- | ---: | --- |
| 可进入 Zone | 17 活跃 / 49 客户端 Zone 档案 | `zone_list/test` × 客户端 `zones.txt` × `ZoneData`；49 个 Zone 分类为 17 活跃 + 29 旧拆分 + 1 服务端自由市场 420 + 2 客户端占位 1/107 |
| 客户端入口与 3D 舞台（E52） | `/` 统一名册 + 建角预览 + 大厅舞台 | `POST /api/character-preview` 返回 `origin`/真实 `appearance`/`stageWorld`；`GET /api/characters/:id/stage` 鉴权归属并返回 `{character,appearance,world}`；复用真实 NIF/KF/装备 PNG/持械挂骨，`presentation.worldLayers="terrain-only"`；舞台机位/灯光/布局/现代认证/API 为 `web-replica-temporary`，非原版大厅 UI 1:1 |
| 原客户端动态入口证据（E52） | 1 个角色 / 1 条入世链 | 专用账号 `gayaxweb01` 实跑登录 → 公告/选服 → 空角色页 → 三页建角 → `aegis` 经 `301→399` 入兰蒂；`CharDev.IChar` `CharID=5`、`UID=318420873`、`race/gender/class/model=1/1/8/0`、`ZoneID/BindZoneId=301/301`、`(28830,21375,312.5)`、6 件初始物品；`gamed`/`zoned000`/`zoned399` 日志与截图互证；`101→199`/`201→299` 与批量投影仍 B-inferred |
| 经典植被与材质色（E53） | 5,649 实例 / 86 模型 / 405 材质色子网格 | 5,456 树 + 193 草；`type7` 3,409 映射 + 79 回退；199/299/399/410/499/599 树草分布闭合；4 条 199 `type0 id=41..44` 未决；统一环境归档 364 资产/727 贴图/7,211 子网格/593,983 顶点/432,642 三角；三区实绘 `106/56/10`、模型单次请求、上下文恢复约 969.8 ms；仅默认经典近场路径，非全图/性能达标 |
| 三国新手村 | 3 | `CreateLocID 1/3/5` 投影至 Zone 199 `(1038,13035.6015625)`、299 `(18611.5,8133.400390625)`、399 `(3830,1375)`；CHM 明示图本萨/维奥瓦/兰蒂，三村均为 A 级证据；E52 建角合同为 `starterVillageId` 可选、按种族 `Realm` 推荐并允许显式覆盖，拒绝 `worldId`/客户端坐标并写 `initial_state_json.origin` |
| ZoningPoint 原表归档 | 110 行 / 17 条双向边 / 34 有向记录 | 原始 `NewWorld.ZoningPoint.{frm,MYD,MYI}` 63 B/行、17 字段；归档 `imports/gayax-zoning-points.json`（236,956 B / SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc`）与 provenance/manifest/导入脚本；`410` 在直接子图孤立，由组合区 `499↔410` 函数证据闭合 |
| 可玩传送网络 | 17 节点 / 18 边 / 36 门 | 17 条 `server-zoning-point` + 1 条 `server-combined-zone-split-mapping`（499↔410），`webDerivedEdges=0`；删除 410↔599、199↔131；新增 121↔131、199↔299、299↔399、199↔599；199↔599 双向票券条件归档但 Web 临时放行、不强制、不消耗 |
| 可玩覆盖、Portal 锚点与实体门 | 17 活跃 Zone；6 / 17 原版 Portal 节点；36 个有向实体门 | 6 个锚点门（`199↔120/299↔220/399↔320`）使用 `es_portal`，30 个门位使用 `ge_portal`，模型 JSON 404 时回退程序化门；135 格 `world.gateTravel` 与地图抽屉 `world.travel` 保留；当前门为静态模型 + 透明混合，29 个旧拆分/非活跃 Zone 未独立运行，门 UV/动画/碰撞/事件链待完成 |
| 可玩临时规则表 | `GAMEPLAY_RULES` | 原版字段清单 + 临时命中/伤害/掉落/击杀经验/技能效果/升级回复规则，由 `/api/gameplay/rules` 公开 |
| PatrolNode 巡逻档案 | 1,829 节点 / 229 路径 / 20 Zone | 原始 VMDK/ext3 的 `PatrolNode.{frm,MYD,MYI}`；三文件 SHA-256 校验，归档 `imports/gayax-patrol-nodes.json`（340,605 B，SHA-256 `5d169385...117efc`） |
| 巡逻刷点引用 | 190 个刷点 / 184 个唯一路径键 / 0 未命中 | `SpawnGroup.patrolPathId` × PatrolNode 交叉核验；另 45 条旧路径未被当前刷点引用 |
| Mob AI 运行时 | 6 态 / 真实巡逻优先 | `src/mob-ai.js`、`src/mob-runtime.js`、`src/realtime.js`；安全区、半径、速度、脱战、死亡/保护时长标 `web-replica-temporary` |
| NPC/商店/任务临时规则 | `NPC_GAMEPLAY_RULES` | 180 交互距离、12 次/秒限频、单次买 1–10、原价买入、`max(1, floor(Item.cost×0.25))` 卖出与 `sandbox-frontier-trial` 三杀任务；全部标记 `web-replica-temporary` |
| Item 定义 | 11,761 | MySQL `Item` |
| Mob 定义 | 4,350 | MySQL `Mob` |
| NPCSay 定义 / 源文本 | 21 / 269（正概率槽位 99 / 100） | MySQL `NPCSay`、`string_npcsay.txt`；唯一缺失 `1005101` 无 Mob 引用，仅展示原文不模拟随机触发 |
| NPC 职责实体 | 541（11 个多职责） | `SpawnGroup`/`NPCSpawn`/`Mob` 原始职责字段；`QuesterID 1–10` 共 10 个且全在 Zone 199 |
| Skill 定义 / 名称 | 65 / 594 | MySQL `Skill`、`string_skill.txt` |
| 技能运行时证据分类 | 65 条全归档；可学习 40 = 23 主动 + 13 被动 + 3 系谱 + 1 未确认 | `getSkillRuntimeState()` / `GAMEPLAY_RULES.skillRuntime`；42 个原表开放记录中 79/80 为系统专用；23 个显式主动继续标 `web-replica-temporary`，被动属性公式/系谱独立关系/技能 62 效果仍未恢复；无默认伤害回退 |
| 八职业 / 八种族资料 | 各 8 | `strdef.txt`、`lookcode.txt`、Mob/Skill 枚举 |
| 真实建角初始化 | 64 组种族×职业资源、43 个默认物品目录、156 阵营行、36 Spell 行 | `CharBaseStatus/FactionGroup/Spell/Item`、成长文本、恢复的 `zoned` 建角常量 |
| 原客户端角色/怪物源资源 | 106 NIF / 156 PNG / 163 DDS | `Resource/Character/{player_mq,player_hq,mob,*_png,*_dds}.grs` |
| 可服务模型与贴图 | 106 模型包（22 玩家 HQ/MQ + 84 怪物）/ 158 PNG | 95 角色与怪物；202 LOD、1,213 primitive、255,127 顶点、273,947 三角形；`m1100` 空模型，基础纹理缺失 0 |
| 骨架动画与蒙皮归档 | 95 动画束 / 2,176 KF / 90,056 轨道 / 174,688 数据块 | 原客户端 95 个 FPS/KF 包；590 个动作入口（`idle 94 / move 90 / walk 89 / attack 90 / cast 43 / hit 90 / death 94`）；106 个蒙皮模型含 1,191 蒙皮 primitive、22 刚性挂件、253,918 蒙皮顶点与 135 个截断归一化顶点 |
| Item 外观字段与装备槽 | 11,761 Item / 9,168 带装备槽 / 73 条 lookcode | MySQL `Item`、`ItemBase + 0x04`/`+0x44` 逆向与 `lookcode.txt`；外观字段已用于属性、槽位校验与 Web 装备外观派生 |
| 装备外观资源与换装运行时（E40/M9/E43/E44/E46） | 248 NIF / 112 PNG / 112 张中 4 张 DDS 派生；32 线格式槽 / 22 视觉槽 / 26 预设 / 3 武器组 / 3 色表 | `item.grs` 325 NIF 与 `textures_png/dds.grs` 闭包：243 可解析、5 原样保留（`135/189/294/305/307`）、缺 `121/126`；`src/appearance.js`/`character-appearance.js`/`appearance-mesh.js`/`appearance-assets.js`/`realtime.js`/`world-renderer.js` 已接入 32 槽同步、互斥 primitive 轮廓、真实装备 PNG、E43 非零颜色索引乘法近似与 E44 武器/盾牌 NIF 骨架挂接；E46 另将 TObjects 28 GRS/5,029 条全量归档并把 14 个陈设资产/25 个临时实例绘入三村；`m9-appearance-probe` 75/75、武器/盾牌探针 10/10、工作台 6/6（**5 条接入/6 项未决**）；**部分换装已上线，`weapon_ammo`/非武器 key 槽/逐武器校准/精确颜色混合/装备 TObjects join 未决** |
| 动态染色运行时与像素证据（E43/E44） | E44 重跑 7/7；索引 4 → 实例索引 5；54,400 像素中 32,261 变化（59.3033%） | `src/appearance.js`/`public/world-renderer.js`/`m9-dynamic-color-probe`；Zone 499 `(12500, 9500)`、物品 1214 `赤炎披风`、槽 `surcoat`；`#ff9399` → `#6868d3`；粉红 31,822、蓝紫 23,876、同位转色 23,664、平均差 29.306317401960783、最大差 221；两态含默认挂接 `attachmentActors=1`/`attachmentMeshes=2`；规则来源 `web-replica-temporary`、混合 `gpu-multiply-approximation`；原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍为 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED` |
| 武器/盾牌 NIF 骨架挂接（E44） | 武器探针 10/10；3 个几何样本；11 个透明武器网格 | `weapon_L → Dummy_weapon_l`（shield 时 `Dummy_shield`）、`weapon_R/2hand/range → Dummy_weapon_r`，动画后 `pose.worldMatrices` 的 `actorModel * boneWeb`；`0116` 短剑 40 顶点/70 三角、`0247` 手杖 42/56、`0249` 盾牌 122/72；`Dummy_weapon_l/r` scale 1.4、`Dummy_shield` 1.0 不重复乘；持械 `attachmentActors=1`/`attachmentMeshes=2`、250×160 变化 7,110 像素、卸下归零；规则来源 `web-replica-temporary` / `B-inferred`；`weapon_ammo`、非武器 key 槽、逐武器校准仍待闭合 |
| 基础预设归档（E41） | 73 条 / 19 块（8 职业块 36 条 + 11 种族性别块 37 条） | `lookcode-presets.js` 与确定性 JSON/清单；职业块 `7/5/7/5/6/6/0/0`，种族性别块为 6 个性别块 `8/8/6` 共 22 条 + 5 个 B 中性块 `2/2/4/3/4` 共 15 条；`race-gender-base + class-overlay` 为 B-推断，`runtimeApplied:false`（零值槽语义未闭合），当前基础组仍为 `web-replica-temporary` |
| 独立装备与陈设资源边界（E40/E46） | TObjects 28 GRS / 5,029 条（757 NIF / 1,911 PNG / 2,160 DDS / 139 SPT / 14 TXT / 48 GOB）；14 个陈设资产 / 35 PNG / 89 子网格 | `TObjects/{objects,objects_png,objects_dds}.grs` 为独立资源链，与 `item.grs`/`textures_*.grs` 不可混用；E46 已全量归档 TObjects 并导出三村陈设资产真实绘入 WebGL（实际 8/7/7 模型、25 个临时实例，`village-props` 11/11）；装备 `look_model/look_texture → TObjects` join、`ObjectSpawn`/`.tob → TObjects` join 与原地版布局/碰撞仍未闭合 |
| 可进入 Zone 刷怪组 | 16,629 | MySQL `SpawnGroup` |
| 怪点→Mob 关联 | 56,549 | MySQL `NPCSpawn` |
| 初始活动刷点实体 | 15,621（541 带职能 / 15,080 未标） | 15,308 普通组累计权重单选 + 98 LinkMob 组/313 成员；初始 6 秒检查生成 |
| 传送点 | 42 | MySQL `Portal` |
| ZoneData | 55 | MySQL `ZoneData` |
| 物件刷点 | 2,378 | MySQL `ObjectSpawn` |
| 商店商品 | 2,783 行 / 119 MerchantID | MySQL `Goods`；Merchant 21 共 24 项并含 `Item #1247 口袋`，由 22 个可玩区实体持有；`Merchant` 数据行缺失 |
| 任务持久化 | `character_quests` | `(character_id, quest_id)` 主键、`progress_json`、`active/ready/rewarded` 状态与 `(character_id, status)` 索引 |
| HP/MP/SP 成长表 | 各 200 行 | 原服务端文本 |
| 经验指引 | 200（1–100 有值，101–200 为 null） | `exp_guideline.txt` |
| CharDev SQL 定义 | level_def 100 / warlevel_def 201 / skill_def 1001；CharDev.sql 47 表/0 INSERT | `mysql/CharDev/*.sql` |
| 完整真实地形区域 | 13 | `zoned/{height,tinfo}*.raw` |
| 高度采样 | 24,442,765 | 13 区小端 `uint16`，`(raw-10000)/20` |
| 静态禁止格 | 14,713,287 | 13 区 `tinfo & 0x80` |
| 客户端地形/grass 输入块 | 797 | Zone 100 的 400 个 `h/w/t/lay`；Zone 410 的 300 个 `h/t/lay` 与 97 个 `grass`；显式资源层解码 |
| 客户端高度顶点 | 821,762 | Zone 100、410 各 410,881 个；每区 11,619 个共享顶点接缝全一致 |
| Zone 410 高度对齐 | 404,694 / 410,881 精确相等 | 平均绝对差 1.7979999、最大差 390；客户端/服务端统一 20 倍坐标尺度 |
| Zone 410 `t bit7` 对照 | 393,216 格 | 覆盖全部 102,286 个服务端禁格但多覆盖 290,930 格；不代替服务端碰撞 |
| 客户端 grass 记录 | 245,452 | Zone 101 的 36,323 条与 Zone 410 的 209,129 条，按已确认条件与 78.125 网格换算 |
| grass 图集 profile | 4 | 原 `texturegrass_png.grs`，均为 256×512，每图 19–20 个真实像素区域 |
| 客户端 f 区块 | 43 | Zone 403 实际存在的 65×65 辅助表面块，保留缺失位置与回退规则 |
| 客户端 `.tob` 物件记录 | 39 文件 / 14,455 条 | `info.grs` 两层解码；10/17 可玩 Zone（1,213 条）；type 0–7 字段恢复，type 10/100 原样保留 |
| Zone 410 原始底图 | 1 PNG + 1 DDS | `base410.png` 1024×1024 RGB；`base410.dds` 1024×1024 DXT1/11 mips；仅原始展示、未叠点 |

构建产物：`gayax-web/imports/gayax-content.json`，schema v6，31,018,491 字节，SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`；对应 `gayax-content.manifest.json` 为 10,206 字节，SHA-256 `8c6f6149331dc1dfe8c37bfc80973d7586e1e5ad789ac5aa26b5389d72368550`。地形产物 `gayax-terrain.json` 为 231,287 字节，SHA-256 `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd`。地图产物 `gayax-client-map.json` 为 63,160 字节，SHA-256 `08f41f5718e4088ed7b7850ad8363eb00d15ab05fc3dbf3fffa441d71f38b789`。建角归档 `gayax-character-init.json` 为 1,292,677 字节，SHA-256 `702f6909a28dea2b3b3d0f4a3e435ac45364a3551a9a9128394b407e45254fcb`。角色资源归档 `gayax-character-assets.json` 为 642,556 字节，SHA-256 `3cbc0c7bfabdb26357beda025554bd390b3e3eede7a273fafd54aa835de29db6`。动画归档 `gayax-character-animations.manifest.json` 为 1,137,070 字节，SHA-256 `20c42f2c6f0daa39da69d82d2a44b3fc93a6a48d8244a3fb9d15ca6939af1365`；95 个动画 JSON 共 41,464,082 字节。装备外观归档 `gayax-appearance-assets.json` 为 344,629 字节，SHA-256 `6a779e4c59782879a59186a70e2fc189858da3a6faf53b06bf7d963aea9d436b`；清单 285,676 字节，`fa63d9589f7d2aa4a6abb0ddc363499e25a90eae9f8d4b4cd3c911cd58d5124c`；`gayax-lookcode-presets.json` 为 51,529 字节，`c0f261a5e6abdd277a40e4c6c828217de5ed7c85cd15e9cca5fea04c0444129a`；其清单 458 字节，`5431cfada641f7a257cefa83c089540c034bd9d6167144793b9422aa419a797d`。

E44 重跑产物：`m9-dynamic-color-probe.mjs` 18,218 B，SHA-256 `54e04b4f9f76ba729976647555c09e4f40a11cc4419141801c8fe59acbb2f969`；`m9-dynamic-color-probe-report.json` 10,448 B，`189cb380f1643218726fe3cce188c0a20d98774336cb0cf8a53a83556e40c688`；`.md` 940 B，`073650acd03f2a9c4f07470af1580c3fe5201b340c6bba47f1ed2f7e453eb6ec`；`m9-dynamic-color-pink.png` 900,510 B，`abb2383efbb6aef83be0e514833619af281c099e49fd4124b233dfb72fc2e3d2`；`m9-dynamic-color-blue.png` 884,164 B，`5b20d4ba8a4327c506da451696c0912d8c74f8206c3345515d4c11f67084dbfd`。工作台外观报告经 E44 重跑为 `workbench-appearance-report.json` 15,997 B，`d51f9ff229de7fba537d4ae066a6ee3098b3b2a1ed1747a75518ae3c15d7887b`；`.md` 1,043 B，`9cb87c3875e187cd9685b1c51edd428453f096df0af7c708f649a59f0270f715`；截图 `workbench-appearance-desktop.png` 970,301 B / `4c2256f511f323b1344b444bd15ade4e2edf16e86cb9d542020f3ded32c7b8c6`、`workbench-appearance-index-desktop.png` 573,742 B / `f6822b891ff1f556f4e78dac9a385915ab56b15984f53dfd7f745c50d1e6b14e`、`workbench-appearance-mobile.png` 1,039,706 B / `74783cee7bde35ed2a0db8049a01fb68b6a7efb44e3c7629197164a7c48368e3`。E43 当轮动态报告 8,186 B / `774a913a...a78dfd94` 与工作台 15,377 B / `3f35ba0f...3e063881d` 仅保留为历史身份，已被 E44 重跑覆盖。

E44 武器挂接与三村历史产物：`m9-weapon-attachment-probe.mjs` 19,657 B / `7fd1d97b51e24dca7adb2a19a1d0a94f03a486c138a51f99ee722a455ef13439`；`m9-weapon-attachment-probe-report.json` 13,954 B / `014ef9357c48844712d7c147b890e6443ab525973fde194f3b6d9cac8513928e`；`.md` 991 B / `53b1bc0bf97bbfe48d00e19fb57624a420024c173678df1fc727b988ab7ee9f4`；`m9-weapon-equipped.png` 882,545 B / `efaff1015eeb58bad073ec7104cbce8b1f8768c0bdfd762f7f2a5093f5f637fc`；`m9-weapon-unequipped.png` 894,046 B / `0f7c784f3469fe3564426b8c06a4a550457d8af22f24db2b3343a4146f4ad520`；E44 当轮 `tri-village-report.json` 38,240 B / `863f2fd3c67e8cd2e4207f11f0ac314bca4a2334d88c0be3519040afe8ef06c2`，`.md` 1,302 B / `bec024cbf13598307837c72bf7d90e414414da855ea90f2211d65bdcb3a2e5a6`，仅作历史身份。`scripts/import-gayax-appearance-assets.js` 增加 `outputProjectRoot`，`test/appearance-assets.test.js` 改临时目录隔离，导入 4/4、API/武器/外观 13/13 通过。

E48 当轮历史 Chromium 报告身份（8 份合计 **83/83**；正常链路错误为 0，注入 404 降级无产品异常）：`portal-gates-report.json` 493,996 B / `77ed2be0bc930e24d7fe2340a5a9cb8e69182ebe9a52910de6ca889c91d826a6`（7/7），`.md` 614 B / `fcc184f7f988d875be9ffb163b5bf24a8b916632405cefcbde7a40095e3bf7fc`；`portal-models-report.json` 11,856 B / `9d47731d29037c2dea7ffc3ff01c306345b62f771486309c6fb07501abb4153a`（9/9），`.md` 979 B / `03405dd19841be1ff49884f1d7a1f152cec3f01b29594f9baa376d053984a6ab`；`tri-village-report.json` 86,908 B / `25610a6f518a21c554f9fddfeed1b7ebc631d6dccd150d1521b79580fc3487ed`（7/7，三村 `76/76+44`、`58/58+63`、`77/77+57`），`.md` 1,362 B / `54323b32f52b8ff99262494fb787284b6ff831c410cacd069f5710b147f34882`；`village-props-report.json` 117,143 B / `c984a1e6694db1583863c175614aca741527d65ef7904fbf2dd0606a933a99a1`（11/11，1,307 ms 上下文恢复、差分 44.53%/33.13%），`.md` 2,041 B / `a8f19a960485a2127c6a4a4631ed3c65ec7ff691ba0f61ff87229800d877f3b2`；`skill-effects-report.json` 18,934 B / `30add6a94b50d401e870e9f22fb3fd8d2d3314fb8e81b58b55bba0f228a7cbec`（12/12），`.md` 1,064 B / `d67d271930045fc85e10687ebaf7294d4dfc2e1f3db5a5914a639b2eb83d60cb`；`workbench-npc-archive-report.json` 130,651 B / `293205da495da1383d5784a2a6dda542d30d5ce4be88bb3c908845467709a7fa`（12/12），`.md` 1,943 B / `9ef40c5e1a2d353e7529af89acce2ba04fa6b1450d9bffbc70b5881421dfc72d`；`main-port-fixed-report.json` 76,015 B / `1e8be0fc07d5a8eb66c3e28df96ff1d869e48aab40adbc682486eb3bdbe96130`（9/9）；`m5-full-loop-report.json` 457,580 B / `60a8c21d23b54dc6a477badf6f531712574f90c6a63dda1f77d27a3fa4dd277e`（16/16），`.md` 2,138 B / `271accaef66e12e0b53c5af1abd2a421cc69eb58af02561387c101649de8750e`。TObjects 原始归档仍为 `gayax-tobjects.json` 4,380,850 B / `f7b6f3cd0d019fc69ddae9dce384cf9c586544f148bc77084286361a06f5560a`、清单 9,683 B / `d92cc437ad9b4f0230b90b33fe3a9393a0c2d2d3075e3964a1e470d0af8b8813`、陈设清单 61,524 B / `e1206d3ce81e9fcb6b47cb56185ebf31f5f2a49f3bfef61d36dc5280b318e2ba`。E45 当轮 8/8/5/5、第十一轮 `tri-village` 86,229 B/`24d1af70...735f069`、`village-props` 117,121 B/`44339ab1...1a257a5e`、`workbench-npc-archive` 9/9 与技能分类轮旧哈希仅作历史。

E49 并行复跑当前身份（仅覆盖已确认四份 + M7，不宣称 E48 的 8 份全部复跑）：`tri-village-report.json` 86,246 B / `61bbefc51d480d1e784aa886761c07dafed1a5014b6c4adb0e623fe7d07c0e03`（7/7，Zone 199 `77/77+44`、Zone 299 `59/59+62`、Zone 399 `77/77+57`），`.md` 1,362 B / `1a3f9c4e7dce987baed88e8386a993fc82ab50fdc9d7d23742d977ea7df1579b`；`portal-gates-report.json` 497,201 B / `dad5cc42648d48da7d8ff3cd2a38e7a8b6bfca162097a0d7e6378f01ada4ad83`（7/7），`.md` 614 B / `f0c5c9aff1c974d4cbdaf40a65988d8aa5eccac48108057136d3feb830f8ae6f`；`main-port-fixed-report.json` 76,061 B / `17f5fbee8424c205b9a48ee8457e2a5d83c58b12c7719e1048c5bd8f8dc54ed1`（9/9，未核验到对应 MD）；`m5-full-loop-report.json` 457,601 B / `83b1a8ccc554a3913ef4684397b186741ed9a17adaebcd23ddf3bf0cd916613a`（16/16），`.md` 2,257 B / `1105749f7c8eb814a24f8d39473c5ed532672dcab141f175bcbcb483628b7ff0`；`m7-mob-ai-report.json` 89,167 B / `921a480b1e11716e9fb31a58ea733211e3012e7cfdfbc547d6e113d243ca2925`（9/9），`.md` 981 B / `a7150fa5a341f5838d64eb99058427bd2478377eafab8dde408eb9e5b25c1fae`。E49 M5 为角色巡境 507，目标 `mob:1990339` 红尾蜘蛛（警戒 110、站位净空 160.8、路线净空 128.5、绕行 709.9）；5/5 击杀，+36 XP / +80 金 / 腐烂头装饰带 / Lv.3，技能点 `3→2`，双手攻击消耗 7 MP，护甲 `16→17`；`error=null`、`productIssues=[]`、`serverErrors=[]`、浏览器错误 0；测试脚本使用真实 MET 警戒半径评分与 A* 绕行，仅作测试隔离策略，不改游戏 AI。`portal-models` 9/9、`village-props` 11/11、`skill-effects` 12/12、`workbench-npc-archive` 12/12 仍按 E48 基线处理。

## 当前验证

代码目录：`C:\Users\hyc\Documents\gayax\gayax-web`

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
npm install
npm run import:client
npm run import:content
npm run import:character-init
npm run import:character-assets
npm run import:character-animations
npm run import:appearance-assets
npm run import:lookcode-presets
npm run import:terrain
npm run import:client-terrain
npm run import:client-map
npm run import:patrol-nodes
npm test
npm start
```

E52 验证：服务端定向 **16/16**、扩展后端 **29/29**、`test/character-stage.test.js` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**；后端流程测试覆盖注册/登录、名册、三国推荐与显式覆盖、`origin` 保留、非法 `worldId`/坐标/村庄拒绝、跨图后重登恢复最后世界与坐标。最终全量 Node（`node --test --test-reporter=spec --test-concurrency=2`，`duration_ms=155236.3944`）为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 期望 `1909 B` 而外部 VMDK 描述符已有 `1887 B` 漂移；本轮未主动修改 VMDK。早先默认高并发全量曾出现一次 `gameplay teleport` 超时，单独复跑 4/4 通过，最终并发 2 全量中该项通过。最终 `client-entry-flow` Chromium 报告 **14/14 通过**（脚本 mtime `2026-12-16 14:31:00`，报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`；四张截图 `client-entry-lobby.png` 1,156,849 B / `48833FCC...D3025D97`、`client-entry-lobby-character.png` 1,256,839 B / `105F984F...E99ACFDD`、`client-entry-world.png` 1,751,281 B / `D97F0367...9B87AC9F`、`client-entry-restored-world.png` 1,781,249 B / `3DDAF1DD...E4942D6B`）；新增 `createdCharacterResetsManualStarterAndRefreshesPreview`、`duplicateEntryClickOpensOnlyOneTicket`，保留 `femaleMageLegUnderlayAndOutfitOverlayRemainVisible`，预览/大厅腿部肤色为 `1343/2829`、`1407/4221`，背景 `0`，浏览器/页面/请求/HTTP≥400 错误均 0。

E52 全量基线为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**（唯一失败为外部 VMDK 描述符漂移）；E51 **61 个测试文件、327/327 通过、0 失败、0 跳过**为前一完整基线；E49 的 **51 文件 274/274**、E48 的 49 文件 254/254、E44 的 42 文件 220/220、技能分类轮 48 文件 248/248 与第十一轮 48 文件 249/249 均作历史。E49 仍保留的专项测试覆盖精确规则/缺陷夹具、MET 范围缩放、10 点初始仇恨、LinkMob 求援、60 tick 衰减与清理；E48 覆盖 `ZoningPoint` 原表提取、110 行/17 条双向边/34 有向记录、组合区 `499↔410`、17 节点/18 边/36 门与 6 锚点/30 门位、36 门全遍历、三村到 599 的 1/2/3 跳路线、票券元数据、49 Zone 的 17/29/1/2 分层与工作台 API。测试仍覆盖 135 格距离与伪造 `worldId` 校验、邻接/冷却/安全落点/多跳传送与重连、静态门模型与 404 回退、TObjects 陈设 API/WebGL 降级、装备/技能/战斗/成长/NPC/商店/任务、PatrolNode/Mob AI/死亡复活、蒙皮/KF、装备外观与动态颜色、武器骨架挂接及两层 GRS、MySQL、地形、NIF/贴图等既有能力；E52 新增角色 3D 预览/舞台鉴权与下载、推荐/覆盖、`origin` 与位置恢复测试。

2026-12-16 技能运行时证据分类（历史阶段）：`getSkillRuntimeState()` 与 `GAMEPLAY_RULES.skillRuntime` 归档 65 条 Skill：42 条原表开放记录为 23 主动 + 13 被动 + 3 系谱 + 1 未确认 62 + 2 系统专用 79/80，玩家可学习 40 个；主动映射仍标 `web-replica-temporary`，被动不应用属性，未映射技能返回 `SKILL_EFFECT_UNRESOLVED`。技能分类轮历史全量 48 文件 248/248、第十一轮 48 文件 249/249、E48 当轮 49 文件 254/254、E49 51 文件 274/274；E51 61 文件 327/327 为前一完整基线，E52 最终全量为 339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped（唯一失败为外部 VMDK 漂移）。

浏览器临时库专项冒烟中：Zone 120 的 78 个实体全真实（`p0001:58 / p0002:16 / p0014:2 / p0019:2`，12 纹理），Zone 410 玩家真实（1/0，3 纹理），Zone 299 包含 10 个 `m1001`、总计 121 个实体全真实（31 纹理、50 次资源请求 200），均无控制台错误或失败请求。截图见 `character-zone120-front.png`、`character-zone410-terrain.png`、`character-zone299-m1001-closeup-crop.png`。

主线 `3000` E49 复跑（`output/playwright/main-port-fixed-report.json`，76,061 B / `17f5fbee8424c205b9a48ee8457e2a5d83c58b12c7719e1048c5bd8f8dc54ed1`）**9/9 断言通过**；未核验到对应 MD，当前知识库不把旧场景计数冒充 E49 实测。E48 当轮报告为 76,015 B / `1e8be0fc...bdbe96130`，其 `星辉旅者` Zone 120 `76/76+32`（`p0008=1`、`fallback=0`）、移动端 `72/72+32`、Zone 299 `118/118+72` 且 `m1001=10`、工作台 95 行索引与 4 张 256×256 贴图、旧档案显式回退等读数均仅作历史基线；更早 `78/78`、`123/123`/`124/124` 亦仅作动态刷点历史。截图见 `main-port-fixed-demo-star.png`、`main-port-fixed-workbench-assets.png`、`main-port-fixed-mob-m1001.png`、`main-port-fixed-mobile-star.png`、`main-port-fixed-mobile-workbench-assets.png`（截图沿用当前输出目录，不据此推定 E49 场景像素差异）。

现行 18 边/36 门 M5 E49 全流程（`m5-full-loop-report.json` 457,601 B / `83b1a8ccc554a3913ef4684397b186741ed9a17adaebcd23ddf3bf0cd916613a`，`.md` 2,257 B / `1105749f7c8eb814a24f8d39473c5ed532672dcab141f175bcbcb483628b7ff0`）**16/16 断言通过、0 产品问题**：角色巡境 507，目标 `mob:1990339` 红尾蜘蛛（警戒 110、站位净空 160.8、路线净空 128.5、绕行 709.9），5/5 击杀，+36 XP / +80 金 / 腐烂头装饰带 / Lv.3；技能点 `3→2`，双手攻击消耗 7 MP；护甲 `16→17`；`error=null`、`productIssues=[]`、`serverErrors=[]`、浏览器错误 0。M5 脚本使用真实 MET 警戒半径评分与 A* 绕行，仅作测试隔离策略，不改游戏 AI。E48 当轮旧身份 457,580 B / `60a8c21d...fa4dd277e` 与绿纹蛇/12 经验/Lv.2/技能点 `2→1`/护甲 `17→16→17` 等流程读数仅作历史；第十三/十六轮旧拓扑读数亦仅作历史。

M6 正式 Chromium 验收（`output/playwright/m6-npc-shop-quest-report.json` / `.md`）**11/11 断言通过、0 产品问题**：桌面 1440×900 选择三国新手村并以图本萨进入 Zone 199，报告当次初始场景 76/76 真实模型/14 纹理；打开伊昆（#50099）弹层看到两条原版台词、任务与 24 项 Goods 货架；接取临时任务后击杀 3 只真实“徘徊之人形”，前两次各 5 次攻击/5 次命中，第三次 6 次攻击/5 次命中（含 1 次落空），进度依次 `1/3 active → 2/3 active → 3/3 ready`；交付获 +120 金/+80 经验，购买 2 件“口袋”扣 140 金，卖出 1 件 +17 金并显示 `+17 金`，任务抽屉与重连后 `rewarded`/金币/背包均一致。390×844 移动端为 71/71 真实模型/15 纹理、`fallback=0`（实体数动态浮动），NPC 弹层可滚动到底、任务抽屉无横向溢出；桌面/移动端控制台、页面、请求失败、HTTP ≥400 与服务端错误均为 0。工作台 NPC/巡逻/49 Zone 归档从 M6 的 7/7、M7 的 8/8、第十一轮的 9/9 扩展为现行 **12/12**（`output/playwright/workbench-npc-archive-report.json` 130,651 B / `293205da...6709a7fa`），并同时验证 49 Zone 分层、17/18/36、票券与响应式。

三国新手村逐村 E49 Chromium 复跑（`output/playwright/tri-village-report.json`，86,246 B / `61bbefc51d480d1e784aa886761c07dafed1a5014b6c4adb0e623fe7d07c0e03`；`.md` 1,362 B / `1a3f9c4e7dce987baed88e8386a993fc82ab50fdc9d7d23742d977ea7df1579b`）**7/7**：Zone 199 `77/77+44`、Zone 299 `59/59+62`、Zone 399 `77/77+57`；邻接与到 599 的 1/2/3 跳及票券提示通过。E48 当轮报告 86,908 B / `25610a6f...0fc3487ed` 的 `76/76+44`、`58/58+63`、`77/77+57` 与出生偏差/邻接展示仅作历史；第十一轮 86,229 B / `24d1af70...735f069` 等旧读数亦仅作历史。

E49 Mob AI 兼容接入后的 M7 正式 Chromium（`output/playwright/m7-mob-ai-report.json`，89,167 B / `921a480b...3ca2925`；`.md` 981 B / `a7150fa5...25c1fae`）**9/9 断言通过**：运行时独立巡检实体 `SpawnGroup #1992867`（`mobId=10147`）加载 Zone 199 路径 `1992867` 的 4 个节点；另由真实敌对 Mob `#10565`“徘徊之人形”主动攻击并追击，命中 6 点伤害（测试角色 HP 从 16 降至 10）后以 4 点伤害击杀；死亡遮罩、输入锁与 3 秒当前地图安全点复活生效，复活后 HP `218/218`、坐标回安全出生点，仇恨清空且 Mob 状态回到 `wander`。该专项固定怪物随机流为 0.5、将测试角色 HP 调为 16 缩时，规则明确标 `web-replica-temporary`；巡逻证据实体与战斗目标实体已分别记录。桌面/网络/服务端错误均为 0，截图见 `m7-player-hit.png`、`m7-mob-chase.png`、`m7-player-death.png`、`m7-player-respawn.png`。`/workbench` Chromium **8/8**：同步展示 `PatrolNode` 的 1,829 节点/229 路径/190 匹配刷点、17 区统计与 Mob AI 完成/剩余边界，并移除旧“主动 AI 未恢复”文案。

M8 骨架蒙皮与 KF 动画正式 Chromium（`output/playwright/m8-animation-report.json` / `.md`）**9/9 断言通过**：最终场景 86/86 真实模型、86 个动画实体、`fallback=0`、`animationErrors={}`，待机、移动、普攻、施法、受击、死亡均被真实 WebSocket 事件与运行时动作采样命中；隐藏真实角色绘制后中心 720×500 区域 261,373/360,000 像素变化（72.6%），跳过 1,830 次角色 `drawElements`。已定位并修复 `updateActorPaletteTexture()` 误把整个 `pose` 传给 `computePrimitivePalette()`、空 `catch` 吞错后上传全零 RGBA32F 调色板导致顶点塌缩的根因。工作台 M8（`workbench-m8-report.json` / `.md`）**6/6 断言通过**：桌面/移动端展示 95 动画束、KF/轨道/数据块、蒙皮统计与 4 张真实贴图；三国出生点下拉框按 `CreateLocID 1/3/5` 排序，实际通过 UI 在兰蒂创建角色并显示坐标 `(3830,1375)`，无溢出或网络错误。E52 已将同一真实 NIF 蒙皮/KF 待机/装备贴图/持械管线复用到 `/` 建角预览与大厅舞台；该轮修复 `world-renderer` 的 base skin underlay + appearance overlay，使女性法师腿部肤色在预览/大厅可见（预览 `1343/2829`、大厅 `1407/4221`、背景 `0`）。怪物 `defeated` 后客户端额外滞留 2,200 ms 用于展示死亡姿态，明确标 `web-replica-temporary`。

M9 装备外观正式 Chromium（`output/playwright/m9-appearance-probe-report.json`，`status: passed`）：`星辉旅者` 场景 75/75 真实模型、`fallback=0`、75 个动画实体、`animationErrors={}`；依次卸下胸甲/腿甲/鞋后 150×340 区域变化 5,730 像素，动画控制组 3,329 像素，橙色护甲像素 `1,387 → 62 → 1,397`；复装恢复且 `/api/appearance-assets/textures/0014.png` 返回 200，控制台/页面/网络错误均为 0。证据截图 `m9-appearance-equipped.png`、`m9-appearance-unequipped.png`、`m9-appearance-restored.png`。

工作台 E40/M9/E44 装备外观归档（`output/playwright/workbench-appearance-report.json` / `.md`）**6/6 断言通过**：桌面 1440×900 与移动端 390×844 展示 248 NIF/112 PNG、243 可解析/5 原样保留、4 张 DDS 派生、缺失 `121/126`、32→22 槽、26 项预设、3 组主动武器、3 套颜色表、73 条/19 块与 `runtimeApplied=false`、**5 条已接入链路**、6 项 `unresolved`、4 张真实贴图预览（`0004.png`/`0037.png`/`0105.png`/`0136.png`）、4 个 NIF 样本（`0108/0116/0130/0138`）与 **360 行**索引；无横向溢出、浏览器或服务端错误。E44 重跑报告 15,997 B / `d51f9ff2...15d7887b`。截图 `workbench-appearance-desktop.png`、`workbench-appearance-index-desktop.png`、`workbench-appearance-mobile.png`。工作台 M8 6/6 保持通过；NPC/巡逻/49 Zone 归档已扩展并复验为 **12/12**。

E43/E44 GPU 乘法动态染色 Chromium（`output/playwright/m9-dynamic-color-probe-report.json` / `.md`，`status: passed`）E44 重跑 **7/7 断言通过**：独立 `:memory:` SQLite、Zone 499、安全点 `(12500, 9500)`、物品 `1214 赤炎披风`、槽 `surcoat`；默认索引 4 为 `#ff9399`，实例颜色 5 为 `#6868d3`。两态均 `total=3`、`real=3`、`fallback=0`、`animated=3`、`dynamicColorActors=1`、`dynamicColorGroups=1`，并因默认装备挂接均含 `attachmentActors=1`/`attachmentMeshes=2`；160×340 裁剪区共 54,400 像素，最新粉红 **31,822**、蓝紫 **23,876**、同位转色 **23,664**、变化 **32,261（59.3033%）**、平均绝对通道差 **29.306317401960783**、最大通道差 **221**；`0004.png` 与 `0088.png` 均 200，错误均为 0。截图 `m9-dynamic-color-pink.png`、`m9-dynamic-color-blue.png`。E43 当轮 31,751/24,051/23,869/30,887 与旧报告哈希仅作历史记录。该链路明确为 `web-replica-temporary` / `gpu-multiply-approximation`，原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍为 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。

E44 武器/盾牌骨架挂接 Chromium（`output/playwright/m9-weapon-attachment-probe-report.json` / `.md`）**10/10 断言通过**：独立 `:memory:` SQLite、Zone 499 `(12500, 9500)`、默认 `1206 旅行者短剑`（model 116 / texture 105，`weapon_R`）与 `1249 旅行者盾`（model 249 / texture 36，`weapon_L`）；`0116` 短剑 40 顶点/70 三角，`0249` 盾牌 122 顶点/72 三角；持械 `attachmentActors=1`、`attachmentMeshes=2`、`attachmentLoading=0`、`attachmentErrors={}`、`attachmentBones={"Dummy_shield":1,"Dummy_weapon_r":1}`，卸下全部归零；250×160=40,000 像素变化 **7,110（17.775%）**、强变化 2,341、平均差 8.074175、最大差 218，网格/纹理请求均 200、错误 0。映射由 `actorModel * boneWeb` 从动画后 `pose.worldMatrices` 计算，`Dummy_weapon_l/r` scale 1.4、`Dummy_shield` 1.0；规则标 `web-replica-temporary` / `B-inferred`；`weapon_ammo`、非武器 key 槽、不可解析 `135/189/294/305/307` 与逐武器校准显式保留边界。

现行 3D 实体传送门与静态模型（17 节点/18 边/36 门、6 锚点/30 Web 门位）：E49 复跑 `portal-gates-report.json` 497,201 B / `dad5cc42648d48da7d8ff3cd2a38e7a8b6bfca162097a0d7e6378f01ada4ad83`、`.md` 614 B / `f0c5c9aff1c974d4cbdaf40a65988d8aa5eccac48108057136d3feb830f8ae6f`，**7/7**；E48 当轮旧身份 493,996 B / `77ed2be0...d91d826a6` 仅作历史。`portal-models-report.json` 11,856 B / `9d47731d...abb4153a` **9/9** 仍为 E48 基线，未列入 E49 已确认复跑；其 Zone 199 6/6（1 `es_portal`+5 `ge_portal`）、Zone 120 1/1 `es_portal`、Zone 499 4/4 `ge_portal`、精确几何/贴图、透明 pass 与注入 404 后 4/4 回退 `PORTAL_MODEL_NOT_FOUND` 的读数按 E48 历史基线引用。更早 325,151 B / `8b190c5c...e2f4aaf` 与 11,692 B / `ac902bf9...e5cc2e05` 仅作 32 门历史。E49 全量为 **51 文件 274/274**，E51 **61 文件 327/327** 为前一完整基线；E52 最终全量为 339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped，唯一失败 `zoning-points.test.js:106` 为外部 VMDK 描述符 `1887 B` 漂移，本轮未主动修改 VMDK。

## 当前未完成

- **E52 入口验收已完成，剩余玩法/体验边界继续推进**：最终 `client-entry-flow` Chromium 报告 **14/14 通过**（完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`），脚本 mtime `2026-12-16 14:31:00` 早于报告；两处交互修复后新增 `createdCharacterResetsManualStarterAndRefreshesPreview`、`duplicateEntryClickOpensOnlyOneTicket`，并保留 `femaleMageLegUnderlayAndOutfitOverlayRemainVisible`；修复后前端/渲染定向 **44/44**，`world-renderer` 修复 base skin underlay + appearance overlay，预览腿部肤色 `1343/2829`、大厅 `1407/4221`、背景 `0`，浏览器/页面/请求/HTTP≥400 错误均 0。最终全量 Node（`--test-concurrency=2`，`duration_ms=155236.3944`）为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 期望 `1909 B` 而外部 VMDK 描述符已有 `1887 B` 漂移；本轮未主动修改 VMDK。原客户端动态只证实 `301→399`，`101→199`、`201→299` 与外观滑条逐项映射仍未采集；舞台为 `terrain-only`，不是原版大厅 UI 1:1，仍待性能、移动端、无障碍与 WebGL 降级专项。
- **真实环境只完成建筑近场层**：`world.environmentScene` 的抓取、纹理缓存隔离、预载、不透明/透明 pass、上下文恢复、释放与诊断已接入并通过三村 Chromium 10/10；但有 `terrain-not-ready` 15/16/4 跳过，且截图仍被密集怪物遮挡。`type0/1/3/4/6/7` 植被/散布物尚未接入，草类 97.9% 三角面是无贴图材质色几何不可直接丢弃；`type7` SPT 分支与 `type10` 仍保持未决。Mob #649 已证手持/掉落，其他非 primitive humanoid 与未支持装备 NIF 尚未覆盖。因此不得宣称地图建筑、树木、怪物层已 1:1 完成。
- 其余可玩 Zone 与客户端包的直接网格对应；底图北向拼合仍是 `B-inferred`，未覆盖区域采用程序化地表；`.tob` type 10、非零 flags、像素级 UV/矩阵互证、decal/lg 与 `g/lay/t` 最终材质、grass profile/flags、物件与桥梁碰撞、Zone 410 最终客户端贴图/模型；4 个缺少完整 height/tinfo 的区域保持空缺。
- 原版精确 AI 规则已由 E39 恢复；E49 已落纯函数/缺陷夹具并接入 MET 范围缩放、10 点初始仇恨、LinkMob 求援、60 tick 衰减与清理，但运行时仍是六态混合状态机与 `web-replica-temporary` 参数；待接入完整 `check_npc_aggro2` 映射、`find_max_hate_hv` 驱动换目标（含原版缺陷）、普通 `planShoutHelp`/`do_event_help` 事件队列、wimpy/flee、模板治疗窗口、MET 施法概率与 16 槽位重排，并实现怪物技能、事件链、动态阻挡与地形落点修正。
- 动作事件帧/判定帧与客户端状态机的精确对齐；当前由 Web 事件触发 `idle / move / attack / cast / hit / death`，`walk` 已导入但移动统一请求 `move`，核心 7 类之外 1,586 个动作入口仅登记元数据尚未导入浏览器动作选择；TBC/二次切线近似与死亡滞留未宣称逐帧原版一致。
- 装备外观剩余边界：E40/M9 已导入 `item.grs`/`textures_png.grs`/`textures_dds.grs` 的 248 NIF/112 PNG，并接入装备驱动 32 槽 lookcode、互斥 primitive 轮廓、真实装备 PNG、登录/装备/重连同步和工作台 6/6 归档；E41 已把 `lookcode.txt` 73 条归档为 19 块并做 B 级候选合成，但 `runtimeApplied:false`（零值槽语义未闭合），当前基础组仍为 `web-replica-temporary` 8 组。E43 已将非零颜色索引接入 `web-replica-temporary` / `gpu-multiply-approximation` 乘法近似并通过 7/7 像素探针，但原版 replace/multiply/diffuse 精确混合、颜色索引 0 清除语义与材质参数组合仍为 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。E44 已把 `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 的真实 NIF 经 `actorModel * boneWeb` 挂接到 `Dummy_weapon_l`/`Dummy_weapon_r`/`Dummy_shield`，武器/盾牌探针 10/10、工作台 6/6（**5 条接入 / 6 项未决**）；E46 已全量归档 TObjects（28 GRS/5,029 条）并把 14 个陈设资产/25 个临时实例真实绘入三村 WebGL（`village-props` 11/11）。剩余 `weapon_ammo`（`WEAPON_ATTACHMENT_BONE_UNRESOLVED`）、不可解析 `135/189/294/305/307`（`UNSUPPORTED_EQUIPMENT_NIF`）、非武器 key 槽（`ITEM_KEY_ATTACHMENT_NOT_RENDERED`）、逐武器原版姿态/轴向校准、装备 `TObjects` join、陈设原版 `ObjectSpawn`/`.tob` join 与碰撞、基础预设最终应用与 NPC 装备外观；`0x83` payload、外部 framing、key 槽 0/1/2/16、`b0/bit8/effect/sound` 与槽 `22..31` 仍待完成。
- 原版精确命中/伤害/掉落/击杀经验/技能效果/升级函数与成长表冲突解释；当前补全公式虽已可审阅，但仍为 `web-replica-temporary`。技能侧已禁止未映射技能猜测默认伤害；13 个被动的原版属性公式、3 个系谱的独立技能关系与技能 62 的原版效果仍未恢复。
- 旧 Zone 101/201/301 独立运行、全部五个 `CreateLocID` 的原生落地；当前 1/3/5 以投影方式承载三国新手村。49 个客户端 Zone 已归档为 17 活跃 + 29 旧拆分 + 1 服务端自由市场 420 + 2 客户端占位 1/107；29 个旧拆分与非活跃 Zone 未独立运行。现行 17 图 18 边 36 门目标链路由 `ZoningPoint` 与组合区 `499↔410` 支撑、`webDerivedEdges=0`；`199↔599` 双向票券元数据已归档但当前临时放行、不强制、不消耗。6 个锚点门用 `es_portal`、30 个门位用 `ge_portal`；剩余未完成项为门 UV/动画控制器、`el_portal`/`ge_fire02`/`portal_1` 等其余资源、精确碰撞/动态阻挡、`do_event_teleport` 事件链、票券精确消耗分支、跨重连冷却持久化、旧 Zone 原生运行与 29 个旧拆分/非活跃 Zone；1,500 ms 冷却 `lastTravelAt` 仅连接级内存。
- 原版 `Merchant` 数据行、`Item + 0x3c` 折扣映射与真实买卖倍率/二手库存；原版 `NewQuest`/`NewQuestStep` 数据、完整 QnA/物品/金币/区域/等级任务链、完成任务位图与 `QuestProviderID`；NPCSay 随机触发、银行/强化/打造/绑定/公会/摊位与独立经济流水。
- 多 Zone 精确触发与落点：34 个直接 `ZoningPoint` 门 0/34 位于自身 `triggerBox`、7/34 到达点落入平移矩形；需按 `triggerCenter + delta` 落点并校正 `120↔199` 边界与 `499↔410` 组合区位置。三村 800 半径内 78/58/75 实体仍严重叠压，需固定机位与 actor/相机/实例矩阵诊断，不能以原版高密度为借口跳过可见性修复。
- 大规模同图玩家空间分区与兴趣管理；Mob 已按 800 半径裁剪。
- TLS/WSS、反向代理、监控、备份和管理后台。

## 与逆向知识库的关系

- GRS 与 MySQL 结论见 [第三轮记录](06-分析轮次/2026-12-15-03-GRS与真实内容导入.md)。
- 地形高度与静态碰撞见 [第四轮记录](06-分析轮次/2026-12-15-04-真实地形与碰撞.md)。
- 客户端区块两层解码与 Zone 100 拼合见 [第五轮记录](06-分析轮次/2026-12-15-05-客户端GRS地形二次解码.md)。
- 客户端 `t/lay/grass/w/f` 字段与真实样例见 [第六轮记录](06-分析轮次/2026-12-15-06-客户端地形字段与样例.md)。
- grass 图集配置、真实 PNG 与 code 区域映射见 [第七轮记录](06-分析轮次/2026-12-15-07-grass图集与code映射.md)。
- Zone 410 无 `w` 导入、20 倍坐标、高度/t 对照、grass 与世界 API/UI 见 [第八轮记录](06-分析轮次/2026-12-15-08-Zone410可玩世界对齐.md)。
- 七系统审计、321/322 地形修复、静态刷点存在态与大厅资料库见 [第九轮记录](06-分析轮次/2026-12-15-09-真实Mob存在态与系统资料审计.md)。
- Zone 410 原始底图、39 个 `.tob` 物件记录与像素对齐边界见 [第十轮记录](06-分析轮次/2026-12-15-10-客户端底图与TOB物件记录.md)。
- 加权/LinkMob 刷点、圆内落点与整组重生运行时见 [第十一轮记录](06-分析轮次/2026-12-15-11-真实刷怪与重生运行时.md)。
- 真实建角初始化、原版角色/怪物 NIF 贴图、WebGL2 3D 客户端与浏览器验收见 [第十二轮记录](06-分析轮次/2026-12-15-12-真实角色怪物NIF贴图接入.md)。
- CHM 明示三国新手村、17 图传送、实时战斗/技能/装备/掉落/成长闭环、130 项回归与 Chromium 16/16 见 [第十三轮记录](06-分析轮次/2026-12-15-13-三国新手村传送与战斗闭环.md)。
- 真实 NPC 台词/职责、Goods 货架买卖、临时三杀任务、`character_quests`、146 项回归、M6 Chromium 11/11 与工作台 7/7 见 [第十四轮记录](06-分析轮次/2026-12-15-14-真实NPC对话商店与任务沙盒.md)。
- 三国逐村建角、精确出生、真实贴图场景与地图覆盖口径收口见 [第十五轮记录](06-分析轮次/2026-12-16-01-三国新手村逐村复验与地图口径收口.md)。
- 真实 `PatrolNode`、六态 Mob 主动 AI、权威受击/死亡/复活与 M7 Chromium 9/9 见 [第十六轮记录](06-分析轮次/2026-12-16-02-真实巡逻与Mob主动AI.md)。
- 95 个 KF 动画束、106 个蒙皮模型、调色板根因修复、M8 Chromium 9/9 与工作台 6/6 见 [第十七轮记录](06-分析轮次/2026-12-16-03-骨架蒙皮与KF动画.md)。
- 三国新手村后端强制、17/49 可玩覆盖、6/17 Portal 锚点与地图抽屉传送边界见 [第十八轮记录](06-分析轮次/2026-12-16-04-三国新手村强制与地图传送边界.md)。
- `zoned` 精确 Mob AI 函数级逆向与原版缺陷见 [第十九轮记录](06-分析轮次/2026-12-16-05-zoned精确MobAI审计.md)；第十九轮“Web 尚未接入”仅作当轮历史，后续 E49 已落纯函数与首批运行时，见 [第二十六轮记录](06-分析轮次/2026-12-16-13-E39精确MobAI兼容接入.md)。
- 装备外观字、32 槽 lookcode、`0x30/0xaf/0x83`、22 视觉槽、primitive/颜色表与 `item.grs`/`TObjects` 资源边界见 [第二十轮记录](06-分析轮次/2026-12-16-06-装备换装与lookcode协议审计.md)。
- M9 248 NIF/112 PNG 闭包、32 槽同步/互斥 primitive 轮廓/PNG 像素验收、E41 73 条/19 块候选与工作台 6/6 归档见 [第二十一轮记录](06-分析轮次/2026-12-16-07-装备外观真实接入.md)。
- 17 图 16 条无向边生成 32 个有向实体门等 E42–E47 内容仅作历史，现行 **17 节点/18 边/36 门、`ZoningPoint` 110 行、组合区 `499↔410`、票券元数据、49 Zone 分层** 见 [第十二轮记录](06-分析轮次/2026-12-16-12-ZoningPoint与全图权威传送.md) 与 [证据台账](03-证据台账.md) E48；E48 当轮 49 文件 254/254 为历史，现行 E49 为 51 文件 274/274。
- E43 非零颜色索引乘法近似、Zone 499 赤炎披风像素切换、工作台重跑、32 门全遍历与 214 项回归见 [第二十三轮记录](06-分析轮次/2026-12-16-08-GPU乘法动态染色与实体门全量验收.md)。
- E44 武器/盾牌真实 NIF 骨架挂接、短剑+盾牌像素探针 10/10、5 条接入/6 项未决、动态染色重跑 7/7（粉红 31,822、蓝紫 23,876、同位转色 23,664、变化 32,261）、三村逐村 6/6、工作台 6/6 与历史 42 文件 220/220 全量回归见 [第二十四轮记录](06-分析轮次/2026-12-16-09-武器盾牌骨架挂接与全量验收.md)。
- 技能证据分类、禁用未映射默认伤害、40 个可学习记录对账、定向 35/35 与 Chromium 12/12 见 [第二十五轮记录](06-分析轮次/2026-12-16-10-技能效果证据分类与禁止默认伤害.md)。
- E45–E47 的 32 门、三村陈设 WebGL、旧 `当前Zone→499→410→599` 路线与 48 文件 249/249 仅作第十一轮历史；现行 36 门、三村到 599 的 1/2/3 跳、票券与 49 Zone 档案见 [第十二轮记录](06-分析轮次/2026-12-16-12-ZoningPoint与全图权威传送.md) 与 [证据台账](03-证据台账.md) E48。
- 第十二轮已完成 `ZoningPoint` 原表归档、Ghidra 组合区函数证据、49 个客户端 Zone 分层、现行 17 节点/18 边/36 门拓扑、票券元数据与工作台档案；E48 当轮统一 Node 为 49 文件 254/254、8 份 Chromium 专项 **83/83**，现行统一 Node 已由 E49 更新为 **51 文件 274/274**，详见 [第十二轮记录](06-分析轮次/2026-12-16-12-ZoningPoint与全图权威传送.md) 与 E48。
- E49 精确 Mob AI 纯函数/缺陷夹具与首批运行时接线（MET 范围缩放、10 点初始仇恨、LinkMob 求援、60 tick 衰减、清理、`web-replica-temporary-neutral-100x1` 与 `web-active-entity-order` 边界）、14/14 纯函数、6/6 运行时集成、51 文件 274/274、M7 9/9，以及已并行确认的四份复跑（`tri-village` 7/7、`portal-gates` 7/7、`main-port-fixed` 9/9、`m5-full-loop` 16/16）见 [第二十六轮记录](06-分析轮次/2026-12-16-13-E39精确MobAI兼容接入.md) 与 [证据台账](03-证据台账.md) E49。
- E50 地图拼合、刷点疏散、室内相机与真实建筑归档（30 张底图、Zone 199 2,758 实体中 2,187 个疏散、重叠对 `3665→2725`、四区 Chromium 12/12、`399←300–304`、1,098 条界内建筑/组与 278 网格/632 PNG、Git 首个里程碑）见 [第二十七轮记录](06-分析轮次/2026-12-16-14-地图拼合疏散与真实建筑归档.md) 与 [证据台账](03-证据台账.md) E50。
- E51 真实环境建筑近场接线、植被审计、Mob #649 持械/掉落与多 Zone/传送/密度审计（三村 Chromium 10/10、5,456 树/193 草、334/1,314 可渲染附件、34 门 0/34 `triggerBox`、全量 Node 61 文件 327/327）见 [第二十八轮记录](06-分析轮次/2026-12-16-15-真实建筑施工与植被持械审计.md) 与 [证据台账](03-证据台账.md) E51。
- E52 原客户端真实登录/建角/`aegis` `301→399` 入世、Web `/` 统一名册 + 3D 舞台 + 建角实时 3D 预览、三国推荐/显式覆盖与 `origin`、重登位置恢复，以及最终 Chromium 14/14（含两处交互修复、女性法师腿部肤色修复与修复后前端/渲染定向 44/44）见 [第二十九轮记录](06-分析轮次/2026-12-16-16-真实登录建角与3D大厅.md) 与 [证据台账](03-证据台账.md) E52。
- E53 默认经典植被 5,456 树/193 草、`type7` 3,409 映射+79 回退、4 条 199 越表未决、86 植被模型/405 材质色子网格、统一环境归档 364 资产/727 贴图、三区 Chrome 12/12 与 39/39 定向回归见 [第三十轮记录](06-分析轮次/2026-12-16-17-真实植被接入与材质色渲染.md) 与 [证据台账](03-证据台账.md) E53。
- 当前实现的权威事实以 [证据台账](03-证据台账.md)、规范化清单和自动化测试为准。
- 旧协议、登录哈希和 hosts 重定向只作为历史研究，不引入新系统。
- 每轮实现继续同时产出代码、测试、验收文档和 Obsidian 记录。
