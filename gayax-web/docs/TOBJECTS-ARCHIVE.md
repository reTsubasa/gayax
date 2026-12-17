# 原客户端 `TObjects` 资源归档

## 范围与产物

本归档覆盖原客户端 `Resource/TObjects/` 下全部 28 个 GRS 包，不修改原客户端文件，也不把资源清单冒充已恢复的场景摆放。

> **2026-12-17 环境归档状态同步（E59 建立，E60 沿用）**：本文件仍记录只读基础归档的通用 `TOBJECTS_JOIN_UNRESOLVED` 元数据；独立产物 `imports/gayax-environment.json` 已在该归档基础上恢复当前渲染所需的选定映射：`TOB` type 0/1/2/3/4/7 与 type 100–103 分别转为真实散布、经典植被、单体建筑与 GOB 组合。基础归档清单不改写；`ObjectSpawn → objects`、约 40 件装备 `look_model/look_texture → TObjects` 等未决项保持独立。统一环境归档为 **61,254,863 B / `1972bc63...8811b9`**，含 **625 模型（240 单体 + 259 仅散布 + 40 GOB + 86 植被）、1,233 PNG、6,108 可绘制散布实例与 5,649 经典植被实例**；`type6` 10 条为 portal 诊断，`type10` 636 条为颜色/效果实体，6,136 条散布旋转全部解码；SwiftShader Chromium 环境/地表 **13/13**、植被/散布 **19/19**。E54 的 607/1,208 与旧浏览器读数仅作历史，详见 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md)。

| 产物 | 内容 | 当前 SHA-256 |
| --- | --- | --- |
| `imports/gayax-tobjects.json` | 28 个包、5,029 个条目的外层与内层哈希、格式头、文本解析结果 | `f7b6f3cd0d019fc69ddae9dce384cf9c586544f148bc77084286361a06f5560a` |
| `imports/gayax-tobjects.manifest.json` | 输出清单、计数、包摘要与未决边界 | `d92cc437ad9b4f0230b90b33fe3a9393a0c2d2d3075e3964a1e470d0af8b8813` |
| `imports/gayax-tobjects/text/` | 14 个原始 `.txt` 文本表 | 逐文件哈希见 JSON |
| `imports/gayax-tobjects/gob/` | `group0.grs` 的 48 个原始 `.gob` 组文件 | 逐文件哈希见 JSON |

清单为 4,380,850 字节。NIF、PNG、DDS 与 SPT 保留源包偏移、条目大小、索引哈希、资源字节 SHA-256 和格式检查结果，不复制约 314 MB 的大型资产。资源字节与现有 `decodeGrsResource` 的两次固定密钥流异或结果逐字节等价；测试仍通过 `decodeGrsResource` 独立复算门户 NIF/PNG/DDS 样本哈希。

## 包与条目

28 个包合计：

- 757 个 NIF：`noconvert` 5、`objects` 350、`building` 125、`trees` 42、`specials` 190、`grass` 45；
- 1,911 个 PNG、2,160 个 DDS；
- 139 个 `.spt` SpeedTree 源文件；
- 14 个 `.txt`、48 个 `.gob`；
- 格式检查异常 0；`realtree_png.grs` 是 0 条目空包，`texturegrass_dds.grs` 内含 PNG 条目；均按实际条目扩展名统计，不按包名猜测格式。

门户直接资源位于：

- `noconvert.grs`：`el_portal.NIF`、`es_portal.NIF`、`ge_portal.NIF`、`portal_1.NIF`、`ge_fire02.NIF`，均为 `NetImmerse File Format, Version 4.2.1.0`，共 5 个 NIF；
- `noconvert_png.grs` / `noconvert_dds.grs`：各 10 张对应纹理，命名包含 `_00`、`_01`、`_02` 分片；
- `es_portal` 与 `ge_portal` 已从该归档转换为原版静态模型；E49 曾用它们接入 36 个可见门（`portal-models` 9/9、`portal-gates` 7/7），该实现已降为历史快照。E54 的 36 个方向全部改为不可见触发区与零可见门模型，正常换图使用 `ZoningPoint.triggerBox`、命中点 + `delta` 投影与安全落点；`portal-gates` 当前 **6/6**、`gameplay-teleport-integration` **4/4**。`el_portal`、`portal_1`、`ge_fire02` 等其他门户资源、UV/动画控制器、精确碰撞与 `do_event_teleport` 事件链仍未接入。

## 文本表解析

- 模型组表 6 个、659 条有模型名的记录：`noconvert` 5、`objects` 347、`building` 121、`trees` 41、`specials` 100、`grass` 45；`building.txt` 第 100 行只有 ID `99`，原样记录在 `idOnlyRecords` 并保留解析警告。
- GOB 组表 4 个、49 条记录：仅 `group0.txt` 非空；`el_house03.gob` 与 `el_well.gob` 各重复出现一次，保留原表顺序，不擅自去重。
- `trees/table.txt` 139 行数值表，每行 10 列；基础归档按原值保存，R-031 已由反汇编与导入测试确认 `UseRealTree=false` 路径的列语义为 `rowId, threshold1..4, modelId, scale1..4`，但 `UseRealTree=true` 的 SPT/SpeedTree 映射仍未恢复。
- `realtree/SpeedTree.txt` 139 条名称均与 `.spt` 文件按文件名匹配。
- `texturegrass/texture.txt` 解析为 4 个 256×512 图集配置、79 个区域（20/20/19/20）；`texturegrass.txt` 只有结束标记。
- 847 条组表记录在归档内匹配到至少一个文件，去重后引用 846 个归档文件；该结果只证明 TObjects 内部文件名匹配，`ge_fire02.NIF` 等重名文件会返回多个候选。

## 证据边界

基础归档清单的 `joinStatus` 固定为 `TOBJECTS_JOIN_UNRESOLVED`：

- `objectSpawnToArchiveEntry: false`：服务端 `ObjectSpawn.objectId = 1204` 个对象 ID 到 `objects/building/specials` 组号的映射未恢复；
- `tobTypeIdToArchiveGroup: false`：基础归档自身不绑定 `.tob`；Web 渲染布局另由 `src/environment-layout.js` / `src/vegetation-layout.js` 恢复 type 0/1/2/7 与 100–103 的选定映射；
- `nifMaterialToTexture: false`：NIF 内部材质槽到 PNG/DDS 条目的最终选择规则未恢复。

因此基础 `TObjects` 清单本身不是场景布局，也不能据此声称全部 `ObjectSpawn` 已恢复。当前 `gayax-environment.json` 已独立恢复 6 个现代区的建筑/GOB 组合与默认经典植被布局，并接入近场绘制；`ObjectSpawn`、`type3/4/6/10` 散布物、`SPT/SpeedTree`、268 DDS 映射、碰撞与动画仍未闭合。基于本归档另导出的 14 个陈设资产、35 张 PNG 与 89 个带贴图子网格仍作为 `/api/village-prop-assets/*` 历史回退，形成三村 25 个 `web-replica-temporary` 临时实例（Zone 199/299/399 为 9/8/8）；有真实 `environmentScene` 时陈设让位，`village-props` **11/11** 是 404 降级基线，详见 [VILLAGE-PROPS.md](VILLAGE-PROPS.md) 与 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md)。约 40 件独立装备的 `look_model/look_texture → TObjects` 装备 join 同样仍未闭合。

## 模块与验证

- `scripts/import-gayax-tobjects.js`：只读取归档导入器，支持 `--client` 与 `--output-root`；
- `src/tobjects-archive.js`：清单、摘要、文本产物白名单读取；
- `test/tobjects-archive.test.js`：4 项测试覆盖 28 包/5,029 条目、门户样本双层解码哈希、文本表与图集解析、临时目录重复导入逐字节一致且不改写正式归档。

复现：

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node scripts/import-gayax-tobjects.js
node --test --test-reporter=spec test/tobjects-archive.test.js
```
