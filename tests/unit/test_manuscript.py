"""Verify the handbook source and translation rules without rendering a PDF."""

from contextlib import redirect_stdout
from copy import deepcopy
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from tools.release.manual.manuscript import content, english


class ManuscriptTests(TestCase):
    def test_chapter_order_covers_all_files(self):
        """Check that the print order includes each manuscript file once.

        :returns: None.
        """
        files = [path.name for path in content.MANUSCRIPT.glob("*.json")]
        self.assertCountEqual(files, content.CHAPTERS)

    def test_translation_keeps_page_order_and_keys(self):
        """Check stable links in both languages and preserve the source.

        :returns: None.
        """
        source = deepcopy(content.chapters)
        translated = english.translate(source)
        expected = [page[0] for _, pages in source for page in pages]
        self.assertEqual(len(expected), len(set(expected)))
        self.assertEqual([page[0] for _, pages in translated for page in pages], expected)
        self.assertEqual(source, content.chapters)

    def test_duplicate_page_is_rejected(self):
        """Reject ambiguous translation keys before looking up rows.

        :returns: None.
        """
        with TemporaryDirectory() as tmp:
            source = Path(tmp, "translation.txt")
            source.write_text("[title]\nHello\n[title]\nWorld", encoding="utf-8")
            with (
                patch.object(english, "SOURCE", source),
                self.assertRaisesRegex(ValueError, "Duplicate page title"),
            ):
                english.catalog()

    def test_reader_rejects_missing_or_incomplete_rows(self):
        """Report the affected page and row on a malformed translation.

        :returns: None.
        """
        for invalid in [[], [["only"]], [["a", ""]], [["a", "b", "c"]]]:
            with self.subTest(rows=invalid):
                read = english.page_reader("cover", [["Title"], *invalid], False)
                self.assertEqual(read("Titel"), ["Title"])
                with self.assertRaisesRegex(ValueError, "cover, line 2"):
                    read("a", "b")

    def test_template_keeps_source_fields(self):
        """Emit a translation row without consuming the target copy.

        :returns: None.
        """
        rows = [["One", "Two"]]
        output = StringIO()
        with redirect_stdout(output):
            self.assertEqual(
                english.page_reader("cover", rows, True)("Eins", "Zwei"),
                ("Eins", "Zwei"),
            )
        self.assertEqual(output.getvalue(), "Eins | Zwei\n")
        self.assertEqual(rows, [["One", "Two"]])

    def test_cross_link_targets_survive_translation(self):
        """Keep a cross-reference destination when the visible label changes.

        :returns: None.
        """
        page = [
            "a",
            "Titel",
            "Text",
            [["cross", ["Weiter", "b"]]],
            ["Tipp", "Hilfe", "c"],
        ]
        rows = [["Chapter"], ["Title"], ["Body"], ["Next"], ["Tip", "Help"]]
        with patch.object(english, "catalog", return_value={"a": rows}):
            translated = english.translate([["Kapitel", [page]]])[0][1][0]
        self.assertEqual(translated[3], [("cross", ("Next", "b"))])
        self.assertEqual(translated[4], ("Tip", "Help", "c"))
