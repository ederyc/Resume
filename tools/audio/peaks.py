#!/usr/bin/env python3
"""Prints a track's waveform as a short list of bar heights (0-100), for data-peaks in the
music player (js/soundtrack.js). Needs ffmpeg.

    python3 tools/audio/peaks.py assets/audio/magetender-title-theme.mp3 [bars]
"""
import array, math, subprocess, sys

path = sys.argv[1]
bars = int(sys.argv[2]) if len(sys.argv) > 2 else 120
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '8000',
                      '-f', 's16le', '-'], capture_output=True, check=True).stdout
pcm = array.array('h', raw)
step = len(pcm) / bars
rms = []
for i in range(bars):
    chunk = pcm[int(i * step):int((i + 1) * step)]
    rms.append(math.sqrt(sum(x * x for x in chunk) / max(1, len(chunk))))
# Mastered music sits near one loudness, so stretch the range between the quietest bar and the
# loudest one; that way the piece's shape, its builds and drops, reads at a glance.
lo, hi = min(rms) * 0.7, max(rms) or 1
print(','.join(str(round(8 + 92 * ((r - lo) / (hi - lo)) ** 1.4)) for r in rms))
duration = len(pcm) / 8000
print(f'{int(duration // 60)}:{int(duration % 60):02d}', file=sys.stderr)
