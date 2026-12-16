# 原版 TOB/GOB 环境布局、建筑、散布物与经典植被网格归档

## 结论与证据边界

环境归档从原客户端 `map/tob` 的 39 份 `.tob`、`group0`–`group3` 的 48 份 `.gob`，以及 `building` / `objects` / `specials` / `trees` / `grass` 与对应 PNG GRS 包统一恢复 6 个现代可玩区的静态环境：

- **607 个真实网格资产**：239 个建筑/物件/特殊单体模型、242 个仅散布模型、40 个 GOB 组合、86 个经典植被模型。
- **1,208 张真实 PNG 贴图**、**11,150 个输出子网格**、**1,012,996 个顶点**、**691,519 个三角形**，网格文件合计 **100,714,900 字节**。
- **6,126 条可映射散布实例**（5,051 objects + 1,075 specials），其中 6,028 条可绘制；另有 2 条 type3 越界记录与 8 条 type4 模型越表记录被明确隔离。
- **5,649 条经典植被实例**（5,456 树 + 193 草），引用 38 个唯一模型；`type7` 按反汇编恢复的 `ftol` 阈值表转换。
- `worlds.js` 暴露 `world.environmentScene`、`world.scatterScene`、`world.vegetationScene` 与 `world.clientDetail`；`world-renderer.js` 统一消费环境模型并支持真实贴图、材质色、透明 pass、上下文恢复、分区裁剪及来源旧区的 detail/decal 地表层。
- 2026-12-16 E54 最新 Chromium 验收：建筑/地表 **13/13**（199/299/399 近场建筑实绘 `55/13/10`，三村出生点可见临时门模型 `0`）；植被/散布 **19/19**（199/299/399/499 植被实绘 `29/11/13/2`，散布物 `211/163/163/1`）。这证明当前近场资源与地表层可实绘，不代表六区全景 1:1 或碰撞/原版布置已闭合。

证据等级：

- **A：直接证据**：TOB/GOB 原始字节、旧区与现代区 bounds、模型组表、NIF 几何、PNG 包哈希，以及原客户端 `gayax.bin`（SHA-256 `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a`）的反汇编。
- **B：已确认的转换约定**：`20` 个客户端单位 = `1` 个服务端世界单位；`transformA` 作为偏航角、`transformB` 作为缩放、`boundExtent` 作为足印半径；GOB 组件 `flags` 的旋转分支已由 `FUN_00582ed0` 与矩阵辅助函数闭合。
- **未决边界**：TOB `type6/10`、TOB 散布物 `flags` 旋转分支、GOB `flags` 除旋转外的其他位语义、TOB `elevation` 是否权威高度、场景碰撞体、NIF 动画、`UseRealTree=true` 的 SpeedTree/SPT 与 268 DDS 映射。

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
- `type3/4`：objects/specials，进入独立 `scatter.layoutsByZone`；`rotationBranchStatus=unresolved`，仅以 `transformA` 作为推断偏航。
- `type0/1/7`：经典植被路径；`type7` 在 `UseRealTree=false` 时经 `ftol(transformB)` 查 `trees/table.txt` 首匹配转换。
- `type100–103`：`group0`–`group3` GOB 组合，展开为独立兄弟组件。
- `type6/10`：不进入渲染布局；`type10` 的 636 条记录完整保留头字段与 32 字节 `rawHex`，`renderable=false`。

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

全部 963 条 GOB 组件中 934 条 `flags=0`，29 条非零：`0x0003=3`、`0x8000=1`、`0x8001=23`、`0x8003=2`，分布在 11 个 GOB 文件。当前实现只让低位字节与 bit15 参与旋转矩阵；其余标志位在其他子系统中的碰撞、阴影、动画语义仍未验证，原始 `flags` 全部保留。资产归档中的组件 `flagsStatus` 对非零值标记为 `nonzero-rotation-decoded-other-bits-unverified`。

### 服务端坐标、反射与缩放

```text
serverWorldX = clientWorldX / 20
serverWorldY = clientWorldY / 20
elevationWorld = elevation / 20
modernLocalX = serverWorldX - modernBounds.minX
modernLocalY = serverWorldY - modernBounds.minY
```

户外 NIF 保留 Y-up 的反射映射为 `(x, y, z) -> (x, z, +y)`，行列式为 `-1`；网格构建同步变换法线并反绕序补偿，使三角形绕序与法线继续保持一致。模型有效缩放为 `0.05`。`elevationAuthoritative=false`，世界层应优先贴合真实地形，而不是把 TOB elevation 当作确定地面高度。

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
- 6,126 条映射记录中 98 条因 19 个失败模型而不可绘制，可绘制实例 **6,028** 条。
- 非零 flags 124 条（type3 98、type4 26）；当前仍标记 `rotationBranchStatus=unresolved`，只把 `transformA` 作为推断偏航，不声称已解释轴旋转分支。
- `collisionApplied=false`、`elevationAuthoritative=false`、`rotationAuthoritative=false`。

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

- 资产构成：239 个建筑/物件/特殊单体模型（含 1 个失败模型）、242 个仅散布模型、40 个 GOB 组合、86 个植被模型，共 607 个；散布路径共引用 356 个唯一模型（其中 114 个与建筑/组合路径共享）。
- 54,036 个源 NIF 子网格中，42,886 个因 `NiAVObject` 位 `0x0001` 或 collision/collsion/_col 分支作为碰撞/占位代理被显式跳过；`skippedUntexturedShapes=0`，18 个可见无贴图但带材质颜色信息的子网格得以保留。
- `ge_partizan02.NIF` 因 `NiDirectionalLight` 引用超出当前解析器能力而失败，并导致 `group-el-tent02` 的一个组件失败；其余 22 个组件继续渲染。
- `ge_fire02.NIF` 的唯一可见三角形位于普通场景分支且带 `NiMaterialProperty`，已按真实材质色恢复。
- 共 19 个失败 NIF 资产，影响散布路径 98 条实例；失败模型不以占位几何替代，保留在 `failures.meshFailures` 与 `failures.scatterMeshFailures`。
- 同名贴图跨包内容不同时按组件来源包隔离：内容不同的非主包贴图以 `<package>__<source-file>.png` 落盘，并在网格包与 PNG 清单保留 `sourceFileName`、`sourcePackage`、`sha256`。消费方必须使用网格包内实际 `texture.fileName` / `texture.url`。

## 产物与接口

- 布局与资产统一主归档：`imports/gayax-environment.json`（58,650,757 字节，SHA-256 `744bab458c208d179688642dbe5ccbc1da12f34f7068ab93ec61f29251788f6d`）。
- 导入清单：`imports/gayax-environment.manifest.json`（39,767 字节，SHA-256 `48da248159743540cffc039a0b3e22502eda1f3995d44e4a6d51f70da746ce3f`）。
- 网格：`imports/gayax-environment-assets/meshes/*.json`（607 个）。
- 贴图：`imports/gayax-environment-assets/textures/*.png`（1,208 个）。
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
4. GOB 组合内部矩阵已消费组件 `flags` 的旋转分支；TOB 散布物旋转分支仍未闭合，渲染端不得将其视为权威朝向。
5. 使用网格内 `texture.url` 加载 PNG，不按 NIF 原始文件名自行推导；带真实材质色的 primitive 使用共享白纹理与 diffuse 值。
6. 散布物读取 `scatter-layouts/:zoneId.json` 与同一网格/贴图接口；植被读取 `vegetation-layouts/:zoneId.json` 并独立预算与绘制。
7. `collisionApplied=false`；是否增加碰撞、权威高度或可破坏交互应由后续独立阶段完成，不得把当前层称为完整场景 1:1。

## 验证

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node scripts/import-gayax-environment.js
node --test test/environment-assets.test.js test/vegetation-assets.test.js
```

定向测试覆盖：39 份 TOB / 48 份 GOB 精确计数、旧区组合与 9 条越界记录、GOB 扁平兄弟矩阵、非零 `flags` 的 X/Y 轴切换与 `M_yaw × M_axis` 乘序、真实 `el_windmill.gob` 组件矩阵、马厩内部家具对齐与出生点不重叠、607 个网格全部 primitive 几何解码与统计闭环、1,208 张 PNG 哈希与跨包隔离、散布与植被六区统计、失败资产留痕、白名单 API 与 HEAD/404/路径穿越、空输出目录字节级确定性导入。

当前环境定向测试：`test/environment-assets.test.js` **10/10 通过**（2026-12-16）。

E54 浏览器/地表验收：

- `output/playwright/environment-render-report.json`：**13/13**，1,522,587 B / SHA-256 `F514F5B1B0EC2F4311B4AF6CAB4BAAB714CFED2FF6109B95EBC0488428997D03`。三村真实 detail/decal 上传统计为 `49+20`、`77+20`、`83+20`，均 `runtime-ready`、`failedAssetCount=0`；建筑近场绘制 `55/13/10`，临时门 `total/real/fallback/placements = 0`。
- `output/playwright/vegetation-render-report.json`：**19/19**，1,790,660 B / SHA-256 `4189F46C58936995968997E86C8B12967C3B7A54C7243E5D0C0E63CBE2558BF3`。199/299/399/499 真实植被 `29/11/13/2`、真实散布物 `211/163/163/1`；散布物失败模型按预期过滤且不发起无效请求，Zone 499 近场预算无饥饿，WebGL 上下文恢复成功，移动端与网络/服务端错误为 0。
- 地表候选混合与运行边界统一记录在 [DETAIL-LANDSCAPE-LAYERS.md](DETAIL-LANDSCAPE-LAYERS.md)：候选 A 已运行，精确 `ColorOp/AlphaOp`、decal RGB 与 `lg` 用途尚未确认。

## 多 Zone 拼合、传送与密度审计

`output/zone-composition-audit.json` 与 `.md` 记录六区底图拼合、传送触发盒与密度问题：

- 6 个现代世界由 30 张旧区底图拼成 mosaic，未覆盖区域使用程序化回退；16 对 AABB 重叠，但 `122/222/322` 为独立祭坛、`410` 为独立世界，不能拼成单一全局网格。`399←300–304` 已入归档并在 importer evidence 中修正。
- 34 个直接 `ZoningPoint` 方向已改为走进 2D 触发盒自动换图，并按命中的源坐标 + 原版 `delta` 投影到达点；36 个方向全部 `visible=false` / `visibleInWorld=false`，不再绘制出生点临时门。`499↔410` 采用 499 成员矩形与 410 周边 220 单位带作为 Web 近似，不能冒充原版独立事件链。
- 人口/怪物重叠审计仍有效；环境归档只提供原始建筑、散布与植被坐标，不替代传送触发盒和地形落点权威数据。相关自动换图与边界见 [M5-MAPS-COMBAT-LOOP.md](M5-MAPS-COMBAT-LOOP.md)。
