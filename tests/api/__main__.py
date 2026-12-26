"""Linux integration test for a trusted commit. Run python3 -m tests.api
from the repository root with Xvfb, FFmpeg and the normal build prerequisites and Python jsonschema >= 4.18.
Only an isolated git archive gets a fixture for consent and the selected video.
No input events or display access to a user's desktop are required.
"""

import json
import re
import socket
import subprocess as sp
import tempfile
import time
from pathlib import Path

from tests.api.contract.catalog import Contract
from tests.api.fixtures.desktop import build, private_display
from tests.api.fixtures.project import prepare_project
from tests.api.media.capture import check_capture
from tests.api.media.upload import check_upload


def exercise(P):
    """Check desktop permissions, skill examples and protected state.

    :param P: Root of the instrumented checkout.
    :returns: Verified static API catalogue.
    """
    blocks = re.findall(r"```python\n([\s\S]*?)```", Path("skills/frameboard/SKILL.md").read_text())
    assert len(blocks) == 5
    project, film, session = prepare_project(P)

    def wait(pred):
        """Poll a test condition until success or timeout.

        :param pred: Readiness callback.
        :returns: None.
        """
        for n in range(150):
            if pred():
                return
            time.sleep(0.1)
        raise AssertionError("timeout")

    def step(name):
        """Deliver one command to the test desktop.

        :param name: Instruction name.
        :returns: None.
        """
        Path("instruction").write_text(name)
        Path("instruction").rename(project / "step")
        wait(lambda: not (project / "step").exists())
        time.sleep(0.4)

    contract = None

    def run(i):
        """Execute a trusted skill example with the current client.

        :param i: Zero-based example index.
        :returns: None.
        """
        exec(compile(blocks[i], f"skill-{i}", "exec"), env)  # noqa: S102 - examples in trusted checkout

        if i == 0 and contract:
            env["frame"] = contract

    def err(reason, op, **args):
        """Require a request to fail with the specified code.

        :param reason: Expected error.
        :param op: Operation name.
        :param args: Request fields.
        :returns: None.
        """
        try:
            frame(op, **args)
        except RuntimeError as e:
            assert str(e) == reason, (e, reason)
            return
        raise AssertionError("Unexpected success: " + op)

    def board():
        """Read the persisted test storyboard.

        :returns: Decoded project data.
        """
        return json.loads((project / "board.json").read_text())

    with open("app.log", "ab") as log:
        app = sp.Popen([str(P / "src-tauri/target/debug/frameboard")], stdout=log, stderr=log)
    try:
        env = {}
        wait(lambda: (project / "board.json").exists())
        time.sleep(1.7)
        assert not session.exists()
        step("read")
        wait(session.exists)
        run(0)
        contract = Contract(env["frame"], session, json.loads((P / "package.json").read_text())["version"])
        frame = env["frame"] = contract
        assert len(env["transitions"]) == 10 and "duration" in env["allowed_fields"]
        err("not_found", "describe", operation="__proto__")
        err("not_found", "describe", operation="unknown")
        err("invalid", "describe", operation=None)
        err("invalid", "describe", path="ignored")
        err("invalid", "describe", revision=env["state"]["revision"])
        err("read_only", "edit", id="x", changes={"title": "denied"})
        assert env["state"]["mode"] == "read"
        run(2)
        assert env["jpeg"][:2] == b"\xff\xd8" and max(env["ref"]["width"], env["ref"]["height"]) <= 1280
        err("read_only", "import_image")
        err("read_only", "capture")
        for op in (
            "export",
            "art",
            "project",
            "delete",
            "playback",
            "rhythm",
            "request_user",
            "frame_preview",
        ):
            err("read_only", op)
        err("invalid", "reference", path="/etc", revision=env["state"]["revision"])

        def status():
            """Request the current permission and revision state.

            :returns: Status response.
            """
            return frame("status")

        rev = env["state"]["revision"]
        err("not_found", "reference", galleryId="missing", revision=rev)
        print("Off, read access, JPEG reference and read-only refusals OK")
        args = check_upload(project, frame, step, run, err, status, board)
        video = check_capture(project, film, frame, env, step, run, err, status, board)
        assert status()["mode"] == "read" and not status()["videos"]
        step("write")
        err(
            "video_not_shared",
            "capture",
            revision=status()["revision"],
            sourceId=video["id"],
            frame=2,
        )
        step("share")
        s = status()
        assert s["videos"][0]["id"] != video["id"]
        video = s["videos"][0]
        contract.extended(project, video)
        s = status()
        film.touch()
        err(
            "video_unavailable",
            "capture",
            sourceId=video["id"],
            revision=s["revision"],
            frame=2,
        )
        run(0)
        run(1)
        contract.edits()
        s = status()
        s = frame("open", id=s["scenes"][0]["id"], revision=s["revision"])
        err("draft_open", "import_image", revision=s["revision"], **args)
        err(
            "draft_open",
            "capture",
            sourceId=video["id"],
            revision=s["revision"],
            frame=1,
        )
        step("protect")
        blocked = status()
        assert not blocked["canSave"]
        err("protected_draft", "discard", id=blocked["draft"], revision=blocked["revision"], confirm=True)
        err("protected_draft", "save", id=blocked["draft"], revision=blocked["revision"])
        changed = board()
        changed["title"] = "External"
        (project / "board.json").write_text(json.dumps(changed))
        err("external_change", "import_image", revision=blocked["revision"], **args)
        assert board() == changed
        previous = json.loads(session.read_text())
        step("off")
        assert not session.exists()
        with socket.socket() as sock:
            sock.settimeout(1)
            assert sock.connect_ex(("127.0.0.1", previous["port"])) != 0
        print("All five skill blocks, changed file, draft, conflict and off OK")
        return contract.catalog
    finally:
        app.terminate()
        app.wait(timeout=10)


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tree", nargs="?", default="HEAD")
    parser.add_argument(
        "--write-catalog",
        action="store_true",
        help="Regenerate API-catalog.json from the tested isolated application",
    )
    args = parser.parse_args()
    output = Path("API-catalog.json").resolve()
    with tempfile.TemporaryDirectory(prefix="fb-media-") as tmp:
        base = Path(tmp).resolve()
        build(base, args.tree)
        display = private_display(base)
        try:
            catalog = exercise(base)
        finally:
            display.terminate()
            display.wait(timeout=10)

        assert catalog and catalog["operations"]
        if args.write_catalog:
            output.write_text(
                json.dumps(catalog, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8"
            )
        else:
            assert catalog == json.loads((base / "API-catalog.json").read_text(encoding="utf-8")), (
                "Regenerate API-catalog.json with --write-catalog"
            )
        print("Static catalog checked against all live operation details")
