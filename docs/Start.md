# Frameboard 0.1.8 starten

[English](Getting-started.md) · **Deutsch** · [Dokumentation](README.md)

**Zur Weitergabe** · Gib unter 0.1.8 den gesamten Ordner `Lizenzen` mit den enthaltenen MPL-Quellen weiter. Nur für die ältere Ausgabe benötigst du die [Lizenzbeilage 0.1.4 mit MPL-Quellen (ZIP)](https://github.com/Elfwyn/Frameboard/releases/download/v0.1.4/Frameboard-0.1.4-Licenses.zip). [Drittanbieterhinweise](Third-party.de.md)

[Windows x64 (ZIP)](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Windows-x64.zip) · [Linux x64 (ZIP)](https://github.com/Elfwyn/Frameboard/releases/latest/download/Frameboard-Linux-x64.zip) · [Handbuch (PDF)](Frameboard-Handbuch.pdf) · [Beispiele (ZIP)](Beispiele.zip)

Diese Seite fasst die [Begleittexte](../tools/release/packaging/README.txt) beider Pakete zusammen.

Mit Frameboard planst du Filmszenen, zeichnest Skizzen und stimmst
Bildwechsel auf Musik ab. Du kannst die Vorschau als MP4, dein
Storyboard als PDF und einzelne Clips für den Schnitt exportieren.

## Wie starte ich Frameboard?

Entpacke die gesamte ZIP-Datei in einen Ordner auf deinem Rechner.
Lass den Unterordner „tools“ neben dem Programm liegen. Er enthält
FFmpeg und FFprobe. Du brauchst weder Node.js noch Rust.

## Windows

Du brauchst Windows 10 oder 11 auf einem 64-Bit-PC und die
WebView2-Laufzeit. Öffne Frameboard.exe mit einem Doppelklick.
Die Datei WebView2Loader.dll muss im selben Ordner liegen.
Falls die Laufzeit fehlt, installiere die Evergreen Runtime von
Microsoft und starte Frameboard erneut. Du findest sie unter
[Microsoft](https://developer.microsoft.com/en-us/microsoft-edge/webview2/).

Die Windows-Ausgabe ist nicht digital signiert. Beachte auf
verwalteten Geräten die Vorgaben deiner IT-Abteilung.

## Linux

Du brauchst Linux auf einem x86-64-Rechner mit Kernel 6.1 oder
neuer, glibc ab 2.35, GTK 3, WebKitGTK 4.1 und ALSA. Öffne im
entpackten Ordner „Frameboard“ ein Terminal und führe den
folgenden Befehl aus.

    sh Start.sh

Das Skript stellt die Ausführungsrechte wieder her. Danach kannst
du die App auch mit ./frameboard starten. Wähle einen Speicherort,
an dem du Programme ausführen darfst.

Falls Bibliotheken fehlen, verwende den Befehl für dein System.


Debian 12

    sudo apt install libwebkit2gtk-4.1-0 libgtk-3-0 libasound2

Ubuntu 24.04

    sudo apt install libwebkit2gtk-4.1-0 libgtk-3-0t64 libasound2t64

Arch / CachyOS

    sudo pacman -S --needed webkit2gtk-4.1 gtk3 alsa-lib

Fedora

    sudo dnf install webkit2gtk4.1 gtk3 alsa-lib


## Wo finde ich das Handbuch?

Öffne die Datei „Frameboard-Handbuch.pdf“ im entpackten Ordner.
Du kannst das Handbuch auch in der App lesen. Wenn du bei der
Arbeit eine Frage hast, drücke F1. Frameboard öffnet die Hilfe
zum aktuellen Werkzeug. Beide Fassungen sind offline verfügbar.

## Wie speichere ich die Vorschau als MP4?

Wähle im Menü **Frameboard** oder im Reiter **Projekt** den Befehl **Vorschau als MP4**. Gib einen Dateinamen an und wähle den Speicherort. Du kannst den Fortschritt verfolgen und den Export abbrechen. Die Datei enthält den gesamten Ablauf ab dem Vorlauf mit Standbildern, Zeichnungen, Ebenen, Kamerafahrten, Übergängen und der geladenen Musik. Der Schalter **Originalvideos** wirkt nur in der App.

Die MP4 hat 1280 × 720 Pixel und 30 Bilder pro Sekunde. Für eine bearbeitbare Kopie wählst du **Projekt exportieren**. [Handbuch, Seite 35](Frameboard-Handbuch.pdf#page=35)

## Wie zeichne ich auf einem Tablet?

Kapitel 9 auf den Seiten 44 bis 48 erklärt den LAN-Editor. Öffne
ein Szenenbild und links die Lasche „LAN“. Klicke auf „Freigabe
starten“ und scanne den QR-Code mit dem Tablet. Lass die App am
Rechner geöffnet. Nach dem ersten bestätigten Abgleich fährt die
Lasche ein. „LAN aktiv“ öffnet sie wieder. Nur „Freigabe beenden“
schaltet den Zugriff gezielt ab.

Verwende nur ein vertrautes Netz. Die Übertragung ist unverschlüsselt.
Halte den Link geheim. Wer darüber zugreift, kann die Projektbilder
und die Tonspur abrufen und den Entwurf ändern oder verwerfen.
Bei Zeitüberschreitung prüfe den aktuellen Link und den TCP-Port.
Der Standard ist TCP-Port 37357. Unter „Frameboard“ oder im Reiter
„Projekt“ öffnest du „Einstellungen“. Wähle den LAN-Port und klicke
auf „Speichern“. Im Editor erreichst du die Einstellung über das
Zahnrad in der LAN-Lasche. Der Port bleibt im Benutzerprofil auf
diesem Gerät gespeichert und gilt ab der nächsten Freigabe. Der
Schlüssel im Link wechselt bei jedem Start. Ein belegter Port führt
zu einer Fehlermeldung. Firewall-Ausnahmen bleiben bestehen.
Die Seiten 47 und 48 erklären die Einstellung und den Zugriff.

Beide Geräte teilen sich Entwurf und Verlauf. Bei einem Konflikt kannst du den Stand des Rechners übernehmen. Wenn du stattdessen deinen Entwurf auf den Rechner überträgst, ersetzt er dort den gesamten Entwurf der geöffneten Szene. Warte vor dem Neuladen des Browsers auf den Abgleich. Der Browser speichert keine eigene Projektkopie.

## Wie probiere ich Frameboard aus?

Auf den Seiten 39 bis 43 zeigen dir drei Tutorials, wie du mit
zwei Bildern und Musik eine kurze Geschichte erzählst. Im Ordner
„Beispiele“ findest du dafür die Dateien Bahnsteig.webp, Zug.webp
und Taktspur.mp3.

## Was muss ich beachten, bevor ich ein Beispiel öffne?

Wenn du ein Beispiel öffnest, ersetzt es dein aktuelles Storyboard.
Sichere deshalb zuerst dein Projekt. Wähle im Menü „Frameboard“
oder im Reiter „Projekt“ den Befehl „Projekt exportieren“.
Wähle dann „Projekt öffnen“ und öffne im Ordner „Beispiele“
eine Datei mit der Endung .frameboard.json.

## Wie sichere ich mein Projekt?

Frameboard speichert deine Arbeit automatisch auf diesem Rechner.
Im folgenden Ordner findest du das aktuelle Storyboard.

- Windows verwendet `%LOCALAPPDATA%\de.amv.frameboard\storyboard`.
- Linux verwendet `~/.local/share/de.amv.frameboard/storyboard` oder bei gesetztem `XDG_DATA_HOME` den Ordner `$XDG_DATA_HOME/de.amv.frameboard/storyboard`.

Wenn du eine Kopie behalten möchtest, wähle „Projekt exportieren“.
Die Datei mit der Endung .frameboard.json enthält auch die Bilder
und die Musik. Kopiere die Originalvideos zusätzlich, wenn du auf
einem anderen Rechner mit den Videos weiterarbeiten möchtest.
Auf Seite 34 des Handbuchs findest du die einzelnen Schritte.

## Welche Medienwerkzeuge sind enthalten?

Die mitgelieferten Programme aus FFmpeg 8.1.4 verwenden zlib und
verarbeiten lokale Dateien in ausgewählten Formaten. Sie können
keine Netzwerkstreams öffnen. Im Ordner „Lizenzen/FFmpeg“ findest
du die Quelltexte, die Bauanleitung und die Lizenzbedingungen
(LGPL 2.1 oder neuer). Weitere Hinweise stehen im Ordner „Lizenzen“.
Informationen zu FFmpeg findest du unter [ffmpeg.org](https://ffmpeg.org/).

## Wie kann eine KI das offene Storyboard bearbeiten?

Mit **0.1.6** kannst du den KI-Modus einschalten, Vorlagen prüfen, Bilder und Videoframes importieren und die 36 Befehle mit `describe` abfragen. Die ältere Version 0.1.5 bietet in den Einstellungen direkt „Nur lesen“ und „Bearbeiten“ mit kleinerem Befehlsumfang.

**Beispiel für „Nur lesen“** · Frage „Welche Übergänge kann ich für Szene 1 verwenden?“ Der Skill ruft über die lokale, angemeldete Verbindung zuerst `{"op":"describe"}` und dann `{"op":"describe","operation":"edit"}` auf. Die erlaubten Übergänge stehen unter `request.properties.changes.properties.transition.enum`. Für den Bildeditor gilt `draftRequest`. Seiten 53–56 zeigen alle Befehle und ihre Grenzen.

Schalte in der Desktop-App unter **Einstellungen** den **KI-Modus** ein. Die lokale API startet sofort mit **Nur lesen**. Klicke auf **Schließen**. Lass ein KI-Programm mit lokalem Werkzeugzugriff unter demselben Benutzerkonto die [Skill-Datei](../skills/frameboard/SKILL.md) lesen. Das enthaltene Beispiel nutzt Python ab 3.9 ohne Zusatzpakete. Frage nach den ersten drei Szenen und vergleiche die Antwort mit dem Fenster.

Wähle für Änderungen bei eingeschaltetem **KI-Modus** in den Einstellungen ausdrücklich **Bearbeiten**. Schließe die Einstellungen und bitte die KI im Übungsprojekt, eine Szene anzulegen, ihre Dauer auf fünf Sekunden zu setzen und eine Kamerafahrt einzufügen. Prüfe die Vorschau und lasse den letzten Schritt zurücknehmen. Tabellenänderungen werden sofort gespeichert. Eigene Entwürfe bestätigst du selbst. Die [direkte Dateibearbeitung](Datenformat.md) bleibt möglich.

Der Skill nutzt nur die lokale API. Er braucht keine Maus-, Tastatur- oder Bildschirmsteuerung. Bereits „Nur lesen“ erlaubt Bildvorschauen. Unter „Bearbeiten“ kannst du eine Szene mit einem neuen PNG, JPEG oder WebP anlegen lassen. Für Einzelbilder öffne in der Konzeptgalerie über „Video importieren“ oder „Ordner“ einen Titel und wähle „Dieses Video für KI freigeben (Sitzung)“. Kehre zur Tabelle zurück und frage „Nimm Bild 3 für eine neue Szene.“ Siehe Handbuch Seite 51.

Auf Seite 52 findest du Beispiele für Schnitt, Ebenen, Takterkennung und PDF-Export. **Bearbeiten** erlaubt auch das Löschen von Szenen und Exporte unter `KI-Exporte`. Bei einem Projektwechsel oder einer Dateiauswahl bleibt der nächste Schritt bei dir.

Schalte den **KI-Modus** in den Einstellungen oder über die Anzeige unten aus. Nach jedem Programmstart ist er aus. Beim erneuten Einschalten gilt wieder **Nur lesen**. Die LAN-Freigabe bleibt unabhängig. Während der Freigabe haben auch andere Programme desselben Kontos Zugriff. Cloud-Clients können Inhalte weitergeben. Frameboard selbst enthält kein Sprachmodell und benötigt keinen Anbieterzugang. [Einrichtung, Beispiele und API](../API.de.md) · [Handbuch, Kapitel 10](Frameboard-Handbuch.pdf#page=49)
