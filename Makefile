include $(TOPDIR)/rules.mk

LUCI_TITLE:=Gemini iOS Liquid Glass Theme for OpenWrt
LUCI_DEPENDS:=+luci-base +luci-theme-bootstrap
LUCI_PKGARCH:=all

PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0

LUCI_MINIFY_CSS:=
CONFIG_LUCI_CSSTIDY:=

define Package/luci-theme-gemini/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
  if [ "$$(uci -q get luci.main.mediaurlbase)" = "/luci-static/gemini" ]; then
    uci set luci.main.mediaurlbase='/luci-static/bootstrap'
  fi
  uci -q delete luci.themes.Gemini
  uci commit luci
}
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
