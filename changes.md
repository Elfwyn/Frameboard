# Frameboard changes

[English](#english) · [Deutsch](#deutsch) · [Overview](README.md) · [Übersicht](README.de.md)

## English

### 0.1.8

- **MP4 export** – Choose **Preview as MP4** in the Frameboard menu or on the Project tab. Save the whole sequence with stills, drawings, layers, camera moves, transitions and music at 1280 × 720 and 30 frames per second. You can cancel the export without replacing an existing movie.
- **Downloads and help** – Both desktop packages include the updated FFmpeg tools. The [user guide](docs/Frameboard-User-Guide.pdf#page=35), German in-app help and two-scene exercise explain the new export. The **Source videos** switch applies only to playback in the app.

### 0.1.7

- **Audio fix** – M4A playback and the waveform now stop at the recorded track duration. Padding in the last AAC packet could previously make the soundtrack appear slightly longer.
- **Fix** – Closing a local API session now explicitly releases the discovery lock. You can turn AI mode off and back on while a media tool is starting without leaving the session locked.
- **Help** – The in-app handbook now displays the application version directly from the project metadata.
- **Development** – Split the frontend, Rust backend, tests and release tools into documented modules. Split the JavaScript bundles and load the QR code generator on demand.
- **Tests** – Added `npm run test:unit` for isolated checks of the example projects, manual, package contents and API test setup. The [test guide](tests/README.md) and [tool guide](tools/README.md) list the new entry points.

### 0.1.6

- **Features** – AI mode starts with read-only access. Clients can discover 36 operations, inspect references and, with edit permission, import images and frames from a video shared for the session.
- **Features** – The API supports composition, beat detection, scene timing and exports. The [offline catalog](API-catalog.json) describes parameters and responses.

### 0.1.5

- **Features** – Added a local desktop API and a portable skill for reading and editing the open storyboard. Draft protection and revision checks help prevent competing changes.
- **Documentation** – Linked the matching English and German API guides from the skill.

### 0.1.4

- **Features** – Added a persistent LAN port setting with a default of 37357. If the port is occupied, Frameboard reports the problem and leaves sharing off.
- **Packaging correction** – A separate [licence supplement](docs/Third-party.en.md#earlier-version-014) supplies missing notices and MPL sources for the original 0.1.4 archives.

### 0.1.3

- **Features** – Added tablet editing over a private LAN with a shared draft, undo history and QR invitation. The sharing panel collapses after the browser confirms receipt of the draft.

### 0.1.2

- **Documentation** – Added a guided introduction and three practical handbook tutorials using the example images and soundtrack.

### 0.1.1

- **Documentation** – Revised the German manual and clarified installation, saving, backup and moving projects between computers.

### 0.1.0

- **Features** – Introduced storyboard planning, rhythm editing, image layers, cutout positioning and rotation, a contextual ribbon and an illustrated handbook.

## Deutsch

### Version 0.1.8

- **MP4-Export** – Mit **Vorschau als MP4** im Menü **Frameboard** oder im Reiter **Projekt** speicherst du den ganzen Ablauf mit Standbildern, Zeichnungen, Ebenen, Kamerafahrten, Übergängen und Musik in 1280 × 720 bei 30 Bildern pro Sekunde. Bei Abbruch bleibt eine vorhandene Datei erhalten.
- **Downloads und Hilfe** – Beide Desktop-Pakete enthalten die aktualisierten FFmpeg-Werkzeuge. Das [Handbuch](docs/Frameboard-Handbuch.pdf#page=35), die F1-Hilfe und die Übung mit zwei Szenen erklären den Export. **Originalvideos** wirkt nur bei der Wiedergabe in der App.

### Version 0.1.7

- **Audiofehler behoben** – Bei M4A-Dateien enden Wiedergabe und Wellenform jetzt an der angegebenen Länge der Tonspur. Fülldaten im letzten AAC-Paket konnten die Spur bisher geringfügig verlängern.
- **Fehlerbehebung** – Beim Beenden der lokalen API gibt Frameboard die Dateisperre für die Verbindungsdaten ausdrücklich frei. Der KI-Modus lässt sich dadurch auch dann sofort wieder einschalten, wenn gerade ein Medienwerkzeug startet.
- **Hilfe** – Das integrierte Handbuch übernimmt die Versionsnummer direkt aus den Projektdaten.
- **Entwicklung** – Oberfläche, Rust-Backend, Tests und Werkzeuge sind in dokumentierte Module gegliedert. Die JavaScript-Pakete sind aufgeteilt. Die QR-Code-Bibliothek lädt erst bei Bedarf.
- **Tests** – `npm run test:unit` prüft Beispiele, Handbuch, Paketinhalt und die Vorbereitung der API-Tests isoliert. Die neuen Aufrufe stehen in den Übersichten zu [Tests](tests/README.md) und [Werkzeugen](tools/README.md).

### Version 0.1.6

- **Funktionen** – Der KI-Modus startet mit Leserechten. Programme können 36 Befehle abfragen, Vorlagen ansehen und mit Bearbeitungsrechten Bilder sowie Einzelbilder aus einem für die Sitzung freigegebenen Video importieren.
- **Funktionen** – Die API unterstützt Bildmontage, Takterkennung, Szenendauer und Exporte. Der [Offline-Katalog](API-catalog.json) beschreibt Parameter und Antworten.

### Version 0.1.5

- **Funktionen** – Eine lokale API und ein portabler Skill ermöglichen den Zugriff auf das offene Storyboard. Entwurfsschutz und Versionsprüfungen helfen, konkurrierende Änderungen zu vermeiden.
- **Dokumentation** – Der Skill verweist auf die passenden deutschen und englischen API-Anleitungen.

### Version 0.1.4

- **Funktionen** – Der LAN-Port lässt sich pro Gerät speichern. Der Standardwert ist 37357. Wenn der Port belegt ist, meldet Frameboard den Fehler und lässt die Freigabe ausgeschaltet.
- **Paketkorrektur** – Eine [separate Beilage](docs/Third-party.de.md) ergänzt fehlende Lizenzhinweise und MPL-Quellen für die ursprünglichen ZIP-Dateien von 0.1.4.

### Version 0.1.3

- **Funktionen** – Der Bildeditor lässt sich per QR-Code im privaten LAN auf einem Tablet öffnen. Beide Geräte teilen sich Entwurf und Verlauf. Sobald der Browser den Empfang des Entwurfs bestätigt, klappt die LAN-Lasche ein.

### Version 0.1.2

- **Dokumentation** – Ein geführter Einstieg und drei Übungen mit den Beispielbildern und der Tonspur ergänzen das Handbuch.

### Version 0.1.1

- **Dokumentation** – Das deutsche Handbuch erklärt Installation, Speichern, Sichern und den Wechsel auf einen anderen Rechner verständlicher.

### Version 0.1.0

- **Funktionen** – Die erste Version umfasst Szenenplanung, Rhythmusbearbeitung, Bildebenen, das Platzieren und Drehen freigestellter Motive, ein kontextabhängiges Menüband und ein illustriertes Handbuch.
