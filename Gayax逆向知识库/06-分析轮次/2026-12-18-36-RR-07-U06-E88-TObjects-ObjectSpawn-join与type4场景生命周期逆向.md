---
title: RR-07-U06 E88 TObjects ObjectSpawn join 与 type4 场景生命周期逆向
date: 2026-12-18
status: completed
tags:
  - gayax
  - rr-07-u06
  - e88
  - c72
  - zoned
  - client
  - objectspawn
  - tobjects
  - specials
  - lifecycle
---

# 2026-12-18-36：RR-07-U06-E88 TObjects/ObjectSpawn join 与 type4 场景生命周期逆向

> [!summary]
> 本轮闭合 `SpawnGroup → ObjectSpawn → Object → sobject.grs` 的权威服务端对象 join 与创建/销毁生命周期，校正 runtime object `+0x1c` 为 model、`+0x1a` 为 height，补齐 `0x01b1 → 客户端 +0x8e → state +0xea → sobject` 传输链；同时独立解析 39 个原始 TOB、`specials.txt`、`specials.grs`、`specials_dds.grs`，证明 `.tob type4` 不存在到 `ObjectSpawn/Object.model` 的服务端 join。产物为 `verify-map-object-join.mjs`、`object-spawn-join.json`、`tob-type4-join.json`、`evidence.json`、`schema.json` 与本报告；`54/54` 项断言通过，连续双跑逐字节一致。残余集中在无第四 token 行的 `lang` 栈残留边界、castle hook 动态执行、64 条非现代 scatter type4、8 条无表行 id、sobject 材质异常和真实抓包。

## 1. 范围、输入身份与复跑产物

- 日期：`2026-12-18`
- 轮次：`36`，证据编号 `E88`，链路 `RR-07-U06 / C72`，优先级 `P0`
- 范围：
  - 纳入：`zoned` 对象表读取、type-8 join、runtime object/spawn object 布局、创建/失败回滚/castle hook/销毁/可见发送；客户端 `0x01b1`、`FUN_00446ec0`、`FUN_0040b530`、`FUN_00432220`/`FUN_00422ba0`、`FUN_00578720`/`FUN_00578440` 与 `specials` 资源链；全部 39 个原始 TOB 与现代 scatter 对齐；`sobject.grs`/`sobject_dds.grs` 与 `specials.grs`/`specials_dds.grs` 审计。
  - 排除：产品运行时代码改造；实时服务端/客户端执行与抓包；动态 castle hook 与栈残留观察；`FUN_0057cc70` 下游草地坡度渲染矩阵；新地图/玩法实现。
- 只读边界：未修改产品运行时代码、共享知识库索引/CSV、资源文件或服务器镜像；未执行 Git 提交、建分支或修改 Issue/PR/Actions。

### 1.1 输入

| 输入 | 逻辑路径 | 字节 | SHA-256 |
| --- | --- | ---: | --- |
| `gayax.bin` | `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin` | 4,337,664 | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` |
| `zoned` | `server/home/game/newworld/zoned/zoned` | 3,380,823 | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` |
| Object 导入 | `gayax-web/imports/gayax-objects.json` | 15,076,639 | `1824ec66563bd57c6f783f5472a30922107ba42a85ec934b141d2b03be9369ca` |
| TObject 索引 | `gayax-web/imports/gayax-tobjects.json` | 4,380,850 | `f7b6f3cd0d019fc69ddae9dce384cf9c586544f148bc77084286361a06f5560a` |
| 环境导入 | `gayax-web/imports/gayax-environment.json` | 61,480,786 | `bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4` |
| `sobject.grs` | `Gayax辉煌客户端/Gayax辉煌客户端/Resource/sobject.grs` | 1,981,568 | `93048347b3ace4bbbb224bfa252860aeafed526587804f2f68d904225e7243ad` |
| `sobject_dds.grs` | `Gayax辉煌客户端/Gayax辉煌客户端/Resource/sobject_dds.grs` | 2,691,463 | `bdb905fcbe9aabaa46f3338a66577f9cb7fe32f3f00c65f52a7137579989c360` |
| `specials.grs` | `Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials.grs` | 25,584,414 | `2569d3d698ae8107ab9c2ea38aaf8c60a4a6e3d8caab65130a2de22cbfbf12f2` |
| `specials_dds.grs` | `Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials_dds.grs` | 16,400,597 | `cdf3abff6b319522380a5c0f59d261509473ac0b7be958f65ae0ed1df0ea580b` |
| `specials.txt` | `gayax-web/imports/gayax-tobjects/text/specials/specials.txt` | 2,706 | `ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236` |
| 原始 TOB 聚合 | `gayax-web/imports/gayax-client/map/tob/z*.tob`（39 个） | 462,560 | `b64b6b42af72d857a8d8d8b3afe6d7ed2df0e54d1ea0a075837f5c5deff26ffa` |

TOB 聚合串口径为按 `sourceZoneId` 排序后逐行 `${path}\t${bytes}\t${sha256}\n` 的 UTF-8 SHA-256。脚本同时解析服务端 ELF32 与客户端 PE32，校验 18 个服务端函数入口指纹、26 条直接 call、9 条字符串、17 条指令、24 个客户端函数指纹、35 条直接 call、16 条字符串、8 条指令和 6 张客户端表的 11 处相对偏移引用。

### 1.2 可复跑产物与双跑证明

| 产物 | 字节 | 行数 | SHA-256 |
| --- | ---: | ---: | --- |
| `gayax-web/scripts/verify-map-object-join.mjs` | 183,328 | 5,064 | `0f8f388393d0f9ecccd58c2ee18ad7eb5ee1fa5dad554b757155b508eb319aab` |
| `gayax-web/output/reverse-e88-map-object-join/object-spawn-join.json` | 1,995,495 | 71,053 | `e5c311dcce02865479ee844750596b344c9604d44f76716e09de912174b6ab7b` |
| `gayax-web/output/reverse-e88-map-object-join/tob-type4-join.json` | 1,126,767 | 36,122 | `e056fab1f13e1b6030ae8c2e5fb9ba47afb067a030b293a13753474031707700` |
| `gayax-web/output/reverse-e88-map-object-join/evidence.json` | 256,152 | 8,318 | `1d91a8655e7cdae4af5d9318eb1fc9c2e1cb69badb760ec722bc3ccf8012c0f6` |
| `gayax-web/output/reverse-e88-map-object-join/schema.json` | 15,306 | 700 | `82b9c94cf37ef4724f67277ae070dab22fee06e282c96d1b8c6b208563a5fd21` |

复跑命令：

```powershell
node gayax-web/scripts/verify-map-object-join.mjs
```

- 连续运行两次，退出码均为 `0`。
- 两次均为 `54/54` 通过、`0` 失败、`failedChecks=[]`。
- 两次 `object-spawn-join.json`、`tob-type4-join.json`、`evidence.json`、`schema.json` SHA-256 均与上表一致。
- `schema.json` 使用 JSON Schema 2020-12；顶层 `properties` 与 `required` 严格等于 `evidence.json` 的 22 个顶层键，`additionalProperties=false`，并定义 `#/$defs/objectSpawnJoinArtifact` 与 `#/$defs/tobType4JoinArtifact`。五条连续性不变量覆盖 `summaryTotals`、`failedChecks`、`identityContinuity`、`evidenceDigest`、`artifactSchemas`。

## 2. 证据等级与结论总览

| 等级 | 本轮口径 |
| --- | --- |
| `A` | 文件/函数/字符串/指令哈希、表数据、GRS 条目/引用与原始 32B TOB 字段可直接复算 |
| `A/B` | 创建、回滚、发送、销毁与客户端分派顺序由符号、直接 call、指令和确定性夹具闭合，未做真实联机会话互证 |
| `C` | 循环栈残留、动态 castle 状态、运行时材质绑定和缺失链策略仍需动态或显式产品策略 |
| `D` | 可见性时序、真实 0x01b1/despawn 抓包与端到端回放需原始客户端/服务端环境补充 |

| ID | 等级 | 结论 |
| --- | --- | --- |
| `RR07U06-E88-01` | A | `read_objectspawn_table` 执行 `SpawnGroup.type=8` 的 distinct LEFT JOIN；行 `0x10` 字节，CastleId 非零先经 `is_valid_castleid`，无效则日志并归零。 |
| `RR07U06-E88-02` | A | 2,378 条 ObjectSpawn 中 2,376 条完整连接对象与 SpawnGroup；2,370 条进入 type-8 对象路径，1 条缺 Object、2 条缺 SpawnGroup、6 条引用 type2 组。 |
| `RR07U06-E88-03` | A | 权威链为 `SpawnGroup.SpawnGroupID → ObjectSpawn.SpawnGroupID → ObjectSpawn.ObjectID → Object.ObjectId → Object.model → sobject.grs:/%04d.NIF`。 |
| `RR07U06-E88-04` | A | model 经 `runtime +0x1c → spawn +0x34 → wire +0x8e → client state +0xea`；`runtime +0x1a` 是 height。 |
| `RR07U06-E88-05` | A/B | type-8 创建、失败清理、castle hook、可见发送与销毁顺序由 call/指令锚点闭合；`0x01b1` 为 300B（`0x12c`）记录，magic `0xb38c`、len `0x128`、opcode `0x01b1`。 |
| `RR07U06-E88-06` | A/B | `1012` 归一化为 `112` 且通过 `<300` 门控，但资源仍按原始 id 查 `/1012.NIF`；失败原因是 `sobject.grs` 无该项。 |
| `RR07U06-E88-07` | A | `sobject.grs` 30 个合法 NIF 4.2.1.0，`sobject_dds.grs` 62 个 DDS；62 次引用/60 唯一名，存在跨模型、重复、无引用及未引用 DDS 异常。 |
| `RR07U06-E88-08` | A | 39 个 TOB 共 462,560B / 14,455 条 32B 记录；原始字段与环境 JSON 完全一致；type4 共 1,147 条、29 个源区、98 个唯一 id。 |
| `RR07U06-E88-09` | A | 现代 scatter 覆盖 1,083 条 type4：1,075 映射、8 未解析；其余 64 条位于现代 scatter 之外的源区。 |
| `RR07U06-E88-10` | A/B | `specials.txt` 是连续 id `0..99` 的 100 行表；0..99 覆盖 1,139 条 raw type4，100/100 大小写不敏感命中 `specials.grs`，94 条大小写精确一致；100..107 无表行并对应 8 条未解析记录。 |
| `RR07U06-E88-11` | C | `FUN_00578440` 无第四 token 行可能比较残留栈槽，`lang` 不能伪造成确定布尔值；id 49 的 `lnag` 明确不匹配。 |
| `RR07U06-E88-12` | A/B | `.tob type4.id` 与 `ObjectSpawn/Object.model` 无 join：前者走客户端 `specials.txt → specials.grs`，后者走服务端 `SPAWN_OBJECT → sobject.grs`。 |
| `RR07U06-E88-13` | A | `FUN_0057cc70` 是草地/地形 family 元数据路径；`FUN_00578720` 六表基址为 `0x5e1c/0x611c/0x641c/0x6b24/0x7de4/0x84ec`。 |

## 3. 服务端 ObjectSpawn join 与对象模型

### 3.1 查询与 join 规则

`read_objectspawn_table`（`0x08058a58`）的 SQL 字符串位于 `0x08143240`：

```sql
select distinct ObjectSpawnID, ObjectSpawn.SpawnGroupID, ObjectID, CastleId
from SpawnGroup left join ObjectSpawn on SpawnGroup.SpawnGroupID=ObjectSpawn.SpawnGroupID
where SpawnGroup.type=%d and ZoneID=%hu
order by ObjectSpawnID limit %d
```

`%d` 为 `8`（`SPAWN_OBJECT`），结果行 `0x10` 字节：

| 偏移 | 大小 | 类型 | 字段 |
| ---: | ---: | --- | --- |
| `+0x00` | 4 | `u32le` | `ObjectSpawnID` |
| `+0x04` | 4 | `u32le` | `SpawnGroupID` |
| `+0x08` | 4 | `u32le` | `ObjectID` |
| `+0x0c` | 2 | `u16le` | `CastleId` |

`CastleId != 0` 时调用 `is_valid_castleid()`；无效值写 `<DBERR>read_objectspawn_table: invalid castle_id. set to 0.`（`0x08143360`）并归零后再存入表。运行时由 `tick_spawngroup_repop_check → spawn_object_in_group` 按 `SpawnGroupID` 扫描该 type-8 表；只有 `SpawnGroup.type == 8` 会被 `SPAWN_OBJECT` 消费。

### 3.2 全量数据对齐

| 表/关系 | 行数 | 结果 |
| --- | ---: | --- |
| `objects` | 1,204 | 1,204 个唯一 `ObjectId`，20 个模型 id |
| `objectSpawns` | 2,378 | 2,378 个唯一 `ObjectSpawnId`，无重复 |
| `spawnGroups` | 32,069 | 32,069 个唯一 `SpawnGroupID`；type 分布 `2:29,653`、`5:46`、`8:2,370` |
| ObjectSpawn → Object | 2,377 匹配 / 1 缺失 | 缺失 `9900000 / 990000 / Object101 / CastleId0` |
| ObjectSpawn → SpawnGroup | 2,376 匹配 / 2 缺失 | `520002 / 5200809 / Object520002 / 0` 与上条 |
| 完整 join | 2,376 | 进入 type-8 对象链 2,370 条，唯一 SpawnGroup 2,370 |
| type-8 缺模型资源 | 0 | 19 个使用模型全部命中 `sobject.grs` |
| type-8 组无 ObjectSpawn | 0 | 2,370 个 `SPAWN_OBJECT` 组全部被覆盖 |
| 其他已匹配组类型 | 6 | 全部为 type2：`204000/2040513`、`204001/2040552`、`204002/2040553`、`29933180/2993318`、`29933570/2993357`、`29933580/2993358` |
| 非零 CastleId | 5 | 全部为 `100`：`100007`、`100010`、`100014`、`100015`、`100017` |
| castle hook 候选 | 2 | category=3 且 CastleId≠0：`100007`、`100014` |

`Object.model` 共 20 个 id：`1,3,4,5,6,7,8,9,1000..1007,1012,2000,2001,2007`；type-8 使用其中 19 个，**不含 `1012`**。type-8 分布：

| model | 次数 | model | 次数 | model | 次数 | model | 次数 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2 | 3 | 2 | 4 | 730 | 5 | 669 |
| 6 | 531 | 7 | 159 | 8 | 159 | 9 | 1 |
| 1000 | 29 | 1001 | 35 | 1002 | 21 | 1003 | 2 |
| 1004 | 2 | 1005 | 1 | 1006 | 19 | 1007 | 4 |
| 2000 | 1 | 2001 | 2 | 2007 | 1 |  |  |

### 3.3 runtime object 与 spawn object 布局

`make_object`（`0x080f9bb0`）分配 `0x54` 字节，关键字段：

| 偏移 | 大小 | 字段 | 来源/说明 |
| ---: | ---: | --- | --- |
| `+0x08` | 4 | `ObjectId` | 数据库对象 id |
| `+0x0c` | 4 | `SpawnGroupID` | 生成组 |
| `+0x14` | 2 | `CastleId` | 城堡 id |
| `+0x16` | 1 | `category` | `Object.category +0x18` |
| `+0x18` | 1 | `level` | `Object.level +0x1a` |
| `+0x1a` | 2 | `height` | `Object.height +0x16` |
| `+0x1c` | 2 | `model` | `Object.model +0x14` |
| `+0x30/+0x34/+0x38/+0x3c` | 4×4 | `x/y/z/orientation` | 世界位置与朝向 |
| `+0x4c` | 1 | `RegenRate` | 刷新率 |

`make_spawn_object`（`0x0808aa4c`）分配 `0x14d0` 字节：`+0x04` 为 `typeBits = (old & 1) | 0x10`，`+0x06` 为 runtime category，`+0x14` 回指 runtime object，`+0x2c` 为 category，`+0x34` 从 runtime `+0x1c` 复制 model，`+0x3c` 从 runtime `+0x18` 复制 level，`+0x154/+0x158/+0x15c/+0x160` 为坐标/朝向。

> [!warning] 关键偏移纠正
> runtime object 的 **model 是 `+0x1c`**，不是旧记录中的 `+0x1a`；`+0x1a` 是 height。可执行锚点分别为 `0x080f9c7a`（model）与 `0x080f9c88`（height）。

### 3.4 sobject GRS 资源审计

- `sobject.grs`：root `/model/sobject`、version 0、30 个 `/0001..2012.NIF`，全部为合法 `NetImmerse File Format 4.2.1.0`。
- `sobject_dds.grs`：root `/textures/sobject`、version 0、62 个 DDS。
- `decodeGrsResource` 的固定密钥流双异或与原始资源切片逐字节一致（`doubleXorIdentity=true`）。
- NIF 文本共解析出 **62 次 DDS 引用 / 60 个唯一 DDS 名**，异常如下：
  - **跨模型引用**：`/1002.NIF` 除 `1002_00.DDS`、`1002_01.DDS` 外还引用 `1001_02.DDS`；
  - **重复引用**：`/1004.NIF` 两次引用 `1004_01.DDS`；
  - **无 DDS 引用**：`/1007.NIF`；
  - **未被引用 DDS**：`/1004_02.dds`、`/1007_00.dds`。
- 30 个 NIF 中，type-8 未使用的 11 个为：`0002`、`2002`、`2003`、`2004`、`2005`、`2006`、`2008`、`2009`、`2010`、`2011`、`2012`。

## 4. 服务端对象创建、可见发送与销毁生命周期

### 4.1 创建与失败清理

创建顺序：

1. `tick_update`（`0x08062868`）调用 `tick_spawngroup_repop_check`（`0x08061db4`）；
2. `tick_spawngroup_repop_check` 调用 `spawn_object_in_group`（`0x0808bc9c`）；
3. `object_id2idx`（`0x08088338`）；
4. `make_object` → `add_object` → `make_spawn_object` → `add_spawn`；
5. `spawn_set_dirty_zonespawn`（`0x080b4a50`）；
6. `process_event_cause_trigger_effect`（`0x0806401c`）。

失败清理：

- `make_spawn_object` 返回空：`delete_object(runtimeObject)`；
- `add_spawn` 返回值不为 1：`free(spawnObject)` 后 `delete_object(runtimeObject)`。

Castle hook 分支（`spawn_object_hook`，`0x0808bee0`）要求 `runtime CastleId != 0`、`category == 3`（hookpnt）、`find_castle(CastleId)` 非空且找到对应 point entry；内部依次 `object_id2idx(0x186a4)`、`find_object(castleId*100 + hookPointIndex + 0x14)`、`make_object_hook`、复制 point object `+0x30..+0x3f` 坐标、`add_object`、`make_spawn_object`、`add_spawn`、`spawn_set_dirty_zonespawn`。

### 4.2 可见发送与 0x01b1 记录

- 四个入口调用 `send_zone_spawn_single`（`0x0808cda4`）：`perform_sync_spawn`、`send_zone_spawn_all`、`send_all_spawn_in_zone`、`send_zone_spawn`。
- 函数清空 300B（`0x12c`）本地记录；记录 `+0x8e` 为 `spawn+0x34` 的模型 id，`+0x98` 为 type bits 归一化结果。
- `DoZoneSpawn98`（`0x0808de1c`）写入 8B wire 头：

| 偏移 | 大小 | 字段 | 值 |
| ---: | ---: | --- | --- |
| `+0x00` | 2 | magic | `0xb38c` |
| `+0x02` | 2 | length | `0x128` |
| `+0x04` | 2 | opcode | `0x01b1` |
| `+0x06` | 2 | timecode | 运行时写入 |

类型归一化锚点包括 `0x16 → 1`、`0x18 → 2`、`0x10 → 8`（type bits 右移后写入记录 `+0x98`）。

### 4.3 销毁顺序

`despawn_object_announce`（`0x0808c774`）严格按序：

1. `send_zone_despawn_to_visible`（`0x0808dfcc`）；
2. `spawn_gone_away_from_list`（`0x0808feb4`）；
3. `session_clear_vis_dirty`（`0x08077888`）；
4. `delete_spawn`（`0x0808adc0`）；
5. `delete_object`（`0x080f9844`）。

观察到的额外调用方：`tick_object_door_manage`、`tick_object_barrier_manage`、`process_gathering_result`、`interpret_and_execute_eventeffect`、`change_castle_nation`。

## 5. 客户端 `0x01b1 → sobject` 与 1012 纠正

### 5.1 分派与字段传输

`FUN_0045c380` 的 `0x1b1` 分支（call `0x0045f206`）进入 `FUN_00446ec0`，再到 `FUN_00408ed0`：

1. wire 记录模型字段 `+0x8e` 在 `0x00446f2e` 做零值检查；
2. 在 `0x0044719d` 把模型复制到客户端状态槽 `+0xea`；
3. 可见对象 builder `FUN_0040b530` 在 `0x0040b548` 要求状态 `+0x08 == 8`；
4. 在 `0x0040b55b` 读取状态 `+0xea` 并调用 `FUN_00432220`。

### 5.2 模型 id 归一化与 1012

`FUN_00432220` 调用 `FUN_00422ba0` 求归一化 id，只有归一化结果 `< 0x12c (300)` 才继续；随后把**原始 id**传给 `FUN_00422ac0`，后者以 `%04d` 构造 `data/sobject/%04d` 与 `/model/sobject/%04d` 资源路径。

确定性字节夹具包含 `1000→100`、`1012→112`、`1100→200`、`2007→207`、`2099→299`、`2100→300`（拒绝）、`3000→0`。因此：

- `1012` **没有被归一化拒绝**（`112 < 300`）；
- 加载器仍查原始 `/1012.NIF`；
- `sobject.grs` 只有 30 个模型条目且不含 `1012.NIF`，所以失败发生在资源缺失。
- `ObjectId 7308544` 是唯一 `model=1012` 的对象，不属于任何 type-8 ObjectSpawn。

## 6. TOB type4、specials 表与资源边界

### 6.1 原始 TOB

39 个原始 TOB 共 **14,455** 条 32B 记录，类型分布：

| type | 数量 | type | 数量 |
| ---: | ---: | ---: | ---: |
| 0 | 1,972 | 1 | 193 |
| 2 | 830 | 3 | 5,864 |
| 4 | 1,147 | 6 | 10 |
| 7 | 3,488 | 10 | 636 |
| 100 | 315 |  |  |

32B 标准布局：`type u32@0`、`id u16@4`、`flags u16@6`、`clientWorldX/Y f32@8/+12`、`elevation f32@16`、`transformA f32@20`、`transformB f32@24`、`boundExtent f32@28`。type10 的语义另由环境镜像展开，脚本通过 `rawHex` 对全部 636 条做 32B 原始字节一致性校验；其余 13,819 条按标准字段逐项校验，14,455/14,455 全部一致。

type4 合计 **1,147 条 / 29 个源区 / 98 个唯一 id**；flags 分布 `0:1095`、`1:6`、`2:13`、`3:3`、`32769:5`、`32770:15`、`32771:10`。

### 6.2 现代 scatter 覆盖

| modern zone | raw type4 | mapped | unresolved | out of bounds |
| ---: | ---: | ---: | ---: | ---: |
| 199 | 184 | 176 | 8 | 0 |
| 299 | 642 | 642 | 0 | 0 |
| 399 | 159 | 159 | 0 | 0 |
| 410 | 7 | 7 | 0 | 0 |
| 499 | 83 | 83 | 0 | 0 |
| 599 | 8 | 8 | 0 | 0 |
| **合计** | **1,083** | **1,075** | **8** | **0** |

- 现代 scatter 共 6,136 个 key：type3 5,053（含 2 条 out-of-bounds）与 type4 1,083。
- 8 条未解析记录：modern zone `199`、source zone `100`、recordIndex `7..14`、id 依次 `107,106,105,104,103,102,101,100`、flags 全 `0`、status 全 `UNRESOLVED_MODEL_REFERENCE`。
- 剩余 **64 条 raw type4 不在现代 scatter**：zone `120:17`、`121:24`、`221:13`、`321:10`；它们的表 id 均在 `0..99`，但没有现代 scatter 映射。

### 6.3 specials.txt 与 FUN_00578440

- `specials.txt` 2,706B / 101 逻辑行：100 条记录 `id 0..99` 连续，无重复、无 invalid 行；第 101 行是注释 `#`。CRLF 共 100 个。
- 第三条 token：`ani` 8 条（id `33,69,71,72,73,74,84,98`）、`noani` 92 条。
- 第四条 token：精确 `lang` 22 条（id `45,46,47,48,51,53,54,55,56,57,59,60,61,62,63,76,77,78,79,81,82,83`）；`lnag` 1 条（id `49`），明确不匹配 `lang`。
- 缺第四 token 共 77 条：前 45 条（id `0..44`）以及在首个四 token 行之后的 32 条。
- **C 边界**：`FUN_00578440` 的 `local_468/local_434` 未在循环间清零；缺第四 token 的行可能比较残留/未初始化栈槽。产物只对显式第四 token 赋确定布尔值，其余记为 `languageFlag=null`、`languageFlagStatus=c-residual-stack-not-determined`，不把 `lang` 伪造成确定值。

### 6.4 specials 资源与匹配

- `specials.txt` 名称到 `specials.grs` 的 190 个 NIF：**100/100 大小写不敏感命中**，**94/100 大小写精确一致**；仅大小写差异的 id 为 `0,1,2,3,50,85`。未使用 NIF 为 90 个。
- `specials.grs`：191 条目（190 NIF + `/specials.txt`），全部 NIF 版本 `4.2.1.0`；包内 `/specials.txt` 与外部文件字节/SHA 完全一致。
- `specials_dds.grs`：618 个 DDS。190 个 NIF 共 608 次 DDS 引用、607 个唯一名，按 basename 全部可解析（未解析 0；11 个未被引用 DDS）。
- 客户端表加载入口 `FUN_00578720`（`0x00578720`），文本解析 `FUN_00578440`，资源加载 `FUN_005785b0`；相关资源格式串为 `data/tobjects/specials/%s`、`/tobjects/specials/%s`、纹理前缀 `/textures/specials`。

### 6.5 无 ObjectSpawn ↔ TOB type4 join

两条链必须保持隔离：

```text
ObjectSpawn.SpawnGroupID -> SpawnGroup(type=8)
ObjectSpawn.ObjectID     -> Object.ObjectId
Object.model             -> sobject.grs:/%04d.NIF

.tob type4.id (0..99)    -> specials.txt[id].name -> specials.grs/NIF
```

产物 `tob-type4-join.json` 顶层和两份 join 契约均输出：

```json
{
  "objectSpawnToTobType4": {
    "established": false,
    "joinKey": null
  }
}
```

没有数值、名称或归档条目层面的 join；不得用 type4.id 去回填 `Object.model` 或 `sobject.grs`。

## 7. 本轮纠正与撤回

| ID | 主题 | 旧读法/风险 | 纠正 |
| --- | --- | --- | --- |
| `E88-COR-01` | runtime model offset | 旧摘要把 model 写在 `+0x1a` | `+0x1a` 是 height；model 是 `+0x1c`，且全链偏移为 `+0x1c → +0x34 → +0x8e → +0xea` |
| `E88-COR-02` | 客户端六表基址 | trees 被读成 `+0x601c` | 六表对象相对偏移为 `0x5e1c/0x611c/0x641c/0x6b24/0x7de4/0x84ec`，容量 `64/64/150/400/150/30` |
| `E88-COR-03` | model 1012 | 旧读法称“归一化拒绝 1012” | `1012→112` 通过 `<300` 门控；真正失败是原始 `/1012.NIF` 不在 `sobject.grs` |
| `E88-COR-04` | `FUN_0057cc70` | E70 将 `FUN_0057cc70` 归为 `.tob type4`/建筑高程分支 | 撤回。它是从 `FUN_0057bbe0`/`FUN_0057bd70` 进入的草地/地形 family 元数据路径；`FUN_00424720(family)==4` 是 family 元数据分支，不是 TOB type4 |
| `E88-COR-05` | `FUN_00578440` lang | 把 language flag 当成逐行确定布尔值 | 只在显式第四 token 时确定；缺第四 token 行是 C 级栈残留边界，id 49 的 `lnag` 明确不匹配 |

`FUN_0057cc70` 证据链：`FUN_0057bbe0` 在 `0x0057bd4e` 写对象 `+0x8c`；`FUN_0057cc70` 在 `0x0057cc95` 与 `0x0057cdb0` 两次有符号读取 `+0x8c`；其 detail 格式串位于 `0x00808bc4`，内容 `Data/zone/%03d/grass%04d%04d.raw`，SHA-256 `bb4a3c449a62b376b3fe01cc1e2c7f4d61f06c9b6b5812f11341e488d1d60544`。

## 8. 正向实现要求

1. 只将 `SpawnGroup.type == 8` 的 `SpawnGroupID → ObjectSpawn.SpawnGroupID` 接入 `SPAWN_OBJECT`；type2 与孤立行进入显式 quarantine。
2. 以 `ObjectSpawn.ObjectID → Object.ObjectId → Object.model → sobject.grs:/%04d.NIF` 为唯一模型绑定；不要用 TOB/specials 表替代。
3. 保持模型传输偏移 `runtime +0x1c → spawn +0x34 → wire +0x8e → client state +0xea`，不要把 height `+0x1a` 当成 model。
4. `0x01b1` 按 `0x12c` 记录解析：magic `0xb38c`、len `0x128`、opcode `0x01b1`、model `+0x8e`、type `+0x98`，并保留 typeBits 归一化表。
5. 创建按 `make_object → add_object → make_spawn_object → add_spawn → dirty zone → trigger effect`；两个失败分支分别回滚 runtime object 与 spawn object。
6. 销毁按 `visible despawn → gone-away list → visibility dirty clear → delete_spawn → delete_object`。
7. `.tob type4.id 0..99` 独立经 `specials.txt[id]` 查 `specials.grs`；id `100..107` 与 64 条非现代记录保持显式 unresolved/unmapped，不猜测模型。
8. `1012` 归一化为 `112` 后仍需按原始 id 查 `/1012.NIF`；不得静默改查 `112.NIF`。
9. 原样保留 sobject 材质异常：`1002 → 1001_02.DDS`、`1004` 重复 `1004_01.DDS`、`1007` 无 DDS、两个未引用 DDS；不要用启发式纹理替换。
10. 客户端六表偏移/容量与 `FUN_00578720` 保持一致；`FUN_0057cc70` 的草地 family 语义与 TOB type4 分开实现。

## 9. 残余与下一轮证据

| ID | 等级 | 残余项 | 影响 | 下一证据 |
| --- | --- | --- | --- | --- |
| `RR07U06-E88-R01` | C | `FUN_00578440` 缺第四 token 行的 `lang` | 不能声称逐行确定的 language 布尔值 | 用受控 `specials.txt` 夹具运行原客户端观察标志，或动态跟踪栈槽初始化 |
| `RR07U06-E88-R02` | C | Castle hook 动态分支 | 两条候选 row 的实时 castle/point 查找结果未执行 | 以有效/无效 CastleId 与命中/缺失 point 夹具跑 `zoned` 并抓取生成事件 |
| `RR07U06-E88-R03` | C | 64 条非现代 scatter type4 | 原始位置/名称已知，但现代区组合映射未定义 | 从原客户端 map/zone 加载流程确认是否归档或二次重映射 |
| `RR07U06-E88-R04` | C | 8 条 id 100..107 | 无 specials.txt 行，现代 scatter 未解析 | 查原地图覆盖表/运行日志或明确 quarantine 策略 |
| `RR07U06-E88-R05` | C | 3 条缺失 Object/SpawnGroup 行 | 严格 join 会丢弃或隔离 | 确认历史 retired 数据或缺失链接导入策略 |
| `RR07U06-E88-R06` | C | sobject 材质绑定异常 | 启发式替换会偏离原始资源 | 用原客户端渲染日志核对 1002/1004/1007 材质 |
| `RR07U06-E88-R07` | D | 真实 0x01b1/despawn 抓包 | 静态顺序未覆盖可见性时序 | 在原客户端跨可见边界移动并抓包回放 |
| `RR07U06-E88-R08` | C | `FUN_0057cc70 → FUN_00581850` 最终草地矩阵 | 本轮仅纠正归属与 family 读 | 以单 family fixture 继续下游并对照原始地形细节 |
| `RR07U06-E88-R09` | C | `specials` 大小写折叠与材质槽解析 | 名义命中不代表运行时 case-fold/材质槽完全闭合 | 以混合大小写夹具跟踪 `FUN_005843f0`/`FUN_005823b0`/`FUN_0041cf10` |

## 10. 本轮未改范围

- 未修改任何游戏服务端、Web 客户端、导入器或地图渲染运行时代码。
- 未修改共享知识库索引、CSV、GRS 资源或解包素材。
- 未创建/切换 Git 分支，未提交，未修改 Issue、PR、Project 或 GitHub Actions。
- 本轮交付范围为脚本、四个确定性 JSON、本报告；未执行运行时版本 bump。
