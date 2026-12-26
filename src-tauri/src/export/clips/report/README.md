# Export folders and edit list

[Up to Clip export](../README.md) · [Rust source](mod.rs)

Organizes output by scene and records clip outcomes in `Schnittliste.csv`.

`directory` creates a fresh destination and `label` prepares folder names. `write_shots` reuses source indexes during a job, asks the [encoder](../encode/README.md) to render each available range and updates the report and progress counters.

`cell` escapes free text for spreadsheet readers. When changing the CSV columns, check the header and the rows for successful, missing and failed clips together.
