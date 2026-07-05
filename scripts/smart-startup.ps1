param (
    [string]$Action = "delay",
    [string]$Name,
    [string]$Command,
    [int]$DelayMinutes = 3
)

if ($Action -eq "delay") {
    if ([string]::IsNullOrWhiteSpace($Name) -or [string]::IsNullOrWhiteSpace($Command)) {
        return @{ success = $false; error = "Name and Command are required for delaying startup." } | ConvertTo-Json
    }

    try {
        # Create a scheduled task that triggers at logon with a delay
        $actionArgs = New-ScheduledTaskAction -Execute $Command
        $triggerArgs = New-ScheduledTaskTrigger -AtLogOn
        # Add delay to trigger
        $triggerArgs.Delay = "PT$($DelayMinutes)M"
        
        $settingsArgs = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit "PT0S"
        
        $taskName = "CleanSweep_DelayedStartup_$Name"
        
        Register-ScheduledTask -Action $actionArgs -Trigger $triggerArgs -Settings $settingsArgs -TaskName $taskName -Description "Delayed startup for $Name created by CleanSweep" -Force | Out-Null
        
        # We also need to disable the original startup entry
        # The frontend/backend usually handles disabling the registry/folder shortcut via `startup-manager.ps1`
        
        return @{ success = $true; taskName = $taskName; delay = $DelayMinutes } | ConvertTo-Json
    } catch {
        return @{ success = $false; error = $_.Exception.Message } | ConvertTo-Json
    }
}

return @{ success = $false; error = "Unknown action" } | ConvertTo-Json
