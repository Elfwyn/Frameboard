"""Contract checks against the isolated Tauri instance in tests.api."""

import http.client
import json
import re

from jsonschema import Draft202012Validator

from .edits import EditChecks
from .operations import READ, WRITE
from .workflows import WorkChecks


class Contract(WorkChecks, EditChecks):
    def __init__(self, client, session, version):
        """Validate the live catalogue against documentation and initialize coverage.

        :param client: API client.
        :param session: Discovery file.
        :param version: Expected app version.
        :returns: None.
        """
        self.client = client
        self.covered = set()
        state = client("status")
        assert "describe" in state["capabilities"]
        overview = client("describe")
        ops = overview["operations"]
        assert set(ops) == READ | WRITE
        root = session
        while not (root / "API.md").is_file() and root != root.parent:
            root = root.parent
        for guide in ["API.md", "API.de.md"]:
            text = (root / guide).read_text()
            table = text.split("<!-- coverage -->")[1].split("<!-- /coverage -->")[0]
            assert set(re.findall(r"`([a-z_]+)`", table)) == set(ops), guide
            assert len(re.findall(r"^\| ", table, re.MULTILINE)) == 18
            for snippet in re.findall(r"~~~python\n([\s\S]*?)~~~", text):
                compile(snippet, guide, "exec")

        help_pages = json.loads((root / "src/handbook/handbook.json").read_text(encoding="utf-8"))
        chapter = [p for p in help_pages if p["key"] in {"apiRead", "apiBoard", "apiArt", "apiOutput"}]
        assert [p["page"] for p in chapter] == [53, 54, 55, 56]
        en = (
            (root / "tools/release/manual/manuscript/manual_en.txt")
            .read_text(encoding="utf-8")
            .split("[apiRead]")[1]
            .split("[interface]")[0]
        )
        for body in [en, json.dumps(chapter, ensure_ascii=False)]:
            assert "API-catalog.json" in body
            assert set(ops) <= set(re.findall(r"\b[a-z_]+\b", body))
        skill = (root / "skills/frameboard/SKILL.md").read_text(encoding="utf-8")
        for doc in ("API.md", "API.de.md", "API-catalog.json"):
            assert f"](../../{doc})" in skill

        assert overview["mode"] == "read" and overview["appVersion"] == version
        assert overview["transport"]["maxJsonBytes"] == 131072
        limits = overview["transport"]["imageLimits"]
        assert limits["maxFileBytes"] == 8388608 and limits["maxPixels"] == 16777216
        assert limits["maxWidth"] == limits["maxHeight"] == 8192
        self.details = {}
        access = json.loads(session.read_text())
        for name, summary in ops.items():
            assert summary["access"] == ("read" if name in READ else "write")
            assert summary["available"] == (name in READ)
            assert ("read_only" in summary["blockedBy"]) == (name in WRITE)
            assert summary["endpoint"] == ("/v1/images" if name == "import_image" else "/v1")
            assert summary["requiresRevision"] == (name in WRITE or name in {"reference", "composition"})
            assert set(summary["errors"]) <= overview["errors"].keys()
            detail = client("describe", operation=name)
            assert list(detail["operations"]) == [name]
            encoded = json.dumps(detail, ensure_ascii=False)
            for private in [
                state["revision"],
                access["token"],
                state["title"],
                state["scenes"][0]["id"],
                str(session.parent),
            ]:
                if private in encoded:
                    raise AssertionError("Private data in description")
            item = detail["operations"][name]
            assert all(item[k] == v for k, v in summary.items())
            for key in ["request", "response"] + (["draftRequest"] if name == "edit" else []):
                Draft202012Validator.check_schema(item[key])
            assert item["request"]["properties"]["op"]["const"] == name
            self.details[name] = item
        # Keep static schema data only, never current permission or project state.
        self.catalog = {
            "format": "frameboard-api-catalog-v1",
            "usage": "Offline reference only. Query authenticated status and describe for live availability, mode and view. Request and response schemas use JSON Schema Draft 2020-12.",
            **{k: overview[k] for k in ("appVersion", "version", "transport", "errors")},
            "operations": {
                op: {k: v for k, v in entry.items() if k not in ("available", "blockedBy")}
                for op, entry in sorted(self.details.items())
            },
        }
        assert state == client("status")
        for name in WRITE:
            try:
                client(name)
            except RuntimeError as err:
                assert str(err) == "read_only"
            else:
                raise AssertionError(name)

        self("status")
        assert self("composition", id=state["scenes"][0]["id"], revision=state["revision"])["width"] == 1280
        self("describe")
        self("describe", operation="edit")
        for override in [
            {"Authorization": "Bearer invalid"},
            {"Origin": "https://example.invalid"},
            {"Sec-Fetch-Mode": "cors"},
            {"Host": "example.invalid"},
        ]:
            conn = http.client.HTTPConnection("127.0.0.1", access["port"], timeout=5)
            try:
                conn.request(
                    "POST",
                    "/v1",
                    b'{"op":"describe"}',
                    {
                        "Authorization": "Bearer " + access["token"],
                        "Content-Type": "application/json",
                        **override,
                    },
                )
                res = conn.getresponse()
                assert res.status == 403 and json.load(res) == {"error": "forbidden"}
            finally:
                conn.close()
        print("Discovery, access control, all operation schemas, privacy and read-only state OK")

    def __call__(self, op, **args):
        """Check the request and response against their schemas.

        :param op: Operation name.
        :param args: Request fields.
        :returns: Validated response.
        """
        data = self.client(op, **args)
        item = self.details[op]
        Draft202012Validator(item["request"]).validate({"op": op, **args})
        Draft202012Validator(item["response"]).validate(data)
        self.covered.add(op)
        return data
