# luci-app-wg-topo

通用、零硬编码、零常驻守护进程的 OpenWrt WireGuard 星型实时拓扑与节点管理面板。

## 核心特性

- **全自动环境探测**：自动枚举 UCI `network` 中所有 `proto=wireguard` 接口、内核态外部 WireGuard 接口（如 NetBird `wt0`）、Tailscale 守护进程（按需调用 `tailscale status --json`，未安装自动隐藏）、LAN 网段与网关、DDNS 域名 / WAN 公网地址、监听端口及 MTU，无需写死任何 IP 或域名，开箱适配任意路由器与网络架构。
- **实时星型 SVG 拓扑**：中心路由器放射状连接各 Peer，按握手活跃状态实时高亮连线并展示链路速率、握手时间与流量累计；支持节点点击高亮与快捷操作。
- **2 列自适应设备卡片**：桌面一行两张、窄屏自动单列；提供节点新建/编辑（自动调用 `luci.wireguard` 生成密钥与预共享密钥，自动顺延分配未占用 IPv4/IPv6）、启停（`disabled`）与删除。
- **模板化配置导出 + 离线二维码**：内置「仅内网分流」「全局出口」「自定义」三套模板，自动带入接口 MTU 与公网 Endpoint，借助 OpenWrt 内置 `uqr.js` 离线生成可扫码二维码并支持一键复制 / 下载 `.conf`。
- **主题兼容**：针对 Aurora 毛玻璃透明样式与深浅色做适配，并回退兼容 Argon / Bootstrap 等标准 LuCI 主题。

## 依赖

- `luci-base`
- `luci-proto-wireguard`
- `wireguard-tools`

## 菜单位置

- **VPN → WireGuard 拓扑**（`admin/vpn/wg-topo`）

## 作为 Feed / 子目录包引入

```sh
UPDATE_NESTED_PACKAGE "luci-app-wg-topo" "alexzhong233/alexwrt-packages" "main" "luci-app-wg-topo"
```
