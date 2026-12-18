# RR-06/RR-07/RR-16-E138：Portal→Event、CreateLocID 与 499↔410 静态闭环

- 证据编号：`E138`；轮次：`96`；Issue：`#100`；路线：`RR-06 + RR-07 + RR-16`
- 日期：`2026-12-19`；状态：`static-scope-closure-complete-runtime-open`
- 覆盖范围：`E134-R04/R05/R06` 静态子范围、Portal 目的地锚点与 Portal→Event 静态链、CreateLocID `1..5` 与 `2/4`、`UseAllZone` 客户端/服务端路径、499↔410 六个支撑向量及 original full-table / Web active-only 根因
- 断言：`495/495` 通过（`originalEvidence=473`、`contract=22`、`failed=0`、跨文档 ID 全局唯一）
- 产物：exact-set 四件位于 `gayax-web/output/reverse-e138-portal-event-create-location-closure/`，由 `--write` 实时重算、写入并逐字节回读
- 只读边界：未读取或重算 E137 的 `47-center / 43-divergence` 矩阵；未修改 E134/E137 脚本与产物、E136、W026/W027/W029、`gayax-web/data/`、产品源码、共享知识库索引/路线图/CSV、既有历史证据或 Git 历史；未联网、启动 VM/GUI/服务或运行原客户端/数据库

> [!danger] 证据边界
> **仅静态闭环，不是 live 1:1**。本轮证据来自规范二进制字节、符号与指令锚点、MySQL FRM/MYD 原始行、归档 JSON、当前 Web 源码锚点及确定性纯函数模型；没有在线抓包、实机进程、SQLite 最终写回或 GUI/Portal 场景观测。

> [!summary]
> `Portal.zoneID` 是目的地锚点而非来源区或触发门；服务端 `cast_art / do_event_effect → do_direct_effect → handler / DoUpReply* → process_player_zoneid_area → make_eventmsg → send_eventmsg → heartbeat → perform_eventcheck → do_event_process → do_event_* → locate_player_zoneid_area / gsend_up_leave_zone` 静态调用链闭合。`eventmsg` 节点为 `28 B`，`duePulse@+0x0c`、参数高 16 位 `+0x12/+0x16`、`next@+0x18`，按 `duePulse` 升序排队并由 `head.duePulse <= currentPulse` 泵出。**真正默认隐藏 CreateLocID `2/4` 的是 `FUN_0043af10`**；`FUN_0043b530` 的 race 输出固定为 `{0,2,4}`，其 `UseAllZone=false` 分支的 `1→0 / 3→4` 对该值域是空操作。服务端接受 CreateLocID `1..5`，复制 zone/x/y/z 到 `player+0xb9c0..+0xb9cc`，不复制 heading；Web 仍只消费 `1/3/5`。499↔410 的 original full-table（55 行、ZoneID 升序）与 Web active-only（`active17` 循环内过滤）在六个既有向量上固定分歧 3 项；Web 成员盒与 18 单位出口带是显式适配。E94 Event 表/effect slot 属另一层队列，不能替代已编译的 eventmsg 链，也不提供 36 个 Web 门的具体技能/Event 数据绑定。

## 1. 证据分级与输入锚点

| 级别 | 本轮内容 | 结论强度 |
|---|---|---|
| A | `zoned` ELF32、`gayax.bin` PE32、`gayax.ini`、Portal/ZoneData FRM/MYD、`zone_list/test`、归档 JSON 的实时字节哈希与原始行 | 原始字节、符号、指令与表行直接证据 |
| A/B-static | Portal→eventmsg 调用链、eventmsg 布局与队列、UseAllZone/race/action/CreateLocID 路径、499↔410 双解析模型 | 原始锚点后验 + 确定性纯函数/队列模型 |
| B-observed-web | 当前 Web Portal authority、starter 消费、active17、499↔410 成员盒/出口带与过渡函数 | 当前工作树快照，`snapshotScope=observed-current-working-tree` |
| C-open | Portal 场景视觉/动画/碰撞/在线触发时点、36 门逐门技能/Event 数据绑定、旧 Zone 102/204 可玩性、active-only 产品策略、真实客户端/数据库/GUI/在线会话 | 未观测，保持开放 |
| D | 修改 E134/E137 及其产物、E136、W026/W027/W029、`gayax-web/data/`、共享索引/路线图/CSV、产品源码或 Git 历史；宣称 live 1:1 | 明确排除 |

根对象固定为 `staticOnly=true`、`runtimeClaim=false`、`generatedAt=2026-12-19T00:00:00.000Z`。输入带 `claimedGloballyFrozen=false`；任一输入变化后必须重跑验证器，不得沿用旧摘要。

| 输入键 | 字节 | SHA-256 |
|---|---:|---|
| `zoned` | 3,380,823 | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` |
| `clientBin` | 4,337,664 | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` |
| `clientIni` | 4,371 | `1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833` |
| `portalFrm` | 8,768 | `6d677fc7e64340df1ebbcc77115cf753cd3f7e26154a1b62c867e9323a0637bf` |
| `portalMyd` | 1,302 | `01af9350bea75f334620416bfc3a6000e74d81ea08b0c3120da18f2e24527794` |
| `zoneDataFrm` | 9,409 | `4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9` |
| `zoneDataMyd` | 18,755 | `124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69` |
| `activeZoneList` | 93 | `edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3` |
| `characterInit` | 1,292,677 | `16ef3c6f3bb8a9087df4a6f78f88af7a828b6160d28b195e108eb3d08bab35f6` |
| `contentJson` | 31,018,491 | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` |
| `e94EventContract` | 25,964 | `be254dfba68bfb8ecc0738139082658fc733df1698f162aaff054b8a6fcfdf39` |
| `e94Report` | 33,037 | `fd28c91db2c245a8cf8dda8464623ad81fd9e13772b5da568f9eb9f31b89b63b` |
| `e134Evidence` | 309,825 | `15a7637cd1b7853a93f5a52718478e3c5c5f7bc5a3f81a1608840a4a60b5a475` |
| `e134Contract` | 57,242 | `4b21080714f2f9256fc2f048fa111a6f3b0dc519b07217e2c2a5f69d9ef944c7` |

## 2. Portal 目的地锚点与 Portal→Event 静态链

- `Portal` 表 `31 B/行`、42 物理行/有效行；`zoneID` 统一解释为**目的地锚点**，Portal 行不编码来源区、触发门或技能。
- 六个 Web 消费锚点：

| Portal | 目的地 Zone | x | y | z | 原表物理行 |
|---:|---:|---:|---:|---:|---:|
| 10101 | 101 | -8967 | 42998 | 15 | 8 |
| 12001 | 120 | -3048 | 47858 | 45 | 15 |
| 20101 | 201 | 14685 | 9149 | 186 | 20 |
| 22001 | 220 | -2513 | 9066 | 257 | 26 |
| 30101 | 301 | 28803 | 21386 | 327 | 31 |
| 32001 | 320 | 27312 | 27968 | 362 | 37 |

- 规范服务端链共钉住 `34` 个函数区、`55` 条直接调用边与 `8` 个 caller-closure 目标：
  - 上游：`cast_art` / `do_event_effect` → `do_direct_effect`。
  - 直效派发：`do_direct_effect` 的 `0x13 / 0x4c / 0x4d / 0x56 / 0x57` 分别进入 teleport / gate / translocate / evacuation / summonhero handler。
  - 入队：direct handlers 与 `DoUpReplyTransLocate` / `DoUpReplySummonHero` 调用 `process_player_zoneid_area → make_eventmsg → send_eventmsg`。
  - 泵：`heartbeat → perform_eventcheck → get_current_pulse / do_event_process / delete_eventmsg`。
  - 出队处理：`do_event_process` 的 type `0x07 / 0x0e / 0x0f / 0x10 / 0x11` 分别进入 effect / teleport / gate / evacuation / summonhero，再调用 `find_spawn`、`find_portal`、`locate_player_zoneid_area` 与 `gsend_up_leave_zone`。

| Event type | Handler | Call site |
|---|---|---|
| `0x07` | `do_event_effect` | `0x081152a6` |
| `0x0e` | `do_event_teleport` | `0x0811532a` |
| `0x0f` | `do_event_gate` | `0x0811533a` |
| `0x10` | `do_event_evacuation` | `0x0811534a` |
| `0x11` | `do_event_summonhero` | `0x0811535a` |

`eventmsg` 确定性模型：

| 字段 | 偏移 | 语义 |
|---|---:|---|
| `actorId` | `+0x00` | u32 |
| `targetId` | `+0x04` | u32 |
| `type` | `+0x08` | u32 |
| `duePulse` | `+0x0c` | i32；`get_current_pulse() + delay` |
| `parameter5Low16` / `parameter4High16` | `+0x10` / `+0x12` | `word[0x10] = param5 \| (param4 << 16)`；Portal ID 为 param4 高 16 位 |
| `parameter7Low16` / `parameter6High16` | `+0x14` / `+0x16` | `word[0x14] = param7 \| (param6 << 16)` |
| `next` | `+0x18` | 入队初始为 0，随后链接 |

节点固定 `28 B`；按 `duePulse` 升序插入，相等时排在既有节点之后；泵条件为 `head.duePulse <= get_current_pulse()`。队列夹具验证 pulse `20` 按顺序消费 `10a / 10b / 20`，仅保留 `30`。

## 3. CreateLocID 与 UseAllZone 真实路径

### 3.1 关键纠偏

- **真正默认隐藏 CreateLocID `2/4` 的是 `FUN_0043af10`**：配置全局 `0x0083b99c` 缺失或其 `+0x44` 为假时，对循环索引 `1/3` 清除 enable/visible 位，因此默认可见 `CreateLocID={1,3,5}`；配置对象存在且 `UseAllZone` 为真值时五个选项全部可见。
- 随包 `gayax.ini` 未配置 `UseAllZone`；配置函数引用位于 `0x00505d11`，分支块 `0x00505d00`/240 B SHA-256 为 `a4f8302f05b79f260057663713125e6abd76a539d6db965facc0e96d24d7c31c`。
- `FUN_0043b530` 的 race 映射为 `1/4/7→0`、`2/5/6→2`、`3/8→4`，输出值域固定为 `{0,2,4}`；其 `UseAllZone=false` 分支只做 `1→0 / 3→4`，对该值域是空操作。**它不是 UI 可达性门，不得再写成“禁用索引 4”或“只允许 0/2”。**
- `FUN_0043f9d0` 完整指令边界为 `157 B`、SHA-256 `0baef541addbead540fa42a598aae4bdf715e6bc4021197e8c33c5297e2ad0d4`，以 `ret 0x000c` 结束；E134 的 `155 B` 前缀仍可复算为 `da315189ec805c42d6a1618c7ac6f114e6452e2c6669198984cbf93835e95ef0`，未改动 E134。

### 3.2 客户端 UI / wire

- `FUN_0043fa90` 在状态 `0xb` 处理控件 `0x22..0x28` 并调用 `FUN_0043f9d0`。
- `FUN_0043f9d0` 将 action `4..8` 映射为 `selectedIndex 0..4`。
- `FUN_00440460` 读取 `ui+0x528` 的 `selectedIndex`，加 1 后写入 `wire+0x12` 的 `CreateLocID u16`；建角帧为 `0x60` wire-byte、magic `0xb38c`、declared length `0x005c`、opcode `0x8341`。

### 3.3 服务端路径

- `DoUpCreateChar` / `DoUpCreateChar2` → `process_up_create_char` → `set_default_location`（静态 call site `0x080e147c`）。
- `process_up_create_char` 读取 `packet+0x12` 的 u16；`set_default_location` 先减 1 并仅匹配 `0..4`（输入 `1..5`）。
- 匹配后把 zone/x/y/z 写入 `player+0xb9c0..+0xb9cc`，**不向 player 复制 heading**；未知输入只记录日志并继续建角流程，位置保持零初始化值。

| CreateLocID | 旧 Zone | x/y/z u32 位模式 | archive heading | Web 消费 |
|---:|---:|---|---:|---|
| 1 | 101 | `c60c0800 / 47281b9a / 00000000` | 44 | Zone 199 / Portal 10101 |
| 2 | 102 | `c4cbf99a / 47295300 / 41766666` | 221 | 未消费 |
| 3 | 201 | `46644e00 / 460eb59a / 4325b333` | 248 | Zone 299 / Portal 20101 |
| 4 | 204 | `44f5299a / 45e268cd / c3723333` | 199 | 未消费 |
| 5 | 301 | `46e13c00 / 46a6fe00 / 439c4000` | 196 | Zone 399 / Portal 30101 |

Web starter 只消费 CreateLocID `1/3/5`；`2/4` 的旧 Zone 102/204 内容与产品可玩性不在本轮闭合范围。

## 4. 499↔410 六向量与 active-only 根因

- `is_combined_zone(499)` 为真（`zoneId % 100 > 89`）；原版 `get_player_split_zoneid` 按 `ZoneID` 升序扫描完整 `ZoneData`（55 行），不按 active17 过滤。
- raw `ZoneData.MYD` 的支撑行物理顺序为 `420, 400, 403, 407, 409, 410, 499`；解析器语义顺序按 ZoneID 升序。`410` 与 `420` 边界相同，但 `410` 数值更小，因此 499 先命中 `410`，inactive 的 `420` 不成为胜者。
- Web `resolveServerSplitZoneId` 在按 ZoneID 升序的循环中先执行 `ACTIVE_ZONE_ID_SET.has(String(row.zoneId))`，跳过 inactive 行。`zone_list/test` 含 `000` 与 17 个非零 active token，Web `ACTIVE_ZONE_IDS` 与 active17 完全一致。
- 本轮只保留既有六个支撑向量，**未读取或重算 E137 的 `47-center / 43-divergence` 矩阵**。

| 向量 | x | y | original full-table | Web active-only | 被过滤的有效 inactive 前置行 |
|---|---:|---:|---:|---:|---|
| V1 | 12500 | 27500 | 410 | 410 | — |
| V2 | 10000 | 25000 | 400 | 410 | 400, 403 |
| V3 | 10000 | 25001 | 403 | 410 | 403 |
| V4 | 10000 | 28001 | 410 | 410 | — |
| V5 | 15000 | 27500 | 407 | 410 | 407 |
| V6 | 15000 | 27501 | 410 | 410 | — |

- 分歧精确落在 V2/V3/V5 三项；根因是 Web active-only 过滤掉 original full-table 会先命中的 `400/403/407`，不是坐标或边界舍入差。
- Web 显式适配：499→410 页面成员门为 `[10000,12000]..[15000,17000]`，travel mapping 仍保留三维 `z=-1500..5000` 成员盒；410→499 使用四条 `18` 单位出口带，`findWorldTransitionAt` 仅命中带内，`findWorldTransitionCrossed` 保留连续越界触发。
- 当前 Web 几何夹具：499 `(12500,14500)` 进入 410；410 带边 `(18,2500)` 进入 499，`(19,2500)` 无命中，连续跨越 `(19,2500)→(17,2500)` 触发 499。

## 5. E94 分层边界

- E94 `Event.frm/MYD`：`39 B/行`、11 列、`0` 物理行；effect queue 为 `32 × 16 B` slots，有效 effect types `1,2,8,9,10,11,12,13`。
- `gayax-content.json` 的 `SpawnGroup.EventID` 为 `16629/16629` 全 0。
- E94 的周期/条件 Event 表与 E138 的编译期 `eventmsg` 节点（`28 B`）是不同层：空 Event 表不否定已编译的 `eventmsg` 派发链，也不提供 36 个 Web 门的具体技能/Event 数据绑定。

## 6. 上游残余静态范围与具名残余

| 上游残余 | 原状态 | 静态子范围 | 运行/策略状态 | 本轮闭合语义 |
|---|---|---|---|---|
| `E134-R04` | `open` | `closed` | `open` | 55 行全表升序 split 与 Web active17 的根因已由六向量解释；active-only 产品策略与 E137 边界仍待单独决策。 |
| `E134-R05` | `open` | `closed` | `open` | Portal 目的地锚点与编译期 Portal→eventmsg 静态链闭合；视觉/动画/碰撞、在线接线与触发时机仍开放。 |
| `E134-R06` | `open` | `closed` | `open` | UseAllZone 真实 UI 门与 CreateLocID 1..5 路径闭合；CreateLocID 2/4 的 Web 消费及旧 Zone 102/204 可玩性仍开放。 |

| 残余 | 状态 | 责任路线 | 内容 |
|---|---|---|---|
| `E138-R01` | `open` | `RR-07/RR-06` | Portal 场景视觉、动画、碰撞、在线触发时点，以及 36 个 Web 门的具体技能/Event 数据绑定仍无运行态或逐门数据证据。 |
| `E138-R02` | `open` | `RR-06/RR-16` | 旧 Zone 102/204 内容、CreateLocID 2/4 的 Web 消费与产品可玩性仍开放。 |
| `E138-R03` | `open` | `RR-06` | active-only 产品策略、显式组合区适配持续性与 E137 resolver 矩阵边界仍需单独决策；E138 不重算 E137。 |
| `E138-R04` | `open` | `RR-16/RR-06/RR-07` | 未启动原客户端、zoned、数据库、GUI 或在线会话；SQLite/真实客户端/浏览器 UI、抓包与运行态 1:1 未完成。 |
| `E138-R05` | `inherited-open` | `RR-06/RR-07/RR-16` | 仅 E134-R04/R05/R06 的静态子范围闭合；上游运行态、产品策略、视觉/碰撞与 UI 可玩性残余继续 open。 |
| `E138-R06` | `open` | `RR-07/RR-06` | 门机关到 E94 周期 Event 表的数据绑定仍无证据，不等同于已闭合的 eventmsg 队列。 |

## 7. 验证器修正与负向门禁

- 修正 `FUN_0043b530` 两处实调用锚点到 `0x0043b597` / `0x0043b5ac`，字节均为 `e8f4feffff` / `e8dffeffff`。
- 修正 `normalizeZoneRow` 对已规范化行不幂等的问题（再次进入解析器会把边界变成 `NaN`）；修复后六向量恢复为 `410/400/403/410/407/410` 与全 `410`，V2 的被过滤行完整为 `[400,403]`。
- `zoneData.supportingOrder` 固定为真实物理顺序 `[420,400,403,407,409,410,499]`，同时以模型断言 410 排序遮蔽 420。
- exact-set 门禁拒绝缺件、多项、目录/非普通文件、字节篡改与 symlink/junction；manifest 自排除 `manifest.json`、不写自身 hash，拒绝 `manifestSha256` / `selfSha256` / `manifestHash`、额外 outputs、预期集合变更与摘要嵌入；专项测试同时覆盖 CLI 重复/未知/互斥参数和 `--verify` 入口。

## 8. 产物、断言与复算

### 8.1 Exact-set 产物

| 文件 | 断言/作用 | 字节 | 行数 | SHA-256 |
|---|---|---:|---:|---|
| `manifest.json` | 输入/脚本/输出摘要与 exact-set | 16,359 | 433 | `52b55442ab186dd8ac9ad6213133b9630f96a8b3f324509f56976e0ef0c35be2` |
| `original-evidence.json` | `473` | 241,960 | 8,195 | `874586bb48d2c8cff4d7033c665df97a835739aedab30bde211edb8df5cf1a6e` |
| `closure-contract.json` | `22` | 28,301 | 1,102 | `ecb69a6385e67b3f5ed6b01d340b89ea3ce1807608267e3ccbd510720d2e33d5` |
| `closure-contract.md` | `495` 断言合同渲染 | 7,269 | 96 | `3c0d887824b0fb35dcf9f33ba135c423c3e0212649cc71ef7dbe1b1516ea8c07` |

验证器与专项测试：

| 文件 | 字节 | 行数 | SHA-256 |
|---|---:|---:|---|
| `gayax-web/scripts/verify-e138-portal-event-create-location-closure.mjs` | 158,018 | 5,164 | `edd5a1c85d251a9e6d3cfa84f13f88d369da550872453b4332e7dfebcdf762d0` |
| `gayax-web/test/e138-portal-event-create-location-closure.test.js` | 22,558 | 746 | `531bfd8263260520a6c8280e4aa17f6dac6526827807454daf58060cbd38614b` |

### 8.2 验证结果与复算命令

- 连续两次 `--write`：四件字节/摘要、stdout（13,521 B、SHA-256 `31d090f2d0db6b801a355d1a7af451aef24826c48cdc4779e234de3d58597b80`）与 stderr（0 B）完全一致；每次写后均 live 重算并逐字节回读。
- `--verify` 与无参运行均返回 `status=verified`、`495/495`、`failed=0`、exact-set 四项。
- `node --test gayax-web/test/e138-portal-event-create-location-closure.test.js`：`9/9` 通过，覆盖静态链、eventmsg、CreateLocID/UseAllZone、六向量、E94 分层、determinism、exact-set 负向、manifest 自排除/自哈希负向与 CLI。

```powershell
node gayax-web/scripts/verify-e138-portal-event-create-location-closure.mjs --write
node gayax-web/scripts/verify-e138-portal-event-create-location-closure.mjs --verify
node gayax-web/scripts/verify-e138-portal-event-create-location-closure.mjs
node --test gayax-web/test/e138-portal-event-create-location-closure.test.js
```

本报告为独立证据文档，不属于 manifest 的四文件 exact-set；manifest 只记录其逻辑路径并声明 `outputSetMember=false`。后续产品源码、输入或脚本变化会使摘要失效，必须重新生成，不得将静态闭环外推为 live 1:1。
