using System;
using System.IO;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class Studio : Form {
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr context);
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr hwnd,int id,uint modifiers,uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr hwnd,int id);
    static readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(20,20,23) };
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
    readonly bool smoke;
    readonly string home, media;
    readonly NotifyIcon tray = new NotifyIcon();
    Recorder recording;
    Encoder output;
    string target;
    bool busy;
    const string Origin = "https://studio.localhost/index.html";

    [STAThread] static void Main(string[] args) {
        SetProcessDpiAwarenessContext(new IntPtr(-4));
        Application.EnableVisualStyles();
        Application.Run(new Studio(args.Length == 1 && args[0]=="--smoke"));
    }

    Studio(bool test) {
        smoke = test;
        home = smoke ? Path.GetFullPath(Path.Combine(root,@"..\.build\smoke")) :
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ScreenStudioLite");
        media = Path.Combine(home,"Recordings");
        Directory.CreateDirectory(media);
        Text = "ScreenStudio Lite";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(960,670);
        ClientSize = new Size(1380,868);
        if (!smoke) WindowState = FormWindowState.Maximized;
        else {
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            Location = new Point(-5000, -5000);
        }
        Controls.Add(web);
        tray.Icon = Icon;
        tray.Text = "Recording • Click to stop";
        tray.Click += delegate { StopRecording(); };
        Resize += delegate { if (WindowState != FormWindowState.Minimized) StopRecording(); };
        FormClosing += delegate(object sender, FormClosingEventArgs e) {
            if (recording != null) { StopRecording(); e.Cancel = true; return; }
            if (busy) { e.Cancel = true; return; }
            CancelExport();
            tray.Dispose();
        };
        Shown += Initialize;
    }

    async void Initialize(object sender, EventArgs e) {
        try {
            var env = await CoreWebView2Environment.CreateAsync(null,Path.Combine(home,"Browser"));
            await web.EnsureCoreWebView2Async(env);
            var core = web.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.AreDevToolsEnabled = smoke;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.SetVirtualHostNameToFolderMapping("studio.localhost",Path.Combine(root,"ui"),CoreWebView2HostResourceAccessKind.Deny);
            core.SetVirtualHostNameToFolderMapping("media.localhost",media,CoreWebView2HostResourceAccessKind.Allow);
            core.NavigationStarting += (s,a) => { a.Cancel = a.Uri != Origin && a.Uri != Origin+"?smoke"; };
            core.NewWindowRequested += (s,a) => { a.Handled = true; };
            core.WebMessageReceived += OnMessage;
            core.NavigationCompleted += (s,a) => {
                if (!a.IsSuccess) Fatal("Cannot open the local editor. Keep the ui folder next to ScreenStudioLite.exe.");
            };
            core.Navigate(Origin+(smoke?"?smoke":""));
        } catch (Exception ex) { Fatal(ex.Message); }
    }

    void Fatal(string message) {
        if (smoke) File.WriteAllText(Path.Combine(home,"error.txt"),message);
        else MessageBox.Show(message,Text);
        Close();
    }

    protected override void WndProc(ref Message m) {
        if (m.Msg == 0x0312 && m.WParam.ToInt32() == 1) StopRecording();
        base.WndProc(ref m);
    }

    void StopRecording() { if (recording != null) recording.Stop = true; }

    async Task<object> Record(int index) {
        var area = smoke ? new Rectangle(0,0,640,360) : Screen.AllScreens[index].Bounds;
        if (!smoke && !RegisterHotKey(Handle,1,0x4006,0x53))
            throw new Exception("Ctrl + Shift + S is in use. Free this shortcut and try again.");
        var previousState = WindowState;
        recording = new Recorder(area,smoke);
        try {
            if (!smoke) {
                tray.Visible = true;
                WindowState = FormWindowState.Minimized;
                await Task.Delay(450);
            }
            var path = await Task.Run(() => recording.Capture(media));
            string id = Path.GetFileNameWithoutExtension(path);
            var clip = new { id, title = "Recording " + DateTime.Now.ToString("yyyy-MM-dd HH.mm.ss"),
                src = "https://media.localhost/"+id+".mp4", points = recording.Points };
            File.WriteAllText(Path.Combine(media,id+".json"),json.Serialize(clip));
            return clip;
        } finally {
            recording = null;
            if (!smoke) {
                UnregisterHotKey(Handle,1);
                tray.Visible = false;
                WindowState = previousState;
                Activate();
            }
        }
    }

    void CancelExport() {
        if (output == null) return;
        var current = output;
        output = null;
        current.Dispose();
    }

    object BeginExport(string format) {
        bool gif = format=="gif";
        var ext = gif ? "gif" : "mp4";
        if (smoke) target = Path.Combine(home, format=="sample" ? "sample.mp4" : "test."+ext);
        else {
            using (var dlg = new SaveFileDialog { Filter = ext.ToUpper()+"|*."+ext,
                DefaultExt = ext, FileName = "ScreenStudio-"+DateTime.Now.ToString("yyyyMMdd-HHmmss")+"."+ext }) {
                if (dlg.ShowDialog(this) != DialogResult.OK) return false;
                target = dlg.FileName;
                if (!String.Equals(Path.GetExtension(target),"."+ext,StringComparison.OrdinalIgnoreCase)
                    || target.StartsWith(media+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))
                    throw new Exception("Choose a ."+ext+" file outside the recording library.");
            }
        }
        output = new Encoder(Path.GetDirectoryName(target),"-f image2pipe -framerate "+(gif?"15":"30")+" -vcodec mjpeg",gif,false);
        return true;
    }

    async Task<object> Run(string op, string arg) {
        switch(op) {
            case "displays":
                return Array.ConvertAll(Screen.AllScreens,s => s.Bounds.Width+" × "+s.Bounds.Height+(s.Primary?" · Primary":""));
            case "record": return await Record(int.Parse(arg));
            case "list":
                var files = new DirectoryInfo(media).GetFiles("*.json");
                Array.Sort(files,(a,b)=>b.LastWriteTime.CompareTo(a.LastWriteTime));
                return Array.ConvertAll(files,f=>new { id=Path.GetFileNameWithoutExtension(f.Name), title="Recording "+f.LastWriteTime.ToString("yyyy-MM-dd HH.mm.ss") });
            case "open":
                return json.DeserializeObject(File.ReadAllText(Path.Combine(media,Guid.ParseExact(arg,"N").ToString("N")+".json")));
            case "begin": return BeginExport(arg);
            case "frame":
                var bytes = Convert.FromBase64String(arg);
                await output.Input.WriteAsync(bytes,0,bytes.Length);
                return true;
            case "cancel": CancelExport(); return true;
            case "finish":
                await Task.Run(() => output.Finish());
                string temp = output.FilePath;
                output.Dispose();
                output = null;
                if (File.Exists(target)) File.Replace(temp,target,null);
                else File.Move(temp,target);
                return target;
            case "snapshot":
                if (!smoke) break;
                using (var stream = File.Create(Path.Combine(home,"editor.png")))
                    await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
                return true;
            case "done":
                if (!smoke) break;
                File.WriteAllText(Path.Combine(home,arg=="ok"?"ok.txt":"error.txt"),arg);
                BeginInvoke(new Action(Close));
                return true;
        }
        throw new Exception("Unknown command.");
    }

    async void OnMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e) {
        if (e.Source != Origin && e.Source != Origin+"?smoke") return;
        var request = json.Deserialize<Request>(e.WebMessageAsJson);
        int id = request.id;
        if (busy) {
            web.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { id, error="An operation is already running." }));
            return;
        }
        busy = true;
        try {
            object result = await Run(request.op,request.arg);
            web.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { id, result }));
        } catch(Exception ex) {
            CancelExport();
            web.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { id, error=ex.Message }));
        } finally { busy = false; }
    }

    public sealed class Request {
        public string op { get; set; }
        public string arg { get; set; }
        public int id { get; set; }
    }
}

