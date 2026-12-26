#!/bin/sh
set -eu
cd -- "$(dirname -- "$0")"
for program in ./frameboard ./tools/ffmpeg ./tools/ffprobe; do
    if [ ! -f "$program" ]; then
        echo "Die Datei $program fehlt. Bitte das gesamte ZIP entpacken." >&2
        exit 1
    fi
    [ -x "$program" ] || chmod u+x "$program"
done
missing=$(LC_ALL=C ldd ./frameboard 2>&1 | grep 'not found' || true)
if [ -n "$missing" ]; then
    printf '%s\n' "$missing" "Fehlende Systembibliotheken bitte laut README.txt installieren." >&2
    exit 1
fi
exec ./frameboard "$@"
