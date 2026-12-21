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


def tone(freq, dur, kind="marimba", vel=1.0, decay=None):
    n = int(dur * SR)
    t = np.arange(n) / SR
    if kind == "marimba":  # wooden bar: fundamental + 4th partial that dies fast
        d = decay or 0.32
        x = np.sin(2 * np.pi * freq * t) * env(n, 0.004, d)
        x += 0.22 * np.sin(2 * np.pi * freq * 3.93 * t) * env(n, 0.002, d * 0.18)
        x += 0.08 * np.sin(2 * np.pi * freq * 9.2 * t) * env(n, 0.001, d * 0.06)
    elif kind == "kalimba":  # metal tine: warm body, soft inharmonic shimmer
        d = decay or 0.55
        x = np.sin(2 * np.pi * freq * t) * env(n, 0.005, d)
        x += 0.16 * np.sin(2 * np.pi * freq * 5.4 * t) * env(n, 0.003, d * 0.22)
        x += 0.10 * np.sin(2 * np.pi * freq * 2.0 * t) * env(n, 0.005, d * 0.6)
    elif kind == "bell":  # glassy, very soft
        d = decay or 0.9
        x = np.sin(2 * np.pi * freq * t) * env(n, 0.008, d)
        x += 0.25 * np.sin(2 * np.pi * freq * 2.76 * t) * env(n, 0.006, d * 0.35)
        x += 0.12 * np.sin(2 * np.pi * freq * 5.4 * t) * env(n, 0.004, d * 0.15)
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
    S["tap"] = finish(lowpass(t, 5000), -22)
    # correct: two warm kalimba notes rising a fourth (G5 → C6)
    S["correct"] = finish(reverb(lowpass(mix([(0, tone(note(G5), .6, "kalimba", .8)), (.085, tone(note(C6), .8, "kalimba", 1.0))], .95), 6000), .2), -9)
    # wrong: a gentle low "hmm" stepping down (A4 → F4), muted
    S["wrong"] = finish(reverb(lowpass(mix([(0, tone(note(A4) / 2, .3, "hum", .9)), (.13, tone(note(F4) / 2, .4, "hum", .8, decay=.18))], .6), 1400), .12), -14)
    # combo: a quick bright rising arpeggio (C6 E6 G6)
    S["combo"] = finish(reverb(lowpass(mix([(i * .07, tone(note(n), .7, "marimba", .7 + .1 * i)) for i, n in enumerate([C6, E6, G6])], 1.0), 7000), .22), -10)
    # complete: a calm resolving phrase over a soft pad
    phrase = [(0, C5), (.13, E5), (.26, G5), (.42, C6)]
    parts = [(s, tone(note(n), 1.2, "kalimba", .75)) for s, n in phrase]
    parts += [(.42, 0.18 * tone(note(C4), 1.6, "pad")), (.42, 0.12 * tone(note(G4), 1.6, "pad")), (.58, 0.35 * tone(note(E6), 1.1, "bell"))]
    S["complete"] = finish(reverb(lowpass(mix(parts, 2.0), 6500), .26, 1.2), -8)
    # streak: warm "you kept it going" rise (G5 A5 C6 E6) with a soft bell on top
    parts = [(i * .1, tone(note(n), .9, "marimba", .7)) for i, n in enumerate([G5, A5, C6, E6])]
    parts += [(.4, 0.4 * tone(note(G6), 1.2, "bell")), (.3, 0.14 * tone(note(C4), 1.3, "pad"))]
    S["streak"] = finish(reverb(lowpass(mix(parts, 1.6), 6500), .24, 1.1), -9)
    # unlock: a soft glassy gliss up the scale
    parts = [(i * .05, tone(note(n), .8, "bell", .5 + .08 * i, decay=.5)) for i, n in enumerate([C6, D6, E6, G6, A6])]
    S["unlock"] = finish(reverb(lowpass(mix(parts, 1.2), 7000), .25), -12)
    # chest: a little twinkle of random pentatonic bells over a soft wooden thump
    notes = [C6, E6, G6, A6, D6, G6, C6 + 12]
    parts = [(0, 0.6 * tone(note(C4), .3, "marimba", 1, decay=.09))]
    parts += [(.06 + i * .055 + rng.uniform(0, .02), tone(note(n), .7, "bell", .35 + .05 * rng.random(), decay=.4)) for i, n in enumerate(notes)]
    S["chest"] = finish(reverb(lowpass(mix(parts, 1.4), 7500), .25), -11)
    return S


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "dasu", "assets", "sfx")
    os.makedirs(out, exist_ok=True)
    for k, v in build().items():
        save(os.path.join(out, k + ".wav"), v)
        print(f"{k:9s} {len(v) / SR:.2f}s peak {20 * np.log10(np.max(np.abs(v))):.1f} dBFS")
