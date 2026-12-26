# Handbook navigation

[Up to Help and languages](../README.md)

Checks the offline reader and the editor state around it.

[run.mjs](run.mjs) creates the test project and opens the reader. [checkTopicLinks.mjs](checkTopicLinks.mjs) exercises topic links, search, F1 and Escape, then verifies that playback and the current draft survive navigation. Rebuild the [handbook content](../../../tools/release/manual/README.md) after editing source chapters.

## Run from the repository root

- `npm run test:handbook` runs [run.mjs](run.mjs)
