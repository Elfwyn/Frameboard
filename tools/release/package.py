"""Build both colleague ZIPs from an explicit allowlist. Run at repository root."""

import hashlib
import json
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from guide_examples import EXAMPLES
from third_party import TARGETS, collect, verify_package

build = Path(sys.argv[1]).resolve()
scripts = Path("tools/release")
output = Path("output/release")
output.mkdir(exist_ok=True, parents=True)
version = json.loads(Path("package.json").read_text())["version"]

WINDOWS = """Du brauchst Windows 10 oder 11 auf einem 64-Bit-PC und die
WebView2-Laufzeit. Öffne Frameboard.exe mit einem Doppelklick.
Die Datei WebView2Loader.dll muss im selben Ordner liegen.
Falls die Laufzeit fehlt, installiere die Evergreen Runtime von
Microsoft und starte Frameboard erneut. Du findest sie unter
https://developer.microsoft.com/en-us/microsoft-edge/webview2/.

Die Windows-Ausgabe ist nicht digital signiert. Beachte auf
verwalteten Geräten die Vorgaben deiner IT-Abteilung."""
LINUX = """Du brauchst Linux auf einem x86-64-Rechner mit Kernel 6.1 oder
neuer, glibc ab 2.35, GTK 3, WebKitGTK 4.1 und ALSA. Öffne im
entpackten Ordner „Frameboard“ ein Terminal und führe den
folgenden Befehl aus.

    sh Start.sh

Das Skript stellt die Ausführungsrechte wieder her. Danach kannst
du die App auch mit ./frameboard starten. Wähle einen Speicherort,
an dem du Programme ausführen darfst.

Falls Bibliotheken fehlen, verwende den Befehl für dein System.

Debian 12
    sudo apt install libwebkit2gtk-4.1-0 libgtk-3-0 libasound2
Ubuntu 24.04
    sudo apt install libwebkit2gtk-4.1-0 libgtk-3-0t64 libasound2t64
Arch / CachyOS
    sudo pacman -S --needed webkit2gtk-4.1 gtk3 alsa-lib
Fedora
    sudo dnf install webkit2gtk4.1 gtk3 alsa-lib"""


def package(platform):
    target = TARGETS[platform]
    licences = collect(build, platform)
    windows = platform == "Windows"
    ext = ".exe" if windows else ""
    release = build / "target" / (target if windows else "") / "release"
    archive = output / f"Frameboard-{platform}-x64.zip"
    readme = (
        (scripts / "README.txt")
        .read_text()
        .format(
            platform=platform,
            version=version,
            startup=WINDOWS if windows else LINUX,
            workspace=r"%LOCALAPPDATA%\de.amv.frameboard\storyboard"
            if windows
            else "~/.local/share/de.amv.frameboard/storyboard\n\nWenn du XDG_DATA_HOME festgelegt hast, verwendet Frameboard\nstattdessen $XDG_DATA_HOME/de.amv.frameboard/storyboard.",
        )
    )
    with ZipFile(archive.with_suffix(".tmp"), "w") as z:

        def add(name, source, executable=False):
            entry = ZipInfo("Frameboard/" + name)
            entry.create_system = 3
            entry.external_attr = (0o100755 if executable else 0o100644) << 16
            data = source if isinstance(source, bytes) else Path(source).read_bytes()
            if (
                str(Path.home()).encode() in data
                or b"/volume1/Projekt-Freigabe" in data
            ):
                raise ValueError(f"Local path in {name}")
            z.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=6)

        add(
            "README.txt",
            readme.replace("\n", "\r\n").encode("utf-8-sig")
            if windows
            else readme.encode(),
        )
        add("Frameboard-Handbuch.pdf", "output/pdf/Frameboard-Handbuch.pdf")
        add("Frameboard-User-Guide.pdf", "docs/Frameboard-User-Guide.pdf")
        for name in ("skills/frameboard/SKILL.md", "API.md", "API.de.md", "API-catalog.json"):
            add(name, name)
        for example in EXAMPLES:
            add("Beispiele/" + example.name, example)
        if windows:
            add("Frameboard.exe", release / "frameboard.exe", True)
            add("WebView2Loader.dll", release / "WebView2Loader.dll")
        else:
            add("Start.sh", scripts / "Start.sh", True)
            add("frameboard", release / "frameboard", True)
        for name in ["ffmpeg", "ffprobe"]:
            tool = "tools/" + name + ext
            add(tool, build / platform.lower() / tool, True)
        for name, data in sorted(licences.items()):
            add("Lizenzen/" + name, data, name == "FFmpeg/build-media.sh")
    verify_package(archive.with_suffix(".tmp"), licences)
    archive.with_suffix(".tmp").replace(archive)
    print(archive, archive.stat().st_size)
    return hashlib.sha256(archive.read_bytes()).hexdigest() + "  " + archive.name + "\n"


(output / "SHA256SUMS").write_text(
    package("Linux") + package("Windows")
)
