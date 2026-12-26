/* Web audio: SDL_mixer for sound effects, TinySoundFont for the music.
 *
 * Replaces hw/sdl/2/hwsdl2_audio.c in the web build. SDL_mixer has no MIDI
 * synthesizer in the browser, so the game's XMIDI music is converted to MIDI
 * as usual and then rendered with TinySoundFont into SDL_mixer's music hook.
 * The SDL code is included unchanged with its music functions renamed;
 * non-MIDI music (WAV/OGG from PBX patches) is still handed to it.
 */

#define hw_audio_music_init     sdlm_music_init
#define hw_audio_music_release  sdlm_music_release
#define hw_audio_music_play     sdlm_music_play
#define hw_audio_music_fadeout  sdlm_music_fadeout
#define hw_audio_music_stop     sdlm_music_stop
#define hw_audio_music_volume   sdlm_music_volume
#include "2/hwsdl2_audio.c"
#undef hw_audio_music_init
#undef hw_audio_music_release
#undef hw_audio_music_play
#undef hw_audio_music_fadeout
#undef hw_audio_music_stop
#undef hw_audio_music_volume

/* hw.h declared these under the renamed names */
int hw_audio_music_init(int mus_index, const uint8_t *data, uint32_t len);
void hw_audio_music_release(int mus_index);
void hw_audio_music_play(int mus_index);
void hw_audio_music_fadeout(void);
void hw_audio_music_stop(void);
bool hw_audio_music_volume(int volume);

#include <math.h>

#define TSF_IMPLEMENTATION
#include "tsf.h"
#define TML_IMPLEMENTATION
#include "tml.h"

/* Written by index.html once the download finishes. */
#define WEB_SOUNDFONT   "/sf/default.sf2"
#define WEB_MUS_MAX     4
#define FADE_MS         1000

struct webmus_s {
    tml_message *midi;  /* NULL: not ours, handed to SDL_mixer */
    bool loops;
};

static struct webmus_s webmus[WEB_MUS_MAX];
static tsf *sf = NULL;
static bool sf_failed = false;
static bool hook_installed = false;

/* touched by the mixer callback; guarded with SDL_LockAudio */
static tml_message *cur_first = NULL;
static tml_message *cur_msg = NULL;
static bool cur_loops = false;
static double cur_ms = 0.0;
static int fade_left = 0, fade_total = 0;

static void web_music_apply_volume(void)
{
    if (sf) {
        /* x0.5 (-6 dB): full game volume peaks just under clipping */
        float gain = 0.5f * (float)opt_music_volume / 128.0f;
        if (fade_total > 0) {
            gain *= (float)fade_left / (float)fade_total;
        }
        tsf_set_volume(sf, gain);
    }
}

static void web_music_rewind(void)
{
    cur_msg = cur_first;
    cur_ms = 0.0;
    if (sf) {
        tsf_reset(sf);
        tsf_channel_set_bank_preset(sf, 9, 128, 0);
    }
}

static void web_music_hook(void *udata, Uint8 *stream, int len)
{
    short *out = (short *)stream;
    int frames = len / (2 * (int)sizeof(short));
    double ms_per_frame = 1000.0 / (double)audio_rate;
    if (!sf || !cur_first) {
        memset(stream, 0, len);
        return;
    }
    while (frames > 0) {
        int block = (frames < TSF_RENDER_EFFECTSAMPLEBLOCK) ? frames : TSF_RENDER_EFFECTSAMPLEBLOCK;
        cur_ms += block * ms_per_frame;
        while (cur_msg && (cur_ms >= cur_msg->time)) {
            tml_message *m = cur_msg;
            switch (m->type) {
                case TML_PROGRAM_CHANGE:
                    tsf_channel_set_presetnumber(sf, m->channel, m->program, (m->channel == 9));
                    break;
                case TML_NOTE_ON:
                    tsf_channel_note_on(sf, m->channel, m->key, m->velocity / 127.0f);
                    break;
                case TML_NOTE_OFF:
                    tsf_channel_note_off(sf, m->channel, m->key);
                    break;
                case TML_PITCH_BEND:
                    tsf_channel_set_pitchwheel(sf, m->channel, m->pitch_bend);
                    break;
                case TML_CONTROL_CHANGE:
                    tsf_channel_midi_control(sf, m->channel, m->control, m->control_value);
                    break;
                default:
                    break;
            }
            cur_msg = m->next;
        }
        if (!cur_msg && cur_loops) {
            web_music_rewind();
        }
        tsf_render_short(sf, out, block, 0);
        if (fade_total > 0) {
            fade_left -= block;
            if (fade_left <= 0) {
                fade_total = 0;
                cur_first = cur_msg = NULL;
                tsf_note_off_all(sf);
            }
            web_music_apply_volume();
        }
        out += block * 2;
        frames -= block;
    }
}

static bool web_music_load_sf(void)
{
    if (sf) {
        return true;
    }
    if (sf_failed || !audio_initialized) {
        return false;
    }
    sf = tsf_load_filename(WEB_SOUNDFONT);
    if (!sf) {
        /* the download may still be running; try again on the next tune */
        log_warning("WEBA: soundfont '%s' not available yet\n", WEB_SOUNDFONT);
        return false;
    }
    tsf_set_output(sf, TSF_STEREO_INTERLEAVED, audio_rate, 0.0f);
    tsf_set_max_voices(sf, 128);
    tsf_channel_set_bank_preset(sf, 9, 128, 0);
    web_music_apply_volume();
    log_message("WEBA: soundfont '%s' loaded\n", WEB_SOUNDFONT);
    return true;
}

static void web_music_halt(void)
{
    SDL_LockAudio();
    cur_first = cur_msg = NULL;
    fade_total = 0;
    if (sf) {
        tsf_note_off_all(sf);
    }
    web_music_apply_volume();
    SDL_UnlockAudio();
}

/* -------------------------------------------------------------------------- */

int hw_audio_music_init(int mus_index, const uint8_t *data, uint32_t len)
{
    uint8_t *mid = NULL;
    uint32_t midlen = 0;
    bool loops = true;
    mus_type_t type;
    if ((mus_index < 0) || (mus_index >= WEB_MUS_MAX)) {
        return sdlm_music_init(mus_index, data, len);
    }
    hw_audio_music_release(mus_index);
    type = fmt_mus_detect(data, len);
    if (type == MUS_TYPE_LBXXMID) {
        if (!fmt_mus_convert_xmid(data, len, &mid, &midlen, &loops)) {
            log_error("WEBA: failed to convert music %i\n", mus_index);
            return -1;
        }
        webmus[mus_index].midi = tml_load_memory(mid, (int)midlen);
        lib_free(mid);
    } else if (type == MUS_TYPE_MIDI) {
        webmus[mus_index].midi = tml_load_memory(data, (int)len);
    } else {
        return sdlm_music_init(mus_index, data, len);
    }
    if (!webmus[mus_index].midi) {
        log_error("WEBA: failed to parse MIDI of music %i\n", mus_index);
        return -1;
    }
    webmus[mus_index].loops = loops;
    return 0;
}

void hw_audio_music_release(int mus_index)
{
    if ((mus_index >= 0) && (mus_index < WEB_MUS_MAX) && webmus[mus_index].midi) {
        if (cur_first == webmus[mus_index].midi) {
            web_music_halt();
        }
        tml_free(webmus[mus_index].midi);
        webmus[mus_index].midi = NULL;
        return;
    }
    sdlm_music_release(mus_index);
}

void hw_audio_music_play(int mus_index)
{
    if (!audio_initialized || !opt_music_enabled) {
        return;
    }
    if ((mus_index < 0) || (mus_index >= WEB_MUS_MAX) || !webmus[mus_index].midi) {
        if (hook_installed) {
            Mix_HookMusic(NULL, NULL);
            hook_installed = false;
        }
        sdlm_music_play(mus_index);
        return;
    }
    if (Mix_PlayingMusic()) {
        Mix_HaltMusic();
    }
    if (!web_music_load_sf()) {
        return;
    }
    SDL_LockAudio();
    cur_first = webmus[mus_index].midi;
    cur_loops = webmus[mus_index].loops;
    fade_total = 0;
    web_music_rewind();
    web_music_apply_volume();
    SDL_UnlockAudio();
    if (!hook_installed) {
        Mix_HookMusic(web_music_hook, NULL);
        hook_installed = true;
    }
}

void hw_audio_music_fadeout(void)
{
    if (hook_installed) {
        SDL_LockAudio();
        if (cur_first && (fade_total == 0)) {
            fade_total = fade_left = (audio_rate * FADE_MS) / 1000;
        }
        SDL_UnlockAudio();
    } else {
        sdlm_music_fadeout();
    }
}

void hw_audio_music_stop(void)
{
    if (hook_installed) {
        web_music_halt();
    }
    sdlm_music_stop();
}

bool hw_audio_music_volume(int volume)
{
    bool res = sdlm_music_volume(volume);
    SDL_LockAudio();
    web_music_apply_volume();
    SDL_UnlockAudio();
    return res;
}
