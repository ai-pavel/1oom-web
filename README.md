1oom-web
========

<p align="center">
  <strong><a href="https://ai-pavel.github.io/1oom-web/play/">Play in your browser</a></strong> ·
  <a href="https://ai-pavel.github.io/1oom-web/">Site</a> ·
  <a href="web/README.md">Web build notes</a>
</p>

<p align="center">
  <a href="https://ai-pavel.github.io/1oom-web/play/"><img src="assets/social-preview.png" alt="The Master of Orion race selection screen in a browser window beside the Portarium logo." width="800"></a><br>
  <sub>1993 · 4X strategy · 1oom · Master of Orion 1.3 · LBX files</sub>
</p>

1oom-web is a fork of [1oom](https://github.com/1oom-fork/1oom) that runs in the browser:
the 1993 UI with the SDL2 backend, compiled to WebAssembly with Emscripten.
You still need the LBX files from your own copy of Master of Orion (v1.3);
the launcher takes your game folder, the LBX files or a ZIP of them, and keeps
them, your saves and settings in the browser. Nothing is uploaded.

What the web version adds:

- music in the browser (the game's MIDI rendered with TinySoundFont and a General MIDI soundfont)
- a launcher with ZIP import and options: display mode (fit, stretch or fixed sizes), starmap zoom, skip intro
- `make` targets for building, serving, testing and publishing it

Building it needs Node.js 22+ and Emscripten (`brew install emscripten` or emsdk):

    make            # build into out/dist/launcher/
    make run        # serve it on http://127.0.0.1:8765/ and open the browser
    make help       # all targets

See [web/README.md](web/README.md) for how it works and
[CHANGELOG.md](CHANGELOG.md) for what changed. The rest of this file is
1oom's own documentation, which still applies to the desktop builds
(`make native` after `./configure`, see [COMPILING](COMPILING)).

Generative AI was used to write the web version. 1oom itself discourages
AI-generated code, so these changes are not meant for upstream.


1oom
====

1oom aims to accurately reproduce the original DOS version of Master of Orion (1993) in a form that can be run on modern computers.
Direct use of AI-generated code is discouraged in 1oom. 1oom is Free Software (GPLv2), see [COPYING](COPYING).


1 Installation
===============

To use this software, you must legally own an original copy of Master of Orion (v1.3).
1oom requires a copy of the Master of Orion (v1.3) LBX files.
Please note that older saved games may not work in newer versions of 1oom.
Read the [changelog](CHANGES) to learn more about the breaking changes.

1.1 Windows, MSDOS
------------------

Simply extract the desired [release](https://github.com/1oom-fork/1oom/releases) to your MOO1 directory.
Alternatively copy your MOO1 LBX files (and saved games if needed) to your 1oom directory.
See [usage_common](doc/usage_common.txt) if you prefer to use a separate directory.

1.2 Unix (Linux)
----------------

1oom requires the following libraries:

- SDL (libsdl1.2 or libsdl2):
http://www.libsdl.org
- SDL_mixer (libsdl-mixer1.2 or libsdl2-mixer):
http://www.libsdl.org/projects/SDL_mixer/

Also recommended:

- libsamplerate:
http://www.mega-nerd.com/libsamplerate/

Check your distribution's package manager or the library
website on how to install them.

1.3 Android
--------------------

- Termux-X11:
The same as Unix.

- DOSBox:
You will need the 1oom executable for MSDOS, DOSBox application
for Android and DPMI extension, for example CWSDPMI. You can build
the 1oom executable for MSDOS using i586 DJGPP and Allegro4.


2 Configuration
===============

See [usage_common](doc/usage_common.txt).


3 Development
=============

See [COMPILING](COMPILING) and [HACKING](HACKING) for more information.


4 Executables
=============

1oom consists of a few executables:

- [1oom_classic_*](doc/usage_classic.txt)    (the 1993 UI)
- [1oom_cmdline](doc/usage_cmdline.txt)      (proof of concept textual UI)
- [1oom_lbxview_*](doc/usage_lbxview.txt)    (for viewing LBX files)
- [1oom_lbxedit](doc/usage_lbxedit.txt)      (for editing LBX files)
- [1oom_pbxmake](doc/usage_pbxmake.txt)      (for creating PBX files)
- [1oom_pbxdump](doc/usage_pbxdump.txt)      (for dumping PBX files)
- [1oom_gfxconv](doc/usage_gfxconv.txt)      (for converting GFX for use in PBX files)
- [1oom_saveconv](doc/usage_saveconv.txt)     (for converting save game files)
- 1oom_*_sdl1       (using SDL 1.2.x)
- 1oom_*_sdl2       (using SDL 2.x)
- 1oom_*_alleg4     (using Allegro 4.x)

See [usage_common](doc/usage_common.txt) for common documentation.

Some ports have shorter filenames due to filesystem limitations.


5 Abbreviations
===============

The following abbreviations appear in the documentation and code:

- MOO1: Master of Orion 1 as represented by the v1.3 DOS binaries
- OSG: The Official Strategy Guide (ISBN 1-55958-507-2)


6 Acknowledgements
==================

Most of the credit for this software belongs to the progammer who authored
[1oom v1.0](https://kilgoretroutmaskreplicant.gitlab.io/plain-html) 
under the pseudonym Kilgore Trout Mask Replicant. Thank you for
creating this and publishing it free and open source!

Thanks to MyName aka Duzh87_54MSU for restoring 1oom from its broken state
and for creating [1oom v2.0 (vanilla)](https://sourcecraft.dev/fork1oom/1oom).

The original game Master of Orion was developed  by Simtex Software and
published 1993 by MicroProse. Thanks for the great game!

Thanks to Alan Emrich and Tom Hughes for documenting the game mechanics and AI
decision making in great detail in the official strategy guide.

Ideas and text snippets have been taken from kyrub's unofficial patch 1.40m
Readme. Thanks for the patch!

Thanks to [shikadi.net](http://www.shikadi.net) for documenting the
[music format](http://www.shikadi.net/wiki/modding/index.php?title=XMI_Format&oldid=6874).
https://moddingwiki.shikadi.net/wiki/XMI_Format

Thanks to CivFanatics forum user sargon0 for
[partial save game format info](http://forums.civfanatics.com/threads/moo-save-file-layout.275055/).

Special thanks to Zachary Kline (BlindGuyNW) for improving the text version of the game.

Thanks to those who contributed code, ideas or bug reports.

Some code has been pilfered from Chocolate Doom and VICE.

The web version uses [TinySoundFont](https://github.com/schellingb/TinySoundFont)
by Bernhard Schelling (MIT) and the TimGM6mb soundfont by Tim Brechbill (GPLv2)
for the music.

The files [HACKING](HACKING) and [PHILOSOPHY](PHILOSOPHY) are based on Chocolate Doom.
