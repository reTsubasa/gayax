# M3-C 客户端 Zone 地形字段与结构视图

## 结论

客户端 `Resource/Zone/*.grs` 的二进制地形条目需要两层解码：先去掉 GRS 容器层，再按固定 Park–Miller 密钥流异或资源层。当前已把以下字段接入可重建导入、API、网页派生视图和自动化测试：

| 字段 | 已确认布局 | 已确认用途或处理 |
| --- | --- | --- |
| `h` | 每块 65×65 小端 `uint16`，8,450 字节 | 主高度顶点；客户端查询为双线性 `raw - 10000` |
| `w` | 每块 65×65 小端 `uint16`，8,450 字节；可按 Zone 缺失 | 辅助高度表面；双线性查询并减 10,000 |
| `f` | 每块 65×65 小端 `uint16`，8,450 字节，按区块有存在标志 | 存在时作为辅助高度来源；缺失或查询返回 -10000 时回退 `w` |
| `t` | 每块 64×64 字节，4,096 字节 | 属性位字段网格；保留原始字节并提供已见位域查询 |
| `lay` | 每块 64 字节，仅使用每字节低四位 | 64 个 8×8 宏单元 × 4 通道，与 `detailinfo`/decal/detail 层连接已恢复 |
| `grass` | 每块 128×128 字节，16,384 字节 | 稀疏放置记录表，输出世界坐标与 `code` |

这些结论不把 `t`、`lay`、`w` 或 `f` 映射成未经验证的贴图、材质、水体或楼层。`grass.code` 已确认是当前图集 profile 的 0 起始区域索引，但不把它扩写成植物学名称。

## 解码与证据

客户端二进制为原 `gayax.bin`：

```text
SHA-256 5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a
```

| 地址 | 已观察行为 |
| --- | --- |
| `FUN_005918b0` | 对整块缓冲区从密钥表偏移 0 开始异或 |
| `FUN_005919b0` | 流式读取时以当前资源位置 `% 0x10000` 选择密钥字节 |
| `FUN_00591ba0` / `FUN_00591b30` | 生成 16,384 个 32 位 Park–Miller 值 |
| `FUN_0057b520` | 从 `/zone/%03d/%c%04d%04d.raw` 读取 `h/w/f`；缓冲区偏移为 `h +0x10`、`t +0x2112`、`w +0x32aa`、`f +0x53ac`，`f` 存在标志在 `+0x74ae` |
| `FUN_0057fd30` | 按 `((floor(u/8) + floor(v/8)*8) * 4 + channel)` 查询 256 项布尔层 |

并非所有 GRS 条目都需要第二层。`Lang/936.grs` 的文本经容器层即为明文，因此 `scripts/grs.js` 保留单层 `decodeGrsEntry` 与显式 `decodeGrsResource`。

### `t` 已确认位域

`FUN_0057b9a0` 固定读取 4,096 字节；`zone % 100 == 99` 或无文件时不加载。消费者给出以下直接证据：

- `FUN_004a46b0`、`FUN_00584a30` 按世界坐标 floor 后查询 64×64 `t` 字节。
- `FUN_004a36e0` 查询前方 `t`，`byte & 0x80` 非零时返回受阻或命中。
- `FUN_00498d80` 在 `t & 0x40` 时把对象移到 `z=-1000` 并设置隐藏/禁用状态。
- `FUN_00584b30` 将字节拆为 `(value >> 3) & 7` 与 `value & 7`；低位变化会调用 `FUN_00584d80` 或音效/界面逻辑，低位为 5 时进入 ID `0x35` 处理。

解析器因此只暴露 `raw`、`bit7`、`bit6`、`upper3`、`lower3`，不把 3 位字段命名成具体地形类型。

### `lay` 已确认结构

`FUN_0057fbd0` 将每字节低四位展开成 4 个布尔值，高四位完全忽略。每块因此有 8×8 宏单元 × 4 通道 = 256 项；`FUN_0057fd30` 用通道索引条件性加入渲染组件。当前实现保留原始字节，并只从低四位生成 4 通道派生数组与预览。

`lay` 的进一步消费者证据已闭合到 `detailinfo`、detail map 与 decal：`rowIndex = x + y*10`，宏格索引为 `(tileY>>3) + (tileX>>3)*8`，只有该通道 `detailId !== 0` 且掩码位为 1 时才启用阶段；30 个 Zone 共 3,000 个区块的细节层归档、双 UV、wrapper、材质槽与 DXT1/DXT5 解码见 [DETAIL-LANDSCAPE-LAYERS.md](DETAIL-LANDSCAPE-LAYERS.md)。`lay` 的原始字节仍是唯一权威来源，不从预览反推。

### `grass` 已确认格式

`FUN_0057bd70` 读取 128 行 × 128 字节。仅当 `byte >= 0x80` 且 `(byte & 0x3f) < 20` 时生成记录：

```text
code = byte & 0x3f
x = (chunkX - 1000) * 10000 + column * 78.125
y = (chunkY - 1000) * 10000 + row * 78.125
```

`FUN_0057bbe0` 把 `code` 传给 `FUN_00424e40` 取得图集资源并创建带位置和原始 `code`（记录 `+0x8c`）的对象，随后按 `code` 排序。`FUN_00424e40` 将请求值按当前 profile 的区域数钳制后作为 0 起始区域索引；负值取 0，达到或超过区域数时取最后一个区域。

`FUN_00424298` 从 `/TObjects/texturegrass/texture.txt` 读取图集配置，并把每个区域的六个整数写入 28 字节运行记录（profile 编号加六个整数）。配置按以下形式重复，最后以 `--END--` 结束：

```text
ge_grass.png 256 512 20
minX minY maxX maxY flag0 flag1
...
```

前四值已由消费者确认是像素边界；最后两值参与尺寸/比例计算，但完整名称和枚举含义未恢复，因此原样保存为 `flags`，不猜成植物类型。

### `grass` 真实图集资源

`Resource/TObjects/texturegrass.grs` 的 `/texture.txt` 经资源层解码后为 1,630 字节，定义 4 个 256×512 profile：

| profile key | 配置 sheet | 区域数 | PNG 字节数 | PNG SHA-256 |
| --- | --- | ---: | ---: | --- |
| `ge_grass` | `ge_grass.png` | 20 | 292,020 | `3b5b0e7cfe6bea28c73e1dd71154ecd25baf51dbb8d6133972c6e3e4e585ea9f` |
| `es_grass` | `es_grass.png` | 20 | 288,021 | `05d9869dd7895f6c3f2373f38640d141e06c65291af8fa5db497854115c2704b` |
| `el_grass` | `el_grass.png` | 19 | 304,368 | `5b2e608914eb626974f8f3709c66168759654023319d5a508cba536a5f5f2993` |
| `pk_grass` | `pk_grass.png` | 20 | 269,472 | `f5e0da3c262f34ffe0a90c2de7553c16fc5b9e2e413a70283fd09cb05b945f70` |

4 张 PNG 从 `Resource/TObjects/texturegrass_png.grs` 解码；配置 sheet 名与归档条目按不区分大小写匹配（例如配置为 `pk_grass.png`，归档条目为 `/pk_grass.PNG`）。导入时还验证 PNG 签名、IHDR 宽高与配置一致。`texture.txt` 输出 SHA-256 为 `c53bbc710be0bcd272e0aee273895213b46381e2b7811b9fb103adf1f8305f6d`。

Zone 101 使用的 code 0–19 在每个 profile 中都可解析：`el_grass` 只有 19 个区域，因此 code 19 按客户端逻辑钳制到 region 18。我们保留配置原始的 19 个区域，不伪造第 20 个，并在派生视图中明确显示 `#19 → 18`。

### `w` / `f` 辅助表面

`FUN_00581680` 对 `w` 做双线性查询并返回 `raw - 10000`；`FUN_00581480` 对 `f` 做同样查询，但区块的 `f` 存在标志为假时直接返回 -10000。`FUN_004a41f0` 先查询 `f`，结果为 -10000 时再查询 `w`。

因此运行时选择顺序是：有 `f` 区块时读取 `f`；`f` 缺失或其查询值为 -10000 时回退 `w`。`w`、`f` 在本文中只称辅助表面高度层，不依据数值范围猜测水体或楼层。

Zone 410 的 GRS 包没有任何 `w` 或 `f` 条目。导入器不会伪造 `w.raw` 或零值辅助网格；该 Zone 的 `wStats` 明确为 `null`，网页跳过 `w` 统计。

## 高度块布局

`FUN_0057fd30` 直接把 `h` 当作小端 `uint16`：

- 顶点索引按 `% 65` 与 `/ 65` 拆成 65×65。
- 局部顶点坐标乘 156.25；每块覆盖 64×64 格，即 10,000 世界单位。
- 顶点 Z 为 `raw - 10000`，与服务端 `(raw - 10000) / 20` 不是同一高度单位。

Zone 100 的 10×10 区块按 x 快轴、y 慢轴拼成 641×641 顶点。90 条横向与 90 条纵向接缝全部一致，11,619 个共享顶点零冲突。该结果同时验证了文件名坐标、行列顺序和拼接方式。

### Zone 410 与可玩世界坐标

数字客户端 Zone 包覆盖 100–104、200–204、300–304、400–410、500–503；当前 17 个可玩 Zone 中只有 `410` 位于该范围。Zone 410 的客户端包包含 100 个 `h`、100 个 `t`、100 个 `lay` 和 97 个 `grass` 区块，不含 `w`/`f`，另有尚未解码的 `g` 条目不导入。`map_png.grs`/`map_dds.grs` 的原始 `base410.png/dds` 与 `info.grs` 的 `.tob` 由独立的 [CLIENT-MAP-ASSETS.md](CLIENT-MAP-ASSETS.md) 记录。

客户端区块起点为 `(1020,1050)`，所以客户端世界原点为 `(200000,500000)`。服务端 `ZoneData` 把该 Zone 定义为 5,000×5,000 本地坐标域、640×640 格、641×641 高度顶点；客户端顶点步长 `156.25` 与服务端 `5000 / 640 = 7.8125` 的统一比例为 20：

```text
serverLocalX = (clientWorldX - 200000) / 20
serverLocalY = (clientWorldY - 500000) / 20
clientWorldX = 200000 + serverLocalX * 20
clientWorldY = 500000 + serverLocalY * 20
```

直接逐顶点比较客户端 `h.raw` 与服务端翻转行序后的 `height410.raw`，641×641 网格无需翻转或转置：

- 410,881 个采样中 404,694 个完全相等（98.4942%）。
- 405,117 个差值不超过 10；407,806 个差值不超过 100。
- 绝对差总和 738,764，平均绝对差 1.7979999，最大差 390。

客户端 640×640 `t` 只含 0 和 255，`bit7` 为 393,216 格；服务端 `tinfo & 0x80` 为 102,286 格。两者交集正好是全部 102,286 个服务端禁止格，客户端 `bit7` 额外覆盖 290,930 格。因此客户端 `bit7` 在这里是更宽的查询/视图掩码，不能直接用作静态碰撞；可玩世界继续由服务端 `tinfo` 裁决。

## 真实导入产物

### Zone 100：h / w / t / lay

输入 `Resource/Zone/100.grs`：2,123,079 字节，SHA-256 `9c52e1d15acf730ed3550afe50c289d0b48e06c84ef8902d444476395b30b33c`。

| 文件 | 内容 | 字节数 |
| --- | --- | ---: |
| `imports/gayax-client/terrain/z100/h.raw` | 641×641 小端 `uint16` 高度顶点 | 821,762 |
| `imports/gayax-client/terrain/z100/w.raw` | 641×641 小端 `uint16` 辅助表面 | 821,762 |
| `imports/gayax-client/terrain/z100/t.raw` | 640×640 原始属性字节 | 409,600 |
| `imports/gayax-client/terrain/z100/lay.raw` | 100×64 原始层字节 | 6,400 |

统计：

- `h`：410,881 个采样，原值 7,656–18,106。
- `w`：查询高度 -10,000 至 -363；非零原值 9,569–9,637，零值按公式返回 -10,000。
- `t`：仅出现 0、6、255；计数 320,213 / 83,362 / 6,025。`bit7` 与 `bit6` 均为 6,025；上三位计数为 403,575 / 0 / 0 / 0 / 0 / 0 / 0 / 6,025，下三位计数为 320,213 / 0 / 0 / 0 / 0 / 0 / 83,362 / 6,025。
- `lay`：低四位计数为 `[5999,14,49,47,48,0,0,0,67,4,1,13,147,3,5,3]`；展开后 651 个通道值为真，高四位忽略计数为 0。

### Zone 410：可玩世界对齐数据

输入 `Resource/Zone/410.grs`：7,786,989 字节，SHA-256 `0c8a80e540cc63da3aac9f2adf2b27e64fff6eca8c028aa03f14f419ad08c523`。

| 文件 | 内容 | 字节数 | SHA-256 |
| --- | --- | ---: | --- |
| `imports/gayax-client/terrain/z410/h.raw` | 641×641 小端 `uint16` 高度顶点 | 821,762 | `81475c4db54fdb8456056b329b1701ead2e565a38f24c3d59728c8116ca36733` |
| `imports/gayax-client/terrain/z410/t.raw` | 640×640 原始属性字节 | 409,600 | `6bf9fafcd10248e9215b3a734596458de2ca345aadf816d0bc066ad0fb701969` |
| `imports/gayax-client/terrain/z410/lay.raw` | 100×64 原始层字节 | 6,400 | `56a43ef88ddfcd0f56f7dd973312c0e73d62f59655c01d7b4e59aaa3be8b3fb6` |
| `imports/gayax-client/terrain/z410/grass.blocks.raw` | 97 个 grass 区块，按 y/x 排序 | 1,589,248 | `c3debd4d9c7f8698ffe68bad867e7cca55249e5110b5e6560dd9c8a6fa894b49` |
| `imports/gayax-client/terrain/z410/grass.blocks.json` | 97 个区块坐标、偏移、长度与哈希 | 17,140 | `e4544f9795c18d87d2aa51553b684d3a8a18ee63a1b252e770b8cc9c9989d607` |

Zone 410 不生成 `w.raw`。97 个 grass 块保留 10×10 的存在范围并解析出 209,129 条记录；逐 code 计数为 `[0,53337,0,15327,0,15207,7600,79455,15125,0,7776,0,0,7659,7643,0,0,0,0,0]`。这些记录可使用前面的 4 个真实 profile 查看，但仍不声明客户端实际选择了哪个 profile。

### Zone 101：grass 样例

输入 `Resource/Zone/101.grs`。100 个 `grass` 区块按 y、x 排序存储，索引记录每个区块的坐标、文件偏移与 SHA-256。

- 区块范围：x 980–989，y 1085–1094。
- 有效记录：36,323 条。
- code 0–19 均有记录；逐 code 计数为 `[16116,1216,1279,1264,147,1292,1425,1362,1567,1217,1341,148,175,1380,115,1332,1230,1236,1231,1250]`。
- 世界坐标范围：x -200,000 至 -100,078.125，y 850,000 至 949,921.875。

产物：

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-client/terrain/z101/grass.blocks.raw` | 1,638,400 | `9308c6724893d1f1dfe4510e69ef64d7d29213440a3919d1be9d5d318214122f` |
| `imports/gayax-client/terrain/z101/grass.blocks.json` | 17,571 | `f4e70963eb8814eac70fa967794a5b9d831f77ac2a078c3e51bfe55e6d0fbe92` |

### Zone 403：f 样例

输入 `Resource/Zone/403.grs`。仅导入实际存在的 43 个 `f` 区块，x 1013–1019、y 1046–1054，其包围范围为 7×9 = 63 个区块位置；不把其余 20 个缺失位置伪装成全零 `f` 区块。

- 43 块共 181,675 个顶点采样，零值 116,765 个，非零 64,910 个。
- 实际非零原值范围 1,214–9,307，对应查询高度 -8,786 至 -693；并非单一原值。

产物：

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-client/terrain/z403/f.blocks.raw` | 363,350 | `bc5e0f62f10415498b22f0a639e44f4de2ec8768cc97b68874f0ebe4b6401bec` |
| `imports/gayax-client/terrain/z403/f.blocks.json` | 7,551 | `d3f0e2096de20ff3125dacd0ee91457abed28440ddea00ba9978dec2b1596a5a` |

图集文件位于 `imports/gayax-client/grass-atlas/`：`texture.txt` 与 4 张 profile PNG。元数据保留每个 profile 的全部原始区域边界与两个 flags。

### 元数据与清单

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-client-terrain.json` | 171,146 | `a8054d0d89234fdc5da41b5098a723f7491fd8b6cf887e805aa638f45d66f086` |
| `imports/gayax-client-terrain.manifest.json` | 252,847 | `fac708401583e828494c534c7e64df9ef2002df1392b66ce670dd872d51a4358` |

元数据包含 Zone 100、410 的派生位域/层统计、只由真实字段生成的 PNG 预览，以及 `worldAlignment`、`samples.grass`、`samples.f`、`samples.grass410`。清单保留 797 个 Zone 输入（Zone 100 的 400 块；Zone 410 的 300 个地形块与 97 个 `grass` 块）和 148 个独立样例输入（100 个 `grass`、43 个 `f`、1 个图集配置、4 张 PNG）的条目、偏移、大小与解码 SHA-256。

## Web 接入

- `scripts/import-gayax-client-terrain.js` 提供可复用的 `buildClientTerrainZone`，默认重建 Zone 100、410 的全部原始块、索引、统计、清单与派生预览；`--zone` 可指定一个或多个 Zone。
- `scripts/import-gayax-client-detail.js` 重建 30 个 Zone 的 `detailinfo`、detail/decal/lg DDS、`lay` 原始归档与 11 张 DDS 解码校样；`src/client-detail-format.js` 提供严格解析、掩码解析、双 UV、材质槽和 DXT1/DXT5 解码器。E54 已通过 `src/client-detail.js`、`public/client-detail-runtime.js` 与 `public/world-renderer.js` 将 detail/decal 候选 A 接入现代底图 mosaic 的 WebGL2 地形材质。
- `src/client-terrain-format.js` 提供 `t` 位域查询、`lay` 低四位展开、`grass` 条件解析与坐标换算、图集配置解析/code 区域选择、辅助表面双线性采样和回退选择。
- `src/client-world-alignment.js` 校验客户端/服务端网格与统一尺度，逐顶点比较高度并对照 `t bit7` 与服务端 `tinfo 0x80`；只有通过校验才生成 Zone 410 对齐结果。
- `GET /api/client-terrain` 返回 `zones` 与 `samples`。
- `GET /api/worlds` 为 Zone 410 返回客户端地形对齐摘要；`GET /api/worlds/410/content` 返回完整对齐对象、坐标变换、差异统计、真实预览和 97 个 grass 块的记录摘要。
- `GET /api/client-terrain/assets/:key.png` 仅按导入元数据的白名单提供 4 张真实图集 PNG。
- `GET /api/client-map` 与 `/api/client-map/assets/base410.png` 独立提供 `base410` 底图、DDS 头和 39 个 `.tob` 解码统计；`/api/worlds` 与 `/api/reference` 同步附 `clientMap` 摘要。
- 大厅显示 Zone 100/410 的 `h/t/lay` 派生图；有 `w` 时显示范围，Zone 410 明确按无 `w` 渲染。Zone 410 卡片显示 20 倍坐标对齐、高度差异和 `t bit7` 覆盖统计，世界卡片标记“原版客户端地形已对齐”。
- 大厅同时显示 Zone 101、410 的 `grass` 与 Zone 403 `f` 的存在性/统计视图；Zone 410 显示 97/100 个存在区块和 209,129 条记录。
- `grass` 卡片可切换 4 个原版 profile，并按真实 PNG 像素区域显示每个 code 的裁剪；超出区域数时显示与客户端一致的钳制结果。
- 每张图都标注派生依据；`t` 的颜色仅表示 bit7/bit6，`lay` 的颜色仅表示四个布尔通道。页面不把它们呈现为最终客户端贴图。
- Zone 410 的可玩世界继续使用服务端 height/tinfo 权威碰撞；其余资源展示也不把客户端派生字段混入碰撞。Zone 410 的客户端地形只负责已确认的对齐、统计与后续渲染来源。

## 验证

当轮回归：38 项通过，0 失败；历史 E44 **42 文件 220/220**、技能分类轮 **48 文件 248/248**、E49 **51 文件 274/274**、E52 **339/338/1**、E53 **344/343/1** 均作历史。E54 最终全量 Node（`--test-concurrency=2`，`duration_ms=302995.0656`）为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍是既有 `zoning-points.test.js:106` VMDK 描述符 `1887 B ≠ 1909 B`。

覆盖：

- GRS 单层文本与第二层二进制资源区分。
- 区块名称解析、65×65 小端高度解码、x 快轴拼合、接缝冲突拒绝。
- `t` 原始值与 bit7/bit6/上三位/下三位查询、越界和长度拒绝。
- `lay` 仅展开低四位且高四位不影响结果。
- `grass` 合法字节条件、78.125 坐标换算、重复区块拒绝和 Zone 101 真实统计。
- grass 图集配置、六整数区域、code 钳制、4 张真实 PNG 签名/尺寸/哈希及白名单资源端点。
- `w/f` 双线性插值、统一减 10,000、`f` 缺失和查询 -10000 时回退 `w`。
- Zone 100 与两个样例产物长度、索引、SHA 对应关系和派生 PNG 完整性。
- 缺失 `w` 的拼合行为、Zone 410 的 20 倍坐标双向换算、641×641 失败拒绝、410,881 点高度差异及 409,600 格 `t`/`tinfo` 对照。
- Zone 410 的 97 个 grass 块、209,129 条记录、无 `w.raw` 约束及 `/api/worlds`、`/api/worlds/:id/content` 对齐接入。
- `/api/client-terrain` 返回新增统计、样例与预览。
- `base410.png/dds` 头部与哈希、39 个 `.tob` 两层解码、type 0–7 字段、type 10/100 原始字节保留、`/api/client-map` 与白名单资源端点。
- `client-detail-format.js` 严格 `detailinfo`/`lay` 解析、双 UV、wrapper、紧凑材质槽、DXT1/DXT5 全模式解码及真实 30 Zone detail/decal 归档闭包。
- `client-detail-runtime.test.js` 覆盖世界底图 mosaic 到来源区 detail 图层的映射、整数纹理数据打包与真实 DDS 压缩纹理数组。
- E54 建筑/地表 Chromium **13/13** 验证三村分别上传并渲染 49/77/83 张 detail 与 20/20/20 张 decal，`failedAssetCount=0`；植被/散布 Chromium **19/19** 同时验证真实地表、建筑、植被与散布物，出生点零可见门模型。

## 尚未完成

- `g` 条目的固定长度和客户调用尚未定位到可靠加载入口，不导入或推测用途。
- `grass.code` 对应图集区域的植物通俗名称、profile 选择规则、两个 flags 的完整含义、`t` 三位字段和 `w/f` 的水体或楼层用途尚未恢复。
- Zone 410 已完成客户端地形与服务端 `ZoneData` 坐标对齐；其余可玩 Zone 与数字 Zone 包尚未逐区建立直接网格对应。客户端 `h` 尚未替换浏览器 Canvas 的最终贴图/模型渲染，服务端 `tinfo` 仍是碰撞权威。
- `base410.png` 仍作为原始底图展示，像素 UV/翻转/grid 映射未验证，`.tob` 尚未叠点或接入物件碰撞。30 个 Zone 的 detailinfo/detail/decal/lg/lay 原始数据已归档，双 UV、材质槽与 DXT1/DXT5 解码通过测试；候选 A 已进入可玩世界底图 mosaic 的 WebGL2 片元着色器并通过浏览器视觉/诊断验收。固定管线精确 `ColorOp/AlphaOp`、decal RGB 参与方式与 `lg` 用途仍未确认，`g/lay/t` 到最终原版物件的完整映射也未闭合。`TObjects` 资源已全量归档，三村 25 个临时陈设已真实绘入 WebGL 并通过 `village-props` 11/11；但 `.tob` 的 `type/id → TObjects/Object` 映射、`ObjectSpawn` join 与原版场景布局仍未闭合，陈设也不参与碰撞或移动阻挡。
- 其余数字 Zone 包的区块完整性、大小写前缀和重复坐标尚未批量导入。
