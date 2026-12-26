# Help and languages

[Up to Frameboard tests](../README.md)

Exercises translated controls, guided tutorials and in-app navigation.

[languages.mjs](languages.mjs) checks language selection and fallback. [tutorials.mjs](tutorials.mjs) follows the three exercises with the files in `tmp/pdfs/Beispiele`. Use `EXAMPLES` to point it at another copy of that folder.

## Run from the repository root

- `npm run test:languages` runs [languages.mjs](languages.mjs)
- `npm run test:tutorials` runs [tutorials.mjs](tutorials.mjs)

## Modules

| Module | Responsibility |
| --- | --- |
| [handbook](handbook/README.md) | Checks the offline reader and the editor state around it. |
