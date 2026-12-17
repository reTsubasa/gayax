# M4 · 原版角色/怪物 NIF、贴图与 WebGL2 接入

> **E59 / C46 当前状态同步（2026-12-17）**：装备外观归档为 **248/248 NIF 可解析、0 unsupported**，`135/189/294/305/307` 五个含控制器块的 NIF 保持静态几何、纹理与骨骼挂点；装备近景 **8/8**，R-046 恢复装备探针 **10/10**，E59 已刷新 `gayax-character-init.json`、`gayax-appearance-assets.json` 与 manifest 身份。仍保留 `NiPathController` / `NiUVController` / `NiAlphaController` 运行时求值、`weapon_ammo`、未知/条件 key 槽、逐装备轴向/尺度、`TObjects` join 与基础预设最终合并边界。E59 全量 Node 为 **495 tests / 494 pass / 1 fail**（`duration_ms=158476.7236`），唯一失败仍是既有外部 VMDK `1887 B ≠ 1909 B`；E57 的 **453/452/1** 与 M9 附件探针 **10/10** 仅作历史。详见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md)。

## 结论

游戏入口已从无贴图的低模代理升级为使用原客户端资源的 WebGL2 3D 画面：

- 从 7 个 `Resource/Character/*.grs` 包解码并归档 **106 个 NIF、156 张 PNG、163 个 DDS**。
- 覆盖 **95 个角色/怪物**：11 个玩家模型（每个含 HQ/MQ 两档）与 84 个怪物模型；输出 **106 个模型包、202 个 LOD、1,213 个 primitive、255,127 个顶点、273,947 个三角形**。
- 生成 **158 张可服务 PNG**：156 张原始 PNG，加 2 张由 `m1099`、`m1101` 对应 DXT5 DDS 派生的 PNG；所有模型引用的基础纹理缺失数为 0。
- 105/106 模型可渲染；`m1100` 源 NIF 没有外部 base 纹理网格，保留统一的空模型包，不伪造几何或贴图。
- 正式游戏以八种族/性别和怪物 `model` 编号选择模型，上传真实 UV 与 PNG，按材质/纹理/Alpha 状态合批绘制；缺失资源或旧版占位角色才回退代理模型，并输出诊断计数。
- 角色创建已同步接入原服务端 `CharBaseStatus`、资源公式与默认物品/技能/法术书/快捷栏/阵营初始化；每服每账号 3 个角色的上限只统计 `initial_state_json IS NOT NULL` 的原版角色。旧数据库中的无初始化档案明确标记为 `legacy-web-profile`，继续可进入但明确标注并回退代理模型，不冒充原版外观。
- `/workbench` 的“原版角色与怪物模型贴图”区展示 95 角色/怪物、106 模型包、273,947 三角形、158 张可服务 PNG，并已扩展为展示 95 个动画束、2,176 个 KF、1,191 个蒙皮 primitive、22 个刚性挂件与 7 类核心动作覆盖；提供 4 张 256×256 原版贴图抽样与 95 行模型/贴图索引。
- E40/M9/E57 装备外观资源已单独归档 248 个 Item NIF 与 112 张 PNG（**248/248 NIF 可解析、0 unsupported**；E57 已恢复 `135/189/294/305/307` 的静态几何，`121/126` 缺纹理，`136..139` 由 DDS 派生）；角色现在按真实装备派生 32 槽 lookcode，并切换互斥 primitive 轮廓、装备 PNG 与非零颜色索引的 GPU 乘法近似，不再固定 `adventurer`。详见 [M9-EQUIPMENT-APPEARANCE.md](M9-EQUIPMENT-APPEARANCE.md)。

模型 JSON 仍是兼容的绑定姿态输入包；M8 已在独立动画束中归档 `NiSkinInstance/NiSkinData` 骨骼绑定、四权重与 KF，并由浏览器运行时完成蒙皮和核心动作播放。不能把模型 JSON 仍含绑定姿态误写成浏览器只显示静态姿态；完整增量与像素级验收见 [M8-SKINNING-ANIMATION.md](M8-SKINNING-ANIMATION.md)。

## 原始输入与身份

源客户端根目录：

```text
C:\Users\hyc\Documents\gayax\Gayax辉煌客户端\Gayax辉煌客户端
```

| 源包 | 类型 | 字节数 | 条目数 | SHA-256 |
| --- | --- | ---: | ---: | --- |
| `Resource/Character/player_png.grs` | PNG | 4,607,139 | 60 | `913f9401e8f013323a4749defcd5bf66c0247508d2ca0e48e1c43e52a7160804` |
| `Resource/Character/mob_png.grs` | PNG | 11,083,987 | 96 | `2921ceb27fae2ca01df8afdb272ce57886491a8f48d12a5d1c6b9bd670f982d9` |
| `Resource/Character/player_dds.grs` | DDS | 5,145,970 | 60 | `f084b85fe6bdbb08efc09606a520d65e750eaaeb3558c3949c7465bc1e230873` |
| `Resource/Character/mob_dds.grs` | DDS | 11,229,666 | 103 | `bce3b0c7154d59ab9e715e309a16886586f9aa8e16e7d8e1dc9f9ea58c1f5aa4` |
| `Resource/Character/player_mq.grs` | NIF | 7,494,062 | 11 | `ddef497de71593e0bac1ae76f354fda257f5a64fff14506f911c211ec71766ba` |
| `Resource/Character/player_hq.grs` | NIF | 8,198,787 | 11 | `d3ad781d03f4f940758e96f6ed34be7c26b5943c1362841ba4ed0ccbd74ad0bf` |
| `Resource/Character/mob.grs` | NIF | 17,666,195 | 84 | `184eef0c6b24922b7e24050064bde3ad0b5a3c122dfe973dca33f1e293c46fe1` |

NIF 均为 `NetImmerse File Format, Version 4.2.1.0`。所有包先走 GRS 容器层，再走角色资源的第二层密钥流；重复导入每次复用同一密钥流，产物与清单具有字节级确定性。

## 归档产物

| 产物 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-character-assets.json` | 642,556 | `3cbc0c7bfabdb26357beda025554bd390b3e3eede7a273fafd54aa835de29db6` |
| `imports/gayax-character-assets.manifest.json` | 180,413 | `90d8fdb3005d7cb6909da0098854f5d9f726576ab778f8e464c04b3c009ecbd3` |

目录结构：

```text
imports/gayax-character-assets/
  models/      106 个 gayax-static-mesh-v1 绑定姿态输入包
  animations/  95 个 gayax-kf-skeletal-animation-v1 动画/蒙皮束
  textures/    158 张可服务 PNG
  source/
    nif/       106 个解码后的原始 NIF
    png/       156 个解码后的原始 PNG
    dds/       163 个解码后的原始 DDS
```

关键样本：

| 模型 | LOD0 primitive / 顶点 / 三角形 | 默认显示 | 说明 |
| --- | --- | --- | --- |
| `p0001-hq` | 23 / 4,399 / 5,302（全部原始组）；8 / 1,590 / 2,014（`adventurer` 预设） | `p0001-hq` | 玩家 HQ，5 张纹理，2 个 LOD |
| `p0001-mq` | 23 / 3,662 / 4,244（全部原始组）；8 / 1,294 / 1,536（`adventurer` 预设） | 仅作为 MQ 变体 | 玩家 MQ，5 张纹理，2 个 LOD |
| `m1001` | 1 / 306 / 516 | `m1001` | 怪物 `m1001_00` 单纹理 |
| `m1038` | 1 / 641 / 878 | `m1038` | 剔除 19 个 NaN 哨兵顶点与 34 个引用三角形 |
| `m1099` | 5 / 5,447 / 8,114 | `m1099` | 内嵌 `NiPixelData`/`NiFlipController` 原档保留；静态包使用外部 base 纹理，其中 `m1099_02` 由 DDS 回退 |
| `m1100` | 0 / 0 / 0 | `m1100` | 源 NIF 无外部 base 纹理网格，保留空模型包 |
| `m1101` | 1 / 1,157 / 1,539 | `m1101` | `m1101_00` 由 DXT5 DDS 回退为 PNG |

## NIF 解析与几何口径

`src/nif-format.js` 已覆盖当前角色资源中出现的块类型，包括 `NiLODNode`、`NiNode`、`NiTriShape`、`NiTriShapeData`、`NiTexturingProperty`、`NiSourceTexture`、`NiMaterialProperty`、`NiAlphaProperty`、`NiStencilProperty`、`NiVertexColorProperty`、`NiZBufferProperty`、`NiSkinInstance`、`NiSkinData`、`NiSkinPartition`、`NiKeyframeController`、`NiKeyframeData`、粒子与内嵌像素块。

确认的布局与处理：

- 块头为 `uint32 typeLength + latin1 typeName`；引用为 `int32`，`-1` 为 null；根节点从文件尾部 `rootCount + roots[]` 定位。
- 只从根节点的 LOD0 提取外观网格；导出包保留 LOD0/LOD1。LOD0 的 23 个玩家 primitive 是互斥外观部件，不会在默认预设中全部显示。
- 基准纹理槽映射为直接可渲染材质；其余纹理槽保存在 `textureSlots`。多纹理或内嵌像素模型仍完整归档原始 NIF。
- 坐标转换是保手性的绕 X 轴变换：`(x, y, z) -> (x, z, -y)`，行列式为 1，源 Z-up 因而成为 WebGL Y-up。
- UV 直接使用，不翻转 V；浏览器上传贴图设置 `UNPACK_FLIP_Y_WEBGL=false`。
- 节点旋转下的法线采用旋转矩阵的逆转置后归一化；单测对 `p0001-hq`、`m1001`、`m1038` 的面绕序/顶点法线方向进行核对。
- `NiAlphaProperty` 的 `flags=0x32EC=13036` 与独立阈值字节同时存在。`p0001` 的真实阈值字节是 `0x80=128`，归一化约 `0.502`；旧 WebGL 原型把 `flags >> 8` 当阈值并得到 50，该口径已废弃。解析器保留原始 0–255 阈值并输出归一化值。
- 对真实源文件异常不静默篡改：部分玩家 NIF 的 match group 索引越过顶点数，若干怪物包围球为 NaN；转换器按实际顶点计算包围盒。`m1038` 中 19 个非有限顶点及 34 个索引三角形必须剔除才能在 WebGL 形成有效缓冲。

## 玩家外观预设、装备切换与模型映射

玩家模型将全部 23 个（`p0019` 为 26 个）互斥服装/发型 primitive 保留在模型中。静态模型包仍保留旧的 `adventurer` 预设兼容字段，但正式运行时已由 `src/character-appearance.js` 接管可见组；在没有装备覆盖时，基础策略明确标记 `BASE_GROUP_POLICY_SOURCE = web-replica-temporary`，提供：

```text
Hair01, Head, Ears, Robebody, Longskirt, Gloves01, Boots, Mantle
```

其余 `Hair02..06`、`Shortskirt/Legs`、`Body`、`Boots2/3`、`Hood`、`Hands`、`Gloves02/03` 等在基础策略下隐藏。该策略不是 `lookcode.txt` 73 条职业/种族基础预设的合成结果；后者现已确定归档为 19 块（8 职业块 36 条、11 种族/性别块 37 条）并做 `race-gender-base + class-overlay` 的 B 级候选合成，但 `runtimeApplied: false`（`ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED`），尚未覆盖基础外观。源差异如下：

- `p0010` 源模型没有 `Ears`，默认仅显示 7 组。
- `p0019` 额外包含 `Beard01..03`，默认隐藏，共隐藏 18 组。

装备存在时，`deriveCharacterAppearance()` 生成完整 32 槽 lookcode、`visibleGroups`、`weaponAttachments[]` 与 `attachments[]`：装备 primitive 覆盖同槽并替换互斥组；`visibleGroupDetails[]` 携带真实 `selectorTexture`，`world-renderer.js` 为 lookcode 覆盖项替换装备 PNG，基础组继续使用原角色贴图。登录、重连、装备/卸下与连接刷新都会重新派生并广播。`weapon_L/R`、`weapon_2hand`、`weapon_range` 挂到 `Dummy_weapon_l/r`、`Dummy_shield`；E56 的 key `5/6/7/9/10/16/17` 挂到 8 个非武器 `Dummy_*` 挂点并通过探针 10/10。E57 已恢复 `135/189/294/305/307` 的静态几何、纹理与挂点；`weapon_ammo`、控制器运行时求值与未知/条件 key 槽仍保留诊断。

八种族玩家模型映射：

| `raceId` | 种族 | 男性 | 女性 |
| ---: | --- | --- | --- |
| 1 | 蛮族（沃登） | `p0001` | `p0002` |
| 2 | 人类（佩利西安） | `p0004` | `p0005` |
| 3 | 精灵 | `p0007` | `p0008` |
| 4 | 独眼巨人 | `p0010` | `p0010` |
| 5 | 修罗 | `p0014` | `p0014` |
| 6 | 地仙 | `p0016` | `p0016` |
| 7 | 矮人 | `p0019` | `p0019` |
| 8 | 妖精 | `p0023` | `p0023` |

怪物按原 `Mob.model` 数值映射：`model >= 1000` 使用 `m{四位}`，否则使用 `p{四位}`。旧版无 `raceId/classId/genderId` 的占位角色返回 `legacy-profile` 回退；它们仍保留在账号中并可进入，但客户端与工作台都会排在原版角色之后，标注“旧版占位档案 · 无原版外观”，按钮显示“进入旧版档案”，场景内回退 `missing-player-race`，不伪装成原版模型。缺失 Mob 模型也显式记录原因。

## WebGL2 渲染、骨骼蒙皮与相机

`public/character-mesh-format.js` 定义 `gayax-static-mesh-v1`：顶点、法线、UV 为 Base64 小端 `Float32Array`，索引为 `Uint16Array`；解码时校验 schema、有限值、数组长度与索引范围。`public/skeletal-animation.js` 解码 `gayax-kf-skeletal-animation-v1` 动画束并采样 WXYZ 四元数、平移/缩放与骨骼层级。`public/world-renderer.js` 负责：

- 通过白名单 API 异步获取模型包和 PNG，按模型/纹理缓存并限制重试频率；
- 解包后按默认预设筛选部件，再按纹理、Alpha mask/blend、clamp/filter 状态合批；
- 使用 `position + normal + uv` 交错缓冲、索引绘制、Alpha discard/blend、双面与 `gl_FrontFacing` 法线翻转；
- 绑定 `uvec4 aBoneIndices`、`vec4 aBoneWeights` 与每 primitive `paletteRow`，将列主序蒙皮矩阵上传为 WebGL2 `RGBA32F` 纹理，由顶点着色器 `texelFetch` 后计算四权重 GPU 蒙皮；
- 将模型脚尖对齐地面并按方向转向；优先使用真实网格与模型包围高度，只有缺失或失败时绘制代理；
- 通过 `window` 诊断暴露真实/回退数量、模型与纹理 ready 状态，便于浏览器验收；
- WebGL 上下文恢复时重建纹理、模型与地形缓冲。

第三人称相机参数来自原客户端恢复结果并固化在 `public/camera-math.js`：

| 参数 | 默认值 |
| --- | ---: |
| 水平 FOV | 80° |
| 俯仰角 `pitch` | 0.19948 rad |
| 距离 `distance` | 680 |
| 高度偏移 `heightOffset` | 236 |
| 距离范围 | 100–1500 |
| 高度偏移范围 | 50–400 |
| 裁剪面 | near 3 / far 30000 |
| 碰撞安全边距 | 100 |

固定水平 FOV 在所有宽高比下保持横向视野；垂直 FOV 由 `2*atan(tan(hFov/2)/aspect)` 计算。相机从角色上方目标点向期望机位采样真实地形高度，二分定位碰撞点并保持安全距离。世界水平坐标与高度 `(serverX, elevation, serverY)` 映射为 WebGL `(x, elevation, z)`；NIF 的局部坐标 `(x, y, z) -> (x, z, -y)` 是独立的模型轴向转换，两者不混用。

## 角色初始化同步接入

本轮同时把可用的真实建角数据落到服务端与客户端：

- `imports/gayax-character-init.json`（1,292,677 字节，SHA-256 `16ef3c6f3bb8a9087df4a6f78f88af7a828b6160d28b195e108eb3d08bab35f6`）归档 `CharBaseStatus` 八行、64 组种族×职业 HP/MP/SP、默认物品/装备/技能/法术书/0 基快捷栏、阵营关系与 5 个 `CreateLocID`。E58/E57 的 `702f6909...` 仅作历史。
- `CharBaseStatus` 按 `Race` 取值，保留原始 `Realm`；资源公式使用向零整数截断，MP 在最终结果只截断一次。
- 建角接口返回种族、职业、性别、30 点自由属性分配、初始资源预览、6 类来源的默认装备与背包；创建角色在单事务内写入角色、初始化快照与背包，失败整笔回滚。
- 旧占位角色不伪造新字段，`GET /api/characters/:id/initialization` 返回 `initialization: null`。

## API 与入口

- `/`：玩家 3D 客户端。E52 起登录后先进入统一角色名册与 3D 角色舞台（使用 `character-stage.js` 复用 `world-renderer.js` 的真实模型/贴图/蒙皮/持械），再建角实时预览或继续冒险；进入世界后使用 `game-app.js`、`world-renderer.js`、`camera-math.js` 与 `character-mesh-format.js`。详见 [M10-LOGIN-LOBBY-CREATION.md](M10-LOGIN-LOBBY-CREATION.md)。
- `/workbench`：原版数据工作台与归档页面，不是玩家大厅；除地形、底图、TOB、七系统资料与初始化归档外，直接展示“原版角色与怪物模型贴图”区，包括 95 角色/怪物与 106 模型包概览、273,947 三角形、158 张 PNG、4 张原版贴图抽样和 95 行模型/贴图链接表。
- `GET/HEAD /api/character-assets/manifest`：模型、纹理、统计、证据与限制索引。
- `GET/HEAD /api/character-assets/models/p0001.json`：默认玩家包解析为 `p0001-hq.json`；也支持显式 `p0001-hq.json`/`p0001-mq.json` 与 `mXXXX.json`。
- `GET/HEAD /api/character-assets/textures/p0001_00.png`：白名单 PNG；仅匹配 `[pm]\d{4}_\d{2}.png` 且文件必须位于归档纹理目录。
- 以上资源端点为公开只读静态资产；建角选项、初始化归档与角色初始化仍要求登录会话。
- 模型命名、扩展名、编码路径穿越、NUL 与不存在资源均返回 404，不开放任意 `imports` 静态目录。

## 浏览器验收

### 临时库专项冒烟

使用临时 SQLite 与 Playwright/Chromium 实机运行正式页面：

| 场景 | 结果 | 证据 |
| --- | --- | --- |
| Zone 120 | 78 个实体全部真实渲染，`real=78, fallback=0`；`p0001:58 / p0002:16 / p0014:2 / p0019:2`，12 张纹理 ready | `output/playwright/character-zone120-front.png`、`character-zone120-back.png` |
| Zone 410 | 玩家 `p0001-hq` 真实渲染，`real=1, fallback=0`，3 张纹理 ready | `output/playwright/character-zone410-terrain.png` |
| Zone 299 | 场景中 `m1001` 10 个；总计 121 个角色/怪物全部真实渲染，31 张纹理 ready，50 次资源请求均 200 | `output/playwright/character-zone299-m1001-approach.png`、`character-zone299-m1001-closeup.png`、`character-zone299-m1001-closeup-crop.png` |

三个场景均未观察到控制台错误或失败资源请求；目视可见玩家发丝/皮肤/衣袍/披风与 `m1001` 躯干贴图，不再是纯色代理模型。Zone 120 的 NPC 密度和多个人物集中在同一区域来自原刷点数据；NPC 仍需使用模板模型与默认外观，尚未读取装备外观覆盖。

### M9 装备外观增量验收

`output/playwright/m9-appearance-probe-report.json` 为 `status: passed`：对 `demo_player` 的真实角色 `星辉旅者` 依次卸下胸甲、腿甲与鞋并恢复，150×340 区域出现 5,730 像素变化（动画控制组 3,329），橙色护甲像素 `1,387 → 62 → 1,397`；`/api/appearance-assets/textures/0014.png` 返回 200。当次场景 75/75 真实模型、`fallback=0`、`animationErrors={}`，控制台/页面/网络错误均为 0。截图见 `m9-appearance-equipped.png`、`m9-appearance-unequipped.png`、`m9-appearance-restored.png`。

### M8 骨骼动画增量验收

`output/playwright/m8-animation-report.json` / `.md` 为 **9/9 断言通过**：Zone 199 最终场景 86/86 真实模型、86 个动画实体、`fallback=0`、`animationErrors={}`，覆盖待机、移动、普通攻击、施法、受击与死亡；隐藏真实角色绘制后模型区域变化 261,373/360,000 像素（72.6%）。工作台动画归档与三国出生专项为 **6/6 断言通过**。M8 曾把整个 `pose` 对象误传给调色板函数并静默吞错，导致零矩阵顶点塌缩；修复为由 `updateActorPaletteTexture()` 将完整 `pose` 交给 `fillActorPaletteData()`，helper 显式校验并读取 `pose.worldMatrices`，同时暴露 `animationErrors`，详见 [M8-SKINNING-ANIMATION.md](M8-SKINNING-ANIMATION.md)。

### M10 3D 舞台、建角预览与三国起点（E52）

- `GET /api/characters/:id/stage` 在认证与归属隔离下返回 `{ character, appearance, world }`；`appearance` 由当前真实背包与穿戴派生，卸装后刷新即移除对应挂骨。
- 建角预览通过 `POST /api/character-preview` 返回真实默认装备、`origin` 与所选新手村的 `stageWorld`；建角 `starterVillageId` 可选，未传按种族 `Realm` 推荐，显式传入可覆盖三国任一村，实际出生关系保留于 `initial_state_json.origin`。
- 3D 舞台复用 `createWorldRenderer` 的真实 NIF 蒙皮、KF 待机、装备贴图与武器/盾牌挂骨，支持拖拽旋转、滚轮/按钮缩放、双击复位、响应式、WebGL 上下文恢复、异步旧请求防覆盖和 `dispose()`；为突出人物只保留 `terrain-only` 地形背景，不代表原版大厅 UI 1:1。
- E52 最终验收已完成 `character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**；最终 `client-entry-flow` Chromium **14/14**（脚本 mtime `2026-12-16 14:31:00`、报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`），两处交互修复后新增 `createdCharacterResetsManualStarterAndRefreshesPreview`、`duplicateEntryClickOpensOnlyOneTicket`，并包含 `femaleMageLegUnderlayAndOutfitOverlayRemainVisible` 与 base skin underlay + appearance overlay 修复（预览 `1343/2829`、大厅 `1407/4221`、背景 `0`；浏览器/页面/请求/HTTP≥400 错误均 0）；最终全量 Node（`--test-concurrency=2`，`duration_ms=155236.3944`）为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 为外部 VMDK 描述符 `1887 B` 漂移（期望 `1909 B`），本轮未主动修改 VMDK。

### 主线 `3000` 修复后复验

在补齐演示账号原版角色可见性与工作台模型贴图展示后，由 `output/playwright/main-port-fixed-qa.mjs` 在重启后的 `3000` 服务重新执行桌面端与 390×844 移动端验收，`output/playwright/main-port-fixed-report.json`（E49 复跑身份 76,061 B / SHA-256 `17F5FBEE8424C205B9A48EE8457E2A5D83C58B12C7719E1048C5BD8F8DC54ED1`）中 **9/9 断言通过**。该报告只代表 E52 前的旧入口基线，E52 新统一名册/3D 舞台另由新版 `client-entry-flow` 报告验收：

- 角色与默认选择（E52 前历史）：当时 `demo_player` 的 `星辉旅者`（id=6，Zone 120、精灵女法师、`p0008-hq`）在旧 `/` 与 `/workbench` 默认选中 Zone 120；该“默认选中 Zone 120 大厅”口径已由 E52 取代。现行 `/` 为统一角色名册，`/workbench` 仅为归档，3D 舞台按角色当前最后世界加载；旧档案仍保留并显式标注/回退。
- 建角上限：`src/db.js` 仅统计 `initial_state_json IS NOT NULL` 的原版角色，旧占位档案不再占用 3 个新角色名额。
- 演示角色进入 Zone 120：`星辉旅者` 使用 `p0008-hq`（23 primitive、6 batches、6,252 三角形），桌面端 `76/76` 真实渲染、`fallback=0`、`byModel.p0008=1`、32 张纹理 ready；390×844 移动端为 `72/72` 真实渲染、`fallback=0`、32 张纹理。
- Zone 299：`m1001` 10 个且全部真实，全场可见实体 `117/117` 真实模型、`fallback=0`、72 张纹理 ready；可见实体数随加权刷点与位置裁剪浮动。
- `/workbench`：新增“原版角色与怪物模型贴图”区，状态为 `95 角色/怪物 · 106 模型包 · 95 动画束`；概览含 273,947 三角形、158 张可服务 PNG、基础纹理缺失 0；4 张原版贴图抽样（`p0001_00.png`、`p0002_00.png`、`m1001_00.png`、`m1038_00.png`）全部加载为 256×256；索引表共 95 行并带模型/贴图链接。
- 桌面端与移动端均无控制台错误、失败请求或失败资源响应；移动端大厅、游戏与工作台均无横向溢出。
- 截图证据：`output/playwright/main-port-fixed-demo-star.png`、`main-port-fixed-workbench-assets.png`、`main-port-fixed-mob-m1001.png`、`main-port-fixed-mobile-star.png`、`main-port-fixed-mobile-workbench-assets.png`。

## 自动化验证

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
npm run import:character-init
npm run import:character-assets
npm run import:character-animations
npm test
```

外观/武器定向 6 个测试文件 **30/30 通过**（`weapon-attachments` 5、`appearance` 9、`appearance-assets` 4、`appearance-assets-api` 1、`character-appearance` 7、`multiplayer` 4），另列 `world-renderer` **16/16**、`dynamic-color-rendering` **4/4**；新拓扑原版静态门模型 Chromium **9/9**、实体门 **7/7**。E44 **42 文件 220/220**、技能分类轮 **48 文件 248/248**、E48 **49 文件 254/254**、E49 **51 文件 274/274** 均作历史；E51 **61 文件 327/327** 为前一完整基线。E52 最终验收已完成服务端定向 **16/16**、扩展后端回归 **29/29**、`character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**、`client-entry-flow` Chromium **14/14** 与全量 Node **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**（`--test-concurrency=2`，`duration_ms=155236.3944`；唯一失败 `zoning-points.test.js:106` 为外部 VMDK 描述符 `1887 B` 漂移，本轮未主动修改 VMDK）。工作台装备外观归档专项 **6/6**，展示 248 NIF/112 PNG、4 张真实贴图、4 个 NIF 样本与 360 行索引；动态染色 **7/7**、武器/盾牌骨架挂接 **10/10**、工作台 M8 **6/6** 为独立基线；新拓扑三村陈设 **11/11**、三国逐村 **7/7**、工作台归档 **12/12**、技能证据 **12/12**、主线修复 **9/9** 均按 E48/E49 历史基线保留。M4 当时新增重点继续包含在回归中：

- 浏览器网格契约确定性编解码与 Y-up 变换；
- `p0001`、`m1001`、`m1099` NIF 解析以及坏文件/坏引用拒绝；
- 2,176 个 KF 的格式/统计、95 个动画束、骨骼/调色板与 `fillActorPaletteData` 真实矩阵写入；
- 106 NIF、158 PNG、163 DDS 全量哈希与 106 模型逐包解码/法线/索引/贴图映射；
- 法线逆转置与面绕序一致、`m1038` NaN 剔除、DDS DXT5 回退；
- 玩家默认 8 部件及 `p0010/p0019` 差异；
- 32 槽 lookcode、实例颜色覆盖、22 视觉槽/26 预设/3 色表、73 条/19 块候选基础预设与 `runtimeApplied: false` 诊断、装备派生与互斥组覆盖、248 NIF/112 PNG 闭包、资源白名单及片元着色器动态颜色乘法近似；
- 武器/盾牌 `weaponAttachments[]` 挂点、真实装备网格包、`p0001` idle/attack 姿态矩阵、透明附件排序、网格 HTTP 路由及 400/404/422 语义；
- 按角色可见组过滤、真实装备 PNG 绑定、装备/卸下广播、他人快照与重连持久化；
- 模型/贴图清单、GET/HEAD、PNG 签名、路径穿越拒绝；
- 八族/性别与怪物模型映射、Alpha 兼容、真实模型包合批、模型矩阵；
- 相机默认参数、固定水平 FOV、透视投影与地形碰撞；
- 建角选项、初始化预览、默认物品/装备、事务回滚与旧角色识别。

## 尚未完成

1. 把 7 类核心动作之外的浏览器动作选择、原版 TBC/二次插值器、缺失动作语义与更多表情/技能动作补齐；当前运行时在关键姿态间做线性/球面近似。
2. 完成剩余附件边界：补证 `weapon_ammo` 挂点与逐武器局部轴向/偏移的原版参考帧，求值 `NiPathController` / `NiUVController` / `NiAlphaController`，并处理非武器 key 槽条件分支；当前 248/248 装备 NIF 已可解析，`135/189/294/305/307` 的静态几何、纹理与挂点已恢复，不再把全部 `model >= 100` 视为未挂接。
3. 动态染色原版精确混合语义尚未闭合：后续 E43/M9 已将非零颜色索引按 `gpu-multiply-approximation` 接入片元着色器；原版 `replace/multiply/diffuse` 精确混合、索引 0 清除语义与材质参数组合仍待确认（`DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`）。
4. `TObjects` 已全量归档（28 个 GRS、5,029 个条目），三村 25 个临时陈设已真实绘入 WebGL 并通过 `village-props` 11/11（`collisionApplied=false`、`blocksMovement=false`）；但还需闭合 `look_model/look_texture → TObjects` 装备资源链 join、将对应资源纳入换装渲染；确认零值槽回退/清除语义，再把已归档并候选合成的 `lookcode.txt` 基础预设应用到渲染；补齐 key 槽 0/1/2/16、`b0/bit8/params` 等未决分支。
5. 实现 NPC 装备外观覆盖；当前 NPC 使用模板模型与默认基础策略，尚未由 NPC 配置切换装备外观。

M10 的 3D 大厅与建角预览已复用角色/怪物资产管线；其只保留 `terrain-only` 地形背景，动作为 KF 待机，机位/灯光/布局与现代认证/API/WebSocket 均为 `web-replica-temporary`，完整入世握手与外观滑条逐项映射仍未采集。旧版 `legacy-web-profile` 档案继续保留并可进入、以明确标签和诊断回退呈现，是兼容旧存档的设计，不伪装原版初始化或原版外观；其他地图/战斗边界见 [SYSTEMS-REFERENCE.md](SYSTEMS-REFERENCE.md) 与 [M10-LOGIN-LOBBY-CREATION.md](M10-LOGIN-LOBBY-CREATION.md)。
