# R-049 · 地形禁止格预测、控制器装备恢复与技能证据归档

> 日期：2026-12-17
> 证据：E57（续接 E56；R-049 / R-046 / R-045）
> 链路：C44
> 范围：在既有原客户端/服务端资源与逆向证据上，补齐服务端 `tinfo 0x80` 地形禁止格的浏览器预测快照、恢复 5 个含控制器块的装备 NIF 静态几何、归档 `art.dat` / `spellsound.txt` 最小技能证据切片，并完成浏览器与 Node 验证；未修改原客户端、旧服务端、资源包或 VMDK，未操作虚拟机 GUI。

> **E60 / R-052 现行更新（2026-12-17）**：5 个恢复装备 NIF（`135/189/294/305/307`）已接入 `public/nif-controller-runtime.js` 的关键帧、Path/UV/Alpha 与动态 Billboard 求值，5 个网格包不再跳过 34 个 Billboard 平面；导出 14 张原生 NIF 纹理，5 个网格包共引用 8 张且全部 API 可访问；浏览器实装 `135/189` 实际请求 3 张，`294/305/307` 仅网格包/单测验证，R046 探针为 **12/12** 断言全 `true`。Art 侧补齐公共槽 `3001`、六职业第二槽与抄写/升阶/end Art 重建，战斗反馈已验证普攻/Art 31/闪避/暴击/玩家受击/移动端。本章 14 文件定向重跑 **127/127**；全量 Node 为 **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（唯一失败仍是既有外部 VMDK 漂移）；现行数据与产物哈希见 [R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md](R052-RUNTIME-PACING-LIGHTING-COMBAT-EQUIPMENT.md)。

> **E58 / R-050 历史进展（2026-12-17）**：在本文 E57 最小证据切片之上，已新增 `gayax-combat-art` 归档，读取 `Art.{frm,MYD}` 3,889 行（3,888 有效、1 占位）并与 `art.dat` 非占位 ArtID 逐项匹配，闭合 54 个 WAV 与 152/153 个 visual ID；默认 Art 映射、显式 Art 校验、`combat.event.artPlan` 与 Art 31 浏览器的 PNG/WAV/延迟跳字链路已接入。E57 的 `not-evidenced` 记录保留为当轮边界；E58 当轮未闭合项为 Art 阶段排期、`visualstart/visualend` 语义、visual 108、6 个缺失 sound ID、3D NIF/粒子与精确事件帧，详见 [R050-RUNTIME-PACING-SKILL-FEEDBACK-EQUIPMENT.md](R050-RUNTIME-PACING-SKILL-FEEDBACK-EQUIPMENT.md)。

> **E59 / R-051 历史进展（2026-12-17）**：Art 归档字段拼写已修正并重导为 32,323,450 B / `18839c73...`；外观归档因依赖 `gayax-character-init.json` 刷新为 `ebea7871...`，E57 测试口径由 8 文件 65/65 保留为历史。E59 同时补齐环境旋转/缩放、环境 NIF 与括号贴图恢复、`type6/type10` 分类，并将全量 Node 推进至 **495 tests / 494 pass / 1 fail**（唯一失败仍为既有外部 VMDK 漂移）；该轮归档、R046 **10/10** 与“控制器尚未求值”均按历史快照阅读，E59 状态见 [R051-ART-RUNTIME-WORLD-FIDELITY.md](R051-ART-RUNTIME-WORLD-FIDELITY.md)。

## 1. 结论

1. **地形碰撞预测已使用权威禁止格**：服务端从 `zoned/tinfo*.raw` 的 `0x80` 位生成 `terrain-forbidden-rle-v1` RLE 快照，经 `sessionPayload.movementRules.terrainCollision` 在入场与换图时下发；浏览器共享 `public/terrain-collision.js` 的坐标映射与 RLE 判定，客户端预测不再只检查世界边界和静态矩形障碍。Zone 399 实测 `width=2560, height=1280, forbiddenCount=1673855, runCount=5733, usable=true`；入口 **18/18**，移速均值 **100.17**、首输入 **40.3 ms**、原始帧间隔 p95/max **33.5/33.6 ms**、主循环 p95/max **9/9.3 ms**。
2. **5 个控制器装备 NIF 恢复静态渲染**：`APPEARANCE_NIF_PARSE_OPTIONS` 按需启用 `NiAlphaController / NiFloatData / NiPathController / NiPosData / NiUVController / NiUVData`，装备归档达到 **248/248 NIF 可解析、unsupportedItemNifs=0**，总计 **2,568 blocks / 356 shapes / 46,069 vertices / 51,522 triangles**。M9 附件探针 **10/10**；新增 R-046 恢复装备探针 **10/10**，`1039 节锤`（model 135 / texture 49 / `Dummy_weapon_r`）与 `1073 圆月盾`（model 189 / texture 55 / `Dummy_shield`）均进入真实 API、GPU 附件与像素链路。
3. **技能证据最小切片已归档且不越界**：`art.dat` 固定槽结构、ArtID、GBK 名称与四段描述文本已确定性解析；`spellsound.txt` 确认 **109** 条 `effectSourceId → WAV` 映射（`401–496` 96 条、`600–605` 6 条、`610–616` 7 条；`606–609` 为空行）。本归档没有证明 `SkillID → ArtID / magic ID / effectSourceId`，所有未证明映射显式标为 `not-evidenced`。

**严格边界**：恢复的是 5 个 NIF 的静态几何、纹理、骨骼挂点与 HTTP 网格包；`NiPathController`（135/294）、`NiUVController`（305/307）与 `NiAlphaController`（189/305/307）的运行时动画求值仍未实现。技能侧只闭合 `effectSourceId → WAV` 原表映射，没有闭合从 Skill 到 Art/Magic/Sound 的调用链或播放时序。建筑/植被碰撞与 `ti_node +2` 动态阻挡仍未进入预测。

## 2. 原版实现对照

| 子系统 | 原版 / 逆向证据 | E57 Web 实现 | 保留边界 |
| --- | --- | --- | --- |
| 地形静态碰撞 | 服务端 `zoned/{height,tinfo}<zone>.raw`；`tinfoByte & 0x80` 为禁止格，世界坐标与栅格比例为 `width / mapWidth` | `src/terrain.js` 将禁止格编码为 `terrain-forbidden-rle-v1` 并缓存；`src/realtime.js` 在 `session.ready` 与 `travel.arrived` 的 `movementRules.terrainCollision` 下发；`public/terrain-collision.js` 与 `public/predicted-movement.js` 共享坐标换算和禁格判定 | 服务端仍是最终权威；仅覆盖 `tinfo 0x80`，不含建筑/植被动态阻挡、落点修正或 `ti_node +2` |
| 装备控制器 NIF | 原客户端 `Resource/item.grs` 的 NIF 含 `NiAlphaController / NiPathController / NiUVController` 及对应数据块 | `src/appearance-mesh.js` 与导入器统一启用验证过布局的控制器块；恢复 135/189/294/305/307 的静态 shape、顶点、三角形、纹理与挂点 | 控制器仅解析归档，未对路径、UV 或 Alpha 关键帧做运行时求值 |
| 技能证据 | 客户端 `lang/936/dats/art.dat` 与 `Resource/sounds.grs` 内 `/spellsound.txt` | `src/spell-evidence-format.js` 确定性解析并保留逐槽/未知区哈希；`scripts/import-gayax-spell-evidence.js` 归档原文件、规范化 JSON 与 manifest | `skillIdToArtId / skillIdToMagicId / artIdToMagicId / skillIdToFieldToMagicResource / skillIdToEffectSourceId / playbackTiming` 均为 `not-evidenced` |
| 浏览器验收 | 真实 Chromium + 本机 `3000` 服务；进程内 `:memory:` SQLite 隔离装备探针 | `client-entry-flow-smoke.mjs` **18/18**；`m9-equipment-attachments-probe.mjs` **10/10**；`r046-recovered-equipment-probe.mjs` **10/10** | 性能与像素数据代表本机测试当次；不替代六区全量硬件认证 |

## 3. R-049 地形禁止格客户端预测

### 3.1 实现

- `public/terrain-collision.js` 统一 `terrainTileIndex()`、RLE 编解码、快照可用性检查、版本与摘要输出；`src/terrain-format.js` 复用同一坐标函数，消除服务端/浏览器半偶取整漂移。
- `src/terrain.js` 的 `terrainCollisionSnapshot()` 按 Zone 缓存 `tinfo & 0x80` RLE 快照；`src/realtime.js` 在 `sessionPayload()` 写入 `movementRules.terrainCollision`，初次入场和 `travel.arrived` 同步更新。
- `public/game-app.js` 在每次会话载荷中刷新 `state.world.terrainCollision`，并把 `terrainCollisionUsable` 与摘要写入诊断；`public/predicted-movement.js` 的 `canOccupyPrediction()` 在边界、矩形障碍外增加权威禁止格判定。
- 服务端 `terrainCollisionSnapshot` 仍作为最终物理裁决；预测只消除网络往返期间穿入禁格造成的抖动与回弹。

### 3.2 实测

- Zone 399：`encoding=terrain-forbidden-rle-v1`、`width=2560`、`height=1280`、`forbiddenCount=1673855`、`runCount=5733`、`usable=true`。
- 本机 `3000` 服务：`demo_player` 登录后 `session.ready.movementRules.terrainCollision` 已携带 `terrain-forbidden-rle-v1` 与 `source=server-tinfo-0x80`。
- 浏览器入口：**18/18** 通过；`averageSpeed=100.17`、首输入延迟 `40.3 ms`、raw gap p95/max `33.5/33.6 ms`、loop p95/max `9/9.3 ms`。
- 产物身份：`output/playwright/client-entry-flow-report.json` 18,749 B / SHA-256 `5f5ea375f7513e7a64ecf70750c226259dd017abb0f7be7c1ac49c7f8aa8f56e`；Markdown 1,964 B / SHA-256 `cc1f29e08ee69c0e11560147247855da46710922391ec5ac2e09b1dee238d8d2`。

## 4. R-046 控制器装备 NIF 静态恢复

### 4.1 解析与归档

- `src/appearance-mesh.js` 新增 `APPEARANCE_NIF_CONTROLLER_BLOCK_TYPES` 与 `APPEARANCE_NIF_PARSE_OPTIONS`；`buildAppearanceMeshPackage()` 与 `scripts/import-gayax-appearance-assets.js` 使用同一配置解析 6 类额外控制器/数据块。
- `src/appearance.js` 清空 `UNSUPPORTED_EQUIPMENT_NIF_MODEL_IDS`；归档清单更新为 **248 个 NIF 全部可解析、0 个 unsupported**。
- 归档总量：2,568 blocks、356 shapes、46,069 vertices、51,522 triangles；E59 刷新依赖后 `imports/gayax-appearance-assets.json` 347,874 B / SHA-256 `ebea7871a64bb063f385ce69de8cc5be02c11cb9df23d54660ee3f61bdca973d`，manifest 285,651 B / SHA-256 `fe6f84eba97d53d71b1c880847bdf94fa40c4f7ceea902199834527cd6ae1ccf`；E57 的 `76281ec4... / d6ccd205...` 仅作历史。

| 恢复模型 | Shapes | Vertices | Triangles | 控制器边界 |
| --- | ---: | ---: | ---: | --- |
| `135` | 15 | 168 | 188 | `NiPathController` 运行时未求值 |
| `189` | 4 | 238 | 360 | `NiAlphaController` 运行时未求值 |
| `294` | 13 | 203 | 206 | `NiPathController` 运行时未求值 |
| `305` | 9 | 392 | 620 | `NiUVController` + `NiAlphaController` 运行时未求值 |
| `307` | 13 | 360 | 592 | `NiUVController` + `NiAlphaController` 运行时未求值 |

### 4.2 浏览器验收

- 既有附件探针复跑 **10/10**：GPU 附件数 `2 → 10 → 2 → 10`，错误 0；JSON 211,417 B / SHA-256 `727063ed02ef44bb40f57bd4632df158bd26f2a7a54569fea5cfb48b6945d8c2`，Markdown 1,502 B / SHA-256 `e3aabe29b522efce4fd951650f482013936c29fb8ceacd2ff6ced6b8672c853b`。
- 新 `scripts/r046-recovered-equipment-probe.mjs` **10/10**：5 个恢复 mesh API 均 200，纹理 `0049/0055/0106/0107` 均 200；真实 API 依次装备 `1039 节锤` 与 `1073 圆月盾`，各 1 个 GPU ready 附件，卸下归零。
- 像素变化（变化/强变化）：基础→节锤 `13691/9311`；节锤→卸下 `15098/9874`；基础→圆月盾 `11079/6176`；圆月盾→卸下 `8567/5697`；基础→清空基线漂移 `2336/441`。
- 报告身份：`output/playwright/r046-recovered-equipment-probe-report.json` 159,964 B / SHA-256 `867e43e98e440ff5c9353372fa616516ac18f6ad46e7226f180bf3d6cf1367b0`；Markdown 1,513 B / SHA-256 `fbfa018ed7ce50cd6712191ed852c15ade2a38d678936e692fee819f80426a63`。

## 5. R-045 `art.dat` / `spellsound.txt` 最小证据切片

| 产物 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `imports/gayax-spell-evidence.json` | 2,466,036 | `c8ab39fb6fc76307875e379cbc3039139b0b5f519bc3e6ace804c03883bd9e93` |
| `imports/gayax-spell-evidence.manifest.json` | 14,465 | `3429dfeac753ae991852067ef5bbdf4e3fe113af86536d9b870252ffe7c6447c` |
| `imports/gayax-spell-evidence/source/art.dat` | 11,416,272 | `76209c55725cf465e5ffd7dd699c678c656d4c236a2eb7cd6b71e0bb068e015a` |
| `imports/gayax-spell-evidence/source/spellsound.txt` | 2,248 | `c75bfea0a077d2c2677a6ca6fbce800c1a71e9e49c6fb3d4a58fe50605a987b3` |

### 5.1 `art.dat`

- 固定槽长 **2,928 B**，总槽 **3,899**；文件头声明记录 **3,889**，非占位记录 **3,888**，尾部空槽 10；ArtID 为 `11..70034` 且唯一、递增。
- 已验证字段：`ArtID`、256 B NUL 结尾 GBK 名称、四段有序描述文本；最后一段使用槽内剩余 248 B（`0xa78..0xb70`），不按猜测的 255 B 越界读取。
- 逐槽保存 `rawSlotSha256` 与未知区 SHA-256；未知区常规长度 1,655 B、槽 0 因文件头重叠为 1,651 B，聚合未知区哈希 `636d5a6c212cc23afb7faeb1f3566660edbbe2a4e20efc798883611d036d2028`，不推断字段业务语义。

### 5.2 `spellsound.txt` 与证据边界

- 实际 **109 条**映射：`401–496` 96 条、`600–605` 6 条、`610–616` 7 条；`606–609` 为 4 条空编号占位。旧“95 条”口径作废。
- 仅 `effectSourceIdToWav = spellsound.txt-only` 有表级证据；`skillIdToArtId`、`skillIdToMagicId`、`artIdToMagicId`、`skillIdToFieldToMagicResource`、`skillIdToEffectSourceId`、`playbackTiming` 均为 `not-evidenced`。
- `test/spell-evidence.test.js` **6/6** 通过，覆盖布局、哈希、篡改敏感性、异常输入、源归档与确定性重跑；地形/装备/外观/运行时等 8 个相关测试文件组合 **65/65** 通过。

## 6. 服务与自动化状态

- 本机 `3000` 服务已运行 E57 新代码：`/api/health` 正常；`/api/appearance-assets/manifest` 报告 `parsedItemNifs=248`、`unsupportedItemNifs=0`；`0135/0189/0294/0305/0307` 网格路由均返回 200；`demo_player / GayaxDemo-2026!` 登录会话下发 `terrainCollision`。
- E57 专项：入口 **18/18**、M9 附件 **10/10**、R-046 恢复装备 **10/10**、spell-evidence **6/6**、相关 8 文件组合 **65/65**。
- 全量 Node：**453 tests / 452 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=241668.7713`），唯一失败为既有外部 VMDK `zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`，不得写成全绿。并发复核曾出现一次 `character-assets-api.test.js` ECONNRESET，单跑 **3/3** 通过（`duration_ms=6848.1759`），排除产品失败。历史 E56 基线为 **441 tests / 440 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=124948.4614`）。

## 7. 未完成边界

1. `NiPathController`、`NiUVController`、`NiAlphaController` 的运行时动画与关键帧求值；当前仅静态几何、纹理与挂点恢复。
2. `SkillID → ArtID / magic ID / effectSourceId`、Art 字段到 magic 资源、事件帧与播放时序、WAV 文件闭包与技能音效触发链。
3. 建筑、植被、`ti_node +2` 动态阻挡进入客户端预测；当前只预测服务端静态 `tinfo 0x80` 禁止格。
4. 装备条件 key 槽、`weapon_ammo`、逐装备原版轴向/尺度、精确动态颜色混合与 `TObjects` 装备 join。

## 8. 复现

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
npm run import:appearance-assets
npm run import:spell-evidence
node --test --test-reporter=spec test/spell-evidence.test.js
node --test --test-reporter=spec test/terrain-collision.test.js test/weapon-attachments.test.js test/appearance-assets.test.js test/appearance.test.js test/character-appearance.test.js test/mob-runtime.test.js test/client-entry-flow.test.js test/spell-evidence.test.js
node scripts/client-entry-flow-smoke.mjs
node scripts/m9-equipment-attachments-probe.mjs
node scripts/r046-recovered-equipment-probe.mjs
node --test --test-reporter=spec --test-concurrency=2
```
