#Requires -Version 5.1
param(
    [string]$Action = 'enable'
)
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$hogs = @("chrome", "msedge", "firefox", "discord", "OneDrive", "Teams", "Spotify", "slack", "zoom")
$highPerfPlan = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c"
$balancedPlan = "381b4222-f694-41f0-9685-ff5bb260df2e"

if ($Action -eq 'enable') {
    "Start enable" | Out-File "$env:TEMP\boost-log.txt"
    # 1. Change Power Plan to High Performance
    powercfg -setactive $highPerfPlan | Out-Null
    "powercfg done" | Out-File "$env:TEMP\boost-log.txt" -Append

    # 2. Find heaviest foreground app
    $heavyApp = Get-Process | Where-Object { 
        $_.MainWindowHandle -ne 0 -and 
        $_.ProcessName -notin @('explorer','cmd','powershell','Taskmgr','SearchApp','CleanSweep') -and
        $_.ProcessName -notin $hogs
    } | Sort-Object WorkingSet64 -Descending | Select-Object -First 1
    "Get-Process done" | Out-File "$env:TEMP\boost-log.txt" -Append

    $boostedName = "Unknown"
    $boostedPid = 0

    if ($heavyApp) {
        $boostedName = $heavyApp.ProcessName
        $boostedPid = $heavyApp.Id
        # Set to High Priority
        $heavyApp.PriorityClass = [System.Diagnostics.ProcessPriorityClass]::High
    }

    # 3. Throttle background hogs
    "Throttle start" | Out-File "$env:TEMP\boost-log.txt" -Append
    $throttledData = @()
    foreach ($hog in $hogs) {
        $procs = Get-Process -Name $hog -ErrorAction SilentlyContinue
        foreach ($p in $procs) {
            $p.PriorityClass = [System.Diagnostics.ProcessPriorityClass]::Idle
            $throttledData += @{
                Name = $p.ProcessName
                RAM = $p.WorkingSet64
            }
        }
    }

    $throttledSummary = @()
    if ($throttledData.Count -gt 0) {
        $throttledSummary = $throttledData | Group-Object Name | ForEach-Object {
            @{
                Name = $_.Name
                TotalRAM = ($_.Group | Measure-Object RAM -Sum).Sum
            }
        }
    }

    @{
        success = $true
        boostedProcessName = $boostedName
        boostedProcessId = $boostedPid
        throttledApps = $throttledSummary
    } | ConvertTo-Json -Compress -Depth 5
    "Finished enable" | Out-File "$env:TEMP\boost-log.txt" -Append
}
elseif ($Action -eq 'disable') {
    # 1. Restore Power Plan to Balanced
    powercfg -setactive $balancedPlan | Out-Null

    # 2. Restore background hogs to Normal
    foreach ($hog in $hogs) {
        $procs = Get-Process -Name $hog -ErrorAction SilentlyContinue
        foreach ($p in $procs) {
            $p.PriorityClass = [System.Diagnostics.ProcessPriorityClass]::Normal
        }
    }

    # 3. If there are any stray high priority apps (besides system ones), we could theoretically lower them,
    # but the auto-revert usually triggers when the heavy app closes anyway.

    @{
        success = $true
    } | ConvertTo-Json -Compress
}
