# 2026-12-17-28：RR-MAP-E80 现代 detail 消费链与 Zone 599 上偏取证

## 1. 范围与输入身份

- 日期：2026-12-17
- 目标：闭合现代 `type3` 区最终地面材质消费链、`zones.txt#599` 相对 `ZoneData` 整体 Y 上偏 10 chunk 的来源边界，以及旧服务端上层越界过滤。
- 只读边界：未修改原客户端、旧服务端、产品代码、共享索引/README/CSV；未操作 VMware GUI、未执行 SSH、未提交 Git。
- 本轮不宣称总体逆向达到 80%；结论仅收敛 E80 证据边界。

### 1.1 输入

| 输入 | 字节 | SHA-256 | 说明 |
| --- | ---: | --- | --- |
| `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin` | 4,337,664 | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` | 原客户端 PE；ImageBase `0x00400000` |
| `Lang/936.grs:/zones.txt` | 2,090 | `6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec` | GRS entry 时间戳 `1099299930` → `2004-11-01T09:05:30Z` |
| `gayax-web/imports/gayax-content.json` | 31,018,491 | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` | `ZoneData` 提取快照 |
| `%TEMP%\gayax-re\server\home\game\newworld\zoned\zoned` | 3,380,823 | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` | 旧服务端 ELF32 |
| `%TEMP%\gayax-re\server\home\game\newworld\zoned\fusezone` | 228,571 | 脚本内记录 | 旧服务端融合工具 |
| `detailinfo_dds.grs` / `detailmap_dds.grs` / `map_dds.grs` / `etc.grs` | — | 脚本内记录 | 客户端 Zone GRS |

### 1.2 可复跑产物

| 产物 | 字节 | SHA-256 |
| --- | ---: | --- |
| `gayax-web/output/reverse-map-grs-authority/e80-detail599/analyze-e80-detail599.mjs` | 78,370 | `7ce5c9020518393bc67abf237b144e6e39f4d3d667c6d19924f1449a99f4c843` |
| `gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.json` | 126,912 | `63f5f51386103a2a1985c609c6452e399117daeb5e88a843117dc50a6ff036b9` |
| `gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.md` | 16,615 | `6679ccabe0db899caed831311ad05810bbabbcad410c75e228c3324c2ad018ae` |

- 连续运行脚本两次，脚本、JSON、Markdown 三文件哈希均逐字节一致。
- `checks`：**38/38 全部为 `true`**。

## 2. 证据等级与结论总览

| 等级 | 本轮口径 |
| --- | --- |
| `A` | 直接调用点、二进制字节/路径模板、资源哈希/尺寸、引用闭包或确定性复算直接支持 |
| `B` | 静态调用关系、类型门控、资源缺失与 NIF 自持材质相互吻合，但缺原版运行态逐帧互证 |
| `C` | `zones.txt` 历史生成器、真实缓存序列、固定管线逐状态操作、动态控制器结果与异常协议绕过 |

| ID | 等级 | 结论 |
| --- | --- | --- |
| `RRMAPE80-01` | A | 旧区 detail 地面消费链的唯一直接上游为 `0057d9e0 → 0057ac10 → 0057b520 → 0057fd30`；`0057fd30` 消费 `lay/base/detailinfo/decal/detail/lg`。 |
| `RRMAPE80-02` | A | `0057d9e0` 仅当 `00587060(currentZone)` 非零时进入 `0057ac10`；10 个现代 `type3` 区 `runtimeFlags.bit1` 全为 0，走 `0057a0e0` direct-entry，不进入该流式地面链。 |
| `RRMAPE80-03` | A | `detailinfo_dds.grs` 仅含 30 个旧区、3,000 行、15,000 字段，引用 137 个非零 detail ID 且全部存在于 `detailmap_dds.grs`；10 个现代区均无 `detailinfo`，ID 420 也不在 detailmap pool。 |
| `RRMAPE80-04` | A | `map_dds.grs` 125 条仅为旧区 base 30、lg 19、decal 76；现代 10 区命中 0。现代编号出现在 detail pool 是旧区反向引用，不是现代区消费证明。 |
| `RRMAPE80-05` | A/B | 10 个现代 `type3` 逻辑区解析为 8 个唯一 `zNNN.NIF`；NIF 自持外部贴图、零缺失纹理，且 NIF 字节中 `detailmap/detailinfo/decal/zone/map/.raw` 命中为 0。B 级结论：可见地面材质由 NIF 自持材质承担，不经旧 detail/lay 链。 |
| `RRMAPE80-06` | A | `zones.txt#599 = 960,1006 20×20`，`ZoneData 599 = 960,996 20×20`（世界 bounds `(-20000,-2000)–(-10000,8000)`），整体 Y 上偏 10 chunk。真实 bounds 内 400/400 chunk 全由 500/501/502/503 各 100 覆盖，599 自身 0 胜出。 |
| `RRMAPE80-07` | A | 真实 bounds 内 60 个当前 chunk 的 37 邻域共产生 490 次解析为 599 的查询，覆盖 `y=1016..1018` 的 60 个唯一候选坐标；新鲜状态首命中均回旧区，是否真正落 599 slot 取决于 64-slot 占用时序。 |
| `RRMAPE80-08` | A | `fusezone` 只查 `ZoneData`、写 `heightNNN.raw/tinfoNNN.raw`，二进制与反编译均无 `zones.txt` 写入；不能把 599 上偏归因于 `fusezone`。 |
| `RRMAPE80-09` | A | 旧服务端 `get_tinfo_position/get_tinfo` 越界返回 `0x80`；local/remote 移动均调用 `is_forbid_map_position`，remote 预测后再调用 `is_forbid_position`；越界/禁止时拒绝提交并置 `0x20000`，remote 还清路径并恢复旧坐标。 |
| `RRMAPE80-10` | C | `zones.txt` 生成器/人工流程、599 候选槽真实缓存时序、资源缺失时 `0057fd30` fallback 画面、NIF UV/粒子控制器与固定管线精确混合仍待运行态取证。 |

## 3. 现代 detail 最终消费链

### 3.1 调用链与分支门控

关键 `E8 rel32` 直接调用点由 `gayax.bin` `.text` 复算：

| 目标 | 直接调用点 | 结论 |
| --- | --- | --- |
| `FUN_0057fd30` | `0x0057b858` | 唯一直接调用者在 `FUN_0057b520` |
| `FUN_0057b520` | `0x0057adc9` | 唯一直接调用者在 `FUN_0057ac10` |
| `FUN_0057ac10` | `0x0057dbca` | 唯一直接调用点在 `FUN_0057d9e0` |
| `FUN_0057a0e0` | `0x00444fc3` | type3 direct-entry；范围为 `0x0057a0e0..0x0057ac10`，对 `0057b520/0057fd30/0057e650` 的调用点为 0 |
| `FUN_0057e650` | `0x0057ec0a`、`0x0057edbd` | 分别来自 base detail 与 layer detail 分支 |
| `FUN_0057ead0` | `0x0057fe63` | base map |
| `FUN_0057eba0` | `0x0057feb6` | base detail |
| `FUN_0057ec70` | `0x00580009` | decal |
| `FUN_0057ed50` | `0x00580068` | layer detail |
| `FUN_0057f820` | `0x005809fb` | quality 5 `lg` |
| `FUN_0057fbd0` | `0x0057fe50` | `lay` 掩码 |
| `FUN_00586870` | `0x00586821` | detailinfo 表选择器；`%100 == 99` 返回空 |

`FUN_0057fd30` 的消费顺序：

1. `FUN_0057fbd0` 读取 `layXXXXYYYY.raw`；
2. `FUN_0057ead0` 读取 base DDS；
3. `FUN_0057eba0 → FUN_00586790 → FUN_00586870 → FUN_00586570` 读取 `detailinfo` 并选择 base detail；
4. 对启用层调用 `FUN_0057ec70`（decal）与 `FUN_0057ed50`（detail）；
5. `FUN_0057f820` 在 detail quality 5 时读取 `lg`。

`FUN_0057d9e0` 在调用 `0057ac10` 前执行 `FUN_00587060(currentZone)` 门控。10 个现代 `type3` 区的 `runtimeFlags.bit1` 全为 0，因此进入 `FUN_0057a0e0` 分支；该分支加载 `zNNN.NIF` 与 `zNNN.tob`，并保留 `%100 == 0x16 → z222` 别名规则。  
**A 级：旧流式 detail 链与 type3 direct-entry 分流已闭合。**

### 3.2 路径模板（二进制字符串）

| 用途 | 磁盘模板 / 包内模板 |
| --- | --- |
| base map | `Data/zone/map/base%03d.dds` / `/textures/zone/map/base%03d.dds` |
| lg map | `Data/zone/map/lg%03d.dds` / `/textures/zone/map/lg%03d.dds` |
| decal | `Data/zone/map/decal%03d_%d.dds` / `/textures/zone/map/decal%03d_%d.dds` |
| detailmap | `Data/zone/detail/%03d.dds` / `/textures/zone/detailmap/%03d.dds` |
| detailinfo | `Data/zone/detailinfo/%03d.txt` / `/zone/detailinfo/%03d.txt` |
| layer mask | `Data/zone/%03d/lay%04d%04d.raw` / `/zone/%03d/lay%04d%04d.raw` |
| h/w/f raw | `Data/zone/%03d/%c%04d%04d.raw` / `/zone/%03d/%c%04d%04d.raw`（`%c` 由 `0x68/0x77/0x66` 传入） |

### 3.3 资源矩阵

- `detailinfo_dds.grs`：30 个文件、3,000 行、15,000 字段；非零 8,200、零 6,800；引用 137 个不同非零 ID；缺失引用 0。
- `detailmap_dds.grs`：268 张，ID 范围 100..509；被引用 137、未引用 131。
- `map_dds.grs`：125 条 = base 30 + lg 19 + decal 76；名称模式均匀属于旧区集合，对现代 10 区命中 0。
- 现代 10 区均无 `detailinfo` 文件；detailmap 中存在 121/122/131/220/221/222/320/321/322，但不存在 420。

旧区 `detailinfo` 对现代编号的反向引用：

| detail ID | 旧区引用方 |
| ---: | --- |
| 122 | 303 |
| 131 | 202、300、302 |
| 220 | 103、204 |
| 221 | 201、202、304 |
| 222 | 101、201、203、204、500、501 |
| 322 | 204 |

该表只证明现代编号属于 detail pool，不能反推现代区加载 `detailmap/decal/lg`。

### 3.4 现代场景 NIF 矩阵

10 个逻辑现代区映射到 8 个唯一 `zNNN.NIF`：

| Zone | 场景 NIF | alias | shapes | 外部 distinct / 缺失 | 嵌入 pixel | UV 控制器/数据 | Flip/Particle | detail-like 标记 |
| ---: | --- | ---: | ---: | --- | ---: | --- | --- | ---: |
| 121 | `/z121.NIF` | 121 | 7,912 | 39 / 0 | 0 | 0 / 0 | 0 / 0 | 0 |
| 131 | `/z131.NIF` | 131 | 14,062 | 34 / 0 | 0 | 0 / 0 | 0 / 0 | 0 |
| 122 / 222 / 322 | `/z222.NIF` | 222 | 953 | 7 / 0 | 14 | 58 / 58 | 4 / 10 | 0 |
| 220 | `/z220.NIF` | 220 | 2,432 | 53 / 0 | 0 | 10 / 10 | 0 / 0 | 0 |
| 320 | `/z320.NIF` | 320 | 1,524 | 6 / 0 | 0 | 4 / 4 | 0 / 0 | 0 |
| 221 | `/z221.NIF` | 221 | 4,742 | 13 / 0 | 0 | 4 / 4 | 0 / 0 | 0 |
| 321 | `/z321.NIF` | 321 | 4,626 | 2 / 0 | 0 | 334 / 50 | 0 / 0 | 0 |
| 420 | `/z420.NIF` | 420 | 159 | 1 / 0 | 0 | 0 / 0 | 0 / 0 | 0 |

- 所有外部贴图均为自身 `zNNN_NN.dds`，并在 `etc_dds.grs` 中闭合。
- `detailmap`、`detailinfo`、`decal`、`zone/map`、`/zone/`、`.raw` 在全部现代场景 NIF 的字节扫描命中为 0。
- 因此现代 `type3` 的可见地面纹理来源落在 `zNNN.NIF` 自持材质/贴图；它不是旧区 `detailinfo + detailmap + decal + lay` 管线。
- 动态贡献仍为 C：`NiUVController/NiUVData`、`NiFlipController`、粒子控制器、嵌入 `NiPixelData`、固定管线 `ColorOp/AlphaOp` 与 gamma 尚未逐帧闭合。

## 4. Zone 599：上偏来源边界

### 4.1 声明矩形与真实 bounds

| 项 | 矩形 |
| --- | --- |
| `zones.txt#599` | `x=960, y=1006, w=20, h=20`，type 2，`runtimeFlags=0x6` |
| `ZoneData 599` → chunk | `x=960, y=996, w=20, h=20` |
| 世界 bounds | `(-20000,-2000) – (-10000,8000)` |
| 相对偏移 | `(x+0, y+10)` |

5 个组合区均复制首个源区原点：

| 组合区 | 首源区 | 记录矩形 | ZoneData 矩形 | 偏移 | 原点=首源 | 尺寸=首源 | 尺寸=ZoneData |
| ---: | ---: | --- | --- | --- | --- | --- | --- |
| 199 | 100 | 990,1090 10×10 | 980,1060 20×40 | (10,30) | 是 | 是 | 否 |
| 299 | 200 | 992,1011 10×10 | 992,1002 40×24 | (0,9) | 是 | 是 | 否 |
| 399 | 300 | 1050,1050 10×10 | 1050,1040 40×20 | (0,10) | 是 | 是 | 否 |
| 499 | 400 | 1020,1040 10×10 | 1000,1026 50×44 | (20,14) | 是 | 是 | 否 |
| 599 | 500 | 960,1006 20×20 | 960,996 20×20 | (0,10) | 是 | 否 | 是 |

- 500/501 位于真实 bounds 上半 `y=1006..1015`，502/503 位于 `y=996..1005`。
- 599 是唯一把记录尺寸扩为组合尺寸 20×20 的组合区，因锚点仍复制 500 的 `(960,1006)`，推出 `y=1016..1025` 的越界段。
- **B 级推断**：`zones.txt` 更像人工/导出脚本把首源区 top-left 当成组合区锚点；**C 级边界**：离线未见生成器源码或 SSH 服务端证据，禁止直接改表或加偏移补偿。

### 4.2 选择器与邻域后果

- 真实 bounds 400 chunk 直接选择：`500:100`、`501:100`、`502:100`、`503:100`、`599:0`。
- 599 仅在声明矩形越界的 `y=1016..1025` 200 chunk 胜出；真实 bounds 内全部被旧区记录先命中。
- 37 邻域（`DAT_00808198`，296 B）在真实 bounds 内产生 **490** 次解析为 599 的查询：
  - 涉及 60 个当前 chunk：`y=1013` 全部 20 行、`y=1014` 全部 20 行、`y=1015` 全部 20 行；
  - 查询次数分布：`y=1013:58`、`y=1014:152`、`y=1015:280`；
  - 唯一候选目标坐标 60 个：`y=1016/1017/1018` 各 `x=960..979` 的 20 个。
- 新鲜状态首命中：500/501/502/503 各 100，599 为 0。`FUN_0057b010` 选首个空闲且可解析的邻域 slot；因此 60 个是**可能候选坐标**，不是“确定分配 60 个 599 slot”。是否落槽由真实 64-slot 占用与 pending queue 时序决定，保留 C。
- 探针：`(960,996)→502`、`(960,1005)→502`、`(960,1006)→500`、`(960,1013)→500` 且邻域有 `#23 (0,3)→(960,1016)` / `#25 (1,3)→(961,1016)` 两个 599 命中；`(960,1016)` 已越界且直接为 599。

### 4.3 资源缺失与 `fusezone`

- `Resource/Zone` 共 42 个 GRS；无 `599.grs`，任意 GRS 条目名含 `599` 的命中为 0。
- `/599.txt`、`/599.dds`、`/base599.dds`、`/z599.tob`、`/v599.raw`、`/z599.NIF` 均不存在。
- `FUN_00586870(599)` 因 `zoneId % 100 == 99` 直接返回空；若 599 slot 被错误建立，`0057b520/0057fd30` 将请求不存在的 `h/w/f`、base、lay、detail/decal；最终 fallback 画面保留 C。
- `fusezone` 二进制包含：
  - `Usage: fusezone ...`
  - `target zone number MUST be ended '99'`
  - `select x_min, y_min, x_max, y_max from ZoneData where ZoneID=%d`
  - `height%.3d.raw`、`tinfo%.3d.raw`
  - **不含 `zones.txt`**。
- Ghidra 反编译 `fusezone.pseudocode.c` 仅调用 `fuse_heightmap` 与 `fuse_tinfo`，没有 `zones.txt` 写入分支。
- `fz599.out` 确认 4 个源区、map `1281×1281` 与 tinfo `1280×1280` 输出。因此 `fusezone` 只解释组合 `heightNNN.raw/tinfoNNN.raw`，不解释 `zones.txt#599` 上偏。

### 4.4 旧服务端上层边界过滤

| 函数 | VA | 关键调用点 |
| --- | --- | --- |
| `update_local_spawn_position` | `0x080a6550` | `calculateMove` 后在 `0x080a673d` 调 `is_forbid_map_position` |
| `update_remote_spawn_position` | `0x080a68b8` | 先在 `0x080a6ae5` 调 `is_forbid_map_position`；预测后于 `0x080a6e34` 调 `is_forbid_position` |
| `is_forbid_map_position` | `0x080fb7b4` | 调 `get_tinfo_position`（`0x080fb7c5`），测试 `byte & 0x80` |
| `get_tinfo_position` | `0x080fb840` | 调 `get_tinfo`（`0x080fb8e4`） |
| `get_tinfo` | `0x080fb7e8` | 越界返回 `0x80`；合法格返回 `byte3` |
| `is_forbid_position` | `0x080fb698` | 自身检查越界，并判 `byte3 & 0x80` 或 `blocker >= 2` |

- local 路径禁止时不提交新坐标并置标志 `0x20000`。
- remote 路径首次禁止即清路径/恢复旧坐标；预测后 `is_forbid_position` 失败同样 `path_clean` 并恢复旧坐标。
- 普通玩家/NPC 移动会被 ZoneData/tinfo 真实 bounds 拦住，不能合法超越 `y=1015` 进入 599 的越界段；GM/传送/异常协议是否绕过保留 C。

## 5. 未闭合项与下一轮入口

| ID | 等级 | 未闭合项 | 下一轮取证 |
| --- | --- | --- | --- |
| `E80-C1` | C | `zones.txt#599` 精确生成器/人工流程 | 需服务端历史脚本、SSH 只读原件或作者资料；在此之前保持数据不猜改 |
| `E80-C2` | C | 真实 64-slot 占用下 599 候选坐标何时落槽 | 运行态记录 `0057b010` slot 表、`ff70/ff74/ff78/ff7c` 与邻域查询序列 |
| `E80-C3` | C | 599 资源缺失时 `0057fd30` fallback 的最终画面 | 原客户端在 599 坐标越界探针/调试器截帧 |
| `E80-C4` | C | 现代 NIF 控制器、嵌入贴图、固定管线精确 `ColorOp/AlphaOp`/gamma | 断点抓取 `0057a0e0` 渲染状态或 GPU 帧 |
| `E80-C5` | C | GM/传送/异常包是否绕过服务端 bounds | 追踪非 local/remote 路径的坐标提交函数 |

## 6. 正向实现约束（仅列要求，不改代码）

1. 现代 10 个 `type3` 区不得套用旧区 `detailinfo + detailmap + decal + lay` 地面合成链；地面外观需以 `zNNN.NIF` 自持贴图为准。
2. `detailmap` 中存在现代编号只表示旧区素材池引用，尤其 420 根本不在 detailmap；禁止按编号存在性硬接现代 detail 层。
3. 599 的 `zones.txt` 上偏 10 chunk 是待查数据缺陷；在来源闭合前不做运行时隐式 Y-10 修正，避免掩盖资源/坐标根因。
4. 服务端/客户端地图边界检查需保持与 ZoneData/tinfo 一致；QA 应能检出“真实 bounds 内 0 个 599、但 ±3 邻域泄露 490 次 599 查询”的情况。
5. QA 必须区分“37 邻域候选坐标”与“确定分配 slot”，不得把静态候选数写成运行态槽位结果。

## 7. 复跑与校验

```powershell
node gayax-web/output/reverse-map-grs-authority/e80-detail599/analyze-e80-detail599.mjs
```

- 机器可读：`gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.json`
- 可读摘要：`gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.md`
- 关联上轮：
  - [[2026-12-17-26-RR-MAP-03-05-特殊区indoor资源矩阵与37邻域状态机闭环]]
  - [[2026-12-17-22-RR-MAP-01-02-GRS加载选择高度权威与组合区缺口]]
- 双跑哈希：脚本/JSON/Markdown 两次完全一致；`checks` 38/38 全 `true`。
