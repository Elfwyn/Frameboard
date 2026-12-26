"""Portable file names, access modes and local path checks for release ZIPs."""

from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipInfo


def add_file(archive, name, source, executable=False):
    """Write a release file with the requested permissions.

    :param archive: Open destination ZIP.
    :param name: Archive member name.
    :param source: Input file.
    :param executable: Whether to set executable permissions.
    :returns: None.
    """
    entry = ZipInfo("Frameboard/" + name)
    entry.create_system = 3
    entry.external_attr = (0o100755 if executable else 0o100644) << 16
    data = source if isinstance(source, bytes) else Path(source).read_bytes()
    if str(Path.home()).encode() in data or b"/volume1/Projekt-Freigabe" in data:
        raise ValueError(f"Local path in {name}")
    archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=6)
