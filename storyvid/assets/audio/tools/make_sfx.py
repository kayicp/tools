#!/usr/bin/env python3
"""storyvid: sound effects. Names say HOW A SOUND SOUNDS, not where it belongs, so a story can use any of them anywhere.
Most are played by real instruments from a General MIDI soundfont through fluidsynth (midi.py). The noise-like ones (whooshes, splash, wind, rain, sizzle,
crunch, munch, gasp, record scratch) are made here from filtered noise, because a General MIDI soundfont has no good version of them.
Usage: python3 make_sfx.py            -> writes ../sfx/NAME.wav for every sound
       python3 make_sfx.py thud ding  -> only those
Everything is finished by dsp.py (small-speaker treatment, ear-weighted level, soft peak limiter). Needs fluidsynth + a .sf2 + numpy.
Then check them:  python3 measure.py sfx"""
import math, os, random, sys
from dsp import render_once, finish_once, lp   # (dsp first: it prints the numpy install hint if numpy is missing)
import numpy as np
from midi import Song, GM, DRUM

SOUNDS = {}
# TRIM scales a sound's target level (soft sounds sit lower); the peak ceiling still wins. All effects are matched on their loudest 200 ms, so LONG and BUSY ones
# (noise beds, rings, stings, runs of notes) felt much louder than a single pop (creator 2026-12-25): they sit lower.
TRIM = {"rain_loop": .45, "wind": .45, "sizzle": .45, "door_knock": .75, "phone_ring": .55, "sting_rising_bright": .7, "sting_cheerful_close": .7,
        "sparkle": .75, "giggle_tinkle": .7, "shimmer_chime": .75, "clink": .7, "bell_double_bright": .75, "boing": .8}
SOFT = {"phone_ring": 3800, "bell_double_bright": 4500, "ding": 4500}   # Playfish-style = soft and round: no sharp top end   # top end tamed (Hz): these GM sounds are metallic / hissy
KIND = {}   # name -> "gm" or "noise"
def sfx(name, kind="gm"):
    def deco(f): SOUNDS[name] = f; KIND[name] = kind; return f
    return deco

# ---------- helpers for the instrument-based sounds (tempo 120 bpm, so 1 beat = 0.5 s; t() converts seconds to beats) ----------
def song(seed=3): return Song(120, beats=8, seed=seed)
def t(sec): return sec * 2.0
def glide(s, ch, t0, t1, v0, v1, steps=10):
    """pitch slide from v0 to v1 (each -1..1 = +-12 semitones) between seconds t0 and t1"""
    for i in range(steps + 1): s.bend(ch, t(t0 + (t1 - t0) * i / steps), v0 + (v1 - v0) * i / steps)
def inst(s, ch, name, vol=100, pan=64, reverb=30): s.instrument(ch, GM[name], vol, pan, reverb)
def drums(s, vol=100, reverb=25): s.instrument(9, 0, vol, 64, reverb)
def hit(s, sec, key, vel=90, dur=.15): s.note(9, t(sec), t(dur), DRUM[key], vel)
def run(s, ch, sec, notes, gap, vel=80, dur=.2):
    for i, m in enumerate(notes): s.note(ch, t(sec + i * gap), t(dur), m, vel)

@sfx("pop")
def _():
    s = song(); inst(s, 0, "marimba", 110, 64, 25); glide(s, 0, 0, .05, .6, 0, 5); s.note(0, 0, t(.15), 79, 105); return s
@sfx("boing")
def _():
    s = song(); inst(s, 0, "marimba", 110, 64, 25)
    for i in range(45):
        tt = i * .02; s.bend(0, t(tt), .45 * math.sin(2 * math.pi * 7 * tt) * math.exp(-tt * 3.5) + .25 * math.exp(-tt * 5))
    s.note(0, 0, t(.9), 64, 105); return s
@sfx("ding")
def _():
    s = song(); inst(s, 0, "vibraphone", 110, 64, 40); s.note(0, 0, t(1.0), 81, 95); return s
@sfx("sparkle")
def _():
    s = song(); inst(s, 0, "celesta", 100, 64, 50); r = random.Random(5)
    for i in range(7): s.note(0, t(i * .08), t(.3), r.choice([72, 76, 79, 84, 88]), r.randint(60, 85))
    return s
@sfx("shimmer_chime")
def _():
    s = song(); inst(s, 0, "vibraphone", 100, 62, 60); inst(s, 1, "celesta", 60, 68, 60)
    run(s, 0, 0, [72, 76, 79, 84, 88], .11, 80, 1.0); run(s, 1, .05, [84, 88, 91], .13, 45, .8); return s
@sfx("thud")
def _():
    s = song(); drums(s, 100, 15); hit(s, 0, "low_conga", 100, .3); hit(s, 0, "mute_conga", 110, .2); hit(s, 0, "lo_woodblock", 45, .1); return s
@sfx("ding_rising_pair")
def _():
    s = song(); inst(s, 0, "vibraphone", 105, 64, 35); s.note(0, 0, t(.5), 84, 90); s.note(0, t(.12), t(.9), 91, 90); return s
@sfx("giggle_tinkle")
def _():
    s = song(); inst(s, 0, "celesta", 100, 64, 45); run(s, 0, 0, [81, 84, 81, 86, 84, 88, 86, 91], .06, 70, .15); return s
@sfx("door_knock")
def _():
    s = song(); drums(s, 100, 20)
    for i in range(3): hit(s, i * .2, "lo_woodblock", 105, .1)
    return s
@sfx("bell_double_bright")
def _():
    s = song(); inst(s, 0, "vibraphone", 110, 64, 40); s.note(0, 0, t(.8), 84, 100); s.note(0, t(.09), t(1.0), 88, 100); return s
@sfx("bubble")
def _():
    s = song(); inst(s, 0, "marimba", 105, 64, 30)
    for i, m in enumerate([70, 74, 72]): glide(s, 0, i * .13, i * .13 + .08, 0, .5, 4); s.note(0, t(i * .13), t(.12), m, 90)
    return s
@sfx("blip_up")
def _():
    s = song(); inst(s, 0, "marimba", 105, 64, 25); s.note(0, 0, t(.1), 72, 85); s.note(0, t(.07), t(.14), 79, 90); return s
@sfx("phone_ring")
def _():
    s = song(); inst(s, 0, "telephone", 100, 64, 10); s.note(0, 0, t(1.3), 72, 90); return s
@sfx("plop")
def _():
    s = song(); inst(s, 0, "marimba", 110, 64, 30); glide(s, 0, 0, .06, .9, 0, 6); s.note(0, 0, t(.15), 67, 100); return s
@sfx("sting_rising_bright")
def _():
    s = song(); inst(s, 0, "marimba", 95, 56, 35); inst(s, 1, "vibraphone", 85, 70, 45); inst(s, 2, "strings", 65, 64, 55)
    run(s, 0, 0, [72, 76, 79, 84], .08, 85, .15)
    for m in (72, 76, 79, 84, 88): s.note(1, t(.34), t(1.1), m, 80)
    for m in (60, 64, 67): s.note(2, t(.34), t(1.2), m, 70)
    return s
@sfx("sting_cheerful_close")
def _():
    s = song(); inst(s, 0, "marimba", 95, 56, 35); inst(s, 1, "vibraphone", 85, 70, 45); inst(s, 2, "flute", 75, 60, 40); drums(s, 70, 25)
    run(s, 0, 0, [76, 79, 83, 88], .1, 85, .15)
    for m in (72, 76, 79, 84): s.note(1, t(.4), t(1.0), m, 80)
    s.note(2, t(.4), t(1.0), 84, 75); hit(s, .4, "open_triangle", 60, .6); return s

# season 2 (2026-12-20, written blind: the creator listens; no reference numbers measured for these)
@sfx("clink")      # tiny hard glass ticks knocking on stone, many at once, quick and dry
def _():
    s = song(); inst(s, 0, "celesta", 95, 64, 12); drums(s, 80, 8); r = random.Random(11)
    for i in range(12):
        s.note(0, t(i * .045 + r.random() * .02), t(.07), r.choice([84, 86, 88, 91, 93, 96]), r.randint(55, 95))
        if i % 3 == 0: hit(s, i * .045, "hi_woodblock", 40, .03)
    return s

# ---------- noise-like sounds, made here (no instrument in a General MIDI soundfont sounds right for these) ----------
SR = 44100
def n(sec): return int(SR * sec)
def env_exp(tt, k): return math.exp(-tt * k)
def noise_bp(dur, center_fn, q, amp_fn):
    out, low, band = [], 0.0, 0.0
    for i in range(n(dur)):
        tt = i / SR
        f = 2 * math.sin(math.pi * min(center_fn(tt), SR / 3) / (2 * SR)); x = random.uniform(-1, 1)
        for _ in range(2):
            low += f * band; high = x - low - band / q; band += f * high
        out.append(band * amp_fn(tt))
    return out
def tone(dur, freq_fn, amp_fn):
    out, ph = [], 0.0
    for i in range(n(dur)):
        tt = i / SR; ph += 2 * math.pi * freq_fn(tt) / SR; out.append(math.sin(ph) * amp_fn(tt))
    return out
def mix(*tracks):
    L = max(len(x) for x in tracks); return [sum(x[i] for x in tracks if i < len(x)) for i in range(L)]
def lowpass(x, cutoff):
    a = 1 - math.exp(-2 * math.pi * cutoff / SR); y, s1 = [], 0.0
    for v in x: s1 += a * (v - s1); y.append(s1)
    return y

@sfx("sizzle", "noise")
def _():
    return noise_bp(1.4, lambda tt: 5000, 1.0, lambda tt: (.25 + .5 * random.random()) * min(1, tt / .1) * (1 if tt < 1.1 else (1.4 - tt) / .3))
@sfx("wind", "noise")
def _():
    d = 2.6; return noise_bp(d, lambda tt: 450 + 250 * math.sin(2 * math.pi * .6 * tt), 1.1, lambda tt: (.5 + .4 * math.sin(2 * math.pi * .4 * tt + 1)) * min(1, tt / .4) * min(1, (d - tt) / .4))
@sfx("rain_loop", "noise")
def _():
    d = 3.0; return noise_bp(d, lambda tt: 4200, 1.0, lambda tt: .5 * min(1, tt / .3) * min(1, (d - tt) / .3))
# ---------- game-feel sounds (2026-12-24). The app adds these BY ITSELF (src/mix.ts autoSounds); stories never name them ----------
def syllables(base, steps, seed):
    """a little cartoon voice: short bendy tones, no words. `base` = pitch in Hz"""
    r, out = random.Random(seed), []
    for i, k in enumerate(steps):
        f0, bend = base * 2 ** (k / 12), r.uniform(-.12, .18)
        amp = lambda tt: math.sin(math.pi * min(1, tt / .085)) ** .7
        a = tone(.085, lambda tt: f0 * (1 + bend * tt / .085), amp)
        b = tone(.085, lambda tt: 2 * f0 * (1 + bend * tt / .085), lambda tt: .35 * amp(tt))
        out += mix(a, b) + [0.0] * n(.025)
    return out
@sfx("talk_high", "noise")
def _(): return syllables(660, [0, 4, 2, 7, 3], 21)
@sfx("talk_mid", "noise")
def _(): return syllables(470, [0, 3, -2, 5, 1], 22)
@sfx("talk_low", "noise")
def _(): return syllables(330, [0, -3, 2, -1, -5], 23)
def patter(count, gap, seed):
    r, out = random.Random(seed), [0.0] * n(count * gap + .1)
    for i in range(count):
        f0 = r.uniform(380, 520)
        for j, v in enumerate(noise_bp(.07, lambda tt: f0, 1.4, lambda tt: math.exp(-tt * 55))): out[n(i * gap) + j] += v
    return out
@sfx("steps", "noise")
def _(): return patter(3, .26, 31)
@sfx("steps_run", "noise")
def _(): return patter(5, .14, 32)
@sfx("whoosh", "noise")
def _():
    d = .55; return noise_bp(d, lambda tt: 350 + 2200 * math.sin(math.pi * tt / d), 1.2, lambda tt: math.sin(math.pi * tt / d) ** 2)
@sfx("birds", "noise")
def _():
    out = [0.0] * n(1.6)
    for at, lo, hi in [(0, 2300, 3300), (.14, 2600, 3500), (.7, 3100, 2400), (1.1, 2500, 3400), (1.22, 2500, 3400)]:
        for j, v in enumerate(tone(.09, lambda tt: lo + (hi - lo) * tt / .09, lambda tt: math.sin(math.pi * tt / .09) ** 2)): out[n(at) + j] += v
    return out
@sfx("crickets", "noise")
def _():
    out = [0.0] * n(2.0)
    for at in (0, .5, 1.2):
        for j, v in enumerate(tone(.22, lambda tt: 3000, lambda tt: max(0, math.sin(2 * math.pi * 28 * tt)) * math.sin(math.pi * min(1, tt / .22)))): out[n(at) + j] += v
    return out

if __name__ == "__main__":
    random.seed(7)
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sfx"); os.makedirs(out, exist_ok=True)
    if not sys.argv[1:]:   # full run: remove files of sounds that no longer exist (renamed or dropped)
        for f in os.listdir(out):
            if f.endswith(".wav") and f[:-4] not in SOUNDS: os.remove(os.path.join(out, f)); print("removed old", f)
    for name in (sys.argv[1:] or list(SOUNDS)):
        if name not in SOUNDS: print("unknown sound:", name, "| available:", ", ".join(SOUNDS)); continue
        path = os.path.join(out, name + ".wav")
        if KIND[name] == "gm": render_once(SOUNDS[name](), path, trim=TRIM.get(name, 1.0), max_sec=2.6, soft=SOFT.get(name))
        else: finish_once(lp(np.array(SOUNDS[name]())[:, None], 3800, 2), path, trim=TRIM.get(name, 1.0))   # noise: softened above ~3.8 kHz (hiss is harsh on headphones and not cozy)
        print("wrote", name + ".wav")
