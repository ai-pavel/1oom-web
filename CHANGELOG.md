# Changelog

Changes in 1oom-web, the browser version of 1oom. Versions are named after
the 1oom release they build on: `v1.11.9-web.N`. Changes to 1oom itself are
in [CHANGES](CHANGES).

## [Unreleased]

## [v1.11.9-web.4] - 2026-12-27

### Added

- Works offline and can be installed as an app: the game's files are kept
  by a service worker, so it starts at once after the first visit. A new
  version is picked up in the launcher, never during a game.
- A progress bar while the game and the music download.
- The launcher asks the browser to keep the game files and saves, and says
  whether it agreed.
- Closing or reloading the tab during a game asks first; the sound pauses
  while that dialog is open.
- The sound pauses while the tab is hidden.

## [v1.11.9-web.3] - 2026-12-27

### Added

- Saves in the launcher: download all of them as a ZIP, to keep a copy or
  move them to another browser, and import that ZIP or `1oom_save*.bin`
  files. Saves already there are replaced only after you confirm.
- The launcher shows the build version.

### Changed

- The changelog on the site is one block: the latest version open, the
  others collapsed.

## [v1.11.9-web.2] - 2026-12-26

### Added

- Starmap zoom option in the launcher (Advanced options): off, or up to 2×,
  3× or 4× out, 3× by default. Zoom with the mouse wheel over the starmap or
  PgUp/PgDn. Each step needs 320 pixels of game width, so small sizes allow
  fewer steps.

### Fixed

- A galaxy smaller than the zoomed-out starmap is centered instead of stuck
  to the top left corner.
- Clicking the starmap to scroll moves the view by the right amount when
  zoomed out.
- Scroll key steps follow the zoom.

## [v1.11.9-web.1] - 2026-12-26

First release, built on 1oom v1.11.9.

### Added

- Web build with Emscripten: the classic UI with the SDL2 backend, compiled
  to WebAssembly.
- Launcher: choose the game folder, the LBX files or a ZIP of them. Files,
  saves and settings are kept in the browser (IndexedDB).
- Launcher options: display mode (fit to window, stretch, or a fixed size
  from 320×240 in a frame) and skip intro.
- Music: the game's XMIDI played through TinySoundFont with the TimGM6mb
  soundfont.
- `make` targets for building, serving, testing and publishing.
- Landing page with screenshots on GitHub Pages, deployed on every push to
  `master`.

### Removed

- From the in-game menu: UI scale, Skip intro (moved to the launcher),
  Borderless and Fullscreen, and the Alt+Enter, Alt+[ and Alt+] window
  hotkeys.

[Unreleased]: https://github.com/ai-pavel/1oom-web/compare/v1.11.9-web.4...master
[v1.11.9-web.4]: https://github.com/ai-pavel/1oom-web/compare/v1.11.9-web.3...v1.11.9-web.4
[v1.11.9-web.3]: https://github.com/ai-pavel/1oom-web/compare/v1.11.9-web.2...v1.11.9-web.3
[v1.11.9-web.2]: https://github.com/ai-pavel/1oom-web/compare/v1.11.9-web.1...v1.11.9-web.2
[v1.11.9-web.1]: https://github.com/ai-pavel/1oom-web/tree/v1.11.9-web.1
