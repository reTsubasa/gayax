# M3-T 真实地形、高程与静态碰撞

## 结论

本轮只接入已由服务端二进制和原始运行日志交叉证实的地形格式，不猜测客户端高度块或物件字段。

- `height<zone>.raw`：无文件头的连续小端 `uint16`。
- 网格尺寸：`tilesWidth = floor(ZoneData.width / 7.8125)`，`tilesHeight = floor(ZoneData.height / 7.8125)`；高度采样为 `(tilesWidth + 1) × (tilesHeight + 1)`。
- 文件行顺序与逻辑 Y 相反：第一行对应最大 Y，最后一行对应 Y=0。
- `tinfo<zone>.raw`：每格 1 字节，共 `tilesWidth × tilesHeight` 字节；文件行顺序同样是从最大 Y 到 Y=0。
- 服务端源码符号 `is_forbid`、`is_forbid_position`、`is_forbid_map_position` 明确把 `tinfoByte & 0x80` 判定为禁止格。
- 运行时把高度原始值按 `(height - 10000) / 20` 转为世界 Z；位置采样使用相邻四点的双线性插值。

## 逆向证据

输入二进制为只读提取的 `zoned`：

```text
SHA-256 37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb
```

二进制保留完整符号表，以下函数可直接定位：

| 函数 | 用途 |
| --- | --- |
| `read_zone_heightmap` | 由 Zone 世界尺寸计算网格、逐行反向读入 `uint16` |
| `read_zone_tinfo` | 逐行反向读入 1 字节地形标志，节点为 4 字节 |
| `get_zPos_on_map_position` | 高程网格索引、双线性插值及 `10000/20` 变换 |
| `is_forbid` / `is_forbid_position` | 按格检查 `0x80` 与动态阻挡计数 |
| `get_tinfo_position` | 世界坐标到最近整数格索引 |

常数与数据布局：

- 每格世界尺寸 `7.8125`：反编译中表现为 `1.5625 / 5.0`。
- 高度基准 `10000.0`，缩放 `20.0`。
- 原始 `ti_node` 为 4 字节：`+0..1` 为初始值 `10000` 的 `uint16`，`+2` 为动态阻挡实体计数，`+3` 为文件中的标志字节。
- 静态导入只使用 `+3 & 0x80`。`+2 > 1` 由运行中的阻挡实体增加；Web 已上线加权/LinkMob 刷点运行时，但尚未接入动态阻挡计数，不能伪造该值。
- Zone 199 日志直接记录 `1281x2561` 高度网格与 `1280x2560` 地形信息网格；对应文件大小为 6,561,282 与 3,276,800 字节，与公式一致。
- Zone 299、399、499、599 也分别有日志和文件长度交叉验证。
- 其余室内和野外区域按同一函数及 `ZoneData` 尺寸计算，13 个完整区域的文件长度全部精确匹配。

坐标换算保持服务端行为：

```text
tileX = roundHalfEven(localX * tilesWidth / mapWidth)
tileY = roundHalfEven(localY * tilesHeight / mapHeight)
```

`roundHalfEven` 对应 x87 `fistp` 的默认最近偶数舍入。高度图索引使用向零截断的网格缩放坐标。

## 导入结果

已复制并导入原始字节的完整区域：

```text
121, 122, 131, 199, 221, 222, 299, 321, 322, 399, 410, 499, 599
```

本轮此前覆盖缺口审计发现原始提取已有 Zone 321/322 的完整 `height + tinfo`，但 `imports/gayax-server/zoned/` 与地形目录遗漏；随后已复制原始字节并重建导入。当前共 13 个区域：

- 14,713,287 个 `0x80` 静态禁止格。
- 24,442,765 个真实高度采样。
- 保留原 `height*.raw`、`tinfo*.raw` 共 26 个完整输入文件。
- `imports/gayax-terrain.json` 为 231,287 字节，SHA-256 `2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd`；清单记录每个输入文件的字节数与 SHA-256。

未接入的 4 个可玩区域均保持明确空缺：

- Zone 120、520：提取目录内没有对应高度/tinfo 文件。
- Zone 220、320：只有高度文件，没有 tinfo，不能据此制造碰撞。

## Web 接入

- `scripts/import-gayax-terrain.js` 从 `imports/gayax-server/zoned` 重新生成 `gayax-terrain.json` 与清单。
- `src/terrain-format.js` 放置有二进制依据的尺寸、坐标、行翻转、双线性采样函数。
- `src/terrain.js` 按需加载原始 tinfo/height，提供禁止格与高程查询。
- `src/worlds.js` 将 tinfo 静态禁止格加入 `canOccupy`，因而 `moveWithCollision` 与实时权威移动均不能再穿过这些格。
- 世界快照携带压缩后的实际高程/禁止格 PNG 预览；浏览器用其替换通用网格背景。该 PNG 是服务端真实 height/tinfo 的派生可视化，不冒充原客户端贴图。
- `/api/worlds/:id/content` 也返回同一份地形元数据与预览。

## 客户端高度块调查

服务端地形验收完成后，客户端 `Resource/Zone/100.grs` 已完成进一步解码。GRS 容器层之后的二进制条目还需资源层密钥流；`h` 还原为 65×65 小端 `uint16`，100 个区块可无冲突拼为 641×641 顶点。该布局不同于 `zoned` 的 `height*.raw`，客户端代码也先执行 `raw - 10000`，未套用服务端 `/20` 缩放。

客户端区块已单独导入并通过 `/api/client-terrain` 在大厅展示，未混入服务端可玩地形的碰撞数据。细节见 [M3-CLIENT-TERRAIN.md](M3-CLIENT-TERRAIN.md)。

原始 `hoho_*` 文件是进程日志（首个内容为 `fork 1 processes`），不是地形数据。

## 验证

完整回归：46 项通过，0 失败；其中真实地形测试覆盖 13 区与补齐的 321/322。

新增测试覆盖：

- 7.8125 格宽、Zone 199 尺寸及精确字节数。
- 高度文件反向行序与双线性高度公式。
- `fistp` 最近偶数舍入及越界拒绝。
- 13 个完整区域的尺寸、禁止格统计、高度极值与 PNG 预览。
- 从真实 Zone 199 选取相邻可通行/禁止格，验证 `canOccupy` 与 `moveWithCollision` 阻挡。
- 完整回归：认证、票据、角色、真实内容引用、库存槽位和两客户端联机。

## 尚未完成

- Zone 410 客户端高度/grass 的最终贴图/模型绘制，以及其余可玩 Zone 的客户端网格对应。
- 由 `ObjectSpawn` 生成真实物件碰撞体。
- 桥梁、水体等需要额外属性才能判定的动态地形规则。
- 刷点运行时与重生状态机已上线，但尚未接入 `ti_node +2` 动态阻挡计数或 `relocate_spawn_on_tinfo` 落点修正。
- 服务端寻路算法复现、同图玩家空间分区与 Mob 动态阻挡接入。
