# alexwrt-packages

自建 OpenWrt / LuCI 软件包合集（Feed），统一收录原创 LuCI 插件与历史归档版本，方便通过 OpenWrt `feeds` 或 `UPDATE_NESTED_PACKAGE` 按子目录引入。

## 收录列表

### 现役维护包（Active）

| 包名 | 路径 | 说明 | 状态 |
|---|---|---|---|
| `luci-app-storage-health` | [`luci-app-storage-health/`](./luci-app-storage-health) | eMMC + USB/SATA/NVMe 存储健康与寿命监测，含「状态 → 概览」看板与 10 秒实时写入监控 | Active |
| `luci-app-nss-status` | [`luci-app-nss-status/`](./luci-app-nss-status) | 高通 IPQ NSS Wi-Fi 与 ECM 加速状态页，兼容 `nss-wifi-drv` 与 `qca-nss-drv + ecm` | Active |
| `luci-app-hub` | [`luci-app-hub/`](./luci-app-hub) | 服务合集面板（qBittorrent / OpenList / 1Panel / WorkBuddy2API / Magpie） | Active |
| `luci-app-netbird-tools` | [`luci-app-netbird-tools/`](./luci-app-netbird-tools) | 独立版 NetBird × PassWall 共存兼容规则守护与状态页 | Active |
| `luci-app-wg-topo` | [`luci-app-wg-topo/`](./luci-app-wg-topo) | 通用 WireGuard / Tailscale 实时星型拓扑图、Peer 增删启停与模板化离线二维码导出 | Active |
| `node-audit` | [`node-audit/`](./node-audit) | 自建 Mihomo / Clash 节点体检与纯净 IP 扫描 Go 工具（`/usr/bin/node-audit`，纯标准库，自动识别 Nikki / OpenClash 生效配置） | Active |
| `luci-app-node-audit` | [`luci-app-node-audit/`](./luci-app-node-audit) | 节点体检与 Nikki 流量/报错监控 LuCI 界面（「VPN → 节点与流量监控」，依赖 `node-audit`） | Active |

### 历史归档独立版（Legacy）

| 包名 | 路径 | 说明 | 替代方案 |
|---|---|---|---|
| `luci-app-1panel` | [`luci-app-1panel/`](./luci-app-1panel) | 1Panel v2 独立版安装与状态页（容器 / 原生双方案） | 已合并进 `luci-app-hub` |
| `luci-app-workbuddy2api` | [`luci-app-workbuddy2api/`](./luci-app-workbuddy2api) | WorkBuddy2API 独立版四选一安装面板 | 已合并进 `luci-app-hub` |

> [!NOTE]
> 以下仓库因定位不同，继续保留在各自独立仓库中维护，不合入本仓：
> - **上游 Fork（保留自动同步上游历史）**：`alexzhong233/luci-app-netbird`、`alexzhong233/luci-app-uugamebooster`
> - **跨平台独立应用（Go 后端 + WebUI + LuCI 子目录）**：`alexzhong233/alexwrt-subgen`（可通过 `luci-app` 子目录引入）

## 使用方式

### 1. 作为 OpenWrt Feed 引入

在 OpenWrt 源码根目录的 `feeds.conf.default` 中追加：

```text
src-git alexwrt https://github.com/alexzhong233/alexwrt-packages.git
```

随后更新并安装所需包：

```sh
./scripts/feeds update alexwrt
./scripts/feeds install -a -p alexwrt
```

### 2. 在固件 CI 中按子目录提取（`UPDATE_NESTED_PACKAGE`）

配合共用仓库缓存时，可按包名单独提取而不重复拉取其他无关包：

```sh
UPDATE_NESTED_PACKAGE "luci-app-storage-health" "alexzhong233/alexwrt-packages" "main" "luci-app-storage-health"
UPDATE_NESTED_PACKAGE "luci-app-nss-status"     "alexzhong233/alexwrt-packages" "main" "luci-app-nss-status"
UPDATE_NESTED_PACKAGE "luci-app-hub"            "alexzhong233/alexwrt-packages" "main" "luci-app-hub"
UPDATE_NESTED_PACKAGE "node-audit"              "alexzhong233/alexwrt-packages" "main" "node-audit"
UPDATE_NESTED_PACKAGE "luci-app-node-audit"     "alexzhong233/alexwrt-packages" "main" "luci-app-node-audit"
```

## License

[MIT](./LICENSE)
