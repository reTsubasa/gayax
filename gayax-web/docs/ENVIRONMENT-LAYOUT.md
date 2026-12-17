# 原版 TOB/GOB 环境布局、建筑、散布物与经典植被网格归档

## 结论与证据边界

环境归档从原客户端 `map/tob` 的 39 份 `.tob`、`group0`–`group3` 的 48 份 `.gob`，以及 `building` / `objects` / `specials` / `trees` / `grass` 与对应 PNG GRS 包统一恢复 6 个现代可玩区的静态环境：

- **626 个真实网格资产**：240 个建筑/物件/特殊单体模型、260 个仅散布模型、40 个 GOB 组合、86 个经典植被模型。
- **1,269 张真实 PNG 贴图**、**11,270 个输出子网格**、**1,039,923 个顶点**、**706,168 个三角形**，网格文件合计 **104,556,005 字节**。
- **6,126 条可映射散布实例**（5,051 objects + 1,075 specials），全部可绘制；另有 2 条 type3 越界记录与 8 条 type4 模型越表记录被明确隔离。
- **5,649 条经典植被实例**（5,456 树 + 193 草），引用 38 个唯一模型；`type7` 按反汇编恢复的 `ftol` 阈值表转换。
- `worlds.js` 暴露 `world.environmentScene`、`world.scatterScene`、`world.vegetationScene` 与 `world.clientDetail`；`world-renderer.js` 统一消费环境模型并支持真实贴图、材质色、透明 pass、上下文恢复、分区裁剪及来源旧区的 detail/decal 地表层。
- 2026-12-17 E59 Chromium 验收（SwiftShader）：建筑/地表 **13/13**，199/299/399 近场实绘 `5/5/2`，通过 `frustumTested / real / culledByFrustum / total` 视锥守恒与三村 detail/decal 校验；植被/散布 **19/19**，199/299/399/499 近场实绘 `5/7/5/0`，`drawElements` 中位 `88/370/155/23`。E54 旧归档的 `55/13/10`、`29/11/13/2` 与 `211/163/163/1` 仅作历史；近场验收仍不代表六区全景 1:1 或碰撞/原版布置已闭合。

证据等级：

- **A：直接证据**：TOB/GOB 原始字节、旧区与现代区 bounds、模型组表、NIF 几何、PNG 包哈希，以及原客户端 `gayax.bin`（SHA-256 `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a`）的反汇编。
- **B：已确认的转换约定**：`20` 个客户端单位 = `1` 个服务端世界单位；`transformA` 作为偏航角、`transformB` 按 `0 → 1` 且负值取绝对值作为有效缩放、`boundExtent` 作为足印半径；TOB 建筑/散布实例与 GOB 组件的 `flags` 旋转分支均已由 `FUN_00582ed0` 与矩阵辅助函数闭合。
- **未决边界**：NIF 位 0 已确认是仅用于渲染可见性的 `m_bAppCulled`，碰撞候选只按 `m_ePropagate=4` 与 `nocollision→4` 跳过；其余 `flags` 的阴影/动画语义、`type4` 坡度分支、权威移动碰撞体、NIF 动画、`type10` 颜色标量与客户端浮点的视觉语义命名、`UseRealTree=true` 的 SpeedTree/SPT 与 268 DDS 映射仍未闭合。

类型 `100–103` 是 GOB 组合建筑组（`group0`–`group3`），不是单体建筑；单体建筑是 type `2`。

## 旧拆分区的现代组合

| 现代区 | 合并的旧 TOB 区 |
| --- | --- |
| `199` 北海之国 | `100, 101, 102, 103, 104` |
| `299` 辽野之国 | `200, 201, 202, 203, 204` |
| `399` 日出之国 | `300, 301, 302, 303, 304` |
| `410` 自由城市妮塔 | `410` |
| `499` 国界 | `400, 401, 402, 403, 404, 405, 406, 407, 408, 409` |
| `599` 红沙漠岛 | `500, 501, 502, 503` |

`410` 同时属于 `499` 的地理矩形，但在组合表中严格独立，不并入 `499`。每个旧区使用 `imports/gayax-content.json` 中自身 `server.bounds`；现代区边界用于最终可见性筛选。

## 二进制布局与变换

### TOB

全部 39 份文件共 14,455 条固定 32 字节记录：

| 偏移 | 类型 | 字段 |
| ---: | --- | --- |
| `0` | `u32` | `type` |
| `4` | `u16` | `id` |
| `6` | `u16` | `flags` |
| `8` | `f32` | `clientWorldX` |
| `12` | `f32` | `clientWorldY` |
| `16` | `f32` | `elevation` |
| `20` | `f32` | `transformA` |
| `24` | `f32` | `transformB` |
| `28` | `f32` | `boundExtent` |

当前分派：

- `type2`：单体建筑，进入 `layoutsByZone`。
- `type3/4`：objects/specials，进入独立 `scatter.layoutsByZone`；`rotationBranchStatus=decoded`，按 `FUN_00582ed0` 使用 `transformA` 偏航与低位字节/bit15 轴旋转。
- `type0/1/7`：经典植被路径；`type7` 在 `UseRealTree=false` 时经 `ftol(transformB)` 查 `trees/table.txt` 首匹配转换。
- `type100–103`：`group0`–`group3` GOB 组合，展开为独立兄弟组件。
- `type6`：10 条记录按 `FUN_00583420 → FUN_005834d0 → FUN_00584670` 与 `noconvert.txt` 解析为 portal/fire 模型诊断；全部为 portal，`renderable=false`、`visibleGateGenerated=false`，不替代 36 个既有不可见 `ZoningPoint` 触发区。
- `type10`：636 条记录由 `FUN_0056f0f0` / `FUN_0056f530` 跳过模型表并直接交给 `FUN_0057d7b0`；按函数写入布局解码三组 `uint8×3 × 0.01` 颜色标量及四个客户端实体浮点字段，仍保留完整 32 字节 `rawHex`；归类为客户端颜色/效果实体，当前 `renderable=false`、`modelBound=false`、`meshGap=false`。

### GOB

48 份文件共 963 条固定 28 字节记录：

| 偏移 | 类型 | 字段 |
| ---: | --- | --- |
| `0` | `u16` | `type`（`2=building`、`3=objects`、`4=specials`） |
| `2` | `u16` | `pad` |
| `4` | `u16` | `id` |
| `6` | `u16` | `flags` |
| `8/12/16` | `f32` | 局部 `x/y/z` |
| `20` | `f32` | `yaw` |
| `24` | `f32` | `scale` |

`FUN_00582680` 逐条创建 GOB 节点，因此每条记录是 **group 容器下的扁平兄弟组件**，独立应用自身位移、旋转和缩放，不是 `rootMatrix × localMatrix` 层级；外层 TOB 实例再施加整体位置、偏航与缩放。

旋转分支由 `FUN_00582ed0` 直接计算，`DAT_008c0d24 = π` 的初始化（VA `0x5bbff0`，`fpatan(1) × 4`）与机器码调用栈均已核对：

1. `flags == 0`：等价于仅应用偏航矩阵。
2. `flags != 0`：`angle = (flags & 0xff) * π / 2`。
3. `(flags & 0x8000) == 0`：调用 `FUN_005bae90(angle)`，行主序 X 轴旋转矩阵为：

   ```text
   [1,  0,  0]
   [0,  c,  s]
   [0, -s,  c]
   ```

4. `(flags & 0x8000) != 0`：调用 `FUN_005baed0(angle)`，行主序 Y 轴旋转矩阵为：

   ```text
   [c, 0, -s]
   [0, 1,  0]
   [s, 0,  c]
   ```

5. `FUN_005baf10(yaw)` 生成偏航矩阵 `[[cos, sin, 0], [-sin, cos, 0], [0, 0, 1]]`；`FUN_005bb1f0` 的 `ECX` 为偏航矩阵、第二参数为轴旋转矩阵，最终旋转为 **`M_yaw × M_axis`**，随后再乘组件 `scale` 并写入平移。

全部 963 条 GOB 组件中 934 条 `flags=0`，29 条非零：`0x0003=3`、`0x8000=1`、`0x8001=23`、`0x8003=2`，分布在 11 个 GOB 文件。当前实现只让低位字节与 bit15 参与旋转矩阵；其余标志位在其他子系统中的碰撞、阴影、动画语义仍未验证，原始 `flags` 全部保留。资产归档中的组件与 TOB 建筑/散布实例对非零值统一标记 `flagsStatus=nonzero-rotation-decoded-other-bits-unverified`。

### TOB 实例旋转与缩放

`FUN_0056f0f0` 与 `FUN_0056f530` 对普通 TOB 实例调用同一 `FUN_00582ed0`，随后以 `transformB === 0 ? 1 : ABS(transformB)` 计算有效缩放。因此 TOB 建筑与 type3/4 散布记录均复用上面的旋转分支，且：

- 原始 `flags` 与 `raw.transformB` 完整保留；派生 `derivedTransform.scale` 记录有效缩放，`0`、非有限值回退 `1`，负值取绝对值。
- 实测 39 份 TOB 的 13,819 条非 type10 记录中，`raw.transformB` 均为正；`0`、负值与非有限值的回退规则由单测覆盖。
- 归档记录统一暴露 `flagsLowByte`、`flagsHighBitSet`、`rotationBranchStatus=decoded` 与 `rotationBranch`（含 `appliedYawSource=transformA`、`axis`、`quarterTurns`、`branchSemantics=decoded-low-byte-bit15`）。
- WebGL 渲染矩阵在保持 `(x,y,z) → (x,z,+y)` 共轭变换的前提下复用同一 `M_yaw × M_axis`；`flags=0` 的原矩阵保持不变。

### 服务端坐标、反射与缩放

```text
serverWorldX = clientWorldX / 20
serverWorldY = clientWorldY / 20
elevationWorld = elevation / 20
modernLocalX = serverWorldX - modernBounds.minX
modernLocalY = serverWorldY - modernBounds.minY
```

户外 NIF 保留 Y-up 的反射映射为 `(x, y, z) -> (x, z, +y)`，行列式为 `-1`；网格构建同步变换法线并反绕序补偿，使三角形绕序与法线继续保持一致。模型有效缩放为 `0.05`。`elevationAuthoritative=false`，世界层应优先贴合真实地形，而不是把 TOB elevation 当作确定地面高度。

## NIF 声明块缺口与安全贴图别名

此前 19 个失败 NIF 资产中 16 个源于声明块表数量大于默认扫描结果。按实际块类型逐项审计后，在环境专用扩展集合中启用 `NiDirectionalLight`、`NiShadeProperty`、`NiPalette`、`NiGeomMorpherController` 与 `NiMorphData` 解析；这些类型仍不进入全局 `NIF_OBSERVED_BLOCK_TYPES`，其他导入器不会无意放宽块表扫描：

| 资产 | 声明/解析块数 | 新增/补充块 | NIF scene shape（碰撞过滤前） |
| --- | ---: | --- | ---: |
| `object-ge-helm01/02/03` | 10 | `NiDirectionalLight × 2` | 各 1 |
| `object-ge-partizan02` | 14 | `NiDirectionalLight × 2` | 2 |
| `object-ge-shoulder01/02/03` | 10 | `NiDirectionalLight × 2` | 各 1 |
| `object-ge-runestone1/2/3/6` | 24 | `NiPalette × 1` | 各 3 |
| `object-ge-runestone4/5` | 29 | `NiPalette × 1` | 各 4 |
| `object-ge-tent01` | 226 | `NiShadeProperty × 1` | 60 |
| `object-ge-well01` | 30 | `NiGeomMorpherController × 1`、`NiMorphData × 1` | 4 |
| `special-es-milestone` | 25 | `NiPalette × 3` | 3 |

解析器对新增块保持严格校验：`NiDirectionalLight.dimmer` 必须为有限非负值，颜色数组必须全部有限；`NiPalette` 仅接受 16 或 256 条目并读取完整 RGBA；每个块仍须精确消费到块边界。恢复后仅 `object-ge-smoke.NIF` 因没有可见三角形失败，`group-el-tent02` 的 23 个组件全部可渲染（`ge_partizan02` 贡献 2 个 primitive）。

4 张含括号的源 PNG（`es_cart01(C)_00/01`、`es_cart02(W2)_00/01`）无法直接满足 HTTP 白名单，因此采用确定性安全别名并在归档中同时保留来源：

| 源 PNG/源 NIF | 输出 PNG | `aliasStatus` |
| --- | --- | --- |
| `es_cart01(c)_00.png` / `es_cart01(C)_00.dds` | `es_cart01-c_00.png` | `sanitized-alias` |
| `es_cart01(c)_01.png` / `es_cart01(C)_01.dds` | `es_cart01-c_01.png` | `sanitized-alias` |
| `es_cart02(w2)_00.png` / `es_cart02(W2)_00.dds` | `es_cart02-w2_00.png` | `sanitized-alias` |
| `es_cart02(w2)_01.png` / `es_cart02(W2)_01.dds` | `es_cart02-w2_01.png` | `sanitized-alias` |

贴图清单与网格材质保留 `sourceFileName`、`sourceNifFileName`、`aliasApplied`、`aliasStatus`。安全输出名登记表拒绝非法文件名、非 `Map` 调用与同一输出名对应不同来源；跨包内容不同时仍使用 `<package>__<file>.png`，标为 `package-collision-alias`。API 按白名单只提供安全输出名，原始含括号路径返回 404。

### type6 诊断与既有传送触发区边界

10 条 type6 全部为 `flags=0`，逐条映射 `tobjects/noconvert/<name>`：

- `el_portal.NIF` 2 条：`z301:473`、`z303:246`（`id=0`）。
- `es_portal.NIF` 2 条：`z201:604`（`id=1`）、`z204:1124`（`id=1`）。
- `ge_portal.NIF` 2 条：`z102:856`、`z104:389`（`id=2`）。
- `portal_1.NIF` 4 条：`z103:411`、`z203:28/453`、`z303:75`（`id=3`）。
- `ge_fire02.NIF` 0 条；模型表 5 行均来自 `noconvert.txt`。

这些记录仅保存在 `type6Noconvert` 诊断数据中，`renderable=false`、`visibleGateGenerated=false`，不进入建筑/散布渲染布局。服务端 36 个既有 `ZoningPoint` 触发区保持 `visible=false`、`visibleInWorld=false`，不重复生成可见门。

### type10 颜色/效果实体

`FUN_0056f0f0` / `FUN_0056f530` 遇到 `type == 10` 时直接调用 `FUN_0057d7b0`，跳过 `FUN_00583420` 模型表。归档按该函数字段布局恢复全部 636 条（现代区来源 366 条、非现代来源 270 条）：

- 字节 `4..6`、`7..9`、`10..12` 三组 `uint8×3` 分别乘 `0.01`（不截断）并映射到 `+0xf0/f4/f8`、`+0xfc/100/104`、`+0x108/10c/110`。
- 字节 `13..15` 为 padding，实测全部为零。
- `f32` 字节 `16/20/24/28` 原值映射为 `+0x50/+0x54/+0x58/+0x11c`，归档字段为 `clientEntityFloats.field0x50/54/58/11c`。
- 实测最大颜色字节为 `150`，共 3 条记录含超过 `100` 的值，均未截断；原始 32 字节 `rawHex` 完整保留。

示例 `z101:1292`：`rawHex=0a000000000964646400646464000000c0b436c8d07f52493313ad446f12833a`，三组缩放值为 `[0,0.09,1]`、`[1,1,0]`、`[1,1,1]`，四个浮点为 `-187091`、`862205`、`1384.599976`、`0.001`。该类型已从“缺失网格”重分类为 `visual-color-effect-entity`，但具体颜色/视觉通道与浮点世界语义仍未命名确认，因此当前不生成可见几何，`modelBound=false`、`meshGap=false`。

## 建筑实例与越界审计

建筑 pass 消费 type `2` 与 type `100–103`，6 个现代区共 1,107 条记录：

| 现代区 | 原始 TOB 记录 | in-bound 建筑/组实例 | 单体建筑 | GOB 组实例 | 展开组件 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `199` | 4,623 | 307 | 298 | 9 | 145 |
| `299` | 3,875 | 384 | 367 | 17 | 292 |
| `399` | 1,701 | 156 | 49 | 107 | 2,082 |
| `410` | 30 | 8 | 0 | 8 | 72 |
| `499` | 2,519 | 163 | 73 | 90 | 1,097 |
| `599` | 524 | 80 | 9 | 71 | 498 |
| **合计** | **13,174** | **1,098** | **796** | **302** | **4,186** |

9 条记录位于现代区边界之外，保留在 `outOfBoundsRecords` 并排除出 `layoutsByZone`：

- `299` / 旧区 `201`：索引 `999`（组 `6`）、`1000`（组 `22`）；
- `299` / 旧区 `202`：索引 `604`（组 `12`）、`605`（组 `10`）；
- `399` / 旧区 `302`：索引 `230–234`（单体建筑 `43, 43, 68, 43, 43`）。

9 个越界组实例展开 59 条组件；全部 306 个组实例共展开 4,245 条组件，其中 40 个唯一组合资产被实际引用。

### 建筑尺寸审计

`building-el-stable` 的 16 个可见 primitive 与 `building-el-camp01` 的 24 个可见 primitive 逐项检查均未发现单个异常巨型 `Plane` 撑大包围盒：`el_stable` 的 `Plane` 仅是约 `662 × 488` 客户端单位的局部地面片，其余几何为连续马厩结构；`el_camp01` 是包含多组帐篷/围栏的整套营地。两者保持统一 `0.05` 缩放，不引入资产级特判。

## 散布物布局（type 3/4）

散布物独立归档于 `scatter.layoutsByZone`，不与静态建筑混同：

- 原始记录 6,136 条（5,053 type3 + 1,083 type4）；映射 6,126 条（5,051 objects + 1,075 specials）。
- 越界：type3 2 条；模型越表：type4 8 条（`id=100..107`），均保留在原区诊断列表但不进入可绘制列表。
- 6,126 条映射记录中 18 条因唯一失败模型 `object-ge-smoke` 而不可绘制，可绘制实例 **6,108** 条（Zone `199` 为 2,543，其余五区全部可绘制）。
- 非零 flags 124 条（type3 98、type4 26）；全部 6,136 条原始散布记录均已按原版分支解码并标记 `rotationBranchStatus=decoded`，`rotationBranchDecodedRecordCount=6136`、`rotationBranchUnresolvedRecordCount=0`。
- `collisionApplied=false`、`elevationAuthoritative=false`、`rotationAuthoritative=true`；`elevation` 高度与碰撞体仍未闭合。

| 现代区 | 映射实例 | objects | specials | 越界 | 未决模型 | 非零 flags |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `199` | 2,561 | 2,385 | 176 | 0 | 8 | 29 |
| `299` | 2,198 | 1,556 | 642 | 0 | 0 | 25 |
| `399` | 539 | 380 | 159 | 2 | 0 | 30 |
| `410` | 13 | 6 | 7 | 0 | 0 | 1 |
| `499` | 499 | 416 | 83 | 0 | 0 | 12 |
| `599` | 316 | 308 | 8 | 0 | 0 | 27 |

## 经典植被布局（`UseRealTree=false`）

`src/vegetation-layout.js` 读取 `trees.txt`（41 模型）、`grass.txt`（45 模型）与 `trees/table.txt`（139 行），对 39 份 TOB 中现代区界内的 `type0/1/7` 记录构建独立植被布局：

- 原始经典树记录 5,460 条，其中 4 条 `type0 id=41–44` 超出 `trees.txt`，保留为 unresolved；可渲染树 **5,456**，其中合法 `type0` 1,968、`type7` 3,488。
- `type7` 中 3,409 条匹配，79 条因阈值未命中、零/非法缩放或目标缺失回退 `id=0, scale=1`。
- 草记录 193 条；可渲染植被合计 **5,649** 个实例，引用 38 个唯一资产；归档全部 86 个模型（树 41、草 45）。
- 当前 86 个植被模型共 1,755 个带真实 PNG 贴图的可见子网格；`ge_fire02.NIF` 等可见无贴图几何则使用真实 `NiMaterialProperty` 材质色。

| 现代区 | 树实例 | 草实例 | 可渲染记录 | unresolved |
| --- | ---: | ---: | ---: | ---: |
| `199` | 1,593 | 14 | 1,607 | 4 |
| `299` | 1,072 | 104 | 1,176 | 0 |
| `399` | 842 | 75 | 917 | 0 |
| `410` | 9 | 0 | 9 | 0 |
| `499` | 1,812 | 0 | 1,812 | 0 |
| `599` | 128 | 0 | 128 | 0 |
| **合计** | **5,456** | **193** | **5,649** | **4** |

`UseRealTree=true` 的 SPT/SpeedTree 模型、268 DDS 贴图映射尚未恢复。

## 模型、贴图与失败边界

- 资产构成：240 个建筑/物件/特殊单体模型、260 个仅散布模型、40 个 GOB 组合、86 个植被模型，共 626 个；散布路径共引用 375 个唯一模型（其中 115 个与建筑/组合路径共享）。当前模型、组合、植被与散布网格失败数均为 0。
- 54,221 个源 NIF 子网格中，42,950 个按渲染可见性隐藏（42,935 个 shape 命中 `m_bAppCulled` 位、15 个命中 collision/collsion/_col 分支启发式）；这些计数不代表碰撞门控。`skippedUntexturedShapes=0`，25 个可见无贴图但带材质颜色信息的子网格得以保留，`skippedEmptyShapes=1`。
- 16 个块表缺口 NIF 与 2 个括号贴图资产（`object-es-cart01-c`、`object-es-cart02-w2`）共 18 个资产已全部恢复；`group-el-tent02` 的 `ge_partizan02.NIF` 组件恢复为 2 个 textured primitive，整组 23 个组件均渲染。
- `ge_fire02.NIF` 的唯一可见三角形位于普通场景分支且带 `NiMaterialProperty`，已按真实材质色恢复。
- 历史失败资产 `object-ge-smoke` 已恢复为 1 个贴图子网格（348 顶点 / 174 三角面），`failures.meshFailures` 与 `failures.scatterMeshFailures` 当前均为空。
- 同名贴图跨包内容不同时按组件来源包隔离：内容不同的非主包贴图以 `<package>__<source-file>.png` 落盘，并在网格包与 PNG 清单保留 `sourceFileName`、`sourcePackage`、`sha256`。消费方必须使用网格包内实际 `texture.fileName` / `texture.url`。

## 产物与接口

- 布局与资产统一主归档：`imports/gayax-environment.json`（61,480,786 字节，SHA-256 `bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4`）。
- 导入清单：`imports/gayax-environment.manifest.json`（44,933 字节，SHA-256 `5aad54bb2050e6c609b213df734e3b112e623dbbe958635a249e006004914e87`）。
- 网格：`imports/gayax-environment-assets/meshes/*.json`（626 个）。
- 贴图：`imports/gayax-environment-assets/textures/*.png`（1,269 个）。
- 布局解析器：`src/environment-layout.js`。
- 植被布局与 `type7` 转换：`src/vegetation-layout.js`。
- 网格构建器：`src/environment-mesh.js`。
- 节点白名单读取：`src/environment-assets.js`。
- 导入器：`scripts/import-gayax-environment.js`（`npm run import:environment`；本机无 npm 时可直接运行 `node scripts/import-gayax-environment.js`）。

HTTP API：

- `GET/HEAD /api/environment-assets/manifest`
- `GET/HEAD /api/environment-assets/layouts/<199|299|399|410|499|599>.json`
- `GET/HEAD /api/environment-assets/scatter-layouts/<199|299|399|410|499|599>.json`
- `GET/HEAD /api/environment-assets/vegetation-layouts/<199|299|399|410|499|599>.json`
- `GET/HEAD /api/environment-assets/meshes/<asset-id>.json`
- `GET/HEAD /api/environment-assets/textures/<fileName>.png`

错误码：`ENVIRONMENT_LAYOUT_NOT_FOUND`、`SCATTER_LAYOUT_NOT_FOUND`、`ENVIRONMENT_MESH_NOT_FOUND`、`ENVIRONMENT_TEXTURE_NOT_FOUND`。路由、资产 ID、PNG 名、相对路径与字节长度均走白名单校验。

## 世界层接入契约

1. 读取 manifest 后，按当前 `zoneId` 取 `layoutsByZone[String(zoneId)].records`；记录包含 `assetId`、`coordinate.modernLocalX/Y`、`derivedTransform.yawRadians/scale`、`raw.boundExtent` 与来源索引。
2. 从 `/api/environment-assets/meshes/<assetId>.json` 懒加载网格并解码；`recommendedScale=0.05`。`bounds` 与 `footprintRadiusSource` 使用客户端原始单位，`footprintRadius` / `footprintRadiusWorld` 已换算为世界单位。
3. 以地形高度锚定模型最低点，叠加 TOB 偏航/缩放；`bounds.min[1]=0`。单体保留 XZ 根原点，GOB 组合保留组实例 XZ 原点与各兄弟组件的旋转/位移/缩放布局。
4. GOB 组合内部矩阵与 TOB 建筑/散布实例均已消费 `FUN_00582ed0` 的偏航×低位字节/bit15 轴旋转分支及 `transformB` 有效缩放；散布 `rotationAuthoritative=true`，但 `elevationAuthoritative=false` 且碰撞尚未应用。
5. 使用网格内 `texture.url` 加载 PNG，不按 NIF 原始文件名自行推导；括号别名贴图以安全输出名请求，显示名/来源可读 `sourceFileName`、`sourceNifFileName` 与 `aliasStatus`；带真实材质色的 primitive 使用共享白纹理与 diffuse 值。
6. 散布物读取 `scatter-layouts/:zoneId.json` 与同一网格/贴图接口；植被读取 `vegetation-layouts/:zoneId.json` 并独立预算与绘制。
7. `collisionApplied=false`；`scene-collision` 的空间候选与 XZ 凸包仅作诊断（`candidate-diagnostic-only`），不得传入权威移动阻挡；完整三角网扫掠、平台层与可破坏交互仍应由后续独立阶段完成，不得把当前层称为完整场景 1:1。

## 验证

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node scripts/import-gayax-environment.js
node --test test/environment-assets.test.js test/vegetation-assets.test.js test/scene-collision.test.js
```

定向测试覆盖：39 份 TOB / 48 份 GOB 精确计数、旧区组合与 9 条越界记录、GOB 扁平兄弟矩阵、非零 `flags` 的 X/Y 轴切换与 `M_yaw × M_axis` 乘序、真实 `el_windmill.gob` 组件矩阵、马厩内部家具对齐与出生点不重叠、16 个 NIF 块表缺口的真实 GRS 解码与新增块严格校验、626 个网格全部 primitive 几何解码与统计闭环、1,269 张 PNG 哈希与跨包隔离、4 张括号安全别名与冲突拒绝、type6 10 条 noconvert 诊断且不改 36 个不可见触发区、type10 636 条颜色/效果字段与超 100 原值保留、散布与植被六区统计、失败与渲染隐藏分类留痕、白名单 API 与 HEAD/404/路径穿越、空输出目录字节级确定性导入。

当前环境与碰撞定向测试：`test/environment-assets.test.js` **13/13**、`test/vegetation-assets.test.js` **5/5**、`test/scene-collision.test.js` **4/4** 通过（2026-12-17）。

E59 浏览器/地表验收（2026-12-17，SwiftShader）：

- `output/playwright/environment-render-report.json`：**13/13**，1,573,367 B / SHA-256 `0014917d9152c97933287b4b35bdcbb2dcb0ea3e35a6023a37fb4287c5df8ee5`；MD 1,164 B / `ebae1c1758f2c7451a3055687a5a75b12a7cfdb0a56bf2c806567d16b559d6f5`。199/299/399 近场实绘 `5/5/2`，通过 `frustumTested / real / culledByFrustum / total` 视锥守恒与三村 detail/decal 上传校验，临时门 `total/real/fallback/placements = 0`。
- `output/playwright/vegetation-render-report.json`：**19/19**，1,861,549 B / SHA-256 `4b5467dff8179481962362df95200c1b9f0728024dd23988d33852c8945dfc71`；MD 2,479 B / `829f602748ce15825ebb26b029fe41b4bee399914570f7de7729ec12b433cf10`。199/299/399/499 近场实绘 `5/7/5/0`、`drawElements` 中位 `88/370/155/23`；零失败模型实例时 `skipReasons['expected-model-failure'] ?? 0` 安全取零，Zone 499 预算、上下文恢复、移动端与网络/服务端错误均通过。
- E54 旧快照（`F514F5B1...` / `4189F46C...`、`55/13/10`、`29/11/13/2`、`211/163/163/1`）仅作历史，不再代表 P1 环境恢复后的验收结果。
- 地表候选混合与运行边界统一记录在 [DETAIL-LANDSCAPE-LAYERS.md](DETAIL-LANDSCAPE-LAYERS.md)：候选 A 已运行，精确 `ColorOp/AlphaOp`、decal RGB 与 `lg` 用途尚未确认。

## 多 Zone 拼合、传送与密度审计

`output/zone-composition-audit.json` 与 `.md` 记录六区底图拼合、传送触发盒与密度问题：

- 6 个现代世界由 30 张旧区底图拼成 mosaic，未覆盖区域使用程序化回退；16 对 AABB 重叠，但 `122/222/322` 为独立祭坛、`410` 为独立世界，不能拼成单一全局网格。`399←300–304` 已入归档并在 importer evidence 中修正。
- 34 个直接 `ZoningPoint` 方向已改为走进 2D 触发盒自动换图，并按命中的源坐标 + 原版 `delta` 投影到达点；36 个方向全部 `visible=false` / `visibleInWorld=false`，不再绘制出生点临时门。`499↔410` 采用 499 成员矩形与 410 周边 220 单位带作为 Web 近似，不能冒充原版独立事件链。
- 人口/怪物重叠审计仍有效；环境归档只提供原始建筑、散布与植被坐标，不替代传送触发盒和地形落点权威数据。相关自动换图与边界见 [M5-MAPS-COMBAT-LOOP.md](M5-MAPS-COMBAT-LOOP.md)。
