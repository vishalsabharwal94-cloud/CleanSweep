#Requires -Version 5.1
param(
    [string]$TargetPath,
    [bool]$DryRun = $false,
    [bool]$Recursive = $false
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if (-not (Test-Path $TargetPath)) {
    @{ success = $false; error = "Path not found" } | ConvertTo-Json -Compress
    exit
}

# Strict Safety: Prevent organizing critical system directories
$systemPaths = @(
    [Environment]::GetFolderPath('Windows'),
    [Environment]::GetFolderPath('ProgramFiles'),
    [Environment]::GetFolderPath('ProgramFilesX86'),
    $env:ProgramData,
    [Environment]::GetFolderPath('System'),
    [Environment]::GetFolderPath('SystemX86'),
    "C:\Boot",
    "C:\Recovery"
)

function Is-SafePath([string]$Path) {
    foreach ($sys in $systemPaths) {
        if ($Path.StartsWith($sys, [System.StringComparison]::InvariantCultureIgnoreCase)) {
            return $false
        }
    }
    # Avoid organizing inside CleanSweep itself
    if ($Path -match 'CleanSweep') { return $false }
    return $true
}

if (-not (Is-SafePath $TargetPath)) {
    @{ success = $false; error = "Cannot organize critical system directories for safety." } | ConvertTo-Json -Compress
    exit
}

$categories = @{
    "Images"    = @(".jpg", ".jpeg", ".png", ".gif", ".bmp", ".tiff", ".webp", ".heic", ".raw")
    "Videos"    = @(".mp4", ".mov", ".avi", ".mkv", ".wmv", ".flv", ".webm", ".m4v")
    "Audio"     = @(".mp3", ".wav", ".aac", ".flac", ".ogg", ".wma", ".m4a", ".midi")
    "Documents" = @(".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".rtf", ".csv", ".odt", ".md")
    "Archives"  = @(".zip", ".rar", ".7z", ".tar", ".gz", ".iso")
    "Code"      = @(".html", ".css", ".js", ".ts", ".jsx", ".tsx", ".json", ".xml", ".py", ".java", ".c", ".cpp", ".cs")
    "Design"    = @(".psd", ".ai", ".svg", ".fig", ".sketch", ".aep", ".prproj", ".xd", ".indd")
    "3D Models" = @(".glb", ".gltf", ".obj", ".fbx", ".blend", ".stl", ".dae")
    "Programs"  = @(".exe", ".msi", ".bat", ".cmd", ".ps1")
}

$movedCount = 0
$totalBytes = 0
$moves = [System.Collections.Generic.List[hashtable]]::new()

$files = if ($Recursive) {
    Get-ChildItem -Path $TargetPath -File -Force -Recurse -ErrorAction SilentlyContinue | Where-Object { Is-SafePath $_.FullName }
} else {
    Get-ChildItem -Path $TargetPath -File -Force -ErrorAction SilentlyContinue
}

foreach ($file in $files) {
    $ext = $file.Extension.ToLower()
    if (-not $ext) { continue }

    # Do not move files already inside categorized folders directly under TargetPath
    $parentName = Split-Path (Split-Path $file.FullName -Parent) -Leaf
    if ($categories.ContainsKey($parentName)) {
        continue
    }

    $targetFolder = $null
    foreach ($cat in $categories.Keys) {
        if ($categories[$cat] -contains $ext) {
            $targetFolder = $cat
            break
        }
    }

    if ($targetFolder) {
        $destDir = Join-Path $TargetPath $targetFolder
        $destFile = Join-Path $destDir $file.Name
        
        # Handle naming conflicts by appending numbers
        $counter = 1
        while (Test-Path $destFile) {
            $newName = "$($file.BaseName)_$counter$($file.Extension)"
            $destFile = Join-Path $destDir $newName
            $counter++
        }
        
        $fileSize = $file.Length
        if ($DryRun) {
            $movedCount++
            $totalBytes += $fileSize
            $moves.Add(@{ from=$file.FullName; to=$destFile; size=$fileSize })
        } else {
            try {
                if (-not (Test-Path $destDir)) {
                    New-Item -ItemType Directory -Path $destDir -Force -ErrorAction Stop | Out-Null
                }
                Move-Item -Path $file.FullName -Destination $destFile -Force -ErrorAction Stop
                $movedCount++
                $totalBytes += $fileSize
                $moves.Add(@{ from=$file.FullName; to=$destFile; size=$fileSize })
            } catch {}
        }
    }
}

@{
    success    = $true
    moved      = $movedCount
    bytesMoved = $totalBytes
    dryRun     = $DryRun
    moves      = $moves
} | ConvertTo-Json -Depth 3 -Compress
