# Installs everything the app needs on a Windows laptop, then starts it.
# Safe to run again: finished steps are quick or skipped.
param([switch]$NoStart)

$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

function Write-Step($text) { Write-Host "`n== $text ==" -ForegroundColor Cyan }

function Invoke-Checked([string]$program, [string[]]$arguments) {
    & $program @arguments
    if ($LASTEXITCODE -ne 0) { throw "'$program $arguments' failed." }
}

function Update-Path {
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' +
        [Environment]::GetEnvironmentVariable('Path', 'User')
}

# The version a program reports, or $null if it is missing (or is the Microsoft Store placeholder).
function Get-ToolVersion([string]$program) {
    if (-not (Get-Command $program -ErrorAction SilentlyContinue)) { return $null }
    try { $text = & $program --version } catch { return $null }
    if ("$text" -match '(\d+\.\d+\.\d+)') { return [version]$Matches[1] }
    return $null
}

function Install-Tool([string]$name, [string]$program, [version]$minimum, [string]$package, [string]$url) {
    $found = Get-ToolVersion $program
    if ($found -and $found -ge $minimum) { Write-Host "$name $found is installed."; return }
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        throw "$name $minimum or newer is needed. Install it from $url and run setup again."
    }
    Write-Host "Installing $name. Windows may ask you to agree or to allow it."
    # An older copy already installed has to be upgraded rather than installed.
    if ($found) { winget upgrade --id $package --exact } else { winget install --id $package --exact }
    Update-Path
    $found = Get-ToolVersion $program
    if (-not $found -or $found -lt $minimum) {
        throw "$name was not set up. Install it from $url, close this window and run setup again."
    }
}

try {
    Write-Step 'Node.js'
    Install-Tool 'Node.js' 'node' '22.18.0' 'OpenJS.NodeJS.LTS' 'https://nodejs.org'

    Write-Step 'App packages'
    Invoke-Checked 'npm.cmd' @('install', '--no-fund', '--no-audit')

    Write-Step 'Chest X-ray model'
    if (Test-Path 'backend\xray\chest.onnx') {
        Write-Host 'Already built.'
    } else {
        # The X-ray page needs this; everything else works without it, so a failure is not fatal.
        try {
            Install-Tool 'Python' 'python' '3.10.0' 'Python.Python.3.11' 'https://www.python.org/downloads/'
            Write-Host 'Downloading the model and its tools (a few hundred MB, once). This takes a few minutes.'
            Invoke-Checked 'npm.cmd' @('run', 'xray:setup')
        } catch {
            Write-Warning "The X-ray model was not built: $_"
            Write-Warning 'The rest of the app will work. Run setup again to retry.'
        }
    }

    Write-Step 'Building the interface'
    Invoke-Checked 'npm.cmd' @('run', 'build')

    Write-Host "`nSetup finished. Next time, double-click start.bat." -ForegroundColor Green
    if (-not $NoStart) { & (Join-Path $PSScriptRoot 'start.ps1') }
} catch {
    Write-Host "`nSetup stopped: $_" -ForegroundColor Red
    exit 1
}
