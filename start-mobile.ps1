<#
.SYNOPSIS
    Starts the CommerceAIStudio Expo React Native app in LAN mode with dynamic IPv4 detection.
#>

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$MobileDir = Join-Path $ProjectRoot "mobile"
$LanIp = & (Join-Path $ProjectRoot "get-lan-ip.ps1")

$env:REACT_NATIVE_PACKAGER_HOSTNAME = $LanIp
$env:EXPO_PUBLIC_API_URL = "http://${LanIp}:8000"
$env:EXPO_PUBLIC_USE_RN_FETCH = "true"

# Keep mobile/.env synchronized with the current Wi-Fi IPv4 so Expo Go reloads stay current
$MobileEnvPath = Join-Path $MobileDir ".env"
@(
    "EXPO_PUBLIC_USE_RN_FETCH=true"
    "EXPO_PUBLIC_API_URL=http://${LanIp}:8000"
) | Set-Content -Path $MobileEnvPath -Encoding UTF8

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " CommerceAIStudio Mobile (Expo Go LAN Mode)" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " Detected IPv4                  : $LanIp" -ForegroundColor Green
Write-Host " REACT_NATIVE_PACKAGER_HOSTNAME : $env:REACT_NATIVE_PACKAGER_HOSTNAME" -ForegroundColor Green
Write-Host " EXPO_PUBLIC_API_URL            : $env:EXPO_PUBLIC_API_URL" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Cyan

Set-Location $MobileDir
npx expo start --host lan -c
