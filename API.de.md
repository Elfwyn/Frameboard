# Frameboard mit einem KI-Programm bedienen

[English](API.md) · **Deutsch** · [Skill öffnen](skills/frameboard/SKILL.md) · Handbuch ab Seite 49

## Ein erster Versuch in fünf Minuten

1. Starte die Desktop-App ab Version 0.1.5 und öffne ein Übungsprojekt. Sichere wichtige Arbeit mit **Projekt exportieren**. Für diesen Versuch bleibst du in der Tabelle.
2. Öffne **Frameboard → Einstellungen** oder **Projekt → Einstellungen**. Scrolle zu **Lokale API für KI-Werkzeuge**. Wähle **Nur lesen**. Unten im Fenster erscheint die API-Anzeige. Die LAN-Freigabe wird nicht benötigt.
3. Verwende ein KI-Programm, das auf diesem Rechner unter demselben Benutzerkonto lokale Werkzeuge ausführen darf. Gib ihm die Datei `skills/frameboard/SKILL.md` aus dem entpackten Ordner als Anleitung. Programme mit Agent Skills können den Ordner `frameboard` übernehmen. Der enthaltene Python-Code braucht Python ab 3.9 und keine zusätzlichen Pakete. Ein reiner Chat oder ein entfernt laufendes Terminal erreicht die App nicht.
4. Bitte das Programm „Lies die Skill-Datei. Nenne mir die Titel und die Dauer der ersten drei Szenen in Frameboard.“ Vergleiche die Antwort mit dem Fenster.
5. Klicke auf die API-Anzeige mit dem Kreuz und wähle anschließend in den Einstellungen **Bearbeiten**. Frage nacheinander „Lege am Ende eine Szene namens Bahnsteig mit drei Sekunden an.“ und „Ändere diese neue Szene auf fünf Sekunden und nimm das erste Galeriebild.“ Verwende den Bildauftrag nur bei gefüllter Galerie. Die Tabelle speichert sofort.
6. „Setze eine Kamerafahrt vom ganzen Bild auf die mittlere Hälfte. Starte die Vorschau.“ Beende die Vorschau mit Esc. „Mache nur deine letzte Änderung rückgängig.“ Kontrolliere den Bildausschnitt und die Dauer. Nutze bei Bedarf die Rückgängig-Funktion im Fenster.
7. Beende die Freigabe mit der API-Anzeige oder **Einstellungen → API ausschalten**. Bereits ausgeführte Bearbeitungen bleiben erhalten. Nach dem Neustart ist die API aus.

## Was wird freigegeben?

Frameboard enthält kein Sprachmodell und braucht keinen Anbieterzugang. Die Schnittstelle lauscht ausschließlich auf diesem Rechner. Andere Programme deines Benutzerkontos können während der Freigabe ebenfalls auf die API zugreifen. Gib nur vertrauenswürdigen Werkzeugen Zugriff. Cloud-Clients können auch gelesene Texte und Entwürfe an ihren Anbieter senden. Nutze für vertrauliche Arbeit ein lokales Modell und Werkzeuge ohne externe Übertragung. Die API begrenzt ausschließlich ihre eigenen Befehle. Ein Programm mit zusätzlichem Dateizugriff hat weiterhin seine eigenen Rechte.

Die API arbeitet im offenen Fenster. In einem Entwurf kann sie nur visuelle Felder der bearbeiteten Szene ändern. Ein verbundenes Tablet erhält abgeschlossene Zeichenänderungen. Bei einem von dir geöffneten oder mitbearbeiteten Entwurf entscheidest du selbst über **Fertig** oder Abbrechen. Es gibt keinen API-Befehl zum Verwerfen, Löschen einer Szene, Öffnen fremder Projekte, Lesen beliebiger Dateien oder Ausführen von Programmen.

Für externe Dateibearbeitung bleibt `board.json` verfügbar. Sie zeigt den gespeicherten Stand ohne offenen Entwurf. Schließe vorher den Entwurf und schalte die API aus. Lies den aktuellen Inhalt neu ein, erhalte IDs und unbekannte Felder und ersetze die Datei nur nach einem Vergleich mit dem ursprünglichen Stand. Beachte die Sperrdatei `.lock`. Verwende beide Wege zeitlich getrennt.

## JSON-API v1 für eigene Werkzeuge

Der [einzige Skill](skills/frameboard/SKILL.md) enthält einen ausführbaren Python-Client. Lies die Sitzungsdatei nur im lokalen Prozess ein. Sie liegt unter Linux in `~/.local/state/frameboard/api.json`, unter Windows in `%LOCALAPPDATA%\Frameboard\api.json`. Die Felder `port` und `token` gelten nur für diese Aktivierung. Zeige die Datei und die HTTP-Header nie an und kopiere sie weder ins Projekt noch in den Chat. Bei einem zweiten aktiven Fenster oder einem unzugänglichen Profil schlägt der Start fehl.

Sende genau eine Anfrage gleichzeitig direkt an `POST http://127.0.0.1:<port>/v1` mit `Content-Type: application/json` und `Authorization: Bearer <token>`. Verwende weder Proxy noch Weiterleitungen. Maximal 128 KiB pro Anfrage. Fremde Hosts, Browseranfragen mit Origin oder Sec-Fetch-Headern und falsche Schlüssel werden abgewiesen. Keine Firewall-Regel erforderlich.

| op | Weitere Felder | Ergebnis |
| --- | --- | --- |
| status | keine | version, mode, revision, title, scenes mit id/title/duration, gallery mit id/title, ggf. selected und draft als Szenen-ID, preview, canSave, canUndo, canRedo |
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

### Welche Felder akzeptiert changes?

- Tabelle zusätzlich zu den visuellen Feldern · `duration` in Sekunden von 0,01 bis 86400 auf Hundertstel sowie `title action direction acting mood lighting effects music lyrics shot sound dialogue`. Texte bis 16.000 UTF-16-Einheiten.
- `galleryId` ersetzt das Hintergrundbild durch ein Galeriebild. Bei einem Bildwechsel werden Zuschnitt, Look, Filter und Video-Versatz zurückgesetzt. `transitionDuration` reicht von 0,01 Sekunden bis zur Szenendauer. Für `transition` gelten die gespeicherten Werte Schnitt, Überblendung, Schwarzblende, Weißblende, Wischblende rechts, Wischblende links, Diagonalblende, Irisblende, Schieben links und Schieben rechts.
- `cameraMove` setzt start und end jeweils als [links, oben, Breite] im Format 16:9 innerhalb von 1280 × 720, Mindestbreite 64. Optional ist curve mit smooth, linear, easeIn oder easeOut. Die Fahrt gilt über die ganze Szene und behält vorhandene Start- und Ziel-IDs.
- `add` fügt genau ein Objekt ein. Für pen verwende points mit 2 bis 4096 Punkten [x,y], für arrow oder text die Punkte a und b, für text zusätzlich text. Optional sind color (#RRGGBB) und width (1–50). Für pip verwende a und b als linke obere und rechte untere Ecke sowie galleryId. Beispiel für changes ist `{"add":{"type":"pen","points":[[20,10],[40,50]]}}`.
- `mark` ändert eine Ebene anhand ihrer id mit name, hidden, opacity (0–1) oder rotation (−180 bis 180). `{"mark":{"id":"…","remove":true}}` entfernt ein lokales Objekt. Gesperrte Ebenen bleiben geschützt. Szenenübergreifende Ebenen lassen sich darüber nicht löschen.

### Fehler beheben

HTTP 400 bedeutet ungültige Daten, 403 fehlende Berechtigung und 404 eine unbekannte ID. Bei 409 prüfe das Feld `error`. Schließe offene Dialoge, beende eine Eingabe oder die Vorschau bei `busy` oder `preview`. Bei `draft_open` oder `protected_draft` entscheide im Bildeditor. Nach fremden Änderungen endet die API-Rückgängigfolge. Ein Projektwechsel, das Neuladen einer externen Fassung oder manuelles Zurücknehmen eines Tabellenstands kann die Freigabe beenden. Prüfe bei `stale`, `external_change`, `check_state`, HTTP 503 oder Zeitüberschreitung Fenster, aktuellen Status und Zielszenen. Ein Schritt kann bereits erfolgt sein. Wiederhole ihn niemals blind.
