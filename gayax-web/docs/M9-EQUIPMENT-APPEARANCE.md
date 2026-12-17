# M9 · E40/M9/E44/E56/E57/E60 装备外观协议落地：真实轮廓/贴图、动态颜色近似与武器盾牌骨架挂接

> **E60 / R-052 现行增量（2026-12-17）**：`gayax-appearance-assets.json` 刷新为 **358,238 B / `6c82c827bc1597417844a838ccd81368314b2079738ce87397a928244490b646`**，manifest 为 **297,435 B / `a013aa98212f6acd11c155480771c198ff2ecc3b60b91f7595e58c731ede393c`**；E59 的 `347,874 B` 与 `285,651 B` 归档身份按历史阅读。控制器运行时与 5 个网格包对 `135/189/294/305/307` 的关键帧、Path/UV/Alpha 与动态 Billboard 求值，34 个 Billboard 平面不再被跳过（`skippedBillboardShapes=0`）；`item_png.grs / item_dds.grs` 导出 **14** 张原生 NIF 纹理，5 个网格包共引用 **8** 张且全部 API 可访问。R046 浏览器实际装备 `135/189` 并请求 `0135_00/01`、`0189_00` 共 **3** 张；`294/305/307` 仅通过网格包 HTTP 解码与单测验证，浏览器尚未实装。R046 恢复装备探针现为 **12/12** 断言全 `true`（E59 `10/10` 为历史）：baseline→节锤 `19,271/7,449`、baseline→圆月盾 `4,268/2,806`、卸下对 baseline `0/0`，错误 `0`。保留边界为 `294/305/307` 浏览器闭环、`weapon_ammo`、Path 仅平移且无 bank/roll、Billboard mode `2–5` 全向近似、内嵌 `NiPixelData`、逐件轴向/尺度、`TObjects` join、基础预设 `runtimeApplied: false` 与精确颜色混合。详见 [R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。
>
> 后文 E59/E57 中“跳过 34 个 Billboard 平面”“控制器运行时未求值”“R046 10/10”与 `495 tests` 均按历史状态阅读，现行状态以本段与 [R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md) 为准。

## 结论

E40 已恢复的装备外观协议已从“仅归档”推进到可在 `gayax-web` 真实运行的状态，并在 E43/E44 补齐 GPU 乘法近似染色与武器/盾牌骨架挂接：

- 从原客户端 `Resource/item.grs`、`Resource/textures_png.grs` 与 `Resource/textures_dds.grs` 导入 **248 个 Item 外观 NIF、112 张 PNG**，覆盖 E40 lookcode、角色建角默认装备与全部 11,761 条 Item 的外观引用。
- 248 个 NIF 共 **2,488,775 B**，E57 启用 6 类控制器/数据块解析后 **248 个全部可解析、0 个 unsupported**（`135 / 189 / 294 / 305 / 307` 已恢复静态几何）；112 张 PNG 共 **10,262,521 B**，其中 4 张由 DXT5 DDS 派生（`136 / 137 / 138 / 139`）；原包仍缺纹理仅 `121 / 126`。
- `src/appearance.js` 实现 32-bit lookcode 编解码、实例颜色覆盖、32 槽数组、22 视觉槽、26 项 primitive 预设、主动武器组、三套动态颜色表与武器挂点规则；`src/character-appearance.js` 从在线库存真实装备派生 32 槽 lookcode、可见组、装备纹理选择器、`weaponAttachments[]`、颜色与未决诊断。
- `lookcode.txt` 73 条记录已进一步确定归档为 **19 个块**（8 职业块 36 条、11 种族/性别块 37 条），并实现 `race-gender-base + class-overlay` 的 B 级候选合成；该候选随 `appearance.baseLookcodePreset` 输出诊断，但 `runtimeApplied: false`，尚未覆盖当前可见部件。
- `src/realtime.js` 在登录、重连、装备、卸下与刷新连接时重算并广播 `appearance`；`public/world-renderer.js` 保留玩家全部命名 primitive，按角色 `appearance.visibleGroups` 精确过滤，在装备槽对应的 primitive 上绑定真实装备 PNG，并把 `weapon_L/R`、`weapon_2hand`、`weapon_range` 的真实 `item.grs` NIF 经 GPU 静态网格与角色姿态骨骼矩阵 `actorModel * boneWeb` 挂到 `Dummy_weapon_l/r`、`Dummy_shield`。挂点、局部轴向与不添加伪造偏移的策略明确标为 `web-replica-temporary` / `B-inferred`；11 个含 alpha blend/mask 的武器网格进入附件透明批次，并按附件实际世界位置参与排序。
- `public/world-renderer.js` 的 `resolveActorDynamicColors()` 仅接受已解析的非零颜色索引并映射可见组；`drawCharacterModelPass()` 为每个 subPrimitive 上传 `uDynamicColor`，片元着色器在光照前计算 `texel.rgb * uDynamicColor`（默认白色 `[1,1,1]`），规则源标记 `web-replica-temporary`、混合模式标记 `gpu-multiply-approximation`。E43 动态染色 Chromium 探针 **7/7** 已证实该乘法近似进入真实像素链路。
- 正式游戏已用真实装备验证：卸下胸甲、腿甲、鞋后，角色轮廓与橙色护甲像素明显变化，复装后恢复；`m9-appearance-probe` 报告 `fallback=0`、`animationErrors={}`，控制台、页面与网络错误均为 0。
- `/workbench`“原版装备外观与换装协议”归档区展示资源闭包、32→22 槽、26 项 primitive 预设、3 组主动武器、3 套动态颜色表、5 条已接入链路（含 GPU 乘法近似染色与武器/盾牌骨架挂接）、6 项显式 `unresolved`、4 张真实装备贴图预览、4 个 NIF 样本与 360 行完整索引；协议与 E44 挂接边界文案同步后重跑 Chromium 专项 6/6 通过，桌面 1440×900 与移动端 390×844 均无溢出和错误。

**当前实现是“装备驱动的真实 primitive 轮廓 + 真实装备 PNG 替换 + 32 槽 lookcode/实例颜色同步 + 非零颜色索引的 GPU 乘法近似 + 武器/盾牌与 8 个非武器挂点骨架挂接 + 5 个恢复模型控制器运行时求值”，不是完整原版换装或原版精确染色。** `weapon_L/R`、`weapon_2hand`、`weapon_range` 与 key `5/6/7/9/10/16/17` 的附件已挂接，248/248 NIF 可解析；E60 通过 `nif-controller-runtime` 动态求值 Path/UV/Alpha/Billboard，34 个 Billboard 平面不再被跳过（`skippedBillboardShapes=0`），R046 **12/12**，节锤/圆月盾均经真实 API、GPU 与像素链路；原生纹理导出 14 张，5 个网格包引用 8 张且 API 可访问，浏览器实际请求 3 张，`294/305/307` 仅网格包/单测验证。仍保留 `294/305/307` 浏览器闭环、`weapon_ammo`、Path 仅平移且无 bank/roll、Billboard mode `2–5` 全向近似、内嵌 `NiPixelData`、未知/条件 key 槽、逐件轴向/尺度、`TObjects` join、`lookcode.txt` 基础预设最终合并与精确颜色混合边界（`DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`）。

> **E59 / C46 历史增量（2026-12-17）**：刷新依赖后的 `gayax-character-init.json`（1,292,677 B / `16ef3c6f3bb8a9087df4a6f78f88af7a828b6160d28b195e108eb3d08bab35f6`）、E59 当轮 `gayax-appearance-assets.json`（347,874 B / `ebea7871a64bb063f385ce69de8cc5be02c11cb9df23d54660ee3f61bdca973d`）与 manifest（285,651 B / `fe6f84eba97d53d71b1c880847bdf94fa40c4f7ceea902199834527cdae1ccf`）继续为 **248/248 NIF 可解析、0 unsupported**。E59 装备近景 **8/8**（baseline→focused `264,909/119,713`、focused→reset `263,878/119,280`、baseline→reset drift `1,796/442`），R-046 恢复装备探针 **10/10**（节锤 `9,662/3,479`、圆月盾 `9,471/6,053`、drift `0/0`）；报告身份见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md)。E59 全量 Node **495 tests / 494 pass / 1 fail**（`duration_ms=158476.7236`）；E57 的 `453/452/1` 与 M9 附件探针 **10/10** 均作历史。

> **E56 / R-046 历史增量（2026-12-16）**：key `5/6/7/9/10/16/17` 已映射 8 个 `Dummy_*` 非武器挂点并进入统一姿态骨骼管线；角色、保证穿戴掉落的人形怪与 3D 舞台均派生、等待并统计数据附件。浏览器真实 API 装备/卸下 7 件物品覆盖全部 8 个挂点，**10/10** 通过：GPU 附件数基础 `2` → 穿戴 `10` → 卸下 `2` → 复装 `10`，`attachmentLoading=0`、`attachmentErrors={}`、`fallback=0`；基础→穿戴 13,138/7,884 像素变化，穿戴→卸下 12,818/7,877，基础→卸下漂移 972/234，卸下→复装 8,788/6,388。Zone 499 带就绪附件的战斗人形 actor `1,540 → 1,635`，新增 3,270 条就绪附件；10 个无附件角色保留诊断。E55 overlay 基线（橙色护甲 `1,406 → 147 → 1,404`、`9 actors / 28 layers / 28 draw calls`）继续有效。详见 [R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md](R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md)。

> **E57 / R-046 历史增量（2026-12-17）**：`APPEARANCE_NIF_PARSE_OPTIONS` 启用 `NiAlphaController / NiFloatData / NiPathController / NiPosData / NiUVController / NiUVData`，`src/appearance.js` 清空 `UNSUPPORTED_EQUIPMENT_NIF_MODEL_IDS`。248/248 NIF 可解析，归档 2,568 blocks / 356 shapes / 46,069 vertices / 51,522 triangles；恢复模型 `135=15/168/188`、`189=4/238/360`、`294=13/203/206`、`305=9/392/620`、`307=13/360/592`（shapes/vertices/triangles）。M9 附件探针复跑 **10/10**（GPU `2 → 10 → 2 → 10`，JSON 211,417 B / `727063ed02ef44bb40f57bd4632df158bd26f2a7a54569fea5cfb48b6945d8c2`，MD 1,502 B / `e3aabe29b522efce4fd951650f482013936c29fb8ceacd2ff6ced6b8672c853b`）；新 `r046-recovered-equipment-probe.mjs` **10/10**，节锤（1039 / model 135 / texture 49 / `Dummy_weapon_r`）与圆月盾（1073 / model 189 / texture 55 / `Dummy_shield`）经真实 API 进入 GPU 与像素变化，报告 JSON 159,964 B / `867e43e98e440ff5c9353372fa616516ac18f6ad46e7226f180bf3d6cf1367b0`，MD 1,513 B / `fbfa018ed7ce50cd6712191ed852c15ade2a38d678936e692fee819f80426a63`。静态几何、纹理与挂点已恢复；路径/UV/Alpha 控制器运行时求值仍未实现。

## 1. 输入、产物与确定性

### 1.1 源包

| 源包 | 字节数 | SHA-256 | 条目数 |
| --- | ---: | --- | ---: |
| `Resource/item.grs` | 3,512,440 | `e3a10f43de5156b28f2842d254bb1f3689ffd96eab926f32d439179c5ebb177d` | 325 |
| `Resource/textures_png.grs` | 11,109,870 | `b8e8f4d8850283bd231fa52c7e4a5c9282e2c1f391eb4ecc05d6a8d2c23ddbad` | 169 |
| `Resource/textures_dds.grs` | 21,371,470 | `44ddf13af50c5abe00f77e09dd741ab241a222708f56951afa4895b93dafd6ef` | 173 |

只导出四位数规范路径 `/NNNN.NIF` 与 `/NNNN.png`；同号三位别名写入清单的忽略记录，不冒充规范路径。NIF 内部 base texture 引用不是装备外观的唯一像素来源，运行时会按 lookcode 的 8-bit 纹理 ID 选择对应装备 PNG。

### 1.2 归档产物

| 产物 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-appearance-assets.json` | 347,874 | `ebea7871a64bb063f385ce69de8cc5be02c11cb9df23d54660ee3f61bdca973d` |
| `imports/gayax-appearance-assets.manifest.json` | 285,651 | `fe6f84eba97d53d71b1c880847bdf94fa40c4f7ceea902199834527cd6ae1ccf` |
| `imports/gayax-lookcode-presets.json` | 51,529 | `c0f261a5e6abdd277a40e4c6c828217de5ed7c85cd15e9cca5fea04c0444129a` |
| `imports/gayax-lookcode-presets.manifest.json` | 458 | `5431cfada641f7a257cefa83c089540c034bd9d6167144793b9422aa419a797d` |

目录内容：

```text
imports/gayax-appearance-assets/
  nif/       248 个 Item 外观 NIF
  textures/  112 张装备外观 PNG
```

资源闭包统计：

| 集合 | Item NIF 引用 | 纹理引用 | 缺失 |
| --- | ---: | ---: | --- |
| E40 `lookcode` | 11 | 25 | 0 |
| 建角默认装备 | 4 个规范模型 ID（另 3 个默认装备补充 ID） | 13（另 1 个补充纹理 ID） | 0 |
| 全部 Item 非零 `look` | 248（加 16 个 primitive 选择器） | 114 个引用中出现 112 个可用 PNG | 仅 `121 / 126` |

NIF 解析摘要覆盖 2,568 个块、356 个 shape、46,069 个顶点与 51,522 个三角形。`135 / 189 / 294 / 305 / 307` 五个控制器模型均已恢复静态几何；其路径、UV、Alpha 控制器关键帧尚未在运行时求值。

## 2. 纯数据与协议解析

`src/appearance.js` 的规则源固定为 `gayax-client+zoned-e40`，提供：

- `encodeLookcode()` / `decodeLookcode()`：严格校验 feature、objectColor、transition、sound、effect、texture、model 位段；实例颜色 `1..63` 只覆盖 bits `2..7`，0 保持基值，非法值显式告警。
- `buildEquipmentLookcodes()`：把在线装备条目映射到 32 槽；支持 22-bit Item 槽掩码推断，显式报告未知 Item、非法槽、重复槽、主动武器冲突与无效实例颜色；返回数组为独立副本。
- `resolveAppearance()`：按客户端行为只解析前 22 个视觉槽；`<100` 查 primitive 预设，`>=100` 生成 Item NIF 选择器，并把武器槽选择器写入 `weaponAttachments[]`、把非武器 key 槽写入 `attachments[]`；保留 32 槽原值，索引 `22..31` 非零不会静默截断。
- 三套动态颜色表完整保留 RGB/hex 与槽归属：`hairBeard33`（33 条，槽 1/4）、`body65`（65 条，槽 0/2/3/5..20）、`slot21_17`（17 条，槽 21）。
- 对 `b0`、bit 8、effect/sound、`TObjects` join、key 槽 0/1/2/16、颜色索引 0 语义与保留槽统一输出 `unresolved` 条目，不伪造最终资源路径。

`src/lookcode-presets.js` 读取 `imports/gayax-lookcode-presets.json`，将 `lookcode.txt` 分为 8 个职业块（记录数 `7/5/7/5/6/6/0/0`；盗贼与吟游诗人只有标题、0 条记录）与 11 个种族/性别块（其中 6 个性别/种族块共 22 条，各块记录数为 `8/8/6`；5 个 B 中性块共 15 条，各块记录数为 `2/2/4/3/4`，合计 37 条）。`buildBaseLookcodePreset()` 先取种族/性别块，再由职业块的非零槽覆盖，输出 32 槽数组、逐槽来源追踪与颜色解码；性别缺失时允许显式 `neutral-b-fallback`，无效组合与零记录职业保留告警。该合成规则是 **B-推断**，尚非原客户端最终合并算法。

## 3. 角色外观派生、同步与渲染

`src/character-appearance.js::deriveCharacterAppearance()` 接收角色与在线库存：

- 从 `equipped_slot`、`item_key` 与 `instance_color` 构建装备输入，生成完整 32 槽 lookcode、`activeWeapon` 与主动武器组。
- 以明确的 `web-replica-temporary` 基础组策略提供默认外形：
  `1 Hair01, 2 Head, 3 Ears, 9 Robebody, 10 Longskirt, 12 Gloves01, 15 Boots, 19 Mantle`。
  当前可见部件仍来自这一 Web 临时策略；`baseLookcodePreset` 虽已附带候选 32 槽数组，但明确 `runtimeApplied: false`、`notAppliedReason: ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED`，并输出 `LOOKCODE_BASE_PRESET_NOT_APPLIED_TO_RENDER`，不会静默替换基础外观。
- 装备 primitive 覆盖同槽并替换互斥组：`Body/Robebody`、`Legs/Longskirt/Shortskirt`、`Gloves01/02/03`、`Boots/Boots2/Boots3`；`visibleGroupDetails[]` 同时携带 `group`、`selectorModel` 与真实 `selectorTexture`。
- `weaponAttachments[]` 携带物品、`targetBoneName`、`targetBoneSource`、`selectorModel` / `selectorTexture`、`meshUrl`、`textureUrl`、`visible`、`webRenderReady` 与 `notRenderedReason`。槽 0 默认目标为 `Dummy_weapon_l`，但 `item.weaponType=shield` 时覆盖为 `Dummy_shield`；槽 1/2/3 指向 `Dummy_weapon_r`；槽 4 `weapon_ammo` 无确定挂点，保留 `WEAPON_ATTACHMENT_BONE_UNRESOLVED`。规则来源统一标 `web-replica-temporary`、`bindingCertainty: B-inferred`。
- `attachments[]` 输出非武器 key 槽选择器与目标视觉槽；E56 中 key `5/6/7/9/10/16/17` 具备已确认 Dummy 目标、资源 URL 与 `webRenderReady: true`，未知/条件分支或不可解析资源继续输出精确诊断，避免误绑到服装 primitive；`colors` 输出可查得的 RGB，其中已解析的非零索引会随可见组映射进入 WebGL 片元着色器按 `gpu-multiply-approximation` 做乘法近似染色，索引 0 的清除语义与精确混合规则仍未闭合。
- E55/E56 将 `model=0 || texture=0` 的 817 条装备分类为 `ITEM_LOOK_HAS_NO_GEOMETRY`：`visual-slot-missing-geometry` 137 条、`attribute-only-accessory` 679 条、`non-visual-slot` 1 条；不伪造几何，同时把资源闭合且 `visible && webRenderReady` 的非武器附件接入统一姿态骨骼绘制。

`src/realtime.js` 在以下时机调用派生函数并把 `appearance` 写入自身、快照与广播载荷：入场、重连、`refreshConnectionCombat()`、装备/卸下和位置/连接刷新。装备或卸下成功后，服务端先推送 `player.updated`，再立即广播 `world.snapshot`；断线重连会从持久化库存重新派生。

`public/world-renderer.js`：

- `buildCharacterModelRenderData(..., { includeAllPrimitives: true })` 保留玩家全部命名 primitive，记录每个 subPrimitive 的 `group/name`；旧默认行为仍保留 8 部件兼容。
- `resolveActorVisibleGroups()` 按角色 `appearance.visibleGroups` 选择实际绘制组；旧版档案或缺少 `appearance` 的实体沿用旧预设计算。
- `resolveActorAppearanceTextures()` 只为 lookcode 覆盖项解析装备 PNG，基础默认组继续使用原角色贴图；同组多 subPrimitive 共享缓存模型与 GPU 缓冲。
- 绘制时按组过滤并按 `selectorTexture` 绑定 `/api/appearance-assets/textures/NNNN.png`；预加载列表覆盖装备外观贴图。
- E55 修复：装备 overlay 使用独立 alpha 状态进入透明 pass，不再继承基础身体 mask；可见/视锥内的 overlay candidate 按需请求贴图并等待加载，报告中 `appearanceOverlayRequestedActors=2`、`RequestedLayers=10`、实际 `Actors=2 / Layers=10 / DrawCalls=10`。
- `resolveActorWeaponAttachments()` 只保留 `visible && webRenderReady` 且有人形骨架挂点的条目；`requestEquipmentMesh()` 通过 `/api/appearance-assets/meshes/NNNN.json?texture=NNNN` 获取并缓存 `gayax-equipment-mesh-package-v1`，上传为独立 GPU 静态网格，并在渲染统计中记录 `attachmentActors`、`attachmentMeshes`、`attachmentLoading`、`attachmentErrors` 与 `attachmentBones`。
- `buildWeaponAttachmentMatrix()` 读取当前动画姿态的 `pose.worldMatrices`，把 NIF 行矩阵转换为 WebGL 矩阵后执行 `actorModel * boneWeb`；`p0001-hq` 的 idle/attack 已验证 `Dummy_weapon_r` 与 `Dummy_shield` 随姿态变化。`Dummy_weapon_l/r` 自带 `scale=1.4`、`Dummy_shield` 为 `1.0`，矩阵直接包含缩放，不重复叠加或添加伪造局部偏移。
- 角色本体与已就绪附件分开入队；普通 pass 之后，含 alpha blend 的附件按变换后的网格中心到相机距离排序进入透明 pass，避免武器/盾牌与角色本体透明批次错序。
- `resolveActorDynamicColors()` 跳过未解析、越界、`index === 0` 或清除语义未决项，仅把有效非零 RGB 映射到可见组；绘制时为每个 subPrimitive 设置 `uDynamicColor`，缺省使用 `[1,1,1]`，片元着色器按 `texel.rgb * uDynamicColor` 在光照前近似着色。该路径明确是 `web-replica-temporary` 的 `gpu-multiply-approximation`，不冒充原版精确混合。

## 4. 服务端静态资源端点

`src/server.js` 新增公开只读白名单端点，沿用 `imports` 路径边界校验：

- `GET /api/appearance-assets/manifest`：返回来源、统计、引用集合、NIF/纹理摘要，以及 `protocol`（32→22 槽、26 项 primitive 预设、3 组主动武器、3 套颜色表、基础预设归档与 `webIntegration.connected/unresolved` 边界）和 `baseLookcodePresets`（73 条/19 块、B 级候选、`runtimeApplied: false`）。
- `GET|HEAD /api/appearance-assets/nifs/:id.nif`：匹配 `\d{1,4}`，返回已归档二进制；不存在、非法 ID 或路径穿越返回 404。
- `GET|HEAD /api/appearance-assets/textures/:id.png`：匹配 `\d{1,4}`，校验 PNG 文件，不开放任意目录。
- `GET|HEAD /api/appearance-assets/meshes/:id.json?texture=NNNN`：匹配 `\d{1,4}` 模型 ID，`texture` 缺省为 `1` 且必须解析为 `1..255` 的整数；200 返回 `gayax-equipment-mesh-package-v1` 网格包，非法 texture 返回 `400 APPEARANCE_MESH_TEXTURE_INVALID`，缺失模型返回 `404 APPEARANCE_MESH_NOT_FOUND`，422 `APPEARANCE_MESH_UNSUPPORTED` 仅作为未来解析失败保留语义；当前 248/248 模型均可解析。

## 5. 工作台归档与自动化验收

### 5.1 工作台 E40/M9 归档

- 页面区块直接读取 `/api/appearance-assets/manifest` 与 `protocol` 摘要。E59 历史 manifest 为 **248 NIF / 112 PNG、248/248 可解析、0 unsupported**、4 张 DDS 派生、缺失纹理 `121/126`，该解析口径在 E60 沿用；旧 E56 Chromium 报告的 243 可解析 / 5 个原样保留读数仅作历史，不能再当作当前解析状态。
- 协议区展示 22 个视觉槽、0–25 共 26 项 primitive 预设、3 组主动武器、3 套动态颜色表、`lookcode.txt` 73 条/19 块（36 职业 + 37 种族性别）和组合规则 `race-gender-base-then-class-overlay`；基础策略明确标记 `web-replica-temporary`。
- 已接入与未闭合边界分栏显示：5 条已接入（真实 primitive 轮廓、真实装备贴图、32 槽 lookcode/主动武器组同步、动态颜色表/实例覆盖与 GPU 乘法近似、武器/盾牌与已确认的 8 个非武器 NIF 骨架挂接），6 项 `unresolved`（未映射/条件 key 槽附件 `ITEM_KEY_ATTACHMENT_NOT_RENDERED`、原版动态颜色精确混合（`DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`）、`TObjects` join、基础预设合并、服务类/特殊 NPC 完整换装、条件 key 槽与 `b0/bit8/effect/sound`）。
- 归档区包含 4 张真实装备贴图预览（`0004.png` 128×256、`0037.png` 256×256、`0105.png` 256×256、DDS 派生的 `0136.png` 256×512）、4 个真实 NIF 样本（`0108/0116/0130/0138`）与 **360 行** NIF/PNG 完整索引。
- `output/playwright/workbench-appearance-report.json` / `.md` 为 **6/6 断言通过**（E56 历史 UI 报告）：归档数字与样本、基础预设未应用显式状态、完整索引与边界、4 张贴图加载、桌面/移动端无溢出、浏览器与服务端无错误；报告当时桌面与移动端显示 `connectedItems=5`、`unresolvedItems=6`，以及 243 可解析 / 5 原样保留。E59 历史 API 为 248/248 可解析、0 unsupported，`/api/appearance-assets/manifest` 的 `protocol.webIntegration` 仍为 `connected=5 / unresolved=6`；E57 报告身份 `15,997 B / d51f9ff2...` 与 `.md` `1,043 B / 9cb87c38...` 均仅作历史。E59 刷新依赖后的归档为 `ebea7871...` / `fe6f84eb...`；截图：`workbench-appearance-desktop.png`、`workbench-appearance-index-desktop.png`、`workbench-appearance-mobile.png`。

### 5.2 Node 测试

以下为 E44 历史外观/武器定向清单，6 个测试文件 **30/30 通过**；E59/E60 定向结果与全量口径见本节末，E57 的 `453/452/1` 与 M9 附件 **10/10** 均作历史：

- `test/weapon-attachments.test.js`（5）：单手剑盾与双手剑挂点选择及冲突组屏蔽、真实装备 NIF 网格转换、URL/运行时挂点过滤、`p0001` idle/attack 姿态矩阵、装备网格 HTTP 路由及 400/404/422 语义。
- `test/appearance.test.js`（9）：常量/槽位/预设/颜色表、位域、装备构建、冲突诊断、解析器、保留槽与不可变副本。
- `test/character-appearance.test.js`（7，E44 历史数量）：真实默认装备派生、武器/盾牌挂点与 URL、互斥组覆盖、非武器 key 槽诊断、实例颜色、披风颜色诊断与安全降级；E56 将该文件扩展为覆盖 key `5/6/7/9/10/16/17` 与 8 个 Dummy 挂点。
- `test/appearance-assets.test.js`（E59 历史口径，E60 继续扩展）：全 Item 资源闭包、112 PNG/4 DDS 派生、**248/248 NIF 可解析且 unsupported=0**、5 个控制器模型静态几何恢复、清单确定性与路径边界；导入测试通过 `outputProjectRoot` 在临时目录隔离，避免重写仓库 `imports/gayax-appearance-assets`。
- `test/appearance-assets-api.test.js`（1）：白名单 manifest/NIF/PNG、`protocol` 摘要、文件头与穿越拒绝。
- `test/multiplayer.test.js`（4）：两客户端可见/移动/聊天/重连、Mob 兴趣裁剪、装备/卸下外观同步与重连、无效票据；外观用例覆盖 `weaponAttachments[]` 与真实网格 URL 在多端的同步。

另列 `test/world-renderer.test.js` **30/30**、`test/dynamic-color-rendering.test.js` **4/4**、历史外观资源导入 4/4、历史 API/武器/外观定向组合 13/13；E54 传送定向 `portal-gates` **6/6**、`gameplay-teleport-integration` **4/4** 保留为历史基线。E59 历史定向：`test/appearance-assets.test.js` **4/4**、`test/combat-art.test.js` **7/7**、Art/建角/反馈 7 文件 **52/52**、R050 相关 10 文件 **105/105**，装备近景 **8/8**、R-046 恢复装备 **10/10**；E59 历史全量 Node（`--test-concurrency=2`，`duration_ms=158476.7236`）为 **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败仍是既有外部 VMDK `test/zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`。E60 现行全量 Node（`duration_ms=183249.8345`）为 **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**，本章 14 文件定向重跑 **127/127**（`45/45 + 82/82`），R-046 恢复装备 **12/12**，详见 [R052](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。E57 的 `spell-evidence` **6/6**、相关 8 文件组合 **65/65**、M9 附件探针 **10/10** 与全量 **453/452/1** 均作历史。历史 E54 最终全量 **388 tests / 387 pass / 1 fail**（`duration_ms=302995.0656`）、E56 **441/440/1**（`duration_ms=124948.4614`）、E58 **479/478/1**、E44 42/220、E49 51/274、E52 339/338/1、E53 344/343/1，以及旧 Chromium 工作台 6/6、武器挂接 10/10、动态染色 7/7、工作台归档 12/12、陈设 11/11、门模型 9/9、实体门 7/7、M7 9/9 均仅作历史基线；E54 建筑/地表 **13/13**、植被/散布 **19/19**，E59 入口保持 **18/18**。E54 脸部贴图按 `textureId = 256 + (model - 1) * 16 + face` 映射 39 张脸页并仅替换 `Head` 槽，不改变 E44 装备外观边界。E41 候选基础预设仍为 `runtimeApplied: false`，不得把它写成已应用外观。

### 5.3 正式 Chromium 专项

`output/playwright/m9-appearance-probe.mjs` 在主线 `http://127.0.0.1:3000` 以 `demo_player` / `星辉旅者` 验证，报告为 `status: "passed"`：

- 场景 `75/75` 真实模型、`fallback=0`、`75` 个动画实体、`animationErrors={}`。
- 依次卸下 `armor_chest`、`armor_legs`、`armor_feet` 后画面显著变化，再恢复装备；操作前后的状态与装备槽均经服务端确认。
- 卸装前后 150×340 裁剪区有 **5,730** 像素变化；动画控制组为 **3,329** 像素，说明变化不只是待机动画帧差。
- 橙色护甲像素由 **1,387** 降至 **62**，复装后回升到 **1,397**；`/api/appearance-assets/textures/0014.png` 请求返回 200。
- 控制台、页面、失败请求、失败响应与动画错误均为空。

证据文件：

- `output/playwright/m9-appearance-probe-report.json`
- `output/playwright/m9-appearance-equipped.png`
- `output/playwright/m9-appearance-unequipped.png`
- `output/playwright/m9-appearance-restored.png`

工作台与既有归档回归：工作台外观专项 **6/6**、工作台 M8 **6/6**、本轮新拓扑 NPC 工作台归档 **12/12**、三村陈设 `village-props` **11/11** 与三国逐村 `tri-village` **7/7** 均通过；页面与 API 不产生控制台、请求或服务端错误。

### 5.4 E43 动态染色 Chromium 专项

`output/playwright/m9-dynamic-color-probe.mjs` 在武器挂接增量后重跑，使用进程内应用、`:memory:` SQLite 与独立测试账号，报告 `output/playwright/m9-dynamic-color-probe-report.json` / `.md` 为 **7/7 断言通过**（`2026-12-15T20:59:56.140Z`）：

- 流程隔离：注册后在三国新手村建角，将角色放到 Zone `499` 安全点 `(12500, 9500)`，并装备 `1214 赤炎披风`；全程不污染正式数据库。
- 颜色变化：默认颜色索引 `4` 解析为 `#ff9399`（RGB `255/147/153`，目标视觉槽 19 `Mantle`）；卸下后写入实例颜色 `5` 再复装，解析为 `#6868d3`（RGB `104/104/211`）。
- GPU 像素：两态均报告 `total=3`、`real=3`、`fallback=0`、`animated=3`、`dynamicColorActors=1`、`dynamicColorGroups=1`，并包含默认装备挂接 `attachmentActors=1`、`attachmentMeshes=2`、`attachmentBones={"Dummy_shield":1,"Dummy_weapon_r":1}`；160×340 裁剪区共 54,400 像素，粉红像素 `31,822`、蓝紫像素 `23,876`、同位粉转蓝紫 `23,664`、变化像素 `32,261`（`59.3033%`），平均绝对通道差 `29.306317401960783`、最大通道差 `221`。
- 网络与错误：`0004.png`、`0088.png` 均返回 200；控制台、页面、失败请求、失败响应与服务端错误均为空。
- 证据边界：该探针证明 `gpu-multiply-approximation` 已进入真实 Chromium 像素链路，不证明原版 `replace/multiply/diffuse` 精确混合、索引 0 清除语义或材质参数组合已经恢复，继续保留 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。

证据文件与 SHA-256：

- 探针脚本 `output/playwright/m9-dynamic-color-probe.mjs`：`18,218 B` / `54e04b4f9f76ba729976647555c09e4f40a11cc4419141801c8fe59acbb2f969`。
- 报告 JSON：`10,448 B` / `189cb380f1643218726fe3cce188c0a20d98774336cb0cf8a53a83556e40c688`；报告 Markdown：`940 B` / `073650acd03f2a9c4f07470af1580c3fe5201b340c6bba47f1ed2f7e453eb6ec`。
- 粉红/蓝紫截图 `output/playwright/m9-dynamic-color-pink.png`（`900,510 B` / `abb2383efbb6aef83be0e514833619af281c099e49fd4124b233dfb72fc2e3d2`）与 `m9-dynamic-color-blue.png`（`884,164 B` / `5b20d4ba8a4327c506da451696c0912d8c74f8206c3345515d4c11f67084dbfd`）。
- 单测 `test/dynamic-color-rendering.test.js`：`7,502 B` / `5b53b3fb86c0f16bcc7aa91213fcc70957c1f011b84e6e564d27e8b47261e5a0`。

### 5.5 E44 武器与盾牌骨架挂接 Chromium 专项

`output/playwright/m9-weapon-attachment-probe.mjs` 使用进程内应用、`:memory:` SQLite 与独立测试账号，报告 `output/playwright/m9-weapon-attachment-probe-report.json` / `.md` 为 **10/10 断言通过**（`2026-12-15T20:59:26.909Z`）：

- 流程隔离：注册并建角后写入 Zone `499` 安全点 `(12500, 9500)`，默认装备 `1206 旅行者短剑`（槽 `weapon_R`，model 116 / texture 105）与 `1249 旅行者盾`（槽 `weapon_L`，model 249 / texture 36）；通过 API 卸下两件后重拍，不污染正式数据库。
- 挂点与资源：短剑 → `Dummy_weapon_r`、盾 → `Dummy_shield`；`0116` 短剑为 40 顶点 / 70 三角形、尺寸约 `5.55×4.35×47.04`、本地 Z 长轴且 `-Z` 刀尖；`0247` 手杖为 42/56；`0249` 盾为 122/72、盾面直径约 `53.72`、厚 `4.19`、本地 Y 法线。网格 `0116/0249` 与纹理 `0004/0036/0105` 请求均为 200。
- 姿态与统计：`p0001` idle/attack 矩阵验证短剑落右手并随攻击前摆、盾落左前臂外侧且盾面朝左；`Dummy_weapon_l/r` scale 为 `1.4`、`Dummy_shield` 为 `1.0`，矩阵直接包含缩放且无额外伪造局部偏移。持械态 `attachmentActors=1`、`attachmentMeshes=2`、`attachmentLoading=0`、`attachmentErrors={}`、`attachmentBones={"Dummy_shield":1,"Dummy_weapon_r":1}`；卸下后 `weaponAttachments=[]`、`attachmentActors=0`、`attachmentMeshes=0`、`attachmentBones={}`，角色本体仍 `total=2/real=2/fallback=0`。
- 像素与控制台：250×160 裁剪区（`600,380`）共 40,000 像素，变化 `7,110`（`17.775%`）、强变化 `2,341`、平均绝对通道差 `8.074175`、最大通道差 `218`；控制台、页面、请求失败、失败响应与服务端错误均为 0。
- 边界：挂点、局部轴向与不添加局部偏移的策略明确为 `web-replica-temporary` / `B-inferred`；11 个含 alpha blend/mask 的武器网格已进入附件透明批次与世界位置排序，但逐武器原版姿态校准、逐手参考帧与逐件透明视觉验收仍未闭合，`weapon_ammo` 挂点仍保留未决。

证据文件与 SHA-256：

- 探针脚本 `output/playwright/m9-weapon-attachment-probe.mjs`：`19,657 B` / `7fd1d97b51e24dca7adb2a19a1d0a94f03a486c138a51f99ee722a455ef13439`。
- 报告 JSON `output/playwright/m9-weapon-attachment-probe-report.json`：`13,954 B` / `014ef9357c48844712d7c147b890e6443ab525973fde194f3b6d9cac8513928e`；报告 Markdown：`991 B` / `53b1bc0bf97bbfe48d00e19fb57624a420024c173678df1fc727b988ab7ee9f4`。
- 持械/卸下截图 `output/playwright/m9-weapon-equipped.png`：`882,545 B` / `efaff1015eeb58bad073ec7104cbce8b1f8768c0bdfd762f7f2a5093f5f637fc`；`m9-weapon-unequipped.png`：`894,046 B` / `0f7c784f3469fe3564426b8c06a4a550457d8af22f24db2b3343a4146f4ad520`。
- 单测 `test/weapon-attachments.test.js`：`15,169 B` / `d14e2ff9a0864c031e0324372f9e2681d336e0875059c1bbb7b622aa9170e8f0`。

### 5.6 E55 装备叠加层像素验收与非武器审计

- E55 最新 `m9-appearance-probe-report.json`（16,935 B / SHA-256 `e7a220eafd2c229854c030df8c53e141a8db76e0fba75ad2d23b46810a41534c`，`status=passed`）：`星辉旅者` 卸下 `armor_chest/armor_legs/armor_feet` 后橙色护甲像素 **1,406 → 147**，复装 **1,404**；卸装差分 **10,114**、复装差分 **1,064**、卸下→复装 **10,139**、控制帧差分 **1,490**。实际 overlay `RequestedActors=9 / RequestedLayers=28 / Actors=9 / Layers=28 / DrawCalls=28`，外观纹理请求均 200，浏览器/动画错误为 0。
- 截图：`m9-appearance-equipped.png`（388,685 B / `b25070d466c590f08700ab92213afd699257fab8a8a84e79bdedadaa4243784f`）、`m9-appearance-unequipped.png`（477,748 B / `2d2444d0e65faa78856cdf338583f84c82ce025043b1e6720832e249831b756b`）、`m9-appearance-restored.png`（458,434 B / `8ae9e5d65f1eeb4a00ce22dc2f5cab9ff3d9194a755ff17423081e2fa85f52c8`）。上一轮 `1,405 → 143 → 1,480`、`2/10/10`，中间缓存复跑 `1,384 → 118 → 1,385`、`7/22/22`，以及对应旧报告/截图身份均仅作历史。
- E55 当轮非武器/无几何全量审计：817 条 `model=0 || texture=0` 拆分为 137 条视觉槽缺几何、679 条纯属性饰品与 1 条非视觉槽；当时非武器 key 槽附件未渲染，诊断完整保留。
- E56 后续已解除“全部非武器未渲染”口径：key `5/6/7/9/10/16/17` 的 8 个 Dummy 挂点已在角色、NPC 与舞台实测；真实 API 附件探针 **10/10**，GPU 附件 `2 → 10 → 2 → 10`。未知/条件 key 槽、缺失纹理与无几何物品仍保留精确诊断。
- 审查修复：`computePrimitivePalette()` 兼容普通数组；不可解析 NIF 不再重复报 `ITEM_KEY_ATTACHMENT_NOT_RENDERED`；overlay-only 可独立绘制；新增 `nonWeaponAttachmentRecordCount` 区分原始记录数与逻辑附件数。
- **E59 历史验证收口**：装备近景 **8/8**（baseline→focused `264,909/119,713`、focused→reset `263,878/119,280`、drift `1,796/442`），R-046 恢复装备探针 **10/10**（节锤 `9,662/3,479`、圆月盾 `9,471/6,053`、drift `0/0`）；全量 Node **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=158476.7236`），唯一失败仍是既有外部 VMDK `1887 B ≠ 1909 B`。E57 的 M9 附件探针 **10/10** 与 `453/452/1` 仅作历史。E60 现行验证见顶部与 [R052](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。
- **E58 历史验证收口**：装备近景 **8/8**（默认→近景 `262,043` 像素、近景→复位 `261,009`、漂移 `1,788`），过滤 34 个 `NiBillboardNode` 静态特效平面；全量 Node **479/478/1**（`duration_ms=90472.8862`）。**E56 历史验证收口**：装备/舞台/Mob Runtime 定向 **60/60**、关联批次 **19/19**、附件浏览器探针 **10/10**；全量 Node **441 tests / 440 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=124948.4614`），唯一失败仍是既有外部 VMDK `1887 B ≠ 1909 B`；E55 的 `80/80`、`407/406/1` 仅作历史。

### 5.7 E57 控制器装备静态恢复与恢复装备探针

- **E59 复跑**：装备近景 **8/8** 检查默认/近景/复位像素与退出登录；R-046 恢复装备探针 **10/10**，节锤 `9,662/3,479`、圆月盾 `9,471/6,053`、卸下对称、基线漂移 `0/0`；报告 JSON 190,337 B / `4861ce9d061cea22aac55e7811817d7a84f50f59054fcf9a88551e88fffec7b1`，Markdown 2,017 B / `712911fd8bb90e348e8b585bb52722e86adebb19cf2014fb1de57ce330c95655`。
- `APPEARANCE_NIF_PARSE_OPTIONS` 按需启用 `NiAlphaController / NiFloatData / NiPathController / NiPosData / NiUVController / NiUVData`。归档现为 **248/248 NIF 可解析、unsupportedItemNifs=0**，合计 **2,568 blocks / 356 shapes / 46,069 vertices / 51,522 triangles**。
- 恢复模型几何：`135=15 shapes / 168 vertices / 188 triangles`、`189=4/238/360`、`294=13/203/206`、`305=9/392/620`、`307=13/360/592`；均保留原始贴图、shape 与骨骼挂点，静态网格 API 返回 200。
- `r046-recovered-equipment-probe.mjs` **10/10**：真实 API 依次装备 `1039 节锤`（model 135 / texture 49 / `Dummy_weapon_r`）与 `1073 圆月盾`（model 189 / texture 55 / `Dummy_shield`），各生成 1 个 GPU ready 附件且卸下后归零；纹理 `0049/0055/0106/0107` 均 200。
- 像素变化（变化 / 强变化）：基础→节锤 `13,691/9,311`；节锤→卸下 `15,098/9,874`；基础→圆月盾 `11,079/6,176`；圆月盾→卸下 `8,567/5,697`；基础→清空基线漂移 `2,336/441`。
- 报告身份：JSON `159,964 B` / SHA-256 `867e43e98e440ff5c9353372fa616516ac18f6ad46e7226f180bf3d6cf1367b0`；MD `1,513 B` / `fbfa018ed7ce50cd6712191ed852c15ade2a38d678936e692fee819f80426a63`。
- 严格边界：恢复的是静态几何、纹理与骨骼挂点；`NiPathController`（135/294）、`NiUVController`（305/307）与 `NiAlphaController`（189/305/307）的运行时动画求值尚未实现。

## 6. 明确边界

1. **武器/盾牌与 8 个非武器挂点已上线，剩余范围明确**：武器/盾牌与 key `5/6/7/9/10/16/17` 的非武器附件已通过统一 GPU 静态网格与姿态骨骼矩阵渲染；`weapon_ammo` 保留 `WEAPON_ATTACHMENT_BONE_UNRESOLVED`；`135/189/294/305/307` 已恢复静态几何、纹理与挂点并接入控制器运行时求值，其中浏览器实际穿戴闭环只覆盖 `135/189`，`294/305/307` 仅网格包/单测验证；未知/条件 key 槽保留 `ITEM_KEY_ATTACHMENT_NOT_RENDERED`。817 条无几何装备继续分类为 137/679/1。逐装备原版轴向/尺度、条件分支与 11 个透明附件网格逐件验收仍未闭合。
2. **动态染色仅实现 GPU 乘法近似**：三套颜色表、实例颜色覆盖和解析结果已经同步，非零索引在片元着色器按 `texel.rgb * uDynamicColor` 执行 `gpu-multiply-approximation`；原版 `replace/multiply/diffuse` 精确混合、索引 0 清除语义与材质参数组合仍未确认（`DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`）。
3. **`TObjects` 已全量归档，陈设已渲染，但装备 join 未闭合**：`imports/gayax-tobjects.json` 已归档 28 个 GRS、5,029 个条目（757 NIF、1,911 PNG、2,160 DDS 等，`TOBJECTS_JOIN_UNRESOLVED`），并据此导出 14 个共享陈设资产；三村 25 个 `web-replica-temporary` 临时实例已真实绘入 WebGL 并通过 `village-props` 11/11（9/8/8；`collisionApplied=false`、`blocksMovement=false`）。但 `ObjectSpawn` join 与原版场景布局仍未闭合，且 `Resource/TObjects/objects.grs` / `objects_png.grs` / `objects_dds.grs` 的独立装备资源链尚未纳入 `gayax-appearance-assets`，`look_model/look_texture → TObjects` join 未闭合，当前 248 个 Item NIF 仍全部来自 `item.grs`。
4. **基础预设尚未应用**：`lookcode.txt` 73 条已确定归档为 19 块并完成 B 级候选合成，但零值槽的最终清除/回退语义未闭合，`runtimeApplied: false`；当前可见基础组仍使用 `BASE_GROUP_POLICY_SOURCE = web-replica-temporary`，不能写成已合并。
5. **协议未决项不变**：未知/条件 key 槽、`b0`、bit 8、effect/sound、颜色索引 0、线格式槽 `22..31`、`0x83` payload 与外部 socket framing 继续标记未决；原版动态颜色精确混合统一保留 `DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED`。
6. **NPC 附件仅覆盖保证掉落派生**：保证穿戴掉落且模型可渲染的人形怪会同步武器与非武器附件；服务职能 NPC 与其他非 primitive humanoid 不含完整 NPC 装备配置，静态 NIF 恢复不等于 NPC 换装全量闭合。
7. **原版封包未替代**：Web 使用 `appearance` 载荷与 HTTP 资源端点，不声称已实现 `0x30/0xaf` 二进制封包兼容。

## 7. 复现

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
npm run import:appearance-assets
npm run import:lookcode-presets
node --test --test-reporter=spec test/weapon-attachments.test.js test/appearance.test.js test/appearance-assets.test.js test/appearance-assets-api.test.js test/character-appearance.test.js test/multiplayer.test.js
node --test --test-reporter=spec
node output/playwright/m9-appearance-probe.mjs
node output/playwright/m9-dynamic-color-probe.mjs
node output/playwright/m9-weapon-attachment-probe.mjs
node scripts/m9-equipment-attachments-probe.mjs
node scripts/r046-recovered-equipment-probe.mjs
node output/playwright/workbench-appearance-smoke.mjs
```

相关证据与协议：[EQUIPMENT-APPEARANCE-PROTOCOL.md](analysis/EQUIPMENT-APPEARANCE-PROTOCOL.md)、[SKILLS-AND-EQUIPMENT.md](analysis/SKILLS-AND-EQUIPMENT.md)、[M4-3D-CLIENT-CHARACTER-ASSETS.md](M4-3D-CLIENT-CHARACTER-ASSETS.md)、[M8-SKINNING-ANIMATION.md](M8-SKINNING-ANIMATION.md)、[R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md](R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md)。
