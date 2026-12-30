# 1oom-web

The classic UI with the SDL2 backend (`1oom_classic_sdl2`), compiled to
WebAssembly with Emscripten. The game sources in `src/` are unchanged apart
from a few `FEATURE_WEB_LAUNCHER` guards (see below).

## Build

Install Node.js 22+ and Emscripten. The first build clones Portarium Web Launcher
from main. Set `LAUNCHER_DIR` to use a local checkout with dependencies installed.

    brew install emscripten        # or use emsdk
    make                           # build into out/dist/launcher/
    make run                       # build, serve on :8765 and open the browser

Then choose the folder holding your Master of Orion v1.3 `*.LBX` files.

| Command | What it does |
|---|---|
| `make` | incremental build into `out/dist/launcher/` |
| `make serve` | serve the build on http://127.0.0.1:8765/ (`PORT=` to change) |
| `make run` | `serve` and open the browser |
| `make test GAME_DIR=<LBX dir>` | headless Chrome smoke test: new game, six turns, saves survive a reload (`SHOTS=<dir>` keeps screenshots) |
| `make dist` | zip the build into `build-web/1oom-web.zip` |
| `make web` / `make web-serve` | aliases for `make` and `make serve` |
| `make web-test GAME_DIR=<LBX dir>` | alias for `make test` |
| `make web-dist` | build the complete Pages site in `out/dist/web/` |
| `make web-clean` | clean the build and Portarium output |
| `make site` / `make site-serve` | the GitHub Pages site into `build-web/site/` / and serve it |
| `make rebuild` / `make clean` | clean build / remove `build-web/` |
| `make native`, `make native-<target>` | the autotools build, after `./configure` |

The commands live in `GNUmakefile`, which GNU make reads before the `Makefile`
that `./configure` generates; the build rules are in `web/web.mk`.

## Site

`site/` holds the landing page for GitHub Pages (screenshots, downloads).
`make site` puts it together with the game, which goes under `play/`, into
`build-web/site/`; `make site-serve` serves it locally. Its Changelog
section is filled in from the released versions in `CHANGELOG.md` by
`web/changelog.py`.
`.github/workflows/pages.yml` calls the shared Portarium workflow on the default
branch (`master`). It runs `make web-dist` and publishes the site with
social metadata and a root `build.json`. The port version uses `web-v*` tags
independently of the game's own `v*` tags.

## How it works

- `-sASYNCIFY`: the game's blocking loops wait via `SDL_Delay()` in
  `hw_event_handle()`, which Emscripten turns into a yield to the browser.
- The shared launcher accepts folders, LBX files and ZIP archives. Resolution
  controls the available area. Display fits the original 4:3 view or stretches it.
- Advanced options also hold Starmap zoom and Skip intro
  (`-skipintro`/`-noskipintro`), passed on every start. The starmap zooms
  out (mouse wheel, PgUp/PgDn) from the UI scale down to 1, so Starmap zoom
  is passed as `-uiscale N`, capped at the game width / 320 so the picture
  is never shrunk. `src/ui/classic/uistarmap_common.c` centers a galaxy
  smaller than the zoomed-out view and scales click-to-scroll and the
  scroll keys to the zoom. `web/config.h`
  defines `FEATURE_WEB_LAUNCHER`, which leaves these out of the in-game menu,
  together with Video → Borderless/Fullscreen and the Alt+Enter, Alt+[ and
  Alt+] window hotkeys. This is the only change to `src/`; native builds do
  not define the flag.
- The launcher imports native BIN saves and ZIP archives, validates the
  `1oomSAVE` header and asks before replacing saves. Export creates a ZIP.
- The Portarium build generates the offline worker, manifest and version.
  The worker caches the launcher, engine and SoundFont under its own scope.
- The LBX files, saves and config live in IndexedDB (IDBFS mounted at `/moo`),
  synced every 5 seconds and when the tab is hidden.
- The command line is `-data /moo/data -user /moo/user -nosfxinitpar
  -nograbmouse`. Add options for debugging with `?arg=-foo&arg=-bar`.
- Music: SDL_mixer cannot play MIDI in the browser, so `web/hwweb_audio.c`
  replaces `hw/sdl/2/hwsdl2_audio.c`. It includes the SDL audio code
  unchanged, with the music functions renamed, and renders the game's music
  (XMIDI converted to MIDI by 1oom) with TinySoundFont into SDL_mixer's music
  hook. Sound effects still go through SDL_mixer.
- The General MIDI soundfont `TimGM6mb.sf2` (6 MB) is downloaded on the
  first `make`, checked against its SHA-256 and cached in `build-web/cache/`.
  The launcher loads it before starting the game.
- `web/config.h` replaces the autotools `config.h`. The sources are mirrored
  into `build-web/stage` before compiling, so an in-tree native build
  (`src/config.h`) cannot leak into the web build.

## Known gaps

- Music and sound effects are checked by measuring the page's audio output
  (`make test` fails if the main menu is silent), not yet by ear.
- Exiting the game reloads the page.

## Third-party

- [TinySoundFont](https://github.com/schellingb/TinySoundFont) (MIT),
  vendored in `web/third_party/TinySoundFont/` at commit `a3621a1`.
- TimGM6mb soundfont by Tim Brechbill (GPL-2.0), from the MuseScore
  repository; not stored in git.
