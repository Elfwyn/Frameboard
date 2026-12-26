# Video selection and playback

[Up to Media and timing](../README.md)

Compares decoded frames and playback with FFmpeg reference data.

[fixture.mjs](fixture.mjs) prepares a variable-frame-rate film. [run.mjs](run.mjs) opens it and delegates to [playback](checkPlayback.mjs), [chapter navigation](checkChapters.mjs) and [transport stream timing](checkTransport.mjs). These checks cover seeking, folder selection and a stream with a delayed video start.

## Run from the repository root

- `npm run test:video` runs [run.mjs](run.mjs)
