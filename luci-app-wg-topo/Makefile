include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-wg-topo
PKG_VERSION:=1.1.0
PKG_RELEASE:=1
PKG_LICENSE:=MIT
PKG_MAINTAINER:=alexzhong233

LUCI_TITLE:=WireGuard 拓扑与节点管理
LUCI_DESCRIPTION:=Generic WireGuard & Tailscale live SVG star topology viewer, peer manager, and template QR code exporter for OpenWrt.
LUCI_PKGARCH:=all
LUCI_DEPENDS:=+luci-base +luci-proto-wireguard +wireguard-tools

define Package/luci-app-wg-topo/conffiles
/etc/config/wg_topo
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
