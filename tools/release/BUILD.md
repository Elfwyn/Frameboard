# Wie erstelle ich die Desktop-Pakete und das Handbuch?

[English](BUILD.en.md) · **Deutsch** · [Dokumentation](../../docs/README.md)

Führe die Befehle im Hauptordner des Projekts auf einem Linux-Rechner mit x86-64-Prozessor aus. Die Skripte schreiben die Ergebnisse nach `output/` und die Zwischendateien nach `tmp/pdfs/`. Beide Ordner bleiben lokal. Das mitgelieferte Beispiel verwendet die vier Bilder aus `src-tauri/assets/example.json`. Dein aktuelles Storyboard wird nicht als Vorlage verwendet.

## Welche Werkzeuge brauche ich?

Richte zuerst die [Entwicklungsumgebung](../../README.de.md) ein. Installiere mit `npm ci` die JavaScript-Pakete und mit `npx playwright install chromium` den Testbrowser. Du kannst auch über die Umgebungsvariable `CHROMIUM` den Pfad zu einem vorhandenen Chromium angeben.

Rust braucht die Ziele `x86_64-unknown-linux-gnu` und `x86_64-pc-windows-gnullvm`. Für die Medienwerkzeuge brauchst du außerdem GCC, LLVM-MinGW, NASM und GNU Make. Um den Probefilm zu erzeugen, brauchst du ein vollständiges FFmpeg mit dem Encoder libx264.

## Wie bereite ich die Medienwerkzeuge vor?

Lege das Arbeitsverzeichnis `$HOME/.cache/frameboard-build` an. Die Befehle unten verwenden dafür die Variable `B`. Lege die unveränderten Quellarchive `ffmpeg-8.1.4.tar.xz` und `zlib-1.3.1.tar.gz` dort ab. Das Skript prüft vor dem Entpacken die SHA-256-Prüfsummen.

Entpacke LLVM-MinGW in den Unterordner `mingw`. Die Lizenz muss unter `mingw/LICENSE.TXT` liegen. Speichere das NuGet-Paket Microsoft.Web.WebView2 als `webview.nupkg` im Arbeitsverzeichnis. Die Version muss zu `webview2-com-sys` passen. Für diese Ausgabe verwenden wir 1.0.3800.47.

Baue die Programme mit der ältesten glibc-Version, die du unterstützen möchtest. Prüfe anschließend mit `readelf -V`, welche Bibliotheksversionen die Programme tatsächlich benötigen.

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

## Wie halte ich das Handbuch und die Hilfe in der App aktuell?

Bearbeite die Texte in `tools/release/manual_content.py`. Formuliere jede Überschrift so, dass die Aufgabe auch im Inhaltsverzeichnis klar ist. Schreibe vollständige Sätze. Erkläre vor einem Schritt, der ein Projekt ersetzt, wie man es vorher sichert. Übernimm die Befehlsnamen aus der deutschen Oberfläche.

Wenn sich die Bedienung ändert, aktualisiere auch die Abbildungen und das Stichwortregister. Behalte die internen Seitenschlüssel bei. Die Datei `src/help.ts` und die Komponenten verwenden diese Schlüssel, damit F1 die passende Seite öffnet.

Das Skript `manual.py` erzeugt das PDF und die integrierte Hilfe aus demselben Manuskript. Es prüft, ob die Texte auf die Seiten passen. Die Dateien in `src/handbook.json` und `public/handbook/` gehören zum Quellcode. Deshalb kannst du die App mit der vorhandenen Hilfe auch ohne Python bauen.

Für die Neuerstellung brauchst du Python mit ReportLab, Pillow und fontTools. Installiere Fira Sans in den Schnitten Regular, SemiBold und Bold sowie DejaVu Sans Mono. Über `MANUAL_FONTS` kannst du den Ordner mit den Schriftdateien festlegen. Das Paketskript erwartet die Lizenzen in `/usr/share/licenses/ttf-fira-sans/OFL.txt` und `/usr/share/licenses/ttf-dejavu/LICENSE`.

## Wie erzeuge ich das englische Handbuch?

Bearbeite `tools/release/manual_en.txt`. Mit `python3 tools/release/manual_english.py` erhältst du die deutsche Vorlage. Übernimm die Seitenschlüssel in eckigen Klammern und die Reihenfolge der Zeilen und Felder. Ein senkrechter Strich trennt die Felder. Das Skript prüft die Struktur, übernimmt die Sprungziele und sortiert das englische Register alphabetisch. Verwende die Befehle aus `src/locales/en.json` und die unveränderten Dateinamen der Beispiele.

Führe diesen Block in einer eigenen sauberen Kopie der Quellen mit eigenem `npm ci` aus. Die Aufnahmen beider Sprachen nutzen dieselben Dateinamen. Das LAN-Beispiel simuliert den Datenaustausch lokal ohne gültige Einladung. Der englische PDF-Lauf lässt die integrierte deutsche Hilfe unverändert.

```bash
(
  set -e
  export MANUAL_LANG=en SHOTS=tmp/pdfs
  node tools/release/ensemble.mjs
  node tools/release/examples.mjs
  PATH="$B/linux/tools:$PATH" node tools/release/screens.mjs
  node tools/release/lan-screens.mjs
  for test in layers overlap ribbon frame-layers wand tutorials; do
    node "tests/$test.mjs"
  done
  python3 tools/release/manual.py --en
  cp output/pdf/Frameboard-User-Guide.pdf docs/
)
```

## Wie prüfe ich die Drittanbietertexte?

Verwende Python ab 3.11 und den unveränderten Cargo-Registry-Cache mit den .crate-Archiven. Der Generator sucht die Dokumentation der Rust-Standardbibliothek in `$(rustc --print sysroot)/share/doc/rust`. Falls nötig, setze `RUST_DOCS` auf das entsprechende Verzeichnis derselben Toolchain. Für 0.1.4 wurden die offiziellen Dokumentationsdateien der Rust-Toolchain 1.100.1 verwendet.

Nach einem Update erzeugst du nach beiden Befehlen für `cargo metadata` mit `python3 tools/release/third_party.py "$B" --candidate tmp/notice-review` zwei Prüflisten. Vergleiche beide TSV-Dateien mit `tools/release/licenses/`. Prüfe neue Versionen, Wahlmöglichkeiten, Urheberangaben, ergänzende Hinweise, Schrift- und Laufzeitlizenzen sowie Quellpflichten. Fehlende Originaltexte kommen mit Herkunft, Versionsbezug und SHA-256 in `originals/` und `supplements.json`. Erst nach der Prüfung übernimmst du die TSV-Dateien. Ein normaler Paketbau aktualisiert sie nie. Abweichende MPL-Quellen erfordern eine angepasste Beilage mit dem tatsächlich verwendeten Quelltext.

Für die [Beilage 0.1.4](../../docs/Third-party.de.md) benötigst du beide unveränderten Original-ZIPs im Ordner `tmp/originals`. Erzeuge die Beilage mit dem geprüften Stand der Lizenzergänzung und `python3 tools/release/supplement_014.py "$B" tmp/originals output/supplement`. Der Befehl erzeugt ausschließlich die Beilage und deren Prüfsumme.

## Wie baue ich die Pakete für beide Systeme?

Wechsle zurück in das ursprüngliche Arbeitsverzeichnis.

Führe die folgenden Befehle in derselben Shell aus. Die Skripte erzeugen zuerst die Beispiele und die Bildschirmaufnahmen. Erstelle dann das Handbuch, bevor du die App baust. So enthalten beide Pakete dieselben Texte wie das PDF.

Der Paketbau übernimmt die englische PDF aus `docs/`. Kopiere die neu erzeugte englische Ausgabe deshalb vor dem Paketbau aus der separaten Arbeitskopie zurück. Der LAN-Test prüft auch die lokale API und führt die ersten beiden Python-Blöcke aus `skills/frameboard/SKILL.md` in einem temporären Benutzerprofil aus. Dafür wird Python 3.9 oder neuer benötigt.

Der Offline-Katalog wird aus den authentifizierten Antworten der isolierten Test-App erzeugt. Nutze bei einer neuen Version oder Vertragsänderung zuerst `python3 tests/apiMedia.py --write-catalog` aus dem geprüften Quellstand. Prüfe und versioniere `API-catalog.json`. Der reguläre Test vergleicht alle 36 Befehle mit der Datei und führt alle fünf Skill-Beispiele aus. Er braucht keine laufende Nutzer-App.

```bash
unset MANUAL_LANG
node tools/release/ensemble.mjs
node tools/release/examples.mjs
PATH="$B/linux/tools:$PATH" node tools/release/screens.mjs
node tools/release/lan-screens.mjs  # Beispiel und simulierte Verbindung ohne gültige Einladung
SHOTS=tmp/pdfs node tests/layers.mjs
SHOTS=tmp/pdfs node tests/overlap.mjs
SHOTS=tmp/pdfs node tests/ribbon.mjs
SHOTS=tmp/pdfs node tests/frame-layers.mjs
SHOTS=tmp/pdfs node tests/wand.mjs
SHOTS=tmp/pdfs node tests/tutorials.mjs
node tests/footage.mjs  # benötigt ein System-FFmpeg mit Testquellen
python3 tools/release/manual.py
cp output/pdf/Frameboard-Handbuch.pdf docs/Frameboard-Handbuch.pdf
node tests/handbook.mjs
node tests/spans.mjs
node tests/rhythm.mjs
npm run build
# Linux mit Display und privater IPv4. Nutzt ein temporäres Projekt.
env -u CARGO_TARGET_DIR npm run test:lan
# API, Skill und JSON-Schemas in einer isolierten Linux-Instanz ohne Eingabesimulation.
# Benötigt Xvfb und Python mit jsonschema ab 4.18. Prüft den aktuellen Commit.
python3 tests/apiMedia.py
for target in x86_64-unknown-linux-gnu x86_64-pc-windows-gnullvm; do
  cargo metadata --format-version 1 --manifest-path src-tauri/Cargo.toml --locked --filter-platform "$target" > "$B/$target.json"
done
cargo build --manifest-path src-tauri/Cargo.toml --locked --release --features tauri/custom-protocol
cargo build --manifest-path src-tauri/Cargo.toml --locked --release --features tauri/custom-protocol --target x86_64-pc-windows-gnullvm
python3 tools/release/package.py "$B"
python3 tools/release/test_licenses.py "$B"
python3 tools/release/guide_examples.py
(cd output/release && sha256sum -c SHA256SUMS)
```

## Wie prüfe ich die fertige Ausgabe?

Vergleiche die Seitenzahlen in den Begleittexten mit dem Handbuch. Prüfe jede PDF-Seite in der Druckansicht und teste, ob F1 in der App zum passenden Thema führt.

Entpacke jedes ZIP in einen neuen Ordner auf dem jeweiligen Betriebssystem. Verwende ein eigenes Testprofil. Prüfe den ersten Start, das Speichern und Laden, das Beispiel mit zehn Ebenen, den Videoimport und den Export der Clips. Die Werkzeuge FFmpeg und FFprobe liegen in `tools/`. Die Pakete enthalten auch die Quelltexte dieser Werkzeuge, die Lizenzhinweise und die Bauanleitung. Die Windows-Ausgabe ist nicht digital signiert.
