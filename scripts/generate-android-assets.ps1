# Generates crisp PureEarth Android launcher icons & splash screen from public/brand/pureearth-icon.jpg
Add-Type -AssemblyName System.Drawing

$projectRoot = Split-Path -Parent $PSScriptRoot
$srcIcon = Join-Path $projectRoot "public\brand\pureearth-icon.jpg"
$resDir = Join-Path $projectRoot "android\app\src\main\res"

if (-not (Test-Path $srcIcon)) {
    throw "Source icon not found: $srcIcon"
}
if (-not (Test-Path $resDir)) {
    throw "Android res directory not found yet. Run 'npx cap add android' first."
}

$img = [System.Drawing.Image]::FromFile($srcIcon)

function Save-ResizedPng {
    param([int]$W, [int]$H, [string]$OutPath, [bool]$Round = $false)
    $dir = Split-Path -Parent $OutPath
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $bmp = New-Object System.Drawing.Bitmap($W, $H)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    if ($Round) {
        $g.Clear([System.Drawing.Color]::Transparent)
        $path = New-Object System.Drawing.Drawing2D.GraphicsPath
        $path.AddEllipse(0, 0, $W, $H)
        $g.SetClip($path)
    }
    $g.DrawImage($img, 0, 0, $W, $H)
    $g.Dispose()
    $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

$densities = @{
    "mipmap-mdpi"    = @{ icon = 48;  fg = 108 }
    "mipmap-hdpi"    = @{ icon = 72;  fg = 162 }
    "mipmap-xhdpi"   = @{ icon = 96;  fg = 216 }
    "mipmap-xxhdpi"  = @{ icon = 144; fg = 324 }
    "mipmap-xxxhdpi" = @{ icon = 192; fg = 432 }
}

foreach ($d in $densities.Keys) {
    $s = $densities[$d].icon
    $fg = $densities[$d].fg
    Save-ResizedPng -W $s -H $s -OutPath (Join-Path $resDir "$d\ic_launcher.png")
    Save-ResizedPng -W $s -H $s -OutPath (Join-Path $resDir "$d\ic_launcher_round.png") -Round $true
    Save-ResizedPng -W $fg -H $fg -OutPath (Join-Path $resDir "$d\ic_launcher_foreground.png")
}

# Set PureEarth green (#3D8400) adaptive icon background
$bgXml = @"
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#3D8400</color>
</resources>
"@
$valuesDir = Join-Path $resDir "values"
if (-not (Test-Path $valuesDir)) { New-Item -ItemType Directory -Path $valuesDir -Force | Out-Null }
Set-Content -Path (Join-Path $valuesDir "ic_launcher_background.xml") -Value $bgXml -Encoding UTF8

# Splash background image (512x512 logo centered on #3D8400 canvas for drawable)
$drawableDir = Join-Path $resDir "drawable"
if (-not (Test-Path $drawableDir)) { New-Item -ItemType Directory -Path $drawableDir -Force | Out-Null }
Save-ResizedPng -W 512 -H 512 -OutPath (Join-Path $drawableDir "pureearth_splash_logo.png")

$img.Dispose()
Write-Output "Generated all PureEarth Android icons (mdpi..xxxhdpi) cleanly."
