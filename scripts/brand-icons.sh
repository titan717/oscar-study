#!/usr/bin/env bash
# Render every launcher/app icon from the SVG logo (needs rsvg-convert + ImageMagick).
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/mascot.mjs
B=dasu/assets/brand
R=dasu/android/app/src/main/res
rsvg-convert -w 512 $B/icon.svg -o $B/icon.png
declare -A S=([mdpi]=48 [hdpi]=72 [xhdpi]=96 [xxhdpi]=144 [xxxhdpi]=192)
for d in "${!S[@]}"; do
  n=${S[$d]}
  rsvg-convert -w $n $B/icon.svg -o $R/mipmap-$d/ic_launcher.png
  rsvg-convert -w $((n*9/4)) $B/icon-fg.svg -o $R/mipmap-$d/ic_launcher_foreground.png
done
M=dasu/macos/Runner/Assets.xcassets/AppIcon.appiconset
for n in 16 32 64 128 256 512 1024; do rsvg-convert -w $n $B/icon-rounded.svg -o $M/app_icon_$n.png; done
T=$(mktemp -d)
for n in 16 24 32 48 64 128 256; do rsvg-convert -w $n $B/icon-rounded.svg -o $T/$n.png; done
magick $T/16.png $T/24.png $T/32.png $T/48.png $T/64.png $T/128.png $T/256.png dasu/windows/runner/resources/app_icon.ico
cp $B/icon-rounded.svg public/dasu/icon.svg
echo "icons done"
