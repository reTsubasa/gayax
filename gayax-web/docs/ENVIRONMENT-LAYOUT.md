# 原版 TOB/GOB 环境布局、建筑网格与贴图归档

## 结论与证据边界

本轮从原客户端 `map/tob` 的 39 份 `.tob` 与 `TObjects` 归档的 48 份 `.gob` 恢复 6 个现代可玩区的静态建筑布局，并把引用的真实 NIF/PNG 转为 278 个可解码 WebGL 网格资产。当前 `worlds.js` 已暴露 `world.environmentScene`，`world-renderer.js`/`game-app.js` 已完成网格抓取、纹理缓存隔离、近场预载、GPU 上传、不透明/透明 pass、上下文恢复、缓存释放与诊断接线。2026-12-16 Chromium 三村近场验收 **10/10 通过**，但只证明近场模型已加载并绘入 WebGL，不代表六区全景 1:1 视觉验收完成。

- **A：原版直接证据**：TOB/GOB 字节、旧区与现代区 bounds、模型组表、GOB 组表、NIF 几何与 PNG 源包哈希。
- **B：推断约定**：TOB `transformA` 作为偏航角、`transformB` 作为缩放、`boundExtent` 作为足印半径；GOB 根变换乘以组件局部变换；`20` 个客户端单位 = `1` 个服务端世界单位。
- **未决边界**：GOB/TOB 非零 flags 语义、TOB type 7/10、顶层 type 3/4 散布物、TOB elevation 是否为权威落点高度、场景碰撞体与 NIF 动画。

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

分派：`0=trees`、`1=grass`、`2=building`、`3=objects`、`4=specials`、`6=noconvert`、`100–103=group0–group3`。`7` 与 `10` 保持原始记录且标记未决，不生成建筑资产。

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

本轮渲染资产仅覆盖 type `2` 建筑与 type `100–103` GOB 组合。6 个现代区的 type 2/100 记录共 1,107 条（其中 `399` 已补入旧区 `300` 的 7 条建筑/组实例）：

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

## 模型、贴图与失败边界

6 个现代区共引用 240 个唯一 NIF 模型与 40 个唯一 GOB 文件。实际产物：

- 238 个单体模型资产（建筑 108、物件 111、特殊件 19；引用模型原为 240 个，其中 2 个物件失败）。
- 40 个 GOB 组合资产，共 4,186 条可渲染区组件引用。
- 631 组原始 PNG 文件名在碰撞隔离后落盘为 632 个唯一 PNG。
- 5,051 个带贴图子网格、539,947 顶点、384,700 三角形。
- 34,672 个源 NIF 子网格中有 29,621 个缺少基础槽贴图，明确跳过且不生成替代贴图。

恢复与失败策略：

- 使用现有 `parseNif` 的 `NiTriStrips` / `NiTriStripsData` / `NiUVController` / `NiUVData` / `NiGravity` 选项，使 19 个原块表报错模型中的 18 个成功恢复，包括椅子、书架、床、桌、围栏与篮子。
- `ge_partizan02.NIF` 仍因 `NiDirectionalLight` 引用超出当前解析器能力而失败；`ge_fire02.NIF` 可解析但没有基础贴图三角形。两者均记入 `failures.meshFailures`，不伪造占位模型。
- `group-el-tent02` 内包含 `ge_partizan02.NIF`，该组件记入组合包的 `source.failedComponents`，其余 22 个组件继续成功渲染。
- `ge_basket01_00.png`、`ge_fence01_00.png`、`ge_fence02_00.png` 等文件名在 `objects_png.grs` 与 `specials_png.grs` 中内容不同。导入器按所属组件包优先解析；内容不同的非主包贴图以 `<package>__<source-file>.png` 隔离落盘，并在网格包与 PNG 清单中保留 `sourceFileName`、`sourcePackage`、`sha256`。消费方必须使用网格包内实际 `texture.fileName` / `texture.url`，不能自行按 NIF 原始名映射。

## 产物与接口

- 布局与资产主归档：`imports/gayax-environment.json`（23,689,754 字节，SHA-256 `211535f12098eac26e150a63433de3e9a57163cc5d9d8f3c22d4c86229a5ac17`）。
- 导入清单：`imports/gayax-environment.manifest.json`。
- 网格：`imports/gayax-environment-assets/meshes/*.json`（278 个）。
- 贴图：`imports/gayax-environment-assets/textures/*.png`（632 个）。
- 布局解析器：`src/environment-layout.js`。
- 网格构建器：`src/environment-mesh.js`。
- 节点白名单读取：`src/environment-assets.js`。
- 导入器：`scripts/import-gayax-environment.js`（`npm run import:environment`）。

HTTP API：

- `GET/HEAD /api/environment-assets/manifest`
- `GET/HEAD /api/environment-assets/layouts/<199|299|399|410|499|599>.json`
- `GET/HEAD /api/environment-assets/meshes/<asset-id>.json`
- `GET/HEAD /api/environment-assets/textures/<fileName>.png`

错误码：`ENVIRONMENT_LAYOUT_NOT_FOUND`、`ENVIRONMENT_MESH_NOT_FOUND`、`ENVIRONMENT_TEXTURE_NOT_FOUND`。路由、资产 ID、PNG 名、相对路径与字节长度均走白名单校验。

## 世界层接入契约

### 当前接线状态

- 已完成：`src/environment-assets.js` 的 `getEnvironmentSceneLayout(zoneId)`、`src/worlds.js` 的 `world.environmentScene`、`publicWorld()` / `worldSummary()` 载荷、`game-app.js` 路径注入，以及 `public/world-renderer.js` 的 `fetchEnvironmentModelJson` / `requestEnvironmentModel` / `preloadEnvironmentAssets` / `drawEnvironment` / `drawEnvironmentBlendedPass` / `environmentAssetState`。
- 纹理缓存键改为 `kind|url|fileName` 复合键，隔离环境、角色等同名贴图；近场资产按玩家距离与足印筛选并小批补载；透明子网格进入延迟透明 pass；上下文丢失后重建，资源清空/释放时同步清理；诊断写入 `gameCanvas.dataset.characterAssets`。
- 有真实 `environmentScene` 时停用三村临时 `world.props`，避免建筑叠加；临时陈设仍作为历史回退资产保留，不再伪装成主场景。
- 2026-12-16 Chromium：Zone 199/299/399 分别 `real=62/30/18`、`considered=77/46/22`、`culled=230/338/134`、`skipped(terrain-not-ready)=15/16/4`、`blended=0/0/2`，近场预载 19/20/16 个模型；临时陈设 `real=0`；模型/PNG 请求均 200，上下文恢复、移动端及错误 0 通过。
- 未完成边界：近场模型不是六区逐建筑全景验收；Zone 199/299/399 截图仍存在高密度怪物/角色遮挡。`type0/1/3/4/6/7` 植被与散布物未进入环境导入/渲染，`type10` 界内 0；场景碰撞、动画、阴影、非零 flags 与精确地形材质未闭合。

1. 读取 manifest 后，按当前 `zoneId` 取 `layoutsByZone[String(zoneId)].records`；每条记录包含 `assetId`、`coordinate.modernLocalX/Y`、`derivedTransform.yawRadians/scale`、`raw.boundExtent` 与来源索引。
2. 从 `/api/environment-assets/meshes/<assetId>.json` 懒加载网格并解码；`category=environment`、`packageFormat=gayax-environment-mesh-v1`、`recommendedScale=0.05`。`bounds` 与 `footprintRadiusSource` 使用客户端原始单位，`footprintRadius` / `footprintRadiusWorld` 已乘缩放并存为世界单位。
3. 以地形高度锚定模型最低点，叠加 TOB 偏航/缩放；`bounds.min[1]=0`，单体保留 XZ 根原点，GOB 组合保留根 XZ 与组件相对布局。
4. 使用网格内 `texture.url` 加载 PNG，不重新按 NIF 原始文件名猜测。
5. `collisionApplied=false`；是否添加世界碰撞应由后续独立阶段决定。`type0/1/3/4/6/7` 植被与顶层散布物仍未接入，`type10` 界内 0；不得把这层建筑绘制称为完整环境 1:1。

## 验证

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
npm run import:environment
node --test test/environment-assets.test.js
```

定向测试覆盖：39 份 TOB / 48 份 GOB 精确计数、旧区组合与 9 条越界记录、GOB 根/局部矩阵、6 区实例统计、278 个网格全部 primitive 几何解码与统计闭环、632 张 PNG 哈希与碰撞隔离、失败资产留痕、白名单 API 与 HEAD/404/路径穿越、空输出目录字节级确定性导入。

renderer/浏览器验收：

- Node 定向 `world-renderer + environment-assets` **25/25**，`village-props + etc-zone-runtime + interior-scene-camera` **14/14**；全量 Node **61 文件 327/327**。
- `node scripts/environment-render-smoke.mjs` 生成 `output/playwright/environment-render-report.json` **411,122 B**（SHA-256 `53b65ce2fa7c9b00038b836b5f88a15172fd8e3a5e7fada0d1cdc083101f3017`）与 `.md` **930 B**（SHA-256 `5a5891d656306aa0828e2ba5bcdfb21b79d87a5a2e2fbe1b6f8ad48081269a14`），断言 **10/10**。

## 多 Zone 拼合、传送与密度审计

`output/zone-composition-audit.json`（128,573 B，SHA-256 `5ae6ec992c01fc0af76095ddd3515034d92ff5a3e1bb570f294612447fa35064`）与 `.md`（20,064 B，SHA-256 `862f32c5dbf242d5d40851d3c6985cecb2c97639a5413e0a94dec88e364241b4`）给出当前边界：

- 6 个现代世界由 30 张旧区底图拼成 mosaic，覆盖率 `62.5% / 52.0833% / 62.5% / 100% / 45.4545% / 100%`，未覆盖区是程序化回退；16 对 AABB 重叠，但 `122/222/322` 为独立祭坛、`410` 为独立世界，不能拼成单一全局网格。`399←300–304` 已入归档，但导入器 evidence 文案仍误写 `301–304`，列入待修。
- 34 个直接 `ZoningPoint` 门目前 **0/34** 落在自身 `triggerBox`，到达点仅 **7/34** 落入平移矩形；到达误差中位 `3221.189`、最大 `16953.837`，`120↔199` 有约 261 单位边界偏差。`validateTravel` 只验邻接，`handleTravel` 尚未使用 `triggerCenter + delta`。
- 三村出生点 800 兴趣半径内可见实体 `78/58/75`；全量 15,621 实体固定种子重叠对经上限 120 的松弛仅从 `29,750→18,303`，LinkMob 有 95 个刚体组。截图堆叠源于原版高密度刷点、位移上限和出生聚点叠加，并非全部怪刷到同一个全局点；正式 1:1 修复需重做触发盒/落点、地形/水体落点与密度展示预算。
