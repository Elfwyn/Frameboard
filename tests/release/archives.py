"""Offline release checks. Run after python3 -m tools.release.packaging from the repository root."""

import io
import posixpath
import re
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from zipfile import ZipFile

from tools.release.licenses import notices as tp


class NoticeTests(unittest.TestCase):
    def test_packages(self):
        """Verify both platform archives against the reviewed materials.

        :returns: None.
        """
        for platform in tp.TARGETS:
            with self.subTest(platform=platform):
                expected = tp.collect(BUILD, platform)
                archive = Path(f"output/release/Frameboard-{platform}-x64.zip")
                tp.verify_package(archive, expected)
                with ZipFile(archive) as z:
                    self.assertIsNone(z.testzip())
                    for name in (
                        "API.md",
                        "API.de.md",
                        "API-catalog.json",
                        "skills/frameboard/SKILL.md",
                        "Frameboard-Handbuch.pdf",
                        "Frameboard-User-Guide.pdf",
                    ):
                        src = Path("docs" if name.endswith(".pdf") else ".", name)
                        self.assertEqual(z.read("Frameboard/" + name), src.read_bytes())
                    self.assertEqual(
                        [n for n in z.namelist() if "/skills/" in n],
                        ["Frameboard/skills/frameboard/SKILL.md"],
                    )
                    self.assertFalse(any(n.endswith(("api.json", "api.lock")) for n in z.namelist()))
                    skill = "Frameboard/skills/frameboard/SKILL.md"
                    links = re.findall(r"\]\(([^)]+)\)", z.read(skill).decode())
                    for doc in ("API.md", "API.de.md", "API-catalog.json"):
                        target = "../../" + doc
                        self.assertIn(target, links)
                        resolved = posixpath.normpath(posixpath.join(posixpath.dirname(skill), target))
                        self.assertEqual(z.read(resolved), Path(doc).read_bytes())
                    prefix = "Frameboard/Lizenzen/"
                    self.assertEqual(
                        {n.removeprefix(prefix) for n in z.namelist() if n.startswith(prefix)}, set(expected)
                    )
                sections = re.split(rb"\n--- (\d+) ---\n", expected["Drittanbieter.txt"])
                bodies = {int(i): tp.digest(b[:-1]) for i, b in zip(sections[1::2], sections[2::2])}
                rows = sections[0].decode().strip().splitlines()[4:]
                reviewed = [
                    line.split("\t")
                    for line in expected["Inventory.tsv"].decode().splitlines()[1:]
                    if not line.startswith("@file\t")
                ]
                self.assertEqual(len(reviewed), len(rows))
                referenced = set()
                for row, fields in zip(rows, reviewed):
                    name, version, licence, refs = row.split("\t")
                    self.assertEqual([name, version, licence], fields[:3])
                    self.assertTrue(licence)
                    mapped = {}
                    for ref in refs.split(" | "):
                        if " → " in ref:
                            path, number = ref.rsplit(" → ", 1)
                            mapped[path] = bodies[int(number)]
                            referenced.add(int(number))
                        elif ref.endswith(".crate"):
                            mapped[ref] = tp.digest(expected[ref])
                        else:
                            self.assertEqual(ref, "Apache-2.0 option")
                    self.assertTrue(mapped)
                    self.assertEqual(mapped, dict(v.rsplit("=", 1) for v in fields[3].split()))
                self.assertEqual(referenced, set(bodies))
                sources = expected["MPL/SOURCES.tsv"].decode().splitlines()[1:]
                self.assertEqual(len(sources), sum(f[2] == "MPL-2.0" for f in reviewed))
                for line in sources:
                    name, version, path, checksum, url = line.split("\t")
                    self.assertEqual(tp.digest(expected[path]), checksum)
                    self.assertEqual(url, f"https://static.crates.io/crates/{name}/{name}-{version}.crate")
                self.assertIn(b"Mozilla Public License Version 2.0", expected["MPL/LICENSE.txt"])

    def test_missing_notice(self):
        """Ensure packages without license text are rejected.

        :returns: None.
        """
        with TemporaryDirectory() as tmp:
            package = ("no-licence-file", "1.0", "MIT", Path(tmp), None)
            with (
                patch.object(tp, "dependencies", return_value=[package]),
                self.assertRaisesRegex(ValueError, "No notice"),
            ):
                tp.notices(BUILD, "test")

    def test_tampered_notice_and_registry_source(self):
        """Check detection of changed notices and source archives.

        :returns: None.
        """
        buf = io.BytesIO()
        with ZipFile(buf, "w") as z:
            z.writestr("Frameboard/Lizenzen/Drittanbieter.txt", b"wrong")
        with self.assertRaisesRegex(ValueError, "Bad notice"):
            tp.verify_package(buf, {"Drittanbieter.txt": b"expected"})
        package = next(p for p in tp.dependencies(BUILD, tp.TARGETS["Linux"]) if p[2] == "MPL-2.0")
        with self.assertRaisesRegex(ValueError, "Cargo.lock"):
            tp.mpl_source(package[3], "0" * 64)

    def test_unreviewed_input(self):
        """Reject license inputs absent from the review inventory.

        :returns: None.
        """
        with (
            patch.object(tp, "notices", return_value=({}, ["unknown"])),
            self.assertRaisesRegex(ValueError, "Unreviewed"),
        ):
            tp.collect(BUILD, "Linux")


if __name__ == "__main__":
    BUILD = Path(sys.argv.pop(1)).resolve()
    unittest.main()
