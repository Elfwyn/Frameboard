"""Build both colleague ZIPs from an explicit allowlist. Run at repository root."""

import hashlib
import json
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from guide_examples import EXAMPLES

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


def notices(target):
    packages = json.loads((build / f"{target}.json").read_text())["packages"]
    deps = [
        (p["name"], p["version"], p["license"], Path(p["manifest_path"]).parent)
        for p in packages
        if p["source"]
    ]
    for folder, p in json.loads(Path("package-lock.json").read_text())[
        "packages"
    ].items():
        if folder and not p.get("dev"):
            deps.append(
                (
                    folder.split("node_modules/")[-1],
                    p["version"],
                    p.get("license"),
                    Path(folder),
                )
            )
    note = ["Drittanbieter · einschließlich Build-Abhängigkeiten", ""]
    texts = {}
    for name, v, license_id, root in sorted(deps):
        refs = []
        for path in sorted(root.iterdir()):
            if (
                path.name.upper().startswith(
                    ("LICENSE", "LICENCE", "COPYING", "NOTICE", "COPYRIGHT")
                )
                and path.is_file()
            ):
                body = path.read_text(errors="replace").strip()
                if body:
                    refs.append(str(texts.setdefault(body, len(texts) + 1)))
        note.append(f"{name} {v}   {license_id or ''}   {' '.join(refs)}")
    for body, idx in texts.items():
        note.extend(["", f"--- {idx} ---", body])
    return "\n".join(note).encode()


def package(platform, target):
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
        for example in EXAMPLES:
            add("Beispiele/" + example.name, example)
        if windows:
            add("Frameboard.exe", release / "frameboard.exe", True)
            add("WebView2Loader.dll", release / "WebView2Loader.dll")
            with ZipFile(build / "webview.nupkg") as webview:
                for filename in ["LICENSE.txt", "NOTICE.txt"]:
                    add("Lizenzen/WebView2/" + filename, webview.read(filename))
            add("Lizenzen/LLVM-MinGW.txt", build / "mingw/LICENSE.TXT")
        else:
            add("Start.sh", scripts / "Start.sh", True)
            add("frameboard", release / "frameboard", True)
        for name in ["ffmpeg", "ffprobe"]:
            tool = "tools/" + name + ext
            add(tool, build / platform.lower() / tool, True)
        for name in ["ffmpeg-8.1.4.tar.xz", "zlib-1.3.1.tar.gz"]:
            add("Lizenzen/FFmpeg/" + name, build / name)
        for name in ["COPYING.LGPLv2.1", "LICENSE.md"]:
            add(
                "Lizenzen/FFmpeg/" + name,
                build / platform.lower() / "ffmpeg-8.1.4" / name,
            )
        add("Lizenzen/FFmpeg/zlib.txt", build / platform.lower() / "zlib-1.3.1/LICENSE")
        add("Lizenzen/FFmpeg/build-media.sh", scripts / "build-media.sh", True)
        add("Lizenzen/Klee-One.txt", "public/licenses/Klee-One.txt")
        add(
            "Lizenzen/Material-Icons.txt",
            "node_modules/@quasar/extras/material-icons/LICENSE",
        )
        add("Lizenzen/Fira-Sans.txt", "/usr/share/licenses/ttf-fira-sans/OFL.txt")
        add("Lizenzen/DejaVu.txt", "/usr/share/licenses/ttf-dejavu/LICENSE")
        add("Lizenzen/Drittanbieter.txt", notices(target))
    archive.with_suffix(".tmp").replace(archive)
    print(archive, archive.stat().st_size)
    return hashlib.sha256(archive.read_bytes()).hexdigest() + "  " + archive.name + "\n"


(output / "SHA256SUMS").write_text(
    package("Linux", "x86_64-unknown-linux-gnu")
    + package("Windows", "x86_64-pc-windows-gnullvm")
)
