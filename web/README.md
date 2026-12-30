# 1oom-web

The classic UI with the SDL2 backend (`1oom_classic_sdl2`), compiled to
WebAssembly with Emscripten. The game sources in `src/` are unchanged apart
from a few `FEATURE_WEB_LAUNCHER` guards (see below).

## Build

    brew install emscripten        # or use emsdk
    make                           # build into build-web/dist/
    make run                       # build, serve on :8765 and open the browser

Then choose the folder holding your Master of Orion v1.3 `*.LBX` files.

| Command | What it does |
|---|---|
| `make` | incremental build into `build-web/dist/` |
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
- The launcher takes the game folder, LBX files or a ZIP archive (picked or
  dropped; stored or deflated entries, unpacked with the browser's
  `DecompressionStream`, folders inside the archive are ignored).
- Advanced options → Display: fit to window (4:3), stretch to window, or a
  fixed size from 320×240 up in a frame. The launcher sizes the canvas and
  passes the same size as `-winw`/`-winh`; the choice is kept in
  `localStorage`.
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
- Saves: the launcher lists them and downloads them as a ZIP (a minimal
  stored-entry ZIP writer); import takes that ZIP or `1oom_save*.bin` files,
  checks the `1oomSAVE` header and asks before replacing saves.
- The launcher footer shows the build version: `git describe` (tags), the
  same string the game shows, put into `index.html` at build time. The
  Pages workflow fetches the full history so the tags are there.
- Offline and install: `web/sw.js` caches the launcher, `1oom.js`,
  `1oom.wasm`, the soundfont, `manifest.webmanifest` and `web/icons/`. Its
  cache is named after the version and a hash of those files (put in by
  the build), so each build gets a new one. A new worker waits; the launcher
  tells it to take over and reloads, but not while a game runs.
- The launcher loads `1oom.wasm` itself (`Module.instantiateWasm`) and the
  soundfont, for a progress bar; the build puts their sizes in the page.
- It asks for persistent storage (`navigator.storage.persist()`), warns
  before the tab closes during a game, and suspends SDL's AudioContext
  while the tab is hidden.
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
  The page fetches it in the background; a tune that starts before the
  download finishes stays silent, the next one plays.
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
