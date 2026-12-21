"""WebVTT captions for a lesson film.

Each script row is one take. Sentences inside a take are timed by
character share, then snapped to the nearest detected pause so a cue
never changes mid-word.

usage: python3 captions.py FILM_DIR  -> FILM_DIR/out/captions.vtt
"""
import csv, json, os, re, subprocess, sys

d = sys.argv[1]; A = os.path.join(d, 'audio')
tl = json.load(open(os.path.join(A, 'timeline.json')))
rows = list(csv.DictReader(open(os.path.join(d, 'script', 'script-table.csv'))))

def take(rid):
    p = os.path.join(A, 'takes', rid + '.wav')
    return p if os.path.exists(p) else p[:-4] + '.flac'

def pauses(rid):
    r = subprocess.run(['ffmpeg', '-i', take(rid), '-af', 'silencedetect=n=-40dB:d=0.2', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    e = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return list(zip(s, e))

def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{s:06.3f}'

def chunks(sentence, limit=84):
    # split long sentences at commas or colons into readable two-line cues
    if len(sentence) <= limit: return [sentence]
    parts = re.split(r'(?<=[,:;])\s+', sentence); out = ['']
    for p in parts:
        if out[-1] and len(out[-1]) + len(p) + 1 > limit: out.append(p)
        else: out[-1] = (out[-1] + ' ' + p).strip()
    return out

cues = []
for r in rows:
    rid = r['id']; start = tl['at'][rid]; D = tl['durations'][rid]
    ps = pauses(rid)
    sents = [c for s in re.split(r'(?<=[.?!])\s+', r['text'].strip()) if s for c in chunks(s)]
    total = sum(len(s) for s in sents); acc = 0; t0 = ps[0][1] if ps and ps[0][0] < 0.05 else 0.0
    base = t0; speech = D - t0
    for i, s in enumerate(sents):
        acc += len(s)
        if i == len(sents) - 1: t1 = D
        else:
            guess = base + speech * acc / total
            near = min(ps, key=lambda p: abs((p[0] + p[1]) / 2 - guess), default=None)
            t1 = (near[0] + near[1]) / 2 if near and abs((near[0] + near[1]) / 2 - guess) < 1.2 else guess
        cues.append((start + t0, start + t1, s)); t0 = t1

def wrap(s, w=42):
    if len(s) <= w: return s
    words = s.split(); best = None
    for k in range(1, len(words)):
        a, b = ' '.join(words[:k]), ' '.join(words[k:])
        score = max(len(a), len(b))
        if best is None or score < best[0]: best = (score, a + '\n' + b)
    return best[1]

os.makedirs(os.path.join(d, 'out'), exist_ok=True)
with open(os.path.join(d, 'out', 'captions.vtt'), 'w') as f:
    f.write('WEBVTT\n\n')
    for i, (a, b, s) in enumerate(cues, 1):
        f.write(f'{i}\n{ts(a)} --> {ts(max(b, a + 0.8))}\n{wrap(s)}\n\n')
print(len(cues), 'cues')
