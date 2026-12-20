<h1 align="center">ScreenStudio Lite</h1>

<p align="center">
  <strong>Record a Windows walkthrough and edit the zooms after you stop.</strong><br>
  Windows x64 · Silent MP4 and GIF · Local editing · v0.1.0
</p>

<p align="center">
  <img src="docs/demo.gif" width="768" alt="The cursor clicks a task card in the Orbit sample. The view zooms in on the card, then eases back out.">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/sample.mp4">MP4 sample</a> ·
  <a href="#the-editor">Editor</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

ScreenStudio Lite saves your screen video and mouse movements separately. Each left click creates an editable zoom. If you click the wrong button during a walkthrough, you can remove that zoom, smooth the pointer and trim the pause without recording again.

Use it for short product tours, bug reports and tutorial clips. The editor works offline without an account.

## Quick start

**Already have a portable build?** Extract the full ZIP and open `ScreenStudioLite.exe`. Keep the `ui` folder, DLLs and `ffmpeg.exe` beside it. The development build is unsigned.

**Building from source?** Use Windows 10 or 11 x64 with .NET Framework 4.8, Microsoft Edge WebView2 Runtime and Node.js 22.x (22.14 or newer). Open PowerShell in the folder containing `package.json` and run

```powershell
npm.cmd ci
npm.cmd run build
.\release\ScreenStudioLite.exe
```

The first build needs internet access to download dependencies. The build script verifies the WebView2 SDK archive and FFmpeg executable before compiling the desktop app.

### Try the sample first

The editor opens with **Orbit workspace**, a 12-second sample. Press **Play** and watch the first zoom. Open **Motion**, turn off **Auto zoom**, then replay the same moment. Choose **Reset edits** to restore the sample.

## The editor

![The ScreenStudio Lite editor with a framed preview, background swatches, trim handles and three zoom regions](docs/editor.png)

| Control | What you can change |
| --- | --- |
| **Frame** | Choose a gradient or custom color. Adjust padding, corners, shadow and the window bar. Switch between 16:9, 4:3, 1:1, 9:16 and the source proportions. |
| **Motion** | Smooth or hide the cursor, adjust its size, toggle click ripples and tune zoom strength. Add an effect at the cursor or remove one by timestamp. |
| **Clip** | Set playback speed from 0.5× to 3×. Mark the start and end at the playhead and check the resulting duration. |
| **Timeline** | Drag the orange handles to trim. Scrub across the thumbnails to preview a frame. Purple blocks show when zooms occur. |

## Record and export

1. **Prepare your display.** Close private windows and silence notifications. The recorder captures everything visible on the selected display.
2. **Start recording.** Select **Record**, choose one display and start the three-second countdown. The editor minimizes before capture.
3. **Stop recording.** Press **Ctrl + Shift + S**, click the tray icon or restore the editor window.
4. **Review the clip.** Trim the beginning and end, then remove any unnecessary click effects under **Motion**.
5. **Export.** Choose a format, select the longest edge in pixels and pick a destination.

| Format | Frame rate | Longest edge in pixels | Suggested use |
| --- | --- | --- | --- |
| MP4 (H.264) | 30 fps | 960, 1280, 1920, 2560 | Product walkthroughs and tutorials |
| Looping GIF | 15 fps | 480, 640, 800, 1080 | Short README previews and issue reports |

Both formats are silent. For a vertical 1080 × 1920 MP4, select **9:16** under **Frame** and choose **1920 px** in **Export**.

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Space | Play or pause when the editor has focus |
| Left or right arrow | Step backward or forward by 1/30 of a second |
| Ctrl + Shift + S | Stop an active recording |
| Escape | Close a settings dialog |

## Local projects and privacy

Click the project name at the top of the editor to reopen a recording. Edits save automatically on this computer. **Reset edits** restores the original timing, framing and click effects.

The app samples cursor positions and left clicks during recording. It draws the pointer during editing and export, so the original MP4 contains no cursor. The app does not upload recordings.

| Location | Contents |
| --- | --- |
| `%LOCALAPPDATA%\ScreenStudioLite\Recordings` | Original MP4 files and matching JSON files with mouse data |
| `%LOCALAPPDATA%\ScreenStudioLite\Browser` | WebView2 profile and saved edit settings |
| Your chosen export folder | Finished MP4 or GIF files |

Keep each MP4 and JSON pair together when backing up recordings. Back up the browser profile to preserve edits. To delete a project, close the app and remove its matching pair from the Recordings folder.

## Current limits

- Version 0.1 records one display at a time. Audio, webcam overlays and multi-clip editing are unsupported.
- Capture and encoding use the CPU. High-resolution displays can reduce the capture rate. Protected video and some hardware overlays may appear blank.
- The editor draws a stylized arrow. Very short clicks can fall between mouse samples.

## Development

The React and TypeScript editor runs inside a C# WebView2 host. [The canvas renderer](src/paint.ts) draws both preview and export frames. [The native encoder](native/Encoder.cs) streams frames to FFmpeg.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Preview the editor and sample in a browser. Recording and export require the desktop app. |
| `npm test` | Check pointer interpolation, camera bounds, dimensions and time formatting. |
| `npm run build` | Compile the Windows app into `release/`. |
| `npm run smoke` | Run the built app with synthetic frames, reopen a recording and verify exported frame counts. |

The smoke test uses a separate profile in `.build/smoke/`. It leaves your desktop and mouse untouched. See the [contribution guide](CONTRIBUTING.md) for the project map, manual recording checks and ideas for a first contribution.

## License

ScreenStudio Lite is an independent project with no affiliation to Screen Studio. The application source uses the [MIT license](LICENSE). Dependencies retain their own licenses. The Windows build includes a separate GPL-3.0-or-later FFmpeg executable. Review [third-party components](THIRD_PARTY.md) before distributing binaries.
