# Wie speichert Frameboard ein Storyboard?

[English](File-format.md) · **Deutsch** · [Dokumentation](README.md)

Frameboard speichert das aktuelle Storyboard in `board.json`. Unter Windows liegt die Datei normalerweise in `%LOCALAPPDATA%\de.amv.frameboard\storyboard`, unter Linux in `$XDG_DATA_HOME/de.amv.frameboard/storyboard`. Wenn `XDG_DATA_HOME` nicht gesetzt ist, verwendet Frameboard `~/.local/share/de.amv.frameboard/storyboard`.

Für den laufenden Editor mit offenem Entwurf gibt es zusätzlich die [lokale API mit Skill](../API.de.md). Beende den Entwurf und schalte die API aus, bevor du direkt an der Datei arbeitest.

## Wie bearbeite ich die Datei mit einem anderen Programm?

Wenn du die Datei mit einem Skript oder einem Werkzeug wie Codex bearbeitest, müssen beide Programme denselben Arbeitsordner verwenden. Eine Chatverbindung ist dafür nicht eingebaut. Frameboard prüft etwa alle 1,2 Sekunden, ob sich die Datei geändert hat. Während der Bearbeitung oder Wiedergabe wartet es mit dem Laden.

Lies vor jeder Änderung die aktuelle Datei ein und prüfe vor dem Ersetzen, ob sie sich inzwischen geändert hat. Frameboard legt beim Speichern kurzzeitig die Sperrdatei `.lock` an und ersetzt die Projektdatei in einem Schritt. Bei einem Konflikt kannst du in der App eine Fassung auswählen und die andere während der Sitzung mit „Rückgängig“ wieder aufrufen.

## Wie ordnet Frameboard den Szenen Bilder und Musik zu?

Die Reihenfolge der Einträge in `scenes` bestimmt die Reihenfolge der Szenen. Behalte vorhandene IDs und Felder bei und vergib für jede neue Szene eine eindeutige ID. Lege neue Bilder zuerst in `images/` ab und ändere anschließend den Verweis in `image`. Verwende für jede Version einen eigenen Dateinamen mit der Endung .webp, .png, .jpg oder .jpeg. Der Name darf nur ASCII-Buchstaben, Ziffern, Punkte, Bindestriche und Unterstriche enthalten.

Das Feld `columns` enthält die sichtbaren optionalen [Spalten](../src/project/columns.ts). Fehlt das Feld, zeigt die App Handlung, Regie und Ton an. Wenn Musik vorhanden ist, kommen die Musikspur und der Liedtext hinzu.

Der Eintrag `track.file` verweist auf die Kopie in `audio/`. In `track.label` steht der ursprüngliche Dateiname. Die optionale Liste `track.markers` enthält die Zeitpunkte der Taktmarken in Sekunden ab Liedbeginn. Die Werte steigen an, haben höchstens zwei Nachkommastellen und kommen jeweils nur einmal vor.

Die optionale Liste `gallery` enthält für jede Kachel die Felder `id`, `title` und `image`. Bei einem Videobild enthält `video` den Dateinamen `file`, die Dateigröße `bytes`, die Bildnummer `frame` ab 1 und den Zeitstempel `timeUs` in Mikrosekunden. Die Felder `relative`, `chapter` und `chapterTitle` sind optional.

## Wie lege ich die Zeiten und Übergänge fest?

Der Wert `offset` gibt den Beginn der ersten Szene in Sekunden an. Jede Szene hat eine Dauer `duration`. Wenn du den Beginn einer späteren Szene verschieben willst, ändere die Dauer ihrer Vorgängerin. Die kleinste Einheit ist eine Hundertstelsekunde. Beim Projektexport enthält `timeline` die berechneten Start- und Endzeiten. Bei einem geteilten Hauptvideo gibt `scene.videoOffset` an, wie viele Sekunden nach der ursprünglichen Videomarke der Ausschnitt beginnt.

Das Feld `transition` enthält einen [Übergang](../src/project/timeline/motion.ts). Der Wert `transitionDuration` gibt an, wie viele Sekunden die Blende am Ende der Szene dauert.

## Wie beschreibt Frameboard Zeichnungen und Ebenen?

Jedes Zeichenobjekt in `marks` hat eine projektweit eindeutige `id`. Behalte sie bei Änderungen und beim Verschieben bei und vergib für echte Kopien neue IDs. Bei älteren Dateien ergänzt Frameboard fehlende oder doppelte IDs im Arbeitsspeicher. Sie werden bei der nächsten Projektänderung mitgespeichert. Die separate `layer.orderId` für die Ebenenreihenfolge bleibt erhalten.

Die Elemente in `marks` liegen auf einer Fläche von 1280 × 720 Einheiten. Der Ursprung liegt oben links. Die Punkte `a` und `b` enthalten jeweils die Koordinaten `[x, y]`. Die Farbe `color` hat das Format `#rrggbb`. Die Strichstärke steht in `width`.

Für einen Schwenk verwendest du einen Pfeil vom Typ `arrow`. Für eine Kamerafahrt kannst du je einen Start- und Zielrahmen vom Typ `start` und `zoom` im Format 16:9 angeben. Das Feld `camera` beschreibt die Bewegung in Kurzform. Eine Freihandlinie vom Typ `pen` braucht eine Punktliste in `points`. Bei einer Beschriftung vom Typ `text` steht der Inhalt in `text`. Ein Pfeil vom Typ `note` dient nur als Hinweis.

Die Typen `split`, `pip` und `mask` enthalten ein Objekt namens `layer`. Als Quelle dient entweder eine Szenen-ID in `layer.source` oder ein Dateiname in `layer.image`. Eine Maske braucht mindestens drei Punkte in `points`. Weitere geschlossene Punktlisten in `rings` beschreiben Löcher oder getrennte Teilflächen nach der Gerade-Ungerade-Regel. Anfang und Ende des Bewegungspfeils stehen in `layer.travel`. Die Reihenfolge in `marks` bestimmt, welche Ebenen von hinten nach vorn übereinanderliegen.

In `cameraCue` und `layer` geben `from` und `to` den Anfang und das Ende als Anteile zwischen 0 und 1 an. Die [Definitionen der Effekte](../src/project/layers/effects.ts) beschreiben die weiteren Felder und die zulässigen Bewegungskurven.
