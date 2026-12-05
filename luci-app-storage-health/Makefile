include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-storage-health
PKG_VERSION:=1.0.0
PKG_RELEASE:=1

PKG_LICENSE:=MIT

LUCI_TITLE:=Storage Health & Lifetime Monitor (eMMC & USB/SATA/NVMe)
LUCI_PKGARCH:=all
LUCI_DEPENDS:=+luci-base +mmc-utils +smartmontools

include $(TOPDIR)/feeds/luci/luci.mk

$(eval $(call BuildPackage,$(PKG_NAME)))
