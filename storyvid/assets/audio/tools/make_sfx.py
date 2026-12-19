#!/usr/bin/env python3
"""aiai: procedural SFX generator (pure Python, no packages needed).
Usage: python3 make_sfx.py            -> writes ../sfx/NAME.wav
       python3 make_sfx.py pop boing  -> only those
"""
import math, random, struct, sys, wave, os
from dsp import small_speaker, hp_steep, rms_of  # shared with make_music.py
SR = 44100
random.seed(7)  # same output every run

def n(sec): return int(SR * sec)
def env_exp(t, k): return math.exp(-t * k)

def tone(dur, freq_fn, amp_fn, shape="sine"):
    out, ph = [], 0.0
    for i in range(n(dur)):
        t = i / SR
        ph += 2 * math.pi * freq_fn(t) / SR
        if shape == "sine": s = math.sin(ph)
        elif shape == "tri": s = 2 / math.pi * math.asin(math.sin(ph))
        elif shape == "square": s = 1.0 if math.sin(ph) >= 0 else -1.0
        elif shape == "saw": s = 2 * ((ph / (2 * math.pi)) % 1.0) - 1
        else: s = math.sin(ph)
        out.append(s * amp_fn(t))
    return out

def noise_bp(dur, center_fn, q, amp_fn):
    """noise through a state-variable band-pass whose centre frequency moves"""
    out, low, band = [], 0.0, 0.0
    for i in range(n(dur)):
        t = i / SR
        f = 2 * math.sin(math.pi * min(center_fn(t), SR / 3) / (2 * SR))  # 2x oversampled: the filter stays accurate up in the treble
        x = random.uniform(-1, 1)
        for _ in range(2):
            low += f * band
            high = x - low - band / q
            band += f * high
        out.append(band * amp_fn(t))
    return out

def mix(*tracks):
    L = max(len(t) for t in tracks)
    return [sum(t[i] for t in tracks if i < len(t)) for i in range(L)]

def delay(track, sec): return [0.0] * n(sec) + track

def lowpass(x, cutoff):
    a = 1 - math.exp(-2 * math.pi * cutoff / SR); y, s = [], 0.0
    for v in x: s += a * (v - s); y.append(s)
    return y

def bell(freq, dur, k=3.0, gain=1.0):
    parts = [(1, 1.0), (2.76, 0.35), (5.4, 0.15)]
    return mix(*[tone(dur, lambda t, f=freq * m: f, lambda t, a=a: gain * a * env_exp(t, k * (1 + m * 0.3))) for m, a in parts])

def note(freq, dur, gain=0.6, shape="tri"):
    return tone(dur, lambda t: freq, lambda t: gain * min(1, t / 0.005) * env_exp(t, 4), shape)

SOUNDS = {}
def sfx(f): SOUNDS[f.__name__] = f; return f

@sfx
def pop():
    a = tone(0.15, lambda t: 700 * math.exp(-t * 18) + 120, lambda t: env_exp(t, 28))
    c = noise_bp(0.03, lambda t: 2500, 2, lambda t: env_exp(t, 120))
    return mix(a, [x * 0.3 for x in c])

@sfx
def boing():
    return tone(0.8, lambda t: 220 + 260 * math.sin(2 * math.pi * 7 * t) * env_exp(t, 3.5) + 120 * env_exp(t, 5),
                lambda t: min(1, t / 0.004) * env_exp(t, 3.2))

@sfx
def whoosh_short():
    d = 0.5
    return noise_bp(d, lambda t: 400 + 3500 * math.sin(math.pi * t / d), 1.5,
                    lambda t: math.sin(math.pi * t / d) ** 2 * 0.9)

@sfx
def ding():
    return bell(1319, 1.3, 2.5)

@sfx
def sparkle():
    tracks = []
    for i in range(9):
        f = random.choice([2093, 2637, 3136, 3951, 4699])
        tracks.append(delay(tone(0.25, lambda t, f=f: f, lambda t: env_exp(t, 16) * 0.5), i * 0.07 + random.uniform(0, 0.03)))
    return mix(*tracks)

@sfx
def thud():
    a = tone(0.35, lambda t: 190 + 170 * math.exp(-t * 25), lambda t: env_exp(t, 12))
    c = lowpass(noise_bp(0.06, lambda t: 300, 1, lambda t: env_exp(t, 60)), 400)
    return mix(a, [x * 0.8 for x in c])

@sfx
def squeak():
    return tone(0.22, lambda t: 900 + 4000 * t + 120 * math.sin(2 * math.pi * 30 * t),
                lambda t: math.sin(math.pi * min(1, t / 0.22)) * 0.8)

@sfx
def tada():
    arp = mix(*[delay(note(f, 0.3), i * 0.09) for i, f in enumerate([523.25, 659.25, 783.99])])
    chord = mix(*[note(f, 1.0, 0.45) for f in [523.25, 659.25, 783.99, 1046.5]])
    return mix(arp, delay(chord, 0.36))

@sfx
def ding_right():
    return mix(bell(1046.5, 0.5, 5, 0.8), delay(bell(1568, 0.9, 3.5), 0.12))

@sfx
def buzz_wrong():
    a = tone(0.45, lambda t: 220, lambda t: 0.5 * min(1, t / 0.01) * (1 if t < 0.38 else (0.45 - t) / 0.07), "square")
    b = tone(0.45, lambda t: 233, lambda t: 0.5 * min(1, t / 0.01) * (1 if t < 0.38 else (0.45 - t) / 0.07), "square")
    return lowpass(mix(a, b), 2500)

# ---------------- more sounds (all 45 names of the SFX menu) ----------------
def seq(*tracks):
    out = []
    for t in tracks: out += t
    return out

def tap(dur, center, gain=1.0, k=60, q=1.5):
    """a short noise click"""
    return [v * gain for v in noise_bp(dur, lambda t: center, q, lambda t: env_exp(t, k))]

def trom(f0, f1, dur, vib=0.0):
    x = tone(dur, lambda t: f0 + (f1 - f0) * t / dur + vib * math.sin(2 * math.pi * 6 * t),
             lambda t: 0.6 * min(1, t / 0.03) * (1 if t < dur - 0.05 else max(0, (dur - t) / 0.05)), "saw")
    return lowpass(x, 1000)

def knock():
    return mix(tone(0.14, lambda t: 200 + 160 * math.exp(-t * 40), lambda t: env_exp(t, 24)), tap(0.03, 1200, 0.8, 120))

def thump(g):
    return tone(0.22, lambda t: 150 + 110 * math.exp(-t * 30), lambda t: g * min(1, t / 0.006) * env_exp(t, 16))

@sfx
def whoosh_long():
    d = 1.2
    return noise_bp(d, lambda t: 300 + 3200 * math.sin(math.pi * t / d), 1.4, lambda t: math.sin(math.pi * t / d) ** 2 * 0.9)

@sfx
def gasp():
    d = 0.4
    return noise_bp(d, lambda t: 900 + 1500 * t / d, 1.2, lambda t: min(1, t / 0.06) * math.exp(-max(0, t - 0.24) * 14))

@sfx
def magic_chime():
    freqs = [1046.5, 1318.5, 1568.0, 2093.0, 2637.0]
    rings = [delay(bell(f, 1.4, 2.6, 0.8), i * 0.11) for i, f in enumerate(freqs)]
    shimmer = [delay(tone(0.3, lambda t, f=f * 2: f, lambda t: 0.15 * env_exp(t, 12)), 0.1 + i * 0.09) for i, f in enumerate(freqs)]
    return mix(*rings, *shimmer)

@sfx
def record_scratch():
    d = 0.55
    edge = lambda t: min(1, t / 0.01) * (1 if t < 0.45 else (d - t) / 0.1)
    a = noise_bp(d, lambda t: 2600 * math.exp(-t * 3) + 350 + 500 * math.sin(t * 70), 4, edge)
    b = tone(d, lambda t: 140 * math.exp(-t * 2.5) + 60, lambda t: 0.35 * edge(t), "saw")
    return mix(a, lowpass(b, 1200))

@sfx
def fail_trombone():
    return seq(trom(311, 311, 0.42), trom(294, 294, 0.42), trom(277, 277, 0.42), trom(262, 196, 1.1, 6))

@sfx
def giggle_tinkle():
    fs = [1760, 2093, 1760, 2349, 2093, 2637, 2349, 3136]
    return mix(*[delay(tone(0.2, lambda t, f=f: f, lambda t: 0.5 * env_exp(t, 18)), i * 0.06) for i, f in enumerate(fs)])

@sfx
def sneak_step():
    s = lowpass(noise_bp(0.1, lambda t: 700, 1.5, lambda t: env_exp(t, 45)), 1200)
    return mix(s, delay([v * 0.8 for v in s], 0.3))

@sfx
def door_open():
    d = 0.9
    creak = lowpass(tone(d, lambda t: 170 + 140 * t / d + 22 * math.sin(2 * math.pi * 13 * t), lambda t: 0.5 * math.sin(math.pi * t / d), "saw"), 800)
    latch = tap(0.03, 2200, 0.9, 90, 2)
    return mix(latch, delay(creak, 0.05))

@sfx
def door_knock():
    return mix(knock(), delay(knock(), 0.2), delay(knock(), 0.4))

@sfx
def bell_shop():
    return mix(bell(2349, 1.0, 4.5, 0.8), delay(bell(3136, 1.0, 4.5, 0.7), 0.09))

@sfx
def cash_register():
    ratchet = mix(*[delay(tap(0.02, 2800, 0.6, 150), i * 0.025) for i in range(6)])
    return mix(ratchet, delay(bell(2637, 1.1, 3.0, 0.9), 0.17), delay(bell(3520, 1.1, 3.4, 0.5), 0.17))

@sfx
def splash():
    a = noise_bp(0.7, lambda t: 2200 * math.exp(-t * 2.5) + 500, 0.9, lambda t: min(1, t / 0.01) * env_exp(t, 4.5))
    bubbles = mix(*[delay(tone(0.1, lambda t, f=f: f * (1 + 1.5 * t), lambda t: 0.25 * env_exp(t, 30)), 0.15 + i * 0.09) for i, f in enumerate([500, 650, 420, 580])])
    return mix(a, bubbles)

@sfx
def crunch():
    return mix(*[delay(tap(0.06, 3200 + 400 * i, 0.8, 55, 0.8), i * 0.06 + (i % 2) * 0.02) for i in range(4)])

@sfx
def munch():
    chomp = lowpass(noise_bp(0.14, lambda t: 800 - 300 * t, 1.0, lambda t: math.sin(math.pi * min(1, t / 0.14)) ** 2), 1400)
    return mix(chomp, delay(chomp, 0.24), delay([v * 0.8 for v in chomp], 0.48))

@sfx
def sizzle():
    return noise_bp(1.4, lambda t: 5000, 1.0, lambda t: (0.25 + 0.5 * random.random()) * min(1, t / 0.1) * (1 if t < 1.1 else (1.4 - t) / 0.3))

@sfx
def bubble():
    return mix(*[delay(tone(0.12, lambda t, f=f: f * (1 + 2 * t), lambda t: 0.6 * env_exp(t, 24)), i * 0.13) for i, f in enumerate([420, 520, 470])])

@sfx
def wind():
    d = 2.6
    return noise_bp(d, lambda t: 450 + 250 * math.sin(2 * math.pi * 0.6 * t), 1.1,
                    lambda t: (0.5 + 0.4 * math.sin(2 * math.pi * 0.4 * t + 1)) * min(1, t / 0.4) * min(1, (d - t) / 0.4))

@sfx
def rain_loop():
    d = 3.0
    return noise_bp(d, lambda t: 4200, 1.0, lambda t: 0.5 * min(1, t / 0.3) * min(1, (d - t) / 0.3))

@sfx
def footstep_soft():
    return lowpass(noise_bp(0.12, lambda t: 500, 1.2, lambda t: env_exp(t, 40)), 900)

@sfx
def hop():
    return tone(0.2, lambda t: 260 + 700 * t, lambda t: min(1, t / 0.005) * env_exp(t, 12), "tri")

@sfx
def slip():
    slide = tone(0.45, lambda t: 1700 * math.exp(-t * 3.5) + 250, lambda t: 0.5 * math.sin(math.pi * min(1, t / 0.45)))
    return mix(slide, delay(thud(), 0.42))

@sfx
def crash_small():
    a = noise_bp(0.6, lambda t: 2000, 0.8, lambda t: min(1, t / 0.004) * env_exp(t, 8))
    ms = mix(*[delay(bell(f, 0.5, 7, 0.25), i * 0.05) for i, f in enumerate([3100, 4200, 2700])])
    return mix(a, ms)

@sfx
def crash_big():
    a = noise_bp(1.3, lambda t: 1600 * math.exp(-t * 0.8) + 400, 0.8, lambda t: min(1, t / 0.004) * env_exp(t, 3.2))
    ms = mix(*[delay(bell(f, 0.9, 5, 0.3), i * 0.07) for i, f in enumerate([3100, 4200, 2700, 5200])])
    return mix(a, ms, [v * 0.9 for v in thud()])

@sfx
def drum_roll():
    return mix(*[delay([v * (0.3 + 0.7 * i / 36) for v in tap(0.06, 260, 1.0, 45, 1.0)], i * 0.035) for i in range(36)])

@sfx
def cymbal_hit():
    a = noise_bp(1.7, lambda t: 7500, 0.7, lambda t: min(1, t / 0.002) * env_exp(t, 3.0))
    b = noise_bp(1.7, lambda t: 4800, 0.8, lambda t: min(1, t / 0.002) * env_exp(t, 4.0))
    return mix(a, [v * 0.6 for v in b])

@sfx
def heartbeat():
    return mix(thump(1.0), delay(thump(0.7), 0.22), delay(thump(1.0), 0.8), delay(thump(0.7), 1.02))

@sfx
def alarm_ring():
    x = tone(1.4, lambda t: 880 if int(t / 0.12) % 2 == 0 else 660, lambda t: 0.5 * min(1, t / 0.01) * (1 if t < 1.3 else (1.4 - t) / 0.1), "square")
    return lowpass(x, 3200)

@sfx
def camera_click():
    return mix(tap(0.02, 3200, 1.0, 140), delay(tap(0.03, 1500, 0.8, 100), 0.06))

@sfx
def zip():
    d = 0.4
    return noise_bp(d, lambda t: 800 + 4500 * t / d, 5,
                    lambda t: 0.8 * (0.6 + 0.4 * math.sin(2 * math.pi * 130 * t)) * min(1, t / 0.02) * min(1, (d - t) / 0.05))

@sfx
def plop():
    return tone(0.14, lambda t: 750 * math.exp(-t * 14) + 180, lambda t: min(1, t / 0.003) * env_exp(t, 22))

@sfx
def boom_soft():
    a = tone(1.0, lambda t: 160 + 100 * math.exp(-t * 10), lambda t: min(1, t / 0.01) * env_exp(t, 3.5))
    return mix(a, lowpass(noise_bp(0.3, lambda t: 200, 0.8, lambda t: env_exp(t, 14)), 300))

@sfx
def sting_reveal():
    run = mix(*[delay(note(f, 0.18, 0.5), i * 0.08) for i, f in enumerate([523.25, 659.25, 783.99, 1046.5])])
    hit = mix(*[note(f, 1.1, 0.45) for f in [523.25, 659.25, 783.99, 1046.5, 1318.5]])
    return mix(run, delay(hit, 0.34), delay(bell(2093, 1.2, 3, 0.5), 0.34))

@sfx
def sting_fail_funny():
    fs = [392.0, 370.0, 349.2, 311.1]
    return mix(*[delay(lowpass(tone(0.3 if i < 3 else 0.9, lambda t, f=f: f * (1 - 0.03 * math.sin(2 * math.pi * 6 * t)),
                                    lambda t: 0.5 * min(1, t / 0.01) * env_exp(t, 3), "tri"), 2500), i * 0.28) for i, f in enumerate(fs)])

@sfx
def sting_cliffhanger():
    chord = mix(*[lowpass(tone(1.8, lambda t, f=f: f, lambda t: 0.5 * min(1, t / 0.01) * env_exp(t, 1.6), "saw"), 2000) for f in [261.6, 311.1, 370.0, 440.0]])
    return mix(chord, boom_soft(), [v * 0.4 for v in bell(1568, 1.6, 1.2, 0.3)])

@sfx
def sting_endcard():
    run = mix(*[delay(note(f, 0.25, 0.5), i * 0.1) for i, f in enumerate([659.25, 783.99, 987.77, 1318.5])])
    chord = mix(*[note(f, 1.0, 0.4) for f in [523.25, 659.25, 783.99, 1046.5]])
    return mix(run, delay(chord, 0.4), delay(bell(2637, 1.0, 3, 0.4), 0.4))

TRIM = {"rain_loop": 0.45, "wind": 0.5, "sizzle": 0.6, "footstep_soft": 0.7, "sneak_step": 0.7, "drum_roll": 0.8, "cymbal_hit": 0.8, "crash_big": 0.9, "thud": 0.6, "sting_fail_funny": 0.7}  # ambience and soft sounds sit a bit lower; thud and sting_fail_funny measured too loud

def active_rms(x):
    """RMS over the parts that are actually sounding (frames within ~14 dB of the loudest one): a short click and a long tone then get comparable levels"""
    fl = int(0.02 * SR)
    frames = [x[k:k + fl] for k in range(0, max(1, len(x) - fl + 1), fl)]
    rs = [rms_of(f) for f in frames]
    top = max(rs)
    # (no zip() here: one of the sounds in this file is called zip and shadows Python's)
    return rms_of([v for k in range(len(frames)) if rs[k] > 0.2 * top for v in frames[k]])

def finish(name, x, peak=0.7, target=0.13, max_rms=0.22):
    """1) bass-heavy sounds get harmonics a small speaker can play (dsp.small_speaker);
    2) every sound gets about the same loudness AS A SMALL SPEAKER PLAYS IT (active RMS of the part above 300 Hz = 0.13), but never above peak 0.7
       or a total RMS of 0.22 (steady tones sound far louder than clicks with the same peak); TRIM lowers ambience and soft sounds."""
    x = small_speaker(x, SR, loop=False, split=360, hcut=600, htimes=2, drive=2.5, keep=0.15)
    fade = n(0.004)
    for i in range(min(fade, len(x))): x[i] *= i / fade; x[-1 - i] *= i / fade
    m = max(abs(v) for v in x) or 1
    heard = active_rms(hp_steep(x, 300, SR, False, 2))
    g = min(peak / m, target / heard, max_rms / rms_of(x)) * TRIM.get(name, 1.0)
    return [v * g for v in x]

def write(name, x, outdir):
    with wave.open(os.path.join(outdir, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32767)) for v in x))

if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sfx")
    os.makedirs(out, exist_ok=True)
    want = sys.argv[1:] or list(SOUNDS)
    for name in want:
        if name not in SOUNDS: print("unknown sound:", name, "| available:", ", ".join(SOUNDS)); continue
        write(name, finish(name, SOUNDS[name]()), out); print("wrote", name + ".wav")
