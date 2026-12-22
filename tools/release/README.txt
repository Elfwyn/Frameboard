FRAMEBOARD  {version}  /  {platform} x64
Storyboard, Musik und Schnittvorbereitung
=============================================================

1   START
-------------------------------------------------------------
Entpacke das gesamte ZIP in einen lokalen Ordner. Lass den
Unterordner tools neben der Anwendung. Du brauchst weder Node.js
noch Rust. FFmpeg und FFprobe sind bereits enthalten.

{startup}

2   ANSICHTEN UND HANDBUCH
-------------------------------------------------------------
Strg + F1 wechselt zwischen Kopfzeile und Menüband. Im Menüband
stehen Rückgängig und Wiederholen links neben den Reitern,
Ansichtswechsel und Vorschau rechts. „Projekt“ enthält die
Dateibefehle, Sprache und Handbuch. Ohne Menüband findest du
diese Funktionen im Menü „Frameboard“.

„Handbuch“ öffnet das Nachschlagewerk in der App.
F1 zeigt das Thema zum aktiven Werkzeug. Über „Themen im Kapitel“
sind alle Funktionen des aktuellen Bereichs direkt erreichbar.
Der Kapitelname führt zur Übersicht. Strg + F sucht nach Begriffen
oder Seitenzahlen. Esc schließt die Hilfe.

Die deutsche Hilfe und das PDF funktionieren offline. Im PDF öffnen
das Inhaltsverzeichnis auf Seite 2 und das Register auf Seite 42
die verlinkten Themen. Die Kopfzeile führt zum Kapitelanfang.

  Seiten  3 bis  8   Storyboard-Ansicht und Bildspuren
  Seiten  9 bis 12   Galerie-Ansicht und Videoimport
  Seiten 13 bis 17   Audio-Marker, Musikspur und Schnittbefehle
  Seiten 18 bis 22   Bildeditor, Bildwerte und Kamera
  Seiten 23 bis 29   Ebenen, Freistellung und Montage
  Seiten 30 bis 32   Filmvorschau, Übergänge und Originalvideos
  Seiten 33 bis 38   Projektverwaltung, PDF und Schnittexport
  Seiten 39 bis 42   Menüband, Tastenkürzel, Fehlerhilfe und Register

Im Ordner „Beispiele“ liegen eigenständige Projekte. „Drei am Gleis“
und „Zehn Ebenen“ enthalten freigestellte Figuren, „Am Gleis im Takt“
enthält Musik und Marken. Zu „Vier Frames“ gehört „Probefilm.mkv“.
Beim Öffnen einer Beispieldatei wird das aktive Board ersetzt.

3   SPEICHERN UND WEITERGEBEN
-------------------------------------------------------------
Frameboard speichert das aktive Board automatisch pro Benutzer.
Der Standardordner ist
{workspace}

Sichere vor einem Projektwechsel eine Kopie mit „Projekt
exportieren“. Die Datei mit der Endung .frameboard.json
enthält Bilder und geladene Musik. Für Vorschau und Schnittexport
auf einem anderen Rechner gib die Originalvideos zusätzlich weiter.
Beim Öffnen eines Projekts wird das aktive Board ersetzt. Das Beispiel
kannst du aus „Beispiele/Storyboard 01.frameboard.json“ erneut laden.

4   MEDIEN UND LIZENZEN
-------------------------------------------------------------
Für lokale Dateien enthält tools separate Programme aus FFmpeg 8.1.4
(LGPL 2.1 oder neuer, https://ffmpeg.org/) mit zlib. Diese Ausgabe
unterstützt ausgewählte Formate und keine Netzwerkstreams. Quelltexte,
Lizenzen und Bauanleitung liegen in Lizenzen/FFmpeg. Weitere Hinweise
zu verwendeten Komponenten stehen im Ordner Lizenzen.
