"""German handbook. Keys are stable link targets, independent of page order."""

chapters = []


def chapter(name):
    chapters.append((name, []))


def page(key, title, intro, *blocks):
    chapters[-1][1].append((key, title, intro, blocks[:-1], blocks[-1]))


def fig(name, h, caption, crop=None, points=()):
    return (
        "figure",
        [(name, crop)] if isinstance(name, str) else name,
        h,
        caption,
        points,
    )


def aside(name, w, h, *blocks, crop=None):
    return ("aside", name, w, h, crop, blocks)


def wide(title, text):
    return ("wide", title, text)


def rows(*items):
    return ("rows", *items)


def diagram(title, rows, ticks):
    return ("scheme", title, rows, ticks)


def links(*items):
    return ("cross", *items)


def tip(title, text, key=None):
    return title, text, key


chapter("Storyboard-Ansicht")
page(
    "scenes",
    "Storyboard und Szenenzeilen",
    "Das Storyboard zeigt den Film von oben nach unten. Jede Zeile steht für eine Szene. Die Reihenfolge und die Dauer der Zeilen bestimmen die Schnittzeiten.",
    fig(
        [("blatt", (0, 0, 1, 0.62))], 212,
        "1  Szenenmenü      2  Regiehinweise      3  Dauer      4  Vorschau",
        points=[(0.052, 0.434), (0.621, 0.575), (0.846, 0.434), (0.853, 0.112)],
    ),
    rows(
        (
            "Szenenzeile",
            "Ein Klick in die Zeile wählt die Szene für das Menüband. Die farbig hinterlegte Nummer kennzeichnet die Auswahl. Die rote Nummer öffnet das Szenenmenü.",
        ),
        (
            "Szenenbild",
            "Ein Klick öffnet den Bildeditor. Das Kontextmenü am Bild enthält Befehle für die Bildquelle, den Ausschnitt und die Erweiterung in benachbarte Szenen.",
        ),
        (
            "Text und Zeit",
            "Titel und Anweisungen sind direkt auf dem Blatt editierbar. Die Zeitmarke im Bild bezeichnet den Anfang, die Spalte „Dauer“ die Länge der Einstellung.",
        ),
        (
            "Rechter Rand",
            "Die Miniaturen dienen als Sprungziele. Bei langen Storyboards ergänzt ein schmaler Streifen die Übersicht über die gesamte Szenenfolge.",
        ),
    ),
    links(
        ("Szenen einfügen, verschieben und entfernen", "sceneMenu"),
        ("Startzeiten, Dauer und schwarzer Vorlauf", "times"),
    ),
    tip(
        "Ansichten und Menüband",
        "„Konzeptgalerie“ und „Vorschau“ stehen in der Kopfzeile. Strg + F1 ersetzt die Kopfzeile durch das Menüband. Beide Schaltflächen bleiben rechts neben den Reitern erreichbar.",
        "interface",
    ),
)

page(
    "sceneMenu",
    "Szenenmenü und Reihenfolge",
    "Das Szenenmenü gilt für die gesamte Zeile. Es öffnet sich über die rote Nummer, per Rechtsklick in die Zeile oder durch langes Drücken.",
    fig(
        [("blatt", (0, 0.176, 1, 0.675))], 171,
        "Die rote Nummer gehört zur ganzen Szene. Die Zeitmarke in der Skizze bestimmt ihren Beginn.",
    ),
    rows(
        (
            "Einfügen",
            "„Darüber einfügen“ und „Darunter einfügen“ beziehen sich auf die gewählte Zeile. „Szene hinzufügen“ hängt eine leere Szene an das Ende des Storyboards.",
        ),
        (
            "Duplizieren",
            "Die Kopie lässt sich unabhängig bearbeiten. Für ein Motiv, das durch mehrere Szenen hindurch sichtbar bleibt, eignet sich eine gemeinsame Bildspur.",
        ),
        (
            "Verschieben",
            "Die rote Nummer lässt sich an eine neue Position ziehen. „Nach oben“ und „Nach unten“ versetzen die Szene jeweils um eine Zeile. Frameboard berechnet Nummern und Startzeiten neu.",
        ),
        (
            "Ab hier abspielen",
            "Die Vorschau beginnt am Anfang der gewählten Szene. Für die Beurteilung des eingehenden Übergangs ist die vorherige Zeile der passende Startpunkt.",
        ),
        (
            "Szene löschen",
            "Entfernt die Einstellung. Bei verknüpften Ebenen zeigt die Rückfrage, welche Bildspuren betroffen sind. Strg + Z macht Änderungen auf dem Blatt rückgängig.",
        ),
    ),
    wide(
        "Was zur Szene gehört",
        "Bild, Anweisungen, Lyrics, Dauer und ausgehender Übergang wechseln mit der Zeile ihre Position. Taktmarken behalten ihre Zeit in der Musik.",
    ),
    tip(
        "Gemeinsame Motive",
        "Eine durchgehende Bildspur verbindet mehrere Zeilen. Beim Umsortieren kann sich ändern, welche Szenen innerhalb der Spur liegen.",
        "spans",
    ),
)

page(
    "times",
    "Startzeit und Dauer",
    "Die Zeitmarke im Bild zählt ab Projektbeginn. Szenen folgen lückenlos aufeinander. Ein neuer Start verändert die Dauer der vorherigen Szene.",
    rows(
        (
            "Dauer",
            "Bestimmt die Länge der aktuellen Szene. Ihr Anfang bleibt gleich. Alle folgenden Szenen beginnen entsprechend früher oder später.",
        ),
        (
            "Erste Startzeit",
            "0,00 bedeutet sofortiger Bildbeginn. Ein positiver Wert erzeugt schwarzen Vorlauf. Die Musik setzt bereits bei Projektzeit null ein.",
        ),
        (
            "Weitere Startzeiten",
            "Ein neuer Start muss nach dem vorigen liegen. Die vorherige Szene wird kürzer oder länger. Die Länge der gewählten Szene bleibt erhalten.",
        ),
        (
            "Zahlenformat",
            "3,48 und 00:03.48 entsprechen 3,48 Sekunden. Die Auflösung beträgt eine Hundertstelsekunde. Eine Szene kann 0,01 bis 86.400 Sekunden dauern.",
        ),
    ),
    diagram(
        "Beispiel mit drei Szenen und einem vorgezogenen Schnitt",
        [
            (
                "Vorher",
                [
                    (0, 5 / 12, "01  ·  5 s", 0),
                    (5 / 12, 0.75, "02  ·  4 s", 1),
                    (0.75, 1, "03  ·  3 s", 3),
                ],
            ),
            (
                "Neuer Start",
                [
                    (0, 4 / 12, "01  ·  4 s", 0),
                    (4 / 12, 8 / 12, "02  ·  4 s", 1),
                    (8 / 12, 11 / 12, "03  ·  3 s", 3),
                ],
            ),
        ],
        [
            (0, "0 s"),
            (4 / 12, "4 s"),
            (5 / 12, "5 s"),
            (8 / 12, "8 s"),
            (0.75, "9 s"),
            (1, "12 s"),
        ],
    ),
    wide(
        "Auswirkung auf spätere Schnitte",
        "Im Diagramm wandert der Beginn von Szene 02 von Sekunde 5 auf 4. Szene 03 beginnt dadurch bei 8. Soll sie bei 9 bleiben, muss Szene 02 fünf Sekunden dauern.",
    ),
    wide(
        "Zeit innerhalb einer Szene",
        "Kamerafahrten und lokale Ebenen beziehen sich auf die Szenendauer. Gemeinsame Ebenen beziehen sich auf die ganze Bildspur. Bei einer Längenänderung verschieben sich die Einsätze proportional.",
    ),
    tip(
        "Projektzeit und Quellzeit",
        "Die Videomarke bestimmt das erste Bild aus der Quelldatei. Die Startzeit bestimmt seinen Einsatz im Storyboard. Ein Verschieben der Szene lässt die Videomarke unverändert.",
        "mark",
    ),
)

page(
    "notes",
    "Spalten und Textfelder",
    "Die Spalten bestimmen, welche Angaben neben den Bildern sichtbar sind. Die Auswahl gehört zum Storyboard und bleibt beim Projekttransfer erhalten.",
    aside(
        "spalten", 132, 319,
        (
            "Spaltenauswahl",
            "Ein Rechtsklick auf einen Spaltentitel öffnet die Auswahl. „Spalten“ steht im Reiter „Storyboard“ oder im Menü „Frameboard“. „Zurücksetzen“ zeigt Handlung, Regie und Ton.",
        ),
        (
            "Texteingabe",
            "Titel und Textfelder lassen sich direkt anklicken. Die Zeilenhöhe passt sich längeren Texten an. Innerhalb des Felds beziehen sich die üblichen Tastenkürzel auf den Text.",
        ),
        (
            "Ton und Lyrics",
            "Musiknotizen und Dialog können im Tonfeld oder in eigenen Spalten stehen. „Lyrics“ enthält den Text zur jeweiligen Szene. Die Musikspur zeigt die Wellenform der geladenen Datei.",
        ),
    ),
    rows(
        (
            "Handlung und Regie",
            "Handlung beschreibt das sichtbare Geschehen. Regie enthält unter anderem Einstellungsgröße, Blickrichtung und Bildaufbau.",
        ),
        (
            "Figuren und Licht",
            "„Mimik & Verhalten“ erfasst Gesten und Gesichtsausdruck. „Stimmung“ beschreibt die Atmosphäre, „Licht“ die Beleuchtung.",
        ),
        (
            "Effekte und Ton",
            "Einträge dienen als Produktionshinweise. Die Vorschau spielt die geladene Musik und zeigt die im Bildeditor angelegten Bewegungen.",
        ),
    ),
    tip(
        "Ausgeblendete Spalten",
        "Ausblenden erhält die vorhandenen Einträge. Das Storyboard-PDF enthält auch ausgefüllte Hinweise aus ausgeblendeten Spalten.",
        "share",
    ),
)

page(
    "rail",
    "Szenenübersicht am rechten Rand",
    "Die Miniaturen am rechten Rand verbinden die Navigation mit einer Vorschau der Bildkomposition. Die Übersicht folgt der Reihenfolge auf dem Blatt.",
    aside(
        "leiste", 233, 294,
        (
            "Vorschau",
            "Unter dem Mauszeiger vergrößert sich die Miniatur. Die Vorschau zeigt Motiv, Nummer, Titel, Beginn und Dauer. Bei ähnlichen Motiven unterscheiden sich die Einträge oft nur in der Zeitangabe.",
        ),
        (
            "Sprungziel",
            "Ein Klick auf die Miniatur bringt die Zeile ins Blickfeld und setzt die geladene Musik an den Szenenanfang. Die Leertaste startet die Wiedergabe.",
        ),
        (
            "Szenennummer",
            "Das Zahlenfeld oben erlaubt einen direkten Sprung. Die Eingabetaste bestätigt die Szenennummer.",
        ),
        crop=(0.61, 0, 1, 1),
    ),
    rows(
        (
            "Lange Storyboards",
            "Bei vielen Szenen bildet ein zusätzlicher Streifen ganz rechts die gesamte Folge ab. Ein Klick oder Ziehen auf diesem Streifen wechselt den sichtbaren Bereich.",
        ),
        (
            "Mausrad",
            "Über den Miniaturen blättert das Mausrad durch die Szenen. Das erleichtert die Feinauswahl nach einem größeren Sprung.",
        ),
        (
            "Tastatur",
            "Pfeiltasten und Bild auf oder ab wechseln die Vorschau. Pos1 und Ende führen an die Ränder. Die Eingabetaste springt zur ausgewählten Zeile.",
        ),
    ),
    tip(
        "Wiederkehrende Bilder",
        "Bei einem durchgehenden Hintergrund kann nur das kleine Bildfenster wechseln. Die Balken der Spalte „Bildspuren“ zeigen die Dauer jedes beteiligten Bildes.",
        "spans",
    ),
)

page(
    "spans",
    "Bildspuren über mehrere Szenen",
    "Eine Bildspur hält ein Motiv über mehrere Schnitte hinweg sichtbar. Die Spalte „Bildspuren“ erscheint, sobald sich mindestens eine Ebene über mehrere Zeilen erstreckt.",
    aside(
        "spuren", 203, 266,
        (
            "Balken lesen",
            "Ein durchgehender Farbbalken steht für dieselbe Ebene. Kurze Balken bezeichnen Bilder einzelner Szenen. Die Spalte lässt sich über den Spaltenkopf ausblenden.",
        ),
        (
            "Bereich festlegen",
            "„In die nächste Szene erweitern“ oder „In die vorige Szene erweitern“ im Kontextmenü des Bilds erzeugt die Verbindung. Ziehen am Balken verlängert oder verkürzt den Bereich. Esc verwirft den Zug.",
        ),
        crop=(0.023, 0.137, 0.365, 0.797),
    ),
    rows(
        (
            "Eigenschaften",
            "Ein Klick auf den Balken öffnet den Dialog. „Bildquelle“, „Bis einschließlich Szene“ und die Position bestimmen den gemeinsamen Bereich. Bis zu drei Vorschaubilder zeigen das Ergebnis.",
        ),
        (
            "Bild im Bild",
            "Bei „Szenen im Fenster, Bildquelle als Hintergrund“ bleibt die Quelle groß. Ohne diese Option bleibt die gemeinsame Quelle im kleinen Fenster vor wechselnden Szenenbildern.",
        ),
        (
            "Änderungen",
            "Die erste Zeile der Spur enthält die gemeinsame Ebene. Änderungen an der Quelle gelten im gesamten Bereich. Neu eingefügte Zeilen zwischen Anfang und Ende gehören zur Spur.",
        ),
        (
            "Entfernen",
            "Der Papierkorb entfernt die gesamte Ebene. Sobald alle Ebenen nur noch eine Szene umfassen, verschwindet die Spalte wieder.",
        ),
    ),
    tip(
        "Verknüpfte Ebene im Bildeditor",
        "Das Kettensymbol kennzeichnet eine gemeinsame Ebene. Bei offener Ebenenliste lässt sich ihr Fenster auch in einer Folgeszene verschieben. „Skizze bearbeiten“ führt zur ersten Szene.",
        "manage",
    ),
)

chapter("Galerie-Ansicht")
page(
    "gallery",
    "Konzeptgalerie und Bildauswahl",
    "„Konzeptgalerie“ wechselt vom Storyboard zur Bildsammlung des aktiven Projekts. Kacheln enthalten importierte Bilder, Videoframes oder Standbilder aus Szenen.",
    fig(
        [("galerie", (0, 0.17, 1, 0.801))], 215,
        "Die Galerie ordnet Bilder in Viererreihen an. Jede Kachel hat einen eigenen Titel.",
    ),
    rows(
        (
            "Hinzufügen",
            "„Bilder hinzufügen“, Ziehen in die Ablagefläche oder Einfügen aus der Zwischenablage übernimmt Bilder. Unterstützt werden PNG, JPEG und WebP bis 20 MB je Datei.",
        ),
        (
            "Auswahl",
            "Der Kreis an der Kachel wählt das Motiv für das Menüband. Der Titel unter dem Bild ist direkt editierbar und erleichtert die spätere Auswahl als Quelle.",
        ),
        (
            "Großansicht",
            "Ein Klick aufs Bild öffnet die Vergrößerung. Die Pfeiltasten wechseln das Motiv. Esc oder ein weiterer Klick schließt die Ansicht.",
        ),
        (
            "Verwendung",
            "Per Rechtsklick hängt „Als neue Szene einfügen“ eine Zeile an. „In Szene einsetzen“ ersetzt das Szenenbild der gewählten Zeile. Notizen und Ebenen bleiben erhalten.",
        ),
        (
            "Entfernen",
            "„Aus Galerie entfernen“ löscht die Kachel aus der Sammlung. Bereits eingesetzte Bilder bleiben im Storyboard.",
        ),
    ),
    tip(
        "Galerielasche im Bildeditor",
        "Die gelbe Lasche zeigt die neuesten Bilder oben. Ein Klick wechselt das Szenenbild. Der Rechtsklick bietet eine neue Ebene, etwa ein Bild im Bild oder eine Freistellung.",
        "layers",
    ),
)

page(
    "import",
    "Videoimport und Titelauswahl",
    "Die Videoansicht öffnet sich über „Video importieren“ in der Konzeptgalerie. Sie zeigt die Quelle, den Filmstreifen und die Zeitachse der ausgewählten Datei.",
    fig(
        [("video", "fit")], 262,
        "Kapitelmenü und Dreiecke auf der Zeitleiste verweisen auf dieselben Kapitelanfänge.",
    ),
    rows(
        (
            "Einzeldatei",
            "Das große Vorschaubild und der Filmstreifen erscheinen, sobald die benötigten Bildzeiten vorliegen. Das erste Einlesen kann bei großen Dateien auf einem Netzlaufwerk länger dauern.",
        ),
        (
            "Ordner",
            "Das Ordnersymbol öffnet eine Sammlung. Bei mehreren Videos filtert die Suche nach Dateinamen oder Unterordner. Das Ordnersymbol oben links führt zurück zur Titelliste.",
        ),
        (
            "Kapitel",
            "Die Auswahl zeigt Nummer, Titel und Startzeit. Ein Klick springt zum ersten Bild ab der Marke. Bild auf und Bild ab wechseln das Kapitel. Beim Spulen folgt die Anzeige dem aktuellen Kapitel.",
        ),
        (
            "Ohne Kapitel",
            "Zeitleiste, Filmstreifen und Eingabefelder bleiben auch bei Quellen ohne eingebettete Kapitel verfügbar.",
        ),
    ),
    tip(
        "Netzlaufwerke",
        "Frameboard liest Dateien über das Dateisystem. Für Medien auf einem NAS muss die Freigabe als Ordner erreichbar sein. Eine Adresse der Medienserver-Webseite genügt dafür nicht.",
        "errors",
    ),
)

page(
    "mark",
    "Einzelbilder und Videomarken",
    "Eine Videomarke verbindet ein Standbild in der Galerie mit der Position im Original. Die Videoansicht verwendet die tatsächlichen Bildzeiten der Quelle.",
    fig(
        [("video", (0, 0.717, 1, 1))], 96,
        "Zeitleiste und Filmstreifen. Die Bildzählung beginnt bei 1, die Zeitmessung bei 0.",
    ),
    rows(
        (
            "Position",
            "Klick oder Ziehen auf der Zeitleiste hält die Wiedergabe an und versetzt den Abspielkopf. Ein Klick auf eine Miniatur wählt das zugehörige Bild.",
        ),
        (
            "Wiedergabe",
            "K oder ein Klick auf das große Bild startet und pausiert die Quelle mit der ersten verfügbaren Tonspur. Die Musik des Storyboards bleibt unberührt.",
        ),
        (
            "Einzelbild",
            "Mausrad oder Pfeiltasten links und rechts wechseln ein Bild. Mit Umschalt beträgt der Schritt zehn Bilder. Pos1 und Ende springen an die Ränder.",
        ),
        (
            "Direkteingabe",
            "Zeit oder Bildnummer und Eingabetaste führen zur angegebenen Position. Bei variabler Bildrate können benachbarte Bilder unterschiedlich lange dauern.",
        ),
    ),
    aside(
        "video-karte", 172, 152,
        (
            "In Galerie übernehmen",
            "Leertaste oder die gleichnamige Schaltfläche speichert das aktuelle Bild als PNG in Originalauflösung. Das Video bleibt für weitere Aufnahmen geöffnet. Esc führt zur Galerie zurück.",
        ),
    ),
    tip(
        "Filmklappe an der Kachel",
        "Der Hinweis zeigt Dateiname, Bildnummer, Zeit und gegebenenfalls Kapitel und Unterordner. Die Angaben bleiben auch nach einer Umbenennung der Kachel erhalten.",
        "four",
    ),
)

page(
    "four",
    "Videoquellen im Projekt",
    "Einzelbilder gehören zum Projekt. Videodateien bleiben extern. Jede Ebene kann auf eine andere Stelle oder einen anderen Film verweisen.",
    fig(
        [("vier-frames", None)], 232,
        "Zwei Freistellungen und zwei Bildfenster verwenden vier eigenständige Videomarken.",
    ),
    rows(
        (
            "Quelle finden",
            "„Im Quellvideo finden …“ im Kontextmenü einer Videokachel öffnet die Dateiauswahl. Frameboard vergleicht Dateiname und Größe und springt im Original zur gespeicherten Bildnummer.",
        ),
        (
            "Standbild",
            "Die Galerie und das Storyboard verwenden die gespeicherte Zeichnung oder Aufnahme. Auch ohne Zugriff auf das Video lassen sich Bildausschnitt und Platzierung bearbeiten.",
        ),
        (
            "Originalwiedergabe",
            "In der Filmvorschau startet der Quellclip an der Marke. Jede sichtbare Videoebene besitzt ihren eigenen Einsatz und folgt ihrem Zeitfenster.",
        ),
        (
            "Schnittexport",
            "Die Schnittliste führt getrennte Verwendungen einer Quelle einzeln auf. Auch mehrere Ausschnitte desselben Films können eigene Ausgabedateien erzeugen.",
        ),
    ),
    tip(
        "Weitergabe",
        "Die Projektdatei enthält die Standbilder und die Verweise auf die Originale. Für bewegte Vorschau und Clipausgabe müssen die unveränderten Videos zusätzlich verfügbar sein.",
        "originals",
    ),
)

chapter("Audio-Marker-Ansicht")
page(
    "rhythm",
    "Wellenform und Taktmarken",
    "„Rhythmus“ neben der geladenen Musikspur öffnet die Audio-Marker-Ansicht. Oben steht die Übersicht des Lieds, darunter der vergrößerte Ausschnitt mit den zugehörigen Szenen.",
    fig(
        [("rhythmus", (0, 0.12, 1, 0.9))], 229,
        "Wellenform und Szenenzeile teilen dieselbe Zeitachse. Eine Marke kann auch mitten in einer Szene liegen.",
    ),
    rows(
        (
            "Zoom und Ausschnitt",
            "Das Mausrad zoomt am Zeiger. Ziehen mit links auf freier Fläche, Ziehen in der Übersicht oder Umschalt + Mausrad verschiebt den Ausschnitt. „Ganzes Lied“ zeigt die gesamte Spur.",
        ),
        (
            "Abspielkopf",
            "Rechtsklick setzt die Hörposition. Die Leertaste startet oder pausiert. Das Verschieben der Ansicht erzeugt keine Marke.",
        ),
        (
            "M · Marke setzen",
            "Während der Wiedergabe gilt die gehörte Position. In der Pause gilt die Mausposition über der Welle, außerhalb der Welle der Abspielkopf.",
        ),
        (
            "Marke verschieben",
            "Ein Klick wählt eine vorhandene Marke. Ziehen versetzt sie. Esc bricht den Zug ab. Entf oder Rücktaste entfernt die Auswahl aus der Markenliste.",
        ),
        (
            "R · Probehören",
            "Spielt den Bereich von 0,75 Sekunden vor bis 0,75 Sekunden nach der Zeigerposition. Außerhalb der Welle gilt die Auswahl, sonst der Abspielkopf.",
        ),
    ),
    tip(
        "Feinkorrektur",
        "Pfeil links und rechts bewegen die Auswahl um 0,01 Sekunden, mit Umschalt um 0,10 Sekunden. Ohne ausgewählte Marke bewegen sie den Abspielkopf. Ein Schnittbefehl überträgt das Timing auf das Board.",
        "cuts",
    ),
)

page(
    "music",
    "Musikspur und Lyrics",
    "„Musikspur laden …“ steht im Reiter „Musikspur“ oder im Menü „Frameboard“. Auch das Ziehen einer Audiodatei aufs Blatt blendet beim ersten Laden „Musikspur“ und „Lyrics“ ein.",
    fig(
        [("musik", (0.05, 0.18, 0.95, 0.72))], 203,
        "Der obere Regler zeigt die Liedposition. Die rote Linie im Blatt markiert dieselbe Zeit innerhalb der Szene.",
    ),
    rows(
        (
            "Zeitdarstellung",
            "Oben läuft die Zeit gleichmäßig über das gesamte Stück. In jeder Zeile läuft sie von oben nach unten. Die halbe Zeilenhöhe entspricht der halben Dauer dieser Szene.",
        ),
        (
            "Wiedergabe im Blatt",
            "Klick oder Ziehen in der Wellenform setzt die Position. Doppelklick spielt ab dort. Bei fokussierter Musikspalte versetzen Pfeil auf und ab die Position um 0,05 Sekunden. Enter startet die Wiedergabe.",
        ),
        (
            "Lyrics",
            "Die Textzeile gehört zur jeweiligen Szene und wandert beim Umsortieren mit. Ein Klick auf den Spurnamen blendet Musikspur und Lyrics wieder ein.",
        ),
        (
            "Spurmenü",
            "Das Menü neben dem Spurnamen enthält Sprung zum Anfang, Ersetzen und Entfernen. Eine neue Audiodatei beginnt ohne die Marken der vorherigen Spur.",
        ),
    ),
    tip(
        "Dateiformate",
        "Unterstützt werden MP3, M4A, AAC, FLAC, WAV, Ogg Vorbis, Opus, AIFF und WMA bis 70 MB. Beim Projektexport bleiben Musik und zugehörige Marken zusammen.",
        "save",
    ),
)

page(
    "beats",
    "Tempo und Rhythmusvorschläge",
    "„Rhythmus vorschlagen“ berechnet mögliche Einsätze aus Tempo, Abstand und Bezugspunkt. Die Vorschläge lassen sich anhören und einzeln oder gesammelt als Marken übernehmen.",
    fig(
        [("vorschlag", (0, 0.48, 1, 1))], 177,
        "Die gestrichelten Linien sind unverbindliche Vorschläge. Die Einstellungen stehen unter der Wellenform.",
    ),
    rows(
        (
            "Tempo in BPM",
            "BPM bezeichnet Schläge pro Minute. Das geschätzte Tempo ist editierbar. Bei 120 BPM dauert ein Schlag eine halbe Sekunde.",
        ),
        (
            "Abstand",
            "Zur Wahl stehen jeder Schlag sowie jeder zweite, vierte oder achte Schlag. Bei 120 BPM und jedem vierten Schlag liegen zwei Sekunden zwischen den Rasterpunkten.",
        ),
        (
            "Bezugspunkt",
            "„An Auswahl ausrichten“ verwendet die ausgewählte Marke als Ausgangspunkt. „Automatisch ausrichten“ löst diese Bindung. Nahe Pegelanstiege können die Position leicht verschieben.",
        ),
        (
            "Einzelne Marke",
            "R spielt die Umgebung der Linie. Bei pausierter Wiedergabe übernimmt M den Einsatz unter dem Mauszeiger.",
        ),
        (
            "Mehrere Marken",
            "„Nur an Schnitten“ beschränkt die Vorschläge auf vorhandene Wechsel. „Marken übernehmen“ ergänzt die angezeigte Auswahl. Manuell gesetzte Marken bleiben erhalten.",
        ),
    ),
    tip(
        "Tempoänderungen und leise Akzente",
        "Ein festes Raster kann bei Tempowechseln abweichen. Ein Akkordwechsel muss keine deutliche Pegelspitze erzeugen. Für solche Einsätze stehen manuelle Marken und Probehören zur Verfügung.",
        "rhythm",
    ),
)

page(
    "cuts",
    "Schnittbefehle für Taktmarken",
    "Die drei Schnittbefehle unterscheiden sich darin, ob sie vorhandene Grenzen verschieben, weitere Grenzen einfügen oder die gesamte Szenenfolge ersetzen.",
    fig(
        [("schnitte", (0, 0.68, 1, 1))], 103,
        "Die unteren Befehle zeigen die Auswirkungen für die aktuelle Kombination von Szenen und Marken.",
    ),
    wide(
        "Schnitte ausrichten",
        "Verschiebt vorhandene innere Schnitte zur nächsten geeigneten Marke in höchstens 0,50 Sekunden Entfernung. Szenenzahl und Gesamtlänge bleiben gleich. Weiter entfernte Schnitte behalten ihre Position.",
    ),
    wide(
        "Szenen teilen",
        "Jede Marke im Inneren einer Szene erzeugt eine Grenze. Vorhandene Grenzen bleiben einfach. Die Teile behalten Bild und Notizen. Lyrics und Dialog bleiben im ersten Teil, der ausgehende Übergang im letzten.",
    ),
    wide(
        "Neue Szenen",
        "Ersetzt nach Bestätigung alle Szenen samt Texten und schwarzem Vorlauf. Die neuen leeren Szenen reichen vom Anfang des Lieds über die Marken bis zum Ende. Fünf innere Marken ergeben sechs Szenen. Musik, Marken und Galerie bleiben erhalten.",
    ),
    rows(
        (
            "Rückgängig",
            "Strg + Z nimmt die letzte Änderung zurück. Vor einem vollständigen Neuaufbau sichert „Projekt exportieren“ eine unabhängige Fassung.",
        ),
        (
            "Marken löschen",
            "„Alle Marken löschen“ entfernt die Markierungen. Bereits geänderte Szenen und Schnittzeiten bleiben bestehen.",
        ),
    ),
    tip(
        "Lange Einstellungen",
        "„Schnitte ausrichten“ erlaubt Marken innerhalb einer durchgehenden Einstellung. „Szenen teilen“ setzt auch an diesen Marken Bildgrenzen.",
        "study",
    ),
)

page(
    "study",
    "Schnittzeiten und Bilddauer",
    "Eine Taktmarke bezeichnet einen Zeitpunkt im Lied, eine Szenengrenze einen Wechsel auf dem Blatt. Die Dauer einer Bildspur kann mehrere dieser Grenzen überspannen.",
    diagram(
        "18 Sekunden, fünf Marken und drei Bildwechsel",
        [
            (
                "Szenen",
                [
                    (0, 0.25, "Totale", 0),
                    (0.25, 8.5 / 18, "Blick", 1),
                    (8.5 / 18, 12 / 18, "Ticket", 2),
                    (12 / 18, 1, "Zug", 0),
                ],
            ),
            (
                "Hintergrund",
                [(0, 12 / 18, "Bahnsteig", 3), (12 / 18, 1, "Einfahrt", 1)],
            ),
        ],
        [
            (0, "0"),
            (0.25, "4,5"),
            (8.5 / 18, "8,5"),
            (12 / 18, "12"),
            (14 / 18, "14"),
            (16 / 18, "16"),
            (1, "18 s"),
        ],
    ),
    rows(
        (
            "Akzente ohne Schnitt",
            "Im Diagramm wechseln die Einstellungen bei 4,5, 8,5 und 12 Sekunden. Die Akzente bei 14 und 16 Sekunden liegen in der sechs Sekunden langen Schlusseinstellung.",
        ),
        (
            "Durchgehendes Bild",
            "Der gemeinsame Hintergrund bleibt über zwölf Sekunden sichtbar. Nur die Motive des kleinen Fensters wechseln an den beiden inneren Schnitten.",
        ),
    ),
    aside(
        "bereich", 222, 181,
        (
            "Bildfenster",
            "„Szenen im Fenster, Bildquelle als Hintergrund“ lässt die Szenenbilder vor einem gemeinsamen Hintergrund wechseln. Bei deaktivierter Option bleibt die gemeinsame Quelle im Fenster.",
        ),
        (
            "Zeitbereich",
            "„Bis einschließlich Szene“ bestimmt die letzte Zeile der Bildspur. Die Vorschau im Dialog zeigt die Zusammensetzung für mehrere Szenen.",
        ),
    ),
    tip(
        "Längenänderung",
        "Bei einer Änderung der Szenendauer bewegt sich der Bildwechsel auf der Zeitachse. Die Taktmarke bleibt bei ihrer Liedposition. Die gemeinsame Ebene übernimmt die neue Gesamtdauer der beteiligten Zeilen.",
        "spans",
    ),
)

chapter("Bildeditor")
page(
    "editor",
    "Arbeitsfläche und Entwurf",
    "Ein Klick ins Szenenbild öffnet den Bildeditor. Die Arbeitsfläche zeigt das Szenenbild, die sichtbaren Ebenen und die Regiezeichen. Änderungen bleiben bis zur Bestätigung im Entwurf.",
    fig(
        [("entwurf", (0, 0.54, 1, 1))], 142,
        "Unten rechts liegen die beiden Verlaufspfeile, „Abbrechen“ und „Fertig“.",
    ),
    rows(
        (
            "Auswahl",
            "Ein Klick auf eine Figur, eine Linie oder einen Rahmen wählt das Element. V schaltet den Auswahlmodus um. Entf löscht die entsperrte Auswahl.",
        ),
        (
            "Werkzeuge",
            "Der Rechtsklick öffnet das Menü am Motiv. Das Menüband wechselt mit der Auswahl. Die Laschen rechts öffnen die Galerie und die Ebenenliste.",
        ),
        (
            "Ansicht",
            "Das Mausrad zoomt am Zeiger. Ziehen mit gedrückter Leertaste oder mittlerer Maustaste verschiebt die Arbeitsfläche. 0 zeigt wieder die ganze Fläche. Dieser Zoom bleibt auf den Editor beschränkt.",
        ),
        (
            "Vorschau",
            "R spielt den aktuellen Entwurf mit seinen Bewegungen und Übergängen ab. Esc schließt die Vorschau und kehrt zum Entwurf zurück.",
        ),
        (
            "Verlauf",
            "Die beiden Pfeile unten nehmen einzelne Änderungen zurück oder stellen sie wieder her. Der Entwurf hat einen eigenen Verlauf.",
        ),
        (
            "Abschluss",
            "„Fertig“ oder Strg + S übernimmt lokale und szenenübergreifende Änderungen zusammen. „Abbrechen“ verwirft den Entwurf seit dem Öffnen.",
        ),
    ),
    tip(
        "Esc im Editor",
        "Esc beendet zunächst das aktive Werkzeug oder löst die Auswahl. Es kann auch den Arbeitszoom zurücksetzen. Ohne aktiven Bearbeitungsschritt schließt Esc den Editor und verwirft den Entwurf.",
        "keys",
    ),
)

page(
    "look",
    "Deckkraft, Drehung und Größe",
    "Die Bildwerte gelten für das ausgewählte Motiv. Im Menüband stehen die Regler unter „Ausgewählte Ebene“. Am Szenenbild öffnet ein Rechtsklick „Bild anpassen“.",
    aside(
        "bildwerte", 220, 237,
        (
            "Eingabe und Vorschau",
            "Ziehen am Regler aktualisiert die Vorschau. Das Zahlenfeld daneben erlaubt eine Nachkommastelle. Die Eingabetaste oder Tab übernimmt den Wert. „Übernehmen“ schließt den Bilddialog, „Fertig“ speichert im Editor.",
        ),
        (
            "Deckkraft",
            "0 % macht die Ebene unsichtbar. Bei 100 % bleibt die ursprüngliche Transparenz der Bilddatei erhalten. Bei 34,5 % ist die dahinterliegende Ebene durch das Motiv hindurch sichtbar.",
        ),
    ),
    fig(
        [("bildregler", None)], 92,
        "Menüband einer freigestellten Figur. Die beiden Spiegelknöpfe rechts zeigen die aktive Achse in Grün.",
    ),
    rows(
        (
            "Drehung",
            "Der Winkel von −180° bis 180° dreht das Bild um seine Mitte. Der runde Griff am grünen Auswahlrahmen dreht die Figur direkt im Bild.",
        ),
        (
            "Größe",
            "Bei freigestellten Figuren stehen 100 % für die Ausgangsgröße. Prozentfeld, Regler, Eckgriffe und Alt + Mausrad ändern denselben Wert. Die Kontur begrenzt die Vergrößerung.",
        ),
        (
            "Spiegeln",
            "Der obere Knopf vertauscht links und rechts, der untere oben und unten. Beide Richtungen lassen sich unabhängig schalten.",
        ),
    ),
    tip(
        "Zurücksetzen",
        "Der runde Pfeil im Menüband setzt alle angezeigten Werte zusammen zurück. Strg + Z nimmt die letzte Eingabe oder einen ganzen Reglerzug zurück. Bei einer Bildspur gilt die Änderung für den gesamten Bereich.",
        "spans",
    ),
)

page(
    "crop",
    "Bildquelle, Zuschnitt und Filter",
    "Der Zuschnitt bestimmt den sichtbaren Ausschnitt des Szenenbilds. Er bleibt in der Szene gespeichert. Die ursprüngliche Galerievorlage bleibt erhalten.",
    fig(
        [("bahnsteig-clean", None), ("kanten", None)], 143,
        "Links die Ausgangsskizze, rechts die Kantenzeichnung. Der rote Regiepfeil behält seine Farbe.",
    ),
    rows(
        (
            "Bild einsetzen",
            "Eine Bilddatei lässt sich in den Editor ziehen oder über Strg + V einfügen. In der Galerielasche ersetzt ein Linksklick auf eine Kachel das Szenenbild.",
        ),
        (
            "Rahmen ausfüllen",
            "Der mittige Ausschnitt füllt die gesamte Fläche. Je nach Seitenverhältnis entfallen Bildteile an den Seiten oder oben und unten.",
        ),
        (
            "Bild zuschneiden",
            "Das Mausrad vergrößert oder verkleinert um die Zeigerposition. Ziehen verschiebt den Ausschnitt. Die Eingabetaste übernimmt die Änderung, Esc stellt den vorherigen Ausschnitt wieder her.",
        ),
        (
            "Ganzes Bild einpassen",
            "Zeigt die Vorlage vollständig. Weicht ihr Seitenverhältnis von 16:9 ab, können freie Ränder entstehen.",
        ),
        (
            "Filter",
            "„Graustufen“ entfernt die Farbe, „Kantenzeichnung“ betont Konturen. „Original“ hebt den Filter auf. Der Ausschnitt bleibt beim Filterwechsel erhalten.",
        ),
    ),
    wide(
        "Wechsel der Bildquelle",
        "Ein neues Szenenbild startet ohne den bisherigen Zuschnitt und Filter. Vorhandene Regiezeichen und zusätzliche Ebenen bleiben an ihren Positionen.",
    ),
    tip(
        "Videomaterial",
        "Der Filter wirkt auf das Standbild im Storyboard. In der Originalvideovorschau und im exportierten Quellclip bleibt die Aufnahme in ihrer ursprünglichen Darstellung.",
        "originals",
    ),
)

page(
    "camera",
    "Zeichnen und Kamerazeichen",
    "„Zeichnen & Regie“ enthält Freihandwerkzeuge, Hinweise und Kamerazeichen. Bei der Mausbedienung bestimmt die schon beim Ansetzen gedrückte Taste das Werkzeug.",
    fig(
        [("kamera", "fit")], 198,
        "Grün gestrichelt markiert den Start, Grün durchgezogen das Ziel. Der blaue Pfeil ist eine Notiz.",
    ),
    rows(
        (
            "Freihand und P",
            "Ziehen auf freier Fläche zeichnet. P schaltet den Stift auch über vorhandenen Elementen ein. „Stiftfarbe & Stärke“ betrifft neue Linien, „Farbe & Stärke“ die Auswahl. Freihandlinien sind im Film sichtbar.",
        ),
        (
            "Hinweise",
            "Alt + Ziehen erzeugt einen blauen Hinweispfeil. „Text einfügen“ öffnet ein Textfeld. Doppelklick bearbeitet es erneut. Text und Hinweispfeile bleiben in der Filmvorschau unsichtbar.",
        ),
        (
            "Umschalt + Ziehen",
            "Der rote Schwenkpfeil bestimmt die Fahrtrichtung. Bei automatischer Vergrößerung beeinflusst seine Länge die Strecke.",
        ),
        (
            "Strg + Ziehen",
            "Der durchgezogene Zielrahmen legt den Endausschnitt fest. Ohne Startrahmen beginnt die Fahrt am Gesamtbild.",
        ),
        (
            "Strg + Umschalt",
            "Ziehen mit beiden Tasten erzeugt den gestrichelten Startrahmen. Ohne Zielrahmen endet die Fahrt am Gesamtbild. Gleich große Rahmen an verschiedenen Orten ergeben eine Fahrt ohne Zoom.",
        ),
    ),
    tip(
        "Ein Kameraweg je Szene",
        "Ein Schwenk ersetzt die Kamerarahmen und umgekehrt. Ziehen an der Rahmenkante ändert die Position, an den Griffen die Größe. Anfang und Ende der Bewegung lassen sich zeitlich begrenzen.",
        "cue",
    ),
)

page(
    "cue",
    "Kamerafahrt und Timing",
    "Bei einem Schwenkpfeil oder Kamerarahmen erscheint „Kamerafahrt & Timing“ im Kontextmenü. Die Werte steuern den zeitlichen Ablauf der Bewegung.",
    aside(
        "timing", 195, 133,
        (
            "Zeitfenster",
            "„Von“ und „Bis“ zählen Sekunden ab Szenenbeginn. Vor dem Einsatz hält die Kamera den Startausschnitt, nach dem Ende das Ziel. „Bewegung umkehren“ vertauscht die Richtung.",
        ),
    ),
    diagram(
        "Beispiel für eine fünf Sekunden lange Einstellung",
        [
            (
                "Kamera",
                [(0, 0.2, "Halten", 3), (0.2, 0.8, "Fahrt", 0), (0.8, 1, "Halten", 3)],
            )
        ],
        [(0, "0 s"), (0.2, "1 s"), (0.8, "4 s"), (1, "5 s")],
    ),
    rows(
        (
            "Sanft",
            "Die Kamera startet langsam, erreicht in der Mitte die höchste Geschwindigkeit und bremst zum Ende hin ab.",
        ),
        (
            "Linear",
            "Gleichmäßige Geschwindigkeit über das gesamte Zeitfenster.",
        ),
        (
            "Beschleunigen",
            "Die Kamera beginnt langsam und wird bis zum Ende schneller.",
        ),
        (
            "Abbremsen",
            "Die Kamera beginnt schnell und nähert sich dem Ziel langsam.",
        ),
    ),
    wide(
        "Schwenk mit fester Vergrößerung",
        "Bei „Pfeilpunkte als Bildmitte“ bestimmen Anfang und Spitze des Pfeils die Bildmitten. Die Vergrößerung bleibt fest. Am Rand begrenzt Frameboard die Fahrt auf das verfügbare Bild.",
    ),
    tip(
        "Kamera und Ebenen",
        "Die Szenenkamera bewegt das Szenenbild und seine Freihandlinien. Eine Figur vor einem ruhenden Hintergrund erhält einen Bewegungspfeil auf ihrer eigenen Ebene.",
        "move",
    ),
)

chapter("Ebenen und Montage")
page(
    "layers",
    "Aufbau einer Bildmontage",
    "Die Lasche „Ebenen“ rechts im Bildeditor zeigt das Szenenbild und alle weiteren Bildebenen der Szene, einschließlich verknüpfter Bildspuren.",
    fig(
        [("ebenen", None)], 231,
        "Die Liste zeigt die Reihenfolge von vorn nach hinten. Die oberste sichtbare Ebene liegt über allen anderen.",
    ),
    rows(
        (
            "Neue Ebene",
            "Das Plus in der Ebenenliste öffnet die Auswahl der Formen. Ein Rechtsklick auf eine Galeriekachel im Editor legt die Bildquelle vorab fest. Ein Linksklick auf die Kachel ersetzt das Szenenbild.",
        ),
        (
            "Bild im Bild",
            "Ein rechteckiges oder elliptisches Fenster zeigt ein zweites Motiv über dem Szenenbild.",
        ),
        (
            "Splitscreen",
            "Eine frei ausgerichtete Trennlinie teilt die Fläche zwischen zwei Bildern auf.",
        ),
        (
            "Freistellung",
            "Die Kontur bestimmt die sichtbare Form. Sie kann von Hand oder mit dem Zauberstab entstehen. Eine freigestellte Figur lässt sich direkt im Bild bewegen.",
        ),
    ),
    links(
        ("Reihenfolge, Sichtbarkeit und Sperre", "manage"),
        ("Gemeinsame Bildspuren im Storyboard", "spans"),
    ),
    tip(
        "Eigenschaften",
        "Ein Klick auf die Ebenenminiatur öffnet Bildquelle, Ausschnitt und Zeitsteuerung. Für Deckkraft, Drehung, Spiegelung und Figurengröße bietet das Menüband direkten Zugriff.",
        "look",
    ),
)

page(
    "manage",
    "Ebenenliste und Reihenfolge",
    "Die vorderste Ebene steht oben. Ein Klick im Bild erfasst die vordere Figur. Verdeckte Ebenen bleiben über ihren Namen in der Liste erreichbar.",
    fig(
        [("geteilt", None)], 214,
        "Das Kettensymbol kennzeichnet eine verknüpfte Ebene und nennt den Bereich der gemeinsamen Bildspur.",
    ),
    rows(
        (
            "Auswahl und Name",
            "Ein Klick auf den Namen wählt die Ebene. Doppelklick oder F2 öffnet die Umbenennung. Die Eingabetaste bestätigt, Esc bricht ab. Die Miniatur öffnet die Eigenschaften.",
        ),
        (
            "Sortieren",
            "Ziehen am Punktgriff versetzt die Ebene an die grüne Linie. Alt + Pfeil auf oder ab verschiebt sie um einen Platz. Kontextmenü und Menüband bieten auch „Ganz nach vorne“ und „Ganz nach hinten“.",
        ),
        (
            "Auge",
            "Schaltet die Sichtbarkeit. Eine ausgeblendete Ebene bleibt in der Liste und liefert keinen Videoclip.",
        ),
        (
            "Schloss",
            "Schützt die Ebene vor Änderungen, Verschieben in der Liste und Löschen. Das Auge bleibt bedienbar.",
        ),
        (
            "Entfernen",
            "Entf entfernt eine entsperrte lokale Einfügung. Eine hinter dem Szenenbild liegende Figur lässt sich über die Liste wieder nach vorn holen.",
        ),
    ),
    tip(
        "Geltungsbereich",
        "Die Reihenfolge gilt für die aktuelle Szene. Position, Deckkraft und Sichtbarkeit einer verknüpften Ebene gelten für alle Zeilen ihres Bereichs. Der gestrichelte Rahmen lässt sich auch in Folgeszenen verschieben.",
        "spans",
    ),
)

page(
    "windows",
    "Bild im Bild und Splitscreen",
    "Ein Bildfenster begrenzt die eingeblendete Quelle auf eine Fläche. Ein Splitscreen teilt das Bild entlang einer Geraden. Beide Formen haben eigene Eigenschaften in der Ebenenliste.",
    fig(
        [("montage", (0, 0.185, 1, 0.989))], 233,
        "Die schräge Linie trennt die beiden Hauptbilder. Das kleine Fenster links unten ist eine eigene Ebene.",
    ),
    rows(
        (
            "Bildfenster",
            "Ziehen legt das Rechteck fest. Am Rand lässt es sich verschieben, an den Ecken vergrößern oder verkleinern. „Elliptischer Ausschnitt“ rundet den sichtbaren Bereich ab.",
        ),
        (
            "Trennlinie",
            "Die Verlängerung der gezeichneten Linie teilt die gesamte Bildfläche. Die Endpunkte bestimmen die Neigung. „Seiten tauschen“ wechselt die belegte Hälfte.",
        ),
        (
            "Bildausschnitt",
            "„Originalposition“ zeigt im Splitscreen den entsprechenden Teil der ursprünglichen Bildfläche. „Mittig ausfüllen“ füllt den Bereich. Weitere Ausrichtungen bevorzugen links, rechts, oben oder unten.",
        ),
        (
            "Szenenquelle",
            "Eine andere Szene liefert ihr Bild samt Freihandlinien. „Kamera der Quelle übernehmen“ bezieht deren Kamerabewegung ein.",
        ),
    ),
    tip(
        "Eine vollständige Montage als Bildquelle",
        "„In Galerie übernehmen“ im Szenenmenü fasst die sichtbare Montage und die Freihandlinien zu einem Standbild zusammen. Regiezeichen bleiben außen vor. Die neue Kachel lässt sich als Bildquelle verwenden.",
        "gallery",
    ),
)

page(
    "mask",
    "Freistellung und Auswahlrahmen",
    "Eine geschlossene Kontur trennt ein Motiv vom übrigen Bild. „Motiv freistellen“ übernimmt das Motiv aus der gewählten Quelle als eigene Ebene.",
    fig(
        [("arranged", (0.035, 0.3, 0.97, 0.88))], 204,
        "Der grüne Rahmen gehört zur ausgewählten Figur. Der runde Griff dreht sie um ihre Mitte.",
    ),
    rows(
        (
            "Von Hand",
            "Unter „Ebenen“ → „Motiv freistellen“ stehen Szenenbild, Bildquelle und Galerie zur Verfügung. „Von Hand“ zeichnet mit gedrückter linker Maustaste. Beim Loslassen schließt sich die Kontur.",
        ),
        (
            "Verschieben",
            "Ziehen direkt auf der Figur bewegt Motiv und Kontur zusammen. Bei einer verdeckten Figur ermöglicht die Auswahl über die Liste das Ziehen im grünen Rahmen.",
        ),
        (
            "Größe und Drehung",
            "Eckgriffe und Alt + Mausrad skalieren die Figur. Das Prozentfeld „Größe“ bezieht sich auf die Ausgangsgröße. Umschalt lässt den Drehgriff in Schritten von 15° einrasten.",
        ),
        (
            "Kontur bearbeiten",
            "Einzelne Punkte verändern die Maskenkante. „Motiv verschieben“ wechselt zurück zum Auswahlrahmen. „Maske nachbearbeiten“ öffnet den Zauberstab.",
        ),
    ),
    wide(
        "Hintergrund austauschen",
        "Bei „Freistellung“ am Plus bleibt mit deaktiviertem „Motiv aus der Quelle“ der umrandete Teil des Szenenbilds sichtbar. Die neue Quelle füllt den Bereich außerhalb der Kontur.",
    ),
    tip(
        "Flächen nach Farbe auswählen",
        "Der Zauberstab erkennt zusammenhängende Farbflächen. Er erlaubt auch getrennte Inseln und Aussparungen innerhalb des Motivs.",
        "wand",
    ),
)

page(
    "wand",
    "Zauberstab und Maskenkorrektur",
    "„Zauberstab“ neben einer Quelle legt eine neue Freistellung an. „Maske nachbearbeiten“ öffnet die Kontur einer vorhandenen Ebene.",
    fig(
        [("zauberstab", (0.24, 0.02, 0.76, 0.9)), ("zauberstab", (0.41, 0.049, 0.61, 0.387))], 227,
        "Links die markierte Fläche, rechts die feinen Kanten im Detail. Die rote Linie zeigt die Auswahlgrenze.",
    ),
    rows(
        (
            "Auswahl",
            "Ein Klick wählt eine zusammenhängende Fläche ähnlicher Farbe und ersetzt die bisherige Auswahl. Bei transparenten Bildern ist die sichtbare Form anfangs ausgewählt.",
        ),
        (
            "Toleranz",
            "Ziehen mit gedrückter Maustaste nach rechts schließt weitere Farbtöne ein. Ziehen nach links grenzt die Auswahl ein.",
        ),
        (
            "I · Umkehren",
            "Vertauscht ausgewählte und freie Flächen. Bei einem vielfarbigen Motiv vor einfarbigem Hintergrund lässt sich so der Hintergrund als Ausgangsfläche verwenden.",
        ),
        (
            "Pinsel",
            "Umschalt + Malen ergänzt fehlende Teile. Alt + Malen entfernt Überstände oder öffnet Lücken. Das Mausrad mit derselben Taste ändert die Pinselgröße.",
        ),
        (
            "Übernehmen",
            "Strg + Z nimmt die letzte Korrektur zurück. Die Eingabetaste übernimmt die Maske in den Entwurf. Esc verwirft die laufende Auswahl.",
        ),
    ),
    tip(
        "Kontur und Motiv",
        "Nach der Übernahme verschiebt der grüne Rahmen die ganze Figur. „Kontur bearbeiten“ verändert die Form der Maske, während das Bild an seiner Position bleibt.",
        "mask",
    ),
)

page(
    "move",
    "Zeitfenster und Ebenenbewegung",
    "Die Ebeneneigenschaften bestimmen den sichtbaren Zeitraum und die Bewegung einer Einfügung. Bei gemeinsamen Ebenen zählt die Zeit ab Beginn der ersten beteiligten Szene.",
    aside(
        "ebene", 153, 326,
        (
            "Von und Bis",
            "Die Werte geben Sekunden an. Außerhalb des Zeitfensters ist die Ebene unsichtbar. Innerhalb des Fensters bestimmt „Deckkraft“ die maximale Sichtbarkeit.",
        ),
        (
            "Einblendung",
            "„Sofort“ zeigt die Ebene direkt. „Einblenden“ erhöht die Deckkraft im ersten Viertel. „Ein- und ausblenden“ nutzt zusätzlich das letzte Viertel. „Aufwischen“ legt das Bild von links frei.",
        ),
        (
            "Bewegungspfeil",
            "„Bewegungspfeil zeichnen“ legt die Verschiebung fest. Richtung und Länge des Pfeils bestimmen den Weg. Der Anfang darf außerhalb der Figur liegen. „Bewegung entfernen“ löscht nur den Weg.",
        ),
        crop=(0, 0.24, 1, 0.84),
    ),
    diagram(
        "Beispiel mit „Ein- und ausblenden“ und einer Bewegung",
        [
            (
                "Sichtbarkeit",
                [
                    (0.25, 0.375, "Ein", 1),
                    (0.375, 0.625, "Sichtbar", 0),
                    (0.625, 0.75, "Aus", 1),
                ],
            ),
            ("Bewegung", [(0.25, 0.75, "Weg von links nach rechts", 3)]),
        ],
        [(0, "0 s"), (0.25, "1 s"), (0.5, "2 s"), (0.75, "3 s"), (1, "4 s")],
    ),
    wide(
        "Geschwindigkeit und Richtung",
        "Die Bewegungskurve verteilt die Strecke über das Zeitfenster. „Bewegung umkehren“ kehrt die Richtung des Wegs um. Das Video in der Ebene läuft weiterhin vorwärts.",
    ),
    tip(
        "Änderung der Dauer",
        "Die Zeitfenster passen sich proportional an. Verdoppelt sich die Szenendauer von vier auf acht Sekunden, liegt das abgebildete Zeitfenster anschließend zwischen Sekunde zwei und sechs.",
        "times",
    ),
)

page(
    "ten",
    "Überlagerung und gestaffelte Einsätze",
    "Die räumliche Reihenfolge und der zeitliche Einsatz einer Ebene sind voneinander unabhängig. Im Editor stehen alle eingeblendeten Motive gemeinsam zur Bearbeitung bereit.",
    fig(
        [("gruppe", (0, 0.214, 1, 0.975))], 222,
        "Die Figuren haben eigene Konturen, Positionen und Zeitfenster. Überdeckungen folgen der Ebenenliste.",
    ),
    diagram(
        "Einsatzzeiten überlagerter Motive",
        [
            ("Hintere vier", [(0, 1, "Einblenden", 3)]),
            ("Mittlere drei", [(0.125, 1, "Aufwischen", 1)]),
            ("Vordere drei", [(0.25, 1, "Einblenden  ·  zwei mit Bewegungspfeil", 0)]),
        ],
        [(0, "0 s"), (0.125, "1 s"), (0.25, "2 s"), (1, "8 s")],
    ),
    rows(
        (
            "Überdeckung",
            "Die vorderen Motive verdecken die hinteren nur innerhalb ihrer sichtbaren Flächen. Transparente Bereiche lassen tiefer liegende Ebenen durchscheinen.",
        ),
        (
            "Zeitliche Staffelung",
            "Im Diagramm erscheinen die hinteren Motive ab Sekunde null. Weitere Ebenen setzen nach einer und nach zwei Sekunden ein. Bei gleichbleibendem Endpunkt verkürzt ein späterer Beginn die Bewegung.",
        ),
    ),
    tip(
        "Arbeitsansicht und Wiedergabe",
        "Die Arbeitsansicht dient der Platzierung. Erst die Vorschau mit R zeigt, welche Motive zu einem bestimmten Zeitpunkt erscheinen und wie sich ihre Bewegungen überlagern.",
        "preview",
    ),
)

chapter("Filmvorschau")
page(
    "preview",
    "Wiedergabe und Navigation",
    "Die Filmvorschau zeigt die Szene zur vorgesehenen Zeit mit Kamerafahrten, Ebenen und Übergängen. Bei geladener Musik läuft die Spur synchron zum Bild.",
    fig(
        [("player", (0.0, 0.32, 1, 1))], 233,
        "Die Schaltflächen unten wechseln die Szene. Der rote Regler steuert die Abspielposition.",
    ),
    rows(
        (
            "Startposition",
            "„Vorschau“ beginnt am Anfang oder bei geladener Musik an der aktuellen Position. „Ab hier abspielen“ im Szenenmenü beginnt mit der betreffenden Einstellung.",
        ),
        (
            "Entwurf",
            "R im Bildeditor spielt den aktuellen Bearbeitungsstand vor dem Speichern. Esc führt aus der Vorschau zurück zum Entwurf.",
        ),
        (
            "Wiedergabe",
            "Leertaste oder Klick ins Bild pausiert und startet. Der Zeitregler springt an eine beliebige Stelle. Die Pfeiltasten links und rechts wechseln die Szene.",
        ),
        (
            "Vollbild",
            "Die Schaltfläche unten rechts wechselt in die Vollbildansicht. Esc führt zurück zur Bearbeitung.",
        ),
        (
            "Filminhalt",
            "Freihandlinien und sichtbare Ebenen erscheinen im Film. Regiepfeile, Hinweistext, Dialog und Lyrics dienen als Produktionsnotizen.",
        ),
    ),
    tip(
        "Laufzeit",
        "Die Vorschau endet mit dem letzten Bild. Ist die Musik kürzer, läuft das Bild stumm weiter. „Noch ohne Szene“ bezeichnet Musik nach dem Ende des Boards. Die Vorschau erzeugt keine Videodatei.",
        "share",
    ),
)

page(
    "transition",
    "Szenenübergänge und Blendendauer",
    "Ein Übergang gehört zur ausgehenden Szene und läuft in ihren letzten Sekunden. Die Startzeit der folgenden Szene und die Gesamtlänge des Storyboards bleiben gleich.",
    wide(
        "Position und Länge",
        "Der Name unter der Szenendauer öffnet die Übergangsauswahl. Im Bildeditor legt „Übergang“ → „Blendendauer“ die Länge in Sekunden fest. Die ausgehende Szene begrenzt die maximale Dauer.",
    ),
    diagram(
        "Vier Sekunden Bild A mit 0,80 Sekunden Überblendung zu Bild B",
        [
            ("Zeile A", [(0, 0.64, "A allein", 0), (0.64, 0.8, "A + B", 4)]),
            ("Zeile B", [(0.8, 1, "B", 1)]),
        ],
        [(0, "0 s"), (0.64, "3,20 s"), (0.8, "4 s"), (1, "5 s")],
    ),
    rows(
        (
            "Schnitt",
            "Das Bild wechselt sofort am Ende der Szene. Für diese Grenze entstehen beim Export keine zusätzlichen Reserven.",
        ),
        (
            "Überblendung",
            "Das Folgebild wird allmählich sichtbar. Bei einer Dauer von 0,80 Sekunden und einem Ende bei Sekunde 4 beginnt die Mischung bei 3,20 Sekunden. Bei 3,60 Sekunden sind beide Bilder gleich stark beteiligt.",
        ),
        (
            "Schwarz oder Weiß",
            "Die Bilder wechseln über die gewählte Farbe. Bei der letzten Szene bleibt die Farbe am Ende stehen.",
        ),
        (
            "Wischen und Iris",
            "Eine Kante gibt das Folgebild von links, rechts oder diagonal frei. Die Iris öffnet eine kreisförmige Fläche aus der Mitte.",
        ),
        (
            "Schieben",
            "Beide Bilder verschieben sich gemeinsam nach links oder rechts.",
        ),
    ),
    wide(
        "Bezug zum Takt",
        "Die Zeitmarke der folgenden Szene bezeichnet das Ende der Blende. Die Mitte einer gleichmäßigen Überblendung liegt eine halbe Blendendauer davor.",
    ),
    tip(
        "Übergang und Einblendung",
        "Der Szenenübergang betrifft das ganze Bild. Die Einblendung einer Ebene betrifft nur das betreffende Motiv. Für Übergänge enthält der Schnittexport nach Möglichkeit zusätzliches Quellmaterial.",
        "handles",
    ),
)

page(
    "originals",
    "Vorschau mit Originalvideos",
    "„Originalvideos“ erscheint, wenn eine sichtbare Quelle eine Videomarke besitzt. Der Schalter ersetzt die entsprechenden Standbilder durch die bewegten Originalausschnitte.",
    fig(
        [("originale", (0.0, 0, 1, 0.65))], 231,
        "Der gelbe Schalter aktiviert die Videowiedergabe für das Szenenbild und die sichtbaren Videoebenen.",
    ),
    rows(
        (
            "Verbindung",
            "Beim Einschalten beginnt die aktuelle Szene erneut. Fehlende Originaldateien lassen sich zuordnen. Beim Nachladen kann der Player kurz anhalten, um die Ebenen synchron zu halten.",
        ),
        (
            "Einsatz",
            "Das Szenenbild startet an seiner Videomarke. Eine Ebene mit „Von“ 1,50 zeigt ihr markiertes Bild erst 1,50 Sekunden nach Szenenbeginn. Eine Überblendung kann davor Quellmaterial zeigen.",
        ),
        (
            "Bild und Ton",
            "Die Vorschau nutzt eine reduzierte Auflösung und die Originalfarben. Hörbar ist die Musik des Boards. Der Quellton ist im Videoimport verfügbar.",
        ),
        (
            "Masken",
            "Eine Maske folgt dem geplanten Bewegungspfeil. Verlässt die Person im Video die Kontur, kann eine weitere Szene eine eigene Maske für die neue Position enthalten.",
        ),
        (
            "Standbild",
            "Fehlt die Quelle, bleibt das Galeriebild sichtbar. Endet das Video vorzeitig, hält die Vorschau das letzte verfügbare Bild.",
        ),
    ),
    tip(
        "Clipdauer",
        "Der Export enthält für jede sichtbare Videoebene das Material für die ganze Szene. Den geplanten späteren Einsatz einer Ebene dokumentiert das Storyboard-PDF.",
        "clips",
    ),
)

chapter("Projekte und Export")
page(
    "start",
    "Arbeitsbereich und Projektdateien",
    "Frameboard verwaltet ein aktives Storyboard pro Arbeitsbereich. Beim Start erscheint der zuletzt gespeicherte Stand. Eine exportierte Projektdatei hält eine eigene Fassung fest.",
    wide(
        "Projektmenü",
        "Im Storyboard und in der Galerie enthält der Reiter „Projekt“ die Befehle zum Anlegen, Öffnen und Exportieren. Ohne Menüband stehen sie unter „Frameboard“. Ein Klick auf den Titel ändert den Projektnamen.",
    ),
    rows(
        (
            "Aktives Board",
            "Die Desktop-App speichert den aktuellen Stand im persönlichen Datenordner. Die README im entpackten Paket nennt den Pfad für das jeweilige Betriebssystem. Ein erneutes Entpacken der App erhält diesen Stand.",
        ),
        (
            "Projektdatei",
            "Eine Datei mit der Endung .frameboard.json enthält die Szenen, die Galerie, gespeicherte Bildquellen, Musik und Marken. Originalvideos bleiben externe Dateien.",
        ),
        (
            "Neues Storyboard",
            "Ersetzt das aktive Board nach Bestätigung durch eine leere Szene. Der vorherige Stand lässt sich über eine zuvor exportierte Projektdatei öffnen.",
        ),
        (
            "Beispieldateien",
            "Der Ordner „Beispiele“ enthält eigenständige Boards, eine Taktspur und einen Probefilm. Für sie gelten dieselben Regeln beim Projektwechsel wie für eigene Dateien.",
        ),
    ),
    links(
        ("Automatisches Speichern und Projektwechsel", "save"),
        ("Ausgabeformate und Storyboard-PDF", "share"),
        ("Originalclips und Schnittliste", "clips"),
    ),
    tip(
        "Programmstart",
        "Unter Windows startet Frameboard.exe im vollständig entpackten Ordner. Unter Linux startet sh Start.sh die Anwendung und prüft die benötigten Bibliotheken. Der Ordner „tools“ enthält die Videowerkzeuge.",
        "errors",
    ),
)

page(
    "save",
    "Speichern und Projektwechsel",
    "Die App speichert das aktive Board automatisch. „Projekt exportieren“ sichert eine Fassung. „Projekt öffnen“ ersetzt den aktiven Stand.",
    rows(
        (
            "Speicherstatus",
            "„Gespeichert“ bestätigt die automatische Speicherung auf dem Blatt. Im Bildeditor bleiben Änderungen bis „Fertig“ oder Strg + S im Entwurf. „Abbrechen“ verwirft den Entwurf.",
        ),
        (
            "Projekt exportieren",
            "Schreibt den aktuellen Stand in eine separate Datei. Darin enthalten sind auch ausgeblendete Spalten, Bildspuren, Texte, Regiezeichen, Musik und Taktmarken.",
        ),
        (
            "Projekt öffnen",
            "Liest eine Projektdatei nach Bestätigung in den Arbeitsbereich ein. Spätere Änderungen fließen in das aktive Board. Eine neue Dateifassung entsteht durch erneutes Exportieren.",
        ),
        (
            "Rückgängig",
            "Strg + Z nimmt die letzte Änderung zurück. Strg + Umschalt + Z wiederholt sie. Im Textfeld betrifft der Verlauf die Texteingabe, im Bildeditor den Entwurf.",
        ),
        (
            "Konflikte",
            "„Datei laden“ übernimmt den extern geänderten Stand. „Meine Fassung speichern“ schreibt die eigene Version. Die jeweils andere Fassung bleibt zunächst über „Rückgängig“ erreichbar.",
        ),
    ),
    wide(
        "Vor einem Wechsel",
        "Eine eigene Exportdatei sichert den bisherigen Stand vor „Projekt öffnen“ oder „Neues Storyboard“. Eindeutige Versionsnamen erleichtern die Zuordnung mehrerer Fassungen desselben Boards.",
    ),
    wide(
        "Übertragung auf ein anderes Gerät",
        "Titel, Szenenzahl und Gesamtlänge helfen bei der Zuordnung. Für die Filmvorschau mit Originalvideos und die Ausgabe von Clips müssen die Quelldateien am Ziel erreichbar sein.",
    ),
    tip(
        "Externe Quellen",
        "Die Kachel mit Filmklappe enthält ein Standbild und Angaben zur Quelldatei. Die Zuordnung zum Original lässt sich am Zielrechner erneuern.",
        "four",
    ),
)

page(
    "share",
    "Ausgabeformate und Storyboard-PDF",
    "Die Ausgabe richtet sich nach dem Verwendungszweck. Das Projektmenü bietet eine lesbare Szenenübersicht, eine bearbeitbare Projektkopie und Videomaterial für den Schnitt.",
    rows(
        (
            "Storyboard als PDF",
            "Enthält Szenenbilder und Anweisungen. Jede Szene beginnt auf einer eigenen Seite. Längere Texte können auf Folgeseiten stehen. Zum Lesen und Drucken genügt ein PDF-Programm.",
        ),
        (
            "Projekt exportieren",
            "Sichert die bearbeitbare Fassung mit Bildern, Galerie und Musik. Das Projekt lässt sich in Frameboard erneut öffnen.",
        ),
        (
            "Videoclips",
            "„Videoclips für den Schnitt exportieren“ legt die Originalausschnitte und eine Schnittliste ab. Das Storyboard-PDF ergänzt die gestalterischen Vorgaben.",
        ),
    ),
    wide(
        "Regiezeichen und Bildinhalt",
        "„Regiezeichen ausblenden“ im Reiter „Storyboard“ oder im Menü „Frameboard“ verbirgt die Planungshinweise. Freihandlinien bleiben sichtbar. Die Ebenenliste bestimmt, welche Bildteile eingeblendet sind.",
    ),
    wide(
        "Angaben pro Szene",
        "Das PDF dokumentiert unter anderem Kameravermerke, Ebenenzeiten und ausgefüllte Notizen. Die Sprache der Beschriftungen folgt der Oberflächensprache. Eigene Texte bleiben im Original erhalten.",
    ),
    links(
        ("Bearbeitbare Projektkopie", "save"),
        ("Clipdateien nach Szene und Quelle", "clips"),
        ("Feldnamen und Statuswerte der Schnittliste", "csv"),
    ),
    tip(
        "Umfang der Weitergabe",
        "Das PDF enthält auch ausgefüllte Textfelder aus ausgeblendeten Spalten. Die Projektkopie enthält darüber hinaus die gesamte Galerie, einschließlich ungenutzter Bilder.",
        "notes",
    ),
)

page(
    "clips",
    "Videoclips für den Schnitt",
    "Die Desktop-App schreibt pro Szene einen nummerierten Ordner. Für das Szenenbild und jede sichtbare Ebene mit Videomarke entsteht jeweils ein eigener Clip.",
    wide(
        "Exportziel",
        "„Videoclips für den Schnitt exportieren“ im Reiter „Projekt“ oder im Menü „Frameboard“ öffnet die Ordnerauswahl. Jeder Export erhält einen eigenen Ordner. ProRes-Dateien benötigen viel Speicherplatz.",
    ),
    rows(
        (
            "Quellen",
            "Die Filmklappe kennzeichnet eine Videomarke. Ausgeblendete Ebenen und Ebenen mit 0 % Deckkraft werden übersprungen.",
        ),
        (
            "Zuordnung",
            "Bei einer fehlenden Verbindung fragt die App nach dem Original. Sie prüft Name, Größe, Bildnummer und Zeitstempel. Ein Abbruch im Suchfenster überspringt diese Quelle.",
        ),
        (
            "Ordner und Rollen",
            "Die ersten vier Ziffern bezeichnen die Szene. Im Dateinamen steht „main“ für das Szenenbild, „pip“ für ein Bildfenster, „mask“ für eine Maske und „split“ für eine Teilfläche.",
        ),
        (
            "Bild und Ton",
            "MOV-Dateien enthalten ProRes 422 mit den Bildzeiten der Quelle. Die erste verfügbare Tonspur wird als PCM mit 48 kHz und 24 Bit übernommen.",
        ),
        (
            "Schnittliste.csv",
            "Verbindet Szene, Quelle, Dateiname und Zeitwerte. Szenen ohne Videomarke erhalten einen leeren Ordner und einen Eintrag in der Liste.",
        ),
    ),
    wide(
        "Bericht und Abbruch",
        "Der Bericht nennt die Zahl geschriebener Clips. Abweichungen stehen in der Spalte „Status“. Bei einem abgebrochenen Durchlauf bleiben bereits fertiggestellte Clips erhalten.",
    ),
    tip(
        "Umfang eines Clips",
        "Das Material umfasst die ganze Szene plus verfügbare Reserven. Zuschnitt, Deckkraft, Masken, Übergänge, Bewegung und Musik sind Vorgaben für die Montage im Schnittprogramm.",
        "handles",
    ),
)

page(
    "handles",
    "Schnittreserven und Nutzbereich",
    "Die Videomarke bezeichnet den ersten vorgesehenen Frame. Für Übergänge enthält der Clip möglichst auch Material vor und nach dem geplanten Ausschnitt.",
    diagram(
        "Beispiel mit einer Marke bei 10,00 Sekunden im Quellvideo",
        [
            (
                "MOV-Datei",
                [
                    (0, 8 / 43, "Vorlauf", 1),
                    (8 / 43, 38 / 43, "Nutzbereich  ·  3,00 s", 0),
                    (38 / 43, 1, "Nachlauf", 2),
                ],
            )
        ],
        [(0, "9,20 s"), (8 / 43, "10,00 s"), (38 / 43, "13,00 s"), (1, "13,50 s")],
    ),
    rows(
        (
            "Vorlauf",
            "Die vorangehende Blende bestimmt die gewünschte Reserve am Anfang. Im Diagramm beginnt die Datei bei 10,00 minus 0,80 Sekunden, also bei Quellzeit 9,20.",
        ),
        (
            "Nutzbereich",
            "Bei drei Sekunden Szenendauer liegt die Marke in der MOV-Datei bei 0,80 Sekunden. Der Nutzbereich endet bei Clipzeit 3,80 Sekunden. Das Bild an der Endgrenze gehört bereits zum Nachlauf.",
        ),
        (
            "Nachlauf",
            "Die ausgehende Blende bestimmt die Reserve am Ende. Im Diagramm endet das zusätzliche Material eine halbe Sekunde nach dem geplanten Ende, bei Quellzeit 13,50.",
        ),
        (
            "Harter Schnitt",
            "Ohne Blende entsteht an dieser Grenze keine zusätzliche Reserve.",
        ),
    ),
    wide(
        "Bildgenaue Grenzen",
        "Frameboard berücksichtigt die einzelnen Bildzeiten der Quelle und rundet die äußeren Grenzen auf verfügbare Quellbilder. Die tatsächliche Reserve kann daher vom angeforderten Wert abweichen.",
    ),
    wide(
        "Versetzte Einsätze",
        "Auch bei später eingeblendeten Ebenen umfasst der Nutzbereich die Szenendauer. Das Zeitfenster der Ebene steht im Storyboard-PDF.",
    ),
    tip(
        "Begrenzte Quelle",
        "Nahe dem Dateianfang fehlt eventuell Vorlauf. Am Dateiende kann sogar der Nutzbereich zu kurz sein. Die Felder „Head_s“, „Tail_s“ und „Status“ zeigen die verfügbaren Reserven und Abweichungen.",
        "csv",
    ),
)

page(
    "csv",
    "Schnittliste und Statuswerte",
    "„Schnittliste.csv“ verwendet Semikolon als Feldtrenner und Punkt als Dezimalzeichen. Zeitangaben stehen in Sekunden. Mehrere Quellen derselben Szene belegen eigene Zeilen.",
    rows(
        (
            "Scene, Title, Role",
            "Szenennummer, Titel und Funktion der Quelle innerhalb der Szene.",
        ),
        (
            "TimelineStart_s",
            "Beginn der Szene im Board. „Duration_s“ gibt ihre Dauer an. Die Zeitfenster einzelner Ebenen stehen im Storyboard-PDF.",
        ),
        (
            "Source, SourceMark_s",
            "Name der Originaldatei und Quellzeit der Marke. „SourceFrame_1based“ zählt die Bilder ab 1.",
        ),
        (
            "File, InFrame_0based",
            "Pfad zur MOV-Datei und Nummer des markierten Bilds darin. Die Bildzählung im Clip beginnt bei 0 und berücksichtigt den Vorlauf.",
        ),
        (
            "ClipIn_s, ClipOut_s",
            "Anfang und exklusives Ende des Nutzbereichs in der MOV-Datei. Der In-Punkt entspricht dem geplanten Einsatz.",
        ),
        (
            "Head_s, Tail_s",
            "Vorhandener Vorlauf und Nachlauf. Die angeforderten Werte stehen in „HeadRequested_s“ und „TailRequested_s“.",
        ),
    ),
    wide(
        "Status der Ausgabe",
        "„ok“ bestätigt den Clip mit den angeforderten Reserven. Weitere Statuswerte kennzeichnen begrenzte oder fehlende Quellen.",
    ),
    rows(
        ("short_head, short_tail", "Vorlauf oder Nachlauf ist kürzer als angefordert."),
        ("short_source", "Die Aufnahme endet vor dem geplanten Szenenende."),
        ("no_video_source", "Die Szene enthält keine verwendbare Videomarke."),
        (
            "source_skipped",
            "Die Dateiauswahl für diese Quelle wurde abgebrochen.",
        ),
    ),
    tip(
        "frame_time_mismatch",
        "Der Zeitstempel passt nicht zur gespeicherten Bildnummer. Über „Im Quellvideo finden …“ lässt sich die Marke mit der ursprünglichen Datei vergleichen.",
        "mark",
    ),
)

chapter("Bedienung und Hilfe")
page(
    "interface",
    "Menüband, Sprache und Hilfe",
    "Strg + F1 wechselt zwischen der klassischen Kopfzeile mit dem Menü „Frameboard“ und dem Menüband. Der Pfeil ganz rechts klappt das Band wieder ein.",
    fig(
        "menueband", 42,
        "Im Storyboard bleiben die Pfeile links und die Vorschau rechts bei jedem Reiter erreichbar.",
    ),
    rows(
        (
            "Reiterzeile",
            "Links stehen „Rückgängig“ und „Wiederholen“. Rechts zeigt der Haken den Speicherstand. „Konzeptgalerie“ und „Storyboard“ wechseln die Ansicht. „Vorschau“ spielt das Storyboard auch aus der Galerie ab.",
        ),
        (
            "Werkzeuge",
            "Die farbige Szenennummer oder der Kreis an der Galeriekachel zeigt die Auswahl. Im Editor folgen die Reiter der ausgewählten Ebene. Bei wenig Platz ersetzt eine Liste die Reiter. Mausrad oder Seitenpfeile verschieben die Befehle.",
        ),
        (
            "Projekt",
            "Der Reiter „Projekt“ enthält Öffnen, Export, Sprache und Handbuch. Unter „Musikspur“ stehen Laden und Rhythmus. „Storyboard“ enthält Spalten und Regiezeichen.",
        ),
        (
            "Sprache",
            "Deutsch, Englisch, Französisch und Japanisch stehen zur Wahl. Sprache und Menüband gelten auf diesem Gerät für alle Projekte. Eigene Texte bleiben unverändert.",
        ),
        (
            "Handbuch",
            "„Handbuch“ öffnet den Inhalt. F1 führt zum aktiven Werkzeug. F1 oder Esc schließt die Hilfe. Eine unterbrochene Wiedergabe bleibt pausiert.",
        ),
        (
            "Suche",
            "Strg + F aktiviert das Suchfeld für Begriffe und Seitenzahlen. Die Eingabetaste öffnet den ersten Treffer.",
        ),
        (
            "Navigation",
            "Pfeil links und rechts blättern. Der Zurück-Pfeil führt zum zuletzt besuchten Thema. Das Register verlinkt die Stichwörter.",
        ),
    ),
    links(
        ("Tasten nach aktivem Werkzeug", "keys"),
        ("Häufige Ursachen und Abhilfe", "errors"),
        ("Alphabetisches Stichwortregister", "index"),
    ),
    tip(
        "Offline verfügbar",
        "Die deutschsprachige Hilfe und die PDF-Ausgabe verwenden dieselben Themen, Abbildungen und Seitenzahlen. Verweise im Inhaltsverzeichnis und Register sind anklickbar.",
        "scenes",
    ),
)

page(
    "keys",
    "Tastatur und Maus",
    "Die aktive Ansicht bestimmt die Wirkung eines Kürzels. In Textfeldern gelten die üblichen Bearbeitungsbefehle.",
    rows(
        (
            "F1 / Strg + F1",
            "Kontexthilfe öffnen oder schließen / Menüband umschalten.",
        ),
        (
            "Strg + Z",
            "Rückgängig. Strg + Umschalt + Z wiederholt eine Änderung. Im Editor funktioniert dafür auch Strg + Y.",
        ),
        (
            "Leertaste",
            "Musik oder Vorschau starten und pausieren. Im Videoimport das Einzelbild in die Galerie übernehmen. K spielt dort das Video ab.",
        ),
        (
            "Pfeil links / rechts",
            "Im Player Szene wechseln, im Videoimport ein Bild, bei „Rhythmus“ 0,01 Sekunden. Umschalt verzehnfacht Bild- und Zeitschritte.",
        ),
        (
            "M / R",
            "In „Rhythmus“ setzt M eine Marke. R spielt die Umgebung an. Im Editor startet R die Entwurfsvorschau.",
        ),
        (
            "V / P / Entf",
            "Im Editor Auswahlmodus oder Freihandstift umschalten. Entf löscht die Auswahl, auch bei Taktmarken.",
        ),
        (
            "Mausrad / 0",
            "Im Editor am Zeiger zoomen, mit 0 zurücksetzen. Leertaste + Ziehen oder mittlere Maustaste verschiebt die Arbeitsansicht.",
        ),
        (
            "Strg + Ziehen",
            "Zielrahmen setzen. Strg + Umschalt setzt den Startrahmen. Umschalt allein zeichnet einen Schwenk, Alt einen Hinweispfeil.",
        ),
        (
            "F2 / Alt + Pfeiltaste",
            "Ebenennamen ändern / Ebene mit Pfeil auf oder ab verschieben.",
        ),
        (
            "I / Pinsel",
            "I kehrt die Zauberstabauswahl um. Umschalt ergänzt, Alt entfernt. Das Mausrad mit derselben Taste ändert die Pinselgröße.",
        ),
        (
            "Alt + Mausrad",
            "Im Bildeditor die ausgewählte freigestellte Figur skalieren.",
        ),
        (
            "Eingabetaste",
            "Zahlenwert, Text, Zuschnitt oder Zauberstabauswahl bestätigen.",
        ),
    ),
    tip(
        "Esc und Strg + S",
        "Esc beendet das aktive Werkzeug oder die Vorschau und kann im Editor den Entwurf verwerfen. Strg + S übernimmt den Entwurf wie „Fertig“.",
        "editor",
    ),
)

page(
    "errors",
    "Fehler nach Symptomen",
    "Die Tabelle ordnet typische Beobachtungen dem zuständigen Bereich zu. Bei Exportproblemen nennt zusätzlich die Spalte „Status“ der Schnittliste die betroffene Quelle.",
    rows(
        (
            "Marke ohne Schnitt",
            "M setzt eine Marke. „Schnitte ausrichten“ verschiebt nur Grenzen in maximal 0,50 Sekunden Entfernung. „Szenen teilen“ erzeugt neue Grenzen.",
        ),
        (
            "Freie Bildränder",
            "„Rahmen ausfüllen“ füllt den Rahmen mittig aus. „Bild zuschneiden“ erlaubt eine abweichende Position.",
        ),
        (
            "Szenenbild ersetzt",
            "Strg + Z holt den vorherigen Stand zurück. Ein Rechtsklick auf die Galeriekachel im Editor erzeugt eine zusätzliche Ebene.",
        ),
        (
            "Ebene fehlt",
            "Auge, Deckkraft, Reihenfolge und Zeitfenster bestimmen die Sichtbarkeit. Bei einer Bildspur zählt der Zeitraum ab der ersten Zeile.",
        ),
        (
            "Kontur reagiert nicht",
            "Das Schloss blockiert Änderungen. „Kontur bearbeiten“ zeigt Punkte, „Motiv verschieben“ den Auswahlrahmen.",
        ),
        (
            "Auswahl läuft aus",
            "Ziehen nach links verringert die Toleranz des Zauberstabs. I kehrt die Auswahl um. Alternativ lässt sich die Kontur von Hand zeichnen.",
        ),
        (
            "Videoordner leer",
            "Die Freigabe muss im Dateimanager erreichbar sein. Ein Suchfilter kann die Titel ausblenden.",
        ),
        (
            "Kapitelmenü fehlt",
            "Nur Dateien mit eingebetteten Kapiteln bieten Kapitelsprünge.",
        ),
        (
            "Nur ein Standbild",
            "Die Quelle benötigt eine Videomarke und ein verbundenes Original. „Originalvideos“ aktiviert die Wiedergabe der Quellclips.",
        ),
        (
            "Musik verstummt",
            "Endet die Musik vor der letzten Szene, läuft das Bild stumm weiter. Bei Ladefehlern sind Dateigröße und Länge relevant.",
        ),
        (
            "Export ohne Clip",
            "Eine Bilddatei ohne Videomarke liefert keinen Clip. Der Status in der Schnittliste unterscheidet fehlende und übersprungene Quellen.",
        ),
    ),
    tip(
        "Startprobleme",
        "Das vollständige ZIP gehört in einen lokalen Ordner. Unter Windows benötigt die App WebView2, unter Linux nennt die Ausgabe von sh Start.sh fehlende Bibliotheken. Die README enthält Installationshinweise.",
        "start",
    ),
)

page(
    "index",
    "Stichwortregister",
    "Jedes Stichwort führt zur ersten Fundstelle. Die Seitenzahlen rechts verweisen direkt auf das jeweilige Thema, auch wenn ein Begriff in mehreren Ansichten vorkommt.",
    (
        "register",
        [
            ("Abbrechen", ["editor", "save"]),
            ("Abspielkopf", ["rhythm", "preview"]),
            ("Audio-Marker", ["rhythm", "beats"]),
            ("Auswahl", ["editor", "manage"]),
            ("Bewegungspfeil", ["move", "ten"]),
            ("Bild im Bild", ["windows", "spans"]),
            ("Bildausschnitt", ["crop", "windows"]),
            ("Bildnummer", ["mark", "csv"]),
            ("Bildquelle", ["layers", "four"]),
            ("Bildspuren", ["spans", "study"]),
            ("Blendendauer", ["transition", "handles"]),
            ("BPM", ["beats"]),
            ("Deckkraft", ["look", "move"]),
            ("Dialog", ["notes"]),
            ("Drehung", ["look", "mask"]),
            ("Ebenenliste", ["manage", "layers"]),
            ("Einblendung", ["move", "transition"]),
            ("Einzelbild", ["mark", "four"]),
            ("Export", ["share", "clips"]),
            ("Filter", ["crop"]),
            ("Filmklappe", ["four", "mark"]),
            ("Freistellung", ["mask", "wand"]),
            ("Galerie", ["gallery", "layers"]),
            ("Größe einer Figur", ["look", "mask"]),
            ("Hintergrund", ["crop", "mask"]),
            ("Kamerafahrt", ["camera", "cue"]),
            ("Kapitel", ["import", "mark"]),
            ("Konturpunkte", ["mask", "wand"]),
            ("Lyrics", ["music", "notes"]),
        ],
        [
            ("Maske", ["mask", "originals"]),
            ("Menüband", ["interface", "look"]),
            ("Musikspur", ["music", "rhythm"]),
            ("Originalvideos", ["originals", "clips"]),
            ("PDF", ["share"]),
            ("Projektwechsel", ["save", "start"]),
            ("Regiezeichen", ["camera", "share"]),
            ("Rhythmus", ["rhythm", "beats"]),
            ("Rückgängig", ["editor", "save"]),
            ("Schnitte ausrichten", ["cuts", "study"]),
            ("Schnittliste", ["csv", "clips"]),
            ("Schnittreserve", ["handles", "clips"]),
            ("Schwenk", ["camera", "cue"]),
            ("Spalten", ["notes", "music"]),
            ("Speichern", ["save", "editor"]),
            ("Spiegeln", ["look"]),
            ("Splitscreen", ["windows"]),
            ("Sprache", ["interface"]),
            ("Startzeit", ["times", "music"]),
            ("Szenen teilen", ["cuts"]),
            ("Szenenübersicht", ["rail"]),
            ("Taktmarken", ["rhythm", "cuts"]),
            ("Tastenkürzel", ["keys"]),
            ("Übergänge", ["transition", "handles"]),
            ("Videomarke", ["mark", "originals"]),
            ("Vorschau", ["preview", "originals"]),
            ("Zauberstab", ["wand", "mask"]),
            ("Zeitfenster", ["move", "cue"]),
            ("Zoom", ["camera", "crop"]),
        ],
    ),
    tip(
        "Kontexthilfe",
        "F1 öffnet die Hilfe zur aktiven Ansicht. Strg + F sucht direkt nach einem Begriff oder einer Seite.",
        "interface",
    ),
)
