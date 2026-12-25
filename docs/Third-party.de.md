# Drittanbieter und Quellcode für Frameboard 0.1.5

[English](Third-party.en.md) · **Deutsch** · [Dokumentation](README.md)

In beiden Paketen von 0.1.5 liegt die vollständige Beilage direkt unter `Frameboard/Lizenzen/`. Gib diesen Ordner mit dem Programm weiter. Darin findest du `Drittanbieter.txt`, die zugehörigen MPL-Quellarchive und ihre Prüfsummen in `MPL/` sowie die FFmpeg- und zlib-Quellen in `FFmpeg/`. Für 0.1.5 brauchst du keinen zusätzlichen Download.

## Ältere Ausgabe 0.1.4

**[Lizenzbeilage für Windows und Linux (ZIP)](https://github.com/Elfwyn/Frameboard/releases/download/v0.1.4/Frameboard-0.1.4-Licenses.zip)** · [SHA-256](https://github.com/Elfwyn/Frameboard/releases/download/v0.1.4/Frameboard-0.1.4-Licenses.zip.sha256) · [Programme 0.1.4](https://github.com/Elfwyn/Frameboard/releases/tag/v0.1.4)

Bewahre die Beilage zusammen mit dem vollständigen Programm-ZIP auf. Gib bei einer Weitergabe beide Dateien mit. Entpacke die Beilage in einem eigenen Ordner. Du musst das Programm weder installieren noch austauschen. Die Datei `README.txt` nennt die Prüfsummen der beiden passenden Originalpakete. Wähle **Windows** oder **Linux** und öffne dort `Drittanbieter.txt`. Die erste Tabelle führt von jeder Komponente zu den nummerierten Originaltexten. Sie ersetzt die lückenhafte Liste der ursprünglichen Pakete.

## Wo liegen die Quellen?

- **MPL 2.0** · Der Ordner `MPL/` der Beilage enthält die vollständigen, unveränderten Quellarchive, den [Lizenztext](../tools/release/licenses/originals/MPL-2.0.txt) und `SOURCES.tsv` mit Namen, Versionen, direkten Bezugsadressen und SHA-256-Prüfsummen. Eine Datei mit der Endung `.crate` ist ein gzip-komprimiertes tar-Archiv. Öffne sie mit einem Archivprogramm oder mit `tar -xzf DATEINAME.crate`. Die Quellen stehen unter der Mozilla Public License 2.0. Dafür ist kein weiterer Download erforderlich.
- **FFmpeg 8.1.4 und zlib 1.3.1** · Im ursprünglichen Programm-ZIP enthält `Frameboard/Lizenzen/FFmpeg/` beide Quellarchive, die Lizenztexte und `build-media.sh`. Frameboard startet FFmpeg und FFprobe als separate Programme. Die mitgelieferten Werkzeuge nutzen FFmpeg unter LGPL 2.1 oder neuer. Ihr Build deaktiviert Netzwerkzugriffe und verwendet weder die GPL- noch die Nonfree-Option. Ein anderes FFmpeg mit libx264 dient bei der Herstellung des Übungsfilms als Werkzeug.
- **Weitere Hinweise** · Die Beilage enthält die Hinweise der Rust-Standardbibliothek, zu Schriften und Symbolen sowie unter Windows zu WebView2, LLVM und der MinGW-Laufzeit. Quelltexte und Beispielgrafiken haben unterschiedliche Herkunft. Die Beschreibungen zu den [Filmskizzen](Bildprompts.md) und zum [Ebenenbeispiel](../tools/release/art/README.md) dokumentieren die Bilder.

## Welche Komponenten betrifft die MPL?

Beide Plattformlisten enthalten 18 Rust-Pakete unter MPL 2.0. Neben den 13 Paketen der Symphonia-Familie in Version 0.5.5 sind dies `selectors` 0.38.0, `cssparser` 0.37.0, `cssparser-macros` 0.7.1, `dtoa-short` 0.3.5 und `option-ext` 0.2.0. Die Liste umfasst auch Abhängigkeiten des Bauprozesses. Für DOMPurify 3.5.1 wird die angebotene Apache-2.0-Option genutzt. Beide Originaltexte sind enthalten.

Die [Mozilla-FAQ, Fragen 8 und 11](https://www.mozilla.org/en-US/MPL/2.0/FAQ/) erläutert die Trennung von MPL-Dateien und eigenständigem Code. Bei Weitergabe von ausführbarem MPL-Code müssen Empfänger erfahren, wie sie den zugehörigen Quellcode erhalten. Änderungen an solchen Dateien gehören in die mitgelieferten Quellen. Die Bedingungen anderer Komponenten bleiben jeweils maßgeblich. Diese Beilage regelt ausschließlich die Drittkomponenten. Sie legt keine Lizenz für Frameboard, das Handbuch oder die Beispiele fest.

## Wie wurden die Hinweise geprüft?

Die Verzeichnisse für [Linux](../tools/release/licenses/Linux.tsv) und [Windows](../tools/release/licenses/Windows.tsv) erfassen die aufgelösten Rust- und npm-Pakete einschließlich Bauwerkzeugen und optionalen Abhängigkeiten. Die [Quellenliste](../tools/release/licenses/supplements.json) ordnet Ergänzungen jeweils der passenden Version zu. Die [Originaltexte](../tools/release/licenses/originals/) enthalten auch allgemeine Lizenzmuster. Eine Vorlage gilt zusammen mit den konkreten Urheberangaben der Komponente.

In jeder ursprünglichen Liste fehlten 23 Verweise. Bei 16 Linux- und 15 Windows-Einträgen waren die vollständigen Texte bereits an anderer Stelle enthalten. Für die übrigen Einträge kamen weitere Urheberangaben, Lizenztexte oder im Fall von Tauri zusätzliche SPDX-Angaben hinzu. Die [Bauanleitung](../tools/release/BUILD.md) erklärt die Prüfungen. Die Beilage gehört ausschließlich zu Version 0.1.4.
