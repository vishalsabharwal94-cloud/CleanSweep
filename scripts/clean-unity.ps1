$paths = @(
    "$env:APPDATA\Unity",
    "$env:LOCALAPPDATA\Unity",
    "C:\ProgramData\Unity",
    "$env:LOCALAPPDATA\Unity\Hubs",
    "$env:APPDATA\UnityHub"
)
foreach ($p in $paths) {
    if (Test-Path $p) {
        Write-Output "Deleting: $p"
        Remove-Item -Path $p -Recurse -Force -ErrorAction SilentlyContinue
    }
}

# Clean registry
$appLower = "unity"
$regPaths = @('HKCU:\Software', 'HKLM:\Software')
foreach ($rp in $regPaths) {
    try {
        $subkeys = Get-ChildItem -Path $rp -ErrorAction SilentlyContinue
        foreach ($sk in $subkeys) {
            if ($sk.PSChildName.ToLower() -match $appLower) {
                Write-Output "Deleting Registry: $($sk.PSPath)"
                Remove-Item -Path $sk.PSPath -Recurse -Force -ErrorAction SilentlyContinue
            }
        }
    } catch {}
}

$uninstallPaths = @(
    "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*",
    "HKLM:\SOFTWARE\Wow6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*",
    "HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*"
)

Get-ItemProperty $uninstallPaths -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -match 'Unity' } | ForEach-Object {
    Write-Output "Deleting Uninstall Key: $($_.PSPath)"
    Remove-Item -Path $_.PSPath -Recurse -Force -ErrorAction SilentlyContinue
}
