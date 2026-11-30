#!/bin/sh
# Regenerates the share image and browser icons from design/og.html and assets/icons/favicon.svg.
# Needs Google Chrome and ImageMagick (brew install imagemagick). Run from anywhere: sh design/render.sh
set -e
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

shot() { # shot <url> <width> <height> <out.png>
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --allow-file-access-from-files --virtual-time-budget=4000 --default-background-color=00000000 \
    --window-size="$2,$3" --screenshot="$4" "$1" >/dev/null 2>&1
}

# Share image (1200x630)
shot "file://$PWD/design/og.html" 1200 630 "$TMP/og.png"
magick "$TMP/og.png" -strip -quality 88 -sampling-factor 4:2:0 assets/images/og-audrey-derifaj.jpg

# Icons: render the SVG large, then downsample
printf '<html><body style="margin:0"><img src="%s" style="width:1024px;height:1024px;display:block"></body></html>' \
  "file://$PWD/assets/icons/favicon.svg" > "$TMP/icon.html"
shot "file://$TMP/icon.html" 1024 1024 "$TMP/icon.png"
for s in 512 192; do magick "$TMP/icon.png" -resize ${s}x${s} -strip "assets/icons/icon-$s.png"; done
# Apple touch icon: iOS rounds corners itself, so give it a full-bleed square
magick "$TMP/icon.png" -background '#002D56' -flatten -resize 180x180 -strip assets/icons/apple-touch-icon.png
magick "$TMP/icon.png" -define icon:auto-resize=48,32,16 favicon.ico

echo "Rendered og image, favicon.ico, apple-touch-icon and manifest icons."
