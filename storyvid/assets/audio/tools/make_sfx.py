#!/usr/bin/env python3
"""storyvid: sound effects. Names say HOW A SOUND SOUNDS, not where it belongs, so a story can use any of them anywhere.
Every sound is made HERE from plain sine tones (creator 2026-12-26: "dirty, too loud": no soundfont, no noise, no saturation, no reverb).
Usage: python3 make_sfx.py            -> writes ../sfx/NAME.wav for every sound
       python3 make_sfx.py thud ding  -> only those
Levelled by dsp.py (SFX_LUFS; one plain gain, peaks are never reshaped). Needs numpy.  Then check:  python3 measure.py sfx"""
import math, os, random, sys
from dsp import finish_once, lp   # (dsp first: it prints the numpy install hint if numpy is missing)
import numpy as np

SOUNDS = {}
# TRIM scales a sound's target level (soft sounds sit lower). Long and busy sounds feel louder than a single pop, so they sit lower.
TRIM = {"rain_loop": .35, "wind": .4, "sizzle": .35, "door_knock": .6, "phone_ring": .5, "sting_rising_bright": .7, "sting_cheerful_close": .7,
        "sparkle": .65, "giggle_tinkle": .6, "shimmer_chime": .65, "clink": .55, "bell_double_bright": .65, "ding": .7, "ding_rising_pair": .7, "boing": .7,
        "thud": .7, "munch": .7, "swish": .45, "tap_tap": .6, "firework": .65, "steps": .3, "steps_run": .3, "whoosh": .4}   # birds + crickets: the ORIGINAL sounds, no trim (creator 2026-12-26)
def sfx(name):
    def deco(f): SOUNDS[name] = f; return f
    return deco

SR = 44100
def n(sec): return int(SR * sec)
def tone(dur, freq_fn, amp_fn):
    out, ph = [], 0.0
    for i in range(n(dur)):
        tt = i / SR; ph += 2 * math.pi * freq_fn(tt) / SR; out.append(math.sin(ph) * amp_fn(tt))
    return out
def mix(*tracks):
    L = max(len(x) for x in tracks); return [sum(x[i] for x in tracks if i < len(x)) for i in range(L)]
def place(total, items):
    """items: (start s, samples)"""
    out = [0.0] * n(total)
    for at, x in items:
        for j, v in enumerate(x[:len(out) - n(at)]): out[n(at) + j] += v
    return out
def bell(f, dur, tau, amp=1.0):
    """a soft struck note: the pitch and a faint octave, gentle start, fades to nothing"""
    env = lambda tt: amp * min(1, tt / .008) * math.exp(-tt / tau) * min(1, (dur - tt) / .04)
    return mix(tone(dur, lambda tt: f, env), tone(dur, lambda tt: 2 * f, lambda tt: .05 * env(tt) * math.exp(-tt / tau)))
def slide(dur, f0, f1, amp=1.0):
    """one round note sliding from f0 to f1 Hz"""
    return tone(dur, lambda tt: f0 + (f1 - f0) * tt / dur, lambda tt: amp * math.sin(math.pi * min(1, tt / dur)) ** 1.5)
def tune(total, items, tau=.18, dur=.4):
    """items: (start s, Hz, loudness)"""
    return place(total, [(at, bell(f, min(dur, total - at), tau, a)) for at, f, a in items])

C5, D5, E5, G5, A5, C6, D6, E6 = 523, 587, 659, 784, 880, 1047, 1175, 1319

@sfx("pop")
def _(): return slide(.11, 420, 820)
@sfx("boing")
def _():
    return tone(.6, lambda tt: 360 * (1 + .25 * math.sin(2 * math.pi * 8 * tt) * math.exp(-tt * 4)), lambda tt: min(1, tt / .01) * math.exp(-tt / .2) * min(1, (.6 - tt) / .05))
@sfx("ding")
def _(): return bell(A5, .9, .3)
@sfx("sparkle")
def _(): return tune(.9, [(i * .08, f, .7) for i, f in enumerate([C5, E5, G5, C6, E6])])
@sfx("shimmer_chime")
def _(): return tune(1.3, [(i * .12, f, .7) for i, f in enumerate([C5, G5, E5, C6, G5])], tau=.3, dur=.7)
@sfx("thud")      # cute, not real: a round soft "boop" that drops in pitch
def _(): return slide(.22, 420, 260)
@sfx("ding_rising_pair")
def _(): return tune(1.0, [(0, G5, .8), (.13, D6, .7)], tau=.28, dur=.8)
@sfx("giggle_tinkle")
def _(): return tune(.75, [(i * .07, f, .6) for i, f in enumerate([A5, C6, A5, D6, C6, E6])], tau=.08, dur=.2)
@sfx("door_knock")   # three little sung taps
def _(): return tune(.65, [(0, C5, 1), (.2, C5, 1), (.4, E5, 1)], tau=.05, dur=.16)
@sfx("bell_double_bright")
def _(): return tune(1.0, [(0, C6, .7), (.11, E6, .6)], tau=.25, dur=.8)
@sfx("bubble")
def _(): return place(.45, [(i * .13, slide(.09, f, f * 1.4)) for i, f in enumerate([440, 540, 490])])
@sfx("blip_up")
def _(): return tune(.3, [(0, C5, 1), (.08, G5, 1)], tau=.06, dur=.18)
@sfx("phone_ring")   # a toy phone: two soft trills
def _(): return place(1.0, [(s + i * .055, bell(A5 if i % 2 else E5, .09, .08)) for s in (0, .55) for i in range(6)])
@sfx("plop")
def _(): return slide(.14, 640, 300)
@sfx("sting_rising_bright")
def _(): return tune(1.6, [(0, C5, .7), (.09, E5, .7), (.18, G5, .7), (.34, C5, .4), (.34, E5, .4), (.34, C6, .5)], tau=.4, dur=1.2)
@sfx("sting_cheerful_close")
def _(): return tune(1.5, [(0, E5, .7), (.11, G5, .7), (.22, C6, .6), (.42, C5, .4), (.42, E5, .4), (.42, G5, .4)], tau=.35, dur=1.0)
@sfx("clink")      # a little handful of plinks (coins, gems)
def _(): return tune(.6, [(i * .08, f, .7) for i, f in enumerate([G5, C6, A5, D6, G5])], tau=.07, dur=.18)

def pips(total, items):
    """items: (start s, length s, from Hz, to Hz, loudness)"""
    return place(total, [(at, slide(dur, f0, f1, amp)) for at, dur, f0, f1, amp in items])
def drops(total, count, notes, seed):
    r = random.Random(seed)
    return pips(total, [(r.uniform(0, total - .12), .08, f, f * 1.15, r.uniform(.3, .8)) for f in (r.choice(notes) for _ in range(count))])

@sfx("munch")     # two tiny "nom" dips
def _(): return pips(.36, [(0, .12, 520, 300, 1.0), (.19, .15, 470, 260, .9)])
@sfx("swish")     # a broom, sung: two soft swoops, no air noise
def _(): return pips(.8, [(0, .3, 700, 420, .8), (.4, .34, 760, 440, .7)])
@sfx("tap_tap")   # three little wooden taps
def _(): return tune(.6, [(0, E5, 1), (.17, E5, .9), (.34, A5, .8)], tau=.035, dur=.11)
@sfx("firework")  # a little whistle up, then a twinkle
def _(): return mix(pips(1.3, [(0, .4, 500, 1100, .5)]), tune(1.3, [(.42 + i * .05, f, .7) for i, f in enumerate([C6, E6, G5, D6, A5])], tau=.2, dur=.5))
@sfx("sizzle")   # little bubbly pips, not frying noise
def _(): return drops(1.4, 14, [660, 784, 880, 1047], 41)
@sfx("wind")     # a gentle "hoo-oo", not air noise
def _(): return pips(1.8, [(0, 1.1, 440, 590, .6), (.7, 1.1, 560, 420, .5)])
@sfx("rain_loop")   # soft musical pit-pat
def _(): return drops(3.0, 24, [523, 587, 659, 784, 880], 42)
# ---------- game-feel sounds. The app adds these BY ITSELF (src/mix.ts autoSounds); stories never name them ----------
# the cartoon voice: short bendy tones, no words. One LONG take per voice and mood; the app cuts it to the length of the speech bubble
TALK_SECONDS = 8.0   # the same number as in app/src/mix.ts
VOICES = {"talk_high": (660, 21), "talk_mid": (470, 22), "talk_low": (390, 23)}   # base pitch in Hz
MOODS = {   # pitch x, syllable s, gap s, bend from..to (how each tone slides), semitone steps it may use
    "":       (1.00, .085, .025, (-.10, .16), (-2, 0, 1, 3, 5)),
    "_happy": (1.12, .075, .022, (.04, .20),  (0, 4, 7, 9, 12)),
    "_sad":   (0.90, .140, .060, (-.16, -.05), (0, -2, -3, -5)),
    "_angry": (0.95, .065, .018, (-.18, -.08), (0, 1, 0, -1, 6)),
    "_wow":   (1.18, .090, .030, (.14, .30),  (0, 2, 5, 7))}
def babble(base, mood, seed):
    pitch, long, gap, bends, steps = MOODS[mood]
    r, out = random.Random(seed), []
    while len(out) < n(TALK_SECONDS):
        for _ in range(r.randint(2, 4)):   # one "word"
            f0, bend = base * pitch * 2 ** (r.choice(steps) / 12), r.uniform(*bends)
            amp = lambda tt: math.sin(math.pi * min(1, tt / long))
            a = tone(long, lambda tt: f0 * (1 + bend * tt / long), amp)
            b = tone(long, lambda tt: 2 * f0 * (1 + bend * tt / long), lambda tt: .15 * amp(tt))
            out += mix(a, b) + [0.0] * n(gap)
        out += [0.0] * n(gap * 2.5)
    return out[:n(TALK_SECONDS)]
for _voice, (_base, _seed) in VOICES.items():
    for _i, _mood in enumerate(MOODS):
        sfx(_voice + _mood)(lambda base=_base, mood=_mood, seed=_seed + 10 * _i: babble(base, mood, seed))
def patter(count, gap):   # tiny "pip pip" toy steps, two alternating notes
    return pips(count * gap + .1, [(i * gap, .06, 520 if i % 2 else 620, 440 if i % 2 else 520, 1.0) for i in range(count)])
@sfx("steps")
def _(): return patter(3, .26)
@sfx("steps_run")
def _(): return patter(5, .14)
@sfx("whoosh")   # a soft slide-whistle swoop
def _(): return pips(.4, [(0, .4, 440, 880, 1.0)])
@sfx("birds")    # the ORIGINAL chirps: do not change (creator 2026-12-26)
def _():
    out = [0.0] * n(1.6)
    for at, lo, hi in [(0, 2300, 3300), (.14, 2600, 3500), (.7, 3100, 2400), (1.1, 2500, 3400), (1.22, 2500, 3400)]:
        for j, v in enumerate(tone(.09, lambda tt: lo + (hi - lo) * tt / .09, lambda tt: math.sin(math.pi * tt / .09) ** 2)): out[n(at) + j] += v
    return out
@sfx("crickets")   # the ORIGINAL: do not change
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
        finish_once(lp(np.array(SOUNDS[name]())[:, None], 3800, 2), os.path.join(out, name + ".wav"), trim=TRIM.get(name, 1.0))   # softened above ~3.8 kHz
        print("wrote", name + ".wav")
