# 原版 TOB/GOB 环境布局、建筑与经典植被网格归档

## 结论与证据边界

环境归档从原客户端 `map/tob` 的 39 份 `.tob`、48 份 `.gob`，以及 `trees` / `grass` / `trees_png` / `grass_png` 四个 GRS 包统一恢复 6 个现代可玩区的静态建筑与默认 `UseRealTree=false` 经典植被。当前统一产物为 **364 个网格资产（278 建筑 + 86 植被）、727 张 PNG、7,211 个子网格、405 个真实材质色子网格、593,983 顶点、432,642 三角**。`worlds.js` 同时暴露 `world.environmentScene` 与 `world.vegetationScene`；`world-renderer.js`/`game-app.js` 已完成建筑与植被独立预载、复合缓存键、GPU 上传、不透明/透明 pass、上下文恢复、缓存释放与诊断接线。2026-12-16 最新 Chromium 建筑近场验收 **10/10**（199/299/399 绘制 `62/29/18`），植被三区验收 **12/12**（199/299/499 绘制 `106/56/10`）；两者仅证明近场真实模型可加载并绘入 WebGL，不代表六区全景 1:1 完成。

- **A：原版直接证据**：TOB/GOB 字节、旧区与现代区 bounds、模型组表、GOB 组表、NIF 几何与 PNG 源包哈希。
- **B：推断约定**：TOB `transformA` 作为偏航角、`transformB` 作为缩放、`boundExtent` 作为足印半径；GOB 根变换乘以组件局部变换；`20` 个客户端单位 = `1` 个服务端世界单位。
- **未决边界**：GOB/TOB 非零 flags 语义、TOB type 10、顶层 type 3/4/6 散布物、TOB elevation 是否为权威落点高度、场景碰撞体与 NIF 动画。`type7` 仅在经典植被路径按反汇编规则转换为 `type0`。

类型 `100–103` 是 GOB 组合建筑组（`group0`–`group3`），不是单体建筑；单体建筑是 type `2`。原归档分析中“type 100 = building”的表述已在代码与本文更正。

## 旧拆分区的现代组合

| 现代区 | 合并的旧 TOB 区 |
| --- | --- |
| `199` 北海之国 | `100, 101, 102, 103, 104` |
| `299` 辽野之国 | `200, 201, 202, 203, 204` |
| `399` 日出之国 | `300, 301, 302, 303, 304` |
| `410` 自由城市妮塔 | `410` |
| `499` 国界 | `400, 401, 402, 403, 404, 405, 406, 407, 408, 409` |
| `599` 红沙漠岛 | `500, 501, 502, 503` |

`410` 同时属于 `499` 的地理矩形，但在组合表中严格独立，不并入 `499`，避免建筑重复实例化。每个旧区使用 `imports/gayax-content.json` 中自身 `server.bounds`；现代区边界用于最终可见性筛选。

## 二进制布局与坐标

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

分派：`0=trees`、`1=grass`、`2=building`、`3=objects`、`4=specials`、`6=noconvert`、`100–103=group0–group3`。建筑 pass 不消费 `type7/10`；植被 pass 只把 `type7` 按 `UseRealTree=false` 查表转换为 `type0`，`type10` 与 `type3/4/6` 散布物仍不进入当前渲染归档。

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

首条记录作为根组件；其余组件矩阵按 `rootMatrix × localMatrix` 合成，再与 NIF 场景图矩阵合并。934 条 flags 为 0，29 条非零 flags 原样保留并记录为未验证变换；没有静默声称已解释其碰撞、阴影或动画语义。

### 服务端坐标与渲染坐标

```text
serverWorldX = clientWorldX / 20
serverWorldY = clientWorldY / 20
elevationWorld = elevation / 20
modernLocalX = serverWorldX - modernBounds.minX
modernLocalY = serverWorldY - modernBounds.minY
```

NIF 坐标系由 `(x, y, z)` 转为 WebGL `(x, z, -y)`；模型有效缩放为 `0.05`。布局记录同时保留原始 `clientWorldX/Y/elevation/transform*`、旧区局部坐标、现代区局部坐标与 `elevationWorld`。`elevationAuthoritative=false`，世界层应优先贴合真实地形，而不是把 TOB elevation 当作确定地面高度。

## 实例统计与越界审计

建筑 pass 覆盖 type `2` 建筑与 type `100–103` GOB 组合；经典植被 `type0/1/7` 另在下一节统计。6 个现代区的 type 2/100 记录共 1,107 条（其中 `399` 已补入旧区 `300` 的 7 条建筑/组实例）：

| 现代区 | 原始 TOB 记录 | in-bound 建筑/组实例 | 单体建筑 | GOB 组实例 | 展开组件 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `199` | 4,623 | 307 | 298 | 9 | 145 |
| `299` | 3,875 | 384 | 367 | 17 | 292 |
| `399` | 1,701 | 156 | 49 | 107 | 2,082 |
| `410` | 30 | 8 | 0 | 8 | 72 |
| `499` | 2,519 | 163 | 73 | 90 | 1,097 |
| `599` | 524 | 80 | 9 | 71 | 498 |
| **合计** | **13,174** | **1,098** | **796** | **302** | **4,186** |

另外 9 条记录位于其现代区边界之外，保留在 `outOfBoundsRecords` 并排除出 `layoutsByZone`：

- `299` / 旧区 `201`：索引 `999`（组 `6`）、`1000`（组 `22`）；
- `299` / 旧区 `202`：索引 `604`（组 `12`）、`605`（组 `10`）；
- `399` / 旧区 `302`：索引 `230–234`（单体建筑 `43, 43, 68, 43, 43`）。

9 个越界组实例展开出 59 条组件；全部 306 个组实例共展开 4,245 条组件。

## 经典植被布局（`UseRealTree=false`）

`src/vegetation-layout.js` 读取 `trees.txt`（41 模型）、`grass.txt`（45 模型）与 `trees/table.txt`（139 行），并对 39 份 TOB 中现代区界内的 `type0/1/7` 记录构建独立植被布局：

- 原始经典树记录 5,460 条，其中 4 条 `type0 id=41–44` 超出 `trees.txt`，保留为 unresolved；可渲染树 **5,456**，其中合法 `type0` 1,968、`type7` 3,488。
- `type7` 按反汇编确认的 `ftol(transformB)` 到 `table.txt` 阈值首匹配，再取对应 model/scale；**3,409** 条匹配，**79** 条因阈值未命中、零/非法缩放或目标缺失回退 `id=0, scale=1`。
- 草记录 **193** 条；可渲染植被合计 **5,649** 个实例，引用 38 个不同资产，归档 86 个植被模型（树 41、草 45）。
- 模型构建保留真实 `NiMaterialProperty` material color；86 个模型共 405 个材质色子网格，不得按“缺贴图”丢弃。真实贴图仍按 NIF 基础槽解析。

| 现代区 | 树实例 | 草实例 | 可渲染记录 | unresolved |
| --- | ---: | ---: | ---: | ---: |
| `199` | 1,593 | 14 | 1,607 | 4 |
| `299` | 1,072 | 104 | 1,176 | 0 |
| `399` | 842 | 75 | 917 | 0 |
| `410` | 9 | 0 | 9 | 0 |
| `499` | 1,812 | 0 | 1,812 | 0 |
| `599` | 128 | 0 | 128 | 0 |
| **合计** | **5,456** | **193** | **5,649** | **4** |

该路径严格对应默认 `UseRealTree=false`；`UseRealTree=true` 的 SPT/SpeedTree 模型、268 DDS 贴图映射、`type3/4/6/10` 顶层散布物尚未恢复。

## 模型、贴图与失败边界

6 个现代区建筑共引用 240 个唯一 NIF 模型与 40 个唯一 GOB 文件；植被引用 38 个不同归档模型。统一实际产物：

- 238 个单体模型资产（建筑 108、物件 111、特殊件 19；引用模型原为 240 个，其中 2 个物件失败）。
- 40 个 GOB 组合资产，共 4,186 条可渲染区组件引用。
- 86 个植被资产（树 41、草 45），包含 405 个真实材质色子网格。
- 631 组原始 PNG 文件名在碰撞隔离后落盘为 632 个唯一 PNG。
- 统一资产合计 7,211 个输出子网格；建筑原有 5,051 个带贴图子网格、539,947 顶点、384,700 三角形，植被补齐其余几何与 405 个材质色子网格。统一合计 593,983 顶点、432,642 三角形。
- 建筑 34,672 个源 NIF 子网格中有 29,621 个缺少基础槽贴图并跳过；植被中带真实 `NiMaterialProperty` 的 primitive 使用材质色保留，不生成伪贴图。

恢复与失败策略：

- 使用现有 `parseNif` 的 `NiTriStrips` / `NiTriStripsData` / `NiUVController` / `NiUVData` / `NiGravity` 选项，使 19 个原块表报错模型中的 18 个成功恢复，包括椅子、书架、床、桌、围栏与篮子。
- `ge_partizan02.NIF` 仍因 `NiDirectionalLight` 引用超出当前解析器能力而失败；`ge_fire02.NIF` 可解析但没有基础贴图三角形。两者均记入 `failures.meshFailures`，不伪造占位模型。
- `group-el-tent02` 内包含 `ge_partizan02.NIF`，该组件记入组合包的 `source.failedComponents`，其余 22 个组件继续成功渲染。
- `ge_basket01_00.png`、`ge_fence01_00.png`、`ge_fence02_00.png` 等文件名在 `objects_png.grs` 与 `specials_png.grs` 中内容不同。导入器按所属组件包优先解析；内容不同的非主包贴图以 `<package>__<source-file>.png` 隔离落盘，并在网格包与 PNG 清单中保留 `sourceFileName`、`sourcePackage`、`sha256`。消费方必须使用网格包内实际 `texture.fileName` / `texture.url`，不能自行按 NIF 原始名映射。

## 产物与接口

- 布局与资产统一主归档：`imports/gayax-environment.json`（40,231,720 字节，SHA-256 `1080330493efd9f8fc9f7add6b52cd67cb156342c1f2cd10da7ae431bf061e63`）。
- 导入清单：`imports/gayax-environment.manifest.json`。
- 网格：`imports/gayax-environment-assets/meshes/*.json`（364 个：278 建筑 + 86 植被）。
- 贴图：`imports/gayax-environment-assets/textures/*.png`（727 个：632 建筑 + 95 植被）。
- 布局解析器：`src/environment-layout.js`。
- 植被布局与 `type7` 转换：`src/vegetation-layout.js`。
- 网格构建器：`src/environment-mesh.js`。
- 节点白名单读取：`src/environment-assets.js`。
- 导入器：`scripts/import-gayax-environment.js`（`npm run import:environment`）。

HTTP API：

- `GET/HEAD /api/environment-assets/manifest`
- `GET/HEAD /api/environment-assets/layouts/<199|299|399|410|499|599>.json`
- `GET/HEAD /api/environment-assets/vegetation-layouts/<199|299|399|410|499|599>.json`
- `GET/HEAD /api/environment-assets/meshes/<asset-id>.json`
- `GET/HEAD /api/environment-assets/textures/<fileName>.png`

错误码：`ENVIRONMENT_LAYOUT_NOT_FOUND`、`ENVIRONMENT_MESH_NOT_FOUND`、`ENVIRONMENT_TEXTURE_NOT_FOUND`。路由、资产 ID、PNG 名、相对路径与字节长度均走白名单校验。

## 世界层接入契约

### 当前接线状态

- 已完成：`src/environment-assets.js` 的 `getEnvironmentSceneLayout(zoneId)` / `getVegetationSceneLayout(zoneId)`、`src/worlds.js` 的 `world.environmentScene` / `world.vegetationScene`、`publicWorld()` / `worldSummary()` 载荷、`game-app.js` 路径注入，以及 `public/world-renderer.js` 的统一环境模型缓存、建筑/植被独立预载与绘制、透明 pass、材质色 primitive 和分项诊断。3D 角色舞台显式清空 `vegetationScene`，继续保持 `terrain-only`。
- 纹理缓存键改为 `kind|url|fileName` 复合键，隔离环境、角色等同名贴图；近场资产按玩家距离与足印筛选并小批补载；透明子网格进入延迟透明 pass；上下文丢失后重建，资源清空/释放时同步清理；诊断写入 `gameCanvas.dataset.characterAssets`。
- 有真实 `environmentScene` 时停用三村临时 `world.props`，避免建筑叠加；临时陈设仍作为历史回退资产保留，不再伪装成主场景。
- 2026-12-16 建筑 Chromium：Zone 199/299/399 分别 `real=62/29/18`，近场预载 19/20/16 个模型；临时陈设让位，模型/PNG 请求、上下文恢复、移动端与错误均通过。
- 2026-12-16 植被 Chromium：Zone 199/299/499 分别 `real=106/56/10`、`candidate=106/56/10`、`cappedByBudget=0/0/0`、`materialColorInstances=106/54/10`、`drawCalls=1902/1760/1000`；299 同时绘制 36 树与 20 草，模型缓存每资产仅请求一次，无伪材质贴图请求。独立 vegetation 预算先距离裁剪/排序再应用上限，避免远场大量实例挤掉近场树草；上下文恢复、移动端与网络错误通过。
- 未完成边界：近场模型不是六区逐模型全景验收；建筑与植被仍可见高密度角色/怪物遮挡。经典 `type0/1/7` 已接入，但 `SPT/SpeedTree`、268 DDS 映射、`type3/4/6/10` 散布物、场景碰撞、动画、阴影、非零 flags 与精确地形材质未闭合。

1. 读取 manifest 后，按当前 `zoneId` 取 `layoutsByZone[String(zoneId)].records`；每条记录包含 `assetId`、`coordinate.modernLocalX/Y`、`derivedTransform.yawRadians/scale`、`raw.boundExtent` 与来源索引。
2. 从 `/api/environment-assets/meshes/<assetId>.json` 懒加载网格并解码；`category=environment`、`packageFormat=gayax-environment-mesh-v1`、`recommendedScale=0.05`。`bounds` 与 `footprintRadiusSource` 使用客户端原始单位，`footprintRadius` / `footprintRadiusWorld` 已乘缩放并存为世界单位。
3. 以地形高度锚定模型最低点，叠加 TOB 偏航/缩放；`bounds.min[1]=0`，单体保留 XZ 根原点，GOB 组合保留根 XZ 与组件相对布局。
4. 使用网格内 `texture.url` 加载 PNG，不重新按 NIF 原始文件名猜测。
5. 植被读取 `/api/environment-assets/vegetation-layouts/:zoneId.json` 与同一统一网格/PNG 接口，按 `world.vegetationScene` 独立预载和绘制；带有真实材质色的 primitive 使用共享 1×1 白纹理与 `NiMaterialProperty` diffuse，不推导伪贴图请求。
6. `collisionApplied=false`；是否添加世界碰撞应由后续独立阶段决定。`type3/4/6/10` 植被与顶层散布物仍未接入；不得把这层环境绘制称为完整场景 1:1。

## 验证

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
npm run import:environment
node --test test/environment-assets.test.js test/vegetation-assets.test.js
```

定向测试覆盖：39 份 TOB / 48 份 GOB 精确计数、旧区组合与 9 条越界记录、GOB 根/局部矩阵、6 区建筑统计、`type7 ftol` 首匹配/回退与 4 条越表 unresolved、六区树草统计、364 个网格全部 primitive 几何解码与统计闭环、727 张 PNG 哈希与碰撞隔离、失败资产留痕、白名单 API 与 HEAD/404/路径穿越、空输出目录字节级确定性导入。

renderer/浏览器验收：

- R-031 定向 Node `vegetation-assets + character-stage + environment-assets + world-renderer` **39/39**。
- 最终全量 Node（`--test-concurrency=4`，`duration_ms=72795.0484`）为 **65 个测试文件、344 tests / 343 pass / 1 fail / 0 cancelled / 0 skipped**；唯一失败 `zoning-points.test.js:106` 是外部 VMDK 描述符 `1887 B` 对 `1909 B` 的既有漂移。全量期间修复了三处旧绘制顺序契约，最终传送与门户测试通过。
- `node scripts/environment-render-smoke.mjs` 当前产物为 `environment-render-report.json` **529,742 B**（SHA-256 `afffe685dc525cad2b057d538107406f2e47f35dc767b909a5bd1fa650c5ac19`）与 `.md` **930 B**（SHA-256 `2c58bc3b4b954c2ac6c8e5b77806c3b8c9d92186b6eff9519e4239093e88aa8d`），断言 **10/10**；E51 时期 `411,122 B / 53b65...` 的报告身份已是历史快照。
- `node scripts/vegetation-render-smoke.mjs` 生成 `vegetation-render-report.json` **371,206 B**（SHA-256 `cff4bd71a017cd0870b7c285664c3ed77486c80623a1177f1fc4bf8358b5f142`）与 `.md` **1,230 B**（SHA-256 `9276ed7af07ee20d4667817006a14cd2e3c8f873a2094df54a39a75561d29443`），断言 **12/12**。

## 多 Zone 拼合、传送与密度审计

`output/zone-composition-audit.json`（128,573 B，SHA-256 `5ae6ec992c01fc0af76095ddd3515034d92ff5a3e1bb570f294612447fa35064`）与 `.md`（20,064 B，SHA-256 `862f32c5dbf242d5d40851d3c6985cecb2c97639a5413e0a94dec88e364241b4`）给出当前边界：

- 6 个现代世界由 30 张旧区底图拼成 mosaic，覆盖率 `62.5% / 52.0833% / 62.5% / 100% / 45.4545% / 100%`，未覆盖区是程序化回退；16 对 AABB 重叠，但 `122/222/322` 为独立祭坛、`410` 为独立世界，不能拼成单一全局网格。`399←300–304` 已入归档，但导入器 evidence 文案仍误写 `301–304`，列入待修。
- 34 个直接 `ZoningPoint` 门目前 **0/34** 落在自身 `triggerBox`，到达点仅 **7/34** 落入平移矩形；到达误差中位 `3221.189`、最大 `16953.837`，`120↔199` 有约 261 单位边界偏差。`validateTravel` 只验邻接，`handleTravel` 尚未使用 `triggerCenter + delta`。
- 三村出生点 800 兴趣半径内可见实体 `78/58/75`；全量 15,621 实体固定种子重叠对经上限 120 的松弛仅从 `29,750→18,303`，LinkMob 有 95 个刚体组。截图堆叠源于原版高密度刷点、位移上限和出生聚点叠加，并非全部怪刷到同一个全局点；正式 1:1 修复需重做触发盒/落点、地形/水体落点与密度展示预算。
