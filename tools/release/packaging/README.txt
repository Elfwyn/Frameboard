Frameboard {version} für {platform} x64
===============================================================

Mit Frameboard planst du Filmszenen, zeichnest Skizzen und stimmst
Bildwechsel auf Musik ab. Du kannst die Vorschau als MP4, dein
Storyboard als PDF und einzelne Clips für den Schnitt exportieren.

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

Wie speichere ich die Vorschau als MP4?
---------------------------------------------------------------
Wähle im Menü „Frameboard“ oder im Reiter „Projekt“ den Befehl
„Vorschau als MP4“. Gib Dateiname und Speicherort an. Beim Export
siehst du den Fortschritt und kannst den Vorgang abbrechen.
Die Datei zeigt das ganze Storyboard mit Vorlauf, Zeichnungen,
Standbildern, Ebenen, Kamerafahrten, Übergängen und Musik.
„Originalvideos“ gilt nur für die Wiedergabe in der App.
Das Video hat 1280 × 720 Pixel und 30 Bilder pro Sekunde.
Auf Seite 35 findest du die einzelnen Exportmöglichkeiten.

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
„Frameboard“ oder im Reiter „Projekt“ die „Einstellungen“. Schalte
den „KI-Modus“ ein. Er startet sofort mit „Nur lesen“. Schließe die
Einstellungen. Lass einen KI-Client mit lokalem Werkzeugzugriff
unter demselben Benutzerkonto die Anleitung
skills/frameboard/SKILL.md lesen. Das Beispiel darin verwendet
Python ab 3.9 ohne Zusatzpakete. Frage nach den ersten drei Szenen
und vergleiche die Antwort mit dem Fenster.

Wähle für Änderungen im aktiven KI-Modus „Bearbeiten“ und schließe
die Einstellungen. Lass im Übungsprojekt eine Szene anlegen, auf
fünf Sekunden setzen und eine Kamerafahrt hinzufügen. Prüfe das
Ergebnis in der Vorschau. Die Tabelle speichert sofort. Die KI kann
ihre letzten ununterbrochenen Schritte rückgängig machen. Bestätige
eigene Entwürfe selbst. Für externe Änderungen an board.json beende
zuerst den Entwurf und schalte die API aus.

Seiten 53–56 erklären alle 36 Befehle nach Aufgaben. Der Skill
verlinkt API.de.md, API.md und den Offline-Katalog API-catalog.json.
Der Katalog enthält Parameter, Grenzen, Antworten und Fehler.
Frage im Lesemodus nach erlaubten Übergängen und nötigen Rechten.
Mit „describe“ prüft der Skill die Befehle der laufenden API.
Bei älteren Versionen gilt die jeweils mitgelieferte Anleitung.

Der Skill nutzt nur die lokale API. Er braucht keine Maus-,
Tastatur- oder Bildschirmsteuerung. Bereits „Nur lesen“ erlaubt
Bildvorschauen. Unter „Bearbeiten“ kannst du eine Szene mit einem
neuen PNG, JPEG oder WebP anlegen lassen. Für Einzelbilder öffne
in der Konzeptgalerie über „Video importieren“ oder „Ordner“
einen Titel und wähle „Dieses Video für KI freigeben (Sitzung)“.
Kehre zur Tabelle zurück und frage „Nimm Bild 3 für eine neue
Szene.“ Siehe Handbuch Seite 51. Auf Seite 52 findest du Takterkennung,
Schnitt und PDF. Bearbeiten erlaubt auch Löschen und Exportieren.
Exporte landen unter KI-Exporte. Du wählst Dateien selbst aus.

Schalte den KI-Modus in den Einstellungen oder über die Anzeige
unten aus. Nach jedem Programmstart ist er aus. Jedes Einschalten
beginnt mit „Nur lesen“. Die API ist unabhängig vom LAN. Auch
andere Programme deines Kontos haben während der Freigabe Zugriff.
Cloud-Dienste können Inhalte erhalten. Verwende für vertrauliche
Arbeit rein lokale Werkzeuge. Gib die Sitzungsdatei nie weiter.
Details stehen in API.de.md.

English quick start
---------------------------------------------------------------
Extract everything. Run Frameboard.exe on Windows or sh Start.sh
on Linux. See Frameboard-User-Guide.pdf for requirements, backup
instructions and examples. Keep Lizenzen with the application.
It contains third-party notices and the complete MPL source archives.

Choose “Preview as MP4” in the Frameboard menu or on the Project
tab. Pick a file name and location. The movie includes the whole
storyboard with stills, drawings, lead-in, layers, camera moves,
transitions and music at 1280 × 720 and 30 frames per second.
“Source videos” only affects playback in the app. See page 35.

For AI tools see chapter 10 on page 49 and API.md. In Settings
switch on AI mode. It starts in Read only every time. Close
Settings. Ask a trusted client with local execution under the same
account to use the instructions in skills/frameboard/SKILL.md and
list the first three scenes. The example uses Python 3.9+ with no
extra packages. Choose Edit under AI mode and close Settings to try
adding a five-second scene, a camera move and Undo. Table changes
save immediately. Apply your own drafts yourself. Turn off AI mode
in Settings or click the bottom badge. It stays off at launch.

Pages 53–56 explain all 36 operations by task. The skill links to
API.md, API.de.md and the offline API-catalog.json file. It lists
parameters, limits, responses and errors.
Ask about supported transitions and permissions in Read only.
The skill uses “describe” to inspect the running API. For older
versions use the guide that shipped with that build.

The skill uses only the local API. It needs no mouse, keyboard or
screen control. Read only includes picture previews. With Edit,
ask for a new scene using a PNG, JPEG or WebP. For frames, go to
the concept gallery, open a title via “Import video” or “Folder”
and click “Share this video with AI for this session”. Return to
the table and ask “Use frame 3 in a new scene.” See page 51 of
the guide. Page 52 explains beat detection, cuts and PDF. Edit
allows deletion and exports to KI-Exporte. Select files yourself.

Disable it before editing board.json directly. Other programs under
your account can access the API while enabled. Cloud clients may
send content to their provider. Use local tools for private work.
Never share the session file.
