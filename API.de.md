# Frameboard mit einem KI-Programm bedienen

[English](API.md) · **Deutsch** · [Skill öffnen](skills/frameboard/SKILL.md) · Handbuch ab Seite 49

**[Alle 36 Befehle nach Aufgabe](#operations)** · [Maschinenlesbarer Offline-Katalog](API-catalog.json) · Handbuch Seiten 49–56

In `API-catalog.json` findest du unter `operations` jeden Befehl mit `request`, `response`, gegebenenfalls `draftRequest`, Rechten, Ansichten und Fehlercodes. `transport` nennt die Grenzen für Anfragen und Bilder. Die Datei enthält keine Sitzung. Den aktuellen Modus und die Verfügbarkeit prüfst du in der laufenden App mit `status` und `describe`.

## Ein erster Versuch in fünf Minuten

Mit **0.1.6** kannst du den KI-Modus einschalten, Vorlagen prüfen, Bilder und Videoframes importieren und die 36 Befehle mit `describe` abfragen. Die ältere Version 0.1.5 bietet in den Einstellungen direkt „Nur lesen“ und „Bearbeiten“ mit kleinerem Befehlsumfang.

1. Starte die Desktop-App mit dem Schalter „KI-Modus“ und öffne ein Übungsprojekt. Sichere wichtige Arbeit mit **Projekt exportieren**. Für diesen Versuch bleibst du in der Tabelle.
2. Öffne **Frameboard → Einstellungen** oder **Projekt → Einstellungen**. Schalte **KI-Modus** ein. Die lokale API startet sofort mit **Nur lesen**. Klicke auf **Schließen**. Unten siehst du den aktiven Modus. Die LAN-Freigabe wird nicht benötigt.
3. Verwende ein KI-Programm, das auf diesem Rechner unter demselben Benutzerkonto lokale Werkzeuge ausführen darf. Gib ihm die Datei `skills/frameboard/SKILL.md` aus dem entpackten Ordner als Anleitung. Programme mit Agent Skills können den Ordner `frameboard` übernehmen. Der enthaltene Python-Code braucht Python ab 3.9 und keine zusätzlichen Pakete. Ein reiner Chat oder ein entfernt laufendes Terminal erreicht die App nicht.
4. Bitte das Programm „Lies die Skill-Datei. Nenne mir die Titel und die Dauer der ersten drei Szenen in Frameboard.“ Vergleiche die Antwort mit dem Fenster.
5. Öffne die Einstellungen erneut. Wähle unter **KI-Modus** ausdrücklich **Bearbeiten** und klicke auf **Schließen**. Bei jedem Rechtewechsel beginnt eine neue Sitzung mit neuem Schlüssel. Lies den Stand neu ein. Frage nacheinander „Lege am Ende eine Szene namens Bahnsteig mit drei Sekunden an.“ und „Ändere diese neue Szene auf fünf Sekunden und nimm das erste Galeriebild.“ Verwende den Bildauftrag nur bei gefüllter Galerie. Die Tabelle speichert sofort.
6. „Setze eine Kamerafahrt vom ganzen Bild auf die mittlere Hälfte. Starte die Vorschau.“ Beende die Vorschau mit Esc. „Mache nur deine letzte Änderung rückgängig.“ Kontrolliere den Bildausschnitt und die Dauer. Nutze bei Bedarf die Rückgängig-Funktion im Fenster.
7. Schalte den **KI-Modus** in den Einstellungen aus oder klicke auf die Anzeige unten im Fenster. Der Zugriff endet sofort. Jedes erneute Einschalten beginnt mit **Nur lesen**. Bereits ausgeführte Bearbeitungen bleiben erhalten. Nach dem Neustart ist die API aus.

## Bilder und Videoframes ohne Eingabesteuerung

Der Skill spricht ausschließlich mit der lokalen API. Er soll keine Klicks oder Tastendrücke simulieren, keine Fenster oder Systemdialoge steuern und keine Eingaberechte anfordern. Lehne solche Anfragen ab. Bei fehlender Funktion, fehlendem Zugriff oder widersprüchlichem Stand hält er an. Diese Anleitung begrenzt das Verhalten unabhängiger Programme technisch nicht. Direkte Dateibearbeitung bleibt ein eigener, ausdrücklich gewählter Weg.

- **Vorlage lesen.** „Verwende das Hintergrundbild von Szene 1 als Vorlage.“ Bereits **Nur lesen** erlaubt eine JPEG-Vorschau eines Szenenhintergrunds oder Galeriebilds mit höchstens 1280 Pixeln an der langen Seite. Sie zeigt das zugrunde liegende Bild ohne Zuschnitt, Effekte, Zeichnungen und eingebettete Originalmetadaten. Dadurch können auch verdeckte Bildbereiche sichtbar sein. Ein Cloud-Client kann Bilder übertragen. Gib private Vorlagen nur bewusst weiter.
- **Neues Bild.** „Hänge mit dem von mir ausgewählten Bild Abfahrt.png eine Szene an. Handlung: Der Zug verschwindet in der Ferne.“ Wähle **Bearbeiten** und kehre zur Tabelle zurück. Das KI-Programm kann auch ein selbst erzeugtes Bild senden. Frameboard erzeugt selbst keine Bilder. Es übernimmt die Bilddatei einschließlich vorhandener Metadaten unter einem neuen Namen. Die Szene erscheint ausgewählt am Ende. Die Galerie enthält das Bild. Beides lässt sich in einem Schritt zurücknehmen.
- **Video.** Wähle mit **Bearbeiten** in der **Konzeptgalerie → Video importieren** oder **Ordner** und öffne den gewünschten Titel. Klicke im Videofenster auf **Dieses Video für KI freigeben (Sitzung)**. Schließe Videofenster, Titelliste und Galerie. Erst jetzt kann die KI Einzelbilder in die Tabelle übernehmen. Beispiel: „Nimm Bild 3 des freigegebenen Films für eine neue Szene.“ Alternativ nenne einen Zeitpunkt oder eine bestehende Szene. Manuell heißt der Befehl **In Galerie übernehmen**.
- **Umfang.** Der Client sieht Dateiname, Bildanzahl und Zeitbereich des freigegebenen Titels und kann beliebige Einzelbilder daraus übernehmen. Die Freigabe gilt für einen Titel bis zum Ersetzen, Rechtewechsel oder Abschalten des KI-Modus. Die übrige Bibliothek bleibt privat. Übernommene Bilder bleiben im Projekt. Für den Schnitt braucht Frameboard weiterhin das Originalvideo. Bei einem geänderten Video öffne es erneut und erteile die Freigabe neu.

## Was wird freigegeben?

Frameboard enthält kein Sprachmodell und braucht keinen Anbieterzugang. Die Schnittstelle lauscht ausschließlich auf diesem Rechner. Andere Programme deines Benutzerkontos können während der Freigabe ebenfalls auf die API zugreifen. Gib nur vertrauenswürdigen Werkzeugen Zugriff. Cloud-Clients können auch gelesene Texte und Entwürfe an ihren Anbieter senden. Nutze für vertrauliche Arbeit ein lokales Modell und Werkzeuge ohne externe Übertragung. Die API begrenzt ausschließlich ihre eigenen Befehle. Ein Programm mit zusätzlichem Dateizugriff hat weiterhin seine eigenen Rechte.

Die API arbeitet im offenen Fenster. In einem Entwurf kann sie nur visuelle Felder der bearbeiteten Szene ändern. Ein verbundenes Tablet erhält abgeschlossene Zeichenänderungen. Bei einem von dir geöffneten oder mitbearbeiteten Entwurf entscheidest du selbst über **Fertig** oder Abbrechen. Bearbeiten erlaubt auch das Löschen von Szenen und lokale Exporte. Es gibt keinen freien Datei- oder Programmzugriff.

Für externe Dateibearbeitung bleibt `board.json` verfügbar. Sie zeigt den gespeicherten Stand ohne offenen Entwurf. Schließe vorher den Entwurf und schalte die API aus. Lies den aktuellen Inhalt neu ein, erhalte IDs und unbekannte Felder und ersetze die Datei nur nach einem Vergleich mit dem ursprünglichen Stand. Beachte die Sperrdatei `.lock`. Verwende beide Wege zeitlich getrennt.

## Welche Befehle kennt meine laufende Version?

Bitte den Client zum Beispiel „Prüfe, welche Übergänge diese Version erlaubt und ob du sie gerade ändern darfst. Ändere nichts.“ Dafür genügt **Nur lesen**. Der Skill verlinkt beide Anleitungen. Kopierst du ihn einzeln, findest du sie im Hauptordner des entpackten Programms. Der Client kann die laufende App direkt fragen. Die Liste umfasst die lokale API. Die KI kann Ebenen bearbeiten. Die Lasche „Ebenen“ öffnest du selbst rechts im Bildeditor.

Ab **0.1.6** meldet `status.capabilities` den Eintrag `describe`. Sende mit derselben Anmeldung an `POST /v1` zuerst `{"op":"describe"}` und für Details etwa `{"op":"describe","operation":"edit"}`. Beide Abfragen arbeiten ohne Revision, ändern weder Auswahl noch Entwurf und liefern keine Projektinhalte. Fehlt der Eintrag, verwende nur die mit der installierten Version dokumentierten Funktionen. Bei unklarer Unterstützung oder fehlender Berechtigung halte an.

```python
state = frame("status")
if "describe" not in state.get("capabilities", []):
    raise RuntimeError("Bitte die Anleitung dieser Version verwenden.")
catalog = frame("describe")
names = list(catalog["operations"])
detail = frame("describe", operation="edit")
edit = detail["operations"]["edit"]
schema = edit["draftRequest" if detail["view"] == "draft" else "request"]
transitions = schema["properties"]["changes"]["properties"]["transition"]["enum"]
print(names, transitions, edit["available"], edit["blockedBy"])
```

- **Unterstützt oder gerade möglich?** `appVersion` bezeichnet die App, `version` das API-Protokoll. `operations` ordnet jedem Befehl Zweck, Endpunkt, benötigte Rechte, Ansichten und Revisionspflicht zu. `available` ist eine Momentaufnahme. `blockedBy` nennt bekannte Hindernisse, etwa `read_only`, `draft_open`, `video_not_shared` oder fehlende Schritte zum Rückgängigmachen. Eine Freigabe erteilt die Abfrage nie. Ziel, Revision, Dateien und Werte werden beim Aufruf erneut geprüft.
- **Details lesen.** `request` und `response` sind eigenständige JSON-Schemas nach Draft 2020-12. Für `edit` im Entwurf gilt `draftRequest`. Dort ist nur die aktuelle Szene über ihre ID bearbeitbar. `required` benennt Pflichtfelder. Bei `oneOf` muss genau eine Variante passen. Zusätzliche Angaben wie `unit`, `maxUtf16Units`, `constraints`, `minimumFrom` und `maximumFrom` beschreiben Einheiten und abhängige Grenzen. Prüfe sie zusätzlich zum Schema. Die Quelle für Bildnummer und Zeit ist der gewählte Eintrag aus `status.videos`.
- **Transport und Fehler.** `transport` nennt die Größenlimits einschließlich der Bildgrenzen für `/v1/images`. Pro Befehl nennt `errors` mögliche Fehlercodes. Die gleichnamige Zuordnung auf oberster Ebene enthält den HTTP-Status. Bei unbekanntem Befehlsnamen in `operation` folgt 404, bei falschem Typ oder zusätzlichen Feldern 400. Nutze für Änderungen stets den zuletzt geprüften Stand aus `status` oder einer erfolgreichen Änderung.

<a id="operations"></a>

## Welche Aufgaben kann ich der KI geben?

Ab **0.1.6** ordnet die folgende Übersicht Menüband, Kontextmenüs und Dialoge den Befehlen zu. Frage mit `describe` nach dem jeweiligen Schema. In **Nur lesen** funktionieren `status`, `describe`, `scene`, `inspect`, `beats`, `reference` und `composition`. Die beiden Bildabfragen brauchen zusätzlich die geprüfte `revision`. Alle weiteren Befehle erfordern **Bearbeiten** und die aktuelle Revision. Schließe Dialoge und beende laufende Eingaben zuerst.

<!-- coverage -->
| Bereich der App | API und Wirkung |
| --- | --- |
| Einstellungen und Status | `describe` nennt die Möglichkeiten der laufenden Version. `status` meldet Projekt, Freigabe, Auswahl, Entwurf, Galerie und Verlauf. `inspect` ergänzt Zeitleiste, Spalten, Ebenen, Ton, Schnittplan und Ansicht der Tabelle. |
| Projekt | `project` setzt Titel, Vorlauf und sichtbare Spalten. Änderungen der Tabelle werden automatisch gespeichert. `request_user` mit new oder open bietet Neues Projekt bzw. Öffnen und Import an. Du wählst die Datei und bestätigst das Ersetzen. Ein Projektwechsel beendet die API. |
| Projekt und Ausgabe | `export` erzeugt eine Projektdatei mit Projektmedien (project), ein Storyboard (pdf), ein Szenenbild (png) oder Schnittliste und saubere ProRes-Clips (clips). Für PNG ist die Szenen-ID Pflicht. Bei PNG und PDF nimmt annotated=true Regiezeichen mit. |
| Szenenleiste und Zeilenmenü | `select` springt zur Szene. `create` hängt sie an. Mit `move` an die gewünschte Position ab 1 schieben, auch zum Einfügen vor oder nach einer Zeile. `duplicate` erzeugt eine unabhängige Kopie direkt dahinter. `delete` entfernt auch abhängige Bildverweise. Prüfe zuerst die Ebenen der anderen Szenen. |
| Tabelle und Spaltenmenü | `scene` liest die Zeile einschließlich offener Bildänderungen. `edit` setzt Dauer, Titel, Handlung, Einstellung, Regie, Dialog, Liedtext und weitere Textfelder. `set_start` ändert die vorherige Dauer oder den Vorlauf. `split` teilt an absoluten Sekundenpositionen. Für „Alle“ oder „Zurücksetzen“ nutze unter project alle Spalten bzw. action, direction und sound. |
| Bildeditor und Verlauf | `open` beginnt einen Entwurf. `save` übernimmt ihn, `discard` verwirft ihn nach Bestätigung. Beides geht nur bei canSave=true und passender ID. `undo` und `redo` gelten nur für eigene ununterbrochene Schritte im jeweiligen Bereich. |
| Galerie und Bildquellen | `reference` zeigt den Hintergrund oder eine Galerievorlage. `composition` rendert eine statische Montage mit Ebenen und Stiftstrichen, optional mit Regiezeichen. `import_image` nimmt Bilddaten an. Über galleryId ein Bild zuordnen oder austauschen. `collect` übernimmt ein gerendertes Bild in die Galerie. `gallery` benennt eine Karte um oder entfernt sie. |
| Videoimport und Marken | `frame_preview` liefert ein JPEG ohne Import, `capture` übernimmt das Einzelbild. status.videos enthält Kapitel, Startbilder und Zeiten. Nutze die Bildnummer des Kapitels zum Anspringen. Bei eindeutig passender aktueller Quelle nennt gallery[].video.sourceId den Bezug. Ordner durchsuchen und einen Titel freigeben kannst nur du. |
| Bild, Zuschnitt und Farbe | `art` mit image setzt fit, fill oder ein Rechteck, Original, Graustufen oder Skizze, Spiegelung, Drehung, Deckkraft und Videozeitversatz. clear_image entfernt den Hintergrund. Für Zuschnitt gelten relative Bildgrenzen, die das ganze Bildfeld abdecken müssen. |
| Zeichenwerkzeuge und Kontextmenü | edit.add legt Stiftstrich, Text, Schwenkpfeil oder Bild im Bild an. art mit draw zeichnet Hinweis, Start- oder Zielrahmen, Teilung oder Einblendung. object ändert Punkte, Enden, Stil, Text und Ebenen über die stabile markId. edit.mark entfernt lokale Objekte. |
| Freistellen und Verfeinern | art mit mask übernimmt Kontur und weitere Ringe. wand wählt Farbbereiche nach Toleranz aus, ergänzt oder subtrahiert Flächen und invertiert auf Wunsch. Mit base=existing eine bestehende Maske nachmalen, mit alpha sichtbare Pixel eines transparenten Bilds wählen. brushes arbeitet auf der 960 × 540 großen Maske. Pfadpunkte wie im Bildeditor auf 1280 × 720 beziehen. |
| Ebenenliste und Bildspuren | art.object ändert Quelle, Papier, Namen, Sichtbarkeit, Sperre, Form, Ausschnitt, Lage und Größe. `order` ordnet lokal von vorn ab 1 ein. `span` verschiebt, verlängert oder kürzt die Bildspur von firstId bis lastId. null als markId steht für die Grundebene. Bearbeite geteilte Ebenen an ihrer Ursprungszeile aus inspect.layers.ownerIds. |
| Bewegung und Übergänge | edit.cameraMove setzt Start und Ziel. art mit camera oder object.layer steuert Zeitanteile, Kurve, Richtung und Vergrößerung. Ebenen unterstützen Einblenden, Bewegungsweg und Quellkamera. edit.transition und transitionDuration bestimmen den Szenenwechsel. |
| Tonspur und Rhythmus | request_user mit audio bietet Laden oder Ersetzen an. `beats` schätzt das Tempo und schlägt Marken vor. `rhythm` ergänzt Marken (merge) oder ersetzt die Liste einschließlich Verschieben, Löschen oder Leeren (replace). align richtet Schnitte aus, split teilt, generate ersetzt Szenen, remove_audio entfernt die Tonspur. |
| Transport und Vorschau | `preview` startet ab einer Szene oder dem aktuellen Entwurf. `playback` springt zu Zeit oder Nachbarszene, spult zurück, spielt oder pausiert. In der Tabelle lässt sich mit position und until ein Ausschnitt anhören. `stop` schließt die Vorschau. Originalvideos in der Vorschau über request_user mit originals anfordern. |
| Ansicht, Hilfe und Freigabe | `display` schaltet Regiezeichen, Menüband und Bildspuren für die aktuelle Ansicht um. request_user bietet auch gallery, rhythm, settings, help und den manuellen Export clips an. Sprache, Vollbild, Zoom der Arbeitsfläche, Fenster, Dateiauswahl, LAN, KI-Rechte und Konfliktentscheidungen bleiben bei dir. |
<!-- /coverage -->

**Sicher arbeiten.** Eine Anforderung mit `request_user` zeigt höchstens 60 Sekunden lang einen Vorschlag unten im Fenster. `pending` meldet nur das Angebot. Klicke selbst darauf oder schließe es. Nach einer Änderung zuerst erneut den Stand prüfen. Ohne Freigabe kann die KI keine Dialoge bedienen. Vor dem Löschen, Verwerfen oder Ersetzen die konkrete Wirkung bestätigen lassen. `confirm:true` bzw. `remove:true` ist die Erklärung des Clients, dass die Zustimmung vorliegt. Frameboard kann diese Zustimmung im Chat nicht überprüfen.

**Exporte.** Jede Ausgabe erhält einen neuen Namen unter `KI-Exporte` im Projektordner. Die Antwort nennt nur `artifact`. Ein Projekt enthält Bilder und gegebenenfalls Ton, Originalvideos brauchst du separat. Für automatische Clips muss der passende einzelne Titel freigegeben sein. Kontrolliere `written`, `missing`, `failed`, `short` und die Schnittliste. Für mehrere Quellen oder ein eigenes Ziel nutze den manuellen Export. Rückgängig entfernt keine Dateien. Nach Abbruch können Teilergebnisse verbleiben.

**Praxis mit dem Python-Helfer im Skill.** Lade ein Übungsprojekt mit Ton und frage im Lesemodus nach Vorschlägen nahe an Schnitten. Die Prüfung verändert keine Marke.

~~~python
overview = frame("describe")
if overview["operations"]["beats"]["available"]:
    analysis = frame("beats", every=4, nearCuts=True)
    print(analysis["estimatedBpm"], analysis["proposals"])
~~~

Für ein ausdrücklich gewünschtes PDF in der Tabelle mit **Bearbeiten** und geprüftem Projekt verwende den folgenden Aufruf. Warte bei großen Exporten vor einer erneuten Prüfung bis zu zehn Minuten.

~~~python
info, schema = contract("export")
if info["available"]:
    result = frame("export", revision=state["revision"], output={"format":"pdf", "annotated":True})
    print(result["artifact"])
~~~

## JSON-API v1 für eigene Werkzeuge

Der [einzige Skill](skills/frameboard/SKILL.md) enthält einen ausführbaren Python-Client. Lies die Sitzungsdatei nur im lokalen Prozess ein. Sie liegt unter Linux in `~/.local/state/frameboard/api.json`, unter Windows in `%LOCALAPPDATA%\Frameboard\api.json`. Die Felder `port` und `token` gelten nur für diese Aktivierung. Zeige die Datei und die HTTP-Header nie an und kopiere sie weder ins Projekt noch in den Chat. Bei einem zweiten aktiven Fenster oder einem unzugänglichen Profil schlägt der Start fehl.

Sende genau eine Anfrage gleichzeitig direkt an `POST http://127.0.0.1:<port>/v1` mit `Content-Type: application/json` und `Authorization: Bearer <token>`. Verwende weder Proxy noch Weiterleitungen. Für /v1 gelten maximal 128 KiB pro Anfrage. Fremde Hosts, Browseranfragen mit Origin oder Sec-Fetch-Headern und falsche Schlüssel werden abgewiesen. Keine Firewall-Regel erforderlich.

| op | Weitere Felder | Ergebnis |
| --- | --- | --- |
| status | keine | version, capabilities, mode, revision, title, scenes mit id/title/duration, gallery mit id/title, ggf. selected und draft als Szenen-ID, preview, canSave, canUndo, canRedo, videos |
| describe | optional operation | Unterstützte Befehle, aktuelle Verfügbarkeit und auf Wunsch Details zu einem Befehl |
| scene | id | revision, draft als Wahrheitswert und scene mit Texten, Dauer, Bildbezug und Zeichenobjekten der Szene. Keine Mediendateien oder Quellpfade |
| select, open | id | Tabellenzeile auswählen oder als Entwurf öffnen |
| create, edit | changes, bei edit auch id | Anhängen oder gezielt ändern. affected enthält die Szenen-ID |
| move | id, position | Neue Position ab 1 |
| preview, stop | id nur bei preview | Vorschau ab Szene starten oder beenden |
| save | id | Eigenen Entwurf übernehmen und schließen, wenn canSave wahr ist |
| undo, redo | keine | Eigene Schritte im aktuellen Bereich zurücknehmen oder wiederholen |

Ab **select** brauchen alle Befehle außerdem **revision** aus der zuletzt geprüften Antwort und den Modus **Bearbeiten**. Jeder Erfolg liefert den neuen Status. Verwende stabile IDs statt Zeilennummern. Beispiel mit dem Python-Helfer aus dem Skill, wenn die Tabelle geöffnet ist und der Auftrag eine neue Szene umfasst.

```python
s = frame("status")
s = frame("create", revision=s["revision"], changes={"title":"Bahnsteig", "duration":3})
sid = s["affected"]
s = frame("edit", revision=s["revision"], id=sid, changes={"duration":5})
s = frame("edit", revision=s["revision"], id=sid,
          changes={"cameraMove":{"start":[0,0,1280], "end":[320,180,640]}})
s = frame("undo", revision=s["revision"])
```

### Medienbefehle

Prüfe zuerst `status.capabilities`. Frühere Versionen kennen diese Befehle eventuell noch nicht. Übergib immer die geprüfte `revision`. Sende `reference` und `capture` an `/v1`. Nur `import_image` geht mit denselben Headern an `/v1/images`. Der [Skill](skills/frameboard/SKILL.md) enthält ausführbare Beispiele.

| op | Weitere Felder | Ergebnis |
| --- | --- | --- |
| reference | Genau eines von Szenen-ID `id` oder `galleryId` | revision, mime, width, height, data (JPEG als Base64). Nur lesen genügt. |
| import_image | title (1–256 Einheiten), mime, data, optional changes | Standard-Base64 ohne Daten-URL. PNG, JPEG oder WebP bis 8 MiB, höchstens 8192 Pixel pro Seite und 16.777.216 Pixel insgesamt. Bis 128 KiB für die übrigen JSON-Felder. |
| capture | sourceId, entweder frame oder timeUs, optional changes | Nutze die id aus status.videos. Ganze Bildnummer von 1 bis frames oder ganze Mikrosekunden von firstUs bis lastUs. Es gilt der letzte Bildbeginn bis einschließlich dieser Zeit. |

Beide Importe brauchen Bearbeiten und die Tabelle. Ohne changes entsteht nur ein Galerieeintrag. Mit nicht leeren create-Feldern ohne galleryId wird im selben Schritt eine neue Szene angehängt und ausgewählt. Prüfe galleryId, selected und affected und lies die Szene nochmals aus. Für eine vorhandene Szene importiere in die Galerie und verwende anschließend edit mit der neuen galleryId. Frameboard nutzt dieselben FFmpeg-Zeitstempel wie beim manuellen Import. Prüfe gallery[].video.frame und timeUs. Das Projekt merkt sich Dateiname, Größe und gegebenenfalls relativen Bibliotheksnamen und Kapitel. Der Client kann keine Pfade oder URLs übergeben.

Bei `video_not_shared` fehlt die Freigabe. Bei `already_captured` suche und prüfe das vorhandene Bild. Prüfe bei `out_of_range`, `video_unavailable`, `invalid_image` oder HTTP 413 die Quelle, Grenzen und den aktuellen Stand. Wiederhole Schreibzugriffe nie automatisch. Rückgängig entfernt den Eintrag und erhält die Bilddatei. Bei einem unterbrochenen Speichervorgang kann eine unverknüpfte Datei im Projekt bleiben.

### Welche Felder akzeptiert changes?

- Tabelle zusätzlich zu den visuellen Feldern · `duration` in Sekunden von 0,01 bis 86400 auf Hundertstel sowie `title action direction acting mood lighting effects music lyrics shot sound dialogue`. Texte bis 16.000 UTF-16-Einheiten.
- `galleryId` ersetzt das Hintergrundbild durch ein Galeriebild. Bei einem Bildwechsel werden Zuschnitt, Look, Filter und Video-Versatz zurückgesetzt. `transitionDuration` reicht von 0,01 Sekunden bis zur Szenendauer. Für `transition` gelten die gespeicherten Werte Schnitt, Überblendung, Schwarzblende, Weißblende, Wischblende rechts, Wischblende links, Diagonalblende, Irisblende, Schieben links und Schieben rechts.
- `cameraMove` setzt start und end jeweils als [links, oben, Breite] im Format 16:9 innerhalb von 1280 × 720, Mindestbreite 64. Optional ist curve mit smooth, linear, easeIn oder easeOut. Die Fahrt gilt über die ganze Szene und behält vorhandene Start- und Ziel-IDs.
- `add` fügt genau ein Objekt ein. Für pen verwende points mit 2 bis 4096 Punkten [x,y], für arrow oder text die Punkte a und b, für text zusätzlich text. Optional sind color (#RRGGBB) und width (1–50). Für pip verwende a und b als linke obere und rechte untere Ecke sowie galleryId. Beispiel für changes ist `{"add":{"type":"pen","points":[[20,10],[40,50]]}}`.
- `mark` ändert eine Ebene anhand ihrer id mit name, hidden, opacity (0–1) oder rotation (−180 bis 180). `{"mark":{"id":"…","remove":true}}` entfernt ein lokales Objekt. Gesperrte Ebenen bleiben geschützt. Szenenübergreifende Ebenen lassen sich darüber nicht löschen.

### Fehler beheben

HTTP 400 bedeutet ungültige Daten, 403 fehlende Berechtigung und 404 eine unbekannte ID. Bei 409 prüfe das Feld `error`. Schließe offene Dialoge, beende eine Eingabe oder die Vorschau bei `busy` oder `preview`. Bei `draft_open` oder `protected_draft` entscheide im Bildeditor. Nach fremden Änderungen endet die API-Rückgängigfolge. Ein Projektwechsel, das Neuladen einer externen Fassung oder manuelles Zurücknehmen eines Tabellenstands kann die Freigabe beenden. Prüfe bei `stale`, `external_change`, `check_state`, HTTP 503 oder Zeitüberschreitung Fenster, aktuellen Status und Zielszenen. Ein Schritt kann bereits erfolgt sein. Wiederhole ihn niemals blind.
