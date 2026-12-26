#!/usr/bin/env python3
"""storyvid audio finishing, shared by make_music.py and make_sfx.py. Needs numpy (sudo apt install python3-numpy).
What it does to every sound, in this order:
 1. small_speaker(): laptop and phone speakers play almost nothing below ~300 Hz, so a sound that is mostly bass is inaudible there.
    Part of the low energy is turned into harmonics (saturation) that a small speaker CAN play. Sounds that are already bright are left alone.
 2. music loops skip step 1 and are not compressed: they only get a gentle high-pass and low-pass, so they stay clean.
 3. level. Sound effects: every effect's loudest 200 ms (ear-weighted) is the same, so they all hit equally hard (TRIM in make_sfx.py makes chosen ones softer).
    Music loops: the same integrated loudness (-17 LUFS, corrected with ffmpeg's own reading), so a "volume 2" means the same for every track.
 4. a peak ceiling (-1 dBFS) applied BEFORE writing, so nothing can clip.
Filters are zero-phase FFT filters (no scipy needed); loops use circular filtering and a 10 ms end crossfade so the loop seam stays clean."""
import os, re, shutil, subprocess, wave
try:
    import numpy as np
except ImportError:
    raise SystemExit("numpy is missing. Install it with:  sudo apt install python3-numpy")
from midi import fluid_render, SR

PEAK = 0.89            # -1 dBFS ceiling
SFX_LUFS = -20.0       # loudest 200 ms of a sound effect (ear-weighted); every effect hits about equally hard (was -15.5; creator: too loud)
MUSIC_LUFS = -16.0     # loudness of a music loop (-24 was inaudible in the preview under effects and talk; creator 2026-12-26)
WARM_HZ = 9000         # music loops: default low-pass; each tune sets its own (make_music.py BRIEFS, from the creator's Gemini briefs)

def read_wav(path):
    with wave.open(path) as w:
        ch, sr = w.getnchannels(), w.getframerate()
        a = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float64) / 32768
    return a.reshape(-1, ch), sr

def write_wav(path, x, sr=SR):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = x[:, None]
    pcm = np.round(np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())

def _apply(x, gain_fn, circular):
    n = len(x); N = n if circular else 1 << int(np.ceil(np.log2(n + SR // 4)))
    f = np.fft.rfftfreq(N, 1 / SR)
    y = np.fft.irfft(np.fft.rfft(x, n=N, axis=0) * gain_fn(f)[:, None], n=N, axis=0)
    return y[:n]
def hp(x, fc, order=2, circular=False): return _apply(x, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-9)) ** (2 * order)), circular)
def lp(x, fc, order=2, circular=False): return _apply(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order)), circular)

def share_above(x, fc=300):
    """fraction of the energy above fc Hz (0..1)"""
    return float((hp(x, fc, 2).astype(np.float64) ** 2).sum() / ((x ** 2).sum() + 1e-12))

def small_speaker(x, circular=False, fc=300):
    low = lp(x, fc, 2, circular)
    share = float((low ** 2).sum() / ((x ** 2).sum() + 1e-12))
    amt = float(np.clip((share - 0.10) / 0.45, 0, 1))      # 0 = already bright, 1 = mostly bass
    if amt <= 0: return x
    pk = float(np.abs(low).max()) + 1e-9
    sat = np.tanh(4.0 * low / pk) * pk                     # saturation makes odd harmonics of the bass: 3x, 5x its pitch
    harm = hp(sat, fc * 1.5, 6, circular)                  # keep ONLY those (steep filter), the fundamental stays out
    rem = 0.85 * amt * low                                 # take most of the bass out ...
    scale = min(8.0, float(np.sqrt(0.7 * (rem ** 2).sum() / ((harm ** 2).sum() + 1e-12))))
    return x - rem + harm * scale                          # ... and put ~70% of its energy back as harmonics a small speaker can play

def compress(x, circular=True, ratio=3.0, attack=0.01, release=0.25, pct=35):
    """Gentle bus compressor: pulls the loud note attacks down toward the level of the quiet parts, so a plucked tune sits as a steady bed
    instead of swinging 10+ dB between notes. Threshold = the 'pct' percentile of the track's own level (so it adapts to each tune)."""
    blk = int(0.005 * SR); pad = (-len(x)) % blk
    mono = np.pad(np.sqrt((x ** 2).mean(axis=1)), (0, pad))
    L = 20 * np.log10(np.sqrt((mono.reshape(-1, blk) ** 2).mean(axis=1)) + 1e-6)
    thr = np.percentile(L[L > -60], pct); red = np.maximum(0, L - thr) * (1 - 1 / ratio)
    aa, ar = np.exp(-blk / SR / attack), np.exp(-blk / SR / release)
    seq = np.concatenate([red, red]) if circular else red          # circular: run around twice so the end flows into the start
    s, sm = 0.0, np.empty(len(seq))
    for i, r in enumerate(seq):
        c = aa if r > s else ar; s = c * s + (1 - c) * r; sm[i] = s
    if circular: sm = sm[len(red):]
    g = 10 ** (-sm / 20); centers = (np.arange(len(g)) + 0.5) * blk
    return x * np.interp(np.arange(len(x)), centers, g)[:, None]

def active_rms(x):
    """RMS of the 20 ms frames within ~14 dB of the loudest: what the sound is when it is actually sounding"""
    fl = int(0.02 * SR); k = max(1, len(x) // fl)
    fr = (x[:k * fl] ** 2).reshape(k, -1).mean(axis=1) if x.ndim == 1 else (x[:k * fl] ** 2).reshape(k, fl, -1).mean(axis=(1, 2))
    r = np.sqrt(fr); sel = r > 0.2 * r.max()
    return float(np.sqrt(fr[sel].mean())) + 1e-12

def _kweight(f):
    """ITU BS.1770 K-weighting (approximate): the ear hears 2-5 kHz louder than bass, so levels are matched after this filter"""
    shelf = 1 + (10 ** (4 / 20) - 1) * np.clip((np.log2(np.maximum(f, 1) / 1000)) / 1.5 + 0.5, 0, 1)
    return shelf / np.sqrt(1 + (38 / np.maximum(f, 1e-9)) ** 4)

def lufs(x, circular=False):
    """approximate integrated loudness (K-weighting, no gating): good enough to level loops against each other"""
    y = _apply(x, _kweight, circular)
    return -0.691 + 10 * np.log10(float((y ** 2).mean(axis=0).sum()) + 1e-12)

def lufs_ffmpeg(path):
    """real integrated loudness from ffmpeg (None when ffmpeg is not installed)"""
    if not shutil.which("ffmpeg"): return None
    r = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    return float(m[-1]) if m else None

def fades(x, fin=0.002, fout=0.03):
    x = x.copy(); a, b = int(fin * SR), int(fout * SR)
    a, b = min(a, len(x) // 2), min(b, len(x) // 2)
    if a: x[:a] *= np.linspace(0, 1, a)[:, None]
    if b: x[-b:] *= np.linspace(1, 0, b)[:, None]
    return x

def peak_loudness(x, win=0.2):
    """loudest `win` seconds (K-weighted, LUFS-like). The ear adds up a sound over ~200 ms, so this is 'how loud did that hit feel'"""
    y = _apply(x, _kweight, False); p = (y ** 2).mean(axis=1); w = int(win * SR)
    if len(p) < w: p = np.pad(p, (0, w - len(p)))
    c = np.cumsum(np.insert(p, 0, 0)); return -0.691 + 10 * np.log10(((c[w:] - c[:-w]) / w).max() + 1e-12)

def finish_once(x, out_path, trim=1.0, target=SFX_LUFS, fout=0.03, soft=None):
    """x: float array (frames, channels). trim scales the TARGET (soft sounds < 1); soft = optional low-pass cutoff in Hz (tames hissy sounds).
    One plain gain, capped at the ceiling: no saturation and no limiter (both added dirt: small_speaker turned a clean 250 Hz tone into 72% added tones)."""
    x = hp(x, 70, 2); x = fades(x, 0.002, fout)
    if soft: x = lp(x, soft, 2)
    g = 10 ** ((target - peak_loudness(x)) / 20) * trim
    g = min(g, PEAK / (np.abs(x).max() + 1e-12))
    write_wav(out_path, x * g)

def render_once(song, out_path, trim=1.0, max_sec=2.6, tail=0.08, trim_db=-38, soft=None):
    """one-shot from a Song: cut silence at both ends, then finish_once"""
    tmp = out_path + ".tmp.wav"
    fluid_render(song.to_bytes(repeat=1, tail_beats=6), tmp, gain=0.6)
    a, _ = read_wav(tmp); os.unlink(tmp)
    env = np.abs(a).max(axis=1); idx = np.nonzero(env > env.max() * 10 ** (trim_db / 20))[0]
    first = max(0, int(idx[0]) - int(0.002 * SR)); last = min(len(a), int(idx[-1]) + int(tail * SR))
    if max_sec: last = min(last, first + int(max_sec * SR))
    finish_once(a[first:last], out_path, trim, soft=soft)

def soft_ceiling(y, knee=0.7):
    """rounds off only the peaks of a signal that would pass the ceiling; a signal that fits is returned untouched"""
    a = np.abs(y)
    if a.max() <= PEAK: return y
    k = PEAK * knee
    return np.where(a > k, np.sign(y) * (k + (PEAK - k) * np.tanh((a - k) / (PEAK - k))), y)

def _clean_gain(x, g):
    """never more than fits under the ceiling: music is turned down, its peaks are NOT reshaped (that sounds distorted)"""
    return min(g, PEAK / (np.abs(x).max() + 1e-12))

def render_loop(song, out_path, lufs_target=MUSIC_LUFS):
    """Seamless loop: render the tune twice in a row, keep the SECOND pass (it starts with the ringing tails of the first,
    so when the file repeats there is no gap, no click, no cut-off note). Filters are circular, so the seam stays clean."""
    tmp = out_path + ".tmp.wav"
    fluid_render(song.to_bytes(repeat=2, tail_beats=8), tmp, gain=0.35)   # headroom: nothing may clip inside fluidsynth
    a, _ = read_wav(tmp); os.unlink(tmp)
    n = int(round(song.seconds() * SR)); seg = a[n:2 * n].copy()
    k = int(0.01 * SR); w = np.linspace(0, 1, k)[:, None]      # last 10 ms: fade into the audio that really precedes the loop start, so the join has no step
    seg[-k:] = seg[-k:] * (1 - w) + a[n - k:n] * w
    seg = hp(seg, 90, 2, circular=True)   # music stays CLEAN: no bass saturation, no compressor (creator 2026-12-26)
    cut = getattr(song, "lp", WARM_HZ)
    if getattr(song, "breathe", False):   # the filter opens and closes twice per loop, so the seam stays clean
        sweep = (0.5 - 0.5 * np.cos(4 * np.pi * np.arange(len(seg)) / len(seg)))[:, None]
        seg = lp(seg, cut * .65, 2, circular=True) * (1 - sweep) + lp(seg, cut * 1.35, 2, circular=True) * sweep
    else:
        seg = lp(seg, cut, 2, circular=True)
    g = _clean_gain(seg, 10 ** ((lufs_target - lufs(seg, True)) / 20))
    write_wav(out_path, seg * g)
    real = lufs_ffmpeg(out_path)                  # second pass: correct the approximation with ffmpeg's own reading
    if real is not None and abs(real - lufs_target) > 0.15:
        write_wav(out_path, seg * _clean_gain(seg, g * 10 ** ((lufs_target - real) / 20)))
