"""Check reviewed license originals and collect source archives."""

import hashlib
import json
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TARGETS = {"Linux": "x86_64-unknown-linux-gnu", "Windows": "x86_64-pc-windows-gnullvm"}
PREFIXES = (
    "COPYRIGHT",
    "COPYING",
    "LICENCE",
    "LICENSE",
    "NOTICE",
    "UNLICENSE",
    "THIRDPARTYNOTICE",
    "FEEL-FREE",
)
SUPPLEMENTS = json.loads((ROOT / "supplements.json").read_text())
NPM_EXTRA = {"pako@2.2.0": ["lib/zlib/README"]}


def digest(data):
    """Compute the inventory checksum.

    :param data: File bytes.
    :returns: Hexadecimal SHA-256 digest.
    """
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    """Enforce a packaging invariant.

    :param condition: Required condition.
    :param message: Failure message.
    :returns: None.
    """
    if not condition:
        raise ValueError(message)


def text_file(path):
    """Load a checked notice file.

    :param path: Source file.
    :returns: Notice bytes.
    """
    data = path.read_bytes()
    require(data.decode("utf-8-sig").strip(), f"Empty notice: {path.name}")
    return data


def supplements():
    """Enumerate reviewed additional notices.

    :returns: Pairs of file names and verified bytes.
    """
    files = SUPPLEMENTS["files"]
    used = {name for items in SUPPLEMENTS["packages"].values() for name in items}
    require(used == set(files), "Incomplete supplement map")
    for name, meta in files.items():
        data = text_file(ROOT / "originals" / name)
        require(digest(data) == meta["sha256"] and meta["sources"], f"Check source: {name}")
        yield name, data


def mpl_source(root, checksum):
    """Verify the source archive for an MPL dependency.

    :param root: Package root.
    :param checksum: Expected Cargo checksum.
    :returns: Archive bytes.
    """
    cache = root.parents[2] / "cache" / root.parent.name
    path = cache / (root.name + ".crate")
    require(path.is_file(), f"Missing registry source archive: {path.name}")
    data = path.read_bytes()
    require(digest(data) == checksum, f"Source differs from Cargo.lock: {path.name}")
    actual = {
        f.relative_to(root).as_posix()
        for f in root.rglob("*")
        if f.is_file() and f.relative_to(root).as_posix() != ".cargo-ok"
    }
    with tarfile.open(path, "r:gz") as archive:
        for member in archive:
            if member.isdir():
                continue
            relative = Path(member.name).relative_to(root.name).as_posix()
            require(member.isfile() and relative in actual, f"Check MPL file: {member.name}")
            require(
                (root / relative).read_bytes() == archive.extractfile(member).read(),
                f"Modified MPL file needs its own source distribution: {member.name}",
            )
            actual.remove(relative)
    require(not actual, f"Unreviewed files in {root.name}")
    return data
