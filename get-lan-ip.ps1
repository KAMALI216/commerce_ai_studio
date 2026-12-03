<#
.SYNOPSIS
    Detects the active Wi-Fi / LAN IPv4 address on Windows.
    Excludes 127.0.0.1, 169.254.x.x (APIPA), and disconnected adapters.
#>

# Primary: Get-NetIPConfiguration (standard Windows NetTCPIP module)
try {
    $configs = Get-NetIPConfiguration -ErrorAction Stop | Where-Object {
        $_.NetAdapter.Status -eq 'Up' -and $_.IPv4Address
    }
    $wifi = $configs | Where-Object { $_.InterfaceAlias -match 'Wi-Fi|Wireless|WLAN' } | Select-Object -First 1
    $ordered = @()
    if ($wifi) { $ordered += $wifi }
    $ordered += ($configs | Where-Object { $_ -ne $wifi })

    foreach ($cfg in $ordered) {
        $validIp = $cfg.IPv4Address | Where-Object {
            $_.IPAddress -ne '127.0.0.1' -and $_.IPAddress -notlike '169.254.*'
        } | Select-Object -First 1
        if ($validIp) {
            Write-Output $validIp.IPAddress
            exit 0
        }
    }
} catch {
    # Fallback below if CIM/NetTCPIP is unavailable
}

# Fallback: .NET NetworkInterface (works without CIM)
$adapters = [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() | Where-Object {
    $_.OperationalStatus -eq [System.Net.NetworkInformation.OperationalStatus]::Up -and
    $_.NetworkInterfaceType -ne [System.Net.NetworkInformation.NetworkInterfaceType]::Loopback
}

$wifiDotNet = $adapters | Where-Object {
    $_.NetworkInterfaceType -eq [System.Net.NetworkInformation.NetworkInterfaceType]::Wireless80211 -or
    $_.Name -match 'Wi-Fi|Wireless|WLAN'
}
$allOrdered = @()
if ($wifiDotNet) { $allOrdered += $wifiDotNet }
$allOrdered += ($adapters | Where-Object { $allOrdered -notcontains $_ })

foreach ($nic in $allOrdered) {
    $props = $nic.GetIPProperties()
    foreach ($uni in $props.UnicastAddresses) {
        if ($uni.Address.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork) {
            $ip = $uni.Address.IPAddressToString
            if ($ip -ne '127.0.0.1' -and -not $ip.StartsWith('169.254.')) {
                Write-Output $ip
                exit 0
            }
        }
    }
}

Write-Error "No active non-loopback IPv4 address found. Connect to Wi-Fi or Ethernet and try again."
exit 1
