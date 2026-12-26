"""Check API coverage and isolated test instrumentation without launching Tauri."""

import json
from contextlib import chdir
from pathlib import Path
from shutil import copyfile
from tempfile import TemporaryDirectory
from unittest import TestCase

from tests.api.contract.operations import READ, WRITE
from tests.api.fixtures.desktop import instrument


class ApiTests(TestCase):
    def test_access_matches_catalog(self):
        """Check that the test suite assigns every documented operation to its access level.

        :returns: None.
        """
        operations = json.loads(Path("API-catalog.json").read_text(encoding="utf-8"))["operations"]
        self.assertTrue(READ.isdisjoint(WRITE))
        self.assertEqual(set(operations), READ | WRITE)
        for access, names in [("read", READ), ("write", WRITE)]:
            self.assertEqual(
                {name for name, spec in operations.items() if spec["access"] == access},
                names,
            )

    def test_instrumentation_in_a_private_copy(self):
        """Check the Rust and TypeScript injection points in a temporary project.

        :returns: None.
        """
        registry = Path("src-tauri/src/app/mod.rs")
        video = Path("src-tauri/src/media/video/mod.rs")
        client = Path("src/api/localApi.ts")
        with TemporaryDirectory() as tmp:
            for source in [registry, video, client]:
                dest = Path(tmp, source)
                dest.parent.mkdir(parents=True, exist_ok=True)
                copyfile(source, dest)
            with chdir(tmp):
                instrument()
                self.assertEqual(registry.read_text().count("video::test_command,"), 1)
                self.assertEqual(video.read_text().count("pub fn test_command("), 1)
                self.assertIn("async function pollFixture()", client.read_text())
                self.assertIn("provide(control,", client.read_text())
