"""Check release inputs and in-memory ZIPs independently of the platform builds."""

from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from zipfile import ZipFile

from tools.release.examples.archive import EXAMPLES
from tools.release.licenses import inputs, notices
from tools.release.packaging.files import add_file


class PackageTests(TestCase):
    def test_member_modes_and_contents(self):
        """Check release paths, payloads and executable flags.

        :returns: None.
        """
        with ZipFile(BytesIO(), "w") as archive:
            add_file(archive, "README.txt", b"info")
            add_file(archive, "tools/run", b"program", executable=True)
            self.assertEqual(archive.read("Frameboard/README.txt"), b"info")
            self.assertEqual(archive.getinfo("Frameboard/README.txt").external_attr >> 16, 0o100644)
            self.assertEqual(archive.getinfo("Frameboard/tools/run").external_attr >> 16, 0o100755)

    def test_local_paths_are_rejected_before_writing(self):
        """Check that host-specific paths cannot enter portable output.

        :returns: None.
        """
        with ZipFile(BytesIO(), "w") as archive:
            for path in [str(Path.home()), "/volume1/Projekt-Freigabe"]:
                with self.assertRaisesRegex(ValueError, "Local path"):
                    add_file(archive, "example", path.encode())
            self.assertEqual(archive.namelist(), [])

    def test_notice_from_disk(self):
        """Round-trip a notice file through the package writer and verifier.

        :returns: None.
        """
        buf = BytesIO()
        with TemporaryDirectory() as tmp:
            source = Path(tmp, "notice.txt")
            source.write_bytes(b"notice")
            with ZipFile(buf, "w") as archive:
                add_file(archive, "Lizenzen/notice.txt", source)
        notices.verify_package(buf, {"notice.txt": b"notice"})
        with self.assertRaisesRegex(ValueError, "Bad notice"):
            notices.verify_package(buf, {"notice.txt": b"changed"})

    def test_identical_notices_share_one_body(self):
        """Keep two inventory entries for identical license text.

        :returns: None.
        """
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "LICENSE").write_bytes(b"shared text")
            items = [(name, "1.0", "MIT", root, None) for name in ("alpha", "beta")]
            with patch.object(notices, "dependencies", return_value=items):
                files, rows = notices.notices(root, "fixture")
        self.assertEqual(len(rows), 2)
        self.assertEqual(files["Drittanbieter.txt"].count(b"shared text"), 1)
        self.assertEqual(files["Drittanbieter.txt"].count("LICENSE → 1".encode()), 2)

    def test_empty_notice_is_rejected(self):
        """Reject files that contain only whitespace and a byte order mark.

        :returns: None.
        """
        with TemporaryDirectory() as tmp:
            file = Path(tmp, "LICENSE")
            file.write_text(" \n", encoding="utf-8-sig")
            with self.assertRaisesRegex(ValueError, "Empty notice"):
                inputs.text_file(file)

    def test_reviewed_sources_are_complete(self):
        """Verify the source map and digests for every reviewed original.

        :returns: None.
        """
        actual = dict(inputs.supplements())
        self.assertEqual(set(actual), set(inputs.SUPPLEMENTS["files"]))
        self.assertIn("MPL-2.0.txt", actual)

    def test_example_names_are_unique_and_portable(self):
        """Check the shared ZIP allowlist for collisions and user data.

        :returns: None.
        """
        self.assertEqual(len(EXAMPLES), len({path.name.casefold() for path in EXAMPLES}))
        for path in EXAMPLES:
            self.assertTrue(path.is_relative_to("tmp/pdfs") or path.is_relative_to("output/release"))
            self.assertNotIn("..", path.parts)
