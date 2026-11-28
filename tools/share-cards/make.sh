#!/bin/sh
# Regenerates the link-preview cards (assets/share/) and the icons (assets/icons/).
# macOS only (uses Swift + AppKit). Run from anywhere: sh tools/share-cards/make.sh
#
# To add a project: add a `card` line below, then add the matching og: tags to its page
# (copy them from another case-study page and change the file names).
set -e
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
cd "$here"

# The site's fonts, from Google Fonts (not committed; fetched once).
mkdir -p fonts
fetch() { [ -f "fonts/$1" ] || curl -sSfo "fonts/$1" "$2"; }
fetch Fraunces-600.ttf https://fonts.gstatic.com/s/fraunces/v38/6NUh8FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0K7iN7hzFUPJH58njr1a03gg7S2nfgRYIcaRyjDg.ttf
fetch PlexSans-500.ttf https://fonts.gstatic.com/s/ibmplexsans/v23/zYXGKVElMYYaJe8bpLHnCwDKr932-G7dytD-Dmu1swZSAXcomDVmadSD2FlzAA.ttf
fetch PlexMono-500.ttf https://fonts.gstatic.com/s/ibmplexmono/v23/-F6qfjptAgt5VM-kVkqdyU8n3twJ8lc.ttf

swiftc -O cards.swift -o cards

a="$root/assets"
mkdir -p "$a/share" "$a/icons"
./cards home "$a/hero/desk.webp" "$a/share/home.jpg"
# card <source image> <name> <title> <subtitle> <anchorY: 0 keeps the top, 1 the bottom>
card() { ./cards project "$a/images/$1" "$a/share/$2.jpg" "$3" "$4" "$5"; }
card magetender/hero.webp            magetender            "Magetender"            "Eder Yepez Cuevas · Out now on Steam"         0.2
card haul-board/hero.webp            haul-board            "Haul Board"            "Eder Yepez Cuevas · UX/UI concept"            0
card steadyhand/board.webp           steadyhand            "Steadyhand"            "Eder Yepez Cuevas · UX/UI concept"            0.15
card elaborate-backgrounds/beach-day.webp elaborate-backgrounds "Elaborate Backgrounds" "Eder Yepez Cuevas · Browser wallpaper editor" 0.5

./cards icon "$a/icons/favicon-32.png" 32 tile
./cards icon "$a/icons/apple-touch-icon.png" 180
echo "done: assets/share/ and assets/icons/"
