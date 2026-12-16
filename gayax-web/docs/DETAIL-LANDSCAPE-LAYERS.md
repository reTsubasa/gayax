# 原客户端地表 Detail 与 Decal 层

> **E60 / R-052 现行更新（2026-12-17）**：`lg` 不再只是归档：原版 `FUN_0057f820` 仅在 detail quality `== 5` 时加载 `map_lg_%03d.dds`，`FUN_0057fd30` 在该条件下让 slot 0 使用 `lg`、跳过 slot 2 base detail 并保留四组 detail/decal。Web 已把 `19` 张 `lg`（`100–104 / 200–204 / 300–304 / 500–503`）接入 `client-detail-runtime` 与地面片元着色器 `uLightingTextures / uLightingLayerIndices`，按 `sourceUv` 采样并在 `410/499` 无资源时安全回退；Zone 199 实测 baseMap `5/5`、detail `49/49`、decal `20/20`、`lg 5/5`、failed `0`。后文 E53/E54 中“`lg` 用途未定 / 未进入着色器”均按 E60 前历史阅读；固定管线精确 `ColorOp/AlphaOp`、gamma 与 decal RGB 仍未闭合。详见 [R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。

## 结论

E53 把原版客户端的 `detailinfo_dds.grs`、`detailmap_dds.grs`、`map_dds.grs` 中 decal/lg 条目，以及 30 个数字 Zone 包中的 `lay*.raw` 做成了可重建归档，并实现了严格的解析器与 DXT1/DXT5 解码器。E54 已把该归档通过 `src/client-detail.js`、`public/client-detail-runtime.js` 与 `public/world-renderer.js` 真正接入 WebGL2 地表渲染。

| 项目 | 已确认结果 | 证据等级 |
| --- | --- | --- |
| `detailinfo_dds.grs` | 30 个 Zone、3,000 行、每行 5 个三位十进制 ID | A-二进制确认 |
| `detailmap_dds.grs` | 268 张 512×512 DXT1 detail，引用 137 张，未引用 131 张 | A-确认 |
| `map_dds.grs` decal | 76 张 1024×1024 DXT5，覆盖 19 个 Zone × 4 通道 | A-确认 |
| `map_dds.grs` lg | 19 张 1024×1024 DXT1，已原样归档；E60 已确认按原版 quality `== 5` 的 slot 0 语义进入地面着色器 | A-格式/原函数/E60 运行态 |
| Zone `lay` | 30 × 100 个 64 字节区块；仅低四位作为四通道 8×8 宏格掩码 | A-二进制确认 |
| 双 UV | base/decal 与 base detail/layer detail 使用两套已恢复的 UV 公式 | A-确认 |
| 材质槽 | base map `0`、base detail `2`，启用层按顺序紧凑占 `6/7…12/13` | A-确认 |
| 最终固定管线混合公式 | 候选 A 已进入 WebGL2 运行时并通过浏览器近场验收；精确 `ColorOp/AlphaOp` 仍待逐项核验 | B-推断候选 / 已接入运行时 |

当前可玩 Zone 的现代底图 mosaic 会按来源旧区装配 `detailinfo`、detail/decal DDS 与 `lay` 掩码。E54 运行时在真实底图上执行 base detail 乘法与 4 个启用层的 decal-alpha 候选混合；E60 已按原版 quality `== 5` 语义将 `lg` 接入 slot 0 并在启用时跳过 base detail，但固定管线精确混合、gamma 与 decal RGB 仍未确认，不能称为逐像素原版复刻。

## 1. 输入包与归档

固定原客户端二进制 `gayax.bin` 的 SHA-256：

```text
5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a
```

| 包（客户端 `Resource/Zone/`） | 字节 | SHA-256 | 条目 | 本轮处理 |
| --- | ---: | --- | ---: | --- |
| `detailinfo_dds.grs` | 64,166 | `b17c76d7f6300da0ea7617288846c80ac60f9480277b2a5d23575297642f6647` | 30 | 解码并严格解析 `/100.txt`…`/503.txt` |
| `detailmap_dds.grs` | 46,884,014 | `204aecf0711c1d7bea53b2750fe5f9032a7f497f5ae8de6e3970dd7201b72e2d` | 268 | 解码并校验 512×512 DXT1 / 10 mips |
| `map_dds.grs` | 140,533,142 | `852c93b1e38d7e2b42b0c32881ada33a699b176f41a0627fad6fee554271f4c2` | 125 | 提取 76 decal + 19 lg；另用 `/base101.dds` 生成原始解码校样 |
| `100.grs`…`503.grs`（30 个数字 Zone） | — | 逐包写入清单 | 每区 100 个 `lay*.raw` | 解码为 `imports/gayax-client/detail/layers/z{zone}.raw` |

归档结构：

```text
imports/gayax-client-detail.json              # 元数据、统计、Zone 100 个区块的展开结果
imports/gayax-client-detail.manifest.json     # 3,393 条输入，33 个源包，偏移与 SHA-256
imports/gayax-client/detail/info/z{zone}.txt  # 30 份 detailinfo，原样 2,100 字节
imports/gayax-client/detail/detailmap/{id}.dds
imports/gayax-client/detail/decal/decal{zone}_{1..4}.dds
imports/gayax-client/detail/lg/lg{zone}.dds
imports/gayax-client/detail/layers/z{zone}.raw
imports/gayax-client/detail/previews/         # 11 张原始 DDS 解码校样 PNG
```

核心产物：

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-client-detail.json` | 7,384,856 | `e9e83a6f29a74ee033c36a0ea583cc3db8039a9d1fb82ba8d7cdf51bb3245803` |
| `imports/gayax-client-detail.manifest.json` | 1,230,682 | `bc1e791d3c95a033347730c2cc240fe5effeb950da843bf748c6b71dd8cd6687` |

## 2. `detailinfo` 格式

`detailinfo` 文件固定为 2,100 字节：10×10 个区块行，每行 21 字节，严格匹配：

```text
NNN NNN NNN NNN NNN\r\n
```

五个字段按顺序是：

```text
baseDetailId layerDetailIds[0] layerDetailIds[1] layerDetailIds[2] layerDetailIds[3]
```

行与区块坐标的关系为：

```text
rowIndex = localChunkX + localChunkY * 10
```

即 `x` 为快轴、`y` 为慢轴。解析器拒绝错误总长度、`LF` 行尾、非三位十进制数和缺行/多行；不会把非法行静默补零。

归档统计：

- 30 个 Zone、3,000 行、15,000 个字段。
- base detail 在 3,000 行全部非零，仅使用 ID `157`、`160`、`163`。
- 四层 `layerDetailIds` 非零字段数分别为 `1,724`、`1,626`、`1,162`、`688`。
- 被引用的 detail ID 共 137 个，全部存在于 268 张 detail 纹理中；其余 131 张未被 `detailinfo` 引用，仍完整归档以保持原始包闭包。

## 3. `lay` 宏格掩码与层启用

每个 Zone 有 100 个 `layXXXXYYYY.raw` 区块，每块 64 字节。每个区块覆盖 64×64 个 tile，并被划成 8×8 个“8×8 tile 宏格”：

```text
macroIndex = (localTileY >> 3) + (localTileX >> 3) * 8
rawByte    = raw[macroIndex]
nibble     = rawByte & 0x0f
```

高四位完全忽略；低四位分别对应通道 0..3，也就是客户端通道 1..4：

```text
maskActive(channel) = ((layerMasks[channel] >> macroIndex) & 1) !== 0
active(channel)     = layerDetailIds[channel] !== 0 && maskActive(channel)
```

两个条件必须同时成立。材质槽只对真正 `active` 的通道分配，并在通道 1..4 顺序上紧凑排列。导入元数据同时保存：

- `layerMasks`：4 个 16 位十六进制字符串，表示 64-bit 宏格掩码；
- `activeMacroCells`：仅按掩码统计的宏格数；
- `enabledMacroCells`：再叠加 detail ID 非零条件后的有效宏格数。

全图统计（通道 1..4）：

| 指标 | 通道 1 | 通道 2 | 通道 3 | 通道 4 |
| --- | ---: | ---: | ---: | ---: |
| 原始掩码置位宏格 | 52,417 | 48,463 | 32,969 | 13,571 |
| ID + 掩码均成立的启用宏格 | 52,264 | 48,096 | 32,153 | 12,691 |

- 有任意掩码位的区块：1,700。
- 实际启用至少一层的区块：1,663。
- 有掩码但缺 decal 的区块：0。
- `400`–`410` 的 `lay` 掩码全为 0，因此均没有启用 detail/decal 层。
- 76 张 decal 覆盖 `100–104`、`200–204`、`300–304`、`500–503` 共 19 个 Zone × 4 通道；所有启用层的引用均闭合。

decal 与 detail 的配对为：

```text
channel 1..4  ->  decal{zone}_{1..4}.dds
detailId > 0  ->  {detailId}.dds
```

## 4. DDS 纹理格式与解码边界

| 类别 | 尺寸 | 格式 | mip 数 | 字节数 | 用途/边界 |
| --- | --- | --- | ---: | ---: | --- |
| detail | 512×512 | DXT1 | 10 | 174,904 | `detailmap_dds.grs`；DXT1 三色块 index 3 解码为透明 |
| decal | 1024×1024 | DXT5 | 11 | 1,398,256 | RGB 与独立 8-bit alpha 调色板 |
| base/lg | 1024×1024 | DXT1 | 11 | 699,192 | base 属于底图；`lg*.dds` 语义未定，仅归档 |

解码器严格校验 `DDS ` 魔数、头部尺寸、像素格式 FourCC、尺寸、mip 数及整条 mip 链的总字节数，并完整实现：

- DXT1 四色模式与三色模式；三色模式 index 3 输出 `RGBA=(0,0,0,0)`，不能用固定 `alpha=255` 覆盖；
- DXT5 的 8 点与 6 点两种 alpha 调色板；
- DXT5 每像素 3-bit、跨字节非对齐的 alpha 索引；
- DXT5 颜色块始终使用四色插值。

代表性 detail 的 DXT1 三色块数：`157=5`、`318=0`、`401=1`、`500=3`。DXT5 decal 101 的 `alpha=0 / alpha=255` 像素数：

| 通道 | `alpha=0` | `alpha=255` | 说明 |
| --- | ---: | ---: | --- |
| 1 | 493,393 | 151,502 | 大量全透明与不透明区域，另有部分透明 |
| 2 | 654,033 | 11,931 | 稀疏覆盖 |
| 3 | 794,273 | 439 | 更稀疏 |
| 4 | 946,188 | 363 | 最稀疏 |

这证明旧式“忽略 DXT5 alpha / 强制 alpha=255”的预览会丢失主要遮罩信息。本轮 11 张 PNG 校样均由原始 DDS 直接解码，仅用于验证纹理与 alpha：4 张 detail、`base101`、`decal101_1..4` alpha，以及 `decal101_1` 的 RGB/RGBA。

`lg*.dds` 已完整归档，但没有生成合成层；其精确光照角色仍未确认。

## 5. 地形 UV 与高度契约

客户端地形与 detail 层共享的几何常量：

```text
worldTileSize = 156.25
chunkTiles    = 64
zoneTiles     = 10 chunks × 64 = 640
height        = rawUint16 - 10000
```

两套 UV：

```text
zoneTileX = localChunkX * 64 + localTileX
zoneTileY = localChunkY * 64 + localTileY

uv0 = [zoneTileX / 640, zoneTileY / 640]  // base map、decal
uv1 = [localTileX * 8 / 64, localTileY * 8 / 64]
    = [localTileX / 8, localTileY / 8]    // base detail、layer detail
```

这里的 `uv0` 是把单个重建 Zone 的局部 tile `0..640` 归一为 `0..1` 的运行时契约；二进制证据只确认 tile 格号包含 `1/640` 缩放，不能据此推断多个 Zone 的世界图集拼接方式。

## 6. 材质槽与纹理 wrapper

纹理 wrapper 字段已由二进制证据确认：

| 槽类型 | `uvSet` | `clampMode` | `filterMode` |
| --- | ---: | ---: | ---: |
| base map | 0 | 0 | 1 |
| decal | 0 | 0 | 1 |
| base detail | 1 | 3 | 5 |
| layer detail | 1 | 3 | 5 |

`+0x16 = 0xffb5` 是 PS2 遗留字段，不是混合操作码，不能据此猜固定管线状态。

材质槽顺序：

| 阶段 | 槽位 |
| --- | ---: |
| base map | 0 |
| base detail | 2 |
| 第 1 个启用层 | decal 6 / detail 7 |
| 第 2 个启用层 | decal 8 / detail 9 |
| 第 3 个启用层 | decal 10 / detail 11 |
| 第 4 个启用层 | decal 12 / detail 13 |

未启用通道不占槽；`FUN_0056e420` 已确认写出槽位为 `stageIndex + 6`。

### 候选混合公式（B-推断，当前 WebGL 运行时采用候选 A）

```glsl
// 证据等级：B-inferred-runtime-candidate
vec3 color = texture(baseMapTex, uv0).rgb * texture(baseDetailTex, uv1).rgb;

// 对每个 active 层按通道 1..4 顺序执行；下面为元数据候选 A。
float mask = texture(decalTex, uv0).a;
vec3 micro = texture(microDetailTex, uv1).rgb;
color = mix(color, color * micro, mask);

// 元数据同时保留候选 B：让 decal RGB 参与调色，但未经视觉验证，不应直接当作原版结果。
// color = mix(
//   color,
//   color * micro * texture(decalTex, uv0).rgb,
//   texture(decalTex, uv0).a
// );
```

已确认的是槽位、wrapper、decal/detail 配对、启用条件和层顺序；固定管线精确的 `ColorOp` / `AlphaOp`、RGB 与 alpha 的写入状态、重复与 clamp 枚举以及 `lg` 的参与方式尚未逐项确认。当前 `world-renderer.js` 的片元着色器采用候选 A：`baseMap.rgb × baseDetail.rgb`，随后按通道 1..4 对每个满足 `detailId > 0 && mask === 1` 的层执行 `mix(current, current × microDetail.rgb, decal.a)`；decal RGB 暂不参与调色，`lg` 图层也未进入着色器。浏览器截图与回归证明该候选能稳定显示真实地表细节，但不等同于原版固定管线逐像素一致。

## 7. 解析器、归档 API 与 WebGL 运行时接入

`src/client-detail-format.js` 提供：

- `parseClientDetailInfo` / `getClientDetailRow` / `describeClientDetailRow`；
- `decodeClientDetailLayerMasks` / `parseClientDetailLayerMask` / `clientDetailMacroIndex` / `isClientDetailLayerMaskSet`；
- `resolveClientDetailTile`：给定 Zone、区块行、四个 64-bit 掩码和局部 tile，返回启用层、紧凑槽位与纹理路径；
- `computeClientDetailUv` / `computeClientDetailUvFromZoneTiles`；
- `inspectClientDds` / `decodeDxt1Level` / `decodeDxt5Level` / `decodeClientDdsLevel` / `decodeClientDds`；
- `CLIENT_DETAIL_WRAPPER_PRESETS`、`CLIENT_DETAIL_MATERIAL_SLOTS`、`CLIENT_DETAIL_CANDIDATE_COMPOSITE`。

E54 运行时接线如下：

- `src/client-detail.js` 把世界底图 mosaic 的每个来源旧区映射为 `world.clientDetail.layers[]`，并汇总 `detailTextureIds` / `decalKeys`；可玩世界的现代底图由 5 个左右来源区段组成，运行时最多消费 12 个来源层。
- `GET /api/client-detail` 返回归档摘要；`GET /api/client-detail/assets/detail/:id.dds` 与 `/api/client-detail/assets/decal/:zone_channel.dds` 按白名单提供原始 DDS。
- `public/client-detail-runtime.js` 把 10×10 的 `detailinfo`、80×80 宏格掩码与 4 通道纹理索引打包为整数纹理数组，并按 S3TC 压缩纹理数组上传 DXT1 detail 与 DXT5 decal；同尺寸、mip 链与 FourCC 逐层校验，失败时显式进入 `detail-only` 或 `fallback` 并记录错误码。
- `public/world-renderer.js` 在预载阶段并行获取当前世界所需的 detail/decal，上传 `RGBA16UI`、`R16UI`、`RGBA8UI` 数据纹理与压缩纹理数组；片元着色器按世界坐标命中 `uBaseMapRects`，以 `uv0` 采样底图/decal、以 `uv1` 采样 detail，再执行候选 A。
- 运行时诊断写入 `canvas.dataset.characterAssets.clientDetail` 与渲染状态：`status`、`layerCount`、`detailAssetCount`、`decalAssetCount`、上传层数、`dataTextureReady`、`detailTextureReady`、`decalTextureReady`、`renderReady`、`errors`。缺少 `WEBGL_compressed_texture_s3tc` 时记录 `CLIENT_DETAIL_S3TC_UNSUPPORTED`，不会假装已加载纹理。
- 当前是“完整纹理已归档、候选混合已运行”，不是“原版固定管线已完全还原”：候选 A 忽略 decal RGB；`lg*.dds` 仍未参与场景；跨来源旧区的 `uv0` 采用各自矩形内归一化，是 Web 世界 mosaic 适配契约；光照、gamma 与采样设置亦为 Web 近似。

元数据 JSON 的 `format` 字段固定记录相同契约，包含 UV、掩码公式、槽位、wrapper 和候选混合公式；每个 Zone 的 100 个区块都保留原始层掩码、展开统计、detail/decal 文件路径。运行时可直接使用 `resolveClientDetailTile` 的结果，不需要重新解析 GRS。

导入命令：

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
npm run import:client-detail
```

可通过 `--client <目录>` 或 `GAYAX_CLIENT_DIR` 指定客户端根目录。归档目录位于 `.gitignore` 已忽略的 `imports/`，元数据与清单可重复构建。

## 8. 二进制证据与未确认项

已确认的关键函数：

| 地址 | 观察 |
| --- | --- |
| `FUN_00586570` | `detailinfo` 为 100 行 × 5 字段 |
| `FUN_0057fbd0` | `lay` 每块 64 字节，仅展开低四位 |
| `FUN_0057fd30` | 行号 `x + y*10`，宏格位 `(tileY>>3) + (tileX>>3)*8 + channel` 对应关系 |
| `FUN_0057f290` / `FUN_0057ee20` | 顶点步长 156.25、高度减 10,000、双 UV 缩放 |
| `FUN_0057ec70` / `FUN_0057ed50` | 层 detail 与对应 decal 均需 detail ID 非零；`decal{zone}_{channel}` 配对 |
| `FUN_0056e420` | 启用层阶段写入 `stageIndex + 6` |

完整调用链地址保存在 `imports/gayax-client-detail.json` 的 `evidence.functions`。仍列为未知或候选的内容：

- 固定管线的精确 `ColorOp` / `AlphaOp` 组合与最终 alpha 写入策略；
- `lg*.dds` 的精确光照/场景用途；
- `uv0` 在跨 Zone 拼接或多个区段共存时的世界级坐标组织；
- 最终 WebGL 材质的光照、gamma 与采样设置。

## 9. 验证

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node --test --test-reporter=spec test/client-detail.test.js
```

测试覆盖：

- `detailinfo` 严格长度、行尾、字段与 x 快轴 / y 慢轴；
- `lay` 低四位、高四位忽略、宏格公式、64-bit 掩码边界；
- detail ID 与掩码双重启用条件、紧凑槽位和 wrapper/UV 常量；
- DXT1 四色、三色 index 3 透明，DXT5 两种 alpha 模式、3-bit 跨字节索引和恒四色分支；
- 真实 30 Zone / 3,000 行 / 268 detail / 137 引用 / 76 decal / 19 lg / 3,000 lay 统计；
- 逐区块掩码回算、ID 与文件闭包、decal 覆盖、manifest 全输入哈希和 11 张预览 PNG 哈希。

运行与浏览器验证（E60 地表增量；E59 环境/地表与 E54 快照按历史基线阅读）：

```powershell
node --test --test-reporter=spec test/client-detail.test.js test/client-detail-runtime.test.js
node scripts/environment-render-smoke.mjs
node scripts/vegetation-render-smoke.mjs
```

- `test/client-detail.test.js` **11/11**、`test/client-detail-runtime.test.js` **2/2**；E54 曾以移动、脸部、删除、舞台文件组合 **32/32**，仅作历史。
- E60 地表/渲染 4 文件 `client-detail-runtime + client-detail + content-api + world-renderer` **45/45**，本章 14 文件定向重跑 **127/127**；Zone 199 baseMap `5/5`、detail `49/49`、decal `20/20`、`lg 5/5` 与性能 **11/11** 见 R052。
- E59 环境/地表 Chromium **13/13**（SwiftShader）：199/299/399 近场实绘 `5/5/2`，三村 detail/decal 上传与 `frustumTested / real / culledByFrustum / total` 视锥守恒通过，出生点可见临时门 `0`。
- E59 植被/散布 Chromium **19/19**（SwiftShader）：199/299/399/499 近场实绘 `5/7/5/0`、`drawElements` 中位 `88/370/155/23`；旋转分支已全部解码，零失败模型时 `skipReasons['expected-model-failure'] ?? 0` 安全取零，仅 `object-ge-smoke` 保留失败诊断。
- E59 报告：`environment-render-report.json` 1,573,367 B / `0014917d9152c97933287b4b35bdcbb2dcb0ea3e35a6023a37fb4287c5df8ee5`；`vegetation-render-report.json` 1,861,549 B / `4b5467dff8179481962362df95200c1b9f0728024dd23988d33852c8945dfc71`。E54 的 `55/13/10`、`29/11/13/2`、`211/163/163/1`、19 个失败散布模型及旧报告哈希仅作历史。
