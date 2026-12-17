# 原客户端底图与 `.tob` 物件放置记录

## 结论

本轮把客户端地图资源从“只验证包可解码”推进为可重建导入、API 与大厅展示：

| 资源 | 结果 | 证据等级 |
| --- | --- | --- |
| `Resource/Zone/map_png.grs` | 30 个 `/base{id}.png`；唯一可玩交集 Zone 410 已导入 1024×1024 RGB PNG 并展示 | A-确认 |
| `Resource/Zone/map_dds.grs` | 125 个条目：30 base、76 decal、19 lg；Zone 410 仅含 `/base410.dds`，已导入 DXT1 1024×1024 / 11 mipmap | A-确认 |
| `Resource/Zone/info.grs` | 39 个 `.tob` 经两层 GRS 解码得到 462,560 字节、14,455 条 32 字节记录；10/17 可玩 Zone 有 `.tob` | A-确认 |
| `.tob` 32 字节布局 | type 0、1、2、3、4、6、7 已恢复 `type/id/flags` 与六个 f32 字段；type 10、100 仅保留头字段与原始字节 | A-确认 / 未定语义分区 |
| `.tob` 像素投影 | 未验证；Web 不把 `clientWorldX/Y` 叠到 1024×1024 底图上 | 明确缺口 |
| decal / lg 归档与合成 | `map_dds.grs` 的 76 decal、19 lg 已原样归档并完成 DXT1/DXT5 解码；Zone 410 没有 decal/lg 条目；现代底图 mosaic 已在 E54 接入 detail/decal 候选 A 混合，`lg` 仍未参与 | A-归档 / B-候选公式已运行 |

本项目没有把原始底图宣称为最终完整地图，也没有更改 Zone 410 服务端 `tinfo` 碰撞权威。当前 3D 世界的地表由真实底图 mosaic、source-zone `detailinfo`、detail/decal DDS 与 `lay` 宏格共同驱动；碰撞仍由服务端 `height + tinfo` 裁决。

## 1. 输入包与产物

固定客户端二进制 `gayax.bin`：

```text
SHA-256 5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a
```

| 包（客户端 `Resource/Zone/`） | 字节 | SHA-256 | 条目数 |
| --- | ---: | --- | ---: |
| `info.grs` | 464,083 | `aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23` | 39 |
| `map_png.grs` | 51,799,414 | `c6ccd66b9a96e60d8b887404c92a1d95812c6297628d4b02df1b325a7efbfbc1` | 30 |
| `map_dds.grs` | 140,533,142 | `852c93b1e38d7e2b42b0c32881ada33a699b176f41a0627fad6fee554271f4c2` | 125 |

导入器 `scripts/import-gayax-client-map.js` 直接读取上述 GRS，对目标条目执行容器层与资源层两次密钥流还原，输出：

```text
imports/gayax-client/map/base410.png
imports/gayax-client/map/base410.dds
imports/gayax-client/map/tob/z{100..503}.tob      （39 个）
imports/gayax-client-map.json
imports/gayax-client-map.manifest.json
```

| 产物 | 字节 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-client-map.json` | 63,160 | `08f41f5718e4088ed7b7850ad8363eb00d15ab05fc3dbf3fffa441d71f38b789` |
| `imports/gayax-client-map.manifest.json` | 14,423 | `66921ba25cbb3d338a312b615491e2cf5151d1f824e0658d144e16e15ec31224` |
| `imports/gayax-client/map/base410.png` | 1,239,069 | `1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff` |
| `imports/gayax-client/map/base410.dds` | 699,192 | `98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88` |
| `imports/gayax-client/map/tob/z410.tob` | 960 | `50f97d69a3e347597395c8764f7d16520d80f9dde12de724d346101f6f33d697` |

`scripts/import-gayax-client.js` 已同步修正：`Zone/info.grs` 与 `Zone/detail.grs` 现在显式启用 `resourceDecode: true`，因此旧目录 `imports/gayax-client/zone/info/*.tob` 与 `zone/detail/*` 也不再停留在容器层中间态。`zone/info/z410.tob` 与 `map/tob/z410.tob` 的 SHA-256 相同。

## 2. `.tob` 记录格式

### 2.1 加载器证据

在 `gayax.bin` 中：

- 加载函数入口：`0x56f980`；
- 普通文件在 `0x570048–0x570102` 循环读取 32 字节记录；
- `type == 0x0a` 跳过普通对象构建；type 0–7 进入 `0x582ed0` 变换与 `0x56ee20` 包围盒逻辑；
- 字符串引用：`/zone/info/z%03d.tob`（`0x806af8`）、`Data/zone/tob/z%03d.tob`（`0x806ae0`）、`#ENV`（`0x806b10`）。
- 若前四字节为 `#ENV`，加载器读取后续 0x140（320）字节环境矩阵；当前 39 个真实 `.tob` 中 `#ENV` 数量为 0，全部走 32 字节记录路径。

### 2.2 已知与未知类型

type 0、1、2、3、4、6、7 的布局：

| 偏移 | 类型 | 字段 |
| ---: | --- | --- |
| `0x00` | `u32` | `type` |
| `0x04` | `u16` | `id` |
| `0x06` | `u16` | `flags`；低位字节与 bit15 参与旋转分支 |
| `0x08` | `f32` | `clientWorldX` |
| `0x0c` | `f32` | `clientWorldY` |
| `0x10` | `f32` | `elevation` |
| `0x14` | `f32` | `transformA` |
| `0x18` | `f32` | `transformB` |
| `0x1c` | `f32` | `boundExtent`（包围盒逻辑读取） |

后三个 f32 只在代码中确认参与变换/包围盒，完整玩法语义仍保持中性字段名。type 10、100 不套用上述布局，只暴露 `index`、`offset`、`type`、`id`、`flags`、`flagsLowByte`、`flagsHighBitSet` 与完整 `rawHex`。

### 2.3 全局统计

39 个 `.tob` 共 14,455 条记录：

| type | 记录数 | 布局状态 |
| ---: | ---: | --- |
| 0 | 1,972 | 已恢复 |
| 1 | 193 | 已恢复 |
| 2 | 830 | 已恢复 |
| 3 | 5,864 | 已恢复 |
| 4 | 1,147 | 已恢复 |
| 6 | 10 | 已恢复 |
| 7 | 3,488 | 已恢复 |
| 10 | 636 | 语义未定，原始字节保留 |
| 100 | 315 | 语义未定，原始字节保留 |

可玩 Zone 覆盖 10/17：`120, 121, 131, 220, 221, 222, 320, 321, 410, 520`，共 1,213 条记录；缺失 7 个：`122, 199, 299, 322, 399, 499, 599`。

### 2.4 Zone 410 样本

`/z410.tob` 为 960 字节、30 条记录，type 分布为 `0×9、3×6、4×7、100×8`。已知布局记录 22 条，type 100 共 8 条仅保留原始字节。

第一条记录：

```text
type=4, id=84, flags=0
clientWorldX=235004, clientWorldY=535002, elevation=0.0009765629656612873
transformA=0, transformB=1, boundExtent=1734.68017578125
raw=0400000054000000007f6548a09d02490400803a000000000000803fc4d5d844
```

原始值被完整保存在元数据与 `/api/client-map`。加载器中的客户端世界坐标与 Zone 410 既有 20 倍地形映射关系相吻合，但 `.tob` 到 1024×1024 图像 UV 的原点、轴向、翻转和 grid 偏移尚未做像素级互证，因此本轮不生成投影点，也不宣称坐标叠加正确。

## 3. 底图与 DDS 层级

### 3.1 `base410.png`

- 条目 `/base410.png`，1,239,069 字节；
- 标准 PNG，1024×1024，8-bit RGB（color type 2），无交错；
- SHA-256 `1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff`；
- 大厅直接以 `<img>` 展示该原始 PNG，标注“原始底图，未叠点、未合成 decal/lg”。

### 3.2 `base410.dds`

- 条目 `/base410.dds`，699,192 字节；
- DDS 头 124 字节、像素格式块 32 字节，1024×1024，FourCC `DXT1`，11 级 mipmap；
- SHA-256 `98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88`。

`map_dds.grs` 的 76 个 decal 与 19 个 lg 只覆盖 `100–104, 200–204, 300–304, 500–503`，不包含 400 系列；因此 Zone 410 没有 decal/lg 层。它们已由 `scripts/import-gayax-client-detail.js` 归档至 `imports/gayax-client/detail/decal/` 与 `lg/`，并与 30 区 `detailinfo`/detailmap/`lay` 一起验证；字段与双 UV、材质槽契约见 [DETAIL-LANDSCAPE-LAYERS.md](DETAIL-LANDSCAPE-LAYERS.md)。

## 4. Web 接入

- `src/client-map-format.js`：PNG/DDS 头部解析、`.tob` 记录与 `#ENV` 解析、类型统计。
- `src/client-map.js`：加载地图元数据，输出公开摘要与白名单资源读取。
- `GET /api/client-map`：返回包来源、格式证据、39 个 `.tob` 覆盖、Zone 410 PNG/DDS 元数据与 30 条记录。
- `GET /api/client-map/assets/base410.png` / `.dds`：只按导入元数据白名单读取。
- `GET /api/client-detail`：返回 30 Zone 的 `detailinfo`、detail/decal/lg 归档统计、双 UV、材质槽与候选混合契约。
- `GET /api/client-detail/assets/detail/:id.dds` / `decal/:zone_channel.dds`：按白名单提供已归档 DXT1/DXT5 原始 DDS。
- `GET /api/worlds`、`GET /api/worlds/:id/content`：附加 `clientMap` 摘要；有 `.tob` 但无底图的 Zone 标为 `tob-only`。
- `GET /api/reference`：地图摘要新增 `withClientBaseMap`、`withClientTob`、`clientTobRecords`。
- 大厅新增“原版地图底图与物件记录”区：展示原始 Zone 410 底图、PNG/DDS/`.tob` 统计、`Zone 410` 30 条记录表及可玩 Zone 的 `.tob` 覆盖表。
- 世界卡片与系统资料库“地图”标签显示底图/`.tob` 状态；页面明确写出像素映射未验证。
- `src/client-detail-format.js` 提供 detailinfo/lay 解析、双 UV、材质槽和 DXT1/DXT5 解码器；E54 已由 `src/client-detail.js`、`public/client-detail-runtime.js` 接入 `world-renderer.js`。每个世界把底图 mosaic 的来源旧区映射成最多 12 个 detail 图层，上传压缩纹理数组与整数数据纹理，并在片元着色器执行候选 A：base detail 乘法 + 按 `lay` 掩码逐通道混合 decal alpha。decal RGB、原版精确 `ColorOp/AlphaOp` 与 `lg` 光照用途仍未确认。

## 5. 复现与验证

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node scripts/import-gayax-client-map.js
node --test --test-reporter=spec test/client-map.test.js
node --test --test-reporter=spec test/client-detail.test.js
node --test --test-reporter=spec test/client-detail-runtime.test.js
node --test --test-reporter=spec
```

- 定向测试：3 项通过。
- 地表细节归档与运行时定向测试：`client-detail` **11/11**、`client-detail-runtime` **2/2**。
- E54 浏览器验证：建筑/地表 Chromium **13/13**，三村 `clientDetail` 分别上传 `49/77/83` 张 detail 与 `20/20/20` 张 decal，`status=runtime-ready`、`failedAssetCount=0`；植被/散布 Chromium **19/19**，出生点与 Zone 499 均无可见门模型。报告身份见 [DETAIL-LANDSCAPE-LAYERS.md](DETAIL-LANDSCAPE-LAYERS.md)。
- E54 最终全量 Node 为 **388 tests / 387 pass / 1 fail / 0 skipped**（`duration_ms=302995.0656`）；唯一失败仍是外部 VMDK 描述符 `1887 B` 对 `1909 B` 的既有漂移。历史 E53 基线为 344 tests / 343 pass / 1 fail。
- 浏览器冒烟：桌面 1440px 与移动端 390px 均无横向溢出，底图 `naturalWidth=1024`、无控制台错误；截图位于 `output/playwright/client-map.png`、`output/playwright/client-map-mobile.png`。

## 6. 尚未确认

- type 10、100 的字段布局与对象语义；
- `.tob` 到 `TObjects/{trees,grass,building,objects,specials,group0..3,noconvert}/*.txt` 的 type/id→模型映射；`imports/gayax-tobjects.json` 已全量归档 28 个 GRS、757 NIF、1,911 PNG 与 2,160 DDS，并导出三村 25 个临时陈设实例（`TOBJECTS_JOIN_UNRESOLVED`）；这些 `web-replica-temporary` 实例已真实绘入 WebGL 并通过 `village-props` 11/11（9/8/8、无碰撞/阻挡），但 `.tob` type/id 到原版场景实例的映射与 `ObjectSpawn` join 仍未闭合；
- `base410.png` 像素坐标与客户端世界坐标的 UV、翻转、grid 原点及相机投影；
- `.tob` 实例是否、何时参与物件碰撞；当前不接入移动阻挡；
- `g`、`lay`、`t` 到最终材质/模型的完整映射与 Zone 410 最终场景合成；`detailinfo`/detail/decal/lg/lay 数据与解码器已归档，候选 A 已进入 WebGL，但固定管线精确混合公式、decal RGB 参与方式与 `lg` 光照用途仍未确认。
