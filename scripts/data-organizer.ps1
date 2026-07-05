#Requires -Version 5.1
param(
    [string]$TargetPath
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if (-not (Test-Path $TargetPath)) {
    @{ success = $false; error = "Path not found" } | ConvertTo-Json -Compress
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

$files = Get-ChildItem -Path $TargetPath -File -Force -ErrorAction SilentlyContinue

foreach ($file in $files) {
    $ext = $file.Extension.ToLower()
    if (-not $ext) { continue }

    $targetFolder = $null
    foreach ($cat in $categories.Keys) {
        if ($categories[$cat] -contains $ext) {
            $targetFolder = $cat
            break
        }
    }

    if ($targetFolder) {
        $destDir = Join-Path $TargetPath $targetFolder
        if (-not (Test-Path $destDir)) {
            New-Item -ItemType Directory -Path $destDir -Force | Out-Null
        }
        
        $destFile = Join-Path $destDir $file.Name
        # Handle naming conflicts by appending numbers
        $counter = 1
        while (Test-Path $destFile) {
            $newName = "$($file.BaseName)_$counter$($file.Extension)"
            $destFile = Join-Path $destDir $newName
            $counter++
        }
        
        try {
            $fileSize = $file.Length
            Move-Item -Path $file.FullName -Destination $destFile -Force -ErrorAction Stop
            $movedCount++
            $totalBytes += $fileSize
        } catch {}
    }
}

@{
    success = $true
    moved = $movedCount
    bytesMoved = $totalBytes
} | ConvertTo-Json -Compress
