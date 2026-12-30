# 1oom-web: commands for the browser build.
#
# GNU make reads this file before Makefile, which ./configure generates for
# the native autotools build. Native targets stay reachable as "make native"
# and "make native-<target>" (e.g. make native-install). They pass
# MAKE="make -f Makefile" so that automake's own recursive calls in this
# directory do not land back here.

PORT     ?= 8765
GAME_DIR ?=
SHOTS    ?=
JOBS     ?= $(shell sysctl -n hw.ncpu 2>/dev/null || nproc 2>/dev/null || echo 4)

include web/web.mk

.DEFAULT_GOAL := build
.PHONY: help build rebuild serve run test dist site site-serve clean native native-%

.PHONY: web web-serve web-test web-clean web-dist
web: build
web-serve: serve
web-test: test
web-clean: clean
	@rm -rf out/dist/web

help:
	@echo "Portarium: make web, web-serve, web-test, web-clean, web-dist (out/dist/web/)"
	@echo "1oom-web, the browser build (needs emcc: brew install emscripten)"
	@echo ""
	@echo "  make            build into $(DIST)/"
	@echo "  make serve      serve $(DIST)/ on http://127.0.0.1:$(PORT)/"
	@echo "  make run        build, serve and open the browser"
	@echo "  make test       browser smoke test (GAME_DIR=<dir with *.LBX>)"
	@echo "  make dist       zip the build into $(BUILD)/1oom-web.zip"
	@echo "  make site       the GitHub Pages site into $(BUILD)/site/ (game in play/)"
	@echo "  make site-serve build the site and serve it on http://127.0.0.1:$(PORT)/"
	@echo "  make rebuild    clean build"
	@echo "  make clean      remove $(BUILD)/"
	@echo "  make native     native autotools build (after ./configure)"
	@echo ""
	@echo "Variables: OPT=$(OPT) PORT=$(PORT) JOBS=$(JOBS) GAME_DIR= SHOTS=<screenshot dir>"

build:
	@$(MAKE) --no-print-directory -j$(JOBS) web-build
	@echo "built: $(DIST)/ ($$(du -sh $(DIST) | cut -f1))"

rebuild: clean
	@$(MAKE) --no-print-directory build

serve: build
	@echo "serving http://127.0.0.1:$(PORT)/  (Ctrl-C to stop)"
	@python3 -m http.server --bind 127.0.0.1 --directory $(DIST) $(PORT)

run: build
	@(sleep 1; open "http://127.0.0.1:$(PORT)/" 2>/dev/null || xdg-open "http://127.0.0.1:$(PORT)/") &
	@echo "serving http://127.0.0.1:$(PORT)/  (Ctrl-C to stop)"
	@python3 -m http.server --bind 127.0.0.1 --directory $(DIST) $(PORT)

web/node_modules: web/package.json
	cd web && npm install --no-audit --no-fund
	@touch $@

test: build web/node_modules
	@test -n "$(GAME_DIR)" || { echo "set GAME_DIR to a folder with MOO1 v1.3 *.LBX files"; exit 2; }
	node web/test/smoke.mjs $(DIST) "$(GAME_DIR)" $(SHOTS)

dist: build
	@rm -f $(BUILD)/1oom-web.zip
	cd $(DIST) && zip -q -r "$(abspath $(BUILD))/1oom-web.zip" .
	@echo "packed: $(BUILD)/1oom-web.zip"

# The GitHub Pages site: the landing page from site/, the game under play/.
SITE := $(BUILD)/site

web-dist: SITE := out/dist/web
site web-dist: build
	@rm -rf $(SITE)
	@mkdir -p $(SITE)/play
	cp -R site/. $(SITE)/
	python3 web/changelog.py CHANGELOG.md site/index.html > $(SITE)/index.html
	cp -R $(DIST)/. $(SITE)/play/
	@echo "$@: $(SITE)/ ($$(du -sh $(SITE) | cut -f1))"

site-serve: site
	@echo "serving http://127.0.0.1:$(PORT)/  (Ctrl-C to stop)"
	@python3 -m http.server --bind 127.0.0.1 --directory $(SITE) $(PORT)

clean:
	rm -rf $(BUILD) $(DIST)

native:
	@test -f Makefile || { echo "run ./configure first (see COMPILING)"; exit 1; }
	@$(MAKE) -f Makefile MAKE='$(MAKE) -f Makefile'

native-%:
	@test -f Makefile || { echo "run ./configure first (see COMPILING)"; exit 1; }
	@$(MAKE) -f Makefile MAKE='$(MAKE) -f Makefile' $*
