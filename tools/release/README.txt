FRAMEBOARD  {version}  /  {platform} x64
Storyboard, Musik und Schnittvorbereitung
=============================================================

1   START
-------------------------------------------------------------
Entpacke das gesamte ZIP in einen lokalen Ordner. Lass den
Unterordner tools neben der Anwendung. Du brauchst weder Node.js
noch Rust. FFmpeg und FFprobe sind bereits enthalten.

{startup}

2   IN FÜNF MINUTEN AUSPROBIEREN
-------------------------------------------------------------
Beim ersten Start öffnet sich ein Übungsprojekt mit vier Szenen.

  • Klicke oben auf „Vorschau“, um die 18 Sekunden anzusehen.
    Mit Esc kommst du zurück. Klicke direkt in die Texte zum Ändern.
  • Klicke auf eine Zeichnung. Fahre rechts über die gelbe Lasche
    und wähle ein Galeriebild. Der Rechtsklick öffnet das Menü
    für Zuschnitt, Filter und Regiezeichen. R zeigt den Entwurf.
    „Fertig“ übernimmt ihn, „Abbrechen“ verwirft ihn.
  • Lade über das Menü „Frameboard“ die Taktspur.mp3 aus Beispiele.
    Öffne „Rhythmus“. Zoome mit dem Mausrad, ziehe mit links und setze
    mit rechts die Abspielposition. M setzt eine Marke. R spielt
    kurz um den Zeiger. „Schnitte ausrichten“ passt die Bildfolge an.
  • Öffne in der Konzeptgalerie den Videoimport und wähle
    Beispiele/Probefilm.mkv. K startet und pausiert die Wiedergabe.
    Das Mausrad wechselt Einzelbilder. Mit der Leertaste übernimmst
    du das aktuelle Bild. Setze es dann über die Lasche in eine Szene.
  • Für den Schnittexport brauchst du ein solches Videobild und die
    zugehörige Originaldatei. Das Startprojekt enthält Zeichnungen.
    Wähle im Menü „Frameboard“ den Export der Videoclips und einen
    freien Zielordner. Die ProRes-Dateien können viel Platz belegen.

Über „Frameboard“ und „Handbuch“ öffnest du die Anleitung direkt
in der App. F1 führt zum aktiven Werkzeug. Mit Strg + F suchst du
nach Begriffen oder Seitenzahlen. Die Pfeiltasten links und rechts
blättern im Lesebereich. Esc kehrt zur Arbeit zurück. Die Wiedergabe
bleibt dabei pausiert. Das deutsche Handbuch funktioniert offline.

Im Frameboard-Handbuch.pdf führen das Inhaltsverzeichnis auf Seite 2
und das Stichwortregister auf Seite 41 direkt zum passenden Abschnitt.

  Seiten  3 bis  5   Start, erste Übung und Projektwechsel
  Seiten  6 bis  9   Szenenübersicht, Spalten und Zeitmarken
  Seiten 10 bis 12   Galerie, Videoimport und Einzelbilder
  Seiten 13 bis 17   Entwurf, Bildwerte und Kamerafahrten
  Seiten 18 bis 26   Ebenen, gemeinsame Bildspuren, Masken und Animation
  Seiten 27 bis 34   Musik, Rhythmus, Schnitte und Vorschau
  Seiten 35 bis 38   Weitergabe, Originalclips und Schnittliste
  Seiten 39 bis 41   Tastenkürzel, Fehlerhilfe und Register

Öffne „Drei am Gleis“ aus dem Ordner „Beispiele“. Auf Seite 22 siehst
du, wie du die Figuren verschiebst und ihre Reihenfolge änderst.
Im selben Ordner liegen „Zehn Ebenen“ und „Vier Frames“ für die
Übungen auf Seite 25 und 26. Verbinde „Vier Frames“ bei Bedarf mit
„Probefilm.mkv“ aus demselben Ordner. „Am Gleis im Takt“ auf Seite 31
zeigt, wie ein Hintergrund über drei Szenen stehen bleibt. Öffne
Szene 02 und verändere die Deckkraft des kleinen Bildes wie auf Seite 15.

3   SPEICHERN UND WEITERGEBEN
-------------------------------------------------------------
Frameboard speichert das aktive Board automatisch pro Benutzer.
Der Standardordner ist
{workspace}

Exportiere vor einem Projektwechsel eine Kopie über „Frameboard“
und „Projekt exportieren“. Die Datei mit der Endung .frameboard.json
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
