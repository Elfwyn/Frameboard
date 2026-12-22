# Desktop-Pakete und Handbuch

Die Skripte laufen vom Projektstamm aus auf einem x86-64-Linux-Baurechner. Alle Ausgaben unter `output/` und die Zwischenstände unter `tmp/pdfs/` bleiben außerhalb von Git. Die Projektdatei im Arbeitsverzeichnis ist keine Vorlage. Die vier Bilddateien des fest eingebauten Beispiels sind in `src-tauri/assets/example.json` referenziert.

## Laufzeiten und Werkzeuge

Node.js, die Pakete aus `npm ci`, einen Playwright-Browser, Rust mit beiden Zielen, Tauri-Linux-Bibliotheken, GCC, LLVM-MinGW, NASM, GNU make und ein vollständiges FFmpeg mit libx264 für die Herstellung des Probefilms bereitstellen. Für den Windows-Build müssen die Werkzeuge mit Präfix `x86_64-w64-mingw32-` auf dem Suchpfad liegen.

Im Arbeitsordner `$B` die unveränderten Quellarchive `ffmpeg-8.1.4.tar.xz` und `zlib-1.3.1.tar.gz` ablegen. Das Skript prüft beide SHA-256-Werte. Die Lizenz von LLVM-MinGW muss unter `$B/mingw/LICENSE.TXT` liegen. Für die Hinweise zum Loader das zum eingesetzten webview2-com-sys passende NuGet-Paket Microsoft.Web.WebView2 (hier 1.0.3800.47) als `$B/webview.nupkg` bereitstellen. Die Bibliotheken und Werkzeuge gegen die älteste unterstützte glibc bauen und die benötigten Symbolversionen mit `readelf -V` überprüfen.

```bash
export B="$HOME/.cache/frameboard-build"
export CARGO_TARGET_DIR="$B/target"
export RUSTFLAGS="--remap-path-prefix=$HOME=/build"
export CARGO_TARGET_X86_64_PC_WINDOWS_GNULLVM_LINKER=x86_64-w64-mingw32-clang
export CC_x86_64_pc_windows_gnullvm=x86_64-w64-mingw32-clang
export PATH="$B/mingw/bin:$PATH"
media="$PWD/tools/release/build-media.sh"
(cd "$B" && bash "$media" linux && bash "$media" windows)
```

## Beispiele, Handbuch und App

Das Handbuch ist nach Ansichten geordnet. Jedes Kapitel beginnt mit dem Aufbau und der Grundbedienung. Die folgenden Seiten beschreiben zuerst zentrale Funktionen, dann Detailoptionen. Jede Seite ist ohne vorangegangene Übung verständlich.

Wenn sich die Bedienung ändert, aktualisiere im selben Arbeitsschritt die Anleitung im passenden Kapitel, die betroffenen Abbildungen und das Stichwortregister. Prüfe in der App, ob F1 von der geänderten Funktion zur richtigen Seite führt.

Die App liest die lokale Fassung aus `src/handbook.json` und `public/handbook/`. Beide sind eingecheckt, damit ein normaler Build die Hilfe ohne Python einbindet. Bei Änderungen des Handbuchs erzeugt `manual.py` diese Dateien zusammen mit dem PDF vor dem App-Build. Die Zuordnung von F1 zu den Seitenschlüsseln erfolgt in `src/help.ts` und den jeweiligen Komponenten.

Das Manuskript steht in `manual_content.py`. Die Reihenfolge der Kapitel und Seiten bestimmt das Inhaltsverzeichnis, die Lesezeichen und die Seitenzahlen. Verwende für Verweise die stabilen Seitenschlüssel. Die Gestaltung in `manual.py` prüft die verfügbaren Textbreiten und Seitenhöhen. Nach einer Änderung der Gliederung die Seitenangaben beider READMEs abgleichen, alle Seiten als Bilder prüfen und die ZIPs mit dem aktuellen PDF neu packen.

Für das Handbuch werden Python mit ReportLab, Pillow und fontTools sowie Fira Sans (Regular, SemiBold, Bold) und DejaVu Sans Mono benötigt. Der Fontordner ist über `MANUAL_FONTS` einstellbar. Die Lizenzdateien der beiden Schriften erwartet das Paketskript unter `/usr/share/licenses/ttf-fira-sans/OFL.txt` und `/usr/share/licenses/ttf-dejavu/LICENSE`. Mit `CHROMIUM` kann ein lokaler Browser ausgewählt werden. Die Screenshots entstehen mit einem eigenen temporären Board.

```bash
node tools/release/ensemble.mjs
node tools/release/examples.mjs
PATH="$B/linux/tools:$PATH" node tools/release/screens.mjs
SHOTS=tmp/pdfs node tests/layers.mjs
SHOTS=tmp/pdfs node tests/overlap.mjs
SHOTS=tmp/pdfs node tests/ribbon.mjs
SHOTS=tmp/pdfs node tests/frame-layers.mjs
SHOTS=tmp/pdfs node tests/wand.mjs
node tests/footage.mjs  # benötigt ein System-FFmpeg mit Testquellen
python3 tools/release/manual.py
cp output/pdf/Frameboard-Handbuch.pdf docs/Frameboard-Handbuch.pdf
node tests/handbook.mjs
node tests/spans.mjs
node tests/rhythm.mjs
npm run build
for target in x86_64-unknown-linux-gnu x86_64-pc-windows-gnullvm; do
  cargo metadata --format-version 1 --manifest-path src-tauri/Cargo.toml --locked --filter-platform "$target" > "$B/$target.json"
done
cargo build --manifest-path src-tauri/Cargo.toml --locked --release --features tauri/custom-protocol
cargo build --manifest-path src-tauri/Cargo.toml --locked --release --features tauri/custom-protocol --target x86_64-pc-windows-gnullvm
python3 tools/release/package.py "$B"
cp output/pdf/Frameboard-Handbuch.pdf docs/
python3 tools/release/guide_examples.py
(cd output/release && sha256sum -c SHA256SUMS)
```

Beide Pakete in neue Verzeichnisse entpacken. Unter einem separaten Benutzerprofil Erststart, Speichern und Laden, das Beispiel mit zehn Ebenen, Videoimport und Schnittexport prüfen. Die Werkzeuge für Medien liegen als getrennte ausführbare Dateien neben der App in `tools/`. Die ZIPs enthalten die Quellen dieser Werkzeuge, Lizenzhinweise und die Bauanleitung. Die Windows-Ausgabe ist unsigniert.
