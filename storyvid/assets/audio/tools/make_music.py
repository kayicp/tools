#!/usr/bin/env python3
"""storyvid: background music. ORIGINAL melodies (written here as notes), played by a General MIDI soundfont through fluidsynth (midi.py),
finished by dsp.py (small-speaker treatment, loudness). Each track loops seamlessly. Names say HOW THE MUSIC FEELS, not where it belongs.
Usage: python3 make_music.py              -> writes ../music/NAME.wav for every track
       python3 make_music.py cozy_slow    -> only that one
       python3 make_music.py --stats      -> no audio: note density per track
Needs: fluidsynth + a .sf2 (sudo apt install fluidsynth fluid-soundfont-gm) and numpy. Other soundfont: STORYVID_SF2=/path/file.sf2

WHERE THE STYLE COMES FROM (session 54, 2026-12-25): the creator's 5 reference files, measured (tempo, harmony, texture, loop length).
Only those traits are reused. No reference melody is copied. The instruments are the engineer's choice (they could not be identified).
  Pet Society shop    96 bpm, C, I-I-IV-IV, long held notes, no drums          -> cozy_slow
  Pet Society theme  120 bpm, C, I-V-vi, short bouncy notes, light drums       -> bouncy_happy
  Pet Society indoor 108 bpm, C minor/dorian, off-beat chord stabs, percussion -> quirky_playful, sneaky_creeping
  Pet Society fishing 116 bpm, a 2-bar idea that steps down, lots of space     -> tender_sad
  Restaurant City     120 bpm, 16 bars, I <-> bVI, held chords, then keys a third apart -> hopeful_march, triumphant_bright, uneasy_drone
HOW TO WRITE A TUNE: chords = bars separated by "|" ("C", or "F G7" for half a bar each). melody = bars separated by "|",
 tokens "note/beats" (C4 = middle C, r = rest); each bar adds up to 4 beats."""
import os, re, sys
from midi import Song, GM, DRUM

GM.update(epiano=4, organ=16)
PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
QUAL = {"": [0, 4, 7], "6": [0, 4, 7, 9], "maj7": [0, 4, 7, 11], "m7": [0, 3, 7, 10], "7": [0, 4, 7, 10], "m": [0, 3, 7]}
TRACKS = {}
def track(f): TRACKS[f.__name__] = f; return f
def pc(letter, acc): return (PC[letter] + {"#": 1, "b": -1, "": 0}[acc]) % 12
def chord(sym):
    m = re.fullmatch(r"([A-G])([#b]?)(.*)", sym)
    return pc(m[1], m[2]), QUAL[m[3]]
def parse_bar(bar):
    out, t = [], 0.0
    for tk in bar.split():
        n, du = tk.split("/"); du = float(du)
        if n != "r":
            m = re.fullmatch(r"([A-G])([#b]?)(\d)", n)
            out.append((t, 12 * (int(m[3]) + 1) + PC[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]] - 12, du))   # -12: the references keep their melody around the middle-C octave; ours sat one higher and pushed forward
        t += du
    assert abs(t - 4) < 1e-6, f"melody bar '{bar}' adds up to {t} beats"
    return out

# chord patterns inside one bar: (beat, length, loudness). "roll" walks through the chord in eighth notes.
COMP = {"hold": [(0, 3.9, 36)], "pulse": [(0, 1.8, 40), (2, 1.8, 34)], "off": [(.5, .25, 46), (1.5, .25, 50), (2.5, .25, 46), (3.5, .25, 50)],
        "stab": [(1, .3, 48), (2.5, .25, 38), (3, .3, 48)]}
# bass patterns: (beat, length, which note: 0 root, 2 the chord's fifth, loudness)
BASS = {"held": [(0, 1.9, 0, 82), (2, 1.9, 2, 66)], "bounce": [(0, .7, 0, 86), (1.5, .4, 2, 62), (2, .7, 2, 74), (3.5, .4, 0, 58)],
        "one": [(0, 2.5, 0, 80), (3, .8, 2, 56)], "pedal": [(0, 3.8, 0, 72)], "tiptoe": [(0, .35, 0, 84), (1.5, .3, 2, 54), (2.5, .35, 0, 68)]}

def build(bpm, chords, tune, *, lead, comp, style, bass_style, second=None, drums=None, bass_vol=108, pad=None, swing=0.0, legato=.95, seed=1, vel=74, reverb=45):
    """A-section is bars 1-8, B-section bars 9-16; the second instrument joins the long notes in B. Bass is loud on purpose: the references are bass-led."""
    chords = [b.split() for b in chords.split("|")]; tune = [b.strip() for b in tune.split("|")]
    assert len(chords) == len(tune), f"{len(chords)} chord bars but {len(tune)} melody bars"
    n = len(chords); s = Song(bpm, bars=n, seed=seed)
    vel = int(vel * .85)   # melody sits IN the bed, not on top of it (creator 2026-12-25: "too invasive")
    s.instrument(0, GM[lead], 78, 60, 28, 15)
    s.instrument(1, GM[comp], 66, 80, 35, 20)
    s.instrument(2, GM["acoustic_bass"], bass_vol, 64, 15)
    if second: s.instrument(4, GM[second], 58, 44, reverb, 20)
    if pad: s.instrument(3, GM[pad], 40, 64, 60, 30)
    if drums: s.instrument(9, 40, 54, 64, 20)
    sw = lambda t: swing if abs(t % 1 - .5) < 1e-6 else 0.0
    for b in range(n):
        half = 4 / len(chords[b])
        for k, sym in enumerate(chords[b]):
            r, iv = chord(sym); t0 = b * 4 + k * half
            v = sorted({55 + ((r + i - 55) % 12) for i in iv}); root = 40 + ((r - 40) % 12); fifth = root + (7 if root < 45 else -5)
            for bt, du, which, ve in BASS[bass_style]:
                if bt < half: s.note(2, t0 + bt + sw(bt), min(du, half - bt), fifth if which else root, ve, .006)
            if pad:
                for m in v: s.note(3, t0, half - .05, m, 30)
            if style == "roll":
                for j in range(int(half * 2)): s.note(1, t0 + j * .5 + sw(j * .5), .9, v[[0, 1, 2, 1][j % 4] % len(v)], 34 + (8 if j % 4 == 0 else 0), .006)
            elif style == "spread":      # three harp notes one after another, then one more late in the half bar: moving, but with air around it
                for bt, j, ve in ((0, 0, 42), (.5, 1, 36), (1, 2, 36), (2.5, 1, 30)):
                    if bt < half: s.note(1, t0 + bt, 1.5, v[j % len(v)], ve, .012)
            else:
                for bt, du, ve in COMP[style]:
                    if bt < half:
                        for m in v: s.note(1, t0 + bt + sw(bt), min(du, half - bt), m, ve, .006)
        for t, m, du in parse_bar(tune[b]):
            s.note(0, b * 4 + t + sw(t), du * legato, m, vel, .008)
            if second and b >= n // 2 and du >= 1.5: s.note(4, b * 4 + t + sw(t), du * .9, m - 12, vel - 22, .008)
        hit = lambda t, what, ve: s.note(9, b * 4 + t + sw(t), .1, DRUM[what], ve, .006)
        if drums == "light":
            for t in (1, 3): hit(t, "side_stick", 30)
            for j in range(8): hit(j * .5, "maracas", 26 if j % 2 == 0 else 18)
            hit(0, "bass_drum", 40)
        if drums == "bongos":
            for t, what, ve in ((0, "bass_drum", 42), (.5, "hi_woodblock", 16), (1, "side_stick", 34), (1.5, "low_bongo", 32), (2, "bass_drum", 34), (2.5, "hi_bongo", 30), (3, "side_stick", 34), (3.5, "lo_woodblock", 16)):
                hit(t, what, ve)
        if drums == "soft":
            hit(0, "bass_drum", 34); hit(2, "pedal_hat", 24)
    return s

@track
def cozy_slow():
    """held vibraphone over rolling electric piano, no drums. Home, comfort, a lazy afternoon."""
    return build(96, "C|C|F|F|C|C|F|G7|C|C|F|F|Am|Em|F|G7",
        "E5/3 D5/1 | C5/4 | A4/2.5 C5/1.5 | F5/2 E5/1 C5/1 | G5/3 E5/1 | D5/1 E5/3 | F5/2 A5/2 | G5/3 r/1 |"
        "E5/1.5 G5/1.5 C6/1 | B5/1 G5/3 | A5/1.5 F5/1.5 C5/1 | D5/1 C5/3 | E5/2 C5/2 | B4/1.5 D5/1.5 G5/1 | A5/2 F5/1 D5/1 | D5/3 r/1",
        lead="vibraphone", comp="epiano", style="roll", bass_style="held", bass_vol=76, second="flute", legato=1.0, seed=31, vel=70)

@track
def bouncy_happy():
    """marimba and plucked strings, light drums. Cheerful, out and about."""
    return build(120, "C G|C|Am|Am|C Em|C|Am Em|Am|Am7|Fmaj7|D7 Am|Dm7 D7|C G|G|C|C",
        "E5/.5 G5/.5 r/.5 C5/.5 D5/1 B4/1 | C5/.5 r/.5 E5/.5 G5/.5 E5/1 C5/1 | A4/.5 C5/.5 E5/1 r/.5 A5/.5 G5/1 | E5/1 r/1 C5/.5 D5/.5 E5/1 |"
        "G5/.5 E5/.5 r/.5 C5/.5 B4/.5 E5/.5 G5/1 | E5/.5 r/.5 C5/.5 E5/.5 G5/2 | A5/1 E5/1 G5/.5 E5/.5 B4/1 | A4/2 r/2 |"
        "C5/1 E5/.5 G5/1.5 E5/1 | F5/1 A5/.5 C6/1.5 A5/1 | F#5/.5 A5/.5 r/.5 D5/.5 C5/1 E5/1 | F5/1 D5/1 F#5/1 A5/1 |"
        "G5/.5 E5/.5 C5/1 D5/.5 B4/.5 G4/1 | B4/.5 D5/.5 G5/1 r/.5 F5/.5 D5/1 | E5/.5 r/.5 G5/.5 r/.5 C6/2 | C5/1 r/3",
        lead="marimba", comp="pizzicato", style="off", bass_style="bounce", second="clarinet", drums="light", swing=.08, legato=.6, seed=32, vel=80)

@track
def quirky_playful():
    """vibraphone over guitar stabs and bongos, C minor with a sideways step. Silly moments, browsing, busy places."""
    return build(108, "Cm|F7|Cm|Ebmaj7 F|Cm|Bb|Gm|G7|Ab|Ab7|C|Ebm F|C|Ebm F|Cm|G7",
        "G4/.5 C5/.5 r/.5 Eb5/.5 D5/.5 r/.5 C5/1 | A4/.5 C5/.5 r/.5 Eb5/.5 F5/2 | G5/.5 r/.5 Eb5/.5 r/.5 C5/.5 D5/.5 Eb5/1 | G5/1 Bb5/1 A5/1 r/1 |"
        "G4/.5 C5/.5 r/.5 Eb5/.5 D5/.5 r/.5 C5/1 | D5/.5 F5/.5 r/.5 Bb5/.5 F5/2 | D5/.5 r/.5 Bb4/.5 r/.5 D5/.5 G5/.5 r/1 | F5/.5 D5/.5 B4/1 r/2 |"
        "C5/.5 Eb5/.5 Ab5/1 G5/.5 Eb5/.5 r/1 | Gb5/1.5 Eb5/.5 C5/1 r/1 | E5/.5 G5/.5 r/.5 C6/.5 G5/2 | Gb5/1 Eb5/1 F5/1 A5/1 |"
        "G5/.5 E5/.5 r/.5 C5/.5 E5/2 | Bb4/.5 Eb5/.5 Gb5/1 A5/.5 F5/.5 r/1 | Eb5/.5 r/.5 C5/.5 r/.5 G4/2 | B4/1 D5/1 r/2",
        lead="vibraphone", comp="nylon_guitar", style="off", bass_style="one", bass_vol=90, second="clarinet", drums="bongos", swing=.1, legato=.55, seed=33, vel=78)

@track
def sneaky_creeping():
    """pizzicato and marimba on tiptoe, minor. Sneaking, suspicion, a plan."""
    return build(108, "Am|Am|Dm|E7|Am|F|Dm E7|Am|Fm|Fm|Am|Am|Dm|Bb|E7|E7",
        "A4/.5 r/.5 C5/.5 r/.5 E5/.5 r/1.5 | D#5/.5 E5/.5 r/1 C5/.5 r/1.5 | D5/.5 r/.5 F5/.5 r/.5 A5/.5 r/1.5 | G#5/.5 E5/.5 r/3 |"
        "A4/.5 r/.5 C5/.5 r/.5 E5/.5 r/1.5 | F5/.5 r/.5 A5/.5 r/.5 C6/.5 r/1.5 | A5/.5 F5/.5 r/1 G#5/.5 E5/.5 r/1 | A4/1 r/3 |"
        "C5/.5 r/.5 F5/.5 r/.5 Ab5/1.5 r/.5 | G5/.5 F5/.5 r/3 | C5/.5 r/.5 E5/.5 r/.5 A5/1.5 r/.5 | G#5/.5 A5/.5 r/3 |"
        "F5/.5 r/.5 D5/.5 r/.5 A4/.5 r/1.5 | Bb4/.5 r/.5 D5/.5 r/.5 F5/.5 r/1.5 | E5/.5 G#5/.5 r/1 B5/.5 r/1.5 | G#4/1 r/3",
        lead="marimba", comp="pizzicato", style="stab", bass_style="tiptoe", second="bassoon", swing=.1, legato=.6, seed=34, vel=74)

@track
def tender_sad():
    """music box and harp with lots of space: one small idea that keeps stepping down. Missing someone, a quiet end."""
    return build(96, "C|C|Bb|Bb|Ab|Ab|G|G7|C|Bb|Ab|Fm|C|Am|Dm7 G7|C",
        "G5/3 E5/1 | D5/2 r/2 | F5/3 D5/1 | C5/2 r/2 | Eb5/3 C5/1 | Bb4/2 r/2 | D5/2 B4/2 | F5/2 r/2 |"
        "G5/1.5 E5/.5 C6/2 | F5/1.5 D5/.5 Bb5/2 | Eb5/1.5 C5/.5 Ab5/2 | Ab5/2 F5/2 | E5/3 G5/1 | C5/2 E5/2 | F5/2 D5/2 | C5/3 r/1",
        lead="music_box", comp="harp", style="spread", bass_style="pedal", second="cello", pad="warm_pad", legato=1.0, seed=35, vel=78, reverb=60)

@track
def hopeful_march():
    """flute over held electric piano that swings between two far-apart chords. Setting off, a journey, 'let's go'."""
    return build(120, "D|Bb|D|Bb|Dm|Bb F|Dm|Bb F|G|Em7|D|Bm7|G|A7|D|D",
        "A4/.5 A4/.5 A4/1 D5/.5 F#5/1.5 | F5/.5 F5/.5 F5/1 D5/2 | A4/.5 A4/.5 A4/1 F#5/.5 A5/1.5 | Bb5/1 F5/1 D5/2 |"
        "F5/.5 F5/.5 F5/.5 E5/.5 D5/2 | D5/1 F5/1 A5/1 C6/1 | F5/.5 F5/.5 F5/.5 E5/.5 D5/1 A4/1 | Bb4/1 D5/1 C5/2 |"
        "B4/1 D5/1 G5/2 | G5/.5 F#5/.5 E5/1 B4/2 | A4/1 D5/1 F#5/2 | F#5/.5 E5/.5 D5/1 B4/2 |"
        "D5/1 G5/1 B5/2 | A5/1 G5/1 E5/1 C#5/1 | D5/.5 D5/.5 D5/1 F#5/1 A5/1 | D5/2 r/2",
        lead="flute", comp="epiano", style="pulse", bass_style="bounce", second="french_horn", drums="soft", legato=.85, seed=36, vel=80)

@track
def triumphant_bright():
    """vibraphone and horn, keys a third apart. A win, a party, 'we did it'."""
    return build(120, "C|Ab|C|Ab|C|Ab Eb|F|G7|E|C|G|Eb|F|Db|Dm7 G7|C",
        "G5/.5 G5/.5 G5/.5 E5/.5 C6/2 | C6/.5 C6/.5 C6/.5 Ab5/.5 Eb5/2 | G5/.5 G5/.5 G5/.5 E5/.5 G5/1 C6/1 | Eb6/1.5 C6/.5 Ab5/2 |"
        "E5/1 G5/1 C6/1 E6/1 | Eb6/1 C6/1 Bb5/1 G5/1 | A5/.5 C6/.5 F6/1 E6/1 C6/1 | D6/2 B5/1 G5/1 |"
        "G#5/1.5 B5/.5 E6/2 | E6/1 C6/1 G5/2 | B5/1.5 D6/.5 G6/2 | G6/1 Eb6/1 Bb5/2 |"
        "A5/1 C6/1 F6/2 | F6/1 Db6/1 Ab5/2 | D6/1 A5/1 B5/1 D6/1 | C6/3 r/1",
        lead="vibraphone", comp="epiano", style="pulse", bass_style="bounce", bass_vol=72, second="french_horn", drums="light", legato=.85, seed=37, vel=80)

@track
def uneasy_drone():
    """held organ that slides to a far chord, a few celesta notes. A mystery, something is about to happen. Not scary-loud."""
    return build(72, "Dm|Dm|Bbm|Bbm|Dm|Dm|F#m|F#m|Gm|Ebm|Gm|Ebm|Bbm|Bbm|A|A",
        "r/2 A4/1 F4/1 | E4/3 r/1 | r/2 Bb4/1 F4/1 | r/4 | r/2 D5/2 | C#5/1 A4/3 | r/2 C#5/1 A4/1 | r/4 |"
        "Bb4/2 D5/2 | Gb4/3 r/1 | r/2 G4/1 Bb4/1 | r/4 | F5/2 Db5/2 | r/4 | E5/2 C#5/2 | r/4",
        lead="celesta", comp="organ", style="hold", bass_style="pedal", legato=1.2, seed=38, vel=60, reverb=75)

def stats(s):
    """note moments per second (moments with at least one note, drums left out)"""
    ons = {round(t / 480 * 12) for (t, o, b) in s.events if o == 2 and (b[0] & 0xF0) == 0x90 and (b[0] & 0x0F) != 9}
    return len(ons) / s.seconds(), len(ons)

if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "music")
    names = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--stats" in sys.argv:
        for n in (names or list(TRACKS)):
            s = TRACKS[n](); r, c = stats(s); print(f"{n:20s} {s.beats // 4:2d} bars {s.bpm:3d} bpm {s.seconds():5.1f} s  {r:4.1f} note moments/s  ({c} moments)")
        sys.exit()
    from dsp import render_loop
    os.makedirs(out, exist_ok=True)
    if not names:   # full run: remove files of sounds that no longer exist (renamed or dropped)
        for f in os.listdir(out):
            if f.endswith(".wav") and f[:-4] not in TRACKS: os.remove(os.path.join(out, f)); print("removed old", f)
    for name in (names or list(TRACKS)):
        if name not in TRACKS: print("unknown track:", name, "| available:", ", ".join(TRACKS)); continue
        render_loop(TRACKS[name](), os.path.join(out, name + ".wav")); print("wrote", name + ".wav")
