# How easy was it to follow the Frameboard 0.1.1 documentation?

**English** · [Deutsch](Sprachpruefung-0.1.1.md) · [Documentation](../README.md)

This is a translation of the review of the German documentation on 23 December 2026. Page numbers and test results refer to version 0.1.1. The review covered the project README, the instructions for both operating systems, the build guide, the German handbook and the built-in help. Could readers complete a task without knowing the internal file structure?

## What made the instructions hard to follow?

**A heading left the task unclear.** “On another computer” could mean installing the app, fetching the source or moving a storyboard. Page 34 now explains “How to continue working on your project on another computer”. The index entry “Rechner wechseln” (changing computers) leads there.

**A complete sentence could still be unclear.** “Git transfers the committed versions” failed to identify the files or tell the reader what to do. It could also suggest that Git automatically synchronises the open storyboard. The revision explains what Frameboard stores locally, what the project file includes and when to export again. Moving the project as described requires no Git knowledge.

**Short instructions skipped steps.** “Alternatively, transfer an exported project file” left readers guessing how to create and reopen the file. The instructions now give commands in sequence and explain how to back up work on the destination computer before opening the file. The keyboard shortcuts on page 40 also specify which view to open.

**Some fragments relied on a table heading to supply the subject.** On page 4, “Entfernt die Einstellung” could mean removing a program setting. The German word “Einstellung” also means a shot. The revision explains what happens to shared layers when you delete a scene and how to restore it. On page 38, complete sentences identify which file a frame number refers to. Counting starts at 1 in the original and 0 in the exported clip.

**Some warnings came too late.** Page 16 now puts the backup step before confirmation of “Neue Szenen” (new scenes) and explains what will disappear. Page 34 deals separately with source videos. Project files include stills and music, while the original videos must remain accessible separately.

## What does each document cover?

The [README](../../README.md) covers the program, requirements, downloads, builds and tests. The [build guide](../../tools/release/BUILD.en.md) explains how to make the packages. The [file format](../File-format.md) is for people who edit projects with other programs.

Each chapter and topic in the [German handbook](../Frameboard-Handbuch.pdf) addresses a specific question. Answers identify the tool, explain the action and describe the result. Commands, keys, columns, captions and index entries remain recognisable as labels. Instructions explain how to use them.

## What did the review check?

- German command names matched the interface. For example, the lighting column reads “Licht & Farbe”, and “Öffnen” confirms that you want to open a project.
- A four-scene example was exported in the browser and opened in a second working directory. All four pictures matched the originals. The exported file remained unchanged.
- The PDF and app matched across 462 headings, explanations, captions and references on 40 topic pages. All 470 internal PDF links had valid destinations. The entry for moving to another computer led to page 34.
- Tests of the built-in help covered all topic pages, search, navigation, F1 and returning to the draft. Searching for “Rechner wechseln” opened the correct page.

## What were the limits?

This was an editorial and technical review. First-time users did not take part in a reading test. The transfer test used two separate directories on one device and covered scenes and images. Whether a second device can access a particular network drive depends on its configuration.

Pages 36–38 contain technical terms and the original field names from the cut list. Pages 34–35 cover sharing the storyboard alone. A useful future test would ask readers to open a project with music and an external video on a second device and start the animated preview without further guidance.
