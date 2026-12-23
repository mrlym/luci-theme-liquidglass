include $(TOPDIR)/rules.mk

LUCI_TITLE:=Liquid Glass Theme
LUCI_DEPENDS:=+luci-base +luci-theme-bootstrap
LUCI_PKGARCH:=all

PKG_VERSION:=1.0.0
PKG_RELEASE:=6
PKG_LICENSE:=Apache-2.0

LUCI_MINIFY_CSS:=
CONFIG_LUCI_CSSTIDY:=

define Package/luci-theme-liquidglass/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
    if [ "$$(uci -q get luci.main.mediaurlbase)" = "/luci-static/liquidglass" ]; then
        uci set luci.main.mediaurlbase='/luci-static/bootstrap'
    fi
    uci -q delete luci.themes.LiquidGlass
    uci commit luci
}
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
