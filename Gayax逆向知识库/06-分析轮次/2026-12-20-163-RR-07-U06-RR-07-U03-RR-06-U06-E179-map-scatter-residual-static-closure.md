# RR-07-U06/RR-07-U03/RR-06-U06-E179：Map scatter type4 残余静态收口

- 证据编号：`E179`；父证据：`E142`、`E135`、`E88`、`E177`；轮次：`163`；Issue：`#174`；路线：`RR-07-U06 / RR-07-U03 / RR-06-U06`
- 日期：`2026-12-20`；状态：`static-closure-complete-runtime-residuals-open`
- 覆盖范围：新增 E179 只读 verifier、专项测试、`gayax-web/output/reverse-e179-map-scatter-residual-closure/` 的 5 份内容 JSON + 自排除 `manifest.json`，以及本报告；未修改产品代码、共享台账、版本、Obsidian 主索引、上游产物或 Git/GitHub。
- 验证结果：`95/95` 项不变量通过（`failed=0`、`uniqueIds=95`）；`checked=6 / matched=6`；双次 `--write` stdout 与 6 文件逐字节一致，`--verify` 与无参回读逐字节一致；专项测试 `11/11` 通过。
- 只读边界：verifier 仅读取固定本地字节并执行确定性解析；不联网、不连接数据库、不启停服务、不运行客户端/服务端/编译器/二进制、不调用 GUI/GPU，不修改输入或共享状态。`runtimeOpenCount=7`、`runtimeClosedCount=0`。

> [!summary]
> E179 将 `.tob` type4 scatter 的 **8 条现代空槽记录 + 64 条 non-modern active-interior 记录 = 72 行**逐字节冻结，并以 E135 所有权、E142 二进制归因、E88 对象链与 E177 冻结 TSV 交叉核验。15 个目标的原始 NIF/DDS/PNG 全部存在于原版 GRS，Web 导出缺口精确为 **9 个模型 / 50 行存在、6 个模型 / 14 行缺失**；`specials.txt` 的 150 槽容量、100 行装载、77 行缺第四 token 与 `lnag/language` 边界均确定性闭合。E177 failed join 纠偏为 **2 个唯一缺边行、3 条缺失边**；ObjectSpawn/sobject 与 type4/specials 不建立静态 join。全部 7 条运行态残余保持 open。

## 1. 输入身份与只读边界

- `INPUT_PINS` 固定 `58` 份输入：客户端 PE32 1、原始 TOB 5、原始 GRS 3、工作区 JSON/text 5、上游证据 10、源码/反编译 13、Web 资产导出 21；全部字节数与 SHA-256 匹配。
- 客户端 `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin`：`4,337,664` B，SHA-256 `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a`；PE32 `machine=0x0000014c`、5 sections、`optionalMagic=0x0000010b`、`imageBase=0x00400000`。
- 8 条现代未解析行位于现代 zone `199`、source `z100`、recordIndex `7..14`、id `107..100`（降序）；全部 `type=4`、`flags=0`、`transformA=0`、`transformB=1`、`elevation=0`，现代局部坐标均在 bounds 内。7 行为 `boundExtent=-1`，末行 id `100` 为 `22410.8046875`；只保留签名原值，不钳制、不推导模型。
- 现代 scatter 总计：raw `6,136`、mapped `6,126`、unresolved `8`、out-of-bounds `2`；type4 为 raw `1,083 = mapped 1,075 + unresolved 8 + OOB 0`。两条 OOB 均为 `z302` recordIndex `228/229`、`type=3`、`id=83`。
- `READONLY_BOUNDARY` 明确 `verifierStaticOnly=true`、`runtimeClaim=false`、`originalArchivesReadOnly=true`；网络、服务、数据库、GUI、客户端/服务端/编译器/二进制执行、产品/共享台账/Git/GitHub 写入均为 `false`。

## 2. 72 行矩阵与 E135 所有权

### 2.1 Non-modern active-interior 64 行

| source zone | host zone | 原始 resolver | 当前 Web resolver | 行数 | id 分布 | flags 分布 |
|---:|---:|---:|---:|---:|---|---|
| `120` | `199` | `100` | `120` | `17` | `20:1, 21:4, 22:10, 23:2` | `0:17` |
| `121` | `199` | `101` | `121` | `24` | `17:14, 18:10` | `0:1, 32770:13, 32771:10` |
| `221` | `299` | `203` | `221` | `13` | `24:5, 25:2, 26:4, 33:2` | `0:12, 32769:1` |
| `321` | `399` | `303` | `321` | `10` | `69:2, 70:1, 72:1, 73:1, 74:5` | `0:8, 2:2` |

- 四区均为 E135 `active-interior` / `active-playable-interior` / `independentPlayable=true`，并记录 `active-only-selects-active-candidate` 的 original/current resolver 分歧；全部 64 行 `modernScatterMember=false`、`modernLocal=null`，不折入现代 scatter。
- z321 recordIndex `0` / id `69` 为唯一 source-bounds outlier，原值完整保留：X `-5066319872`、Y `4480509952`、elevation `-2032.0999755859375`、transformA `0`、transformB `0.32499998807907104`、boundExtent `1145.676513671875`；`generatedLandingPoint=null`。
- 15 个目标中 9 个 Web export 存在（`50` 行），6 个缺失（`14` 行）：缺失目标 id 为 `21, 69, 70, 72, 73, 74`；缺失资产为 `special-ge-bearskin02` 与 5 个 `special-el-dg-obj*`。JSON 顶层 72 行 `flagsDistribution` 为 `0:46, 2:2, 32769:1, 32770:13, 32771:10`。

## 3. Type4/specials、原始归档与 Web 导出

- `specials.grs` 共 `191` 项（190 个 NIF + `/specials.txt`），全部 NIF 通过 `NetImmerse File Format, Version 4.2.1.0` 头校验；DDS GRS `618` 项、PNG GRS `626` 项，三者 root 分别 `/tobjects/specials`、`/textures/specials`、`/textures/specials`。目录结构中 specials `directoryOffset=84`、`dataOffset=8829`。
- GRS 双 XOR 解码后的 `/specials.txt` 与导入文件 `2,706` B 逐字节一致，SHA-256 `ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236`。文本为 CRLF、无末尾换行、101 物理行：100 数据行 + 第 101 行 `#`；`ani=8`、`noani=92`、`lang=22`、`lnag` 仅 id `49`、缺第四 token `77` 行；全部 15 目标均缺第四 token，语言字段保持 `C-residual-stack-not-determined`。大小写不敏感命中 100、exact-case 命中 94（差异 id `0,1,2,3,50,85`），只记录语义边界。
- 反编译表边界：object offset `0x00007de4`、entry stride `12`、capacity `150`、装载数据行 `100`，id `100..107` 是容量内 zero-initialized empty-name slots，不是简单数组越界；加载点 `0x00578f1b`、`0x00578fa2` 的 offset 与 immediate `0x96=150` 均逐字节命中。
- 15 个目标 NIF、26 个去重 DDS 引用及其 PNG 对端在原版归档中全部存在；六项目标仅标为 `original-specials-archive-present` + `web-environment-export-missing`，不得误写成原版资源缺失。
- Web 导出聚合：`sourceShapes=354`、`outputShapes=15`、`skippedVisibilityShapes=339`（全部 `NiAVObject` `m_bAppCulled`，collision-branch 为 0）、`skippedUntexturedShapes=0`、`vertexCount=1,963`、`triangleCount=1,736`。静态 appCulled 不证明 runtime 可见性或碰撞候选；arock 1/2/3 导出为 culled shape 遗漏的 `_01.dds` 对端，材质完整性仍开放。

## 4. 二进制、反编译与当前 Web 映射边界

- PE32 验证 9 个函数 span、4 个 raw anchor、10 个 direct-call anchor、11 份反编译文本锚点与 15 个当前 Web 源码锚点；loader A/B 均直接复制 raw XYZ，普通 loader 对 terrain sampler `0x00581850` 的直接调用为 `0`，草地 family 元数据独立路径 `FUN_0057cc70` 中命中 `0x0057cdf3 / 0x0057cec2` 两次，与 type4 分离。
- `/tobjects/specials/%s` 格式串 VA 经 PE 字节独立确认：磁盘格式 `0x00808e4c`、归档格式 **`0x00808e68`**；旧草稿 `0x00808e50` 位于磁盘串内部，已纠正。
- `FUN_00578440` 每轮仅清理 `local_200[0]`，不清 `local_468/local_434`，第四 token 空缓冲显式重置点为 `0`；因此缺失 token 的 C 级栈残留不作伪造。
- 当前 Web `environment-layout.js`（82,187 B，SHA-256 `63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0`）锚定 scale `abs(transformB) or 1`、`flagsLowByte % 4`、bit15 轴选择、`transformA` yaw 与 `/20` 坐标映射。该结论仅证明当前 Web 离线映射，不证明原版 loader install transform 或所有 flag bits。

## 5. Failed join 与 type4 生命周期边界

- E177 冻结 TSV（`21,597` B、`408` 物理行、SHA-256 `6aa8a99c20b7941bc005aacd2697e84d6135ad545f9634d29145cc3634e08fef`）的 `JOIN_FAIL_OBJ` 精确两行：`520002 / 5200809 / 520002` 与 `9900000 / 990000 / 101`。
- 唯一失败行纠偏为 `2` 行、`3` 条缺失边：`ObjectSpawn 520002 -> SpawnGroup 5200809`、`ObjectSpawn 9900000 -> Object 101`、`ObjectSpawn 9900000 -> SpawnGroup 990000`；row `9900000` 同时贡献 Object 与 SpawnGroup 两条边，不能写成“三行”。
- row `520002` 的 Object 命中：model `1007`、category `12/barrier`、name `1012`、nameText `人类`、height `100`；SpawnGroup 缺失。row `9900000` 的 Object `101` 与 SpawnGroup `990000` 均缺失。全量 join census 为 Object `1,204`、ObjectSpawn `2,378`、SpawnGroup `32,069`，完全匹配 `2,376`。
- 服务端 E88 provenance 固定 `read_objectspawn_table 0x08058a58`、`spawn_object_in_group 0x0808bc9c`、`make_spawn_object 0x0808aa4c`、`DoZoneSpawn98 0x0808de1c` 与 wire opcode `0x01b1`；本地无服务端 ELF 可重哈希，故只引用冻结 E88 证据。ObjectSpawn/sobject 和 type4/specials 两条链无静态 join；runtime fallback、spawn/visibility/despawn 时序均未观测。

## 6. 七条开放残余与八条实现要求

| 残余 | 状态 | 边界 |
|---|---|---|
| `E179-R01` | open | 现代 id `100..107` 为容量 150 内空槽；不推断模型，不称数组越界 |
| `E179-R02` | open | 64 条 active-interior 的权威放置与 split-resolver 运行态结果未观测 |
| `E179-R03` | open | z321 极值坐标与 signed `boundExtent` 原样保留；无 landing point/culling verdict |
| `E179-R04` | open | 缺第四 token 的栈残留、`lnag` 与大小写/材质解析未运行态验证 |
| `E179-R05` | open | 6 目标 / 14 行 Web 导出缺口、339 culled shape 与 arock 材质边界开放 |
| `E179-R06` | open | 2 failed rows / 3 edges 的运行态拒绝、重试、日志或替代行为未观测 |
| `E179-R07` | open | type4/specials 与 `0x01b1` spawn/visibility/despawn 生命周期无静态或动态 join |

八条 `E179-I01..E179-I08` 均为 `required-before-runtime-closure`，分别约束：保留 72 行 raw 与 non-modern 坐标隔离、空槽 quarantine、E135 所有权、极值/负 extent 原值、缺失 token/`lnag` 边界、原版归档存在但 Web export 缺失的状态对、两条对象链隔离，以及 `0x01b1` 生命周期只能作为静态 provenance。本轮不关闭任何残余，也不宣称运行态 1:1 或 Web 已完成消费。

## 7. Exact-set 6 文件与源码指纹

目录：`gayax-web/output/reverse-e179-map-scatter-residual-closure/`

| 产物 | 字节 | 行 | SHA-256 |
|---|---:|---:|---|
| `evidence.json` | 25,730 | 721 | `d781ff1f4e5fdf615d7b0b6a88d9da6f6129c5dd38b3de398a198bd71ed1a37a` |
| `instance-matrix.json` | 164,110 | 4,943 | `d64bdb47d15bbda68654785b5042ebc979de5b6a9f6871a311abc88225b523a3` |
| `scatter-resource-contract.json` | 38,193 | 1,157 | `53a285128e5e130d34ee207669a8bd323ddb708fc887f45d29a89c4e34983d8e` |
| `join-specials-contract.json` | 6,572 | 242 | `8117297be89e1f3706ec7fb606dd761f952342d9503da50e6e1b40b240c79e26` |
| `implementation-contract.json` | 38,091 | 1,199 | `64e89bcd9db5eb72a6ecabefaa18dd6a961df1cffde372f1de010763f8d29786` |
| `manifest.json` | 3,455 | 119 | `56a3652606084516a2198a69330884835eac58fc979c52292746875d40ae912c` |

- `manifest.json` 仅绑定其余 5 份内容 JSON，`fileCount=6`、`selfExcluded=true`、`manifestSelfHashIncluded=false`；manifest 自身哈希不写入自身。
- 6 份输出均为 2 空格稳定 JSON 且通过凭据样式扫描；不含绝对临时路径。报告为独立 Obsidian 交付物，`outputSetMember=false`。

| 源码 | 字节 | 行 | SHA-256 |
|---|---:|---:|---|
| `gayax-web/scripts/verify-e179-map-scatter-residual-closure.mjs` | 193,669 | 4,791 | `12067ad5510c6f06778fba164651c631b46d8c38a60a444e3ddf20c246f41984` |
| `gayax-web/test/e179-map-scatter-residual-closure.test.js` | 35,906 | 998 | `1122afa8681d484c874f7ff96e7daa432084ef5c3ca10369dda885a40271750a` |

### 复跑命令

```powershell
node --check gayax-web/scripts/verify-e179-map-scatter-residual-closure.mjs
node --check gayax-web/test/e179-map-scatter-residual-closure.test.js
node gayax-web/scripts/verify-e179-map-scatter-residual-closure.mjs --write
node gayax-web/scripts/verify-e179-map-scatter-residual-closure.mjs --verify
node gayax-web/scripts/verify-e179-map-scatter-residual-closure.mjs
node --test gayax-web/test/e179-map-scatter-residual-closure.test.js
```

建议标签：`reverse`、`E179`、`RR-07-U06`、`RR-07-U03`、`RR-06-U06`、`static-closure`、`residuals-open`
