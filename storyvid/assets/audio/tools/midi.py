#!/usr/bin/env python3
"""MIDI helpers for make_music.py and make_sfx.py: write a .mid (pure Python) and render it with fluidsynth + a General MIDI soundfont.
Turning the render into a finished loop / one-shot (small-speaker treatment, levels, seamless loops) is dsp.py. All tunes are ORIGINAL; only the instrument sounds come from the soundfont."""
import os, random, shutil, struct, subprocess, tempfile

PPQ = 480          # MIDI ticks per beat
SR = 44100
SF2_CANDIDATES = [
    os.environ.get("STORYVID_SF2", ""),
    "/usr/share/sounds/sf2/FluidR3_GM.sf2",
    "/usr/share/soundfonts/FluidR3_GM.sf2",
    "/usr/share/sounds/sf2/default-GM.sf2",
    "/usr/share/sounds/sf2/TimGM6mb.sf2",
]

def find_soundfont():
    for p in SF2_CANDIDATES:
        if p and os.path.exists(p): return os.path.realpath(p)
    raise SystemExit("No General MIDI soundfont found. Install one (sudo apt install fluid-soundfont-gm) or set STORYVID_SF2=/path/to/file.sf2")

def find_fluidsynth():
    p = shutil.which("fluidsynth")
    if not p: raise SystemExit("fluidsynth not found (sudo apt install fluidsynth)")
    return p

# General MIDI program numbers used (0-based): see https://en.wikipedia.org/wiki/General_MIDI
GM = dict(piano=0, celesta=8, glockenspiel=9, music_box=10, vibraphone=11, marimba=12, xylophone=13, tubular_bells=14,
          nylon_guitar=24, acoustic_bass=32, violin=40, cello=42, tremolo_strings=44, pizzicato=45, harp=46, timpani=47, strings=48,
          choir=52, trumpet=56, trombone=57, french_horn=60, oboe=68, bassoon=70, clarinet=71, flute=73, ocarina=79,
          warm_pad=89, kalimba=108, steel_drums=114, woodblock=115, melodic_tom=117, synth_drum=118, reverse_cymbal=119,
          piccolo=72, fret_noise=120, breath=121, seashore=122, bird=123, telephone=124)
# General MIDI percussion keys (channel 10 = index 9)
DRUM = dict(side_stick=37, snare=38, closed_hat=42, pedal_hat=44, open_hat=46, low_tom=45, hi_tom=50, crash=49, ride=51, tambourine=54,
            cowbell=56, vibraslap=58, hi_bongo=60, low_bongo=61, hi_conga=63, low_conga=64, timbale=65, cabasa=69, maracas=70,
            short_whistle=71, long_whistle=72, guiro=73, claves=75, hi_woodblock=76, lo_woodblock=77, cuica=78, open_cuica=79, splash=55, crash2=57,
            mute_conga=62, floor_tom=41, mute_triangle=80, open_triangle=81, bass_drum=36)

def vlq(n):
    out = [n & 0x7F]; n >>= 7
    while n: out.append((n & 0x7F) | 0x80); n >>= 7
    return bytes(reversed(out))

class Song:
    """Beats are floats (1.0 = one quarter note). Channels 0-15; channel 9 is drums."""
    def __init__(self, bpm, bars=None, seed=1, beats=None):
        self.bpm = bpm
        self.beats = beats if beats is not None else bars * 4
        self.rng = random.Random(seed)
        self.setup, self.events = [], []   # (tick, order, bytes)
    def tick(self, beat): return max(0, int(round(beat * PPQ)))
    def instrument(self, ch, program=0, volume=100, pan=64, reverb=40, chorus=0):
        t = lambda b: (0, 1, bytes(b))
        self.setup += [t([0xB0 | ch, 7, volume]), t([0xB0 | ch, 10, pan]), t([0xB0 | ch, 91, reverb]), t([0xB0 | ch, 93, chorus])]
        if ch != 9 or program: self.setup.append(t([0xC0 | ch, program]))   # drums: program 0 = standard kit (nothing sent), 40 = brush kit
        # pitch-bend range = 12 semitones (RPN 0), so bend() can do big slides
        self.setup += [t([0xB0 | ch, 101, 0]), t([0xB0 | ch, 100, 0]), t([0xB0 | ch, 6, 12]), t([0xB0 | ch, 38, 0])]
    def note(self, ch, beat, dur, pitch, vel=80, human=0.0):
        """human: random timing (in beats) and loudness wobble, to make it feel played, not typed"""
        if human:
            beat += self.rng.uniform(-human, human); vel += self.rng.randint(-7, 7)
        vel = max(1, min(127, int(vel)))
        on, off = self.tick(beat), self.tick(beat + max(0.03, dur))
        self.events.append((on, 2, bytes([0x90 | ch, pitch, vel])))
        self.events.append((off, 0, bytes([0x80 | ch, pitch, 0])))
    def bend(self, ch, beat, value):
        """value -1.0..1.0 of the bend range (12 semitones)"""
        v = max(0, min(16383, int(8192 + value * 8191)))
        self.events.append((self.tick(beat), 1, bytes([0xE0 | ch, v & 0x7F, v >> 7])))
    def cc(self, ch, beat, number, value):
        self.events.append((self.tick(beat), 1, bytes([0xB0 | ch, number, value])))
    def to_bytes(self, repeat=1, tail_beats=0):
        ev = list(self.setup)
        span = self.tick(self.beats)
        for k in range(repeat):
            for (t, o, b) in self.events: ev.append((t + k * span, o, b))
        end = span * repeat + self.tick(tail_beats)
        ev.sort(key=lambda e: (e[0], e[1]))
        us = int(60_000_000 / self.bpm)
        data = bytearray(b"\x00\xff\x51\x03" + us.to_bytes(3, "big"))
        last = 0
        for (t, o, b) in ev:
            data += vlq(t - last) + b; last = t
        data += vlq(max(0, end - last)) + b"\xff\x2f\x00"
        return b"MThd" + struct.pack(">IHHH", 6, 0, 1, PPQ) + b"MTrk" + struct.pack(">I", len(data)) + bytes(data)
    def seconds(self): return self.beats * 60.0 / self.bpm

def fluid_render(mid_bytes, wav_path, gain=0.5):
    """MIDI bytes -> stereo 44.1 kHz wav through fluidsynth (reverb and chorus on, as in the soundfont's defaults)."""
    with tempfile.NamedTemporaryFile(suffix=".mid", delete=False) as f: f.write(mid_bytes); mid = f.name
    try:
        cmd = [find_fluidsynth(), "-ni", "-q", "-g", str(gain), "-r", str(SR), "-F", wav_path, find_soundfont(), mid]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        if r.returncode != 0 or not os.path.exists(wav_path):
            raise SystemExit("fluidsynth failed:\n" + r.stdout[-500:] + r.stderr[-500:])
    finally: os.unlink(mid)
