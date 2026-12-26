"""Collect platform, compiler, media tool and font notices."""

import os
import subprocess
from pathlib import Path
from zipfile import ZipFile

from .inputs import ROOT, TARGETS, digest, require, text_file


def runtime_files(build, platform):
    """Collect and verify tooling, runtime and font licenses.

    :param build: Build directory.
    :param platform: Release platform.
    :returns: Archive paths mapped to file contents.
    """
    files = {}
    if platform == "Windows":
        with ZipFile(build / "webview.nupkg") as webview:
            loader = build / "target" / TARGETS[platform] / "release/WebView2Loader.dll"
            require(
                loader.read_bytes() == webview.read("build/native/x64/WebView2Loader.dll"),
                "WebView2 loader and NuGet notice package differ",
            )
            for name in ("LICENSE.txt", "NOTICE.txt"):
                files["WebView2/" + name] = webview.read(name)
        files["LLVM-MinGW.txt"] = text_file(build / "mingw/LICENSE.TXT")
        runtime = build / "mingw/x86_64-w64-mingw32/share/mingw32"
        for name in (
            "COPYING.MinGW-w64-runtime.txt",
            "COPYING.winpthreads.txt",
            "COPYING.winstorecompat.txt",
        ):
            files["MinGW/" + name] = text_file(runtime / name)
    docdir = os.environ.get("RUST_DOCS")
    if not docdir:
        sysroot = subprocess.check_output(["rustc", "--print", "sysroot"], text=True).strip()
        docdir = Path(sysroot) / "share/doc/rust"
    docs = Path(docdir)
    for name in (
        "COPYRIGHT-library.html",
        "licenses/Apache-2.0.txt",
        "licenses/MIT.txt",
        "licenses/LLVM-exception.txt",
        "licenses/Unicode-3.0.txt",
        "licenses/BSD-2-Clause.txt",
    ):
        files["Rust/" + name] = text_file(docs / name)
    tools = build / platform.lower()
    config = (tools / "ffmpeg-8.1.4/config.h").read_text().splitlines()
    for flag in ("GPL", "NONFREE", "VERSION3", "LIBX264", "NETWORK"):
        require(f"#define CONFIG_{flag} 0" in config, f"Review FFmpeg CONFIG_{flag}")
    for name in ("COPYING.LGPLv2.1", "LICENSE.md"):
        files["FFmpeg/" + name] = text_file(tools / "ffmpeg-8.1.4" / name)
    files["FFmpeg/zlib.txt"] = text_file(tools / "zlib-1.3.1/LICENSE")
    files["FFmpeg/build-media.sh"] = text_file(ROOT.parent / "packaging" / "build-media.sh")
    for archive in ("ffmpeg-8.1.4.tar.xz", "zlib-1.3.1.tar.gz"):
        data = (build / archive).read_bytes()
        require(
            f"{digest(data)}  {archive}".encode() in files["FFmpeg/build-media.sh"],
            f"Wrong source archive: {archive}",
        )
        files["FFmpeg/" + archive] = data
    files["Klee-One.txt"] = text_file(Path("public/licenses/Klee-One.txt"))
    require(
        Path("public/licenses/Klee-One.txt").read_text().split()
        == Path("node_modules/@expo-google-fonts/klee-one/LICENSE_FONT").read_text().split(),
        "Klee One licence changed",
    )
    icons = Path("node_modules/@quasar/extras")
    files["Material-Icons.txt"] = text_file(icons / "material-icons/LICENSE")
    require(
        files["Material-Icons.txt"] == text_file(icons / "material-icons-outlined/LICENSE"),
        "Review Material Icons Outlined separately",
    )
    files["Fira-Sans.txt"] = text_file(Path("/usr/share/licenses/ttf-fira-sans/OFL.txt"))
    files["DejaVu.txt"] = text_file(Path("/usr/share/licenses/ttf-dejavu/LICENSE"))
    return files
