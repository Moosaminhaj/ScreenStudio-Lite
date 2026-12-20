# Draw the same camera mark as the editor, using only Windows drawing primitives.
Add-Type -AssemblyName System.Drawing
$bitmap = New-Object System.Drawing.Bitmap 64, 64
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = 'AntiAlias'
$brush = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(255,105,82))
$outline = [Drawing.Pen]::new([Drawing.Color]::White, 4)
$outline.LineJoin = 'Round'
function New-RoundedCameraPath([int]$x,[int]$y,[int]$w,[int]$h,[int]$r) {
    $shape = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = 2 * $r
    $shape.AddArc($x,$y,$d,$d,180,90)
    $shape.AddArc(($x+$w-$d),$y,$d,$d,270,90)
    $shape.AddArc(($x+$w-$d),($y+$h-$d),$d,$d,0,90)
    $shape.AddArc($x,($y+$h-$d),$d,$d,90,90)
    $shape.CloseFigure()
    return $shape
}
$back = New-RoundedCameraPath 1 1 62 62 16
$body = New-RoundedCameraPath 12 19 28 26 5
$graphics.FillPath($brush,$back)
$graphics.DrawPath($outline,$body)
$graphics.DrawLines($outline,[Drawing.Point[]]@([Drawing.Point]::new(40,28),[Drawing.Point]::new(52,21),[Drawing.Point]::new(52,43),[Drawing.Point]::new(40,36)))
$icon = [Drawing.Icon]::FromHandle($bitmap.GetHicon())
$file = [IO.File]::Create((Join-Path (Get-Location) '.build/studio.ico'))
try { $icon.Save($file) } finally { $file.Dispose() }
$icon.Dispose()
$graphics.Dispose()
$bitmap.Dispose()
$brush.Dispose()
$outline.Dispose()
$back.Dispose()
$body.Dispose()
