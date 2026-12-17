# Gayax Web：技能、装备与角色关联资料审计

首轮审计快照：2026-12-15 18:14（Asia/Shanghai）

> **E59 / C46 当前实施状态同步（2026-12-17）**：本文保留首轮只读取证与各历史轮次记录；涉及“当前 Web”时以本块为准。E59 归档原版 `Art.{frm,MYD}` 3,889 条物理记录（3,888 有效、ArtID 0 占位）、33 个 SkillID、152/153 个 visual ID 与 54 个 RIFF/WAVE（6,999,334 B），六职业默认 Art 为 `1→2011 / 2→5521 / 3→2511 / 4→4111 / 5→1011 / 6→31`、共享 `41→3001`；`combat.event.artPlan` 驱动原版 PNG/WAV 与 `hitAtMs` 延迟跳字，普攻 `-16`、Art 31 火控制 `-20`、visual `65/26/27`、`2,500 ms` 延迟与错误 0 已通过浏览器验证。阶段排期仍为 `web-replica-ordered-fallback`，服务端即时结算，客户端只延迟展示；visual 108（Art `3151..3160`）与 sound `23/55/617/618/619/620` 仍未闭合，`visualstart/visualend` 不解释为 PNG 帧号。装备侧归档保持 **248/248 NIF 可解析、0 unsupported**，`135/189/294/305/307` 静态几何、纹理与挂点，`NiBillboardNode` 过滤 34 个错误特效平面；key `5/6/7/9/10/16/17` 8 个非武器挂点、M9 与 R-046 恢复装备探针均 **10/10**，装备近景 **8/8**。仍保留 `NiPathController` / `NiUVController` / `NiAlphaController` 运行时求值、`weapon_ammo`、条件分支、逐装备轴向/尺度与精确混合边界。现行升级不新增技能点、学习仍消耗 1 点。全量 Node **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=158476.7236`），唯一失败为既有外部 VMDK `1887 B ≠ 1909 B`。详见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](../R051-ART-RUNTIME-WORLD-FIDELITY.md)。
>
> **E57 / R-049 历史实施状态同步（2026-12-17）**：E56 战斗反馈按 `magic_png.grs` 的 `B-inferred` 候选帧闭包多帧回放（`0176 → 0176_01`、`0074 → 0074_01`），延迟爆点在出现首帧后才推进。E57 已归档 `art.dat`（3,899 槽 / 3,888 非占位）与 `spellsound.txt`（109 条 `effectSourceId → WAV`），当轮 Skill/Art/Magic/EffectSource 映射与 `playbackTiming` 为 `not-evidenced`；装备侧归档达到 **248/248 NIF 可解析、0 unsupported**，五个控制器模型恢复静态几何、纹理与挂点。当轮全量 Node **453 tests / 452 pass / 1 fail**（`duration_ms=241668.7713`），唯一失败为既有外部 VMDK `1887 B ≠ 1909 B`。详见 [R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md](../R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md)。
>
> **E56 / R-046 历史实施状态同步（2026-12-16）**：装备 key `5/6/7/9/10/16/17` 的 8 个非武器挂点接入统一 GPU 姿态管线，附件探针 **10/10**（GPU 附件 `2 → 10 → 2 → 10`）；当轮全量 Node **441 tests / 440 pass / 1 fail**，E57 已把五个控制器 NIF 静态恢复并推进全量到 453/452/1。详见 [R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md](../R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md)。
>
> **E54 历史实施状态同步（2026-12-16）**：E54 增加 11 个玩家模型、39 张脸页 (`textureId = 256 + (model - 1) * 16 + face`，仅替换 `Head` 槽)、角色删除、HP 跑速表 `50/70/84/100` 与 20 Hz 权威移动/120 ms 插值；`client-entry-flow` **17/17**（移动 `100.36` 单位/秒、删角成功、重登恢复 `(3602,1531)`）。E54 当轮最终全量 Node 为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=302995.0656`，唯一失败仍为既有 VMDK 描述符 `1887 B ≠ 1909 B`）；E54 当轮环境归档 607 网格/1,208 PNG，建筑/地表 **13/13**、植被/散布 **19/19**。E52 14/14 与 339/338/1、E49 51/274 等均为历史。
>
> **E52 历史实施状态同步（2026-12-16，统一名册与 3D 舞台轮）**：原客户端以专用测试账号 `gayaxweb01` 实跑登录、公告/选服、三页建角、创建 `aegis` 并进入兰蒂；旧服务端仅经 SSH CLI 只读查日志/数据库，未操作虚拟机 GUI。建角起点为图本萨/维奥瓦/兰蒂，支持种族推荐与显式改选；本次动态只证实 `301→399`，旧区批量映射与 `CreateLocID` 投影仍为 `B-inferred`。Web `starterVillageId` 可选：未传按种族 `Realm` 推荐，显式传入可覆盖三国任一村，拒绝 `worldId`/客户端坐标/非法村，实际选择持久化到 `initial_state_json.origin`。主入口 `/` 为统一角色名册与 3D 舞台；`POST /api/character-preview`、`GET /api/characters/:id/stage`、舞台复用真实蒙皮/装备贴图/武器挂骨，保留 `terrain-only` 边界。E52 最终 `client-entry-flow` **14/14**、全量 **339/338/1**、E51 **327/327** 均为历史基线。
>
> **E49 历史实施状态同步（2026-12-16，精确 Mob AI 兼容接入轮）**：本文保留首轮只读取证的原始发现与证据边界；其中把“当前 Web”描述为尚未接入的段落属于当时状态，已由后续实现覆盖。统一内容快照现为 **schema v6、31,018,491 字节、SHA-256 `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e`**；传送拓扑另用 `imports/gayax-zoning-points.json`（110 原始行，236,956 字节，SHA-256 `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc`）。当轮测试口径：历史 E44 为 **42 个测试文件、220/220 通过**，技能分类轮 **48 个测试文件、248/248 通过**，上一轮 **48 个测试文件、249/249 通过**；E49 当时全量 Node 回归为 **51 个测试文件、274/274 通过、0 失败、0 跳过**，含 E49 新增 `mob-ai-exact` 14 项与 `mob-ai-runtime-exact` 6 项。
>
> E49 当轮 Web 已用 `CharBaseStatus`、64 组种族×职业资源、默认装备/技能/法术书/快捷栏与阵营归档完成真实建角，并曾强制三国固定 `starterVillageId`（E52 已改为推荐+显式覆盖并保留 `origin`）；装备校验覆盖槽位、需求等级、种族、职业与双手互斥，武器/护甲/属性/资源加成进入战斗面板并随装备/卸下主动推送；技能可按原版职业等级门槛消耗 1 点学习并施放，击杀可掉落真实 Item、获得经验/金币并升级。真实 Merchant/Quester NPC 的闭环为 21 条 NPCSay 定义、269 条中文源文本、2,783 条 Goods 商品（119 个 MerchantID）、真实台词展示、商店买卖事务和一条 `web-replica-temporary` 三杀试炼任务；游戏内 M6 独立历史基线 Chromium 11/11，新拓扑工作台证据归档 **12/12**（含 49 项 Zone 档案与 18 边/36 门网络）；M7 接入真实 `PatrolNode` 巡逻与 hybrid Mob AI，E49 已接入 MET 精确范围缩放、10 点初始仇恨、60 tick 衰减、LinkMob 固定 8 槽受击求援及仇恨/接敌标记清理，六态状态机仍为 Web 编排层，按最大仇恨重选目标、普通求援事件队列、wimpy/flee、MET 施法链/16 Art 槽位与怪物技能尚未闭合；M8 接入 95 个 KF 动画束、1,191 个蒙皮 primitive 与 WebGL2 骨骼调色板，Chromium 9/9、工作台 6/6，像素可见性 261,373/360,000（72.6%）；新拓扑三村陈设 `village-props` **11/11**、逐村 `tri-village` **7/7**。
>
> M9/E44/E56/E57 已将 `ItemBase` 外观位域、32 槽 lookcode、22 视觉槽、26 项 primitive 预设、三套颜色表、`0x30/0xaf`、武器/盾牌挂点及 key `5/6/7/9/10/16/17` 的 8 个非武器挂点部分落地：248 个 Item NIF（E57 起 **248/248 可解析、0 unsupported**）、112 张 PNG；武器与附件浏览器探针均 10/10，非武器 GPU 附件 `2 → 10 → 2 → 10`，`135/189/294/305/307` 已恢复静态几何。`NiPathController` / `NiUVController` / `NiAlphaController` 运行时求值、`weapon_ammo`、未知/条件 key 分支与逐装备轴向/尺度仍保留；原版 replace/multiply/diffuse 精确混合、索引 0 与基础预设 `runtimeApplied: false` 边界不变。
>
> **E49 历史传送口径**：当时为 17 节点/18 边/36 个可见门，6 `es_portal` + 30 `ge_portal`，旧 `portal-gates` 7/7、`portal-models` 9/9。E54 改为 36 方向不可见 `triggerBox` 自动换图、命中点 + `delta` 投影、零可见门模型；`499↔410` 是成员矩形/220 单位带 Web 近似，E54 当轮 `portal-gates` **6/6**、`gameplay-teleport-integration` **4/4**，零可见门模型继续有效。`TObjects` 归档与三村陈设 11/11 仅作回退历史，E54 当轮由 607 网格/1,208 PNG 环境驱动建筑/散布/植被；E59 建立并沿用至 E60 的环境为 625 模型/1,233 PNG，6,136 条散布旋转全解码，`type6` 10 条为 portal/fire 诊断且不生成可见门，`type10` 636 条为颜色/效果实体。
>
> 技能运行时、外观与定向基线见下方增量段。仍未恢复/接入的是原版精确战斗/技能效果/掉落/击杀经验/升级公式、技能升级与经验/点数消耗、耐久/强化/附魔/消耗品/袋子容量/物品实例、`weapon_ammo`、不支持模型、非武器 key 附件、`TObjects` 装备 join、基础预设最终合并、NPC 装备外观，以及 `Merchant` 与 `NewQuest/NewQuestStep` 的缺失数据行。
>
> **技能运行时增量（2026-12-16）**：已移除 `DEFAULT_SKILL_EFFECT` 与未映射主动技能的默认伤害回退。65 条 Skill 的运行时分类由 `GAMEPLAY_RULES.skillRuntime` / `getSkillRuntimeState()` 统一输出：23 个显式主动映射保持可施放，仍为 `web-replica-temporary`；42 个开放记录排除 79/80 后，40 个可学习记录 = 23 主动 + 13 被动 + 3 系谱 + 1 未确认；不可施放技能稳定返回 `SKILL_EFFECT_UNRESOLVED`。历史技能定向 6 文件 **35/35** 与 Chromium **12/12** 保留；E54 最终全量 Node 为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=302995.0656`，唯一失败仍为 VMDK 描述符漂移）。

本报告只记录可由当前文件、FRM/MYD、SQL dump 与源码直接核验的事实，不把字段名猜测成已上线规则。证据等级沿用知识库约定：

- **A-确认**：原始文件字节、解析结果、SQL 定义或当前源码直接证明。
- **B-推断**：结构或数值模式高度吻合，但尚未恢复调用方，不作为玩法事实。
- **C-待验证**：当前证据不足，禁止据此补写公式。

当前统一内容目录为 `gayax-content.json` schema v6（首轮审计时为 schema v5，后续章节保留该历史口径）：

| 属性 | 值 |
| --- | --- |
| 大小 | 31,018,491 字节 |
| SHA-256 | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` |
| 生成时间 | `2026-12-15T14:49:33.431Z` |
| 技能名 / 技能定义 | 594 / 65 |
| Item 名称 / Item 定义 | 10,059 / 11,761 |
| 角色成长表 | `levelTables`: `hp` `mp` `sp` `expGuideline`；`growthTables`: `hpRegen` `mpRegen` `spRegen` `warExp` `skillExp` `skillPoint` |
| 进度与角色参考 | `legacyProgressionTables`: `levelDef` 100 / `warlevelDef` 201 / `skillDef` 1,001；`characterReference`: 8 种族 / 8 职业 / 3 性别名；`characterSchema`: 47 表 / 0 INSERT |
| NPC / 经济 | `NPCSay` 21 定义；269 条中文文本；正概率槽位 100、已解析 99；`Goods` 2,783 行 / 119 MerchantID |

## 1. 结论摘要

- **技能名称与技能定义是两套 ID 空间。** `string_skill.txt` 有 594 条 `(nameId, name)`，ID 为 2000–2719；MySQL `NewWorld.Skill` 有 65 条 `SkillID`，范围为 1–63、79、80，通过 `Skill.name` 引用名称表。65 条引用的 `nameId` 全部命中，无悬空引用。
- **Skill 表只提供课程/职业门槛信息，不提供技能效果公式。** 可确认字段是 `SkillID`、`name`、`class`、八个职业各自的 `min_learnlevel` / `max_skilllevel` / 描述、`iconid`；没有冷却、施法时间、消耗、伤害、范围、前置技能或点数消耗列。
- **未闭合技能已按证据分类，禁止默认伤害猜测。** 当前实现只对 23 个显式 ID 使用 `web-replica-temporary` 主动效果；被动、系谱与未确认技能可保留原表学习记录，但不会改变属性或生成主动伤害。证据等级区分 A、`B-inferred` 与 `web-replica-temporary`，具体边界见 3.6。
- **技能经验与点数存在真实表链。** `skill_exp.txt` 的 1,000 个 `skill_exp` 值与 `CharDev.skill_def` 的 1–1000 级 `skill_point` 100% 相等；`skill_def.skill_sum` 满足 `skill_sum[1] = 0` 且第 2 行起 `skill_sum[N] = skill_sum[N−1] + skill_point[N−1]`（1,001/1,001 行一致）。但公式、消耗与应用位置仍未恢复。
- **Item 有 11,761 条、97 个原始列，其中 9,168 条带非零装备槽掩码。** 可验证的装备槽只有 18 种非零掩码模式，涉及 22 个槽标签；`chest` 与 `legs` 标签从未出现在数据中，`weapon_ammo` 仅 1 条。
- **Item 中存在大量零值或占位列，不能按“有列名即有效”。** `max_durability`、`set_number`、三类加成、五类元素伤害、三项饮食/酒精字段、`spell_type/spell_id` 在全部 11,761 行均为 0；`attack_type` 全部为 `n/a`（11,760 条）或空值（1 条）。
- **装备与技能存在 12 条可解析引用。** 12 条均为 `gather` 工具，引用 `SkillID` 6/7/8，对应“匕首技巧/剑技巧/斧技巧”，每条 1 个加成，值均为 1/4/7/10；引用闭合，但工具类型与技能名之间的业务语义仍需原服务端调用点确认。
- **原版进度/建角资料已被 Web 运行时消费，但原版公式仍有缺口。** 当前内容层在 schema v6 中保留 `exp_guideline` 200 行、三份 `CharDev` 进度 SQL、`characterReference` 与 `characterSchema`；Web 另以 `gayax-character-init.json` 归档 `CharBaseStatus` 八行、64 组资源公式、默认物品/技能/法术书/快捷栏、阵营与五个 `CreateLocID`。建角与升级已消费这些资料；击杀经验、满资源恢复与 23 个显式主动技能效果映射仍为 `web-replica-temporary`；现行升级不奖励技能点、学习技能仍扣 1 点，原版升级/结算函数未完全恢复；未映射技能不再回退为默认伤害。
- **角色、技能、装备与成长持久化已在 Web 接通。** `CharDev.sql` 的 47 表仍是历史 schema 参考（无行数据）；当前 SQLite 已保存真实种族/职业/性别、五维、HP/MP/SP、经验/金币/技能点、已学技能、装备/背包、任务与位置，并支持事务化建角、击杀奖励、装备/卸下、技能学习和任务领奖。未恢复项仍包括物品实例/耐久、完整 `IChar*` schema 与完整原版换装；E40/M9/E44/E56 已接入装备驱动的 32 槽 lookcode、互斥 primitive 轮廓、真实装备 PNG、`weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 骨架挂接，以及 key `5/6/7/9/10/16/17` 的 8 个非武器 Dummy 挂点（`web-replica-temporary` / `B-inferred`），E41 的 73 条/19 块基础预设仅为 B 级候选归档且 `runtimeApplied: false`，`weapon_ammo`、不支持模型、未知/条件 key 槽、`TObjects` 装备 join（资源已全量归档）与服务类/特殊 NPC 完整换装仍待完成。动态颜色方面，非零颜色索引已接入 WebGL 片元着色器乘法近似（`web-replica-temporary` / `gpu-multiply-approximation`），原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍为 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。
- **当前库存与装备契约已超过初始槽位校验。** 服务端现校验拥有关系、真实槽位掩码、`compatibleLevel`、种族/职业限制与双手互斥；武器伤害/延迟/射程、护甲、五维和 `hp/mp/vp` 会汇总进战斗面板与资源池，装备/卸下成功后主动推送 `player.updated`。仍未实现耐久、套装、附魔、消耗品使用、袋子容量、物品实例与玩家交易；E40/M9/E44/E56 已上线装备驱动轮廓/PNG、武器/盾牌及 key `5/6/7/9/10/16/17` 的 8 个非武器挂点，但 `weapon_ammo`、不支持模型、未知/条件 key 槽与服务类/特殊 NPC 完整换装仍未闭合。

## 2. 证据来源与导入链路

### 2.1 主证据指纹

下表数字均由 Node.js 对当前文件重新计算。

| 证据 | 大小（字节） | SHA-256 | 可确认内容 |
| --- | ---: | --- | --- |
| `imports/gayax-server/lang/936/string_skill.txt` | 11,805 | `440f765eb498d3bd4483e1d3b2b297ebcde57b13d4ea4626681fa415b61ca6d2` | GBK、CRLF、无表头、594 条技能名 |
| `imports/gayax-server/mysql/NewWorld/Skill.frm` | 10,274 | `34eeccb25fd3025aa43585ec9526d1e57b44a0125b313c790dc49c605c261da8` | 28 列、记录宽 2,087、Skill ENUM/SET 标签 |
| `imports/gayax-server/mysql/NewWorld/Skill.MYD` | 135,655 | `9f914c90ac2d42ab9492143c8155dd9f27581fd79f352301597b6837a2c94e0b` | 65 行有效数据；135,655 = 65 × 2,087 |
| `imports/gayax-server/mysql/NewWorld/Item.frm` | 13,603 | `32f5090fe33d01497642fd02f23b2f5ffcbd49813e4311f22f809f007144eb83` | 97 列、记录宽 882、物品 ENUM/SET 标签 |
| `imports/gayax-server/mysql/NewWorld/Item.MYD` | 10,373,202 | `e9f299fc4878d3609b4f9e586e917a5f422e384377a7803ad6dcb0d5822d2a9c` | 11,761 行；10,373,202 = 11,761 × 882 |
| `imports/gayax-client/lang/936/dats/skill.dat` | 177,900 | `0d92aed79d0f50e1350f82805035892db849cbac714d895463c906b311d74fe7` | 二进制存在；尚未建立已验证记录布局 |
| `imports/gayax-client/lang/936/dats/art.dat` | 11,416,272 | `76209c55725cf465e5ffd7dd699c678c656d4c236a2eb7cd6b71e0bb068e015a` | 图集/美术资源存在；尚未与 `iconId`/`arts` 建立映射 |
| `imports/gayax-client/lang/936/strdef.txt` | 17,794 | `90a2d19661d04a86b60ff2ffeee7098556f25ec9b401f6582d465776e7d76692` | 8 种族名、8 职业名、3 性别名及 race/class 源描述；已进入 `characterReference` |
| `imports/gayax-client/lang/936/lookcode.txt` | 1,241 | `1a205618fb76ef83a7353f151b62e666e6e30f55473e8c1ab0b7f75d11ed2bd9` | 8 个职业块、11 个种族外观块；已进入 `characterReference` |
| `imports/gayax-server/exp_guideline.txt` | 2,027 | `431aa51f8e00a4d55168ce7709f4104b97662689d34c6d57d7c6898ee69bcd89` | 200 行等级经验，1–100 有值、101–200 两列为空 |
| `imports/gayax-server/mysql/CharDev/CharDev.sql` | 73,761 | `2f8dfb4dd0c5a23b019288c0dabeda9a252ebe338b4bfd2ea6727a6945962776` | 47 张表的 DDL，0 条 INSERT；`characterSchema` 亦记录 MySQL 版本与 `CharBaseStatus` 缺失 |
| `imports/gayax-server/mysql/CharDev/skill.sql` | 63,983 | `d988541d3f406a17860b29b16a22558fbc59aa25d015f15bf957c2f657f774ec` | `skill_def` 1,001 行；已进入 `legacyProgressionTables.skillDef` |
| `imports/gayax-server/mysql/CharDev/level.sql` | 6,099 | `798aa8dfadc6845db23805eeb9f25a3542a6d821dbb0aadb565539dec03a4295` | `level_def` 100 行；已进入 `legacyProgressionTables.levelDef` |
| `imports/gayax-server/mysql/CharDev/warlevel.sql` | 12,782 | `c37855d172ab317b2a50d1d07722a44a7f77baa9084ab74e9a09c8e77ed80564` | `warlevel_def` 201 行；已进入 `legacyProgressionTables.warlevelDef` |
| `imports/gayax-content.manifest.json` | 9,786 | `e4f1538fcb074b3c1b0d62189aa38fd94e91c773ccb60d0b47f0799d2f68114e` | `generatedAt`、`outputSize`、`outputSha256`、计数与输入哈希和当前产物一致 |

> 关键校验说明：`Skill.MYD` 为 135,655 字节，正好等于 `65 × 2,087`；`Item.MYD` 正好等于 `11,761 × 882`。解析器 `scripts/legacy-mysql.js` 只有在 MYD 长度能被记录宽整除时才会读取，并只接受首字节为 MyISAM 有效状态 `0xff` 的记录。

### 2.2 当前导入链路

- `scripts/import-gayax-content.js:364` 的 `mysqlTableNames` 已包含 `Skill` 与 `NPCSay`；`:451` 从 `string_skill.txt` 解析 594 个名称，`:456` 构造 `skillsById`。
- 首轮审计时 `scripts/import-gayax-content.js:474` 输出 `schemaVersion: 5`；后续第十四轮已升级为 `schemaVersion: 6` 并加入 NPCSay 中文、Goods 与任务证据字段。`levelTables`、`growthTables`、`legacyProgressionTables`、`characterSchema`、`characterReference` 仍保留在统一内容目录。
- `scripts/import-gayax-content.js:75` 的 `parseNumericTsv(..., { allowMissingColumns: true })` 使 `expGuideline` 保留 1–200 共 200 行，缺失列补为 `null`；`:106` 解析三份 `legacy` 进度 SQL；`:129` 汇总 `CharDev.sql`；`:200` 解析 `strdef` / `lookcode` 并在 `:466` 调用。
- `scripts/gayax-mysql-normalizer.js:39` 规范化 Item，`:265` 规范化 Skill，`:437` 输出 `enums.item` 与 `enums.skill`。
- `src/game-data.js:80` 合并 Item 名称与定义，`:110` 合并 Skill 名称与定义，`:61`–`:74` 导出 `levelTables`、`growthTables`、`legacyProgressionTables`、`characterSchema`、`characterReference`，`:150` 按等级取表，`:158` 按槽位掩码解释槽标签。
- `src/reference.js:85` 审计成长表与 `legacy` 表，`:315` 组装参考概览；`/api/reference` 已返回 200 行 `expGuideline`、三张 `legacy` 表、47/0 schema 汇总以及 8 种族 / 8 职业 / 3 性别名参考目录。

### 2.3 成长表、进度 dump 与角色参考

这些表均在 `imports/gayax-server/` 根目录；表中列出的成长文件在首轮 schema v5 中已进入 `gayax-content.json`，当前 schema v6 继续保留：

| 文件 | 数据行 | 列数 | 首行 / 末行样例 | SHA-256 | 当前导入 |
| --- | ---: | ---: | --- | --- | --- |
| `hp.txt` | 200 | 9 | `1 knight=218`；`200 knight=27092` | `28c7918f…fce2df` | `levelTables.hp` |
| `mp.txt` | 200 | 9 | `1 knight=50`；`200 knight=94` | `a3890d2d…2222441` | `levelTables.mp` |
| `sp.txt` | 200 | 9 | `1 knight=70`；`200 knight=171` | `45b0ca06…c78ad2` | `levelTables.sp` |
| `exp_guideline.txt` | 200（1–100 有值；101–200 空值） | 3 | `1 → 12`；`100 → 0/0`；`200 → null/null` | `431aa51f…9bcd89` | `levelTables.expGuideline` |
| `hp_regen.txt` | 200 | 9 | `1 knight=27`；`200 knight=2383` | `18a96e8f…078360` | `growthTables.hpRegen` |
| `mp_regen.txt` | 200 | 9 | `1 knight=5`；`200 knight=5` | `c3048ac0…841001` | `growthTables.mpRegen` |
| `sp_regen.txt` | 200 | 9 | `1 knight=1260`；`200 knight=1260` | `d901f429…f9a43` | `growthTables.spRegen` |
| `war_exp.txt` | 200 | 3 | `1 → 500/10`；`200 → 159532084/31906` | `bded781e…b31beee` | `growthTables.warExp` |
| `skill_exp.txt` | 1,000 | 2 | `1 → 21`；`700 → 3900278946`；`701–1000 → 4294967296` | `8e48b25e…84a6ed` | `growthTables.skillExp` |
| `skill_point.txt` | 30 | 2 | `1 → 1`；`10 → 35`；`13–30 → 1000` | `f33454b3…a2742` | `growthTables.skillPoint` |

三份 `CharDev` SQL dump 已由 `parseLegacyProgressionDump` 统一为 `{ level, point, sum }` 并进入 `legacyProgressionTables`：

| 文件 | 行数（等级范围） | 列数 | `legacyProgressionTables` 键 | 源列 |
| --- | ---: | ---: | --- | --- |
| `mysql/CharDev/level.sql` | 100（1–100） | 3 | `levelDef` | `level_def, level_point, level_sum` |
| `mysql/CharDev/warlevel.sql` | 201（0–200） | 3 | `warlevelDef` | `warlevel_def, warlevel_point, warlevel_sum` |
| `mysql/CharDev/skill.sql` | 1,001（0–1000） | 3 | `skillDef` | `skill_def, skill_point, skill_sum` |

客户端 `strdef.txt` 与 `lookcode.txt` 已进入 `characterReference`：包含 8 个按索引对齐 Mob 枚举的种族、8 个按索引对齐 Mob 枚举的职业、3 个性别名、`sourceDescriptionOrder` 中 race/class 各 8 条原始描述，以及 `lookcode` 的职业/种族外观块与记录数。字段结构和未确认边界见 5.2。

补充差异：

- `exp_guideline.txt` 是 201 个非空物理行（1 行表头 + 200 数据行）：第 101–106 级仍有两个空 Tab 列，第 107–200 级只有 `level` 首列；`parseNumericTsv` 用 `allowMissingColumns: true` 补齐为 `null`，所以 200 行全部保留。
- `skill_point.txt` 的首列表头原文为 `skill level`（含空格），`parseNumericTsv` 保留该键名 `"skill level"`。
- 实际表头中多个文件写 `warkock`（如 `hp/mp/sp`、`*_regen`、`block/evade/miss_prob`），`parry_prob.txt` 写 `warlock`，而 Item/Skill 的 class 枚举写 `warlock`。该拼写差异尚未通过调用方消除。

以下文件真实存在但尚未进入统一目录：

| 文件 | 行 × 列 | 可确认表头/范围 | 状态 |
| --- | ---: | --- | --- |
| `strength.txt` | 100 × 9 | `level`, `none/easy/middle/hard min/max`；值域 0–200 | 未导入 |
| `strength_mod.txt` | 4 × 7 | `consider`, `melee hit`, `magic resist`, `melee/magic damage`, `magic value`, `buff time` 调整 | 未导入 |
| `attack_vs_battle_cast.txt` | 200 × 34 | `level`、列 `-2…30`；值 1–2792 | 未导入 |
| `attack_vs_block.txt` | 200 × 34 | 值 1–200 | 未导入 |
| `attack_vs_evade.txt` | 200 × 34 | 与 `attack_vs_block.txt` 字节相同，SHA-256 均为 `8aa1fd53…cb42af` | 未导入 |
| `attack_vs_miss.txt` | 200 × 34 | 值 1–200 | 未导入 |
| `attack_vs_parry.txt` | 200 × 34 | 值 1–200 | 未导入 |
| `block_prob.txt` / `evade_prob.txt` / `miss_prob.txt` / `parry_prob.txt` | 200 × 9 | 按等级乘职业列 | 未导入 |
| `dual_prob.txt` | 200 × 34 | `level`、列 `-2…30` | 未导入 |
| `dual_delay_mod.txt` | 100 × 101 | `sec_weapon_delay`、列 `1…100` | 未导入 |
| `item_enchant_cost*.txt` | 256 × 17 | `value`、`60001…60016` | 未导入 |
| `item_enchant_value*.txt` | 3–5 × 18 | `dummy`、`cate/grade`、`60001…60016` | 未导入 |

## 3. 技能数据审计

### 3.1 技能名称表：`string_skill.txt`

- 编码为 GBK，`\r\n`，无 UTF-8 BOM；文本共 595 个换行分段，去掉末尾空行后正好 **594 条**数据，无表头。首行直接为 `2000\t火技巧`。
- ID 严格唯一、按升序排列；最小值 2000，最大值 2719，跨度 720；缺失 **126** 个 ID，全部集中在 `2576–2701`。
- 名称仅 **97** 个不同值：
  - 纯 ASCII 数字名称 419 条，其中 `0` 出现 412 次，`1`–`7` 各 1 次。
  - 非数字名称 175 条，其中 `N/A` 9 条。
  - 11 条描述性中文名称各重复 8 次（如剑/斧/钝器/长柄/盾牌/抵挡/躲避/战斗施法/清澈/冒险/运动），`浪人传统` 出现 2 次。
  - 名称长度 1–51 个字符；样例：`2000 火技巧`、`2009 水技巧`、`2045 匕首技巧`、`2468 运动`、`2711 游戏控制(运营者专用)`、`2719 0`。
- 这些数字、`0`、`N/A` 和重复文本是原文件真实内容；不能仅凭文本把对应 ID 判为不存在，也不能当作正式技能名在 UI 中自动过滤，需先确认占位规则。

### 3.2 MySQL `Skill` 表与 `skillDefinitions`

- 原始表：65 行、28 列、固定记录宽 2,087 字节。
- 28 列可分为：
  - `SkillID`（int）、`name`（int，指向 `string_skill` ID）；
  - `class`（SET，9 个标签：`knight, warlock, slaughter, mystic, templar, wizard, rogue, bard, all`）；
  - 八个职业各自的 `*_min_learnlevel` 与 `*_max_skilllevel`（16 列）；
  - `iconid`（int）；
  - 八个职业各自的 `*_description`（8 列，char）。
- `skillDefinitions` 当前规范化字段：`id`, `nameId`, `name`, `iconId`, `classMask`, `classLabels`, `classes.{class}.{minLearnLevel,maxSkillLevel,sourceDescription}`。

可核验统计：

| 项目 | 结果 |
| --- | --- |
| SkillID 范围 / 缺失 | 1–63、79、80；共 65 个；缺失 64–78（15 个） |
| nameId 引用 | 65 个不同 nameId，65/65 命中 `string_skill.txt`，0 悬空 |
| 名称文本 | `N/A` 9 条，其余 56 条为中文名；无空名、无 `"0"` |
| `iconid` | 0 个零值；范围 262400–262553；63 个不同值 |
| `classMask` | 65/65 行均为 256，`classLabels = ["all"]` |
| 职业单元格 | 65 × 8 = 520 格 |
| 非零学习/上限组合 | 78 格（如 `20/8`、`1/10`、`20/30`、`30/30`） |
| `0/0` 组合 | 407 格 |
| `101/0` 组合 | 35 格（疑为不可学哨兵值，C-待验证） |
| 描述为 `"0"` | 404 格 |

按职业拆分原始门槛（“可选”仅按 `maxSkillLevel > 0` 统计，不代表已确认学习规则）：

| 职业 | `maxSkillLevel > 0` 行数 | 这些行的最低 `minLearnLevel`–最高 | `maxSkillLevel` 范围 |
| --- | ---: | --- | --- |
| knight | 12 | 1–20 | 1–30 |
| warlock | 11 | 1–20 | 1–30 |
| slaughter | 10 | 1–20 | 1–30 |
| mystic | 8 | 1–20 | 1–30 |
| templar | 8 | 1–20 | 1–30 |
| wizard | 9 | 1–20 | 1–30 |
| rogue | 9 | 1–20 | 1–30 |
| bard | 11 | 1–30 | 1–30 |

代表样例：

| SkillID | nameId | 名称 | iconId | 关键职业门槛（原始值） |
| ---: | ---: | --- | ---: | --- |
| 53 | 2468 | 运动 | 262482 | knight 20/8；warlock 20/6；slaughter 10/8；mystic、templar、wizard、rogue、bard 均 0/0 |
| 7 | 2054 | 剑技巧 | 262406 | knight 20/8；warlock 20/6；slaughter 20/8；其余五职业 101/0 |
| 6 | 2045 | 匕首技巧 | 262405 | rogue 20/8；其余七职业 101/0；八职业描述均为 `"0"` |

数据语义警示：

1. 所有 65 行的 SET `class` 都是 `all`，但逐职业 `min/max` 明显不同；因此**不能只用 `classMask` 判断可学职业**。
2. `101/0` 与 `0/0` 同时存在，典型地呈现“不可学哨兵 vs 未提供”的两种编码，但尚未找到读取这两个值的函数。
3. 有些行在某些职业有非零 `min/max`、描述却为 `"0"`（例如 Skill 53 的 warlock）；也有 `0/0` 职业仍填写韩文描述。描述列也不能单独作为可选判定。
4. `sourceDescription` 原值为韩文或 `"0"`，尚未做本地化转换；技能名来自中文 `string_skill.txt`。

### 3.3 客户端资源、冷却与未知规则

- `imports/gayax-client/lang/936/dats/skill.dat`（177,900 字节）当前没有解析器，也没有已验证记录数、字段偏移或类型。因此报告不把开头字节或任何启发式布局写作事实。
- `CharDev.sql:843` 的 `ICharRecast` 证实原库有角色冷却状态表：
  - 列：`CharID`, `SpellSkillID`, `TimeLeft`, `ServerID`；
  - 主键：`(CharID, SpellSkillID, ServerID)`。
  - 该表只有 DDL、没有 INSERT；`TimeLeft` 的单位、冷却时长来源、初始化与递减算法均未知。
- `ICharSkill`（`CharDev.sql:868`）为 `CharID` + `v001…v080` + `ServerID`，共 82 列。SkillID 最大到 80 与该 80 列在结构上吻合（B-推断），但没有行数据或映射代码证明 `vNNN` 与 SkillID 一一对应。
- 目前可确认未知、禁止猜写的规则包括：主动/被动效果、伤害/治疗公式、命中与抗性、消耗（MP/SP/物品）、施法时间、动作延迟、公共冷却与单技能冷却、距离/角度/目标、技能等级每级效果、前置与互斥、学习费用、重置、冷却持久化恢复、装备提供的技能加成计算、`proc_skill` 触发。

### 3.4 `skill_exp`、`skill_point` 与 `legacyProgressionTables`

1. `CharDev/skill.sql:11` 的 `skill_def` 有 3 列 `skill_def, skill_point, skill_sum`、1,001 行（0–1000）；自 schema v5 起已将其导入 `legacyProgressionTables.skillDef`，规范化为 `{ level, point, sum }`，当前 schema v6 继续保留。
2. `skill_def.skill_point` 的 1–1000 行与根目录 `skill_exp.txt` 的 `skill_exp` **1,000/1,000 相等**（A-确认）：
   - 1 级 21，2 级 31，3 级 46，…，700 级 3,900,278,946；
   - 701–1000 共 300 行均为 4,294,967,296（出现 300 行重复上限）。
3. `skill_sum` 的累计关系：第 1 行 0，第 N 行（N≥2）满足 `skill_sum[N] = skill_sum[N−1] + skill_point[N−1]`；1,001/1,001 行全部一致（A-确认）。末行累计值 1,625,356,374,279。
4. `skill_point.txt` 是另一张 30 行表（值 1,2,4,8,12,16,20,25,30,35,60,100,1000…），与 Skill 表最大 `maxSkillLevel=30` 在维度上吻合；但是否表示“逐级学习点数费用”尚无调用方证据（B-推断）。
5. `CharDev/level.sql` 的 `level_def` 已导入 `legacyProgressionTables.levelDef`（100 行，1–100）；其 `level_point` 与已完整保留 200 行的 `exp_guideline.txt` / `levelTables.expGuideline` 在 1–99 级全部相等，100 级两者分别为 `4,294,967,296` 与 `0`，存在差异。`expGuideline` 中 1–100 行有完整数值，101–200 行两列为 `null`；`levelDef.sum` 与逐行累计 100/100 一致。
6. `CharDev/warlevel.sql` 的 `warlevel_def` 已导入 `legacyProgressionTables.warlevelDef`（201 行，0–200）；1–200 行的 `warlevel_point` 与 `war_exp.txt` 的 `war_record_exp` 原始数据 200/200 相等。`warlevel_sum` 与逐行累加并不严格相等（200 个可比行中 160 行存在 −2 至 +3 的小幅差值），尚未恢复生成公式。
7. **审计发现并已修复：** 早期 `/api/reference` 曾因 `src/reference.js:93` 使用 `war_lvl`（实际字段为 `war_record_level`）且把 0 级计入 `comparedPointRows`，输出 `pointMatchesAgainstWarExp: 1`（`comparedPointRows: 201`）。现实现已改用 `war_record_level` 并按 1–200 级比较；当前输出为 `warlevelDef` `pointMatchesAgainstWarExp: 200` / `comparedPointRows: 200`、`skillDef` `pointMatchesAgainstSkillExp: 1,000` / `comparedPointRows: 1,000`、`levelDef` `pointMatchesAgainstGuideline: 99` / `pointMismatchLevels: [100]`。`test/content-api.test.js` 已补对应断言。

### 3.5 当前技能 API 边界

> 以下描述为首轮只读审计时状态，保留作证据演进记录；现行运行时与 API 契约见 3.6。

- `GET /api/skills`：登录后可检索、分页返回 Skill 摘要，可按名称、SkillID、nameId 搜索；默认 `limit=20`，最大 100。
- `GET /api/skills/:id`：登录后返回完整 `skill`（含八职业结构与描述）。
- `GET /api/reference`：返回技能/装备、200 行 `expGuideline`、成长表、三张 `legacyProgressionTables` 及其审计，以及 8 种族 / 8 职业 / 3 性别名、`lookcode` 外观计数与 `sourceDescriptionOrder` 参考目录。
- **不存在**学习技能、升级技能、重置点数、使用技能、查询已学技能或冷却状态的 HTTP/WebSocket API；当前角色对象也没有技能状态。

### 3.6 技能运行时证据分类与禁止默认伤害（2026-12-16）

原表 42 个“至少一个职业 `maxSkillLevel > 0`”的记录，与运行时分类严格对账如下：

| 运行时分类 | 数量 | SkillID | 当前行为 | 证据等级 |
| --- | ---: | --- | --- | --- |
| `active`（显式临时映射） | 23 | `18,19,20,22,23,24,26,27,32,34,35,39,41,42,43,45,46,54,55,56,59,60,63` | 可学习、可施放；MP/冷却/射程/伤害或治疗来自 `GAMEPLAY_RULES.skillEffects` | `web-replica-temporary` |
| `passive` | 13 | `6,7,8,9,13,16,17,33,36,44,48,49,53` | 可学习并持久化记录；`attributeEffectStatus = unresolved-not-applied`；不改变属性、不可施放 | A：`7,8,9,13,16,17,33,36,53`；`B-inferred`：`6,44,48,49` |
| `skill-family` | 3 | `57,58,61` | 可保留学习记录；无独立施放效果，返回 `SKILL_EFFECT_UNRESOLVED` | A：`57,58`；`B-inferred`：`61` |
| `unresolved-active` | 1 | `62` | 可保留学习记录；主动/被动归属与公式未确认，返回 `SKILL_EFFECT_UNRESOLVED` | `B-inferred` |
| `system-only` | 2 | `79,80` | 不向玩家开放学习或施放，返回 `SKILL_NOT_AVAILABLE` | A：`80`；`B-inferred`：`79` |

- 计数口径：`42 = 23 active + 18 个未闭合开放技能（13 passive + 3 skill-family + 1 unresolved-active + 79 system-only）+ 80 system-only`。排除 79/80 后，玩家可见可学习记录为 **40 = 23 + 13 + 3 + 1**。
- `GAMEPLAY_RULES.temporary.unmappedSkillFallback` 明确登记默认伤害回退已禁用；`DEFAULT_SKILL_EFFECT` 与旧 `OPERATOR_SKILL_ID` 专用分支已删除。`GAMEPLAY_RULES.skillRuntime` 覆盖全部 65 条定义，未知/未开放记录默认为 `unresolved` 且 `castable=false`。
- `castSkill()` 在随机数调用、MP 扣除、冷却写入与伤害/治疗结算之前检查 `runtime.castable`；不可施放结果含 `code: SKILL_EFFECT_UNRESOLVED`、`skillCategory`、`effectStatus`、`attributeEffectStatus` 与 `diagnostics.guessedDamageApplied=false`。实时 `combat.skill` 在解析目标前执行同一门控，因此不可施放技能不会消耗目标/MP/冷却。
- `skill.learn` 仍按原版职业等级门槛与 1 技能点临时规则保存被动/系谱/未确认技能，但 `publicLearnableSkill()` 与 `skill.learned` 携带 `runtime`；`player.updated.combatStats`、HP/MP/SP 在被动学习前后保持完全一致。
- `/api/skills` 每条结果、`/api/skills/:id`（响应 `{ skill, runtime }`）与 `/api/reference` 技能卡片统一输出分类、证据等级、来源与说明；前端 `public/skill-ui.js` 以 `runtime.castable && skillEffects[id]` 为唯一可施放判定，快捷栏过滤不可施放技能，角色抽屉对被动/系谱/未确认记录不生成“施放”按钮。
- 验证：`gameplay-engine`、`skill-ui`、`multiplayer`、`game-shell`、`content-api`、`gameplay-teleport-integration` 定向 6 文件 **35/35 通过**；Chromium `skill-effects-smoke.mjs` **12/12 通过**，覆盖主动 19 保留施放、学习被动 7 后属性/资源不变且无施放按钮、快捷栏过滤与工作台五类证据展示。该实现没有恢复任何原版技能效果公式，只阻止了无证据猜测。

## 4. Item 与装备数据审计

### 4.1 原始表与枚举

`NewWorld.Item` 有 97 列、记录宽 882、有效行 11,761；ID 无重复，最小值 0，最大值 98,850。

FRM interval 中的真实枚举标签数量：

| 枚举 | 标签数 | 标签 |
| --- | ---: | --- |
| `category` | 13 | `armor, bag, foods, weapon, accessory, artbook, questscroll, hairdye, scroll, gem, gather, itemdye, other` |
| `attribute` | 8 | `lore, no_drop, no_rent, stackable, throwable, nopick, disposable, crafted` |
| `race` | 10 | `woden, pelithian, elf, cyclops, titan, gnome, dwarf, halfling, npcall, all` |
| `class` | 9 | `knight, warlock, slaughter, mystic, templar, wizard, rogue, bard, all` |
| `size` / `max_slot_size` | 5 / 5 | `tiny, small, medium, large, huge` |
| `weapon_type` | 24 | `1hsword, 2hsword, 1hblade, 2hblade, 1haxe, 2haxe, 1hhammer, 2hhammer, 1hstaff, 2hstaff, polearm, spear, bow, crossbow, shield, thrower, throwing, string, pipe, percussion, arrow, bolt, 1hsiege, 2hsiege` |
| `attack_type` | 4 | `n/a, slashing, blunt, piercing` |
| `slot` | 22 | `weapon_L, weapon_R, weapon_2hand, weapon_range, weapon_ammo, ear_L, ear_R, neck, chest, wrist_L, wrist_R, finger_L, finger_R, surcoat, waist, legs, armor_head, armor_shoulder, armor_chest, armor_hand, armor_feet, armor_legs` |
| `luminosity` / `glowing_effect` | 6 / 3 | `no_light, 3m, 5m, 7m, 10m, 15m` / `no_glowing, emit, glow` |
| `art_grade` / `proc_category` | 5 / 5 | `none, single, system, soulbind, random` / `none, combat, equip, inventory, passive` |

规范化字段分组：

- 身份与文字：`id`, `name`, `localizedName`, `sourceName`, `englishName`, `sourceDescription`。
- 分类与限制：`category`, `attributeMask`, `raceMask`, `classMask`, `compatibleLevel`, `weight`, `size`。
- 经济：`cost`, `costReduction`, `lightLastingTime`。
- 武器：`weaponType`, `attackType`, `weaponDamage.{min,max}`, `attackDelay`, `attackRange`。
- 防具：`equipmentSlotMask`, `armorAc`, `maxDurability`, `setNumber`。
- 数值：`stats.{str,mnt,dex,vit,cha,wind,fire,earth,spirit,water,hp,mp,vp}`、`adjustments.{melee,castingDelay,speed}`、`elementalDamage.{wind,fire,earth,spirit,water}`。
- 技能与效果：`skills[].{slot,skillId,adjustment}`、`proc.{id,category,maxCharge,skillId,probability}`、`spell.{type,id}`、`arts[].{slot,id,value}`、`artGrade`。
- 容器/消耗：`foodFillRate`, `waterFillRate`, `alcoholRate`, `slotNumber`, `weightReduction`, `maxSlotSize`。
- 表现与分解：`stringNameId`, `model`, `icon`, `look.*`, `level`, `nameColor`, `decomposeItemId`, `imageFile`。

发现的规范化遗漏：原表第 39、40 列 `luminosity`、`glowing_effect` 及其枚举在 `enums.item` 中存在，但 `normalizeItems` 当前没有输出到 `itemDefinitions`。

### 4.2 名称与数据质量

| 检查 | 结果 |
| --- | --- |
| `string_item.txt` 名称行 | 10,059；ID 1,001–98,850；ID 唯一 |
| 与 11,761 条 Item 定义的 ID 交集 | 10,055 |
| 仅有名称、无 Item 定义 | 4 条：7040、7120、7160、7200 |
| 仅有 Item 定义、无本地化名称 | 1,706 条 |
| 最终 `definition.name` 缺失 | 78 条 |
| `category` 为空 | 15 条 |
| `sourceName` / `englishName` 为空 | 78 / 2,128 条；`englishName === "0"` 有 3,096 条 |
| ID 0 行 | 1 条，`name="0"`、`category="gem"`、`cost=1`、`decomposeItemId=10513` |
| 重复名称样例 | `[Test] Item` 389 次；原始文本占位明显，不能直接作为正式展示数据 |
| `sourceDescription` | 非空 10,003 条，其中 `"0"` 5,154 条、`생산 재료` 4,146 条、`생산아이템` 519 条、空值 1,758 条 |

### 4.3 分类与装备槽覆盖

分类分布（合计 11,761）：

| category | 行数 | category | 行数 |
| --- | ---: | --- | ---: |
| `armor` | 5,772 | `weapon` | 3,265 |
| `other` | 1,042 | `accessory` | 830 |
| `gem` | 592 | `scroll` | 74 |
| `itemdye` | 64 | `artbook` | 41 |
| `hairdye` | 32 | `bag` | 19 |
| `gather` | 15 | `foods` | 0 |
| `questscroll` | 0 | `null` | 15 |

装备槽掩码：

- 非零槽掩码 **9,168** 条，零掩码 **2,593** 条，无高位越界位。
- 单槽 7,824 条、双槽 1,344 条；不存在三槽及以上。
- 共有 **19** 种不同掩码值（含 0），即 **18** 种非零组合。

| 掩码标签组合 | Item 数 |
| --- | ---: |
| `0` | 2,593 |
| `weapon_2hand` | 1,074 |
| `armor_chest` | 976 |
| `weapon_L+weapon_R` | 920 |
| `armor_head` | 901 |
| `armor_feet` | 830 |
| `armor_shoulder` | 798 |
| `armor_legs` | 793 |
| `armor_hand` | 783 |
| `weapon_L` | 500 |
| `weapon_range` | 399 |
| `weapon_R` | 387 |
| `wrist_L+wrist_R` | 163 |
| `neck` | 153 |
| `finger_L+finger_R` | 140 |
| `waist` | 134 |
| `ear_L+ear_R` | 121 |
| `surcoat` | 95 |
| `weapon_ammo` | 1 |

各槽标签出现次数：`weapon_L` 1,420；`weapon_R` 1,307；`weapon_2hand` 1,074；`weapon_range` 399；`weapon_ammo` 1；`ear_L/ear_R` 各 121；`neck` 153；`chest` 0；`wrist_L/wrist_R` 各 163；`finger_L/finger_R` 各 140；`surcoat` 95；`waist` 134；`legs` 0；`armor_head` 901；`armor_shoulder` 798；`armor_chest` 976；`armor_hand` 783；`armor_feet` 830；`armor_legs` 793。

等级限制 `compatibleLevel` 仅 15 个取值：

- 0：4,231；1：1；10：557；20：675；30：703；40：610；50：1,043；60：736；70：716；80：765；90：570；100：352；110：259；120：268；130：275。
- 0 值在本数据中大量出现（既有不可用/无限制可能性，也有测试行）；没有业务规则前不能直接映射成“1 级可用”。

属性/种族/职业 SET 位掩码（仅结构计数）：

- `attributeMask`：非零 5,852、零 5,909；12 种非零模式。主要标签为 `crafted` 3,403、`stackable` 1,273、`lore` 461、`disposable` 354、`lore+no_drop` 232、`no_drop` 67、`nopick` 29。
- `raceMask`：非零 9,855、零 1,906；只有 3 种非零模式：前九个种族位全置 9,493、仅 `all` 位 361、九种族位与 `all` 全置 1。
- `classMask`：非零 9,289、零 2,472；20 种非零模式。最多的是仅 `all` 3,891、`knight+slaughter+mystic+templar` 1,872、`knight+templar` 927、`knight` 550、`knight+mystic+templar` 507、`knight+warlock+slaughter` 458、`warlock+mystic+templar+wizard` 387、八职业加 `all` 338、`knight+slaughter+mystic` 189。

### 4.4 战斗、属性与功能字段覆盖

武器与防具：

| 字段 | 非零/正值数量 | 范围 | 说明 |
| --- | ---: | --- | --- |
| `weaponDamage.min` | 3,226 | 0–202 | 正值与 `max` 正值同时出现 |
| `weaponDamage.max` | 3,226 | 0–247 | 最大值为 Item 1995 `(GM)运营者剑` |
| `attackDelay` | 3,223 | 0–50 | 零值 8,538；3,226 条伤害正值物品中有 6 条为 0 |
| `attackRange` | 2,401 | 0–4,500 | 仅部分武器填值 |
| `armorAc` | 6,254 | 0–990 | 最大值为 Item 299 `헤비아머AC990` |
| `weaponType` | 5,193（15/24 标签） | — | `1hsword` 1,913；`1hblade` 637；`shield` 499；`1haxe` 287；`2hblade` 256；`2hstaff` 222；其余见脚本 |
| `attackType` | 0 | `n/a` 11,760 + `null` 1 | 原表所有有效行均未给出 slashing/blunt/piercing |

`weapon_type` 未使用标签：`2hsword, spear, throwing, string, pipe, percussion, bolt, 1hsiege, 2hsiege`。

Item 数值词条（非零行数，范围）：

| 字段 | 非零 | 范围 | 字段 | 非零 | 范围 |
| --- | ---: | --- | --- | ---: | --- |
| `str` | 1,903 | -3–44 | `mnt` | 1,628 | -10–55 |
| `dex` | 2,453 | -4–80 | `vit` | 2,021 | -2–45 |
| `cha` | 1,287 | -5–41 | `wind` | 170 | 0–50 |
| `fire` | 167 | 0–50 | `earth` | 67 | 0–50 |
| `spirit` | 224 | 0–50 | `water` | 170 | 0–50 |
| `hp` | 972 | -45–1,200 | `mp` | 1,707 | 0–200 |
| `vp` | 1,504 | 0–200 | — | — | — |

以下字段在全部 11,761 行均为 0，**当前没有可导入的差异化数据**：

- `maxDurability`、`setNumber`；
- `adjustments.melee`、`adjustments.castingDelay`、`adjustments.speed`；
- `elementalDamage.wind/fire/earth/spirit/water`；
- `foodFillRate`、`waterFillRate`、`alcoholRate`、`lightLastingTime`；
- `spell.type`、`spell.id`、`proc.skillId`。

其余可确认覆盖：

- 容器：`slotNumber > 0` 19 条（1–10）；`weightReduction > 0` 16 条（1–80）；19 条 `bag` 中仅部分填有扩展容量。
- 成本/重量：`cost` 为 0 的 691 条、最大 100,000,000；`weight` 为 0 的 1,107 条、最大 32.7；`costReduction` 非零 11,687 条（0–100）。
- 外观/资源：`model > 0` 8,423 条；`icon > 0` 10,982 条；`arts` 任一非零的 571 条；`imageFile` 非空 167 条；`decomposeItemId > 0` 7,662 条。
- `proc.id > 0` 356 条；`proc.probability > 0` 253 条；`proc_category` 原始非空分布为 `none` 2,025、`combat` 255、`inventory` 88、`equip` 8、`passive` 8，另有 9,377 条空值。

### 4.5 Item→Skill 引用

- 仅 **12** 条 Item 带 `skills[]`，每条恰好 1 个链接，共 12 个链接；其余 11,749 条为空。
- 引用仅涉及 `SkillID` 6、7、8，分别各 4 条：
  - 6（匕首技巧）：Item 7210–7213，`adjustment` 依次为 1、4、7、10。
  - 7（剑技巧）：Item 7250–7253，`adjustment` 依次为 1、4、7、10。
  - 8（斧技巧）：Item 7220–7223，`adjustment` 依次为 1、4、7、10。
- 12/12 均能解析到当前 `skillDefinitions`，没有悬空 SkillID。
- 这 12 条全部属于 `gather`（采集工具）。已确认名称的样例包括：7210 练习用采矿镐→Skill 6、7251 伐木斧→Skill 7、7221 采集刀→Skill 8；工具语义与所引用技能名并不直观匹配，需原服务端或 `skill.dat` 验证，不能自行重排 ID。
- `proc.skillId` 全为 0；Item `skills[]` 与 `proc` 是否参与战斗或采集计算尚未接通。

### 4.6 典型真实样例

| ID | 名称 | 分类 | 关键可核验字段 |
| ---: | --- | --- | --- |
| 1001 | 刀（Knife / 나이프） | `weapon` | 价格 3,790；重 1.3；`compatibleLevel=20`；掩码 3=`weapon_L+weapon_R`；`weaponType=1hblade`；伤害 17–21；延迟 15；射程 100；`dex+2, vit+1`；分解 401 |
| 20762 | 幻觉服（Robe of Illusion） | `armor` | `compatibleLevel=80`；掩码 262144=`armor_chest`；价格 156,347；重 2.3；AC 23；`dex+20, cha+21, mp+25`；`artGrade=random`；分解 10003 |
| 1254 | 背囊（Backpack） | `bag` | 价格 3,360；重 1；掩码 0；`slotNumber=10`；`maxSlotSize=medium`；不可由当前槽位校验 API 装备 |
| 20747 | 权威王冠（Dignity Crown） | `accessory` | `compatibleLevel=80`；掩码 65536=`armor_head`；AC 10；`mnt+7, cha+3, hp+50, mp+15` |
| 1531 | 高原人之风[昆那传送点] | `artbook` | 价格 69,300；重 0.1；掩码 0；无数值词条 |
| 1695 | 本特希诶特（Burnt Sienna） | `hairdye` | 价格 281；重 0.1；掩码 0 |
| 1669 | 召唤魔法书[牛] | `scroll` | 价格 2,860；重 0.1；`proc.id=10011, category=inventory, maxCharge=1, probability=0` |
| 90051 | -甲- | `itemdye` | 掩码 0；`weaponType=1hsword` 但伤害为 0；描述 `생산용 염료` |
| 7210 | 练习用采矿镐 | `gather` | 掩码 4=`weapon_2hand`；`weaponType=2haxe`；伤害 27–33；`skills=[{slot:1, skillId:6, adjustment:1}]` |
| 20251 | 克鲁特鳄心脏 | `other` | 价格 39；重 0.1；`artGrade=random` |
| 299 | 헤비아머AC990 | `armor` | AC 990（全表最大）；掩码 131072=`armor_hand`；价格 100,000,000 |
| 1995 | (GM)运营者剑 | `weapon` | 伤害 202–247（全表最大）；掩码 4；延迟 8；射程 1,000；`dex+80`；`proc.combat` 100% |

`foods` 与 `questscroll` 两个枚举标签当前没有任何 Item；`gem` 591 条中可选代表为测试行 951（`테스트 젬`，0 属性、0 掩码、0 `proc.id`），报告不凭空挑不存在的宝石。

### 4.7 Item、库存与装备 API 边界

当前读取接口：

- `GET /api/items`（`src/server.js:437`）：登录后可检索/分页；摘要字段为 `id, name, category, compatibleLevel, equipmentSlotMask, equipmentSlots, weaponType, attackType, weaponDamage, armorAc, cost, weight, model, icon`。
- `GET /api/items/:itemId`（`src/server.js:451`）：登录后返回 `getItem` 合并后的完整 Item。
- `GET /api/inventory?characterId=`（`src/server.js:386`）：校验角色归属，返回背包行与本行物品的完整合并定义。
- `POST /api/inventory/equip`（`src/server.js:396`）：
  1. 校验角色归属、背包行存在、`item_key` 能解析到 Item；
  2. 只验证 `getItemEquipmentSlots(item).includes(equipSlot)`；
  3. 清空该角色目标 `equipped_slot` 的旧行，再设置新行。
- `POST /api/inventory/unequip`（`src/server.js:424`）：按 `equipSlot` 清空该槽位。

SQLite 存储（`src/db.js:138` 起）：

- `inventory_items` 字段：`item_key, quantity, slot, equipped_slot, acquired_at, updated_at`；
- `UNIQUE(character_id, slot)` 保证背包格唯一；`UNIQUE(character_id, equipped_slot)` 保证每个精确槽位字符串最多一个物品；
- `addInventoryItems`（`src/db.js:481`）要求调用者额外传入 `{stackable, maxStack}`，不从 `attributeMask` 自动判断；
- `consumeInventoryItem`（`:565`）是内部方法，拒绝消耗已装备行，没有暴露 HTTP 路由；
- `equipInventoryItem`（`:600`）和 `unequipInventorySlot`（`:628`）只读写槽位列。

首轮审计时以下装备规则**未执行**；其中第 1–4、6–7 项已由后续 Web 运行时覆盖，保留原始发现如下：

1. **已实现：** 校验 `compatibleLevel`、`raceMask`、`classMask`；`compatibleLevel=0` 按 Web 临时规则解释为无等级要求。五维的“需求/加成”原版语义仍未闭合，当前只按已导入字段汇总属性，不把负数需求另造公式。
2. **已实现：** 校验 `weapon_2hand` 与其他武器槽的双手互斥；双持、副手、盾牌、远程武器与弹药的完整原版组合仍未全部恢复。
3. **未完成：** 尚未完整执行 `attributeMask` 的不可交易/绑定/丢弃等业务语义与物品数量规则。
4. **部分实现：** `armorAc`、`weaponDamage`、`AttackDelay`、`AttackRange`、五维与 `hp/mp/vp` 已进入 Web 战斗面板/资源池；`adjustments`、`elementalDamage`、`skills[].adjustment`、`proc`、`art*` 的原版效果仍未恢复。
5. **未实现：** 耐久消耗与修理、套装、附魔、分解（仅 `decomposeItemId` 存在）、消耗品使用、袋子容量、堆叠上限推导、物品实例。
6. **已实现：** 普通玩家可通过真实 Mob 掉落获得 Item、装备/卸下，并在真实 Merchant NPC 处使用 Goods 列表买入/卖出；制作、玩家交易、银行与完整物品发放链仍未接入。
7. **已实现：** 游戏内有角色/背包界面、装备按钮与属性即时刷新；地图浏览保留为独立地图抽屉。

原服务端结构提示（`CharDev.sql`，schema-only）：

- `ICharItem`（`:774`，26 列）每行含 `CharItemID, ItemID, charge, duration, maxduration, numstack, ItemInstanceID`、`art_id_1…8`、`art_value_1…8`、`name`；比 Item 定义的 3 组 art 字段更宽，说明实例持久化与定义不是同一模型。
- `ICharEquipCarryBank`（`:214`，265 列）为扁平槽位列：`CharID`、`e01…e32`（32）、`cs01…cs09`（9）、`ci01…ci90`（90）、`bs01…bs12`（12）、`bi001…bi120`（120）、`ServerID`。前缀语义无行数据/代码佐证，不能直接映射到当前 `inventory_items`。
- `IChar` 有 `active_weapon`、`damage_min`、`damage_max`、`delay`、`AC` 等缓存字段，但未恢复与 Item 的聚合公式。

## 5. 装备、角色属性、经验与职业关联

### 5.1 当前 Web 角色状态

首轮审计时 SQLite `characters` 仅有位置、等级、XP、HP/最大 HP、金币与颜色，建角/成长仍为占位；该历史状态已由后续初始化与战斗/成长闭环替换：

- E52 起新角色通过 `/api/characters` 选择八种族、八职业、性别与 30 点自由属性分配，并提交可选 `starterVillageId`：未传时按种族 `Realm` 推荐图本萨/维奥瓦/兰蒂，显式传入可覆盖三国任一村，实际选择写入 `initial_state_json.origin`；携带 `worldId` 返回 `400 WORLD_SELECTION_NOT_ALLOWED`，携带客户端坐标返回 `400 CLIENT_POSITION_NOT_ALLOWED`，非法村返回 `400 INVALID_STARTER_VILLAGE`。建角事务写入原版初始化快照、五维、HP/MP/SP、默认背包/装备、默认技能/法术书/快捷栏与阵营。`POST /api/character-preview` 与 `GET /api/characters/:id/stage` 复用真实装备外观提供 3D 预览/舞台；旧 `legacy-web-profile` 角色仍可进入，但界面明确标注并回退代理外观，不占三个原版角色额度。
- `player.updated`、`session.ready` 与快照现包含种族/职业/性别、五维、HP/MP/SP、AC、伤害、延迟、射程、攻击速度、金币、经验、技能点、已学/可学技能与装备驱动属性。`awardProgress` 对应的真实成长路径已由 `applyCombatReward` 与击杀事务接管；`exp_guideline`、HP/MP/SP 表、Mob/Item/Skill 与阵营关系进入结算。
- 原版精确命中、护甲公式、Mob 数值缩放、击杀经验、掉落随机解释、23 个显式主动技能效果与升级回复仍是集中声明的 `web-replica-temporary` 规则；现行升级不新增技能点，学习技能仍消耗 1 点；101–200 级经验空值、战功/技能经验运行时和死亡惩罚仍未接线。未映射技能已被明确禁止猜测默认伤害。
- `characterCreationDataStatus` 已更新为 `'imported'`，`CharBaseStatus` 八行、64 组资源公式、默认配置和五个 `CreateLocID` 另归档于 `imports/gayax-character-init.json`；`CharDev.sql` 仍是 47 表/0 INSERT 的历史 schema 参考。

### 5.2 原服务端持久化结构与角色参考

`CharDev.sql` 共 47 张表但 0 条 INSERT，只能确认结构：

| 表 | 起始行 | 列数 | 已确认关键内容 |
| --- | ---: | ---: | --- |
| `IChar` | 87 | 91 | race/gender/class/model/deity；HP/MP/SP 当前值与上限；level/exp；STR/VIT/CHA/DEX/MET/Wood/Fire/Earth/Metal/Water/AC；金钱；`skills`、`skillpoint`、`skillexp`、`skillexp_portion`、`total_skillpoint`；`active_weapon/damage_min/damage_max/delay`；位置、外观、阵营、`warexp/warpoint/total_warpoint` |
| `ICharBuff` | 190 | 16 | `SpellID, casttime, level, buffid1..4, buffamount1..4, lasttime, skill` |
| `ICharEquipCarryBank` | 214 | 265 | 32 + 9 + 90 + 12 + 120 个命名槽位列 |
| `ICharHeldItem` | 727 | 8 | `HeldIdx, ItemID, charge, duration, maxduration, numstack` |
| `ICharItem` | 774 | 26 | 物品实例、数量、耐久、8 组 art 与名称 |
| `ICharRecast` | 843 | 4 | `SpellSkillID, TimeLeft` 冷却状态 |
| `ICharShortcut` | 855 | 5 | `SpellSkillID` 与快捷栏字符串 |
| `ICharSkill` | 868 | 82 | `v001…v080` 技能列 |
| `ICharSpellBook` | 958 | 252 | 法术书持久化宽表 |

已核验数据表关系：

- `skill.sql` 的 `skill_def` 与 `skill_exp.txt` 一致（1,000/1,000），并给出累计 `skill_sum`；schema v5 起已分别导入 `legacyProgressionTables.skillDef` 与 `growthTables.skillExp`，当前 schema v6 继续保留。这是角色全局技能经验表的强证据；Web 运行时尚未接入技能升级/技能经验，只按原版学习门槛消耗 1 技能点学习 Lv.1。
- `level.sql` 的 `level_def` 1–99 与 `exp_guideline.txt` 等级经验相等，100 级上限值不同；两者进入 `legacyProgressionTables.levelDef` 与 200 行 `levelTables.expGuideline`。当前 Web 普通升级已读取 1–100 级经验指引与 HP/MP/SP 成长表，101–200 空值与 L100 冲突仍保留，原版升级函数未恢复。
- `warlevel.sql` 的 `warlevel_def` 1–200 与 `war_exp.txt` 经验字段原始数据相等；已导入为 `legacyProgressionTables.warlevelDef` 与 `growthTables.warExp`。对应的 `/api/reference` 审计字段存在字段名误配，见 3.4 第 7 条。

客户端角色参考（`strdef.txt` / `lookcode.txt` → `characterReference`）：

- `races[]` 按 Mob 种族枚举前 8 项索引对齐：`woden 蛮族`、`pelithian 人类`、`elf 精灵`、`cyclops 独眼巨人`、`titan 修罗`、`gnome 地仙`、`dwarf 矮人`、`halfling 妖精`；`appearanceBlocks` 对应性别前缀 `M/W/B`，记录数依次为 8/8/6/2/2/4/3/4（合计 37）。
- `classes[]` 按 Mob 职业枚举前 8 项索引对齐：`knight 骑士`、`warlock 妖术师`、`slaughter 狂战士`、`mystic 德鲁伊`、`templar 祭司`、`wizard 法师`、`rogue 盗贼`、`bard 吟游诗人`；`lookcode` 共 8 个 `#CB0…7` 职业块、36 条外观记录，其中 `rogue` / `bard` 两块的记录数为 0。
- `lookcode` 中 4 个职业显示名与 `strdef` / Mob 枚举不同：`slaughter: 狂战士 → 野蛮人`、`wizard: 法师 → 巫师`、`rogue: 盗贼 → 浪人`、`bard: 吟游诗人 → 游吟诗人`；其余 4 个职业同名。该差异保留在 `lookcodeName`，未静默覆盖。
- `sourceDescriptionOrder.races` 与 `.classes` 保存 `##race,` / `##class,` 原始描述顺序，各 8 条；顺序与 `races[]` / `classes[]` 的枚举索引不同，调用方不得按下标直接 zip。具体 key ↔ identifier 映射尚缺原始代码证据。
- `genderNames` 为 `["男性", "女性", "中性"]`。`characterReference` 只提供名称、外观块计数与源描述，不包含种族基础属性、职业成长矩阵或建角校验规则。

### 5.3 已确认与未确认关联

| 关联问题 | 已确认 | 未确认 / 风险 |
| --- | --- | --- |
| Skill 定义 ↔ 名称 | `Skill.name` 引用 `string_skill`，65/65 命中 | 名称表 529 个未挂到 Skill 的条目用途未知 |
| Skill ↔ 职业 | 八职业各列 `min/max` 与非零 `class` SET 存在 | `class` 全为 `all`；`101/0` 与 `0/0` 语义、门槛比较规则、转职/重置未知 |
| Skill ↔ 角色已学等级 | `ICharSkill.v001…v080` 结构存在；`IChar.skills` 字段存在 | 列到 SkillID 的映射、上限、初始值、学习写入逻辑均无证据 |
| Skill ↔ 经验/点数 | `skill_exp`/`skill_def` 一致；`skill_point` 30 级表存在 | `skillexp`/`skillpoint`/`total_skillpoint` 的归属、扣点顺序、每技能等级消耗未知 |
| Skill ↔ 冷却 | `ICharRecast(SpellSkillID, TimeLeft)` 存在 | 冷却数值、单位、公共冷却、保存/恢复规则未知；`skill.dat` 未解析 |
| Skill ↔ 运行时分类 | `GAMEPLAY_RULES.skillRuntime` 与 `getSkillRuntimeState()` 覆盖 65 条；23 主动/13 被动/3 系谱/1 未确认/2 系统专用；学习与施放门控已接通 | 被动属性公式、系谱独立关系、技能 62 效果及原版冷却/消耗公式仍未恢复；所有显式主动数值继续标 `web-replica-temporary` |
| Item ↔ Skill | 12 条 Item 引用 3 个 SkillID，均闭合 | 0 条 `proc_skill`；工具→技能 ID 的业务对应需验证；加成值语义未知 |
| Item ↔ 基础属性 | Item 有 13 个 stats 列与 AC/伤害 | 属性叠加、上限、负值含义、职业成长、装备需求判定均未知 |
| Item ↔ 缓存战斗值 | Item 有 damage/AC/range/delay；`IChar` 有 `damage_min/max/delay/AC` | 哪一方覆盖/重算、取整、双持/远程公式未知 |
| Item ↔ 种族/职业限制 | `raceMask`/`classMask`/`compatibleLevel` 字段存在；`characterReference` 已提供 8 个可玩种族与 8 职业的编号、key、中文名和外观块 | `npcall`/`all` 位、全职业位组合、`compatibleLevel=0` 语义，以及是否允许 Item 与 Skill 的不同门槛组合未知 |
| 职业标识一致性 | Item/Skill/Mob/`characterReference` 使用 `warlock`；多个成长表使用 `warkock`；`strdef` 标识符使用 `CHARMSG_WOROCK` 等旧拼写 | 拼写差异是原始数据还是导入错误需调用方确认，不能在无证据时静默映射 |
| 五元素与属性命名 | Item: `wind/fire/earth/spirit/water`；IChar: `Wood/Fire/Earth/Metal/Water`；Mob: `mok/hwa/toh/kum/soo` | 三套命名间映射未确认，尤其 `spirit`、`Metal`、`mok` 不可直接等同 |
| 经验 ↔ 角色等级 | `expGuideline` 已保留 1–200 行；1–99 与 `legacyProgressionTables.levelDef` 一致，`war_exp` 与 `warlevelDef` 原始数据一致；`/api/reference` 点数为 `levelDef` 99/100、`warlevelDef` 200/200、`skillDef` 1,000/1,000 | Web 普通升级已消费 1–100 级经验指引与 HP/MP/SP 表；击杀经验公式、满资源为临时规则，升级不新增技能点；战争经验/技能经验/死亡扣经验仍未接线 |
| 角色参考 ↔ 建角运行时 | `characterReference` 已进入内容目录并暴露于 `/api/reference`；八种族/八职业/三性别、自由属性点、真实初始化快照、默认装备/技能与三国新手村均已接入建角事务；原版模型已由 M8 接入核心 KF 蒙皮动作；`lookcode.txt` 73 条/19 块已归档并做 B 级候选合成 | `sourceDescriptionOrder` 仍未按键映射，`lookcode` 无 6/7 职业外观记录；基础候选 `runtimeApplied: false`（零值槽语义未闭合），当前基础外观仍为 `web-replica-temporary` 策略；玩家装备已能切换 primitive 轮廓与装备 PNG |
| 装备 ↔ 角色快照 | 已接通：服务端汇总武器伤害/延迟/射程、护甲、五维与 `hp/mp/vp`，装备/卸下后主动推送 `player.updated` 与 `world.snapshot`；M9/E44/E56/E57 接入 32 槽 lookcode、22 槽 primitive、装备 PNG、颜色、武器/盾牌、key `5/6/7/9/10/16/17` 的 8 个非武器挂点及 `135/189/294/305/307` 静态几何（`web-replica-temporary` / `B-inferred`） | 耐久、套装、附魔、消耗品效果、袋子容量、物品实例和玩家交易尚未实现；`NiPathController` / `NiUVController` / `NiAlphaController` 运行时求值、`weapon_ammo`、未知/条件 key 分支、逐装备轴向/尺度与完整 NPC 装备配置仍未闭合；精确颜色混合、索引 0、`TObjects` join、`0x83` 与条件槽仍待完成 |

### 5.4 装备外观协议（E40）

原服务端 `ItemBase + 0x04` 保存 32-bit lookcode：bits `0..1` feature、`2..7` objectColor、`8` trans、`9..10` sound、`11..13` effect、`14..21` texture、`22..31` model；物品实例 `+0x16` 为 `1..63` 时覆盖 bits `2..7`。`itemid_to_lookcode` 写入 `spawn + 0xc0 + slot*4` 的 32 槽数组，`0x30` 同步完整 32×u32 lookcode，`0xaf` 仅同步 `activeWeapon` 并重放既有 lookcode。主动武器组为 `0 -> 槽0+1`、`1 -> 槽2`、`2 -> 槽3+4`；`Item.slot` 是 22-bit 掩码，`slot_number` 只在 `bag` 下表示 1..10 容量。

客户端 `lookcode.txt` 共 73 条记录，运行时按 22 个 dword 解析；`<100` 模型选择器对应 `DAT_007fe538` 的 primitive 预设，`>=100` 对应物品 NIF；三套动态颜色表为 `hairBeard33`（槽 1/4）、`body65`（槽 0/2/3/5..20）与 `slot21_17`（槽 21）。当前 lookcode 引用的物品 NIF 位于 `Resource/item.grs`，约 40 件 `ge_*`/`es_*` 独立装备 NIF 位于 `Resource/TObjects/objects.grs` 与 `objects_png/dds.grs`；二者不是同一资源链，`look_model/look_texture` 到 `TObjects` 组的最终映射尚未闭合。

M9/E44/E56 已把协议部分落进 Web：`src/appearance.js` 与 `src/character-appearance.js` 从真实装备派生 32 槽 lookcode/可见组/颜色与武器/盾牌/非武器附件，登录、重连、装备/卸下、NPC 保证掉落与 3D 舞台同步 `appearance`；`public/world-renderer.js` 按角色切换互斥 primitive、绑定 PNG，并以 `actorModel * boneWeb` 绘制武器/盾牌及 key `5/6/7/9/10/16/17` 的 8 个非武器 `Dummy_*` 挂点。`imports/gayax-appearance-assets.json` 覆盖 248 个 Item NIF、112 张 PNG；短剑/盾与 7 件非武器物品的真实 API 探针均 10/10，非武器 GPU 附件 `2 → 10 → 2 → 10`。`lookcode.txt` 73 条/19 块仍为 `runtimeApplied: false` B 级候选。`weapon_ammo`、不支持模型、未知/条件 key 分支、逐装备轴向/尺度、`TObjects` join 与完整 NPC 装备配置继续保留边界；精确颜色混合、索引 0 与 `0x83`/外部 framing 仍标未决。

## 6. 缺失证据与推荐取证位置

### 6.1 当前缺口

1. `CharDev.sql` 的 47 张表仍只有 DDL，`characterSchema` 仅汇总表数、INSERT 数、MySQL 版本与 `CharBaseStatus` 标记；`IChar`、`ICharItem`、`ICharSkill`、`ICharRecast` 等没有当前版本真实行样本。
2. `CharDevSleep`、`Account`、`BillSystem` 未纳入 `imports/`；`CharDev.sql` 本身仍不含 `CharBaseStatus` 行，但后续已从原服务端证据恢复八条 `CharBaseStatus` 并归档在 `gayax-character-init.json`。建角公式已经接入，当前版本 CharDev full schema 与部分初始化调用细节仍是缺口。
3. Skill 的效果与动作数据不在 `NewWorld.Skill` 的 28 列中；候选位置是未解析的 `skill.dat`、`art.dat`、客户端逻辑与 `zoned` 代码。
4. 装备效果公式、学习消耗、冷却时长和战斗/采集技能调用点未定位。
5. 当前 Item 数据存在真实占位/测试项（ID 0、78 条无名称、15 条空分类、389 条 `[Test] Item`、`attack_type` 全空置），生产导入前需要规则化筛选，而不是静默修正。
6. `ICharItem` 的 8 组 art、物品实例 ID、耐久字段尚未导入 SQLite。
7. `characterReference` 原本缺少种族基础属性；这些数值现由 `gayax-character-init.json` 的 `CharBaseStatus` 归档补齐。`sourceDescriptionOrder` 的 key ↔ identifier 原始映射和 `lookcode` 中 `rogue` / `bard` 两个职业块缺失外观记录仍待解决；装备外观的 `look_model/look_texture → TObjects` join、`0x83` payload、部分条件槽与剩余 Web 换装边界见 E40/M9。
8. **审计发现并已修复（不再列为当前缺口）：** `src/reference.js:93` 曾用 `war_lvl` 而非 `war_record_level`，且点数比较包含 0 级；现已改为按 1–200 级比较，`pointMatchesAgainstWarExp` 为 200/200、`pointMatchesAgainstSkillExp` 为 1,000/1,000、`pointMatchesAgainstGuideline` 为 99/100，并由 `test/content-api.test.js` 回归覆盖。

### 6.2 下一轮取证优先级

| 优先级 | 取证目标 | 具体位置 | 产出 |
| --- | --- | --- | --- |
| P0 | 装备属性聚合与跨槽限制 | 只读 VMDK 内原 `zoned` 的 Equip/UnEquip/Item 操作、`ICharEquipCarryBank` 读写函数；E40 已完成外观字/换装包/22 槽协议 | 槽位映射、互斥规则、属性重算公式、发送给客户端的字段与 Web 换装接入 |
| P0 | 技能学习、扣点、经验与冷却 | `zoned` 中 `skill_def`、`skill_exp`、`skill_point`、`ICharRecast`、`ICharSkill` 引用；`skill.sql` 行数据 | 学习条件、点数/经验换算、冷却单位、持久化时机 |
| P0 | 真实角色与装备行样本 | 原 VMDK 的 `CharDev` InnoDB 数据文件/`ibdata*`，以及 `CharDevSleep`、`CharBaseStatus` | `vNNN`→SkillID、`e/cs/ci/bs/bi`→槽位、Character 初始化字段、种族基础属性与描述映射 |
| P1 | 客户端技能/图标布局 | `skill.dat`、`art.dat`、客户端技能 UI 与按键逻辑 | 技能效果字段、动作/图标映射、客户端对未知字段的容错 |
| P1 | `strength*`、概率表、附魔表的调用方 | `zoned` 字符串/符号与 SQL/文本表引用 | 确认哪些表对当前版本生效，以及统一公式/舍入 |
| P1 | 职业拼写与五元素映射 | 各成长表、Item/Skill/Mob 枚举、`strdef` / `lookcode`、原服务端建角代码 | 单一规范枚举、描述 identifier→key 映射与迁移规则 |
| P2 | 测试/占位 Item 的使用范围 | `Item`/`Goods`/`Mob` 掉落引用、测试命令 | 生产筛选规则，保留审计白名单 |

动态取证若确需启动原虚拟环境，必须先复制到隔离实验虚拟机并保存快照；不得修改原始只读镜像，也不得在宿主机直接运行原客户端。本报告仅基于离线文件。

## 7. 玩家与研发可直接使用的结构化清单

### 7.1 玩家可见事实（当前接口）

- 可通过 `/api/reference` 查看 11,761 条装备/物品定义、65 条技能定义、200 行 `expGuideline`、三张 `legacyProgressionTables`、47/0 `characterSchema` 汇总、8 种族 / 8 职业 / 3 性别名参考目录，以及 NPCSay/Goods/商店与任务证据摘要。
- 可通过 `/api/items` 按关键词或分类搜索并分页，通过 `/api/items/:id` 查看完整 Item；背包接口返回合并后的完整物品。
- 可通过 `/api/skills`、`/api/skills/:id` 查询技能名、图标 ID 与八职业学习/等级门槛原始值。
- 可装备物品校验真实槽位掩码、需求等级、种族/职业限制与双手互斥；例如 Item 1001“刀”只可进入其原表允许的武器槽，不能放入 `neck`。
- 当前建角可选择并持久化种族、职业、性别、30 点自由属性与三国新手村；可在游戏中学习原表开放技能，其中只有 23 个显式主动映射可施放，被动、系谱与未确认技能仅保留学习记录并禁止猜测默认伤害；可装备/卸下真实物品并即时改变战斗属性与角色 primitive 轮廓/装备 PNG，并通过 E44 切换挂接在骨架上的武器与盾牌 NIF；可通过 Mob 掉落和 NPC 商店获取物品，并接取/交付一条临时三杀任务。尚未实现完整原版任务链、制作、玩家交易、物品实例、`weapon_ammo`、非武器 key 附件与 NPC 装备外观；动态颜色已上线非零颜色索引 GPU 乘法近似（`web-replica-temporary` / `gpu-multiply-approximation`），但原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍未闭合（`DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`）；基础 lookcode 预设已候选归档但未应用，详见 [M9-EQUIPMENT-APPEARANCE.md](../M9-EQUIPMENT-APPEARANCE.md) 与 [EQUIPMENT-APPEARANCE-PROTOCOL.md](EQUIPMENT-APPEARANCE-PROTOCOL.md)。

### 7.2 研发数据索引

| 目标 | 首选数据源 | 当前可用字段 |
| --- | --- | --- |
| 技能目录 | `content.skillDefinitions` + `content.skills` | `id, name, nameId, iconId, classMask, classes.*` |
| 技能成长 | `content.growthTables.skillExp/skillPoint` + `content.legacyProgressionTables.skillDef` | 1–1000 级阈值与累计、1–30 级点数表 |
| 装备目录 | `content.itemDefinitions` + `content.items` | 97 列来源规范化后的完整分组字段 |
| 装备槽 | `content.enums.item.slot` + `equipmentSlotMask` | 22 位顺序与 `getItemEquipmentSlots()` 一致 |
| 角色参考 | `content.characterReference` | 8 种族 / 8 职业 / 3 性别名、`lookcodeNames`、外观块与记录数、`sourceDescriptionOrder` |
| 职业结构 | `content.enums.item.class`、`enums.skill.class`、`enums.mob.class`、`content.characterReference.classes` | 8 职业 + `all`；注意 `warkock` 拼写差异与 `lookcodeName` 不一致 |
| 等级与角色成长 | `levelTables`、`growthTables`、`legacyProgressionTables` | 200 行 `expGuideline`、HP/MP/SP、回复、普通/战争经验、技能经验/点数、1–200 级 `levelDef/warlevelDef` |
| 持久化目标 | `content.characterSchema` + `CharDev.sql` | 47 表 / 0 INSERT 汇总与 `IChar*` 表结构；尚缺行数据与公式 |

### 7.3 推荐实现顺序

1. **先补数据契约**：决定占位 Item/Skill 的过滤规则、职业拼写归一规则、`101/0` 哨兵语义、五元素映射，以及 `sourceDescriptionOrder` identifier 到 `races[]/classes[]` 的映射；把决定记录为证据链接，而不是散落在逻辑常量中。
2. **角色初始化**：扩展 SQLite `characters`，使用 `characterReference` 接收真实 race/class/gender 等参数，按 `IChar` 结构保存 HP/MP/SP、基础属性、技能经验和点数；在调用方规则恢复前继续保留显式待确认标记。
3. **装备纯函数层**：实现需求校验、跨槽冲突、堆叠/实例字段、属性/AC/伤害聚合，使用表驱动测试覆盖每一类槽掩码与边界 Item。
4. **技能纯函数层**：以 `skillDefinitions` 为目录，定义已学状态、冷却状态、点数/经验扣除与效果返回值；公式未取证前只实现结构，不写臆造数值。
5. **再接通 API 与世界运行时**：让装备/技能变更写入权威角色快照，并由 WebSocket 快照/面板读取；增加状态失效与回滚测试。

建议最小验收用例：

- Item 1001 只能进 `weapon_L/weapon_R`；20762 只能进 `armor_chest`；`+`/多重槽位冲突有明确拒绝码。
- `compatibleLevel=20` 的角色等级不足时不能装备 1001（规则确认后测试）。
- 同角色尝试同时占用 `weapon_2hand` 与 `weapon_L` 的行为有明确断言，而不是依赖数据库 `UNIQUE`。
- Skill 53 各职业门槛按数据原值读取；Skill 6/7/8 的 Item 引用在查询与聚合中保持可追踪。
- 角色升级、装备变更、卸下和重连后，派生属性/HP/MP/技能冷却结果满足幂等与回滚一致性。

## 8. 复现方法

### 8.1 只读统计脚本

在 `gayax-web/` 下运行以下命令，不会修改文件。它会重算内容与 manifest 哈希、当前 schema v6 快照、技能与 Item 统计、200 行 `expGuideline`、`legacyProgressionTables` 的累计/交叉关系、`characterSchema`、`characterReference`、NPC/商店证据以及原始证据指纹：

```powershell
@'
import fs from 'node:fs';
import crypto from 'node:crypto';

const read = (path) => fs.readFileSync(path);
const sha = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const contentBuffer = read('imports/gayax-content.json');
const manifestBuffer = read('imports/gayax-content.manifest.json');
const content = JSON.parse(contentBuffer.toString('utf8'));
const manifest = JSON.parse(manifestBuffer.toString('utf8'));
const contentSha = sha(contentBuffer);
const countBy = (values) => Object.fromEntries(
  [...values.reduce((map, value) => map.set(String(value), (map.get(String(value)) ?? 0) + 1), new Map())]
    .sort((a, b) => b[1] - a[1]),
);
const slotLabels = content.enums.item.slot;
const slotMask = (item) => slotLabels.filter((_, index) => (
  ((BigInt(item.equipmentSlotMask) >> BigInt(index)) & 1n) === 1n
)).join('+') || '0';
const cumulativeAudit = (rows) => {
  let running = 0;
  let sumMatches = 0;
  for (const row of rows) {
    if (row.sum === running) sumMatches += 1;
    running += row.point;
  }
  return {
    rows: rows.length,
    sumMatches,
    sumMismatches: rows.length - sumMatches,
  };
};
const expGuideline = content.levelTables.expGuideline;
const legacy = content.legacyProgressionTables;
const reference = content.characterReference;
const expByLevel = new Map(expGuideline.map((row) => [row.level, row]));
const warByLevel = new Map(
  content.growthTables.warExp.map((row) => [row.war_record_level, row]),
);
const skillByLevel = new Map(
  content.growthTables.skillExp.map((row) => [row.skill_lvl, row]),
);

console.log(JSON.stringify({
  content: {
    bytes: contentBuffer.length,
    sha256: contentSha,
    schemaVersion: content.schemaVersion,
    generatedAt: manifest.generatedAt,
    manifestBytes: manifestBuffer.length,
    manifestSha256: sha(manifestBuffer),
    manifestOutputMatches: manifest.outputSha256 === contentSha,
  },
  skills: {
    nameRows: content.skills.length,
    definitions: content.skillDefinitions.length,
    idMinMax: [
      Math.min(...content.skillDefinitions.map((skill) => skill.id)),
      Math.max(...content.skillDefinitions.map((skill) => skill.id)),
    ],
    allClassBitRows: content.skillDefinitions.filter((skill) => skill.classMask === 256).length,
    nameTypes: {
      zero: content.skills.filter((skill) => skill.name === '0').length,
      na: content.skills.filter((skill) => skill.name === 'N/A').length,
    },
  },
  items: {
    names: content.items.length,
    definitions: content.itemDefinitions.length,
    categories: countBy(content.itemDefinitions.map((item) => item.category)),
    slotMasks: countBy(content.itemDefinitions.map(slotMask)),
    equipable: content.itemDefinitions.filter((item) => BigInt(item.equipmentSlotMask) > 0n).length,
    zeroFields: {
      maxDurability: content.itemDefinitions.filter((item) => item.maxDurability === 0).length,
      setNumber: content.itemDefinitions.filter((item) => item.setNumber === 0).length,
      elementalDamage: content.itemDefinitions.filter((item) => (
        Object.values(item.elementalDamage).every((value) => value === 0)
      )).length,
    },
    skillLinkedItems: content.itemDefinitions.filter((item) => item.skills.length > 0).length,
  },
  levelRows: Object.fromEntries(
    Object.entries(content.levelTables).map(([name, rows]) => [name, rows.length]),
  ),
  growthRows: Object.fromEntries(
    Object.entries(content.growthTables).map(([name, rows]) => [name, rows.length]),
  ),
  legacyRows: Object.fromEntries(
    Object.entries(legacy).map(([name, rows]) => [name, rows.length]),
  ),
  expGuideline: {
    rows: expGuideline.length,
    completeRows: expGuideline.filter(
      (row) => row.lose_exp !== null && row.levelup_exp !== null,
    ).length,
    nullValueRows: expGuideline.filter(
      (row) => row.lose_exp === null && row.levelup_exp === null,
    ).length,
    firstLevel: expGuideline[0]?.level,
    lastLevel: expGuideline.at(-1)?.level,
  },
  legacyRelations: {
    levelDef: {
      ...cumulativeAudit(legacy.levelDef),
      pointMatchesAgainstExpGuideline: legacy.levelDef.filter(
        (row) => expByLevel.get(row.level)?.levelup_exp === row.point,
      ).length,
      mismatchLevels: legacy.levelDef.filter(
        (row) => expByLevel.get(row.level)?.levelup_exp !== row.point,
      ).map((row) => row.level),
    },
    warlevelDef: {
      ...cumulativeAudit(legacy.warlevelDef),
      comparedPointRows: legacy.warlevelDef.filter((row) => row.level >= 1).length,
      pointMatchesAgainstWarExp: legacy.warlevelDef.filter(
        (row) => row.level >= 1
          && warByLevel.get(row.level)?.war_record_exp === row.point,
      ).length,
    },
    skillDef: {
      ...cumulativeAudit(legacy.skillDef),
      comparedPointRows: legacy.skillDef.filter((row) => row.level >= 1).length,
      pointMatchesAgainstSkillExp: legacy.skillDef.filter(
        (row) => row.level >= 1
          && skillByLevel.get(row.level)?.skill_exp === row.point,
      ).length,
    },
  },
  characterSchema: content.characterSchema,
  characterReference: {
    races: reference.races.length,
    classes: reference.classes.length,
    genderNames: reference.genderNames,
    raceAppearanceBlocks: reference.races.reduce(
      (sum, row) => sum + row.appearanceBlocks.length,
      0,
    ),
    raceAppearanceRecords: reference.races.reduce(
      (sum, row) => sum + row.appearanceRecordCount,
      0,
    ),
    classAppearanceRecords: reference.classes.reduce(
      (sum, row) => sum + row.appearanceRecordCount,
      0,
    ),
    sourceDescriptions: {
      races: reference.sourceDescriptionOrder.races.length,
      classes: reference.sourceDescriptionOrder.classes.length,
    },
    lookcodeMismatches: reference.classes
      .filter((row) => row.lookcodeName && row.lookcodeName !== row.name)
      .map(({ key, name, lookcodeName, appearanceRecordCount }) => ({
        key,
        name,
        lookcodeName,
        appearanceRecordCount,
      })),
  },
}, null, 2));

for (const path of [
  'imports/gayax-server/lang/936/string_skill.txt',
  'imports/gayax-server/mysql/NewWorld/Skill.frm',
  'imports/gayax-server/mysql/NewWorld/Skill.MYD',
  'imports/gayax-server/mysql/NewWorld/Item.frm',
  'imports/gayax-server/mysql/NewWorld/Item.MYD',
  'imports/gayax-client/lang/936/dats/skill.dat',
  'imports/gayax-client/lang/936/dats/art.dat',
  'imports/gayax-client/lang/936/strdef.txt',
  'imports/gayax-client/lang/936/lookcode.txt',
  'imports/gayax-server/exp_guideline.txt',
  'imports/gayax-server/mysql/CharDev/CharDev.sql',
  'imports/gayax-server/mysql/CharDev/skill.sql',
  'imports/gayax-server/mysql/CharDev/level.sql',
  'imports/gayax-server/mysql/CharDev/warlevel.sql',
  'imports/gayax-content.manifest.json',
]) {
  const buffer = read(path);
  console.log(`${path}\t${buffer.length}\t${sha(buffer)}`);
}
'@ | node --input-type=module
```

首轮审计执行该只读脚本时核对的是 schema v5 / 31,007,819 字节 / `f9773e…9096`；当前统一目录已升级为 **schema v6 / 31,018,491 字节 / `f5c63665…ba84b3e`**，上述技能/物品/成长计数不变。`expGuideline` 仍为 200 行（100 完整、100 空值）；`levelDef` 99/100、`warlevelDef` 原始点数 200/200但累计和 160 行不匹配、`skillDef` 1,000/1,000 且累计 1,001/1,001 一致；`characterReference` 为 8 种族 / 8 职业 / 3 性别名 / 37 条种族外观记录 / 36 条职业外观记录。当前 `/api/reference` 的 `progression.audit` 与上述点数对账一致。

### 8.2 内容重建与测试入口

开发者在确认原始文件只读后，可用以下命令重建统一目录并运行自动化测试（第一条会写回 `imports/gayax-content.json` 与 manifest，不应在只读审计任务中随意执行）：

```powershell
node scripts/import-gayax-content.js
node --test --test-reporter=spec
```

存在 npm 时，上述两条等价于 `npm run import:content` 与 `npm test`。只读核对当前边界与回归断言可运行：

```powershell
rg -n "characterCreationDataStatus|war_record_level|pointMatchesAgainstWarExp|pointMatchesAgainstSkillExp|pointMatchesAgainstGuideline" src/reference.js test/content-api.test.js imports/gayax-server/war_exp.txt
```

当前已在 Node v24.24.0 执行 `node --test --test-reporter=spec --test-concurrency=2`。E60 现行全量 Node 为 **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=183249.8345`），本章 14 文件定向重跑 **127/127**（`45/45 + 82/82`）；唯一失败仍为既有外部 VMDK `zoning-points.test.js:96/106` 的 `1887 !== 1909`。E59 历史全量 Node 为 **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=158476.7236`），唯一失败仍为既有 `zoning-points.test.js:106` 的外部 VMDK 描述符 `1887 B ≠ 1909 B`；Art/建角/反馈 7 文件 **52/52**（`combat-art` 7/7）、R050 相关 10 文件 **105/105**（`appearance-assets` 4/4）、装备近景 **8/8**、R046 恢复装备 **10/10**，入口 Chromium **18/18**（均速 `99.85`、首输入 `43.6 ms`、raw gap p95/max `33.6/33.9 ms`、丢帧 `0`）。E58 的 **479/478/1**、E57 的 **453/452/1**、`spell-evidence` 6/6、相关 8 文件组合 65/65、`character-assets-api` 单跑 3/3 与 E54 全量 **388/387/1**（`duration_ms=302995.0656`）`client-entry-flow` **17/17**、移动平均 `100.36` 单位/秒、删角 `#2`、重登 `(3602,1531)` 均仅作历史。历史 E44 **42 文件 220/220**、技能分类轮 **48 文件 248/248**、E48 **49 文件 254/254**、E49 **51 文件 274/274**、E51 **61 个测试文件、327/327**、E56 **441/440/1** 均作历史；E52 验收为服务端定向 **16/16**、扩展后端回归 **29/29**、`character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**，全量 Node **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=155236.3944`），`client-entry-flow` Chromium **14/14**（脚本 mtime `2026-12-16 14:31:00`、报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`；新增 `createdCharacterResetsManualStarterAndRefreshesPreview` 与 `duplicateEntryClickOpensOnlyOneTicket`，大厅 `1407/4221`、预览 `1343/2829`、背景 `0`，错误均 0）。E49 当轮定向：传送 5 文件 **21/21**（含 `zoning-points` 4/4、`portal-gates` 4/4），技能证据分类 6 文件 **35/35**，外观/武器 6 文件 **30/30**。Chromium 独立历史基线：技能 UI **12/12**、M6 **11/11**、M8 **9/9**，M7 已按 E49 复跑 **9/9**（JSON 89,167 B / SHA-256 `921a480b1e11716e9fb31a58ea733211e3012e7cfdfbc547d6e113d243ca2925`）；新拓扑：技能证据 **12/12**、门模型 **9/9**、实体门 **7/7**、工作台归档 **12/12**、三村陈设 **11/11**、三村逐村 **7/7**、主线修复 **9/9**、M5 全流程 **16/16**（E49 历史复跑），合计 **83/83** 断言；主流程浏览器/网络/服务端错误均为 0，`portal-models` 与 `village-props` 的 404/回退分支为测试主动注入的预期诊断。与本文直接相关的断言除原 `content.test.js`、`content-api.test.js` 外，还包括 `character-init`、`character-assets`、`character-stage*`、`client-entry-flow`、`keyframe-format`、`character-animation-assets`、`skeletal-animation`、`world-renderer`、`gameplay-engine`、`gameplay-teleport-integration`、`portal-gates`、`zoning-points`、`appearance*`、`weapon-attachments`、`dynamic-color-rendering`、`lookcode-presets`、`skill-ui`、`npc-gameplay*`、`npc-shop-quest-integration`、`patrol-nodes`、`mob-ai*`（含 E49 `mob-ai-exact` / `mob-ai-runtime-exact`）与 `reference-npc-archive` 等测试。

