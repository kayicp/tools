#!/usr/bin/env python3
"""storyvid: measure the style numbers of reference music files (any format ffmpeg reads).
Usage: python3 ref_measure.py file [file ...] [--json]
Needs ffmpeg + numpy. Numbers come from clean.py (one implementation for references and for our own music).
Files with a low sample rate or bit rate are marked quality LOW: use them for musical STYLE only (note density, tempo, key), never for brightness or cleanliness."""
import sys, json, re, subprocess, numpy as np
from clean import mono, onset_rate, tempo_bpm, key_estimate

def probe(path):
    o = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate,channels:format=bit_rate", "-of", "json", path], capture_output=True, text=True).stdout
    j = json.loads(o); return int(j["streams"][0]["sample_rate"]), int(j["streams"][0]["channels"]), int(j["format"].get("bit_rate", 0))

def decode(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).astype(np.float64)

def loudness(path):
    s = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    s = s[s.rfind("Summary:"):]; g = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", s).group(1))
    return g("I"), g("LRA")

def measure(path):
    sr, ch, br = probe(path); x = decode(path); dur = len(x) / sr
    f = np.fft.rfftfreq(len(x), 1 / sr); p = np.abs(np.fft.rfft(x)) ** 2; tot = p.sum()
    share = lambda lo, hi: round(float(p[(f >= lo) & (f < hi)].sum() / tot * 100), 2)
    key, corr = key_estimate(x, sr); lufs, lra = loudness(path)
    return dict(file=path.split("/")[-1], seconds=round(dur, 1), sample_rate=sr, bit_rate_kbps=round(br / 1000),
        quality="LOW (style only, say nothing about brightness or cleanliness)" if sr < 32000 or br < 64000 else "ok",
        onsets_per_s=round(onset_rate(x, sr), 2), tempo_bpm=tempo_bpm(x, sr), key=key, key_corr=corr,
        pct_below200=share(0, 200), pct_200_800=share(200, 800), pct_800_3k=share(800, 3000), pct_above3k=share(3000, sr),
        lufs=lufs, lra=lra)

if __name__ == "__main__":
    files = [a for a in sys.argv[1:] if not a.startswith("--")]
    res = [measure(p) for p in files]
    if "--json" in sys.argv: print(json.dumps(res, indent=1))
    else:
        for r in res: print("\n".join(f"  {k}: {v}" for k, v in r.items()), "\n")
