# 2026-12-17-14：RR-W003D TOB 高程、Pivot 与 NPC 空刷取证

> 轮次日期：2026-12-17  
> 对应节点：`RR-W003D`；上游 `RR-W003C / RR-W007A / RR-W006B`  
> 关联正向：`RF-05 / RF-07 / RF-11 / RF-15`  
> 关联 Issue：`#15`（场景贴地、穿模、碰撞与 NPC 空刷验收）  
> 状态：原版普通 TOB/GOB 的安装公式与 `make_npc` 初始落点公式已取得 A/B 级证据；RR-W003D 已把普通建筑/GOB 源 pivot 与 elevation、以及 NPC 半径/水格/地形 Z 分支接入 Web 运行时并重导环境包；`assert-placement-contracts.mjs` 已从 `70/95` 提升为 `95/95` 全绿  
> 执行方式：先只读原客户端/服务端反编译与归档取证，随后最小化修改环境导入、渲染、NPC 运行时、场景 QA 与回归测试；未提交 Git。三新手村与移动端真实渲染烟雾 `13/13` 通过

## 1. 目标、输入与证据边界

本轮回答四个问题：

1. 原客户端安装 TOB/GOB 建筑与场景物件时，是否保留 NIF 源 pivot，以及世界平移/旋转/缩放的真实顺序；
2. 当前 Web 建筑高度、桥体悬空和穿模候选分别有多少是“丢失 pivot”造成的；
3. 原版 `SPAWN_NPC` 的圆内落点与 Z 轴如何计算，哪些“空中 NPC”是真实的算法偏差；
4. 如何把这些规则落成可执行、可红灯、可回归的脚本 QA。

本轮不修改 `environment-mesh.js`、`world-renderer.js`、`mob-runtime.js`、`realtime.js`，也不把诊断结果直接伪装成运行时已修复。

| 输入 | 大小 | SHA-256 | 说明 |
| --- | ---: | --- | --- |
| `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin` | `4,337,664 B` | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` | 32 位 PE 客户端；TOB/GOB 安装与矩阵取证 |
| `zoned`（临时反向归档） | `3,380,823 B` | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` | 服务端刷怪、水体、地形与 tinfo 取证 |
| `gayax-web/imports/gayax-environment.json` | `61,315,468 B` | `dd97999e75849fee7802197a73c0cd0645d139deacf4e5db3a589af487a78eea` | 重导后的 12,873 条环境/植被/散布记录；直接建筑与 GOB 组合改为 `preserve-origin` |
| `gayax-web/imports/gayax-content.json` | `31,018,491 B` | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` | 16,629 条 SpawnGroup 与怪物定义 |
| `gayax-web/imports/gayax-terrain.json` | `231,287 B` | `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd` | 13 个含高度数据的现代区 |
| `building-es-titanbridge01.json` | `252,727 B` | `5d544ab7425167747359351f8f3490705b0385c5db33c20eab7292353d74c411` | Titan 桥 01 源 bounds 与归一化记录 |
| `building-es-titanbridge02.json` | `293,736 B` | `702a370e155b705889f3e3e0a7a45d02930454a92eabfc5d98aac082512274db` | Titan 桥 02 源 bounds 与归一化记录 |
| `building-es-titanbridge03.json` | `279,263 B` | `ee1e3c9db180ce60e5d1a00fea0ad3a247f16a14e1276c26c455f138e0694057` | Titan 桥 03 源 bounds 与归一化记录 |
| `building-es-titan-bottom.json` | `100,941 B` | `1d3aa080f5c33788b9d31a557737c178b953e1f8f4183b6ac53f886c54b75915` | Titan 基座源 bounds 与归一化记录 |

### 1.1 证据等级

| 等级 | 本轮口径 |
| --- | --- |
| `A` | 原客户端/服务端反编译函数、机器码辅助函数、原始 NIF/归档 bounds 可直接复核 |
| `B` | 由加载器字段与矩阵顺序推出最终绘制平移，尚缺最终 draw 消费 `+0x50/+0x54/+0x58` 的完整调用栈；或 type 分支映射尚需二次确认 |
| `C` | 3%–5% 高度差、圆盘采样范围与截图视觉候选属于检测规则，不等于原版每个实例均错 |
| `D` | 当前 Web 尚未接入修复；碰撞/平台层、LinkMob 跟随者与 type4 坡度分支仍未闭合 |

## 2. 原客户端安装公式（A/B）

### 2.1 原始记录直接写入实体坐标，不在加载阶段采样地形

`FUN_00582f90`（`0x00582f90–0x005831fe`）是普通 `.tob` 记录创建实体的路径。对非 `type=7` 记录：

- 原始 28/32 字节记录中，`type/id/flags` 位于 `+0/+4/+6`；
- 局部坐标 `x/y/z` 位于字节 `+8/+12/+16`；
- 偏航角位于 `+20`，缩放 `transformB` 位于 `+24`；
- 函数把 `+8/+12/+16` 直接写入实体 `+0x50/+0x54/+0x58`；
- `FUN_00582ed0` 把旋转矩阵写入实体 `+0x2c`（连续 9 个 float）；
- `transformB == 0 → 1`，否则 `ABS(transformB)`，写入实体 `+0x5c`。

打包路径 `FUN_0057cc70` 同样先执行：

```text
entity[+0x50] = raw[0]   // x
entity[+0x54] = raw[1]   // y
entity[+0x58] = raw[2]   // z/elevation
entity[+0x2c] = rotation(flags, yaw)
entity[+0x5c] = ABS(scale)
```

两条普通加载路径都没有 `get_zPos_on_map_position`、terrain height 或 collider 查询。也就是说，普通 TOB/GOB 的 `elevation` 不是“建议贴地高度”，而是原版安装平移的直接输入。

### 2.2 旋转顺序与缩放

`FUN_00582ed0` 已由既有轮次与机器码核对：

1. `flags == 0`：调用 `FUN_005baf50(yaw, 0, 0, 1)`，得到绕客户端 Z 轴的偏航矩阵 `M_yaw`；
2. `flags != 0`：`angle = (flags & 0xff) × π / 2`；
3. `(flags & 0x8000) == 0` 使用 X 轴旋转 `M_x`；否则使用 Y 轴旋转 `M_y`；
4. `FUN_005bb1f0` 按 **`M_yaw × M_axis`** 合成 3×3 旋转；
5. 有效缩放为 `transformB === 0 ? 1 : ABS(transformB)`，世界基础缩放为 `0.05`。

因此普通 TOB/GOB 记录的候选统一安装公式为：

```text
effectiveScale = transformB === 0 ? 1 : abs(transformB)
worldScale     = 0.05 * effectiveScale

entityOrigin = (
  clientWorldX / 20,
  elevation / 20,
  clientWorldY / 20
)

P_world = entityOrigin
        + R_webgl(flags, yaw) * P_rawNifPivot * worldScale
```

其中 `(x,y,z) → (x,z,+y)` 的反射映射行列式为 `-1`，几何导入继续保留反绕序补偿。

### 2.3 必须保留的例外与未决项

- **type4 / 特殊对象边界**：`FUN_0057cc70` 在 `FUN_00424720(objKind) == 4` 时调用 `FUN_00581850` 生成高度/坡度旋转，而不是走普通 `M_yaw` 分支。该分支的精确对象映射与最终矩阵尚未导出，因此本轮不对 `type4` 施加统一的硬断言；普通 `type2/type3` 的 flags=0 实例和 Titan 夹具才是主验证组。
- **最终 draw 消费链**：加载器写字段与矩阵乘法为 A 级；最终绘制如何把 `+0x50/+0x54/+0x58/+0x2c/+0x5c` 拼成 world matrix 仍为 B 级，未把静态推断写成已动态抓栈。
- **非零 flags 的其余位**：低位字节四向与 bit15 轴切换已解码；其他位是否影响碰撞、阴影、动画仍未命名。

## 3. 修复前 Web 建筑/Pivot 偏差

### 3.1 根因链

当前环境网格导入使用 `preserve-xz-bottom-y`：

```text
normalizedVertex = rawVertex + [0, -sourceBounds.minY, 0]
```

全量 12,873 条环境记录的网格包目前全部为该策略；`raw.transformB` 与 `derivedTransform.scale` 不一致数为 `0`。随后渲染端执行：

```text
elevationWorldIgnored
currentMinY = terrainZ(recordX, recordY)
            + (-minY(rotatedNormalizedBounds)) * worldScale
```

因为归一化后最低 Y 被压到 `0`，当前 `currentMinY` 实际就是“记录原点的地形高度”。它与原版公式的差为：

```text
expectedMinY = elevationWorld + rotatedRawMinY * worldScale
currentMinY  = terrainZ        + rotatedNormalizedMinY * worldScale
currentMinError = currentMinY - expectedMinY
```

这同时解释三个视觉现象：

- 长桥/桥墩的原始高差被压平，桥面被抬到原点地面以上；
- 基座/墙体失去原始支撑 Y，跨地形时出现悬空或穿地；
- 同一物体的高度差不能只用 `elevationWorld - terrainZ` 判断，必须同时看 pivot 丢失误差。

### 3.2 修复前全量统计

`elevationWorld - terrainZ` 与 `currentMinError` 是两个独立量：

- 前者可能包含合法的桥面架空、井口、室内或高台布局，不能直接等同于错误；
- 后者是“当前 Web 公式相对原版源 pivot 公式”的确定偏差，`> 10` / `> 50` 是明显的安装误差候选。

全量 12,873 条环境记录：

| 指标 | min | p05 | median | p95 | max | `abs>10` | `abs>50` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `elevationWorld - terrainZ` | `-643.173` | `-26.429` | `-1.006` | `+28.549` | `+409.800` | `3,744` | `461` |
| `currentMinError` | `-314.037` | `-25.659` | `+6.076` | `+41.994` | `+783.980` | `6,401` | `661` |

按类别拆分：

| 类别 | 记录数 | 非零 flags | 当前 min 误差 `>10` | 当前 min 误差 `>50` |
| --- | ---: | ---: | ---: | ---: |
| `tob-type2-building` | `796` | `9` | `272` | `72` |
| `tob-group0` | `302` | `0` | `184` | `56` |
| `tob-type3-object` | `5,051` | `98` | `1,802` | `294` |
| `tob-type4-special` | `1,075` | `26` | `452` | `71` |
| `tob-classic-tree` | `5,456` | `0` | `3,616` | `93` |
| `tob-type1-grass` | `193` | `0` | `75` | `75` |

直接建筑 `type2`：

- 全部 `796`：`elevationDelta` median `-3.321`、p05 `-30.321`、p95 `+42.353`，`abs>10` 为 `253`；`currentMinError` median `+5.651`、p05 `+0.263`、p95 `+79.084`，`>10` 为 `272`、`>50` 为 `72`。
- `flags=0` 的 `787` 条干净基线：`elevationDelta>10` 为 `244`；pivot 丢失 `>10` 为 `78`；`currentMinError>10` 为 `263`、`>50` 为 `65`。
- 资产级离群最明显的是桥体家族：`building-ge-bridge08`（5 实例，`elevationDelta` median `+246.943`，`currentMinError` median `-194.160`）、`building-ge-bridge01`（`-167.482` / `+168.137`）、`building-el-bridge07`、`building-es-bridge06`、`building-el-bridge02` 等。

### 3.3 Titan 四夹具

| 实例 | 资产 | `transformB` | `worldScale` | `elevationWorld` | 原点地形 | 源 raw Y | 原版期望世界 Y | 当前 Web 世界 Y | 当前误差 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `299:z201:47` | `building-es-titanbridge01` | `1.025` | `0.05125` | `377.943994` | `390.600000` | `-2358.411..1182.527` | `257.075433..438.548501` | `390.600000..572.073068` | `+133.524567` |
| `299:z201:48` | `building-es-titanbridge02` | `1.000` | `0.05000` | `388.455493` | `390.388375` | `-6274.231..668.214` | `74.743943..421.866193` | `390.388375..737.510675` | `+315.644432` |
| `299:z201:4` | `building-es-titanbridge03` | `0.810` | `0.04050` | `274.612988` | `273.400000` | `-3753.017..455.916` | `122.615799..293.077586` | `273.400000..443.861747` | `+150.784201` |
| `299:z201:49` | `building-es-titan-bottom` | `0.700` | `0.03500` | `379.914502` | `390.600000` | `-510.186..702.891` | `362.057992..404.515687` | `390.600000..433.057694` | `+28.542008` |

注意 `299:z201:47` 的 `elevationWorld - terrainZ = -12.656` 并不大，但当前最低点误差达到 `+133.525`；只看 elevation 差会漏掉桥体整体被压平的问题。

## 4. 原版 NPC 生成与 Z 轴语义（A）

### 4.1 `make_npc` 的初始落点公式

`make_npc`（`0x0809a76c`）读取 SpawnGroup 的位置、半径与表 Z，先做圆盘拒绝采样，再决定 Z：

```text
radius = ROUND(spawnGroup.radius)

if radius == 0:
    (x, y, z) = (groupX, groupY, group.tableZ)
else:
    (x, y) = uniformDisk(groupX, groupY, radius)
    if has_heightmap == 0:
        z = group.tableZ
    else if is_point_in_water(x, y):
        z = group.tableZ
    else:
        z = get_zPos_on_map_position(x, y)
```

反编译实现中，随机偏移在 `[0, 2r]` 取值后以 `(r, r)` 为中心，并通过 `dx² + dy² <= r²` 拒绝，最终坐标为 `center + offset - r`。

水体判定：

- `is_spawn_in_water`（`0x080fb400`）在 `has_tinfo == 0` 时返回非水；有 tinfo 时，越界或格字节 `byte & 7 == 5` 判为水；
- 既有本轮反编译记录确认 `is_point_in_water`（`0x080fb500`）采用同一类 tinfo 水格规则。

`spawn_generate_randomwalk_goal`（`0x080a8830`）对随机游荡目标也执行同一分支：`has_heightmap != 0` 且目标不在水中时，Z 必须重采 `get_zPos_on_map_position(goal)`；`get_zPos_on_path` 与 `progress_path_traversal` 会在路径推进时再更新 Z。因此“初始刷点”和“行走目标”是两处独立的 Z 求解入口。

### 4.2 `relocate_spawn_on_tinfo` 语义纠正

既有文档把 `relocate_spawn_on_tinfo` 描述为“落点修正”是不准确的：

- `relocate_spawn_on_tinfo`（`0x080fafe0`）不修改 `x/y/z`；
- 它只在 `has_tinfo != 0` 且 `is_blocking_spawn(spawn)` 为真时，把 `tm[row].cell + 2` 的动态占用计数 `+1`；
- `relocate_spawn_on_grid`（`0x080f8698`）只处理空间网格成员迁移，再调用该 tinfo 占用计数。

后续实现必须把“动态占用/排斥计数”与“落点高程求解”拆开，不能指望调用 `relocate_spawn_on_tinfo` 修正 NPC 坐标。

### 4.3 修复前 Web 运行时偏差

当前 `gayax-web/src/mob-runtime.js`：

- `defaultResolveSpawnZ` 恒定返回 `group.z`；
- `sampleCircle` 会改变最终 `x/y`，但 `createEntity` 与 `applyPlacementCoordinates` 仍使用恒定表 Z；
- `sourceTableZ` 已保留原始表 Z，但 `sourceZ` 写入的是解析后的 `z`，且当前没有记录 `resolutionReason`；
- 因此 `radius > 0` 的非水陆地组即使当前落点在圆盘内换了位置，Z 也不会跟随最终采样点重采地形。

全量具有权威地形的 `15,175` 个 `SPAWN_NPC`：

| 项 | 数量 / 数值 |
| --- | ---: |
| `radius = 0` / `radius > 0` | `3,759 / 11,416` |
| 圆心水中 | `669` |
| `radius > 0` 且非水：表 Z 高于地形 `>3` / 低于地形 `>3` | `276 / 228` |
| 表 Z 超出 49 点圆盘地形采样范围 `>3` | `325` |
| 表 Z 与圆心地形绝对差 | median `0.307`、p95 `31.100`、max `805.468` |

Zone 299：

| 项 | 数量 |
| --- | ---: |
| SpawnGroup | `3,472` |
| `radius = 0` / `radius > 0` | `540 / 2,932` |
| 圆心水中 | `96` |
| radius 正陆地高候选 / 低候选 | `123 / 78` |
| 超出圆盘采样范围 | `115` |

Zone 299 焦点夹具：

| groupId | radius | tableZ | 圆心地形 Z | delta | 49 点陆地范围 | 规则判定 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `2990650` | `100` | `167.391` | `94.514` | `+72.877` | `65.927..101.786` | radius 正、非水：原版应重采地形；当前表 Z 错位 |
| `2990653` | `50` | `70.737` | `34.485` | `+36.252` | `19.308..39.674` | 同上 |
| `2990654` | `40` | `31.062` | `2.576` | `+28.486` | `-23.560..25.953` | 同上 |
| `2990386` | `30` | `-34.065` | `-15.780` | `-18.285` | `-34.300..4.515` | 同上，当前表 Z 偏低 |
| `2990652` | `100` | `99.816` | `85.191` | `+14.625` | `37.107..101.146` | 同上 |
| `2990629` | `100` | `34.594` | `20.614` | `+13.980` | `-35.026..65.330` | 同上 |
| `2990593` | `100` | `54.219` | `45.033` | `+9.186` | `12.829..55.890` | 同上 |
| `2990615` | `200` | `38.818` | `43.839` | `-5.021` | `-37.254..113.351` | 同上 |
| `2990759` | `0` | `191.169` | `187.436` | `+3.733` | 单点 | `radius=0`：原版保留表 Z，不得误吸附 |
| `2990757` | `0` | `191.169` | `187.515` | `+3.654` | 单点 | 同上 |
| `2990907` | `0` | `391.861` | `390.600` | `+1.261` | 水中 | `radius=0` 且水中：保留表 Z |
| `2993685` | `100` | `-18.698` | 水中 | — | — | radius 正但采样点水中：保留表 Z，防止“所有 radius>0 都强制贴地” |

读数边界：

- 49 点圆盘采样用于候选筛查，不是连续圆盘的解析极值；`tableOutsideLandRange` 是 C 级候选；
- `2990757/2990759/2990907` 的差值是合法表 Z 保留，不能纳入缺陷数；
- 以上夹具均为 `linkMobFlag=0` 的普通组；LinkMob 跟随者的独立生成上下文仍须后续单独对齐。

## 5. 可执行契约 QA

### 5.1 脚本与判据

新增两个只读脚本：

- `outputs/placement-reverse/analyze-placement.mjs`：重新生成全量环境与 NPC 统计；
- `outputs/placement-reverse/assert-placement-contracts.mjs`：以原始归档、NIF 网格包、运行时矩阵入口与 `ZoneMobRuntime` 为输入做断言。

运行：

```powershell
node outputs/placement-reverse/analyze-placement.mjs
node outputs/placement-reverse/assert-placement-contracts.mjs --report-only
```

`--report-only` 用于当前缺陷取证，始终返回 0；不加该参数时是门禁模式：`0=全通过`、`1=存在契约失败`、`2=输入或执行错误`。

本轮最初取证结果：

```text
total    = 95
passed   = 70
failed   = 25
archive  = 18/18
archive-formula = 12/12
environment-runtime = 24/41
npc-runtime = 16/24
```

断言分组（最初取证时）：

| 分组 | 内容 | 当前结论 |
| --- | --- | --- |
| `archive` | 12,873 环境记录、796 建筑、15175 NPC 组、候选数与 flags/scale 完整性（18 项） | 全部通过 |
| `archive-formula` | 4 个 Titan 夹具的源 bounds、`transformB`、`elevationWorld` 与统一公式复算（12 项） | 全部通过 |
| `environment-runtime` | 4 个 Titan 夹具的网格归一化策略/平移、运行矩阵世界 bounds、原点平移与 24 组旋转矩阵/行列式（41 项） | `17` 项失败：8 项网格策略/平移、8 项 Titan min/max、1 项原点 pivot 平移 |
| `npc-runtime` | 12 个 Zone 299 SpawnGroup 的源表 Z 追踪与默认运行时落点 Z（24 项） | `8` 项失败，均为 radius 正陆地组未重采地形；radius=0 与水中夹具全部通过 |

关键阈值：

- 归档计数与 flags/scale 一致性：精确相等；
- Titan 世界 bounds：`±0.01`；
- 旋转矩阵元素与行列式：`±2e-5`；
- NPC 落点 Z：`±0.01`；
- `sourceTableZ` 追踪：`±1e-6`。

### 5.2 修复前红灯与缺陷映射

```text
ENV_MESH_POLICY / ENV_MESH_TRANSLATION ×4    → 4 个 Titan 网格被归零 minY
ENV_TITAN_RUNTIME_MIN / MAX ×4               → 桥体世界 bounds 偏移 +133.525 / +315.644 / +150.784 / +28.542
ENV_ORIGIN_PIVOT_TRANSLATION                 → 矩阵平移 Y 误叠加 +10 的 groundOffset
NPC_SPAWN_Z::2990650/653/654/386/652/629/593/615
                                              → 8 个 radius 正陆地组仍使用表 Z，而不是最终采点地形
```

24 组旋转矩阵与行列式断言全部通过，说明 `M_yaw × M_axis` 的当前 WebGL 共轭与反绕序口径不应在此轮被误改。

修复后默认门禁模式结果为 `passed = 95`、`failed = 0`、退出码 `0`；上述 25 个红灯均已清零，详见第 8.1 节。

### 5.3 输出

- `outputs/placement-reverse/placement-architecture-stats.json`（`310,483 B`）：全量统计、公式元数据、类别/Zone 拆分、Titan 夹具、NPC 焦点与候选；
- `outputs/placement-reverse/placement-contract-qa.json`（`35,056 B`）：逐条断言、期望/实际值、偏差与来源。

## 6. 最小运行时修改路径（已落地）

### 6.1 环境建筑与桥体

已落地内容：

- `scripts/import-gayax-environment.js` 对直接 TOB `type2` 建筑和 GOB 组合使用 `preserve-origin`，四件 Titan 模型 `translation=[0,0,0]`；散布物与植被仍使用 `preserve-xz-bottom-y`。
- 环境包已重导并保留在磁盘，`elevationBoundary`、`normalizationPolicy`、`placementStatus` 与 `terrainAnchoringRecommended` 元数据同步区分权威 elevation 与地形锚定类别。
- `public/world-renderer.js` 默认对建筑/组合使用 `anchorToTerrain=false`、`groundOffset=0`，平移 Y 消费记录的 `elevationWorld`；散布/植被显式传 `anchorToTerrain=true`。空间索引扫描键和模型缓存键均区分锚定模式，避免两类资产串用矩阵缓存。
- `src/scene-grounding-qa.js` 使用同一分派：建筑/组合采用源 elevation，散布/植被才采样原点地形，并输出 `terrainAnchored`、`elevationAuthoritative`、`elevationUsedSource`。

以下保留为原建议与边界说明：

推荐根因修复：

1. 在环境网格导入调用点对 TOB/GOB 资产显式使用 `preserve-origin`，避免改动其他使用 `preserve-xz-bottom-y` 的调用者；重新生成环境网格包或让运行时从现有 `normalization.translation` 恢复源 pivot。
2. `world-renderer.js` 的普通环境路径改用 `record.coordinate.elevationWorld`，不再用原点 `sampleTerrainHeight(x,y)` 覆盖 TOB elevation。矩阵语义收敛为：

   ```text
   T(x, elevationWorld, z) × R_webgl(flags, yaw) × S(worldScale) × rawVertex
   ```

3. 删除普通 TOB/GOB 的 `groundOffset = -minY(rotatedNormalizedBounds)` 叠加；若暂时保留归一化网格，必须从 `sourceBounds`/`normalization.translation` 还原，而不能把归一化后最低点再次贴地。
4. 对 `type4` 保留分派边界，待 `FUN_00581850` 导出后再决定是否走坡度/贴地路径；不要无差别套用普通公式。
5. 同步把 `environment-layout.js` 的 `elevationAuthoritative` 语义按类别更新，并在类型元数据中保留 `sourceBounds`、`normalizationTranslation` 与公式来源，避免二次导入再次丢失 pivot。

若只做一次最小运行时补丁而不重导网格：

- 归一化网格顶点为 `V_norm = V_raw + [0,-rawMinY,0]`；
- 对 flags=0 的 Y 轴偏航，必须在矩阵平移中补回原 `rawMinY * worldScale`（即恢复源 pivot），同时把平移基准改为 `elevationWorld`；
- 非零 flags 存在 X/Y 轴翻转时，应通过完整 `R × S × T` 反变换，不能只做标量 Y 修正；
- 修复后 Titan 契约应达到 `±0.01`，并保持 24 组旋转断言通过。

### 6.2 NPC 首次刷点与重生

已落地内容：

- `src/mob-runtime.js` 新增 `MOB_SPAWN_Z_RESOLUTION_SOURCE = 'server-make-npc-radius-water-terrain-v1'` 与按 zone 自动创建的 terrain resolver。
- Z 分支严格执行：`radius<=0 → 表 Z`；无可用高度图 → 表 Z；采样越界或 tinfo 水格 → 表 Z；陆地 → 双线性地形高度。
- 同一解析器已接入初刷、死亡重生、布局位移、`moveEntity` 与 AI 移动结果协调；实体公开 `sourceTableZ/resolvedZ/resolutionReason/terrainZ/sampledWater`，并保留 `zResolution` 结构。
- 自定义 resolver 支持数字、对象与非法值回退表 Z，且不改变 `relocate_spawn_on_tinfo` 的动态占用语义。

以下保留为原建议与边界说明：

最小实现位置：

1. 在 `mob-runtime.js` 提供共享 `resolveSpawnZ(x, y, group, terrainContext)`，或由 `GameHub.ensureMobRuntime` 注入现有 `resolveSpawnZ` 选项；不要继续把默认实现固定为 `group.z`。
2. 顺序严格执行：`radius=0 → 表 Z`；否则 `无高度图 → 表 Z`；否则 `采点水格 → 表 Z`；否则 `heightmap 双线性采样`。
3. 同一解析器同时用于初始刷点、死亡重生与随机游荡目标；`progress_path_traversal` 的路径 Z 更新另接同一地形/水层解析，避免只在出生点贴地。
4. 保留并区分 `sourceTableZ`、`resolvedZ`、`resolutionReason`、`sampledWater`、`terrainZ` 与采样坐标，便于 QA 追踪；当前 `sourceTableZ` 已存在，但 `sourceZ` 被覆盖为解析后的值，缺少原因字段。
5. 不把 `relocate_spawn_on_tinfo` 当落点求解器；其动态占用计数语义单独留待碰撞/阻塞层实现。

### 6.3 QA 接入

1. 修复运行前后都可用 `qa-scene-grounding` 观察支撑间隙与 AABB 相交候选；契约脚本用于防止 pivot 公式与 NPC Z 策略退化。
2. 修复完成的标准是 `assert-placement-contracts.mjs` 默认模式退出码 `0`，而非仅在 `--report-only` 下输出 JSON。
3. 后续把该脚本接入 `gayax-web/scripts` 与 CI，至少保留：
   - 4 个 Titan 夹具的归一化策略与 world bounds；
   - 12 个 NPC 夹具的 radius/水/地形三分支；
   - 24 组 flags/yaw 旋转矩阵与行列式；
   - 地图接缝 `map-seam-qa`、水面 `water-world-qa`、场景支撑 `qa-scene-grounding` 作为独立验收层。

## 7. 验收清单

- [x] 4 个 Titan 网格的 `normalization.policy` 为 `preserve-origin`，`translation` 为零，且运行 bounds 误差 `≤0.01`。
- [x] `buildEnvironmentModelMatrix` 在原点矩阵夹具上平移 Y 等于 elevation，不叠加 `groundOffset`。
- [x] 普通 TOB/GOB 渲染使用源 elevation；`type4` 未经逆向闭合前不复用普通贴地分支。
- [x] Zone 299 的 8 个 radius 正陆地夹具重采最终采点地形；`2990757/759/907/3685` 保留表 Z。
- [x] 随机游荡 `/ 路径推进` 与重生复用同一 Z 解析器，实体暴露 `sourceTableZ/resolvedZ/resolutionReason`。
- [x] `relocate_spawn_on_tinfo` 的文档与代码不再表述为“落点坐标修正”。
- [x] 契约 QA 在严格模式返回 0；`qa-scene-grounding`、`map-seam-qa`、`water-world-qa` 无新增硬失败。

## 8.1 修复回填与验证（2026-12-17）

### 已完成

| 模块 | 修改文件 | 结果 |
| --- | --- | --- |
| 环境包导入 | `gayax-web/scripts/import-gayax-environment.js` | 直接建筑/GOB 组合改 `preserve-origin`，四 Titan 与全部直接建筑/组合 `translation=[0,0,0]`；环境包 `61,315,468 B`，SHA-256 `dd97999e75849fee7802197a73c0cd0645d139deacf4e5db3a589af487a78eea` |
| 环境元数据 | `gayax-web/src/environment-assets.js`、`environment-mesh.js` | 建筑声明 elevation 权威且不锚定地形；散布/植被显式保留 `terrainAnchoringRecommended=true`、`elevationAuthoritative=false` |
| 渲染与缓存 | `gayax-web/public/world-renderer.js` | 建筑默认使用源 elevation 与源 pivot，`groundOffset=0`；散布/植被显式地形锚定；扫描与缓存键包含锚定模式 |
| 场景 QA | `gayax-web/src/scene-grounding-qa.js` | 建筑/组合与散布/植被分派 resolved grounding，输出锚定与 elevation 权威字段 |
| NPC Z 解析 | `gayax-web/src/mob-runtime.js` | `radius`、水格、越界、无高度图与地形分支接入初刷、重生、布局位移、移动与 AI 结果协调 |
| 回归测试 | `gayax-web/test/{mob-runtime,environment-assets,world-renderer,scene-grounding-qa,multiplayer}.test.js` | 覆盖 pivot/elevation、缓存分派、Z 分支与活动实体输出 |

### 验证证据

- `node outputs/placement-reverse/assert-placement-contracts.mjs`：`95/95`、退出码 `0`、`failed=0`。
- 定向单测全部通过：`mob-runtime` 18/18、`environment-assets` 13/13、`world-renderer` 34/34、`scene-grounding-qa` 7/7、`multiplayer` 5/5、`mob-ai-integration + mob-ai-runtime-exact + mob-spawn-layout` 25/25、`vegetation-assets` 5/5、`world-render-performance` 22/22、`mob-ai` 16/16、`npc-shop-quest-integration` 串行 3/3、`gameplay-teleport-integration` 串行 4/4、`zone-terrain-seam` 3/3、`water-world-qa` 9/9、`map-connectivity-ux` 5/5。
- `node scripts/qa-scene-grounding.mjs --zone 299`：退出码 `0`、`zoneErrors=0`；环境 `3758 checked / 0 unresolved`、桥相关 `15`、悬空候选 `44`、穿地候选 `1193`、AABB 相交候选 `235`；NPC `3865 compared / over10=124`；巡逻 `over10=0`；水面 `64 intersection / 65 penetration`。报告 SHA-256：`28417abbb146ab1b53ad5e7ca5c33ba85e7f784b586091bc875099425960c49c`。
- `node scripts/map-seam-qa.mjs`：PASS，6 worlds / 29 seams / 0 failures。
- `node scripts/water-world-qa.mjs`：退出码 `0`、`hardFailures=0`；水面运行时仍为 `0/27`，属于独立 RR-W007 轨道，未作为本轮已修复项。
- 浏览器真实渲染烟雾 `node scripts/environment-render-smoke.mjs`：`status=passed`，`13/13` 断言通过；Zone 199 实绘 `26/307`、Zone 299 `6/384`、Zone 399 `2/156`，近场模型全部 ready，含 WebGL 上下文恢复与移动端视口。报告：`gayax-web/output/playwright/environment-render-report.json`（SHA-256 `db3dd9f69b516cf7386b82ccf6a996ee21adf67cf3f25c6d8227c31adb501955`）、`environment-render-report.md`（SHA-256 `caece87fe9467ab1a43fed754027fbcd40d1f42c9e505b6a4bf95b733390aa68`）；截图：`environment-zone{199,299,399}.png`、`environment-mobile-zone199.png`。
- 契约脚本 `git diff --check`：通过。未提交 Git。

## 8.2 残余风险与后续逆向

- 最终 draw 消费 `+0x50/+0x54/+0x58` 生成 world matrix 的调用链仍为 B 级；
- `FUN_00581850` 对特殊对象的坡度/高度算法尚未导出，`type4` 不能提前宣称与普通建筑同构；
- LinkMob 跟随者的生成上下文、巡逻路径中的水体 Z 规则与平台/静态碰撞层尚未纳入本轮断言；
- `qa-scene-grounding` 的支撑带与 AABB 相交仍是 C 级候选规则，最终需以原版固定机位像素与逐顶点可视化复核。

