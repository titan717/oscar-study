"""Mix narration, score and spot effects for one lesson film.

usage: python3 mix.py FILM_DIR
reads  FILM_DIR/audio/{timeline.json,cues.json,music.wav,takes/rNN.wav}
writes FILM_DIR/audio/premix.wav (48 kHz stereo, pre-loudness)
"""
import json, sys, os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt

SR = 48000
d = sys.argv[1]; A = os.path.join(d, 'audio')
tl = json.load(open(os.path.join(A, 'timeline.json')))
cues = json.load(open(os.path.join(A, 'cues.json')))
SFX = os.environ.get('SFX_DIR', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'render_1', 'master'))
N = int(tl['TOTAL'] * SR)

def load(p):
    if not os.path.exists(p) and os.path.exists(p[:-4] + '.flac'):  # repo keeps takes as FLAC
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p[:-4] + '.flac', p], check=True)
    sr, x = wavfile.read(p)
    x = x.astype(np.float64) / (32768 if x.dtype == np.int16 else (2 ** 31 if x.dtype == np.int32 else 1))
    if x.ndim == 1: x = np.stack([x, x], 1)
    if sr != SR:
        g = np.gcd(sr, SR); x = resample_poly(x, SR // g, sr // g, axis=0)
    return x

def place(bus, x, t, gain_db=0, pan=0.0):
    k = int(round(t * SR)); x = x * 10 ** (gain_db / 20)
    if pan: x = x * np.array([1 - max(pan, 0), 1 + min(pan, 0)])
    n = min(len(x), N - k)
    if n > 0: bus[k:k + n] += x[:n]

voice = np.zeros((N, 2)); fx = np.zeros((N, 2))
# narration: gentle high-pass and a little presence, peak-normalised per take so lines sit level
hp = butter(2, 70, 'high', fs=SR, output='sos')
for rid, t in tl['at'].items():
    x = load(os.path.join(A, 'takes', rid + '.wav'))
    x = sosfilt(hp, x, axis=0)
    rms = np.sqrt((x ** 2).mean()); x = x * (0.1 / rms)
    place(voice, x, t)

cache = {}
for c in cues:
    name = c['sfx']
    if name not in cache:
        x = load(os.path.join(SFX, name + '_01.wav')); cache[name] = x / (np.abs(x).max() + 1e-9) * 0.5
    x = cache[name]
    if 'len' in c: x = x[:int(c['len'] * SR)] * np.linspace(1, 0, int(c['len'] * SR))[:, None][:len(x)]
    place(fx, x, c['t'], c.get('db', -14), c.get('pan', 0.0))

music = load(os.path.join(A, 'music.wav'))[:N]
music = np.pad(music, ((0, N - len(music)), (0, 0)))
# duck the score under the voice: envelope of the narration, smoothed
env = np.sqrt(np.convolve((voice[:, 0] ** 2), np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same'))
active = (env > 0.02).astype(float)
k = int(0.4 * SR); active = np.convolve(active, np.ones(k) / k, 'same')
duck = 10 ** ((-9 * active) / 20)
mus_gain = 10 ** (-7 / 20)
mix = voice + fx + music * (duck[:, None] * mus_gain)
mix = mix / max(1.0, np.abs(mix).max() / 0.9)
wavfile.write(os.path.join(A, 'premix.wav'), SR, (mix * 32767).astype(np.int16))
print('premix', round(N / SR, 2), 's')
