"""Measure and draw individual handbook blocks."""

from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit

from .layout import (
    L,
    R,
    blue,
    green,
    jump,
    line,
    numbers,
    pale,
    par,
    pic,
    rect,
    red,
    register_step,
    slate,
    tutorial,
    txt,
    white,
    width,
)
from .output import H, c, localise


def dot(x, y, i):
    """Draw a numbered illustration callout.

    :param x: Horizontal center.
    :param y: Vertical center.
    :param i: Callout number.
    :returns: None.
    """
    c.setStrokeColor(HexColor(white))
    c.setLineWidth(1.3)
    c.setFillColor(HexColor(red))
    c.circle(x, H - y, 9.3, fill=1, stroke=1)
    txt(x, y + 3.4, str(i), 10, "H", white, "center")


def lines(t, w, size=11.4, f="R"):
    """Wrap a block for the selected font.

    :param t: Text.
    :param w: Available width.
    :param size: Font size.
    :param f: Font key.
    :returns: Lines that fit the width.
    """
    return simpleSplit(t, f, size, w)


def measure(text, w, size=11.4, lead=15.4):
    """Measure a wrapped paragraph.

    :param text: Paragraph text.
    :param w: Available width.
    :param size: Font size.
    :param lead: Line spacing.
    :returns: Required height in points.
    """
    return len(lines(text, w, size)) * lead


def block_height(item):
    """Reserve space for a manuscript block.

    :param item: Typed manuscript block.
    :returns: Required height in points.
    """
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
            sum(23 + measure(text, width - a[1] - 21) for _, text in a[4]) + 13 * (len(a[4]) - 1),
        )
    if kind == "scheme":
        return 50 + len(a[1]) * 34
    if kind == "cross":
        return len(a) * 28 + 23
    if kind == "register":
        return register_step * max(map(len, a))
    raise ValueError(kind)


def render(item, y, accent, page_key):
    """Draw one manuscript block and its links.

    :param item: Block definition.
    :param y: Vertical start.
    :param accent: Chapter color.
    :param page_key: Stable topic key.
    :returns: None.
    """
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
                assert count * 14.6 <= h, (c.getPageNumber(), t)
                par(x, y + h / 2 + 3.8 - (count - 1) * 7.3, t, w, size, 14.6, f)
            y += h
    if kind == "figure":
        names, h, caption, points = a
        dx = (width + 7) / len(names)
        for j, (name, crop) in enumerate(names):
            pic(name, L + dx * j, y, dx - 7, h, crop, page_key=page_key)
        for j, (px, py, tx, ty) in enumerate(points):
            line(L + px * width, y + py * h, L + tx * width, y + ty * h, red, 1.15)
            dot(L + px * width, y + py * h, j + 1)
        txt(L, y + h + 15, caption, 10, "R", slate, maxw=width)
    if kind == "aside":
        name, w, h, crop, blocks = a
        pic(name, L, y, w, h, crop, page_key=page_key)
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
        txt(
            L,
            y + 12,
            localise("Was möchtest du als Nächstes tun?", "What would you like to do next?"),
            13,
            "B",
            accent,
        )
        for j, (tag, key) in enumerate(a):
            py = y + 23 + j * 28
            line(L, py, R, py)
            txt(L + 7, py + 18, tag, 11.4, "B", maxw=width - 50)
            txt(R - 6, py + 18, f"{numbers[key]:02}  ›", 10.6, "M", accent, "right")
            jump(key, L, py, width, 28)
