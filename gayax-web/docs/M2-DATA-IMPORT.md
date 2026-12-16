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

当时 M2 验收为 15 项通过。历史全量基线：E44 为 **42 个测试文件、220/220 通过**，技能证据分类轮为 **48 个测试文件、248/248 通过**，上一轮为 **48 个测试文件、249/249 通过**；当前最终全量 Node 回归为 **51 个测试文件、274/274 通过、0 失败、0 跳过**（含 E49 `mob-ai-exact` 14 项与 `mob-ai-runtime-exact` 6 项）。后续覆盖已扩展到 `ZoningPoint` 归档与组合区映射、地形/客户端包、角色/怪物资源、KF 动画与骨骼蒙皮、建角、刷点重生、`PatrolNode`/hybrid Mob AI、18 边/36 门逐站传送、战斗成长、动态颜色与 GPU 乘法近似、武器/盾牌骨架挂接、技能运行时分流、NPC 商店与任务事务等链路。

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

## 当前增量快照（2026-12-16）

- 输出：`imports/gayax-content.json`，schema v6
- 大小：31,018,491 字节
- SHA-256：`f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`
- 地形：13 区，24,442,765 高度采样、14,713,287 静态禁止格
- 刷点：15,621 个初始活动实体（15,308 普通组 + 98 LinkMob 组/313 成员），541 带职能 / 15,080 未标，支持整组重生
- 巡逻与 AI：`PatrolNode` 1,829 节点 / 229 路径 / 190 引用刷点全部命中；hybrid 主动索敌/追击/攻击、受击、死亡锁与安全复活已接入；E49 接入 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减与 LinkMob 8 槽求援
- NPC/商店/任务：NPCSay 21 组 / 269 条中文源文本 / 正概率槽位 99 个已解析（缺 `1005101`）；Goods 2,783 条 / 119 个 MerchantID，Merchant 21 有 24 项；`QuesterID 1–10` 共 10 个实体均在 Zone 199。`Merchant`、`NewQuest`、`NewQuestStep` 原始数据行缺失，成交价与三杀任务均标 `web-replica-temporary`
- ZoningPoint 与传送门模型：从原只读 VMDK/MySQL 归档 `ZoningPoint.{frm,MYD,MYI}`、provenance 与 `imports/gayax-zoning-points.json`（110 条原始记录 / 63 字节定长行 / 17 字段；236,956 字节，SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc`），恢复活跃子图 17 条双向边 / 34 条有向记录。当前可玩图有 17 节点、18 条无向边、36 个有向门：17 条直接来自 `ZoningPoint`，第 18 条 `499↔410` 来自组合区 499 → 子区 410 的成员映射，`webDerivedEdges=0`。已删除旧错误边 `199↔131` 和无证据边 `410↔599`，新增 `121↔131`、`199↔299`、`299↔399`、`199↔599`。`199→599` 需物品 2031 `[票]赤色沙漠之岛`，`599→199` 需 2030 `[票]荷雷森港口`（`needItemType=2/disappear`）；Web 当前为 `web-replica-temporary-allow-without-enforcing-or-consuming`，临时放行且不扣除。6 个原版 Portal 锚点门使用 `es_portal`（494 顶点、428 三角、2 张 PNG），30 个 Web 实体门位使用 `ge_portal`（497 顶点、782 三角、2 张 PNG；Zone 199 为 1+5）；模型 JSON 404 时回退程序化门并记录 `PORTAL_MODEL_NOT_FOUND`。Node 已沿 36 门遍历回起点；本轮新拓扑 Chromium 门模型 **9/9**（JSON 11,856 B / SHA-256 `9d47731d29037c2dea7ffc3ff01c306345b62f771486309c6fb07501abb4153a`）、实体门复跑 **7/7**（JSON 497,201 B / `DAD5CC42648D48DA7D8FF3CD2A38E7A8B6BFCA162097A0D7E6378F01ADA4AD83`，MD 614 B / `F0C5C9AFF1C974D4CBDAF40A65988D8AA5ECCAC48108057136D3FEB830F8AE6F`）；UV/动画控制器、精确碰撞/动态阻挡及 `do_event_teleport` 未恢复。
- TObjects 与陈设：`imports/gayax-tobjects.json` 已全量只读归档 28 个 GRS、5,029 个条目、757 NIF、1,911 PNG、2,160 DDS、139 SPT、14 TXT、48 GOB，`TOBJECTS_JOIN_UNRESOLVED`；据此导出 14 个共享陈设资产、4 个源包、35 张 PNG、89 个带贴图子网格、6,135 顶点、5,475 三角（444 个无基础槽贴图子网格跳过），为三村形成 25 个 `web-replica-temporary` 临时实例（9/8/8，`collisionApplied=false`、`blocksMovement=false`）。三村陈设已真实绘入 WebGL 并通过新拓扑 `village-props` **11/11**（`status=passed`）：Zone 199/299/399 渲染 8/7/7 个模型，实例命中 9/9、8/8、8/8，实体门 6/6、6/6、5/5，全部 `hasGpu=true`，网格/PNG 请求 200；正常/降级 720×450 差分为 `144,278/324,000=44.53%`（差≥12）、`107,350/324,000=33.13%`（差≥28）、平均绝对通道差 28.00；拦截 8 个模型为 404 时 Zone 199 9/9 实例安全跳过并记 `VILLAGE_PROP_MESH_NOT_FOUND`，WebGL 上下文丢失 1307 ms 重建且无额外 GPU 请求，移动端 390×844 仍命中 9/9。报告固定为 JSON 117,143 B / SHA-256 `c984a1e6694db1583863c175614aca741527d65ef7904fbf2dd0606a933a99a1`、MD 2,041 B / SHA-256 `a8f19a960485a2127c6a4a4631ed3c65ec7ff691ba0f61ff87229800d877f3b2`；落点仍非原版布局，`ObjectSpawn` join 未闭合。
- 统一环境与经典植被（R-031）：`scripts/import-gayax-environment.js` 从 39 份 TOB、48 份 GOB 及 `trees/grass/trees_png/grass_png` 生成 `imports/gayax-environment.json`（40,231,720 B，SHA-256 `1080330493efd9f8fc9f7add6b52cd67cb156342c1f2cd10da7ae431bf061e63`），包含 364 网格（278 建筑 + 86 植被）、727 PNG、7,211 子网格、405 材质色子网格、593,983 顶点、432,642 三角。默认 `UseRealTree=false` 树 5,456、草 193；`type7` 3,409 映射 + 79 回退，Zone 199 四条 `type0 id=41–44` 越表保持 unresolved。六区树/草为 `199=1593/14`、`299=1072/104`、`399=842/75`、`410=9/0`、`499=1812/0`、`599=128/0`。有真实 `environmentScene` 时三村临时陈设让位。定向 Node **39/39**；建筑 Chromium **10/10**（199/299/399 绘制 `62/29/18`，JSON 529,742 B / `afffe685dc525cad2b057d538107406f2e47f35dc767b909a5bd1fa650c5ac19`）；植被 Chromium **12/12**（199/299/499 绘制 `106/56/10`、材质色 `106/54/10`、draw calls `1902/1760/1000`，JSON 371,206 B / `cff4bd71a017cd0870b7c285664c3ed77486c80623a1177f1fc4bf8358b5f142`）。`SPT/SpeedTree`、268 DDS 映射、`type3/4/6/10`、碰撞、动画与阴影仍未完成；详见 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md)。
- 技能分类：65 条 Skill 全有 `skillRuntime`；42 条原表开放记录为 23 主动 + 13 被动 + 3 系谱 + 1 未确认 `62` + 2 系统专用 `79/80`，可学习 40；23 个主动映射仍为 `web-replica-temporary`，不可施放技能稳定返回 `SKILL_EFFECT_UNRESOLVED`。
- 当前 Node 定向验证：全量 **51 文件 274/274**（含 E49 Mob AI 新增 20 项）；传送 5 文件 **21/21**（`portal-gates` 4、`zoning-points` 4、`travel-network` 6、`travel-route` 3、`gameplay-teleport-integration` 4）；技能证据分类 6 文件 **35/35**；外观/武器定向 6 文件 **30/30**；`world-renderer` 16/16、`dynamic-color-rendering` 4/4。Chromium 独立历史基线：技能 UI 12/12、M6 11/11、M8 9/9，M7 已按 E49 复跑 9/9；新拓扑：技能证据 12/12、门模型 9/9、实体门 7/7、工作台归档 12/12、三村陈设 11/11、三国逐村 7/7、主线修复 9/9、M5 全流程 16/16，合计 83/83 断言通过（三国逐村/实体门/主线修复/M5 已按 2026-12-16 E49 复跑更新，M5 为现行复跑）；主流程浏览器/网络/服务端错误均为 0，`portal-models` 与 `village-props` 的 404/回退分支为测试主动注入的预期诊断。
- 在线复核：正式 `3000` 当前源码可访问，`/api/health` 返回 17 个可玩世界；`/`、`/workbench` 与 `demo_player` 登录可用；鉴权 `/api/travel-network` 为 17 节点/18 边/17 条直接 ZoningPoint 边 + 1 条组合区映射、`webDerivedEdges=0`；陈设 API 为 14 资产/35 贴图/89 个带贴图子网格，传送门 API 为 2 模型/4 贴图。
- 测试基线：历史 E44 为 **42 文件 220/220**，技能分类轮为 **48 文件 248/248**，上一轮为 **48 文件 249/249**；当前最终全量 Node 回归为 **51 个测试文件、274/274 通过、0 失败、0 跳过**（含 E49 Mob AI 新增 20 项）。
- 详细七系统与 M6/M7 结论：[SYSTEMS-REFERENCE.md](SYSTEMS-REFERENCE.md)、[M6-NPC-SHOPS-QUESTS.md](M6-NPC-SHOPS-QUESTS.md)、[M7-MOB-AI.md](M7-MOB-AI.md)
