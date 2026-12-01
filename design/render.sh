#!/bin/sh
# Regenerates the share image (from design/og.html) and the browser icons (from the shield in courage.png).
# Needs Google Chrome and ImageMagick (brew install imagemagick). Run from anywhere: sh design/render.sh
set -e
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
IMG=src/assets/images
ICONS=src/assets/icons
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$ICONS"

# Share image (1200x630)
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --allow-file-access-from-files --virtual-time-budget=4000 \
  --window-size=1200,630 --screenshot="$TMP/og.png" "file://$PWD/design/og.html" >/dev/null 2>&1
magick "$TMP/og.png" -strip -quality 88 -sampling-factor 4:2:0 "$IMG/og-image.jpg"

# Icons: the shield only (the two stars above it are dropped so it stays legible at 16px), centered on a square
magick "$IMG/courage.png" -crop 635x815+195+196 +repage -background none -gravity center -extent 815x815 "$TMP/shield.png"
for s in 512 192; do magick "$TMP/shield.png" -resize ${s}x${s} -strip "$ICONS/icon-$s.png"; done
# Apple touch icon: iOS rounds corners itself, so give it a full-bleed navy square with padding
magick "$TMP/shield.png" -resize 150x150 -background '#002D56' -gravity center -extent 180x180 -strip "$ICONS/apple-touch-icon.png"
magick "$TMP/shield.png" -define icon:auto-resize=48,32,16 src/favicon.ico

echo "Rendered og-image.jpg, favicon.ico, apple-touch-icon and 192/512 icons."
