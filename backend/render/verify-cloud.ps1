param(
    [string]$BaseUrl = 'https://secondlife-workplace.onrender.com',
    [string]$Origin = 'http://127.0.0.1:5173',
    [switch]$FullSite
)
$ErrorActionPreference = 'Stop'
$BaseUrl = $BaseUrl.TrimEnd('/')
try {
    $health = Invoke-RestMethod -Uri "$BaseUrl/health" -TimeoutSec 120
    if ($health.status -ne 'ok' -or $health.service -ne 'secondlife-api') { throw 'Unexpected health response' }
    Write-Output 'PASS: cloud health'
    $ready = Invoke-RestMethod -Uri "$BaseUrl/ready" -TimeoutSec 120
    if ($ready.database -ne 'connected') { throw 'Database not ready' }
    Write-Output 'PASS: cloud database connectivity'
    $schema = Invoke-RestMethod -Uri "$BaseUrl/openapi.json" -TimeoutSec 120
    foreach ($path in @('/api/auth/login', '/api/auth/register', '/api/state', '/api/commands/{name}')) {
        if ($schema.paths.PSObject.Properties.Name -notcontains $path) { throw "Missing business API: $path" }
    }
    Write-Output 'PASS: business API routes deployed'
    $cors = Invoke-WebRequest -Uri "$BaseUrl/api/commands/checkout" -Method Options -UseBasicParsing -TimeoutSec 120 -Headers @{
        Origin = $Origin
        'Access-Control-Request-Method' = 'POST'
        'Access-Control-Request-Headers' = 'authorization,content-type'
    }
    if ($cors.Headers['Access-Control-Allow-Origin'] -ne $Origin) { throw 'CORS origin mismatch' }
    Write-Output 'PASS: frontend CORS preflight'
    $unauthenticated = $null
    try {
        $response = Invoke-WebRequest -Uri "$BaseUrl/api/state" -UseBasicParsing -TimeoutSec 120
        $unauthenticated = [int]$response.StatusCode
    } catch {
        if ($null -eq $_.Exception.Response) { throw }
        $unauthenticated = [int]$_.Exception.Response.StatusCode
    }
    if ($unauthenticated -ne 401) { throw "Expected unauthenticated HTTP 401, got $unauthenticated" }
    Write-Output 'PASS: unauthenticated access rejected'
    if ($FullSite) {
        foreach ($path in @('/', '/buyer/cases', '/seller/orders', '/admin/settings')) {
            $page = Invoke-WebRequest -Uri "$BaseUrl$path" -UseBasicParsing -TimeoutSec 120
            if ($page.Content -notmatch 'id="root"' -or $page.Headers['Content-Type'] -notmatch 'text/html') { throw 'Frontend page missing' }
        }
        Write-Output 'PASS: homepage and nested frontend routes'
        $asset = [regex]::Match($page.Content, 'src="(/assets/[^" ]+\.js)"').Groups[1].Value
        if (-not $asset) { throw 'Frontend script missing from index' }
        $script = Invoke-WebRequest -Uri "$BaseUrl$asset" -UseBasicParsing -TimeoutSec 120
        if ($script.Headers['Content-Type'] -notmatch 'javascript') { throw 'Frontend asset unavailable' }
        Write-Output 'PASS: frontend JavaScript served'
    }
    Write-Output 'Cloud preflight passed. Authenticated browser CRUD acceptance is still required.'
} catch {
    # Do not dump server response bodies, environment variables or credentials.
    Write-Output 'FAIL: cloud verification stopped. Inspect Render deployment logs and environment settings.'
    if ($null -ne $_.Exception.Response) { Write-Output "HTTP status: $([int]$_.Exception.Response.StatusCode)" }
    exit 1
}
