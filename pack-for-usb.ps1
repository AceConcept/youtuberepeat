# Pack a clean copy of this project for USB transfer (excludes node_modules, builds, secrets).
param(
  [Parameter(Mandatory = $true)]
  [string]$Destination
)

$ErrorActionPreference = "Stop"
$Source = $PSScriptRoot

$ExcludeDirs = @(
  "node_modules",
  ".next",
  "out",
  ".vercel",
  ".git",
  ".cursor"
)

$ExcludeFiles = @(
  ".env.local",
  ".env",
  ".DS_Store",
  "Thumbs.db"
)

if (Test-Path $Destination) {
  Write-Host "Destination exists. Files will be merged/overwritten: $Destination"
} else {
  New-Item -ItemType Directory -Path $Destination -Force | Out-Null
}

Write-Host "Copying from:`n  $Source"
Write-Host "To:`n  $Destination"
Write-Host ""

Get-ChildItem -Path $Source -Force | ForEach-Object {
  $name = $_.Name
  if ($ExcludeDirs -contains $name) {
    Write-Host "Skip dir:  $name"
    return
  }
  if ($ExcludeFiles -contains $name) {
    Write-Host "Skip file: $name"
    return
  }

  $target = Join-Path $Destination $name
  if ($_.PSIsContainer) {
    Write-Host "Copy dir:  $name"
    Copy-Item -Path $_.FullName -Destination $target -Recurse -Force
  } else {
    Write-Host "Copy file: $name"
    Copy-Item -Path $_.FullName -Destination $target -Force
  }
}

Write-Host ""
Write-Host "Done. On the other computer:"
Write-Host "  1. Install Node.js 22 from https://nodejs.org"
Write-Host "  2. Open the copied folder"
Write-Host "  3. Run setup.bat, then start.bat"
Write-Host ""
Write-Host "See USB-SETUP.md for details."
