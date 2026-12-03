<#
.SYNOPSIS
    Starts the CommerceAIStudio FastAPI backend on 0.0.0.0:8000 with dynamic IPv4 detection.
#>

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$PythonExe = "E:\LangChain-Learning\gen_ai_project\Scripts\python.exe"

if (-not (Test-Path $PythonExe)) {
    Write-Error "Virtual environment Python not found at $PythonExe"
    exit 1
}

$LanIp = & (Join-Path $ProjectRoot "get-lan-ip.ps1")

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " CommerceAIStudio Backend (FastAPI)" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " Local URL : http://127.0.0.1:8000" -ForegroundColor Green
Write-Host " LAN URL   : http://${LanIp}:8000" -ForegroundColor Green

# Check Windows Firewall inbound TCP 8000 rule (without disabling Windows Firewall)
try {
    $port8000Filters = Get-NetFirewallPortFilter -Protocol TCP -ErrorAction SilentlyContinue |
        Where-Object { $_.LocalPort -eq '8000' }
    $hasAllowRule = $false
    foreach ($pf in $port8000Filters) {
        $rule = Get-NetFirewallRule -AssociatedNetFirewallPortFilter $pf -ErrorAction SilentlyContinue |
            Where-Object { $_.Enabled -eq 'True' -and $_.Direction -eq 'Inbound' -and $_.Action -eq 'Allow' }
        if ($rule) {
            $hasAllowRule = $true
            break
        }
    }
    if ($hasAllowRule) {
        Write-Host " Firewall  : Inbound TCP 8000 rule detected." -ForegroundColor Green
    } else {
        Write-Host " Firewall  : No explicit inbound TCP 8000 Allow rule found." -ForegroundColor Yellow
        Write-Host "             If your phone cannot connect, run (as Administrator):" -ForegroundColor Yellow
        Write-Host "             New-NetFirewallRule -DisplayName 'CommerceAIStudio Port 8000' -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow -Profile Private" -ForegroundColor Gray
    }
} catch {
    Write-Host " Firewall  : Could not query firewall rules (non-fatal)." -ForegroundColor Yellow
}

Write-Host "==================================================" -ForegroundColor Cyan

Set-Location $ProjectRoot
& $PythonExe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
