using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

sealed class Recorder {
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    public volatile bool Stop;
    public readonly List<object> Points = new List<object>();
    public readonly Rectangle Area;
    readonly bool synthetic;
    readonly Stopwatch timer = new Stopwatch();

    public Recorder(Rectangle bounds, bool test) {
        Area = new Rectangle(bounds.X, bounds.Y, bounds.Width & ~1, bounds.Height & ~1);
        synthetic = test;
    }

    void TrackMouse() {
        bool held = false;
        while (!Stop) {
            var p = Cursor.Position;
            bool down = (GetAsyncKeyState(1) & 0x8000) != 0;
            Points.Add(new {
                t = Math.Round(timer.Elapsed.TotalSeconds, 4),
                x = Math.Round((p.X - Area.X) / (double)Area.Width, 6),
                y = Math.Round((p.Y - Area.Y) / (double)Area.Height, 6),
                click = down && !held && Area.Contains(p)
            });
            held = down;
            Thread.Sleep(12);
        }
    }

    public string Capture(string dir) {
        int w = Area.Width, h = Area.Height;
        string args = "-f rawvideo -pixel_format bgra -video_size " + w + "x" + h +
            " -framerate 30 -use_wallclock_as_timestamps 1";
        using (var enc = new Encoder(dir, args, false, true))
        using (var image = new Bitmap(w,h,PixelFormat.Format32bppArgb))
        using (var graphics = Graphics.FromImage(image)) {
            byte[] data = new byte[w*h*4];
            var local = new Rectangle(0,0,w,h);
            var tracker = new Thread(TrackMouse) { IsBackground = true };
            timer.Start();
            if (!synthetic) tracker.Start();
            try {
                while (!Stop) {
                    long start = timer.ElapsedMilliseconds;
                    if (synthetic) {
                        graphics.Clear(Color.SlateBlue);
                        graphics.FillRectangle(Brushes.Coral,(int)start/4,100,60,60);
                        Points.Add(new { t = start/1000d, x = 0.4, y = 0.5, click = Points.Count == 5 });
                        if (start >= 1400) Stop = true;
                    } else {
                        graphics.CopyFromScreen(Area.Location,Point.Empty,Area.Size,CopyPixelOperation.SourceCopy);
                    }
                    var bits = image.LockBits(local, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                    try { Marshal.Copy(bits.Scan0,data,0,data.Length); }
                    finally { image.UnlockBits(bits); }
                    enc.Input.Write(data,0,data.Length);
                    int rest = (int)(start + 33 - timer.ElapsedMilliseconds);
                    if (rest > 0) Thread.Sleep(rest);
                }
                enc.Finish();
                return enc.FilePath;
            } finally {
                Stop = true;
                if (!synthetic) tracker.Join();
            }
        }
    }
}
