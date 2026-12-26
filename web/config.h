/* config.h for the Emscripten (web) build; replaces the autotools one */
#define HAVE_ATEXIT 1
#define HAVE_INTTYPES_H 1
#define HAVE_LIBSDL2 1
#define HAVE_SDL2MIXER /**/
#define HAVE_SDL_H 1
#define HAVE_STDBOOL_H 1
#define HAVE_STDINT_H 1
#define HAVE_STDIO_H 1
#define HAVE_STDLIB_H 1
#define HAVE_STRCASECMP 1
#define HAVE_STRINGS_H 1
#define HAVE_STRING_H 1
#define HAVE_SYS_STAT_H 1
#define HAVE_SYS_TYPES_H 1
#define HAVE_UNISTD_H 1
#define PACKAGE "1oom"
#define PACKAGE_NAME "1oom"
#define PACKAGE_STRING "1oom 1.11.9"
#define PACKAGE_TARNAME "1oom"
#define PACKAGE_VERSION "1.11.9"
#define STDC_HEADERS 1
#define USE_HWSDL2 /**/
#define VERSION "1.11.9"

/* Options the web launcher owns (UI scale, intro, window size) are left out
   of the in-game menu and hotkeys. */
#define FEATURE_WEB_LAUNCHER 1
