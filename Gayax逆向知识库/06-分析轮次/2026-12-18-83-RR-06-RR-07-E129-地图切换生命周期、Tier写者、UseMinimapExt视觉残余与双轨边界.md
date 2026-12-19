# RR-06/RR-07-E129：地图切换生命周期、Tier 写者、`UseMinimapExt` 视觉残余与双轨边界

- 证据编号：`E129`；轮次：`83`；路线：`RR-06`；关联路线：`RR-07`
- 日期：`2026-12-18`；状态：`static-contract-closed-runtime-open`
- 范围：只读复核 canonical `gayax.bin`、`uidata.grs`、`gayax.ini`、工作区 `location.txt`、`zones.txt`，以及 `gayax-web/src`、`gayax-web/public` 的只读消费者扫描。
- 断言：`364/364` 通过（`0 failed`、`364` 个唯一断言 ID）。连续两次 `--write` 均为 `364/364`，stdout 各 `2,605 B`、SHA-256 `fee6866f09f406aa758eab08103ce51fa9ad1e1a181cdc59e60084be2dadb55a` 且逐字节一致，stderr 均为空；无参数回读为 `mode=readback`、`checked=6`、`matched=6`、`mismatches=[]`、`unexpectedEntries=[]`、`expectedNonRegularEntries=[]`、`missingExpectedEntries=[]`，六份 JSON 与写入结果逐字节一致。
- 边界：本轮未联网、未 SSH、未启动 VM/GUI、未执行客户端、未做实时像素/内存观测，未修改产品代码、W018 runtime、E126/E127/E123 产物、共享索引、CSV、scorecard、原资源或 Git；`noImageBand` 的 live 栈残留、world-switch 生命周期实值、`UseMinimapExt` 的 live payload/顺序/像素、tier 越界行是否实发与 Web 运行态接线均保持开放。

## 证据分级

| 级别 | 本轮闭合内容 |
|---|---|
| A | 冻结输入哈希、PE32 结构与 15 个代码区间摘要、117 个 raw anchor、30 个 call anchor、1 个 string anchor、8×16 B tier 表的直接字节、`uidata.grs` 成员检查、工作区 `baseNNN` 文件边界，以及确定性纯数据夹具。 |
| B | 由 x86 控制流推定的语义：`noImageBand` 精确栈槽与失效读、world-switch 调用顺序及空指针故障点、Minimap child 表 IDs `1..4`、`UseMinimapExt` 三字段与 producer/consumer 链、tier 五写者与越界读、flags 非通用模 4 转移、W018 源码差距。 |
| C | 实时 HUD/map 对象生命周期、`noImageBand` 的 live 栈值、`UseMinimapExt` 的真实载荷/排序/合成及像素、live tier 行是否出现 `8..255`，以及 Web 何时接入经典适配器，均未观测。 |

## 结论摘要

- **`noImageBand` 的未初始化量精确到槽位**：target `(2000,10000)` 写入 `[esp+0x38]/[esp+0x3c]`，marker target 写入 `[esp+0x18]/[esp+0x1c]`；真正未初始化的是维度 `[esp+0x10]/[esp+0x14]`。节流分支在 `0x004d8635` 清 `EBX`，在 `0x004d8699` 跳过缩放计算，随后才从上述槽位装载并在 `0x004d8a32/0x004d8a3c` 参与有符号 min 比较。
- **world switch 在早期 ID 判断前就解引用 HUD**：`0x0051aa40` 先取 HUD 全局 `0x0083af34` 与 `[HUD+0x220]`，执行 `MOV AX,[EDX+2]`，再比较 `100,120,121,122,221,222,321,322`。八个早期 ID 确实跳过 reset/cue/map 调用，但 HUD 或 world slot 为空时会在 `0x0051aa58` 先崩溃。
- **非早期切换顺序与参数已固定**：依次 `[this vtable+0x10](0)`、条件 cue `0x004fa150(0x82,1,0,0,0,0)`、经 `HUD+0xf8 → vtable+0x08 → resolved+0x2c` 取尺寸，再调用 `[resolved vtable+0xb0](width-498, 14, 1)`。`height` 读入 `[esp+0x8]` 却未传入；width `1000` 得 `(502,14,1)`，`498` 得 `0`，`499` 得 `1`。
- **Minimap child 容器没有 id0 sentinel**：`+0x60` 是排他槽界 `10`，`+0x64` 是占用计数，初值 `0`、构造后终值 `4`；实际槽 ID 为 `1=NuCtrMap(141×146)`、`2/3/4=label`。`lookup(1)` 与 `lookup(4)` 命中，`lookup(0)`、`lookup(5)`、`lookup(10)` 全部失败。
- **`UseMinimapExt` 三字段与直接调用者闭合**：`+0xf8` 写 param1（client/base 对象指针，作记录基址），`+0xfc` 写 param2（`base+0xb5a9d0` u16 ID 数组指针），`+0x100` 写 param3（`base+0xb5b1d0` u16 count 指针）。直接 caller 仅 `0x00445b36`、`0x00446689`、`0x0045b08a`；`0x004486b0` 不是它的 caller。
- **producer/consumer 静态链闭合**：`0x0044b9a4 → 0x0040e5b0` 负责标记/全扫并写 ID 列表与 u16 count，非零 count 时调用 `0x004114e0` 维护平行派生状态；`0x00410520/0x0051ab20` 把三指针写入 Minimap child id1，`0x004d7400` 再从三字段解码记录。mode `0xff` 的延迟分类字段位于 record `+0x1a8`（不是 `+0x18`）。
- **tier row 有五个零扩展字节源 caller**：`0x004454f8`、`0x00446012`、`0x0045ab25`、`0x00448a65`、`0x00472478` 均把 u8 零扩展后传入 `0x0051ab70`；负行号不能由这五个 caller 产生，`8..255` 静态可达，writer 与 lookup 都没有 `0..7` 范围检查。
- **tier flags 不是任意初值的模 4**：`0x0051ab90` 精确执行 `old == 3 ? 0 : old + 1`。从构造函数初值 `1` 得到 `1→2→3→0→1`；若初值为 `4` 则继续 `5→6→7`。
- **双轨边界需用“归档/代码根”而非笼统“工作区”表述**：`uidata.grs` 仍含经典 7 图且 `/baseNNN.(png|dds)` 为 0；`gayax-web/src` 与 `public` 的 103 文件扫描中 9 类 legacy 指标命中 0，W018 现代模式继续存在。工作区确有 65 个 `baseNNN` 文件，但分布为 `imports/gayax-client/map` 60 个、`output/map-probes` 5 个，`src/public` 代码根下为 0。

## 关键纠偏（先读）

| 编号 | 易错点 | 本轮字节级结论 |
|---|---|---|
| C1 | 把 `noImageBand` 目标、marker、维度混为同一组栈残留 | target 是显式 `(2000,10000)` 于 `[esp+0x38]/[esp+0x3c]`，marker target 在 `[esp+0x18]/[esp+0x1c]`；未初始化的是 `[esp+0x10]/[esp+0x14]` 尺寸，不是 target。 |
| C2 | 把 world switch 的八个早期 ID 描述为“不做任何 HUD 访问” | 八个 ID 在 ID 比较后直接返回，但函数先解引用 `HUD+0x220`；HUD/world slot 为空时会先在 `0x0051aa58` 崩溃。 |
| C3 | 把 `height` 当作 placement 第二参数 | `+0x64` 确被读入 `[esp+0x8]`，但没有压栈；调用参数固定为 `(width-498, 14, 1)`，没有 height。 |
| C4 | 沿用 E123/E126 的 `id0 + count=4` child 表 | `+0x60` 是排他 slot bound `10`，`+0x64` 才是占用数 `4`；IDs 为 `1,2,3,4`，无 id0；`lookup(10)` 因排他边界失败。 |
| C5 | 把 `UseMinimapExt` 的两个参数叫 record array/index array，并把 `+0x100` 当作 count 值 | 三参实际分别是 base 指针、u16 ID 数组指针、u16 count 指针；`+0x100` 存的是指针，consumer 在 `0x004d7e61/0x004d7e69` 解引用它再读取 16-bit count。 |
| C6 | 将 `0x004486b0` 列入 `UseMinimapExt` caller 集 | `0x00410520` 仅三个直接 caller：`0x00445b36`、`0x00446689`、`0x0045b08a`；`0x004486b0` 是 tier row writer 的第四个 caller。 |
| C7 | 把 mode-`0xff` 的延迟分类字段写成 record `+0x18` | 比较与暂存分类使用 record `+0x1a8 == 4`；`+0x18` 不是本路径读取的分类槽。 |
| C8 | 把 tier flags 写成“任意值 `% 4`” | 实现是 `value == 3 ? 0 : value + 1`；只有从初值 `1` 的正常循环才等价于四周期，初值 `4` 会增长到 `5→6→7`。 |
| C9 | 由 E126 的 legacy 0 命中推导“工作区没有 `baseNNN` 文件” | 工作区有 65 个（导入 60、probe 5），但 `uidata.grs` 内 0 个、`src/public` 代码根下 0 个；经典/现代资产边界仍成立。 |

## A. 冻结输入、PE32 与证据面

### A1. 冻结输入

| 输入 | 字节 | SHA-256 |
|---|---:|---|
| `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin` | 4,337,664 | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` |
| `Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936/uidata.grs` | 15,916,169 | `ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c` |
| `Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini` | 4,371 | `1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833` |
| `gayax-web/imports/gayax-client/lang/936/location.txt` | 2,097 | `1a9f05233ad0cc20e3b98834a0d8fb28573ad26ad0d769b0e879301d38fe0975` |
| `gayax-web/imports/gayax-client/lang/936/zones.txt` | 2,090 | `6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec` |

### A2. PE32、归档与锚点

- `gayax.bin`：PE32、`i386`（`0x0000014c`）、imageBase `0x00400000`、5 个 section（`.text/.rdata/.data/.data1/.rsrc`）；所有虚拟地址经 section 映射回文件偏移。
- `uidata.grs`：108 项，根哈希 `c0df0bdaabe36d2d327788d13db5fbb6`；经典 7 项 `/map-{el,ep,es,fr,ge}.png`、`/MapFrame.png`、`/Minimap.png` 均存在，`/baseNNN.(png|dds)` 成员为 0。
- 固定 **15** 个代码区间、**117** 个 raw byte anchor、**30** 个 call-target anchor、**1** 个 string anchor（`UseMinimapExt` 位于 `0x0080467c`）。原始字节、地址与 SHA-256 均存于 `evidence.json`。
- tier 表为 `0x00802b60` 起 8 行×16 B 的直接文件字节，共 128 B，SHA-256 `17d41ea8120ff6dacec3de13a6029d0dc84a57b50e1c935a3168b6487109719c`。

15 个冻结代码区间：

| 证据名 | 地址范围 | 字节 | SHA-256（前 16 hex） |
|---|---|---:|---|
| `nu_ctr_map_ctor` | `0x004d71b0..0x004d7257` | 167 | `62330e078466b441` |
| `map_otf_draw` | `0x004d7400..0x004d848e` | 4,238 | `18c29af648f9da5f` |
| `map_throttled_draw` | `0x004d84b0..0x004d8d30` | 2,176 | `bf2b1413c4fead53` |
| `tier_lookup` | `0x004fc550..0x004fc5b8` | 104 | `d2c129f639ab047c` |
| `tier_row_writer` | `0x0051ab70..0x0051ab8b` | 27 | `d6fd66866b87caa2` |
| `tier_flags_writer` | `0x0051ab90..0x0051abba` | 42 | `ea88b4f4326a2d4a` |
| `minimap_ext_use` | `0x00410520..0x0041054a` | 42 | `f7c78e67669d667f` |
| `minimap_ext_writer` | `0x0051ab20..0x0051ab68` | 72 | `667667ca0a7293d5` |
| `object_lookup` | `0x004e74a0..0x004e74bc` | 28 | `06428db93f81dc75` |
| `child_attach` | `0x004e7410..0x004e745a` | 74 | `6b3cb22d38f54ed1` |
| `minimap_setup` | `0x0051a630..0x0051a944` | 788 | `e1f3c3f426c560a8` |
| `minimap_input` | `0x0051a950..0x0051a9f7` | 167 | `23b6753d6828c4ee` |
| `map_world_switch` | `0x0051aa40..0x0051ab12` | 210 | `6df2005be1c39786` |
| `use_minimap_ext_producer` | `0x0040e5b0..0x0040e830` | 640 | `7ffc9400322a3d5f` |
| `use_minimap_ext_list_consumer` | `0x004114e0..0x004116f0` | 528 | `791322fced1b6a4d` |

## B. `noImageBand` 栈残留与 world-switch 生命周期

### B1. `noImageBand` 精确槽位

节流路径 `0x004d84b0` 的进入片段为 `SUB ESP,0x40; PUSH EBX; PUSH EBP; PUSH ESI; PUSH EDI`，随后保存 `ECX`。无图带仍是严格开区间 `x∈(-2000,0)`、`y∈(9500,100000)`，但分支内各部分职责如下：

| 对象 | 槽位/地址 | 行为 |
|---|---|---|
| 投影 target | `[esp+0x38]` ← `2000`；`[esp+0x3c]` ← `10000` | `0x004d8637/0x004d863f` 常量写入，明确确定。 |
| marker target | `[esp+0x18]/[esp+0x1c]` | 由 `ftol(cameraX)+2000` 与 `10000-ftol(cameraY)` 计算，明确确定。 |
| 未初始化尺寸 | `[esp+0x10]/[esp+0x14]` | `0x004d8681` `MOV EDI,[esp+0x10]`、`0x004d8685` `MOV EBP,[esp+0x14]`；当前分支此前没有写入这两个槽。 |
| 缩放跳过 | `0x004d8635 XOR EBX,EBX`；`0x004d8697 TEST EBX,EBX`；`0x004d8699 JZ 0x004d8a0c` | 跳过的缩放计算区间为 `0x004d89e4..0x004d8a0a`。 |
| 有符号 min 夹取 | `0x004d8a32 CMP EDI,[esp+0x48]`；`0x004d8a3c CMP EBP,[esp+0x4c]` | 若比较为重定向，则分别把未初始化宽高写入 `[esp+0x48]/[esp+0x4c]`，影响最终 `destRect` 尺寸。 |

三条纯数据夹具验证“相同几何、不同栈残留”：

| 夹具 | 栈宽/高（signed） | 最终 rect 宽/高 | 表面释放 | 缩放计算 |
|---|---:|---:|---|---|
| `zeroResidual` | `0 / 0` | `0 / 0` | 是 | 否 |
| `largeResidual` | `1000 / 2000` | `512 / 512` | 是 | 否 |
| `negativeResidual` | `-1 / -1` | `-1 / -1` | 是 | 否 |

该结果只证明静态上缺少确定性赋值及目标常量位置，不声明 live 客户端会崩溃、产生特定像素或一定命中负尺寸；实值路径保持为 `E129-R02`。

### B2. world-switch 入口与早期 ID

- 函数 `0x0051aa40` 的唯一直接 caller 为 `0x0051a950` 的 `0x0051a9cd`；进入条件为：先排除 special `0xf0` 分支后，`action == 3` 且 `(key & 0xfff0) != 0xe0`。4 条 dispatch 夹具覆盖 action 3 正常、masked `0xe0`、special `0xf0`、action 4。
- 入口顺序是：`EAX = [0x0083af34]` → `EDX = (HUD != null ? [HUD+0x220] : 0)` → `AX = word [EDX+2]` → 与 8 个早期 ID 比较。
- 早期 ID 集为 `100,120,121,122,221,222,321,322`；8 条早期夹具确认命中后无 reset、cue、resolve 或 placement 调用。
- 但 `HUD==null` 或 `[HUD+0x220]==null` 时，`0x0051aa58` 的 `MOV AX,word ptr [EDX+0x2]` 在 ID 比较前解引用 `0x00000002`。因此“早期 ID 无生命周期动作”不等于“早期 ID 无前置解引用”。

### B3. 非早期顺序、width-498 与 height

非早期路径的精确顺序：

1. 调用 `[this vtable+0x10](0)`。
2. 重读 HUD；若 `[HUD+0x234] != null`，调用 `0x004fa150(0x82,1,0,0,0,0)`；无 cue 对象时跳过。
3. 重读 HUD，取 `HUD+0xf8` 为 Map；调用 `[Map vtable+0x08]` 取 resolved map。
4. `EDX = [resolved+0x2c]`；读取 `width = [EDX+0x60]`、`height = [EDX+0x64]`。
5. 将 height 写入局部 `[esp+0x8]`，但后续调用不传该值。
6. 调用 `[resolved vtable+0xb0](width - 0x1f2, 0x0e, 1)`，即 `(width-498, 14, 1)`。

10 条 lifecycle 夹具覆盖完整、无 cue、width=`1000/498/499` 及 5 类空指针故障。width 夹具结果：`1000 → (502,14,1)`、`498 → (0,14,1)`、`499 → (1,14,1)`；三条均记录 `height=700` 写入 `[esp+0x8]` 且 `passedToCall=false`。

### B4. 所有空指针故障地址

| 阶段 | 缺失对象 | 故障地址 | 指令/后果 |
|---|---|---|---|
| 入口（先于早期 ID） | HUD 全局或 `HUD+0x220` | `0x0051aa58` | `MOV AX,word ptr [EDX+0x2]`；对早期 ID 也先失败。 |
| reset 后 | reset 使 HUD 全局变空 | `0x0051aae1` | `MOV EDX,dword ptr [ECX]`，ECX 在 map vtable 装载前被置零。 |
| map slot | `HUD+0xf8` 为空 | `0x0051aae1` | `MOV EDX,dword ptr [ECX]`。 |
| resolved object | `[Map vtable+0x08]` 返回空 | `0x0051aae7` | `MOV EDX,dword ptr [EAX+0x2c]`。 |
| size structure | `[resolved+0x2c]` 为空 | `0x0051aaea` | `MOV ECX,dword ptr [EDX+0x60]`。 |

相关分发观察：`0x00480c60` 的 case `0x300b` 中，`(param_3 & 3) == 3` 时若 `HUD+0xf4` 非空只调用 `0x0051ab90`；bit0=1 调 zoom wrapper `0x0051aa00`；bit0=0 且 bit1=1 调 `0x0051aa20`；两者均 0 时在 `HUD+0x234` 非空下调用 `0x004fa150(0x67,2,0,0,0,0)`。该观察只固定分发事实，不等同于实时输入可达性。

## C. Minimap child 容器与 `UseMinimapExt`

### C1. child 表身份与边界

| 字段/条目 | 实测 |
|---|---|
| 容器位置 | `Minimap+0x4` |
| 表指针 | `[container+0x50]` |
| 排他 slot bound | `[container+0x60] = 10`，不是 count |
| 占用计数 | `[container+0x64]`，初值 `0`，构造后终值 `4` |
| 槽步长/值偏移 | `12 B` / `+8` |
| 实际槽 | `id1=NuCtrMap(141×146)`、`id2=label-2`、`id3=label-3`、`id4=label-4` |
| sentinel | 无 id0 sentinel |
| lookup 规则 | 仅当 `0 < id < [container+0x60]` 时返回 `[table + id*12 + 8]` |

lookup 探针：`lookup(1)` 返回 141×146 `NuCtrMap`；`lookup(4)` 返回 `label-4`；`lookup(0)`、`lookup(5)`、`lookup(10)` 均返回 null。`child_attach` 在 `0x004e7420` 检查同一 `+0x60` 界，在 `0x004e744f` 递增 `+0x64`；lookup 在 `0x004e74aa` 检查边界。

构造与挂载锚点：`0x0051a6e1` 调容器构造 `0x004eedf0`；`0x0051a787` 调 `NuCtrMap` 构造 `0x004d71b0`，`0x0051a796` 挂 id1；随后 `0x0051a821`、`0x0051a8a8`、`0x0051a92f` 分别挂 id2/id3/id4。

### C2. 三字段写入、门控与直接 caller

`0x00410520` 先检查 HUD 全局 `0x0083af34` 与 `HUD+0xf4` Minimap 非空；原始 ECX 作为 param1，另将 `base+0xb5a9d0` 与 `base+0xb5b1d0` 依次压栈，再调用 `0x0051ab20`。writer 先执行 `MOV ECX,[ECX+4]` 切换到 Minimap child 容器，并经 `0x004e74a0(1)` 查 id1。

| 字段 | 写入内容 | 语义 |
|---|---|---|
| `NuCtrMap+0xf8` | param1，原 ECX（client/base object） | 记录基址指针 |
| `NuCtrMap+0xfc` | param2，`base+0xb5a9d0` | u16 ID 数组指针 |
| `NuCtrMap+0x100` | param3，`base+0xb5b1d0` | u16 count 指针，不是 count 值 |

writer 门控为三者同时成立：id1 lookup 成功、配置全局 `0x0083b99c` 非空、`[config+0xdc] != 0`。随包 `gayax.ini` 的 `[Interface] UseMinimapExt=1`，因此 shipped 配置启用写入；`0` 或缺失配置不写，任何非零值（夹具验证 `1` 与 `7`）走同一三写路径。writer 不改路由、zoom `scale`、`+0x104` flags 或 `+0x108` tier row。

6 条写入夹具覆盖：shipped `1`、`0`、非 `1` 非零、配置缺失、Minimap 缺失、lookup count 为 0。`0`、配置缺失、Minimap 缺失与 lookup 失败四类均不调用 writer，两个非零夹具走相同的三写路径。

`0x00410520` 的直接 caller 精确为：

| caller 函数 | callsite | 目标 |
|---|---|---|
| `0x00445050` | `0x00445b36` | `0x00410520` |
| `0x00445b60` | `0x00446689` | `0x00410520` |
| `0x0045a680` | `0x0045b08a` | `0x00410520` |

`0x004486b0` 不在该直接 caller 集；它属于下一节的 tier row writer 五 caller。E123/E126 将其关联到 `UseMinimapExt` caller 集的说法应由本条替代。

### C3. producer、main list 与 consumer 链

静态 payload 链为：

```text
0x0044b9a4 → 0x0040e5b0 (mode/count/ids → 标记/全扫)
                    ↓
         main ID list : base+0xb5a9d0 (u16[1024] 语义容量)
         u16 count    : base+0xb5b1d0
                    ↓ count != 0
              0x004114e0 (parallel derived state)

0x00410520 → 0x0051ab20 → NuCtrMap(id1)+0xf8/+0xfc/+0x100
                                      ↓
                         0x004d7400 读取三字段并解码 record
```

producer 细节：

- 签名 `__thiscall(this, short mode, ushort* ids, uint count)`；对象字段 `+0x08=mode byte`、`+0x09=count byte (0..255)`、`+0x0a=u16 ID input array`。
- 标记循环读取 `count & 0xffff`，对输入 ID 对应记录置 status bit `0x08`。
- `mode != 0xff`：保留既有 main list/count，不执行全扫；公共尾部在 count 非零时调用 `0x004114e0`。
- `mode == 0xff`：先把 count 清 0，再扫 entity ID `1..0x1f40`；跳过 `type==0`，选择 `status & 0x08`，置 `0x02`，处理后清 `0x08`。若 record `+0x1a8 == 4`，该 ID 被延迟到其余选中项之后追加；最后在 count 非零时调用 `0x004114e0`。
- 对象字节路径把 count 限制在 `0..255`，低于 1024-word 语义容量；mode-`0xff` 全扫区间未观察到显式 1024 上限检查，因此 live 最大 population 仍由运行上下文决定。

三条 producer 夹具：

| 夹具 | 输入 | 输出 |
|---|---|---|
| `producerMark` | mode 1，IDs `[2,5]`，count 2，既有 list `[9]`/count 1 | 不扫描；记录 status 变 `0x09/0x0c`；main list 保持 `[9]`/1；调用 `0x004114e0(base+0xb5a9d0,1)` |
| `producerScan` | mode `0xff`，记录 1..6，type/status/分类涵盖零 type、非选中、普通选中与 `+0x1a8==4` | `[2,6,3,5]`，count 4；非分类项 `[2,6]` 先于分类项 `[3,5]`；调用 `0x004114e0(base+0xb5a9d0,4)` |
| `producerEmptyScan` | mode `0xff`，唯一记录 type 1/status 0 | list 空、count 0、无 consumer 调用 |

`0x004114e0` 维护的平行字段为 `+0xb5b9e8`、`+0xb5b9ec`、`+0xb5b1e2`、`+0xb5b9e4`。这些字段已被记录，但未从控制流推断其玩法/展示名称。

consumer `0x004d7400` 在 `0x004d7e4f` 读 `[NuCtrMap+0xf8]` 作 record base，在 `0x004d7e61/0x004d7e69` 先取 `+0x100` 指针再读 `word [ECX]` 得 count，在 `0x004d7e70` 读 `+0xfc` ID 数组。记录步长 `0x5d0`（1488 B），字段为 `+0x08 type(u16)`、`+0x0c x(f32)`、`+0x10 y(f32)`、`+0xed tier input(u8)`；`record type` 读取锚点为 `0x004d7f10`。consumer 记录夹具输入 IDs `[4,7,1]`，解码 byte offset 为 `5952/10416/1488`，并验证负/正浮点及 tier 字节。

至此三字段缓冲区的 producer/consumer 静态闭包成立；live 内容、全扫最大条数、平行字段对顺序/合成的实际影响及最终像素仍保持为 `E129-R03`。

## D. Tier 表、写者与 flags 转移

### D1. 8×16 B 表与无符号查找

`0x004fc550` 的查找表固定为 `0x00802b60` 起 8 行，每行 4 个 u32 阈值、步长 16 B：

| row | threshold[0..3] |
|---:|---|
| 0 | `65858, 65872, 65873, 65874` |
| 1 | `0, 1, 5, 11` |
| 2 | `0, 2, 6, 12` |
| 3 | `0, 3, 7, 13` |
| 4 | `0, 4, 8, 14` |
| 5 | `0, 5, 9, 15` |
| 6 | `0, 6, 10, 16` |
| 7 | `1, 7, 11, 17` |

查找使用无符号比较，顺序固定为：`v > thresholds[3] → 4`；否则 `v > thresholds[2] → 3`；否则 `v > thresholds[1] → 2`；否则 `v > thresholds[0] → 1`；否则 `0`。因此边界严格是“阈值严格小于值”。12 条 lookup 夹具覆盖：row1 的 `0/1/5/6/11/12` 与 uintMax、row7 的 `0/2/8`、row0 的 `65858/65859`。

### D2. row writer 与五个零扩展字节源

`0x0051ab70` 经 `0x004e74a0([Minimap+4],1)` 取 `NuCtrMap`（`0x0051ab75`），把其 32-bit 入参直接写入 `+0x108`（`0x0051ab82`），没有定义域检查；对象不存在时不写。writer 夹具验证：入参 `7→+0x108=7`、`255→255`、`-1→-1`、对象缺失则无写入。

五个直接 caller 均为字节源零扩展，因此已知调用范围内行号域为 `0..255`：

| # | caller | callsite | 字节源 | 域 | 符号扩展 |
|---:|---|---|---|---|---|
| 1 | `0x00445050` | `0x004454f8` | `param_2+0x61 → status+0x5d`，`XOR EBX; MOV BL` | `0..255` | 否 |
| 2 | `0x00445b60` | `0x00446012` | `param_2+0x61 → status+0x5d`，`XOR EBX; MOV BL` | `0..255` | 否 |
| 3 | `0x0045a680` | `0x0045ab25` | `param_2+0x61 → status+0x5d`，`XOR EBX; MOV BL` | `0..255` | 否 |
| 4 | `0x004486b0` | `0x00448a65` | event `[param_2+0xa] → status+0x5d`，`XOR EBX; MOV BL` | `0..255` | 否 |
| 5 | `0x00472230` | `0x00472478` | event `[param_2+8] → status+0x5d & entity+0xed`，`XOR ECX; MOV CL` | `0..255` | 否 |

结论分三层：

- 负行号不可能来自这五个已知 caller；
- `8..255` 静态可达，writer 与 lookup 均无 `0..7` 检查；
- 任意 32-bit 行号只有在存在已知集合之外的 caller 时才可达。当前源码证据没有发现该额外 caller，不能将“无范围检查”误写为“必然可传任意值”。

### D3. 越界读取与风险

lookup 的地址公式为 `0x00802b60 + uint32(row * 16)`，无范围校验：

| 夹具 row | 32-bit 计算/读取地址 | 读到的阈值 | value=0 结果 |
|---:|---|---|---:|
| `-1` | `0x00802b50..0x00802b5c`（与 `0x0fffffff` 同样的乘法回绕） | `65841,65842,65856,65857` | 0 |
| `8` | `0x00802be0..0x00802bec` | `1,8,12,18` | 0 |
| `0x0fffffff` | `0x00802b50..0x00802b5c` | `65841,65842,65856,65857` | 0 |

这些是静态 B 级越界读风险；live caller 是否会传入 `8..255` 以及越界数据是否影响视觉仍属 `E129-R04`。

### D4. flags writer 的精确转移

`0x0051ab90` 同样经 id1 lookup 定位 `NuCtrMap`，读 `+0x104`；若旧值为 `3` 则写 `0`，否则写 `old+1`，对象不存在时不写。

- 从构造初值 `1` 出发：`1→2→3→0→1`，四步夹具逐次记录写入值 `2,3,0,1`。
- 从非规范初值 `4` 出发：`4→5→6→7`，不会对 4 取模归零。
- 因此它可以称为“从初值 1 出发的 4 状态循环”，不能称为任意值上的通用模 4。
- 直接 caller 仅一处在 `0x00480460` 的 `0x00482f2d` 调向 `0x0051ab90`；配合 `0x00480c60` case `0x300b` 的 `(param_3 & 3) == 3` 分支，可定位其静态入口上下文。

## E. E126/E123 纠偏登记与 Web/W018 双轨边界

### E1. E126/E123 纠偏表

| 纠偏项 | E123/E126 原表述 | E129 替代结论 | 关键证据 |
|---|---|---|---|
| `noImage` 槽位 | 维度是“进入分支前的寄存器/栈状态”，未定位 | target=`[esp+0x38]/[esp+0x3c]`、marker=`[esp+0x18]/[esp+0x1c]`、未初始化维度=`[esp+0x10]/[esp+0x14]`；缩放区间被 `0x004d8699` 跳过 | `0x004d8635..0x004d8699`、`0x004d8681/8685`、`0x004d8a32/8a3c` |
| world switch 早期 ID | “早期 ID 返回，不做生命周期工作” | 八个 ID 仍先解引用 `HUD+0x220`；空值在 `0x0051aa58` 早于 ID 比较故障；非早期 height 存而不传 | `0x0051aa40..0x0051ab12` 与 10 条 lifecycle 夹具 |
| child 表 | id0 root sentinel + id1/id2/id3，`+0x60=count=4` | `+0x60=slot bound 10`、`+0x64=occupancy 4`；IDs `1..4`，无 id0；`lookup(0/10)` 失败 | `0x0051a6ca`、`0x004e7420/744f/74aa`、`0x0051a780..a92f` |
| `UseMinimapExt` 字段 | record array / index array / count value | base 指针 / `base+0xb5a9d0` u16 ID 指针 / `base+0xb5b1d0` u16 count 指针；consumer 解引用 `+0x100` 后读 word | `0x00410533/053a/0541`、`0x0051ab4f/ab59/ab5f`、`0x004d7e61/7e69` |
| `UseMinimapExt` 生产者 | E126-R03 留作开放 | `0x0040e5b0` 的标记/mode-`0xff` 全扫、main list/count、`0x004114e0` 平行状态已闭合；record 分类字段为 `+0x1a8` | `0x0040e5b0..e830`、`0x004114e0..116f0`、producer 3 夹具 |
| `UseMinimapExt` caller | 将 `0x004486b0` 列入关联 | 直接 caller 仅 `0x00445b36/0x00446689/0x0045b08a`；`0x004486b0` 不调用 `0x00410520` | 三个 call anchor 与 `useExt.caller4Absent` |
| tier row caller/域 | 仅捕获 3 个 caller，来源较宽 | 精确 5 个 caller，均 u8 零扩展；负值不来自它们，`8..255` 可达 | 5 个 call anchor、`tierCallers` 夹具 |
| tier flags | “无条件模 4” | `old==3 ? 0 : old+1`；初值 1 的循环为 `1→2→3→0→1`，初值 4 变 `5→6→7` | `0x0051aba4/aba7/abab/abb3`、`flagsFromFour` |

保留关系：E126 原 `C1..C5` 与 `C9`（严格开区间、EP/ES 交叉范围、`delta` 覆盖、marker 符号反相、built-in 去重与零坐标门、Web 经典缺口）不被本轮推翻；本轮主要精确化原 `C6/C7/C8` 并闭合 `E126-R03` 的静态生产者部分。E123 的 `C1..C7` 仍是上游资产/类身份、严格半径、zone bit 与消息颜色旁路边界的有效基线；本轮只替换其中 child 表与 `UseMinimapExt` 参数字段的旧表述。

### E2. Web/W018 扫描结果

扫描根为 `gayax-web/src` 与 `gayax-web/public`，读取 103 个文件，不跟随符号链接；9 类 legacy 指标总命中 `0`：`uidata.grs`、`map-*.png`、`MapFrame.png`、`Minimap.png`、`NuCtrMap`、`UseMinimapExt`、`location.txt`、`0x4d7400`、`0x4d84b0`。

W018 现代模式实测计数：

| 模式 | 命中 | 主要位置 |
|---|---:|---|
| `baseMapRuntime` | 10 | `world-renderer.js:1344,1348,1364`；`zone-map-ux.js:47,361`；`client-map.js:329,382,437`；`worlds.js:673,674` |
| `base-map-mosaic` | 3 | `zone-map-ux.js:200`；`client-map.js:351,366` |
| `resolveZoneMapSource` | 3 | `game-app.js:76,6280`；`zone-map-ux.js:95` |
| `resolveZoneMapArrow` | 4 | `game-app.js:74,3840,6636`；`zone-map-ux.js:293` |
| `base${map.id}.png` | 3 | `app.js:576`；`client-map.js:55,306` |
| `base${sourceZoneId}.png` | 1 | `world-renderer.js:1376` |
| `base${layer.sourceZoneId}.png` | 2 | `world-renderer.js:6784`；`client-map.js:67` |

Zone 卡 6 个函数/常量全在 `gayax-web/public/game-app.js`：`ZONE_MAP_PADDING`(6247)、`initializeZoneMap`(6277)、`drawZoneMapFallbackPattern`(6364)、`buildZoneMapBaseCanvas`(6392)、`drawZoneMapPlayerArrow`(6482)、`drawZoneMap`(6510)；核心绘制跨 `6392..6645`，走 `base*.png` mosaic 与 canvas 玩家/入口标记，不实现经典五区路由、扩展标记/tier 或 `location.txt` 半径解析器。

### E3. `baseNNN` 文件与代码根边界

| 位置 | `baseNNN` 文件数 | 结论 |
|---|---:|---|
| `gayax-web/imports/gayax-client/map/` | 60 | 导入客户端资产，存在但不在 `src/public` 扫描根。 |
| `gayax-web/output/map-probes/` | 5 | 生成 probe 产物，存在但不在 `src/public` 扫描根。 |
| `gayax-web/src` + `public` | 0 | 当前运行时代码/静态资产根没有经典 `baseNNN` 文件。 |
| `uidata.grs` | 0 | 经典归档中无 `baseNNN.png` 或 `baseNNN.dds` 条目，但有经典 7 图。 |

因此应写“`uidata.grs` 无 base 条目、`src/public` 无 base 静态文件，工作区另有 60 个导入资产与 5 个 probe 产物”，不应写“工作区完全没有 base 文件”。这也说明工作区磁盘文件存在不能替代归档成员和代码根归属判断。

### E4. 当前 Web 源码身份（仅 traceability）

| 文件 | 字节 | 行 | SHA-256 |
|---|---:|---:|---|
| `gayax-web/src/client-map.js` | 14,621 | 463 | `ab8f791e9cd7607e2cfbcf9a2291591b63e63fd975518f8e37e26aa3bcf94cb5` |
| `gayax-web/src/worlds.js` | 29,011 | 913 | `7af9552e159c8fc260b0a09f47a10913ca941c1db683a83469822ac62fc120f0` |
| `gayax-web/public/app.js` | 212,970 | 5,901 | `815aabe2b4732a4c9fe2d5dc38a460d0e0262bf9f6f657bd0e581cf2a4f39827` |
| `gayax-web/public/game-app.js` | 267,397 | 8,191 | `419d3dd5503ac2230fdb576279114395c66e61d8753e26f0ed8222a1119d223d` |
| `gayax-web/public/world-renderer.js` | 453,237 | 14,252 | `e0c2c85de18bae3a48073143feb44ab4eeb9bc536ed39e532d6777821ff38abb` |
| `gayax-web/public/zone-map-ux.js` | 11,654 | 393 | `a6b488b788151274a6930a6f3df958ffe0939736ec44225663f1fd99097f302f` |

六个哈希与 E126/W018 基线一致；这里只记录 E129 快照，不冻结、不修改 W018/W015 runtime。

## F. 残余风险

| 编号 | 级别 | 未闭合问题 | 当前证据边界 |
|---|---|---|---|
| `E129-R01` | B | live HUD/world/map/resolved/size 生命周期是否会触达任一无防护空指针？ | 所有故障指令地址已定位；live 对象寿命与触发条件未观测。 |
| `E129-R02` | B | 节流 `noImageBand` 帧上 `[esp+0x10]/[esp+0x14]` 的实值与最终 `destRect` 尺寸是什么？ | 缺初始化与 clamp 使用已证明；live 栈值/像素未观测。 |
| `E129-R03` | B | `+0xb5a9d0/+0xb5b1d0` 在 live 中装何记录、平行字段如何影响顺序/合成、最终像素是什么？ | 三字段 buffer/base/ID/count producer-consumer 链已闭合；live payload、全扫最大 population、订单/合成效果和像素仍开放。 |
| `E129-R04` | C | live caller 是否会向 `0x0051ab70` 传入 `8..255`，各 tier row/阈值的玩法/展示语义是什么？ | 零扩展域和 OOB 地址已闭合；实发值、语义标签未观测。 |
| `E129-R05` | B | classic 五图/`UseMinimapExt`/tier 合同何时、如何接入 Web 并与 W018 共存？ | 103 文件快照 legacy=0、W018 hashes 未变；未运行任何运行时接线。 |
| `E129-R06` | C | 当前 Web hashes 是否构成项目级冻结？ | 仅是 E129 快照 traceability；本轮不冻结、不改动 W018/W015/E127 runtime 文件。 |

## G. 实现要求、依赖与 E127 隔离

### G1. 实现要求

1. **`E129-I01` 独立经典适配器**：经典五区路由、Minimap child id1、`UseMinimapExt` 与 tier 逻辑必须作为独立 classic-track adapter；不要静默并入 W018 `base*.png` mosaic 代码。
2. **`E129-I02` 确定性无图回退**：为 `noImageBand` 指定明确回退尺寸，不复制未初始化栈行为；主路径 `(2000,10000)` 可保留为已证事实。
3. **`E129-I03` 全边界空指针防护**：在每个 legacy 解引用边界防护 HUD/world/map/resolved/size，包括早期 ID 判断之前。
4. **`E129-I04` tier 范围校验**：实现层校验 row `0..7`，需要兼容原版 OOB 时以显式 legacy shim 和测试隔离，不暴露 unchecked `row*16`。
5. **`E129-I05` child 身份**：按实际 IDs `1..4` 建模，不合成 id0；保持 `lookup(1)` 绑定 141×146 `NuCtrMap`。
6. **`E129-I06` `UseMinimapExt` 窄语义**：只做配置门控的 base/ID-array/count-pointer 三写；不要把它扩成路由、zoom 或 tier 开关。
7. **`E129-I07` 与 E127 隔离**：本证据不包含、不重新声明 `MinDirection`、`Direction.png`/朝向帧、heading 分发或玩家目标/portal 投影；这些及静态 `MapWindow` 放置链由 E127 负责。`E127-R10` 的 MapWindow/Minimap child 重绑与高位 visibility live 效果仍未闭合，E129 也不在本轮声明该 runtime；E127 文件只读未改。

### G2. 依赖关系

- canonical inputs：`client`（`gayax.bin`）、`uidata`（`uidata.grs`）、`config`（`gayax.ini`）。
- workspace inputs：`locationText`、`zonesText`，用于双轨扫描边界与输入哈希绑定。
- 被纠正的先前证据：`E123`、`E126`；`E129` 只替换其中已证明的字段/身份/调用者表述，不抹除仍在开放的 runtime 问题。
- 隔离证据：`E127`（MinDirection/Direction/heading/静态 MapWindow placement/portal 语义）；不共享修改、不重算其断言，亦不重开其残余题。
- 现代基线：`W015`、`W018`；本轮记录六个快照哈希但不冻结。

## H. 只读边界与可复跑产物

### H1. 复跑命令与结果

```powershell
node --check gayax-web/scripts/verify-e129-map-residuals.mjs
node gayax-web/scripts/verify-e129-map-residuals.mjs --write
node gayax-web/scripts/verify-e129-map-residuals.mjs --write
node gayax-web/scripts/verify-e129-map-residuals.mjs
```

- `node --check`：退出码 `0`。
- 两次 `--write`：退出码均 `0`；`364/364`、0 failed、364 unique IDs；stdout 均 `2,605 B`、SHA-256 `fee6866f09f406aa758eab08103ce51fa9ad1e1a181cdc59e60084be2dadb55a`，逐字节一致；两次 stderr 均 `0 B`。
- 无参数回读：退出码 `0`、stdout `2,608 B`、SHA-256 `262037dab00c7d777a3e2137872fa91eb1076a7a9510af5f8df5361ca2745787`、stderr `0 B`；`mode=readback`、`checked=6`、`matched=6`、`mismatches=[]`、`unexpectedEntries=[]`、`expectedNonRegularEntries=[]`、`missingExpectedEntries=[]`；输出目录仅有六个常规文件。
- 断言总数覆盖 15 个代码区间、117 raw/30 call/1 string anchor、8 个早期 ID、10 条 lifecycle fixture、4 条 dispatch fixture、3 条 noImage fixture、child lookup probes、6 条 `UseMinimapExt` fixture、3 条 producer/3 条 consumer record fixture、12 lookup/3 OOB tier fixture、6 文件写入/目录形状与 manifest 自排除约束。
- `manifest.json` 自排除，包含脚本与其余四份 JSON 的路径/字节/行/SHA-256，并绑定三个 canonical 输入与两个工作区输入；`evidence.json` 不含 manifest 哈希。

### H2. 只读边界

- 本轮证据生成器实际写点只有 `gayax-web/scripts/verify-e129-map-residuals.mjs` 及 `gayax-web/output/reverse-e129-map-residuals/` 六份 JSON；本报告为唯一额外文档产物。
- 未修改客户端二进制、`uidata.grs`、INI、语言/消息文件、原归档、产品 runtime 源码、W018、E126/E127/E123 文件、共享索引/CSV/scorecard 或 Git。
- 未进行网络访问、SSH、VM 启动/客户机执行、GUI 交互、实时数据库执行、抓包或客户端加载。

### H3. 产物表

| 产物 | 字节 | 行 | SHA-256 |
|---|---:|---:|---|
| `gayax-web/scripts/verify-e129-map-residuals.mjs` | 102,620 | 2,807 | `1474ff7f73c9ee53b69db25ce395b99114b29e6f8a42be0f899a25123cfeb54e` |
| `gayax-web/output/reverse-e129-map-residuals/dual-track-gap.json` | 35,679 | 1,164 | `675338405dbd1c89f2a9717269bb11c4db04c038332d1d70445d604d81861210` |
| `gayax-web/output/reverse-e129-map-residuals/evidence.json` | 122,380 | 4,347 | `44f596d6a1fca20b94c3092d43b676aa85107aea63bd0abda21a39ce82c7057c` |
| `gayax-web/output/reverse-e129-map-residuals/manifest.json` | 4,803 | 135 | `506850b9cf2e9a5a8e283577aef1b3c1696799c32442ba003d29d3e3e79dbdba` |
| `gayax-web/output/reverse-e129-map-residuals/map-lifecycle-fixtures.json` | 17,853 | 726 | `b2716ba42ac33b596d407089160fd2c312c40666b9b9c188cde49dc6813697f1` |
| `gayax-web/output/reverse-e129-map-residuals/map-residual-contract.json` | 12,601 | 420 | `34b2b1b09c4c91543c11f20dea4506b64b056410ce12e64b54f413688a6052f9` |
| `gayax-web/output/reverse-e129-map-residuals/tier-ext-contract.json` | 25,560 | 1,001 | `7f05d2c0c3037e0022f4ad64f210b627aabcfbae9c32c0494cb74a13f22158a8` |
