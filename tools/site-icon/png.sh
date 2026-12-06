#!/bin/sh
# Renders the PNG icons from the pages make.js wrote, with Chrome (macOS path).
set -e
cd "$(dirname "$0")/../.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for name in favicon-32:32 apple-touch-icon:180; do
  file=${name%%:*}; size=${name##*:}
  "$CHROME" --headless=new --hide-scrollbars --default-background-color=00000000 \
    --window-size=$size,$size --screenshot="assets/icons/$file.png" \
    "file://$PWD/tools/site-icon/.build/$file.html" >/dev/null 2>&1
done
echo "done: assets/icons/favicon-32.png, apple-touch-icon.png"
