$ErrorActionPreference = 'Stop'
$env:PSModulePath = "$PSHOME\Modules;$env:PSModulePath"
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
$folder = '.build/smoke'
New-Item -ItemType Directory -Force $folder | Out-Null
foreach ($file in 'ok.txt','error.txt','editor.png','test.gif','test.mp4','sample.mp4') {
    $path = Join-Path $folder $file
    if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path }
}
$app = Start-Process -FilePath (Resolve-Path release/ScreenStudioLite.exe) -ArgumentList '--smoke' -WindowStyle Hidden -PassThru
if (!$app.WaitForExit(90000)) { $app.Kill(); throw 'Smoke test timed out' }
if (Test-Path "$folder/error.txt") { throw (Get-Content "$folder/error.txt" -Raw) }
if (!(Test-Path "$folder/ok.txt")) { throw 'Smoke test failed to finish' }
foreach ($name in 'test.mp4','test.gif','editor.png','sample.mp4') {
    $progress = & release/ffmpeg.exe -v error -xerror -i "$folder/$name" -progress pipe:1 -f null -
    if ($LASTEXITCODE) { throw "Cannot decode $name" }
    $frames = @{ 'test.mp4'=30; 'test.gif'=15; 'sample.mp4'=135; 'editor.png'=1 }
    if ($progress -notcontains "frame=$($frames[$name])") { throw "Unexpected frame count in $name" }
}
Write-Host "Passed native smoke test. Artifacts in $folder."
