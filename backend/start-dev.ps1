$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$backendPython = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $backendPython)) {
    throw 'Missing .venv. Follow README.md to install backend dependencies first.'
}
& $backendPython -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload --reload-dir app
exit $LASTEXITCODE
