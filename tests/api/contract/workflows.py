"""Validate board, export, playback and artwork operations."""

import json


class WorkChecks:
    def extended(self, root, video):
        """Exercise project, export, animation and rhythm commands.

        :param root: Project directory.
        :param video: Shared clip metadata.
        :returns: None.
        """
        state = self("status")

        def send(op, **args):
            """Submit a command using the latest tested revision.

            :param op: Operation name.
            :param args: Additional request fields.
            :returns: Updated state.
            """
            nonlocal state
            state = self(op, revision=state["revision"], **args)
            return state

        def denied(code, op, **args):
            """Assert that an operation is refused without changing state.

            :param code: Expected error.
            :param op: Operation name.
            :param args: Request fields.
            :returns: None.
            """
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
            """Request an export and resolve its output.

            :param fmt: Output format.
            :param params: Format options.
            :returns: Generated artifact path.
            """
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
        print("User handoff, project, display, transport, duplicate, delete protection, undo and gallery OK")
        gid = state["gallery"][0]["id"]

        def art(kind, **params):
            """Apply an artwork operation to the first scene.

            :param kind: Operation kind.
            :param params: Artwork settings.
            :returns: Updated scene.
            """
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
