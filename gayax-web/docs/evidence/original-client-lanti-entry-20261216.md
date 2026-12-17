# Gayax 原客户端实机入世证据摘录（脱敏版）

- 日期：2026-12-16（Asia/Shanghai）
- 采集方式：Windows 原客户端截图；对旧服务端仅使用 SSH CLI 只读查询日志和数据库。
- 实验账号：本地专用测试账号（账号名与 UID 已脱敏；未记录 SSH 管理凭据）。

## 原客户端画面

- 截图：`original-client-lanti-entry-20261216.png`
- 字节数：330,819
- SHA-256：`B0FC3C5B69C58849F36F17E7EB138A99B53FBA3F581F469FD74C989FEC11B10B`
- 可见状态：角色 `aegis` 位于兰蒂；HUD 与小地图显示兰蒂；聊天区显示“进入兰蒂地区。”；
- 可见 3D 角色、盔甲/持械外观、地形、树木、营地建筑、NPC、马匹与技能栏。

## CharDev 数据库查询

- 账号 UID：已脱敏
- CharID：5
- 角色名：`aegis`
- race：1；gender：1；class：8；model：0
- level：1；exp：0
- maxhp：200；maxmana：99；maxstam：50
- ZoneID：301；BindZoneId：301
- xPos：28830；yPos：21375；zPos：312.5
- gold：0；skillpoint：0；total_skillpoint：0
- 初始物品数：6（ICharItem 中对应 CharID=5）；物品 ID 为 1250、1254、1237、1238、1264、1652。

## 服务端日志摘录

### gamed

```text
Dec 16 13:44:28 DoUpEndUse() zoneid=0, UID=<redacted>
Dec 16 13:44:29 DoUpEnterZone: zone:399 aegis(charid=5)(gldid/mem/title=0/0/0). pnode found. p->charid 0.
Dec 16 13:44:29 process_inform_friend_in(): CharID 5 connected, inform to 0 characters
Dec 16 13:44:29 get_number_of_received_mail():Table 'Account.PlayerMail' doesn't exist
Dec 16 13:44:29 DoUpGetFriendList2(): CharID=5.
```

### zoned000

```text
Dec 16 13:44:28 DoUpGetZoneInfo: ZoneId=301, ip=192.0.2.128, port=48399
```

### zoned399

```text
Dec 16 13:44:29 UpEnterZone, skey:0x001c0005, CharId:5, LangId:936 from 192.0.2.1
Dec 16 13:44:29 read_player_basic(): CharID=5. money 0 C in pl, 0 C in bank read
Dec 16 13:44:29 read_player_item(): CharID=5. 6 in pl, 0 in bank read
Dec 16 13:44:29 <ENTERZONE> CharID(5) nativename=aegis NWNOERR
Dec 16 13:45:28 do_traffic_monitor() ... # of player(1) ...
```

## 证据解释与边界

- A-确认：原版角色 `aegis` 在兰蒂世界完成入世，客户端画面与 `gamed` / `zoned399` 日志互相印证。
- A-确认：本次客户端返回的旧 ZoneID 301 被服务端 `DoUpGetZoneInfo` 引向 48399 端口，随后 `gamed` / `zoned399` 报告进入 zone:399。
- B-inferred：旧 101/201/301 与新 199/299/399 的批量映射，以及 `CreateLocID` 1/3/5 的归档关系，仍是技术投影；本轮只动态证实了 301→399 这一条入世链路。
- 未采集：完整入世握手协议抓包、外观滑条到模型/材质参数的逐项映射、旧 101→199 与 201→299 的独立客户端实跑。
- 脱敏边界：账号名、UID 与测试私网地址已替换或删除；原始只读材料不进入公开 Git。
