# Frameboard 0.1.6

[English](README.md) · **Deutsch** · [Dokumentation](docs/README.md)

**[Windows x64 herunterladen (ZIP)](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Windows-x64.zip)** · **[Linux x64 herunterladen (ZIP)](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Linux-x64.zip)** · [Aktuelles Release](https://github.com/Elfwyn/Frameboard/releases/latest)

Unter **Assets** findest du die fertigen Programme. Die Einträge **Source code** enthalten den Quelltext. Entpacke die passende ZIP-Datei vollständig. Starte unter Windows `Frameboard.exe`, unter Linux im entpackten Ordner `sh Start.sh`. [Starthilfe für beide Systeme](docs/Start.md)

[Handbuch auf Deutsch (PDF)](docs/Frameboard-Handbuch.pdf) · [English user guide (PDF)](docs/Frameboard-User-Guide.pdf) · [Beispiele (ZIP)](docs/Beispiele.zip)

**[36 KI-Befehle nach Aufgabe](API.de.md#operations)** · [API Deutsch](API.de.md) · [API English](API.md) · [Skill](skills/frameboard/SKILL.md) · [Alle Parameter als JSON](API-catalog.json)

**Zur Weitergabe** · Gib unter 0.1.6 den gesamten Ordner `Lizenzen` mit den enthaltenen MPL-Quellen weiter. Nur für die ältere Ausgabe benötigst du die [Lizenzbeilage 0.1.4 mit MPL-Quellen (ZIP)](https://github.com/Elfwyn/Frameboard/releases/download/v0.1.4/Frameboard-0.1.4-Licenses.zip). [Drittanbieterhinweise](docs/Third-party.de.md)

> **Hinweis zur Entwicklung**
>
> Diese Anwendung wurde vollständig mit künstlicher Intelligenz (KI) erstellt.

Mit Frameboard erstellst du ein Storyboard für deinen Film. Du kannst Szenen skizzieren, Bilder aus Videos übernehmen und die Bildwechsel auf Musik abstimmen. In der Vorschau siehst du, wie die Szenen zusammenwirken. Für den Schnitt kannst du die passenden Videoausschnitte und eine Schnittliste exportieren.

## Wo bekomme ich Frameboard und was brauche ich dafür?

Unter [Releases](https://github.com/Elfwyn/Frameboard/releases/latest) findest du die fertigen Pakete für Windows und Linux. Lade die ZIP-Datei für dein Betriebssystem herunter und entpacke sie vollständig. Die Datei `README.txt` im Paket erklärt, wie du die App startest und welche Bibliotheken du gegebenenfalls installieren musst.

- Für **Windows** brauchst du einen 64-Bit-PC mit Windows 10 oder 11 sowie die WebView2-Laufzeit von Microsoft. Die Windows-Ausgabe ist nicht digital signiert.
- Für **Linux** brauchst du einen x86-64-Rechner mit Kernel 6.1 oder neuer, glibc ab 2.35, GTK 3, WebKitGTK 4.1 und ALSA.

Beide Pakete enthalten FFmpeg, FFprobe, alle Schriften und Symbole sowie das [deutsche Handbuch](docs/Frameboard-Handbuch.pdf) und die englische Ausgabe. Du kannst Frameboard und das Handbuch offline verwenden. Die drei Tutorials in Kapitel 8 beginnen auf Seite 39. Die [Beispielprojekte und Übungsdateien](docs/Beispiele.zip) liegen beiden Paketen bei und sind auch separat verfügbar.

## Wie kann eine KI das offene Storyboard bearbeiten?

Mit **0.1.6** kannst du den KI-Modus einschalten, Vorlagen prüfen, Bilder und Videoframes importieren und die 36 Befehle mit `describe` abfragen. Die ältere Version 0.1.5 bietet in den Einstellungen direkt „Nur lesen“ und „Bearbeiten“ mit kleinerem Befehlsumfang.

**Beispiel für „Nur lesen“** · Frage „Welche Übergänge kann ich für Szene 1 verwenden?“ Der Skill ruft über die lokale, angemeldete Verbindung zuerst `{"op":"describe"}` und dann `{"op":"describe","operation":"edit"}` auf. Die erlaubten Übergänge stehen unter `request.properties.changes.properties.transition.enum`. Für den Bildeditor gilt `draftRequest`. Seiten 53–56 zeigen alle Befehle und ihre Grenzen.

Schalte in der Desktop-App unter **Einstellungen** den **KI-Modus** ein. Die lokale API startet sofort mit **Nur lesen**. Klicke auf **Schließen**. Lass ein KI-Programm mit lokalem Werkzeugzugriff unter demselben Benutzerkonto die [Skill-Datei](skills/frameboard/SKILL.md) lesen. Das enthaltene Beispiel nutzt Python ab 3.9 ohne Zusatzpakete. Frage nach den ersten drei Szenen und vergleiche die Antwort mit dem Fenster.

Wähle für Änderungen bei eingeschaltetem **KI-Modus** in den Einstellungen ausdrücklich **Bearbeiten**. Schließe die Einstellungen und bitte die KI im Übungsprojekt, eine Szene anzulegen, ihre Dauer auf fünf Sekunden zu setzen und eine Kamerafahrt einzufügen. Prüfe die Vorschau und lasse den letzten Schritt zurücknehmen. Tabellenänderungen werden sofort gespeichert. Eigene Entwürfe bestätigst du selbst. Die [direkte Dateibearbeitung](docs/Datenformat.md) bleibt möglich.

Der Skill nutzt nur die lokale API. Er braucht keine Maus-, Tastatur- oder Bildschirmsteuerung. Bereits „Nur lesen“ erlaubt Bildvorschauen. Unter „Bearbeiten“ kannst du eine Szene mit einem neuen PNG, JPEG oder WebP anlegen lassen. Für Einzelbilder öffne in der Konzeptgalerie über „Video importieren“ oder „Ordner“ einen Titel und wähle „Dieses Video für KI freigeben (Sitzung)“. Kehre zur Tabelle zurück und frage „Nimm Bild 3 für eine neue Szene.“ Siehe Handbuch Seite 51.

Auf Seite 52 findest du Beispiele für Schnitt, Ebenen, Takterkennung und PDF-Export. **Bearbeiten** erlaubt auch das Löschen von Szenen und Exporte unter `KI-Exporte`. Bei einem Projektwechsel oder einer Dateiauswahl bleibt der nächste Schritt bei dir.

Schalte den **KI-Modus** in den Einstellungen oder über die Anzeige unten aus. Nach jedem Programmstart ist er aus. Beim erneuten Einschalten gilt wieder **Nur lesen**. Die LAN-Freigabe bleibt unabhängig. Während der Freigabe haben auch andere Programme desselben Kontos Zugriff. Cloud-Clients können Inhalte weitergeben. Frameboard selbst enthält kein Sprachmodell und benötigt keinen Anbieterzugang. [Einrichtung, Beispiele und API](API.de.md) · [Handbuch, Kapitel 10](docs/Frameboard-Handbuch.pdf#page=49)

## Wie zeichne ich mit einem Tablet im LAN?

1. Verbinde beide Geräte mit demselben **vertrauenswürdigen privaten Netz**. Öffne in der Desktop-App eine Szene zum Bearbeiten. Öffne am linken Rand des Bildeditors die Lasche **LAN**. Falls mehrere IPv4-Adressen angeboten werden, wähle die deines lokalen Netzes. Klicke auf **Freigabe starten**.
2. Scanne den QR-Code oder öffne den vollständigen Link im Browser. Lass die App laufen. Erst wenn der Browser den Empfang des Entwurfs bestätigt, fährt die Lasche automatisch ein. Tippe auf **LAN aktiv**, um sie erneut zu öffnen. Sie bleibt dann offen, bis du sie wieder schließt. Einklappen beendet die Freigabe nicht.
3. Zeichne mit Stift, Finger oder Maus. Das Menüband bietet die Werkzeuge, die rechten Reiter öffnen Galerie und Ebenen. Auf Touchgeräten kannst du links zoomen und mit der Hand die vergrößerte Ansicht verschieben. Beim Freistellen kannst du zur Auswahl malen oder Teile entfernen.
4. Über **Bild** kannst du ein PNG-, JPEG- oder WebP-Bild bis 20 MB vom Browsergerät importieren. Es landet direkt in der Projektgalerie am Rechner und bleibt auch beim Verwerfen der Zeichnung erhalten.
5. **Fertig** übernimmt den Entwurf am Rechner. **Abbrechen** verwirft ihn für alle. Öffne danach am Rechner eine weitere Szene, um im gleichen Browser weiterzuarbeiten. Zum Abschalten klicke am Rechner auf **LAN aktiv → Freigabe beenden**. Ein Projektwechsel oder das Beenden der App beendet die Sitzung ebenfalls.

Kapitel 9 im [Handbuch](docs/Frameboard-Handbuch.pdf#page=44) führt dich auf den Seiten 44 bis 48 durch die gemeinsame Bearbeitung. F1 an der LAN-Lasche öffnet die Anleitung in der App.

**LAN-Port einstellen.** Wähle im Menü **Frameboard → Einstellungen**, im Reiter **Projekt → Einstellungen** oder in der LAN-Lasche über das Zahnrad einen festen TCP-Port. Der Standard ist **37357**. Erlaubt sind ganze Zahlen von 1024 bis 65535 außer den von Browsern gesperrten Ports. Klicke auf **Speichern**. Die Auswahl bleibt auf diesem Gerät im Benutzerprofil erhalten. **Standard 37357 → Speichern** setzt sie zurück.

Eine bestehende Freigabe behält ihren Port. Warte den Abgleich ab und beende die Freigabe, bevor du sie wieder startest. Der neue Port gilt ab diesem Start. Ist er belegt oder gesperrt, meldet Frameboard das und weicht nicht auf einen anderen Port aus. Scanne bei jedem Start den neuen QR-Code, auch bei unverändertem Port.

**Netzwerkzeitüberschreitung?** Prüfe zuerst die aktuelle Einladung unter **LAN aktiv**, den Anschluss zum Heimnetz und die WLAN-Geräteisolierung. Vergleiche den Port im Link mit der Firewall-Regel. Falls die Firewall den Zugriff blockiert, beschränke die eingehende Ausnahme auf den Heimnetzanschluss, die IP des Tablets, die Zieladresse des Rechners und den angezeigten TCP-Port. Entferne die Regel, sobald du sie nicht mehr benötigst. Sie bleibt beim Beenden der Freigabe bestehen.

**Halte den Link geheim.** HTTP und WebSocket sind unverschlüsselt. Wer den Link hat, kann den jeweiligen Entwurf bearbeiten, speichern und verwerfen sowie die Projektbilder und die Tonspur abrufen. Gib den Port nicht ins Internet frei. Bei jedem Start entsteht ein neuer Link.

Abgeschlossene Schritte und der Verlauf für Rückgängig und Wiederholen sind gemeinsam. Während einer Unterbrechung wartet der Browser auf die Wiederverbindung. Bei konkurrierenden Änderungen kannst du den Stand des Rechners übernehmen oder, solange dieselbe Szene offen ist, ausdrücklich mit deinem Entwurf überschreiben. Warte vor dem Neuladen auf das Ende des Abgleichs. Der Browser speichert kein eigenes Projekt. Die Vorschau verwendet die Bilder des Storyboards und die vom Browser unterstützte Tonspur. Externe Originalvideos bleiben am Rechner.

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

Für die LAN-Freigabe erzeugt `npm run build` zusätzlich den Browser-Editor in `dist-editor/`. Rust bettet ihn beim Kompilieren ein. Auch `npm run desktop` baut diesen Teil beim Start. Starte die Desktop-App nach Änderungen am Browser-Editor neu. Der reine Vite-Modus bietet keine LAN-Freigabe.

Mit `npm run test:lan` nach `npm run build` testest du unter Linux die gebaute Tauri-App mit Chromium. Der Test führt auch den Skill mit Python ab 3.9 gegen die lokale API aus. Er braucht ein Display und eine private IPv4-Adresse. Er öffnet vorübergehend einen LAN-Port für ein temporäres Beispielprojekt und beendet die Freigabe am Testende.
