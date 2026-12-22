# Frameboard

Ein vertikales Storyboard mit handschriftlichen Notizen und einer zeitgesteuerten Vorschau. Vier Skizzen bilden ein frei bearbeitbares Beispiel.

[Nachschlagewerk (PDF, 42 Seiten)](docs/Frameboard-Handbuch.pdf) · [Beispieldateien (ZIP)](docs/Beispiele.zip) · [Desktop-Pakete bauen](tools/release/BUILD.md)

**Handbuch nach Arbeitsbereichen** — Storyboard (S. 3–8), Galerie (S. 9–12), Audio-Marker (S. 13–17), Bildeditor (S. 18–22), Ebenen und Montage (S. 23–29), Filmvorschau (S. 30–32), Projekte und Export (S. 33–38) sowie Bedienung und Hilfe (S. 39–42). Jedes Thema lässt sich unabhängig von den Beispieldateien nachschlagen.

## Aus dem Desktop-ZIP starten

Den Ordner vollständig entpacken. Unter Windows x64 `Frameboard.exe` öffnen, unter Linux x86-64 im entpackten Ordner `sh Start.sh` aufrufen. Die plattformspezifische `README.txt` nennt die Laufzeitbibliotheken. Die separaten Werkzeuge FFmpeg und FFprobe liegen in `tools/`. Im PDF führen Inhaltsverzeichnis und Stichwortregister direkt zum gesuchten Thema. Die Kopfzeile öffnet die erste Seite des jeweiligen Kapitels. Vor dem Wechsel zu einem anderen Projekt das aktuelle Board als Projektdatei exportieren.

## Hilfe in der App

Das **Handbuch** im Menü **Frameboard** oder im Reiter **Projekt** öffnet die Übersicht. **Themen im Kapitel** wechselt direkt zwischen den Funktionen eines Bereichs. Der Kapitelname öffnet die zugehörige Übersichtsseite. **F1** führt direkt zur passenden Seite, z. B. zur Startzeit im Zeitfeld, zur Ebenenliste oder zum Zauberstab. In „Rhythmus“ führt F1 an der Wellenform zur Markenbearbeitung, bei den Vorschlägen zur Tempoauswahl und über den Schnittbefehlen zu deren Auswirkungen. Im Bildeditor ist die Hilfe auch im Kontextmenü verfügbar. Die deutschsprachige Leseansicht mit Abbildungen und Register ist offline verfügbar. **Strg + F** sucht nach Begriffen oder PDF-Seitenzahlen. Im Lesebereich blätterst du mit Pfeil links und rechts. **Esc** schließt die Hilfe. Die Wiedergabe bleibt pausiert, bis du sie wieder startest.

## Das Menüband nutzen

**Strg + F1** oder **Frameboard → Menüband einblenden** zeigt die Werkzeuge oben am Fenster. Beim ersten Start ist das Band eingeklappt. Eingeblendet ersetzt es die klassische Kopfzeile. In der Reiterzeile bleiben links Rückgängig und Wiederholen erreichbar, rechts Speicherstatus, Ansichtswechsel und Vorschau. In schmalen Fenstern ersetzt eine Auswahlliste die Reiter. Mit dem Pfeil rechts oben blendest du es wieder aus. Die Einstellung bleibt auf diesem Gerät gespeichert. Mit den seitlichen Pfeilen oder dem Mausrad erreichst du weitere Befehle in schmalen Fenstern.

- Im Storyboard bestimmt ein Klick in eine Zeile oder auf die Szenenvorschau die Zielszene. Ihre Nummer ist farbig hinterlegt. Die Reiter „Szene“ und „Bild“ haben auch eine direkte Szenenauswahl. Unter „Musikspur“ öffnest du die Rhythmusansicht, unter „Projekt“ findest du Datei- und Exportbefehle, Sprache und Handbuch. Beide Reiter sind auch in der Galerie verfügbar. „Bild vergrößern“ zeigt das ausgewählte Motiv, „Vorschau“ spielt das Storyboard ab.
- Im Bildeditor wechseln die Befehle mit der Auswahl. Klicke eine Figur an. Unter „Ausgewählte Ebene“ kannst du Deckkraft, Drehung und bei freigestellten Figuren auch die Größe direkt eingeben. Ziehe am Regler oder tippe den Wert ins Zahlenfeld und bestätige mit der Eingabetaste oder Tab. Bei 34,5 % Deckkraft scheint die Ebene darunter durch. Bei „Größe“ entsprechen 100 % der ursprünglichen Größe. Der obere Spiegelknopf tauscht links und rechts, der untere oben und unten. Der runde Pfeil setzt alle angezeigten Bildwerte zusammen zurück. Unter „Ebenen“ kannst du die Figur umbenennen. „Bildmontage“ bietet die Quellen für Freistellungen. Zauberstab und Zuschnitt zeigen eigene Werkzeuge, solange du sie benutzt.
- In der Galerie wählst du mit dem Kreis an der Kachel ein Motiv aus. In der Rhythmusansicht wechselst du zwischen Wiedergabe, Taktmarken und Szenenschnitt.

## Auf dem Blatt arbeiten

- **Schreiben** – Den Titel oder eine Textstelle anklicken und direkt schreiben. Die App speichert automatisch. Strg+Z macht die letzte Änderung rückgängig, Strg+Umschalt+Z wiederholt sie. Im aktiven Textfeld gelten die üblichen Tastenkürzel des Texteditors.
- **Szenen** – Rechtsklick auf die Zeile, langes Drücken oder ein Klick auf die rote Nummer öffnet das Szenenmenü. Die Nummer lässt sich zum Umsortieren ziehen. Einfügen, Duplizieren und Verschieben sind auch im Menü möglich.
- **Spalten** – Ein Rechtsklick auf den Tabellenkopf oder die klassische Kopfzeile öffnet die Spaltenauswahl. Im Menüband steht sie unter „Storyboard“. Über einem Spaltentitel kannst du diese Spalte direkt ausblenden. Die Häkchen schalten einzelne Spalten um. „Zurücksetzen“ zeigt Handlung, Regie und Ton. Musiknotizen und Dialog stehen zunächst im Tonfeld und lassen sich einzeln auslagern. Jede Auswahl wird mit dem jeweiligen Storyboard gespeichert. Sie bleibt im Projektexport enthalten. Ausgeblendete Texte und Musik bleiben erhalten.
- **Sprache** – Unter „Sprache“ im Menü „Frameboard“ oder im Reiter „Projekt“ stehen Deutsch, English, 日本語 und Français zur Wahl. Beim ersten Start folgt die App der bevorzugten Systemsprache, falls verfügbar. Andernfalls startet sie auf Deutsch. Eine manuelle Auswahl gilt auf diesem Gerät für alle Storyboards. Zeitangaben und PDF-Beschriftungen folgen der gewählten Sprache. Die eigenen Texte bleiben unverändert.
- **Szenenzeile beim Zeichnen** – Die Zeile bleibt als Leseansicht über der Zeichenfläche sichtbar. Die schraffierte Vorschau mit dem Stempel „In Bearbeitung“ zeigt den Entwurf. Die Markierung erscheint nur während der Bearbeitung. Nach „Fertig“ kannst du die Textfelder wieder direkt bearbeiten.

![Szenenzeile mit schraffiertem Vorschaubild über der Zeichenfläche](docs/Szenenbearbeitung.png)

- **Skizzieren** – Das Bild anklicken und auf freien Flächen zeichnen. Freihandlinien sind auch im Film sichtbar. Mit P kannst du über vorhandene Linien hinweg zeichnen. Nochmals P wechselt zurück. Vorhandene Zeichen am Strich greifen und verschieben, an den Griffen ändern oder mit Entf löschen. Strg+Z macht eine Änderung rückgängig.
- **Auswählen und löschen** – Rechtsklick in der geöffneten Skizze → „Auswählen“ oder V drücken. Auf eine Linie, einen Pfeil, eine Rahmenkante oder einen Text klicken. Das markierte Element mit Entf löschen. Ziehen auf einer freien Fläche erzeugt im Auswahlmodus keine Striche. V beendet den Modus. Strg+Z macht eine Löschung rückgängig.
- **Bildausschnitt** – Im Bildeditor per Rechtsklick „Rahmen ausfüllen“ für einen mittigen Zuschnitt oder „Bild zuschneiden“ für freie Positionierung wählen. Mausrad zoomt am Zeiger, Ziehen verschiebt das Bild. Enter übernimmt den Ausschnitt, Esc verwirft ihn. „Fertig“ speichert direkt. „Ganzes Bild einpassen“ zeigt wieder das vollständige Bild.
- **Filter** – Per Rechtsklick unter „Filter“ zwischen „Original“, „Graustufen“ und „Kantenzeichnung“ wechseln. Der Filter wirkt nur auf das Hintergrundbild der aktuellen Szene. Die Vorschau berechnet Filter mit bis zu 2560 Pixeln an der langen Seite. Zuschnitt und Filter bleiben beim Speichern erhalten, auch im Projekttransfer. Ein anderes Hintergrundbild startet ohne diese Einstellungen. Das Original in der Galerie bleibt erhalten.
- **Text und Bilder** – Rechtsklick oder langes Drücken auf die gewünschte Stelle, dann „Text einfügen“. Direkt ins Bild schreiben und mit Enter bestätigen. Doppelklick auf Text zum Bearbeiten. Im Kontextmenü findest du auch Bildimport, Strichstärke, Farbe und Übergang. Bilder lassen sich zudem hineinziehen oder mit Strg+V einfügen.
- **Ansicht** – Das Mausrad zoomt um den Mauszeiger. Leertaste beim Ziehen oder die mittlere Maustaste verschieben die Ansicht. Die Taste 0 setzt sie zurück. Diese Ansicht gilt nur während der Bearbeitung.
- **Bild anpassen** – Rechtsklick auf das Szenenbild und „Bild anpassen“ öffnet die Vorschau mit Deckkraft, Drehung um die Bildmitte und horizontaler oder vertikaler Spiegelung. Die gleichen Regler gibt es für einzelne Ebenen und im Bildspur-Dialog. Die Bilddatei bleibt unverändert.
- **Abschluss** – Die Szenenzeile zeigt die gespeicherte Fassung. R spielt den Entwurf ab. Die Pfeile neben „Abbrechen“ nehmen einzelne Aktionen zurück oder stellen sie wieder her (Strg+Z, Strg+Y oder Strg+Umschalt+Z). „Fertig“ oder Strg+S übernimmt die Skizze. „Abbrechen“ verwirft den Entwurf. Esc beendet zunächst den aktiven Schritt und verwirft beim Schließen des Editors den Entwurf. Enter bestätigt nur Teilschritte wie Text oder Zuschnitt.
- **Regiezeichen** – Zum Zeichnen die jeweilige Taste beim Ansetzen halten. Alle Zeichen gibt es auch unter „Zeichnen & Regie“ im Kontextmenü. Die Zeichen selbst sind im Film unsichtbar.

| Beim Ziehen | Zeichen | Wirkung im Film |
| --- | --- | --- |
| Umschalt | Roter Pfeil | Schwenk in Pfeilrichtung. Die Länge bestimmt die Strecke. |
| Strg | Grüner Zielrahmen | Die Kamera zoomt ins Zielbild. |
| Strg + Umschalt | Gestrichelter grüner Startrahmen | Die Kamera startet hier und fährt zum Zielrahmen oder zum Vollbild. |
| Alt | Blauer Hinweispfeil | Reine Anmerkung ohne Kamerabewegung. |

Ein Schwenk ersetzt die Kamerarahmen und umgekehrt. Hinweispfeile und Texte bleiben dabei erhalten.

- **Zeit** – Oben links in der Skizze steht die Startzeit in Sekunden. Zeitangaben wie 3,48 oder 00:03.48 sind möglich. Eine erste Marke größer null erzeugt schwarzen Vorlauf. Die übrigen Startzeiten ergeben sich aus den vorherigen Szenenlängen. Eine Änderung der Startzeit verkürzt oder verlängert die Szene davor und verschiebt die folgenden Szenen. Unter der Dauer wählst du den Übergang am Ende der Szene.
- **Vorschau** – Leertaste für Start und Pause, Pfeiltasten für Szenenwechsel, Esc zum Schließen. Der Player zeigt Skizzen mit Kamerabewegungen und Blenden. Die geladene Musikspur spielt synchron. Geräusche, Musiknotizen, Effekte, Lyrics und Dialog bleiben schriftliche Hinweise. Die Vorschau erzeugt keine Videodatei.
- **Sicherung** – „Projekt exportieren“ sichert den aktuellen Stand mit Bildern, Audiodatei, Lyrics und Zeitliste als JSON. „Projekt öffnen“ lädt diese Datei als aktives Board. Es gibt jeweils ein aktives Board. Vor einem Projektwechsel die bisherige Arbeit exportieren. Das PDF enthält die Bilder und alle ausgefüllten Hinweise.

## Konzeptgalerie

Mit „Konzeptgalerie“ in der Kopfzeile oder der Reiterzeile wechselst du vom Blatt zur Bildersammlung des aktuellen Projekts. Jede Reihe hat vier Plätze. Neue Reihen entstehen beim Hinzufügen automatisch.

- Über „Bilder hinzufügen“, per Drag-and-drop oder aus der Zwischenablage kannst du mehrere Skizzen sammeln. PNG, JPEG und WebP bis 20 MB pro Datei sind möglich. Beschrifte die Bilder direkt unter den Kacheln.
- Ein Klick vergrößert das Bild. Mit ← und → blätterst du, mit Esc oder einem weiteren Klick kehrst du zurück.
- Rechtsklick auf eine Kachel → „Als neue Szene einfügen“ hängt eine Szene an. „In Szene einsetzen“ ersetzt das Hintergrundbild der gewählten Szene. Notizen und Vektoren bleiben erhalten. Entfernst du eine Kachel, bleiben bereits verwendete Bilder im Storyboard.
- **Im Bildeditor** mit der Maus über die Lasche „Konzeptgalerie“ am rechten Rand fahren. Mit dem Mausrad durch die Vorschaubilder scrollen und das gewünschte Bild anklicken. Die neuesten Bilder stehen oben. Der Klick ersetzt nur den Hintergrund. Strg+Z macht die Auswahl rückgängig, „Fertig“ übernimmt die Änderung ins Storyboard.
- Im Szenenmenü findest du „Aus Galerie wählen“ und „In Galerie übernehmen“. Letzteres sammelt ein Standbild der Skizze samt Freihandlinien und sichtbaren Montageebenen ohne Regiezeichen. Die Galerie ist im Projektexport enthalten.

![Vier Kacheln pro Reihe und direkt bearbeitbare Bildtitel](docs/Konzeptgalerie.png)

### Einzelbilder aus einem Video sammeln

In der Konzeptgalerie öffnet **Video importieren** eine einzelne Videodatei. Über das **Ordnersymbol** daneben wählst du einen Film- oder Serienordner. Das kann beispielsweise ein Ordner mit MakeMKV-Exporten unter `~/Videos/nas-video` sein, den auch Plex verwendet. Frameboard liest die Dateien direkt über das Dateisystem. Eine Verbindung zum Plex-Server ist dafür nicht erforderlich.

Bei mehreren Videos erscheint eine durchsuchbare Liste. Du kannst nach Dateinamen oder Unterordnern wie „Staffel 2“ suchen. Das Ordnersymbol oben links in der Videoansicht bringt dich zur Titelauswahl zurück. Bei nur einem Video öffnet es sich direkt. Frameboard liest die Bildzeiten erst für den ausgewählten Titel ein. Bei großen Dateien auf dem NAS kann das erste Öffnen dauern. Während die Desktop-App läuft, hält sie die zuletzt verwendeten Bildzeiten und Kapitel im Arbeitsspeicher. Der lokale Entwicklungsserver verwendet während der Sitzung eine temporäre Kopie des gewählten Videos.

**Kapitel** erscheinen, wenn die Videodatei eigene Kapitelmarken enthält. Oben wählst du ein Kapitel anhand von Nummer, Titel und Startzeit. Der Sprung führt zum ersten Bild ab der Marke. Das aktuelle Kapitel wechselt beim Spulen mit. Die kleinen Dreiecke über der Zeitleiste sind anklickbar. Bei Videos ohne Kapitel bleibt das normale Scrubbing verfügbar.

| Bedienung | Wirkung |
| --- | --- |
| ▶ / Pause, Klick aufs große Bild oder K | Ab dem ausgewählten Bild mit der ersten verfügbaren Tonspur abspielen oder anhalten |
| Zeitleiste anklicken oder ziehen | Wiedergabe anhalten und grob zur gewünschten Stelle springen |
| Mausrad oder ← und → | Ein Bild zurück oder vor |
| Umschalt mit Mausrad oder Pfeiltasten | Zehn Bilder überspringen |
| Bild im Filmstreifen anklicken | Dieses Einzelbild auswählen |
| Zeit oder Bildnummer bearbeiten und Enter drücken | Direkt zur Position springen. Das erste Bild hat die Nummer 1. |
| Pos1 oder Ende | Erstes oder letztes Bild anzeigen |
| Bild ↑ oder Bild ↓ | Zum vorigen oder nächsten Kapitel springen |
| Leertaste oder „In Galerie übernehmen“ | Aktuelles Bild in Originalauflösung als PNG speichern und im Video bleiben |
| Esc | Zur Galerie zurückkehren |

Beim Wechsel zu einem Kapitel, beim Einzelbildschritt und beim Übernehmen hält die Vorschau an. Die Auswahl bleibt auf dem aktuellen Bild. Die Musikspur des Storyboards bleibt unverändert.

Markierungen auf der Zeitleiste zeigen bereits übernommene Stellen. Eine Filmklappe kennzeichnet die Bilder in der Galerie. Beim Zeigen auf das Symbol und in der Großansicht siehst du Dateinamen, Bildnummer und die Zeit ab Dateibeginn. Bei der Ordnerauswahl kommt der relative Pfad hinzu, bei Kapitelmarken auch die Kapitelnummer und gegebenenfalls der Kapitelname. Diese Angaben bleiben beim Umbenennen und im Projektexport erhalten. Die Videodatei selbst bleibt außerhalb des Projekts.

Um zur ursprünglichen Szene zurückzukehren, wähle per Rechtsklick auf die Kachel „Im Quellvideo finden …“ und wähle das Original erneut aus. Frameboard vergleicht Dateinamen und Größe und springt zum gespeicherten Bild. Die Zeitleiste verwendet die einzelnen Bildzeiten auch bei variabler Bildrate. Bei fehlenden oder mehrdeutigen Zeitstempeln kann der Import scheitern.

## Videoclips für den Schnitt exportieren

In der Desktop-App unter **Frameboard → Videoclips für den Schnitt exportieren** einen Zielordner wählen. Jeder Durchlauf legt einen neuen Projektordner mit nummerierten Szenenordnern und einer **Schnittliste.csv** an. Vorhandene Exporte bleiben erhalten. Szenen ohne Videomarke haben einen leeren Ordner und den Eintrag `no_video_source`.

- **Quelle** – Ein Galeriebild mit Filmklappe liefert den Startframe. Frameboard merkt sich auf diesem Rechner die Pfade gewählter Videos. Bei älteren Projekten, einem anderen Rechner oder verschobenen Dateien das angeforderte Original einmal auswählen. Abbrechen in der Dateiauswahl überspringt diese Quelle. Der Export vergleicht Dateiname, Größe, Bildnummer und Zeitstempel. Absolute Quellpfade bleiben außerhalb des Projekts.
- **Schnittreserve** – Die Marke ist der In-Punkt. Die Szenendauer bestimmt den Out-Punkt. An jedem Übergang zwischen zwei Szenen kommt die volle Übergangsdauer als Nachlauf des ersten und Vorlauf des zweiten Clips hinzu. Bei harten Schnitten entfällt die Reserve. Die äußeren Grenzen werden auf ganze Quellbilder erweitert. Bei 3 Sekunden Szenendauer, 0,8 Sekunden Eingangsblende und 0,5 Sekunden Ausgangsblende enthält die Datei rund 4,3 Sekunden. In der Schnittsoftware beginnt der verwendete Teil rund 0,8 Sekunden nach Dateianfang.
- **Dateien** – ProRes 422 in MOV mit den Bildzeiten der Quelle und, falls vorhanden, der ersten Tonspur als PCM mit 48 kHz und 24 Bit. Für den Export genügend Speicherplatz einplanen. Sichtbare Videoquellen in Splitscreen, Bild im Bild und Masken erhalten eigene Clips über die gesamte Szenenlänge. Die Schnitte und Effekte, den Zuschnitt, die Musik und die Bildkomposition gestaltest du in der Schnittsoftware. Die Videoclips enthalten das unbearbeitete Motiv.
- **Schnittliste** – Die CSV verwendet Semikolon als Trennzeichen und Sekunden mit Dezimalpunkt. `TimelineStart_s` enthält den geplanten Beginn im Storyboard. `ClipIn_s` und `ClipOut_s` bezeichnen das Nutzintervall innerhalb der MOV-Datei, das Ende ist exklusiv. `InFrame_0based` zählt ab Bild 0 im Clip, `SourceFrame_1based` ab Bild 1 im Original. `Head_s` und `Tail_s` zeigen die tatsächlich enthaltene Reserve. `short_head`, `short_tail` oder `short_source` kennzeichnen eine zu kurze Quelle. Der Export erfindet keine zusätzlichen Bilder. Bei Abbruch bleiben bereits fertige Clips erhalten.
- **Voraussetzung** – FFmpeg mit dem Encoder `prores_ks` und FFprobe. Die Ausgabe behält variable Bildzeiten bei. Im Schnittprogramm anhand der Liste prüfen, dass die Bildrate und der In-Punkt wie vorgesehen interpretiert werden.

## Kamerafahrten und Bildmontage

In der geöffneten Skizze erreichst du die Werkzeuge per Rechtsklick. Mit **R** spielst du den Entwurf vor dem Übernehmen ab. **Esc** bringt dich aus der Vorschau zurück zur Skizze.

**Kamerafahrt & Timing** legt Beginn, Ende und Bewegungskurve für den Schwenk oder Zoom fest. Du kannst die Richtung umkehren. Bei einem Schwenk mit fester Vergrößerung unter „Pfeilpunkte als Bildmitte“ fährt die Kamera vom Pfeilanfang zur Spitze. Am Bildrand begrenzt sie den Weg, damit der Ausschnitt im Bild bleibt.

**Bildmontage** legt eine neue Ebene an. Wähle das Werkzeug und zeichne direkt auf die Skizze.

| Werkzeug | Zeichnung | Ergebnis |
| --- | --- | --- |
| Splitscreen | Gerade in beliebigem Winkel | Ein zweites Motiv füllt eine Seite. „Seiten tauschen“ wechselt die Seite. |
| Bild im Bild | Rechteck aufziehen | Ein zweites Bild erscheint im Rahmen, auf Wunsch elliptisch. |
| Freistellung | Umriss des Motivs nachzeichnen und loslassen | Das Motiv bleibt vor einem neuen Hintergrund stehen. „Motiv aus der Quelle“ schneidet umgekehrt ein Motiv aus dem zweiten Bild aus. |

Rechts im Bildeditor sitzt unter der Konzeptgalerie die Lasche **Ebenen**. Die oberste Zeile zeigt die vorderste Ebene. Die Liste enthält das Szenenbild und alle Bildspuren dieser Szene. Ein Kettensymbol kennzeichnet Spuren aus früheren Szenen. Änderungen an einer verknüpften Ebene gelten für den angegebenen Szenenbereich. Klicke auf ihre Miniatur, um Deckkraft, Drehung oder Spiegelung anzupassen. „Fertig“ übernimmt lokale und gemeinsame Änderungen zusammen, „Abbrechen“ verwirft beides. Bei geöffneter Ebenenliste kannst du das gestrichelte Fenster direkt in einer Folgeszene ziehen. Seine Position gilt im angezeigten Bereich. Die Dauer bearbeitest du in der ersten Szene der Spur.

Das Plus legt einen neuen Splitscreen, eine Freistellung oder ein Bild im Bild an. Doppelklick auf den Namen oder F2 zum Umbenennen, Eingabe zum Bestätigen, Esc zum Abbrechen. Ziehe am Punktgriff auf eine andere Zeile. Die grüne Linie zeigt die neue Position. Die Reihenfolge gilt für die aktuelle Szene, auch bei verknüpften Spuren und beim Szenenbild. Alternativ verwende Alt und Pfeil hoch oder runter. Eine undurchsichtige Ebene im Vordergrund verdeckt, was darunter liegt. Das Auge schaltet die Sichtbarkeit, das Schloss schützt vor Bearbeitung und Löschen. Ein Klick auf eine Miniatur oder ein Rechtsklick auf die Zeile öffnet die Eigenschaften. Ein Rechtsklick auf eine Kachel der Galerielasche legt direkt eine Ebene aus dem gewählten Bild an. Unter „Motiv freistellen“ die Kontur auf der Vorlage nachzeichnen. Ziehe das Motiv zusammen mit der Maske. Die Eckgriffe, Alt + Mausrad und das Prozentfeld im Menüband ändern dieselbe Größe. Einzelne Konturpunkte verändern nur die Maske. „Bild im Bild“ füllt ein aufgezogenes Rechteck und „Splitscreen“ eine Seite der Trennlinie. Für jede weitere Ebene ein anderes Bild oder einen Videoframe wählen. Beim Schnittexport erhält jede sichtbare Videoebene ihren eigenen Originalclip.

**Übung mit drei Figuren** — Öffne „Drei am Gleis“ und ziehe Lea direkt im Bild mit gedrückter linker Maustaste zu Emil. Wo sich die Figuren überdecken, greifst du die vordere. Durch die freien Stellen im grünen Rahmen erreichst du die Figur dahinter. Ist sie ganz verdeckt, wähle ihren Namen unter „Ebenen“ und ziehe im Rahmen. Mit **P** schaltest du den Stift zum Zeichnen über Figuren ein und wieder aus. Mit Rechtsklick auf die Figur oder unter „Ausgewählte Ebene“ verschiebst du sie eine Ebene vor oder zurück oder ganz nach vorne oder hinten. Hinter einem deckenden Szenenbild verschwindet sie. Wähle sie unter „Ebenen“ und hole sie wieder vor. Die Reihenfolge gilt nur für die aktuelle Szene. Ziehe am runden Pfeil des grünen Rahmens, um die Figur um ihren Mittelpunkt zu drehen. Der Winkel erscheint beim Ziehen im Bild. Mit **Umschalt** rastet die Drehung in 15°-Schritten ein. An den vier Ecken änderst du die Größe. Über „Kontur bearbeiten“ verschiebst du einzelne Punkte. „Motiv verschieben“ bringt dich zurück zum Rahmen. Mit „Motiv freistellen“ kannst du direkt aus einer ausgewählten Bildquelle, dem Szenenbild oder der Galerie eine neue Ebene erzeugen.

**Zauberstab** – Rechtsklick auf ein Bild in der Galerielasche → „Zauberstab“. Für das aktuelle Szenenbild „Bildmontage → Zauberstab“ wählen. Klicke auf einen zusammenhängenden Farbbereich und ziehe nach rechts für mehr oder nach links für weniger Toleranz. Bei transparenten Motiven ist die sichtbare Form bereits vorausgewählt. Ein erneuter Klick ersetzt die Auswahl. Mit **I** kehrst du sie um. Mit **Umschalt + Ziehen** malst du hinzu, mit **Alt + Ziehen** entfernst du Teile. Bei gedrückter Taste ändert das Mausrad die Pinselgröße. Strg + Z macht den letzten Schritt rückgängig, Esc verwirft die Bearbeitung. Mit **Enter** übernimmst du die Maske. Ziehe einzelne Konturpunkte zum Korrigieren oder öffne über die Ebenenminiatur „Maske nachbearbeiten“.

**Originalvideos** – Bei sichtbaren Videomarken erscheint in der Vorschau der Schalter „Originalvideos“. Wähle bei Bedarf die Quelldateien erneut aus. Die aktive Vorschau spielt Hintergrund und Ebenen ab ihren jeweiligen Marken gleichzeitig in reduzierter Auflösung und Originalfarbe ab. Der Beginn jeder Ebene entspricht „Von“. Bei einer Überblendung wird verfügbarer Vorlauf verwendet. Fehlt eine Datei, bleibt das Standbild sichtbar. Am Ende einer zu kurzen Quelle hält die Vorschau das letzte Bild. Du hörst die Musikspur des Boards. Freistellungen folgen den geplanten Bewegungspfeilen. Die Masken verfolgen keine bewegten Objekte im Video.

Rechtsklick auf die Kontur → „Eigenschaften“ öffnet die Ebene. Bei überlappenden Konturen wählst du die Ebene über „Bildmontage“. Als Quelle dienen die Konzeptgalerie, eine Bilddatei oder eine andere Szene. Verknüpfte Szenen liefern ihr Bild und die Freihandlinien. Splitscreen und Bild im Bild können auch deren Kamerafahrt übernehmen. Für eine verschachtelte Montage kannst du zuerst ein Standbild in die Galerie übernehmen.

Jede Ebene hat ihre eigene Reihenfolge, Deckkraft, Einblendung und Zeitspanne. „Bewegungspfeil zeichnen“ verschiebt die Ebene im Film um die gezeichnete Strecke. „Von“ und „Bis“ zählen ab Szenenbeginn in Sekunden. Änderst du die Szenendauer, passen sich die Zeitfenster proportional an. Das Blatt und das PDF zeigen alle eingeblendeten Ebenen gemeinsam in ihrer Ausgangsposition.

Für einen Musikeinsatz kannst du beispielsweise eine Szene diagonal teilen, von Sekunde 0,40 bis 1,80 ein Detail als Bild im Bild einblenden und es per Bewegungspfeil nach rechts schieben. Wähle „Ein- und ausblenden“, um es vor dem nächsten Schnitt wieder verschwinden zu lassen. Die Blendendauer am Szenenende lässt sich separat einstellen.

![Vorschau mit diagonalem Splitscreen und zusätzlichem Bildfenster](docs/Bildmontage.png)

## Musikvideo planen

„Musikspur laden …“ im Menü „Frameboard“ oder im Reiter „Musikspur“ wählen oder eine Audiodatei auf das Blatt ziehen. Unterstützt werden MP3, M4A (AAC oder Apple Lossless), AAC, FLAC, WAV, Ogg Vorbis, Opus, AIFF und WMA. Die Originaldatei wird nach `storyboard/audio/` kopiert. Ein Board enthält eine durchgehende Musikspur. Beim ersten Hinzufügen öffnen sich die Spalten „Musikspur“ und „Lyrics“. Beim Ersetzen der Musik bleibt die gewählte Ansicht erhalten. Den Songtext je Szene direkt auf dem Papier eintragen. Im Menü „Spalten“ kannst du die Felder unabhängig voneinander einblenden.

- **Zeitskala** – Die Wellenform läuft von oben nach unten. Die volle Zeilenhöhe entspricht der Dauer dieser Szene. Die Mitte einer 0,6-Sekunden-Zeile liegt 0,3 Sekunden nach ihrem Start. Bei einer 2,4-Sekunden-Zeile liegt die Mitte 1,2 Sekunden nach ihrem Start. Die Musik läuft bei beiden gleich schnell.
- **Abspielen** – Das Dreieck neben dem Dateinamen oder die Leertaste startet und pausiert. In Textfeldern schreibt die Leertaste weiterhin ein Leerzeichen. Der rote Strich zeigt die aktuelle Position. Klick oder Ziehen auf der Wellenform springt zur entsprechenden Zeit. Doppelklick startet dort die Wiedergabe. Oben zeigt der horizontale Regler den gesamten Verlauf mit gleichmäßiger Zeitskala.
- **Schnitt** – Ändere die Dauer oder die Startzeit einer Szene. Die App ordnet den Ausschnitt der Musik automatisch neu zu. Die Lyrics bleiben bei ihrer Szene. Ein schwarzer Vorlauf läuft ab Sekunde null mit Musik. Ist der Song länger als der Entwurf, zeigt „Noch ohne Szene“ die Restzeit. Die Filmvorschau endet mit dem letzten Bild. Ist die Musik kürzer, läuft das Board danach stumm weiter.
- **Verwalten** – Ein Klick auf den Dateinamen zeigt Spur und Lyrics wieder an. Im Menü daneben kannst du die Musikspur ersetzen oder vom Board lösen. Die lokale Kopie bleibt für „Rückgängig“ erhalten. Audiodateien bis 70 MB werden akzeptiert. Die Desktop-App begrenzt das dekodierte Audiomaterial auf 134.217.728 Einzelwerte, etwa 25 Minuten bei 44,1 kHz Stereo.

### Szenenübersicht

Am rechten Rand vergrößert der Mauszeiger die Szene mit Nummer, Titel, Beginn und Dauer. Ein Klick springt zur Szene und setzt die Musik auf ihren Anfang. Du kannst oben die Nummer eingeben und mit Enter bestätigen. Bei langen Storyboards zeigt der schmale Streifen ganz rechts den gesamten Film. Klicke oder ziehe dort für große Sprünge. Mit dem Mausrad blätterst du in den Vorschaubildern einzeln weiter. Pfeiltasten, Bild auf und ab, Pos1 und Ende wählen eine Vorschau, Enter springt dorthin.

### Bildspuren über mehrere Szenen

Klicke mit rechts auf ein Szenenbild und wähle **In die vorige Szene erweitern** oder **In die nächste Szene erweitern**. Dein Bild wird zum gemeinsamen Hintergrund, die Nachbarbilder erscheinen im kleinen Fenster. Sobald ein Bild mehrere Szenen umfasst, erscheinen die farbigen Balken. Ziehe einen Balken hoch oder runter, um ihn zu verlängern. Ziehe das erste oder letzte Stück nach innen, um die Spur zu kürzen. Esc bricht das Ziehen ab. Die Spalte verschwindet, sobald wieder alle Bilder in nur einer Szene liegen. **Bildspuren** im Spaltenkopf blendet sie auf Wunsch aus.

1. Für ein anderes Motiv wähle per Rechtsklick **Bild im Bild hinzufügen**. Wähle eine Bildquelle und **Bis einschließlich Szene**. Die Auswahl zeigt bis zu drei zusammengesetzte Szenen nebeneinander.
2. Wähle eine Ecke für das kleine Bild. Mit **Szenen im Fenster, Bildquelle als Hintergrund** bleibt die Quelle groß und die Bilder der einzelnen Szenen wechseln im kleinen Fenster.
3. Übernimm die Auswahl oder öffne **Skizze bearbeiten** für die genaue Platzierung. Ein Klick auf den gemeinsamen Balken in einer beliebigen betroffenen Zeile bearbeitet dieselbe Ebene. Das Papierkorbsymbol entfernt diese Ebene für den gesamten Bereich.

Auch im Ebeneneditor können Bild im Bild und Splitscreen bis zu einer späteren Szene reichen. Die erste Szene speichert die Ebene einmal. Die Endszene bleibt über ihre ID verbunden. Von und Bis, Bewegung und Einblendung beziehen sich auf die Gesamtdauer. Fügst du dazwischen eine Szene ein, erscheint die Ebene auch dort. Löschen der Startszene entfernt ihre Ebenen. Die Videovorschau spielt die durchgehende Quelle über harte Schnitte hinweg weiter.

### Taktmarken und Schnitt

Öffne **Rhythmus** neben dem Regler der Musikspur. Beim Start mit `./Frameboard.sh --rhythm` öffnet sich die Ansicht bei geladener Musik direkt. Die obere Übersicht zeigt immer die ganze Spur, darunter liegen die große Wellenform und die aktuellen Szenen.

| Bedienung | Wirkung |
| --- | --- |
| Mausrad über der Wellenform | Zoom um die Mausposition bis auf eine halbe Sekunde |
| Zeitstrahl oder Übersicht mit links ziehen, alternativ Umschalt + Mausrad | Ausschnitt verschieben |
| M | Marke an der Mausposition setzen, beim Abspielen oder außerhalb der Wellenform am Abspielkopf |
| Marke ziehen | Vorhandene Marke verschieben |
| Rechtsklick auf Wellenform, Zeitskala oder Szenenstreifen | Abspielposition setzen |
| R | Je 0,75 s vor und nach dem Mauszeiger abhören. Außerhalb der Wellenform gilt die Auswahl oder die Abspielposition. |
| Leertaste | Wiedergabe starten oder pausieren |
| ← und →, zusätzlich Umschalt | Marke oder Position um 0,01 s bzw. 0,10 s verschieben |
| Entf, Strg + Z, Strg + Umschalt + Z | Auswahl löschen, Änderung rückgängig machen, wiederholen |

**Rhythmus vorschlagen** schätzt ein Grundtempo aus den Pegelanstiegen der Spur. Passe die BPM und den Abstand von 1, 2, 4 oder 8 Schlägen an. Du kannst eine gewählte Marke als Bezugspunkt nehmen. Die gestrichelten Vorschläge folgen nahen Pegelspitzen. Bei Tempowechseln oder unklaren Akzenten die Marken mit R kontrollieren. Zeige bei pausierter Wiedergabe auf einzelne Vorschläge und drücke M oder übernimm alle. **Nur an Schnitten** sucht den nächsten Schlag innerhalb einer halben Sekunde pro Schnitt.

- **Schnitte ausrichten** verschiebt nur bestehende innere Szenengrenzen um maximal 0,5 s zur nächsten Marke. Die Gesamtlänge bleibt gleich.
- **Szenen teilen** übernimmt die Bilder und Notizen in die Teilstücke. Lyrics und Dialog bleiben im ersten Teil, der Übergang im letzten. Das Hauptvideo läuft ab dem entsprechenden Quellzeitpunkt weiter. Bild-im-Bild- und Splitscreen-Ebenen laufen über die neuen Schnitte weiter. Kamerafahrten der Grundszene und Masken werden pro Teilstück neu abgespielt.
- **Neue Szenen** ersetzt nach Bestätigung die Szenen samt Vorlauf und Texten durch leere Abschnitte vom Liedanfang bis zum Ende. Spur, Galerie und Marken bleiben erhalten.

Die Marken gehören zur jeweiligen Musikspur und werden mitgespeichert und exportiert. Bei einer neuen Musikspur beginnst du ohne Marken. F1 öffnet die Hilfe, Esc schließt die Rhythmusansicht.

## Zusammenarbeit mit Codex

Beschreibe im Chat die gewünschte Änderung, etwa „Füge nach Szene 03 eine zweisekündige Nahaufnahme einer Uhr ein. Die Zeiger stehen auf 18 Uhr. Lass die Kamera auf den Minutenzeiger zufahren.“

Codex kann im selben Arbeitsordner die Datei [storyboard/board.json](storyboard/board.json) und [storyboard/images](storyboard/images/) bearbeiten. Es gibt keine integrierte Chatverbindung. Das Programm lädt externe Änderungen etwa alle 1,2 Sekunden, sobald die Bearbeitung oder Wiedergabe ruht. Bei gleichzeitigen Änderungen zeigt es eine Konfliktmeldung. Die gewählte Fassung bleibt aktiv, die andere ist in dieser Sitzung über „Rückgängig“ erreichbar.

### Datenformat

- `columns` enthält die sichtbaren optionalen Spalten aus [src/columns.ts](src/columns.ts). Fehlt das Feld bei einem älteren Projekt, sind Handlung, Regie und Ton sichtbar. Bei vorhandener Musikspur kommen Musikspur und Lyrics hinzu. `track.file` verweist auf die lokale Kopie in `storyboard/audio/`, `track.label` enthält den Originalnamen.

- `track.markers` enthält optional aufsteigende, eindeutige Sekundenwerte in Hundertsteln ab Liedanfang. `scene.videoOffset` verschiebt den In-Punkt eines geteilten Hauptvideos relativ zur ursprünglichen Videomarke in Sekunden.
- Die Reihenfolge in `scenes` bestimmt die Schnittfolge. Vorhandene IDs beibehalten, neue IDs eindeutig wählen. Alle Felder einer Szene erhalten. Neue Bildversionen unter eigenem Dateinamen mit Endung .webp, .png, .jpg oder .jpeg in `images/` ablegen und erst dann `image` aktualisieren. Nur Buchstaben aus ASCII, Ziffern, Punkt, Bindestrich und Unterstrich verwenden.
- `offset` ist der erste Start in Sekunden, `duration` die Szenendauer. Für spätere Startzeiten die vorherige Dauer anpassen. Hundertstelsekunden sind die kleinste Einheit. Im Projektexport enthält `timeline` die ausgerechneten Start- und Endzeiten.
- `marks` enthält Vektoren im Koordinatensystem 1280 × 720, Ursprung oben links. `a` und `b` sind Punktpaare [x,y], `color` hat das Format #rrggbb, `width` ist die Strichstärke. Die Typen `arrow`, `start` und `zoom` bestimmen die Kamerabewegung, `camera` ist die beschreibende Kurzform. Entweder ein Schwenkpfeil oder je höchstens ein Start- und Zielrahmen im Format 16:9. Für `pen` die Punktliste `points`, für `text` die Beschriftung `text` ergänzen. `note` ist ein reiner Hinweispfeil.
- `gallery` ist eine optionale Liste mit `id`, `title` und `image` pro Kachel. Bei einem Videobild enthält `video` den Dateinamen `file`, die Dateigröße `bytes`, die Bildnummer `frame` ab 1 und den Zeitstempel `timeUs` in Mikrosekunden. `relative`, `chapter` und `chapterTitle` sind optional. Bilder liegen wie die Szenenbilder in `images/`.
- `split`, `pip` und `mask` sind weitere Vektortypen mit `layer`. Als Quelle dient `layer.source` mit einer Szenen-ID oder `layer.image` mit einem Bilddateinamen. Eine Maske benötigt mindestens drei Punkte in `points`. Das optionale Feld `rings` enthält weitere geschlossene Punktlisten für Löcher oder getrennte Teilflächen nach der Gerade-Ungerade-Regel. `layer.travel` enthält Anfang und Ende des Bewegungspfeils. Die Reihenfolge in `marks` bestimmt die Schichtung von hinten nach vorn.
- `cameraCue` und `layer` speichern `from` und `to` als Anteile der Szenendauer zwischen 0 und 1. Weitere Felder und die zulässigen Bewegungskurven stehen in [src/effects.ts](src/effects.ts).
- `transition` verwendet einen Namen aus [src/motion.ts](src/motion.ts). Neben Schnitt und Überblendung gibt es Schwarz-, Weiß-, Wisch-, Diagonal- und Irisblenden sowie Schieben nach links und rechts. `transitionDuration` gibt die Dauer in Sekunden am Ende der Szene an.
- Vor Änderungen die aktuelle Datei neu lesen und den Stand vor dem Ersetzen vergleichen. Die App verwendet beim Speichern eine kurzlebige Sperre `storyboard/.lock` und ersetzt die Datei atomar.

## Auf einem weiteren Rechner

Git überträgt die eingecheckten Stände. Das lokale Speichern allein synchronisiert keine Rechner. Alternativ eine exportierte Projektdatei übertragen.

Zum Bauen aus dem Quellcode braucht man Node.js 22.12 oder neuer, Rust und die Systembibliotheken für Tauri 2. Unter Linux gehören WebKitGTK 4.1 und ALSA mit Entwicklungsdateien dazu. Für den Videoimport müssen `ffmpeg` und `ffprobe` im Suchpfad liegen. Für Opus und WMA wird FFmpeg im Suchpfad benötigt. Frameboard verwendet FFmpeg auch für die Zeitkorrektur bei M4A und für zusätzliche Codecs in der Browseransicht. Die Desktop-App kann gängige M4A-Dateien auch mit ihrem eingebauten Decoder lesen.

```sh
npm ci
npm run tauri build -- --no-bundle
./src-tauri/target/release/frameboard
```

Beim direkten Start der Desktop-App liegt das Board pro Benutzer unter `%LOCALAPPDATA%\de.amv.frameboard\storyboard` bzw. `$XDG_DATA_HOME/de.amv.frameboard/storyboard` (normalerweise `~/.local/share/de.amv.frameboard/storyboard`). Beim ersten Start wird aus dem mitgelieferten Beispiel eine Arbeitskopie angelegt. Die Umgebungsvariable `FRAMEBOARD_DIR` kann auf einen anderen Ordner mit `board.json` und `images/` zeigen. Der Start über [Frameboard.sh](Frameboard.sh) wählt automatisch das Board neben dem Skript.

Für die Entwicklung entweder `npm run desktop` oder `npm run dev` verwenden. Der Browsermodus nutzt den lokalen Vite-Server mit demselben Datenformat. Die Schriften Kalam, Caveat, IBM Plex Mono, Inter, [Klee One](public/licenses/Klee-One.txt) und die Material Icons werden mit der App ausgeliefert.

```sh
npm run build
npx playwright install chromium
npm test
npm run test:composition
npm run test:crop
npm run test:video
npm run test:music
npm run test:rhythm
npm run test:languages
cargo test --manifest-path src-tauri/Cargo.toml --release -- --include-ignored
```

Für den Ebenentest `node tests/layers.mjs` ausführen. Er erzeugt das zweite Beispielprojekt, importiert es und prüft Umbenennen, Sichtbarkeit, Sperre, Sortierung, Eigenschaften, Speichern und Wiedergabe. Die [Bauanleitung für die ZIPs](tools/release/BUILD.md) beschreibt die plattformabhängigen Artefakte und das Handbuch.

Die Tests laufen auf einer temporären Kopie des Storyboards. Die Audiotests erzeugen kurze Beispieldateien in unterschiedlichen Formaten mit FFmpeg. Mit `CHROMIUM` kann der Pfad zu einem vorhandenen Chromium übergeben werden.

[Herkunft und Prompts der Beispielskizzen](docs/Bildprompts.md)
