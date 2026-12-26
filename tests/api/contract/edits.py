"""Exercise scene edits and protected draft state transitions."""

import time

from jsonschema import Draft202012Validator

from .operations import READ, WRITE


class EditChecks:
    def edits(self):
        """Test editable fields, invalid inputs, preview and draft history.

        :returns: None.
        """
        state = self("status")
        target = state["scenes"][-1]["id"]

        def send(op, **args):
            """Submit a command using the latest tested revision.

            :param op: Operation name.
            :param args: Additional request fields.
            :returns: None.
            """
            nonlocal state
            state = self(op, revision=state["revision"], **args)

        def edit(**changes):
            """Modify the selected scene through the current client.

            :param changes: Field changes.
            :returns: None.
            """
            send("edit", id=target, changes=changes)

        def reject(changes, draft=False, dynamic=False):
            """Verify rejection of an invalid edit without a revision change.

            :param changes: Proposed patch.
            :param draft: Whether to use the draft schema.
            :param dynamic: Whether validation depends on live data.
            :returns: None.
            """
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
