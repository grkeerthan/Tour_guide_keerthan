$ErrorActionPreference = "Stop"

$rootScript = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $rootScript

function Stop-PortProcess {
    param([int]$Port)

    try {
        $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        if ($null -ne $conns) {
            $pids = $conns | Select-Object -ExpandProperty OwningProcess -Unique
            foreach ($procId in $pids) {
                try {
                    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
                } catch {}
            }
        }
    } catch {}
}

# Free ports in case previous run is still using them
Stop-PortProcess -Port 5000
Stop-PortProcess -Port 5500

# Start backend (Flask)
$backendOutLog = Join-Path $root "backend.out.log"
$backendErrLog = Join-Path $root "backend.err.log"
$frontendOutLog = Join-Path $root "frontend.out.log"
$frontendErrLog = Join-Path $root "frontend.err.log"

$null = Start-Process -FilePath "python" -ArgumentList "backend\app.py" -WorkingDirectory $root -RedirectStandardOutput $backendOutLog -RedirectStandardError $backendErrLog

# Start frontend static server
$null = Start-Process -FilePath "python" -ArgumentList "-m http.server 5500" -WorkingDirectory (Join-Path $root "frontend") -RedirectStandardOutput $frontendOutLog -RedirectStandardError $frontendErrLog

# Wait for backend+frontend ports to be listening
$backendReady = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        $b = Test-NetConnection -ComputerName "127.0.0.1" -Port 5000 -WarningAction SilentlyContinue
        $f = Test-NetConnection -ComputerName "127.0.0.1" -Port 5500 -WarningAction SilentlyContinue
        if ($b.TcpTestSucceeded -and $f.TcpTestSucceeded) {
            $backendReady = $true
            break
        }
    } catch {}
    Start-Sleep -Seconds 1
}

# Open browser
Start-Process "http://127.0.0.1:5500/index.html"

if (-not $backendReady) {
    Write-Host "Server did not become ready within 30 seconds." -ForegroundColor Yellow
    Write-Host "Check logs:" -ForegroundColor Yellow
    Write-Host " - $backendOutLog" -ForegroundColor Yellow
    Write-Host " - $backendErrLog" -ForegroundColor Yellow
    Write-Host " - $frontendOutLog" -ForegroundColor Yellow
    Write-Host " - $frontendErrLog" -ForegroundColor Yellow
}
