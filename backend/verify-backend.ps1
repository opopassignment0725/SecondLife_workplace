$ErrorActionPreference = 'Stop'
$backendPython = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $backendPython)) { throw 'Missing backend virtual environment.' }
Push-Location -LiteralPath $PSScriptRoot
try {
    & $backendPython ../supabase/scripts/generate_schema.py --check
    if ($LASTEXITCODE -ne 0) { throw 'Generated schema check failed.' }
    & $backendPython ../supabase/scripts/002_seed_malaysia.py --validate-only
    if ($LASTEXITCODE -ne 0) { throw 'Seed validation failed.' }
    $backendTests = @(
        'tests.test_backend_workflow',
        'tests.test_seed_integrity.SeedIntegrityTests.test_contract_and_all_foreign_keys',
        'tests.test_seed_integrity.SeedIntegrityTests.test_invalid_data_is_rejected',
        'tests.test_seed_integrity.SeedIntegrityTests.test_repeated_redemption_is_rejected',
        'tests.test_seed_integrity.SeedIntegrityTests.test_report_and_sample_json',
        'tests.test_seed_integrity.SeedIntegrityTests.test_runner_preflight',
        'tests.test_seed_integrity.SeedIntegrityTests.test_payment_totals_and_receipts'
    )
    & $backendPython -m unittest @backendTests -v
    if ($LASTEXITCODE -ne 0) { throw 'Backend regression checks failed.' }
} finally {
    Pop-Location
}
