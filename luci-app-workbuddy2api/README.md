# luci-app-workbuddy2api

在 OpenWrt 上装 WorkBuddy2API 的 LuCI 页面，**四种装法四选一**：
两种来源 × 本地/容器，共用同一份账号数据。

| 标签 | 跑什么 | 来源 | 占用 |
|---|---|---|---|
| 本地·原版 | `python3 -m wb_proxy`，procd 托管 | [niyouqianma](https://github.com/niyouqianma/workbuddy2api-hub) 的 apk / ipk | overlay 约 15MB（含 python3 依赖） |
| 容器·原版 | `wb-proxy` 容器 | `ghcr.io/niyouqianma/workbuddy2api-hub` | —（见下） |
| 本地·社区版 | `python3 -m wb_proxy`，procd 托管 | [M-strange](https://github.com/M-strange/workbuddy2api-hub) 的 apk / ipk | overlay 约 15MB |
| 容器·社区版 | `wb-proxy` 容器 | `ghcr.io/m-strange/workbuddy2api-hub` | docker 数据盘约 100MB |

两套程序本身是同一份代码谱系，装出来是同一个 `init.d`、同一份
`/etc/config/workbuddy2api`、同一个数据目录，**差别只在来源和版本**：

- **原版** `niyouqianma/workbuddy2api-hub` —— 一直在出 release，当前 v2.1.3。
- **社区版** `M-strange/workbuddy2api-hub` —— 社区接管分支，合并了 PR #813-#819，当前 v2.2.0。

⚠️ **容器·原版现在装不了**：原版仓库只有 apk/ipk，`docker-publish.yml` 从没跑过，
`ghcr.io/niyouqianma/workbuddy2api-hub` 不存在（manifest 403、包页面 404）。
页签仍然留着并会拉一次镜像，失败后给明确报错 —— 上游哪天补上就自动能用。
要容器版请用「容器·社区版」。

更早的两个上游 `ardeyouxipianyi/workbuddy2api-hub` 与 Rust 重写分支
`YTjungle666/workbuddy2api-hub` 都已删库，Rust 两套不再提供安装，只保留识别与卸载。

页面顶部一个不会点的彩色按钮，直接写清现在跑的是哪一种、是哪个来源、是哪个版本、
地址是什么。**装了一套之后，另外三栏的安装按钮变灰**——四种装法抢同一个端口（8788）
和同一份数据目录，同时跑会互相覆盖。

「装在哪个来源」记在数据目录的 `.wb2api-python.source` / `.wb2api-python-docker.source`
里（内容就是 `official` 或 `community`）：两套程序的文件完全一样，只能靠这个区分页签。
老机器上没有这个文件时按原版处理。

## 数据目录：四种装法共通，可自定义

```
/mnt/sda1/Configs/workbuddy2api/       # 默认值，装之前可以改（必须在 /mnt 或 /opt 下）
├── accounts/                          # 每账号一个 JSON（含 OAuth token，权限 700）
├── usage/                             # 用量日志
└── subbridge-data/                    # 订阅桥数据（容器版挂 /app/subbridge-data）
```

四种装法指向的是**同一个** `accounts/` 与 `usage/`：

- 本地（原版/社区版）→ 上游 `init.d` 的 `accounts_dir` / `usage_dir`（写在 `/etc/config/workbuddy2api`）
- 容器（原版/社区版）→ 挂 `$DATADIR/accounts:/app/accounts`、`$DATADIR/usage:/app/usage`

所以**换实现不用重新导入账号**：卸载（保留数据）→ 换一栏装 → 账号、额度记录原样接上。
页面顶部会显示 `accounts/` 里有多少个 JSON，切换前后数字一致就说明数据接上了。

因为目录和端口是共用的，装好之后这两项在页面上就锁住了；要换目录请先卸载。

## 版本检测

点「检查更新」把**两个来源**的最新 release 都查一遍（走 `releases/latest` 的 301，
不碰 GitHub API，不受未认证 60 次/小时限制），只跟**当前装的那个来源**比：
有新版就在顶部标红并给出「更新到 vX」按钮。镜像标签与 release tag 同名（都带 `v`），
不用换算。

已装版本优先读数据目录里的 `.wb2api-<实现>.version`，其次从包数据库 / 镜像标签推断。

## 命令

```sh
workbuddy2api-ctl status                          # 四套的完整状态（页面用的就是这个）
workbuddy2api-ctl latest [official|community|all] # 查两个上游的最新版本
workbuddy2api-ctl disks                           # /mnt 与 /opt 下的数据目录候选

workbuddy2api-ctl install python            [端口] [数据目录] [版本]
workbuddy2api-ctl install python-ce         [端口] [数据目录] [版本]
workbuddy2api-ctl install python-docker     [端口] [数据目录] [镜像标签]
workbuddy2api-ctl install python-docker-ce  [端口] [数据目录] [镜像标签]

workbuddy2api-ctl update <实现>
workbuddy2api-ctl start|stop|restart <实现>
workbuddy2api-ctl remove <实现> [purge]
workbuddy2api-ctl logs <实现>
```

安装与更新都在后台跑（下 8-20MB 包 / 拉镜像 / 起服务），页面轮询进度，不会超时。

## 已停更的 Rust 版

Rust 两套（本地 `wb-backend` / 容器 `ytjungle666` 镜像）随上游删库一起停掉了：
拿不到版本号，也没有新的二进制。**已经装在机器上的不会被删**，`status` 照样能识别，
页面顶部会给一条橙色提示，只提供「停用 / 卸载」两个动作
（`workbuddy2api-ctl remove rust` / `remove rust-docker`，数据目录保留）。
清掉之后就能装上面四种之一，账号不用重新导入。

## 几个实现上的事实

- **端口用 host 网络**：容器版不写 `ports` 映射，直接用 `network_mode: host`，容器内端口就是
  宿主端口。这样本地版、容器版对局域网暴露的地址完全一样，切换时客户端不用改。
  代价是别的容器不能再用 `wb-proxy:8788` 这个名字直连，得用 `<路由器IP>:8788`。
- **`--lan` 一定带上**：四种装法都以 `--lan` 启动，监听 0.0.0.0 时强制要求 API Key，
  否则网关就裸奔在局域网上，谁都能耗你的账号额度。
- **apk/ipk 是 `_all` 纯 Python 包**，装的时候要能连 OpenWrt 软件源拉 python3 等依赖
  （约 15MB）。源不通就装不上，页面会提前提示。
- **面板卡顿的老问题**：`WB_STATS_TTL=900` 是必须的。应用默认 15 秒，面板每 5 秒轮询，
  每次缓存过期都要全量重扫 `usage.jsonl`，在这台路由器上要十几秒。ctl 写 uci 时会一起写上。
- **卸载默认保留数据**，只有勾「卸载并删除数据」才会动 `accounts/`——账号凭据在里面，
  删了要重新 OAuth。

## 装这个包

```sh
# 编进固件
CONFIG_PACKAGE_luci-app-workbuddy2api=y

# 单独编译
git clone https://github.com/alexzhong233/luci-app-workbuddy2api package/luci-app-workbuddy2api
make package/luci-app-workbuddy2api/compile
```

不重刷固件（幂等，刷完机重跑一次）：

```sh
curl -fsSL https://raw.githubusercontent.com/alexzhong233/luci-app-workbuddy2api/main/deploy.sh | sh
```

菜单在 **服务 → WorkBuddy2API**（`luci-app-hub` 的「服务合集」页签里也有同一套）。
包本身只有页面 + ctl + 一个 procd 脚本（遗留 Rust 版用），**不含应用本体**——
四种装法都由页面按需下载安装。

依赖 `luci-base`、`curl`。docker 与 python3 都不写进依赖：装容器版才要 docker，
装本地的任一种时 python3 由上游包自己带进来。

## 许可证

MIT，见 [LICENSE](LICENSE)。WorkBuddy2API 本身是上游作者的产物，遵循它自己的许可证；
它做的是逆向协议，使用风险自负。
