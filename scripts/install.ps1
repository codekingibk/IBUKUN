# IBUKUN Windows 10/11 Installer — NO admin required
# Fixes all known issues from previous builds
param(
    [string]$InstallDir = "$env:LOCALAPPDATA\Ibukun",
    [switch]$Full
)

Write-Host "Installing IBUKUN..." -ForegroundColor Green

# Check Python version
$pythonCmd = $null
foreach ($cmd in @("python", "python3", "python3.11", "python3.12")) {
    try {
        $ver = & $cmd --version 2>&1
        if ($ver -match "3\.(1[1-9]|[2-9]\d)") {
            $pythonCmd = $cmd
            Write-Host "Found: $ver" -ForegroundColor Cyan
            break
        }
    } catch {}
}

if (-not $pythonCmd) {
    Write-Host "Python 3.11+ required. Download from https://www.python.org/downloads/" -ForegroundColor Red
    exit 1
}

# Create IBUKUN directories using pathlib-equivalent (Join-Path for safety)
$dirs = @(
    (Join-Path $InstallDir "skills"),
    (Join-Path $InstallDir "plugins"),
    (Join-Path $InstallDir "mcp\servers"),
    (Join-Path $InstallDir "trajectories")
)
foreach ($dir in $dirs) {
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
}

# Install with uv if available, else pip
if (Get-Command uv -ErrorAction SilentlyContinue) {
    Write-Host "Installing with uv..." -ForegroundColor Yellow
    uv pip install -e ".[full]"
} else {
    Write-Host "Installing with pip..." -ForegroundColor Yellow
    & $pythonCmd -m pip install -e ".[full]" --quiet
}

# Add to PATH if not present
$scriptDir = Join-Path $env:USERPROFILE ".local\bin"
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -notlike "*$scriptDir*") {
    [Environment]::SetEnvironmentVariable("Path", "$userPath;$scriptDir", "User")
    Write-Host "Added $scriptDir to PATH" -ForegroundColor Cyan
}

# Test QasimDev API
Write-Host "`nTesting QasimDev Free API..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "https://api.qasimdev.dpdns.org/api/ai/chat?apiKey=qasim-dev&query=hello" -TimeoutSec 10 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "QasimDev API: Connected (free provider ready)" -ForegroundColor Green
    }
} catch {
    Write-Host "QasimDev API not reachable (optional - works when internet available)" -ForegroundColor Yellow
}

Write-Host "`nIBUKUN installed successfully!" -ForegroundColor Green
Write-Host "Run 'ibukun' to start chatting" -ForegroundColor Cyan
Write-Host "Run 'ibukun doctor' to verify all providers" -ForegroundColor Cyan
Write-Host "Run 'ibukun model list' to see available models" -ForegroundColor Cyan

# Restart shell hint
Write-Host "`nNote: Restart your terminal for PATH changes to take effect." -ForegroundColor Yellow
