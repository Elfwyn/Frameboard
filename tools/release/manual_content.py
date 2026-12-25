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


def steps(first, *items):
    return ("steps", first, items)


def rows(*items):
    return ("rows", *items)


def diagram(title, rows, ticks):
    return ("scheme", title, rows, ticks)


def links(*items):
    return ("cross", *items)


def tip(title, text, key=None):
    return title, text, key


chapter("Wie plane ich die Szenen?")
page(
    "scenes",
    "Wie lese ich das Storyboard?",
    "Stell dir das Storyboard wie einen Film auf Papier vor. Du liest es von oben nach unten. Jede Zeile zeigt eine Szene und gibt an, wie lange sie im Film zu sehen ist.",
    fig(
        [("blatt", (0, 0, 1, 0.62))], 212,
        "Über die Nummer (1) öffnest du das Menü. Rechts findest du Regiehinweise (2), Dauer (3) und Vorschau (4).",
        points=[
            (0.052, 0.63, 0.052, 0.49),
            (0.618, 0.727, 0.618, 0.63),
            (0.824, 0.653, 0.827, 0.45),
            (0.832, 0.134, 0.832, 0.083),
        ],
    ),
    rows(
        (
            "Szenenzeile",
            "Klicke in eine Zeile. Die Nummer der Szene wird farbig hinterlegt. Die Befehle im Menüband gelten jetzt für diese Szene. Klicke auf die rote Nummer, um das Szenenmenü zu öffnen.",
        ),
        (
            "Szenenbild",
            "Klicke auf das Bild, um es zu bearbeiten. Mit einem Rechtsklick kannst du ein anderes Bild wählen, den Ausschnitt ändern oder das Bild in der nächsten Szene weiterverwenden.",
        ),
        (
            "Text und Zeit",
            "Klicke auf den Titel oder eine Anweisung, um den Text zu ändern. Die Zeit im Bild zeigt dir, wann die Szene beginnt. In der Spalte „Dauer“ steht, wie lange sie zu sehen ist.",
        ),
        (
            "Rechter Rand",
            "Klicke rechts auf ein kleines Vorschaubild, um zu dieser Szene zu springen. Bei langen Storyboards zeigt ein schmaler Streifen die gesamte Reihenfolge.",
        ),
    ),
    links(
        ("Wie füge ich Szenen ein, verschiebe oder lösche sie?", "sceneMenu"),
        ("Wie lege ich Startzeit, Dauer und Vorlauf fest?", "times"),
    ),
    tip(
        "Wie wechsle ich zwischen den Ansichten?",
        "In der Kopfzeile öffnest du die „Konzeptgalerie“ oder die „Vorschau“. Wenn du mit Strg + F1 das Menüband einblendest, findest du beide Schaltflächen rechts neben den Reitern.",
        "interface",
    ),
)

page(
    "sceneMenu",
    "Wie ändere ich die Szenenfolge?",
    "Klicke auf die rote Nummer der Szene, die du ändern möchtest. Du kannst das Menü auch mit einem Rechtsklick in die Zeile oder durch langes Drücken öffnen.",
    fig(
        [("blatt", (0, 0.176, 1, 0.675))], 171,
        "Die rote Nummer gehört zur ganzen Szene. Die Zeitmarke in der Skizze bestimmt ihren Beginn.",
    ),
    rows(
        (
            "Einfügen",
            "Wähle „Darüber einfügen“ oder „Darunter einfügen“, um eine neue Zeile vor oder nach der Szene anzulegen. Mit „Szene hinzufügen“ fügst du am Ende eine leere Szene ein.",
        ),
        (
            "Duplizieren",
            "Wähle „Duplizieren“, wenn du eine ähnliche Szene brauchst. Du kannst die Kopie ändern, ohne das Original zu verändern. Für dasselbe Bild in mehreren Szenen eignet sich eine Bildspur.",
        ),
        (
            "Verschieben",
            "Ziehe die rote Nummer an die gewünschte Stelle. Mit „Nach oben“ oder „Nach unten“ verschiebst du die Szene um eine Zeile. Frameboard passt Nummern und Startzeiten an.",
        ),
        (
            "Ab hier abspielen",
            "Die Vorschau beginnt mit der gewählten Szene. Wenn du auch den Übergang zu dieser Szene sehen möchtest, starte die Vorschau eine Zeile früher.",
        ),
        (
            "Szene löschen",
            "Wenn du die erste Szene einer Bildspur löschst, entfernst du auch die gemeinsamen Ebenen dieser Szene. Prüfe deshalb die Rückfrage. Mit Strg + Z holst du die Szene zurück.",
        ),
    ),
    wide(
        "Was verschiebe ich mit der Szene?",
        "Wenn du eine Szene verschiebst, nimmst du ihr Bild, ihre Notizen, ihren Liedtext, ihre Dauer und den Übergang zur nächsten Szene mit. Die Taktmarken bleiben an derselben Stelle im Lied.",
    ),
    tip(
        "Was passiert mit gemeinsamen Bildspuren?",
        "Eine Bildspur reicht von einer Szene bis zu einer anderen. Wenn du Szenen neu anordnest, prüfe anschließend, in welchen Szenen das gemeinsame Bild zu sehen ist.",
        "spans",
    ),
)

page(
    "times",
    "Wann beginnt und endet eine Szene?",
    "Die Zeit im Szenenbild gibt an, wie viel Zeit seit Beginn des Projekts vergangen ist. Jede Szene beginnt, sobald die vorherige endet.",
    rows(
        (
            "Dauer",
            "Klicke in der Spalte „Dauer“ auf die Zahl. Gib die Länge in Sekunden ein und drücke die Eingabetaste. Der Anfang bleibt gleich. Verlängerst du die Szene, beginnen die folgenden Szenen später.",
        ),
        (
            "Erste Startzeit",
            "Bei 0,00 siehst du sofort das erste Bild. Gibst du zum Beispiel 2,00 ein, bleibt das Bild zwei Sekunden lang schwarz. Die Musik beginnt trotzdem sofort.",
        ),
        (
            "Weitere Startzeiten",
            "Die gewählte Szene muss später als ihre Vorgängerin beginnen. Verschiebst du den Beginn, ändert sich nur die Länge der vorigen Szene. Die gewählte Szene behält ihre Dauer.",
        ),
        (
            "Zahlenformat",
            "Du kannst 3,48 Sekunden als 3,48 oder 00:03.48 eingeben. Die Dauer lässt sich auf eine Hundertstelsekunde genau zwischen 0,01 und 86.400 Sekunden einstellen.",
        ),
    ),
    diagram(
        "Was passiert, wenn Szene 02 eine Sekunde früher beginnt?",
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
        "Wie behalte ich die Startzeit von Szene 03 bei?",
        "Im Beispiel beginnt Szene 02 nach vier statt nach fünf Sekunden. Dadurch beginnt Szene 03 schon nach acht Sekunden. Soll sie wie bisher nach neun Sekunden beginnen, verlängere Szene 02 auf fünf Sekunden.",
    ),
    wide(
        "Wann beginnen Bewegungen und Einblendungen?",
        "Beginnt eine Kamerafahrt in der Mitte der Szene, bleibt das auch so, wenn du die Szene verlängerst. Für eine Ebene, die mehrere Szenen verbindet, zählt die Dauer der ganzen Bildspur.",
    ),
    tip(
        "Was ist der Unterschied zwischen Startzeit und Videomarke?",
        "Die Videomarke legt fest, welches Bild aus dem Video du zuerst siehst. Die Startzeit bestimmt, wann es im Storyboard erscheint. Verschiebst du die Szene, beginnt sie weiterhin mit demselben Videobild.",
        "mark",
    ),
)

page(
    "notes",
    "Wie füge ich Notizen hinzu?",
    "Neben jedem Bild kannst du aufschreiben, was in der Szene passiert und wie sie aussehen oder klingen soll. Du entscheidest, welche Spalten du dafür brauchst.",
    aside(
        "spalten", 132, 319,
        (
            "Wie wähle ich die Spalten aus?",
            "Klicke mit der rechten Maustaste auf einen Spaltentitel. Du findest „Spalten“ auch im Reiter „Storyboard“ oder im Menü „Frameboard“. Mit „Zurücksetzen“ siehst du wieder Handlung, Regie und Ton.",
        ),
        (
            "Wie bearbeite ich einen Text?",
            "Klicke in das gewünschte Feld und schreibe deinen Text. Die Zeile wächst mit dem Text. Solange du im Feld schreibst, gelten die Tastenkürzel nur für diesen Text.",
        ),
        (
            "Wo steht der Liedtext?",
            "Schreibe den Liedtext zur Szene in „Lyrics“. Für Musiknotizen und Dialoge kannst du das Tonfeld oder eigene Spalten verwenden. In der Musikspur siehst du die Wellenform des Liedes.",
        ),
    ),
    rows(
        (
            "Handlung und Regie",
            "Beschreibe unter „Handlung“, was im Bild passiert. Unter „Regie“ hältst du zum Beispiel fest, ob die Kamera ein Gesicht aus der Nähe oder die ganze Person zeigt.",
        ),
        (
            "Figuren und Licht",
            "Unter „Mimik & Verhalten“ beschreibst du Gesten und Gesichtsausdrücke. Unter „Stimmung“ hältst du die Atmosphäre fest. Unter „Licht & Farbe“ beschreibst du die Beleuchtung.",
        ),
        (
            "Effekte und Ton",
            "Deine Notizen erinnern dich beim Dreh an Geräusche oder Effekte. In der Vorschau hörst du die geladene Musik und siehst die Bewegungen, die du im Bildeditor angelegt hast.",
        ),
    ),
    tip(
        "Was passiert mit ausgeblendeten Texten?",
        "Wenn du eine Spalte ausblendest, bleiben deine Einträge gespeichert. Sie erscheinen auch im PDF des Storyboards. Beim Export der Projektdatei bleibt deine Spaltenauswahl erhalten.",
        "share",
    ),
)

page(
    "rail",
    "Wie finde ich eine bestimmte Szene?",
    "Am rechten Rand siehst du die Szenen als kleine Bilder in derselben Reihenfolge wie im Storyboard. So kannst du eine Szene suchen, ohne das ganze Blatt durchzublättern.",
    aside(
        "leiste", 233, 294,
        (
            "Wie erkenne ich die Szene?",
            "Bewege den Mauszeiger über ein Bild. In der vergrößerten Vorschau siehst du Nummer, Titel, Beginn und Dauer der Szene. Vergleiche bei ähnlichen Bildern die Startzeiten.",
        ),
        (
            "Wie springe ich zur Szene?",
            "Klicke auf das kleine Bild. Frameboard zeigt die passende Zeile und setzt die Musik auf den Szenenanfang. Drücke die Leertaste, um die Musik zu hören.",
        ),
        (
            "Wie suche ich nach der Szenennummer?",
            "Gib oben die Szenennummer ein und drücke die Eingabetaste.",
        ),
        crop=(0.61, 0, 1, 1),
    ),
    rows(
        (
            "Lange Storyboards",
            "Wenn du viele Szenen hast, siehst du ganz rechts einen Streifen mit allen Szenen. Klicke auf eine Stelle oder ziehe den Mauszeiger darüber, um den sichtbaren Bereich zu wechseln.",
        ),
        (
            "Mausrad",
            "Bewege den Mauszeiger über die kleinen Bilder und drehe das Mausrad, um die benachbarten Szenen zu sehen.",
        ),
        (
            "Tastatur",
            "Mit den Pfeiltasten oder Bild auf und Bild ab wechselst du die Vorschau. Pos1 zeigt die erste Szene und Ende die letzte. Die Eingabetaste öffnet die gewählte Zeile.",
        ),
    ),
    tip(
        "Wie unterscheide ich ähnliche Szenen?",
        "Wenn der Hintergrund gleich bleibt, achte auf Veränderungen im kleinen Bildfenster. In der Spalte „Bildspuren“ zeigen die Balken, wie lange jedes Bild sichtbar ist.",
        "spans",
    ),
)

page(
    "spans",
    "Wie nutze ich eine Bildspur?",
    "Soll der Bahnsteig im Hintergrund bleiben, während du nacheinander verschiedene Figuren zeigst? Verbinde die Szenen mit einer Bildspur.",
    aside(
        "spuren", 203, 266,
        (
            "Was zeigen die Balken?",
            "Sobald eine Ebene mehrere Szenen verbindet, erscheint die Spalte „Bildspuren“. Ein durchgehender Balken zeigt, wo das Bild sichtbar bleibt. Über den Spaltentitel kannst du die Spalte ausblenden.",
        ),
        (
            "Wie verbinde ich die Szenen?",
            "Klicke mit der rechten Maustaste auf das Bild und wähle „In die nächste Szene erweitern“ oder „In die vorige Szene erweitern“. Ziehe am Balken, um die Länge zu ändern. Mit Esc brichst du das Ziehen ab.",
        ),
        crop=(0.023, 0.137, 0.365, 0.797),
    ),
    rows(
        (
            "Eigenschaften",
            "Klicke auf den Balken. Wähle die „Bildquelle“ und die Position des Fensters. Gib unter „Bis einschließlich Szene“ die letzte Szene der Spur an. Prüfe die Vorschau und klicke auf „Übernehmen“.",
        ),
        (
            "Bild im Bild",
            "Wähle „Szenen im Fenster, Bildquelle als Hintergrund“, damit der Bahnsteig groß bleibt. Sonst erscheint das gemeinsame Bild im kleinen Fenster vor wechselnden Szenenbildern.",
        ),
        (
            "Änderungen",
            "Änderst du das Bild in der ersten Szene der Spur, gilt die Änderung für die ganze Spur. Neue Szenen zwischen Anfang und Ende gehören automatisch dazu.",
        ),
        (
            "Entfernen",
            "Klicke auf den Papierkorb, um die gemeinsame Ebene zu löschen. Wenn keine Ebene mehr mehrere Szenen verbindet, verschwindet die Spalte.",
        ),
    ),
    tip(
        "Woran erkenne ich eine gemeinsame Ebene?",
        "Unter dem Namen einer gemeinsamen Ebene steht der Bereich, etwa „01–03“ für die ersten drei Szenen. Du kannst ihr Fenster auch in einer späteren Szene verschieben. Mit „Skizze bearbeiten“ gelangst du zur ersten Szene der Spur.",
        "manage",
    ),
)

chapter("Wie sammle ich Bilder?")
page(
    "gallery",
    "Wie sammle ich Bilder in der Galerie?",
    "Öffne im Storyboard die „Konzeptgalerie“. Hier sammelst du Bilddateien, Einzelbilder aus Videos und fertige Szenen als Standbilder für dein Projekt.",
    fig(
        [("galerie", (0, 0.17, 1, 0.801))], 215,
        "Die Zahlen unter den Bildern geben ihre Reihenfolge in der Galerie an.",
    ),
    rows(
        (
            "Hinzufügen",
            "Wähle „Bilder hinzufügen“, ziehe Dateien in die Galerie oder füge Bilder aus der Zwischenablage ein. Jede PNG-, JPEG- oder WebP-Datei darf bis zu 20 MB groß sein.",
        ),
        (
            "Auswahl",
            "Klicke auf den Kreis an der Kachel, um das Bild für die Befehle im Menüband auszuwählen. Gib dem Bild unter der Kachel einen Namen, an dem du es später wiedererkennst.",
        ),
        (
            "Großansicht",
            "Klicke auf das Bild, um es zu vergrößern. Mit den Pfeiltasten wechselst du zum nächsten oder vorherigen Bild. Mit Esc oder einem weiteren Klick schließt du die Ansicht.",
        ),
        (
            "Verwendung",
            "Klicke mit der rechten Maustaste auf die Kachel. Wähle „In Szene einsetzen“ und dann die Zielszene. Notizen und Ebenen bleiben erhalten. „Als neue Szene einfügen“ hängt eine Zeile an. Beide Befehle bringen dich zurück zum Storyboard.",
        ),
        (
            "Entfernen",
            "Mit „Aus Galerie entfernen“ löschst du die Kachel. Wenn du das Bild schon in einer Szene verwendest, bleibt es dort erhalten.",
        ),
    ),
    tip(
        "Wie vermeide ich eine leere erste Szene?",
        "Ein neues Storyboard hat schon eine Zeile. Wähle für das erste Bild „In Szene einsetzen“ und dann „01 · Ohne Titel“. Öffne die Galerie erneut. Wähle erst beim zweiten Bild „Als neue Szene einfügen“.",
        "firstPictures",
    ),
)

page(
    "import",
    "Wie öffne ich ein Video?",
    "Wähle in der Konzeptgalerie „Video importieren“ und öffne die gewünschte Datei. Unter dem großen Vorschaubild siehst du einen Filmstreifen und die Zeitleiste.",
    fig(
        [("video", "fit")], 262,
        "Die Dreiecke auf der Zeitleiste zeigen dir, wo die Kapitel aus dem Kapitelmenü beginnen.",
    ),
    rows(
        (
            "Einzeldatei",
            "Frameboard ermittelt zuerst, wann die einzelnen Bilder im Video erscheinen. Danach siehst du die Vorschau. Bei großen Dateien auf einem Netzlaufwerk kann das etwas dauern.",
        ),
        (
            "Ordner",
            "Klicke auf das Ordnersymbol und wähle den Ordner mit deinen Videos aus. Du kannst nach Dateinamen oder Unterordnern suchen. Das Ordnersymbol oben links bringt dich zurück zur Liste.",
        ),
        (
            "Kapitel",
            "Im Kapitelmenü siehst du die Nummer, den Titel und die Startzeit jedes Kapitels. Wähle ein Kapitel, um zum ersten Bild zu springen. Mit den Tasten Bild auf und Bild ab wechselst du das Kapitel.",
        ),
        (
            "Ohne Kapitel",
            "Wenn dein Video keine Kapitel hat, kannst du die gewünschte Stelle über die Zeitleiste, den Filmstreifen oder die Eingabefelder suchen.",
        ),
    ),
    tip(
        "Wie öffne ich Videos von einem Netzlaufwerk?",
        "Wenn die Videos auf einem Netzwerkspeicher liegen, öffne den freigegebenen Ordner zuerst im Dateimanager. Frameboard braucht Zugriff auf die Dateien. Die Webadresse des Medienservers reicht dafür nicht aus.",
        "errors",
    ),
)

page(
    "mark",
    "Wie speichere ich ein Videobild?",
    "Wenn du ein Einzelbild aus einem Video speicherst, merkt sich Frameboard auch die Stelle im Original. Diese Verbindung heißt Videomarke.",
    fig(
        [("video", (0, 0.717, 1, 1))], 96,
        "Auf dem Filmstreifen hat das erste Bild die Nummer 1. Auf der Zeitleiste beginnt das Video bei 0 Sekunden.",
    ),
    rows(
        (
            "Position",
            "Klicke auf die Zeitleiste oder ziehe den Zeiger darüber. Das Video hält an der gewählten Stelle an. Du kannst auch direkt auf ein Bild im Filmstreifen klicken.",
        ),
        (
            "Wiedergabe",
            "Drücke K oder klicke auf das große Bild, um das Video zu starten oder anzuhalten. Du hörst die erste verfügbare Tonspur des Videos. Die Musik im Storyboard bleibt unverändert.",
        ),
        (
            "Einzelbild",
            "Mit dem Mausrad oder den Pfeiltasten wechselst du zum benachbarten Bild. Halte Umschalt gedrückt, um zehn Bilder zu springen. Pos1 zeigt das erste und Ende das letzte Bild.",
        ),
        (
            "Direkteingabe",
            "Gib eine Zeit oder eine Bildnummer ein und drücke die Eingabetaste. Bei Videos mit wechselnder Bildrate können einzelne Bilder unterschiedlich lange zu sehen sein.",
        ),
    ),
    aside(
        "video-karte", 172, 152,
        (
            "Wie übernehme ich das Bild in die Galerie?",
            "Drücke die Leertaste oder klicke auf „In Galerie übernehmen“. Frameboard speichert das Bild als PNG in der ursprünglichen Auflösung. Du kannst gleich weitere Bilder auswählen. Mit Esc kehrst du zur Galerie zurück.",
        ),
    ),
    tip(
        "Was zeigt die Filmklappe an?",
        "Die Filmklappe zeigt dir, aus welcher Datei das Bild stammt. Im Hinweis findest du Bildnummer, Zeit und gegebenenfalls Kapitel und Unterordner. Diese Angaben bleiben erhalten, wenn du die Kachel umbenennst.",
        "four",
    ),
)

page(
    "four",
    "Woher stammen meine Videobilder?",
    "Dein Projekt enthält die gespeicherten Einzelbilder. Die Videos bleiben dort, wo du sie geöffnet hast. Jede Ebene kann ein Bild aus einem anderen Video zeigen.",
    fig(
        [("vier-frames", None)], 232,
        "Die beiden freigestellten Figuren und die beiden Bildfenster haben jeweils eine eigene Videomarke.",
    ),
    rows(
        (
            "Quelle finden",
            "Klicke mit der rechten Maustaste auf die Kachel und wähle „Im Quellvideo finden …“. Wähle die Datei aus. Frameboard prüft Name und Größe und springt zum gespeicherten Bild.",
        ),
        (
            "Standbild",
            "Auch wenn du das Originalvideo gerade nicht zur Hand hast, kannst du das gespeicherte Bild zuschneiden und im Storyboard verschieben.",
        ),
        (
            "Originalwiedergabe",
            "Wenn du in der Vorschau „Originalvideos“ einschaltest, beginnt jeder Ausschnitt an seiner Videomarke. Wann du ihn siehst, hängt vom Zeitfenster seiner Ebene ab.",
        ),
        (
            "Schnittexport",
            "Verwendest du dasselbe Video mehrmals, findest du jeden Ausschnitt einzeln in der Schnittliste. So können aus einem Video mehrere Dateien für den Schnitt entstehen.",
        ),
    ),
    tip(
        "Welche Dateien gebe ich weiter?",
        "Gib die Projektdatei und die unveränderten Videos weiter. Die Projektdatei allein reicht aus, um die Standbilder zu bearbeiten. Für bewegte Bilder und den Export der Clips braucht Frameboard die Originale.",
        "originals",
    ),
)

chapter("Wie passe ich Szenen an Musik an?")
page(
    "rhythm",
    "Wie setze ich Taktmarken?",
    "Wähle im Menü „Frameboard“ den Befehl „Musikspur laden …“ und öffne ein Lied. Klicke dann neben der Musikspur auf „Rhythmus“. Unten siehst du die Szenen zur Musik.",
    fig(
        [("rhythmus", (0, 0.12, 1, 0.9))], 180,
        "Die Wellenform zeigt die Musik über den Szenen. Du kannst auch mitten in einer Szene eine Marke setzen.",
    ),
    rows(
        (
            "Zoom und Ausschnitt",
            "Drehe das Mausrad, um die Stelle unter dem Zeiger zu vergrößern. Ziehe in der Übersicht oder auf einer freien Fläche, um den Ausschnitt zu verschieben. Mit „Ganzes Lied“ siehst du wieder alles.",
        ),
        (
            "Abspielkopf",
            "Klicke mit der rechten Maustaste an die Stelle, die du hören möchtest. Mit der Leertaste startest und stoppst du die Wiedergabe.",
        ),
        (
            "M · Marke setzen",
            "Drücke M, sobald du den Schlag hörst. In der Pause setzt du mit M eine Marke unter dem Mauszeiger. Liegt der Zeiger außerhalb der Welle, zählt die aktuelle Abspielposition.",
        ),
        (
            "Marke verschieben",
            "Ziehe eine Marke an die gewünschte Stelle. Mit Esc brichst du das Verschieben ab. Um eine Marke zu löschen, klicke sie an und drücke Entf oder die Rücktaste.",
        ),
        (
            "R · Probehören",
            "Mit R hörst du je 0,75 Sekunden vor und nach der Stelle unter dem Mauszeiger. Liegt er außerhalb der Welle, hörst du die gewählte Marke oder die aktuelle Abspielposition.",
        ),
    ),
    links(("Wie lade ich Musik und füge Liedtext ein?", "music")),
    tip(
        "Wie korrigiere ich eine Marke ganz genau?",
        "Wähle eine Marke aus. Mit der linken oder rechten Pfeiltaste verschiebst du sie um 0,01 Sekunden, mit Umschalt um 0,10 Sekunden. Ohne Auswahl änderst du die Abspielposition. Die Schnitte bleiben dabei unverändert.",
        "cuts",
    ),
)

page(
    "music",
    "Wie füge ich Musik und Liedtext ein?",
    "Wähle im Reiter „Musikspur“ oder im Menü „Frameboard“ den Befehl „Musikspur laden …“. Du kannst auch eine Musikdatei auf das Storyboard ziehen.",
    fig(
        [("musik", (0.05, 0.18, 0.95, 0.72))], 203,
        "Der Regler oben und die rote Linie in der Szene zeigen dieselbe Stelle im Lied an.",
    ),
    rows(
        (
            "Zeitdarstellung",
            "Sobald du das erste Lied lädst, siehst du die Spalten „Musikspur“ und „Lyrics“. Die rote Linie wandert in jeder Szene von oben nach unten. In der Mitte der Zeile ist die Hälfte der Szene vorbei.",
        ),
        (
            "Wiedergabe im Blatt",
            "Klicke in die Wellenform, um eine Stelle auszuwählen. Ein Doppelklick startet dort die Musik. In der Musikspalte kannst du mit den Pfeiltasten nach oben und unten die Position um 0,05 Sekunden ändern. Drücke die Eingabetaste zum Abspielen.",
        ),
        (
            "Lyrics",
            "Schreibe den passenden Teil des Liedtextes in die Spalte „Lyrics“. Wenn du die Szene verschiebst, wandert der Text mit. Klicke auf den Namen der Musikspur, um beide Spalten wieder einzublenden.",
        ),
        (
            "Spurmenü",
            "Öffne das Menü neben dem Namen der Musikspur. Hier kannst du zum Anfang springen, das Lied ersetzen oder es entfernen. Wenn du ein neues Lied lädst, gehen die bisherigen Taktmarken verloren.",
        ),
    ),
    tip(
        "Welche Audiodateien kann ich laden?",
        "Du kannst Dateien bis 70 MB in den Formaten MP3, M4A, AAC, FLAC, WAV, Ogg Vorbis, Opus, AIFF und WMA laden. Auch die Länge ist begrenzt. Bei einer Stereoaufnahme mit 44,1 kHz sind es etwa 25 Minuten.",
    ),
)

page(
    "beats",
    "Wie finde ich den Takt eines Liedes?",
    "Klicke auf „Rhythmus vorschlagen“. Frameboard zeigt dir, an welchen Stellen die Schläge des Liedes liegen könnten. Höre dir die Vorschläge an, bevor du sie übernimmst.",
    fig(
        [("vorschlag", (0, 0.48, 1, 1))], 177,
        "Die gestrichelten Linien zeigen mögliche Taktmarken. Unter der Wellenform passt du die Vorschläge an.",
    ),
    rows(
        (
            "Tempo in BPM",
            "Das Tempo wird in Schlägen pro Minute angegeben. Die Abkürzung dafür ist BPM. Bei 120 BPM hörst du alle 0,5 Sekunden einen Schlag. Du kannst den geschätzten Wert ändern.",
        ),
        (
            "Abstand",
            "Wähle jeden Schlag oder jeden zweiten, vierten oder achten Schlag. Wenn du bei 120 BPM jeden vierten Schlag wählst, siehst du alle zwei Sekunden einen Vorschlag.",
        ),
        (
            "Bezugspunkt",
            "Markiere einen deutlichen Schlag und wähle „An Auswahl ausrichten“. Die Vorschläge richten sich nun nach dieser Marke. Mit „Automatisch ausrichten“ überlässt du die Wahl wieder der App.",
        ),
        (
            "Einzelne Marke",
            "Bewege den Mauszeiger auf eine Linie und drücke R, um die Stelle zu hören. Pausiere die Wiedergabe und drücke M, um dort eine Marke zu setzen.",
        ),
        (
            "Mehrere Marken",
            "Mit „Nur an Schnitten“ suchst du für jeden Schnitt einen Schlag im Abstand von höchstens einer halben Sekunde. Klicke auf „Marken übernehmen“, um die angezeigten Vorschläge hinzuzufügen. Deine eigenen Marken bleiben erhalten.",
        ),
    ),
    tip(
        "Was mache ich, wenn das Tempo wechselt?",
        "Wenn das Lied schneller oder langsamer wird, passen die Abstände vielleicht nicht mehr. Auch leise Akkordwechsel sind in der Wellenform schwer zu erkennen. Höre dir die Stelle an und setze die Marke von Hand.",
        "rhythm",
    ),
)

page(
    "cuts",
    "Wie schneide ich im Takt?",
    "Eine Taktmarke allein verändert dein Storyboard noch nicht. Entscheide zuerst, ob du vorhandene Schnitte verschieben, Szenen teilen oder ganz neu beginnen möchtest.",
    fig(
        [("tutorial-cut", (0.024, 0.71, 0.976, 1))], 103,
        "Die Marke liegt bei 3,50 Sekunden. Mit „Szenen teilen · 1“ würdest du einen zusätzlichen Schnitt einfügen.",
    ),
    wide(
        "Wie verschiebe ich vorhandene Schnitte?",
        "Wähle „Schnitte ausrichten“. Frameboard verschiebt vorhandene Schnitte um höchstens eine halbe Sekunde zur nächsten passenden Marke. Im Beispiel wandert der Schnitt von 3,00 auf 3,50 Sekunden. Die Zahl der Szenen und die Gesamtdauer bleiben gleich.",
    ),
    wide(
        "Wie füge ich neue Schnitte ein?",
        "Wähle „Szenen teilen“. Frameboard teilt die Szene an jeder Marke. Alle Teile behalten Bild und Notizen. Liedtext und Dialog stehen im ersten Teil. Der letzte Teil behält den Übergang. Prüfe danach die Vorschau, denn Kamerafahrten beginnen in jedem Teil neu.",
    ),
    wide(
        "Wie beginne ich mit leeren Szenen?",
        "Sichere zuerst dein Projekt. Wenn du „Neue Szenen“ bestätigst, ersetzt Frameboard alle Szenen samt Texten und schwarzem Vorlauf. Fünf Marken zwischen Anfang und Ende des Liedes ergeben sechs leere Szenen. Musik, Marken und Galerie bleiben erhalten.",
    ),
    rows(
        (
            "Rückgängig",
            "Mit Strg + Z nimmst du die letzte Änderung zurück. Über „Projekt öffnen“ kannst du deine exportierte Kopie laden.",
        ),
        (
            "Marken löschen",
            "Mit „Alle Marken löschen“ entfernst du nur die Marken. Die Szenen und ihre Schnittzeiten bleiben erhalten.",
        ),
    ),
    tip(
        "Warum kann ich „Schnitte ausrichten“ nicht anklicken?",
        "Der Befehl bleibt grau, wenn sich kein Schnitt verschieben würde. Vielleicht liegen die Marken bereits auf den Schnitten oder sie sind zu weit entfernt. Prüfe auch, ob du mindestens zwei Szenen hast.",
        "cutExercise",
    ),
)

page(
    "study",
    "Wann soll das Bild wechseln?",
    "Ein Schlag im Lied muss keinen Bildwechsel auslösen. Im folgenden Beispiel hörst du fünf deutliche Schläge, doch das Bild wechselt nur dreimal.",
    diagram(
        "Wie verteilen sich fünf Marken und drei Schnitte auf 18 Sekunden?",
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
            "Nach 4,5 Sekunden wechselt das Bild zum ersten Mal. Weitere Schnitte folgen nach 8,5 und 12 Sekunden. Bei den Schlägen nach 14 und 16 Sekunden siehst du weiter die letzte Szene.",
        ),
        (
            "Durchgehendes Bild",
            "Zwölf Sekunden lang siehst du denselben Hintergrund. Bei den ersten beiden Schnitten wechselt nur das Motiv im kleinen Fenster.",
        ),
    ),
    aside(
        "bereich", 222, 181,
        (
            "Wie bleibt der Hintergrund gleich?",
            "Wähle „Szenen im Fenster, Bildquelle als Hintergrund“. Wenn du die Option ausschaltest, bleibt stattdessen das Bild im kleinen Fenster gleich und der Hintergrund wechselt.",
        ),
        (
            "Wann endet die Bildspur?",
            "Wähle unter „Bis einschließlich Szene“ die letzte Szene aus, in der du das Bild sehen möchtest. In der Vorschau kannst du mehrere Szenen vergleichen.",
        ),
    ),
    tip(
        "Was ändert sich, wenn eine Szene länger wird?",
        "Verlängerst du eine Szene, verschiebt sich der nächste Bildwechsel nach hinten. Die Taktmarke bleibt an derselben Stelle im Lied. Die gemeinsame Bildspur verlängert sich mit der Szene.",
        "spans",
    ),
)

chapter("Wie bearbeite ich ein Bild?")
page(
    "editor",
    "Wie bearbeite ich ein Szenenbild?",
    "Klicke im Storyboard auf ein Szenenbild. Im Bildeditor siehst du das Bild mit seinen Ebenen und Regiezeichen. Du kannst deine Änderungen ausprobieren, bevor du sie speicherst.",
    fig(
        [("entwurf", (0, 0.54, 1, 1))], 142,
        "Unten rechts kannst du Änderungen zurücknehmen, den Entwurf verwerfen oder ihn übernehmen.",
    ),
    rows(
        (
            "Auswahl",
            "Klicke auf eine Figur, eine Linie oder einen Rahmen. Mit V wechselst du in den Auswahlmodus und wieder zurück. Mit Entf löschst du das ausgewählte Element, sofern es nicht gesperrt ist.",
        ),
        (
            "Werkzeuge",
            "Klicke mit der rechten Maustaste auf ein Motiv, um die passenden Befehle zu sehen. Auch das Menüband passt sich deiner Auswahl an. Rechts öffnest du die Galerie und die Ebenenliste.",
        ),
        (
            "Ansicht",
            "Drehe das Mausrad, um ein Detail zu vergrößern. Halte beim Ziehen die Leertaste oder die mittlere Maustaste gedrückt, um die Ansicht zu verschieben. Mit 0 siehst du wieder alles. Das Filmbild bleibt unverändert.",
        ),
        (
            "Vorschau",
            "Drücke R, um deinen Entwurf mit allen Bewegungen und Übergängen anzusehen. Mit Esc kehrst du zum Entwurf zurück.",
        ),
        (
            "Verlauf",
            "Die Pfeile unten nehmen Schritte zurück oder wiederholen sie. Über die Lasche „LAN“ bearbeitest du den Entwurf auch auf einem Tablet (Kapitel 9).",
        ),
        (
            "Abschluss",
            "Klicke auf „Fertig“ oder drücke Strg + S, um alle Änderungen zu übernehmen. Das gilt auch für gemeinsame Ebenen. Mit „Abbrechen“ verwirfst du alle Änderungen seit dem Öffnen.",
        ),
    ),
    tip(
        "Wann verwirft Esc meinen Entwurf?",
        "Esc beendet zuerst das aktuelle Werkzeug, hebt die Auswahl auf oder setzt die Vergrößerung zurück. Wenn kein solcher Schritt mehr offen ist, schließt Esc den Bildeditor. Dabei gehen ungespeicherte Änderungen verloren.",
        "keys",
    ),
)

page(
    "look",
    "Wie ändere ich Größe und Deckkraft?",
    "Wähle das Motiv aus. Im Menüband findest du die Regler unter „Ausgewählte Ebene“. Für das ganze Szenenbild klickst du mit der rechten Maustaste darauf und wählst „Bild anpassen“.",
    aside(
        "bildwerte", 220, 237,
        (
            "Wie gebe ich einen Wert ein?",
            "Ziehe am Regler und beobachte die Vorschau. Du kannst auch eine Zahl mit einer Nachkommastelle eingeben. Bestätige mit der Eingabetaste oder Tab. Klicke im Dialog auf „Übernehmen“ und im Bildeditor auf „Fertig“.",
        ),
        (
            "Was bewirkt die Deckkraft?",
            "Bei 0 % verschwindet das Motiv. Bei 34,5 % siehst du das Bild dahinter durch das Motiv hindurch. Bei 100 % bleiben nur die Stellen durchsichtig, die schon im Original durchsichtig waren.",
        ),
    ),
    fig(
        [("bildregler", None)], 92,
        "Die grünen Schaltflächen zeigen, in welche Richtung du die Figur gespiegelt hast.",
    ),
    rows(
        (
            "Drehung",
            "Ziehe am runden Griff des grünen Rahmens, um die Figur zu drehen. Du kannst auch einen Winkel zwischen −180° und 180° eingeben. Die Figur dreht sich um ihre Mitte.",
        ),
        (
            "Größe",
            "Bei 100 % hat die freigestellte Figur ihre ursprüngliche Größe. Ziehe an einer Ecke oder am Regler, gib einen Prozentwert ein oder halte Alt gedrückt und drehe das Mausrad.",
        ),
        (
            "Spiegeln",
            "Mit dem oberen Knopf vertauschst du links und rechts. Mit dem unteren Knopf vertauschst du oben und unten. Du kannst beide Spiegelungen kombinieren.",
        ),
    ),
    tip(
        "Wie stelle ich die ursprünglichen Werte wieder her?",
        "Der runde Pfeil setzt alle angezeigten Werte zurück. Mit Strg + Z nimmst du die letzte Eingabe oder die ganze Bewegung des Reglers zurück. Bei einer Bildspur gilt die Änderung für alle beteiligten Szenen.",
    ),
)

page(
    "crop",
    "Wie schneide ich ein Bild zu?",
    "Klicke auf „Zeichnen oder Bild laden“ in einer leeren Szene. Klicke dann mit der rechten Maustaste auf die Zeichenfläche, wähle „Bild laden“ und öffne eine Bilddatei.",
    fig(
        [("bahnsteig-clean", None), ("kanten", None)], 143,
        "Links siehst du die Skizze und rechts die Kantenzeichnung. Der rote Regiepfeil behält seine Farbe.",
    ),
    rows(
        (
            "Bild einsetzen",
            "Du kannst die Datei auch in den Editor ziehen oder mit Strg + V einfügen. Über die gelbe Lasche öffnest du die Galerie. Ein Klick auf eine Kachel ersetzt das Szenenbild. Klicke zum Speichern auf „Fertig“.",
        ),
        (
            "Rahmen ausfüllen",
            "Klicke im Editor mit der rechten Maustaste auf das Bild. Wähle „Rahmen ausfüllen“, um es mittig einzupassen. Dabei können an den Rändern Bildteile wegfallen.",
        ),
        (
            "Bild zuschneiden",
            "Wähle per Rechtsklick „Bild zuschneiden“. Vergrößere das Bild mit dem Mausrad und ziehe es an die gewünschte Stelle. Bestätige mit der Eingabetaste oder brich mit Esc ab.",
        ),
        (
            "Ganzes Bild einpassen",
            "Mit diesem Befehl siehst du das ganze Bild. Wenn es ein anderes Seitenverhältnis als 16:9 hat, können freie Ränder entstehen.",
        ),
        (
            "Filter",
            "Mit „Graustufen“ entfernst du die Farbe. Mit „Kantenzeichnung“ betonst du die Umrisse. Mit „Original“ entfernst du den Filter. Der Ausschnitt bleibt dabei erhalten.",
        ),
    ),
    wide(
        "Was passiert, wenn ich das Bild ersetze?",
        "Für das neue Bild wählst du den Ausschnitt und den Filter neu. Die Regiezeichen und zusätzlichen Ebenen bleiben an ihren bisherigen Positionen.",
    ),
    tip(
        "Was passiert mit dem Originalvideo?",
        "Der Filter verändert nur das Standbild im Storyboard. In der Vorschau mit Originalvideos und im exportierten Clip siehst du die ursprünglichen Farben.",
        "originals",
    ),
)

page(
    "camera",
    "Wie zeichne ich eine Kamerafahrt?",
    "Öffne im Bildeditor mit einem Rechtsklick das Menü „Zeichnen & Regie“. Du kannst das Werkzeug auch wählen, indem du vor dem Zeichnen die passende Taste gedrückt hältst.",
    fig(
        [("kamera", "fit")], 198,
        "Der gestrichelte grüne Rahmen zeigt den Start und der durchgezogene das Ziel. Der blaue Pfeil ist eine Notiz.",
    ),
    rows(
        (
            "Freihand und P",
            "Ziehe auf einer freien Fläche, um zu zeichnen. Drücke P, um über vorhandene Elemente zu malen. Unter „Stiftfarbe & Stärke“ wählst du den Stift für neue Linien. Mit „Farbe & Stärke“ änderst du die gewählte Linie. Der Film zeigt auch die Freihandlinien.",
        ),
        (
            "Hinweise",
            "Halte Alt gedrückt und ziehe einen blauen Hinweispfeil. Mit „Text einfügen“ schreibst du eine Notiz. Ein Doppelklick öffnet sie erneut. Beides bleibt in der Filmvorschau unsichtbar.",
        ),
        (
            "Umschalt + Ziehen",
            "Halte Umschalt gedrückt und zeichne einen roten Pfeil in die gewünschte Richtung. Wenn Frameboard die Vergrößerung automatisch wählt, hängt die Länge des Schwenks auch von der Pfeillänge ab.",
        ),
        (
            "Strg + Ziehen",
            "Halte Strg gedrückt und ziehe einen Rahmen um den Ausschnitt, den du am Ende sehen möchtest. Ohne Startrahmen beginnt die Fahrt mit dem ganzen Bild.",
        ),
        (
            "Strg + Umschalt",
            "Halte Strg und Umschalt gedrückt und ziehe den gestrichelten Startrahmen auf. Ohne Zielrahmen siehst du am Ende das ganze Bild. Für eine Fahrt ohne Zoom zeichnest du zwei gleich große Rahmen an verschiedenen Stellen.",
        ),
    ),
    tip(
        "Wie ändere ich den Weg der Kamera?",
        "Ein Schwenkpfeil ersetzt vorhandene Kamerarahmen und umgekehrt. Ziehe am Rand, um einen Rahmen zu verschieben. Ziehe an den Griffen, um seine Größe zu ändern.",
        "cue",
    ),
)

page(
    "cue",
    "Wie steuere ich die Kamerafahrt?",
    "Zeichne zuerst einen Schwenkpfeil oder einen Kamerarahmen. Öffne dann mit einem Rechtsklick „Kamerafahrt & Timing“. Hier legst du fest, wann und wie sich die Kamera bewegt.",
    aside(
        "timing", 195, 133,
        (
            "Wann bewegt sich die Kamera?",
            "Gib unter „Von“ und „Bis“ die Sekunden seit Beginn der Szene ein. Bis zum Start siehst du den ersten Ausschnitt. Nach der Fahrt bleibt der letzte Ausschnitt stehen. Mit „Bewegung umkehren“ wechselst du die Richtung.",
        ),
    ),
    diagram(
        "Wie bewegt sich die Kamera in einer fünf Sekunden langen Szene?",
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
            "Die Kamera bewegt sich während der ganzen Fahrt gleich schnell.",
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
        "Wie schwenke ich ohne zusätzliche Vergrößerung?",
        "Wähle „Pfeilpunkte als Bildmitte“. Die Kamera zeigt zuerst die Stelle am Pfeilanfang in der Bildmitte und fährt dann zur Pfeilspitze. Die Vergrößerung bleibt gleich. Am Bildrand endet die Fahrt, sobald das Bild den Rahmen nicht mehr ausfüllen würde.",
    ),
    tip(
        "Wie bewege ich nur die Figur?",
        "Die Kamera bewegt das Szenenbild und die Freihandlinien zusammen. Soll sich nur die Figur bewegen, lege sie auf eine eigene Ebene und zeichne dort einen Bewegungspfeil.",
        "move",
    ),
)

chapter("Wie kombiniere ich Bilder?")
page(
    "layers",
    "Wie baue ich ein Bild aus Ebenen auf?",
    "Öffne rechts im Bildeditor die Lasche „Ebenen“. Stell dir jede Ebene wie eine Folie vor, die du über das Szenenbild legst. Durch freie Stellen siehst du die Bilder darunter.",
    fig(
        [("ebenen", None)], 231,
        "Die Liste zeigt die Reihenfolge von vorn nach hinten. Die oberste sichtbare Ebene liegt über allen anderen.",
    ),
    rows(
        (
            "Neue Ebene",
            "Klicke auf das Plus und wähle eine Form. Mit einem Rechtsklick auf ein Galeriebild wählst du zuerst das Motiv. Ein Linksklick ersetzt das Szenenbild.",
        ),
        (
            "Bild im Bild",
            "Mit einem rechteckigen oder ovalen Fenster zeigst du ein zweites Motiv über dem Szenenbild.",
        ),
        (
            "Splitscreen",
            "Zeichne eine Trennlinie zwischen den beiden Bildern. Du kannst die Linie auch schräg ziehen.",
        ),
        (
            "Freistellung",
            "Wähle die Figur mit dem Zauberstab aus oder zeichne den Umriss von Hand. Nun kannst du die Figur frei bewegen.",
        ),
    ),
    links(
        ("Wie sortiere, verberge oder sperre ich Ebenen?", "manage"),
        ("Wie verbinde ich mehrere Szenen mit einer Bildspur?", "spans"),
    ),
    tip(
        "Wo ändere ich eine Ebene?",
        "Klicke auf das kleine Bild in der Liste, um Quelle, Ausschnitt und Zeiten zu ändern. Im Menüband kannst du das Motiv drehen und spiegeln sowie Deckkraft und Größe ändern.",
        "look",
    ),
)

page(
    "manage",
    "Wie ordne ich Ebenen an?",
    "Die oberste Ebene liegt ganz vorn. Wenn du im Bild auf zwei überlappende Figuren klickst, wählst du die vordere aus. Die hintere erreichst du über ihren Namen in der Liste.",
    fig(
        [("geteilt", None)], 214,
        "„Hintergrund · 01–03“ unter „Totale“ zeigt, dass dieser Hintergrund in den Szenen 01 bis 03 zu sehen ist.",
    ),
    rows(
        (
            "Auswahl und Name",
            "Klicke auf den Namen, um die Ebene auszuwählen. Mit F2 oder einem Doppelklick kannst du sie umbenennen. Bestätige mit der Eingabetaste oder brich mit Esc ab. Ein Klick auf das kleine Bild öffnet die Eigenschaften.",
        ),
        (
            "Sortieren",
            "Ziehe die Ebene am gepunkteten Griff zur grünen Linie. Mit Alt und Pfeil auf oder ab verschiebst du sie um einen Platz. „Ganz nach vorne“ und „Ganz nach hinten“ findest du im Menüband und per Rechtsklick.",
        ),
        (
            "Auge",
            "Klicke auf das Auge, um die Ebene ein- oder auszublenden. Eine ausgeblendete Ebene bleibt in der Liste. Für sie entsteht beim Export kein Videoclip.",
        ),
        (
            "Schloss",
            "Klicke auf das Schloss, um die Ebene vor Änderungen zu schützen. Du kannst sie dann weder verschieben noch löschen. Über das Auge kannst du sie weiter ein- und ausblenden.",
        ),
        (
            "Entfernen",
            "Mit Entf löschst du eine entsperrte Ebene der aktuellen Szene. Wenn eine Figur nur hinter dem Szenenbild liegt, kannst du sie in der Liste wieder nach vorn ziehen.",
        ),
    ),
    tip(
        "Für welche Szenen gilt meine Änderung?",
        "Du änderst die Reihenfolge nur in der aktuellen Szene. Wenn du eine gemeinsame Ebene verschiebst, ausblendest oder ihre Deckkraft änderst, betrifft das alle Szenen der Bildspur.",
        "spans",
    ),
)

page(
    "windows",
    "Wie zeige ich zwei Bilder zugleich?",
    "Soll ein kleines Bild vor einem großen erscheinen? Wähle „Bild im Bild“. Sollen die Bilder nebeneinander stehen, teile die Fläche mit „Splitscreen“.",
    fig(
        [("montage", (0, 0.185, 1, 0.989))], 233,
        "Die schräge Linie trennt die beiden Hauptbilder. Das kleine Fenster links unten ist eine eigene Ebene.",
    ),
    rows(
        (
            "Bildfenster",
            "Ziehe ein Rechteck auf. Ziehe es am Rand an die gewünschte Stelle und ändere die Größe an den Ecken. Wähle „Elliptischer Ausschnitt“, wenn das Fenster oval sein soll.",
        ),
        (
            "Trennlinie",
            "Zeichne eine Linie zwischen den Bildern. Frameboard verlängert sie bis zum Bildrand. Ziehe an den Endpunkten, um die Neigung zu ändern. Mit „Seiten tauschen“ vertauschst du die Bilder.",
        ),
        (
            "Bildausschnitt",
            "Wähle „Originalposition“, um das Bild an seiner ursprünglichen Stelle zu lassen. „Mittig ausfüllen“ füllt die Teilfläche von der Mitte aus. Du kannst das Bild auch an einem Rand ausrichten.",
        ),
        (
            "Szenenquelle",
            "Wenn du das Bild einer anderen Szene verwendest, siehst du auch deren Freihandlinien. Wähle „Kamera der Quelle übernehmen“, um die Kamerafahrt dieser Szene mitzunehmen.",
        ),
    ),
    tip(
        "Wie verwende ich die fertige Montage als Bild?",
        "Wähle im Szenenmenü „In Galerie übernehmen“. Frameboard speichert alle sichtbaren Ebenen und Freihandlinien zusammen als ein Bild ohne Regiezeichen. Du kannst dieses Bild jetzt in anderen Szenen verwenden.",
        "gallery",
    ),
)

page(
    "mask",
    "Wie stelle ich eine Figur frei?",
    "Wenn du eine Figur freistellst, trennst du sie vom Hintergrund. Die Figur liegt dann auf einer eigenen Ebene und lässt sich unabhängig vom restlichen Bild bewegen.",
    fig(
        [("arranged", (0.035, 0.3, 0.97, 0.88))], 204,
        "Der grüne Rahmen gehört zur ausgewählten Figur. Der runde Griff dreht sie um ihre Mitte.",
    ),
    rows(
        (
            "Von Hand",
            "Wähle unter „Ebenen“ den Befehl „Motiv freistellen“ und dann ein Bild. Wähle „Von Hand“ und umfahre das Motiv mit gedrückter linker Maustaste. Beim Loslassen schließt sich der Umriss.",
        ),
        (
            "Verschieben",
            "Ziehe die Figur an die gewünschte Stelle. Ist sie verdeckt, wähle sie in der Ebenenliste aus und ziehe innerhalb des grünen Rahmens.",
        ),
        (
            "Größe und Drehung",
            "Ziehe an einer Ecke oder drehe bei gedrückter Alt-Taste das Mausrad. Bei 100 % hat die Figur ihre ursprüngliche Größe. Ziehe am runden Griff und halte Umschalt gedrückt. So drehst du die Figur in Schritten von 15°.",
        ),
        (
            "Kontur bearbeiten",
            "Ziehe die Punkte am Rand, um den Umriss zu ändern. Mit „Motiv verschieben“ kehrst du zum grünen Rahmen zurück. „Maske nachbearbeiten“ öffnet den Zauberstab.",
        ),
    ),
    wide(
        "Wie tausche ich den Hintergrund aus?",
        "Klicke auf das Plus und wähle „Freistellung“. Schalte „Motiv aus der Quelle“ aus. Innerhalb des Umrisses siehst du jetzt das bisherige Szenenbild. Das neue Bild füllt den Bereich außerhalb des Umrisses.",
    ),
    tip(
        "Wie wähle ich Flächen nach ihrer Farbe aus?",
        "Mit dem Zauberstab kannst du Flächen mit ähnlichen Farben auswählen. Auch getrennte Flächen und Löcher im Motiv sind möglich.",
        "wand",
    ),
)

page(
    "wand",
    "Wie benutze ich den Zauberstab?",
    "Klicke neben dem Bild auf „Zauberstab“ und wähle aus, welche Teile sichtbar bleiben. Diese Auswahl heißt Maske. Mit „Maske nachbearbeiten“ änderst du sie später.",
    fig(
        [("zauberstab", (0.24, 0.02, 0.76, 0.9)), ("zauberstab", (0.41, 0.049, 0.61, 0.387))], 227,
        "Links siehst du die Auswahl und rechts den vergrößerten Rand. Die rote Linie zeigt die Grenze der Auswahl.",
    ),
    rows(
        (
            "Auswahl",
            "Klicke auf eine Farbe im Bild. Der Zauberstab wählt die zusammenhängende Fläche mit ähnlichen Farben aus und ersetzt die bisherige Auswahl. Bei transparenten Bildern ist die sichtbare Form schon markiert.",
        ),
        (
            "Toleranz",
            "Halte die Maustaste gedrückt. Ziehe nach rechts, um weitere Farbtöne einzuschließen, oder nach links, um die Auswahl einzugrenzen.",
        ),
        (
            "I · Umkehren",
            "Steht eine bunte Figur vor einer einfarbigen Wand? Wähle zuerst die Wand aus. Drücke dann I, um die Auswahl umzukehren. Jetzt ist die Figur ausgewählt.",
        ),
        (
            "Pinsel",
            "Halte beim Malen Umschalt gedrückt, um fehlende Stellen hinzuzufügen. Mit Alt entfernst du überstehende Teile. Halte eine dieser Tasten gedrückt und drehe das Mausrad, um die Pinselgröße zu ändern.",
        ),
        (
            "Übernehmen",
            "Mit Strg + Z machst du die letzte Korrektur rückgängig. Drücke die Eingabetaste, um die Maske in den Entwurf zu übernehmen. Mit Esc verwirfst du die Auswahl.",
        ),
    ),
    tip(
        "Wie ändere ich nur den Umriss?",
        "Mit „Kontur bearbeiten“ änderst du den Umriss, während die Figur an ihrer Stelle bleibt. Wenn du am grünen Rahmen ziehst, verschiebst du die ganze Figur.",
        "mask",
    ),
)

page(
    "move",
    "Wie bewege ich eine Ebene?",
    "Klicke in der Ebenenliste auf das kleine Bild. Lege fest, wann das Motiv erscheint und welchen Weg es zurücklegt. Bei einer Bildspur zählt die Zeit ab der ersten Szene der Spur.",
    aside(
        "ebene", 153, 326,
        (
            "Wann ist das Motiv sichtbar?",
            "Gib unter „Von“ und „Bis“ die Zeiten in Sekunden ein. Nur in dieser Zeit siehst du die Ebene. Mit „Deckkraft“ legst du fest, wie durchsichtig das Motiv nach dem Einblenden bleibt.",
        ),
        (
            "Wie erscheint das Motiv?",
            "Mit „Sofort“ siehst du das Motiv gleich. Mit „Einblenden“ erscheint es im ersten Viertel der Zeit. Mit „Ein- und ausblenden“ verschwindet es im letzten Viertel wieder. „Aufwischen“ zeigt es von links nach rechts.",
        ),
        (
            "Wie zeichne ich den Weg?",
            "Wähle „Bewegungspfeil zeichnen“. Die Richtung und Länge des Pfeils bestimmen den Weg. Du kannst den Pfeil neben der Figur beginnen lassen. Mit „Bewegung entfernen“ löschst du nur den Weg.",
        ),
        crop=(0, 0.24, 1, 0.84),
    ),
    diagram(
        "Wann bewegt sich das Motiv und wann verschwindet es wieder?",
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
        "Wie ändere ich das Tempo und die Richtung?",
        "Mit der Bewegungskurve legst du fest, ob die Figur gleich schnell bleibt oder etwa zum Schluss langsamer wird. Mit „Bewegung umkehren“ kehrst du den Weg der Figur um. Ein Video in dieser Ebene läuft dabei weiter vorwärts.",
    ),
    tip(
        "Was passiert, wenn ich die Szene verlängere?",
        "Im Beispiel ist die Ebene von Sekunde eins bis drei sichtbar. Verlängerst du die Szene von vier auf acht Sekunden, siehst du die Ebene von Sekunde zwei bis sechs.",
        "times",
    ),
)

page(
    "ten",
    "Wann erscheinen die Figuren?",
    "Auch wenn eine Figur ganz vorn steht, kann sie erst am Ende der Szene erscheinen. Im Bildeditor siehst du alle eingeblendeten Figuren zusammen, damit du sie anordnen kannst.",
    fig(
        [("gruppe", (0, 0.214, 1, 0.975))], 222,
        "Jede Figur hat einen eigenen Umriss. Die Reihenfolge in der Ebenenliste bestimmt, wer vor wem steht.",
    ),
    diagram(
        "Wann erscheinen die zehn Figuren im Beispiel?",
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
            "Wo die vordere Figur durchsichtig ist, siehst du die Figur dahinter. Du kannst die Reihenfolge in der Ebenenliste ändern.",
        ),
        (
            "Zeitliche Staffelung",
            "Die vier hinteren Figuren siehst du von Anfang an. Nach einer Sekunde erscheinen drei weitere Figuren. Nach zwei Sekunden kommen die letzten drei hinzu. Wenn alle Bewegungen gleichzeitig enden sollen, bleibt den letzten Figuren weniger Zeit.",
        ),
    ),
    tip(
        "Wie prüfe ich das Zusammenspiel der Figuren?",
        "Drücke im Bildeditor R. In der Vorschau siehst du, wann jede Figur erscheint und ob die Bewegungen zusammenpassen. Mit Esc kehrst du zum Entwurf zurück.",
        "preview",
    ),
)

chapter("Wie prüfe ich meinen Film?")
page(
    "preview",
    "Wie starte ich die Vorschau?",
    "In der Vorschau siehst du die Szenen mit den geplanten Kamerafahrten, Ebenen und Übergängen. Wenn du Musik geladen hast, hörst du sie passend zu den Bildern.",
    fig(
        [("player", (0.0, 0.32, 1, 1))], 233,
        "Die Schaltflächen unten wechseln die Szene. Der rote Regler steuert die Abspielposition.",
    ),
    rows(
        (
            "Startposition",
            "Wenn du im Lied eine Stelle innerhalb des Storyboards gewählt hast, beginnt „Vorschau“ dort. Sonst beginnt sie von vorn. Um sicher von vorn zu starten, klicke auf die rote 01 und wähle „Ab hier abspielen“.",
        ),
        (
            "Entwurf",
            "Drücke im Bildeditor R, um deinen Entwurf vor dem Speichern anzusehen. Mit Esc kehrst du zum Entwurf zurück.",
        ),
        (
            "Wiedergabe",
            "Drücke die Leertaste oder klicke ins Bild, um die Wiedergabe anzuhalten oder fortzusetzen. Ziehe den roten Regler zur gewünschten Stelle. Mit den Pfeiltasten nach links und rechts wechselst du die Szene.",
        ),
        (
            "Vollbild",
            "Klicke unten rechts auf die Schaltfläche für das Vollbild. Mit Esc kehrst du zur Bearbeitung zurück.",
        ),
        (
            "Filminhalt",
            "Im Film siehst du deine Freihandlinien und die eingeblendeten Ebenen. Regiepfeile, Hinweise, Dialoge und Liedtexte helfen dir bei der Planung und bleiben im Film unsichtbar.",
        ),
    ),
    tip(
        "Wann endet die Vorschau?",
        "Die Vorschau endet mit dem letzten Bild. Ist die Musik kürzer, läuft das Bild ohne Ton weiter. „Noch ohne Szene“ zeigt an, dass für den Rest des Liedes Bilder fehlen. Die Vorschau erzeugt keine Videodatei.",
        "share",
    ),
)

page(
    "transition",
    "Wie blende ich zur nächsten Szene über?",
    "Eine Blende beginnt in den letzten Sekunden der ersten Szene. Die nächste Szene beginnt zur geplanten Zeit. Die Gesamtdauer deines Films bleibt gleich.",
    wide(
        "Wie wähle ich den Übergang und seine Dauer?",
        "Klicke unter der Szenendauer auf den Namen des Übergangs. Wähle im Bildeditor unter „Übergang“ die „Blendendauer“ und gib die Sekunden ein. Die Blende kann höchstens so lange dauern wie die Szene selbst.",
    ),
    diagram(
        "Wann beginnt die Blende, wenn Bild A vier Sekunden dauert?",
        [
            ("Zeile A", [(0, 0.64, "A allein", 0), (0.64, 0.8, "A + B", 4)]),
            ("Zeile B", [(0.8, 1, "B", 1)]),
        ],
        [(0, "0 s"), (0.64, "3,20 s"), (0.8, "4 s"), (1, "5 s")],
    ),
    rows(
        (
            "Schnitt",
            "Am Ende der Szene siehst du sofort das nächste Bild. Für diesen Wechsel fügt Frameboard beim Export kein zusätzliches Videomaterial hinzu.",
        ),
        (
            "Überblendung",
            "Bild B wird allmählich sichtbar. Endet Bild A nach vier Sekunden und dauert die Blende 0,80 Sekunden, siehst du Bild B ab Sekunde 3,20. Bei Sekunde 3,60 sind beide Bilder gleich stark zu sehen.",
        ),
        (
            "Schwarz oder Weiß",
            "Das erste Bild wird schwarz oder weiß, bevor das nächste erscheint. Am Ende des Films bleibt die gewählte Farbe stehen.",
        ),
        (
            "Wischen und Iris",
            "Beim Wischen erscheint das nächste Bild von links, von rechts oder schräg. Bei der Irisblende öffnet sich ein Kreis in der Bildmitte.",
        ),
        (
            "Schieben",
            "Beide Bilder verschieben sich gemeinsam nach links oder rechts.",
        ),
    ),
    wide(
        "Wie treffe ich mit der Blende einen Schlag im Lied?",
        "Bei einer Blende von 0,80 Sekunden siehst du beide Bilder nach 0,40 Sekunden gleich stark. Soll dieser Moment auf den Schlag bei Sekunde 4 fallen, beginne die nächste Szene bei Sekunde 4,40. Die Blende läuft dann von Sekunde 3,60 bis 4,40.",
    ),
    tip(
        "Was ist der Unterschied zur Einblendung einer Ebene?",
        "Eine Blende zwischen Szenen betrifft das ganze Bild. Wenn du nur eine Ebene einblendest, erscheint nur dieses Motiv nach und nach. Für Blenden enthält der exportierte Clip nach Möglichkeit zusätzliches Material.",
        "handles",
    ),
)

page(
    "originals",
    "Wie sehe ich die Originalvideos?",
    "Wenn ein sichtbares Bild eine Videomarke hat, erscheint in der Vorschau der Schalter „Originalvideos“. Schalte ihn ein, um statt der Standbilder die Videoausschnitte zu sehen.",
    fig(
        [("originale", (0.0, 0, 1, 0.65))], 231,
        "Der gelbe Schalter aktiviert die Videowiedergabe für das Szenenbild und die sichtbaren Videoebenen.",
    ),
    rows(
        (
            "Verbindung",
            "Die aktuelle Szene beginnt erneut. Wähle das Originalvideo aus, falls Frameboard danach fragt. Beim Laden kann die Wiedergabe kurz anhalten, damit die Bilder der Ebenen zusammenpassen.",
        ),
        (
            "Einsatz",
            "Das Szenenbild beginnt an seiner Videomarke. Steht bei einer Ebene unter „Von“ der Wert 1,50, siehst du das markierte Bild nach 1,50 Sekunden. Während einer Blende kannst du schon frühere Bilder sehen.",
        ),
        (
            "Bild und Ton",
            "Die Vorschau zeigt die Originalfarben in geringerer Auflösung. Du hörst die Musik deines Storyboards. Wenn du den Ton des Videos hören möchtest, öffne es im Videoimport.",
        ),
        (
            "Masken",
            "Die Maske bewegt sich entlang des gezeichneten Pfeils. Wenn die Person im Video aus dem Umriss läuft, kannst du eine neue Szene beginnen und dort den Umriss anpassen.",
        ),
        (
            "Standbild",
            "Wenn Frameboard das Video nicht findet, siehst du das Bild aus der Galerie. Endet das Video vor der Szene, bleibt das letzte Videobild stehen.",
        ),
    ),
    tip(
        "Wie lang wird der exportierte Clip?",
        "Für jede sichtbare Videoebene exportiert Frameboard einen Clip für die ganze Szene. Im Storyboard-PDF kannst du nachlesen, wann die Ebene erscheinen soll.",
        "clips",
    ),
)

chapter("Wie gebe ich ein Projekt weiter?")
page(
    "start",
    "Wie lege ich ein neues Storyboard an?",
    "Beim ersten Start siehst du das Beispiel „Storyboard 01“ mit vier Szenen. Später öffnet Frameboard dein letztes Storyboard. Sichere es, bevor du ein neues anlegst.",
    wide(
        "Wo finde ich die Befehle für mein Projekt?",
        "Öffne im Storyboard oder in der Galerie den Reiter „Projekt“. Wenn das Menüband ausgeblendet ist, findest du die Befehle im Menü „Frameboard“. Klicke auf den Titel des Storyboards, um es umzubenennen.",
    ),
    rows(
        (
            "Aktives Board",
            "Warte vor dem Schließen, bis „Gespeichert“ erscheint. Beim nächsten Start am selben Rechner kannst du direkt weiterarbeiten. Du musst dafür keine exportierte Kopie öffnen.",
        ),
        (
            "Projektdatei",
            "Mit „Projekt exportieren“ erstellst du eine Datei mit der Endung .frameboard.json. Sie enthält deine Szenen, die Galerie, Bilder, Musik und Taktmarken. Bewahre die Originalvideos getrennt auf.",
        ),
        (
            "Neues Storyboard",
            "Wähle „Neues Storyboard“ und bestätige mit „Neu anlegen“. Frameboard ersetzt das bisherige Storyboard durch eine leere Szene. Mit „Projekt öffnen“ kannst du die gesicherte Datei wieder laden.",
        ),
        (
            "Beispieldateien",
            "Der Ordner „Beispiele“ enthält fertige Projekte, eine Tonspur und einen kurzen Film. Wenn du „Vier Frames“ öffnest und Frameboard nach dem Video fragt, wähle „Probefilm.mkv“ im selben Ordner.",
        ),
    ),
    links(
        ("Wie sichere ich mein Projekt und wechsle den Rechner?", "save"),
        ("Wie erstelle ich ein PDF meines Storyboards?", "share"),
        ("Wie exportiere ich die Videoclips für den Schnitt?", "clips"),
    ),
    tip(
        "Wie starte ich Frameboard?",
        "Entpacke zuerst das gesamte ZIP. Öffne unter Windows die Datei Frameboard.exe. Unter Linux führst du im entpackten Ordner den Befehl sh Start.sh aus. Lass den Ordner „tools“ neben dem Programm liegen.",
        "errors",
    ),
)

page(
    "save",
    "Wie sichere und übertrage ich Projekte?",
    "Frameboard speichert deine Änderungen nur auf diesem Rechner. Im Reiter „Projekt“ oder im Menü „Frameboard“ kannst du eine Kopie für einen anderen Rechner erstellen.",
    rows(
        (
            "Speicherstatus",
            "Klicke im Bildeditor auf „Fertig“ oder drücke Strg + S. Damit übernimmst du den Entwurf ins Storyboard. Sobald „Gespeichert“ erscheint, sind deine Änderungen auf diesem Rechner gesichert.",
        ),
        (
            "Projekt exportieren",
            "Wähle „Projekt exportieren“ und speichere die Datei mit der Endung .frameboard.json. Die Kopie enthält Szenen, Notizen, Bilder, die Galerie, Musik und Taktmarken. Auch ausgeblendete Spalten bleiben erhalten.",
        ),
        (
            "Projekt öffnen",
            "Sichere zuerst dein aktuelles Storyboard. Sobald du das Öffnen der Datei bestätigst, ersetzt Frameboard dein Storyboard durch das gewählte Projekt. Die Datei selbst bleibt unverändert. Exportiere das Projekt erneut, um spätere Änderungen weiterzugeben.",
        ),
        (
            "Rückgängig",
            "Mit Strg + Z nimmst du eine Änderung zurück. Mit Strg + Umschalt + Z stellst du sie wieder her. Im Textfeld betrifft das nur den Text, im Bildeditor nur den Entwurf.",
        ),
        (
            "Konflikte",
            "Hat ein anderes Programm das Storyboard geändert? Wähle „Datei laden“, um diese Änderungen zu übernehmen. Mit „Meine Fassung speichern“ behältst du deine Arbeit. Über „Rückgängig“ kannst du die andere Fassung vorerst wieder aufrufen.",
        ),
    ),
    wide(
        "Wie behalte ich eine frühere Fassung?",
        "Speichere vor jedem Projektwechsel eine Kopie. Gib der Datei zum Beispiel den Namen „Bahnhof-2026-12-23.frameboard.json“. Am Datum erkennst du später, wann du diese Fassung exportiert hast.",
    ),
    wide(
        "So bearbeitest du dein Projekt auf einem anderen Rechner weiter.",
        "Wähle „Projekt exportieren“ und kopiere die gespeicherte Datei auf den anderen Rechner. Falls du dort schon an einem Storyboard arbeitest, exportiere auch dieses zuerst. Klicke dann auf „Projekt öffnen“. Wähle die kopierte Datei aus und bestätige mit „Öffnen“.",
    ),
    tip(
        "Wie nehme ich die Originalvideos mit?",
        "Für die Vorschau mit bewegten Bildern und den Export von Videoclips brauchst du auch die Originalvideos. Kopiere sie mit oder öffne sie über ein Netzlaufwerk. Wenn Frameboard nach einem Video fragt, wähle die passende Datei aus.",
        "four",
    ),
)

page(
    "share",
    "Wie gebe ich mein Storyboard weiter?",
    "Du kannst ein PDF, das Projekt oder einzelne Videoclips weitergeben. Frameboard erzeugt aus der Vorschau keine fertige MP4-Datei. Den Film stellst du im Schnittprogramm fertig.",
    rows(
        (
            "Storyboard als PDF",
            "Wähle „Storyboard als PDF“, wenn du deine Szenen zeigen oder drucken möchtest. Jede Szene beginnt auf einer eigenen Seite mit Bild und Anweisungen. Längere Texte laufen auf der nächsten Seite weiter.",
        ),
        (
            "Projekt exportieren",
            "Wer das Storyboard bearbeiten möchte, braucht Frameboard und die exportierte Projektdatei. Sie enthält auch die Bilder, die Galerie und die Musik.",
        ),
        (
            "Videoclips",
            "Wähle „Videoclips für den Schnitt exportieren“, um Videoausschnitte und eine Schnittliste zu erzeugen. Gib auch das PDF mit, damit die Person am Schnittplatz deine Anweisungen kennt.",
        ),
    ),
    wide(
        "Wie blende ich Regiezeichen aus?",
        "Wähle „Regiezeichen ausblenden“ im Reiter „Storyboard“ oder im Menü „Frameboard“. Freihandlinien bleiben sichtbar. In der Ebenenliste kannst du einzelne Bildteile ausblenden.",
    ),
    wide(
        "Was steht zu jeder Szene im PDF?",
        "Im PDF stehen deine Kamerahinweise, die Zeiten der Ebenen und deine Notizen. Frameboard übernimmt für die Beschriftungen die Sprache der App. Deine Texte bleiben so, wie du sie geschrieben hast.",
    ),
    links(
        ("Wie sichere ich mein Projekt und wechsle den Rechner?", "save"),
        ("Wie exportiere ich die Videoclips für den Schnitt?", "clips"),
        ("Wie lese ich die Schnittliste?", "csv"),
    ),
    tip(
        "Welche Inhalte sehen andere?",
        "Das PDF enthält auch ausgefüllte Textfelder aus ausgeblendeten Spalten. Die Projektkopie enthält darüber hinaus die gesamte Galerie, einschließlich ungenutzter Bilder.",
        "notes",
    ),
)

page(
    "clips",
    "Wie exportiere ich Videoclips?",
    "Frameboard legt für jede Szene einen nummerierten Ordner an. Für jedes sichtbare Bild mit einer Videomarke erhältst du einen eigenen Clip. Das gilt auch für einzelne Ebenen.",
    wide(
        "Wo speichere ich die Clips?",
        "Wähle im Reiter „Projekt“ oder im Menü „Frameboard“ den Befehl „Videoclips für den Schnitt exportieren“. Wähle einen Speicherort mit viel freiem Platz für die großen ProRes-Dateien. Frameboard legt dort für jeden Export einen neuen Ordner an.",
    ),
    rows(
        (
            "Quellen",
            "Du erkennst Videomarken an der Filmklappe. Frameboard überspringt ausgeblendete Ebenen und Ebenen mit 0 % Deckkraft. Für den Export braucht mindestens ein sichtbares Bild eine Videomarke.",
        ),
        (
            "Zuordnung",
            "Wenn Frameboard nach dem Original fragt, wähle die Videodatei aus. Die App prüft Name, Größe, Bildnummer und Zeitstempel. Brichst du die Suche ab, überspringt sie diese Datei.",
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
            "In der Liste siehst du, welcher Clip zu welcher Szene gehört und wann er beginnt. Für Szenen ohne Videomarke erhältst du einen leeren Ordner und einen Eintrag in der Liste.",
        ),
    ),
    wide(
        "Woran erkenne ich, ob der Export vollständig ist?",
        "Prüfe im Bericht, wie viele Clips Frameboard erstellt hat. Die Spalte „Status“ erklärt, warum ein Clip fehlt oder kürzer ist. Wenn du den Export abbrichst, bleiben fertige Clips erhalten.",
    ),
    tip(
        "Was muss ich im Schnittprogramm selbst gestalten?",
        "Jeder Clip enthält das Originalvideo für die Dauer der Szene und nach Möglichkeit etwas mehr. Zuschnitt, Deckkraft, Masken, Übergänge, Bewegung und Musik setzt du im Schnittprogramm selbst um.",
        "handles",
    ),
)

page(
    "handles",
    "Warum ist der Clip länger als die Szene?",
    "Eine Videomarke bestimmt das erste Bild der Szene. Für Blenden enthält der Clip möglichst auch Bilder vor und nach der Szene.",
    diagram(
        "Im Beispiel beginnt die Szene bei Sekunde 10 des Originalvideos.",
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
            "Die Blende am Anfang der Szene dauert 0,80 Sekunden. Deshalb beginnt der Clip schon bei Sekunde 9,20 des Originalvideos.",
        ),
        (
            "Nutzbereich",
            "Im Clip beginnt die Szene nach 0,80 Sekunden. Sie dauert drei Sekunden und endet bei Sekunde 3,80. Das Bild an dieser Stelle gehört schon zum Nachlauf.",
        ),
        (
            "Nachlauf",
            "Die Blende zur nächsten Szene dauert eine halbe Sekunde. Daher endet der Clip erst bei Sekunde 13,50 des Originalvideos.",
        ),
        (
            "Harter Schnitt",
            "Ohne Blende entsteht an dieser Grenze keine zusätzliche Reserve.",
        ),
    ),
    wide(
        "Warum kann die Reserve etwas länger oder kürzer sein?",
        "Frameboard kann den Clip nur dort schneiden, wo ein neues Videobild beginnt. Wenn die gewünschte Zeit zwischen zwei Bildern liegt, passt die App den Schnitt an.",
    ),
    wide(
        "Was passiert, wenn eine Ebene erst später erscheint?",
        "Auch dann enthält der Clip die ganze Szene. Im Storyboard-PDF kannst du nachlesen, wann du die Ebene einblenden wolltest.",
    ),
    tip(
        "Was passiert, wenn das Video zu kurz ist?",
        "Am Anfang des Videos kann der Vorlauf fehlen. Endet das Video zu früh, fehlt vielleicht ein Teil der Szene. Prüfe in der Schnittliste die Spalten „Head_s“, „Tail_s“ und „Status“.",
        "csv",
    ),
)

page(
    "csv",
    "Wie lese ich die Schnittliste?",
    "Öffne „Schnittliste.csv“ in einer Tabellenkalkulation. Wähle das Semikolon als Trennzeichen und den Punkt als Dezimalzeichen. Jede Videoquelle einer Szene hat eine eigene Zeile.",
    rows(
        (
            "Scene, Title, Role",
            "Diese Spalten nennen die Nummer und den Titel der Szene und zeigen, welche Aufgabe das Video darin hat.",
        ),
        (
            "TimelineStart_s",
            "Hier steht, wann die Szene im Storyboard beginnt. „Duration_s“ gibt ihre Dauer an. Die Zeiten in der Tabelle sind in Sekunden angegeben.",
        ),
        (
            "Source, SourceMark_s",
            "Hier stehen der Name des Originalvideos und die Zeit der Videomarke. „SourceFrame_1based“ zählt die Bilder im Original ab 1.",
        ),
        (
            "File, InFrame_0based",
            "Hier findest du die MOV-Datei und die Nummer des markierten Bildes im Clip. Die Zählung beginnt bei 0 und schließt den Vorlauf ein.",
        ),
        (
            "ClipIn_s, ClipOut_s",
            "Diese Werte geben an, wo die Szene im Clip beginnt und endet. Das Bild an der Endzeit gehört schon zum Nachlauf.",
        ),
        (
            "Head_s, Tail_s",
            "Hier siehst du, wie viel Vorlauf und Nachlauf der Clip enthält. Die gewünschten Längen findest du in „HeadRequested_s“ und „TailRequested_s“.",
        ),
    ),
    wide(
        "Was bedeutet der Eintrag in der Spalte „Status“?",
        "Bei „ok“ enthält der Clip den gewünschten Vorlauf und Nachlauf. Die übrigen Einträge erklären, warum Material fehlt.",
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
        "Was bedeutet „frame_time_mismatch“?",
        "Die gespeicherte Bildnummer und der Zeitpunkt passen nicht zusammen. Wähle „Im Quellvideo finden …“ und prüfe, ob du das richtige Originalvideo geöffnet hast.",
        "four",
    ),
)

chapter("Probiere die Tutorials aus!")
page(
    "firstSteps",
    "Wie starte ich mein erstes Projekt?",
    "Im ersten Tutorial erzählst du mit zwei Bildern eine kleine Geschichte. Jemand wartet am Bahnsteig. Dann fährt der Zug ein. In sechs Sekunden siehst du beides und hörst Musik dazu.",
    steps(
        1,
        ("Lege die drei Dateien bereit.", "Entpacke die ZIP-Datei für dein Betriebssystem vollständig. Öffne den Ordner „Beispiele“. Für die Übung brauchst du Bahnsteig.webp, Zug.webp und Taktspur.mp3. Du findest die drei Dateien auch im separaten Archiv Beispiele.zip."),
        ("Starte Frameboard.", "Öffne unter Windows die Datei Frameboard.exe. Unter Linux öffnest du im entpackten Ordner „Frameboard“ ein Terminal und gibst sh Start.sh ein. Beim ersten Start siehst du das Beispiel „Storyboard 01“ mit vier Szenen."),
    ),
    steps(
        3,
        ("Sichere deine bisherige Arbeit.", "Wenn du schon ein eigenes Storyboard begonnen hast, öffne links oben „Frameboard“ und wähle „Projekt exportieren“. Speichere die Datei, bevor du fortfährst. Wenn du das Menüband siehst, findest du den Befehl im Reiter „Projekt“."),
        ("Lege das Storyboard an.", "Wähle im Menü „Frameboard“ oder im Reiter „Projekt“ den Befehl „Neues Storyboard“ und bestätige mit „Neu anlegen“. Klicke oben auf „Ohne Titel“, schreibe „Am Bahnsteig“ und drücke die Eingabetaste."),
    ),
    fig(
        [("tutorial-start", (0, 0, 1, 0.58))], 193,
        "Nach Schritt 4 siehst du genau eine Szene. Das leere Bildfeld links ist für dein erstes Bild bestimmt.",
    ),
    tip(
        "Warum steht dort schon eine 01?",
        "Frameboard hat die erste Szene für dich angelegt. Lass die Zeile stehen. Im nächsten Schritt setzt du dort das Bild vom Bahnsteig ein.",
        "firstPictures",
    ),
)

page(
    "firstPictures",
    "Wie verteile ich die beiden Bilder?",
    "Setze das erste Tutorial mit der leeren Szene 01 fort. Für das erste Bild verwendest du die vorhandene Zeile. Erst das zweite Bild braucht eine neue Zeile.",
    steps(
        5,
        ("Öffne die beiden Bilder.", "Klicke oben auf „Konzeptgalerie“ und dann auf „Bilder hinzufügen“. Öffne Bahnsteig.webp aus dem Ordner „Beispiele“. Wiederhole den Vorgang mit Zug.webp. Jetzt siehst du beide Bilder in der Galerie."),
        ("Fülle die erste Szene.", "Klicke mit der rechten Maustaste auf das Bild „Bahnsteig“ und wähle „In Szene einsetzen“. Klicke in der Liste auf „01 · Ohne Titel“. Frameboard kehrt zum Storyboard zurück. In der ersten Zeile siehst du nun die wartende Person."),
    ),
    fig(
        [("tutorial-gallery", (0.04, 0.18, 0.75, 0.53))], 165,
        "Die 01 im aufgeklappten Menü bezeichnet die Zielszene. Die Nummern unter den Bildern gehören zur Galerie.",
    ),
    steps(
        7,
        ("Füge den Zug als zweite Szene hinzu.", "Öffne die „Konzeptgalerie“ erneut. Klicke mit der rechten Maustaste auf „Zug“ und wähle diesmal „Als neue Szene einfügen“. Du siehst jetzt zwei ausgefüllte Zeilen im Storyboard."),
        ("Prüfe die Dauer.", "Rechts unter „Dauer“ sollte in beiden Zeilen 3 s stehen. Um einen Wert zu ändern, klicke auf die Zahl, gib 3 ein und drücke die Eingabetaste. Oben steht jetzt bei „Länge“ der Wert 00:06."),
    ),
    tip(
        "Siehst du drei Zeilen statt zwei?",
        "Falls die erste Zeile leer ist und beide Bilder darunter stehen, klicke auf die rote 01. Wähle „Szene löschen“ und bestätige die Rückfrage. Prüfe danach, ob der Bahnsteig vor dem Zug erscheint.",
        "firstPreview",
    ),
)

page(
    "firstPreview",
    "Wie höre ich Musik zu den Bildern?",
    "Zum Abschluss des ersten Tutorials fügst du eine Tonspur hinzu. Du prüfst, wann der Zug ins Bild kommt, und speicherst eine Kopie für die nächsten Übungen.",
    steps(
        9,
        ("Lade die Tonspur.", "Öffne das Menü „Frameboard“ oder den Reiter „Musikspur“. Wähle „Musikspur laden …“ und öffne Taktspur.mp3 aus dem Ordner „Beispiele“. Über den Szenen erscheint ein Regler mit dem Dateinamen."),
    ),
    fig(
        [("tutorial-two", (0.02, 0.16, 0.90, 0.695))], 203,
        "Die Musikspur läuft durch beide Zeilen. Die zweite Szene beginnt nach drei Sekunden.",
    ),
    steps(
        10,
        ("Spiele die Geschichte von vorn ab.", "Klicke auf die rote 01 und wähle „Ab hier abspielen“. Du hörst gleichmäßige Schläge. Nach drei Sekunden wechselt das Bild vom Bahnsteig zum Zug. Mit Esc kehrst du zum Storyboard zurück."),
        ("Speichere eine Kopie zum Weiterarbeiten.", "Wähle im Menü „Frameboard“ oder im Reiter „Projekt“ den Befehl „Projekt exportieren“. Speichere die Datei als Am Bahnsteig.frameboard.json. Die Kopie enthält beide Bilder und die Musik."),
        ("Erstelle ein PDF zum Weitergeben.", "Wähle im selben Menü „Storyboard als PDF“ und öffne das gespeicherte PDF. Du siehst beide Szenen auf getrennten Seiten. Wer die Musik dazu hören möchte, braucht Frameboard und die Projektdatei."),
    ),
    tip(
        "Warum bleiben zwölf Sekunden Musik übrig?",
        "Die Tonspur dauert 18 Sekunden. Deine Vorschau endet nach sechs Sekunden mit dem letzten Bild. Der Hinweis „Noch ohne Szene“ zeigt, für wie viel Musik du weitere Bilder einplanen könntest.",
        "cutExercise",
    ),
)

page(
    "cutExercise",
    "Wie kommt der Zug einen Schlag später?",
    "Im zweiten Tutorial verschiebst du den Schnitt von 3,00 auf 3,50 Sekunden. Arbeite mit „Am Bahnsteig“ aus dem ersten Tutorial weiter. Die Gesamtdauer bleibt bei sechs Sekunden.",
    steps(
        1,
        ("Öffne die Musikspur in der Rhythmusansicht.", "Klicke neben Taktspur.mp3 auf „Rhythmus“. Lass die Musik angehalten. Unter der großen Wellenform siehst du die beiden Szenen. Die Grenze zwischen ihnen liegt bei drei Sekunden."),
        ("Markiere den nächsten Schlag.", "Bewege den Mauszeiger in der großen Wellenform zur ersten Spitze rechts von dieser Grenze. Drücke M. Lies unten die Zeit der Marke ab. Mit den Pfeiltasten nach links oder rechts korrigierst du die Zeit in Schritten von 0,01 Sekunden, bis dort 3,50 s steht."),
    ),
    fig(
        [("tutorial-cut", (0.024, 0.43, 0.976, 1))], 202,
        "Die orange Linie markiert den nächsten Schlag nach dem Bildwechsel. Unten steht die Zeit der Marke.",
    ),
    steps(
        3,
        ("Verschiebe den vorhandenen Schnitt.", "Klicke unten auf „Schnitte ausrichten“ und bestätige mit „Schnitte ausrichten“. Mit „Szenen teilen“ würdest du eine dritte Szene erzeugen. Drücke Esc, um zum Storyboard zurückzukehren."),
        ("Vergleiche das Ergebnis mit dem ersten Versuch.", "Die erste Szene dauert jetzt 3,5 Sekunden und die zweite 2,5 Sekunden. Klicke auf die rote 01 und wähle „Ab hier abspielen“. Der Zug erscheint einen Schlag später. Drücke Esc, um zur Bearbeitung zurückzukehren."),
    ),
    tip(
        "Warum ist „Schnitte ausrichten“ grau?",
        "Klicke auf die Marke und prüfe ihre Zeit. Bei 3,00 Sekunden liegt sie schon auf dem Schnitt. Bei 3,51 Sekunden ist sie zu weit entfernt. Stelle die Marke auf 3,50 Sekunden und versuche es erneut.",
        "cameraExercise",
    ),
)

page(
    "cameraExercise",
    "Wie fahre ich auf die Person zu?",
    "Im dritten Tutorial lenkst du den Blick auf die wartende Person. Du brauchst die erste Szene aus „Am Bahnsteig“. Die Übung gelingt auch ohne die Änderung aus Tutorial 2.",
    steps(
        1,
        ("Öffne den Bahnsteig im Bildeditor.", "Klicke in Szene 01 auf das Bild. Rechts steht die Person unter dem Dach. Die Kamera soll erst den ganzen Bahnsteig zeigen und dann auf den Kopf und den Oberkörper zufahren."),
        ("Zeichne den Zielrahmen.", "Halte Strg gedrückt. Setze links oberhalb des Kopfes an und ziehe mit gedrückter linker Maustaste nach rechts unten. Lass zuerst die Maustaste und dann Strg los. Der grüne Rahmen zeigt den letzten Ausschnitt der Fahrt."),
    ),
    fig(
        "tutorial-camera", 196,
        "Am Ende der Fahrt füllt der grün umrandete Ausschnitt das Bild aus. Der Rahmen selbst bleibt unsichtbar.",
        crop="fit",
    ),
    steps(
        3,
        ("Sieh dir die Bewegung an.", "Drücke R, um den Entwurf abzuspielen. Drücke während der Vorschau Esc, um in den Editor zurückzukehren. Fehlt ein Teil des Kopfes, ziehe den Rahmen am Rand nach oben. An den Ecken änderst du seine Größe."),
        ("Übernimm die Fahrt.", "Klicke auf „Fertig“ und warte auf „Gespeichert“. Wähle bei Szene 01 „Ab hier abspielen“. Erst nähert sich die Kamera der Person, dann siehst du den Zug."),
    ),
    tip(
        "Wie behältst du beide Fassungen?",
        "Wähle wieder „Projekt exportieren“. Speichere die neue Datei als Am Bahnsteig mit Kamera.frameboard.json. Öffnest du später die erste Kopie, siehst du die ursprüngliche Szene ohne Kamerafahrt.",
        "cue",
    ),
)

chapter("Wie arbeite ich im LAN?")
page(
    "lan",
    "Wie verbinde ich mein Tablet?",
    "Verbinde beide Geräte mit demselben Heimnetz. Öffne am Rechner ein Szenenbild. Im Browser auf dem Tablet erscheint nur der Bildeditor. Du musst dort nichts installieren.",
    aside(
        "lan-button", 208, 122,
        (
            "Wo finde ich die Freigabe?",
            "Links am Bild sitzt die Lasche „LAN“, gegenüber von Galerie und Ebenen. Klicke oder tippe darauf. Beende vorher das Freistellen oder Zuschneiden.",
        ),
        crop=(0, 0.20, 0.46, 0.66),
    ),
    aside(
        "lan-start", 248, 146,
        (
            "Wer darf mitarbeiten?",
            "Wer den Link hat und den Rechner erreicht, kann Bilder und Tonspur abrufen, den Entwurf ändern, speichern und verwerfen. Nutze nur dein vertrautes Heimnetz. Lass Frameboard geöffnet und den Rechner wach.",
        ),
        crop="fit",
    ),
    steps(
        1,
        (
            "Gib den Bildeditor frei.",
            "Falls mehrere Adressen erscheinen, wähle unter „IPv4“ den Anschluss zum Heimnetz. Klicke auf „Freigabe starten“. Der QR-Code bleibt zunächst sichtbar.",
        ),
        (
            "Öffne die Einladung auf dem zweiten Gerät.",
            "Scanne den QR-Code mit der Kamera und öffne den erkannten Link im Browser. Alternativ klickst du am Rechner ins Adressfeld und kopierst die ganze markierte Adresse einschließlich des Schlüssels hinter dem Zeichen #. Übertrage sie vertraulich.",
        ),
        (
            "Vergleiche die Szene auf beiden Geräten.",
            "Sobald der Browser den Empfang des Entwurfs bestätigt, fährt die Lasche ein. „LAN aktiv“ zeigt Code und Adresse erneut. Die Lasche bleibt dann offen, bis du sie schließt. Einklappen beendet die Freigabe nicht.",
        ),
    ),
    tip(
        "Halte Link und QR-Code geheim.",
        "HTTP und WebSocket übertragen die Daten unverschlüsselt. Nutze kein öffentliches WLAN. Falls der Link bekannt geworden ist, klicke auf „LAN aktiv“ und „Freigabe beenden“. Starte bei Bedarf eine neue Sitzung.",
        "lanTimeout",
    ),
)

page(
    "tablet",
    "Wie zeichne ich mit dem Stift?",
    "Probiere den Abgleich mit einem kleinen Zeichen aus. Lege das Tablet quer. Du kannst auch mit dem Finger oder der Maus arbeiten.",
    fig(
        "lan-tablet", 288,
        "Im Reiter „Zeichnen & Regie“ liegt „Freihand“ rechts neben dem Hinweispfeil.", crop="fit",
    ),
    steps(
        1,
        (
            "Zeichne eine Linie.",
            "Tippe auf „Freihand“ und ziehe den Stift über das Bild. Hebe ihn ab. Erst jetzt erscheint der fertige Strich am Rechner. Nimm ihn dort mit dem linken Pfeil zurück und hole ihn am Tablet mit dem rechten Pfeil wieder.",
        ),
        (
            "Setze ein Motiv ins Bild.",
            "Öffne rechts die „Konzeptgalerie“ und wähle ein Motiv. Unter „Ebenen“ kannst du es auswählen und seine Reihenfolge ändern. Nutze links die Lupen und die Hand, um Details zu prüfen. Beim Freistellen kannst du zur Auswahl malen oder Teile entfernen.",
        ),
        (
            "Prüfe die Wirkung.",
            "Tippe auf „Entwurf abspielen“. Die Vorschau nutzt die Szenenbilder und die Tonspur, sofern der Browser ihr Format unterstützt. Externe Originalvideos bleiben am Rechner.",
        ),
    ),
    tip(
        "Wie lade ich ein Bild vom Tablet?",
        "Wähle unter „Bild“ je nach Szene „Bild laden“ oder „Bild ersetzen“ und eine PNG-, JPEG- oder WebP-Datei bis 20 MB. Der Import bleibt auch nach „Abbrechen“ in der Projektgalerie am Rechner.",
        "layers",
    ),
)

page(
    "draftSync",
    "Welcher Entwurf bleibt erhalten?",
    "Der Rechner verwaltet das Projekt und den gemeinsamen Entwurf. Wechselt euch ab und wartet, bis „Abgleich läuft …“ verschwindet. Prüft das Ergebnis auf beiden Geräten.",
    rows(
        (
            "Gemeinsamer Verlauf",
            "Zeichnen, Verschieben, Löschen und Änderungen an Ebenen erscheinen nach Abschluss des Schritts auf der anderen Seite. Rückgängig und Wiederholen gelten auch für Schritte des anderen Geräts.",
        ),
        (
            "Unterbrechung",
            "Lass den Tab offen. Der Browser wartet und verbindet sich automatisch wieder. Beim Neuladen können unbestätigte Schritte verloren gehen. Der Browser speichert keine eigene Projektdatei.",
        ),
    ),
    aside(
        "lan-conflict", 287, 116,
        (
            "Zwei Änderungen zugleich",
            "Hat sich der Stand am Rechner inzwischen geändert, kann der Browser nachfragen. Vergleicht beide Bilder. Frameboard führt die Entwürfe nicht automatisch zusammen.",
        ),
        crop="fit",
    ),
    rows(
        (
            "Stand vom Rechner übernehmen",
            "Der Browser lädt den aktuellen Stand. Seine noch nicht übernommenen Änderungen gehen verloren.",
        ),
        (
            "Rechner mit meinem Stand überschreiben",
            "Nur beim selben offenen Entwurf verfügbar. Der gesamte Browserentwurf ersetzt den Stand am Rechner. Neuere Änderungen dort gehen verloren. Wähle das nur nach Absprache.",
        ),
    ),
    wide(
        "Wie schließe ich die Szene ab?",
        "Beende zuerst das Freistellen oder Zuschneiden. Im Bildeditor übernimmt „Fertig“ den Entwurf ins Projekt. „Abbrechen“ verwirft die Änderungen seit dem Öffnen. Beides gilt für alle. Der Browser wartet, bis du am Rechner das nächste Bild öffnest. Die Freigabe folgt auch dieser Szene.",
    ),
    tip(
        "Wie beende ich den Zugriff?",
        "Klicke am Rechner auf „LAN aktiv“ und „Freigabe beenden“. Ein Projektwechsel oder das Beenden der App beendet die Sitzung ebenfalls. Ein geschlossener Browser-Tab allein beendet die Freigabe nicht.",
        "lanTimeout",
    ),
)

page(
    "lanPort",
    "Wie stelle ich den LAN-Port ein?",
    "Frameboard verwendet für die Freigabe standardmäßig TCP-Port 37357. Der Port bleibt beim Neustart gleich, der geheime Schlüssel im Link wechselt jedes Mal.",
    aside(
        "lan-port", 260, 177,
        (
            "Wo finde ich die Einstellung?",
            "Öffne im Storyboard das Menü „Frameboard“ und wähle „Einstellungen“. Bei eingeblendetem Menüband findest du den Befehl im Reiter „Projekt“.",
        ),
        (
            "Im Bildeditor",
            "Öffne die LAN-Lasche und tippe unten auf das Zahnrad neben der Portnummer.",
        ),
        crop="fit",
    ),
    steps(
        1,
        (
            "Wähle einen festen Port.",
            "Wenn die Firewall bereits TCP-Port 37357 für dein Tablet erlaubt, behalte den Standard. Für einen anderen Port gib eine ganze Zahl von 1024 bis 65535 ein. Von Browsern gesperrte Ports lehnt Frameboard ab.",
        ),
        (
            "Speichere die Einstellung.",
            "Klicke auf „Speichern“. Frameboard merkt sich den Port in deinem Benutzerprofil auf diesem Gerät. Die Einstellung gilt für alle deine Storyboards und bleibt beim Projektexport auf dem Rechner. Mit „Standard 37357“ und „Speichern“ stellst du den Ausgangswert wieder her.",
        ),
        (
            "Wechsle erst nach dem Abgleich.",
            "Eine laufende Freigabe behält ihren Port. Du siehst ihn in der LAN-Lasche und in den Einstellungen. Warte, bis beide Geräte denselben Entwurf zeigen. Klicke dann auf „Freigabe beenden“ und starte die Freigabe neu. Scanne den neuen QR-Code.",
        ),
    ),
    wide(
        "Was bedeutet „belegt oder gesperrt“?",
        "Frameboard konnte den Anschluss auf dem Rechner nicht öffnen. Es weicht nicht auf einen anderen Port aus. Prüfe, ob bereits eine zweite Freigabe läuft. Wähle bei Bedarf einen anderen freien Port und passe die Firewall-Regel gezielt an.",
    ),
    tip(
        "Der QR-Code ist sichtbar, aber das Tablet erreicht den Rechner nicht?",
        "Vergleiche den Port in der aktuellen Einladung mit dem Zielport der Firewall-Regel. Eine geänderte Einstellung passt die Firewall nicht automatisch an.",
        "lanTimeout",
    ),
)

page(
    "lanTimeout",
    "Warum erreiche ich den Rechner nicht?",
    "Bei einer Netzwerkzeitüberschreitung prüfst du zuerst die laufende Freigabe. Ist der Editor schon geladen, lass den Tab mit dem offenen Entwurf stehen.",
    steps(
        1,
        (
            "Prüfe die Einladung am Rechner.",
            "Öffne „LAN aktiv“. Fehlt die Anzeige, starte die Freigabe im Bildeditor. Nach jedem Start brauchst du den neuen Link. Der Schlüssel ist neu. Die IP-Adresse kann sich ändern. Der eingestellte Port bleibt gleich.",
        ),
        (
            "Vergleiche Adresse und Port.",
            "Die Zahl hinter dem Doppelpunkt nach der IPv4-Adresse ist der Port, normalerweise 37357. Prüfe, ob der Browser die aktuelle Adresse mit diesem Port und HTTP verwendet. Für einen neuen Verbindungsversuch scanne den aktuellen Code in einem zweiten Tab.",
        ),
        (
            "Prüfe die Verbindung der Geräte.",
            "Ein Gastnetz oder die Geräteisolierung im WLAN kann direkte Verbindungen blockieren. Nutze das vertraute Heimnetz auf beiden Geräten. Bei mehreren Anschlüssen prüfe, ob die Freigabe die passende IPv4-Adresse verwendet.",
        ),
    ),
    wide(
        "Wie prüfe ich die Firewall, ohne sie auszuschalten?",
        "Suche im Firewall-Protokoll des Rechners zur Uhrzeit des Versuchs nach einer blockierten Verbindung vom Tablet zum aktuellen TCP-Port. Falls nötig, erlaube eingehend nur die IP-Adresse des Tablets am Heimnetzanschluss zur gewählten Rechneradresse und genau diesem TCP-Port.",
    ),
    rows(
        (
            "Windows",
            "Prüfe in der Defender-Firewall mit erweiterter Sicherheit die eingehenden Regeln. Begrenze eine Ausnahme auf das private Profil, die beiden IP-Adressen und den lokalen Port.",
        ),
        (
            "Linux mit UFW",
            "Prüfe mit „sudo ufw status numbered“ die Regeln. Vergleiche bei einem protokollierten Block die Quelle (SRC), das Ziel (DST), den Anschluss (IN) und den Zielport (DPT) mit deiner Freigabe.",
        ),
    ),
    tip(
        "Wie lange bleibt die Ausnahme bestehen?",
        "„Freigabe beenden“ löscht die Firewall-Regel nicht. Entferne die Ausnahme, sobald du sie nicht mehr brauchst. Öffne keinen Portbereich und richte keine Weiterleitung am Router ein.",
        "lanPort",
    ),
)

chapter("Wie arbeite ich mit einer KI?")
page(
    "localApi",
    "Wie verbinde ich ein KI-Programm?",
    "Ein KI-Programm kann dein offenes Storyboard lesen und bearbeiten. Frameboard enthält kein Sprachmodell und braucht keinen Schlüssel eines KI-Anbieters.",
    aside(
        "local-api", 250, 182,
        (
            "Wo finde ich den Zugang?",
            "Öffne im Menü „Frameboard“ oder im Reiter „Projekt“ die „Einstellungen“. Oben findest du den Schalter „KI-Modus“. Die LAN-Freigabe bleibt unabhängig.",
        ),
        (
            "Was brauche ich?",
            "Das KI-Programm muss im selben Benutzerkonto lokale Werkzeuge ausführen dürfen. Das Beispiel im Skill nutzt Python ab 3.9 ohne Zusatzpakete.",
        ),
        crop="fit",
    ),
    steps(
        1,
        (
            "Gib dem KI-Programm die Anleitung.",
            "Öffne im entpackten Programmordner den Ordner „skills“, dann „frameboard“. Lass das KI-Programm die Datei SKILL.md als Anleitung lesen. Unterstützt es Agent Skills, kannst du den Ordner „frameboard“ als Skill einbinden. Ein reiner Textchat kann die App nicht steuern.",
        ),
        (
            "Probiere zuerst „Nur lesen“.",
            "Schalte den „KI-Modus“ ein. Die lokale API startet sofort mit „Nur lesen“. Klicke auf „Schließen“. Lass die KI die ersten drei Szenen mit Titel und Dauer auflisten. Vergleiche die Antwort mit dem Fenster. Kopiere weder Zugangsdaten noch api.json in den Chat.",
        ),
        (
            "Ändere oder beende den Zugriff.",
            "Wähle für Änderungen im aktiven KI-Modus ausdrücklich „Bearbeiten“. Zum Abschalten klicke auf den Schalter oder die Anzeige unten im Fenster. Bei jedem Programmstart ist der KI-Modus aus. Jedes Einschalten beginnt mit „Nur lesen“.",
        ),
    ),
    tip(
        "Wer erhält welche Daten?",
        "Während der Freigabe können andere Programme deines Kontos auch Entwürfe und Bildvorschauen lesen. Ein Cloud-Client kann Ergebnisse an seinen Anbieter senden. Nutze für vertrauliche Inhalte ein vollständig lokales Modell und lokale Werkzeuge.",
        "apiExample",
    ),
)
page(
    "apiExample",
    "Was kann die KI im Storyboard tun?",
    "Exportiere wichtige Arbeit. Öffne ein Übungsprojekt und schließe den Bildeditor. Schalte den KI-Modus ein. Wähle „Bearbeiten“ und dann „Schließen“.",
    steps(
        1,
        (
            "„Lege am Ende die Szene Bahnsteig mit drei Sekunden an.“",
            "Die neue Szene erscheint sofort als letzte Zeile. Wähle für den nächsten Schritt ein eindeutiges Bild aus der Galerie. Für neue Bilder und Videoframes lies die nächste Seite.",
        ),
        (
            "„Setze die neue Szene auf fünf Sekunden und nimm das erste Galeriebild.“",
            "Prüfe die Dauer und das Bild in der Zeile. Änderungen an der Tabelle speichert Frameboard automatisch. Du kannst auch Regieanweisungen formulieren, Dialoge eintragen und Szenen umstellen lassen.",
        ),
        (
            "„Fahre vom ganzen Bild in die Mitte auf halbe Bildbreite. Starte die Vorschau.“",
            "Achte auf den Bildausschnitt am Anfang und am Ende. Schließe die Vorschau mit Esc. Bitte die KI, nur ihren letzten Bearbeitungsschritt rückgängig zu machen. Bild und Dauer bleiben erhalten, wenn die Fahrt ein eigener Schritt war.",
        ),
    ),
    rows(
        ("Im Bildeditor", "Die KI kann im offenen Entwurf zeichnen, ein Galeriebild als Ebene einfügen oder einen Übergang ändern. Das Tablet sieht fertige Schritte. Einen von dir geöffneten oder mitbearbeiteten Entwurf übernimmst du selbst mit „Fertig“."),
        ("Bei Konflikten", "Nach einer Änderung am Rechner oder Tablet muss die KI den Stand erneut prüfen. Sie kann nur eigene Schritte in ununterbrochener Folge zurücknehmen. Prüfe bei Zeitüberschreitung zuerst das Ergebnis im Fenster."),
        ("Über eine Datei", "Du kannst board.json weiterhin extern bearbeiten. Sie enthält nur den gespeicherten Stand. Beende vorher den Entwurf und die API. Warte nach der Änderung, bis Frameboard die Datei neu eingelesen hat."),
    ),
    tip(
        "Welche Befehle kennt meine Version?",
        "Der Skill verlinkt API.de.md und API.md. Bitte ihn im Lesemodus, mit „describe“ die erlaubten Übergänge und nötigen Rechte zu prüfen. Die Abfrage ändert nichts und erfasst nur API-Befehle.",
        "save",
    ),
)

page(
    "apiMedia",
    "Wie fügt die KI Bilder und Frames ein?",
    "Verwende den mitgelieferten Skill. Er steuert Frameboard nur über die lokale API. Die KI braucht weder Maus und Tastatur noch Zugriff auf Systemdialoge. Lehne solche Anfragen ab.",
    steps(
        1,
        (
            "„Zeige mir das Hintergrundbild von Szene 1 als Vorlage.“",
            "Schon „Nur lesen“ liefert eine JPEG-Vorschau ohne Zeichnungen und Effekte. Die lange Seite misst höchstens 1280 Pixel. Gib private Vorlagen nur an vertrauenswürdige Werkzeuge weiter. Frameboard erzeugt selbst keine Bilder.",
        ),
        (
            "„Hänge eine Szene mit meinem neuen Bild Abfahrt.png an.“",
            "Wähle „Bearbeiten“. Nenne dem KI-Programm das gewünschte Bild oder lass es selbst eines erzeugen. Der Skill kann PNG, JPEG oder WebP bis 8 MiB übernehmen. Bild und Szene erscheinen zusammen. Die neue Zeile ist ausgewählt. Prüfe beides, bevor du weiterarbeitest.",
        ),
        (
            "Gib ein einzelnes Video frei.",
            "Öffne in der Konzeptgalerie „Video importieren“ oder wähle über „Ordner“ einen Titel. Klicke im Videofenster auf „Dieses Video für KI freigeben (Sitzung)“. Schließe Videofenster, Titelliste und Galerie. Die Freigabe bleibt für diesen Titel aktiv.",
        ),
        (
            "„Nimm Bild 3 aus dem freigegebenen Film für eine neue Szene.“",
            "Die Zählung beginnt bei 1. Du kannst auch eine Zeit nennen. Frameboard nimmt das Bild, das zu diesem Zeitpunkt zu sehen ist. Der Skill prüft Bildnummer, Zeit und Zuordnung. Für eine vorhandene Szene nenne ihre Nummer. Manuell geht es mit „In Galerie übernehmen“.",
        ),
    ),
    rows(
        ("Zugriff beenden", "Ein anderer freigegebener Titel ersetzt den bisherigen. Wechsle zu „Nur lesen“ oder schalte den KI-Modus aus, um die Videofreigabe zu beenden. Übernommene Bilder bleiben im Projekt."),
        ("Wenn etwas fehlt", "Der Skill meldet fehlende Funktionen oder Rechte. Er darf keine Eingaben simulieren. Externe Dateibearbeitung ist ein eigener, ausdrücklich gewählter Weg."),
    ),
    tip(
        "Wie verwende ich die Bilder später?",
        "Die Galerie bewahrt das Einzelbild mit Bildnummer und Zeit. Für den Videoschnitt brauchst du weiterhin das Originalvideo. Technische Beispiele stehen in API.de.md und SKILL.md.",
        "import",
    ),
)

page(
    "apiWork",
    "Wie bearbeite ich Schnitt, Bild und Ton?",
    "Probiere die Aufgaben einzeln an einer Kopie aus. Lass die KI zuerst mit „describe“ prüfen, was deine Version im aktuellen Modus kann. Für Änderungen brauchst du „Bearbeiten“.",
    steps(
        1,
        (
            "„Welche Schnitte liegen nahe am Takt?“",
            "Lade im Reiter „Tonspur“ ein Musikstück und kehre zur Tabelle zurück. Schon „Nur lesen“ erlaubt die automatische Takterkennung. Lass dir für jeden vierten Schlag eine Marke nahe einem Schnitt vorschlagen. Noch ändert sich nichts.",
        ),
        (
            "„Übernimm diese Marken. Richte dann die Schnitte daran aus.“",
            "Prüfe zuerst die Zeiten. Die KI kann Marken ergänzen und nahe Schnitte verschieben. Alternativ kann sie Szenen an Marken teilen. Neue leere Szenen aus allen Marken zu erzeugen ersetzt die bisherigen Szenen. Bestätige das nur, wenn du es wirklich möchtest.",
        ),
        (
            "„Dupliziere Szene 1 und stelle in der Kopie das Bild auf Graustufen.“",
            "Prüfe das Ergebnis in der neuen Zeile. Die KI kann auch einen Ausschnitt wählen, eine Kontur freistellen und eine Ebene über mehrere Szenen bewegen. Lass dir das Ergebnis als Bild mit oder ohne Regiepfeile zeigen.",
        ),
        (
            "„Exportiere das Storyboard als PDF mit Regiepfeilen.“",
            "Im Projektordner entsteht unter „KI-Exporte“ eine neue Datei. Auch Einzelbilder, ganze Projekte und Videoclips sind möglich. Für Clips gib das Originalvideo frei und prüfe die Schnittliste auf fehlende Quellen. Rückgängig entfernt keine Exportdatei.",
        ),
    ),
    rows(
        ("Deine Entscheidung", "Bei „Neu“, „Öffnen“ oder einer neuen Tonspur kann unten ein Vorschlag erscheinen. Klicke nur darauf, wenn du die Aktion ausführen möchtest. Wähle Dateien selbst. Beim Projektwechsel endet die Freigabe."),
        ("Privatsphäre", "Auch fertige Montagen enthalten private Bildinhalte. Kläre vorab, ob dein KI-Programm sie an einen externen Dienst sendet."),
    ),
    tip(
        "Wie finde ich weitere Aufgaben?",
        "API.de.md ordnet die Werkzeuge ihren Befehlen zu. Bei einem gesperrten Schritt erklärt der Skill, was du selbst tun musst. Schalte den KI-Modus anschließend aus.",
        "localApi",
    ),
)

page(
    "apiRead",
    "Was kann die KI nur lesend prüfen?",
    "Diese sieben Befehle funktionieren schon mit „Nur lesen“. Frage zuerst „Was kann meine Version gerade tun? Lies nur den Stand und ändere nichts.“",
    rows(
        ("status", "Prüft Titel, Szenen, Auswahl, Galerie und Rechte. draft nennt die Szene im Bildeditor. revision kennzeichnet den aktuellen Stand. Bei einer Änderung des Standes muss die KI neu prüfen."),
        ("describe", "Listet die unterstützten Befehle auf. Mit operation kommt ein einzelner Steckbrief. available und blockedBy zeigen, was momentan möglich ist und welche Voraussetzungen fehlen."),
        ("scene", "Liest eine Szene über ihre id mit Texten, Dauer, Kamera, Übergang und Zeichenobjekten. Bei der aktiven Szene sind die offenen Bildänderungen enthalten."),
        ("inspect", "Zeigt die gespeicherte Zeitleiste, Spalten, Ebenenfolge und ihre Ursprünge, Tonlänge, Marken, Abspielposition und Schnittplan. Der Entwurf gehört nicht zur gespeicherten Zeitleiste."),
        ("beats", "Schätzt bei geladener Musik das Tempo. every wählt jeden 1., 2., 4. oder 8. Schlag. bpm erlaubt 30 bis 300. anchor setzt einen Bezugspunkt in Sekunden. nearCuts begrenzt Vorschläge auf die Nähe von Schnitten."),
        ("reference", "Liefert das Ausgangsbild einer Szene (id) oder Galerievorlage (galleryId) als JPEG mit höchstens 1280 Pixeln an der langen Seite. Gib genau eine ID und die geprüfte revision an."),
        ("composition", "Zeigt die fertige Montage als Standbild mit Ebenen und Stiftstrichen. id und revision sind Pflicht. Mit annotated kann die KI auch die Regiezeichen prüfen. Das Bild kann private Inhalte zeigen."),
    ),
    wide("Wie sehe ich die erlaubten Übergänge?", "Die KI fragt mit {\"op\":\"describe\",\"operation\":\"edit\"} nach. Im Abschnitt request folgt sie properties → changes → properties → transition → enum. Im Bildeditor gilt draftRequest. Es wird nichts geschrieben."),
    tip("Wo stehen die genauen Werte?", "Öffne im entpackten Ordner API.de.md und API-catalog.json. Für jedes Kommando stehen dort Felder, Pflichtangaben, Varianten, Einheiten, Grenzen und mögliche Fehler. Die aktuelle Freigabe kennt nur die laufende App.", "apiBoard"),
)

page(
    "apiBoard",
    "Wie ändere ich Projekt und Szenen?",
    "Ab hier brauchst du „Bearbeiten“ und die zuletzt geprüfte revision. Schließe vor Tabellenarbeiten den Bildeditor selbst. Die Tabelle speichert sofort.",
    rows(
        ("project", "Ändert über settings den Titel, Vorlauf in Sekunden und sichtbare Spalten. Dazu gehören Liedtext, Regie, Dialog, Ton und Musik."),
        ("select · open", "select springt zur Zeile mit der angegebenen id. open öffnet den Bildeditor dieser Szene. Zum Öffnen einer Projektdatei ist deine Mitwirkung erforderlich."),
        ("create · edit", "create hängt eine Szene an und wählt sie aus. edit ändert die angegebene id. In changes stehen nur die gewünschten Felder. Dauer in Hundertsteln von 0,01 bis 86 400 Sekunden. Im Entwurf sind nur Bildänderungen erlaubt."),
        ("duplicate · move", "duplicate fügt hinter dem Original eine unabhängige Kopie mit neuen Objekt-IDs ein. affected nennt ihre id. move setzt eine Szene an die gewünschte Endposition, gezählt ab 1."),
        ("set_start · split", "set_start verschiebt den Anfang über die vorherige Dauer oder den Vorlauf. split teilt an den Sekundenwerten in times. Dialog und Liedtext bleiben im ersten Teil."),
        ("delete", "Entfernt die Szene und abhängige Bildverweise. Prüfe zuerst die Auswirkungen auf andere Szenen. Erlaube confirm=true nur für die konkret besprochene Löschung."),
        ("save · discard", "Übernimmt oder verwirft den API-eigenen Entwurf mit passender id und canSave=true. Verwerfen braucht confirm=true und ist endgültig. Nach Eingriffen am Rechner oder Tablet entscheidest du selbst."),
    ),
    wide("undo · redo", "Nimmt einen eigenen Schritt zurück oder stellt ihn wieder her. Prüfe canUndo und canRedo. Fremde Änderungen unterbrechen die Folge. Exporte bleiben bestehen."),
    tip("„Füge eine Kopie von Szene 1 vor Szene 4 ein.“", "Die KI ermittelt zuerst die ID der bisherigen vierten Szene. Nach duplicate prüft sie deren neue Position und setzt die Kopie mit move davor. Vergleiche Titel und Reihenfolge.", "apiArt"),
)

page(
    "apiArt",
    "Wie steuere ich Bilder und Ebenen?",
    "Arbeite für Importe und Bildspuren in der Tabelle. Im Bildeditor darf die KI mit art und edit nur den aktuellen Entwurf bearbeiten. Die Zeichenfläche misst 1280 × 720.",
    rows(
        ("import_image", "Übernimmt PNG, JPEG oder WebP mit title, mime und data über /v1/images. Bis 8 MiB, 8192 Pixel je Seite und 16 777 216 Pixel insgesamt. Mit changes entsteht im selben Schritt eine ausgewählte Szene."),
        ("frame_preview", "Zeigt ein JPEG des freigegebenen Titels, ohne ein Bild zu übernehmen. Wähle sourceId und entweder frame ab 1 oder timeUs in Mikrosekunden im Bereich aus status.videos."),
        ("capture", "Übernimmt mit derselben Auswahl ein Einzelbild samt Zeit, Bildnummer und gegebenenfalls Kapitel. changes fügt auch eine Szene an. Für eine vorhandene Szene verwendet edit die neue galleryId."),
        ("gallery · collect", "gallery benennt eine Karte um oder entfernt sie mit remove=true. Verwendete Bilder bleiben in ihren Szenen. collect speichert eine gerenderte Szene als weitere Karte."),
        ("art", "Die Aktion image beschneidet, spiegelt, dreht und filtert. clear_image entfernt den Hintergrund nach Bestätigung. camera ändert den zeitlichen Verlauf. draw und object erzeugen oder ändern Zeichenobjekte."),
        ("mask und wand", "Zwei weitere Aktionen von art. mask verwendet die Außenkontur und weitere Ringe. wand wählt nach Toleranz, ergänzt oder entfernt Bereiche und verfeinert mit Pinselstrichen. Das Originalbild bleibt erhalten."),
        ("order · span", "order sortiert Ebenen lokal von vorn ab 1. span verschiebt oder verlängert eine Bildspur von firstId bis lastId. markId=null meint das Grundbild. Ändere eine geteilte Ebene an ihrer Ursprungsszene."),
    ),
    wide("„Stelle die Person mit Tasche frei.“", "Lass zuerst die Vorlage prüfen. Die KI legt mit art und mask eine Ebene aus dem Galeriebild an. Prüfe Haare und Zwischenräume. Öffne bei Bedarf selbst rechts „Ebenen“. Die API kann diese Lasche nicht aufklappen."),
    tip("Wie passe ich Bewegung und Übergänge an?", "edit setzt Start und Ziel der Kamera, Übergang und Dauer. art steuert je Ebene Quelle, Sperre, Deckkraft, Lage, Weg und Einblendung. from und to sind Zeitanteile von 0 bis 1. Der Start liegt vor dem Ende.", "apiOutput"),
)

page(
    "apiOutput",
    "Wie steuere ich Ton und Ausgabe?",
    "Diese Befehle brauchen „Bearbeiten“. Prüfe vor einer Weitergabe, welche Bilder und Töne im Projekt enthalten sind. Das lokale Werkzeug kann einen Cloud-Dienst verwenden.",
    rows(
        ("rhythm", "merge ergänzt Marken. replace ersetzt die Liste, auch zum Leeren. align passt nahe Schnitte an, split teilt an Marken. generate ersetzt Szenen, remove_audio entfernt die Tonspur. Bestätige Ersetzen und Entfernen ausdrücklich."),
        ("preview · stop", "preview startet ab der angegebenen Szene oder im offenen Entwurf. stop schließt die Vorschau. Den KI-Zugriff beendest du über die Anzeige unten oder die Einstellungen."),
        ("playback", "Spielt ab, pausiert, spult zurück und springt nach Zeit oder zur Nachbarszene. Zum Probehören in der Tabelle gib position und until in Sekunden innerhalb der verfügbaren Länge an."),
        ("display", "Schaltet Regiezeichen, Menüband und Bildspuren in der Tabellenansicht vorübergehend um. Die Ebenenliste im Bildeditor und der Zoom der Arbeitsfläche bleiben in deiner Hand."),
        ("export", "Erzeugt unter „KI-Exporte“ einen neuen Namen. output.format wählt project, pdf, png oder clips. PNG braucht die Szenen-ID. Für PNG und PDF schaltet annotated Regiezeichen hinzu. artifact nennt das Ergebnis."),
        ("request_user", "Bietet unten für bis zu 60 Sekunden eine Aktion an. new und open betreffen Projekte, audio eine Musikdatei. Weitere Möglichkeiten sind clips, originals in der Vorschau, settings, help, rhythm und gallery. pending meldet nur das Angebot."),
        ("Was bestätige ich selbst?", "Du klickst auf den Vorschlag und wählst Dateien selbst aus. Ein Projektwechsel beendet die API. Nur du bestimmst KI-Rechte, Videofreigabe und LAN. Die KI darf keine Eingaben simulieren."),
    ),
    wide("„Exportiere saubere Clips für den Schnitt.“", "Gib einen Titel frei. Prüfe Schnittliste, geschriebene, fehlende, fehlerhafte und verkürzte Clips. Bei mehreren Quellen nutze den manuellen Export. Nach Abbruch können Dateien zurückbleiben."),
    tip("Was passiert bei einem Konflikt?", "Bei stale, external_change, check_state oder Zeitüberschreitung erst den Stand im Fenster prüfen. Keine blinde Wiederholung. Eine Bestätigung im Chat kann die App nicht selbst überprüfen.", "localApi"),
)

chapter("Wo finde ich Hilfe?")
page(
    "interface",
    "Wie bediene ich das Menüband?",
    "Drücke Strg + F1, um die Werkzeuge über dem Storyboard einzublenden. Mit dem Pfeil ganz rechts kehrst du zur Kopfzeile mit dem Menü „Frameboard“ zurück.",
    fig(
        "menueband", 42,
        "Im Storyboard bleiben die Pfeile links und die Vorschau rechts bei jedem Reiter erreichbar.",
    ),
    rows(
        (
            "Reiterzeile",
            "Links kannst du Änderungen rückgängig machen oder wiederholen. Rechts siehst du am Haken, ob deine Arbeit gespeichert ist. Dort kannst du auch die Ansicht wechseln und die Vorschau starten.",
        ),
        (
            "Werkzeuge",
            "Die farbige Nummer oder der Kreis am Bild zeigt die Auswahl. Im Editor hängen die Werkzeuge von dieser Auswahl ab. Bei wenig Platz erreichst du sie über die Liste und die Pfeile.",
        ),
        (
            "Projekt",
            "Im Reiter „Projekt“ findest du die Dateibefehle, die Sprache und das Handbuch. Unter „Musikspur“ lädst du Musik. Unter „Storyboard“ wählst du Spalten aus.",
        ),
        (
            "Sprache",
            "Du kannst Deutsch, Englisch, Französisch oder Japanisch wählen. Deine Texte bleiben unverändert. Die Sprache gilt auf diesem Gerät für alle Projekte.",
        ),
        (
            "Handbuch",
            "Öffne „Handbuch“ oder drücke F1 für die Hilfe zum Werkzeug. Mit Esc oder F1 schließt du die Hilfe. Die Wiedergabe bleibt pausiert.",
        ),
        (
            "Suche",
            "Drücke Strg + F und gib einen Begriff oder eine Seitenzahl ein. Mit der Eingabetaste öffnest du den ersten Treffer.",
        ),
        (
            "Navigation",
            "Mit den Pfeiltasten blätterst du im Handbuch. Unter „Themen im Kapitel“ findest du die Seiten des Kapitels. Der Zurück-Pfeil führt zum letzten Thema.",
        ),
    ),
    links(
        ("Welche Tastenkürzel gibt es?", "keys"),
        ("Wie behebe ich häufige Probleme?", "errors"),
        ("Wie finde ich ein Thema im Register?", "index"),
    ),
    tip(
        "Wie finde ich ein Thema im PDF wieder?",
        "Die Seitenzahlen in der App stimmen mit denen im PDF überein. Im PDF kannst du die Fragen im Inhaltsverzeichnis und die Begriffe im Register anklicken. Beide Fassungen kannst du offline lesen.",
        "index",
    ),
)

page(
    "keys",
    "Welche Tastenkürzel gibt es?",
    "Manche Tasten haben je nach Ansicht eine andere Wirkung. Wenn du gerade Text eingibst, gelten die gewohnten Tastenkürzel für die Textbearbeitung.",
    rows(
        (
            "F1 / Strg + F1",
            "Mit F1 öffnest und schließt du die Hilfe. Mit Strg + F1 blendest du das Menüband ein oder aus.",
        ),
        (
            "Strg + Z",
            "Strg + Z macht eine Änderung rückgängig. Strg + Umschalt + Z stellt sie wieder her. Im Bildeditor geht das auch mit Strg + Y.",
        ),
        (
            "Leertaste",
            "Die Leertaste startet oder pausiert die Wiedergabe. Beim Videoimport speichert sie ein Bild in der Galerie. Dort spielst du das Video mit K ab.",
        ),
        (
            "Pfeil links / rechts",
            "Mit den Pfeiltasten wechselst du die Szene oder beim Videoimport das Bild. In „Rhythmus“ springst du um 0,01 Sekunden. Mit Umschalt sind es zehn Bilder oder 0,10 Sekunden.",
        ),
        (
            "M / R",
            "In „Rhythmus“ setzt du mit M eine Marke. Mit R hörst du die Stelle an. Im Bildeditor zeigt dir R die Vorschau deines Entwurfs.",
        ),
        (
            "V / P / Entf",
            "Im Bildeditor schaltest du mit V den Auswahlmodus und mit P den Stift ein oder aus. Mit Entf löschst du die Auswahl oder eine Taktmarke.",
        ),
        (
            "Mausrad / 0",
            "Mit dem Mausrad zoomst du und mit 0 setzt du den Zoom zurück. Halte beim Ziehen die Leertaste oder die mittlere Maustaste gedrückt, um die Ansicht zu verschieben.",
        ),
        (
            "Strg + Ziehen",
            "Mit Strg zeichnest du das Ziel der Fahrt, mit Strg + Umschalt den Start. Für Schwenks hältst du Umschalt gedrückt, für Hinweise Alt.",
        ),
        (
            "F2 / Alt + Pfeiltaste",
            "Mit F2 benennst du eine Ebene um. Mit Alt und der Pfeiltaste nach oben oder unten verschiebst du sie in der Liste.",
        ),
        (
            "I / Pinsel",
            "Mit I kehrst du die Auswahl um. Halte beim Malen Umschalt gedrückt, um Flächen hinzuzufügen, oder Alt, um sie zu entfernen. Mit derselben Taste und dem Mausrad änderst du die Pinselgröße.",
        ),
        (
            "Alt + Mausrad",
            "Mit Alt und dem Mausrad änderst du die Größe der ausgewählten Figur.",
        ),
        (
            "Eingabetaste",
            "Mit der Eingabetaste bestätigst du den Text, den Wert, den Zuschnitt oder die Auswahl des Zauberstabs.",
        ),
    ),
    tip(
        "Wie schließe ich den Bildeditor?",
        "Mit „Fertig“ oder Strg + S übernimmst du deinen Entwurf. Esc beendet zunächst das aktive Werkzeug oder die Vorschau. Wenn du den Editor mit Esc schließt, verwirfst du den Entwurf.",
        "editor",
    ),
)

page(
    "errors",
    "Wie behebe ich häufige Probleme?",
    "Suche links das Problem, das du beobachtest. Rechts erfährst du, was du prüfen kannst. Falls ein Videoclip fehlt, sieh auch in der Schnittliste unter „Status“ nach.",
    rows(
        (
            "Marke ohne Schnitt",
            "Mit M markierst du nur die Stelle im Lied. Wähle „Schnitte ausrichten“, um Schnitte um höchstens 0,50 Sekunden zu verschieben. Mit „Szenen teilen“ fügst du Schnitte hinzu.",
        ),
        (
            "Freie Bildränder",
            "Wähle „Rahmen ausfüllen“, um das Bild mittig einzupassen. Mit „Bild zuschneiden“ bestimmst du selbst, welcher Ausschnitt zu sehen ist.",
        ),
        (
            "Szenenbild ersetzt",
            "Drücke Strg + Z, um das alte Bild wiederherzustellen. Klicke im Bildeditor mit der rechten Maustaste auf die Galeriekachel, um eine Ebene hinzuzufügen.",
        ),
        (
            "Ebene fehlt",
            "Prüfe, ob das Auge aktiv ist und die Deckkraft über 0 % liegt. Verdeckt eine andere Ebene das Bild? Prüfe auch das Zeitfenster. Bei Bildspuren zählt die Zeit ab der ersten Szene der Spur.",
        ),
        (
            "Kontur reagiert nicht",
            "Öffne das Schloss der Ebene. Wähle „Kontur bearbeiten“, um die Punkte zu bearbeiten, oder „Motiv verschieben“, um den Rahmen zu sehen.",
        ),
        (
            "Auswahl läuft aus",
            "Ziehe die Maus nach links, damit der Zauberstab weniger Farbtöne auswählt. Mit I kehrst du die Auswahl um. Du kannst den Umriss auch von Hand zeichnen.",
        ),
        (
            "Videoordner leer",
            "Prüfe, ob du den Ordner im Dateimanager öffnen kannst. Lösche den Suchtext, falls ein Filter die Videos ausblendet.",
        ),
        (
            "Kapitelmenü fehlt",
            "Du kannst nur dann zu einem Kapitel springen, wenn die Videodatei Kapitel enthält.",
        ),
        (
            "Nur ein Standbild",
            "Prüfe, ob das Bild eine Videomarke hat und das Originalvideo erreichbar ist. Aktiviere dann „Originalvideos“ in der Vorschau.",
        ),
        (
            "Musik verstummt",
            "Endet das Lied vor der letzten Szene, läuft der Film ohne Ton weiter. Lässt sich die Musik gar nicht laden, prüfe Dateigröße, Länge und Format.",
        ),
        (
            "Export ohne Clip",
            "Prüfe, ob das Bild eine Videomarke hat. In der Schnittliste siehst du, ob eine Datei fehlt oder ob du sie beim Export übersprungen hast.",
        ),
    ),
    tip(
        "Was mache ich, wenn Frameboard nicht startet?",
        "Entpacke das ZIP vollständig auf deinem Rechner. Prüfe unter Windows, ob WebView2 installiert ist. Unter Linux zeigt dir sh Start.sh, welche Bibliotheken fehlen. Die Datei README.txt erklärt, wie du sie installierst.",
        "start",
    ),
)

page(
    "index",
    "Wo finde ich ein bestimmtes Thema?",
    "Klicke auf ein Stichwort, um die erste passende Seite zu öffnen. Stehen rechts mehrere Seitenzahlen, kannst du auch direkt die gewünschte Seite auswählen.",
    (
        "register",
        [
            ("Abbrechen", ["editor", "save"]),
            ("Abspielkopf", ["rhythm", "preview"]),
            ("API-Befehle", ["apiRead", "apiBoard", "apiArt", "apiOutput"]),
            ("API und KI", ["localApi", "apiExample", "apiMedia", "apiWork"]),
            ("Audio-Marker", ["rhythm", "beats"]),
            ("Auswahl", ["editor", "manage"]),
            ("Bewegungspfeil", ["move", "ten"]),
            ("Bild im Bild", ["windows", "spans"]),
            ("Bild laden", ["crop", "firstPictures"]),
            ("Bildausschnitt", ["crop", "windows"]),
            ("Bildnummer", ["mark", "csv"]),
            ("Bildquelle", ["layers", "four"]),
            ("Bildspuren", ["spans", "study"]),
            ("Blendendauer", ["transition", "handles"]),
            ("BPM", ["beats"]),
            ("Browser", ["lan"]),
            ("Deckkraft", ["look", "move"]),
            ("Dialog", ["notes"]),
            ("Drehung", ["look", "mask"]),
            ("Ebenenliste", ["manage", "layers"]),
            ("Einblendung", ["move", "transition"]),
            ("Einzelbild", ["mark", "four"]),
            ("Erste Schritte", ["firstSteps", "firstPictures"]),
            ("Export", ["share", "clips"]),
            ("Filter", ["crop"]),
            ("Filmklappe", ["four", "mark"]),
            ("Firewall", ["lanTimeout"]),
            ("Freistellung", ["mask", "wand"]),
            ("Galerie", ["gallery", "layers"]),
            ("Größe einer Figur", ["look", "mask"]),
            ("Hintergrund", ["crop", "mask"]),
            ("Kamerafahrt", ["camera", "cue"]),
            ("Kapitel", ["import", "mark"]),
            ("Konturpunkte", ["mask", "wand"]),
            ("LAN", ["lan"]),
            ("LAN-Port", ["lanPort"]),
            ("Lyrics", ["music", "notes"]),
            ("Maske", ["mask", "originals"]),
            ("Menüband", ["interface", "look"]),
        ],
        [
            ("MP4", ["share", "clips"]),
            ("Musikspur", ["music", "rhythm"]),
            ("Neues Storyboard", ["start", "firstSteps"]),
            ("Originalvideos", ["originals", "clips"]),
            ("PDF", ["share"]),
            ("Programm starten", ["firstSteps", "start"]),
            ("Projektwechsel", ["save", "start"]),
            ("QR-Code", ["lan"]),
            ("Rechner wechseln", ["save", "four"]),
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
            ("Tablet", ["tablet"]),
            ("Taktmarken", ["rhythm", "cuts"]),
            ("Tastenkürzel", ["keys"]),
            ("Tutorials", ["firstSteps", "cutExercise"]),
            ("Übergänge", ["transition", "handles"]),
            ("Verbindung unterbrochen", ["draftSync"]),
            ("Videomarke", ["mark", "originals"]),
            ("Vorschau", ["preview", "originals"]),
            ("Zauberstab", ["wand", "mask"]),
            ("Zeitfenster", ["move", "cue"]),
            ("Zeitüberschreitung", ["lanTimeout"]),
            ("Zoom", ["camera", "crop"]),
        ],
    ),
    tip(
        "Wie öffne ich die Hilfe in der App?",
        "Drücke F1, um die Hilfe zum aktuellen Werkzeug zu öffnen. Mit Strg + F suchst du nach einem Stichwort oder einer Seitenzahl.",
        "interface",
    ),
)
