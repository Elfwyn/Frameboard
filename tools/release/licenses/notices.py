"""Build offline third-party notices and verify them against reviewed inputs.

Run from the repository root with Python 3.11+. The only way to propose new
hashes is the explicit --candidate command. It never writes the review files.
"""

import argparse
import json
import subprocess
import tomllib
from pathlib import Path
from zipfile import ZipFile

from .inputs import (
    NPM_EXTRA,
    PREFIXES,
    ROOT,
    SUPPLEMENTS,
    TARGETS,
    digest,
    mpl_source,
    require,
    supplements,
    text_file,
)
from .runtime import runtime_files


def dependencies(build, target):
    """Iterate the Rust and npm dependency inventory.

    :param build: Build directory.
    :param target: Rust target triple.
    :returns: Package identifiers, license metadata, locations and checksums.
    """
    lock = tomllib.loads(Path("src-tauri/Cargo.lock").read_text())["package"]
    checksums = {(p["name"], p["version"]): p["checksum"] for p in lock if "checksum" in p}
    metadata = json.loads((build / f"{target}.json").read_text())
    for package in metadata["packages"]:
        name, version = package["name"], package["version"]
        if not package["source"]:
            require(name == "frameboard", f"Review local dependency: {name}")
            continue
        checksum = checksums.get((name, version))
        require(
            checksum and package["source"].startswith("registry+"), f"Check Cargo source: {name} {version}"
        )
        root = Path(package["manifest_path"]).parent
        yield name, version, package["license"], root, checksum
    for folder, package in json.loads(Path("package-lock.json").read_text())["packages"].items():
        if folder and not package.get("dev"):
            root = Path(folder)
            name = folder.split("node_modules/")[-1]
            local = json.loads((root / "package.json").read_text())
            require(
                (local["name"], local["version"]) == (name, package["version"]),
                f"Run npm ci before packaging: {name}",
            )
            yield name, package["version"], package.get("license"), root, None


def notices(build, target):
    """Collect dependency notices and source obligations.

    :param build: Build directory.
    :param target: Target triple.
    :returns: Packaged files and review inventory.
    """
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
                sources.append(f"{name}\t{version}\t{filename}\t{checksum}\t{url}")
                references.append(filename)
                review.append(f"{filename}={checksum}")
            else:
                require(
                    key == "dompurify@3.5.1" and license_id == "(MPL-2.0 OR Apache-2.0)",
                    f"Review source obligations for {key}",
                )
                references.append("Apache-2.0 option")
        records.append("\t".join((name, version, license_id, " | ".join(references))))
        inventory.append("\t".join((name, version, license_id, " ".join(review))))
    head = (
        "Frameboard · Third-party notices / Drittanbieter\n"
        "Includes build dependencies / Einschließlich Build-Abhängigkeiten\n"
        "Numbers refer to the full texts below. Die Nummern verweisen auf die Texte unten.\n"
        "Package\tVersion\tLicence\tFiles and text numbers / Dateien und Textnummern\n"
    )
    parts = [(head + "\n".join(records) + "\n").encode()]
    for body, index in bodies.items():
        parts += [f"\n--- {index} ---\n".encode(), body, b"\n"]
    files["Drittanbieter.txt"] = b"".join(parts)
    files["MPL/SOURCES.tsv"] = ("\n".join(sources) + "\n").encode()
    files["MPL/LICENSE.txt"] = vendor["MPL-2.0.txt"]
    files["supplements.json"] = (ROOT / "supplements.json").read_bytes()
    return files, inventory


def collect(build, platform, candidate=None):
    """Compare package notices with the approved inventory.

    :param build: Build directory.
    :param platform: Release platform.
    :param candidate: Optional review output directory.
    :returns: Verified license bundle.
    """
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
        require(
            review.read_bytes() == snapshot,
            f"Unreviewed {platform} inputs. Generate a candidate and inspect the diff.",
        )
    files["Inventory.tsv"] = snapshot
    return files


def verify_package(archive, expected):
    """Check the archive for missing, duplicated or changed entries.

    :param archive: Package archive.
    :param expected: Expected license files.
    :returns: None.
    """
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
