"""Exercise the scrubber grant and compare decoded frames to source pixels."""

from tests.api.fixtures.project import ff


def check_capture(project, film, frame, env, step, run, err, status, board):
    """Verify frame indexing and changing video permissions.

    :param project: Project directory.
    :param film: Test film.
    :param frame: API client.
    :param env: Skill execution scope.
    :param step: Desktop command callback.
    :param run: Example runner.
    :param err: Error assertion.
    :param status: Status reader.
    :param board: Board reader.
    :returns: Previously granted video metadata.
    """

    def pixels(data):
        """Decode an image into RGB samples.

        :param data: Image path.
        :returns: Raw pixel bytes.
        """
        return ff("-i", data, "-pix_fmt", "rgb24", "-f", "rawvideo", "-")

    step("share")
    run(0)
    s = env["state"]
    video = s["videos"][0]
    assert frame("describe")["operations"]["capture"]["available"]
    assert video["chapters"][0]["number"] == 1 and video["chapters"][0]["frame"] == 3
    assert video["frames"] == 10 and video["firstUs"] == 0 and video["lastUs"] == 900000
    opts = {"sourceId": video["id"], "revision": s["revision"]}
    for bad in [
        {"frame": 11},
        {"frame": 0},
        {"timeUs": 900001},
        {"timeUs": -1},
        {"frame": 1.5},
    ]:
        err("out_of_range", "capture", **opts, **bad)
    err("invalid", "capture", **opts, timeUs=1, frame=1)
    err("invalid", "capture", **opts, path="film.mkv", frame=1)
    err("not_found", "capture", revision=s["revision"], sourceId="other", frame=1)
    run(4)
    s = env["state"]
    b = board()
    c = b["gallery"][-1]
    assert c["video"] == {
        "file": "film.mkv",
        "bytes": film.stat().st_size,
        "frame": 3,
        "timeUs": 200000,
        "relative": "Test/film.mkv",
        "chapter": 1,
        "chapterTitle": "Test chapter",
    }, c["video"]
    assert b["scenes"][-1]["image"] == c["image"]

    def verify_image(c, n):
        """Compare stored artwork to an independently decoded frame.

        :param c: Gallery card.
        :param n: One-based frame number.
        :returns: None.
        """
        ref = ff(
            "-i",
            film,
            "-vf",
            f"select=eq(n\\,{n - 1})",
            "-frames:v",
            "1",
            "-pix_fmt",
            "rgb24",
            "-f",
            "rawvideo",
            "-",
        )
        assert pixels(project / "images" / c["image"]) == ref

    verify_image(c, 3)
    opts["revision"] = s["revision"]
    err("already_captured", "capture", **opts, frame=3)
    s = frame("capture", **opts, timeUs=580000)
    c = board()["gallery"][-1]
    assert c["video"]["timeUs"] == 500000 and c["video"]["frame"] == 6
    verify_image(c, 6)
    s = frame(
        "edit",
        revision=s["revision"],
        id=s["scenes"][4]["id"],
        changes={"galleryId": s["galleryId"]},
    )
    assert board()["scenes"][4]["image"] == c["image"]
    print(
        "Shared clip, frame 3, 580000 µs → frame 6, pixel equality, chapter, source metadata, new and existing scenes OK"
    )
    step("read")
    return video
