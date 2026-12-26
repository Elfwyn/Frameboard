"""Use the same generated examples in the desktop packages and the handbook download."""

from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

# Never collect files from a user's active storyboard or glob the output folders.
EXAMPLES = [
    Path("tmp/pdfs/Beispiele/Bahnsteig.webp"),
    Path("tmp/pdfs/Beispiele/Zug.webp"),
    Path("tmp/pdfs/Beispiele/Storyboard 01.frameboard.json"),
    Path("tmp/pdfs/Beispiele/Am Gleis im Takt.frameboard.json"),
    Path("tmp/pdfs/Drei am Gleis.frameboard.json"),
    Path("tmp/pdfs/Beispiele/Vier Frames.frameboard.json"),
    Path("tmp/pdfs/Beispiele/Probefilm.mkv"),
    Path("tmp/pdfs/Beispiele/Taktspur.mp3"),
    Path("output/release/Zehn Ebenen.frameboard.json"),
]

if __name__ == "__main__":
    target = Path("docs/Beispiele.zip")
    with ZipFile(target.with_suffix(".tmp"), "w") as archive:
        for path in EXAMPLES:
            entry = ZipInfo("Beispiele/" + path.name)
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
    target.with_suffix(".tmp").replace(target)
