#!/usr/bin/env bash
# Two-pass loudness master: -16 LUFS integrated, about -1.5 dBTP, 48 kHz stereo.
# usage: master.sh FILM_DIR   (premix.wav -> master.wav)
set -euo pipefail
A=$1/audio
J=$(ffmpeg -hide_banner -i "$A/premix.wav" -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i "$A/premix.wav" -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,alimiter=limit=0.89" -ar 48000 -ac 2 "$A/master.wav"
# trim to target: a final gain from the measured loudness, then a true-peak safe limiter
I=$(ffmpeg -hide_banner -i "$A/master.wav" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
mv "$A/master.wav" "$A/master_pre.wav"
ffmpeg -v error -y -i "$A/master_pre.wav" -af "volume=$(python3 -c "print(-16-($I))")dB,alimiter=limit=0.82:level=false:attack=2:release=60" -ar 48000 -ac 2 "$A/master.wav"
rm "$A/master_pre.wav"
ffmpeg -hide_banner -i "$A/master.wav" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
