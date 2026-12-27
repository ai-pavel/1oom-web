# Emscripten build of 1oom_classic_sdl2, included by the top-level GNUmakefile.
#
# Sources are mirrored into $(STAGE) before compiling: an in-tree autotools
# build leaves src/config.h behind, and #include "config.h" would find it
# next to the sources before web/config.h. rsync keeps the mtimes, so
# unchanged files are not rebuilt.

EMCC     ?= emcc
OPT      ?= -O2
BUILD    ?= build-web
STAGE    := $(BUILD)/stage/src
OBJDIR   := $(BUILD)/obj
DIST     := $(BUILD)/dist

WEB_SRCS := \
    cfg.c gfxaux.c lbx.c lbxfont.c lbxgfx.c lbxpal.c lib.c log.c main.c \
    menu.c options.c pbx.c rnd.c util.c util_cstr.c util_math.c \
    fmt_mus.c fmt_sfx.c \
    font8x8.c font8x8_draw.c kbd.c mouse.c palette.c \
    os/unix/os.c \
    hw/sdl/2/hwsdl2.c hw/sdl/2/hwsdl2_mouse.c \
    hw/sdl/2/hwsdl2_opt.c hw/sdl/2/hwsdl2_video.c \
    $(patsubst src/%,%,$(wildcard src/game/*.c src/ui/classic/*.c))

# web/ replacements for files in src/ (hwweb_audio.c replaces hwsdl2_audio.c)
WEB_OWN_SRCS := hwweb_audio.c

WEB_OBJS := $(addprefix $(OBJDIR)/,$(WEB_SRCS:.c=.o)) \
    $(addprefix $(OBJDIR)/web/,$(WEB_OWN_SRCS:.c=.o))

# General MIDI soundfont for the music (GPL-2.0, by Tim Brechbill), fetched
# on first build and checked against a known hash.
SOUNDFONT     := TimGM6mb.sf2
SOUNDFONT_URL := https://sourceforge.net/p/mscore/code/HEAD/tree/trunk/mscore/share/sound/TimGM6mb.sf2?format=raw
SOUNDFONT_SHA := c5378b62028c920cb11e4803327983fee2f2cdff5dc89c708e39da417e51c854

PORTS    := -sUSE_SDL=2 -sUSE_SDL_MIXER=2
WEB_CFLAGS := $(OPT) $(PORTS) -MMD -MP \
    -I$(STAGE) -I$(STAGE)/game -I$(STAGE)/hw/sdl -I$(STAGE)/os/unix \
    -Iweb/third_party/TinySoundFont \
    -Wno-c11-extensions -Wno-pointer-sign
WEB_LDFLAGS := $(OPT) $(PORTS) \
    -sASYNCIFY -sASYNCIFY_STACK_SIZE=65536 \
    -sALLOW_MEMORY_GROWTH -sINITIAL_MEMORY=64MB -sSTACK_SIZE=1MB \
    -sINVOKE_RUN=0 -sEXIT_RUNTIME=1 \
    -sEXPORTED_RUNTIME_METHODS=callMain,FS \
    -lidbfs.js

# git describe: v1.11.9-web.2 on a release tag, v1.11.9-web.2-3-gabcdef0 after
# it. Upstream tags (v1.11.9) get "-web" added so the build says what it is.
GIT_VERSION := $(shell git describe --tags --always --match 'v*' 2>/dev/null || echo v1.11.9)
WEB_VERSION := $(if $(findstring -web.,$(GIT_VERSION)),$(GIT_VERSION),$(GIT_VERSION)-web)

.PHONY: web-build web-stage web-check-emcc FORCE

WEB_ICONS := $(addprefix $(DIST)/icons/,icon.svg icon-192.png icon-512.png)

web-build: $(DIST)/1oom.js $(DIST)/index.html $(DIST)/$(SOUNDFONT) \
    $(DIST)/manifest.webmanifest $(WEB_ICONS) $(DIST)/sw.js

web-check-emcc:
	@command -v $(EMCC) >/dev/null || { \
	  echo "emcc not found: brew install emscripten (or activate emsdk)"; exit 1; }

# Always runs; only copies what changed.
web-stage: | web-check-emcc
	@mkdir -p $(STAGE)
	@rsync -a --delete --exclude=config.h --exclude=version.inc \
	  --include='*/' --include='*.c' --include='*.h' --exclude='*' \
	  --prune-empty-dirs \
	  src/ $(STAGE)/
	@cp -p web/config.h $(STAGE)/config.h

# Rewritten only when the git version changes, so main.c rebuilds only then.
$(STAGE)/version.inc: FORCE | web-stage
	@echo '#define VERSION_STR "$(WEB_VERSION)"' > $@.tmp
	@cmp -s $@.tmp $@ || mv $@.tmp $@
	@rm -f $@.tmp

FORCE:

# Depend on the real sources for timestamps, compile the staged copy. The
# dependency files are rewritten from staged to real paths: the staged
# headers are only refreshed after make has compared timestamps.
$(OBJDIR)/%.o: src/%.c web/config.h | web-stage $(STAGE)/version.inc
	@mkdir -p $(@D)
	@echo "  CC    $*.c"
	@$(EMCC) $(WEB_CFLAGS) -MF $(@:.o=.d.tmp) -c $(STAGE)/$*.c -o $@
	@$(DEPFIX) $(@:.o=.d.tmp) > $(@:.o=.d)
	@rm -f $(@:.o=.d.tmp)

DEPFIX = sed -e 's\#$(STAGE)/config\.h\#web/config.h\#g' \
	     -e 's\#$(STAGE)/version\.inc\#@VERSION_INC@\#g' \
	     -e 's\#$(STAGE)/\#src/\#g' \
	     -e 's\#@VERSION_INC@\#$(STAGE)/version.inc\#g'

$(OBJDIR)/web/%.o: web/%.c web/config.h | web-stage $(STAGE)/version.inc
	@mkdir -p $(@D)
	@echo "  CC    web/$*.c"
	@$(EMCC) $(WEB_CFLAGS) -MF $(@:.o=.d.tmp) -c $< -o $@
	@$(DEPFIX) $(@:.o=.d.tmp) > $(@:.o=.d)
	@rm -f $(@:.o=.d.tmp)

$(BUILD)/cache/$(SOUNDFONT):
	@mkdir -p $(@D)
	@echo "  FETCH $(SOUNDFONT)"
	@curl -sSfL -o $@.tmp '$(SOUNDFONT_URL)'
	@echo '$(SOUNDFONT_SHA)  $@.tmp' | shasum -a 256 -c --status \
	  || { echo "$(SOUNDFONT): checksum mismatch"; rm -f $@.tmp; exit 1; }
	@mv $@.tmp $@

$(DIST)/$(SOUNDFONT): $(BUILD)/cache/$(SOUNDFONT)
	@mkdir -p $(@D)
	cp $< $@

$(DIST)/1oom.js: $(WEB_OBJS)
	@mkdir -p $(@D)
	@echo "  LINK  $@"
	@$(EMCC) $(WEB_OBJS) -o $@ $(WEB_LDFLAGS)

# The launcher shows the version (version.inc changes only with it) and
# knows the download sizes, for its progress bar.
$(DIST)/index.html: web/index.html $(STAGE)/version.inc $(DIST)/1oom.js $(DIST)/$(SOUNDFONT)
	@mkdir -p $(@D)
	sed -e 's/@VERSION@/$(WEB_VERSION)/g' \
	    -e "s/@WASM_BYTES@/$$(wc -c < $(DIST)/1oom.wasm | tr -d ' ')/" \
	    -e "s/@SF2_BYTES@/$$(wc -c < $(DIST)/$(SOUNDFONT) | tr -d ' ')/" $< > $@

$(DIST)/manifest.webmanifest: web/manifest.webmanifest
	@mkdir -p $(@D)
	cp $< $@

$(DIST)/icons/%: web/icons/%
	@mkdir -p $(@D)
	cp $< $@

# The service worker's cache is named after the version and a hash of the
# files it keeps, so every build that changes them gets a fresh cache.
SW_FILES := $(DIST)/index.html $(DIST)/1oom.js $(DIST)/$(SOUNDFONT) \
    $(DIST)/manifest.webmanifest $(WEB_ICONS)
$(DIST)/sw.js: web/sw.js $(SW_FILES)
	@mkdir -p $(@D)
	sed -e 's/@VERSION@/$(WEB_VERSION)/g' \
	    -e "s/@BUILD_ID@/$$(cat $(SW_FILES) $(DIST)/1oom.wasm | shasum -a 256 | cut -c1-12)/" $< > $@

-include $(WEB_OBJS:.o=.d)
