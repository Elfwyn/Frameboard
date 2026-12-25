"""Contract checks against the isolated Tauri instance in apiMedia.py."""

import http.client
import json
import time
import re

from jsonschema import Draft202012Validator

READ = {"composition", "inspect", "beats", "status", "scene", "reference", "describe"}
WRITE = {
    "project",
    "duplicate",
    "delete",
    "set_start",
    "split",
    "gallery",
    "collect",
    "art",
    "order",
    "span",
    "rhythm",
    "playback",
    "frame_preview",
    "export",
    "request_user",
    "display",
    "create",
    "edit",
    "move",
    "import_image",
    "capture",
    "open",
    "save",
    "discard",
    "select",
    "preview",
    "stop",
    "undo",
    "redo",
}


class Contract:
    def __init__(self, client, session, version):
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
            assert len(re.findall(r"^\| ", table, re.M)) == 18
            for snippet in re.findall(r"~~~python\n([\s\S]*?)~~~", text):
                compile(snippet, guide, "exec")

        help_pages = json.loads((root / "src/handbook.json").read_text(encoding="utf-8"))
        chapter = [p for p in help_pages if p["key"] in {"apiRead", "apiBoard", "apiArt", "apiOutput"}]
        assert [p["page"] for p in chapter] == [53, 54, 55, 56]
        en = (
            (root / "tools/release/manual_en.txt")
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
        data = self.client(op, **args)
        item = self.details[op]
        Draft202012Validator(item["request"]).validate({"op": op, **args})
        Draft202012Validator(item["response"]).validate(data)
        self.covered.add(op)
        return data

    def extended(self, root, video):
        state = self("status")

        def send(op, **args):
            nonlocal state
            state = self(op, revision=state["revision"], **args)
            return state

        def denied(code, op, **args):
            try:
                self.client(op, revision=state["revision"], **args)
            except RuntimeError as err:
                assert str(err) == code, (op, err)
            else:
                raise AssertionError(op)
            assert self("status")["revision"] == state["revision"]

        info = self("inspect")
        assert any(c.get("video", {}).get("sourceId") == video["id"] for c in state["gallery"])
        assert info["trackLoaded"] and info["audioSeconds"] > 5
        analysis = self("beats", every=1)
        assert analysis["estimatedBpm"] > 0 and analysis["proposals"]
        assert self("beats", bpm=120, every=2, anchor=0.25)["proposals"]
        shared = video["id"]
        jpeg = self("frame_preview", revision=state["revision"], sourceId=shared, frame=3)
        assert jpeg["timeUs"] == 200000 and jpeg["data"].startswith("/9j/")
        denied("invalid", "export", output={"format": "project", "path": "untrusted"})
        out = root / "KI-Exporte"

        def export(fmt, **params):
            key = send("export", output={"format": fmt, **params})["artifact"]
            assert "/" not in key and chr(92) not in key
            return out / key

        artifact = export("clips")
        assert (artifact / "Schnittliste.csv").exists()
        assert state["written"] >= 1 and any(artifact.rglob("*.mov")), state.get("failed")
        first = state["scenes"][0]["id"]
        assert export("png", id=first, annotated=True).read_bytes().startswith(b"\x89PNG")
        assert export("pdf").read_bytes().startswith(b"%PDF")
        file = export("project")
        pack = json.loads(file.read_text())
        assert len(pack["board"]["scenes"]) == len(state["scenes"]) and pack["assets"]
        assert export("project") != file
        holding = root / "real-exports"
        out.rename(holding)
        out.symlink_to(holding, target_is_directory=True)
        try:
            before = set(holding.iterdir())
            denied("export_failed", "export", output={"format": "project"})
            assert set(holding.iterdir()) == before
        finally:
            out.unlink()
            holding.rename(out)

        print("Clip export, source preview, PDF, PNG, project archive and no overwrite OK")
        send("request_user", action="open")
        assert state["pending"] == "open" and self("status")["title"] == state["title"]
        send(
            "project",
            settings={"title": "Test API", "columns": ["lyrics", "action", "track"], "offset": 0.1},
        )
        assert self("inspect")["columns"] == ["lyrics", "action", "track"]
        send("set_start", id=first, start=0)
        send("display", settings={"annotated": False, "ribbon": True, "strips": True})
        assert not self("inspect")["annotated"]
        send("display", settings={"annotated": True, "ribbon": False})
        send("playback", action={"kind": "seek", "position": 0.25})
        assert self("inspect")["position"] == 0.25
        send("playback", action={"kind": "rewind"})
        send("duplicate", id=first)
        copy = state["affected"]
        assert copy != first
        denied("invalid", "delete", id=copy)
        send("delete", id=copy, confirm=True)
        assert copy not in [s["id"] for s in state["scenes"]]
        send("undo")
        assert state["scenes"][1]["id"] == copy
        send("redo")
        gid = send("collect", id=first, title="Collected")["galleryId"]
        send("gallery", galleryId=gid, action={"rename": "Renamed"})
        assert state["gallery"][-1]["title"] == "Renamed"
        send("gallery", galleryId=gid, action={"remove": True})
        print(
            "User handoff, project, display, transport, duplicate, delete protection, undo and gallery OK"
        )
        gid = state["gallery"][0]["id"]

        def art(kind, **params):
            send("art", id=first, action={"kind": kind, **params})
            return self("scene", id=first)["scene"]

        denied(
            "invalid",
            "art",
            id=first,
            action={"kind": "image", "settings": {"crop": {"x": 0, "y": 0, "w": 0.5, "h": 1}}},
        )
        image = art(
            "image",
            settings={"filter": "grayscale", "crop": "fill", "look": {"mirrorX": True, "rotation": 30}},
        )
        assert image["look"]["rotation"] == 30 and "crop" in image
        art("image", settings={"filter": "originalImage", "crop": "fit", "look": None})
        art("camera", settings={"curve": "easeIn", "from": 0.2, "to": 0.8, "reverse": True})
        art("draw", type="note", a=[1, 1], b=[100, 50])
        art(
            "draw",
            type="split",
            a=[1, 1],
            b=[300, 500],
            layer={"galleryId": gid, "entry": "fadeIn", "from": 0.1, "to": 0.9},
        )
        p = art(
            "draw",
            type="pip",
            a=[40, 50],
            b=[350, 250],
            layer={"galleryId": gid, "round": True, "travel": [[0, 0], [300, 100]]},
        )
        mid = p["marks"][-1]["id"]
        art("object", markId=mid, settings={"layer": {"locked": True}})
        denied(
            "locked",
            "art",
            id=first,
            action={"kind": "object", "markId": mid, "settings": {"layer": {"opacity": 0.1}}},
        )
        art("object", markId=mid, settings={"layer": {"locked": False}})
        send("order", id=first, markId=mid, position=2)
        assert self("inspect")["layers"][0]["order"][1] == mid
        send("span", id=first, markId=mid, firstId=first, lastId=state["scenes"][1]["id"])
        assert mid in self("inspect")["layers"][1]["order"]
        art(
            "mask",
            points=[[10, 20], [120, 120], [75, 360]],
            layer={"galleryId": gid, "flip": True, "placement": {"origin": [4, 3], "scale": 0.5}},
        )
        traced = art("wand", galleryId=gid, seeds=[{"at": [400, 300], "tolerance": 255}])
        assert traced["marks"][-1]["type"] == "mask"
        maskId = traced["marks"][-1]["id"]
        changed = art(
            "wand",
            markId=maskId,
            base="existing",
            brushes=[{"points": [[400, 300], [450, 350]], "radius": 12, "mode": "subtract"}],
        )
        assert changed["marks"][-1] != traced["marks"][-1]
        clean = self("composition", id=first, revision=state["revision"])["data"]
        guides = self("composition", id=first, revision=state["revision"], annotated=True)["data"]
        assert clean != guides and clean.startswith("/9j/")
        art("object", markId=mid, settings={"layer": {"paper": True}})
        art("object", markId=mid, settings={"layer": {"galleryId": gid}})
        print(
            "Look, filters, framing, camera, note, split, pip, masks, wand, motion, lock, order and spans OK"
        )
        send("split", times=[0.4])
        assert self("inspect")["timeline"][0]["end"] == 0.4
        send("rhythm", action={"kind": "merge", "times": [0.46, 1.4]})
        assert self("inspect")["markers"] == [0.46, 1.4]
        send("rhythm", action={"kind": "align"})
        send("rhythm", action={"kind": "split"})
        denied("invalid", "rhythm", action={"kind": "generate"})
        old = state["scenes"]
        send("rhythm", action={"kind": "generate", "confirm": True})
        assert len(state["scenes"]) == 3
        send("undo")
        assert state["scenes"] == old
        print("Automatic beat detection, markers, split, alignment and generation with undo OK")

    def edits(self):
        state = self("status")
        target = state["scenes"][-1]["id"]

        def send(op, **args):
            nonlocal state
            state = self(op, revision=state["revision"], **args)

        def edit(**changes):
            send("edit", id=target, changes=changes)

        def reject(changes, draft=False, dynamic=False):
            body = {"op": "edit", "revision": state["revision"], "id": target, "changes": changes}
            schema = self.details["edit"]["draftRequest" if draft else "request"]
            if not dynamic:
                assert not Draft202012Validator(schema).is_valid(body)
            try:
                self.client(**body)
            except RuntimeError as err:
                assert str(err) == "invalid"
            else:
                raise AssertionError("Invalid edit accepted")
            assert self("status")["revision"] == state["revision"]

        fields = self.details["edit"]["request"]["properties"]["changes"]["properties"]
        assert set(fields) == {
            "title",
            "action",
            "direction",
            "acting",
            "mood",
            "lighting",
            "effects",
            "music",
            "lyrics",
            "shot",
            "sound",
            "dialogue",
            "duration",
            "galleryId",
            "transition",
            "transitionDuration",
            "cameraMove",
            "add",
            "mark",
        }
        for changes in [
            {},
            {"title": "x" * 16001},
            {"duration": 0},
            {"duration": 86400.01},
            {"duration": 1.001},
            {"transition": "Fade"},
            {"transitionDuration": 0},
            {"camera": "Pan"},
            {"add": {"type": "pen", "points": [[0, 0]]}},
            {"add": {"type": "arrow", "a": [0, 0], "b": [1281, 720]}},
            {"add": {"type": "text", "a": [0, 0], "b": [1, 1], "text": "x", "color": "#fff"}},
            {"cameraMove": {"start": [0, 0, 63], "end": [0, 0, 640]}},
            {"mark": {"id": "x", "remove": True, "opacity": 0}},
        ]:
            reject(changes)
        reject({"duration": 1, "transitionDuration": 1.1}, dynamic=True)
        reject({"cameraMove": {"start": [1, 1, 1280], "end": [0, 0, 640]}}, dynamic=True)
        send("create", changes={"title": "Contract", "duration": 0.01})
        target = state["affected"]
        send("move", id=target, position=1)
        send("select", id=target)
        edit(duration=86400, title="x" * 16000)
        edit(duration=3, title="Checked", transitionDuration=3)
        transitions = fields["transition"]["enum"]
        assert len(transitions) == 10
        for t in reversed(transitions):
            edit(transition=t)
        for curve in fields["cameraMove"]["properties"]["curve"]["enum"]:
            edit(cameraMove={"start": [0, 0, 1280], "end": [1216, 684, 64], "curve": curve})
        for item in [
            {"type": "pen", "points": [[0, 0], [1280, 720]], "width": 1},
            {"type": "arrow", "a": [0, 0], "b": [100, 100], "color": "#0a1B2c", "width": 50},
            {"type": "text", "a": [1, 2], "b": [3, 4], "text": "caption"},
            {"type": "pip", "a": [0, 0], "b": [200, 100], "galleryId": state["gallery"][0]["id"]},
        ]:
            edit(add=item)
        mark = self("scene", id=target)["scene"]["marks"][-1]["id"]
        reject({"mark": {"id": mark, "opacity": 1.1}})
        reject({"mark": {"id": mark, "rotation": 181}})
        edit(mark={"id": mark, "opacity": 0, "rotation": -180, "name": "Layer", "hidden": True})
        edit(mark={"id": mark, "opacity": 1, "rotation": 180, "hidden": False})
        edit(mark={"id": mark, "remove": True})
        send("preview", id=target)
        preview = self("describe")
        assert preview["view"] == "preview" and preview["operations"]["stop"]["available"]
        assert not preview["operations"]["edit"]["available"]
        send("playback", action={"kind": "pause"})
        send("playback", action={"kind": "seek", "position": 0.1})
        assert self("inspect")["position"] == 0.1
        send("stop")
        send("open", id=target)
        for _ in range(50):
            draft = self("describe")
            if draft["operations"]["save"]["available"]:
                break
            time.sleep(0.1)
        assert draft["view"] == "draft" and draft["operations"]["save"]["available"]
        assert "draft_open" in draft["operations"]["import_image"]["blockedBy"]
        reject({"title": "table only"}, draft=True)
        edit(transition="Schwarzblende")
        send("art", id=target, action={"kind": "camera", "settings": {"curve": "linear"}})
        assert self("scene", id=target)["scene"]["cameraCue"]["curve"] == "linear"
        send("save", id=target)
        send("open", id=target)
        edit(transition="Irisblende")
        assert self("composition", id=target, revision=state["revision"])["height"] == 720
        send("discard", id=target, confirm=True)
        assert not state.get("draft") and self("scene", id=target)["scene"]["transition"] == "Schwarzblende"
        assert self.covered == READ | WRITE, (READ | WRITE) - self.covered
        print(
            f"All {len(self.covered)} successful request/response pairs, 10 transitions, curves, layers, ranges, draft and preview OK"
        )
