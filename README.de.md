# Frameboard

[English](README.md) · **Deutsch** · [Handbuch (PDF)](docs/Frameboard-Handbuch.pdf) · [Beispiele (ZIP)](docs/Beispiele.zip) · [Versionsgeschichte](changes.md#deutsch)

Mit Frameboard planst du Filme, Animationen und Musikvideos Szene für Szene. Du skizzierst Einstellungen, kombinierst sie mit Einzelbildern aus deinem Videomaterial und spielst die Abfolge passend zur Musik ab. Steht das Timing, kannst du das Storyboard zur Besprechung weitergeben oder die Clips mit einer Schnittliste in dein Schnittprogramm übernehmen. Frameboard läuft offline unter Windows und Linux.

## Was du mit Frameboard machen kannst

| Aufgabe | Funktionen |
| --- | --- |
| Szenen planen | Ordne die Szenen an, beschreibe Handlung und Kameraführung und lege Dauer und Übergänge fest. |
| Bilder gestalten | Zeichne auf einem Bild, stelle Motive frei und kombiniere mehrere Ebenen. Lass eine Figur über mehrere Szenen hinweg im Bild bleiben. |
| Videobilder auswählen | Durchsuche einen Videoordner, springe zu einem Kapitel und gehe Bild für Bild bis zur gewünschten Einstellung. |
| Auf Musik schneiden | Höre die Tonspur an und orientiere dich an der Wellenform. Übernimm erkannte Taktschläge oder setze eigene Schnittmarken. |
| Die Wirkung prüfen | Spiele die Abfolge mit Ton, Kamerafahrten, Übergängen und zeitlich versetzten Ebenen ab. Ändere eine Einstellung und prüfe den Schnitt erneut. |
| Ergebnisse weitergeben | Exportiere die Vorschau als MP4, ein PDF, PNG-Bilder oder ProRes-Clips mit zusätzlichem Material vor und nach dem Schnitt und einer Schnittliste als CSV. |

<a id="wo-bekomme-ich-frameboard-und-was-brauche-ich-dafür"></a>

## Installation und Systemvoraussetzungen

Lade unter [Releases](https://github.com/Elfwyn/Frameboard/releases/latest) die ZIP-Datei für dein System herunter und entpacke **den gesamten Ordner**. Beide Pakete enthalten FFmpeg, FFprobe, Schriften, Symbole, Beispielprojekte und beide PDF-Handbücher. Für die fertige App brauchst du weder Node.js noch Rust.

| Download | Voraussetzungen | Start |
| --- | --- | --- |
| [Windows x64](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Windows-x64.zip) | Windows 10 oder 11 und [Microsoft WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) | Öffne `Frameboard.exe`. Lass `WebView2Loader.dll` im selben Ordner. Das Programm ist unsigniert. |
| [Linux x64](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Linux-x64.zip) | x86-64, Kernel ab 6.1, glibc ab 2.35, GTK 3, WebKitGTK 4.1 und ALSA | Öffne im entpackten Ordner `Frameboard` ein Terminal und führe `sh Start.sh` aus. |

Lass den Ordner `tools` neben dem Programm liegen. Die [Starthilfe](docs/Start.md) enthält Installationsbefehle für Linux, Hinweise zu Startproblemen und die Speicherorte der Projekte.

## Dein erstes Storyboard

1. Spiele das Beispiel ab, das beim ersten Start erscheint. Achte bei den vier Einstellungen auf den Wechsel von der Totalen zur Nahaufnahme.
2. Öffne ein Szenenbild, zeichne etwas ein und übernimm die Änderung. Passe die Szenendauer an und spiele den Schnitt noch einmal ab.
3. Probiere die [drei Übungen im Handbuch](docs/Frameboard-Handbuch.pdf#page=39) mit Bildern und Musik aus dem Ordner `Beispiele` aus. **F1** öffnet die Hilfe zum aktuellen Werkzeug.

Frameboard speichert das aktive Projekt automatisch auf deinem Rechner. **Exportiere dein Projekt, bevor du ein anderes öffnest.** Die Datei `.frameboard.json` enthält Bilder und Musik. Kopiere die Originalvideos separat, wenn du den Rechner wechselst.

Unter **Projekt → Vorschau als MP4** speicherst du das ganze Storyboard mit Vorlauf, Musik, Kamerafahrten, Ebenen und Übergängen in 1280 × 720 bei 30 Bildern pro Sekunde. Die MP4 zeigt die Standbilder und Zeichnungen der normalen Vorschau. Die optionale Wiedergabe der Originalvideos bleibt ausgeschaltet.

## Weitere Arbeitsweisen

<a id="wie-zeichne-ich-mit-einem-tablet-im-lan"></a>

- **Am Tablet zeichnen.** Öffne im Bildeditor **LAN**, starte die Freigabe und scanne den QR-Code. Beide Geräte teilen sich Entwurf und Verlauf. Nutze ein vertrauenswürdiges privates Netz und halte den Link geheim. Die Übertragung ist unverschlüsselt. [Einrichtung und Fehlersuche](docs/Frameboard-Handbuch.pdf#page=44)
- **Ein KI-Programm anbinden.** Schalte unter **Einstellungen** den **KI-Modus** ein. Der Zugriff auf das offene Storyboard startet bei jeder Freigabe mit **Nur lesen**. Änderungen erlaubst du separat mit **Bearbeiten**. Cloud-Clients können Projektinhalte übertragen. Frameboard funktioniert ohne KI-Konto. [Lokale API](API.de.md) · [Skill](skills/frameboard/SKILL.md) · [Befehlskatalog](API-catalog.json)

<a id="wie-baue-ich-frameboard-aus-dem-quellcode"></a>

## Aus dem Quellcode bauen

Du brauchst Node.js ab 22.12 mit npm und eine aktuelle stabile Rust-Toolchain mit Cargo. Unter Linux benötigst du außerdem einen C-Compiler, `pkg-config` und die Entwicklungspakete für GTK 3, WebKitGTK 4.1 und ALSA. Für einen MSVC-Build unter Windows installierst du die Visual Studio C++ Build Tools und das Windows SDK.

```sh
npm ci
npm run tauri build -- --no-bundle
```

Das ausführbare Programm liegt standardmäßig in `src-tauri/target/release/`. Lege `ffmpeg` und `ffprobe` im Unterordner `tools/` neben dem Programm ab oder ergänze `PATH`. Der MP4-Export verwendet `libx264` oder `mpeg4` und für Musik `aac`. Der Clip-Export verwendet den Encoder `prores_ks`.

<a id="wie-starte-und-teste-ich-die-app-während-der-entwicklung"></a>

Mit `npm run desktop` startest du die Entwicklungsumgebung. Weitere Informationen findest du in der [Quellcode-Übersicht](docs/Development.md), den [Tests](tests/README.md) und der [Bauanleitung für die Veröffentlichung](tools/release/BUILD.md).

## Dokumentation und Weitergabe

[Alle Anleitungen](docs/README.md) · [Datenformat](docs/Datenformat.md) · [Änderungen pro Version](changes.md#deutsch) · [Drittanbieterhinweise](docs/Third-party.de.md)

Gib zusammen mit Frameboard den vollständigen Ordner `Lizenzen` einschließlich der MPL-Quellen weiter.

> **Hinweis zur Entwicklung**
> Diese Anwendung wurde vollständig mit künstlicher Intelligenz (KI) erstellt.
