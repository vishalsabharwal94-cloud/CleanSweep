#Requires -Version 5.1
param(
    [string]$ScanPath = 'C:\',
    [string]$ProgressFile = '',
    [string]$CacheFile = ''
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# Normalize: if ScanPath is a bare drive letter (e.g. "C:"), add backslash
if ($ScanPath -match '^[A-Za-z]:$') {
    $ScanPath = $ScanPath + '\'
}

if (-not ("FastDir" -as [type])) {
    $source = @"
using System;
using System.IO;
using System.Collections.Generic;
using System.Linq;

public class FastDir {
    public static long FilesScanned = 0;
    public static string CurrentPath = "";
    private static DateTime LastUpdate = DateTime.MinValue;
    public static string ProgressFile = "";
    public static string CacheFile = "";
    
    public static Dictionary<string, long> FolderSizes = new Dictionary<string, long>(StringComparer.OrdinalIgnoreCase);

    public class FileNode {
        public string Path;
        public string Name;
        public long Bytes;
    }
    
    public static List<FileNode> TopFiles = new List<FileNode>();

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
                try { 
                    size += fi.Length; 
                    FilesScanned++;
                    
                    if (fi.Length > 50 * 1024 * 1024) { // only consider files > 50MB
                        lock(TopFiles) {
                            TopFiles.Add(new FileNode { Path = fi.FullName, Name = fi.Name, Bytes = fi.Length });
                            if (TopFiles.Count > 100) {
                                TopFiles.Sort((a,b) => b.Bytes.CompareTo(a.Bytes));
                                TopFiles = TopFiles.Take(50).ToList();
                            }
                        }
                    }
                } catch {}
            }
            foreach (DirectoryInfo d in di.EnumerateDirectories("*", SearchOption.TopDirectoryOnly)) {
                try {
                    if ((d.Attributes & FileAttributes.ReparsePoint) == 0) {
                        size += GetSize(d.FullName);
                    }
                } catch {}
            }
            
            FolderSizes[path] = size;
        } catch { }
        return size;
    }
    
    public static string GetTopFilesJson() {
        TopFiles.Sort((a,b) => b.Bytes.CompareTo(a.Bytes));
        var list = TopFiles.Take(50).Select(f => "{\"name\":\"" + f.Name.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\",\"path\":\"" + f.Path.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\",\"bytes\":" + f.Bytes + "}").ToArray();
        return "[" + string.Join(",", list) + "]";
    }
    
        public static void SaveCache() {
        if (string.IsNullOrEmpty(CacheFile)) return;
        try {
            using (StreamWriter sw = new StreamWriter(CacheFile, false, System.Text.Encoding.UTF8)) {
                foreach(var kvp in FolderSizes) {
                    sw.WriteLine(kvp.Key + "|" + kvp.Value);
                }
            }
        } catch {}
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
    if ($CacheFile) {
        [FastDir]::CacheFile = $CacheFile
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

if ($CacheFile) {
    [FastDir]::SaveCache()
}

# Sort by size descending, take top 30
$top = $results | Sort-Object { $_.bytes } -Descending | Select-Object -First 30
$treeJson = $top | ConvertTo-Json -Depth 2 -Compress
if (-not $treeJson) { $treeJson = "[]" }
$largeFilesJson = [FastDir]::GetTopFilesJson()
if (-not $largeFilesJson) { $largeFilesJson = "[]" }

Write-Output "{ `"tree`": $treeJson, `"largeFiles`": $largeFilesJson }"
