# M8 · 真实 KF 动画、骨骼蒙皮与 WebGL2 调色板

## 结论

本轮把原客户端角色/怪物资源从“真实贴图的绑定姿态静态网格”推进到“原版 KF 关键帧 + `NiSkinInstance/NiSkinData` 骨骼蒙皮 + WebGL2 调色板绘制”。

- 95 个角色/怪物动画包完成两层解码与离线归档，共读取 **2,176 个 KF、90,056 条轨道、174,688 个数据块、75,333,460 原始解码字节**；输出 **95 个动画束、41,464,082 字节**。
- 106 个模型变体、202 个 LOD 均保留骨骼绑定信息；输出 **1,191 个蒙皮 primitive、22 个刚性挂件、253,918 个蒙皮顶点**。源最多 8 个权重影响，运行时每个顶点保留最高 4 个并归一化；135 个顶点发生截取，缺失权重顶点为 0。
- 核心动作归档覆盖 `idle / move / walk / attack / cast / hit / death`，共 **590 个动作入口**：`idle 94 / move 90 / walk 89 / attack 90 / cast 43 / hit 90 / death 94`。缺失动作保持原数据边界：`cast 52 / move 5 / walk 6 / attack 5 / hit 5 / idle 1 / death 1`，不伪造原版动作。
- 浏览器通过 `public/skeletal-animation.js` 采样原版关键帧、构造骨骼世界矩阵并生成每 primitive 调色板；`public/world-renderer.js` 将调色板上传为 WebGL2 `RGBA32F` 纹理，在顶点着色器中按骨骼索引和权重完成 GPU 蒙皮。
- 正式 Chromium 验收 **9/9 PASS**；当前场景 86/86 个真实模型全部使用动画束，`fallback=0`、`animationErrors={}`。隐藏真实角色绘制后，模型区域发生 **261,373 / 360,000 像素（72.6%）**变化，同时跳过 1,830 次角色 `drawElements`，证明真实贴图模型确实可见，而不只是状态字段显示“动画中”。
- `/workbench` 动画归档与三国出生专项 **6/6 PASS**，桌面与 390×844 移动端均展示新统计、真实贴图与三国新手村建角；这是数据工作台历史基线。E52 起主游戏 `/` 的统一角色名册/建角 3D 舞台也复用同一 `world-renderer` 蒙皮、KF 待机与持械管线，专项 `character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**，详见 [M10-LOGIN-LOBBY-CREATION.md](M10-LOGIN-LOBBY-CREATION.md)。

## 1. 原版证据与数据边界

### 1.1 输入来源

动画条目来自原客户端 `Resource/Character/` 的 7 个角色 GRS 包：`player_mq.grs`、`player_hq.grs`、`mob.grs`、`player_png.grs`、`mob_png.grs`、`player_dds.grs`、`mob_dds.grs`。每个角色/怪物资源包内再按 GRS 资源层解码 KF 条目；模型与动画使用相同角色 ID（如 `p0001`、`m1001`）。

`scripts/import-gayax-character-animations.js` 调用 `src/keyframe-format.js` 逐个解析 KF。原文件存在两个版本：

| 版本 | 条目数 |
| --- | ---: |
| `4.2.1.0` | 2,134 |
| `4.1.0.12` | 42 |

关键帧数据口径：

- 四元数按实测 **WXYZ** 顺序读取。
- 旋转轨道类型计数为 `1: 63,941 / 3: 16,525 / 4: 97 / null: 308`。
- 插值类型计数为 `1: 50,181 / 2: 6,921 / 3: 21 / null: 104,619`。
- TBC / 二次切线原始字段完整保留在清单与动画束中；浏览器运行时在相邻关键姿态间按线性 / 球面插值近似采样，不声称逐位复刻原客户端插值器。
- 2,176 个 KF 的原动作名、时长、轨道数与 SHA-256 均登记在 `imports/gayax-character-animations.manifest.json`；只有可明确映射到核心动作的 590 个入口进入浏览器运行时。

### 1.2 绑定矩阵与权重证据

每个模型的源顶点是模型空间绑定姿态。导入器为蒙皮 primitive 导出 `NiSkinData` 绑定矩阵：

```text
bindMatrix = boneData * inverse(shapeWorld)
```

刚性挂件绑定到最近父节点。顶点权重经与静态模型导入器一致的无效顶点/三角形压缩重映射，保留最高 4 个影响并归一化。`m1100` 源 NIF 没有外部 base 纹理网格，仍是显式空模型包，不参与可见蒙皮验证。

动作选择只使用原客户端 KF；怪物缺少某类动作时不生成替代动画，浏览器按显式回退链处理或保持绑定姿态。

## 2. 归档产物

| 产物 | 大小 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-character-assets.json` | 646,355 B | `d3de439a3f765b1d180a864a3212cdd41f718e57b287240f818011b8f84a78cc` |
| `imports/gayax-character-assets.manifest.json` | 180,729 B | `5cec59f099f983a867bb2904e20efe14de68ddaf0b2f3583ff59c2414e06a6b5` |
| `imports/gayax-character-animations.manifest.json` | 1,137,070 B | `20c42f2c6f0daa39da69d82d2a44b3fc93a6a48d8244a3fb9d15ca6939af1365` |

目录增量：

```text
imports/gayax-character-assets/
  animations/     95 个 gayax-kf-skeletal-animation-v1 动画束
  models/         106 个兼容绑定姿态模型包与骨骼绑定索引
  textures/       158 张可服务 PNG
  source/         106 NIF / 156 PNG / 163 DDS 原档
```

动画束包含 `actions`、模型 LOD/节点索引、蒙皮 primitive、绑定矩阵、骨骼索引、四权重以及兼容性诊断。`p0023` 缺失动画沿用明确的 `p0016` 回退记录，不伪装成 `p0023` 原动作。

## 3. 浏览器骨骼运行时与 WebGL2 蒙皮

### 3.1 关键帧采样与骨骼姿态

`public/skeletal-animation.js` 提供：

- 动画束与紧凑关键帧组校验、Base64 解码；
- 平移/缩放采样、Euler 与 WXYZ 四元数旋转采样；
- 骨骼层级世界矩阵计算与缺失轨道诊断；
- `buildSkeletalPose()`、`buildBonePalette()`、`computePrimitivePalette()`；
- NIF 行主序坐标到 WebGL 列主序矩阵的保手性转换；
- 每顶点 CPU 侧 `skinVertex()` / `skinNormal()`，用于真实数据单测和边界验收。

调色板变换为：

```text
palette = C * BoneWorld_anim * bindMatrix * C^-1
```

其中 `C` 为源 NIF 到 WebGL 的坐标轴变换。`computePrimitivePalette()` 接收 `pose.worldMatrices: Float32Array`，按骨骼节点索引和 primitive 绑定矩阵生成列主序矩阵数组。

### 3.2 WebGL2 调色板纹理

`public/world-renderer.js` 为每个动画模型维护：

- 模型静态位置/法线/UV 缓冲；
- `uvec4 aBoneIndices` 与 `vec4 aBoneWeights`；
- 每个 primitive 的 `paletteRow`；
- 一张 `RGBA32F` 骨骼调色板纹理，宽度为 `maxBoneCount * 4`，高度为模型 primitive 行数；
- 顶点着色器中的 `texelFetch(uBoneTexture, ivec2(boneIndex * 4 + column, uPaletteRow), 0)`；
- 归一化权重求和后的 GPU 顶点/法线蒙皮；`uSkinned=0` 时才绘制绑定姿态。

运行时约每 33 ms 或动作切换时重算姿态并上传调色板。动作选择使用显式回退链：

| 请求动作 | 回退顺序 |
| --- | --- |
| `idle` | `idle → move` |
| `move` | `move → walk → idle` |
| `walk` | `walk → move → idle` |
| `attack` | `attack → cast → idle` |
| `cast` | `cast → attack → idle` |
| `hit` | `hit → attack → idle` |
| `death` | `death → idle` |

`attack / cast / hit` 为一次性动作；`idle / move / walk` 循环；死亡为显式终态。游戏运行时当前移动控制请求 `move`，`walk` 已导入并可在骨骼运行时及工作台统计中审阅。

怪物被击败后，`public/game-app.js` 将其从活跃 Mob 移入 `dyingMobs` 并播放 `death` 至少 2,200 ms，再清理实体。该尸体滞留是 `web-replica-temporary` 表现补全，不声称恢复原版尸体协议或死亡触发链。

## 4. “模型不可见”回归与修复

### 4.1 根因

首次接入 GPU 蒙皮后，动画诊断与协议断言通过，但 Chromium 截图只剩地形和名牌，真实角色/怪物全部不可见。问题位于 `public/world-renderer.js::updateActorPaletteTexture()`：

1. 代码把 `buildSkeletalPose()` 返回的整个 `pose` 对象传给 `computePrimitivePalette()`，而该函数第二参数要求骨骼世界矩阵数组 `Float32Array`；
2. 访问 `worldMatrices.length` 时抛出异常；
3. 上传循环的空 `catch {}` 静默吞掉错误；
4. 调色板纹理保持全零，顶点经 `uSkinned=1` 全被零矩阵变换，几何塌缩到原点/不可见位置；
5. 诊断仍把纹理对象存在或动作请求计为“已播放”，因此状态 PASS 没有捕获视觉退化。

原截图 `output/playwright/m8-idle.png`、`m8-death.png` 与 `m8-probe.png` 是这一回归的现场样本；修复前对照为可见模型的 `output/playwright/m7-player-hit.png`。

### 4.2 修复

- 新增并导出 `fillActorPaletteData()`，专门校验 `pose.worldMatrices`、目标 `Float32Array`、宽度与行边界；逐 primitive 调用 `computePrimitivePalette(prepared, pose.worldMatrices, ...)` 并返回实际写入行数。
- `updateActorPaletteTexture()` 改由 `fillActorPaletteData()` 接收完整 `pose`，由 helper 显式读取并校验 `pose.worldMatrices` 后再调用 `computePrimitivePalette()`，不再吞掉调色板异常。
- `drawActors()` 新增 `animationErrors` 统计；姿态/调色板失败消息进入渲染诊断，避免错误静默消失。
- 调色板写入行数为 0 时显式抛错，防止绑定零纹理后仍标“动画中”。
- `test/world-renderer.test.js` 增加 `fillActorPaletteData` 真实数据、行边界和非法 `pose` 拒绝断言；`output/playwright/m8-animation-smoke.mjs` 要求 `animationErrors={}`。

### 4.3 像素级可见性断言

为避免再次出现“协议 PASS 但画面无模型”，M8 专项在真实渲染帧上比较两组像素：

1. 正常绘制全部真实角色/怪物；
2. 临时跳过真实角色 `drawElements` 后再渲染。

模型区域裁剪框为 `(420, 210, 720, 500)`，共 360,000 像素，其中 **261,373 像素变化（72.6036%）**，平均通道差 `41.52`；被跳过的角色绘制调用为 **1,830 次**。该断言直接证明 WebGL 真实角色/怪物覆盖了显著画面区域。

## 5. 浏览器与工作台验收

### 5.1 M8 动画专项

`output/playwright/m8-animation-report.json` / `.md` 为 **9/9 断言通过**，使用 Chrome Headless、WebGL2/SwiftShader 与真实 WebSocket/Zone 199：

- 真实模型与动画：最终场景 86/86 真实模型、86 个动画实体、`fallback=0`、`animationErrors={}`，覆盖 8 个实际模型。
- 动作状态：待机、移动、停下回待机、普通攻击、施法、目标受击、Mob 死亡全部命中。
- 战斗事件：普通攻击 25 伤害；技能 #19“单手攻击”32 伤害；终结普通攻击 `defeated=true`。
- 像素可见性：261,373 / 360,000（72.6%）。
- 截图：`m8-idle.png`、`m8-move.png`、`m8-attack.png`、`m8-cast.png`、`m8-death.png`。

### 5.2 工作台专项

`output/playwright/workbench-m8-report.json` / `.md` 为 **6/6 断言通过**（E52 前的数据工作台/旧建角基线）：

- 桌面与移动端展示 95 KF 包 / 2,176 KF / 90,056 轨道 / 174,688 数据块 / 95 动画束，以及 106 蒙皮模型 / 1,191 蒙皮 primitive / 22 刚性挂件统计；
- 4 张原版贴图均为 256×256 且加载成功；
- 三国新手村选项按图本萨、维奥瓦、兰蒂顺序显示；
- 工作台当时实际提交所选 `starterVillageId`，在兰蒂对应 Zone 399 创建角色；E52 后主游戏 `/` 改为可选推荐+显式覆盖并保留 `origin`，工作台继续作为归档页，不充当玩家大厅；
- 1440×900 与 390×844 均无横向溢出、控制台/网络/服务端错误。

### 5.3 回放命令

```powershell
npm run import:character-assets
npm run import:character-animations
node --test --test-reporter=spec test/keyframe-format.test.js test/character-animation-assets.test.js test/skeletal-animation.test.js test/world-renderer.test.js
node output/playwright/m8-animation-smoke.mjs
node output/playwright/workbench-m8-smoke.mjs
```

历史全量 Node：E44 **42 文件 220/220**、技能分类轮 **48 文件 248/248**、E48 **49 文件 254/254**、E49 **51 文件 274/274**。E52 最终验收已完成服务端定向 **16/16**、扩展后端回归 **29/29**、`character-stage` **8/8**、`character-stage + world-renderer + weapon-attachments` **34/34**、修复后前端/渲染定向 **44/44**；最终全量 Node（`--test-concurrency=2`，`duration_ms=155236.3944`）为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，唯一失败 `zoning-points.test.js:106` 为外部 VMDK 描述符 `1887 B` 漂移（期望 `1909 B`），本轮未主动修改 VMDK。E51 的 **61 个测试文件、327/327** 为前一完整基线。新版 `client-entry-flow` Chromium 在两处交互缺陷修复后复跑，最终 **14/14**（脚本 mtime `2026-12-16 14:31:00`、报告完成 `2026-12-16 14:38:13`；JSON 10,630 B / `0F76EC7C...E895B9DA`，MD 1,441 B / `3C4165D6...FBB0C6BD`；新增 `createdCharacterResetsManualStarterAndRefreshesPreview` 与 `duplicateEntryClickOpensOnlyOneTicket`，大厅 `1407/4221`、预览 `1343/2829`、背景 `0`，错误均 0）。E51 当轮定向：传送 5 文件 **21/21**、外观/武器 6 文件 **30/30**、技能证据分类 6 文件 **35/35**，另列 `world-renderer` **16/16**、`dynamic-color-rendering` **4/4**。Chromium 独立历史基线：工作台 M8 **6/6**、工作台外观 **6/6**、动态染色 **7/7**、武器/盾牌挂接 **10/10**；新拓扑：NPC 工作台归档 **12/12**、三村陈设 **11/11**、三国逐村 **7/7**、门模型 **9/9**、实体门 **7/7**、技能证据 **12/12**、主线修复 **9/9**、M5 全流程 **16/16**（E49 历史复跑），合计 **83/83** 断言；E49 另复跑 M7 **9/9**。主流程浏览器/网络/服务端错误均为 0，`portal-models` 与 `village-props` 的 404/回退分支为测试主动注入的预期诊断。

## 6. 明确边界

- 核心 7 类动作之外的 1,586 个动作入口已登记原始元数据，但尚未导入浏览器动作选择；不能写成原版全部动作均可播放。
- 绑定姿态模型包仍作为稳定静态输入；蒙皮与核心 KF 由独立动画束在运行时应用，不把模型 JSON 误称为已完成蒙皮的网格。
- TBC/二次切线未逐位复刻原客户端插值器；当前为关键姿态间线性/球面近似。
- 每顶点最多 4 权重，135 个顶点发生截断；`m1100` 仍为空模型。
- 完整换装仍未完成：E40/M9/E44 已接入装备驱动的真实 primitive 轮廓、装备 PNG、32 槽 lookcode 同步、登录/装备/重连更新，以及 `weapon_L/R`、`weapon_2hand`、`weapon_range` 的真实 NIF 骨架挂接；非零颜色索引已按 `gpu-multiply-approximation` 进入片元着色器，基础组暂由 `web-replica-temporary` 策略提供；`lookcode.txt` 73 条/19 块已候选合成归档但 `runtimeApplied: false`。`TObjects` 已全量归档，三村 25 个临时陈设已真实绘入 WebGL 并通过 `village-props` 11/11，但 `ObjectSpawn` join、原版场景布局与装备 `look_model/look_texture → TObjects` join 未闭合；`weapon_ammo`、不可解析模型、非武器 key 槽、逐武器原版姿态校准、原版精确颜色混合与索引 0 清除语义、`0x83` payload 与 NPC 装备外观覆盖亦尚未闭合。详见 [M9-EQUIPMENT-APPEARANCE.md](M9-EQUIPMENT-APPEARANCE.md) 与 [EQUIPMENT-APPEARANCE-PROTOCOL.md](analysis/EQUIPMENT-APPEARANCE-PROTOCOL.md)。
- `walk` 已导入并可由骨骼运行时采样，但浏览器移动控制当前统一请求 `move`；专项验证待机、移动、普通攻击、施法、受击、死亡六个运行时状态。
- 怪物死亡后 2,200 ms 尸体滞留是 Web 表现补全；原版尸体/掉落事件链仍未恢复。
