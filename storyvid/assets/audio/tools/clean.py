"""storyvid: objective 'clean sound' checks and style numbers. Pure numpy (no scipy), so it runs wherever dsp.py runs.
Signals are float arrays in -1..1, shape (n,) or (n, channels). Used by measure.py (advisory NOTES, never errors) and ref_measure.py (reference files).
Why: the creator wants CLEAN sound. 'Clean' here = no inter-sample clipping, no DC offset, no clicks inside a sound, no hiss on the music.
The 'style' numbers (onsets per second, tempo, key) come from the creator's reference files (reference_style.json); brightness is NOT a style target
(4 of the 5 references are 8 kbps / 11 kHz mono, which cannot hold anything above ~5 kHz, so their 'mellowness' is partly damage).
Tested 2026-12-21 in a sandbox on synthetic signals: clean melody = no notes; glitch, clipping, DC offset and inter-sample peak are found; 3 notes/s reads 3.0 onsets/s."""
import numpy as np

NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
KS_MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
KS_MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
# Measured on the creator's 5 reference files (reference_style.json: 2.4 to 3.8 onsets/s). Margin added on both sides.
ONSET_RANGE = (1.8, 5.0)          # note onsets per second (sparse)
TP_LIMIT_DB = -1.0                # true peak above this can clip after mp3/aac conversion (TikTok re-encodes)
HISS_LIMIT_PCT = 0.1              # % of music energy above 10 kHz. A GUESS: read the numbers in the table first, then tune.

def mono(x):
    return x if x.ndim == 1 else x.mean(axis=1)

def true_peak_db(x):
    """4x oversampled peak (FFT zero-padding), like the ITU true-peak idea. A sample peak of -3 dB can be -0.1 dB between samples."""
    x = x[:, None] if x.ndim == 1 else x
    tp = 1e-12
    for c in range(x.shape[1]):
        n = len(x[:, c]); X = np.fft.rfft(x[:, c]); Y = np.zeros(2 * n + 1, dtype=complex); Y[:len(X)] = X
        tp = max(tp, float(np.abs(np.fft.irfft(Y, 4 * n) * 4).max()))
    return 20 * np.log10(tp)

def dc_offset(x):
    return float(abs(mono(x).mean()))

def click_count(x, sr):
    """A click = a sudden jump in the 2nd difference while a sound is already playing, with NO new energy after it.
    A sound that STARTS from silence is a normal attack; a new note over a ringing one adds energy after the jump: neither is a click."""
    m = mono(x); d = np.abs(np.diff(m, 2)); w = max(8, int(0.01 * sr))
    local = np.convolve(d, np.ones(2 * w + 1) / (2 * w + 1), mode="same") + 1e-6
    cand = np.where((d > 12 * local) & (d > 0.02))[0]
    lvl = max(8, int(0.02 * sr)); found = []
    for i in cand:
        if i < lvl: continue
        before = np.sqrt(np.mean(m[i - lvl:i - 2] ** 2))
        if before < 0.01: continue                      # starts from silence: a normal attack
        a0, a1 = i + int(0.005 * sr), i + int(0.025 * sr)
        if a1 < len(m) and np.sqrt(np.mean(m[a0:a1] ** 2)) > 1.5 * before: continue   # more energy follows: a NEW NOTE over a ringing one, not a glitch
        if found and i - found[-1] < int(0.005 * sr): continue
        found.append(int(i))
    return len(found)

def hf_share(x, sr, f0=10000):
    """Percent of the energy above f0 (hiss, fizz, aliasing)."""
    m = mono(x)
    if sr / 2 <= f0: return 0.0
    p = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / sr)
    return float(p[f >= f0].sum() / (p.sum() + 1e-12) * 100)

def _flux(m, sr, lo=100, hi=3000, n=2048, hop=512):
    win = np.hanning(n); f = np.fft.rfftfreq(n, 1 / sr); band = (f >= lo) & (f <= hi)
    mag = np.array([np.abs(np.fft.rfft(m[i:i + n] * win))[band] for i in range(0, len(m) - n, hop)])
    fl = np.maximum(np.diff(np.log1p(30 * mag), axis=0), 0).sum(axis=1)
    return fl / (np.median(fl) + 1e-9), hop

def onset_rate(m, sr):
    """Note starts per second (spectral flux 100-3000 Hz, so it works on any bandwidth; at least 120 ms between onsets, so it cannot read above ~8/s)."""
    fl, hop = _flux(m, sr)
    if len(fl) < 10: return 0.0
    med = np.median(fl); thr = med + 2.5 * np.median(np.abs(fl - med)); dist = max(1, int(0.12 * sr / hop)); n = 0; last = -dist
    for i in range(len(fl)):
        lo, hi = max(0, i - dist), min(len(fl), i + dist + 1)
        if fl[i] >= thr and fl[i] == fl[lo:hi].max() and i - last >= dist: n += 1; last = i
    return n / (len(m) / sr)

def tempo_bpm(m, sr):
    """Strongest beat period between 60 and 180 bpm (can be half or double of what you would tap)."""
    fl, hop = _flux(m, sr); fl = fl - fl.mean(); n = len(fl)
    if n < 20: return 0
    ac = np.fft.irfft(np.abs(np.fft.rfft(fl, 2 * n)) ** 2)[:n]
    lo, hi = int(60 / 180 * sr / hop), min(n - 1, int(60 / 60 * sr / hop))
    return int(round(60 * sr / hop / (lo + int(np.argmax(ac[lo:hi])))))

def key_estimate(m, sr, n=4096, hop=2048):
    """Krumhansl-Schmuckler key. Bass-heavy or low-bitrate audio makes this unreliable: look at the correlation (below ~0.8 = a guess)."""
    win = np.hanning(n); f = np.fft.rfftfreq(n, 1 / sr); sel = (f >= 65) & (f <= 2100)
    mag = np.array([np.abs(np.fft.rfft(m[i:i + n] * win))[sel] for i in range(0, len(m) - n, hop)])
    pc = (np.round(12 * np.log2(f[sel] / 440.0) + 69).astype(int)) % 12
    chroma = np.array([mag[:, pc == k].sum() for k in range(12)]); best = (-2.0, "?")
    for t in range(12):
        for name, prof in (("major", KS_MAJ), ("minor", KS_MIN)):
            c = float(np.corrcoef(chroma, np.roll(prof, t))[0, 1])
            if c > best[0]: best = (c, f"{NOTES[t]} {name}")
    return best[1], round(best[0], 2)

def edge_jump(x):
    """Biggest sample at the very start or end of a sound. A sound that does not start and end near zero clicks when played (cut-off tails)."""
    m = mono(x)
    return float(max(abs(m[0]), abs(m[-1])))

def audit(x, sr, kind, loop=False):
    """Returns (numbers, notes). Notes are ADVISORY (listen before you change anything); the old measure.py flags stay the real gate.
    CLICK? only for MUSIC: on 2026-12-21 it flagged normal hits of thud, drum_roll, footsteps and knocks (a new hit over a ringing tail looks like a glitch). Effects get the EDGE check instead."""
    m = mono(x); tp = true_peak_db(x); dc = dc_offset(x); ck = click_count(x, sr) if kind == "music" else 0; notes = []
    if tp > TP_LIMIT_DB: notes.append(f"TP({tp:+.1f}dB)")
    if dc > 0.002: notes.append(f"DC({dc:.4f})")
    if ck: notes.append(f"CLICK?({ck})")
    nums = dict(tp=tp, dc=dc, clicks=ck)
    if kind == "sfx" and not loop:
        ej = edge_jump(x); nums["edge"] = ej
        if ej > 0.01: notes.append(f"EDGE({ej:.3f}: starts or ends away from zero = a click)")
    if kind == "music":
        hf = hf_share(x, sr); on = onset_rate(m, sr); nums.update(hf=hf, onsets=on)
        if hf > HISS_LIMIT_PCT: notes.append(f"HISS({hf:.2f}%)")
        if not (ONSET_RANGE[0] <= on <= ONSET_RANGE[1]): notes.append(f"STYLE(onsets {on:.1f}/s, want {ONSET_RANGE[0]}-{ONSET_RANGE[1]})")
    return nums, notes
