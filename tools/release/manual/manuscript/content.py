"""Load the German manuscript in print order, preserving stable page keys."""

import json
from pathlib import Path

MANUSCRIPT = Path(__file__).parent
CHAPTERS = (
    "scenes.json",
    "gallery.json",
    "rhythm.json",
    "editor.json",
    "layers.json",
    "preview.json",
    "start.json",
    "firstSteps.json",
    "lan.json",
    "localApi.json",
    "interface.json",
)
chapters = [json.loads((MANUSCRIPT / chapter).read_text(encoding="utf-8")) for chapter in CHAPTERS]
