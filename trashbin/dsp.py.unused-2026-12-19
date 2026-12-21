#!/usr/bin/env python3
"""Shared audio helpers for make_music.py and make_sfx.py (pure Python, no packages).
Main job: make bass-heavy sounds AUDIBLE on laptop and phone speakers (small_speaker)."""
import math

def lp(x, cutoff, sr):
    """two one-pole low-pass filters in a row (12 dB per octave)"""
    a = 1 - math.exp(-2 * math.pi * cutoff / sr); y, s1, s2 = [], 0.0, 0.0
    for v in x:
        s1 += a * (v - s1); s2 += a * (s1 - s2); y.append(s2)
    return y

def lp_zero_phase(x, cutoff, sr, loop):
    """Low-pass forwards and backwards (no phase shift, so 'x minus low-pass' is a clean high-pass).
    loop=True: the signal is tiled 3x so the ends see their neighbours and a looping track keeps a click-free seam.
    loop=False: the sound is padded with silence so the filter can ring out."""
    L = len(x)
    if loop:
        y = lp(x * 3, cutoff, sr)[L:2 * L]
        return lp(y[::-1] * 3, cutoff, sr)[L:2 * L][::-1]
    pad = [0.0] * int(0.1 * sr)
    y = lp(pad + x + pad, cutoff, sr)
    y = lp(y[::-1], cutoff, sr)[::-1]
    return y[len(pad):len(pad) + L]

def hp_steep(x, cutoff, sr, loop, times=3):
    """a steep high-pass made of several 'signal minus its low-pass' steps"""
    for _ in range(times):
        lo = lp_zero_phase(x, cutoff, sr, loop)
        x = [a - b for a, b in zip(x, lo)]
    return x

def rms_of(x): return (sum(v * v for v in x) / len(x)) ** 0.5 or 1e-9

def low_share(x, sr, loop, cutoff=300):
    """share of the energy below `cutoff` Hz (0..1)"""
    lo = lp_zero_phase(x, cutoff, sr, loop)
    return sum(v * v for v in lo) / (sum(v * v for v in x) or 1e-9)

def small_speaker(x, sr, loop, split=260, hcut=450, htimes=3, drive=3.0, keep=0.2, min_share=0.12):
    """Laptop and phone speakers play almost nothing below ~300 Hz, so a bass line or a thump there is simply not heard.
    Fix: split off everything below `split` Hz (steep filter), saturate that part (this creates harmonics at 3x, 5x ... that the speaker CAN play,
    and the ear hears the missing low note from them), and keep only a little (`keep`) of the real bass for headphones.
    A sound with almost no bass (below `min_share`) is returned unchanged.
    Defaults suit music (melodies live above 260 Hz); sound effects use a higher split (see make_sfx.py)."""
    if low_share(x, sr, loop) < min_share: return x
    hi = hp_steep(x, split, sr, loop)
    lo = [a - b for a, b in zip(x, hi)]
    m = max(abs(v) for v in lo) or 1
    sat = [math.tanh(drive * v / m) for v in lo]
    harm = hp_steep(sat, hcut, sr, loop, htimes)
    gh = 0.8 * rms_of(lo) / rms_of(harm)
    return [h + keep * l + gh * s for h, l, s in zip(hi, lo, harm)]
