"""Generate the A4 field guide from the example project and UI captures."""

import argparse
import json
import os
from pathlib import Path

from fontTools.ttLib import TTFont as WebFont
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

from tools.release.manual.manuscript.content import chapters

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--en", action="store_true", help="English PDF only, using English screenshots")
english = parser.parse_args().en
if english:
    from tools.release.manual.manuscript.english import translate

    chapters = translate(chapters)


def localise(de, en):
    """Choose a label for the selected edition.

    :param de: German wording.
    :param en: English wording.
    :returns: Localized label.
    """
    return en if english else de


# Produce the offline reader and the print edition together, with identical crops.
illustrations = Path("public/handbook")
if not english:
    illustrations.mkdir(parents=True, exist_ok=True)
reader = []
pictures = []
tmp = Path("tmp/pdfs")
dest = Path("output/pdf") / localise("Frameboard-Handbuch.pdf", "Frameboard-User-Guide.pdf")
dest.parent.mkdir(exist_ok=True, parents=True)
fontdir = Path(os.environ.get("MANUAL_FONTS", "/usr/share/fonts/TTF"))
web = WebFont("node_modules/@fontsource/kalam/files/kalam-latin-400-normal.woff")
web.flavor = None
web.save(tmp / "Kalam.ttf")
for key, path in [
    ("R", "FiraSans-Regular"),
    ("B", "FiraSans-SemiBold"),
    ("H", "FiraSans-Bold"),
    ("M", "DejaVuSansMono"),
]:
    fonts.registerFont(TTFont(key, str(fontdir / (path + ".ttf"))))
fonts.registerFont(TTFont("K", str(tmp / "Kalam.ttf")))
W, H = A4
c = canvas.Canvas(str(dest), pagesize=A4, pageCompression=1, lang=localise("de-DE", "en-GB"))
c.setTitle(localise("Frameboard  |  Benutzerhandbuch", "Frameboard  |  User Guide"))
c.showOutline()
c.setAuthor("Frameboard")
c.setSubject(
    localise(
        "Storyboard, Kamera, Bildmontage und Schnittvorbereitung",
        "Storyboards, camera moves, compositing and preparing an edit",
    )
)
version = json.loads(Path("package.json").read_text())["version"]
