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


def pair(a, b):
    return ("pair", a, b)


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


chapter("Einstieg")
page(
    "start",
    "Frameboard starten",
    "Das ZIP enthält die Desktop-App, die Videowerkzeuge und einen Ordner mit Übungen. Wähle die Ausgabe für dein Betriebssystem und entpacke das vollständige Archiv.",
    pair(
        (
            "Windows 10 oder 11",
            "Öffne den entpackten Ordner „Frameboard“ und starte Frameboard.exe. Lass WebView2Loader.dll und den Ordner „tools“ daneben liegen. Falls WebView2 fehlt, findest du den Microsoft-Link in der README.",
        ),
        (
            "Linux auf x86-64",
            "Öffne im Ordner „Frameboard“ ein Terminal. Gib sh Start.sh ein und drücke Enter. Der Starter setzt die Ausführungsrechte und prüft Bibliotheken. Für fehlende Pakete enthält die README Befehle je Distribution.",
        ),
    ),
    wide(
        "Beim ersten Öffnen",
        "Das Beispiel „Storyboard 01“ enthält vier Szenen mit zusammen 18 Sekunden. Ein bereits genutztes Benutzerprofil öffnet den letzten Arbeitsstand. Wähle oben links „Frameboard“ und dann „Sprache“, falls die Menüs auf Englisch, Französisch oder Japanisch erscheinen. Die Sprache gilt auf diesem Gerät für alle Boards.",
    ),
    rows(
        (
            "Storyboard 01",
            "Vier Szenen zum Schreiben, Verschieben und Anpassen von Kamerafahrten. Die Datei endet wie alle Projekte auf .frameboard.json.",
        ),
        (
            "Zehn Ebenen",
            "Zehn transparente Zeichnungen vor einem gemeinsamen Hintergrund. Hier übst du Sortierung, Sichtbarkeit und Bewegung.",
        ),
        (
            "Vier Frames",
            "Zwei Masken und zwei Bildfenster in einer Szene. Für die Videovorschau brauchst du zusätzlich den Probefilm.",
        ),
        (
            "Probefilm.mkv",
            "Die gezeichneten Einstellungen haben Kapitelmarken. Damit kannst du einen Frame gezielt wiederfinden und als Clip exportieren.",
        ),
        (
            "Taktspur.mp3",
            "Synthetische Schläge mit 120 BPM. In „Am Gleis im Takt“ hörst du sie mit fünf Marken und vier Einstellungen.",
        ),
    ),
    links(
        ("Den ersten Schnitt in „Storyboard 01“ versetzen", "tour"),
        ("„Am Gleis im Takt“ nachbauen und zwei Fassungen vergleichen", "study"),
    ),
    tip(
        "Vor dem Wechsel zu einem Beispiel",
        "Sichere deine aktuelle Arbeit mit „Projekt exportieren“. „Projekt öffnen“ ersetzt den aktiven Stand. Die Beispielprojekte liegen im Ordner „Beispiele“ im entpackten Paket.",
        "save",
    ),
)

page(
    "tour",
    "Der erste Durchlauf",
    "Öffne „Storyboard 01“. In dieser Übung änderst du eine Anweisung und die Länge der ersten Einstellung. Anschließend prüfst du, wie sich der Schnitt verschoben hat.",
    fig(
        "blatt",
        212,
        "Die vier Punkte zeigen, wo du die Szene auswählst, beschreibst, kürzt und abspielst.",
        (0, 0, 1, 0.62),
        [(0.052, 0.434), (0.621, 0.575), (0.846, 0.434), (0.853, 0.112)],
    ),
    pair(
        (
            "Szenenmenü öffnen",
            "Klicke links auf die rote 01. Das Menü enthält Befehle für die ganze Zeile. Schließe es mit einem Klick neben das Menü. Ein Klick in die Skizze würde den Bildeditor öffnen.",
        ),
        (
            "Eine Anweisung ändern",
            "Klicke unter „Regie“ in den Text der ersten Zeile. Schreibe „Kurz halten, dann schwenken“. Klicke neben das Feld. Dieser Satz ist eine Notiz. Die Fahrt steuerst du später im Bildeditor.",
        ),
    ),
    pair(
        (
            "Schnitt vorziehen",
            "Ändere in der Spalte „Dauer“ den Wert der ersten Szene von 5 auf 4 Sekunden. Bestätige die Eingabe. Die Zeitmarke oben links in der zweiten Skizze springt von 5,00 auf 4,00 Sekunden.",
        ),
        (
            "Ergebnis prüfen",
            "Klicke oben auf „Vorschau“. Pausiere mit der Leertaste kurz nach Sekunde vier. Du solltest die zweite Einstellung sehen. Mit Esc kehrst du zurück. Oben steht jetzt eine Gesamtlänge von 17 Sekunden.",
        ),
    ),
    tip(
        "Wieder zum Ausgangspunkt",
        "Klicke außerhalb eines Textfelds und drücke Strg + Z, um die letzte Änderung zurückzunehmen. Die erste Szene dauert danach wieder fünf Sekunden. Prüfe den Wert direkt auf dem Blatt.",
        "times",
    ),
)

page(
    "save",
    "Projekte sicher wechseln",
    "Das Blatt speichert Änderungen automatisch. Im Bildeditor bleibt deine Arbeit bis „Fertig“ ein Entwurf. Sichere vor dem Projektwechsel eine eigene Datei.",
    wide(
        "Eine Fassung sichern",
        "Schließe die Bildbearbeitung mit „Fertig“ ab. Warte oben auf „Gespeichert“. Öffne „Frameboard“ und wähle „Projekt exportieren“. Gib der Kopie einen aussagekräftigen Namen wie „Montage_03.frameboard.json“. Bewahre für größere Änderungen die vorherige Fassung auf.",
    ),
    rows(
        (
            "Projekt exportieren",
            "Sichert das Board samt Bildern, Galerie, Zeitliste, Regiezeichen, Ebenen, Spalten, Musik und Taktmarken. Videomarken verweisen auf externe Dateien.",
        ),
        (
            "Projekt öffnen",
            "Wähle die gewünschte Projektdatei und bestätige den Wechsel. Du bearbeitest danach den aktiven Stand. Exportiere spätere Änderungen wieder als Datei.",
        ),
        (
            "Neues Storyboard",
            "Bestätige den Wechsel erst nach der Sicherung. Du erhältst eine leere Szene. Klicke auf den Titel des Boards, um es zu benennen.",
        ),
        (
            "Rückgängig",
            "Strg + Z nimmt auf dem Blatt die letzte Änderung zurück. Strg + Umschalt + Z wiederholt sie. Innerhalb eines Textfelds gelten dessen Bearbeitungsbefehle.",
        ),
    ),
    pair(
        (
            "Stand prüfen",
            "Vergleiche nach dem Öffnen den Titel, die Szenenzahl und die Gesamtlänge. Öffne eine Szene mit Ebenen. Prüfe auch die Musikspur, falls sie zum Projekt gehört.",
        ),
        (
            "Konflikt auflösen",
            "Bei einer gleichzeitigen Änderung wählst du „Datei laden“ für die externe Fassung oder „Meine Fassung speichern“ für deinen Entwurf. Die andere Version bleibt zunächst über „Rückgängig“ erreichbar.",
        ),
    ),
    wide(
        "Wo deine Arbeit liegt",
        "In der entpackten Desktop-Ausgabe liegt der aktive Stand im persönlichen Datenordner. Die README nennt den genauen Pfad für dein Betriebssystem. Ein erneutes Entpacken der App lädt deshalb beim Start wieder deinen bisherigen Stand. Wähle zum Zurücksetzen auf das Übungsprojekt nach einer Sicherung „Projekt öffnen“ und „Storyboard 01.frameboard.json“.",
    ),
    tip(
        "Arbeit im Team",
        "Verteile Projektkopien mit eindeutigen Versionsnamen. Videos bleiben separat. Wer nur Anweisungen lesen soll, erhält ein Storyboard-PDF. Die Checkliste für die Übergabe findest du auf der verlinkten Seite.",
        "share",
    ),
)

chapter("Storyboard")
page(
    "scenes",
    "Szenen anlegen und ordnen",
    "Eine Zeile entspricht einer Einstellung mit eigener Dauer. Trenne zwei Einstellungen, sobald sich Blickwinkel, Schnittzeit oder Kamerabewegung unabhängig ändern sollen.",
    fig(
        "blatt",
        171,
        "Die rote Nummer gehört zur ganzen Szene. Die kleine Marke in der Skizze bestimmt ihren Beginn.",
        (0, 0.176, 1, 0.675),
    ),
    pair(
        (
            "Einfügestelle wählen",
            "Klicke auf eine rote Nummer oder mit rechts in die Zeile. Wähle „Darüber einfügen“ oder „Darunter einfügen“. Am Ende des Blatts fügt „Szene hinzufügen“ eine weitere Zeile an.",
        ),
        (
            "Variante anlegen",
            "Wähle „Duplizieren“ für eine unabhängig bearbeitbare Kopie. Soll ein Bild über mehrere Schnitte hinweg dasselbe bleiben, erweitere es per Rechtsklick in die Nachbarzeile.",
        ),
    ),
    pair(
        (
            "Reihenfolge ändern",
            "Ziehe die rote Nummer an die gewünschte Stelle. Für einzelne Schritte verwende „Nach oben“ oder „Nach unten“. Die Nummern und Startzeiten ergeben sich aus der neuen Reihenfolge.",
        ),
        (
            "Prüfen und löschen",
            "Spiele die Folge ab der vorigen Zeile über „Ab hier abspielen“. Entferne überzählige Einstellungen mit „Szene löschen“. Lies vor dem Bestätigen den Hinweis zu verknüpften Ebenen.",
        ),
    ),
    wide(
        "Was beim Verschieben mitwandert",
        "Bild, Anweisungen, Lyrics und Dauer gehören zur Szene. Auch der ausgehende Übergang bleibt an dieser Zeile. Prüfe nach dem Verschieben beide Schnittstellen. Die Musikspur läuft weiterhin ab Zeit null.",
    ),
    tip(
        "Wenn eine Szene als Bildquelle dient",
        "Beim Löschen einer Quellszene können Ebenen in anderen Szenen wegfallen. Wähle dort zuvor eine andere Bildquelle oder sichere das benötigte Bild in der Galerie.",
        "layers",
    ),
)

page(
    "rail",
    "Zu einer Szene springen",
    "Die Szenenübersicht am rechten Rand zeigt deinen Film in Leserichtung. Nutze das Motiv, die Nummer oder die Position im Film, um eine Stelle wiederzufinden.",
    aside(
        "leiste",
        233,
        294,
        (
            "Ein Motiv wiederfinden",
            "Fahre über die Miniaturen am rechten Rand. In der Vergrößerung siehst du die Komposition, Nummer, Titel, Start und Dauer. Prüfe bei ähnlichen Bildern die Zeit.",
        ),
        (
            "Den Einsatz ansteuern",
            "Klicke auf die Miniatur. Das Blatt springt zur Szene und setzt die geladene Musik an ihren Anfang. Mit der Leertaste hörst du den Einsatz.",
        ),
        (
            "Eine Nummer kennen",
            "Klicke oben auf die Nummer, gib die Szene ein und bestätige mit Enter. So kannst du direkt einer Schnittnotiz folgen.",
        ),
        crop=(0.61, 0, 1, 1),
    ),
    rows(
        (
            "Lange Projekte",
            "Ganz rechts bildet ein schmaler Streifen den ganzen Film ab. Klicke ins letzte Drittel oder ziehe dort entlang. Blättere danach mit dem Mausrad über den Miniaturen Szene für Szene weiter.",
        ),
        (
            "Tastatur",
            "In der Übersicht wählst du mit Pfeiltasten oder Bild auf und ab eine Vorschau. Pos1 und Ende führen an die Ränder. Enter springt zur gewählten Zeile.",
        ),
        (
            "Auf dem Blatt",
            "Die rote Nummer öffnet das Szenenmenü. Ein Klick ins große Szenenbild öffnet den Editor. Dort kannst du auch verdeckte Motive einzeln auswählen.",
        ),
    ),
    tip(
        "Gleiches Bild in mehreren Zeilen",
        "Bei einem gemeinsamen Hintergrund erkennst du den Schnitt oft nur am kleinen Bild im Bild. Die farbigen Balken auf dem Blatt zeigen dir, woher die Bilder kommen und wie lange sie bleiben.",
        "spans",
    ),
)

page(
    "notes",
    "Spalten und Regiehinweise",
    "Mit der Spaltenauswahl richtest du das Blatt für den aktuellen Arbeitsschritt ein. Frameboard merkt sich die Auswahl für jedes Storyboard, auch beim Projekttransfer.",
    aside(
        "spalten",
        132,
        319,
        (
            "Die Ansicht einrichten",
            "Klicke mit rechts auf einen Spaltentitel oder öffne „Frameboard“ und „Spalten“. Mit den Häkchen schaltest du einzelne Bereiche um. „Zurücksetzen“ zeigt Handlung, Regie und Ton. Deine Einträge bleiben beim Ausblenden erhalten.",
        ),
        (
            "Direkt ins Blatt schreiben",
            "Klicke auf einen Titel oder in ein Textfeld. Bei längeren Anweisungen wächst die Zeile mit. Wähle die Einstellungsgröße im Regiefeld. Die Bezeichnung „Nahaufnahme“ beschreibt den geplanten Ausschnitt. Für einen sichtbaren Zoom brauchst du einen Kamerarahmen.",
        ),
        (
            "Ton aufteilen",
            "Musiknotizen und Dialog lassen sich aus dem Tonfeld in eigene Spalten verschieben. Die Musikspur zeigt die Audiodatei als Wellenform. In „Lyrics“ steht die Textzeile zum jeweiligen Abschnitt.",
        ),
    ),
    rows(
        (
            "Handlung und Regie",
            "Schreibe zuerst, was im Bild geschieht. Ergänze daneben Blickrichtung, Bildaufbau und Zeitpunkt des Schnitts.",
        ),
        (
            "Mimik & Verhalten",
            "Gib der Bewegung einen klaren Anfang und ein Ende, etwa „Blick hebt sich beim zweiten Schlag, Hände bleiben ruhig“.",
        ),
        (
            "Stimmung und Licht",
            "Beschreibe Atmosphäre und Beleuchtung getrennt. „Unruhig“ gibt die Stimmung vor. „Kühles Seitenlicht“ beschreibt ihre Umsetzung.",
        ),
        (
            "Effekte und Ton",
            "Notiere etwa „kurzer Lichtblitz beim Schnitt“ oder „Geräusch klingt aus“. Text allein erzeugt weder einen Effekt noch eine Tonspur.",
        ),
    ),
    tip(
        "Für die Besprechung",
        "Ausgeblendete Spalten bleiben im Projekt. Auch das Storyboard-PDF enthält ausgefüllte Hinweise aus solchen Spalten. Prüfe vor dem Weitergeben den Inhalt der exportierten Seiten.",
        "share",
    ),
)

page(
    "times",
    "Startzeiten und Szenendauer",
    "Die Zeitmarke oben links in der Skizze zählt ab Projektbeginn. Rechts steht die Länge der Szene. Beide Werte hängen zusammen, weil die Einstellungen lückenlos aufeinanderfolgen.",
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
    pair(
        (
            "Einen Start festlegen",
            "Klicke in die Zeitmarke der zweiten Szene. Trage 4,00 ein und bestätige. Dadurch wird die erste Szene eine Sekunde kürzer. Die zweite bleibt vier Sekunden lang. Szene 03 beginnt jetzt bei Sekunde acht.",
        ),
        (
            "Den nächsten Schnitt halten",
            "Soll Szene 03 weiterhin bei neun Sekunden einsetzen, verlängere Szene 02 auf fünf Sekunden. Alternativ trägst du bei Szene 03 wieder 9,00 als Start ein. Prüfe die Gesamtlänge.",
        ),
    ),
    rows(
        (
            "Erste Zeitmarke",
            "0,00 startet sofort. Ein Wert von 2,00 lässt das Bild zwei Sekunden schwarz. Eine geladene Musikspur beginnt bereits im Vorlauf.",
        ),
        (
            "Weitere Zeitmarken",
            "Jeder Start muss nach dem vorigen liegen. Eine Änderung passt die Dauer der Vorgängerszene an und verschiebt die Folgezeitpunkte.",
        ),
        (
            "Eingabe",
            "3,48 und 00:03.48 bezeichnen denselben Zeitpunkt in Sekunden. Das Board rechnet in Hundertsteln. Die Dauer liegt zwischen 0,01 und 86.400 Sekunden.",
        ),
        (
            "Zeitfenster in der Szene",
            "Kamera und lokale Ebenen zählen ab Szenenbeginn. Geteilte Ebenen zählen ab der ersten Zeile ihres Bereichs. Eine geänderte Dauer verschiebt die Einsätze proportional.",
        ),
    ),
    wide(
        "Einen Schnitt auf einen Takt legen",
        "Für einen einzelnen Einsatz kannst du den Start von Szene 03 direkt auf 8,50 Sekunden setzen. Beginnt Szene 02 bei 4,00, dauert sie jetzt 4,50 Sekunden. Für mehrere Einsätze öffne „Rhythmus“ und setze mit M deine Taktmarken.",
    ),
    tip(
        "Zwei Uhren beim Videoschnitt",
        "Die Marke im Quellvideo legt fest, welches Bild erscheint. Die Startzeit der Szene legt fest, wann es im Storyboard erscheint. Wenn du eine Szene verschiebst, bleibt ihre Quelle erhalten.",
        "mark",
    ),
)

chapter("Galerie und Videoimport")
page(
    "gallery",
    "Bilder sammeln und einsetzen",
    "Die Konzeptgalerie gehört zum geöffneten Board. Dort sammelst du Varianten, benennst Bildquellen und entscheidest erst beim Einsetzen, welche Rolle ein Bild übernehmen soll.",
    fig(
        "galerie",
        215,
        "Vier Kacheln bilden eine Reihe. Unter den Bildern liegen die Bereiche für Bild- und Videoimport.",
        (0, 0.17, 1, 0.801),
    ),
    pair(
        (
            "Bestand aufbauen",
            "Öffne oben „Konzeptgalerie“. Ziehe Bilder in den Ablagebereich oder wähle „Bilder hinzufügen“. Die App akzeptiert PNG, JPEG und WebP bis 20 MB je Bild. Für transparente Motive eignet sich PNG.",
        ),
        (
            "Vergleichen und benennen",
            "Klicke auf eine Kachel für die Großansicht. Ändere den Titel direkt unter dem Bild. Verwende etwa „Detail links“ und „Detail rechts“, damit du die Varianten im Quellenmenü unterscheiden kannst.",
        ),
    ),
    rows(
        (
            "Neue Szene",
            "Rechtsklick auf die Kachel und „Als neue Szene einfügen“. Die neue Zeile erscheint am Ende des Boards und übernimmt den Bildtitel.",
        ),
        (
            "Hintergrund wechseln",
            "Wähle „In Szene einsetzen“ und die Zielszene. Im Bildeditor genügt ein Klick auf die Kachel in der gelben Galerielasche. Vorhandene Ebenen bleiben erhalten.",
        ),
        (
            "Eine Ebene ergänzen",
            "Öffne im Editor die Galerielasche und klicke mit rechts auf ein Bild. Wähle beispielsweise „Bild im Bild“ und ziehe das gewünschte Fenster auf.",
        ),
        (
            "Montage festhalten",
            "„In Galerie übernehmen“ im Szenenmenü speichert das sichtbare Motiv mit Freihandlinien und Ebenen als ein Standbild ohne Regiezeichen.",
        ),
    ),
    tip(
        "Eine Kachel entfernen",
        "„Aus Galerie entfernen“ räumt die Sammlung auf. Bilder in vorhandenen Szenen bleiben erhalten. Mit „Aus Galerie wählen“ im Szenenmenü kannst du ein vorhandenes Bild direkt einsetzen.",
        "layers",
    ),
)

page(
    "import",
    "Videos und Kapitel öffnen",
    "Öffne die Konzeptgalerie und wähle eine einzelne Videodatei oder einen Ordner mit mehreren Titeln. Zum Üben eignet sich „Probefilm.mkv“ aus dem Beispielordner.",
    fig(
        "video",
        262,
        "Das Kapitelmenü oben und die kleinen Dreiecke auf der Zeitleiste springen zu denselben Marken.",
        "fit",
    ),
    pair(
        (
            "Datei oder Ordner wählen",
            "„Video importieren“ öffnet eine Datei. Über das Ordnersymbol daneben wählst du einen ganzen Ordner, etwa mit exportierten MKV-Dateien. Verwende für ein Netzlaufwerk den eingebundenen Ordner im Dateisystem.",
        ),
        (
            "Titel finden",
            "Bei mehreren Videos filterst du nach Dateiname oder Unterordner. Öffne den gewünschten Titel. Über das Ordnersymbol oben links kehrst du zur Liste zurück. Bei nur einer Datei öffnet sich direkt die Videoansicht.",
        ),
    ),
    pair(
        (
            "Bildzeiten einlesen",
            "Die App liest die Zeitpunkte der Einzelbilder ein. Bei großen Dateien auf einem Netzlaufwerk kann das dauern. Warte, bis das große Bild und der Filmstreifen sichtbar sind.",
        ),
        (
            "Ein Kapitel ansteuern",
            "Wähle oben eine Kapitelnummer mit Titel und Startzeit. Der Sprung führt zum ersten Bild ab dieser Marke. Bild auf und Bild ab wechseln das Kapitel. Ohne eingebettete Kapitel nutzt du die Zeitleiste.",
        ),
    ),
    tip(
        "Eine Datei vom Medienserver verwenden",
        "Frameboard liest die Videodatei über einen lokalen oder eingebundenen Pfad. Eine Adresse aus der Plex-Oberfläche genügt dafür nicht. Prüfe bei einem leeren Ordner denselben Pfad im Dateimanager.",
        "errors",
    ),
)

page(
    "mark",
    "Einzelbilder genau markieren",
    "Bestimme zuerst die Einstellung und dann den exakten ersten Frame. Eine übernommene Marke kann später zugleich als Standbild, als Videostart und als Schnittpunkt dienen.",
    fig(
        "video",
        96,
        "Im Probefilm entspricht Bild 126 dem Zeitpunkt 00:00:05.000. Das erste Bild einer Datei zählt als 1.",
        (0, 0.717, 1, 1),
    ),
    rows(
        (
            "Grob navigieren",
            "Klicke auf die Zeitleiste oder ziehe den Abspielkopf. Ein Klick auf eine Miniatur im Filmstreifen wählt dieses Bild.",
        ),
        (
            "Kurz abspielen",
            "Drücke K oder klicke auf das große Bild. Die Wiedergabe beginnt mit dem verfügbaren Quellton. K hält sie wieder an.",
        ),
        (
            "Fein korrigieren",
            "Mausrad oder Pfeiltasten links und rechts wechseln ein Bild. Mit Umschalt springst du zehn Bilder. Ein Schritt hält die laufende Wiedergabe an.",
        ),
        (
            "Direkt anspringen",
            "Gib Zeit oder Bildnummer ein und bestätige mit Enter. Pos1 zeigt das erste, Ende das letzte Bild.",
        ),
        (
            "Bild sichern",
            "Drücke die Leertaste oder wähle „In Galerie übernehmen“. Das PNG behält die Originalauflösung. Die Videoansicht bleibt für weitere Aufnahmen geöffnet.",
        ),
    ),
    aside(
        "video-karte",
        172,
        152,
        (
            "Eine Marke wiederfinden",
            "Schließe den Import mit Esc. Die Filmklappe kennzeichnet eine Videokachel. Zeige darauf, um Quelle, Bildnummer, Zeit und gegebenenfalls Kapitel zu lesen. Wähle per Rechtsklick „Im Quellvideo finden …“ und öffne das Original. Prüfe Bildnummer und Ausschnitt. Das Umbenennen der Kachel ändert die gespeicherten Angaben nicht.",
        ),
    ),
    tip(
        "Wichtig bei unterschiedlichen Bildraten",
        "Frameboard verwendet die Bildzeiten der Quelle. Berechne die Marke bei variabler Bildrate nicht aus einer angenommenen Anzahl von Bildern pro Sekunde. Bewahre die unveränderte Videodatei auf.",
        "originals",
    ),
)
chapter("Bild und Kamera")
page(
    "editor",
    "Zeichnen und korrigieren",
    "Klicke ins Szenenbild. Oben bleibt die gespeicherte Zeile stehen. Darunter bearbeitest du deinen Entwurf. Ein Rechtsklick öffnet die Werkzeuge.",
    fig(
        "entwurf",
        142,
        "Unten rechts liegen die beiden Verlaufspfeile, „Abbrechen“ und „Fertig“.",
        (0, 0.54, 1, 1),
    ),
    pair(
        (
            "Einen Strich zeichnen",
            "Ziehe auf einer freien Fläche. Mit P zeichnest du auch über vorhandene Striche hinweg. Drücke erneut P für die normale Bedienung. Über „Stiftfarbe & Stärke“ wählst du den Stift. Bei ausgewähltem Strich ändert „Farbe & Stärke“ die vorhandene Linie.",
        ),
        (
            "Einen Hinweis eintragen",
            "Klicke mit rechts an die gewünschte Stelle und wähle „Text einfügen“. Schreibe direkt im Bild. Enter übernimmt, Esc verwirft den Text. Ein Doppelklick öffnet ihn erneut. Freihandlinien sind im Film sichtbar, Hinweistext bleibt auf dem Blatt.",
        ),
    ),
    pair(
        (
            "Einen Strich entfernen",
            "Drücke V für „Auswählen“. Klicke genau auf den Strich oder den Rahmenrand. Entf löscht die Auswahl. Mit Strg + Z holst du sie zurück. V beendet den Auswahlmodus.",
        ),
        (
            "Genau arbeiten",
            "Zoome mit dem Mausrad am Mauszeiger. Halte die Leertaste beim Ziehen oder ziehe mit der mittleren Maustaste, um die Ansicht zu verschieben. Mit 0 siehst du die ganze Zeichenfläche wieder.",
        ),
    ),
    wide(
        "Den Entwurf abschließen",
        "R spielt den Entwurf ab. Esc kehrt aus der Vorschau zurück. Mit den Pfeilen unten gehst du einzelne Schritte zurück oder vor. „Fertig“ oder Strg + S übernimmt den Entwurf. „Abbrechen“ verwirft alle Änderungen seit dem Öffnen, auch an geteilten Ebenen.",
    ),
    tip(
        "Was macht Esc im Editor?",
        "Esc beendet zuerst den aktiven Schritt, löst die Auswahl oder setzt den Arbeitszoom zurück. Ohne aktiven Schritt schließt Esc den Editor und verwirft den Entwurf. Enter bestätigt etwa einen Text oder Zuschnitt.",
        "crop",
    ),
)

page(
    "crop",
    "Bildausschnitt und Filter",
    "Du kannst dasselbe Bild je Szene anders zuschneiden. Die Vorlage in der Galerie bleibt erhalten. Setze zuerst den Ausschnitt und lege dann die Kamerafahrt fest.",
    fig(
        [("bahnsteig-clean", None), ("kanten", None)],
        143,
        "Links die Ausgangsskizze, rechts die Kantenzeichnung. Der rote Regiepfeil behält seine Farbe.",
    ),
    pair(
        (
            "Ein Bild einsetzen",
            "Ziehe eine Bilddatei in den Editor, füge sie mit Strg + V ein oder nutze die Galerielasche. Das zuletzt hinzugefügte Bild steht dort oben. Ein Linksklick ersetzt das Szenenbild und schließt die Lasche.",
        ),
        (
            "Ränder entfernen",
            "Klicke mit rechts auf das Bild und wähle „Rahmen ausfüllen“. Die App füllt den Rahmen mittig aus. Dabei können Teile oben und unten oder an beiden Seiten entfallen. Prüfe, ob das Motiv vollständig im Bild bleibt.",
        ),
    ),
    pair(
        (
            "Den Ausschnitt verschieben",
            "Wähle „Bild zuschneiden“. Drehe das Mausrad über der Stelle, die du vergrößern möchtest. Ziehe das Bild an die richtige Position. Enter übernimmt den Ausschnitt, Esc stellt den vorherigen wieder her.",
        ),
        (
            "Die Darstellung wechseln",
            "Öffne „Filter“. „Graustufen“ entfernt die Farbe, „Kantenzeichnung“ betont Konturen. „Original“ hebt den Filter auf. Der Ausschnitt bleibt beim Wechsel erhalten. Bestätige mit „Fertig“.",
        ),
    ),
    rows(
        (
            "Ganzes Bild einpassen",
            "Stellt das vollständige Bild wieder her. Bei einem anderen Seitenverhältnis als 16:9 können freie Ränder entstehen.",
        ),
        (
            "Bild ersetzen",
            "Ein anderes Hintergrundbild startet ohne den bisherigen Zuschnitt und Filter. Vorhandene Regiezeichen und Ebenen bleiben an ihren Positionen.",
        ),
    ),
    tip(
        "Für den echten Schnitt",
        "Der Filter verändert die Zeichnung auf dem Board. „Originalvideos“ zeigt die Quelle in Farbe. Auch exportierte Originalclips behalten ihr Ausgangsbild. Plane Farbkorrektur und Zuschnitt im Schnittprogramm.",
        "originals",
    ),
)

page(
    "look",
    "Bilder drehen und mischen",
    "Öffne „Am Gleis im Takt“. In Szene 02 liegt das Gesicht als kleines Bild über dem Bahnsteig. Ändere das Gesicht und beobachte die Kante des Fensters.",
    aside(
        "bildwerte",
        226,
        244,
        (
            "Das Bild wählen",
            "Rechtsklick auf das große Bild der Zeile 02 → „Bild anpassen“. Im Editor öffnest du die Regler über die Szenenbildzeile in „Ebenen“. Für den durchgehenden Bahnsteig wählst du die verknüpfte Ebene.",
        ),
        (
            "Das Fenster drehen",
            "Ziehe den Regler auf −8° oder tippe den Winkel ins Zahlenfeld. Das Bild dreht sich samt Fenster um die Mitte. An den freigelegten Ecken siehst du den Bahnsteig. Am äußeren Filmrand endet das Bild.",
        ),
    ),
    rows(
        (
            "Deckkraft",
            "Bei 100 % deckt ein opakes Motiv die Ebene dahinter ab. Stelle probeweise 34 % ein. Die Gleise scheinen durch das Gesicht. Bei 0 % verschwindet das Bild. Ohne weitere Ebene siehst du die Blattfarbe.",
        ),
        (
            "Spiegeln",
            "Der erste Schalter tauscht links und rechts, der zweite oben und unten. Vergleiche die Blickrichtung mit der nächsten Szene. Prüfe Schrift und Schilder vor dem Übernehmen.",
        ),
        (
            "Zurücksetzen",
            "Setzt die Bildwerte auf die Ausgangswerte zurück. Mit den Pfeilen nimmst du einzelne Schritte zurück oder wiederholst sie. „Abbrechen“ verwirft den Versuch. „Übernehmen“ speichert ihn auf dem Blatt.",
        ),
    ),
    tip(
        "Bleibt der Bahnsteig unverändert?",
        "An der Zeile „Szenenbild“ änderst du hier das kleine Bild. Am Kettensymbol bearbeitest du den gemeinsamen Hintergrund für den ganzen Bereich. Für den Ausschnitt innerhalb eines Motivs nutze „Bild zuschneiden“.",
        "manage",
    ),
)

page(
    "camera",
    "Schwenk, Zoom und Hinweise",
    "Halte die jeweilige Taste schon beim Ansetzen der Maus gedrückt. Die gleichen Werkzeuge findest du unter „Zeichnen & Regie“. Prüfe die Bewegung mit R.",
    fig(
        "kamera",
        198,
        "Grün gestrichelt markiert den Start, Grün durchgezogen das Ziel. Der blaue Pfeil ist eine Notiz.",
        "fit",
    ),
    rows(
        (
            "Umschalt + Ziehen",
            "Zeichnet einen roten Schwenkpfeil. Die Kamera folgt der Pfeilrichtung. Bei automatischer Vergrößerung wächst die Strecke mit der Pfeillänge bis zur Begrenzung.",
        ),
        (
            "Strg + Ziehen",
            "Zeichnet den grünen Zielrahmen. Ohne Startrahmen fährt die Kamera vom Gesamtbild zum Ziel. Ein kleinerer Rahmen vergrößert den Ausschnitt stärker.",
        ),
        (
            "Strg + Umschalt + Ziehen",
            "Legt den gestrichelten Startrahmen an. Ohne Ziel fährt die Kamera zum Gesamtbild zurück. Zwei gleich große Rahmen an verschiedenen Orten ergeben eine Fahrt ohne Zoom.",
        ),
        (
            "Alt + Ziehen",
            "Zeichnet einen blauen Hinweispfeil. Ergänze einen Text, etwa „Licht von rechts“. Beide Hinweise bleiben in der Filmvorschau unsichtbar.",
        ),
    ),
    wide(
        "Den Bildweg korrigieren",
        "Klicke auf eine Rahmenkante und verschiebe den Rahmen. Ziehe an den Griffen für die Größe. Lass am Ziel genug Raum für die nächste Bewegung. Spiele die Fahrt nochmals ab und prüfe besonders die Bildränder am Anfang und Ende.",
    ),
    tip(
        "Ein Kameraweg pro Szene",
        "Ein Schwenk ersetzt die Kamerarahmen und umgekehrt. Für eine kombinierte Fahrt zeichnest du Start und Ziel in unterschiedlichen Größen. Für mehrere Richtungswechsel teile die Einstellung in Szenen.",
        "cue",
    ),
)

page(
    "cue",
    "Kamerafahrten zeitlich steuern",
    "Zeichne zuerst einen Schwenk oder Kamerarahmen. Erst dann erscheint im Kontextmenü „Kamerafahrt & Timing“. Hier bestimmst du, wann die Kamera losfährt und wie sie anhält.",
    aside(
        "timing",
        195,
        133,
        (
            "Ein Zeitfenster festlegen",
            "„Von“ und „Bis“ zählen ab Anfang der Szene in Sekunden. Gib bei fünf Sekunden Dauer zunächst 1 und 4 ein. Die Kamera hält die erste Sekunde still, fährt drei Sekunden und hält dann das Ziel. „Bewegung umkehren“ vertauscht die Laufrichtung.",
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
            "Die Fahrt beginnt langsam, wird in der Mitte schneller und bremst wieder ab. Das passt zu einem Motiv, das am Ende zur Ruhe kommt.",
        ),
        (
            "Linear",
            "Gleichmäßige Bewegung über das gesamte Zeitfenster. Nutze sie, wenn der Bildweg einem regelmäßigen Takt folgen soll.",
        ),
        (
            "Beschleunigen",
            "Die Kamera beginnt langsam und wird bis zum Ende schneller. Prüfe, ob der anschließende Schnitt den Schwung auffängt.",
        ),
        (
            "Abbremsen",
            "Die Kamera beginnt schnell und nähert sich dem Ziel langsam. Damit kannst du eine schnelle Bewegung auf einem Detail auslaufen lassen.",
        ),
    ),
    wide(
        "Einen Schwenk an zwei Punkten ausrichten",
        "Wähle bei „Pfeilpunkte als Bildmitte“ zum Beispiel 2×. Der Pfeilanfang und die Spitze bestimmen jetzt die gewünschten Bildmitten. Am Rand begrenzt die App den Weg, damit kein leerer Bereich erscheint. „Automatisch“ berechnet den Ausschnitt wieder aus dem Pfeil.",
    ),
    tip(
        "Welches Element soll sich bewegen?",
        "Die Szenenkamera bewegt das Szenenbild und seine Freihandlinien. Montageebenen haben eigene Bewegungen. Soll nur eine Figur vor einem ruhenden Hintergrund wandern, gib ihrer Ebene einen eigenen Bewegungspfeil.",
        "move",
    ),
)

chapter("Ebenen und Montage")
page(
    "layers",
    "Eine Montage aufbauen",
    "Die Ebenenliste zählt das Szenenbild und die zusätzlichen Bilder. Du kannst dieselbe Einstellung groß als Hintergrund oder klein vor einem gemeinsamen Motiv zeigen.",
    fig(
        "ebenen",
        231,
        "Die Liste rechts zeigt die Reihenfolge von vorn nach hinten. Hier liegt das Szenenbild unten.",
    ),
    pair(
        (
            "Die Grundlage festlegen",
            "Öffne die Skizze und wähle über die gelbe Lasche das gewünschte Szenenbild. Lege den Hintergrund und seinen Zuschnitt fest, bevor du die weiteren Bilder darauf ausrichtest.",
        ),
        (
            "Das zweite Bild einsetzen",
            "Klicke in der Galerielasche mit rechts auf ein anderes Bild. Wähle „Bild im Bild“ und ziehe ein Rechteck auf. Die gewählte Quelle erscheint im Fenster. Ein einfacher Linksklick hätte den Hintergrund ersetzt.",
        ),
    ),
    rows(
        (
            "Splitscreen",
            "Eine Linie trennt zwei Bildflächen. Wähle diese Form für parallele Einstellungen, die sich eine gemeinsame Kante teilen.",
        ),
        (
            "Bild im Bild",
            "Ein rechteckiges oder elliptisches Fenster liegt über dem Bild. Eine transparente PNG eignet sich auch für eine frei stehende Figur.",
        ),
        (
            "Freistellung",
            "Eine Kontur bestimmt, welche Teile eines Motivs sichtbar bleiben. Du kannst sie nachzeichnen oder mit dem Zauberstab ermitteln.",
        ),
    ),
    tip(
        "Auch ohne vorherige Bildauswahl",
        "Klicke rechts unter der Galerie auf „Ebenen“ und dann auf das Plus. Wähle die Form, zeichne sie und prüfe danach die vorgeschlagene Bildquelle in den Eigenschaften.",
        "manage",
    ),
)

page(
    "manage",
    "Die Ebenenliste bedienen",
    "In „Am Gleis im Takt“ hat Szene 01 eine Ebene. Öffne Szene 02 und klicke auf „Ebenen“. Jetzt siehst du zwei Einträge. Die vorderste Ebene steht oben.",
    fig(
        "geteilt",
        214,
        "Oben steht die Nahaufnahme im Fenster. Die Kette bei „Totale“ verbindet die Szenen 01 bis 03.",
    ),
    pair(
        (
            "Lokale Ebene",
            "Klicke auf das Szenenbild für seine Bildwerte. Zusätzliche lokale Ebenen benennst du per Doppelklick oder F2. Enter bestätigt. Ziehe am Punktgriff oder nutze Alt + Pfeil auf oder ab zum Sortieren.",
        ),
        (
            "Geteilte Ebene",
            "Die Kette zeigt den Bereich. Die Quelle zählt in ihrer eigenen Szene nur einmal. Änderungen an Deckkraft, Auge oder Schloss gelten im ganzen Bereich. Position und Ablauf bearbeitest du in der ersten Zeile.",
        ),
    ),
    rows(
        (
            "Miniatur",
            "Öffnet die Eigenschaften. Bei lokalen Einfügungen kannst du die Bildquelle wechseln oder „Bilddatei …“ verwenden.",
        ),
        (
            "Auge",
            "Blendet eine Ebene aus. Sie bleibt in der Liste, liefert ausgeblendet aber keinen Videoclip.",
        ),
        (
            "Schloss",
            "Blockiert Bearbeitung, eigenes Verschieben in der Liste und Löschen. Die Sichtbarkeit lässt sich weiterhin umschalten.",
        ),
        (
            "Auswahl löschen",
            "Entf entfernt eine entsperrte lokale Einfügung. Strg + Z holt sie zurück.",
        ),
    ),
    tip(
        "Eine Ebene über mehrere Schnitte",
        "Prüfe mit R, welche Ebene sich bewegt. Willst du das Fenster über mehrere Schnitte fortführen, lege den Bereich auf dem Blatt fest.",
        "spans",
    ),
)

page(
    "windows",
    "Splitscreen und Bild im Bild",
    "Baue eine geteilte Einstellung und lege ein kleines Detail darüber. Dafür brauchst du ein Szenenbild und zwei weitere Motive aus der Galerie oder aus anderen Szenen.",
    fig(
        "montage",
        233,
        "Die schräge Linie trennt die beiden Hauptbilder. Das kleine Fenster links unten ist eine eigene Ebene.",
        (0, 0.185, 1, 0.989),
    ),
    pair(
        (
            "Die Fläche teilen",
            "Wähle in der Galerielasche per Rechtsklick „Splitscreen“. Ziehe eine Linie durch die Szene. Ihre Verlängerung teilt den gesamten Rahmen. Ziehe die Endpunkte für die Neigung. „Seiten tauschen“ wechselt die belegte Hälfte.",
        ),
        (
            "Den Bildteil wählen",
            "Öffne die Miniatur. „Originalposition“ zeigt im Splitscreen den entsprechenden Teil der ursprünglichen Bildfläche. „Mittig ausfüllen“ füllt den Teilbereich. Wähle bei Bedarf links, rechts, oben oder unten als Ausrichtung.",
        ),
    ),
    pair(
        (
            "Ein Detail darüberlegen",
            "Wähle per Rechtsklick auf das dritte Motiv „Bild im Bild“. Ziehe ein Fenster über die gewünschte Stelle. Ziehe am Rand, um es zu verschieben, oder an den Eckpunkten, um die Größe zu ändern.",
        ),
        (
            "Die Form kontrollieren",
            "Wähle unter „Bildausschnitt“ die Seite, die sichtbar bleiben soll. „Elliptischer Ausschnitt“ rundet das Bildfenster ab. Prüfe die Überlappung in der Vorschau. Die violetten Bearbeitungslinien verschwinden dort.",
        ),
    ),
    tip(
        "Eine andere Szene als Quelle",
        "Wähle sie unter „Bildquelle“. Bild und Freihandlinien werden übernommen. Für Fenster und Splitscreen ist auch „Kamera der Quelle übernehmen“ verfügbar. Für eine komplette verschachtelte Montage nutze ein Galerie-Standbild.",
        "gallery",
    ),
)

page(
    "spans",
    "Ein Bild über mehrere Szenen",
    "Ein Bahnsteig bleibt stehen, während Gesicht und Fahrkarte im Takt wechseln. Dafür genügt eine gemeinsame Bildspur. Probiere es an einer Kopie von „Storyboard 01“.",
    aside(
        "spuren",
        203,
        266,
        (
            "Den Anfang setzen",
            "Rechtsklick auf Bild 01 → „In die nächste Szene erweitern“. Das Bild bleibt groß. Bild 02 erscheint im Fenster. In Gegenrichtung wählst du „In die vorige Szene erweitern“. Erst jetzt erscheint die Spalte „Bildspuren“.",
        ),
        (
            "Das Ende ziehen",
            "Ziehe den gemeinsamen Balken in Zeile 03. Ziehe sein erstes oder letztes Stück nach innen, um die Spur zu kürzen. Esc bricht das Ziehen ab.",
        ),
        (
            "Die Spalte lesen",
            "Ein Balken reicht über alle drei Zeilen. Die kurzen Balken stehen für die wechselnden Bilder. Im Spaltenkopf kannst du die Anzeige ausblenden.",
        ),
        crop=(0.023, 0.137, 0.365, 0.797),
    ),
    rows(
        (
            "Quelle und Ziel",
            "Klicke auf den Balken oder wähle per Rechtsklick „Bild im Bild hinzufügen“. Stelle „Bildquelle“, „Bis einschließlich Szene“ und die Ecke ein. Bis zu drei Vorschaubilder zeigen das Ergebnis.",
        ),
        (
            "Groß oder klein",
            "Mit „Szenen im Fenster, Bildquelle als Hintergrund“ bleibt die Quelle groß. Schalte die Option aus, um die gemeinsame Quelle klein vor wechselnden Bildern zu zeigen. Bestätige mit „Übernehmen“.",
        ),
        (
            "Bereich ändern",
            "Die erste Szene speichert die Ebene einmal. Eine dazwischen eingefügte Szene gehört dazu. Der Papierkorb im Dialog entfernt die ganze Ebene. Ohne mehrzeilige Ebene verschwindet die Spalte.",
        ),
    ),
    tip(
        "Wo läuft die Bewegung?",
        "„Skizze bearbeiten“ führt zur ersten Szene. Von und Bis, Fahrt und Einblendung beziehen sich auf die Gesamtdauer der Spur. Auch ein Splitscreen kann über die nächste Schnittkante hinausreichen.",
        "move",
    ),
)

page(
    "mask",
    "Motive von Hand freistellen",
    "Eine Maske ist eine geschlossene Kontur. Entscheide vor dem Zeichnen, ob du ein Motiv hinzufügen oder den Hintergrund des vorhandenen Motivs austauschen möchtest.",
    fig(
        [("ticket-clean", None), ("vier-vorschau", (0.0, 0.0, 0.54, 1))],
        143,
        "Links das Ausgangsbild. Rechts liegt ein ausgeschnittenes Detail vor einem anderen Hintergrund.",
    ),
    wide(
        "Weg A  ·  Ein Motiv aus der Galerie hinzunehmen",
        "Öffne die Galerielasche und wähle per Rechtsklick „Motiv freistellen“. Der Editor zeigt die Vorlage. Setze an einer gut erkennbaren Kante an. Umfahre das Motiv mit gedrückter Maustaste und kehre möglichst nah zum Startpunkt zurück. Beim Loslassen verbindet die App Anfang und Ende.",
    ),
    pair(
        (
            "Motiv platzieren",
            "Ziehe das gewählte Motiv an seine Position. Mit Alt und Mausrad vergrößerst oder verkleinerst du das aktive Motiv samt Maske. Ziehst du dagegen an einem Konturpunkt, veränderst du nur die Maskenkante.",
        ),
        (
            "Die Maske prüfen",
            "Öffne die Ebenenminiatur. „Motiv aus der Quelle“ ist aktiv. Prüfe den Rand vor einem andersfarbigen Hintergrund. Wenn Reste sichtbar sind, korrigiere die Punkte oder öffne „Maske nachbearbeiten“.",
        ),
    ),
    wide(
        "Weg B  ·  Das Szenenmotiv behalten",
        "Wähle über das Plus der Ebenenliste „Freistellung“ und umrande den Teil des Szenenbilds, der bleiben soll. Lass „Motiv aus der Quelle“ aus. Wähle unter „Neuer Hintergrund“ eine andere Szene, ein Galeriebild oder „Leeres Papier“. Dadurch ersetzt du die Fläche außerhalb der Kontur. Diese Fläche kann zuvor angelegte Ebenen verdecken.",
    ),
    tip(
        "Wenn du mehrere Figuren kombinieren willst",
        "Beginne mit einem gemeinsamen Szenenbild und füge jede Figur über Weg A hinzu. So kannst du sie unabhängig verschieben, sortieren und ausblenden. Bei klaren Farbkanten hilft der Zauberstab.",
        "wand",
    ),
)

page(
    "wand",
    "Mit dem Zauberstab freistellen",
    "Klicke in der Galerielasche mit rechts auf ein Bild und wähle „Zauberstab“. Für eine Maske auf dem aktuellen Szenenbild findest du ihn im Kontextmenü unter „Bildmontage“.",
    fig(
        [
            ("zauberstab", (0.24, 0.02, 0.76, 0.9)),
            ("zauberstab", (0.41, 0.049, 0.61, 0.387)),
        ],
        227,
        "Links die markierte Fläche, rechts die feinen Kanten im Detail. Die rote Linie zeigt die Auswahlgrenze.",
    ),
    pair(
        (
            "Die erste Fläche wählen",
            "Klicke ins Motiv. Der Zauberstab erfasst zusammenhängende Bereiche mit ähnlicher Farbe. Bei bereits transparenten Bildern nutzt er die sichtbare Form. Ein neuer normaler Klick ersetzt die Auswahl.",
        ),
        (
            "Die Toleranz einstellen",
            "Halte beim Klicken die Maustaste gedrückt. Ziehe nach rechts, um weitere Farbtöne einzuschließen. Ziehe nach links, sobald die rote Linie über die Motivkante hinausläuft. Lass erst los, wenn die grobe Form stimmt.",
        ),
    ),
    pair(
        (
            "Fehlende Teile ergänzen",
            "Halte Umschalt und male über fehlende Stellen. Mit Alt entfernst du Überstände oder öffnest Lücken. Ändere die Pinselgröße mit der gehaltenen Taste und dem Mausrad. Strg + Z nimmt die letzte Korrektur zurück.",
        ),
        (
            "Die Kontur übernehmen",
            "Enter erzeugt eine editierbare Maske. Ziehe einzelne Punkte an die Kante. Über die Ebenenminiatur und „Maske nachbearbeiten“ kommst du wieder zur Flächenauswahl. Esc bricht die laufende Maskenbearbeitung ab.",
        ),
    ),
    tip(
        "Wenn das Motiv viele Farben hat",
        "Klicke bei gleichmäßigem Hintergrund zuerst in die freie Fläche und drücke I zum Umkehren. Entferne mit Alt eingeschlossene Hintergrundreste, etwa zwischen Arm und Körper. Prüfe die Kanten mit R.",
        "move",
    ),
)

page(
    "move",
    "Ebenen zeitlich animieren",
    "Öffne die Miniatur eines Bildfensters in einer viersekündigen Szene. Bei einer geteilten Ebene zählt die gesamte Spurdauer. Die Fahrt läuft über Schnitte hinweg weiter.",
    aside(
        "ebene",
        153,
        326,
        (
            "Sichtbarkeit begrenzen",
            "Trage bei „Von“ 1 und bei „Bis“ 3 ein. Das Fenster erscheint eine Sekunde nach Szenenbeginn und verschwindet nach der dritten Sekunde. Mit „Deckkraft“ regelst du, wie stark die untere Ebene durchscheint.",
        ),
        (
            "Einblendung wählen",
            "„Sofort“ zeigt das Fenster direkt. „Einblenden“ erhöht die Deckkraft im ersten Viertel der sichtbaren Zeit. „Ein- und ausblenden“ nutzt auch das letzte Viertel. „Aufwischen“ gibt das Bild von links frei. „Aufspringen“ vergrößert es beim Einblenden.",
        ),
        (
            "Einen Weg zeichnen",
            "Wähle „Bewegungspfeil zeichnen“ und ziehe im Bild nach rechts. Die Ebene wandert um die Länge des Pfeils. Sein Anfang muss nicht auf der Figur liegen. Die Bewegungskurve steuert das Tempo. „Bewegung entfernen“ löscht nur den Weg.",
        ),
        crop=(0, 0, 1, 0.74),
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
        "Das Ergebnis kontrollieren",
        "Drücke R. Bei Sekunde zwei sollte das Fenster sichtbar und bei einer linearen Fahrt auf halbem Weg sein. „Bewegung umkehren“ kehrt den Weg um. Das Video in der Ebene spielt dabei weiter vorwärts.",
    ),
    tip(
        "Wenn sich die Szenendauer ändert",
        "Verdoppelst du die Dauer von vier auf acht Sekunden, liegt das Zeitfenster anschließend bei zwei bis sechs Sekunden. Prüfe die Einsätze nach einer Längenänderung erneut zur Musik.",
        "music",
    ),
)

page(
    "ten",
    "Übung mit zehn Zeichnungen",
    "Öffne nach einer Sicherung „Zehn Ebenen.frameboard.json“. Die Liste zählt elf Bilder. Vor dem Hintergrund bewegen sich zehn transparente Figuren zeitversetzt.",
    fig(
        "gruppe",
        222,
        "Das Ergebnis ohne Bearbeitungsrahmen. Jede Figur lässt sich über die Ebenenliste einzeln ändern.",
        (0, 0.214, 1, 0.975),
    ),
    diagram(
        "So ist die Beispieldatei aufgebaut",
        [
            ("Hintere vier", [(0, 1, "Einblenden", 3)]),
            ("Mittlere drei", [(0.125, 1, "Aufwischen", 1)]),
            ("Vordere drei", [(0.25, 1, "Einblenden  ·  zwei mit Bewegungspfeil", 0)]),
        ],
        [(0, "0 s"), (0.125, "1 s"), (0.25, "2 s"), (1, "8 s")],
    ),
    pair(
        (
            "Ebenen zuordnen",
            "Öffne die Skizze und die Ebenenliste. Schalte bei den obersten drei Zeilen nacheinander das Auge aus und wieder ein. Ziehe eine dieser Zeilen probeweise zwei Plätze nach unten. Prüfe die Überdeckung und drücke Strg + Z.",
        ),
        (
            "Einen Einsatz versetzen",
            "Wähle die zweite Zeile von oben. Prüfe den Bewegungspfeil. Öffne die Miniatur und ändere „Von“ von 2 auf 3 Sekunden. Lass „Bis“ bei 8. Spiele mit R ab. Eine Figur beginnt jetzt eine Sekunde später und hat weniger Zeit für denselben Weg.",
        ),
    ),
    tip(
        "Kontrollfrage",
        "Stehen beim Bearbeiten schon alle zehn Figuren im Bild? Das ist die gemeinsame Arbeitsansicht. Erst in der Vorschau siehst du die zeitliche Staffelung. Speichere deine Variante unter einem eigenen Projektnamen.",
        "preview",
    ),
)

page(
    "four",
    "Übung mit vier Videoframes",
    "Öffne „Vier Frames.frameboard.json“. Vier Marken desselben Videos bilden mit dem Szenenbild fünf Ebenen. Prüfe, wie die Motive innerhalb von vier Sekunden wechseln.",
    fig(
        "vier-frames",
        232,
        "Zwei ausgeschnittene Motive liegen links und mittig. Rechts teilen sich zwei Fenster die Bildfläche.",
    ),
    rows(
        (
            "Frame 26 und 226",
            "Die beiden Freistellungen bestimmen die sichtbaren Umrisse. Blende die oberen Fenster kurz aus. Wähle ein freigestelltes Motiv, verschiebe es und ändere seine Größe mit Alt und Mausrad.",
        ),
        (
            "Frame 126 und 301",
            "Die beiden Fenster nutzen rechteckige Ausschnitte. Blende sie wieder ein, wähle das obere Fenster und verschiebe seine Unterkante über einen Eckpunkt. Prüfe die gemeinsame Kante.",
        ),
        (
            "Zeitlich staffeln",
            "Öffne die Miniatur eines Bildfensters. Wähle „Von“ 1, „Bis“ 4 und „Einblenden“. Das andere Fenster soll ab Beginn sichtbar bleiben. Prüfe die erste Sekunde mit R.",
        ),
    ),
    wide(
        "Mit eigenen Aufnahmen wiederholen",
        "Übernimm vier Frames aus einem oder mehreren Videos in die Galerie. Verwende für die ersten beiden Kacheln „Motiv freistellen“ oder „Zauberstab“. Wähle für die anderen „Bild im Bild“. Gib jeder Ebene einen Namen, der Quelle und Position unterscheidet. Kontrolliere die vier Filmklappen in der Liste.",
    ),
    tip(
        "Originale prüfen",
        "Schalte in der Vorschau „Originalvideos“ ein und wähle bei Nachfrage „Probefilm.mkv“. Die Kapitel dieses Übungsfilms bestehen aus stehenden Zeichnungen. Für einen Bewegungstest eignen sich eigene Filmaufnahmen.",
        "originals",
    ),
)
chapter("Musik, Schnitt und Vorschau")
page(
    "music",
    "Schnitte zur Musik setzen",
    "Öffne „Frameboard“ und „Musikspur laden …“. Wähle zum Üben die Taktspur aus dem Beispielordner. Die erste Musikspur blendet die Spalten „Musikspur“ und „Lyrics“ ein.",
    fig(
        "musik",
        203,
        "Bei 6,46 Sekunden steht die rote Linie in Szene 02. Oben siehst du die Position im gesamten Stück.",
        (0.05, 0.18, 0.95, 0.72),
    ),
    pair(
        (
            "Die zwei Skalen lesen",
            "Der Regler oben zählt gleichmäßig durch das Stück. In jeder Zeile läuft die Zeit von oben nach unten. Die halbe Höhe bedeutet bei einer Viersekundenszene zwei Sekunden, bei einer kurzen Szene von 0,40 Sekunden nur 0,20 Sekunden.",
        ),
        (
            "Einen Einsatz suchen",
            "Klicke oder ziehe in der Wellenform. Ein Doppelklick spielt ab dieser Stelle. Bei fokussierter Musikspalte springen Pfeil auf und ab um je 0,05 Sekunden zurück oder vor. Mit Enter hörst du den Einsatz.",
        ),
    ),
    pair(
        (
            "Vom Blatt zum Rhythmus",
            "Für einen einzelnen Schnitt trägst du die gehörte Zeit als Beginn der nächsten Szene ein. Für eine ganze Folge öffne „Rhythmus“ neben dem Regler. Setze dort erst Marken. Die Bilder bleiben dabei an ihren bisherigen Stellen.",
        ),
        (
            "Den Text zuordnen",
            "Schreibe den passenden Abschnitt unter „Lyrics“ in dieselbe Zeile. Der Text bleibt bei der Szene. Prüfe ihn nach jedem Umsortieren erneut. Ein Klick auf den Spurnamen blendet Musikspur und Lyrics wieder ein.",
        ),
    ),
    tip(
        "Tondateien wechseln",
        "Über das Menü neben der Spur kannst du sie ersetzen, entfernen oder zum Anfang springen. Es gibt eine durchgehende Spur. Möglich sind MP3, M4A, AAC, FLAC, WAV, Ogg Vorbis, Opus, AIFF und WMA bis 70 MB.",
        "errors",
    ),
)

page(
    "rhythm",
    "Taktmarken nach Gehör setzen",
    "Öffne „Rhythmus“ neben der geladenen Musikspur. Oben siehst du das ganze Lied. Darunter liegen der vergrößerte Ausschnitt und die Szenen zur selben Zeit.",
    fig(
        "rhythmus",
        229,
        "Die ausgewählte Marke steht bei 4,50 Sekunden. Darunter beginnt die Nahaufnahme.",
        (0, 0.12, 1, 0.90),
    ),
    pair(
        (
            "Eine Stelle suchen",
            "Zoome mit dem Mausrad am Zeiger. Ziehe mit der linken Taste auf freier Fläche oder in der Übersicht, um den Ausschnitt zu verschieben. Auch Umschalt + Mausrad verschiebt ihn. „Ganzes Lied“ zeigt wieder alles.",
        ),
        (
            "Den Einsatz markieren",
            "Ein Rechtsklick setzt den Abspielkopf. Starte mit der Leertaste. Drücke M auf dem gehörten Einsatz. In der Pause setzt M die Marke am Mauszeiger über der Welle, außerhalb am Abspielkopf.",
        ),
    ),
    rows(
        (
            "R zum Probehören",
            "Zeige auf die Marke und drücke R. Du hörst je 0,75 Sekunden davor und danach. Außerhalb der Welle gilt zuerst die ausgewählte Marke, sonst der Abspielkopf.",
        ),
        (
            "Fein einstellen",
            "Klicke auf eine Marke und ziehe sie. Mit ← und → verschiebst du die Auswahl um 0,01 Sekunden, mit Umschalt um 0,10. Ohne Auswahl bewegst du den Abspielkopf. Entf löscht die gewählte Marke.",
        ),
    ),
    tip(
        "Schlag oder Akkord?",
        "Höre die Stelle einmal vor und einmal nach dem Akzent. Ein Schlag kann die Bewegung abschließen, der neue Akkord einen Blick eröffnen. Die größte Spitze in der Welle ist nur ein Hinweis.",
        "beats",
    ),
)

page(
    "beats",
    "Vorschläge im Takt prüfen",
    "Die Taktspur hat 120 Schläge pro Minute. Ein Schlag dauert eine halbe Sekunde. Höre zuerst den Puls, dann entscheide, welche Schläge einen Bildwechsel tragen.",
    fig(
        "vorschlag",
        177,
        "Gestrichelte Linien sind Vorschläge. Unten wählst du Tempo, Abstand und Bezugspunkt.",
        (0, 0.48, 1, 1),
    ),
    pair(
        (
            "Tempo und Abstand",
            "Klicke auf „Rhythmus vorschlagen“. Prüfe die Schätzung oder gib das Tempo in BPM ein. Wähle jeden Schlag oder jeden zweiten, vierten oder achten. Bei 120 BPM und jedem vierten Schlag liegen zwei Sekunden dazwischen.",
        ),
        (
            "Den Bezugspunkt setzen",
            "Wähle eine sichere Marke und klicke auf „An Auswahl ausrichten“. Mit 4,50 Sekunden als Bezug liegen die nächsten Sollpunkte bei 6,50 und 8,50. „Automatisch ausrichten“ löst den Bezug wieder.",
        ),
    ),
    rows(
        (
            "Eine Stelle behalten",
            "Die Vorschläge orientieren sich an nahen Pegelanstiegen. Höre mit R hinein. Für einen einzelnen Treffer pausiere, zeige auf die Linie und drücke M.",
        ),
        (
            "Mehrere übernehmen",
            "„Nur an Schnitten“ beschränkt die Auswahl auf passende bestehende Wechsel. Prüfe die Anzahl vor „Marken übernehmen“. Deine eigenen Marken bleiben erhalten. Die Szenen ändern sich erst im nächsten Schritt.",
        ),
        (
            "Tempowechsel",
            "Höre auch weiter hinten im Stück. Wandert der Puls aus dem Raster, setze die wichtigen Akzente von Hand. Lass bei einer gehaltenen Stimme bewusst Schläge frei.",
        ),
    ),
    tip(
        "Eine Marke darf ohne Schnitt bleiben",
        "Für ein langes Schlüsselbild können Marken als Hörhilfe stehen bleiben. Richte vorhandene Schnitte aus. Wenn du dagegen alle Szenen teilst, entstehen auch an diesen Stellen Bildgrenzen.",
        "cuts",
    ),
)

page(
    "cuts",
    "Was soll sich am Schnitt ändern?",
    "Exportiere zuerst eine Kopie deines Boards. Unten in „Rhythmus“ stehen drei Befehle. Wähle nach dem, was von deiner bisherigen Arbeit erhalten bleiben soll.",
    fig(
        "schnitte",
        103,
        "Vier Szenen und fünf Marken. Zwei Marken liegen noch innerhalb der letzten Einstellung.",
        (0, 0.68, 1, 1),
    ),
    wide(
        "Die Bildfolge stimmt schon → Schnitte ausrichten",
        "Verschiebt vorhandene innere Schnitte zur nächsten geeigneten Marke in höchstens 0,50 Sekunden Entfernung. Szenenzahl und Gesamtlänge bleiben gleich. Ein weiter entfernter Schnitt bleibt stehen. So kannst du lange Einstellungen über mehrere Schläge halten.",
    ),
    wide(
        "Das Bild soll einen weiteren Einsatz bekommen → Szenen teilen",
        "Jede Marke innerhalb einer Szene erzeugt eine neue Grenze. Ein vorhandener Schnitt zählt kein zweites Mal. Bild und Notizen bleiben erhalten. Lyrics und Dialog stehen im ersten Teil, der bisherige Übergang am Ende. Prüfe nun die neuen Zeilen und ersetze bei Bedarf das Bild.",
    ),
    wide(
        "Du beginnst mit einer leeren Bildfolge → Neue Szenen",
        "Ersetzt nach Bestätigung sämtliche bisherigen Szenen samt Texten und Vorlauf. Die leeren Abschnitte reichen vom Liedanfang über alle Marken bis zum Liedende. Musik, Marken und Galerie bleiben erhalten. Fünf Marken ergeben sechs leere Szenen.",
    ),
    rows(
        (
            "Vor dem Bestätigen",
            "Vergleiche die angezeigte Anzahl mit deinem Plan. Soll nur eine weitere Einstellung entstehen, prüfe, ob noch andere Marken mitten in Szenen liegen.",
        ),
        (
            "Danach",
            "Starte vor dem ersten geänderten Schnitt. Prüfe Bildanschluss, Text und Übergang. Strg + Z nimmt die Änderung zurück. „Alle Marken löschen“ lässt die geschnittenen Szenen bestehen.",
        ),
    ),
    tip(
        "Die Musik wechseln",
        "Beim Export bleiben die Taktmarken mit der Musik im Projekt. Mit einer neuen Spur beginnst du ohne Marken. Bewahre die alte Fassung für den Vergleich auf.",
        "study",
    ),
)

page(
    "study",
    "Übung „Am Gleis im Takt“",
    "Wann soll der Zug das Bild füllen? Vergleiche die fertige Datei „Am Gleis im Takt.frameboard.json“ mit deiner eigenen Fassung aus „Storyboard 01“.",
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
    pair(
        (
            "Die Einsätze finden",
            "Lade in „Storyboard 01“ die Taktspur.mp3. Wähle „Schnitt“ und entferne für ruhige Bilder die Kamerazeichen. Setze in „Rhythmus“ mit M Marken bei 4,50 / 8,50 / 12 / 14 / 16 Sekunden. Prüfe jede davon mit R.",
        ),
        (
            "Die Bilder einpassen",
            "Wähle „Schnitte ausrichten“. Aus 5 und 9 werden 4,50 und 8,50 Sekunden. Bei 12 stimmt der Einsatz schon. Die vier Szenen dauern jetzt 4,50 / 4 / 3,50 / 6 Sekunden.",
        ),
    ),
    aside(
        "bereich",
        222,
        181,
        (
            "Die Bilder verbinden",
            "Erweitere 01 in die nächste Szene. Klicke auf den Balken und wähle 03 als Ende. Lass die Szenen im Fenster laufen. Mit „Übernehmen“ bleibt der Bahnsteig zwölf Sekunden stehen.",
        ),
        (
            "Den Schluss halten",
            "Bei 12 füllt der Zug das Bild. Höre die Schläge bei 14 und 16. Lass dieses eine Bild bis zum Ende stehen, damit der Blick Zeit zum Ankommen hat.",
        ),
    ),
    tip(
        "Zwei Fassungen vergleichen",
        "„Szenen teilen“ erzeugt jetzt zwei weitere Zeilen. Setze dort andere Bilder ein und vergleiche mit dem gehaltenen Schluss. Welche Variante erzählt deutlicher, dass der Zug endlich da ist?",
        "transition",
    ),
)

page(
    "transition",
    "Übergänge zwischen Szenen",
    "Der Übergang gehört zur ausgehenden Szene. Er findet in deren letzten Sekunden statt. Die nächste Startmarke und die Gesamtlänge des Storyboards bleiben unverändert.",
    diagram(
        "Vier Sekunden Bild A mit 0,80 Sekunden Überblendung zu Bild B",
        [
            ("Zeile A", [(0, 0.64, "A allein", 0), (0.64, 0.8, "A + B", 4)]),
            ("Zeile B", [(0.8, 1, "B", 1)]),
        ],
        [(0, "0 s"), (0.64, "3,20 s"), (0.8, "4 s"), (1, "5 s")],
    ),
    pair(
        (
            "Einen Übergang wählen",
            "Klicke rechts unter der Szenendauer auf „Schnitt“ oder den aktuellen Übergang. Wähle „Überblendung“. Nimm für diese Übung eine Szene, auf die eine weitere Einstellung folgt.",
        ),
        (
            "Die Länge bestimmen",
            "Öffne die ausgehende Skizze. Klicke mit rechts und wähle „Übergang“. Stelle „Blendendauer“ auf 0,80 Sekunden. Die Dauer ist auf die Länge der ausgehenden Szene begrenzt. Bestätige mit „Fertig“.",
        ),
    ),
    rows(
        (
            "Schnitt",
            "Am Szenenende wechselt das Bild sofort. Der Export plant für diese Grenze keine zusätzliche Reserve ein.",
        ),
        (
            "Überblendung",
            "Das Folgebild wird allmählich sichtbar. Prüfe bei überlagerten Gesichtern, ob die Konturen während des Wechsels lesbar bleiben.",
        ),
        (
            "Schwarz oder Weiß",
            "Das Bild blendet zur gewählten Farbe und von dort zur nächsten Einstellung. In der letzten Szene bleibt die Farbe am Ende stehen.",
        ),
        (
            "Wischen und Iris",
            "Eine Kante gibt das Folgebild von links, rechts oder diagonal frei. Die Iris öffnet eine kreisförmige Fläche aus der Mitte.",
        ),
        (
            "Schieben",
            "Beide Bilder verschieben sich gemeinsam nach links oder rechts. Prüfe, wie die Richtung mit einer laufenden Kamerafahrt zusammenwirkt.",
        ),
    ),
    wide(
        "Den Übergang im Takt prüfen",
        "Für eine Überblendung, die bei Sekunde vier enden soll, muss die Marke der nächsten Szene bei vier Sekunden liegen. Spiele ab Sekunde drei. Bei 3,60 Sekunden sind beide Bilder gleich stark beteiligt. Falls dort der musikalische Akzent liegt, lass die Marke unverändert.",
    ),
    tip(
        "Einblendung, Übergang und Reserve",
        "Die Einblendung einer Ebene betrifft nur dieses Motiv. Der Szenenübergang wechselt das gesamte Bild. Die Schnittreserve ist zusätzliches Originalmaterial für die spätere Bearbeitung.",
        "handles",
    ),
)

page(
    "preview",
    "Die Filmvorschau prüfen",
    "Nutze die Vorschau für drei getrennte Durchläufe. Prüfe zuerst die Schnittfolge, dann die Bewegungen und zum Schluss die Einsätze zur Musik.",
    fig(
        "player",
        233,
        "Links unten steuerst du den Szenenwechsel. Der rote Regler setzt die Abspielposition.",
        (0.0, 0.32, 1, 1),
    ),
    pair(
        (
            "An der richtigen Stelle starten",
            "„Vorschau“ startet am Anfang oder bei geladener Musik an der aktuellen Position. Mit „Ab hier abspielen“ im Szenenmenü steigst du bei einer bestimmten Einstellung ein. Im Bildeditor startet R den Entwurf, bevor du ihn auf das Blatt übernimmst.",
        ),
        (
            "Eine Bewegung prüfen",
            "Klicke auf das Bild oder drücke die Leertaste für Pause. Ziehe den Regler vor den Beginn einer Fahrt. Prüfe beim erneuten Abspielen, ob sich das richtige Motiv bewegt und ob das Ziel lange genug stehen bleibt.",
        ),
    ),
    pair(
        (
            "Den Schnitt wiederholen",
            "Die Pfeiltasten links und rechts springen zur vorherigen oder nächsten Szene. Für eine Blende beginne in der ausgehenden Szene. Unten rechts wechselst du in die Vollbildansicht.",
        ),
        (
            "Zur Bearbeitung zurückkehren",
            "Mit Esc schließt du die Vorschau. Korrigiere im Editor entweder die Kamerafahrt oder die betroffene Ebene. Spiele denselben Abschnitt nochmals ab und übernimm danach den Entwurf mit „Fertig“.",
        ),
    ),
    tip(
        "Was die Vorschau zeigt",
        "Freihandlinien und sichtbare Ebenen erscheinen im Film. Regiepfeile, Hinweistext, Dialog und Lyrics dienen der Planung. Die Vorschau erzeugt keine gerenderte Videodatei.",
        "originals",
    ),
)

page(
    "originals",
    "Originalvideos synchron prüfen",
    "Sobald eine sichtbare Bildquelle eine Videomarke besitzt, erscheint oben in der Vorschau „Originalvideos“. Damit spielst du die Sequenzen gemeinsam ab.",
    fig(
        "originale",
        231,
        "Der gelbe Schalter aktiviert die Videowiedergabe für das Szenenbild und alle sichtbaren Videoebenen.",
        (0.0, 0, 1, 0.65),
    ),
    pair(
        (
            "Quellen verbinden",
            "Wähle bei Nachfrage die ursprüngliche Datei. Beim Einschalten startet die aktuelle Szene neu. Die App lädt Bilddaten nach und hält bei Bedarf die Wiedergabe kurz an, damit die Ebenen zusammenbleiben.",
        ),
        (
            "Die Einsätze vergleichen",
            "Das Szenenbild startet an seiner Marke. Eine Ebene mit „Von“ 1,50 beginnt erst 1,50 Sekunden nach Szenenbeginn mit ihrem markierten Bild. Bei einer Überblendung kann davor Quellmaterial als Vorlauf erscheinen.",
        ),
    ),
    rows(
        (
            "Bild und Ton",
            "Die Videos laufen in reduzierter Vorschauauflösung und Originalfarbe. Du hörst die Musikspur des Boards. Der Originalton lässt sich einzeln im Videoimport prüfen.",
        ),
        (
            "Maske und Bewegung",
            "Die Maske folgt dem geplanten Bewegungspfeil. Bewegt sich die Person aus der Kontur, teile die Einstellung für eine weitere Maske oder plane eine Motivverfolgung im Schnittprogramm.",
        ),
        (
            "„Standbild“",
            "Fehlt die Quelle, bleibt das Galeriebild sichtbar. Endet das Video zu früh, hält die Vorschau das letzte verfügbare Bild. Prüfe Dateiname, Einsatz und verbleibende Länge.",
        ),
    ),
    tip(
        "Vor dem Export",
        "Prüfe besonders den Moment, in dem eine Ebene später einsetzt. Notiere diesen Versatz für den Schnitt. Der Export liefert pro sichtbarer Videoebene Material für die ganze Szene.",
        "clips",
    ),
)

chapter("Ausgabe und Schnitt")
page(
    "share",
    "PDF und Projekt weitergeben",
    "Lege vor der Übergabe fest, wer das Board lesen, bearbeiten oder schneiden soll. Die drei Ausgaben enthalten unterschiedliche Informationen und erfüllen verschiedene Aufgaben.",
    rows(
        (
            "Zur Besprechung",
            "„Storyboard als PDF“ enthält Bilder und Anweisungen. Es lässt sich ohne Frameboard lesen und drucken.",
        ),
        (
            "Zum Weiterarbeiten",
            "„Projekt exportieren“ erzeugt die bearbeitbare Projektkopie. Bilder und geladene Musik sind eingebettet. Gib benötigte Originalvideos separat weiter.",
        ),
        (
            "Für den Videoschnitt",
            "„Videoclips für den Schnitt exportieren“ schreibt Originalausschnitte und eine Schnittliste. Lege das Storyboard-PDF für die Gestaltung dazu.",
        ),
    ),
    pair(
        (
            "Das Blatt vorbereiten",
            "Schließe den Editor, prüfe die Reihenfolge und blende alle benötigten Ebenen ein. Wähle unter „Frameboard“ je nach Zweck „Regiezeichen ausblenden“ oder „Regiezeichen einblenden“. Freihandlinien bleiben sichtbar.",
        ),
        (
            "Das PDF kontrollieren",
            "Wähle „Storyboard als PDF“ und öffne das Ergebnis. Jede Szene beginnt auf einer neuen Seite. Prüfe das Bild, den Kameravermerk, die Ebenenzeiten und alle ausgefüllten Notizen. Längere Texte können auf Folgeseiten stehen.",
        ),
    ),
    wide(
        "Eine bearbeitbare Übergabe testen",
        "Exportiere eine eindeutig benannte Projektkopie. Prüfe auf dem Zielrechner zuerst, ob dort noch ein Board gesichert werden muss. Öffne anschließend die Kopie. Vergleiche Szenenzahl und Laufzeit, spiele die Musik an und verbinde bei Bedarf die Videodateien über „Originalvideos“. Die Dateinamen und Inhalte der Originale müssen unverändert bleiben.",
    ),
    links(
        ("Welche Dateien brauchen Kolleginnen und Kollegen zum Start?", "start"),
        ("Wie sichere ich eine Fassung vor dem Projektwechsel?", "save"),
        ("Wie exportiere ich Schnittmaterial aus den Originalen?", "clips"),
    ),
    tip(
        "Ausgeblendete Notizen mitprüfen",
        "Das PDF enthält auch ausgefüllte Felder, deren Spalten du ausgeblendet hast. Die Projektkopie umfasst zudem die Galerie. Prüfe bei beiden Ausgaben, welche Inhalte du weitergeben möchtest.",
        "notes",
    ),
)

page(
    "clips",
    "Originalclips exportieren",
    "Die Desktop-App legt für jede Szene einen nummerierten Ordner an. Für das Szenenbild und jede sichtbare Ebene mit Videomarke erhältst du jeweils einen eigenen Clip.",
    pair(
        (
            "Quellen prüfen",
            "Öffne die Vorschau mit „Originalvideos“. Prüfe, ob die richtigen Dateien ab ihren Marken laufen. Blende nicht benötigte Ebenen mit dem Auge aus. Eine Ebene mit null Prozent Deckkraft wird ebenfalls übersprungen.",
        ),
        (
            "Zielordner wählen",
            "Öffne „Frameboard“ und wähle „Videoclips für den Schnitt exportieren“. Gib einen Zielordner mit genügend freiem Platz an. Jeder Durchlauf erhält einen neuen Projektordner. ProRes-Dateien können sehr groß werden.",
        ),
    ),
    pair(
        (
            "Dateien zuordnen",
            "Fehlt eine Verknüpfung, wähle die angeforderte Originaldatei. Frameboard prüft Name, Größe, Bildnummer und Zeitstempel. Ein Abbruch im Suchfenster überspringt diese Quelle. Der restliche Export kann weiterlaufen.",
        ),
        (
            "Den Bericht lesen",
            "Vergleiche die Zahl geschriebener Clips mit den erwarteten Quellen. Prüfe in „Schnittliste.csv“ alle Zeilen mit einem Status außer „ok“. Bei einem abgebrochenen Durchlauf bleiben fertige Clips erhalten.",
        ),
    ),
    rows(
        (
            "0001 - Vier Frames",
            "Der Ordnername beginnt mit der vierstelligen Szenennummer. Die Beispielszene liefert vier Dateien, wenn alle vier Ebenen aktiv und die Originale verfügbar sind.",
        ),
        (
            "0001_01_mask-1.mov",
            "Die erste Datei dieser Szene stammt aus der ersten Maskenebene. „main“ bezeichnet das Szenenbild, „pip“ ein Bildfenster, „split“ eine Teilfläche.",
        ),
        (
            "Bild und Ton",
            "Die MOV-Dateien enthalten ProRes 422 mit den Bildzeiten der Quelle. Falls Ton vorhanden ist, wird die erste Tonspur als PCM mit 48 kHz und 24 Bit übernommen.",
        ),
        (
            "Schnittliste.csv",
            "Die Liste im Projektordner verknüpft Szene, Bildquelle, Dateiname und Zeitwerte. Szenen ohne Videomarke erhalten einen leeren Ordner und einen Eintrag.",
        ),
    ),
    tip(
        "Die Komposition bleibt eine Schnittanweisung",
        "Zuschnitt, Drehung, Deckkraft, Masken, Übergänge, Bewegung und Musik werden im Schnittprogramm aufgebaut. Jeder Clip enthält das Quellbild über die Szenenlänge zuzüglich verfügbarer Reserven.",
        "handles",
    ),
)

page(
    "handles",
    "Schnittreserven berechnen",
    "Die Videomarke bezeichnet den ersten vorgesehenen Frame. Für eine Blende legt Frameboard zusätzliches Material vor und hinter dem geplanten Ausschnitt ab.",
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
            "Vorlauf  ·  0,80 s",
            "Die vorherige Szene endet mit einer Überblendung von 0,80 Sekunden. Das Quellmaterial beginnt rechnerisch bei 10,00 minus 0,80, also bei 9,20 Sekunden.",
        ),
        (
            "Nutzbereich  ·  3,00 s",
            "Die Szene dauert drei Sekunden. Ihr markiertes Bild bei 10,00 Sekunden liegt in der MOV-Datei bei 0,80 Sekunden. Das geplante Ende im Clip liegt bei 3,80 Sekunden.",
        ),
        (
            "Nachlauf  ·  0,50 s",
            "Der nächste Übergang dauert eine halbe Sekunde. Das Quellmaterial reicht bis 13,50 Sekunden. Mit beiden Reserven ergibt das 4,30 Sekunden Material.",
        ),
    ),
    wide(
        "Warum die Datei etwas länger sein kann",
        "Bei einem Übergang zwischen zwei Szenen erhält jeder betroffene Clip die volle Übergangsdauer auf seiner Seite der Grenze. Die App erweitert die äußeren Schnittgrenzen auf ganze Quellbilder. Bei einem harten Schnitt entfällt die Reserve an dieser Grenze. Verwende für den tatsächlichen Einstieg den Wert „ClipIn_s“ aus der Liste.",
    ),
    wide(
        "Eine später einsetzende Ebene platzieren",
        "Beginnt eine Szene auf der Schnittzeitleiste bei 20,00 Sekunden und eine Ebene darin bei „Von“ 1,50, setze das markierte Bild dieser Ebene bei 21,50 Sekunden. Kürze auf das geplante „Bis“. Die Schnittliste nennt den Start der gesamten Szene. Das Zeitfenster der Ebene entnimmst du dem Storyboard-PDF.",
    ),
    tip(
        "Wenn der Anfang oder das Ende fehlt",
        "Eine frühe Marke kann weniger Vorlauf liefern als gewünscht. Am Dateiende kann sogar der Nutzbereich zu kurz sein. Prüfe „Head_s“, „Tail_s“ und „Status“, bevor du eine Blende anlegst.",
        "csv",
    ),
)

page(
    "csv",
    "Die Schnittliste auswerten",
    "Öffne „Schnittliste.csv“ mit Semikolon als Feldtrenner und Punkt als Dezimalzeichen. Eine Szene mit mehreren Videoquellen belegt mehrere Zeilen. Zeiten sind in Sekunden angegeben.",
    rows(
        (
            "Scene, Title, Role",
            "Szenennummer, Titel und Funktion der Quelle. Ordne im Schnittprogramm zuerst die Zeilen derselben Szene zusammen.",
        ),
        (
            "TimelineStart_s, Duration_s",
            "Geplanter Szenenbeginn und Szenendauer im Board. Der Zeitpunkt einzelner Ebeneneinsätze steht im Storyboard-PDF.",
        ),
        (
            "Source, SourceMark_s",
            "Dateiname des Originals und Zeit der ausgewählten Marke darin. „SourceFrame_1based“ zählt die Bilder ab 1.",
        ),
        (
            "File, InFrame_0based",
            "Pfad zur MOV-Datei und Position des markierten Bilds darin. Hier beginnt die Zählung mit 0. Die Zahl ist um den Vorlauf versetzt.",
        ),
        (
            "ClipIn_s, ClipOut_s",
            "Anfang und Ende des Nutzbereichs in der MOV-Datei. Das Ende ist exklusiv. Das Bild genau am Endzeitpunkt gehört nicht mehr zum Nutzbereich.",
        ),
        (
            "Head_s, Tail_s",
            "Tatsächlich vorhandener Vorlauf und Nachlauf. Vergleiche beide mit den angeforderten Werten „HeadRequested_s“ und „TailRequested_s“.",
        ),
    ),
    wide(
        "Im Schnittprogramm anlegen",
        "Importiere die MOV-Dateien nach Szenenordnern, etwa in DaVinci Resolve. Richte das Bild bei „ClipIn_s“ auf den vorgesehenen Einsatz aus. Prüfe das erste verwendete Bild mit der Galeriekachel und vergleiche die Laufzeit. Achte besonders bei variabler Bildrate darauf, dass der Schnitt die Bildzeiten wie geplant interpretiert.",
    ),
    rows(
        (
            "ok",
            "Clip und angeforderte Reserven sind vorhanden. Prüfe anschließend die zeitliche Anordnung der Ebenen.",
        ),
        (
            "short_head, short_tail",
            "Vorlauf oder Nachlauf ist kürzer als geplant. Verkürze die Blende oder wähle eine Marke mit mehr Reserve.",
        ),
        (
            "short_source",
            "Die Aufnahme endet vor dem geplanten Szenenende. Kürze die Einstellung oder verwende einen früheren Einstieg.",
        ),
        (
            "no_video_source",
            "Die Szene enthält keine verwendbare Videomarke. Setze bei Bedarf eine Kachel mit Filmklappe ein und exportiere erneut.",
        ),
    ),
    tip(
        "Wenn eine Quelle übersprungen wurde",
        "„source_skipped“ weist auf eine ausgelassene Dateiauswahl hin. Bei „frame_time_mismatch“ passt die Bildzeit nicht zur Marke. Suche die ursprüngliche Datei und kontrolliere das Bild im Videoimport.",
        "mark",
    ),
)
chapter("Nachschlagen")
page(
    "keys",
    "Tastatur und Maus",
    "„Frameboard → Handbuch“ öffnet die Übersicht. F1 führt aus dem aktuellen Werkzeug zum passenden Abschnitt. Esc schließt die Hilfe. Kürzel gelten je nach aktivem Bereich.",
    rows(
        (
            "Strg + Z",
            "Zurück. Strg + Umschalt + Z geht vor, im Editor auch Strg + Y.",
        ),
        (
            "V oder P",
            "Im Editor schaltet V die Auswahl ein und aus. P aktiviert oder beendet den Freihandstift zum Überzeichnen vorhandener Linien.",
        ),
        (
            "M / R im Rhythmus",
            "M setzt die Marke. R spielt kurz um den Zeiger. Ziehen verschiebt die Ansicht oder Marke. Rechtsklick setzt die Position.",
        ),
        ("Entf", "Auswahl löschen, etwa eine Taktmarke oder eine entsperrte Ebene."),
        (
            "Leertaste + Ziehen",
            "Arbeitsansicht verschieben. Auch die mittlere Maustaste funktioniert. Das Mausrad zoomt am Zeiger. 0 zeigt das ganze Bild.",
        ),
        (
            "Umschalt / Alt",
            "Beim Zeichnen mit Umschalt schwenken, mit Alt einen Hinweis setzen. Beim Zauberstab mit Umschalt hinzufügen oder mit Alt entfernen.",
        ),
        (
            "Strg + Ziehen",
            "Zielrahmen für einen Zoom setzen. Strg + Umschalt beim Ziehen legt den Startrahmen fest.",
        ),
        (
            "F2 / Alt + Pfeiltaste",
            "Bei fokussiertem Ebenennamen mit F2 umbenennen. In der Zeile mit Alt plus Pfeil auf oder ab die Reihenfolge ändern.",
        ),
        (
            "I / Alt + Mausrad",
            "I kehrt die Zauberstabauswahl um. Alt + Mausrad ändert im Zauberstab die Pinselgröße, bei aktivem Quellmotiv dessen Größe.",
        ),
        (
            "Enter",
            "Text, Zuschnitt oder Zauberstab bestätigen. In der Szenenübersicht zur gewählten Nummer springen.",
        ),
        (
            "R / Esc",
            "Im Editor spielt R den Entwurf ab. Esc kehrt aus der Vorschau zurück. „Fertig“ oder Strg + S übernimmt, „Abbrechen“ verwirft.",
        ),
        (
            "K / Leertaste",
            "Im Videoimport mit K abspielen oder pausieren. Leertaste übernimmt das aktuelle Einzelbild. Auf dem Musikboard und im Player startet oder pausiert sie.",
        ),
        (
            "Pfeil links / rechts",
            "In „Rhythmus“ 0,01 s, mit Umschalt 0,10 s. Im Videoimport ein oder zehn Bilder. Im Player die Szene wechseln.",
        ),
    ),
    tip(
        "Wenn eine Taste unerwartet reagiert",
        "Verlasse das Textfeld. Esc kann im Editor den Entwurf verwerfen. „Fertig“ speichert ihn.",
        "editor",
    ),
)

page(
    "errors",
    "Fehler gezielt eingrenzen",
    "Verändere jeweils nur eine Einstellung und spiele dieselbe Stelle erneut ab. So lässt sich unterscheiden, ob die Ursache in der Quelle oder in der Szene liegt.",
    rows(
        (
            "Marke ohne Schnitt",
            "M markiert nur. Zum Ausrichten darf die Marke höchstens 0,50 Sekunden entfernt sein. „Szenen teilen“ erzeugt neue Grenzen.",
        ),
        (
            "Bild hat freie Ränder",
            "Wähle „Rahmen ausfüllen“ im Editor. Schiebe danach mit „Bild zuschneiden“ das Motiv zurück in den sichtbaren Bereich.",
        ),
        (
            "Falsches Bild ersetzt",
            "Strg + Z holt das Bild zurück. Füge eine Ebene per Rechtsklick auf die Galeriekachel ein.",
        ),
        (
            "Ebene fehlt im Film",
            "Prüfe Auge, Deckkraft und Zeitfenster. Bei einer Kette gilt der Bereich ab der ersten Szene. Prüfe am Balken die Endszene.",
        ),
        (
            "Kontur reagiert nicht",
            "Löse das Schloss und wähle die Ebene in der Liste. Vergrößere die Arbeitsansicht. Ziehe einen einzelnen Punkt für die Kante oder das ausgewählte Quellmotiv für die Position.",
        ),
        (
            "Auswahl läuft aus",
            "Verringere die Toleranz mit einer Bewegung nach links. Versuche die umgekehrte Auswahl über I oder zeichne die schwierige Kontur von Hand.",
        ),
        (
            "Ordner wirkt leer",
            "Öffne denselben Pfad im Dateimanager. Prüfe, ob die Freigabe verbunden ist. Wähle den Ordner mit den tatsächlichen Videodateien und lösche einen aktiven Suchfilter.",
        ),
        (
            "Kein Kapitelmenü",
            "Prüfe mit „Probefilm.mkv“, ob die Auswahl erscheint. Nur Dateien mit eingebetteten Kapitelmarken bieten Kapitelsprünge.",
        ),
        (
            "Nur ein Standbild",
            "Prüfe die Filmklappe der Bildquelle, dann „Originalvideos“. Verbinde das unveränderte Video. Im Probefilm zeigen längere Abschnitte dieselbe Zeichnung.",
        ),
        (
            "Musik bleibt stumm",
            "Prüfe Spur und Position. Endet die Musik vor der letzten Szene, läuft das Bild stumm weiter. Teste die Taktspur. Bei einem Ladefehler prüfe Dateigröße und Länge.",
        ),
        (
            "Export ohne Clip",
            "Prüfe zuerst die Spalte „Status“ in der Schnittliste. Ein normal geladenes PNG hat keine Videomarke. Verwende den Frame direkt aus dem Videoimport.",
        ),
    ),
    tip(
        "Wenn die App nicht startet",
        "Entpacke das ZIP vollständig in einen lokalen Ordner. Prüfe unter Windows die WebView2-Dateien und unter Linux die Ausgabe von sh Start.sh. Die README nennt die benötigten Bibliotheken.",
        "start",
    ),
)

page(
    "index",
    "Stichwortregister",
    "Klicke auf ein Stichwort für den ersten Treffer oder direkt auf die gewünschte Seitenzahl. Die zweite Fundstelle führt häufig zu einer Übung oder einer weiterführenden Erklärung.",
    (
        "register",
        [
            ("Abbrechen", ["editor", "look"]),
            ("Abspielen", ["preview", "originals"]),
            ("Am Gleis im Takt", ["study"]),
            ("Auswahl", ["editor", "wand"]),
            ("Bewegungspfeil", ["move", "ten"]),
            ("Bild im Bild", ["windows", "spans"]),
            ("Bildausschnitt", ["crop", "windows"]),
            ("Bildnummer", ["mark", "csv"]),
            ("Bildquelle", ["layers", "windows"]),
            ("Bildspuren", ["spans", "study"]),
            ("Blendendauer", ["transition", "handles"]),
            ("BPM", ["beats"]),
            ("Deckkraft", ["look", "move"]),
            ("Dialog", ["notes"]),
            ("Drehung", ["look"]),
            ("Ebenenliste", ["manage", "ten"]),
            ("Einblendung", ["move", "transition"]),
            ("Einzelbild", ["mark", "four"]),
            ("Export", ["share", "clips"]),
            ("Filter", ["crop"]),
            ("Filmklappe", ["mark", "four"]),
            ("Freistellung", ["mask", "wand"]),
            ("Galerie", ["gallery", "layers"]),
            ("Hintergrund", ["crop", "mask"]),
            ("Kamerafahrt", ["camera", "cue"]),
            ("Kapitel", ["import", "mark"]),
        ],
        [
            ("Konturpunkte", ["mask", "wand"]),
            ("Lyrics", ["music", "notes"]),
            ("Maske", ["mask", "originals"]),
            ("Musikspur", ["music", "errors"]),
            ("Originalvideos", ["originals", "clips"]),
            ("PDF", ["share"]),
            ("Projektwechsel", ["save", "share"]),
            ("Regiezeichen", ["camera", "share"]),
            ("Rhythmus", ["rhythm", "beats"]),
            ("Rückgängig", ["save", "keys"]),
            ("Schnitte ausrichten", ["cuts", "study"]),
            ("Schnittliste", ["csv", "handles"]),
            ("Schnittreserve", ["handles", "clips"]),
            ("Schwenk", ["camera", "cue"]),
            ("Spalten", ["notes", "music"]),
            ("Spiegeln", ["look"]),
            ("Splitscreen", ["windows"]),
            ("Sprache", ["start"]),
            ("Startzeit", ["times", "music"]),
            ("Szenen teilen", ["cuts"]),
            ("Szenenübersicht", ["rail"]),
            ("Taktmarken", ["rhythm", "cuts"]),
            ("Tastenkürzel", ["keys"]),
            ("Videomarke", ["mark", "originals"]),
            ("Zauberstab", ["wand", "errors"]),
            ("Zeitfenster", ["move", "cue"]),
            ("Zoom", ["camera", "crop"]),
        ],
    ),
    tip(
        "Zum Einstieg",
        "Der erste Durchlauf führt dich vom Bearbeiten einer Anweisung bis zum Kontrollieren des Schnitts. Im Inhalt findest du die vollständige Reihenfolge aller Kapitel.",
        "tour",
    ),
)
