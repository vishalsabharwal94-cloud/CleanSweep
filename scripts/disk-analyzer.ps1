#Requires -Version 5.1
param(
    [string]$ScanPath = 'C:\',
    [string]$ProgressFile = ''
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if (-not ("FastDir" -as [type])) {
    $source = @"
using System;
using System.IO;

public class FastDir {
    public static long FilesScanned = 0;
    public static string CurrentPath = "";
    private static DateTime LastUpdate = DateTime.MinValue;
    public static string ProgressFile = "";

    public static long GetSize(string path) {
        long size = 0;
        try {
            if (!string.IsNullOrEmpty(ProgressFile) && (DateTime.Now - LastUpdate).TotalMilliseconds > 100) {
                LastUpdate = DateTime.Now;
                CurrentPath = path;
                try { File.WriteAllText(ProgressFile, FilesScanned + "|" + path); } catch {}
            }

            DirectoryInfo di = new DirectoryInfo(path);
            foreach (FileInfo fi in di.EnumerateFiles("*", SearchOption.TopDirectoryOnly)) {
                try { size += fi.Length; FilesScanned++; } catch {}
            }
            foreach (DirectoryInfo d in di.EnumerateDirectories("*", SearchOption.TopDirectoryOnly)) {
                try {
                    if ((d.Attributes & FileAttributes.ReparsePoint) == 0) {
                        size += GetSize(d.FullName);
                    }
                } catch {}
            }
        } catch { }
        return size;
    }
}
"@
    Add-Type -TypeDefinition $source -Language CSharp
}

function Get-ItemSizeBytes {
    param([System.IO.FileSystemInfo]$Item)
    if ($Item.PSIsContainer) {
        return [FastDir]::GetSize($Item.FullName)
    }
    return [long]$Item.Length
}

$results = [System.Collections.Generic.List[hashtable]]::new()

try {
    if ($ProgressFile) {
        [FastDir]::ProgressFile = $ProgressFile
        [FastDir]::FilesScanned = 0
    }
    
    $children = Get-ChildItem -Path $ScanPath -Force -ErrorAction SilentlyContinue
    $totalChildren = @($children).Count
    $currentIndex = 0

    foreach ($child in $children) {
        try {
            if ($ProgressFile) {
                $currentIndex++
                Set-Content -Path ($ProgressFile + ".pct") -Value "$currentIndex|$totalChildren" -ErrorAction SilentlyContinue
            }
            $sz = Get-ItemSizeBytes $child
            $results.Add(@{
                name        = $child.Name
                path        = $child.FullName
                bytes       = $sz
                isDirectory = $child.PSIsContainer
                isHidden    = ($child.Attributes -band [System.IO.FileAttributes]::Hidden) -ne 0
                isSystem    = ($child.Attributes -band [System.IO.FileAttributes]::System) -ne 0
            })
        } catch {}
    }
} catch {}

# Sort by size descending, take top 30
$top = $results | Sort-Object { $_.bytes } -Descending | Select-Object -First 30
$top | ConvertTo-Json -Depth 2 -Compress
