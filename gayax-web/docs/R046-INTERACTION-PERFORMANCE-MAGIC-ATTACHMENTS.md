# R-046 · 原版技能帧序、装备挂点、移动预测与交互性能收口（E59 / R-051 更新；续接 E57）

> 日期：2026-12-16（E57 更新：2026-12-17；E59 更新：2026-12-17）
> 证据：E57 / R-049 历史基线，E59 / R-051 当前（续接 E56；R-045 → R-046 → R-049 → R-051）
> 链路：C43
> 范围：基于既有原客户端/服务端资源与逆向证据，修改 `gayax-web` 的魔法 PNG 多帧回放、角色/怪物装备附件、渲染热路径、Mob 快照增量、地形禁止格预测与交互验收；E57 增补 `tinfo 0x80` RLE 预测、5 个控制器装备 NIF 静态恢复及 `art.dat` / `spellsound.txt` 证据归档；E59 增补原版 Art 阶段 PNG/WAV、延迟跳字、环境保真恢复与相关复跑；未操作虚拟机，未修改原客户端、旧服务端、原始资源包或 VMDK。

> **E59 / C46 当前更新（2026-12-17）**：服务端继续将 `zoned/tinfo & 0x80` 编码为 `terrain-forbidden-rle-v1`，经 `session.ready` / `travel.arrived` 的 `movementRules.terrainCollision` 下发；`public/terrain-collision.js` 与 `public/predicted-movement.js` 共享坐标映射与禁格判定。入口 **18/18**，Zone 399 `width=2560 / height=1280 / forbiddenCount=1673855 / runCount=5733 / usable=true`；E59 均速 `99.85`、首输入 `43.6 ms`、raw gap p95/max `33.6/33.9 ms`、丢帧 `0`。原版 `Art.{frm,MYD}` 归档 3,889 行（3,888 有效、ArtID 0 占位）、33 个 SkillID、152/153 个 visual 与 54 个 WAV；六职业默认 Art、显式 Art 校验与 `combat.event.artPlan` 驱动原版阶段 PNG/WAV 与 `hitAtMs` 延迟跳字，阶段排期仍为 `web-replica-ordered-fallback`。装备归档 **248/248 NIF 可解析、0 unsupported**，装备近景 **8/8**、R-046 节锤/圆月盾恢复探针 **10/10**。全量 Node **495 tests / 494 pass / 1 fail**（`duration_ms=158476.7236`），唯一失败仍是既有外部 VMDK `1887 B ≠ 1909 B`。E57 的 `453/452/1` 与 M9 附件探针 **10/10** 仅作历史。详见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md)。

## 1. 结论

本轮把用户反馈的“卡、跑动一卡一卡、技能没有特效和伤害、装备像没渲染”从展示层继续推进到可测量的运行时收口：

1. **原版魔法 PNG 帧闭包可播放**：`magic.grs` / `magic_png.grs` / `magic_dds.grs` 的 220 个 NIF、594 张 PNG、621 张 DDS 已归档；真实战斗中，火控制投射物 `0176_00 → 0176_01` 与爆点 `0074_00 → 0074_01` 按帧推进，并放大到可辨识尺寸。延迟爆点只在 `230 ms` 延迟结束、首帧开始显示后才启动后续帧计时，不再在隐藏等待期跳过首帧。
2. **非武器装备附件进入统一 GPU/姿态管线**：真实装备 key `5/6/7/9/10/16/17` 对应 8 个 `Dummy_*` 挂点，角色舞台、战斗与浏览器探针均可见；保证穿戴的人形怪在击杀掉落时也派生可渲染附件。Zone 499 带任一就绪附件的战斗人形 actor 从 **1,540 → 1,635**（共 1,645），新增 **3,270** 条就绪非武器附件，10 个无附件人形保留诊断。
3. **战斗与移动更平滑**：Zone 199 渲染热路径复用 Actor 集合、材料请求、外观签名与骨骼姿态缓冲，并按距离错峰更新调色板；10 Hz Mob 快照改为“首次全量 + 后续仅动态/变化字段”，Zone 120/199/499 实测分别缩减 **33.7× / 22× / 20.4×**。客户端预测与服务端共享世界边界、静态障碍及分轴阻挡状态，避免穿障碍和回弹。
4. **E56 历史真实浏览器交互验收**：入口流程 **17/17**，首次 `W` 输入延迟 **43.6 ms**，移动速度均值 **99.9**、中位 **100**、移动帧比 **1**，原始帧间隔 p95/max **33.5 / 33.6 ms**，主循环 p95/max **6.8 / 7.7 ms**；真实战斗自动接近 98.003 单位，普攻 `-16`、火控制 `-20`，普通与技能 VFX 均来自 `client-grs-magic-png-resources`，错误为 0。

**边界**：基础普攻与无 Art 计划回退的 `SkillID → magic ID` 仍是 `B-inferred` 目视候选；E59 已通过 `Art.{frm,MYD}` 与 `set_default_spellbook` / `set_default_shortcut` 补齐默认 Art 映射、显式 Art 校验及 152/153 个 `visualID → 四位 PNG stem`，但 visual 108、sound `23/55/617/618/619/620`、完整 `NiFlipController` 时序、3D 粒子、morph 求值、内嵌 `NiPixelData`、DDS 运行时与精确事件帧尚未 1:1 恢复。`135/189/294/305/307` 已恢复静态几何、纹理与挂点，但 `NiPathController` / `NiUVController` / `NiAlphaController` 运行时关键帧求值仍未实现；`weapon_ammo`、逐武器精确轴向/尺度、原版颜色混合与索引 0 语义仍未闭合。以下第 1 节第 1–4 条及旧 `17/17` 数字保留为 E56 历史基线，当前口径以顶部 E59 更新、第 5.3 节与 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md) 为准。

## 2. 原版实现对照

| 子系统 | 原版/逆向证据 | Web 现行实现 | 保留边界 |
| --- | --- | --- | --- |
| 魔法资源 | 客户端 `magic.grs` 的 `Magic/%04d.NIF`、`magic_png.grs` / `magic_dds.grs` 的 `T%04d.NIF` 贴图帧闭包 | 220 NIF / 594 PNG / 621 DDS 归档；白名单 manifest + PNG API；`B-inferred` 候选映射 | 映射非技能表直接引用；DDS 与内嵌像素未进运行时 |
| 技能表现调度 | `EffectManager` 相关控制器与管理链路、`NiFlipController`、`NiGeomMorpherController`、粒子/路径/颜色/UV 控制器 | 固定 16 VFX 槽与 Art 阶段 PNG/WAV 消费真实 `combat.event`；E59 归档 3,889 行 Art、33 个 SkillID、152/153 个 visual 与 54 个 WAV，默认/显式 Art 与 `artPlan` 已接入 | 阶段排期为 ordered fallback；visual 108、sound `23/55/617/618/619/620`、3D 粒子、morph、路径、精确控制器求值与精确事件帧未恢复 |
| 装备挂点 | `FUN_00428c10` Dummy 挂点与武器收放分支；非武器 key 槽条件附件 | 武器/盾牌沿用 `Dummy_weapon_l/r`、`Dummy_shield`；key `5/6/7/9/10/16/17` 映射 8 个 Dummy 挂点并进入统一姿态矩阵；E59 装备近景 8/8，归档 248/248 NIF 可解析 | `NiBillboardNode` 动态绘制、控制器运行时求值、`weapon_ammo`、条件分支、逐装备局部轴向/尺度与精确混合未闭合 |
| 攻击距离 | 原版技能/普攻距离判定与 `OUT_OF_RANGE` 错误语义 | `combat-approach.js` 在保持安全余量的范围内自动接近；服务端仍为唯一距离权威 | 自动接近是 Web 交互补全，不替代原版客户端移动/施法输入状态机 |
| 世界同步 | 原版 Mob 以 **10 Hz** 节拍广播动态状态 | 保留 10 Hz 广播节拍；新 Mob 首次全量，已存在 Mob 仅发动态字段与变化字段，客户端合并 | 字段裁剪与缓存生命周期为 Web 实现；完整原版 opcode/字段布局未替代 |
| 移动/碰撞 | 原版服务端权威坐标、地形禁止格与静态阻挡 | 20 Hz 权威步进 + 浏览器短时预测；E57 下发完整 `tinfo 0x80` 权威禁格 RLE，`terrain-collision.js` 与 `predicted-movement.js` 共享判定，保留边界、矩形障碍与 `blockedX/Y` 分轴滑动 | 建筑、植被与 `ti_node +2` 动态阻挡尚未进入预测 |

## 3. 魔法资源与多帧表现

### 3.1 资源与 API

- `npm run import:magic-assets` 生成确定性归档与压缩清单；清单包含 NIF 控制器摘要、PNG/DDS 帧、缺口与取证边界。
- `src/magic-assets.js` 提供 `/api/magic-assets/manifest` 与 `/api/magic-assets/textures/:stem_:frame.png`；读取经过文件名、清单、根目录与字节数校验，拒绝路径穿越、DDS、未知帧。
- `public/magic-assets.js` 提供一次加载的 manifest 客户端与同步热路径解析器；`public/magic-visual-map.js` 保持 `B-inferred`、`visual-similarity`、`skillIdMapping=not-evidenced`、`timingSource=web-replica-temporary`。

### 3.2 帧回放与延迟修复

- `safeMagicAsset()` 保留完整 `frames[]` 与 `120 ms` 的 Web 临时帧时长。
- 固定 16 VFX 槽新增帧定时器、帧索引与 `data-magic-frame-index`；槽复用与 `clear()` 会同时释放帧计时器。
- `startMagicFrameSequence(slot, magicAsset, token, delayMs)` 只在 `delayMs + frameDurationMs` 后推进第二帧；因此延迟 `230 ms` 的爆点在隐藏等待期保持 `0074_00.png`，出现后完整展示首帧，再进入 `0074_01.png`。
- `game.css` 将原版 PNG 放大：基础 `6.4rem`、投射物 `5rem`、斩击 `6.2rem`、爆点 `7.4rem`、治疗 `8.8 × 9.6rem`，失败时继续回退旧 CSS VFX。

### 3.3 验收

- `scripts/magic-assets-smoke.mjs`：220 NIF、594 PNG、621 DDS；`0176_00 → 0176_01`、`0074_00 → 0074_01`；错误 0。
- E56 历史报告：`output/playwright/magic-assets-browser-report.json`，8,717 B / SHA-256 `41d246cc...`；截图 444,146 B / `1d423d2a...`。E59 历史身份为 11,853 B / `543e2aba...` 与 429,137 B / `01b300b8...`，详见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md)；E60 现行身份见 [R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。
- E56 历史战斗 smoke：自动接近 98.003 单位，HP `5000 → 4984`；普攻 `-16`、火控制 `-20`；VFX `visualSource=client-grs-magic-png-resources`，错误 0；报告 2,054 B / SHA-256 `84ac5e86...`。E59 已切换 Art 31 三阶段 PNG/WAV 与延迟跳字，不再以本段代表当前技能链路。

## 4. 装备挂点、NPC 附件与 3D 舞台

### 4.1 角色装备

- `src/appearance.js` 与 `src/character-appearance.js` 将 key `5/6/7/9/10/16/17` 映射到 `Dummy_ear_l/r`、`Dummy_necklace`、`Dummy_wrist_l/r`、`Dummy_helm`、`Dummy_shoulder_l/r` 共 8 个非武器挂点。
- 不可解析 NIF、纹理为空与无几何物品继续输出精确诊断；817 条无几何装备仍分为 137 视觉槽缺几何、679 纯属性饰品、1 非视觉槽。
- `world-renderer.js` 以统一 `actorModel * boneWeb` 姿态矩阵绘制武器与非武器附件；透明附件进入透明 pass。

### 4.2 NPC 与舞台

- `src/npc-appearance.js` 对保证穿戴掉落的人形怪同样派生 `appearance.attachments`；只统计 `webRenderReady && visible`，不可解析项保留诊断。
- `public/character-stage.js` 的摘要、视觉键、等待逻辑与 dataset 同时跟踪武器与非武器附件；建角预览与角色大厅因此等待全部附件就绪。
- Zone 499：1,645 个战斗人形中，带任一就绪附件的 actor `1,540 → 1,635`；新增 3,270 条就绪附件，全部为双肩挂点；10 个无附件角色保留诊断。

### 4.3 浏览器探针

`scripts/m9-equipment-attachments-probe.mjs` 使用真实 API 装备/卸下 7 件原版物品，覆盖全部 8 个非武器挂点，**10/10** 通过：

- GPU 附件数：基础 `2` → 穿戴 `10` → 卸下 `2` → 复装 `10`；`attachmentLoading=0`、`attachmentErrors={}`、`fallback=0`。
- 像素（crop 95,400）：基础→穿戴 13,138 变化 / 7,884 强变化；穿戴→卸下 12,818 / 7,877；基础→卸下漂移 972 / 234；卸下→复装 8,788 / 6,388。
- E57 历史报告 JSON 211,417 B / SHA-256 `727063ed02ef44bb40f57bd4632df158bd26f2a7a54569fea5cfb48b6945d8c2`，Markdown 1,502 B / SHA-256 `e3aabe29b522efce4fd951650f482013936c29fb8ceacd2ff6ced6b8672c853b`；E56 的 209,910 B / `6ddf03c9...87766` 与 Markdown 1,503 B / `1e4146b0...31231` 仅作历史。E59 恢复装备探针仍为 **10/10**：节锤 `9,662/3,479`、圆月盾 `9,471/6,053`、基线漂移 `0/0`，报告 JSON 190,337 B / `4861ce9d061cea22aac55e7811817d7a84f50f59054fcf9a88551e88fffec7b1`，Markdown 2,017 B / `712911fd8bb90e348e8b585bb52722e86adebb19cf2014fb1de57ce330c95655`。

`scripts/r046-recovered-equipment-probe.mjs` **10/10** 通过：`1039 节锤`（model 135 / texture 49 / `Dummy_weapon_r`）与 `1073 圆月盾`（model 189 / texture 55 / `Dummy_shield`）经真实 API 进入 GPU 与像素链路。E57 历史像素变化（变化/强变化）依次为 `13,691/9,311`、`15,098/9,874`、`11,079/6,176`、`8,567/5,697`、基线漂移 `2,336/441`；E59 复跑为节锤 `9,662/3,479`、圆月盾 `9,471/6,053`、基线漂移 `0/0`，并刷新报告身份为 JSON 190,337 B / `4861ce9d061cea22aac55e7811817d7a84f50f59054fcf9a88551e88fffec7b1`、Markdown 2,017 B / `712911fd8bb90e348e8b585bb52722e86adebb19cf2014fb1de57ce330c95655`。

## 5. 性能、快照与移动预测

### 5.1 渲染热路径

- `world-renderer.js` 复用 Actor 集合、材料请求与外观装备签名缓存；集合同时校验 ID 与对象引用，替换对象时失效。
- `skeletal-animation.js` 复用骨骼姿态缓冲；调色板按 `33 / 66 / 100 ms` 距离档位错峰更新，不改变首帧刷新语义。
- 预载微基准约 **7.5×**；100 Actor 外观解析约 **3.22×**；真实待机姿态约 **1.48×**；135 组矩阵 `maxDiff=0`。
- 组合回归覆盖 89/89，且入口真实帧间隔与移动帧率见下文。

### 5.2 10 Hz Mob 快照增量

`src/realtime.js` 为每个连接缓存 `mobSnapshotCache`。新 Mob 首次全量；后续只发 `x/y/z/hp/maxHp/dirX/dirY/aiState/aggroTargetId` 与变化字段；移除/重生保持正确。客户端 `Object.assign` 合并增量。

| Zone | Mob 数 | 完整字节 | 增量字节 | 缩减 |
| --- | ---: | ---: | ---: | ---: |
| 120 | 77 | 347,260 | 10,316 | 33.7× |
| 199 | 75 | 220,520 | 10,025 | 22.0× |
| 499 | 63 | 174,035 | 8,516 | 20.4× |

### 5.3 移动与碰撞预测

- `public/predicted-movement.js` 新增角色半径与 `canOccupyPrediction()`，分轴处理世界边界、`world.obstacles` 与服务端确认的 `moveBlockedX/Y`。
- `src/realtime.js` 在权威步进中计算每轴阻挡并下发 `movementRules.characterRadius`；`game-app.js` 用真实世界和半径预测，快照到达时按其约束。
- **E59 实现（续接 E57，沿用至 E60）**：服务端从 `zoned/tinfo & 0x80` 生成 `terrain-forbidden-rle-v1`，经 `session.ready` / `travel.arrived` 的 `movementRules.terrainCollision` 下发；`public/terrain-collision.js` 提供共享坐标映射与禁格判定，服务端权威步进与浏览器预测使用同一静态禁格。Zone 399 快照保持 `width=2560 / height=1280 / forbiddenCount=1673855 / runCount=5733 / usable=true`。
- **E59 入口实测（18/18）**：均速 `99.85`、首输入 `43.6 ms`、raw gap p95/max `33.6/33.9 ms`、丢帧 `0`；报告 JSON 19,104 B / SHA-256 `ec9aec08e69985e54c4e27a93ffe30a7a30c9db278085fa9a6bca708b94e0161`，Markdown 1,963 B / SHA-256 `3dca38b3664566f19d65396d3d59766edf6bc88341dc7180a2c0f2973fd36369`。E57 历史读数 `100.17 / 40.3 ms / 33.5/33.6 ms` 仅作对照。
- **E56 历史实现（17/17）**：首次输入延迟 `43.6 ms`；`averageSpeed=99.9`、`medianMovingFrameSpeed=100`、`movingFrameRatio=1`；原始帧间隔 p95/max `33.5/33.6 ms`；主循环 p95/max `6.8/7.7 ms`；报告 JSON 17,123 B / `8d67b5957fc4777f7dec5540955d0c6d8c1d2557a51ff22af64e411000ef8e66`，Markdown 1,820 B / `11397da70d1a151b082ad539da79a70731dbf86820f30e81f089815444619159`，仅作历史。
- 当前边界：静态 `tinfo 0x80` 禁格已完整进入预测；建筑、植被与 `ti_node +2` 动态阻挡仍未进入，不能把预测视为完整客户端物理。

## 6. 行为文案与成长口径修正

- 现行升级不新增技能点，学习技能仍消耗 1 点；`public/app.js` 工作台说明与 `public/game-app.js` 升级提示已同步，不再显示“获得 0 点技能点”。
- 36 个是隐藏 `ZoningPoint` 触发方向，不是 36 个可见实体门；E54 起运行世界 0 个可见临时门模型。
- 非武器装备附件已由 key `5/6/7/9/10/16/17` 接入并实测；仍不能写成完整原版换装。
- 魔法特效已支持多帧候选回放；仍不能写成原版技能特效链 1:1 恢复。

## 7. 测试与回归

- 魔法与战斗反馈：`test/magic-assets.test.js`、`test/combat-feedback.test.js` 审查修复后 **13/13**；新增延迟爆点帧计时断言。
- 装备/舞台/Mob Runtime：定向 **60/60**，关联批次 **19/19**；浏览器附件探针 **10/10**。
- 渲染/移动/快照/实时：`predicted-movement`、`movement`、`mob-snapshot-delta`、`realtime`、`mob-runtime`、`world-render-performance` 等定向通过。
- E59 历史定向：`test/combat-art.test.js` **7/7**、`test/appearance-assets.test.js` **4/4**、Art/建角/反馈 7 文件 **52/52**、R050 相关 10 文件 **105/105**；装备近景 **8/8**、R-046 恢复装备探针 **10/10**。E57 的 `spell-evidence` **6/6**、相关 8 文件组合 **65/65** 与 M9 附件探针 **10/10** 保留为历史基线。E60 现行本章 14 文件定向 **127/127**，R-046 恢复装备探针 **12/12**，详见 [R052](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。
- E59 历史全量 Node：**495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**，`duration_ms=158476.7236`；唯一失败为既有外部 VMDK 描述符 `test/zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`。E60 现行全量 Node：**512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**，`duration_ms=183249.8345`；唯一失败仍为既有外部 VMDK `zoning-points.test.js:96/106` 的 `1887 !== 1909`，不得写成全绿。E58 的 **479/478/1**、E57 的 **453/452/1** 与 E56 的 **441/440/1** 均仅作历史。

## 8. 未完成边界

1. 技能/施法动作到 magic ID 的精确映射、帧时长、控制器求值、3D 粒子、morph、DDS/内嵌像素、事件帧、命中时刻与音效。
2. `NiPathController` / `NiUVController` / `NiAlphaController` 运行时关键帧求值；`weapon_ammo`、条件 key 槽分支、`b0/bit8/effect/sound`、装备 `TObjects` join、逐件局部轴向/尺度与透明武器逐件验收。
3. 原版 `replace/multiply/diffuse` 精确混合、索引 0 清除语义、基础 `lookcode.txt` 预设最终合并。
4. 建筑、植被与 `ti_node +2` 动态阻挡；完整原版战斗/成长/技能公式、复杂场景合批与更多硬件/六区性能认证。
5. `SkillID → ArtID / magic ID / effectSourceId`、Art→magic 资源与事件时序；WAV 文件闭包与技能音效触发链。

## 9. 复现

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
npm run import:appearance-assets
npm run import:spell-evidence
node --test test/magic-assets.test.js test/combat-feedback.test.js test/spell-evidence.test.js
node scripts/magic-assets-smoke.mjs
node scripts/m9-equipment-attachments-probe.mjs
node scripts/r046-recovered-equipment-probe.mjs
node scripts/client-entry-flow-smoke.mjs
node scripts/combat-feedback-smoke.mjs
node --test --test-reporter=spec --test-concurrency=2
```

当前总记录与扩展边界见 [R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md](R049-TERRAIN-SPELL-EVIDENCE-RECOVERY.md)。
