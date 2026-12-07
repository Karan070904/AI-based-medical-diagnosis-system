# Starts the server and opens the app in the default browser. Close the window to stop it.
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

$port = if ($env:PORT) { $env:PORT } else { 3001 }
$url = "http://localhost:$port"

if (-not (Test-Path 'frontend\dist\index.html')) {
    Write-Host 'The app is not built yet. Run setup.bat first.' -ForegroundColor Red
    exit 1
}

try {
    Invoke-RestMethod "$url/api/health" -TimeoutSec 2 | Out-Null
    Write-Host "Already running at $url"
    Start-Process $url
    exit 0
} catch { }

# Open the browser once the server answers.
$opener = Start-Job -ArgumentList $url -ScriptBlock {
    param($url)
    foreach ($attempt in 1..60) {
        try { Invoke-RestMethod "$url/api/health" -TimeoutSec 2 | Out-Null; Start-Process $url; break }
        catch { Start-Sleep -Milliseconds 500 }
    }
}

Write-Host "Starting at $url. Close this window to stop the app."
try { npm.cmd start } finally { Remove-Job $opener -Force }
