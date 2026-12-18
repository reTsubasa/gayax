---
title: RR-06-U08/U09 E110 接收环队列、重连与 tinfo 静态合同逆向
date: 2026-12-18
status: partial
issue: 57
evidence: E110
routes:
  - RR-06-U08
  - RR-06-U09
related:
  - RR-16
tags:
  - gayax
  - rr-06
  - rr-06-u08
  - rr-06-u09
  - rr-16
  - e110
  - issue-57
  - socket-ring
  - event-queue
  - reconnect
  - tinfo
  - handler-contract
---

# 2026-12-18-60：RR-06-U08/U09-E110 接收环队列、重连与 tinfo 静态合同逆向

> [!summary]
> 本轮以只读静态取证闭合 `CClientSocket` 接收边界与原始环形队列、`0x418840` 原始派发循环、`0x43fe00` 原始 handler 负例与 `0x2f00` 事件链、双 500 槽低/高事件队列、`0x0004`/`0x8005`/`0x005f` 重连与状态副作用、`0x49e160` 常真桩，以及 `zoned` 单 zone 与 `tinfo` 生命周期/failure/free 合同。覆盖 **7 条证据台账（E110-L01..L07）与合同内 9 条展开发现（E110-F01..F09）**、7 条残余、8 条实现要求；确定性 verifier 的 **718/718** 项断言通过且 ID 全部唯一。5 份 JSON 连续两次 `--write` 与无参数回读逐字节一致。对应 **GitHub Issue #57**，主路线 `RR-06-U08`、`RR-06-U09`，关联 `RR-16`；两条主路线仍只建议维持 `B-partial`，不升级 `A-closed`。

> [!warning] 证据边界
> 本轮只读取 canonical `gayax.bin`、canonical `zoned`，仅写入 E110 专属 ignored 输出与本报告；**未启动原客户端/服务端、未连接数据库或网络、未抓包、未做动态故障注入、未使用 SSH、未修改产品运行时代码、原始资源、共享索引/CSV、Git 或 GitHub**。脚本中的 `model*` 和 fixture 是依据静态指令建立的最小确定性解释模型，不是原版进程执行结果。全部结论保持 `staticOnly=true`、`syntheticOnly=true`、`runtimeClaim=false`。

## 1. 范围、输入与产物

- 日期：`2026-12-18`
- 轮次：`60`
- 证据编号：`E110`
- GitHub Issue：`#57`
- 主路线：`RR-06-U08`、`RR-06-U09`
- 关联路线：`RR-16`
- 纳入：
  - `CClientSocket` vtable、`0x49daa0` 收包、`0x49e250` 入队、`0x49e2d0` pop、`0x49e310` clear；
  - `0x418840` 原始队列消费循环、`0x43fe00` switch case 集与 `0x38/0x39` 响应；
  - `0x2f00` 事件链 `0x47c410 -> 0x480c60 -> 0x45c380 -> 0x444c30/0x46de70`；
  - 双低/高事件队列布局、delay 路由、高队列 `due <= now+0x14` 轮询窗口与 app/event vtable 分配拓扑；
  - `0x0004` 失败门与成功副作用、`0x8005` 位置帧、`0x005f` 重连流程、`0x49e160` 常真桩；
  - `zoned` 单 zone 调用图、`read_zone_tinfo`/`free_tinfo` 状态迁移、`has_tinfo` 立即数引用 census。
- 排除：
  - 在线收包/发包、真实队列饱和、并发锁竞争、tick 回绕与连接回调执行；
  - `0x0004` UI cleanup callee 的完整业务身份；
  - `zoned` 失败重载的运行时崩溃/泄漏/旧数据后果；
  - Web/新游戏运行时接线与玩法验收。

### 1.1 输入与结构锚点

每次执行都会校验路径、字节数与 SHA-256；依赖只读使用。

| 输入 ID | 逻辑路径 | 字节 | SHA-256 |
| --- | --- | ---: | --- |
| `client_bin` | `client/Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin` | 4,337,664 | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` |
| `zoned` | `server/home/game/newworld/zoned/zoned` | 3,380,823 | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` |

- 客户端：PE32/i386，ImageBase `0x00400000`；`.text` 虚拟地址 `0x1000`、原始偏移 `0x1000`、虚拟大小 `2,541,922 B`；共 5 个节区。
- 服务端：ELF32、little-endian、`EM_386`；`.text` 地址 `0x0804a250`、文件偏移 `0x00002250`、大小 `1,004,384 B`；`.data` 与 `.bss` 对象均纳入符号解析。

### 1.2 产物、双写与回读

| 产物 | 字节 | 行数 | SHA-256 |
| --- | ---: | ---: | --- |
| `gayax-web/scripts/verify-zone-reconnect-ring-contract.mjs` | 125,426 | 2,971 | `91e334758374fc2e682971c32859614e5dd1e141ec210297a48e2d8970428a54` |
| `gayax-web/output/reverse-e110-zone-reconnect/schema.json` | 4,070 | 210 | `59a21501512fbd69751793918db4d4e09e84225a416585dc0b21fc7e976fd03e` |
| `gayax-web/output/reverse-e110-zone-reconnect/ring-contract.json` | 45,933 | 1,674 | `99c7ed6a3d05e09cf388d4d8ff678f1206014eb8354c4c485e7e042b1aae5dcd` |
| `gayax-web/output/reverse-e110-zone-reconnect/handler-effects-contract.json` | 27,431 | 981 | `bea4fee1f7589829e94f0c2e66ae7e80bb51a8e32d507623eb67ebfee91e63f8` |
| `gayax-web/output/reverse-e110-zone-reconnect/tinfo-contract.json` | 23,660 | 793 | `3bd0e5bdf97ffbe643d7e430ba226c1ce87e07c4eb338e84e3827b4fa22cc174` |
| `gayax-web/output/reverse-e110-zone-reconnect/manifest.json` | 142,171 | 4,577 | `7939f766ad35cdd3799ec82af594f1f466f76bcb4e9eeae7b3b3af8116b226ee` |

复跑命令：

```powershell
node --check gayax-web/scripts/verify-zone-reconnect-ring-contract.mjs
node gayax-web/scripts/verify-zone-reconnect-ring-contract.mjs --write
node gayax-web/scripts/verify-zone-reconnect-ring-contract.mjs --write
node gayax-web/scripts/verify-zone-reconnect-ring-contract.mjs
```

- 断言：**718/718** 通过，`failed=0`，`uniqueIds=718`。
- 分类断言：`elf=38`、`event=99`、`handler=140`、`input=6`、`pe=127`、`ring=74`、`schema=4`、`tinfo=230`。
- 连续两次 `--write`：脚本与 5 份 JSON 的字节数、行数、SHA-256 完全一致。
- 无参数只读回读：`mode=readback`、`checked=5 / matched=5 / mismatches=[] / unexpectedEntries=[]`，退出码 `0`；输出目录恰好 5 个普通文件。
- `manifest.json` 记录脚本与 4 份计算型 JSON 的身份并排除自身，同时内嵌证据台账、全部断言和兼容性回读合同。

### 1.3 函数、区间与调用边 census

- 客户端完整/主体区间 **7** 个：收包、入队、pop、clear、flush、窗口/队列循环、事件 poll helper；另有 **8** 个事件与 handler 观察前缀、**3** 个 handler 入口前缀和 **6** 个 8B 发送构造器。
- 客户端直接调用边 census **9** 组：`0x49e2d0` 3、`0x49e250` 2、`0x49e310` 6、`0x49d880` 1、`0x4f4260` 2、`0x474520` 1、`0x43eeb0` 1、`0x4fa150` 413、`0x4fa0f0` 2，共 **431** 个直接 `E8` 调用点。
- handler 直接调用边：`0x44f970` 5、`0x46de70` 1、`0x49e160` 5。
- `zoned` 固定 **11** 个函数 span、**13** 条原始调用边、**5** 个对象全局符号；`has_tinfo` 在 `.text` 中恰有 **12** 个 4 字节立即数引用（1 写、11 读）。

### 1.4 `zoned` 函数与全局对象

| 符号 | 地址 | 字节 / 类别 | 本轮用途 |
| --- | --- | ---: | --- |
| `boot_db` | `0x0804a394` | 363 | `read_zone_data` caller |
| `read_zone_data` | `0x0804a754` | 8,345 | zone 装载与 `read_zone_tinfo` caller |
| `free_zone_data` | `0x0804c7f0` | 1,237 | zone 释放与 `free_tinfo` caller |
| `read_zone_tinfo` | `0x080fa9f4` | 1,048 | `tinfo` 打开/分配/读取/标志写 |
| `free_tinfo` | `0x080fae0c` | 99 | `tinfo` 行与表释放 |
| `read_zone_heightmap` | `0x080fa220` | 888 | `read_zone_data` 子调用 |
| `free_heightmap` | `0x080fa598` | 99 | `free_zone_data` 子调用 |
| `restart_all_spawn` | `0x080ae0d4` | 1,042 | 重载时先 free 后 read |
| `DoUpGameDesign` | `0x080ae634` | 542 | `restart_all_spawn` caller |
| `free_all_objects` | `0x08063594` | 940 | 关闭路径 `free_zone_data` caller |
| `init_game` | `0x0805eb60` | 363 | 启动/关闭链路入口 |

| 全局符号 | 地址 | 节区 | 初值 / 大小 | 语义 |
| --- | --- | --- | --- | --- |
| `has_tinfo` | `0x08168024` | `.data` | 初值 `0`，4B | 完整加载成功后置 1 |
| `tm` | `0x08190914` | `.bss` | 初值 `0`，4B | 当前 tinfo 表指针 |
| `ti_xres` | `0x08190918` | `.bss` | 初值 `0`，4B | tinfo 行宽 |
| `ti_yres` | `0x0819091c` | `.bss` | 初值 `0`，4B | tinfo 行数 |
| `zoneid` | `0x08167370` | `.data` | 初值 `0`，4B | 单 zone 标识 |

## 2. 接收环形队列、原始派发与事件路由

### 2.1 `CClientSocket` 收包与 ring 语义

- vtable `0x0066f438`：slot0 `0x49d2d0`、slot1 `0x49d7e0`、slot2 `0x49daa0`（接收）、slot3 `0x49e1a0`。
- `0x49daa0` 在内部地址 `0x49dca3` 执行 `CMP word ptr [ESI], 0xB38C`；框架魔数统一为 `0xB38C`，纠偏 E97-R07 的“区间内无 0xB38C 立即数”表述：检查点在函数内部而非函数入口。
- 收包成功后经 `0x49dd76 -> 0x49e250` 入队。
- 队列对象语义：`head=+0x04`、`count=+0x08`、`tail=+0x0c`、节点 `next=+0x08`。引擎从 `engine+0x37b0` 取 owner，owner 的 head 位于 `+0x08`，ring 基址为 `owner+0x04`。
- `0x49e2d0`（51B 指令体）pop 一项：读 `object+0x04`，空则返回 false；写 `head=node+0x08`，释放 `node+0x00` 指向的数据及节点，`count--`，返回 true；**完全不写 tail**，最后一个节点弹出后 tail 保留旧值。
- `0x49e310`（58B 指令体）clear：遍历并释放所有节点及 payload，依次清零 `tail` 与 `head`，**不写 count**。
- 对 E97 的 48B clear anchor 纠偏：该前缀为 `0x49e310..0x49e33f`（end-exclusive `0x49e340`），已含 `0x49e338..0x49e33e` 的完整 tail 清零，并在 `0x49e33f` 仅截到 head 清零的 `0xc7` opcode 字节；它截断 7B head 清零指令，漏掉后续 `mov al,1`、`pop ebx` 与 `ret`。E110 完整覆盖 `0x49e310..0x49e349`（end-exclusive `0x49e34a`）。

### 2.2 派发循环、原始 handler 与 `0x2f00` 事件链

- `0x418840` 从 `engine+0x37b0` 取 owner，读 `owner+0x08` head，调用 app vtable `+0x28`（`0x43fe00`），再以 `ECX=owner+0x04` 调用 `0x49e2d0`，最后调用 app vtable `+0x34`。
- `0x49e2d0` 全部直接 caller 仅 3 处：`0x418901`（窗口/原始队列循环）、`0x455354`（WinMain 消息循环）、`0x49d923`（出站 flush）；后两者不能作为原始入站事件生产者。
- 反编译的 `0x43fe00` switch case 集为 `0x0036/0037/0038/0039/003a/003b/00fa/0118/0173/0176/a015/a017`；**不含** `0x2f00`、`0x0004`、`0x005f`。
- `0x43fe00` 仅对 `0x38/0x39` 构造共享头响应：`magic=0xB38C`、`declaredLength=0x50`、总长 `0x54`、`opcode=0x8065`；字节锚点在 `0x4400d7/de/e5` 与 `0x440170/77/7e`。
- `0x2f00` 事件链静态收敛为 `0x47c410 -> 0x480c60 -> 0x45c380 -> 0x444c30 / 0x46de70`，调用锚点为 `0x47d506`、`0x482cda`、`0x45c4aa`、`0x45d06f`；**raw -> 0x43fe00 -> 0x2f00 不成立**。

### 2.3 双事件队列与高优先级轮询窗口

- event manager 构造器 `0x4f4260`：record `28 B`；低队列/高队列各 `500` 槽（各 `14,000 B`），高队列 due 字段位于 `record+0x14`。
- 低队列偏移：buffer `+0x04`、head `+0x08`、tail `+0x0c`、capacity `+0x10`。
- 高队列偏移：buffer `+0x14`、capacity `+0x18`、head `+0x1c`、tail `+0x20`。
- 临界区起于 `+0x24`（24B），序号位于 `+0x3c`。
- `0x4fa150`（413 个直接 caller）按 delay/param4 分流：`0` 走低队列 `0x4f43d0/0x4f4520`；非零走 `GetTickCount()+delay` 并调 `0x4f45b0/0x4f4f00` 入高队列。
- `0x4fa0f0` 先探测高队列 `0x4f45f0`，仅当 `due <= now+0x14`（含边界 20ms）才经 `0x4f4dc0` 弹出；否则探测低队列 `0x4f4410` 并经 `0x4f4450` 弹出。

### 2.4 App vtable 分配拓扑与未闭合驱动边

- 主 vtable `0x66ecf4` 的 `+0x28` 指向 `0x43fe00`；次表 `0x66ecec` 的 `+0x04` 指向 `0x43fa90`，后者在 `0x43fc7a` 调 `0x43eeb0`。
- `0x43eff3` 分支经 `0x595970` 分配 `0x64 B`，并在 `0x43f011`（opcode `E8`，rel32 `0x0003550a`）调用 `0x474520`；`0x43f013` 是 rel32 位移字节而不是 call opcode。
- `0x474520` 安装 event vtable `0x66f14c`：`+0x38=0x47b220`、`+0x3c=0x47b200`，两者均调用 `0x47c410`。
- 从 raw ring/`0x418840`/`0x43fe00` 到 `0x4fa150` 或 tick 方法的**直接静态驱动边尚未证明**，因此不把对象分配拓扑当成运行态 producer 边。

## 3. `0x0004`、`0x8005` 与 `0x005f` handler 合同

### 3.1 `0x0004` 失败门与成功副作用

- `0x444c30` **仅当** `wire+0x30 == 0x0d` 时写 `this+0x08=4` 并提前返回（锚点 `0x444c41`）；函数体没有任何 `state=5` 写入，纠偏 E97 的成功 state=5 归属。
- 非 `0x0d` 成功路径在 app/event manager 指针存在时按观察顺序执行：
  1. 入低队列事件 `0x82`（`arg1=0, delay=0`，`0x444c71`）；
  2. 调 UI/对象 cleanup 回调；清 `this+0x34`、`this+0x938`；
  3. 清三个 world 数组：指针 `p+0x3a8` 指向的 `0x2f70` dwords、内联 `p+0x3b0` 的 `0xb42` dwords、内联 `p+0x30b8` 的 `0xb58` dwords；
  4. 写 `zoneId=wire+0x08`、`spawnId=wire+0x0a`，置 `p+0xa37a=1`、`p+0x04=0`、`p+0xa370=0`；
  5. 按 `wire+0x34` 秒构造时间；`wire+0x38/+0x3c/+0x40` 三个 float 坐标乘以 `20.0`；
  6. 置 `spawn+0x5a0 |= 1`、`session+0x14 |= 1`，调 `0x57a0e0(zoneId)`，清 `this+0x30a`；
  7. 入低队列事件 `0x1100`（`arg1=1, delay=0`，`0x444fec`），置 `p+0xa600=1`；
  8. 依序调用 6 个发送构造器：`0x4511e0(0x8350)`、`0x4518e0(0x8351)`、`0x44fab0(0x8374)`、`0x452f30(0x8377)`、`0x451d50(0x837b)`、`0x453430(0x8381)`；每个 81B，构造 8B wire（`declaredLength=4`）并走 `CClientSocket vtable+4`。

### 3.2 `0x8005` 位置同步帧

- `0x44f970` 发送 `0x24 B`：`magic=0xB38C`、`declaredLength=0x20`、`opcode=0x8005`；发送长度压在 `0x44fa6c`。
- slot 步长 `0x5d0`；三处 float `fmul` 均引用 `0x66f124 = 0.05`，对应位置 `×0.05` 缩放。
- 发送后写 `slot*0x5d0 + base` 与 `this+0xf0`；共有 5 个直接 caller，其中重连路径调用点为 `0x46df10`。

### 3.3 `0x005f` 重连流程与 `0x49e160`

- `0x46de70` 仅在 `(slotState+0xf4 & 0x4f) != 0` 或 `abs(spawn+0x18c) > 0.001` 时选当前 slot，否则从 `[0x9c56/2]` 选 fallback slot。
- 当 `selectedSpawn+0x1a8 == 1` 时：清 `this+0x39c`、`spawn+0xf4`，置 `spawn+0x5a0 |= 1`，调用 `0x44f970`。
- wire `+0x0a` 复制 32B host，`+0x2a` 读 u16 port；`0x49da90` 为真时调用 `0x49da00`。
- 连接调用 `0x49d4f0`（`0x46df87`）：`ECX=engine+0x37b0`，栈参依次为 `(engine+0x37ac, host32, port, 0x468, 0)`；仅连接成功后调用 `0x49e160`（`0x46df9e`）。
- `0x49e160` 是 8B 常真桩 `b8 01 00 00 00 c2 04 00`（`mov eax,1; ret 4`），共有 5 个直接 caller；它不是握手状态机。

## 4. `zoned` 单 zone 与 `tinfo` 生命周期

### 4.1 单 zone 调用图

- `read_zone_data` 直接 caller 仅 `boot_db@0x0804a4f0` 与 `restart_all_spawn@0x080ae3f8`；`free_zone_data` 仅 `free_all_objects@0x08063909` 与 `restart_all_spawn@0x080ae3e8`。
- 启动：`init_game -> boot_db -> read_zone_data`，装载顺序 `read_zone_bounds -> read_zoning_points -> read_zone_heightmap -> read_zone_tinfo`。
- 关闭：`init_game-shutdown -> free_all_objects -> free_zone_data`，释放顺序 `free_heightmap -> free_tinfo`。
- 设计重载：`DoUpGameDesign -> restart_all_spawn -> free_zone_data -> read_zone_data`。
- 在已扫描的直接调用边中未发现运行态 zone 切换边；`zoned` 静态上保持单 zone 加载/重载模型，动态跨 zone 仍须独立观测。

### 4.2 `read_zone_tinfo` 状态迁移

- 先 `fopen`，成功后才写 `ti_xres/ti_yres`；`fopen` 失败不修改尺寸、`tm` 或 `has_tinfo`。
- `outer-calloc` 失败时会先把 `tm` 赋为 `NULL`；`row-calloc`/`fread-short` 失败会留下部分或新分配行。
- 所有 post-open 失败都在 `fclose` 前返回，文件保持打开且没有 allocation unwind。
- 完整成功后才在 `0x080fade3`（指令起于 `0x080fade1`，字节 `c7052480160801000000`）置 `has_tinfo=1` 并关闭文件。
- 行按 `ti_yres-1 -> 0` 倒序读入；文件行到内存行为 `memoryRow = ti_yres - 1 - fileRow`；单格 1B 文件数据展开为 4B 内存单元（`u16=10000`, `u8=0`, `u8=raw`）。

### 4.3 `free_tinfo` 与静态危险序列

- `has_tinfo==0` 时直接跳过；因此首次 row/fread 失败留下的部分分配和打开文件不会被释放。
- `has_tinfo!=0` 时按 `ti_yres` 释放 rows 与 `tm` 指针，**不清** `has_tinfo`、`tm`、`ti_xres`、`ti_yres`。
- 危险状态：
  1. 成功加载后 free：`tm` 成悬挂指针但 `has_tinfo` 仍为 1；若重载 `fopen` 失败，再次 free 会对已释放指针重入释放循环。
  2. free 后重载在 `outer-calloc` 失败：尺寸已更新、`tm=NULL`、`has_tinfo=1`；随后 free 循环会对 NULL 解引用。
  3. 首次加载 row/fread 失败：`has_tinfo=0`、部分 rows 已分配且文件未关；后续 free 直接跳过并泄漏。
  4. 连续两次 free 会因标志和指针未清而触发 UAF/双重释放风险。

### 4.4 `has_tinfo` 立即数 census

- `.text` 中恰有 12 处 `0x08168024` 立即数引用：1 写 `0x080fade3`、11 读。
- 11 个读角色位于：`get_path_on_rail`、`free_tinfo`、`backup_tinfo_index`、`relocate_spawn_on_tinfo`、`add_spawn_to_tinfo`、`delete_spawn_from_tinfo`、`is_spawn_in_water`、`is_point_in_water`、`is_forbid`、`is_forbid_position`、`get_tinfo_position`。
- `.text` 无直接立即数零写；该结论只覆盖直接 4 字节绝对地址引用，不排除计算/间接写。

## 5. 确定性模型与代表性夹具

`evidence.json` 与三份 contract 中的模型均为依据静态指令的确定性解释，不是原版执行结果。

| 模型 | 代表夹具 | 结果 |
| --- | --- | --- |
| raw ring | 空 pop；两项 FIFO；clear 后 pop | 空返回 false；两项依次弹出后 count=0；tail 保留末节点；clear 保留 count=2 |
| raw dispatch | `0x0038` / `0x2f00` | `0x0038` 响应 84B、`0x8065`；`0x2f00` 在 `0x43fe00` 未命中 |
| event routing | `0x82`、`0x1100`、delay 事件、20ms 边界 | 无延迟入低队列；有延迟入高队列；`due=now+20` 含边界可弹；高队列过早时回落低队列 |
| handler `0x0004` | 非失败结果 vs result `0x0d` | 成功路径写状态；`0x0d` 置 `this+8=4` 早退；均无 handler state=5 |
| handler `0x005f` | 当前 slot / fallback slot / connect 失败 | 活跃 spawn 调 `0x44f970`；失败路径不调 `0x49e160` |
| tinfo 首次缺失/失败 | fopen / row / short-read | fopen 不动状态；post-open 失败不改 flag；row 失败保留部分行与打开文件 |
| tinfo 加载/free/重载 | 成功、free、失败重载、二次 free | 行倒序、释放后悬挂/置 NULL/部分分配/二次 free hazard 均可复现 |

## 6. 关键发现总表

| ID | 等级 | 发现 |
| --- | --- | --- |
| `E110-F01` | A/B | 收包检查 `0xB38C`；pop 不改 tail；clear 只清 head/tail、不清 count。 |
| `E110-F02` | A/B | `0x49e2d0` 仅有 3 个直接 caller；outbound flush 与 WinMain 不构成入站事件生产者。 |
| `E110-F03` | B | `0x43fe00` case 集不含 `0x2f00/0004/005f`；`0x2f00` 链经事件分派到 `0x444c30/0x46de70`。 |
| `E110-F04` | B | 双 500×28B 队列、延时分流、`due<=now+20` 高优先轮询及低队列回落已锚定。 |
| `E110-F05` | B | 次 vtable 分支分配事件对象并安装 event vtable；raw 到 event 驱动边仍未闭合。 |
| `E110-F06` | A/B | `0x0004` 仅 `0x0d` 写 state=4；成功路径清 3 个数组、缩放坐标、发两事件与 6 个发送构造器，无 state=5 写。 |
| `E110-F07` | A/B | `0x8005` 为 `0x24 B` 位置帧；`0x005f` 总结构建 32B host+port 重连并调用 `0x49d4f0`；`0x49e160` 是常真桩。 |
| `E110-F08` | A/B | `zoned` 静态单 zone；`tinfo` post-open 失败无清理，`free_tinfo` 保留全局并存在悬挂/NULL/泄漏/UAF 分支。 |
| `E110-F09` | A | `has_tinfo` 恰有 12 个立即数引用：1 写、11 读；无直接立即数零写。 |

## 7. 残余边界

| ID | 等级 | 残余 | 下一步 |
| --- | --- | --- | --- |
| `E110-R01` | B/C | raw ring / `0x418840` / `0x43fe00` 到 `0x4fa150` 或事件 tick 的直接静态驱动边未闭合 | 追 post-dispatch 虚调用链并抓 ring-to-event 顺序 |
| `E110-R02` | B/C | `0x444c30` 无 state=5 写，成功后的 state=5 归属未证 | 在 `0x45c380` 外围 wrapper/session 对象做隔离状态探针 |
| `E110-R03` | B | `0x444c30` UI/对象 cleanup callee 的业务身份与后置条件未逐项枚举 | 映射每个 cleanup callee 并采样前后 UI 状态 |
| `E110-R04` | B/C | `0x46de70` 连接结果、回调状态及 `0x49e160` 在 5 caller 中的谓词语义未经运行态验证 | 用受控端点观测连接成功/失败与 socket 生命周期 |
| `E110-R05` | C/D | `tinfo` 静态 failure/free 分支已证，但实际崩溃、旧数据读取或调用顺序规避未观测 | 对 fopen/outer/row/short-read 做一次性 zone 进程故障注入 |
| `E110-R06` | B/C | 立即数 census 不能排除 `has_tinfo`/`tm` 的计算或间接写，也不能证明跨区请求路径 | 写点插桩并 binary-search zone 切换路径 |
| `E110-R07` | C/D | 未执行真实客户端/服务端回放、抓包、DB 事务、Web 消费或玩法验收 | 将合同接入 replay harness 后再做产品门控 |

## 8. 实现要求

| ID | 实现要求 | 验证方式 |
| --- | --- | --- |
| `E110-IR01` | 收包边界统一使用 `0xB38C`；不得从 E97-R07 推导第二魔数。 | 非 `0xB38C` 在入队前拒绝；锚点匹配 `0x49dca3`。 |
| `E110-IR02` | 兼容模式复刻 pop 不写 tail、clear 清 head/tail；同时为产品队列显式定义 count 记账，不盲目依赖 stale count。 | 覆盖空 pop、FIFO、末项 tail 保留、clear 后 pop 与显式 count。 |
| `E110-IR03` | 原始 handler 与 `0x2f00` 事件路由分离；未列 opcode fail-closed。 | `0x0038` 产出 `0x54 B`；`0x2f00` 在 `0x43fe00` 保持未处理。 |
| `E110-IR04` | 双队列采用 `500×28 B`，due 在 `+0x14`；delay=0 入低、delay>0 入高；高队列按 `due <= now+20` 含边界优先轮询。 | 时钟夹具覆盖 `0x82/0x1100`、高队列未到期回落、20ms 边界与弹空后低队列回退。 |
| `E110-IR05` | `0x0004` 按观察顺序实现 wire 偏移、三数组清零、`20.0` 坐标还原、时间转换、受保护事件、flags 和 6 个 8B builder；不添加 handler state=5 写。 | wire fixture 检查失败/成功分支、数组计数、builder 顺序与 state 写点。 |
| `E110-IR06` | `0x005f` 实现 32B host+u16 port、活跃 spawn 位置同步与 `0x49d4f0` 的 `(engine+0x37ac,host,port,0x468,0)` 调用；`0x49e160` 仅作常真完成标志。 | 成功/失败夹具仅在 `0x49e160` 调用与 connected 状态上不同。 |
| `E110-IR07` | 新实现中在 open 成功后计算尺寸；任一失败都要 unwind、关文件、清 pending 状态；free 要清 `has_tinfo/tm/xres/yres`，同时记录旧实现的悬挂/NULL/泄漏/二次 free 风险。 | Loader 测试覆盖初始缺失、四类失败、加载、free、失败重载、成功重载、行倒序与 hazard。 |
| `E110-IR08` | 在 R01/R04/R05/R06 获得隔离运行态观测前，不将 E110 提升为运行态闭合。 | 保持 `B-partial`，显式携带残余与 `runtimeClaim=false`。 |

## 9. 状态建议（仅提案，未修改共享索引）

| 目标 | 当前 | 建议 | 理由 |
| --- | --- | --- | --- |
| `RR-06-U08` | `B-partial` | `B-partial` | 接收环队列、事件布局、重连帧与 handler 副作用静态合同加强；driver 边与运行态回调仍缺。 |
| `RR-06-U09` | `B-partial` | `B-partial` | 单 zone 调用图、`tinfo` failure/free 分支和 hazard 已静态闭合；真实崩溃/泄漏与跨区仍缺。 |
| `E97-R07` | `open-static` | `resolved-static-corrected` | `0xB38C` 校验锚点确认为 `0x49dca3`；残余仅为 raw-to-event producer gap。 |
| `E97-F09` | `success-state-5-attributed` | `success-state-5-owner-open` | `0x444c30` 只写 state=4，成功 state=5 的归属需回到外围状态机。 |
| `E103-R03` | `open-runtime` | `narrowed-to-runtime-failure-consequence` | `tinfo` 四类失败状态与缺失清理已静态闭合，剩余为运行态后果与间接写。 |

`RR-06-U08`、`RR-06-U09` 均无真实回放、抓包或产品验收证据，**不提议升级 `A-closed`**。

## 10. 只读边界与交接

- `staticOnly=true`、`syntheticOnly=true`、`runtimeClaim=false`、`networkUsed=false`、`databaseConnected=false`。
- 未修改产品运行时代码、原始资源、共享索引/CSV、Git 或 GitHub；未触碰其他 worker 的未跟踪文件。
- 下一轮优先项：`E110-R01`（raw-to-event 驱动边）、`E110-R02`（成功 state=5 归属）、`E110-R04`（连接回调运行态）、`E110-R05`（tinfo 故障后果）与 `E110-R06`（间接写/跨 zone）。
- 产物互证入口：`gayax-web/output/reverse-e110-zone-reconnect/manifest.json`；完整断言、地址、字节锚点与模型夹具见同目录 JSON。
