# RR-06-E127：NuCtrMap `+0xec`、槽写者与 `MinDirection` 方向帧/消费者静态闭环

- 证据编号：`E127`；轮次：`81`；路线：`RR-06`；关联路线：`RR-07`
- 日期：`2026-12-18`；状态：`static-contract-closed-runtime-open`
- 范围：只读解析 canonical `gayax.bin`、`uidata.grs`，复核 `Direction.png`、`DirectionWidget`/`MinDirection`、`NuCtrMap` 槽写者与方向生产者锚点、512 宽节流门、`MapWindow`/MinDirection 放置链。
- 断言：`518/518` 通过（`0 failed`、`518` 个唯一 ID）。连续两次 `--write` 均 `518/518`，stdout 各 `2,014 B` 且逐字节一致、stderr 均为空；无参数回读为 `mode=readback`、`checked=5`、`matched=5`、`mismatches=[]`、`unexpectedEntries=[]`，五份 JSON 在双写和回读前后字节/哈希不变。
- 边界：本轮未联网、未 SSH、未启动 VM/GUI、未加载或执行客户端，未修改产品代码、共享索引、CSV、scorecard、原资源、E126 产物或 Git；x87 控制字、未初始化槽实值、生产者动态槽谓词、下游裁剪/像素与纹理效果保持开放。

## 证据分级

| 级别 | 本轮闭合内容 |
|---|---|
| A | 冻结输入哈希、PE32/i386、25 个代码区间摘要、7 个浮点常量、90 个 raw anchor、36 个 call anchor、2 个 string anchor、4 个 vtable/26 个槽、11 组 dword 引用、485 个导入、BSS 判定、`/Direction.png` GRS/PNG 字节及 137 条纯数据夹具。 |
| B | 由 x86/x87 控制流推定的合同：量化/缓存顺序、源矩形掩码异常、布局对齐模式、可见性/失效转发、`MinDirection` 生命周期与朝向分发、槽写者更新/跳过/故障路径、节流回调与 `MapWindow` 放置链。 |
| C | 运行态未观察：x87 precision control、`NuCtrMap` 角度槽初值、方向生产者动态槽与分支语义、越界槽可达性、异常源矩形/超大 frame 的下游渲染、HUD/owner 生命周期、纹理与最终像素。 |

## 结论摘要

- **方向帧链闭合**：`DirectionWidget` vtable `0x006729c0`；量化器将原始有符号 dword 按无符号 32 位零扩展为 `2^32+n`，乘 `f32(1/15)`、`floor`、`_ftol`，仅把 frame `24` 重映射为 `0`；缓存 `+0x9c` 变化时先写 cache 再调用 vtable `+0x64(0)`；图像偏移固定 `frame*20`，atlas 为 `480×20`。弧度夹具得到 `0→0、π/6→2、π/4→3、π/2→6、π→12、3π/2→17、2π→0、-0.1→286331167`。
- **源矩形存在确定性的机器语义异常**：`0x004eda83` 是 `mov edi, ebx`，输出 `top` 取到 `y>0` 掩码 `-1`，而 `y2=min(20, y1+h)` 仍以 clamp 后的 `y1` 为基；正值 `y` 会得到 `top=-1` 且 `height` 多 1。默认 null 路径仍为 `(0,0,480,20)`。
- **共享布局入口只识别 `-1/-2/-3`**：`0x004e7b00` 被 37 个 vtable 指针复用；`-1` 为中心、`-2` 为零、`-3` 为远端，其他所有值（含正数与 `< -3`）直接作为原始 x/y 透传，而非回落到参考尺寸。之后统一调用 `0x004c14b0`，其下游布局效果单列残余。
- **`MinDirection` 生命周期闭合**：vtable `0x00673d44`、构造尺寸 `480×20`，构造器不初始化 `+0x50`；setup 构造 `0xa0` DirectionWidget 与 `0x148` 图像对象（`uidata\Direction.png`，mode `1`），以 child id `4` 挂接，将子控件设为 `20×20` 并清 frame，最终写入 `+0x04/+0x4c/+0x50`。
- **朝向分发语义固定**：`heading/100` 的 x87 C3=1（`heading==100` 或 NaN）跳过转换与全部 setter；其余以 `trunc(f32(heading)*180/PI_F32)` 写入 `ebx`，仅在 `HUD+0x198` 非空时依次调用 `0x00549930(HUD+0x198)`、`0x00549930(HUD+0x19c)`、`0x00541860(HUD+0x1a0)`。
- **`NuCtrMap` 槽布局与写者闭合**：vtable `0x006709fc`；构造器只清 10 个 X（`+0x78`）与 10 个 Y（`+0xa0`），保留第三组 10 个 dword（`+0xc8..+0xef`）；slot 9 为 `x+0x9c/y+0xc4/raw+0xec`，无边界检查，slot 10 会覆盖 Y0、第三槽 0 与 `+0xf0`。写者 `0x00517670` 先经 `[incoming ECX+4]`、id `1` 查 `0x004e74a0`；x87 64-bit 精度模型下 `1e20`、`2^68` 仍走更新，只有两侧都舍入为零的 `2^69` 走 angle-only。
- **节流回调与放置链闭合**：宽度 `512` 时按 pre-increment counter `%10==0` 触发 `0x004d84b0` 并提前返回；其余宽度清 counter 后继续主绘制。回调 X/Y 都使用 `halfWidth=trunc(width/2)`，Y 不使用 `halfHeight`。`MapWindow` 位置 setter 先写 `+0xa4/+0xa8/+0xac`，再按 child/visibility 转发；relayout 重复 child `+0xa0` 放置并返回 `1`。
- **`Direction.png` 字节闭合**：GRS offset `1,565,095`，stored `18,157 B`，decoded `18,147 B`，SHA-256 `b4d0785c...`，`480×20`、8-bit RGBA、interlace `0`，7 个 chunk 均通过边界与 CRC。

## 关键纠偏（先读）

| 编号 | 易错点 | 本轮字节级结论 |
|---|---|---|
| C1 | 把槽写者 ±15 当成普通 f32 容差过滤，或认为范围内变化会跳过 x/y | 四个差值以 x87 extended 对 f32 输入求值；普通有限值 `x+15-old>0` 或 `x-15-old<0` 均会更新，范围内移动也写 x/y/angle。`1e20` 与 `2^68` 仍更新，`2^69` 才四条全零并 angle-only。 |
| C2 | 从“意图”把源矩形写成 `[max(0,x),max(0,y),...]` | `0x004eda83` 为 `mov edi, ebx`，`EDI` 是 `y>0` 掩码而非 `y1`；输出 `top=-1` 且 `height=y2+1`，而 `y2` 仍用 clamp 后 `y1`。 |
| C3 | 认为节流回调 Y 使用 `halfHeight` | 回调第二次加载 `[esp+0x24]`，仍是 `halfWidth`。`512×400` 得 `(346,446)`，非 `(346,390)`；`141×146` 得 `(160,260)`，非 `(160,263)`。 |
| C4 | 认为布局入口对正参数回落到参考尺寸，或只把参数当“模式” | `jge`/`jne` 直接跳过特殊分支，仅 `-1/-2/-3` 为控制哨兵；其余值原样透传，`(7,1)→(7,1)`、`(-4,-5)→(-4,-5)`，不是 `(123,45)`。 |
| C5 | 认为只有 `100` 是哨兵，NaN 会进入 `_ftol` | `fdiv 100` 后只测 C3；`100` 与 unordered NaN 都跳过 flag 写、转换和三次 setter。HUD `+0x198` 为空则后续两次也都不调用。 |
| C6 | 假设角度度数会归一化、取模或对负数有下界保护 | quantizer 将 raw dword 零扩展进 qword；只有 `raw==24→0`，没有 mod 24 或 clamp。`-5→286331167`，`360..374→0`，`375→25`，`720→48`。 |
| C7 | 认为只存在 0..8 九槽，或构造器统一清空 30 个槽 | slot 9 被生产者显式写入，角度槽 `+0xec` 可写；slot 10 直接覆盖相邻字段。`NuCtrMap` 构造器不碰 `+0xc8..+0xef`，旧值保留。 |
| C8 | 把 frame cache 更新顺序写成“先失效再写 cache” | `0x004edb8b` 先比较，不同时先把新 frame 存入 `+0x9c`，再 `call [vtable+0x64](0)`；相同则无写无调用。 |
| C9 | 假设 setter 在写状态前完成所有空指针检查 | slot 更新路径先写 x/y/angle 再在 `0x00517706` 解引用 owner；节流完整入口在 `0x004d84c1` 直接读 owner+0x78；`MinDirection+0x50` 在 setup 前未初始化；HUD 第 2/3 setter 无前置空检查。 |
| C10 | 把方向生产者动态调用锚点扩写成完整 slot 语义 | 已闭合 `0x47be30→0x48adb0` 与 8 个写者调用/共享汇合/显式 slot 8/9；动态 slot 值与分支谓词仍未提升为玩法语义（`E127-R03`）。 |

## A. 冻结输入、PE32 与证据面

### A1. 冻结输入

| 输入 | 字节 | SHA-256 |
|---|---:|---|
| `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin` | 4,337,664 | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` |
| `Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936/uidata.grs` | 15,916,169 | `ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c` |

### A2. PE32、导入与 BSS

- `gayax.bin`：PE32、`i386`（`0x014c`）、imageBase `0x00400000`，5 个 section：`.text/.rdata/.data/.data1/.rsrc`。
- 导入表共 **485** 项、**15** 个模块。`MSVCRT.dll!floor` hint `597`，IAT `0x0066e3ac`（raw `eed43e00`），间接调用 `0x004edb76: ff15ace36600`；`MSVCRT.dll!_ftol` hint `241`，IAT `0x0066e2c8`（raw `a2d23e00`），thunk `0x0059598c: ff25c8e26600`。
- `.data` virtual `0x007ef000`，RVA virtual size `0x000d4914`、raw size `0x00026000`；raw 终止 RVA `0x00415000`，virtual 终止 RVA `0x004c3914`。`PI_F32` 位于 `0x008c0d24`、`PI_HALF_F32` 位于 `0x008c0d1c`，均落入零填充 BSS、不可文件回读；模型期望 bits 分别为 `0x40490fdb`、`0x3fc90fdb`。`0x005bbff0`/`0x005bc010` 的指针表项 `0x007fbdc8/0x007fbdcc` 指向上述两地址。
- `uidata.grs`：magic `GAYAX GAME RESOURCE STORAGE v0.1`、version `0`、root `/uidata`、root hash `c0df0bdaabe36d2d327788d13db5fbb6`、108 项、directory offset `73`、data offset `4,469`、declared length `15,911,700`、绝对末尾 `15,916,169`。

### A3. 数值常量

| 名称 | 地址 | 原始字节 | 值 |
|---|---|---|---:|
| `quantizerScale` | `0x00672a74` | `8988883d` | `0.06666667014360428`（`f32(1/15)`） |
| `slotToleranceHalfSpan` | `0x0067371c` | `00007041` | `15` |
| `headingSentinelDivisor` | `0x007ffad0` | `0000c842` | `100` |
| `headingDegrees` | `0x0066e8dc` | `00003443` | `180` |
| `piQuarterMultiplier` | `0x0067dac8` | `00008040` | `4` |
| `piHalfMultiplier` | `0x0067cb38` | `0000003f` | `0.5` |
| `oneDouble` | `0x0067dad0` | `000000000000f03f` | `1.0` |

### A4. 25 个冻结代码区间

19 个 `function` 与 6 个 `instruction-anchored-block`：

| 区间名 | 类型 | 地址范围 | 字节 | SHA-256 |
|---|---|---|---:|---|
| `nu_ctr_map_ctor` | function | `0x004d71b0..0x004d7257` | 167 | `62330e078466b44193a380852419bfb19077e84a312e6ba667aa0b4e33ae7cc5` |
| `direction_producer` | function | `0x0048adb0..0x0048b2b8` | 1,288 | `1a87e69db7f5fed86c3c392b7517fc9b4be42951fa84817633ffc6396bcb9730` |
| `slot_writer` | function | `0x00517670..0x00517721` | 177 | `d44903a4c2a3023e067fd704e5cf4f6309305bde65f4d1f9a3fb72fe156ee4a8` |
| `direction_ctor` | function | `0x004ed980..0x004ed9c7` | 71 | `ff2e60ce32e8cc6ce24e7aaa8f1a016700f58f24b78b87ad1b8f78a6c5188405` |
| `direction_dtor` | function | `0x004ed9d0..0x004ed9f4` | 36 | `8a00ad3b1a8b142e1c1c33cde30ac315b83cecd668e4a0efa3cfed430463c6d2` |
| `direction_visibility` | function | `0x004eda00..0x004eda36` | 54 | `17318328fb5b75c763edde0ad82ff91e683645097de2a118744ce09b97b22bb6` |
| `direction_source_rect` | instruction-anchored-block | `0x004eda40..0x004edb2e` | 238 | `b1aee35a4d9e78539d14a1f05193f53a84eee7ce91b16d4979a7bffbce310051` |
| `direction_invalidate` | instruction-anchored-block | `0x004edb30..0x004edb4f` | 31 | `2fc574c83840002f52d53580f5c3eba89d754b176c2d8c90bd06045815859117` |
| `direction_frame_quantizer` | function | `0x004edb50..0x004edba9` | 89 | `162cd4f4f003f9d29d59579c795707bd3d1592afae2d5dbb0405af4be43b5e2b` |
| `direction_frame_offset` | function | `0x004edbb0..0x004edbbf` | 15 | `ddbfc1ec64d5faab7c73829d90c896548ccd23887f0b0b5a7f2865d4d0782a46` |
| `layout_align` | instruction-anchored-block | `0x004e7b00..0x004e7b9c` | 156 | `abf69368272da4a2cf447c577c085460f948d20368f616e376d246ae76f1907c` |
| `layout_size_setter` | function | `0x004e7ba0..0x004e7bc3` | 35 | `a3660664a94afd8f5333747d12a06a9caab0208d40e58c93c26247955305892a` |
| `layout_invalidate_forward` | function | `0x004e7c80..0x004e7ca9` | 41 | `0492cf99b00e91385160843d86fd649a61936e7589b2473c435f62845adb8be4` |
| `map_window_invalidate_forward` | function | `0x004eec00..0x004eec1c` | 28 | `789181f80567250b5b40cfc4806b64a0926f57c73eb2ee52bb141f48cabd06f4` |
| `map_window_relayout` | function | `0x004eec20..0x004eeccf` | 175 | `c53f25e60848c4032e26033db78d67788a214c5af7904d5d6c71d9e15777e9e0` |
| `map_window_position_setter` | function | `0x004eecd0..0x004eed38` | 104 | `c8e9d97b2d9020d74039deeb75968bda40d05d3661917be769548ae63d103e6e` |
| `min_direction_ctor` | function | `0x005416e0..0x00541713` | 51 | `91057c906752e6b2ba26e020c026510eabb06845b353cd1ea2da432329b42230` |
| `min_direction_dtor` | function | `0x00541720..0x00541744` | 36 | `5dbff5177cf06172b550880c785cba3454cc0fa8bdf04449d398b4093fb716ee` |
| `min_direction_setup` | function | `0x00541750..0x00541855` | 261 | `b9bc5ce81334fc75811cc69b95581e113dcdcdc5c4efcac84edc0a83583ca3bf` |
| `min_direction_setter` | function | `0x00541860..0x00541870` | 16 | `367234e8bac9d455b59f262509cd20e35343030b32387ff264f616cac0144fe1` |
| `pi_initializer` | instruction-anchored-block | `0x005bbff0..0x005bc007` | 23 | `e4c9489d73dc937ebafde21495304f97fc602d176556be1b411b7df667f3fed1` |
| `pi_half_initializer` | instruction-anchored-block | `0x005bc010..0x005bc023` | 19 | `e0edabacc7f3cc48d65db7953dd266e8431753863c54d86c9df4d64a2a7c15b5` |
| `heading_direction_dispatch` | instruction-anchored-block | `0x0047bacb..0x0047bb59` | 142 | `1ea9879a5b99f8d5957bf9a4f20eeadbe75393cab683cc6ad130837278064d1e` |
| `nu_ctr_map_draw` | function | `0x004d7400..0x004d848e` | 4,238 | `18c29af648f9da5f2a728ec6ad8bdfbb5b106016d874703bae0b094ece38341f` |
| `nu_ctr_map_throttled_draw` | function | `0x004d84b0..0x004d8d30` | 2,176 | `bf2b1413c4fead5388680983f2141f37e82687a11108e12b161ca841d4f203da` |

### A5. Vtable、dword 引用与字符串

- `DirectionWidget=0x006729c0`：`+0x64=0x004edb30`（invalidate）、`+0x68=0x004e7ba0`（size）、`+0x6c=0x004eda40`（source rect）、`+0x70=0x004eda00`（visibility）、`+0x90=0x004e7c80`（layout invalidate）、`+0xb0=0x004e7b00`（layout）。
- `MapWindow=0x00672c94`：`+0x64=0x004e7ab0`、`+0x70=0x004eec20`、`+0x90=0x004eec00`、`+0xb0=0x004e7b00`。
- `MinDirection=0x00673d44`；`NuCtrMap=0x006709fc`：`+0x5c=0x004d7400`、`+0x64=0x004c4e60`、`+0xb0=0x004d9520`。
- `0x004e7b00` 在 37 个 vtable 指针位置出现（首项 `0x00671ab4`、末项 `0x0067347c`，表项间隔为 `0xb4/0xb8/0xbc/0xc0`）；`0x004e7b8f` 的调用锚点为 `0x004c14b0`。`0x004edb30/0x004eda40` 分别仅在 `0x00672a24/0x00672a2c` 有一个 dword 指针引用；`0x004edbb0`、`0x004eecd0` 无数据段指针引用。
- 字符串：`0x00805e30 = "MinDirection"`，`0x00805e40 = "uidata\\Direction.png"`。

## B. `Direction.png`、量化器与方向帧

### B1. 资产与接线

`/Direction.png` 在 `uidata.grs`：offset `1,565,095`，stored `18,157 B`，decoded `18,147 B`，SHA-256 `b4d0785cab77c8b3319626e278c9b21b07ddfa404c8f4d9f92d641e5402779a4`；PNG 为 `480×20`、bit depth `8`、color type `6`（RGBA）、interlace `0`。chunk 顺序与边界：

| chunk | offset | length |
|---|---:|---:|
| `IHDR` | 8 | 13 |
| `pHYs` | 33 | 9 |
| `iCCP` | 54 | 2,637 |
| `gAMA` | 2,703 | 4 |
| `cHRM` | 2,719 | 32 |
| `IDAT` | 2,763 | 15,360 |
| `IEND` | 18,135 | 0 |

代码路径 `uidata\Direction.png`（字符串 `0x00805e40`）在 setup 中以 mode `1` 构造图像对象；DirectionWidget 子控件被设为 `20×20`，因此 480 宽 atlas 可容纳 24 个 20-pixel 帧位。

### B2. 量化器、cache 与 frame offset

- quantizer `0x004edb50`：参数 dword 从 `[esp+0xc]`（`sub esp,8` 后）复制到 `[esp+0]`，高 dword `[esp+4]=0`，`fild qword` 因而将负 dword 变成 `2^32+n`；乘 `f32(1/15)`，`MSVCRT!floor`，`_ftol` 后得到整数。
- 唯一特判：`frame == 24` → `0`；其他 frame 原样保留。缓存字段 `+0x9c`：不同时先写入新 frame，再调用 `[vtable+0x64](0)`；相同时无副作用。
- `0x004edbb0` 计算 `frame * 20`（`lea eax,[eax+eax*4]; shl eax,2`）。frame `24` 已被归一为 `0`，但 `25..47` 不被 clamp，`48+` 直接越出 480 宽 atlas。夹具：`0→0、23→460、24→0、25→500、47→940、48→960、720→14400`。
- 26 个 raw-angle 夹具包含边界：`0→0、14→0、15→1、29→1、30→2、344→22、345→23、359→23、360→0、374→0、375→25、390→26、719→47、720→48、2^31→143165584、2^32-1→286331167`。

### B3. 源矩形精确公式与异常

显式输入时，机器输出为：

```text
x1 = max(0, x)
y1 = max(0, y)
yMask = (y > 0) ? -1 : 0
x2 = min(480, x + width)
y2 = min(20, y1 + height)
output = (left=x1, top=yMask, width=x2-x1, height=y2-yMask)
```

关键字节 `0x004eda83: 8bfb` 是 `mov edi, ebx`（把 `yMask` 存入 `top`），不是 `mov edi, ebp`；`0x004edaa6: 2bd6/2bc7` 再以 `yMask` 计算 height。null 输入仍输出默认 `(0,0,480,20)`。夹具：

| 输入 `(x,y,w,h)` | 输出 `(left,top,width,height)` |
|---|---|
| `null` | `(0,0,480,20)` |
| `(-7,-3,480,20)` | `(0,0,473,20)` |
| `(10,5,20,10)` | `(10,-1,20,16)` |
| `(0,10,480,30)` | `(0,-1,480,21)` |
| `(460,0,40,20)` | `(460,0,20,20)` |
| `(500,30,10,10)` | `(500,-1,-20,21)` |
| `(0,-4,100,10)` | `(0,0,100,10)` |

### B4. 布局入口 `0x004e7b00`

- 入口读取 `modeX`（`[esp+4]`）与 `modeY`（`[esp+8]`），从 `[this+0x2c]+0x60/+0x64` 取参考宽高，从 `[this+0x18/+0x1c]` 取自宽高；`half(v)=trunc(signed32(v)/2)`。
- `-1`：`(half(refX)-half(selfW), half(refY)-half(selfH))`；`-2`：`(0,0)`；`-3`：`(refX-selfW, refY-selfH)`。
- 其他值（正数、0、`<=-4`）不进入特殊算术，原寄存器参数直接作为 x/y 坐标向下传递；`7,1` 得 `(7,1)`，不是参考尺寸 `(123,45)`。随后在 `0x004e7b8f` 调用 `0x004c14b0`。
- 代表性夹具：偶数中心 `(480,20)/(20,20)→(230,0)`；远端 `→(460,0)`；负奇数中心 `(-5,-9)/(-3,-5)→(-1,-2)`；远端负值为 `(-2,-4)`。
- 注意：由于 `-1/-2/-3` 被截获为对齐哨兵，若某个调用者把坐标本身算成这三个值，会触发对齐分支而非直接坐标透传；下游 `0x004c14b0` 的完整布局效果保留为 `E127-R11`。

### B5. 可见性、失效与生命周期

- `0x004eda00`：先用 `receiver=[this+0x2c]`、参数 `[this+0x0c]` 与完整 visible dword 调 `0x004c2540`；仅当 `visible & 0xff != 0` 才依次调 vtable `+0x98`、vtable `+0x58(1)`，并将 `bl` 写入 `[this+0x78]`（单字节）。返回值恒为 `1`。
- `0x004edb30`：先 `0x004e7ab0(this, argument)`，再 `0x004c2650(ECX=[this+0x2c], argument=[this+0x0c])`，返回 `1`。
- DirectionWidget ctor 写 vtable `0x006729c0` 与 `+0x9c=0`；dtor 重写 vtable、调 base `0x004e7130`，并在析构 flag `&1` 时走入释放路径。

## C. `MinDirection` 生命周期与玩家朝向分发

### C1. 构造、析构与 setup

- ctor `0x005416e0`：vtable `0x00673d44`，尺寸 `+0x3c=480`、`+0x40=20`，清零 `+0x34/+0x38/+0x48/+0x4c`；**不写 `+0x50`**（字节锚点及脚本均确认）。dtor 重写 vtable 并走 base `0x0050d070`/条件释放 `0x00595980`。
- setup `0x00541750` 的已锚定调用序列：

```text
parent vcall [vtable+0x1c]
0x00595970(0xa0) -> 0x004ed980: DirectionWidget, rect 480x20, tag 0x5c
0x00595970(0x148) -> 0x004ba9e0: Image(uidata\Direction.png, mode 1)
0x004c3690: register child id 4
0x004e7ba0 (vtable+0x68): set DirectionWidget size 20x20
0x004edb30 (vtable+0x64): clear frame to 0
write MinDirection +0x04/+0x4c/+0x50
```

setup 后 DirectionWidget `+0x20` 指向图像对象，子对象引用计数加一（`+0x24/+0x28=0`）；`+0x04`、`+0x50` 指向 DirectionWidget，`+0x4c` 指向图像对象。`0x005417b5→0x004ed980`、`0x005417db→0x004ba9e0`、`0x005417f1→0x004c3690` 均有 call anchor。

### C2. Setter 与空存储风险

- `0x00541860`：`receiver=[this+0x50]`，把 raw signed angle 作为参数传给 `0x004edb50`，返回 frame。
- 若 `[this+0x50]==null`，quantizer 仍会完成浮点运算，随后在 `0x004edb8b` 的 cache 读取 `mov ecx,[esi+0x9c]` 触发空指针；这是静态可证的 `E127-R08` 风险，不声称任何 live 路径一定触发。

### C3. `heading/100` 哨兵与角度转换

- `0x0047bacb` 先 `fld [ecx+0x18]`、`fdiv [0x007ffad0]=100`、`fnstsw ax; test ah,0x40; jne`：C3=1 在相等与 unordered 两种情形均成立，因此 `heading==100` 与 NaN 均跳过 `[esp+0x2c]=1` 的 flag 写、后续转换和所有 setter。
- 非哨兵路径：`trunc(f32(heading)*180/PI_F32)`；`0x0047baef` 的 call anchor 指向 `_ftol` thunk `0x0059598c`，`PI_F32` 来自运行时 BSS `0x008c0d24`。
- 转换结果传给 `0x00549930` 两次、`0x00541860` 一次；`0x00541860` 属于 MinDirection 链，`0x00549930` 是同字节兄弟 setter（均为 `mov ecx,[ecx+0x50]; call ...` 形态），但语义身份不强行命名。

### C4. 朝向夹具与 HUD 空路径

| 输入弧度 | angle code | MinDirection frame | 结果 |
|---:|---:|---:|---|
| `0` | 0 | 0 | 三次 setter |
| `π/6` | 30 | 2 | 三次 setter |
| `π/4` | 45 | 3 | 三次 setter |
| `π/2` | 90 | 6 | 三次 setter |
| `π` | 180 | 12 | 三次 setter |
| `3π/2` | 269 | 17 | f32 π 舍入导致 269 |
| `2π` | 360 | 0 | `raw 360→24→0` |
| `-0.1` | -5 | 286331167 | 负 dword 零扩展 |
| `100` / NaN | — | — | 哨兵，零次调用、flag 不写 |

HUD 分发：`HUD=0x0083af34`；`HUD==null` 或 `[HUD+0x198]==null` 时三次调用全跳过；`[HUD+0x198]` 非空而 `[HUD+0x19c]==null` 时完成第 1 次后在第 2 次 setter 入口故障；`[HUD+0x1a0]==null` 时完成前两次后在第 3 次入口故障。夹具显式覆盖这四种路径。

## D. `NuCtrMap`、`+0xec` 与槽写者

### D1. 构造与字段布局

`0x004d71b0` 构造 `NuCtrMap`，vtable `0x006709fc`；分配对象中的字段：

| 偏移 | 内容 | 构造结果 |
|---|---|---|
| `+0x78..+0x9f` | X 槽 `[0..9]`（slot i: `+0x78+4i`） | 10 个 dword 全清 0 |
| `+0xa0..+0xc7` | Y 槽 `[0..9]`（slot i: `+0xa0+4i`） | 10 个 dword 全清 0 |
| `+0xc8..+0xef` | 第三组 dword `[0..9]`（结构上称 angle 槽） | **不清零，保持调用前内存内容** |
| `+0xf0` | 标量/指针位 | 0 |
| `+0xf4` | float | `0x3f800000` (`1.0f`) |
| `+0xf8/+0xfc/+0x100` | 扩展记录/索引/计数 | 0 |
| `+0x104/+0x108` | flags/tier | 1/1 |

构造还清零全局 `0x00836b10/14/18/1c/20`。slot 9 的写入偏移是 `x+0x9c / y+0xc4 / raw+0xec`；slot 10 没有边界检查，依次写 `x+0xa0`（覆盖 Y0）、`y+0xc8`（覆盖第三槽 0）、`raw+0xf0`（覆盖标量）。负索引同样直接进入 scaled addressing。

### D2. 写者 `0x00517670` 与 x87 语义

- 入口先用 `ECX=[incoming ECX+0x04]`、id `1` 调用 `0x004e74a0`（call anchor `0x00517676→0x004e74a0`）；lookup 为空直接返回且不写槽；非空对象用作 `NuCtrMap`。
- 四个 stack 参数依次为 `x, y, angle, slot`。代码以 `fld`/`fadd`/`fsub` 在 x87 extended 中比较 `x+15-oldX`、`x-15-oldX`、`y+15-oldY`、`y-15-oldY`，并假设默认 64-bit significand：
  - `xPlus` ordered 且 `>0` → update；
  - `xMinus` unordered 或 `<0` → update；
  - Y 同理；任一命中即走更新。
- 更新路径：写 x/y 与首次 angle → 读 `[NuCtrMap+0x2c]`；若空，在 `0x00517706` 读 `[owner+0x78]` 触发空指针，此时 x/y 与首次 angle 写入已经完成；owner 非空且 byte `[owner+0x78]!=0` 才调 `[vtable+0x64](0)` → 再写一次 angle。
- skip 路径：仅写 angle 一次，完全不触碰 owner。lookup 失败则完全无写。
- `1e20` 与 `2^68` 的 x87 舍入结果：
  - `1e20`：四比较 `(+1,-1,+1,-1)` → update；
  - `2^68`：`xPlus=0, xMinus=-1`（lower-binade 非对称舍入）→ update；
  - `2^69`：四个比较全 `0` → angle-only。
- 12 个 slot 夹具覆盖正常/范围外、`1e20`、`2^68`、`2^69`、NaN、隐藏 owner、lookup 失败、slot9、slot10、更新路径空 owner、skip 路径空 owner；`withinTolerance` 输入 `(100,200)` 仍更新并写 angle 两次，推翻“容差内位移被抑制”的直觉。

### D3. `+0xec` 消费

- 方向生产者锚点中 slot 9 的两次调用（`0x0048b1f0/0x0048b212`）分别加载 `[HUD+0xf4]`/`[HUD+0xf8]` 接收对象，并把第三个 stack 参数传给写者；写者落到结构上的第三组 dword 槽 9，即 offset `+0xec`。
- 节流绘制回调在 `0x004d8d0a` 读取 `[obj+0xec]`，作为第三参数传给 `0x004eecd0`，后者把它原样写入 `MapWindow+0xac`。该值不直接传入 child `+0xb0`，其下游玩法命名与消费者未完全枚举，保留 `E127-R02`。

## E. 方向生产者、节流绘制与窗口放置

### E1. 方向生产者 `0x0048adb0`

- 入口 call anchor：`0x0047be30→0x0048adb0`。
- 冻结区间内有 8 个指向 `0x00517670` 的调用点：3 个动态 slot 调用、3 个显式 slot `8` 调用、2 个显式 slot `9` 调用。
- 动态调用：`0x0048b022` 的原始 push 形态 `edx/edi/ebx/eax`；`0x0048b05b` 为 `edi/ebx/ebx/ebx`；`0x0048b078` 是共享汇合点，既有 `0x0048b043` 分支的 `edx/edi/ebx/eax`，也有 `0x0048b074` fall-through 的 `edi/ebx/ebx/ebx`。slot 8 的 `0x0048b1a3` 同样由 `0x0048b165` 分支（`edi/ebx/eax`）与零参数 fall-through 汇合；slot 9 使用独立两处 `push 9`。
- 这些字节锚点证明调用图、显式 slot 8/9 和操作数来源；未把 `0x0048adb0` 的动态 slot 值、分支谓词或 slot `0..8` 的玩家/目标/传送门语义冒充为已闭合，保留 `E127-R03`。

### E2. 主绘制的 512 宽节流门

- `0x004d742c` 比较 `[esi+0x18]==0x200`；不等时跳至 `0x004d747b` 将 `0x00836b24` 清 0 并继续主绘制。
- 等于 512 时读取旧 counter，使用 `idiv 10` 取余前值，再 `inc` 写回；只有余数 `0` 才调 `0x004d84b0` 并返回其返回值，否则 `xor al,al` 返回 `0`。21 帧序列在旧值 `0/10/20` 触发，写回值依次 `1/11/21`。

### E3. 节流回调坐标

- `0x004d84b0` 入口先把 `owner=[obj+0x2c]`；`0x004d84c1` 立即读 `byte [owner+0x78]`，因此完整入口在 owner 为空时尚未到达回调就会崩溃。回调自身对 owner 为空有 skip setter 分支，但这不是安全入口保证。
- `0x004d84f6..` 计算 `halfWidth=trunc(width/2)` 与 `halfHeight=trunc(height/2)`；`0x004d8cf2..` 的 X/Y 都使用 `[esp+0x24]`（`halfWidth`）：

```text
x = baseX - deltaX - 10 + halfWidth
y = baseY - deltaY - 10 + halfWidth
arg3 = raw dword [obj+0xec]
setter = [obj+0x2c] -> 0x004eecd0(x, y, arg3)
```

| 输入（宽×高，base，delta） | 输出 `(x,y)` | `halfWidth / halfHeight` | 若误用 halfHeight 的 Y |
|---|---:|---:|---:|
| `512×512，(100,200)，(0,0)` | `(346,446)` | `256 / 256` | 446 |
| `512×400，(100,200)，(0,0)` | `(346,446)` | `256 / 200` | 390 |
| `141×146，(100,200)，(0,0)` | `(160,260)` | `70 / 73` | 263 |
| `512×512，(100,200)，(-28,17)` | `(374,429)` | `256 / 256` | 429 |

### E4. `MapWindow` 放置链

- invalidate `0x004eec00`：先调 `0x004e7c80(this)`，再仅通知 child `+0x9c` 的 vtable `+0x90`；不触碰 child `+0xa0`。
- position setter `0x004eecd0`：无论 child/visibility 是否存在，先写 `window+0xa4=x`、`+0xa8=y`、`+0xac=argument3`；仅当 child `[+0xa0] != null` 且 byte `[window+0x78] != 0` 时，调用 child `+0xb0(window.x + x, window.y + y, 1)` 再调用 `+0x90()`。
- relayout `0x004eec20`：调用 `0x004e7190(this,visible)`，向 child `+0x9c/+0xa0` 转发 vtable `+0x70(visible)`；仅当 low byte visible 非零时：
  - child `+0x9c`：写 `+0x74=0x10`，调 `+0xb0(window.x-14, window.y-14, 1)`，再 `+0x90()`；
  - child `+0xa0`：调 `+0xb0(window.x + +0xa4, window.y + +0xa8, 1)`，再 `+0x90()`；
  - 始终返回 `1`。
- 集成夹具（`window=(100,200)`、`512×400` 节流回调、可见）：回调 `(346,446)`、`arg3=7001` → setter 存 `{a4:346,a8:446,ac:7001}` → child `+0xa0` 接收 `(446,646,1)`；relayout 再次给出相同 `(446,646,1)`。`visible=0x100` 夹具证明低字节门禁：base/child `+0x70` 收到完整 `0x100`，但位置块不执行。

## F. 残余、实现边界与写入范围

### F1. 残余风险

| 编号 | 级别 | 未闭合问题 | 当前证据边界 |
|---|---|---|---|
| `E127-R01` | B | 槽写者/朝向转换运行时 x87 precision-control 字是什么？ | 夹具假设默认 64-bit significand；`_controlfp` thunk `0x00595d68` 存在但未证明直接 `e8` 调用。 |
| `E127-R02` | B | `NuCtrMap+0xc8..+0xef` 初值、`+0xec` 语义及全部 reader 是什么？ | 构造保留与 slot 写者已证；`+0xec→MapWindow+0xac` 已锚定，live 值和语义命名未观测。 |
| `E127-R03` | B | 方向生产者动态 slot 值和精确分支谓词是什么？ | 8 个写者调用点、共享汇合与显式 slot 8/9 已锚定；动态分支语义未闭合。 |
| `E127-R04` | C | live caller 是否传入 `slot>=10` 或负 slot 导致相邻/越界破坏？ | 无范围检查且 slot 10 覆盖行为已证；可达性未 trace。 |
| `E127-R05` | C | frame `>=24`、负 heading 巨型 frame、`top=-1`/负宽高矩形的下游渲染结果？ | 只闭合静态裁剪/偏移算术；无 GUI、纹理或像素观测。 |
| `E127-R06` | B | 源矩形 `mov edi,ebx` 异常是否在 live 路径实际发生，或上游有补偿？ | 字节级输出已证；调用者与最终裁切未执行。 |
| `E127-R07` | B | 接近半整数度数的 exact x87 除法、`_ftol` 溢出/舍入模式与不同场景 heading 归一化？ | 代表性 f32 夹具闭合；FPU 模式及上游 live 输入未观测。 |
| `E127-R08` | C | HUD/owner/storage 的无保护空指针假设在 live 生命周期中是否总满足？ | 已定位 `0x00517706`、`0x004d84c1`、`+0x50` quantizer、`HUD+0x19c/+0x1a0` 与 `[this+0x2c]` 风险点，需运行态确认。 |
| `E127-R09` | C | 图像引用计数、析构释放链、纹理句柄、旋转/裁剪后的最终像素是否与静态链路一致？ | setup 挂接和 destructor 字节已记录；未做纹理/视觉测试。 |
| `E127-R10` | B | `MapWindow/Minimap` child 重绑与含高位 visibility 的 live 效果？ | 固定 child 指针与低字节门禁闭合；切换生命周期属 E129 边界。 |
| `E127-R11` | B | `0x004e7b00 → 0x004c14b0` 下游布局对象/子表与宽高扣减的完整效果？ | 计算侧和 call target `0x004c14b0` 已锚定；下游布局变更未纳入本轮冻结区间。 |

### F2. 给实现方的边界

1. **区分“原版复现”与“产品修正”**：源矩形 `top=-1`、frame `>23` 越界、负数 heading 零扩展、`slot>=10` 覆盖、`-1/-2/-3` 坐标哨兵碰撞都是已证静态控制流；若 Web 选择修正，应单列产品偏差与回归测试，不能同时宣称 1:1 复现。
2. **不要把 slot 精度/缓冲副作用照抄成安全 API**：写者可接受任意 slot，`NuCtrMap` 的第三组槽未被构造器初始化；上层必须显式限制 `0..9`、初始化 30 个 dword，并对 frame 进行范围验证。
3. **保持坐标/哨兵与回调宽度差异的可见性**：节流 Y 用 `halfWidth`；布局入口只对 `-1/-2/-3` 解释为对齐，其他值为原始坐标。
4. **未闭合项不得外推**：`+0xec` 的玩法命名、方向生产者动态 slot、x87 control word、`MapWindow+0xac` 下游消费、纹理与像素效果均需后续 runtime 或 E129 边界处理。

### F3. 写入与只读边界

- 生成器实际写入仅包括 `verify-e127-direction-minimap-consumers.mjs` 与输出目录五份 JSON；本报告为额外交付文档。
- 未修改客户端二进制、`uidata.grs`、原资源、产品 runtime 源码、共享索引/CSV/scorecard、E126 产物或 Git；未联网、SSH、VM/GUI、实时数据库、抓包或加载客户端。

## G. 可复跑验证与产物

```powershell
node --check gayax-web/scripts/verify-e127-direction-minimap-consumers.mjs
node gayax-web/scripts/verify-e127-direction-minimap-consumers.mjs --write
node gayax-web/scripts/verify-e127-direction-minimap-consumers.mjs --write
node gayax-web/scripts/verify-e127-direction-minimap-consumers.mjs
```

- `node --check`：退出码 `0`。
- 两次 `--write`：退出码均 `0`；`518/518`、`0 failed`、`518` unique IDs；stdout 均 `2,014 B` 且逐字节一致；两次 stderr 均为 `0 B`；五份 JSON 双写前后大小/哈希不变。
- 无参数回读：`mode=readback`、`checked=5`、`matched=5`、`mismatches=[]`、`unexpectedEntries=[]`、`expectedNonRegularEntries=[]`、`missingExpectedEntries=[]`；输出目录仅有五个常规文件。预置额外文件的 `--write` 探针退出 `1`，证明 unexpected-entry 门禁生效。
- `manifest.json` 自排除，记录脚本与其余四份 JSON 的路径、字节数、行数与 SHA-256，并绑定两个冻结输入；`evidence.json` 不含 manifest 哈希。

| 产物 | 字节 | 行 | SHA-256 |
|---|---:|---:|---|
| `gayax-web/scripts/verify-e127-direction-minimap-consumers.mjs` | 154,629 | 4,265 | `b2375a692d9562a982402bf233835f8760dd4ad83ccd8ac5922644c86d04a996` |
| `gayax-web/output/reverse-e127-direction-minimap-consumers/direction-frame-contract.json` | 63,261 | 2,224 | `02ad40b76ab0472e41ccb6c103ac6f4f9d78ec4c3ee18785d773150f02a84c7f` |
| `gayax-web/output/reverse-e127-direction-minimap-consumers/evidence.json` | 146,078 | 4,629 | `addec0e2b61f82926625cc30ab59afeea0912b8368fd0752613b5ded1f108939` |
| `gayax-web/output/reverse-e127-direction-minimap-consumers/fixtures.json` | 118,250 | 5,136 | `016c65f3fde94c382c0f623bb6831b1eaf396bfbf98b955f1e884ac50817545d` |
| `gayax-web/output/reverse-e127-direction-minimap-consumers/manifest.json` | 3,798 | 106 | `f6c03236027734c77d1380b62aee796b1ebafa3a0c110c63da67b2ea4369c61e` |
| `gayax-web/output/reverse-e127-direction-minimap-consumers/minimap-consumer-contract.json` | 41,567 | 1,448 | `de378f516c7928940059d5423983b5936c0644dba9d3d89581bcfbdc0a87dce4` |
