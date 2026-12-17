# Gayax 地图与怪物系统全面审计

> 审计日期：2026-12-15  
> 范围：17 个可玩 Zone、服务端地图数据、客户端地图/地形资源、4,350 条 Mob 定义、SpawnGroup / NPCSpawn 关联、`zoned` 符号证据与已知未知边界。  
> 原则：只报告可直接从文件、数据库导出、资源包或 ELF 符号/字符串验证的事实；没有运行时验证或函数级反编译证据的公式与语义，一律列为未知。

> 状态段按时间倒序排列：以下 **E60 帧节奏、`lg` 地表光照、战斗反馈与装备控制器** 为最新当前状态，**E59 环境保真与 Art 技能反馈** 保留为历史基线，**E54 地表层/传送/低级被动/移动与删角**保留为继续有效的基础，R-031、E52、E51、E49 段保留历史基线；旧建筑/植被数字、36 个可见实体门、旧 Lv.1 主动攻击假设均不代表当前实现。

> **E60 当前实现状态同步（2026-12-17）**：默认帧节奏改为 `4 ms` 最小间隔与约 `0.5 ms` 抖动容差，硬件 GPU 性能 **11/11**（静置 `107.54 FPS`、移动 `116.22 FPS`、均速 `100.23`、丢帧 `0`、首输入 `8.4 ms`、Long Task `0`）。`lg` 已按 `FUN_0057f820 / FUN_0057fd30` 的 quality `== 5` / slot 0 语义进入地面片元着色器：19 张覆盖 `100–104 / 200–204 / 300–304 / 500–503`，Zone 199 baseMap `5/5`、detail `49/49`、decal `20/20`、`lg 5/5`、failed `0`。战斗反馈完成普攻、Art 31 三阶段帧/`-20`/`2500 ms`/WAV、缩小动态、闪避、暴击、受击与移动端；5 个恢复装备 NIF 已接入 Path/UV/Alpha/Billboard 控制器运行时求值并导出 14 张原生纹理，5 个网格包引用 8 张且全部 API 可访问，浏览器实装 `135/189` 实际请求 3 张，`294/305/307` 仅网格包/单测验证，R046 **12/12**。本章 14 文件定向重跑 **127/127**；全量 Node **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（唯一失败为既有外部 VMDK `zoning-points.test.js:96/106` 的 `1887 !== 1909`）；环境/地表 `13/13`、植被 `19/19`、入口 `18/18`、装备近景 `8/8` 本轮未重跑。固定管线精确 `ColorOp/AlphaOp`、gamma、decal RGB、`SPT/SpeedTree`、268 DDS、碰撞、动画、阴影与六区全景 1:1 仍未闭合。详见 [R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](../R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。
>
> E60 已取代 E54/E59 关于 `lg` 未接入的边界；后文 E54 环境计数、R046 `10/10`、`495 tests` 等均按历史阅读。

> **E59 历史实现状态同步（2026-12-17）**：统一环境归档为 `imports/gayax-environment.json` **61,254,863 B / SHA-256 `1972bc63c6983960a7b527769d94040f05b955f72983960b31d48e15098811b9`**，含 **625 个网格资产（240 单体 + 259 仅散布 + 40 GOB + 86 植被）、1,233 张 PNG、11,189 子网格、1,017,747 顶点、695,080 三角**；6,126 条可映射散布中 **6,108** 条可绘制，仅 `object-ge-smoke` 影响 18 条实例。TOB/GOB low-byte 四向旋转、bit15 轴切换、`transformB` 有效缩放与 `M_yaw × M_axis` 已恢复，6,136 条散布旋转全部解码；16 个环境 NIF 块表缺口与 4 张括号别名贴图恢复；`type6` 10 条为 portal/fire 诊断且不生成可见门，`type10` 636 条为颜色/效果实体。E59 SwiftShader Chromium 环境/地表 **13/13**（199/299/399 实绘 `5/5/2`，视锥守恒与三村 detail/decal 通过）、植被/散布 **19/19**（199/299/399/499 实绘 `5/7/5/0`）；Art 归档 3,889 行、152/153 visual、54 WAV 并驱动 `artPlan`。E59 当轮“`lg` 用途未定”、R046 `10/10` 等读数均按历史阅读。
>
> **E54 历史实现状态同步（2026-12-16）**：原客户端地表 `detailinfo`、detail/decal DDS 与 `lay` 掩码接入 WebGL2 的候选 A 继续保留；E54 当轮环境归档为 58,650,757 B / `744bab45...`、607 网格/1,208 PNG、6,028 散布，浏览器按 `55/13/10`、`29/11/13/2`、`211/163/163/1` 验收。以上 E54 环境计数、type6/10 与旋转分支“未决”表述均仅作历史；地表候选 A 的固定管线、decal RGB 与 `lg` 边界继续有效。
>
> **E54 传送**：36 个方向全部改为不可见触发区（`visible=false` / `visibleInWorld=false`），不再生成出生点临时实体门。34 个直接 `ZoningPoint` 方向以移动线段穿越 `triggerBox` 自动换图，按 `source.bounds.min + hitPoint + delta - target.bounds.min` 投影并在 24..720 内搜索避开触发区的安全落点；`499↔410` 使用 499 成员矩形与 410 周边 220 单位边界带作为 Web 近似。地图抽屉仍按相邻边 `world.travel` 逐站换图，`world.gateTravel` 仅作兼容协议；`portal-gates` **6/6**、`gameplay-teleport-integration` **4/4**，三村与 Zone 499 可见门模型均为 0。旧 E49 的 6 `es_portal` + 30 `ge_portal`、135 格 `F` 交互与 `portal-gates` **7/7** 报告降为历史快照。
>
> **E54 Mob 与账号/角色**：`MOB_AI_RULES.lowLevelPassiveThreshold=20`，Lv.<20 不主动索敌、不响应未交战 LinkMob 求援，Lv.20 起主动；受击后仍建立仇恨、追击与攻击，被攻击 LinkMob 成员正常求援且跳过未交战低级被动成员。Mob 手攻恢复 `×0.08`、AC 恢复 `×0.05`，显示面板与服务端真实伤害一致。临时 Chromium 探针实测 Lv.1 蚂蚁 2.6 秒不主动攻击、命中后反击 2 次各 8 点、4 击击杀（`26/26/26/22`）、玩家 HP `218→202`、奖励 `5 XP / 80 金`、其他低级怪未参战，`SERVER_ERRORS=[]`；该临时探针已清理，旧 M7 9/9 不证明当前 Lv.1 主动攻击。脸部贴图按 `textureId = 256 + (model - 1) * 16 + face` 映射 11 个模型/39 张脸页并仅替换 `Head` 槽；角色删除支持 `DELETE /api/characters/:id`、归属校验、在线 `409 CHARACTER_ONLINE` 与离线级联删除；移动恢复 `50/70/84/100` HP 跑速表、20 Hz 权威积分与 120 ms 插值，`client-entry-flow` **17/17** 实测平均 `100.36` 单位/秒。
>
> **E54 测试**：最终全量 Node（`--test-concurrency=2`，`duration_ms=302995.0656`）为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍是既有 `zoning-points.test.js:106` 的外部 VMDK 描述符 `1887 B ≠ 1909 B`；三个旧契约断言修正后定向 **15/15**。战斗/传送定向 **86/86**；真实 WebSocket 入场证实角色 `123123` 为 Lv.100、HP `8826/8826`、MP `93/93`、Zone 199 已加载 73 个 Mob。
>
> **R-031 历史实现状态同步（2026-12-16，E54 前）**：此前“植被尚未接入”的表述已由 R-031 替代，当时统一环境归档为 **40,231,720 B / SHA-256 `1080330493efd9f8fc9f7add6b52cd67cb156342c1f2cd10da7ae431bf061e63`**，包含 **364 个资产（278 建筑 + 86 植被）、727 张 PNG、7,211 个子网格、405 个真实材质色子网格、593,983 顶点、432,642 三角**；E54 已将其扩充为 607 网格 / 1,208 PNG。默认 `UseRealTree=false` 经典路径的 5,456 树（`type0` 1,968 + `type7` 3,488，其中 3,409 映射、79 回退）、193 草与 4 条 unresolved 保持有效；当时建筑 Chromium **10/10**（`62/29/18`）、植被 **12/12**（`106/56/10`）均为 E54 前历史报告，旧 `world.vegetationScene` 说明已由当前 `environmentScene / scatterScene / vegetationScene / clientDetail` 扩展。
>
> **E52 历史实现状态同步（2026-12-16，第二十九轮）**：下文保留首轮审计与各轮历史记录；E52 当时 `client-entry-flow` 为 **14/14**、全量 **339 tests / 338 pass / 1 fail**，`starterVillageId` 可选推荐/显式覆盖与 3D 名册/舞台/预览已落地。`CreateLocID` 三村投影仍为 `B-inferred`，原客户端动态只证实 `301→399`。
>
> **E51 历史实现状态同步（2026-12-16，第二十八轮）**：下文保留首轮审计发现的原始数据与证据边界；涉及 E51 当时 Web 状态时以本段为准。统一内容快照仍为 **schema v6、31,018,491 字节、SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`**；传送拓扑另使用 `imports/gayax-zoning-points.json`（110 原始行 / 17 字段；236,956 字节，SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc`）。当轮测试口径：**全量 Node 61 个测试文件、327/327 通过、0 失败、0 跳过**（旧 51/274 基线过时）；真实环境定向 25/25 + 14/14，三村近场 Chromium 10/10。第二十八轮新增：真实环境建筑 renderer 接线（199/299/399 绘制 62/30/18，临时陈设让位）、植被 `type0/1/7` 审计（5,456 默认经典树、193 草，尚未接入）、Mob #649 手持长剑与 5 件真实掉落探针（全量 1,314 中 334 可生成 Web 附件）、多 Zone/传送/密度审计（34 直接门 0 触发盒、7 到达矩形，重叠 29,750→18,303）。完整环境边界见 [ENVIRONMENT-LAYOUT.md](../ENVIRONMENT-LAYOUT.md)。
>
> **E49 历史实现状态同步（2026-12-16，E54 前）**：当时 Web 已接入 17 图/18 边/36 门全连通传送、三个 `CreateLocID 1/3/5` 投影新手村（图本萨/维奥瓦/兰蒂 → Zone 199/299/399）、106 个原版模型包与 158 张真实 PNG、95 个 KF 动画束/2,176 个 KF/1,191 个蒙皮 primitive、玩家普攻/技能学习施放/装备/掉落/经验升级、NPCSay 中文台词、Goods 商店买卖和临时三杀试炼任务。`PatrolNode` 1,829 节点/229 路径/20 Zone 与 190 个非零路径引用全部命中；M7 真实路径优先巡逻、hybrid 索敌/追击/攻击、受击、死亡锁与安全复活、E49 MET 范围缩放/10 点初始仇恨/60 tick 衰减/LinkMob 8 槽求援已落地，M8 蒙皮与核心 KF、M9/E44 装备外观与武器挂接也已落地。以上为 E54 前基线，不包含当前低级被动、手攻/AC 缩放、自动触发区与 detail/decal 渲染。
>
> **E49 历史传送实现（已由 E54 取代）**：当时为 **17 节点、18 条无向边、36 个有向实体门**；17 条边来自 `ZoningPoint`（110 原始行 / 34 有向记录），第 18 条 `499↔410` 来自组合区 499 子区成员映射，`webDerivedEdges=0`。三村到 599 为 1/2/3 跳，`199↔599` 票券条件已归档但暂不强制/扣除。当时 6 个原版 Portal 锚点门使用 `es_portal`、30 个 Web 门位使用 `ge_portal`，`F`/按钮在 135 格内发送 `world.gateTravel`；`portal-models` **9/9** 与 `portal-gates` **7/7** 均只作 E54 前历史快照。当前已改为 36 方向不可见触发区自动换图与零可见门模型，见顶部 E54 状态。
>
> `TObjects` 已全量只读归档：`imports/gayax-tobjects.json` 覆盖 28 个 GRS、5,029 个条目、757 NIF、1,911 PNG、2,160 DDS、139 SPT、14 TXT、48 GOB，`TOBJECTS_JOIN_UNRESOLVED`；据此导出 14 个共享陈设资产、4 个源包、35 张 PNG、89 个带贴图子网格、6,135 顶点、5,475 三角（444 个无基础槽贴图子网格跳过），形成三村 25 个 `web-replica-temporary` 临时实例（Zone 199/299/399 为 9/8/8，`collisionApplied=false`、`blocksMovement=false`）。三村陈设已真实绘入 WebGL 并通过本轮新拓扑 `village-props` **11/11**（`status=passed`）：Zone 199/299/399 渲染 8/7/7 个模型，实例命中 9/9、8/8、8/8，实体门 6/6、6/6、5/5，全部 `hasGpu=true`，资产网格/PNG 请求 200；正常/降级 720×450 差分 44.53% 像素差≥12、33.13% 差≥28、平均通道差 28.00；404 时 Zone 199 9/9 安全跳过并记 `VILLAGE_PROP_MESH_NOT_FOUND`，上下文丢失 1307 ms 重建，移动端 9/9。该渲染不代表原版布局，装备 `look_model/look_texture → TObjects` join 与原版场景摆放仍未恢复。
>
> 技能方面，65 条 Skill 全有 `skillRuntime`；42 条原表开放记录为 23 主动 + 13 被动 + 3 系谱 + 1 未确认 `62` + 2 系统专用 `79/80`，可学习 40；23 个显式主动映射仍为 `web-replica-temporary`，被动与未闭合项不默认施加或猜测伤害，不可施放技能稳定返回 `SKILL_EFFECT_UNRESOLVED`。技能证据分类定向 6 文件 **35/35**、技能 UI Chromium **12/12**。
>
> 关键边界（E54）：仅 Zone 410 完成客户端地形对齐；18 条边均有服务端证据（17 条 `ZoningPoint` + 1 条组合区映射），但 `199↔599` 票券暂未强制/扣除，`499↔410` 的成员矩形/220 单位边界带仍是 Web 近似，独立 `do_event_teleport` 事件链、精确碰撞/动态阻挡与跨重连冷却持久化未恢复；49 条客户端 Zone 中仅 17 条活跃可玩，29 条旧版拆分并入现代大区、420 仅服务端自由市场、1/107 为名称占位。Mob AI 为 hybrid：E54 加入 Lv.<20 被动、LinkMob 低级被动跳过、手攻 `0.08` / AC `0.05` 缩放；`checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法概率/16 Art 槽位、怪物技能与动态阻挡尚未闭合。装备方面仍保留 `weapon_ammo`、不支持模型 `135/189/294/305/307` 与非武器 key 槽，`TObjects` 装备 join、基础预设最终应用与 NPC 外观仍待完成；非零颜色索引 GPU 乘法近似已上线，原版精确混合仍标 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`；原版精确战斗/掉落/技能效果公式、`Merchant` 表、`NewQuest/NewQuestStep` 数据与完整任务链仍未恢复。E54 验收为 `client-entry-flow` **17/17**、建筑/地表 **13/13**、植被/散布 **19/19**、`portal-gates` **6/6**、`gameplay-teleport-integration` **4/4**；E49 的 `tri-village`、`village-props`、工作台、门模型/实体门、技能证据、主线修复、M5 全流程与 M7 9/9 报告仅作历史基线。

## 0. 结论摘要

- **可玩 Zone：17 个**。数据层共导入 16,629 个 SpawnGroup：`SPAWN_NPC` 15,428、`SPAWN_OBJECT` 1,174、`SPAWN_ITEM` 27；共 56,549 条 NPCSpawn 关联，引用 2,728 个不同 Mob。
- **NPC 刷怪运行时已恢复并上线**：15,308 个普通 NPC 组按累计 `Weight` 单选 1 名，98 个 LinkMob 组忽略权重全量生成 313 名成员，可生成组共 15,406 个、初始活动实体 **15,621** 个（541 个带原表职能、15,080 个未标）；支持圆内拒绝采样落点、死亡后秒级 `respawnSeconds` 计时与整组重生、6 秒刷新检查。原“静态单候选/单引用可解析”口径 **3,944** 仍可作数据量参考，但不再是当前 Web 规则；1,174 个 OBJECT 组和 27 个 ITEM 组仍缺 ObjectSpawn/ItemSpawn 定义。
- **真实服务端地形**：原始提取中 13/17 个可玩 Zone 有完整的 `height + tinfo`，2 个只有 `height`，2 个两者都无。本轮审计发现修复前 Web 仅导入 11 个、遗漏源提取中已有且尺寸正确的 **321、322**；该缺口现已修复（复制 `height+tinfo` 并重建地形），当前 Web 为 **13 个 Zone、24,442,765 高度采样、14,713,287 禁止格**，`gayax-terrain.json` 为 231,287 字节，SHA-256 `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd`。
- **客户端地图资源**：`Resource/Zone/*.grs`、`map_png.grs` 与 `map_dds.grs` 的可玩交集只有 **Zone 410（自由城市 妮塔）**；410 客户端地形已与服务端对齐，`base410.png` 与 `base410.dds` 已导入。`info.grs` 的 39 个 `.tob` 为 462,560 字节、14,455 条记录，覆盖 10/17 可玩 Zone，type 0–7 已解析、10/100 保留原字节。30 个数字 Zone 的 detailinfo/detail/decal/lg/lay 已统一归档，E54 把 detail/decal 候选 A 接入现代底图 mosaic 的 WebGL2 地表；但底图像素映射、`.tob` 叠点、精确固定管线混合与 `lg` 用途仍未确认，不能称逐像素原版复刻。
- **三国新手村与传送网已上线**：CHM 确认图本萨、维奥瓦、兰蒂三村身份；结合 `CreateLocID 1/3/5`、旧 Zone 101/201/301 与 Portal 10101/20101/30101 投影至 Zone 199/299/399。`ZoningPoint` 110 条记录恢复 17 条活跃子图双向边/34 有向记录；Web 图为 17 节点、18 边、36 方向，`webDerivedEdges=0`。三村到 599 为 1/2/3 跳，`199→599` 需 2031、反向需 2030，当前临时放行且不扣除。E54 中 36 个方向均为不可见触发区，穿越 `triggerBox` 后按命中点 + 原版 `delta` 自动换图并避开触发区落点；`499↔410` 为 499 成员矩形/410 周边 220 单位带的 Web 近似。出生点与三村零可见门模型，旧静态门与 135 格 `F` 交互仅作历史。
- **Mob 定义：4,350 条**，规范化输出 44 个字段，源 `Mob.MYD` 每行 1,990 字节、共 124 个原始列。等级 1–200，等级下限 100–119 有 2,243 条，120 级出现明显尖峰（2,031 条 `level.max=120`）。
- **原版模型、贴图与骨骼动画已接入**：7 个角色资源 GRS 已解码为 106 NIF、156 PNG、163 DDS，生成 95 个角色/怪物模型、106 个绑定姿态输入模型包、202 LOD、1,213 材质 primitive、255,127 顶点、273,947 三角形与 158 张可服务 PNG；另有 95 个动画束、2,176 个 KF、90,056 条轨道、174,688 个数据块、1,191 个蒙皮 primitive、22 个刚性挂件、253,918 个蒙皮顶点与 590 个核心动作入口。Mob 定义引用的 95 种模型均存在，活动刷点引用的 85 种模型零缺失。E54 增加 11 个玩家模型/39 张脸页映射并仅替换 `Head` 材质。M9 已额外导入 248 个 Item NIF/112 张装备 PNG，接入 32 槽 lookcode、互斥 primitive 轮廓、装备 PNG、武器/盾牌 NIF 骨架挂接与 GPU 乘法近似染色；精确颜色混合仍未闭合。E59 环境归档为 **625 网格/1,233 PNG**、6,108 可绘制散布，旋转与缩放、`type6/type10` 分类已恢复，环境/地表 **13/13**、植被/散布 **19/19**；三村 25 个临时陈设降为回退层。`TObjects` 装备 join、`.tob` 布局、`SPT/268 DDS`、碰撞与 `ObjectSpawn` 原版布置仍未恢复。
- **当前内容快照**：`gayax-content.json` 为 **schemaVersion 6、31,018,491 字节、SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`**；在既有地图/Mob/Spawn 数据之外增加 NPCSay 中文映射与商店/任务证据边界，本报告的地图/怪物计数不变。
- 已验证的异常/边界包括：唯一负 HP `Mob 52046 Hippolyte (hp=-1)`；29 条负 `runSpeed`、312 条负 `delay`；唯一失效掉落引用 `Mob 50320 阿格尔德 slot 6 -> itemId 5288`；10 条“艾卡龙”定义引用未找到的 `battle_pattern_bone_dragon.txt`。
- `zoned` ELF 中已函数级恢复普通组权重单选、LinkMob 全量生成、`lastRefresh` 秒级重生条件、6 秒检查节拍与圆内拒绝采样落点，以及商店容量/价格公式结构与任务步骤输入结构。M7 从 `PatrolNode` 恢复完整路径数据并实现真实巡逻优先；Ghidra/x86 还恢复了 `heartbeat`/`battle_list`、`check_npc_aggro2`、`find_max_hate_hv`、`do_event_help`、LinkMob 8 槽、`npc_shout_help/yell`、wimpy/flee、Templar 治疗窗口、MET 施法概率与 16 个 Art 槽位。Web 已接入 MET 范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽求援及状态清理；E54 另加 `level < 20` 低级被动、低级 LinkMob 跳过、手攻 `0.08` / AC `0.05` 缩放，均显式标为 `web-replica-temporary`。**原版精确伤害/命中/掉落/击杀经验/技能效果公式、怪物技能、`tinfo` 落点修正与动态阻挡仍未恢复。**

---

## 1. 数据快照与口径

### 1.1 本次核验的文件

| 文件 | 关键信息 |
| --- | --- |
| `gayax-web/imports/gayax-content.json` | 当前 schemaVersion 6；31,018,491 字节；SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`；新增 NPCSay 中文文本/商店与任务证据审计；仍保留 `legacyProgressionTables`（levelDef 100 / warlevelDef 201 / skillDef 1,001 行）、`characterSchema`（47 表、0 insert）、`characterReference`（8 races / 8 classes / 3 genderNames） |
| `gayax-web/imports/gayax-content.manifest.json` | `outputSha256` 与上表一致；17 个可玩 Zone、16,629 个可玩 SpawnGroup、56,549 条 NPCSpawn 关联、4,350 条 Mob 定义、2,378 条 ObjectSpawn、42 条 Portal |
| `gayax-web/imports/gayax-patrol-nodes.json` | 340,605 字节；SHA-256 `5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc`；`PatrolNode` 1,829 行 / 229 路径 / 20 Zone；190 个引用刷点、184 个唯一路径键、190/190 命中 |
| `gayax-web/imports/gayax-terrain.json` | 修复后 13 个服务端地形 Zone；231,287 字节；SHA-256 `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd`；`heightSamples=24,442,765`、`forbiddenTiles=14,713,287`；含 `height` / `tinfo` 原始文件映射与派生预览 |
| `gayax-web/imports/gayax-terrain.manifest.json` | `outputSha256` 与上表一致；`outputBytes=231,287`；`playableZonesWithTerrain=13`；`heightSamples=24,442,765`；`forbiddenTiles=14,713,287` |
| `gayax-web/imports/gayax-client-terrain.json` | 2 个客户端地形记录：`100`（参考/校准）与 `410`（唯一可玩对齐 Zone）；共 797 个输入条目（`h/lay/t` 各 200、`w` 100、`grass` 97） |
| `gayax-web/imports/gayax-client/manifest.json` | 已导入 `Lang/936.grs`、`dats.grs`、`help.grs`、`Zone/info.grs`、`Zone/detail.grs`；其中 `info`、`detail` 已显式启用资源层二次解码，共 85 个解码条目 |
| `gayax-web/imports/gayax-client-map.json` | 63,160 字节；SHA-256 `08f41f5718e4088ed7b7850ad8363eb00d15ab05fc3dbf3fffa441d71f38b789`；3 个地图容器、39 个 `.tob` 记录统计、Zone 410 PNG/DDS 与 30 条记录 |
| `gayax-web/imports/gayax-client-map.manifest.json` | 14,423 字节；SHA-256 `66921ba25cbb3d338a312b615491e2cf5151d1f824e0658d144e16e15ec31224`；3 个源包哈希与 41 个解码条目（39 `.tob` + PNG + DDS） |
| 原始客户端 `Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/*.grs` | 30 个数字 Zone GRS、`info.grs`、`detail.grs`、`map_png.grs`、`map_dds.grs` 及若干辅助资源包 |
| `C:\Users\hyc\AppData\Local\Temp\gayax-re\server\home\game\newworld\zoned\zoned` | ELF32 x86；3,380,823 字节；SHA-256 `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` |
| `C:\Users\hyc\AppData\Local\Temp\gayax-re\server\home\game\newworld\zoned\height*.raw` / `tinfo*.raw` | 原始服务端地形提取源；321、322 的 4 个 raw 文件已复制到 `gayax-web/imports/gayax-server/zoned/` 并用于重建当前地形 |

> 说明：`gayax-content.json` 与 `gayax-terrain.json` 是当前仓库中的活动导入产物；本报告在保留原始审计发现的同时，已同步至修复后的 SHA-256 与统计。若后续重新导入，请先核对上述 SHA-256。

### 1.2 四个容易混淆的“存在 / 运行”口径

1. **SpawnGroup 定义存在**：16,629 个可玩 Zone 的 `SpawnGroup` 行均已导入。
2. **静态单候选/单引用可解析**：NPC 组去重后只有一个 `MobID`（2,770），或 OBJECT 组恰有一条 `ObjectSpawn` 行（1,174）。合计 **3,944**。ITEM 组 27 个没有可用的 ItemSpawn 数据，因此为 0。
3. **当前 Web 初始活动实体（NPC 刷怪运行时）**：15,308 个普通组各按权重生成 1 名（无论单候选还是多候选），98 个 LinkMob 组全量生成 313 名，共 **15,621** 个初始实体；其中 **541** 个带原表职能、**15,080** 个未标职能。非 NPC 组的 1,201 个组不计入此数。
4. **完整玩法运行时**：NPC 选择、LinkMob 生成与重生状态机已恢复；`PatrolNode` 巡逻、hybrid 主动索敌/追击/攻击、受击、死亡与安全复活已接入；E49 接入 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽受击求援及仇恨/状态清理。玩家对该运行时的敌对 Mob 具备普攻、技能、死亡、真实掉落、经验/金币升级、装备与传送闭环，真实 Merchant/Quester NPC 已接入 NPCSay 展示、商店买卖和一条临时三杀任务。`checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链、16 Art 槽位、OBJECT/ITEM 刷点、怪物技能、动态阻挡与 `tinfo` 落点修正仍未恢复，因此不能宣称完整服务端玩法已复刻。

后续表格把历史静态候选口径与当前 NPC 刷点运行时分开，避免把数据计数与运行实例混淆。

---

## 2. 17 个可玩 Zone

### 2.1 名称、尺寸、原点/出生字段、地形与客户端资源

字段来源：

- 客户端名称、宽高与 `grid`：`imports/gayax-client/lang/936/zones.txt` -> `zones[]`。
- 服务端尺寸、`bounds` 与 `origin`：`ZoneData` -> `zoneData[]` / `zones[].server`。
- “原点/出生点”列使用 `ZoneData.origin` 的 `(x,y,z)` 与相对服务端 `bounds.minX/minY` 的 `(localX,localY)`。这是已验证的字段值；后续已从 `CreateLocID 1/3/5`、旧 Portal 与 CHM 恢复并投影三国新手村（Zone 199/299/399），但旧 Zone 101/201/301 的原生默认出生运行仍未实现。
- “客户端 GRS 地形”只统计 `Resource/Zone/<zoneId>.grs` 是否存在并已解析；“`.tob`”只统计 `Zone/info.grs` 是否有对应条目，不代表格式已理解。

| ID | 名称 | 客户端尺寸 / grid | 服务端 `bounds` | `origin` 世界 `x,y,z`；本地 `x,y` | 原始服务端地形 | 当前 Web 服务端地形 | 客户端 `Resource/Zone` 地形 | `info.grs` `.tob` | 可玩 Portal |
|---:|---|---|---|---|---|---|---|---|---:|
| 120 | 肯塔城堡 | 1000×1000 / 0,0 | 1040×2250 | -2992.4, 47806.102, 40；585, 1890 | 无 | 无 | 无 | 有 `z120.tob` | 1 |
| 121 | 遗忘的神殿 | 1000×1000 / 0,0 | 5000×5000 | -7410, 46125, 0；2590, 3625 | H+T | H+T | 无 | 有 `z121.tob` | 0 |
| 122 | 大地之祭坛 | 1000×1000 / 0,0 | 5000×5000 | 14888.1, 7379.7, -422.1；3888.1, 4379.7 | H+T | H+T | 无 | 无 | 0 |
| 131 | 遗忘的神殿2 | 1000×1000 / 0,0 | 5000×5000 | -6672, 46352, -140；3328, 1352 | H+T | H+T | 无 | 有 `z131.tob` | 0 |
| 199 | 北海之国 | 990×1090 / 10,10 | 10000×20000 | -8950, 43045, 10；1050, 13045 | H+T | H+T | 无 | 无 | 0 |
| 220 | 阿曼德城堡 | 1000×1000 / 0,0 | 5000×5000 | -2517.5, 9042.9, 242；1482.5, 3542.9 | 仅 H | 无 | 无 | 有 `z220.tob` | 1 |
| 221 | 邪教徒的门厅 | 1000×1000 / 0,0 | 5000×5000 | 5442.75, 7541.08, -102；1942.75, 4541.08 | H+T | H+T | 无 | 有 `z221.tob` | 0 |
| 222 | 风之祭坛 | 1000×1000 / 0,0 | 5000×5000 | 14888.1, 7379.7, -422.1；3888.1, 4379.7 | H+T | H+T | 无 | 有 `z222.tob` | 0 |
| 299 | 辽野之国 | 992×1011 / 10,10 | 20000×12000 | 14554.9, 9127.6, 475.925；18554.9, 8127.6 | H+T | H+T | 无 | 无 | 0 |
| 320 | 斐罗城堡 | 1000×1000 / 0,0 | 5000×5000 | 27325, 28040, 347.5；2325, 3040 | 仅 H | 无 | 无 | 有 `z320.tob` | 1 |
| 321 | 水牢 | 1000×1000 / 0,0 | 5000×5000 | 39611.5, 20814.301, 340.461；4611.5, 1814.301 | H+T | **H+T（已修复）** | 无 | 有 `z321.tob` | 0 |
| 322 | 水系变身 | 1000×1000 / 0,0 | 5000×5000 | 14888.1, 7379.7, -422.1；3888.1, 4379.7 | H+T | **H+T（已修复）** | 无 | 无 | 0 |
| 399 | 日出之国 | 1050×1050 / 10,10 | 20000×10000 | 28830, 21375, 315；3830, 1375 | H+T | H+T | 无 | 无 | 0 |
| 410 | 自由城市 妮塔 | 1020×1050 / 10,10 | 5000×5000 | 12500, 27500, 500；2500, 2500 | H+T | H+T | **有 `410.grs`** | 有 `z410.tob` | 0 |
| 499 | 国界 | 1020×1040 / 10,10 | 25000×22000 | 12500, 22500, 500；12500, 9500 | H+T | H+T | 无 | 无 | 0 |
| 599 | Island of Red Desert | 960×1006 / 20,20 | 10000×10000 | -13535, 1057, -87；6465, 3057 | H+T | H+T | 无 | 无 | 0 |
| 520 | Ekarde's Lair | 1000×1000 / 0,0 | 5000×5000 | -12363, 3886, -468；637, 1886 | 无 | 无 | 无 | 有 `z520.tob` | 0 |

### 2.2 SpawnGroup 数量、关联与候选口径

“对象行”指该 Zone 的 `ObjectSpawn` 行数；“关联数”指所有组的 `NPCSpawn` 关联条数之和；“加权 NPC 组”为普通组数量；“LinkMob 组 / 成员”按 `linkMobFlag != 0` 的组及其有效成员统计；“初始实体”为普通组每组 1 名加 LinkMob 全部成员，括号内为带原表职能的实体数。

| ID | NPC | OBJECT | ITEM | 合计 | 关联数 | ObjectSpawn 行 | 加权 NPC 组 | LinkMob 组 / 成员 | 初始实体（带职能） |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 120 | 79 | 0 | 3 | 82 | 77 | 0 | 77 | 0 / 0 | 77（34） |
| 121 | 188 | 0 | 0 | 188 | 1,556 | 0 | 188 | 0 / 0 | 188（0） |
| 122 | 57 | 0 | 0 | 57 | 189 | 0 | 57 | 0 / 0 | 57（0） |
| 131 | 249 | 0 | 0 | 249 | 776 | 0 | 249 | 0 / 0 | 249（0） |
| 199 | 2,671 | 400 | 6 | 3,077 | 11,240 | 400 | 2,605 | 58 / 153 | 2,758（138） |
| 220 | 96 | 0 | 3 | 99 | 94 | 0 | 94 | 0 / 0 | 94（34） |
| 221 | 351 | 0 | 0 | 351 | 1,548 | 0 | 351 | 0 / 0 | 351（0） |
| 222 | 57 | 0 | 0 | 57 | 189 | 0 | 57 | 0 / 0 | 57（0） |
| 299 | 3,472 | 387 | 6 | 3,865 | 13,423 | 390 | 3,468 | 0 / 0 | 3,468（123） |
| 320 | 55 | 0 | 3 | 58 | 53 | 0 | 53 | 0 / 0 | 53（34） |
| 321 | 330 | 0 | 0 | 330 | 1,022 | 0 | 330 | 0 / 0 | 330（0） |
| 322 | 57 | 0 | 0 | 57 | 189 | 0 | 57 | 0 / 0 | 57（0） |
| 399 | 2,373 | 384 | 6 | 2,763 | 5,623 | 384 | 2,369 | 0 / 0 | 2,369（129） |
| 410 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0（0） |
| 499 | 4,395 | 0 | 0 | 4,395 | 16,035 | 0 | 4,355 | 40 / 160 | 4,515（42） |
| 599 | 975 | 0 | 0 | 975 | 4,349 | 0 | 975 | 0 / 0 | 975（7） |
| 520 | 23 | 3 | 0 | 26 | 186 | 3 | 23 | 0 / 0 | 23（0） |
| **合计** | **15,428** | **1,174** | **27** | **16,629** | **56,549** | **1,177** | **15,308** | **98 / 313** | **15,621（541）** |

> 299 的 ObjectSpawn 行数为 390、OBJECT 组数为 387：其中有 3 条 ObjectSpawn 引用的是 `SPAWN_NPC` 组，见第 5.3 节。故“ObjectSpawn 行”合计 1,177 ≠ “OBJECT 类型组”1,174。普通 NPC 组中另有 22 个无任何 Mob 关联，因此 15,428 个 NPC 组中可生成组为 15,406 个。当前初始实体中 **541 个带原表职能、15,080 个未标职能**。

### 2.3 传送点

`gayax-content.json` 共 42 条 Portal；只有 3 条属于可玩 Zone。三者字段形状一致：`radius=5`、`area=15`。

| Portal ID | 所属 Zone | 名称 | 世界 `x,y,z` | Zone 本地 `x,y` | radius / area |
|---:|---:|---|---|---|---|
| 12001 | 120 肯塔城堡 | 肯塔城 | -3048, 47858, 45 | 529.4, 1941.898 | 5 / 15 |
| 22001 | 220 阿曼德城堡 | 阿曼德城 | -2513, 9066, 257 | 1487, 3566 | 5 / 15 |
| 32001 | 320 斐罗城堡 | 浮梅罗城 | 27312, 27968, 362 | 2312, 2968 | 5 / 15 |

其余 14 个可玩 Zone 没有已导入的 Portal 记录。`Portal` 表本身仍只提供目的地名称与落点，不能单独给出边或触发条件；跨图边与触发区由下方 `ZoningPoint` 与组合区映射恢复。

### 2.3.1 `ZoningPoint` 全图拓扑、票券与组合区 499↔410

原服务端镜像中的 `NewWorld.ZoningPoint.{frm,MYD,MYI}` 已只读提取并归档：`imports/gayax-zoning-points.json` 固定记录 110 条原始行、17 个字段、63 字节定长布局、17 个活跃 Zone；源表存在 34 条有向记录，按双向折叠为 17 条活跃子图无向边，并保留 1 条票券条件双向边（2 个方向）。

| 项目 | 当前归档/实现 |
| --- | --- |
| 原始证据 | `imports/gayax-server/mysql/NewWorld/ZoningPoint.{frm,MYD,MYI}`、`ZoningPoint.provenance.json`；提取器 `scripts/import-gayax-zoning-points.js`、通用 VMDK 稀疏读取接口 `extractVmdkFiles()` |
| 原始记录 | 110 行、63 字节/行、17 字段；`imports/gayax-zoning-points.json` 236,956 B / SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc` |
| 直接边 | 17 条 `server-zoning-point` 无向边 / 34 个方向；每方向含 `zpid`、`triggerBox`、`delta`、`ticket` |
| 组合区映射 | 1 条 `499↔410`：`is_combined_zone 0x080e6d34` 判断 `zoneId % 100 > 0x59`；`get_player_split_zoneid 0x080e6d84` 依坐标返回 410；`adjust_current_zone_location 0x08072d34` 与 `_97 0x08072e40` 在无地点名时调用。它不是直接 `ZoningPoint` 行；Web 以 499 成员矩形与 410 周边 220 单位边界带近似 |
| 活跃图 | 17 节点、18 条无向边、36 个有向方向；`zoningPointEdges=17`、`combinedZoneMappingEdges=1`、`webDerivedEdges=0` |
| 触发区与自动换图 | 34 个直接方向使用原版 `triggerBox`；20 Hz 移动线段检测穿越，按 `source.bounds.min + hitPoint + delta - target.bounds.min` 投影，并在 24..720 内搜索避开触发区的 `canOccupy` 安全落点。36 个方向全部 `visible=false` / `visibleInWorld=false`，不生成可见门模型；`499↔410` 为成员矩形/220 单位带的 Web 近似。`portal-gates` **6/6**、`gameplay-teleport-integration` **4/4** |
| 新增真实边 | `121↔131`、`199↔299`、`299↔399`、`199↔599` |
| 删除错误边 | `199↔131`（旧错误）、`410↔599`（无证据） |
| 票券 | `199→599` ZPID 112 需物品 2031 `[票]赤色沙漠之岛`；`599→199` ZPID 111 需物品 2030 `[票]荷雷森港口`；`needItemType=2/disappear`。Web 当前策略 `web-replica-temporary-allow-without-enforcing-or-consuming`，仅展示/归档，不强制、不扣除 |
| 三村到 599 | `199→599`（1 跳）、`299→199→599`（2 跳）、`399→299→199→599`（3 跳）；三村到全部 17 图仍均 ≤4 跳 |

49 条客户端 Zone 名称另有明确分层：17 个活跃可玩、29 个旧版拆分地图并入现代大区（100–104→199、200–204→299、300–304→399、400–409→499、500–503→599）、1 个 `420` 仅服务端自由市场、2 个客户端名称占位（`1`、`107`）。档案行保留旧版Zone的边界与父大区映射，但“当前刷点 0”不等于原版没有刷点，也不把 49 条名称误报为 49 张独立可玩地图。

### 2.4 服务端真实地形覆盖与 321/322 审计发现（已修复）

原始提取目录 `C:\Users\hyc\AppData\Local\Temp\gayax-re\server\home\game\newworld\zoned` 中，17 个可玩 Zone 的关系如下：

| 状态 | 数量 | Zone |
| --- | ---: | --- |
| `height + tinfo` 均在 | 13 | 121, 122, 131, 199, 221, 222, 299, **321, 322**, 399, 410, 499, 599 |
| 仅 `height` | 2 | 220, 320 |
| 两者均无 | 2 | 120, 520 |

**审计发现（修复前）**：当时 `gayax-terrain.json` / `gayax-terrain.manifest.json` 只导入了 11 个 `height + tinfo` Zone：121, 122, 131, 199, 221, 222, 299, 399, 410, 499, 599；源提取已经存在的以下两份完整地形成对没有进入 Web 导入：

| Zone | `height*.raw` 字节 | `height` SHA-256 | `tinfo*.raw` 字节 | `tinfo` SHA-256 |
|---:|---:|---|---:|---|
| 321 | 821,762 | `b3bf8ee2750517a1d4738b8488c3f19e656b6dc39ac5d74c1d2c6a110349af9a` | 409,600 | `9cbec66c953f7e6d7a08acd7cbdc9cd928b6d1b676054fa350fd21ca1e246093` |
| 322 | 821,762 | `33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b` | 409,600 | `80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c` |

**修复动作与现状**：已将源提取的 `height321.raw`、`tinfo321.raw`、`height322.raw`、`tinfo322.raw` 复制到 `gayax-web/imports/gayax-server/zoned/`，并重建 `gayax-terrain.json` / `gayax-terrain.manifest.json`。当前 Web 覆盖为 **13 个 `height + tinfo` Zone**：121, 122, 131, 199, 221, 222, 299, **321, 322**, 399, 410, 499, 599；共 **24,442,765 高度采样、14,713,287 禁止格**，输出 231,287 字节，SHA-256 `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd`。

结论：原问题是**导入覆盖缺口，不是源数据缺失**，现已修复。修复后 13/17 个可玩 Zone 有真实服务端 `height+tinfo`；Zone 220、320 仍只有源 `height`、无 `tinfo`，120、520 两者均无，因此不与完整的 13 区混计。

### 2.5 客户端地形与 Zone 410 对齐

- `gayax-client-terrain.json` 当前含两个完整 Zone 记录：
  - `100`：资源 `Resource/Zone/100.grs`，2,123,079 字节，10×10 区块（`990..999, 1090..1099`），每块 64×64 tiles；作为解析/对齐参考样本，不在 17 个可玩 Zone 中。
  - `410`：资源 `Resource/Zone/410.grs`，7,786,989 字节，SHA-256 `0c8a80e540cc63da3aac9f2adf2b27e64fff6eca8c028aa03f14f419ad08c523`；10×10 区块（`1020..1029, 1050..1059`），640×640 tiles、641×641 vertices；唯一可玩对齐 Zone。
- `410.grs` 共 497 个条目：`h` 100、`t` 100、`lay` 100、`grass` 97、`g` 100；无 `w`/`f`。其中 `g` 的具体语义尚未恢复。
- Zone 410 客户端/服务端对齐（`gayax-client-terrain.json -> zones[id=410].worldAlignment`）：
  - 坐标尺度 20；客户端世界原点 `(200000, 500000)`；客户端顶点间距 156.25 世界单位。
  - 高度样本 410,881；完全相等 404,694（98.4942%）；绝对差 ≤10 的 405,117；≤100 的 407,806；平均绝对差 1.7979999；最大绝对差 390。
  - `t` 网格 409,600：客户端 `bit7=1` 有 393,216 格；服务端禁行 102,286 格；交集 102,286 格；服务端禁行全部落在客户端 bit7 内，其余 bit7 额外覆盖 290,930 格。当前碰撞权威仍采用服务端 `tinfo`，没有把客户端 bit7 直接当碰撞。
  - `grass` 已解析 97/100 个区块，共 209,129 条稀疏记录；图集配置与图集 PNG 已导入 `imports/gayax-client/grass-atlas/`。
- `imports/gayax-client/terrain/` 中另有 `z101/grass.blocks.*` 与 `z403/f.blocks.*` 探测片段；它们不是完整 Zone 导入，不计入“已导入客户端地形 Zone”。
- 对另外 16 个可玩 Zone，当前没有可对齐的客户端 Zone GRS 地形；也不能用 `.tob` 或 `map_*.grs` 补足已证实的高度/碰撞网格。

---

## 3. 客户端地图资源盘点与展示状态

### 3.1 主包清单

| 资源包（客户端 `Resource/` 下） | 原始字节 | SHA-256 | 条目数 | 可玩 Zone 覆盖 | 当前状态 |
| --- | ---: | --- | ---: | --- | --- |
| `Lang/936.grs` | 54,464 | `3e8e8704f2ec54960fede111076cb69c242f6c3f863fe268e2863f46f178d81a` | 8 | 提供 `zones.txt` 等文本 | 已导入文本 |
| `Lang/936/dats.grs` | 22,596,788 | `00eaf258db88941a0ca9033920e9b51e8aa5f2c5e4256beab01153a12eac2994` | 9 | `model.dat` 等 | 已导入，未解码模型映射 |
| `Lang/936/help.grs` | 250,795 | `c1558fa19136387fe6206a527d2da8af0a8d10e322c47166d611479727c947c8` | 26 | 不直接提供地图 | 已导入帮助图 |
| `Zone/info.grs` | 464,083 | `aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23` | 39 `.tob` | 10/17 可玩 Zone | 39 个均两层解码并导入 `map/tob/`；14,455 条 32 字节记录；type 0–7 布局已恢复，type 10/100 仅留原始字节 |
| `Zone/detail.grs` | 185,075 | `46e242657160949230427b4d218d814ff73bc7ad7f145704ff63904fd256db9e` | 3 | 通用环境资源，非可玩地图 | 已显式资源层二次解码为 `env.txt`、`high.dds`、`high.png` |
| `Resource/Zone/{id}.grs` | 30 个文件，范围 2,123,079–9,915,619 | 按文件各异（见 manifest/实测） | `100–104, 200–204, 300–304, 400–410, 500–503` | 仅 `410` 可玩 | 410 已导入派生地形；其余无交集或未完整导入 |
| `Zone/map_png.grs` | 51,799,414 | `c6ccd66b9a96e60d8b887404c92a1d95812c6297628d4b02df1b325a7efbfbc1` | 30 | 30 个 `/base{id}.png`；可玩仅 `410` | `/base410.png` 已资源层解码、入库并在大厅原始展示 |
| `Zone/map_dds.grs` | 140,533,142 | `852c93b1e38d7e2b42b0c32881ada33a699b176f41a0627fad6fee554271f4c2` | 125 | 30 base + 76 decal + 19 lg；可玩仅 `410` | `/base410.dds` 已解码入库；76 decal + 19 lg 已归档解码，19 区 decal 候选 A 已进入 Modern mosaic 的 WebGL2 地表；410 自身无 decal/lg |

### 3.2 `info.grs` 的 `.tob` 解码与覆盖

39 个 `.tob` 条目经两层 GRS 解码后总长 462,560 字节，全部严格能被 32 字节整除，共 **14,455 条记录**；没有文件走 `#ENV` 分支。

- 加载器 `FUN_0056f980` 在 `0x570048–0x570102` 循环读取 32 字节记录；type 0–7 进入 `0x582ed0` 变换与 `0x56ee20` 包围盒；`#ENV` 后随 `0x140` 字节环境矩阵但真实文件中未出现。
- type 0、1、2、3、4、6、7 已恢复：`u32 type @0x00`、`u16 id @0x04`、`u16 flags @0x06`、`f32 clientWorldX/Y/elevation @0x08/0x0c/0x10`、`f32 transformA/transformB/boundExtent @0x14/0x18/0x1c`。后三字段只以变换/包围盒证据命名，不扩写玩法语义。
- type 10 与 type 100 语义未定，只保留 `type/id/flags/rawHex`，不套用已知布局。

全量 type 分布：`0: 1,972`、`1: 193`、`2: 830`、`3: 5,864`、`4: 1,147`、`6: 10`、`7: 3,488`、`10: 636`、`100: 315`。

属于 17 个可玩 Zone 的 `.tob` 有 10 个：`120, 121, 131, 220, 221, 222, 320, 321, 410, 520`，合计 1,213 条记录；缺失 7 个：`122, 199, 299, 322, 399, 499, 599`。

Zone 410 的 `/z410.tob` 为 960 字节、30 条记录，type 分布 `0×9、3×6、4×7、100×8`；已知布局 22 条，type 100 共 8 条仅保留原始字节。第一条为 `type=4, id=84, clientWorldX=235004, clientWorldY=535002, elevation≈0.0009765625, transformA=0, transformB=1, boundExtent=1734.68017578125`，SHA-256 `50f97d69a3e347597395c8764f7d16520d80f9dde12de724d346101f6f33d697`。

`.tob` 虽已恢复对象放置记录字段，仍不是完整地形或碰撞网格；type 10/100、`.tob type/id → Object/TObjects` 实例映射、实例数量与是否参与物件碰撞均未确认。客户端 `TObjects` 清单已全量归档（`TOBJECTS_JOIN_UNRESOLVED`）并据此导出三村临时陈设，不等于已恢复 `.tob` 或 `ObjectSpawn` 的原版场景布局。

### 3.3 已接入的原始底图与层级边界

- `map_png.grs` 含 `/base100.png` 至 `/base503.png` 共 30 项。`/base410.png` 经 GRS 资源层解码后为标准 PNG：
  - 1,239,069 字节；1024×1024；8-bit RGB（color type 2）；
  - SHA-256 `1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff`。
- `map_dds.grs` 含 30 个 `base`、76 个 `decal`（19 个 Zone ×4）与 19 个 `lg` 文件。`/base410.dds` 解码后：
  - 699,192 字节；1024×1024；FourCC `DXT1`；11 级 mipmap；
  - SHA-256 `98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88`。
- `detail.grs` 资源层解码后：
  - `/env.txt` 4,853 字节，是天空/雾/环境光等环境配置文本，不是地形或地图；
  - `/high.dds` 256×256、DXT3、9 级 mipmap；`/high.png` 256×256、8-bit RGB。
- `map_dds.grs` 的 76 个 decal 与 19 个 lg 只覆盖 `100–104, 200–204, 300–304, 500–503`，不包含 400 系列；因此 Zone 410 除 base 外没有 decal/lg 条目。19 区的 decal 与 30 区 detailinfo/detailmap/lay 已由 `scripts/import-gayax-client-detail.js` 统一归档，DXT1/DXT5 解码与层启用闭包见 [DETAIL-LANDSCAPE-LAYERS.md](../DETAIL-LANDSCAPE-LAYERS.md)。
- Web 把 `base410.png` 作为原始底图展示在数据工作台，并同步 `/api/client-map`、`/api/worlds`、`/api/worlds/410/content` 与 `/api/reference`；显示 PNG/DDS/`.tob` 哈希、维度、类型统计与 Zone 410 30 条记录表。
- 底图原始展示与 3D 地表层是两条口径：`base410.png` 仍未把 `clientWorldX/Y` 投影到 1024×1024 像素；可玩世界的现代底图 mosaic 已由 E54 接入 19 个来源旧区的 detail/decal 候选 A。30 区 detailinfo/detail/decal/lg/lay 原始纹理、双 UV、材质槽与 DXT 解码器均已归档，但固定管线精确 `ColorOp/AlphaOp`、decal RGB、`lg` 用途和最终 `g/lay/t` 材质或模型仍未确认。
- 页面同时展示 13 个服务端高度/禁行派生预览、410 的客户端高度/碰撞派生摘要和 grass 样例；碰撞继续由服务端 `tinfo` 裁决。

### 3.4 其他 Zone 辅助包（部分已恢复）

以下资源也位于 `Resource/Zone/`。`detailinfo` 与 `detailmap` 已恢复为地表细节层并完成归档，其余包尚未解码，仍不能算作完整可展示地图：

| 资源包 | 字节 | 条目数 | 观察 |
| --- | ---: | ---: | --- |
| `detailinfo_dds.grs` | 64,166 | 30 | `/100.txt`…`/503.txt` 已严格解析为每区 100 行 × 5 个 detail ID，共 3,000 行 |
| `detailmap_dds.grs` | 46,884,014 | 268 | 512×512 DXT1 / 10 mips 已解码归档，引用 137 张、未引用 131 张；语义为 detail 层 |
| `etc.grs` | 93,685,772 | 66 | 含 NIF/RAW；条目名与 9 个可玩 Zone 相交；未解码 |
| `etc_dds.grs` | 11,148,360 | 229 | 与 9 个可玩 Zone 相交；未解码 |
| `etc_png.grs` | 7,032,078 | 220 | 与 9 个可玩 Zone 相交；未解码 |
| `water.grs` | 7,199,268 | 27 | `w100.nif`…`w503.NIF`；与 17 个可玩 Zone 无编号交集 |
| `water_dds.grs` | 821,146 | 38 | 与 17 个可玩 Zone 无编号交集 |
| `water_png.grs` | 266,894 | 38 | 与 17 个可玩 Zone 无编号交集 |

### 3.5 当前“可展示 / 未恢复”清单

| 能力 | 当前状态 | 证据/限制 |
| --- | --- | --- |
| 服务端 `height` 高程与 `tinfo` 禁行派生预览 | 可展示 13 个已导入 Zone | 本轮审计发现 321、322 漏导并已修复；220、320 缺 tinfo；120、520 无源 |
| Zone 410 客户端 `h/t/lay/grass` 派生数据 | 可展示摘要/grass 样例 | 高度/禁行对齐已定量；部分字段语义未定 |
| `base410.png` / `base410.dds` 真实底图 | 已导入并展示原始 PNG | 1024×1024 RGB PNG / DXT1 11 mips；尚未做像素映射或最终场景合成；其他来源旧区的 detail/decal 候选 A 已进入 3D 地表 |
| 30 Zone detailinfo/detail/decal/lg/lay 地表层 | 已统一归档、解析、DDS 解码并接入候选 A | 3,000 行、268 detail（137 引用）、76 decal、19 lg、3,000 个 `lay`；双 UV、wrapper、槽位与掩码公式已确认，E54 Chromium 三村 detail/decal 全量上传且 `failedAssetCount=0`；精确 `ColorOp/AlphaOp`、decal RGB 与 `lg` 用途仍未确认 |
| NPC 刷点运行时 | 当前 Web 生成 15,621 个初始实体并支持重生、真实贴图模型、核心 KF 骨骼动画、玩家攻击/掉落/经验、hybrid Mob AI 与 NPC 交互 | 15,308 加权组 + 98 LinkMob 组/313 成员；541 带原表职能、15,080 未标；含 PatrolNode、MET 范围缩放、初始仇恨/衰减、LinkMob 求援、Lv.<20 被动与手攻 `0.08`/AC `0.05` 缩放；尚未接入按最大仇恨重选/普通求援事件队列/wimpy/flee/怪物技能/动态阻挡 |
| `Zone/info` 的 `.tob` | 39 个已两层解码并入库 | 14,455 条记录，10/17 可玩覆盖；type 0–7 布局已恢复，10/100 仅原始字节；尚未叠到底图或接入碰撞 |
| `g` 条目、`lay` 最终混合语义 | 部分恢复 | Zone 410 `g` 100 项未解释；`w/f` 回退已确认，`lay` 低四位宏格及与 detailinfo/decal/detail 的连接已恢复，精确 `ColorOp/AlphaOp` 与 `lg` 用途仍待视觉/二进制确认 |
| 其余 16 个可玩 Zone 的客户端地形 | 未恢复 | 原始数字 Zone GRS 无对应 ID；只存在 `.tob` 或候选辅助包，均不能替代 |
| Mob 模型网格、动画、客户端物件资源与装备外观 | 模型网格、PNG 贴图、骨骼蒙皮、核心 KF 动作、脸部贴图与 M9/E44 部分装备外观已接入；E59 建立并沿用至 E60 的统一环境归档 625 网格/1,233 PNG 驱动真实建筑、6,108 可绘制散布物与 5,649 经典植被，6,136 条散布旋转全解码；环境/地表 13/13、植被/散布 19/19；服务端 Object 定义仍缺 | 106 个原版模型包与 158 张 PNG 已映射到八族/性别和 Mob `model`，11 模型/39 张脸页仅替换 `Head` 材质；M9/E44 已接入装备轮廓/PNG/武器盾牌挂接与 GPU 乘法近似；E57 恢复五个控制器模型静态几何，E60 完成控制器运行时/网格包/单测及 14 张原生纹理导出，浏览器实装 `135/189` 并请求 3 张；`294/305/307` 浏览器闭环、`weapon_ammo`、非武器 key 槽、`TObjects` 装备 join、基础预设、7 类外动作、`.tob type/id → Object`、SPT/268 DDS、场景碰撞与 `ObjectSpawn` 原版布置仍未恢复 |

---

## 4. 4,350 条 Mob 定义

### 4.1 来源、字段与名称映射

- 源表：`imports/gayax-server/mysql/NewWorld/Mob.MYD`，8,656,500 字节，4,350 × 1,990 字节，规范化前 124 列。`Mob.MYD` 采用固定长度行；导入器只选取并规范化出 44 个 JSON 字段。
- `gayax-content.json` 当前为 schemaVersion 6；后续增加的 NPCSay、商店与任务证据字段不改变本节的 4,350 条 Mob 定义、44 个字段及刷点统计。模型编号映射已在 `gayax-character-assets.json` 中闭合到 95 种模型，全部定义均可找到模型包。
- `mobDefinitions[]` 字段分组：
  - 身份/本地化：`id`, `name`, `localizedName`, `sourceName`, `englishName`
  - 分类/等级：`level{min,max}`, `expMod`, `type`, `race`, `class`, `gender`
  - 静态战斗：`stats{str,met,dex,vit,cha,mok,hwa,toh,kum,soo}`, `resources{hp,mp,vp}`, `ac`, `wimpyRate`, `runSpeed`, `handDamage{min,max}`, `delay`, `aggroRange`, `chaseRange`, `helpRange`
  - 掉落/阵营/技能：`drops[]`, `factionGroups[]`, `factionEffects[]`, `arts[]`, `inclination`
  - 外观/行为：`model`, `animationType`, `positionType`, `height`, `face`, `hairStyle`, `hairColor`, `beardStyle`, `beardColor`, `alpha`, `activeWeapon`, `subclass`, `sayId`, `campExpMod`
  - 脚本/占位：`battlePatternFile`, `sourceDescription`, `sketchFile`, `money`
- 名称来源覆盖：
  - `mobDefinitions` 4,350 条；`name` 非空 4,350 条，其中本地化名 4,143、英文名 4,236、源名 4,350。
  - 与 `mobs` 名称表（4,348 条）对比：交集 4,143；名称表独有 205；Mob 定义缺名称表映射 207。说明两套 ID 空间并非完全一致，但每个定义仍回退到非空显示名。

### 4.2 分类与枚举统计

| 字段 | 分布（条数） |
| --- | --- |
| `type` | humanoid 2,824；animal 852；etc 433；undead 241；insect 0；无 NULL |
| `positionType` | randomwalk 4,105；guarding 207；fixed 21；statue 17 |
| `class` | knight 3,938；wizard 183；slaughter 72；templar 59；mystic 58；bard 23；warlock 16；rogue 1 |
| `gender` | male 3,765；female 585；无 unisex 记录 |
| `race`（NULL 1,358 之外） | woden 995；pelithian 597；elf 389；scaler 106；gnome 75；dwarf 72；titan 77；spider 60；goblin 57；cyclops 55；skeleton 54；halfling 53；wolf 48；crocodile 47；moai 40；zombie 40；rat 28；bear 28；mummy 25；tiger 23；rion 22；cat 19；lizard 19；puma 17；minotaur 16；slime 9；spinus 8；griffon 7；hellhound 6 |
| `animationType` | 0: 4,336；1: 6；2–9 各 1 |
| `activeWeapon` | 0: 4,096；1: 233；2: 20；10: 1 |
| `subclass` | basedummy 1,868；dummy 1,665；1hknight 250；mobknight 238；firewizard 73；pcmodelslaughter 56；templar 55；2hknight 55；castermystick 42；wizard、slaughter、null 各 13；waterwizard 9 |
| `inclination` | 4,350 条全部为 `lawful/good` |

### 4.3 可核验数值统计

| 指标 | 最小–最大 | 观察 |
| --- | --- | --- |
| 等级 `level.min/max` | 1–200 | 全部 `min <= max`；1 级出现 255 次（下限+上限合计） |
| `level.min` 分桶 | 0–19: 476；20–39: 490；40–59: 441；60–79: 298；80–99: 207；100–119: 2,243；120–139: 86；140–159: 90；160–179: 6；180–199: 2；200–219: 11 | 100 级档占多数 |
| `level.max` | 1–200 | `120` 出现 2,031 次，为最强尖峰 |
| `expMod` | 0–200 | 0 有 135 条；非零 4,215 条 |
| `ac` | 80–1,000 | 400 有 2,036 条，100 有 1,367 条 |
| `wimpyRate` | 0–40 | 非零 2,916 条 |
| `runSpeed` | -10000–130 | 29 条为负值；原始值直接保留，未解释负值语义 |
| `delay` | -128–125 | 312 条为负值；原始值直接保留 |
| `handDamage.min/max` | 85–3,900 / 100–6,000 | 无 0 值，无 `min > max` |
| `resources.hp` | -1–600 | 唯一负值：`Mob 52046 Hippolyte` 为 -1 |
| `resources.mp / vp` | 20–600 / 50–500 | 无负值或 0 值 |
| `aggroRange / chaseRange / helpRange` | 0–200 / 40–1,000 / 0–190 | 非零分别为 4,259 / 4,350 / 4,313 |
| `model` | 1–1,101 | 95 个不同值；全部非零；`model.dat` 存在但未解码到模型/网格 |
| `height / face / hairStyle / hairColor` | 10–600 / 0–15 / 0–2 / 0–24 | 全部为已解析的原始外观字段 |
| `campExpMod` | 0–100 | 0: 4,295；10: 38；20: 6；50: 1；100: 10 |

### 4.4 掉落、阵营、技能与引用完整性

| 项目 | 已验证统计 |
| --- | --- |
| 掉落 | 4,183 个 Mob 有掉落，167 个无掉落；共 28,928 条；每个 Mob 0–16 条；引用 3,145 个不同 `itemId` |
| 掉落概率原值 | 0.03–100，共 71 个不同值，无 0 或负值；**百分比/权重/概率尺度尚未由运行时证实** |
| 失效掉落引用 | 仅 1 条：`Mob 50320 阿格尔德`，slot 6，`itemId=5288`，`probability=100`，在 11,761 条 `itemDefinitions` 中不存在 |
| `factionGroups` | 4,147 个 Mob，共 6,105 行，87 个不同 `groupId`；slot 仅见 1、3；groupId 原始有符号值范围 -128–127 |
| `factionEffects` | 238 个 Mob，共 712 行；字段 `slot,hit,amount,mobId` |
| `arts` 非零 | 2,617 个 Mob，2,838 条非零条目，91 个不同 art ID；总 arts 槽位 34,800 |
| `battlePatternFile` | 10 条定义引用同一文件 `battle_pattern_bone_dragon.txt`（Mob 40105–40114，均名“艾卡龙”）；工作区未找到该文件 |
| `sourceDescription` / `sketchFile` | 4,350 条全部为 null |

### 4.5 典型与异常样本

| Mob | 等级 | 类型/职业 | 资源/攻防 | 行为/外观 | 掉落/阵营/arts | 备注 |
|---|---|---|---|---|---|---|
| 1 百年小鸡 | 40–42 | humanoid / race NULL / knight / male | HP 90, MP 100, VP 100；AC 110；伤害 99–109；delay 100；run 85 | randomwalk；model 1006；height 100；activeWeapon 0；subclass dummy | 11 掉落；factionGroups 96/21；arts 全 0 | 轻量典型样本；aggro/chase/help=50/220/40 |
| 654 黑教主 | 130–134 | humanoid / pelithian / knight / male | HP 600, MP 50, VP 100；AC 100；伤害 106–116；delay 125；run 100 | randomwalk；model 4；height 250；face 13；hairColor 24；activeWeapon 1；subclass basedummy | 14 掉落；factionGroups 104/21；arts 槽 1/4/5 非零 | 高阶典型样本；aggro/chase/help=80/270/120；expMod=100 |
| 52046 Hippolyte | 200–200 | humanoid / pelithian / knight / male | HP **-1**, MP 500, VP 500；AC 990；伤害 3,900–6,000；delay 25；run 127 | randomwalk；model 4；height 105 | 3 掉落；factionGroups 4；arts 全 0 | 唯一负 HP；`money=0`；原始负值不推断含义 |
| 50320 阿格尔德 | 100–120 | humanoid / woden / wizard / male | HP 400, MP 400, VP 400；AC 400；伤害 100–114；delay 100；run 127 | randomwalk；model 1；height 97；subclass basedummy | 3 掉落；含失效 `itemId 5288`；arts 槽 7 非零 | 用于验证掉落引用唯一失效点 |

> 注：上表“百年小鸡”的 **Mob ID 为 1、外观 model 为 1006**；“1006”是模型编号，不是 Mob ID。

刷点候选覆盖：

- 56,549 条关联引用 **2,728** 个不同 MobID，全部能在 4,350 条定义中找到。
- 4,350 条 Mob 定义中有 **1,622** 条没有被任何可玩 SpawnGroup 关联引用。
- 这 2,728 个由可玩刷点引用的 Mob 目前均能映射到现存模型包（85 种模型、零缺失）并通过 WebGL2 真实渲染；M8 已为模型接入真实蒙皮与核心 KF 动作，M7 已接入 `PatrolNode` 真实路径巡逻和 hybrid 主动索敌/追击/攻击，E49 接入 MET 范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽求援及状态清理。`checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链与 16 Art 槽位、怪物技能与动态阻挡尚未接入。

---

## 5. SpawnGroup / NPCSpawn 关联与静态边界

### 5.1 记录结构

`spawnGroups[]` 共 16,629 条，每条含：

- 位置：`x,y,z,localX,localY,radius`
- 时序/行为：`respawnSeconds,type,eventId,patrolPathId,heading,linkMobFlag,linkMobRadius,territoryRadius`
- 子关联：`mobs[]`，每条来自 `NPCSpawn`：
  - `npcSpawnId`（`NPCSpawnID`）
  - `mobId`（关联 `Mob.MobID`）
  - `weight`（`Weight`）
  - `heading`（`hHeading`）
  - `roles{}`（非零角色列；原表列到 camelCase 的映射由导入器固定）

`objectSpawns[]` 共 2,378 条，字段为 `id,spawnGroupId,objectId,castleId`。源提取的 MySQL 表清单包含 `Goods, Item, Location, Mob, NPCSay, NPCSpawn, ObjectSpawn, Portal, Skill, SpawnGroup, ZoneData`；**不含 Object、ItemSpawn、MoneySpawn 表**。`zoned` 符号表明原服务端读取过 ItemSpawn/MoneySpawn，但对应数据未在当前导出中。

### 5.2 组数量、候选与重复

- 类型：`SPAWN_NPC` 15,428；`SPAWN_OBJECT` 1,174；`SPAWN_ITEM` 27。
- 空 `mobs[]` 组：1,223 个 = 22 NPC + 1,174 OBJECT + 27 ITEM。
- NPC 组关联条数分布：
  - 0: 22；1: 2,693；2: 4,202；3: 2,614；4: 2,290；5: 560；6: 578；7: 439；8: 388；9: 415；10: 1,227。
- NPC 组“不同 MobID 数”分布：
  - 0: 22；1: 2,770；2: 4,144；3: 2,601；4: 2,374；5: 470；6: 578；7: 439；8: 402；9: 401；10: 1,227。
- 当前 Web 初始生成 **15,406** 个 NPC 组：15,308 个普通组按累计权重单选 1 名，98 个 LinkMob 组忽略权重全量生成 313 名成员，共 **15,621** 个初始实体；22 个无关联 NPC 组与 1,201 个 OBJECT/ITEM 组不生成 Mob。
- LinkMob 组只出现在 Zone 199（58 组、153 成员）与 Zone 499（40 组、160 成员），成员数分布为 1 人 3 组、2 人 23 组、3 人 26 组、4 人 44 组、5 人 2 组；`LinkMobRadius` 只有 30 与 40。当前成员 `Weight` 都是 100，但二进制路径忽略该字段；每区 `linkMobFlag` 已按区内顺序编为 `1..N`（199 为 1–58，499 为 1–40）。
- 重复 MobID 的 NPC 组：197 个，其中多 1 条 189 组、多 2 条 7 组、多 3 条 1 组；这 197 组中 120 组仍保留多个不同 MobID。重复关联可能是原表的不同 `NPCSpawn` 行，**不能直接当成多实例、多波次或加权倍率**。
- 权重：56,549 条全部在 1–700，28 个不同值：`1,2,3,4,5,10,11,12,15,17,20,22,23,25,27,30,33,34,35,40,50,60,70,80,90,100,177,700`；没有 0 或负值。`spawn_npc_in_group` 已证实按累计权重抽取 `number(1,totalWeight)` 并选首个前缀 `>= r` 的候选；`Weight` 不是实例数量。

### 5.3 角色字段与运行范围

9 个角色字段出现非零值，共 541 条关联带至少一个角色（属性可叠加，计数之和 552）；这 541 条角色关联均位于单候选普通组，在当前初始生成中全部实体化为带职能实体，其余 15,080 个初始实体未标职能：

| 角色字段 | 非零关联数 |
| --- | ---: |
| `merchantId` | 283 |
| `masterId` | 96 |
| `crafterId` | 60 |
| `binderId` | 34 |
| `itemEnchanterId` | 33 |
| `bankerId` | 30 |
| `questerId` | 10 |
| `guildHelperId` | 3 |
| `nationalityOfficerId` | 3 |

原表的另外 5 个角色列 `castleId,pathId,resetMasterId,questProviderId,castleLordId` 在可玩关联中未出现非零，当前 JSON 未输出。

| 组字段 | 最小–最大 | 非零数 | 备注 |
| --- | --- | ---: | --- |
| `radius` | 0–1,000 | 12,594 | 空间半径 |
| `respawnSeconds` | 0–518,400 | 16,602 | 秒；NPC 组 20–518,400，0 仅来自 27 个 ITEM 组；成员死亡时写入秒级 `lastRefresh` |
| `patrolPathId` | 0–5,990,947 | 190 | 对应的 `PatrolNode` 已恢复：229 路径 / 1,829 节点；190 个引用刷点 190/190 命中、184 个唯一路径键 |
| `heading` | 0–255 | 16,420 | 原始朝向值 |
| `linkMobFlag` | 0–58 | 98 | `!= 0` 为 LinkMob 开关；加载时按区内顺序重编为 1–N |
| `linkMobRadius` | 0–40 | 118 | LinkMob 成员围绕 chief 的圆内采样半径；当前非零仅 30/40 |
| `territoryRadius` | 0–830 | 15,428 | 仅 NPC 组非零 |

其他关键边界：

- `patrolPathId` 的 190 个非零值已全部与 `PatrolNode` 闭合；原表为 1,829 行 / 229 路径 / 20 Zone，服务器全局坐标在运行时按 Zone 边界转本地坐标，按 `Serial` 顺序与 `WaitTime` 驱动真实巡逻。`spawn_get_new_goal_point` 的路径优先证据与 `guarding` 带路径刷点移动已由测试验证；端点往返方向属于 Web 临时规则。
- `linkMobFlag/Radius` 的全量生成、chief/follower 落点与同组死亡计数已恢复；原版 LinkMob 固定 8 槽且对已战斗成员仍补初始仇恨的行为已由 Ghidra 恢复，E49 已接入受击求援（无距离检查、空闲切换目标、已战斗仅补仇恨、跳过 NPC 职责/evade，当前前 8 槽顺序明确采用 Web 活跃实体顺序）；原版槽序与普通求援事件链尚未闭合。
- `eventId` 的非零事件触发流程、`height` 与域名的关系、`tinfo` 落点修正与动态阻挡规则尚未恢复。
- `ObjectSpawn` 2,378 行中：
  - 1,174 行引用 1,174 个 `SPAWN_OBJECT` 组，且每个 OBJECT 组恰好 1 行；但缺 Object 定义，无法解析 `objectId` 与模型/碰撞/行为。
  - 3 行引用可玩 `SPAWN_NPC` 组：`2993358 -> objectId 204002`、`2993357 -> 204001`、`2993318 -> 204000`。这 3 个组的 `type` 仍是 `SPAWN_NPC`，说明类型与 ObjectSpawn 关联存在语义边界，不能直接把它们改判为 OBJECT 组。
  - 1,201 行的 `spawnGroupId` 不在当前可玩组集合中（属于非可玩/未导入组），只作为静态引用保留。

### 5.4 已恢复的 NPC 刷怪机制与剩余边界

以下行为已有函数级证据并进入 `src/mob-runtime.js`：

1. **普通组**：`spawn_npc_in_group`（`0x0808b740`）累计 `Weight` 后调用 `number(1,totalWeight)`（`0x08064f94`）单选 1 个候选；`Weight` 为候选权重。当前普通组最大正好 10 个候选，匹配固定 10 槽缓冲。
2. **LinkMob 组**：`spawn_linkmob_in_group`（`0x08116f28`）忽略权重，全量生成所有成功解析的成员；首个成功成员为 chief，其余成员围绕 chief 在 `floor(linkMobRadius)` 内拒绝采样。固定 8 槽，当前数据最大 5。
3. **重生**：`tick_spawngroup_repop_check`（`0x08061db4`）仅在 `activeCount == 0`、`EventID == 0`、`respawnSeconds <= time() - lastRefresh`、`disabled == 0` 时重生；成员死亡时活动数减 1 并把 `lastRefresh` 写为当前秒。LinkMob 整组清空后才等待 `respawnSeconds` 重生。
4. **刷新节拍与初始状态**：`tick_update`/`heartbeat` 在计数 `% 60 == 0` 时检查，原主循环约 100ms，名义每 6 秒一次；初始 `lastRefresh = 0`，首批在首次 tick 生成。Web `GameHub` 以 `mobRepopCheckIntervalMs = 6000` 调用检查。
5. **位置与事件禁用**：圆内落点为 `R = floor(radius)`，`R=0` 用中心，否则在 `[0,2R]` 整数 `dx,dy` 中拒绝圆外点。事件效果 12 禁用、13 恢复对应 `+0x3c` 标志，Web 提供 `setGroupDisabled`。
6. **Web 统计**：初始 15,621 实体、541 带职能 / 15,080 未标；512 空间桶随死亡/重生增删，800 兴趣半径裁剪；死亡后未到下次 6 秒检查点不会提前重生。

原版精确 AI 证据包括 `heartbeat` 顺序与 `battle_list`、`check_npc_aggro2` 完整公式、`find_max_hate_hv` 距离基线不更新缺陷、`do_event_help` 已战斗候选不补仇恨、LinkMob 8 槽且已战斗仍补、`npc_shout_help` 仅 PC/最多 8/delay 10、`npc_shout_yell` 谓词恒假、Templar chase `21..29/51..59`、`26..29` 仅属 `do_event_help`、施法概率使用 MET 且严格 `<`、wimpy/flee 门控及 16 个 MobSample/Art 槽位。E49 已接入 MET 范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 8 槽求援与跨图/死亡/脱战/重生清理；`checkNpcAggro2` 运行时映射、`findMaxHateTarget` 重选目标、`npc_shout_help`/`do_event_help` 事件队列、wimpy/flee、MET 施法概率/16 Art 槽位、`get_hate_hv_mod_final` 全字段及原版 LinkMob 槽序仍待接入，详见 `docs/M7-MOB-AI.md`。仍缺以下必要条件，不能据此宣称完整服务端玩法：

1. `SPAWN_OBJECT` 的 Object 定义与 `SPAWN_ITEM` 的 ItemSpawn 定义，以及 MoneySpawn；
2. `territoryRadius`、`heading` 在完整原版 AI、求援与仇恨传播中的精确语义，以及 `runSpeed → spawn+0xb50` 的完整含义；`patrolPathId` 的行级数据与真实路径优先已恢复，端点往返与领地/脱战约束仍为 Web 临时规则；
3. `EventID != 0` 的触发/结束流程；当前实现仅按 `EventID == 0` 条件过滤；
4. `relocate_spawn_on_tinfo` 的落点修正、`ti_node +2` 动态阻挡与水体判定；当前 z 沿用组坐标并保留 `resolveSpawnZ` 钩子；
5. 怪物技能、原版尸体/掉落事件链与动态阻挡；当前已实现 hybrid 主动索敌/攻击、玩家死亡安全复活、经验/金币/掉落与服务 NPC 买卖/临时任务。E49 已接入部分精确 AI，剩余项见上；Mob 击败后的 2,200 ms 实体滞留为 `web-replica-temporary`。

---

## 6. `zoned` 符号与证据边界

### 6.1 ELF 身份与符号覆盖

- 文件：`C:\Users\hyc\AppData\Local\Temp\gayax-re\server\home\game\newworld\zoned\zoned`
- 3,380,823 字节；ELF32 x86；SHA-256 `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb`
- ELF `.symtab`：3,862 个符号，其中 3,833 个有名字，3,126 个函数符号。以下地址来自 ELF 符号表与静态字符串核查，未依赖运行时断点。

### 6.2 关键函数/全局符号

| 领域 | 符号 | 地址 |
| --- | --- | --- |
| 数据加载 | `read_spawngroup_table` | `0x8056d4c` |
| 数据加载 | `read_npcspawn_table` | `0x8057430` |
| 数据加载 | `read_itemspawn_table` | `0x8058788` |
| 数据加载 | `read_moneyspawn_table` | `0x8058d78` |
| 刷怪 | `tick_spawngroup_repop_check` | `0x8061db4` |
| 刷怪 | `spawn_npc_in_group` | `0x808b740` |
| 刷怪 | `number`（区间随机取整） | `0x8064f94` |
| 刷怪 | `make_spawn_npc` | `0x8089e24` |
| 刷怪 | `make_spawngroup_respawn` | `0x808dbb8` |
| 刷怪 | `spawn_linkmob_in_group` | `0x8116f28` |
| 刷怪 | `init_spawn_point` | `0x80ae858` |
| 刷怪 | `restart_all_spawn` | `0x80ae0d4` |
| tinfo | `is_blocking_spawn` | `0x80fae70` |
| tinfo | `relocate_spawn_on_tinfo` | `0x80fafe0` |
| tinfo | `add_spawn_to_tinfo` | `0x80fb0fc` |
| tinfo | `delete_spawn_from_tinfo` | `0x80fb218` |
| tinfo | `is_forbid_position` | `0x80fb698` |
| 战斗 | `attacker_base_missed` | `0x80b8958` |
| 战斗 | `final_melee_damage` | `0x80b9cf0` |
| 战斗 | `melee_attack` | `0x80ba320` |
| 战斗 | `battle_body` | `0x80bafa8` |
| 战斗 | `general_hp_damage` | `0x80c29c8` |
| 战斗 | `get_player_damage` | `0x80c2f7c` |
| 战斗 | `get_npc_damage` | `0x80c3520` |
| 防御 | `get_spawn_defender_value` | `0x80b8418` |
| 防御 | `do_spawn_block` / `do_spawn_evade` / `do_spawn_parry` | `0x80b8500` / `0x80b8558` / `0x80b85b0` |
| 防御 | `do_spawn_basedefence` / `do_spawn_dodge` | `0x80b8608` / `0x80b8660` |
| 伤害吸收 | `get_spawn_damage_absorb` | `0x80b86fc` |
| 经验 | `get_exp_from_singlekill` | `0x80c7da0` |
| 经验 | `calc_exp_in_condition_single` | `0x80c7af8` |
| 经验 | `get_exp_from_partykill` | `0x80c70cc` |
| 经验 | `calc_exp_in_condition_party` | `0x80c7584` |
| 经验 | `increase_player_exp` | `0x80c6114` |
| 经验 | `lose_exp_from_kill` | `0x80c8118` |
| 掉落 | `start_loot_npc_corp` | `0x80c9310` |
| 掉落 | `PickItem_loot` | `0x80c8b4c` |
| 掉落 | `PickItem_loot_group_random` | `0x80c8868` |

表访问器位于 `0x8120d7c–0x8121e68`，包括：

- 命中/闪避/格挡/概率：`get_attack_vs_miss/evade/parry/block_table_value`、`get_miss/evade/parry/block_probability_table_value`、`get_dual_probability_table_value`、`get_dual_delay_mod_table_value`；
- 成长与基础属性：`get_exp_guideline_table_value`、`get_hp/mp/sp[_regen]_table_value`、`get_skill_*_table_value`、`get_hp_run_speed_table_value`、`get_melee_base_dps_table_value`、`get_full_resist_table_value`、`get_art_value_table_value`、`get_dd_abs_table_value`、`get_strength_table_value`、`get_strength_mod_table_value`；
- 装备/强化/城堡/战争：`get_item_random_stat_table_value`、`get_dps_compatible_level_table_value`、`get_item_enchant_*_table_value`、`get_castle_*_table_value`、`get_compatible_level_weapon_damage_bonus_value`、`get_random_one_hundred_table_value`、`get_war_exp/point_table_value`、`get_warbalance_mod_table_value`。

相关全局符号：

- `exp_multiply` `0x8167380`
- `drop_multiply` `0x8167384`
- `numOfSpawnInstance` `0x8167394`
- `numOfNPCInstance` `0x816739c`
- `numOfItemInstance` `0x81673a0`
- `mobexp_table` `0x83e8a00`

### 6.3 静态字符串证据

`zoned` 的字符串区可直接读到以下 SQL 查询形态，与当前 MySQL 导出结构一致：

- `SpawnGroup ... left join NPCSpawn on SpawnGroup.SpawnGroupID=NPCSpawn.SpawnGroupID ... left join Mob on NPCSpawn.MobID=Mob.MobID`
- `select distinct ObjectSpawnID, ObjectSpawn.SpawnGroupID, ObjectID, CastleId ...`
- `select distinct ItemSpawnID, ItemSpawn.SpawnGroupID, ItemID ...`
- `select distinct MoneySpawnID, MoneySpawn.SpawnGroupID, MoneyID ...`
- `select MobID, QuesterID from NPCSpawn where QuesterID!=0`

这证明原始服务端确实有按 SpawnGroup 关联 NPCSpawn/ObjectSpawn/ItemSpawn/MoneySpawn 的读取路径；但字符串存在不等于字段语义或权重算法已恢复。

### 6.4 明确未知的公式与语义

以下项目在本次审计中**没有**函数级或运行时证据，不能写入实现逻辑：

- `EventID != 0` 的事件触发/结束流程与 `restart_all_spawn` 的具体重建范围；
- `territoryRadius`、`heading` 的完整原版 AI/求援/目标传播语义（`patrolPathId` 路径数据与优先巡逻已于 M7 恢复）；
- LinkMob 目标/仇恨传播的剩余语义；全量生成、chief/跟随落点、整组重生计数与 E49 固定 8 槽受击求援已接入，原版槽序与其它传播路径仍待闭合；
- `tinfo` 的落点修正（`relocate_spawn_on_tinfo`）、动态阻挡计数与刷怪落点在水体/高度图上的 z 规则；
- 命中、闪避、招架、格挡、防御、伤害、吸收、暴击/倍率等战斗公式；
- 单体/组队经验分配、等级差、`expMod`、`campExpMod` 与 `mobexp_table` 的组合公式；
- 掉落随机数、槽位互斥、组随机 `PickItem_loot_group_random`、`probability` 的 0.03–100 原始数值尺度以及 `drop_multiply` 的运算方式；
- `model` 到 `model.dat` 网格/动画资源的映射；
- `.tob` 中 type 10/100 的字段语义、type/id 到 TObject 组的实例映射、物件的实例数量与碰撞/落点用途（客户端 `TObjects` 归档已存在但 `TOBJECTS_JOIN_UNRESOLVED`）；
- `.tob` 世界坐标到 `base410.png` 像素的 UV/翻转/grid 映射；`g` 条目、`lay` 材质、`f/w` 回退规则与最终场景合成；
- 负 `runSpeed`、负 `delay`、负 `HP` 在运行时的特殊语义；
- 缺失文件 `battle_pattern_bone_dragon.txt` 的行为与 AI 脚本内容。

---

## 7. 面向玩家与研发的数量表

### 7.1 玩家视角（已导入数据可确认）

| 问题 | 数值/结论 | 口径与限制 |
| --- | ---: | --- |
| 数据中可玩的 Zone | 17 | `playableZoneIds` 与 `zones.txt` 交集 |
| 当前 Web 有服务端真实地形预览的 Zone | 13 | 原审计 321、322 漏导已修复；220、320 缺 tinfo；120、520 无源 |
| 有客户端地形并可和服务端对齐的 Zone | 1（410） | 其余 16 个无对应客户端数字 Zone GRS |
| 已接入原始真实底图的 Zone | 1（410） | `base410.png` 原始展示；`base410.dds` 同源入库；19 区 decal 与 30 区 detail/lay 已归档并将候选 A 接入 3D 地表；像素对齐、精确管线与 `.tob` 叠点未验证 |
| 已解码 `.tob` 可玩 Zone / 记录 | 10 / 1,213 | 全部 39 个 `.tob` 共 14,455 条；type 10/100 仅保留原始字节 |
| 可玩传送点（原 `Portal` 表）与传送方向 | 3 条直接表记录 / 17 节点中 6 个有 Portal 锚点 / 36 个不可见触发方向 | 120/220/320 各 1，三国投影节点继承旧 Portal 锚点；Web 为 17 节点/18 边传送网：17 条来自 `ZoningPoint`，`499↔410` 为组合区子区映射，`webDerivedEdges=0`；`199↔599` 票券条件已归档但暂不强制/扣除。34 个直接方向使用原版 `triggerBox` 自动换图，36 方向 `visible=false`；`499↔410` 为成员矩形/220 单位带的 Web 近似。旧 `es_portal/ge_portal` 实体门仅作历史；独立 `do_event_teleport`、动画控制器与动态阻挡未恢复 |
| 已知怪物名称/定义 | 4,350 条定义，4,348 条名称表记录 | 两表不完全重合；显示名均非空 |
| 被刷点引用的不同怪物 | 2,728 | 另有 1,622 个定义未被任何可玩刷点引用 |
| 静态单 Mob 候选 NPC 组 | 2,770 | 历史数据口径，仅用于与早期审计对照 |
| 当前 Web 初始活动 Mob | 15,621 | 15,308 普通组 + 98 LinkMob 组/313 成员；541 带职能、15,080 未标；支持重生、真实贴图与核心骨骼动画、攻击/掉落/经验、hybrid Mob AI 与 NPC 交互；含 MET 范围缩放、初始仇恨/衰减、LinkMob 8 槽、Lv.<20 被动、手攻 `0.08`/AC `0.05` 缩放，不含按最大仇恨重选/普通求援事件队列/wimpy/flee/怪物技能/动态阻挡 |
| 单引用 OBJECT 组 | 1,174 | 缺 Object 定义，不能渲染/生成对象 |
| 单候选/单引用合计 | 3,944 | 历史静态候选合计，不代表当前运行实体数 |
| NPC 刷怪运行时可生成组 / 初始实体 | 15,406 / 15,621 | 加权单选、LinkMob 全量、圆内落点与秒级重生已恢复 |
| OBJECT/ITEM 运行时覆盖 | 0 / 1,201 组 | 缺 Object 与 ItemSpawn 定义 |
| 有掉落定义的怪物 | 4,183 | 28,928 条掉落，1 条失效 Item 引用 |

### 7.2 研发审计速查

| 对象 | 数量/覆盖 | 主要缺口 |
| --- | --- | --- |
| Playable Zone | 17 | 原审计 321、322 服务端完整地形漏导已修复；220、320 仅 height，120、520 无源 |
| SpawnGroup | 16,629（NPC 15,428 / OBJ 1,174 / ITEM 27） | NPC 权重选择/LinkMob/重生、`PatrolNode` 路径巡逻与 hybrid Mob AI 已接入；含 MET 范围缩放、初始仇恨/衰减、LinkMob 8 槽、Lv.<20 被动与手攻/AC 缩放，其余精确 AI 分支未闭合；缺对象与 ItemSpawn 数据、怪物技能与动态阻挡 |
| NPCSpawn 关联 | 56,549 | 197 个组有重复 MobID；3 个 NPC 组被 ObjectSpawn 引用 |
| LinkMob | 98 组 / 313 成员（Zone 199: 58/153；499: 40/160） | 全量生成、chief/跟随落点、整组重生与 8 槽受击求援（无距离检查、空闲切换、已战斗仅补仇恨、跳过 NPC 职责/evade/未交战低级被动）已接入；当前槽序为 Web 活跃实体顺序，原版槽序与其他传播链未闭合 |
| 当前 Web 初始活动实体 | 15,621（541 带职能 / 15,080 未标） | 15,308 普通组 + 98 LinkMob 组；512 空间桶动态增删、800 兴趣裁剪 |
| 服务端 `height+tinfo` | 源 13 / 当前 Web 13 | 321、322 漏导已修复；220、320 仅 height；120、520 无 |
| PatrolNode | 1,829 节点 / 229 路径 / 20 Zone；190 引用刷点 190/190 命中 | 三源文件哈希固定；真实路径优先巡逻，端点往返/脱战半径/安全区为 Web 临时规则 |
| 内容快照与配套归档 | schemaVersion 6；31,018,491 字节；SHA-256 `f5c63665…ba84b3e`；ZoningPoint 110 行；TObjects 28 GRS/5,029 条；E59 建立并沿用至 E60 的统一环境归档 61,254,863 字节 / `1972bc63…8811b9`；Art 归档 32,323,450 字节 / `18839c73…a957f19c` | 配套归档含 `gayax-zoning-points.json`、`gayax-tobjects.json`、E59 `gayax-environment.json`（625 模型/1,233 PNG；240 单体+259 散布+40 GOB+86 植被）、`gayax-combat-art.json`（3,889 行 / 152/153 visual / 54 WAV）与 client-detail；E59 历史全量 Node（`--test-concurrency=2`，`duration_ms=158476.7236`）为 **495/494/1**，E60 现行全量 Node 为 **512/511/1**、本章 14 文件定向 **127/127**，全量唯一失败均为既有外部 VMDK；环境 13/13、植被 19/19、入口 18/18、装备近景 8/8 与 E59 性能 10/10 按历史基线保留。E54 的 388/387/1、607/1,208、13/13、19/19 旧读数仅作历史；E51–E53 读数均为历史 |
| 客户端 Zone GRS | 30 个原始包 / 1 个可玩（410） | 30 区 `lay` 宏格与 `detailinfo`/detail/decal 已配对归档；E54 候选 A 进入 3D 地表；410 的 `g` 未恢复；base410 原始展示已接入 |
| `map_png` / `map_dds` | 30 / 125 项；可玩仅 410 | 其他可玩 Zone 无同编号底图；410 导入 PNG+DDS；`map_dds` 的 76 decal + 19 lg 已归档，decal 已进入候选 A，精确混合与像素投影未做 |
| `.tob` | 39 原始 / 10 可玩；14,455 / 1,213 条记录 | type 0–7 布局恢复，10/100 原样保留；7 个可玩 Zone 缺条目；未叠点或接入碰撞 |
| Mob 定义 | 4,350；44 个规范化字段 | 95 种 `model` 均映射到真实模型/贴图，M8 已接入核心 KF 与骨骼蒙皮；M9/E44 已接入装备轮廓/PNG、`weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 骨架挂接与非零颜色索引 GPU 乘法近似；`weapon_ammo`、不支持模型、非武器 key 附件、原版精确混合（`DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`）、基础预设与 NPC 外观仍未闭合；原版精确战斗/经验/掉落公式仍未恢复 |
| 掉落定义 | 4,183 Mob / 28,928 行 / 3,145 Item | 概率尺度与随机算法未知；1 条失效引用 |
| `zoned` ELF | 3,833 命名符号 / 3,126 函数 | 刷怪选择、LinkMob、重生条件与落点、路径优先、心跳/仇恨/求援/flee/施法槽位均已逆向；精确战斗/经验/掉落与技能效果仍未恢复 |

---

## 8. 可复现核验方法

以下命令在仓库根目录 `C:\Users\hyc\Documents\gayax` 的 PowerShell 中运行；均只读导入文件，不修改仓库。

### 8.1 核对内容快照

当前期望：`gayax-content.json` 为 schemaVersion 6、31,018,491 字节、SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`；`gayax-terrain.json` 为 231,287 字节、SHA-256 `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd`。

```powershell
Get-FileHash -Algorithm SHA256 gayax-web/imports/gayax-content.json,gayax-web/imports/gayax-terrain.json
Get-Item gayax-web/imports/gayax-content.json,gayax-web/imports/gayax-terrain.json | Select-Object Name,Length
node -e "const c=require('./gayax-web/imports/gayax-content.json'); const t=require('./gayax-web/imports/gayax-terrain.json'); const m=require('./gayax-web/imports/gayax-terrain.manifest.json'); console.log({schema:c.schemaVersion,playableZones:c.playableZoneIds.length,spawnGroups:c.spawnGroups.length,objectSpawns:c.objectSpawns.length,portals:c.portals.length,mobDefinitions:c.mobDefinitions.length,mobs:c.mobs.length,newFields:['legacyProgressionTables','characterSchema','characterReference'].map(k=>[k,!!c[k]])}); console.log({terrainZones:t.zones.map(z=>z.id),counts:m.counts,outputBytes:m.outputBytes,outputSha256:m.outputSha256});"
```

### 8.2 提取 17 Zone 与 Spawn 计数

```powershell
$code = @'
const c=require('fs').readFileSync('gayax-web/imports/gayax-content.json','utf8');
const j=JSON.parse(c);
const mobs=new Map(j.mobDefinitions.map(m=>[m.id,m]));
for(const id of j.playableZoneIds){
  const z=j.zones.find(x=>x.id===id), zd=j.zoneData.find(x=>x.zoneId===Number(id));
  const gs=j.spawnGroups.filter(x=>x.zoneId===Number(id));
  const t={}; for(const g of gs)t[g.type]=(t[g.type]||0)+1;
  const npc=gs.filter(g=>g.type==='SPAWN_NPC');
  const normal=npc.filter(g=>g.linkMobFlag===0&&g.mobs.some(l=>mobs.has(l.mobId)&&l.weight>0));
  const linked=npc.filter(g=>g.linkMobFlag!==0);
  const linkMembers=linked.reduce((s,g)=>s+g.mobs.filter(l=>mobs.has(l.mobId)).length,0);
  const roles=normal.filter(g=>g.mobs.length===1&&Object.keys(g.mobs[0].roles||{}).length>0).length;
  const objOne=gs.filter(g=>g.type==='SPAWN_OBJECT'&&j.objectSpawns.filter(o=>o.spawnGroupId===g.id).length===1).length;
  console.log(id,z.name,JSON.stringify([z.width,z.height,z.grid]),zd.bounds.width,zd.bounds.height,zd.origin,t,gs.reduce((a,g)=>a+g.mobs.length,0),'weighted='+normal.length,'link='+linked.length+'/'+linkMembers,'entities='+(normal.length+linkMembers),'roles='+roles,'objOne='+objOne);
}
'@
node -e $code
```

### 8.3 核对源地形覆盖与 321/322 修复产物

```powershell
$root='C:\Users\hyc\AppData\Local\Temp\gayax-re\server\home\game\newworld\zoned'
$dst='gayax-web/imports/gayax-server/zoned'
Get-ChildItem -LiteralPath $root -Filter 'height*.raw' | Sort-Object Name | Select-Object Name,Length
Get-ChildItem -LiteralPath $root -Filter 'tinfo*.raw' | Sort-Object Name | Select-Object Name,Length
Get-FileHash -Algorithm SHA256 -LiteralPath "$root\height321.raw","$root\tinfo321.raw","$root\height322.raw","$root\tinfo322.raw","$dst\height321.raw","$dst\tinfo321.raw","$dst\height322.raw","$dst\tinfo322.raw"
node -e "const m=require('./gayax-web/imports/gayax-terrain.manifest.json'); console.log(m.counts,m.outputBytes,m.outputSha256,m.inputs.map(x=>x.zoneId).join(','));"
```

### 8.4 核对 Mob 与刷点统计

```powershell
node -e "const j=require('./gayax-web/imports/gayax-content.json'); const m=j.mobDefinitions; console.log({mobs:m.length,names:j.mobs.length,withDrops:m.filter(x=>x.drops.length).length,drops:m.reduce((a,x)=>a+x.drops.length,0),hpMin:Math.min(...m.map(x=>x.resources.hp)),negRun:m.filter(x=>x.runSpeed<0).length,negDelay:m.filter(x=>x.delay<0).length}); const refs=new Set(j.spawnGroups.flatMap(g=>g.mobs.map(x=>x.mobId))); console.log({links:j.spawnGroups.reduce((a,g)=>a+g.mobs.length,0),refs:refs.size,unreferenced:m.filter(x=>!refs.has(x.id)).length});"
```

### 8.5 重建并核对底图与 `.tob` 导入

```powershell
cd gayax-web
node scripts/import-gayax-client-map.js
node --test --test-reporter=spec test/client-map.test.js
```

期望：39 个 `.tob`、14,455 条记录、462,560 字节；Zone 410 `base410.png` 1,239,069 字节、1024×1024 RGB，`base410.dds` 699,192 字节、DXT1/11 mips；3 项定向测试通过。详细证据与产物哈希见 [CLIENT-MAP-ASSETS.md](../CLIENT-MAP-ASSETS.md)。

### 8.5.1 重建地表 detail/decal/lay 归档

```powershell
cd gayax-web
npm run import:client-detail
node --test --test-reporter=spec test/client-detail.test.js
```

期望：30 个 Zone detailinfo（3,000 行）、268 张 detail DDS（137 张被引用）、76 张 decal DDS、19 张 lg DDS 与 3,000 个 `lay` 区块；`client-detail` 11 项 + E54 `client-detail-runtime` 2 项定向测试通过，浏览器建筑/地表 **13/13**、植被/散布 **19/19**。字段、双 UV、材质槽、候选 A 与证据边界见 [DETAIL-LANDSCAPE-LAYERS.md](../DETAIL-LANDSCAPE-LAYERS.md)。

### 8.6 核对 15,621 个初始活动实体与重生运行时

```powershell
$code = @'
import { createZoneMobRuntime } from './gayax-web/src/mob-runtime.js';
import { GAYAX_PLAYABLE_ZONE_IDS } from './gayax-web/src/game-data.js';
const rows=GAYAX_PLAYABLE_ZONE_IDS.map(id=>createZoneMobRuntime(id,{random:()=>0.5}).stats);
const sum=key=>rows.reduce((total,row)=>total+row[key],0);
console.log({
  zones:rows.length,
  sourceGroups:sum('sourceGroups'),
  weightedNpcGroups:sum('weightedNpcGroups'),
  linkMobGroups:sum('linkMobGroups'),
  linkMobMembers:sum('linkMobMembers'),
  spawnableGroups:sum('spawnableGroups'),
  materialized:sum('materialized'),
  withRoles:sum('materializedWithNpcRoles'),
  withoutRoles:sum('materializedWithoutNpcRoles'),
  skippedNonNpc:sum('skippedNonNpc'),
  skippedNoMobLink:sum('skippedNoMobLink'),
  rule:rows.find(row=>row.sourceGroups>0).selectedRule,
});
'@
node --input-type=module -e $code
```

期望输出 `sourceGroups: 16629`、`weightedNpcGroups: 15308`、`linkMobGroups: 98`、`linkMobMembers: 313`、`spawnableGroups: 15406`、`materialized: 15621`、`withRoles: 541`、`withoutRoles: 15080`、`skippedNonNpc: 1201`、`skippedNoMobLink: 22`、`rule: "weighted-single-or-linkmob-full"`。

### 8.7 核对 `zoned` ELF 符号

先核对 SHA-256：

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath 'C:\Users\hyc\AppData\Local\Temp\gayax-re\server\home\game\newworld\zoned\zoned'
```

函数级复现需使用能读取 ELF32 `.symtab` 的工具（如 Linux `nm -n` 或现有 Ghidra 工程），按第 6.2 节地址核验任意符号；刷怪选择、LinkMob、重生与落点已按地址复核，其余未恢复公式仍不预填。

---

## 9. 审计结论与后续优先级

1. **导入一致性修复已落地**：本轮审计发现的 321、322 漏导已修复，4 个 raw 已复制并重建 `gayax-terrain.json`；当前为 13 区、24,442,765 高度采样、14,713,287 禁止格，输出 231,287 字节、SHA-256 `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd`。后续保持回归校验，并继续明确 220、320 仅 height、120、520 无源。
2. **真实地图地表层已进入 WebGL**：Zone 410 的 `base410.png/dds` 与 39 个 `.tob` 保持归档/原始展示；30 个数字 Zone 的 detailinfo/detail/decal/lg/lay 已统一归档，E54 候选 A 已接入现代底图 mosaic。E59 环境归档恢复为 625 网格/1,233 PNG、6,108 可绘制散布与 5,649 经典植被，6,136 条散布旋转全部解码，`type6` 10 条分类为 portal 诊断、`type10` 636 条分类为颜色/效果实体；SwiftShader Chromium 环境/地表 13/13、植被/散布 19/19。下一步仍需恢复 `.tob` type 100/101/102/103 的实例语义、`.tob`/`ObjectSpawn → TObjects/Object` 映射与像素级 UV/轴方向验证，并确认固定管线精确 `ColorOp/AlphaOp`、decal RGB、`lg` 用途、碰撞、动画、阴影与六区全景布局；当前不宣称完整或逐像素原版地图还原。
3. **NPC 刷怪运行时已落地**：15,308 个普通组按累计权重单选 1 名，98 个 LinkMob 组全量生成 313 名成员，共 15,621 个初始实体（541 带原表职能、15,080 未标）；圆内落点、秒级死亡计时与整组重生、6 秒刷新检查及 512 空间桶动态增删进入 Web 与测试。对象组（1,174）与 ITEM 组（27）仍等待 Object/ItemSpawn 定义。
4. **已关闭与仍存数据缺口**：105/106 原版角色/怪物模型包可渲染（`m1100` 为空模型），95 种 `model` 映射全部闭合；客户端 `TObjects` 已全量归档并导出陈设资产，三村 25 个临时陈设已完成 WebGL 渲染验收（`village-props` 11/11，无碰撞/阻挡）。仍缺 `battle_pattern_bone_dragon.txt`、服务端 Object/ItemSpawn/MoneySpawn、`.tob` type 10/100 与 `.tob`/`ObjectSpawn → TObjects/Object` 实例映射及原版场景布局。服务 NPC 的 `NPCSay`/`Goods` 已接入，但 `Merchant`、`NewQuest/NewQuestStep` 行数据仍缺失。
5. **继续函数级公式与接线工作**：`PatrolNode` 巡逻与 hybrid Mob AI 已落地，E49 已接入 MET 范围缩放、初始仇恨/衰减、LinkMob 8 槽与状态清理；E54 增加 Lv.<20 被动、低级 LinkMob 跳过、手攻 `0.08` / AC `0.05` 缩放与脸部贴图、自动触发区、移动插值。剩余优先顺序为接入 `checkNpcAggro2` 运行时映射、按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链与 16 Art 槽位、`get_hate_hv_mod_final` 全字段 -> `relocate_spawn_on_tinfo`/动态阻挡与水体高度 -> 怪物技能 -> 原版精确战斗/技能/掉落/经验公式 -> 物件/物品刷点与完整 NPC/任务业务。

