# SPDX-License-Identifier: GPL-3.0-only
#
# Copyright (C) 2026 Zakkaus

DOONA_PKG_DIR:=$(patsubst %/,%,$(dir $(abspath $(lastword $(MAKEFILE_LIST)))))

include $(TOPDIR)/rules.mk

PKG_NAME:=doona
PKG_REAL_VERSION:=0.1.0-rc.6
PKG_VERSION:=$(subst -rc.,_rc,$(subst -beta.,_beta,$(PKG_REAL_VERSION)))
PKG_RELEASE:=1

# Overridable repository and archive source base URL.
# Archive downloads (and `Download/doona-*`) are enabled when FIXUP=1, when DOONA_SOURCE_URL is explicitly provided,
# or when $(DL_DIR)/$(PKG_NAME)-$(PKG_REAL_VERSION).tar.gz is already staged (as tools/package-openwrt.sh does).
# Before a v$(PKG_REAL_VERSION) GitHub Release tag is published, default local evaluations without a staged archive
# keep PKG_SOURCE empty so `make -n` or SDK preparation never hits a 404 remote URL; Build/Prepare instead copies
# DOONA_DIST_DIR (probing $(abspath $(DOONA_PKG_DIR)/../../../dist) by default) or directs standalone SDK builds to run
# tools/package.sh && tools/package-openwrt.sh $(PKG_REAL_VERSION) from the repository root.
DOONA_EXPLICIT_SOURCE_URL:=$(strip $(DOONA_SOURCE_URL))
DOONA_REPO?=https://github.com/zhonglouisweiwei/doona
DOONA_SOURCE_URL?=$(DOONA_REPO)/releases/download/v$(PKG_REAL_VERSION)/
DOONA_DIST_DIR?=

FONTS_FILE:=$(PKG_NAME)-fonts-$(PKG_REAL_VERSION).tar.gz
PRECOMPRESSED_FILE:=$(PKG_NAME)-precompressed-$(PKG_REAL_VERSION).tar.gz

DOONA_USE_ARCHIVE:=
ifeq ($(strip $(DOONA_DIST_DIR)),)
ifneq ($(or $(filter 1,$(strip $(FIXUP))),$(DOONA_EXPLICIT_SOURCE_URL),$(wildcard $(DL_DIR)/$(PKG_NAME)-$(PKG_REAL_VERSION).tar.gz)),)
DOONA_USE_ARCHIVE:=1
endif
endif

ifneq ($(DOONA_USE_ARCHIVE),)
PKG_SOURCE:=$(PKG_NAME)-$(PKG_REAL_VERSION).tar.gz
PKG_SOURCE_URL:=$(DOONA_SOURCE_URL)
PKG_HASH:=8c27d815ebd906a5459c5bab1977031738af168a80130d47f344d1afea5f36da
else
PKG_SOURCE:=
endif

PKG_LICENSE:=GPL-3.0-only 0BSD Apache-2.0 BSD-3-Clause ISC MIT CC-BY-3.0 CC-BY-4.0 CC-BY-SA-4.0 CC0-1.0 LicenseRef-GitHub-Logos
PKG_LICENSE_FILES:=web/LICENSE
PKG_MAINTAINER:=Zakkaus <zakk@gentoozh.org>

include $(INCLUDE_DIR)/package.mk

ifneq ($(DOONA_USE_ARCHIVE),)
define Download/doona-fonts
	URL:=$(DOONA_SOURCE_URL)
	URL_FILE:=$(FONTS_FILE)
	FILE:=$(FONTS_FILE)
	HASH:=6076eee7bba6673193f91315dee00efc023da6f07f955da3cc4ed43ccfa01ff1
endef

define Download/doona-precompressed
	URL:=$(DOONA_SOURCE_URL)
	HASH:=0f363a110657bebb58e8ebd3b9bd56284cf28d15ca119c710cf1f6ba608494ef
	URL_FILE:=$(PRECOMPRESSED_FILE)
	FILE:=$(PRECOMPRESSED_FILE)
endef
endif

define Package/doona/template
  SECTION:=net
  CATEGORY:=Network
  SUBMENU:=Web Servers/Proxies
  URL:=$(DOONA_REPO)
  PKGARCH:=all
endef

define Package/doona
  $(call Package/doona/template)
  TITLE:=Web UI for the daeuniverse engines
endef

define Package/doona/description
  Static files for the doona web interface, installed under /usr/share/doona.
  Point the engine's native API ui setting (honk: experimental.native_api.ui) at that directory, or serve it with a web server.
endef

define Package/doona-fonts
  $(call Package/doona/template)
  TITLE:=Noto Sans TC/SC for doona
  DEPENDS:=+doona
  LICENSE:=OFL-1.1
endef

define Package/doona-fonts/description
  The optional Noto Sans TC and SC subset doona loads when present.
endef

define Package/doona-precompressed
  $(call Package/doona/template)
  TITLE:=Precompressed assets for doona
  DEPENDS:=+doona
  EXTRA_DEPENDS:=doona (=$(PKG_VERSION)-r$(PKG_RELEASE))
endef

define Package/doona-precompressed/description
  Brotli and gzip copies of doona's text assets, so the engine or a web server can send compressed responses.
endef

ifneq ($(DOONA_USE_ARCHIVE),)
define Build/Prepare
	( \
		mkdir -p $(PKG_BUILD_DIR)/web ; \
		gzip -dc $(DL_DIR)/$(PKG_SOURCE) | $(HOST_TAR) -C $(PKG_BUILD_DIR)/web $(TAR_OPTIONS) ; \
	)
	( \
		mkdir -p $(PKG_BUILD_DIR)/fonts ; \
		gzip -dc $(DL_DIR)/$(FONTS_FILE) | $(HOST_TAR) -C $(PKG_BUILD_DIR)/fonts $(TAR_OPTIONS) ; \
	)
	( \
		mkdir -p $(PKG_BUILD_DIR)/precompressed ; \
		gzip -dc $(DL_DIR)/$(PRECOMPRESSED_FILE) | $(HOST_TAR) -C $(PKG_BUILD_DIR)/precompressed $(TAR_OPTIONS) ; \
	)
endef
else
DOONA_LOCAL_DIST = $(or $(strip $(DOONA_DIST_DIR)),$(abspath $(DOONA_PKG_DIR)/../../../dist))

define Build/Prepare
	if [ ! -f "$(DOONA_LOCAL_DIST)/index.html" ]; then \
		echo "Missing doona dist assets at $(DOONA_LOCAL_DIST) (and no staged archives in $(DL_DIR))." >&2 ; \
		echo "Run 'tools/package.sh && tools/package-openwrt.sh $(PKG_REAL_VERSION)' from the repository root to stage release/*.tar.gz into the SDK DL_DIR, or pass DOONA_DIST_DIR=/abs/path/to/dist." >&2 ; \
		exit 1 ; \
	fi
	mkdir -p $(PKG_BUILD_DIR)/web $(PKG_BUILD_DIR)/fonts/fonts $(PKG_BUILD_DIR)/precompressed
	for entry in "$(DOONA_LOCAL_DIST)"/*; do \
		base="$$(basename "$$entry")" ; \
		[ "$$base" = "fonts" ] || [ "$$base" = ".vite" ] && continue ; \
		$(CP) "$$entry" $(PKG_BUILD_DIR)/web/ ; \
	done
	[ ! -d "$(DOONA_LOCAL_DIST)/fonts" ] || $(CP) "$(DOONA_LOCAL_DIST)/fonts"/* $(PKG_BUILD_DIR)/fonts/fonts/
	for doc in LICENSE LICENSES NOTICE; do \
		[ ! -e "$(DOONA_LOCAL_DIST)/../$$doc" ] || $(CP) "$(DOONA_LOCAL_DIST)/../$$doc" $(PKG_BUILD_DIR)/web/ ; \
	done
endef
endif

define Build/Compile
endef

define Package/doona/install
	$(INSTALL_DIR) $(1)/usr/share/doona
	$(CP) $(PKG_BUILD_DIR)/web/* $(1)/usr/share/doona/
	$(INSTALL_DIR) $(1)/usr/share/doc/doona
	for doc in LICENSE LICENSES NOTICE; do \
		[ ! -e "$(PKG_BUILD_DIR)/web/$$doc" ] || $(CP) "$(PKG_BUILD_DIR)/web/$$doc" $(1)/usr/share/doc/doona/ ; \
	done
	rm -rf $(1)/usr/share/doona/LICENSE $(1)/usr/share/doona/LICENSES $(1)/usr/share/doona/NOTICE $(1)/usr/share/doona/*.md
endef

define Package/doona-fonts/install
	$(INSTALL_DIR) $(1)/usr/share/doona/fonts
	if [ -n "$$(ls -A $(PKG_BUILD_DIR)/fonts/fonts 2>/dev/null)" ]; then \
		$(CP) $(PKG_BUILD_DIR)/fonts/fonts/* $(1)/usr/share/doona/fonts/ ; \
	fi
endef

define Package/doona-precompressed/install
	$(INSTALL_DIR) $(1)/usr/share/doona
	if [ -n "$$(ls -A $(PKG_BUILD_DIR)/precompressed 2>/dev/null)" ]; then \
		$(CP) $(PKG_BUILD_DIR)/precompressed/* $(1)/usr/share/doona/ ; \
	fi
endef

ifneq ($(DOONA_USE_ARCHIVE),)
$(eval $(call Download,doona-fonts))
$(eval $(call Download,doona-precompressed))
endif
$(eval $(call BuildPackage,doona))
$(eval $(call BuildPackage,doona-fonts))
$(eval $(call BuildPackage,doona-precompressed))
