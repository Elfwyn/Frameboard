Frameboard {version} für {platform} x64
===============================================================

Mit Frameboard planst du Filmszenen, zeichnest Skizzen und stimmst
Bildwechsel auf Musik ab. Du kannst dein Storyboard als PDF und
die Videoausschnitte für den Schnitt exportieren.

Wie starte ich Frameboard?
---------------------------------------------------------------
Entpacke die gesamte ZIP-Datei in einen Ordner auf deinem Rechner.
Lass den Unterordner „tools“ neben dem Programm liegen. Er enthält
FFmpeg und FFprobe. Du brauchst weder Node.js noch Rust.

{startup}

Wo finde ich das Handbuch?
---------------------------------------------------------------
Öffne die Datei „Frameboard-Handbuch.pdf“ im entpackten Ordner.
Du kannst das Handbuch auch in der App lesen. Wenn du bei der
Arbeit eine Frage hast, drücke F1. Frameboard öffnet die Hilfe
zum aktuellen Werkzeug. Beide Fassungen sind offline verfügbar.

Wie zeichne ich auf einem Tablet?
---------------------------------------------------------------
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

Wie probiere ich Frameboard aus?
---------------------------------------------------------------
Auf den Seiten 39 bis 43 zeigen dir drei Tutorials, wie du mit
zwei Bildern und Musik eine kurze Geschichte erzählst. Im Ordner
„Beispiele“ findest du dafür die Dateien Bahnsteig.webp, Zug.webp
und Taktspur.mp3.

Was muss ich beachten, bevor ich ein Beispiel öffne?
---------------------------------------------------------------
Wenn du ein Beispiel öffnest, ersetzt es dein aktuelles Storyboard.
Sichere deshalb zuerst dein Projekt. Wähle im Menü „Frameboard“
oder im Reiter „Projekt“ den Befehl „Projekt exportieren“.
Wähle dann „Projekt öffnen“ und öffne im Ordner „Beispiele“
eine Datei mit der Endung .frameboard.json.

Wie sichere ich mein Projekt?
---------------------------------------------------------------
Frameboard speichert deine Arbeit automatisch auf diesem Rechner.
Im folgenden Ordner findest du das aktuelle Storyboard.

{workspace}

Wenn du eine Kopie behalten möchtest, wähle „Projekt exportieren“.
Die Datei mit der Endung .frameboard.json enthält auch die Bilder
und die Musik. Kopiere die Originalvideos zusätzlich, wenn du auf
einem anderen Rechner mit den Videos weiterarbeiten möchtest.
Auf Seite 34 des Handbuchs findest du die einzelnen Schritte.

Welche Medienwerkzeuge sind enthalten?
---------------------------------------------------------------
Die mitgelieferten Programme aus FFmpeg 8.1.4 verwenden zlib und
verarbeiten lokale Dateien in ausgewählten Formaten. Sie können
keine Netzwerkstreams öffnen. Im Ordner „Lizenzen/FFmpeg“ findest
du die Quelltexte, die Bauanleitung und die Lizenzbedingungen
(LGPL 2.1 oder neuer). Weitere Hinweise stehen im Ordner „Lizenzen“.
Informationen zu FFmpeg findest du unter https://ffmpeg.org/.

Wo finde ich die Drittanbietertexte und den MPL-Quellcode?
---------------------------------------------------------------
Öffne „Lizenzen/README.txt“. Die vollständigen Quellarchive der
Rust-Pakete unter MPL 2.0 liegen in „Lizenzen/MPL“. Gib den
gesamten Ordner „Lizenzen“ zusammen mit dem Programm weiter.

Wie nutze ich ein KI-Programm mit Frameboard?
---------------------------------------------------------------
Kapitel 10 auf Seite 49 zeigt die ersten Schritte. Öffne im Menü
„Frameboard“ oder im Reiter „Projekt“ die „Einstellungen“. Scrolle
zu „Lokale API für KI-Werkzeuge“ und wähle „Nur lesen“. Lass einen
KI-Client mit lokalem Werkzeugzugriff unter demselben Benutzerkonto
die Anleitung skills/frameboard/SKILL.md lesen. Das Beispiel darin
verwendet Python ab 3.9 ohne Zusatzpakete. Frage nach den ersten
drei Szenen und vergleiche die Antwort mit dem Fenster.

Klicke zum Abschalten auf die API-Anzeige unten. Aktiviere dann bei
Bedarf „Bearbeiten“. Lass im Übungsprojekt eine Szene anlegen, auf
fünf Sekunden setzen und eine Kamerafahrt hinzufügen. Prüfe das
Ergebnis in der Vorschau. Die Tabelle speichert sofort. Die KI kann
ihre letzten ununterbrochenen Schritte rückgängig machen. Bestätige
eigene Entwürfe selbst. Für externe Änderungen an board.json beende
zuerst den Entwurf und schalte die API aus.

Die API ist unabhängig vom LAN. Auch andere Programme deines Kontos
haben während der Freigabe Zugriff. Cloud-Dienste können Inhalte
erhalten. Verwende für vertrauliche Arbeit rein lokale Werkzeuge.
Gib die Sitzungsdatei nie weiter. Details stehen in API.de.md.

English quick start
---------------------------------------------------------------
Extract everything. Run Frameboard.exe on Windows or sh Start.sh
on Linux. See Frameboard-User-Guide.pdf for requirements, backup
instructions and examples. Keep Lizenzen with the application.
It contains third-party notices and the complete MPL source archives.

For AI tools see chapter 10 on page 49 and API.md. In Settings
choose Local API for AI tools, then Read only. Ask a trusted client
with local execution under the same account to use the instructions
in skills/frameboard/SKILL.md and list the first three scenes.
The example uses Python 3.9+ with no extra packages. Click the API
badge to turn it off. Choose Edit to try adding a five-second scene,
a camera move and Undo. Table changes save immediately. Apply your
own drafts yourself. Turn off the API before editing board.json
directly. Other programs under your account can access the API
while enabled. Cloud clients may send content to their provider.
Use local tools for private work. Never share the session file.
