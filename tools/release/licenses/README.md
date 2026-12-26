# License inventories

[Up to Release workflow](../README.md)

Matches dependency notices, platform files and source archives with reviewed inventories.

[inputs.py](inputs.py) validates the [supplement map](supplements.json) and original files. [runtime.py](runtime.py) collects the compiler, platform, font and media tool inputs. [notices.py](notices.py) assembles the notice text and compares it with [Linux.tsv](Linux.tsv) or [Windows.tsv](Windows.tsv).

Use `python3 -m tools.release.licenses.notices "$B" --candidate tmp/notice-review` to generate separate files for review. The [packaged notice](README.txt) accompanies the distributed material. [supplement_014.py](supplement_014.py) handles the historical 0.1.4 correction.

## Modules

| Module | Responsibility |
| --- | --- |
| [originals](originals/README.md) | Stores the exact third-party notice files listed in the reviewed supplement map. |
