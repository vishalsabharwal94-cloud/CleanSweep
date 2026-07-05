#Requires -Version 5.1
param(
    [string]$Action = 'scan',
    [string]$TargetPath = '',
    [string]$Paths = '',
    [string]$Permanent = '0'
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$isPermanent = $Permanent -eq '1'

if ($Action -eq 'scan') {
    if (-not (Test-Path $TargetPath)) {
        @() | ConvertTo-Json -Compress
        exit
    }

    # Step 1: Group by size to filter out unique files quickly
    $files = Get-ChildItem -Path $TargetPath -File -Recurse -Force -ErrorAction SilentlyContinue
    $sizeGroups = $files | Group-Object Length | Where-Object { $_.Count -gt 1 }
    
    if (-not $sizeGroups) {
        @() | ConvertTo-Json -Compress
        exit
    }

    # Step 2: Compute SHA256 hashes only for files that share the same size
    $hashGroups = @{}
    
    foreach ($group in $sizeGroups) {
        foreach ($file in $group.Group) {
            try {
                $stream = [System.IO.File]::OpenRead($file.FullName)
                $sha = [System.Security.Cryptography.SHA256]::Create()
                $hashBytes = $sha.ComputeHash($stream)
                $stream.Close()
                
                $hashString = [System.BitConverter]::ToString($hashBytes).Replace("-", "")
                
                if (-not $hashGroups.ContainsKey($hashString)) {
                    $hashGroups[$hashString] = [System.Collections.Generic.List[object]]::new()
                }
                
                $hashGroups[$hashString].Add(@{
                    name = $file.Name
                    path = $file.FullName
                    size = $file.Length
                    modified = $file.LastWriteTime.ToString("o")
                })
            } catch {}
        }
    }

    # Step 3: Format the output
    $results = [System.Collections.Generic.List[hashtable]]::new()
    
    foreach ($hash in $hashGroups.Keys) {
        $groupFiles = $hashGroups[$hash]
        if ($groupFiles.Count -gt 1) {
            # Sort by modified date (oldest is considered original)
            $sorted = $groupFiles | Sort-Object modified
            
            $original = $sorted[0]
            $copies = $sorted | Select-Object -Skip 1
            
            $results.Add(@{
                hash = $hash
                size = $original.size
                original = $original
                copies = @($copies)
            })
        }
    }
    
    $results | ConvertTo-Json -Depth 4 -Compress
}
elseif ($Action -eq 'clean') {
    $pathsList = if ($Paths) { $Paths -split '\|\|\|' | ForEach-Object { $_.Trim() } } else { @() }
    $freedBytes = [long]0
    $errors = [System.Collections.Generic.List[string]]::new()

    if (-not $isPermanent) {
        Add-Type -AssemblyName Microsoft.VisualBasic
    }

    foreach ($p in $pathsList) {
        if (-not (Test-Path $p)) { continue }
        
        try {
            $f = Get-Item $p -Force -ErrorAction SilentlyContinue
            if ($f) {
                $sb = $f.Length
                if ($isPermanent) {
                    Remove-Item $p -Force -ErrorAction Stop
                } else {
                    [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($p, 'OnlyErrorDialogs', 'SendToRecycleBin')
                }
                
                if (-not (Test-Path $p)) {
                    $freedBytes += $sb
                }
            }
        } catch {
            $errors.Add($p)
        }
    }

    @{
        success = $true
        freedBytes = $freedBytes
        permanent = $isPermanent
        errors = @($errors)
    } | ConvertTo-Json -Compress
}
