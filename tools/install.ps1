# Copyright (c) 2026 justttapo (apolololo). All rights reserved. See LICENSE.
$ErrorActionPreference = "Stop"
$file = "auto-repeat.js"
$source = "https://raw.githubusercontent.com/apolololo/spotify-auto-repeat/main/$file"
if (-not (Get-Command spicetify -ErrorAction SilentlyContinue)) {
    Write-Host "Spicetify was not found. Install it first: https://spicetify.app" -ForegroundColor Yellow
    return
}
$folder = Join-Path (& spicetify path userdata) "Extensions"
New-Item -ItemType Directory -Force -Path $folder | Out-Null
Invoke-WebRequest -UseBasicParsing -Uri $source -OutFile (Join-Path $folder $file)
& spicetify config extensions $file
& spicetify apply
if ($LASTEXITCODE -ne 0) { & spicetify backup apply }
Write-Host "Auto Repeat is installed. Restart Spotify if it was open." -ForegroundColor Green
