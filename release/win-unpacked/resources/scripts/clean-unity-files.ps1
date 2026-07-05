$paths = @(
    "C:\Program Files\Unity",
    "C:\Program Files\Unity Hub",
    "C:\ProgramData\Microsoft\Windows\Start Menu\Programs\Unity",
    "C:\ProgramData\Microsoft\Windows\Start Menu\Programs\Unity Hub.lnk",
    "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Unity",
    "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Unity Hub.lnk",
    "C:\Users\Public\Desktop\Unity Hub.lnk",
    "$env:USERPROFILE\Desktop\Unity Hub.lnk"
)
foreach ($p in $paths) {
    if (Test-Path $p) {
        Write-Output "Deleting $p"
        Remove-Item -Path $p -Recurse -Force -ErrorAction SilentlyContinue
    }
}
