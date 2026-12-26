# Unit tests

[Up to Frameboard tests](../README.md)

Checks data transformations, test fixtures and archive contents without running the app.

Run `npm run test:unit`. The Python suite checks [manuscript translation](test_manuscript.py) and [package contents](test_packaging.py) using temporary files and memory. [API checks](test_api.py) instrument copies of the Rust and TypeScript entry points.

[Node tests](examples.test.mjs) check chapter boundaries, artwork references, layer timing and input preservation. Add new checks here when the expected result can be expressed without a running browser or full release directory.
