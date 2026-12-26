#!/usr/bin/env python3
"""storyvid: background music. ORIGINAL tunes, every tone generated HERE in code (no soundfont, no fluidsynth).
THE SOUND (creator 2026-12-26: "instruments dirty, too loud"): as plain and quiet as possible. Almost pure sine tones, a small tune on top and
one gentle layer under it (a low note, then two soft chord notes). No drums, no echo, no pad, nothing below ~170 Hz (laptop speakers rattle there).
Loudness is MUSIC_LUFS in dsp.py. Do not add layers to make it "richer": richer was what sounded dirty.
Usage: python3 make_music.py [name ...]   -> writes ../music/NAME.wav      python3 make_music.py --stats -> no audio
Chords: one per bar. Melody: bars split by "|", tokens "note/beats" (C4 = middle C, r = rest), each bar 4 beats."""
import os, re, sys
import numpy as np
from dsp import SR, PEAK, MUSIC_LUFS, hp, lp, lufs, lufs_ffmpeg, write_wav

PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
ACC = {"#": 1, "b": -1, "": 0}
QUAL = {"": [0, 4, 7], "6": [0, 4, 7], "maj7": [0, 4, 7], "m": [0, 3, 7], "m6": [0, 3, 7], "m7": [0, 3, 7], "7": [0, 4, 7]}
TRACKS = {}
def track(f): TRACKS[f.__name__] = f; return f

# name: (partials [(multiple of the pitch, loudness, fade time s)], attack s, release s, vibrato depth in semitones, melody loudness)
INSTRUMENTS = {
    "marimba":  ([(1, 1.0, .30), (2, .05, .10)], .008, .08, 0, .40),
    "vibes":    ([(1, 1.0, .55), (2, .05, .20)], .012, .10, 0, .36),
    "musicbox": ([(1, 1.0, .45), (3, .03, .08)], .008, .10, 0, .36),
    "keys":     ([(1, 1.0, .55), (2, .07, .20)], .012, .10, 0, .36),
    "whistle":  ([(1, 1.0, 9.0)], .050, .10, .10, .20),
    "clarinet": ([(1, 1.0, 9.0), (3, .05, 9.0)], .040, .09, 0, .20),
    "soft":     ([(1, 1.0, .28)], .012, .08, 0, 0),   # everything under the tune
}

def tone(kind, midi, dur):
    """one note: dur = how long it is held, in seconds; returns mono samples (starts and ends at zero: no clicks)"""
    partials, attack, release, vib, _ = INSTRUMENTS[kind]
    f0 = 440.0 * 2 ** ((midi - 69) / 12)
    n = int((dur + release) * SR); t = np.arange(n) / SR
    pitch = f0 * 2 ** (vib / 12 * np.sin(2 * np.pi * 5.0 * t) * np.clip((t - .2) / .3, 0, 1)) if vib else np.full(n, f0)
    phase = 2 * np.pi * np.cumsum(pitch) / SR
    y = sum(a * np.exp(-t / tau) * np.sin(m * phase) for m, a, tau in partials)
    a, r = max(1, int(attack * SR)), max(1, int(release * SR))
    env = np.ones(n)
    env[:a] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    env[-r:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(1, r + 1) / r)
    return y * env

def parse(sym):
    m = re.fullmatch(r"([A-G])([#b]?)(.*)", sym)
    return (PC[m[1]] + ACC[m[2]]) % 12, QUAL[m[3]]
def notes(bar):
    t = 0.0
    for tk in bar.split():
        n, d = tk.split("/"); d = float(d)
        if n != "r":
            m = re.fullmatch(r"([A-G])([#b]?)(\d)", n)
            yield t, 12 * (int(m[3]) + 1) + PC[m[1]] + ACC[m[2]], d
        t += d
    assert abs(t - 4) < 1e-6, f"melody bar '{bar}' adds up to {t} beats"

class Tune:
    def __init__(self, bpm, chords, melody, *, lead, slow=False, swing=0.0, legato=.9):
        self.bpm, self.lead, self.slow, self.swing, self.legato = bpm, lead, slow, swing, legato
        self.chords = chords.split(); self.melody = [b.strip() for b in melody.split("|")]
        assert len(self.chords) == len(self.melody), f"{len(self.chords)} chords but {len(self.melody)} melody bars"
    def seconds(self): return len(self.chords) * 4 * 60.0 / self.bpm

    def render(self):
        beat = 60.0 / self.bpm
        total = int(round(self.seconds() * SR))
        out = np.zeros(total)

        def play(kind, midi, at_beat, beats, vol):
            if abs(at_beat % 1 - .5) < 1e-6: at_beat += self.swing   # the off-beat comes late: that is the bounce
            y = tone(kind, midi, beats * beat) * vol
            start = int(round(at_beat * beat * SR)) % total
            np.add.at(out, (start + np.arange(len(y))) % total, y)   # a tail past the end continues at the start: seamless loop

        for b, sym in enumerate(self.chords):
            root, iv = parse(sym)
            low = 55 + ((root - 55) % 12)                              # G3..F#4
            other = low + 7 if low <= 59 else low - 5                  # the fifth, kept in the same range
            chord = [57 + ((root + i - 57) % 12) for i in iv[1:3]]     # third + fifth only: no clashing notes
            for at, what in ([(0, "low"), (2, "chord")] if self.slow else [(0, "low"), (1, "chord"), (2, "other"), (3, "chord")]):
                if what == "chord":
                    for m in chord: play("soft", m, b * 4 + at, .5, .06)
                else:
                    play("soft", low if what == "low" else other, b * 4 + at, .7, .15)
            vol = INSTRUMENTS[self.lead][4]
            for at, m, d in notes(self.melody[b]):
                play(self.lead, m, b * 4 + at, d * self.legato, vol * (1.0 if at in (0, 2) else .88))
        return np.stack([out, out], axis=1)

@track
def cozy_slow():
    """soft keys, a slow swung stroll. Home, comfort."""
    return Tune(84, "F Dm Gm C7 F Dm Gm C7  Bb Am Gm C7 Bb C7 F F",
        "A4/1.5 C5/.5 A4/1 F4/1 | D4/1 F4/.5 A4/.5 F4/2 | Bb4/1.5 A4/.5 G4/1 D4/1 | E4/1 G4/1 C4/1 r/1 |"
        "A4/1.5 C5/.5 D5/1 C5/1 | A4/1 F4/.5 D4/.5 F4/2 | G4/1 Bb4/.5 D5/.5 C5/1 Bb4/1 | G4/2 E4/1 r/1 |"
        "D5/1 C5/.5 Bb4/.5 F4/2 | C5/1 A4/.5 G4/.5 E4/2 | Bb4/1 G4/.5 F4/.5 D4/1 G4/1 | E4/1 G4/1 Bb4/1 r/1 |"
        "D5/1.5 Bb4/.5 A4/1 F4/1 | G4/1 C5/1 Bb4/.5 G4/.5 E4/1 | F4/1 A4/1 D5/1 C5/1 | F4/2 r/2",
        lead="keys", swing=.10)

@track
def bouncy_happy():
    """a marimba tune that skips. Cheerful, out and about."""
    return Tune(112, "C Am Dm G7 C Am Dm G7  F Fm Em Am Dm G7 C C",
        "E4/.5 G4/.5 A4/.5 G4/.5 C5/1 r/1 | A4/.5 C5/.5 A4/.5 G4/.5 E4/1 r/1 | F4/.5 A4/.5 D5/.5 C5/.5 A4/1 F4/1 | G4/.5 B4/.5 D5/1 B4/.5 G4/.5 r/1 |"
        "E4/.5 G4/.5 A4/.5 G4/.5 E5/1 D5/.5 C5/.5 | A4/1 C5/.5 E5/.5 C5/1 r/1 | D5/.5 C5/.5 A4/.5 F4/.5 D4/1 F4/1 | G4/.5 A4/.5 B4/.5 D5/.5 G4/1 r/1 |"
        "A4/1 C5/.5 A4/.5 F4/1 A4/1 | Ab4/1 C5/.5 Ab4/.5 F4/2 | G4/.5 B4/.5 E5/1 D5/.5 B4/.5 G4/1 | A4/.5 C5/.5 E5/1 C5/1 r/1 |"
        "F4/.5 A4/.5 C5/.5 D5/.5 C5/.5 A4/.5 F4/1 | B4/.5 D5/.5 B4/.5 G4/.5 A4/1 B4/1 | C5/1 G4/.5 A4/.5 C5/1 E5/1 | C5/1 r/1 G4/.5 A4/.5 r/1",
        lead="marimba", swing=.13, legato=.8)

@track
def quirky_playful():
    """hollow clarinet hops. Silly moments, puzzling."""
    return Tune(104, "F D7 G7 C7 F D7 G7 C7  Bb Bm F D7 Gm C7 F F",
        "C4/.5 F4/.5 r/.5 A4/.5 C5/.5 r/.5 A4/1 | F#4/.5 A4/.5 r/.5 C5/.5 D5/.5 r/.5 r/1 | B4/.5 G4/.5 r/.5 D4/.5 F4/1 G4/1 | E4/.5 G4/.5 Bb4/.5 r/.5 C4/.5 r/1.5 |"
        "C4/.5 F4/.5 r/.5 A4/.5 D5/.5 r/.5 C5/1 | A4/.5 F#4/.5 r/.5 D4/.5 F#4/2 | G4/.5 B4/.5 D5/.5 r/.5 F5/1 D5/1 | C5/.5 Bb4/.5 G4/.5 E4/.5 r/2 |"
        "D5/1 Bb4/.5 F4/.5 D5/1 Bb4/1 | D5/1 B4/.5 F#4/.5 D4/2 | C4/.5 F4/.5 A4/.5 C5/.5 A4/1 F4/1 | F#4/.5 r/.5 A4/.5 r/.5 D4/1 r/1 |"
        "Bb4/.5 r/.5 D5/.5 r/.5 Bb4/.5 G4/.5 r/1 | C5/.5 r/.5 E4/.5 r/.5 G4/1 Bb4/1 | A4/.5 F4/.5 C4/.5 F4/.5 A4/1 G4/1 | F4/1 r/1 C4/.5 r/.5 F4/.5 r/.5",
        lead="clarinet", swing=.14, legato=.7)

@track
def sneaky_creeping():
    """short plucks with gaps. Sneaking, a plan."""
    return Tune(96, "Am Am Dm E7 Am F E7 Am  Dm Dm Am Am F E7 Am E7",
        "A4/.5 r/.5 C5/.5 r/.5 E5/.5 r/.5 r/1 | r/1 E4/.5 F#4/.5 A4/1 r/1 | D4/.5 r/.5 F4/.5 r/.5 A4/.5 r/.5 B4/.5 r/.5 | G#4/1 r/1 E4/.5 r/1.5 |"
        "A4/.5 r/.5 C5/.5 r/.5 E5/.5 D#5/.5 E5/.5 r/.5 | C5/1 A4/.5 r/.5 F4/1 r/1 | E4/.5 F4/.5 F#4/.5 G#4/.5 B4/1 r/1 | A4/1 r/3 |"
        "F4/.5 r/.5 A4/.5 r/.5 D5/1 r/1 | B4/.5 A4/.5 F4/.5 r/.5 D4/1 r/1 | E4/.5 r/.5 A4/.5 r/.5 C5/1 r/1 | F#4/.5 E4/.5 C4/.5 r/.5 E4/1 r/1 |"
        "F4/.5 r/.5 A4/.5 r/.5 C5/1 r/1 | D5/.5 r/.5 B4/.5 r/.5 G#4/1 r/1 | A4/.5 r/.5 E4/.5 r/.5 A4/.5 r/1.5 | r/2 G#4/.5 r/.5 B4/.5 r/.5",
        lead="marimba", swing=.12, legato=.6)

@track
def tender_sad():
    """a slow music box. Missing someone."""
    return Tune(70, "Am F C G Am F Dm E7  F C Dm Am F G C C",
        "E4/2 A4/1 B4/1 | C5/3 A4/1 | G4/2 E4/1 G4/1 | D4/3 r/1 | E4/2 C5/1 B4/1 | A4/3 E4/1 | F4/2 A4/1 D4/1 | E4/3 r/1 |"
        "A4/2 C5/1 E5/1 | E5/2 G4/2 | F4/1 A4/1 D5/1 C5/1 | B4/1 A4/3 | C5/2 A4/1 F4/1 | B4/2 D5/1 B4/1 | C5/3 G4/1 | E4/3 r/1",
        lead="musicbox", slow=True, legato=1.0)

@track
def hopeful_march():
    """a whistled tune climbing step by step. Setting off, a plan."""
    return Tune(104, "D Em F#m G D Em G A7  G A7 F#m Bm Em A7 D D",
        "D4/1 F#4/.5 A4/.5 A4/1 r/1 | E4/1 G4/.5 B4/.5 B4/1 r/1 | F#4/1 A4/.5 C#5/.5 C#5/1 A4/1 | B4/1.5 A4/.5 G4/1 r/1 |"
        "D4/1 F#4/.5 A4/.5 D5/1 A4/1 | B4/1 G4/.5 E4/.5 G4/2 | B4/1 D5/.5 B4/.5 G4/1 B4/1 | C#5/1.5 B4/.5 A4/1 r/1 |"
        "D5/1 B4/.5 G4/.5 B4/1 D5/1 | E5/1 C#5/.5 A4/.5 C#5/2 | C#5/1 A4/.5 F#4/.5 A4/1 C#5/1 | D5/1.5 B4/.5 F#4/2 |"
        "E4/.5 G4/.5 B4/1 D5/1 B4/1 | A4/.5 C#5/.5 E5/1 C#5/1 A4/1 | D5/1 A4/.5 B4/.5 A4/1 F#4/1 | D4/2 r/2",
        lead="whistle", swing=.10, legato=.85)

@track
def triumphant_bright():
    """a quick glad music box. A win, a party."""
    return Tune(120, "G Em C D7 G Em C D7  C D7 Bm Em C D7 G G",
        "D4/.5 G4/.5 B4/.5 D5/.5 B4/1 D5/1 | E5/1 D5/.5 B4/.5 G4/2 | C5/.5 E5/.5 C5/.5 G4/.5 E4/1 G4/1 | A4/.5 D5/.5 A4/.5 F#4/.5 A4/1 r/1 |"
        "D4/.5 G4/.5 B4/.5 D5/.5 E5/1 D5/1 | B4/1 G4/.5 E4/.5 G4/2 | E5/.5 D5/.5 C5/.5 G4/.5 C5/1 E5/1 | D5/1.5 C5/.5 A4/1 r/1 |"
        "G4/.5 C5/.5 E5/1 C5/.5 G4/.5 E5/1 | F#4/.5 A4/.5 D5/1 C5/.5 A4/.5 D5/1 | B4/.5 D5/.5 F#4/1 B4/1 D5/1 | E5/1 B4/.5 G4/.5 B4/2 |"
        "C5/.5 D5/.5 E5/.5 C5/.5 G4/1 C5/1 | A4/.5 B4/.5 C5/.5 A4/.5 F#4/1 A4/1 | B4/.5 D5/.5 G4/.5 B4/.5 D5/1 E5/1 | G4/1 r/1 D4/.5 G4/.5 r/1",
        lead="musicbox", swing=.11, legato=.85)

@track
def uneasy_drone():
    """a slow question on soft keys. A mystery."""
    return Tune(72, "Dm Dm Gm A7 Dm Bb A7 Dm  Gm Gm Dm Dm Bb A7 Dm A7",
        "r/2 A4/1 F4/1 | E4/1 F4/3 | r/2 D4/1 G4/1 | C#4/3 r/1 | r/2 A4/1 D5/1 | D5/1 Bb4/3 | r/1 G4/1 E4/2 | D4/3 r/1 |"
        "r/2 Bb4/1 G4/1 | D4/3 r/1 | r/2 F4/1 A4/1 | D5/2 A4/2 | r/2 F4/1 D4/1 | A4/3 r/1 | F4/1 E4/1 D4/2 | C#4/2 E4/2",
        lead="keys", slow=True, legato=.95)

def finish(x, out_path):
    """gentle filters (circular, so the loop seam stays clean), then ONE fixed gain to MUSIC_LUFS. Peaks are never reshaped."""
    x = hp(x, 130, 2, circular=True)
    x = lp(x, 5000, 2, circular=True)
    ceiling = PEAK / (np.abs(x).max() + 1e-12)
    g = min(10 ** ((MUSIC_LUFS - lufs(x, True)) / 20), ceiling)
    write_wav(out_path, x * g)
    real = lufs_ffmpeg(out_path)                  # second pass: correct the approximation with ffmpeg's own reading
    if real is not None and abs(real - MUSIC_LUFS) > 0.15:
        write_wav(out_path, x * min(g * 10 ** ((MUSIC_LUFS - real) / 20), ceiling))

if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "music")
    names = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--stats" in sys.argv:
        for n in (names or list(TRACKS)):
            s = TRACKS[n](); print(f"{n:20s} {len(s.chords):2d} bars {s.bpm:3d} bpm {s.seconds():5.1f} s")
        sys.exit()
    os.makedirs(out, exist_ok=True)
    if not names:   # full run: remove files of sounds that no longer exist
        for f in os.listdir(out):
            if f.endswith(".wav") and f[:-4] not in TRACKS: os.remove(os.path.join(out, f)); print("removed old", f)
    for name in (names or list(TRACKS)):
        if name not in TRACKS: print("unknown track:", name, "| available:", ", ".join(TRACKS)); continue
        finish(TRACKS[name]().render(), os.path.join(out, name + ".wav")); print("wrote", name + ".wav")
