# RR-06/RR-07/RR-02-E144：11 Active Interior 接地、桥与 NPC 映射基线静态闭环

- `evidenceId: E144`；`round: 111`；`issue: 111`；`routeKey: RR-06+RR-07+RR-02`；`routeIds: [RR-06, RR-07, RR-02]`
- `date: 2026-12-19`；`status: static-baseline-complete-runtime-open`
- `staticOnly: true`；`runtimeClaim: false`
- 交付范围：新增独立 E144 验证器、专属测试、exact-set 六份 JSON 与本报告；未修改产品源码、客户端资源、导入归档、E131/E142/E143/W023 产物、共享索引、CSV 或 Git 状态。
- 断言闭包：序列化前 `49,759/49,759`；最终 CLI 为 `49,848/49,848`（`failed=0`、`uniqueIds=49,848`），后续清单、exact-set、元数据与逐字节回读断言补齐。
- 自动测试：`node --test gayax-web/test/rf-e144-active-interior-grounding-baseline.test.js` 为 `8 pass / 0 fail`。
- 双写回读：连续两次 `--write` 均为 exit `0`、stderr `0 B`、stdout `5,484 B` 且 SHA-256 同为 `8174d4c3d7ea35772ef1a2be6572542df9f229fb1ffe6d7fdb9e2784a88e6170`；六份 JSON 逐字节一致。无参 readback 为 exit `0`、stderr `0 B`、stdout `5,487 B`、SHA-256 `39c2c2d3ef821374cd499c51189d94fe11e5766c38f328599c5545f83dc50d88`，`checked=6 / matched=6 / mismatches=[]`。
- 重冻基线：在 `a8107ad`（v0.4.12）上复跑时，仅 `world-renderer.js` 与 `terrain-height.js` 两个声明源码快照相对旧证据变化；本次据此重冻 `acceptance-contract.json`、`evidence.json`、`manifest.json`，其余三份文件逐字节不变。后续 `7b3508b`（v0.4.13）未修改任一 E144 声明输入或本证据集；全部事实、结论与 `E144-R01..R08` open 状态不变。
- 负例探针：缺失文件、额外文件、字节篡改、预期名替换为目录、输出目录 junction 五类均 exit `1`，分别命中 `missing`、预写形状违规、`byte-mismatch`、预写形状违规与 `output-directory-is-symlink-or-junction`。
- 只读边界：未联网、SSH、启动 VM/GUI/浏览器/服务或原版客户端；六份 JSON 均声明 `staticOnly=true`、`runtimeClaim=false`。

> [!summary]
> E144 为 11 个 Active Interior 建立可复算的静态映射基线，并与 E142 六个既有映射区合并为完整 17 行矩阵。九个 canonical scene 精确解码为 `12,000` primitives、`1,048,758` vertices、`727,206` triangles、`180` 张引用/运行时贴图与 `172` 张实际使用贴图；加入 `122/322→z222` 两条 alias 路线后，11 条 route 合计 `12,226 / 1,075,832 / 751,446 / 184` 使用贴图。当前 11 个 `interiorScene` 共用 `scale=0.05`、符号 `[1,1,-1]`、平移 `(-serverBounds.minX,-serverOrigin.z,-serverBounds.minY)` 与 `authoritativeCollision=false`；仅 Zone `120` 溢出 mappedBounds。TOB 审计得到 `1,183` 条原始记录、`904` 条已知布局记录、`899` 条有效记录与 `5` 条无效坐标；渲染足迹筛查得到 `2,760` 对 AABB 重叠与 `10` 条越界足迹，全部保持 C 级筛查。递归 model JSON 扫描的桥 token 数为 `0`，故语义桥投影明确为 `null` 并附 blocker；`64` 条非现代 type4 记录只作为 `specials.txt` 文件名引用，并与 E88 精确 join。服务器地形只存在于 `121/122/131/221/222/321/322`，其余四区与全部 11 个 clientTerrain 均保持 `null`。`1,289` 个可比较 NPC group 中 `17` 个 over-10，`301` 个巡逻节点中仅路径 `2210000` serial `8` 为异常；W023 的 11 张 `1440×900` 固定帧与 10 项断言全部干净，确认可见缺陷仍为 `0`。上述事实均不升级为原版运行态、三角碰撞、语义桥数量或产品修改授权。

## 1. 交付、输入与只读边界

### 1.1 证据分级

| 级别 | 本轮内容 | 结论强度 |
|---|---|---|
| A | 80 个主冻结输入、2 个补充输入、14 个当前源码快照/锚点、9 个 canonical model 的逐 primitive 几何解码、32 B TOB 记录、W023 PNG 与 E88/specials join | 原始字节、SHA-256、确定性解码与直接计数 |
| A/B-static | 11 区 transform/matrix、两套 TOB 高程公式、最近顶点回归、足迹、NPC/巡逻策略分类与 17 行合并矩阵 | 由冻结输入和当前工作树源码复算的静态基线 |
| C | 2,760 对 AABB 重叠、10 条越界足迹、11 张 W023 固定帧及原版 NPC/巡逻语义 | 筛查或开放证据，不证明可见穿模或原版一致 |
| D | 修改产品/资源/导入/碰撞/渲染/策略、联网、运行原版客户端/服务器/浏览器/VM、写 Git | 明确排除 |

### 1.2 冻结输入与补充输入

`manifest.json` 与 `evidence.json` 固定全部 82 项输入。任一字节变化均须重跑验证器，不得沿用旧摘要。

| 输入组 | 个数 | 字节 | 内容 |
|---|---:|---:|---|
| common metadata | 7 | 32,660,409 | 9 区 metadata/manifest、server/client terrain metadata、content、patrol、`indoor.txt` |
| canonical model | 9 | 99,681,541 | `gayax-etc-zones/models/z120/z121/z131/z220/z221/z222/z320/z321/z520.json` |
| canonical NIF | 9 | 61,668,509 | `z*.nif` |
| auxiliary NIF | 2 | 325,844 | `v220.nif`、`v520.nif` |
| archived RAW | 8 | 11,494,416 | `v121/v131/v220/v221/v222/v320/v321/v520.raw` |
| client TOB | 9 | 37,856 | `z*.tob` |
| server terrain raw | 14 | 8,619,534 | 7 区的 `height*.raw` 与 `tinfo*.raw` |
| prior evidence pins | 11 | 2,875,236 | E131/E142/W023 与 E132 overlay/terrain 冻结产物 |
| W023 screenshots | 11 | 9,983,620 | `zone-120..520.png` |
| **主输入合计** | **80** | **227,346,965** | 全部 `lstat().isFile()`、长度与 SHA-256 通过 |
| supplement `e88TobType4Join` | 1 | 1,126,767 | E88 `tob-type4-join.json`，只作交叉验证，不改写 |
| supplement `specialsTable` | 1 | 2,706 | canonical `specials.txt` |
| **全部固定输入** | **82** | **228,476,438** | 主输入 80 + 补充输入 2 |

关键直接输入摘录：

| 输入键 | 路径 | 字节 | SHA-256 |
|---|---|---:|---|
| `etcZonesMetadata` | `gayax-web/imports/gayax-etc-zones.json` | 737,790 | `37dad360ca606391d9ef2f116ab91f0ead2ea9b032b608a2d232f9c004410177` |
| `etcZonesManifest` | `gayax-web/imports/gayax-etc-zones.manifest.json` | 160,770 | `6dfd2fa434043bcd1a5391b25226a1d86e42d2ac38a33acc25fc70bb35d36f61` |
| `terrainMetadata` | `gayax-web/imports/gayax-terrain.json` | 231,287 | `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd` |
| `clientTerrainMetadata` | `gayax-web/imports/gayax-client-terrain.json` | 171,146 | `a8054d0d89234fdc5da41b5098a723f7491fd8b6cf887e805aa638f45d66f086` |
| `contentMetadata` | `gayax-web/imports/gayax-content.json` | 31,018,491 | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` |
| `patrolMetadata` | `gayax-web/imports/gayax-patrol-nodes.json` | 340,605 | `5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc` |
| `indoorTable` | `gayax-web/imports/gayax-client/lang/936/indoor.txt` | 320 | `06212a6ea4641c0a864b2449e8950204146c7e94d3e4c2b9b543c1ccaf030903` |
| `e88TobType4Join` | `gayax-web/output/reverse-e88-map-object-join/tob-type4-join.json` | 1,126,767 | `e056fab1f13e1b6030ae8c2e5fb9ba47afb067a030b293a13753474031707700` |
| `specialsTable` | `gayax-web/imports/gayax-tobjects/text/specials/specials.txt` | 2,706 | `ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236` |

### 1.3 当前工作区源码快照（14）

14 个源码均标为 `snapshotScope=observed-current-working-tree`、`claimedGloballyFrozen=false`；14 个固定锚点全部匹配。

| 源码键 | 路径 | 行数 | 字节 | SHA-256 |
|---|---|---:|---:|---|
| `etcZoneIdentity` | `gayax-web/public/etc-zone-identity.js` | 107 | 2,695 | `d18743b29ca48b7488cc5eb04a1203e5310d1392175a1cd82de30eb733e78b50` |
| `mapZoneAuthority` | `gayax-web/src/map-zone-authority.js` | 1,289 | 44,004 | `ad00aa2defd8c56b75a6e53fef86b364b88939d37da42db4202a0c29371564b2` |
| `etcZoneAssets` | `gayax-web/src/etc-zone-assets.js` | 255 | 7,512 | `a8c7ad7c2e145015fb7e0ba30ef401c0d8af1291f7cea620ed81283e40c8f9c6` |
| `worlds` | `gayax-web/src/worlds.js` | 1,032 | 33,415 | `288502ee34d2eac170999119912fb8b82a0570202926bb350325cc479d4adc2a` |
| `worldRenderer` | `gayax-web/public/world-renderer.js` | 17,718 | 561,013 | `1f6fb8c03a24afb35e70c5ee78b76020dc9d2ccb0d6dcaa1d404ff2450b15fb0` |
| `characterMeshFormat` | `gayax-web/public/character-mesh-format.js` | 273 | 8,671 | `e2fc63ab59f6e8015e8d6c23e2e152a08f67b442c25a3aaa1245120b22db6130` |
| `clientMapFormat` | `gayax-web/src/client-map-format.js` | 133 | 4,105 | `cc943884a26fdf04ccfc36e5d81a0c80887482e20350877f16c22ee33adc551a` |
| `sceneGroundingQa` | `gayax-web/src/scene-grounding-qa.js` | 2,661 | 83,060 | `cd2c31dfe76cf0f169f88f7dc56959b215f92afb6f2f3d6758bf8078d2057f18` |
| `sceneGroundingAttributionQa` | `gayax-web/src/scene-grounding-attribution-qa.js` | 2,810 | 102,849 | `137d6ed402e803dc7b92668a8a4c708b395c6eb3aeba9589984be17407466888` |
| `gameData` | `gayax-web/src/game-data.js` | 245 | 8,304 | `0cfddc1eb390684d70ea68fca0e86fbe159738067743c47b58a70c659f650101` |
| `patrolNodes` | `gayax-web/src/patrol-nodes.js` | 87 | 2,089 | `869616674c0cf3d71e27b0a8652e2d187d8a92db3245f9e6fd5a721abbe1aba1` |
| `terrain` | `gayax-web/src/terrain.js` | 156 | 4,581 | `f0f80460f0c6e991c14cd322bba0c705b9003917fe320a4a8d4c7abd5580886f` |
| `terrainHeight` | `gayax-web/src/terrain-height.js` | 1,390 | 42,004 | `fa5052eadbcc4f2469896e318e1179d54034562971a7a607bd1cc78b9c0bc1a3` |
| `clientTerrain` | `gayax-web/src/client-terrain.js` | 87 | 2,917 | `216d4e8d32c8ab118402f97c82d6e7c7ba050c8e41296df64317bfe063c465ae` |

锚点行号：`etc-zone-identity.js:13`；`map-zone-authority.js:89`；`etc-zone-assets.js:115`；`worlds.js:126`；`world-renderer.js:4723`；`character-mesh-format.js:190`；`client-map-format.js:70`；`scene-grounding-qa.js:1264`；`scene-grounding-attribution-qa.js:756`；`game-data.js:178`；`patrol-nodes.js:70`；`terrain.js:65`；`terrain-height.js:346`；`client-terrain.js:45`。完整摘录与通过状态见 `evidence.json#/sourceAnchors`。

## 2. 身份、资源、接入边界与历史分界

### 2.1 身份与 authority

- 9 个 canonical scenes：`120/121/131/220/221/222/320/321/520`。
- 11 个 active interiors：`120/121/122/131/220/221/222/320/321/322/520`；当前每个 world 均存在 `interiorScene`。
- alias：`122→222`、`322→222`，alias 路线使用 `modelId=z222`、`assetZoneId=222`，不请求 alias 或 shadow 资产。
- Active17 精确为 `120/121/122/131/199/220/221/222/299/320/321/322/399/410/499/520/599`。
- Zone `420` 仍是 `server-only-market-overlay` 的 `shadow` 记录，不在 Active17 内；与 Zone `410` 共框且 `runtimeOrder410Before420=true`，不得并入 active interior。
- `indoor.txt` 共 `10` 行：`121/131/122/221/220/320/222/321/322/420`；缺少 `120/520`，却包含 shadow `420`。
- E131 历史接线保持不可变：`wiredSceneIds=[120,220,320,520]`、`activeMainScenePendingIds=[121,131,221,222,321]`；E144 只记录当前工作树已接通 11 路，不改写 E131 快照。

### 2.2 九区 canonical 资源与 11 路 active route

逐 primitive 解码全部 `12,000` 个 primitive；位置/法线/UV 长度、三角形索引倍数与边界均通过。

| Zone | asset | primitives | vertices | triangles | 引用贴图 | 使用贴图 | missing original PNG |
|---:|---:|---:|---:|---:|---:|---:|---|
| `120` | `120` | 62 | 21,012 | 20,127 | 15 | 13 | 0 |
| `121` | `121` | 3,189 | 220,398 | 112,087 | 39 | 39 | 0 |
| `131` | `131` | 6,673 | 434,131 | 221,127 | 34 | 34 | 0 |
| `220` | `220` | 559 | 94,629 | 182,625 | 53 | 51 | 0 |
| `221` | `221` | 517 | 77,735 | 35,900 | 13 | 13 | 0 |
| `222` | `222` | 113 | 13,537 | 12,120 | 7 | 6 | 0 |
| `320` | `320` | 231 | 58,877 | 54,976 | 6 | 5 | 0 |
| `321` | `321` | 509 | 112,165 | 76,764 | 2 | 2 | 0 |
| `520` | `520` | 147 | 16,274 | 11,480 | 11 | 9 | 7 |
| **Canonical 合计** | — | **12,000** | **1,048,758** | **727,206** | **180** | **172** | **7** |
| **Active 11 route 合计** | — | **12,226** | **1,075,832** | **751,446** | **194** | **184** | **7** |

- `180` 是 canonical archive 的引用源贴图/运行时贴图库存；`172` 是实际被 canonical scene `usedTextureFiles` 引用的数量，两者不得混写。`runtimeTextures=180` 包含未进入 used face 的 8 张归档贴图。
- 11 route 合计因 `122/322` 复用 `z222`，使用贴图累计 `184`，引用贴图累计 `194`；唯一运行时贴图库仍为 `180`。
- archive 含 `3` packages、`515` package entries、`199` source entries、`11` archived NIFs、`8` archived RAWs、`180` runtime textures，其中原 PNG `173`、DDS fallback `7`、DDS derived `7`；`unresolvedTextureRefs=0`。
- Zone `520` 的 7 张原 PNG `z520_04.png..z520_10.png` 缺失，但 archive 以 DDS fallback 补齐，W023 运行时 `missingTextures=0`。
- Zone `120` raw 为 `source-entry-missing`；其余 8 区 raw 为 `archived-in-unverified-coordinate-space`，不得当作已验证权威碰撞/地形。
- auxiliary NIF 为 `v220.nif`、`v520.nif`；源坐标合同为 `nif-z-up-right-handed → webgl-y-up-right-handed`、`(x,y,z)→(x,z,-y)`。
- 对 9 份 canonical model JSON 递归扫描 `bridge|titanbridge|viaduct|aqueduct|trestle|桥`：匹配 `0`。因此 `semanticBridgeProjection=null`，blocker 为 `canonical-model-json-and-specials-table-contain-no-bridge-semantic-token`。`null` 不表示“0 座桥”，只表示当前冻结语义无法命名桥资产。

## 3. 当前 Transform、地形与坐标公式

### 3.1 共用呈现合同

- `placementSource=web-replica-presentation-fit`
- `precision=B-inferred/presentation-only`
- `authoritativeCollision=false`
- `scale=0.05`、`sourceToWorldRatio=20`、`axisSigns=[1,1,-1]`、`reflectionAxis=z`、`determinantSign=-1`、`yawRadians=0`
- 平移公式：`(-serverBounds.minX, -serverOrigin.z, -serverBounds.minY)`
- model matrix：`x=0.05*sourceX-serverBounds.minX`、`y=0.05*sourceY-serverOrigin.z`、`z=-0.05*sourceZ-serverBounds.minY`

| Zone | asset | translation | mappedBounds X | mappedBounds Z | boundsOverflow |
|---:|---:|---|---|---|---|
| `120` | `120` | `(3577.4, -40, -45916.102)` | `[-33.1875, 1053.940039]` | `[-723.6395, 2142.526125]` | `minX=33.1875, maxX=13.940039, minZ=723.6395` |
| `121` | `121` | `(10000, 0, -42500)` | `[1658.53125, 3484.652344]` | `[2280.965625, 3894.078125]` | 全 0 |
| `122` | `222` | `(-11000, 422.1, -3000)` | `[3130.5125, 4015.870313]` | `[4115.998438, 4651.354688]` | 全 0 |
| `131` | `131` | `(10000, 140, -45000)` | `[1518.307031, 3572.865625]` | `[1280.640625, 2921.41875]` | 全 0 |
| `220` | `220` | `(4000, -242, -5500)` | `[0, 3000.000195]` | `[1999.998438, 4999.998438]` | 全 0 |
| `221` | `221` | `(-3500, 102, -3000)` | `[1473.883594, 2791.204297]` | `[1653.650391, 4565.317969]` | 全 0 |
| `222` | `222` | `(-11000, 422.1, -3000)` | `[3130.5125, 4015.870313]` | `[4115.998438, 4651.354688]` | 全 0 |
| `320` | `320` | `(-25000, -347.5, -25000)` | `[599.2, 3799.2]` | `[1496.35, 4671.35]` | 全 0 |
| `321` | `321` | `(-35000, -340.461, -19000)` | `[1134.51875, 4637.25]` | `[316.526562, 1929.253125]` | 全 0 |
| `322` | `222` | `(-11000, 422.1, -3000)` | `[3130.5125, 4015.870313]` | `[4115.998438, 4651.354688]` | 全 0 |
| `520` | `520` | `(13000, 468, -2000)` | `[571.5, 3006.778125]` | `[1407.055469, 2365.892188]` | 全 0 |

完整 `modelMatrix`、`serverBounds`、`serverOrigin` 与 Y 轴映射范围见 `source-transform-contract.json#/transform/perZone`。

### 3.2 Server / Client Terrain 诚实边界

- server terrain 存在：`121/122/131/221/222/321/322`。
- server terrain 缺失：`120/220/320/520`；所有依赖地形的比较均输出 `comparison=null`、`blocker=server-terrain-missing`，不得代填 `0`。
- `clientTerrain` registry 仅含 `100/410`；11 个 active interiors 的 `clientTerrain` 全部为 `null`。
- TOB 高程公式保持两份独立基线：
  - pre-origin：`abs(elevation*0.05 - nearestSourceY*0.05)`
  - rendered-world：`abs(elevation*0.05 - (nearestSourceY*0.05 - serverOrigin.z))`
- 水平最近顶点公式：model `worldX=position[0]*0.05-serverBounds.minX; worldZ=-position[2]*0.05-serverBounds.minY`；TOB `worldX=clientWorldX*0.05-serverBounds.minX; worldZ=clientWorldY*0.05-serverBounds.minY`。独立结果与 `worlds.js` 的 `INTERIOR_SCENE_TOB_AUDIT` 中位数/最大值逐区一致。

## 4. TOB、经纬近邻、足迹与越界候选

### 4.1 TOB 记录与 5 条无效坐标

9 区 TOB 共 `1,183` 条 32 B 记录：已知布局类型 `[0,1,2,3,4,6,7]` 共 `904`，未知类型 `279`；坐标合法性规则为 finite 且 `abs(clientWorldX/Y)<2,000,000`，有效 `899`、无效 `5`。

| Zone | all | known | valid | unknown | nearest median / max | pre median | rendered median | terrain 比较 |
|---:|---:|---:|---:|---:|---|---:|---:|---|
| `120` | 436 | 408 | 407 | 28 | 9.353010 / 22.739689 | 360.210010 | 364.215820 | null / `server-terrain-missing` |
| `121` | 204 | 137 | 136 | 67 | 5.077305 / 28.064541 | 34.078864 | 34.078864 | 136，max `420.379999` |
| `131` | 53 | 0 | 0 | 53 | null | null | null | `no-known-layout-samples`，compared 0 |
| `220` | 104 | 98 | 98 | 6 | 8.409974 / 16.897126 | 2.987329 | 244.261328 | null / `server-terrain-missing` |
| `221` | 127 | 70 | 69 | 57 | 4.400418 / 13.124375 | 32.175903 | 126.511523 | 69，max `201.041504` |
| `222` | 3 | 0 | 0 | 3 | null | null | null | `no-known-layout-samples`，compared 0 |
| `320` | 27 | 27 | 26 | 0 | 3.523586 / 10.547512 | 152.249365 | 195.250635 | null / `server-terrain-missing` |
| `321` | 217 | 152 | 151 | 65 | 4.357713 / 14.320162 | 6.194824 | 345.260768 | 151，max `707.4` |
| `520` | 12 | 12 | 12 | 0 | 8.830163 / 18.085908 | 38.630591 | 472.234058 | null / `server-terrain-missing` |

5 条无效坐标：`120:idx0:type2:id26`、`121:idx0:type3:id248`、`221:idx0:type3:id204`、`320:idx0:type3:id251`、`321:idx0:type4:id69`。它们不进入邻近距离或足迹数学，也不被静默当作 0。

### 4.2 渲染足迹 AABB 重叠（2,760）

阈值规则：`abs(centerXDelta) <= leftRadius+rightRadius-0.5` 且 Z 轴同时满足。它只筛查 TOB `boundExtent` 投影出的方形足迹，不是三角碰撞或可见穿模判定。

| Zone | 120 | 121 | 131 | 220 | 221 | 222 | 320 | 321 | 520 | 合计 |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 重叠对 | 2,153 | 121 | 0 | 228 | 58 | 0 | 29 | 160 | 11 | **2,760** |

类型组合：`2|2=56`、`2|3=677`、`2|4=33`、`3|3=1,811`、`3|4=172`、`4|4=11`。全部为 C 级 `rendered-footprint-aabb-overlap-candidate`，`confirmedVisibleDefects=0`。

### 4.3 越界足迹（10）

判定为完整方形足迹任一边越过呈现 `mappedBounds`；逐条越界方向和距离如下：

| Key | center X / Z | radius | out-of-bounds distance |
|---|---|---:|---|
| `120:8:3:111` | 634.559961 / 2098.398 | 115.037109 | maxZ `70.908984` |
| `120:11:2:31` | 635.55 / 2047.998 | 297.711328 | maxZ `203.183203` |
| `120:278:3:83` | 494.355078 / 1941.148 | 218.691968 | maxZ `17.313843` |
| `121:112:4:17` | 2479.45 / 2287.95 | 13.447131 | minZ `6.462756` |
| `121:113:3:171` | 2479.5 / 2288.75 | 34.273770 | minZ `26.489395` |
| `121:114:4:17` | 2327.1 / 2287.8 | 13.447131 | minZ `6.612756` |
| `121:115:3:171` | 2327.15 / 2288.2 | 32.940161 | minZ `25.705786` |
| `321:21:3:206` | 1156.75 / 644.75 | 29.017459 | minX `6.786209` |
| `321:89:3:206` | 2829.05 / 338.85 | 27.513504 | minZ `5.190066` |
| `321:90:3:206` | 2879.1 / 338.3 | 39.456668 | minZ `17.683230` |

全部 10 条与 2,760 对重叠保持 `E144-R03` 开放，不授权移动实例或改写 presentation fit。

## 5. Type4、语义桥、NPC 与巡逻基线

### 5.1 非现代 type4 与 `specials.txt`

- `specials.txt` 有效记录 `100` 条、ID 连续 `0..99`，字段为 id、`.NIF` 文件名与 `ani/noani`（可选 `lang/lnag`）。
- 9 区非现代 type4 共 `64` 条：`120=17`、`121=24`、`221=13`、`321=10`；全部命中 `specials.txt`，且与 E88 `nonModernType4.records` 的 zone/index/type/id/flags/raw/specials 字段逐行精确一致。
- 15 个文件名分布：`el_dg_obj01=2`、`el_dg_obj02=1`、`el_dg_obj04=1`、`el_dg_obj05=1`、`el_dg_obj06=5`、`es_firecol=2`、`ge_arock_1=5`、`ge_arock_2=2`、`ge_arock_3=4`、`ge_bearskin=1`、`ge_bearskin02=4`、`ge_head=14`、`ge_horn=10`、`ge_lionskin02=10`、`ge_wolfskin02=2`。
- 这些记录只证明引用可解析，不能命名“桥”。桥投影仍为 `null`，不把 type4 数量改写成桥数量。

### 5.2 NPC 静态接地

- 11 区共 `1,554` 个 spawn group、`1,536` 个含 mob group、`5,879` 行 mob、`983` 个 radius-zero group。
- 7 个有 server terrain 的区完成 `1,289` 个 group 比较（含 mob `1,289`）：exact `17`、within 1 inclusive `1,258`（exclusive `1,241`）、1–10 `14`、over 10 `17`；floating candidate `20`、embedded candidate `1`。
- 4 个缺地形区仍保留观测人口：`120=82/77`、`220=99/94`、`320=58/53`、`520=26/23`（groups/groupsWithMobs，合计 `265/247`）；其 `comparison=null`、blocker=`server-terrain-missing`。
- 17 个 over-10 组的当前策略为 `radius-zero-table-z=16`、`sampled-land-terrain-z=1`；分类全部为 `runtime-original-semantics-open`。最大静态差为 Zone `221` group `2210765` 的 `162.4631`，单条详情见 `grounding-candidate-matrix.json#/npcGrounding/outlierRows`。

| Zone | terrain | groups / withMobs | compared | exact | within1 | 1–10 | over10 | max delta |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| `120` | 缺 | 82 / 77 | null | null | null | null | null | null |
| `121` | 有 | 188 / 188 | 188 | 0 | 185 | 0 | 3 | 21.6790 |
| `122` | 有 | 57 / 57 | 57 | 0 | 57 | 0 | 0 | 0.5050 |
| `131` | 有 | 249 / 249 | 249 | 0 | 244 | 0 | 5 | 21.6200 |
| `220` | 缺 | 99 / 94 | null | null | null | null | null | null |
| `221` | 有 | 351 / 351 | 351 | 0 | 332 | 11 | 8 | 162.4631 |
| `222` | 有 | 57 / 57 | 57 | 0 | 57 | 0 | 0 | 0.5050 |
| `320` | 缺 | 58 / 53 | null | null | null | null | null | null |
| `321` | 有 | 330 / 330 | 330 | 17 | 326 | 3 | 1 | 12.6813 |
| `322` | 有 | 57 / 57 | 57 | 0 | 57 | 0 | 0 | 0.5050 |
| `520` | 缺 | 26 / 23 | null | null | null | null | null | null |

### 5.3 巡逻静态接地

11 个 active interior 共 `59` 条路径、`301` 个节点、`64` 个 spawn group 引用；所有含巡逻的区均有 server terrain，故 `compared=301`、`missingTerrainNodes=0`。仅路径 `2210000` serial `8` 的 `|terrainZ-tableZ|=105.628523` 超 10，归为 `runtime-original-semantics-open`。

| Zone | paths | nodes | group refs | exact | 1–10 | over10 | max delta |
|---:|---:|---:|---:|---:|---:|---:|---:|
| `121` | 14 | 77 | 14 | 0 | 4 | 0 | 3.0180 |
| `131` | 20 | 69 | 20 | 0 | 0 | 0 | 0.0590 |
| `221` | 19 | 136 | 25 | 0 | 0 | 1 | 105.628523 |
| `321` | 6 | 19 | 5 | 1 | 0 | 0 | 0.0490 |

唯一异常：Zone `221`、路径 `2210000`、serial `8`、wait `5`、local `(2064.76, 4175.47)`、server world `(5564.76, 7175.47)`、table Z `-263.8`、terrain Z `-369.428523`、`terrain-table=-105.628523`。路径 `3210005` 为 `2` 节点、`0` group 引用，是唯一 unreferenced active patrol path；其余 58 条路径均被引用。任何坐标或解析策略都不得由静态差值直接修改。

## 6. W023 固定帧与 Zone 131 历史请求序列

W023 原报告 `status=passed`、`serverErrors=[]`、10 项断言全 true；11 张 PNG 全部验证签名、IHDR 为 `1440×900`、字节数与 SHA-256，diagnostics 的 console/page/network/failedResponse 均为 0，确认可见缺陷为 `0`。E144 只读取冻结证据，不重开浏览器。

| 文件 | 尺寸 | 字节 | SHA-256 |
|---|---|---:|---|
| `zone-120.png` | 1440×900 | 1,618,263 | `e51dea31cbdb58f5cf2e1a0e58bf4ca5c418d78fca2264eec362666e259877ee` |
| `zone-121.png` | 1440×900 | 1,520,949 | `0dfe062b40edbea92f86cb6bdabd7bd0c882d9aab97bf9d41359c4907af9815c` |
| `zone-122.png` | 1440×900 | 399,772 | `909e3430fe40297b2446e675cc5f12b90c3a328a5f441ec7369c50c38cf2460a` |
| `zone-131.png` | 1440×900 | 435,567 | `fb899fd8d0e74b276662d0448d97063ca7d8000dea84dfc8c2caa3b1a8365103` |
| `zone-220.png` | 1440×900 | 1,057,352 | `63318309888d7ec9471eb0a9852557cba1cd305a1410064ab7993026b0616fa6` |
| `zone-221.png` | 1440×900 | 1,246,764 | `b90d3c2dd16f5e39d9619f3e52da01360647881dab4afaa3dc38e6995dc7f736` |
| `zone-222.png` | 1440×900 | 406,546 | `cfff6ac23742825304b14fde9085fd45281d7905ebd6d2fd92aeb90c6f689d0b` |
| `zone-320.png` | 1440×900 | 1,149,022 | `9a0b8556a271fe8fda440b23902cb472cc25e871e190d7f30d7da6220a269d00` |
| `zone-321.png` | 1440×900 | 434,871 | `63308091c29cf508743452c30dcf3930ba322a996f4f93468937025fb23f7bb6` |
| `zone-322.png` | 1440×900 | 391,852 | `40b999a4175dd4b05d8ede02eab7c0a0742b7c719d5a5f53cf047529b647d576` |
| `zone-520.png` | 1440×900 | 1,322,662 | `d5040701f011dcd214bb3d9de152523ed4f7ab09d14ce2052e45b32ba4dfbfa4` |

Zone `131` 的冻结 diagnostics 共 `75` 请求/响应：前 `40` 条全为 Zone `121` 资产（1 模型 + 39 贴图），后 `35` 条全为 Zone `131`（1 模型 + 34 贴图），响应完成顺序与请求顺序存在并发重排但 multiset 完全一致。E144 把它保留为 `precedingRequestCount=40`、`currentRequestCount=35`、`preservedAsFrozenSequence=true`、`classifiedAsE144Defect=false`，不从该顺序推断跨导航浏览器缓存语义。

## 7. 合并 17 行 Active Zone 覆盖矩阵

E142 的 6 个 mapped baseline 行逐对象语义不变（canonical JSON SHA-256 与冻结输入一致）；E144 新增 11 个 interior baseline 行。17 行顺序为 `120/121/122/131/199/220/221/222/299/320/321/322/399/410/499/520/599`。

| Zone | 来源 | 状态 | 关键静态计数 |
|---:|---|---|---|
| `120` | E144 | interior baseline | 62/21,012/20,127；terrain 缺；NPC 82/77/null；TOB 408/407；overlap 2,153；overflow 3；type4 17 |
| `121` | E144 | interior baseline | 3,189/220,398/112,087；terrain 有；NPC 188，over3；TOB 137/136；overlap 121；overflow 4；type4 24 |
| `122` | E144 | interior baseline / alias→222 | 113/13,537/12,120；terrain 有；NPC 57；TOB 0；overlap 0 |
| `131` | E144 | interior baseline | 6,673/434,131/221,127；terrain 有；NPC 249，over5；TOB known 0；overlap 0；Z131 请求历史 40+35 |
| `199` | E142 | mapped baseline，未改 | checked 4,475；bridge 17；mismatch 1,017；overlap 143；raw 12；W029 4 |
| `220` | E144 | interior baseline | 559/94,629/182,625；terrain 缺；NPC 99/94/null；TOB 98/98；overlap 228 |
| `221` | E144 | interior baseline | 517/77,735/35,900；terrain 有；NPC 351，over8；TOB 70/69；overlap 58；type4 13；patrol outlier 1 |
| `222` | E144 | interior baseline | 113/13,537/12,120；terrain 有；NPC 57；TOB known 0；overlap 0 |
| `299` | E142 | mapped baseline，未改 | checked 3,758；bridge 15；mismatch 920；overlap 214；raw 4；W029 2 |
| `320` | E144 | interior baseline | 231/58,877/54,976；terrain 缺；NPC 58/53/null；TOB 27/26；overlap 29 |
| `321` | E144 | interior baseline | 509/112,165/76,764；terrain 有；NPC 330，over1；TOB 152/151；overlap 160；overflow 3；type4 10；patrol 6/19 |
| `322` | E144 | interior baseline / alias→222 | 113/13,537/12,120；terrain 有；NPC 57；TOB 0；overlap 0 |
| `399` | E142 | mapped baseline，未改 | checked 1,612；bridge 9；mismatch 759；overlap 68；raw 7；W029 0 |
| `410` | E142 | mapped baseline，未改 | checked 30；bridge 0；mismatch 8；overlap 6；raw 0；W029 0 |
| `499` | E142 | mapped baseline，未改 | checked 2,474；bridge 8；mismatch 1,632；overlap 88；raw 0；W029 0 |
| `520` | E144 | interior baseline | 147/16,274/11,480；terrain 缺；NPC 26/23/null；TOB 12/12；overlap 11；7 张原 PNG 由 DDS fallback |
| `599` | E142 | mapped baseline，未改 | checked 524；bridge 3；mismatch 222；overlap 90；raw 0；W029 1 |

E142 冻结拆分保持不变：`4,558 = 3,675 web-transform-drift + 883 source-geometry-design`，`unknown=0`。E144 不把新增 interior 的 `null` terrain comparison 改写成 0，也不把 C 级候选并入 E142 的 mismatch 总数。

## 8. 裁定、发现、实现合同与开放残余

### 8.1 八项裁定

| ID | 区域 | 静态裁定 |
|---|---|---|
| `E144-D01` | active-interior-coverage | 11 个 active interiors 获得 scoped 静态基线；E131 历史四接线不变；E142 六行原样并入 17 行矩阵。 |
| `E144-D02` | resource-and-alias-identity | 9 canonical scene=`12,000/1,048,758/727,206`；11 route=`12,226/1,075,832/751,446/184`；`122/322→222`，`420` 仍为 shadow。 |
| `E144-D03` | transform-and-coordinate-contract | 11 world 共用 `0.05/[1,1,-1]/(-minX,-originZ,-minY)`、presentation-only、`authoritativeCollision=false`；仅 `120` 溢出。 |
| `E144-D04` | tob-validity-and-elevation-audit | `904` known / `899` valid / `5` invalid；最近顶点与 `worlds.js` 对齐；pre-origin 与 rendered-origin 高程差分列。 |
| `E144-D05` | missing-terrain-null-policy | `120/220/320/520` 缺 server terrain 时写 `null` + blocker；11 区缺 client terrain 保持 `null`，绝不置 0。 |
| `E144-D06` | footprint-screening-and-bridge-blocker | `2,760` 重叠对与 `10` 越界足迹均为 C 级；零桥 token 使语义桥投影保持 `null`。 |
| `E144-D07` | npc-and-patrol-runtime-open | `17` 个 NPC over-10 组与巡逻 `2210000:8` 保持 runtime-open，不授权改策略/坐标/产品码。 |
| `E144-D08` | w023-fixed-frame-and-history | W023 仅供 11 张干净固定帧；Zone `131` 前置 `40` 条 Zone `121` 请求保留为历史 provenance，不定性为 E144 缺陷。 |

### 8.2 十项发现

- `E144-F01`：11 个 active interior 当前都已接到 canonical/alias `interiorScene`，E131 历史仍为 4 wired / 7 pending。
- `E144-F02`：9 canonical scene 精确解码至 `12,000/1,048,758/727,206/172`；alias 使 11 route 达 `12,226/1,075,832/751,446/184`。
- `E144-F03`：11 world 共用确定性 transform；仅 Zone `120` 出现 `minX 33.1875 / maxX 13.940039 / minZ 723.6395` 的 bounds overflow。
- `E144-F04`：TOB 回归独立复现 `worlds.js` 最近顶点结果，并显式分离 5 条无效坐标与两套高程差基线。
- `E144-F05`：server terrain 仅 `121/122/131/221/222/321/322` 存在；active interior 的 client terrain 全缺。
- `E144-F06`：足迹筛查得到 `2,760` 对重叠与 `10` 条越界；model JSON 零 bridge token，语义桥投影保持 `null`。
- `E144-F07`：`64` 条非现代 type4 精确解析到 `specials.txt` 的 15 个文件名，但不提升为桥。
- `E144-F08`：NPC 比较覆盖 `1,289` 个有地形 group，其中 `17` 个 over-10；巡逻 `301` 节点仅 `2210000:8` 异常。
- `E144-F09`：W023 保留 11 张 `1440×900` 干净截图与 10 项真断言；Zone `131` 的 `40+35` 请求是冻结历史序列。
- `E144-F10`：17 行矩阵保留 E142 六行且保留 `3,675+883` mismatch 拆分，同时新增 11 行显式 E144 基线。

### 8.3 六项实现合同

| ID | 区域 | 静态闭合要求 | 关联残余 |
|---|---|---|---|
| `E144-I01` | frozen-inputs-and-resource-identities | 固定并独立验证 80 主输入、2 补充输入、model/NIF/RAW/aux、alias/shadow 与 active totals。 | `R06, R07` |
| `E144-I02` | current-transform-and-coordinate-contract | 复算 11 transform/matrix、Zone 120 overflow、TOB/model 水平与高程公式。 | `R01, R07` |
| `E144-I03` | tob-and-missing-terrain-honesty | 复算 904 known layout，排除 5 条无效坐标，缺地形时写 `null` + 具名 blocker。 | `R01, R04` |
| `E144-I04` | footprint-type4-and-bridge-blocker | 复算足迹并比对 E88/specials；零桥 token 后保持语义桥 `null`。 | `R02, R03` |
| `E144-I05` | npc-patrol-and-w023-evidence | 复算 NPC/巡逻策略并验证 W023 PNG、diagnostics 与 Zone `131` 请求序列。 | `R05, R08` |
| `E144-I06` | merged-coverage-determinism-and-readback | 原样复制 E142 六行，合并 11 行，六文件 exact-set、manifest 自排除、断言账本一致与逐字节回读。 | `R01..R08` |

### 8.4 八项开放残余（全部 `status=open`）

| ID | 证据级别 | 区域 | 已知静态事实 | 关闭要求 |
|---|---|---|---|---|
| `E144-R01` | A/B-static/C-runtime-open | interior-tob-placement-and-elevation-runtime-semantics | 904 known / 899 valid TOB 已对解码 mesh 与两套高程公式审计。 | 取得原版 server/client placement、transform 与高程渲染证据；在此之前 presentation fit 与任一 delta 基线都不是权威运行语义。 |
| `E144-R02` | A-inventory/C-semantic-open | semantic-bridge-projection-blocked | 9 model 零桥 token；64 type4 只解析文件名。 | 逐资产用 NIF/几何或原版运行语义分类后再填桥数量。 |
| `E144-R03` | C-screening | rendered-footprint-aabb-screening | 2,760 AABB 重叠对、10 条越界足迹；无三角级或可见缺陷裁定。 | 逐对三角相交、碰撞通道与原版渲染仲裁后再定性。 |
| `E144-R04` | A-data-gap/C-runtime-open | missing-server-terrain-four-interiors | `120/220/320/520` 缺地形，覆盖 265 groups/247 withMobs。 | 恢复或独立证明四区权威 server terrain；禁止用 0 代替。 |
| `E144-R05` | A-data-policy/C-original-runtime | npc-and-patrol-runtime-semantics | 17 NPC over-10（16 table-Z + 1 terrain-Z）与 1 巡逻异常。 | 追踪原版 spawn/patrol tick 与客户端下发/渲染，不改策略或节点。 |
| `E144-R06` | A-inventory/C-open | client-terrain-alignment-absent | 11 interior `clientTerrain=null`；registry 仅 `100/410`。 | 如要求 client-terrain parity，需抽取并对齐原版室内 client terrain。 |
| `E144-R07` | A-identity/C-loader-runtime-open | alias-shadow-indoor-and-loader-history | `122/322→222`、`420` shadow、`indoor.txt` 10 行缺 `120/520`、E131 四接线不变。 | 单列原版 loader/cache/alias/shadow 运行行为；不重写历史或过度解读 diagnostics。 |
| `E144-R08` | C-fixed-frame-screening | fixed-frame-w023-and-history-boundary | 11 张固定帧干净、确认可见缺陷 0；Zone `131` 保留 40+35 历史序列。 | 自然 traversal、原版 parity 与可见缺陷仲裁仍需后续证据。 |

## 9. 验证结果与最终产物

### 9.1 实际检查

| 检查 | 结果 |
|---|---|
| `node --check gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs` | PASS |
| `node --check gayax-web/test/rf-e144-active-interior-grounding-baseline.test.js` | PASS |
| `node --test gayax-web/test/rf-e144-active-interior-grounding-baseline.test.js` | PASS，8/8；覆盖元数据/断言账本、资源/transform、TOB/足迹/type4/桥、NPC/巡逻/W023、17 行合并、manifest、双写/回读与五类负例 |
| 第一次 `--write` | exit 0；stderr 0 B；`49,848/49,848`；`checked=6 / matched=6`；stdout `5,484 B`、SHA `8174d4c3d7ea35772ef1a2be6572542df9f229fb1ffe6d7fdb9e2784a88e6170` |
| 第二次 `--write` | exit 0；stderr 0 B；stdout 与六文件 hash 逐字节一致 |
| 无参 readback | exit 0；stderr 0 B；`mode=readback`；`checked=6 / matched=6 / mismatches=[]`；stdout `5,487 B`、SHA `39c2c2d3ef821374cd499c51189d94fe11e5766c38f328599c5545f83dc50d88` |
| 缺失 `evidence.json` | exit 1，命中 `"reason": "missing"` |
| 额外 `unexpected.txt` | exit 1，命中 `pre-write output shape violation` |
| 篡改 `acceptance-contract.json` schema 大小写 | exit 1，命中 `"reason": "byte-mismatch"` |
| `grounding-candidate-matrix.json` 替换为目录 | exit 1，命中 `pre-write output shape violation` |
| 输出目录 junction | exit 1，命中 `output-directory-is-symlink-or-junction` |
| 序列化与账本 | 六份均 stable pretty JSON、末尾单 LF、无行尾空白；acceptance/evidence/manifest 内嵌完全相同的 `49,759` 项前置断言摘要与账本；manifest 自排除自身且其 SHA-256 不出现在五份非 manifest 文件 |
| 只读边界 | 六份 JSON 与 CLI 均 `staticOnly=true`、`runtimeClaim=false`；未联网、未启动 VM/GUI/浏览器/服务/客户端、未写 Git |

### 9.2 最终文件身份

| 文件 | 字节 | 行数 | SHA-256 |
|---|---:|---:|---|
| `gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs` | 180,914 | 5,434 | `c6430884c75ee3e3be10c94574c0969cfa17b851f5bcfe4c3713d48cb66576ff` |
| `gayax-web/test/rf-e144-active-interior-grounding-baseline.test.js` | 24,187 | 725 | `1cf902fe28fed8276b5091e2a7d2f11e93d74f671fc78c6c9447bda3fe1c7042` |
| `gayax-web/output/reverse-e144-active-interior-grounding-baseline/acceptance-contract.json` | 5,634,089 | 249,820 | `09a93416df9844315032151ad0ac24d2214cbf983977c5252a0db18919d95ebb` |
| `gayax-web/output/reverse-e144-active-interior-grounding-baseline/active-interior-coverage-matrix.json` | 93,753 | 3,234 | `81c859cf4d526f69f49aed8010884badf29323eb54dc17db1010888f8936d30d` |
| `gayax-web/output/reverse-e144-active-interior-grounding-baseline/evidence.json` | 8,468,439 | 344,079 | `c9e43dba6d8f3289b718b456aef37738db921a3800feac999ad857d3fd21fee4` |
| `gayax-web/output/reverse-e144-active-interior-grounding-baseline/grounding-candidate-matrix.json` | 171,893 | 5,226 | `dd70c8dd042df6071906992f55b4ef3ae5102a300939e965b834a82282de1074` |
| `gayax-web/output/reverse-e144-active-interior-grounding-baseline/manifest.json` | 5,644,213 | 249,943 | `b6bdf58213f3fd12c6707b699a21073a813d5bc8e0480165a432aea0fc97d3be` |
| `gayax-web/output/reverse-e144-active-interior-grounding-baseline/source-transform-contract.json` | 87,801 | 3,367 | `8e77779db26c66e8cd35c9f3711cfdef80e84389e83964a1223cab1d9e467dd1` |

`acceptance-contract.json`、`evidence.json` 与 `manifest.json` 体积较大，是因为三者必须携带完全相同的 `49,759` 项前置断言逐条账本；其中 48,000 条来自 12,000 个 primitive 的位置/法线/UV/索引验证，其余覆盖资源、transform、TOB、足迹、NPC、巡逻、W023 与 17 行矩阵。本报告不属于六文件输出集合，`outputSetMember=false`。

### 9.3 复跑

```powershell
node --check gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs
node --check gayax-web/test/rf-e144-active-interior-grounding-baseline.test.js
node gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs --write
node gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs --write
node gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs
node --test gayax-web/test/rf-e144-active-interior-grounding-baseline.test.js
```

## 10. 结论

E144 已建立 11 个 Active Interior 的静态映射基线，并把既有 E142 六区与新增 11 区合并为完整 17 行矩阵。资源、alias/shadow、indoor、server/client terrain、presentation transform、两套 TOB 投影、最近顶点与高程差、AABB 足迹、越界足迹、type4/specials、NPC、巡逻与 W023 固定帧均已具备可独立复算的证据；缺失地形、语义桥、AABB 可见缺陷与原始运行语义均以 `null`、具名 blocker 或 open residual 保留，不以 0 或推断值填补。

本轮只在静态证据与合同层收口，不修改任何产品代码、资源、碰撞、渲染、地形高度、NPC/巡逻策略或历史产物。`E144-R01..R08` 全部保持 open；W023 固定帧未见确认缺陷、`2,760` 对 footprint AABB 重叠与 `10` 条越界足迹（二者单位不同，不得合并或表述为“可见缺陷”）以及任何源坐标差值都不构成运行态 1:1 证明。

以下文本可直接贴入 Issue `#111`：

> **E144 静态基线闭环完成（staticOnly=true / runtimeClaim=false）**
>
> - 80 主输入 + 2 补充输入全部钉住；14 源码快照与 14 锚点通过；六文件 exact-set、双写、无参回读与五类负例通过。
> - 9 canonical scene：`12,000` primitives / `1,048,758` vertices / `727,206` triangles / `180` 引用与运行时贴图 / `172` 使用贴图；11 active route：`12,226 / 1,075,832 / 751,446 / 184` 使用贴图。
> - `122/322→222`，`420` 为 server-only shadow；11 world 共用 `0.05/[1,1,-1]` presentation transform，仅 Zone `120` 溢出 mappedBounds。
> - `1,183` 原始 TOB → `904` known / `899` valid / `5` invalid / `279` unknown；`2,760` 足迹重叠对 + `10` 越界足迹，均 C 级筛查。
> - 桥 token 扫描为 `0`，semantic bridge projection 为 `null`；`64` 条非现代 type4 与 E88/specials 精确 join。
> - server terrain 仅 `121/122/131/221/222/321/322`；四缺失区与全部 11 clientTerrain 保持 `null`；NPC `1,289` 比较/`17` over-10；巡逻 `301` 节点/`1` outlier（`2210000:8`）。
> - W023 11 张 `1440×900` 固定帧、10 项断言、0 确认可见缺陷；Zone `131` 前置 40 条 Zone `121` 请求仅作历史序列。
> - 合并矩阵保持 E142 六行与 `3,675+883` mismatch 拆分不变；最终 `49,848/49,848`，`E144-R01..R08` 全部 open。
