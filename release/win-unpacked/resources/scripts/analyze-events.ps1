param (
    [int]$MaxEvents = 50
)

# Fetch recent Error or Critical events from System and Application logs
$events = Get-WinEvent -FilterHashtable @{LogName='System','Application'; Level=1,2} -MaxEvents $MaxEvents -ErrorAction SilentlyContinue

$results = @()

foreach ($event in $events) {
    # Provide a human readable explanation based on common event IDs
    $explanation = "An unknown error occurred."
    $provider = $event.ProviderName

    if ($provider -match "BugCheck") {
        $explanation = "Your PC experienced a Blue Screen of Death (BSOD) here. Often caused by faulty drivers or hardware."
    } elseif ($provider -match "Disk") {
        $explanation = "A disk read/write error occurred. Your storage drive might be failing or corrupted."
    } elseif ($provider -match "Display") {
        $explanation = "Your graphics driver crashed and recovered. Make sure your GPU drivers are up to date."
    } elseif ($provider -match "Kernel-Power") {
        $explanation = "The system lost power unexpectedly. This can be caused by power outages, a failing PSU, or overheating."
    } elseif ($provider -match "Application Error") {
        $appName = "An application"
        if ($event.Message -match "Faulting application name: (.*?),") {
            $appName = $matches[1]
        }
        $explanation = "$appName crashed unexpectedly. Consider reinstalling it or checking for updates."
    } else {
        $explanation = "System component '$provider' reported a critical failure."
    }

    $results += @{
        Time = $event.TimeCreated.ToString("yyyy-MM-dd HH:mm:ss")
        Source = $provider
        EventID = $event.Id
        Message = $event.Message
        AIExplanation = $explanation
    }
}

if ($results.Count -eq 0) {
    # Provide a dummy entry if no errors so UI can show healthy
    return @() | ConvertTo-Json -AsArray
}

return $results | ConvertTo-Json -Depth 3
