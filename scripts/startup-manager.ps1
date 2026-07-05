#Requires -Version 5.1
param(
    [string]$Action   = 'list',
    [string]$Name     = '',
    [string]$Location = ''
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$HKLM_RUN          = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run'
$HKCU_RUN          = 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run'
$HKLM_RUN_DISABLED = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run_Disabled_CS'
$HKCU_RUN_DISABLED = 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run_Disabled_CS'

if ($Action -eq 'list') {
    $items = [System.Collections.Generic.List[hashtable]]::new()

    # HKLM enabled
    $reg = Get-ItemProperty $HKLM_RUN -ErrorAction SilentlyContinue
    if ($reg) {
        $reg.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | ForEach-Object {
            $items.Add(@{ name=$_.Name; command=$_.Value; location='HKLM\Run'; enabled=$true; type='registry' })
        }
    }

    # HKCU enabled
    $reg = Get-ItemProperty $HKCU_RUN -ErrorAction SilentlyContinue
    if ($reg) {
        $reg.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | ForEach-Object {
            $items.Add(@{ name=$_.Name; command=$_.Value; location='HKCU\Run'; enabled=$true; type='registry' })
        }
    }

    # Startup folder (current user)
    $startupDir = [Environment]::GetFolderPath('Startup')
    if (Test-Path $startupDir) {
        Get-ChildItem -Path $startupDir -Filter '*.lnk' -ErrorAction SilentlyContinue | ForEach-Object {
            $items.Add(@{ name=$_.BaseName; command=$_.FullName; location='Startup Folder'; enabled=$true; type='shortcut' })
        }
    }

    # Startup folder (All Users)
    $allUsersStartup = [Environment]::GetFolderPath('CommonStartup')
    if (Test-Path $allUsersStartup) {
        Get-ChildItem -Path $allUsersStartup -Filter '*.lnk' -ErrorAction SilentlyContinue | ForEach-Object {
            $items.Add(@{ name=$_.BaseName; command=$_.FullName; location='All Users Startup'; enabled=$true; type='shortcut' })
        }
    }

    # HKLM disabled (our custom backup key)
    $reg = Get-ItemProperty $HKLM_RUN_DISABLED -ErrorAction SilentlyContinue
    if ($reg) {
        $reg.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | ForEach-Object {
            $items.Add(@{ name=$_.Name; command=$_.Value; location='HKLM\Run'; enabled=$false; type='registry' })
        }
    }

    # HKCU disabled
    $reg = Get-ItemProperty $HKCU_RUN_DISABLED -ErrorAction SilentlyContinue
    if ($reg) {
        $reg.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | ForEach-Object {
            $items.Add(@{ name=$_.Name; command=$_.Value; location='HKCU\Run'; enabled=$false; type='registry' })
        }
    }

    $items | ConvertTo-Json -Depth 2 -Compress
}
elseif ($Action -eq 'disable') {
    try {
        if ($Location -eq 'HKLM\Run') {
            $val = (Get-ItemProperty $HKLM_RUN -Name $Name -ErrorAction Stop).$Name
            if (-not (Test-Path $HKLM_RUN_DISABLED)) { New-Item $HKLM_RUN_DISABLED -Force | Out-Null }
            Set-ItemProperty $HKLM_RUN_DISABLED -Name $Name -Value $val
            Remove-ItemProperty $HKLM_RUN -Name $Name -ErrorAction SilentlyContinue
        } elseif ($Location -eq 'HKCU\Run') {
            $val = (Get-ItemProperty $HKCU_RUN -Name $Name -ErrorAction Stop).$Name
            if (-not (Test-Path $HKCU_RUN_DISABLED)) { New-Item $HKCU_RUN_DISABLED -Force | Out-Null }
            Set-ItemProperty $HKCU_RUN_DISABLED -Name $Name -Value $val
            Remove-ItemProperty $HKCU_RUN -Name $Name -ErrorAction SilentlyContinue
        }
        @{ success=$true } | ConvertTo-Json
    } catch { @{ success=$false; error=$_.Exception.Message } | ConvertTo-Json }
}
elseif ($Action -eq 'enable') {
    try {
        if ($Location -eq 'HKLM\Run') {
            $val = (Get-ItemProperty $HKLM_RUN_DISABLED -Name $Name -ErrorAction Stop).$Name
            Set-ItemProperty $HKLM_RUN -Name $Name -Value $val
            Remove-ItemProperty $HKLM_RUN_DISABLED -Name $Name -ErrorAction SilentlyContinue
        } elseif ($Location -eq 'HKCU\Run') {
            $val = (Get-ItemProperty $HKCU_RUN_DISABLED -Name $Name -ErrorAction Stop).$Name
            Set-ItemProperty $HKCU_RUN -Name $Name -Value $val
            Remove-ItemProperty $HKCU_RUN_DISABLED -Name $Name -ErrorAction SilentlyContinue
        }
        @{ success=$true } | ConvertTo-Json
    } catch { @{ success=$false; error=$_.Exception.Message } | ConvertTo-Json }
}
