"""Generate the A4 field guide from the example project and UI captures."""

import json
from pathlib import Path

from .blocks import block_height, measure, render
from .layout import (
    L,
    R,
    green,
    ink,
    jump,
    line,
    numbers,
    pages,
    palette,
    paper,
    par,
    pic,
    rect,
    red,
    rose,
    slate,
    tutorial,
    txt,
    width,
)
from .output import (
    H,
    W,
    c,
    chapters,
    dest,
    english,
    localise,
    pictures,
    reader,
    version,
)

n = 1
rect(0, 0, W, H, paper)
c.bookmarkPage("p1")
c.addOutlineEntry("Frameboard", "p1")
txt(
    L,
    40,
    localise("HANDBUCH     /     WINDOWS  +  LINUX", "USER GUIDE     /     WINDOWS  +  LINUX"),
    10,
    "M",
    slate,
)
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
    localise(
        "Mit Frameboard planst du Szenen und spielst sie mit Musik ab. Speichere die Vorschau als MP4 oder gib dein Storyboard als PDF oder Projektdatei weiter. Für den Schnitt kannst du einzelne Clips exportieren.",
        "Plan scenes and play them back with music. Save the preview as an MP4, share a PDF or project file, or export clips for editing. The examples keep their original German file names.",
    ),
    width - 16,
    13,
    18,
)
line(L, 781, R, 781, ink, 0.9)
txt(
    L,
    805,
    localise("STORYBOARD   /   ANIMATIC   /   SCHNITT", "STORYBOARD   /   ANIMATIC   /   EDIT"),
    9,
    "M",
    slate,
)
txt(R, 805, localise("ZUM INHALT   /   02", "CONTENTS   /   02"), 9, "M", red, "right")
c.linkRect("", "p2", (R - 125, H - 823, R, H - 780), thickness=0)
c.showPage()


def header(title, intro, chapter=None):
    """Draw the current page heading and chapter navigation.

    :param title: Page title.
    :param intro: Introduction.
    :param chapter: Optional chapter index.
    :returns: None.
    """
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
    """Add navigation links and finish the page.

    :returns: None.
    """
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
    localise(
        f"Klicke auf eine Frage oder suche im Register auf Seite {numbers['index']} nach einem Stichwort.",
        f"Click a question or look up a keyword in the index on page {numbers['index']}.",
    ),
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
    pictures.clear()
    for b in blocks:
        first = len(pictures)
        render(b, y, accent, key)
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
    Path("src/handbook/handbook.json").write_text(
        json.dumps(reader, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
print(dest)
