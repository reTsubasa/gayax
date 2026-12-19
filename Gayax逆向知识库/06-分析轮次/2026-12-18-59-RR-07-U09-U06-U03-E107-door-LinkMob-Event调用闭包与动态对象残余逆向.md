---
title: RR-07-U09/U06/U03 E107 Door/LinkMob/Event 调用闭包与动态对象残余逆向
date: 2026-12-18
status: partial
issue: 54
evidence: E107
round: 59
routes:
  - RR-07-U09
  - RR-07-U06
  - RR-07-U03
related:
  - RR-06
tags:
  - gayax
  - rr-07-u09
  - rr-07-u06
  - rr-07-u03
  - rr-06
  - e107
  - issue-54
  - door
  - linkmob
  - event
  - type4
  - ni-alpha-accumulator
  - reverse
---

# 2026-12-18-59：RR-07-U09/U06/U03-E107 Door、LinkMob、Event 调用闭包与动态对象残余逆向

> [!summary]
> 本轮对 `zoned`、`gamed`、`accountd`、`mux` 四个 ELF 与客户端 `gayax.bin` 做只读字节级复核，闭合 door `state170` 状态机与 `0x8002` handler 入口、LinkMob 部署镜像引用与调用链、Event 空表与 type4 scatter 边界，以及 `NiAlphaAccumulator` 透明对象排序链。确定性 verifier 共 **31,516/31,516** 项断言通过（0 failed、31,516 个唯一断言 ID）；脚本与 **5 份 JSON** 在连续两次 `--write` 中 stdout、字节数与 SHA-256 一致，无参数回读得到 `checked=5 / matched=5 / mismatches=[] / unexpectedEntries=[]`。本轮产出 **12 条发现、6 条纠偏、8 条残余、3 项状态建议、8 项目标验收与 12 条实现要求**。主路线 `RR-07-U09/U06/U03` 均建议维持当前状态，不升级为 `A-closed`。

> [!warning] 静态证据边界
> 本轮只读访问本地二进制、VMDK 只读提取物与既有冻结产物；**未启动客户端或服务端、未连接或写入 MySQL、未使用网络或 SSH、未抓包、未做运行态内存标记、未修改产品代码、原始资源、共享索引/CSV、Git 或 GitHub**。所有结论来自指令、调用点、数据表与确定性导入清单；没有把静态可达写成运行态已验证，也没有把目标实现要求写成既有运行行为。

## 1. 范围、输入与产物

- 日期：`2026-12-18`
- 轮次：`59`，证据编号：`E107`
- GitHub Issue：`#54`
- 主路线：`RR-07-U09`、`RR-07-U06`、`RR-07-U03`
- 关联路线：`RR-06`
- 纳入：
  - `interpret_single -> DoUpChangeTarget -> change_object_status_announce` 与 `tick_object_door_manage` 的完整静态状态机；
  - 四个 ELF 的 `state170` 等值、位掩码、handler 绑定及 `is_attackable_object` 类别集合；
  - `is_chief_linkmob`、`propagate_goal_to_soldiers`、`begin_walk_to_goal_linkmob` 的符号、重定位、直接调用与绝对 VA 引用 census；
  - LinkMob 的 heartbeat/repop 与 idlenpc/aggro 调用链；
  - `Event.frm/MYD/MYI`、SpawnGroup `EventID`、modern type4 scatter、`specials.txt` 与 Object/SpawnGroup join；
  - `NiAlphaAccumulator` 注册、构造、collect、commit、handoff、投影、三级分组排序、最终 comparator 与 replay 顺序。
- 排除：
  - 在线客户端登录、选角、进入 Zone、实际门交互、LinkMob 运行时调度与 Event 触发；
  - 未部署镜像之外的符号、补丁或热更；
  - 最终 D3D 渲染状态、透明与遮挡集合的真实边界、帧捕获与像素对照；
  - Web 产品消费、动态性能分析与游戏 1:1 验收。

### 1.1 输入身份

| 输入 | 字节 | SHA-256 | 本轮用途 |
| --- | ---: | --- | --- |
| `server/home/game/newworld/zoned/zoned` | 3,380,823 | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` | door、LinkMob、对象类别与主符号表 |
| `server/home/game/newworld/zoned/gamed` | 1,425,108 | `c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8` | LinkMob 引用穷举与结构对照 |
| `server/home/game/newworld/zoned/accountd` | 895,056 | `f890f2884c4395e1d498c1b568cae556bb23432e97347e650411634c348a914e` | LinkMob 引用穷举与结构对照 |
| `server/home/game/newworld/mux/mux` | 523,543 | `e2d6f9e622822825d6a6d02a59e5e3891a9fdac7d54b6a2fb8116899d52a5e66` | LinkMob 引用穷举；无 `.dynsym/.rel.dyn/.rel.plt` |
| `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin` | 4,337,664 | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` | `NiAlphaAccumulator`、sorter、project 与 comparator |
| `gayax-web/imports/gayax-environment.json` | 61,480,786 | `bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4` | modern scatter 逐区记录 |
| `gayax-web/imports/gayax-objects.json` | 15,076,639 | `1824ec66563bd57c6f783f5472a30922107ba42a85ec934b141d2b03be9369ca` | Object/SpawnGroup join 与 EventID |
| `gayax-web/imports/gayax-content.json` | 31,018,491 | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` | SpawnGroup EventID 对照 |
| `gayax-web/imports/gayax-client-map.json` | 251,819 | `e1b08200ae67e78a4e1d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72` | modern world baseZone 集合 |
| `gayax-web/imports/gayax-tobjects.json` | 4,380,850 | `f7b6f3cd0d019fc69ddae9dce384cf9c586544f148bc77084286361a06f5560a` | `specials.txt` 嵌入产物一致性 |
| `gayax-web/imports/gayax-tobjects/text/specials/specials.txt` | 2,706 | `ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236` | 100 条 specials 记录与第四 token 审计 |

依赖产物与工具模块：

| 依赖 | 字节 | SHA-256 | 用途 |
| --- | ---: | --- | --- |
| `gayax-web/output/reverse-e95-protocol-downlink/handler-matrix.json` | 1,813,556 | `8843bb0f563b56052c60c71f51d04261b59642870276c0bd81876de090196bd5` | 核对 `zoned:DoUpChangeTarget` 的 `0x8002` 绑定 |
| `gayax-web/scripts/import-gayax-patrol-nodes.js` | 24,401 | `5e8726dd1ca31fa06f566ad75014ec87e633f15701a811726cf04f176dbbdbe3` | VMDK 只读提取 |
| `gayax-web/scripts/legacy-mysql.js` | 8,474 | `23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f` | `Event.frm/MYD/MYI` 解析 |

`zoned` 的 `.text` 为 `0x0804a250 / 0x002250 / 1,004,384 B`；gamed、accountd、mux 的可执行区均由 verifier 按 ELF program/section header 校验。客户端为 PE32/I386，ImageBase `0x00400000`，5 个节区。全脚本固定了 **20 个 zoned 函数 span** 与 **20 个客户端函数 span** 的 SHA-256；字节锚点均按虚拟地址读取。

### 1.2 可复跑产物

| 产物 | 字节 | 行数 | SHA-256 |
| --- | ---: | ---: | --- |
| `gayax-web/scripts/verify-e107-door-linkmob-event.mjs` | 127,247 | 4,246 | `76c6e79847ee2afee0c3d62e5e0a8e935c8d49d9a40554efa39f18614c37f5dd` |
| `gayax-web/output/reverse-e107-door-linkmob-event/schema.json` | 4,092 | 200 | `cfaa3dc39eaec4390b9107dc4a4066bca4b3c54a79f80d91628d4707db7fde39` |
| `gayax-web/output/reverse-e107-door-linkmob-event/door-linkmob-callgraph-contract.json` | 11,377 | 405 | `55af4df51c2b299ffc079ed3caef52545e292e3d454d02014c655fd6449b99d4` |
| `gayax-web/output/reverse-e107-door-linkmob-event/event-object-camera-contract.json` | 33,978 | 1,252 | `4ae3db098c64a43f50fbffba51c24e230f6afff5bbd805da5eafaefc624afbaa` |
| `gayax-web/output/reverse-e107-door-linkmob-event/evidence.json` | 4,624,848 | 193,325 | `2265a32958a14d97b77eb699a541283e2c3fcd31dc04a52dfed43225bfe08056` |
| `gayax-web/output/reverse-e107-door-linkmob-event/manifest.json` | 2,753 | 84 | `7d0636ad0c57d6607644932d54b776b47063fe3f147aab858fa325305275eb15` |

`manifest.json` 固定脚本与 4 份内容 JSON，不包含自身哈希；`evidence.json` 包含 `scriptManifest / schemaManifest / doorContractManifest / eventObjectCameraManifest`，不包含自身或 manifest 哈希。schema 顶层 `additionalProperties=false`，required 与 evidence 顶层键一一对应。

### 1.3 复跑与只读回读

```powershell
node --check gayax-web/scripts/verify-e107-door-linkmob-event.mjs
node gayax-web/scripts/verify-e107-door-linkmob-event.mjs --write
node gayax-web/scripts/verify-e107-door-linkmob-event.mjs --write
node gayax-web/scripts/verify-e107-door-linkmob-event.mjs
```

- 两次 `--write` 的 stdout 内容与顺序一致，5 份输出文件 SHA-256 一致。
- 无参数回读退出码 `0`：`checked=5`、`matched=5`、`mismatches=[]`、`unexpectedEntries=[]`。
- 断言：`total=31516`、`passed=31516`、`failed=0`、`uniqueIds=31516`。
- 断言分布中 `modern-scatter=30694`，用于逐项重算 6 个 modern Zone 的 scatter 身份、计数、未解析行与越界行；其余 822 项覆盖输入、ELF/PE 结构、door、LinkMob、Event、join、specials 与相机链路。

## 2. Door `state170` 状态机与 `0x8002` 调用链（RR-07-U09）

### 2.1 函数身份与精确调用边

| 函数 | 地址 / 大小 | 关键定位 |
| --- | --- | --- |
| `interpret_single` | `0x08068820` / 9,544 B | 唯一 `DoUpChangeTarget` 调用点 `0x08069971`，字节 `e832150000` |
| `DoUpChangeTarget` | `0x0806aea8` / 811 B | 唯一 `change_object_status_announce` 调用点 `0x0806b03f`，字节 `e844ef0800` |
| `change_object_status_announce` | `0x080f9f88` / 175 B | 唯一静态 `state170=0x200` 写点 `0x080f9feb` |
| `tick_object_door_manage` | `0x080620f8` / 446 B | `state170=0x200` 超时回落到 `0x100` |
| `is_attackable_object` | `0x080bae60` / 243 B | 接受类别 `{1,5,6,10,12}`，不含 door 类别 `11` |

`E95 handler-matrix.json` 中 `zoned:DoUpChangeTarget` 唯一匹配：opcode `0x8002`、地址 `0x0806aea8`、尺寸 811 B、span SHA `06ab0f40…ce65e11142`，与当前二进制一致。

### 2.2 调用前置条件与状态转换

`DoUpChangeTarget` 的静态分支顺序：

1. 以 `u16 packet+8` 查找 source spawn；空则记录并返回。
2. 若 `(source+0x170 & 0x200) != 0`，返回。
3. 若 `source+0x184 ∈ {4,5,6}`，返回。
4. 若 `u16 packet+10 != 0`，查找 target spawn；空则记录并返回。
5. 若 `(target+4 & 0xfffe) == 0x08`，调用 `inform_corpse_time`。
6. 若 `(target+4 & 0xfffe) == 0x10`，调用 `change_object_status_announce(target)`；`0x0806b03f` 是此边唯一直接调用点。

`change_object_status_announce`：

- 断言 spawn raw type bits 为 `0x10`，取得当前时间；
- 仅当 `category (spawn+6) == 11` 时继续，否则从 `0x080fa035` 返回；
- `state170 == 0x100` 时写 `0x200`（`0x080f9feb`），并把当前时间复制到 `(spawn+0x14)+0x2c`（`0x080fa004`，`89 42 2c`）；
- 其他状态走 `0x080fa00f`，写回 `state170=0x100`；
- 末尾调用 `spawn_set_dirty_status` 与 `perform_hint_and_syncs`。

`tick_object_door_manage`：

- 遍历全局 `0x083e89dc` 对象列表，仅对象类别 `11` 进入；
- 找到对应 spawn 后要求 `state170 == 0x200`；
- 计算 `now - spawn+0x2c`，在 `0x0806215e` 使用 `cmp eax,9; jle`；只有**严格大于 9 秒**才写回 `0x100`（`0x0806216a`），随后标记 dirty 并同步。

### 2.3 全镜像 census

对四个 ELF 全部可执行区的 `cmp/mov dword [base+0x170], 0x100|0x200`（`eax..edi` 寻址形式）扫描，共 5 个实例，全部位于 `zoned .text`：

| 类型 | 地址 | 结论 |
| --- | --- | --- |
| `cmp 0x200` | `0x08062143` | 唯一 |
| `cmp 0x100` | `0x080f9fdc` | 唯一 |
| `mov 0x200` | `0x080f9feb` | 唯一写入者 |
| `mov 0x100` | `0x0806216a`、`0x080fa00f` | 两个写入者 |

位掩码 census 对 `8b ModRM 70 01 00 00 25 00 02 00 00` 扫描，四镜像共 **462** 处且全部位于 zoned：`ModRM=0x80` 460 处、`0x82` 2 处（`0x08060f04`、`0x0806101e`）。该统计是读取 `[base+0x170] & 0x200` 的全体，不等同于 `state170=0x200` 写点；写入者仍以等值 census 的 1 处为准。

### 2.4 `is_attackable_object` 与类别 12 分支

- 静态类别集合为 `{1,5,6,10,12}`，逐一核对 `cmp word [reg+6], imm`：
  - 类别 `1`：`0x080bae8b`，1 次；
  - 类别 `5`：`0x080bae95`，1 次；
  - 类别 `6`：`0x080bae9f`，1 次；
  - 类别 `10`：`0x080baea9`，1 次；
  - 类别 `12`：`0x080baeb3`、`0x080baed7`，共 2 次。
- `0x080baeb3` 把类别 12 送入 `0x080baec4` 的 world 门禁；`0x080baec4` 先检查 `arg1==0` 返回 0，world 非空后再于 `0x080baed7` 区分类别 12 并直接返回 1，其余通过类别继续进入对象/castle/faction 检查。
- 全函数不含类别 11 的 `cmp word [...+6], 0xb`；door 不会被该函数判为 attackable。

## 3. LinkMob 引用 census 与静态调用闭包（RR-07-U09）

### 3.1 函数 span 与未被静态绑定的 helper

本轮固定 15 个 zoned LinkMob 相关函数 span，主要入口如下：

| 函数 | 地址 / 大小 | 说明 |
| --- | --- | --- |
| `heartbeat` | `0x080632b0` / 419 B | 调用 `tick_update` |
| `tick_update` | `0x08062868` / 1,350 B | 调用 repop 检查 |
| `tick_spawngroup_repop_check` | `0x08061db4` / 302 B | 调用 `spawn_linkmob_in_group` |
| `spawn_linkmob_in_group` | `0x08116f28` / 438 B | repop 成员生成入口 |
| `relocate_linkmob_randomwalk_goal` | `0x081171bc` / 309 B | 随机目标重定位 |
| `is_chief_linkmob` | `0x08117508` / 139 B | 静态无直接/字面调用者 |
| `get_soldier_linkmob_spawnid` | `0x08117594` / 214 B | 两个 helper 的直接 callee |
| `ask_help_linkmob_fellow` | `0x0811766c` / 339 B | `npc_request_action` 的直接 callee |
| `propagate_goal_to_soldiers` | `0x081177c0` / 195 B | 静态无直接/字面调用者 |
| `begin_walk_to_goal_linkmob` | `0x08117884` / 203 B | 静态无直接/字面调用者 |
| `begin_walk_to_goal` | `0x080a7b64` / 323 B | 由 `begin_walk_to_goal_linkmob` 两处调用 |
| `npc_request_action` | `0x08112a34` / 175 B | 调用 `ask_help_linkmob_fellow` |
| `perform_idlenpc` | `0x0809218c` / 978 B | 调用两条 idle aggro 分支 |
| `idle_npc_hate_aggro` | `0x08091018` / 583 B | 进入 `npc_request_action` |
| `idle_npc_visible_aggro` | `0x08091260` / 875 B | 进入 `npc_request_action` |

### 3.2 三个 helper 的穷举引用结果

穷举范围覆盖四 ELF 的：

- `.symtab/.dynsym` 名称与地址；
- `.rel.dyn/.rel.plt` 重定位项与目标槽；
- `.init/.plt/.text/.fini` 内全部 `E8`、`E9` rel32；
- 所有非 NOBITS section 中的 4 字节绝对 VA 字面量。

结果：

| helper | 定义 | `symtab` 定义数 | `dynsym` / relocation / exec rel32 | 绝对 VA | 直接或字面引用合计 |
| --- | --- | ---: | ---: | --- | ---: |
| `is_chief_linkmob` | `0x08117508` | 1（仅 zoned） | 0 / 0 / 0 | `.stab` 1、`.symtab` 1 | 0 |
| `propagate_goal_to_soldiers` | `0x081177c0` | 1（仅 zoned） | 0 / 0 / 0 | `.stab` 1、`.symtab` 1 | 0 |
| `begin_walk_to_goal_linkmob` | `0x08117884` | 1（仅 zoned） | 0 / 0 / 0 | `.stab` 1、`.symtab` 1 | 0 |

这里的“0 引用”不含调试/符号表自身出现的字面地址；它表示四个部署镜像的可执行区和重定位表没有把这些 helper 地址绑定为直接调用或数据字面量。运行态间接调用不在静态穷举可排除范围内。

### 3.3 精确可达链与 callee 约束

已证实的 `E8 rel32` 链：

- repop：`heartbeat -> tick_update`（`0x080633ba`）`-> tick_spawngroup_repop_check`（`0x08062896`）`-> spawn_linkmob_in_group`（`0x08061ec5`）。
- hate aggro：`perform_idlenpc -> idle_npc_hate_aggro`（`0x08092393`）`-> npc_request_action`（`0x08091247`）`-> ask_help_linkmob_fellow`（`0x08112ac5`）。
- visible aggro：`perform_idlenpc -> idle_npc_visible_aggro`（`0x080923b3`）`-> npc_request_action`（`0x0809158e`）`-> ask_help_linkmob_fellow`（`0x08112ac5`）。
- 目标传播：`propagate_goal_to_soldiers -> get_soldier_linkmob_spawnid`（`0x081177f5`），且 `-> relocate_linkmob_randomwalk_goal`（`0x0811786b`）。
- 行走启动：`begin_walk_to_goal_linkmob -> get_soldier_linkmob_spawnid`（`0x081178c7`），并两处调用 `begin_walk_to_goal`（`0x081178b2`、`0x0811791a`）。

调用者 census 中 `tick_update`、`tick_spawngroup_repop_check`、`spawn_linkmob_in_group`、`ask_help_linkmob_fellow`、`idle_npc_hate_aggro`、`idle_npc_visible_aggro`、`relocate_linkmob_randomwalk_goal` 等均与预期集合完全一致；三个未绑定 helper 的直接调用者为空。

## 4. Event、type4 scatter、specials 与对象 join（RR-07-U06/U03）

### 4.1 Event 表为空

只读 VMDK 提取 `Red Hat Linux.vmdk`（1,887 B，SHA `8bcf02d4…5a9e8`）内：

- `/lib/mysql/NewWorld/Event.frm`：9,042 B，SHA `169a030c…96c712a`；
- `/lib/mysql/NewWorld/Event.MYD`：0 B，SHA `e3b0c442…b855`；
- `/lib/mysql/NewWorld/Event.MYI`：1,024 B，SHA `7675fd6d…418165`。

`.frm` 解析结果为 MySQL `frmVersion=9`、`mysqlVersionId=50015`、`ioSize=4096`、`recordLength=39`、11 列：

`EventID / CauseType / CauseArg1 / CauseArg2 / EffectType / EffectDelay / EffectArg1 / EffectArg2 / EffectArg3 / ZoneID / CauseArgTime`。

物理行数与有效行数均为 **0**。交叉核对：

- `gayax-objects.json`：32,069 个 SpawnGroup，`EventID` 非零 0 个；
- `gayax-content.json`：16,629 个 SpawnGroup，`eventId` 非零 0 个。

因此给定镜像中无法还原任何 Event 实例、cause/effect 参数或触发时刻。

### 4.2 Modern 与 non-modern type4

六张 modern World base map 为 `199 / 299 / 399 / 410 / 499 / 599`，与 `gayax-client-map.json.summary.worldBaseMapIds` 一致；共从 30 个 source Zone 汇入：

| modern Zone | source Zones | raw type4 | mapped | unresolved | type4 out-of-bounds | mapped records | unresolved records | out-of-bounds records |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 199 | 100–104 | 184 | 176 | 8 | 0 | 2,561 | 8 | 0 |
| 299 | 200–204 | 642 | 642 | 0 | 0 | 2,198 | 0 | 0 |
| 399 | 300–304 | 159 | 159 | 0 | 0 | 539 | 0 | 2 |
| 410 | 410 | 7 | 7 | 0 | 0 | 13 | 0 | 0 |
| 499 | 400–409 | 83 | 83 | 0 | 0 | 499 | 0 | 0 |
| 599 | 500–503 | 8 | 8 | 0 | 0 | 316 | 0 | 0 |

总计：

- 全量 raw type4：**1,147**；
- modern raw type4：**1,083** = mapped **1,075** + unresolved **8** + type4 out-of-bounds **0**；
- non-modern raw type4：**64**，分布为 source `120:17`、`121:24`、`221:13`、`321:10`，不并入 modern Zone。

注意数据口径必须使用 `environment.scatter.layoutsByZone[zone].records / unresolvedRecords`；证据与 contract 明确记录，顶层 `environment.layoutsByZone[zone].records` 不能替代该口径。

8 条 modern unresolved 集中在 Zone 199 / source 100，是连续 block：

| recordIndex | id | flags | status |
| ---: | ---: | ---: | --- |
| 7–14 | 107, 106, 105, 104, 103, 102, 101, 100 | 0 | `UNRESOLVED_MODEL_REFERENCE` |

### 4.3 `specials.txt`

- 2,706 B，101 个逻辑行，100 条数据记录，id 从 0 连续到 99；
- 第四 token 精确等于 `lang` 的有 **22** 条；
- 唯一的非 `lang` 第四 token 是 id `49` 的 **`lnag`**；
- 缺失第四 token 的有 **77** 条（ids：0–44、50、52、58、64–75、80、84–99）。

`gayax-tobjects.json` 内同名嵌入产物与独立文件的字节、SHA-256、记录数完全一致。合同保留原样异常，不静默规范化为 `lang`。

### 4.4 Object / SpawnGroup join 失败边

识别出 **3 条失败边、2 条 ObjectSpawn 行**：

| ObjectSpawnId | SpawnGroupId | ObjectId | Object 查表 | SpawnGroup 查表 | 说明 |
| ---: | ---: | ---: | --- | --- | --- |
| 520002 | 5200809 | 520002 | matched | missing | Object 命中 category 12 `barrier`、model 1007；SpawnGroup 缺失 |
| 9900000 | 990000 | 101 | missing | missing | Object 与 SpawnGroup 均缺失 |

合计 `missingObject=1`、`missingSpawnGroup=2`、`failedEdges=3`。

## 5. `NiAlphaAccumulator` 透明排序与深度边界（RR-06）

### 5.1 注册、vtable、构造函数与对象布局

- `NiAlphaAccumulator` 名称位于 `0x007fce58`；注册入口 `0x00401260` 将 factory `0x005aa510` 与名称传给 `0x005974a0`，返回实例存入全局 `0x00814384`。
- accumulator 分配 `0x4c`（76 B），vptr `0x0066ecb0`；14 项 vtable 的最后三项为 `0x005aa000 / 0x005aa050 / 0x0043bb40`。
- sorter 分配 `0x44`（68 B），内嵌于 accumulator `+0x10`，vptr `0x0067e0a8`；6 项表为 `0x005ccb00 / 0x005ccba0 / 0x005ccda0 / 0x005ccdb0 / 0x005ccdd0 / 0`。
- 构造函数入口为 `sorter_ctor=0x005ccac0`（58 B）；`0x005ccac6` 是函数内部 prologue 指令，不是新入口。
- sorter 对象字段：`+0x04` camera/context、`+0x08` record count、`+0x0c` capacity、`+0x10` sorted record pointer array、`+0x14` group length array、`+0x18` reverse cursor、`+0x34` byte flag（初值 0，运行态写者未闭合）。
- sorter record 分配 `0x28`（40 B）：`+0x00` item pointer、`+0x04` AABB min XYZ、`+0x10` AABB max XYZ、`+0x20` 初值 0 的 byte flag。

### 5.2 collect、commit 与 handoff

`collect=0x0043bb40`（276 B）：

- 读取 `this+0x08` render object，沿 alpha root `+0x1a0 -> +0x0c -> +0x08` 找属性对象；
- 要求 alpha property 非空且 `(property+0x14 & 1) != 0`；
- `this+0x48 != 0` 时，property bit 13（`0x2000`）触发跳过；
- 把 render object `+0x220..+0x22c` 的 transform 复制到 leaf `+0xc4..+0xd0`，加入 sorter 列表。

`commit=0x005aa050`（297 B）的顺序：

1. 调用内嵌 sorter vtable `+4`（`sort`）处理 `this+0x0c` 列表；
2. 调用 vtable `+8`（`reset`）；
3. 循环调用 vtable `+0x0c`（`next`）直到 NULL；
4. 每个 leaf 保存 render object `+0x220` transform，安装 leaf `+0xc4` transform，调用 `handoff(renderObj, leaf)`，再恢复 render object transform；
5. 调用 vtable `+0x10`（`release`）。

`handoff=0x005cb3c0`（271 B）：

- 两次直接调用 `0x00408700`（`0x005cb3d6`、`0x005cb40e`）；
- 三个对象虚调用槽：`+0x7c`、`+0x78`、`+0x80`；
- span 内没有直接 D3D device-state 调用，因此不能将它解释为 draw call 或 `ZEnable/ZWrite/ZFunc/Blend/AlphaTest` 设置器。

### 5.3 精确排序顺序、replay 与 comparator

`sorter_sort=0x005ccba0`（510 B）固定顺序：

1. 以 `zmin (+0x0c)` 排序，comparator `0x005cd040`；
2. 按 Z interval 分组，`0x005ccf30`，当前 max `+0x18` 对 next min `+0x0c`；
3. 每个 Z 组内以 `ymin (+0x08)` 排序，comparator `0x005cd000`；
4. 按 Y interval 分组，`0x005ccea0`，当前 max `+0x14` 对 next min `+0x08`；
5. 每个 Y 组内以 `xmin (+0x04)` 排序，comparator `0x005ccfc0`；
6. 按 X interval 分组，`0x005cce10`，当前 max `+0x10` 对 next min `+0x04`；
7. 用最终 comparator `0x005cd110` 对最终组排序（2 项用交换，较大组走 `0x005d83b0`）。

`sorter_reset=0x005ccda0` 将 count 复制到 cursor `+0x18`；`sorter_next=0x005ccdb0` 先递减 cursor 再返回 `array[index]`。因此 commit 按最终排序数组**从尾到头**取用，即 replay 顺序是排序结果逆序。

最终 comparator `0x005cd110`（327 B）：

- X 或 Y 分离时返回 0；
- A.maxZ 小于 B.minZ 返回 -1，B.maxZ 小于 A.minZ 返回 +1；
- 重叠时读取 record item 所指对象 `+0x28` 的 radius；
- 两 radius 均为 0 时权重为 1，否则 `radiusB / (radiusB + radiusA)`；
- 读取 `sorter+4` 所指 camera 的 `+0x84/+0x88/+0x8c` 向量，对 A/B 加权位置差求点积，`> 0` 返回 -1，否则 +1。

### 5.4 AABB 投影与常量纠偏

`project_aabb=0x005a7be0`（1,831 B）读取：

- camera position：`+0x84 / +0x88 / +0x8c`；
- transform row：`+0x104 / +0x10c / +0x110`；
- near / far：`+0x154 / +0x158`；
- 输出 3-f32 AABB，X/Y 裁剪到 `[-1,1]`，深度归一化到 `[0,1]`。

常量复核：

| 地址 | 字节 | float | project span 引用 |
| --- | --- | ---: | ---: |
| `0x0067ca28` | `bd378635` | `9.999999974752427e-7`（`1e-6f`） | 2 |
| `0x0067ca8c` | `acc52737` | `9.999999747378752e-6`（`1e-5f`） | 5 |
| `0x0067cb3c` | `ffe6db2e` | `1.000000013351432e-10`（`1e-10f`） | 0 |

`0x0067ca28` 是 `1e-6f`，不是此前口误的 `1e-7f`；`0x0067cb3c` 虽被识别为 `1e-10f`，但在 `0x005a7be0` span 内没有引用，不能作为投影 epsilon 声称。

静态闭合到 sorter 与 handoff；透明对象是否进入 occlusion set、sorter `+0x34` 运行态值、最终 D3D depth/blend 状态与实际 draw submission 仍未闭合。

## 6. 发现清单（12 项）

| ID | 发现 | 证据 |
| --- | --- | --- |
| `E107-F01` | door `state170=0x200` 的状态迁移在 `0x080f9f88` 附近静态闭合：category 11、仅从 `0x100` 写 `0x200` 与时间戳，否则写回 `0x100`，末尾 dirty + sync | `change_object_status_announce`、`0x080f9fdc`、`0x080f9feb`、`0x080fa00f`、state170 census |
| `E107-F02` | `tick_object_door_manage` 仅处理 category 11 且 `state170=0x200`，`now-timestamp > 9` 严格大于时才回落 `0x100` | `0x08062143`、`0x0806215e`、`0x0806216a` |
| `E107-F03` | `DoUpChangeTarget` 是 `0x8002` handler；`interpret_single` 仅一处调用它，且仅在 target raw type bits 为 `0x10` 时调用状态公告 | E95、`0x08069971`、`0x0806b03f` |
| `E107-F04` | `is_attackable_object` 类别集合为 `{1,5,6,10,12}`；类别 12 在 world 非空时直接返回 1；类别 11 无分支 | `is_attackable_object`、`0x080baec4` |
| `E107-F05` | 三个 LinkMob helper 各有且仅有一个 zoned `.symtab` 定义，四 ELF 中直接/字面引用为 0 | reference census |
| `E107-F06` | LinkMob repop 与两条 aggro 链均由精确直接调用边连接 | caller census、直接 call sites |
| `E107-F07` | Event 表 11 列/39 B；`.MYD=0 B`，物理与有效行数均为 0；两份 SpawnGroup 导入的 EventID 全 0 | Event VMDK 提取、进口 census |
| `E107-F08` | modern raw type4 为 1,083 = 1,075 mapped + 8 unresolved；其余 64 条属于 non-modern source `120/121/221/321` | `environment.scatter.layoutsByZone`、client map |
| `E107-F09` | 8 条 modern unresolved 是 Zone 199 / source 100 recordIndex `7..14`、ids `107..100` 的连续块，flags 全 0 | unresolved rows |
| `E107-F10` | Object/SpawnGroup join 共 3 条失败边、2 行：`520002/5200809` 缺 SpawnGroup，`9900000/990000` 缺 Object 与 SpawnGroup | Object/SpawnGroup 查表 |
| `E107-F11` | 内嵌 sorter 顺序为 Z sort/group -> Y sort/group -> X sort/group -> 最终 comparator；commit replay 为逆序 | vtables、sort/group/comparator anchors |
| `E107-F12` | handoff `0x005cb3c0` 是引用/指针与虚调用交接，span 内无直接 D3D draw/state 调用 | direct calls 与 `+0x7c/+0x78/+0x80` 槽 |

## 7. 纠偏清单（6 项）

| 序号 | 纠偏内容 |
| --- | --- |
| 1 | `state170=0x200` 只有一个静态写者 `0x080f9feb`；`state170=0x100` 有两个写者 `0x0806216a`、`0x080fa00f`。 |
| 2 | sorter 构造函数从 `0x005ccac0` 开始；`0x005ccac6` 不是函数入口。 |
| 3 | `0x005cb3c0` 是 reference/virtual handoff，不是 draw call，也不是 D3D state setter。 |
| 4 | 排序不是单轴 sort：精确顺序为 Z sort/group -> Y sort/group -> X sort/group -> final comparator；`sorter_next` 从数组尾部向头部 replay。 |
| 5 | `0x0067ca28` 是 `1e-6f`（`0x358637bd`），不是 `1e-7f`；`0x0067cb3c` 是 `1e-10f` 且在 `0x005a7be0` 内无引用。 |
| 6 | modern raw type4 是 `1,083 = 1,075 mapped + 8 unresolved`；另有 64 条落在 modern source 区外；join 失败是 3 条边、2 行。 |

## 8. 残余项（8 项）

| ID | 等级 | 残余边界 | 闭合条件 |
| --- | --- | --- | --- |
| `E107-R01` | C | 静态写者与 `0x8002` 绑定齐全，但导致运行态进入 `DoUpChangeTarget` 的 actor/request 路径未由四镜像证明 | 隔离环境抓取真实客户端门请求与服务端选择分支 |
| `E107-R02` | C | `Event.MYD=0` 且 SpawnGroup EventID 全 0，没有 live Event cause/effect 数据 | 提供带有效 Event 行的隔离数据或可复现事务/脚本 |
| `E107-R03` | C | 三个 helper 在四镜像无直接/字面引用，不能排除运行时计算的间接调用 | 运行态调用栈、间接指针写者或动态 trace |
| `E107-R04` | C | 8 条 modern type4 ids `100..107`、64 条 non-modern type4 与 3 条 join 边仍未解析 | 补齐模型/对象/生成组来源或明确排除规则并回归 |
| `E107-R05` | C | 透明 leaf 是否进入 occlusion set、sorter `+0x34` 运行态值与写者未闭合 | 追踪 collect 上游、`+0x34` setter 与交接后的消费者 |
| `E107-R06` | C | 已检查的 accumulator/handoff span 没有给出 `ZEnable/ZWrite/ZFunc/Blend/AlphaTest` 或真实 GPU 提交顺序 | 继续追踪最终 render-state 设置与 draw submission |
| `E107-R07` | C | 全局 `0x00814384` 注册对象与 sorter `+0x04` camera 的运行态绑定、遍历时机未闭合；base ctor 向 sorter `+0x04` 传 0 | 定位场景注册、camera 绑定与每帧调用者，采集运行值 |
| `E107-R08` | D | 未启动客户端/服务端、未抓包、未接 DB，Web 产品尚未消费 E107 产物 | 帧捕获、桥/室内透明像素对照及 Web contract 接入 |

## 9. 目标验收（8 项）

| ID | 验收目标 | 本轮状态 | 证据 |
| --- | --- | --- | --- |
| `E107-TA01` | 在四个部署 ELF 上闭合 door `0x200/0x100` 静态写者链 | `passed` | `state170Census`、`doorContract` |
| `E107-TA02` | 证明 LinkMob 四 ELF 调用者覆盖范围 | `passed-static` | helper census、caller census |
| `E107-TA03` | 重提 Event 表并与 SpawnGroup EventID 交叉核对 | `passed` | `eventTable`、SpawnGroup census |
| `E107-TA04` | 重算 modern/non-modern type4 与 specials 边界 | `passed` | `eventObjectCameraContract.type4Scatter` |
| `E107-TA05` | 解析全部 8 条 modern unresolved 与 3 条失败 join | `open` | `E107-R04` |
| `E107-TA06` | 闭合 `NiAlphaAccumulator` collect/sort/replay 静态链 | `passed-static` | 20 个相机 span 与 behavior anchors |
| `E107-TA07` | 确定透明 occlusion 成员关系与最终 D3D 状态 | `open` | `E107-R05`、`R06`、`R07` |
| `E107-TA08` | 取得 live client/server capture 并被 Web 消费 | `open` | `E107-R08` |

## 10. 实现要求（12 项）

这些要求面向后续正向实现与断层对齐，不代表部署镜像已经具备所有运行态能力。

| ID | 领域 | 实现要求 | 来源 |
| --- | --- | --- | --- |
| `E107-REQ-01` | Door 状态机 | 实现 category 11 的 `0x100/0x200` 状态、时间戳语义与严格 `>9s` 回落；不得新增第二个 `0x200` 写入口 | F01/F02 |
| `E107-REQ-02` | Door 在线入口 | 在宣称端到端门复刻前，采集客户端 `0x8002` 请求和服务端进入 `DoUpChangeTarget` 的 actor 路径 | R01 |
| `E107-REQ-03` | Door 可攻击性 | 保持 category 11 在 `is_attackable_object` 之外；使用 `{1,5,6,10,12}` 与类别 12 world 短路 | F04 |
| `E107-REQ-04` | LinkMob 调用图 | 把已证实的 heartbeat/repop 与 idlenpc/aggro 链作为静态实现约束，同时不冒称三个未绑定 helper 的直接调用者已确定 | F05/F06/R03 |
| `E107-REQ-05` | Event 数据 | 对给定镜像按空 Event 定义处理，不合成不存在的 live Event 行 | F07/R02 |
| `E107-REQ-06` | Modern type4 | 使用逐区 `scatter.layoutsByZone` 的 `records/unresolvedRecords`，保持恰好 `1,075 mapped + 8 unresolved` | F08/F09 |
| `E107-REQ-07` | Non-modern type4 | 把 64 条 source `120/121/221/321` 记录保持为 modern 区外数据，不并入可玩 modern Zone | F08 |
| `E107-REQ-08` | specials 文本 | 保留第四 token 异常：22 个 `lang`、id 49 的 `lnag`、77 个缺失；不得静默规范化 | type4Scatter.specialsTable |
| `E107-REQ-09` | Join 诊断 | 把 `520002/5200809` 与 `9900000/990000` 作为显式缺失边诊断输出，不静默丢弃 | F10 |
| `E107-REQ-10` | 透明排序 | camera transparent order 按 Z sort/group -> Y sort/group -> X sort/group -> 最终 radius/camera comparator 实现，并逆序 replay | F11 |
| `E107-REQ-11` | 深度边界 | 不从 handoff 推断 D3D Z/Blend 状态；修改 Web depth/blend 前先 profiling 最终 render-state 提交 | F12/R05/R06 |
| `E107-REQ-12` | 运行态验证 | 获取桥/室内透明帧捕获，并在宣称 1:1 渲染前绑定 `sorter+0x04` camera 与 `sorter+0x34` | R07/R08 |

## 11. 状态建议与交接

| 路线 | 当前 | 建议 | 理由 |
| --- | --- | --- | --- |
| `RR-07-U09` | `C-lead` | 维持 `C-lead` | door 写者/状态与相机排序链有新静态闭合，但运行态 actor 路径、occlusion 成员、D3D 状态和动态轨迹仍开放 |
| `RR-07-U06` | `B-partial` | 维持 `B-partial` | E88 join 计数已独立重算且 non-modern 边界精确，但未解析行/join 与运行态对象生命周期仍开放 |
| `RR-07-U03` | `B-partial` | 维持 `B-partial` | Event/specials/type4 数据异常已确定性固定，但尚未观察 live Event/type4 执行或 Web 消费 |

关联路线 `RR-06` 的 `NiAlphaAccumulator` 静态链推进到 sort/replay/comparator，但最终深度状态、occlusion membership 与帧捕获仍属未闭合项；本轮不修改共享路线分数。

本轮只新增：

- `gayax-web/scripts/verify-e107-door-linkmob-event.mjs`
- `gayax-web/output/reverse-e107-door-linkmob-event/` 下 5 份 JSON
- 本报告

未修改 Web 产品代码、共享索引/CSV、原始资源、Git 或 GitHub；未启动服务、客户端或数据库，未抓包，未使用 SSH。下一次独立验证应优先处理 `E107-R01/R05/R06/R07`（运行态入口、occlusion 与最终 D3D 状态），并单独补齐 `E107-R02/R04` 的 Event/type4/join 数据缺口；在这些动态证据闭合前不得把 `RR-07-U09` 写成 `A-closed` 或宣称透明渲染 1:1。
