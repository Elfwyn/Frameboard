"""Linux integration test for a trusted commit. Run python3 tests/apiMedia.py
from the repository root with Xvfb, FFmpeg and the normal build prerequisites and Python jsonschema >= 4.18.
Only an isolated git archive gets a fixture for consent and the selected video.
No input events or display access to a user's desktop are required.
"""

import base64
import json
import os
import re
import secrets
import socket
import struct
import subprocess as sp
import tempfile
import time
from pathlib import Path

from apiContract import Contract


def instrument():
    p = Path("src-tauri/src/video.rs")
    s = p.read_text()
    s += """
    #[tauri::command]
    pub fn test_command(video: tauri::State<'_,Video>) -> String {
        let path=crate::folder().join("step");
        let Ok(step)=fs::read_to_string(&path) else {return String::new();};
        fs::remove_file(path).unwrap();
        if step=="share" {
            let file=crate::folder().join("film.mkv");
            *video.0.lock().unwrap()=Some(Selection::new("fixture".into(),file.clone()));
            return format!("share:{}",file.metadata().unwrap().len());
        }
        step
    }
    """
    p.write_text(s)
    p = Path("src-tauri/src/main.rs")
    p.write_text(
        p.read_text().replace(
            "            video::pick_video,",
            "            video::pick_video,\n            video::test_command,",
        )
    )
    p = Path("src/localApi.ts")
    p.write_text(
        "import { inspect } from './video'\n"
        + p.read_text().replace(
            "  provide(control,",
            """  async function pollFixture() {
        try {
          const command=await invoke<string>('test_command')
          if(command==='read' || command==='write' || command==='off') await change(command==='off'?'':command)
          if(command==='protect') invalidate()
          if(command.startsWith('share:')) {
            const fixture = {token:'fixture', file:'film.mkv', bytes:Number(command.slice(6)),relative:'Test/film.mkv'}
            await shareVideo(fixture,await inspect('fixture'))
            await invoke('close_video',{token:'fixture'})
          }
        } finally {setTimeout(pollFixture,100)}
      }
      setTimeout(pollFixture,900)
      provide(control,""",
        )
    )


def build(root, tree):
    with tempfile.TemporaryFile() as archive:
        sp.run(["git", "archive", tree], stdout=archive, check=True)
        archive.seek(0)
        sp.run(["tar", "-x", "-C", root], stdin=archive, check=True)
    os.chdir(root)
    instrument()
    sp.run(["npm", "ci", "--prefer-offline", "--no-fund", "--no-audit"], check=True)
    sp.run(["npm", "run", "build"], check=True)
    sp.run(
        [
            "cargo",
            "build",
            "--locked",
            "--manifest-path",
            "src-tauri/Cargo.toml",
            "--features",
            "tauri/custom-protocol",
        ],
        check=True,
        env={**os.environ, "CARGO_TARGET_DIR": str(root / "src-tauri/target")},
    )


def private_display(root):
    number = str(200 + secrets.randbelow(30000))

    def field(data):
        return struct.pack(">H", len(data)) + data

    auth = root / "xauth"
    auth.write_bytes(
        b"\xff\xff" + b"".join(map(field, [b"", number.encode(), b"MIT-MAGIC-COOKIE-1", os.urandom(16)]))
    )
    os.environ.update(DISPLAY=":" + number, XAUTHORITY=str(auth))
    display = sp.Popen(
        [
            "Xvfb",
            ":" + number,
            "-auth",
            str(auth),
            "-nolisten",
            "tcp",
            "-extension",
            "XTEST",
            "-screen",
            "0",
            "1450x970x24",
        ]
    )
    time.sleep(0.6)
    if display.poll() is not None:
        raise RuntimeError("Private display failed")
    return display


def exercise(P):
    blocks = re.findall(r"```python\n([\s\S]*?)```", Path("skills/frameboard/SKILL.md").read_text())
    assert len(blocks) == 5
    root = Path(tempfile.mkdtemp(dir=P))
    (root / "alsa.conf").write_text("pcm.!default { type null }\n")
    os.environ.update(
        ALSA_CONFIG_PATH=str(root / "alsa.conf"),
        HOME=str(root),
        XDG_DATA_HOME=str(root / "data"),
        XDG_CONFIG_HOME=str(root / "config"),
        XDG_CACHE_HOME=str(root / "cache"),
        GDK_BACKEND="x11",
        WEBKIT_DISABLE_DMABUF_RENDERER="1",
        FRAMEBOARD_DIR=str(root / "project"),
        DBUS_SESSION_BUS_ADDRESS="disabled:",
        NO_AT_BRIDGE="1",
    )
    for k in [
        "WAYLAND_DISPLAY",
        "SESSION_MANAGER",
        "XDG_RUNTIME_DIR",
        "AT_SPI_BUS_ADDRESS",
    ]:
        os.environ.pop(k, None)
    os.chdir(root)
    print("Test in", root)
    project = Path("project")
    project.mkdir()

    def ff(*args):
        return sp.check_output(["ffmpeg", "-loglevel", "error", "-nostdin", *map(str, args)])

    import shutil
    import wave

    (project / "audio").mkdir()
    with wave.open(str(project / "audio" / "test.wav"), "wb") as audio:
        audio.setparams((1, 2, 44100, 0, "NONE", ""))
        audio.writeframes((b"\x00\x60" * 800 + b"\0\0" * (22050 - 800)) * 16)
    shutil.copytree(P / "storyboard/images", project / "images")
    seed = json.loads((P / "src-tauri/assets/example.json").read_text())
    seed["track"] = {"file": "test.wav", "label": "Test"}
    (project / "board.json").write_text(json.dumps(seed))
    film = project / "film.mkv"
    Path("chapter.txt").write_text(
        ";FFMETADATA1\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=200\nEND=900\ntitle=Test chapter\n"
    )
    ff(
        "-f",
        "lavfi",
        "-i",
        "testsrc2=s=320x180:r=10:d=1",
        "-i",
        "chapter.txt",
        "-map_metadata",
        "1",
        "-map_chapters",
        "1",
        "-c:v",
        "ffv1",
        film,
    )
    sp.run(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            "1672x940",
            "-i",
            "-",
            "-frames:v",
            "1",
            "departure.png",
        ],
        input=os.urandom(1672 * 940 * 3),
        check=True,
    )
    session = root / ".local/state/frameboard/api.json"

    def wait(pred):
        for n in range(150):
            if pred():
                return
            time.sleep(0.1)
        raise AssertionError("timeout")

    def step(name):
        Path("instruction").write_text(name)
        Path("instruction").rename(project / "step")
        wait(lambda: not (project / "step").exists())
        time.sleep(0.4)

    contract = None

    def run(i):
        exec(compile(blocks[i], f"skill-{i}", "exec"), env)  # noqa: S102 - examples in trusted checkout

        if i == 0 and contract:
            env["frame"] = contract

    def err(reason, op, **args):
        try:
            frame(op, **args)
        except RuntimeError as e:
            assert str(e) == reason, (e, reason)
            return
        raise AssertionError("Unexpected success: " + op)

    def pixels(data):
        return ff("-i", data, "-pix_fmt", "rgb24", "-f", "rawvideo", "-")

    def board():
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
        status = lambda: frame("status")
        rev = env["state"]["revision"]
        err("not_found", "reference", galleryId="missing", revision=rev)
        print("Off, read access, JPEG reference and read-only refusals OK")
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
        assert (
            frame("reference", revision=s["revision"], galleryId=new["gallery"][-1]["id"])["width"] == 1280
        )
        s = frame("undo", revision=s["revision"])
        assert board()["scenes"] == before["scenes"] and board()["gallery"] == before["gallery"]
        s = frame("redo", revision=s["revision"])
        assert board() == new
        print("Skill upload, row 5, gallery link, selected ID, byte identity, one-step undo/redo OK")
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
