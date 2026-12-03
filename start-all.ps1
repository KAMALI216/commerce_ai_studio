<#
.SYNOPSIS
    Launches Backend, Web Frontend, and Expo Mobile in separate PowerShell windows.
#>

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$ProjectRoot\start-backend.ps1`""
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$ProjectRoot\start-web.ps1`""
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$ProjectRoot\start-mobile.ps1`""
