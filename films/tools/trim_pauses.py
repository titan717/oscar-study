"""Shorten any pause longer than MAX in narration takes (keeps a _raw copy).
usage: python3 trim_pauses.py take.wav [take.wav ...]"""
import re, subprocess, sys, shutil, os
import numpy as np
from scipy.io import wavfile
MAX, KEEP = 1.0, 0.7
for p in sys.argv[1:]:
    raw = p[:-4] + '_raw.wav'
    if not os.path.exists(raw): shutil.copy(p, raw)
    err = subprocess.run(['ffmpeg', '-i', raw, '-af', f'silencedetect=n=-40dB:d={MAX}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]; e = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    sr, x = wavfile.read(raw); keep = []; pos = 0
    for a, b in zip(s, e):
        if a < 0.05 or b > len(x) / sr - 0.05: continue  # leave head and tail alone
        mid_a = int((a + KEEP / 2) * sr); mid_b = int((b - KEEP / 2) * sr)
        keep.append(x[pos:mid_a]); pos = mid_b
    keep.append(x[pos:]); y = np.concatenate(keep)
    wavfile.write(p, sr, y); print(os.path.basename(p), round(len(x) / sr, 2), '->', round(len(y) / sr, 2))
