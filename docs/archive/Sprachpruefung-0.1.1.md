# Wie verständlich ist die Dokumentation von Frameboard 0.1.1?

[English](Review-0.1.1.md) · **Deutsch** · [Dokumentation](../README.md)

Am 23. Dezember 2026 wurden die README des Projekts, die Begleittexte für beide Betriebssysteme, die Bauanleitung und das deutsche Handbuch geprüft. Die Prüfung umfasste auch die integrierte Hilfe. Im Mittelpunkt stand die Frage, ob jemand ohne Kenntnis der internen Dateistruktur eine Aufgabe selbstständig erledigen kann.

## Was hat das Verständnis erschwert?

**Die Überschrift ließ die Aufgabe offen.** „Auf einem weiteren Rechner“ konnte die Installation der App, den Abruf des Quellcodes oder den Umzug eines Storyboards meinen. Der Abschnitt steht jetzt im Handbuch auf Seite 34. Die Überschrift lautet „So bearbeitest du dein Projekt auf einem anderen Rechner weiter.“ Der Eintrag „Rechner wechseln“ im Register führt zu dieser Seite.

**Ein grammatisch vollständiger Satz konnte trotzdem unverständlich sein.** „Git überträgt die eingecheckten Stände.“ benennt weder die betroffenen Dateien noch die erforderliche Handlung. Außerdem konnte der Satz den Eindruck erwecken, Git gleiche das offene Storyboard automatisch ab. Der neue Text erklärt, was Frameboard auf dem Rechner speichert, was die Projektdatei enthält und wann du erneut exportieren musst. Für den beschriebenen Rechnerwechsel brauchst du kein Git.

**Verkürzte Anweisungen ließen Schritte aus.** Bei „Alternativ eine exportierte Projektdatei übertragen.“ blieb offen, wie die Datei entsteht und wie man sie wieder öffnet. Die Anleitung nennt jetzt die Befehle in ihrer Reihenfolge und erklärt vor dem Öffnen, wie du die Arbeit auf dem Zielrechner sicherst. In den Erklärungen zu den Tastenkürzeln auf Seite 40 steht auch, welche Ansicht geöffnet sein muss.

**Einzelne Sätze setzten die Tabellenüberschrift als Satzanfang voraus.** „Entfernt die Einstellung.“ auf Seite 4 ließ sich auch als Änderung einer Programmeinstellung lesen. Heute beschreibt der Text, was beim Löschen einer Szene mit den gemeinsamen Ebenen passiert und wie du die Szene zurückholst. Auf Seite 38 erklären vollständige Sätze, auf welche Datei sich eine Bildnummer bezieht. Das ist wichtig, weil die Zählung im Original bei 1 und im exportierten Clip bei 0 beginnt.

**Die Reihenfolge der Hinweise war teilweise ungünstig.** Auf Seite 16 steht die Sicherung jetzt vor der Bestätigung von „Neue Szenen“. Die Anleitung erklärt, welche Inhalte dabei verschwinden. Seite 34 behandelt die Originalvideos gesondert, weil die Projektdatei zwar Standbilder und Musik enthält, die Videos aber separat erreichbar sein müssen.

## Welche Aufgaben haben die Texte jetzt?

Die [README](../../README.de.md) beschreibt das Programm, die Systemvoraussetzungen, den Download, den Bau und die Tests. Die [Bauanleitung](../../tools/release/BUILD.md) erklärt die Herstellung der Pakete. Die [Beschreibung des Datenformats](../Datenformat.md) richtet sich an Personen, die Projektdateien mit anderen Programmen bearbeiten.

Im [Handbuch](../Frameboard-Handbuch.pdf) benennen die Kapitel und Themenseiten eine konkrete Frage. Die Antworten nennen das Werkzeug, erklären die Handlung und beschreiben das Ergebnis. Menübefehle, Tasten, Tabellenspalten, Bildlegenden und Registereinträge bleiben als Bezeichnungen erkennbar. Sie ersetzen keine Anweisungen.

## Was wurde überprüft?

- Die deutschen Befehlsnamen wurden mit der Oberfläche abgeglichen. Die Spalte für Beleuchtung heißt zum Beispiel „Licht & Farbe“. Der Dialog zum Laden eines Projekts verlangt die Bestätigung „Öffnen“.
- Im Browser wurde ein Beispielprojekt mit vier Szenen exportiert und in einem zweiten Arbeitsordner geöffnet. Alle vier Bilder stimmten mit den Originalen überein. Die exportierte Datei blieb unverändert.
- Der Abgleich zwischen PDF und App umfasste 462 Überschriften, Erklärungen, Bildunterschriften und Verweise auf den 40 Themenseiten. Die Texte stimmten überein. Alle 470 internen PDF-Verweise hatten ein gültiges Seitenziel. Der Eintrag zum Rechnerwechsel führte zu Seite 34.
- Die Prüfung der integrierten Hilfe umfasste alle Themenseiten, die Suche, die Navigation, den Aufruf mit F1 und die Rückkehr zum Entwurf. Die Suchanfrage „Rechner wechseln“ öffnete die richtige Seite.

## Wo liegen die Grenzen der Prüfung?

Die Prüfung war redaktionell und technisch. Es gab keinen Lesetest mit Personen, die Frameboard zum ersten Mal benutzen. Der Test zum Rechnerwechsel verwendete zwei getrennte Arbeitsordner auf demselben Gerät. Er prüfte den Austausch von Szenen und Bildern. Ob ein bestimmtes Netzlaufwerk auf einem zweiten Gerät erreichbar ist, hängt von dessen Einrichtung ab.

Die Seiten 36 bis 38 enthalten Fachbegriffe und unveränderte Feldnamen aus der Schnittliste. Wer nur das Storyboard weitergeben möchte, findet die Anleitung dafür bereits auf den Seiten 34 und 35. Für einen späteren Lesetest bietet sich die Aufgabe an, ein Projekt mit Musik und einem externen Video ohne weitere Hinweise auf einem zweiten Gerät zu öffnen und dort die bewegte Vorschau zu starten.
