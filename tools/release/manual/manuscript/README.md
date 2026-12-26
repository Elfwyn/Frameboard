# Handbook manuscript

[Up to Handbook generation](../README.md)

Keeps the ordered German chapters and corresponding English text together.

[content.py](content.py) lists the JSON chapter files in print order. Keep the page keys stable because the reader, cross-links and translation all use them.

Run `python3 -m tools.release.manual.manuscript.english` to print the translation template. [english.py](english.py) checks the rows of [manual_en.txt](manual_en.txt) and preserves link targets and diagram geometry. Run `npm run test:unit` to check both editions without generating PDFs.
