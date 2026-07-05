try {
    # Attempt to get SMART status via WMI
    $smartStatus = Get-WmiObject -Namespace root\wmi -Class MSStorageDriver_FailurePredictStatus -ErrorAction SilentlyContinue

    $results = @()
    if ($null -ne $smartStatus) {
        foreach ($drive in $smartStatus) {
            $isFailing = $drive.PredictFailure
            $status = if ($isFailing) { "Predicting Failure! Backup immediately." } else { "Healthy" }
            
            $results += @{
                InstanceName = $drive.InstanceName
                PredictFailure = $isFailing
                Status = $status
            }
        }
    } else {
        # Fallback to Get-PhysicalDisk
        $disks = Get-PhysicalDisk -ErrorAction SilentlyContinue
        foreach ($disk in $disks) {
            $status = if ($disk.HealthStatus -eq "Healthy") { "Healthy" } else { "Warning: " + $disk.HealthStatus }
            $results += @{
                FriendlyName = $disk.FriendlyName
                MediaType = $disk.MediaType
                HealthStatus = $disk.HealthStatus
                PredictFailure = ($disk.HealthStatus -ne "Healthy")
                Status = $status
            }
        }
    }

    if ($results.Count -eq 0) {
        $results += @{
            Status = "Unknown"
            PredictFailure = $false
            Message = "Could not retrieve SMART data."
        }
    }

    $results | ConvertTo-Json -Depth 2
} catch {
    @{ success = $false; error = $_.Exception.Message } | ConvertTo-Json
}
