#!/usr/bin/env python3
"""storyvid: background music. ORIGINAL little tunes (written here as notes), played by real instruments from a General MIDI soundfont
through fluidsynth (see midi.py), finished by dsp.py (small-speaker treatment, loudness). Each track loops seamlessly. Names say HOW THE MUSIC FEELS, not where it belongs.
Usage: python3 make_music.py                  -> writes ../music/NAME.wav for every track
       python3 make_music.py cozy_slow        -> only that one
       python3 make_music.py --stats          -> no audio: prints note density per track (the creator's reference tracks have about 3-4 notes per second)
Needs: fluidsynth + a .sf2 (sudo apt install fluidsynth fluid-soundfont-gm) and numpy. Other soundfont: STORYVID_SF2=/path/file.sf2

STYLE (session 8, creator wants a Playfish / Pet Society / Restaurant City feel; measured from their 5 reference mp3s, see STATE.md "Sound direction"):
 cafe-jazz / bossa feel: real chords (maj7, m7, 7, 6), a SINGABLE hook that comes back (repetition = memorable), SPARSE (about 2-4 notes per second in total),
 swung eighths, soft upright bass, brush-kit ticks, warm instruments (vibraphone, marimba, nylon guitar, flute, harp), nothing glittery.
 Forms are 8 or 16 bars. An 8-bar tune is played twice and the second time gets a harmony voice, so the loop does not feel like the same 8 bars.
HOW TO WRITE A TUNE: chords = one string per bar ("Cmaj7", or two chords "Bm7 Em7" for half a bar each).
 melody = one string per bar, tokens "degree/beats" (1 = the key note, 8 = an octave up, 0 = a step below, #4 / b7 = sharp / flat, r = rest); each bar must add up to 4 beats."""
import os, re, sys
from midi import Song, GM, DRUM

MAJ, MIN = [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]
PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
QUAL = {"": [0, 4, 7], "6": [0, 4, 7, 9], "maj7": [0, 4, 7, 11], "m7": [0, 3, 7, 10], "7": [0, 4, 7, 10], "m": [0, 3, 7], "m7b5": [0, 3, 6, 10], "sus4": [0, 5, 7], "add9": [0, 4, 7, 14]}
TRACKS = {}
def track(f): TRACKS[f.__name__] = f; return f

def chord(sym):
    m = re.fullmatch(r"([A-G])([#b]?)(.*)", sym)
    return (PC[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]]) % 12, QUAL[m[3]]
def voicing(root, iv):          # the comping notes: everything except the root (the bass plays that), folded into C4..B4 (about 260-500 Hz)
    return sorted({60 + ((root + i - 60) % 12) for i in iv[1:]})
def bass_note(root): return 45 + ((root - 45) % 12)      # A2..G#3 (110-208 Hz): small speakers get the rest from dsp.small_speaker
def pitch(key, scale, deg, acc=0):
    o, i = divmod(deg - 1, 7); return key + scale[i] + 12 * o + acc
def parse_bar(bar, key, scale, where=""):
    out, t = [], 0.0
    for tk in bar.split():
        d, du = tk.split("/"); du = float(du)
        if d != "r":
            acc = 1 if d[0] == "#" else -1 if d[0] == "b" else 0
            deg = int(d.lstrip("#b"))
            out.append((t, pitch(key, scale, deg, acc), du, deg, acc))
        t += du
    assert abs(t - 4) < 1e-6, f"melody bar '{bar}' adds up to {t} beats {where}"
    return out

def build(bpm, key, chords, melody, *, scale=MAJ, melo="vibraphone", comp="nylon_guitar", comp_style="arp", bass="acoustic_bass", bass_style="root5",
          pad=None, harm=None, drums=None, swing=0.0, legato=0.9, seed=1, mvel=74, reverb=50, extra=None):
    nb = max(len(chords), len(melody)); nb = 16 if nb <= 8 else nb   # an 8-bar tune is played twice
    s = Song(bpm, bars=nb, seed=seed)
    s.instrument(0, GM[melo], 100, 62, reverb, 25); s.instrument(1, GM[comp], 80, 76, 35, 25) if comp else None
    s.instrument(2, GM[bass], 92, 64, 20); s.instrument(4, GM[harm], 70, 70, reverb, 30) if harm else None
    s.instrument(3, GM[pad], 58, 64, 70, 40) if pad else None
    if drums: s.instrument(9, 40, 55, 64, 25)
    sw = lambda t: swing if abs(t - int(t) - 0.5) < 1e-6 else 0.0
    for b in range(nb):
        cs = chords[b % len(chords)].split(); half = 4 / len(cs); ch = [chord(c) for c in cs]
        nxt = chord(chords[(b + 1) % len(chords)].split()[0])
        for k, (r, iv) in enumerate(ch):
            t0 = b * 4 + k * half; v = voicing(r, iv); bn = bass_note(r)
            # --- bass
            third = 3 if iv[1] == 3 else 4
            if bass_style == "root5": pat = [(0, 1.4, 0, 66), (2, 1.0, 7, 54)]
            elif bass_style == "walk": pat = [(0, .9, 0, 66), (1, .9, third, 54), (2, .9, 7, 58), (3, .9, (bass_note(nxt[0]) - bn + 1 + 6) % 12 - 6 if k == len(ch) - 1 else 12 - 5, 50)]
            elif bass_style == "pizz": pat = [(0, .4, 0, 68), (2.5, .4, 7, 56)]
            elif bass_style == "long": pat = [(0, half - .1, 0, 60)]
            else: pat = []
            for (bt, du, off, vel) in pat:
                if bt < half: s.note(2, t0 + bt, du, bn + off, vel, .01)
            # --- comping
            if comp:
                if comp_style == "arp":
                    for j in range(int(half * 2)): s.note(1, t0 + j * .5 + sw(j * .5), .55, v[[0, 1, 2, 1, 2, 1, 0, 1][j % 8] % len(v)] + (12 if j % 4 == 3 else 0), 46 + (7 if j % 4 == 0 else 0), .012)
                elif comp_style == "bossa":
                    for bt, d, vel in ((0, .9, 50), (1.5, .4, 42), (3, .4, 40)):
                        if bt < half:
                            for m in v: s.note(1, t0 + bt + sw(bt), d, m, vel, .012)
                elif comp_style == "off":
                    for bt in (1.5, 3.5):
                        if bt < half:
                            for m in v: s.note(1, t0 + bt + .04, .3, m, 44, .012)
                elif comp_style == "block":
                    for bt in (0, 2):
                        if bt < half:
                            for m in v: s.note(1, t0 + bt, 1.8, m, 42, .015)
            if pad:
                for m in v: s.note(3, t0, half - .05, m - 12 if m >= 65 else m, 34)
    # --- melody (8-bar tune tiled twice: the second time gets the harmony voice)
    for b in range(nb):
        mb = melody[b % len(melody)]; second = nb > len(melody) and b >= len(melody)
        for (t, m, du, deg, acc) in parse_bar(mb, key, scale, f"(bar {b % len(melody) + 1})"):
            s.note(0, b * 4 + t + sw(t), du * legato, m, mvel + (4 if second else 0), .012)
            if harm and second: s.note(4, b * 4 + t + sw(t), du * legato, pitch(key, scale, deg - 2, acc) if acc == 0 else m - 4, mvel - 22, .012)
    # --- brush-kit ticks: very light, so the room feels alive without a beat
    if drums:
        for b in range(nb):
            for bt in (1, 3): s.note(9, b * 4 + bt, .1, DRUM["side_stick"], 26, .01)
            if drums == "swing":
                for bt in (0.0, 1.0, 2.0, 3.0): s.note(9, b * 4 + bt + 0.67 * .5 + .33, .08, DRUM["pedal_hat"], 22, .01)
            if drums == "shaker":
                for j in range(8): s.note(9, b * 4 + j * .5 + sw(j * .5), .08, DRUM["maracas"], 22 if j % 2 else 30, .01)
            s.note(9, b * 4, .2, DRUM["bass_drum"], 34, .01)
    if extra: extra(s)
    return s

@track
def cozy_slow():
    """slow, warm, gentle: vibraphone hook over nylon-guitar arpeggios, soft upright bass and a faint pad. Feels like: home, comfort, quiet happiness, a lazy afternoon."""
    return build(76, 60,
        ["Cmaj7", "Am7", "Dm7", "G7", "Cmaj7", "Em7", "Fmaj7", "G7", "Am7", "Dm7", "G7", "Cmaj7", "Fmaj7", "Em7 A7", "Dm7", "G7"],
        ["r/.5 5/1 3/.5 5/1 6/1", "8/1.5 6/.5 5/2", "6/1 5/.5 3/.5 2/2", "2/1 3/1 2/2",
         "r/.5 5/1 3/.5 5/1 6/1", "8/1.5 9/.5 8/2", "6/1 5/1 4/1 3/1", "2/2 5/.5 4/.5 2/1",
         "3/2 5/1 6/1", "8/1.5 6/.5 4/2", "7/1 5/1 4/1 2/1", "3/3 r/1",
         "4/1 6/1 8/1 6/1", "5/1 3/1 #1/1 3/1", "2/1.5 4/.5 6/2", "5/1.5 4/.5 2/1 r/1"],
        melo="vibraphone", comp="nylon_guitar", comp_style="arp", bass_style="root5", pad="warm_pad", swing=.05, legato=.95, seed=11, mvel=70)

@track
def bouncy_happy():
    """upbeat, skipping, playful: marimba hook, walking upright bass, light guitar offbeats, brush ticks. Feels like: cheerful errands, strolling, good mood, light comedy."""
    return build(108, 65,
        ["Fmaj7", "Dm7", "Gm7", "C7", "Fmaj7", "Bbmaj7", "Gm7 C7", "Fmaj7"],
        ["1/.5 3/.5 5/1 3/.5 1/.5 r/1", "6/.5 5/.5 3/1 2/.5 3/.5 r/1", "4/.5 5/.5 6/1 5/.5 4/.5 r/1", "5/.5 4/.5 2/.5 r/.5 3/2",
         "1/.5 3/.5 5/1 3/.5 1/.5 r/1", "4/.5 6/.5 8/1 6/.5 4/.5 r/1", "5/1 4/1 3/1 2/1", "1/2 5/1 r/1"],
        melo="marimba", comp="nylon_guitar", comp_style="off", bass_style="walk", harm="flute", drums="shaker", swing=.1, legato=.75, seed=12, mvel=78)

@track
def sneaky_creeping():
    """quiet, tiptoeing, a little mysterious but still friendly: plucked bass and melody, soft marimba plinks, a hint of strings. Feels like: sneaking, suspicion, curiosity, a plan."""
    return build(90, 57,
        ["Am7", "Am7", "Dm7", "E7", "Am7", "Bm7b5 E7", "Am7", "E7"],
        ["r/1 1/.5 3/.5 5/.5 3/.5 1/1", "r/1 1/.5 3/.5 5/.5 3/.5 1/1", "4/.5 6/.5 8/1 6/.5 4/.5 r/1", "5/.5 #7/.5 5/1 2/1 r/1",
         "r/1 1/.5 3/.5 5/.5 3/.5 1/1", "2/1 4/1 #7/1 5/1", "8/1.5 7/.5 5/2", "#7/.5 5/.5 #7/1 8/1 r/1"],
        scale=MIN, melo="pizzicato", comp="marimba", comp_style="off", bass_style="pizz", pad="tremolo_strings", harm="clarinet", legato=.5, seed=13, mvel=76)

@track
def quirky_playful():
    """bright, hopping, a bit silly: kalimba hook, plucked guitar offbeats, upright bass, tiny ticks. Feels like: curiosity, browsing, small funny moments, busy cheerful places."""
    return build(104, 67,
        ["G6", "Em7", "Am7", "D7", "G6", "Bm7 Em7", "Am7", "D7"],
        ["1/.5 r/.5 1/.5 3/.5 5/1 3/1", "6/.5 r/.5 6/.5 5/.5 3/2", "4/.5 r/.5 4/.5 5/.5 6/1 4/1", "5/.5 4/.5 2/.5 r/.5 2/2",
         "1/.5 r/.5 1/.5 3/.5 5/1 3/1", "5/1 3/1 2/1 3/1", "4/.5 5/.5 6/1 8/1 6/1", "5/1.5 4/.5 2/1 r/1"],
        melo="kalimba", comp="nylon_guitar", comp_style="off", bass_style="root5", harm="vibraphone", drums="shaker", swing=.08, legato=.7, seed=14, mvel=80)

@track
def hopeful_march():
    """steady, forward-moving, optimistic: flute hook, harp arpeggios, upright bass, brush ticks. Feels like: setting off, a journey, determination, discovery, 'let's go'."""
    return build(116, 62,
        ["D", "A", "Bm7", "G", "D", "A", "G", "A7"],
        ["1/1 3/1 5/2", "5/1.5 6/.5 5/2", "6/1 5/1 3/1 2/1", "4/1.5 3/.5 2/1 1/1",
         "1/1 3/1 5/1 8/1", "7/1.5 6/.5 5/2", "4/1 6/1 5/1 4/1", "5/2 7/1 r/1"],
        melo="flute", comp="harp", comp_style="arp", bass_style="root5", harm="marimba", drums="swing", legato=.92, seed=15, mvel=74)

@track
def tender_sad():
    """slow, soft, a little sad, but kind: music box hook, harp, cello, string pad. Feels like: disappointment, missing someone, apologies, a quiet end to a day."""
    return build(64, 69,
        ["Am7", "Fmaj7", "Cmaj7", "G6", "Am7", "Fmaj7", "Dm7", "E7", "Am7", "Fmaj7", "Cmaj7", "G", "Fmaj7", "Em7", "Dm7", "E7"],
        ["3/2 5/1 3/1", "6/2 5/1 3/1", "3/2 5/1 8/1", "7/2 5/1 2/1", "3/2 5/1 3/1", "6/1.5 5/.5 3/2", "4/2 6/1 5/1", "#7/2 5/1 r/1",
         "8/2 7/1 5/1", "6/2 8/1 6/1", "5/2 3/1 5/1", "7/2 2/2", "6/1 8/1 5/2", "5/1.5 7/.5 5/2", "4/2 6/1 4/1", "#7/2 5/2"],
        scale=MIN, melo="music_box", comp="harp", comp_style="block", bass="cello", bass_style="long", pad="strings", legato=1.0, seed=16, mvel=68)

@track
def triumphant_bright():
    """big, happy, celebratory: vibraphone and flute hook, plucked chords, soft timpani. Feels like: success, a win, a surprise party, 'we did it'."""
    def timp(s):
        for b in (3, 7, 11, 15): s.instrument(5, GM["timpani"], 70, 64, 45); s.note(5, b * 4, 1.2, 36 + 7, 56)
    return build(100, 60,
        ["C", "Fmaj7", "G", "C", "Am7", "Fmaj7", "G7", "C"],
        ["1/.5 3/.5 5/1 8/2", "6/1 8/1 6/.5 5/.5 4/1", "5/.5 7/.5 9/1 7/2", "8/3 r/1", "6/.5 8/.5 10/1 8/2", "9/1 8/1 6/1 4/1", "7/1 5/1 4/1 2/1", "1/1 3/1 5/2"],
        melo="vibraphone", comp="nylon_guitar", comp_style="bossa", bass_style="walk", harm="flute", drums="swing", swing=.06, legato=.85, seed=17, mvel=72, extra=timp)

@track
def uneasy_drone():
    """slow, hollow, unsettled: sustained strings, cello, soft timpani, a few celesta notes. Feels like: dread, a mystery, 'something is about to happen', waiting. Not scary-loud."""
    def timp(s):
        s.instrument(5, GM["timpani"], 70, 60, 55)
        for b in range(0, 16, 2): s.note(5, b * 4, .6, 38, 50, .01); s.note(5, b * 4 + .6, .5, 38, 30, .01)
    return build(70, 62,
        ["Dm", "Dm", "Bbmaj7", "Bbmaj7", "Gm", "Gm", "A", "A"],
        ["r/2 5/1 3/1", "2/3 r/1", "6/2 5/1 3/1", "r/4", "4/2 3/2", "r/2 5/2", "#7/2 5/2", "r/4"],
        scale=MIN, melo="celesta", comp=None, bass="cello", bass_style="long", pad="tremolo_strings", reverb=75, legato=1.2, seed=18, mvel=60, extra=timp)

def stats(s):
    """note moments per second (moments with at least one note, drums left out): the creator's reference tracks measure about 3-4 onsets per second"""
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
