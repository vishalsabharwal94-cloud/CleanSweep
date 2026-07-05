#Requires -Version 5.1
param(
    [string]$Action = 'scan',
    [string]$Categories = '',
    [string]$Permanent = '0'
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$isPermanent = $Permanent -eq '1'

# ── Category definitions ───────────────────────────────────────────────────────
$catDefs = [ordered]@{
    'Windows Temp'           = @{ paths=@('C:\Windows\Temp');             admin=$true }
    'User Temp'              = @{ paths=@($env:TEMP,$env:TMP);            admin=$false }
    'Windows Update Cache'   = @{ paths=@('C:\Windows\SoftwareDistribution\Download'); admin=$true }
    'Prefetch'               = @{ paths=@('C:\Windows\Prefetch');          admin=$true }
    'Thumbnail Cache'        = @{ paths=@("$env:LOCALAPPDATA\Microsoft\Windows\Explorer"); patterns=@('thumbcache_*.db','iconcache_*.db'); admin=$false }
    'Error Reports'          = @{ paths=@('C:\ProgramData\Microsoft\Windows\WER\ReportArchive','C:\ProgramData\Microsoft\Windows\WER\ReportQueue',"$env:LOCALAPPDATA\Microsoft\Windows\WER\ReportArchive"); admin=$false }
    'Crash Dumps'            = @{ paths=@("$env:LOCALAPPDATA\CrashDumps",'C:\Windows\Minidump'); admin=$false }
    'Chrome Cache'           = @{ paths=@("$env:LOCALAPPDATA\Google\Chrome\User Data\Default\Cache","$env:LOCALAPPDATA\Google\Chrome\User Data\Default\Code Cache"); admin=$false }
    'Edge Cache'             = @{ paths=@("$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default\Cache","$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default\Code Cache"); admin=$false }
    'Firefox Cache'          = @{ paths=@("$env:LOCALAPPDATA\Mozilla\Firefox\Profiles"); recursive=$true; patterns=@('cache2'); isDir=$true; admin=$false }
    'Delivery Optimization'  = @{ paths=@('C:\Windows\SoftwareDistribution\DeliveryOptimization'); admin=$true }
    'DirectX Shader Cache'   = @{ paths=@("$env:LOCALAPPDATA\D3DSCache"); admin=$false }
    'Windows Log Files'      = @{ paths=@('C:\Windows\Logs'); admin=$true }
    'Memory Dump'            = @{ paths=@('C:\Windows\memory.dmp','C:\Windows\MEMORY.DMP'); singleFiles=$true; admin=$true }
    'Nvidia Cache'           = @{ paths=@("$env:LOCALAPPDATA\NVIDIA\GLCache","$env:LOCALAPPDATA\Temp\NVIDIA"); admin=$false }
    'Steam WebCache'         = @{ paths=@("$env:LOCALAPPDATA\Steam\htmlcache"); admin=$false }
    'MS Teams Cache'         = @{ paths=@("$env:APPDATA\Microsoft\Teams\Cache","$env:APPDATA\Microsoft\Teams\blob_storage"); admin=$false }
    'Discord Cache'          = @{ paths=@("$env:APPDATA\discord\Cache"); admin=$false }
    'Spotify Cache'          = @{ paths=@("$env:LOCALAPPDATA\Spotify\Storage"); admin=$false }
    'Adobe Cache'            = @{ paths=@("$env:APPDATA\Adobe\Common\Media Cache Files","$env:APPDATA\Adobe\Common\Media Cache"); admin=$false }
    'Windows Upgrade Leftovers' = @{ paths=@('C:\Windows.old'); admin=$true }
}

# PS 5.1 compatible null-coalesce helper
function Coalesce { param($a, $b) if ($null -ne $a) { $a } else { $b } }

function Get-FolderSizeInfo {
    param([string[]]$Paths, [string[]]$Patterns, [bool]$Recursive=$false, [bool]$IsDir=$false, [bool]$SingleFiles=$false)
    $totalBytes  = [long]0
    $totalCount  = [int]0

    foreach ($p in $Paths) {
        if (-not (Test-Path $p)) { continue }
        try {
            if ($SingleFiles) {
                $f = Get-Item $p -Force -ErrorAction SilentlyContinue
                if ($f) { $totalBytes += $f.Length; $totalCount++ }
                continue
            }
            if ($Patterns) {
                if ($IsDir) {
                    $dirs = Get-ChildItem -Path $p -Filter 'cache*' -Recurse:$Recursive -Directory -Force -ErrorAction SilentlyContinue |
                            Where-Object { $_.Name -in $Patterns -or $_.Name -like 'cache*' }
                    foreach ($d in $dirs) {
                        $s = (Get-ChildItem $d.FullName -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
                        $totalBytes += [long](Coalesce $s 0)
                        $totalCount++
                    }
                } else {
                    foreach ($pat in $Patterns) {
                        $items = Get-ChildItem -Path $p -Filter $pat -Force -ErrorAction SilentlyContinue
                        $s = ($items | Measure-Object Length -Sum).Sum
                        $totalBytes += [long](Coalesce $s 0)
                        $totalCount += $items.Count
                    }
                }
            } else {
                $items = Get-ChildItem -Path $p -Recurse -Force -ErrorAction SilentlyContinue
                $s = ($items | Measure-Object Length -Sum).Sum
                $totalBytes += [long](Coalesce $s 0)
                $totalCount += $items.Count
            }
        } catch {}
    }
    return @{ bytes=[long]$totalBytes; count=[int]$totalCount }
}

if ($Action -eq 'scan') {
    $results = [System.Collections.Generic.List[hashtable]]::new()
    foreach ($catName in $catDefs.Keys) {
        $def = $catDefs[$catName]
        $info = Get-FolderSizeInfo `
            -Paths $def.paths `
            -Patterns $def.patterns `
            -Recursive:(Coalesce $def.recursive $false) `
            -IsDir:(Coalesce $def.isDir $false) `
            -SingleFiles:(Coalesce $def.singleFiles $false)

        $results.Add(@{
            name         = $catName
            bytes        = $info.bytes
            fileCount    = $info.count
            requiresAdmin= $def.admin
        })
    }
    $results | ConvertTo-Json -Depth 2 -Compress
}
elseif ($Action -eq 'clean') {
    $catList = if ($Categories) { $Categories -split ',' | ForEach-Object { $_.Trim() } } else { $catDefs.Keys }
    $totalFreed = [long]0
    $errors = [System.Collections.Generic.List[string]]::new()

    if (-not $isPermanent) {
        Add-Type -AssemblyName Microsoft.VisualBasic
    }

    function Remove-TrashItem {
        param([string]$Path, [bool]$IsContainer)
        try {
            if ($isPermanent) {
                Remove-Item $Path -Recurse -Force -ErrorAction Stop
            } else {
                if ($IsContainer) {
                    [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($Path, 'OnlyErrorDialogs', 'SendToRecycleBin')
                } else {
                    [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($Path, 'OnlyErrorDialogs', 'SendToRecycleBin')
                }
            }
        } catch {
            # Fallback to standard Remove-Item if Recycle Bin fails (often fails on system files or if path is too long)
            try {
                Remove-Item $Path -Recurse -Force -ErrorAction SilentlyContinue
            } catch {}
        }
    }

    foreach ($catName in $catList) {
        $def = $catDefs[$catName]
        if (-not $def) { continue }

        foreach ($p in $def.paths) {
            if (-not (Test-Path $p)) { continue }
            try {
                if ($def.singleFiles) {
                    $f = Get-Item $p -Force -ErrorAction SilentlyContinue
                    if ($f) {
                        $sb = $f.Length
                        Remove-TrashItem -Path $p -IsContainer $false
                        if (-not (Test-Path $p)) { $totalFreed += $sb }
                    }
                    continue
                }
                
                if ($def.patterns) {
                    foreach ($pat in $def.patterns) {
                        $items = Get-ChildItem -Path $p -Filter $pat -Force -ErrorAction SilentlyContinue
                        foreach ($item in $items) {
                            if ($item.PSIsContainer) {
                                $sb = (Get-ChildItem -Path $item.FullName -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
                                Remove-TrashItem -Path $item.FullName -IsContainer $true
                                $sa = (Get-ChildItem -Path $item.FullName -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
                                $freed = [long](Coalesce $sb 0) - [long](Coalesce $sa 0)
                                if ($freed -gt 0) { $totalFreed += $freed }
                            } else {
                                $sb = $item.Length
                                Remove-TrashItem -Path $item.FullName -IsContainer $false
                                if (-not (Test-Path $item.FullName)) { $totalFreed += $sb }
                            }
                        }
                    }
                } else {
                    $sb = (Get-ChildItem -Path $p -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
                    $items = Get-ChildItem -Path $p -Force -ErrorAction SilentlyContinue
                    foreach ($item in $items) {
                        Remove-TrashItem -Path $item.FullName -IsContainer $item.PSIsContainer
                    }
                    $sa = (Get-ChildItem -Path $p -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
                    $freed = [long](Coalesce $sb 0) - [long](Coalesce $sa 0)
                    if ($freed -gt 0) { $totalFreed += $freed }
                }
            } catch { $errors.Add($catName) }
        }
    }

    # Pro-Max feature: Always flush DNS cache during a clean operation if Admin
    try {
        Clear-DnsClientCache -ErrorAction SilentlyContinue
        ipconfig /flushdns | Out-Null
    } catch {}

    @{
        success    = $true
        freedBytes = $totalFreed
        permanent  = $isPermanent
        errors     = @($errors | Select-Object -Unique)
    } | ConvertTo-Json -Depth 2 -Compress
}
