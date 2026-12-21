"""Code-composed underscore for the Dasu lesson films.

A felt-piano arpeggio over a warm pad and a soft sub, in a hall made from
decaying noise. Moods are keyed to the film's scene windows so the score
darkens for a story beat and resolves on the end card.

usage: python3 music.py timeline.json out.wav [mood-map json]
"""
import json, sys
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile

SR = 48000
rng = np.random.default_rng(7)
tl = json.load(open(sys.argv[1]))
out = sys.argv[2]
moods = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}
TOTAL = tl['TOTAL']
N = int(TOTAL * SR) + SR
L = np.zeros(N); R = np.zeros(N)

BPM = 72; beat = 60 / BPM; bar = beat * 4
def hz(m): return 440 * 2 ** ((m - 69) / 12)

# chord tables (midi). light = D major colour, dark = B minor colour
LIGHT = [[50, 57, 62, 66, 69, 76], [47, 54, 62, 66, 69, 74], [43, 55, 59, 62, 66, 71], [45, 52, 57, 62, 64, 69]]
DARK = [[47, 54, 59, 62, 66], [43, 55, 59, 62, 67], [40, 52, 55, 59, 64], [42, 54, 57, 61, 66]]
RESOLVE = [50, 57, 62, 66, 69, 74, 78]

def mood_at(t):
    for name, (a, b) in moods.items():
        if a <= t < b: return name
    return 'light'

def pad(t0, dur, notes, amp):
    n = int(dur * SR); t = np.arange(n) / SR
    env = np.minimum(1, t / 1.6) * np.minimum(1, (dur - t) / 1.4).clip(0)
    sigL = np.zeros(n); sigR = np.zeros(n)
    for m in notes:
        f = hz(m)
        for det, side in ((-4, 0), (4, 1)):
            ff = f * 2 ** (det / 1200)
            s = np.sin(2 * np.pi * ff * t) + 0.35 * np.sin(4 * np.pi * ff * t) + 0.12 * np.sin(6 * np.pi * ff * t)
            (sigL if side == 0 else sigR)[:] += s
    k = int(t0 * SR)
    L[k:k + n] += sigL * env * amp / len(notes); R[k:k + n] += sigR * env * amp / len(notes)

def pluck(t0, m, amp, pan):
    dur = 2.4; n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    env = np.exp(-t * 2.6) * np.minimum(1, t / 0.004)
    s = np.sin(2 * np.pi * f * t) + 0.28 * np.sin(4 * np.pi * f * t) * np.exp(-t * 5) + 0.08 * np.sin(6 * np.pi * f * t) * np.exp(-t * 9)
    hammer = rng.standard_normal(n) * np.exp(-t * 300) * 0.05
    s = (s + hammer) * env * amp
    k = int(t0 * SR)
    if k + n > N: n = N - k; s = s[:n]
    L[k:k + n] += s * (1 - pan) ; R[k:k + n] += s * (1 + pan)

def sub(t0, dur, m, amp):
    n = int(dur * SR); t = np.arange(n) / SR
    env = np.minimum(1, t / 0.8) * np.minimum(1, (dur - t) / 0.8).clip(0)
    s = np.sin(2 * np.pi * hz(m - 12) * t) * env * amp
    k = int(t0 * SR); L[k:k + n] += s; R[k:k + n] += s

END = tl['END_CARD']
t = 0.0; i = 0
PATTERN = [0, 2, 4, 3, 5, 3, 4, 2]  # chord-tone indices per half beat, varied by bar
while t < END - 0.2:
    md = mood_at(t)
    table = DARK if md == 'dark' else LIGHT
    ch = table[i % 4]
    amp_pad = 0.11 if md != 'quiet' else 0.07
    pad(t, bar * 1.15, ch[1:], amp_pad)
    sub(t, bar, ch[0], 0.07 if md != 'dark' else 0.10)
    density = {'light': 6, 'dark': 3, 'quiet': 3, 'lift': 8}.get(md, 6)
    for k in range(8):
        if (k * 7 + i * 3) % 8 >= density: continue
        idx = PATTERN[(k + i) % 8] % len(ch)
        m = ch[idx] + (12 if (k + i) % 5 == 0 and md != 'dark' else 0)
        pluck(t + k * beat / 2 + 0.004 * ((k * 13) % 5), m, 0.10 if k % 2 == 0 else 0.07, 0.35 * np.sin(k + i))
    t += bar; i += 1
# resolution on the end card
pad(END, TOTAL - END + 0.5, RESOLVE[1:], 0.13)
sub(END, TOTAL - END, RESOLVE[0], 0.08)
for k, m in enumerate([62, 66, 69, 74]):
    pluck(END + 0.25 + k * beat / 2, m, 0.09, 0.3 * (k - 1.5) / 1.5)

# hall: stereo decaying noise impulse
ir_n = int(2.6 * SR); it = np.arange(ir_n) / SR
irL = rng.standard_normal(ir_n) * np.exp(-it * 2.4); irR = rng.standard_normal(ir_n) * np.exp(-it * 2.4)
sos = butter(2, 5000, 'low', fs=SR, output='sos'); irL = sosfilt(sos, irL); irR = sosfilt(sos, irR)
irL /= np.sqrt((irL ** 2).sum()); irR /= np.sqrt((irR ** 2).sum())
wetL = fftconvolve(L, irL)[:N]; wetR = fftconvolve(R, irR)[:N]
mixL = L * 0.75 + wetL * 0.45; mixR = R * 0.75 + wetR * 0.45
hp = butter(2, 40, 'high', fs=SR, output='sos'); mixL = sosfilt(hp, mixL); mixR = sosfilt(hp, mixR)
n_end = int(TOTAL * SR); fade = int(2.5 * SR)
for ch in (mixL, mixR):
    ch[n_end - fade:n_end] *= np.linspace(1, 0, fade); ch[n_end:] = 0
    ch[:int(1.0 * SR)] *= np.linspace(0, 1, int(1.0 * SR))
st = np.stack([mixL[:n_end], mixR[:n_end]], 1)
st = st / np.abs(st).max() * 0.5
wavfile.write(out, SR, (st * 32767).astype(np.int16))
print('music', out, round(TOTAL, 2), 's')
