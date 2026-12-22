#!/bin/sh
set -eu
project=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
export FRAMEBOARD_DIR="${FRAMEBOARD_DIR:-$project/storyboard}"
exec "$project/src-tauri/target/release/frameboard" "$@"
