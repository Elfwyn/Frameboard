"""Create private storyboard and video fixtures for API tests."""

import json
import os
import subprocess as sp
import tempfile
from pathlib import Path


def ff(*args):
    """Invoke FFmpeg on the fixture files.

    :param args: FFmpeg arguments.
    :returns: Captured output bytes.
    """
    return sp.check_output(["ffmpeg", "-loglevel", "error", "-nostdin", *map(str, args)])


def prepare_project(P):
    """Set up private storage, example assets and test media.

    :param P: Isolated checkout.
    :returns: Project directory, film and discovery path.
    """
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
    return project, film, session
