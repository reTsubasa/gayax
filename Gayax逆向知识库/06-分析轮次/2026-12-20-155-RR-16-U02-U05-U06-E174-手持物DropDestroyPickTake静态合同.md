---
title: RR-16-U02/U05/U06 E174 手持物 Drop/Destroy/Pick/Take 静态合同
date: 2026-12-20
round: 155
issue: 168
evidence_id: E174
status: b-partial-runtime-and-ui-open
static_only: true
runtime_claim: false
tags:
  - gayax
  - reverse-track
  - protocol
  - inventory
  - drop-held
  - destroy-held
  - pick-item
---

# 第 155 轮 E174：RR-16-U02/U05/U06 手持物 Drop/Destroy/Pick/Take 静态合同

- **轮次**：155
- **日期**：2026-12-20
- **工作项**：`E174`
- **Issue**：`#168`
- **路由**：`RR-16-U02`、`RR-16-U05`、`RR-16-U06`
- **状态**：`B-partial`
- **边界**：`staticOnly=true`、`runtimeClaim=false`、`liveCapture=false`、`networkAccess=false`
- **断言**：`588/588` 通过（静态 `437`，确定性模型 `151`，`failed=0`）
- **回归测试**：`7/7` 通过

## 1. 范围与结论

本轮只读闭合原客户端四个上行构造器 `0x8013 Pick`、`0x8030 Take`、`0x8029 Drop`、`0x802f Destroy`，以及 `zoned` 对应入口、槽位验证、属性检查、Drop/Destroy 状态门与副作用顺序、Take 类型分派和尾存点、Pick 路由/属性门/查询包，以及 Item 表的 `no_drop` 与属性位统计。客户端 keymap/action 路由中 `0x300b` 的 `Destroy` 命名与实际持有的 `0x300c` 销毁分支冲突已保留为开放残余，不按命名猜测接线。

静态结论只约束冻结二进制、Item 表和既有 E106/E109/E118/E102 基线；不宣称在线可达性、权限安全、数据库耐久性、失败回滚、完整 Pick/Take 深层分支、客户端 UI 绑定、Web 等价或游戏 1:1。

## 2. 冻结输入与依赖

共校验 17 个输入，合计 `19,812,138 B / 89,910 行`：

| 输入 | 规模 / SHA-256 | 用途 |
|---|---|---|
| `Gayax辉煌客户端/gayax.bin` | `4,337,664 B` / `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` | PE32/i386 客户端；`.text` VA `0x00401000`、file offset `0x1000`、raw `0x26d000`、SHA `20329a5d…b16826` |
| `zoned` | `3,380,823 B` / `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` | ELF32 ET_EXEC EM_386；entry `0x0804a250`、29 section、3,862 symbol、2,982 `.text` 函数符号 |
| `Item.frm` | `13,603 B` / `32f5090fe33d01497642fd02f23b2f5ffcbd49813e4311f22f809f007144eb83` | Item 表 schema |
| `Item.MYD` | `10,373,202 B` / `e9f299fc4878d3609b4f9e586e917a5f422e384377a7803ad6dcb0d5822d2a9c` | `11,761 × 882 B`、97 列、全部 `state=255` |
| `strdef.txt` | `17,794 B` / `90a2d19661d04a86b60ff2ffeee7098556f25ec9b401f6582d465776e7d76692` | 1,422 行 GBK 客户端字符串；固定 17 条 E174 候选文本 |

另外冻结并逐字节校验 `legacy-mysql.js`、E161 解码/哈希辅助、E106 evidence/report、E109 evidence/report、E118 evidence/report、E102 contract/evidence/report 与 W052B report。

依赖口径：

- **E106**：保留 `0x8006/0x8029/0x805e` 原始基线；本轮扩展 Drop 状态门、重量/分配顺序、审计顺序与 packet spawn 绑定边界。
- **E109**：保留 `0x8013` 入口、36 B 响应、slot helper 边界与客户端未写字节边界；本轮补上 E174 路由模型与属性/查询门。
- **E118**：保留 `0x802f/0x8030` 与 held-slot 基线；本轮补 Take 全部门控/helper/尾存点与 Destroy 审计顺序。
- **E102**：保留 keymap source/runtime/constructor 基线；本轮确认 row 39/40 命名与实际 action 的冲突，登记 `E174-R01`。
- **W052B**：其报告是当前 Web 永久删除兼容路径的独立 Chromium 验收，不等于原版 held-slot 合同，登记 `E174-R13`。
- **E161**：复用冻结 ELF32 解码器、PE-to-ELF 适配、canonical JSON、file pin 与断言门；未修改辅助脚本。

## 3. 客户端上行构造器与调用点

四个构造器均写 `magic=0xb38c`、声明长度和 opcode；完整 wire 长度为 `declaredLength+4`，公共头 8 B。仅当 `[this+0x14]` 非零时才写 timecode 到 wire+6；为空时跳过写入并保留栈残留。

| 构造器 | 地址 / 大小 / SHA-256 | opcode | 声明 / wire / payload | 字段与返回 |
|---|---|---|---|---|
| `PickItem_builder_8013` | `0x00450bd0` / 115 B / `5071882e…7640ae` | `0x8013` | `10 / 14 / 6` | `spawnId u16@8`、`arg1 u8@10`、**wire+11 未写**、`arg2 u16@12`；返回立即数 8 |
| `TakeHeld_builder_8030` | `0x00450c50` / 113 B / `93fc92ce…39c66` | `0x8030` | `8 / 12 / 4` | `spawnId u16@8`、`slotType u8@10`、`slotNo u8@11`；返回立即数 8 |
| `DropHeld_builder_8029` | `0x00450cd0` / 95 B / `c9ed42ef…34c` | `0x8029` | `6 / 10 / 2` | `spawnId u16@8`；返回 0 |
| `DestroyHeld_builder_802f` | `0x00452320` / 96 B / `d1479604…feed` | `0x802f` | `6 / 10 / 2` | `spawnId u16@8`；返回 0 |

精确扫描 `.text` 中指向四构造器的 `E8 rel32` 直接调用点，共 10 处：Pick 6、Take 2、Drop 1、Destroy 1，地址依次为：

`0x0044c9fb`、`0x0045a669`、`0x00479cd3`、`0x00479dc5`、`0x00479f20`、`0x0047c5e7`、`0x0047c9d2`、`0x0048308f`、`0x004833b8`、`0x00483426`。

## 4. 客户端 keymap/action 路由与冲突

- action table：selector `0x00480c60`、table base `0x004842e4`、`baseCommand=0x2ffc`。
- `0x300c → 0x00483079`：要求 player spawn 存在且 `[player+0x9c56] != 0`，随后在 `0x0048308f` 调用 `DestroyHeld_builder_802f`。
- `0x3015 → 0x00482fdd`：提示字符串 `0x331/0x330`（strdef 817/816），确认路径在 `0x00483065` 调用 `0x005510a0` 并提交 command `0x300c`；`0x00479c94` 亦有同目标调用。
- `0x302b → 0x004833ac`：Pick，额外参数 `12`，在 `0x004833b8` 调用 `0x8013`。
- `0x302d → 0x00483424`：Drop，在 `0x00483426` 调用 `0x8029`。
- `0x302e → 0x00483783`：不是本轮四个构造器分支，明确排除。
- **冲突**：constructor 后的运行态 keymap row 39 为 `id=40, key=0x4d, modifier=0xf000, action=0x300b, name="Destroy"`，但 `0x300b → 0x00482f01`，不进入 held-destroy builder 分支；row 40 为 `id=41, key=0x4a, modifier=0xf000, action=0x3015, name="Screenshot"`，却可由确认路径触发 `0x300c`。因未实机采样输入，冲突保持开放。

## 5. 槽位、指针与属性辅助函数

`is_valid_slotno @0x080cda58`：type `2:0..255`、`3:0..11`、`4:0..119`、`5:0..31`、`6:0..8`、`7:0..79`、`8/9:0..7`、`13:0..1`、`14:0..7`。返回 `1` 并原地规范化，越界返回 `-1`；type 6 在输入非零时先减一，因此 `5→4`、`8→7`，后续 helper/响应均使用规范值。

`get_slot_pointer @0x08096608` 以 masked spawn type 选基址：player `2` 的槽位基址含 `3:0x72a`、`4:0x742`、`5:0x574`、`6:0x5b4`、`7:0x5c6`、`8/9/10/13/14:0x67a`；`4` 为 `5:0x57c / 6:0x5bc / 7:0x5cc`；`6` 为 `5:0xd0 / 6:0x110`；`8` 为 `5:0x8c / 6:0xcc`，步长均为 2 B。

宝袋内层按 20 B 项扫描一层：player type6 基址 `0x5c6`、其它 bag 槽基址 `0x68a`；np4 为 `0x5cc`、np8 为 `0xdc`；迭代 `outerItem.innerCount`（+0x8c），不递归展开内层袋。

`check_slot_item_attribute @0x08096958` 为三态：

1. slot type `3/4` 直接返回 `-1`；
2. slot 指针无效、空槽或 item 缺失返回 `-1`；
3. 外层 item `+0x2a & mask != 0` 返回 `1`；
4. `category (+0x26) != 2` 返回 `0`；
5. 袋类扫描一层内层 item，命中返回 `1`，否则返回 `0`。

**Drop 与 loot query-only 只把返回值 `1` 当作拒绝；`0` 与 `-1` 均继续。** 这纠正了将 `-1` 误当作一律拒绝的读法。

## 6. Drop 合同

- 入口 `DoUpDropHeld @0x080cd2c4`；以 packet wire+8 的 spawn ID 调用 `find_spawn`，不使用 `find_spawn_skey(session)` 选择目标。helper 随后用 `find_session_spawnpointer` 取得来源 session；无 session 时记录日志并返回 0。该 packet 绑定缺口登记为 `E174-R06`，不推断为在线可利用漏洞。
- 状态门：spawn masked type `word(spawn+4) & 0xfeff == 2`；`spawn+0x170 & 0x200 != 0` 拒绝；`spawn+0x184 ∈ {4,5,6}` 拒绝；state 2 且 substate `spawn+0x188 ∈ {1,5,9,13}` 拒绝。
- `drop_helditem_announce @0x080cd0d4` 先判空 held 计数；`check_slot_item_attribute(spawn, 6, 8, 2)` 只有返回 `1` 才发 `MsgNoArg(code=0x82, arg=0x10)` 并返回。
- 副作用顺序固定为：`calc_items_weight_by_slottypeno → dec_player_items_weight → make_item_from_playerslot → add_item → make_spawn_item → add_spawn → send_zone_spawn_all → DoDropHeld(0x0049, packet spawn ID) → db_log(Action=0x04, Cause=0x0b, ObjectType=2, Object=held instance ID) → count_itemins → nwlog`。`db_log` 的五参数按 cdecl 从右向左压栈，故最先压入的 `0x0b` 对应 SQL 最后一个 `Cause`，`0x04` 对应倒数第二个 `Action`。`drop_helditem_announce` 不检查 `db_log` 返回值；`DoUpDropHeld` 调用计划包含 helper 后的 `request_save_player_item`。
- 分配失败无可见回滚：重量在 `make_item_from_playerslot` 之前扣减；`add_item` 已入链后若 `make_spawn_item` 返回空，只 `free` 临时 item，未见重量或 `add_item` 链表/计数的补偿调用。登记 `E174-R07`。
- 客户端未调用 keymap 的实际入口、对话框是否本地预检 `no_drop` 与生产材料确认 UI 语义仍开放（`E174-R01/R02`）。

## 7. Destroy 合同

- 入口 `DoUpDestroyHeld @0x080cd8e4`；使用 `find_spawn_skey(session)`，与 Drop 不同。
- 状态门同样检查 `+0x170 & 0x200` 与 state `{4,5,6}`；state 2 只拒绝 substate `{1,5,9}`，**substate 13 继续执行**。
- **不调用 `check_slot_item_attribute`，也不检查 held-slot 的 `no_drop` 位。** 该不对称登记为 `E174-R03`。
- 顺序：取得 held instance/instance ID → `db_log(Action=0x04, Cause=0x0f, ObjectType=2, Object=held instance ID)` → `del_item_by_slottypeno` → 删除数非零时 `DoDestroyHeld(0x004a, packet spawn ID)` → `request_save_player_item` → `nwlog`。
- `del_item_by_slottypeno == 0` 时在审计写入之后直接退出，不发响应、不请求保存；`db_log` 的 SQL 失败只经 `mysql_error/nwlog` 记录并返回 1，调用方忽略并继续删除。删除前审计如何对账登记为 `E174-R04`。
- Destroy 文本日志第二个数值参数是删除条目数，不是 held instance ID；instance ID 仅在 `db_log`。

## 8. Take 合同

- 入口 `DoUpTakeHeld @0x080cdb8c`；`is_valid_slotno` 原地规范化 type 6；`find_spawn_skey(session)` 必须存在且 masked type `==2`；`spawn+0x170 & 0x3a80` 非零静默返回；held index `<0`、held instance 缺失或 instance ID 为 0、itembase 缺失均停止。
- 施法中门：type 5 在规范化 index `<=4` 或战斗目标为同 index type 5 时静默返回；type 6 在战斗目标为同 index type 6 或 held itembase `+0x26 == 2` 时静默返回；type 7 仅拦截同 index 战斗目标。type 2 等普通 take 不被该施法门拦截。
- helper 分派：`2→take_helditem_auto`、`3→bslot`、`4→bitem`、`5→equip`、`6→cslot`、`7→citem`、`8/9/13/14→take_helditem_tslot`。
- 公共尾存调用精确位于：type 2 `0x080cdd05`、type 3 `0x080cdd9c`、type 4 `0x080cde38`、type 5 `0x080cdec0`、type 6 `0x080cdef5`、type 7 `0x080cdf29`。type 8/9/13/14 委托 `take_helditem_tslot`，没有公共 tail save；其 helper/trade 运行态仍开放（`E174-R11`）。
- 交易状态模型：任一侧为 3 时产生固定 marker `52 / result 0 / slot 0`；任一侧为 2 时双方 offset 149 重置为 1 并弹窗；1/1 与 0/0 继续。

## 9. Pick 合同

- 入口 `DoUpPickItem @0x080cc6a4`，路由：`0→ground`、`3/4→bank`、`5..9/13/14→internal`、`1→loot query-only`、`12→loot normal`，其它无效。
- 继承 E109 并由 E174 重新锚定的入口门：
  - ground：session spawn、目标 masked type `0x0a`、`get_spawn_distance2` 与 `100.0` 比较；只有严格大于 `100.0` 进入 `MsgNoArg(0x81,0x10)`，x87 unordered 在夹具模型中继续；随后 state 2 的 substate `{1,5,9,13}` 静默返回。
  - bank：spawn `+0x184==2` 且 `+0x188==3`。
  - loot：spawn `+0x184==2` 且 `+0x188==4`，允许 spawn type mask `2/4`，slot type 1 为 query-only、12 为 normal。
  - internal：type 5 剥装并标脏 look；持久化跳过 type `9/8/13/14`；type 13 走附魔概率路径。
- ground 属性门：lore 检查先于 `nopick`；lore 失败发 `MsgNoArg(code=0x5a, arg=0x10)`，外层 attribute bit `0x20` 发 `MsgNoArg(code=0x74, arg=0x10)`。
- internal：`check_slot_item_attribute mask=0x20`，仅 `==1` 发 `0x74/0x10`；bit `0x08` 走 `stack_split_to_held`，否则普通 move。
- loot query-only：以 mask `2` 查询 `no_drop`，只有返回 `1` 才发 `DoQueryPickNoDrop`（`0x00f6`，声明长度 8、wire 12、`lootWinSlotNo u32@8`）；slot type 12 跳过该块。
- 服务端 `send_PickItem @0x080d0378` / `DoPickItem`：先 `lmemset` 36 B，再写 magic、`declaredLength=0x20`、opcode `0x0042`、timecode、`spawnId@8`、`slotType@10`、reserved 0 `@11`、`slotNo u16@12`（type 6 输出规范化值 +1）、22 B payload `@14`。
- `MsgNoArg` 实际构造 16 B（声明长度 12），字段 `code u16@8`、`arg u16@10`；`0x82/0x5a/0x74` 与 `0x00f6` 到具体 UI 面板/字符串的绑定未闭合（`E174-R09`）。
- Pick 深层分配、随机组、任务、重量与回滚分支保留在 `E174-R08`。

## 10. 保存与审计

- `request_save_player_item @0x0807d4d0` 将 `player+0xf3b8` OR `0x20`；仅在 `player+0xf3bc == 0` 时写入当前 pulse。它不同步写 DB、不发 ACK；`save_player @0x0807d710` 虽包事务调用，调度、重试、断线耐久与失败反馈均未运行态观测（`E174-R05`）。
- `db_log @0x08119a9c` SQL 为：
  `insert into ICharLog set ServerID=%u,time=now(),ZoneID=%d,xPos=%f,yPos=%f,zPos=%f,CharID=%lu,ObjectType=%d,Object=%lu,Action=%d,Cause=%d`。
  成功返回 0；`mysql_query` 失败调用 `mysql_error` 与 `nwlog` 后返回 1。Drop/Destroy 调用方均不检查返回值。

## 11. Item 表与五条纠正

`attribute` 列 offset `646`，`category` offset `5`，`ItemID` offset `1`。原始 attribute 分布为：`0:5909, 1:461, 2:67, 3:232, 4:4, 5:1, 6:4, 8:1273, 10:12, 12:12, 32:29, 64:354, 128:3403`。

按位独立统计得到：`lore=694`、`no_drop=315`、`no_rent=21`、`stackable=1297`、`throwable=0`、`nopick=29`、`disposable=354`、`crafted=3403`。`no_drop` 315 行分布为 armor 215、weapon 86、accessory 2、scroll 12。

五条纠正：

1. **E174-C01**：`check_slot_item_attribute` 是 `1/0/-1` 三态；Drop 与 loot no-drop 查询仅 `==1` 拒绝。
2. **E174-C02**：`no_drop` 行数为 `315`，不是 299。
3. **E174-C03**：`DoUpDestroyHeld` 完全未调用 `check_slot_item_attribute`，不检查 `no_drop`。
4. **E174-C04**：Drop 拒绝 state 2/substate 13，Destroy 允许 state 2/substate 13。
5. **E174-C05**：Destroy 文本日志第二个数值参数是删除条目数，不是 held instance ID。

## 12. 开放残余

1. **E174-R01 — keymap/action 命名冲突**：运行态 keymap row 39 命名为 `Destroy` 却指向 `0x300b/0x00482f01`，row 40 命名为 `Screenshot` 却指向可确认提交 `0x300c` 的 `0x3015`。需受控客户端输入与命令日志确认真正触发路径。
2. **E174-R02 — 客户端预检与确认框**：Drop/Destroy 对话框是否本地过滤 `no_drop`、以及生产材料确认路径是否按 `0x3015→0x300c` 实际可达，尚未做实机事件级追踪。
3. **E174-R03 — Destroy 省略 `no_drop` 的意图**：静态无该门；产品意图、GM 限制及死亡销毁关联未闭合。
4. **E174-R04 — 删除前审计对账**：`db_log` 先写且结果被忽略；删除返回 0 或后续失败时的事务/补偿/人工对账未观测。
5. **E174-R05 — 保存、ACK、重试与耐久**：dirty bit/pulse 只是调度状态，运行态 flush、事务提交、ACK、失败重试和断线丢失均未闭合。
6. **E174-R06 — Drop packet spawn 绑定与在线可达性**：Drop 目标来自 packet spawn ID 而非 session spawn；在线认证、权限、可达性和影响需服务端夹具/抓包确认。
7. **E174-R07 — Drop 分配失败回滚**：重量先扣、`add_item` 先于 `make_spawn_item`，spawn 失败仅 free 临时对象；需故障注入验证残余状态。
8. **E174-R08 — Pick 深层分配/随机/任务**：ground/loot/bank/internal 的深层容量、随机组、任务输入、附魔及失败分支尚未穷尽。
9. **E174-R09 — 消息码到 UI 绑定**：`0x82/0x5a/0x74`、`MsgNoArg` 与 `0x00f6` 查询在客户端由哪些面板/字符串消费，未静态闭合或实机截图确认。
10. **E174-R10 — 地面实体生命周期与并发**：掉落物过期、重生投影、可见性扇出、双客户端竞态与锁归属未观测。
11. **E174-R11 — Take helper 与交易运行态**：types 2..7 helper 内部、8/9/13/14 `tslot`、交易弹窗/状态与持久化结果仍部分未建模。
12. **E174-R12 — 未写字节与空 timer 残留**：Pick wire+11 未写，四构造器 timer 为空时不写 timecode；真实内容取决于调用栈/前次缓冲，夹具仅以可辨 residue 建模。
13. **E174-R13 — W052B Web 永久删除非等价**：W052B 的 10/10 隔离 Chromium 检查属于当前 Web 兼容路径且有已装备保护；本轮未复跑，也不与原版 held-slot Drop/Destroy/Pick/Take 等价。

## 13. 产物与验证

归档代码/报告位于标准仓库路径，运行产物位于 `gayax-web/output/reverse-e174-item-drop-destroy/artifact/` 五文件：

- `gayax-web/scripts/verify-e174-item-drop-destroy.mjs`（`202,496 B`，`6,302 行`，SHA-256 `0cdd944a282c74fa0cec6b8cbf976994b377c4654c7f40cfef9b7763a758a6e7`）
- `gayax-web/test/e174-item-drop-destroy.test.js`（`29,667 B`，`989 行`，SHA-256 `e2da9cf88aba6239e53c0c37d2142e6fa7d620d5b4773a59175d18213d711bc8`）
- `Gayax逆向知识库/06-分析轮次/2026-12-20-155-RR-16-U02-U05-U06-E174-手持物DropDestroyPickTake静态合同.md`（本文件）
- `artifact/contract.json`（`51,814 B`，`1,637 行`，SHA-256 `66e9236f9ad18b330d79461f4d342ecc3ffacd35124bd0ac29dfbccf13749f21`）
- `artifact/evidence.json`（`446,920 B`，`15,147 行`，SHA-256 `c8f10674f435ed57d0f140f29b50a59515b22db60017396671a5bfb35eafd584`）
- `artifact/manifest.json`（`10,517 B`，`311 行`，SHA-256 `5ed4d876aa593370b5b447c642c5285bb611387eb8b389a8f61154a1e47ca2cc`）
- `artifact/residuals.json`（`7,932 B`，`138 行`，SHA-256 `2a9857f61cce45aac87f422244d31b5f52458db904b512bcb94ea70a10755b0e`）
- `artifact/schema.json`（`4,129 B`，`176 行`，SHA-256 `84f643af4a011e93dcd734b3f63fc5e33d9157c4a37d8e4db52d6e1ce60a1d72`）

验证命令：

```text
node --check gayax-web/scripts/verify-e174-item-drop-destroy.mjs
node --check gayax-web/test/e174-item-drop-destroy.test.js
node gayax-web/scripts/verify-e174-item-drop-destroy.mjs --write   # 同轮双写 + 两次逐字节回读
node gayax-web/scripts/verify-e174-item-drop-destroy.mjs           # 只读回读，exit 0
node --test gayax-web/test/e174-item-drop-destroy.test.js         # 7/7 pass
```

`artifact/manifest.json` 排除自身哈希，只固定四份内容产物并记录 verifier pin；`--write` 同轮生成两遍、逐文件字节比较并回读，`node verify` 要求 exact-set 恰为五文件，缺失、额外文件、目录/非普通项、symlink/junction 和字节篡改均拒绝。测试另以临时副本验证两次 `--write` stdout 完全相同及文件哈希一致。
