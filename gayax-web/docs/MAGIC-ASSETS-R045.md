# 原版魔法特效资源归档、R-045 基线、R-046 多帧接入与 E57 技能证据

> 日期：2026-12-16（E57/E58 更新：2026-12-17）
> 证据：E58 / R-050（续接 E57 / R-049；R-045 第一阶段续接 E55）
> 范围：只读解码 `magic.grs`、`magic_png.grs`、`magic_dds.grs` 与 `sounds.grs`；归档魔法 NIF/PNG/DDS、`art.dat`、`Art.{frm,MYD}` 与 `spellsound.txt`，并保持 Art 阶段 PNG/WAV 与原版 PNG 回退帧反馈。未修改原客户端、旧服务端或 VMDK。

> **E60 / R-052 现行状态（2026-12-17）**：Art 归档重导为 `gayax-combat-art.json` **32,324,872 B** / `dc1c5a1e5f6cab43df0dc0030bb1054ea8fd9e8f19eaf764287b321f367576a7`，manifest **11,350 B** / `9dfadaf75e5626ed25b7b1fc7fd5d32a41028b64ce73b90bbc25942b1c54cf1f`；E59 的 `32,323,450 B / 18839c73...` 与 `9,928 B / 46cce030...` 为历史归档。E60 补齐公共槽 `3001`、六职业第二槽及抄写/升阶/end Art 重建；`combat-feedback-browser-report.json` 为 `passed`（无 `assertions` 数组），覆盖普攻 `-16`、Art 31 `-20` / `2500 ms` / 三阶段 PNG 与 WAV、缩小动态、闪避、暴击、玩家受击与移动端；`magic-assets-browser-report.json` 为 `passed`，候选帧预热 **41/41**。`SkillID → magic ID` 仍为 `B-inferred`，Art ordered fallback、服务端即时结算/客户端延迟表现、visual 108、6 个缺失音效与 3D 粒子/morph/内嵌 DDS 未闭合。本章 14 文件定向重跑 **127/127**；全量 Node **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（唯一既有外部 VMDK 失败），详见 [R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。

> **E59 / R-051 历史状态（2026-12-17）**：技能施法继续优先走原版 Art 表与 `artPlan`：`Art.{frm,MYD}` 全量归档 3,889 行（3,888 有效、ArtID 0 占位）、33 个 SkillID、54 个 WAV（6,999,334 B），152/153 个 visual ID 闭合为四位 stem 的原版 PNG 帧；六职业默认 Art 为 `2011/5521/2511/4111/1011/31`、共享 `3001`。E59 当轮归档为 `gayax-combat-art.json` 32,323,450 B / `18839c73de481b0f89980206344fe7f6a326581f139a5b01d92d8225a957f19c` 与 manifest 9,928 B / `46cce0301e909e5d9c6c697b83c7722c5ef3c3b1c02cb85945d9a5f0e7626525`。火控制 `skillId=20 / Art 31` 在 E59 复跑中播放 `0065_00.png / 0026_00.png / 0027_00.png` 与 `fire_cast1.wav / fire_hit2.wav`，按命中时刻延迟 `2500 ms` 跳字。Art 阶段排期仍为 `web-replica-ordered-fallback`，服务端即时结算、客户端仅延迟表现，3D NIF/粒子与精确事件帧尚未恢复。详见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md)。

> **E58 / R-050 历史状态（2026-12-17）**：E58 已将原版魔法 PNG 候选回退与 Art 阶段 PNG/WAV/延迟跳字接入浏览器；其初次复跑身份、像素计数和 `SkillID → magic ID` 的 B-inferred 回退口径以 [R050-RUNTIME-PACING-SKILL-FEEDBACK-EQUIPMENT.md](R050-RUNTIME-PACING-SKILL-FEEDBACK-EQUIPMENT.md) 及历史记录为准。

> **E59 / C46 历史状态（2026-12-17）**：E57 的 `npm run import:spell-evidence` 与 art.dat / spellsound.txt 最小证据继续保留：`art.dat` 为 **3,899 槽 / 3,889 声明 / 3,888 非占位记录 / 10 尾部空槽**，`spellsound.txt` 为 **2,248 B / 109 条有效映射**，`spell-evidence` **6/6**。E59 新增 `npm run import:combat-art`，合并 `Art.{frm,MYD}`、`art.dat`、`spellsound.txt`、`sounds.grs` 与魔法资源清单，归档 **3,889 条物理记录（3,888 有效、ArtID 0 占位）、33 个 SkillID、152/153 个 visual 与 54 个有效 WAV（6,999,334 B）**；E59 当轮归档 JSON 32,323,450 B / `18839c73de481b0f89980206344fe7f6a326581f139a5b01d92d8225a957f19c`，manifest 9,928 B / `46cce0301e909e5d9c6c697b83c7722c5ef3c3b1c02cb85945d9a5f0e7626525`。六职业默认 Art 为 `1→2011 / 2→5521 / 3→2511 / 4→4111 / 5→1011 / 6→31`、共享 `41→3001`；显式 Art 校验与 `combat.event.artPlan` 驱动阶段 PNG/WAV 与 `hitAtMs` 延迟跳字已通过 Chromium smoke（普攻 `-16`、Art 31 `-20`、visual `65/26/27`、`2,500 ms` 延迟、错误 0）。剩余边界为 visual 108、sound `23/55/617/618/619/620`、阶段 ordered fallback、服务端即时结算与精确事件帧。E59 全量 Node **495 tests / 494 pass / 1 fail**（`duration_ms=158476.7236`），唯一失败仍是既有外部 VMDK `1887 B ≠ 1909 B`；E57 的 `453/452/1` 与 8 文件组合 **65/65** 仅作历史。详见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md)。

> **E56 / R-046 历史状态（2026-12-16）**：本文保留 R-045 第一阶段与 E55 历史记录；E56 运行时已从“仅显示首帧”推进为 **`B-inferred` 候选帧闭包多帧回放**。16 个 VFX 槽按 `120 ms` Web 临时帧时长推进 `frames[]`（例如 `0176_00 → 0176_01`、`0074_00 → 0074_01`），槽复用与 `clear()` 会同时清理帧计时器；延迟 `230 ms` 的命中爆点只在延迟结束并展示首帧后才推进第二帧。原版 PNG 已放大显示，错误 0；E56 `magic-assets` + `combat-feedback` 定向 **13/13**。精确 `SkillID → magic ID`、真实帧间隔、3D 粒子、morph、内嵌 `NiPixelData`、DDS、事件帧/命中时刻与音效仍未闭合。详见 [R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md](R046-INTERACTION-PERFORMANCE-MAGIC-ATTACHMENTS.md)。

## 1. 结论

本轮完成 R-045 的**资源归档与候选帧运行时接入**，尚未完成原版特效链的逐项精确复原：

1. `magic.grs` 的 **220/220** 个 NIF 均完成块级解码，归档 220 个 NIF、594 张 PNG、621 张 DDS，共 1,435 个源条目；新增 `npm run import:magic-assets` 可确定性重跑。
2. 魔法 NIF 扩展 43 种块类型与 21 种额外块类型，完整解析 25,437 / 31,310 个块；粒子系统、`NiPixelData`、光源等 5,873 个块保留原档，没有伪造解析结果。
3. 新 API 提供压缩清单 `/api/magic-assets/manifest` 与白名单 PNG `/api/magic-assets/textures/:stem_:frame.png`；运行时不暴露任意归档路径。
4. `game-app.js` 启动时加载清单并建立同步候选解析器，真实 `combat.event` 的斩击、投射物、爆点和治疗光环可优先显示原版 PNG，无法使用时保留原 CSS 特效回退。
5. 真实 Chromium 验证原版 PNG HTTP 200 与解码、DOM `data-magic-asset` / `--fx-magic-image`、伪元素计算样式和计时清理；另以真实游戏战斗冒烟确认普攻与火控制 VFX 的 `visualSource` 已切换为 `client-grs-magic-png-resources`。

**重要边界**：当前 `SkillID → magic ID` 仍是 `B-inferred` 目视候选映射，未由技能表、脚本或反汇编证实；运行时已按候选帧闭包多帧回放 PNG，但这仍不是 `NiFlipController` 精确时序，也尚未完成 3D 粒子系统、morph 顶点求值、内嵌 `NiPixelData` 解码、DDS 运行时加载、精确事件帧/命中时刻与音效。

## 2. 原资源归档

| 包 | 根路径 | 条目 | 原始字节 | SHA-256 |
| --- | --- | ---: | ---: | --- |
| `Resource/magic.grs` | `/model/magic` | 220 NIF | 25,183,388 | `0ffb72655f574d796e0573b801dae58884d66ac86be11619904a55d80d386afc` |
| `Resource/magic_png.grs` | `/textures/magic` | 594 PNG | 6,869,594 | `439f6295a3a3de17e33705d2135fd74f5e38e7a9547e6a4897412fa309c5854b` |
| `Resource/magic_dds.grs` | `/textures/magic` | 621 DDS | 6,472,909 | `db51bf1672aaaf3b4f16e77e6cec675286a689ae8386a38388d895e2b7807e81` |

归档位置：

- `imports/gayax-magic-assets/source/nif/`：220 个
- `imports/gayax-magic-assets/source/png/`：594 个
- `imports/gayax-magic-assets/source/dds/`：621 个
- `imports/gayax-magic-assets.json`：10,938,341 B，SHA-256 `2931fab9e64e882f8f534c3dcd75e8c396f57364f0bd8915ba7f20b20b995a7e`
- `imports/gayax-magic-assets.manifest.json`：1,267,176 B，SHA-256 `b8c22f32ad62fa428905365471e27386c9e573adcf1ee9d5c5a5373e6421ac20`

导入器对全部输入记录包路径、条目名、偏移、存储长度、解码字节数、输出路径与 SHA-256，并在临时目录连续重跑时验证 metadata、manifest 与抽样资源字节完全一致。

## 3. NIF 解析与控制器

`src/nif-format.js` 保持默认调用约定不变，新增按需启用的导出：

- `NIF_MAGIC_BLOCK_TYPES`：43 种
- `NIF_MAGIC_EXTRA_BLOCK_TYPES`：21 种
- `NIF_MAGIC_PARSED_BLOCK_TYPES`：魔法包专用的额外已解析块，仅包含有明确布局证据的控制器与数据块

统计：

| 项目 | 数量 |
| --- | ---: |
| 总块 | 31,310 |
| 已解析 | 25,437 |
| 原样保留 | 5,873 |
| 静态 shape | 2,136 |
| 顶点 | 113,366 |
| 三角 | 153,570 |
| 外部 `NiSourceTexture` | 546 |
| 内嵌 `NiSourceTexture` | 643 |
| `NiPixelData` 块 | 643 |

已解析控制器：

| 控制器 | 数量 |
| --- | ---: |
| `NiAlphaController` | 888 |
| `NiVisController` | 37 |
| `NiMaterialColorController` | 9 |
| `NiFlipController` | 82 |
| `NiGeomMorpherController` | 251 |
| `NiPathController` | 562 |
| `NiUVController` | 14 |
| `NiKeyframeController` | 1,821 |

其中 `NiFlipController` 记录贴图槽、帧间隔与完整贴图引用序；`NiGeomMorpherController` 记录 morph 数、相对目标、顶点数与各 morph 的关键帧数；`NiAlphaController` / `NiVisController` 等记录目标块与控制数据引用。当前仅归档控制数据，尚未把全部控制器求值为 WebGL 动画。

保留原档的 5,873 个块包括 `NiKeyframeData` 1,821、`NiParticleSystemController` 801、`NiParticleGrowFade` 801、`NiRotatingParticles` 782、`NiRotatingParticlesData` 782、`NiPixelData` 643、`NiGravity` 141、`NiTextureEffect` 23、`NiParticleRotation` 19、`NiParticleMeshes` / `NiParticleMeshesData` / `NiParticleMeshModifier` 各 17、`NiPointLight` 3、`NiAutoNormalParticles` / `NiAutoNormalParticlesData` / `NiPalette` 各 2。

## 4. 纹理闭包与缺口

- PNG：206 个 stem、594 帧；DDS：215 个 stem、621 帧。
- 仅 PNG：`0190`；仅 DDS 回退：`0204–0213`；无任何媒体资产：`0214–0217`。
- 206 个 NIF 有 PNG，215 个 NIF 有 DDS；NIF 引用的 28 个 PNG 外帧缺失都有同名 DDS 对应，1 个 DDS 缺失有同名 PNG 对应，**完全缺失的外部帧为 0**。
- 归档没有把 DDS 转成伪 PNG，也没有解码 643 个内嵌 `NiPixelData`；白名单接口仅提供实际存在的 PNG。

## 5. 候选视觉映射（B-inferred）

`src/magic-visual-map.js` 以 `magic_png.grs` 缩略图的目视相似度建立候选表，所有结果显式携带：

- `confidence: "B-inferred"`
- `evidence: "visual-similarity"`
- `skillIdMapping: "not-evidenced"`
- `timingSource: "web-replica-temporary"`

| 主题 | slash | projectile | burst | heal-aura |
| --- | --- | --- | --- | --- |
| physical | `0003` | `0203` | `0068` | `0003` |
| fire | `0065` | `0176` | `0074` | `0074` |
| water | `0052` | `0052` | `0052` | `0052` |
| wind | `0080` | `0080` | `0075` | `0075` |
| earth | `0015` | `0016` | `0068` | `0015` |
| nature | `0069` | `0069` | `0069` | `0069` |
| arcane | `0079` | `0079` | `0079` | `0079` |
| holy | `0068` | `0068` | `0068` | `0093` |
| heal | `0093` | `0093` | `0093` | `0093` |
| song | `0080` | `0079` | `0075` | `0093` |

别名：`critical / damage / dodge / kill → physical`、`ice → water`、`lightning → wind`、`light → holy`。这些主题名来自现有 Web 临时表现分类，不是原版技能枚举证据。

## 6. API、运行时与游戏接线

### 服务端

- `src/magic-assets.js` 提供缓存元数据、压缩清单与白名单 PNG 读取；读取时校验文件名格式、清单登记、解析后路径根目录与文件字节数。
- `GET|HEAD /api/magic-assets/manifest`：压缩清单，约 1.27 MB，包含 counts、NIF 控制器摘要、PNG/DDS 条目、映射来源与缺口。
- `GET|HEAD /api/magic-assets/textures/<stem>_<NN>.png`：白名单原版 PNG，支持条件缓存头与 HEAD，拒绝路径穿越、DDS、未登记帧与不存在帧。

### 浏览器客户端

`public/magic-assets.js` 导出：

- `createMagicAssetClient({ baseUrl, textureBaseUrl, fetchImpl })`：加载一次清单并缓存 Promise，提供 `resolve()` / `createResolver()` / `textureUrl()`。
- `createManifestVisualResolver(manifest)`：同步解析器，适合战斗事件热路径。
- `resolveMagicAssetVisual(descriptor, manifest)`：按 `effectType/style` 与 `tone` 选择候选帧闭包，返回首帧兼容 URL、全部帧 URL/元数据与取证边界。

### 战斗反馈

- `buildCombatFeedback(payload, { magicVisualResolver })` 保持旧调用兼容；不传解析器时不生成 `magicAsset`。
- 传入同步解析器时，为每条 VFX 追加 `magicAsset`；投射物与爆点分别选择对应帧闭包。
- `createCombatFeedbackRuntime()` 将原版 PNG 写入 `data-magic-asset`、`data-magic-frame-index`、`data-visual-source="client-grs-magic-png-resources"` 与 `--fx-magic-image`，CSS 在 `.combat-vfx[data-magic-asset]::before` 使用原图；多帧槽按 `frames[]` 推进，延迟 VFX 在 `delayMs + frameDurationMs` 后才切到第二帧；计时结束后清除标记、帧索引、计时器与变量。
- `public/game-app.js` 在启动时异步加载 resolver，`handleCombatEvent()` 将其传入 `buildCombatFeedback()`；加载失败时保持旧 CSS 临时表现并把诊断状态记为 `error`。角色资产诊断新增 `magicAssets.status` 与 `runtimeSource`。

回退顺序：原版 PNG 候选可用时显示候选帧；模块或清单加载失败、映射缺失、图片加载失败时仍保留现有 CSS 斩击/投射物/爆点/治疗光环，不阻断战斗事件。

## 7. 浏览器与自动化验收

### 7.1 独立 Playwright 冒烟

脚本：`scripts/magic-assets-smoke.mjs`（进程内 `:memory:` 服务端 + 真实 Chrome headless / D3D11）

- 清单确认 220 NIF、594 PNG、621 DDS，`provenance.confidence=B-inferred`、`skillIdMapping=not-evidenced`。
- 浏览器以 `fetch + createImageBitmap` 解码 `0003_00.png`（64×128）、`0176_00/01.png`（32×32）、`0074_00/01.png`（128×128）、`0093_00.png`（128×128），全部 HTTP 200。
- 火控制 VFX 在 DOM 中激活 `projectile → 0176_00.png` 与 `burst → 0074_00.png`，随后分别推进到 `0176_01.png` 与 `0074_01.png`；延迟爆点在隐藏等待期保持首帧。伪元素计算背景图分别为对应 API URL；结束后活动槽、帧索引、`data-magic-asset` 与 `--fx-magic-image` 全部清零。
- 浏览器控制台、页面异常、请求失败、HTTP ≥400 与服务端错误均为 0。
- E59 报告：`output/playwright/magic-assets-browser-report.json`（11,853 B / `543e2aba29bbd9bd7b7d7144b216b516b4b05421fc87be8e9c7aca6fcf8b2dd1`）；脚本以延迟 `600 ms` 的爆点明确断言等待期保持 `0074_00`、出现后进入 `0074_01`。
- E59 截图：`output/playwright/magic-assets-browser-smoke.png`（429,137 B / `01b300b86c13b274e70f073cbab15bbec7282cb86908c1e67548a95b879be88c`）。
- E56 历史报告 `8,717 B / 41d246cc...` 与截图 `444,146 B / 1d423d2a...` 仅作历史。
- 更早 R-045 报告 `4,947 B / 342c44cd...1f991e` 与截图 `408,980 B / 9d68d320...de488d` 仅作历史记录。

### 7.2 真实游戏战斗联动

E58 起 `scripts/combat-feedback-smoke.mjs` 通过真实账号、WebSocket、普通攻击与技能 20 广播验证：

- 普攻斩击 VFX 的 `visualSource` 为 `client-grs-magic-png-resources`，伤害 `-16` 仍由固定跳字槽显示。
- 火控制技能（`skillId=20`）使用 Art 31 阶段计划：`start / visual 65 / 0065_00.png`、`charge / visual 26 / 0026_00.png`、`hit / visual 27 / 0027_00.png`，伤害 `-20` 与“火控制”徽标在 `2500 ms` 延迟后展示；WAV `fire_cast1.wav` 与 `fire_hit2.wav` 均加载成功。
- 减弱动效模式保持三阶段 PNG 与受击数字可见、动画全部 `none`；结束后跳字与 VFX 活动槽位为 0；浏览器控制台、页面、请求、HTTP ≥400 与服务端错误均为 0。
- E59 复跑报告：`output/playwright/combat-feedback-browser-report.json`（26,198 B / SHA-256 `1e2e6f1e573bbf84e1ec5ae454ecf7588d9f51e4a874e28ed5434ca83a581cff`）；`combat-feedback-skill-burst.png`（481,339 B / `83e58e55daef98a66a6096d5ceab4cc0c121d859f187892bc852b0733bbd04b2`）；`combat-feedback-skill.png`（477,539 B / `02777df3b633bbcd1db3eadd92ead28a738410064d616f8963c0775d1b145d0a`）；`combat-feedback-basic.png`（476,703 B / `131fd0f08d595a6e71a2d302c9514b9934487d6eafe701f2b820aa0dd86c5c85`）；`combat-feedback-reduced-motion.png`（486,424 B / `9a98c292bec8e8aee8ad41b61daa57fa15b7ead30d58e350a40878f7d87dc991`）；basic `2,020/1,345`、cast `2,303/1,549`、hit `4,704/1,712`、reduced `10,607/7,779`，`recoveredSlots=0`、错误 0。

E56 历史口径（原 `0176/0074` 魔法候选链路，仅作回退基线）：

- 当时火控制投射物与爆点 VFX 的 `visualSource` 均为 `client-grs-magic-png-resources`，伤害 `-20`、`skillId=20` 与 `from/to` 投影通过。
- 动画结束后活动槽位为 0；浏览器控制台、页面、请求、HTTP ≥400 与服务端错误均为 0。
- 当时复跑报告为 `output/playwright/combat-feedback-browser-report.json`（2,054 B / `84ac5e8654f6d7458626514d10cc6014b63f159f804bcad7fe2075fc34fd5bec`），自动接近 98.003 单位。
- 截图：`combat-feedback-basic.png`（1,461,624 B / `03bad80518c0b851ace0b27541248bf41df6ac07b5cfaf047cf24632227ffe59`）、`combat-feedback-skill.png`（1,469,017 B / `4dcaad2d7f3d2439529eadba263be2d91d163cbb13d52d835a4c05b275b9edd8`）。

### 7.3 Node 回归

```powershell
cd gayax-web
node --test --test-reporter=spec test/combat-art.test.js test/magic-assets.test.js test/combat-feedback.test.js test/portal-assets.test.js test/keyframe-format.test.js test/grs.test.js
node scripts/magic-assets-smoke.mjs
node scripts/combat-feedback-smoke.mjs
```

Art 专项 `test/combat-art.test.js` **7/7**；Art/建角/反馈 7 文件组合 **52/52**；R050 相关 10 文件组合 **105/105**；GRS、KF、门户按需扩展、魔法归档/确定性/白名单/HTTP/可选反馈注入与 Art 归档/选择/API 均通过。E56 审查修复延迟爆点首帧后，`test/magic-assets.test.js` + `test/combat-feedback.test.js` 当时定向 **13/13** 通过。

E57 技能证据定向：`node --test --test-reporter=spec test/spell-evidence.test.js` **6/6**，E57 当轮 8 文件组合 **65/65** 与全量 **453/452/1** 均保留为历史。E59 全量为 **495 tests / 494 pass / 1 fail / 0 cancelled / 0 skipped**（`--test-concurrency=2`，`duration_ms=158476.7236`），唯一失败仍是既有外部 VMDK `test/zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`；E56 的 **441/440/1** 仅作历史。

## 8. 明确边界与后续

本阶段可称为“原版魔法与 Art 资源已归档，Art 阶段 PNG/WAV 与魔法候选帧回退已接入 Web 战斗反馈”，**不能**称为原版技能特效链已 1:1 恢复：

- 自 E58 起，默认 ArtID 映射、显式 Art 校验、Art 表与 `art.dat` 对齐及 152/153 个 visual ID → 四位 PNG stem 已闭合；基础普攻与无 Art 计划回退仍使用 `B-inferred` 的 `SkillID → magic ID` 主题选择。
- Art `start/charge/hit` 延迟仍为 `web-replica-ordered-fallback`；`visualstart/visualend` 原值不解释为 PNG 帧号，slot 1..4 业务语义、精确事件帧与 bullet/recast tick 未恢复。服务端仍即时结算伤害，客户端仅延迟表现。
- visual 108（Art 3151..3160）与 sound 23/55/617/618/619/620 仍未闭合；3D NIF、粒子、billboard、路径/重力、morph 顶点完整求值、材质颜色/Alpha/UV 控制器逐帧求值仍未实现。
- 尚未解码 643 个内嵌 `NiPixelData`，未在浏览器运行 DDS；`0204–0213` 当前无可直接显示 PNG；魔法候选帧的 `NiFlipController` 精确时序与 `120 ms` 帧时长仍为 Web 临时口径。
- 尚未恢复事件帧、命中时刻、投射物真实轨迹、音效触发链与技能级差异；`art.dat` 已归档 3,888 条非占位记录，`spellsound.txt` 已确认 109 条 `effectSourceId → WAV` 表级映射，但 Art 字段业务语义、WAV 文件闭包与技能调用链仍未闭合；`magic.grs` 的完整资源/控制器证据与战斗事件时序仍需互证。
- 固定跳字槽的伤害数字本身仍是 Web 临时表现；本轮只把 VFX 的视觉底图换成原版 PNG 候选，不改变服务端伤害公式与跳字规格。

后续应优先闭合：技能/施法动作与 magic ID 证据、真实 `NiFlipController` 帧时长与控制器求值、透明/加色混合与粒子批处理、内嵌像素解码/DDS 运行时、命中事件帧与音效，以及隐藏技能/被动/治疗等全事件浏览器矩阵。
