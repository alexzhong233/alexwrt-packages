# luci-app-storage-health

LuCI 存储健康与寿命监控插件，在「状态 → 存储健康检测」页面展示 eMMC 与 USB/SATA/NVMe 磁盘的健康信息。

## 功能

- **eMMC**：读取 sysfs 与 `mmc extcsd read`，展示厂商/型号/固件、容量、寿命预估 A/B、Pre-EOL、读写/丢弃统计、EXT_CSD 版本、缓存、BKOPS、TRIM/RPMB/Boot 参数，并识别 `/overlay` 回环设备及挂载点、`noatime`。
- **磁盘**：扫描 `/sys/block/sd*` 与 `/sys/block/nvme*n*`（跳过分区），识别 USB/SATA/NVMe/SCSI 总线与 USB VID:PID；通过 `smartctl` 多 fallback 探测（默认 → `-d sat` → `-d sntjmicron` → `-d sntrealtek` → `-d scsi`），解析健康状态、温度、通电时间/次数、剩余寿命、重映射/编程失败/擦除失败/不可纠正错误及挂载信息。
- 所有容量字节数用 `awk` 计算，避免 shell 32 位溢出（>2 GiB）。
- **状态概览与界面**：提供「状态 → 概览」速览卡片（`26_storage-health.js`）、10 秒实时写入速率采样、分区空间与 `noatime` 检查，并原生适配 Aurora 主题毛玻璃透明与深浅色模式。
- 数据由 `/usr/libexec/storage-health-info` 以 JSON 输出，rpcd ACL 仅授予只读执行权限。

## 依赖

`luci-base`、`mmc-utils`、`smartmontools`（由 Makefile 自动引入），以及 OpenWrt 自带的 `libubox/jshn.sh`、BusyBox ash/awk/df。

## 手工部署

将本目录放到 OpenWrt 源码的 `package/luci-app-storage-health`（或 `feeds/luci/applications/luci-app-storage-health`），然后：

```sh
./scripts/feeds update -a && ./scripts/feeds install -a
make menuconfig          # LuCI -> Applications -> luci-app-storage-health
make package/luci-app-storage-health/compile V=s
opkg install bin/targets/<target>/<subtarget>/packages/luci-app-storage-health_1.0.0-1_all.ipk
```

## CI 集成（`Packages.sh` / OpenWrt 固件构建）

```sh
UPDATE_TOPLEVEL_PACKAGE "luci-app-storage-health" "alexzhong233/luci-app-storage-health" "main"
```

在固件配置中启用 `CONFIG_PACKAGE_luci-app-storage-health=y` 即可在构建期自动编入（依赖的 `mmc-utils` 与 `smartmontools` 由 `Makefile` 的 `LUCI_DEPENDS` 自动拉起）。
