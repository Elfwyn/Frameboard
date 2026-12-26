"""Draw text, illustrations and navigation links in page coordinates."""

from io import BytesIO
from pathlib import Path

from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics as fonts

from .output import H, W, c, chapters, english, illustrations, pictures, tmp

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
register_step = 14.15
L = 39
R = W - L
width = R - L


def rect(x, y, w, h, fill=None, stroke=None, lw=0.6):
    """Draw a rectangle in page coordinates.

    :param x: Left edge.
    :param y: Top edge.
    :param w: Width.
    :param h: Height.
    :param fill: Fill color.
    :param stroke: Border color.
    :param lw: Border width.
    :returns: None.
    """
    if fill:
        c.setFillColor(HexColor(fill))
    if stroke:
        c.setStrokeColor(HexColor(stroke))
    c.setLineWidth(lw)
    c.rect(x, H - y - h, w, h, fill=bool(fill), stroke=bool(stroke))


def line(x, y, x2, y2, color=faint, lw=0.6):
    """Draw a rule between page coordinates.

    :param x: Start x.
    :param y: Start y.
    :param x2: End x.
    :param y2: End y.
    :param color: Stroke color.
    :param lw: Line width.
    :returns: None.
    """
    c.setLineWidth(lw)
    c.setStrokeColor(HexColor(color))
    c.line(x, H - y, x2, H - y2)


def txt(x, y, t, size=11, f="R", color=ink, align="left", maxw=None):
    """Place a checked single line of text.

    :param x: Horizontal anchor.
    :param y: Baseline from top.
    :param t: Text.
    :param size: Font size.
    :param f: Font key.
    :param color: Text color.
    :param align: Alignment.
    :param maxw: Optional maximum width.
    :returns: None.
    """
    if maxw and fonts.stringWidth(t, f, size) > maxw + 0.1:
        raise ValueError((c.getPageNumber(), t, fonts.stringWidth(t, f, size), maxw))
    c.setFillColor(HexColor(color))
    c.setFont(f, size)
    {"left": c.drawString, "right": c.drawRightString, "center": c.drawCentredString}[align](x, H - y, t)


def par(x, y, t, w, size=11.6, lead=16.2, f="R", color=ink, limit=None):
    """Wrap and draw a paragraph.

    :param x: Left edge.
    :param y: First baseline.
    :param t: Text.
    :param w: Available width.
    :param size: Font size.
    :param lead: Line spacing.
    :param f: Font key.
    :param color: Text color.
    :param limit: Optional vertical limit.
    :returns: Next vertical position.
    """
    lines = simpleSplit(t, f, size, w)
    if limit and y + (len(lines) - 1) * lead > limit:
        raise ValueError((c.getPageNumber(), t, lines, y + (len(lines) - 1) * lead, limit))
    for a in lines:
        txt(x, y, a, size, f, color, maxw=w + 0.5)
        y += lead
    return y


def pic(name, x, y, w, h=None, crop=None, frame=True, page_key=None):
    """Place a cropped illustration and record its reader image.

    :param name: Image stem.
    :param x: Left edge.
    :param y: Top edge.
    :param w: Width.
    :param h: Height.
    :param crop: Optional crop or fit mode.
    :param frame: Whether to draw a border.
    :param page_key: Reader page identifier.
    :returns: Bottom edge on the page.
    """
    path = Path("storyboard/images") / (name + ".webp") if name.endswith("-clean") else tmp / (name + ".png")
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
    if page_key:
        filename = f"{page_key}-{len(pictures)}.webp"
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


# Keep numbering, section links and the PDF outline in sync with the manuscript.
pages = [(chapter, item) for chapter, (_, items) in enumerate(chapters) for item in items]
numbers = {item[0]: i for i, (_, item) in enumerate(pages, 3)}
assert len(numbers) == len(pages)
palette = [
    red,
    blue,
    green,
    "#79476E",
    "#226288",
    "#1C7167",
    "#9A4822",
    tutorial,
    "#16655F",
    "#6B4E90",
    slate,
]


def jump(key, x, y, w, h):
    """Add a clickable internal navigation area.

    :param key: Topic key or page number.
    :param x: Left edge.
    :param y: Top edge.
    :param w: Width.
    :param h: Height.
    :returns: None.
    """
    c.linkRect(
        "",
        "p" + str(numbers[key] if isinstance(key, str) else key),
        (x, H - y - h, x + w, H - y),
        thickness=0,
    )
