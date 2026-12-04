$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$python = Join-Path $backend 'venv\Scripts\python.exe'

if (-not (Test-Path $python)) {
    throw "Backend virtual environment not found. Run: python -m venv backend\venv; backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt"
}

if (-not (Test-Path (Join-Path $frontend 'node_modules'))) {
    Push-Location $frontend
    try { npm install } finally { Pop-Location }
}

$backendProcess = $null
$frontendStarted = $false
$healthy = $false

try {
    $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/health' -TimeoutSec 2
} catch {
    $health = $null
}

if (-not $health -or $health.status -ne 'ok') {
    $backendProcess = Start-Process -FilePath $python -WorkingDirectory $backend -ArgumentList '-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8000' -PassThru
}

try {
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try {
            $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/health' -TimeoutSec 2
            if ($health.status -eq 'ok') { $healthy = $true; break }
        } catch { Start-Sleep -Milliseconds 500 }
    }

    if (-not $healthy) { throw 'Backend did not become healthy on http://127.0.0.1:8000.' }

    try {
        Invoke-WebRequest -Uri 'http://127.0.0.1:5173' -UseBasicParsing -TimeoutSec 2 | Out-Null
        Write-Host 'Frontend already running at http://127.0.0.1:5173'
    } catch {
        Push-Location $frontend
        $frontendStarted = $true
        try { npm run dev -- --host 127.0.0.1 --port 5173 --strictPort } finally { Pop-Location }
    }
}
finally {
    if ($backendProcess -and -not $backendProcess.HasExited -and (-not $healthy -or $frontendStarted)) {
        Stop-Process -Id $backendProcess.Id
    }
}