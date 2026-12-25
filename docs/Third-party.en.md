# Third-party notices and source code for Frameboard 0.1.6

**English** · [Deutsch](Third-party.de.md) · [Documentation](README.md)

Both 0.1.6 packages include the notices in `Frameboard/Lizenzen/`. Distribute the complete folder with the app. It includes `Drittanbieter.txt`, the MPL source archives and checksums in `MPL/` and FFmpeg and zlib sources in `FFmpeg/`. No additional download is required for 0.1.6.

## Earlier version 0.1.4

**[Licence supplement for Windows and Linux (ZIP)](https://github.com/Elfwyn/Frameboard/releases/download/v0.1.4/Frameboard-0.1.4-Licenses.zip)** · [SHA-256](https://github.com/Elfwyn/Frameboard/releases/download/v0.1.4/Frameboard-0.1.4-Licenses.zip.sha256) · [Applications 0.1.4](https://github.com/Elfwyn/Frameboard/releases/tag/v0.1.4)

Keep the supplement with the complete original application ZIP. Include both files when passing on a copy. Extract the supplement separately. You can leave the application in place. The top-level `README.txt` gives the checksums of the two matching application packages. Open **Windows** or **Linux**, then `Drittanbieter.txt`. Its first table maps each component to the numbered original texts below it. This supersedes the incomplete list in the original ZIPs.

## Where is the source?

- **MPL 2.0** · The supplement’s `MPL/` folder contains the full, unmodified source archives, the [licence](../tools/release/licenses/originals/MPL-2.0.txt) and `SOURCES.tsv` with names, versions, direct download addresses and SHA-256 digests. Each `.crate` file is a gzip-compressed tar archive. Open it with an archive manager or run `tar -xzf FILENAME.crate`. The sources are distributed under the Mozilla Public License 2.0. No further download is necessary.
- **FFmpeg 8.1.4 and zlib 1.3.1** · The original application ZIP includes both source archives, the licence texts and `build-media.sh` under `Frameboard/Lizenzen/FFmpeg/`. Frameboard launches FFmpeg and FFprobe as separate programs. The bundled tools use FFmpeg under LGPL 2.1 or later. Their build disables networking and has the GPL and nonfree options turned off. A separate FFmpeg installation with libx264 was used to make the sample film.
- **Other notices** · The supplement includes the Rust standard library notices, font and icon licences and, on Windows, notices for WebView2, LLVM and the MinGW runtime. See the [film sketches](Artwork.md) and [layer example](../tools/release/art/README.en.md) for the origins of the artwork.

## Which components use the MPL?

Both platform lists include 18 Rust packages under MPL 2.0. These are the 13 Symphonia family packages at 0.5.5, `selectors` 0.38.0, `cssparser` 0.37.0, `cssparser-macros` 0.7.1, `dtoa-short` 0.3.5 and `option-ext` 0.2.0. This includes build dependencies. For DOMPurify 3.5.1 the distribution uses the Apache 2.0 option. Both upstream texts are included.

The [Mozilla FAQ, questions 8 and 11](https://www.mozilla.org/en-US/MPL/2.0/FAQ/) explains the distinction between MPL files and independent code. Recipients of executable MPL code must be told how to obtain the corresponding sources. Include any changes to those files when distributing the sources. Other components retain their own terms. This supplement covers third-party components only. It sets no licence for Frameboard, its user guides or its examples.

## How were the notices checked?

The [Linux](../tools/release/licenses/Linux.tsv) and [Windows](../tools/release/licenses/Windows.tsv) inventories cover resolved Rust and npm packages, including build tools and optional dependencies. The [source map](../tools/release/licenses/supplements.json) matches additions to specific versions. The [original texts](../tools/release/licenses/originals/) include standard licence templates. Read each template with the component’s actual copyright notice.

The original lists each lacked 23 references. In 16 Linux and 15 Windows entries the full texts were already present elsewhere. The remaining entries gained additional copyright notices, licence texts or, for Tauri, extra SPDX information. The [build guide](../tools/release/BUILD.en.md) explains the checks. The supplement applies only to version 0.1.4.
