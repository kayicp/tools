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
TRIM = {"footstep_soft": .7, "tiptoe_steps": .7, "cymbal_hit": .75, "rain_loop": .7, "wind": .6, "sizzle": .6, "door_knock": .75, "crash_big": .85, "phone_ring": .8}   # TRIM scales a sound's target level (soft sounds sit lower); the peak ceiling still wins
SOFT = {"phone_ring": 3800, "cymbal_hit": 4200, "crash_small": 4200, "crash_big": 4500, "click_snap": 4500, "zip": 4200, "cash_register": 4500, "bell_double_bright": 4500, "ding": 4500}   # Playfish-style = soft and round: no sharp top end   # top end tamed (Hz): these GM sounds are metallic / hissy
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
@sfx("squeak")
def _():
    s = song(); inst(s, 0, "piccolo", 100, 64, 15); glide(s, 0, 0, .22, -.05, .3, 12); s.note(0, 0, t(.22), 96, 95); return s
@sfx("tada")
def _():
    s = song(); inst(s, 0, "harp", 90, 56, 40); inst(s, 1, "vibraphone", 80, 70, 45); inst(s, 2, "strings", 75, 64, 55); inst(s, 3, "flute", 70, 64, 40)
    run(s, 0, 0, [72, 76, 79], .09, 85, .3)
    for m in (72, 76, 79, 84): s.note(1, t(.36), t(1.0), m, 85)
    for m in (60, 64, 67): s.note(2, t(.36), t(1.2), m, 70)
    s.note(3, t(.36), t(1.0), 84, 75); return s
@sfx("ding_rising_pair")
def _():
    s = song(); inst(s, 0, "vibraphone", 105, 64, 35); s.note(0, 0, t(.5), 84, 90); s.note(0, t(.12), t(.9), 91, 90); return s
@sfx("dull_low_pair")
def _():
    s = song(); inst(s, 0, "bassoon", 110, 64, 20); s.note(0, 0, t(.22), 55, 95); s.note(0, t(.25), t(.45), 52, 95); return s
@sfx("trombone_wah_down")
def _():
    s = song(); inst(s, 0, "trombone", 105, 64, 25)
    for i, (a, b, m) in enumerate([(0, .35, 58), (.42, .77, 57), (.84, 1.19, 56)]): s.note(0, t(a), t(b - a), m, 85)
    glide(s, 0, 1.45, 2.3, 0, -.5, 16); s.note(0, t(1.26), t(1.15), 55, 88); return s
@sfx("giggle_tinkle")
def _():
    s = song(); inst(s, 0, "celesta", 100, 64, 45); run(s, 0, 0, [81, 84, 81, 86, 84, 88, 86, 91], .06, 70, .15); return s
@sfx("tiptoe_steps")
def _():
    s = song(); drums(s, 100, 15); hit(s, 0, "mute_conga", 45, .1); hit(s, .3, "mute_conga", 40, .1); return s
@sfx("door_knock")
def _():
    s = song(); drums(s, 100, 20)
    for i in range(3): hit(s, i * .2, "lo_woodblock", 105, .1)
    return s
@sfx("door_open")
def _():
    s = song(); inst(s, 0, "violin", 80, 64, 25); drums(s, 100, 15); hit(s, 0, "hi_woodblock", 70, .05)
    glide(s, 0, .05, .9, 0, .22, 24); s.note(0, t(.05), t(.85), 66, 62); return s
@sfx("bell_double_bright")
def _():
    s = song(); inst(s, 0, "vibraphone", 110, 64, 40); s.note(0, 0, t(.8), 84, 100); s.note(0, t(.09), t(1.0), 88, 100); return s
@sfx("cash_register")
def _():
    s = song(); drums(s, 80, 15); inst(s, 0, "vibraphone", 110, 64, 35)
    for i in range(6): hit(s, i * .025, "cabasa", 60, .03)
    s.note(0, t(.2), t(1.0), 84, 95); s.note(0, t(.2), t(1.0), 91, 80); return s
@sfx("bubble")
def _():
    s = song(); inst(s, 0, "marimba", 105, 64, 30)
    for i, m in enumerate([70, 74, 72]): glide(s, 0, i * .13, i * .13 + .08, 0, .5, 4); s.note(0, t(i * .13), t(.12), m, 90)
    return s
@sfx("footstep_soft")
def _():
    s = song(); drums(s, 100, 15); hit(s, 0, "mute_conga", 55, .1); return s
@sfx("blip_up")
def _():
    s = song(); inst(s, 0, "marimba", 105, 64, 25); s.note(0, 0, t(.1), 72, 85); s.note(0, t(.07), t(.14), 79, 90); return s
@sfx("slide_and_thud")
def _():
    s = song(); inst(s, 0, "trombone", 95, 64, 25); drums(s); glide(s, 0, 0, .45, 0, -1.0, 14); s.note(0, 0, t(.45), 62, 85)
    hit(s, .42, "low_conga", 110, .3); hit(s, .42, "lo_woodblock", 50, .1); return s
@sfx("crash_small")
def _():
    s = song(); drums(s); hit(s, 0, "splash", 85, .5); hit(s, .03, "hi_woodblock", 60, .05); return s
@sfx("crash_big")
def _():
    s = song(); drums(s, 100, 20); hit(s, 0, "crash", 100, 1.0); hit(s, 0, "mute_conga", 100, .3); hit(s, 0, "low_conga", 80, .3); return s
@sfx("drum_roll")
def _():
    s = song(); drums(s, 100, 20)
    for i in range(34): hit(s, i * .035, "hi_bongo" if i % 2 else "low_bongo", 25 + int(60 * i / 33), .05)
    hit(s, 1.2, "hi_bongo", 100, .2); hit(s, 1.2, "low_bongo", 100, .2); return s
@sfx("cymbal_hit")
def _():
    s = song(); drums(s); hit(s, 0, "crash", 80, 1.5); return s
@sfx("heartbeat")
def _():
    s = song(); drums(s, 110, 15)
    for sec, v in ((0, 105), (.22, 78), (.8, 105), (1.02, 78)): hit(s, sec, "low_conga", v, .1); hit(s, sec, "mute_conga", v - 15, .1)
    return s
@sfx("phone_ring")
def _():
    s = song(); inst(s, 0, "telephone", 100, 64, 10); s.note(0, 0, t(1.3), 72, 90); return s
@sfx("click_snap")
def _():
    s = song(); drums(s, 100, 10); hit(s, 0, "side_stick", 100, .05); hit(s, .06, "closed_hat", 80, .05); return s
@sfx("zip")
def _():
    s = song(); drums(s, 100, 10); hit(s, 0, "guiro", 90, .4); return s
@sfx("plop")
def _():
    s = song(); inst(s, 0, "marimba", 110, 64, 30); glide(s, 0, 0, .06, .9, 0, 6); s.note(0, 0, t(.15), 67, 100); return s
@sfx("boom_soft")
def _():
    s = song(); drums(s, 100, 25); inst(s, 0, "timpani", 105, 64, 30); hit(s, 0, "low_conga", 100, .3); hit(s, 0, "mute_conga", 100, .2)
    for m in (60, 67): s.note(0, 0, t(1.0), m, 85)
    return s
@sfx("sting_rising_bright")
def _():
    s = song(); inst(s, 0, "marimba", 95, 56, 35); inst(s, 1, "vibraphone", 85, 70, 45); inst(s, 2, "strings", 65, 64, 55)
    run(s, 0, 0, [72, 76, 79, 84], .08, 85, .15)
    for m in (72, 76, 79, 84, 88): s.note(1, t(.34), t(1.1), m, 80)
    for m in (60, 64, 67): s.note(2, t(.34), t(1.2), m, 70)
    return s
@sfx("sting_sliding_down")
def _():
    s = song(); inst(s, 0, "clarinet", 110, 64, 25)
    run(s, 0, 0, [67, 66, 65], .28, 85, .26); glide(s, 0, 1.0, 1.7, 0, -.5, 14); s.note(0, t(.84), t(.9), 63, 88); return s
@sfx("sting_dark_hit")
def _():
    s = song(); drums(s, 105, 40); inst(s, 0, "tremolo_strings", 90, 64, 60); inst(s, 1, "celesta", 70, 70, 60)
    hit(s, 0, "low_conga", 110, .4); hit(s, 0, "hi_tom", 90, .3)
    for m in (69, 72, 75, 78): s.note(0, 0, t(1.8), m, 72)
    s.note(1, t(.1), t(1.6), 93, 55); return s
@sfx("sting_cheerful_close")
def _():
    s = song(); inst(s, 0, "marimba", 95, 56, 35); inst(s, 1, "vibraphone", 85, 70, 45); inst(s, 2, "flute", 75, 60, 40); drums(s, 70, 25)
    run(s, 0, 0, [76, 79, 83, 88], .1, 85, .15)
    for m in (72, 76, 79, 84): s.note(1, t(.4), t(1.0), m, 80)
    s.note(2, t(.4), t(1.0), 84, 75); hit(s, .4, "open_triangle", 60, .6); return s

# season 2 (2026-12-20, written blind: the creator listens; no reference numbers measured for these)
@sfx("twang")   # one sharp high plucked string, tight and short, a little mean: a high harp note that snaps down in pitch right at the start
def _():
    s = song(); inst(s, 0, "harp", 108, 64, 20); glide(s, 0, 0, .08, .35, 0, 6); s.note(0, 0, t(.5), 88, 110)
    drums(s, 90, 10); hit(s, 0, "side_stick", 60, .04); return s
@sfx("clink")      # tiny hard glass ticks knocking on stone, many at once, quick and dry
def _():
    s = song(); inst(s, 0, "celesta", 95, 64, 12); drums(s, 80, 8); r = random.Random(11)
    for i in range(12):
        s.note(0, t(i * .045 + r.random() * .02), t(.07), r.choice([84, 86, 88, 91, 93, 96]), r.randint(55, 95))
        if i % 3 == 0: hit(s, i * .045, "hi_woodblock", 40, .03)
    return s
@sfx("rapid_taps")   # fast mechanical tapping of a printer, flat and busy, no melody
def _():
    s = song(); drums(s, 95, 8)
    for i in range(30): hit(s, i * .042, "side_stick" if i % 3 else "closed_hat", 62 + (i * 7) % 24, .03)
    hit(s, 1.3, "side_stick", 90, .05); return s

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

@sfx("whoosh_short", "noise")
def _():
    d = .5; return noise_bp(d, lambda tt: 400 + 3500 * math.sin(math.pi * tt / d), 1.5, lambda tt: math.sin(math.pi * tt / d) ** 2 * .9)
@sfx("whoosh_long", "noise")
def _():
    d = 1.2; return noise_bp(d, lambda tt: 300 + 3200 * math.sin(math.pi * tt / d), 1.4, lambda tt: math.sin(math.pi * tt / d) ** 2 * .9)
@sfx("gasp", "noise")
def _():
    d = .4; return noise_bp(d, lambda tt: 900 + 1500 * tt / d, 1.2, lambda tt: min(1, tt / .06) * math.exp(-max(0, tt - .24) * 14))
@sfx("record_scratch", "noise")
def _():
    d = .55; edge = lambda tt: min(1, tt / .01) * (1 if tt < .45 else (d - tt) / .1)
    a = noise_bp(d, lambda tt: 2600 * math.exp(-tt * 3) + 350 + 500 * math.sin(tt * 70), 4, edge)
    return mix(a, [v * .25 for v in lowpass(tone(d, lambda tt: 140 * math.exp(-tt * 2.5) + 60, edge), 1200)])
@sfx("crunch", "noise")
def _():
    def tap(dur, c, g, k, q): return [v * g for v in noise_bp(dur, lambda tt: c, q, lambda tt: env_exp(tt, k))]
    return mix(*[[0.0] * n(i * .06 + (i % 2) * .02) + tap(.06, 3200 + 400 * i, .8, 55, .8) for i in range(4)])
@sfx("munch", "noise")
def _():
    ch = lowpass(noise_bp(.14, lambda tt: 800 - 300 * tt, 1.0, lambda tt: math.sin(math.pi * min(1, tt / .14)) ** 2), 1400)
    return mix(ch, [0.0] * n(.24) + ch, [0.0] * n(.48) + [v * .8 for v in ch])
@sfx("splash", "noise")
def _():
    a = noise_bp(.7, lambda tt: 2200 * math.exp(-tt * 2.5) + 500, .9, lambda tt: min(1, tt / .01) * env_exp(tt, 4.5))
    bub = mix(*[[0.0] * n(.15 + i * .09) + tone(.1, lambda tt, f=f: f * (1 + 1.5 * tt), lambda tt: .25 * env_exp(tt, 30)) for i, f in enumerate([500, 650, 420, 580])])
    return mix(a, bub)
@sfx("sizzle", "noise")
def _():
    return noise_bp(1.4, lambda tt: 5000, 1.0, lambda tt: (.25 + .5 * random.random()) * min(1, tt / .1) * (1 if tt < 1.1 else (1.4 - tt) / .3))
@sfx("wind", "noise")
def _():
    d = 2.6; return noise_bp(d, lambda tt: 450 + 250 * math.sin(2 * math.pi * .6 * tt), 1.1, lambda tt: (.5 + .4 * math.sin(2 * math.pi * .4 * tt + 1)) * min(1, tt / .4) * min(1, (d - tt) / .4))
@sfx("rain_loop", "noise")
def _():
    d = 3.0; return noise_bp(d, lambda tt: 4200, 1.0, lambda tt: .5 * min(1, tt / .3) * min(1, (d - tt) / .3))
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
