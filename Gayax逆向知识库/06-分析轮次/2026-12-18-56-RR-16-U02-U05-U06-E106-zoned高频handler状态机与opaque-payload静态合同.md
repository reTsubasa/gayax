---
title: RR-16-U02/U05/U06 E106 Zoned 高频 handler 状态机与 opaque payload 静态合同
date: 2026-12-18
status: completed
issue: 53
evidence: E106
routes:
  - RR-16-U02
  - RR-16-U05
  - RR-16-U06
tags:
  - gayax
  - rr-16
  - rr-16-u02
  - rr-16-u05
  - rr-16-u06
  - e106
  - zoned
  - handler-contract
  - opaque-payload
---

# 2026-12-18-56：RR-16-U02/U05/U06-E106 Zoned 高频 handler 状态机与 opaque payload 静态合同

> [!summary]
> 本轮以只读静态取证锁定 `0x8006 DoUpStartAttack`、`0x8029 DoUpDropHeld`、`0x805e DoUpUseItem` 三条高频 zoned 上行链，覆盖 **3 个客户端 builder、24 个服务端主链/helper/响应函数、70 条调用边、1 张 slot 跳转表、5 个响应构造器**。确定性 verifier 的 **623/623** 项断言通过且断言行 ID 唯一；5 份 JSON 在连续两次 `--write` 与无参数只读回读中逐字节一致。产出 **12** 条发现、**10** 条残余、**6** 项目标验收和 **12** 条实现要求。交付目标对应 **GitHub Issue #53**，主路线 `RR-16-U02`、`RR-16-U05`、`RR-16-U06`，关联 `RR-09`、`RR-10`、`RR-12`。三条路线均只建议维持 `B-partial`，不升级 `A-closed`，也不宣称运行态、客户端 UI 或 Web 产品已闭合。

> [!warning] 证据边界
> 本轮只读取 canonical `gayax.bin`、canonical `zoned` 与冻结的 E85/E86/E95 产物，写入 E106 专属 ignored 输出和本报告；**未启动原客户端/服务端、未连接数据库或网络、未抓包、未做动态故障注入、未修改产品或 Web 代码，也未修改共享 CSV/JSON/索引、Issue、Git 或提交**。本轮证明的是 canonical 二进制静态指令、调用关系、响应字节布局与状态顺序，不等于这些路径已在运行态执行。

## 1. 范围、输入与产物

- 日期：`2026-12-18`
- 轮次：`56`，证据编号：`E106`
- GitHub Issue：`#53`
- 主路线：`RR-16-U02`、`RR-16-U05`、`RR-16-U06`
- 关联路线：`RR-09`、`RR-10`、`RR-12`
- 纳入：
  - `0x8006 DoUpStartAttack` 的 builder、handler、battle 三 helper、同步调用边界与早退状态机；
  - `0x8029 DoUpDropHeld` 的 builder、handler、掉落 helper、物品/世界生成 helper 与失败路径；
  - `0x805e DoUpUseItem` 的 builder、handler、slot validator、`get_items_idx` 跳转表、Artbook/Dye 两业务 helper；
  - `DoDropHeld`、`DoDeletePlayerItem`、`DoBadScribeArt`、`DoGetNewScribeArt`、`DoMsgNoArg` 五个下行响应及 sender 链；
  - nullable timecode、UseItem 缺口字节、Artbook 未初始化 u16 与 payload 未消费字段的静态边界。
- 排除：
  - 在线抓包、运行态 session/spawn 身份、并发竞争、真实认证与反作弊；
  - `request_save_*` 的 DB 事务、ack、超时和重连最终一致性；
  - 客户端下行 dispatch、UI、动画、音效、物品卡刷新与像素/交互验收；
  - 其他 zoned handler，包括 `DoUpPickItem` 完整 ground/internal/bank/loot 多分支；
  - Web/新游戏产品接线、共享台账与索引更新、Git/GitHub 变更。

### 1.1 输入与冻结依赖身份

每次执行都会重新校验逻辑路径、字节数与 SHA-256；依赖只读使用，不反向改写。

| 输入 ID | 路径 | 字节 | SHA-256 |
| --- | --- | ---: | --- |
| `client_bin` | `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin` | 4,337,664 | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` |
| `zoned` | `server/home/game/newworld/zoned/zoned` | 3,380,823 | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` |
| `e85_opcode_registry` | `gayax-web/output/reverse-e85-protocol/opcode-registry.json` | 150,222 | `896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54` |
| `e86_schema` | `gayax-web/output/reverse-e86-framing/schema.json` | 33,068 | `17de421c6a96f29c214aaf501a69b872c236fb63d537ce106a0c5670e85f7a6d` |
| `e86_evidence` | `gayax-web/output/reverse-e86-framing/evidence.json` | 85,393 | `818a3abfd694ee5a436f602f0a15b04e31ce7516fba3ae93fcea823d0657af38` |
| `e95_handler_matrix` | `gayax-web/output/reverse-e95-protocol-downlink/handler-matrix.json` | 1,813,556 | `8843bb0f563b56052c60c71f51d04261b59642870276c0bd81876de090196bd5` |
| `e95_mainchain_contracts` | `gayax-web/output/reverse-e95-protocol-downlink/mainchain-contracts.json` | 75,140 | `79acc79aa86b8c642ff89fe1bc4331de2d182bf7997aa8db8310fdb8e0a70f23` |
| `e95_evidence` | `gayax-web/output/reverse-e95-protocol-downlink/evidence.json` | 1,513,324 | `58247ee19b28909615a796ed1a6b7408c63cd3979be76fa4be6f9059aefa2ec2` |

二进制结构锚点：

- 客户端：PE32/i386，ImageBase `0x00400000`，5 个节区；函数地址按 PE 虚拟地址解析并校验 span 字节哈希。
- 服务端：ELF32、little-endian、`EM_386`，6 个 program header、29 个 section header；`.text` 起址 `0x0804a250`、文件偏移 `0x00002250`、长度 `1,004,384` B。

### 1.2 产物与复跑证明

| 产物 | 字节 | 行数 | SHA-256 |
| --- | ---: | ---: | --- |
| `gayax-web/scripts/verify-zoned-handlers-contract.mjs` | 98,538 | 2,465 | `2b12228aa75891f069b28ccf8a40e80df949e1e0527d646672f87628cec4ee51` |
| `gayax-web/output/reverse-e106-zoned-handlers/schema.json` | 4,274 | 211 | `c70368bc976052306f5e9f5fa787b33ef3e81378ba1ccf5c3cd5509b383c2eee` |
| `gayax-web/output/reverse-e106-zoned-handlers/contracts.json` | 32,428 | 1,010 | `c2aca45e2fae79fa47f753dd98bc3d59f551db375c3719e7cde1de0bf5140132` |
| `gayax-web/output/reverse-e106-zoned-handlers/evidence.json` | 175,303 | 6,119 | `aeb68288729524b9514867990304909b3a668570cfdb08dad748da23655803ba` |
| `gayax-web/output/reverse-e106-zoned-handlers/residuals.json` | 11,969 | 293 | `7c3a7ed500949ff335da6770e44818d5c042e0d94454faa4e1510995b9a66fae` |
| `gayax-web/output/reverse-e106-zoned-handlers/manifest.json` | 2,337 | 77 | `4f86a77cf2634636c18fb67052666ebd7536c72f5bb0b7ffa8f8d974d3143583` |

复跑命令：

```powershell
node --check gayax-web/scripts/verify-zoned-handlers-contract.mjs
node gayax-web/scripts/verify-zoned-handlers-contract.mjs --write
node gayax-web/scripts/verify-zoned-handlers-contract.mjs --write
node gayax-web/scripts/verify-zoned-handlers-contract.mjs
```

- 断言：**623/623** 通过，`failed=0`；全部断言行 ID 唯一（`uniqueIds=623`）。
- 覆盖：27 个函数 span 哈希、70 条调用边、5 个客户端直接调用点、负向读取模式、跳转表、payload 字段写入、响应构造字节和、错误码、副作用顺序、schema 引用及 ID 唯一性。
- 连续两次 `--write`：标准输出逐字一致；5 份 JSON 的字节数、行数和 SHA-256 逐项稳定。
- 无参数只读回读：`mode=readback`、`checked=5 / matched=5 / mismatches=[] / unexpectedEntries=[]`，退出码 `0`。
- `manifest.json` 记录脚本与 4 份计算型 JSON 的身份，按设计不自包含自身哈希；读取器将 `manifest.json` 一并纳入顶层白名单和逐字节回读。
- `evidence.json` 含输入/依赖身份、二进制结构、函数锚点、builder/handler/helper/response 证据、跳转表、全局符号、12 条发现、10 条残余、状态提案、6 项目标验收、12 条实现要求和全部 623 条断言。

### 1.3 函数与调用边 census

- 客户端 builder：**3** 个；服务端主链/helper/响应/sender：**24** 个；合计 **27** 个函数 span。
- 客户端 builder 直接调用点：**5** 个（`0x8006` 3 个、`0x8029` 1 个、`0x805e` 1 个）。
- 服务端调用边：**70** 条，均以调用点、目标地址和 5 B 位移字节校验。
- 负向读取检查：3 组（`0x8006` 不读 packet 参数、`0x8029` 不读 session 参数、`0x805e` 不读 payload+0）。
- 跳转表：`0x08160860`，表字节 SHA-256 `c74f7a4a4ca03bfeb9614a4b488ec4d814666b2b8663d98f3992d5659499cad2`，覆盖 slot type `3..14`。

客户端 builder 锚点：

| Builder | Opcode | 地址 | 字节 | span SHA-256 |
| --- | --- | --- | ---: | --- |
| `DoUpStartAttack` | `0x8006` | `0x00450340` | 95 | `7c912f2c4b11ca29d6092ea13c303055b39e696f871f673b22213c7bf5105ad2` |
| `DoUpDropHeld` | `0x8029` | `0x00450cd0` | 95 | `c9ed42efa601025cebd401e2937870e40eb7433ee451deaaa659d6e026d1534c` |
| `DoUpUseItem` | `0x805e` | `0x00452eb0` | 115 | `889b762f6d938b8cef63da195e36cdb715c9a9d577120e4d30b26cace59e1595` |

## 2. 传输口径与 opaque payload 共同边界

### 2.1 E86 framing 口径

| 字段 | 偏移 | 字节 | 说明 |
| --- | ---: | ---: | --- |
| `magic` | wire+0 | 2 | `u16=45964`（`0xb38c`） |
| `declaredLength` | wire+2 | 2 | 不包含最前 4 B；`wire=declaredLength+4` |
| `opcode` | wire+4 | 2 | 上游命令号 |
| `timecode` | wire+6 | 2 | 公共头尾部；builder 仅条件写入 |

- `wireBytes = declaredLength + 4`
- `queueCopyBytes = declaredLength + 8`
- `payloadBytes = declaredLength - 4`（即公共头后的业务字节）
- Builder 直接构造完整 buffer，通过 queue vtable `+4` 提交；响应构造器 `lmemcpy(declaredLength+4)` 后覆写 8 B 公共头。

### 2.2 三个 builder 的 payload 合同

三者共同点：

- 只当 `[this+0x14] != null` 时写 `wire+6..+7` 的 timecode；空分支仍提交 buffer 且未见清零，静态上存在未初始化栈字节。
- 从 `[this+0xe4]` 解引用 `u16` 写入 `wire+8..+9`。本轮采用中性名 `selectedOrSelfId`，不对所有 handler 强加同一业务语义。
- builder 返回 `retBytes=8`，不修改业务对象。

| 命令 | declaredLength / wire / payload | payload 布局 | 服务端消费边界 |
| --- | --- | --- | --- |
| `0x8006` | 6 / 10 / 2 | `+0..+1 selectedOrSelfId u16` | handler 完全不读 packet 参数 |
| `0x8029` | 6 / 10 / 2 | `+0..+1 spawnId u16` | handler 直接按该值 `find_spawn`，不读 session |
| `0x805e` | 10 / 14 / 6 | `+0..+1 selectedOrSelfId u16`；`+2 slotType u8`；`+3 uninitializedGapByte`；`+4..+5 slotNo u16` | handler 读 `+2` 与 `+4` 低字节；不读 `+0`、`+3` 和高字节 |

- `0x8006` handler 完整函数体没有读取 `[ebp+0xc]` packet 参数；客户端写入的 `selectedOrSelfId` 与 `timecode` 均不参与服务端分支。
- `0x805e` 的 `wire+11`（payload+3）没有任何写入模式；服务端也不读取它，但线上具体残留值未知。

## 3. `0x8006 DoUpStartAttack` 链

调用链：

```text
0x00450340 DoUpStartAttack builder
  -> 0x8006
  -> 0x08094588 DoUpStartAttack
       -> 0x08093474 make_battle
       -> 0x08093594 add_battle
       -> 0x08093660 delete_battle
       -> 0x080c... cancel_trade_etc / break invisibility / debuff helper
       -> 0x080b5680 perform_hint_and_syncs（仅锚定调用边）
```

客户端共有 3 个直接调用点：`0x00446d48`（选择目标）与 `0x00485865`、`0x00485878`（`V_0x2028` 两分支）。服务端 handler 长 374 B，span SHA-256 `0bd39a681ee6513a35c821481af437e708792a69c63bba3bc649526ef9b1caa2`。

### 3.1 有序状态机

| 步骤 | 条件 | 结果 |
| ---: | --- | --- |
| 1 | `find_spawn_skey(session) == null` | 静默返回 |
| 2 | `(spawn+0xb54 & 0x1) == 0` | 静默返回 |
| 3 | `(spawn+0x170 & 0x200) != 0` | 静默返回 |
| 4 | `spawn+0x184 ∈ {4,5,6}` | 静默返回 |
| 5 | `spawn+0x184 == 2` | 调 `cancel_trade_etc(spawn, 9)` 后继续 |
| 6 | `(spawn+0x170 & 0x10) != 0` | 若 `spawn+0xe64 != null`，调 `delete_battle`；随后直接进入同步，**本次不重建 battle** |
| 7 | `(spawn+0x170 & 0x10) == 0` | 依次处理隐身位 `0x10000`、debuff 索引 `byte(spawn+0xe68)`、`make_battle`、`add_battle` |
| 8 | 所有非早退路径 | 调 `perform_hint_and_syncs(spawn)` |

步骤 7 的精确顺序：

1. 若 `spawn+0x170 & 0x10000`，调 `spawn_break_invisibility_buff(spawn)`。
2. 若 `byte(spawn+0xe68) != 0`，以 `byte-1` 调 `spawn_debuff_bufindex`；结果 `>=0` 时清零 `byte(spawn+0xe68)`。
3. `battle=make_battle(spawn)`；非空时调 `add_battle(battle)`。

### 3.2 battle helper 合同

| Helper | 地址 / 字节 / span SHA-256 | 关键行为 |
| --- | --- | --- |
| `make_battle` | `0x08093474` / 287 B / `2154181155039eb1b9f1ea7e4df58998532df0115c6ffdcc6f70b319017b9b7e` | 拒绝空 spawn 或 `spawn+0x170 & 0x200`；type4 且 `spawn+0xe5c==null` 时拒绝；分配 20 B 并清零；`battle+0=spawn`；复制 `spawn+0xe50` 到 `battle+8`、`battle+0xc` 并清零源字段；type2 令 `battle+4=spawn+0x24`；type4 调 `npc_select_vs_battle_target(spawn)`；其他类型 `battle+4=0` |
| `add_battle` | `0x08093594` / 201 B / `50fe5f23d0592fbe3e36018c21d9eb8e5bb7af05c924e57d682c0d0e5634abe5` | 空 battle 返回 0；头插到全局链表 `0x083e9ab0`（`battle+0x10=oldHead`）；`spawn+0xe64=battle`；置 `spawn+0x170` 位 `0x10` 且仅在原先未置位时标脏；type4 写 `spawn+0xe74=[0x081673b0]-number(1,100)`，结果 `<=0` 时回落 `10` |
| `delete_battle` | `0x08093660` / 259 B / `7484072cef78abe521db2a34f274de3f7a23a9148b62c64b870c968696e5cc0b` | 先把 `battle+8` 恢复到 `spawn+0xe50`；若不在 `0x083e9ab0` 链表中，恢复后返回 0；否则摘链并 `free`；清 `spawn+0xe64` 与 `spawn+0x170` 位 `0x10`，原先置位时标脏 |
| `perform_hint_and_syncs` | `0x080b5680` / 1,245 B / `401d36406af299384cfc4f2f1a312c9a1c343914ec9c41c433f41aa2ca1e4783` | 本轮仅锚定调用边、地址和 span；完整 hint/visibility/group 分支保留为 `E106-R03` |

关键纠偏：battle 全局链表头是 **`0x083e9ab0`**；`0x081673b0` 仅作为 type4 `spawn+0xe74` 公式中的基数来源，不能混作链表头。`spawn+0xe74` 的业务字段名仍保留残余，不在本轮臆测。

## 4. `0x8029 DoUpDropHeld` 链

调用链：

```text
0x00450cd0 DoUpDropHeld builder
  -> 0x8029
  -> 0x080cd2c4 DoUpDropHeld
       -> 0x080cd0d4 drop_helditem_announce
            -> 0x08096958 check_slot_item_attribute
            -> 0x080873b4 calc_items_weight_by_slottypeno
            -> 0x080876ec dec_player_items_weight
            -> 0x080cce24 make_item_from_playerslot
            -> 0x08095150 add_item
            -> 0x0808a8e8 make_spawn_item
            -> 0x08088868 add_spawn
            -> 0x0808d940 send_zone_spawn_all
            -> 0x080d0018 DoDropHeld
            -> 0x080df534 send_MsgNoArg（拒绝分支）
       -> 0x0807d4d0 request_save_player_item
```

客户端唯一直接调用点 `0x00483426`。服务端 handler 长 217 B，span SHA-256 `43587a09a174ed437d0cd2065f0897be0d4557c03c14feab660befb7d571dc79`；函数体完全不读取 session 参数（`[ebp+8]`），只以 packet `payload+0` 的 `u16 spawnId` 调 `find_spawn`。

### 4.1 有序状态机

| 步骤 | 条件 | 结果 |
| ---: | --- | --- |
| 1 | `find_spawn(packet.spawnId) == null` | 静默返回 |
| 2 | `(spawn+0x170 & 0x200) != 0` | 静默返回 |
| 3 | `spawn+0x184 ∈ {4,5,6}` | 静默返回 |
| 4 | `spawn+0x184 == 2` 且 `spawn+0x188 ∈ {1,5,9,13}` | 静默返回 |
| 5 | 调 `drop_helditem_announce(spawn)` | 返回值不等于 1 时返回 |
| 6 | 成功 | 调 `request_save_player_item(spawn+0x14)` |

授权边界：handler 没有比较 `packet.spawnId` 与 session 自身 spawn；helper 再以该 spawn 调 `find_session_spawnpointer`，向该 spawn 关联的会话回包。静态上存在选择非 session 对象的缺口，但网络认证、反作弊、在线约束与影响未动态证明，**不宣称可利用漏洞**（`E106-R02`）。

### 4.2 `drop_helditem_announce` 与失败路径

`drop_helditem_announce` 地址 `0x080cd0d4`，496 B，span SHA-256 `8e72e75c3b6528cc7d6f9e1da1b8a2b9624c81bfefd1e42457524924d3807dae`。

1. `spawn` 类型不是 2：`nwlog` 后返回 0。
2. `u16(player+0x5c4) == 0`（未见手持槽）：返回 0。
3. `session=find_session_spawnpointer(spawn)`；空则 `nwlog` 后返回 0。
4. `check_slot_item_attribute(spawn, 6, 8, 2) == 1`：向 session 发 `DoMsgNoArg(code=0x82, arg=0x10)`，返回 0。
5. 计算 `(slotType=6, slotNo=8)` 的物品重量并 **先扣减**；再调 `make_item_from_playerslot`。
6. 物品对象构造失败：直接返回 0，静态可见路径未见重量回滚。
7. `add_item(item)` 把 item 链入全局表 `0x083e9948` 并递增全局计数 `0x081673a0`。
8. `make_spawn_item(item)` 失败：`free(item)` 后返回 0；静态未见从 `0x083e9948` 摘链或回减 `0x081673a0`。
9. 成功：`add_spawn(spawnItem)` → `send_zone_spawn_all(spawnItem)` → 若非空 session 发送 `DoDropHeld(spawnId=packet.spawnId)` → `db_log` / `count_itemins` / `nwlog` → 返回 1。

`DoDropHeld` 使用请求中的 `spawnId`；客户端 timecode 与 handler 消费无关。重量预扣、item 构造失败和 `add_item` 后世界生成失败的补偿缺口列入 `E106-F05` / `E106-R05`；运行态触发率和后果未验证。

## 5. `0x805e DoUpUseItem` 链

调用链：

```text
0x00452eb0 DoUpUseItem builder
  -> 0x805e
  -> 0x08098370 DoUpUseItem
       -> 0x080cda58 is_valid_slotno
       -> 0x081159cc get_items_idx
       -> 0x08096550 find_itembase
       -> type 6: 0x08097fec process_artbook_scribe
            -> 0x08097eb0 check_condition_artbook_scribe
            -> 0x080737ec send_bad_scribeart -> DoBadScribeArt
            -> 0x080a02d8 passive_cast_art
            -> 0x08073a20 send_get_newscribeart -> DoGetNewScribeArt
            -> 0x0812b0f0 send_DeletePlayerItem -> DoDeletePlayerItem
            -> 0x0807d450 / 0x0807d4d0 request_save_*
       -> type 8: 0x08098264 process_dye_hair
            -> 0x0812b0f0 send_DeletePlayerItem -> DoDeletePlayerItem
            -> 0x0807d390 / 0x0807d4d0 request_save_*
```

客户端唯一直接调用点 `0x0047cebb`。服务端 handler 长 410 B，span SHA-256 `9d32ecf736f0046378a3d37e889888aa7b363880dc2e1a7d5b45b2579a2b628d`。

### 5.1 入口状态机

1. `spawn=find_spawn_skey(session)`；要求非空且 `((spawn+4) & 0xfffe) == 2`。
2. 拒绝 `(spawn+0x170 & 0x200) != 0`。
3. 拒绝 `spawn+0x184 ∈ {4,5,6}`；其他状态（包括 2）在本 handler 不额外拒绝。
4. 读取 `slotType=u8(payload+2)`、`slotNo=u8(payload+4)`；不读取 `payload+0` 和 `payload+3`。
5. 调 `is_valid_slotno(slotType, &slotNo)`，要求结果等于 1；该函数可改变 `slotNo`。
6. 调 `get_items_idx(player, slotType, slotNo)`，要求索引 `>=0`。
7. 从 `*(u32*)(player+0x10+0x54*idx+0xd20)` 取 item ID，再调 `find_itembase`；随后直接读取 `itembase+0x26`，未见判空。
8. `itembase+0x26 == 6` → `process_artbook_scribe`。
9. `itembase+0x26 == 8` → `process_dye_hair`。
10. 其他 item type 静默返回。

### 5.2 `is_valid_slotno` 与 `get_items_idx` 的差异

`is_valid_slotno`：`0x080cda58`，307 B，span SHA-256 `3f2c701f6305101c56e27c8bd34890c8101203128a69ef1b192974ffae6565ea`。

| slotType | 原始范围 | mutation |
| ---: | --- | --- |
| 2 | `0..255`（恒返回 1） | identity |
| 3 | `0..11` | identity |
| 4 | `0..119` | identity |
| 5 | `0..31` | identity |
| 6 | `0..8` | 非零时减 1 |
| 7 | `0..79` | identity |
| 8 | `0..7` | identity |
| 9 | `0..7` | identity |
| 13 | `0..1` | identity |
| 14 | `0..7` | identity |

`get_items_idx`：`0x081159cc`，408 B，span SHA-256 `c0247d9306252bfff65ed5f5f06cd3de17c2e7a2e9b7bb676301108c21cdf3ce`；跳转表 `0x08160860`：

| slotType | 表目标 | raw 范围 | reader 偏移 | 经 validator 后可达上界 |
| ---: | --- | --- | ---: | ---: |
| 3 | `0x08115aa8` | `0..11` | 1,834 | 11 |
| 4 | `0x08115adc` | `0..119` | 1,858 | 119 |
| 5 | `0x08115a00` | `0..31` | 1,396 | 31 |
| 6 | `0x08115a38` | `0..8` | 1,460 | 7 |
| 7 | `0x08115a70` | `0..89` | 1,478 | 79 |
| 8、9、10、13、14 | `0x08115b08` | `0..7` | 1,658 | 7 |
| 11、12 | `0x08115b34` | 不适用 | 不适用 | 返回 `-2` |

关键差异：

- type 2 在 validator 恒返回 1，但 `get_items_idx` 对 type 2 返回 `-2`，因此到达索引检查后仍不可达。
- type 7 的 validator 上限是 79，而 `get_items_idx` 自身代码允许 `0..89`；可达路径受 validator 限制在 `0..79`。
- type 6 原始 slot `0` 与 `1` 经非零减一后都落到内部 slot `0`，构成 0/1 别名。
- 每个物品槽实例 stride 为 **84 B（`0x54`）**；第 8 步 item ID 读取基于 `player+0x10 + 0x54*idx + 0xd20`。

### 5.3 Artbook 合同

`process_artbook_scribe`：`0x08097fec`，631 B，span SHA-256 `305be2bfe669b1af2593599cd86d7b03433a89930d0f8d64aa3cbbddeb6a9feb`。  
`check_condition_artbook_scribe`：`0x08097eb0`，315 B，span SHA-256 `d9f10189522c4defe7d452f51c677e74e337dff04b734b8d69f3de8682a5993f`。

容器映射：

| 请求 slotType | base slotType | slotNo 变换 |
| ---: | ---: | --- |
| 5 | 3 | identity |
| 7 | 5 | identity |
| 6 | 4 | 经 validator 归一化后 `+1` |

条件失败与 `DoMsgNoArg` 消息码：

| helper 返回 | msgCode（十六进制） | 条件 |
| ---: | --- | --- |
| `-1` | `0x7a` | `spawn+0x3c < u16(itembase+0x28)` |
| `-2` | `0x7b` | `bitflag_and_idx(spawn+0x30, itembase+0x30) != 1` |
| `-3` | `0x7c` | `bitflag_and_idx(spawn+0x2c, itembase+0x2c) != 1` |
| `-5` | `0x7d` | `artId` 不在 `1..60000` 或 `find_art_table` 为 null |
| `-6` | `0x7e` | `bitflag_and_idx(spawn+0x30, art+0x4) != 1` |
| `-7` | `0x7f` | `get_spawn_skill(spawn, art+0x14) < u16(art+0x18)` |
| `-8` | `0x80` | `is_scribed_art(spawn, artId) != -1` |

成功路径顺序：

1. 从 spawn 解析 session；空则 `nwlog` 返回。
2. 条件检查不为 1 → `DoMsgNoArg(code, arg=0x10)` 返回。
3. 在 `player+0x85c+2*i`（`i=0..249`）扫描 250 个技能书槽的首个零 `u16`。
4. 无空槽 → `DoBadScribeArt(artId, errorCode=4)` 返回。
5. 写入 `artId`。
6. `find_art_table(artId)` 为 null → 内存槽已写后静默返回（静态可见顺序）。
7. 若 `art+0x16c == 5`，调 `passive_cast_art(spawn, art, 1)`。
8. 发 `DoGetNewScribeArt(spawn, artId)`。
9. 删除原容器槽位。
10. 发 `DoDeletePlayerItem(baseType, normalizedOriginalSlot+type6Adjust, arg=0)`。
11. 依次 `request_save_player_spellbook(player)`、`request_save_player_item(player)`。

静态缺陷：`send_get_newscribeart` 只写 14 B 源记录的 `payload+0` 与 `payload+4`，未写 `payload+2..+3`；`DoGetNewScribeArt` 原样拷贝该 14 B 后覆写 8 B 公共头，因此下行响应 `payload+2..+3` 是未初始化 u16。

### 5.4 Dye 合同

`process_dye_hair`：`0x08098264`，265 B，span SHA-256 `311559ac82dcd23796d5e5895d9ce09cd1cb7abd2532d51431417df7d2a5f827`。容器映射与 Artbook 相同（`5→3`、`7→5`、`6→4 且归一化后 +1`）。

1. 从 spawn 解析 session；空则 `nwlog` 返回。
2. 将 `item+0x9c` 的低字节复制到 `player+0x51`。
3. 同一字节复制到 `spawn+0x145`。
4. 调 `spawn_set_dirty_zonespawn` 与 `spawn_set_dirty_look`。
5. 删除原容器槽位。
6. 发 `DoDeletePlayerItem(baseType, adjustedSlotNo, arg=1)`。
7. 依次 `request_save_player_basic(player)`、`request_save_player_item(player)`。

静态可见路径未见 hair color 范围校验；`item+0x9c` 的合法数据域依赖物品表/DB，未在本轮闭合，不得自行补造范围限制。

## 6. 五个响应构造器

公共头均为 `magic=0xb38c`、`declaredLength`、`opcode`、`timecode`；响应构造器读取全局 `0x083e982c` 填入 timecode。所有长度满足 `wire=declaredLength+4`、`payload=declaredLength-4`，payload 字段字节和与长度闭合。

| 响应 | opcode | declaredLength / wire / payload | payload 字段 | 发送入口与语义 |
| --- | --- | --- | --- | --- |
| `DoDropHeld` | `0x0049` | 6 / 10 / 2 | `+0 spawnId u16` | `0x080d0018`；由掉落 helper 发送请求的 `spawnId` |
| `DoDeletePlayerItem` | `0x0079` | 8 / 12 / 4 | `+0 slotType u8`；`+1 slotNo u8`；`+2 arg u16` | `0x0812b0f0`；Artbook `arg=0`，Dye `arg=1`；`slotNo` 使用映射后的响应槽号 |
| `DoBadScribeArt` | `0x008a` | 10 / 14 / 6 | `+0 selfId u16`；`+2 artId u16`；`+4 errorCode u16` | `0x0807348c`；`send_bad_scribeart(spawn, artId, errorCode)`；上游请求路径使用 error `1/2/3/4`，Artbook 满槽使用 `4` |
| `DoGetNewScribeArt` | `0x0088` | 10 / 14 / 6 | `+0 selfId u16`；`+2 uninitialized u16`；`+4 artId u16` | `0x080736cc`；源记录 `payload+2..+3` 未写，运行态值未知 |
| `DoMsgNoArg` | `0x00c7` | 12 / 16 / 8 | `+0 code u32`；`+4 arg u32` | `0x080df414`；DropHeld 拒绝为 `0x82/0x10`，Artbook 条件错误为 `0x7a..0x80/0x10` |

关键纠偏：`DoBadScribeArt` 字段顺序是 **`selfId → artId → errorCode`**，不能写成 `selfId → errorCode → artId`；`DoGetNewScribeArt` 的中间 `u16` 是静态未初始化字段，不应擅自命名为已知 padding 或零值。

## 7. 关键纠偏汇总

1. **battle 链表头**：全局头为 `0x083e9ab0`；`0x081673b0` 是 type4 随机字段公式的基数来源，不是链表头。
2. **`0x8006` 参数语义**：客户端 `wire+8` 写的是 `[this+0xe4]` 解引用值，但服务端完全不读 packet；不能把 payload 当作攻击目标选择依据。
3. **`0x8029` 对象选择**：handler 不读 session 参数，而把 payload 首个 `u16` 当 `spawnId`；这是静态授权缺口，但未证明在线可利用。
4. **响应长度口径**：统一 `wire=declaredLength+4`、`payload=declaredLength-4`；`0x8006`/`0x8029` 为 10 B wire，`0x805e` 为 14 B wire。
5. **`DoBadScribeArt` 顺序**：payload 为 `selfId u16 / artId u16 / errorCode u16`。
6. **未初始化字段**：三个 builder 在 `[this+0x14]==null` 时可能提交未初始化 timecode；UseItem 的 `wire+11` 未写；`DoGetNewScribeArt` 的 `payload+2..+3` 未写。
7. **UseItem 分派与槽位**：只分派 item type 6/8；type2 通过 validator 但被 `get_items_idx=-2` 拒绝；type7 有效上界为 79；type6 原始 0/1 归一化聚合至内部 0。

## 8. 发现总表

| ID | 级别 | 结论 | 边界 |
| --- | --- | --- | --- |
| `E106-F01` | A | `0x8006` 完整 payload 不被服务端消费；handler 只按 session 解析 spawn | 不代表客户端发送字段无 UI 语义；只证明该 handler 不读 |
| `E106-F02` | A | 已有 battle 时 `0x8006` 删除旧 battle 后直接同步，本次不 `make_battle`/`add_battle` | 只证明该调用分支 |
| `E106-F03` | A | battle 链表头 `0x083e9ab0`；type4 `spawn+0xe74=[0x081673b0]-number(1,100)`，`<=0` 回落 10 | `spawn+0xe74` 业务名未定 |
| `E106-F04` | A/B | `0x8029` 信任客户端 `spawnId`，不绑 session spawn；helper 向该 spawn 关联会话回包 | 未证明跨实体授权可达或可利用（R02） |
| `E106-F05` | A | DropHeld 重量预扣、item 构造失败无回滚；`add_item` 后 `make_spawn_item` 失败仅 `free(item)`，未见摘链/计数回退 | 分配失败路径未动态故障注入（R05） |
| `E106-F06` | A | slot validator 与 `get_items_idx` 不一致：type2/type7 上限差异；type6 0/1 归一化聚合 | 只证明当前函数静态规则 |
| `E106-F07` | A | UseItem 只分派 item type 6/8；`find_itembase` 后未判空即读 `+0x26` | 脏槽/在线崩溃条件未知（R07） |
| `E106-F08` | A | Artbook 容器 5/7/6→3/5/4，错误码 `0x7a..0x80`，250 槽扫描，满槽 error=4，type5 触发 passive | DB/UI 未闭合（R04/R08） |
| `E106-F09` | A | Dye 写 `player+0x51`/`spawn+0x145`、标脏、删槽并回 `DoDeletePlayerItem(arg=1)` | 未见颜色域检查；合法域待数据验证 |
| `E106-F10` | A | `DoGetNewScribeArt` payload+2..+3 未初始化 | 栈实际值与是否泄露未知（R06） |
| `E106-F11` | A | 三 builder nullable timecode 与 UseItem wire+11 缺口均未初始化 | `[this+0x14]` 空分支可达性未证 |
| `E106-F12` | A | 五个响应构造器的 wire/payload 公式、opcode、字段字节和闭合 | 只证明静态构造，不证明客户端消费 |

## 9. 残余边界

| 残余 | 级别 | 未闭合内容 | 关闭条件 |
| --- | --- | --- | --- |
| `E106-R01` | B | session/spawn 运行态身份、active/battle 标志触发时序与并发 | 隔离环境登录→选角→入世抓包并记录 session/spawn 映射与派生指标 |
| `E106-R02` | B | `0x8029` 跨 `spawnId` 请求的认证、反作弊与在线可达性 | 隔离双会话负向测试：离线、不同账号、同账号异角色 |
| `E106-R03` | B | `perform_hint_and_syncs` 1,245 B 的完整可见性/hint/group 分支 | 恢复 CFG/响应构造/dirty 位矩阵，并与在线抓包互证 |
| `E106-R04` | C | `request_save_*` DB 事务、ack、超时、断线重连最终一致性 | 隔离 DB 故障注入并核对持久化账本 |
| `E106-R05` | B | DropHeld 分配失败触发率、重量/链表/计数漂移和后续崩溃影响 | 故障注入 `make_item_from_playerslot`/`make_spawn_item` 返回 null |
| `E106-R06` | B | 未初始化 timecode、wire+11、响应 payload+2..+3 的实际取值 | 受控调试器/抓包采样对应请求与响应并验证客户端容错 |
| `E106-R07` | B | UseItem `itembase` 空指针与脏槽可达性 | 审计写槽/删槽/登入恢复路径，并做损坏存档隔离测试 |
| `E106-R08` | C | 客户端 UI、动作、冷却、音效、物品卡与图标刷新消费 | 恢复下行 dispatch 与 UI 消费者，并做客户端/浏览器交互对比 |
| `E106-R09` | D | Web 与新游戏尚未消费 E106 合同 | 正向路线按合同实现协议、状态机与双端回归测试 |
| `E106-R10` | B | 其他 zoned handler 与 `DoUpPickItem` 完整链未纳入 | 按频率拆分 PickItem/Trade/Skill/Portal 等逐条闭合 |

## 10. 验收目标与实现要求

### 10.1 目标验收

| ID | 级别 | 验收要求 | 残余 |
| --- | --- | --- | --- |
| `E106-TA01` | A/B | `0x8006` 按 session spawn 状态机执行；已有 battle 时删除后不重建；所有非早退路径进入同步 | R01、R03 |
| `E106-TA02` | A/B | `0x8029` 显式记录 `selectedOrSelfId` 被解释为 `spawnId` 且未校验 session-spawn；产品实现须采用经确认的安全策略 | R02、R05 |
| `E106-TA03` | A/B | `0x805e` 严格按 type2/flag/state/slot validator/`get_items_idx` 顺序及 84 B stride，并对 `itembase` null 显式防护 | R07、R10 |
| `E106-TA04` | A | Artbook 对齐容器映射、`0x7a..0x80`、250 槽、满槽 error=4、passive type5 与删除/保存顺序 | R04、R06、R08 |
| `E106-TA05` | A | Dye 同步双字段、标脏、删除并回 `baseType/adjustedSlot/arg=1`；不得补造未观测颜色限制 | R04、R08 |
| `E106-TA06` | A/C | 五个响应按 `wire=declaredLength+4` 输出；未初始化字段须稳定处理且不得伪造证据 | R06、R09 |

### 10.2 实现要求

1. 传输层复用 E86 口径：8 B 公共头，`wire=declaredLength+4`、queue copy=`declaredLength+8`、`payload=declaredLength-4`。
2. `0x8006` 服务端不得从 `payload+0` 猜目标；状态转换必须使用 session spawn、`spawn+0x170` 与 `spawn+0x184`。
3. `0x8006` 已存在 battle 分支必须删除旧 battle 后直接同步，禁止同一次调用内重建。
4. battle 链表使用独立头 `0x083e9ab0`；type4 的 `spawn+0xe74` 按 `[0x081673b0]-number(1,100)` 且 `<=0` 回落 10，字段业务名保持待验证。
5. `0x8029` 必须先明确安全策略处理 `selected spawnId` 与 session spawn 的绑定，再实现 drop helper；不得把静态缺口复制为无约束接口。
6. DropHeld 失败路径必须定义重量与全局 item 链表/计数的事务边界，避免复制静态观察到的无回滚路径。
7. `0x805e` 必须按 `is_valid_slotno → get_items_idx → 84 B stride` 读取，并对 type2、type6 0/1 别名和 type7 上限差异添加显式测试。
8. `find_itembase == null` 必须显式防护；不得复制未判空的 `+0x26` 解引用。
9. Artbook 容器 5/7/6→3/5/4、type6 `+1` 映射、错误码 `0x7a..0x80` 与满槽 error=4 必须契约化。
10. Artbook 成功路径顺序固定为 passive(type5) → 成功回包 → 删槽/`DoDeletePlayerItem` → spellbook/item 保存。
11. Dye 必须同步 `player+0x51` 与 `spawn+0x145` 并标脏，回包 `arg=1`；颜色域保持残余直到数据证据闭合。
12. 未初始化 timecode、UseItem `wire+11` 与 `DoGetNewScribeArt payload+2..+3` 必须通过动态采样确认；产品实现应确定性初始化并记录差异。

## 11. 记分卡建议（仅提案，未修改共享索引）

| 路线 | 当前状态 | 建议状态 | 依据 | 保留残余 |
| --- | --- | --- | --- | --- |
| `RR-16-U02` | `B-partial` | `B-partial` | 增补 `0x8006`/`0x8029`/`0x805e` 三条静态状态机、payload 与响应合同 | R01、R02、R05、R07、R09、R10 |
| `RR-16-U05` | `B-partial` | `B-partial` | `0x8029` 对象绑定、失败回滚、未初始化字节与产品接线未闭合 | R01、R02、R04、R06、R09、R10 |
| `RR-16-U06` | `B-partial` | `B-partial` | 复用 E86/E95 framing/矩阵，但同步 helper、在线抓包与消费者未闭合 | R03、R06、R08、R09 |

**不得升级边界**：三条路线均不得写 `A-closed`；`RR-09`、`RR-10`、`RR-12` 保持既有状态。Issue `#53` 应继续开放跟踪 `E106-R01..R10` 与后续 handler 拆分。本轮未修改 `逆向交付单元记分卡.csv`、共享索引、产品版本、Issue 或 GitHub 状态。

## 12. 只读边界与交接

- 已生成并复跑：`gayax-web/scripts/verify-zoned-handlers-contract.mjs`
- 已生成 ignored 输出目录：`gayax-web/output/reverse-e106-zoned-handlers/`，仅含 `schema.json`、`contracts.json`、`evidence.json`、`residuals.json`、`manifest.json`
- 已生成报告：`Gayax逆向知识库/06-分析轮次/2026-12-18-56-RR-16-U02-U05-U06-E106-zoned高频handler状态机与opaque-payload静态合同.md`
- 未启动任何服务/客户端、未连接数据库/网络、未抓包、未执行故障注入或浏览器验收；未修改 Web 产品运行时代码、共享台账/索引、Issue、Git 或提交
- 复验入口：`node gayax-web/scripts/verify-zoned-handlers-contract.mjs`；预期 `mode=readback`、`623/623`、`checked=5/matched=5`、`mismatches=[]`、`unexpectedEntries=[]`，退出码 `0`
