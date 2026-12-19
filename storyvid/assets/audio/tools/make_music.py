#!/usr/bin/env python3
"""aiai: procedural background music (pure Python, no packages needed). ORIGINAL little tunes, each one loops seamlessly.
Usage: python3 make_music.py                      -> writes ../music/NAME.wav for every track
       python3 make_music.py home_cozy            -> only that one
The app repeats a track until its scene (or the next music cue) ends, quietly under the voice (app/src/mix.ts).
"""
import math, random, struct, sys, wave, os
from dsp import small_speaker  # shared with make_sfx.py: makes bass audible on small speakers
SR = 22050
random.seed(11)  # same output every run

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

class Track:
    """A loop of `bars` bars of 4 beats. Anything that rings past the end wraps round to the start, so the loop has no click."""
    def __init__(self, bpm, bars):
        self.spb = 60.0 / bpm
        self.length = int(SR * self.spb * 4 * bars)
        self.buf = [0.0] * self.length
    def add(self, beat, samples, gain=1.0):
        i0, L = int(beat * self.spb * SR), self.length
        for k, v in enumerate(samples):
            self.buf[(i0 + k) % L] += v * gain
    def note(self, beat, midi, dur_beats, voice, gain=1.0):
        self.add(beat, voice(hz(midi), dur_beats * self.spb), gain)
    def drone(self, freq, gain):
        cycles = max(1, round(freq * self.length / SR))      # a whole number of cycles in the loop
        f = cycles * SR / self.length
        for i in range(self.length):
            self.buf[i] += gain * math.sin(2 * math.pi * f * i / SR)

# ---- voices: (frequency, length in seconds) -> samples ----
def pluck(f, d, k=7.0, tail=0.4):
    out = []
    for i in range(int((d + tail) * SR)):
        t = i / SR; ph = 2 * math.pi * f * t
        s = math.sin(ph) * 0.7 + math.sin(2 * ph) * 0.2 * math.exp(-t * 12) + math.sin(3 * ph) * 0.08
        out.append(s * min(1.0, t / 0.004) * math.exp(-t * k))
    return out

def gated(f, d, k=3.0, shape="sine", tail=0.15):
    out = []
    for i in range(int((d + tail) * SR)):
        t = i / SR; ph = 2 * math.pi * f * t
        s = math.sin(ph) if shape == "sine" else 2 / math.pi * math.asin(math.sin(ph))
        a = min(1.0, t / 0.008) * math.exp(-t * k) * (1.0 if t < d else math.exp(-(t - d) * 40))
        out.append(s * a)
    return out

def bellv(f, d, k=2.2, tail=1.0):
    out = []
    for i in range(int((d + tail) * SR)):
        t = i / SR; ph = 2 * math.pi * f * t
        s = math.sin(ph) + 0.25 * math.sin(2 * ph) * math.exp(-t * 4) + 0.12 * math.sin(3 * ph) * math.exp(-t * 7)
        out.append(s * min(1.0, t / 0.006) * math.exp(-t * k))
    return out

def marimba(f, d, k=6.0, tail=0.35):
    """wooden bar: the fundamental plus a partial at 4x (real marimba bars are tuned that way) that dies fast = the warm 'tock'."""
    out = []
    for i in range(int((d + tail) * SR)):
        t = i / SR; ph = 2 * math.pi * f * t
        s = math.sin(ph) + 0.3 * math.sin(4 * ph) * math.exp(-t * 22)
        if f * 10 < 9000: s += 0.06 * math.sin(10 * ph) * math.exp(-t * 50)  # the 10x partial would fold back (alias) above half the sample rate
        out.append(s * min(1.0, t / 0.003) * math.exp(-t * k))
    return out

def tick(f, d):
    return [random.uniform(-1, 1) * math.exp(-(i / SR) * 160) for i in range(int(0.05 * SR))]

ROOT = {"C": 48, "Am": 45, "F": 41, "G": 43, "Em": 40}
CHORD = {"C": [60, 64, 67], "Am": [57, 60, 64], "F": [60, 65, 69], "G": [59, 62, 67], "Em": [59, 64, 67]}
TRACKS = {}
def track(f): TRACKS[f.__name__] = f; return f

@track
def home_cozy():
    """80 bpm, C major, warm and slow: soft bass, a rolling pluck arpeggio and a small bell tune."""
    T = Track(80, 8)
    chords = ["C", "Am", "F", "G", "C", "Em", "F", "G"]
    tune = [  # per bar: (beat in bar, midi, beats)
        [(0, 76, 1.5), (1.5, 74, 0.5), (2, 72, 2)], [(0, 76, 1), (1, 79, 1), (2, 76, 2)],
        [(0, 81, 1.5), (1.5, 79, 0.5), (2, 76, 2)], [(0, 74, 1), (1, 76, 1), (2, 74, 1), (3, 72, 1)],
        [(0, 72, 1), (1, 76, 1), (2, 79, 2)], [(0, 79, 1.5), (1.5, 76, 0.5), (2, 74, 2)],
        [(0, 77, 1), (1, 76, 1), (2, 74, 1), (3, 72, 1)], [(0, 74, 2), (2, 71, 2)],
    ]
    for bar, c in enumerate(chords):
        b = bar * 4
        T.note(b, ROOT[c], 1.5, lambda f, d: gated(f, d, 2.5), 0.5)
        T.note(b + 2, ROOT[c] + 7, 1.0, lambda f, d: gated(f, d, 2.5), 0.4)
        for j in range(8):
            m = CHORD[c][[0, 1, 2, 1][j % 4]] + (12 if j in (3, 7) else 0)
            T.note(b + j * 0.5, m, 0.5, lambda f, d: marimba(f, d, 7.0), 0.16)
        for (bt, m, d) in tune[bar]:
            T.note(b + bt, m, d, lambda f, dd: bellv(f, dd), 0.2)
    return T.buf

@track
def street_bouncy():
    """112 bpm, C major, hopping: staccato bass, off-beat chord stabs, a playful pluck tune and tiny ticks."""
    T = Track(112, 8)
    chords = ["C", "F", "C", "G", "C", "F", "G", "C"]
    tune = [
        [(0, 72, .5), (.5, 76, .5), (1, 79, .5), (1.5, 76, .5), (2, 72, .5), (2.5, 76, .5), (3, 79, 1)],
        [(0, 77, .5), (.5, 81, .5), (1, 81, .5), (1.5, 77, .5), (2, 72, .5), (2.5, 77, .5), (3, 81, 1)],
        [(0, 76, .5), (.5, 79, .5), (1, 84, 1), (2, 79, .5), (2.5, 76, .5), (3, 72, 1)],
        [(0, 74, .5), (.5, 79, .5), (1, 83, .5), (1.5, 79, .5), (2, 74, .5), (2.5, 79, .5), (3, 83, 1)],
        [(0, 72, .5), (.5, 76, .5), (1, 79, .5), (1.5, 76, .5), (2, 72, .5), (2.5, 76, .5), (3, 79, 1)],
        [(0, 77, .5), (.5, 81, .5), (1, 81, .5), (1.5, 77, .5), (2, 72, .5), (2.5, 77, .5), (3, 81, 1)],
        [(0, 74, .5), (.5, 77, .5), (1, 79, 1), (2, 77, .5), (2.5, 74, .5), (3, 71, 1)],
        [(0, 72, 2), (2, 67, 1), (3, 72, 1)],
    ]
    for bar, c in enumerate(chords):
        b = bar * 4
        for k, off in enumerate([0, 7, 0, 7]):
            T.note(b + k, ROOT[c] + off, 0.4, lambda f, d: gated(f, d, 9.0, "tri"), 0.45)
        for bt in (1.5, 3.5):
            for m in CHORD[c]:
                T.note(b + bt, m, 0.25, lambda f, d: gated(f, d, 14.0, "tri"), 0.07)
        for j in range(8):
            T.add(b + j * 0.5 + 0.0, tick(0, 0), 0.05 if j % 2 else 0.025)
        for (bt, m, d) in tune[bar]:
            T.note(b + bt, m, d, lambda f, dd: marimba(f, dd, 6.0, 0.25), 0.2)
    return T.buf

@track
def sneaky_tension():
    """92 bpm, A minor, creeping: tip-toe pizzicato bass, a low hum and a few high plucks (a tritone, to feel uneasy)."""
    T = Track(92, 8)
    bass = [  # per bar: (beat, midi)
        [(0, 45), (1.5, 45), (2, 48), (3.5, 47)], [(0, 45), (1.5, 45), (2, 44), (3.5, 45)],
        [(0, 45), (1.5, 45), (2, 48), (3.5, 47)], [(0, 45), (1.5, 45), (2, 44), (3.5, 45)],
        [(0, 46), (1.5, 46), (2, 49), (3.5, 48)], [(0, 46), (1.5, 46), (2, 45), (3.5, 46)],
        [(0, 45), (1.5, 45), (2, 48), (3.5, 47)], [(0, 44), (1.5, 44), (3, 45)],
    ]
    high = [(1, 3, 81), (3, 2.5, 80), (5, 3, 82), (7, 3.5, 76)]  # (bar, beat, midi)
    for bar, notes in enumerate(bass):
        for (bt, m) in notes:
            T.note(bar * 4 + bt, m + 24, 0.3, lambda f, d: gated(f, d, 11.0, "tri"), 0.55)  # two octaves up (~420-550 Hz): small speakers can play it
        T.note(bar * 4 + 1, 69, 0.2, lambda f, d: pluck(f, d, 16.0, 0.15), 0.12)  # a faint tick-tock
        T.note(bar * 4 + 3, 69, 0.2, lambda f, d: pluck(f, d, 16.0, 0.15), 0.1)
    for (bar, bt, m) in high:
        T.note(bar * 4 + bt, m, 0.4, lambda f, d: pluck(f, d, 5.0, 0.8), 0.3)
    T.drone(110.0, 0.05)
    return T.buf

ROOT["Dm"] = 38; CHORD["Dm"] = [57, 62, 65]

@track
def shop_quirky():
    """104 bpm, C major, quirky: hopping bass, off-beat stabs, bouncy marimba-like plucks with little chromatic slides."""
    T = Track(104, 8)
    chords = ["C", "Am", "Dm", "G", "C", "Am", "F", "G"]
    tune = [  # per bar: (beat in bar, midi, beats)
        [(0, 72, .5), (.5, 73, .25), (.75, 74, .25), (1, 76, 1), (2.5, 72, .5), (3, 67, 1)],
        [(0, 69, .5), (.5, 72, .5), (1, 76, .5), (1.5, 75, .5), (2, 76, 1), (3, 72, 1)],
        [(0, 74, .5), (.5, 77, .5), (1, 81, 1), (2, 77, .5), (2.5, 74, .5), (3, 72, 1)],
        [(0, 71, .5), (.5, 74, .5), (1, 79, 1), (2.5, 78, .25), (2.75, 79, .25), (3, 71, 1)],
        [(0, 72, .5), (.5, 73, .25), (.75, 74, .25), (1, 76, 1), (2.5, 79, .5), (3, 76, 1)],
        [(0, 69, .5), (.5, 72, .5), (1, 81, 1), (2, 79, .5), (2.5, 76, .5), (3, 72, 1)],
        [(0, 77, .5), (.5, 76, .5), (1, 74, .5), (1.5, 72, .5), (2, 69, 1), (3, 72, 1)],
        [(0, 74, 1), (1, 71, .5), (1.5, 74, .5), (2, 72, 2)],
    ]
    for bar, c in enumerate(chords):
        b = bar * 4
        for bt, off in ((0, 0), (1.5, 7), (2, 0), (3.5, 7)):
            T.note(b + bt, ROOT[c] + off, 0.3, lambda f, d: gated(f, d, 10.0, "tri"), 0.5)
        for bt in (1, 3):
            for m in CHORD[c]:
                T.note(b + bt, m, 0.2, lambda f, d: pluck(f, d, 14.0, 0.15), 0.07)
        for (bt, m, d) in tune[bar]:
            T.note(b + bt, m, d, lambda f, dd: marimba(f, dd, 8.0, 0.3), 0.22)
            T.note(b + bt, m + 12, d, lambda f, dd: bellv(f, dd, 5.0, 0.4), 0.04)
    return T.buf

@track
def adventure_map():
    """120 bpm, C major, marching: bass on 1 and 3, strummed eighths and a bold tune that climbs."""
    T = Track(120, 8)
    chords = ["C", "G", "Am", "F", "C", "G", "F", "C"]
    tune = [
        [(0, 67, 1), (1, 72, 1), (2, 76, 1.5), (3.5, 74, .5)], [(0, 71, 1), (1, 74, 1), (2, 79, 2)],
        [(0, 69, 1), (1, 72, 1), (2, 76, 1.5), (3.5, 72, .5)], [(0, 77, 1.5), (1.5, 76, .5), (2, 74, 1), (3, 72, 1)],
        [(0, 72, 1), (1, 76, 1), (2, 79, 1.5), (3.5, 81, .5)], [(0, 83, 1.5), (1.5, 81, .5), (2, 79, 2)],
        [(0, 81, 1), (1, 77, 1), (2, 79, 1), (3, 77, 1)], [(0, 76, 2), (2, 72, 2)],
    ]
    for bar, c in enumerate(chords):
        b = bar * 4
        T.note(b, ROOT[c], 0.8, lambda f, d: gated(f, d, 5.0, "tri"), 0.55)
        T.note(b + 2, ROOT[c] + 7, 0.8, lambda f, d: gated(f, d, 5.0, "tri"), 0.45)
        for j in range(8):
            m = CHORD[c][[0, 1, 2, 1][j % 4]]
            T.note(b + j * 0.5, m, 0.4, lambda f, d: pluck(f, d, 9.0, 0.2), 0.11 if j % 2 == 0 else 0.07)
        for (bt, m, d) in tune[bar]:
            T.note(b + bt, m, d, lambda f, dd: marimba(f, dd, 3.5, 0.5), 0.2)
            T.note(b + bt, m, d, lambda f, dd: bellv(f, dd, 3.0, 0.5), 0.1)
    return T.buf

@track
def sad_soft():
    """66 bpm, A minor, slow and tender: a soft held bass, slow arpeggios and a sparse falling bell tune."""
    T = Track(66, 8)
    chords = ["Am", "F", "C", "G", "Am", "F", "G", "Em"]
    tune = [
        [(0, 76, 2), (2, 72, 2)], [(0, 77, 2), (2, 74, 1), (3, 72, 1)],
        [(0, 76, 2), (2, 79, 2)], [(0, 74, 3), (3, 71, 1)],
        [(0, 72, 2), (2, 69, 2)], [(0, 72, 1), (1, 74, 1), (2, 77, 2)],
        [(0, 74, 2), (2, 71, 2)], [(0, 71, 4)],
    ]
    for bar, c in enumerate(chords):
        b = bar * 4
        T.note(b, ROOT[c], 3.5, lambda f, d: gated(f, d, 1.2), 0.5)
        for j in range(4):
            T.note(b + j, CHORD[c][[0, 2, 1, 2][j]], 1.0, lambda f, d: pluck(f, d, 3.0, 0.6), 0.13)
        for (bt, m, d) in tune[bar]:
            T.note(b + bt, m, d, lambda f, dd: bellv(f, dd, 1.4, 1.2), 0.22)
    return T.buf

@track
def triumph():
    """100 bpm, C major, fanfare: big chord hits on 1 and 3, a rising bell-and-pluck tune and a bouncy bass."""
    T = Track(100, 8)
    chords = ["C", "F", "G", "C", "C", "F", "G", "C"]
    tune = [
        [(0, 72, .5), (.5, 76, .5), (1, 79, 1), (2, 84, 2)], [(0, 81, .5), (.5, 84, .5), (1, 81, 1), (2, 77, 2)],
        [(0, 79, .5), (.5, 83, .5), (1, 86, 1), (2, 83, 2)], [(0, 84, 1), (1, 79, 1), (2, 84, 2)],
        [(0, 76, .5), (.5, 79, .5), (1, 84, 1), (2, 88, 2)], [(0, 89, .5), (.5, 88, .5), (1, 84, 1), (2, 81, 2)],
        [(0, 83, .5), (.5, 86, .5), (1, 91, 1), (2, 86, 2)], [(0, 84, 2), (2, 72, 2)],
    ]
    for bar, c in enumerate(chords):
        b = bar * 4
        for bt in (0, 2):
            for m in CHORD[c]:
                T.note(b + bt, m, 0.9, lambda f, d: gated(f, d, 3.0, "tri"), 0.14)
            T.note(b + bt, ROOT[c], 0.9, lambda f, d: gated(f, d, 3.5, "tri"), 0.5)
        for bt in (1, 3):
            T.note(b + bt, ROOT[c] + 7, 0.3, lambda f, d: gated(f, d, 9.0, "tri"), 0.35)
        for (bt, m, d) in tune[bar]:
            T.note(b + bt, m, d, lambda f, dd: pluck(f, dd, 3.0, 0.5), 0.2)
            T.note(b + bt, m, d, lambda f, dd: bellv(f, dd, 2.5, 0.6), 0.12)
    return T.buf

@track
def cliffhanger_drone():
    """70 bpm, A minor, dark: two pairs of slightly out-of-tune drones that beat against each other, a slow heartbeat thump and a rare cold high bell."""
    T = Track(70, 8)
    for f, g in ((110.0, 0.2), (111.0, 0.18), (220.0, 0.25), (222.4, 0.22), (330.0, 0.25), (331.6, 0.2), (440.0, 0.1)):
        T.drone(f, g)
    for bar in range(8):
        b = bar * 4
        T.note(b, 45, 0.5, lambda f, d: gated(f, d, 7.0, "tri"), 0.9)         # a low thump ...
        T.note(b + 0.6, 45, 0.5, lambda f, d: gated(f, d, 8.0, "tri"), 0.55)  # ... and its echo: a heartbeat
    for (bar, bt, m) in [(1, 2, 81), (3, 3, 80), (5, 1, 69), (7, 2, 80)]:
        T.note(bar * 4 + bt, m, 0.5, lambda f, d: bellv(f, d, 1.8, 1.6), 0.1)
    return T.buf

def room(x):
    """a tiny cosy room: three quiet early echoes, taken round the loop end so the loop still has no click."""
    L = len(x); y = list(x)
    for sec, g in ((0.031, 0.28), (0.047, 0.2), (0.073, 0.14)):
        d = int(sec * SR)
        for i in range(L): y[i] += g * x[(i - d) % L]
    return y

def write(name, x, outdir):
    x = small_speaker(room(x), SR, loop=True)
    m = max(abs(v) for v in x) or 1
    rms = (sum(v * v for v in x) / len(x)) ** 0.5 or 1
    g = min(0.8 / m, 0.15 / rms)   # peak 0.8, but steady drones must not be louder than the tunes
    x = [v * g for v in x]
    with wave.open(os.path.join(outdir, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32767)) for v in x))

if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "music")
    os.makedirs(out, exist_ok=True)
    want = sys.argv[1:] or list(TRACKS)
    for name in want:
        if name not in TRACKS: print("unknown track:", name, "| available:", ", ".join(TRACKS)); continue
        write(name, TRACKS[name](), out); print("wrote", name + ".wav")
