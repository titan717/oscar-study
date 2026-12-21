#!/usr/bin/env bash
# Package a rendered lesson film: 1080p + 720p H.264/AAC (faststart) and a poster.
# usage: deliver.sh FILM_DIR SLUG POSTER_SECONDS
set -euo pipefail
d=$1; slug=$2; poster=${3:-5}
v=$d/hf/renders/video.mp4; a=$d/audio/master.wav; o=$d/out; mkdir -p "$o"
ffmpeg -v error -y -i "$v" -i "$a" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 23 -maxrate 4500k -bufsize 9000k -pix_fmt yuv420p -tune animation \
  -c:a aac -b:a 192k -shortest -movflags +faststart "$o/$slug-1080p.mp4"
ffmpeg -v error -y -i "$o/$slug-1080p.mp4" -vf scale=1280:720:flags=lanczos -c:v libx264 -preset medium -crf 24 -maxrate 2200k -bufsize 4400k -pix_fmt yuv420p -tune animation \
  -c:a aac -b:a 128k -movflags +faststart "$o/$slug-720p.mp4"
ffmpeg -v error -y -ss "$poster" -i "$v" -frames:v 1 -vf scale=1280:720:flags=lanczos -q:v 3 "$o/$slug-poster.jpg"
ls -la "$o"
