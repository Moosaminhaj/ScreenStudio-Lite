using System;
using System.Diagnostics;
using System.IO;
using System.Text;

// Only application-generated filenames and fixed encoder options reach FFmpeg.
sealed class Encoder : IDisposable {
    readonly Process process;
    readonly StringBuilder errors = new StringBuilder();
    bool finished;
    public readonly string FilePath;
    public Stream Input { get { return process.StandardInput.BaseStream; } }

    public Encoder(string folder, string input, bool gif, bool recording) {
        FilePath = Path.Combine(folder, Guid.NewGuid().ToString("N") + (gif ? ".gif" : ".mp4"));
        string output = gif
            ? "-vf \"split[a][b];[a]palettegen=stats_mode=single[p];[b][p]paletteuse=new=1:dither=bayer\" -loop 0"
            : "-c:v libx264 -pix_fmt yuv420p -movflags +faststart " +
              (recording ? "-r 30 -fps_mode cfr -preset ultrafast -crf 16 -g 30" : "-preset veryfast -crf 17");
        var info = new ProcessStartInfo {
            FileName = Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"ffmpeg.exe"),
            Arguments = "-hide_banner -loglevel error -nostats -n " + input + " -i pipe:0 -an " + output + " \"" + FilePath + "\"",
            UseShellExecute = false, CreateNoWindow = true, RedirectStandardInput = true, RedirectStandardError = true
        };
        process = new Process { StartInfo = info };
        process.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e) {
            if (errors.Length < 1000 && e.Data != null) errors.AppendLine(e.Data);
        };
        process.Start();
        process.BeginErrorReadLine();
    }

    public void Finish() {
        process.StandardInput.Close();
        if (!process.WaitForExit(60000)) throw new Exception("Encoder timed out.");
        process.WaitForExit();
        if (process.ExitCode != 0 || !File.Exists(FilePath) || new FileInfo(FilePath).Length == 0)
            throw new Exception("Encoding failed. " + errors.ToString());
        finished = true;
    }

    public void Dispose() {
        if (!process.HasExited) { process.Kill(); process.WaitForExit(); }
        process.Dispose();
        if (!finished && File.Exists(FilePath)) File.Delete(FilePath);
    }
}
