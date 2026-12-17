# Gayax 装备换装与 lookcode 协议审计

审计日期：2026-12-16（Asia/Shanghai）

> **E59 / C46 当前实施状态同步（2026-12-17）**：装备归档仍为 **248/248 NIF 可解析、0 unsupported**，`135/189/294/305/307` 五个控制器模型静态几何、纹理与骨架挂点保持可用；E59 刷新 `gayax-character-init.json`、`gayax-appearance-assets.json` 与 manifest 身份，`r046-recovered-equipment-probe` **10/10**（节锤 `9,662/3,479`、圆月盾 `9,471/6,053`，漂移 `0/0`），装备近景 **8/8**（默认→近景 `264,909/119,713`、近景→复位 `263,878/119,280`、漂移 `1,796/442`），运行时网格保持节锤 `1/112/160`、圆月盾 `4/238/360` 并继续过滤 34 个 `NiBillboardNode` 静态特效平面。原版 `Art.{frm,MYD}` 已归档 3,889 条物理记录（3,888 有效、ArtID 0 占位）、33 个 SkillID、152/153 个 visual 与 54 个 WAV（6,999,334 B），六职业默认 Art 为 `2011/5521/2511/4111/1011/31`、共享 `3001`；`combat.event.artPlan` 驱动 PNG/WAV 并延迟跳字，但阶段排期仍为 `web-replica-ordered-fallback`，服务端即时结算，visual 108 与 sound `23/55/617/618/619/620` 未闭合。环境侧 E59 为 625 网格/1,233 PNG，6,136 条散布旋转全解码，`type6` 10 条不生成可见门、`type10` 636 条不冒充网格。仍保留 `NiPathController` / `NiUVController` / `NiAlphaController` 运行时求值、`weapon_ammo`、未知/条件分支、逐装备轴向/尺度、精确混合、`TObjects` join 与基础预设最终合并边界。全量 Node **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=158476.7236`），唯一失败为既有外部 VMDK `1887 B ≠ 1909 B`。详见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](../R051-ART-RUNTIME-WORLD-FIDELITY.md)。
>
> **E57 / R-049 历史实施状态同步（2026-12-17）**：装备归档达到 **248/248 NIF 可解析、0 unsupported**，`APPEARANCE_NIF_PARSE_OPTIONS` 恢复了 `135/189/294/305/307` 五个含控制器块 NIF 的静态几何、纹理与骨架挂点；R-046 恢复装备探针 **10/10**（`1039 节锤`、`1073 圆月盾` 经真实 API 进入 GPU 与像素链路），M9 非武器附件探针 **10/10**（GPU 附件 `2 → 10 → 2 → 10`）。skill 证据侧已归档 `art.dat` 与 `spellsound.txt` 109 条 `effectSourceId → WAV`，但 Skill/Art/Magic/EffectSource 映射与播放时序仍为 `not-evidenced`。当轮全量 Node 为 **453 tests / 452 pass / 1 fail**，唯一失败为既有外部 VMDK `1887 B ≠ 1909 B`。详见 [R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md](../R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md)。
>
> **历史实施状态边界（E54 同步）**：本文前 6 节归档原客户端与原 `zoned` 已经逐函数核对的装备外观协议、lookcode 布局、视觉槽位与资源边界。M9/E44 已导入 **248 个 Item NIF、112 张 PNG**，接入 32 槽 lookcode 同步、装备驱动 primitive 轮廓、装备 PNG 替换、四类主动武器 NIF GPU 挂接与脸部 39 张脸页（仅替换 `Head` 槽）；`weapon_ammo`、当轮不支持模型 `135/189/294/305/307` 与非武器 key 槽仍保留。`TObjects` 已全量归档；E54 当轮场景由 607 网格/1,208 PNG 的统一环境归档驱动真实建筑、散布与经典植被（建筑/地表 **13/13**、植被/散布 **19/19**），三村 25 个临时陈设降为历史回退；装备 `TObjects` join、`ObjectSpawn` join 与 NPC 外观尚未闭合；`lookcode.txt` 73 条/19 块已候选合成归档但 `runtimeApplied: false`。测试口径：E54 最终全量 Node（`--test-concurrency=2`，`duration_ms=302995.0656`）为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍是既有 `zoning-points.test.js:106` 的 VMDK 描述符 `1887 B ≠ 1909 B`；E54 `client-entry-flow` **17/17**、`portal-gates` **6/6**、`gameplay-teleport-integration` **4/4**。E44 42/220、技能分类 48/248、E49 51/274、E51 327/327、E52 339/338/1、E53 344/343/1 均为历史基线；旧门模型 9/9、实体门 7/7、陈设 11/11、工作台 12/12、M7 9/9 等 Chromium 报告均降为历史。非零颜色索引使用 GPU 乘法近似；原版精确混合、索引 0 清除语义与材质参数组合仍标 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。详见 [M9-EQUIPMENT-APPEARANCE.md](../M9-EQUIPMENT-APPEARANCE.md)。

证据等级沿用知识库约定：

- **A-确认**：由原始数据、反汇编伪代码、原始 x86 分支、客户端资源清单或交叉引用直接证明。
- **B-推断**：多个静态事实吻合，但调用条件或最终渲染映射尚未完全闭合。
- **C-待验证**：当前证据不足，禁止据此补写公式或接口。

## 1. 结论摘要

- 原服务端在 `ItemBase + 0x04` 保存 32-bit 外观字，`itemid_to_lookcode` 直接把该值写入角色 `spawn + 0xc0 + slot*4` 的 32 槽 lookcode 数组；当物品实例 `+0x16` 的颜色值为 `1..63` 时，覆盖外观字 bits `2..7`。
- 原角色有 32 个装备槽数组（`player + 0x574`，每项为实例编号 + 1），但客户端 lookcode 运行时按 **22 个 dword** 解析；线格式携带 32 个 lookcode dword，索引 `22..31` 在客户端外观表中的处理尚未继续追踪。
- 换装网络链路已恢复：`0x30` 广播 32 个 lookcode dword，`0xaf` 切换主动武器组并重放既有 lookcode；`DoLookChange` 与 `DoActiveWeapon` 的队列长度、字段偏移和客户端接收函数均有交叉证据。`0x83`（24 字节总队列记录）的业务 payload 尚未解码。
- 客户端把每个 lookcode dword 解码为模型选择器、纹理 ID、颜色/材质参数与模式；`lookcode.txt` 共 73 条记录。模型选择器 `<100` 使用 22 槽 primitive 预设表，`>=100` 对应物品 NIF 外观。
- 玩家角色模型仍来自 `Resource/Character/*.grs`；lookcode 当前引用的物品 NIF 位于 `Resource/item.grs`，而约 40 件 `ge_*` / `es_*` 独立装备 NIF 与贴图位于 `Resource/TObjects/objects.grs`、`objects_png.grs`、`objects_dds.grs`。两套物品外观资源不能混为一谈，且 `look_model/look_texture` 到 `TObjects` 组的最终映射尚未闭合。
- M9/E44/E56/E57 已让 Web 由真实装备生成 32 槽 lookcode，按 `visibleGroups` 切换 primitive、替换装备 PNG，并以 `actorModel * boneWeb` 绘制武器/盾牌与 key `5/6/7/9/10/16/17` 的 8 个非武器 `Dummy_*` 挂点；E57 已恢复 `135/189/294/305/307` 的静态几何、纹理与挂点；基础默认组仍暂由 `web-replica-temporary` 策略提供。`NiPathController` / `NiUVController` / `NiAlphaController` 运行时求值、`weapon_ammo`、未知/条件 key 槽、逐装备轴向/尺度与完整 NPC 装备配置仍待完成；精确颜色混合、索引 0 与基础预设最终应用仍未闭合。

## 2. 输入身份与证据锚点

| 输入 | 身份 | 本轮用途 |
| --- | --- | --- |
| 原客户端 `gayax.bin` | PE32；SHA-256 `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` | `lookcode.txt` 解析、22 槽 primitive 应用、配对网络包处理、三套动态颜色表 |
| 原服务端 `zoned` | ELF32 x86，3,380,823 B；SHA-256 `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` | `ItemBase` 外观位域、装备槽数组、换装广播与主动武器包 |
| `imports/gayax-content.json` | schema v6，11,761 条 Item 定义 | lookcode 字段覆盖、设备槽掩码、初始装备样例与资源缺口检查 |
| 原客户端资源 | `Resource/item.grs`、`Resource/TObjects/objects.grs`、`textures_png.grs`、`objects_png/dds.grs` | 物品外观 NIF 与独立装备资源归属 |

### 2.1 服务端关键函数

- `itemid_to_lookcode` `0x080888ec`：读取/返回 `ItemBase + 0x04` 外观字，并应用实例颜色覆盖。
- `make_spawn_player` `0x08089578`：遍历 32 个装备槽并写入 `spawn + 0xc0 + slot*4`。
- `read_itembase_table` `0x08050ae4`：给出 `ItemBase` 固定记录布局与 32-bit 位域来源。
- `player_wear_equip_item` `0x080d1fd0`：切换主动武器组并重算旧/新组属性。
- `send_spawn_lookchange` `0x0808da2c`、`perform_sync_spawn` `0x080b51e4`、`send_look_change_of_spawn` `0x080b71c0`：脏外观广播与同步入口。
- `DoLookChange` `0x080b6dc8`、`DoActiveWeapon` `0x080b6d38`、`DoPlayerChangeWeapon` `0x080d0ca4`：生成 `0x30`、`0xaf`、`0x83` 队列记录。
- `take_helditem_equip` `0x080ce1b8`、`take_helditem_auto` `0x080cdf94`、`autoequip_iteminstance` `0x080cbf24`：成功换装后显式重写对应 lookcode 并调用 `spawn_set_dirty_look`。

### 2.2 客户端关键函数

- `FUN_0045c380`：分发 `0x30`、`0xaf` 与 `0x83`。
- `FUN_0044a900` → `FUN_0040e440`：接收 `spawnId` 与 32 个 lookcode dword，写入实体并标记外观脏位。
- `FUN_004288a0`、`FUN_00428c10`：解析 22 个 lookcode 槽并清理/覆盖默认视觉槽。
- `FUN_0042b320`、`FUN_0042bfa0`、`FUN_0042c5a0`、`FUN_0042ca60`：primitive/附加 NIF 应用、材质挂接、互斥节点显示与可见性切换。
- 节点名指针表：`0x007fe5a0`；primitive 预设表：`DAT_007fe538`；三套动态颜色源表：`0x0081cc50`、`0x0081ce40`、`0x0081d160`。

## 3. `ItemBase` 外观字与装备槽

### 3.1 32-bit 位域

| 位段 | 字段 | 说明 |
| --- | --- | --- |
| `0..1` | `look_feature` | 外观 feature 选择 |
| `2..7` | `look_objectcolor` | 6-bit 颜色索引；实例 `+0x16` 为 `1..63` 时动态覆盖 |
| `8` | `look_trans` | 过渡/透明外观位，语义仅按字段名归档 |
| `9..10` | `look_sound` | 外观音效选择 |
| `11..13` | `look_effect` | 外观特效选择 |
| `14..21` | `look_texture` | 8-bit 纹理 ID |
| `22..31` | `look_model` | 10-bit 模型/primitive 选择器 |

动态颜色覆盖公式等价于：

```text
(baseLookWord & 0xFFFFFF03) | (instanceColor01To63 << 2)
```

### 3.2 装备槽与主动武器组

`ItemBase + 0x44` 的 22-bit 掩码与 Web 既有 22 个装备槽标签顺序一致：

```text
weapon_L, weapon_R, weapon_2hand, weapon_range, weapon_ammo,
ear_L, ear_R, neck, chest, wrist_L, wrist_R, finger_L, finger_R,
surcoat, waist, legs, armor_head, armor_shoulder, armor_chest,
armor_hand, armor_feet, armor_legs
```

- 主动武器 `active=0` 使用槽 `0 + 1`（左右手/双持）。
- 主动武器 `active=1` 使用槽 `2`（双手武器）。
- 主动武器 `active=2` 使用槽 `3 + 4`（远程武器与弹药）。
- 槽 `0/1` 装备会切到 `active=0`，槽 `2` 切到 `active=1`，槽 `3` 切到 `active=2`，槽 `4` 仅允许在 `active=2` 下装备。
- `Item.slot_number` 不是装备槽号；服务端只在 `category=bag` 时把它作为 1..10 的背包容量校验。

真实 Item 数据核对结果：

- 11,761 条 Item 定义中，9,168 条带非零装备槽掩码。
- 22 个槽位中仅 bit 8（`chest`）与 bit 15（`legs`）没有物品；其余槽均有真实数据。
- `look_model` 非零 8,370 条、`look_texture` 8,351 条、`look_sound` 7,014 条、`look_feature` 2,223 条、`look_objectcolor` 351 条、`look_effect` 16 条、`look_trans` 158 条。
- `slotNumber` 非零共 19 条，全部属于 `bag`。

| Item | 名称 | 槽掩码 | 外观字段 | 来源口径 |
| ---: | --- | ---: | --- | --- |
| 1206 | 旅行者短剑 | `3`（槽 0+1） | model 116 / texture 105 / sound 3 | 原 Item 行 |
| 1249 | 旅行者盾 | `1`（槽 0） | model 249 / texture 36 / feature 2 | 原 Item 行 |
| 1235 | 旅行者手杖 | `2`（槽 1） | model 247 / texture 105 / sound 2 / feature 1 | 原 Item 行 |
| 1237 | 北海之国男子上衣 | `262144`（`armor_chest`） | model 1 / texture 4 | 原 Item 行 |
| 1238 | 北海之国男子裤子 | `2097152`（`armor_legs`） | model 11 / texture 4 | 原 Item 行 |

## 4. 换装网络包

### 4.1 opcode `0x30`：完整 lookcode

- 服务端 `DoLookChange` 队列记录复制 140 字节（`0x8c`），字段为 `0xb38c / 0x88 / 0x30 / pulse_timecode`。
- 客户端有效字段：`+8 u16 spawnId`、`+10 u16` 保留/未使用、`+12..139` 共 32 个 little-endian `uint32` lookcode。
- `send_spawn_lookchange` 从 `spawn + 0xc0` 复制 128 字节，只对 spawn type 6/8 广播；`perform_sync_spawn` 在脏位 `0x10` 时通过 `send_look_change_of_spawn` 依次发送 `0x30` 与 `0xaf`，覆盖类型 2/4/8/6/0x16/0x18。
- 客户端 `FUN_0044a900` 将 32 dword 整块复制到实体 `+0x10c`，随后经 `FUN_0040e440` 应用并置脏位 `+0x5a0 |= 0x10`。

### 4.2 opcode `0xaf`：主动武器切换

- 服务端 `DoActiveWeapon` 队列记录复制 12 字节，字段为 `0xb38c / 0x08 / 0xaf / pulse_timecode`。
- 客户端有效字段：`+8 u16 spawnId`、`+10 u16 activeWeapon (0/1/2)`。
- 客户端写入实体 `+0x108` 后重放当前已保存的 lookcode；不单独携带武器模型数据。

### 4.3 opcode `0x83`

- 服务端 `DoPlayerChangeWeapon` 复制 24 字节，字段为 `0xb38c / 0x14 / 0x83 / pulse_timecode`。
- `+8..23` 的 16 字节业务 payload 尚未解码，不纳入当前实现契约。

### 4.4 传输边界

队列记录中的 `0xb38c / length / opcode / pulse_timecode` 由服务端写入位置与客户端访问偏移互证；外部 socket framing 是否再剥离一层仍需抓包确认，标记为 **C-待验证**。

## 5. 客户端 lookcode 与 22 个视觉槽

`lookcode.txt` 共 73 条记录；客户端运行时循环 `0x16`（22）个 dword。单个 dword 的渲染侧解码如下：

| 位段 | 渲染侧字段 | 说明 |
| --- | --- | --- |
| `22..31` | 模型选择器 | `<100` 走 primitive 预设；`>=100` 走物品 NIF ID |
| `14..21` | 纹理 ID | 对应 `textures/character/NNNN.png/.dds` |
| `11..13` | 附件/材质参数 | 当前记录均为 0 |
| `9..10` | 附件/状态模式 | 当前记录均为 0 |
| `8` | 未确认位 | 当前记录推测为 0，识别路径待证 |
| `2..7` | 材质/外观子参数 | 当前记录均为 0，动态颜色索引会进入相关状态 |
| `0..1` | 外观变体 `b0` | 少量记录为 1 或 2，语义仍待确认 |

### 5.1 22 槽节点表

节点名指针表从索引 1 开始，索引 22 为越界哨兵：

| 槽 | 节点 | 槽 | 节点 |
| ---: | --- | ---: | --- |
| 0 | 根/重置槽（不在 1..21 名称表内） | 11 | `Shortskirt` |
| 1 | `Hair`（`Hair01..06`，同组互斥） | 12 | `Gloves01` |
| 2 | `Head` | 13 | `Gloves02` |
| 3 | `Ears` | 14 | `Gloves03` |
| 4 | `Beard`（`Beard01..03`） | 15 | `Boots` |
| 5 | `Body` | 16 | `Boots2` |
| 6 | `Legs` | 17 | `Boots3` |
| 7 | `Hands` | 18 | `Surcoat` |
| 8 | `Feet` | 19 | `Mantle` |
| 9 | `Robebody` | 20 | `Hood` |
| 10 | `Longskirt` | 21 | `All`（脸部特殊路径） |

`FUN_0042c5a0` 对 `Hair01..08` 等同组兄弟节点做互斥显示；`FUN_0042ca60` 切换 primitive 可见性；`FUN_0042bfa0` 负责挂接带材质/物品 NIF 的附件。槽 21 会走 `FUN_0042bfa0(0x15, face + 1000, ...)` 特殊分支。

### 5.2 `<100` primitive 预设

`DAT_007fe538` 的每项列出需要启用的视觉槽：

```text
0[] 1[5] 2[5,11] 3[6] 4[7] 5[12] 6[8] 7[15] 8[9] 9[9,10]
10[10] 11[11,6] 12[18] 13[19] 14[19,20] 15[19,20] 16[2]
17[5,6] 18[13] 19[14] 20[5,7] 21[6,8] 22[6,8,11]
23[16] 24[17] 25[11]
```

当前 lookcode 实际使用 `<100` 的 `1,3,4,5,6,7,8,9,11,18,19`。该选择器是 primitive 组选择器，不是单个槽号，也不受物品装备槽位置限制。

### 5.3 `>=100` 物品 NIF 与 lookcode key 槽

客户端 `FUN_00428c10` 依据 lookcode key 槽决定挂接的视觉槽；下列映射中“条件分支”仍未全部恢复，统一按 **B-推断** 保留：

| key 槽 | 视觉槽 | 置信边界 |
| ---: | --- | --- |
| 0 | 3 / 5 / 7（Ears/Body/Hands） | 条件分支待补证 |
| 1 | 4 / 6（Beard/Legs） | 条件分支待补证 |
| 2 | 4 / 9（Beard/Robebody） | 条件分支待补证 |
| 3 | 3（Ears） | 已较确定 |
| 5 | 12（Gloves01） | 已较确定 |
| 6 | 13（Gloves02） | 已较确定 |
| 7 | 11（Shortskirt） | 已较确定 |
| 9 | 14（Gloves03） | 已较确定 |
| 10 | 15（Boots） | 已较确定 |
| 16 | 0，并写 `+0x112c = v & 3` | 条件分支待补证 |
| 17 | 1 + 2（Hair + Head） | 已较确定 |

其余 key 槽未在当前数据中作为物品 NIF 槽位出现。`b0 = v & 3`、状态记录 `[2]`、bit 8、`param_4/5/7` 与部分条件槽的完整语义仍未证实。

### 5.4 三套动态颜色表

| 表 | 视觉槽 | 条数 | 来源地址 |
| --- | --- | ---: | --- |
| `hairBeard33` | 1、4 | 33 | `0x0081cc50` |
| `body65` | 0、2、3、5..20 | 65 | `0x0081ce40` |
| `slot21_17` | 21 | 17 | `0x0081d160` |

索引范围分别为 0..32、0..64、0..16。索引 0 在多数表中为白/黑基色或默认值；它是否严格表示“清除材质”仍需对照渲染调用，按 **B-推断** 保留，并继续归入 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。

## 6. 真实外观资源边界

### 6.1 lookcode 当前引用的物品 NIF

- 当前 lookcode 数据出现的 `item NIF ID`：`108, 114, 119, 130, 131, 138, 164, 174, 185, 188, 240`。
- 这些 ID 全部存在于 `Resource/item.grs`；该包含 325 个 `/NNNN.NIF`，导入目标可映射为 `data/item/%04d.nif`。
- 当前 lookcode 使用的纹理 ID：`4, 5, 7, 8, 13, 14, 16, 20, 22, 25, 29, 36, 37, 39, 42, 43, 44, 45, 47, 49, 53, 54, 55, 92, 94`。
- 对应纹理全部存在于 `Resource/textures_png.grs`（169 个 `/NNNN.png`，目录为 `/textures/character`）。

### 6.2 独立装备 NIF

- 约 40 件 `ge_*`（武器/盾/法杖/弓/头盔/肩甲等）与 `es_*`（武器）装备 NIF 位于 `Resource/TObjects/objects.grs`，对应贴图位于 `objects_png.grs` / `objects_dds.grs`；`objects.txt` 中可见 ID 43..159 等条目。
- 这条资源链与 `Resource/item.grs` 的 `NNNN.NIF` 并非同一目录，不能把两者当作同一资源组。
- `look_model` / `look_texture` 到 `TObjects` NIF、`objects.txt` 组索引与内部材质槽的最终 join 尚未闭合；当前也不能据此认定全部装备都已有可用外观文件。
- 原角色/怪物基础 `Resource/Character/*.grs` 中不存在这批独立装备 NIF；现有 106 个角色/怪物模型与 158 张 PNG 不属于换装资源。

## 7. 当前 Web 接入边界（M9 更新）

| 能力 | 当前状态 | 证据与限制 |
| --- | --- | --- |
| Item 外观字段、槽位掩码与初始装备数据 | 已导入并用于属性/校验 | `gayax-content.json` 与 `gayax-character-init.json` |
| `lookcode.txt` 的 73 条记录与外观块 | 已归档为 19 块并候选合成 | 8 职业块 36 条（`7/5/7/5/6/6/0/0`）+ 11 种族/性别块 37 条（6 个性别/种族块 `8/8/6` 共 22 条 + 5 个 B 中性块 `2/2/4/3/4` 共 15 条）；`race-gender-base + class-overlay` 为 B 级推断，`runtimeApplied: false`，未覆盖当前可见组 |
| 原版协议 `0x30` / `0xaf` / 32 槽 lookcode | 协议已归档，Web 等价字段部分接入 | `appearance` 含 32 槽、`activeWeapon` 并在登录/装备/重连更新；不是原版二进制封包 |
| 22 槽 primitive 预设、动态颜色表与物品 NIF 挂接 | 解析器与资源闭包已接入 | 支持 22 视觉槽/26 预设/3 色表、装备互斥组覆盖与纹理选择器；条件分支仍为 B/C；非零颜色索引已进入 WebGL 片元着色器乘法近似（`web-replica-temporary` / `gpu-multiply-approximation`），原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍为 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED` |
| `item.grs` 装备几何与贴图 | 已导入 | E57 起 248 NIF（**248/248 可解析、0 unsupported**；`135/189/294/305/307` 静态恢复）、112 PNG（4 DDS 派生）；`121/126` 缺纹理 |
| `TObjects` 独立装备链 | 全量归档且三村陈设已渲染，但未接入换装运行时 | `imports/gayax-tobjects.json` 已全量归档 28 个 GRS/5,029 条（`TOBJECTS_JOIN_UNRESOLVED`）；三村 25 个临时陈设已通过 `village-props` 11/11（无碰撞/阻挡、非原版布局）；`ge_*`/`es_*` 装备未纳入 `gayax-appearance-assets`，`look_model/look_texture → TObjects` join 未闭合 |
| 玩家装备驱动换装 | 部分实现 | 真实 primitive 轮廓与装备 PNG 已按装备切换并通过像素验收；不等于完整原版换装 |
| E55 装备叠加层透明与按需加载 | 已修复并像素验收 | overlay 独立 `blend:true/mask:false` 进入透明 pass，支持 overlay-only 独立绘制；橙色护甲像素 `1,406→147→1,404`，差分 `10,114/1,064/10,139`，控制 `1,490`，实际 `9 actors/28 layers/28 draw calls`；报告 `m9-appearance-probe-report.json` 16,935 B / `e7a220eafd2c229854c030df8c53e141a8db76e0fba75ad2d23b46810a41534c`；审查修复最新定向 `80/80` |
| 工作台归档展示 | 已实现 | 已重跑 `workbench-appearance-report.json` **6/6**：资源闭包、协议摘要、**5 条已接入（`connected=5`）** + 6 项 `unresolved`、4 张真实贴图预览、4 个 NIF 样本与 360 行索引；桌面/移动端无溢出与错误 |
| 武器/盾牌骨架挂接（E44） | 已实现（B-推断边界） | `weapon_L`/`weapon_R`/`weapon_2hand`/`weapon_range` 的真实 `item.grs` NIF 通过 GPU 静态网格与角色姿态骨骼矩阵 `actorModel * boneWeb` 挂接，规则为 `web-replica-temporary` / `B-inferred`；`m9-weapon-attachment-probe` **10/10**，默认短剑与盾挂到 `Dummy_weapon_r` / `Dummy_shield`，卸下后附件网格归零；无额外伪造局部偏移 |
| 远程弹药与非武器 key 附件 | 部分闭合 | `weapon_ammo` 挂点与远程弹药组合仍保留；key `5/6/7/9/10/16/17` 已接入 8 个 Dummy 附件，探针 10/10、GPU 附件 `2 → 10 → 2 → 10`；未知/条件 key 槽继续输出精确诊断。全量 817 条无几何装备分为 137 视觉槽缺几何、679 纯属性饰品、1 非视觉槽；`135/189/294/305/307` 已恢复静态几何，控制器运行时求值仍待实现 |
| NPC 装备外观覆盖 | 尚未实现 | 当前 NPC 使用默认模板 |
| 外部 socket framing 与 `0x83` payload | 待验证 | 队列偏移已证，抓包与 payload 语义未恢复 |

- 动态颜色实现锚点：`public/world-renderer.js` 以 `ACTOR_DYNAMIC_COLOR_RULES_SOURCE='web-replica-temporary'`、`ACTOR_DYNAMIC_COLOR_BLEND_MODE='gpu-multiply-approximation'` 标注规则，并在片元着色器执行 `texel.rgb * uDynamicColor`；`src/appearance.js` 同步颜色数据并公开 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。重跑后的 `gayax-web/output/playwright/m9-dynamic-color-probe-report.md` 仍为 **7/7**：Zone 499 `(12500,9500)` 的 1214 赤炎披风由默认索引 4 `#ff9399` 切至实例索引 5 `#6868d3`，两态 `dynamicColorActors=1`、`dynamicColorGroups=1`、`total=3/real=3/fallback=0`（并含默认挂接 `attachmentActors=1`、`attachmentMeshes=2`）；160×340 裁剪区共 54,400 像素，粉红 31,822、蓝紫 23,876、同位转色 23,664、变化 32,261（59.3033%），平均绝对通道差 29.306317、最大 221，错误 0；`0004.png` 与 `0088.png` 均 HTTP 200。最新报告 JSON 为 10,448 B / SHA-256 `189cb380f1643218726fe3cce188c0a20d98774336cb0cf8a53a83556e40c688`。

### 7.1 E44 武器/盾牌骨架挂接审计与探针

- 资源与规则：`weapon_L`、`weapon_R`、`weapon_2hand`、`weapon_range` 使用 `Resource/item.grs` 的真实 NIF，以 GPU 静态网格 + 角色姿态骨骼矩阵 `actorModel * boneWeb` 渲染；key `5/6/7/9/10/16/17` 已映射 8 个 `Dummy_*` 挂点并实测。规则来源为 `web-replica-temporary`，逐装备视觉校准保留 `B-inferred` 边界；E57 已恢复 `135/189/294/305/307` 的静态纹理/挂点，`weapon_ammo` 与控制器运行时求值边界继续保留。
- 网格与数值：`0116` 短剑为 40 顶点 / 70 三角形，尺寸约 `5.55×4.35×47.04`，本地 `-Z` 为刀尖；`0247` 手杖为 42/56；`0249` 盾为 122/72、盾面直径约 `53.72`。`Dummy_weapon_l/r` 自带 `scale=1.4`，`Dummy_shield` 为 `1.0`，矩阵直接包含该缩放，未额外叠加 1.4 或伪造局部偏移。
- 姿态与批次：以 `p0001` idle/attack 验证姿态矩阵；`0116` idle 落右手、attack 随右手前摆，`0249` 落左前臂外侧且盾面朝左。11 个含 alpha blend/mask 的武器网格进入附件透明批次并按附件世界位置排序；逐个武器的最终视觉校准仍按 B-推断保留。
- 验收：`m9-weapon-attachment-probe` **10/10** 通过（Zone 499、`:memory:` SQLite、默认 1206 旅行者短剑 + 1249 旅行者盾）；`attachmentActors=1`、`attachmentMeshes=2`、`attachmentBones={"Dummy_shield":1,"Dummy_weapon_r":1}`，卸下后均为 0；持械/卸下变化 7,110 像素、强变化 2,341、最大通道差 218。报告 JSON 13,954 B / SHA-256 `014ef9357c48844712d7c147b890e6443ab525973fde194f3b6d9cac8513928e`；工作台报告 JSON 15,997 B / SHA-256 `d51f9ff229de7fba537d4ae066a6ee3098b3b2a1ed1747a75518ae3c15d7887b`。

## 8. 建议的 Web 实现顺序

1. **先固化纯数据层**：把 73 条 `lookcode.txt`、22 槽节点表、26 项 primitive 预设、三套颜色表与已闭合的 `>=100` 槽挂接规则输出为带源哈希的确定性清单；对条件分支保留 `confidence` 与 `unresolved` 字段。
2. **先做确定性外观解析器**：输入种族/性别/职业、22 个 lookcode dword、32 个装备实例（含实例颜色）与 `activeWeapon`，输出每个视觉槽的 primitive/item NIF、纹理、颜色与可见性；对缺失模型 NIF 返回显式诊断，不生成伪外观。
3. **接入已归档 TObjects 并闭合装备 join**：`Resource/TObjects/*.grs` 已完成全量只读归档并可用于陈设资产抽取；下一步确认 `look_model/look_texture` 到 `objects.grs` NIF、材质与 `objects.txt` 的最终 join，再把独立装备资源纳入换装运行时；确认前不用固定占位模型冒充装备。
4. **再接入协议与持久化**：服务端保存 32 槽 lookcode 与 `activeWeapon`，在装备、卸下、掉落、重连时重算；Web 可映射为 `appearance.updated`，但必须与 `0x30` 的“完整 32 dword”和 `0xaf` 的“只改主动武器并重放 lookcode”语义一一对应。
5. **最后接入渲染与验收**：按 22 槽切换互斥 primitive、挂接物品/装备 NIF，并闭合动态颜色（非零颜色索引乘法近似已接入；原版精确混合、索引 0 清除语义与材质参数组合仍待补齐）；增加 `fallback=0`、槽位互斥、颜色覆盖、装备/卸下/重连与像素可见性回归，再处理 NPC 装备外观覆盖与移动端性能。

步骤 1（确定性数据层）与步骤 2（解析器）已基本完成，步骤 3–5 已部分启动：资源闭包接入、服务端 32 槽派生、浏览器轮廓/贴图替换、武器/盾牌骨架挂接、非零颜色索引 GPU 乘法近似与工作台归档已落地；`TObjects` 资源已全量归档并导出陈设，但装备 `look_model/look_texture → TObjects` join 与独立装备资源接入、`weapon_ammo`、不支持模型、非武器 key 附件、基础预设最终合并与 NPC 外观尚未完成，原版 replace/multiply/diffuse 精确混合、索引 0 清除语义与材质参数组合仍标 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。工作台与文档必须继续区分“部分换装已上线”与“完整原版换装未闭合”。

## 9. 未决问题

1. `look_model` / `look_texture` 到 `Resource/TObjects/objects.grs` NIF、`objects.txt` 组索引与内部材质槽的最终映射。
2. opcode `0x83` 的 16 字节业务 payload，以及外部 socket framing 是否在 `0xb38c` 队列记录外再剥离一层。
3. `b0 = v & 3`、状态记录 `[2]`、bit 8、`param_4/5/7` 与 key 槽 0/1/2/16 的完整条件分支。
4. 32 个线格式 lookcode 槽与客户端 22 槽运行时之间，索引 `22..31` 的保留/扩展语义。
5. 三套颜色表索引 0 的严格“清除/默认”语义、原版 replace/multiply/diffuse 精确混合选择，以及材质槽与全部 22 个 primitive 的逐项对应（当前仅上线非零颜色索引 GPU 乘法近似，精确语义仍为 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`）。
6. NPC 装备外观覆盖的数据源与刷新时机。
7. `lookcode.txt` 基础预设中零值槽的最终回退/清除语义（当前候选合成 `runtimeApplied: false` 的原因）。

## 10. 关联文档

- 装备属性、槽位与技能资料：[SKILLS-AND-EQUIPMENT.md](SKILLS-AND-EQUIPMENT.md)
- 基础 NIF/PNG 资源与 WebGL2 角色/怪物：[M4-3D-CLIENT-CHARACTER-ASSETS.md](../M4-3D-CLIENT-CHARACTER-ASSETS.md)
- 骨架蒙皮与 KF 动画运行时：[M8-SKINNING-ANIMATION.md](../M8-SKINNING-ANIMATION.md)
- 架构与协议总览：[ARCHITECTURE.md](../ARCHITECTURE.md)

