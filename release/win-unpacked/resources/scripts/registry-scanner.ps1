#Requires -Version 5.1
param(
    [string]$Action = 'scan',
    [string]$Keys   = ''
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if ($Action -eq 'scan') {
    $orphaned = [System.Collections.Generic.List[hashtable]]::new()

    $uninstallPaths = @(
        'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
    )

    foreach ($regPath in $uninstallPaths) {
        $items = Get-ItemProperty -Path $regPath -ErrorAction SilentlyContinue |
            Where-Object { $_.InstallLocation -and $_.InstallLocation.Trim() -ne '' -and $_.DisplayName }

        foreach ($item in $items) {
            $loc = $item.InstallLocation.Trim().TrimEnd('\')
            if ($loc -and -not (Test-Path $loc)) {
                $orphaned.Add(@{
                    name           = ($item.DisplayName -as [string])
                    registryKey    = ($item.PSPath -as [string])
                    installLocation= $loc
                    type           = 'orphaned-install'
                })
            }
        }
    }

    # Check Run keys for orphaned executables
    foreach ($runPath in @('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run','HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run')) {
        $runItems = Get-ItemProperty $runPath -ErrorAction SilentlyContinue
        if (-not $runItems) { continue }
        $runItems.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | ForEach-Object {
            $cmd = $_.Value -replace '^"([^"]+)".*','$1' -replace "^'([^']+)'.*",'$1'
            $exe = $cmd.Trim().Split(' ')[0].Trim('"').Trim("'")
            if ($exe -and $exe -match '\.(exe|com|bat|cmd|ps1)$' -and $exe.Length -gt 3 -and -not (Test-Path $exe)) {
                $orphaned.Add(@{
                    name           = $_.Name
                    registryKey    = "$runPath"
                    installLocation= $exe
                    type           = 'orphaned-run'
                })
            }
        }
    }

    $orphaned | ConvertTo-Json -Depth 2 -Compress
}
elseif ($Action -eq 'clean') {
    $keyList = $Keys -split '\|\|\|' | Where-Object { $_ }
    $cleaned = 0
    $errors  = @()
    foreach ($key in $keyList) {
        try {
            Remove-Item -Path $key -Recurse -Force -ErrorAction Stop
            $cleaned++
        } catch { $errors += $key }
    }
    @{ success=$true; cleaned=$cleaned; errors=$errors } | ConvertTo-Json -Depth 2 -Compress
}
