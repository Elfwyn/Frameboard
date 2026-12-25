"""Generate the A4 field guide from the example project and UI captures."""

import argparse
import json
import os
from io import BytesIO
from pathlib import Path

from fontTools.ttLib import TTFont as WebFont
from manual_content import chapters
from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--en", action="store_true", help="English PDF only, using English screenshots")
english = parser.parse_args().en
if english:
    from manual_english import translate
    chapters = translate(chapters)


def localise(de, en):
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
c.setSubject(localise("Storyboard, Kamera, Bildmontage und Schnittvorbereitung", "Storyboards, camera moves, compositing and preparing an edit"))
ink = "#1D2D48"
slate = "#435671"
faint = "#B9C3CA"
red = "#B6372E"
blue = "#295EB8"
green = "#116649"
paper = "#FFFDF7"
pale = "#EDF1F5"
rose = "#FCF0E7"
white = "#FFFFFF"
tutorial = "#00665E"
version = json.loads(Path("package.json").read_text())["version"]
register_step = 14.15
L = 39
R = W - L
width = R - L


def rect(x, y, w, h, fill=None, stroke=None, lw=0.6):
    if fill:
        c.setFillColor(HexColor(fill))
    if stroke:
        c.setStrokeColor(HexColor(stroke))
    c.setLineWidth(lw)
    c.rect(x, H - y - h, w, h, fill=bool(fill), stroke=bool(stroke))


def line(x, y, x2, y2, color=faint, lw=0.6):
    c.setLineWidth(lw)
    c.setStrokeColor(HexColor(color))
    c.line(x, H - y, x2, H - y2)


def txt(x, y, t, size=11, f="R", color=ink, align="left", maxw=None):
    if maxw and fonts.stringWidth(t, f, size) > maxw + 0.1:
        raise ValueError((n, t, fonts.stringWidth(t, f, size), maxw))
    c.setFillColor(HexColor(color))
    c.setFont(f, size)
    {"left": c.drawString, "right": c.drawRightString, "center": c.drawCentredString}[
        align
    ](x, H - y, t)


def par(x, y, t, w, size=11.6, lead=16.2, f="R", color=ink, limit=None):
    lines = simpleSplit(t, f, size, w)
    if limit and y + (len(lines) - 1) * lead > limit:
        raise ValueError((n, t, lines, y + (len(lines) - 1) * lead, limit))
    for a in lines:
        txt(x, y, a, size, f, color, maxw=w + 0.5)
        y += lead
    return y


def pic(name, x, y, w, h=None, crop=None, frame=True):
    path = (
        Path("storyboard/images") / (name + ".webp")
        if name.endswith("-clean")
        else tmp / (name + ".png")
    )
    im = Image.open(path).convert("RGB")
    if crop == "fit":
        # A translated dialog may be wider than its allotted column.
        if h * im.width > w * im.height:
            h1 = w * im.height / im.width
            y += (h - h1) / 2
            h = h1
        w1 = h * im.width / im.height
        x += (w - w1) / 2
        w = w1
    elif crop:
        a, b, d, e = crop
        im = im.crop(
            (
                round(im.width * a),
                round(im.height * b),
                round(im.width * d),
                round(im.height * e),
            )
        )
    if h is None:
        h = im.height * w / im.width
    else:
        f = im.width * h / w
        if f <= im.height:
            t = (im.height - f) / 2
            im = im.crop((0, round(t), im.width, round(t + f)))
        else:
            f = im.height * w / h
            a = (im.width - f) / 2
            im = im.crop((round(a), 0, round(a + f), im.height))
    if n >= 3:
        filename = f"{item[0]}-{len(pictures)}.webp"
        if not english:
            im.save(illustrations / filename, quality=91, method=5)
        pictures.append(filename)
    data = BytesIO()
    im.save(data, format="JPEG", quality=92, optimize=True, subsampling=0)
    data.seek(0)
    c.drawImage(ImageReader(data), x, H - y - h, w, h)
    if frame:
        rect(x, y, w, h, stroke=slate, lw=0.55)
    return y + h


def dot(x, y, i):
    c.setStrokeColor(HexColor(white))
    c.setLineWidth(1.3)
    c.setFillColor(HexColor(red))
    c.circle(x, H - y, 9.3, fill=1, stroke=1)
    txt(x, y + 3.4, str(i), 10, "H", white, "center")


n = 1
rect(0, 0, W, H, paper)
c.bookmarkPage("p1")
c.addOutlineEntry("Frameboard", "p1")
txt(L, 40, localise("HANDBUCH     /     WINDOWS  +  LINUX", "USER GUIDE     /     WINDOWS  +  LINUX"), 10, "M", slate)
txt(R, 40, localise(f"AUSGABE  {version}", f"EDITION  {version}"), 10, "M", red, "right")
line(L, 54, R, 54, ink, 1)
txt(L - 3, 136, "Frameboard", 68, "H")
txt(L + 1, 174, localise("So planst du deinen Film.", "Plan your film, shot by shot."), 23, "K", red)
pic("bahnsteig-clean", L, 210, width)
line(L + 55, 272, L + 143, 272, red, 2)
line(L + 143, 272, L + 130, 265, red, 2)
line(L + 143, 272, L + 130, 279, red, 2)
rect(L + 318, 256, 184, 103.5, stroke=green, lw=1.5)
for i, (name, tag) in enumerate(
    [
        ("blick-clean", localise("02    NAHAUFNAHME", "02    MEDIUM CLOSE-UP")),
        ("ticket-clean", localise("03    DETAIL", "03    EXTREME CLOSE-UP")),
        ("einfahrt-clean", localise("04    HALBTOTALE", "04    FULL SHOT")),
    ]
):
    x = L + i * (width + 6) / 3
    pic(name, x, 507, (width - 12) / 3)
    txt(x, 620, tag, 8.7, "M", slate)
txt(L, 675, localise("Wie arbeitest du mit Frameboard?", "What can you do with Frameboard?"), 24, "B")
par(
    L,
    703,
    localise("Mit Frameboard planst du Szenen und spielst sie mit Musik ab. Du kannst dein Storyboard als PDF oder Projektdatei weitergeben. Den fertigen Film erstellst du später in einem Schnittprogramm.", "Plan scenes and play them back with music. Share your storyboard as a PDF or a project file, then finish the film in your video editor. The examples keep their original German file names."),
    width - 16,
    13,
    18,
)
line(L, 781, R, 781, ink, 0.9)
txt(L, 805, localise("STORYBOARD   /   ANIMATIC   /   SCHNITT", "STORYBOARD   /   ANIMATIC   /   EDIT"), 9, "M", slate)
txt(R, 805, localise("ZUM INHALT   /   02", "CONTENTS   /   02"), 9, "M", red, "right")
c.linkRect("", "p2", (R - 125, H - 823, R, H - 780), thickness=0)
c.showPage()

# Keep numbering, section links and the PDF outline in sync with the manuscript.
pages = [
    (chapter, item) for chapter, (_, items) in enumerate(chapters) for item in items
]
numbers = {item[0]: i for i, (_, item) in enumerate(pages, 3)}
assert len(numbers) == len(pages)
palette = [red, blue, green, "#79476E", "#226288", "#1C7167", "#9A4822", tutorial, "#16655F", "#6B4E90", slate]


def jump(key, x, y, w, h):
    c.linkRect(
        "",
        "p" + str(numbers[key] if isinstance(key, str) else key),
        (x, H - y - h, x + w, H - y),
        thickness=0,
    )


def header(title, intro, chapter=None):
    global accent
    accent = palette[chapter] if chapter is not None else red
    rect(0, 0, W, H, paper)
    section = (
        localise("WEGWEISER", "CONTENTS")
        if chapter is None
        else f"{chapter + 1:02}   /   {chapters[chapter][0].upper()}"
    )
    txt(L, 32, "FRAMEBOARD     /     " + section, 9, "M", accent)
    txt(R, 32, f"{n:02}", 12, "H", accent, "right")
    line(L, 43, R, 43, ink, 0.8)
    if chapter is not None:
        tab = 740 / len(chapters)
        rect(W - 9, 48 + chapter * tab, 9, tab - 3, accent)
        jump(chapters[chapter][1][0][0], L, 17, width - 55, 24)
    txt(L, 83, title, 27, "H", maxw=width)
    par(L, 108, intro, width, 12.2, 16.3, "R", slate, limit=127)


def footer():
    line(L, 795, R, 795)
    txt(L, 815, f"FRAMEBOARD   /   {version}", 8.5, "M", slate)
    for x, label, k in [
        (309, localise("INHALT", "CONTENTS"), 2),
        (390, localise("REGISTER", "INDEX"), numbers["index"]),
        (468, localise("‹ ZURÜCK", "‹ BACK"), n - 1),
        (534, localise("WEITER ›", "NEXT ›"), n + 1),
    ]:
        if k <= len(pages) + 2 and k != n:
            txt(x, 815, label, 8.7, "M", accent, "center")
            jump(k, x - 29, 799, 58, 27)
    c.showPage()


n = 2
c.bookmarkPage("p2")
c.addOutlineEntry(localise("Inhalt", "Contents"), "p2")
header(
    localise("Was möchtest du tun?", "What would you like to do?"),
    localise(f"Klicke auf eine Frage oder suche im Register auf Seite {numbers['index']} nach einem Stichwort.",
            f"Click a question or look up a keyword in the index on page {numbers['index']}."),
)
for x, label, key in [
    (L, localise("Wie starte ich Frameboard?", "How do I start Frameboard?"), "start"),
    (L + 269, localise("Wie übe ich mit zwei Bildern?", "Try the two-picture tutorial"), "firstSteps"),
]:
    rect(x, 129, 248, 32, "#E0F1E9")
    txt(x + 8, 149, label, 11.6, "B", tutorial, maxw=198)
    txt(x + 240, 149, f"{numbers[key]:02}  ›", 10.6, "M", tutorial, "right")
    jump(key, x, 129, 248, 32)

for column, ids in enumerate([range(5), range(5, len(chapters))]):
    y = 174
    dy = (615 - len(ids) * 37) / sum(len(chapters[i][1]) for i in ids)
    x = L + column * 269
    for i in ids:
        title, items = chapters[i]
        txt(x, y + 13, f"{i + 1:02}", 11, "M", palette[i])
        txt(x + 22, y + 13, title, 14.4, "H", palette[i], maxw=229)
        jump(items[0][0], x, y - 2, 248, 20)
        line(x, y + 20, x + 248, y + 20, palette[i])
        y += 26
        for key, title, *_ in items:
            txt(x, y + dy * 0.65, title, 10.7, "B", maxw=225)
            txt(
                x + 248,
                y + dy * 0.65,
                f"{numbers[key]:02}",
                9.5,
                "M",
                palette[i],
                "right",
            )
            jump(key, x, y, 248, dy)
            y += dy
        y += 11
footer()


def lines(t, w, size=11.4, f="R"):
    return simpleSplit(t, f, size, w)


def measure(text, w, size=11.4, lead=15.4):
    return len(lines(text, w, size)) * lead


def block_height(item):
    kind, *a = item
    if kind == "steps":
        return sum(33 + measure(body, width - 38) for _, body in a[1]) - 9
    if kind == "wide":
        return 22 + measure(a[1], width)
    if kind == "rows":
        return sum(max(37, 13 + measure(body, 365, 11.1, 14.6)) for tag, body in a)
    if kind == "figure":
        return a[1] + 21
    if kind == "aside":
        return max(
            a[2],
            sum(23 + measure(text, width - a[1] - 21) for _, text in a[4])
            + 13 * (len(a[4]) - 1),
        )
    if kind == "scheme":
        return 50 + len(a[1]) * 34
    if kind == "cross":
        return len(a) * 28 + 23
    if kind == "register":
        return register_step * max(map(len, a))
    raise ValueError(kind)


def render(item, y):
    kind, *a = item
    if kind == "steps":
        for num, (title, body) in enumerate(a[1], a[0]):
            rect(L, y, 26, 22, tutorial)
            txt(L + 13, y + 15, f"{num:02}", 10, "M", white, "center")
            txt(L + 38, y + 14, title, 13.3, "B", tutorial, maxw=width - 38)
            y = par(L + 38, y + 33, body, width - 38, 11.4, 15.4)
    if kind == "wide":
        title, text = a
        txt(L, y + 12, title, 14.2, "B", accent, maxw=width)
        par(L, y + 33, text, width, 11.4, 15.4)
    if kind == "rows":
        for j, (tag, text) in enumerate(a):
            h = max(37, 13 + measure(text, 365, 11.1, 14.6))
            if j % 2 == 0:
                rect(L, y, width, h, pale)
            for x, w, f, size, t in [
                (L + 9, 126, "B", 10.9, tag),
                (L + 141, 365, "R", 11.1, text),
            ]:
                count = len(lines(t, w, size, f))
                assert count * 14.6 <= h, (n, t)
                par(x, y + h / 2 + 3.8 - (count - 1) * 7.3, t, w, size, 14.6, f)
            y += h
    if kind == "figure":
        names, h, caption, points = a
        dx = (width + 7) / len(names)
        for j, (name, crop) in enumerate(names):
            pic(name, L + dx * j, y, dx - 7, h, crop)
        for j, (px, py, tx, ty) in enumerate(points):
            line(L + px * width, y + py * h, L + tx * width, y + ty * h, red, 1.15)
            dot(L + px * width, y + py * h, j + 1)
        txt(L, y + h + 15, caption, 10, "R", slate, maxw=width)
    if kind == "aside":
        name, w, h, crop, blocks = a
        pic(name, L, y, w, h, crop)
        for title, text in blocks:
            txt(L + w + 21, y + 12, title, 13.1, "B", maxw=width - w - 21)
            y = par(L + w + 21, y + 34, text, width - w - 21, 11.4, 15.4) + 2
    if kind == "scheme":
        title, rows, labels = a
        txt(L, y + 11, title, 12.7, "B", accent, maxw=width)
        x = L + 104
        span = width - 104
        y += 22
        for label, parts in rows:
            txt(L, y + 16, label, 10.6, "B", maxw=100)
            rect(x, y, span, 24, pale)
            for start, end, t, color in parts:
                rect(
                    x + start * span,
                    y,
                    span * (end - start) - 1,
                    24,
                    [blue, green, red, slate, "#795081"][color],
                )
                txt(
                    x + (start + end) * span / 2,
                    y + 16,
                    t,
                    10.4,
                    "B",
                    white,
                    "center",
                    maxw=span * (end - start) - 3,
                )
            y += 34
        for frac, label in labels:
            pos = x + frac * span
            line(pos, y - 10, pos, y - 6, slate)
            txt(
                pos,
                y + 5,
                label,
                9,
                "M",
                slate,
                "left" if frac == 0 else "right" if frac >= 0.88 else "center",
            )
    if kind == "register":
        for j, items in enumerate(a):
            x = L + 269 * j
            for i, (tag, keys) in enumerate(items):
                py = y + register_step * i
                if i % 2 == 0:
                    rect(x, py, 248, register_step, pale)
                txt(x + 6, py + 12, tag, 10.6, "B", maxw=185)
                jump(keys[0], x, py, 185, register_step)
                for k, key in enumerate(reversed(keys)):
                    tx = x + 241 - k * 25
                    txt(
                        tx,
                        py + 12,
                        str(numbers[key]).zfill(2),
                        10,
                        "M",
                        accent,
                        "right",
                    )
                    jump(key, tx - 18, py, 22, register_step)
    if kind == "cross":
        txt(L, y + 12, localise("Was möchtest du als Nächstes tun?", "What would you like to do next?"), 13, "B", accent)
        for j, (tag, key) in enumerate(a):
            py = y + 23 + j * 28
            line(L, py, R, py)
            txt(L + 7, py + 18, tag, 11.4, "B", maxw=width - 50)
            txt(R - 6, py + 18, f"{numbers[key]:02}  ›", 10.6, "M", accent, "right")
            jump(key, L, py, width, 28)


for n, (ch, item) in enumerate(pages, 3):
    key, title, intro, blocks, note = item
    c.bookmarkPage(f"p{n}")
    if item is chapters[ch][1][0]:
        c.bookmarkPage(f"chapter{ch}")
        c.addOutlineEntry(f"{ch + 1:02}  {chapters[ch][0]}", f"chapter{ch}")
    c.addOutlineEntry(title, f"p{n}", level=1)
    header(title, intro, ch)
    tip, body, more = note
    end = 778 - (36 + measure(body, width - 26, 11, 14.5))
    y = 149
    gap = (end - y - sum(map(block_height, blocks))) / len(blocks)
    if gap < 8:
        raise ValueError((n, "Zu wenig Platz", gap))
    content = []
    pictures = []
    for b in blocks:
        first = len(pictures)
        render(b, y)
        if b[0] == "figure":
            content.append(["figure", pictures[first:], b[3], b[4]])
        elif b[0] == "aside":
            content.append(["aside", pictures[first], b[5]])
        else:
            content.append(b)
        y += block_height(b) + gap
    reader.append(
        {
            "key": item[0],
            "title": title,
            "chapter": chapters[ch][0],
            "page": n,
            "intro": intro,
            "blocks": content,
            "tip": note,
        }
    )
    rect(L, end, width, 778 - end, rose)
    line(L, end, L, 778, red, 2.4)
    txt(L + 13, end + 18, tip, 11.9, "B", red, maxw=width - 102)
    if more:
        txt(R - 12, end + 18, localise("SEITE", "PAGE") + f" {numbers[more]:02}  ›", 9.6, "M", red, "right")
        jump(more, L, end, width, 778 - end)
    par(L + 13, end + 36, body, width - 26, 11, 14.5)
    footer()
c.save()
if not english:
    Path("src/handbook.json").write_text(
        json.dumps(reader, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
print(dest)
