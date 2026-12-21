#!/usr/bin/env python3
"""Dasu's calm sound set, synthesised from scratch (no samples, so it is ours, CC0).

Design rules:
- one palette: soft wooden marimba and kalimba tones on a C major pentatonic
  scale, so every sound fits with every other sound
- soft attacks (no clicks), short tails, a little warm room reverb
- quiet, low-passed and never harsh; "wrong" is a gentle low "hmm", not a buzzer
- peaks well under full scale, so nothing startles in a quiet room at night

Usage: python3 scripts/sfx_calm.py [outdir]   (default dasu/assets/sfx)
"""
import os, sys, wave
import numpy as np
from scipy.signal import lfilter, butter

SR = 44100
rng = np.random.default_rng(7)


def note(n):
    """MIDI note number to Hz."""
    return 440.0 * 2 ** ((n - 69) / 12)


def env(n, attack=0.006, decay=0.35):
    t = np.arange(n) / SR
    a = np.clip(t / attack, 0, 1)
    a = 0.5 - 0.5 * np.cos(np.pi * a)  # raised-cosine attack: no click
    return a * np.exp(-t / decay)


def tone(freq, dur, kind="marimba", vel=1.0, decay=None, attack=None):
    n = int(dur * SR)
    t = np.arange(n) / SR
    if kind == "marimba":  # wooden bar: fundamental + 4th partial that dies fast
        d = decay or 0.32
        x = np.sin(2 * np.pi * freq * t) * env(n, attack or 0.004, d)
        x += 0.22 * np.sin(2 * np.pi * freq * 3.93 * t) * env(n, 0.002, d * 0.18)
        if freq * 9.2 < 9000:  # drop the glassy top partial on high notes
            x += 0.08 * np.sin(2 * np.pi * freq * 9.2 * t) * env(n, 0.001, d * 0.06)
    elif kind == "kalimba":  # metal tine: warm body, soft inharmonic shimmer
        d = decay or 0.55
        x = np.sin(2 * np.pi * freq * t) * env(n, 0.005, d)
        x += 0.08 * np.sin(2 * np.pi * freq * 5.4 * t) * env(n, 0.003, d * 0.22)
        x += 0.10 * np.sin(2 * np.pi * freq * 2.0 * t) * env(n, 0.005, d * 0.6)
    elif kind == "bell":  # glassy, very soft
        d = decay or 0.9
        x = np.sin(2 * np.pi * freq * t) * env(n, 0.008, d)
        x += 0.15 * np.sin(2 * np.pi * freq * 2.76 * t) * env(n, 0.006, d * 0.35)
        x += 0.04 * np.sin(2 * np.pi * freq * 5.4 * t) * env(n, 0.004, d * 0.15)
    elif kind == "hum":  # soft rounded low tone for "not quite"
        d = decay or 0.22
        vib = 1 + 0.004 * np.sin(2 * np.pi * 5 * t)
        x = np.sin(2 * np.pi * freq * vib * t) * env(n, 0.03, d)
        x += 0.18 * np.sin(2 * np.pi * freq * 2 * t) * env(n, 0.03, d * 0.6)
    elif kind == "pad":
        d = decay or 1.2
        a = np.clip(t / 0.25, 0, 1)
        x = (np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 2.003 * t)) * a * np.exp(-t / d)
    return vel * x


def lowpass(x, hz):
    b, a = butter(2, hz / (SR / 2))
    return lfilter(b, a, x)


def highpass(x, hz):
    b, a = butter(1, hz / (SR / 2), "high")
    return lfilter(b, a, x)


def reverb(x, mix=0.18, size=1.0):
    """Small warm room: Schroeder combs + allpasses, darkened."""
    combs = [(1557, .80), (1617, .79), (1491, .78), (1422, .77)]
    y = np.zeros(len(x) + int(SR * 0.6 * size))
    xp = np.concatenate([x, np.zeros(len(y) - len(x))])
    for d, g in combs:
        d = int(d * size)
        a = np.zeros(d + 1); a[0] = 1; a[d] = -g * 0.92
        y += lfilter([1], a, xp)
    for d, g in [(225, .7), (556, .7)]:
        b = np.zeros(d + 1); b[0] = -g; b[d] = 1
        a = np.zeros(d + 1); a[0] = 1; a[d] = -g
        y = lfilter(b, a, y)
    y = lowpass(y, 3800) * 0.25
    return (1 - mix) * xp + mix * y


def mix(parts, total):
    out = np.zeros(int(total * SR))
    for start, sig in parts:
        i = int(start * SR)
        j = min(len(out), i + len(sig))
        out[i:j] += sig[: j - i]
    return out


def finish(x, peak_db, tail=0.012):
    x = highpass(x, 90)
    # fade out the last few ms so nothing clicks
    n = int(tail * SR)
    x[-n:] *= np.linspace(1, 0, n) ** 2
    # trim trailing silence (below -60 dB)
    thr = np.max(np.abs(x)) * 1e-3
    idx = np.nonzero(np.abs(x) > thr)[0]
    if len(idx):
        x = x[: min(len(x), idx[-1] + int(0.02 * SR))]
        n = min(len(x) // 4, int(0.03 * SR))
        x[-n:] *= np.linspace(1, 0, n) ** 2
    x = np.tanh(x * 1.1) / np.tanh(1.1)  # gentle soft clip for warmth
    x = x / (np.max(np.abs(x)) + 1e-9) * 10 ** (peak_db / 20)
    return x


def save(path, x):
    pcm = np.int16(np.clip(x, -1, 1) * 32767)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())


# C major pentatonic, MIDI
C5, D5, E5, G5, A5 = 72, 74, 76, 79, 81
C6, D6, E6, G6, A6 = 84, 86, 88, 91, 93
C4, E4, G4, A4, F4, D4 = 60, 64, 67, 69, 65, 62


def build():
    S = {}
    # tap: a tiny soft wooden "tok", felt more than heard
    t = tone(note(A5), .09, "marimba", .9, decay=.035)
    t += 0.15 * lowpass(rng.standard_normal(len(t)), 2500) * env(len(t), .001, .006)
    S["tap"] = finish(lowpass(t, 5000), -18)
    # correct: two short warm kalimba notes rising a fourth (G5 -> C6); heard most, so kept quiet and tight
    S["correct"] = finish(reverb(lowpass(mix([(0, tone(note(G5), .35, "kalimba", .8, decay=.24)), (.085, tone(note(C6), .5, "kalimba", 1.0, decay=.24))], .6), 3500), .12), -13)
    # wrong: a soft muted wooden step down a tone (D5 -> C5): "not quite", never a buzzer
    S["wrong"] = finish(reverb(lowpass(mix([(0, tone(note(D5), .25, "marimba", .7, decay=.2, attack=.012)), (.12, tone(note(C5), .3, "marimba", .55, decay=.2, attack=.012))], .45), 2200), .16), -16)
    # combo: a quick wooden arpeggio (G5 C6 E6)
    parts = [(i * .06, tone(note(n), .5, "marimba", .7 + .1 * i, decay=.22)) for i, n in enumerate([C6, E6, G6])]
    parts += [(.12, 0.08 * tone(note(G6), .5, "bell", decay=.3))]
    S["combo"] = finish(reverb(lowpass(mix(parts, .7), 3500), .18), -12)
    # complete: a calm resolving phrase over a soft pad
    phrase = [(0, C5), (.12, E5), (.24, G5), (.38, C6)]
    parts = [(s, tone(note(n), 1.0, "kalimba", .75)) for s, n in phrase]
    parts += [(.38, 0.18 * tone(note(C4), 1.1, "pad", decay=.8)), (.38, 0.12 * tone(note(G4), 1.1, "pad", decay=.8)), (.52, 0.2 * tone(note(E6), .9, "bell"))]
    S["complete"] = finish(reverb(lowpass(mix(parts, 1.3), 4500), .24, 1.2), -10)
    # streak: kalimba rise G5 C6 E6 over a warm pad ("you kept it going")
    parts = [(0, tone(note(E6), .5, "kalimba", .7)), (.14, tone(note(G6), .8, "kalimba", .8, decay=.6))]
    parts += [(.14, 0.14 * tone(note(G4), .9, "pad", decay=.6)), (.14, 0.1 * tone(note(C5), .9, "pad", decay=.6))]
    S["streak"] = finish(reverb(lowpass(mix(parts, 1.0), 4000), .22, 1.1), -11)
    # unlock: a soft gliss up the scale, an octave lower than before
    parts = [(i * .06, tone(note(n), .7, "bell", .5 + .08 * i, decay=.35)) for i, n in enumerate([C5, D5, E5, G5, A5])]
    S["unlock"] = finish(reverb(lowpass(mix(parts, .9), 5000), .3), -12)
    # chest: a wooden lid thump, then a small five-note twinkle
    notes = [G5, C6, E6, G6, C6]
    parts = [(0, 0.6 * tone(note(G4), .3, "marimba", 1, decay=.12, attack=.008))]
    parts += [(.06 + i * .07 + rng.uniform(-.01, .01), tone(note(n), .6, "bell", .35 + .05 * rng.random(), decay=.35)) for i, n in enumerate(notes)]
    S["chest"] = finish(reverb(lowpass(mix(parts, 1.1), 4500), .22), -10)
    return S


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "dasu", "assets", "sfx")
    os.makedirs(out, exist_ok=True)
    for k, v in build().items():
        save(os.path.join(out, k + ".wav"), v)
        print(f"{k:9s} {len(v) / SR:.2f}s peak {20 * np.log10(np.max(np.abs(v))):.1f} dBFS")
