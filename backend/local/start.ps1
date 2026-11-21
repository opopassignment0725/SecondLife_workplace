$ErrorActionPreference = 'Stop'
$localPython = Join-Path $PSScriptRoot '..\.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $localPython)) { throw 'Backend virtual environment not found.' }
& $localPython (Join-Path $PSScriptRoot 'local_brain.py')
