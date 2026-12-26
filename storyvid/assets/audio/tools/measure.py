#!/usr/bin/env python3
"""storyvid: measure the generated sounds and flag problems.  Usage: python3 measure.py [sfx|music] [name ...]
Columns: dur (s), peak (dBFS), clip (samples at full scale), bright (% of energy above 300 Hz: what a small speaker plays),
harsh (% of energy above 4 kHz), act (active RMS above 300 Hz), LUFS (ffmpeg, if installed), seam (loops: jump at the loop point / the 99th-percentile step inside the file; above 1 = probably a click).
FLAGS: CLIP, QUIET (act < .05), LOUD (act > .25), BASSY (bright < 45%), HARSH (> 40% above 4 kHz: advisory, noise and metal are bright by nature; listen), LONG (sfx > 2.6 s, except *_loop), SEAM (seam > 1)."""
import os, sys
from dsp import read_wav, hp, active_rms, lufs_ffmpeg, peak_loudness   # (dsp first: it prints the numpy install hint if numpy is missing)
import numpy as np
try:
    from clean import audit   # advisory 'clean sound' notes (true peak, DC, clicks, hiss, style); never changes the pass/fail flags below
except Exception:
    audit = None

HERE = os.path.dirname(os.path.abspath(__file__))

def measure(kind, name):
    path = os.path.join(HERE, "..", kind, name + ".wav")
    x, sr = read_wav(path); e = (x ** 2).sum() + 1e-12
    peak = np.abs(x).max(); clip = int((np.abs(x) >= 32767 / 32768).sum())
    bright = float((hp(x, 300) ** 2).sum() / e) * 100; harsh = float((hp(x, 4000) ** 2).sum() / e) * 100
    act = active_rms(hp(x, 300)); lu = lufs_ffmpeg(path)
    m = x.mean(axis=1); step = np.percentile(np.abs(np.diff(m)), 99) + 1e-9; seam = abs(m[0] - m[-1]) / step
    hit = float(peak_loudness(x, 0.2 if kind == "sfx" else 3.0))   # how loud the loudest moment FEELS (ear-weighted; sfx: 200 ms, music: 3 s). Effects should all be close to each other.
    flags = []
    if clip: flags.append("CLIP")
    if act < .02: flags.append("QUIET")   # the files are quiet on purpose since 2026-12-26
    if act > .25: flags.append("LOUD")
    if bright < 45: flags.append("BASSY")
    if harsh > 40: flags.append("HARSH")
    if kind == "sfx" and len(x) / sr > 2.65 and not name.endswith("_loop") and not name.startswith("talk_"): flags.append("LONG")
    if kind == "music" and seam > 1.0: flags.append("SEAM")
    try: nums, notes = audit(x, sr, kind, loop=name.endswith("_loop")) if audit else ({}, [])
    except Exception as e: nums, notes = {}, [f"AUDIT-ERR({type(e).__name__})"]
    return dict(name=name, dur=len(x) / sr, peak=20 * np.log10(peak + 1e-12), clip=clip, bright=bright, harsh=harsh, act=act, lufs=lu, seam=seam, hit=hit, flags=flags, nums=nums, notes=notes)

if __name__ == "__main__":
    def tail(r):   # advisory: true peak dBTP, for music also onsets/s and % above 10 kHz, then the notes (TP DC CLICK? HISS STYLE)
        n = r["nums"]; s = f"tp {n['tp']:+5.1f}" if "tp" in n else ""
        if "onsets" in n: s += f" ons {n['onsets']:.1f}/s hf {n['hf']:.2f}%"
        return (s + "  " + " ".join(r["notes"])).rstrip()
    args = sys.argv[1:]; kinds = [a for a in args if a in ("sfx", "music")] or ["sfx", "music"]; names = [a for a in args if a not in ("sfx", "music")]
    bad = 0
    for kind in kinds:
        hits = []
        d = os.path.join(HERE, "..", kind)
        print(f"--- {kind} ---\n{'name':22} {'dur':>5} {'peak':>6} {'clip':>4} {'bright':>6} {'harsh':>5} {'act':>5} {'LUFS':>6} {'seam':>5} {'hit':>6}  flags      advisory (tp = true peak dBTP; ons = note starts per second; hf = % energy above 10 kHz; notes are advice, not errors)")
        for f in sorted(os.listdir(d)):
            if not f.endswith(".wav") or (names and f[:-4] not in names): continue
            r = measure(kind, f[:-4]); bad += bool(r["flags"])
            lu = "  n/a" if r["lufs"] is None else f"{r['lufs']:6.1f}"
            print(f"{r['name']:22} {r['dur']:5.2f} {r['peak']:6.1f} {r['clip']:4d} {r['bright']:5.0f}% {r['harsh']:4.0f}% {r['act']:5.2f} {lu} {r['seam']:5.1f} {r['hit']:6.1f}  {' '.join(r['flags']):10} {tail(r)}"); hits.append((r['hit'], r['name']))
        if hits:
            lo, hi = min(hits), max(hits)
            print(f"{kind} loudest-moment spread: {hi[0] - lo[0]:.1f} dB (quietest {lo[1]} {lo[0]:.1f}, loudest {hi[1]} {hi[0]:.1f}); the closer to 0 the more even they feel")
    print(f"\n{bad} file(s) flagged")
