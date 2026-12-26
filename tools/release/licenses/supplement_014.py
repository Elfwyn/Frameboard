"""Create a separate, version-bound notice archive. Never update the program ZIPs."""

import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from .notices import collect, digest, require

ORIGINAL = {
    "Linux": "2323fe2f308b89ce0907dec7205f7e9bdcb4c4d93ea978f815ed9cd4f1317d2b",
    "Windows": "86df13a30d01807631a67ed9b0046a069583a743ece1ff541cc92e91f5e7930c",
}
PREFIX = "Frameboard-0.1.4-Licenses"
INTRO = """Frameboard 0.1.4 · Windows x64 + Linux x64
Third-party notices and sources / Drittanbieterhinweise und Quellen

English
Keep this supplement alongside the matching original ZIP listed below.
If you pass on the application, include this supplement and the complete
original package. Open the Windows or Linux folder and read README.txt.
Drittanbieter.txt replaces the incomplete third-party list for that system.
MPL/ contains the complete unmodified source archives and the MPL 2.0
licence. MPL/SOURCES.tsv lists the versions, checksums and download URLs.
The FFmpeg and zlib source archives are already in the original ZIP under
Frameboard/Lizenzen/FFmpeg/. No installation or file replacement is needed.
These terms apply to third-party components. They grant no new rights to
Frameboard itself.

Deutsch
Bewahre diese Beilage beim passenden unten genannten Original-ZIP auf.
Gib die Anwendung zusammen mit dem vollständigen Originalpaket und dieser
Beilage weiter. Lies README.txt im Ordner Windows oder Linux.
Drittanbieter.txt ersetzt die unvollständige Liste für dieses System.
MPL/ enthält die vollständigen unveränderten Quellarchive und die MPL 2.0.
MPL/SOURCES.tsv nennt Versionen, Prüfsummen und Downloadadressen.
Die Quellarchive von FFmpeg und zlib liegen bereits im Programm-ZIP unter
Frameboard/Lizenzen/FFmpeg/. Du musst nichts installieren oder überschreiben.
Die Hinweise betreffen Drittkomponenten. Sie räumen keine zusätzlichen
Rechte an Frameboard selbst ein.

SHA-256 · Original application packages / Originalpakete
"""


def create(build, downloads, output):
    """Build the supplemental license package for the earlier release.

    :param build: Build directory.
    :param downloads: Original download folder.
    :param output: Destination directory.
    :returns: None.
    """
    intro = INTRO
    payload = {}
    for platform, expected in ORIGINAL.items():
        name = f"Frameboard-{platform}-x64.zip"
        original = downloads / name
        require(digest(original.read_bytes()) == expected, f"Wrong v0.1.4 package: {name}")
        intro += f"{expected}  {name}\n"
        files = collect(build, platform)
        with ZipFile(original) as app:
            old = app.read("Frameboard/Lizenzen/Drittanbieter.txt").decode()
            rows = old.split("\n--- 1 ---")[0].strip().splitlines()[2:]
            pinned = [
                line.split("\t")[:3]
                for line in files["Inventory.tsv"].decode().splitlines()[1:]
                if not line.startswith("@file\t")
            ]
            require(
                len(rows) == len(pinned)
                and all(row.startswith(f"{pkg} {v}   {lic}   ") for row, (pkg, v, lic) in zip(rows, pinned)),
                "Package/version mismatch",
            )
            for key, data in files.items():
                member = "Frameboard/Lizenzen/" + key
                if member in app.namelist() and key != "Drittanbieter.txt":
                    require(app.read(member) == data, f"Input changed: {member}")
                if key.endswith((".tar.xz", ".tar.gz")):
                    require(member in app.namelist(), f"Original missing {key}")
                    continue
                payload[platform + "/" + key] = data
    payload["README.txt"] = intro.encode()
    payload["SHA256SUMS"] = "".join(
        f"{digest(data)}  {name}\n" for name, data in sorted(payload.items())
    ).encode()
    output.mkdir(parents=True, exist_ok=True)
    target = output / (PREFIX + ".zip")
    tmp = target.with_suffix(".tmp")
    with ZipFile(tmp, "w") as archive:
        for path, data in sorted(payload.items()):
            item = ZipInfo(PREFIX + "/" + path)
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            archive.writestr(item, data, compress_type=ZIP_DEFLATED, compresslevel=6)
    with ZipFile(tmp) as archive:
        require(
            len(archive.infolist()) == len(payload) and archive.testzip() is None, "Invalid supplement ZIP"
        )
        for path, data in payload.items():
            require(archive.read(PREFIX + "/" + path) == data, f"Invalid file: {path}")
    tmp.replace(target)
    result = f"{digest(target.read_bytes())}  {target.name}\n"
    target.with_suffix(".zip.sha256").write_text(result)
    print(result, end="")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("build", type=Path)
    parser.add_argument("downloads", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    create(args.build, args.downloads, args.output)
