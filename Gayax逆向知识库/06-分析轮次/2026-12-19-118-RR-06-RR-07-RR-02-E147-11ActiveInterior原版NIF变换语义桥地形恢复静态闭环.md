# RR-06/RR-07/RR-02-E147：11 Active Interior 原版 NIF 变换、语义桥与地形恢复静态闭环

- `evidenceId: E147`；`round: 118`；`issue: 118`；`routeKey: RR-06+RR-07+RR-02`；`routeIds: [RR-06, RR-07, RR-02]`
- `date: 2026-12-19`；`status: static-closure-complete-runtime-open`
- `staticOnly: true`；`runtimeClaim: false`
- 交付范围：新增独立 E147 验证器、专项测试、专属 ignored 输出目录的 exact-set 六份 JSON 与本报告；未修改产品源码、客户端资源、导入归档、E103/E116/E132/E144 既有产物、共享索引、CSV 或 Git 状态。
- 断言闭包：序列化前 `1,195/1,195`；最终 CLI `1,284/1,284`（`failed=0`、`uniqueIds=1,284`），其余断言覆盖清单自排除、exact-set、共享声明与逐字节回读。
- 自动测试：`node --test gayax-web/test/rf-e147-nif-transform-bridge-terrain-closure.test.js` 为 `9 pass / 0 fail`（`93.7s`）。
- 双写回读：连续两次 `--write` 均 exit `0`、stderr `0 B`、stdout `3,448 B`，SHA-256 同为 `6163a712cef568618102e3ae9eb52147aa4a6848373b816915615f0707aab946`；无参 readback 为 exit `0`、stderr `0 B`、stdout `3,451 B`、SHA-256 `f94fede69abbb24398c06daa546aedcdd3453204c5f94dd72f9fdb924f3913f3`，`checked=6 / matched=6 / mismatches=[]`。
- 重冻基线：E144 在 `a8107ad`（v0.4.12）依据当前工作树重冻后，其 `evidence.json` 身份更新为 `c9e43dba6d8f3289b718b456aef37738db921a3800feac999ad857d3fd21fee4`（字节数与 footprint 事实不变）；本次同步更新 E147 的 `e144Evidence` pin 并重冻。后续 `7b3508b`（v0.4.13）未涉及任一 E147 声明输入。结构化 diff 仅涉及该输入 SHA、E147 脚本 SHA 与 `acceptance-contract.json` / `evidence.json` / `manifest.json` 的派生哈希；`bridge-footprint-candidate-matrix.json`、`scene-graph-transform-matrix.json`、`terrain-recovery-matrix.json` 逐字节不变，全部事实、结论与 `E147-R01/R02/R03/R06` open 状态不变。
- 负例探针：测试覆盖缺失文件、额外文件、字节篡改、预期名替换为目录与输出目录 junction 五类；均 exit `1`，分别命中 `E147_READBACK_INCOMPLETE`/`missing`、预写形状违规、`byte-mismatch`、预写形状违规与 `output-directory-is-symlink-or-junction`。
- 只读边界：未联网、SSH、启动 VM/GUI/浏览器/服务或原版客户端；六份 JSON 均声明 `staticOnly=true`、`runtimeClaim=false`。

> [!summary]
> E147 将 9 个 canonical NIF 的变换、语义桥候选、TOB 足迹和地形恢复统一到可复算静态闭环：`128,691` 个解析块、`40,307` 个场景节点、`37,787` 个 shape、`12,000` 个渲染 primitive、`1,048,758` 顶点与 `727,206` 三角形均逐字段闭合，`25,787` 个跳过 shape 全部为 `no-base-texture`，并定位 9 条仅由跳过几何贡献的极值轴与 23 个 contributor。Bridge 语义仍为 `null`；Zone `220` 的 `42` 个 `brg` 命名节点与 `41` 个无贴图 `NiTriStrips`（`722` 顶点、`1,007` 三角形）保持碰撞分支候选。修正 `worlds.js` 列主序矩阵读取后，候选原版 NIF 边界为 `[-57107.956411,181083.505312,4783.092037]..[-50560.874417,187631.074996,8207.210926]`，经轴向转换与 `z=-1` 呈现映射后为 `[1144.602137,-2.845395,3554.175401]..[1471.956242,168.360552,3881.553890]`，完整落入 Zone `220` canonical mapped bounds；uniform positive-scale 反事实投影则落到 `Z≈-14,500`，距 canonical mapped bounds `16,554.173703624732`。TOB 的 `1,183` 条记录、`904` 条已知布局记录、`899` 条有效记录、`5` 条无效坐标以及 `2,760` 对重叠、`10` 条越界与 E144 canonical-JSON/SHA-256 完全一致，并补充 `2,810` 无容差、`4,912/4,966` 反事实半径与 `21` 条越界灵敏度。地形侧固定解码 14 个 raw 文件、只读 VMDK 恢复 `53` 个 height 与 `51` 个 tinfo、校验 `height220/320` 并只生成不落盘的 synthetic tinfo 摘要；客户端 `Resource/Zone` 为 `42` 个 package、registry 仅 `100/410`，11 个 active interior 全部缺席。E144-R01/R02/R03/R06 继续开放，未升级为运行态、三角碰撞、语义桥数量或资产写入授权。

## 1. 交付、输入与只读边界

### 1.1 证据分级

| 级别 | 本轮内容 | 结论强度 |
|---|---|---|
| A | 55 个主冻结输入、9 个当前源码快照与 15 个锚点、9 个 NIF/primitive 逐字段重建、TOB 原始 32 B 记录、14 个 raw 地形文件与只读 VMDK 原始字节 | 原始字节、SHA-256、确定性解码与直接计数 |
| A/B-static | NIF local/world 矩阵、列主序 `worlds.js` 呈现矩阵、uniform/canonical 双投影、跳过几何极值、E144 足迹复算、VMDK 恢复分类与 client registry 审计 | 由冻结输入和当前工作树源码复算的静态证据 |
| B-algorithm | synthetic `tinfo220/320`、服务端协议与历史日志边界、E103/E116 既有事实的只读对照 | 算法/历史证据，不是原版 tinfo 生成器或运行态证词 |
| C | bridge 语义、AABB 重叠/越界与半径反事实、运行态变换组合、碰撞仲裁、客户端地形缺席因果 | 筛查或开放证据，不证明可见缺陷、桥实例数或原版一致 |
| D | 修改产品/资源/导入/碰撞/渲染/VMDK、联网、运行原版客户端/服务器/浏览器/VM、写 Git | 明确排除 |

### 1.2 冻结输入

`acceptance-contract.json#/inputs`、`evidence.json#/inputs` 与 `manifest.json#/inputs` 固定全部 `55` 个主输入，合计 `211,602,949 B`；所有 `lstat().isFile()`、字节长度与 SHA-256 断言通过。任一输入变化都必须重跑验证器并重新生成摘要。

| 输入组 | 个数 | 字节 | 内容 |
|---|---:|---:|---|
| common metadata/identity | 7 | 32,660,409 | etc-zone metadata/manifest、server/client terrain metadata、content、patrol、`indoor.txt` |
| canonical model | 9 | 99,681,541 | `gayax-etc-zones/models/z*.json` |
| canonical NIF | 9 | 61,668,509 | `gayax-etc-zones/source/nif/z*.nif` |
| client TOB | 9 | 37,856 | `gayax-client/map/tob/z*.tob` |
| server terrain raw | 14 | 8,619,534 | 7 区 `height*.raw` 与 `tinfo*.raw` |
| prior immutable evidence pins | 6 | 8,933,213 | E144 evidence/candidate/source-transform、E132、E103、E116 冻结产物 |
| sparse VMDK descriptor | 1 | 1,887 | `Red Hat Linux.vmdk` 描述符 |
| **合计** | **55** | **211,602,949** | 主输入全部通过长度与 SHA-256 校验 |

关键直接输入：

| 输入键 | 路径 | 字节 | SHA-256 |
|---|---|---:|---|
| `etcZonesMetadata` | `gayax-web/imports/gayax-etc-zones.json` | 737,790 | `37dad360ca606391d9ef2f116ab91f0ead2ea9b032b608a2d232f9c004410177` |
| `etcZonesManifest` | `gayax-web/imports/gayax-etc-zones.manifest.json` | 160,770 | `6dfd2fa434043bcd1a5391b25226a1d86e42d2ac38a33acc25fc70bb35d36f61` |
| `terrainMetadata` | `gayax-web/imports/gayax-terrain.json` | 231,287 | `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd` |
| `clientTerrainMetadata` | `gayax-web/imports/gayax-client-terrain.json` | 171,146 | `a8054d0d89234fdc5da41b5098a723f7491fd8b6cf887e805aa638f45d66f086` |
| `contentMetadata` | `gayax-web/imports/gayax-content.json` | 31,018,491 | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` |
| `patrolMetadata` | `gayax-web/imports/gayax-patrol-nodes.json` | 340,605 | `5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc` |
| `indoorTable` | `gayax-web/imports/gayax-client/lang/936/indoor.txt` | 320 | `06212a6ea4641c0a864b2449e8950204146c7e94d3e4c2b9b543c1ccaf030903` |
| `vmdkDescriptor` | `Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/Red Hat Linux.vmdk` | 1,887 | `8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8` |

### 1.3 当前工作区源码快照（9）与锚点（15）

9 个源码均标为 `snapshotScope=observed-current-working-tree`、`claimedGloballyFrozen=false`；15 个锚点均在当前快照匹配并写入断言账本。

| 源码键 | 路径 | 行数 | 字节 | SHA-256 |
|---|---|---:|---:|---|
| `nifFormat` | `gayax-web/src/nif-format.js` | 2,412 | 72,067 | `0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd` |
| `characterMeshFormat` | `gayax-web/public/character-mesh-format.js` | 273 | 8,671 | `e2fc63ab59f6e8015e8d6c23e2e152a08f67b442c25a3aaa1245120b22db6130` |
| `clientMapFormat` | `gayax-web/src/client-map-format.js` | 133 | 4,105 | `cc943884a26fdf04ccfc36e5d81a0c80887482e20350877f16c22ee33adc551a` |
| `clientTerrain` | `gayax-web/src/client-terrain.js` | 87 | 2,917 | `216d4e8d32c8ab118402f97c82d6e7c7ba050c8e41296df64317bfe063c465ae` |
| `terrainFormat` | `gayax-web/src/terrain-format.js` | 76 | 2,527 | `3b2486cc2fa185ad0863e3d4c0e7c8629aa8b38d5327825c7423048f73caa45c` |
| `worlds` | `gayax-web/src/worlds.js` | 1,032 | 33,415 | `288502ee34d2eac170999119912fb8b82a0570202926bb350325cc479d4adc2a` |
| `etcZoneIdentity` | `gayax-web/public/etc-zone-identity.js` | 107 | 2,695 | `d18743b29ca48b7488cc5eb04a1203e5310d1392175a1cd82de30eb733e78b50` |
| `etcZoneImporter` | `gayax-web/scripts/import-gayax-etc-zones.js` | 1,432 | 48,816 | `561bd71402a49dc4de958108f8140c7f7cd68fdc9a9b4e1266e290a6b8d7d46e` |
| `vmdkExtractor` | `gayax-web/scripts/import-gayax-patrol-nodes.js` | 767 | 24,401 | `5e8726dd1ca31fa06f566ad75014ec87e633f15701a811726cf04f176dbbdbe3` |

锚点行号：`nif-format.js` `parseNif=1962 / collectSceneLods=2163 / nifTransformToMatrix4=1861 / transformPoint=1886`；`character-mesh-format.js` `encodePrimitiveBuffers=176 / axisTransform=6`；`client-map-format.js` `parseClientTob=70`；`terrain-format.js` `terrainTileIndex=3 / decodeTerrainHeights=26 / sampleTerrainHeight=45`；`worlds.js` `presentationPolicy=120 / buildInteriorSceneTransform=210`；`etc-zone-identity.js` `ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID=27,80,92`；`import-gayax-etc-zones.js` `buildGeometry=262`；`import-gayax-patrol-nodes.js` `extractVmdkFiles=452`。完整摘录见 `evidence.json#/sourceAnchors`。

### 1.4 产物、摘要与清单

验证器与测试：

| 文件 | 字节 | 行数 | SHA-256 |
|---|---:|---:|---|
| `gayax-web/scripts/verify-e147-nif-transform-bridge-terrain-closure.mjs` | 183,231 | 5,452 | `957027fd76efa705fc8640b56463dcd9780e777386632cc998e3da4af875cf8a` |
| `gayax-web/test/rf-e147-nif-transform-bridge-terrain-closure.test.js` | 51,117 | 1,518 | `c0b4870b22ebf45d7e3b0831b554600b8bc27fd912365921e8b458f63628a604` |

输出目录固定为 `gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/`，exact-set 恰为 6 份 stable JSON：

| 文件 | schema | 字节 | 行数 | SHA-256 |
|---|---|---|---:|---|
| `acceptance-contract.json` | `gayax.e147.scene-graph-transform-closure-acceptance-contract.v1` | 176,357 | 6,888 | `9083b4de191980418cd1a2ed99925752d2c60eeac5f10c21ab525ee01256c326` |
| `bridge-footprint-candidate-matrix.json` | `gayax.e147.bridge-footprint-candidate-matrix.v1` | 1,590,280 | 59,676 | `6d3c7439adf9a0b543f4e888814f1812710f47ef142c28eabf0a2b14096d38d7` |
| `evidence.json` | `gayax.e147.static-closure-evidence.v1` | 194,163 | 7,536 | `13e44d1d8a4a43895ec47643aa3f72f26e96b876ae9944a9b67690dcb20712ba` |
| `manifest.json` | `gayax.e147.static-closure-manifest.v1` | 169,065 | 6,779 | `4d0460a1b28f7471961b4c411e2b73ebf32cb7c98187e13905845f52e69ae935` |
| `scene-graph-transform-matrix.json` | `gayax.e147.scene-graph-transform-matrix.v1` | 113,770 | 4,050 | `27c68cda2a665b0bba9722d7696c45025e2a678d514017d404746d3722b7eb14` |
| `terrain-recovery-matrix.json` | `gayax.e147.terrain-recovery-matrix.v1` | 91,188 | 2,893 | `4d8ba742d63b78c8206f6332f03166dd3e84b48cb56783aa58c2f1674278ded2` |

`manifest.json` 只列五份非自身文件的 path/bytes/lines/SHA-256，明确 `selfExcluded=manifest.json`、`manifestIncludesSelf=false`，且五份非 manifest 文件不包含 manifest 自身 SHA-256。报告不进入输出 exact-set。

### 1.5 复跑命令与负例

```powershell
node --check gayax-web/scripts/verify-e147-nif-transform-bridge-terrain-closure.mjs
node gayax-web/scripts/verify-e147-nif-transform-bridge-terrain-closure.mjs --write
node gayax-web/scripts/verify-e147-nif-transform-bridge-terrain-closure.mjs --write
node gayax-web/scripts/verify-e147-nif-transform-bridge-terrain-closure.mjs
node --test gayax-web/test/rf-e147-nif-transform-bridge-terrain-closure.test.js
```

临时输出目录通过 `GAYAX_E147_OUTPUT_DIR` 注入；默认无参模式只读 six-file exact-set。预写检查拒绝额外条目、非普通文件或 symlink/junction 输出目录；post-write 检查逐字节比较全部六份文件并再次核对 manifest 的 path/bytes/lines/SHA-256。负例测试还确认缺失、额外、篡改、目录替换与 junction 都不会被静默接受。

## 2. 九区 NIF 场景图、矩阵与 primitive 闭环

### 2.1 九区计数

九个根节点均为 block `0` 的 identity `NiNode`，名称 `Scene Root`；全部解析场景节点与 shape 均被可达遍历覆盖一次，`duplicateReferenceCount=0`。`128,691` 个块计入所有解析块，包括 Zone `222/520` 中作为非场景子节点记录的效果块；`40,307` 个节点与 `37,787` 个 shape 只计场景图对象。

| Zone | blocks | nodes | shapes | rendered | skipped | vertices | triangles | max node/shape depth | 非场景未解析效果 |
|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| `120` | 2,735 | 895 | 858 | 62 | 796 | 21,012 | 20,127 | 5 / 6 | 0 |
| `121` | 27,739 | 8,560 | 7,912 | 3,189 | 4,723 | 220,398 | 112,087 | 5 / 6 | 0 |
| `131` | 50,246 | 15,265 | 14,062 | 6,673 | 7,389 | 434,131 | 221,127 | 6 / 7 | 0 |
| `220` | 8,183 | 2,644 | 2,432 | 559 | 1,873 | 94,629 | 182,625 | 6 / 7 | 0 |
| `221` | 14,928 | 4,872 | 4,742 | 517 | 4,225 | 77,735 | 35,900 | 4 / 5 | 0 |
| `222` | 3,276 | 976 | 953 | 113 | 840 | 13,537 | 12,120 | 2 / 3 | `NiRotatingParticles=10` 及 controller/data、`NiFlipController=4`、`NiPixelData=14` 等 |
| `320` | 4,612 | 1,563 | 1,524 | 231 | 1,293 | 58,877 | 54,976 | 4 / 5 | 0 |
| `321` | 14,594 | 4,802 | 4,626 | 509 | 4,117 | 112,165 | 76,764 | 2 / 3 | 0 |
| `520` | 2,378 | 730 | 678 | 147 | 531 | 16,274 | 11,480 | 4 / 5 | `NiRotatingParticles=8` 及 controller/data、`NiGravity=8` 等 |
| **合计** | **128,691** | **40,307** | **37,787** | **12,000** | **25,787** | **1,048,758** | **727,206** | — | 仅 `222/520` |

全部 `25,787` 个 skipped shape 的 skipped reason 均为 `no-base-texture`。`222/520` 的效果/粒子块未被伪造进场景节点计数；解析策略将所有引用显式记入 `unparsedNonSceneBlockTypeCounts`，并断言 `allSceneGraphBlocksParsed=true` 与 `allBlocksAccounted=true`。

### 2.2 局部/世界矩阵合同

- 组合合同：`world = parentWorld * local`，row-major；期望尺存 `1`、旋转行列式符号 `+1`，容许误差 `1e-5`。
- 局部矩阵最大误差：scale `2.3842e-7`、orthogonality `2.2404e-7`、determinant `0`。
- 世界矩阵最大误差：scale `2.3842e-7`、orthogonality `2.98023e-7`、determinant `0`。
- 该结果为 NIF 静态矩阵事实；`worlds.js` 的 `0.05` 缩放、`axisSigns=[1,1,-1]` 与 `(-serverBounds.minX,-serverOrigin.z,-serverBounds.minY)` 平移仍标为 `B-inferred/presentation-only`、`authoritativeCollision=false`。

### 2.3 Primitive buffer 逐字段重建

每个 rendered primitive 从 NIF 几何与 world matrix 重建 base64 `positions`、`normals`、`uvs`、`indices`，并与 canonical model 的 `shapeBlockIndex`、`geometryBlockIndex`、`textureId` 及四份 buffer 逐字段相等；UV 不翻转，indices 为 little-endian `Uint16Array`。重建与模型边界逐区相等，summary digest 如下（完整摘要亦见 `scene-graph-transform-matrix.json#/scenes`）：

| Zone | rebuilt primitive digest SHA-256 | model digest |
|---:|---|---|
| `120` | `3f1cae8a1cc39ce592759573dec492767b9e8b28ac7e52a9042d4271fded1aa5` | 相等 |
| `121` | `8a6ded9958b010f00a1ef089b3e2c0a7b26bcb33df6aff7fe7f8b30ada132256` | 相等 |
| `131` | `4d807ff39b472f829b32a3b6f11e0f42ec81538fa1d7d1019df5dbab1cfc1734` | 相等 |
| `220` | `ff619cb5f4645611c2fd6f4695d143ae5842490c1c6da9c2d312465f71a336ac` | 相等 |
| `221` | `e32f4aeb3a22d29f0e0b515cb030cbc2989271b8a67ec0f93715f2f185a6d91e` | 相等 |
| `222` | `ed9ce10e741b8b9fbddbf14a68f0cbcfc616d5e76bc91f1d5b5839aad955d1fa` | 相等 |
| `320` | `f691bb124b9f3a342d6c81ba49175e1ea38e6ea32fd6f033a5b69f9fcec70280` | 相等 |
| `321` | `dc0b3ccefdff272f5f7e8f1262880ffcb8416444ede4f7b22ddacba14ce2e428` | 相等 |
| `520` | `cbe34450be95181d5f524627274f5f81c1632483bd264683dacc6c1b2a095989` | 相等 |

### 2.4 跳过几何极值与模型边界

比较 `allGeometryBoundsIncludingSkipped` 与原始 rendered bounds 后，恰有 9 个轴出现 skipped-only 超界，共 23 个 contributor。比较使用未量化的 raw rendered 极值，避免把 Float32 canonical model 量化误差误认为 skipped 贡献；canonical model 边界仍与 rendered bounds 精确一致。

| Zone | axis | raw all geometry | canonical rendered | canonical model | extension | contributors（shape block） |
|---:|---|---:|---:|---:|---:|---|
| `121` | `minY` | -4,094.338564 | -4,094.322426 | -4,094.322510 | 0.016138 | 1：`12825` |
| `220` | `maxY` | 16,175.346680 | 15,957.000000 | 15,957.000000 | 218.346680 | 11：`4637,4646,4649,4656,4665,4668,4674,4681,4690,4694,4703` |
| `221` | `minY` | -8,807.948730 | -8,807.948242 | -8,807.948242 | 0.000488 | 1：`3981` |
| `221` | `minZ` | -151,391.000000 | -151,306.360266 | -151,306.359375 | 84.639734 | 1：`14926` |
| `221` | `maxZ` | -93,073.008807 | -93,073.008839 | -93,073.007812 | 0.000031 | 1：`14608` |
| `321` | `minX` | 722,690.335872 | 722,690.352432 | 722,690.375000 | 0.016560 | 1：`8748` |
| `321` | `minZ` | -418,585.066223 | -418,585.066095 | -418,585.062500 | 0.000128 | 4：`5028,5040,5052,5058` |
| `321` | `maxX` | 792,744.973586 | 792,744.972784 | 792,745.000000 | 0.000802 | 1：`2468` |
| `520` | `minX` | -248,570.000000 | -248,569.992615 | -248,570.000000 | 0.007385 | 2：`583,586` |

上述 9 轴全部来自 `no-base-texture` 跳过分支；它们不会进入当前 Web 渲染，也不能用于反推可见几何缺陷。

## 3. Bridge 语义、Zone 220 候选与坐标映射

### 3.1 语义结果保持 null

- 正式语义 token 正则 `bridge|titanbridge|viaduct|aqueduct|trestle|桥` 在 9 个 NIF 名称与拓扑扫描中匹配 `0`。
- `brg` 短 token 匹配 `42`，全部位于 Zone `220`，为路径 `Scene Root > col > dummy_brg` 下的 `dummy_brg` 与 `dummy_brg_01..41`。
- 候选组：block `4` `dummy_brg`，41 个子 shape 全为 `NiTriStrips` / `NiTriStripsData`、`uvSetCount=0`、`hasBaseTexture=false`、`hasTexturingProperty=false`、`skippedReason=no-base-texture`；合计 `722` 顶点、`1,007` 三角形。
- 分类为 `raw-name-and-topology-candidate-excluded-untextured-collision-branch`，`semanticConfirmed=false`；`semanticBridgeProjection` 的 `value` 与 `confirmedInstanceCount` 均保持 `null`，`status=blocked`。`null` 不是“0 座桥”，也不是桥数量结论。

### 3.2 列主序呈现矩阵与双投影

`worlds.js#buildInteriorSceneTransform` 返回 column-major `Float32Array`，平移在 `matrix[12..14]`。E147 验证器用 `m0*m4*m8|m12` 形式变换 converted 点，并用列主序结果反推候选边界；`evidence.json` 与 matrix artifact 的断言已锁定该布局与每个结果。

| 项目 | X | Y | Z |
|---|---:|---:|---:|
| `parentWorldOriginNif` | -53,834.414062 | 184,357.281250 | 6,495.151855 |
| `axisConvertedOrigin` | -53,834.414062 | 6,495.151855 | -184,357.281250 |
| `uniformProjectedOrigin` | 1,308.279297 | 82.757593 | -14,717.864063 |
| `canonicalWebMappedOrigin` | 1,308.279257 | 82.757598 | 3,717.864200 |
| raw `nifBounds.min` | -57,107.956411 | 181,083.505312 | 4,783.092037 |
| raw `nifBounds.max` | -50,560.874417 | 187,631.074996 | 8,207.210926 |
| `axisConvertedBounds.min` | -57,107.956411 | 4,783.092037 | -187,631.074996 |
| `axisConvertedBounds.max` | -50,560.874417 | 8,207.210926 | -181,083.505312 |
| `uniformProjectedBounds.min` | 1,144.602179 | -2.845398 | -14,881.553750 |
| `uniformProjectedBounds.max` | 1,471.956279 | 168.360546 | -14,554.175266 |
| `canonicalWebMappedBounds.min` | 1,144.602137 | -2.845395 | 3,554.175401 |
| `canonicalWebMappedBounds.max` | 1,471.956242 | 168.360552 | 3,881.553890 |
| Zone `220` `canonicalMappedBounds.min` | 0.000000 | -185.326514 | 1,999.998438 |
| Zone `220` `canonicalMappedBounds.max` | 3,000.000195 | 555.850000 | 4,999.998438 |

- uniform positive-scale 反事实投影 `projectedOutsideCanonicalMappedBounds=true`，AABB 到 Zone `220` canonical mapped bounds 的 2D 距离为 `16,554.173703624732`。
- shipped `worlds.js` `axisSigns z=-1` 映射 `canonicalWebInsideMappedBounds=true`，边界在 X/Y/Z 三轴均被 canonical mapped bounds 包含。
- 这只证明 shipped 呈现映射把候选放回场景范围，不证明该候选就是桥，也不证明原版运行态变换组合或碰撞语义。

### 3.3 Zone 220 TOB 距离诊断

最近记录按 uniform candidate AABB 与 TOB projected center 计算：Zone `220` record index `9`、type `3`、id `28`，center `(1033.930078125,3438.050000000001)`，radius `41.755200195312504`；到 uniform AABB 距离 `17,992.565640369405`，到 uniform AABB 中心距离 `18,157.987197597580`。该指标是 uniform 反事实诊断；canonical mapped origin 与候选边界另由同一记录块报告，并不被改写成 TOB 实例身份。

## 4. TOB 与 footprint 基线复算

### 4.1 1,183 条 TOB 与 5 条无效坐标

9 区原始 `z*.tob` 为每记录 32 B；已知布局 type 集合 `[0,1,2,3,4,6,7]`，未知 type 为 `279`。坐标有效性定义为两轴 finite 且 `abs(clientWorldX/Y) < 2,000,000`。

| Zone | all | known layout | valid | unknown type | invalid coordinate |
|---:|---:|---:|---:|---:|---:|
| `120` | 436 | 408 | 407 | 28 | 1 |
| `121` | 204 | 137 | 136 | 67 | 1 |
| `131` | 53 | 0 | 0 | 53 | 0 |
| `220` | 104 | 98 | 98 | 6 | 0 |
| `221` | 127 | 70 | 69 | 57 | 1 |
| `222` | 3 | 0 | 0 | 3 | 0 |
| `320` | 27 | 27 | 26 | 0 | 1 |
| `321` | 217 | 152 | 151 | 65 | 1 |
| `520` | 12 | 12 | 12 | 0 | 0 |
| **合计** | **1,183** | **904** | **899** | **279** | **5** |

5 条无效坐标：`120:idx0:type2:id26`、`121:idx0:type3:id248`、`221:idx0:type3:id204`、`320:idx0:type3:id251`、`321:idx0:type4:id69`。它们不参与邻近计算或 footprint，但保留在 invalid audit，不静默填零。

### 4.2 E144 canonical 一致性

重叠规则：`abs(centerXDelta) <= radiusA+radiusB-0.5` 且 `abs(centerZDelta)` 同时满足；半径为 `abs(boundExtent)*0.05`。越界规则为完整方形 footprint 任一边越过呈现 `mappedBounds`。

| Zone | 120 | 121 | 131 | 220 | 221 | 222 | 320 | 321 | 520 | 合计 |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 重叠对 | 2,153 | 121 | 0 | 228 | 58 | 0 | 29 | 160 | 11 | **2,760** |
| 越界足迹 | 3 | 4 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | **10** |

- 类型对：`2|2=56`、`2|3=677`、`2|4=33`、`3|3=1,811`、`3|4=172`、`4|4=11`。
- 10 条越界键：`120:8:3:111`、`120:11:2:31`、`120:278:3:83`、`121:112:4:17`、`121:113:3:171`、`121:114:4:17`、`121:115:3:171`、`321:21:3:206`、`321:89:3:206`、`321:90:3:206`。
- 与 E144 冻结基线比较：overlap canonical JSON SHA-256 `38324e22987bffdd3abb342fccdb6e75c82dbb3497d12bdaa35cb1e3228eb0d0` 两侧相等；overflow canonical JSON SHA-256 `a3fadfe1409ad359fd5e287b7193a3d30d9fa3ae661b8dd0d917c5c8f2036576` 两侧相等。`confirmedVisibleDefects=0` 仍只是 C 级筛查边界。

### 4.3 灵敏度与反事实半径

- 无 `0.5` 容差重叠：`2,810`；按区 `120=2,189 / 121=122 / 131=0 / 220=236 / 221=60 / 222=0 / 320=30 / 321=162 / 520=11`。
- 容差 slack `=(radiusA+radiusB)-max(deltaX,deltaZ)-0.5`：full margin 范围 `0.008943..374.708374`；低于 `5 / 1 / 0.25` 的分别有 `460 / 102 / 19` 对。
- 反事实半径 `abs(boundExtent)*0.05*abs(transformB)`：容差重叠 `4,912`，无容差重叠 `4,966`，越界 `21`；按区越界 `120=14,121=2,321=4,520=1`。这些只是敏感度诊断，不替换 E144 基线，也不授权移动/缩放实例。

## 5. 地形 raw、VMDK 恢复与客户端边界

### 5.1 14 个冻结 raw 解码

7 个带 server terrain 的 active interior 各固定一份 `height` 与 `tinfo`；height 为 `641×641×u16`（`410,881` cells、`821,762 B`），`z=(raw-10000)/20`；tinfo 为 `640×640=409,600 B`，`forbiddenCells` 统计 `byte & 0x80`。

| Zone | canonical / alias | height SHA-256 | tinfo SHA-256 | 3×3 mapped samples |
|---:|---|---|---|---|
| `121` | `121` | `d310124ddae05510c4d2374c272da403b531d6e20cce810967b1805905761da9` | `686b5d1a86bc8b38c248e6194bd58791dddd1e1533c5447ae4ea6c1c32943424` | 全 `-500` |
| `122` | `222` alias | `33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b` | `80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c` | `-500..-422.15` |
| `131` | `131` | `bf135aa0603dc5b2e920bce5bada8ad8a31db8ddd3ba69c11a03e5507d1cccad` | `d0c2ac2405088c1d465aeca42a40e6fd9431de6e81ce4a0cca1b6494bfdb9ae7` | `-500..-482.76032` |
| `221` | `221` | `b12b652040ad5d4edffc4efdfb3ba639ca1ee6c0a6f2d8380c11bec58e1a1826` | `76cee2a67c5384e512cb01331b3dd9810333f5629d42be24b02309711abed243` | 全 `-500` |
| `222` | `222` | `33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b` | `80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c` | `-500..-422.15` |
| `321` | `321` | `b3bf8ee2750517a1d4738b8488c3f19e656b6dc39ac5d74c1d2c6a110349af9a` | `9cbec66c953f7e6d7a08acd7cbdc9cd928b6d1b676054fa350fd21ca1e246093` | `-500..-482.22339` |
| `322` | `222` alias | `33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b` | `80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c` | `-500..-422.15` |

| Zone | min raw | max raw | z range | zeroCells | raw sum | forbidden | distinct |
|---:|---:|---:|---|---:|---:|---:|---:|
| `121` | 0 | 10,128 | `-500..6.4` | 397,664 | 100,740,530 | 397,575 | 144 |
| `122` | 0 | 3,057 | `-500..-347.15` | 405,387 | 8,822,723 | 404,278 | 69 |
| `131` | 0 | 7,062 | `-500..-146.9` | 392,155 | 109,683,778 | 392,674 | 45 |
| `221` | 0 | 8,508 | `-500..-74.6` | 399,240 | 50,756,332 | 400,083 | 2,956 |
| `222` | 0 | 3,057 | `-500..-347.15` | 405,387 | 8,822,723 | 404,278 | 69 |
| `321` | 0 | 15,552 | `-500..277.6` | 385,586 | 175,185,671 | 387,806 | 613 |
| `322` | 0 | 3,057 | `-500..-347.15` | 405,387 | 8,822,723 | 404,278 | 69 |

归一化坐标均使用 `sampleTerrainHeight` 的 grid clamp 语义；above-frozen valid TOB 与 raw height 的高程差保持大值静态诊断，不能解释为运行态错位：

| Zone | compared | min | median | mean | max | >3 | >10 |
|---:|---:|---:|---:|---:|---:|---:|---:|
| `121` | 136 | 0.009998 | 48.584807 | 86.871918 | 420.379999 | 120 | 112 |
| `221` | 69 | 0.016504 | 1.366735 | 17.457348 | 201.041504 | 27 | 24 |
| `321` | 151 | 0.047498 | 43.945151 | 115.211650 | 707.400000 | 124 | 115 |
| `122/131/222/322` | 0 | null | null | null | null | null | null |

### 5.2 只读 sparse VMDK 与 synthetic tinfo 隔离

验证器通过现有只读 `extractVmdkFiles` 读取 `Red Hat Linux.vmdk`：partition `2`（type 131，start LBA `96390`，sectors `163846935`），ext2/ext3 block size `4096`、inode size `128`，32 个 extent，descriptor/capacity sectors 均 `26,214,400`，grain `128` sectors，physical bytes `10,733,617,152`、logical bytes `429,496,729,600`。目录 inode `196609` 有 `547` 项，其中 `104` 个 terrain 文件（`136,978,794 B`）与 `443` 个非 terrain 项；VMDK 未被写入。

- `height`: `53` 个文件、`91,922,794 B`、aggregate SHA-256 `b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f`。
- `tinfo`: `51` 个文件、`45,056,000 B`、aggregate SHA-256 `7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9`。
- `height220.raw`：inode `196758`，`821,762 B`，SHA-256 `1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627`；`410,881` cells，raw `0..23,671`（z `-500..683.55`），zero `345,345`，sum `1,007,566,094`，distinct `11,181`；`tinfo220` 不存在。
- `height320.raw`：inode `196767`，`821,762 B`，SHA-256 `6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1`；`410,881` cells 全为 raw `14,906`（z `245.3`），sum `6,124,592,186`，distinct `1`；`tinfo320` 不存在。
- `tinfo220` 合成预测：`409,600 B`，SHA-256 `cb96638f3dfa47f443e6e922010237a9bd5b6ec3ab9ba6a8f42727fdec062546`，histogram `{0:59,623,128:349,977}`。
- `tinfo320` 合成预测：`409,600 B`，SHA-256 `d58201a30b35a60612306667b083ca4dfaf9efa107386fff36188e42c34c3c19`，histogram `{0:409,600}`。
- 两个预测均标为 `predictionType=algorithm-only-synthetic-not-existing-file`、`existingFile=false`、`mutationAllowed=false`；未创建任何 `tinfo220/320` 文件，也未声称复现原版生成器。

### 5.3 客户端与 recovery 分类

客户端只读目录 `Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone` 共 `42` 个 package（`30` region + `12` shared）、`563,443,084 B`；目录元数据 fingerprint SHA-256 为 `8a01f70f560f5f5879b30ea5494a5641e6571c2be2c6a6e10a3b53fda1c722fc`。共享包为 `detail.grs / detailinfo_dds.grs / detailmap_dds.grs / etc.grs / etc_dds.grs / etc_png.grs / info.grs / map_dds.grs / map_png.grs / water.grs / water_dds.grs / water_png.grs`。`client-terrain.js` registry 仅登记 `100`、`410`；11 个 active interior 的 `clientTerrainRegistered=false`、`clientTerrainPackagePresent=false`，全部缺席。

| Zone | canonical | VMDK height | VMDK tinfo | frozen raw | client package/registry | recoveryClass | mutationAllowed |
|---:|---:|---|---|---|---|---|---|
| `120` | `120` | 无 | 无 | 无 | 无 / 无 | `height-and-tinfo-non-derivable` | false |
| `121` | `121` | 有 | 有 | 有 | 无 / 无 | `frozen-archived` | false |
| `122` | `222` alias | 有 | 有 | 有 | 无 / 无 | `frozen-archived` | false |
| `131` | `131` | 有 | 有 | 有 | 无 / 无 | `frozen-archived` | false |
| `220` | `220` | 有 | 无 | 无 | 无 / 无 | `height-recoverable-tinfo-non-derivable` | false |
| `221` | `221` | 有 | 有 | 有 | 无 / 无 | `frozen-archived` | false |
| `222` | `222` | 有 | 有 | 有 | 无 / 无 | `frozen-archived` | false |
| `320` | `320` | 有 | 无 | 无 | 无 / 无 | `height-recoverable-tinfo-non-derivable` | false |
| `321` | `321` | 有 | 有 | 有 | 无 / 无 | `frozen-archived` | false |
| `322` | `222` alias | 有 | 有 | 有 | 无 / 无 | `frozen-archived` | false |
| `520` | `520` | 无 | 无 | 无 | 无 / 无 | `height-and-tinfo-non-derivable` | false |

服务端协议只读对照（E103 既有证据）：文件名模板 `./tinfo%03d.raw`；全部行成功读取后才置 `has_tinfo=1`；缺失/截断时保留 `has_tinfo=0`、`get_tinfo_position=0`、`is_forbid_position=0`；越界 `get_tinfo=0x80`；position 为 `int(0.5 + ((coord - 3.90625 - zone_min)*ti_res)/zone_size)`；forbid 为 grid 越界 `1`，否则 `byte3&0x80` 或 blockerCount≥2。

历史运行日志只读对照（E116 既有证据）：`No such file` 共 60 行，height 为 `zone0=8, 120=8, 520=7`，tinfo 为 `zone0=8, 120=8, 220=7, 320=7, 520=7`。`verify_tinfo_nr_spawn` 总行 `27,189`、mismatch `6,045`，只落在 `120=1,515/1,515`、`220=1,512/1,512`、`320=1,509/1,509`、`520=1,509/1,509`，与四区 terrain 缺失相关但不构成运行态因果证明。

## 6. Findings、决策、需求与残余映射

### 6.1 Findings（8）

| ID | 事实 |
|---|---|
| `E147-F01` | 9 个 NIF 重建 `128,691` blocks、`40,307` nodes、`37,787` shapes、`12,000` primitives、`1,048,758` vertices、`727,206` triangles；`25,787` skipped 全为 `no-base-texture`。 |
| `E147-F02` | 根均 block-0 identity `Scene Root`；解析场景节点/shape 均可达一次；世界矩阵为 rotation-positive orthonormal（`1e-5` 内）；未解析效果仅 `222/520`。 |
| `E147-F03` | 恰有 9 个 skipped-only 极值轴、23 个 contributor；canonical model bounds 不受 Float32 序列化偏差影响。 |
| `E147-F04` | bridge 语义仍 `null`；Zone `220` 有 42 个 `brg` 节点与 41 个无贴图碰撞分支 shape；仅 `z=-1` shipped 映射使候选落入 canonical X/Y/Z bounds。 |
| `E147-F05` | TOB 为 `1,183 / 904 / 899 / 5`；footprint canonical JSON 与 SHA-256 精确复现 E144，并有容差与反事实半径灵敏度。 |
| `E147-F06` | 14 个冻结 raw 解码统计与 3×3 样本精确；valid TOB-height 高程差只作静态诊断。 |
| `E147-F07` | 只读 VMDK 为 53 height / 51 tinfo；`height220/320` 精确解码，synthetic tinfo 摘要不落盘；client `42` packages 与 registry `100/410`。 |
| `E147-F08` | `E144-R01/R02/R03/R06` 迁入 `E147-R01/R02/R03/R06`；`E144-R04/R05/R07/R08` 明确保持 out-of-scope。 |

### 6.2 Decisions（6）

- `E147-D01`：以冻结 NIF 节点变换与 base64 primitive buffer 精确重建为静态 source-matrix authority；`0.05` 与 z-reflection 仍为 inferred presentation。
- `E147-D02`：不将 `brg` 无贴图碰撞分支提升为 bridge 语义；`value` 与 `confirmedInstanceCount` 保持 `null`。
- `E147-D03`：保留 E144 canonical footprint 基线；容差/反事实半径只作 C 级筛查。
- `E147-D04`：从只读 VMDK 恢复 `height220/320`，但 synthetic `tinfo220/320` 保持非现存、不可写。
- `E147-D05`：如实报告 11 个 active interior 均不在 client terrain packages/registry，不声称 client-runtime alignment。
- `E147-D06`：只迁移 4 条指定 E144 残余；其余 4 条不动且 out-of-scope。

### 6.3 Implementation requirements（5）

- `E147-I01`：固定 55 输入，解析 9 NIF，证明根/深度/可达性/矩阵，逐字节重建 12,000 primitives，分类 25,787 skipped shapes 与 9 轴极值（`E147-R01`）。
- `E147-I02`：正式语义扫描、Zone `220` `brg` 拓扑、uniform/canonical 双投影，并保持 bridge projection `null`（`E147-R02`）。
- `E147-I03`：复算 E144 counts、invalid keys、2,760 overlaps 与 10 overflows canonical JSON，并增加 margin/反事实半径（`E147-R03`）。
- `E147-I04`：解码 14 raw、只读 VMDK inventory、synthetic tinfo 隔离、client inventory 与 recovery 分类（`E147-R06`）。
- `E147-I05`：六份 JSON 共享元数据/断言账本、manifest 自排除、逐字节回读拒绝、报告链接，且不修改产品/资源/共享台账（四残余共同约束）。

### 6.4 Residual mapping（4 carry-forward + 4 out-of-scope）

| E144 source | E147 target | disposition | 开放边界 |
|---|---|---|---|
| `E144-R01` | `E147-R01` | `carried-forward-open` | NIF local/world 组合、加载顺序与呈现变换仍未由原版运行态证明。 |
| `E144-R02` | `E147-R02` | `carried-forward-open` | bridge 语义身份与实例数保持 `null`，需要原版运行态或资产作者语义。 |
| `E144-R03` | `E147-R03` | `carried-forward-open` | AABB 重叠/越界与半径反事实仍是 C 级候选，需三角碰撞与原版仲裁。 |
| `E144-R06` | `E147-R06` | `carried-forward-open` | archive recovery 不证明服务端/client 运行态 parity，不伪造 tinfo 或接入碰撞。 |

`E144-R04`（NPC 缺地形 null 比较）、`E144-R05`（NPC/巡逻运行态语义）、`E144-R07`（alias/shadow/indoor/历史 loader）、`E144-R08`（W023 固定帧与历史序列）全部标为 `untouched-out-of-scope`，本轮未重新裁决或改写。

## 7. 验收、限制与回滚边界

- `E147-AC01..AC06` 全部 `passed=true`：NIF 闭环、bridge null、E144 footprint 相等、terrain 分离、六产物 exact-set、残余映射。
- 静态结论不得升级为：原版客户端运行态、原版 NIF 加载顺序、authoritative collision、三角级碰撞、原版桥实例数、synthetic tinfo 已生成、client terrain 已接入、可见缺陷或产品修改授权。
- E144 既有 12,000 primitive / 180/172 texture / NPC / patrol / W023 事实继续由冻结 E144 产物持有；E147 只迁移其在 RR-06/RR-07/RR-02 下的指定 4 条残余，不改写 E144 文件、共享证据台账或索引。
- 本轮变更面严格限定为：`gayax-web/scripts/verify-e147-nif-transform-bridge-terrain-closure.mjs`、`gayax-web/test/rf-e147-nif-transform-bridge-terrain-closure.test.js`、ignored 输出目录 `gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/` 的 6 份 JSON 与本报告。回滚仅需移除这四项新增交付；不得执行 `git reset`、`git clean` 或触碰并发脏文件。
