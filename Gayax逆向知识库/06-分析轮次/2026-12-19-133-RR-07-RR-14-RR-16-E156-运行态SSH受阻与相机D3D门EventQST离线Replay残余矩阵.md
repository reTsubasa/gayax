# RR-07/RR-14/RR-16-E156：运行态 SSH 受阻、39 条残余门禁矩阵与相机/D3D、door/Event、QST 离线 Replay

- 证据编号：`E156`；轮次：`133`；Issue：`#137`；路线：`RR-07 + RR-14 + RR-16`
- 日期：`2026-12-19`；状态：`blocked-runtime-offline-replay-closed`
- 元数据：`staticOnly=true`、`syntheticOnly=true`、`runtimeClaim=false`
- 覆盖范围：新增 E156 验证器、专项测试、`gayax-web/output/reverse-e156-runtime-evidence-boundary/` 6 份 exact-set JSON 与本报告；未修改 E149/上游产物、产品源码、共享台账、路线图、版本、Git 或 GitHub。
- 断言：`225/225`（`failed=0`、`uniqueIds=225`）；`checked=6 / matched=6`，19 项结构回读检查通过。
- 运行态边界：批准的单次无密码只读 SSH 探活在传输层超时；远端命令未执行。未启动客户端、服务端、MySQL、VMware GUI 或 GPU 捕获，未执行编译器/qsttool，未写数据库，未进行运行态回放。

> [!summary]
> E156 对 E149 冻结的 39 条 E112/E114 运行态残余建立了逐项门禁、依赖、阻塞码与可执行性矩阵，并把相机/D3D、door/Event/LinkMob/type4、QST/DB 的静态边界改写为可确定性复跑的离线 replay fixtures。SSH 只读探活得到 `exitCode=255`、`8,482 ms`、`ssh: connect to host 192.168.150.128 port 22: Connection timed out` 的原始诊断，因此全部 8 个运行态门禁保持 `blocked`，39 条残余保持 `runtimeOpen=true / runtimeClosed=false`，`executableNow=0`。离线 replay 只证明纯函数合同的确定性、fail-closed 行为与输入边界，不构成原版运行态观测；其中 QST 仍为 3 个任务、22 个 synthetic ordinal，真实 `QuestStepID=null`、写库 0 行。

## 1. 原版定位、证据等级与只读边界

### 1.1 原版定位

| 对象 | 原版位置 |
|---|---|
| 客户端 | `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin`：`NiAlphaAccumulator`、`NiSortAdjustNode`、sorter、`0x89/0x91/0x93/0x94/0x97`、`0x8002` producer |
| 服务端 | `server/home/game/newworld/zoned/zoned`：door 五函数、category 11、`DoUpChangeTarget`、QST 静态引擎 |
| QST 源 | `/game/newworld/zoned/qst_files/`：3 个 `.qst` + `qsttool_manual.txt` |
| 数据库 | `/lib/mysql/NewWorld/{NewQuest,NewQuestStep,Event}` 与 `/lib/mysql/CharDev/ICharQuest` |
| E156 输入 | E149 8 份输出、E149 验证器/测试/报告、E115 evidence、E112 evidence 与两份合同，共 15 个 SHA-256 pin |

### 1.2 证据等级

| 级别 | E156 内容 | 边界 |
|---|---|---|
| A | 15 个输入字节/SHA-256 pin；SSH 传输退出码、耗时、66 B 诊断文本与 SHA；6 份产物 exact-set | 只能支持传输事实、冻结输入身份与回读稳定性 |
| B-synthetic | 相机模式/收集门/排序回放、door 12 B 帧与状态机、Event 空语料、QST 计划与 schema 合同的纯函数模型 | 与冻结字节一致，但不是原版客户端/服务端执行结果 |
| C/D-open | 39 条 E112/E114 运行态残余、实时 D3D/GPU、真实 actor/switch、独立 Event 语料、QST 编译与隔离 DB 执行 | 全部由 blocked gate 拦截，保持开放 |

### 1.3 只读边界

- 验证器自身不联网、不调用 SSH、不启动 VM/GUI/服务、不执行客户端/服务端、不连接数据库、不执行编译、不写产品源码或共享索引。
- `runtime-preflight.json` 中记录的 SSH 观察来自验证器运行前的一次批准探活；`approvedTransportAttemptCount=1`、`retryAfterTransportTimeoutCount=0`。
- 本地沙箱拒绝的 `Permission denied`（`376 ms`）被单独标记为 `local-sandbox-denial-not-remote-evidence`，不充当远端传输结论。

### 1.4 输入 pin

| 输入侧 | 冻结 SHA-256 / 字节 |
|---|---|
| E149 验证器 | `5b04aa4b…50038` / 193,176 B |
| E149 测试 | `f9c652bf…df08` / 32,549 B |
| E149 报告 | `0094c0e4…912b` / 21,949 B |
| E115 evidence | `0b1662f6…cd1` / 47,356 B |
| E112 evidence | `49577e57…0b1` / 504,690 B |

## 2. SSH 运行态探活结论

### 2.1 唯一批准的传输尝试

| 字段 | 冻结值 |
|---|---|
| 目标 | `root@192.168.150.128:22`；历史名 `test.gayax.com`（来自 E149 冻结链路） |
| SSH 客户端 | `OpenSSH_for_Windows_9.5p1 / LibreSSL 3.8.2` |
| 关键选项 | `BatchMode=yes`、`ConnectTimeout=8`、`ConnectionAttempts=1`、`NumberOfPasswordPrompts=0`、`PreferredAuthentications=publickey`、`PubkeyAuthentication=yes`、`IdentitiesOnly=yes`、`StrictHostKeyChecking=no`、`UserKnownHostsFile=NUL`、`GlobalKnownHostsFile=NUL` |
| 远端命令 | `id -un; hostname; date -u` |
| 退出码 / 耗时 | `255` / `8,482 ms` |
| 结果 | `transport-timeout` |
| 合并诊断 | `ssh: connect to host 192.168.150.128 port 22: Connection timed out` |
| 诊断指纹 | 66 B / `1577d97faaf8c4433699d8cdc95bb310d6b80806d8001f827f283b0d27fd9373` |
| 远端执行 | `remoteCommandExecuted=false`、`remoteStateObserved=false` |
| 重试 | `retryPerformed=false` |

### 2.2 门禁与失败回退

- 8 个门禁 `E156-G01..G08` 全部为 `blocked`，阻塞码分别为 SSH 超时、客户端捕获、服务端捕获、GPU、隔离 DB、QST 编译器、有效语料与 Web parity。
- 历史 VMware 状态来自 E149 冻结记录（`runningVms=0`、最后状态 `suspended`）；E156 未重新调用 `vmrun` 或 VMware GUI，不把历史状态写成实时观测。
- 回退规则：未来任一门禁未满足时，对应残余保持开放；不得把离线 fixture、历史日志或沙箱权限错误提升为运行态证据。

## 3. 39 条残余门禁与可执行性矩阵

`residual-execution-matrix.json` 对 E115 的 39 条残余逐项给出：领域、原版当前证据、实现要求、技术路径、依赖 gate、阻塞码、离线 fixture、验收条件与开放条件。

| 领域 | 数量 | 残余 |
|---|---:|---|
| camera/D3D | 8 | `E112-R04..R11` |
| door/Event/LinkMob/type4 | 8 | `E112-R01..R03`、`E112-R12..R16` |
| runtime/Web | 4 | `E112-R17/R18`、`E114-R20/R21` |
| QST/DB | 19 | `E114-R01..R19` |

- 汇总：`runtimeOpen=39`、`runtimeClosed=0`、`executableNow=0`；36 条有受限离线 surrogate，3 条仅运行态可证（`E112-R17`、`E112-R18`、`E114-R20`）。
- 阻塞分布：client capture `11`、server capture `11`、GPU `3`、SSH timeout `2`、Web parity `2`、DB replica `4`、valid corpus `5`、QST compiler `1`。
- 交叉覆盖：39 条残余与 E149 `consumable-matrix` 的 `E149-C01..C10` 双向覆盖一致；`E114-R19` 与 `E114-R21` 仍各自映射多个消费行，未静默去重。

## 4. 相机与 D3D 离线 Replay

### 4.1 原版定位与固定合同

- 注册器 `0x00401260`、`NiAlphaAccumulator` ctor `0x005aa510`、sorter ctor `0x005ccac0`、`collect` `0x0043bb40`、`commit` `0x005aa050`、sorter sort `0x005ccba0`、final comparator `0x005cd110`、handoff `0x005cb3c0`。
- collect 门：alpha root 非空、property bit0 置位；当 accumulator `+0x48 != 0` 且 property bit13（`0x2000`）置位时跳过；收集时把 render object `+0x220..+0x22c` 复制到 leaf `+0xc4..+0xd0`。
- sorter：Z→Y→X→final comparator；`reset` 写入 cursor、`next` 先递减再取数组，commit 回放为 tail-to-head。
- D3D：`0x89/0x91/0x93/0x94` push site 数 `3/3/3/4`，13 个 immediate push、10 个 `+0xc8` 调用；`raw 0x97` 4 个写入、4 个调用、shadow `stateOwner+0x6a4`；所有 `namedEnumAlias=null`。

### 4.2 离线 fixture 与负例

- 13 个 fixture：mode 1 clear、mode 2 save/swap/`+0x2c`/traverse/`+0x30`/restore、null accumulator fail-closed、alpha/bit13 收集门、tail-to-head 回放、`sorter+0x34` 未决、5 个 raw ordinal、raw `0x97` 的 drain/multi/single 门。
- 5 个负例：非法 mode 3、null accumulator、未知 raw ordinal `0x88`、未知 raw97 path、非数组 sorter records；全部 fail-closed。
- 保留开放：透明遮挡成员、`sorter+0x34` 运行态 writer/value、`sorter+0x04` live camera binding、BPlay live mode transition、D3D canonical enum 与 GPU 像素。

## 5. door、Event、LinkMob 与 type4 离线 Replay

### 5.1 Original door/Event/World 边界

- 客户端 producer `0x004502c0`：113 B，builder 指令 `66c74424080280`，4 个直接 caller；12 B 帧布局为 `b38c / 0800 / 0280 / optional-u16 / source-u16 / target-u16`。
- 服务端 5 函数：`interpret_single`、`DoUpChangeTarget`、`change_object_status_announce`、`tick_object_door_manage`、`is_attackable_object`；`0x200` 唯一 writer `0x080f9feb`。
- category 11：`0x100` 触发写 `0x200` 与时间戳，`0x200` 再触发写 `0x100`；tick 仅当 `now - timestamp > 9` 才复位，`9` 秒整不复位。
- Event：11 列 / 39 B；`Event.MYD` 0 B、0 行；`SpawnGroup` 32,069 行与 content archive 16,629 行的 `EventID` 全为 0。
- LinkMob：全部已审函数 direct/literal reference count 为 0；只能陈述静态负事实，不能推断间接调用不存在。
- type4：modern raw `1,083` = mapped `1,075` + unresolved `8` + out-of-bounds `0`；non-modern raw `64`；8 条 unresolved 为 zone 199/source 100 `recordIndex 7..14`。
- join/specials：3 条 failed edge（1 missing object + 2 missing spawn group）；specials 100 记录，fourth token `lang=22`、非 `lang` 仅 id 49 `lnag`、缺失 `77`，不做归一化。

### 5.2 离线 fixture 与负例

- 12 个 fixture 覆盖 threshold `100/101`、context 非空 12 B 帧与 context null 未初始化 `+0x06`、target 各早退/分支、category 11 状态、严格 9 秒 tick、attackability、空 Event、LinkMob census、type4 与 join/specials。
- context 非空样例帧：`b38c08000280341207000800`（source 7、target 8、conditional 0x1234）。
- context null 时 `buildable=false`，只保留 offset 6..7 为未决，不伪造 0 值。
- 5 个负例：undefined context、source u16 溢出、非法 door state、空 Event 语料查非零 EventID、type4 census 漂移；全部 fail-closed。

## 6. QST 与数据库离线 Replay

### 6.1 QST/DB 静态实态

- QST 100/124/125 分别为 5/8/9 步，共 22 步、7 种 input alias；raw `item` 仅 QST 124 step 7/8 两步映射为 `giveitem`。
- manual 33 tags，`TAG_LATERUSE1` 出现 3 次；字符上限 `title=36 / description=210 / stepDescription=254 / question=254 / answer=63`。
- 7 个编译/运行 blocker：`compilequest.c`、`zoned/qsttool`、`qst_files/qsttool` 缺失，`QuestStepID` 公式缺失，`NewQuest.MYD` 空，`NewQuestStep.MYD` 空，runtime replay blocked。
- `NewQuest` 30 列 / 213 B / 0 行；`NewQuestStep` 25 列 / 219 B / 0 行；`Event` 11 列 / 39 B / 0 行。
- `ICharQuest` 部署侧 17 列 / 314 B / 2 行，12 个 QuestStep slot 全 0；canonical DDL 仅 8 列，17↔8 drift 保持显式。
- join：`NPCSpawn` 107,559 行、`SpawnGroup` 32,069 行、Mob catalog 4,350 个 active；QST 映射得到 Quester 20 行、provider 1 行。

### 6.2 离线计划与负例

- 3 个任务、22 个 step 全部进入 `planned-not-executed`，每步保留 `questStepId=null`、`idProvenance=null`、`rowsToWrite=[]`、`databaseMutation=false`、`runtimeEvaluation=not-executed`。
- 6 个 fixture：22-step 计划、raw item alias、DB truth、empty policy、no-DB-mutation、fail-closed input policy。
- 6 个负例：真实 QuestStepID 写入、DB 行写入、编译器执行、未知 alias、alias mismatch、ordinal 跳号；全部 fail-closed。

## 7. 实现要求、验收与 Open 残余

| 方向 | 必须先满足的实现要求 | 运行态验收 |
|---|---|---|
| camera/D3D | 固化 mode 1/2、collect bit13、Z→Y→X 与 tail-to-head；raw ordinal 保持数值 | 采集 BPlay 实际 mode、accumulator/swapper 生命周期、transparent leaf、sorter+0x34、权威 setter 与 GPU 帧 |
| door/Event | 保留 12 B `0x8002`、4 callers、category 11 唯一 writer、strict `>9s`；Event 按空语料处理 | 采集真实 actor→caller→switch→frame→`DoUpChangeTarget`，覆盖 context 空/非空、target 分支与 category-11 时间线；换入独立合法 Event 语料 |
| LinkMob/type4 | 保留 direct count=0、1075/8/0、64 non-modern、join/specials 未归一化诊断 | 覆盖 computed call、运行时 scatter/join/specials 解析与 fallback，不能静默丢弃 unresolved |
| QST/DB | 保持 `QuestStepID=null`、fail-closed、17↔8 schema drift 分离 | 补齐编译器或权威映射；在隔离 deployed-schema DB 执行 read/save、slot、奖励幂等/回滚与失败注入 |
| runtime/Web | 39 条残余保持 open，产品不得提前宣称 parity | 独立 disposable 环境 + 可回放抓包/帧/DB 产物 + 像素与状态对比 |

## 8. 产物、脚本与复跑

### 8.1 Exact-set 6 份 JSON

目录：`gayax-web/output/reverse-e156-runtime-evidence-boundary/`

| 产物 | 字节 | SHA-256 |
|---|---:|---|
| `runtime-preflight.json` | 8,832 | `957c39f2d840f6cd94842b74086fa9133bec73a79507a747169e1cf55ee134a4` |
| `residual-execution-matrix.json` | 81,536 | `76473a3ef2ca3a1e30b1cb13f2047332d34aa8e12eef1c46c9ad9f897ce7f162` |
| `camera-d3d-offline-replay.json` | 32,473 | `2a5fd815d0e68b31424ad730a674307ff74006a748e4a91a75fcc64bce586906` |
| `door-event-offline-replay.json` | 42,517 | `ca25541cfee35de8d7ccbe3b80339d1cc7e1a3796b2ae1ed31b3a47f8b41b2c2` |
| `qst-offline-replay.json` | 74,259 | `dfc9e7c8d601b20453f02106a5e5f2d459f1e47aea636d80c5eae758010b5bcb` |
| `manifest.json` | 61,691 | `fa5eed9606e871eaa3a60138c5910c4d3f050dbd3f25a6009b9047f019a33f27` |

### 8.2 验证器与测试身份

- `gayax-web/scripts/verify-e156-runtime-evidence-boundary-and-replay.mjs`：119,339 B / 4,022 行 / `dd4ba4171abd5f2de29d66da63bd39dc17a5b064c195fde12243367906c2d768`。
- `gayax-web/test/rf-e156-runtime-evidence-boundary-and-replay.test.js`：25,088 B / 773 行 / `1d3d9122d454e54746d3fff71883107e72e4451358706d10fdebb424cbc2b151`。
- 双次 `--write` stdout 逐字节一致；`--verify` 与无参回读均为 6/6；篡改、缺文件、额外文件、输入缺失/长度漂移/哈希漂移均非零失败。

### 8.3 复跑命令

```powershell
node --check gayax-web/scripts/verify-e156-runtime-evidence-boundary-and-replay.mjs
node --check gayax-web/test/rf-e156-runtime-evidence-boundary-and-replay.test.js
node gayax-web/scripts/verify-e156-runtime-evidence-boundary-and-replay.mjs --write
node gayax-web/scripts/verify-e156-runtime-evidence-boundary-and-replay.mjs --verify
node --test gayax-web/test/rf-e156-runtime-evidence-boundary-and-replay.test.js
```

### 8.4 归档结论

- 本轮完成：单次只读 SSH 受阻证据固化、39 条残余逐项 gate/dependency/executability 矩阵、三类确定性离线 replay、输入与输出双向 fail-closed、专项自动测试与 Obsidian 报告。
- 本轮未完成且必须保留开放：全部 39 条运行态残余；原因是 SSH 传输超时且无 client/server/DB/GPU 会话、QST 编译器与 corpus 缺失、Event 快照为空。
- 下一轮收口前先恢复可丢弃的冻结环境并取得 exit 0 的身份证据，再按 `E156-G02..G08` 顺序补抓动态证据；任何未通过门禁的项不得进入 forward parity 宣称。

建议标签：`reverse`、`E156`、`RR-07`、`RR-14`、`RR-16`、`runtime-blocked`、`offline-replay`
