# Third-party components

The application uses React, React DOM, Scheduler, Lucide React, Inter and Microsoft WebView2. The build copies their bundled license files to the licenses directory. Development dependencies are pinned in package-lock.json.

## FFmpeg

The Windows build runs an unmodified FFmpeg executable as a separate process. The pinned npm package is `@seankit/ffmpeg-win32-x64@9.0.2`. Its BUILDINFO.json contains the binary hash, upstream archive, configuration flags and source URL. The build copies that file to `licenses/FFmpeg-build.json` alongside the GPL license.

- [FFmpeg 9.0.2 source archive](https://ffmpeg.org/releases/ffmpeg-9.0.2.tar.xz)
- [Windows build provider](https://www.gyan.dev/ffmpeg/builds/)
- [Package repository](https://github.com/seansongx/ffmpeg-npm)

The source repository excludes third-party executables. The local portable build is for testing. Before publishing compiled packages, review the included licenses and arrange the corresponding source for the exact FFmpeg build and its linked libraries. The upstream FFmpeg archive alone does not contain every linked dependency.
