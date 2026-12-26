"""Translate copy only. Page keys, links, screenshots, crops and timing stay shared."""

from pathlib import Path

SOURCE = Path(__file__).with_name("manual_en.txt")


def catalog():
    """Parse translated manuscript rows grouped by page.

    :returns: Rows indexed by stable topic key.
    """
    pages = {}
    for line in SOURCE.read_text(encoding="utf-8").splitlines():
        if line.startswith("[") and line.endswith("]"):
            key = line[1:-1]
            if key in pages:
                raise ValueError(f"Duplicate page {key}")
            pages[key] = []
        elif line.strip():
            pages[key].append([s.strip() for s in line.split("|")])
    return pages


def page_reader(key, lines, template):
    """Create the field reader for one handbook page.

    :param key: Stable page identifier used in error messages.
    :param lines: Translated rows to consume in order.
    :param template: Whether to emit the German template.
    :returns: A function that reads one row or prints the source fields.
    """
    number = 0

    def row(*values):
        """Consume a matching translation row or print source fields.

        :param values: Source text fields.
        :returns: Localized values.
        """
        nonlocal number
        if template:
            print(" | ".join(values))
            return values
        number += 1
        if not lines or len(lines[0]) != len(values) or not all(lines[0]):
            raise ValueError(f"Check {key}, line {number}: expected {len(values)} fields")
        return lines.pop(0)

    return row


def translate(chapters, template=False):
    """Apply translated text while preserving diagram geometry and links.

    :param chapters: Source chapters.
    :param template: Whether to print a translation template.
    :returns: Translated chapters.
    """
    pages = {} if template else catalog()
    result = []
    for chapter, items in chapters:
        translated = []
        for key, title, intro, blocks, tip in items:
            if template:
                print(f"\n[{key}]")
            lines = pages.pop(key, []) if template else pages.pop(key)
            row = page_reader(key, lines, template)
            if not translated:
                (heading,) = row(chapter)
            (title,) = row(title)
            (intro,) = row(intro)
            output = []
            for kind, *a in blocks:
                if kind == "figure":
                    (a[2],) = row(a[2])
                elif kind == "wide":
                    a = row(*a)
                elif kind == "rows":
                    a = [row(*pair) for pair in a]
                elif kind in ("steps", "aside"):
                    a[-1] = [row(*pair) for pair in a[-1]]
                elif kind == "cross":
                    a = [(row(text)[0], target) for text, target in a]
                elif kind == "scheme":
                    (a[0],) = row(a[0])
                    tracks = []
                    for label, parts in a[1]:
                        label, *names = row(label, *(p[2] for p in parts))
                        tracks.append(
                            (label, [(x, y, name, color) for (x, y, _, color), name in zip(parts, names)])
                        )
                    a[1] = tracks
                    a[2] = [(x, text.replace(",", ".")) for x, text in a[2]]
                elif kind == "register":
                    entries = [(row(label)[0], targets) for col in a for label, targets in col]
                    entries.sort(key=lambda i: i[0].casefold())
                    a = [entries[: len(a[0])], entries[len(a[0]) :]]
                else:
                    raise ValueError(kind)
                output.append((kind, *a))
            translated.append((key, title, intro, output, (*row(*tip[:2]), tip[2])))
            if lines:
                raise ValueError(f"Extra lines in {key}: {len(lines)}")
        result.append((heading, translated))
    if pages:
        raise ValueError(f"Unknown pages: {list(pages)}")
    return result


if __name__ == "__main__":
    from .content import chapters

    translate(chapters, template=True)
