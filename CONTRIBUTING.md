# Contributing

Use a Windows x64 machine and the source setup in [README.md](README.md). For a small patch, describe the problem, how you tested the change and what a reviewer should see. Use the sample project or synthetic data for screenshots. Keep personal recordings and profile data out of the repository.

## Project map

- `native/App.cs` hosts WebView2, routes messages from the local editor, manages the recording library and opens the save dialog.
- `native/Recorder.cs` captures a display, samples the pointer and supports a synthetic test source.
- `native/Encoder.cs` streams raw frames or rendered JPEGs to an FFmpeg child process.
- `src/model.ts` contains time, pointer and camera math. Keep these functions deterministic.
- `src/paint.ts` draws a single frame for both preview and export.
- `src/bridge.ts` coordinates native commands, seeking and export backpressure.
- `src/main.tsx`, `src/Inspector.tsx` and `src/Timeline.tsx` implement the editor.

Run `npm test`, `npm run build` and `npm run smoke` before submitting a change. Run `npx prettier --write src tests` for TypeScript or CSS edits.

## Manual capture checklist

1. On a display containing only test material, record ten seconds and click several visible targets.
2. Stop with Ctrl + Shift + S. Confirm that each zoom follows its target, with one pointer on screen. Repeat using the tray icon.
3. On a second monitor, check a different scaling factor and a monitor positioned left of the primary.
4. Trim both ends, change speed, disable a click effect and reopen the project. Verify saved settings.
5. Export landscape MP4 and portrait GIF. Check timing and framing. Cancel a second export and confirm the existing file is preserved.
6. Check that no capture or FFmpeg process remains after closing.

## Useful contributions

- Add accessible keyboard controls for individual trim handles.
- Improve encoding performance on high-resolution displays.
- Add optional microphone capture with explicit device selection and synchronization tests.
