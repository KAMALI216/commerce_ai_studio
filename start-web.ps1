<#
.SYNOPSIS
    Starts the CommerceAIStudio Vite React web frontend (dev mode) with dynamic LAN IPv4 info.
#>

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$FrontendDir = Join-Path $ProjectRoot "frontend"
$LanIp = & (Join-Path $ProjectRoot "get-lan-ip.ps1")

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " CommerceAIStudio Web Frontend (Vite)" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " Laptop Browser : http://127.0.0.1:5173" -ForegroundColor Green
Write-Host " LAN Browser    : http://${LanIp}:5173" -ForegroundColor Green
Write-Host " Backend Target : http://127.0.0.1:8000 (auto-switches to ${LanIp}:8000 on LAN)" -ForegroundColor Gray
Write-Host "==================================================" -ForegroundColor Cyan

Set-Location $FrontendDir
npm run dev -- --host 0.0.0.0
