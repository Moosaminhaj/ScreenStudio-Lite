$ErrorActionPreference = "Stop"
$env:PSModulePath = "$PSHOME\Modules;$env:PSModulePath"
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
New-Item -ItemType Directory -Force .build, release, release/licenses | Out-Null
$version = '1.0.4402.50'
$zip = '.build/webview.zip'
if (!(Test-Path $zip)) {
    curl.exe -fLsS "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -o $zip
    if ($LASTEXITCODE) { throw "WebView2 download failed" }
}
if ((Get-FileHash $zip).Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B') {
    throw 'WebView2 package checksum mismatch'
}
Expand-Archive $zip .build/webview -Force
Copy-Item .build/webview/lib/net462/Microsoft.Web.WebView2.Core.dll, .build/webview/lib/net462/Microsoft.Web.WebView2.WinForms.dll, .build/webview/runtimes/win-x64/native/WebView2Loader.dll release
Copy-Item .build/webview/LICENSE.txt release/licenses/WebView2.txt
Copy-Item .build/webview/NOTICE.txt release/licenses/WebView2-notice.txt
$encoder = 'node_modules/@seankit/ffmpeg-win32-x64'
if ((Get-FileHash "$encoder/bin/ffmpeg.exe").Hash -ne '3256173F3F8BFFD7DF12227C68ADF68025EDB1832273A9530688A7BB1ED8EDEC') {
    throw 'FFmpeg checksum mismatch'
}
Copy-Item "$encoder/bin/ffmpeg.exe" release
Copy-Item "$encoder/LICENSE" release/licenses/FFmpeg.txt
Copy-Item "$encoder/BUILDINFO.json" release/licenses/FFmpeg-build.json
foreach ($module in 'react','react-dom','scheduler','lucide-react','@fontsource-variable/inter') {
    Copy-Item "node_modules/$module/LICENSE" "release/licenses/$(Split-Path $module -Leaf).txt"
}
if (Test-Path LICENSE) { Copy-Item LICENSE release/licenses/ScreenStudioLite.txt }
$compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& "$PSScriptRoot/icon.ps1"
& $compiler /nologo /win32icon:.build/studio.ico /target:winexe /platform:x64 /optimize+ /out:release/ScreenStudioLite.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll /r:release/Microsoft.Web.WebView2.Core.dll /r:release/Microsoft.Web.WebView2.WinForms.dll native\App.cs native\Encoder.cs native\Recorder.cs
if ($LASTEXITCODE) { throw 'C# build failed' }
Write-Host 'Built release/ScreenStudioLite.exe'


