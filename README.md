# Frameboard

Mit Frameboard erstellst du ein Storyboard für deinen Film. Du kannst Szenen skizzieren, Bilder aus Videos übernehmen und die Bildwechsel auf Musik abstimmen. In der Vorschau siehst du, wie die Szenen zusammenwirken. Für den Schnitt kannst du die passenden Videoausschnitte und eine Schnittliste exportieren.

## Wo bekomme ich Frameboard und was brauche ich dafür?

Unter [Releases](https://github.com/Elfwyn/Frameboard/releases/latest) findest du die fertigen Pakete für Windows und Linux. Lade die ZIP-Datei für dein Betriebssystem herunter und entpacke sie vollständig. Die Datei `README.txt` im Paket erklärt, wie du die App startest und welche Bibliotheken du gegebenenfalls installieren musst.

- Für **Windows** brauchst du einen 64-Bit-PC mit Windows 10 oder 11 sowie die WebView2-Laufzeit von Microsoft. Die Windows-Ausgabe ist nicht digital signiert.
- Für **Linux** brauchst du einen x86-64-Rechner mit Kernel 6.1 oder neuer, glibc ab 2.35, GTK 3, WebKitGTK 4.1 und ALSA.

Beide Pakete enthalten FFmpeg, FFprobe, alle Schriften und Symbole sowie das [deutsche Handbuch](docs/Frameboard-Handbuch.pdf). Du kannst Frameboard und das Handbuch offline verwenden. Die drei Tutorials in Kapitel 8 beginnen auf Seite 39. Die [Beispielprojekte und Übungsdateien](docs/Beispiele.zip) liegen beiden Paketen bei und sind auch separat verfügbar.

## Wie baue ich Frameboard aus dem Quellcode?

Das Backend ist in Rust geschrieben. Die Desktop-App verwendet Tauri 2. Die Oberfläche basiert auf Vue 3, TypeScript und Quasar.

Installiere Node.js ab Version 22.12 mit npm und eine aktuelle stabile Rust-Toolchain mit Cargo. Unter Linux brauchst du zusätzlich einen C-Compiler, `pkg-config` und die Entwicklungsdateien für GTK 3, WebKitGTK 4.1 und ALSA. Unter Windows brauchst du für den üblichen MSVC-Build die C++-Buildtools von Visual Studio und das Windows SDK.

Öffne ein Terminal im Projektordner und führe die folgenden Befehle aus. Der erste Befehl installiert die JavaScript-Abhängigkeiten in den festgelegten Versionen. Der zweite Befehl baut die Oberfläche und die ausführbare Datei ohne Installationspaket.

```sh
npm ci
npm run tauri build -- --no-bundle
```

Wenn du keinen eigenen Zielordner für Cargo eingestellt hast, findest du das Programm unter Linux in `src-tauri/target/release/frameboard` und unter Windows in `src-tauri/target/release/frameboard.exe`.

Für den Videoimport und den Export von Clips braucht Frameboard die Programme `ffmpeg` und `ffprobe`. Lege sie im Unterordner `tools/` neben der ausführbaren Datei ab oder füge ihren Ordner zum Suchpfad `PATH` hinzu. Für den Export muss FFmpeg den Encoder `prores_ks` enthalten.

Die [Bauanleitung für die Veröffentlichung](tools/release/BUILD.md) beschreibt, wie du das Handbuch erzeugst und die ZIP-Pakete mit den Medienwerkzeugen zusammenstellst.

## Wie starte und teste ich die App während der Entwicklung?

Mit `npm run desktop` startest du die Desktop-App im Entwicklungsmodus. Mit `npm run dev` kannst du die Oberfläche über den lokalen Vite-Server im Browser testen. Der Browsermodus und das Linux-Startskript [Frameboard.sh](Frameboard.sh) verwenden standardmäßig den Ordner `storyboard/` im Projekt. Die direkt gestartete Desktop-App speichert das Storyboard im persönlichen Datenordner. Mit `FRAMEBOARD_DIR` kannst du einen anderen Arbeitsordner festlegen.

Mit den folgenden Befehlen prüfst du die Oberfläche, die integrierte Hilfe und das Backend. Die Browsertests verwenden Chromium. Falls du bereits eine passende Version installiert hast, kannst du ihren Pfad über `CHROMIUM` angeben und die Installation überspringen.

```sh
npm run build
npx playwright install chromium
npm test
node tests/handbook.mjs
cargo test --manifest-path src-tauri/Cargo.toml --release
```

Die Medientests benötigen eine FFmpeg-Installation mit Testquellen und dem Encoder libx264. Weitere Testbefehle findest du in [package.json](package.json). Die [Beschreibung des Datenformats](docs/Datenformat.md) erklärt, wie Frameboard Szenen und Medien speichert.
