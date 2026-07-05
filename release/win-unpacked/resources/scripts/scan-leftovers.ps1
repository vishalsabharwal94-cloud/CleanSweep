#Requires -Version 5.1
param(
    [string]$AppName = '',
    [string]$InstallLocation = ''
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# ── Known leftover database ────────────────────────────────────────────────────
$knownLeftovers = @{
    'unity'           = @("$env:APPDATA\Unity","$env:LOCALAPPDATA\Unity","C:\ProgramData\Unity","$env:LOCALAPPDATA\Unity\Hubs","$env:APPDATA\UnityHub")
    'adobe'           = @("$env:APPDATA\Adobe","$env:LOCALAPPDATA\Adobe","C:\ProgramData\Adobe")
    'visual studio'   = @("$env:LOCALAPPDATA\Microsoft\VisualStudio","$env:APPDATA\Microsoft\VisualStudio","C:\ProgramData\Microsoft\VisualStudio","$env:LOCALAPPDATA\Microsoft\VSCommon")
    'vscode'          = @("$env:APPDATA\Code","$env:LOCALAPPDATA\Programs\Microsoft VS Code")
    'node'            = @("$env:APPDATA\npm","$env:APPDATA\npm-cache","$env:LOCALAPPDATA\node-gyp","$env:LOCALAPPDATA\node_modules")
    'npm'             = @("$env:APPDATA\npm-cache","$env:APPDATA\npm")
    'python'          = @("$env:APPDATA\Python","$env:LOCALAPPDATA\pip","$env:LOCALAPPDATA\pypoetry")
    'docker'          = @("$env:APPDATA\Docker","$env:LOCALAPPDATA\Docker","C:\ProgramData\Docker","C:\ProgramData\DockerDesktop")
    'discord'         = @("$env:APPDATA\discord","$env:LOCALAPPDATA\Discord")
    'slack'           = @("$env:APPDATA\Slack","$env:LOCALAPPDATA\slack")
    'teams'           = @("$env:APPDATA\Microsoft\Teams","$env:LOCALAPPDATA\Microsoft\Teams","$env:APPDATA\Microsoft Teams")
    'zoom'            = @("$env:APPDATA\Zoom","$env:LOCALAPPDATA\Zoom")
    'skype'           = @("$env:APPDATA\Skype","$env:LOCALAPPDATA\Packages\Microsoft.SkypeApp_kzf8qxf38zg5c")
    'spotify'         = @("$env:APPDATA\Spotify","$env:LOCALAPPDATA\Spotify")
    'steam'           = @("$env:LOCALAPPDATA\Steam","$env:APPDATA\Steam")
    'epic'            = @("C:\ProgramData\Epic","$env:LOCALAPPDATA\EpicGamesLauncher")
    'obs'             = @("$env:APPDATA\obs-studio","$env:LOCALAPPDATA\obs-studio")
    'blender'         = @("$env:APPDATA\Blender Foundation")
    'gimp'            = @("$env:APPDATA\GIMP")
    'vlc'             = @("$env:APPDATA\vlc")
    'onedrive'        = @("$env:LOCALAPPDATA\Microsoft\OneDrive","$env:APPDATA\Microsoft\OneDrive")
    'dropbox'         = @("$env:APPDATA\Dropbox","$env:LOCALAPPDATA\Dropbox")
    'notepad++'       = @("$env:APPDATA\Notepad++")
    '7-zip'           = @("$env:APPDATA\7-Zip")
    'winrar'          = @("$env:APPDATA\WinRAR")
    'malwarebytes'    = @("C:\ProgramData\Malwarebytes","$env:APPDATA\Malwarebytes")
    'avast'           = @("C:\ProgramData\Avast Software","$env:LOCALAPPDATA\Avast Software")
    'avg'             = @("C:\ProgramData\AVG","$env:LOCALAPPDATA\AVG")
    'java'            = @("$env:APPDATA\.java","$env:LOCALAPPDATA\Java","C:\ProgramData\Oracle\Java","$env:APPDATA\Sun")
    'minecraft'       = @("$env:APPDATA\.minecraft")
    'roblox'          = @("$env:LOCALAPPDATA\Roblox","$env:APPDATA\Roblox")
    'valorant'        = @("C:\ProgramData\Riot Games","$env:LOCALAPPDATA\Riot Games")
    'league of legends' = @("C:\ProgramData\Riot Games","$env:LOCALAPPDATA\Riot Games")
    'git'             = @("$env:APPDATA\Git","$env:LOCALAPPDATA\Git","$env:USERPROFILE\.gitconfig")
    'filezilla'       = @("$env:APPDATA\FileZilla")
    'putty'           = @("$env:APPDATA\PuTTY")
    'postman'         = @("$env:APPDATA\Postman","$env:LOCALAPPDATA\Postman")
    'dbeaver'         = @("$env:APPDATA\DBeaverData")
    'intellij'        = @("$env:APPDATA\JetBrains","$env:LOCALAPPDATA\JetBrains")
    'pycharm'         = @("$env:APPDATA\JetBrains","$env:LOCALAPPDATA\JetBrains")
    'jetbrains'       = @("$env:APPDATA\JetBrains","$env:LOCALAPPDATA\JetBrains")
    'android studio'  = @("$env:APPDATA\.android","$env:LOCALAPPDATA\Google\AndroidStudio","$env:USERPROFILE\.android")
    'chrome'          = @("$env:LOCALAPPDATA\Google\Chrome\User Data","$env:APPDATA\Google\Chrome")
    'firefox'         = @("$env:APPDATA\Mozilla\Firefox","$env:LOCALAPPDATA\Mozilla\Firefox")
    'opera'           = @("$env:APPDATA\Opera Software","$env:LOCALAPPDATA\Opera Software")
    'brave'           = @("$env:APPDATA\BraveSoftware","$env:LOCALAPPDATA\BraveSoftware")
    'ccleaner'        = @("$env:APPDATA\Piriform","C:\ProgramData\Piriform")
    'virtualbox'      = @("$env:USERPROFILE\.VirtualBox","C:\ProgramData\VirtualBox")
    'vmware'          = @("$env:APPDATA\VMware","C:\ProgramData\VMware")
    'autocad'         = @("$env:APPDATA\Autodesk","C:\ProgramData\Autodesk")
    'autodesk'        = @("$env:APPDATA\Autodesk","C:\ProgramData\Autodesk")
    'winamp'          = @("$env:APPDATA\Winamp")
    'itunes'          = @("$env:APPDATA\Apple Computer\iTunes","$env:LOCALAPPDATA\Apple Computer")
}

if (-not ("FastDir" -as [type])) {
    $source = @"
using System;
using System.IO;

public class FastDir {
    public static long GetSize(string path) {
        long size = 0;
        try {
            DirectoryInfo di = new DirectoryInfo(path);
            foreach (FileInfo fi in di.EnumerateFiles("*", SearchOption.TopDirectoryOnly)) {
                try { size += fi.Length; } catch {}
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

function Get-SafeSize {
    param([string]$Path)
    try {
        if (Test-Path $Path -PathType Container) {
            return [FastDir]::GetSize($Path)
        } else {
            return (Get-Item $Path).Length
        }
    } catch { return 0L }
}

$results = [System.Collections.Generic.List[hashtable]]::new()
$appLower = $AppName.ToLower()

# Check known database
foreach ($key in $knownLeftovers.Keys) {
    # SAFE MATCHING: The app name must contain the key (e.g., 'Adobe Acrobat' contains 'adobe')
    # OR if the app name is very similar to the key but slightly shorter, we do a bounded check.
    $match = $appLower.Contains($key) -or ($appLower.Length -ge 4 -and $key.Contains($appLower))
    if (-not $match) { continue }

    foreach ($p in $knownLeftovers[$key]) {
        if (-not (Test-Path $p)) { continue }
        $sz = Get-SafeSize $p
        $isHidden = $false
        try {
            $attrs = (Get-Item $p -Force -ErrorAction SilentlyContinue).Attributes
            $isHidden = ($attrs -band [System.IO.FileAttributes]::Hidden) -ne 0
        } catch {}
        $results.Add(@{
            path     = $p
            bytes    = $sz
            isHidden = $isHidden
            type     = 'known-leftover'
        })
    }
}

# Also include install location if still exists
if ($InstallLocation -and $InstallLocation.Trim() -ne '' -and (Test-Path $InstallLocation)) {
    $sz = Get-SafeSize $InstallLocation
    $results.Add(@{
        path     = $InstallLocation
        bytes    = $sz
        isHidden = $false
        type     = 'install-directory'
    })
}

# ── Heuristic Deep Scanner ──────────────────────────────────────────────────
if ($appLower.Length -ge 3) {
    # 1. Search common file locations for folders matching the app name
    $searchPaths = @(
        $env:APPDATA,
        $env:LOCALAPPDATA,
        "C:\ProgramData",
        "C:\Program Files",
        "C:\Program Files (x86)",
        "$env:APPDATA\Microsoft\Windows\Start Menu\Programs",
        "C:\ProgramData\Microsoft\Windows\Start Menu\Programs"
    )

    foreach ($sp in $searchPaths) {
        if (-not (Test-Path $sp)) { continue }
        try {
            $items = Get-ChildItem -Path $sp -ErrorAction SilentlyContinue
            foreach ($item in $items) {
                # Match folder or shortcut name
                if ($item.Name.ToLower() -match $appLower -or $item.Name.ToLower().Contains($appLower)) {
                    $results.Add(@{
                        path     = $item.FullName
                        bytes    = Get-SafeSize $item.FullName
                        isHidden = (($item.Attributes -band [System.IO.FileAttributes]::Hidden) -ne 0)
                        type     = 'heuristic-leftover'
                    })
                }
            }
        } catch {}
    }

    # 2. Deep Registry Scan
    $regPaths = @(
        'HKCU:\Software', 
        'HKLM:\Software', 
        'HKLM:\SOFTWARE\Wow6432Node',
        'HKLM:\Software\Classes',
        'HKCU:\Software\Classes'
    )
    foreach ($rp in $regPaths) {
        try {
            $subkeys = Get-ChildItem -Path $rp -ErrorAction SilentlyContinue
            foreach ($sk in $subkeys) {
                if ($sk.PSChildName.ToLower().Contains($appLower)) {
                    $results.Add(@{
                        path     = $sk.PSPath
                        bytes    = 0
                        isHidden = $false
                        type     = 'registry-key'
                    })
                }
            }
        } catch {}
    }
}


# Remove duplicates by path
$unique = $results | Sort-Object { $_.path } -Unique

$unique | ConvertTo-Json -Depth 2 -Compress
