# Smart Resume Screener PowerShell Runner
$PSScriptRoot = Split-Path -Parent -MyInvocation.MyCommand.Definition
Set-Location $PSScriptRoot

if (Get-Command python -ErrorAction SilentlyContinue) {
    python start.py
} elseif (Test-Path "$PSScriptRoot\backend\venv\Scripts\python.exe") {
    & "$PSScriptRoot\backend\venv\Scripts\python.exe" start.py
} else {
    Write-Host "Python was not found in PATH or backend\venv" -ForegroundColor Red
}
