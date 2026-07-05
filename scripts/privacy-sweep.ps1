param (
    [string]$Action = "status"
)

function Get-PrivacyStatus {
    $status = @()

    # Telemetry
    try {
        $val = Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection" -Name "AllowTelemetry" -ErrorAction SilentlyContinue
        $isSafe = ($null -ne $val -and $val.AllowTelemetry -eq 0)
    } catch { $isSafe = $false }
    $status += @{ id = "telemetry"; name = "Windows Telemetry"; description = "Data collection sent to Microsoft"; isSafe = $isSafe; solution = "Sets AllowTelemetry=0 in HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection"; risk = "Ok" }

    # Cortana
    try {
        $val = Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Windows Search" -Name "AllowCortana" -ErrorAction SilentlyContinue
        $isSafe = ($null -ne $val -and $val.AllowCortana -eq 0)
    } catch { $isSafe = $false }
    $status += @{ id = "cortana"; name = "Cortana Tracking"; description = "Voice and search tracking"; isSafe = $isSafe; solution = "Sets AllowCortana=0 in HKLM:\SOFTWARE\Policies\Microsoft\Windows\Windows Search"; risk = "Highly Risky" }

    # Location Tracking
    try {
        $val = Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors" -Name "DisableLocation" -ErrorAction SilentlyContinue
        $isSafe = ($null -ne $val -and $val.DisableLocation -eq 1)
    } catch { $isSafe = $false }
    $status += @{ id = "location"; name = "Location Services"; description = "App access to physical location"; isSafe = $isSafe; solution = "Sets DisableLocation=1 in HKLM:\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors"; risk = "Highly Risky" }

    # Advertising ID
    try {
        $val = Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\AdvertisingInfo" -Name "Enabled" -ErrorAction SilentlyContinue
        $isSafe = ($null -ne $val -and $val.Enabled -eq 0)
    } catch { $isSafe = $false }
    $status += @{ id = "ads"; name = "Advertising ID"; description = "Personalized ad tracking"; isSafe = $isSafe; solution = "Sets Enabled=0 in HKCU:\Software\Microsoft\Windows\CurrentVersion\AdvertisingInfo"; risk = "Ok" }

    return $status | ConvertTo-Json -Depth 2
}

function Fix-Privacy {
    # Telemetry
    if (!(Test-Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection")) { New-Item -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection" -Force | Out-Null }
    Set-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection" -Name "AllowTelemetry" -Value 0 -Type DWord -Force

    # Cortana
    if (!(Test-Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Windows Search")) { New-Item -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Windows Search" -Force | Out-Null }
    Set-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Windows Search" -Name "AllowCortana" -Value 0 -Type DWord -Force

    # Location
    if (!(Test-Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors")) { New-Item -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors" -Force | Out-Null }
    Set-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors" -Name "DisableLocation" -Value 1 -Type DWord -Force

    # Advertising ID
    if (!(Test-Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\AdvertisingInfo")) { New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\AdvertisingInfo" -Force | Out-Null }
    Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\AdvertisingInfo" -Name "Enabled" -Value 0 -Type DWord -Force

    return @{ success = $true } | ConvertTo-Json
}

if ($Action -eq "status") {
    Get-PrivacyStatus
} elseif ($Action -eq "fix") {
    Fix-Privacy
}
