"""Verify the image import contract and persisted gallery references."""

import base64
from pathlib import Path


def check_upload(project, frame, step, run, err, status, board):
    """Verify upload limits, byte identity and history.

    :param project: Project directory.
    :param frame: API client.
    :param step: Desktop command callback.
    :param run: Example runner.
    :param err: Error assertion.
    :param status: Status reader.
    :param board: Board reader.
    :returns: Valid upload fields.
    """
    step("write")
    state = status()
    assert state["mode"] == "write"
    available = frame("describe")["operations"]
    assert available["create"]["available"] and not available["capture"]["available"]
    assert not available["undo"]["available"]
    before = board()
    rev = state["revision"]
    args = {
        "title": "test",
        "mime": "image/png",
        "data": base64.b64encode(Path("departure.png").read_bytes()).decode(),
    }
    err("stale", "import_image", revision="revoked", **args)
    err("invalid", "import_image", revision=rev, **args, path="picture.png")
    err("invalid", "import_image", revision=rev, **args, changes={"duration": 0})
    err(
        "invalid_image",
        "import_image",
        **{**args, "mime": "image/jpeg"},
        revision=rev,
    )
    err(
        "invalid_image",
        "import_image",
        **{**args, "data": "https://example.invalid"},
        revision=rev,
    )
    err("body_limit", "import_image", data="a" * (12 * 1024 * 1024))
    err("video_not_shared", "capture", revision=rev, sourceId="unknown", frame=1)
    assert before == board()
    print("Invalid uploads, path, denied video and stale revision OK")
    for scene in before["scenes"]:
        actual = frame("scene", id=scene["id"])["scene"]["marks"]
        for mark, live in zip(scene["marks"], actual):
            mark.setdefault("id", live["id"])
    run(0)
    run(3)
    new = board()
    assert len(new["scenes"]) == 5 and new["scenes"][:4] == before["scenes"]
    picture = project / "images" / new["scenes"][4]["image"]
    assert picture.read_bytes() == Path("departure.png").read_bytes()
    assert new["gallery"][-1]["image"] == picture.name
    s = status()
    assert frame("reference", revision=s["revision"], galleryId=new["gallery"][-1]["id"])["width"] == 1280
    s = frame("undo", revision=s["revision"])
    assert board()["scenes"] == before["scenes"] and board()["gallery"] == before["gallery"]
    s = frame("redo", revision=s["revision"])
    assert board() == new
    print("Skill upload, row 5, gallery link, selected ID, byte identity, one-step undo/redo OK")
    return args
