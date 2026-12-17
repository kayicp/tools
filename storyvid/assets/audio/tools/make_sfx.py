#!/usr/bin/env python3
"""aiai: procedural SFX generator (pure Python, no packages needed).
Usage: python3 make_sfx.py            -> writes ../sfx/NAME.wav
       python3 make_sfx.py pop boing  -> only those
"""
import math, random, struct, sys, wave, os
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
        else: s = math.sin(ph)
        out.append(s * amp_fn(t))
    return out

def noise_bp(dur, center_fn, q, amp_fn):
    """noise through a state-variable band-pass whose centre frequency moves"""
    out, low, band = [], 0.0, 0.0
    for i in range(n(dur)):
        t = i / SR
        f = 2 * math.sin(math.pi * min(center_fn(t), SR / 6) / SR)
        x = random.uniform(-1, 1)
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
    a = tone(0.35, lambda t: 40 + 70 * math.exp(-t * 25), lambda t: env_exp(t, 12))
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
    a = tone(0.45, lambda t: 110, lambda t: 0.5 * min(1, t / 0.01) * (1 if t < 0.38 else (0.45 - t) / 0.07), "square")
    b = tone(0.45, lambda t: 117, lambda t: 0.5 * min(1, t / 0.01) * (1 if t < 0.38 else (0.45 - t) / 0.07), "square")
    return lowpass(mix(a, b), 900)

def finish(x, peak=0.7):
    fade = n(0.004)
    for i in range(min(fade, len(x))): x[i] *= i / fade; x[-1 - i] *= i / fade
    m = max(abs(v) for v in x) or 1
    return [v * peak / m for v in x]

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
        write(name, finish(SOUNDS[name]()), out); print("wrote", name + ".wav")
