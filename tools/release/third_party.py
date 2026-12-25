"""Build offline third-party notices and verify them against reviewed inputs.

Run from the repository root with Python 3.11+. The only way to propose new
hashes is the explicit --candidate command. It never writes the review files.
"""

import argparse
import hashlib
import json
import os
import subprocess
import tarfile
import tomllib
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent / "licenses"
TARGETS = {"Linux": "x86_64-unknown-linux-gnu", "Windows": "x86_64-pc-windows-gnullvm"}
PREFIXES = ("COPYRIGHT", "COPYING", "LICENCE", "LICENSE", "NOTICE", "UNLICENSE",
            "THIRDPARTYNOTICE", "FEEL-FREE")
SUPPLEMENTS = json.loads((ROOT / "supplements.json").read_text())
NPM_EXTRA = {"pako@2.2.0": ["lib/zlib/README"]}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def text_file(path):
    data = path.read_bytes()
    require(data.decode("utf-8-sig").strip(), f"Empty notice: {path.name}")
    return data


def supplements():
    files = SUPPLEMENTS["files"]
    used = {name for items in SUPPLEMENTS["packages"].values() for name in items}
    require(used == set(files), "Incomplete supplement map")
    for name, meta in files.items():
        data = text_file(ROOT / "originals" / name)
        require(digest(data) == meta["sha256"] and meta["sources"], f"Check source: {name}")
        yield name, data


def mpl_source(root, checksum):
    """Use only the original Cargo archive if every extracted source still matches."""
    cache = root.parents[2] / "cache" / root.parent.name
    path = cache / (root.name + ".crate")
    require(path.is_file(), f"Missing registry source archive: {path.name}")
    data = path.read_bytes()
    require(digest(data) == checksum, f"Source differs from Cargo.lock: {path.name}")
    actual = {f.relative_to(root).as_posix() for f in root.rglob("*")
              if f.is_file() and f.relative_to(root).as_posix() != ".cargo-ok"}
    with tarfile.open(path, "r:gz") as archive:
        for member in archive:
            if member.isdir():
                continue
            relative = Path(member.name).relative_to(root.name).as_posix()
            require(member.isfile() and relative in actual, f"Check MPL file: {member.name}")
            require((root / relative).read_bytes() == archive.extractfile(member).read(),
                    f"Modified MPL file needs its own source distribution: {member.name}")
            actual.remove(relative)
    require(not actual, f"Unreviewed files in {root.name}")
    return data


def dependencies(build, target):
    lock = tomllib.loads(Path("src-tauri/Cargo.lock").read_text())["package"]
    checksums = {(p["name"], p["version"]): p["checksum"] for p in lock if "checksum" in p}
    metadata = json.loads((build / f"{target}.json").read_text())
    for package in metadata["packages"]:
        name, version = package["name"], package["version"]
        if not package["source"]:
            require(name == "frameboard", f"Review local dependency: {name}")
            continue
        checksum = checksums.get((name, version))
        require(checksum and package["source"].startswith("registry+"),
                f"Check Cargo source: {name} {version}")
        root = Path(package["manifest_path"]).parent
        yield name, version, package["license"], root, checksum
    for folder, package in json.loads(Path("package-lock.json").read_text())["packages"].items():
        if folder and not package.get("dev"):
            root = Path(folder)
            name = folder.split("node_modules/")[-1]
            local = json.loads((root / "package.json").read_text())
            require((local["name"], local["version"]) == (name, package["version"]),
                    f"Run npm ci before packaging: {name}")
            yield name, package["version"], package.get("license"), root, None


def notices(build, target):
    sources = ["Package\tVersion\tArchive\tSHA-256\tUpstream"]
    vendor = dict(supplements())
    files, bodies, records, inventory = {}, {}, [], []
    for name, version, license_id, root, checksum in sorted(dependencies(build, target)):
        key = f"{name}@{version}"
        require(license_id, f"Missing licence expression: {key}")
        paths = sorted(p for p in root.iterdir() if p.is_file() and p.name.upper().startswith(PREFIXES))
        originals = [(p.name, text_file(p)) for p in paths]
        for extra in NPM_EXTRA.get(key, []):
            originals.append((extra, text_file(root / extra)))
        for extra in SUPPLEMENTS["packages"].get(key, []):
            originals.append((f"originals/{extra}", vendor[extra]))
        require(originals, f"No notice found for {key}. Check the exact upstream release.")
        references = []
        review = []
        for filename, body in originals:
            index = bodies.setdefault(body, len(bodies) + 1)
            references.append(f"{filename} → {index}")
            review.append(f"{filename}={digest(body)}")
        if "MPL" in license_id:
            if license_id == "MPL-2.0" and checksum:
                filename = f"MPL/{name}-{version}.crate"
                files[filename] = mpl_source(root, checksum)
                url = f"https://static.crates.io/crates/{name}/{name}-{version}.crate"
                sources.append("\t".join((name, version, filename, checksum, url)))
                references.append(filename)
                review.append(f"{filename}={checksum}")
            else:
                require(key == "dompurify@3.5.1" and license_id == "(MPL-2.0 OR Apache-2.0)",
                        f"Review source obligations for {key}")
                references.append("Apache-2.0 option")
        records.append("\t".join((name, version, license_id, " | ".join(references))))
        inventory.append("\t".join((name, version, license_id, " ".join(review))))
    head = ("Frameboard · Third-party notices / Drittanbieter\n"
            "Includes build dependencies / Einschließlich Build-Abhängigkeiten\n"
            "Numbers refer to the full texts below. Die Nummern verweisen auf die Texte unten.\n"
            "Package\tVersion\tLicence\tFiles and text numbers / Dateien und Textnummern\n")
    parts = [(head + "\n".join(records) + "\n").encode()]
    for body, index in bodies.items():
        parts += [f"\n--- {index} ---\n".encode(), body, b"\n"]
    files["Drittanbieter.txt"] = b"".join(parts)
    files["MPL/SOURCES.tsv"] = ("\n".join(sources) + "\n").encode()
    files["MPL/LICENSE.txt"] = vendor["MPL-2.0.txt"]
    files["supplements.json"] = (ROOT / "supplements.json").read_bytes()
    return files, inventory


def runtime_files(build, platform):
    """Additional inputs outside Cargo and npm, including the PDF fonts."""
    files = {}
    if platform == "Windows":
        with ZipFile(build / "webview.nupkg") as webview:
            loader = build / "target" / TARGETS[platform] / "release/WebView2Loader.dll"
            require(loader.read_bytes() == webview.read("build/native/x64/WebView2Loader.dll"),
                    "WebView2 loader and NuGet notice package differ")
            for name in ("LICENSE.txt", "NOTICE.txt"):
                files["WebView2/" + name] = webview.read(name)
        files["LLVM-MinGW.txt"] = text_file(build / "mingw/LICENSE.TXT")
        runtime = build / "mingw/x86_64-w64-mingw32/share/mingw32"
        for name in ("COPYING.MinGW-w64-runtime.txt", "COPYING.winpthreads.txt",
                     "COPYING.winstorecompat.txt"):
            files["MinGW/" + name] = text_file(runtime / name)
    docdir = os.environ.get("RUST_DOCS")
    if not docdir:
        sysroot = subprocess.check_output(["rustc", "--print", "sysroot"], text=True).strip()
        docdir = Path(sysroot) / "share/doc/rust"
    docs = Path(docdir)
    for name in ("COPYRIGHT-library.html", "licenses/Apache-2.0.txt", "licenses/MIT.txt",
                 "licenses/LLVM-exception.txt", "licenses/Unicode-3.0.txt", "licenses/BSD-2-Clause.txt"):
        files["Rust/" + name] = text_file(docs / name)
    tools = build / platform.lower()
    config = (tools / "ffmpeg-8.1.4/config.h").read_text().splitlines()
    for flag in ("GPL", "NONFREE", "VERSION3", "LIBX264", "NETWORK"):
        require(f"#define CONFIG_{flag} 0" in config, f"Review FFmpeg CONFIG_{flag}")
    for name in ("COPYING.LGPLv2.1", "LICENSE.md"):
        files["FFmpeg/" + name] = text_file(tools / "ffmpeg-8.1.4" / name)
    files["FFmpeg/zlib.txt"] = text_file(tools / "zlib-1.3.1/LICENSE")
    files["FFmpeg/build-media.sh"] = text_file(ROOT.parent / "build-media.sh")
    for archive in ("ffmpeg-8.1.4.tar.xz", "zlib-1.3.1.tar.gz"):
        data = (build / archive).read_bytes()
        require(f"{digest(data)}  {archive}".encode() in files["FFmpeg/build-media.sh"],
                f"Wrong source archive: {archive}")
        files["FFmpeg/" + archive] = data
    files["Klee-One.txt"] = text_file(Path("public/licenses/Klee-One.txt"))
    require(Path("public/licenses/Klee-One.txt").read_text().split() ==
            Path("node_modules/@expo-google-fonts/klee-one/LICENSE_FONT").read_text().split(),
            "Klee One licence changed")
    icons = Path("node_modules/@quasar/extras")
    files["Material-Icons.txt"] = text_file(icons / "material-icons/LICENSE")
    require(files["Material-Icons.txt"] == text_file(icons / "material-icons-outlined/LICENSE"),
            "Review Material Icons Outlined separately")
    files["Fira-Sans.txt"] = text_file(Path("/usr/share/licenses/ttf-fira-sans/OFL.txt"))
    files["DejaVu.txt"] = text_file(Path("/usr/share/licenses/ttf-dejavu/LICENSE"))
    return files


def collect(build, platform, candidate=None):
    target = TARGETS[platform]
    files, inventory = notices(build, target)
    external = runtime_files(build, platform)
    files["README.txt"] = text_file(ROOT / "README.txt")
    compiler = subprocess.check_output(["rustc", "-Vv"], text=True).splitlines()
    rust = {s.split(": ", 1)[0]: s.split(": ", 1)[1] for s in compiler if ": " in s}
    external["Rust/Version.txt"] = f"rustc {rust['release']} ({rust['commit-hash']})\n".encode()
    files.update(external)
    lines = ["Package\tVersion\tLicence\tFiles and SHA-256"] + inventory
    lines += [f"@file\t-\t-\t{k}={digest(v)}" for k, v in sorted(external.items())]
    snapshot = ("\n".join(lines) + "\n").encode()
    review = ROOT / (platform + ".tsv")
    if candidate is not None:
        candidate.mkdir(exist_ok=True, parents=True)
        require(candidate.resolve() != ROOT.resolve(), "Use a separate review directory")
        (candidate / review.name).write_bytes(snapshot)
    else:
        require(review.read_bytes() == snapshot,
                f"Unreviewed {platform} inputs. Generate a candidate and inspect the diff.")
    files["Inventory.tsv"] = snapshot
    return files


def verify_package(archive, expected):
    with ZipFile(archive) as z:
        names = z.namelist()
        require(len(names) == len(set(names)), "Duplicate archive member")
        for path, data in expected.items():
            require(z.read("Frameboard/Lizenzen/" + path) == data, f"Bad notice or source: {path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("build", type=Path)
    parser.add_argument("--candidate", type=Path)
    args = parser.parse_args()
    for platform in TARGETS:
        files = collect(args.build, platform, args.candidate)
        print(platform, len(files), "files,", sum(k.endswith(".crate") for k in files), "MPL sources")
