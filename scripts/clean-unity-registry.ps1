$ErrorActionPreference = 'SilentlyContinue'

$uninstallPaths = @(
    "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*",
    "HKLM:\SOFTWARE\Wow6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*",
    "HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*"
)

Get-ItemProperty $uninstallPaths | Where-Object { $_.DisplayName -match 'Unity' } | ForEach-Object {
    Remove-Item -Path $_.PSPath -Recurse -Force
}
