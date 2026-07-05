#Requires -Version 5.1
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$apps = [System.Collections.Generic.List[hashtable]]::new()
$seen = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)

$registryPaths = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
)

foreach ($regPath in $registryPaths) {
    try {
        $items = Get-ItemProperty -Path $regPath -ErrorAction SilentlyContinue |
            Where-Object {
                $_.DisplayName -and
                $_.DisplayName.Trim() -ne '' -and
                $_.UninstallString -and
                $_.UninstallString.Trim() -ne '' -and
                $_.SystemComponent -ne 1 -and
                $_.ParentKeyName -eq $null
            }

        foreach ($item in $items) {
            try {
                $name = ($item.DisplayName -as [string]).Trim()
                if (-not $seen.Add($name)) { continue }

                $size = 0
                if ($null -ne $item.EstimatedSize) {
                    try { $size = [long]$item.EstimatedSize } catch {}
                }

                $app = @{
                    name             = $name
                    publisher        = ($item.Publisher -as [string])
                    version          = ($item.DisplayVersion -as [string])
                    installDate      = ($item.InstallDate -as [string])
                    sizeKB           = $size
                    uninstallString  = ($item.UninstallString -as [string])
                    quietUninstallString = ($item.QuietUninstallString -as [string])
                    installLocation  = ($item.InstallLocation -as [string])
                }
                $apps.Add($app)
            } catch {}
        }
    } catch {}
}

# Sort by size descending
$sorted = $apps | Sort-Object { $_.sizeKB } -Descending

$sorted | ConvertTo-Json -Depth 2 -Compress
